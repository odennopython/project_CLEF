// 回る物（溶ける迷路の昔の井戸の風車）：風の息で速くなり、緩み、止まりかけて、また回る。遠くからも回って見える
//  d: { type:'mawaru', x, z, a, y:軸の高さ（拠点の地面から）, buhin:部品（原点＝軸、+z が表）, byou:一回りの秒, tooi }
import { C, W, X, PI, snd, piece } from './base.js';
export function mawaru(M, d) {
  const Y = W.raw(M.site.x, M.site.z) + d.y, w0 = 2 * PI / (d.byou ?? 11); M.r = d.r ?? 5; M.y = Y; M.g.position.y = Y; const n = piece(M, d.buhin, 0, 0, 0, 0, 1); let w = w0, a = M.ph, kc = 0;
  M.T9 = () => ({ a, w });
  M.update = dt => { const T = X.T, kaze = .55 + .45 * Math.sin(T * .19 + M.ph) + .35 * Math.sin(T * .071 + 1.3) + .12 * Math.sin(T * .83); w += (w0 * Math.max(.06, kaze) * 1.35 - w) * Math.min(1, dt * .35); a += w * dt * (1 + .05 * Math.sin(a)); /* 一枚欠けているので、重さが片寄って回る */
    M.g.rotation.order = 'YXZ'; M.g.rotation.z = -a; const k = Math.floor(a / (2 * PI) * 2); if (k !== kc) { kc = k; if (Math.hypot(C.P.pos.x - M.x, C.P.pos.z - M.z) < 170) { const p = { x: M.x, y: Y, z: M.z }; snd('world/creak', p, { dB: k % 2 ? 6 : 3, r: k % 2 ? .62 : .74, ref: 16, max: 180, pri: 4 }); if (k % 5 === 0) snd('foley/cloth_big', p, { dB: 4, r: .7, ref: 14, max: 120, delay: .3 }); } } };
}
