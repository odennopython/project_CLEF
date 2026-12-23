// native.js：素の見た目（docs/99）。見本の VRM を、見本の MToon の材質・元の絵（高解像度の KTX2）・VRM の揺れ物（vrm.springBoneManager）のまま描く。
//   作り替え（nagi.js の buildNagi）を通らない。変えるのは服の色（材質のシェーダーで、絵の明るさを保ったまま染める）と、遊びに要る最小の物（得物・板。chars.js）だけ。?look=old で前の作り替え。
//   (1) 部品の束ね：同じ材質の primitive を 1 つの形へ（頂点の列は共有なので索引を繋ぐだけ）。描画回数：B 94→31、A 90→24、C 135→21（線を含む）。表情（モーフ）のある顔は束ねない（表情の結び付きが primitive を指す）。
//   (2) 隠れた肌：体の肌の材質（MASK）で、絵が透明（服の下）の三角形を捨てる（描いても捨てられる画素なので見た目は変わらない。線の三角形も減る）。
//   (3) 絵：assets/vrm/tex/<A|B|C>/ の KTX2（tools/vrm_tex.py・vrm_tex.mjs）へ差し替える。法線の絵（16 画素へ縮めた物）は外す。低い画質ではミップの先頭を捨てる（顔の肌と瞳は残す）。
//   (4) 後処理の約束（post.js・grade.js）：不透明・切り抜きの材質は α＝−0.0006（人物の印。shade.js と同じ）。半透明は α を書かない（CustomBlending で α の係数を 0・1）。
//   (5) 光：MToon は three の光を受ける。場面の ENV（shade.js：太陽の向き・色、陰の色）から平行光と環境光を毎コマ作る。陰の色（shadeColor）と硬さ（toony）は見本のまま。
import { ktx2 } from './ktx2.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ENV, outlineOf, SHARED } from './shade.js';
import { loft } from './nagi.js';
import { lineHull, loadHullBake } from './lod.js';
import { WEAR_ON, wearPrep, paintSuit, wearSpec } from './wear.js';   // 装い（docs/116）：下の服（体の肌を上衣の材質で描く）と合羽
import { step as budgetStep } from './budget.js';
import { BODY_DIR } from './bodysrc.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
const kindOf = (n) => /EYE/i.test(n) ? 4 : /Face_\d|Face_00/i.test(n) && /SKIN/i.test(n) ? 2 : /HAIR/i.test(n) ? 3 : /SKIN/i.test(n) ? 1 : /FACE/i.test(n) ? 4 : 0;
export const OLD_LOOK = typeof location !== 'undefined' && /[?&]look=old(&|$)/.test(location.search);
let RENDERER = null; export const setRenderer = (r) => { RENDERER = r; };

// ───────── 光（場面に 1 組）─────────
// 係数は目で合わせた（docs/99 §4）。日向＝ENV.sunCol×SUN＋陰の色×AMB、陰＝見本の shadeColor×ENV.sunCol×SUN＋陰の色×AMB
export const LIGHT_K = { sun: 0.65, amb: 0.35, sat: 0.6, night: { sun: 1.0, amb: 1.4 } };
{ const m = typeof location !== 'undefined' && location.search.match(/[?&]nlk=([\d.]+),([\d.]+)/); if (m) { LIGHT_K.sun = +m[1]; LIGHT_K.amb = +m[2]; } }   // 調整用：?nlk=日向,環境
let LT = null;
function lights(obj) {
  let sc = obj; while (sc.parent) sc = sc.parent;
  if (LT && LT.scene === sc) return LT;
  const dir = new THREE.DirectionalLight(0xffffff, Math.PI), amb = new THREE.AmbientLight(0xffffff, Math.PI);
  dir.name = 'native_sun'; amb.name = 'native_amb'; sc.add(dir, dir.target, amb); LT = { scene: sc, dir, amb }; syncLights(); return LT;
}
export function syncLights() {
  if (!LT) return; const night = ENV.sunDir.y > 0.7 && ENV.shadeCol.b < 0.35 && ENV.shadeCol.r < 0.2, k = night ? LIGHT_K.night : LIGHT_K;   // 夜（main.js の fitEnvNight：上からの街灯、藍の陰）
  LT.dir.color.copy(ENV.sunCol).multiplyScalar(k.sun); { const c = LT.dir.color, l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, w = LIGHT_K.sat; c.setRGB(l + (c.r - l) * w, l + (c.g - l) * w, l + (c.b - l) * w); }   /* 彩度を少し抜く：見本の日焼けの肌は、夕日の濃い橙をそのまま掛けると街から浮いた橙になる（S5 の明け方） */ LT.dir.position.copy(ENV.sunDir).multiplyScalar(20); LT.dir.target.position.set(0, 0, 0);
  LT.amb.color.copy(ENV.shadeCol).multiplyScalar(k.amb);
}

