// 神々の持ち物（docs/77）：着る物の色、武器・盾・具足の一覧、形の読み込み。形は katachi/kami/ が起こし、assets/kami/ に置く
import { tsuriai } from './tsuriai.js';
import { IRO } from '../yoroi.js';
import { GAITOU } from '../gaitou.js';
import { YURAI } from '../yurai.js';
import { M9 } from './kami_m.js';
import { noW } from './no_buki.js';
export const KA = 'assets/kami/';
// 都の色を一段落とす：石は煤けた灰、金は古びて鈍く、布は日に焼けて沈む（明るく艶やかすぎる、という指摘）
const SUSU = { p: [.53, .53, .55], c: [.56, .54, .50], d: [.74, .72, .72], b: [.62, .62, .62], s: [.80, .80, .80] };
const yo = (id, o) => { for (const k in SUSU) if (o[k]) o[k] = o[k].map((x, i) => i < 3 ? x * SUSU[k][i] : x); IRO[id] = { mesh: '../kami/yo/' + (o.mesh ?? id), ...o, mesh9: undefined }; IRO[id].mesh = '../kami/yo/' + (o.mesh ?? id); };
// 色：p 白い石、c 金、d 布、b 羽と毛、s 具足の下の体、g 割れ目と光
const ISHI = [.44, .405, .345, 0], KIN = [.86, .58, .22];
const TETSU = [.105, .095, .090]; // 都の兵の金具：金を使わない。煤けた鉄
yo('tk_monban', { p: ISHI, c: TETSU, d: [.115, .088, .062], b: [.5, .45, .36], s: [.050, .042, .034] });
yo('tk_inori', { p: ISHI, c: TETSU, d: [.33, .30, .25], b: [.5, .45, .36], s: [.17, .15, .125] });
yo('tk_mon', { p: ISHI, c: TETSU, d: [.052, .046, .042], b: [.5, .45, .36], s: [.060, .048, .036], g: [3.4, 2.1, .85] });
yo('tk_yumi', { p: ISHI, c: TETSU, d: [.30, .275, .23], b: [.5, .45, .36], s: [.10, .085, .07] });
yo('tk_mai', { p: ISHI, c: TETSU, d: [.090, .020, .018], b: [.5, .45, .36], s: [.26, .23, .19] });
yo('tk_hane', { p: ISHI, c: TETSU, d: [.10, .085, .065], b: [.50, .47, .41], s: [.12, .10, .08], g: [2.6, 1.6, .6] });
yo('tk_ishi', { p: [.36, .335, .29, 0], c: TETSU, d: [.2, .18, .15], b: [.4, .36, .3], s: [.62, .58, .50] });
yo('tk_kyojin', { p: [.40, .37, .315, 0], c: TETSU, d: [.075, .060, .045], b: [.5, .45, .36], s: [.055, .046, .037], g: [4.2, 2.5, .9] });
yo('tk_shishi', { p: ISHI, c: TETSU, d: [.2, .18, .15], b: [.5, .45, .36], g: [.60, .34, .12] });
yo('tk_shoku', { p: ISHI, c: [.80, .50, .18], d: [.052, .030, .038], b: [.5, .45, .36], s: [.46, .42, .34] });
yo('tk_kami', { p: ISHI, c: KIN, d: [.37, .345, .295], b: [.5, .45, .36], s: [.16, .145, .12], g: [0, 0, 0] });
yo('tk_hito', { p: [.47, .42, .36, 0], c: KIN, d: [.34, .32, .28], b: [.42, .38, .30], s: [.40, .345, .285] });
// 遊び手の具足：三揃いは敵と同じ形（色は少し変える）、三揃いはこのために起こした形
yo('tk_y_mon', { mesh: 'tk_monban', p: ISHI, c: KIN, d: [.050, .058, .085], b: [.5, .45, .36], s: [.050, .046, .044] });
yo('tk_y_mai', { mesh: 'tk_mai', p: ISHI, c: [.84, .50, .20], d: [.115, .022, .020], b: [.5, .45, .36], s: [.060, .044, .036] });
yo('tk_y_shoku', { mesh: 'tk_shoku', p: ISHI, c: [.80, .50, .18], d: [.040, .026, .034], b: [.5, .45, .36], s: [.034, .024, .028] });
yo('tk_y_tsubasa', { p: ISHI, c: KIN, d: [.075, .095, .120], b: [.50, .47, .41], s: [.060, .062, .070] });
yo('tk_menashi', { p: [.235, .245, .275, 0], c: [.3, .3, .3], d: [.40, .385, .345], b: [.3, .27, .25], s: [.12, .12, .13], g: [0, 0, 0] });   // 目の無い獣：冷えた灰の皮と、艶の無い骨。光る所は無い
yo('tk_minori', { p: [.27, .22, .14, 0], c: TETSU, d: [.205, .160, .088], b: [.30, .23, .12], s: [.070, .056, .040], g: [0, 0, 0] });   // 実りを守る者：干した穂の色。光る所は無い
yo('tk_kageoi', { p: [.16, .145, .125, 0], c: TETSU, d: [.060, .054, .049], b: [.22, .19, .15], s: [.052, .046, .042], g: [0, 0, 0] });   // 影を負う者：煤と灰。光る所は無い
yo('tk_y_shishi', { p: [.42, .385, .32, 1], c: KIN, d: [.130, .070, .030], b: [.5, .45, .36], s: [.070, .050, .034], g: [3.6, 2.0, .7] });
yo('tk_y_kara', { p: [.47, .44, .385, 0], c: KIN, d: [.30, .285, .25], b: [.5, .45, .36], s: [.115, .095, .078], g: [3.4, 2.3, 1.1] });
const y9 = (id, y, name, c, fx, text, yurai) => { GAITOU[id] = { yo: y, name, c, fx, text }; YURAI[id] = yurai; };
y9('tk_mon_y', 'tk_y_mon', '大門の甲', [.050, .058, .085], [{ k: 'def', v: .38 }, { k: 'poise', v: 45 }], '被ダメージ|-38%\n強靭度|+45', '門番の甲。頭の上の日除けは、九本の骨のうち一本が短い。');
y9('tk_tsubasa_y', 'tk_y_tsubasa', '羽衣の具足', [.075, .095, .120], [{ k: 'def', v: .30 }, { k: 'glide', v: -.40 }, { k: 'stamregen', v: .20 }], '被ダメージ|-30%\n滑空の消費スタミナ|-40%\nスタミナ回復速度|+20%', '翼の者が、飛べない者のために誂えた。日除けの左だけが、白く焼けている。');
y9('tk_shishi_y', 'tk_y_shishi', '番獣の具足', [.130, .070, .030], [{ k: 'def', v: .36 }, { k: 'break', v: .30 }], '被ダメージ|-36%\n敵の体勢を崩す力|+30%', '橋の番獣の頭を、兜に彫り直した。顎の内側に、金の歯が残る。');
y9('tk_shoku_y', 'tk_y_shoku', '日喰みの黒衣', [.040, .026, .034], [{ k: 'def', v: .29 }, { k: 'chargefull', v: .30 }], '被ダメージ|-29%\n溜め攻撃の威力|+30%', '聖女の衣。冠の欠けた所に、煤を拭いた跡がある。');
y9('tk_mai_y', 'tk_y_mai', '扇頭の舞装束', [.115, .022, .020], [{ k: 'def', v: .27 }, { k: 'rollcost', v: -.30 }, { k: 'lasthit', v: .20 }], '被ダメージ|-27%\n回避の消費スタミナ|-30%\n連撃最後の攻撃力|+20%', '奉納の舞の装束。扇は十一枚で、六枚目だけ継いである。');
y9('tk_kara_y', 'tk_y_kara', '割れた神の殻', [.30, .285, .25], [{ k: 'def', v: .34 }, { k: 'drinkheal', v: .30 }, { k: 'stamregen', v: .20 }], '被ダメージ|-34%\n回復薬の回復量|+30%\nスタミナ回復速度|+20%', '崩れた殻を、左の半身にだけ着る。内側は、人の背丈に合わせて磨いてある。');
/** 武器と盾の一覧。値は、同じ種の今ある物と比べて決めた（docs/77 §5 の表） */
const PU = { bow: [.05, .19, .87, 4.4], greatbow: [.40, .88, 4.3, 35], crossbow: [.12, .30, 1.2, 7], harpoon: [.28, .47, 1.6, 13], greatspear: [1.0, 1.8, 6.2, 34], halberd: [.41, .93, 2.7, 17.8], spear: [.30, .55, 2.4, 8.7], scythe: [-.60, -1.0, -1.8, 13.1], greatsword: [.64, 1.48, 3.2, 24], sword: [.34, .87, 2.1, 11.3], colossal: [1.1, 2.2, 4.9, 36], curved: [.17, .47, 1.5, 6.3], hammer: [.30, .60, 1.6, 28.3], greathammer: [.52, 1.54, 4.3, 43.9], shield: [.82, 1.24, 3.3, 26.2], whip: [.20, .45, 1.3, 9], oar: [1.05, 2.48, 5.7, 20.9] };
export const BUKI9 = {}; const w9 = (id, name, cls, dmg, stam, poise, k, v, text, kiku, skill, yurai, h) => { const p = PU[cls]; BUKI9[id] = { id, name, class: cls, tier: 5, dmg, stam, poise, trait: { k, v }, push: { light: p[0], finish: p[1], charge: p[2], hold: p[3] }, answers: [{ by: '癖', k, text }], skill, region: 'tenkuu', m: M9[id], kiku, at: KA + 'w/', ...h }; YURAI[id] = yurai; };
// 遠くへ届く物
w9('tk_nagayumi', '門楼の長弓', 'bow', 19.5, 15.4, 9.4, 'break', .6, '体勢崩し|+60%', 'hito', 'hitoha', '門楼の射手の弓。立てると、持ち主の胸まである。弓身を支える金の弧は、門の形を写す。');
w9('tk_ishiyumi', '神兵の弩', 'crossbow', 21, 14.6, 11, 'pierce', 1, '貫通攻撃|+30%', 'tetsu', 'mitsuba', '門の内側に掛かっていた弩。弦を張る腕が要らないので、夜の番に渡された。先の輪に足を掛けて引く。');
w9('tk_nageyari', '天落としの投槍', 'harpoon', 37.5, 18.2, 17, 'far', .30, '離れた間合いでの威力|+30%', 'kemono', 'hoshiyomi', '欄干から下へ投げるための槍。穂が捻れていて、落ちるあいだに回る。拾いに行った者は居ない。');
w9('tk_ooyumi', '門破りの大弓', 'greatbow', 40, 37.6, 68, 'shieldbr', 1, '防御崩しの強化', 'kyo', 'fukitobi', '石の腕に、門から外した環を嵌めた大弓。都の内側に向けて使うために作られた。');
// 長い得物
w9('tk_haneyari', '白羽の大槍', 'greatspear', 57, 31.0, 50, 'run', .45, 'ダッシュ攻撃の威力|+45%', 'kara', 'umiwari', '翼の者の羽を一枚、穂にした。羽の筋に沿って、三か所欠けている。');
w9('tk_kagihoko', '門番の鍵鉾', 'halberd', 47, 25.0, 32, 'metal', .35, '重装の敵への威力|+35%', 'tetsu', 'suzunagi', '大門の鍵を兼ねる鉾。合う錠前は、もう溶けて塞がっている。');
w9('tk_nagazao', '灯ともしの長竿', 'spear', 34.5, 17.2, 14, 'ext', .14, '連撃の最後に間合いが延長', 'hai', 'hanabi', '高い燭に火を移すための竿。鉤で蓋を開け、籠の火で灯す。穂は後から付けた。');
w9('tk_mikaduki', '日喰みの三日月', 'scythe', 43.5, 24.6, 20, 'killstack', .09, '撃破ごとに威力上昇|最大 +72%', 'hito', 'uzushio', '聖女の長柄を切り詰めた物。黒い月の、縁だけが研いである。');
// ほか
w9('tk_misute', '見殺しの剣', 'greatsword', 45, 29.2, 46, 'echo', .35, '攻撃に遅れて二撃目が発生', 'kyo', 'hoshiyomi', '石の手が握っていた剣。刃の中ほどに、光の通る隙間がある。血の跡は無い。');
w9('tk_nanashi', '名のない剣', 'sword', 36.5, 17.6, 16.5, 'heart', 1, '連続命中で威力上昇|最大 +36%', 'hito', 'kasanegane', '殻の中に居た者の剣。柄の布だけが、何度も巻き直してある。');
w9('tk_kannuki', '天鎖しの閂', 'colossal', 61, 39.8, 84, 'guardhold', .6, '溜め中、正面からの被ダメージ|-60%', 'doro', 'tenchi', '大門を内から閉ざしていた閂。両の端に、押し返された跡がある。');
w9('tk_rinto', '舞い手の輪刀', 'curved', 31.5, 14.6, 10.6, 'plus', 1, '連撃の段数増加', 'ki', 'kagura', '内側を握り、外の縁で切る。内の金具は、指の形に減っている。');
w9('tk_syoku', '六つ灯の錫', 'hammer', 40, 19.8, 35, 'ember', 10, '攻撃で炎上の蓄積', 'shio', 'togeyoroi', '祈り手の輪から六つを取り、柄の先に立てた。振っても、火は消えない。');
w9('tk_kobushi', '落ちた神の手', 'greathammer', 60, 37.4, 95, 'quake', .5, '叩きつけで地揺れ', 'kyo', 'umiwari', '崩れた石の手を、柱の欠片に括った大槌。指は、中に何かを握ったまま開かない。');
// 盾
w9('tk_tate_mon', '門の小扉', 'shield', 34.5, 19.2, 41, 'guardhold', .7, '溜め中、正面からの被ダメージ|-70%', 'tetsu', 'fukitobi', '大門の脇の、くぐり戸。叩く環が、表に付いたままになっている。');
w9('tk_tate_hi', '欠けた日輪', 'shield', 35, 18.3, 38.5, 'ember', 11, '攻撃で炎上の蓄積', 'shio', 'togeyoroi', '聖女の背にあった日輪。黒い面の、右下だけに金が残る。');
w9('tk_tate_wa', '祈りの光背', 'shield', 32.5, 18.2, 37, 'leech', 5, '与ダメージによる体力回復', 'doro', 'chinomichi', '像の頭の後ろから外した輪。真ん中の石に、髪の跡が彫り残されている。');
w9('tk_tate_shishi', '番獣の面', 'shield', 36, 18.6, 40, 'thorn', .3, '被弾時、敵へダメージ反射|30%', 'kemono', 'fukitobi', '橋の番獣の、割れた片割れの顔。喉の奥は、煤で黒い。');
// 地上の六つの土地に置く物（docs/77 §4b）。yori：寄り道の品にも出る
const chi = (id, name, cls, tier, region, ...r) => w9(id, name, cls, ...r, { tier, region, yori: 1 });
chi('ch_hamami', '浜見の長弓', 'bow', 1, 'shio', 15, 15.2, 8.6, 'far', .25, '離れた間合いでの威力|+25%', 'kemono', 'hitoha', '流木に鯨の骨を継いだ弓。上が長いのは、膝を突いて射るため。浜の見張りが使った。');
chi('ch_souzao', '渡しの双刃竿', 'oar', 2, 'ashi', 27, 20.4, 36, 'wet', .35, '水中での威力|+35%', 'ki', 'kagura', '渡し舟の棹の両端に、葦刈りの刃を縛った。片方の刃だけ、よく減っている。');
chi('ch_rendo', '三つ穴の連弩', 'crossbow', 3, 'oto', 18, 14.8, 6.6, 'multi', 3, '矢を三本同時に発射', 'hito', 'mitsuba', '箱に矢を溜める弩。一度に三本出る。狙うのをやめた者が作った。');
chi('ch_kusari', '炉番の鎖分銅', 'whip', 2, 'kuro', 22, 15.6, 13, 'break', .5, '体勢崩し|+50%', 'tetsu', 'kasanegane', '炉の蓋を離れて引くための鎖。分銅は、割れた金床の角。');
chi('ch_toami', '投網の銛', 'harpoon', 3, 'sake', 32.5, 17.6, 16.5, 'root', .8, '連撃の最後に敵を拘束', 'kara', 'kujirabone', '裂け目の底の魚を獲る銛。柄の網は、投げずに巻いたまま使う。');
chi('ch_nagagama', '雪掘りの長鎌', 'scythe', 4, 'shimo', 41, 24.8, 19, 'spinx', 1, '連撃の最後に回転斬り', 'kemono', 'suzunagi', '雪の下の草を刈る鎌。柄が長いのは、雪が深い年の物。');
chi('ch_monohoshi', '物干しの長竿', 'spear', 1, 'shio', 24.5, 17.4, 11.5, 'follow', 1, '踏み込み距離|+35%', 'hito', 'suzunagi', '物干し竿の先に、包丁を縛った。干したままの布が一枚、外されずに残る。');
chi('ch_entotsu', '煙突掃除の長柄', 'halberd', 3, 'kuro', 41, 25.2, 29, 'ember', 12, '攻撃で炎上の蓄積', 'doro', 'uzushio', '高炉の煙道を掃く針金の箒。芯に、掃き残した火の粉が居る。');
chi('ch_tsurara', '氷柱の投げ槍', 'harpoon', 4, 'shimo', 33, 17.8, 15.5, 'frost', 12, '凍結の蓄積', 'hai', 'hoshiyomi', '軒の氷柱を折り、持つ所だけ藁で巻いた。溶ける前に投げる物が、ここでは溶けない。');
/** 武器の一覧へ足す（arms.js の loadData が呼ぶ）。弩は、種そのものを足す */
export function kamiW(D) { noW(BUKI9); for (const k in BUKI9) D.weapon[k] ??= BUKI9[k]; tsuriai(D); D.class.crossbow ??= { ...D.class.bow, id: 'crossbow', name: '弩', rule: '三発ごとに装填', push: { ...D.class.bow.push, light: .12, finish: .30, charge: 1.2, hold: 7 }, sound: { set: 'whip', pitch: .85 } }; D.class.whip ??= { ...D.class.flail, id: 'whip', name: '鎖', rule: '先端の命中で威力上昇', sound: { set: 'whip', pitch: .9 } }; }
/** 装備の画面の絵の道 */
export const e9 = (t, id) => t === 'w' ? (BUKI9[id] ? BUKI9[id].at.replace(/w\/$/, 'i/') : 'assets/arsenal/i/') + id + '.webp' : (id.startsWith('no_y_') ? 'assets/tenkuu_no/i/' : id.startsWith('tk_') ? KA + 'i/' : 'assets/yoroi/i/') + id + '.webp';
