// chars.js：縦切りの人物（ナギ＝AvatarSample_B の作り替え、定速会・猫足＝AvatarSample_A の作り替え、無風＝AvatarSample_C の作り替え。相手の塗りと得物は rivals.js、docs/72 §11・§12、docs/75 §14）。lab_char/lab.js の loadVRM・dress・tick と、lab/js/nagi_stage.js の「場面の光へ合わせる」を写して直した。
// VRM は assets/vrm に置いた写し（docs/78 §47。以前は外の URL から読んでいた）。利用条件は VRoid 公式の見本 AvatarSample の条件（docs/72。製品に使う前にオーナーが VRoid Hub 公式から取り直す）。
// 置き方：root（combat.js が位置を決める。ride の座標＝主人公が原点）→ mir（相手は x を鏡に＝主人公の方を向く）→ mv（跳びの高さ）→ rr（模型の +x＝進行方向を世界の -z へ）→ VRM
// 揺れ物（マフラー・ポニーテール・VRM のばね）は「乗り物の座標」（rideGroup）で計算する＝街の流れ（14m/s）で吹き飛ばない。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { ENV, celMat, outlineOf, ownUniforms } from './shade.js';
import { Rig, ANIMS, sample, mk, lerpPose, easeOut, PoseFilter, pickTrick } from './motion.js';
import { rivalName } from './rival_motion.js';   // 相手 3 人の動き（docs/78 §16）。名前の対応だけをここで受ける
import { buildNagiCached } from './cache.js';
import { RIVALS } from './rivals.js';
import { Cloth } from './cloth.js';
import { Poncho, wearSpec, trimOf, WEAR_ON } from './wear.js';
import { typeOf, buildKumi, faceOf } from './kumi.js';   // 雑魚の型（docs/139）：部品の組み合わせ。?looks=0 で旧   // 装い（docs/116）：合羽（ポンチョ）と組の表
import { imgReuse } from './perf2.js';   // docs/127 §8.18
import { OLD_LOOK, buildNative } from './native.js';   // 素の見た目（docs/99）：見本の MToon・元の絵・VRM の揺れ物のまま描く。?look=old で前の作り替え（nagi.js）
import { step as budgetStep } from './budget.js';
import { combineSkeletonsAsync } from './vrm_combine.js';
import { skipTexPlugin, SKIPTEX } from './vrm_skiptex.js';
import { BODY_DIR, BODY_NEW, bodyUrl } from './bodysrc.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ?orig=1：主人公をオリジナルの人物（tools/charbuild でコードから作った VRM 1.0、docs/95）に替える。既定は今の見本のまま（既定にする案はオーナーの判定で取り下げ、docs/95 §12）
export const ORIG = typeof location !== 'undefined' && /[?&]orig=1(&|$)/.test(location.search);
const ORIG_VER = 12;   // nagi.vrm を作り直したら上げる（作り替えの置き場 cache.js の鍵）
export const VRM_URLS = {
  B: ORIG ? 'assets/vrm_orig/nagi.vrm' : bodyUrl('B'),   // 自前配信（docs/78 §47。元は madjin/vrm-samples の写し、tools/vendor.js）
  A: bodyUrl('A'),
  C: bodyUrl('C'),
};
// 役 → 見本（rivals.js の vrm）。combat.js の敵の種類（grunt／ranger／boss）→ 役
export const ROLE_OF = { grunt: 'teisoku', ranger: 'neko', boss: 'mufu', odachi: 'odachi', iai: 'iai', yumi: 'yumi', yari: 'yari', naginata: 'naginata', nito: 'nito', kodachi: 'kodachi', kusari: 'kusari', jitte: 'jitte', tessen: 'tessen', kunai: 'kunai', sao: 'sao', kai: 'kai', tobiguchi: 'tobiguchi', kakeya: 'kakeya' };   // 得物の種類（docs/78 §62）は役の名＝combat.js の KIND_OF
export const VRM_OF = (role) => (role === 'hero' ? 'B' : (RIVALS[role] && RIVALS[role].vrm) || 'A');

// ───────── 相手の見た目の差分（docs/78 §32）─────────
// 同じ体・同じ絵（アトラス）・同じ描画回数のまま、服の色相・下衣・髪・肌・体格を人物ごとの uniform で変える。絵は焼き直さない（テクスチャ増 0）。
//   服（珊瑚赤の上着）：HSV の色相を回し、彩度・明度を掛ける（赤の窓の内側だけ。小物の巻き布は頂点色が白でないので触らない）。下衣・靴（暗い紺）：色を掛ける。
//   髪：明るさで 2 色の間を引くグラデーション。肌：色を掛ける。体格：rr（板ごと）の x（肩幅と板の長さ）・y（背）・z（厚み）の倍率。
//   割り当ては stages.js の look（名前）。名前の定義はここ（LOOKS）。無指定は元の姿（'plain'）。
const LOOK0 = { key: 0, cloth: [0, 1, 1], dark: [1, 1, 1], hair: null, skin: [1, 1, 1], build: [1, 1, 1], props: null };
export const LOOKS = {
  plain: {},
  // 日向で素肌に見えないよう、肌に近い色相（橙〜褐）の服は明度を 0.55 以下へ沈める（docs/89 R-6：弁柄・番太・錆・雀茶が日向で裸に見えた）
  // 色相は 0〜1 の回転（珊瑚＝0）。+0.04＝橙〜褐、+0.09＝芥子、+0.27＝苔、+0.82＝葡萄、−0.03＝臙脂
  benigara: { cloth: [0.006, 0.82, 0.5], dark: [2.5, 1.7, 1.1], hair: [[0.01, 0.01, 0.014], [0.12, 0.11, 0.13]], skin: [1.0, 0.92, 0.84], build: [0.98, 1.05, 0.96] },
  moegi: { cloth: [0.27, 0.45, 0.45], dark: [2.3, 1.9, 1.2], hair: [[0.12, 0.06, 0.03], [0.5, 0.26, 0.12]], skin: [0.96, 0.88, 0.78], build: [1.08, 0.99, 1.08] },
  kogane: { cloth: [0.075, 0.75, 0.9], dark: [1.7, 1.8, 1.9], hair: [[0.015, 0.015, 0.02], [0.16, 0.15, 0.18]], skin: [1.02, 0.98, 0.94], build: [1.03, 0.95, 1.05] },
  murasaki: { cloth: [0.8, 0.4, 0.4], dark: [1.4, 1.35, 1.7], hair: [[0.2, 0.2, 0.22], [0.78, 0.78, 0.8]], skin: [1.0, 0.94, 0.88], build: [0.99, 1.0, 0.98] },
  shiro: { cloth: [0, 0.1, 1.45], dark: [1.3, 1.3, 1.45], hair: [[0.3, 0.2, 0.08], [1.0, 0.75, 0.32]], skin: [1.05, 1.03, 1.0], build: [0.95, 1.03, 0.92] },
  enji: { cloth: [-0.008, 0.95, 0.45], dark: [1, 1, 1], hair: [[0.01, 0.008, 0.01], [0.1, 0.08, 0.1]], skin: [0.94, 0.8, 0.7], build: [1.04, 1.05, 1.02] },
  sabi: { cloth: [0.035, 1.0, 0.34], dark: [1.8, 1.5, 1.1], hair: [[0.18, 0.1, 0.05], [0.6, 0.36, 0.2]], skin: [0.97, 0.86, 0.74], build: [1.1, 0.97, 1.1] },
  asagi: { cloth: [0.45, 0.35, 0.5], dark: [1.5, 1.5, 1.6], hair: [[0.02, 0.02, 0.03], [0.2, 0.2, 0.24]], skin: [1.03, 0.97, 0.93], build: [0.96, 1.04, 0.95] },
  kuri: { cloth: [0.012, 0.9, 0.5], dark: [1.9, 1.3, 0.9], hair: [[0.22, 0.22, 0.24], [0.9, 0.9, 0.92]], skin: [0.95, 0.85, 0.76], build: [1.06, 1.0, 1.07] },
  nekoS: { key: 0.48, cloth: [-0.1, 0.72, 1.0], skin: [1.03, 0.97, 0.93], build: [0.95, 1.05, 0.94] },
  nekoB: { key: 0.48, cloth: [-0.41, 0.85, 0.86], skin: [0.97, 0.88, 0.8], build: [1.07, 0.98, 1.07] },
  kaki: { cloth: [0.038, 1.0, 0.55], dark: [1, 1, 1], hair: [[0.012, 0.012, 0.016], [0.14, 0.13, 0.15]], skin: [1.02, 0.92, 0.84], build: [0.97, 1.04, 0.95] },
  // 弓（docs/78 §62）：海の上の高い所に立つ。藍と鈍色（壁のコンクリートと空の灰の上で、暖の縁が立つ暗さ）
  yumi: { cloth: [0.58, 0.42, 0.42], dark: [1.2, 1.35, 1.8], hair: [[0.015, 0.015, 0.02], [0.16, 0.15, 0.2]], skin: [0.98, 0.9, 0.82], build: [0.95, 1.05, 0.94] },
  yumiB: { cloth: [0.5, 0.25, 0.55], dark: [1.4, 1.4, 1.6], hair: [[0.2, 0.2, 0.22], [0.8, 0.8, 0.84]], skin: [0.95, 0.86, 0.78], build: [0.98, 1.02, 0.97] },
  sumi: { cloth: [0.0, 0.15, 0.4], dark: [1.5, 1.5, 1.6], hair: [[0.2, 0.2, 0.22], [0.85, 0.85, 0.88]], skin: [0.95, 0.86, 0.78], build: [1.08, 0.98, 1.1] },
  // 番太：白髪、色褪せた古い法被（朱が飛んで褐色寄り）、小柄でがっしり。眉・口髭・顎髭と拍子木は小物（props）
  banta: { cloth: [0.02, 0.95, 0.3], dark: [1.5, 1.35, 1.3], hair: [[0.5, 0.5, 0.52], [1.45, 1.45, 1.5]], skin: [0.94, 0.86, 0.76], build: [1.05, 0.93, 1.05], props: 'banta' },
  // 猫足の土台（青緑の羽織＝色相 0.48）の見た目は key: 0.48 を付け、cloth の色相は「0.48 からの回転」（docs/78 §41）。
  // ステージ2（docs/78 §33）：猫足の鈴の違い（青緑・紫がかり）、連雀の代役（小柄・雀茶の定速会）、招きの弟子（白い布）、招き（巫女風の白い上衣と緋の袴、額の猫の面、左手の鈴）
  nekoG: { key: 0.48, cloth: [0.1, 0.8, 0.8], dark: [1.2, 1.7, 1.7], skin: [1.0, 0.96, 0.92], build: [0.96, 1.03, 0.94] },
  nekoM: { key: 0.48, cloth: [0.3, 0.62, 0.8], dark: [1.7, 1.2, 1.9], hair: [[0.1, 0.05, 0.12], [0.44, 0.26, 0.48]], skin: [0.98, 0.9, 0.82], build: [1.04, 0.99, 1.04] },
  suzume: { cloth: [0.05, 0.95, 0.38], dark: [1.9, 1.5, 1.0], hair: [[0.2, 0.12, 0.06], [0.62, 0.4, 0.22]], skin: [1.0, 0.9, 0.8], build: [0.9, 0.92, 0.9] },
  kashira: { key: 0.48, cloth: [0.27, 0.1, 1.2], dark: [1.15, 1.3, 0.85], hair: [[0.02, 0.02, 0.025], [0.15, 0.14, 0.15]], skin: [1.0, 0.95, 0.9], build: [1.0, 1.02, 1.0] },   // S6 の主「宮守の頭」（docs/151）：胡粉の下着、苔の下衣（型の部品は kumi.js の kashira）
  deshi: { key: 0.48, cloth: [0, 0.12, 1.38], dark: [1.2, 1.4, 1.55], hair: [[0.02, 0.02, 0.03], [0.2, 0.2, 0.24]], skin: [1.0, 0.95, 0.9], build: [0.98, 1.02, 0.97] },
  maneki: { key: 0.48, cloth: [0, 0.07, 1.6], dark: [6.5, 0.5, 0.42], hair: [[0.03, 0.025, 0.04], [0.25, 0.2, 0.28]], skin: [1.04, 1.0, 0.96], build: [1.0, 1.03, 1.0], props: 'maneki' },
  // ステージ4（docs/78 §36）：鳶（桔梗紫の法被・大柄・白鉢巻・鳶口）、燕の代役（群青の猫足）、小さな纏を持つ若い衆、纏持ち（藍の刺し子の半纏・大きな纏）
  tobi: { cloth: [0.79, 0.85, 0.62], dark: [1.3, 1.25, 1.7], hair: [[0.015, 0.015, 0.02], [0.17, 0.16, 0.19]], skin: [0.96, 0.86, 0.76], build: [1.1, 1.07, 1.1], props: 'tobi' },
  tobiB: { cloth: [0.69, 0.8, 0.55], dark: [1.2, 1.3, 1.9], hair: [[0.2, 0.2, 0.22], [0.8, 0.8, 0.84]], skin: [0.92, 0.82, 0.72], build: [1.13, 1.04, 1.12], props: 'tobi' },
  tobiC: { cloth: [0.87, 0.75, 0.6], dark: [1.7, 1.2, 1.5], hair: [[0.1, 0.05, 0.03], [0.4, 0.22, 0.12]], skin: [1.0, 0.9, 0.8], build: [1.06, 1.1, 1.06], props: 'tobi' },
  // ステージ3（docs/78 §35）：河原の定速会（宵の藍に沈む灰緑）、椋（群れのまとめ役。灰褐色の羽織、白い斑の髪）
  kawara: { cloth: [0.33, 0.45, 0.62], dark: [1.2, 1.35, 1.6], hair: [[0.05, 0.05, 0.06], [0.3, 0.3, 0.34]], skin: [0.97, 0.88, 0.8], build: [1.03, 1.0, 1.03] },
  muku: { key: 0.48, cloth: [-0.4, 0.42, 0.72], dark: [1.4, 1.25, 1.1], hair: [[0.45, 0.45, 0.48], [1.25, 1.25, 1.3]], skin: [0.97, 0.9, 0.82], build: [1.02, 1.04, 1.02] },
  tsubame: { key: 0.48, cloth: [0.16, 0.9, 0.6], dark: [1.0, 1.3, 2.3], skin: [1.02, 0.95, 0.9], build: [0.96, 1.05, 0.95] },
  wakashu: { cloth: [0.79, 0.7, 0.8], dark: [1.5, 1.4, 1.8], hair: [[0.12, 0.06, 0.03], [0.5, 0.28, 0.14]], skin: [1.02, 0.93, 0.85], build: [0.95, 0.97, 0.95], props: 'matoi', sz: 0.55 },
  matoi: { cloth: [0.7, 0.9, 0.55], dark: [1.0, 1.1, 2.0], hair: [[0.5, 0.5, 0.52], [1.3, 1.3, 1.35]], skin: [0.93, 0.83, 0.72], build: [1.12, 1.08, 1.12], props: 'matoi', sz: 1 },
  // ステージ5（docs/78 §37）：影（無風の連れ。灰が沈んだ見た目）、無風の最後の姿（色の抜けた白い襷＝師の形見。明るく冷たい）、阿吽（赤と青の対）
  kage: { cloth: [0.62, 0.5, 0.55], dark: [0.8, 0.85, 1.0], hair: [[0.01, 0.01, 0.014], [0.1, 0.1, 0.13]], skin: [0.78, 0.8, 0.88], build: [1.0, 1.0, 1.0] },
  kageB: { cloth: [0.58, 0.45, 0.45], dark: [0.7, 0.75, 0.95], hair: [[0.01, 0.01, 0.014], [0.08, 0.08, 0.1]], skin: [0.74, 0.76, 0.86], build: [1.04, 0.98, 1.04] },
  mufu5: { cloth: [0.55, 0.5, 1.15], dark: [1.3, 1.35, 1.6], hair: [[0.2, 0.2, 0.22], [0.9, 0.9, 0.95]], skin: [0.98, 0.95, 0.95], build: [1.0, 1.03, 1.0] },
  agyo: { cloth: [-0.01, 1.05, 0.9], dark: [1.8, 1.0, 0.9], hair: [[0.015, 0.01, 0.01], [0.15, 0.1, 0.1]], skin: [1.0, 0.88, 0.8], build: [1.1, 1.0, 1.1] },
  ungyo: { cloth: [0.62, 0.8, 0.8], dark: [0.9, 1.2, 1.9], hair: [[0.01, 0.01, 0.02], [0.1, 0.12, 0.2]], skin: [1.0, 0.94, 0.9], build: [0.95, 1.04, 0.95] },
};
const LK_GLSL = `
uniform vec3 uLkCloth, uLkDark, uLkHairA, uLkHairB, uLkSkin; uniform float uLkHairW, uLkKey;   // uLkKey＝服の色相の基準（0＝定速会の赤い羽織。猫足の青緑は 0.48。docs/78 §40：猫足の土台では基準が赤のままだと服の差分が当たらない）
vec3 lkHsv(vec3 c){ vec4 K = vec4(0., -1./3., 2./3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y)/(6.*d + 1e-10)), d/(q.x + 1e-10), q.x); }
vec3 lkRgb(vec3 c){ vec3 p = abs(fract(c.xxx + vec3(1., 2./3., 1./3.))*6. - 3.); return c.z*mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
vec3 lookTint(vec3 b, float k, vec3 vc, float ol){
  if (k < .5) {
    vec3 h = lkHsv(b); float dh = abs(fract(h.x - uLkKey + .5) - .5);
    float body = ol > .5 ? 1. : 1. - smoothstep(.05, .14, length(vc - vec3(1.)));   // 小物（杖の巻き布）は頂点色が白でない＝触らない
    float w = (1. - smoothstep(.045, .11, dh))*smoothstep(.16, .32, h.y)*smoothstep(.1, .26, h.z)*body;
    vec3 t = lkRgb(vec3(fract(h.x + uLkCloth.x), clamp(h.y*uLkCloth.y, 0., 1.), h.z*uLkCloth.z));
    float dk = (1. - smoothstep(.18, .34, h.z))*(1. - w)*body*(1. - ol);
    return mix(b, t, w)*mix(vec3(1.), uLkDark, dk);
  }
  if (k < 2.5) return b*uLkSkin;
  if (k < 3.5 && uLkHairW > .001) { float l = dot(b, vec3(.3, .55, .15)); return mix(b, mix(uLkHairA, uLkHairB, clamp(l/.2, 0., 1.)), uLkHairW); }
  return b;
}`;
const LK_CALL = 'vec3 base = tx.rgb*uColor*vCol.rgb;';
let lkWarned = false;
function lookPatch(m) {   // 相手の本体・線の材質へ：base の直後に見た目の差分を掛ける（uniform は own に入れてある）。シェーダーの形が変わっていたら何もしない
  const src = m.fragmentShader; if (typeof src !== 'string' || !src.includes(LK_CALL)) { if (!lkWarned) { lkWarned = true; console.info('[chars] 見た目の差分：シェーダーの該当行が見つからない（差分なしで描く）'); } return m; }
  m.fragmentShader = LK_GLSL + src.replace(LK_CALL, LK_CALL + '\n  base = lookTint(base, floor(vKind + .5), vCol.rgb, uOutline);'); m.needsUpdate = true; return m;
}
const lookUniforms = () => ({ uLkCloth: { value: new THREE.Vector3(0, 1, 1) }, uLkDark: { value: new THREE.Vector3(1, 1, 1) }, uLkHairA: { value: new THREE.Vector3() }, uLkHairB: { value: new THREE.Vector3() }, uLkHairW: { value: 0 }, uLkKey: { value: 0 }, uLkSkin: { value: new THREE.Vector3(1, 1, 1) } });

