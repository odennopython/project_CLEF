// 動く物・閉じる物の上で遊びを閉じた時の、続きの場所（共通）
//  開き直すと、動く物は始めの所へ戻っている。乗っていた場所をそのまま覚えると、宙や海の中から始まる。
//  乗っている間、毎コマ kishi(x, z) を呼ぶ：続きは、その岸の足場から。いまの潮でそこが深ければ、いちばん最後の鐘から
//  （game.js の safeSave は、P.dai9 が新しい間、P.ki9 を続きの場所にする）
import { C, W, X } from './base.js';
export function kishi(x, z) { const P = C.P; if (!P || P.dead) return; P.dai9 = X.T; const y = W.raw(x, z); P.ki9 = W.waterLevel(x, z) - y > .45 ? null : [x, y, z, P.face, P.hp, P.flask]; }
/** 足もとが本当の地面か（岸の候補を覚える時に使う） */
export const riku = p => Math.abs(p.y - W.raw(p.x, p.z)) < .25 && W.waterLevel(p.x, p.z) - p.y < .3;
