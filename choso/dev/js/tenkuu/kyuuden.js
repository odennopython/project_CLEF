// 宮殿：都の最後の道（docs/99）。数でなく、静けさ
//  中の都の奥から宮殿の庭まで、宮殿へ向いて膝をついたまま動かない者（koto: 'haika'）が増えて行く。寄っても、触れても気づかない。打てば、三人ずつ立つ（kincho.js の Seiretsu）
//  一度だけ：空の玉座の前へ着くと、灯がすべて落ち、鐘が一つ鳴る。明かりが戻ると、庭に居た十人が、玉座から扉まで二列に立ってこちらを見ている。間を通ると、一人ずつ膝をつく。扉の前に箱が一つ
import { O } from './kazu.js';
import { Seiretsu, yami } from './kincho.js';
const { hypot: H, atan2, min, sin: S, cos: C, abs } = Math, GYOKU = [0, -1071], KURO = .30, NAGA = 2.6; // 玉座の前・暗くなるまで・明けるまで
const muku = (f, x, z, k) => { const a = atan2(x - f.pos.x, z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, k); };
export class Kyuuden {
  constructor(d) { this.d = d; this.c = d.c; this.t = null; this.S = new Seiretsu(d, 'haika', 0); }
  tick(dt, p) {
    const c = this.c, x = p.x - O.x, z = p.z - O.z; if (z > -700 || z < -1130 || abs(x) > 130) { if (this.t !== null) this.sute(); return; } const s = c.S.tk ??= {}; this.S.tick(dt);
    if (this.S.on) { if (this.t !== null && this.t < NAGA) { yami(c.R, 0); this.t = NAGA; } return; } const L = c.foes.filter(f => f.def?.koto === 'haika' && !f.dead), T = c.T;
    if (this.t === null && !s.kd9 && !c.P.dead && H(x - GYOKU[0], z - GYOKU[1]) < 6 && p.y > O.y + 66) { const M = L.filter(f => f.def.niwa && !f.sdk9); if (M.length >= 6) { this.t = 0; this.M = M.sort((a, b) => b.pos.z - a.pos.z); s.kd9 = 1; c.save?.(); c.A.play?.('world/fire', { p: { x: p.x, y: p.y, z: p.z }, dB: -2, r: .5, ref: 14, max: 90 }); } }
    if (this.t !== null) { const a = this.t, t = this.t += dt; if (t < NAGA + 1) yami(c.R, t < KURO ? t / KURO : t < NAGA ? 1 : 1 - (t - NAGA) / .9); else if (a < NAGA + 1) yami(c.R, 0);
      if (a < .7 && t >= .7) this.M.forEach((f, i) => { const q = i % 2 ? 1 : -1, X = O.x + q * 4.4, Z = O.z - 1044 - 6.6 * (i >> 1), y = c.W.ground(X, Z, O.y + 70); f.pos.set(X, y, Z); f.home = { ...f.home, x: X, z: Z }; f.path = null; f.back = 0; f.c = null; f.cn = ''; f.tatsu9 = 1; f.face = atan2(p.x - X, p.z - Z); });
      if (a < 1.5 && t >= 1.5) { c.A.bell?.(.9, { id: 'tk_shourou9' }); c.ctx.vib?.(30); }
      if (a < 1.9 && t >= 1.9) c.okuru9?.({ id: 'tk_kyuu_ou', x: O.x, z: O.z - 1041, p: { x: O.x + 3, y: O.y + 68, z: O.z - 1041 } }); }
    for (const f of L) { if (f.tatsu9) { const l = H(f.pos.x - p.x, f.pos.z - p.z); if (this.t > NAGA + .8 && l < 5.2 && !f.haika9) { f.haika9 = 1; } if (!f.haika9) { muku(f, p.x, p.z, dt * 3); if (/^hiza9/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } continue; } } if (!f.c && !f.sdk9) f.play('hiza9_' + f.kind, f.haika9 ? .35 : .05); }
  }
  sute() { yami(this.c.R, 0); this.t = null; }
}
