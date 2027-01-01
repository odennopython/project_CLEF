// どこへでも登れる（オーナー決定 2026-12-23）。崖・壁・柱・屋根を、同じ一つの決まりで登る。
// 体の前へ探りを伸ばし、固い所までの距離を高さごとに測る。地形の崖も、建物の箱も、丸い柱も区別しない。
// 持ち分は息（スタミナ）だけ。緩い所に着けば立って休める。息が切れたら落ちる。
import { THREE } from './engine.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = THREE.Vector3;
export const C = { gap: .36, up: 1.25, side: 1.0, down: 1.6, cost: 6.0, hang: .55, start: 20, leapCost: 15, leap: 1.55, leapT: .46, mantle: .62, wait: .16, waitFoe: .5 };   // 満タン100で約22m
export class Climb {
  constructor(W) { this.W = W; Climb.cur = this; }   // cur：動きの側（anim/climb.js）が手足の先を壁に当てるのに使う
  _ataru(c, x, y, z) { const W = this.W; if (c.off || c.thin || c.noclimb === 2 || y > c.top || y < c.bot || W.hid(c.tide)) return false; const X = x - c.x, Z = z - c.z; return c.r ? X * X + Z * Z < c.r * c.r : Math.abs(X * c.c - Z * c.s) < c.w && Math.abs(X * c.s + Z * c.c) < c.l; }
  // その点は固いか
  solid(x, y, z) {
    const W = this.W; if (y < W.raw(x, z)) return 1;
    const L = W.grid.at(x, z); if (L) { for (const c of L.c) if (this._ataru(c, x, y, z)) return c.noclimb ? 3 : 2; for (const p of L.p) { if (p.off || W.hid(p.tide)) continue; const X = x - p.x, Z = z - p.z, lx = X * p.c - Z * p.s, lz = X * p.s + Z * p.c; if (Math.abs(lx) > p.w || Math.abs(lz) > p.l) continue; const h = p.y0 + (p.y1 - p.y0) * (lz / p.l * .5 + .5); if (y < h && y > h - .22) return 2; } } for (const c of W.dyn) if (this._ataru(c, x, y, z)) return c.noclimb ? 3 : 2; return 0;
  }
  // 向き a へ、固い所までの距離（max まで無ければ max）
  dist(x, y, z, a, max = 1.1) { const s = Math.sin(a), c = Math.cos(a); let d = 0; for (; d < max; d += .09) if (this.solid(x + s * d, y, z + c * d)) { let lo = Math.max(0, d - .09), hi = d; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; this.solid(x + s * m, y, z + c * m) ? hi = m : lo = m; } return hi; } return max; }
  // 壁の向き：左右の少し離れた所で距離を測り、面の向きへ合わせる
  face(p, y, a) { const s = Math.sin(a), c = Math.cos(a), w = .22, l = this.dist(p.x + c * w, y, p.z - s * w, a, 1.3), r = this.dist(p.x - c * w, y, p.z + s * w, a, 1.3); return l < 1.3 && r < 1.3 ? wrap(a + clamp(Math.atan2(l - r, 2 * w), -.7, .7) * -1) : a; }
  // その向きの先に、掴める壁があるか（reach：体の縁からの距離）。向きが面から外れ過ぎていれば掴まない
  kabe(P, a, reach = .75) { const p = P.pos, h1 = this.dist(p.x, p.y + .75, p.z, a, P.r + reach + .01), h2 = Math.min(...[1.45, 1.85].map(y => this.dist(p.x, p.y + y, p.z, a, P.r + reach + .35))); if (h1 >= P.r + reach || h2 >= P.r + reach + .34 || this.solid(p.x + Math.sin(a) * (h1 + .06), p.y + .75, p.z + Math.cos(a) * (h1 + .06)) === 3) return null; const f = this.face(p, p.y + 1.1, a); return Math.abs(wrap(f - a)) > .70 ? null : f; }
  tsukamu(P, f) { P.clT = 0; P.cl = { a: f, ph: 0, t: 0, dx: 0, dy: 0, m: null, leap: 0, y0: P.pos.y }; P.face = f; P.sp = 0; P.yv = 0; return true; }
  // te：0 地上、1 泳ぎ、2 跳んでいる。**地上では壁を掴まない**（オーナー、2026-12-27「壁登りの判定が緩すぎてすぐに壁登りをしてしまう」。前は、走って触れて 0.02秒で掴んでいた）。
  //   地上で勝手に越えるのは、膝の高さ（.8m まで）の段へ、ほぼ正面から押し続けた時だけ。それより高い段と壁は、跳んで掴む
  tryte(P, d, dt, foe, te) {
    if (te === 1) return this.try(P, d, dt, foe); if (!d || d.m < .55) { P.clT = 0; return false; } const p = P.pos, a = d.a;
    if (te === 2) { if (P.yv > 5.2) return false; const f = P.stm >= C.start ? this.kabe(P, a, .46) : null; if (f !== null) return this.tsukamu(P, f); const lw = this.low(P, a); if (!lw) return false; P.stm -= 2; P.cl = { a, ph: 0, t: 0, dx: 0, dy: 0, m: lw, leap: 0, y0: p.y }; P.face = a; P.sp = 0; P.yv = 0; return true; }
    const fw = ((p.x - (P.lx ?? 1e6)) * Math.sin(a) + (p.z - (P.lz ?? 0)) * Math.cos(a)) / dt; P.lx = p.x; P.lz = p.z; const lw = Math.abs(fw) < .7 && !foe ? this.low(P, a) : null; if (!lw || lw.up > .8 || Math.abs(wrap(this.face(p, p.y + .3, a) - a)) > .5) { P.clT = 0; return false; } P.clT = (P.clT ?? 0) + dt; if (P.clT < ((P.sp ?? 0) > 3.4 ? .07 : .16)) return false; P.clT = 0; P.stm -= 2 + 3 * lw.up; P.cl = { a, ph: 0, t: 0, dx: 0, dy: 0, m: lw, leap: 0, y0: p.y }; P.face = a; P.sp = 0; P.yv = 0; return true;
  }
  // 歩いて壁へ押し付けているか。登り始めるなら真（水から上がる時）
  try(P, d, dt, foe) {
    if (!d || d.m < .55) { P.clT = 0; return false; } const fw = ((P.pos.x - (P.lx ?? 1e6)) * Math.sin(d.a) + (P.pos.z - (P.lz ?? 0)) * Math.cos(d.a)) / dt; P.lx = P.pos.x; P.lz = P.pos.z; const lw = Math.abs(fw) < .7 ? this.low(P, d.a) : null; if (lw) { P.clT = (P.clT ?? 0) + dt; if (P.clT < (foe ? C.waitFoe : (P.sp ?? 0) > 3.4 ? .02 : .10)) return false; P.clT = 0; P.stm -= 2 + 3 * lw.up; P.cl = { a: d.a, ph: 0, t: 0, dx: 0, dy: 0, m: lw, leap: 0, y0: P.pos.y }; P.face = d.a; P.sp = 0; P.yv = 0; return true; }
    if (P.stm < C.start) { P.clT = 0; return false; } const p = P.pos, a = d.a, h1 = this.dist(p.x, p.y + .75, p.z, a, P.r + .34), h2 = Math.min(...[1.45, 1.85, 2.25].map(y => this.dist(p.x, p.y + y, p.z, a, P.r + .75)));
    if (h1 >= P.r + .33 || h2 >= P.r + .74 || this.solid(p.x + Math.sin(a) * (h1 + .06), p.y + .75, p.z + Math.cos(a) * (h1 + .06)) === 3) { P.clT = 0; return false; } P.clT = (P.clT ?? 0) + dt; if (P.clT < (foe ? C.waitFoe : (P.sp ?? 0) > 3.4 ? .02 : C.wait)) return false;
    P.clT = 0; const f = this.face(p, p.y + 1.1, a); if (Math.abs(wrap(f - a)) > .95) return false; P.cl = { a: f, ph: 0, t: 0, dx: 0, dy: 0, m: null, leap: 0, y0: p.y }; P.face = f; P.sp = 0; P.yv = 0; return true;
  }
  // 膝から胸の高さの段：足では上がれず、壁として掴むには低い。手を突いて乗る。薄い塀や尾根なら向こうへ越える。返り値：行き先
  // 向こうが 1.5m より深く落ちている時は越えない（崖際の低い塀を、勝手に跳び越えて落ちないように）
  low(P, a) {
    if (P.stm <= 0) return null; const p = P.pos, S = Math.sin(a), Q = Math.cos(a), W = this.W; let b = 9; for (const y of [.3, .5, .8]) b = Math.min(b, this.dist(p.x, p.y + y, p.z, a, .7)); if (b > P.r + .22) return null;
    const clear = (x, z, y) => !this.solid(x, y + .5, z) && !this.solid(x, y + 1, z) && !this.solid(x, y + 1.6, z), go = (X, Z, Y, up) => ({ t: 0, T: .26 + .26 * up, up, x0: p.x, y0: p.y, z0: p.z, x1: X, y1: Y, z1: Z, low: 1 });
    for (const f of [b + .3, b + .5]) { const X = p.x + S * f, Z = p.z + Q * f, G = W.ground(X, Z, p.y + .6), made = !!W._p, up = G - p.y; if (up < .3 || up > 1.5 || !clear(X, Z, G) || !clear(p.x, p.z, G) || !(made || this._flat(X, Z, G)) || made && !this._toru(p, a, f, G)) continue; return go(X, Z, G, up); }
    let h = .3; for (const f of [.06, .16, .26]) for (let y = 1.5; y > h; y -= .1) { const q = this.solid(p.x + S * (b + f), p.y + y, p.z + Q * (b + f)); if (q === 3) return null; if (q) { h = y + .1; break; } } if (h > 1.45 || !clear(p.x, p.z, p.y + h - .3)) return null;
    for (const f of [b + .45, b + .65, b + .9]) { const X = p.x + S * f, Z = p.z + Q * f, G = W.ground(X, Z, p.y + h - .8) - p.y; if (G < -1.5 || G > h - .1 || !clear(X, Z, p.y + h - .3)) continue; return go(X, Z, p.y + h, h); } return null;
  }
  // 登っている間の一コマ。返り値：'top' 登り切った ／ 'fall' 落ちた ／ 'land' 足が着いた ／ ''
  step(P, IN, dt, ev = {}) {
    const k = P.cl, p = P.pos, W = this.W; k.t += dt; if (k.hook) { const r = k.hook(dt, IN, ev); if (r !== undefined) return r; } const s = Math.sin(k.a), c = Math.cos(k.a);
    if (k.m) { const m = k.m; m.t += dt; const u = clamp(m.t / (m.T ?? C.mantle), 0, 1), e = u * u * (3 - 2 * u), v = clamp((u - .30) / .70, 0, 1), w = v * v * ((m.go ??= IN.my > .3 ? 1 : 0) ? 2 - v : 3 - 2 * v); p.set(m.x0 + (m.x1 - m.x0) * w, m.y0 + (m.y1 - m.y0) * Math.min(1, e * 1.25), m.z0 + (m.z1 - m.z0) * w); k.u = u; if (u >= 1) { P.cl = null; return 'top'; } return ''; }
    let mx = IN.mx, my = IN.my; const g = Math.hypot(mx, my); if (g > 1) { mx /= g; my /= g; } if (g < .15) mx = my = 0;
    // 物の間に挟まった時：足もとが地面に近いまま1秒動けなければ手を離し、歩いて抜けさせる。高い所では離さない（軒の下で押し続けて落ちないように）
    if (g < .15 || k.sx === undefined || Math.hypot(p.x - k.sx, p.y - k.sy, p.z - k.sz) > .3) { k.sx = p.x; k.sy = p.y; k.sz = p.z; k.sT = 0; } else if ((k.sT += dt) > 1 && k.leap <= 0) { k.sT = 0; if (p.y - W.ground(p.x, p.z, p.y) < .7) { P.cl = null; return 'stuck'; } }
    if (ev.leap && k.leap <= 0 && P.stm > 4) { k.leap = C.leapT; k.lx = g > .3 ? mx : 0; k.ly = g > .3 ? my : 1; P.stm -= C.leapCost; k.leapN = (k.leapN ?? 0) + 1; }
    let vy, vx; if (k.leap > 0) { const q = clamp(k.leap / C.leapT, 0, 1), v = C.leapT - k.leap < .06 ? 0 : C.leap / C.leapT * 1.98 * q; k.leap -= dt; vy = k.ly * v; vx = k.lx * v; } else { vy = my > 0 ? my * C.up : my * C.down; vx = mx * C.side; }
    P.stm -= (g > .15 || k.leap > 0 ? C.cost * (.45 + .55 * Math.min(1, g)) : C.hang) * dt * (this.mizu ?? 1); if (P.stm <= 0) { P.cl = null; P.stm = -12; return 'fall'; }
    // 横と上へ。体の中に物があれば進まない
    const nx = p.x - c * vx * dt, nz = p.z + s * vx * dt; if (!vx || this.dist(p.x, p.y + 1.0, p.z, k.a - Math.sign(vx) * Math.PI / 2, P.r + .12) >= P.r + .11) { p.x = nx; p.z = nz; }
    if (vy > 0 && this.solid(p.x, p.y + 1.92, p.z)) { vy = 0; // 軒や張り出し：頭がつかえたら、外へ乗り出して縁の上へ
      k.ov = (k.ov ?? 0) + dt; if (k.ov > .22 && P.stm > 12) for (const o of [.35, .55, .75, .95, 1.15]) { const X = p.x - s * o, Z = p.z - c * o; if (this.solid(X, p.y + 1.95, Z) || this.solid(X, p.y + 2.5, Z) || this.solid(X, p.y + 1.1, Z)) continue; const q = o - .42, x1 = p.x - s * q, z1 = p.z - c * q, G = W.ground(x1, z1, p.y + 2.1), up = G - p.y; if (up > 1.7 && up < 3.05 && !this.solid(x1, G + .6, z1) && !this.solid(x1, G + 1.5, z1) && this.dist(X, G + 1.3, Z, k.a, .6) >= .5 /* 縁の上に、もう壁が立っている所へは乗らない（壁の中へ入る） */) { P.stm -= 9; k.m = { t: 0, x0: X, y0: p.y, z0: Z, x1, y1: G, z1: z1, ov: 1 }; p.x = X; p.z = Z; k.ov = 0; k.leap = 0; return ''; } } } else k.ov = 0;
    p.y += vy * dt; k.ph = (k.ph + Math.hypot(vx / .70, vy / .90) * dt) % 1; k.dx += (clamp(vx, -1, 1) - k.dx) * damp(12, dt); k.dy += (clamp(vy, -1, 1) - k.dy) * damp(12, dt);
    const gy = W.ground(p.x, p.z, p.y); if (p.y <= gy + .02 && vy <= 0) { if ((vy < 0 || my < -.2) && !W._p && this._kyuu(p.x, p.z)) { /* 立てない坂（53度から）に足が触れても、着いた事にしない。坂から体を離して、そのまま下り続ける（着いた事にすると、踏ん張って足場へ戻され、いつまでも下りられなかった） */ for (let i = 0; i < 12 && W.ground(p.x, p.z, p.y + .6) > p.y; i++) { p.x -= s * .05; p.z -= c * .05; } } else { p.y = gy; if (vy < 0 || my < -.2) { P.cl = null; return 'land'; } } }
    // 面に沿わせる：胸の高さで測り、無ければ頭と腰で探す
    k.a = wrap(k.a + wrap(this.face(p, p.y + 1.15, k.a) - k.a) * damp(9, dt)); P.face = k.a; const S = Math.sin(k.a), Q = Math.cos(k.a), d1 = this.dist(p.x, p.y + 1.15, p.z, k.a, 1.25), d0 = this.dist(p.x, p.y + .45, p.z, k.a, 1.25); const dt1 = vy > 0 || k.leap > 0 || my > .1 ? Math.min(this.dist(p.x, p.y + 1.6, p.z, k.a, .8), this.dist(p.x, p.y + 1.95, p.z, k.a, .8)) : .8; let d = Math.min(d1, d0 + .25, (k.out ?? 0) < 1.3 && dt1 < .8 ? dt1 : 9); if (Math.min(d0, d1) < 1) k.out = 0;   // 頭の上の張り出しは、当たる前に体を外へ逃がして越える
    k.lean = (k.lean ?? 0) + (clamp(Math.atan2(d1 - d0, .7), -.35, .75) - (k.lean ?? 0)) * damp(8, dt);
    // 上の縁：頭の先に壁が無く、その向こうに立てる面がある
    const dh = this.dist(p.x, p.y + 1.62, p.z, k.a, 1.05); if (my > .1 || k.leap > 0) { for (const f of [.62, .85, 1.1]) { const X = p.x + S * f, Z = p.z + Q * f, G = W.ground(X, Z, p.y + 1.15), made = !!W._p, up = G - p.y; if (dh > f + .12 && up > -.1 && (!made || this._toru(p, k.a, f, G))  && up < 1.75 && !this.solid(X, G + .5, Z) && !this.solid(X, G + 1.6, Z) && this._flat(X, Z, G) && !this._saki(X, Z, S, Q, G)) { k.m = { t: 0, x0: p.x, y0: p.y, z0: p.z, x1: X, y1: G, z1: Z }; k.leap = 0; return ''; } } }
    if (d >= 1.24 && (my > .1 || k.leap > 0)) { /* 登る面が胸の下で終わったのに、立てる平らな所が無い：細い尾根や岩の角の天辺。いちばん高い所を越えて、その向こうへ乗る（前は掴む物を失って、下まで落ちていた） */ let b = 0, h = -1e9; for (let f = .1; f < .95; f += .1) { const G = W.ground(p.x + S * f, p.z + Q * f, p.y + 1.2); if (G > h + .02) { h = G; b = f; } } if (h - p.y > -.3 && h - p.y < 1.4) for (const f of [b + .45, b + .25, b]) { const X = p.x + S * f, Z = p.z + Q * f, G = W.ground(X, Z, h + .3); if (G < p.y - 1.8 || this.solid(X, G + .6, Z) || this.solid(X, G + 1.6, Z)) continue; k.m = { t: 0, x0: p.x, y0: p.y, z0: p.z, x1: X, y1: Math.max(G, h - .9), z1: Z }; k.leap = 0; return ''; } }
    if (d >= 1.24) { k.lost = (k.lost ?? 0) + dt; if (k.lost > .15) { P.cl = null; return 'fall'; } return ''; } k.lost = 0; const e = d - C.gap; let mv = clamp(e, -.25, .25) * damp(16, dt); if (mv < 0 && this.solid(p.x - S * .3, p.y + 1, p.z - Q * .3)) mv = 0; if (mv < 0) k.out = (k.out ?? 0) - mv; if (mv > 0 && vy < 0 && W.ground(p.x + S * mv, p.z + Q * mv, p.y + .6) > p.y) mv = 0; p.x += S * mv; p.z += Q * mv; return '';
  }
  // 立てる所のすぐ先（0.4〜0.9m）が、また立てない坂か。そこで登り終えると、次の一歩で滑って足もとまで落ち、50〜60度の土手を永久に上がれなかった。土の上だけ見る
  _saki(x, z, S, Q, g) { const W = this.W, r = (a, b) => W.raw(x + a, z + b); if (r(S * .1, Q * .1) - r(-S * .3, -Q * .3) < .32) return false; /* 平らな棚・軒は、すぐ奥が壁でも立って休む所 */ W.ground(x, z, g + .4); if (W._p || Math.abs(W.raw(x, z) - g) > .15 /* 建物の軒など、土の上でない（都の raw は塔の天辺を返す） */ || W.raw(x + S * 1.5, z + Q * 1.5) - g < 1.7) return false; /* 1.5m 先で 1.7m 以上は高くないなら、頂や棚の縁の小さな起伏。そこは立ってよい */ for (const f of [.4, .65, .9]) { const X = x + S * f, Z = z + Q * f; if (W.raw(X, Z) - g > f * 1.2 && this._kyuu(X, Z)) return true; } return false; }
  // 床や軒へ乗り移る道が、体の幅で空いているか。行き先に立てるかだけを見ていたので、跳んで手を伸ばすと、天井（上の階の床）や薄い板壁を体ごと抜けて乗れた（舟大工の家の二階に閉じ込められた十二人目の初見、docs/112）
  _toru(p, a, f, G) { const c = Math.cos(a), s = Math.sin(a); for (let y = p.y + .9; y < G + 1.6; y += .18) if (this.solid(p.x - s * .05, y, p.z - c * .05)) return false; for (const h of [p.y + 1.62, G + 1.3 /* 腰までの手すりは越えてよい */, G + 1.62 /* 低い窓は、胸の高さだけ空いている */]) for (const w of [-.24, 0, .24]) if (this.dist(p.x + c * w, h, p.z - s * w, a, f + .1) < f + .06) return false; return true; }
  // 立てない坂か（fumi.js の kyuu と同じ決まり）
  _kyuu(x, z) { const W = this.W, e = .5, f = W.raw0 ? 'raw0' : 'raw', h = W[f](x, z), sx = W[f](x + e, z) - W[f](x - e, z), sz = W[f](x, z + e) - W[f](x, z - e), m = Math.hypot(sx, sz) / (2 * e); if (!(m > 1.35)) return false; const a = sx / m / 2, b = sz / m / 2; return W[f](x + a, z + b) - h > .4 && h - W[f](x - a, z - b) > .4; }
  _flat(x, z, g) { const W = this.W, e = .3; W.ground(x, z, g + .4); const made = !!W._p; let m = 0; for (const [i, j] of [[e, 0], [-e, 0], [0, e], [0, -e]]) m = Math.max(m, Math.abs(W.ground(x + i, z + j, g + .4) - g)); return m < .34 || (made && m > .9); }   // 立てる傾き。塀や煙突の狭い天端は、端が落ちていても立てる。地形の急な面には乗らない
}
// 登る姿は anim/climb.js（手足を壁に掴ませる）。game.js の呼び口だけを残す
export function pose() { }