// ───────── 材質のシェーダーへ差し込む（MToon の onBeforeCompile の後に）─────────
const NL_GLSL = `
uniform vec3 uNlDyeT, uNlDyeB, uNlDyeS, uNlDyeW, uNlDyeL, uNlHair, uNlSkin, uNlBrow, uNlIris, uFlash, uNlRimCol, uNlWear3, uNlWearSh; uniform float uNlHairW, uNlSkinW, uNlIrisW, uDesat, uNlRim; uniform vec4 uHit; uniform vec3 uHitCol; uniform vec3 uFxPos, uFxCol, uFxPos2, uFxCol2; uniform float uFxRad;
vec3 nlHsv(vec3 c){ vec4 K = vec4(0., -1./3., 2./3., -1.); vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g)); vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r)); float d = q.x - min(q.w, q.y); return vec3(abs(q.z + (q.w - q.y)/(6.*d + 1e-10)), d/(q.x + 1e-10), q.x); }
vec3 nlRgb(vec3 c){ vec3 p = abs(fract(c.xxx + vec3(1., 2./3., 1./3.))*6. - 3.); return c.z*mix(vec3(1.), clamp(p - 1., 0., 1.), c.y); }
vec3 nlDye(vec3 c, vec3 dye, float w, float lift){ float l = dot(c, vec3(.2126,.7152,.0722)); return mix(c, dye*mix(pow(l, .8)*1.12, .45 + .62*pow(l, .6), lift), w); }   // 絵の明るさ（しわ・縫い目・柄）を残して色だけ替える。lift：暗い布を明るい色へ（無風の灰白）
vec3 nlTint(vec3 c){
#if NL_KIND == 1
  #ifdef NL_WEAR
  return mix(mix(uNlDyeT, uNlDyeB, c.g), uNlWear3, c.b)*(c.r*1.28);   // 下の服（wear.js の paintSuit）：R＝明るさ、G＝手甲と脚絆、B＝帯と紐
  #else
  return nlDye(c, uNlDyeT, uNlDyeW.x, uNlDyeL.x);
  #endif
#elif NL_KIND == 2
  return nlDye(c, uNlDyeB, uNlDyeW.y, uNlDyeL.y);
#elif NL_KIND == 3
  return nlDye(c, uNlDyeS, uNlDyeW.z, uNlDyeL.z);
#elif NL_KIND == 4
  vec3 h = nlHsv(c); h.x = fract(h.x + uNlHair.x); h.y = clamp(h.y*uNlHair.y, 0., 1.); h.z = h.z*uNlHair.z; return mix(c, nlRgb(h), uNlHairW);   // 髪：色相を回し彩度・明度を掛ける（明るさの階調とインナーの色の差は残る）
#elif NL_KIND == 5
  float g = dot(c, vec3(.2126,.7152,.0722)); return mix(c, vec3(g)*vec3(1.02, 1.0, 1.0) + .02, uNlSkinW)*uNlSkin;   // 肌：彩度を抜く（無風、最大 3 割）＋色を掛ける（見た目の差分）
#elif NL_KIND == 6
  return c*uNlBrow;   // 眉（雑魚の型の顔の散らし、docs/139 §10。既定 1＝そのまま）
#elif NL_KIND == 7
  if (uNlIrisW <= 0.) return c; vec3 h = nlHsv(c); h.x = fract(h.x + uNlIris.x); h.y = clamp(h.y*uNlIris.y, 0., 1.); h.z = h.z*uNlIris.z; return mix(c, nlRgb(h), uNlIrisW);   // 瞳の色（既定 0＝そのまま）
#else
  return c;
#endif
}
vec3 nlFx(vec3 p, vec3 n){ vec3 o = vec3(0.); vec3 d = uFxPos - p; float l = length(d); float a = max(0., 1. - l/uFxRad); o += uFxCol*a*a*(.3 + .7*max(dot(n, d/max(l, 1e-3)), 0.));
  d = uFxPos2 - p; l = length(d); a = max(0., 1. - l/uFxRad); o += uFxCol2*a*a*(.3 + .7*max(dot(n, d/max(l, 1e-3)), 0.)); return o; }   // 手応えの光（火花・弾き）が人物も照らす（shade.js の fxL と同じ）
vec3 nlPost(vec3 col, vec3 n, vec3 v, vec3 base, vec3 vp){
  { mat4 iv = inverse(viewMatrix); vec3 wp = (iv*vec4(-vp, 1.)).xyz, wn = normalize(mat3(iv)*n); col += base*nlFx(wp, wn)*.35; }
  float fr = 1. - clamp(dot(n, v), 0., 1.);
  col += uNlRimCol*uNlRim*pow(fr, 3.);
  if (uHit.w > 0.) { vec3 wn = normalize(mat3(inverse(viewMatrix))*n); col += uHitCol*uHit.w*smoothstep(.62, .97, fr)*(.1 + .9*max(dot(wn, uHit.xyz), 0.)); }   // 当たりの輪郭の光（clash.js、docs/101 §10）：面は塗らず、縁を当たりの来た側へ                                       // よろけ：縁が光る（chars.js の C.rim）
  col = mix(vec3(dot(col, vec3(.2126,.7152,.0722))), col, 1. - uDesat);     // よろけ：色が少し抜ける
  return col + uFlash;                                                       // 当たりの瞬き
}
`;
// docs/127 §8.31・§8.32：部位（NL_KIND）を定義でなく材質ごとの uniform（uNlKind）で分ける＝部位ごとに program を分けない（主人公 15→10 本）。
//   計算は同じ（nlTint の分岐の中身は前の文のまま。#if を実行時の if に替えるだけ）。?nlkind=1 で入（既定は切＝部位ごとの定義）
const NLK_U = /[?&]nlkind=1\b/.test(typeof location !== 'undefined' ? location.search : '');   // 既定は切（統括 2026-12-14：画素がビット単位で同じでない＝S4 の髪で 9 画素、S7 で遮りの判定を通してカメラが動く。効きは iPhone の link の時間で決める。docs/127 §8.32）
const NL_GLSL_U = (() => { const i = NL_GLSL.indexOf('vec3 nlTint(vec3 c){'), j = NL_GLSL.indexOf('#endif\n}', i) + '#endif\n}'.length; if (i < 0 || j < i) return null;
  const t = NL_GLSL.slice(i, j).replace(/^#if NL_KIND == (\d)$/m, '  if (uNlKind == $1) {').replace(/^#elif NL_KIND == (\d)$/gm, '  } else if (uNlKind == $1) {').replace(/\n#else\n  return c;\n#endif\n}$/, '\n  }\n  return c;\n}');
  return /NL_KIND/.test(t) ? null : NL_GLSL.slice(0, i) + 'uniform int uNlKind;\n' + t + NL_GLSL.slice(j); })();
const kindDefine = (name, role) => /Tops/i.test(name) ? 1 : /Bottoms/i.test(name) ? 2 : /Shoes/i.test(name) ? 3 : /HAIR/i.test(name) ? 4 : /SKIN/i.test(name) ? 5 : /FaceBrow/i.test(name) ? 6 : /EyeIris/i.test(name) ? 7 : 0;
function patchMat(m, NU) {
  if (!m || !m.isMToonMaterial || m.userData.nlPatched) return; m.userData.nlPatched = true;
  const K = kindDefine(m.name), trans = !!m.transparent, WR = m.userData.nlWear ? 1 : 0;
  if (trans) { m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendEquationAlpha = THREE.AddEquation; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; }   // 半透明は α の通り道を残す（下の α＝人物・空・水たまりの印をそのまま）
  const ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (ob) ob.call(m, sh, r);
    Object.assign(sh.uniforms, NU);
    let f = sh.fragmentShader;
    const UK = NLK_U && NL_GLSL_U; if (UK) sh.uniforms.uNlKind = { value: K };   // 材質ごと（NU は人ごとの共有なので入れない）
    f = (UK ? '' : '#define NL_KIND ' + K + '\n') + (WR ? '#define NL_WEAR 1\n' : '') + f.replace('#include <lights_pars_begin>', (UK ? NL_GLSL_U : NL_GLSL) + '\n#include <lights_pars_begin>');
    f = f.replace('diffuseColor *= sampledDiffuseColor;', 'diffuseColor *= sampledDiffuseColor;\n    diffuseColor.rgb = nlTint(diffuseColor.rgb);');
    f = f.replace('material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;', 'material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;\n    material.shadeColor = nlTint(material.shadeColor);\n    #ifdef NL_WEAR\n    material.shadeColor *= uNlWearSh;\n    #endif');
    const tail = 'gl_FragColor = vec4( col, diffuseColor.a );', i = f.lastIndexOf(tail);
    if (i >= 0) { const j = f.indexOf('postCorrection();', i) + 'postCorrection();'.length; f = f.slice(0, i) + 'col = nlPost(col, normal, viewDir, diffuseColor.rgb, vViewPosition);\n  ' + f.slice(i, j) + (trans ? '' : '\n  gl_FragColor.a = -0.0006;') + f.slice(j); }   // α＝−0.0006：人物の印（post.js の bloom の入口で人物のにじみを弱める。shade.js と同じ）
    else console.warn('[native] MToon の終わりの行が見つからない：' + m.name);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => (ok ? ok.call(m) : '') + '|nl' + (NLK_U && NL_GLSL_U ? 'u' : K) + (trans ? 't' : 'o') + (WR ? 'w' : '');
  m.needsUpdate = true;
}
export function nativeUniforms(own) {
  return { uNlDyeT: { value: new THREE.Color(1, 1, 1) }, uNlDyeB: { value: new THREE.Color(1, 1, 1) }, uNlDyeS: { value: new THREE.Color(1, 1, 1) }, uNlDyeW: { value: new THREE.Vector3(0, 0, 0) }, uNlDyeL: { value: new THREE.Vector3(0, 0, 0) },
    uNlHair: { value: new THREE.Vector3(0, 1, 1) }, uNlHairW: { value: 0 }, uNlSkin: { value: new THREE.Vector3(1, 1, 1) }, uNlSkinW: { value: 0 }, uNlBrow: { value: new THREE.Vector3(1, 1, 1) }, uNlIris: { value: new THREE.Vector3(0, 1, 1) }, uNlIrisW: { value: 0 },
    uDesat: own.uDesat, uFlash: own.uFlash, uHit: own.uHit || { value: new THREE.Vector4(0, 1, 0, 0) }, uHitCol: own.uHitCol || { value: new THREE.Color(2.2, 1.9, 1.5) }, uFxPos: SHARED.uFxPos, uFxCol: SHARED.uFxCol, uFxPos2: SHARED.uFxPos2, uFxCol2: SHARED.uFxCol2, uFxRad: SHARED.uFxRad, uNlRim: { value: 0 }, uNlRimCol: { value: new THREE.Color(1.6, 1.4, 1.15) }, uNlWear3: { value: new THREE.Color(1, 1, 1) }, uNlWearSh: { value: new THREE.Color(0.6, 0.58, 0.76) } };
}

// ───────── 服の色（人物ごと。rivals.js の色の主題を、素の絵の上で染める）─────────
// dye：線形の色。w：染める強さ（0＝見本のまま）。hair：[色相の回転, 彩度の倍率, 明度の倍率, 強さ]
const lin = (hex) => new THREE.Color(hex);
export const DYES = {
  hero: null,   // 主人公は見本 B の服のまま（紺の上着・白い袖・桃のスカート）
  teisoku: { top: lin(0xec5c4a), bot: lin(0x24223a), shoe: null, w: [1, 0.85, 0], hair: [0.0, 1.05, 0.55, 1] },                 // 定速会：珊瑚赤の上着、暗い紺の下衣、焦げ茶の髪
  neko: { top: lin(0x17bba9), bot: lin(0x12333a), shoe: lin(0x12333a), w: [1, 0.85, 0.6], hair: [0.47, 0.5, 0.45, 1] },     // 猫足：青緑の上着（フードと同じ）、深い青緑の下衣・靴、黒に近い青緑の髪
  mufu: { top: lin(0xdfe0ea), bot: lin(0x3d3f52), shoe: null, w: [1, 0.6, 0], lift: [1, 0.3, 0], hair: [0.62, 0.12, 9.0, 1], skin: 0.3 },     // 無風：灰白の上着、灰の下衣、灰白の髪（黒を明るく。階調は残る）、肌は 3 割だけ色を抜く
};
const _hsv = (c) => { const mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b), d = mx - mn; let h = 0; if (d > 1e-6) h = mx === c.r ? ((c.g - c.b) / d) % 6 : mx === c.g ? (c.b - c.r) / d + 2 : (c.r - c.g) / d + 4; return [((h / 6) + 1) % 1, mx > 0 ? d / mx : 0, mx]; };
const _rgb = (h, s, v, out) => { const f = (n) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return out.setRGB(f(5), f(3), f(1)); };
// 見た目（chars.js の LOOKS）を、役の染めに重ねる：cloth＝[色相の回転, 彩度×, 明度×]（基準の色相は役の上着の色）、dark＝下衣の色×、hair＝[暗い色, 明るい色]、skin＝肌×
export function applyDye(NU, role, K, sp) {   // sp：装いの組（wear.js）。あれば上衣・下衣・靴の染めは組の下の服の色。返り値：その人の色（見た目の差分の服の色。合羽の差し色に使う）
  if (sp) { NU.uNlDyeT.value.set(sp.suit[0]); NU.uNlDyeB.value.set(sp.suit[1]); NU.uNlWear3.value.set(sp.suit[2]); NU.uNlDyeS.value.set(sp.shoe); NU.uNlDyeW.value.set(1, 1, 0.92); NU.uNlDyeL.value.set(0, 0, 0); }
  const D = DYES[role]; if (!D) { if (K && K.hair && K.kumi) { const [h, s, v] = _hsv(new THREE.Color(...K.hair[1])); NU.uNlHair.value.set(h - 0.05, Math.max(0.05, s / 0.55), Math.max(0.3, v / 0.35)); NU.uNlHairW.value = 1; } return null; }   // 得物の役の体（EB）は染めの表に無い：雑魚の型（K.kumi）の時だけ髪を染める（docs/139 §12。?looks=0 は今のまま）
  const top = D.top.clone(), w = D.w.slice();
  if (K && K.cloth && (K.cloth[0] || K.cloth[1] !== 1 || K.cloth[2] !== 1)) { const [h, s, v] = _hsv(D.top); _rgb((h + K.cloth[0] + (K.key && role !== 'neko' ? K.key : 0) + 1) % 1, Math.min(1, s * K.cloth[1]), Math.min(1.2, v * K.cloth[2]), top); }
  if (!sp) { NU.uNlDyeT.value.copy(top); NU.uNlDyeB.value.copy(D.bot); if (K && K.dark) NU.uNlDyeB.value.multiply(new THREE.Color(...K.dark.map((x) => Math.min(x, 3))));
    NU.uNlDyeS.value.copy(D.shoe || D.bot); NU.uNlDyeW.value.set(w[0], w[1], w[2]); NU.uNlDyeL.value.set(...(D.lift || [0, 0, 0])); }
  let hr = D.hair; if (K && K.hair) { const [h, s, v] = _hsv(new THREE.Color(...K.hair[1])); hr = [h - 0.05, Math.max(0.05, s / 0.55), Math.max(0.3, v / 0.35), 1]; }
  NU.uNlHair.value.set(hr[0], hr[1], hr[2]); NU.uNlHairW.value = hr[3];
  NU.uNlSkinW.value = D.skin || 0; NU.uNlSkin.value.set(...(K && K.skin ? K.skin : [1, 1, 1]));
  NU.uNlBrow.value.set(...(K && K.brow ? K.brow : [1, 1, 1])); if (K && K.iris) { NU.uNlIris.value.set(K.iris[0], K.iris[1], K.iris[2]); NU.uNlIrisW.value = 1; } else NU.uNlIrisW.value = 0;   // 顔の散らし（雑魚の型、docs/139 §10）
  return K && K.cloth && (K.cloth[0] || K.cloth[1] !== 1 || K.cloth[2] !== 1) ? top : null;
}

