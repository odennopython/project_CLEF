// 絵の実験室：共通の GLSL と材質（光・影・霞は全部ここ。追加の全画面パスなしで材質内で計算する）
import * as THREE from 'three';

// 太陽：前方やや右の低い位置（かたわれ時。逆光）。道は -Z へ伸びる
export const SUN_AZ = 5 * Math.PI / 180, SUN_EL = 6.5 * Math.PI / 180;
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();
// 区画（docs/74 §8 の雨の夜を、縦切りの3戦目の区画として取り込んだ。docs/75 §14）。夜のときだけ材質に NIGHT を定義する（material.defines。夜の分岐は #ifdef の中＝夕方の計算は変わらない）。
// lab は URL で起動時に決めていたが、縦切りは戦いの途中で切り替えるので、区画の切り替え（main.js の setTheme）が材質の defines を入れ替えて組み直す（暗転の間に）
export const THEME = { night: false, name: 'dusk' };
export const NL = 24;   // 夜の点光源の数（街灯・自販機・店・信号・ネオン。カメラに近い順に毎コマ選ぶ）
const NIGHT_DEF = `#ifndef NL\n#define NL ${NL}\n#endif\n`;
// 材質の NIGHT を入れ替える（シェーダーに '#ifdef NIGHT' を含む物だけ）。戻り値＝入れ替えた数
export function setNightDefines(mats, on) { let n = 0; for (const m of mats) { if (!m || !m.isShaderMaterial) continue; if (!/#ifn?def NIGHT/.test(m.fragmentShader + m.vertexShader)) continue; m.defines = m.defines || {}; const had = 'NIGHT' in m.defines; if (on && !had) m.defines.NIGHT = 1; else if (!on && had) delete m.defines.NIGHT; else continue; m.needsUpdate = true; n++; } return n; }

export const U = {   // 全材質で共有する uniform（光と色の仕様はここに集める）
  uSunDir: { value: sunDir },
  uSunCol: { value: new THREE.Color(5.2, 2.35, 0.95) },      // 低い太陽の直射（HDR）
  uSkyCol: { value: new THREE.Color(0.062, 0.088, 0.33) },     // 上からの空の光＝陰の色（青紫）
  uGndCol: { value: new THREE.Color(0.13, 0.075, 0.17) },     // 下からの照り返し
  uWarmCol: { value: new THREE.Color(0.60, 0.19, 0.22) },    // 太陽側の地平の光（陰の中の桃色）
  uFogDen: { value: 0.0034 },
  uEmis: { value: 2.4 },
  uTime: { value: 0 },
  uSeam: { value: 1 },   // 路面の継ぎ目（docs/78 §24）。?off=seam で 0＝比べる用
  uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowTexel: { value: new THREE.Vector2(1 / 2048, 1 / 2048) },
  uDetail: { value: null }, uNoise: { value: null }, uWind: { value: new THREE.Vector2(0.9, 0.35) }, uSkyTex: { value: null }, uSkyTex2: { value: null },
  uDbg: { value: 0 }, uFlat: { value: 0 }, uShadowOn: { value: 1 },
  // 縦切り（slice）で足した物：道の繰り返し（影の地図は元の一区間だけ。z を区間へ折り返して読む）、手応えの光（刃の光の帯・火花が周りを照らす）、街の彩度（抜けのスロー）
  uWrap: { value: new THREE.Vector2(0, 0) },            // x＝区間の始まりの z（zA）、y＝区間の長さ L（0 なら折り返さない）
  uFxPos: { value: new THREE.Vector3(0, -99, 0) }, uFxCol: { value: new THREE.Color(0, 0, 0) }, uFxRad: { value: 2.5 },
  uFxPos2: { value: new THREE.Vector3(0, -99, 0) }, uFxCol2: { value: new THREE.Color(0, 0, 0) },
  uWorldSat: { value: 1 }, uWorldExpo: { value: 1 },
  // 画質の段（docs/75 §10、docs/74 §4 の軽くする順番）。uniform で切り替える＝シェーダーを組み直さない（切り替えでコマが詰まらない）
  uCloudLite: { value: 0 },    // 1：雲の太陽側の2つ目の標本を省く（3段の調子→2段）
  uDetailNear: { value: 0 },   // 1：壁と路面の細部を 25m より先で切る（20〜25m でなじませる）
  uCloudBaked: { value: 0 },   // 1：頭上の雲を画素ごとに描かず、焼いた絵（uSkyTex3）を読む
  uShadowN: { value: 12 },     // 柔らかい影の標本の数（12 か 6）
  uSkyTex3: { value: null }, uSkyT3: { value: 0 },
  uEve: { value: 0 },          // 宵（2戦目）：0＝夕方 → 1＝日が沈んだ後。空の階調を藍へ沈め、太陽の光と光芒を弱める（docs/75 §14）
  // 夜だけが読む（夕方のシェーダーでは #ifdef の外に宣言が無いので使われない）
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector4()) },
  uScat: { value: 0.0045 }, uRefl: { value: null }, uReflMat: { value: new THREE.Matrix4() }, uMirrorPass: { value: 0 }, uRain: { value: 1 },
};

export const GLSL_SKY = NIGHT_DEF + /* glsl */`
uniform vec3 uSunDir; uniform float uEve;
#ifdef NIGHT
// 雨の夜の空：雲の底が街の灯で染まる（『天気の子』の夜）。地平は道の先（街の中心＝uSunDir の方角）ほど橙、横は桃紫、上は藍。黒は置かない
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  vec3 h0 = mix(vec3(0.17, 0.10, 0.21), vec3(0.46, 0.20, 0.19), pow(az, 3.0));
  vec3 h1 = mix(vec3(0.085, 0.065, 0.16), vec3(0.21, 0.10, 0.17), pow(az, 2.0));
  vec3 h2 = vec3(0.026, 0.030, 0.092);
  vec3 zen = vec3(0.009, 0.014, 0.050);
  vec3 c = mix(h0, h1, smoothstep(0.0, 0.07, e));
  c = mix(c, h2, smoothstep(0.05, 0.30, e));
  c = mix(c, zen, smoothstep(0.25, 0.90, e));
  return c;
}
vec3 skyGlow(vec3 d){ return vec3(0.0); }
#else
// 描いた空の階調（かたわれ時）。霞の色もここから取るので、遠景は必ず空へ溶ける
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  float a1 = pow(az, 1.5), a2 = pow(az, 4.0), a3 = pow(az, 12.0);
  // マジックアワーの帯：太陽側は 金→橙→桃→紫→藍、反対側は 低い桃紫の帯（地球の影の上）→青→藍
  vec3 s0 = mix(vec3(1.9, 0.78, 0.36), vec3(3.4, 1.55, 0.50), a3);
  vec3 s1 = vec3(1.75, 0.56, 0.24);
  vec3 s2 = vec3(1.05, 0.30, 0.36);
  vec3 s3 = vec3(0.44, 0.15, 0.44);
  vec3 s4 = vec3(0.12, 0.09, 0.40);
  vec3 o0 = vec3(0.36, 0.24, 0.46), o1 = vec3(0.40, 0.22, 0.46), o2 = vec3(0.15, 0.12, 0.40), o3 = vec3(0.06, 0.08, 0.32);
  vec3 c0 = mix(o0, s0, a1), c1 = mix(o1, s1, a2 * 0.85 + a1 * 0.15), c2 = mix(o1 * 0.8, s2, a1), c3 = mix(o2, s3, a1), c4 = mix(o3, s4, a1);
  vec3 zen = vec3(0.012, 0.030, 0.17);
  vec3 c = mix(c0, c1, smoothstep(0.0, 0.04, e));
  c = mix(c, c2, smoothstep(0.03, 0.10, e));
  c = mix(c, c3, smoothstep(0.08, 0.20, e));
  c = mix(c, c4, smoothstep(0.17, 0.36, e));
  c = mix(c, zen, smoothstep(0.32, 0.95, e));
  // 宵（2戦目、uEve）：日が沈んだ後。地平の太陽側にだけ橙〜桃の帯を残し、上ほど藍へ沈める（黒は置かない）
  c = mix(c, c * mix(vec3(0.50, 0.28, 0.46), vec3(0.13, 0.14, 0.40), smoothstep(0.0, 0.18, e)) * mix(0.45, 1.0, a2 * (1.0 - smoothstep(0.0, 0.08, e))), uEve);
  return c;
}
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return (vec3(2.6, 1.25, 0.55) * pow(cs, 48.0) + vec3(0.9, 0.34, 0.22) * pow(cs, 7.0) * 0.55) * (1.0 - 0.8 * uEve); }
#endif
vec3 skyGrad(vec3 d){ return skyBase(d) + skyGlow(d); }
#ifdef NIGHT
// 夜の点光源：uLP＝位置と半径（負＝下向きの街灯）、uLC＝色（HDR）と霧の中の光の量
uniform vec4 uLP[NL]; uniform vec4 uLC[NL]; uniform float uScat, uRain;
vec3 lampLight(vec3 p, vec3 n){ vec3 o = vec3(0.0);
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; float R = abs(L.w); if (R < 0.01) continue; vec3 d = L.xyz - p; float l = length(d); if (l > R) continue;
    vec3 dn = d / l; float a = 1.0 - l / R; float k = a * a / (1.0 + l * l * 0.35); float w = 0.18 + 0.82 * max(dot(n, dn), 0.0); if (L.w < 0.0) w *= smoothstep(0.0, 0.55, dn.y);
    o += uLC[i].rgb * k * w; }
  return o; }
// 霧雨の中の光：点光源の周りの光の量を視線に沿って積分（閉じた式。1/(h^2+s^2) の積分＝atan）。灯りの周りに光の暈ができる
vec3 lampScatter(vec3 ro, vec3 rd, float t){ vec3 o = vec3(0.0);
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; if (abs(L.w) < 0.01 || uLC[i].a <= 0.0) continue; vec3 q = L.xyz - ro; float b = dot(q, rd); float h = sqrt(max(dot(q, q) - b * b, 0.0) + 0.09);
    float I = (atan((t - b) / h) - atan(-b / h)) / h; o += uLC[i].rgb * uLC[i].a * I * exp(-length(q) * 0.012 - h * 0.30); }   // h：光と視線の距離。離れた光は効かない（全体に一様なベールを作らない）
  return o * uScat; }
#endif
`;

export const GLSL_FOG = /* glsl */`
uniform float uFogDen;
#ifdef NIGHT
// 夜の霧雨：色は「その方角の地平の空」（街の灯に染まった低い雲の色）。灯りの暈を足す
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 v = wpos - cameraPosition; float d = length(v); v /= d;
  float hf = exp(-max(wpos.y, 0.0) * 0.03);
  float f = 1.0 - exp(-d * uFogDen * mix(0.5, 1.0, hf));
  vec3 fd = normalize(vec3(v.x, 0.0, v.z)); fd.y = 0.05 + max(v.y, 0.0) * 0.5;
  vec3 fc = skyBase(fd) * 0.80;
  f = min(f, 0.95);
  return mix(col, fc, f) + lampScatter(cameraPosition, v, d);
}
#else
// 方向つきの霞：色は「その方角の地平の空」。太陽の方向ほど暖かく明るい。高い所ほど薄い
vec3 applyFog(vec3 col, vec3 wpos){
  vec3 v = wpos - cameraPosition; float d = length(v); v /= d;
  float hf = exp(-max(wpos.y, 0.0) * 0.022);
  float f = 1.0 - exp(-d * uFogDen * mix(0.45, 1.0, hf));
  vec3 fd = normalize(vec3(v.x, 0.0, v.z)); fd.y = 0.085 + max(v.y, 0.0) * 0.5;
  vec3 fc = skyBase(fd) * 0.80 + skyGlow(fd) * 0.10;
  f = min(f, 0.93);
  return mix(col, fc, f);
}
#endif
`;

export const GLSL_SHADOW = /* glsl */`
uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform vec2 uShadowTexel; uniform float uShadowOn; uniform vec2 uWrap; uniform float uShadowN;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// 柔らかい影：12 点のらせん標本（画素ごとに回す）。半影は約 0.3m
float shadowAt(vec3 wpos, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  if (uWrap.y > 0.0) wpos.z = uWrap.x - mod(uWrap.x - wpos.z, uWrap.y);   // 繰り返した区間：元の区間の影を読む
  vec4 sc = uShadowMat * vec4(wpos + n * 0.07 + uSunDir * 0.05, 1.0);
  vec3 p = sc.xyz * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float a = hash12(gl_FragCoord.xy) * 6.2832, s = 0.0;
  for (int i = 0; i < 12; i++){
    if (float(i) >= uShadowN) break;   // 低い段は 6 点（同じらせんを半分の数で）
    float r = sqrt((float(i) + 0.5) / uShadowN) * 5.5; float th = a + float(i) * 2.39996;
    vec2 o = vec2(cos(th), sin(th)) * r * uShadowTexel;
    s += step(p.z - 0.0009, texture2D(uShadowMap, p.xy + o).r);
  }
  return s / uShadowN;
}
`;

const VERT = /* glsl */`
attribute float aE;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
void main(){
  vUv = uv; vC = color.rgb; vE = aE;
  vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */`
uniform sampler2D map; uniform sampler2D uDetail; uniform sampler2D uSkyTex; uniform sampler2D uSkyTex2; uniform sampler2D uNoise;
uniform vec3 uSunCol, uSkyCol, uGndCol, uWarmCol; uniform float uEmis, uDbg, uFlat, uTime, uDetailNear;
uniform vec3 uFxPos, uFxCol, uFxPos2, uFxCol2; uniform float uFxRad, uWorldSat, uWorldExpo;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
// 手応えの光：刃の光の帯と火花が、近くの路面と壁を照らす（点光源2つ。距離の二乗で減衰、半径 uFxRad で 0）
vec3 fxLight(vec3 p, vec3 n){ vec3 o = vec3(0.0);
  vec3 d = uFxPos - p; float l = length(d); float a = max(0.0, 1.0 - l / uFxRad); o += uFxCol * a * a * (0.25 + 0.75 * max(dot(n, d / max(l, 1e-3)), 0.0));
  d = uFxPos2 - p; l = length(d); a = max(0.0, 1.0 - l / uFxRad); o += uFxCol2 * a * a * (0.25 + 0.75 * max(dot(n, d / max(l, 1e-3)), 0.0));
  return o; }
${GLSL_SKY}
${GLSL_FOG}
${GLSL_SHADOW}
#ifdef NIGHT
uniform sampler2D uRefl; uniform mat4 uReflMat; uniform float uMirrorPass;
// 雨の波紋：0.33m の升ごとに1滴。広がる輪の傾きを返す（路面の法線を揺らす＝映り込みが輪の形に崩れる）
vec2 h22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
vec2 ripples(vec2 p, float t){ vec2 g = floor(p), f = fract(p), acc = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){ vec2 o = vec2(float(i), float(j)); vec2 h = h22(g + o); vec2 c = o + h - f; float ph = fract(t * (0.55 + 0.5 * h.x) + h.y * 7.3);
    float d = length(c); float w = d - ph * 0.95; float ring = sin(w * 38.0) * exp(-w * w * 160.0) * (1.0 - ph) * (1.0 - ph); acc += c / max(d, 1e-3) * ring; }
  return acc; }
