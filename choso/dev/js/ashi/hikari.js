// 葦の主の場の光（docs/94 §27・§31）：告解の格子を抜けた日が、三つの明るみになって床へ落ちる。主が音を叩く時は、いちばん近い一つがそこへ滑る。日を遮る大きな輪の影は engine.js の asKage
//  向きはどれも日の向き（放射状に集めない）。主役は床の明るみで、空気の筋は添え物。描く命令は無い。式は engine.js の mEnd（ashO＝格子の側 xyz と強さ、ashT＝落ちる所 xyz と太さ）
import { G } from '../engine.js';
import { kurasa } from '../tenkuu/kincho.js';
const { hypot: H, min, max, sin: S } = Math, BA = [-2060, 811], SX = .7071, EL = .404 /* 日の高さ ÷ 横 */, nami = x => (x = min(1, max(0, x)), x * x * (3 - 2 * x));
/** 床の明るみ [芯からの x, z, 筋の太さ, 強さ, 筋の横の長さ]。芯のまわりに三つ。どの向きでも一つは見える。場の芯は空ける */
const YUKA = [[-8.5, 7.0, .36, 1, 14], [8.6, 3.4, .32, .9, 13], [-4.6, -10.4, .36, .9, 13]];
export class KoushiHikari {
  constructor(c) { this.c = c; this.k = 0; this.a = 0; this.t = [0, 0, 0]; this.n = 0; }
  /** p 主人公、T 秒、kage 大きな耳が立っているか */
  tick(p, dt, T, on) {
    const { R, W } = this.c, d = H(p.x - BA[0], p.z - BA[1]), iru = on && d < 30 && p.y < 40, f = this.c.boss; this.k += ((iru ? 1 : 0) - this.k) * min(1, dt * 1.6); G.uAsP.value.set(-2060, 2.4, 811, on && d < 900 ? 1 : 0);
    if (this.k < .01) { if (this.on) { this.on = 0; G.ashK.value = G.ashS.value.w = 0; kurasa(R, 'ashiba', 0); R.namari.ashiba = 0; } return; } this.on = 1;
    /* 主が、鳴った所を決めて叩くまで（lords.js の at8）。叩いた後も、少しの間とどまる */ const tt = f?.kind === 'boss_ashi_orusu' && !f.dead && f.c?.snd8 && f.fl?.lk ? f.at8 : null; if (tt) { const v = this.a > .1 ? min(1, dt * 9) : 1; this.tm = 1.1; [tt.x, tt.y, tt.z].forEach((q, i) => { this.t[i] += (q - this.t[i]) * v; }); } else this.tm = max(0, (this.tm ?? 0) - dt); this.a += ((this.tm > 0 ? 1 : 0) - this.a) * min(1, dt * (this.tm > 0 ? 6 : 1.8)); const a = nami(this.a);
    kurasa(R, 'ashiba', (.34 + .22 * a) * this.k); R.namari.ashiba = (.30 + .30 * a) * this.k; G.ashK.value = this.k; G.ashB.value.set(p.x, p.y, p.z, 1); G.ashS.value.set(this.t[0], this.y ?? this.t[1], this.t[2], 1.0 * a * this.k); const O = G.ashO.value, E = G.ashT.value; if (this.y === undefined || (this.yt = (this.yt ?? 0) - dt) < 0) { this.yt = 2; this.y = W.raw(BA[0], BA[1]); this.ys = YUKA.map(q => W.raw(BA[0] + q[0], BA[1] + q[1])); }
    if (tt && !this.tt && this.a < .3) this.n = YUKA.reduce((m, q, i) => H(BA[0] + q[0] - tt.x, BA[1] + q[1] - tt.z) < H(BA[0] + YUKA[m][0] - tt.x, BA[1] + YUKA[m][1] - tt.z) ? i : m, 0); this.tt = !!tt;
    YUKA.forEach(([x, z, r, s, l], i) => { const w = i === this.n ? a : 0, X = BA[0] + x + (this.t[0] - BA[0] - x) * w, Z = BA[1] + z + (this.t[2] - BA[1] - z) * w, Y = this.ys[i] + (this.t[1] - this.ys[i]) * w; E[i].set(X, Y, Z, r * (1 + .2 * w)); O[i].set(X + SX * l, Y + l * EL, Z - SX * l, s * this.k * (.92 + .08 * S(T * .5 + i * 2.1)) * (1 + .4 * w - .55 * (a - w))); }); }
}
