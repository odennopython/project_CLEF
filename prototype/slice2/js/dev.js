// dev.js：開発者モード（docs/78 §45）。本編には出ない隠しの操作盤。クラシックのスクリプト（combat.js の次・main.js の前）。
//   開く：URL に ?dev ／ 画面の左上の隅（60×60px）を 1 秒長押し（もう一度で閉じる）。通常の遊びでは何も起きない（隅を 1 秒動かさずに押さない限り）。
//   始める位置（読み直し方式）：?stage=N&set=K&foe=J（K＝組 1〜10、boss／11＝ボス、J＝組の中の何人目）。環は ?ring&set=（戦いの番号、1 始まり）。
//   その他：?god=1（無敵）・?skills=（回り斬り・風乗り。combat/stages が読む）・?noteach・?q=・?dpr=・?nosave=1（進行の保存を書かない）・?cpnorm=1（負けた戻り先を通常の 0/5/10 に）。
//   起動時にやるのは、ログの取りこぼし防止（console.error/warn の写し）と、隅の長押しの見張りと、?set の読み替え（?duel=・?autostart へ）だけ。操作盤の部品は、初めて開く時に作る。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.progress.v1', HOLD_MS = 1000, ZONE = 60, SLOP = 12;
  const CAP = window.Capacitor, LOCKED = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform()) && !(window.KZ_FLAGS && window.KZ_FLAGS.dev);   // iOS アプリの版では開けない（審査ガイドライン 2.5.19 隠れた機能、docs/114 §2）。開けるのは KZ_DEV=1 で作った確かめ用のビルドだけ（app/scripts/copy-web.mjs が native/flags.js に書く）
  const D = R.dev = { open: false, god: Q.get('god') === '1', logs: [], skills: { mawari: 'auto', kazenori: 'auto', kuzushi: 'auto', iaigiri: 'auto' }, noteach: Q.has('noteach'), bypass: false, startIdx: 0, fps: 0, sim: null };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const now = () => { const d = new Date(), p = (n) => (n < 10 ? '0' : '') + n; return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };

  // ───────────── ログ（直近 20 件の error・warn・未処理の例外）。早く入れる＝読み込み中の物も拾う ─────────────
  const pushLog = (k, a) => { try { const m = Array.prototype.map.call(a, (x) => (x && x.stack ? String(x.stack).split('\n').slice(0, 2).join(' | ') : typeof x === 'string' ? x : (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })())).join(' ').slice(0, 300); D.logs.push({ t: now(), k, m }); if (D.logs.length > 20) D.logs.shift(); if (D.open && D.onLog) D.onLog(); } catch (e) { /* 記録できなくても動く */ } };
  ['error', 'warn'].forEach((k) => { const o = console[k]; console[k] = function () { pushLog(k === 'error' ? 'E' : 'W', arguments); return o.apply(this, arguments); }; });
  window.addEventListener('error', (e) => pushLog('E', [e.message || 'error', e.filename ? e.filename.split('/').pop() + ':' + e.lineno : ''].filter(Boolean)));
  window.addEventListener('unhandledrejection', (e) => pushLog('E', ['未処理の Promise', e.reason]));

  // ───────────── 進行の保存を書かない（?nosave=1）：途中から試すだけで、最大到達・クリア・技の解放が変わらないように ─────────────
  if (Q.has('nosave') && Q.get('nosave') !== '0') { try { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === KEY && !D.bypass) return; return o.call(this, k, v); }; } catch (e) { /* 書き換えられなくても遊べる */ } }

  // ───────────── ?set の読み替え：戦いの番号（main.js の ?duel=、1 始まり）と ?autostart へ ─────────────
  const SG = R.stages, C = R.combat, F = C && C.FIGHTS;
  const fightOf = (setIdx, foe) => { if (!F) return -1; let best = -1; for (let i = 0; i < F.length; i++) if (F[i].set === setIdx && F[i].foe <= foe) best = i; return best; };   // 組の中の人数より大きい foe は最後の人へ
  D.fightOf = fightOf;
  if (Q.has('set') && F && SG && SG.current) {
    const sv = Q.get('set'), nSets = SG.current.sets.length, setIdx = /^(b|boss)/i.test(sv) ? nSets : clamp((parseInt(sv, 10) || 1) - 1, 0, nSets);
    const i = fightOf(setIdx, Math.max(0, (parseInt(Q.get('foe'), 10) || 1) - 1));
    if (i >= 0) {
      D.startIdx = i;
      if (!Q.has('duel') && i > 0) Q.set('duel', String(i + 1));
      if (!Q.has('autostart')) Q.set('autostart', '1');   // 題名を挟まず始める（音は最初の触れで開く＝main.js の pointerdown）
      if (i > 0 && Q.get('cpnorm') !== '1' && F.checkpoints) F.checkpoints.push(i);   // 負けたら、通常の 0/5/10 でなく開始位置へ戻る（試す人は同じ所をやり直したい）
    }
  }

  // ───────────── 新しい模擬が始まる時（duel:start の最初）に、無敵・技・教えを当てる ─────────────
  const inferSkills = () => { const n = SG && SG.n || 1, ring = SG && SG.ring; return { mawari: ring || n >= 2, kazenori: ring || n >= 3, kuzushi: ring || n >= 4, iaigiri: ring || n >= 5 }; };   // ステージ相当：1＝なし、2＝回り斬り、3 以降と環＝両方
  const SK = ['mawari', 'kazenori', 'kuzushi', 'iaigiri'];   // 崩し切り・居合切り＝docs/118
  const applySkills = (S) => { for (const k of SK) { const m = D.skills[k]; if (m === 'on') S.skills[k] = true; else if (m === 'off') S.skills[k] = false; } };   // 自動のままなら、起動時の ?skills・保存に任せる
  const attach = () => { const S = C && C.sim && C.sim(); if (!S || D.sim === S) return; D.sim = S; if (S.dev) S.dev.god = D.god; applySkills(S);
    if (D.noteach || D.startIdx > 0) { S.teach = null; S.skillTeach = null; } };   // 教えのスキップ。途中から始める時は、基本の教えも技の教えも済んでいる前提
  if (R.bus) R.bus.on('duel:start', attach);

  // ───────────── 隅の長押し ─────────────
  let hold = null;
  const inZone = (e) => e.clientX >= 0 && e.clientX < ZONE && e.clientY >= 0 && e.clientY < ZONE;
  window.addEventListener('pointerdown', (e) => {
    if (LOCKED || hold || !e.isPrimary || !inZone(e)) return;
    const w = R.ui && R.ui.waiting ? R.ui.waiting() : '';
    if (w) { e.stopImmediatePropagation(); e.preventDefault(); }   // 題名・倒れ・クリアの「触れたら進む」画面では、隅の触れを渡さない（長押しの途中で進んでしまわない）。戦いの最中は渡す（動かさない限り、戦いは何も受けない）
    hold = { id: e.pointerId, x: e.clientX, y: e.clientY, fired: false, tm: setTimeout(() => { if (!hold) return; hold.fired = true; toggle(); }, HOLD_MS) };
  }, true);
  const cancel = (e) => { if (!hold || (e && e.pointerId !== hold.id)) return; clearTimeout(hold.tm); hold = null; };   // 指の離れは戦いへもそのまま渡す（渡さないと入力の「指が乗ったまま」が残る）
  window.addEventListener('pointermove', (e) => { if (!hold || e.pointerId !== hold.id || hold.fired) return; if (Math.abs(e.clientX - hold.x) > SLOP || Math.abs(e.clientY - hold.y) > SLOP) cancel(e); }, true);
  window.addEventListener('pointerup', cancel, true); window.addEventListener('pointercancel', cancel, true);
  window.addEventListener('blur', () => cancel(null)); document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(null); });

  // ───────────── 開く・閉じる ─────────────
  let root = null, paused = false, tmStats = null, raf = 0, frames = 0, tF = 0, refs = {};
  function toggle() { D.open ? close() : open(); }
  function open() {
    if (D.open || LOCKED) return; if (!root) build(); D.open = true; root.style.display = 'block'; syncSel(); refresh();
    const L = C && C.live, S = C && C.sim && C.sim(); if (S && L && L.mode === 'fight' && !R.state.paused && C.setPaused) { C.setPaused(true); paused = true; }   // 開いている間は戦いを止める（隅を押した指が動いても、戦いは何も受けない）
    tF = performance.now(); frames = 0; const loop = (t) => { if (!D.open) return; frames++; if (t - tF >= 1000) { D.fps = frames * 1000 / (t - tF); frames = 0; tF = t; stats(); } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
    D.onLog = logs; stats();
  }
  function close() { if (!D.open) return; D.open = false; D.onLog = null; if (root) root.style.display = 'none'; cancelAnimationFrame(raf); if (paused && C && C.setPaused) { C.setPaused(false); } paused = false; }
  D.toggle = toggle; D.openPanel = open; D.closePanel = close; D.locked = LOCKED;

  // ───────────── 操作盤の中身（初めて開く時に作る）─────────────
  const st = { stage: 1, set: 1, foe: 1, layer: 1, opt: { nosave: true, cp: true }, q: '', dpr: '' };
  const def = (n) => (SG && SG.defs && SG.defs[n]) || null;
  const nFoes = () => { if (st.stage === 'ring') return 1; const d = def(st.stage); if (!d) return 1; return st.set > d.sets.length ? 1 : d.sets[st.set - 1].foes.length; };
  const lookOf = () => { const d = def(st.stage === 'ring' ? 1 : st.stage); if (!d) return ''; const s = st.set > d.sets.length ? { foes: [d.boss] } : d.sets[st.set - 1]; const f = s && s.foes[Math.min(st.foe, s.foes.length) - 1]; return f ? (f.look || '') + '(' + f.b + ')' : ''; };
  const windPre = () => { const d = def(st.stage === 'ring' ? 1 : st.stage); if (!d || !d.wind) return 0; if (st.stage === 'ring') return 1; const W = d.wind, k = Math.min(st.set - 1, d.sets.length); return k === 0 ? W.start : Math.min(W.boss, W.start + W.perSet * k); };
  const url = () => {
    const p = new URLSearchParams(); if (st.stage === 'ring') { p.set('ring', '1'); p.set('set', String((st.layer - 1) * 5 + 1)); } else { p.set('stage', String(st.stage)); p.set('set', st.set > (def(st.stage) ? def(st.stage).sets.length : 10) ? 'boss' : String(st.set)); if (nFoes() > 1) p.set('foe', String(st.foe)); }
    const on = [], tmp = st.stage === 'ring' ? { mawari: true, kazenori: true, kuzushi: true, iaigiri: true } : { mawari: st.stage >= 2, kazenori: st.stage >= 3, kuzushi: st.stage >= 4, iaigiri: st.stage >= 5 };   // 自動＝選んだステージ相当
    for (const k of SK) { const m = D.skills[k], v = m === 'on' ? true : m === 'off' ? false : tmp[k]; if (v) on.push(k); }
    p.set('skills', on.join(','));
    if (D.god) p.set('god', '1'); if (D.noteach) p.set('noteach', '1'); if (st.opt.nosave) p.set('nosave', '1'); if (!st.opt.cp) p.set('cpnorm', '1'); if (st.q) p.set('q', st.q); if (st.dpr) p.set('dpr', st.dpr);
    return location.pathname + '?' + p.toString();
  };
  const CSS = `#devp{position:fixed;z-index:99999;top:0;left:50%;transform:translateX(-50%);width:min(100vw,390px);max-height:100vh;max-height:100dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;box-sizing:border-box;padding:max(6px,env(safe-area-inset-top)) 8px max(10px,env(safe-area-inset-bottom));background:rgba(10,8,24,.88);color:#e9e5f6;font:12px/1.35 -apple-system,system-ui,sans-serif;display:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#devp *{box-sizing:border-box}#devp h3{margin:10px 0 4px;font-size:11px;font-weight:600;letter-spacing:.04em;color:#a9a2c8;border-top:1px solid rgba(255,255,255,.14);padding-top:6px}
#devp .row{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0;align-items:center}#devp .b{flex:1 1 0;min-width:44px;min-height:44px;padding:4px 6px;border:1px solid rgba(255,255,255,.28);border-radius:8px;background:rgba(255,255,255,.08);color:inherit;font:inherit;font-size:12px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
#devp .b.on{background:rgba(120,190,255,.38);border-color:rgba(160,215,255,.9)}#devp .b.go{background:rgba(255,190,100,.34);border-color:rgba(255,215,150,.95);font-size:14px;font-weight:600}#devp .b.dis{opacity:.3;pointer-events:none}#devp .b.warn{background:rgba(255,110,110,.22)}
#devp .lb{width:52px;flex:none;color:#b9b2d6}#devp .info{color:#cfc9ea;font-size:11px;margin:2px 0}#devp pre{margin:2px 0;font:10px/1.3 ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-all;color:#d7d2ee}
#devp .hd{display:flex;align-items:center;gap:6px}#devp .hd b{flex:1;font-size:13px}#devp .hd .b{flex:none;width:72px}#devp .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}#devp .grid .b{min-width:0}`;
  function el(tag, cls, txt, on) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (on) e.addEventListener('click', on); return e; }
  const seg = (row, items, get, set) => { const bs = items.map(([v, label]) => { const b = el('button', 'b', label, () => { set(v); bs.forEach((x) => x._v !== undefined && x.classList.toggle('on', get() === x._v)); }); b._v = v; b.classList.toggle('on', get() === v); row.appendChild(b); return b; }); row._sync = () => bs.forEach((x) => x.classList.toggle('on', get() === x._v)); return bs; };
  const sec = (t) => { const h = el('h3', '', t); root.appendChild(h); return h; };
  const line = (cls) => { const r = el('div', cls || 'row'); root.appendChild(r); return r; };
  function build() {
    const sty = el('style', '', CSS); document.head.appendChild(sty); root = el('div'); root.id = 'devp'; document.body.appendChild(root);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    const hd = line('hd'); hd.appendChild(el('b', '', '開発者モード')); hd.appendChild(el('button', 'b', '閉じる', close));
    refs.stat = el('pre'); root.appendChild(refs.stat);
    // 1. 開始位置
    sec('1 開始位置（読み直して、その組から）');
    const r1 = line(); r1.appendChild(el('span', 'lb', 'ステージ')); refs.rStage = r1; seg(r1, [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7'], ['ring', '環']], () => st.stage, (v) => { st.stage = v; st.set = clamp(st.set, 1, 11); syncSel(); });
    refs.rSet = line('grid'); refs.setBs = []; for (let k = 1; k <= 11; k++) { const b = el('button', 'b', k === 11 ? 'ボス' : String(k), () => { st.set = k; st.foe = Math.min(st.foe, nFoes()); syncSel(); }); refs.setBs.push(b); refs.rSet.appendChild(b); }
    refs.rLayer = line(); refs.rLayer.appendChild(el('span', 'lb', '層')); refs.layerV = el('span', 'lb', '1'); refs.layerV.style.width = '40px'; refs.layerV.style.textAlign = 'center';
    refs.rLayer.appendChild(el('button', 'b', '−', () => { st.layer = clamp(st.layer - 1, 1, 30); syncSel(); })); refs.rLayer.appendChild(refs.layerV); refs.rLayer.appendChild(el('button', 'b', '＋', () => { st.layer = clamp(st.layer + 1, 1, 30); syncSel(); }));
    refs.rLayer.appendChild(el('button', 'b', '+5', () => { st.layer = clamp(st.layer + 5, 1, 30); syncSel(); }));
    refs.rFoe = line(); refs.rFoe.appendChild(el('span', 'lb', '何人目')); refs.foeBs = [1, 2].map((k) => { const b = el('button', 'b', k + ' 人目', () => { st.foe = k; syncSel(); }); refs.rFoe.appendChild(b); return b; });
    refs.sel = el('div', 'info'); root.appendChild(refs.sel);
    const r1o = line(); const tg = (label, get, set) => { const b = el('button', 'b' + (get() ? ' on' : ''), label, () => { set(!get()); b.classList.toggle('on', get()); }); r1o.appendChild(b); return b; };
    tg('進行を保存しない', () => st.opt.nosave, (v) => { st.opt.nosave = v; }); tg('全ステージを開く（この端末で覚える）', () => { try { return localStorage.getItem('kazekiri.devall') === '1'; } catch (e) { return false; } }, (v) => { try { if (v) localStorage.setItem('kazekiri.devall', '1'); else localStorage.removeItem('kazekiri.devall'); } catch (e) { /* */ } }); tg('負けたら開始位置へ', () => st.opt.cp, (v) => { st.opt.cp = v; }); tg('コマの測り（次の読み込みから）', () => { try { return localStorage.getItem('kz.perfhud') === '1'; } catch (e) { return false; } }, (v) => { try { localStorage.setItem('kz.perfhud', v ? '1' : '0'); } catch (e) { /* */ } });   /* docs/127 §8.6：?perfhud と同じ。右上の小さな波形からまとめの 1 枚 */
    refs.go = el('button', 'b go', 'ここから', () => { try { location.replace(url()); } catch (e) { pushLog('E', ['開始に失敗', e]); } }); refs.go.style.width = '100%'; refs.go.style.flex = 'none'; line().appendChild(refs.go);
    refs.url = el('pre'); root.appendChild(refs.url);
    // 2. 技・教え
    sec('2 技と教え');
    for (const [k, label] of [['mawari', '回り斬り'], ['kazenori', '風乗り'], ['kuzushi', '崩し切り'], ['iaigiri', '居合切り']]) { const r = line(); r.appendChild(el('span', 'lb', label)); seg(r, [['auto', '自動'], ['on', 'ON'], ['off', 'OFF']], () => D.skills[k], (v) => { D.skills[k] = v; const S = C.sim && C.sim(); if (S) { const inf = inferSkills(); S.skills[k] = v === 'on' ? true : v === 'off' ? false : !!inf[k]; } }); }
    { const r = line(); const all = (v) => { for (const k of SK) D.skills[k] = v; const S = C.sim && C.sim(); if (S) for (const k of SK) S.skills[k] = v === 'on'; }; r.appendChild(el('button', 'b', '技を全部 ON', () => all('on'))); r.appendChild(el('button', 'b', '全部 OFF', () => all('off'))); }
    refs.skNote = el('div', 'info', '自動＝ステージ相当（1 なし／2 回り斬り／3 ＋風乗り／4 ＋崩し切り／5・環 全部）。今の戦いにもすぐ効く。'); root.appendChild(refs.skNote);
    // 居合の長押しの時間（combat.js の CFG.iaiMs。?tune にも出る）と、修練の技へ飛ぶ
    { const r = line(); r.appendChild(el('span', 'lb', '長押し ms')); seg(r, [[200, '200'], [250, '250'], [280, '280'], [330, '330'], [400, '400']], () => (C.CFG ? C.CFG.iaiMs : 280), (v) => { if (C.CFG) C.CFG.iaiMs = v; }); }
    { const r = line(); r.appendChild(el('span', 'lb', 'エンド（試し）')); r.appendChild(el('button', 'b', '嵐の道を始める', () => { const p = new URLSearchParams(); p.set('stage', '1'); p.set('end', '1'); p.set('autostart', '1'); try { sessionStorage.setItem('kz.end.dev', '1'); } catch (e) { /* */ } location.replace(location.pathname + '?' + p.toString()); })); r.appendChild(el('button', 'b', '区間 2 から（授け全部）', () => { const p = new URLSearchParams(); p.set('stage', '2'); p.set('end', '1'); p.set('el', '1'); p.set('endb', 'all'); p.set('autostart', '1'); try { sessionStorage.setItem('kz.end.dev', '1'); } catch (e) { /* */ } location.replace(location.pathname + '?' + p.toString()); })); }   // docs/150 §8：エンドの縦切りは開発者モードの時だけ
    { const r = line(); r.appendChild(el('span', 'lb', '修練へ')); const T = (R.dojo && R.dojo.TECH) || []; for (const t of T) r.appendChild(el('button', 'b', t.name, () => { const p = new URLSearchParams(); p.set('stage', '1'); p.set('dojo', t.id); p.set('dm', 'try'); p.set('autostart', '1'); p.set('skills', 'all'); p.set('dev', '1'); location.replace(location.pathname + '?' + p.toString()); })); }
    const r2 = line(); const b2 = el('button', 'b' + (D.noteach ? ' on' : ''), '教えをスキップ', () => { D.noteach = !D.noteach; b2.classList.toggle('on', D.noteach); if (D.noteach) { const S = C.sim && C.sim(); if (S) { S.teach = null; S.skillTeach = null; } } }); r2.appendChild(b2);
    // 3. 検証
    sec('3 検証');
    const r3 = line(); const bg = el('button', 'b' + (D.god ? ' on' : ''), '無敵（体力ほぼ無限）', () => { D.god = !D.god; bg.classList.toggle('on', D.god); const S = C.sim && C.sim(); if (S && S.dev) S.dev.god = D.god; if (D.god) godLoop(); }); r3.appendChild(bg);
    const r3b = line(); r3b.appendChild(el('button', 'b', '相手の体力を 1 に', () => { const S = C.sim && C.sim(); if (S && !['broken', 'falling', 'victory', 'defeat', 'intro', 'arrive'].includes(S.mode)) S.e.B = 99.5; }));
    refs.foe1 = el('button', 'b', '体力 1 を保つ', () => { D.foe1 = !D.foe1; refs.foe1.classList.toggle('on', !!D.foe1); if (D.foe1) godLoop(); }); r3b.appendChild(refs.foe1);
    // 揺れの強さ（docs/101 §8.7・§9）：当たりのカメラの一蹴り・揺れに掛ける（cam.js の shK）。?shake=0.5 でも決められる
    { const r = line(); r.appendChild(el('span', 'lb', '揺れの強さ')); const cur = () => { const v = R.cfg && isFinite(R.cfg.shakeK) ? R.cfg.shakeK : 1; return v; }; seg(r, [[0, '0'], [0.5, '0.5'], [1, '1'], [1.5, '1.5']], cur, (v) => { R.cfg = R.cfg || {}; R.cfg.shakeK = v; }); }
    const r3c = line(); r3c.appendChild(el('button', 'b warn', '相手を倒す', () => { const S = C.sim && C.sim(); if (S && S.devKill) S.devKill(); if (paused) { C.setPaused(false); paused = false; } })); r3c.appendChild(el('button', 'b', '閉じて再開', close));
    // 4. 画質
    sec('4 画質と画素比');
    const r4 = line(); r4.appendChild(el('span', 'lb', '画質')); refs.qBs = seg(r4, [['low', 'low'], ['mid', 'mid'], ['high', 'high']], () => { const L = window.__slice; return L && L.Q ? (L.Q.name === 'high' ? 'high' : L.Q.name === 'mid' ? 'mid' : L.Q.name === 'low' ? 'low' : '') : ''; }, (v) => { const L = window.__slice; if (!L || !L.setQ) return; if (L.auto) L.auto.on = false; L.setQ(v); st.q = v; refs.qNow && (refs.qNow.textContent = 'いま ' + (L.Q ? L.Q.name : '')); });
    const r4b = line(); r4b.appendChild(el('span', 'lb', '画素比'));   /* 画素比は読み直しで効く（「ここから」の URL に入る）。画質は今すぐ効く */ seg(r4b, [['', '既定'], ['1', '1'], ['1.5', '1.5'], ['2', '2'], ['3', '3']], () => st.dpr, (v) => { st.dpr = v; syncSel(); });
    refs.qNow = el('div', 'info'); root.appendChild(refs.qNow);
    // 5. 計測
    sec('5 計測（1 秒ごと）'); refs.perf = el('pre'); root.appendChild(refs.perf);
    // 6. 前回異常終了
    refs.crumbH = sec('6 前回の異常終了'); refs.crumb = el('pre'); root.appendChild(refs.crumb);
    // 7. 進行
    sec('7 進行の保存'); refs.prog = el('pre'); root.appendChild(refs.prog);
    const r7 = line(); r7.appendChild(el('button', 'b', '全ステージ解放＋技', () => { try { const P = SG.progress; for (const n of Object.keys(SG.defs)) P.cleared[n] = 1; P.skills.mawari = 1; P.skills.kazenori = 1; P.skills.kuzushi = 1; P.skills.iaigiri = 1; D.bypass = true; SG.save(); D.bypass = false; location.reload(); } catch (e) { D.bypass = false; pushLog('E', ['解放に失敗', e]); } }));
    refs.reset = el('button', 'b warn', '進行を消す', () => { if (!refs.reset._arm) { refs.reset._arm = setTimeout(() => { refs.reset._arm = 0; refs.reset.textContent = '進行を消す'; }, 4000); refs.reset.textContent = 'もう一度で消す'; return; } clearTimeout(refs.reset._arm); try { localStorage.removeItem(KEY); } catch (e) { pushLog('E', ['消せない', e]); } location.reload(); }); r7.appendChild(refs.reset);
    // 8. ログ
    sec('8 ログ（直近 20 件）'); refs.log = el('pre'); refs.log.style.maxHeight = '170px'; refs.log.style.overflowY = 'auto'; root.appendChild(refs.log);
    const r8 = line(); r8.appendChild(el('button', 'b', 'ログを消す', () => { D.logs.length = 0; logs(); }));
    // 9. オフライン（service worker、docs/78 §47）：版の確かめ・新しい版を探す・キャッシュを全部消して読み直す（開発中に更新が見えない時）
    sec('9 オフライン（service worker）'); refs.sw = el('pre'); root.appendChild(refs.sw);
    const swShow = (v) => { refs.sw.textContent = v ? JSON.stringify(v, null, 1) : (window.__kzsw && window.__kzsw.on ? '返事なし' : 'service worker なし（?nosw・未登録・非対応）'); };
    const r9 = line();
    r9.appendChild(el('button', 'b', '版を見る', () => { const K = window.__kzsw; if (!K) return swShow(null); K.state().then(swShow); }));
    r9.appendChild(el('button', 'b', '新しい版を探す', () => { const K = window.__kzsw; if (!K) return swShow(null); refs.sw.textContent = '探しています…'; K.check().then((r) => { swShow(r); if (r && r.next) K.promote().then((q) => { if (q && q.promoted) location.reload(); }); }); }));   // 見つけたら差し替えて読み直す
    r9.appendChild(el('button', 'b warn', 'キャッシュを消して読み直す', () => { const K = window.__kzsw; if (K) K.clear(); else location.reload(); }));
    for (const f of (R.devExt || [])) { try { f({ sec, line, el, root }); } catch (e) { pushLog('E', ['欄の追加に失敗', e]); } }   // 他の担当の欄（成長と通貨＝meta.js など）：R.devExt に関数を足す
    // 開く前の既定の選択：今のステージ・組
    const S0 = R.stages; st.stage = S0 && S0.ring ? 'ring' : (S0 && S0.n) || 1; const rs = R.state || {}; st.set = clamp((rs.set | 0) + 1, 1, 11); st.foe = clamp((rs.foe | 0) + 1, 1, 2);
  }
  function syncSel() {
    if (!root) return; const ring = st.stage === 'ring', d = def(ring ? 1 : st.stage), nSets = d ? d.sets.length : 10;
    if (!ring) st.set = clamp(st.set, 1, nSets + 1); st.foe = clamp(st.foe, 1, nFoes());
    refs.rStage.querySelectorAll('.b').forEach((b) => b.classList.toggle('on', b._v === st.stage));
    refs.rSet.style.display = ring ? 'none' : 'grid'; refs.rLayer.style.display = ring ? 'flex' : 'none'; refs.rFoe.style.display = ring ? 'none' : 'flex';
    refs.setBs.forEach((b, i) => { b.classList.toggle('on', i + 1 === st.set); b.classList.toggle('dis', i + 1 > nSets + 1 || !def(st.stage)); });
    refs.foeBs.forEach((b, i) => { b.classList.toggle('on', i + 1 === st.foe); b.classList.toggle('dis', i + 1 > nFoes()); });
    refs.layerV.textContent = String(st.layer);
    const ex = ring ? '環 ' + st.layer + ' 層目（戦い ' + ((st.layer - 1) * 5 + 1) + '）' : 'ステージ ' + st.stage + ' ・ ' + (st.set > nSets ? 'ボス' : '組 ' + st.set) + (nFoes() > 1 ? ' ・ ' + st.foe + ' 人目' : '');
    refs.sel.textContent = ex + '　風 ' + windPre().toFixed(2) + '　相手 ' + lookOf() + (SG && st.stage === SG.n ? '' : '　（別ステージ＝読み直しで世界が変わる）');
    refs.url.textContent = url();
  }
  function godLoop() {   // 無敵・体力 1 を保つ：開いていなくても毎コマ当てる（rAF を持つのは、どちらかが ON の間だけ）
    if (D.godRaf) return; const tick = () => { D.godRaf = 0; const S = C && C.sim && C.sim(); if (S && !R.state.paused) { if (D.god) { S.dev && (S.dev.god = true); S.p.P = 0; } if (D.foe1 && !['broken', 'falling', 'victory', 'defeat', 'intro', 'arrive'].includes(S.mode)) S.e.B = Math.max(S.e.B, 99.5); } if (D.god || D.foe1) D.godRaf = requestAnimationFrame(tick); }; D.godRaf = requestAnimationFrame(tick);
  }
  if (D.god) { if (R.bus) R.bus.on('duel:start', () => godLoop()); }
  function stats() {
    if (!root || !D.open) return; const L = window.__slice || {}, i = L.info || {}, m = L.mem ? (() => { try { return L.mem(); } catch (e) { return null; } })() : null, pm = performance.memory, S = C && C.sim && C.sim(), rs = R.state || {};
    refs.stat.textContent = 'ステージ ' + (SG ? SG.n : '-') + (SG && SG.ring ? '(環)' : '') + '  戦い ' + (S ? S.ei + 1 : '-') + '/' + (F ? F.length : '-') + '  組 ' + ((rs.set | 0) + 1) + ' ' + ((rs.foe | 0) + 1) + '人目  風 ' + (R.wind ? R.wind.level.toFixed(2) : '-') + '  ' + (rs.phase || '') + (R.state && R.state.paused ? ' 停止中' : '') + (D.god ? '  無敵' : '');
    refs.perf.textContent = 'fps ' + D.fps.toFixed(0) + '   描画 ' + (i.calls != null ? i.calls : '-') + '   三角形 ' + (i.tris != null ? i.tris : '-') + '   テクスチャ ' + (i.textures != null ? i.textures : '-') + (m ? '（絵 ' + (m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB).toFixed(0) + 'MB / 描画先 ' + m.rtMB + 'MB）' : '') + '\nJS ヒープ ' + (pm ? (pm.usedJSHeapSize / 1048576).toFixed(0) + 'MB / ' + (pm.jsHeapSizeLimit / 1048576).toFixed(0) + 'MB' : '（この端末では取れない）') + '\n画面 ' + (L.size ? L.size.join('×') : innerWidth + '×' + innerHeight) + '  dpr ' + (window.devicePixelRatio || 1);
    const q = L.Q; refs.qNow.textContent = 'いま ' + (q ? q.name : '-') + (L.auto && L.auto.on ? '（自動で下がることがある）' : '（固定）') + (Q.has('dpr') ? '  dpr 指定 ' + Q.get('dpr') : '');
    if (refs.qBs) refs.qBs[0] && refs.qBs[0].parentNode._sync && refs.qBs[0].parentNode._sync();
    const fmt = (c) => { if (!c || typeof c !== 'object') return c == null ? '' : String(c).slice(0, 300); const a = (k) => (c[k] != null && c[k] !== '' ? k + ' ' + c[k] : ''); return [c.abnormal != null ? (c.abnormal ? '異常終了の疑い' : '正常に閉じた') : '', a('ph'), a('q'), a('stage'), a('ei'), a('mode'), a('fps'), a('calls'), a('tris'), a('tex'), c.heapMB != null ? 'heap ' + c.heapMB + 'MB/' + c.heapLim : '', c.ctxLost ? 'ctxLost ' + c.ctxLost : '', c.tickErr ? 'tickErr ' + c.tickErr : '', a('abn'), c.errs && c.errs.length ? '\n  err: ' + c.errs.join(' / ') : ''].filter(Boolean).join('  '); };   // main.js の担当の記録（docs/78 §44）：L.prevCrumb（前回の最後）・L.crumb()（今）。無ければ項目を出さない
    let cr = L.prevCrumb, cc = null; try { cc = typeof L.crumb === 'function' ? L.crumb() : L.crumb; } catch (e) { cc = null; }
    const has = cr != null || cc != null; refs.crumbH.style.display = refs.crumb.style.display = has ? '' : 'none'; if (has) refs.crumb.textContent = '前回: ' + (cr != null ? fmt(cr) : '記録なし') + (cc != null ? '\n今回: ' + fmt(cc) : '');
    const P = SG && SG.progress; if (P) refs.prog.textContent = 'クリア ' + (Object.keys(P.cleared).join(',') || 'なし') + '  技 ' + (Object.keys(P.skills).join(',') || 'なし') + '  環 最高 ' + P.ring.best + ' 層\n保存 ' + (SG.saved() === false ? '書けない' : SG.saved() ? 'あり' : '未') + (Q.has('nosave') ? '（この読み込みは書かない）' : '');
    logs();
  }
  function logs() { if (!refs.log) return; refs.log.textContent = D.logs.length ? D.logs.slice().reverse().map((x) => x.t + ' ' + x.k + ' ' + x.m).join('\n') : '（なし）'; }
  function refresh() { stats(); }

  if (Q.has('dev')) document.addEventListener('DOMContentLoaded', () => { setTimeout(open, 0); });
})();
