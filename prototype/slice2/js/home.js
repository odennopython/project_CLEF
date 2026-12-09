// home.js（docs/91）：遊びの外の画面。起動の一枚目（#splash）→ ホーム → 景を巡る（ステージ選択）／環／設定／クレジット、一時停止、章の札、負け・クリアの後の出口、縦に持つ案内。
//   遊びの最中は何も出さない（docs/01・03、docs/78 §14）。ここで作る画面は、オーナーの 2026-12-07 の指示で作り込む対象（docs/01）。
//   原則（docs/91 §2）：3D の世界が主役。題名は右上に縦組み、操作は左下（親指）に一列。文字は明朝で少なく、箱・カード・絵文字・光沢を使わない。
//   クラシックのスクリプト：core.js・stages.js・audio.js・ui.js の後、combat.js の前に読む。ui.js が UI.showTitle・UI.pause をここへ渡す。
//   保存：設定は localStorage 'kazekiri.settings.v1'（読めなくても動く）。光・揺れは ui.js の R.cfg.motion（'slice.motion'）をそのまま使う。
(() => {
  'use strict';
  const R = window.RIDE, Q = R.query, H = R.home = {};
  const SG = () => R.stages;
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  // ───────────────────────── 景（ステージ）の呼び名と時（画面に出すのは遊びの外だけ） ─────────────────────────
  const NUM = ['', '一', '二', '三', '四', '五'];
  const SCENE = {
    1: { t: '凪の坂', tm: '夏の昼' },
    2: { t: '西日の通り', tm: '夕暮れ' },
    3: { t: '河川敷と鉄橋', tm: '宵・一番星' },
    4: { t: '灯の消える街', tm: '雨の夜' },
    5: { t: '防波堤と灯台', tm: '嵐から夜明けへ' },
    ring: { t: 'エンドレス', tm: '終わりのない道' },
  };
  const CPN = ['初めから', '途中から', 'ボスの手前から'];   // 区切り（stages.js の restart＝[0, 5, 10]）の呼び名

  // ───────────────────────── 設定（保存） ─────────────────────────
  const SKEY = 'kazekiri.settings.v1';
  const PREF = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { /* 読めなくても動く */ }
    const d = { bgm: 0.8, sfx: 0.9, q: 'auto', haptic: true, hpbar: true };   // hpbar：頭上の HP バー（js/hpbar.js が読む）
    if (o && typeof o === 'object') { for (const k of ['bgm', 'sfx']) if (typeof o[k] === 'number' && isFinite(o[k])) d[k] = clamp(o[k], 0, 1); if (['auto', 'low', 'mid', 'high'].includes(o.q)) d.q = o.q; if (typeof o.haptic === 'boolean') d.haptic = o.haptic; if (typeof o.hpbar === 'boolean') d.hpbar = o.hpbar; }
    return d; })();
  const savePref = () => { try { localStorage.setItem(SKEY, JSON.stringify(PREF)); } catch (e) { /* 覚えられなくても今回は効く */ } };
  H.pref = PREF;
  // 画質：URL に ?q= が無ければ、設定の値を起動の段にする（main.js が R.query を読む前＝ここで書く）
  if (PREF.q !== 'auto' && !Q.has('q')) Q.set('q', PREF.q);

  // ── 音：サウンド担当の新しい口（R.audio.setVolume('bgm'|'sfx', v)・mute）があればそれを、無ければ今の口（setVolume(曲, 効果音)、既定 0.7／0.9）へ。無音でも壊れない ──
  const applyVol = () => { const A = R.audio; if (!A || typeof A.setVolume !== 'function') return;
    try { if (typeof A.mute === 'function') { A.setVolume('bgm', PREF.bgm); A.setVolume('sfx', PREF.sfx); } else A.setVolume(0.7 * PREF.bgm, 0.9 * PREF.sfx); } catch (e) { /* 無音でも遊べる */ } };
  H.applyVol = applyVol;
  // 画面の効果音：名前は audio.js の ui_move・ui_ok・ui_back（docs/90 で決める名に合わせる）。無ければ鳴らない
  const sfx = (n) => { const A = R.audio; if (!A || typeof A.sfx !== 'function') return; try { A.sfx(n); } catch (e) { /* 無音でも進む */ } };

  // ── 触覚（docs/91 §4.5）：navigator.vibrate は iOS Safari に無い。iOS 18 の Safari は <input type=checkbox switch> の切り替えで端末が軽く震える
  //    （Safari 18 の更新内容）ので、見えない switch の label を押して代わりにする。指の操作（pointer の処理の中）からだけ呼ぶ。効かない端末では何も起きない ──
  let hsw = null;
  const haptic = (kind) => { if (!PREF.haptic) return; try {
    if (navigator.vibrate) { navigator.vibrate(kind === 'heavy' ? 14 : 7); return; }
    if (!hsw) { hsw = $('label', '', '<input type="checkbox" switch>'); hsw.setAttribute('aria-hidden', 'true'); hsw.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden'; document.body.appendChild(hsw); }
    hsw.click(); } catch (e) { /* 触覚が無くても進む */ } };
  H.haptic = haptic;

  // ── 押した手応え：pointerdown で少し沈み、離して決まる。iOS の :active に頼らない ──
  const press = (el, fn, o = {}) => { el.classList.add('press');
    el.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (el.disabled) return; el.classList.add('down'); });
    const up = () => el.classList.remove('down'); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
    el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (el.disabled) return; if (o.snd !== false) sfx(o.snd || 'ui_ok'); haptic(o.h); fn(e); });
    return el; };
  const btn = (cls, html, fn, o) => { const b = $('button', cls, html); b.type = 'button'; return press(b, fn, o); };

  // ───────────────────────── 起動の一枚目（index.html の #splash）：地平の光が広がる＝読み込み ─────────────────────────
  const SP = { el: null, line: null, target: 0.06, shown: 0, vrm: { hero: 0, enemy: 0 }, done: false, raf: 0, ready: false, frames: 0 };
  const spTick = () => { if (!SP.el || SP.done) return; SP.target = Math.max(SP.target, 0.06 + 0.5 * (SP.vrm.hero + SP.vrm.enemy) / 2);
    // 見せる値：目標へ寄りつつ、止まって見えないよう目標の少し先まで這う（1 を越えない）
    const cap = SP.ready ? 1 : Math.min(0.94, SP.target + 0.12); SP.shown += (Math.max(SP.target, Math.min(cap, SP.shown + 0.0009)) - SP.shown) * 0.08;
    SP.line.style.transform = 'scaleX(' + clamp(SP.shown, 0.02, 1).toFixed(3) + ')';
    SP.raf = requestAnimationFrame(spTick); };
  const spInit = () => { SP.el = document.getElementById('splash'); if (!SP.el) return; SP.line = SP.el.querySelector('.sp-line i'); SP.el.classList.add('go');
    const rb = SP.el.querySelector('.sp-retry'); if (rb) rb.addEventListener('click', () => location.reload());
    SP.raf = requestAnimationFrame(spTick); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', spInit); else spInit();
  R.bus.on('load', (d) => { if (!d) return; if (d.who && d.p != null) SP.vrm[d.who] = d.state === 'retry' || d.state === 'mirror' ? 0 : clamp(d.p, 0, 1); if (d.error && SP.el) SP.el.classList.add('err'); });
  window.addEventListener('unhandledrejection', () => { if (SP.el && !SP.ready) SP.el.classList.add('err'); });
  // 世界の用意ができた（ui.js の UI.init）→ 線を満たし、3D が 3 コマ描かれてから空の一枚絵を退ける（黒い画面を見せない）
  H.boot = () => { SP.ready = true; SP.target = 1; };
  H.frame = () => { if (exitOn && exitEl && !exitEl.classList.contains('on') && now() >= exitAt) exitEl.classList.add('on');
    if (!SP.el || SP.done || !SP.ready) return; if (++SP.frames < 4) return; SP.done = true; cancelAnimationFrame(SP.raf); SP.line.style.transform = 'scaleX(1)';
    const el = SP.el; const logo = el.querySelector('.logo'); if (logo) H.logo = logo;
    el.classList.add('done'); setTimeout(() => { if (logo && logo.parentNode === el) { /* 題名は消さずにホームへ渡す（同じ位置） */ } el.style.display = 'none'; }, 1500);
    if (H._afterSplash) { const f = H._afterSplash; H._afterSplash = null; f(); } };
  // 題名の写し（ホーム・章の札で同じ位置に置く）。起動の一枚目の物を写す＝輪郭は 1 つの出所
  const logoClone = () => { const s = document.querySelector('#splash .logo'); return s ? s.cloneNode(true) : $('div', 'logo'); };

  // ───────────────────────── 層（#ui の中に 1 枚ずつ） ─────────────────────────
  let host = null, cur = null, curKind = '';
  const layer = (kind, cls) => { const L = $('div', 'kz ' + cls); L.dataset.kind = kind; return L; };
  const show = (L, kind) => { if (cur && cur !== L) drop(cur); cur = L; curKind = kind; host.appendChild(L); void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in')); return L; };
  const drop = (L, quick) => { if (!L) return; if (cur === L) { cur = null; curKind = ''; } if (quick) { L.remove(); return; } L.classList.add('out'); L.style.pointerEvents = 'none'; setTimeout(() => L.remove(), 300); };
  H.kind = () => curKind;
  const ticksHtml = (n, cps, cleared) => { const p = SG() && SG().progress, st = p && p.st[n], m = cleared ? 11 : (st ? st.maxSet | 0 : 0);
    return '<span class="ticks" aria-hidden="true">' + Array.from({ length: 11 }, (_, i) => `<i class="${cps.includes(i) ? 'cp' : ''}${i < m ? ' on' : ''}"></i>`).join('') + '</span>'; };
  const defOf = (n) => SG() && SG().defs && SG().defs[n];
  const cpsOf = (n) => { const d = defOf(n); return (d && d.restart) || [0]; };
  const reachedCps = (n) => { const S = SG(); if (!S) return [0]; const cl = S.cleared(n), st = S.progress.st[n], m = st ? st.maxSet | 0 : 0; return cpsOf(n).filter((c) => cl || c === 0 || m >= c + 1); };
  const unlocked = (n) => { const S = SG(); if (!S) return n === 1; if (n === 'ring') return S.ringOpen(); return n === 1 || S.cleared(n) || S.cleared(n - 1) || !!(S.progress.st[n] && S.progress.st[n].tries) || (!defOf(n - 1) && unlocked(n - 1)); };
  const progressAny = () => { const S = SG(); if (!S) return false; const p = S.progress; return Object.keys(p.cleared).length > 0 || Object.values(p.st).some((s) => s && s.tries); };
  // 行き先の URL（ステージは世界ごと読み直す。画質など手で付けた値は残す）
  const urlFor = (n, cp) => { const p = new URLSearchParams(); if (n === 'ring') p.set('ring', '1'); else p.set('stage', String(n)); if (cp) p.set('cp', String(cp)); p.set('card', '1');
    for (const k of ['q', 'dpr', 'stats']) if (Q.has(k) && !(k === 'q' && PREF.q !== 'auto')) p.set(k, Q.get(k)); return location.pathname + '?' + p.toString(); };
  const homeUrl = () => { const p = new URLSearchParams(); for (const k of ['dpr', 'stats']) if (Q.has(k)) p.set(k, Q.get(k)); const s = p.toString(); return location.pathname + (s ? '?' + s : ''); };
  // 読み直しの前に空の色で覆う（次のページの一枚目と同じ色＝切れ目が見えない）
  const leaveTo = (url, sky) => { const v = $('div', ''); if (sky) document.documentElement.setAttribute('data-sky', String(sky));
    v.style.cssText = 'position:fixed;inset:0;z-index:60;opacity:0;transition:opacity 420ms cubic-bezier(.5,0,.75,0);background:linear-gradient(180deg,var(--sky-a) 0%,var(--sky-b) 52%,var(--sky-c) 64%,var(--sky-d) 100%)';
    document.body.appendChild(v); requestAnimationFrame(() => { v.style.opacity = '1'; }); setTimeout(() => { try { location.replace(url); } catch (e) { location.reload(); } }, 460); };
  H.leaveTo = leaveTo; H.homeUrl = homeUrl;

  // ── このページのステージを、区切り（組の番号）から始める：暗転の中で相手を用意し（main.js の R.stages.prepare）、その戦いへ ──
  const fightOfSet = (setIdx) => { const F = R.combat && R.combat.FIGHTS; if (!F) return 0; for (let i = 0; i < F.length; i++) if (F[i].set === setIdx) return i; return 0; };
  let startCb = null;
  const startHere = (cp) => { if (R.audio && R.audio.unlock) try { R.audio.unlock(); } catch (e) { /* */ } R.speedMul = 1;
    const fi = cp ? fightOfSet(cp) : 0, cb = startCb; startCb = null;
    if (!fi) { if (cb && cb.onStart) cb.onStart(); return; }
    const C = R.combat, S = SG(); if (S && typeof S.prepare === 'function') S.prepare(fi, () => C.gotoDuel(fi)); else C.gotoDuel(fi); };

  // ───────────────────────── 印（この作品の線で描いた SVG。絵文字・汎用のアイコン集は使わない＝docs/112 §3.3） ─────────────────────────
  const IC = (body, o) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${(o && o.w) || 1.3}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const ICON = {
    swords: IC('<path d="M3.6 20.4l3.5-3.5"/><path d="M5.3 14.9l3.8 3.8"/><path d="M7.7 16.3C12.6 13 17.6 8.2 20.6 3.2c-1.6 5.6-6 11-11.5 14.5"/>'),   // 刀：柄・鍔・反った刃
    forge: IC('<path d="M4 12.6h10.6l5.4-1.8v2.6c-2.3.2-3.8 1.4-4.4 3.2H9.2c-.5-1.9-2.2-3.4-5.2-4z"/><path d="M7.4 20.6h9.8M12.4 16.6v4"/><path d="M6.2 3.4l6.4 1.9-.9 3-6.4-1.9z"/><path d="M12.2 6.8l4.6 1.4"/>'),   // 鍛冶場：金床と鎚
    dojo: IC('<path d="M12 8.4v12.2"/><circle cx="12" cy="5.6" r="2.4"/><path d="M5.6 11h12.8M12 15.2l5 2.2"/><path d="M8 20.6h8"/>'),   // 修練：木人
    stage: IC('<path d="M5 20.4c5.4-1.6 2.6-6.4 7.2-8.2 3.8-1.5 5.6-3.4 6.4-7"/><circle cx="5" cy="20.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="12.2" cy="12.2" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.6" cy="5.2" r="1.9"/>'),   // ステージ：節のある道（ステージ選択の道と同じ形）
    cfg: IC('<path d="M4 7h9M17.4 7H20M4 12h2.6M11 12h9M4 17h10M18.4 17H20"/><circle cx="15.2" cy="7" r="2.1"/><circle cx="8.8" cy="12" r="2.1"/><circle cx="16.2" cy="17" r="2.1"/>'),   // 設定：音量の線と玉（設定の画面の部品と同じ形）
    tama: IC('<path d="M3.6 13.8l3-6.6 6.8-3.4 6.6 4.8-1.2 8.2-7.6 3.6z"/><path d="M6.6 7.2l5.6 4.6 7.8-3.2M12.2 11.8l-1 8.6M3.6 13.8l8.6-2" opacity=".6"/>'),   // 玉鋼：鋼の塊（全画面で同じ印を使う。R.home.icon.tama）
    dot: IC('<circle cx="12" cy="12" r="3.2"/>'),
  };
  H.icon = ICON;
  const fmt = (v) => (Math.round(+v) || 0).toLocaleString('en-US');   // 1,000 以上は桁区切り（docs/112 §2.7）
  const val = (v) => (typeof v === 'function' ? v() : v);

  // ───────────────────────── ホームの入口（docs/110 §8：刀・鍛冶場・修練・ステージ）─────────────────────────
  //   各担当は R.home.addEntry({ id, label, order, locked, lockHint, onOpen }) で足す。同じ id は差し替え。order の小さい順に左から並ぶ（刀 10・鍛冶場 20・修練 30・ステージ 40）。
  //   locked・lockHint・label・badge・hidden は、値でも関数でもよい（関数ならホームを描くたびに読む＝クリアの後に開く）。icon は 24×24 の SVG の文字列（省けば id の印：swords・forge・dojo・stage）。
  //   鍵の掛かった入口は薄く出し、押すと下の 1 行に開け方（lockHint）が出る。onOpen({ from: 'home' }) の中では R.home.sheet() で同じ文法の画面を作れる。
  const ENT = [];
  H.addEntry = (e) => { if (!e || !e.id) return null; const o = Object.assign({ order: 50 }, e), i = ENT.findIndex((x) => x.id === o.id); if (i >= 0) ENT[i] = o; else ENT.push(o);
    ENT.sort((x, y) => (x.order - y.order) || (x.id < y.id ? -1 : 1)); if (homeEl && homeEl._refresh) homeEl._refresh(); return o; };
  H.removeEntry = (id) => { const i = ENT.findIndex((x) => x.id === id); if (i >= 0) ENT.splice(i, 1); if (homeEl && homeEl._refresh) homeEl._refresh(); };
  H.entries = () => ENT.slice();
  H.refresh = () => { if (homeEl && homeEl._refresh) homeEl._refresh(); };

  // ── 成長の値（R.meta、docs/110 §7）：あれば読む。無ければ隠す。経験値の線は R.meta.xpRate()（0〜1）か、xp() と need()／xpNeed()／next() の比 ──
  const metaRead = () => { const M = R.meta; if (!M || typeof M.lv !== 'function') return null;
    try { const o = { lv: M.lv() | 0, tama: typeof M.tama === 'function' ? +M.tama() : null, rate: null };
      if (typeof M.xpRate === 'function') o.rate = +M.xpRate();
      else if (typeof M.xp === 'function') { const x = M.xp(); if (x && typeof x === 'object') { const c = +(x.cur != null ? x.cur : x.now != null ? x.now : x.xp), nd = +(x.need != null ? x.need : x.next != null ? x.next : x.max); if (nd > 0) o.rate = c / nd; }
        else { const f = ['need', 'xpNeed', 'next', 'xpNext'].find((k) => typeof M[k] === 'function'), nd = f ? +M[f]() : 0; if (nd > 0) o.rate = +x / nd; } }
      if (o.rate != null) o.rate = isFinite(o.rate) ? clamp(o.rate, 0, 1) : null; if (o.tama != null && !isFinite(o.tama)) o.tama = null; return o; } catch (e) { return null; } };
  // 玉鋼を買う画面：成長の担当の口（R.meta.openShop／R.shop.open）があればそれを。まだ無い間は仮の一枚
  H.openShop = (from) => { const M = R.meta, own = M && typeof M.openShop === 'function' ? M : R.shop && typeof R.shop.open === 'function' ? R.shop : null;
    if (own) { try { (own.openShop || own.open).call(own, from || 'home'); return; } catch (e) { /* 仮の一枚へ */ } }
    const { body } = sheet('shop', 'kz-shop', '玉鋼を買う', from, { back: '戻る' }); const m = metaRead();
    body.innerHTML = `<div class="kz-note"><p class="big"><span class="tama">${ICON.tama}</span><b class="num">${m && m.tama != null ? fmt(m.tama) : 0}</b></p><p>玉鋼は、鍛冶場で刀を打つのに使います。</p><p>買う画面は、まだ用意できていません。</p></div>`; };

  // ───────────────────────── ホーム ─────────────────────────
  //   左上＝Lv・経験値の線・玉鋼（押すと買う画面）、右上＝設定の印、題名はその下に縦組み。下＝今のステージと進み → 主の「はじめる」→ 入口の列 → 鍵の開け方の 1 行（docs/110 §8）
  const curN = () => { const S = SG(); return S && S.ring ? 'ring' : (S && S.n) || 1; };
  const cpName = (c) => (c >= 10 ? 'ボス戦から' : (c + 1) + ' 戦目から');   // 区切り（stages.js の restart＝[0, 5, 10]。組の番号）の呼び名
  const stageName = (n) => (n === 'ring' ? 'エンドレス' : `ステージ ${n}`);
  function home(cb) {
    startCb = cb; const n = curN(), sc = SCENE[n] || SCENE[1], S = SG();
    const L = layer('home', 'kz-home'); L.appendChild($('div', 'scrim')); L.appendChild(logoClone());
    const top = $('div', 'top rise'); top.style.setProperty('--i', 0); L.appendChild(top);
    const stat = $('div', 'stat'); top.appendChild(stat);
    const cfg = btn('cfg', ICON.cfg, () => openSettings('home'), { snd: 'ui_move' }); cfg.setAttribute('aria-label', '設定'); top.appendChild(cfg);
    const drawStat = () => { const m = metaRead(); stat.innerHTML = ''; stat.hidden = !m; if (!m) return;
      stat.appendChild($('div', 'lv', `<span class="l">Lv</span><b class="num">${m.lv}</b>${m.rate != null ? `<span class="xp" role="img" aria-label="経験値"><i style="transform:scaleX(${m.rate.toFixed(3)})"></i></span>` : ''}`));
      if (m.tama != null) { const tb = btn('tama', `<span class="ic">${ICON.tama}</span><b class="num">${fmt(m.tama)}</b><i class="plus" aria-hidden="true"></i>`, () => H.openShop('home'), { snd: 'ui_move' }); tb.setAttribute('aria-label', '玉鋼 ' + fmt(m.tama) + '。玉鋼を買う'); stat.appendChild(tb); } };
    const m = $('div', 'menu'); L.appendChild(m);
    const cps = n === 'ring' ? [0] : reachedCps(n), cleared = n !== 'ring' && S && S.cleared(n), resumeCp = cleared ? 0 : cps[cps.length - 1] || 0;
    const st = S && S.progress && S.progress.st[n], reach = st ? st.maxSet | 0 : 0;
    const over = $('div', 'kz-over rise', `<span class="n">${stageName(n)}</span><span class="t">${n === 'ring' ? '' : sc.t}</span><span class="tm">${n === 'ring' ? (S && S.ringBest() ? '到達 ' + S.ringBest() + ' 層' : '') : sc.tm}</span>`); over.style.setProperty('--i', 1); m.appendChild(over);
    if (n !== 'ring' && !cleared && reach > 1) { const tk = $('div', 'prog rise', ticksHtml(n, cpsOf(n), false) + `<span class="pn"><b class="num">${reach}</b> / 11 戦目</span>`); tk.style.setProperty('--i', 2); m.appendChild(tk); }
    const label = !progressAny() ? 'はじめる' : resumeCp ? 'つづきから' : n === (S && S.next && S.next()) ? 'つづきから' : 'はじめる';
    const pr = btn('primary rise', `<span>${label}</span><i class="wind" aria-hidden="true"></i>${resumeCp ? `<small>${cpName(resumeCp)}</small>` : ''}`, () => { closeHome(() => startHere(resumeCp), true); }, { h: 'heavy' }); pr.style.setProperty('--i', 3); m.appendChild(pr);
    const ents = $('div', 'ents subs rise');   // subs＝通し試験の道具（tools/qa_ui.js）が入口を探す名 ents.style.setProperty('--i', 4); m.appendChild(ents);
    const hint = $('p', 'lockhint rise'); hint.style.setProperty('--i', 5); m.appendChild(hint);
    let hintId = null;
    const drawHint = (flash) => { const e = ENT.find((x) => x.id === hintId && val(x.locked)) || ENT.find((x) => !val(x.hidden) && val(x.locked)); hint.hidden = !e; if (!e) return;
      hint.innerHTML = `<b>${val(e.label)}</b>${val(e.lockHint) || 'まだ開いていません'}`; if (flash) { hint.classList.remove('flash'); void hint.offsetWidth; hint.classList.add('flash'); } };
    const drawEnts = () => { ents.innerHTML = '';
      ENT.filter((e) => !val(e.hidden)).forEach((e) => { const lk = !!val(e.locked);
        const b = btn('ent' + (lk ? ' lock' : ''), `<span class="ic">${e.icon || ICON[e.id] || ICON.dot}${!lk && val(e.badge) ? '<i class="new"></i>' : ''}</span><span class="nm">${val(e.label)}</span>`, () => { if (lk) { hintId = e.id; drawHint(true); return; } if (typeof e.onOpen === 'function') e.onOpen({ from: 'home' }); }, { snd: lk ? 'ui_back' : 'ui_move' });
        if (lk) b.setAttribute('aria-disabled', 'true'); b.dataset.id = e.id; ents.appendChild(b); });
      drawHint(false); };
    L._refresh = () => { try { drawStat(); drawEnts(); } catch (e) { console.error('[home]', e); } }; L._refresh();
    L._go = () => pr.click();
    R.speedMul = 0.55;   // ホームではゆっくり滑る（遊びが始まると combat.js が書き直す）
    return show(L, 'home');
  }
  let homeEl = null;
  H.addEntry({ id: 'stage', label: 'ステージ', order: 40, onOpen: () => openSelect() });
  R.bus.on('meta:lv', () => H.refresh()); R.bus.on('meta:tama', () => H.refresh());
  // go＝遊びへ入る時の幕：文字が風に吹かれて右へ流れて消え（題字は上へ解ける）、一陣の風の音。0.36 秒で遊びへ（docs/98 A。文字が消えるだけで幕が上がる感じがなかった）
  const closeHome = (then, go) => { const L = homeEl; homeEl = null;
    if (L && go && !(R.cfg && R.cfg.motion && R.cfg.motion.reduce)) { L.classList.add('go'); L.style.pointerEvents = 'none'; if (cur === L) { cur = null; curKind = ''; } try { if (R.audio && R.audio.unlock) R.audio.unlock(); sfx('gust'); } catch (e) { /* */ } setTimeout(() => L.remove(), 900); setTimeout(then, 360); return; }
    if (L) { L.classList.remove('in'); drop(L); } setTimeout(then, 180); };

  // ───────────────────────── 章の札（?card：選んだ景へ入った時・次の景へ進んだ時） ─────────────────────────
  function card(cb) {
    startCb = cb; const n = curN(), sc = SCENE[n] || SCENE[1];
    const L = layer('card', 'kz-card'); L.appendChild($('div', 'scrim'));
    const t = $('div', 'ttl');
    t.innerHTML = `<span class="n vt rise" style="--i:0">${n === 'ring' ? '' : '第' + NUM[n] + 'ステージ'}</span><span class="t vt rise" style="--i:2">${sc.t}</span><span class="tm vt rise" style="--i:5">${sc.tm}</span>`;
    L.appendChild(t); L.appendChild($('div', 'kz-tap', '<i></i><i></i>'));
    const cp = +(Q.get('cp') || 0), ok = n === 'ring' || reachedCps(n).includes(cp) ? cp : 0;
    let gone = false; const go = () => { if (gone) return; gone = true; sfx('ui_ok'); haptic('heavy'); L.classList.remove('in'); drop(L); setTimeout(() => startHere(ok), 160); };
    L.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (R.audio && R.audio.unlock) try { R.audio.unlock(); } catch (er) { /* */ } go(); });
    L._go = go; R.speedMul = 0.55;
    return show(L, 'card');
  }

  // ───────────────────────── 景を巡る（ステージ選択） ─────────────────────────
  const SKY = { 1: ['#1c3f8f', '#2f62b0', '#4d86c7'], 2: ['#2b2a63', '#6e4673', '#b06a6a'], 3: ['#121542', '#3a3470', '#7a5f86'], 4: ['#0b0f22', '#18213e', '#2a3858'], 5: ['#1a2150', '#5e5288', '#b5859a'], ring: ['#0e0b22', '#211c45', '#3a2f5e'] };
  const tintCss = (k) => { const c = SKY[k] || SKY[1]; return `linear-gradient(180deg,${c[0]}f2 0%,${c[1]}de 38%,${c[2]}b8 62%,rgba(24,17,46,.94) 84%)`; };
  function openSelect() {
    const S = SG(), prev = cur; if (prev && prev.dataset.kind === 'home') { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const L = layer('select', 'kz-sel'); const tA = $('div', 'tint'), tB = $('div', 'tint b'); L.appendChild(tA); L.appendChild(tB);
    const list = $('div', 'list'); L.appendChild(list);
    L.appendChild($('div', 'head vt rise', 'ステージ選択'));
    const keys = [1, 2, 3, 4, 5].filter((n) => defOf(n)).concat(['ring']);
    let sel = curN(); if (!unlocked(sel)) sel = 1; let selCp = null;
    const rows = {};
    keys.forEach((k, i) => {
      const lk = !unlocked(k), cl = k !== 'ring' && S && S.cleared(k), sc = SCENE[k];
      const r = $('button', 'kz-row rise' + (lk ? ' lock' : '') + (cl ? ' clr' : '')); r.type = 'button'; r.style.setProperty('--i', i);
      const right = k === 'ring' ? `<span class="ringg">${(R.ui && R.ui.ringIcon) ? R.ui.ringIcon(S ? S.ringBest() : 0) : ''}</span>` : ticksHtml(k, cpsOf(k), cl);
      r.innerHTML = `<span class="node"></span><span class="tx"><span class="nm"><span class="n">${k === 'ring' ? '' : NUM[k]}</span><span class="t">${sc.t}</span><span class="tm">${sc.tm}</span></span>${right}</span>`;
      r.setAttribute('aria-label', (k === 'ring' ? 'エンドレス' : '第' + NUM[k] + 'ステージ ' + sc.t) + (lk ? '（まだ）' : cl ? '（済）' : ''));
      if (lk) r.disabled = true;
      press(r, () => pick(k), { snd: 'ui_move' });
      list.appendChild(r); rows[k] = r;
    });
    // 道の区間の長さ（流れる光が次の節まで届くように）
    requestAnimationFrame(() => { keys.forEach((k) => { const r = rows[k]; r.style.setProperty('--seg', r.offsetHeight + 'px'); }); });
    const det = $('div', 'detail rise'); det.style.setProperty('--i', 7); L.appendChild(det);
    const bar = $('div', 'kz-bar rise'); bar.style.setProperty('--i', 8); L.appendChild(bar);
    bar.appendChild(btn('back', '戻る', () => closeSelect(), { snd: 'ui_back' }));
    const goB = btn('go', '<span>このステージへ</span><i class="wind" aria-hidden="true"></i>', () => commit(), { h: 'heavy' }); bar.appendChild(goB);
    let tFront = tA;
    const pick = (k, first) => { if (!first && k === sel) return; sel = k; selCp = null; Object.keys(rows).forEach((x) => rows[x].classList.toggle('on', String(x) === String(k)));
      const back = tFront === tA ? tB : tA; back.style.background = tintCss(k); back.style.opacity = '1'; if (!first) tFront.style.opacity = '0'; else { tFront.style.background = tintCss(k); }
      tFront = first ? tFront : back; drawDetail(); };
    const drawDetail = () => { const k = sel, sc = SCENE[k], cl = k !== 'ring' && S && S.cleared(k);
      det.innerHTML = `<div class="big">${sc.t}</div><div class="sub">${k === 'ring' ? sc.tm + (S && S.ringBest() ? '　到達した層 ' + kanjiNum(S.ringBest()) : '') : '第' + NUM[k] + 'ステージ　' + sc.tm}</div>`;
      if (k !== 'ring') { const cps = $('div', 'cps'), reach = reachedCps(k), all = cpsOf(k);
        if (selCp === null) selCp = cl ? 0 : reach[reach.length - 1] || 0;
        all.forEach((c, i) => { const b = btn(c === selCp ? 'on' : '', CPN[Math.min(i, CPN.length - 1)], () => { selCp = c; drawDetail(); }, { snd: 'ui_move' }); if (!reach.includes(c)) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); } cps.appendChild(b); });
        det.appendChild(cps); } };
    const commit = () => { const k = sel; if (!unlocked(k)) return;
      if (k === curN() && k !== 'ring' && !(S && S.ring)) { const cp = selCp || 0; drop(L); if (prev) prev.remove(); homeEl = null; setTimeout(() => startHere(cp), 160); return; }   // 同じ景：読み直さずに始める
      leaveTo(urlFor(k, k === 'ring' ? 0 : selCp || 0), k); };
    const closeSelect = () => { drop(L); if (prev && prev.parentNode) { prev.style.visibility = ''; cur = prev; curKind = prev.dataset.kind; requestAnimationFrame(() => prev.classList.add('in')); } };
    L._go = commit; L._back = closeSelect;
    pick(sel, true);
    host.appendChild(L); cur = L; curKind = 'select'; void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in'));
    return L;
  }
  const kanjiNum = (v) => { v = v | 0; const d = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九']; if (v < 10) return d[v]; if (v < 20) return '十' + (v % 10 ? d[v % 10] : ''); return d[(v / 10) | 0] + '十' + (v % 10 ? d[v % 10] : ''); };

  // ───────────────────────── 設定 ─────────────────────────
  function slider(val, onChange) {
    const s = $('div', 'kz-sl', '<i class="tr"></i><i class="fl"></i><i class="kn"></i>'); s.setAttribute('role', 'slider'); s.setAttribute('aria-valuemin', '0'); s.setAttribute('aria-valuemax', '100'); s.tabIndex = 0;
    const fl = s.querySelector('.fl'), kn = s.querySelector('.kn'); let v = val, lastStep = Math.round(v * 10);
    const draw = () => { fl.style.width = (v * 100).toFixed(1) + '%'; kn.style.left = (v * 100).toFixed(1) + '%'; s.classList.toggle('zero', v <= 0.001); s.setAttribute('aria-valuenow', String(Math.round(v * 100))); };
    const at = (e) => { const rc = s.getBoundingClientRect(); v = clamp((e.clientX - rc.left) / rc.width, 0, 1); if (v < 0.03) v = 0; draw(); const st = Math.round(v * 10); if (st !== lastStep) { lastStep = st; haptic(); } onChange(v, false); };
    s.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); s.classList.add('drag'); try { s.setPointerCapture(e.pointerId); } catch (er) { /* */ } at(e); });
    s.addEventListener('pointermove', (e) => { if (s.classList.contains('drag')) at(e); });
    const end = () => { if (!s.classList.contains('drag')) return; s.classList.remove('drag'); onChange(v, true); };
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    s.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { v = clamp(v + (e.key === 'ArrowRight' ? 0.1 : -0.1), 0, 1); draw(); onChange(v, true); } });
    draw(); return s;
  }
  function seg(items, get, set) { const d = $('div', 'kz-seg'); const draw = () => { d.innerHTML = ''; items.forEach(([v, lb]) => d.appendChild(btn(get() === v ? 'on' : '', lb, () => { set(v); draw(); }, { snd: 'ui_move' }))); }; draw(); return d; }
  function toggle(get, set) { const b = btn('kz-tg' + (get() ? ' on' : ''), '<i></i><b></b>', () => { set(!get()); b.classList.toggle('on', get()); b.setAttribute('aria-checked', String(get())); }, { snd: 'ui_move' }); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(get())); return b; }
  const item = (lb, ctl, small) => { const r = $('div', 'kz-item' + (ctl && ctl.classList.contains('kz-seg') ? ' stack' : '')); r.appendChild($('div', 'lb', lb + (small ? `<small>${small}</small>` : ''))); if (ctl) r.appendChild(ctl); return r; };
  const grp = (title, ...items) => { const g = $('section', 'grp'); g.appendChild($('h3', '', title)); items.forEach((x) => x && g.appendChild(x)); return g; };
  function sheet(kind, cls, head, from, o) {
    const prev = cur; if (prev) { prev.classList.remove('in'); prev.style.visibility = 'hidden'; }
    const L = layer(kind, 'kz-sheet ' + cls); L.appendChild($('div', 'kz-veil')); const body = $('div', 'body rise'); body.style.setProperty('--i', 1); L.appendChild(body);
    L.appendChild($('div', 'head vt rise', head));
    L.appendChild($('div', 'fade')); const bar = $('div', 'kz-bar rise'); bar.style.setProperty('--i', 3); L.appendChild(bar);
    const close = () => { drop(L); if (o && o.onClose) try { o.onClose(); } catch (e) { /* */ } if (prev && prev.parentNode) { prev.style.visibility = ''; cur = prev; curKind = prev.dataset.kind; if (prev._refresh) prev._refresh(); requestAnimationFrame(() => prev.classList.add('in')); } };
    bar.appendChild(btn('back', (o && o.back) || '閉じる', close, { snd: 'ui_back' }));
    L._back = close; L._go = close;
    host.appendChild(L); cur = L; curKind = kind; void L.offsetWidth; requestAnimationFrame(() => L.classList.add('in'));
    return { L, body, bar, close };
  }
  // 他の担当の画面（刀・鍛冶場・修練・玉鋼を買う）が同じ文法で作るための口：R.home.sheet(kind, cls, 見出し, from, { back: '戻る', onClose })→{ L, body, bar, close }。部品は R.home.kit
  H.sheet = sheet; H.kit = { $, btn, press, sfx, haptic, fmt, val };
  function openSettings(from) {
    const { body } = sheet('settings', 'kz-set', '設定', from);
    const MOT = (R.cfg && R.cfg.motion) || {};
    const setMot = (k, v) => { MOT[k] = v; if (R.ui && R.ui.saveMotion) R.ui.saveMotion(); };
    body.appendChild(grp('音',
      item('曲', slider(PREF.bgm, (v, end) => { PREF.bgm = v; applyVol(); if (end) savePref(); })),
      item('効果音', slider(PREF.sfx, (v, end) => { PREF.sfx = v; applyVol(); if (end) { savePref(); sfx('ui_ok'); } }))));
    const qNow = PREF.q;
    body.appendChild(grp('画面',
      item('画質', seg([['auto', '自動'], ['low', '低'], ['mid', '中'], ['high', '高']], () => PREF.q, (v) => { PREF.q = v; savePref(); const L2 = window.__slice; if (L2 && L2.setQ && v !== 'auto') try { L2.setQ(v); if (L2.auto) L2.auto.on = false; } catch (e) { /* 次の起動で効く */ } }), '人物と街の細かさは、次に起動したときに変わります'),
      item('光の点滅', seg([['normal', '標準'], ['low', '弱め'], ['off', 'なし']], () => MOT.flash || 'normal', (v) => setMot('flash', v)), '刀を弾いたときに光る演出'),
      item('画面の揺れ', seg([['normal', '標準'], ['low', '弱め'], ['off', 'なし']], () => MOT.shake || 'normal', (v) => setMot('shake', v))),
      item('HP バー', seg([['on', '表示'], ['off', '非表示']], () => (PREF.hpbar ? 'on' : 'off'), (v) => { PREF.hpbar = v === 'on'; savePref(); }), '主人公と敵の頭の上に出る体力の線')));
    body.appendChild(grp('操作',
      item('振動', toggle(() => PREF.haptic, (v) => { PREF.haptic = v; savePref(); if (v) haptic('heavy'); }), '対応している端末のみ（iPhone は iOS 18 以降）')));
    // 進行の消去：二度押し（一度目で紅に変わり、4 秒で戻る）。消したら読み直す
    const er = btn('act warn', '消す', () => { if (!er._arm) { er._arm = setTimeout(() => { er._arm = 0; er.textContent = '消す'; }, 4000); er.textContent = 'もう一度押すと消えます'; haptic('heavy'); return; }
      clearTimeout(er._arm); try { localStorage.removeItem('kazekiri.progress.v1'); } catch (e) { /* */ } leaveTo(homeUrl(), 1); }, { snd: 'ui_back' });
    body.appendChild(grp('記録',
      item('進行を消す', er, 'クリアしたステージ、区切り、覚えた技、エンドレスの記録をすべて消します'),
      item('クレジット', btn('act', '見る', () => openCredits(), { snd: 'ui_move' }))));
    body.appendChild($('div', 'kz-ver', 'KAZEKIRI · PROTOTYPE SLICE 2 · 2026.12'));
  }

  // ───────────────────────── クレジット ─────────────────────────
  const MIT = 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cred = (r, v, m, full) => `<div class="c"><div class="r">${r}</div><div class="v">${v}</div>${m ? `<div class="m">${m}</div>` : ''}${full ? `<details><summary>許諾の全文</summary><pre>${esc(full)}</pre></details>` : ''}</div>`;
  function openCredits() {
    const { body } = sheet('credits', 'kz-cred', 'クレジット');
    body.innerHTML = cred('タイトル', '風切　KAZEKIRI', '試作版 2') +
      cred('書体', 'Shippori Mincho', 'Copyright 2021 The Shippori Mincho Project Authors (FONTDASU). SIL Open Font License 1.1。使用する文字だけを抜き出して収録しています。', null) +
      cred('書体', 'Zen Kaku Gothic New', 'Copyright 2022 The Zen Kaku Gothic Project Authors. SIL Open Font License 1.1。使用する文字だけを抜き出して収録しています。') +
      '<div class="c"><div class="m"><a href="assets/fonts/OFL-ShipporiMincho.txt" target="_blank" rel="noopener" style="color:inherit">OFL 全文（Shippori Mincho）</a>　<a href="assets/fonts/OFL-ZenKakuGothicNew.txt" target="_blank" rel="noopener" style="color:inherit">OFL 全文（Zen Kaku Gothic New）</a></div></div>' +
      cred('3D', 'three.js r187', 'Copyright © 2010–2025 three.js authors. MIT License。KTX2 の変換に Basis Universal（Apache License 2.0）を使用しています。', 'Copyright © 2010-2025 three.js authors\n\n' + MIT) +
      cred('人物の表示', '@pixiv/three-vrm 3.6.1', 'Copyright (c) 2019-2025 pixiv Inc. MIT License。', 'Copyright (c) 2019-2025 pixiv Inc.\n\n' + MIT) +
      cred('人物のモデル', 'VRoid AvatarSample A・B・C', '© pixiv Inc. VRoid のサンプルモデルの利用条件に沿って使用しています（https://vroid.pixiv.help/hc/ja/articles/4402394424089）。形と色はプログラムで作り替えています。') +
      '<div class="c" data-audio><div class="r">音</div><div class="v">曲と効果音</div><div class="m">読み込んでいます</div></div>' +
      cred('制作', 'project clef', '');
    // 音の出所（サウンド担当の assets/audio/licenses.json）。無い・読めない時は「コードで合成」
    const a = body.querySelector('[data-audio] .m');
    const A = R.audio || {}, src = A.licenses && typeof A.licenses === 'object' ? Promise.resolve(A.licenses) : fetch(typeof A.licenses === 'string' ? A.licenses : 'assets/audio/licenses.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null));   // サウンド担当が R.audio.licenses（中身か場所）を出していればそれを
    src.then((j) => {
      const list = Array.isArray(j) ? j : j && (j.items || j.assets || j.files || j.sounds) ? (j.items || j.assets || j.files || j.sounds) : j && typeof j === 'object' ? Object.entries(j).map(([k, v]) => Object.assign({ file: k }, typeof v === 'object' ? v : { license: v })) : null;
      if (!list || !list.length) { a.textContent = '曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。'; return; }
      a.innerHTML = list.map((x) => esc([x.title || x.name || x.file, x.author || x.by || x.artist, x.license, x.url || x.source].filter(Boolean).join(' — '))).join('<br>');
    }).catch(() => { a.textContent = '曲と効果音は録音素材を使わず、すべてプログラムで鳴らしています。'; });
  }

  // ───────────────────────── 一時停止 ─────────────────────────
  function pause(cb) {
    if (cur && cur.dataset.kind === 'pause') return cur;
    const S = SG(), n = curN(), sc = SCENE[n] || SCENE[1], rs = R.state || {};
    const L = layer('pause', 'kz-pause'); L.appendChild($('div', 'kz-veil')); L.appendChild($('div', 'veil2'));
    const w = $('div', 'where');
    const set = rs.set | 0, F = R.combat && R.combat.FIGHTS; let cpSet = 0;
    if (n !== 'ring' && F) for (const c of cpsOf(n)) if (c <= set) cpSet = c;
    w.innerHTML = `<span class="t vt rise" style="--i:0">${sc.t}</span><span class="n vt rise" style="--i:1">${n === 'ring' ? '' : '第' + NUM[n] + 'ステージ'}</span>` + (n !== 'ring' ? `<span class="rise" style="--i:2">${'<span class="ticks">' + Array.from({ length: 11 }, (_, i) => `<i class="${cpsOf(n).includes(i) ? 'cp' : ''}${i < set ? ' on' : ''}"></i>`).join('') + '</span>'}</span>` : '');
    L.appendChild(w);
    const m = $('div', 'menu'); L.appendChild(m);
    const resume = () => { drop(L); if (R.ui && R.ui._pauseEnd) R.ui._pauseEnd(); cb && cb.onResume && cb.onResume(); };
    const pr = btn('primary rise', '<span>つづける</span><i class="wind" aria-hidden="true"></i>', resume, { h: 'heavy' }); pr.style.setProperty('--i', 1); m.appendChild(pr);
    const rows = $('div', 'rows rise'); rows.style.setProperty('--i', 2); m.appendChild(rows);
    rows.appendChild(btn('', n === 'ring' ? '最初からやり直す' : CPN[Math.max(0, cpsOf(n).indexOf(cpSet))] + 'やり直す', () => {
      drop(L); if (R.ui && R.ui._pauseEnd) R.ui._pauseEnd(); const C = R.combat, Sm = C && C.sim && C.sim();
      const ei = Sm ? Sm.ei : 0, cps = (F && F.checkpoints) || [0]; let t = 0; for (const c of cps) if (c <= ei && c > t) t = c;
      C.setPaused(false); if (S && typeof S.prepare === 'function') S.prepare(t, () => (t ? C.gotoDuel(t) : C.start(1))); else (t ? C.gotoDuel(t) : C.start(1)); }, { snd: 'ui_back' }));
    rows.appendChild(btn('', 'ホームへ', () => leaveTo(homeUrl(), S && S.next ? S.next() : 1), { snd: 'ui_back' }));
    rows.appendChild(btn('', '設定', () => openSettings('pause'), { snd: 'ui_move' }));
    L._go = resume;
    return show(L, 'pause');
  }

  // ── 二本の指で軽く触れる＝一時停止（誤って押さない：二本目が 0.25 秒以内、どちらも 14px 以内で 0.45 秒以内に離す）。遊びの「はじき」は一本指なので重ならない ──
  { const P = new Map(); let pair = null;
    const reset = () => { P.clear(); pair = null; };
    window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now(), moved: false });
      if (P.size === 2) { const ts = [...P.values()].map((p) => p.t); pair = Math.abs(ts[0] - ts[1]) < 250 ? { t: now(), ok: true } : null; } else if (P.size > 2) pair = null; }, true);
    window.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 14 && pair) pair.ok = false; }, true);
    const up = (e) => { if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (P.size === 0) { if (pair && pair.ok && now() - pair.t < 450 && R.ui && R.ui.doPause) R.ui.doPause(); pair = null; } };
    window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', (e) => { P.delete(e.pointerId); if (!P.size) reset(); }, true);
    window.addEventListener('blur', reset); }

  // ───────────────────────── 負け・クリアの後の小さな出口（「ホームへ」）。主の動き（触れて続ける）は ui.js・main.js のまま ─────────────────────────
  let exitEl = null, exitAt = 0, exitOn = false;
  const exitShow = (delay) => { if (!host) return; if (!exitEl) { exitEl = btn('kz-exit', 'ホームへ', () => { const S = SG(); leaveTo(homeUrl(), S && S.next ? S.next() : 1); }, { snd: 'ui_back' }); exitEl.addEventListener('pointerdown', (e) => e.stopPropagation()); }
    host.appendChild(exitEl); exitEl.classList.remove('on'); exitAt = now() + delay; exitOn = true; };
  const exitHide = () => { exitOn = false; if (exitEl) { exitEl.classList.remove('on'); setTimeout(() => { if (!exitOn && exitEl) exitEl.remove(); }, 700); } };
  R.bus.on('stage:clear', () => { exitShow(3600); try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* 札が出ないだけ */ } });   // 次の景へ読み直した先で章の札を出す（main.js の advance は ?stage=n だけを付ける）
  R.bus.on('duel:start', exitHide); R.bus.on('title', exitHide);
  H.defeatShown = () => exitShow(1600);

  // ───────────────────────── 負けの流れ（docs/100 §5）：0.2 倍の落車 → 暗転 0.6 秒 → 一字「散」→ 記録の一枚 → 触れて最初のセットへ ─────────────────────────
  //   時計は R.time.real（コマ送りの撮影でも同じに写る）。遊びの中の数え（切った風・下った坂・斬った相手）は R.bus の 'k' から。文字はこの画面だけ（docs/01 2026-12-07 の例外）
  //   切った風＝弾き 1・一拍 3、下った坂＝路面の流れ（R.roll.v）を足した米、斬った相手＝とどめ（'finish'）の数。最高は localStorage に数だけ（景ごと）
  const LOSE = { at: 0, dark: 1.5, darkDur: 0.6, chi: 2.1, rec: 3.1, skip: 2.0 };   // 秒（負けた瞬間から）。2 秒目から触れれば記録の一枚へ飛ぶ
  const RUN = { w: 0, m: 0, k: 0, live: false, fresh: true, last: 0 };
  const BKEY = 'kazekiri.best.v1';
  const bestAll = () => { try { const o = JSON.parse(localStorage.getItem(BKEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const bestSave = (o) => { try { localStorage.setItem(BKEY, JSON.stringify(o)); } catch (e) { /* 覚えられなくても今回は見える */ } };
  const runReset = () => { RUN.w = 0; RUN.m = 0; RUN.k = 0; RUN.live = true; RUN.fresh = false; RUN.last = R.time ? R.time.real : 0; };
  R.bus.on('k', (ev) => { if (!ev) return; const t = ev.type;
    if (t === 'fightStart') { if (RUN.fresh || ev.retry || ev.restart || !RUN.live) runReset(); return; }
    if (!RUN.live) return;
    if (t === 'parry') RUN.w += 1; else if (t === 'perfect') RUN.w += 3; else if (t === 'finish') RUN.k += 1; else if (t === 'defeat') RUN.live = false; });
  R.bus.on('title', () => { RUN.fresh = true; RUN.live = false; });
  const runTick = () => { const t = R.time ? R.time.real : 0, dt = clamp(t - RUN.last, 0, 0.1); RUN.last = t; const ph = R.state && R.state.phase;
    if (RUN.live && (ph === 'duel' || ph === 'intro') && !(R.state && R.state.paused) && R.roll && isFinite(R.roll.v)) RUN.m += Math.max(0, R.roll.v) * dt; };
  H.run = RUN;
  // 漢数字（十・百・千・万の位の字を入れる）：縦組の明朝の文法（題・景の番号・環の層と同じ字）
  const kan = (v) => { v = Math.max(0, Math.round(v)); if (!v) return '〇'; const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const four = (n) => { let s = ''; for (const [u, c] of [[1000, '千'], [100, '百'], [10, '十']]) { const q = (n / u) | 0; if (q) s += (q === 1 ? '' : d[q]) + c; n %= u; } return s + d[n]; };
    return v >= 10000 ? four((v / 10000) | 0) + '万' + four(v % 10000) : four(v); };
  H.kan = kan;
  let LS = null;   // 今の負けの流れ { L, t0, st, cb, rec, gone }
  const loseNow = () => (R.time ? R.time.real : 0) - (LS ? LS.t0 : 0);
  function lose(cb) {
    if (LS && LS.L.parentNode) LS.L.remove();
    const n = curN(), key = String(n), sc = SCENE[n] || SCENE[1];
    const cur0 = { w: RUN.w, m: Math.round(RUN.m), k: RUN.k }, all = bestAll(), b0 = all[key] && typeof all[key] === 'object' ? all[key] : {}, prev = { w: +b0.w || 0, m: +b0.m || 0, k: +b0.k || 0 };
    all[key] = { w: Math.max(prev.w, cur0.w), m: Math.max(prev.m, cur0.m), k: Math.max(prev.k, cur0.k) }; bestSave(all);
    const L = layer('lose', 'kz-lose in'); L.innerHTML = '<div class="ink"></div><div class="chi"><span class="vt">敗北</span></div>';
    const rec = $('div', 'rec'); const has = prev.w || prev.m || prev.k;
    const col = (lb, v, pv, unit, first) => `<div class="col${first ? ' w' : ''}${first && v > pv && has ? ' new' : ''}"><div class="main"><span class="lb vt">${lb}</span><span class="v vt">${kan(v)}${unit ? `<small>${unit}</small>` : ''}</span></div>${has ? `<span class="pv vt">最高　${kan(Math.max(pv, 0))}${unit || ''}</span>` : ''}</div>`;
    rec.innerHTML = `<div class="where vt">${n === 'ring' ? 'エンドレス' : '第' + NUM[n] + 'ステージ　' + sc.t}</div>` + col('弾きの点数', cur0.w, prev.w, '', true) + col('滑った距離', cur0.m, prev.m, 'メートル') + col('倒した相手', cur0.k, prev.k, '人');
    L.appendChild(rec); const tp = $('div', 'kz-tap', '<i></i><i></i>'); L.appendChild(tp);
    LS = { L, t0: R.time ? R.time.real : 0, st: 0, cb, rec, tp, chi: L.querySelector('.chi'), ink: L.querySelector('.ink'), skipAt: -1, gone: false, cur: cur0, prev };
    L.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); loseGo(); });
    L._go = loseGo;
    host.appendChild(L); cur = L; curKind = 'lose';   // 一時停止などの層は今は無い（負けの間は休止の印を出さない＝ui.js）
    loseDraw();
    return L;
  }
  // 触れた：2 秒より前は何もしない。記録の前なら記録へ飛ぶ。記録が見えて 0.4 秒からは、最初のセットへ（combat.js の retry、救済なし）
  function loseGo() { if (!LS || LS.gone) return false; const t = loseNow();
    if (t < LOSE.skip) return false;
    const recT = LS.skipAt >= 0 ? Math.min(LS.skipAt, LOSE.rec) : LOSE.rec;
    if (t < recT) { LS.skipAt = t; sfx('ui_move'); haptic(); loseDraw(); return true; }
    if (t < recT + 0.4) return false;
    LS.gone = true; sfx('ui_ok'); haptic('heavy'); exitHide(); const cb = LS.cb; LS.cb = null; if (cb && cb.onRetry) cb.onRetry(); return true; }
  // 毎コマ（UI.update → H.frame）：暗転・一字・記録の濃さを時計で決める
  function loseDraw() { if (!LS) return; const t = loseNow(), sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
    if (LS.out != null) { const k = 1 - clamp(((R.time ? R.time.real : 0) - LS.out) / 0.35, 0, 1); LS.L.style.opacity = k.toFixed(3); if (k <= 0) { LS.L.remove(); if (cur === LS.L) { cur = null; curKind = ''; } LS = null; } return; }
    const recT = LS.skipAt >= 0 ? Math.min(LS.skipAt, LOSE.rec) : LOSE.rec, fast = LS.skipAt >= 0 && LS.skipAt < LOSE.rec;
    const dk = sm((t - LOSE.dark) / LOSE.darkDur), chiIn = sm((t - LOSE.chi) / 0.45), recIn = sm((t - recT) / (fast ? 0.25 : 0.45)), chiOut = sm((t - recT) / (fast ? 0.15 : 0.35));
    LS.ink.style.opacity = dk.toFixed(3);
    LS.chi.style.opacity = (chiIn * (1 - chiOut)).toFixed(3); LS.chi.style.transform = `translateY(${(1 - chiIn) * -6 + chiOut * -10}px)`;
    LS.rec.style.opacity = recIn.toFixed(3); LS.rec.style.transform = `translateX(${(1 - recIn) * -8}px)`;
    LS.tp.style.opacity = sm((t - recT - 0.6) / 0.5).toFixed(3);
    if (t >= recT && !LS.exit) { LS.exit = true; exitShow(500); } }
  const loseOut = () => { if (LS && LS.out == null) { LS.out = R.time ? R.time.real : 0; exitHide(); } };
  R.bus.on('duel:start', loseOut); R.bus.on('title', () => { if (LS) { LS.L.remove(); if (cur === LS.L) { cur = null; curKind = ''; } LS = null; } });
  H.lose = lose; H.loseState = () => (LS ? { t: +loseNow().toFixed(2), skip: LS.skipAt, gone: LS.gone, cur: LS.cur, prev: LS.prev } : null);
  { const f0 = H.frame; H.frame = () => { f0(); runTick(); loseDraw(); }; }

  // ───────────────────────── 墨の点（docs/100 §6.3：軽い HUD）─────────────────────────
  //   画の上端に 10 個の小さな墨の点＋主の点（大きめ）。済んだ組は墨が濃く、今の組は紅の一点。**セットの切れ目（勝った直後〜次の相手が構えるまで）にだけ約 2 秒出て、消える**。
  //   戦いの最中（相手が打ってくる間）・一時停止・負けの流れでは出さない。文字は無い（docs/01「言葉を出さない」の例外は記号だけ）。時計は R.time.real（コマ送りの撮影でも同じに写る）
  const rt = () => (R.time ? R.time.real : 0);
  const DOT = { el: null, dots: [], at: -9, done: 0, of: 11, fresh: -1, hold: 2.0 };
  const dotsShow = (done, of, fresh, delay) => { if (!host) return; of = Math.max(2, Math.min(24, of | 0 || 11)); done = clamp(done | 0, 0, of);
    if (!DOT.el || DOT.of !== of) { if (DOT.el) DOT.el.remove(); DOT.el = $('div', 'kz-dots'); DOT.el.setAttribute('aria-hidden', 'true'); DOT.dots = [];
      for (let i = 0; i < of; i++) { const d = $('i', i === of - 1 ? 'boss' : ''); DOT.el.appendChild(d); DOT.dots.push(d); } }
    if (!DOT.el.parentNode) host.appendChild(DOT.el);
    DOT.of = of; DOT.done = done; DOT.fresh = fresh; DOT.at = rt() + (delay || 0); DOT.dots.forEach((d, i) => { d.className = (i === of - 1 ? 'boss ' : '') + (i < done ? 'ink' : i === done ? 'now' : ''); }); dotsDraw(); };
  const dotsDraw = () => { if (!DOT.el) return; const t = rt() - DOT.at, sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, st = R.state || {}, en = st.enemy;
    const fight = !!(en && /^(attack|stalk|retreat|staggered|open|broken)$/.test(en.st || '')) && st.phase === 'duel', stop = st.paused || curKind === 'lose' || curKind === 'pause';
    if (t > -0.01 && t < DOT.hold + 0.5 && (fight || stop) && !DOT.cut) DOT.cut = rt();   // 打ち合いが始まった・止めた：すぐ引く
    const out = DOT.cut ? sm((rt() - DOT.cut) / 0.2) : sm((t - DOT.hold) / 0.45), a = t < 0 ? 0 : sm(t / 0.35) * (1 - out);
    DOT.el.style.opacity = a.toFixed(3); DOT.el.style.transform = `translateY(${((1 - sm(t / 0.5)) * -4).toFixed(1)}px)`;
    DOT.dots.forEach((d, i) => { let k = 1, sc = 1;
      if (i === DOT.fresh) { const u = sm((t - 0.2) / 0.5); k = 0.35 + 0.65 * u; sc = 1.9 - 0.9 * u; }   // 今倒した組の点：墨が落ちて沁みる
      if (i === DOT.done) { const u = sm((t - (DOT.fresh >= 0 ? 0.6 : 0.15)) / 0.35); k = u; sc = 0.6 + 0.4 * u; }   // 次の組の紅は、墨のあとに灯る
      d.style.opacity = k.toFixed(3); d.style.transform = sc === 1 ? '' : `scale(${sc.toFixed(3)})`; });
    if (a <= 0 && (t > DOT.hold + 0.5 || DOT.cut)) { DOT.el.remove(); DOT.cut = 0; DOT.at = -99; } };
  R.bus.on('set:clear', (d) => { if (!d || !Number.isFinite(+d.set) || d.boss) return; DOT.cut = 0; dotsShow(+d.set + 1, +d.of || 11, +d.set, 0.7); });   // とどめの止めが明けてから（主を倒した時はステージの終わりの画なので出さない）
  R.bus.on('duel:start', (d) => { if (!d || !(SG() && SG().current) || !(d.n === 0 || d.restart || d.retry) || d.foe) return; const rs = R.state || {}; DOT.cut = 0; dotsShow(+d.set || 0, rs.sets || 11, -1, 0.3); });   // ステージの始め・区切りからのやり直し：どこから始まるか
  R.bus.on('title', () => { if (DOT.el) { DOT.el.remove(); DOT.at = -99; } });
  { const f0 = H.frame; H.frame = () => { f0(); dotsDraw(); }; }
  H.dots = DOT;

  // ───────────────────────── 縦に持つ案内 ─────────────────────────
  const rotInit = () => { if (document.querySelector('.kz-rot')) return; const r = $('div', 'kz-rot', '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="22" y="8" width="20" height="48" rx="4"/><path d="M29 51h6"/></svg><p>縦に持って、続きへ</p>'); r.setAttribute('role', 'status'); document.body.appendChild(r); };

  // ───────────────────────── 口（ui.js から） ─────────────────────────
  H.init = (h) => { host = h; rotInit(); };
  let cardDone = false;
  { let f = false; try { f = sessionStorage.getItem('kz.card') === '1'; sessionStorage.removeItem('kz.card'); } catch (e) { /* */ } if (f && Q.has('stage') && !Q.has('card')) Q.set('card', '1'); }
  H.title = (cb) => {
    const L = (Q.has('card') && !cardDone) ? (cardDone = true, card(cb)) : (homeEl = home(cb));
    if (!SP.done) { L.classList.remove('in'); const f = () => requestAnimationFrame(() => L.classList.add('in')); H._afterSplash = f; }   // 起動の一枚目が退く時に、題名の下へ操作が入る
    return L;
  };
  H.pause = pause;
  R.bus.on('pause', (d) => { if (d && !d.on && cur && cur.dataset.kind === 'pause') drop(cur); });   // キー（Esc・p）で戻った時も幕を下ろす
  H.closeAll = () => { if (cur) drop(cur, true); homeEl = null; };
  H.go = () => { if (cur && cur._go) { return cur._go() !== false; } return false; };
  H.back = () => { if (cur && cur._back) { cur._back(); return true; } return false; };
  H.waiting = () => (curKind === 'home' || curKind === 'card' ? 'title' : curKind);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur && cur._back) { e.stopPropagation(); cur._back(); } }, true);
})();
