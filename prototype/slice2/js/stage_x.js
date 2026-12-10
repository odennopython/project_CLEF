// stage_x.js：新しいステージ（6・7…）の世界の口の一覧（docs/137 §2.7.1）。world.js が ?stage の番号で引く。
//   各ステージのモジュールは { replaceCity: 街の部品を捨てて置き換えるか, build(ctx) → { stat, attach(root, mats) } } を出す。
//   ctx：{ B（入れ物：p・f0・f1・fol・dec・gnd・road・wire…）, Batch, WH, GL, CELL, uvc, mulberry, WIDE, period, card, tree, lights, lots, yards, poles, terrain（R.terrain） }
//   据える z：B.p.anchored(z, (b) => { b.box(...) }) で足した形は、z の地面の高さでまるごと上下する（高低差のステージ）。
//   ステージ 7（ST7）は下の 1 行を足す：import { STAGE7X } from './stage7.js'; XSTAGE[7] = STAGE7X;
import { STAGE6X } from './stage6.js';
import { STAGE7X } from './stage7.js';   // ステージ7「甍の道」（ST7）
export const XSTAGE = { 6: STAGE6X };
XSTAGE[7] = STAGE7X;