// 場面の光へ合わせる（nagi_stage.js と同じ式。MU＝mat.js の U）
export function fitEnv(MU) {
  const sh = (c, k) => new THREE.Color(c.r * k[0], c.g * k[1], c.b * k[2]);
  ENV.sunDir.copy(MU.uSunDir.value);
  const amb = new THREE.Color().copy(MU.uSkyCol.value).lerp(MU.uGndCol.value, 0.5).add(sh(MU.uWarmCol.value, [0.12, 0.12, 0.12]));
  ENV.shadeCol.copy(amb).multiplyScalar(1.25); ENV.deepCol.copy(amb).multiplyScalar(0.85);
  ENV.sunCol.copy(sh(MU.uSunCol.value, [0.55, 0.55, 0.6])); ENV.rimCol.copy(sh(MU.uSunCol.value, [1.0, 1.0, 1.1]));
  ENV.bounceCol.copy(sh(MU.uWarmCol.value, [0.9, 1.0, 1.0])); ENV.lineCol.copy(amb).multiplyScalar(0.55);
}

// ───────── 小物（lab_char/lab.js の写し）─────────
function loft(rings, closed) {
  const n = rings[0].length, pos = [], idx = []; rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  if (closed) { const c0 = pos.length / 3; let m = V(0, 0, 0); rings[0].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c0, j, (j + 1) % n);
    const c1 = c0 + 1, L = rings.length - 1; m = V(0, 0, 0); rings[L].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c1, L * n + (j + 1) % n, L * n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// 板（docs/98 Q）：上面＝黒い滑り止め、側面＝楓の合板の縁、裏＝色の板と帯、金具＝台座・ハンガー・車軸・ブッシュ、車輪＝角の丸いウレタンと芯。
//   面は x＝0 に必ず頂点の列を置く（splitBoard は x＝0 を跨ぐ三角形を捨てて二つに割る）。三角形は約 0.8k（前の 10 角の筒は約 0.7k、日の当たる一面だけが白い帯に光った）
function buildBoard(s, cm, deckCol, stripeCol) {
  const g = new THREE.Group(), geos = [], T0 = 0.113 * s, TH = 0.011 * s, HB = 0.1075 * s, X0 = 0.30 * s, XE = 0.12 * s;
  const col = (geo, hex, kd = 6) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } const o = new THREE.BufferGeometry(); o.setAttribute('position', geo.attributes.position); o.setAttribute('normal', geo.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); o.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(kd), 1)); geos.push(o); };
  const NE = 5, xs = []; for (let k = NE; k >= 1; k--) xs.push(-(X0 + XE * Math.sin(k / NE * Math.PI / 2))); for (let k = 0; k <= 6; k++) xs.push(-X0 + k * X0 / 3); for (let k = 1; k <= NE; k++) xs.push(X0 + XE * Math.sin(k / NE * Math.PI / 2));
  const ef = (x) => Math.max(0, Math.abs(x) - X0) / XE, wOf = (x) => HB * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, ef(x)), 2.2))), yOf = (x, v) => T0 + ef(x) * ef(x) * 0.05 * s + 0.004 * s * v * v;
  const grid = (vs, fn, flip) => { const pos = [], idx = [], nv = vs.length; for (const x of xs) for (const v of vs) { const p = fn(x, v); pos.push(p[0], p[1], p[2]); }
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j, b = a + 1, c = a + nv, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); return q; };
  col(grid([-1, -0.5, 0, 0.5, 1], (x, v) => [x, yOf(x, v), v * wOf(x)], true), 0x15151a);                         // 滑り止め（黒）
  col(grid([-1, 0, 1], (x, v) => [x, yOf(x, v) - TH, v * wOf(x)], false), deckCol);                                  // 裏（色の板）
  for (const sd of [1, -1]) col(grid([0, 1, 2], (x, r) => { const w = wOf(x), y = yOf(x, 1); return [x, y - TH * r / 2, sd * (w + (r === 1 ? 0.0022 * s * Math.min(1, w / HB * 3) : 0))]; }, sd > 0), 0xc9a275, 8);   // 縁も kind 8（板の灯：遊びの画は板を上から見るので、裏の帯だけでは見えない）   // 楓の合板の縁（角を丸く膨らませる）
  { const bx = [-0.06 * s, 0, 0.06 * s], pos = [], idx = []; for (const x of bx) for (const v of [-1, 0, 1]) pos.push(x, yOf(x, v) - TH - 0.0009 * s, v * wOf(x) * 0.999);   // 裏の帯
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); col(q, stripeCol != null ? stripeCol : deckCol === 0x23203a ? 0xf4c21e : 0xf0604f, 8); }   // 帯は kind 8（板の灯。shade.js の uBoard、docs/100 §6.3）
  const nDeck = geos.length, metal = 0xaeb2bd, plate = 0x5f626d, bush = stripeCol != null ? stripeCol : 0xf08a2a, AY = 0.03 * s;
  for (const x of [-0.27, 0.27]) { const X = x * s;
    { const q = new THREE.BoxGeometry(0.075 * s, 0.007 * s, 0.056 * s); q.translate(X, T0 - TH - 0.0035 * s, 0); col(q, plate); }                                   // 台座
    { const q = new THREE.BoxGeometry(0.026 * s, 1, 1), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const top = P.getY(i) > 0; P.setY(i, top ? 0.072 * s : AY - 0.006 * s); P.setZ(i, Math.sign(P.getZ(i)) * (top ? 0.028 : 0.082) * s); }   // ハンガー（下へ広がる台形）
      q.translate(X, 0, 0); q.computeVertexNormals(); col(q, metal); }
    { const q = new THREE.CylinderGeometry(0.0045 * s, 0.0045 * s, 0.205 * s, 6); q.rotateX(Math.PI / 2); q.translate(X, AY, 0); col(q, 0x8c909a); }                  // 車軸
    { const q = new THREE.CylinderGeometry(0.013 * s, 0.013 * s, 0.014 * s, 8); q.translate(X, 0.081 * s, 0); col(q, bush); }                                       // ブッシュ
    for (const z of [-0.085, 0.085]) { const R = 0.03 * s, W = 0.0165 * s, pr = [[0.011, -1], [0.025, -1], [0.03, -0.55], [0.03, 0.55], [0.025, 1], [0.011, 1]].map(([r, y]) => new THREE.Vector2(r / 0.03 * R, y * W));
      const q = new THREE.LatheGeometry(pr, 8); q.rotateX(Math.PI / 2); q.translate(X, AY, z * s); col(q, 0xeee5d4);                                                // ウレタンの車輪
      const cg = new THREE.CircleGeometry(0.0112 * s, 8); cg.translate(0, 0, W * 0.98); if (z < 0) cg.rotateY(Math.PI); cg.translate(X, AY, z * s); col(cg, 0x2c2c34);   // 外側の芯（軸受け）
    } }
  const m = new THREE.Mesh(mergeGeometries(geos, false), cm({ vertexColors: true, name: 'board' }));   // 線の殻は板の本体（滑り止め・縁・裏）だけ。金具と車輪は小さく、殻は三角形を倍にするだけ
  g.add(m, outlineOf(new THREE.Mesh(mergeGeometries(geos.slice(0, nDeck), false), m.material), m.material, 0.002)); return g;
}
const RIM_HOT = new THREE.Color(4.2, 3.6, 3.0);   // 強めた縁の光の行き先（白に近い暖色。HDR）
const PONCHO_WIND = 15;   // 合羽が受ける向かい風（乗り物の座標の +z への加速度）
const LOD_D = 3.4, _lp = V();   // 本体の簡略版へ替える、カメラからの距離（m）。相手だけに使う（主人公は寄りの画が多く、常に本体。docs/89 R-2）
// 体の押し合い（docs/89 R-3）：二人の足元の距離が SEP 未満になったら、見た目だけ横（乗り物の x）へ半分ずつずらす（規則の位置＝root は動かさない）。mv（跳びの高さの組）へ足すので毎コマ作り直され、積み上がらない
const LIVE = new Set(), SEP = 0.55, _sa = V(), _sq = new THREE.Quaternion();
function sepApply(C, dt) {
  const a = C.root; let want = 0;
  if (a.visible && !C.broken && !C.disposed) for (const o of LIVE) { if (o === C || o.disposed || o.broken || !o.root.visible || o.root.parent !== a.parent) continue;
    const dx = a.position.x - o.root.position.x, dz = a.position.z - o.root.position.z; if (Math.abs(dz) >= SEP) continue;
    const need = Math.sqrt(SEP * SEP - dz * dz) - Math.abs(dx); if (need <= 0) continue;
    want += (Math.abs(dx) > 1e-3 ? Math.sign(dx) : (C.isHero ? -1 : 1)) * need * 0.5; }
  C.sep = (C.sep || 0) + (want - (C.sep || 0)) * (1 - Math.exp(-Math.max(dt, 0) * 16));   // 急に跳ばない（約 0.06 秒でなじむ）
  if (Math.abs(C.sep) < 1e-4) return;
  _sa.set(C.sep, 0, 0).applyQuaternion(_sq.copy(a.quaternion).invert()); if (C.mir.scale.x < 0) _sa.x = -_sa.x;
  C.mv.position.x += _sa.x; C.mv.position.z += _sa.z; }
const _t = V(), _s = V(), _u = V(), _w = V(), _p = V(), _dw = V(), _fr = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
class Streamer {   // lab.js の写し（ポニーテールの房）
  constructor(o) { Object.assign(this, { n: 14, len: 1.2, w0: 0.1, w1: 0.14, th: 0.012, sides: 8, wind: 50, grav: 9, flutter: 0.8, phase: 0, taper: 0, lift: 0.0 }, o);
    this.p = []; this.v = []; for (let i = 0; i <= this.n; i++) { this.p.push(V(0, 0, i * this.len / this.n)); this.v.push(V(0, 0, 0)); } this.init = false;
    const nv = (this.n + 1) * this.sides, idx = []; for (let i = 0; i < this.n; i++) for (let j = 0; j < this.sides; j++) { const a = i * this.sides + j, b = i * this.sides + (j + 1) % this.sides, c = a + this.sides, d = b + this.sides; idx.push(a, b, c, b, d, c); }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.line = outlineOf(this.mesh, this.mat, this.lw || 0.002); this.group = new THREE.Group(); this.group.add(this.mesh, this.line); }
  step(dt, anchor, t) {
    const seg = this.len / this.n, p = this.p, v = this.v;
    if (!this.init) { this.init = true; this.last = null; for (let i = 0; i <= this.n; i++) { p[i].set(anchor.x, anchor.y - i * seg * 0.2, anchor.z + i * seg * 0.95); v[i].copy(p[i]); } }
    if (this.follow && this.last) { _u.subVectors(anchor, this.last); for (let i = 1; i <= this.n; i++) { const k = this.follow * (1 - 0.6 * i / this.n); p[i].addScaledVector(_u, k); v[i].addScaledVector(_u, k); } }
    this.last = (this.last || V()).copy(anchor); p[0].copy(anchor);
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub && dt > 0; s++) {
      for (let i = 1; i <= this.n; i++) { const u = i / this.n, ph = t * 8 - u * 4.6 + this.phase, fl = this.flutter * u;
        const ax = Math.sin(ph) * 30 * fl + Math.sin(ph * 0.43 + 1.3) * 12 * fl, ay = -this.grav + this.lift + Math.cos(ph * 0.8 + this.phase) * 20 * fl, k = Math.pow(0.12, h);
        const x = p[i].x, y = p[i].y, z = p[i].z; p[i].x += (x - v[i].x) * k + ax * h * h; p[i].y += (y - v[i].y) * k + ay * h * h; p[i].z += (z - v[i].z) * k + this.wind * h * h; v[i].set(x, y, z); }
      for (let it = 0; it < 3; it++) for (let i = 1; i <= this.n; i++) { const d = _t.subVectors(p[i], p[i - 1]), l = d.length() || 1e-6; p[i].addScaledVector(d, -(l - seg) / l); if (i < this.n && i > 1) { p[i].x += ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x) * 0.3; p[i].y += ((p[i - 1].y + p[i + 1].y) / 2 - p[i].y) * 0.3; p[i].z += ((p[i - 1].z + p[i + 1].z) / 2 - p[i].z) * 0.3; } if (p[i].y < 0.02) p[i].y = 0.02; }
    }
    this.build();
  }
  build() {
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, p = this.p, S = this.sides; let side = _s.set(1, 0, 0);
    for (let i = 0; i <= this.n; i++) { const u = i / this.n, tg = _t.subVectors(p[Math.min(this.n, i + 1)], p[Math.max(0, i - 1)]).normalize();
      const up = _u.set(Math.sin(u * 2.2 + this.phase) * 0.5, 1, 0).normalize(); side = _s.crossVectors(tg, up).normalize(); const wd = _w.crossVectors(side, tg).normalize();
      let w = (this.w0 + (this.w1 - this.w0) * u) * 0.5; if (this.taper) w *= Math.pow(Math.max(0, 1 - u), this.taper) * (u < 0.12 ? 0.55 + u / 0.12 * 0.45 : 1); const th = this.round ? w : this.th * 0.5 * (i === this.n ? 0.5 : 1) * (this.taper ? w / ((this.w0 + (this.w1 - this.w0) * u) * 0.5) : 1);
      for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), k = i * S + j;
        P.setXYZ(k, p[i].x + wd.x * c * w + side.x * sn * th, p[i].y + wd.y * c * w + side.y * sn * th, p[i].z + wd.z * c * w + side.z * sn * th);
        let nx = wd.x * c * th + side.x * sn * w, ny = wd.y * c * th + side.y * sn * w, nz = wd.z * c * th + side.z * sn * w, l = Math.hypot(nx, ny, nz);
        if (l < 1e-9) { nx = wd.x * c + side.x * sn; ny = wd.y * c + side.y * sn; nz = wd.z * c + side.z * sn; l = Math.hypot(nx, ny, nz) || 1; }   // 先細りの先端（幅 0・厚み 0）は法線が 0 になり、シェーダの normalize で NaN（docs/89 R-1）。輪の向きで代える
        N.setXYZ(k, nx / l, ny / l, nz / l); } }
    P.needsUpdate = true; N.needsUpdate = true;
  }
}

