// カメラを、本物の地形と置き物の当たりの上で、画なしで動かす土台（honpen_rig ＋ chikei）。check_michi.cjs と同じ歩かせ方・同じ数え方
//  HONPEN=<game> で版を選ぶ。使い方：me_michi.mjs・me_tatakai.mjs
import { L0, near as build, idx } from '../chikei.mjs'; import { boot } from '../honpen_rig.mjs';
export { L0, build, idx };
export async function okosu(x, z, R, sites = []) { build(x, z, R); let W; const w3 = { raw: L0.raw.bind(L0), raw0: (x, z) => L0.raw0(x, z), ground: (x, z, y) => L0.ground(x, z, y), move: (p, a, b, r) => L0.move(p, a, b, r), ray: (a, b, r = .25, c = 0) => { const k = L0.ray(a, b, r, c); if (W) W.rayDyn = L0.rayDyn; return k; }, lift: (x, z) => L0.lift(x, z), normal: (x, z, o) => { const e = 1; o.set(w3.raw(x - e, z) - w3.raw(x + e, z), 2 * e, w3.raw(x, z - e) - w3.raw(x, z + e)); return o.normalize(); }, waterLevel: () => -.55, grid: L0.grid, plat: L0.plat, dyn: L0.dyn, t: L0 }; const g = await boot({ sites, ...w3, bells: [{ id: 'b', x: x + 900, y: 0, z: z + 900, a: 0, name: '鐘' }] }); W = g.W; return g; }
export const T3 = async g => g.THREE;
