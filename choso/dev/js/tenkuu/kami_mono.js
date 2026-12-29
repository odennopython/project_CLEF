// 神々の持ち物（docs/77）：着る物の色、武器・盾・具足の一覧、形の読み込み。形は katachi/kami/ が起こし、assets/kami/ に置く
import { IRO } from '../yoroi.js';
import { GAITOU } from '../gaitou.js';
export const KA = 'assets/kami/';
const yo = (id, o) => { IRO[id] = { mesh: '../kami/yo/' + (o.mesh ?? id), ...o, mesh9: undefined }; IRO[id].mesh = '../kami/yo/' + (o.mesh ?? id); };
// 色：p 白い石、c 金、d 布、b 羽と毛、s 具足の下の体、g 割れ目と光
const ISHI = [.44, .405, .345, 0], KIN = [.86, .58, .22];
yo('tk_monban', { p: ISHI, c: KIN, d: [.115, .088, .062], b: [.5, .45, .36], s: [.050, .042, .034] });
yo('tk_inori', { p: ISHI, c: KIN, d: [.33, .30, .25], b: [.5, .45, .36], s: [.17, .15, .125] });
yo('tk_mon', { p: ISHI, c: KIN, d: [.120, .022, .020], b: [.5, .45, .36], s: [.060, .048, .036], g: [3.4, 2.1, .85] });
/** 武器の一覧へ足す（arms.js の loadData が呼ぶ） */
export const BUKI9 = {};
export function kamiW(D) { for (const k in BUKI9) D.weapon[k] ??= BUKI9[k]; }
