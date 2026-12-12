// kumi.js：雑魚の型（docs/139）。勢力の下っ端の型を、部品の組み合わせで作る（作りの最初の版：6 型）。
//   部品（被り物・袖・下衣・面）は模型の座標（rr の局所、静止姿勢＝T 字）で箱・回転体・輪の積みから作り、骨に付けて 1 つの形に束ねる（本体 1 回＋線 1 回）。
//   合羽（wear.js の Poncho）は型ごとの組（KUMI の k_*）の裾の形で着る。体の比率は見た目の build（rr の拡大）。
//   旧の見た目へは ?looks=0。今の見た目の名（benigara・nekoS など）は、役が合う時だけ型へ写す（REMAP）。色の個性（LOOKS の染め）は残す。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { outlineOf } from './shade.js';

const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
export const LOOKS_ON = !(QS && QS.get('looks') === '0');
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ───────── 型の表（docs/139 §5。作りの最初の版は下っ端 6 型）─────────
// role：この型が乗る役（得物と動きは役のまま。EB の得物の作り替えが来たら差し替える）。kumi：wear.js の組。build：rr の拡大 [肩幅, 背, 厚み]。parts：部品の名と値
export const TYPES = {
  // ── 定速会（形：四角＋縦の一本。朱・藍・生成り）──
  wakashu: { face: 1, name: '若衆', fac: '定速会', rank: '下', role: 'teisoku', kumi: 'k_wakashu', build: [1.0, 1.07, 1.0],
    parts: [['dou', { col: 0x2b3352, bust: 1 }], ['obiFat', { col: 0xe9e2d3, h: 0.075 }], ['maekake', { col: 0x2b3352, edge: 0xe9e2d3, len: 0.42, w: 0.17 }], ['hachimaki', { col: 0xece6d6, tails: 1 }], ['sodeBox', { col: 0xa5352b, w0: 0.06, w1: 0.1, len: 1.12, cuff: 0xe9e2d3 }]] },
  taiko: { face: 1, name: '太鼓打ち', fac: '定速会', rank: '下', role: 'teisoku', kumi: 'k_taiko', build: [1.13, 0.96, 1.15],
    parts: [['dou', { col: 0xe6dfd0, bust: 1 }], ['obiFat', { col: 0xa5352b, h: 0.06 }], ['hachimaki', { col: 0xa5352b, tails: 1 }], ['taikoBack', { wood: 0x6a4a30, skin: 0xe6dfd0, rope: 0xa5352b, r: 0.2 }]] },
  jitte: { face: 1, name: '十手持ち', fac: '定速会', rank: '下', role: 'teisoku', kumi: 'k_jitte', build: [0.95, 0.92, 0.95],
    parts: [['dou', { col: 0x2b3352, bust: 1 }], ['jingasa', { col: 0x2f2a33, dark: 0x1f1b22, rim: 0xc9a24a, R: 0.24, h: 0.075 }], ['sodeTube', { col: 0x2b3352, r0: 0.05, r1: 0.045, len: 1.85 }], ['tattsuke', { col: 0x2f3550, wrap: 0xe6dfd0 }]] },
  odachi: { face: 1, name: '大太刀', fac: '定速会', rank: '手', role: 'odachi', kumi: 'k_odachi', build: [1.14, 1.09, 1.06],
    parts: [['dou', { col: 0xe6dfd0, bust: 1 }], ['obiFat', { col: 0xa5352b, h: 0.07 }], ['hachimaki', { col: 0xa5352b, tails: 1 }], ['hakama', { col: 0x2b3352, himo: 0xa5352b }], ['tasuki', { col: 0xa5352b }]] },
  iai: { name: '居合', fac: '定速会', rank: '手', role: 'iai', kumi: 'k_iai', build: [1.0, 1.03, 1.0],
    parts: [['dou', { col: 0x2b3352, bust: 1 }], ['sando', { col: 0x3b3540, dark: 0x262229, R: 0.2 }], ['hakama', { col: 0x2b3352, himo: 0xe9e2d3 }], ['sodeBox', { col: 0x8a2d26, w0: 0.064, w1: 0.12, len: 1.7, cuff: 0x2b3352, open: 1 }]] },
  yumi: { face: 1, name: '弓', fac: '定速会', rank: '手', role: 'yumi', kumi: 'k_yumi', build: [0.96, 1.05, 0.95],
    parts: [['dou', { col: 0x2b3352, bust: 1 }], ['hachimaki', { col: 0xe9e2d3, tails: 2 }], ['quiver', { col: 0x2c2a3a, feather: 0xece6d6, band: 0xa5352b }], ['tattsuke', { col: 0x2f3550, wrap: 0xa5352b }], ['sodeBox', { col: 0xa5352b, w0: 0.056, w1: 0.08, len: 1.05, cuff: 0xe9e2d3 }]] },
  banto: { face: 1, name: '番頭', fac: '定速会', rank: '頭', role: 'teisoku', kumi: 'k_banto', build: [1.15, 1.1, 1.1], hair: [[0.5, 0.5, 0.52], [1.4, 1.4, 1.45]],
    parts: [['dou', { col: 0xe6dfd0, bust: 1 }], ['obiFat', { col: 0x2b3352, h: 0.08 }], ['bun', { col: 0xd8d4dc }], ['sodeBox', { col: 0x8a2d26, w0: 0.07, w1: 0.12, len: 1.2, cuff: 0xe9e2d3 }]] },
  // ── 猫足 ──
  koneko: { name: '子猫', fac: '猫足', rank: '下', role: 'neko', kumi: 'k_koneko', build: [0.94, 0.92, 0.94],
    parts: [['hoodPeak', { col: 0x1f8f86, h: 0.17, r: 0.075 }]] },
  yane: { name: '屋根走り', fac: '猫足', rank: '下', role: ['kunai', 'kodachi', 'neko', 'teisoku'], kumi: 'k_yane', build: [0.9, 1.07, 0.9],
    parts: [['hoodPeak', { col: 0x1f8f86, h: 0.27, r: 0.07 }], ['faceCloth', { col: 0x1f4e55 }], ['sodeTube', { col: 0x24343c, r0: 0.045, r1: 0.04, len: 1.85 }]] },
  ogi: { name: '扇', fac: '猫足', rank: '手', role: ['tessen', 'neko'], kumi: 'k_ogi', build: [1.0, 0.97, 1.0],
    parts: [['hoodPeak', { col: 0x1f8f86, h: 0.12, r: 0.07 }], ['kataginu', { col: 0x1f8f86, edge: 0xc9a24a, w: 0.2 }], ['tattsuke', { col: 0x1f4e55, wrap: 0xc9a24a }], ['suzu', { col: 0xc9a24a }]] },   // 扇：膝下までの長い合羽と、肩から水平に張った硬い肩衣（統括の差し戻し：子猫と輪郭で分ける）
  kasa: { name: '番傘', fac: '猫足', rank: '手', role: ['kodachi', 'neko', 'teisoku'], kumi: 'k_kasa', build: [1.0, 1.02, 1.0],
    parts: [['bangasa', { col: 0x1f5f5a, ring: 0xece6da, R: 0.52 }], ['faceCloth', { col: 0x1f4e55 }], ['tattsuke', { col: 0x1f4e55, wrap: 0xc9a24a }]] },
  kusari: { name: '鎖鎌', fac: '猫足', rank: '手', role: ['kusari', 'neko'], kumi: 'k_kusari', build: [0.97, 1.0, 0.95],
    parts: [['chainRing', { col: 0x5d6678, wt: 0x3b3a45, r: 0.3 }], ['tattsuke', { col: 0x1f4e55, wrap: 0x1f8f86 }], ['sodeTube', { col: 0x1f8f86, r0: 0.05, r1: 0.044, len: 1.85 }]] },
  deshi: { face: 1, name: '招きの弟子', fac: '猫足', rank: '頭', role: 'neko', kumi: 'k_deshi', build: [1.0, 1.04, 1.0],
    parts: [['maskUp', { col: 0xf4f1ea, ear: 0xd2544a }], ['hakama', { col: 0x1f4e55, himo: 0xd8d2c4, seg: 14 }], ['sodeBox', { col: 0xd8d2c4, w0: 0.064, w1: 0.14, len: 1.75, cuff: 0x1f8f86, open: 1 }]] },
  // ── 渡り衆 ──
  saosashi: { face: 1, name: '棹差し', fac: '渡り衆', rank: '下', role: 'teisoku', kumi: 'k_saosashi', build: [1.02, 1.06, 1.0],
    parts: [['dou', { col: 0xe6dfd0, obi: 0x3e3a3a, bust: 1 }], ['suge', { col: 0xe4d4a8, dark: 0xb8a272, R: 0.33, h: 0.13 }], ['sodeBox', { col: 0x6e6258, w0: 0.058, w1: 0.09, len: 1.05, cuff: 0xd9772e }]] },
  renjaku: { name: '連雀', fac: '渡り衆', rank: '下', role: ['kodachi', 'teisoku'], kumi: 'k_renjaku', build: [0.86, 0.86, 0.86],
    parts: [['faceCloth', { col: 0xece6da, hi: 0.035 }], ['hoodRim', { col: 0xece2c8 }], ['sodeTube', { col: 0x8a5a3a, r0: 0.048, r1: 0.044, len: 1.8 }]] },
  tsubame: { face: 1, name: '燕', fac: '渡り衆', rank: '手', role: ['kunai', 'kodachi', 'neko'], kumi: 'k_tsubame', build: [0.95, 1.08, 0.94],
    parts: [['dou', { col: 0x1c2550, bust: 1 }], ['sodeTube', { col: 0x2c3f8a, r0: 0.046, r1: 0.042, len: 1.88 }], ['hachimaki', { col: 0xf29a52, tails: 2 }]] },
  mino: { name: '蓑', fac: '渡り衆', rank: '手', role: ['yari', 'teisoku'], kumi: 'k_mino', build: [1.04, 1.02, 1.04],
    parts: [['mino', { col: 0xb8a670, dark: 0x8a7a52 }], ['suge', { col: 0xe4d4a8, dark: 0xb8a272, R: 0.3, h: 0.12, seg: 24 }], ['faceCloth', { col: 0xece6da }]] },
  kai: { name: '櫂', fac: '渡り衆', rank: '手', role: ['naginata', 'teisoku'], kumi: 'k_kai', build: [1.12, 1.08, 1.08],
    parts: [['dou', { col: 0xe6dfd0, bust: 1 }], ['tenugui', { col: 0xece6da, dark: 0xc9c2b2 }], ['tattsuke', { col: 0x3e3a3a, wrap: 0xd9772e }]] },
  sendatsu: { face: 1, name: '先達', fac: '渡り衆', rank: '頭', role: ['yari', 'teisoku'], kumi: 'k_sendatsu', build: [1.04, 1.08, 1.02],
    parts: [['dou', { col: 0xece6da, bust: 1 }], ['tsubahiro', { col: 0xb4a890, band: 0xd9772e, R: 0.27 }], ['sodeTube', { col: 0x6e6258, r0: 0.05, r1: 0.046, len: 1.9 }]] },
  // ── 鳶（S4 の型は部品 2.0k 以内）──
  temoto: { face: 1, name: '手元', fac: '鳶', rank: '下', role: 'teisoku', kumi: 'k_temoto', build: [1.12, 1.0, 1.1],
    parts: [['dou', { col: 0x2f2c3f, obi: 0xe8e4ea, bust: 1 }], ['helmet', { col: 0xdfe2e8, band: 0x5b4a9a }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }], ['sodeTube', { col: 0x4a4060, r0: 0.05, r1: 0.06, len: 1.9, k: 8 }]] },
  kakeya: { face: 1, name: '掛矢', fac: '鳶', rank: '下', role: ['odachi', 'teisoku'], kumi: 'k_kakeya', build: [1.2, 1.0, 1.2],
    parts: [['dou', { col: 0xe8e4ea, bust: 1 }], ['obiFat', { col: 0x5b4a9a, h: 0.07 }], ['hachimaki', { col: 0x5b4a9a, tails: 1 }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }]] },
  tobi: { face: 1, name: '鳶', fac: '鳶', rank: '手', role: ['naginata', 'teisoku'], kumi: 'k_tobi2', build: [1.08, 1.12, 1.04], keepProps: 1,
    parts: [['dou', { col: 0x2f2c3f, bust: 1 }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }], ['sodeTube', { col: 0x5b4a9a, r0: 0.05, r1: 0.055, len: 1.9 }]] },
  hashigo: { face: 1, name: '梯子', fac: '鳶', rank: '手', role: ['nito', 'teisoku'], kumi: 'k_hashigo', build: [1.06, 1.04, 1.04],
    parts: [['helmet', { col: 0xdfe2e8, band: 0x5b4a9a }], ['ladder', { col: 0xe2d2a8 }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }]] },
  nawa: { name: '縄', fac: '鳶', rank: '手', role: 'teisoku', kumi: 'k_nawa', build: [1.06, 1.03, 1.06],
    parts: [['tenugui', { col: 0xe8e4ea, dark: 0xc9c4d2 }], ['ropeRing', { col: 0xb5a780, dark: 0x8f8466 }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }]] },
  wakamatoi: { face: 1, name: '若い纏持ち', fac: '鳶', rank: '頭', role: 'teisoku', kumi: 'k_wakamatoi', build: [1.05, 1.05, 1.04], keepProps: 1,
    parts: [['dou', { col: 0xe8e4ea, bust: 1 }], ['nikka', { col: 0x6c6a7c, wrap: 0x2f2c3f }], ['sodeTube', { col: 0x5b4a9a, r0: 0.05, r1: 0.055, len: 1.9, k: 8 }], ['matoiBack', { col: 0xe8e4ea, pole: 0x3a3028, fringe: 0xf4f1ea }]] },
  // ── 宮守 ──
  ishidan: { face: 1, name: '石段番', fac: '宮守', rank: '下', role: 'teisoku', kumi: 'k_ishidan', build: [1.04, 1.04, 1.02],
    parts: [['dou', { col: 0xe6dfd0, eri: 0x4b5240, bust: 1 }], ['ajiro', { col: 0xb49a6a, dark: 0x7e6a44, R: 0.27 }], ['hakama', { col: 0x4b5240, himo: 0xece6d6, seg: 14 }], ['sodeBox', { col: 0xece6d6, w0: 0.064, w1: 0.13, len: 1.75, cuff: 0x6f7a3a, open: 1 }]] },
  // 宮守（形：縦に高い頭＋四角く広い裾。苔・胡粉・墨）。S6 の主
  hoko: { face: 1, name: '鉾持ち', fac: '宮守', rank: '下', role: ['yari', 'teisoku'], kumi: 'k_hoko', build: [1.0, 1.03, 1.0],
    parts: [['dou', { col: 0xe6dfd0, eri: 0x4b5240, bust: 1 }], ['eboshi', { col: 0x24222a, h: 0.24 }], ['hakama', { col: 0x4b5240, himo: 0xece6d6 }], ['sodeBox', { col: 0xece6d6, w0: 0.062, w1: 0.13, len: 1.7, cuff: 0x4b5240, open: 1 }]] },
  naginata: { name: '薙刀', fac: '宮守', rank: '手', role: ['naginata', 'teisoku'], kumi: 'k_naginata', build: [1.1, 1.08, 1.06],
    parts: [['dou', { col: 0xe6dfd0, eri: 0x4b5240, bust: 1 }], ['kato', { col: 0xece6d6, dark: 0xc9c2b2 }], ['hakama', { col: 0xe6dfd0, himo: 0x4b5240 }], ['sodeBox', { col: 0x56602f, w0: 0.066, w1: 0.14, len: 1.75, cuff: 0xece6d6, open: 1 }]] },
  musha: { name: '武者', fac: '宮守', rank: '手', role: 'teisoku', kumi: 'k_musha', build: [1.1, 1.08, 1.08],
    parts: [['armorDou', { col: 0x3e4424, lace: 0xb89b5e, dark: 0x262a18 }], ['kusazuri', { col: 0x3e4424, lace: 0xb89b5e }], ['osode', { col: 0x3e4424, lace: 0xb89b5e }], ['hachimaki', { col: 0xece6d6, tails: 1 }], ['faceCloth', { col: 0x2a2a26, hi: 0.03 }], ['hakama', { col: 0xe6dfd0, himo: 0x4b5240 }]] },
  a: { name: '阿', fac: '宮守', rank: '頭', role: ['nito', 'mufu'], kumi: 'k_a', build: [1.2, 1.1, 1.16], hair: [[0.02, 0.02, 0.02], [0.16, 0.15, 0.14]],
    parts: [['dou', { col: 0xe6dfd0, eri: 0x4b5240 }], ['mask', { col: 0xd8cfb8, line: 0x5a4a3a, mouth: 'open' }], ['topknot', { col: 0x1c1a1e, tie: 0xece6d6 }], ['hakama', { col: 0x4b5240, himo: 0xece6d6 }], ['sodeBox', { col: 0xece6d6, w0: 0.07, w1: 0.15, len: 1.75, cuff: 0x4b5240, open: 1 }]] },
  un: { name: '吽', fac: '宮守', rank: '頭', role: ['nito', 'mufu'], kumi: 'k_un', build: [0.92, 1.1, 0.92],
    parts: [['mask', { col: 0xd8cfb8, line: 0x5a4a3a, mouth: 'closed' }], ['eboshi', { col: 0x1c1a1e, h: 0.3 }], ['hakama', { col: 0x3e4424, himo: 0xb89b5e }]] },
  // ── S6 の主「宮守の頭」（docs/151。石段の社の衆の長）：縦に高い頭（墨の立烏帽子：上へ細り前へ折れる）＋四角く広い裾（苔の大袖・広い袴・胡粉の大きな袖）。顔は胡粉の半面（面が宮守の印）。
  //   得物は薙刀（体の役 naginata＝EB の薙刀の動きと得物）。第二形で羽織の層（outer：大きな袖）を脱ぎ、身軽になって段の下へ落ちる
  kashira: { name: '宮守の頭', fac: '宮守', rank: '主', role: ['naginata', 'teisoku'], kumi: 'k_kashira', build: [1.16, 1.14, 1.1], hair: [[0.02, 0.02, 0.025], [0.15, 0.14, 0.15]],
    parts: [['dou', { col: 0xece6d6, eri: 0x2a2830, bust: 1 }], ['tateEboshi', { col: 0x1e1c24, hi: 0x55505f, h: 0.5, cord: 0xece6d6 }], ['halfMask', { col: 0xe2d9c2, hi: 0.03 }], ['osode', { col: 0x4a5228, lace: 0xece6d6 }],
      ['hakama', { col: 0x3e4424, himo: 0xece6d6, seg: 16 }], ['sodeBox', { col: 0xd6ceb8, w0: 0.07, w1: 0.145, len: 1.8, cuff: 0x4a5228, open: 1, outer: 1 }]] },
  // ── 影（色を抜かれた：主人公の暗部の明るさまで沈める）──
  nukegara: { name: '抜け殻', fac: '影', rank: '下', role: 'mufu', kumi: 'k_nukegara', build: [0.9, 1.05, 0.9], skin: [0.62, 0.62, 0.68],
    parts: [['faceCloth', { col: 0x3c3f4a }]] },
  // ── S7 の主「鈴の頭」（猫足の長、招きの弟子の師。EB docs/140 §20・統括 2026-12-11）：弟子の羽織と袴を大きくした装い。顔は猫の面で隠す。
  //   第一形＝羽織（大きな袖の三角と背の鈴）、第二形＝羽織を脱いだ細い縦の形（C.kumiForm(2) で outer の部品と合羽を畳む）。得物（鈴の付いた仕込み杖）は EB の foe_arms
  boss7: { name: '鈴の頭', fac: '猫足', rank: '主', role: 'neko', kumi: 'k_boss7', noGear: 1, build: [1.1, 1.12, 1.06], hair: [[0.05, 0.03, 0.03], [0.22, 0.12, 0.1]],
    parts: [['dou', { col: 0xe8e2d4, eri: 0x8a2222, bust: 1 }], ['halfMask', { col: 0xf0e8d8, hi: 0.02 }], ['ears', { col: 0xf0e8d8, inner: 0xc9a24a, r: 0.04, h: 0.12 }],
      ['sodeTube', { col: 0xe8e2d4, r0: 0.046, r1: 0.044, len: 1.9, k: 8 }], ['tattsuke', { col: 0x2a1012 }],   // 第二形の体：白い襦袢の筒袖（逆光でも腕の線が痩せない。EB の招き返し）と細い裁着
      ['hakama', { col: 0x2a1012, himo: 0xc9a24a, seg: 16, outer: 1 }], ['sodeBox', { col: 0x8a2222, w0: 0.074, w1: 0.2, len: 1.8, cuff: 0xc9a24a, open: 1, outer: 1 }]] },   // 羽織の層（outer）：袴・大きな袖と合羽。第二形で脱ぐ
  narabi: { name: '並び', fac: '影', rank: '下', role: ['nito', 'mufu'], kumi: 'k_narabi', build: [0.94, 0.94, 0.96], skin: [0.62, 0.62, 0.68], hair: [[0.03, 0.03, 0.04], [0.14, 0.14, 0.17]],
    parts: [['faceCloth', { col: 0x3c3f4a, hi: 0.03 }], ['tattsuke', { col: 0x1c1e25 }]] },
  nagayari: { name: '長槍', fac: '影', rank: '手', role: ['yari', 'mufu'], kumi: 'k_nagayari', build: [1.04, 1.02, 1.02], skin: [0.62, 0.62, 0.68], hair: [[0.03, 0.03, 0.04], [0.14, 0.14, 0.17]],
    parts: [['suge', { col: 0x2a2d37, dark: 0x1c1e25, R: 0.24, h: 0.2, seg: 20 }], ['faceCloth', { col: 0x3c3f4a, hi: 0.03 }], ['hakama', { col: 0x1c1e25, himo: 0x3c404c, seg: 12 }]] },
  tare: { name: '垂れ頭巾', fac: '影', rank: '手', role: ['kusari', 'neko', 'mufu'], kumi: 'k_tare', build: [1.0, 1.0, 1.0], skin: [0.62, 0.62, 0.68], hair: [[0.03, 0.03, 0.04], [0.14, 0.14, 0.17]],
    parts: [['tareZukin', { col: 0x2a2d37, dark: 0x1c1e25 }], ['faceCloth', { col: 0x3c3f4a, hi: 0.03 }], ['tattsuke', { col: 0x1c1e25 }]] },
  ogaito: { name: '大外套', fac: '影', rank: '手', role: 'mufu', kumi: 'k_ogaito', build: [1.1, 1.03, 1.08], skin: [0.62, 0.62, 0.68],
    parts: [['bellCoat', { col: 0x2a2d37, dark: 0x1c1e25, band: 0x0c0d11 }], ['faceCloth', { col: 0x3c3f4a, hi: 0.03 }]] },
  kagegashira: { name: '影の頭', fac: '影', rank: '頭', role: 'mufu', kumi: 'k_kagegashira', build: [1.08, 1.04, 1.06], skin: [0.62, 0.62, 0.68], hair: [[0.03, 0.03, 0.04], [0.14, 0.14, 0.17]],
    parts: [['hairTail', { col: 0x16171d }], ['faceCloth', { col: 0x3c3f4a, hi: 0.03 }], ['hakama', { col: 0x1c1e25, himo: 0x3c404c, seg: 12 }], ['nobori', { col: 0x3c404c, pole: 0x111218 }]] },
};
// 今の見た目の名 → 型（役が合う時だけ）。頭の格（enji・deshi など）、手練れ（tobi・tsubame など）、ボスは写さない
export const REMAP = {
  plain: { teisoku: 'wakashu', neko: 'koneko' }, benigara: 'wakashu', kaki: 'wakashu', kogane: 'wakashu', murasaki: 'wakashu', sabi: 'taiko', kuri: 'taiko', asagi: 'jitte', shiro: 'jitte', enji: 'banto',
  nekoS: 'koneko', nekoB: 'kusari', nekoG: 'ogi', nekoM: 'koneko', deshi: 'deshi',
  kawara: 'saosashi', suzume: 'renjaku', tsubame: 'tsubame', tobiC: 'temoto', tobi: 'tobi', tobiB: 'tobi', wakashu: 'wakamatoi', kage: 'nukegara', kageB: 'narabi',
};
// 役そのものが型を決める（定速会の手練れ：大太刀・居合・弓の役は、どの見た目の名でもその型）
const ROLE_TYPE = { odachi: 'odachi', iai: 'iai', yumi: 'yumi', jitte: 'jitte', tessen: 'ogi', kusari: 'kusari', sao: 'saosashi', kai: 'kai', tobiguchi: 'tobi', kakeya: 'kakeya' };
const BODY_ROLE = { jitte: 'teisoku', sao: 'teisoku', kai: 'teisoku', tobiguchi: 'teisoku', kakeya: 'teisoku' };   // 得物の役（EB の rival_motion）→ 型の体の役（EA の TYPES）：十手の相手は定速会の十手持ちの見た目（統括 2026-12-11）
const FORCE = QS && QS.get('kumi');   // 確かめ用：?kumi=型 で、役が合う相手を全部その型にする（ボスは除く）
const BOSS = /^(banta|maneki|muku|matoi|mufu5)$/;
// 顔を出す型の散らし（統括 2026-12-10：形は作らず、肌・眉・瞳・髪の色で 4 通り）。見た目の名から決まる（同じ名は同じ顔）
const FACES = [
  { skin: [1.0, 0.95, 0.9], brow: [0.55, 0.55, 0.6], iris: [0.0, 0.9, 0.75], hair: [[0.02, 0.018, 0.02], [0.16, 0.13, 0.12]] },    // 色白・濃い眉・暗い瞳・黒髪
  { skin: [0.92, 0.82, 0.72], brow: [0.8, 0.72, 0.65], iris: [0.06, 0.7, 0.85], hair: [[0.09, 0.05, 0.03], [0.42, 0.26, 0.14]] },   // 日焼け・薄い眉・琥珀・焦げ茶
  { skin: [0.97, 0.9, 0.84], brow: [0.42, 0.4, 0.42], iris: [0.55, 0.6, 0.8], hair: [[0.03, 0.03, 0.05], [0.2, 0.2, 0.26]] },      // 太い黒眉・灰青の瞳・藍黒
  { skin: [0.86, 0.75, 0.66], brow: [0.7, 0.62, 0.58], iris: [0.95, 0.8, 0.8], hair: [[0.14, 0.08, 0.05], [0.6, 0.4, 0.24]] },     // 浅黒い・赤みの瞳・茶
];
const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const faceOf = (look, type) => (type && type.face ? FACES[hashOf(look + '|' + type.key) % FACES.length] : null);
const ALIAS = { bangasa: 'kasa' };
const roleOk = (T, role) => (Array.isArray(T.role) ? T.role.includes(role) : T.role === role);   // 型の役（体と得物）。配列はどれでも可（得物の役が来た型は、前の役のステージの表でも効く）   // ステージの表の型の鍵（'miya:ishidan'・'neko.bangasa'）の別名
export function typeOf(look, role, key) {
  if (!LOOKS_ON || !look) return null;
  let k = /^k_/.test(look) ? look.slice(2) : REMAP[look]; if (k && typeof k === 'object') k = k[role];
  const br = BODY_ROLE[role] || role, ok = (T) => roleOk(T, role) || roleOk(T, br);   // 得物の役（EB）でも、その体の役（BODY_ROLE）でも合えば可
  if (key && !/^k_/.test(look)) { let kk = String(key).split(/[:.]/).pop(); kk = ALIAS[kk] || kk; if (TYPES[kk] && ok(TYPES[kk])) k = kk; }   // ステージの表が型を名指す（役が合う時だけ。合わなければ見た目の名から）
  if ((!k || !TYPES[k] || !ok(TYPES[k])) && ROLE_TYPE[role] && !BOSS.test(look)) k = ROLE_TYPE[role];
  if (FORCE && TYPES[FORCE] && ok(TYPES[FORCE]) && !BOSS.test(look)) k = FORCE;
  const T = k && TYPES[k]; return T && ok(T) ? Object.assign({ key: k }, T) : null;
}

