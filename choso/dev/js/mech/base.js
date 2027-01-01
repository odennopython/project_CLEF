// 仕掛けの土台：体への力・形・噴煙・音・気配。種類ごとの働きは同じ階層の他のファイルにある
import { THREE, ATMOS, FOG, G, triMat, layerNeed } from '../engine.js';
import { SHEET, SHEETOK, CELL, FOUR, HI, LIT, MIRU, OMOSA } from '../kemuri.js';
import { HAT } from '../terrain.js';
export { THREE };
const V3 = THREE.Vector3;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, sm = k => (k = clamp(k), k * k * (3 - 2 * k)), PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export let C = null, W = null;
// いまのコマの状態。T 時計／k 仕掛けの潮(0..1、11秒で追う)／hi 満ち潮か／turned 潮が変わったコマだけ ±1／B 動く体（主人公が先頭）／hit 当たりの出来事
export const X = { dt: 0, T: 0, k: 0, hi: false, turned: 0, tideT: -99, B: [], hit: [], nh: 0, site: null };
export const bind = c => { C = c; W = c.W; };
export const world = w => { W = w; };
export const flags = {}; // 拠点をまたぐ印：hush 噴気を止める向き／dune 砂丘の抜け口／nest 巣箱を塞いだ

// ---------- 記録 ----------
export const missing = new Map(), parts = new Map(); // 知らない型・壊れたデータ／代わりの形で済ませている部品
export function miss(k, at, why) { const q = `${k}＠${at}`; if (missing.has(q)) return; missing.set(q, String(why?.message ?? why)); console.error('仕掛けを動かせない', k, at, why); }
const local = {}; export const mem = M => { const all = C.G?.mech ?? local; return all[M.id] ??= {}; }; // 戻らない物（保存に残る）
export const keep = () => C.G?.save?.();
// 仕掛けで開いた扉は、保存に残して次に来た時も開けておく
export const openGate = g => { if (!g || g.done) return; W.setGate(g, true); if (g.id) { const L = mem({ id: '_扉' }).ids ??= []; if (!L.includes(g.id)) L.push(g.id); keep(); } }, reopen = () => { for (const id of mem({ id: '_扉' }).ids ?? []) { const g = W.gates?.find(g => g.id === id); if (g && !g.done) W.setGate(g, true); } };
const rest = new Map(); export const st = M => { let q = rest.get(M.id); if (!q) rest.set(M.id, q = {}); return q; }; // 休むまで残る物
export const forget = () => rest.clear();

// ---------- 場所 ----------
export const rot = (M, x, z, o) => { o.x = M.x + x * M.c + z * M.s; o.z = M.z - x * M.s + z * M.c; return o; };
export const lx = (M, x, z) => (x - M.x) * M.c - (z - M.z) * M.s, lz = (M, x, z) => (x - M.x) * M.s + (z - M.z) * M.c;
export const inside = (M, x, z, pad = 0) => { if (M.w) return Math.abs(lx(M, x, z)) < M.w + pad && Math.abs(lz(M, x, z)) < M.l + pad; const X0 = x - M.x, Z0 = z - M.z, r = M.r + pad; return X0 * X0 + Z0 * Z0 < r * r; };
export const under = (x, z, y) => W.ground(x, z, y ?? W.raw(x, z) + 1);
export const on = v => v !== 'yamu' && (v === undefined || v === 'both' || v === true || typeof v === 'number' || (v === 'high') === X.hi); // 'yamu' は、葬った後に止んだ物（ato.js）
export const dist = (b, x, z) => Math.hypot(b.pos.x - x, b.pos.z - z);
export const mass = b => b === C.P ? 1 : b.mass ?? (b.boss ? 5 : b.kind === 'giant' ? 5 : b.kind === 'elite' ? 2.2 : clamp((b.r ?? .36) / .36, .6, 6));
export const heavyBody = b => b !== C.P && (b.boss || mass(b) >= 3 || (b.r ?? 0) > .8);

