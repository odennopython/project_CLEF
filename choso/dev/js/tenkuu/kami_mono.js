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
yo('tk_yumi', { p: ISHI, c: KIN, d: [.30, .275, .23], b: [.5, .45, .36], s: [.10, .085, .07] });
yo('tk_mai', { p: ISHI, c: KIN, d: [.090, .020, .018], b: [.5, .45, .36], s: [.26, .23, .19] });
yo('tk_hane', { p: ISHI, c: KIN, d: [.10, .085, .065], b: [.50, .47, .41], s: [.12, .10, .08], g: [2.6, 1.6, .6] });
yo('tk_ishi', { p: [.36, .335, .29, 0], c: KIN, d: [.2, .18, .15], b: [.4, .36, .3], s: [.62, .58, .50] });
yo('tk_kyojin', { p: [.40, .37, .315, 0], c: KIN, d: [.075, .060, .045], b: [.5, .45, .36], s: [.055, .046, .037], g: [4.2, 2.5, .9] });
yo('tk_shishi', { p: ISHI, c: KIN, d: [.2, .18, .15], b: [.5, .45, .36], g: [3.6, 2.0, .7] });
yo('tk_shoku', { p: ISHI, c: [.80, .50, .18], d: [.052, .030, .038], b: [.5, .45, .36], s: [.034, .024, .028] });
yo('tk_kami', { p: ISHI, c: KIN, d: [.37, .345, .295], b: [.5, .45, .36], s: [.16, .145, .12], g: [0, 0, 0] });
yo('tk_hito', { p: [.47, .42, .36, 0], c: KIN, d: [.34, .32, .28], b: [.42, .38, .30], s: [.40, .345, .285] });
/** 武器の一覧へ足す（arms.js の loadData が呼ぶ） */
export const BUKI9 = {};
export function kamiW(D) { for (const k in BUKI9) D.weapon[k] ??= BUKI9[k]; }