// ───────── 形の道具 ─────────
function loft(rings, closed = true) {   // 輪の積み：rings[i] は同じ点の数の輪（閉じる）
  const n = rings[0].length, P = [], I = [];
  for (const r of rings) for (const p of r) P.push(p.x, p.y, p.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < (closed ? n : n - 1); j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// 頭の座標（rivals.js と同じ取り方）と、髪の外の大きさ（被り物を髪の外へ置く）
export function headOf(R, s, pts) {   // pts：描いている髪の頂点（模型の座標、索引が指す物だけ。隠した長い髪は入らない）
  const HC = R.head.clone().add(V(0, 0.075 * s, 0.012 * s)), HS = 0.108 * s; let top = HC.y + 0.09 * s, rad = 0.1 * s;
  const P = pts && pts.length > 30 ? pts : null;
  if (P) { let ty = -1e9, rr = 0; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - HC.x, dz = P[i + 2] - HC.z, h = Math.hypot(dx, dz); if (P[i + 1] < HC.y - 0.12 * s || h > HS * 2) continue; if (h < HS * 0.7 && P[i + 1] > ty) ty = P[i + 1]; if (P[i + 1] > HC.y - 0.02 * s && P[i + 1] < HC.y + 0.06 * s && Math.abs(dz) < 0.04 * s && Math.abs(dx) > rr) rr = Math.abs(dx); } if (ty > -1e8) top = ty; if (rr > 0) rad = rr; }
  const radAt = (y, band = 0.012 * s) => { let m = 0; if (P) for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i + 1] - y) > band) continue; const dx = Math.abs(P[i] - HC.x), dz = P[i + 2] - HC.z; if (Math.abs(dz) < 0.04 * s && dx > m && dx < HS * 1.6) m = dx; if (dz > 0 && Math.abs(dx) < 0.03 * s && dz > m && dz < HS * 1.6) m = dz; } return m > 0 ? m : rad; };   // 横と前だけで測る（後ろへ垂れる長い髪を数えない）
  return { HC, HS, top, rad, back: HC.z - rad, radAt };
}
// 描いている髪の頂点（体の形の索引が指す頂点だけ）を、模型の座標で集める
function hairPoints(C, toModel) {
  const out = [], v = V(); C.vrm.scene.traverse((o) => { if (!o.isSkinnedMesh || o.userData.kumi) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!/HAIR/i.test((m && m.name) || '')) return;
    const g = o.geometry, P = g.attributes.position, I = g.index, seen = new Uint8Array(P.count), M = new THREE.Matrix4().copy(toModel);
    const mw = o.matrixWorld; M.copy(C.rr.matrixWorld).invert().multiply(mw);
    for (let k = 0; k < (I ? I.count : P.count); k++) { const i = I ? I.getX(k) : k; if (seen[i]) continue; seen[i] = 1; v.fromBufferAttribute(P, i).applyMatrix4(M); out.push(v.x, v.y, v.z); } });
  return out;
}