// ───────── 部品の束ね・隠れた肌・絵 ─────────
function withIndex(g, idx, mat) {   // 同じ頂点の列（BufferAttribute を共有）のまま、索引だけを替えた形（clone は頂点を写してしまい、束ねで共有と見なせなくなる）
  const n = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) n.setAttribute(k, g.attributes[k]);
  n.morphAttributes = g.morphAttributes; n.morphTargetsRelative = g.morphTargetsRelative; n.setIndex(new THREE.BufferAttribute(new (g.index.array.constructor)(idx), 1));
  if (Array.isArray(mat)) for (let i = 0; i < mat.length; i++) n.addGroup(0, idx.length, i); return n;
}
function mergePrims(vrm) {
  const groups = new Map(); let before = 0, after = 0;
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; before++; o.frustumCulled = false;
    if (o.geometry.morphAttributes.position && o.geometry.morphAttributes.position.length) return;   // 表情のある形は束ねない
    const mk = (Array.isArray(o.material) ? o.material.map((m) => m.name).join(',') : o.material.name) + '|' + o.renderOrder, key = o.parent.uuid + '|' + mk;
    (groups.get(key) || groups.set(key, []).get(key)).push(o); });
  for (const list of groups.values()) {
    if (list.length < 2) continue; const a = list[0], ga = a.geometry, names = Object.keys(ga.attributes);
    const shared = list.every((o) => names.every((n) => o.geometry.attributes[n] === ga.attributes[n]) && o.geometry.index);
    let g;
    if (shared) { let n = 0; for (const o of list) n += o.geometry.index.count; const I = new (ga.index.array.constructor === Uint16Array && ga.attributes.position.count < 65536 ? Uint16Array : Uint32Array)(n); let k = 0; for (const o of list) { I.set(o.geometry.index.array, k); k += o.geometry.index.count; }
      g = new THREE.BufferGeometry(); for (const nm of names) g.setAttribute(nm, ga.attributes[nm]); g.setIndex(new THREE.BufferAttribute(I, 1)); }
    else { g = mergeGeometries(list.map((o) => { const c = o.geometry.clone(); c.clearGroups(); return c; }), false); if (!g) continue; }
    g.clearGroups(); if (Array.isArray(a.material)) for (let i = 0; i < a.material.length; i++) g.addGroup(0, g.index.count, i);
    a.geometry = g; for (const o of list.slice(1)) { o.removeFromParent(); if (!shared) o.geometry.dispose(); }
  }
  vrm.scene.traverse((o) => { if (o.isSkinnedMesh) after++; });
  return { before, after };
}
function cullHiddenSkin(vrm) {   // nagi.js の「服の下に隠れて見えない肌」と同じ判定（7 点の標本の α がどれも 100 以下）
  let cut = 0;
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const m0 = Array.isArray(o.material) ? o.material[0] : o.material; if (!/Body_00_SKIN/i.test(m0.name) || !m0.map || !m0.map.image) return;
    const im = m0.map.image, w = im.width, h = im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); const D = cx.getImageData(0, 0, w, h).data; cv.width = cv.height = 0;
    const UV = o.geometry.attributes.uv, I = o.geometry.index.array, keep = [];
    const al = (u, v) => { const x = Math.min(w - 1, Math.max(0, Math.floor(u * w))), y = Math.min(h - 1, Math.max(0, Math.floor(v * h))); return D[(y * w + x) * 4 + 3]; };
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2]; let vis = 0;
      for (const [wa, wb, wc] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) if (al(UV.getX(a) * wa + UV.getX(b) * wb + UV.getX(c) * wc, UV.getY(a) * wa + UV.getY(b) * wb + UV.getY(c) * wc) > 100) { vis = 1; break; }
      if (vis) keep.push(a, b, c); else cut++; }
    o.geometry = withIndex(o.geometry, keep, o.material); });
  return cut;
}
// 線（MToon の背面の殻）を簡略化した別の形で描く（lod.js の lineHull。本体は元の細かさのまま）。線は「裏返して膨らませた殻」なので細かさは要らない。三角形：B の線 26k→約 8k
async function hullOutlines(vrm, s, keep, bake, brk = () => null) {   // brk：先に作る相手は殻ごとにコマへ戻す（docs/127）
  const list = []; vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const ol = Array.isArray(o.material) && o.material.length === 2 && o.material[1].isOutline; if (ol || (o.geometry.index.count / 3 > 1500 && !(o.geometry.morphAttributes.position || []).length)) list.push(o); });
  let before = 0, after = 0, proxy = 0;
  for (const o of list) { await brk(); const g = o.geometry, ol = Array.isArray(o.material) && o.material.length === 2, mm = ol ? o.material[0] : o.material;
    const hg = lineHull(g, { bake, body: true, sample: () => [255, 255, 255, 255], white: [0, 0], keep, maxErr: 0.006 * s, pad: 0, flip: 0.9, wPen: 3e-6 * s * s, cPen: 6e-6 * s * s, uvPen: 1e-3 * s * s });
    const mk = (mat, tag) => { const m = new THREE.SkinnedMesh(hg, mat); m.bind(o.skeleton, o.bindMatrix); m.frustumCulled = false; m.renderOrder = o.renderOrder; m.name = o.name + '_' + tag; m.userData[tag] = o;
      if (o.morphTargetInfluences) { m.morphTargetInfluences = o.morphTargetInfluences; m.morphTargetDictionary = o.morphTargetDictionary; } o.parent.add(m); return m; };
    if (ol) { before += g.index.count / 3; after += hg.index.count / 3; mk(o.material[1], 'nlLine'); o.material = mm; g.clearGroups(); }
    if (!(g.morphAttributes.position || []).length) { const px = mk(mm, 'nlProxy'); px.visible = false; proxy += hg.index.count / 3; }   // 代役（遠い相手・映り込み）：同じ材質・同じ UV のまま簡略化した形
  }
  return { before, after, proxy };
}
// 映り込み（雨の夜の濡れた路面）の代役：代役の形を 1 つに束ね、色は見本の小さな絵（512）から頂点へ焼く。セル塗り（shade.js）で 1 回の描画（前の作り替えの代役と同じ考え）
function mirrorProxy(vrm, cm) {
  const px = []; vrm.scene.traverse((o) => { if (o.userData.nlProxy) px.push(o); }); if (!px.length) return null;
  const b0 = px[0].bindMatrix; if (!px.every((o) => o.bindMatrix.equals(b0) && o.skeleton === px[0].skeleton)) return null;
  const imgs = new Map(), pix = (im) => { let d = imgs.get(im); if (!d) { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0); d = { w: im.width, h: im.height, D: cx.getImageData(0, 0, im.width, im.height).data }; cv.width = cv.height = 0; imgs.set(im, d); } return d; };
  const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const kinds = [];
  const geos = px.map((o) => { const g = o.geometry, n = g.attributes.position.count, UV = g.attributes.uv, m = o.material, im = m.map && m.map.image, d = im ? pix(im) : null, col = new Float32Array(n * 3), f = m.uniforms && m.uniforms.litFactor ? m.uniforms.litFactor.value : { r: 1, g: 1, b: 1 }; const wr = !!m.userData.nlWear; kinds.push([n, wr ? 9 : kindDefine(m.name || '')]);
    for (let i = 0; i < n; i++) { let r = 1, gg = 1, b = 1; if (d) { const x = Math.min(d.w - 1, Math.max(0, Math.floor((UV.getX(i) % 1 + 1) % 1 * d.w))), y = Math.min(d.h - 1, Math.max(0, Math.floor((UV.getY(i) % 1 + 1) % 1 * d.h))), k = (y * d.w + x) * 4; if (wr) { r = d.D[k] / 255; gg = d.D[k + 1] / 255; b = d.D[k + 2] / 255; } else { r = s2l(d.D[k]); gg = s2l(d.D[k + 1]); b = s2l(d.D[k + 2]); } } col[i * 3] = r * f.r; col[i * 3 + 1] = gg * f.g; col[i * 3 + 2] = b * f.b; }
    const out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) out.setAttribute(k, g.attributes[k]); out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setIndex(g.index); return out; });
  const g = mergeGeometries(geos, false); if (!g) return null;
  const me = new THREE.SkinnedMesh(g, cm({ vertexColors: true, name: 'native_mirror' })); me.bind(px[0].skeleton, b0); me.frustumCulled = false; me.visible = false; me.userData.nlMirror = true; px[0].parent.add(me);
  { const raw = g.attributes.color.array.slice(), kd = new Uint8Array(raw.length / 3); let i0 = 0; for (const [n, k] of kinds) { kd.fill(k, i0, i0 + n); i0 += n; } me.userData.raw = raw; me.userData.kind = kd; }   // 染めの前の色と部位（代役を本体と同じ色に染め直す。dyeMirror）
  return me;
}
// 囲みの待ち手の代役（docs/01 2026-12-07 の 3）：映り込みの代役（約 15k 三角形）を、さらに二次誤差で潰した形（目標 STAND_TRIS）。
//   遊ぶ距離（画の高さの 1/5 以下）で本体との違いが目立たないこと：服の色（頂点の色＝染めは本体と同じ）と輪郭と得物を残す。骨の重みは元の頂点のまま（スキンが効く）。
//   元の頂点の番号を aSrc に残し、染め直し（dyeMirror）は映り込みの代役の色をそのまま写す。
const STAND_TRIS = 3200;
function standProxy(mirM, s, target = STAND_TRIS, bake) {
  if (!mirM) return null; const t0 = performance.now(), g0 = mirM.geometry, n = g0.attributes.position.count, nf = g0.index.count / 3;
  const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'skinIndex', 'skinWeight', 'uv', 'color']) g.setAttribute(k, g0.attributes[k]);
  const src = new Float32Array(n); for (let i = 0; i < n; i++) src[i] = i; g.setAttribute('aSrc', new THREE.BufferAttribute(src, 1)); g.setIndex(g0.index);
  const hg = lineHull(g, { bake, body: true, sample: () => [255, 255, 255, 255], white: [0, 0], keep: Math.min(1, target / nf), maxErr: 0.05 * s, pad: 0, flip: 0.5, wPen: 2e-5 * s * s, cPen: 4e-5 * s * s, uvPen: 0 });
  const me = new THREE.SkinnedMesh(hg, mirM.material); me.bind(mirM.skeleton, mirM.bindMatrix); me.frustumCulled = false; me.visible = false; me.userData.nlStand = true; mirM.parent.add(me);
  mirM.userData.standM = me; me.userData.ms = Math.round(performance.now() - t0); return me;
}
// 代役（映り込み・囲みの待ち手）の頂点の色を、本体の材質と同じ染め（nlTint の写し）で焼き直す。見た目（LOOKS）が変わるたびに呼ぶ（頂点 1 万前後、1ms 未満）
const _c3 = new THREE.Color();
function dyeMirror(me, NU) {
  if (!me || !me.userData.raw) return; const raw = me.userData.raw, kd = me.userData.kind, out = me.geometry.attributes.color, a = out.array, L = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const dye = (i, c, w, lift) => { const r = a[i], g = a[i + 1], b = a[i + 2], l = Math.max(0, L(r, g, b)), k = (1 - lift) * Math.pow(l, 0.8) * 1.12 + lift * (0.45 + 0.62 * Math.pow(l, 0.6)); a[i] = r + (c.r * k - r) * w; a[i + 1] = g + (c.g * k - g) * w; a[i + 2] = b + (c.b * k - b) * w; };
  const W = NU.uNlDyeW.value, Lf = NU.uNlDyeL.value, H = NU.uNlHair.value, hw = NU.uNlHairW.value, sw = NU.uNlSkinW.value, sk = NU.uNlSkin.value;
  for (let v = 0, i = 0; v < kd.length; v++, i += 3) { a[i] = raw[i]; a[i + 1] = raw[i + 1]; a[i + 2] = raw[i + 2]; const k = kd[v];
    if (k === 10) { const wc = me.userData.wearCol; if (wc) { const r = a[i], g = a[i + 1], b = a[i + 2]; a[i] = wc[0].r * r + wc[1].r * g + wc[2].r * b; a[i + 1] = wc[0].g * r + wc[1].g * g + wc[2].g * b; a[i + 2] = wc[0].b * r + wc[1].b * g + wc[2].b * b; } }   // 焼き込んだ合羽（重み＝布・縁・裏。wearProxy）
    else if (k === 9) { const T = NU.uNlDyeT.value, B = NU.uNlDyeB.value, W3 = NU.uNlWear3.value, r = a[i] * 1.28, g = a[i + 1], b = a[i + 2]; a[i] = ((T.r + (B.r - T.r) * g) * (1 - b) + W3.r * b) * r; a[i + 1] = ((T.g + (B.g - T.g) * g) * (1 - b) + W3.g * b) * r; a[i + 2] = ((T.b + (B.b - T.b) * g) * (1 - b) + W3.b * b) * r; }   // 下の服（nlTint の NL_WEAR の写し）
    else if (k === 1) dye(i, NU.uNlDyeT.value, W.x, Lf.x); else if (k === 2) dye(i, NU.uNlDyeB.value, W.y, Lf.y); else if (k === 3) dye(i, NU.uNlDyeS.value, W.z, Lf.z);
    else if (k === 4 && hw > 0) { _c3.setRGB(a[i], a[i + 1], a[i + 2]); const [h, s0, v0] = _hsv(_c3); _rgb(((h + H.x) % 1 + 1) % 1, Math.min(1, Math.max(0, s0 * H.y)), v0 * H.z, _c3); a[i] += (_c3.r - a[i]) * hw; a[i + 1] += (_c3.g - a[i + 1]) * hw; a[i + 2] += (_c3.b - a[i + 2]) * hw; }
    else if (k === 5) { const gg = L(a[i], a[i + 1], a[i + 2]); a[i] = (a[i] + (gg * 1.02 + 0.02 - a[i]) * sw) * sk.x; a[i + 1] = (a[i + 1] + (gg + 0.02 - a[i + 1]) * sw) * sk.y; a[i + 2] = (a[i + 2] + (gg + 0.02 - a[i + 2]) * sw) * sk.z; } }
  out.needsUpdate = true;
  const st = me.userData.standM; if (st) { const sa = st.geometry.attributes.aSrc.array, sc = st.geometry.attributes.color; for (let i = 0; i < sa.length; i++) { const j = sa[i] * 3; sc.array[i * 3] = a[j]; sc.array[i * 3 + 1] = a[j + 1]; sc.array[i * 3 + 2] = a[j + 2]; } sc.needsUpdate = true; }   // 待ち手の代役は同じ色を写す
}
const FINE = /Face_00|EyeIris/i;
const FAR_HIDE = /EyeHighlight|EyeExtra|FaceEyelash|FaceMouth|Face_00_SKIN/, FAR_HIDE_M = /EyeHighlight|EyeExtra|FaceEyelash|FaceMouth/;   // 遠い相手（画面で顔が 1 割未満）では描かない細部：目の光・目の飾り・まつ毛・口・顔の線（描画回数を 5 減らす。顔の肌は線だけ消す）   // 低い画質でも元の大きさのまま残す絵（顔の肌・瞳）
// 絵は同じ見本（A・B・C）の人物どうしで共有する（囲みで同じ見本の相手が 2〜3 人同時に居る。染めは人物ごとの uniform なので絵は同じ）。持ち主の数を数え、最後の人が捨てる時に GPU から外す。
//   t.userData.refs＝今その絵を使う人物の数（main.js の freeGpu は 2 人以上が使う絵を外さない）、t.userData.bytes＝GPU の大きさ（1 画素 1 バイト）
const TEXC = new Map();
export const texShared = (t) => !!(t && t.userData && t.userData.refs > 1);
async function loadTexShared(key, vrm, opt) {
  const ck = key + '|' + (opt.drop || 0) + (opt.skip ? '|w' : ''); let e = TEXC.get(ck);
  if (!e || e.dead) { e = { p: loadTex(key, vrm, Object.assign({}, opt, { keep: true })), refs: 0, dead: false }; TEXC.set(ck, e); }
  e.refs++; const r = await e.p; for (const t of r.all) t.userData.refs = e.refs;
  const out = applyTex(vrm, r.man, r.texById);
  const release = () => { const own = new Set(r.all); vrm.scene.traverse((o) => { if (!o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) for (const k of ['map', 'shadeMultiplyTexture', 'emissiveMap', 'matcapTexture']) if (m[k] && own.has(m[k])) m[k] = null; });   // 材質から外す（chars.js の deepDispose が共有の絵を GPU から外さない）
    e.refs--; for (const t of r.all) t.userData.refs = e.refs; if (e.refs <= 0) { e.dead = true; TEXC.delete(ck); for (const t of r.all) t.dispose(); } };
  return { tex: r.all, bytes: r.bytes, ms: r.ms, release, shared: e.refs > 1, swapped: out };
}
function applyTex(vrm, man, tex) {
  const out = [];
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const e = man.materials[m.name.replace(/ \(Outline\)$/, '')]; if (!e || !m.isMToonMaterial || m.userData.nlWear) continue;
    const swap = (prop, k) => { const t = e[k] !== undefined && tex[String(e[k])]; if (!t) return; const old = m[prop]; m[prop] = t; if (old && old !== t && !out.includes(old)) out.push(old); };
    swap('map', '_MainTex'); swap('shadeMultiplyTexture', '_ShadeTexture'); swap('emissiveMap', '_EmissionMap'); swap('matcapTexture', '_SphereAdd');
    if (m.normalMap) { if (!out.includes(m.normalMap)) out.push(m.normalMap); m.normalMap = null; }
    m.needsUpdate = true; } });
  for (const t of out) t.dispose(); return out.length;
}
async function loadTex(key, vrm, opt) {
  const base = BODY_DIR + 'tex/' + key + '/', t0 = performance.now();
  let man; try { man = await (await fetch(base + 'tex.json')).json(); } catch (e) { console.warn('[native] 絵の一覧を読めない（見本の絵のまま）', e && e.message); return opt.keep ? { all: [], bytes: 0, man: { materials: {} }, texById: {}, ms: 0 } : { tex: [], bytes: 0 }; }
  const kl = await ktx2(RENDERER);   // 読み手は街の絵と共有（js/ktx2.js、docs/121 A-15。前は人物ごとに作り、変換器を別に読んでいた）
  const tex = {}, need = new Set(); for (const [mn, e] of Object.entries(man.materials)) { if (opt.skip && opt.skip.test(mn)) continue; for (const i of Object.values(e)) need.add(String(i)); }   // 装い：見本の上衣・下衣の絵は読まない
  await Promise.all([...need].filter((i) => man.images[i]).map(async (i) => { const t = await kl.loadAsync(base + i + '.ktx2'); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (man.images[i].role === 'matcap') t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    if (opt.drop && !FINE.test(man.images[i].name) && t.mipmaps && t.mipmaps.length > opt.drop + 3) { t.mipmaps = t.mipmaps.slice(opt.drop); t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height }; }
    if (opt.lean) t.onUpdate = () => { t.mipmaps = []; t.onUpdate = null; };   // GPU へ送った後、CPU 側の画素を捨てる（main.js の街の絵と同じ）
    tex[i] = t; }));
  // 読み手は共有なので捨てない（docs/121 A-15）
  for (const t of Object.values(tex)) { let b = 0, w = t.image.width, h = t.image.height; for (let l = 0; l < (t.mipmaps ? t.mipmaps.length : 1); l++) { b += Math.max(4, w >> l) * Math.max(4, h >> l); } t.userData.bytes = b; }
  if (opt.keep) { let bytes = 0; for (const t of Object.values(tex)) bytes += t.userData.bytes; return { all: Object.values(tex), bytes, man, texById: tex, ms: Math.round(performance.now() - t0) }; }
  const out = []; let bytes = 0;
  vrm.scene.traverse((o) => { if (!o.isSkinnedMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const e = man.materials[m.name.replace(/ \(Outline\)$/, '')]; if (!e || !m.isMToonMaterial) continue;
    const swap = (prop, k) => { const t = e[k] !== undefined && tex[String(e[k])]; if (!t) return; const old = m[prop]; m[prop] = t; if (old && old !== t && !out.includes(old)) out.push(old); };
    swap('map', '_MainTex'); swap('shadeMultiplyTexture', '_ShadeTexture'); swap('emissiveMap', '_EmissionMap'); swap('matcapTexture', '_SphereAdd');
    if (m.normalMap) { if (!out.includes(m.normalMap)) out.push(m.normalMap); m.normalMap = null; }   // 16 画素へ縮めた法線の絵は外す
    m.needsUpdate = true; } });
  for (const t of out) t.dispose();   // 見本の小さな絵（GPU へは送っていない）
  for (const t of Object.values(tex)) { let b = 0, w = t.image.width, h = t.image.height; for (let l = 0; l < (t.mipmaps ? t.mipmaps.length : 1); l++) { b += Math.max(4, w >> l) * Math.max(4, h >> l); } bytes += b; }   // 1 画素 1 バイト（ASTC 4×4・BC7）
  return { tex: Object.values(tex), bytes, ms: Math.round(performance.now() - t0) };
}

