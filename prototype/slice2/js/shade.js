// shade.js（縦切り。lab_char/shade.js の写し＋ lab/js/nagi_stage.js の置き換え（alpha=0・陰と線の固定色）を直接入れた）：新海調のセル塗り（r187、ShaderMaterial、スキンとモーフ対応）。
// 陰の色・第三の色（照り返し）・縁の光・線の色は、すべて ENV（その場面の空と地面の色）から取る＝人物が世界になじむ（docs/68 柱5）。
import * as THREE from 'three';

export const ENV = {   // 夕方の逆光。色はリニア
  sunDir: new THREE.Vector3(-0.5, 0.2, -1).normalize(),          // 太陽の方向（進行方向の先、低い）
  sunCol: new THREE.Color(1.12, 0.93, 0.74),                     // 日向に掛ける色
  shadeCol: new THREE.Color(0.60, 0.53, 0.78),                   // 陰に掛ける色（空の青紫）
  deepCol: new THREE.Color(0.42, 0.36, 0.64),                    // 一段深い陰
  bounceCol: new THREE.Color(1.04, 0.66, 0.56),                  // 第三の色：夕日に焼けた路面からの照り返し
  bounceDir: new THREE.Vector3(0.45, -0.7, 0.55).normalize(),   // 照り返しの来る向き（太陽の反対・下から）
  rimCol: new THREE.Color(2.1, 1.5, 0.95),                       // 逆光の縁（HDR。ブルームでにじむ）
  lineCol: new THREE.Color(0.42, 0.26, 0.40),                    // 色トレス：固有色に掛ける（黒にしない）
  skyTop: new THREE.Color(0.16, 0.24, 0.52), skyMid: new THREE.Color(0.62, 0.50, 0.66), skyHor: new THREE.Color(1.25, 0.72, 0.42),
  fog: new THREE.Color(0.98, 0.62, 0.46),
};
const U = {   // 全材質で共有
  uSunDir: { value: ENV.sunDir }, uSunCol: { value: ENV.sunCol }, uShadeCol: { value: ENV.shadeCol }, uDeepCol: { value: ENV.deepCol },
  uBounceCol: { value: ENV.bounceCol }, uBounceDir: { value: ENV.bounceDir }, uRimCol: { value: ENV.rimCol }, uLineCol: { value: ENV.lineCol },
  uHeadPos: { value: new THREE.Vector3() }, uHeadR: { value: new THREE.Vector3(1, 0, 0) }, uHeadU: { value: new THREE.Vector3(0, 1, 0) }, uHeadF: { value: new THREE.Vector3(0, 0, 1) },
  uHeadSize: { value: 0.1 }, uThMap: { value: null }, uThRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uUseTh: { value: 0 }, uDrain: { value: 0 }, uTime: { value: 0 }, uLineW: { value: 1 }, uOpt: { value: new THREE.Vector4(1, 1, 1, 1) },   // uOpt：x=顔の法線編集 y=第三の色 z=縁 w=天使の輪（比較のため切れる）
};
export const SHARED = U;
// 縦切り：人物ごとに持つ uniform（頭の座標・顔影マップ・手応えの色）。celMat({own}) で共有の U を上書きする
U.uTex = { value: (typeof location !== 'undefined' && /[?&]tex=0/.test(location.search)) ? 0 : 1 };   // 質感（docs/88・docs/78 §46）：輪郭線の太さ可変。既定 1。?tex=0 で前の見た目（mat.js の uTex と同じ意味）
U.uPole = { value: new THREE.Vector4(0, 0, 0, 0) }; U.uPoleCool = { value: new THREE.Color(0.02, 0.85, 0.85) };   // 色調の 2 極（grade.js が書く。docs/96）：x＝陰の色相を冷の極へ、y＝太陽と反対の縁に冷の極の細い光。0 で旧の見た目
U.uDesat = { value: 0 }; U.uFlash = { value: new THREE.Color(0, 0, 0) }; U.uHit = { value: new THREE.Vector4(0, 1, 0, 0) }; U.uHitCol = { value: new THREE.Color(2.2, 1.9, 1.5) };   // 当たりの輪郭の光（clash.js、docs/101 §10）：xyz＝当たりの来た向き（世界）、w＝強さ。0 で何も足さない U.uEdge = { value: 0 }; U.uEdgeCol = { value: new THREE.Color(3.0, 2.2, 1.2) };
U.uHam = { value: new THREE.Vector4(0, 0, 0, 0) }; U.uHam2 = { value: new THREE.Vector4(0, 0.14, 0.3, 0) }; U.uHamCol = { value: new THREE.Color(1, 1, 1) };   // 残心の刃文（swords.js、docs/126 §10）：x＝出す量 0〜1。既定 0＝前の見た目
U.uCrack = { value: new THREE.Vector3(0, 0, 0) }; U.uBoard = { value: new THREE.Vector2(0, 0) };   // 得物の罅（x＝量 0〜1、y＝光る 0〜1、z＝時計）・板の帯の灯（x＝灯り、y＝暗み）。人物ごとに own で上書き（docs/100 §6、signs.js）。既定 0＝前の見た目
U.uFxPos = { value: new THREE.Vector3(0, -99, 0) }; U.uFxCol = { value: new THREE.Color(0, 0, 0) }; U.uFxPos2 = { value: new THREE.Vector3(0, -99, 0) }; U.uFxCol2 = { value: new THREE.Color(0, 0, 0) }; U.uFxRad = { value: 2.5 };
export function linkFx(MU) { for (const k of ['uFxPos', 'uFxCol', 'uFxPos2', 'uFxCol2', 'uFxRad']) U[k] = MU[k]; }
export function ownUniforms() { return { uHeadPos: { value: new THREE.Vector3() }, uHeadR: { value: new THREE.Vector3(1, 0, 0) }, uHeadU: { value: new THREE.Vector3(0, 1, 0) }, uHeadF: { value: new THREE.Vector3(0, 0, 1) },
  uHeadSize: { value: 0.1 }, uThMap: { value: null }, uThRect: { value: new THREE.Vector4(0, 0, 1, 1) }, uUseTh: { value: 0 }, uDrain: { value: 0 }, uDesat: { value: 0 }, uFlash: { value: new THREE.Color(0, 0, 0) }, uHit: { value: new THREE.Vector4(0, 1, 0, 0) }, uHitCol: { value: new THREE.Color(2.2, 1.9, 1.5) }, uEdge: { value: 0 }, uEdgeCol: { value: new THREE.Color(3.0, 2.2, 1.2) },
  uCrack: { value: new THREE.Vector3(0, 0, 0) }, uBoard: { value: new THREE.Vector2(0, 0) }, uHam: { value: new THREE.Vector4(0, 0, 0, 0) }, uHam2: { value: new THREE.Vector4(0, 0.14, 0.3, 0) }, uHamCol: { value: new THREE.Color(1, 1, 1) } }; }