// 相手の名前の対応：combat.js は両者に同じ名前を送る（ride／ready／block）。相手は棒の型（e_*）を使う
// 役ごと：定速会＝棒の型（e_*・tell_*・strike_*）、猫足＝neko_*（半拍ずれの溜め）、無風＝mufu_*（ナギ自身の型を鏡に）。よろけ・立ち直り・崩れ・倒れは共通
const MAPS = { teisoku: { ride: 'e_ride', ready: 'e_ready', block: 'e_block' }, neko: { ride: 'neko_ride', ready: 'e_ready', block: 'e_block' }, mufu: { ride: 'mufu_ride', ready: 'e_ready', block: 'block' } };
const mapName = (role, name) => { const rv = rivalName(role, name); if (rv) return rv; const M = MAPS[role] || MAPS.teisoku; if (M[name]) return M[name]; if (role !== 'teisoku' && /^(tell_|strike_)/.test(name)) return role + '_' + name; return name; };
const HOLD = /^(break|down|fall|win|stagger\w*|cut_[ab]|e_ready|k_struck|k_arch|k_issen\w*|k_cut_\w+|k_lie)$/;   // 終わっても待機へ戻さない動作（最後の形で止まる）
const FIT = /^(neko_|mufu_)?(tell_|strike_)|^(stagger\w*|e_ready|down)$|^k_/;   // 予兆・打ち・よろけは、combat.js が渡す長さに合わせて伸縮する（予兆の長さ＝読みの時間を画と一致させる）

// 読み込み（docs/76 §6-2 の返済）：写しを順に試し（各 2 回まで、1 回 70 秒で見切る）、全部だめなら単純な代役（makeStandIn）で遊べるようにする。

// ── 倒れの口（docs/79 §5.4-3、docs/78 §11）：体を板から離して転がす（C.ext.tq＝体の中心まわりの回転、C.ext.toff＝ずらし）、板を割る（C.breakBoard）、光へ溶かす（C.ext.glow・C.ext.shrink）──
// 板の半分：一枚に束ねた板の三角形を、重心の x の正負で二つに分ける（割れ目は板の真ん中の輪。真ん中をまたぐ帯の模様は捨てる）。割れた後は乗り物の座標（parent）の中で、跳ねて転がる
function splitBoard(board, parent, s) {
  const src = board.children[0], g = src.geometry, P = g.attributes.position, halves = [];
  for (const sg of [1, -1]) { const keep = [];
    for (let i = 0; i < P.count; i += 3) { const x0 = P.getX(i), x1 = P.getX(i + 1), x2 = P.getX(i + 2); if (Math.min(x0, x1, x2) < -1e-4 && Math.max(x0, x1, x2) > 1e-4) continue; if ((x0 + x1 + x2) * sg > 0) keep.push(i, i + 1, i + 2); }
    const hg = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) { const a = g.attributes[n], arr = new Float32Array(keep.length * a.itemSize); keep.forEach((vi, k) => { for (let c = 0; c < a.itemSize; c++) arr[k * a.itemSize + c] = a.array[vi * a.itemSize + c]; }); hg.setAttribute(n, new THREE.BufferAttribute(arr, a.itemSize)); }
    hg.translate(-sg * 0.21 * s, -0.1 * s, 0);   // 半分の重心を原点へ（重心まわりに回す）
    const m = new THREE.Mesh(hg, src.material); m.frustumCulled = false; m.visible = false; parent.add(m); halves.push({ m, sg, v: new THREE.Vector3(), w: new THREE.Vector3(), on: false }); }
  return halves;
}
// 当たりの輪郭の光（手応えの第 2 段、docs/101 §10）：k の強さの縁の光を n コマ（1〜2）。dir＝当たりの来た向き（世界、単位）。C.update の終わりで 1 コマずつ数える（止めの中も 1 コマずつ減る）。
//   体の面は塗らない（旧の uFlash の足し算は体の陰影を消して、明るい背景で透けて見えた。docs/98 W）。2 コマ目は半分
function hitRimKit(C, own) { const hw = { k: 0, n: 0, n0: 0, on: false, d: null };
  C.hitRim = (k, n, dir) => { if (hw.n > 0 && hw.k > k) return; hw.k = k; hw.n = hw.n0 = Math.max(1, n || 1); hw.d = dir ? dir.clone().normalize() : null; };
  C.whiteTick = () => { const u = own && own.uHit; if (!u || !u.value) return;
    if (hw.n > 0) { const i = hw.n0 - hw.n; hw.n--; const d = hw.d; u.value.set(d ? d.x : 0, d ? d.y : 1, d ? d.z : 0, hw.k * (i === 0 ? 1 : 0.5)); hw.on = true; }
    else if (hw.on) { hw.on = false; u.value.w = 0; } }; }
function fallKit(C, parent, board, rr, s, own) {
  const X = C.ext; X.tq = null; X.toff = new THREE.Vector3(); X.glow = 0; X.shrink = 0;
  let halves = null; const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _qi = new THREE.Quaternion(), pInv = new THREE.Matrix4(), _s = new THREE.Vector3(), _pv = new THREE.Vector3();
  C.breakBoard = (vel) => { if (C.broken) return; C.broken = true; if (!halves) halves = C.halves = splitBoard(board, parent, s); board.updateMatrixWorld(true); pInv.copy(parent.matrixWorld).invert();
    for (const h of halves) { h.on = true; h.m.visible = true; _v.set(h.sg * 0.21 * s, 0.1 * s, 0).applyMatrix4(board.matrixWorld).applyMatrix4(pInv); h.m.position.copy(_v);
      board.getWorldQuaternion(_q); parent.getWorldQuaternion(_qi); h.m.quaternion.copy(_qi.invert().multiply(_q)); h.m.scale.set(C.mir.scale.x < 0 ? -1 : 1, 1, 1);
      const out = _v.set(h.sg, 0, 0).applyQuaternion(h.m.quaternion); h.v.set(out.x * 1.6 + (vel ? vel.x : 0) + (Math.random() - 0.5) * 0.8, 2.6 + Math.random() * 1.2, out.z * 1.6 + (vel ? vel.z : 0)); h.w.set(h.sg * (5 + Math.random() * 4), 3 * h.sg, (Math.random() - 0.5) * 9); }
    board.visible = false; return halves.map((h) => h.m.position); };
  C.fallTick = (dt, drift) => { looseTick(dt, drift);   // drift：路面に落ちた物が流れの後ろへ置いていかれる速さ（乗り物の座標の +z、m/秒）
    if (halves) for (const h of halves) { if (!h.on) continue; h.v.y -= 12 * dt; h.m.position.addScaledVector(h.v, dt); const fl = 0.035 * s + floorY(h.m.position.z);
      if (h.m.position.y < fl) { h.m.position.y = fl; if (h.v.y < -0.6) { h.v.y = -h.v.y * 0.38; h.w.multiplyScalar(0.6); h.hit = true; } else h.v.y = 0; h.v.x *= 0.9; h.v.z += ((drift || 0) - h.v.z) * Math.min(1, dt * 3.5); }
      h.m.rotation.x += h.w.x * dt; h.m.rotation.y += h.w.y * dt; h.m.rotation.z += h.w.z * dt; if (h.m.position.z > 60) { h.on = false; h.m.visible = false; } }
    if (own && own.uFlash && X.glow > 0) own.uFlash.value.setRGB(1.3 * X.glow, 0.95 * X.glow, 0.55 * X.glow); };
  C.applyFall = (mv, pc) => { if (X.tq) { mv.quaternion.copy(X.tq); _pv.set(0, pc, 0); mv.position.copy(X.toff).add(_pv).sub(_v.copy(_pv).applyQuaternion(X.tq)); } const k = 1 - X.shrink; if (X.shrink > 0 || mv.scale.x !== 1) { mv.scale.setScalar(Math.max(0.001, k)); if (X.shrink > 0) mv.position.y += pc * X.shrink * 0.6; } };
  // 板を体から外す（主人公が斬られて投げ出される時。割らない）：板の写しを乗り物の座標へ置き、車輪で転がって離れていく。vel＝乗り物の座標の速さ
  let loose = null;
  C.looseG = () => (loose && loose.on ? loose.g : null);   // 検査の道具が外れた板を読む口
  C.looseBoard = (vel) => { if (C.broken || (loose && loose.on)) return; if (!loose) { const g = board.clone(true); g.traverse((x) => { x.frustumCulled = false; }); parent.add(g); loose = { g, v: new THREE.Vector3(), on: false, w: 0 }; }
    board.updateMatrixWorld(true); pInv.copy(parent.matrixWorld).invert(); loose.g.matrix.multiplyMatrices(pInv, board.matrixWorld); loose.g.matrix.decompose(loose.g.position, loose.g.quaternion, loose.g.scale);
    loose.v.copy(vel); loose.w = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2); loose.on = true; loose.g.visible = true; board.visible = false; return loose.g; };
  // 外れた板・割れた板の床：路面の高さ（高低差のあるステージ＝S6・S7・飆。倒れた体と同じく地形の TRN.rel を見る。地形の無い S1〜S5 は 0＝前のまま。docs/160 §13）
  const FLOOR_OFF = (() => { try { const q = window.RIDE && window.RIDE.query; return !!(q && q.get('boardfloor') === '0'); } catch (e) { return false; } })();   // ?boardfloor=0：前の形（床は 0。比べる用）
  const floorY = (z) => { const T = window.RIDE && window.RIDE.terrain; if (FLOOR_OFF || !T || !T.on || !T.rel || T.rideZ == null) return 0; const v = T.rel(T.rideZ + z); return isFinite(v) ? v : 0; };
  const looseTick = (dt, drift) => { if (!loose || !loose.on) return; const g = loose.g; loose.v.y -= 12 * dt; g.position.addScaledVector(loose.v, dt); const gy = floorY(g.position.z), onG = g.position.y <= gy; if (onG) { g.position.y = gy; loose.v.y = loose.v.y < -0.8 ? -loose.v.y * 0.3 : 0; g.quaternion.slerp(_q.setFromAxisAngle(_s.set(0, 1, 0), 2 * Math.atan2(g.quaternion.y, g.quaternion.w)), Math.min(1, dt * 14)); }   // 着いたら車輪で立つ（傾きを戻す）
    g.rotateOnWorldAxis(_s.set(0, 1, 0), loose.w * dt); loose.w *= Math.exp(-dt * 1.2); loose.v.x *= Math.exp(-dt * 0.5);
    if (drift > 0) { if (onG) loose.v.z += (drift - loose.v.z) * Math.min(1, dt * 0.7); if (g.position.z > 80) { loose.on = false; g.visible = false; } }   // 倒された相手の板（docs/78 §25）：転がる抵抗で路面に対して減速し、流れの後ろへ置いていかれる
    else loose.v.z *= Math.exp(-dt * 0.5); };
  C.revive = () => { C.broken = false; board.visible = true; if (loose) { loose.on = false; loose.g.visible = false; } if (halves) for (const h of halves) { h.on = false; h.m.visible = false; } X.tq = null; X.toff.set(0, 0, 0); X.glow = 0; X.shrink = 0; C.mv.scale.setScalar(1); C.root.visible = true; if (own && own.uFlash) own.uFlash.value.setRGB(0, 0, 0); };
  C.disposeFall = () => { if (loose) { parent.remove(loose.g); loose = null; } if (halves) for (const h of halves) { parent.remove(h.m); h.m.geometry.dispose(); } halves = null; };
}
// 進み具合は R.bus.emit('load', { who, p（0〜1）, state: 'fetch'|'retry'|'mirror'|'standin'|'done', url }) で出す（表示は UI 担当。無ければ main.js の仮表示）
export const VRM_MIRRORS = {
  B: [VRM_URLS.B], A: [VRM_URLS.A], C: [VRM_URLS.C],   // 外の写しへは行かない（docs/78 §47）。読めなければ代役
};
const say = (d) => { try { const R = window.RIDE; if (R && R.bus) R.bus.emit('load', d); } catch (e) { /* 表示が無くても読み込みは続ける */ } };
const _be = new THREE.Euler(), _bq = new THREE.Quaternion(), _by = new THREE.Vector3(0, 1, 0), _bx = new THREE.Vector3(1, 0, 0);
// 板の置き方（docs/81 §3、docs/78 §23）：板 ＝ 横回し（姿勢の by＋技の spin。鉛直の軸、板の中心）× 持ち上げ（吸い付き・技の lift）× 吸い付きの傾き（板の面の中心のまわり）
//   × 姿勢の傾き（車輪の接地点のまわり＝路面に埋めない）× フリップ（板の長い軸＝板の厚みの中ほど 0.085 のまわり。旧は路面の高さの軸で回り、板が 0.1 の円を描いて飛んだ）。
//   技の板（trk）がある間は、present.js の ext.bspin・bf・bjy を使わない（技の板は motion.js の型が持つ。同じ弾きでも状況で技が変わる）
const _bm = new THREE.Matrix4(), _bm2 = new THREE.Matrix4(), _bv = new THREE.Vector3(), _bs = new THREE.Vector3(), _bqq = new THREE.Quaternion();
const _slM = new THREE.Matrix4(), _slA = new THREE.Vector3();
function placeBoard(board, rig, X, trk, s, vib, rr) {
  const B = rig.board, spin = trk ? trk.spin : X.bspin, flip = trk ? trk.flip : X.bf, bjy = trk ? 0 : X.bjy, fc = 0.085 * s;
  const T = (x, y, z) => _bm2.makeTranslation(x, y, z);
  _bm.makeRotationAxis(_by, (X.by || 0) + spin).multiply(T(0, B.lift * s + bjy + (vib || 0), 0));
  _bm.multiply(T(0, B.deck, 0)).multiply(_bm2.makeRotationZ(B.gp)).multiply(T(0, -B.deck, 0));
  _bm.multiply(T(B.pvx, 0, 0)).multiply(_bm2.makeRotationFromEuler(_be.set(B.roll, 0, B.pitch, 'ZXY'))).multiply(T(-B.pvx, 0, 0));
  if (flip) _bm.multiply(T(0, fc, 0)).multiply(_bm2.makeRotationX(flip)).multiply(T(0, -fc, 0));
  if (X.slope && rr) { _slA.set(1, 0, 0).transformDirection(_slM.copy(rr.matrixWorld).invert()); _bm.premultiply(_slM.makeRotationAxis(_slA, X.slope)); }   // 高低差（docs/137 §2.4）：板を道の勾配へ（世界の横の軸のまわり。体は鉛直のまま）。高さの無いステージでは X.slope が無い
  _bm.decompose(board.position, board.quaternion, _bs);
}
// 板の細かい揺れ（滑走の路面）：路面の継ぎ目を前輪・後輪が順に拾う小さな突き上げ（0.6〜0.9 秒ごと、前後の差 0.077 秒＝軸間 0.54m÷7m/秒）と、ざらつきの細かい揺れ（±1.5mm）。
//   体は膝で吸う（足は板に付いたまま＝足の目標は動かさない。画で板だけがわずかに震える）。宙・技の間は出さない
function boardVibe(v, dt, on, s) { v.t += dt; if (v.t > v.next || !v.next) { v.t = 0; v.next = 0.6 + Math.random() * 0.3; }
  if (!on) return 0; const bump = (t) => t > 0 && t < 0.07 ? Math.sin(Math.PI * t / 0.07) : 0; v.ph += dt * 47;
  return s * (0.004 * (bump(v.t) + 0.7 * bump(v.t - 0.077)) + 0.0015 * Math.sin(v.ph) * Math.sin(v.ph * 0.37)); }
