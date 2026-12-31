// 葦の主の場の光（docs/94 §27）：告解の格子の穴から、細い光が何十本も差す。主が音を叩くと、光がみなそこへ集まる。日を遮る大きな耳の影は engine.js の asKage
//  描く命令は無い。式は engine.js の mEnd（ashO＝穴 xyz と強さ、ashT＝落ちる所 xyz と太さ）
import { G } from '../engine.js';
import { kurasa } from '../tenkuu/kincho.js';
const { hypot: H, min, max, sin: S, cos: C } = Math, N = 24, BA = [-2060, 811], SX = .7071, EL = .404 /* 日の高さ ÷ 横 */, h1 = (i, k) => { const x = S(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, nami = x => (x = min(1, max(0, x)), x * x * (3 - 2 * x));
/** 日の側の格子 [x, z, 向き]（katachi/tenkuu/ashi.mjs の KABE のうち、日の来る側）。穴は一枚に四つ */
const KABE = [[-2071.38, 795.62, .19], [-2055.66, 792.59, .19], [-2049.77, 791.46, .19], [-2045.5, 797.77, 1.761], [-2044.37, 803.66, 1.761], [-2040.97, 821.34, 1.761]];
export class KoushiHikari {
  constructor(c) { this.c = c; this.k = 0; this.a = 0; this.t = [0, 0, 0]; this.L = []; for (let i = 0; i < N; i++) { const [x, z, a] = KABE[i % 6], u = (h1(i, 1) - .5) * 5.4, y = 4.6 + 1.9 * (i / 6 | 0) + 1.2 * h1(i, 2); this.L.push({ x: x + C(a) * u, y, z: z - S(a) * u, r: .038 + .050 * h1(i, 3), s: .45 + .55 * h1(i, 4), p: h1(i, 5) * 6.28, u: h1(i, 6) * 6.28, q: Math.sqrt(h1(i, 7)) }); } }
  /** p 主人公、T 秒、kage 大きな耳が立っているか */
  tick(p, dt, T, on) {
    const { R, W } = this.c, d = H(p.x - BA[0], p.z - BA[1]), iru = on && d < 30 && p.y < 40, f = this.c.boss; this.k += ((iru ? 1 : 0) - this.k) * min(1, dt * 1.6); G.uAsP.value.set(-2060, 2.4, 811, on && d < 900 ? 1 : 0);
    if (this.k < .01) { if (this.on) { this.on = 0; G.ashK.value = G.ashS.value.w = 0; kurasa(R, 'ashiba', 0); R.namari.ashiba = 0; } return; } this.on = 1;
    /* 主が、鳴った所を決めて叩くまで（lords.js の at8）。叩いた後も、少しの間とどまる */ const tt = f?.kind === 'boss_ashi_orusu' && !f.dead && f.c?.snd8 && f.fl?.lk ? f.at8 : null; if (tt) { this.tm = 1.1; this.t[0] = tt.x; this.t[1] = tt.y; this.t[2] = tt.z; } else this.tm = max(0, (this.tm ?? 0) - dt); this.a += ((this.tm > 0 ? 1 : 0) - this.a) * min(1, dt * (this.tm > 0 ? 6 : 1.8)); const a = nami(this.a);
    kurasa(R, 'ashiba', (.34 + .22 * a) * this.k); R.namari.ashiba = (.30 + .30 * a) * this.k; G.ashK.value = this.k; G.ashB.value.set(p.x, p.y, p.z, 1); G.ashS.value.set(this.t[0], this.y ?? this.t[1], this.t[2], 1.0 * a * this.k); const O = G.ashO.value, E = G.ashT.value; if (this.y === undefined || (this.yt = (this.yt ?? 0) - dt) < 0) { this.yt = 2; this.y = W.raw(BA[0], BA[1]); }
    this.L.forEach((q, i) => { const l = (q.y + 2.4 - this.y) / EL, x0 = q.x - SX * l, z0 = q.z + SX * l, x1 = this.t[0] + S(q.u) * q.q * 1.5, z1 = this.t[2] + C(q.u) * q.q * 1.5, y1 = a > .5 ? this.t[1] : this.y, w = nami((a - .25 * h1(i, 8)) / .75); O[i].set(q.x, q.y + 2.4, q.z, q.s * (.80 + .20 * S(T * .7 + q.p)) * this.k * (1 + .25 * a)); E[i].set(x0 + (x1 - x0) * w, this.y + (y1 - this.y) * w, z0 + (z1 - z0) * w, q.r * (1 + .5 * a)); }); }
}
