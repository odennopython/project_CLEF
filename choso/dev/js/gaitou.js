// 外套（防具）：一枚だけ羽織る。色は、背の布・頭巾・翼に出る。値は arms.js の効きの言葉
import * as THREE from 'three';
export const MOTO = [.080, .036, .030]; // 元の布の色
export const GAITOU = {
  hyouchaku_g: { name: '漂着の外套', c: MOTO, fx: [], text: '特性なし', r: 'shima' },
  hai_g: { name: '灰被りの外套', c: [.066, .063, .060], fx: [{ k: 'def', v: .10 }], text: '被ダメージ|-10%', r: 'shio' },
  mino_g: { name: '葦編みの蓑', c: [.098, .076, .034], fx: [{ k: 'def', v: .05 }, { k: 'stamregen', v: .18 }], text: 'スタミナ回復速度|+18%\n被ダメージ|-5%', r: 'ashi' },
  kon_g: { name: '近衛の紺衣', c: [.020, .030, .072], fx: [{ k: 'def', v: .14 }], text: '被ダメージ|-14%', r: 'oto' },
  mo_g: { name: '弔いの黒衣', c: [.013, .012, .014], fx: [{ k: 'def', v: .04 }, { k: 'foenotice', v: -.35 }], text: '敵の気づく距離|-35%\n被ダメージ|-4%', r: 'ashi' },
  ro_g: { name: '炉守りの革衣', c: [.120, .046, .014], fx: [{ k: 'def', v: .08 }, { k: 'poise', v: 24 }], text: '踏ん張り|+24\n被ダメージ|-8%', r: 'kuro' },
  shio_g: { name: '塩織りの白衣', c: [.230, .220, .200], fx: [{ k: 'def', v: .04 }, { k: 'drinkheal', v: .25 }], text: '回復薬の回復量|+25%\n被ダメージ|-4%', r: 'shio' },
  shimo_g: { name: '霜狼の毛皮', c: [.120, .148, .176], fx: [{ k: 'def', v: .12 }], text: '被ダメージ|-12%', r: 'shimo' },
  hi_g: { name: '提督の赤衣', c: [.092, .016, .015], fx: [{ k: 'def', v: .04 }, { k: 'atk', v: .10 }], text: '攻撃力|+10%\n被ダメージ|-4%', r: 'shimo' },
  kamome_g: { name: '鴎羽の外套', c: [.170, .170, .178], fx: [{ k: 'glide', v: -.35 }, { k: 'rollcost', v: -.12 }], text: '滑空の消費スタミナ|-35%\n回避の消費スタミナ|-12%', r: 'sake' },
  mo2_g: { name: '藻纏いの衣', c: [.022, .066, .044], fx: [{ k: 'def', v: .06 }, { k: 'climb', v: -.25 }], text: '壁登りの消費スタミナ|-25%\n被ダメージ|-6%', r: 'sake' },
  ki_g: { name: 'くちなしの法衣', c: [.160, .102, .022], fx: [{ k: 'def', v: .04 }, { k: 'gain', v: .2 }], text: '獲得する名残|+20%\n被ダメージ|-4%', r: 'oto' },
  yoru_g: { name: '夜光の外套', c: [.044, .024, .082], fx: [{ k: 'def', v: .04 }, { k: 'rollcost', v: -.28 }], text: '回避の消費スタミナ|-28%\n被ダメージ|-4%', r: 'sake' },
  ryuu_g: { name: '逆さ鱗の外套', c: [.026, .034, .026], fx: [{ k: 'def', v: .20 }], text: '被ダメージ|-20%', r: 'kuro' },
  // ---- 防具（docs/67）：一揃いで一つ。yo：体に付く形。後の土地と強い相手ほど、守りが厚い ----
  sabi_y: { yo: 'sabi', name: '錆びた具足', c: [.075, .040, .030], fx: [{ k: 'def', v: .12 }], text: '被ダメージ|-12%' },
  moraiki_y: { yo: 'moraiki', name: '葦葺きの具足', c: [.085, .062, .034], fx: [{ k: 'def', v: .18 }, { k: 'stamregen', v: .20 }], text: '被ダメージ|-18%\nスタミナ回復速度|+20%' },
  kujira_y: { yo: 'kujira', name: '鯨骨の具足', c: [.070, .058, .048], fx: [{ k: 'def', v: .20 }, { k: 'poise', v: 30 }], text: '被ダメージ|-20%\n踏ん張り|+30' },
  kamome_y: { yo: 'kamome', name: '鴎羽の具足', c: [.150, .152, .165], fx: [{ k: 'def', v: .18 }, { k: 'rollcost', v: -.35 }], text: '被ダメージ|-18%\n回避の消費スタミナ|-35%' },
  rofu_y: { yo: 'rofu', name: '炉守りの具足', c: [.085, .030, .012], fx: [{ k: 'def', v: .25 }, { k: 'atk', v: .08 }], text: '被ダメージ|-25%\n攻撃力|+8%' },
  // ---- 追加の八揃い（docs/72）
  ami_y: { yo: 'ami', name: '網元の重ね網', c: [.030, .046, .062], fx: [{ k: 'def', v: .16 }, { k: 'climb', v: -.30 }], text: '被ダメージ|-16%\n壁登りの消費スタミナ|-30%' },
  hasu_y: { yo: 'hasu', name: '蓮守の葉笠', c: [.050, .092, .036], fx: [{ k: 'def', v: .17 }, { k: 'drinkheal', v: .30 }], text: '被ダメージ|-17%\n回復薬の回復量|+30%' },
  tsurigane_y: { yo: 'tsurigane', name: '撞き手の具足', c: [.052, .034, .050], fx: [{ k: 'def', v: .25 }, { k: 'poise', v: 35 }], text: '被ダメージ|-25%\n踏ん張り|+35' },
  rousoku_y: { yo: 'rousoku', name: 'ろうそく持ちの法衣', c: [.090, .016, .018], fx: [{ k: 'def', v: .20 }, { k: 'gain', v: .30 }], text: '被ダメージ|-20%\n獲得する名残|+30%' },
  torikago_y: { yo: 'torikago', name: '籠番の具足', c: [.075, .070, .058], fx: [{ k: 'def', v: .24 }, { k: 'stamregen', v: .25 }], text: '被ダメージ|-24%\nスタミナ回復速度|+25%' },
  haguruma9_y: { yo: 'haguruma9', name: '時計守の具足', c: [.052, .030, .022], fx: [{ k: 'def', v: .26 }, { k: 'chargefull', v: .20 }], text: '被ダメージ|-26%\n溜め攻撃の威力|+20%' },
  kabutogani_y: { yo: 'kabutogani', name: 'かぶとがにの甲羅', c: [.045, .036, .026], fx: [{ k: 'def', v: .31 }, { k: 'poise', v: 30 }], text: '被ダメージ|-31%\n踏ん張り|+30' },
  warabocchi_y: { yo: 'warabocchi', name: '雪囲いの藁装束', c: [.075, .050, .040], fx: [{ k: 'def', v: .23 }, { k: 'foenotice', v: -.30 }], text: '被ダメージ|-23%\n敵の気づく距離|-30%' },
  konoe_y: { yo: 'konoe', name: '白銀の具足', c: [.020, .030, .072], fx: [{ k: 'def', v: .28 }, { k: 'gain', v: .15 }], text: '被ダメージ|-28%\n獲得する名残|+15%' },
  shimogitsune_y: { yo: 'shimogitsune', name: '霜狼の具足', c: [.110, .125, .150], fx: [{ k: 'def', v: .26 }, { k: 'drinkheal', v: .35 }], text: '被ダメージ|-26%\n回復薬の回復量|+35%' },
  nanazao_y: { yo: 'nanazao', name: '船板の具足', c: [.105, .086, .060], fx: [{ k: 'def', v: .30 }, { k: 'poise', v: 40 }], text: '被ダメージ|-30%\n踏ん張り|+40' },
  todai_y: { yo: 'todai', name: '灯台守の具足', c: [.044, .050, .040], fx: [{ k: 'def', v: .29 }, { k: 'stamregen', v: .25 }], text: '被ダメージ|-29%\nスタミナ回復速度|+25%' },
  noubi_y: { yo: 'noubi', name: '野火の具足', c: [.050, .020, .016], fx: [{ k: 'def', v: .33 }, { k: 'atk', v: .12 }], text: '被ダメージ|-33%\n攻撃力|+12%' },
  taruhi_y: { yo: 'taruhi', name: 'つららの具足', c: [.300, .340, .380], fx: [{ k: 'def', v: .30 }, { k: 'chargefull', v: .25 }], text: '被ダメージ|-30%\n溜め攻撃の威力|+25%' },
  enrai_y: { yo: 'enrai', name: '遠雷の具足', c: [.022, .026, .050], fx: [{ k: 'def', v: .27 }, { k: 'rollcost', v: -.30 }, { k: 'afterroll', v: .20 }], text: '被ダメージ|-27%\n回避の消費スタミナ|-30%\n回避直後の攻撃力|+20%' },
  hikishio_y: { yo: 'hikishio', name: '引潮の具足', c: [.022, .038, .036], fx: [{ k: 'def', v: .28 }, { k: 'foenotice', v: -.45 }, { k: 'farstart', v: .40 }], text: '被ダメージ|-28%\n敵の気づく距離|-45%\n気づかれる前の攻撃力|+40%' },
  mumei_y: { yo: 'mumei', name: '名乗らずの黒具足', c: [.012, .012, .014], fx: [{ k: 'def', v: .34 }, { k: 'break', v: .30 }], text: '被ダメージ|-34%\n敵の体勢を崩す力|+30%' },
  ryuurin_y: { yo: 'ryuurin', name: '逆さ鱗の具足', c: [.026, .038, .030], fx: [{ k: 'def', v: .40 }, { k: 'poise', v: 40 }], text: '被ダメージ|-40%\n踏ん張り|+40' },
  kaerazu_y: { yo: 'kaerazu', name: 'かえらぬ卵の殻', c: [.300, .310, .320], fx: [{ k: 'def', v: .45 }, { k: 'stamregen', v: .20 }], text: '被ダメージ|-45%\nスタミナ回復速度|+20%' },
};
export const uGai = { value: new THREE.Vector3(1, 1, 1) }; // 色の比（元の布を1とする）。翼（glide.js）が読む
export const uKosi = { value: new THREE.Vector3(1, 1, 1) }; // 主人公の体の布（腰布）の色の比。帆布の灰へ寄せる（char.js の体が読む）
export const MOTOYO = 'honuno', HAI = [.104, .094, .080]; // 具足を着ない時の姿：兜の後ろを見せ、帆布を片肩に縛る