// 夜の照り返しの筋：映る灯りが縦に伸びる（方位に狭く高さに広い。濡れが浅いほど長い）
vec3 lampSpec(vec3 p, vec3 r, float gloss){ vec3 o = vec3(0.0); vec2 rh = normalize(r.xz + vec2(1e-5));
  for (int i = 0; i < NL; i++){ vec4 L = uLP[i]; if (abs(L.w) < 0.01) continue; vec3 d = L.xyz - p; float l = length(d); vec3 dn = d / l;
    float dAz = acos(clamp(dot(rh, normalize(dn.xz + vec2(1e-5))), -1.0, 1.0)), dEl = r.y - dn.y;
    float sAz = 0.16 / l + mix(0.045, 0.010, gloss), sEl = mix(0.42, 0.10, gloss);
    o += uLC[i].rgb * exp(-dAz * dAz / (sAz * sAz) - dEl * dEl / (sEl * sEl)) / (1.0 + l * l * 0.012); }
  return o; }
#endif
vec2 skyUv(vec3 d){ float a = atan(d.x, -d.z); float el = asin(clamp(d.y, 0.0, 1.0)); return vec2(a / 6.2831853 + 0.5, sqrt(el / 1.5707963)); }
vec3 skyFull(vec3 d){
  vec3 c = skyGrad(d); vec2 uv = skyUv(d);
  vec4 h = texture2D(uSkyTex2, uv); c = c * (1.0 - h.a) + h.rgb * h.rgb * 6.0;
  vec4 b = texture2D(uSkyTex, uv); c = c * (1.0 - b.a) + b.rgb * b.rgb * 6.0;
  return c;
}
#ifdef ROAD
uniform float uSeam;
// 路面の継ぎ目（docs/81 §4.2、docs/78 §24）：道を横切る縁を不揃いな間隔で置く（平均 約 2.35m。区切り 2.0m ごとに 85% で 1 本、位置は区切りの中で揺らす）。
//   全幅の目地（8 割）と、補修の継ぎの縁（途中まで、2 割）。速さは「縁が視野の一点を横切る頻度」で感じる（Larish & Flach 1990）ので、流れの速さに比例して縁の数が増える。
//   x＝幅の外の道（|x|>5.6）には出さない。画素より細い所は濃さで表し（ちらつかない）、45m より先は消す。JS の写し＝world.js の roadSeams（音と測り）
vec2 roadSeam(vec3 w){
  float fw = max(fwidth(w.z), 1e-4), dist = length(w - cameraPosition), c0 = floor(w.z / 2.0), dk = 0.0, lip = 0.0;
  for (int k = -1; k <= 1; k++) { float c = c0 + float(k);
    float h1 = hash12(vec2(c, 1.0)), h2 = hash12(vec2(c, 2.0)), h3 = hash12(vec2(c, 3.0)), h4 = hash12(vec2(c, 4.0));
    if (h2 < 0.15) continue;
    float x0 = -5.6, x1 = 5.6; if (h2 > 0.85) { x0 = -5.6 + h4 * 6.0; x1 = x0 + 2.2 + 3.5 * h3; }
    float span = smoothstep(x0 - 0.02, x0 + 0.02, w.x) * (1.0 - smoothstep(x1 - 0.02, x1 + 0.02, w.x));
    float zc = (c + 0.12 + 0.76 * h1) * 2.0 + 0.035 * sin(w.x * 1.3 + c * 1.7), s = w.z - zc, d = abs(s), hw = 0.022 + 0.028 * h3;
    float cov = clamp((hw + 0.5 * fw - d) / fw, 0.0, 1.0) * min(1.0, 2.0 * hw / fw);
    float lp = clamp((0.035 + 0.5 * fw - abs(s - hw - 0.035)) / fw, 0.0, 1.0) * min(1.0, 0.07 / fw);
    dk = max(dk, cov * span); lip = max(lip, lp * span * (1.0 - cov)); }
  float far = smoothstep(48.0, 32.0, dist); return vec2(dk, lip) * far;
}
#endif
void main(){
  vec4 t = texture2D(map, vUv);
#ifdef ALPHATEST
  if (t.a < 0.5) discard;
  float em = 0.0;
#else
  float em = t.a * vE;
#endif
  vec3 n = normalize(vN);
#ifdef DOUBLE
  if (!gl_FrontFacing) n = -n;
#endif
#ifdef NIGHT
  if (uMirrorPass > 0.5 && vW.y < 0.15 && abs(n.y) > 0.7) discard;   // 映り込みの描画：路面に敷いた物（標示・線路・板）は映さない
#endif
  vec3 alb = t.rgb * vC;
  if (uFlat > 0.5) { alb = vC * vec3(0.62, 0.60, 0.58); em = 0.0; }
  float ao = 1.0; float mirror = 0.0;
#ifdef DETAIL
  // 寄りに耐えるための細部（世界座標）：筆むら・骨材の粒、壁は雨染み・裾の汚れ・塗りむら・地際の暗がり
  vec3 an = abs(n); bool vert = an.y < 0.5; vec2 duv = an.y > 0.6 ? vW.xz : (an.x > an.z ? vW.zy : vW.xy);
  float dt = texture2D(uDetail, duv * 0.55).r; float dt2 = texture2D(uDetail, duv * 0.11 + 0.37).g;
  float fg = texture2D(uNoise, duv * 1.9).b * 0.5 + texture2D(uNoise, duv * 4.3 + 0.3).g * 0.5;      // 細かい粒（約1cm〜）
  float dk = uDetailNear > 0.5 ? smoothstep(25.0, 20.0, length(vW - cameraPosition)) : 1.0;   // 画質の段：25m より先は細部を描かない（docs/74 §4-2）
  if (uFlat < 0.5 && dk > 0.0) {
    vec3 alb0 = alb;
    alb *= 0.84 + 0.20 * dt + 0.12 * dt2 + (fg - 0.5) * 0.10;
    float wem = clamp(em * 4.0, 0.0, 1.0);
    if (vert) {
      float hx = duv.x;
      // 塗りむら：色相をわずかに揺らす大きな斑
      float blot = texture2D(uNoise, vec2(hx, vW.y) * 0.045 + 0.21).a;
      alb *= mix(vec3(1.05, 1.0, 0.94), vec3(0.94, 0.98, 1.05), blot) * (0.94 + 0.12 * texture2D(uNoise, vec2(hx, vW.y) * 0.11).r);
      // 雨染み：縦に長い筋。上から垂れて下で薄れる
      float st = texture2D(uNoise, vec2(hx * 0.55, vW.y * 0.018 + hx * 0.003)).g;
      float st2 = texture2D(uNoise, vec2(hx * 2.1 + 0.3, vW.y * 0.05)).r;
      float rain = smoothstep(0.46, 0.80, st * 0.7 + st2 * 0.45) * (0.45 + 0.55 * texture2D(uNoise, vec2(hx * 0.12, vW.y * 0.09 + 0.5)).a) * (0.55 + 0.45 * smoothstep(1.0, 4.5, vW.y));
      alb *= mix(vec3(1.0), vec3(0.62, 0.62, 0.70), rain * (1.0 - wem));
      // 裾の汚れ：跳ね返りの泥。上端はぎざぎざ
      float hy = 0.32 + 0.38 * texture2D(uNoise, vec2(hx * 0.6, 0.5)).r + 0.10 * texture2D(uNoise, vec2(hx * 3.7, 0.2)).b;
      float dirt = 1.0 - smoothstep(hy * 0.45, hy, vW.y);
      alb *= mix(vec3(1.0), vec3(0.62, 0.58, 0.60), dirt * (0.6 + 0.4 * fg) * (1.0 - wem));
      // 苔：裾の汚れの中に少し
      alb = mix(alb, alb * vec3(0.72, 0.86, 0.62), dirt * smoothstep(0.55, 0.8, texture2D(uNoise, vec2(hx, vW.y) * 0.35).a) * 0.6 * (1.0 - wem));
      ao = 0.62 + 0.38 * smoothstep(0.0, 1.3, vW.y);                                     // 地際の暗がり
    }
    alb = mix(alb0 * (vert ? 0.95 : 1.0), alb, dk); ao = mix(1.0, ao, dk);   // 遠い所は細部の平均の明るさへなじませる
  }
#endif
  float ndl = dot(n, uSunDir);
  float sh = shadowAt(vW, n);
#ifdef FOLIAGE
  float lit = sh * (0.35 + 0.35 * smoothstep(-0.6, 0.6, ndl));
#else
  float lit = sh * smoothstep(-0.02, 0.22, ndl);
#endif
  // 陰＝空の色（青紫）。太陽側を向く面は地平の桃色を拾う。下向きは路面の照り返し
  vec3 amb = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5) * (0.86 + 0.24 * smoothstep(0.0, 10.0, vW.y));   // 高い所ほど空を多く見る
  float toSun = max(dot(normalize(n.xz + vec2(1e-4)), normalize(uSunDir.xz)), 0.0) * (1.0 - abs(n.y));
  amb += uWarmCol * (0.10 + 0.50 * toSun * toSun);
  vec3 col = alb * (amb * ao + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
#ifdef NIGHT
  col = alb * 0.88 * (amb * ao + lampLight(vW, n) * mix(1.0, ao, 0.5));   // 雨に濡れて少し暗い壁を、近くの灯りが照らす
#endif
#ifdef FOLIAGE
  col += alb * vec3(1.0, 0.9, 0.5) * uSunCol * sh * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 6.0) * 0.35;   // 葉の透過光
