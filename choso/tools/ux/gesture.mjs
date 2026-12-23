// 指の裁き：一本の指の持ち主は「触れた場所と、その時の状態」で決め、離すまで変えない。docs/19 §17 の参照実装。
// 試作用の部品で、まだ遊びには入っていない。時刻は ms、長さは pt。DOM にも Three.js にも触らない。
export const CFG = {
  split: .45, parry: 'button',            // 払いの面：'button'＝回避ボタンから / 'surface'＝注視中の右の面から
  swing: { min: 14, blade: 100, push: 170, charge: 190 },
  evade: { min: 12, decide: 90 }, look: { btn: .8 },
  flick: { win: 100, min: 28, v: .35, ratio: 1.5, rest: 350 }, sflick: { win: 100, min: 20, v: .30, rest: 250 },
  bell: { commit: 900, max: 5, last: 350, gap: 90, leave: .3, leaveMs: 150, down: 44 }, stake: { still: 6, show: 300, set: 500 }
};
// layout(): { w, h, btn: { atk:{x,y,r}, eva:{…}, lock:{…}, use:{…}, bell:{…} } }（出ていないボタンは入れない）
// state():  { locked, bellMode, stakeOk, stick:[x,y] }   emit(名, 値, 時刻)
export function createTouch({ layout, state, emit, cfg = CFG }) {
  const P = new Map(); let bell = null, sw = -1e9, leave = 0;
  const vec = (p) => { const x = p.x - p.x0, y = p.y - p.y0, m = Math.hypot(x, y); return m < 1e-6 ? null : { x: x / m, y: y / m, m }; };
  const at = (p, t) => { let q = p.tr[0]; for (const k of p.tr) if (k.t <= t) q = k; else break; return q; };
  const fast = (p, c, t) => { const q = p.tr.find(k => k.t >= t - c.win) ?? p.tr[0], x = p.x - q.x, y = p.y - q.y, m = Math.hypot(x, y), dt = Math.max(16, t - q.t); return m >= c.min && m / dt >= c.v ? { x: x / m, y: y / m, m, t0: q.t } : null; };
  const owned = k => [...P.values()].some(p => p.o === k);
  const closeBell = (n, t) => { bell = null; leave = 0; emit(n, null, t); };
  const pushOf = p => { const v = vec(p); return v && v.m >= cfg.swing.min ? { x: v.x, y: v.y, by: 'finger' } : null; };
  function down(id, x, y, t) {
    if (P.has(id)) up(id, t, true); const L = layout(), s = state(); let o = null, bd = 1e9;
    for (const [k, b] of Object.entries(L.btn)) { if (s.bellMode && k !== 'bell') continue; const d = Math.hypot(x - b.x, y - b.y); if (d <= b.r && d < bd) bd = d, o = k; }
    if (!o) o = x < L.w * cfg.split ? (owned('stick') ? 'none' : 'stick') : s.bellMode ? 'bell' : 'look';
    if (o === 'look') for (const q of P.values()) if (q.o === 'look') q.o = 'none'; // 新しい指に渡す
    const p = { o, x, y, x0: x, y0: y, t0: t, tr: [{ x, y, t }], locked: !!s.locked, st: 0 }; P.set(id, p);
    if (o === 'stick') emit('stickDown', { x, y }, t); else if (o === 'atk') emit('attack', { locked: p.locked }, t); else if (o === 'eva') emit('ready', null, t);
    else if (o === 'use') emit('use', null, t); else if (o === 'bell') { if (!s.bellMode) { bell = { n: 0, t }; emit('bellGrip', null, t); p.o = 'none'; } else { bell ??= { n: 0, t }; if (bell.n < cfg.bell.max && t - (bell.hit ?? -1e9) >= cfg.bell.gap) { bell.n++; bell.hit = t; emit('bellTap', { n: bell.n }, t); } } }
  }
  function move(id, x, y, t) {
    const p = P.get(id); if (!p) return; const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; p.tr.push({ x, y, t }); while (p.tr.length > 2 && p.tr[1].t < t - 220) p.tr.shift(); const o = p.o;
    if (o === 'stick') emit('stick', { x: x - p.x0, y: y - p.y0 }, t);
    else if (o === 'atk') { if (!p.locked) emit('look', { dx: dx * cfg.look.btn, dy: dy * cfg.look.btn }, t); }
    else if (o === 'eva' && !p.st) { const v = vec(p); if (v.m >= cfg.evade.min && t - p.t0 <= cfg.evade.decide) { p.st = 1; emit('parry', { x: v.x, y: v.y, t0: p.t0 }, t); } }
    else if (o === 'lock' && !p.st) { const f = fast(p, cfg.flick, t); if (f && Math.abs(f.x) > Math.abs(f.y)) { p.st = 1; emit('switch', { s: Math.sign(f.x) }, t); } }
    else if (o === 'bell') { if (bell && y - p.y0 > cfg.bell.down) { p.o = 'none'; closeBell('bellMute', t); } }
    else if (o === 'look') { if (!p.locked) { emit('look', { dx, dy }, t); return; }
      if (cfg.parry === 'surface') { const f = fast(p, cfg.sflick, t); if (f && t - sw > cfg.sflick.rest) { sw = t; emit('parry', { x: f.x, y: f.y, t0: f.t0 }, t); } }
      else { const f = fast(p, cfg.flick, t); if (f && t - sw > cfg.flick.rest && Math.abs(f.x) > cfg.flick.ratio * Math.abs(f.y)) { sw = t; emit('switch', { s: Math.sign(f.x) }, t); } } }
  }
  function up(id, t, cancel) {
    const p = P.get(id); if (!p) return; if (!cancel) tick(t); P.delete(id); if (p.o === 'stick') emit('stickUp', null, t); if (cancel) { if (p.o === 'atk' && p.st >= 3) emit('chargeCancel', null, t); if (p.o === 'eva' && !p.st) emit('readyCancel', null, t); return; }
    if (p.o === 'eva' && !p.st) emit('roll', { t0: p.t0 }, t); else if (p.o === 'atk') { if (p.st >= 3) emit('chargeRelease', { push: p.locked ? pushOf(p) : null }, t); else if (p.st < 2) P.set('#' + id + t, Object.assign(p, { gone: 1 })); }
    else if (p.o === 'lock' && !p.st) emit('lock', null, t);
  }
  function tick(t) {
    const s = state();
    for (const [id, p] of P) { const e = t - p.t0;
      if (p.o === 'atk') { if (p.st < 1 && e >= cfg.swing.blade) { p.st = 1; const q = p.locked ? pushOf({ ...p, ...pick(at(p, p.t0 + cfg.swing.blade)) }) : null; emit('blade', { side: q ? Math.abs(q.x) > .5 ? Math.sign(q.x) : 0 : null }, t); }
        if (p.st < 2 && e >= cfg.swing.push) { p.st = 2; emit('push', p.locked ? pushOf({ ...p, ...pick(at(p, p.t0 + cfg.swing.push)) }) ?? { x: 0, y: -1, by: 'front' } : { by: 'stick', x: s.stick?.[0] ?? 0, y: s.stick?.[1] ?? 0 }, t); if (p.gone) { P.delete(id); continue; } }
        if (p.st === 2 && !p.gone && e >= cfg.swing.charge) { p.st = 3; emit('charge', null, t); } }
      else if (p.o === 'eva' && !p.st && e >= cfg.evade.decide) { p.st = 2; emit('roll', { t0: p.t0 }, t); }
      else if (p.o === 'look' && s.stakeOk && p.st < 2) { const v = vec(p); if (v && v.m > cfg.stake.still) { if (p.st === 1) emit('stakeCancel', null, t); p.st = 2; } else if (e >= cfg.stake.set) { p.st = 2; emit('stake', { x: p.x0, y: p.y0 }, t); } else if (e >= cfg.stake.show && !p.st) { p.st = 1; emit('stakeShow', { x: p.x0, y: p.y0 }, t); } } }
    if (bell) { const m = Math.hypot(...(s.stick ?? [0, 0])); if (m > cfg.bell.leave) { leave ||= t; if (t - leave >= cfg.bell.leaveMs) closeBell('bellLeave', t); } else leave = 0; }
    if (bell?.n && t - bell.hit >= (bell.n >= cfg.bell.max ? cfg.bell.last : cfg.bell.commit)) { const n = bell.n; bell = null; leave = 0; emit('toll', { n }, t); }
  }
  const pick = q => ({ x: q.x, y: q.y });
  function reset(t) { for (const id of [...P.keys()]) up(id, t, true); if (bell) closeBell('bellLeave', t); }
  return { down, move, up, tick, reset, hurt: t => { if (bell) closeBell('bellLeave', t); }, get size() { return P.size; } };
}
