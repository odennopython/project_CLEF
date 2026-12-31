// 鳴る喇叭の道（docs/105 の 12）：道の両脇に並ぶ、葦で編んだ小さい喇叭（形と場所は ashi.bin の rapI。docs/106）。口はみな、遠くの大きな輪を向く
//  そばで得物を振ると、喇叭が鳴る。まわりの者は、鳴った所へ寄って来る。14 秒のうちにもう一度どれかが鳴ると、鳴った所へ大きな手が落ちる。敵も来た人も、等しく叩く
//  敵の振った刃でも鳴る。戦っていれば自然に起き、わざと鳴らせば罠になる。主の決まり「鳴った所を叩く」を、ここで先に覚える。文は無い
import { THREE } from '../engine.js';
import { Ba } from '../michikusa4.js';
import { lure } from '../mech/base.js';
import { Te } from './te.js';
const { hypot: H, atan2, sin: S, cos: C, max } = Math, X0 = -1742, Z0 = 999;
/** 人の目の審査が済むまで 0（docs/105 の決まり）。検査は globalThis.RAPPA9 = 1 */
const DASU = globalThis.RAPPA9 ?? 0;
const TODOKU = 2.3, TSUZUKI = 14, YOBU = 32, NIN = 3;
export class Rappa extends Ba {
  constructor(m) { super(m, 'rappa', X0, Z0, 62); this.n9 = []; this.mae = -99; }
  static site() { return null; } /* 人は足さない。60m 内に、もう 16 人居る */
  get L() { if (!DASU) return []; const T = this.c.T; if (T < this.Lt && T > this.Lt - 1) return this.Lq; this.Lt = T + .5; return this.Lq = this.c.foes.filter(f => !f.dead && !f.boss && !f.hid && !f.def?.koto && H(f.pos.x - X0, f.pos.z - Z0) < 62); }
  go(dt, p, L) {
    if (!DASU) return;
    const c = this.c, P = c.P, T = c.T, J = c.W.ashiMimi?.J?.rapI; this.d9 = 1; this.te?.tick(dt); this.iki(dt); if (!J || P.dead) return;
    const furu = q => q.c?.hit && q.t > q.c.hit[0] - .02 && q.t < q.c.hit[1] + .04; const F = [furu(P) ? p : null]; for (const f of L) if (!f.dead && !f.hid && furu(f)) F.push(f.pos); for (const q of F) { if (!q) continue; let b = -1, m = TODOKU; J.forEach((r, i) => { const d = H(r[0] - q.x, r[2] - q.z); if (d < m && T - (this.n9[i] ?? -99) > 2.6 && Math.abs(r[1] - q.y - 1) < 3) { m = d; b = i; } }); if (b >= 0) this.naru(b, J[b], L); }
  }
  naru(i, [x, y, z, D], L) { const c = this.c, T = c.T, a = atan2(-2060 - x, 811 - z), q = new THREE.Vector3(x, y, z); this.n9[i] = T; this.fuki = { t: 0, x, y, z, a }; c.A.play?.('amb/moan', { p: q, dB: 9, r: 2.1 - D, ref: 16, max: 180 }); c.A.bell?.(.16, { id: 'mk_rappa' + i }); c.ring?.(new THREE.Vector3(x, c.W.raw(x, z) + .25, z), 12, 9, 0); c.vib?.(16);
    /* 寄るのは近い三人まで。ここは人が多く、みな寄ると 18 人に囲まれた */ const N = L.filter(f => !(f.aggro && H(f.pos.x - c.P.pos.x, f.pos.z - c.P.pos.z) < 9) && f.max < 500 && H(f.pos.x - x, f.pos.z - z) < YOBU).sort((f, g) => H(f.pos.x - x, f.pos.z - z) - H(g.pos.x - x, g.pos.z - z)); for (const f of N.slice(0, NIN)) { f.aggro = 0; f.yT9 = T + 1.2; lure(f, x + S(a) * 1.6, z + C(a) * 1.6, 7); }
    const te = this.te ??= new Te(c); if (T - this.mae < TSUZUKI && !te.iru) { const u = x + S(a) * 1.4, w = z + C(a) * 1.4; te.oroshi(u, w, a, { sc: 1.15, r: 3, itami: 32, ataru: () => { const at = new THREE.Vector3(u, c.W.raw(u, w) + .8, w); for (const f of c.foes) if (!f.dead && !f.boss && !f.hid && H(f.pos.x - u, f.pos.z - w) < 3.5) c.envFoe?.(f, 130, 120, at); } }); this.mae = -99; } else this.mae = T; }
  /** 鳴っている間、口から葦の屑が吹き出す */
  iki(dt) { const k = this.fuki; if (!k) return; k.t += dt; if (k.t > .8) { this.fuki = null; return; } if ((k.n = (k.n ?? 0) - dt) < 0) { k.n = .05; const r = Math.random; for (let i = 0; i < 3; i++) this.c.FX?.add?.({ x: k.x + S(k.a) * .5, y: k.y + .3, z: k.z + C(k.a) * .5 }, { x: S(k.a) * (4 + 3 * r()) + r() - .5, y: 1.6 + 1.6 * r(), z: C(k.a) * (4 + 3 * r()) + r() - .5 }, [.62, .54, .36, .8], .02 + .025 * r(), .9 + .5 * r(), -4); } }
  modoru() { this.fuki = null; this.mae = -99; }
  kesu() { this.te?.kesu(); this.te = null; }
}
Rappa.nokoru = Rappa.nokotta = 1;
export const RP = { rappa: Rappa };
