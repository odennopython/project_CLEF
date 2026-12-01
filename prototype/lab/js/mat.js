// 絵の実験室：共通の GLSL と材質（光・影・霞は全部ここ。追加の全画面パスなしで材質内で計算する）
import * as THREE from 'three';

// 太陽：前方やや右の低い位置（かたわれ時。逆光）。道は -Z へ伸びる
export const SUN_AZ = 5 * Math.PI / 180, SUN_EL = 6.5 * Math.PI / 180;
export const sunDir = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL)).normalize();

export const U = {   // 全材質で共有する uniform（光と色の仕様はここに集める）
  uSunDir: { value: sunDir },
  uSunCol: { value: new THREE.Color(5.2, 2.35, 0.95) },      // 低い太陽の直射（HDR）
  uSkyCol: { value: new THREE.Color(0.15, 0.21, 0.56) },     // 上からの空の光＝陰の色（青紫）
  uGndCol: { value: new THREE.Color(0.20, 0.14, 0.27) },     // 下からの照り返し
  uWarmCol: { value: new THREE.Color(0.62, 0.25, 0.26) },    // 太陽側の地平の光（陰の中の桃色）
  uFogDen: { value: 0.0034 },
  uEmis: { value: 2.4 },
  uTime: { value: 0 },
  uShadowMap: { value: null }, uShadowMat: { value: new THREE.Matrix4() }, uShadowTexel: { value: new THREE.Vector2(1 / 2048, 1 / 2048) },
  uDetail: { value: null }, uSkyTex: { value: null }, uSkyTex2: { value: null },
  uDbg: { value: 0 }, uFlat: { value: 0 }, uShadowOn: { value: 1 },
};