// 技の板の時計（docs/81 §4）：型（ANIMS の board）が持つ板の動き。動作を途中で切り替えても、技の板は自分の終わり（boardEnd）まで回り切る（present.js の板の回転へ跳ばない）
function trkStart(C, n, rate) { const d = ANIMS[n]; if (d && d.board) C._trk = { fn: d.board, k: 0, dur: d.dur, rate, end: d.boardEnd || 1 }; else if (C._trk && C._trk.k >= C._trk.end) C._trk = null; }
function trkStep(C, dt) { const T = C._trk; if (!T) return null; T.k += dt * T.rate / T.dur; if (T.k >= T.end) { C._trk = null; return null; } return T.fn(T.k); }
function boardStep(C, rig, dt, s) { const X = C.ext, tr = trkStep(C, dt); rig.ext.trk = tr; rig.ext.jyAll = X.jy || 0; C._tr = tr;
  C._vib = C._vib || { t: 0, ph: 0 }; return tr; }
function boardPlace(C, rig, dt, s) { const X = C.ext, tr = C._tr, onGround = !tr && (C.mv.position.y < 0.02 * s) && !X.flip && Math.abs(X.bspin || 0) < 1e-3 && !X.bf;
  if (C.seamHit) { C.seamHit = false; C._vib.t = 0; C._vib.next = 9; }   // 路面の継ぎ目を越えた（main.js が路面と同じ式で知らせる）＝その時刻に突き上げる。知らせが 9 秒無ければ前の通り 0.6〜0.9 秒ごと
  placeBoard(C.board, rig, X, tr, s, boardVibe(C._vib, dt, onGround && C.isHero, s), C.rr); }
export async function makeChar(o) {
  const who = o.role === 'hero' ? 'hero' : 'enemy', urls = (o.urls || [o.url]).filter(Boolean), Q = window.RIDE && window.RIDE.query;
  if (!(Q && Q.has('standin'))) {
    for (let ui = 0; ui < urls.length; ui++) for (let tr = 0; tr < (/^blob:/.test(urls[ui]) ? 1 : 2); tr++) {
      say({ who, p: 0, state: ui ? 'mirror' : tr ? 'retry' : 'fetch', url: urls[ui] });
      try {
        const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p)); if (o.role !== 'hero') loader.register(imgReuse);   // 相手の埋めた絵を人物ごとに解き直さない（docs/127 §8.18）。主人公は 1 度しか作らないので持たない（記憶を増やさない）
        if (SKIPTEX.on && !OLD_LOOK && !(o.role === 'hero' && ORIG)) { const rk = o.role === 'hero' ? 'hero' : (RIVALS[o.role] ? o.role : 'teisoku'); let man = null; try { man = await (await fetch(BODY_DIR + 'tex/' + VRM_OF(rk) + '/tex.json')).json(); } catch (e) { man = null; }
          loader.register(skipTexPlugin(man, WEAR_ON ? /Tops|Bottoms/i : null)); }   // docs/127：後で KTX2 に差し替える元の絵は読まない（vrm_skiptex.js）
        const gltf = await Promise.race([loader.loadAsync(urls[ui], (e) => { if (e && e.total) say({ who, p: e.loaded / e.total, state: 'fetch', url: urls[ui] }); }), new Promise((_, rej) => setTimeout(() => rej(new Error('70 秒で読み込めなかった')), 70000))]);
        if (!gltf.userData.vrm) throw new Error('VRM ではない');
        const C = await makeVRMChar(o, gltf); say({ who, p: 1, state: 'done', url: urls[ui] }); return C;
      } catch (e) { console.warn('[slice] 人物の読み込みに失敗（' + who + '、' + (ui + 1) + '番目の写し、' + (tr + 1) + '回目）：' + (e && e.message)); }
    }
  }
  say({ who, p: 1, state: 'standin' }); return makeStandIn(o);
}