// ---------- 体への力 ----------
// 風や流れ：毎秒 vx,vz で運ぶ。重い体ほど動かない
export function shove(b, vx, vz) { const m = b === C.P ? 1 : 1 / Math.max(.6, mass(b)), k = X.dt * m; const q = b === C.P && C.mount ? C.mount.pos : b.pos; W.move(q, vx * k, vz * k, b.r); if (q !== b.pos) { b.pos.x = q.x; b.pos.z = q.z; } }
// 一度きりの突き飛ばし
export function knock(b, x, z, m) { const n = C.P === b ? 1 : 1 / mass(b), l = Math.hypot(x, z) || 1; jump(b, 3.2, x / l * m * 2.2 * n, z / l * m * 2.2 * n); }
// 足を取る：いまのコマに動いた分を k だけ引き戻す
export function drag(b, k) { if (b.mx === undefined || b.air) return; const x = b.mx + (b.pos.x - b.mx) * (1 - k), z = b.mz + (b.pos.z - b.mz) * (1 - k); b.pos.x = x; b.pos.z = z; }
// 宙へ出す。b.air の間は go() が高さに触らないので、ここで落とす
const flying = [], pool = []; export const airborne = flying;
export function jump(b, vy, vx = 0, vz = 0, o) { if (b === C.P && C.mount) return null; let q = b.fl8; if (b.air && !q) return null; if (!q) { q = pool.pop() ?? {}; q.b = b; q.dm = 0; q.path = null; flying.push(q); b.fl8 = q; q.top = q.y0 = b.pos.y; } q.vy = vy; q.vx = vx; q.vz = vz; q.g = o?.g ?? 20; q.t = 0; q.fall = o?.fall ?? 0; q.end = o?.end ?? null; b.air = 1; return q; }
export const high = h => Math.sqrt(40 * Math.max(.05, h)); // その高さまで届く初速
// 道に沿って運ぶ（綱・籠・舟）。p は世界座標の点の列 [x,y,z]。終わりに end を呼び、手を放す
export function carry(b, p, sec, o) { const q = jump(b, 0, 0, 0, o); if (!q) return null; q.path = p; q.sec = sec; q.v = o?.vert ?? 1; return q; }
export function release(b, vy = 0) { const q = b.fl8; if (q?.path) { q.path = null; q.vy = vy; q.vx = q.px ?? 0; q.vz = q.pz ?? 0; } }
const pt = { x: 0, y: 0, z: 0 };
export function along(p, u, o) { const n = p.length - 1; let L = 0; for (let i = 0; i < n; i++) L += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1], p[i + 1][2] - p[i][2]); let d = clamp(u) * L; for (let i = 0; i < n; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d <= l || i === n - 1) { const k = l ? clamp(d / l) : 1; o.x = a[0] + (b[0] - a[0]) * k; o.y = a[1] + (b[1] - a[1]) * k; o.z = a[2] + (b[2] - a[2]) * k; return o; } d -= l; } return o; }
export function fly(dt) {
  for (let i = flying.length - 1; i >= 0; i--) {
    const q = flying[i], b = q.b, p = b.pos; q.t += dt; if (b.dead && q.path) q.path = null;
    if (q.path) { const u = q.t / q.sec; along(q.path, sm(u), pt); if (dt > 1e-5) { q.px = clamp((pt.x - p.x) / dt, -14, 14); q.pz = clamp((pt.z - p.z) / dt, -14, 14); } p.x = pt.x; p.z = pt.z; p.y = pt.y; b.yv = 0; if (b.fy !== undefined) b.fy = pt.y; /* 綱で運ばれて下りた高さは、落ちた高さに数えない */ if (u >= 1) { q.path = null; q.vy = 0; q.vx = q.px * .3; q.vz = q.pz * .3; } continue; }
    q.vy = Math.max(-26, q.vy - q.g * dt); p.y += q.vy * dt; q.top = Math.max(q.top, p.y); if (q.vx || q.vz) { W.move(p, q.vx * dt, q.vz * dt, b.r); const k = Math.exp(-.5 * dt); q.vx *= k; q.vz *= k; }
    const g = W.ground(p.x, p.z, p.y - .45), wet = W.waterLevel(p.x, p.z); if (q.vy > 0 && p.y > g + .02) continue;
    if (p.y <= g + .02) { p.y = g; const h = q.top - g; land(i, b); if (wet - g > .3) C.splash(p, 18, 1.4); else C.dust(p, h > 3 ? 14 : 6, h > 3 ? 1.1 : .7); snd('step/land', p, { dB: h > 3 ? 4 : -2, pri: 6, ref: 5 }); const dm = q.fall || (b !== C.P && h > 4.5 ? (h - 4.5) * 9 : 0); if (dm && !b.dead) wound(b, dm, 50, p); q.end?.(b, h); }
  }
}
function land(i, b) { const q = flying[i]; if (b === C.P && b.fy !== undefined && q.y0 !== undefined) b.fy = Math.min(b.fy, q.y0); /* 仕掛けに持ち上げられた分では傷まない。飛び立った所より下へ落ちた分だけ */ flying.splice(i, 1); b.air = 0; b.yv = 0; b.fl8 = null; q.b = null; pool.push(q); }
export const ground0 = () => { while (flying.length) land(flying.length - 1, flying[flying.length - 1].b); };
// 動けなくする（埋まる・縛られる）。体の時計だけを止め、足もとを深く沈める
const held = []; export function hold(b, sec, deep = 0) { if (!b.boss || deep) { if (b !== C.P && !b.boss && !b.hd8 && !b.dead) { b.aggro = 1; b.play?.('s_hurt'); } let q = b.hd8; if (!q) { q = { b, t: 0, deep, y: 0 }; b.hd8 = q; held.push(q); } q.t = Math.max(q.t, b.boss ? Math.min(sec, 2.5) : b === C.P ? Math.min(sec, 1.6) : sec); q.deep = Math.max(q.deep, deep); q.age = 0; } }
export function holding(dt) { for (let i = held.length - 1; i >= 0; i--) { const q = held[i], b = q.b; q.t -= dt; q.age += dt; if (q.t <= 0 || b.dead) { b.hd8 = null; if (b !== C.P && !b.boss) b.open = 0; held.splice(i, 1); if (!b.dead && q.deep) C.dust(b.pos, 10, .8); continue; } if (q.age > .22 || b === C.P) { b.hs = Math.max(b.hs ?? 0, .05); if (b !== C.P && !b.boss) b.open = 1; } if (q.deep && !b.air) { q.y += (q.deep - q.y) * Math.min(1, dt * 9); b.pos.y = W.ground(b.pos.x, b.pos.z, b.pos.y + 1) - q.y; } } }
export const unhold = () => { for (const q of held) q.b.hd8 = null; held.length = 0; };
// 傷。主人公は hurtMe（前転の無敵が効く）、敵は体力と体勢を直に減らし、倒れる時だけ本体の倒し方を通す
const at = new V3(), from = { x: 0, y: 0, z: 0 };
export function wound(b, dm, ps, p) {
  if (b.dead) return 0; if (b === C.P) { from.x = p.x + (p.x === b.pos.x && p.z === b.pos.z ? 1e-3 : 0); from.z = p.z; from.y = p.y ?? b.pos.y; return C.hurtMe(dm, ps, from, ps >= 60); }
  b.wd8 = X.T + 8; at.set(b.pos.x, b.pos.y + (b.h ?? 1.7) * .6, b.pos.z); dm *= 1.15; if (b.hp - dm <= 0) { (C.envFoe ?? C.hurtFoe)(b, dm + 1, 0, at, 0); return 1; } b.hp -= dm; b.shown = C.T; if (dist(b, C.P.pos.x, C.P.pos.z) < 40) C.ichor(at, null, 8);
  if (!b.boss) { b.poise = (b.poise ?? 20) - ps; b.pzT = C.T; if (b.poise <= 0 || !b.c?.hit) { if (b.poise <= 0) b.poise = b.pz; if (!b.hd8) b.play?.('s_hurt'); } } else if (ps >= 60) { b.poise -= ps * .5; if (b.poise <= 0 && !b.open) (C.envFoe ?? C.hurtFoe)(b, 1, 99, at, 0); } return 1;
}
/** そこに住む者（持ち場が中）は、土地の害を受けない。遊び手から 40m より遠い、気づいていない者も同じ。遊び手の居ない間に、敵が勝手に減らないように。押し込まれた者と、追って入った者には効く */
export const sumu = (M, b) => b !== C.P && !b.pushed && (!!b.home && inside(M, b.home.x, b.home.z, 1.5) || !b.aggro && dist(b, C.P.pos.x, C.P.pos.z) > 40);
/** まだ遊び手に気づいておらず、誰にも押されていない敵。ひとりでに動く仕掛けは、この者を傷めない（遊び手の居ない間に、敵が勝手に減らないように） */
export const shiran = b => b !== C.P && !b.aggro && !b.pushed && !(b.wd8 > X.T);
// 焼ける・溺れる・毒：毎秒 v。気づいていない敵には、遊び手の仕掛けで傷ついた後（8秒）の他は効かない。止めを刺すときだけ hurtMe を通す
export function sear(b, v) { if (b.dead || b.cool8 > X.T || shiran(b)) return; if (b.cup8) { b.cup8 = 0; b.cool8 = X.T + 8; snd('world/steam', b.pos, { dB: 4 }); return; } if (b !== C.P) { if (b.hp - v * X.dt <= 0) wound(b, 9, 0, b.pos); else { b.hp -= v * X.dt; b.shown = C.T; } return; } if (b.safe > 0 || C.mode && C.mode !== 'play') return; const n = b.hp - v * X.dt; if (n > .5) b.hp = n; else { b.hp = .5; C.hurtMe(9, 0, { x: b.pos.x + .01, y: b.pos.y, z: b.pos.z }, 0); } if (C.R?.fx) C.R.fx.hurt = Math.max(C.R.fx.hurt, .35); }

// ---------- 気配：鳴った所へ敵が見に行く ----------
const drawn = []; export const lures = drawn;
export function noise(x, z, r, sec = 4, y) { let n = 0; for (const f of C.foes) { if (f.dead || f.boss || f.under || f.hid || f.aggro || !f.home || f.hd8) continue; const d = Math.hypot(f.pos.x - x, f.pos.z - z); if (d > r || y !== undefined && Math.abs(f.pos.y - y) > 14) continue; lure(f, x, z, sec); n++; } return n; }
export function lure(f, x, z, sec) { let q = f.lu8; if (!q) { q = { f, hx: f.home.x, hz: f.home.z, hp: f.hp }; f.lu8 = q; drawn.push(q); } const dx = f.pos.x - x, dz = f.pos.z - z, l = Math.hypot(dx, dz) || 1, s = Math.min(l, 1.2 + (f.r ?? .4)); q.tx = x + dx / l * s; q.tz = z + dz / l * s; q.x = x; q.z = z; q.hold = sec; q.t = 0; f.sleep = f.boss ? f.sleep : false; f.home.x = q.tx; f.home.z = q.tz; f.back = 1; }
export function luring(dt) { for (let i = drawn.length - 1; i >= 0; i--) { const q = drawn[i], f = q.f; q.t += dt; const there = !f.back; if (there && f.hp > q.hp && !f.dead) f.hp = q.hp; q.hp = Math.min(q.hp, f.hp); // 見に行っただけで傷は治らない
 if (there) { q.hold -= dt; const a = wrap(Math.atan2(q.x - f.pos.x, q.z - f.pos.z) - f.face); f.face = wrap(f.face + clamp(a, -3 * dt, 3 * dt)); } if (f.aggro || f.dead || q.hold <= 0 || q.t > 22) { f.home.x = q.hx; f.home.z = q.hz; if (!f.aggro && !f.dead) f.back = 1; f.lu8 = null; drawn.splice(i, 1); } } }
export const unlure = () => { for (const q of drawn) { q.f.home.x = q.hx; q.f.home.z = q.hz; q.f.lu8 = null; } drawn.length = 0; };

// ---------- 視線：霧・影・静けさ。world.js の ray が blind(a,b) を先に聞く ----------
// 濃い所 {x,y,z,r|w,l,c,s,h,k}。k は濃さ 0..1
export const murk = new Set(); export const veil = { t: 0, quiet: 1, loud: 1 };
const inMurk = (m, x, y, z) => m.k > .35 && y > m.y - 1.5 && y < m.y + (m.h ?? 4) && inside(m, x, z);
export function blind(a, b) {
  const P = C.P; if (b.x !== P.pos.x || b.z !== P.pos.z || Math.abs(b.y - P.pos.y - 1.4) > .3) return false; if (a.x === b.x && a.z === b.z) return false; const d = Math.hypot(a.x - b.x, a.z - b.z); // 敵の目から主人公への視線だけ
  if (veil.t > C.T && d > 1.6) return true;
  for (const f of C.foes) if (f.pos.x === a.x && f.pos.z === a.z) { if (f.deaf8 > X.T) return true; break; }
  if (veil.quiet !== 1 && d > 4.2 * veil.quiet) for (const f of C.foes) if (f.pos.x === a.x && f.pos.z === a.z) { if (Math.abs(wrap(Math.atan2(b.x - a.x, b.z - a.z) - f.face)) > 1.2) return true; break; } // 背後の気配は、足音の小ささだけ近くへ縮む
  if (!murk.size || d < 2.4) return false; let n = 0; for (let i = 1; i < 12; i++) { const u = i / 12, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u; for (const m of murk) if (inMurk(m, x, y, z)) { n += d / 12 * m.k; break; } } return n > 2.6;
}

