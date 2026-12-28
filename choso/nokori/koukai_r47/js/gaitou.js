// 外套（防具）：一枚だけ羽織る。色は、背の布・頭巾・翼に出る。値は arms.js の効きの言葉
import * as THREE from 'three';
export const MOTO = [.080, .036, .030]; // 元の布の色
export const GAITOU = {
  hyouchaku_g: { name: '漂着の外套', c: MOTO, fx: [], text: '特性なし', r: 'shima' },
  hai_g: { name: '灰被りの外套', c: [.066, .063, .060], fx: [{ k: 'def', v: .10 }], text: '被ダメージ|-10%', r: 'shio' },
  mino_g: { name: '葦編みの蓑', c: [.098, .076, .034], fx: [{ k: 'def', v: .05 }, { k: 'stamregen', v: .18 }], text: 'スタミナ回復速度|+18%\n被ダメージ|-5%', r: 'ashi' },
  kon_g: { name: '近衛の紺衣', c: [.020, .030, .072], fx: [{ k: 'def', v: .14 }, { k: 'speed', v: -.03 }], text: '被ダメージ|-14%\n！移動速度|-3%', r: 'oto' },
  mo_g: { name: '弔いの黒衣', c: [.013, .012, .014], fx: [{ k: 'def', v: .04 }, { k: 'foenotice', v: -.35 }], text: '敵の気づく距離|-35%\n被ダメージ|-4%', r: 'ashi' },
  ro_g: { name: '炉守りの革衣', c: [.120, .046, .014], fx: [{ k: 'def', v: .08 }, { k: 'poise', v: 24 }], text: '強靭度|+24\n被ダメージ|-8%', r: 'kuro' },
  shio_g: { name: '塩織りの白衣', c: [.230, .220, .200], fx: [{ k: 'def', v: .04 }, { k: 'drinkheal', v: .25 }], text: '回復薬の回復量|+25%\n被ダメージ|-4%', r: 'shio' },
  shimo_g: { name: '霜狼の毛皮', c: [.120, .148, .176], fx: [{ k: 'def', v: .12 }], text: '被ダメージ|-12%', r: 'shimo' },
  hi_g: { name: '提督の緋衣', c: [.092, .016, .015], fx: [{ k: 'def', v: .04 }, { k: 'atk', v: .10 }], text: '攻撃力|+10%\n被ダメージ|-4%', r: 'shimo' },
  kamome_g: { name: '鴎羽の外套', c: [.170, .170, .178], fx: [{ k: 'glide', v: -.35 }, { k: 'rollcost', v: -.12 }], text: '滑空の消費スタミナ|-35%\n回避の消費スタミナ|-12%', r: 'sake' },
  mo2_g: { name: '藻纏いの衣', c: [.022, .066, .044], fx: [{ k: 'def', v: .06 }, { k: 'climb', v: -.25 }], text: '壁登りの消費スタミナ|-25%\n被ダメージ|-6%', r: 'sake' },
  ki_g: { name: '司祭の黄衣', c: [.160, .102, .022], fx: [{ k: 'def', v: .04 }, { k: 'gain', v: .2 }], text: '獲得する名残|+20%\n被ダメージ|-4%', r: 'oto' },
  yoru_g: { name: '夜光の外套', c: [.044, .024, .082], fx: [{ k: 'def', v: .04 }, { k: 'rollcost', v: -.28 }], text: '回避の消費スタミナ|-28%\n被ダメージ|-4%', r: 'sake' },
  ryuu_g: { name: '竜鱗の外套', c: [.026, .034, .026], fx: [{ k: 'def', v: .20 }, { k: 'speed', v: -.05 }], text: '被ダメージ|-20%\n！移動速度|-5%', r: 'kuro' },
};
export const uGai = { value: new THREE.Vector3(1, 1, 1) }; // 色の比（元の布を1とする）。頭巾（char.js の体）と翼（glide.js）が読む