export const GLSL_SKY = /* glsl */`
uniform vec3 uSunDir;
// 描いた空の階調（かたわれ時）。霞の色もここから取るので、遠景は必ず空へ溶ける
vec3 skyBase(vec3 d){
  d = normalize(d);
  float e = clamp(d.y, 0.0, 1.0);
  vec2 dh = normalize(d.xz + vec2(1e-5)); vec2 sh = normalize(uSunDir.xz);
  float az = dot(dh, sh) * 0.5 + 0.5;
  float cs = max(dot(d, uSunDir), 0.0);
  float a1 = pow(az, 1.6), a2 = pow(az, 3.5);
  vec3 zen = vec3(0.016, 0.040, 0.20);
  vec3 mid = mix(vec3(0.050, 0.100, 0.36), vec3(0.17, 0.15, 0.50), a1);
  vec3 low = mix(vec3(0.30, 0.22, 0.46), vec3(1.05, 0.36, 0.50), a1);
  vec3 hor = mix(vec3(0.20, 0.21, 0.42), vec3(2.6, 1.15, 0.45), a2);
  hor = mix(hor, vec3(0.85, 0.36, 0.46), a1 * (1.0 - a2) * 0.75);
  vec3 c = mix(hor, low, smoothstep(0.0, 0.11, e));
  c = mix(c, mid, smoothstep(0.07, 0.36, e));
  c = mix(c, zen, smoothstep(0.26, 0.9, e));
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
uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform vec2 uShadowTexel; uniform float uShadowOn;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// 柔らかい影：12 点のらせん標本（画素ごとに回す）。半影は約 0.3m
float shadowAt(vec3 wpos, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec4 sc = uShadowMat * vec4(wpos + n * 0.07 + uSunDir * 0.05, 1.0);
  vec3 p = sc.xyz * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float a = hash12(gl_FragCoord.xy) * 6.2832, s = 0.0;
  for (int i = 0; i < 12; i++){
    float r = sqrt((float(i) + 0.5) / 12.0) * 5.5; float th = a + float(i) * 2.39996;
    vec2 o = vec2(cos(th), sin(th)) * r * uShadowTexel;
    s += step(p.z - 0.0009, texture2D(uShadowMap, p.xy + o).r);
  }
  return s / 12.0;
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
uniform sampler2D map; uniform sampler2D uDetail; uniform sampler2D uSkyTex; uniform sampler2D uSkyTex2;
uniform vec3 uSunCol, uSkyCol, uGndCol, uWarmCol; uniform float uEmis, uDbg, uFlat, uTime;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying float vE;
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
#ifdef DETAIL
  // 寄りに耐えるための細部：筆むらの繰り返しを世界座標で掛ける
  vec3 an = abs(n); vec2 duv = an.y > 0.6 ? vW.xz : (an.x > an.z ? vW.zy : vW.xy);
  float dt = texture2D(uDetail, duv * 0.55).r; float dt2 = texture2D(uDetail, duv * 0.11 + 0.37).g;
  if (uFlat < 0.5) alb *= 0.80 + 0.26 * dt + 0.16 * dt2;
#endif
  float ndl = dot(n, uSunDir);
  float sh = shadowAt(vW, n);
#ifdef FOLIAGE
  float lit = sh * (0.35 + 0.35 * smoothstep(-0.6, 0.6, ndl));
#else
  float lit = sh * smoothstep(-0.02, 0.22, ndl);
#endif
  // 陰＝空の色（青紫）。太陽側を向く面は地平の桃色を拾う。下向きは路面の照り返し
  vec3 amb = mix(uGndCol, uSkyCol, n.y * 0.5 + 0.5);
  float toSun = max(dot(normalize(n.xz + vec2(1e-4)), normalize(uSunDir.xz)), 0.0) * (1.0 - abs(n.y));
  amb += uWarmCol * (0.10 + 0.50 * toSun * toSun);
  vec3 col = alb * (amb + uSunCol * lit * (0.35 + 0.65 * max(ndl, 0.0)));
#ifdef FOLIAGE
  col += alb * vec3(1.0, 0.9, 0.5) * uSunCol * sh * pow(max(dot(normalize(vW - cameraPosition), uSunDir), 0.0), 6.0) * 0.35;   // 葉の透過光
#endif
#ifdef ROAD
  // 路面：太陽へ向かう照り（逆光のぎらつき）と、水たまりの空の映り込み（偽の反射。街は映らない）
  vec3 v = normalize(vW - cameraPosition);
  float wet = smoothstep(0.35, 0.6, t.a);                                  // 路面のテクスチャの alpha＝濡れ
  vec3 rn = normalize(vec3((dt - 0.5) * 0.10 * (1.0 - wet), 1.0, (dt2 - 0.5) * 0.10 * (1.0 - wet)));
  vec3 r = reflect(v, rn);
  float fres = pow(1.0 - max(dot(-v, rn), 0.0), 4.0);
  vec3 refl = skyFull(vec3(r.x, max(r.y, 0.02), r.z));
  // 道の両側の家並みが空を遮る（映り込みの中に暗い帯ができる）。壁までの距離と高さで近似
  float tw = (sign(r.x) * 3.4 - vW.x) / (abs(r.x) > 1e-3 ? r.x : 1e-3); float hw = tw * r.y;
  float occ = 1.0 - smoothstep(5.5, 8.5, hw + 1.2 * sin(vW.z * 0.9 + tw * 0.2));
  refl = mix(refl, uSkyCol * 0.45 + uWarmCol * 0.08, occ * 0.92);
  float gl = pow(max(dot(r, uSunDir), 0.0), mix(12.0, 400.0, wet));
  col = mix(col, refl * mix(0.6, 0.95, sh), clamp(wet * (0.30 + 0.70 * fres) + (1.0 - wet) * fres * 0.30, 0.0, 1.0));
  col += uSunCol * gl * sh * mix(0.30, 5.0, wet) * (0.4 + 0.6 * dt);
  em = 0.0;
#endif
  col += alb * em * uEmis;
  col = applyFog(col, vW);
  if (uDbg > 0.5) {  // 検査用：R=日向(影の外かつ光へ向く) G=距離 B=発光
    gl_FragColor = vec4(lit, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), clamp(em, 0.0, 1.0), 0.0); return;
  }
  gl_FragColor = vec4(col, 0.0);   // alpha=0：空ではない（光芒とフレアの遮蔽に使う）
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