// ───────── 得物（nagi.js の小物の作りの写し。体の形・アトラスは作らない）─────────
// 得物の上の座標（docs/100 §6.3・§6.6 の作り直し）：形の主軸（点の散らばりの一番長い向き＝刃・棒の長さ）に沿った距離 m を uv.x、二番目の軸（幅）に沿った距離 m を uv.y。
//   aCrk（崩れの割れ方。得物の形に依らず、形の主軸だけから決まる）：xyz＝裂けて開く向き（幅の軸 × その三角形の側の符号 × 握りから先までの長さ m）、w＝（握り 0 → 先 1）＋0.001、符号＝その三角形の側（符号の無い幅の軸を戻して、折れの向きを揃える）。
//   裂けは先から握りへ走り、二つに開く（shade.js の VERT）。三角形ごとに側を決める＝裂け目の上で形が繋がらない（膜が張らない）。握りより後ろ（棒の石突きの側）は 0
//   （頂点の属性と uniform 一つで足りる＝描画回数を増やさない。相手ごとの uCrack で量を変える。武器が増えても、add(…, kind 5|7) で渡すだけで同じ割れ方になる）
function weaponUV(g, grip) {
  const P = g.attributes.position, n = P.count, c = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) c.add(v.fromBufferAttribute(P, i)); c.divideScalar(Math.max(1, n));
  const C = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).sub(c); C[0] += v.x * v.x; C[1] += v.x * v.y; C[2] += v.x * v.z; C[3] += v.y * v.y; C[4] += v.y * v.z; C[5] += v.z * v.z; }
  const mul = (a) => new THREE.Vector3(C[0] * a.x + C[1] * a.y + C[2] * a.z, C[1] * a.x + C[3] * a.y + C[4] * a.z, C[2] * a.x + C[4] * a.y + C[5] * a.z);
  const pow = (a, b) => { let x = a.clone(); for (let k = 0; k < 40; k++) { x = mul(x); if (b) x.addScaledVector(b, -x.dot(b)); const l = x.length(); if (l < 1e-12) break; x.divideScalar(l); } return x; };
  const e1 = pow(new THREE.Vector3(0.3, 0.5, 0.8).normalize()), e2 = pow(new THREE.Vector3(0.8, -0.3, 0.2).normalize().addScaledVector(e1, -0.1).normalize(), e1);
  const uv = new Float32Array(n * 2); let x0 = 1e9, x1 = -1e9; for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).sub(c); uv[i * 2] = v.dot(e1); uv[i * 2 + 1] = v.dot(e2); x0 = Math.min(x0, uv[i * 2]); x1 = Math.max(x1, uv[i * 2]); }
  const xg = grip ? Math.min(x1, Math.max(x0, v.copy(grip).sub(c).dot(e1))) : x0, fwd = x1 - xg >= xg - x0, Lf = Math.max(0.05, fwd ? x1 - xg : xg - x0);   // 先＝握りから遠い方の端
  const crk = new Float32Array(n * 4);
  for (let i = 0; i + 2 < n; i += 3) { const sy = uv[i * 2 + 1] + uv[i * 2 + 3] + uv[i * 2 + 5], side = sy >= 0 ? 1 : -1;
    for (let j = i; j < i + 3; j++) { const t = Math.max(0, Math.min(1, (fwd ? uv[j * 2] - xg : xg - uv[j * 2]) / Lf)); crk[j * 4] = e2.x * side * Lf; crk[j * 4 + 1] = e2.y * side * Lf; crk[j * 4 + 2] = e2.z * side * Lf; crk[j * 4 + 3] = side * (t + 1e-3); } }
  return { uv: new THREE.BufferAttribute(uv, 2), crk: new THREE.BufferAttribute(crk, 4) };
}
async function buildGear(vrm, root, rig, opt, cm, brk = () => null) {   // brk：先に作る相手は大きな手順の間でコマへ戻す（docs/127）
  const info = {}, s = rig.s, H = vrm.humanoid; root.updateMatrixWorld(true);
  const prims = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh) prims.push(o); });
  const skel = prims[0].skeleton, bindM = prims[0].bindMatrix, parent = prims[0].parent;
  const toModel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(prims[0].matrixWorld), fromModel = toModel.clone().invert();
  const boneIdx = (n) => skel.bones.indexOf(H.getRawBoneNode(n)), R = rig.rest;
  // 相手の小物（猫足のフード）は髪の形から作る：rivals.js の prep・gearFn へ、nagi.js と同じ形の parts を渡す
  const parts = prims.map((m) => { const mat = Array.isArray(m.material) ? m.material[0] : m.material, g = m.geometry, P = g.attributes.position, n = P.count, pos = new Float32Array(n * 3), tp = V();
    const mw = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(m.matrixWorld);
    if (P.isInterleavedBufferAttribute || P.normalized || P.itemSize !== 3 || !(P.array instanceof Float32Array)) { for (let i = 0; i < n; i++) { tp.fromBufferAttribute(P, i).applyMatrix4(mw); pos[i * 3] = tp.x; pos[i * 3 + 1] = tp.y; pos[i * 3 + 2] = tp.z; } }
    else { const A = P.array, e = mw.elements; for (let i = 0, k = 0; i < n; i++, k += 3) { const x = A[k], y = A[k + 1], z = A[k + 2], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); pos[k] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; pos[k + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; pos[k + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; } }   // docs/127：Vector3.applyMatrix4 と同じ式・同じ順（結果は同じ）を、頂点ごとの呼び出し無しで
    return { m, mat, name: mat.name || '', kind: kindOf(mat.name || ''), mpos: pos, idx: Array.from(g.index.array), n, face: !!(g.morphAttributes.position && g.morphAttributes.position.length) }; });
  const gear = [], add = (geo, color, bone, line = 1, kind = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; if (kind === 5 || kind === 7) { const w = weaponUV(g, R[bone]); g.setAttribute('uv', w.uv); g.setAttribute('aCrk', w.crk); } gear.push({ geo: g, color: lin(color), bone, line, kind }); };   // 得物（5 刃・7 棒）は崩れの割れ方の座標を焼く（shade.js の USE_CRK）
  const place = (geo, pos, q) => { geo.applyMatrix4(new THREE.Matrix4().compose(pos, q || new THREE.Quaternion(), V(1, 1, 1))); return geo; };
  const qTo = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
  // 装い（wear.js）：服の下の肌を「下の服」として上衣の材質で描く。見本の下衣は外す。体に残すのは手・首・足先だけ
  await brk(); const WP = opt.wear ? wearPrep({ parts, R, s }) : null;
  if (WP) { const { body, tops, bots } = WP; body.idx = WP.keep; body.m.geometry = withIndex(body.m.geometry, WP.keep, body.m.material); tops.idx = WP.suit; tops.m.geometry = withIndex(tops.m.geometry, WP.suit, tops.m.material); tops.kind = 0;
    if (bots) { bots.m.removeFromParent(); bots.idx = []; parts.splice(parts.indexOf(bots), 1); const k = prims.indexOf(bots.m); if (k > 0) prims.splice(k, 1); }
    await brk(); const cv = paintSuit(body.m.geometry.attributes.uv, WP.suit, body.mpos, R, s, 512, opt.legG == null ? 255 : opt.legG, opt.bodyK || 1, opt.grime || 0.55, opt.grime ? 'hero' : 'rival', !!opt.slice), tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 4; tx.needsUpdate = true; if (cv._ready) { tx.userData.ready = cv._ready.then(() => { tx.needsUpdate = true; }); }   /* 下の服の絵を Worker で描く時は、描き終えてから GPU へ（docs/127） */
    for (const m of (Array.isArray(tops.m.material) ? tops.m.material : [tops.m.material])) { m.userData.nlWear = true; m.map = tx; m.shadeMultiplyTexture = tx; for (const k of ['normalMap', 'emissiveMap', 'matcapTexture', 'rimMultiplyTexture', 'shadingShiftTexture', 'uvAnimationMaskTexture']) if (m[k]) m[k] = null;
      const u = m.uniforms || {}; for (const k of ['litFactor', 'shadeColorFactor']) if (u[k] && u[k].value && u[k].value.setRGB) u[k].value.setRGB(1, 1, 1); for (const k of ['emissive', 'parametricRimColorFactor', 'matcapFactor']) if (u[k] && u[k].value && u[k].value.setRGB) u[k].value.setRGB(0, 0, 0); m.alphaTest = 0; m.needsUpdate = true; }
    info.wear = { ready: tx.userData.ready || null, m: WP.m, suitTris: WP.suit.length / 3, tex: tx, hair: parts.filter((p) => p.kind === 3).map((p) => p.mpos) }; }
  await brk(); if (opt.prep) opt.prep({ parts, R, s, info }); await brk();
  if (!opt.noKatana) { // 刀：右手（nagi.js と同じ形・位置）
    const hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1)), rings = [], N = 14, Lb = 0.74 * s;
    // 切先：最後の 1 段（刃の長さの 1/14）だけを 3 段に割る（docs/126 §12。寄りで見える段をなくす）。棟はほぼまっすぐ切先まで通し、刃の側だけが丸く上がる（ふくら）
    const us = []; for (let i = 0; i < N; i++) us.push(i / N); for (let j = 1; j <= 3; j++) us.push((N - 1 + j / 3) / N);
    for (const u of us) { const yy = 0.11 * s + u * Lb, cvv = -u * u * 0.05 * s, w = (0.016 - 0.004 * u) * s, t = Math.max(0, (u * N - (N - 1))), e = w * (1 - 1.65 * Math.pow(t, 1.7)), bk = w * 0.9 * (1 - 0.25 * t * t), th = 0.0035 * s * (1 - 0.6 * t), c = t > 0 ? cvv + (e - bk) / 2 : cvv; rings.push([V(cvv + e, yy, 0), V(c, yy, th), V(cvv - bk, yy, 0), V(c, yy, -th)]); }
    add(place(loft(rings), hp, q), 0xe8eef8, 'rightHand', 1, 5);
    info.tip = hp.clone().add(V(0, 0, 0.11 * s + Lb)); info.grip = hp.clone(); info.tipBack = hp.clone();
    const grip = new THREE.CylinderGeometry(0.015 * s, 0.016 * s, 0.24 * s, 8); grip.translate(0, -0.02 * s, 0); add(place(grip, hp, q), 0x2a2440, 'rightHand');
    const tsuba = new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.008 * s, 12); tsuba.translate(0, 0.105 * s, 0); add(place(tsuba, hp, q), 0xd9a520, 'rightHand'); }
  if (opt.gearFn) opt.gearFn({ add, place, qTo, loft, R, s, info, V, THREE });
  if (opt.nativeShells && !(QS && QS.get('mask') === '0')) opt.nativeShells({ parts, add, R, s, THREE });   // 猫足の口元の覆面（docs/98 F。?mask=0 で外す）
  // 相手の prep（rivals.js の hideSkin）が捨てた「服の下の肌」を、見本の primitive の索引へ写す（線の三角形も一緒に減る）
  if (opt.prep) for (const p of parts) { if (p.kind !== 1 || p.face) continue; const g = p.m.geometry; if (p.idx.length >= g.index.count) continue;
    info.skinCut = (info.skinCut || 0) + (g.index.count - p.idx.length) / 3; p.m.geometry = withIndex(g, p.idx, p.m.material); }
  if (!gear.length) return { info, meshes: [] };
  const gg = (o) => { const g = o.geo.clone().applyMatrix4(fromModel), n = g.attributes.position.count, bi = boneIdx(o.bone), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3);
    const vc = g.attributes.color; for (let i = 0; i < n; i++) { si[i * 4] = bi; sw[i * 4] = 1; col[i * 3] = vc ? vc.getX(i) : o.color.r; col[i * 3 + 1] = vc ? vc.getY(i) : o.color.g; col[i * 3 + 2] = vc ? vc.getZ(i) : o.color.b; }   // 頂点の色があればそれ（猫足の頭巾の縁）
    const out = new THREE.BufferGeometry(); out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal); out.setAttribute('uv', g.attributes.uv && (o.kind === 5 || o.kind === 7) ? g.attributes.uv : new THREE.BufferAttribute(new Float32Array(n * 2), 2)); out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(o.kind), 1)); out.setAttribute('aLine', new THREE.BufferAttribute(new Float32Array(n).fill(o.line), 1)); out.setAttribute('aLd', new THREE.BufferAttribute(new Float32Array(n), 1));
    const ck = new Float32Array(n * 4), src = o.geo.attributes.aCrk; if (src) { const m3 = new THREE.Matrix3().setFromMatrix4(fromModel), d = new THREE.Vector3(); for (let i = 0; i < n; i++) { d.set(src.getX(i), src.getY(i), src.getZ(i)).applyMatrix3(m3); ck[i * 4] = d.x; ck[i * 4 + 1] = d.y; ck[i * 4 + 2] = d.z; ck[i * 4 + 3] = src.getW(i); } }
    out.setAttribute('aCrk', new THREE.BufferAttribute(ck, 4)); out.setIndex([...Array(n).keys()]); return out; };
  const geo = mergeGeometries(gear.map(gg), false), mat = cm({ vertexColors: true, attr: true, side: THREE.DoubleSide, name: 'gear' });
  if (gear.some((o) => o.geo.attributes.aCrk)) mat.defines = Object.assign({}, mat.defines, { USE_CRK: 1 });   // 崩れの割れ（線の殻は clone で受け継ぐ）
  const me = new THREE.SkinnedMesh(geo, mat); me.bind(skel, bindM); me.frustumCulled = false; parent.add(me);
  const line = outlineOf(me, mat, 0.0015); line.userData.isLine = true; parent.add(line);
  info.tris = { gear: geo.index.count / 3 };
  return { info, meshes: [me, line] };
}