#endif
#ifdef ROAD
  vec2 seamV = uSeam > 0.5 ? roadSeam(vW) : vec2(0.0); alb *= (1.0 - 0.72 * seamV.x) * (1.0 + 0.22 * seamV.y);   // 継ぎ目：暗い目地と、その先の欠けた明るい縁（照り返し・映り込みも目地では切る＝下の 2 か所）   // 継ぎ目：暗い目地と、その先の欠けた明るい縁
#ifdef NIGHT
  // 夜の路面：雨の最中。全体が濡れ、水たまりは鏡。映り込みは平面の鏡映しの描画（uRefl）を読み、濡れの浅い所ほど縦に長くにじませる。灯りの筋は式で足す。波紋で揺らす
  vec3 v = normalize(vW - cameraPosition);
  float nb = texture2D(uNoise, vW.xz * 0.23).r, nb2 = texture2D(uNoise, vW.xz * 0.9 + 0.4).g, nb3 = texture2D(uNoise, vW.xz * 0.045 + 0.7).a;
  float pud = max(t.a + (nb - 0.5) * 0.55, smoothstep(0.46, 0.76, nb3 * 0.65 + nb * 0.45) * 0.66) + (nb2 - 0.5) * 0.16 + 0.04;
  float wet = smoothstep(0.42, 0.50, pud);
  float line = smoothstep(0.42, 0.60, dot(t.rgb, vec3(0.333)));
  float wear = smoothstep(0.35, 0.65, texture2D(uNoise, vW.xz * vec2(3.2, 0.7)).b * 0.6 + texture2D(uNoise, vW.xz * 7.0).g * 0.4 + (nb3 - 0.5) * 0.5);
  alb = mix(alb, alb * 0.42 + vec3(0.03, 0.03, 0.04), line * wear * 0.85);
  float ag = texture2D(uNoise, vW.xz * 6.5).b, ag2 = texture2D(uNoise, vW.xz * 15.0 + 0.2).g;
  alb *= (0.78 + 0.30 * ag * (0.6 + 0.4 * ag2)) * mix(0.55, 0.40, wet);   // 濡れた舗装は暗い
  col = alb * (amb * ao + lampLight(vW, vec3(0.0, 1.0, 0.0)));
  vec2 rp = (ripples(vW.xz * 3.0, uTime) + ripples(vW.xz * 4.7 + 3.1, uTime * 1.13) * 0.7) * uRain;
  vec3 rn = normalize(vec3((dt - 0.5) * 0.07 * (1.0 - wet) + rp.x * mix(0.05, 0.16, wet), 1.0, (dt2 - 0.5) * 0.07 * (1.0 - wet) + rp.y * mix(0.05, 0.16, wet)));
  vec3 r = reflect(v, rn);
  float fres = pow(1.0 - max(dot(-v, rn), 0.0), 5.0);
  float gloss = mix(0.35 + 0.25 * smoothstep(0.1, 0.42, pud), 1.0, wet);
  vec4 pc = uReflMat * vec4(vW.x + rn.x * 0.9, 0.0, vW.z + rn.z * 0.9, 1.0); vec2 ruv = pc.xy / pc.w * 0.5 + 0.5;
  float len = mix(0.11, 0.004, gloss * gloss);   // にじみの長さ（映す絵の高さに対する割合）
  vec3 refl = vec3(0.0); float ws = 0.0;
  for (int i = -4; i <= 4; i++){ float k = float(i) / 4.0; float w = exp(-k * k * 2.0); refl += texture2D(uRefl, clamp(ruv + vec2(0.0, k * len), 0.001, 0.999), mix(2.6, 0.3, gloss)).rgb * w; ws += w; }
  refl = min(refl / ws, vec3(12.0));
  float R = clamp(wet * (0.62 + 0.36 * fres) + (1.0 - wet) * (0.20 + 0.55 * fres), 0.0, 1.0);
  col = mix(col, refl, R);
  col += lampSpec(vW, r, gloss) * (0.35 + 0.65 * gloss) * (0.4 + 0.6 * fres);
  col *= (1.0 - 0.6 * seamV.x) * (1.0 + 0.12 * seamV.y);
  em = 0.0;
