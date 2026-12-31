// 野でだけ手に入る武器・盾・具足（docs/86）。形は katachi/tenkuu_no/buki.py・gusoku.py が起こし、assets/tenkuu_no/ に置く。値は、同じ種の今ある物の範囲（いちばん強い物は越えない）
import { IRO } from '../yoroi.js';
import { GAITOU } from '../gaitou.js';
import { YURAI } from '../yurai.js';
import { M9 } from './no_m.js';
const AT = 'assets/tenkuu_no/w/', PU = { bow: [.05, .19, .87, 4.4], greatspear: [1.0, 1.8, 6.2, 34], spear: [.30, .55, 2.4, 8.7], scythe: [-.60, -1.0, -1.8, 13.1], sword: [.34, .87, 2.1, 11.3], hammer: [.30, .60, 1.6, 28.3], greathammer: [.52, 1.54, 4.3, 43.9], shield: [.82, 1.24, 3.3, 26.2], whip: [.20, .45, 1.3, 9] };
export const NOW9 = {}; const w9 = (id, name, cls, dmg, stam, poise, k, v, text, kiku, skill, yurai) => { const p = PU[cls]; NOW9[id] = { id, name, class: cls, tier: 5, dmg, stam, poise, trait: { k, v }, push: { light: p[0], finish: p[1], charge: p[2], hold: p[3] }, answers: [{ by: '癖', k, text }], skill, region: 'tenkuu', m: M9[id], kiku, at: AT }; YURAI[id] = yurai; };
w9('no_hinomi', '眼磨きの長棹', 'spear', 34, 17.4, 14, 'ember', 9, '攻撃で敵が炎上', 'hai', 'hanabi', "鏡は　日に背を向けて磨く。\n映った日でも　目は焼ける。");
w9('no_oogama', '刈り頭の継ぎ鎌', 'scythe', 42.5, 24.6, 20, 'spinx', 1, '連撃の最後に回転斬り', 'ki', 'uzushio', "鎌を二枚　縄で継いだ。\nひと振りで　畝ひとつ。");
w9('no_kagekui', '影測りの大杭', 'greatspear', 57.5, 31.2, 51, 'run', .40, 'ダッシュ攻撃の威力|+40%', 'kyo', 'umiwari', "杭の影が　社に届けば昼餉。\nきょうも　まだ届かぬ。");
w9('no_oohari', '織り手の大針', 'sword', 35.5, 17.6, 15.8, 'follow', 1, '踏み込み距離|+35%', 'hito', 'kasanegane', "屋根は　風のやむ間に縫う。\n糸の端は　下の者が持つ。");
w9('no_narizuchi', '鳴り茸の槌', 'hammer', 39, 19.8, 36, 'break', .5, '体勢崩し|+50%', 'kemono', 'togeyoroi', "干した茸は　鳴らない。\n生の茸は　さわると鳴る。");
w9('no_wari', '石切りの割り槌', 'greathammer', 58, 37.2, 92, 'metal', .30, '重装の敵への威力|+30%', 'tetsu', 'tenchi', "楔を三本打って　割れなかった石。\n社の踏み石に　していた。");
w9('no_makigusari', '鎖番の巻き鎖', 'whip', 27, 15.8, 15, 'root', .8, '連撃の最後と溜め攻撃で敵を拘束', 'kara', 'kasanegane', "鎖番は　下を見ない。\n輪をひとつずつ　さわって行く。");
w9('no_kazakiri', '風切り骨の弓', 'bow', 19, 15.2, 9, 'far', .30, '離れた間合いでの威力|+30%', 'kemono', 'hoshiyomi', "鳥の骨は　かるい。\n運ぶ時は　重しを付ける。");
w9('no_tate_do', '日返しの銅板', 'shield', 34, 18.4, 38, 'ember', 10, '攻撃で敵が炎上', 'shio', 'togeyoroi', "銅板を吊ると　日が里へ返る。\n洗い物が　よく乾く。");
w9('no_tate_kasa', '日傘の盾', 'shield', 32, 17.8, 36, 'guardhold', .6, '溜め中、正面からの被ダメージ|-60%', 'doro', 'chinomichi', "日傘に　三人で入った。\n骨が曲がったのは　その時。");
const T = [.105, .095, .090], y9 = (id, y, iro, name, c, fx, text, yurai) => { IRO[y] = { mesh: '../tenkuu_no/yo/' + y, ...iro }; GAITOU[id] = { yo: y, name, c, fx, text }; YURAI[id] = yurai; };
y9('no_kasa_y', 'no_y_kasa', { p: [.36, .27, .15, 0], c: [.20, .13, .075], d: [.30, .245, .17], b: [.42, .36, .27], s: [.095, .075, .056] }, '日除けの旅衣', [.30, .245, .17], [{ k: 'def', v: .26 }, { k: 'stamregen', v: .25 }, { k: 'drinkheal', v: .20 }], '被ダメージ|-26%\nスタミナ回復速度|+25%\n回復薬の回復量|+20%', "里を出る者に　家ごとに縫う。\nうちは　袖を縫った。");
y9('no_kuro_y', 'no_y_kuro', { p: [.25, .21, .17, 0], c: [.52, .49, .42], d: [.030, .034, .046], b: [.10, .10, .12], s: [.026, .027, .034] }, '黒布の重ね衣', [.030, .034, .046], [{ k: 'def', v: .30 }, { k: 'rollcost', v: -.25 }, { k: 'break', v: .20 }], '被ダメージ|-30%\n回避の消費スタミナ|-25%\n体勢崩し|+20%', "谷では　目を使わない。\n挨拶は　袖をつまむ。");
/** 武器の一覧へ足す（kami_mono.js の kamiW が呼ぶ。当て布） */
export const noW = B => { for (const k in NOW9) B[k] ??= NOW9[k]; };
