// 吊り物（七隻の墓場の大錨）：結び目から下がり、遠くからも揺れて見える。d: { type:'tsuri', x, z, a, y:吊り元の高さ（拠点の地面から）, buhin:部品の名（遠い形は _toku）, naga:揺れの長さ, fure:振れ（度）, tooi, chikaku }
import { THREE, C, W, X, PI, snd, piece } from './base.js';
export function tsuri(M, d) {
  const Y = W.raw(M.site.x, M.site.z) + d.y, L = d.naga ?? 14, A = (d.fure ?? 4) * PI / 180, om = Math.sqrt(9.8 / L) * .8, p0 = M.ph; M.y = Y; M.g.position.y = Y; M.r = 6;
  const [n, f] = [0, 1].map(k => { const g = new THREE.Group(); g.rotation.order = 'ZXY'; M.g.add(g); piece(M, d.buhin + (k ? '_toku' : ''), 0, 0, 0, 0, 1, { to: g }); return g; }); let s0 = 0; M.T9 = () => n;
  M.update = () => { const T = X.T, w = 1 + .35 * Math.sin(T * .071 + p0) + .25 * Math.sin(T * .173), a = Math.sin(T * om + p0), b = Math.sin(T * om * .93 + p0 * 2.1), far = Math.hypot(C.P.pos.x - M.x, C.P.pos.z - M.z) > (d.chikaku ?? 130); n.visible = !far; f.visible = far;
    for (const g of [n, f]) { g.rotation.z = A * w * a; g.rotation.x = A * .45 * b; g.rotation.y = .12 * Math.sin(T * .19 + p0); }
    const s = Math.sign(Math.cos(T * om + p0)); if (s !== s0) { if (s0 && !far) { const p = { x: M.x, y: Y, z: M.z }; snd('world/creak', p, { dB: 9, r: .45, ref: 24, max: 220, pri: 5 }); if (s > 0) snd('world/chain', p, { dB: 5, r: .55, ref: 18, max: 140, delay: .3 }); } s0 = s; } };
}
