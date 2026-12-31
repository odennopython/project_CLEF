// 敵の気配（docs/81 §45）：始まりの浜から見上げて、敵の居る事が分かる物。煙の柱は far.js（潮待ちの丘の、本当に焚いている火）
//  晒し杭：丘の稜線に、死んだ兵の外套と兜を掛けた杭の列。遠目で人の列に見える太さで作る（置き物の竿は遠くで消え、旗だけが浮いた）
//  動く灯：村の囲いの番が提げる灯。本人が居る時は本人に付き、遠くて居ない時は同じ持ち場を往復する。近くでは消して、本人の姿に任せる
import { THREE, matId } from '../engine.js'; import { Katachi } from '../tochi_ie.js'; import { h3 } from '../mura_kata.js';
const { sin: S, cos: C, hypot: H, min, max } = Math, IRO9 = { kehai_ki: { tex: 'bark', scale: 1.1, bump: 1.2, tint: [.17, .135, .105] }, kehai_nuno: { tex: 'cloth', scale: .8, bump: 1.6, tint: [.078, .060, .056] }, kehai_tetsu: { tex: 'bark', scale: .8, bump: .5, tint: [.085, .085, .090] } };
/* 稜線の両端（浜の (-1147,2120) から一番高く見える線） */ const A9 = [-1220.1, 2071.2], B9 = [-1223.4, 2081.2], BAN = [-1149, 1990];
export class Kehai {
  constructor(W) { this.W = W; this.M = null; this.t = 0; }
  _kui() {
    const { W } = this, k = new Katachi(0); Object.assign(W.idx.materials, IRO9); const ki = matId('kehai_ki'), nu = matId('kehai_nuno'), te = matId('kehai_tetsu'), n = 7, dx = B9[0] - A9[0], dz = B9[1] - A9[1], L = H(dx, dz), t = [dx / L, dz / L]; for (let i = 0; i < n; i++) {
      const h = j => h3(i, j, 7), u = (i + (h(1) - .5) * .5) / (n - 1), x = A9[0] + dx * u + (h(2) - .5) * .8, z = A9[1] + dz * u, y = W.raw(x, z), T = 2.5 + 1.3 * h(3), lx = (h(4) - .5) * .5, lz = (h(5) - .5) * .5, P = (a, e, o = 0) => [x + lx * e / T + t[0] * a + t[1] * o, y + e, z + lz * e / T + t[1] * a - t[0] * o];
      k.maru([P(0, -.5), P(.02, T * .5), P(0, T)], r => .085 - .025 * r, ki, 6); const yo = T - .45, w = .55 + .15 * h(6), sa = (h(7) - .5) * .3; k.maru([P(-w, yo + sa), P(w, yo - sa)], () => .05, ki, 5); if (i === 2 || i === 5) continue; /* 二本は、まだ空いている */
      /* 外套：横木から垂れ、裾ほど狭く裂ける。左右の袖は、力なく下がる */ for (let q = 0; q < 5; q++) { const a = (q / 4 - .5) * w * 1.25, l = 1.15 + .55 * h3(i, q, 2), sw = .10 * (h3(i, q, 4) - .5); k.ita([P(a, yo + .06 - sa * a / w, .03), P(a * .92 + sw, yo - l * .5, .12), P(a * .75 + sw * 3, yo - l, .06)], v => w * .46 * (1 - .35 * v), .03, [t[0], 0, t[1]], nu, i * 9 + q); } for (const e of [-1, 1]) k.ita([P(e * w * .92, yo + .03 - sa * e), P(e * w * 1.08, yo - .45), P(e * w * 1.02, yo - .85 - .2 * h(8))], .17, .06, [t[0], 0, t[1]], nu, i + 40 + e);
      /* 兜：俯く */ const c = P((h(9) - .5) * .12, T + .02, .06); k.ishi(c, .34, .40, .36, i + 3, te); }
    for (let i = 0; i < k.P.length; i += 3) { k.P[i] -= A9[0]; k.P[i + 2] -= A9[1]; } W.matOf({ kit: 1 }, 'kehai'); const M = this.M = new THREE.Mesh(k.deru(), W.kitH); M.position.set(A9[0], 0, A9[1]); M.castShadow = M.receiveShadow = true; M.name = 'kehai_kui'; M.updateMatrixWorld(); M.matrixAutoUpdate = false; W.scene.add(M);
    const g = this.hi = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.2, 1.3), fog: false })); g.name = 'kehai_hi'; g.frustumCulled = true; W.scene.add(g);
  }
  tick(p, foes, cam) { const { W } = this, d = H(p.x - A9[0], p.z - A9[1]); if (!this.M) { if (d > 260 || W.region(p.x, p.z) !== 6) return; this._kui(); } this.M.visible = d < 420;
    const g = this.hi, D = H(p.x - BAN[0], p.z - BAN[1]); g.visible = D > 34 && D < 230; if (!g.visible) return; this.t += 1 / 60; let x, z, f = null; for (const q of foes ?? []) { const o = q.pos ?? q.p; if (o && H(o.x - BAN[0], o.z - BAN[1]) < 5 && !(q.hp <= 0)) f = o; }
    if (f) { x = f.x + .35; z = f.z + .2; } else { const u = (this.t * .055) % 2, v = u < 1 ? u : 2 - u; x = BAN[0] - 4 + 8 * v; z = BAN[1]; } const y = f ? f.y : (this.y9 ??= W.ground(BAN[0], BAN[1], 40)); g.position.set(x, y + 1.25 + .06 * S(this.t * 5), z); g.scale.setScalar(max(.09, D * .0040) * (.92 + .08 * S(this.t * 17))); }
}