// ---------- 音。ctx.A の公開された口だけを使う。素材が届くまでは計算の音で代える ----------
const sp = {}; export function snd(n, p, o) { const A = C.A; if (!A) return; if (A.has && !A.has(n)) { const d = Math.hypot(p.x - C.P.pos.x, p.z - C.P.pos.z), v = Math.max(0, 1 - d / (o?.max ?? 45)) ** 2; if (v > .02) ALT[n.split('/')[1]]?.(A, v * .5); return; } sp.p = { x: p.x, y: p.y ?? C.P.pos.y, z: p.z }; A.play?.(n, Object.assign({ ref: 6, max: 55, pri: 5 }, o, sp)); }
const ALT = { steam: (A, v) => A.noise?.(.9, 2400, 900, v, .7), gust: (A, v) => A.noise?.(1.1, 500, 240, v, .7, 'lowpass'), creak: (A, v) => A.noise?.(.35, 420, 260, v, 5), chain: (A, v) => A.noise?.(.25, 3200, 2400, v, 3), rockfall: (A, v) => A.noise?.(.8, 300, 90, v, .8, 'lowpass'), splash: (A, v) => A.noise?.(.4, 1400, 500, v), wave: (A, v) => A.noise?.(1.2, 600, 200, v, .6, 'lowpass'), slam: (A, v) => A.slam?.(v), ice: (A, v) => A.tone?.(1900, 1400, .2, v * .15), metal_hammer: (A, v) => A.tone?.(660, 640, .6, v * .2), fire: (A, v) => A.noise?.(.5, 900, 500, v * .5), gate_stone: (A, v) => A.slam?.(v), taut: (A, v) => A.tone?.(240, 236, .5, v * .2) };
export const note = (p, f, sec = .5, v = .06, r = 30) => { const d = Math.hypot(p.x - C.P.pos.x, p.z - C.P.pos.z), k = Math.max(0, 1 - d / r); if (k > .02) C.A?.tone?.(f, f * .995, sec, v * k); }; // 節のある音（予兆の三つ鳴り・唸り）

// ---------- 形 ----------
let seed = 1; export const reseed = s => { seed = (Math.abs(s * 7919 | 0) % 2147483646) + 1; }; export const rn = (a = 0, b = 1) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
export const h2 = (x, z) => { const s = Math.sin(x * 12.99 + z * 78.23) * 43758.5; return s - Math.floor(s); }, vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = sm(x - i), g = sm(z - j); return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g); };
// 頂点を貯めて一つの形にする。角ごとに面を分け、法線と陰り（nao）を付ける
export class Shape {
  constructor() { this.p = []; this.a = []; this.i = []; this.b = []; this.nb = 0; this.at = null; } // b：木目のための、長手・幅・何枚めか

  v(x, y, z, a = 1) { const q = this.at; this.p.push(x, y, z); this.a.push(a); q ? this.b.push(q[0], q[1], q[2]) : this.b.push(y, x + z, 0); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  // 面取りをした、わずかに歪んだ板や角材
  board(w, h, l, x, y, z, rx = 0, ry = 0, rz = 0, jit = .03, one = 0) {
    const e = Math.min(w, h, l) * .16, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), q = new V3(), seg = one || Math.max(1, Math.min(5, Math.round(Math.max(w, l) / 1.1))), al = l >= w, H = [w / 2, h / 2, l / 2], J = []; for (let i = 0; i < 12; i++) J.push(rn(-jit, jit));
    const id = ++this.nb, put = (X0, Y0, Z0, ao, n = 1) => { this.at = [al ? Z0 : X0, n === 1 ? (al ? X0 : Z0) : Y0 + (n === (al ? 2 : 0) ? (al ? X0 : Z0) : 0), id]; const t = al ? Z0 / l : X0 / w, k = Math.sin((t + .5) * PI); q.set(X0 + (al ? J[0] * k * 2 : 0), Y0 + J[1] * k * 1.4 + J[2] * t, Z0 + (al ? 0 : J[3] * k * 2)).applyMatrix4(m); return this.v(q.x, q.y, q.z, ao); };
    for (const [n, u, v, s] of [[1, 2, 0, 1], [1, 2, 0, -1], [0, 1, 2, 1], [0, 1, 2, -1], [2, 0, 1, 1], [2, 0, 1, -1]]) { const L = al ? 2 : 0, su = u === L ? seg : 1, sv = v === L ? seg : 1; const row = []; for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) { const c = [0, 0, 0]; c[n] = s * H[n]; c[u] = (i / su * 2 - 1) * (H[u] - e); c[v] = (j / sv * 2 - 1) * (H[v] - e); row.push(put(c[0], c[1], c[2], n === 1 && s < 0 ? .55 : .95, n)); } for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) { const a = row[j * (su + 1) + i], b = row[j * (su + 1) + i + 1], c = row[(j + 1) * (su + 1) + i + 1], d = row[(j + 1) * (su + 1) + i]; s > 0 ? this.quad(a, b, c, d) : this.quad(a, d, c, b); } }
    // 面取り：辺ごとの斜めの帯
    for (const L of [0, 1, 2]) { const U = (L + 1) % 3, V = (L + 2) % 3; for (const su of [-1, 1]) for (const sv of [-1, 1]) { const c = (a, b, t) => { const o = [0, 0, 0]; o[L] = t * (H[L] - e); o[U] = su * (H[U] - a); o[V] = sv * (H[V] - b); return put(o[0], o[1], o[2], .8, 1); }; const a = c(0, e, -1), b = c(e, 0, -1), d = c(e, 0, 1), f = c(0, e, 1); su * sv > 0 ? this.quad(a, b, d, f) : this.quad(a, f, d, b); } }
    this.at = null; return this;
  }
  // 綱・鎖代わりの撚り・棒。pts は [x,y,z] の列
