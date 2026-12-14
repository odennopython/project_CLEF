// cont.js（docs/134）：有料の「続き」の品。負けた時に 1 つ使うと、負けたその戦い（組）の 1 人目から、体力を満たしてすぐ続ける。
//   決まり（オーナー、docs/01 2026-12-10）：負けたら基本はステージの 1 戦目から。品はその例外で、1 ステージの挑戦につき 1 回だけ（combat.js の S.contUsed。1 戦目へ戻ると新しい挑戦）。
//   持ち数：localStorage 'kazekiri.cont.v1' { v:1, n, bought }。壊れていれば 0 から（写しは .bad に残す）。
//   買う：App Store の消耗型の課金品（packId 'cont_1'＝1 つ）。値段は買う前に必ず見せる（App Store の値段。読めない間は押せない）。
//     iOS アプリ：iap.js が cont の品を表（native/iap.json）に持っていれば StoreKit へ。付与は iap.js が R.cont.add(n, 'iap') で行う（ここでは足さない）。
//     Web：通常は「準備中」。開発者モード（R.meta.devMode()）でだけ、仮の値段で買えた時の流れを試せる（支払いは発生しない）。
//   画面：負けの画面（home.js の lose）が R.cont.n() と Cm.canCont() を読んで「続ける」を出す。買う画面（meta.js の openShop）は R.cont.shopRow(body) で 1 行を足す。
//   ?rl=0：品を出さない（前の作り）。?cont=N：持ち数を N にして始める（確かめ用、保存は書き換えない）
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.cont.v1', MAXN = 999;
  const PACK = { id: 'cont_1', n: 1, yen: 160 };   // 値段は仮（Web の開発者モードで見せるだけ。本物は App Store Connect で決める）
  const OFF = Q.get('rl') === '0', UI4 = Q.get('ui4') !== '0';   // UI4：docs/131 の直し（?ui4=0 で前）
  const NAME = '復活の札';   // 名（docs/01 2026-12-11：今の「続き」の品を、遊びでも手に入る札に広げた。名と絵は UX）。?ui4=0 は前の「続き」
  const fresh = () => ({ v: 1, n: 0, bought: 0, got: 0 });
  const read = () => { if (Q.has('fresh')) return fresh(); let o = null;
    if (window.KZKEEP) { o = window.KZKEEP.read(KEY, (x) => !!x && typeof x === 'object'); if (!o) return fresh(); }   // 壊れていれば、最後に読めた控えから（savekeep.js、docs/157）。買った札を保存の破損で失わない
    else { let raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { return fresh(); }
    if (!raw) return fresh(); try { o = JSON.parse(raw); } catch (e) { o = null; }
    if (!o || typeof o !== 'object') { try { localStorage.setItem(KEY + '.bad', String(raw).slice(0, 2000)); } catch (e) { /* */ } return fresh(); } }
    const int = (x) => (typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(MAXN, Math.floor(x))) : 0);
    return { v: 1, n: int(o.n), bought: int(o.bought), got: int(o.got) }; };   // got：遊びで手に入れた数（初めてのクリア・エンドレスの節目）
  const P = read(); if (Q.has('cont')) P.n = Math.max(0, Math.min(MAXN, +Q.get('cont') | 0));
  // 試し遊び（Web）は何枚でも（オーナー 2026-12-11「テストプレイ限定でやり直しチケットは何枚も使えるようにしておいて」）：iOS アプリ（iap.js と同じ Capacitor の isNativePlatform）でない時は、
  //   数を減らさず、1 ステージ 1 回の制限も掛けない（combat.js の canCont が C.free を読む）。数の所は無限の印。アプリは今の決まりのまま。
  //   ?cont=N（確かめ用の数）と ?contnative=1（Web でアプリの決まりを試す）の時は、数える決まりに戻す
  const CAPX = window.Capacitor, APP = !!(CAPX && typeof CAPX.isNativePlatform === 'function' && CAPX.isNativePlatform());
  const FREE = !OFF && !APP && !Q.has('cont') && Q.get('contnative') !== '1';
  const INF = '<svg class="inf" viewBox="0 0 24 12" aria-hidden="true"><path d="M12 6c-2.2-2.9-3.8-4.2-5.8-4.2a4.2 4.2 0 0 0 0 8.4c2 0 3.6-1.3 5.8-4.2zm0 0c2.2 2.9 3.8 4.2 5.8 4.2a4.2 4.2 0 0 0 0-8.4c-2 0-3.6 1.3-5.8 4.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const tmp = Q.has('cont');   // 確かめ用の数は保存へ書かない
  const write = () => { if (tmp) return true; try { const js = JSON.stringify(P); if (window.KZKEEP) window.KZKEEP.write(KEY, js); else localStorage.setItem(KEY, js); try { window.__kzSave && window.__kzSave.flush(); } catch (e) { /* 控えは次の機会に */ } return true; } catch (e) { return false; } };
  const emit = (e, d) => { try { R.bus && R.bus.emit(e, d); } catch (er) { /* */ } };

  // 印：燃え残る一本の灯（風に揺れる火）。字の代わりにこれと数で見せる（UI の柱：字は最小限）
  const ICON = R.icons && R.icons.on ? R.icons.svg('cont') : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6c.9 3.1 4.6 5.4 4.6 9.6a4.6 4.6 0 0 1-9.2 0c0-2.2 1.1-3.5 2.2-4.6.2 1.6.9 2.6 2 3.1-.5-2.7-.3-5.6.4-8.1z" fill="currentColor"/><path d="M12 14.2c.5 1 1.6 1.6 1.6 2.9a1.6 1.6 0 0 1-3.2 0c0-.9.6-1.6 1.6-2.9z" fill="rgba(24,17,46,.55)"/><path d="M8.2 21.4h7.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" fill="none"/></svg>';

  const C = R.cont = {
    off: OFF, PACK, icon: ICON, NAME, free: FREE, inf: INF,
    count: () => (FREE ? INF : String(OFF ? 0 : P.n)),   // 数の所（無限の時は印。aria には「無制限」）
    n: () => (OFF ? 0 : FREE ? Infinity : P.n),
    // 足す（購入・開発者モード）。why：'iap'｜'buy'｜'dev'
    add: (k, why) => { k = Math.floor(+k || 0); if (k <= 0) return 0; P.n = Math.min(MAXN, P.n + k); if (why === 'iap' || why === 'buy') P.bought = Math.min(1e6, P.bought + k); else if (why === 'first' || why === 'ring') P.got = Math.min(1e6, (P.got | 0) + k); write(); emit('cont:n', { n: P.n, d: k, why: why || '' }); return k; },
    // 使う：1 つ減らす。無ければ false（combat.js の Cm.cont が呼ぶ）
    use: () => { if (FREE) { emit('cont:n', { n: Infinity, d: 0, why: 'use' }); return true; } if (OFF || P.n <= 0) return false; P.n--; write(); emit('cont:n', { n: P.n, d: -1, why: 'use' }); return true; },
    // 売れるか：アプリは iap.js の表に cont の品がある時、Web は開発者モードの時だけ
    store: () => !!(R.iap && R.iap.native && R.iap.has && R.iap.has(PACK.id)),
    sellable: () => !OFF && (C.store() || !!(R.meta && R.meta.devMode && R.meta.devMode())),
    price: () => { let p = null; try { p = R.iap && R.iap.native && R.iap.price ? R.iap.price(PACK.id) : null; } catch (e) { p = null; } if (p) return String(p); return C.store() ? null : '¥' + PACK.yen; },   // アプリは App Store の値段だけ（読めない間は null＝押せない）
    purchase: () => {
      if (C.store()) return R.iap.purchase(PACK.id);   // 付与は iap.js（R.cont.add(n, 'iap')）
      if (!(R.meta && R.meta.devMode && R.meta.devMode())) return Promise.resolve({ ok: false, packId: PACK.id, reason: 'web' });
      return new Promise((res) => setTimeout(() => { C.add(PACK.n, 'buy'); res({ ok: true, packId: PACK.id, n: PACK.n }); }, 450)); },   // 開発者モード：買えた時の流れ（支払いは発生しない）
    dev: { set: (k) => { P.n = Math.max(0, Math.min(MAXN, k | 0)); write(); emit('cont:n', { n: P.n, d: 0, why: 'dev' }); } },
  };

  // 買う画面の 1 行（meta.js の openShop が呼ぶ）。印・持ち数・値段の入ったボタン。説明は 1 行だけ
  // 所持の行（買う画面）：包みの中身（1 枚）と分けて「所持 3 枚」。試し遊び（Web）は数えないので「所持 無制限（試し遊び）」と言葉で言う（∞ の印だけだと、試しの値か本当の数かが分からなかった。統括の指摘 2026-12-14）
  const ownHtml = () => (FREE ? '所持 <b class="num">無制限</b><i class="tst">（試し遊び）</i>' : `所持 <b class="num">${OFF ? 0 : P.n}</b>${UI4 ? ' 枚' : ''}`);
  C.shopRow = (body) => {
    if (OFF || !body) return null; const doc = document;
    const sell = C.sellable(), row = doc.createElement('div'); row.className = 'pk cont';
    row.innerHTML = `<div class="ci">${ICON}</div><div class="lb"><span class="n">${UI4 ? NAME : '続き'} <b>${UI4 ? PACK.n + ' 枚' : '×' + PACK.n}</b></span><span class="own">${ownHtml()}</span></div><small class="cnv">${UI4 ? '負けた戦いから再開します。1 ステージに 1 回使えます' : '負けたその戦いから、すぐ続ける（1 ステージに 1 回）'}</small>`;
    const own = row.querySelector('.own'), redraw = () => { own.innerHTML = ownHtml(); };
    if (sell) {
      const b = doc.createElement('button'); b.type = 'button'; b.className = 'buy'; row.appendChild(b);
      const draw = () => { if (b.classList.contains('ok')) return; const pr = C.price(); b.disabled = !pr; b.innerHTML = pr ? `<span>${UI4 ? '購入する' : '買う'}</span><b>${pr}</b>` : UI4 ? '<span>読み込み中</span>' : '<span>値段を確かめています</span>'; };
      draw(); if (C.store() && R.bus) { const f = () => { if (row.isConnected) draw(); else R.bus.off('iap:ready', f); }; R.bus.on('iap:ready', f); }
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (b.disabled) return; try { R.audio && R.audio.sfx && R.audio.sfx('ui_ok'); } catch (er) { /* */ }
        b.disabled = true; const h0 = b.innerHTML; b.innerHTML = UI4 ? '<span>処理中</span>' : '<span>確かめています</span>';
        C.purchase().then((r) => { if (r && r.ok) { b.innerHTML = '<span>受け取りました</span>'; b.classList.add('ok'); redraw(); }
          else { b.innerHTML = `<span>${(R.iap && R.iap.message ? R.iap.message(r && r.reason) : '購入できませんでした').replace(/。.*/, '')}</span>`; }
          setTimeout(() => { b.disabled = false; b.classList.remove('ok'); b.innerHTML = h0; draw(); }, 2200); }); });
    }
    if (R.bus) { const f = () => { if (row.isConnected) redraw(); else R.bus.off('cont:n', f); }; R.bus.on('cont:n', f); }
    body.appendChild(row); return row; };

  // 開発者モードの欄（dev.js）：持ち数を変える
  (R.devExt = R.devExt || []).push(({ sec, line, el, root }) => {
    if (OFF) return; sec('復活の札（cont.js）'); const r = line();
    const show = () => { cnt.textContent = '持ち数 ' + P.n; };
    const cnt = el('span', 'v', ''); r.appendChild(cnt);
    for (const v of [0, 1, 3]) r.appendChild(el('button', 'b', '=' + v, () => { C.dev.set(v); show(); }));
    r.appendChild(el('button', 'b', '+1', () => { C.add(1, 'dev'); show(); })); show();
    root.appendChild(el('div', 'info', '負けの画面の「復活する」に使う。購入は開発者モードでだけ成功する（支払いは発生しない）。'));
  });
})();