// ───────── 組み立て（chars.js の makeVRMChar から）─────────
export async function buildNative(vrm, rr, rig, o) {
  const t0 = performance.now(), { key, role, own, cm, RV, hero } = o;
  await loadHullBake(key, BODY_DIR + 'hull/');   // 焼いた線の殻（docs/121 A-17。無ければ起動の中で作る）
  const WR = WEAR_ON && o.wear !== false, sp0 = WR ? wearSpec(hero ? 'hero' : role, null) : null;
  const brk = () => (o.slice ? budgetStep() : null);   // docs/127 P1：先に作る相手は、大きな手順の間でコマへ戻す
  await brk(); const gear = await buildGear(vrm, rr, rig, hero ? { wear: WR, legG: sp0 ? sp0.legG : null, bodyK: sp0 ? sp0.bodyK : 1, grime: 1, slice: !!o.slice } : Object.assign({ noKatana: true }, RV.opt, { paint: null, shells: null, wear: WR, slice: !!o.slice }), cm, brk);
  const WOK = !!gear.info.wear, sp = WOK ? sp0 : null;
  await brk(); const mg = mergePrims(vrm), cut = cullHiddenSkin(vrm), th = performance.now(), hl = o.hull === false ? null : await hullOutlines(vrm, rig.s, o.hullKeep || 0.3, key, brk); await brk(); const hullMs = Math.round(performance.now() - th), mirM = hl ? mirrorProxy(vrm, cm) : null; let standM = mirM && !WOK ? standProxy(mirM, rig.s) : null, capeV0 = -1;   // 合羽を着る人の待ち手の代役は、合羽を焼き込んでから作る（wearProxy）   // 主人公も作る（雨の夜の映り込みは、にじむので 3k の代役で足りる。docs/78 §58：S4 の上限越えの元）
  await brk(); const tx = RENDERER ? await loadTexShared(key, vrm, { drop: o.low ? 1 : 0, lean: o.lean, skip: WOK ? /Tops|Bottoms/i : null }) : { tex: [], bytes: 0 };
  const NU = nativeUniforms(own), mats = [];
  vrm.scene.traverse((x) => { if (!x.isSkinnedMesh) return; for (const m of (Array.isArray(x.material) ? x.material : [x.material])) { patchMat(m, NU); mats.push(m); } });
  applyDye(NU, hero ? 'hero' : role, null, sp); dyeMirror(mirM, NU);
  lights(rr);
  let tris = 0, draws = 0; vrm.scene.traverse((x) => { if (!x.isSkinnedMesh || !x.visible) return; const n = x.geometry.index.count / 3, k = Array.isArray(x.material) ? x.material.length : 1; tris += n * k; draws += k; });
  const parts = []; vrm.scene.traverse((x) => { if (x.isSkinnedMesh) parts.push(x); });
  let mirrored = false, lodFar = false, standing = false, liteOn = false, gearOffOn = false;   // gearOffOn：型が得物を持ち替える時（S7 の主の杖、EB の arms.js）に、体の得物（猫足の逆手の二刀）を描かない   // liteOn：輪郭の線と目・眉を描かない（迎えの間の倒れた体。束ねた代役で描くと、横たわった袴が黒い布の塊に見えた。docs/78 §66）
  const gearLine = gear.meshes[1], gearMesh = gear.meshes[0];
  const setMode = () => { const mm = mirrored || standing; if (gearLine) gearLine.visible = !mm && !liteOn; for (const x of parts) { if (x.userData.nlStand) x.visible = mm; else if (x.userData.nlMirror) x.visible = mm && !standM; else if (mm && mirM) x.visible = standing && !mirrored && x === gearMesh; else if (x.userData.nlProxy) x.visible = mm || lodFar; else if (x.userData.nlLine) x.visible = !mm && !liteOn && !(lodFar && FAR_HIDE.test(x.userData.nlLine.material.name || '')); else x.visible = mm ? false : !(lodFar && (parts.some((p) => p.userData.nlProxy === x) || FAR_HIDE_M.test(x.material.name || ''))) && !(liteOn && /EyeWhite|EyeIris|FaceEyeline|FaceBrow/.test(x.material.name || '')); } if (gearOffOn) { if (gearMesh) gearMesh.visible = false; if (gearLine) gearLine.visible = false; for (const x of parts) if (/^gear/.test((x.material && x.material.name) || '')) x.visible = false; } };   // 得物は束ねの代役（_nlProxy の gear）にも入っている
  const info = Object.assign(gear.info, { native: true, merge: mg, skinCut: cut, hull: hl, hullMs, standTris: standM ? standM.geometry.index.count / 3 : 0, standMs: standM ? standM.userData.ms : 0, texMB: +(tx.bytes / 1048576).toFixed(1), texMs: tx.ms, vrmTris: tris, vrmDraws: draws, buildMs: Math.round(performance.now() - t0) });
  // 代役（映り込み・囲みの待ち手）の合羽：組が替わるたびに、位置（裾の長さ・頭巾）と色を写し直す
  const wearLook = (pc) => { if (capeV0 < 0) return; const P = pc.proxyPos(false), A = mirM.geometry.attributes.position; A.array.set(P, capeV0 * 3); A.needsUpdate = true;
    if (standM) { const sa = standM.geometry.attributes.aSrc.array, SP = standM.geometry.attributes.position; for (let i = 0; i < sa.length; i++) { const j = (sa[i] - capeV0) * 3; if (j >= 0) SP.setXYZ(i, P[j], P[j + 1], P[j + 2]); } SP.needsUpdate = true; }
    const c = pc.col; mirM.userData.wearCol = [c.cloth, pc.spec.band === 'none' ? c.cloth : c.trim, c.lining]; dyeMirror(mirM, NU); };
  // 合羽（wear.js の Poncho）を、代役の形へ焼き込む：骨に付けた円錐と頭巾を束ねる（描画を足さない）。待ち手の代役（3200 三角形）はそのあとで作る。戻り値：焼き込めたか
  const wearProxy = (pc) => { if (!mirM || !WOK) return false; if (capeV0 >= 0) return true; const sh = pc.proxyShape(), P = pc.proxyPos(true), g0 = mirM.geometry, n = sh.n, n0 = g0.attributes.position.count, sk = mirM.skeleton, bi = (nm) => sk.bones.indexOf(pc.o.bones[nm]);
    const ok = sh.b1.every((nm) => bi(nm) >= 0) && bi('hips') >= 0;
    const mk = (ref) => { const g2 = new THREE.BufferGeometry(); for (const k in ref.attributes) { const a0 = ref.attributes[k], q = a0.itemSize, arr = new a0.array.constructor(n * q), sc = a0.normalized && !(arr instanceof Float32Array) ? Math.pow(2, 8 * arr.BYTES_PER_ELEMENT) - 1 : 1;
        for (let i = 0; i < n; i++) { const o = i * q; if (k === 'position') { arr[o] = P[i * 3]; arr[o + 1] = P[i * 3 + 1]; arr[o + 2] = P[i * 3 + 2]; } else if (k === 'normal') { arr[o] = sh.nrm[i * 3]; arr[o + 1] = sh.nrm[i * 3 + 1]; arr[o + 2] = sh.nrm[i * 3 + 2]; } else if (k === 'color') { arr[o] = sh.col[i * 3]; arr[o + 1] = sh.col[i * 3 + 1]; arr[o + 2] = sh.col[i * 3 + 2]; }
          else if (k === 'skinIndex') { arr[o] = bi(sh.b1[i]); arr[o + 1] = bi(sh.b2[i]); } else if (k === 'skinWeight') { arr[o] = (1 - sh.w2[i]) * sc; arr[o + 1] = sh.w2[i] * sc; } else if (k === 'aSrc') arr[o] = n0 + i; }
        g2.setAttribute(k, new THREE.BufferAttribute(arr, q, a0.normalized)); } g2.setIndex(sh.idx); return g2; };
    // 待ち手の代役：体だけを潰してから（合羽の三角形ぶん少なく）、合羽を潰さずに束ねる（頭巾の顔の窓・裾の縁の色の境を残す）
    if (!standM) { standM = standProxy(mirM, rig.s, ok ? Math.max(1600, STAND_TRIS - sh.idx.length / 3) : STAND_TRIS, key);
      if (standM && ok) { const a = standM.geometry, b = mk(a), g = mergeGeometries([a, b], false); b.dispose(); if (g) { standM.geometry = g; a.dispose(); } }
      if (standM) { parts.push(standM); info.standTris = standM.geometry.index.count / 3; info.standMs = standM.userData.ms; } }
    if (ok) { const b = mk(g0), g = mergeGeometries([g0, b], false); b.dispose();
      if (g) { const raw = new Float32Array((n0 + n) * 3), kd = new Uint8Array(n0 + n); raw.set(mirM.userData.raw); raw.set(sh.col, n0 * 3); kd.set(mirM.userData.kind); kd.fill(10, n0); mirM.userData.raw = raw; mirM.userData.kind = kd; mirM.geometry = g; g0.dispose(); capeV0 = n0; } }
    if (capeV0 >= 0) wearLook(pc); else dyeMirror(mirM, NU); setMode(); return capeV0 >= 0; };
  return {
    info, meshes: gear.meshes, NU, mats, tex: tx.tex, wearProxy, wearLook,
    gearOff: (on) => { if (gearOffOn === !!on) return; gearOffOn = !!on; setMode(); },
    setLook: (K, spec) => { const c = applyDye(NU, role, K, WOK ? spec || sp : null); dyeMirror(mirM, NU); return c; },   // 返り値：その人の色（合羽の差し色）
    wear: WOK ? gear.info.wear : null, wearSpec: sp,
    tick: (C) => { NU.uNlRim.value = C.rim || 0; syncLights(); },
    mirror: (on) => { mirrored = on; setMode(); },   // 映り込み：代役の形だけ（線・目・眉などの細部は描かない）
    lod: (far) => { if (far === lodFar) return; lodFar = far; setMode(); },   // 遠い相手：体・髪を代役の形へ（線は簡略化した殻のまま）
    lite: (on) => { on = !!on; if (on === liteOn) return; liteOn = on; setMode(); },
    stand: (on) => { on = !!on && !!mirM; if (on === standing) return; standing = on; setMode(); },   // 囲みの待ち手（docs/100 §2）：束ねた代役（1 描画、染めは本体と同じ）＋得物だけ。番になったら本体へ戻す
    standing: () => standing, mirrorMesh: mirM,
    dispose: () => { if (tx.release) tx.release(); else for (const t of tx.tex) t.dispose(); },
  };
}