tube(pts, r, n = 6, twist = 0, r1 = r) {
    const id = ++this.nb, T = new V3(), N = new V3(), B = new V3(), L = pts.length, shut = Math.hypot(pts[0][0] - pts[L - 1][0], pts[0][1] - pts[L - 1][1], pts[0][2] - pts[L - 1][2]) < 1e-4; let last = null, len = 0; const cap = (R, k, flip) => { const c = this.v(pts[k][0], pts[k][1], pts[k][2], .8), e = R.map(i => this.v(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2], .8)); for (let i = 0; i < n; i++) flip ? this.i.push(c, e[(i + 1) % n], e[i]) : this.i.push(c, e[i], e[(i + 1) % n]); };
    for (let k = 0; k < L; k++) { // 前の輪の向きを引き継ぐので、曲がっても捩れない
      const a = pts[k ? k - 1 : shut ? L - 2 : 0], b = pts[k < L - 1 ? k + 1 : shut ? 1 : L - 1]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!k) N.set(Math.abs(T.y) > .8 ? 1 : 0, Math.abs(T.y) > .8 ? 0 : 1, 0); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-6) N.set(T.y, -T.x, T.z * .3).addScaledVector(T, -N.dot(T)); N.normalize(); B.crossVectors(T, N); if (k) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2]);
      const ring = [], R = lerp(r, r1, k / (L - 1)); for (let i = 0; i < n; i++) { this.at = [len, Math.abs(i / n * 2 - 1) * PI * r, id]; const t = i / n * PI * 2 + len * twist, q = twist ? R * (1 + .22 * Math.cos(3 * i / n * PI * 2)) : R; ring.push(this.v(pts[k][0] + (N.x * Math.cos(t) + B.x * Math.sin(t)) * q, pts[k][1] + (N.y * Math.cos(t) + B.y * Math.sin(t)) * q, pts[k][2] + (N.z * Math.cos(t) + B.z * Math.sin(t)) * q, .9)); }
      if (last) for (let i = 0; i < n; i++) this.quad(last[i], last[(i + 1) % n], ring[(i + 1) % n], ring[i]); if (!shut && r > .028) { if (!k) cap(ring, 0, true); if (k === L - 1 && r1 > .02) cap(ring, k, false); } last = ring;
    } this.at = null; return this; }
  // 縁の欠けた厚い皮。輪郭 out(角)→[x,z] を中心へ縮めた輪で上面を作り、縁を落とす。amp うねり、crack 割れ目の段
  crust(out, S, K, th, amp = .06, o = {}) {
    const E0 = [], ph = rn(0, 90); let big = 0; for (let i = 0; i < S; i++) { const q = out(i / S * PI * 2); E0.push([q[0], q[1]]); big = Math.max(big, Math.hypot(q[0], q[1])); } const per = big * 6.3 / S, gap = Math.max(per, big / K), wob = i => { const [x, z] = E0[i]; return (o.rag ?? .05) * 1.7 * (vn(x * .55 / gap + ph, z * .55 / gap) * .65 + vn(x * 1.3 / gap, z * 1.3 / gap + ph) * .35); }, E = E0.map(([x, z], i) => [x * (1 - wob(i)), z * (1 - wob(i))]), f1 = Math.min(.55, .30 / gap), f2 = Math.min(1.9, .62 / gap); // うねりは刻みより細かくしない（放射状の折れ目を出さない）
    const hy = (x, z, k) => (vn(x * f1 + 9 + ph, z * f1) - .5) * amp * 2 + (vn(x * f2, z * f2 + 7) - .5) * amp * .7 + (o.dome ?? 0) * (1 - k * k) - (k > .93 ? th * .18 : 0) - (o.sag ?? 0) * (1 - k * k);
    let last = null; const c0 = this.v(0, hy(0, 0, 0), 0, 1); for (let k = 1; k <= K; k++) { const u = k === K ? 1 : k === K - 1 && K > 2 ? .94 : k / (K - (K > 2 ? .6 : 0)), m = u ** 4, ring = E.map(([x, z], i) => { const X0 = lerp(E0[i][0], x, m) * u, Z0 = lerp(E0[i][1], z, m) * u; return this.v(X0, hy(X0, Z0, u), Z0, k === K ? .85 : 1); }); for (let i = 0; i < S; i++) { const j = (i + 1) % S; last ? this.quad(last[i], last[j], ring[j], ring[i]) : this.i.push(c0, ring[j], ring[i]); } last = ring; }
    const a = E.map(([x, z]) => this.v(x, hy(x, z, 1), z, .8)), b = E.map(([x, z], i) => { const f = 1 - .07 - .10 * vn(i * 1.7, 9); return this.v(x * f, -th * (.8 + .4 * vn(i, 2)), z * f, .45); }), d = E.map(([x, z], i) => { const f = 1.01 + .05 * vn(i * 1.3, 5); return this.v(x * f, -th * .42, z * f, .65); }); for (let i = 0; i < S; i++) { const j = (i + 1) % S; this.quad(a[i], a[j], d[j], d[i]); this.quad(d[i], d[j], b[j], b[i]); } const c1 = this.v(0, -th, 0, .4); for (let i = 0; i < S; i++) this.i.push(c1, b[i], b[(i + 1) % S]); return this;
  }
  // でこぼこの塊。n は細かさ
  rock(r, x, y, z, n = 2, sq = .8, tall = 1) { const g = new THREE.IcosahedronGeometry(1, n), P = g.attributes.position, o = this.p.length / 3, s = rn(0, 90), key = new Map(); for (let i = 0; i < P.count; i++) { const X0 = P.getX(i), Y0 = P.getY(i), Z0 = P.getZ(i), id = `${X0.toFixed(3)},${Y0.toFixed(3)},${Z0.toFixed(3)}`; let q = key.get(id); if (q === undefined) { const m = 1 + (vn(X0 * 1.7 + s, Z0 * 1.7 + Y0 * 2.1) - .5) * .7 + (vn(X0 * 4 + s, Y0 * 4 + Z0 * 3) - .5) * .22, c = Math.max(-sq, Math.min(sq, Y0)); q = this.v(x + X0 * m * r, y + c * m * r * tall, z + Z0 * m * r, .6 + .4 * clamp(Y0 + .6)); key.set(id, q); } this.i.push(q); } g.dispose(); return this; }
  done() {
    const n = this.p.length / 3, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setIndex(n > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeVertexNormals(); const N = g.attributes.normal, a = new Int8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = N.getX(i) * 126; a[i * 4 + 1] = N.getY(i) * 126; a[i * 4 + 2] = N.getZ(i) * 126; a[i * 4 + 3] = this.a[i] * 120; } g.setAttribute('nao', new THREE.BufferAttribute(a, 4, true)); if (this.nb) g.setAttribute('bu', new THREE.BufferAttribute(new Float32Array(this.b), 3)); g.computeBoundingSphere(); g.own = 1; return g;
  }
}
export const oval = r => t => [Math.cos(t) * r, Math.sin(t) * r], slab = (w, l) => t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)), m = Math.pow(Math.abs(c) ** 9 + Math.abs(s) ** 9, -1 / 9); return [c * lerp(k, m, .8) * w, s * lerp(k, m, .8) * l]; };
export const outline = M => M.w ? slab(M.w, M.l) : oval(M.r), segs = M => { const p = M.w ? (M.w + M.l) * 4 : M.r * 6.3; return Math.round(clamp(p / .75, 20, 150)); };
// 板敷きの床：根太と、反った板の列と、結んだ綱
// 板の床：幅の揃わない板。隙間は細く、時々だけ広い（揃った隙間は、遠目に破線に見える）
//  広い床は、一枚を 4〜7m で継ぎ、継ぎ目を隣とずらす。見えるのは上だけなので、上の面と縁の落ち込みだけを作り、下は一枚の暗い受け板で済ませる
export function deckGeo(w, l, o = {}) {
  const S = new Shape(), cut = w * 2 > 7; for (let z = -l; z < l - .03;) { let p = Math.min(rn(.27, .42), l - z); if (l - z - p < .16) p = l - z; const gap = rn(0, 1) < .10 ? rn(.016, .030) : rn(.002, .006), X1 = w * rn(.96, 1.02); let x = -w * rn(.96, 1.02);
    if (!cut) S.board(X1 - x, .07, p - gap * 2 - .008, (x + X1) / 2, -.035 + rn(-.004, .004), z + p / 2, 0, rn(-.010, .010), rn(-.006, .006), .003);
    else for (let L = rn(1.6, 6.6); x < X1 - .02; L = rn(4, 7)) { if (x + L > X1 - 1.5) L = X1 - x; const y = rn(-.006, .001), a = x + .003, b = x + L - .003, c = z + gap / 2, d = z + p - gap / 2, e = .014, id = ++S.nb, q = (X, Y, Z, A) => { S.at = [X - x, Z - c, id]; return S.v(X, Y, Z, A); }, T = [q(a + e, y, c + e, .95), q(a + e, y, d - e, .95), q(b - e, y, d - e, .95), q(b - e, y, c + e, .95)], B = [q(a, y - .03, c, .05), q(a, y - .03, d, .05), q(b, y - .03, d, .05), q(b, y - .03, c, .05)]; S.quad(T[0], T[1], T[2], T[3]); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; S.quad(T[k], B[k], B[n], T[n]); } S.at = null; x += L; }
    z += p; }
  if (cut) { S.board(w * 1.97, .05, l * 1.99, 0, -.058, 0, 0, 0, 0, .002); for (const k of [-1, 1]) S.board(.05, .16, l * 2, k * w * .985, -.09, 0, 0, 0, 0, .004); }
  for (const q of o.beams ?? [-.72, 0, .72]) S.board(.16, .2, l * 1.96, q * w, -.17, 0, 0, 0, 0, .02); for (const z of [-.8, .8]) S.board(w * 1.96, .14, .16, 0, -.3, z * l, 0, 0, 0, .02);
  const dn = S.done.bind(S); S.done = () => { const g = dn(), N = g.attributes.normal, A = g.attributes.nao, P = g.attributes.position; for (let i = 0; i < N.count; i++) if (P.getY(i) > -.05 && N.getY(i) > .15) { const e = !cut && N.getY(i) < .95; N.setXYZ(i, 0, 1, 0); A.setXYZW(i, 0, 1, 0, e ? .12 : A.getW(i)); } return g; /* 角の斜面も床と同じ明るさに。別の向きに光らせると、遠目に黒い点線になる */ }; return S; }
export const catenary = (a, b, sag, n = 12) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n; o.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - sag * 4 * u * (1 - u), lerp(a[2], b[2], u)]); } return o; };

