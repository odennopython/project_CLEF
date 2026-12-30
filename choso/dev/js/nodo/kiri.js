// 裂け目の底、東西の谷（docs/104）：海が抜けた底へ、海が霧になって帰って来る。一度だけ（印は S.mk9.kiri）
//  遠くで波の音がして、谷の奥から霧が満ちる。霧の中を、長い魚が四匹、頭の上を泳いで来る。襲っては来ない
//  霧が引くと、魚は床へ落ちて跳ね、だんだん動かなくなる。一番大きい一匹の腹に、呑んだ物が残っている
import { Ba, site } from '../michikusa4.js';
const { hypot: H, atan2, min, max, sin: S, cos: C, PI } = Math;
export const TANI = [[800, -886], [870, -885], [945, -892], [1030, -885], [1080, -928]]; // 谷の床を東へ
const MITI = 5, OYOGU = 17, HIKU = 4.5, HANE = 22; // 満ちる・泳ぐ・引く・跳ねる（秒）
const michi = u => { const n = TANI.length - 1, k = max(0, min(.9999, u)) * n, i = k | 0, f = k - i, [a, b] = [TANI[i], TANI[i + 1]]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, atan2(b[0] - a[0], b[1] - a[1])]; };
export class Kiri extends Ba {
  constructor(m) { super(m, 'kiri', 935, -888, 190); this.t = 0; }
  static site() { return site('kiri', 950, -889, 60, 3, 'sake', [[0, 0, 1.5], [9, 3, 1], [14, -4, .9], [21, 2, 1.1]].map(([x, z, sc], i) => ({ k: 'drifter', x, z, a: -PI / 2, sc, koto: 'mk_sakana', honmono: 1 }))); }
  /** 霧の濃さ 0〜1（world.js の fogK に掛かる） */
  kosa(k) { const W = this.c.W; if (k > .004) { this.kon = 1; W.kiriK9 = k; } else if (this.kon) { this.kon = 0; W.kiriK9 = 0; } }
  kakusu(f, v) { f.hid = v; f.body.root.visible = !v; if (f.cape) f.cape.m.visible = !v; }
  go(dt, p, L) {
    const c = this.c, W = c.W, M = L.filter(f => !f.dead); if (this.m.s.kiri) { this.kosa(0); if (this.d9 !== 4) for (const f of M) { this.hazu(f); this.kakusu(f, 1); } if (this.d9 !== 4) return; }
    if (this.d9 === 0) { for (const f of M) { this.hazu(f); this.kakusu(f, 1); f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; if (c.lock === f) c.hodoku9?.(); } if (M.length < 4 || c.P.dead || c.P.gl || p.y > -30 || c.A.fight > 0) return; let n = 1e9; for (let i = 0; i < 25; i++) { const [x, z] = michi(i / 24); n = min(n, H(p.x - x, p.z - z)); } if (n > 24 || p.x < 885 || p.x > 1015) return; this.d9 = 1; this.t = 0; this.M = M; for (const f of M) f.nx9 = undefined; { const [, , h] = michi((p.x - TANI[0][0]) / (TANI.at(-1)[0] - TANI[0][0])), v = c.P.face - h; this.mk = C(v) >= 0 ? h : h + PI; } /* 歩いて行く側の奥から */ c.A.play?.('amb/tide_rise', { p: p.clone().setX(p.x + 60), dB: 6, ref: 40, max: 260, r: .7 }); c.A.play?.('amb/moan', { p: p.clone().setX(p.x + 90), dB: 4, ref: 50, max: 300, r: .6 }); c.vib?.(20); return; }
    this.t += dt; const t = this.t, Q = this.M; const owaru = c.P.dead;
    if (this.d9 === 1) { const k = min(1, t / MITI) * (1 - max(0, min(1, (t - MITI - OYOGU) / HIKU))); this.kosa(k); /* 魚：主人公の来た先から、頭の上を通って西へ */
      Q.forEach((f, i) => { if (f.dead) return; if (f.hp < f.max) f.hp = f.max; this.hazu(f); const a = t - MITI * .8 - i * 1.5; if (a < 0) return this.kakusu(f, 1); this.kakusu(f, 0); const q9 = min(1, a / 6), R = 46 * (1 - q9) * (1 - q9) + 7.5 + i * 1.8, th = this.mk + S(a * .31 + i * 1.3) * .5 * (1 - q9) + (i % 2 ? -1 : 1) * a * .36 * q9 + i * 1.5 * q9, cx = p.x + S(this.mk) * 7 * q9, cz = p.z + C(this.mk) * 7 * q9; /* 谷の奥から来て、歩く人の少し先を、輪になって回る */ let X = cx + S(th) * R, Z = cz + C(th) * R; if (f.nx9 !== undefined) { const d = H(X - f.nx9, Z - f.nz9), m = 8.5 * dt; if (d > m) { X = f.nx9 + (X - f.nx9) / d * m; Z = f.nz9 + (Z - f.nz9) / d * m; } } f.nx9 = X; f.nz9 = Z; const g = W.raw(X, Z), y = 3.0 + i * .55 + S(a * 1.1 + i) * .7; /* 床からの高さは、体の浮き（hov）で持つ */ const dx = X - f.pos.x, dz = Z - f.pos.z; f.pos.set(X, g, Z); f.body.hov = f.tk9 = y; if (H(dx, dz) > .001 && H(dx, dz) < 3) { const q = atan2(dx, dz) - f.face; f.face += atan2(S(q), C(q)) * min(1, dt * 4); } else f.face = this.mk + PI; f.path = null; f.w = 1; if ((f.ot9 = (f.ot9 ?? i) - dt) < 0) { f.ot9 = 3.4; c.A.play?.('amb/moan', { p: f.pos.clone(), dB: -8, ref: 8, max: 60, r: 1.3 + i * .15 }); } });
      if (t > MITI + OYOGU + HIKU * .55 || owaru) { this.d9 = 2; this.t = 0; this.v = Q.map(() => 0); } return; }
    if (this.d9 === 2) { /* 引く：水が無くなって落ちる */ this.kosa(max(0, (1 - t / (HIKU * .5)) * .45)); let ue = 0; Q.forEach((f, i) => { if (f.dead) return; this.hazu(f); if (f.ochi9) { f.body.hov = -.36; return; } this.v[i] += 11 * dt; f.tk9 -= this.v[i] * dt; f.body.hov = max(-.36, f.tk9); if (f.tk9 <= -.36) { f.ochi9 = 1; c.dust?.(f.pos, 14, 1.4); c.A.slam?.(i ? .25 : .5, { p: f.pos.clone() }); c.shake?.((i ? .06 : .16) * max(0, 1 - H(f.pos.x - p.x, f.pos.z - p.z) / 30)); } else ue = 1; }); if (!ue && t > HIKU * .5) { this.d9 = 3; this.t = 0; } return; }
    if (this.d9 === 3) { /* 床で跳ねる：だんだん弱く、間遠になる */ this.kosa(0); let iki = 0; Q.forEach((f, i) => { if (f.dead) return; iki++; this.hazu(f); f.water = null; f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; const k = max(0, 1 - t / HANE), T = t * 2.1 + i * 1.7, h = max(0, S(T * PI)) ** 2 * .55 * k; f.body.hov = h - .36; f.face += S(T * PI * 2) * k * dt * 3; if (h < .05 && k > .1 && (f.ot9 = (f.ot9 ?? 0) - dt) < 0) { f.ot9 = .9 + (1 - k) * 1.6; c.A.play?.('impact/flesh_straight', { p: f.pos.clone(), dB: -6 - 8 * (1 - k), ref: 5, max: 40, r: .8 }); c.dust?.(f.pos, 3, .5); } });
      const o = Q[0]; if (!this.m.s.kiri && (o.dead || t > HANE)) { const q = o.pos; this.hako({ x: q.x + 1.3, y: W.ground(q.x + 1.3, q.z, q.y + 2), z: q.z }, 'sake', 3); this.sumi(); this.d9 = 4; for (const f of Q) if (!f.dead) f.yowa9 = 1; } return; }
    if (this.d9 === 4) for (const f of Q) if (!f.dead) { this.hazu(f); f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; f.body.hov = -.36; }
  }
  modoru() { this.kosa(0); if (this.d9 < 4) { this.d9 = 0; this.t = 0; for (const f of this.L) { f.ochi9 = 0; f.body.hov = 0; } } }
  kesu() { this.kosa(0); }
}