const VERT = `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float uOutline, uLineW, uWidth, uKind, uUseAttr;
attribute float aKind, aLine;
#ifdef USE_LD
attribute float aLd;   // 線の太さの手描き係数：太さ＝1＋aLd（谷で −1＝線なし、指先・髪先は細く、胴は太く。nagi.js が頂点ごとに焼く。docs/78 §46）
#endif
uniform float uTex;
varying vec2 vUv; varying vec3 vN, vWp; varying vec4 vCol; varying float vKind;
#ifdef USE_CRK
// 得物の崩れ（docs/100 §6.3、作り直し）：aCrk.xyz＝裂けて開く向き×長さ（native.js の weaponUV）、w＝握り 0 → 先 1。uCrack.x＝崩れ 0〜1、y＝とどめが入る 0〜1
attribute vec4 aCrk; uniform vec3 uCrack; varying float vCrkT, vCrkL;
float hashV(float n){ return fract(sin(n)*43758.5453); }
#endif
#ifdef USE_COLOR
#endif
void main(){
  vUv = uv; vCol = vec4(1.); vKind = uKind + aKind;
  #ifdef USE_COLOR
    vCol.rgb = color.rgb;
  #endif
  #include <beginnormal_vertex>
  #include <morphinstance_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #ifdef USE_CRK
  vCrkT = max(abs(aCrk.w) - .001, 0.); vCrkL = length(aCrk.xyz);
  if (uCrack.x > .001 && vCrkL > .01) {
    // 裂け：先から握りへ走る。裂けの根（s0）は崩れるほど握りへ下がり、根から先へ向けて二つに開く（開きは得物の長さに比例＋細い得物でも開いて見える下限）。とどめが入る間は大きく開く＝割れて開いた V の形
    float k = uCrack.x, g = max(uCrack.y, 0.), t = vCrkT, s0 = 1. - (.14 + .72*k), o = clamp((t - s0)/max(1. - s0, .05), 0., 1.);
    vec3 dir = aCrk.xyz/vCrkL, ax = dir*sign(aCrk.w);   // dir＝この三角形の側へ開く向き、ax＝符号の無い幅の軸（native.js が w の符号に側を入れた）
    float amp = ((.02 + .05*k)*vCrkL + .045*k)*(1. + 1.3*g);
    transformed += dir*amp*o*sqrt(o);
    // 折れ：裂けの根から先が幅の向きへ折れ曲がる（崩れ 0.25〜0.55 で 30°、とどめで +16°）。細い得物でも輪郭の「く」の字は遊ぶ距離で読める（欠けや線は数画素に潰れる）
    float bend = .58*smoothstep(.22, .55, k) + .28*g + .55*smoothstep(.55, .85, k)*(1. - g);   // 0.55 を越えても折れが深くなり続ける（質感 B、docs/121 B-8：守りの区間で受けるたびに罅が進むのを、輪郭の折れの深さで読めるように。30° で頭打ちだと 3 回目から先が同じ形に見えた）
    transformed += ax*max(t - s0, 0.)*vCrkL*bend;
    // 欠け：裂けの縁（裂けの根より少し握り側から先まで）の片側が、区切りごとに大きく削げる（幅の 6〜9 割＝輪郭そのものが欠ける）
    float cl = .06 + .03*vCrkL, ci = floor(uv.x/cl), hc = hashV(ci*3.17 + 1.3);
    if (t > s0 - .15 && hc < .3 + .55*k && (hashV(ci*7.31) > .5) == (uv.y > 0.)) {
      float f = fract(uv.x/cl), bite = smoothstep(.0, .3, f)*(1. - smoothstep(.7, 1., f));
      transformed -= dir*abs(uv.y)*bite*(.6 + .3*hashV(ci*1.91))*smoothstep(.0, .3, k); }
  }
  #endif
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix*vec4(transformed, 1.);
  vec3 wn = mat3(modelMatrix)*objectNormal; wn = dot(wn, wn) > 1e-12 ? normalize(wn) : vec3(0., 1., 0.);   // 長さ 0 の法線（髪の房の先端など）で NaN を出さない（docs/89 R-1）
  if (uOutline > .5) { float dist = length(cameraPosition - wp.xyz);
    float fk = 1., ld = 1.;
    if (uTex > .5) { fk = 1./(projectionMatrix[1][1]*.5095); fk = clamp(fk, .5, 2.);   // 画角の補正（ASW の B＝A×tan(FOV/2)）：基準は遊びの画角 54°（tan 27°＝.5095）。寄りで画角が狭いほど線が太って見えるのを戻す
      #ifdef USE_LD
      ld = max(0., 1. + aLd);
      #endif
    }
    wp.xyz += wn*uWidth*uLineW*clamp(dist*.42*fk, .35, 3.)*ld*(abs(vKind - 2.) < .5 ? .7 : 1.); }   // 線の太さは画面上でほぼ一定（寄りでは細く）
  vN = wn; vWp = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp;
  if (uOutline > .5 && uUseAttr > .5 && aLine < .5) gl_Position = vec4(2., 2., 2., 1.);   // 線を付けない部分（目・眉など）は画面の外へ
}`;
const FRAG = `
uniform sampler2D map, uThMap; uniform vec4 uThRect; uniform vec3 uColor; uniform float uUseMap, uAlphaTest, uOutline, uTh, uTime, uHeadSize, uUseTh;
uniform vec3 uSunDir, uSunCol, uShadeCol, uDeepCol, uBounceCol, uBounceDir, uRimCol, uLineCol, uHeadPos, uHeadR, uHeadU, uHeadF; uniform vec4 uOpt;
uniform vec4 uPole; uniform vec3 uPoleCool;
uniform float uDesat, uEdge, uFxRad, uTex; uniform vec4 uHit; uniform vec3 uHitCol; uniform vec3 uFlash, uEdgeCol, uFxPos, uFxCol, uFxPos2, uFxCol2;
vec3 fxL(vec3 p, vec3 n){ vec3 o = vec3(0.); vec3 d = uFxPos - p; float l = length(d); float a = max(0., 1. - l/uFxRad); o += uFxCol*a*a*(.3 + .7*max(dot(n, d/max(l,1e-3)), 0.));
  d = uFxPos2 - p; l = length(d); a = max(0., 1. - l/uFxRad); o += uFxCol2*a*a*(.3 + .7*max(dot(n, d/max(l,1e-3)), 0.)); return o; }
varying vec2 vUv; varying vec3 vN, vWp; varying vec4 vCol; varying float vKind; uniform float uDrain;
// 無風（rivals.js、docs/72 §11）：光と陰を掛けた後の色を無彩の灰白へ寄せる＝夕日にも夜の灯りにも染まらない（ride の uDrain と同じ考え）
vec3 drain(vec3 c){ float g = dot(c, vec3(.3,.55,.15)); return mix(c, vec3(.93,.95,1.04)*(.1 + g*1.2), uDrain); }
float hash(float n){ return fract(sin(n)*43758.5453); }
// 得物の崩れ（uCrack：x＝量 0〜1、y＝とどめが入る 0〜1、z＝時計。signs.js が書く）・板の帯の灯（uBoard）
uniform vec3 uCrack; uniform vec2 uBoard;
#ifdef USE_CRK
varying float vCrkT, vCrkL;
#endif
vec3 sat(vec3 c, float k){ float g = dot(c, vec3(.3,.55,.15)); return max(vec3(0.), mix(vec3(g), c, k)); }
// 残心の刃文（docs/126 §10）：uHam＝出す量・刃文の種類・種・波の強め（刃は数画素の幅なので、一覧の絵より波を大きくする）、uHam2＝浮かぶ光の位置 u・幅・地の明るさ・境の光の強さ、uHamCol＝地鉄の色。vUv＝（鍔元 0→切先 1、棟 −1→刃 +1。swords.js が主人公の刃にだけ書く）
//   刃文の高さの式は swords.js の hamonF（刀の一覧の絵）と同じ＝一覧で見た刃文が、とどめの後の刀に出る
uniform vec4 uHam, uHam2; uniform vec3 uHamCol;
float hamonH(float k, float u, float sd){
  if (k < .5) return .3 + .01*sin(u*40.);
  if (k < 1.5) return .32 + .08*sin(u*9. + sd);
  if (k < 2.5) { float p = fract(u*16. + sd); return .26 + .14*pow(sin(3.14159*p), .6); }
  if (k < 3.5) { float p = fract(u*13. + sd); return .24 + .16*pow(sin(3.14159*p), 2.) + .06*pow(sin(3.14159*fract(p*2.)), 3.); }
  if (k < 4.5) { float c = floor(u*18.), f = fract(u*18.); f = f*f*(3. - 2.*f); return .3 + .1*sin(u*11. + sd) + .07*sin(u*27. + sd*3.) + .05*(mix(fract(sin(c*127.1 + sd*311.7)*43758.5453), fract(sin((c + 1.)*127.1 + sd*311.7)*43758.5453), f) - .5); }   // 乱れの小さな上下は、段にせず なめらかにつなぐ（寄りで段に見えた。docs/126 §12）
  if (k < 5.5) return .34 + .1*sin(u*14. + sd) + .06*sin(u*31.);
  float p = fract(u*7. + sd); return .24 + .2*max(0., 1. - abs(p - .5)*3.2);
}
void main(){
  float uKind = floor(vKind + .5);
  #ifdef USE_CRK
  // 短い刃（長さ 0.9m 未満。形には依らず長さだけで決まる）は、崩れ 0.42〜0.55 で先の 1/3 が折れて飛ぶ（ぎざぎざの折れ口。線の殻も同じに欠ける）。輪郭が短くなる＝遊ぶ距離でも読める
  if ((uCrack.x > .42 || uCrack.z < 0.) && vCrkL > .01 && vCrkL < .6) { float tb = 1. - .36*max(smoothstep(.42, .55, uCrack.x), step(uCrack.z, 0.)) - .06*uCrack.y, jg = (hash(floor(vUv.y*180.)) - .5)*.07;   // 短い刃（猫足）：崩れ 0.42 を越えると先が折れて飛ぶ。z<0＝一度折れた（signs.js）＝崩れが戻っても先は戻らない
    if (vCrkT > tb + jg) discard; }
  #endif
  vec4 tx = uUseMap > .5 ? texture2D(map, vUv) : vec4(1.);
  if (tx.a < uAlphaTest) discard;
  vec3 base = tx.rgb*uColor*vCol.rgb;
  if (uOutline > .5) {   // 色トレスの線：固有色を濃く・彩度を上げ、場面の線色を掛ける
    vec3 lc = sat(base, 1.5)*uLineCol; if (uKind > .5 && uKind < 2.5) lc = sat(base, 1.9)*uLineCol * vec3(2.0, 1.1, 0.9);   // 肌の線は赤茶
    gl_FragColor = vec4(drain(lc), -0.0006); return;
  }
  vec3 N = normalize(vN + vec3(0., 1e-6, 0.)); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWp);
  vec3 L = uSunDir; float th = uTh;
  // 頭の座標（顔の陰と髪の輪に使う）
  vec3 hp = (vWp - uHeadPos)/uHeadSize; vec3 hl = vec3(dot(hp, uHeadR), dot(hp, uHeadU), dot(hp, uHeadF));
  vec3 Ns = N;
  if (uKind > 1.5 && uKind < 2.5 && uOpt.x > .5) {
    // 顔：法線を「頭を包む卵形」の法線へ寄せる（鼻・唇・頬の細かい凹凸で陰が汚れない）。光は上下成分を弱めて、陰の境が顔を縦に切る
    vec3 pn = normalize(vec3(hl.x, hl.y*.25, hl.z + .25)); vec3 pw = normalize(uHeadR*pn.x + uHeadU*pn.y + uHeadF*pn.z);
    Ns = normalize(mix(N, pw, .82)); L = normalize(L - uHeadU*dot(L, uHeadU)*.7);
    // しきい値の関数（SDF の顔影マップに相当）：光と反対側の頬に三角の明かりを残し、鼻の脇に陰を置く
    float side = sign(dot(L, uHeadR)); float cx = hl.x*-side;   // 陰側の頬で正
    th -= .16*exp(-(pow((cx - .42)/.2, 2.) + pow((hl.y + .12)/.22, 2.)));
    th += .05*exp(-(pow((cx - .12)/.07, 2.) + pow((hl.y + .1)/.16, 2.)));
  }
  float d = dot(Ns, L)*.5 + .5; float aa = fwidth(d)*.75 + .0015;
  float lit = smoothstep(th - aa, th + aa, d);
  if (uKind > 1.5 && uKind < 2.5 && uUseTh > .5 && uOpt.x > .5) {
    // 顔影のしきい値マップ（nagi.js がコードで焼く。R＝光が顔の右から、G＝左から）：光が顔の正面からどれだけ回り込んだか（0 正面〜1 真後ろ）と比べる
    float lx = dot(uSunDir, uHeadR), lz = dot(uSunDir, uHeadF); float at = 1. - (lz/max(length(vec2(lx, lz)), 1e-4)*.5 + .5);
    vec2 m = texture2D(uThMap, (vUv - uThRect.xy)*uThRect.zw).rg; float mv = lx > 0. ? m.r : m.g; float ma = fwidth(mv)*.9 + .004;
    lit = smoothstep(at - ma, at + ma, mv); d = th + (mv - at);
  }
  float deep = 1. - smoothstep(.2 - aa, .2 + aa, d);                 // 3段目：光の真裏だけ一段深く（布と髪）
  bool skin = uKind > .5 && uKind < 2.5;
  vec3 shade = sat(base, 1.12)*uShadeCol;
  if (skin) shade = sat(base, 1.25)*mix(uShadeCol, uShadeCol * vec3(1.9, 1.25, 0.95), .45);   // 肌の陰は血色を残す（灰紫に沈めない）
  else shade = mix(shade, sat(base, 1.15)*uDeepCol, deep*.8);
  shade *= mix(vec3(1.), uPoleCool/max(dot(uPoleCool, vec3(.2126,.7152,.0722)), 1e-3), uPole.x*(skin ? .3 : 1.));   // 2 極：陰は冷の極へ（明るさは保つ。肌は血色を残して弱く）
  vec3 col = mix(shade, base*uSunCol, lit);
  if (uKind > 3.5 && uKind < 4.5) col = mix(base*mix(uShadeCol, uShadeCol * 1.8, .45), base*uSunCol, lit);   // 目：陰でも濁らせない
  // 光と陰の境に細い一段（『秒速』で観察された境目の色。docs/68 §1.3）
  float edge = smoothstep(th - aa, th + aa, d)*(1. - smoothstep(th + .035 - aa, th + .035 + aa, d));
  col = mix(col, sat(base, 1.5)*mix(uSunCol, vec3(1.1,.62,.5), .6), edge*(skin ? .55 : .3));
  // 第三の色：陰の側に、路面からの照り返しを一段
  float b = dot(N, uBounceDir)*.5 + .5; float ba = fwidth(b)*.75 + .002;
  float bm = smoothstep(.8 - ba, .8 + ba, b)*(1. - lit)*uOpt.y;
  col = mix(col, sat(base, 1.1)*mix(uShadeCol, uBounceCol, skin ? .75 : .5), bm);
  // 髪の天使の輪：頭の丸みに沿ったなめらかな弧（視線で上下に動く）。縁は柔らかく、色は髪の色相のまま明るく（白にしない）、強さは光の向きで変える
  //   （前は房ごとの乱数で帯を階段状にぎざつかせ、色も白へ寄せていた＝暗い髪の上で白いぎざぎざの帯に見えた。docs/88・docs/78 §50）
  if (uKind > 2.5 && uKind < 3.5 && uOpt.w > .5) {
    vec3 hn = normalize(hl + vec3(0., 1e-5, 0.)); float az = atan(hn.x, hn.z);
    float vy = dot(V, uHeadU); float c0 = .42 + .3*vy + .09*(1. - cos(az));   // 頭の丸みに沿う弧：正面で低く、横へ回るほど上がる（正面から見て下へ弓なり）。乱数のぎざつきは入れない
    float w = .05, fw = fwidth(hn.y)*1.5 + .004;
    float ring = 1. - smoothstep(w*.25, w + fw, abs(hn.y - c0));
    ring *= ring*(3. - 2.*ring);                                                     // 縁をもう一段なめらかに
    float facing = smoothstep(.0, .55, dot(N, V));
    float lhl = length(hl); ring *= facing*smoothstep(.15, .3, lhl)*(1. - smoothstep(1.7, 1.95, lhl));
    float kL = .25 + .75*smoothstep(-.15, .7, dot(N, L));                             // 光の向き：光を受ける側ほど強く、陰の側は淡く残す
    float mx = max(max(base.r, base.g), base.b);
    vec3 hue = base/max(mx, .02);                                                     // 髪の色相（明るさ 1 に揃えた色）
    float hv = clamp(mx*2.6 + .1, .14, .6)*mix(.7, 1., lit);                         // 明るさは髪の地の明るさに比例（黒髪は深い青の艶、茶髪は赤茶の艶。白へは届かない）
    vec3 rc = mix(base, sat(hue, 1.3)*hv, .85)*mix(uShadeCol*1.6, uSunCol, lit);
    col = mix(col, max(col, rc), ring*kL*.8);
  }
  // 逆光の縁：太陽側を向いた輪郭だけが光る
  float fr = 1. - max(dot(N, V), 0.); float fa = fwidth(fr) + .01;
  float toSun = smoothstep(-.15, .45, dot(N, uSunDir));
  float rim = smoothstep(.7 - fa, .7 + fa, fr*(.25 + .75*toSun))*uOpt.z;
  float flatK = (uKind > 5.5 && uKind < 6.5) || (uKind > 7.5 && uKind < 8.5) ? 1. - smoothstep(.45, .8, abs(N.y)) : 1.;   // 8＝板の裏の帯   // 板（aKind 6）：上・下を向いた面は縁にしない（滑り止めの面はいつも斜めに見え、面ごと縁の光で生成りに光った。docs/98 Q）
  rim *= flatK;
  col = drain(col); col = mix(col, mix(base, vec3(1.), .55)*mix(uRimCol, vec3(1.6,1.62,1.75), uDrain), rim);
  float rimC = smoothstep(.72 - fa, .72 + fa, fr*(1. - toSun))*uPole.y*uOpt.z*(1. - uDrain)*flatK;   // 2 極：太陽と反対の縁に水色の細い光（空からの光。暖の縁と対で人物が背景から前へ出る）
  col = mix(col, mix(base, vec3(1.), .5)*uPoleCool*1.25, rimC*.75);
  col += base*fxL(vWp, N)*.35*(1. - .7*uDrain);                                         // 手応えの光が人物も照らす（街より弱く。強いと相手の色が白茶けた）
  if (uKind > 4.5 && uKind < 5.5) col += uEdgeCol*uEdge*(.35 + .65*fr);
  if (uHit.w > 0.) col += uHitCol*uHit.w*smoothstep(.62, .97, fr)*(.1 + .9*max(dot(N, uHit.xyz), 0.));   // 当たりの輪郭の光：体の面は塗らず、縁だけを当たりの来た側へ寄せて光らせる（clash.js）  // 刃が立つ（差のあいだ、刃が光る）
  float crkA = 0.;
  #ifdef USE_CRK
  if (uCrack.x > .001 && vCrkL > .01) {   // 得物の崩れ：裂け目の光（縁が欠けたぎざぎざの縦の割れ）、裂けて覗く内側、根から握りへ先走る細い罅。とどめが入る間は白熱して脈打つ
    float k = uCrack.x, g = max(uCrack.y, 0.), gg = smoothstep(.5, .9, g), cr = smoothstep(.15, .35, g)*(1. - gg), t = vCrkT,   /* gg＝金（とどめが入る：光の値が 1 へ）、cr＝暗い紅（崩れる直前：signs.js が光の値を 0.35 にする段） */ s0 = 1. - (.14 + .72*k), hair = s0 - .1 - .12*k, pl = .5 + .5*sin(abs(uCrack.z)*10.);
    float fw = fwidth(vUv.y) + fwidth(vUv.x)*.3 + 1e-5;
    float cl = .045 + .02*vCrkL, ci = floor(vUv.x/cl), fr = fract(vUv.x/cl);
    float jag = (hash(ci*2.3) - .5)*.006 + (fr - .5)*(hash(ci*5.9) - .5)*.012;                      // 区切りごとに折れ曲がる裂け目（ぎざぎざ）
    float bite = step(hash(ci*3.17 + 1.3), .25 + .5*k)*smoothstep(.05, .35, fr)*(1. - smoothstep(.65, .95, fr));   // 欠けた所は裂け目が太い（縁が欠けて光が覗く）
    float sh = clamp((.9 - vCrkL)/.5, 0., 1.);                                                       // 短い得物（猫足の刃 0.36m）ほど：割れを太く・途切れを減らし・強く光らせる（形には依らず長さだけで決まる）
    float w = max((.003 + .005*k + .005*bite)*(1. + 1.4*sh), fw*(2.2 + 1.6*sh)*(1. + .6*(1. - gg)));   // 光らない間は、小さく映る得物ほど線を太くして読ませる（強めて光らせない）
    float m = (1. - smoothstep(w*.55, w*1.25, abs(vUv.y - jag)))*step(hair, t)*mix(.55, 1., smoothstep(hair, s0, t));
    m *= max(step(hash(ci*1.71 + .4), .45 + .4*k + .35*sh)*(.45 + .55*hash(ci*6.3)), bite);                  // 割れの線は区切りごとに途切れ、明るさも揃わない（一本の光の棒に見せない）
    float bi = floor(vUv.x/(cl*1.7)), bc = (bi + .5)*cl*1.7;                                          // 枝の罅：裂けの所々から横へ
    if (t > s0 && hash(bi*4.7) < .3 + .5*k) m = max(m, (1. - smoothstep(w*.4, w*1.1, abs(vUv.x - bc - abs(vUv.y)*(hash(bi*8.1) - .5)*2.)))*(1. - smoothstep(.006, .02 + .01*k, abs(vUv.y))));
    float inner = gl_FrontFacing ? 0. : step(s0 - .02, t);                                            // 裂けて覗く内側（閉じた形の裏の面は、裂けの中でしか見えない）
    vec3 hot = mix(vec3(2.6, 2.3, 1.8), vec3(3.4, 2.1, .9), .3 + .7*g)*(.9 + 1.1*k + g*(1.6 + 1.8*pl));
    float mpp = length(fwidth(vWp)); hot *= clamp(mpp/.0045, 1., mix(1.5 + 1.4*sh, 2.6 + .9*sh, g));                              // 画面で小さい得物ほど強く光らせる（ブルームのにじみで、細い刃でも遠目に読める。寄りの画では増やさない）
    // 表の面の割れ線は焦げた暗い線（芯だけ熾火の色）＝光るのは裂け目の内側だけ。とどめでも得物の表は光らない（光の棒に見せない。割れて開いた形が光の縁取りで読める）
    float core = m*(1. - smoothstep(w*.12, w*.5, abs(vUv.y - jag)));
    col *= 1. - .82*m;
    // 色の言葉（docs/01、統括 2026-12-09）：白＝弾きの閃き、金＝とどめが入る時だけ。割れの内側は、光の値が 0 の間は光らない（地より暗い割れ目）。崩れる直前は暗い紅（HDR にしない）。とどめが入る時だけ金の白熱。
    //   旧：内側は光の値が 0 でも割れの値に比例して白熱した（割れ 0.85 で約 1.8 倍の HDR）＝まだ斬れない相手の得物が橙〜白に光り、金の合図と紛れた（docs/121 B-8）
    col += vec3(1.6, .55, .18)*core*(.35 + .5*k)*(1. - inner)*gg + vec3(.38, .05, .04)*core*cr*(1. - inner);
    crkA = inner*.95;
    col = mix(col, mix(mix(col*.16, vec3(.34, .045, .04), cr), hot, gg), crkA);
  }
  #endif
  if (uKind > 7.5 && uKind < 8.5) { col *= 1. - .75*uBoard.y; col += base*uBoard.x*1.7; }   // 板の裏の帯：自分の傷で暗くなり、深手では拍で明滅（signs.js）
  if (uKind > 4.5 && uKind < 5.5 && uHam.x > .001) {   // 残心の刃文：白く飛んだ刃を、地（鋼の灰）と刃（明るい）に分け、境（刃文）を見せる。境の光が鍔元から切先へ 1 度浮かぶ（白い閃きは足さない＝値は 1 を越えない）
    float hu = vUv.x, hv = vUv.y*.5 + .5, hh = clamp((.32 + (hamonH(uHam.y, hu, uHam.z) - .3)*uHam.w)*mix(1., .75, smoothstep(.8, .95, hu)), .12, .78), bd = 1. - hh, aa = fwidth(hv)*1.1 + .015;
    float ha = smoothstep(bd - aa, bd + aa, hv), shin = smoothstep(.34 - aa, .34 + aa, hv), sw = exp(-pow((hu - uHam2.x)/uHam2.y, 2.));
    float nioi = exp(-pow((hv - bd)/(aa*1.6 + .04), 2.));
    // 色（docs/126 §11）：場面の光の暖かさは混ぜない。地＝青みの鋼の灰、鎬地＝青墨、刃＝白に近い冷たい明るさ（一覧の絵と同じ温度）。地鉄の色は 2 割だけ残す。
    //   暗い場面（夜）では、地と鎬地だけを場面の明るさに合わせて沈める（刃の白は残す）＝刃だけが浮かない
    float sceneK = clamp(dot(col, vec3(.3, .55, .15))*.75, .38, 1.);
    vec3 jiC = mix(vec3(.50, .60, .78), uHamCol, .2)*uHam2.z*1.25*sceneK, shC = jiC*vec3(.42, .46, .58), haC = mix(vec3(.74, .85, 1.), uHamCol, .1);
    vec3 hc = mix(mix(shC, jiC, shin), haC, ha) + vec3(.82, .9, 1.)*nioi*(.04 + uHam2.w*sw*.9);
    col = mix(col, min(hc, vec3(1.)), uHam.x);
  }
  col = mix(vec3(dot(col, vec3(.2126,.7152,.0722))), col, 1. - uDesat);   // よろけ：色が少し抜ける
  col += uFlash;
  gl_FragColor = vec4(col, crkA > .5 ? 0. : -0.0006);   // 裂け目の光は人物の印を外す＝ブルームで遠目にもにじむ。α＝−0.0006：人物の印（post.js の bloom の入口で人物のにじみを弱める。水たまりは −0.002 未満、空は正なので混ざらない）
}`;