// 質感。kit の材料表と同じ三方向貼り。表に無い物だけここで作る
// 板と丸太の材。目は一本ごとの長手に通り、一枚ごとに濃さと目の位置が違う（世界の向きで貼ると、床一面が一枚の敷物に見える）
const ITA = () => { const m = triMat('wood', 1, { tint: [1.42, 1.34, 1.24], bump: .85 }), b0 = m.onBeforeCompile, sw = (s, a, b) => { if (!s.includes(a)) console.warn('板の材：式の形が変わった', a.slice(0, 40)); return s.replace(a, b); }; m.onBeforeCompile = s => { b0(s); s.vertexShader = sw(sw(s.vertexShader, '#include <common>', '#include <common>\nattribute vec3 bu; varying vec3 vB; flat varying float vId;'), 'vOP=position*sc*scl;', 'vOP=position*sc*scl; vB=bu; vId=bu.z;');
  let f = sw(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vB; flat varying float vId; /* 板の番号。補間すると丸めの差で乱数の種が変わり、小さな黒い四角になる */'); f = sw(f, 'diffuseColor.rgb*=(texture(tC', 'float iH=fract(sin(vId*12.9898)*43758.5453), iG=fract(iH*37.7); vec2 iU=vec2(vB.y*.52+iH*5.3,vB.x*.21+iG*3.1); ux=uy=uz=iU; diffuseColor.rgb*=vId>0.?mix(vec3(.46,.47,.50),vec3(1.22,1.14,1.03),iH*.7+iG*.3):vec3(1.); diffuseColor.rgb*=(texture(tC');
  f = sw(f, 'normal=normalize(vNM*(oN+dn*bmp*(1.-gSn*.8)));', '{ vec3 N9=normalize(vNM*oN), q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition), a0=cross(q1,N9), a1=cross(N9,q0); vec2 s0=dFdx(iU), s1=dFdy(iU), n9=(texture(tN,vec3(iU,lay)).rg*2.-1.)*bmp*(1.-gSn*.8); vec3 T9=a0*s0.x+a1*s1.x, B9=a0*s0.y+a1*s1.y; float d9=max(dot(T9,T9),dot(B9,B9)); float k9=d9>0.?inversesqrt(d9):0.; normal=normalize(N9+(T9*n9.x+B9*n9.y)*k9); }'); s.fragmentShader = f; }; m.customProgramCacheKey = () => 'tri-ita'; return m; };
const own = {}; const OWN = { nunoaka: () => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(.17, .014, .011), roughness: .95, side: THREE.DoubleSide }); return m; }, plank: ITA, wood: ITA, plank_t: () => triMat('wood', .55, { tint: [1.42, 1.34, 1.24], bump: .9 }), glass: () => triMat('ice', .09, { tint: [.20, .27, .25], bump: .22, metal: .15 }), softglass: () => triMat('ice', .16, { tint: [.62, .30, .12], bump: .5 }), ash: () => triMat('blacksand', .4, { tint: [2.1, 2.05, 1.95], bump: .7 }), skinhide: () => triMat('peat', .5, { tint: [.8, .82, .72], bump: .8 }), hide: () => triMat('cloth', .5, { tint: [.42, .34, .27], bump: 1 }), kelp: () => triMat('thatch', .6, { tint: [.34, .42, .16], bump: .7 }), sand: () => triMat('blacksand', .35, { tint: [1.7, 1.5, 1.25] }), shell: () => triMat('bone', .7, { tint: [1.02, .98, .92], bump: .8 }), moss: () => triMat('turf', .5, { bump: 1.1 }), mud: () => triMat('mud', .4, { bump: 1 }), dull: () => triMat('iron', .8, { metal: .6, bump: .7, tint: [.8, .78, .74] }) };
const ALIAS = { slag: 'basalt', stone: 'stone', iron: 'iron', metal: 'iron', rope: 'thatch', plank: 'plank', wood: 'plank', cloth: 'cloth' };
export const mat = k => own[k] ??= (OWN[k] ? OWN[k]() : W.kmat(ALIAS[k] ?? k));
export const mesh = (M, g, m, o = {}) => { const q = new THREE.Mesh(g, typeof m === 'string' ? mat(m === 'plank' && !g.attributes?.bu ? 'plank_t' : m) : m); q.castShadow = o.cast ?? true; q.receiveShadow = true; q.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); if (o.a) q.rotation.y = o.a; (o.to ?? M.g).add(q); return q; };
// kit の部品を取り寄せて置く。届くまでは空の入れ物が動く
export function piece(M, name, x = 0, y = 0, z = 0, a = 0, s = 1, o = {}) {
  const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(o.rx ?? 0, a, o.rz ?? 0, 'YXZ'); h.scale.setScalar(s); (o.to ?? M.g).add(h); const env = W.env, lz_ = env.lazy;
  (async () => { try { if (!env[name] && lz_?.has(name)) await lz_.need(name); const e = env[name]; if (!e) throw Error('部品が無い'); await Promise.all((e.mats ?? [e.mat]).map(k => W.idx?.materials?.[k]).map(q => q?.uvtex ?? q?.scan).filter(Boolean).map(layerNeed)); if (M.gone) return; const q = new THREE.Mesh(e.g, o.mat ? mat(o.mat) : W.matOf(e, name)); q.castShadow = o.cast ?? true; q.receiveShadow = true; h.add(q); o.ready?.(q); } catch (e) { sub(name, M, e.message); } })(); return h;
}
export const sub = (name, M, why = '代わりの形で動かしている') => { const q = parts.get(name); if (q) { if (!q.at.includes(M.site?.id)) q.at.push(M.site?.id); } else parts.set(name, { why, at: [M.site?.id] }); };
export function drop3(g) { g.traverse(o => { if (o.geometry?.own) o.geometry.dispose(); if (o.material?.own) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); g.removeFromParent(); }

// ---------- 噴煙・砂・火・霧：一枚の板を並べ、動きは全部 GPU で決める ----------
const quads = new Map(); function quad(n) { let g = quads.get(n); if (g) return g; g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4), k = seed; reseed(n + 3); for (let i = 0; i < n * 4; i++) s[i] = rn(); seed = k; g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n; quads.set(n, g); return g; }
// 絵の種類 MODE：0 煙・湯気・砂・霧（日と空と灯で照らす） 1 炎（その場で燃える） 2 水 3 粒（塵・火の粉・泡）
//   出るのは ton より後に生まれた物だけ、止まった後（toff）は新しく生まれず、残りが流れて消える：立ち上がりの先端と、引きが形で見える
//   bd：当たる範囲の半径。見える煙を、この円の内と縁いっぱいに収める（0 は縛らない）
//   ugo：動きの型 0 ふつう 1 昇れる湯気（途切れず、ゆっくり回りながら同じ太さで昇る） 2 焼ける噴気（塊で断続に、低く鋭く吹き出して地を這う）
const PV = () => `
#ifndef MODE
#define MODE 0
#define HOSO 0.
#endif
attribute vec4 seed; uniform float t,k,rate,grav,ton,toff,bd,ugo,uKo,yuka,uKeep; uniform vec2 bc; uniform vec3 D,E; uniform vec2 S,R; uniform float maru; varying vec2 v; varying float a,sd,lf,fr; varying vec3 w; flat varying vec3 vS,vU,vA,vL,vM,vF0,vF1; varying float vh; varying vec3 vW;
${HAT}
${LIT()}
 void main(){ float rr=rate*(.8+.4*seed.w), ph=ugo>1.5?floor(seed.x*5.)*.2+seed.x*.05:seed.x*7., u=fract(t*rr+ph), tb=t-u/rr; lf=u; sd=seed.y*31.; vec3 o; if(maru>.5){ float an=seed.y*6.2832, q=sqrt(seed.z); o=vec3(cos(an)*E.x*q,E.y*seed.w,sin(an)*E.x*q); } else o=(seed.yzw*2.-1.)*(ugo<-.5&&uKo>.5?max(E-vec3(S.y*.2,0.,S.y*.2),E*.15):E);
  vec3 dr=normalize(vec3(fract(seed.x*13.7)-.5,(fract(seed.z*7.3)-.5)*.6,fract(seed.w*17.1)-.5)+1e-4); float h=1.-pow(1.-u,1.6), s=mix(S.x,S.y,sqrt(u))*(.7+.6*seed.w); vec3 p=o+D*h*(.75+.5*seed.z)+dr*mix(R.x,R.y,u); p.y-=grav*u*u; vec3 vel=D*(1.6*pow(1.-u,.6))-vec3(0.,2.*grav*u,0.);
#if MODE==0
  if(uKo>.5) s*=1.45;
  if(ugo>.5&&ugo<1.5){ float an=seed.y*6.2832+u*4.6+t*.35, q=bd*(.28+.34*seed.z)*smoothstep(0.,.10,u+.02); p=vec3(cos(an)*q,D.y*pow(u,.8)*1.02,sin(an)*q)+vec3(D.x,0.,D.z)*u*u; s=min(s,bd*.62); }
  if(ugo>1.5){ float an=seed.y*6.2832, q=pow(u,.40); bool lo=seed.z<.55; /* 半分は地を這って縁まで、半分は斜めに噴く */ p=lo?vec3(cos(an)*bd*.86*q,.12+.35*u,sin(an)*bd*.86*q):vec3(cos(an)*bd*.42*q,D.y*q*(.5+.5*seed.w),sin(an)*bd*.42*q); s=bd*mix(.16,.42,q); }
#endif
  if(bd>0.&&ugo<.5){ s=min(s,bd*.8); vec2 q=p.xz-bc; float l=length(q), m=max(0.,bd-s*.55); if(l>m) p.xz=bc+q*m/max(l,1e-4); }
#if MODE==1
  if(uKo>.5){ float hh=max(S.y*.75,abs(D.y)*.62)*(.62+.6*seed.w); p=o+vec3(D.x,0.,D.z)*.10*h; p.y+=hh*.66; s=hh; }
#endif
  w=(modelMatrix*vec4(p,1.)).xyz; vel=mat3(modelMatrix)*vel;
  a=smoothstep(0.,.10,u)*smoothstep(1.,.55,u)*step(ton,tb)*step(tb,toff)*smoothstep(0.,.12,k-fract(seed.x*5.31)*.88);
#if MODE==1
  if(uKo>.5) a=smoothstep(0.,.12,u)*smoothstep(1.,.80,u)*smoothstep(0.,.12,k-fract(seed.x*5.31)*.88)*step(fract(seed.x*9.7),.42);
#endif
  if(t>toff) a*=mix(.20,1.,smoothstep(.45,0.,t-toff)); // 止まれば、すぐ薄くなる（残りの煙を、危ない物に見せない）
  a*=clamp((uKeep-fract(seed.x*3.71))*6.+1.,0.,1.);
  v=position.xy; vec4 m=viewMatrix*vec4(w,1.); vec2 c=position.xy, ax=vec2(1.,0.); vec3 vv=mat3(viewMatrix)*vel; float fl=seed.x>.5?-1.:1.; fr=0.;
#if MODE==0
  { float an=uKo>.5?
#ifdef MORO
 seed.y*6.28+(seed.z-.5)*u*.8
#else
 (seed.y-.5)*1.1+(seed.z-.5)*u*.8
#endif
 :seed.y*6.28+(seed.z-.5)*u*2.; ax=vec2(cos(an),sin(an)); vec2 st=vec2(1.); if(uKo>.5){ float l=length(vv.xy), f=smoothstep(2.5,9.,l)*.9; if(f>.01){ ax=normalize(mix(ax,vec2(vv.y,-vv.x)/max(l,1e-3),f)); st.y=1.+f*1.1; } } c=ax*c.x*st.x+vec2(-ax.y,ax.x)*c.y*st.y; fr=pow(u,.85)*63.; v.x*=fl; }
#elif MODE==1
  { fr=mod(t*27.*(.85+.3*seed.w)+seed.x*640.,64.); v.x*=fl; if(uKo<.5){ float an=seed.y*6.28; c=mat2(cos(an),sin(an),-sin(an),cos(an))*c; } }
#elif MODE==2
  if(uKo>.5){ float l=length(vv.xy); fl=vv.x<0.?-1.:1.; ax=l>.05?vv.xy/l*fl:vec2(1.,0.); s*=2.1; c=ax*c.x+vec2(-ax.y,ax.x)*c.y; v.x*=fl; fr=32.+u*24.+4.*seed.w; } else c.y*=1.9;
#else
  { float l=length(vv.xy); if(l>.3&&HOSO>.5){ ax=vv.xy/l; float e=clamp(l*.05/max(s,.004),1.,7.); s*=.5; c=ax*c.x*e+vec2(-ax.y,ax.x)*c.y; } }
#endif
  m.xy+=c*s; vW=cameraPosition+m.xyz*mat3(viewMatrix); { float g=hAt(w.xz), f=modelMatrix[3].y+yuka; if(f>g&&w.y>f-.4) g=f; /* 組んだ床の上ならその床、崖の外へ出た物は下の地面 */ vh=(vW.y-g+.02)/clamp(s*.8,.12,
#ifdef MORO
 1.4
#else
 .45
#endif
 ); } a*=smoothstep(.3+s*.5,1.4+s*1.3,-m.z);
#if MODE==0
  a*=mix(ugo>1.5?.55:.28,1.,smoothstep(2.,8.,-m.z)); /* カメラに近い板ほど薄く：綱・釦・足もとを隠さない */
#endif
  gl_Position=projectionMatrix*m; if(a<.004) gl_Position=vec4(2.,2.,2.,1.);
#if MODE<3
  { vec4 z=projectionMatrix*vec4(m.xy,m.z+min(s*.45,-m.z*.3),1.); gl_Position.z=z.z/z.w*gl_Position.w; }
#endif
  vec3 f0=applyFog(vec3(0.),w); vF0=f0; vF1=max(applyFog(vec3(1.),w)-f0,vec3(0.)); vS=vU=vA=vec3(0.); vL=vM=vec3(0.,1.,0.);
#if MODE==0||MODE==2
  { vec3 dL=vec3(0.); float bw=1e-4; for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-w; float q=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w))*dot(uLC[i],vec3(.4)); dL+=normalize(d+1e-3)*q; bw+=q; } dL=bw>.001?normalize(dL+vec3(0.,1e-3,0.)):vec3(0.,1.,0.); vS=hiFx()*sunVis(w,vec3(0.,1.,0.)); vU=giLight(w,vec3(0.,1.,0.),vec3(0.,1.,0.))*.318; vA=lampLight(w,dL); mat3 V=mat3(viewMatrix); vec3 q=V*SUN, b=V*dL; mat2 M2=mat2(ax.x,-ax.y,ax.y,ax.x); q.xy=M2*q.xy; b.xy=M2*b.xy; q.x*=fl; b.x*=fl; vL=q; vM=b; }
#endif
 }`;
const PF = `
#ifndef MODE
#define MODE 0
#define HOSO 0.
#endif
varying vec2 v; varying float a,sd,lf,fr; varying vec3 w; flat varying vec3 vS,vU,vA,vL,vM,vF0,vF1; varying float vh; varying vec3 vW; uniform vec4 uBl[8]; ${MIRU} uniform vec3 col,hot; uniform float t,al,hard,uKo,ugo; uniform highp sampler2DArray uK; ${ATMOS} ${CELL} ${FOUR} ${HI} vec4 cellM(vec2 u,float f){ vec3 p=vec3((mod(f,8.)+u.x)/8.,1.-(floor(f/8.)+1.-u.y)/8.,0.); return vec4(texture(uK,p,3.).rg,texture(uK,p+vec3(0.,0.,1.),3.).rg); } /* 大きな霧：ぼけた段を読む */ void main(){ if(a<=.003) discard;
#if MODE<3
 if(uKo>.5){ float f0=floor(fr); vec2 u=v*.5+.5;
#if MODE==1
  vec4 q=mix(cell(u,1.,f0),cell(u,1.,mod(f0+1.,64.)),fr-f0); if(q.r<.004) discard; float h=q.g*q.r; gl_FragColor=vec4(hiC(h)*(hot/vec3(5.5,2.,.45))*2.4*vF1*a,q.r*.34*a*al); return;
#elif MODE==2
  vec4 q=mix(cell(u,3.,f0),cell(u,3.,min(f0+1.,63.)),fr-f0); vec3 c=vec3(.60,.64,.66)*(vS*four(q,vL)*.42+vA*.4+vU*(.35+.65*q.a))+vS*.05*smoothstep(.62,.95,max(q.a,max(q.g,q.b))); float o=q.r*a*min(1.,al*1.5)*smoothstep(0.,.6,vh); if(o<.004) discard; gl_FragColor=vec4((c*vF1+vF0)*o,o); return;
#else
  
#ifdef MORO
  vec4 q=mix(cellM(u,f0),cellM(u,min(f0+1.,63.)),fr-f0);
#else
  vec4 q=mix(cell(u,0.,f0),cell(u,0.,min(f0+1.,63.)),fr-f0);
#endif
  float o=clamp(q.r*1.25*al*a*1.5,0.,1.)*smoothstep(0.,1.,vh);
#ifdef MORO
  { float e9=max(0.,1.-dot(v,v)); o*=e9*(.4+.6*e9); } /* 大きな霧：コマ絵は頭の丸い煙の柱なので、胴の脇が縦の線に見えた（虫の表 M-10）。まわりほど薄く、向きは全周へばらす */
#endif
  if(o<.004) discard; o*=miru(vW,.6); float f1=four(q,vL); vec3 c=col*(vS*f1*mix(.30,1.0,f1)*.29+vA*four(q,vM)*.42+vU*(.13+.60*max(q.a,max(q.g,q.b)))); if(hot.r>0.){ float g=pow(max(0.,1.-lf*1.15),1.9)*q.r; c+=hot*g*(.10+1.3*q.g*q.g); } /* 焼ける噴気：生まれたてだけが内から光る */ gl_FragColor=vec4((c*vF1+vF0)*o,o); return;
#endif
 }
#endif
 float r=1.-dot(v,v); if(r<=0.) discard; float n=vn(v*1.9+sd+vec2(0.,-t*.35))*.6+vn(v*4.6-sd+t*.2)*.4; float f=mix(smoothstep(.25,.85,n*(.45+r))*r,smoothstep(0.,.35,r),hard); vec3 d=normalize(w-cameraPosition); vec3 c=col*(.55+.5*n)*(.8+.35*max(dot(d,SUN),0.)); c+=hot*pow(max(0.,1.-lf),2.)*(.4+n); float o=clamp(f*al*a,0.,1.)*smoothstep(0.,1.,vh+hard);
#if MODE==0
 o*=miru(vW,.6);
#endif
 gl_FragColor=vec4((c*vF1+vF0)*o,o); }`;
const KIND = { // 板の数, 色, 濃さ, 大きさ, 散り, 速さ
  steam: { n: 34, col: [.72, .75, .76], al: .5, S: [.35, 1.7], R: [.05, .9], rate: .9 }, hot: { n: 40, col: [.50, .46, .42], hot: [2.6, .9, .22], al: .55, S: [.3, 1.5], R: [.05, .8], rate: 1.0 }, fire: { n: 30, col: [.10, .07, .05], hot: [5.5, 2.0, .45], al: .75, S: [.35, .9], R: [0, .35], rate: 1.3 }, smoke: { n: 24, col: [.12, .115, .11], al: .55, S: [.5, 2.4], R: [.1, 1.2], rate: .35 },
  wind: { n: 30, col: [.60, .58, .53], al: .17, S: [.5, 1.3], R: [.2, .6], rate: 1.1 }, sand: { n: 40, col: [.23, .19, .145], al: .75, S: [.3, 1.1], R: [.1, .8], rate: 1.2, grav: 1 }, snow: { n: 44, col: [.74, .79, .86], al: .7, S: [.25, 1.3], R: [.2, 1.1], rate: 1.0, grav: .6 }, ash: { n: 34, col: [.33, .32, .31], al: .5, S: [.4, 1.6], R: [.2, 1.2], rate: .8 },
  water: { n: 40, col: [.55, .62, .64], al: .6, S: [.10, .55], R: [.05, .6], rate: 1.5, grav: 1.6 }, fog: { n: 46, col: [.60, .64, .65], al: .62 /* まわりを薄くした分、芯を濃く（中が見えない霧の壁にも使う） */, S: [2.2, 3.4], R: [.1, 1.4], rate: .06 }, gas: { n: 26, col: [.42, .40, .22], al: .30, S: [1.3, 2.6], R: [.1, 1.0], rate: .12 }, mote: { n: 26, col: [.5, .8, .95], hot: [.8, 1.7, 2.2], al: .9, S: [.03, .06], R: [.05, .5], rate: .3, hard: 1 }, ember: { n: 26, col: [.9, .4, .1], hot: [6, 2.2, .5], al: 1, S: [.025, .05], R: [.1, .8], rate: .8, hard: 1 }, glint: { n: 60, col: [.42, .52, .60], hot: [.25, .32, .38], al: .75, S: [.02, .055], R: [.1, .6], rate: .6, hard: .5 }, bubble: { n: 24, col: [.62, .74, .76], al: .5, S: [.05, .16], R: [.05, .4], rate: .5, hard: .8 } };
/** o: x,y,z 位置（仕掛けから見た）／D 一生の移動／E 出る範囲（r を渡せば円）／n 数の倍率 */
export function plume(M, kind, o = {}) { const K = KIND[kind] ?? KIND.steam, time = C.R?.time ?? { value: 0 }, u = { t: time, k: { value: 0 }, rate: { value: (o.rate ?? 1) * K.rate }, grav: { value: o.grav ?? K.grav ?? 0 }, D: { value: new V3(...(o.D ?? [0, 2, 0])) }, E: { value: new V3(...(o.r !== undefined ? [o.r, o.ey ?? 0, 0] : o.E ?? [.2, 0, .2])) }, maru: { value: o.r !== undefined ? 1 : 0 }, S: { value: new THREE.Vector2(K.S[0] * (o.s ?? 1), K.S[1] * (o.s ?? 1)) }, R: { value: new THREE.Vector2(K.R[0], K.R[1] * (o.spread ?? 1)) }, col: { value: new THREE.Color(...(o.col ?? K.col)) }, hot: { value: new THREE.Color(...(o.hot ?? K.hot ?? [0, 0, 0])) }, al: { value: K.al * (o.al ?? 1) }, hard: { value: K.hard ?? 0 }, ton: { value: 0 }, toff: { value: 1e9 }, bd: { value: o.bd ?? 0 }, bc: { value: new THREE.Vector2(...(o.bc ?? [0, 0])) }, yuka: { value: o.yuka ?? -Math.max(0, o.y ?? 0) }, ugo: { value: o.ugo ?? 0 }, uK: SHEET, uKo: SHEETOK, ...(W.t?.hU ?? {}), uKeep: o.nokosu ? { value: 1 } : OMOSA.keep, fogColor: { value: new THREE.Color() }, fogDensity: { value: W.scene?.fog?.density ?? .0011 }, ...G };
  const mo = kind === 'fire' ? 1 : kind === 'water' ? 2 : /^(mote|ember|glint|bubble)$/.test(kind) ? 3 : 0; if (kind === 'hot') { u.hot.value.multiplyScalar(1.1); u.col.value.setRGB(.17, .15, .14); } /* 煤けた煙。白い湯気の色のままでは、暗い谷で白く飛ぶ */
  const m = new THREE.ShaderMaterial({ name: 'plume', defines: { STANDARD: 1, USE_FOG: 1, MODE: mo, HOSO: (kind === 'ember' ? 1 : 0).toFixed(1), ...kind === 'fog' || kind === 'gas' ? { MORO: 1 } : 0 }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: PV(), fragmentShader: PF }); m.own = 1; const q = new THREE.Mesh(quad(Math.round(K.n * (o.n ?? 1))), m); q.frustumCulled = false; q.renderOrder = 8; q.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0); q.visible = false; (o.to ?? M.g).add(q); q.u = u; q.kind = kind; q.want = 0; q.rt = 1.3 / Math.max(.02, u.rate.value * .8); q.set = v => { q.want = v; }; (M.pl ??= []).push(q); return q; }
