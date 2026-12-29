// 区を決める：地形の係の式（js/tenkuu/chikei.js の ku・hinataNo）をそのまま引く。置く道具と検査が同じ物を見る
import { ue, kita, IKE, NIWA, miyako, michi, NO, KANE2, ZANGAI, TAKI, ku as koi, hinataNo, IWA1, TSUI } from '../../js/tenkuu/riku.js'; import { O } from '../../js/tenkuu/kazu.js';
export { ue, kita, IKE, NIWA, miyako, michi, NO, KANE2, ZANGAI, TAKI, O, IWA1, TSUI };
const H = Math.hypot, o9 = {};
/** 永久の影の中か（1＝影） */
export const kg = (x, z) => hinataNo(x, z) < .5 ? 1 : 0;
/** 区の名（いちばん濃い区）。置けない所は null */
export function ku(x, z) { const k = kita(x, z), h = ue(x, z); if (k < 7 || h === null || h < -40 || miyako(x, z, 62) || z > -345 && Math.abs(x) < 700) return null; if (k < 50) return 'fuchi'; koi(x, z, o9); let b = null, v = .2; for (const n of ['sakai', 'tani', 'mine', 'yake', 'sato']) if (o9[n] > v) { v = o9[n]; b = n; } return b ?? 'mine'; }
/** 半径 r の中の高さの差と、いちばん急な傾き */
export const okofu = (x, z, r) => { const h0 = ue(x, z); if (h0 === null) return [99, 9]; let lo = h0, hi = h0, s = 0; for (const q of [r * .35, r * .7, r]) for (let i = 0; i < 10; i++) { const a = i * .628 + q, h = ue(x + Math.sin(a) * q, z + Math.cos(a) * q); if (h === null) return [99, 9]; lo = Math.min(lo, h); hi = Math.max(hi, h); s = Math.max(s, Math.abs(h - h0) / q); } return [hi - lo, s]; };
export const ike = (x, z) => H(x - IKE[0], (z - IKE[1]) * 1.25) - IKE[2];
