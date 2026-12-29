// 区を決める：高さの式と日の向きから、日の当たらない所を求める。置く道具と検査が同じ物を見る
import { ue, kita, IKE, NIWA, miyako, michi, NO, KANE2, ZANGAI, TAKI } from '../../js/tenkuu/riku.js'; import { O } from '../../js/tenkuu/kazu.js';
export { ue, kita, IKE, NIWA, miyako, michi, NO, KANE2, ZANGAI, TAKI, O };
const H = Math.hypot, SX = .656 / .928, SZ = -.656 / .928, SY = .375 / .928;
const C = 8, X0 = -1960, Z0 = -2060, W = 490, N = 310; let HT = null; // 8m の高さの図（探りを速くするため。置く高さには使わない）
const zu = () => { if (HT) return HT; HT = new Float32Array(W * N); for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) HT[j * W + i] = ue(X0 + (i + .5) * C, Z0 + (j + .5) * C) ?? -999; return HT; };
export const h8 = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= W || j >= N ? -999 : zu()[j * W + i]; };
/** 山の影の中か */
export const kage = (x, z) => { const h = h8(x, z); if (h < -900) return 0; for (let d = 24; d < 1100; d += 12) if (h8(x + SX * d, z + SZ * d) > h + 2.5 + d * SY) return 1; return 0; };
let KG = null; export const kageZu = () => KG ??= (() => { const a = new Uint8Array(W * N); for (let j = 0; j < N; j++) for (let i = 0; i < W; i++) a[j * W + i] = kage(X0 + (i + .5) * C, Z0 + (j + .5) * C); return a; })();
export const kg = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= W || j >= N ? 0 : kageZu()[j * W + i]; };
const wari = (x, z, r) => { let n = 0, k = 0; for (let a = 0; a < 12; a++) for (const q of [r * .5, r]) { n++; k += kg(x + Math.sin(a * .524) * q, z + Math.cos(a * .524) * q); } return k / n; };
/** 区の名。置けない所は null */
export function ku(x, z) { const k = kita(x, z), h = h8(x, z); if (k < 7 || h < -40 || miyako(x, z, 62) || z > -345 && Math.abs(x) < 700) return null; if (k < 52) return 'fuchi'; const w = wari(x, z, 44); if (z < -1290 || h > 178) return 'mine'; if (z < -800 && z > -1130 && w > .12 && w < .88) return 'sakai'; if (z < -880 && w >= .5) return 'tani'; if (z < -1150) return 'mine'; if (z < -900 && Math.abs(x) < 1500) return 'sakai'; if (x > 380) return 'yake'; if (x < -380) return 'sato'; return 'sakai'; }
/** 半径 r の中の高さの差と、いちばん急な傾き */
export const okofu = (x, z, r) => { const h0 = ue(x, z); if (h0 === null) return [99, 9]; let lo = h0, hi = h0, s = 0; for (const q of [r * .35, r * .7, r]) for (let i = 0; i < 10; i++) { const a = i * .628 + q, h = ue(x + Math.sin(a) * q, z + Math.cos(a) * q); if (h === null) return [99, 9]; lo = Math.min(lo, h); hi = Math.max(hi, h); s = Math.max(s, Math.abs(h - h0) / q); } return [hi - lo, s]; };
export const ike = (x, z) => H(x - IKE[0], (z - IKE[1]) * 1.25) - IKE[2];