export function breathe(M, dt) { if (!M.pl) return; const T = C.R?.time?.value ?? 0; for (const q of M.pl) { const u = q.u, k = u.k, on = q.want > .01; if (on && !q.on9) { q.on9 = 1; u.ton.value = q.ev ? T : -1e9; u.toff.value = 1e9; k.value = q.want; } else if (!on && q.on9) { q.on9 = 0; u.toff.value = T; } q.ev = 1; if (on) k.value += clamp(q.want - k.value, -dt * 2.2, dt * 5); q.visible = on || T < u.toff.value + q.rt && u.toff.value < 1e8; if (q.visible) { const e = q.matrixWorld.elements, c = C.R?.cam, d = c ? Math.max(1.2, Math.hypot(e[12] - c.position.x, e[13] - c.position.y, e[14] - c.position.z)) : 30, h = u.S.value.y * 1.1 / Math.tan((c?.fov ?? 50) * PI / 360) / d; OMOSA.p += q.geometry.instanceCount * Math.max(.1, k.value) * .5 * Math.min(1, h) * Math.min(1, h / 2.1); } } }
// 溶けた湯・焼けた床。冷えた皮が流れて割れ、割れ目だけが光る
export function meltMat(o = {}) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: o.solid ?? true, fog: false, uniforms: { t: C.R?.time ?? { value: 0 }, k: { value: 1 }, fl: { value: new THREE.Vector2(...(o.flow ?? [.05, .02])) }, fogDensity: { value: W.scene?.fog?.density ?? .0011 }, uLow: G.uLow, uAir: G.uAir }, vertexShader: 'varying vec3 w; varying vec3 n; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; n=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*q; }', fragmentShader: `varying vec3 w; varying vec3 n; uniform float t,k; uniform vec2 fl; uniform float fogDensity; uniform vec4 uLow,uAir; ${ATMOS} ${FOG} void main(){ vec2 p=w.xz-fl*t; float a=vn(p*.9)*.6+vn(p*2.7+3.)*.3+vn(p*8.)*.1, b=abs(vn(p*1.6+a*2.2)-.5)*2.; float c=smoothstep(.22,.0,b*(.6+a)); vec3 crust=vec3(.030,.022,.018)*(.5+a); float h=clamp(c+smoothstep(.62,.8,a)*.5,0.,1.)*k; vec3 col=crust+vec3(7.,1.9,.28)*h*h+vec3(1.4,.22,.03)*h; gl_FragColor=vec4(applyFog(col,w),smoothstep(0.,.06,k)); }` }); m.own = 1; return m; }

