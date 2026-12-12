// iap.js（docs/114 §4）：玉鋼の購入の口。meta.js の purchase(packId) が 1 行で R.iap.route(packId) を呼ぶ。
//   Web（ブラウザ・ホーム画面）：何もしない。route() は null を返す＝meta.js は今のまま「準備中」を出す。外へは何も読みに行かない。
//   iOS アプリ（Capacitor）：StoreKit 2 の購入へつなぐ（capacitor-plugin-cdv-purchase の native 部分 PurchasePlugin を直に使う。理由は docs/114 §4）。
//     品の表は app/iap.config.json（アプリの写しでは native/iap.json）。値段は App Store から読んだ物を出す（price(packId)）。
//   付与の順（二重の付与と取りこぼしを防ぐ。transaction の finish は付与と記録の後）：
//     1. 取引が届く（購入の直後／起動時に未完了の物／後から承認された物＝「承認と保留」・通信切れの後）
//     2. 台帳（localStorage kazekiri.iap.v1）にその取引 ID があれば、付与せずに finish だけする
//     3. 無ければ R.meta.add('tama', n, 'iap') → 台帳に書く（同じ同期の処理の中）→ 端末の控え（native/kz-save.js）へすぐ書き出す
//     4. その後で finish する。R.meta がまだ無い・付与で例外が出た時は finish しない（StoreKit が次の起動でもう一度届ける）
//   返す値：{ ok:true, packId, tama, txid } か { ok:false, packId, reason, message }。reason は
//     cancelled（取り消し）／pending（承認待ち。承認されたら後から届く）／offline（通信切れ）／failed／unavailable／busy（手続き中）／unknown_pack／web
//   続きの品（docs/134）：表の行に tama の代わりに cont（数）があれば、R.cont.add(n, 'iap') で渡す（玉鋼は足さない）。has(packId) で表にあるかを返す
//   出来事（R.bus）：iap:ready、iap:granted { packId, tama, txid, late }（late＝購入の画面の外で届いた物）、iap:error { where, message }
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const CAP = window.Capacitor;
  const NATIVE = !!(CAP && typeof CAP.isNativePlatform === 'function' && CAP.isNativePlatform() && CAP.Plugins && CAP.Plugins.PurchasePlugin);
  const LKEY = 'kazekiri.iap.v1', LMAX = 400, CANCEL = 6777006;
  const MSG = {
    cancelled: '購入を取り消しました',
    pending: '購入の承認を待っています。承認されると玉鋼が届きます',
    offline: 'インターネットに接続できません。接続してから、もう一度お試しください',
    failed: '購入できませんでした。もう一度お試しください',
    unavailable: 'いまは購入できません。しばらくしてから、もう一度お試しください',
    busy: '購入の手続きの途中です',
    unknown_pack: 'この品は購入できません',
    web: '準備中',
  };
  const bus = (e, d) => { try { R.bus && R.bus.emit(e, d); } catch (err) { /* 出来事の受け手の失敗で止めない */ } };
  const warn = (where, e) => { const m = String((e && e.message) || e || ''); console.warn('[iap] ' + where + '：' + m); bus('iap:error', { where, message: m }); };

  if (!NATIVE) {   // Web：口だけ置く
    R.iap = { native: false, state: 'web', packs: [], route: () => null, purchase: (packId) => Promise.resolve({ ok: false, packId, reason: 'web', message: MSG.web }),
      products: () => Promise.resolve([]), price: () => null, has: () => false, message: (r) => MSG[r] || MSG.failed };
    return;
  }

  const P = CAP.Plugins.PurchasePlugin;
  let packs = [], byPack = {}, byProduct = {}, store = {}, loaded = false, loading = null, pending = null, readyRes, readyP = new Promise((r) => { readyRes = r; });
  const api = R.iap = { native: true, state: 'init', packs, route: (packId) => api.purchase(packId), purchase, products, price, message: (r) => MSG[r] || MSG.failed, ready: () => readyP, has: (packId) => !!byPack[packId] };

  // ── 台帳：付与した取引 ID（消耗型は finish の後は二度と届かないが、finish の前に落ちた時に同じ ID がもう一度届く）──
  const okL = (o) => !!(o && o.v === 1 && o.done && typeof o.done === 'object');
  //   台帳が壊れていれば、最後に読めた控え（savekeep.js、docs/157）から戻す。黙って空にすると、finish の前に落ちた取引がもう一度届いた時に二重に付与してしまう
  function ledger() { if (window.KZKEEP) return window.KZKEEP.read(LKEY, okL) || { v: 1, done: {} }; try { const o = JSON.parse(localStorage.getItem(LKEY) || 'null'); if (okL(o)) return o; } catch (e) { /* 壊れていれば作り直す */ } return { v: 1, done: {} }; }
  function saveLedger(L) {
    const ids = Object.keys(L.done); if (ids.length > LMAX) ids.sort((a, b) => (L.done[a].t || 0) - (L.done[b].t || 0)).slice(0, ids.length - LMAX).forEach((k) => { delete L.done[k]; });
    try { const js = JSON.stringify(L); if (window.KZKEEP) window.KZKEEP.write(LKEY, js); else localStorage.setItem(LKEY, js); } catch (e) { warn('台帳を書けない', e); }
    try { window.__kzSave && window.__kzSave.flush(); } catch (e) { /* 控えは次の機会に */ }
  }

  // ── 取引の受け取り ──
  const queue = []; let metaWait = 0;
  const metaOk = () => !!(R.meta && typeof R.meta.add === 'function');
  function drain() {
    if (!metaOk()) {   // 成長（meta.js）がまだ立ち上がっていない：待つ（1 分まで。来なければ finish せずに残す＝次の起動でもう一度届く）
      if (!metaWait) { const t0 = Date.now(); metaWait = setInterval(() => { if (metaOk() || Date.now() - t0 > 60000) { clearInterval(metaWait); metaWait = 0; if (metaOk()) drain(); else warn('付与', 'R.meta が無いので、次の起動まで取引を残す'); } }, 250); }
      return;
    }
    while (queue.length) deliver(queue.shift());
  }
  function deliver(d) {
    const txid = d.transactionIdentifier, pack = byProduct[d.productId], q = Math.max(1, d.quantity | 0 || 1);
    const L = ledger(); let fresh = false, n = 0;
    if (!L.done[txid]) {
      n = (pack.cont || pack.tama) * q;   // cont：続きの品（docs/134。R.cont が付与）。無ければ玉鋼
      try { if (pack.cont) { if (!R.cont) throw new Error('R.cont が無い'); R.cont.add(n, 'iap'); } else R.meta.add('tama', n, 'iap'); } catch (e) { warn('付与', e); settle(d.productId, { ok: false, reason: 'failed' }); return; }   // 付与できない＝finish しない
      L.done[txid] = { p: d.productId, n, t: Date.now() }; saveLedger(L); fresh = true;
    } else n = L.done[txid].n;
    P.finish({ transactionId: txid }).catch((e) => warn('finish', e));   // 失敗しても次の起動でもう一度届き、台帳で弾く
    const mine = !!(pending && pending.productId === d.productId);
    if (fresh) bus('iap:granted', Object.assign({ packId: pack.packId, txid, late: !mine }, pack.cont ? { cont: n, tama: 0 } : { tama: n }));
    settle(d.productId, Object.assign({ ok: true, txid }, pack.cont ? { n, tama: 0 } : { tama: n }));
  }
  // JWS の中身（署名は StoreKit 2 が端末で確かめ済み。ここは取り違えの見張りだけ）
  function consistent(d) {
    const j = d.jwsRepresentation; if (!j) return true;
    try { const b = j.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); const o = JSON.parse(decodeURIComponent(escape(atob(b + '==='.slice((b.length + 3) % 4))))); return String(o.transactionId) === String(d.transactionIdentifier) && o.productId === d.productId && (!o.type || o.type === 'Consumable'); } catch (e) { return false; }
  }
  function onTx(d) {
    if (!d || !d.state) return;
    switch (d.state) {
      case 'PaymentTransactionStatePurchased':
      case 'PaymentTransactionStateRestored':
        if (d.isFinished === true || !d.transactionIdentifier) return;
        if (!byProduct[d.productId]) { console.warn('[iap] 表に無い品の取引（残す）：' + d.productId); return; }
        if (!consistent(d)) { warn('取引の中身が合わない（残す）', d.productId + ' ' + d.transactionIdentifier); settle(d.productId, { ok: false, reason: 'failed' }); return; }
        queue.push(d); drain(); return;
      case 'PaymentTransactionStateFailed':
        settle(d.productId, { ok: false, reason: +d.errorCode === CANCEL ? 'cancelled' : 'failed', message: d.errorText }); return;
      case 'PaymentTransactionStateDeferred':
        settle(d.productId, { ok: false, reason: 'pending' }); return;
      default: return;   // Finished など
    }
  }
  function settle(productId, r) {
    if (!pending || (productId && pending.productId !== productId)) return;
    const p = pending; pending = null; clearTimeout(p.tm);
    p.res(Object.assign({ packId: p.packId }, r, r.ok ? {} : { message: MSG[r.reason] || MSG.failed }));
  }

  // ── 品の読み込み（通信が無ければ、つながった時と、買う時にもう一度）──
  function load() {
    if (loaded) return Promise.resolve(true);
    if (loading) return loading;
    loading = P.load({ productIds: packs.map((p) => p.productId) }).then((r) => {
      (r && r.validProducts || []).forEach((p) => { store[p.id] = p; });
      const bad = (r && r.invalidProductIds) || []; if (bad.length) console.warn('[iap] App Store に無い品：' + bad.join(' '));
      loaded = packs.some((p) => store[p.productId]); return loaded;
    }).catch((e) => { warn('品の読み込み', e); return false; }).then((ok) => { loading = null; return ok; });
    return loading;
  }
  addEventListener('online', () => { if (api.state === 'ready') load(); });

  function within(p, ms) { return Promise.race([p, new Promise((r) => setTimeout(() => r(false), ms))]); }
  async function purchase(packId) {
    const pack = byPack[packId]; const no = (reason) => ({ ok: false, packId, reason, message: MSG[reason] || MSG.failed });
    if (api.state === 'init' && !(await within(readyP, 8000))) return no('unavailable');
    if (api.state !== 'ready') return no('unavailable');
    if (!pack) return no('unknown_pack');
    if (pending) return no('busy');
    if (!store[pack.productId]) await load();
    if (!store[pack.productId]) return no(navigator.onLine === false ? 'offline' : 'unavailable');
    if (pending) return no('busy');
    return new Promise((res) => {
      pending = { packId, productId: pack.productId, res, tm: 0 };   // 結果は transactionUpdated（購入の約束より先に届く）で決まる
      pending.tm = setTimeout(() => settle(pack.productId, { ok: false, reason: 'pending' }), window.KZ_IAP_GUARD_MS || 180000);   /* 保険：購入の約束がいつまでも解けない時も、pending を残さない（残ると以後すべて busy）。後から結果が届けば iap:granted（late） */
      P.purchase({ productId: pack.productId, quantity: 1 }).then(() => {
        // 約束が解けても結果が来ていない＝付与を待っている。20 秒で「承認待ち」として画面を返す（届けば iap:granted）
        if (pending && pending.res === res) clearTimeout(pending.tm), pending.tm = setTimeout(() => settle(pack.productId, { ok: false, reason: 'pending' }), 20000);
      }).catch((e) => {
        const m = String((e && e.message) || e || '');
        settle(pack.productId, { ok: false, reason: navigator.onLine === false || /network|offline|internet|接続/i.test(m) ? 'offline' : 'failed', message: m });
      });
    });
  }
  async function products() {
    if (api.state === 'init') await within(readyP, 8000);
    if (api.state === 'ready') await load();
    return packs.map((p) => ({ packId: p.packId, productId: p.productId, tama: p.tama, cont: p.cont, price: store[p.productId] ? store[p.productId].price : null, title: store[p.productId] ? store[p.productId].title : null }));
  }
  function price(packId) { const p = byPack[packId]; return p && store[p.productId] ? store[p.productId].price : null; }

  // ── 立ち上げ：表を読む → 聞き手を付ける → init（未完了の取引はここで届く）→ 品を読む ──
  (async () => {
    try {
      const cfg = await fetch('native/iap.json', { cache: 'no-store' }).then((r) => r.json());
      (cfg.packs || []).forEach((p) => { if (p && p.packId && p.productId && (p.tama > 0 || p.cont > 0)) { packs.push(p); byPack[p.packId] = p; byProduct[p.productId] = p; } });
      await P.addListener('transactionUpdated', onTx);
      await P.init({});
      api.state = 'ready'; readyRes(true); bus('iap:ready', { packs: packs.length });
      load();
    } catch (e) { api.state = 'error'; readyRes(false); warn('立ち上げ', e); }
  })();
})();
