// forge.js（docs/119）：鍛冶（ガチャ）・刀の画面・鍛冶の演出・開発者モードの欄。クラシックのスクリプト（swords.js の後）。
//   値段・率・十振りの保証・解放・天井・研ぎは docs/110 §3（§8 の決定が優先）のとおり（下の RULE）。率は打つ前の画面に全部出す（App Store 審査ガイドライン 3.1.1）。コンプリートガチャは作らない。
//   通貨は R.meta.spend(n, why)・R.meta.tama()・R.meta.add('tama', n, why)（成長の担当、docs/110 §7）。R.meta がまだ無い間は、同じ口の仮の物（STUB）を使う。
//   演出：2D の canvas 一枚（3D はその間止める＝__slice.tick を空にする）。時間は t（秒）から全部を計算で決める＝どのコマも同じ画（撮影は seek(t)）。
//     溜め（炉の火・鎚の音）→ 予兆（火の粉の色＝段の鋼の温度の色）→ 昇格（稀に、最後の一打で色が一段上がる）→ 焼き入れ（湯気と閃光、刃文が浮く）→ 開封（鞘から抜け、名と段）。
//     神器刀は一枚絵（月輪・日輪・勾玉の輪と、立てた刀）。十振りは並べて、最高の段だけを溜める。初回から 1 タップで結果へ飛ばせる。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
  const W = () => R.swords;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // ───────────────────────── 決まり（docs/110 §3。§8 の決定を優先） ─────────────────────────
  //   rate：段ごとの率（%）。解放前の段の率は侍刀に足す（§8 S-4）。画面の表も引きも rates() の一つの表から読む。
  //   十振り 800 玉鋼（docs/120 §0.1。前は 900）・宝刀より上を 1 振り保証（§8 S-3。宝刀が鍛冶に入る前は名刀より上）。天井は戻らない式（§8 S-1・S-2）：国宝刀・神器刀が鍛冶に入ってから打った回数の通算で、100 回ごと・300 回ごとに選び札。
  const RULE = { one: 100, ten: 800, rate: [60, 30, 8, 1.8, 0.2], open: [0, 0, 2, 3, 5], forgeOpen: 1, cardK: 80, cardJ: 300, refund: [10, 30, 100, 500, 1500] };
  const SG = () => R.stages;
  const cleared = (n) => { const S = SG(); return !!(S && S.cleared && S.cleared(n)) || !!D.unlockAll; };
  const tierOpen = (t) => RULE.open[t] === 0 || cleared(RULE.open[t]);
  const forgeOpen = () => cleared(RULE.forgeOpen);
  const rates = () => { const r = RULE.rate.slice(); for (let t = 1; t < 5; t++) if (!tierOpen(t)) { r[0] += r[t]; r[t] = 0; } return r.map((p) => Math.round(p * 100) / 100); };
  const guardTier = () => (tierOpen(2) ? 2 : 1);   // 十振りの保証の段
  const leftK = (P) => RULE.cardK - (P.cK % RULE.cardK), leftJ = (P) => RULE.cardJ - (P.cJ % RULE.cardJ);

  // ───────────────────────── 通貨（R.meta が来るまでの仮。同じ口） ─────────────────────────
  const SKEY = 'kazekiri.forge.stub.v0';
  const STUB = { _stub: true, v: (() => { try { const o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && isFinite(o.tama)) return o.tama; } catch (e) { /* */ } return 1000; })(),
    tama() { return this.v; }, spend(n, why) { if (!(n > 0) || this.v < n) return false; this.v -= n; this.keep(); if (R.bus) R.bus.emit('meta:tama', { tama: this.v, d: -n, why }); return true; },
    add(kind, n, why) { if (kind !== 'tama' || !(n > 0)) return; this.v += n; this.keep(); if (R.bus) R.bus.emit('meta:tama', { tama: this.v, d: n, why }); },
    keep() { try { localStorage.setItem(SKEY, JSON.stringify({ tama: this.v })); } catch (e) { /* */ } } };
  const M = () => (R.meta && typeof R.meta.spend === 'function' && typeof R.meta.tama === 'function' ? R.meta : STUB);
  const tama = () => { try { return M().tama() | 0; } catch (e) { return 0; } };

  // ───────────────────────── 引き ─────────────────────────
  const D = { force: -1, unlockAll: false, rng: Math.random };   // 開発者モード：force＝次の一回の最高の段を確定、unlockAll＝段を全部開く
  const rollTier = (rng, min) => { const r = rates(); let sum = 0; for (let t = min; t < 5; t++) sum += r[t]; let x = rng() * sum; for (let t = min; t < 5; t++) { x -= r[t]; if (x < 0 && r[t] > 0) return t; } for (let t = 4; t >= min; t--) if (r[t] > 0) return t; return 0; };
  const pickOf = (rng, t) => { const L = W().TABLE.filter((s) => s.tier === t); return L[Math.floor(rng() * L.length) % L.length]; };
  // n 回打つ（玉鋼は呼ぶ側で払う）。sim＝保存を触らない（分布を確かめる時。数え o.c は渡した物を進める）
  function strike(n, o = {}) {
    const rng = o.rng || D.rng, P = o.sim ? (o.c = o.c || { cK: 0, cJ: 0, tK: 0, tJ: 0 }) : W().state(), out = [], force = o.force != null ? o.force : D.force; if (!o.sim) D.force = -1;
    const fi = force >= 0 ? Math.floor(rng() * n) : -1, g = guardTier();
    for (let i = 0; i < n; i++) {
      let t = i === fi ? clamp(force, 0, 4) : rollTier(rng, 0);
      if (n === 10 && i === n - 1 && out.every((x) => x.tier < g) && t < g) t = rollTier(rng, g);   // 十振りの保証
      if (tierOpen(3) && ++P.cK % RULE.cardK === 0) P.tK++;   // 選び札（戻らない数え）
      if (tierOpen(4) && ++P.cJ % RULE.cardJ === 0) P.tJ++;
      out.push({ tier: t, id: pickOf(rng, t).id });
    }
    if (!o.sim) { P.pulls += n; for (const r of out) { r.prev = W().has(r.id) ? W().togi(r.id) : -1; Object.assign(r, W().add(r.id, (s) => RULE.refund[s.tier]) || {}); } let back = 0; for (const r of out) back += r.refund || 0; if (back > 0) M().add('tama', back, 'forge:refund'); W().save(); }
    return out;
  }
  // 打つ（玉鋼を払って、演出へ）
  function buy(n, after) {
    if (!forgeOpen()) return { ok: false, why: 'lock' };
    const cost = n === 10 ? RULE.ten : RULE.one; if (tama() < cost) return { ok: false, why: 'tama', need: cost - tama() };
    let ok = false; try { ok = M().spend(cost, n === 10 ? 'forge:10' : 'forge:1'); } catch (e) { ok = false; } if (!ok) return { ok: false, why: 'tama', need: cost - tama() };
    const eq0 = W().equipped().id, res = strike(n); show(res, { after, n, eq0 }); return { ok: true, res };
  }

  // ───────────────────────── 画面の部品（home.js と同じ押し心地） ─────────────────────────
  const snd = (n) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n); } catch (e) { /* 無音でも進む */ } };
  const press = (el, fn, o = {}) => { el.classList.add('press');
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (el.disabled) return; el.classList.add('down'); });
    const up = () => el.classList.remove('down'); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (el.disabled) return; snd(o.snd || 'ui_ok'); if (R.home && R.home.haptic) R.home.haptic(o.h); fn(e); });
    return el; };
  const btn = (cls, html, fn, o) => { const b = $('button', cls, html); b.type = 'button'; return press(b, fn, o); };
  const host = () => document.getElementById('ui');
  const fmt = (n) => String(n | 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const pct = (p) => (p >= 10 ? String(p) : p.toFixed(1)).replace(/\.0$/, '') + '%';
  const mark = (t) => `<span class="mk" aria-hidden="true">${'<i></i>'.repeat(t + 1)}</span>`;   // 段の印：短い横線 1〜5 本（色でなく形で分かる。docs/112 §3.3）
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const thumb = (s, w, h, o = {}) => { const c = document.createElement('canvas'), k = DPR(); c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.scale(k, k);
    const len = w * 0.7; W().drawSword(x, s, w * 0.74, h * 0.3, len, Object.assign({ drawn: 0.42, glow: o.sil ? 0 : W().TIERS[s.tier].glow * 0.3 }, o)); return c; };   // 鞘から 4 割だけ抜いた姿：刃文・鞘・鍔・柄巻が 1 枚に入る
  // 層：前の層（ホームなど）を隠して重ねる。閉じたら戻す
  const stack = [];
  function sheet(cls, head, backLabel) {
    const h = host(), prev = h && h.lastElementChild && h.lastElementChild.classList.contains('kz') ? h.lastElementChild : null; if (prev) { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const L = $('div', 'kz kz-sheet ' + cls); L.dataset.kind = cls; L.appendChild($('div', 'kz-veil')); const body = $('div', 'body rise'); body.style.setProperty('--i', 1); L.appendChild(body);
    L.appendChild($('div', 'head vt rise', head)); L.appendChild($('div', 'fade'));
    const bar = $('div', 'kz-bar rise'); bar.style.setProperty('--i', 3); L.appendChild(bar);
    const close = () => { L.classList.add('out'); L.style.pointerEvents = 'none'; setTimeout(() => L.remove(), 300); const i = stack.indexOf(L); if (i >= 0) stack.splice(i, 1); if (prev && prev.parentNode) { prev.style.visibility = ''; requestAnimationFrame(() => prev.classList.add('in')); if (prev._redraw) prev._redraw(); } if (L._onClose) L._onClose(); };
    bar.appendChild(btn('back', backLabel || '戻る', close, { snd: 'ui_back' }));
    L._back = close; L.addEventListener('pointerdown', (e) => e.stopPropagation());
    h.appendChild(L); stack.push(L); void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in'));
    return { L, body, bar, close };
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length) { e.stopPropagation(); stack[stack.length - 1]._back(); } }, true);
  const css = () => { if (document.getElementById('kz-forge-css')) return; const l = document.createElement('link'); l.id = 'kz-forge-css'; l.rel = 'stylesheet'; l.href = 'css/forge.css'; document.head.appendChild(l); };
  css();

  // ───────────────────────── 刀の画面（一覧）：1 行に 1 振り。持っていない刀は影と「？？？」 ─────────────────────────
  function openSwords() {
    const { L, body } = sheet('kz-sw', '刀'); const S = W();
    const top = $('div', 'top'); body.appendChild(top);
    const draw = () => { const own = S.owned().length, eq = S.equipped(); top.innerHTML = `<span>使っている刀</span><b>${eq.name}</b><span class="n">持っている刀 ${own} / ${S.TABLE.length}</span>`;
      body.querySelectorAll('.tier,.lead').forEach((x) => x.remove());
      if (own <= 1) body.appendChild($('p', 'lead', forgeOpen() ? '鍛冶場で刀を打つと、ここに並びます。' : 'ステージ 1 をクリアすると、鍛冶場で刀を打てます。'));
      S.TIERS.forEach((T, ti) => { const list = S.TABLE.filter((s) => s.tier === ti), have = list.filter((s) => S.has(s.id)).length;
        const g = $('div', 'tier'); g.style.setProperty('--tc', T.ui); g.appendChild($('h3', '', `${mark(ti)}${T.name}<small>${have} / ${list.length}</small>`));
        for (const s of list) { const h = S.has(s.id), on = S.equipped().id === s.id, r = btn('row' + (h ? '' : ' no') + (on ? ' on' : ''), '', () => openDetail(s.id), { snd: 'ui_move' });
          r.appendChild(thumb(s, 150, 36, { sil: !h })); { const tx = $('span', 'tx'); tx.appendChild($('span', 'nm', h ? s.name : '？？？')); const sub = (h && S.togi(s.id) ? '研ぎ ＋' + S.togi(s.id) : ''); if (sub) tx.appendChild($('span', 'tg', sub)); r.appendChild(tx); } if (on) r.appendChild($('span', 'eqt', '使用中'));
          r.setAttribute('aria-label', h ? s.name : 'まだ持っていない' + T.name); g.appendChild(r); }
        body.appendChild(g); }); };
    draw(); L._redraw = draw; return L;
  }
  // 詳細：刀を大きく（画面の半分を刀に使う）。持っていない刀は影
  function openDetail(id) {
    const S = W(), s = S.get(id), T = S.TIERS[s.tier], h = S.has(id);
    const { L, body, bar } = sheet('kz-swd', ''); L.style.setProperty('--tc', T.ui);
    const pv = document.createElement('canvas'); pv.className = 'pv'; body.appendChild(pv);
    const paintPv = () => { const k = DPR(), w = pv.clientWidth || 390, hh = pv.clientHeight || 360; pv.width = w * k; pv.height = hh * k; const x = pv.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, hh);
      if (h) { const g = x.createRadialGradient(w * 0.5, hh * 0.46, 0, w * 0.5, hh * 0.46, hh * 0.5); g.addColorStop(0, S.rgba(T.heat, 0.1 + 0.05 * s.tier)); g.addColorStop(1, S.rgba(T.heat, 0)); x.fillStyle = g; x.fillRect(0, 0, w, hh); }
      const len = Math.min(w * 0.76, hh * 0.95); x.save(); x.translate(w * 0.5, hh * 0.47); x.rotate(-0.36); S.drawSword(x, s, len * 0.375, -len * 0.05, len, { sil: !h, glow: h ? T.glow * 0.45 : 0 }); S.drawSaya(x, s, len * 0.34, len * 0.1, len * 0.98, !h); x.restore();
      S.drawTsuba(x, s, w - 48, hh - 44, 26, { sil: !h }); };
    requestAnimationFrame(paintPv);
    const nr = $('div', 'nmrow'); nr.appendChild($('div', 'nm', h ? s.name : '？？？')); if (h) nr.appendChild($('div', 'yomi', s.yomi)); body.appendChild(nr);
    body.appendChild($('div', 'tierl', `${mark(s.tier)}${T.name}`));
    if (h) body.appendChild($('p', 'desc', s.desc));
    const tg = S.togi(id), eq = S.equipped(), pow = S.power(id), ab = S.AB[s.ab], dl = $('dl');
    if (h) {
      const cmp = eq.id === id ? '' : `<br><span class="sub">使っている${eq.name}は ×${S.power(eq.id).toFixed(2)}</span>`;
      dl.innerHTML = `<dt>威力</dt><dd><b>×${pow.toFixed(2)}</b>　相手の構えを崩す量${cmp}</dd>`
        + `<dt>アビリティ</dt><dd><b>${ab.name}</b><br>${S.abText(id)}</dd>`
        + `<dt>研ぎ</dt><dd><span class="pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= tg ? 'on' : ''}"></i>`).join('')}</span>＋${tg}${tg < 5 ? `<br><span class="sub">同じ刀がもう 1 振り出ると ＋${tg + 1}（威力 ×${S.powAt(id, tg + 1).toFixed(2)}）</span>` : '<br><span class="sub">上限です。次からは玉鋼に戻します</span>'}</dd>`;
    } else dl.innerHTML = `<dt>手に入れ方</dt><dd>${!tierOpen(s.tier) ? `ステージ ${RULE.open[s.tier]} をクリアすると、鍛冶場で出るようになります` : '鍛冶場で打つと出ることがあります'}</dd>`;
    body.appendChild(dl);
    if (h) { const on = eq.id === id; const go = btn('go' + (on ? ' now' : ''), on ? '<span>使っている刀</span>' : '<span>この刀にする</span><i class="wind" aria-hidden="true"></i>', () => { if (S.equipped().id === id) return; S.equip(id); go.classList.add('now'); go.innerHTML = '<span>使っている刀</span>'; }, { h: 'heavy' }); bar.appendChild(go); }
    return L;
  }

  // ───────────────────────── 鍛冶場：炉の火が主役。率・天井の残り・玉鋼を、打つボタンと同じ画面に ─────────────────────────
  function openForge() { loadJu();
    if (!forgeOpen()) return null;
    const { L, body } = sheet('kz-fg', '鍛冶場'); L.insertBefore($('div', 'glow'), L.firstChild.nextSibling);
    const top = $('div', 'tama'); L.appendChild(top);
    const rt = $('div', 'rates'); body.appendChild(rt);
    const st = $('div', 'strike rise'); st.style.setProperty('--i', 2); L.appendChild(st);
    const pity = $('div', 'pity'); st.appendChild(pity);
    const b1 = btn('hit', `<span>一振り打つ</span><small>玉鋼 ${RULE.one}</small>`, () => go(1), { h: 'heavy' }), n1 = $('div', 'need');
    const b10 = btn('hit', `<span>十振り打つ</span><small>玉鋼 ${fmt(RULE.ten)}</small>`, () => go(10), { h: 'heavy' }), n10 = $('div', 'need');
    st.appendChild(b1); st.appendChild(n1); st.appendChild(b10); st.appendChild(n10);
    const draw = () => { const P = W().state(), r = rates();
      top.innerHTML = `玉鋼<b>${fmt(tama())}</b>`;
      rt.innerHTML = `<h3>出る割合（一振りごと）</h3>` + W().TIERS.map((T, t) => { const lk = !tierOpen(t); return `<div class="rt${lk ? ' lk' : ''}" style="--tc:${T.ui}">${mark(t)}<span class="t">${T.name}</span><span class="n">${lk ? `ステージ ${RULE.open[t]} クリアで出ます` : ''}</span>${lk ? '' : `<span class="p">${pct(r[t])}</span>`}</div>`; }).join('')
        + `<p class="note">${[1, 2, 3, 4].some((t) => !tierOpen(t)) ? 'まだ出ない段の割合は、侍刀に足してあります。' : ''}同じ刀が出ると研がれて、威力が上がります（＋5 まで）。</p>`;
      rt.appendChild(btn('more', '出る割合を見る', () => openRates(), { snd: 'ui_move' }));
      pity.innerHTML = tierOpen(3) ? `<span>あと <b>${leftK(P)}</b> 回で、国宝刀を 1 振り選べます</span><span class="gauge"><i style="width:${((RULE.cardK - leftK(P)) / RULE.cardK * 100).toFixed(1)}%"></i></span>`
        + (tierOpen(4) ? `<span class="j">あと ${leftJ(P)} 回で、神器刀を 1 振り選べます</span>` : '')
        : '<span>国宝刀はステージ 3 をクリアすると出ます。そこから ' + RULE.cardK + ' 回ごとに、国宝刀を 1 振り選べます。</span>';
      const t = tama(); b1.disabled = t < RULE.one; b10.disabled = t < RULE.ten;
      n1.textContent = t < RULE.one ? `玉鋼があと ${fmt(RULE.one - t)} 足りません` : '';
      n10.textContent = t < RULE.ten ? `玉鋼があと ${fmt(RULE.ten - t)} 足りません` : `${W().TIERS[guardTier()].name}より上が 1 振り以上出ます`;
      if (t < RULE.ten && R.meta && typeof R.meta.openShop === 'function') (t < RULE.one ? n1 : n10).appendChild(btn('buy', '玉鋼を買う', () => R.meta.openShop('forge'), { snd: 'ui_move' }));
      if (P.tK + P.tJ > 0 && !L._picked) { L._picked = true; setTimeout(() => openPick(), 300); } };
    const go = (n) => { const r = buy(n, () => { draw(); }); if (!r.ok) draw(); };
    draw(); L._redraw = () => { L._picked = false; draw(); };
    const onT = () => { if (L.parentNode) draw(); }; if (R.bus) R.bus.on('meta:tama', onT); L._onClose = () => { if (R.bus) R.bus.off('meta:tama', onT); };
    return L;
  }
  // 出る割合（35 振り全部。1 振りあたりの割合は、段の割合をその段の振り数で割った物）
  // 玉鋼 n を円に直す（上の側）：今の包み（R.meta.PACKS。アプリでは R.iap.packs から量が入る）のうち、玉鋼 1 つあたりがいちばん高い値段で数え、千円の単位で上に丸める。包みが無ければ出さない
  const yenRough = (n) => { const Mm = M(), PK = Mm && (typeof Mm.yenPerTama === 'function' ? null : Mm.PACKS); let k = 0;
    if (Mm && typeof Mm.yenPerTama === 'function') { try { k = +Mm.yenPerTama('max') || 0; } catch (e) { k = 0; } }   // 成長の担当の関数があれば、そちらを使う
    else if (Array.isArray(PK)) for (const p of PK) { const t = (+p.tama || 0) + (+p.bonus || 0); if (t > 0 && +p.yen > 0) k = Math.max(k, p.yen / t); }
    if (!(k > 0)) return ''; const y = Math.ceil(n * k / 1000) * 1000;
    return y >= 10000 ? `${(y / 10000).toFixed(y % 10000 ? (y % 1000 ? 2 : 1) : 0).replace(/\.0+$/, '')} 万円` : `${fmt(y)} 円`; };
  function openRates() {
    const { body } = sheet('kz-rates', '出る割合', '閉じる'), r = rates(), S = W(), g0 = S.TIERS[guardTier()].name;
    body.appendChild($('p', 'note', `一振りごとの割合です。十振り（玉鋼 ${fmt(RULE.ten)}）では、最後の一振りの前までに${g0}より上が出ていない時だけ、最後の一振りを${g0}より上から選び直します。`));
    { const yk = yenRough(RULE.cardK * RULE.one), yj = yenRough(RULE.cardJ * RULE.one);   // 天井までの最大の額（docs/120 §0.1）。円は書き込まず、今の包みから出す
      body.appendChild($('p', 'note ceil', `国宝刀の選び札まで最大 ${RULE.cardK} 回${yk ? `（約 ${yk}）` : ''}・神器刀の選び札まで最大 ${RULE.cardJ} 回${yj ? `（約 ${yj}）` : ''}`));
      if (yk) body.appendChild($('p', 'note sub', `額は、一振りずつ打った時の玉鋼を、玉鋼 1 つあたりがいちばん高い包みの値段で数え、千円の単位で上に丸めた物です。打った回数の数えは、当たりが出ても戻りません。`)); }
    S.TIERS.forEach((T, t) => { const list = S.TABLE.filter((s) => s.tier === t), g = $('div', 'tier'); g.style.setProperty('--tc', T.ui);
      g.appendChild($('h3', '', `${mark(t)}<span>${T.name}</span><span class="p">${tierOpen(t) ? pct(r[t]) : 'まだ出ません'}</span>`));
      for (const s of list) g.appendChild($('div', 'rr', `<span>${s.name}</span><span class="p">${tierOpen(t) ? (r[t] / list.length).toFixed(2) + '%' : '—'}</span>`)); body.appendChild(g); });
  }
  // 選び札：国宝刀（RULE.cardK＝80 回ごと）・神器刀（RULE.cardJ＝300 回ごと）を 1 振り選ぶ
  function openPick() {
    const S = W(), P = S.state(); if (P.tK + P.tJ <= 0) return; const tier = P.tJ > 0 ? 4 : 3;
    const { body, bar, close } = sheet('kz-pick', '選び札', '後で選ぶ'); let sel = null; const rows = [];
    body.appendChild($('p', 'note', `打った回数が ${tier === 4 ? RULE.cardJ : RULE.cardK} 回に届きました。${S.TIERS[tier].name}を 1 振り選べます。（残りの札：国宝刀 ${P.tK} 枚・神器刀 ${P.tJ} 枚）`));
    for (const s of S.TABLE.filter((x) => x.tier === tier)) { const r = btn('row', '', () => { sel = s.id; rows.forEach((x) => x.classList.toggle('on', x._id === sel)); ok.disabled = false; }, { snd: 'ui_move' }); r._id = s.id; r.appendChild(thumb(s, 150, 36)); { const tx = $('span', 'tx'); tx.appendChild($('span', 'nm', s.name)); tx.appendChild($('span', 'tg', S.has(s.id) ? (S.togi(s.id) < 5 ? `研ぎ ＋${S.togi(s.id)} → ＋${S.togi(s.id) + 1}` : '研ぎは上限') : 'まだ持っていない')); r.appendChild(tx); } rows.push(r); body.appendChild(r); }
    const ok = btn('go', '<span>この刀を受け取る</span><i class="wind" aria-hidden="true"></i>', () => { if (!sel) return; if (tier === 4) { if (P.tJ <= 0) return; P.tJ--; } else { if (P.tK <= 0) return; P.tK--; } const prev = S.has(sel) ? S.togi(sel) : -1, rr = S.add(sel, (s) => RULE.refund[s.tier]); if (rr.refund) M().add('tama', rr.refund, 'forge:refund'); S.save(); close(); show([Object.assign({ tier, prev }, rr)], { reveal: true, eq0: S.equipped().id }); }, { h: 'heavy' });
    ok.disabled = true; bar.appendChild(ok);
  }

  // ───────────────────────── 演出 ─────────────────────────
  const HEAT0 = '#ff6a2a';
  const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const cmix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => { const c = hexRGB(h); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`; };
  const hrand = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 0.5) * 43758.5453; return v - Math.floor(v); };
  // 予定：何時に何が起きるか（t 秒）。tiers＝並べる刀の段、best＝最高の段（溜めるのはこれ）
  function plan(res, o) {
    const best = res.reduce((m, r) => Math.max(m, r.tier), 0), bi = res.findIndex((r) => r.tier === best), ten = res.length > 1, rng = o.rng || Math.random;
    const promo = o.promo != null ? o.promo : best >= 1 && rng() < (best >= 3 ? 0.28 : best === 2 ? 0.2 : 0.1);   // 昇格（稀）：最後の一打の前まで一段下の色を見せる
    const n = o.reveal ? 0 : [3, 3, 4, 5, 6][best] + (ten ? 1 : 0), gaps = []; let t = 0.8;
    for (let i = 0; i < n; i++) { gaps.push(t); t += i === n - 2 && best >= 2 ? 0.95 + 0.15 * best : 0.58 - 0.02 * Math.min(i, 4); }
    const strikes = gaps.map((ts, i) => ({ t: ts, shown: i === 0 ? 0 : promo && i < n - 1 ? best - 1 : best, last: i === n - 1 }));
    const tq = o.reveal ? 0.3 : t + 0.25 + 0.1 * best;   // 焼き入れ
    const tr = tq + 0.9 + 0.15 * best;   // 開封（刀が現れる）
    const jingi = best === 4, tj = tr, tjEnd = jingi ? tj + 4.6 : tj;
    const tGrid = ten ? tjEnd + 0.2 : -1, cellAt = [], tBest = [];
    if (ten) { let c = tGrid + 0.35; res.forEach((r, i) => { cellAt.push(c); if (i === bi && best >= 2) { tBest.push(c); c += 0.9 + 0.3 * best; } else c += 0.14; }); }
    const tEnd = ten ? cellAt[cellAt.length - 1] + 0.6 : tjEnd + 2.4;
    return { res, best, bi, ten, promo, strikes, tq, tr, jingi, tj, tjEnd, tGrid, cellAt, tBest, tEnd, reveal: !!o.reveal };
  }
  let SH = null;
  function show(res, o = {}) {
    if (SH) SH.end(true);
    const S = W(), P = S.state(), pl = plan(res, o), el = $('div', 'kz-show'), cv = document.createElement('canvas'), ui = $('div', 'ui'); el.appendChild(cv); el.appendChild(ui);
    document.body.appendChild(el);
    const skip = $('div', 'skip', '飛ばす'); ui.appendChild(skip); skip.classList.add('on');   // 初回から飛ばせる（§8）
    const k = DPR(), w = el.clientWidth || 390, h = el.clientHeight || 844; cv.width = Math.round(w * k); cv.height = Math.round(h * k); const x = cv.getContext('2d'); x.scale(k, k);
    // 3D を止める（演出の間は描かない）
    const Lx = window.__slice; let tick0 = null; if (Lx && typeof Lx.tick === 'function' && !Q.has('forge3d')) { tick0 = Lx.tick; Lx.tick = () => {}; }
    const t0 = performance.now(); let raf = 0, done = false, jumped = false, played = {};
    loadJu(); const st = { o, el, cv, ui, x, w, h, pl, t: 0, clock: null, resEl: null, gridEl: null, cells: [], skip };
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); if (tick0 && Lx) Lx.tick = tick0; el.remove(); SH = null; if (!quiet && o.after) o.after(); };
    st.end = end; SH = st;
    const timeNow = () => (st.clock != null ? st.clock : (performance.now() - t0) / 1000 + (st.jumpBy || 0));
    // 触れる：結果へ飛ぶ（初回から）。結果が出ていれば閉じる（ボタンで）
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const t = timeNow(); if (t >= pl.tEnd - 0.05) return; st.jumpBy = (st.jumpBy || 0) + (pl.tEnd - t); jumped = true; });
    const sfxAt = (key, t, fn) => { if (played[key] || st.clock != null) return; if (timeNow() >= t) { played[key] = 1; if (!jumped || key === 'end') fn(); } };
    const frame = () => { if (done) return; const t = timeNow(); st.t = t;
      try { if (!st.broken) draw(st, t);
      // 音（撮影の時は鳴らさない）
      pl.strikes.forEach((s, i) => sfxAt('s' + i, s.t, () => { hammer(s.shown, s.last, i); }));
      if (pl.promo) sfxAt('promo', pl.strikes.length ? pl.strikes[pl.strikes.length - 1].t : 0, () => { try { R.audio.sfx('tier_up', { gain: 1.4 }); } catch (e) { /* */ } });
      sfxAt('q', pl.tq, () => quench(pl.best)); sfxAt('r', pl.tr, () => revealSnd(pl.best));
      pl.tBest.forEach((tb, i) => sfxAt('b' + i, tb, () => revealSnd(pl.best)));
      pl.cellAt.forEach((tc, i) => sfxAt('c' + i, tc, () => { try { R.audio.sfx('tap', { rate: 1 + 0.06 * i, gain: 1.2 }); } catch (e) { /* */ } }));
      overlay(st, t); }
      catch (e) { console.error('[forge 演出]', e);
        if (st.broken) { end(); return; }   // 結果の画面でも失敗：閉じる（3D は end が戻す）
        st.broken = true; if (tick0 && Lx) { Lx.tick = tick0; tick0 = null; }   // 3D を先に戻す
        st.jumpBy = (st.jumpBy || 0) + Math.max(0, pl.tEnd - t); jumped = true; }   // 次のコマで結果の画面（ボタン付き）へ
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    if (!P.seen) { P.seen = 1; S.save(); }
    return st;
  }
  // 音（docs/121 §4.1：音はコードで合成しない。素材の高さと長さだけを変える）
  //   鎚＝弾きの音（blocked）を低く＋太鼓（don）。焼き入れの「ジュッ」＝川の音（amb/s3_river：水の泡立ちと擦れ）を 1.35 倍に上げ、頭の 1 秒だけを鳴らして消す。湯気の立ち上がり＝素振りの風（whoosh）を低く
  const A = () => R.audio;
  const hammer = (tier, last, i) => { const a = A(); if (!a || !a.sfx) return; try { a.sfx('blocked', { rate: 0.62 + 0.05 * tier + (last ? 0.04 : 0), gain: 1.1 + 0.15 * tier }); a.sfx('don', { rate: 0.7, gain: 0.6 + (last ? 0.5 : 0) + 0.1 * tier }); if (last && tier >= 3) a.sfx('perfect', { rate: 0.8, gain: 0.9 }); } catch (e) { /* */ } };
  const JU = { src: 'assets/audio/amb/s3_river.mp3', buf: null, busy: false };
  const loadJu = () => { const a = A(); if (JU.buf || JU.busy || !a || !a.ctx || typeof fetch !== 'function') return; JU.busy = true;
    fetch(JU.src).then((r) => r.arrayBuffer()).then((ab) => a.ctx.decodeAudioData(ab)).then((b) => { JU.buf = b; }).catch(() => { /* 無くても演出は進む（湯気の風だけ） */ }).then(() => { JU.busy = false; }); };
  const quench = (tier) => { const a = A(); if (!a) return; try {
      if (JU.buf && a.ctx && a.sfxBus) { const c = a.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), pk = 0.5 + 0.06 * tier, len = 0.9 + 0.08 * tier;
        s.buffer = JU.buf; s.playbackRate.value = 1.35; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + 0.012); g.gain.setTargetAtTime(0, t + 0.1, len / 4); s.connect(g); g.connect(a.sfxBus);
        s.start(t, 2 + Math.random() * 20); s.stop(t + len + 0.4); s.onended = () => { try { g.disconnect(); } catch (e) { /* */ } }; }
      else loadJu();
      if (a.sfx) a.sfx('whoosh', { rate: 0.7, gain: 0.8 }); } catch (e) { /* */ } };
  const revealSnd = (tier) => { const a = A(); if (!a || !a.sfx) return; try { a.sfx('koiguchi', { gain: 1.2 }); if (tier >= 2) a.sfx('glint', { gain: 1.3, rate: 0.9 }); if (tier >= 3) a.sfx('boss_bell', { gain: 0.9 }); if (tier >= 4) a.sfx('clear', { gain: 1.1 }); } catch (e) { /* */ } };

  // 鍛冶場の道具：奥の火床（炭の火）と、木の台に据えた金床（日本の鍛冶の金床は、角の無い四角の鉄の塊を、地面に埋めた木の台に据える）
  function anvil(x, w, h, ax, ay, fire, fireK, flick, t) {
    // 火床：左奥の、炭が赤く透ける口。炎の舌が揺れる（t から決まる）
    const hx = w * 0.14, hy = h * 0.4, hw = w * 0.46; x.save();
    x.fillStyle = '#07050a'; x.beginPath(); x.ellipse(hx, hy + 18, hw * 0.62, 26, 0, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'lighter';
    const cg = x.createRadialGradient(hx, hy + 14, 0, hx, hy + 14, hw * 0.7); cg.addColorStop(0, rgba(fire, 0.55 * fireK * flick)); cg.addColorStop(0.3, rgba(fire, 0.2 * fireK)); cg.addColorStop(1, rgba(fire, 0)); x.fillStyle = cg; x.fillRect(hx - hw, hy - hw * 0.8, hw * 2, hw * 1.4);
    for (let i = 0; i < 7; i++) { const ph = t * (1.3 + 0.6 * hrand(i, 31)) + hrand(i, 32) * 6, bx0 = hx - hw * 0.42 + hw * 0.84 * hrand(i, 33), fh = (26 + 34 * hrand(i, 34)) * (0.65 + 0.35 * Math.sin(ph * 2.3)) * fireK, lean = 5 * Math.sin(ph);
      x.save(); x.translate(bx0 + lean, hy + 12 - fh * 0.45); x.scale(0.32, 1); const fg = x.createRadialGradient(0, 0, 0, 0, 0, fh * 0.6); fg.addColorStop(0, rgba(fire, 0.3)); fg.addColorStop(1, rgba(fire, 0)); x.fillStyle = fg; x.fillRect(-fh, -fh, fh * 2, fh * 2); x.restore(); }
    for (let i = 0; i < 30; i++) { const cx0 = hx - hw * 0.5 + hw * hrand(i, 41), cy0 = hy + 12 + 10 * hrand(i, 42), r = 1.5 + 2.2 * hrand(i, 43), b = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * (1.5 + 2.5 * hrand(i, 44)) + i)); x.fillStyle = rgba(cmix('#5a1206', fire, b * 0.8), 0.55 * fireK); x.beginPath(); x.arc(cx0, cy0, r, 0, Math.PI * 2); x.fill(); }
    x.restore();
    // 木の台（切り株）：下へ続く。上の縁だけ炉の火で照る
    const tw = w * 0.6, ty = ay + 36; x.save();
    const sg = x.createLinearGradient(ax - tw / 2, 0, ax + tw / 2, 0); sg.addColorStop(0, '#0a0607'); sg.addColorStop(0.5, '#1a0f0e'); sg.addColorStop(1, '#0c0708'); x.fillStyle = sg;
    const fy = h * 0.86; const fl = x.createLinearGradient(0, fy - 30, 0, h); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(0.2, 'rgba(14,8,10,.9)'); fl.addColorStop(1, '#0c0709'); x.save(); x.fillStyle = fl; x.fillRect(-20, fy - 30, w + 40, h - fy + 60); x.restore(); x.fillStyle = sg;
    x.beginPath(); x.moveTo(ax - tw / 2, ty); x.lineTo(ax - tw / 2 - 8, fy); x.quadraticCurveTo(ax, fy + 16, ax + tw / 2 + 8, fy); x.lineTo(ax + tw / 2, ty); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { const lx = ax - tw / 2 + tw * (i + 0.5) / 9 + 4 * hrand(i, 61); x.beginPath(); x.moveTo(lx, ty + 14); x.lineTo(lx + (lx - ax) * 0.03, fy + 6); x.stroke(); }
    x.fillStyle = '#160d0c'; x.beginPath(); x.ellipse(ax, ty, tw / 2, 12, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = rgba(fire, 0.3 * fireK); x.lineWidth = 1.5; x.beginPath(); x.ellipse(ax, ty, tw / 2, 12, 0, Math.PI * 1.02, Math.PI * 1.98); x.stroke();
    // 金床：上の面（薄い平行四辺形、火で照る）と前の面（暗い鉄）
    const L0 = ax - w * 0.3, R0 = ax + w * 0.26, d = 9, fh = 42;
    const tg = x.createLinearGradient(L0, 0, R0, 0); tg.addColorStop(0, rgba(cmix('#2a1c1c', fire, 0.35), 1)); tg.addColorStop(0.5, rgba(cmix('#241a1e', fire, 0.22), 1)); tg.addColorStop(1, '#1a1418'); x.fillStyle = tg;
    x.beginPath(); x.moveTo(L0, ay); x.lineTo(R0, ay); x.lineTo(R0 + 10, ay - d); x.lineTo(L0 + 14, ay - d); x.closePath(); x.fill();
    const ff = x.createLinearGradient(0, ay, 0, ay + fh); ff.addColorStop(0, '#1c161c'); ff.addColorStop(1, '#0a080c'); x.fillStyle = ff; x.fillRect(L0, ay, R0 - L0, fh);
    x.fillStyle = '#08060a'; x.beginPath(); x.moveTo(R0, ay); x.lineTo(R0 + 10, ay - d); x.lineTo(R0 + 10, ay + fh - d); x.lineTo(R0, ay + fh); x.closePath(); x.fill();
    x.strokeStyle = rgba(fire, 0.6 * fireK); x.lineWidth = 1.2; x.beginPath(); x.moveTo(L0, ay + 0.5); x.lineTo(R0, ay + 0.5); x.stroke();
    x.strokeStyle = rgba(fire, 0.18 * fireK); x.beginPath(); x.moveTo(L0 + 0.5, ay); x.lineTo(L0 + 0.5, ay + fh); x.stroke();
    x.restore();
  }
  // ───────── 描く（t から全部決まる） ─────────
  function draw(st, t) {
    const { x, w, h, pl } = st, S = W(), TI = S.TIERS, best = pl.best, bestRes = pl.res[pl.bi], bs = S.get(bestRes.id);
    const sk = pl.strikes, nS = sk.length; let cur = -1; for (let i = 0; i < nS; i++) if (t >= sk[i].t) cur = i;
    const shown = cur >= 0 ? sk[cur].shown : 0, omen = cur >= 1 ? TI[shown].heat : HEAT0, finalHit = nS > 0 && cur === nS - 1 ? sk[cur].t : -9;
    // 揺れ
    let sx = 0, sy = 0; if (cur >= 0) { const dt = t - sk[cur].t, A0 = sk[cur].last ? 4 + 3 * best : 2 + shown; sx = A0 * Math.exp(-dt * 16) * Math.sin(dt * 95); sy = A0 * 0.6 * Math.exp(-dt * 16) * Math.cos(dt * 80); }
    if (t > pl.tq && t < pl.tq + 0.5) { const dt = t - pl.tq; sx += 6 * Math.exp(-dt * 10) * Math.sin(dt * 70); }
    x.save(); x.clearRect(0, 0, w, h); x.translate(sx, sy);
    const inForge = !pl.reveal && t < pl.tr + 0.4, fireK = inForge ? (0.7 + 0.3 * sm(0, 0.6, t)) * (0.65 + 0.35 * sm(0, Math.max(1, nS), cur + 1)) : 0;
    // 背景：炉の暗がり
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#06040c'); bg.addColorStop(0.6, '#0f0816'); bg.addColorStop(1, '#1a0c10'); x.fillStyle = bg; x.fillRect(-20, -20, w + 40, h + 40);
    const fire = cmix(HEAT0, omen, cur >= 1 ? 0.85 : 0), flick = 0.82 + 0.1 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1 + 1);
    if (fireK > 0) { x.save(); x.globalCompositeOperation = 'lighter'; const fg = x.createRadialGradient(w * 0.5, h * 1.02, 0, w * 0.5, h * 1.02, h * 0.62); fg.addColorStop(0, rgba(fire, 0.75 * fireK * flick)); fg.addColorStop(0.35, rgba(fire, 0.28 * fireK * flick)); fg.addColorStop(1, rgba(fire, 0)); x.fillStyle = fg; x.fillRect(-20, -20, w + 40, h + 40);
      // 火の粉（下から昇る。予兆の色）
      for (let i = 0; i < 70; i++) { const life = 2.2 + 2 * hrand(i, 1), ph = ((t + hrand(i, 2) * life) % life) / life, ex = w * (0.15 + 0.7 * hrand(i, 3)) + 30 * Math.sin(ph * 6 + i), ey = h * (1.02 - 0.75 * ph), a = Math.sin(Math.PI * ph) * fireK * (0.5 + 0.5 * hrand(i, 4));
        const col = hrand(i, 5) < 0.55 + 0.1 * shown ? fire : HEAT0; x.fillStyle = rgba(col, a); x.fillRect(ex, ey, 1.6 + hrand(i, 6) * 1.6, 1.6 + hrand(i, 6) * 1.6); }
      x.restore(); }
    const ax = w * 0.5, ay = h * 0.6, len = w * 0.64, bx = ax + len * 0.5, by = ay - 18;
    if (inForge) {
      const fade = 1 - sm(pl.tr - 0.1, pl.tr + 0.35, t);
      x.save(); x.globalAlpha = fade;
      anvil(x, w, h, ax, ay, fire, fireK, flick, t);
      // 刀身（赤熱 → 焼き入れで冷めて刃文が浮く）
      const heat = t < pl.tq ? 1 : 1 - sm(pl.tq, pl.tq + 0.5, t), hc = cmix(HEAT0, omen, 0.9);
      S.drawSword(x, bs, bx, by, len, { bare: true, heat: heat * (0.85 + 0.15 * flick), heatCol: hc, glow: heat > 0.2 ? 0.25 : TI[best].glow * sm(pl.tq + 0.3, pl.tq + 0.8, t) });
      // 鎚（右上の支点から振り下ろす）
      if (t < pl.tq) { const px = w * 1.02, py = h * 0.18, ix = ax - len * 0.02, iy = by - 6, R0 = Math.hypot(ix - px, iy - py), aHit = Math.atan2(iy - py, ix - px);
        let ang = aHit - 0.95; if (nS) { const nx = sk.find((s) => s.t > t), pv = cur >= 0 ? sk[cur].t : 0.2; if (nx) { const u = (t - pv) / (nx.t - pv); ang = u < 0.12 ? aHit - 0.1 * u / 0.12 : u < 0.82 ? lerp(aHit - 0.1, aHit - 0.95, Math.pow((u - 0.12) / 0.7, 0.6)) : lerp(aHit - 0.95, aHit, Math.pow((u - 0.82) / 0.18, 2.2)); } else ang = aHit - 0.2 * sm(pv, pv + 0.5, t); }
        x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = '#120d14'; x.fillRect(0, -5, R0 - 6, 10); x.strokeStyle = rgba(fire, 0.35 * fireK); x.lineWidth = 1; x.strokeRect(0, -5, R0 - 6, 10);
        x.translate(R0, 0); x.fillStyle = '#17111a'; x.fillRect(-26, -46, 40, 70); x.fillStyle = rgba(fire, 0.4 * fireK); x.fillRect(-26, 20, 40, 4); x.restore(); }
      x.restore();
      // 火花（打つたび。色＝予兆）
      x.save(); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i <= cur; i++) { const s = sk[i], dt = t - s.t; if (dt > 1.1) continue; const col = i === 0 ? HEAT0 : TI[s.shown].heat, n = 34 + 14 * s.shown + (s.last ? 40 : 0), ix = ax - len * 0.02, iy = by - 4;
        for (let j = 0; j < n; j++) { const life = 0.35 + 0.6 * hrand(j, i + 9); if (dt > life) continue; const a = -Math.PI * (0.05 + 0.9 * hrand(j, i + 3)), sp = (260 + 520 * hrand(j, i + 5)) * (s.last ? 1.25 : 1), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp;
          const px = ix + vx * dt, py = iy + vy * dt + 0.5 * 1100 * dt * dt, k = 1 - dt / life, ln = 0.022; x.strokeStyle = rgba(col, k); x.lineWidth = 1.2 + (s.shown >= 3 ? 0.8 : 0); x.beginPath(); x.moveTo(px, py); x.lineTo(px - vx * ln, py - (vy + 1100 * dt) * ln); x.stroke(); }
        // 閃き
        const fk = Math.exp(-dt * (s.last ? 7 : 12)) * (s.last ? 1 : 0.55); if (fk > 0.01) { const r0 = w * (s.last ? 0.9 : 0.45), g = x.createRadialGradient(ix, iy, 0, ix, iy, r0); g.addColorStop(0, rgba('#ffffff', 0.7 * fk)); g.addColorStop(0.2, rgba(col, 0.45 * fk)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(-20, -20, w + 40, h + 40); }
        // 風の筋（宝刀より上の予兆）
        if (s.shown >= 2 && dt < 1.0) { x.strokeStyle = rgba(col, 0.5 * (1 - dt)); x.lineWidth = 1; for (let j = 0; j < 3 + 2 * s.shown; j++) { const yy = h * (0.2 + 0.6 * hrand(j, i + 21)), xx = -w + (w * 3) * (dt / 1.0) * (0.7 + 0.5 * hrand(j, i + 22)); x.beginPath(); x.moveTo(xx, yy); x.bezierCurveTo(xx + w * 0.3, yy - 12, xx + w * 0.5, yy + 10, xx + w * 0.8, yy - 4); x.stroke(); } } }
      // 昇格：最後の一打で色が一段上がる（白い環が広がる）
      if (pl.promo && finalHit > 0) { const dt = t - finalHit; if (dt < 0.9) { x.strokeStyle = rgba(TI[best].heat, 1 - dt / 0.9); x.lineWidth = 3; x.beginPath(); x.arc(ax, by, 20 + dt * w * 1.4, 0, Math.PI * 2); x.stroke(); x.lineWidth = 1; x.beginPath(); x.arc(ax, by, 10 + dt * w * 0.9, 0, Math.PI * 2); x.stroke(); } }
      // 焼き入れ：閃光と湯気
      if (t >= pl.tq) { const dt = t - pl.tq; const fk = Math.exp(-dt * 4); x.fillStyle = rgba(cmix('#ffffff', TI[best].heat, 0.4), 0.85 * fk); x.fillRect(-20, -20, w + 40, h + 40); }
      x.restore();
      if (t >= pl.tq) { const dt = t - pl.tq; x.save(); for (let j = 0; j < 30; j++) { const life = 0.9 + 0.8 * hrand(j, 51); if (dt > life) continue; const u = dt / life, px = bx - len * hrand(j, 52) + 20 * Math.sin(u * 4 + j), py = by - 60 * u * (1 + hrand(j, 53)) - 20, r = 14 + 60 * u * (0.6 + hrand(j, 54));
        const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(240,236,246,${(0.35 * (1 - u)).toFixed(3)})`); g.addColorStop(1, 'rgba(240,236,246,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); } x.restore(); }
    }
    // 開封：段の色の地に、鞘から抜ける刀
    const tr = pl.tr; if (t >= tr - 0.1 && !(pl.jingi && t < pl.tjEnd)) { const k = sm(tr - 0.1, tr + 0.5, t); revealScene(st, t, bs, best, k, (t - tr), pl.ten ? sm(pl.tGrid, pl.tGrid + 0.5, t) : 0); }
    if (pl.jingi && t >= pl.tj - 0.1 && t < pl.tjEnd + 0.6) ichimai(st, t - pl.tj, bs, sm(pl.tj - 0.1, pl.tj + 0.4, t) * (1 - sm(pl.tjEnd, pl.tjEnd + 0.6, t)));
    // 十振り：最高の段の所で閃く
    pl.tBest.forEach((tb) => { const dt = t - tb; if (dt > 0 && dt < 0.8) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rgba(TI[best].heat, 0.5 * Math.exp(-dt * 5)); x.fillRect(-20, -20, w + 40, h + 40); x.restore(); } });
    // 入り（黒から）
    if (t < 0.12 && !pl.reveal) { x.fillStyle = `rgba(7,5,14,${(0.5 * (1 - t / 0.12)).toFixed(3)})`; x.fillRect(-20, -20, w + 40, h + 40); }
    x.restore();
  }
  // 開封の画
  function revealScene(st, t, s, tier, k, dt, gridK) {
    const { x, w, h } = st, S = W(), T = S.TIERS[tier]; x.save(); x.globalAlpha = k * (1 - 0.82 * gridK);
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0a0814'); bg.addColorStop(0.5, cmix('#120c1e', T.heat, 0.12 + 0.05 * tier)); bg.addColorStop(1, '#0a0814'); x.fillStyle = bg; x.fillRect(-20, -20, w + 40, h + 40);
    x.globalCompositeOperation = 'lighter';
    const cy = h * 0.46, g = x.createRadialGradient(w * 0.42, cy, 0, w * 0.42, cy, w * (0.5 + 0.12 * tier)); g.addColorStop(0, rgba(T.heat, 0.18 + 0.1 * tier)); g.addColorStop(1, rgba(T.heat, 0)); x.fillStyle = g; x.fillRect(-20, -20, w + 40, h + 40);
    // 風の線（横に流れる）
    const nl = 6 + 4 * tier; x.lineWidth = 1; for (let j = 0; j < nl; j++) { const sp = 0.25 + 0.5 * hrand(j, 71), ph = (dt * sp + hrand(j, 72)) % 1, yy = h * (0.12 + 0.76 * hrand(j, 73)), xx = w * (1.2 - 1.6 * ph), L = w * (0.2 + 0.4 * hrand(j, 74));
      const lg = x.createLinearGradient(xx, 0, xx + L, 0); lg.addColorStop(0, rgba(T.heat, 0)); lg.addColorStop(0.5, rgba(T.heat, 0.22 + 0.05 * tier)); lg.addColorStop(1, rgba(T.heat, 0)); x.strokeStyle = lg; x.beginPath(); x.moveTo(xx, yy); x.quadraticCurveTo(xx + L / 2, yy - 6, xx + L, yy); x.stroke(); }
    // 粒（段が上がるほど多く）
    for (let j = 0; j < 12 + 26 * tier; j++) { const life = 2 + 2 * hrand(j, 81), ph = ((dt + hrand(j, 82) * life) % life) / life, px = w * hrand(j, 83) + 20 * Math.sin(ph * 5 + j), py = h * (0.85 - 0.7 * ph), a = Math.sin(Math.PI * ph) * (0.5 + 0.5 * hrand(j, 84)); x.fillStyle = rgba(T.heat, a); x.beginPath(); x.arc(px, py, 0.8 + 1.4 * hrand(j, 85), 0, Math.PI * 2); x.fill(); }
    x.globalCompositeOperation = 'source-over';
    const len = w * 0.66, ox = w * 0.72, oy = cy - 8 + 14 * (1 - sm(0, 0.6, dt)), drawn = sm(0.15, 0.75 + 0.1 * tier, dt), glint = dt > 0.8 + 0.1 * tier ? ((dt - 0.8 - 0.1 * tier) % 3.2) / 0.9 : 0;
    x.globalAlpha = k * (1 - gridK); S.drawSword(x, s, ox, oy, len, { drawn, glint, glow: T.glow * sm(0.6, 1.2, dt) * 1.4 });
    x.restore();
  }
  // 神器刀の一枚絵：夜の空、大きな輪（叢雲＝月と雲／八咫＝日輪と鏡の環／八尺瓊＝勾玉の輪）、立てた刀、放たれる風
  function ichimai(st, dt, s, k) {
    const { x, w, h } = st, S = W(), T = S.TIERS[4], mk = s.look.mark || 'cloud', cx = w * 0.5, cy = h * 0.4, z = 1 + 0.04 * sm(0, 4.6, dt);
    x.save(); x.globalAlpha = clamp(k, 0, 1); x.translate(cx, cy); x.scale(z, z); x.translate(-cx, -cy);
    const bg = x.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#04061a'); bg.addColorStop(0.55, mk === 'sun' ? '#2a1a20' : mk === 'jewel' ? '#06201e' : '#121a3a'); bg.addColorStop(1, '#04040c'); x.fillStyle = bg; x.fillRect(-40, -40, w + 80, h + 80);
    const ringC = mk === 'sun' ? '#ffe2a0' : mk === 'jewel' ? '#9ff0cf' : '#dfe8ff', R0 = w * 0.42;
    x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(cx, cy, R0 * 0.2, cx, cy, R0 * 1.8); g.addColorStop(0, rgba(ringC, 0.4)); g.addColorStop(0.45, rgba(ringC, 0.12)); g.addColorStop(1, rgba(ringC, 0)); x.fillStyle = g; x.fillRect(-40, -40, w + 80, h + 80);
    const rot = dt * 0.12; x.strokeStyle = rgba(ringC, 0.9); x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R0 * sm(0, 1.2, dt), 0, Math.PI * 2); x.stroke();
    if (mk === 'sun') { for (let i = 1; i <= 4; i++) { x.strokeStyle = rgba(ringC, 0.5 / i); x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, R0 * (1 + 0.09 * i) * sm(0, 1.4, dt), 0, Math.PI * 2); x.stroke(); } for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2 + rot; x.strokeStyle = rgba(ringC, 0.18); x.beginPath(); x.moveTo(cx + Math.cos(a) * R0 * 1.05, cy + Math.sin(a) * R0 * 1.05); x.lineTo(cx + Math.cos(a) * R0 * 1.7, cy + Math.sin(a) * R0 * 1.7); x.stroke(); } }
    else if (mk === 'jewel') { for (let i = 0; i < 3; i++) { const a = rot * 3 + i * Math.PI * 2 / 3, px = cx + Math.cos(a) * R0, py = cy + Math.sin(a) * R0; x.fillStyle = rgba(ringC, 0.85); x.beginPath(); x.arc(px, py, 13, 0, Math.PI * 2); x.fill(); x.beginPath(); x.moveTo(px + 13 * Math.cos(a + 1.6), py + 13 * Math.sin(a + 1.6)); x.quadraticCurveTo(px + 34 * Math.cos(a + 2.4), py + 34 * Math.sin(a + 2.4), px + 6 * Math.cos(a + 3.5), py + 22 * Math.sin(a + 3.5)); x.lineWidth = 6; x.strokeStyle = rgba(ringC, 0.7); x.stroke(); } }
    else { for (let j = 0; j < 7; j++) { const yy = cy - R0 * 0.8 + j * R0 * 0.27, off = (dt * (20 + j * 6) + j * 70) % (w * 1.6) - w * 0.3; x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(14,18,42,${0.75 - j * 0.05})`; x.beginPath(); x.ellipse(off, yy, w * 0.5, R0 * 0.09, 0, 0, Math.PI * 2); x.fill(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(ringC, 0.22); x.lineWidth = 1; x.beginPath(); x.ellipse(off, yy - 2, w * 0.5, R0 * 0.09, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); } }
    // 放たれる風（中心から）
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const a = hrand(i, 91) * Math.PI * 2, ph = (dt * (0.3 + 0.4 * hrand(i, 92)) + hrand(i, 93)) % 1, r1 = R0 * (0.6 + 2.4 * ph), r2 = r1 + R0 * 0.25; x.strokeStyle = rgba(T.heat, 0.35 * Math.sin(Math.PI * ph)); x.lineWidth = 1; x.beginPath(); x.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.lineTo(cx + Math.cos(a + 0.05) * r2, cy + Math.sin(a + 0.05) * r2); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
    // 立てた刀（切先が上）
    const len = h * 0.5, up = 40 * (1 - sm(0, 1.2, dt)); x.save(); x.translate(cx - 4, cy + len * 0.62 + up); x.rotate(Math.PI / 2); S.drawSword(x, s, 0, 0, len, { glow: 1.2, glint: dt > 1.4 ? ((dt - 1.4) % 2.6) / 0.9 : 0 }); x.restore();
    x.restore();
  }
  // 「もう一振り打つ」：同じ数をもう一度（玉鋼が足りる時だけ。鍛冶場から打った時だけ）
  const again = (st, bar) => { const n = st.o.n; if (!n || st.o.demo) return; const cost = n === 10 ? RULE.ten : RULE.one; if (tama() < cost) return;
    bar.appendChild(press($('button', 'go', `<span>${n === 10 ? 'もう十振り打つ' : 'もう一振り打つ'}</span><small>玉鋼 ${fmt(cost)}</small>`), () => { const after = st.o.after; st.end(true); buy(n, after); }, { h: 'heavy' })); };
  // 文字と結果（DOM）。時間で出し入れする
  function overlay(st, t) {
    const { ui, pl } = st, S = W(), TI = S.TIERS;
    if (!pl.ten) {
      const at = (pl.jingi ? pl.tjEnd : pl.tr) + 0.7;
      if (t >= at && !st.resEl) { const r = pl.res[0], s = S.get(r.id), T = TI[s.tier], el = $('div', 'res'); el.style.setProperty('--tc', T.ui);
        const e0 = S.get(st.o.eq0 || S.equipped().id), pw = S.power(s.id);
        const cmp = r.isNew && e0.id !== s.id ? `<span class="sub">使っている${e0.name}は ×${S.power(e0.id).toFixed(2)}</span>` : '';
        const state = r.isNew ? '新しく手に入れました'
          : r.refund ? `研ぎは上限です。玉鋼 ${r.refund} に戻しました`
          : `研ぎ ＋${Math.max(0, r.prev)} → ＋${r.togi}（威力 ×${S.powAt(s.id, Math.max(0, r.prev)).toFixed(2)} → ×${pw.toFixed(2)}）`;
        el.innerHTML = `<div class="tier">${mark(s.tier)}${T.name}</div><div class="nm">${s.name}</div><div class="yomi">${s.yomi}</div><div class="info"><span class="st">${state}</span><span class="pw">威力 ×${pw.toFixed(2)}</span>${cmp}<span class="ab">${S.abShort(s.id)}</span></div>`;
        const bar = $('div', 'bar'); el.appendChild(bar);
        bar.appendChild(press($('button', '', '戻る'), () => st.end(), { snd: 'ui_back' }));
        if (S.equipped().id !== s.id) { const g = press($('button', 'go', '<span>この刀にする</span><i class="wind" aria-hidden="true"></i>'), () => { S.equip(s.id); g.innerHTML = '<span>使っている刀</span>'; g.disabled = true; }, { h: 'heavy' }); bar.appendChild(g); }
        again(st, bar);
        ui.appendChild(el); st.resEl = el; st.skip.classList.remove('on'); requestAnimationFrame(() => el.classList.add('on')); }
      return;
    }
    if (t >= pl.tGrid && !st.gridEl) { const g = $('div', 'grid'); ui.appendChild($('div', 'gt', '十振り')); pl.res.forEach((r) => { const s = S.get(r.id), T = TI[s.tier], c = $('div', 'cell'); c.style.setProperty('--tc', T.ui);
      const cv = thumb(s, 120, 34, { glow: T.glow }); c.appendChild(cv); c.appendChild($('div', 'nm', `${mark(s.tier)}${s.name}<em>${r.isNew ? '新しい刀' : r.refund ? '玉鋼 +' + r.refund : '研ぎ ＋' + r.togi}</em>`)); c.appendChild($('div', 'ln')); g.appendChild(c); st.cells.push(c); });
      ui.appendChild(g); st.gridEl = g; }
    st.cells.forEach((c, i) => { if (t >= pl.cellAt[i] && !c.classList.contains('on')) c.classList.add('on'); });
    if (t >= pl.tEnd && !st.resEl) { const el = $('div', 'res'); const bar = $('div', 'bar'); el.appendChild(bar); bar.appendChild(press($('button', '', '戻る'), () => st.end(), { snd: 'ui_back' })); again(st, bar); ui.appendChild(el); st.resEl = el; st.skip.classList.remove('on'); requestAnimationFrame(() => el.classList.add('on')); }
  }

  // ───────────────────────── 開発者モード（dev.js の欄。D.extra に積む＝dev.js は 1 行だけ） ─────────────────────────
  const devSection = ({ sec, line, el, root }) => {
    sec('10 刀と鍛冶（docs/119）');
    const info = el('pre'); root.appendChild(info);
    const upd = () => { const P = W().state(), r = rates(); info.textContent = `玉鋼 ${tama()}${M()._stub ? '（仮の財布。R.meta が無い）' : ''}  持ち ${W().owned().length}/35  装備 ${W().equipped().name}\n打った回数 ${P.pulls}  国宝刀の数え ${P.cK}（あと ${leftK(P)}${tierOpen(3) ? '' : '・解放前は数えない'}）  神器刀の数え ${P.cJ}（あと ${leftJ(P)}）  札 国宝 ${P.tK}・神器 ${P.tJ}\n率 ${W().TIERS.map((T, t) => T.name + ' ' + r[t] + '%').join(' / ')}${D.force >= 0 ? '\n次の一回：' + W().TIERS[D.force].name + ' 確定' : ''}`; };
    const r1 = line(); r1.appendChild(el('button', 'b', '全部の刀を持つ', () => { for (const s of W().TABLE) if (!W().has(s.id)) W().add(s.id); W().save(); upd(); }));
    r1.appendChild(el('button', 'b', '段を全部開く', () => { D.unlockAll = !D.unlockAll; upd(); })); r1.appendChild(el('button', 'b', '玉鋼 +10000', () => { M().add('tama', 10000, 'dev'); upd(); }));
    const r2 = line(); const selS = el('select', 'b'); for (const s of W().TABLE) { const o = document.createElement('option'); o.value = s.id; o.textContent = W().TIERS[s.tier].name + '・' + s.name; selS.appendChild(o); } r2.appendChild(selS);
    r2.appendChild(el('button', 'b', 'この刀を足す', () => { const rr = W().add(selS.value); W().save(); upd(); if (rr) info.textContent += `\n足した：${W().get(selS.value).name}（${rr.isNew ? '新' : '研ぎ ＋' + rr.togi}）`; }));
    r2.appendChild(el('button', 'b', '装備', () => { if (!W().has(selS.value)) W().add(selS.value); W().equip(selS.value); upd(); }));
    const r3 = line(); r3.appendChild(el('span', 'lb', '次を確定')); W().TIERS.forEach((T, t) => r3.appendChild(el('button', 'b', T.name, () => { D.force = t; upd(); })));
    const r4 = line(); r4.appendChild(el('span', 'lb', '天井の数え')); [0, 50, 90, 99, 299].forEach((v) => r4.appendChild(el('button', 'b', String(v), () => { const P = W().state(); P.cK = v; P.cJ = v; W().save(); upd(); })));
    r4.appendChild(el('button', 'b', '選び札 +1', () => { W().state().tK++; W().save(); upd(); openPick(); }));
    const r5 = line(); r5.appendChild(el('button', 'b', '一振り（演出）', () => { if (R.dev && R.dev.closePanel) R.dev.closePanel(); const res = strike(1); show(res, { n: 1 }); }));
    r5.appendChild(el('button', 'b', '十振り（演出）', () => { if (R.dev && R.dev.closePanel) R.dev.closePanel(); const res = strike(10); show(res, { n: 10 }); }));
    const r6 = line(); const out = el('pre'); r6.appendChild(el('button', 'b', '1000 回の分布', () => { out.textContent = dist(1000).text; })); r6.appendChild(el('button', 'b', '刀を最初に戻す', () => { W().reset(); upd(); })); root.appendChild(out);
    upd();
  };
  // 分布：保存を触らずに n 回（一振りずつ）と、十振り n/10 回を数える
  function dist(n, seed) { let s = (seed >>> 0) || 12345; const rng = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const c1 = [0, 0, 0, 0, 0], c10 = [0, 0, 0, 0, 0], c = { cK: 0, cJ: 0, tK: 0, tJ: 0 }, g = guardTier(); let noGuard10 = 0;
    for (let i = 0; i < n; i++) { const r = strike(1, { sim: true, rng, c, force: -1 }); c1[r[0].tier]++; }
    for (let i = 0; i < n / 10; i++) { const r = strike(10, { sim: true, rng, c: { cK: 0, cJ: 0, tK: 0, tJ: 0 }, force: -1 }); r.forEach((x) => c10[x.tier]++); if (r.every((x) => x.tier < g)) noGuard10++; }
    const r = rates(), T = W().TIERS, text = `一振り×${n}：` + T.map((t, i) => `${t.name} ${c1[i]}（${(c1[i] / n * 100).toFixed(1)}%／率 ${r[i]}%）`).join('  ') + `\n選び札：国宝刀 ${c.tK} 枚・神器刀 ${c.tJ} 枚\n十振り×${n / 10}：` + T.map((t, i) => `${t.name} ${c10[i]}`).join('  ') + `  ${T[g].name}より上の無い十振り ${noGuard10}`;
    return { c1, c10, tK: c.tK, tJ: c.tJ, noGuard10, rates: r, text }; }
  (R.devExt = R.devExt || []).push(devSection);   // 開発者モードの欄（dev.js が操作盤を作る時に R.devExt を順に呼ぶ）
  // ホームの入口（docs/110 §8：R.home.addEntry。刀 10・鍛冶場 20）
  if (R.home && R.home.addEntry) { R.home.addEntry({ id: 'swords', label: '刀', order: 10, onOpen: () => openSwords() }); R.home.addEntry({ id: 'forge', label: '鍛冶場', order: 20, locked: () => !forgeOpen(), lockHint: 'ステージ 1 をクリアすると開きます', onOpen: () => openForge() }); }

  // ───────────────────────── 口 ─────────────────────────
  R.forge = { RULE, rates, tierOpen, forgeOpen, guardTier, strike, buy, show, plan, dist, openSwords, openForge, openDetail, openPick, tama, wallet: M, D,
    seek: (t) => { if (SH) { SH.clock = t; draw(SH, t); overlay(SH, t); } }, cur: () => SH,
    // 撮影：段を決めて演出だけ（保存も玉鋼も触らない）
    demo: (tiers, o = {}) => { const res = tiers.map((t) => { const L = W().TABLE.filter((s) => s.tier === t); const s = o.ids ? W().get(o.ids.shift()) : L[0]; return { tier: t, id: s.id, isNew: true, togi: 0, refund: 0, prev: -1 }; }); return show(res, Object.assign({ demo: true }, o)); } };
})();