// ---------- 予兆の拍：warn 秒前から三つ鳴る ----------
/** 周期の中のいまを返す。0 休み／1 予兆（u は 0..1）／2 働いている（u は 0..1）。予兆は 0.8 秒より短くしない */
export function beat(M, period, dur, warn, phase = 0, o) { const w = Math.max(.8, warn ?? 1), p = Math.max(period, dur + w + .2), t = ((X.T - phase) % p + p) % p; o.p = p; if (t < w) { o.s = 1; o.u = t / w; } else if (t < w + dur) { o.s = 2; o.u = (t - w) / dur; } else { o.s = 0; o.u = (t - w - dur) / (p - w - dur); } return o; }
export const three = (M, u, f = 520, p = M) => { const n = Math.min(3, Math.floor(u * 3) + 1); if (n !== M.n3) { M.n3 = n; note(p, f * (1 + n * .12), .16, .10, 34); return n; } return 0; };
/** 打たれたか。x,y,z の周り r に、このコマの一撃が届いたか。返り値は出来事（heavy, who） */
export function struck(x, y, z, r) { for (let i = 0; i < X.nh; i++) { const h = X.hit[i], key = Math.round(x * 2) * 7919 + Math.round(z * 2) * 104729 + Math.round(y) * 31; if (h.who.seen8?.has(key)) continue; const ax = h.ax, ay = h.ay, az = h.az, bx = h.bx - ax, by = h.by - ay, bz = h.bz - az, u = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz || 1)), dx = ax + bx * u - x, dy = ay + by * u - y, dz = az + bz * u - z; if (dx * dx + dy * dy + dz * dz < r * r) { (h.who.seen8 ??= new Set()).add(key); return h; } } return null; }
/** 潮だけを動かす。鐘と同じ六秒の間を空ける */
export function turnTide() { if (C.turnTide) return C.turnTide(); if (X.T - (turnTide.t ?? -9) < 6) return 0; turnTide.t = X.T; W.tideTo = X.hi ? -.55 : 2.75; return 1; }
export const plat = (M, w, l, o = {}) => { const p = { x: M.x, z: M.z, w, l, c: M.c, s: M.s, y0: -999, y1: -999, off: false, ...o }; W.plat.push(p); (M.ps ??= []).push(p); return p; };
// 円い床は、同じ向きの帯の束にする（傾けられる）
export const discPlats = (M, r) => { const n = r < 3 ? 3 : 5, o = []; for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, X0 = u * r, L = Math.sqrt(Math.max(.05, 1 - (Math.abs(u) + .3 / n) ** 2)) * r, p = plat(M, r / n + .01, L); p.ox = X0; p.x = M.x + X0 * M.c; p.z = M.z - X0 * M.s; o.push(p); } return o; };
export const col = (M, o) => { const q = { x: M.x, z: M.z, c: M.c, s: M.s, top: 1e3, bot: -1e3, off: false, ...o }; if (q.w) q.R2 = Math.hypot(q.w, q.l) + 2, q.R2 *= q.R2; W.dyn.push(q); (M.ks ??= []).push(q); return q; };
const cut = (L, q) => { const i = L.indexOf(q); if (i >= 0) L.splice(i, 1); };
export function clean(M) { if (M.gone === 1) return; M.gone = 1; if (M.ps) for (const p of M.ps) cut(W.plat, p); if (M.ks) for (const p of M.ks) cut(W.dyn, p); if (M.rm) cut(W.rooms, M.rm); if (M.mk) for (const m of [].concat(M.mk)) murk.delete(m); if (M.root) drop3(M.root); M.close?.(); if (M.kids) for (const k of M.kids) clean(k); }
// 同じ拠点の仕掛けどうしの知らせ：chime 鐘が鳴った／step 骨を踏んだ／open:<種類> 開け／melt 湯が届いた／tide 潮
export const live = new Map(); // 拠点 → 起きている仕掛けの列
export function emit(site, kind, x, z, src) { const L = live.get(site); if (L) for (const m of L) if (m !== src && m.hear) try { m.hear(kind, x, z, src); } catch (e) { miss(m.type, m.id, e); m.hear = null; } }
export const mates = (M, t) => (live.get(M.site) ?? []).filter(m => m !== M && m.type === t);
export const space = (M, id) => { const q = M.site.spaces?.find(q => q.id === id); return q ? { x: M.site.x + q.x, z: M.site.z + q.z } : null; };
/** 地面に沿った薄い皮。縁は地面の下へ潜る */
export function drape(M, o = {}) { const S = new Shape(), out = o.out ?? outline(M), n = segs(M), R = M.w ? Math.min(M.w, M.l) : M.r, K = Math.round(clamp(R / .9, 3, 12)), q = { x: 0, z: 0 }, up = o.up ?? .07; let last = null; const h = (x, z, k) => { rot(M, x, z, q); return W.raw(q.x, q.z) - M.y + (k > .97 ? -.12 : up + (vn(x * 1.1 + 3, z * 1.1) - .5) * (o.amp ?? .06)); }, c = S.v(0, h(0, 0, 0), 0); for (let k = 1; k <= K; k++) { const u = k / K, ring = []; for (let i = 0; i < n; i++) { const [x, z] = out(i / n * PI * 2), j = u * (1 - .10 * vn(i * .7, 4) * u); ring.push(S.v(x * j, h(x * j, z * j, u), z * j, .95)); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; last ? S.quad(last[i], last[j], ring[j], ring[i]) : S.i.push(c, ring[j], ring[i]); } last = ring; } return S.done(); }
/** 台の上に居る体を、台と一緒に運ぶ。top は台の面の高さ */
export function ride(M, top, dx, dz, da = 0, dy = 0) { /* dy：上がり下がりする甲板に立つ体を、同じだけ動かす（落ちるのを待つと、足が 25cm 浮いて遅れ、上がる時は埋まる） */ if (!dx && !dz && !da && !dy) return; for (const b of X.B) { if (b.air || Math.abs(b.pos.y - top) > .75 || !inside(M, b.pos.x, b.pos.z, .15)) continue; if (dy && Math.abs(b.pos.y - top) < .3) b.pos.y += dy; if (da) { const x = b.pos.x - M.x, z = b.pos.z - M.z, c = Math.cos(da), s = Math.sin(da); b.pos.x = M.x + x * c + z * s; b.pos.z = M.z - x * s + z * c; b.face = wrap((b.face ?? 0) + da); } b.pos.x += dx; b.pos.z += dz; if (b === C.P && C.mount) { C.mount.pos.x += dx; C.mount.pos.z += dz; } } }
export const placeAt = (M, x, z) => { M.x = x; M.z = z; M.g.position.x = x; M.g.position.z = z; if (M.ps) for (const p of M.ps) { p.x = x + (p.ox ?? 0) * M.c + (p.oz ?? 0) * M.s; p.z = z - (p.ox ?? 0) * M.s + (p.oz ?? 0) * M.c; } };
export const standing = (M, top, pad = .1) => { let m = 0; for (const b of X.B) if (!b.air && Math.abs(b.pos.y - top) < .8 && inside(M, b.pos.x, b.pos.z, pad)) m += mass(b); return m; };
export const chord = (M, a, b, r, m = 'rope', sag = .4, tw = 9) => mesh(M, new Shape().tube(catenary(a, b, sag), r, 7, tw).done(), m, {});
