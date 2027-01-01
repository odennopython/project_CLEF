// 地上の主の強さ（docs/89 §11）：[体力の倍, 崩しの倍, 傷の倍]。それぞれの作り（lords.js・foes.js・oldrek.js・renshu.js・yotsume.js・saigo.js）が決めた数に、置く時に一度だけ掛ける。強さを直す時は、ここだけを触る
//  測り方：着く頃の段（dougu/te/dankai.js）の体と武器で、dougu/te/tsuyosa.js の避ける機械が倒し切るまで。目安は 軽い武器と重い武器の平均で 司教 80秒・母と双騎士 115〜125秒・ほかの四人 125〜145秒・王 190〜210秒・櫓と四ツ銘 100〜150秒、傷/分 90〜130%（人は機械の 1.5〜2倍かかる見込み）
//  傷は、瓶（始まり 4本〜12本、一口 45〜55%）で足りるかも見て決めた：秒 × 傷/分 が 1＋一口×本数 を超えないこと
//  六人と王は、12/31 に「本当に死ぬまで」の勝つ割合で直した（te/saka.js、docs/89 手強さの坂）：寄り道の少ない人が弾いて 3 割、王は 2 割。上の秒と傷/分の目安は、櫓と四ツ銘と司教の分
//  並びは、導きの道が指す順
export const KAZU = {
  boss_oldrek: [2.0, 2.4, .5], /* 武器 +0 でまっすぐ来た人に 264 秒かかった（docs/117-tooshi）。命を三割減らして 4,020 → 2,800。技と傷は前のまま */
  boss_ashi_orusu: [2.32, 1.8, 1.05], boss_oto_mizukagami: [1.85, 1.8, .5], boss_sake_uro: [2.64, 2.5, 1.02], boss_kuro_kagura: [3.7, 2, 1.75], boss_salt: [5.9, 2, 2.22], boss_shimo_shigure: [2.92, 2.4, .74],
  boss_saigo: [2.88, 1.8, .76],
  boss_ro1: [2.8, 2.2, .85], boss_ro2: [1.9, 2.2, 1.15], boss_ro3: [3.2, 2.4, 1.2], boss_ro4: [3.0, 2.4, .85], boss_ro5: [3.1, 2.6, 1], boss_ro6: [2.5, 1.5, .95], boss_ro7: [4.6, 2.6, 1.25],
  boss_ya1: [1.8, 1.9, .48], boss_ya2: [3.6, 2.4, .4], boss_ya3: [2.2, 1.7, .36], boss_ya4: [2.1, 1.8, .38] };
export const kakeru = (f, k) => { const q = KAZU[k]; if (!q) return; f.max = f.hp = Math.round(f.max * q[0]); f.pz = f.poise = Math.round(f.pz * q[1]); f.dmg = (f.dmg ?? 1) * q[2]; };