// ───────── 部品（模型の座標。push(geo, 色, 骨 か 重みの関数, 線)）─────────
const PARTS = {
  // 鉢巻：額の高さで髪の外を一周、後ろで結んだ端を 2 本垂らす
  hachimaki({ R, s, hd, push }, o) {
    const { HC } = hd, y = HC.y + 0.04 * s, r = hd.radAt(y) + 0.008 * s, ring = new THREE.TorusGeometry(r, 0.014 * s, 6, 28); ring.rotateX(Math.PI / 2); ring.scale(1, 1.3, 1.0); ring.rotateX(-0.14); ring.translate(HC.x, y, HC.z - 0.006 * s); push(ring, o.col, 'head');
    const kn = new THREE.SphereGeometry(0.026 * s, 8, 6); kn.scale(1.2, 0.9, 0.8); kn.translate(HC.x, y - 0.01 * s, HC.z - r * 1.08); push(kn, o.col, 'head');
    if (o.tails) for (const sx of [-1, 1]) { const t = new THREE.BoxGeometry(0.03 * s, 0.13 * s, 0.006 * s); t.translate(0, -0.065 * s, 0); t.rotateZ(sx * 0.32); t.rotateX(0.35); t.translate(HC.x + sx * 0.015 * s, y - 0.01 * s, HC.z - r * 1.1); push(t, o.col, 'head'); }
  },
  // 四角い袖（法被・広袖）：肩から肘の先へ、角の立った筒が袖口へ開く。len は上腕に対する長さ（1＝肘、2 近く＝手首の手前）
  sodeBox({ R, s, push, weights }, o) {
    for (const side of ['left', 'right']) {
      const a = R[side + 'UpperArm'], b = R[side + 'LowerArm'], c = R[side + 'Hand'], d = b.clone().sub(a), L = d.length(); d.normalize();
      const fore = c.clone().sub(b).length(), rings = [], N = 7, up = V(0, 1, 0), fw = V().crossVectors(d, up).normalize(), u2 = V().crossVectors(fw, d).normalize();
      const end = o.len <= 1.2 ? L * o.len : L + fore * (o.len - 1);
      for (let i = 0; i <= N; i++) { const t = i / N, x = lerp(0.02 * L, end, t), w = lerp(o.w0, o.w1, Math.pow(t, 0.8)) * s, dpt = lerp(o.w0 * 0.85, o.w1 * (o.open ? 0.62 : 0.78), t) * s, sag = (o.open ? 0.35 : 0.12) * w * t * t;   // 広袖は下へ垂れる（袂の代わり）
        const ctr = a.clone().addScaledVector(d, x).addScaledVector(u2, -sag), ring = [];
        for (let k = 0; k < 20; k++) { const th = k / 20 * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th), e = 0.45, px = Math.sign(cs) * Math.pow(Math.abs(cs), e), py = Math.sign(sn) * Math.pow(Math.abs(sn), e);   // 角の丸い四角（超楕円）
          ring.push(ctr.clone().addScaledVector(u2, py * (w + (py < 0 ? sag * 0.6 : 0))).addScaledVector(fw, px * dpt)); }
        rings.push(ring); }
      const g = loft(rings); const bone = side + 'UpperArm', bone2 = side + 'LowerArm', A0 = a.clone(), split = L * 0.92;
      push(g, o.col, o.len <= 1.2 ? bone : weights((p) => { const x = p.clone().sub(A0).dot(d); const w = sm(split - 0.04 * s, split + 0.08 * s, x); return [[bone, 1 - w], [bone2, w]]; }));
      if (o.cuff) { const r0 = rings[N], r1 = r0.map((p, k) => p.clone().addScaledVector(d, -0.03 * s)), r2 = r0.map((p, k) => p.clone().addScaledVector(d, 0.002 * s).add(p.clone().sub(rings[N][0].clone().add(rings[N][10]).multiplyScalar(0.5)).multiplyScalar(0.04)));
        const cg = loft([r1, r2]); push(cg, o.cuff, o.len <= 1.2 ? bone : bone2, 0); }
    }
  },
  // 細い筒袖（腕の上に厚みを足す。半纏の袖）
  sodeTube({ R, s, push, weights }, o) {
    for (const side of ['left', 'right']) { const a = R[side + 'UpperArm'], b = R[side + 'LowerArm'], c = R[side + 'Hand'], d1 = b.clone().sub(a), d2 = c.clone().sub(b), L1 = d1.length(), L2 = d2.length(); d1.normalize(); d2.normalize();
      const rings = [], N = 8, up = V(0, 1, 0);
      for (let i = 0; i <= N; i++) { const t = i / N * Math.min(1.9, o.len), onU = t <= 1, base = onU ? a.clone().addScaledVector(d1, t * L1) : b.clone().addScaledVector(d2, (t - 1) * L2), dd = onU ? d1 : d2, fw = V().crossVectors(dd, up).normalize(), u2 = V().crossVectors(fw, dd).normalize(), r = lerp(o.r0, o.r1, t / 1.9) * s * (1 + 0.15 * Math.exp(-Math.pow((t - 1) / 0.12, 2))), ring = [];
        for (let k = 0, K = o.k || 10; k < K; k++) { const th = k / K * Math.PI * 2; ring.push(base.clone().addScaledVector(u2, Math.sin(th) * r).addScaledVector(fw, Math.cos(th) * r)); } rings.push(ring); }
      const A0 = a.clone(), up1 = side + 'UpperArm', lo1 = side + 'LowerArm';
      push(loft(rings), o.col, weights((p) => { const x = p.clone().sub(A0).dot(d1); const w = sm(L1 - 0.05 * s, L1 + 0.05 * s, x); return [[up1, 1 - w], [lo1, w]]; }));
    }
  },
  // 菅笠：平たく広い円錐。頂は髪の上、縁は肩の外へ。藁の筋（放射の濃淡）と顎紐
  suge({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, h = o.h * s, hr = hd.top - HC.y, rc = Math.min(hr * 0.8, hd.rad * 0.85), ys = HC.y + Math.sqrt(Math.max(0, hr * hr - rc * rc)), base = ys - h * (1 - rc / Rr) + 0.012 * s;
    const pts = [V(0.001, h + 0.004 * s, 0), V(Rr * 0.08, h * 0.93, 0), V(Rr * 0.5, h * 0.5, 0), V(Rr * 0.95, h * 0.03, 0), V(Rr, -0.004 * s, 0), V(Rr * 0.96, -0.012 * s, 0), V(Rr * 0.5, h * 0.5 - 0.016 * s, 0), V(0.001, h - 0.018 * s, 0)];
    const SG = o.seg || 36, g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, p.y)), SG).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark);
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = Math.atan2(z, x), k = (Math.floor((a + Math.PI) / (Math.PI * 2) * SG) % 2) ? 0.2 : 0, rr2 = Math.hypot(x, z), rim = rr2 > Rr * 0.9 ? 0.65 : 0, cc = (o.rim && rr2 > Rr * 0.93) ? new THREE.Color(o.rim) : c0.clone().lerp(c1, Math.max(k, rim)); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateX(-0.07); g.translate(HC.x, base, HC.z - 0.01 * s); push(g, null, 'head');
    for (const sx of [-1, 1]) { const a = V(HC.x + sx * rc * 0.95, base + h * (1 - rc * 0.95 / Rr) - 0.01 * s, HC.z), b = V(HC.x + sx * 0.035 * s, HC.y - 0.15 * s, HC.z + 0.03 * s), d = b.clone().sub(a), cy = new THREE.CylinderGeometry(0.004 * s, 0.004 * s, d.length(), 4); cy.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); cy.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); push(cy, 0x3a3028, 'head', 0); }
  },
  // 網代笠：丸い鉢と広い縁。編み目（市松の濃淡）
  ajiro({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, hr = hd.top - HC.y, dome = hd.rad * 1.04, base = HC.y + hr * 0.42;
    const prof = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * dome), hr * 0.62 + Math.sin(a) * hr * 0.75)); }
    prof.reverse(); prof.push(new THREE.Vector2(dome * 1.05, hr * 0.5), new THREE.Vector2(Rr * 0.7, hr * 0.28), new THREE.Vector2(Rr, hr * 0.08), new THREE.Vector2(Rr * 1.01, hr * 0.03), new THREE.Vector2(Rr * 0.95, hr * 0.02), new THREE.Vector2(dome, hr * 0.42));
    const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p.x, p.y - hr * 0.5)), 20).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark);
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, a = Math.atan2(z, x), ia = Math.floor((a + Math.PI) / (Math.PI * 2) * 20), iy = Math.floor((y / hr + 1) * 7), k = (ia + iy) % 2 ? 0.28 : 0, rim = Math.hypot(x, z) > Rr * 0.93 ? 0.6 : 0, cc = c0.clone().lerp(c1, Math.max(k, rim)); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateX(-0.05); g.translate(HC.x, base, HC.z - 0.008 * s); push(g, null, 'head');
  },
  // 安全帽：髪の外の丸い殻、前のつばと周りの細い縁、真ん中の筋（勢力の色の帯）
  helmet({ R, s, hd, push }, o) {
    const { HC } = hd, base = HC.y + 0.045 * s, r = hd.radAt(base) * 1.06 + 0.008 * s, hr = hd.top - base + 0.02 * s;
    const dome = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); dome.scale(r, hr * 0.98, r * 1.1); dome.translate(HC.x, base, HC.z - 0.01 * s); push(dome, o.col, 'head');
    const rim = new THREE.TorusGeometry(r * 1.0, 0.012 * s, 3, 14); rim.rotateX(Math.PI / 2); rim.scale(1, 1, 1.1); rim.translate(HC.x, base, HC.z - 0.01 * s); push(rim, o.col, 'head');
    const vis = new THREE.CylinderGeometry(r * 1.02, r * 1.18, 0.012 * s, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84); vis.scale(1, 1, 1.12); vis.rotateX(0.18); vis.translate(HC.x, base - 0.004 * s, HC.z - 0.005 * s); push(vis, o.col, 'head');
    const ridge = new THREE.TorusGeometry(1, 0.016 * s, 3, 8, Math.PI); ridge.scale(r * 1.0, hr * 1.0, 1); ridge.rotateY(Math.PI / 2); ridge.translate(HC.x, base, HC.z - 0.01 * s); push(ridge, o.band, 'head', 0);
  },
  // 胴の衣（腹掛け・晒し・着物の前）：腰から胸まで体を包む筒。見本の上衣を外した後の腹を隠す。骨は腰・背・胸に分ける
  dou({ R, s, push, weights }, o) {
    const H0 = R.hips, sp = R.spine || H0, ch = R.chest || sp, uc = R.upperChest || ch, shW = Math.abs(R.leftUpperArm.x - R.rightUpperArm.x) * 0.5, rings = [], N = 6;
    const y0 = H0.y - 0.035 * s, y1 = lerp(ch.y, uc.y, o.top == null ? 0.6 : o.top);
    for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0, y1, t), w = lerp(0.145, Math.max(0.15, shW / s * 0.86), sm(0.35, 1, t)) * s, d = lerp(0.105, 0.112, Math.sin(t * Math.PI)) * s + (o.bust ? 0.02 * s * sm(0.55, 0.9, t) : 0), zc = lerp(H0.z, uc.z, t) + 0.006 * s, ring = [];
      for (let j = 0; j < 18; j++) { const th = j / 18 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * w, y, zc + Math.sin(th) * d * (Math.sin(th) > 0 ? 1.06 : 0.94))); } rings.push(ring); }
    const g = loft(rings);
    if (o.eri) { const n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.eri), P = g.attributes.position;   // 前の合わせ（衿の帯）
      for (let i = 0; i < n; i++) { const x = P.getX(i) - H0.x, z = P.getZ(i), y = P.getY(i), t = (y - y0) / (y1 - y0), xs = lerp(0.0, 0.06, t) * s, on = z > H0.z && Math.abs(x - xs * 0.5) < 0.022 * s; (on ? c1 : c0).toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); }
    push(g, o.col, weights((p) => { if (p.y < sp.y) { const w = sm(H0.y - 0.02 * s, sp.y, p.y); return [['hips', 1 - w], ['spine', w]]; } const w = sm(sp.y, ch.y + 0.02 * s, p.y); return [['spine', 1 - w], [R.chest ? 'chest' : 'spine', w]]; }));
    if (o.obi) { const t = new THREE.TorusGeometry(1, 0.026 * s, 5, 26); t.rotateX(Math.PI / 2); t.scale(0.155 * s, 1.1, 0.118 * s); t.translate(H0.x, H0.y + 0.02 * s, H0.z + 0.008 * s); push(t, o.obi, 'hips', 0); }
  },
  // 陣笠：浅く平たい円錐。漆の黒に金の縁（菅笠と同じ作り、値違い）
  jingasa(ctx, o) { PARTS.suge(ctx, Object.assign({ seg: 24 }, o)); },
  // 深い笠：頭の頂から目の上まで覆う（居合。顔の上半分が隠れる）
  sando({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, top = hd.top + 0.03 * s, low = HC.y + 0.0 * s, pts = [[0.001, top + 0.004 * s], [Rr * 0.35, top - 0.01 * s], [Rr * 0.75, lerp(top, low, 0.55)], [Rr, low], [Rr * 0.96, low - 0.008 * s], [Rr * 0.7, lerp(top, low, 0.55) - 0.012 * s], [0.001, top - 0.02 * s]];
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 20).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark);
    for (let i = 0; i < P.count; i += 3) { const y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, k = Math.floor((top - y) / (0.022 * s)) % 2 ? 0.35 : 0, cc = c0.clone().lerp(c1, k); for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }   // 編み目の段
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateX(-0.06); g.translate(HC.x, 0, HC.z + 0.004 * s); push(g, null, 'head');
  },
  // 白髪のまとめ髪（頭の後ろ上の髷）
  bun({ R, s, hd, push }, o) {
    const { HC } = hd, g = new THREE.SphereGeometry(0.05 * s, 10, 7); g.scale(1.15, 0.85, 1); g.translate(HC.x, hd.top - 0.012 * s, HC.z - 0.045 * s); push(g, o.col, 'head');
    const t = new THREE.TorusGeometry(0.028 * s, 0.008 * s, 4, 10); t.rotateX(Math.PI / 2); t.translate(HC.x, hd.top - 0.03 * s, HC.z - 0.045 * s); push(t, 0x2b3352, 'head', 0);
  },
  // 太い帯：腰の高さの平たい帯（前で結び目）
  obiFat({ R, s, push }, o) {
    const H0 = R.hips, h = (o.h || 0.07) * s, rings = []; for (let i = 0; i <= 1; i++) { const y = H0.y + 0.03 * s + (i - 0.5) * h, ring = []; for (let j = 0; j < 20; j++) { const th = j / 20 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * 0.158 * s, y, H0.z + 0.006 * s + Math.sin(th) * 0.122 * s)); } rings.push(ring); }
    push(loft(rings), o.col, 'hips'); const kn = new THREE.BoxGeometry(0.07 * s, h * 0.8, 0.03 * s); kn.translate(H0.x + 0.03 * s, H0.y + 0.03 * s, H0.z + 0.13 * s); push(kn, o.col, 'hips');
  },
  // 前垂れ（前掛け）：帯の下から膝の上まで、脚の前に垂れる板。下は左右の腿の骨へ半分ずつ
  maekake({ R, s, push, weights }, o) {
    const H0 = R.hips, y0 = H0.y + 0.0 * s, L = (o.len || 0.4) * s, w = (o.w || 0.17) * s, z0 = H0.z + 0.135 * s, rows = 5, cols = 6, P = [], I = [], C = [], c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.edge || o.col);
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const u = j / cols * 2 - 1, t = i / rows, x = H0.x + u * w * (1 + 0.12 * t), y = y0 - t * L, z = z0 + 0.03 * s * t - 0.03 * s * u * u; P.push(x, y, z); c0.toArray(C, C.length); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const wf = weights((p) => { const t = sm(y0 - 0.05 * s, y0 - L, p.y), side = p.x > H0.x ? 'leftUpperLeg' : 'rightUpperLeg', sl = R.leftUpperLeg.x > H0.x ? side : (side === 'leftUpperLeg' ? 'rightUpperLeg' : 'leftUpperLeg'); return [['hips', 1 - t * 0.6], [sl, t * 0.6]]; });
    if (o.edge) { const hy = y0 - L, hw = w * 1.12, e = new THREE.BoxGeometry(hw * 2, 0.022 * s, 0.006 * s); e.translate(H0.x, hy + 0.016 * s, z0 + 0.032 * s); push(e, o.edge, wf, 0); }   // 裾の生成りの一本
    push(g, o.col, weights((p) => { const t = sm(y0 - 0.05 * s, y0 - L, p.y), side = p.x > H0.x ? 'leftUpperLeg' : 'rightUpperLeg', sl = R.leftUpperLeg.x > H0.x ? side : (side === 'leftUpperLeg' ? 'rightUpperLeg' : 'leftUpperLeg'); return [['hips', 1 - t * 0.6], [sl, t * 0.6]]; }));
  },
  // 襷：背で交わる二本の帯（胴の上）
  tasuki({ R, s, push, weights }, o) {
    const sp = R.spine || R.hips, uc = R.upperChest || R.chest || sp, shL = R.leftUpperArm, shR = R.rightUpperArm;
    for (const [a, b] of [[shL, R.hips], [shR, R.hips]]) { const top = V(a.x * 0.8 + uc.x * 0.2, uc.y + 0.03 * s, uc.z), bot = V(-(a.x - R.hips.x) * 0.9 + R.hips.x, R.hips.y + 0.06 * s, R.hips.z), rings = [];
      for (const zs of [1, -1]) { const ring = []; for (let i = 0; i <= 6; i++) { const t = i / 6, p = top.clone().lerp(bot, t); p.z = lerp(uc.z, R.hips.z, t) + zs * (0.118 - 0.012 * Math.sin(t * Math.PI)) * s; ring.push(p); } rings.push(ring); }
      for (const ring of rings) { const P = [], I = []; for (let i = 0; i < ring.length; i++) { const p = ring[i]; P.push(p.x, p.y + 0.018 * s, p.z, p.x, p.y - 0.018 * s, p.z); } for (let i = 0; i < ring.length - 1; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
        push(g, o.col, weights((p) => { const w = sm(sp.y, uc.y, p.y); return [['spine', 1 - w], [R.chest ? 'chest' : 'spine', w]]; }), 0); } }
  },
  // 締め太鼓を背に：肩の上と両脇に円の縁が出る
  taikoBack({ R, s, push }, o) {
    const uc = R.upperChest || R.chest || R.spine, r = o.r * s, z = uc.z - 0.19 * s, y = uc.y - 0.03 * s, body = new THREE.CylinderGeometry(r, r, 0.15 * s, 18, 1, true); body.rotateX(Math.PI / 2); body.translate(uc.x, y, z); push(body, o.wood, R.upperChest ? 'upperChest' : 'chest');
    for (const dz of [0.078, -0.078]) { const hd = new THREE.CylinderGeometry(r * 1.06, r * 1.06, 0.012 * s, 18); hd.rotateX(Math.PI / 2); hd.translate(uc.x, y, z + dz * s); push(hd, o.skin, R.upperChest ? 'upperChest' : 'chest'); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, c = new THREE.BoxGeometry(0.012 * s, 0.012 * s, 0.16 * s); c.translate(uc.x + Math.cos(a) * r * 1.03, y + Math.sin(a) * r * 1.03, z); push(c, o.rope, R.upperChest ? 'upperChest' : 'chest', 0); }
  },
  // 矢筒：背に斜め、口から羽が出る
  quiver({ R, s, push }, o) {
    const sp = R.spine || R.hips, uc = R.upperChest || R.chest || sp, a = V(sp.x - 0.07 * s, sp.y - 0.05 * s, sp.z - 0.13 * s), b = V(uc.x + 0.1 * s, uc.y + 0.27 * s, uc.z - 0.16 * s), d = b.clone().sub(a), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), bn = R.upperChest ? 'upperChest' : 'chest';
    const c = new THREE.CylinderGeometry(0.05 * s, 0.04 * s, L, 10); c.applyQuaternion(q); c.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); push(c, o.col, bn);
    const bd = new THREE.CylinderGeometry(0.053 * s, 0.053 * s, 0.03 * s, 10); bd.applyQuaternion(q); const m = a.clone().lerp(b, 0.75); bd.translate(m.x, m.y, m.z); push(bd, o.band, bn, 0);
    for (let k = 0; k < 4; k++) { const f = new THREE.BoxGeometry(0.028 * s, 0.09 * s, 0.003 * s); f.translate(0, 0.045 * s, 0); f.rotateY(k * 0.8); f.applyQuaternion(q); const p0 = b.clone().add(V(Math.cos(k * 1.6) * 0.022 * s, 0, Math.sin(k * 1.6) * 0.022 * s)); f.translate(p0.x, p0.y, p0.z); push(f, o.feather, bn, 0); }
  },
  // 高い冠（烏帽子の形を借りる）：頭の上へ高く、後ろへ反る黒い筒
  eboshi({ R, s, hd, push }, o) {
    const { HC } = hd, h = (o.h || 0.24) * s, base = HC.y + 0.04 * s, rings = [], N = 6, r0 = hd.radAt(base + 0.02 * s) + 0.01 * s;
    for (let i = 0; i <= N; i++) { const t = i / N, y = base + t * h, w = lerp(r0, r0 * 0.55, t), d = lerp(r0 * 1.02, r0 * 0.35, Math.pow(t, 0.8)), zc = HC.z - 0.005 * s - t * t * 0.07 * s, ring = [];
      for (let j = 0; j < 14; j++) { const th = j / 14 * Math.PI * 2; ring.push(V(HC.x + Math.cos(th) * w, y + (Math.sin(th) > 0 ? -0.01 * s * t : 0), zc + Math.sin(th) * d)); } rings.push(ring); }
    const top = rings[N], cap = top.map((p) => p.clone().lerp(top.reduce((a, q) => a.add(q), V()).multiplyScalar(1 / top.length), 0.92)); rings.push(cap);
    push(loft(rings), o.col, 'head');
  },
  // 立烏帽子（S6 の主、docs/151 §8）：上へ細り、横は薄く（前後に深い）、頂は前へ傾いて折れる。漆の黒の照りは頂へ向かう明るい帯で（箱に見えない）
  tateEboshi({ R, s, hd, push }, o) {
    const { HC } = hd, h = (o.h || 0.42) * s, base = HC.y + 0.04 * s, r0 = hd.radAt(base + 0.02 * s) + 0.012 * s, N = 12, rings = [], P = [], C = [], I = [], M = 16;
    const c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.hi || 0x4a4652), FT = 0.68, yP = base + FT * h, zP = HC.z + r0 * 1.0;
    for (let i = 0; i <= N; i++) { const t = i / N, w = lerp(r0 * 0.97, r0 * 0.3, Math.pow(t, 0.8)), zf = HC.z + r0 * (1.0 + 0.06 * t), zb = HC.z - r0 * 1.04 + r0 * 1.45 * sm(0.12, 1, t), zc = (zf + zb) / 2, d = (zf - zb) / 2;   // 横から：前の縁は立ち、後ろの縁が前へ寄る（台形ではなく斜めの帆）。前から：上ほど細い
      const fa = t > FT ? 1.25 * Math.pow((t - FT) / (1 - FT), 1.2) : 0, ca = Math.cos(fa), sa = Math.sin(fa);   // 頂の 3 割：前の縁を軸に前へ折れて下を向く
      for (let j = 0; j < M; j++) { const th = j / M * Math.PI * 2, front = Math.sin(th), cr = Math.abs(Math.cos(th)) < 0.2 && front > 0 && t > 0.1 && t < FT + 0.05;   // cr：前の真ん中の縦の窪み（まねき）
        let x = HC.x + Math.cos(th) * w, y = base + t * h, z = zc + front * d - (cr ? 0.012 * s : 0);
        if (fa) { const dy = y - yP, dz = z - zP; y = yP + dy * ca - dz * sa; z = zP + dy * sa + dz * ca; }
        P.push(x, y, z); const k = cr ? 0.0 : Math.min(1, 0.18 + 0.6 * t * Math.max(0, front) * (1 - 0.6 * Math.abs(Math.cos(th))) + 0.1 * Math.sin(t * 31 + th * 2));   // 照り：前の上ほど明るい漆。細かな横の皺（さび）で布の張りを読ませる
        c0.clone().lerp(c1, Math.max(0, k)).toArray(C, C.length); } }
    const top = N * M; let cx = 0, cy = 0, cz = 0; for (let j = 0; j < M; j++) { cx += P[(top + j) * 3]; cy += P[(top + j) * 3 + 1]; cz += P[(top + j) * 3 + 2]; } P.push(cx / M, cy / M + 0.004 * s, cz / M); c1.toArray(C, C.length);
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M, c = a + M, d2 = b + M; I.push(a, c, b, b, c, d2); }
    const ct = (N + 1) * M; for (let j = 0; j < M; j++) I.push(top + j, ct, top + (j + 1) % M);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); push(g, o.col, 'head');
    const cord = new THREE.TorusGeometry(r0 * 1.0, 0.006 * s, 4, 20); cord.rotateX(Math.PI / 2); cord.scale(1, 1, 1.05); cord.translate(HC.x, base + 0.01 * s, HC.z - 0.01 * s); push(cord, o.cord || 0xece6d6, 'head', 0);   // 縁の白い掛緒の輪（頭と帽子の境を読ませる）
  },
  // 裹頭：白い布で頭を大きく包む。上は膨らみ、下は口と顎を巻く（目だけが出る）
  kato({ R, s, hd, push }, o) {
    const { HC } = hd, r = hd.rad * 1.18, top = hd.top + 0.05 * s, y0 = HC.y + 0.025 * s, pts = [];
    for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), y0 + Math.sin(a) * (top - y0))); }
    const up = new THREE.LatheGeometry(pts.reverse(), 18); up.scale(1, 1, 1.08); up.translate(HC.x, 0, HC.z - 0.01 * s); push(up, o.col, 'head');
    const lowP = [new THREE.Vector2(r * 0.98, HC.y - 0.03 * s), new THREE.Vector2(r * 1.02, HC.y - 0.09 * s), new THREE.Vector2(r * 0.82, HC.y - 0.16 * s), new THREE.Vector2(r * 0.6, HC.y - 0.2 * s)];
    const lo = new THREE.LatheGeometry(lowP, 18); lo.scale(1, 1, 1.05); lo.translate(HC.x, 0, HC.z); push(lo, o.dark || o.col, 'head');
    const tail = new THREE.BoxGeometry(0.1 * s, 0.22 * s, 0.012 * s); tail.translate(HC.x, HC.y - 0.12 * s, HC.z - r * 1.02); push(tail, o.col, 'head');   // 後ろに垂れる布
  },
  // 面：顔の全面を覆う。阿＝口が開く（暗い口）、吽＝口を閉じた一本の線
  mask({ R, s, hd, push }, o) {
    const { HC, HS } = hd, rings = [], y0 = HC.y - 0.165 * s, y1 = HC.y + 0.06 * s, N = 8, M = 12, P = [], C = [], I = [], c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.line), cm = new THREE.Color(0x5a1a1a);
    for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0, y1, t), rad = HS * lerp(0.5, 0.8, Math.pow(Math.sin(t * Math.PI), 0.6)) + 0.012 * s;   // 卵形（顎と額で細い）
      for (let k = 0; k <= M; k++) { const a = lerp(-1.05, 1.05, k / M), x = HC.x + Math.sin(a) * rad * 0.86, z = HC.z + 0.012 * s + Math.cos(a) * Math.max(rad, HS * 0.7) * 0.9 + (Math.abs(a) < 0.25 && t > 0.35 && t < 0.6 ? 0.012 * s : 0); P.push(x, y, z);
        const eye = Math.abs(t - 0.7) < 0.075 && Math.abs(Math.abs(a) - 0.4) < 0.2, mouth = o.mouth === 'open' ? (t < 0.36 && t > 0.18 && Math.abs(a) < 0.42) : (Math.abs(t - 0.27) < 0.03 && Math.abs(a) < 0.42), brow = Math.abs(t - 0.84) < 0.05 && Math.abs(Math.abs(a) - 0.4) < 0.22;
        (mouth ? (o.mouth === 'open' ? cm : c1) : eye || brow ? c1 : c0).toArray(C, C.length); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { const a = i * (M + 1) + k, b = a + 1, c = a + M + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); push(g, o.col, 'head');
  },
  // 髷：頭の頂に結った短い髷と結い紐
  topknot({ R, s, hd, push }, o) {
    const { HC } = hd, g = new THREE.CylinderGeometry(0.022 * s, 0.026 * s, 0.09 * s, 8); g.rotateX(-0.5); g.translate(HC.x, hd.top + 0.02 * s, HC.z - 0.02 * s); push(g, o.col, 'head');
    const t = new THREE.TorusGeometry(0.028 * s, 0.008 * s, 4, 10); t.rotateX(Math.PI / 2 - 0.5); t.translate(HC.x, hd.top - 0.002 * s, HC.z - 0.005 * s); push(t, o.tie, 'head', 0);
  },
  // 胴（鎧の胴を借りる）：胸から腰の板。横の縅の筋（金）
  armorDou({ R, s, push, weights }, o) {
    const H0 = R.hips, sp = R.spine || H0, ch = R.chest || sp, uc = R.upperChest || ch, rings = [], N = 6, y0 = H0.y + 0.02 * s, y1 = lerp(ch.y, uc.y, 0.75);
    for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0, y1, t), w = lerp(0.165, 0.19, t) * s, d = lerp(0.125, 0.14, t) * s, ring = []; for (let j = 0; j < 18; j++) { const th = j / 18 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * w, y, lerp(H0.z, uc.z, t) + 0.01 * s + Math.sin(th) * d)); } rings.push(ring); }
    const g = loft(rings), n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.lace), c2 = new THREE.Color(o.dark);
    for (let i = 0; i < n; i++) { const r = Math.floor(i / 18); (r % 2 ? c0 : (r === N ? c2 : c1)).toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3));
    push(g, o.col, weights((p) => { if (p.y < sp.y) { const w = sm(H0.y, sp.y, p.y); return [['hips', 1 - w], ['spine', w]]; } const w = sm(sp.y, ch.y + 0.02 * s, p.y); return [['spine', 1 - w], [R.chest ? 'chest' : 'spine', w]]; }));
  },
  // 草摺：腰から腿へ段に開く 4 枚の板（前後左右）
  kusazuri({ R, s, push, weights }, o) {
    const H0 = R.hips, y0 = H0.y + 0.0 * s, L = 0.24 * s;
    for (let q = 0; q < 4; q++) { const a0 = q * Math.PI / 2 - 0.62, a1 = a0 + 1.24, rings = []; for (let i = 0; i <= 3; i++) { const t = i / 3, y = y0 - t * L, r = lerp(0.17, 0.235, t) * s, ring = []; for (let j = 0; j <= 5; j++) { const a = lerp(a0, a1, j / 5); ring.push(V(H0.x + Math.cos(a) * r, y, H0.z + Math.sin(a) * r * 0.85)); } rings.push(ring); }
      const g = loft(rings, false), n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.lace); for (let i = 0; i < n; i++) (Math.floor(i / 6) % 2 ? c1 : c0).toArray(cA, i * 3); g.setAttribute('color', new THREE.BufferAttribute(cA, 3));
      const mid = (a0 + a1) / 2, sideX = Math.cos(mid), bone = Math.abs(sideX) < 0.5 ? null : ((sideX > 0) === (R.leftUpperLeg.x > H0.x) ? 'leftUpperLeg' : 'rightUpperLeg');
      push(g, o.col, weights((p) => { const t = sm(y0, y0 - L, p.y); return bone ? [['hips', 1 - t * 0.7], [bone, t * 0.7]] : [['hips', 1]]; })); }
  },
  // 大袖：肩から上腕の外へ垂れる四角い板（上腕の骨。腕を下ろすと外側に来る）
  osode({ R, s, push }, o) {
    for (const side of ['left', 'right']) { const a = R[side + 'UpperArm'], b = R[side + 'LowerArm'], d = b.clone().sub(a).normalize(), up = V(0, 1, 0), fw = V().crossVectors(d, up).normalize(), rows = 4, P = [], C = [], I = [], c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.lace), L = b.clone().sub(a).length() * 0.85, W = 0.13 * s;
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= 4; j++) { const t = i / rows, u = j / 4 * 2 - 1, p = a.clone().addScaledVector(d, -0.02 * s + t * L).addScaledVector(fw, u * W).addScaledVector(up, 0.075 * s + 0.02 * s * (1 - u * u) + 0.01 * s * t); P.push(p.x, p.y, p.z); (i % 2 ? c1 : c0).toArray(C, C.length); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < 4; j++) { const q = i * 5 + j; I.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); push(g, o.col, side + 'UpperArm'); }
  },
  // 番傘（蛇の目）：頭の上に開いた傘（頭の骨。柄は左の肩の上へ）。仕込みの刃は役の得物
  bangasa({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, y = hd.top + 0.2 * s, pts = [[0.001, y + 0.13 * s], [Rr * 0.5, y + 0.09 * s], [Rr * 0.92, y + 0.01 * s], [Rr, y - 0.01 * s], [Rr * 0.95, y - 0.02 * s], [Rr * 0.45, y + 0.06 * s], [0.001, y + 0.1 * s]];
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 20).toNonIndexed(), P = g.attributes.position, col = new Float32Array(P.count * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.ring);
    for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, r = Math.hypot(x, z), cc = r > Rr * 0.48 && r < Rr * 0.62 ? c1 : c0; for (let j = 0; j < 3; j++) cc.toArray(col, (i + j) * 3); }   // 蛇の目の輪
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateZ(0.12); g.translate(HC.x - 0.06 * s, 0, HC.z - 0.04 * s); push(g, null, 'head');
    const st = new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.42 * s, 5); st.rotateZ(0.12); st.translate(HC.x - 0.04 * s, y - 0.1 * s, HC.z - 0.04 * s); push(st, 0x4a3a30, 'head', 0);
  },
  // 鎖鎌の鎖の輪：左手の外で回る輪（左手の骨）と分銅
  chainRing({ R, s, push }, o) {
    const h = R.leftHand, sx = Math.sign(h.x - R.hips.x) || 1, r = o.r * s, t = new THREE.TorusGeometry(r, 0.007 * s, 4, 28); t.rotateY(Math.PI / 2); t.translate(h.x + sx * (r + 0.04 * s), h.y - 0.02 * s, h.z); push(t, o.col, 'leftHand', 0);
    const w = new THREE.SphereGeometry(0.03 * s, 6, 4); w.translate(h.x + sx * (2 * r + 0.04 * s), h.y - 0.02 * s, h.z); push(w, o.wt, 'leftHand');
  },
  // 腰の大鈴（猫足の印）
  suzu({ R, s, push }, o) { const g = new THREE.SphereGeometry(0.04 * s, 8, 6); g.translate(R.hips.x + 0.12 * s, R.hips.y - 0.02 * s, R.hips.z + 0.1 * s); push(g, o.col, 'hips'); },
  // 額に上げた猫の面（招きの弟子）：頭の上の前に斜めの小さな面と朱の耳
  maskUp({ R, s, hd, push }, o) {
    const { HC } = hd, g = new THREE.SphereGeometry(0.075 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 1.15, 0.45); g.rotateX(Math.PI / 2 - 0.6); g.translate(HC.x, hd.top - 0.025 * s, HC.z + 0.05 * s); push(g, o.col, 'head');
    for (const sx of [-1, 1]) { const e = new THREE.ConeGeometry(0.022 * s, 0.045 * s, 4); e.rotateX(-0.6); e.translate(HC.x + sx * 0.045 * s, hd.top + 0.04 * s, HC.z + 0.02 * s); push(e, o.ear, 'head', 0); }
  },
  // 蓑：肩から腿へ広がる毛羽立った円錐。裾はぎざぎざ、藁の筋（上は胸、下は腰の骨）
  mino({ R, s, push, weights }, o) {
    const H0 = R.hips, uc = R.upperChest || R.chest || R.spine, sp = R.spine || H0, y0 = uc.y + 0.06 * s, y1 = H0.y - 0.2 * s, rings = [], N = 6, M = 22;
    for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(y0, y1, t), ring = []; for (let j = 0; j < M; j++) { const th = j / M * Math.PI * 2, r = lerp(0.13, 0.33, Math.pow(t, 0.8)) * s * (1 + (i === N ? (j % 2 ? 0.06 : -0.03) : 0)), yy = y - (i === N && j % 2 ? 0.05 * s : 0); ring.push(V(uc.x + Math.cos(th) * r, yy, lerp(uc.z, H0.z, t) - 0.01 * s + Math.sin(th) * r * 0.86)); } rings.push(ring); }
    const g = loft(rings), n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark); for (let i = 0; i < n; i++) ((i % M) % 3 === 0 ? c1 : c0).toArray(cA, i * 3); g.setAttribute('color', new THREE.BufferAttribute(cA, 3));
    push(g, o.col, weights((p) => { if (p.y > sp.y) { const w = sm(sp.y, uc.y, p.y); return [['spine', 1 - w], [R.upperChest ? 'upperChest' : 'chest', w]]; } const w = sm(H0.y - 0.05 * s, sp.y, p.y); return [['hips', 1 - w], ['spine', w]]; }));
  },
  // 頬被り：手拭いで頭と頬を包む（上は頭に沿う帽子、下は顔の布）
  tenugui(ctx, o) {
    const { R, s, hd, push } = ctx, { HC } = hd, r = hd.rad * 1.06, y0 = HC.y + 0.02 * s, pts = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), y0 + Math.sin(a) * (hd.top + 0.015 * s - y0))); }
    const g = new THREE.LatheGeometry(pts.reverse(), 16); g.scale(1, 1, 1.06); g.translate(HC.x, 0, HC.z - 0.008 * s); push(g, o.col, 'head');
    PARTS.faceCloth(ctx, { col: o.dark || o.col });
    const kn = new THREE.SphereGeometry(0.022 * s, 6, 4); kn.translate(HC.x, HC.y - 0.16 * s, HC.z + 0.07 * s); push(kn, o.col, 'head', 0);
  },
  // つば広の帽子：低い山と広いつば、山の帯（勢力の差し色）
  tsubahiro({ R, s, hd, push }, o) {
    const { HC } = hd, Rr = o.R * s, base = HC.y + 0.04 * s, r0 = hd.radAt(base + 0.02 * s) + 0.012 * s, top = hd.top + 0.03 * s;
    const pts = [[0.001, top], [r0 * 0.9, top - 0.005 * s], [r0, base + 0.01 * s], [Rr, base - 0.005 * s], [Rr * 1.01, base - 0.015 * s], [r0 * 0.98, base - 0.006 * s], [r0 * 0.9, top - 0.02 * s], [0.001, top - 0.02 * s]];
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), 20); g.scale(1, 1, 1.05); g.translate(HC.x, 0, HC.z - 0.01 * s); push(g, o.col, 'head');
    const b = new THREE.CylinderGeometry(r0 * 1.01, r0 * 1.01, 0.022 * s, 20, 1, true); b.translate(HC.x, base + 0.025 * s, HC.z - 0.01 * s); b.scale(1, 1, 1); push(b, o.band, 'head', 0);
  },
  // 肩衣（形を借りる）：肩から外へ水平に張る硬い翼（胸の骨）。影で横に広く見せる
  kataginu({ R, s, push }, o) {
    const uc = R.upperChest || R.chest || R.spine, bn = R.upperChest ? 'upperChest' : 'chest', shL = R.leftUpperArm, shR = R.rightUpperArm, W = (o.w || 0.2) * s;
    for (const sh of [shL, shR]) { const sx = Math.sign(sh.x - uc.x) || 1, P = [], C = [], I = [], c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.edge || o.col), cols = 5, rows = 3;
      for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const u = j / cols, v = i / rows, x = uc.x + sx * (0.03 * s + u * (Math.abs(sh.x - uc.x) + W)), y = sh.y + 0.07 * s - v * 0.03 * s - u * 0.015 * s, z = uc.z + lerp(0.13, -0.13, v) * s * (1 - 0.25 * u); P.push(x, y, z); (j === cols ? c1 : c0).toArray(C, C.length); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j; I.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); push(g, o.col, bn); }
  },
  // 梯子：背に負う。頭の上へ高く出る二本の縦木と段（胸の骨）
  ladder({ R, s, hd, push }, o) {
    const uc = R.upperChest || R.chest || R.spine, bn = R.upperChest ? 'upperChest' : 'chest', z = uc.z - 0.17 * s, y0 = R.hips.y - 0.05 * s, y1 = hd.top + 0.4 * s, w = 0.11 * s, rails = [];   /* 頭の上へ 0.4m（前から来ても梯子の頭が見える） */
    for (const sx of [-1, 1]) { const b = new THREE.BoxGeometry(0.03 * s, y1 - y0, 0.03 * s); b.translate(uc.x + sx * w, (y0 + y1) / 2, z); push(b, o.col, bn); }
    for (let y = y0 + 0.1 * s; y < y1; y += 0.15 * s) { const r = new THREE.BoxGeometry(2 * w, 0.022 * s, 0.022 * s); r.translate(uc.x, y, z); push(r, o.col, bn, 0); }
  },
  // 背の纏：左の肩の後ろに立つ竿、頭の上に纏の頭（陀志の箱と丸い飾り）、その下に白い馬簾（房）。胸の骨（統括 2026-12-11：纏はこの衆を決める印）
  matoiBack({ R, s, hd, push }, o) {
    const uc = R.upperChest || R.chest || R.spine, bn = R.upperChest ? 'upperChest' : 'chest', x = uc.x + (R.leftUpperArm.x - uc.x) * 0.55, z = uc.z - 0.16 * s, y0 = R.hips.y, y1 = hd.top + 0.32 * s;
    const pole = new THREE.CylinderGeometry(0.014 * s, 0.014 * s, y1 - y0, 6); pole.translate(x, (y0 + y1) / 2, z); push(pole, o.pole, bn);
    const bx = new THREE.BoxGeometry(0.13 * s, 0.1 * s, 0.13 * s); bx.translate(x, y1 + 0.05 * s, z); push(bx, o.col, bn);
    const ball = new THREE.SphereGeometry(0.06 * s, 8, 5); ball.translate(x, y1 + 0.15 * s, z); push(ball, o.col, bn, 0);
    const ring = new THREE.CylinderGeometry(0.15 * s, 0.17 * s, 0.24 * s, 16, 1, true), n = ring.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.fringe), c1 = c0.clone().multiplyScalar(0.72);
    for (let i = 0; i < n; i++) ((i % 17) % 2 ? c1 : c0).toArray(cA, i * 3); ring.setAttribute('color', new THREE.BufferAttribute(cA, 3)); ring.translate(x, y1 - 0.12 * s, z); push(ring, null, bn);
  },
  // 縄の輪：肩から斜めに掛けた太い縄の束（胸の骨）
  // 縄：二本の細い縒り（螺旋に巻き合う）を、左の肩から右の腰へ 2.2 重に巻いて掛け、余りを腰で垂らす（胸の骨／垂れは腰の骨。統括 2026-12-11：浮き輪に見えない、縄に見える）
  ropeRing({ R, s, push, weights }, o) {
    const uc = R.upperChest || R.chest || R.spine, bn = R.upperChest ? 'upperChest' : 'chest', ca = Math.cos(0.88), sa = Math.sin(0.88), cy = uc.y - 0.07 * s, cz = uc.z + 0.005 * s;
    const coil = (u) => { const th = u * Math.PI * 2 * 2.2, r = (0.215 + 0.02 * u * 2.2) * s, x = r * Math.cos(th), z = r * 0.82 * Math.sin(th); return V(uc.x + x * ca, cy + x * sa, cz + z); };
    const strands = (path, rs, tw, bone) => { const N = path.length; for (const ph of [0, Math.PI]) { const rings = [];
      for (let i = 0; i < N; i++) { const p = path[i], T = path[Math.min(N - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize(), nA = V().crossVectors(T, Math.abs(T.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).normalize(), nB = V().crossVectors(T, nA), a = ph + i * tw, c = p.clone().addScaledVector(nA, Math.cos(a) * rs).addScaledVector(nB, Math.sin(a) * rs), ring = [];
        for (let k = 0; k < 3; k++) { const b = k / 3 * Math.PI * 2; ring.push(c.clone().addScaledVector(nA, Math.cos(b) * rs * 1.05).addScaledVector(nB, Math.sin(b) * rs * 1.05)); } rings.push(ring); }
      push(loft(rings), ph ? o.dark : o.col, bone); } };
    const P = []; for (let i = 0; i <= 40; i++) P.push(coil(i / 40)); strands(P, 0.017 * s, 1.15, bn);
    let lo = 0; for (let i = 1; i < P.length; i++) if (P[i].y < P[lo].y) lo = i;   // 輪のいちばん下（右の腰）から余りを垂らす
    const a = P[lo].clone(), T = []; for (let i = 0; i <= 7; i++) { const t = i / 7; T.push(V(a.x + 0.03 * s * Math.sin(t * 2.4), a.y - t * 0.34 * s, a.z + 0.04 * s * t)); } strands(T, 0.015 * s, 1.15, weights(() => [['hips', 1]]));
  },
  // 子猫の頭巾の角：頭巾の頂に立つ尖り（少し後ろへ反る）
  hoodPeak({ R, s, hd, push }, o) {
    const { HC } = hd, r = o.r * s, h = o.h * s, g = new THREE.ConeGeometry(r, h, 10, 3); g.translate(0, h / 2, 0); g.scale(1, 1, 0.8); g.rotateX(-0.42); g.translate(HC.x, hd.top + 0.012 * s, HC.z - 0.035 * s); push(g, o.col, 'head');
  },
  // 垂れ頭巾：頭を包む丸い頭巾と、後ろへ肩の下まで垂れる尾（頭の骨。風が無いので揺らさない）
  tareZukin(ctx, o) {
    const { s, hd, push } = ctx, { HC } = hd, r = hd.rad * 1.16, y0 = HC.y - 0.13 * s, pts = [new THREE.Vector2(r * 0.92, y0)]; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0.001, Math.cos(a) * r), HC.y - 0.02 * s + Math.sin(a) * (hd.top + 0.025 * s - HC.y + 0.02 * s))); }
    const g = new THREE.LatheGeometry(pts.reverse(), 14, Math.PI * 0.17, Math.PI * 1.66); g.scale(1, 1, 1.2); g.translate(HC.x, 0, HC.z - 0.035 * s); push(g, o.col, 'head');
    const rings = [], N = 5; for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(HC.y + 0.02 * s, HC.y - 0.5 * s, t), w = lerp(r * 1.0, r * 0.75, t), z = HC.z - lerp(r * 0.9, r * 1.25, Math.sin(t * Math.PI * 0.5)), ring = [];
      for (let k = 0; k <= 6; k++) { const a = lerp(-1, 1, k / 6); ring.push(V(HC.x + a * w, y, z + (1 - a * a) * -0.02 * s)); } rings.push(ring); }
    const tl = loft(rings, false), n = tl.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark || o.col); for (let i = 0; i < n; i++) (i % 7 === 0 || i % 7 === 6 ? c1 : c0).toArray(cA, i * 3); tl.setAttribute('color', new THREE.BufferAttribute(cA, 3)); push(tl, null, 'head');
  },
  // 鐘の形の大外套：首から膝の下まで、腕ごと包む硬い円錐（上は胸、下は腰の骨）。腕が見えないこと自体が印
  bellCoat({ R, s, push, weights }, o) {
    const H0 = R.hips, uc = R.upperChest || R.chest || R.spine, sp = R.spine || H0, shW = Math.abs(R.leftUpperArm.x - R.rightUpperArm.x) * 0.5, y0 = uc.y + 0.1 * s, y1 = H0.y - 0.5 * s, rings = [], N = 7, M = 20, TS = [];
    for (let i = 0; i <= N; i++) { TS.push(i / N); if (i === N - 2 && o.band) TS.push(0.75, 0.755); }   // 裾の帯（o.band）：0.755 から下（裾の 1/4）を帯の色に（境を 2 本の輪で締める。遊ぶ距離の霧の中でも読める幅）
    for (const t of TS) { const y = lerp(y0, y1, t), r = (t < 0.12 ? lerp(0.1 * s, shW + 0.1 * s, sm(0, 0.12, t)) : lerp(shW + 0.1 * s, 0.44 * s, Math.pow((t - 0.12) / 0.88, 0.8))), ring = [];
      for (let j = 0; j < M; j++) { const th = j / M * Math.PI * 2; ring.push(V(uc.x + Math.cos(th) * r, y, lerp(uc.z, H0.z, t) - 0.01 * s + Math.sin(th) * r * 0.8)); } rings.push(ring); }
    const g = loft(rings), n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = new THREE.Color(o.dark || o.col), zc = uc.z, yb = lerp(y0, y1, 0.753), c2 = new THREE.Color(o.band || o.col); for (let i = 0; i < n; i++) { const P = g.attributes.position, x = P.getX(i) - uc.x, z = P.getZ(i); (o.band && P.getY(i) < yb ? c2 : z > zc && Math.abs(x) < 0.02 * s ? c1 : c0).toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3));   /* 前の割れ（濃い一本） */
    const cb = R.upperChest ? 'upperChest' : 'chest', armOf = (x) => ((x - uc.x) * (R.leftUpperArm.x - uc.x) > 0 ? 'leftUpperArm' : 'rightUpperArm');   // 統括 2026-12-11：打つ時に腕が外套を抜ける → 脇の布を上腕の骨にも掛け、腕と一緒に持ち上がる（裾が割れて刃が出る）
    push(g, null, weights((p) => { const base = p.y > sp.y ? (() => { const w = sm(sp.y, uc.y, p.y); return [['spine', 1 - w], [cb, w]]; })() : (() => { const w = sm(H0.y - 0.05 * s, sp.y, p.y); return [['hips', 1 - w], ['spine', w]]; })();
      const lat = Math.abs(p.x - uc.x) / Math.max(1e-4, Math.hypot(p.x - uc.x, (p.z - uc.z) / 0.8)), wa = 0.75 * sm(0.45, 0.9, lat) * sm(H0.y - 0.15 * s, uc.y - 0.05 * s, p.y) * (1 - sm(uc.y + 0.02 * s, uc.y + 0.1 * s, p.y));
      return wa > 1e-3 ? base.map(([b, w]) => [b, w * (1 - wa)]).concat([[armOf(p.x), wa]]) : base; }));
  },
  // 猫の耳：頭巾の上に左右へ開いて立つ二つの三角（頭の骨）。内側は金
  ears({ s, hd, push }, o) {
    const { HC } = hd, er = (o.r || 0.055) * s, eh = (o.h || 0.13) * s; for (const sx of [-1, 1]) { const g = new THREE.ConeGeometry(er, eh, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 0.45); g.translate(0, eh / 2, 0); g.rotateZ(-sx * 0.32); g.translate(HC.x + sx * hd.rad * 0.62, hd.top - 0.01 * s, HC.z - 0.01 * s); push(g, o.col, 'head');
      const n = new THREE.ConeGeometry(0.03 * s, 0.08 * s, 3, 1); n.scale(1, 1, 0.3); n.translate(0, 0.04 * s, 0); n.rotateZ(-sx * 0.32); n.translate(HC.x + sx * hd.rad * 0.62, hd.top, HC.z + 0.016 * s); push(n, o.inner, 'head', 0); }
  },
  // 長い後ろ髪：首の後ろから背の半ばまで垂れる長い髪の束（頭の骨）
  hairTail({ s, hd, push }, o) {
    const { HC } = hd, rings = [], N = 6; for (let i = 0; i <= N; i++) { const t = i / N, y = lerp(HC.y + 0.05 * s, HC.y - 0.62 * s, t), r = lerp(hd.rad * 0.7, 0.035 * s, Math.pow(t, 0.8)), z = HC.z - hd.rad * lerp(0.75, 1.15, Math.sin(Math.min(1, t * 2) * Math.PI * 0.5)), ring = [];
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ring.push(V(HC.x + Math.cos(a) * r, y, z + Math.sin(a) * r * 0.55)); } rings.push(ring); }
    push(loft(rings), o.col, 'head');
  },
  // 垂れたままの幟：右肩の後ろに立つ竿と、横木から真っ直ぐ下がる細長い布（胸の骨。風が無い印なので揺らさない）
  nobori({ R, s, push }, o) {
    const uc = R.upperChest || R.chest || R.spine, bn = R.upperChest ? 'upperChest' : 'chest', x = uc.x + (R.rightUpperArm.x - uc.x) * 0.75, z = uc.z - 0.15 * s, y0 = R.hips.y - 0.02 * s, y1 = uc.y + 0.95 * s, rx = -Math.sign(R.rightUpperArm.x - uc.x) || -1;
    const pole = new THREE.CylinderGeometry(0.014 * s, 0.014 * s, y1 - y0, 6); pole.translate(x, (y0 + y1) / 2, z); push(pole, o.pole, bn);
    const bar = new THREE.CylinderGeometry(0.01 * s, 0.01 * s, 0.34 * s, 5); bar.rotateZ(Math.PI / 2); bar.translate(x + rx * 0.17 * s, y1 - 0.02 * s, z); push(bar, o.pole, bn, 0);   /* 統括 2026-12-11：布を広げる（三角形の数は同じ） */
    const cl = new THREE.PlaneGeometry(0.31 * s, 0.7 * s, 1, 3); cl.translate(x + rx * 0.17 * s, y1 - 0.03 * s - 0.35 * s, z - 0.004 * s); const c2 = cl.clone(); c2.rotateY(Math.PI); c2.translate(2 * (x + rx * 0.17 * s), 0, 2 * (z - 0.004 * s)); push(cl, o.col, bn); push(c2, o.col, bn, 0);
  },
  // 頭巾の縁の明るい帯：顔の開きを囲む輪（頭の骨。宵でも頭の輪郭が読める）
  hoodRim({ s, hd, push }, o) {
    const { HC } = hd, t = new THREE.TorusGeometry(hd.rad * 1.1, 0.018 * s, 4, 16); t.scale(0.92, 1.12, 1); t.rotateX(-0.12); t.translate(HC.x, HC.y + 0.005 * s, HC.z + hd.rad * 0.95); push(t, o.col, 'head');
  },
  // 半面：目の下から顎まで、顔の丸みに沿う白い曲面。下の縁は顎の線（中は低く、脇は耳の下へ上がる）。顔に近く寄せて浮かせない（統括 2026-12-11）
  halfMask({ s, hd, push }, o) {
    const { HC, HS } = hd, rings = [], yTop = HC.y - (o.hi != null ? o.hi : 0.02) * s;
    for (let i = 0; i <= 5; i++) { const t = i / 5, ring = [];
      for (let k = 0; k <= 12; k++) { const u = lerp(-1, 1, k / 12), a = u * 1.25, yBot = HC.y - 0.165 * s + 0.07 * s * u * u, y = lerp(yBot, yTop, t), rad = HS * lerp(0.9, 0.97, Math.sin(t * Math.PI * 0.55)) * (1 - 0.04 * u * u) + 0.008 * s + 0.016 * s * Math.max(0, 1 - 4 * u * u) * Math.sin(t * Math.PI);   /* 鼻の上は少し前へ */
        ring.push(V(HC.x + Math.sin(a) * rad, y, HC.z + Math.cos(a) * rad * 0.93)); } rings.push(ring); }
    push(loft(rings, false), o.col, 'head');
  },
  // 顔の布：鼻の下から顎の下まで、顔の前を覆う曲面（頭の骨）
  faceCloth({ R, s, hd, push }, o) {
    const { HC, HS } = hd, rings = [], y0 = HC.y - 0.17 * s, y1 = HC.y - (o.hi != null ? o.hi : 0.055) * s;
    for (let i = 0; i <= 4; i++) { const t = i / 4, y = lerp(y0, y1, t), rad = HS * lerp(0.78, 0.98, Math.sin(t * Math.PI * 0.6)) + 0.012 * s, ring = [];
      for (let k = 0; k <= 14; k++) { const a = lerp(-1.45, 1.45, k / 14); ring.push(V(HC.x + Math.sin(a) * rad, y, HC.z + Math.cos(a) * rad * 0.95)); } rings.push(ring); }
    push(loft(rings, false), o.col, 'head');
    const knot = new THREE.SphereGeometry(0.03 * s, 8, 6); knot.translate(HC.x, y1 - 0.02 * s, HC.z - HS * 0.95); push(knot, o.col, 'head');
  },
  // ニッカ：腿から膝で大きく膨らみ、脛で締まる。腰の帯でつなぐ。膝の前後で上腿と下腿の骨に重みを分ける
  nikka(ctx, o) { legWear(ctx, o, (t) => (t < 0.5 ? lerp(0.09, 0.108, sm(0.0, 0.48, t)) : t < 0.64 ? lerp(0.108, 0.055, sm(0.5, 0.64, t)) : lerp(0.055, 0.05, sm(0.64, 0.96, t))), 0.94, { bulge: 0.35, folds: 7 }); },   /* 統括 2026-12-11：腿の張りを 3〜4 割落とし、膝から下を絞る */
  // 袴：腰から足首へ広がる。前の襞の線は濃い色の帯
  hakama(ctx, o) { legWear(ctx, o, (t) => lerp(0.11, 0.2, Math.pow(t, 0.9)), 0.985, { pleat: 1, folds: 6, seg: o.seg || 16 }); },
  // 裁着：膝の上は広く、膝の下は脚絆で細い
  tattsuke(ctx, o) { legWear(ctx, o, (t) => (t < 0.48 ? lerp(0.1, 0.13, sm(0, 0.45, t)) : t < 0.58 ? lerp(0.13, 0.06, sm(0.48, 0.58, t)) : 0.057), 0.94, { folds: 4, seg: 12 }); },
};

