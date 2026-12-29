// 敵を増やす決まり（docs/74）。場面には、その仕事をしている者を置く。言葉は jobs.js が読み、眠る・座る・掘る・割る・漁る の動きになる
export const SG = ['塩を量って籠へ', '鍋の火を見る', '座って網を繕う', '寝床で眠る', '墓の土を掘る', '葦を並べて束ねる', '舟板を削る', '筒を探って鰻を数える', '供え物を数える', '座って人形を編む', '刃を研ぐ', '食卓に座る', '帳面の前に座る', '荷を拾い集める', '蝋燭の前に座る', '薪を割る', '灰を掘る', '骨を拾って並べる', '炉のそばで眠る', '槌で打つ', '綱を集める', '座って潜る支度', '崩れた荷を漁る', '魚を切る', '手紙の前に座る', '橇の荷を並べる', '毛布で眠る', '火で靴を温める', '氷を割る', '雪を掘る'];
// 土地の群れ：[種, 重み, 一度に居る数の下と上]
export const MR = {
  shio: [['hs_shiokaki', 3, 1, 2], ['hs_karamochi', 2, 1, 1], ['hs_moriuchi', 3, 1, 2], ['hound', 3, 2, 3], ['saltcrab', 3, 2, 3], ['archer', 1, 1, 1], ['brinefly', 1, 2, 3], ['axe', 2, 1, 2]],
  ashi: [['hs_ashigakure', 4, 1, 3], ['hs_mizusao', 3, 1, 2], ['hs_minomusha', 1, 1, 1], ['hound', 2, 2, 3], ['reedknight', 1, 1, 1], ['archer', 1, 1, 1], ['ashi_kawauso', 2, 2, 3], ['spear', 2, 1, 2]],
  oto: [['hs_konoe', 3, 2, 3], ['hs_hatamochi', 1, 1, 1], ['hs_souken', 3, 1, 2], ['lanternhound', 2, 2, 3], ['mourner', 1, 1, 2], ['knight', 1, 1, 1], ['archer', 1, 1, 1], ['hound', 2, 2, 3]],
  kuro: [['hs_roban', 1, 1, 1], ['hs_haimaki', 3, 1, 2], ['hs_yakigama', 3, 1, 2], ['ashghoul', 3, 2, 3], ['slagcrab', 2, 2, 2], ['cindergoat', 1, 1, 2], ['hammerer', 1, 1, 1], ['archer', 1, 1, 1]],
  sake: [['hs_kagite', 3, 1, 2], ['hs_kagefumi', 3, 1, 2], ['hs_ishikatsugi', 1, 1, 1], ['crabhelm', 1, 1, 2], ['knight', 1, 1, 1], ['hound', 2, 2, 3], ['netter', 1, 1, 1], ['archer', 1, 1, 1]],
  shimo: [['hs_hyouzuchi', 1, 1, 1], ['hs_tsuraraya', 3, 1, 3], ['hs_yukikaki', 3, 1, 2], ['frostwolf', 3, 2, 3], ['icehusk', 2, 1, 2], ['frostflea', 1, 2, 3], ['archer', 1, 1, 1], ['mourner', 1, 1, 1]] }; MR.shima = [['axe', 3, 1, 2], ['hound', 2, 1, 2], ['spear', 2, 1, 1], ['archer', 1, 1, 1]];
export const YAKU = ['見回り', '囲いの番', '入口の番', '物陰で待つ', '高みから見る']; // 仕事を持たない者の役目（言葉は番のまま＝見回り）
