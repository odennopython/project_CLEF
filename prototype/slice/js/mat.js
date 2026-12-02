// 絵の実験室：共通の GLSL と材質（光・影・霞は全部ここ。追加の全画面パスなしで材質内で計算する）
import * as THREE from 'three';

// 太陽：前方やや右の低い位置（かたわれ時。逆光）。道は -Z へ伸びる
export const SUN_AZ = 5 * Math.PI / 180, SUN_EL = 6.5 * Math.PI / 180;
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();

export const U = {   // 全材質で共有する uniform（光と色の仕様はここに集める）
  uSunDir: { value: sunDir },
  uSunCol: { value: new THREE.Color(5.2, 2.35, 0.95) },      // 低い太陽の直射（HDR）
  uSkyCol: { value: new THREE.Color(0.062, 0.088, 0.33) },     // 上からの空の光＝陰の色（青紫）
  uGndCol: { value: new THREE.Color(0.13, 0.075, 0.17) },     // 下からの照り返し
  uWarmCol: { value: new THREE.Color(0.60, 0.19, 0.22) },    // 太陽側の地平の光（陰の中の桃色）
  uFogDen: { value: 0.0034 },
  uEmis: { value: 2.4 },
  uTime: { value: 0 },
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
};

export const GLSL_SKY = /* glsl */`
uniform vec3 uSunDir;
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
  return c;
}
vec3 skyGlow(vec3 d){ float cs = max(dot(normalize(d), uSunDir), 0.0); return vec3(2.6, 1.25, 0.55) * pow(cs, 48.0) + vec3(0.9, 0.34, 0.22) * pow(cs, 7.0) * 0.55; }
vec3 skyGrad(vec3 d){ return skyBase(d) + skyGlow(d); }
`;

export const GLSL_FOG = /* glsl */`
uniform float uFogDen;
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
vec2 skyUv(vec3 d){ float a = atan(d.x, -d.z); float el = asin(clamp(d.y, 0.0, 1.0)); return vec2(a / 6.2831853 + 0.5, sqrt(el / 1.5707963)); }
vec3 skyFull(vec3 d){
  vec3 c = skyGrad(d); vec2 uv = skyUv(d);
  vec4 h = texture2D(uSkyTex2, uv); c = c * (1.0 - h.a) + h.rgb * h.rgb * 6.0;
  vec4 b = texture2D(uSkyTex, uv); c = c * (1.0 - b.a) + b.rgb * b.rgb * 6.0;
  return c;
}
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
#ifdef FOLIAGE
  col += alb * vec3(1.0, 0.9, 0.5) * uSunCol * sh * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 6.0) * 0.35;   // 葉の透過光
#endif
#ifdef ROAD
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
  float tw = (sign(r.x) * 3.4 - vW.x) / (abs(r.x) > 1e-3 ? r.x : 1e-3); float hw = tw * r.y;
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
  mirror = wet * (0.55 + 0.40 * fres) + damp * 0.22 * fres;   // 合成パスで地平線を軸に画面を折り返して映す（街も映る）
  em = 0.0;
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
