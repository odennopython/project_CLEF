// 地上の主の強さ（docs/89 §11）：[体力の倍, 崩しの倍, 傷の倍]。それぞれの作り（lords.js・foes.js・oldrek.js・renshu.js・yotsume.js・saigo.js）が決めた数に、置く時に一度だけ掛ける。強さを直す時は、ここだけを触る
//  測り方：着く頃の段（dougu/te/dankai.js）の体と武器で、dougu/te/tsuyosa.js の避ける機械が倒し切るまで。目安は 司教 60〜120秒・六人の主 120〜240秒・王 200〜330秒、傷/分 80〜170%
//  傷は、瓶（始まり 4本〜12本、一口 45〜55%）で足りるかも見て決めた：秒 × 傷/分 が 1＋一口×本数 を超えないこと
//  並びは、導きの道が指す順
export const KAZU = {
  boss_oldrek: [3.3, 2.4, .52],
  boss_ashi_orusu: [2.2, 1.8, .75], boss_oto_mizukagami: [2.4, 1.8, .45], boss_sake_uro: [3.5, 2.5, 1.2], boss_kuro_kagura: [3.9, 2, 1.65], boss_salt: [6.6, 2, 1.95], boss_shimo_shigure: [4.4, 2.4, 1.1],
  boss_saigo: [3.8, 1.8, .75],
  boss_ro1: [2.8, 2.2, .85], boss_ro2: [1.9, 2.2, .9], boss_ro3: [3.0, 2.4, 1.05], boss_ro4: [2.7, 2.4, .95], boss_ro5: [3.1, 2.6, 1], boss_ro6: [2.3, 1.5, 1], boss_ro7: [4.0, 2.6, 1.1],
  boss_ya1: [2.3, 1.9, .55], boss_ya2: [3.6, 2.4, .5], boss_ya3: [2.2, 1.7, .5], boss_ya4: [2.1, 1.8, .45] };
export const kakeru = (f, k) => { const q = KAZU[k]; if (!q) return; f.max = f.hp = Math.round(f.max * q[0]); f.pz = f.poise = Math.round(f.pz * q[1]); f.dmg = (f.dmg ?? 1) * q[2]; };