// 番太の小物（眉・口髭・顎髭＝頭の骨に付けた 1 つの形、拍子木＝左手の骨に付けた 1 つの形）。体のメッシュには入れない（形を変えても作り替えのキャッシュと絵は同じ）。描画は小物 2 つ＋その線 2 つ（番太の時だけ）。
//   拍子木は第二形で捨てる（phaseUp → 乗り物の座標へ移して落ち、路面に置いていかれる）。モデルの座標（rr の局所）で作り、静止姿勢の骨の局所へ写す（frames＝模型 → 骨）。
function bantaProps(ctx) {
  const { s, rest, frames, cm, H, parent } = ctx, P = { on: false, hy: null, head: null, fall: null, t: 0 };
  const sph = (x, y, z, sx, sy, sz, rz = 0, rx = 0) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(sx * s, sy * s, sz * s); g.rotateZ(rz); g.rotateX(rx); g.translate(x * s, y * s, z * s); return g; };
  const bone = (n) => H.getRawBoneNode(n);
  { const HC = rest.head.clone().add(V(0, 0.075 * s, 0.012 * s)), at = (g) => g.translate(HC.x, HC.y, HC.z), gs = [];
    for (const sx of [-1, 1]) {
      gs.push(at(sph(sx * 0.04, 0.026, 0.108, 0.03, 0.0075, 0.009, sx * -0.12)));   // 白い太い眉（前髪の下から覗く）
      gs.push(at(sph(sx * 0.016, -0.069, 0.112, 0.024, 0.009, 0.01, sx * 0.2)), at(sph(sx * 0.037, -0.08, 0.108, 0.02, 0.008, 0.01, sx * 0.75)), at(sph(sx * 0.047, -0.098, 0.1, 0.012, 0.007, 0.009, sx * 1.2)));   // 垂れた口髭（八の字）
    }
    gs.push(at(sph(0, -0.112, 0.098, 0.014, 0.026, 0.011)));   // 顎の白い髭
    const g = mergeGeometries(gs.map((x) => { x.deleteAttribute('uv'); return x; }), false); g.applyMatrix4(frames.head); const mat = cm({ color: 0xe8e5de, name: 'banta_hair' }), me = new THREE.Mesh(g, mat); me.frustumCulled = false;
    const line = outlineOf(me, mat, 0.0011); const gr = new THREE.Group(); gr.add(me, line); bone('head').add(gr); P.head = gr; }
  { const hp = rest.leftHand.clone().add(V(0.072 * s, -0.03 * s, 0.012 * s)), gs = [];
    // 拍子木（docs/126 §1）：細い角棒 2 本を、握った手の所から V の字に開き、握りの端を結ぶ紐を輪にして垂らす。前は太い 2 本を重ねていて、遊ぶ距離では煉瓦 1 個に見えた。形は 1 つのまま（描く回数は増えない）
    const L = 0.25 * s, T = 0.024 * s, piv = V(hp.x, hp.y, hp.z - 0.055 * s);
    for (const sg of [-1, 1]) { const b = new THREE.BoxGeometry(T, T, L); b.deleteAttribute('uv'); b.translate(0, 0, L * 0.5 - 0.03 * s); b.rotateX(-sg * 0.21); b.translate(piv.x, piv.y + sg * 0.014 * s, piv.z); gs.push(b); }
    { const N = 10, R0 = 0.055 * s, w = 0.012 * s, cy = piv.y - R0, cz = piv.z - 0.03 * s, seg = 2 * R0 * Math.sin(Math.PI / N) * 1.15;   // 紐の輪：握りの端から下へ垂れる輪（細い箱 10 個）
      for (let i = 0; i < N; i++) { const am = 2 * Math.PI * (i + 0.5) / N, c = new THREE.BoxGeometry(w, w, seg); c.deleteAttribute('uv'); c.rotateX(-(am + Math.PI / 2)); c.translate(piv.x, cy + Math.sin(am) * R0, cz + Math.cos(am) * R0); gs.push(c); } }
    const g = mergeGeometries(gs, false); g.applyMatrix4(frames.leftHand); const mat = cm({ color: 0xa9835a, name: 'hyoshigi' }), me = new THREE.Mesh(g, mat); me.frustumCulled = false;
    const line = outlineOf(me, mat, 0.0012); const gr = new THREE.Group(); gr.add(me, line); bone('leftHand').add(gr); P.hy = gr; }
  P.on = true;
  P.drop = (drift) => { const g = P.hy; if (!g || P.fall) return; parent.attach(g); P.fall = { v: V((Math.random() - 0.3) * 0.8, 1.3, (Math.random() - 0.5) * 0.6), w: V(6 + Math.random() * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 8), t: 0, on: true }; g.visible = true; };
  P.step = (dt, drift) => { const F = P.fall; if (!F || !F.on) return; const g = P.hy; F.t += dt; F.v.y -= 13 * dt; g.position.addScaledVector(F.v, dt);
    if (g.position.y < 0.03 * s) { g.position.y = 0.03 * s; if (F.v.y < -0.7) { F.v.y = -F.v.y * 0.32; F.w.multiplyScalar(0.55); } else F.v.y = 0; F.v.x *= 0.9; F.v.z += ((drift || 0) - F.v.z) * Math.min(1, dt * 3); F.w.multiplyScalar(Math.exp(-dt * 2)); }
    g.rotateX(F.w.x * dt); g.rotateY(F.w.y * dt); g.rotateZ(F.w.z * dt); if (F.t > 4 || g.position.z > 30) { F.on = false; g.visible = false; } };
  P.reset = () => { if (P.fall && P.hy) { bone('leftHand').add(P.hy); P.hy.position.set(0, 0, 0); P.hy.quaternion.identity(); P.hy.scale.set(1, 1, 1); P.hy.visible = true; } P.fall = null; };
  P.dispose = () => { for (const g of [P.hy, P.head]) if (g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry && !x.userData.isLine) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } };
  return P;
}
// 招きの小物（額に上げた白い猫の面＝頭の骨に付けた 1 つの形、左手の鈴＝左手の骨に付けた 1 つの形）。構造は番太の小物と同じ（head・hy・reset・dispose。落とす物は無い）
function manekiProps(ctx) {
  const { s, rest, frames, cm, H } = ctx, P = { on: false, hy: null, head: null };
  const sph = (x, y, z, sx, sy, sz, rz = 0, rx = 0) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(sx * s, sy * s, sz * s); g.rotateZ(rz); g.rotateX(rx); g.translate(x * s, y * s, z * s); return g; };
  const bone = (n) => H.getRawBoneNode(n);
  // 猫の面（遠目でも猫と読めるように：白い面に朱の三角の耳と頬の印、黒の吊り目・鼻・ひげ。額の上に斜めに上げる。白・朱・黒の 3 色＝3 つの形。白だけ輪郭線）
  { const HC = rest.head.clone().add(V(0, 0.075 * s, 0.012 * s)), M = new THREE.Matrix4().makeTranslation(HC.x, HC.y + 0.118 * s, HC.z + 0.088 * s).multiply(new THREE.Matrix4().makeRotationX(-0.42)).multiply(new THREE.Matrix4().makeScale(1.15, 1.15, 1.15)),
      to = (g) => { g.deleteAttribute('uv'); g.applyMatrix4(M); return g; }, E = (x, y, z, sx, sy, sz, rz = 0) => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(sx * s, sy * s, sz * s); g.rotateZ(rz); g.translate(x * s, y * s, z * s); return to(g); },
      tri = (x, y, z, w, h, d, rz = 0) => { const g = new THREE.ConeGeometry(w * s, h * s, 3); g.rotateY(Math.PI / 2); g.scale(1, 1, d / w); g.rotateZ(rz); g.translate(x * s, y * s, z * s); return to(g); },
      white = [E(0, 0, 0, 0.098, 0.082, 0.016), E(0, -0.05, 0.002, 0.07, 0.04, 0.014)], red = [], blk = [];
    for (const sx of [-1, 1]) {
      red.push(tri(sx * 0.062, 0.1, -0.004, 0.05, 0.1, 0.012, sx * -0.3));                    // 耳（朱の三角、外へ少し開く）
      white.push(tri(sx * 0.062, 0.1, 0.004, 0.026, 0.056, 0.008, sx * -0.3));                // 耳の内側（白）
      red.push(E(sx * 0.062, -0.028, 0.017, 0.022, 0.014, 0.004, sx * 0.3));                   // 頬の朱の印
      blk.push(E(sx * 0.036, 0.016, 0.016, 0.03, 0.0085, 0.004, sx * -0.42));                  // 吊り目
      for (let k = 0; k < 3; k++) blk.push(E(sx * 0.115, -0.03 - k * 0.0145 + (k - 1) * 0.0, 0.012, 0.046, 0.0042, 0.004, sx * (0.16 - k * 0.16)));   // ひげ（面の外へ 3 本）
    }
    blk.push(E(0, -0.012, 0.017, 0.014, 0.01, 0.004)); blk.push(E(0, -0.042, 0.015, 0.016, 0.0036, 0.004));   // 鼻・口
    const gr = new THREE.Group(), mk = (gs, col, nm, line) => { const g = mergeGeometries(gs, false); g.applyMatrix4(frames.head); const mat = cm({ color: col, colorIsLinear: !!col.isColor, name: nm }), me = new THREE.Mesh(g, mat); me.frustumCulled = false; gr.add(me); if (line) gr.add(outlineOf(me, mat, 0.0011)); };
    // 宵の暗さでも白く読めるよう、色は 1 を超える（線形）
    mk(white, new THREE.Color(2.1, 2.0, 1.85), 'maneki_mask', true); mk(red, new THREE.Color(1.6, 0.22, 0.12), 'maneki_mask_r', false); mk(blk, 0x1a1218, 'maneki_mask_k', false); bone('head').add(gr); P.head = gr; }
  { const hp = rest.leftHand.clone().add(V(0.05 * s, -0.03 * s, 0.02 * s)), gs = [];
    const b = new THREE.SphereGeometry(0.026 * s, 10, 8); b.deleteAttribute('uv'); b.translate(hp.x, hp.y, hp.z); gs.push(b);
    const c = new THREE.CylinderGeometry(0.004 * s, 0.004 * s, 0.05 * s, 5); c.deleteAttribute('uv'); c.translate(hp.x, hp.y + 0.036 * s, hp.z); gs.push(c);
    const g = mergeGeometries(gs, false); g.applyMatrix4(frames.leftHand); const mat = cm({ color: 0xe0b040, name: 'maneki_bell' }), me = new THREE.Mesh(g, mat); me.frustumCulled = false;
    const line = outlineOf(me, mat, 0.0012); const gr = new THREE.Group(); gr.add(me, line); bone('leftHand').add(gr); P.hy = gr; }
  P.on = true; P.drop = () => {}; P.step = () => {}; P.reset = () => {};
  P.dispose = () => { for (const g of [P.hy, P.head]) if (g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry && !x.userData.isLine) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } };
  return P;
}
// ステージ4の小物（鳶の鉢巻と鳶口、纏持ちの纏）。構造は番太・招きの小物と同じ（head＝頭の骨に付けた鉢巻、hy＝右手の骨に付けた得物の先の物、reset・dispose・drop・step）。
//   得物の先は ctx.staff（右手の骨からの相対：tip＝先、back＝石突き）。形は杖の軸（back→tip）に沿った局所の座標（y＝軸）で作り、右手の骨へ付ける（杖と一緒に動く）。
//   纏：杖の先の玉＋輪（板）＋房（細い板を輪から外へ・下へ）。房の開き（P.open 0〜1）は、輪の局所の y（軸）を縮め、x・z（横）を広げる＝「垂れた房」が「水平に開き切った房」になる。
function hachimaki(ctx, k = 1) {
  const { s, rest, frames, cm, H } = ctx, bone = (n) => H.getRawBoneNode(n);
  const HC = rest.head.clone().add(V(0, 0.075 * s, 0.012 * s)), gs = [];
  const ring = new THREE.TorusGeometry(0.112 * s * k, 0.0105 * s, 6, 18); ring.rotateX(Math.PI / 2); ring.rotateZ(0.0); ring.translate(HC.x, HC.y + 0.055 * s, HC.z - 0.004 * s); gs.push(ring);   // 白い鉢巻（額の高さ）
  for (const sx of [-1, 1]) { const t = new THREE.BoxGeometry(0.016 * s, 0.075 * s, 0.006 * s); t.rotateZ(sx * 0.35); t.translate(HC.x + sx * 0.02 * s, HC.y + 0.02 * s, HC.z - 0.118 * s); gs.push(t); }   // 後ろで結んだ端
  const g = mergeGeometries(gs.map((x) => { x.deleteAttribute('uv'); return x; }), false); g.applyMatrix4(frames.head); const mat = cm({ color: 0xece8de, name: 'hachimaki' }), me = new THREE.Mesh(g, mat); me.frustumCulled = false;
  const line = outlineOf(me, mat, 0.0011); const gr = new THREE.Group(); gr.add(me, line); bone('head').add(gr); return gr;
}
// 軸の局所の枠（y＝杖の軸、原点＝杖の先）を右手の骨に付ける
function staffFrame(ctx) {
  const { staff, H } = ctx, ax = staff.tip.clone().sub(staff.back).normalize(), gr = new THREE.Group(), inner = new THREE.Group();
  gr.position.copy(staff.tip); gr.quaternion.setFromUnitVectors(V(0, 1, 0), ax); gr.add(inner); H.getRawBoneNode('rightHand').add(gr); return { outer: gr, inner };
}
function tobiProps(ctx) {
  const { s, cm } = ctx, P = { on: false, hy: null, head: null, open: 0 };
  P.head = hachimaki(ctx, 1);
  const { outer } = staffFrame(ctx), gs = [];   // 鳶口：先の鉄の金具（軸に直角に出た鉤＋先の尖り）。柄の先から 0.1m 下に付け根
  const bx = (w, h, d, x, y, z, rz = 0) => { const b = new THREE.BoxGeometry(w * s, h * s, d * s); b.deleteAttribute('uv'); b.rotateZ(rz); b.translate(x * s, y * s, z * s); gs.push(b); };
  bx(0.034, 0.16, 0.034, 0, 0.02, 0); bx(0.2, 0.026, 0.026, 0.1, 0.1, 0);   // 金具の胴と、横へ出る鉤の腕
  bx(0.026, 0.12, 0.026, 0.2, 0.14, 0, -0.22); bx(0.02, 0.07, 0.02, 0.215, 0.215, 0, -0.5);   // 鉤の先（上へ曲がって尖る）
  const g = mergeGeometries(gs, false), mat = cm({ color: 0x6d7077, name: 'tobiguchi' }), me = new THREE.Mesh(g, mat); me.frustumCulled = false;
  const line = outlineOf(me, mat, 0.0012); outer.add(me, line); P.hy = outer;
  P.on = true; P.drop = () => {}; P.step = () => {}; P.reset = () => {}; P.setOpen = () => {};
  P.dispose = () => { for (const g of [P.hy, P.head]) if (g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry && !x.userData.isLine) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } };
  return P;
}
function matoiProps(ctx, sz = 1) {
  const { s, cm } = ctx, P = { on: false, hy: null, head: null, open: 0, tip: null };
  P.head = hachimaki(ctx, 1);
  const { outer, inner } = staffFrame(ctx), ZS = sz * s, gs = [], ts = [];
  const sph = (x, y, z, sx, sy, sz2, geo) => { const g = new THREE.SphereGeometry(1, 10, 8); g.scale(sx * ZS, sy * ZS, sz2 * ZS); g.translate(x * ZS, y * ZS, z * ZS); g.deleteAttribute('uv'); geo.push(g); };
  sph(0, 0.1, 0, 0.1, 0.1, 0.1, gs);                                               // 玉（杖の先）
  { const c = new THREE.CylinderGeometry(0.2 * ZS, 0.2 * ZS, 0.025 * ZS, 14); c.deleteAttribute('uv'); c.translate(0, -0.03 * ZS, 0); gs.push(c);        // 輪（円盤）
    const c2 = new THREE.CylinderGeometry(0.035 * ZS, 0.05 * ZS, 0.5 * ZS, 8); c2.deleteAttribute('uv'); c2.translate(0, 0.28 * ZS, 0); gs.push(c2); }   // 玉を支える柱
  const mat = cm({ color: 0xe9e6dc, name: 'matoi_ball' }), mat2 = cm({ color: 0x3a3f6e, name: 'matoi_fringe' });
  const me = new THREE.Mesh(mergeGeometries(gs, false), mat); me.frustumCulled = false; const ln = outlineOf(me, mat, 0.0012); inner.add(me, ln);
  // 房：輪の縁（半径 0.17）から出る細い板 20 枚。垂れた形（0°）・半ば（50°）・水平に開き切った形（90°）の 3 つを別々の形にして、開きで切り替える（描画回数は見える 1 つぶん＝本体と線で +2）
  const fringes = [0, 0.9, 1.5].map((th) => { const ts = [], N = 20; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = new THREE.BoxGeometry(0.03 * ZS, 0.36 * ZS, 0.012 * ZS); b.deleteAttribute('uv'); b.translate(0, -0.18 * ZS, 0); b.rotateZ(th); b.translate(0.17 * ZS, -0.04 * ZS, 0); b.rotateY(a); ts.push(b); }
    const fr = new THREE.Mesh(mergeGeometries(ts, false), mat2); fr.frustumCulled = false; const g = new THREE.Group(); g.add(fr, outlineOf(fr, mat2, 0.0008)); g.visible = false; inner.add(g); return g; });
  P.hy = outer; P.fringes = fringes;
  P.setOpen = (k) => { P.open = k; const v = k < 0.18 ? 0 : k < 0.7 ? 1 : 2; fringes.forEach((g, i) => { g.visible = i === v; }); };   // 垂れた房 → 半ば → 水平に開き切った房
  P.setOpen(0);
  P.on = true; P.drop = () => {}; P.step = () => {}; P.reset = () => { P.setOpen(0); };
  P.dispose = () => { for (const g of [P.hy, P.head]) if (g) { if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry && !x.userData.isLine) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } };
  return P;
}
// 見た目の差分を人物へ付ける口（C.setLook）。duel:start で呼ぶ（下の hookLooks）。何度呼んでも同じ結果（負けて同じ人物と戦い直す時も）
const PROP_OF = { banta: bantaProps, maneki: manekiProps, tobi: tobiProps, matoi: matoiProps };   // 見た目の名 → 小物の作り
function attachLook(C, ctx) {
  const { own, rr } = ctx; let props = null, built = '', kumi = null, kMode = { mir: false, stand: false, lite: false };
  C.lookName = 'plain'; C.hk = 1;
  const kVis = () => { if (kumi) kumi.show(!kMode.mir, !kMode.stand && !kMode.lite); };   // 型の部品（kumi.js）：映り込みでは描かない、待ち手・倒れた体では線を描かない
  // o.slice（docs/127）：合羽の初めての絵を何コマかに分けて描き、Promise を返す（C.prelook。見えていない相手へ、戦いの前に同じ見た目を付けておく＝duel:start の setLook は描き直さない）
  C.setLook = (lk, o) => { let pr;
    const name = typeof lk === 'string' ? lk : (lk && lk.name) || 'custom', L = typeof lk === 'string' ? LOOKS[lk] : lk, ty = typeOf(name, C.role, o && o.kumi), fc = ty ? faceOf(name, ty) : null, K = Object.assign({}, LOOK0, L || {}, fc ? { skin: fc.skin, brow: fc.brow, iris: fc.iris, hair: fc.hair } : {}, ty ? Object.assign({ build: ty.build, kumi: 1 }, ty.keepProps ? {} : { props: null }, ty.hair ? { hair: ty.hair } : {}, ty.skin ? { skin: ty.skin } : {}) : {});   /* 顔の散らし（kumi.js の faceOf）*/
    C.lookName = name; own.uLkKey.value = K.key || 0; own.uLkCloth.value.set(...K.cloth); own.uLkDark.value.set(...K.dark); own.uLkSkin.value.set(...K.skin);
    if (K.hair) { own.uLkHairA.value.set(...K.hair[0]); own.uLkHairB.value.set(...K.hair[1]); own.uLkHairW.value = 1; } else own.uLkHairW.value = 0;
    if (C.nat && C.nat.gearOff) C.nat.gearOff(!!(ty && ty.noGear));   // 型が体の得物を外す（S7 の主：杖は EB の arms.js）
    if (C.nat) { const sp = C.poncho ? wearSpec(C.role, ty ? ty.kumi : name) : null, ic = C.nat.setLook(K, sp); if (C.poncho) { pr = C.poncho.setSpec(sp, ic, o); C.nat.wearLook(C.poncho); } }   // 素の見た目：服・髪・肌の染め（native.js）と、組の合羽（wear.js）
    rr.scale.set(...K.build); C.hk = Math.cbrt(K.build[0] * K.build[1] * K.build[2]);   // 板ごと（肩幅と板の長さ＝x、背＝y、厚み＝z）。顔の影の頭の大きさにも掛ける（update）
    if (PROP_OF[K.props]) { const pk = K.props + (K.sz || ''); if (props && props.kind !== pk) { props.dispose(); props = C.props = null; }
      if (!props) { props = C.props = PROP_OF[K.props](ctx, K.sz); props.kind = pk; } props.reset(); props.head.visible = true; props.hy.visible = true; built = K.props; }
    else if (props) { props.reset(); props.head.visible = false; props.hy.visible = false; built = ''; }
    if (ty) { if (!kumi || kumi.key !== ty.key) { if (kumi) kumi.dispose(); kumi = C.kumi = buildKumi(C, ctx, ty); kVis(); } if (C._formOff) C.kumiForm(1); } else if (kumi) { kumi.dispose(); kumi = C.kumi = null; }
    C.kumiKey = ty ? ty.key : null;
    { const RR = window.RIDE; return RR && RR.pend ? RR.pend(pr, 'look') : pr; }   // 見た目の絵（Worker）の描き直しを数える（docs/156 §18）
  };
  C.prelook = (lk, kumi) => Promise.resolve(C.setLook(lk || 'plain', kumi ? { slice: true, kumi } : { slice: true })).catch(() => {});   // kumi：その戦いの型の鍵（duel:start と同じ。docs/127 §8.11）
  C.wear = (lk, key) => { C.setLook(lk || 'plain', key ? { kumi: key } : undefined); C.mrole = lk && LOOK_MOTION[lk] || null; };   // 囲みの待ち手（present.js）：duel:start を通らずに見た目と動きの役を付ける
  C.phaseUp = () => { if (props && built === 'banta') props.drop(); if (props && built === 'matoi') props.heavy = true; };   // 第二形：拍子木を捨てる／纏の房が雨で重くなる
  const drift = () => { const R = window.RIDE || {}, K = R.combat && R.combat.CFG && R.combat.CFG.K; return ((K && K.cruise) || 7) * (R.speedMul || 1); };
  let lastT = 0, lastN = '';
  C.kumiForm = (n) => { const off = n === 2; if (kumi) kumi.off(off); if (C.poncho && C.poncho.group && (off || C._formOff)) C.poncho.group.visible = !off; C._formOff = off; };   // 主の第二形（EB）：上に羽織る物（型の部品の outer と合羽）を脱ぐ。1＝着る
  const upd = C.update; C.update = (dt) => { upd(dt); if (props && props.fall) props.step(Math.min(dt, 1 / 30), drift()); if (kumi) kumi.near(C.camDist != null && C.camDist < 3.2 * (C.s || 1));   /* 近いカメラでは型の頭の部品を描かない（統括 2026-12-11：笠が画の端で大きな円盤） */
    if (built === 'banta') { const n = C.animRaw || '', d = C.animDur || 1, t = C.animT || 0, at = /^rv_tei_b[a-z]+_t$/.test(n) ? 0.3 : n === 'rv_tei_bintro' ? 0.52 : -1;   // 拍子木を打つ瞬間（rival_motion.js の CLAP.at）：音を付ける側が拾う
      if (at > 0 && n === lastN && lastT < at * d && t >= at * d) { const R = window.RIDE; if (R && R.bus) R.bus.emit('banta:clap', { name: n, t: at * d }); } lastN = n; lastT = t; }
    else if (built === 'maneki') { const n = C.animRaw || '', d = C.animDur || 1, t = C.animT || 0, tell = /^rv_nek_[mw][a-z0-9]+_t$/.test(n), rings = tell ? (n.startsWith('rv_nek_m') ? [0.24, 0.48] : [0.24, 0.38]) : n === 'rv_nek_mintro' ? [0.44, 0.72] : [];   // 手招きの鈴（左の手が下へ返る時）。第二形（w）は 0.24 で一度、止まりの頭（0.38）で余韻の一つを鳴らし、止まりの間と替えた後は鳴らさない
      if (n === lastN) for (const at of rings) if (lastT < at * d && t >= at * d) { const R = window.RIDE; if (R && R.bus) R.bus.emit('maneki:ring', { name: n, t: at * d }); } lastN = n; lastT = t; }
    else if (built === 'matoi') {   // 纏の房：予兆の間に回して開く（垂れた房 → 水平に開き切る＝打ちの時刻）。第二形は雨で重く、開き方が遅く浅い。打ちの後に垂れる
      const n = C.animRaw || '', d = C.animDur || 1, t = C.animT || 0, own = /^rv_tei_[nv][a-z0-9]+_t$/.test(n), tell = own || /_t$/.test(n), strike = /_s$/.test(n), hv = !!props.heavy, sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
      const kT = tell ? sm((t / d - (hv ? 0.3 : 0.14)) / (hv ? 0.42 : 0.3)) * (own ? 1 : 0.5) * (hv ? 0.78 : 1) : strike ? 0.9 * (1 - sm(t / d * 2.5)) : 0;
      props.k = (props.k || 0) + (kT - (props.k || 0)) * (1 - Math.exp(-Math.min(dt, 1 / 30) * 16)); props.setOpen(props.k); } };
  const dsp = C.dispose; C.dispose = () => { if (props) props.dispose(); if (kumi) kumi.dispose(); dsp(); };
  const kw = (k, f) => { const f0 = C[f]; if (f0) C[f] = (on) => { f0(on); kMode[k] = !!on; kVis(); }; };
  kw('mir', 'mirror'); kw('stand', 'stand'); kw('lite', 'lite');
  const st0 = C.stats; if (st0) C.stats = () => { const r = st0(); if (r && kumi) { r.kumi = kumi.tris; r.tris = (r.tris || 0) + kumi.tris; } return r; };
}
// duel:start（戦いが始まる時）に、R.enemy（今の相手）へ stages.js の見た目を渡す。enemy:phase で第二形の仕掛け（拍子木を捨てる）。一度だけ登録する
let looksHooked = false;
function hookLooks() {
  const R = window.RIDE; if (looksHooked || !R || !R.bus) return; looksHooked = true;
  R.bus.on('duel:start', (d) => { const e = R.enemy; if (!e || !e.setLook) return; const SG = R.stages, lk = SG && SG.lookOf ? SG.lookOf(d) : null, df = SG && SG.current, st = df && d ? (d.set < df.sets.length ? df.sets[d.set] : { foes: [df.boss] }) : null, fo = st && st.foes ? st.foes[d.foe] : null; e.setLook(lk || 'plain', fo && fo.role ? { kumi: fo.role } : undefined);   /* 型の鍵（stages.js の role、docs/139）*/ e.mrole = (fo && fo.role && !/[?&]moves=0(&|$)/.test(location.search) && ROLE_MOTION[fo.role]) || (lk && LOOK_MOTION[lk]) || null; });   /* ?moves=0 は前の動き（見た目の役）のまま */
  R.bus.on('enemy:phase', () => { const e = R.enemy; if (e && e.phaseUp) e.phaseUp(); });
}
const ROLE_MOTION = { boss7: 'suzu' };   // 型の鍵（stages.js の role）→ 動きの役。S7 の主＝鈴の頭（docs/140 §20、担当 EB）
const LOOK_MOTION = { banta: 'banta', maneki: 'maneki', matoi: 'matoi', wakashu: 'matoi', muku: 'muku' };   // 動きの役（rival_motion.js の ROLE）が違う見た目