// kind：0 布 1 肌 2 顔 3 髪 4 目 5 金属（刀）
export function celMat(o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, o.own || {}, { map: { value: o.map || null }, uUseMap: { value: o.map ? 1 : 0 }, uColor: { value: new THREE.Color(o.color !== undefined ? o.color : 0xffffff) }, uAlphaTest: { value: o.alphaTest || 0 },
      uOutline: { value: 0 }, uUseAttr: { value: o.attr ? 1 : 0 }, uKind: { value: o.kind || 0 }, uTh: { value: o.th !== undefined ? o.th : 0.56 }, uWidth: { value: 0 } }),
    vertexShader: VERT, fragmentShader: FRAG, side: o.side !== undefined ? o.side : THREE.FrontSide, vertexColors: !!o.vertexColors, transparent: false,
  });
  if (o.colorIsLinear) m.uniforms.uColor.value.copy(o.color);
  m.name = o.name || 'cel'; m.userData.kind = o.kind || 0; return m;
}
// 背面法の線（同じ骨・同じモーフを共有する複製メッシュ）
export function outlineOf(mesh, mat, width) {
  const m = mat.clone(); m.uniforms = Object.assign({}, mat.uniforms, { uOutline: { value: 1 }, uWidth: { value: width } }); m.side = THREE.BackSide; m.name = mat.name + '_line';
  if (mesh.geometry.attributes.aLd) m.defines = Object.assign({}, m.defines, { USE_LD: 1 });
  let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, m); o.bind(mesh.skeleton, mesh.bindMatrix); }
  else o = new THREE.Mesh(mesh.geometry, m);
  if (mesh.morphTargetInfluences) { o.morphTargetInfluences = mesh.morphTargetInfluences; o.morphTargetDictionary = mesh.morphTargetDictionary; }
  o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale); o.frustumCulled = false; o.userData.isLine = true; o.renderOrder = mesh.renderOrder;
  return o;
}
