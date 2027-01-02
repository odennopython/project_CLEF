// 塩の主の場：船の肋・灯台の歯車に替えた窓壁（shio.js の yuka9）。元の置物の絵だけを消す（当たりは残る）
const L = [[780.1, 2095.6], [787, 2128.8], [806.5, 2117]];
// 葦の主の場：告解の格子に替えた窓壁（ashi_ookii.js の ba）
const A = [[-2077.27, 796.75], [-2079.57, 803.3], [-2071.38, 795.62], [-2075.42, 824.91], [-2071.92, 829.84], [-2060.14, 827.57], [-2066.03, 828.7], [-2055.66, 792.59], [-2049.77, 791.46], [-2045.5, 797.77], [-2044.37, 803.66], [-2044.43, 824.55], [-2040.97, 821.34], [-2031.87, 814.99], [-2030.3, 823.73]];
// 葦の主の場に残っていた都の石：葦の束・黒い杭・丸太の段に替えた物（ashi.mjs の ishi9）
A.push([-2065.41, 798.61], [-2072.9, 815.89], [-2055.21, 822.99], [-2047.72, 805.71], [-2071.02, 802.79], [-2073.76, 809.11], [-2062.19, 823.91], [-2049.6, 818.81], [-2051.95, 800.29], [-2058.43, 797.69], [-2046.85, 812.49], [-2068.67, 821.31], [-2066.5, 799.77], [-2048.6, 818.73], [-2063.44, 794.5]);
// 溺れ都の主の場：大聖堂（obore_ookii.js）と重なる民家二軒・迫持二つ・壁一枚
/** 1：大聖堂を出し、重なる家と像を消す。0 にすると前の姿に戻る（検査は globalThis.OBORE9 = 0）。九巡目で合格の線を通った（docs/107） */
export const OBORE = globalThis.OBORE9 ?? 1;
// 後の七つは騎士の石像（潮の目盛りの柱に替えた。obore.mjs の SHIO5）。庭の入口の一対も柱に替え、足もとの靴と杖だけを残す（人が居た事は、そちらの方が伝わる）
const B = [[-74, 176], [-45, 176], [-66, 182], [-50, 182], [-62, 180], [-76, 185], [-40, 185], [-76, 203.5], [-39, 201.8], [-40, 210.4], [-59.3, 204.9], [-56.7, 204.9]];
/** 絵は消すが、当たりは残す所：葦の主の場。替えた柱・杭・丸太・格子の壁は、元の当たりの箱の中に在る。12/31 から当たりまで消えていて、柱を体も目も抜け、画が真っ黒になった（十三人目の初見、docs/112）。東の口の格子二枚（人が通り抜けられる目の大きさで、道の上に在る）は残さない */
export const nokosu = (x, z) => x < -2035 && x > -2082 && z > 789 && z < 832 && A.some(q => Math.abs(q[0] - x) < .3 && Math.abs(q[1] - z) < .3);
export const kieS = (x, z) => OBORE && x < -37 && x > -78 && z > 172 && z < 212 && B.some(q => Math.abs(q[0] - x) < .9 && Math.abs(q[1] - z) < .9) || x < -2030 && x > -2082 && z > 789 && z < 832 && A.some(q => Math.abs(q[0] - x) < .3 && Math.abs(q[1] - z) < .3) || x > 775 && x < 811 && z > 2090 && z < 2133 && L.some(q => Math.abs(q[0] - x) < .3 && Math.abs(q[1] - z) < .3);
/** 雪の土地の大きな綱と巻き上げ機（docs/111）。2027-01-01 から出す。比べる時は globalThis.KUSARI9 = 0 で消える */
export const KUSARI = globalThis.KUSARI9 ?? 1;
/** 雪の土地の、陸に載った船と残骸：絵も当たりも出さない。初見の四人が、津波で陸に運ばれた船の写真を思い出した。肋だけの残骸へ替えても、同じだった（docs/111） */
const FUNE = /^(ship_broken|wreck|hull_side)$/, FUNE_Y = [[-660, -1704], [-104, -1670], [48, -1624], [602, -1563], [1399, -1319], [1407, -1301], [584, -1303], [632, -1326], [920, -1481], [-527, -1503], [1192, -1989], [808, -1656]];
/** 塩の七隻墓の桟橋：陸の船と並ぶと、津波の後の港に見えた。ここは人が弔った墓なので、港の物は置かない */
const HASHI = [[1124, 1629], [1097, 1638], [1107, 1638], [1117, 1638], [1132, 1640], [1140.2, 1640], [1148.4, 1640]];
/** 喉の天秤（nodo_ookii.js、docs/113）。1：出す。0 にすると前の姿に戻る（検査は globalThis.NODO9 = 0） */
export const NODO = globalThis.NODO9 ?? 1;
/** 鐘待ちの浜の巨大な鐘の型と、灰の土地の作り替え（hai_ookii.js、docs/114）。1：出す。前の姿は globalThis.HAI9 = 0 */
export const HAI = globalThis.HAI9 ?? 1;
/** 葬った跡の潮だまり（docs/120）。r138 から 1 */
export const MIZU = globalThis.MIZU9 ?? 1;
/** 巨像の石を登る水と、足もとの水たまり（docs/121 §13）。作りかけ：何も知らない目が、まだ水と言い切らない */
export const ZOUMI9 = globalThis.ZOUMI9 ?? 0;
/** 都の下の街（tenkuu/shita_machi.js、docs/118）。r139 で開く。切るのは globalThis.SHITA9 = 0 */
export const MACHI9 = globalThis.SHITA9 ?? 1;
/** 天秤の塔に重なる珊瑚と岩：通り道の西口を塞ぐ一本と、壁の中に埋まる三つ。絵も当たりも出さない */
const TOU = [[122.09, -748.14], [128.22, -769.48], [135.38, -720.67], [135.72, -779.84]];
const IKARI = [[1131.0, 1654.0], [1110.0, 1671.0]]; /* 白い地面に立つ大きな錨：干上がった海に残された船の跡に見えた */
/** 始まりの船のまわりに打ち上がって見えた丸太と籠 */
const HAMA_K = { log_a: [[-1174.5, 2173.5], [-1165, 2185.5]], basket: [[-1176.4, 2196.4]], mura_ita_0: [[-1140.8, 2192.9]] /* 道の頭上に渡した飾りの板。上から見ると、船のそばに散った瓦礫に見えた */ };
/** 主の場のまわりの、海の物（船・錨・小舟・網・桟橋）。錨から、二人が自分から「干上がったアラル海」を言った（docs/111） */
const YAMA = /^(frozen_ship|giant_anchor|boat|boat_ribs|hull_side|pier_broken|oar_broken|net_rack|net_heap|whale_rib|chain_line)$/;
export const funeY = (k, x, z) => KUSARI && YAMA.test(k) && Math.hypot(x - 220, z + 1860) < 130 ? true : NODO && x > 120 && x < 137 && z > -782 && z < -718 && /^(coral|greyrock)/.test(k) && TOU.some(q => Math.abs(q[0] - x) < .4 && Math.abs(q[1] - z) < .4) ? true : z > 2170 && z < 2200 && HAMA_K[k]?.some(q => Math.abs(q[0] - x) < 1 && Math.abs(q[1] - z) < 1) ? true : k === 'giant_anchor' ? IKARI.some(q => Math.abs(q[0] - x) < 1 && Math.abs(q[1] - z) < 1) : k === 'jetty' ? z > 1600 && z < 1660 && HASHI.some(q => Math.abs(q[0] - x) < 1 && Math.abs(q[1] - z) < 1) : z < -1250 && FUNE.test(k) && FUNE_Y.some(q => Math.abs(q[0] - x) < 2 && Math.abs(q[1] - z) < 2);
/** 巨像に重なって置かれ、「壊れて見える」と言われた部品を消す（当たりごと。像の中か足もと。docs/121 §18）。[像の x, z, 消す広さ, 種類]。黒：鋳型の置き場（ume_kuro_224）、葦：綱巻きの広場（ume_ashi_75）、塩：正面の白い柱 */
const ZOU_J = [[1220, 540, 19.8, /^(crucible|handcart_tipped|basalt|rope_tangle|wedge|coffin_open|trough|kizuchi|shovel|jar_broken|rubble_small|slag|saltman_c|whale_rib|branch_3|kutsu_2)$/], [-1100, 180, 18.5, /^(rope_\w+|stone_carry|fumidai|crane_frame|capstan|spear)$/], [-1060, 1220, 27, /^salt_pillar$/]];
export const zouJ = (k, x, z) => x < 1240 && ZOU_J.some(q => Math.abs(q[0] - x) < 28 && Math.abs(q[1] - z) < 28 && Math.hypot(q[0] - x, q[1] - z) < q[2] && q[3].test(k));
/** 上の部品に付いていた火・煙・仕掛けも外す。敵と名残は残す */
export const zouSite = L => { for (const s of L) if (s.id === 'ume_kuro_224' || s.id === 'ume_ashi_75') { s.mech = []; s.life = []; } };
/** 鐘と拾い物から、水の粒が上へ離れる（docs/125 §8）。作りかけの間は 0。手元は HM=1 bash kumu.sh */
export const HANARE = globalThis.HANARE9 ?? 0;