async function makeVRMChar(o, gltf) {
  const HERO_W = !/[?&]perf=0\b/.test(location.search);
  const INFRAME = (() => { try { return window.parent !== window; } catch (e) { return true; } })();   // 殻（shell.html、docs/128 §9）の中：前の遊びと同じ糸を使うので、主人公も区切って作る（P2 の頼み）
  const SLICE = (!!o.hidden || INFRAME) && !/[?&]perf=0\b/.test(location.search), brk = () => (SLICE ? budgetStep() : null);   // 1 コマの予算（budget.js、既定 5ms）を越えたら次のコマへ   // docs/127 P1：先に作る相手は、組み立ての大きな手順の間でコマへ戻す（何コマかに散らす。作る物は同じ）
  const { parent, atlas = 2048 } = o, hero = o.role === 'hero', role = hero ? 'hero' : (RIVALS[o.role] ? o.role : 'teisoku'), RV = hero ? null : RIVALS[role];
  await brk(); const vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); if (SLICE) await combineSkeletonsAsync(vrm.scene, brk); else VRMUtils.combineSkeletons(vrm.scene); await brk();   // 先に作る相手は骨の束ねも予算で区切る（vrm_combine.js＝元と同じ手順）   // GLTF の解き → 骨の束ね → 組み立ての間でもコマへ戻す（docs/127）
  const v0 = vrm.meta && vrm.meta.metaVersion === '0';
  const root = new THREE.Group(), mir = new THREE.Group(), mv = new THREE.Group(), rr = new THREE.Group(); rr.rotation.y = Math.PI / 2;
  root.add(mir); mir.add(mv); mv.add(rr); parent.add(root); rr.add(vrm.scene); if (o.hidden) root.visible = false; root.updateMatrixWorld(true);   // hidden：次の相手を先に作る時は描かない（絵を GPU へ送らない）
  const H = vrm.humanoid, rest = {}; for (const n of Object.keys(H.humanBones)) { const nd = H.getNormalizedBoneNode(n); if (nd) rest[n] = rr.worldToLocal(nd.getWorldPosition(V())); }
  const rig = new Rig(rest), s = rig.s;
  const own = ownUniforms(); if (!hero) Object.assign(own, lookUniforms());
  const cm = (op) => { const m = celMat(Object.assign({}, op, { own })); return !hero && op && op.name === 'nagi' ? lookPatch(m) : m; };   // 相手の本体（'nagi'）だけ見た目の差分のシェーダーへ（線の殻は clone で受け継ぐ）
  own.uRimCol = { value: ENV.rimCol.clone() };   // 縁の光を人物ごとに（よろけ・とどめで相手の縁だけを強める。docs/75 §10.3）
  // 作り替え（nagi.js＋rivals.js）。アトラスは最初から atlas²（縮めない）。線の殻は簡略化（lod.js）。相手は服の下の肌を捨てる（cull）＝1人 3 万三角形以下（docs/72 §12）。結果は IndexedDB（cache.js）に置き、2回目は作り替えを飛ばす
  // ?orig=1 の主人公は色を絵に描いて持つので、見本向けの塗り直し・装具・体形の手直しをしない
  const Q = window.RIDE && window.RIDE.query, bo = hero ? (ORIG ? { repaint: false, wrinkles: false, gear: false, muffler: true, shape: false, hairLine: true } : { repaint: true, wrinkles: false, gear: true, shape: true, hairLine: true }) : Object.assign({ repaint: false, wrinkles: false, gear: false, shape: false, cull: true, noKatana: true, hairLine: false }, RV.opt);
  const NAT = !OLD_LOOK && !(hero && ORIG); let built, meshes, nat = null;
  if (NAT) { nat = await buildNative(vrm, rr, rig, { key: VRM_OF(role), role, own, cm, RV, hero, slice: SLICE, low: atlas < 2048, lean: !(Q && Q.get('lean') === '0') }); built = { info: nat.info, thMap: null, thRect: [0, 0, 1, 1] }; meshes = nat.meshes; }   // 素の見た目：得物だけを作り、体は見本のメッシュのまま
  else { built = await buildNagiCached(vrm, rr, rig, Object.assign(bo, { atlas, lineLod: !(Q && Q.get('lineLod') === '0') }), { url: hero && ORIG ? 'orig' + ORIG_VER : (BODY_NEW ? 'n' : '') + VRM_OF(role), name: role, use: !(Q && Q.has('nocache')) }); meshes = built.make(cm); }
  own.uThMap.value = built.thMap;
  // 本体の簡略版（docs/78 §42）：カメラから遠い（画面で小さい）時は、本体の三角形の約 4 割の形に替える。同じ骨・材質・UV＝見た目は同じで、近い寄りの画（弾き成功・とどめ）では元の形。切り替えは距離に幅を持たせる（行き来でちらつかない）
  const lo = meshes.lo || null, LODQ = (window.RIDE && window.RIDE.query && window.RIDE.query.get('bodylod')) || ''; let lodOn = false, mirrored = false;
  const setBody = (on) => { lodOn = on; if (!lo || mirrored) return; meshes[0].visible = !on; lo.visible = on; };
  // 映り込み（雨の夜の濡れた路面、docs/75 §14）用の代役：線の殻（簡略化した形。色は頂点に焼いてある）を本体の材質で表から描く。映り込みの描画の間だけ本体と入れ替える＝三角形を約 1/4 に
  const proxies = nat ? [] : meshes.filter((m) => m.userData.isLine).map((l) => { const p = new THREE.SkinnedMesh(l.geometry, meshes[0].material); p.bind(l.skeleton, l.bindMatrix); p.frustumCulled = false; if (l.morphTargetInfluences) { p.morphTargetInfluences = l.morphTargetInfluences; p.morphTargetDictionary = l.morphTargetDictionary; } p.visible = false; p.userData.mirrorProxy = true; l.parent.add(p); return p; }); own.uThRect.value.fromArray(built.thRect); own.uUseTh.value = 1; own.uDrain.value = RV ? RV.drain || 0 : 0;
  // 得物の先と握り：静止姿勢で、手の骨からの相対位置を覚える（小物は手の骨に 100% で付いている）
  root.updateMatrixWorld(true);
  const handRaw = H.getRawBoneNode('rightHand'), handInv = handRaw.matrixWorld.clone().invert(), rel = (p) => rr.localToWorld(p.clone()).applyMatrix4(handInv);
  const tipL = rel(built.info.tip), gripL = rel(built.info.grip), backL = rel(built.info.tipBack);
  const frames = {}; if (!hero) for (const n of ['leftHand', 'head']) { const nd = H.getRawBoneNode(n); if (nd) frames[n] = nd.matrixWorld.clone().invert().multiply(rr.matrixWorld); }   // 模型の座標 → 骨の局所（静止姿勢）。小物を骨に付ける時に使う（見た目の差分 attachLook）
  const restM = {}, rawB = {}; if (nat && nat.wear) for (const n of Object.keys(H.humanBones)) { const nd = H.getRawBoneNode(n); if (nd) { rawB[n] = nd; restM[n] = nd.matrixWorld.clone().invert().multiply(rr.matrixWorld); } }   // 装い：模型の座標 → 骨の局所（静止姿勢）
  const fl = v0 ? -1 : 1, setQ = (nd, q) => nd.quaternion.set(fl * q.x, q.y, fl * q.z, q.w), _e = new THREE.Euler(), _qq = new THREE.Quaternion();
  const curl = (side, amt) => { const sg = side === 'right' ? 1 : -1; for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [seg, k] of [['Proximal', 1], ['Intermediate', 1.15], ['Distal', 0.8]]) { const nd = H.getNormalizedBoneNode(side + f + seg); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, 0, sg * amt * k))); }
    for (const [nm, ey, ez] of [['ThumbMetacarpal', -0.45, 0.25], ['ThumbProximal', -0.5, 0], ['ThumbDistal', -0.3, 0]]) { const nd = H.getNormalizedBoneNode(side + nm); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, sg * amt * ey, sg * amt * ez))); } };
  curl('right', 1.35); curl('left', hero || role === 'mufu' ? 0.35 : 1.2);
  const joints = [...(vrm.springBoneManager ? vrm.springBoneManager.joints : [])];
  for (const j of joints) { try { j.center = parent; } catch (e) { /* 古い版 */ } }   // ばねは乗り物の座標で（街の流れで髪が吹き飛ばない）
  const g0 = joints.map((j) => j.settings.gravityPower);
  const _wf = V(), _wq = new THREE.Quaternion();
  let swT = null, swP1 = 0, swP2 = 0;   // SP：髪の揺れの速さの分の位相（積む）
  const wind = RV && RV.still ? () => {} : (t) => { const Wn = window.RIDE.wind, f = Wn && Wn.force ? Wn.force() : null; if (f) { _wf.set(f[0], 0, f[1]).applyQuaternion(parent.getWorldQuaternion(_wq).invert()); } else _wf.set(0, 0, 0);   // 世界の風を乗り物の座標へ（髪も同じ向きへ。docs/93 §7.3 P0-2）
    const NW = !!nat, SU = hero && window.RIDE.spdUi, sw = SU && SU.sway ? SU.sway() : 0; { const dw = swT === null ? 0 : Math.max(0, Math.min(0.1, t - swT)); swT = t; swP1 += dw * 4 * sw; swP2 += dw * 3 * sw; }   // SP：速さの分の位相は積む（t×(7＋4×sw) では、sw が変わる 0.6 秒に位相が t 倍で走り、髪がぶれた。オーナーの試遊 2026-12-11）
    joints.forEach((j, i) => { if (NW) { j.settings.gravityDir.set((0.06 + 0.1 * sw) * Math.sin(t * 7 + swP1 + i) + _wf.x * 0.25, -1, 0.32 + _wf.z * 0.15 + 0.9 * sw).normalize(); j.settings.gravityPower = g0[i] + 0.06 + 0.12 * sw + (0.04 + 0.05 * sw) * Math.sin(t * 5.3 + swP2 + i * 0.7); return; }   // SP（docs/142）：主人公の髪は速さの段（sw 0〜1）で後ろへ強くなびく   // 素の見た目（長い髪）：下向きを主に、後ろへは弱く（横向きの強い風で房が全部水平へ倒れ、扇・羽箒に開いた。docs/98 R）
      j.settings.gravityDir.set(0.12 * Math.sin(t * 7 + i) + _wf.x * 0.5, -0.45, 1 + _wf.z * 0.3).normalize(); j.settings.gravityPower = g0[i] + 0.28 + 0.1 * Math.sin(t * 5.3 + i * 0.7); }); };
  const apply = (dt) => { for (const n in rig.lq) { const nd = H.getNormalizedBoneNode(n); if (nd) setQ(nd, rig.lq[n]); } H.getNormalizedBoneNode('hips').position.set(fl * rig.hipsPos.x, rig.hipsPos.y, fl * rig.hipsPos.z); vrm.update(dt); };

  // 板・マフラー・ポニーテール
  rig.solve(sample('idle', 0, 0)); apply(0); root.updateMatrixWorld(true);
  const board = buildBoard(s, cm, hero ? 0x23203a : RV.board.deck, hero ? null : RV.board.stripe); rr.add(board);
  let cloth = null; const streamers = [], anchors = [];
  if (RV) for (const d of (nat && role === 'mufu' ? [] : RV.streamers || [])) {   // 素の見た目の無風は見本の髪のまま（うなじの垂れ髪は作らない）
  const m = cm({ color: d.o.color, name: 'rival_band' }), op = Object.assign({}, d.o, { mat: m }); for (const k of ['len', 'w0', 'w1', 'th']) op[k] *= s;   // 相手の揺れ物（猫足の尾の帯、無風の垂れた髪）
    const stt = new Streamer(op); parent.add(stt.group); streamers.push(stt); anchors.push({ bone: d.bone, off: V(d.off[0] * s, d.off[1] * s, d.off[2] * s), st: stt }); }
  if (hero && (!nat || (Q && Q.get('scarf') === '1'))) {   // 素の見た目の主人公は見本 B の服のまま（マフラーは ?scarf=1）
    const mYel = cm({ color: 0xa58842, name: 'scarf', side: THREE.DoubleSide });
    cloth = new Cloth([{ len: 1.12 * s, w0: 0.05 * s, w1: 0.15 * s, rows: 24, cols: 7, phase: 0, grav: 6, wind: 34 }, { len: 0.78 * s, w0: 0.05 * s, w1: 0.13 * s, rows: 18, cols: 6, phase: 2.3, grav: 10, wind: 30 }], mYel, (m) => outlineOf(m, mYel, 0.0018));
    parent.add(cloth.group);
    const pony = built.info.pony; if (pony) { const mHair = cm({ color: 0x2d2f56, kind: 0, th: 0.5, name: 'pony' });
      [[0.48, 0.09, 0.07, 0, 0, 0], [0.38, 0.05, 0.036, 0.5, 0, -0.012]].forEach(([len, w0, w1, ph, dx, dy]) => {
        const stt = new Streamer({ mat: mHair, len: len * s, w0: w0 * s, w1: w1 * s, th: w0 * 0.6 * s, n: 12, sides: 8, taper: 0.55, phase: ph, grav: 30, wind: 26, flutter: 0.12, lw: 0.0016, follow: 0.85 });
        parent.add(stt.group); streamers.push(stt); anchors.push({ bone: pony.bone, off: pony.off.clone().add(V(dx * s, dy * s, 0)), st: stt }); }); }
  }
  // 合羽（wear.js）：mir の下に置く＝左右の反転は three が面の向きごと扱う。粒は mir の局所の座標で動かす（足元の動きは慣性として渡す）
  let poncho = null; const pF = { inv: new THREE.Matrix4(), wind: [0, 0, 0], down: [0, -1, 0], shift: [0, 0, 0], k: 1, low: false }, pLast = V(), _pv = V();
  if (nat && nat.wear) { poncho = new Poncho({ s, R: rest, m: nat.wear.m, restM, bones: rawB, cm, hair: nat.wear.hair, spec: nat.wearSpec, still: !!(RV && RV.still), floor: 0.035 * s, slice: !!o.hidden || (hero && HERO_W) }); mir.add(poncho.group); pLast.copy(root.position); }   // slice：先に作る相手の合羽の絵は何コマかに分けて描く（poncho.ready。docs/127）
  await brk(); const pBaked = poncho ? nat.wearProxy(poncho) : false; await brk(); let pMir = false, pOff = false;   // 代役（映り込み・囲みの待ち手）には合羽を焼き込む：その間は布を描かない・計算しない（描画を足さない。docs/116 §4.3）
  const pVis = () => { if (!poncho) return; const off = pBaked && (pMir || !!C.standOn); poncho.group.visible = !off; poncho.line.visible = !pMir && !C.standOn; if (off && !pMir) pOff = true; };
  const ponchoStep = (dt) => { if (pBaked && C.standOn) return; if (pOff) { pOff = false; poncho.reset(); pLast.copy(root.position); }
    pF.inv.copy(mir.matrixWorld).invert();
    _pv.set(0, -1, 0).transformDirection(pF.inv); pF.down[0] = _pv.x; pF.down[1] = _pv.y; pF.down[2] = _pv.z;
    { const R = window.RIDE, sm = Math.min(2.2, Math.max(0.3, R && R.speedMul != null ? R.speedMul : 1)); _pv.set(_wf.x * 10, 0, PONCHO_WIND * (0.4 + 0.75 * sm) + _wf.z * 10); pF.lean = (hero ? 0.8 : 0.28) * sm; pF.gust = sm; }   /* 向かい風は滑る速さ（R.speedMul）に比例：速いほど裾が後ろへ流れる */ let l = _pv.length(); _pv.transformDirection(parent.matrixWorld).transformDirection(pF.inv);   /* 向かい風：乗り物の座標の +z（進行方向は -z。上の「置き方」） */ pF.wind[0] = _pv.x * l; pF.wind[1] = _pv.y * l; pF.wind[2] = _pv.z * l;
    _pv.subVectors(root.position, pLast); pLast.copy(root.position); l = _pv.length(); if (l > 1e-6) _pv.transformDirection(parent.matrixWorld).transformDirection(pF.inv); pF.shift[0] = _pv.x * l; pF.shift[1] = _pv.y * l; pF.shift[2] = _pv.z * l;
    pF.k = mv.scale.x; pF.low = !!C.standOn; poncho.step(dt, pF); };
  if (!hero) mir.scale.x = -1;   // 相手は鏡に置いて主人公の方を向かせる（板の前＝進行方向は同じ）

  // ───────── 再生 ─────────
  const st = { anim: hero ? 'ride' : mapName(role, 'ride'), t: 0, animT: 0, rate: 1, stiff: 1, auto: true };
  const filt = new PoseFilter();   // 滑らかさの層（motion.js。docs/78 §15）：キーの姿勢を部位ごとのばねで追う。動作の切り替えの混ぜ（旧 0.05 秒）は要らない
  const C = { filt, ext: { flip: 0, jy: 0, ry: 0, leanX: 0, leanZ: 0, by: 0, bspin: 0, bf: 0, bjy: 0, headYaw: 0, headK: 0 }, root, mir, mv, rr, vrm, rig, own, meshes, built, board, cloth, streamers, role, s, holdMul: 1, edge: 0, edgeT: 0, desatT: 0, rim: 0, rimT: 0, flashT: null, glintT: 0, glintUntil: 0, anim: st.anim, animT: 0, animDur: 1 };
  fallKit(C, parent, board, rr, s, own); hitRimKit(C, own);
  C.play = (name, op = {}) => {
    const mr = C.mrole || role; let n = hero ? name : mapName(mr, name); if (!ANIMS[n] && ANIMS[name]) n = name; if (!ANIMS[n]) n = hero ? 'ride' : mapName(mr, 'ride');
    if (ANIMS[n].vars) { n = pickTrick(n, op.trick, C._tm || (C._tm = {}), st.t); C.trickName = n; }   // 同じ弾きでも状況で別の技（docs/81 §4）。op.trick で呼ぶ側が選べる
    st.anim = n; st.animT = 0;
    const d = ANIMS[n]; st.rate = (d.rival ? d.fit : FIT.test(n)) && op.dur > 0 ? d.dur / op.dur : 1; C.animRaw = n; st.loop = d.loop || !!op.loop; st.stiff = op.stiff || d.stiff || (/ride$|^idle$/.test(n) ? 0.4 : 1); if (op.snap) { filt.reset(); rig.resetIK(); }   // stiff：ばねの硬さの倍率（待機へは柔らかく戻る）。snap：跳ばして置く
    C.anim = name; C.animT = 0; C.animDur = d.dur / st.rate; trkStart(C, n, st.rate);
  };
  const M = new THREE.Matrix4(), pInv = new THREE.Matrix4(); C.isHero = hero; LIVE.add(C);
  C.update = (dtIn) => {
    const dtA = dtIn; let dt = Math.min(dtIn, 1 / 30);   // 揺れ物は大きな一歩で弾けるので 1/30 秒で切る（とどめの「止め絵の姿勢へ送る」一歩で、マフラーが画面の外まで伸びた）
    st.t += dt; const d = ANIMS[st.anim];
    st.animT += dtA * st.rate; C.animT = st.animT / st.rate;
    if (!d.loop && st.animT > d.dur + 0.12 && !(d.rival ? d.hold : HOLD.test(st.anim))) C.play('ride');   // 一つの動作が終わったら板の上の待機へ
    const P = filt.step(dtA, (lead) => sample(st.anim, st.animT + lead * st.rate, 0), st.stiff); if (C.poseMod) C.poseMod(P, dtA); if (C.poseAdd) C.poseAdd(P, dtA);   /* poseAdd：動きの側が一時に足す姿勢（猛攻の溜めの揺れ。rival_motion.js）。poseMod の鎖とは別の口 */   // 崩れの姿勢（signs.js：構えが下がる・肩で息・踏ん張りのぐらつき）
    { const X = C.ext; rig.ext.by = X.by; rig.ext.headYaw = X.headYaw; rig.ext.headK = X.headK; boardStep(C, rig, dtA, s); rig.solve(P, dtA); { const fa = X.flip || 0, pc = 0.95 * rig.s; mv.position.set(0, rig.jy + X.jy + pc * (1 - Math.cos(fa)), -pc * Math.sin(fa)); mv.rotation.set(X.leanX + fa, X.ry, X.leanZ, 'YXZ'); C.applyFall(mv, pc); sepApply(C, dt); }   // flip：宙返り（体の中心を軸に、板ごと回る）。applyFall：倒れ（板から離れて転がる・光へ溶ける）
      boardPlace(C, rig, dtA, s); }
    wind(st.t); apply(dt); root.updateMatrixWorld(true); if (nat) nat.tick(C); if (poncho) ponchoStep(dtIn > 0 ? dt : 0);
    if (lo) { const cam = window.RIDE.gfx && window.RIDE.gfx.camera; let on = LODQ === '1' ? true : LODQ === '0' ? false : lodOn; if (cam && !LODQ) { _lp.setFromMatrixPosition(rr.matrixWorld); const d = _lp.distanceTo(cam.position); C.camDist = d; on = !hero && d > (lodOn ? LOD_D * 0.9 : LOD_D * 1.1); } if (on !== lodOn || lo.visible === meshes[0].visible) setBody(on); }
    else { const cam = window.RIDE.gfx && window.RIDE.gfx.camera; if (cam) { _lp.setFromMatrixPosition(rr.matrixWorld); C.camDist = _lp.distanceTo(cam.position); if (nat && !hero && LODQ !== '0') { C.nlFar = LODQ === '1' || !!C.forceFar || C.camDist > (C.nlFar ? LOD_D * 0.9 : LOD_D * 1.1); nat.lod(C.nlFar); } } }   // 素の見た目の相手：遠い時は体・髪を代役の形へ（主人公は常に本体）   // 素の見た目（簡略版なし）でもカメラからの距離を出す（計測の道具が読む）   // 主人公は常に本体（docs/89 R-2：ふだんのカメラ 5m 超・寄り 4.6m でも簡略版になっていた）
    // 頭の座標（顔の陰・髪の輪）
    _m.makeRotationFromQuaternion(rig.wq.head).premultiply(rr.matrixWorld); _m.extractBasis(own.uHeadR.value, own.uHeadU.value, own.uHeadF.value);   // 鏡に置いた相手でも頭の軸が正しい（四元数にしない）
    own.uHeadR.value.normalize(); own.uHeadU.value.normalize(); own.uHeadF.value.normalize();
    own.uHeadSize.value = 0.108 * s * (C.hk || 1); own.uHeadPos.value.copy(rig.wp.head).add(_p.set(0, 0.075 * s, 0.012 * s).applyQuaternion(rig.wq.head)).applyMatrix4(rr.matrixWorld);
    // 揺れ物：乗り物の座標（parent の局所）で
    pInv.copy(parent.matrixWorld).invert(); M.multiplyMatrices(pInv, rr.matrixWorld);
    const W = (n, o2) => _p.copy(o2).applyQuaternion(rig.wq[n]).add(rig.wp[n]).applyMatrix4(M).clone();
    if (cloth) { const top = rig.has.upperChest ? 'upperChest' : 'chest';
      const anc = [[W('neck', V(-0.03 * s, 0.045 * s, -0.062 * s)), W('neck', V(-0.03 * s, -0.004 * s, -0.066 * s))], [W('neck', V(-0.012 * s, 0.03 * s, -0.07 * s)), W('neck', V(-0.012 * s, -0.018 * s, -0.072 * s))]];
      const B = (n, o2, r) => ({ c: W(n, o2), r: r * s }), balls = [B('head', V(0, 0.08 * s, 0), 0.115), B(top, V(0, 0.0, -0.02 * s), 0.15), B(top, V(0, -0.06 * s, -0.14 * s), 0.17), B('spine', V(0, 0, 0), 0.14), B('hips', V(0, 0, 0), 0.15),
        B('leftUpperArm', V(0.06 * s, 0, 0), 0.06), B('rightUpperArm', V(-0.06 * s, 0, 0), 0.06), B('leftLowerArm', V(0.03 * s, 0, 0), 0.05), B('rightLowerArm', V(-0.03 * s, 0, 0), 0.05)];
      _q2.setFromRotationMatrix(M); cloth.env = [_wf.x, _wf.z]; cloth.step(dt, anc, balls, st.t, _fr.set(0, 0, 1).applyQuaternion(rig.wq.hips).applyQuaternion(_q2).normalize(), { v: W('head', V(0, 0.1 * s, 0)).sub(W('neck', V(0, 0, 0))).normalize(), lim: 0.03 * s }); }
    if (cloth) cloth.group.visible = root.visible; for (const x of streamers) x.group.visible = root.visible;   // 揺れ物は本体と一緒に出し入れする
    for (const a of anchors) { _p.copy(a.off).applyQuaternion(rig.wq[a.bone]).add(rig.wp[a.bone]).applyMatrix4(M); a.st.step(dt, _p.clone(), st.t + (a.st.phase || 0)); }
    if (vrm.expressionManager) { const bt = st.t % 3.7; vrm.expressionManager.setValue('blink', Math.max(bt < 0.12 ? 1 : 0, RV && RV.eyelid || 0)); }   // 無風は半眼
    // 手応えの色（実時間でなじませる。dt はスローで縮むので、ここでは 1/60 を基準に）
    const k = 1 - Math.exp(-Math.max(dt, 1 / 240) * 14); C.edge += ((+C.edgeT || 0) - C.edge) * k; own.uEdge.value = C.edge;
    own.uDesat.value += (C.desatT - own.uDesat.value) * k;
    C.rim += (C.rimT - C.rim) * k; own.uRimCol.value.copy(ENV.rimCol).multiplyScalar(1 + 1.5 * C.rim).lerp(RIM_HOT, Math.min(0.5, 0.3 * C.rim)); C.whiteTick();   // よろけ：縁が白く強く光る（色を抜く代わりに「効いた」を示す）
  };
  const hw = (L, out) => out.copy(L).applyMatrix4(handRaw.matrixWorld);
  C.tip = (out) => hw(tipL, out); C.grip = (out) => hw(gripL, out); C.tail = (out) => hw(backL, out);
  C.chest = (out) => { const n = H.getRawBoneNode('upperChest') || H.getRawBoneNode('chest'); return n.getWorldPosition(out); };
  C.lhand = (out) => H.getRawBoneNode('leftHand').getWorldPosition(out);   // 弓の弦を引く手（arms.js）
  C.bones = { hand: handRaw, hips: H.getRawBoneNode('hips'), gripL, tipL };   // 居合の鞘（arms.js）：手の骨の局所の握りと切っ先。鞘を手の骨や腰の骨に付け替える
  C.head = (out) => out.copy(own.uHeadPos.value);
  C.neck = (out) => H.getRawBoneNode('neck').getWorldPosition(out);
  C.trailAnchor = (out) => board.localToWorld(out.set(-0.42 * s, 0.03 * s, 0));
  C.setEdge = (on) => { C.edgeT = on ? 1 : 0; };
  C.flash = (on) => { if (on) own.uFlash.value.setRGB(hero ? 0.03 : 0.04, hero ? 0.035 : 0.018, hero ? 0.12 : 0.008); else own.uFlash.value.setRGB(0, 0, 0); };   // 当たりの瞬きの足し色。相手は旧 (0.10, 0.06, 0.03) だと珊瑚赤が肌色〜カーキに見えた（docs/75 §10.3）ので弱く赤寄りに
  C.setExpression = (e) => { const em = vrm.expressionManager; if (!em) return; for (const n of ['happy', 'angry', 'sad', 'relaxed']) { try { em.setValue(n, 0); } catch (x) { /* */ } } try { if (e === 'hurt') em.setValue('sad', 0.6); else if (e === 'triumphant') em.setValue('happy', 0.5); else if (e === 'calm') em.setValue('relaxed', 0.5); } catch (x) { /* */ } };
  C.mirror = nat ? (on) => { nat.mirror(on); pMir = !!on; pVis(); } : (on) => { for (const m of meshes) m.visible = !on; for (const p of proxies) p.visible = on; mirrored = on; if (lo) { lo.visible = false; if (!on) setBody(lodOn); } };   // 映り込みの間は線の代役だけ。戻したら、距離で選んだ本体の形へ
  // 囲みの待ち手（docs/100 §2）：代役の形（束ねた 1 描画＋得物）で描く。番になったら本体へ。前の作り替え（?look=old）は映り込みの代役を使う
  C.lite = nat ? (on) => { nat.lite(on); } : () => {};
  C.stand = nat ? (on) => { nat.stand(on); C.standOn = nat.standing(); pVis(); } : (on) => { if (!!on === !!C.standOn) return; C.standOn = !!on; C.mirror(!!on); };
  C.setFacing = (f) => { mir.scale.x = f < 0 ? -1 : 1; };   // 向き：主人公は相手の側（E.side）、相手は主人公の側（−E.side）。猫足は左から、無風は第二形で左右を入れ替える（combat.js の switchSide）
  C.syncTo = () => {};
  C.glint = (dur) => { C.glintUntil = performance.now() / 1000 + (dur || 0.1); };
  C.dispose = () => {   // 次の相手へ替える時に、GPU の絵と形を手放す（テクスチャ 100MB 以下＝相手は1人ずつしか持たない。docs/75 §14）
    parent.remove(root); if (cloth) parent.remove(cloth.group); streamers.forEach((x) => parent.remove(x.group)); C.disposeFall();
    const seen = new Set(), dm = (m) => { if (!m || seen.has(m)) return; seen.add(m); m.dispose(); };
    const drop = (o) => o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(dm); });
    drop(root); streamers.forEach((x) => drop(x.group)); if (cloth) drop(cloth.group);
    if (built.atlas) built.atlas.dispose(); if (built.thMap) built.thMap.dispose(); if (nat) nat.dispose(); if (poncho) poncho.dispose();
    for (const t of [built.atlas, built.thMap]) { const im = t && t.image; if (im && im.getContext) im.width = im.height = 0; }   // 2D の下絵（アトラス 1024²〜2048²＋顔影）を 0 に縮める：iOS Safari は canvas の裏の領域を GC まで手放さず、戦いごとに 2 枚ずつ溜まる（docs/78 §44）
    try { VRMUtils.deepDispose(vrm.scene); } catch (e) { /* */ }
    C.disposed = true; LIVE.delete(C); };
  C.stats = () => { let tris = 0; for (const m of meshes) if (!(lodOn && lo && m === meshes[0])) tris += m.geometry.index ? m.geometry.index.count / 3 : 0; if (lodOn && lo) tris += lo.geometry.index.count / 3;   // 簡略版を描いている間は、本体の代わりにその三角形を数える
    if (nat) return { meshes: meshes.length, tris: tris + nat.info.vrmTris + (poncho ? poncho.tris * 2 : 0), poncho: poncho ? poncho.tris : 0, native: true, vrmDraws: nat.info.vrmDraws, atlasPx: 0, atlasMB: nat.info.texMB, springJoints: joints.length };
    return { meshes: meshes.length, tris, atlasPx: built.atlas.image.width, atlasMB: +(built.atlas.image.width ** 2 * 4 * 1.333 / 1048576).toFixed(1), springJoints: joints.length }; };
  C.reset = () => { if (vrm.springBoneManager) vrm.springBoneManager.reset(); if (poncho) poncho.reset(); if (cloth) cloth.reset(); streamers.forEach((x) => { x.init = false; }); filt.reset(); rig.resetIK(); };
  C.poncho = poncho; C.setTrim = (lv, slice) => { const t = trimOf(lv); C.trimLv = t[0]; if (poncho && hero) { poncho.setTrim(t[1], t[2], slice ? { slice: true } : undefined); nat.wearLook(poncho); } return t; };   // 主人公の合羽の縁の色（Lv の節目。成長の担当が呼ぶ。docs/110 §4・docs/116）
  C.nat = nat; C.cache = built.info.cache; C.buildMs = built.info.buildMs; C.rv = RV ? RV.label : 'ナギ';
  if (!hero) { attachLook(C, { own, rr, H, rest, s, parent, cm, frames, staff: { tip: tipL, back: backL } }); hookLooks(); }
  else if (poncho) { try { const R = window.RIDE, lvOf = (d) => (R.meta && R.meta.lv ? R.meta.lv() : d && d.lv) || 1; C.setTrim(lvOf(), HERO_W); if (R.bus) R.bus.on('meta:lv', (d) => { if (!C.disposed) C.setTrim(lvOf(d), true); });   /* 遊びの途中：新しい縁は何コマかに分けて描く（docs/127） */ } catch (e) { /* 成長がまだ無くても動く */ } }   // 主人公の縁：今の Lv で付け、Lv が上がったら付け直す（成長の担当の R.meta、出来事 meta:lv）
  C.play('ride', { loop: true });
  for (let i = 0; i < 40; i++) { if (i) await brk(); C.update(1 / 60); }
  if (hero && poncho && poncho.pending) await poncho.pending;
  if (nat && nat.info && nat.info.wear && nat.info.wear.ready) await nat.info.wear.ready;   // 下の服の絵（Worker）を描き終えてから返す（docs/127）   // docs/127：主人公の合羽の絵は読み込みの中で Worker に描かせ、ほかの読み込みと並べて待つ（描き終えてから返す＝見た目は同じ）
  return C;
}