// 防具の材（docs/94 §4）：足音と擦れる音の量 [板, 鎖, 革, 布] と、体の重さ 0〜1（沈み・遅れの見た目だけ。操作の応えは変えない）
const ZAIRYO = { ita: [[1.15, .25, .55, .35], 1], kusari: [[.20, 1.2, .55, .45], .7], kawa: [[.08, .05, 1.35, .6], .35], nuno: [[0, 0, .35, 1.35], .05] };
const NANI = { sabi: 'ita', kujira: 'ita', rofu: 'ita', tsurigane: 'ita', haguruma9: 'ita', kabutogani: 'ita', konoe: 'ita', nanazao: 'ita', todai: 'ita', noubi: 'ita', taruhi: 'ita', enrai: 'ita', hikishio: 'ita', mumei: 'ita', kaerazu: 'ita', ryuurin: 'kusari', ami: 'kusari', torikago: 'kusari', shimogitsune: 'kawa', kamome: 'kawa', moraiki: 'nuno', hasu: 'nuno', rousoku: 'nuno', warabocchi: 'nuno' };
/** 着ている物の [音の量, 重さ]。外套だけの時は、もとの体（鎖を薄く着た旅の姿）のまま */
export const zairyo = yo => ZAIRYO[NANI[yo]] ?? [null, .2];
