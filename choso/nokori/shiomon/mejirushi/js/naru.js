// 遠くで鳴る物：横を走る人を振り向かせる音。決まった間で、続きの音を一組鳴らす（同じ間が続かないよう、間はゆれる）
//  d: { type:'naru', x, z, y:高さ（拠点の地面から）, tooi:起こす距離, kiku:届く距離, ma:[短い,長い], oto:[[名, 大きさdB, 速さ, 遅れ秒]…] }
import { W, C, snd } from './base.js';
export function naru(M, d) {
  const p = { x: M.x, y: W.raw(M.site.x, M.site.z) + (d.y ?? 0), z: M.z }, [a, b] = d.ma ?? [8, 13]; let t = 1.5 + (M.ph % 3), n = 0;
  M.update = dt => { t -= dt; if (t > 0) return; n++; t = a + (b - a) * (.5 + .5 * Math.sin(n * 2.4 + M.ph)); const D = Math.hypot(C.P.pos.x - p.x, C.P.pos.z - p.z); if (D > (d.kiku ?? 300)) return; for (const [k, g = 0, r = 1, s = 0] of d.oto) snd(k, p, { dB: g, r: r * (.96 + .08 * ((n * .618) % 1)), ref: 28, max: d.kiku ?? 300, delay: s, pri: 4 }); };
}