// ───────── 単純な代役（VRM が取れないとき。遊べることを優先：同じ Rig・同じ動き・同じ口。見た目は箱と円柱）─────────
// 模型の座標（motion.js）：+x＝体の左、+y＝上、+z＝体の正面。身長 1.5m の静止（T 字）を合成して Rig に渡す
function makeStandIn(o) {
  const { parent } = o, role = o.role, hero = role === 'hero';
  const R0 = { hips: [0, 0.9, 0], spine: [0, 1.0, 0], chest: [0, 1.12, 0], upperChest: [0, 1.24, 0], neck: [0, 1.36, 0], head: [0, 1.44, 0],
    leftShoulder: [0.04, 1.32, 0], leftUpperArm: [0.16, 1.32, 0], leftLowerArm: [0.42, 1.32, 0], leftHand: [0.66, 1.32, 0],
    rightShoulder: [-0.04, 1.32, 0], rightUpperArm: [-0.16, 1.32, 0], rightLowerArm: [-0.42, 1.32, 0], rightHand: [-0.66, 1.32, 0],
    leftUpperLeg: [0.09, 0.86, 0], leftLowerLeg: [0.09, 0.48, 0], leftFoot: [0.09, 0.08, 0], leftToes: [0.09, 0.02, 0.12],
    rightUpperLeg: [-0.09, 0.86, 0], rightLowerLeg: [-0.09, 0.48, 0], rightFoot: [-0.09, 0.08, 0], rightToes: [-0.09, 0.02, 0.12] };
  const rest = {}; for (const k in R0) rest[k] = V(...R0[k]);
  const rig = new Rig(rest), s = rig.s;
  const root = new THREE.Group(), mir = new THREE.Group(), mv = new THREE.Group(), rr = new THREE.Group(); rr.rotation.y = Math.PI / 2;
  root.add(mir); mir.add(mv); mv.add(rr); parent.add(root);
  const own = ownUniforms(); own.uRimCol = { value: ENV.rimCol.clone() };
  const cm = (op) => celMat(Object.assign({}, op, { own }));
  const cloth = hero ? 0x2a2f5e : role === 'neko' ? 0x17bba9 : role === 'mufu' ? 0x8a8da2 : 0xd9604c, pants = hero ? 0x1d1f3a : 0x23263f, skin = 0xf0c8a8, hair = hero ? 0x2d2f56 : 0x3a2418;
  const mC = cm({ color: cloth, name: 'si_cloth' }), mP = cm({ color: pants, name: 'si_pants' }), mS = cm({ color: skin, kind: 1, name: 'si_skin' }), mH = cm({ color: hair, kind: 3, th: 0.5, name: 'si_hair' }), mW = cm({ color: hero ? 0xd8dde8 : 0x8a5a3a, kind: hero ? 5 : 0, name: 'si_weapon' });
  const SEG = [['hips', 'spine', 0.13, mP], ['spine', 'upperChest', 0.14, mC], ['upperChest', 'neck', 0.13, mC], ['leftUpperArm', 'leftLowerArm', 0.045, mC], ['leftLowerArm', 'leftHand', 0.04, mS], ['rightUpperArm', 'rightLowerArm', 0.045, mC], ['rightLowerArm', 'rightHand', 0.04, mS],
    ['leftUpperLeg', 'leftLowerLeg', 0.065, mP], ['leftLowerLeg', 'leftFoot', 0.05, mS], ['rightUpperLeg', 'rightLowerLeg', 0.065, mP], ['rightLowerLeg', 'rightFoot', 0.05, mS], ['leftFoot', 'leftToes', 0.04, mP], ['rightFoot', 'rightToes', 0.04, mP]];
  const unit = new THREE.CylinderGeometry(0.85, 1, 1, 10), meshes = [];   // 単位の円柱（半径 1・長さ 1）。関節の隙間が出ないよう少し長めに置く
  const segs = SEG.map(([a, b, r, m]) => { const me = new THREE.Mesh(unit, m); rr.add(me, outlineOf(me, m, 0.002)); meshes.push(me); return { a, b, r: r * s, me, line: rr.children[rr.children.length - 1] }; });
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.105 * s, 14, 10), mS), hairM = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), mH);
  rr.add(headM, hairM, outlineOf(headM, mS, 0.002)); meshes.push(headM, hairM);
  const L = hero ? 0.78 * s : 1.7, wpn = new THREE.Mesh(new THREE.CylinderGeometry(hero ? 0.008 : 0.016, hero ? 0.012 : 0.016, L, 6), mW); rr.add(wpn); meshes.push(wpn);
  const back = hero ? 0 : 0.45;   // 棒は後ろから 0.45m を握る
  const board = buildBoard(s, cm, hero ? 0x23203a : 0x3a2226); rr.add(board);
  if (!hero) mir.scale.x = -1;
  const st = { anim: hero ? 'ride' : 'e_ride', t: 0, animT: 0, rate: 1, stiff: 1 };
  const filt = new PoseFilter(), up = V(0, 1, 0), dd = V(), hz = V(), qq = new THREE.Quaternion();
  const C = { filt, ext: { flip: 0, jy: 0, ry: 0, leanX: 0, leanZ: 0, by: 0, bspin: 0, bf: 0, bjy: 0, headYaw: 0, headK: 0 }, root, mir, mv, rr, vrm: null, rig, own, meshes, board, cloth: null, streamers: [], role, s, standIn: true, holdMul: 1, edge: 0, edgeT: 0, desatT: 0, rim: 0, rimT: 0, anim: st.anim, animT: 0, animDur: 1 };
  fallKit(C, parent, board, rr, s, own); hitRimKit(C, own);
  C.play = (name, op = {}) => { let n = hero ? name : mapName(RIVALS[role] ? role : 'teisoku', name); if (!ANIMS[n] && ANIMS[name]) n = name; if (!ANIMS[n]) n = hero ? 'ride' : mapName(RIVALS[role] ? role : 'teisoku', 'ride');
    if (ANIMS[n].vars) { n = pickTrick(n, op.trick, C._tm || (C._tm = {}), st.t); C.trickName = n; }
    st.anim = n; st.animT = 0; const d = ANIMS[n]; st.stiff = op.stiff || d.stiff || (/ride$|^idle$/.test(n) ? 0.4 : 1); if (op.snap) { filt.reset(); rig.resetIK(); } st.rate = (d.rival ? d.fit : FIT.test(n)) && op.dur > 0 ? d.dur / op.dur : 1; C.animRaw = n; C.anim = name; C.animT = 0; C.animDur = d.dur / st.rate; trkStart(C, n, st.rate); };
  const place = (me, a, b, r) => { dd.subVectors(b, a); const l = Math.max(1e-3, dd.length()); me.position.lerpVectors(a, b, 0.5); me.quaternion.setFromUnitVectors(up, dd.multiplyScalar(1 / l)); me.scale.set(r, l + r * 0.9, r); };
  const tipL = V(), gripL = V(), tailL = V();
  C.update = (dtIn) => { const dt = Math.min(dtIn, 1 / 30); st.t += dt; const d = ANIMS[st.anim]; st.animT += dtIn * st.rate; C.animT = st.animT / st.rate;
    if (!d.loop && st.animT > d.dur + 0.12 && !(d.rival ? d.hold : HOLD.test(st.anim))) C.play('ride');
    const P = filt.step(dtIn, (lead) => sample(st.anim, st.animT + lead * st.rate, 0), st.stiff); if (C.poseMod) C.poseMod(P, dtIn); if (C.poseAdd) C.poseAdd(P, dtIn);
    { const X = C.ext; rig.ext.by = X.by; rig.ext.headYaw = X.headYaw; rig.ext.headK = X.headK; boardStep(C, rig, dtIn, s); rig.solve(P, dtIn); { const fa = X.flip || 0, pc = 0.95 * rig.s; mv.position.set(0, rig.jy + X.jy + pc * (1 - Math.cos(fa)), -pc * Math.sin(fa)); mv.rotation.set(X.leanX + fa, X.ry, X.leanZ, 'YXZ'); C.applyFall(mv, pc); sepApply(C, dt); }   // flip：宙返り（体の中心を軸に、板ごと回る）。applyFall：倒れ（板から離れて転がる・光へ溶ける）
      boardPlace(C, rig, dtIn, s); }
    for (const g of segs) { place(g.me, rig.wp[g.a], rig.wp[g.b], g.r); g.line.position.copy(g.me.position); g.line.quaternion.copy(g.me.quaternion); g.line.scale.copy(g.me.scale); }
    headM.position.copy(rig.wp.head).add(hz.set(0, 0.07 * s, 0).applyQuaternion(rig.wq.head)); hairM.position.copy(headM.position).add(hz.set(0, 0.012 * s, -0.01 * s).applyQuaternion(rig.wq.head)); hairM.quaternion.copy(rig.wq.head);
    rr.children.forEach((c) => { if (c.userData.isLine && c.geometry === headM.geometry) c.position.copy(headM.position); });
    const ax = hz.set(0, 0, 1).applyQuaternion(rig.wq.rightHand); gripL.copy(rig.wp.rightHand); tipL.copy(gripL).addScaledVector(ax, L - back); tailL.copy(gripL).addScaledVector(ax, -back);
    wpn.position.copy(tipL).lerp(tailL, 0.5); wpn.quaternion.setFromUnitVectors(up, ax);
    root.updateMatrixWorld(true);
    own.uHeadSize.value = 0.108 * s; own.uHeadPos.value.copy(headM.position).applyMatrix4(rr.matrixWorld);
    const k = 1 - Math.exp(-Math.max(dt, 1 / 240) * 14); C.edge += ((+C.edgeT || 0) - C.edge) * k; own.uEdge.value = C.edge; own.uDesat.value += (C.desatT - own.uDesat.value) * k;
    C.rim += (C.rimT - C.rim) * k; own.uRimCol.value.copy(ENV.rimCol).multiplyScalar(1 + 1.5 * C.rim).lerp(RIM_HOT, Math.min(0.5, 0.3 * C.rim)); C.whiteTick(); };
  const W = (p, out) => out.copy(p).applyMatrix4(rr.matrixWorld);
  C.tip = (out) => W(tipL, out); C.grip = (out) => W(gripL, out); C.tail = (out) => W(tailL, out);
  C.chest = (out) => W(rig.wp.upperChest, out); C.head = (out) => out.copy(own.uHeadPos.value); C.neck = (out) => W(rig.wp.neck, out);
  C.lhand = (out) => W(rig.wp.leftHand, out);
  C.trailAnchor = (out) => board.localToWorld(out.set(-0.42 * s, 0.03 * s, 0));
  C.setEdge = (on) => { C.edgeT = on ? 1 : 0; };
  C.flash = (on) => { if (on) own.uFlash.value.setRGB(hero ? 0.03 : 0.04, hero ? 0.035 : 0.018, hero ? 0.12 : 0.008); else own.uFlash.value.setRGB(0, 0, 0); };   // 当たりの瞬きの足し色。相手は旧 (0.10, 0.06, 0.03) だと珊瑚赤が肌色〜カーキに見えた（docs/75 §10.3）ので弱く赤寄りに
  C.setExpression = () => {}; C.setFacing = (f) => { mir.scale.x = f < 0 ? -1 : 1; }; C.syncTo = () => {}; C.glint = () => {}; C.dispose = () => { parent.remove(root); root.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); C.disposed = true; }; C.reset = () => { filt.reset(); rig.resetIK(); };
  C.stats = () => ({ meshes: meshes.length, tris: 0, atlasPx: 0, atlasMB: 0, springJoints: 0, standIn: true });
  C.play(hero ? 'ride' : 'e_ride', { loop: true }); for (let i = 0; i < 5; i++) C.update(1 / 60);
  return C;
}