function legWear({ R, s, push, weights }, o, prof, end, f) {
  const hipY = R.hips.y, SEG = f.seg || 14;
  for (const side of ['left', 'right']) {
    const a = R[side + 'UpperLeg'], k = R[side + 'LowerLeg'], b = R[side + 'Foot'], sx = Math.sign(a.x - R.hips.x) || 1, rings = [], N = 12, L1 = k.clone().sub(a).length(), L2 = b.clone().sub(k).length(), T = L1 + L2;
    for (let i = 0; i <= N; i++) { const t = i / N * end, x = t * T, base = x <= L1 ? a.clone().lerp(k, x / L1) : k.clone().lerp(b, (x - L1) / L2), r = prof(t) * s, ring = [];
      const out = f.bulge ? sx * r * 0.18 * f.bulge * Math.sin(Math.min(1, t / 0.6) * Math.PI) : sx * r * 0.12 * t, bk = f.bulge ? -r * 0.12 * f.bulge * Math.sin(Math.min(1, t / 0.6) * Math.PI) : 0, yTop = i === 0 ? 0.04 * s : 0;
      for (let j = 0; j < SEG; j++) { const th = j / SEG * Math.PI * 2; ring.push(V(base.x + out + Math.cos(th) * r, base.y + yTop, base.z + bk + Math.sin(th) * r * (f.pleat ? 0.9 : 1))); } rings.push(ring); }
    const g = loft(rings), up1 = side + 'UpperLeg', lo1 = side + 'LowerLeg', kY = k.y;
    if (f.folds) { const n = g.attributes.position.count, cA = new Float32Array(n * 3), c0 = new THREE.Color(o.col), c1 = c0.clone().multiplyScalar(0.62); for (let i = 0; i < n; i++) { const j = i % SEG, d = Math.abs(((j * f.folds / SEG) % 1) - 0.5), cc = d > 0.44 ? c1 : c0; cc.toArray(cA, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(cA, 3)); }   // 襞の筋（暗い線）
    push(g, o.col, weights((p) => { if (p.y > a.y - 0.04 * s) { const w = sm(a.y - 0.04 * s, a.y + 0.05 * s, p.y); return [[up1, 1 - w * 0.6], ['hips', w * 0.6]]; } const w = sm(kY - 0.05 * s, kY + 0.07 * s, p.y); return [[lo1, 1 - w], [up1, w]]; }));
    if (o.wrap) { const r0 = rings[N]; const band = []; for (let m = 0; m < 3; m++) band.push(r0.map((p) => { const c = p.clone(); c.y += (m - 3) * 0.026 * s; const ctr = b.clone().lerp(k, 0.06 + (3 - m) * 0.06); ctr.y = c.y; return ctr.clone().add(c.sub(ctr).multiplyScalar(0.96)); }));
      push(loft(band), o.wrap, lo1, 0); }
  }
  // 腰の帯：左右の脚の筒の上をつなぐ（腰の骨）
  const H0 = R.hips, rings = [], hw = Math.abs(R.leftUpperLeg.x - R.rightUpperLeg.x) * 0.5 + prof(0) * s * 0.95;
  for (let i = 0; i <= 3; i++) { const y = lerp(H0.y + 0.07 * s, R.leftUpperLeg.y - 0.03 * s, i / 3), ring = [];
    for (let j = 0; j < 20; j++) { const th = j / 20 * Math.PI * 2; ring.push(V(H0.x + Math.cos(th) * hw, y, H0.z + Math.sin(th) * hw * 0.78)); } rings.push(ring); }
  push(loft(rings), o.col, 'hips');
  if (o.himo) { const t = new THREE.TorusGeometry(1, 0.012 * s, 5, 24); t.rotateX(Math.PI / 2); t.scale(hw * 1.03, 1, hw * 0.8); t.translate(H0.x, H0.y + 0.055 * s, H0.z); push(t, o.himo, 'hips', 0); }
}

// ───────── 束ねる：骨（1〜2 本）の重みで 1 つの形に。本体 1 回＋線 1 回 ─────────
export function buildKumi(C, ctx, type) {
  const { rr, H, rest: R, s, cm } = ctx, prims = []; C.vrm.scene.traverse((o) => { if (o.isSkinnedMesh && !o.userData.kumi) prims.push(o); });
  const p0 = prims[0]; if (!p0) return null;
  rr.updateMatrixWorld(true); const toModel = new THREE.Matrix4().copy(rr.matrixWorld).invert().multiply(p0.matrixWorld), fromModel = toModel.clone().invert();
  const skel = p0.skeleton, bi = (n) => skel.bones.indexOf(H.getRawBoneNode(n));
  const hd = headOf(R, s, hairPoints(C, toModel)), items = [];
  let outer = 0; const push = (geo, color, bone, line = 1) => items.push({ geo, color: color == null ? null : new THREE.Color(color), bone, line, hat: outer ? 2 : bone === 'head' ? 1 : 0 });   // hat：1＝頭の部品（近いカメラで畳む）、2＝上に羽織る物（第二形で脱ぐ。C.kumiForm）
  const weights = (fn) => ({ fn });
  for (const [nm, op] of type.parts) if (PARTS[nm]) { outer = op && op.outer ? 1 : 0; PARTS[nm]({ R, s, hd, push, weights }, op); }
  const geos = items.map((it) => { const g0 = it.geo.index ? it.geo.toNonIndexed() : it.geo; if (!g0.attributes.normal) g0.computeVertexNormals();
    const P = g0.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), vc = g0.attributes.color, p = V();
    for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, i); let W = typeof it.bone === 'string' ? [[it.bone, 1]] : it.bone.fn(p); W = W.filter((w) => w[1] > 1e-3 && bi(w[0]) >= 0); if (!W.length) W = [['hips', 1]]; const t = W.reduce((a, w) => a + w[1], 0);
      for (let k = 0; k < Math.min(4, W.length); k++) { si[i * 4 + k] = bi(W[k][0]); sw[i * 4 + k] = W[k][1] / t; }
      if (vc) { col[i * 3] = vc.getX(i); col[i * 3 + 1] = vc.getY(i); col[i * 3 + 2] = vc.getZ(i); } else it.color.toArray(col, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', P.clone()); g.setAttribute('normal', g0.attributes.normal.clone()); g.applyMatrix4(fromModel);
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aLine', new THREE.BufferAttribute(new Float32Array(n).fill(it.line), 1)); g.setAttribute('aLd', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aHat', new THREE.BufferAttribute(new Float32Array(n).fill(it.hat), 1)); return g; });
  const geo = mergeGeometries(geos, false); geos.forEach((g) => g.dispose()); items.forEach((it) => it.geo.dispose()); if (!geo) return null;
  const mat = cm({ vertexColors: true, attr: true, side: THREE.DoubleSide, name: 'kumi' });
  if (mat.vertexShader.includes('#include <skinning_vertex>')) { mat.uniforms.uKumiNear = { value: 0 }; mat.uniforms.uKumiOff = { value: 0 }; mat.vertexShader = 'attribute float aHat; uniform float uKumiNear, uKumiOff;\n' + mat.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  if ((aHat > .5 && aHat < 1.5 && uKumiNear > .5) || (aHat > 1.5 && uKumiOff > .5)) transformed = vec3(0.);'); }   // 近いカメラ：頭の部品（笠・帽子・面）を 1 点に畳んで描かない
  const me = new THREE.SkinnedMesh(geo, mat); me.bind(skel, p0.bindMatrix); me.frustumCulled = false; me.userData.kumi = true;
  const line = outlineOf(me, mat, 0.0015); line.userData.kumi = true; p0.parent.add(me, line);
  return { key: type.key, me, line, tris: geo.attributes.position.count / 3,
    show: (body, ln) => { me.visible = !!body; line.visible = !!body && !!ln; },
    near: (on) => { if (mat.uniforms.uKumiNear) mat.uniforms.uKumiNear.value = on ? 1 : 0; },
    off: (on) => { if (mat.uniforms.uKumiOff) mat.uniforms.uKumiOff.value = on ? 1 : 0; },   // 上に羽織る物（部品の outer）を脱ぐ／着る
    dispose: () => { me.removeFromParent(); line.removeFromParent(); geo.dispose(); mat.dispose(); line.material.dispose(); } };
}
