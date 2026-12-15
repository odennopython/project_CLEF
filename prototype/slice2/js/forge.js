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
  //   回数 2 倍（docs/120 §12、オーナーの決定 2026-12-09「振りが少ない」）：一振り 50・十振り 400（玉鋼の稼ぎと包みはそのまま＝同じ玉鋼で約 2 倍打てる）。上の段の率は 0.75 倍、選び札は 120・450 回（天井までの玉鋼は前の 0.75 倍）。?forgev=0 で前
  const RULE = Q.get('forgev') === '0' ? { one: 100, ten: 800, rate: [60, 30, 8, 1.8, 0.2], open: [0, 0, 2, 3, 5], forgeOpen: 1, cardK: 80, cardJ: 300, refund: [10, 30, 100, 500, 1500] }
    : { one: 50, ten: 400, rate: [62.5, 30, 6, 1.35, 0.15], open: [0, 0, 0, 0, 0], forgeOpen: 1, cardK: 120, cardJ: 0, refund: [10, 30, 100, 500, 1500] };
  const SG = () => R.stages;
  const K1 = Q.get('k1') !== '0';
  const UI4 = Q.get('ui4') !== '0';   // docs/131：「一振り／十振り」は刀を振る遊びの中で「1 回振る」と読めるので、打つ数は「回」、刀の数は「本」。?ui4=0 で前
  const NOW = UI4 ? '装備中' : '使っている刀';   /* 文言（docs/141 B）：装備中 */
  // 概念の印（js/icons.js）：字の名の代わりに、数のすぐ前に印。?ui4=0 で前の字
  const I4 = !!(R.icons && R.icons.on), IK = (k, lab, cls) => (I4 ? R.icons.tag(k, lab, cls) : ''), LB = (k, txt) => (I4 ? IK(k) : txt);
  const UI3 = Q.get('ui3') !== '0';   // P3（docs/129）：言葉を絞った形。?ui3=0 で前   // K1（docs/123 §11）：鍛冶場の道具・確定の一打の動き・行の刀の姿・研ぎの 1 行。?k1=0 で前
  const cleared = (n) => { const S = SG(); return !!(S && S.cleared && S.cleared(n)) || !!D.unlockAll; };
  /* 2026-12-11 オーナー：「確率操作の部分は最初からすべて開放」（open はすべて 0）、「最上位は確定で出ないように」（cardJ：0＝神器刀の確定なし。神器刀は 0.15% の引きでだけ出る）。?forgev=0 は前の決まりのまま */
  const JP = !!RULE.cardJ;
  /* 神器刀の確定をやめた後：もう持っている神器刀の確定の札（tJ）は、国宝刀の確定の札（tK）に替えて渡す（失わせない）。保存を読んだ後に一度だけ */
  const convJ = () => { if (JP) return 0; try { const S = R.swords, P = S && S.state && S.state(); if (!P || !(P.tJ > 0)) return 0; const n = P.tJ; P.tK += n; P.tJ = 0; S.save(); return n; } catch (e) { return 0; } };
  const CONVJ = convJ();
  const tierOpen = (t) => RULE.open[t] === 0 || cleared(RULE.open[t]);
  const forgeOpen = () => !!R.devAll || ((R.query || new URLSearchParams(location.search)).has('dev') || (() => { try { return localStorage.getItem('kazekiri.devall') === '1'; } catch (e) { return false; } })()) || cleared(RULE.forgeOpen);   // 開発者モードは最初から開く（home.js の DEVALL）
  const rates = () => { const r = RULE.rate.slice(); for (let t = 1; t < 5; t++) if (!tierOpen(t)) { r[0] += r[t]; r[t] = 0; } return r.map((p) => Math.round(p * 100) / 100); };
  const guardTier = () => (tierOpen(2) ? 2 : 1);   // 十振りの保証の段
  const leftK = (P) => RULE.cardK - (P.cK % RULE.cardK), leftJ = (P) => (JP ? RULE.cardJ - (P.cJ % RULE.cardJ) : Infinity);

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
      if (JP && tierOpen(4) && ++P.cJ % RULE.cardJ === 0) P.tJ++;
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
    const eq0 = W().equipped().id; let res = null; try { res = strike(n); } catch (e) { console.error('[forge] strike', e); try { M().add('tama', cost, 'forge:undo'); } catch (e2) { /* */ } return { ok: false, why: 'error' }; }   /* 払った後に打つのが失敗したら、払った玉鋼を戻す */
    show(res, { after, n, eq0 }); return { ok: true, res };
  }

  // ───────────────────────── 画面の部品（home.js と同じ押し心地） ─────────────────────────
  const snd = (n) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n); } catch (e) { /* 無音でも進む */ } };
  const press = (el, fn, o = {}) => { el.classList.add('press');
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (el.disabled) return; el.classList.add('down'); });
    const up = () => el.classList.remove('down'); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (el.disabled) return; if (R.home && R.home.tapOk && !R.home.tapOk(el, e)) return;   /* 二重の触れの守り（home.js の tapOk、docs/154 Q7） */ snd(o.snd || 'ui_ok'); if (R.home && R.home.haptic) R.home.haptic(o.h); fn(e); });
    return el; };
  const btn = (cls, html, fn, o) => { const b = $('button', cls, html); b.type = 'button'; return press(b, fn, o); };
  const host = () => document.getElementById('ui');
  const fmt = (n) => String(n | 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const pct = (p) => { const k = Math.round(p * 1e6); return (Math.abs(p * 1e6 - k) < 1e-6 ? String(k / 1e6) : String(Math.ceil(p * 1e4) / 1e4)) + '%'; };   // 率は丸めずそのまま出す（7.8125 を 7.81、0.135 を 0.14 とは出さない）。割り切れない時だけ小数4桁で切り上げ（少なく見せない。審査ガイドライン 3.1.1）
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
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

  // ───────────────────────── 画の部品（docs/123 §9）：格は物で見せる。段ごとに、置き方と光が違う ─────────────────────────
  //   侍刀＝鞘に納めたまま（艶消しの塗り）／名刀＝四分だけ抜く（鋼の照りが見える）／宝刀＝刀掛けに掛ける／国宝刀＝漆の床、斜めに差す一筋の光／神器刀＝天から落ちる光の柱と水鏡
  //   光の色は鞘の色（開封・一覧・詳細）。火の色（TIERS.heat）は鍛冶の溜めだけに使う（docs/119 §7）
  const BW = () => { const h = host(); return Math.min(520, (h && h.clientWidth) || 390); };
  const cvs = (w, h, fn, cls) => { const c = document.createElement('canvas'), k = DPR(); c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = w + 'px'; c.style.height = h + 'px'; if (cls) c.className = cls; const x = c.getContext('2d'); x.scale(k, k); fn(x, w, h); return c; };
  // 刀を、全体の幅の中心が cx に来るように置く（drawn<1 なら鞘が左へ伸びる）
  const put = (x, s, cx, y, len, o = {}) => { const d = o.drawn == null ? 1 : o.drawn, left = len * W().sugata(s, o.amp).len * (d < 1 ? d + 1.04 : 1), right = len * 0.335; W().drawSword(x, s, cx + (left - right) / 2, y, len, Object.assign({ glow: 0 }, o)); };
  const tint = (s) => { const c = hexRGB(s.look.saya), lum = (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255; return cmix(s.look.saya, s.tier === 4 ? '#e8f4ff' : '#fff3d2', lum < 0.14 ? 0.78 : 0.42); };   // 鞘の色の光（暗い鞘は白へ寄せる）
  const pwS = (s, togi) => { const n = fmt(W().powNum(s.id, togi || 0)); return s.tier === 4 ? `<span class="pwj">${n}</span>` : n; };   // 神器刀の威力だけ段の色（水色→紅）で少し大きく＝別格（オーナー 2026-12-10）   // 威力は絶対値（倍率×500、swords.js の powNum）。× は付けない
  const tgN = (id, n) => W().powNum(id, n || 0) - W().powNum(id, 0), tgP = (id, n) => '＋' + tgN(id, n);   // 研ぎで増えた威力（絶対値）。丸めで 0 の時は行ごと出さない   // 研ぎの威力の足し（docs/120 §12）：1 つの伸びは小さいので割合の 2 桁で見せる
  const DARK = '#07050b';
  // 漆の床への映り：draw(ctx) を床の線 fl で折り返して薄く描き、下へ沈める
  const lacquer = (x, w, fl, hgt, draw, col, a) => { x.save(); x.beginPath(); x.rect(0, fl, w, hgt); x.clip(); x.translate(0, 2 * fl); x.scale(1, -1); x.globalAlpha = a || 0.3; draw(x); x.restore();
    const g = x.createLinearGradient(0, fl, 0, fl + hgt); g.addColorStop(0, 'rgba(7,5,11,.3)'); g.addColorStop(Math.min(1, 46 / hgt), 'rgba(7,5,11,.94)'); g.addColorStop(1, DARK); x.fillStyle = g; x.fillRect(0, fl, w, hgt); x.fillStyle = rgba(col, 0.2); x.fillRect(0, fl, w, 0.5); };
  // 水鏡（神器刀）：映りが横の筋に千切れて揺れる。ph＝揺れの位相
  const water = (x, w, fl, hgt, draw, col, ph) => { const k = DPR(), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(hgt * k); const y = c.getContext('2d'); y.scale(k, k); y.translate(0, fl); y.scale(1, -1); draw(y);
    const g = x.createLinearGradient(0, fl, 0, fl + hgt); g.addColorStop(0, cmix('#04060e', col, 0.16)); g.addColorStop(1, '#03040a'); x.fillStyle = g; x.fillRect(0, fl, w, hgt);
    x.save(); for (let j = 0; j < hgt; j += 2) { const u = j / hgt, dx = Math.sin(j * 0.55 + (ph || 0)) * (0.6 + 7 * u) + Math.sin(j * 0.21 + (ph || 0) * 0.6) * 3 * u; x.globalAlpha = 0.62 * (1 - u) * (1 - u); x.drawImage(c, 0, j * k, c.width, 2 * k, dx, fl + j, w, 2); }
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1; for (let j = 0; j < 22; j++) { const u = hrand(j, 201), yy = fl + 3 + hgt * 0.7 * u * u, ln = 8 + 46 * hrand(j, 202) * (0.4 + u), xx = w * (0.18 + 0.64 * hrand(j, 203)) + 6 * Math.sin((ph || 0) + j); x.fillStyle = rgba(col, (0.5 - 0.42 * u) * (0.4 + 0.6 * hrand(j, 204))); x.fillRect(xx - ln / 2, yy, ln, 0.8); }
    x.restore(); x.fillStyle = rgba(col, 0.5); x.fillRect(0, fl, w, 0.6); };
  // 一筋の光（国宝刀）：左上から斜めに差す細い帯。空中は薄く、床に落ちた所が明るい。帯の中だけ塵が光る
  const slit = (x, cx, top, fl, bot, wd, lean, col, a, seed) => { x.save(); x.globalCompositeOperation = 'lighter';
    x.save(); x.transform(1, 0, lean, 1, cx - lean * fl, 0);   // 斜めの帯を、傾けた座標でまっすぐな帯として描く（縁は横のグラデーションでぼかす）
    const g = x.createLinearGradient(-wd / 2, 0, wd / 2, 0); g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.3, rgba(col, a * 0.24)); g.addColorStop(0.5, rgba(col, a * 0.46)); g.addColorStop(0.7, rgba(col, a * 0.24)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g;
    const N = 10, dy = (fl - top) / N; x.globalAlpha = 0.3; x.fillRect(-wd / 2, top, wd, fl - top); x.globalAlpha = 0.07; for (let i = 1; i < N; i++) x.fillRect(-wd / 2, top + i * dy, wd, fl - top - i * dy); x.restore();   // 下ほど明るい（重ねて足す）
    if (bot > fl) { x.save(); x.translate(cx + lean * (bot - fl) * 0.3, fl + (bot - fl) * 0.34); x.scale(1, 0.2); const r = wd * 1.25, pg = x.createRadialGradient(0, 0, 0, 0, 0, r); pg.addColorStop(0, rgba(col, a * 0.42)); pg.addColorStop(0.5, rgba(col, a * 0.14)); pg.addColorStop(1, rgba(col, 0)); x.fillStyle = pg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }   // 床に落ちた光（漆に沈む）
    for (let j = 0; j < 26; j++) { const v = hrand(j, seed + 1), py = top + (fl - top) * v, px = cx - lean * (fl - py) + wd * (hrand(j, seed + 2) - 0.5) * 0.6; x.fillStyle = rgba(cmix(col, '#ffffff', 0.4), (0.25 + 0.6 * hrand(j, seed + 3)) * a); x.beginPath(); x.arc(px, py, 0.4 + 0.9 * hrand(j, seed + 4) * hrand(j, seed + 5), 0, 7); x.fill(); }
    x.restore(); };
  // 光の柱（神器刀）：真上から落ちる。下ほど広い。柱の中だけ粒が昇る
  const beam = (x, cx, top, bot, w0, w1, col, a, seed, t) => { x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const k = 1 - i * 0.06, g = x.createLinearGradient(0, top, 0, bot); g.addColorStop(0, rgba(col, a * 0.11)); g.addColorStop(0.7, rgba(col, a * 0.05)); g.addColorStop(1, rgba(col, a * 0.022)); x.fillStyle = g; x.beginPath(); x.moveTo(cx - w0 * k / 2, top); x.lineTo(cx + w0 * k / 2, top); x.lineTo(cx + w1 * k / 2, bot); x.lineTo(cx - w1 * k / 2, bot); x.closePath(); x.fill(); }
    for (let j = 0; j < 46; j++) { const v = ((hrand(j, seed + 1) - (t || 0) * (0.02 + 0.03 * hrand(j, seed + 6))) % 1 + 1) % 1, u = hrand(j, seed + 2) * 2 - 1, py = top + (bot - top) * v, px = cx + u * (w0 + (w1 - w0) * v) / 2 * 0.9; x.fillStyle = rgba(cmix(col, '#ffffff', 0.5), (0.3 + 0.7 * hrand(j, seed + 3)) * a * Math.sin(Math.PI * v)); x.beginPath(); x.arc(px, py, 0.5 + 1.1 * hrand(j, seed + 4) * hrand(j, seed + 5), 0, 7); x.fill(); }
    x.restore(); };
  // 刀掛け（宝刀）：黒い木の二本の柱と台。xs＝柱の位置、ys＝掛ける高さ（1 段か 2 段）、base＝台の高さ
  const rack = (x, xs, ys, base, sc) => { const pw = 5 * sc, top = ys[0] - 7 * sc; x.save();
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse((xs[0] + xs[1]) / 2, base + 5 * sc, (xs[1] - xs[0]) / 2 + 26 * sc, 4 * sc, 0, 0, 7); x.fill();
    for (const px of xs) { const g = x.createLinearGradient(px - pw / 2, 0, px + pw / 2, 0); g.addColorStop(0, '#5a3d2c'); g.addColorStop(0.3, '#2e1d15'); g.addColorStop(1, '#120a08'); x.fillStyle = g; x.fillRect(px - pw / 2, top, pw, base - top);
      x.fillStyle = '#6b4a36'; x.fillRect(px - pw / 2 - 1.5 * sc, top - 2 * sc, pw + 3 * sc, 2.4 * sc);
      for (const yy of ys) { x.fillStyle = '#20130e'; x.beginPath(); x.moveTo(px - pw / 2, yy + 2 * sc); x.lineTo(px - pw / 2 - 7 * sc, yy - 1 * sc); x.lineTo(px - pw / 2 - 7 * sc, yy - 5 * sc); x.lineTo(px - pw / 2 - 5 * sc, yy - 5 * sc); x.lineTo(px - pw / 2 - 5 * sc, yy - 1 * sc); x.lineTo(px - pw / 2, yy - 1 * sc); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,214,170,.3)'; x.fillRect(px - pw / 2 - 7 * sc, yy - 5 * sc, 0.8, 4 * sc); } }
    const bg = x.createLinearGradient(0, base, 0, base + 6 * sc); bg.addColorStop(0, '#6b4a36'); bg.addColorStop(0.25, '#2e1d15'); bg.addColorStop(1, '#0e0806'); x.fillStyle = bg; x.fillRect(xs[0] - 22 * sc, base, xs[1] - xs[0] + 44 * sc, 6 * sc); x.restore(); };

  // 玉鋼（買う画面）：割れ口が光る鋼の塊。量は塊の数で見せる（塊 1 つ＝玉鋼 130 ほど。大きさは包みで変えない）
  const tamaLump = (x, cx, cy, r, seed) => { const n = 7, P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + hrand(seed, i) * 0.5, rr = r * (0.72 + 0.4 * hrand(seed, i + 9)); P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82]); }
    const poly = (L) => { x.beginPath(); L.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); };
    poly(P); const g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#5c6474'); g.addColorStop(0.5, '#262a34'); g.addColorStop(1, '#0c0d12'); x.fillStyle = g; x.fill();
    const c = [cx - r * 0.15 + r * 0.3 * (hrand(seed, 21) - 0.5), cy - r * 0.12];
    for (let i = 0; i < n; i++) { const k = hrand(seed, i + 30); if (k < 0.4) continue; poly([c, P[i], P[(i + 1) % n]]); x.fillStyle = i >= 3 && i <= 5 ? `rgba(214,224,244,${(0.3 + 0.55 * k).toFixed(2)})` : `rgba(120,132,160,${(0.22 * k).toFixed(2)})`; x.fill(); }   // 割れ口の面（左上が光る）
    x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(c[0] - r * 0.3, c[1] - r * 0.34, 1.2, 1.2); poly(P); x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 0.8; x.stroke(); };
  const tamaHeap = (x, cx, base, n, r, seed) => { let m = 1; while (m * (m + 1) / 2 < n) m++; let k = 0; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(cx, base + 2, m * r * 0.95 + 4, 3, 0, 0, 7); x.fill();
    for (let row = 0; row < m && k < n; row++) { const cnt = Math.min(m - row, n - k); for (let i = 0; i < cnt; i++, k++) tamaLump(x, cx + (i - (cnt - 1) / 2) * r * 1.7 + (hrand(seed, k) - 0.5) * r * 0.4, base - r * 0.7 - row * r * 1.25, r * (0.85 + 0.3 * hrand(seed + 1, k)), seed * 13 + k); } };
  const tamaCv = (tama, w, h, r) => cvs(w, h, (x) => tamaHeap(x, w / 2, h - 5, Math.max(1, Math.round(tama / 130)), r || 5, 3));

  // 行の刀（一覧と十振りで同じ物）。half＝十振りの小さい方
  const rowDim = (t, half) => (half ? [[78, 24], [92, 28], [104, 46]][t] : [[104, 26], [178, 36], [196, 66]][t]);
  //   K1：行の刀は姿のずれを広げて描き（AMP）、鍔の位置を揃える＝長さの違いが左の端の違いとして読める（docs/123 §11.4）
  const AMP = K1 ? { k: 2, kl: 3, b: 1.6 } : null;
  const rowY = (s, h, len, k, amp) => Math.min(h * 0.62, h * 0.2 + (k || 1.65) * len * 0.035 * W().sugata(s, amp || AMP).sori);   // k：抜いた絵は鞘が刃の反りの先からさらに反るので大きく   // 反りの高さの分だけ下げる（切先が絵の上の端で切れない）
  const rowCv = (s, half) => { const t = s.tier, d = rowDim(t, half), S = W(); return cvs(d[0], d[1], (x, w, h) => {
    if (t === 0) { const len = w / (K1 ? 1.5 : 1.4), kx = w - len * 0.36; S.drawSword(x, s, kx, K1 ? rowY(s, h, len) : h * 0.34, len, { drawn: 0.001, glow: 0, thick: 1.5, amp: AMP }); }   // 鞘のまま。小さくても鞘の色と柄巻が読める太さ
    else if (t === 1) { if (K1) { const len = w / 2.0; S.drawSword(x, s, w - len * 0.335 - 3, rowY(s, h, len, 2.2), len, { drawn: 0.42, glow: 0, thick: 1.15, glint: half ? 0 : 0.6, amp: AMP }); } else put(x, s, w * 0.5, h * 0.3, w / 1.82, { drawn: 0.42, thick: 1.15, glint: half ? 0 : 0.6 }); }
    else { const len = w / 1.84, A2 = AMP && { k: 1.6, kl: 2, b: 1.3 }, sy = A2 ? Math.max(h * 0.2, 2.4 * len * 0.035 * S.sugata(s, A2).sori + 2) : h * 0.2, sc = half ? 0.62 : 0.9; rack(x, [w * 0.3, w * 0.8], [sy + len * 0.075], h - 8 * sc, sc); put(x, s, w * 0.5, sy, len, { drawn: 0.42, glint: half ? 0 : 0.6, amp: A2 }); } }); };
  // 国宝刀・神器刀の部屋（一覧と十振りの札）：画面の端から端まで。漆黒
  function panelCv(s, w, H) { const S = W(), jg = s.tier === 4, col = tint(s);
    return cvs(w, H, (x) => { x.fillStyle = DARK; x.fillRect(0, 0, w, H);
      const len = jg ? 188 : 176, sy = H * (jg ? 0.47 : 0.42), fl = sy + len * 0.1, cx = w * 0.435, draw = (c) => put(c, s, cx, sy, len, { drawn: 0.42 });
      if (jg) { water(x, w, fl, H - fl, draw, col, s.i); beam(x, w * 0.36, 0, fl, 54, 150, col, 0.9, s.i * 7 + 3, 0); }
      else { lacquer(x, w, fl, H - fl, draw, col, 0.3); slit(x, w * 0.33, 0, fl, H, 46, 0.5, col, 0.8, s.i * 5 + 1); }
      put(x, s, cx, sy, len, { drawn: 0.42, glint: jg ? 0.56 : 0.6 }); void S; }); }
  const tagOf = (o) => (o.use ? '<span class="use">使用中</span>' : '') + (o.togi ? `<span class="tg">${LB('togi', '研ぎ ')}＋${o.togi}</span>` : '');
  function panel(s, o = {}) { const jg = s.tier === 4, H = o.H || (jg ? 214 : 148), p = o.div ? $('div', 'pnl ' + (jg ? 'jp' : 'kp')) : btn('pnl ' + (jg ? 'jp' : 'kp'), '', o.fn || (() => {}), { snd: 'ui_move' }); p.style.height = H + 'px'; if (H < 112) p.classList.add('lo');
    p.appendChild(panelCv(s, BW(), H)); p.appendChild($('span', 'nm', s.name));
    p.appendChild($('span', 'in', o.note != null ? o.note : `<span>${LB('pow', '威力')}</span><span class="num">${pwS(s, o.togi)}</span>${tagOf(o)}`)); p.setAttribute('aria-label', s.name); return p; }
  function row(s, o = {}) { const t = s.tier, r = btn('rw ' + ['sr', 'mr', 'hb'][t], '', o.fn || (() => {}), { snd: 'ui_move' });
    r.appendChild(rowCv(s)); const tx = $('span', 'tx'); tx.appendChild($('span', 'nm', s.name)); if (o.togi) tx.appendChild($('span', 'tg', LB('togi', '研ぎ ') + '＋' + o.togi)); r.appendChild(tx);
    r.appendChild($('span', 'rt', `${o.use ? '<span class="use">使用中</span>' : ''}<span class="num">${pwS(s, o.togi)}</span>`)); r.setAttribute('aria-label', s.name); return r; }

  // ───────────────────────── 刀の画面（一覧）：持っている刀だけ。上の段から。段ごとに置き方が違う（docs/123 案 A「蔵」） ─────────────────────────
  function openSwords() {
    const { L, body, bar } = sheet('kz-sw', '刀'); const S = W(); let goF = null;
    const draw = () => { const own = S.owned(), eq = S.equipped(), n = own.length, w = BW(); body.innerHTML = '';
      const hero = btn('hero', '', () => openDetail(eq.id), { snd: 'ui_move' });
      hero.appendChild(cvs(w, 214, (x) => { put(x, eq, w * 0.5 - 20, 112, 150, { drawn: 0.42 }); })); hero.appendChild($('span', 'ttl', '刀'));
      if (!UI3) hero.appendChild($('span', 'lab', '使っている刀')); hero.appendChild($('span', 'nm', `${eq.name}<small>${eq.yomi}</small>`));
      hero.appendChild($('span', 'st', `${LB('pow', '威力')}<span class="num">${pwS(eq, S.togi(eq.id))}</span>${S.abShort(eq.id)}`)); body.appendChild(hero);
      body.appendChild($('div', 'own', `<span>${UI4 ? '所持' : '持っている刀'}</span><span class="num">${UI4 ? n : n + '<em>/ ' + S.TABLE.length + '</em>'}</span>`));   /* 所持は数だけ（分母を出さない、オーナー 2026-12-10） */
      if (n <= 1) { if (!UI3) body.appendChild($('p', 'lead', forgeOpen() ? '鍛冶場で刀を打つと、ここに並びます。' : 'ステージ 1 をクリアすると、鍛冶場で刀を打てます。<br>打った刀は、ここに並びます。')); }
      else { const zero = [];
        for (let t = 4; t >= 0; t--) { const all = S.TABLE.filter((s) => s.tier === t), have = all.filter((s) => S.has(s.id)); if (!have.length) { if (tierOpen(t)) zero.push(S.TIERS[t].name); continue; }
          body.appendChild($('h3', 'sh' + (t >= 3 ? ' hi' : ''), `${S.TIERS[t].name}<span class="num">${have.length} / ${all.length}</span>`));
          for (const s of have) { const o = { togi: S.togi(s.id), use: s.id === eq.id, fn: () => openDetail(s.id) }; body.appendChild(t >= 3 ? panel(s, o) : row(s, o)); } }
        if (zero.length && !UI3) body.appendChild($('p', 'end', `${zero.join('・')}は、まだ 1 振りもありません。`)); }
      if (goF) { goF.remove(); goF = null; } if (n <= 1 && forgeOpen()) { goF = btn('go', `<i class="wind" aria-hidden="true"></i><span>${UI4 ? '鍛冶場' : '鍛冶場へ'}</span>`, () => openForge(), { h: 'heavy' }); bar.appendChild(goF); } };
    draw(); L._redraw = draw; return L;
  }
  // 詳細の舞台（開封でも同じ物を使う）。k＝現れ方（0→1）、t＝時間（粒と水の揺れ）
  function stage(x, s, w, h, o = {}) { const S = W(), t = s.tier, k = o.k == null ? 1 : o.k, tt = o.t || 0, col = tint(s), cy = o.cy || 150;
    if (t === 0) { const len = Math.min(232, w * 0.6); x.save(); x.globalAlpha *= sm(0, 0.6, k); x.translate(-16 * (1 - sm(0, 0.8, k)), 0); put(x, s, w * 0.5, cy + 22, len, { drawn: 0.001 }); x.restore(); return; }   // 侍刀：鞘に納めたまま、横に置く
    if (t === 1) { const len = Math.min(196, w * 0.5), bl = len * S.sugata(s).len, kx = w * 0.5 + (bl * 1.46 - len * 0.335) / 2, d = 0.42 * sm(0.05, 0.85, k); S.drawSword(x, s, kx, cy + 22, len, { drawn: Math.max(0.001, d), glow: 0, glint: k >= 1 ? o.glint : 0 }); return; }   // 名刀：鞘から四分だけ抜けて止まる
    if (t === 2) { const len = Math.min(250, w * 0.64), sc = 1.5, kx = w * 0.5 + len * 0.33, y2 = cy + 62, base = y2 + 54, xs = [kx - len * 0.78, kx + len * 0.2];   // 宝刀：刀掛けに、刀と鞘を二段に掛ける
      rack(x, xs, [cy + len * 0.075, y2 + len * 0.075], base, sc);
      x.save(); x.globalAlpha *= sm(0.1, 0.5, k); S.drawSaya(x, s, kx, y2, len); x.restore();
      x.save(); x.globalAlpha *= sm(0.3, 0.8, k); x.translate(0, -10 * (1 - sm(0.3, 1, k))); S.drawSword(x, s, kx, cy, len, { glow: 0, glint: o.glint }); x.restore(); return; }
    if (o.flat || t === 4) { const fl = cy + (t === 4 ? 150 : 58), hgt = Math.min(h - fl, 260);   // 床の舞台（開封）：国宝刀＝漆の床に刀と鞘。神器刀＝光の柱の中に立つ刀と水鏡
      if (t === 4) { const len = Math.min(300, h * 0.38), by = fl - len * 0.34, draw = (c) => { c.save(); c.translate(w * 0.5, by - 12 * (1 - k)); c.rotate(Math.PI / 2); S.drawSword(c, s, 0, 0, len, { glow: 0, glint: c === x ? o.glint : 0 }); c.restore(); };
        water(x, w, fl, hgt, draw, col, tt * 1.3 + s.i); beam(x, w * 0.5, 0, fl, 70, 230, col, 0.95 * k, s.i * 7 + 3, tt); x.save(); x.globalAlpha *= k; draw(x); x.restore(); return; }
      const len = Math.min(250, w * 0.64), kx = w * 0.5 + len * 0.36, sy = fl - len * 0.1 - 34, draw = (c) => { S.drawSword(c, s, kx, sy, len, { glow: 0, glint: c === x ? o.glint : 0 }); S.drawSaya(c, s, kx - 16, sy + 34, len); };
      lacquer(x, w, fl, hgt, draw, col, 0.3 * k); slit(x, w * 0.36, 0, fl, fl + 90, 62, 0.42, col, 0.85 * k, s.i * 5 + 1); x.save(); x.globalAlpha *= k; draw(x); x.restore(); return; }
    // 国宝刀の詳細：切先を上へ向けて斜めに。左上から一筋の光が刃を横切る
    const len = Math.min(262, w * 0.67), oy = cy + 64; slit(x, w * 0.36, 0, oy + 150, oy + 150, 74, 0.46, col, 0.7 * k, s.i * 5 + 1);
    x.save(); x.globalAlpha *= k; x.translate(w * 0.5 - 6, oy); x.rotate(0.36); S.drawSaya(x, s, len * 0.52, len * 0.2, len * 0.98); S.drawSword(x, s, len * 0.34, -len * 0.02, len, { glow: 0, glint: o.glint == null ? 0.4 : o.glint }); x.restore(); }
  // 数字の欄（詳細と、開封の結果で同じ形）：威力は使っている刀との差で言う。アビリティは名前を見出しに
  const stats = (s, eq, togi, short) => { const S = W(), d = S.powNum(s.id, togi || 0) - S.powNum(eq.id), ab = S.AB[s.ab];
    return `<div class="dst"><div class="k">${I4 ? '' : '威力'}</div><div class="v">${IK('pow')}<span class="num">${pwS(s, togi)}</span><span class="s">${s.id === eq.id ? (UI3 ? '' : '相手の構えを崩す量') : `${UI4 ? '装備中' : UI3 ? '今の刀' : '使っている' + eq.name}より ${d >= 0 ? '＋' : '−'}${Math.abs(d)}`}</span></div>`
      + (UI4 && !short ? `<div class="v ab"><span class="an">${ab.name}</span><span class="num">${S.abShort(s.id).replace(ab.name, '').trim()}</span></div>` : `<div class="k">${ab.name}</div><div class="v">${S.abShort(s.id).replace(ab.name, '').trim()}</div>`) + `${short || UI3 ? '' : `<div class="s">${S.abText(s.id, togi).replace(/（.*?）/g, '')}</div>`}${S.lifeOf && S.lifeOf(s.id) ? `<div class="v ab lf">${IK('life')}<span class="an">${S.LIFE.name}</span><span class="num">${S.LIFE.short}</span></div>${short ? '' : `<div class="s lf">${S.LIFE.text}</div>`}` : ''}</div>`   /* 段の特典（国宝刀・神器刀、docs/01 2026-12-11）：刀の能力の下に 2 行目。詳細だけ 1 行の説明 */
      + (short ? '' : kasRow(s.id, togi)) + (short ? '' : K1 ? togiRow(togi, s.id) : `<div class="dtg"><span>研ぎ</span><span class="tgn num">＋${togi || 0}</span><span>威力 ${tgP(s.id, togi)}${(togi || 0) >= S.TOGI_MAX ? '。研ぎは上限です。次からは玉鋼に戻します' : tgN(s.id, (togi || 0) + 1) > tgN(s.id, togi) ? `（同じ刀が出ると ${tgP(s.id, (togi || 0) + 1)}）` : ''}</span></div>`); };   // 研ぎは数だけ（上限までの印・残りの数は出さない＝＋100 を目指させない。docs/120 §12）
  // K1（docs/123 §11.5）：研ぎは威力・アビリティと同じ形（見出し → 大きな数 → 小さな字）。括弧の補足と「次の 1 つで何%」は出さない（差の読めない数を並べない。上限までの数も出さない＝docs/120 §12）
  /* 重ね（docs/135 §19）：4 つの灯り（灯った数＝重ね）と、重ねで増えた威力。持っている刀だけ */
  const kasRow = (id, togi) => { const S = W(); if (!S.KAS_MAX || !S.has(id)) return ''; const k = S.kas(id), g = S.powNum(id, togi || 0, k) - S.powNum(id, togi || 0, 0);
    return `<div class="dst ksk"><div class="k">重ね</div><div class="v">${S.kasHTML(k, { cls: 'big' })}<span class="s">${g > 0 ? `威力 ＋${g}` : '同じ刀が出ると灯ります'}</span></div></div>`; };
  const togiRow = (togi, id) => { const S = W(), n = togi || 0; if (UI3) return n ? `<div class="dst tgk"><div class="k">${I4 ? '' : '研ぎ'}</div><div class="v">${IK('togi')}<span class="num">＋${n}</span><span class="s">${!UI4 && tgN(id, n) > 0 ? `威力 ${tgP(id, n)}` : ''}${n >= S.TOGI_MAX ? '上限' : ''}</span></div></div>` : '';   // 研ぎ ＋0 は出さない。説明の文は出さない（docs/129）
    return `<div class="dst tgk"><div class="k">研ぎ</div><div class="v"><span class="num">＋${n}</span><span class="s">${n ? `威力 ${tgP(id, n)}` : '同じ刀が出ると、研がれて威力が上がります'}</span></div>` + (n >= S.TOGI_MAX ? '<div class="s">これより上は研げません。次からは玉鋼に戻ります</div>' : '') + '</div>'; };
  //   値段：左上の「玉鋼 1,240」と同じ形（字は小さく、数はゴシックで一段大きく）
  // およその円（docs/171 §1.5、MK の推し。米国 FTC と Genshin の和解の趣旨＝仮想の通貨を実の通貨で示す）：打つボタンの玉鋼の隣に、包みの値段から換算した幅を小さく出す。
  //   幅＝いちばん割の良い包み〜いちばん小さい包みの 1 玉鋼あたりの値段（docs/114 §3。アプリでは App Store の値段を読む）。?yen=0 で出さない（オーナーが嫌なら切る）
  const YEN = Q.get('yen') !== '0';
  const yenRange = (n) => { const Mx = M(), PK = (Mx && Mx.PACKS) || []; let lo = Infinity, hi = 0, cur = '円', pre = false;
    for (const pk of PK) { const t = pk.tama + (pk.bonus || 0); if (!(t > 0)) continue; let v = pk.yen, s = null; try { s = R.iap && R.iap.native && R.iap.price ? R.iap.price(pk.id) : null; } catch (e) { s = null; }
      if (s) { const m = String(s).match(/[\d.,]+/); const num = m ? +m[0].replace(/,/g, '') : 0; if (num > 0) { v = num; const sym = String(s).replace(/[\d.,\s]+/g, ''); if (sym && sym !== '¥' && sym !== '円') { cur = sym; pre = String(s).trim().indexOf(sym) === 0; } } }
      const r = v / t; if (r > 0) { lo = Math.min(lo, r); hi = Math.max(hi, r); } }
    if (!(hi > 0)) return '';
    const rd = (x) => (cur === '円' ? (x >= 100 ? Math.round(x / 10) * 10 : Math.round(x)) : Math.round(x * 100) / 100), a = rd(n * lo), b = rd(n * hi), f2 = (x) => (pre ? cur + fmt(x) : fmt(x) + (cur === '円' ? '' : cur));
    return `約${a === b ? f2(a) : f2(a) + '〜' + f2(b)}${cur === '円' ? '円' : ''}`; };
  const yenTag = (n) => { if (!YEN) return ''; const y = yenRange(n); return y ? `<i class="yen">${y}</i>` : ''; };
  const price = (n) => (K1 ? `<small>${LB('tama', '玉鋼')}<b>${fmt(n)}</b>${yenTag(n)}</small>` : `<small>玉鋼 ${fmt(n)}${yenTag(n)}</small>`);
  // 詳細：持っている刀だけ開く。段ごとに舞台が違う
  function openDetail(id) {
    const S = W(), s = S.get(id); if (!s || !S.has(id)) return null; const T = S.TIERS[s.tier], hi = s.tier >= 3;
    const { L, body, bar } = sheet('kz-swd t' + s.tier + (hi ? ' room' : ''), ''); const w = BW(), PH = hi ? (s.tier === 4 ? 470 : 400) : s.tier === 2 ? 330 : 290;
    const pv = $('div', 'pvw'); pv.style.height = PH + 'px'; pv.appendChild(cvs(w, PH, (x) => stage(x, s, w, PH, { cy: s.tier === 4 ? 250 : s.tier === 3 ? 150 : s.tier === 2 ? 130 : 150, glint: s.tier >= 1 ? 0.45 : 0 })));
    if (hi) { pv.appendChild($('div', 'vnm', s.name)); pv.appendChild($('div', 'vyo', s.yomi)); if (!UI4) pv.appendChild(cvs(48, 48, (x) => S.drawTsuba(x, s, 24, 24, 19, {}), 'tsb')); }   /* UX 12：説明の無い丸い鍔の印は、押せる物に見えるので出さない */ body.appendChild(pv);
    const tx = $('div', 'tx'); const eq = S.equipped(), tg = S.togi(id);
    tx.innerHTML = (hi ? '' : `<div class="dnm">${s.name}<small>${s.yomi}</small></div>`) + `<div class="dtier">${T.name}</div><p class="ddesc">${s.desc}</p>` + stats(s, eq, tg); body.appendChild(tx);
    const on = eq.id === id; const go = btn('go' + (on ? ' now' : ''), on ? `<span>${NOW}</span>` : `<i class="wind" aria-hidden="true"></i><span>${UI4 ? '装備する' : 'この刀にする'}</span>`, () => { if (S.equipped().id === id) return; S.equip(id); go.classList.add('now'); go.innerHTML = '<span>使っている刀</span>'; tx.querySelector('.dst').outerHTML = stats(s, s, tg).replace(K1 ? /<div class="dst tgk">[\s\S]*$/ : /<div class="dtg">[\s\S]*$/, ''); }, { h: 'heavy' }); bar.appendChild(go);
    return L;
  }

  // ───────────────────────── 鍛冶場：火床と、金床の上の「次の一振り」（docs/123 §9） ─────────────────────────
  //   天井の数えは、金床の上の刀身で見せる：打った分だけ、茎の側から赤く焼けていく。全部が焼けたら「確定の一振り」を打てる（玉鋼は要らない。後で打ってもよい）
  //   率は打つ前のこの画面に全部出す（段ごとの 5 つ。刀ごとの率は「出る割合を見る」）
  function hearth(x, w, h, t, frac, ready, jg, mode) { const S = W(), fire = HEAT0, flick = 0.82 + 0.1 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 13.1 + 1), ax = w * 0.52, ay = 300, len = w * 0.64, bx = ax + len * 0.5, by = ay - 13, hx = w * 0.1, hy = 244;
    x.clearRect(0, 0, w, h); x.fillStyle = '#08060c'; x.fillRect(0, 0, w, h);
    const s = S.TABLE.find((z) => z.tier === (jg ? 4 : 3)) || S.TABLE[0], hc = ready ? (K1 ? (jg ? cmix(S.TIERS[4].heat, '#ffffff', 0.2) : '#ffd88a') : cmix(S.TIERS[jg ? 4 : 3].heat, '#ffffff', 0.3)) : cmix(HEAT0, '#ffd08a', 0.25);
    // 火の明かり（左の奥から）と、火の粉
    x.save(); x.globalCompositeOperation = 'lighter'; const g0 = x.createRadialGradient(hx, hy, 0, hx, hy, w * (mode === 'a' ? 0.95 : 0.8)); g0.addColorStop(0, rgba(fire, (mode === 'a' ? 0.5 : 0.3) * flick)); g0.addColorStop(0.3, rgba(fire, (mode === 'a' ? 0.18 : 0.1) * flick)); g0.addColorStop(1, rgba(fire, 0)); x.fillStyle = g0; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) { const life = 2.4 + 2 * hrand(i, 1), ph = ((t + hrand(i, 2) * life) % life) / life, ex = hx - 30 + 170 * hrand(i, 3) + 26 * Math.sin(ph * 5 + i), ey = hy + 14 - 230 * ph, a = Math.sin(Math.PI * ph) * (0.4 + 0.6 * hrand(i, 4)); x.fillStyle = rgba(fire, a); x.fillRect(ex, ey, 1.4 + 1.4 * hrand(i, 6), 1.4 + 1.4 * hrand(i, 6)); } x.restore();
    if (mode === 'a') {   // 案 a：火床（土の縁と炭の山）と金床（鉄の塊を木の台に据える）を、それと分かる形に
      const fy = 378; const fl = x.createLinearGradient(0, fy - 40, 0, fy + 90); fl.addColorStop(0, 'rgba(20,12,12,0)'); fl.addColorStop(0.4, 'rgba(26,15,13,.9)'); fl.addColorStop(1, 'rgba(8,6,12,0)'); x.fillStyle = fl; x.fillRect(0, fy - 40, w, 130);   // 土間
      const rw = w * 0.5, r0 = -12, ry = hy + 8;   // 火床：土を盛った縁。奥の壁・炭・手前の縁の順
      x.fillStyle = '#120b0a'; x.beginPath(); x.moveTo(r0, ry - 30); x.lineTo(r0 + rw - 22, ry - 30); x.lineTo(r0 + rw, ry + 6); x.lineTo(r0, ry + 6); x.closePath(); x.fill();
      x.save(); x.globalCompositeOperation = 'lighter'; const cg = x.createRadialGradient(r0 + rw * 0.45, ry, 0, r0 + rw * 0.45, ry, rw * 0.6); cg.addColorStop(0, rgba('#ffb050', 0.9 * flick)); cg.addColorStop(0.5, rgba(fire, 0.5)); cg.addColorStop(1, rgba(fire, 0)); x.fillStyle = cg; x.beginPath(); x.ellipse(r0 + rw * 0.45, ry + 2, rw * 0.46, 16, 0, 0, 7); x.fill();
      for (let i = 0; i < 7; i++) { const ph = t * (1.3 + 0.6 * hrand(i, 31)) + hrand(i, 32) * 6, fx = r0 + rw * (0.12 + 0.68 * hrand(i, 33)), fh = (22 + 30 * hrand(i, 34)) * (0.65 + 0.35 * Math.sin(ph * 2.3)); x.save(); x.translate(fx + 4 * Math.sin(ph), ry - 4 - fh * 0.45); x.scale(0.32, 1); const fg = x.createRadialGradient(0, 0, 0, 0, 0, fh * 0.6); fg.addColorStop(0, rgba('#ffc070', 0.5)); fg.addColorStop(1, rgba(fire, 0)); x.fillStyle = fg; x.fillRect(-fh, -fh, fh * 2, fh * 2); x.restore(); } x.restore();
      for (let i = 0; i < 34; i++) { const cx0 = r0 + rw * (0.08 + 0.78 * hrand(i, 41)), cy0 = ry - 6 + 13 * hrand(i, 42), r = 4 + 4 * hrand(i, 43), b = 0.5 + 0.5 * Math.sin(t * (1.2 + 2 * hrand(i, 44)) + i); x.fillStyle = cmix('#160806', '#7a2208', 0.25 + 0.45 * b * hrand(i, 45)); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + hrand(i, k + 50), rr = r * (0.7 + 0.5 * hrand(i, k + 60)); k ? x.lineTo(cx0 + Math.cos(a) * rr, cy0 + Math.sin(a) * rr * 0.7) : x.moveTo(cx0 + Math.cos(a) * rr, cy0 + Math.sin(a) * rr * 0.7); } x.closePath(); x.fill(); }   // 炭（角のある塊。隙間が赤い）
      const wg = x.createLinearGradient(0, ry + 2, 0, ry + 46); wg.addColorStop(0, cmix('#3a2018', fire, 0.35)); wg.addColorStop(0.12, '#221412'); wg.addColorStop(1, '#0c0809'); x.fillStyle = wg; x.beginPath(); x.moveTo(r0, ry + 4); x.lineTo(r0 + rw, ry + 4); x.lineTo(r0 + rw + 14, ry + 46); x.lineTo(r0, ry + 46); x.closePath(); x.fill();   // 手前の縁（土の壁。上の端が火で照る）
      // 木の台と金床
      const tw = w * 0.5, ty = ay + 40; const sg2 = x.createLinearGradient(ax - tw / 2, 0, ax + tw / 2, 0); sg2.addColorStop(0, cmix('#2a1810', fire, 0.3)); sg2.addColorStop(0.3, '#1c110d'); sg2.addColorStop(1, '#0a0607'); x.fillStyle = sg2; x.beginPath(); x.moveTo(ax - tw / 2, ty); x.lineTo(ax - tw / 2 - 6, fy + 16); x.quadraticCurveTo(ax, fy + 30, ax + tw / 2 + 6, fy + 16); x.lineTo(ax + tw / 2, ty); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { const lx = ax - tw / 2 + tw * (i + 0.5) / 8 + 4 * hrand(i, 61); x.beginPath(); x.moveTo(lx, ty + 12); x.lineTo(lx + (lx - ax) * 0.04, fy + 20); x.stroke(); }
      x.fillStyle = '#2a1a13'; x.beginPath(); x.ellipse(ax, ty, tw / 2, 11, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,.35)'; for (const k of [0.75, 0.5, 0.28]) { x.beginPath(); x.ellipse(ax, ty, tw / 2 * k, 11 * k, 0, 0, 7); x.stroke(); }   // 年輪
      const L0 = ax - w * 0.2, R0 = ax + w * 0.2, d = 10, fh = 44, ch = 7;   // 金床：角を落とした鉄の塊。上の面・前の面・右の面・裾
      const ff = x.createLinearGradient(L0, 0, R0, 0); ff.addColorStop(0, cmix('#2e2226', fire, 0.3)); ff.addColorStop(0.25, '#221a20'); ff.addColorStop(1, '#0e0b10'); x.fillStyle = ff; x.beginPath(); x.moveTo(L0, ay + ch); x.lineTo(L0 + ch, ay); x.lineTo(R0 - ch, ay); x.lineTo(R0, ay + ch); x.lineTo(R0, ay + fh - 8); x.lineTo(R0 + 8, ay + fh); x.lineTo(L0 - 8, ay + fh); x.lineTo(L0, ay + fh - 8); x.closePath(); x.fill();
      x.fillStyle = '#09070b'; x.beginPath(); x.moveTo(R0, ay + ch); x.lineTo(R0 + 12, ay - d + ch); x.lineTo(R0 + 12, ay + fh - d - 4); x.lineTo(R0 + 8, ay + fh); x.lineTo(R0, ay + fh - 8); x.closePath(); x.fill();
      const tg = x.createLinearGradient(L0, 0, R0, 0); tg.addColorStop(0, cmix('#4a3a3a', fire, 0.45)); tg.addColorStop(0.6, '#34292e'); tg.addColorStop(1, '#221a20'); x.fillStyle = tg; x.beginPath(); x.moveTo(L0 + ch, ay); x.lineTo(R0 - ch, ay); x.lineTo(R0 + 12 - ch, ay - d); x.lineTo(L0 + ch + 14, ay - d); x.closePath(); x.fill();
      x.strokeStyle = rgba(fire, 0.55); x.lineWidth = 1.1; x.beginPath(); x.moveTo(L0, ay + ch); x.lineTo(L0 + ch, ay); x.lineTo(R0 - ch, ay); x.stroke(); x.strokeStyle = rgba(fire, 0.2); x.beginPath(); x.moveTo(L0 + 0.5, ay + ch); x.lineTo(L0 + 0.5, ay + fh - 8); x.stroke();
    } else if (mode === 'c') {   // K1（docs/123 §11.1・§11.2）：(b) の闇のまま、置いた道具を刀身の明かりで見せる。木の台・金床・箸。明かりの元は刀身だけ（主役より明るい物を作らない）
      tools(x, w, ax, ay, bx, by, len, hc, frac > 0 ? (ready ? 1 : 0.55 + 0.45 * frac) * (0.88 + 0.12 * flick) : 0.12, fire, t);
    } else {   // 案 b：火床も金床も闇に沈める。見えるのは、刀身が照らす金床の面の端だけ
      const L0 = ax - w * 0.24, R0 = ax + w * 0.24, eg = x.createLinearGradient(L0, 0, R0, 0); eg.addColorStop(0, rgba(fire, 0)); eg.addColorStop(0.25, rgba(fire, 0.34)); eg.addColorStop(0.8, rgba(fire, 0.2)); eg.addColorStop(1, rgba(fire, 0)); x.fillStyle = eg; x.fillRect(L0, ay, R0 - L0, 1.2);
      const dg = x.createLinearGradient(0, ay, 0, ay + 60); dg.addColorStop(0, 'rgba(34,22,24,.75)'); dg.addColorStop(1, 'rgba(8,6,12,0)'); x.fillStyle = dg; x.fillRect(L0, ay + 1.2, R0 - L0, 60); }
    S.drawSword(x, s, bx, by, len, { bare: true, glow: 0, heat: 0.66, heatCol: '#0d0a12' });   // 冷えた鋼（まだ打っていない分）
    if (frac > 0) { x.save(); x.beginPath(); x.rect(bx - len * 1.1 * frac, by - 60, len * 1.1 * frac + 4, 100); x.clip(); S.drawSword(x, s, bx, by, len, { bare: true, heat: (K1 ? (ready ? 0.74 : 0.7) : ready ? 1 : 0.9) * (0.88 + 0.12 * flick), heatCol: hc, glow: 0 }); x.restore();   // K1：焼けた刀身も平たい板にしない（地と刃文が透ける）
      x.save(); x.globalCompositeOperation = 'lighter'; const gx = bx - len * frac * 0.5, rr = len * frac * 0.5 + 30; x.translate(gx, by + 4); x.scale(1, 0.42); const g = x.createRadialGradient(0, 0, 0, 0, 0, rr); g.addColorStop(0, rgba(hc, (ready ? 0.5 : 0.32) * flick)); g.addColorStop(1, rgba(hc, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore(); }
    if (mode === 'c') tongs(x, w, bx, by, ay, frac > 0 ? hc : HEAT0, frac > 0 ? (ready ? 1 : 0.6) : 0.15); }
  // K1：鍛冶場の道具（docs/123 §11.2）。日本の金床は、鋼の面を焼き付けた鉄の塊を、地に埋めた木の台に据える。箱に見えないように：
  //   ① 上の面は磨かれて照る（使い込んだ窪みに刀身の明かりがたまる）② 角は面取りで、縁だけが細く光る ③ 前の面は黒皮（鍛えた肌の粒）で、裾が広がって台に食い込む ④ 台は鉄の箍で締めた丸太
  //   hk＝刀身の明かりの強さ（0〜1）。光の色 hc は刀身の焼けた色
  function tools(x, w, ax, ay, bx, by, len, hc, hk, fire, t) { x.save();
    const T0 = w * 0.165, B0 = w * 0.215, d = 20, dx = 5, fh = 58, ty = ay + fh, tw = w * 0.31, tr = 17, L0 = ax - T0, R0 = ax + T0;   // 金床：上の前の縁 L0〜R0（裾は B0 まで広がる＝角錐台）、上の面の奥行き d、高さ fh。台の上の面 ty
    // 台（丸太）：上の縁だけが見え、下は闇へ溶ける（字の後ろを暗いままにする）
    const sg = x.createLinearGradient(ax - tw, 0, ax + tw, 0); sg.addColorStop(0, '#0a0608'); sg.addColorStop(0.35, cmix('#1a100d', hc, 0.08 * hk)); sg.addColorStop(1, '#060407'); x.fillStyle = sg;
    x.beginPath(); x.moveTo(ax - tw, ty); x.lineTo(ax - tw - 3, ty + 120); x.lineTo(ax + tw + 3, ty + 120); x.lineTo(ax + tw, ty); x.closePath(); x.fill();
    for (let i = 0; i < 16; i++) { const lx = ax - tw + 2 * tw * hrand(i, 71), ll = 14 + 40 * hrand(i, 72); x.strokeStyle = `rgba(0,0,0,${(0.25 + 0.3 * hrand(i, 73)).toFixed(2)})`; x.lineWidth = 0.6 + hrand(i, 74); x.beginPath(); x.moveTo(lx, ty + 8 + 20 * hrand(i, 75)); x.lineTo(lx + (lx - ax) * 0.02, ty + 8 + 20 * hrand(i, 75) + ll); x.stroke(); }   // 樹皮の割れ（短く、不揃いに）
    { const hy = ty + 24; x.fillStyle = '#0a080c'; x.beginPath(); x.ellipse(ax, hy, tw + 1.5, tr, 0, 0, Math.PI); x.lineTo(ax - tw - 1.5, hy - 5); x.ellipse(ax, hy - 5, tw + 1.5, tr, 0, Math.PI, 0, true); x.closePath(); x.fill();   // 箍（鉄の帯）1 本
      x.strokeStyle = rgba(cmix('#6a5a58', hc, 0.6), 0.06 + 0.22 * hk); x.lineWidth = 0.9; x.beginPath(); x.ellipse(ax, hy - 5, tw + 1.5, tr, 0, Math.PI * 0.25, Math.PI * 0.75); x.stroke(); }
    const tg = x.createRadialGradient(ax - 10, ty - 4, 0, ax, ty, tw); tg.addColorStop(0, cmix('#22160f', hc, 0.14 * hk)); tg.addColorStop(1, '#100a09'); x.fillStyle = tg; x.beginPath(); x.ellipse(ax, ty, tw, tr, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 0.8; for (const k of [0.84, 0.66, 0.47, 0.28]) { x.beginPath(); x.ellipse(ax + 8 * (1 - k), ty + 1, tw * k, tr * k, 0, 0, Math.PI * 2); x.stroke(); }   // 年輪
    x.strokeStyle = rgba(hc, 0.04 + 0.14 * hk); x.lineWidth = 1; x.beginPath(); x.ellipse(ax, ty, tw, tr, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
    const fd = x.createLinearGradient(0, ty + 26, 0, ty + 96); fd.addColorStop(0, 'rgba(8,6,12,0)'); fd.addColorStop(1, '#08060c'); x.fillStyle = fd; x.fillRect(ax - tw - 8, ty + 26, 2 * tw + 16, 96);   // 下は闇へ
    x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.ellipse(ax + 5, ty + 1, B0 + 10, 9, 0, 0, Math.PI * 2); x.fill();   // 金床の影
    // 右の面（奥へ。いちばん暗い）
    x.fillStyle = '#060508'; x.beginPath(); x.moveTo(R0, ay); x.lineTo(R0 + dx, ay - d); x.lineTo(ax + B0 + dx * 0.8, ty - d * 0.55); x.lineTo(ax + B0, ty); x.closePath(); x.fill();
    // 前の面：角錐台（裾が広い）。上に焼き付けた鋼の層、その下は黒皮
    x.beginPath(); x.moveTo(L0, ay); x.lineTo(R0, ay); x.lineTo(ax + B0 - 4, ty - 6); x.quadraticCurveTo(ax + B0, ty - 2, ax + B0 + 3, ty); x.lineTo(ax - B0 - 3, ty); x.quadraticCurveTo(ax - B0, ty - 2, ax - B0 + 4, ty - 6); x.closePath();
    const fg = x.createLinearGradient(0, ay, 0, ty); fg.addColorStop(0, '#1b161c'); fg.addColorStop(0.4, '#120e14'); fg.addColorStop(1, '#08060a'); x.fillStyle = fg; x.fill();
    x.save(); x.clip(); const hg = x.createLinearGradient(ax - B0, 0, ax + B0, 0); hg.addColorStop(0, rgba(hc, 0.06 * hk)); hg.addColorStop(0.35, 'rgba(0,0,0,0)'); hg.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = hg; x.fillRect(ax - B0 - 4, ay, 2 * B0 + 8, fh);
      for (let i = 0; i < 70; i++) { const px = ax - B0 + 2 * B0 * hrand(i, 81), py = ay + 10 + (fh - 10) * hrand(i, 82), r = 0.4 + 0.9 * hrand(i, 83) * hrand(i, 84); x.fillStyle = hrand(i, 85) < 0.6 ? 'rgba(0,0,0,.35)' : rgba(cmix('#4a3e44', hc, 0.4), 0.05 + 0.08 * hk); x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }   // 黒皮の肌（控えめに）
      const pl = x.createLinearGradient(0, ay, 0, ay + 8); pl.addColorStop(0, rgba(cmix('#4c4650', hc, 0.5), 0.5 + 0.4 * hk)); pl.addColorStop(1, 'rgba(40,36,44,.15)'); x.fillStyle = pl; x.fillRect(ax - B0, ay, 2 * B0, 8);   // 鋼の層
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(ax - B0, ay + 8, 2 * B0, 1);   // 層の継ぎ目
      x.restore();
    // 上の面：磨いた鋼。刀身の下ほど明るい（使い込んだ窪みに明かりがたまる）
    x.beginPath(); x.moveTo(L0, ay); x.lineTo(R0, ay); x.lineTo(R0 + dx, ay - d); x.lineTo(L0 + dx, ay - d); x.closePath();
    const top = x.createLinearGradient(0, ay - d, 0, ay); top.addColorStop(0, '#141016'); top.addColorStop(1, '#262026'); x.fillStyle = top; x.fill();
    x.save(); x.clip(); x.globalCompositeOperation = 'lighter'; x.translate(ax - T0 * 0.15, ay - d * 0.42); x.scale(1, 0.2); const pg = x.createRadialGradient(0, 0, 0, 0, 0, T0 * 1.15); pg.addColorStop(0, rgba(cmix(hc, '#ffffff', 0.2), 0.55 * hk)); pg.addColorStop(0.5, rgba(hc, 0.2 * hk)); pg.addColorStop(1, rgba(hc, 0.015)); x.fillStyle = pg; x.fillRect(-w, -w, 2 * w, 2 * w); x.restore();
    // 面取りの縁：前の上の縁がいちばん光る（刀身に近い）。左右の角は細く
    x.strokeStyle = rgba(cmix(hc, '#ffffff', 0.35), 0.14 + 0.62 * hk); x.lineWidth = 1.2; x.beginPath(); x.moveTo(L0 + 1, ay + 0.5); x.lineTo(R0 - 1, ay + 0.5); x.stroke();
    x.strokeStyle = rgba(hc, 0.04 + 0.18 * hk); x.lineWidth = 0.8; x.beginPath(); x.moveTo(L0 + 0.5, ay + 1); x.lineTo(ax - B0 + 4, ty - 6); x.stroke();
    x.strokeStyle = rgba(hc, 0.03 + 0.1 * hk); x.beginPath(); x.moveTo(L0 + dx, ay - d + 0.5); x.lineTo(R0 + dx, ay - d + 0.5); x.stroke();
    x.restore(); void t; void len; void bx; void by; void fire; }
  // 箸（鋏）：刀身の茎を挟んで、右下の闇へ抜ける 2 本の鉄の棒。上の縁だけが刀身の明かりで照る
  function tongs(x, w, bx, by, ay, hc, hk) { x.save(); x.lineCap = 'round';
    const j0 = [bx - 4, by + 2], piv = [bx + 34, by + 22], e1 = [w + 30, ay + 150], e2 = [w + 30, ay + 120];
    for (const [e, o] of [[e1, 2.4], [e2, -2.4]]) { x.strokeStyle = '#100c12'; x.lineWidth = 4.2; x.beginPath(); x.moveTo(j0[0], j0[1] + o * 0.5); x.quadraticCurveTo(piv[0], piv[1] + o, e[0], e[1]); x.stroke();
      x.strokeStyle = rgba(cmix(hc, '#ffffff', 0.2), 0.08 + 0.4 * hk); x.lineWidth = 0.9; x.beginPath(); x.moveTo(j0[0] + 4, j0[1] + o * 0.5 - 1.6); x.quadraticCurveTo(piv[0], piv[1] + o - 1.8, e[0], e[1] - 1.8); x.stroke(); }
    x.fillStyle = '#120e14'; x.beginPath(); x.ellipse(j0[0] + 3, j0[1], 7, 5.4, 0.25, 0, 7); x.fill(); x.strokeStyle = rgba(hc, 0.12 + 0.5 * hk); x.lineWidth = 0.9; x.beginPath(); x.ellipse(j0[0] + 3, j0[1], 7, 5.4, 0.25, Math.PI * 1.1, Math.PI * 1.9); x.stroke();   // 口（茎を挟む）
    x.fillStyle = '#18131a'; x.beginPath(); x.arc(piv[0] + 6, piv[1] + 3, 3.2, 0, 7); x.fill(); x.fillStyle = rgba(hc, 0.1 + 0.4 * hk); x.beginPath(); x.arc(piv[0] + 5.4, piv[1] + 2.2, 1.1, 0, 7); x.fill();   // 鋲
    x.restore(); }
  function openForge() {
    if (!forgeOpen()) return null; try { if (R.forgeLux && R.forgeLux.prewarm3d) R.forgeLux.prewarm3d(); } catch (e) {}   /* 3D の鍛えを前もって温める（docs/146 §15） */
    try { const a = A(); if (a && a.forgeSnd && a.loadForge) a.loadForge(); } catch (e) { /* */ }   // ?forgesnd=1：鍛冶場の音を先に読む
    const { L, body } = sheet('kz-fg', '鍛冶場'), S = W(), w = BW(), HH = Math.max(600, (host() && host().clientHeight) || 844), k = DPR();
    const cv = document.createElement('canvas'); cv.className = 'fire'; cv.width = Math.round(w * k); cv.height = Math.round(HH * k); cv.style.height = HH + 'px'; const cx = cv.getContext('2d'); cx.scale(k, k); L.insertBefore(cv, L.firstChild.nextSibling);
    const top = $('div', 'tama'); L.appendChild(top);
    const info = K1 ? $('div', 'info k1') : null; if (info) L.appendChild(info);   // K1：数えと率を、打つボタンのすぐ上にまとめる（上は道具の絵。間に空きを作らない。docs/123 §11.1）
    const pity = $('div', 'pity'); (info || L).appendChild(pity);
    const rt = $('div', 'rates'); (info || body).appendChild(rt);
    const st = $('div', 'strike rise'); st.style.setProperty('--i', 2); L.appendChild(st);
    const bS = btn('hit sure', '', () => { const r = sure({ after: () => draw() }); if (!r.ok) draw(); }, { h: 'heavy' });
    const b1 = btn('hit', `<span>${UI4 ? '1回打つ' : '一振り打つ'}</span>${price(RULE.one)}`, () => go(1), { h: 'heavy' }), n1 = $('div', 'need');
    const b10 = btn('hit', `<span>${UI4 ? '10連で打つ' : '十振り打つ'}</span>${price(RULE.ten)}`, () => go(10), { h: 'heavy' }), n10 = $('div', 'need');
    st.appendChild(bS); st.appendChild(b1); st.appendChild(n1); st.appendChild(b10); st.appendChild(n10);
    let fr = 0, rd = false, jg = false; const t0 = performance.now(), paint = () => hearth(cx, w, HH, st0 != null ? st0 : (performance.now() - t0) / 1000, fr, rd, jg, D.hearth || (K1 ? 'c' : 'b')); let st0 = Q.has('still') ? 1.3 : null;
    const draw = () => { const P = S.state(), r = rates(), tk = P.tK + (JP ? P.tJ : 0); jg = JP && P.tJ > 0; rd = tk > 0; fr = rd ? 1 : tierOpen(3) ? (RULE.cardK - leftK(P)) / RULE.cardK : 0;
      top.innerHTML = `${LB('tama', '玉鋼')}<b>${fmt(tama())}</b>`;
      const pbar = (t, card, left) => `<div class="pb4 t${t}"><span class="t">${S.TIERS[t].name}</span><span class="p">あと <b>${left}</b></span><i class="pb" aria-hidden="true"><i style="width:${(100 * (card - left) / card).toFixed(1)}%"></i><b></b></i></div>`;   /* UX 7：確定までは出る割合の画面と同じ帯で */
      pity.innerHTML = UI4 && !rd && tierOpen(3) ? pbar(3, RULE.cardK, leftK(P)) + (JP && tierOpen(4) ? pbar(4, RULE.cardJ, leftJ(P)) : '') : UI3 ? (rd ? '' : tierOpen(3) ? `<span>国宝刀の確定まで　あと <b>${leftK(P)}</b> 回</span>` + (JP && tierOpen(4) ? `<span class="j">神器刀の確定まで　あと ${leftJ(P)} 回</span>` : '') : '') : rd ? `<span>確定の一振りを打てます（${S.TIERS[jg ? 4 : 3].name}${tk > 1 ? `・あと ${tk} 振り` : ''}）</span>`
        : tierOpen(3) ? `<span>あと <b>${leftK(P)}</b> 回打つと、確定の一振り（国宝刀）</span>` + (JP && tierOpen(4) ? `<span class="j">神器刀の確定の一振りまで、あと ${leftJ(P)} 回</span>` : '')
        : `<span class="j">国宝刀はステージ ${RULE.open[3]} をクリアすると出ます。そこから ${RULE.cardK} 回ごとに、確定の一振りを打てます。</span>`;
      rt.innerHTML = (UI4 ? `<div class="rtbar" aria-hidden="true">` + S.TIERS.map((T, t) => (tierOpen(t) ? `<i class="t${t}" style="flex:${Math.max(0.6, r[t])}"></i>` : '')).join('') + `</div>` : '') + `<div class="rt5">` + S.TIERS.map((T, t) => (UI3 && !tierOpen(t) ? '' : `<div class="${tierOpen(t) ? '' : 'lk'}"><span>${T.name}</span><b>${tierOpen(t) ? pct(r[t]) : '—'}</b></div>`)).join('') + `</div>`
        + (!UI3 && [1, 2, 3, 4].some((t) => !tierOpen(t)) ? '<p class="note">「—」の段は、まだ出ません。その割合は侍刀に足してあります。</p>' : '');
      rt.appendChild(btn('more', UI4 ? '提供割合' : '出る割合を見る', () => openRates(), { snd: 'ui_move' }));
      bS.style.display = rd ? '' : 'none'; bS.classList.toggle('main', rd); b1.classList.toggle('main', !rd); bS.innerHTML = UI3 ? `<span>確定で打つ</span><small>${S.TIERS[jg ? 4 : 3].name}<b>100%</b>${tk > 1 ? (UI4 ? `　${IK('card', '確定券', jg ? 'j' : '')}×${tk}` : `　あと ${tk} 回`) : ''}</small>` : `<span>確定の一振りを打つ</span><small>玉鋼は要りません</small>`;   // ui3：確定の率も打つ前に見せる（3.1.1、統括）
      const t = tama(); b1.disabled = t < RULE.one; b10.disabled = t < RULE.ten;
      n1.textContent = t < RULE.one ? (UI4 ? `玉鋼が ${fmt(RULE.one - t)} 足りません` : `玉鋼があと ${fmt(RULE.one - t)} 足りません`) : '';
      n10.textContent = UI4 && t < RULE.one ? '' : t < RULE.ten ? (UI4 ? `玉鋼が ${fmt(RULE.ten - t)} 足りません` : `玉鋼があと ${fmt(RULE.ten - t)} 足りません`) : UI3 ? (UI4 ? `${S.TIERS[guardTier()].name}以上 1 振り確定` : `${S.TIERS[guardTier()].name}以上が必ず 1 振り`) : `${S.TIERS[guardTier()].name}より上が 1 振り以上出ます`;
      if (t < RULE.ten && R.meta && typeof R.meta.openShop === 'function') (t < RULE.one ? n1 : n10).appendChild(btn('buy', UI4 ? '玉鋼の購入' : '玉鋼を買う', () => R.meta.openShop('forge'), { snd: 'ui_move' }));
      if (info) info.style.bottom = `calc(var(--bot) + ${70 + st.offsetHeight + 22}px)`;
      paint(); };
    const go = (n) => { const r = buy(n, () => { draw(); }); if (!r.ok) draw(); };
    draw(); L._redraw = draw;
    const iv = st0 != null ? 0 : setInterval(() => { if (!L.parentNode) { clearInterval(iv); return; } if (L.style.visibility !== 'hidden' && !SH && !(R.forgeShow && R.forgeShow.cur && R.forgeShow.cur()) && !document.hidden) paint(); }, 66);   /* 3D の演出（forge_show）の間も止める */   // 火の揺れ（15 コマ／秒。演出の間・隠れている間は描かない）
    const onT = () => { if (L.parentNode) draw(); }; if (R.bus) R.bus.on('meta:tama', onT); L._onClose = () => { if (R.bus) R.bus.off('meta:tama', onT); if (iv) clearInterval(iv); };
    return L;
  }
  // 確定の一振り：玉鋼は要らない。まだ持っていない刀の中から同じ割合で 1 振り。全部持っていれば、その段の全部から同じ割合（研ぎになる）
  const surePool = (tier) => { const S = W(), all = S.TABLE.filter((s) => s.tier === tier), no = all.filter((s) => !S.has(s.id)); return no.length ? no : all; };
  function sure(o = {}) { const S = W(), P = S.state(), tier = JP && P.tJ > 0 ? 4 : P.tK > 0 ? 3 : -1; if (tier < 0) return { ok: false, why: 'none' };
    const L = surePool(tier), rng = o.rng || D.rng, s = L[Math.floor(rng() * L.length) % L.length];
    if (tier === 4) P.tJ--; else P.tK--; const eq0 = S.equipped().id, prev = S.has(s.id) ? S.togi(s.id) : -1, rr = S.add(s.id, (z) => RULE.refund[z.tier]); if (rr.refund) M().add('tama', rr.refund, 'forge:refund'); S.save();
    const res = [Object.assign({ tier, prev }, rr)]; show(res, { sure: true, eq0, after: o.after }); return { ok: true, res }; }
  // 出る割合：表が先（上の段から、段ごとに 1 行。触れると刀ごとの率が開く）。次に確定の一振りの決まり。（docs/124 §6.3）
  function openRates() {
    const { body } = sheet('kz-rates', UI4 ? '提供割合' : '出る割合', '閉じる'), r = rates(), S = W(), g0 = S.TIERS[guardTier()].name;
    if (UI4) body.appendChild($('p', 'cap', '1回ごとの提供割合です。10連の10回目だけ、下の条件で抽選し直すことがあります。'));
    if (OSAME && GA) body.appendChild($('p', 'cap', '蓋を開ける・鞘を払うなどの操作は、結果に影響しません。'));   /* 納め（docs/146）：選ぶ・触るのは儀式で、確率ではない（docs/144 §2.3） */   /* docs/141 C-1：「1回ごと」と書くなら、10回目が別の割合になる場合を必ず分けて示す */
    if (!UI3) body.appendChild($('p', 'cap', '一振りごとの割合'));
    for (let t = 4; t >= 0; t--) { const T = S.TIERS[t], list = S.TABLE.filter((s) => s.tier === t), op = tierOpen(t); if (UI3 && !op) continue; const each = op ? pct(r[t] / list.length) : '—', d = $('details', 'tier' + (op ? '' : ' lk'));
      d.appendChild($('summary', '', `<span class="t">${T.name}</span><span class="n">${list.length} 振り${op ? `・各 ${each}` : `・ステージ ${RULE.open[t]} クリアで出ます`}</span><span class="p">${op ? pct(r[t]) : '—'}</span>`
        + (UI4 && op ? `<i class="rb t${t}" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, r[t])).toFixed(2)}%"></i></i>` : '')));   // P4（UI の柱 4）：段の色の帯。長さは率そのもの（100% が幅いっぱい）。小さい率も細い印で残す。数は全部そのまま（3.1.1）
      if (UI4) { const nm = $('div', 'names sw4'); for (const s of list) { const it = $('span', 'it'); it.appendChild(cvs(84, 22, (x, w, h) => { const len = w / 1.45; S.drawSword(x, s, w - len * 0.36, h * 0.5, len, { drawn: 0.001, glow: 0, thick: 1.5 }); }, 'cv')); it.appendChild($('span', 'n', s.name)); nm.appendChild(it); } d.appendChild(nm); }   /* 監査 docs/143 §3：名の字だけの並びをやめ、刀の小さい絵を添える */
      else d.appendChild($('div', 'names', list.map((s) => `<span>${s.name}</span>`).join(''))); d.addEventListener('pointerdown', (e) => e.stopPropagation()); body.appendChild(d); }
    if (!UI3 && [1, 2, 3, 4].some((t) => !tierOpen(t))) body.appendChild($('p', 'note', 'まだ出ない段の割合は、侍刀に足してあります。'));
    if (UI3) {   // 決まりは 1 行ずつ（docs/129）。まだ出ない段の決まりは出さない
      if (tierOpen(3)) { body.appendChild($('h3', 'sh', '確定'));
        if (UI4) { const P = S.state(), bar = (t, card, left) => `<div class="pity t${t}"><span class="t">${S.TIERS[t].name}</span><span class="n">${card} 回ごと</span><span class="p">あと <b>${left}</b></span><i class="pb" aria-hidden="true"><i style="width:${(100 * (card - left) / card).toFixed(1)}%"></i><b></b></i></div>`;   // 確定までの回数：帯の終わりの印が確定、埋まった分が打った回数
          body.appendChild($('div', 'pities', bar(3, RULE.cardK, leftK(P)) + (JP && tierOpen(4) ? bar(4, RULE.cardJ, leftJ(P)) : ''))); }
        else body.appendChild($('p', 'note ceil', `国宝刀　${RULE.cardK} 回ごと` + (JP && tierOpen(4) ? `<br>神器刀　${RULE.cardJ} 回ごと` : '')));
        body.appendChild($('p', 'note', UI4 ? `${RULE.cardK}回打つごとに確定券が 1 枚たまり、玉鋼なしで国宝刀を 1 振り打てます` + (JP && tierOpen(4) ? `（神器刀は ${RULE.cardJ}回ごと）` : '') + '。未所持の刀から同じ割合で選びます。その段の刀をすべて所持している場合は、その段の全部から同じ割合で選び、研ぎ ＋1 になります。途中で国宝刀や神器刀が出ても、回数はリセットされません。' : 'まだ持っていない刀から出ます（全部持っている時は、その段の全部から）。途中で当たりが出ても、回数は戻りません。')); }
      body.appendChild($('h3', 'sh', UI4 ? '10連' : '十振り'));
      if (UI4) { const gt = guardTier(), sum = [0, 1, 2, 3, 4].filter((t) => t >= gt).reduce((a, t) => a + r[t], 0);   /* strike()：1〜9回目に gt 以上が無く、10回目も gt 未満の時だけ、gt 以上から r の比で抽選し直す */
        body.appendChild($('p', 'note', `${g0}以上が 1 振り確定です。1〜9回目に${g0}以上が出ず、10回目も${g0}未満だった場合に限り、10回目を${g0}以上の中から次の割合で抽選し直します。`));
        body.appendChild($('p', 'note ten', [0, 1, 2, 3, 4].filter((t) => t >= gt && r[t] > 0).map((t) => `${S.TIERS[t].name}　${pct(100 * r[t] / sum)}`).join('<br>'))); }
      else body.appendChild($('p', 'note', `${g0}以上が必ず 1 振り入ります。`));
      body.appendChild($('h3', 'sh', UI4 ? '重複' : '同じ刀が出た時'));
      body.appendChild($('p', 'note', (UI4 ? `所持している刀が出ると、研ぎ ＋1 になります。研ぎが上限（＋${W().TOGI_MAX}）の刀は、玉鋼に変換されます（` : `研ぎ ＋1（威力が上がります）。＋${W().TOGI_MAX} の後は玉鋼に戻します（`) + [0, 1, 2, 3, 4].filter(tierOpen).map((t) => `${S.TIERS[t].name} ${fmt(RULE.refund[t])}`).join('・') + '）。'));
      return; }
    body.appendChild($('h3', 'sh', '確定の一振り'));
    body.appendChild($('p', 'note ceil', `国宝刀　${RULE.cardK} 回ごと` + (JP ? `<br>神器刀　${RULE.cardJ} 回ごと` : '')));   // 円の額は出さない（オーナーの指示 2026-12-09「くどい」）
    body.appendChild($('p', 'note', `打った回数がたまると、玉鋼の要らない「確定の一振り」を打てます。すぐに打たず、取っておけます。回数の数えは、途中で当たりが出ても戻りません。`));
    body.appendChild($('p', 'note', `確定の一振りでは、まだ持っていない国宝刀の中から、同じ割合で 1 振り出ます。国宝刀を全部持っている時は、国宝刀の全部から同じ割合で出て、研ぎになります。神器刀の確定の一振りも同じです。`));
    body.appendChild($('h3', 'sh', '十振り'));
    body.appendChild($('p', 'note', `十振り（玉鋼 ${fmt(RULE.ten)}）では、最後の一振りの前までに${g0}より上が出ていない時だけ、最後の一振りを${g0}より上から選び直します。`));
    body.appendChild($('h3', 'sh', '同じ刀が出た時'));
    body.appendChild($('p', 'note', `研がれて、威力が少し上がります（＋${W().TOGI_MAX} まで）。上限の後は、玉鋼に戻します（侍刀 ${RULE.refund[0]}・名刀 ${RULE.refund[1]}・宝刀 ${RULE.refund[2]}・国宝刀 ${RULE.refund[3]}・神器刀 ${fmt(RULE.refund[4])}）。`));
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
    if (o.sure) { const ts = 1.9, tr = ts + 1.0; return { res, best, bi: 0, ten: false, promo: false, sure: true, strikes: [{ t: ts, shown: best, last: true }], tq: ts + 0.12, tr, jingi: false, tj: tr, tjEnd: tr, tGrid: -1, cellAt: [], tBest: [], tEnd: tr + 1.6, reveal: false }; }   // 確定の一振り：鎚は一度。全部で 4.5 秒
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
  const GA = Q.get('gacha') !== '0', OSAME = Q.get('osame') !== '0';   // GA（docs/135）：作り直した演出（forge_show.js）。?gacha=0 で前の演出
  function show(res, o = {}) {
    if (OSAME && GA && !o.reveal && R.forgeOsame) { const g = res.length === 10 && !o.sure ? R.forgeOsame.run10(res, o) : res.length === 1 ? R.forgeOsame.run(res, o) : null; if (g) return g; }   /* 納め（docs/146、オーナーの決定）。?osame=0 で前の演出 */
    if (GA && res.length === 1 && !o.reveal && R.forgeShow && R.forgeShow.run) { const g = R.forgeShow.run(res, o); if (g) return g; }
    if (GA && res.length === 10 && !o.sure && !o.reveal && R.forgeShow && R.forgeShow.run10) { const g = R.forgeShow.run10(res, o); if (g) return g; }
    if (SH) SH.end(true);
    const S = W(), P = S.state(), pl = EN2 && !o.sure && !o.reveal ? plan2(res, o) : plan(res, o), el = $('div', 'kz-show'), cv = document.createElement('canvas'), ui = $('div', 'ui'); el.appendChild(cv); el.appendChild(ui);
    document.body.appendChild(el);
    const skip = $('div', 'skip', UI4 ? 'スキップ' : '飛ばす'); ui.appendChild(skip); skip.classList.add('on');   // 初回から飛ばせる（§8）
    const k = DPR(), w = el.clientWidth || 390, h = el.clientHeight || 844; cv.width = Math.round(w * k); cv.height = Math.round(h * k); const x = cv.getContext('2d'); x.scale(k, k);
    // 3D を止める（演出の間は描かない）
    const Lx = window.__slice; let tick0 = null; if (Lx && typeof Lx.tick === 'function' && !Q.has('forge3d')) { tick0 = Lx.tick; Lx.tick = () => {}; }
    const t0 = performance.now(); let raf = 0, done = false, jumped = false, played = {};
    const st = { o, el, cv, ui, x, w, h, pl, t: 0, clock: null, resEl: null, gridEl: null, cells: [], skip };
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); if (tick0 && Lx) Lx.tick = tick0; el.remove(); SH = null; if (!quiet && o.after) o.after(); };
    st.end = end; SH = st;
    const timeNow = () => (st.clock != null ? st.clock : (performance.now() - t0) / 1000 + (st.jumpBy || 0));
    // 触れる：結果へ飛ぶ（初回から）。結果が出ていれば閉じる（ボタンで）
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const t = timeNow(); if (t >= pl.tEnd - 0.05) return; st.jumpBy = (st.jumpBy || 0) + (pl.tEnd - t); jumped = true; });
    const sfxAt = (key, t, fn) => { if (played[key] || st.clock != null) return; if (timeNow() >= t) { played[key] = 1; if (!jumped || key === 'end') fn(); } };
    const frame = () => { if (done) return; const t = timeNow(); st.t = t;
      try { if (!st.broken) draw(st, t);
      // 音（撮影の時は鳴らさない）
      pl.strikes.forEach((s, i) => sfxAt('s' + i, s.t, () => { hammer(s.shown, s.last, i, s.quick); }));
      if (pl.tk) sfxAt('k', pl.tk, () => { try { R.audio.sfx('glint', { gain: 1 + 0.15 * pl.best, rate: 1.1 - 0.05 * pl.best }); } catch (e) { /* */ } });
      if (pl.promo) sfxAt('promo', pl.strikes.length ? pl.strikes[pl.strikes.length - 1].t : 0, () => { try { R.audio.sfx('tier_up', { gain: 1.4 }); } catch (e) { /* */ } });
      if (FS()) { sfxAt('fc', Math.max(0.05, pl.tl - 1.3), () => { try { FS().forgeCue('charge', { gain: 0.8 + 0.06 * pl.best }); } catch (e) { /* */ } }); sfxAt('fg', pl.tq - 0.1, () => { try { FS().forgeCue('gap'); } catch (e) { /* */ } }); }   // 溜め・焼き入れの前の間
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
  //   鎚＝弾きの音（blocked）を低く＋太鼓（don）。焼き入れの「ジュッ」＝熱した鉄を水に入れる録音（audio.js の quench、freesound 395864。docs/122 §5 P0）。湯気の立ち上がり＝素振りの風（whoosh）を低く
  const A = () => R.audio;
  const hammer = (tier, last, i, quick) => { const a = A(); if (!a || !a.sfx) return; try { if (a.forgeSnd) { a.forgeCue('hit', { weight: Math.max(1, tier), last, quick, gain: 0.9 + 0.05 * tier }); return; } if (quick) { a.sfx('blocked', { rate: 0.8 + 0.06 * tier + 0.02 * (i % 3), gain: 0.7 + 0.12 * tier }); return; } a.sfx('blocked', { rate: 0.62 + 0.05 * tier + (last ? 0.04 : 0), gain: 1.1 + 0.15 * tier }); a.sfx('don', { rate: 0.7, gain: 0.6 + (last ? 0.5 : 0) + 0.1 * tier }); if (last && tier >= 3) a.sfx('perfect', { rate: 0.8, gain: 0.9 }); } catch (e) { /* */ } };
  // ?forgesnd=1（docs/170 §14、試すだけ）：溜め（ふいご・炉の唸り・低いうなり）、槌は段で重く 3 種と最後の一打、打つたびにはぜ、焼き入れの前に 0.1 秒の無音の間、神器刀の光に高い澄んだ響き
  const FS = () => { const a = A(); return a && a.forgeSnd && a.forgeCue ? a : null; };
  const quench = (tier) => { const a = A(); if (!a || !a.sfx) return; try { if (a.forgeSnd) { a.forgeCue('quench', { gain: 0.9 + 0.05 * tier }); return; } a.sfx('quench', { gain: 0.8 + 0.1 * tier });
    a.sfx('whoosh', { rate: 0.7, gain: 0.8 }); } catch (e) { /* */ } };
  const revealSnd = (tier) => { const a = A(); if (!a || !a.sfx) return; try { a.sfx('koiguchi', { gain: 1.2 }); if (tier >= 2) a.sfx('glint', { gain: 1.3, rate: 0.9 }); if (a.forgeSnd && tier >= 4) { a.forgeCue('shinki'); return; } if (tier >= 3) a.sfx('boss_bell', { gain: 0.9 }); if (tier >= 4) a.sfx('clear', { gain: 1.1 }); } catch (e) { /* */ } };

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
  // ───────────────────────── EN（docs/133、?en2=0 で前）：段が上がるほど劇的に。予兆 → 鎚の一打 → 火花 → 冷めて光る → 銘が浮かぶ ─────────────────────────
  //   段の色（演出だけの色。火の粉・閃き・刀身の光・銘の光）：侍刀＝鋼の白銀／名刀＝朱／宝刀＝金／国宝刀＝紅と白金／神器刀＝水色と紅（2 極の版ずれ、docs/96 §2.3）
  //   一打ごとの止め（当たって 2 コマ止める）・最後の一打の白黒の 2 コマ（宝刀より上）・寄りと揺れ。描くのは 2D の canvas 一枚、t から全部決まる（seek で同じ画）
  //   十振り：9 振りを速く打ち、1 振りごとの火花がその刀の段の色（見えるのは並の段だけ）。最高の段は最後に溜めて一打
  const EN2 = Q.get('en2') !== '0';
  const ENC = [{ c: '#d9e2f0', c2: '#8a9bb8', fire: '#ff7a36' }, { c: '#ff9a3c', c2: '#ff5a1e', fire: '#ff7a2a' }, { c: '#ffd65a', c2: '#ffae1e', fire: '#ffa030' },
    { c: '#ff3d4e', c2: '#ffe6a8', fire: '#ff3a30' }, { c: '#8fe3ff', c2: '#ff3d6a', fire: '#7fd0ff' }];
  const HOLD = [0, 0.18, 0.6, 1.05, 1.45];   // 最後の一打の前の溜め（秒）
  function plan2(res, o) {
    const best = res.reduce((m, r) => Math.max(m, r.tier), 0), bi = res.findIndex((r) => r.tier === best), ten = res.length > 1, rng = o.rng || Math.random;
    const promo = !ten && (o.promo != null ? o.promo : best >= 1 && rng() < (best >= 3 ? 0.28 : best === 2 ? 0.2 : 0.1));
    const strikes = []; let t = 0.55;
    if (ten) { res.forEach((r, i) => { if (i === bi) return; strikes.push({ t, shown: r.tier, quick: true, last: false }); t += 0.17; }); t += 0.25 + HOLD[best]; strikes.push({ t, shown: best, last: true }); }
    else { const n = [2, 3, 3, 4, 5][best]; for (let i = 0; i < n; i++) { const last = i === n - 1; if (last) t += HOLD[best]; strikes.push({ t, shown: last ? best : promo ? Math.max(0, best - 1) : Math.min(best, i), last }); if (!last) t += 0.46 - 0.03 * Math.min(i, 3); } }
    const tl = strikes[strikes.length - 1].t, tq = tl + [0.42, 0.5, 0.6, 0.75, 0.85][best], tk = tq + 0.75, tm = tk + 0.3, tr = tm + [0.55, 0.65, 0.85, 1.05, 1.15][best];
    const jingi = best === 4, tj = tr, tjEnd = jingi ? tj + 3.4 : tj;
    const tGrid = ten ? tjEnd + 0.4 : -1, cellAt = [], tBest = [];
    let tLast = 0; if (ten) { let c = tGrid + 0.35; res.forEach((r, i) => { if (i === bi) return; cellAt[i] = c; c += 0.12; }); c += 0.25 + 0.1 * best; cellAt[bi] = c; if (best >= 2) tBest.push(c); tLast = c; }   // 並の札から 0.12 秒ずつ返る。最高の段の札は溜めて最後
    const tEnd = ten ? tLast + 0.8 : tjEnd + 2.2;
    return { en: true, res, best, bi, ten, promo, strikes, tq, tk, tm, tr, jingi, tj, tjEnd, tGrid, cellAt, tBest, tEnd, reveal: false, tl };
  }
  // 光の粒の型（色ごとに一度だけ作る）：放射の白い玉を色で染めた小さな canvas。'lighter' で重ねる
  const GLOW = {};
  const glowSpr = (col) => { if (GLOW[col]) return GLOW[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba('#ffffff', 1)); gr.addColorStop(0.18, rgba(col, 0.85)); gr.addColorStop(0.5, rgba(col, 0.22)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GLOW[col] = c); };
  const glowAt = (x, col, px, py, r, a) => { if (a <= 0.003 || r <= 0) return; x.globalAlpha = Math.min(1, a); x.drawImage(glowSpr(col), px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; };
  const easeO = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  // 火花：一打の火花を t から決める（重さで落ち、床で跳ねる）。白く生まれて段の色へ冷める
  function sparks2(x, s, i, dt, ix, iy, floor, c, k, freeze) {
    const n = s.quick ? 22 : Math.round((46 + 26 * s.shown) * (s.last ? 1.9 : 1)), G = 1500;
    for (let j = 0; j < n; j++) {
      const life = (0.32 + 0.75 * hrand(j, i * 7 + 1)) * (s.last ? 1.25 : 1); let d = freeze != null ? Math.min(dt, freeze) : dt; if (d > life || d < 0) continue;
      const side = hrand(j, i * 7 + 2) < 0.5 ? -1 : 1, a = -Math.PI / 2 + side * (0.25 + 1.15 * Math.pow(hrand(j, i * 7 + 3), 0.8)), sp = (240 + 720 * Math.pow(hrand(j, i * 7 + 4), 1.6)) * (s.last ? 1.35 : 1) * k;
      const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp; let px = ix + vx * d, py = iy + vy * d + 0.5 * G * d * d, vyy = vy + G * d;
      if (py > floor) { const tHit = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * G * (floor - iy)))) / G, d2 = d - tHit; px = ix + vx * tHit + vx * 0.45 * d2; py = floor - Math.max(0, (-(vy + G * tHit) * 0.32) * d2 - 0.5 * G * d2 * d2); vyy = -(vy + G * tHit) * 0.32 + G * d2; if (py > floor) py = floor; }
      const u = d / life, col = u < 0.18 ? cmix('#ffffff', c, u / 0.18) : c, ln = (s.last ? 0.034 : 0.026);
      x.strokeStyle = rgba(col, (1 - u * u) * (freeze != null && dt > freeze ? 0.85 : 1)); x.lineWidth = (1 + 1.4 * hrand(j, i * 7 + 5)) * (1 - 0.5 * u) * (s.last ? 1.3 : 1);
      x.beginPath(); x.moveTo(px, py); x.lineTo(px - vx * ln, py - vyy * ln); x.stroke();
    }
  }
  // 集中線（漫画の、中心へ向かう線）：溜めと最後の一打の 2 コマ
  function speedLines(x, w, h, cx, cy, col, a, seed, n, inner) { x.save(); x.strokeStyle = col; x.globalAlpha = a; for (let j = 0; j < n; j++) { const ang = hrand(j, seed) * Math.PI * 2, r0 = (inner || 0.32) * h * (0.8 + 0.5 * hrand(j, seed + 1)), r1 = h * 1.2, wd = 1 + 3.5 * hrand(j, seed + 2);
    x.lineWidth = wd; x.beginPath(); x.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); x.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); x.stroke(); } x.restore(); }
  // 金床（影の塊。上の縁だけ刀身の熱で照る）
  // 金床（docs/133 統括 2026-12-10「本物の形に」）：横から見た金床（左へ伸びる角・厚い面・くびれた腰・広がる足）を、鉄の帯を巻いた切り株の台に据え、石の台座の上に置く。
  //   光は 2 つ：上＝焼けた刀身の照り（面の上の縁と角の背）、下と左＝炉の照り返し（足・台の左の面）。sil＝白黒のコマ用に、塗り 1 色の形だけ
  function anvil3(x, w, h, ax, ay, col, k, fire, sil) { const s = w / 390, T = ay + 7; x.save(); x.translate(ax, T); x.scale(s, s);
    const body = () => { x.beginPath(); x.moveTo(-64, -6); x.lineTo(108, -6); x.lineTo(112, 0); x.lineTo(112, 20); x.lineTo(98, 25); x.quadraticCurveTo(62, 30, 56, 48); x.lineTo(54, 70); x.quadraticCurveTo(58, 86, 88, 92); x.lineTo(90, 102); x.lineTo(-90, 102); x.lineTo(-88, 92); x.quadraticCurveTo(-58, 86, -54, 70); x.lineTo(-56, 48); x.quadraticCurveTo(-60, 32, -80, 26); x.quadraticCurveTo(-128, 20, -176, 2); x.quadraticCurveTo(-122, -8, -64, -6); x.closePath(); };
    const stump = () => { x.beginPath(); x.moveTo(-112, 104); x.lineTo(112, 104); x.lineTo(122, 210); x.lineTo(-122, 210); x.closePath(); };
    const plinth = () => { x.beginPath(); x.moveTo(-170, 196); x.lineTo(170, 196); x.lineTo(196, 236); x.lineTo(-196, 236); x.closePath(); };
    if (sil) { x.fillStyle = sil; plinth(); x.fill(); stump(); x.fill(); x.beginPath(); x.ellipse(0, 104, 112, 10, 0, 0, Math.PI * 2); x.fill(); body(); x.fill(); x.restore(); return; }
    // 台座（石）：上の面に炉の光が溜まる
    plinth(); { const g = x.createLinearGradient(0, 196, 0, 236); g.addColorStop(0, '#1a1216'); g.addColorStop(1, '#07050a'); x.fillStyle = g; x.fill(); }
    x.strokeStyle = rgba(fire, 0.3 * k + 0.1); x.lineWidth = 1; x.beginPath(); x.moveTo(-170, 196.5); x.lineTo(170, 196.5); x.stroke();
    // 切り株の台：木の縦の筋、鉄の帯 2 本、上の縁は刀身の照り。左の面は炉の照り返し
    stump(); { const g = x.createLinearGradient(-122, 0, 122, 0); g.addColorStop(0, cmix('#2a1810', fire, 0.22)); g.addColorStop(0.35, '#1c110c'); g.addColorStop(0.75, '#0e0807'); g.addColorStop(1, '#070405'); x.fillStyle = g; x.fill(); }
    x.save(); stump(); x.clip(); x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.2; for (let i = 0; i < 13; i++) { const xx = -110 + i * 18 + 5 * hrand(i, 61); x.beginPath(); x.moveTo(xx, 108); x.quadraticCurveTo(xx + 3 * (hrand(i, 62) - 0.5), 160, xx + (xx / 110) * 10, 212); x.stroke(); }
    for (const by of [128, 182]) { const g = x.createLinearGradient(0, by - 5, 0, by + 5); g.addColorStop(0, '#2a2228'); g.addColorStop(0.4, '#0c0a0e'); g.addColorStop(1, '#050406'); x.fillStyle = g; x.fillRect(-130, by - 5, 260, 10); x.fillStyle = rgba(fire, 0.25 * k + 0.08); x.fillRect(-130, by - 5, 90, 1.2); } x.restore();
    { x.fillStyle = '#20140f'; x.beginPath(); x.ellipse(0, 104, 112, 10, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = rgba(col, 0.35 * k + 0.08); x.lineWidth = 1.2; x.beginPath(); x.ellipse(0, 104, 112, 10, 0, Math.PI * 1.02, Math.PI * 1.98); x.stroke(); }
    // 金床の体：鉄。上ほど明るく（刀身の照り）、腰で暗く、足は炉の照り返しで左が照る
    body(); { const g = x.createLinearGradient(0, -6, 0, 102); g.addColorStop(0, cmix('#3a3040', col, 0.35 * k)); g.addColorStop(0.2, '#221c26'); g.addColorStop(0.32, '#0e0b12'); g.addColorStop(0.7, '#0a080d'); g.addColorStop(1, cmix('#120c10', fire, 0.18)); x.fillStyle = g; x.fill(); }
    x.save(); body(); x.clip();
    { const g = x.createLinearGradient(-176, 0, 112, 0); g.addColorStop(0, rgba(fire, 0.22 * k + 0.06)); g.addColorStop(0.4, rgba(fire, 0)); x.fillStyle = g; x.fillRect(-180, 40, 300, 70); }   // 足の左：炉の照り返し
    { x.fillStyle = 'rgba(255,255,255,.035)'; x.fillRect(-180, 0, 300, 20); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-180, 20, 300, 3); }   // 面の厚み（前の面）とその下の影
    x.fillStyle = '#050407'; x.fillRect(80, -6, 10, 5);   // 面の穴（角穴）
    x.restore();
    // 照る縁：面の上（刀身の熱）・角の背・踵の角
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    x.strokeStyle = rgba(col, 0.95 * k + 0.1); x.lineWidth = 1.6; x.beginPath(); x.moveTo(-64, -5.5); x.lineTo(108, -5.5); x.stroke();
    x.strokeStyle = rgba(col, 0.55 * k + 0.08); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-64, -5.5); x.quadraticCurveTo(-122, -7.5, -174, 2); x.stroke();
    x.strokeStyle = rgba(col, 0.3 * k + 0.05); x.beginPath(); x.moveTo(112, 0); x.lineTo(112, 20); x.stroke();
    x.strokeStyle = rgba(fire, 0.35 * k + 0.08); x.beginPath(); x.moveTo(-88, 93); x.quadraticCurveTo(-58, 86, -54, 70); x.stroke();
    x.restore(); x.restore(); }
  // 鎚（docs/133）：樫の柄（握りに巻いた紐・頭に打ち込んだ楔）と、両端が少し細る鋼の頭。打つ面（下の端）と、刀身の側の面が熱で照る。sil＝白黒のコマ用の形だけ
  function hammer3(x, px, py, R0, ang, a, lit, col, sil) { x.save(); x.globalAlpha *= a; x.translate(px, py); x.rotate(ang);
    const head = () => { x.beginPath(); x.moveTo(-15, -44); x.lineTo(13, -44); x.lineTo(17, -36); x.lineTo(17, 30); x.lineTo(14, 38); x.lineTo(-16, 38); x.lineTo(-19, 30); x.lineTo(-19, -36); x.closePath(); };
    if (sil) { x.fillStyle = sil; x.fillRect(0, -3.6, R0 - 14, 7.2); x.translate(R0, 0); head(); x.fill(); x.restore(); return; }
    { const g = x.createLinearGradient(0, -3.6, 0, 3.6); g.addColorStop(0, '#5a3c26'); g.addColorStop(0.45, '#2e1d12'); g.addColorStop(1, '#120a06'); x.fillStyle = g; x.fillRect(0, -3.6, R0 - 14, 7.2); }   // 柄（樫）
    x.fillStyle = '#0d0907'; for (let i = 0; i < 9; i++) x.fillRect(16 + i * 7, -4, 3.2, 8);   // 握りの紐
    x.translate(R0, 0);
    head(); { const g = x.createLinearGradient(-19, 0, 17, 0); g.addColorStop(0, '#0a090c'); g.addColorStop(0.5, '#1d1a22'); g.addColorStop(0.85, '#34303c'); g.addColorStop(1, '#4a4452'); x.fillStyle = g; x.fill(); }
    x.save(); head(); x.clip(); { const g = x.createLinearGradient(0, -44, 0, -20); g.addColorStop(0, rgba(col, 0.75 * lit + 0.12)); g.addColorStop(1, rgba(col, 0)); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(-20, -44, 40, 26); } x.restore();   // 打つ面の照り
    x.fillStyle = '#3a2a1e'; x.fillRect(-3, -6, 6, 12);   // 楔（柄の頭）
    x.strokeStyle = rgba(col, 0.25 + 0.6 * lit); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-15, -44); x.lineTo(13, -44); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.moveTo(17, -36); x.lineTo(17, 30); x.stroke();
    x.restore(); }
  // 開封の最後のコマ（docs/133 統括 2026-12-10）：どの段も、刀を画の幅いっぱいに抜き身で出し、段の色の光をまとわせる。名は刀の下に大きく（meiDraw と結果の DOM が同じ所）。
  //   低い段は光と粒を控えめに（短く・控えめ。ただし刀と名は小さくしない）。宝刀より上は後ろに光の筋、国宝刀は紅と白金の 2 つの光、神器刀は紅と水色の 2 枚
  // 刀の高さ（画の高さの割合）・名の大きさ・刀からの下がり。css/forge.css の .res.enr と同じ値。低い画面（高さ 740 未満＝iPhone SE など）は上へ詰める
  const SHORT = (h) => h < 740, REV_Y = (h) => (SHORT(h) ? 0.33 : 0.4), MEI_FS = (h) => (SHORT(h) ? 44 : 50), MEI_DY = (h) => (SHORT(h) ? 64 : 74);
  const revLen = (s, w) => (w * 0.94) / (W().sugata(s).len + 0.335);
  function reveal2(st, t, s, tier, k, dt, gridK) {
    const { x, w, h } = st, S = W(), E = ENC[tier], cy = h * REV_Y(h), len = revLen(s, w), bl = len * S.sugata(s).len, hx = (w - (bl + len * 0.335)) / 2 + bl, u = easeO(dt / 0.6);
    x.save(); x.globalAlpha = clamp(k, 0, 1); x.fillStyle = '#06040a'; x.fillRect(-20, -20, w + 40, h + 40);
    x.globalCompositeOperation = 'lighter';
    const br = [0.45, 0.6, 0.75, 0.9, 1][tier], breathe = 0.92 + 0.08 * Math.sin(dt * 1.7);
    if (tier === 4) { glowAt(x, '#ff3d6a', w / 2 - 16, cy, w * 0.95, 0.28 * breathe); glowAt(x, '#3fe0ff', w / 2 + 16, cy, w * 0.95, 0.32 * breathe); }
    else if (tier === 3) { glowAt(x, E.c, w * 0.42, cy, w * 0.95, 0.3 * breathe); glowAt(x, E.c2, w * 0.6, cy - 10, w * 0.7, 0.22 * breathe); }
    else glowAt(x, E.c, w / 2, cy, w * (0.6 + 0.15 * tier), (0.16 + 0.07 * tier) * breathe);
    // 光の筋（宝刀より上）：刀の中ほどから放射。ゆっくり回る
    if (tier >= 2) { x.save(); x.translate(w / 2, cy); x.rotate(dt * 0.05); const nR = 10 + 4 * tier; for (let j = 0; j < nR; j++) { const a = j / nR * Math.PI * 2 + hrand(j, 81) * 0.2, wd = 0.03 + 0.05 * hrand(j, 82), L = h * (0.5 + 0.4 * hrand(j, 83));
        const g = x.createLinearGradient(0, 0, Math.cos(a) * L, Math.sin(a) * L); g.addColorStop(0, rgba(j % 2 && tier >= 3 ? E.c2 : E.c, 0.05 + 0.025 * tier)); g.addColorStop(1, rgba(E.c, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - wd) * L, Math.sin(a - wd) * L); x.lineTo(Math.cos(a + wd) * L, Math.sin(a + wd) * L); x.closePath(); x.fill(); } x.restore(); }
    // 舞い上がる粒（段の色）
    const nM = [10, 16, 26, 38, 52][tier]; for (let j = 0; j < nM; j++) { const life = 2.5 + 2 * hrand(j, 91), ph = ((dt + hrand(j, 92) * life) % life) / life, px = w * (0.05 + 0.9 * hrand(j, 93)) + 14 * Math.sin(ph * 6 + j), py = cy + h * 0.22 - h * 0.5 * ph, a = Math.sin(Math.PI * ph) * (0.4 + 0.6 * hrand(j, 94)) * br, r = 1 + 1.8 * hrand(j, 95);
      x.fillStyle = rgba(tier === 4 && j % 3 === 0 ? '#ff3d6a' : E.c, a); x.fillRect(px, py, r, r); }
    // 刀身の周りの光（刀の線に沿って並べる）
    for (let j = 0; j <= 10; j++) { const q = j / 10, px = hx - bl * q, py = cy - len * 0.035 * Math.sin(Math.PI * q) + len * 0.02; glowAt(x, E.c, px, py, len * 0.12, (0.1 + 0.06 * tier) * u); }
    x.globalCompositeOperation = 'source-over';
    // 刀：左から滑り込み、止まる（入りの 0.6 秒）。抜き身。光が切先から鎺へ時々走る
    const gl = dt > 0.9 ? ((dt - 0.9) % 3.2) / 0.9 : 0; x.save(); x.translate(-w * 0.08 * (1 - u), 0); S.drawSword(x, s, hx, cy, len, { glow: 0.25 + 0.15 * tier, glint: gl }); x.restore();
    // 床の映り（薄い）
    x.save(); x.globalAlpha = clamp(k, 0, 1) * 0.16 * br; x.translate(0, cy * 2 + len * 0.22); x.scale(1, -1); x.translate(-w * 0.08 * (1 - u), 0); S.drawSword(x, s, hx, cy, len, { glow: 0 }); x.restore();
    if (gridK > 0) { x.globalAlpha = gridK; x.fillStyle = '#0b0812'; x.fillRect(-20, -20, w + 40, h + 40); }
    x.restore(); }
  function draw2(st, t) {
    const { x, w, h, pl } = st, S = W(), best = pl.best, bs = S.get(pl.res[pl.bi].id), E = ENC[best], sk = pl.strikes, nS = sk.length;
    let cur = -1; for (let i = 0; i < nS; i++) if (t >= sk[i].t) cur = i;
    const shown = cur >= 0 ? sk[cur].shown : 0, last = sk[nS - 1], tl = last.t, hold0 = tl - HOLD[best] - (pl.ten ? 0.25 : 0);   // 溜めの始まり
    const inHold = best >= 2 && t > hold0 + 0.12 && t < tl, holdK = inHold ? sm(hold0 + 0.12, tl - 0.05, t) : 0;
    const HS = 2 / 60, dL = t - tl;   // 当たって 2 コマ止める
    // 寄りと揺れ（最後の一打が一番強い）
    let sx = 0, sy = 0, zm = 1 + 0.035 * holdK;
    if (cur >= 0) { const s = sk[cur], d = t - s.t - (s.last ? HS : 0); if (d >= 0) { const A0 = s.last ? 5 + 4 * best : s.quick ? 2 : 2.5 + shown; sx = A0 * Math.exp(-d * 15) * Math.sin(d * 92); sy = A0 * 0.7 * Math.exp(-d * 15) * Math.cos(d * 77); } if (s.last && t - s.t >= 0) zm += (0.05 + 0.015 * best) * Math.exp(-(t - s.t) * 7); }
    if (t > pl.tq && t < pl.tq + 0.4) sx += 3 * Math.exp(-(t - pl.tq) * 10) * Math.sin((t - pl.tq) * 70);
    const ax = w * 0.5, ay = h * 0.6, len = w * 0.7, bx = ax + len * 0.5, by = ay - 6, ix = ax + len * 0.06, iy = by - 2, floor = h * 0.86;
    x.save(); x.clearRect(0, 0, w, h); x.fillStyle = '#05030a'; x.fillRect(0, 0, w, h);
    x.translate(ix, iy); x.scale(zm, zm); x.translate(-ix + sx, -iy + sy);
    const inForge = t < pl.tr + 0.4;
    if (inForge) { const fadeF = 1 - sm(pl.tr - 0.15, pl.tr + 0.35, t); x.save(); x.globalAlpha = fadeF;
      // 予兆：炉の光の色は、今見えている段へ寄る（溜めの間に最高の段へ）
      const omenT = cur < 0 ? 0 : shown, fcol = cmix(ENC[0].fire, ENC[omenT].fire, cur < 0 ? 0 : 0.9), fk = (0.6 + 0.4 * sm(0, 0.5, t)) * (1 - 0.55 * holdK * (best >= 3 ? 1 : 0.4)), flick = 0.86 + 0.08 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1);
      { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#05030a'); g.addColorStop(0.55, cmix('#0a0610', fcol, 0.06)); g.addColorStop(1, cmix('#0c0608', fcol, 0.14)); x.fillStyle = g; x.fillRect(-40, -40, w + 80, h + 80); }
      x.globalCompositeOperation = 'lighter';
      glowAt(x, fcol, ax, h * 1.05, h * 0.75, 0.55 * fk * flick);   // 床からの炉の照り
      glowAt(x, fcol, w * 0.08, h * 0.42, w * 0.5, 0.35 * fk * flick);   // 左奥の火床
      // 舞い上がる火の粉（段の色が混じる。段が高いほど多い）
      const nE = 40 + 26 * omenT; for (let i = 0; i < nE; i++) { const life = 2.4 + 2 * hrand(i, 11), ph = ((t * (1 + 0.6 * holdK) + hrand(i, 12) * life) % life) / life, ex = w * (0.05 + 0.9 * hrand(i, 13)) + 26 * Math.sin(ph * 5 + i), ey = h * (1.04 - 0.9 * ph), a = Math.sin(Math.PI * ph) * (0.35 + 0.65 * hrand(i, 14)) * fk;
        const col = hrand(i, 15) < 0.35 + 0.15 * omenT ? ENC[omenT].c : fcol, r = 1.2 + 1.6 * hrand(i, 16); x.fillStyle = rgba(col, a); x.fillRect(ex, ey, r, r); }
      // 宝刀より上：上から細い光が差す（溜めで強まる）
      if (best >= 2 && cur >= 0) { const a = (0.12 + 0.5 * holdK) * (shown >= 2 ? 1 : 0.3); x.save(); const g = x.createLinearGradient(ix - 40, 0, ix + 40, 0); g.addColorStop(0, rgba(E.c, 0)); g.addColorStop(0.5, rgba(E.c, 0.35 * a)); g.addColorStop(1, rgba(E.c, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(ix - 18, -40); x.lineTo(ix + 18, -40); x.lineTo(ix + 70, iy); x.lineTo(ix - 70, iy); x.closePath(); x.fill(); x.restore(); }
      x.globalCompositeOperation = 'source-over';
      // 国宝刀：床に紅の罅が走る・心拍で暗がりが脈打つ／神器刀：色が抜け、時が止まる
      if (best === 3 && (inHold || (dL >= 0 && dL < 1.2))) { const k = inHold ? holdK : 1 - sm(0, 1.2, dL); x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(E.c, 0.85 * k); x.lineWidth = 1.6;
        for (let j = 0; j < 10; j++) { const dir = j % 2 ? 1 : -1; let px = ax + dir * w * (0.12 + 0.1 * hrand(j, 72)), py = h * (0.8 + 0.04 * hrand(j, 71)); x.beginPath(); x.moveTo(px, py); const reach = sm(0, 0.7, k) * 7; for (let q = 0; q < reach; q++) { px += dir * (14 + 22 * hrand(j * 9 + q, 73)); py += (hrand(j * 9 + q, 75) - 0.35) * 9 + q * 1.5; x.lineTo(px, py); } x.stroke(); }
        x.restore(); }
      if (best === 4 && inHold) { x.save(); x.globalCompositeOperation = 'color'; x.fillStyle = rgba('#6a88b8', 0.5 * holdK); x.fillRect(-40, -40, w + 80, h + 80); x.restore(); }
      // 金床と刀身
      const heat = t < pl.tq ? 1 : 1 - sm(pl.tq, pl.tq + 0.9, t), hc = t < pl.tq ? cmix('#ffd9a0', ENC[shown].c, 0.25 + 0.25 * (shown >= 2)) : coolCol(sm(pl.tq, pl.tq + 0.9, t));
      anvil3(x, w, h, ax, ay, t < pl.tq ? '#ffb070' : hc, heat * 0.9 + 0.1, fcol);
      { x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, hc, ax, by, len * 0.55, 0.5 * heat * flick); x.restore(); }
      S.drawSword(x, bs, bx, by, len, { bare: true, heat: heat * (0.88 + 0.12 * flick), heatCol: hc, glow: 0 });
      // 冷めた後：光が鎺から切先へ走る（段の色）。通った所に薄い光が残る
      if (t >= pl.tk - 0.05) { const u = easeO((t - pl.tk) / 0.55), tipX = bx - len, px = lerp(bx, tipX, u), sori = len * 0.035, py = by - sori * Math.sin(Math.PI * Math.min(1, (bx - px) / len)) + 2;
        x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(px, 0, bx, 0); g.addColorStop(0, rgba(E.c, 0.9 * (1 - sm(0.85, 1, u) * 0.6))); g.addColorStop(1, rgba(E.c, 0.0)); x.fillStyle = g; x.fillRect(px, py - 7, bx - px, 12);
        if (u < 1) { glowAt(x, E.c, px, py, 46 + 16 * best, 0.95); glowAt(x, '#ffffff', px, py, 16, 1); x.strokeStyle = rgba('#ffffff', 0.8); x.lineWidth = 1; x.beginPath(); x.moveTo(px - 40, py); x.lineTo(px + 40, py); x.moveTo(px, py - 24); x.lineTo(px, py + 24); x.stroke(); }
        else glowAt(x, E.c, tipX + 6, py - 2, 30 + 10 * best, 0.6 * Math.exp(-(t - pl.tk - 0.55) * 4));
        x.restore(); }
      // 鎚：溜めの間は高く構えて止まる。最後の一打は速く、残像
      if (t < pl.tq - 0.2) { const px = w * 1.12, py = iy - 46, R0 = px - ix, aHit = Math.PI; let ang = aHit + 0.85, ah = 1;
        const nx = sk.find((s) => s.t > t), pv = cur >= 0 ? sk[cur].t : 0.1;
        if (nx) { const span = nx.t - pv, u = (t - pv) / span, down = nx.last ? 0.09 : nx.quick ? 0.06 : 0.1, upT = Math.min(0.22, span - down);
          if (t < nx.t - down) ang = aHit + 0.85 * sm(0, upT, t - pv) + (nx.last && inHold ? 0.12 * holdK : 0); else { const v = (t - (nx.t - down)) / down; ang = lerp(aHit + 0.85 + (nx.last && best >= 2 ? 0.12 : 0), aHit, v * v);
            for (let q = 4; q >= 1; q--) { const v2 = Math.max(0, v - q * 0.14); hammer3(x, px, py, R0, lerp(aHit + 0.85, aHit, v2 * v2), 0.12, 0.3, hc); } } }
        else { const d = t - pv; ang = aHit + 0.3 * sm(HS, 0.25, d); ah = 1 - sm(0.2, 0.45, d); }
        if (ah > 0) hammer3(x, px, py, R0, ang, ah, cur >= 0 && t - sk[cur].t < 0.3 ? Math.exp(-(t - sk[cur].t) * 6) : 0.2, hc); }
      // 火花と閃き
      x.save(); x.globalCompositeOperation = 'lighter';
      const freeze = best === 4 && inHold ? hold0 + 0.12 : null;
      for (let i = 0; i <= cur; i++) { const s = sk[i], c = ENC[s.shown].c; let d = t - s.t - (s.last ? HS : 0); if (d < 0) { d = 0; } if (d > 1.6) continue;
        sparks2(x, s, i, freeze != null && !s.last ? Math.min(d, freeze - s.t) : d, ix, iy, floor, c, s.quick ? 0.8 : 1, null);
        const fk = Math.exp(-d * (s.last ? 5 : 11)) * (s.last ? 0.55 + 0.11 * best : s.quick ? 0.45 : 0.5); glowAt(x, c, ix, iy, w * (s.last ? 0.4 + 0.14 * best : 0.34), fk); glowAt(x, '#ffffff', ix, iy, w * 0.12, fk);
        if (!s.quick) { const rr = (s.last ? 30 : 18) + d * w * (s.last ? 1.6 : 0.9), ra = Math.max(0, 1 - d / (s.last ? 0.7 : 0.45)); x.strokeStyle = rgba(c, ra * 0.9); x.lineWidth = s.last ? 3 : 1.6; x.beginPath(); x.ellipse(ix, iy + 6, rr, rr * 0.22, 0, 0, Math.PI * 2); x.stroke(); } }
      // 昇格（稀）：最後の一打で色が一段上がる＝外へ広がる二重の環
      if (pl.promo && dL >= 0 && dL < 0.8) { const c = E.c; x.strokeStyle = rgba(c, 1 - dL / 0.8); x.lineWidth = 2.5; x.beginPath(); x.arc(ix, iy, 24 + dL * w * 1.3, 0, Math.PI * 2); x.stroke(); }
      // 神器刀：最後の一打で、世界が紅と水色の 2 枚にずれて、刃で揃う（docs/96 §2.3 の版ずれを、ここでは大きく）
      if (best === 4 && dL >= HS && dL < 0.5) { const k = Math.pow(1 - (dL - HS) / 0.47, 2), off = 14 * k; glowAt(x, '#ff3d6a', ix - off, iy, w * 0.9, 0.55 * k); glowAt(x, '#3fe0ff', ix + off, iy, w * 0.9, 0.55 * k);
        x.strokeStyle = rgba('#ff3d6a', 0.8 * k); x.lineWidth = 2; x.beginPath(); x.moveTo(bx - len - off, by + 3); x.lineTo(bx - off, by + 3); x.stroke(); x.strokeStyle = rgba('#3fe0ff', 0.8 * k); x.beginPath(); x.moveTo(bx - len + off, by - 3); x.lineTo(bx + off, by - 3); x.stroke(); }
      x.restore();
      // 溜めの集中線（宝刀より上）
      if (inHold && best >= 2) speedLines(x, w, h, ix, iy, rgba(E.c, 1), 0.08 + 0.22 * holdK, 300 + Math.floor(t * 20), 28 + 10 * best, 0.38 - 0.08 * holdK);
      // 焼き入れ：湯気（白い塊が昇って広がる）
      if (t >= pl.tq) { const d = t - pl.tq; x.save(); for (let j = 0; j < 34; j++) { const life = 1.0 + 0.9 * hrand(j, 51); if (d > life) continue; const u = d / life, px = bx - len * hrand(j, 52) + 26 * Math.sin(u * 4 + j), py = by - 90 * u * (0.6 + hrand(j, 53)) - 8, r = 16 + 70 * u * (0.6 + hrand(j, 54));
          const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(236,232,244,${(0.32 * (1 - u) * (1 - u)).toFixed(3)})`); g.addColorStop(1, 'rgba(236,232,244,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
        x.globalCompositeOperation = 'lighter'; glowAt(x, '#fff3e0', ax, by, len * 0.7, 0.5 * Math.exp(-d * 6)); x.restore(); }
      x.restore(); }
    x.restore();
    // 最後の一打の 2 コマ（画面に直に：寄りや揺れの外）。1 コマ目＝白地に黒い集中線、2 コマ目＝黒地に段の色の線
    if (best >= 2 && dL >= 0 && dL < 0.1 && t < pl.tq) { const f = dL < 0.05 ? 0 : 1; x.save(); x.fillStyle = f === 0 ? '#fff8ee' : '#05030a'; x.fillRect(0, 0, w, h);
      if (f === 0) { x.fillStyle = '#05030a'; x.beginPath(); x.moveTo(bx, by - 3); x.quadraticCurveTo(bx - len * 0.5, by - len * 0.05, bx - len, by - len * 0.035); x.lineTo(bx - len + 4, by + 3); x.quadraticCurveTo(bx - len * 0.5, by + 2 - len * 0.03, bx, by + 6); x.closePath(); x.fill(); anvil3(x, w, h, ax, ay, '#fff', 0, '#fff', '#05030a'); hammer3(x, w * 1.12, iy - 46, w * 1.12 - ix, Math.PI, 1, 0, '#fff', '#05030a'); }
      speedLines(x, w, h, ix, iy, f === 0 ? '#05030a' : E.c, f === 0 ? 0.9 : 0.85, 900 + f, 70, 0.1);
      if (f === 1) { anvil3(x, w, h, ax, ay, '#fff', 0, '#fff', E.c); hammer3(x, w * 1.12, iy - 46, w * 1.12 - ix, Math.PI, 1, 0, '#fff', E.c); x.fillStyle = '#fff8ee'; x.fillRect(bx - len, by - 4, len, 5); }   // 2 コマ目：黒地に段の色の形（反転）
      x.restore(); }
    // 開封
    const tr = pl.tr; if (t >= tr - 0.1 && !(pl.jingi && t < pl.tjEnd)) { x.save(); reveal2(st, t, bs, best, sm(tr - 0.1, tr + 0.45, t), t - (pl.jingi ? pl.tjEnd : tr), pl.ten ? 0.9 * sm(pl.tGrid - 0.1, pl.tGrid + 0.25, t) : 0); x.restore(); }
    if (pl.jingi && t >= pl.tj - 0.1 && t < pl.tjEnd + 0.6) ichimai(st, t - pl.tj, bs, sm(pl.tj - 0.1, pl.tj + 0.4, t) * (1 - sm(pl.tjEnd, pl.tjEnd + 0.6, t)));
    pl.tBest.forEach((tb) => { const dt = t - tb; if (dt > 0 && dt < 0.8) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rgba(E.c, 0.2 * Math.exp(-dt * 5)); x.fillRect(0, 0, w, h); x.restore(); } });
    // 銘：結果の名と同じ所・同じ大きさで、光の帯が一字ずつ撫でて浮かぶ。結果の文字が出たら譲る
    if (!pl.ten && t >= pl.tm) meiDraw(st, t, bs, best);
    if (t < 0.15) { x.fillStyle = `rgba(5,3,10,${(1 - t / 0.15).toFixed(3)})`; x.fillRect(0, 0, w, h); }
  }
  function meiDraw(st, t, s, best) {
    const { x, w, h, pl } = st, E = ENC[best], d = t - pl.tm, resAt = (pl.jingi ? pl.tjEnd : pl.tr) + 0.7, out = 1 - sm(resAt + 0.15, resAt + 0.6, t); if (out <= 0) return;
    if (pl.jingi && t > pl.tj - 0.1 && t < pl.tjEnd + 0.4) return;   // 神器刀の一枚絵の間は出さない（その後に浮かぶ）
    const d2 = pl.jingi && t >= pl.tjEnd ? t - pl.tjEnd + 0.4 : d, chars = [...s.name], fs = MEI_FS(h), sp = fs * 0.12, font = `500 ${fs}px ${getComputedStyle(document.documentElement).getPropertyValue('--f-min') || 'serif'}`;
    x.save(); x.font = font; x.textBaseline = 'top'; const cw = chars.map((c) => x.measureText(c).width), tot = cw.reduce((a, b) => a + b + sp, 0); let px = (w - tot) / 2; const py = h * REV_Y(h) + MEI_DY(h);
    chars.forEach((ch, i) => { const u = clamp((d2 - 0.08 * i) / 0.5, 0, 1); if (u > 0) { const a = easeO(u) * out, rise = (1 - easeO(u)) * 10; x.globalAlpha = a; x.fillStyle = '#fff8ee'; x.fillText(ch, px, py + rise);
        x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, E.c, px + cw[i] / 2, py + fs / 2 + rise, fs * (1.1 + 0.25 * best), (u < 1 ? (1 - u) * 0.9 : 0.1 + 0.04 * best + 0.04 * Math.sin(t * 3 + i)) * out); x.restore(); }
      px += cw[i] + sp; });
    x.restore(); }
  // ───────── 描く（t から全部決まる） ─────────
  function draw(st, t) { if (st.pl.sure) { drawSure(st, t); return; } if (st.pl.en) { draw2(st, t); return; }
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
    pl.tBest.forEach((tb) => { const dt = t - tb; if (dt > 0 && dt < 0.8) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rgba(tint(bs), 0.22 * Math.exp(-dt * 5)); x.fillRect(-20, -20, w + 40, h + 40); x.restore(); } });
    // 入り（黒から）
    if (t < 0.12 && !pl.reveal) { x.fillStyle = `rgba(7,5,14,${(0.5 * (1 - t / 0.12)).toFixed(3)})`; x.fillRect(-20, -20, w + 40, h + 40); }
    x.restore();
  }
  // 開封の画：火の色はここで終わり、鞘の色の光に替わる。段ごとに舞台が違う（stage）。十振りでは、並びの地（不透明）へ沈める
  const revCy = (tier, h) => h * [0.34, 0.34, 0.29, 0.37, 0.36][tier];
  function revealScene(st, t, s, tier, k, dt, gridK) {
    const { x, w, h } = st; x.save(); x.globalAlpha = k; x.fillStyle = tier >= 3 ? DARK : '#0c0914'; x.fillRect(-20, -20, w + 40, h + 40);
    const d0 = 1.0 + 0.12 * tier, gl = dt > d0 ? ((dt - d0) % 3.6) / 0.9 : 0;
    stage(x, s, w, h, { cy: revCy(tier, h), k: sm(0, [0.8, 1.0, 1.2, 1.3, 1.5][tier], dt), t: dt, glint: gl, flat: true });
    if (gridK > 0) { x.globalAlpha = gridK; x.fillStyle = '#0b0812'; x.fillRect(-20, -20, w + 40, h + 40); }
    x.restore();
  }
  // 確定の一振り（docs/123 案 B「一打」）：闇に金の一本の線（打ってきた分）→ 一打で、線が白く焼けた刀身になる → 冷めて、漆の床の上へ。鎚は一度だけ
  function drawSure(st, t) { if (K1) { drawSureK1(st, t); return; } const { x, w, h, pl } = st, S = W(), s = S.get(pl.res[0].id), tier = pl.best, ts = pl.strikes[0].t, col = S.TIERS[tier].heat, dtS = t - ts;
    let sx = 0, sy = 0; if (dtS >= 0) { sx = 9 * Math.exp(-dtS * 14) * Math.sin(dtS * 95); sy = 6 * Math.exp(-dtS * 14) * Math.cos(dtS * 80); }
    x.save(); x.clearRect(0, 0, w, h); x.fillStyle = DARK; x.fillRect(0, 0, w, h); x.translate(sx, sy);
    const len = w * 0.78, bx = w * 0.5 + len * 0.5, by = h * 0.44, sori = len * 0.035, lineY = (u) => by - sori * Math.sin(Math.PI * Math.min(1, u * 0.92)) - sori * 0.6 * u;
    if (t < pl.tr + 0.5) { x.save(); x.globalAlpha = 1 - sm(pl.tr - 0.1, pl.tr + 0.4, t);
      if (dtS < 0) { const g = sm(0.15, 1.0, t), up = sm(ts - 0.4, ts, t), n = Math.round(48 * g);
        { x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; for (const [lw, al] of [[30, 0.05], [16, 0.09], [8, 0.16]]) { x.strokeStyle = rgba('#ffc878', al * (0.7 + 0.6 * up)); x.lineWidth = lw; x.beginPath(); for (let i = 0; i <= n; i++) { const u = i / 48, xx = bx - (1 - u) * len; i ? x.lineTo(xx, lineY(1 - u)) : x.moveTo(xx, lineY(1 - u)); } x.stroke(); } x.restore(); }   // 線の光（80 振りの重み）
        x.strokeStyle = rgba('#ffe2b0', 0.92 + 0.08 * up); x.lineWidth = 3.2 + 1.8 * up; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= n; i++) { const u = i / 48, xx = bx - (1 - u) * len; i ? x.lineTo(xx, lineY(1 - u)) : x.moveTo(xx, lineY(1 - u)); } x.stroke();
        if (up > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(col, 0.25 * up); x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= 48; i++) { const u = i / 48; i ? x.lineTo(bx - u * len, lineY(u)) : x.moveTo(bx - u * len, lineY(u)); } x.stroke(); x.restore(); } }
      else { S.drawSword(x, s, bx, by, len, { bare: true, heat: 1 - sm(0.3, 0.9, dtS), heatCol: cmix(col, '#ffffff', 0.55), glow: 0 });
        x.save(); x.globalCompositeOperation = 'lighter'; const ix = bx - len * 0.5, iy = by;
        for (let j = 0; j < 120; j++) { const life = 0.4 + 0.7 * hrand(j, 9); if (dtS > life) continue; const a = -Math.PI * (0.02 + 0.96 * hrand(j, 3)), sp = 300 + 700 * hrand(j, 5), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp, px = ix + (hrand(j, 7) - 0.5) * len * 0.5 + vx * dtS, py = iy + vy * dtS + 550 * dtS * dtS, kk = 1 - dtS / life;
          x.strokeStyle = rgba(cmix(col, '#ffffff', 0.3), kk); x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - vx * 0.024, py - (vy + 1100 * dtS) * 0.024); x.stroke(); }
        const fk = Math.exp(-dtS * 6); if (fk > 0.01) { const g2 = x.createRadialGradient(ix, iy, 0, ix, iy, w * 0.95); g2.addColorStop(0, rgba('#ffffff', 0.85 * fk)); g2.addColorStop(0.25, rgba(col, 0.4 * fk)); g2.addColorStop(1, rgba(col, 0)); x.fillStyle = g2; x.fillRect(-20, -20, w + 40, h + 40); }
        x.restore(); }
      x.restore(); }
    if (t >= pl.tr - 0.1) revealScene(st, t, s, tier, sm(pl.tr - 0.1, pl.tr + 0.5, t), t - pl.tr, 0);
    x.restore(); }
  // K1（docs/123 §11.3）：確定の一打を動きで作り直す。線（打ってきた分）は同じ。足した物：
  //   ① 鎚が見える：1.25 秒から右上でゆっくり振りかぶり（溜め）、頂で 0.08 秒止まり、0.1 秒で落ちる（加速。残像 4 枚）
  //   ② 止め：当たった瞬間から 3 コマ（0.05 秒）は火花も冷めも進めない。白い 1 コマと、画の寄り（1.04 倍から戻る）
  //   ③ 線が刀身に変わるのは、当たった所から左右へ 0.28 秒で広がる波（線が鋼になる事が、目で追える）
  //   ④ 冷め：白金 → 黄 → 橙 → 暗い赤 → 鋼（鍛冶の焼けの色の順）。焼けた刀身も平たい板にしない（地と刃文が透ける）
  //   ⑤ 開封へは闇を挟む（前は 2 つの画が重なって、刀が 3 本に見えるコマがあった）
  const COOL = ['#ffe0a0', '#ffc456', '#ff8a2a', '#b8321a', '#3a1210'];
  const coolCol = (u) => { u = clamp(u, 0, 0.999) * (COOL.length - 1); const i = Math.floor(u); return cmix(COOL[i], COOL[i + 1], u - i); };
  function hammerK1(x, px, py, R0, ang, lit, a) { x.save(); x.globalAlpha *= a; x.translate(px, py); x.rotate(ang);
    const hg = x.createLinearGradient(0, -3, 0, 3); hg.addColorStop(0, '#3a281e'); hg.addColorStop(1, '#120b09'); x.fillStyle = hg; x.fillRect(0, -3.2, R0 - 8, 6.4);   // 柄（樫）
    x.translate(R0, 0); const g = x.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#0c0a0e'); g.addColorStop(0.55, '#1c1820'); g.addColorStop(1, '#2a2430'); x.fillStyle = g;
    x.beginPath(); x.moveTo(-15, -40); x.lineTo(13, -40); x.lineTo(15, -36); x.lineTo(15, 34); x.lineTo(13, 38); x.lineTo(-15, 38); x.lineTo(-17, 34); x.lineTo(-17, -36); x.closePath(); x.fill();   // 頭（鋼の塊。打つ面は下）
    x.fillStyle = rgba('#ffd08a', 0.2 + 0.7 * lit); x.fillRect(-15, -40, 28, 2.5);   // 打つ面（柄が左を向いた時に下）：線の明かりを受ける
    x.strokeStyle = rgba('#ffd08a', 0.1 + 0.35 * lit); x.lineWidth = 1; x.beginPath(); x.moveTo(-17, -36); x.lineTo(-17, 34); x.stroke();
    x.restore(); }
  function drawSureK1(st, t) { const { x, w, h, pl } = st, S = W(), s = S.get(pl.res[0].id), tier = pl.best, ts = pl.strikes[0].t, col = S.TIERS[tier].heat, dtS = t - ts, HS = 0.05, dtE = Math.max(0, dtS - HS), tr = pl.tr;
    let sx = 0, sy = 0, zm = 1; if (dtS >= HS) { sx = 9 * Math.exp(-dtE * 14) * Math.sin(dtE * 95); sy = 6 * Math.exp(-dtE * 14) * Math.cos(dtE * 80); } if (dtS >= 0) zm = 1 + 0.04 * Math.exp(-dtS * 9);
    x.save(); x.clearRect(0, 0, w, h); x.fillStyle = DARK; x.fillRect(0, 0, w, h);
    const len = w * 0.78, bx = w * 0.5 + len * 0.5, by = h * 0.44, sori = len * 0.035, lineY = (u) => by - sori * Math.sin(Math.PI * Math.min(1, u * 0.92)) - sori * 0.6 * u, ix = bx - len * 0.5, iy = lineY(0.5);
    x.translate(ix, iy); x.scale(zm, zm); x.translate(-ix + sx, -iy + sy);
    const out = 1 - sm(tr - 0.38, tr - 0.06, t);   // 打つ画は闇へ。開封はその後
    if (out > 0) { x.save(); x.globalAlpha = out;
      const up = sm(1.25, 1.8, t), n = Math.round(48 * sm(0.15, 1.0, t)), wave = dtS < 0 ? -1 : sm(0, 0.28, dtS) * 0.62;   // wave＝刀身になった半幅（刀の長さの割合）
      const lineAt = (u) => [bx - (1 - u) * len, lineY(1 - u)];
      const strokeLine = (keep) => { x.beginPath(); let on = false; for (let i = 0; i <= n; i++) { const u = i / 48, q = lineAt(u), far = Math.abs(q[0] - ix) / len > wave; if (keep(far)) { on ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); on = true; } else on = false; } x.stroke(); };
      if (wave < 0.62) { x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; for (const [lw, al] of [[30, 0.05], [16, 0.09], [8, 0.16]]) { x.strokeStyle = rgba('#ffc878', al * (0.7 + 0.6 * up)); x.lineWidth = lw; strokeLine((far) => far); } x.restore();   // 線の光（打ってきた分の重み）
        x.strokeStyle = rgba('#ffe2b0', 0.92 + 0.08 * up); x.lineWidth = 3.2 + 1.8 * up; x.lineCap = 'round'; strokeLine((far) => far);
        if (up > 0) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(col, 0.25 * up); x.lineWidth = 9; strokeLine((far) => far); x.restore(); } }
      if (dtS >= 0) {   // 刀身：当たった所から左右へ広がる。焼けの色で冷める
        const heat = 0.62 * (1 - sm(0.25, 1.05, dtE)), hc = coolCol(sm(0, 0.95, dtE));
        x.save(); x.beginPath(); x.rect(ix - len * wave, 0, len * 2 * wave, h); x.clip(); S.drawSword(x, s, bx, by, len, { bare: true, heat, heatCol: hc, glow: 0 }); x.restore();
        { x.save(); x.globalCompositeOperation = 'lighter'; const gk = heat * (0.6 + 0.4 * Math.exp(-dtE * 3)), rr = len * (0.12 + wave), gg = x.createRadialGradient(0, 0, 0, 0, 0, rr); gg.addColorStop(0, rgba(hc, 0.4 * gk)); gg.addColorStop(1, rgba(hc, 0)); x.fillStyle = gg; x.translate(ix, iy); x.scale(1, 0.3); x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore(); }   // 刀身の照り（刀身になった幅に合わせる）
        if (wave < 0.62) for (const sgn of [-1, 1]) { const ex = ix + sgn * len * wave, eu = clamp(1 - (bx - ex) / len, 0, 1), ey = lineY(1 - eu); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(ex, ey + 5, 0, ex, ey + 5, 34); g.addColorStop(0, rgba('#ffffff', 0.95)); g.addColorStop(0.35, rgba('#ffe2b0', 0.5)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(ex - 34, ey - 29, 68, 68); x.restore(); }   // 波の先（線が鋼に変わる所）
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let j = 0; j < 120; j++) { const life = 0.4 + 0.7 * hrand(j, 9); if (dtE > life) continue; const a = -Math.PI * (0.02 + 0.96 * hrand(j, 3)), sp = 300 + 700 * hrand(j, 5), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp, px = ix + (hrand(j, 7) - 0.5) * len * 0.3 + vx * dtE, py = iy + vy * dtE + 550 * dtE * dtE, kk = 1 - dtE / life, ln = dtS < HS ? 0.008 : 0.024;
          x.strokeStyle = rgba(cmix(col, '#ffffff', 0.3), kk); x.lineWidth = 1.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - vx * ln, py - (vy + 1100 * dtE) * ln); x.stroke(); }
        const fk = dtS < HS ? 1 : Math.exp(-dtE * 9); if (fk > 0.01) { const r0 = 74 * (dtS < HS ? 1 : 1 + 0.4 * dtE), g2 = x.createRadialGradient(ix, iy, 0, ix, iy, r0); g2.addColorStop(0, rgba('#ffffff', 0.95 * fk)); g2.addColorStop(0.3, rgba('#fff0d0', 0.55 * fk)); g2.addColorStop(1, rgba(col, 0)); x.fillStyle = g2; x.beginPath(); x.arc(ix, iy, r0, 0, 7); x.fill(); }   // K1b：白は当たった所の円の光だけ（画面全体を灰に明るめない）
        x.restore(); }
      // 鎚：右上の支点。振りかぶり（ゆっくり）→ 頂で止まる → 落ちる（加速）→ 跳ね返って消える
      const px = w * 1.1, py = iy - 42, R0 = px - ix, aHit = Math.PI, hA = sm(1.1, 1.35, t) * (1 - sm(ts + 0.3, ts + 0.6, t));
      if (hA > 0) { const t1 = 1.72, t2 = ts - 0.1; let ang;
        if (t < t1) ang = aHit + 0.3 + 0.5 * sm(1.2, t1, t); else if (t < t2) ang = aHit + 0.8; else if (t < ts) ang = lerp(aHit + 0.8, aHit, Math.pow((t - t2) / (ts - t2), 2.2)); else ang = aHit + 0.26 * sm(HS, 0.3, dtS) - 0.06 * sm(0.3, 0.6, dtS);   // 角が大きいほど頭が上がる
        const lit = dtS >= 0 ? Math.exp(-dtE * 4) : 0.25 + 0.4 * up;
        if (t >= t2 && t < ts) for (let k = 4; k >= 1; k--) { const tk = t - k * 0.012; if (tk < t2) continue; hammerK1(x, px, py, R0, lerp(aHit + 0.8, aHit, Math.pow((tk - t2) / (ts - t2), 2.2)), lit, hA * 0.12); }   // 残像
        hammerK1(x, px, py, R0, ang, lit, hA); }
      x.restore(); }
    x.restore();
    if (t >= tr - 0.06) { x.save(); revealScene(st, t, s, tier, sm(tr - 0.06, tr + 0.45, t), t - tr, 0); x.restore(); } }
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
    bar.appendChild(press($('button', 'go', `<span>${n === 10 ? (UI4 ? 'もう 10 回' : 'もう十振り打つ') : (UI4 ? 'もう 1 回' : 'もう一振り打つ')}</span>${price(cost)}`), () => { const after = st.o.after; st.end(true); buy(n, after); }, { h: 'heavy' })); };
  // 十振りの結果（docs/133 統括 2026-12-10）：段の色の札を格子に並べ、1 枚ずつ返す。最高の段の札は上に大きく。初めて手に入れた刀には「初」の印（UI の柱：強さは形と色で）
  // 札の刀の絵（docs/127 P1）：十振りの札 10 枚を、並べるコマ（tGrid）でまとめて描くと CPU×4 で 145ms の止まりになった。
  //   並べる前の演出の間に 1 コマ 1 枚ずつ先に描いておき（preCards）、並べる時はその絵を使う。描き方・大きさは同じ＝同じ絵。間に合わなかった札・大きさが変わった札はその場で描く。?perf=0 で前
  const cardDim = (ui, big) => { const cw = big ? Math.min(520, (ui.clientWidth || 390)) - 56 : Math.round(((ui.clientWidth || 390) - 56 - 16) / 3), sh = SHORT(ui.clientHeight || innerHeight), ch = big ? (sh ? 118 : 150) : (sh ? 96 : 128); return [cw, ch]; };
  const cardDraw = (r, big, cw, ch) => { const S = W(), s = S.get(r.id), E = ENC[s.tier]; return cvs(cw, ch, (x, w, h) => { x.save(); x.globalCompositeOperation = 'lighter'; glowAt(x, E.c, w / 2, h * (big ? 0.42 : 0.5), w * (big ? 0.6 : 0.7), 0.18 + 0.08 * s.tier); x.restore();
        if (big) { const len = (w * 0.9) / (S.sugata(s).len + 0.335), bl = len * S.sugata(s).len; S.drawSword(x, s, (w - (bl + len * 0.335)) / 2 + bl, h * 0.42, len, { glow: 0.3 + 0.15 * s.tier }); }
        else { x.save(); x.translate(w * 0.5, h * 0.5); x.rotate(-Math.PI / 2 + 0.42); const len = h * 0.62, bl = len * S.sugata(s).len; S.drawSword(x, s, (bl - len * 0.335) / 2, 0, len, { glow: 0.2 + 0.12 * s.tier, thick: 1.3 }); x.restore(); } }, 'cv'); };
  const CARD_PRE = !/[?&]perf=0\b/.test(location.search), CARDSTAT = { hit: 0, miss: 0 };   // 確かめ用：先に描けた札・その場で描いた札の数（R.forge.cardStat）
  const cardCv = (st, r, big) => { const [cw, ch] = cardDim(st.ui, big), k = st.pre && st.pre.get(r), c = k && k.big === big && k.cw === cw && k.ch === ch ? k.c : null; if (c) { st.pre.delete(r); CARDSTAT.hit++; return c; } CARDSTAT.miss++; return cardDraw(r, big, cw, ch); };
  const preCards = (st) => { const pl = st.pl; if (!CARD_PRE || !pl.en || !pl.ten || !(pl.tGrid > 0)) return; if (!st.pre) { st.pre = new Map(); st.preQ = pl.res.map((r, i) => i).sort((a, b) => pl.cellAt[a] - pl.cellAt[b]); }   // 返る順に
    const i = st.preQ.shift(); if (i === undefined) return; const r = pl.res[i], big = i === pl.bi, [cw, ch] = cardDim(st.ui, big); st.pre.set(r, { c: cardDraw(r, big, cw, ch), big, cw, ch }); };
  function cards(st) { const { ui, pl } = st, S = W(); ui.appendChild($('div', 'gt', UI4 ? '10 回' : '十振り')); const g = $('div', 'grid tc'); let nw = 0, tg = 0, back = 0;
    const face = (r, big) => { const s = S.get(r.id), E = ENC[s.tier], c = $('div', 'cd t' + s.tier + (big ? ' big' : '') + (r.isNew ? ' new' : ' dup')); c.style.setProperty('--tc', E.c); c.style.setProperty('--tc2', E.c2);
      const tag = r.isNew ? '' : r.refund ? `${LB('tama', '玉鋼 ')}＋${r.refund}` : r.up === 'kas' ? `重ね ${r.kasane}` : `${LB('togi', '研ぎ ')}＋${r.togi}`; if (r.isNew) nw++; else if (r.refund) back += r.refund; else tg++;
      const inner = $('div', 'in'), bk = $('div', 'bk'), fr = $('div', 'fr'); inner.appendChild(bk); inner.appendChild(fr); c.appendChild(inner);
      fr.appendChild(cardCv(st, r, big));
      fr.appendChild($('div', 'nm', s.name)); if (big) fr.appendChild($('div', 'tn', S.TIERS[s.tier].name)); if (tag) fr.appendChild($('div', 'tg', tag)); if (r.isNew) fr.appendChild($('i', 'first', '初'));
      return c; };
    const top = face(pl.res[pl.bi], true); g.appendChild(top); const L = $('div', 'nine'); g.appendChild(L);
    st.cells = pl.res.map((r, i) => (i === pl.bi ? top : L.appendChild(face(r, false))));
    const sum = [nw ? `新しい刀 <b>${nw}</b>` : '', tg ? (I4 ? `${IK('togi')}<b>×${tg}</b>` : `研ぎ <b>${tg}</b>`) : '', back ? `${LB('tama', '玉鋼 ')}<b>＋${fmt(back)}</b>` : ''].filter(Boolean).join('　');
    st.sumEl = $('div', 'sum', sum); g.appendChild(st.sumEl); ui.appendChild(g); st.gridEl = g; }
  // 文字と結果（DOM）。時間で出し入れする
  function overlay(st, t) {
    const { ui, pl } = st, S = W(), TI = S.TIERS;
    if (pl.sure) { if (!st.sureEl) { const e = $('div', 'sure'); e.innerHTML = `<div class="sv">${TI[pl.best].name}<b>確定</b></div>${UI3 ? '' : `<div class="scap"><span class="num">${pl.best === 4 ? RULE.cardJ : RULE.cardK}</span> 振り　打った分が、この一振りになります</div>`}`; ui.appendChild(e); st.sureEl = e; }
      st.sureEl.classList.toggle('hit', t >= pl.strikes[0].t); st.sureEl.classList.toggle('off', t >= pl.tr - 0.1); }
    if (!pl.ten) {
      const at = (pl.jingi ? pl.tjEnd : pl.tr) + 0.7;
      if (t >= at && !st.resEl) { const r = pl.res[0], s = S.get(r.id), T = TI[s.tier], el = $('div', pl.en ? 'res enr t' + s.tier : 'res t' + s.tier + (s.tier >= 3 ? ' hi' : '')); if (pl.en) el.style.setProperty('--tc', ENC[s.tier].c);
        const e0 = S.get(st.o.eq0 || S.equipped().id), pw = S.power(s.id);
        const state = UI3 ? (r.isNew ? '新しい刀' : r.refund ? `${LB('tama', '玉鋼 ')}＋${r.refund}` : r.up === 'kas' ? `重ね ${r.kasane}` : `${LB('togi', '研ぎ ')}＋${r.togi}`) : r.isNew ? '新しく手に入れました'
          : r.refund ? `研ぎは上限です。玉鋼 ${r.refund} に戻しました`
          : K1 ? `研ぎ ＋${r.togi} になりました${tgN(s.id, r.togi) > 0 ? `　威力 ${tgP(s.id, r.togi)}` : ''}` : `研ぎ ＋${Math.max(0, r.prev)} → ＋${r.togi}（威力 ${tgP(s.id, Math.max(0, r.prev))} → ${tgP(s.id, r.togi)}）`;
        el.innerHTML = `<div class="blk"><div class="tier">${T.name}${pl.sure ? '<b>確定</b>' : ''}</div><div class="nm">${s.name}</div><div class="yomi">${s.yomi}</div></div><div class="info"><span class="st">${state}</span>${stats(s, e0.id === s.id ? s : e0, r.togi, true)}</div>`;
        const bar = $('div', 'bar'); el.appendChild(bar);
        bar.appendChild(press($('button', '', '戻る'), () => st.end(), { snd: 'ui_back' }));
        if (S.equipped().id !== s.id) { const g = press($('button', 'go', '<i class="wind" aria-hidden="true"></i><span>この刀にする</span>'), () => { S.equip(s.id); g.innerHTML = `<span>${NOW}</span>`; g.disabled = true; }, { h: 'heavy' }); bar.appendChild(g); }
        again(st, bar);
        ui.appendChild(el); st.resEl = el; st.skip.classList.remove('on'); st.skip.style.display = 'none'; requestAnimationFrame(() => el.classList.add('on')); }
      return;
    }
    // 十振り：新しい刀は明るく、持っていた刀（研ぎ・戻し）は沈める。「新しい刀」は字で繰り返さず、下のまとめの 1 行だけに書く
    if (pl.en && t < pl.tGrid && !st.gridEl) preCards(st);   // 並べる前の演出の間に、札の絵を 1 コマ 1 枚ずつ（docs/127）
    if (pl.en && t >= pl.tGrid && !st.gridEl) cards(st);
    if (t >= pl.tGrid && !st.gridEl) { const g = $('div', 'grid'); ui.appendChild($('div', 'gt', UI4 ? '10 回' : '十振り')); let nw = 0, tg = 0, back = 0;
      const nHi = pl.res.filter((r) => r.tier >= 3).length; pl.res.forEach((r) => { const s = S.get(r.id), tag = r.isNew ? '' : r.refund ? `${LB('tama', '玉鋼 ')}＋${r.refund}` : r.up === 'kas' ? `重ね ${r.kasane}` : `${LB('togi', '研ぎ ')}＋${r.togi}`; if (r.isNew) nw++; else if (r.refund) back += r.refund; else tg++; let c;
        if (s.tier >= 3) { c = panel(s, { div: true, H: nHi >= 3 ? 72 : nHi === 2 ? (s.tier === 4 ? 112 : 88) : s.tier === 4 ? 150 : 112, note: tag ? `<span class="tg">${tag}</span>` : '' }); }
        else { c = $('div', 'rw ' + ['sr', 'mr', 'hb'][s.tier]); c.appendChild(rowCv(s, true)); const tx = $('span', 'tx'); tx.appendChild($('span', 'nm', s.name)); if (tag) tx.appendChild($('span', 'tg', tag)); c.appendChild(tx); }
        c.classList.add('cell', r.isNew ? 'new' : 'dup'); g.appendChild(c); st.cells.push(c); });
      const sum = (UI3 ? [nw ? `新しい刀 <b>${nw}</b>` : '', tg ? (I4 ? `${IK('togi')}<b>×${tg}</b>` : `研ぎ <b>${tg}</b>`) : '', back ? `${LB('tama', '玉鋼 ')}<b>＋${fmt(back)}</b>` : ''] : [nw ? `新しい刀 <b>${nw}</b> 振り` : '', tg ? `研ぎ <b>${tg}</b> 振り` : '', back ? `玉鋼に戻した分 <b>＋${fmt(back)}</b>` : '']).filter(Boolean).join('　');
      st.sumEl = $('div', 'sum', sum); g.appendChild(st.sumEl); ui.appendChild(g); st.gridEl = g; }
    st.cells.forEach((c, i) => { if (t >= pl.cellAt[i] && !c.classList.contains('on')) c.classList.add('on'); });
    if (t >= pl.tEnd && !st.resEl) { const el = $('div', 'res'); const bar = $('div', 'bar'); el.appendChild(bar); bar.appendChild(press($('button', '', '戻る'), () => st.end(), { snd: 'ui_back' })); again(st, bar); ui.appendChild(el); st.resEl = el; if (st.sumEl) st.sumEl.classList.add('on'); st.skip.classList.remove('on'); st.skip.style.display = 'none'; requestAnimationFrame(() => el.classList.add('on')); }
  }

  // ───────────────────────── 開発者モード（dev.js の欄。D.extra に積む＝dev.js は 1 行だけ） ─────────────────────────
  const devSection = ({ sec, line, el, root }) => {
    sec('10 刀と鍛冶（docs/119）');
    const info = el('pre'); root.appendChild(info);
    const upd = () => { const P = W().state(), r = rates(); info.textContent = `玉鋼 ${tama()}${M()._stub ? '（仮の財布。R.meta が無い）' : ''}  持ち ${W().owned().length}/35  装備 ${W().equipped().name}\n打った回数 ${P.pulls}  国宝刀の数え ${P.cK}（あと ${leftK(P)}${tierOpen(3) ? '' : '・解放前は数えない'}）  神器刀の数え ${P.cJ}（あと ${leftJ(P)}）  確定の一振り 国宝 ${P.tK}・神器 ${P.tJ}\n率 ${W().TIERS.map((T, t) => T.name + ' ' + r[t] + '%').join(' / ')}${D.force >= 0 ? '\n次の一回：' + W().TIERS[D.force].name + ' 確定' : ''}`; };
    const r1 = line(); r1.appendChild(el('button', 'b', '全部の刀を持つ', () => { for (const s of W().TABLE) if (!W().has(s.id)) W().add(s.id); W().save(); upd(); }));
    r1.appendChild(el('button', 'b', '段を全部開く', () => { D.unlockAll = !D.unlockAll; upd(); })); r1.appendChild(el('button', 'b', '玉鋼 +10000', () => { M().add('tama', 10000, 'dev'); upd(); }));
    const r2 = line(); const selS = el('select', 'b'); for (const s of W().TABLE) { const o = document.createElement('option'); o.value = s.id; o.textContent = W().TIERS[s.tier].name + '・' + s.name; selS.appendChild(o); } r2.appendChild(selS);
    r2.appendChild(el('button', 'b', 'この刀を足す', () => { const rr = W().add(selS.value); W().save(); upd(); if (rr) info.textContent += `\n足した：${W().get(selS.value).name}（${rr.isNew ? '新' : '研ぎ ＋' + rr.togi}）`; }));
    r2.appendChild(el('button', 'b', '装備', () => { if (!W().has(selS.value)) W().add(selS.value); W().equip(selS.value); upd(); }));
    const r3 = line(); r3.appendChild(el('span', 'lb', '次を確定')); W().TIERS.forEach((T, t) => r3.appendChild(el('button', 'b', T.name, () => { D.force = t; upd(); })));
    const r4 = line(); r4.appendChild(el('span', 'lb', '天井の数え')); [0, 50, 90, 99, 299].forEach((v) => r4.appendChild(el('button', 'b', String(v), () => { const P = W().state(); P.cK = v; P.cJ = v; W().save(); upd(); })));
    r4.appendChild(el('button', 'b', '確定の一振り +1（国宝刀）', () => { W().state().tK++; W().save(); upd(); })); r4.appendChild(el('button', 'b', '+1（神器刀）', () => { W().state().tJ++; W().save(); upd(); }));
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
  R.forge = { convJ: () => CONVJ, cardStat: CARDSTAT, RULE, rates, tierOpen, forgeOpen, guardTier, strike, buy, show, plan, dist, openSwords, openForge, openDetail, openRates, sure, surePool, stage, tamaCv, art: { cvs, put, tint, lacquer, water, slit, beam, rack, stage, hearth, anvil, tamaHeap, rowCv, panelCv }, tama, wallet: M, D,
    seek: (t) => { if (SH) { SH.clock = t; draw(SH, t); overlay(SH, t); } }, cur: () => SH || (R.forgeOsame && R.forgeOsame.cur && R.forgeOsame.cur()) || (R.forgeShow && R.forgeShow.cur ? R.forgeShow.cur() : null),
    // 撮影：段を決めて演出だけ（保存も玉鋼も触らない）
    demoSure: (tier, id) => show([{ tier, id: id || surePool(tier)[0].id, isNew: true, togi: 0, refund: 0, prev: -1 }], { demo: true, sure: true }),
    demo: (tiers, o = {}) => { const res = o.res || tiers.map((t) => { const L = W().TABLE.filter((s) => s.tier === t); const s = o.ids ? W().get(o.ids.shift()) : L[0]; return { tier: t, id: s.id }; }); if (!o.res) { const sim = {}, KM = W().KAS_MAX || 0; for (const r of res) {   /* 状態は仕組みどおり（swords.add と同じ）：持っていない刀の 1 振り目だけ初入手、かぶりの 1〜4 回目は重ね、5 回目から研ぎ＋1、研ぎが上限なら玉鋼 */
      const c = sim[r.id] = sim[r.id] || (W().has(r.id) ? { n: W().count(r.id), togi: W().togi(r.id) } : { n: 0, togi: 0 }), prev = c.n ? c.togi : -1;
      if (!c.n) { c.n = 1; Object.assign(r, { isNew: true, togi: 0, refund: 0, kasane: 0, prev: -1 }); continue; } c.n++; const k = Math.min(KM, c.n - 1);
      Object.assign(r, c.n - 1 <= KM ? { isNew: false, up: 'kas', kasane: k, togi: c.togi, refund: 0, prev } : c.togi < W().TOGI_MAX ? { isNew: false, up: 'togi', kasane: k, togi: ++c.togi, refund: 0, prev } : { isNew: false, up: 'cap', kasane: k, togi: W().TOGI_MAX, refund: RULE.refund[r.tier], prev }); } } return show(res, Object.assign({ demo: true }, o)); } };
})();
