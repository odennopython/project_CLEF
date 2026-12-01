// 空：描いた全天（階調は式、雲は起動時に2層を焼く）。雲は層ごとに別の速さでゆっくり流れる
import * as THREE from 'three';
import { U, GLSL_SKY, GLSL_FOG, sunDir } from './mat.js';

const NOISE = /* glsl */`
float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++){ s += a * vn(p); p = p * 2.03 + vec3(17.1, 3.7, 9.2); a *= .5; } return s; }
float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++){ s += a * vn(p); p = p * 2.1 + vec3(7.1, 13.7, 1.2); a *= .5; } return s; }
`;

const BAKE_FRAG = /* glsl */`
uniform float uLayer; varying vec2 vUv;
${GLSL_SKY}
${NOISE}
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
    vec2 P = planeOf(d); a = high(d);
    float dn = highP(P + sunH.xz * 0.22), dn2 = highP(P + sunH.xz * 0.55);
    float edge = clamp((a - dn) * 1.3, 0.0, 1.0), body = clamp((a - dn2) * 0.9 + 0.25, 0.0, 1.0);
    float e = d.y;
    // 3つの調子：陰（青紫）／中（藤〜桃）／縁（金桃）。塗り分けは少し硬く
    vec3 shade = mix(vec3(0.10, 0.12, 0.34), vec3(0.24, 0.15, 0.38), az);
    vec3 midc = mix(vec3(0.34, 0.26, 0.56), vec3(1.30, 0.42, 0.50), pow(az, 1.3));
    vec3 rim = mix(vec3(0.95, 0.55, 0.70), vec3(3.4, 1.55, 0.70), pow(az, 1.6));
    float tw = smoothstep(0.25, 0.0, e) * 0.5;      // 地平に近い雲ほど全体が染まる
    float inN = fbm(vec3(P * 5.0, 4.0));
    col = mix(shade, midc, smoothstep(0.30, 0.55, body + tw + (inN - 0.5) * 0.35));
    col = mix(col, rim, smoothstep(0.35, 0.75, edge) * (0.55 + 0.45 * az));
    col = mix(col, shade * 0.9, smoothstep(0.75, 1.0, a) * (1.0 - body) * 0.5);
    col += vec3(3.0, 1.3, 0.6) * pow(cs, 5.0) * (1.0 - a * 0.6);
    a *= 0.94;
  }
  gl_FragColor = vec4(sqrt(clamp(col * a / 6.0, 0.0, 1.0)), a);   // 乗算済み・平方根で 8bit に収める
}`;

export function bakeSky(renderer, W = 2048, H = 1024) { const keep = [];
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: { uSunDir: U.uSunDir, uLayer: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader: BAKE_FRAG, depthTest: false });
  const qm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); qm.frustumCulled = false; scene.add(qm);
  const out = [];
  for (let i = 0; i < 2; i++) {
    const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false });
    mat.uniforms.uLayer.value = i; renderer.setRenderTarget(rt); renderer.render(scene, cam); out.push(rt); keep.push(rt);
  }
  renderer.setRenderTarget(null); mat.dispose();
  U.uSkyTex.value = out[0].texture; U.uSkyTex2.value = out[1].texture;
  return { bytes: W * H * 4 * 2, rts: keep };
}

export function makeDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uSkyTex, uSkyTex2; uniform float uTime, uDbg; varying vec3 vD;
      ${GLSL_SKY}
      float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){
        vec3 d = normalize(vD);
        if (uDbg > 0.5) { gl_FragColor = vec4(0.0, 1.0, 0.0, 1.0); return; }
        vec3 c = skyGrad(d);
        float cs = max(dot(d, uSunDir), 0.0);
        // 星（天頂の側だけ、ごく少し）
        vec2 sp = d.xz / (abs(d.y) + 0.2) * 90.0; vec2 si = floor(sp); float sr = h21(si);
        float st = step(0.9955, sr) * smoothstep(0.16, 0.0, length(fract(sp) - 0.5)) * smoothstep(0.45, 0.85, d.y);
        c += vec3(0.8, 0.85, 1.0) * st * 0.6;
        c += vec3(60.0, 30.0, 12.0) * smoothstep(0.99990, 0.99997, cs);          // 太陽の円盤（HDR）
        float a = atan(d.x, -d.z) / 6.2831853 + 0.5; float v = sqrt(asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
        vec4 h = texture2D(uSkyTex2, vec2(a + uTime * 0.0006, v)); c = c * (1.0 - h.a) + h.rgb * h.rgb * 6.0;
        vec4 b = texture2D(uSkyTex, vec2(a + uTime * 0.00025, v)); c = c * (1.0 - b.a) + b.rgb * b.rgb * 6.0;
        float below = smoothstep(0.0, -0.06, d.y); c = mix(c, skyGrad(vec3(d.x, 0.0, d.z)) * 0.8, below);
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
    vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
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
