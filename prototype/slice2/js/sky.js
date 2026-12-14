// 空：描いた全天（階調は式、雲は起動時に2層を焼く）。雲は層ごとに別の速さでゆっくり流れる
import * as THREE from 'three';
import { takePaint } from './bakedpaint.js';
import { U, GLSL_SKY, GLSL_FOG, GLSL_BEND, NOON, sunDir } from './mat.js';

const NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++){ s += a * vn(p); p = p * 2.03 + vec3(17.1, 3.7, 9.2); a *= .5; } return s; }
float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * vn(p); p = p * 2.1 + vec3(7.1, 13.7, 1.2); a *= .5; } return s; }
`;


// 雲のための小さなノイズの絵（256²、4チャンネル＝周期の違う値ノイズ。繰り返し可）。雲は空のドームで画素ごとに描く（焼いた絵だと 360°を 2048px＝約6px/度しかなく、追走の画角では4倍粗い）
export function makeNoise(N = 256) {
  const pre = takePaint('noise', N, N);   // 焼いた物（tools/bake_paint.js、同じ計算の値）があれば計算しない（docs/156 §19.11）
  const data = pre || new Uint8Array(N * N * 4);
  if (!pre) {
  const r = (() => { let a = 9182736; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const freqs = [8, 16, 32, 4];
  // B：丸い玉の場（Worley の F1 を反転して丸屋根にする。12×12 の点、繰り返し可）＝積雲のもこもこの輪郭
  { const F = 12, pts = []; for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) pts.push([(i + 0.15 + r() * 0.7) / F, (j + 0.15 + r() * 0.7) / F, 0.75 + r() * 0.5]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N; let best = 0;
      const ci = Math.floor(u * F), cj = Math.floor(v * F);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const ii = ((ci + di) % F + F) % F, jj = ((cj + dj) % F + F) % F, p = pts[jj * F + ii]; let dx = u - p[0], dy = v - p[1]; dx -= Math.round(dx); dy -= Math.round(dy); const d = Math.hypot(dx, dy) * F / (0.95 * p[2]); best = Math.max(best, d < 1 ? Math.sqrt(1 - d * d) * p[2] : 0); }
      data[(y * N + x) * 4 + 2] = Math.round(Math.min(1, best / 1.25) * 255); } }
  freqs.forEach((F, ch) => { if (ch === 2) return; const g = new Float32Array(F * F).map(() => r()); const q = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / N * F, fy = y / N * F, ix = Math.floor(fx), iy = Math.floor(fy), tx = q(fx - ix), ty = q(fy - iy);
      const G = (i, j) => g[((j % F + F) % F) * F + ((i % F + F) % F)];
      const v = (G(ix, iy) * (1 - tx) + G(ix + 1, iy) * tx) * (1 - ty) + (G(ix, iy + 1) * (1 - tx) + G(ix + 1, iy + 1) * tx) * ty; data[(y * N + x) * 4 + ch] = Math.round(v * 255); } });
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.userData.bytes = N * N * 4 * 1.333;
  U.uNoise.value = t; return t;
}

// 描いた雲（高積雲〜層積雲の甲板）：輪郭ははっきり、中は 陰／中間／縁の光 の3調子。太陽側の縁が金〜桃に光り、薄い所は透けて輝く
export const GLSL_CLOUD = /* glsl */`
uniform sampler2D uNoise; uniform vec2 uWind; uniform float uCloudLite;
vec4 NZ(vec2 p){ return texture2D(uNoise, p); }
float bil(float n){ return 1.0 - abs(2.0 * n - 1.0); }
float cloudD(vec2 P){
  vec2 q = vec2(P.x * 0.50 + P.y * 0.10, P.y);                   // 横に長い雲の列（視線と直交）
  vec2 w = q + (NZ(q * 0.010 + 0.13).rg - 0.5) * 1.2;
  float big = NZ(w * vec2(0.008, 0.013) + vec2(0.31, 0.77)).a;    // 雲の塊と隙間の大きな配置
  float rows = NZ(vec2(w.x * 0.004, w.y * 0.035) + 0.5).r;        // 列の縞
  float puff = NZ(w * 0.022).b * 0.42 + NZ(w * 0.051 + 0.37).b * 0.28 + NZ(w * 0.12 + 0.71).b * 0.17 + NZ(w * 0.27 + 0.19).b * 0.08;   // 丸い膨らみを3段重ねる
  float n = NZ(w * 0.030).r * 0.25 + NZ(w * 0.2 + 0.2).g * 0.05;
  return puff + n + big * 0.62 + rows * 0.30 - 1.16;
}
float cirrusD(vec2 P){   // 高い所の筋雲（細く、斜めに流れる）
  vec2 q = mat2(0.86, -0.5, 0.5, 0.86) * P; q *= vec2(0.010, 0.11);
  float n = NZ(q + NZ(P * 0.012).ba * 0.6).r * 0.65 + NZ(q * 2.3 + 0.4).g * 0.35;
  return smoothstep(0.58, 0.82, n) * smoothstep(0.35, 0.75, NZ(P * 0.006 + 0.5).a);
}
#ifdef NIGHT
// 雨の夜の雲：低い雨雲がほぼ全天を覆う。底は街の灯で下から染まり（低い所・道の先ほど明るく暖かい）、上は藍の暗がり。ところどころの切れ間に深い空
vec4 cloudLayer(vec3 d, float t){
  float el = d.y; if (el < 0.004) return vec4(0.0);
  vec2 P = d.xz / (el + 0.05) * 3.2 + uWind * t * 0.7;
  float D = cloudD(P) + 0.30;
  float a = smoothstep(-0.06, 0.22, D);
  float thick = smoothstep(0.04, 0.45, D);
  float az = dot(normalize(d.xz + vec2(1e-5)), normalize(uSunDir.xz)) * 0.5 + 0.5;
  float low = smoothstep(0.55, 0.02, el);
  float bump = NZ(P * 0.045).b * 0.55 + NZ(P * 0.11 + 0.3).b * 0.30 + NZ(P * 0.26 + 0.7).g * 0.15;   // 雲の底のうねり
  // 調子：厚い所ほど下から街の灯を受けて明るい（雲の底のうねり）、薄い所・切れ間は深い藍。地平の近く・道の先ほど暖かい
  float lum = thick * (0.25 + 0.75 * bump);
  vec3 dark = vec3(0.016, 0.020, 0.062);
  vec3 lit = mix(vec3(0.19, 0.12, 0.29), vec3(0.52, 0.24, 0.20), pow(az, 3.0) * (0.3 + 0.7 * low));
  vec3 col = mix(dark, lit, clamp(lum * (0.50 + 0.65 * low), 0.0, 1.0));
  // 雨脚：遠くの雨雲から垂れる筋（地平の近くだけ）
  float shaft = smoothstep(0.55, 0.9, NZ(vec2(atan(d.x, -d.z) * 3.0, 0.3)).r) * smoothstep(0.22, 0.03, el);
  col = mix(col, lit * 0.9, shaft * 0.35);
  a *= smoothstep(0.004, 0.05, el) * 0.97;
  return vec4(col * a, a);
}
#elif defined(NOON)
// 夏の昼の雲（ステージ1）：まばらな積雲。上は白く、底は青灰。太陽側の縁が明るい。時計は uCloudT（風の強さで進む＝凪では止まる。docs/87 §5.1）
uniform float uCloudT; uniform vec2 uCloudOff;
vec4 cloudLayer(vec3 d, float tt){
  float el = d.y; if (el < 0.008) return vec4(0.0);
  vec2 P = d.xz / (el + 0.05) * 3.4 - uCloudOff * 0.55;   // 地面の雲の影と同じ積み（mat.js）
  vec2 sxz = normalize(uSunDir.xz);
  float D = cloudD(P) - 0.24;
  float fw = max(fwidth(D) * 1.2, 0.02);
  float a = smoothstep(0.0, fw, D);
  float D1 = cloudD(P + sxz * 0.8) - 0.24;
  float lit = clamp(0.55 + (D - D1) * 5.0, 0.0, 1.0);
  float core = smoothstep(0.0, 0.32, D);
  float cs = max(dot(d, uSunDir), 0.0);
  vec3 col = mix(vec3(1.38, 1.36, 1.32), vec3(0.46, 0.62, 0.98), core * (1.0 - lit) * 0.80);
  col *= 0.93 + 0.12 * NZ(P * 0.6 + 0.3).g;
  col += vec3(1.0, 0.95, 0.8) * (1.0 - smoothstep(0.0, 0.12, D)) * pow(cs, 10.0);
  col = mix(col, skyBase(d) * 1.05, smoothstep(0.22, 0.02, el) * 0.55);   // 遠い雲は霞む
  a *= smoothstep(0.03, 0.12, el) * 0.96;   // 地平の近くは晴れ（入道雲と海を見せる）
  return vec4(col * a, a);
}
// 入道雲（積乱雲）：道の先の右、沖の上に一つ。底は地平の霞に沈み、頭は高く盛り上がる。太陽（左）側の縁は白く、陰は青い。ほとんど動かない（遠いので、風が強くても形だけがわずかに流れる）
vec4 cumulo(vec3 d){
  float az = atan(d.x, -d.z), x = (az - 0.40) / 0.30, y = d.y / max(length(d.xz), 1e-3);
  if (y < -0.01 || y > 0.78 || abs(x) > 2.4) return vec4(0.0);
  float h = y / 0.56;
  float wdt = mix(1.10, 0.62, smoothstep(0.0, 0.75, h)) + 0.50 * smoothstep(0.80, 1.02, h);   // 上ほど細く、頭で少し広がる
  vec2 q = vec2(x * 2.2 + uCloudT * 0.004, y * 8.5);
  float puff = NZ(q * 0.31 + 0.2).b * 0.5 + NZ(q * 0.69 + 0.45).b * 0.3 + NZ(q * 1.55 + 0.8).b * 0.2;
  float D = (1.0 - abs(x) / wdt) * 0.95 + (puff - 0.5) * 1.0 - smoothstep(0.92, 1.12, h) * 1.4;
  float a = smoothstep(0.0, 0.05, D) * smoothstep(-0.005, 0.03, y);
  vec2 qs = q + vec2(sign(uSunDir.x) * 0.35, 0.25);
  float pS = NZ(qs * 0.31 + 0.2).b * 0.5 + NZ(qs * 0.69 + 0.45).b * 0.3 + NZ(qs * 1.55 + 0.8).b * 0.2;
  float DS = (1.0 - abs(x + sign(uSunDir.x) * 0.12) / wdt) * 0.95 + (pS - 0.5) * 1.0 - smoothstep(0.92, 1.12, h + 0.03) * 1.4;
  float lit = clamp(0.45 + (D - DS) * 3.5 + h * 0.35, 0.0, 1.0);
  vec3 col = mix(vec3(0.50, 0.60, 0.88), vec3(1.55, 1.52, 1.46), smoothstep(0.25, 0.75, lit));
  col = mix(col, vec3(0.42, 0.50, 0.74), smoothstep(0.12, 0.0, y) * 0.6);   // 底の灰青
  col = mix(col, skyBase(vec3(d.x, 0.0, d.z)), 0.22 + 0.25 * smoothstep(0.15, 0.0, y));   // 沖の霞
  return vec4(col * a, a);
}
#else
// d：方向、戻り値 rgb＝乗算済みの色（HDR）、a＝覆い
vec4 cloudLayer(vec3 d, float t){
  float el = d.y; if (el < 0.008) return vec4(0.0);
  vec2 P = d.xz / (el + 0.05) * 4.2 + uWind * t;
  vec2 sxz = normalize(uSunDir.xz);
  float D = cloudD(P);
  float fw = max(fwidth(D) * 1.2, 0.022);
  float a = smoothstep(0.0, fw, D);
  float az = dot(normalize(d.xz + vec2(1e-5)), sxz) * 0.5 + 0.5; float cs = max(dot(d, uSunDir), 0.0);
  float D1 = cloudD(P + sxz * 0.9), D2 = uCloudLite > 0.5 ? D + (D1 - D) * 2.89 : cloudD(P + sxz * 2.6);   // 画質の段（docs/74 §4-1）：2つ目の標本を省き、1つ目の差から外挿する（3段の調子→2段）
  float edge = clamp((D - D1) * 6.0, 0.0, 1.0) * smoothstep(0.0, 0.08, D);               // 太陽側の縁
  float side = clamp((D - D2) * 4.0 + 0.05, 0.0, 1.0);        // 太陽側の半身（中間の調子）
  float thin = 1.0 - smoothstep(0.0, 0.16, D);                // 薄い所
  float near = pow(az, 5.0) * smoothstep(0.75, 0.15, el), low = smoothstep(0.30, 0.03, el);
  vec3 shade = mix(vec3(0.14, 0.11, 0.31), vec3(0.17, 0.08, 0.20), near);           // 陰：遠くは藤、太陽の近くは赤みの暗い紫（逆光のシルエット）
  shade = mix(shade, vec3(0.07, 0.07, 0.22), smoothstep(0.35, 0.8, el) * (1.0 - near) * 0.6);
  vec3 mid = mix(vec3(0.78, 0.33, 0.50), vec3(1.45, 0.46, 0.32), near);              // 中：桃〜橙
  mid = mix(mid, vec3(0.38, 0.26, 0.55), smoothstep(0.3, 0.8, el) * (1.0 - near));
  vec3 rim = mix(vec3(1.7, 0.72, 0.58), vec3(3.6, 1.65, 0.62), near);                 // 縁：桃〜金（HDR）
  float tone = smoothstep(0.22, 0.55, side + low * 0.25 * (1.0 - near));
  vec3 col = mix(shade, mid, tone);
  float inner = NZ(P * 0.6 + 0.3).g; col *= 0.9 + 0.2 * inner;                      // 塗りのむら
  col = mix(col, rim, smoothstep(0.25, 0.85, edge) * (0.5 + 0.5 * az));
  col += vec3(3.2, 1.45, 0.55) * thin * pow(cs, 8.0) * 1.4;           // 透けて輝く縁（銀の裏地）
  col += vec3(2.0, 0.9, 0.36) * pow(cs, 30.0) * 1.5 * clamp(1.0 - D * 3.0, 0.0, 1.0);
  float fade = smoothstep(0.008, 0.06, el);
  a *= fade * 0.97;
  // 筋雲
  float ci = cirrusD(P * 0.55 + vec2(40.0, 13.0)) * smoothstep(0.06, 0.25, el) * (1.0 - a);
  vec3 cc = mix(vec3(0.9, 0.42, 0.62), vec3(3.0, 1.35, 0.55), near) * (0.5 + 0.5 * smoothstep(0.6, 0.1, el));
  return vec4(col * a + cc * ci * 0.55, clamp(a + ci * 0.5, 0.0, 1.0));
}
#endif
`;

const BAKE_FRAG = /* glsl */`
uniform float uLayer, uBakeT; varying vec2 vUv;
${GLSL_SKY}
${NOISE}
${GLSL_CLOUD}
vec3 dirOf(vec2 uv){ float a = (uv.x - 0.5) * 6.2831853; float el = uv.y * uv.y * 1.5707963; return vec3(sin(a) * cos(el), sin(el), -cos(a) * cos(el)); }
// 低い積雲の帯：底は平ら、頭はもくもく。逆光なので体は青紫、太陽側の縁が金色に光る
float bank(vec3 d){
  vec2 dh = normalize(d.xz); float y = d.y / max(length(d.xz), 1e-3);
  float T = 0.07 + 0.50 * pow(fbm3(vec3(dh * 1.7, 2.0)), 1.9) + 0.14 * smoothstep(0.5, 0.85, fbm3(vec3(dh * 0.9, 7.0)));
  vec3 q = vec3(dh.x * 6.0, y * 11.0, dh.y * 6.0);
  q += 0.35 * vec3(fbm3(q * 0.7 + 3.0), 0.0, fbm3(q * 0.7 + 9.0));
  float n = fbm(q) + (fbm(q * 3.1 + 5.0) - 0.5) * 0.22;
  float s = 1.0 - smoothstep(T * 0.15, T, y);
  float base = smoothstep(0.012, 0.03, y);
  return smoothstep(0.0, 0.035, n * 0.95 + s * 0.80 - 0.80) * base;
}
// 頭上の雲（高積雲〜ちぎれ雲）：平面に置いて遠近で地平へ流す。太陽側の縁と下面が桃〜金に染まる
float highP(vec2 P){
  vec2 w = P + 0.35 * vec2(fbm3(vec3(P * 0.8, 1.0)), fbm3(vec3(P * 0.8, 5.0)));
  float n = fbm(vec3(w.x * 0.55 + w.y * 0.1, w.y * 1.05 - w.x * 0.12, 3.0));
  float big = fbm3(vec3(w * 0.22, 11.0));
  float n2 = fbm(vec3(w * 4.0, 8.0)), n3 = fbm3(vec3(w * 13.0, 2.0));
  return smoothstep(0.50, 0.56, n * 0.75 + big * 0.42 + (n2 - 0.5) * 0.28 + (n3 - 0.5) * 0.07);
}
vec2 planeOf(vec3 d){ return d.xz / (d.y + 0.07); }
float high(vec3 d){ return highP(planeOf(d)) * smoothstep(0.02, 0.12, d.y); }
#ifdef NIGHT
void main(){   // 夜：層0＝地平の低い雨雲の帯（下から街の灯で染まる）、層1＝頭上の雨雲（路面の映り込み用）
  vec3 d = dirOf(vUv); vec3 col; float a;
  if (uLayer < 0.5) {
    a = bank(d) * 0.9; vec3 up = normalize(d + vec3(0.0, 0.035, 0.0)); float topL = clamp((a - bank(up)) * 1.6, 0.0, 1.0);
    float y = d.y / max(length(d.xz), 1e-3);
    vec3 glow = skyBase(vec3(d.x, 0.0, d.z));
    col = mix(glow * 1.15, vec3(0.05, 0.045, 0.11), smoothstep(0.0, 0.22, y) * 0.8 + topL * 0.2);
    a *= smoothstep(0.012, 0.05, y) * 0.9;
  } else { vec4 cl = cloudLayer(d, 0.0); a = cl.a; col = cl.rgb / max(a, 1e-3); }
  gl_FragColor = vec4(sqrt(clamp(col * a / 6.0, 0.0, 1.0)), a);
}
#else
void main(){
  vec3 d = dirOf(vUv); vec3 col; float a;
  vec3 sunH = normalize(vec3(uSunDir.x, 0.0, uSunDir.z)); float cs = max(dot(d, uSunDir), 0.0);
  float az = dot(normalize(d.xz), sunH.xz) * 0.5 + 0.5;
  if (uLayer < 0.5) {
    a = bank(d);
    vec3 up = normalize(d + vec3(0.0, 0.035, 0.0)); vec3 ts = normalize(d + (uSunDir - d) * 0.05 + vec3(0.0, 0.012, 0.0));
    float dUp = bank(up), dSun = bank(ts);
    float topL = clamp((a - dUp) * 1.6, 0.0, 1.0), sunL = clamp((a - dSun) * 1.4, 0.0, 1.0);
    float y = d.y / max(length(d.xz), 1e-3);
    vec3 skyc = skyGrad(d);
    vec3 shade = mix(vec3(0.10, 0.11, 0.30), vec3(0.30, 0.15, 0.32), az * az) * (0.75 + 0.5 * smoothstep(0.0, 0.25, y));
    shade = mix(shade, skyc * 0.55, 0.35);
    vec3 lit = mix(vec3(0.80, 0.50, 0.62), vec3(2.6, 1.25, 0.62), pow(az, 2.0));
    float lv = clamp(topL * 0.55 + sunL * 0.9, 0.0, 1.0);
    float bodyN = fbm(vec3(normalize(d.xz) * 14.0, y * 26.0));            // 体の中のもくもく（陰の段）
    col = mix(shade * (0.82 + 0.36 * smoothstep(0.42, 0.58, bodyN)), lit, smoothstep(0.18, 0.5, lv));
    float thin = 1.0 - smoothstep(0.0, 0.75, a);
    col += vec3(4.5, 2.4, 1.1) * pow(cs, 5.0) * (thin * 0.9 + sunL * 0.8) + vec3(1.1, 0.42, 0.40) * pow(az, 3.0) * thin * 0.35;
    // 底は地平の霞に溶ける
    a *= smoothstep(0.012, 0.05, y) * 0.97;
  } else {
    vec4 cl = cloudLayer(d, uBakeT); a = cl.a; col = cl.rgb / max(a, 1e-3);
  }
  gl_FragColor = vec4(sqrt(clamp(col * a / 6.0, 0.0, 1.0)), a);   // 乗算済み・平方根で 8bit に収める
}
#endif
`;

// 頭上の雲を 4096×1024 に焼く（低い段でだけ使う。docs/74 §4-3。起動後に一度だけ、段が下がった時に作る）
export function bakeHighClouds(renderer, W = 4096, H = 1024) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: { uSunDir: U.uSunDir, uNoise: U.uNoise, uWind: U.uWind, uLayer: { value: 1 }, uCloudLite: { value: 0 }, uBakeT: { value: U.uTime.value } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader: BAKE_FRAG, depthTest: false });
  const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qm.frustumCulled = false; scene.add(qm);
  const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false });
  const prev = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(prev); mat.dispose(); qm.geometry.dispose();
  U.uSkyTex3.value = rt.texture; U.uSkyT3.value = U.uTime.value; return { bytes: W * H * 4, rt };   // 今の時刻の雲を焼く（切り替えの瞬間に雲が跳ばない）
}
// 焼いておいた空（KTX2、tools/bake_tex.mjs）を使う。焼いた物と同じ設定（繰り返し・線形・ミップなし）
export function useBakedSky(t0, t1) {
  for (const t of [t0, t1]) { t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; }
  U.uSkyTex.value = t0; U.uSkyTex2.value = t1;
  return { bytes: (t0.image.width * t0.image.height + t1.image.width * t1.image.height), baked: true };
}
export function bakeSky(renderer, W = 2048, H = 1024, night = false) { const keep = [];   // night：雨の夜の雲（3戦目の区画。docs/75 §14）
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: { uSunDir: U.uSunDir, uNoise: U.uNoise, uWind: U.uWind, uLayer: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader: BAKE_FRAG, depthTest: false, defines: night ? { NIGHT: 1 } : {} });
  const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qm.frustumCulled = false; scene.add(qm);
  const out = [];
  let bytes = 0;
  for (let i = 0; i < 2; i++) {
    // 層0（地平の積雲の帯）はドームが直接読むので 2048。層1（頭上の雲）はドームでは画素ごとに描き、焼いた絵は路面の映り込みだけが読む＝ぼけてよいので 1/2
    const w = i ? W >> 1 : W, h = i ? H >> 1 : H; bytes += w * h * 4;
    const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false });
    mat.uniforms.uLayer.value = i; renderer.setRenderTarget(rt); renderer.render(scene, cam); out.push(rt); keep.push(rt);
  }
  renderer.setRenderTarget(null); mat.dispose(); qm.geometry.dispose();
  U.uSkyTex.value = out[0].texture; U.uSkyTex2.value = out[1].texture;
  return { bytes, rts: keep };
}

export function makeDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyTex, uSkyTex2, uSkyTex3; uniform float uTime, uDbg, uCloudBaked, uSkyT3, uWindLvl; varying vec3 vD;
      ${GLSL_SKY}
      ${GLSL_CLOUD}
      float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
#ifdef STAGE5
      // ステージ5「防波堤と灯台」の空（docs/78 §37）：uS5.x＝嵐の濃さ（0＝朝＝ふだんの夕〜朝の空のまま）、uS5.y＝眼（雲が地平へ退いて壁になり、上は星）、uS5.z＝稲光、uS5.w＝灯台の光の向き。
      //   嵐：低い雨雲が全天を覆い（藍と灰）、底が灯台の光で染まる。灯台の光は二本の帯が回り（雲と霞の中で見える光芒）、通った所の雲を白く照らす。眼：地平の上 28° までは雲の壁（月に照らされた縁）、その上は群青に星。
      float s5Beam(vec3 d, vec3 Lp, vec3 b, float haze){
        float c = dot(d, b), den = max(1.0 - c * c, 1e-4), dl = dot(d, Lp), bl = dot(b, Lp);
        float s = (c * dl - bl) / den, t = dl + c * s;
        if (s < 0.0 || t < 0.0) return 0.0;
        vec3 q = d * t - (Lp + b * s); float dist = length(q);
        float w = 1.2 + 0.05 * s;
        return exp(-dist * dist / (w * w)) / (1.0 + s * s * 0.00002) * haze;
      }
      vec4 s5Storm(vec3 d, vec3 dawnC){   // 戻り値：rgb＝嵐の空の色、a＝雲の覆い（0＝抜け）
        float el = d.y, eye = uS5.y, fl = uS5.z;
        vec3 hz = s5Horizon(vec3(d.x, 0.0, d.z)), c = s5Horizon(d);
        // 雲：全天を覆う雨雲。眼では地平から 0.48（約 28°）までが壁、その上は抜ける。壁の縁は月に照らされて青白い
        vec2 P = d.xz / (max(el, 0.0) + 0.07) * 3.2 + uWind * uTime * 0.9;
        float D = cloudD(P) + 0.62;
        float wallTop = 0.20 + 0.30 * (NZ(vec2(atan(d.x, -d.z) * 5.0, 0.4)).r - 0.3), wall = 1.0 - smoothstep(wallTop - 0.10, wallTop + 0.06, el);
        D = mix(D, D + 0.5 * wall - 0.9 * (1.0 - wall), eye);
        float a = smoothstep(-0.05, 0.22, D) * smoothstep(0.0, 0.03, el);
        float thick = smoothstep(0.0, 0.7, D);
        float bump = NZ(P * 0.05).b * 0.6 + NZ(P * 0.13 + 0.3).g * 0.4;
        vec3 cc = mix(vec3(0.018, 0.022, 0.045), vec3(0.085, 0.100, 0.150), thick * (0.3 + 0.7 * bump));
        cc = mix(cc, vec3(0.12, 0.15, 0.24), eye * wall * smoothstep(0.30, 0.0, abs(el - wallTop)) * 0.8);   // 壁の縁：月明かり
        cc += vec3(0.55, 0.62, 0.95) * fl * (0.35 + 0.65 * bump) * thick;                                 // 稲光：雲の中が白く光る
        // 灯台の光：二本の帯。霞が濃いほど（嵐）光芒がはっきり、眼では澄んで細い
        vec3 Lp = uS5b.xyz, b0 = vec3(cos(uS5.w), 0.012, sin(uS5.w)), b1 = vec3(-b0.x, 0.012, -b0.z);
        float hazeK = mix(1.0, 0.45, eye) * uS5b.w;
        float bm = (s5Beam(d, Lp, b0, hazeK) + s5Beam(d, Lp, b1, hazeK)) * 0.55;
        vec3 bcol = vec3(1.25, 1.12, 0.82);
        vec3 col = mix(c, cc, a) + bcol * bm * (0.25 + 0.75 * a) * 0.7;
        // 灯の核（レンズのまぶしさ）
        vec3 ld = normalize(Lp); float gl = max(dot(d, ld), 0.0);
        col += bcol * (pow(gl, 900.0) * 3.0 + pow(gl, 60.0) * 0.10) * uS5b.w;
        // 星（眼だけ。雲の抜けた所）
        vec2 sp = d.xz / (abs(el) + 0.2) * 80.0; vec2 si = floor(sp); float sr = h21(si);
        float st = step(0.9930, sr) * smoothstep(0.17, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.12, 0.30, el);
        col += vec3(0.85, 0.9, 1.0) * st * 0.9 * eye * (1.0 - a);
        // 地平の下：暗い海の遠く。灯台の光が水面に細く落ちる
        float below = smoothstep(0.0, -0.08, el); col = mix(col, mix(hz * 0.8, vec3(0.012, 0.022, 0.045), 0.6), below);
        return vec4(col, a);
      }
#endif
      void main(){
        vec3 d = normalize(vD);
        if (uDbg > 0.5) { gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0); return; }
        vec3 c = skyGrad(d);
        float cs = max(dot(d, uSunDir), 0.0);
#ifdef NIGHT
        { float a = atan(d.x, -d.z) / 6.2831853 + 0.5; float v = sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
          vec4 h = cloudLayer(d, uTime); c = c * (1.0 - h.a) + h.rgb;
          vec4 b = texture2D(uSkyTex, vec2(a + uTime * 0.00025, v)); c = c * (1.0 - b.a) + b.rgb * b.rgb * 6.0;
          float below = smoothstep(0.0, -0.06, d.y); c = mix(c, skyGrad(vec3(d.x, 0.0, d.z)) * 0.8, below);
          c += lampScatter(cameraPosition, d, 300.0);
          gl_FragColor = vec4(c, 0.0); return; }   // 夜は太陽が無い（光芒・フレアを使わない）
#endif
#ifdef NOON
        { // ステージ1：夏の昼。焼いた夕方の雲の絵は読まない。入道雲・積雲・太陽・地平の下の海（凪では鏡、風が出ると砕ける）
          vec4 cb = cumulo(d); c = c * (1.0 - cb.a) + cb.rgb;
          vec4 h = cloudLayer(d, uTime); c = c * (1.0 - h.a) + h.rgb;
          c += vec3(30.0, 29.0, 26.0) * smoothstep(0.99990, 0.99997, cs) * (1.0 - h.a);
          if (d.y < 0.0) { vec3 m = vec3(d.x, -d.y, d.z); float dep = -d.y, L = uWindLvl;
            vec3 refl = skyBase(m); vec4 rc = cumulo(m); refl = refl * (1.0 - rc.a) + rc.rgb;
            float fr = pow(1.0 - clamp(dep * 3.5, 0.0, 1.0), 5.0);
            vec3 sea = mix(vec3(0.035, 0.15, 0.32), refl * 0.88, 0.18 + 0.70 * fr);
            float n = NZ(vec2(atan(d.x, -d.z) * 40.0, 1.0 / max(dep, 0.004) * 0.6) + uTime * vec2(0.002, 0.0)).r;
            float g = pow(max(dot(m, uSunDir), 0.0), mix(700.0, 70.0, L)) * mix(1.0, smoothstep(0.45, 0.8, n) * 2.0, L);   // 陽の道
            sea += vec3(2.4, 2.25, 1.9) * g * 0.8;
            sea += vec3(0.9, 0.95, 1.0) * smoothstep(0.86, 0.96, n) * smoothstep(0.75, 1.0, L) * 0.5;   // 白い波頭（風が強い時だけ）
            c = mix(c, sea, smoothstep(0.0, -0.003, d.y)); }
          gl_FragColor = vec4(c, 1.0 - h.a * 0.5 - cb.a * 0.5); return; }
#endif
        // 星（天頂の側だけ、ごく少し）
        vec2 sp = d.xz / (abs(d.y) + 0.2) * 90.0; vec2 si = floor(sp); float sr = h21(si);
#ifdef STAGE7
        // AR7（docs/148 §4）：月夜の星は地平の近くまで（雨の前の雲の間。瞬く）。明るい星は少し大きく
        float st = step(0.9915, sr) * smoothstep(0.20, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.04, 0.30, d.y) * (0.55 + 0.45 * sin(uTime * (1.3 + 3.0 * h21(si + 7.0)) + sr * 40.0)) * (1.0 - 0.8 * uS7.z);
        c += vec3(0.85, 0.9, 1.0) * st * (0.5 + 1.6 * step(0.9985, sr));
#else
        float st = step(0.9955, sr) * smoothstep(0.16, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.45, 0.85, d.y);
        c += vec3(0.8, 0.85, 1.0) * st * 0.6;
#endif
        c += vec3(60.0, 30.0, 12.0) * smoothstep(0.99990, 0.99997, cs) * (1.0 - 0.92 * uEve)
#ifdef STAGE3
          * (1.0 - smoothstep(0.0, 0.35, uEve))   // ステージ3：日は橋の向こうへ沈んだ後（円盤は消す。開いた地平が白飛びするため）
#endif
#ifdef STAGE7
          * 0.0   // ステージ7：日は無い（「太陽」の向きは月。下で月の円盤を描く）
#endif
          ;          // 太陽の円盤（HDR）。宵は沈みかけ
#ifdef STAGE7
        { // 月（docs/137 ST7）：大きく低い月。縁は少し暗く、海（暗い斑）を雑音で。周りに淡い暈。雲は下の合成で月を覆う（雲に呑まれると見えない）
          vec3 md = uSunDir; float mc = dot(d, md), ang = acos(clamp(mc, -1.0, 1.0)), R7 = 0.027;
          vec3 ax = normalize(cross(md, vec3(0.0, 1.0, 0.0))), ay = cross(ax, md); vec2 q = vec2(dot(d, ax), dot(d, ay)) / R7;
          float disc = 1.0 - smoothstep(0.96, 1.0, length(q)), limb = sqrt(max(0.0, 1.0 - dot(q, q)));
          float mare = NZ(q * 0.22 + 0.17).r * 0.6 + NZ(q * 0.5 + 0.61).g * 0.4;
          vec3 mcol = vec3(1.85, 1.82, 1.62) * (0.72 + 0.28 * limb) * (1.0 - 0.32 * smoothstep(0.45, 0.7, mare));
          float mv = (0.12 + 0.88 * uS7.x) * (1.0 - 0.7 * uS7.z);   // 雲が月にかかる（x）・雨の前（z）：月は薄雲の奥へ沈む
          c = mix(c, mcol * mv + vec3(0.03, 0.035, 0.05) * (1.0 - mv), disc);
          c += (vec3(0.30, 0.34, 0.48) * exp(-ang / 0.09) * 0.75 + vec3(0.22, 0.27, 0.40) * exp(-ang / 0.30) * 0.30 + vec3(0.60, 0.65, 0.80) * exp(-max(ang - R7, 0.0) / 0.010) * 0.30) * (1.0 - disc) * mv; }   // AR7（docs/148 §7）：暈を一段強く（光の源が読めるように）   // 暈：広い淡い光と、縁のすぐ外の明るい輪
#endif
        float a = atan(d.x, -d.z) / 6.2831853 + 0.5; float v = sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
        // 光の筋：太陽から扇に広がる薄い光（雲の隙間から漏れる光の代わり。空の上で弱く）
        vec3 sv = normalize(d - uSunDir * dot(d, uSunDir) + vec3(1e-5)); float ang = atan(dot(sv, vec3(0.0, 1.0, 0.0)), dot(sv, normalize(cross(uSunDir, vec3(0.0, 1.0, 0.0)))));
        float fan = NZ(vec2(ang * 1.6, 0.37)).r * 0.6 + NZ(vec2(ang * 4.1, 0.71)).g * 0.4; fan = smoothstep(0.45, 0.85, fan);
        c += vec3(1.2, 0.55, 0.30) * fan * pow(cs, 8.0) * smoothstep(0.0, 0.2, d.y - uSunDir.y + 0.02) * 0.40 * (1.0 - uEve);
        vec3 eveT = mix(vec3(1.0), mix(vec3(0.30, 0.26, 0.52), vec3(0.85, 0.42, 0.50), pow(cs, 6.0)), uEve);   // 宵：雲は日の名残の桃だけを残して藍へ
#if defined(STAGE3) || defined(STAGE2)
        // ステージ3（docs/78 §40）：上の掛け算は雲の HDR（最大 6 倍）の橙に 0.3 を掛けるだけで、藍に沈み切らず桃〜紫が残った。宵が進むほど雲の「明るさだけ」を取り、藍の色に塗り替える。日の側の地平だけ桃を少し残す
        #ifdef STAGE3
        float k3 = smoothstep(0.25, 0.95, uEve), sunSide3 = pow(cs, 6.0) * (1.0 - 0.95 * k3);
#else
        // ステージ2（docs/78 §41）：かたわれ時の橙〜紫（宵の進み 0.3 まで）から、進むほど藍へ。ボス（1）で藍。終わりでも日の側の地平には桃を少し残す
        float k3 = smoothstep(0.28, 0.92, uEve), sunSide3 = pow(cs, 6.0) * (1.0 - 0.85 * k3);
#endif
        #ifdef STAGE3
        #define CLOUD3(rgb) mix((rgb) * eveT, vec3(0.26, 0.38, 1.0) * (dot((rgb), vec3(0.30, 0.59, 0.11)) * mix(0.30, 0.085, k3) + 0.012 * k3) + (rgb) * vec3(0.85, 0.42, 0.50) * 0.30 * sunSide3, k3)
        #else
        // ステージ2（docs/89 S-1）：雲は藍へ沈めず、明るい所は金、暗い所は朱〜葡萄茶へ（夕の朱と金）。宵が進むほど暗く
        #define CLOUD3(rgb) mix((rgb) * eveT, mix(vec3(1.05, 0.22, 0.10), vec3(1.55, 0.95, 0.32), smoothstep(0.15, 1.6, dot((rgb), vec3(0.30, 0.59, 0.11)))) * (dot((rgb), vec3(0.30, 0.59, 0.11)) * mix(0.62, 0.26, k3) + 0.02 * k3) * (1.0 + 0.6 * sunSide3), 0.35 + 0.65 * k3)
        #endif
#elif defined(STAGE7)
        // ステージ7（docs/137 ST7）：雲は月夜の藍灰。明るさだけを取って塗り替え、月に近い所は縁が銀に光る（雲が月にかかると縁が光る）。雨の前（uS7.z）は灰へ
        float m7 = pow(cs, 14.0), m7b = pow(cs, 3.0);
        // AR7（docs/148 §4）：新海の夜の雲＝藍の体に、月に近い所の銀の縁と、下の町の灯を受けた腹の暖み（地平に近いほど）。黒い塊にしない
        float tw7 = (1.0 - smoothstep(0.02, 0.22, d.y)) * (1.0 - uS7.z * 0.7);
        #define CLOUD3(rgb) (mix(vec3(0.105, 0.160, 0.320), vec3(0.090, 0.095, 0.110), uS7.z) * (0.50 + 0.55 * min(dot((rgb), vec3(0.30, 0.59, 0.11)), 1.5)) + vec3(0.12, 0.07, 0.045) * tw7 * (0.6 + 0.4 * min(dot((rgb), vec3(0.30, 0.59, 0.11)), 1.0)) + vec3(0.70, 0.78, 1.0) * min(dot((rgb), vec3(0.30, 0.59, 0.11)), 2.0) * (0.55 * m7 + 0.06 * m7b + 0.02) * (0.3 + 0.7 * uS7.x) * (1.0 - 0.6 * uS7.z))
#else
        #define CLOUD3(rgb) ((rgb) * eveT)
#endif
        vec4 h;
        if (uCloudBaked > 0.5) { vec4 hb = texture2D(uSkyTex3, vec2(a + (uTime - uSkyT3) * 0.0002, v)); h = vec4(hb.rgb * hb.rgb * 6.0, hb.a); }   // 画質の段（docs/74 §4-3）：焼いた雲（4096 幅）
        else h = cloudLayer(d, uTime);
#ifdef STAGE7
        h *= 0.7;   // ステージ7：雲は切れ切れ（月と星の抜けを残す）
        // AR7（docs/148 §7、統括「月を雲の切れ間に」）：月のまわり（約 2〜7°）は雲を薄くして円盤と暈を見せる。組の間に雲がかかる時（uS7.x が下がる）は切れ間も閉じる
        float s7gap = mix(1.0, smoothstep(0.035, 0.13, acos(clamp(dot(d, uSunDir), -1.0, 1.0))), 0.9 * uS7.x); h *= s7gap;
#endif
        c = c * (1.0 - h.a) + CLOUD3(h.rgb);
        vec4 b = texture2D(uSkyTex, vec2(a + uTime * 0.00025, v));
#ifdef STAGE7
        b *= s7gap;
#endif
        c = c * (1.0 - b.a) + CLOUD3(b.rgb * b.rgb * 6.0);
#ifdef STAGE3
        { // 一番星（ステージ3、docs/89 S-1）：宵が進むと、日の沈んだ方角の少し横・上に一つだけ灯る。HDR の点＋細い十字（ブルームが拾う）
          vec3 sd = normalize(vec3(uSunDir.x, 0.0, uSunDir.z) + vec3(uSunDir.z, 0.0, -uSunDir.x) * 0.30); vec3 sp1 = normalize(sd * 0.975 + vec3(0.0, 0.215, 0.0));
          vec3 q = d - sp1 * dot(d, sp1); float dd = dot(d, sp1) > 0.0 ? length(q) : 1.0; vec3 ax = normalize(cross(sp1, vec3(0.0, 1.0, 0.0))), ay = cross(ax, sp1);
          float qx = dot(q, ax), qy = dot(q, ay), on = smoothstep(0.35, 0.75, uEve);
          float core = exp(-dd * dd / (0.0016 * 0.0016)), cross1 = exp(-abs(qx) / 0.00035) * exp(-abs(qy) / 0.006) + exp(-abs(qy) / 0.00035) * exp(-abs(qx) / 0.006);
          c += vec3(1.0, 0.96, 0.86) * (core * 26.0 + cross1 * 1.6 + exp(-dd / 0.006) * 0.35) * on * (1.0 - 0.85 * max(h.a, b.a)) * (0.88 + 0.12 * sin(uTime * 2.3)); }
#endif
        float below = smoothstep(0.0, -0.06, d.y); c = mix(c, skyGrad(vec3(d.x, 0.0, d.z)) * 0.8, below);
#ifdef STAGE7
        // AR7（docs/148 §4）：丘の下の遠い町（空の球の地平より下）。暗い谷の地に、窓と街灯の灯が遠いほど細かく並ぶ（透視の格子＝方位 × 1/俯角）。
        //   地平の近くは霞（明るい青）に溶ける＝空気遠近の 4 層目。所々に白い灯（水銀灯）、遠い通りの灯の線。三角形・描く回数は増えない
        if (d.y < 0.0) { float dep = -d.y, az = atan(d.x, -d.z);
          vec3 land = vec3(0.020, 0.030, 0.070) * (0.8 + 0.4 * NZ(vec2(az * 3.0, dep * 6.0)).r), hz7 = skyGrad(vec3(d.x, 0.0, d.z)) * 0.8;
          vec3 cc = mix(land, hz7, exp(-dep * 38.0));
          vec2 g = vec2(az * 210.0, 1.1 / max(dep, 0.0015)); vec2 gi = floor(g), gf = fract(g) - 0.5; float hs = h21(gi), hs2 = h21(gi + 17.3);
          float blk = smoothstep(0.35, 0.65, NZ(vec2(az * 1.7, 2.0 / max(dep, 0.002) * 0.02)).g);   // 灯の多い街区と暗い田畑・森
          float dotk = smoothstep(0.30, 0.05, length(gf * vec2(1.0, 1.6))) * step(1.0 - 0.38 * blk - 0.06, hs);
          vec3 lc = hs2 > 0.86 ? vec3(0.80, 0.90, 1.10) : mix(vec3(1.10, 0.55, 0.22), vec3(1.05, 0.78, 0.40), hs2);
          float road = smoothstep(0.03, 0.0, abs(fract(az * 9.0 + 0.3 / max(dep, 0.002) * 0.05) - 0.5) - 0.47) * 0.0;
          cc += lc * dotk * (0.7 + 1.6 * hs2) * (1.0 - exp(-dep * 60.0)) * exp(-0.0009 / max(dep * dep, 1e-6) * 0.0) * (0.85 + 0.15 * sin(uTime * 2.0 + hs * 50.0));
          c = mix(c, cc + road, below); }
#endif
#ifdef STAGE5
        if (uS5.x > 0.001) { vec4 st5 = s5Storm(d, c); c = mix(c, st5.rgb, uS5.x); gl_FragColor = vec4(c, mix(1.0 - max(b.a, h.a * 0.5), (1.0 - st5.a) * 0.12, uS5.x)); return; }   // 嵐：光芒・フレアの元（alpha）はほぼ 0
#endif
        gl_FragColor = vec4(c, 1.0 - max(b.a, h.a * 0.5));    // alpha＝空がどれだけ抜けているか（光芒・フレア用）
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); m.frustumCulled = false; m.renderOrder = 10;
  return m;
}

// (C) 描いた板：遠景・中景。絵の中に逆光の陰影と窓の灯りを描き込み、距離の霞だけを実時間で掛ける
export function boardMat(tex) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({ map: { value: tex } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `${GLSL_BEND}
varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * vec4(bendW(w.xyz), 1.0); }`,   // ステージ1：遠景も坂に合わせて曲げる（道の先は沈み、後ろの山は上がる）
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform vec3 uSunCol, uSkyCol, uWarmCol; uniform float uEmis, uDbg; varying vec2 vUv; varying vec3 vW;
      ${GLSL_SKY}
      ${GLSL_FOG}
      void main(){
        vec4 t = texture2D(map, vUv); if (t.a < 0.02) discard;
        vec3 c = t.rgb / max(t.a, 1e-3);
        float lum = max(c.r, max(c.g, c.b)); float em = smoothstep(0.80, 0.97, lum);
        vec3 col = c * (uSkyCol * 0.9 + uWarmCol * 0.35) + c * em * uEmis * 0.8;
        col = applyFog(col, vW);
        if (uDbg > 0.5) { gl_FragColor = vec4(0.0, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), em, 0.0); return; }
        gl_FragColor = vec4(col * t.a, t.a);
      }`,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  });
}
export { sunDir };