#else
  // 路面：雨上がりの濡れ。水たまりは輪郭をノイズで崩し、周りに湿りの輪。空の映り込み（偽の反射）と、太陽へ向かって縦に伸びる照り返しの筋
  vec3 v = normalize(vW - cameraPosition);
  float nb = texture2D(uNoise, vW.xz * 0.23).r, nb2 = texture2D(uNoise, vW.xz * 0.9 + 0.4).g, nb3 = texture2D(uNoise, vW.xz * 0.045 + 0.7).a;
  float pud = max(t.a + (nb - 0.5) * 0.55, smoothstep(0.50, 0.78, nb3 * 0.65 + nb * 0.45) * 0.62) + (nb2 - 0.5) * 0.16;   // 縁石ぎわ＋道の窪み
  float wet = smoothstep(0.42, 0.50, pud);                                  // 水たまり（縁ははっきり）
  float damp = max(smoothstep(0.12, 0.42, pud) * 0.55, smoothstep(0.52, 0.78, nb3) * 0.45);   // 湿った所（暗く、鈍く光る）
  // 白線のかすれ：明るい所（線）を粒と擦れで欠けさせる
  float line = smoothstep(0.42, 0.60, dot(t.rgb, vec3(0.333)));
  float wear = smoothstep(0.35, 0.65, texture2D(uNoise, vW.xz * vec2(3.2, 0.7)).b * 0.6 + texture2D(uNoise, vW.xz * 7.0).g * 0.4 + (nb3 - 0.5) * 0.5);
  alb = mix(alb, alb * 0.42 + vec3(0.03, 0.03, 0.04), line * wear * 0.85);
  // 骨材の粒：寄りで見える細かい明暗と、照り返しのきらめき
  float ag = texture2D(uNoise, vW.xz * 6.5).b, ag2 = texture2D(uNoise, vW.xz * 15.0 + 0.2).g;
  alb *= 0.78 + 0.30 * ag * (0.6 + 0.4 * ag2);
  alb *= 1.0 - damp * 0.38;
  col = alb * (amb * ao + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
  vec3 rn = normalize(vec3((dt - 0.5) * 0.10 * (1.0 - wet) + (nb2 - 0.5) * 0.02 * wet, 1.0, (dt2 - 0.5) * 0.10 * (1.0 - wet)));
  vec3 r = reflect(v, rn);
  float fres = pow(1.0 - max(dot(-v, rn), 0.0), 4.0);
  vec3 refl = skyFull(vec3(r.x, max(r.y, 0.02), r.z));
  float tw = (sign(r.x) * 5.8 - vW.x) / (abs(r.x) > 1e-3 ? r.x : 1e-3); float hw = tw * r.y;
  float occ = 1.0 - smoothstep(5.5, 8.5, hw + 1.2 * sin(vW.z * 0.9 + tw * 0.2));
  refl = mix(refl, uSkyCol * 0.30 + uWarmCol * 0.05, occ * 0.94);
  float gloss = max(wet, damp * 0.8);
  col = mix(col, refl * mix(0.55, 0.95, sh), clamp(wet * (0.45 + 0.55 * fres) + damp * (0.10 + 0.45 * fres) + (1.0 - gloss) * fres * 0.18, 0.0, 1.0));
  // 照り返しの筋：方位の差は狭く、高さの差は広く（縦に伸びる）
  vec2 rh = normalize(r.xz + vec2(1e-5)), shz = normalize(uSunDir.xz);
  float dAz = acos(clamp(dot(rh, shz), -1.0, 1.0)), dEl = r.y - uSunDir.y;
  float sAz = mix(0.13, 0.022, gloss), sEl = mix(0.34, 0.16, gloss);
  float streak = exp(-dAz * dAz / (sAz * sAz) - dEl * dEl / (sEl * sEl));
  float spark = smoothstep(0.80, 0.97, ag2 * ag) * (1.0 - wet);
  col += uSunCol * sh * streak * (mix(0.28, 1.8, gloss) + spark * 2.2) * (0.55 + 0.45 * fres) * (1.0 - occ * 0.85);
  col *= (1.0 - 0.6 * seamV.x) * (1.0 + 0.12 * seamV.y);   // 目地は照り返さない（濡れた路面でも縁が読める）
  mirror = (wet * (0.55 + 0.40 * fres) + damp * 0.22 * fres) * (1.0 - 0.8 * seamV.x);   // 合成パスで地平線を軸に画面を折り返して映す（街も映る）
  em = 0.0;
#endif
#endif
  col += alb * em * uEmis;
  col += alb * fxLight(vW, n);
  col *= uWorldExpo;
  col = applyFog(col, vW);
  col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, uWorldSat);
  if (uDbg > 0.5) {  // 検査用：R=日向(影の外かつ光へ向く) G=距離 B=発光
    gl_FragColor = vec4(lit, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), clamp(em, 0.0, 1.0), 0.0); return;
  }
  gl_FragColor = vec4(col, -mirror);   // alpha=0：空ではない（光芒とフレアの遮蔽に使う）。負＝水たまりの映り込みの量
}`;

export function paintMat(map, opt = {}) {
  const defines = {};
  if (opt.detail !== false) defines.DETAIL = 1;
  if (opt.road) defines.ROAD = 1;
  if (opt.alphaTest) defines.ALPHATEST = 1;
  if (opt.foliage) defines.FOLIAGE = 1;
  if (opt.double) defines.DOUBLE = 1;
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ map: { value: map } }, U), vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, defines, side: opt.double ? THREE.DoubleSide : THREE.FrontSide });
  m.userData.alphaMap = opt.alphaTest ? map : null;
  return m;
}

// 電線：画面上で 1 画素より細くならない帯。細い分は透明度で表す（階段を出さない）
export function wireMat() {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ uRes: { value: new THREE.Vector2(1280, 720) } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec3 aNext; attribute float aSide; attribute float aW; uniform vec2 uRes; varying float vA; varying vec3 vW; varying float vS;
      void main(){
        vec4 p0 = projectionMatrix * viewMatrix * vec4(position, 1.0); vec4 p1 = projectionMatrix * viewMatrix * vec4(aNext, 1.0);
        vec2 a = p0.xy / p0.w * uRes, b = p1.xy / p1.w * uRes; vec2 dir = normalize(b - a + vec2(1e-4)); vec2 nrm = vec2(-dir.y, dir.x);
        float px = aW * projectionMatrix[1][1] / max(p0.w, 0.01) * uRes.y * 0.5;   // 太さ（画素）
        float w = max(px, 1.3); vA = clamp(px / 1.3, 0.0, 1.0); vS = aSide; vW = position;
        p0.xy += nrm * aSide * w * 0.5 / uRes * p0.w * 2.0; gl_Position = p0;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uSunCol, uSkyCol; uniform float uDbg; varying float vA; varying vec3 vW; varying float vS;
      ${GLSL_SKY}
      ${GLSL_FOG}
      void main(){
        vec3 v = normalize(vW - cameraPosition); float cs = max(dot(v, uSunDir), 0.0);
        vec3 col = vec3(0.035, 0.04, 0.075) + uSkyCol * 0.05 + uSunCol * pow(cs, 10.0) * 0.16;   // 逆光で縁が光る
        col = applyFog(col, vW);
        float a = vA * (1.0 - smoothstep(0.55, 1.0, abs(vS)));
        if (uDbg > 0.5) { gl_FragColor = vec4(0.0, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), 0.0, 0.0); return; }
        gl_FragColor = vec4(col * a, a);
      }`,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}

// 影の地図用（深度だけ）
export function depthMat(alphaMap) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: alphaMap } }, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: alphaMap ? `uniform sampler2D map; varying vec2 vUv; void main(){ if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(1.0); }` : `void main(){ gl_FragColor = vec4(1.0); }`,
  });
}
