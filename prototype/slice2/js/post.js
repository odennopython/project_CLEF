// 後処理の鎖：HDR → ブルーム（ディフュージョン）→ 光芒 → フレアとゴースト → トーンマップ＋分割トーン → FXAA
import * as THREE from 'three';
import { U, THEME, NOON, STAGE2, STAGE3 } from './mat.js';
import { installGrade } from './grade.js';   // 色調の最後の段（2 極・版ずれ。docs/96）
// ステージごとの分割トーン（夕・夜の合成。docs/89 S-1：ステージ2と3の色相が近かった）。2＝夕の朱と金（陰は葡萄茶、明部は金）、3＝宵の青紫（陰は群青、明部は白に近い藤）。夜（4）と 5 は既定
const ST_GRADE = STAGE2 ? { lift: [0.030, 0.014, 0.002], sh: [1.10, 0.95, 0.78], hi: [1.12, 1.01, 0.76] }   // ステージ2＝夕の朱と金（陰も青へ寄せず、焦茶へ）。ステージ3＝宵の青紫（docs/89 S-1）
  : STAGE3 ? { lift: [0.002, 0.008, 0.040], sh: [0.84, 0.93, 1.22], hi: [1.00, 0.98, 1.05] }
  : { lift: [0.004, 0.007, 0.030], sh: [0.92, 0.96, 1.10], hi: [1.07, 1.0, 0.90] };

const PUD = (() => { let o = false; try { o = new URLSearchParams(location.search).get('pud') === '0'; } catch (e) { /* 既定 */ } return o ? { ny: '9.0', ay: '0.010', near: '3.0' } : { ny: '3.0', ay: '0.008', near: '1.0' }; })();   // 水たまりのさざ波（docs/121 A-11）
const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const HF = THREE.HalfFloatType;

export function makePost(renderer, opt) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qscene = new THREE.Scene(), qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  qscene.add(quad); quad.frustumCulled = false;
  const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qscene, qcam); };
  const sm = (fs, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false });
  const off = opt.off || {};   // ?off=bloom,rays,flare,cap：原因の切り分け用（docs/78 §12）
  const P = { on: { bloom: !opt.nopost && !off.bloom, rays: !opt.nopost && !off.rays, flare: !opt.nopost && !off.flare, grade: true, vig: !opt.nopost, fxaa: opt.fxaa !== false, cap: !off.cap }, bytes: 0, dt: 1 / 60 };
  let W = 0, H = 0, sceneRT, ldrRT, mips = [], rayA, rayB, visRT, capRT = null, capI = 0;
  const NM = 6;
  const rt = (w, h, type, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), Object.assign({ type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, o));
  P.resize = (w, h) => {
    if (w === W && h === H) return; W = w; H = h;
    [sceneRT, ldrRT, rayA, rayB, visRT, ...mips.flat()].forEach((t) => t && t.dispose());
    sceneRT = rt(w, h, HF, { depthBuffer: true, samples: opt.msaa });
    ldrRT = rt(w, h, THREE.UnsignedByteType);
    mips = []; let mw = w >> 1, mh = h >> 1; let bytes = w * h * 8 * (1 + (opt.msaa || 0)) + w * h * 4 * (opt.msaa ? opt.msaa + 1 : 1) + w * h * 4;   // 色（HDR）の MSAA＋解決先、深さ（MSAA＋解決側）、LDR
    for (let i = 0; i < NM; i++) { mips.push([rt(mw, mh, HF), rt(mw, mh, HF)]); bytes += mw * mh * 8 * 2; mw >>= 1; mh >>= 1; }
    rayA = rt(w >> 2, h >> 2, HF); rayB = rt(w >> 2, h >> 2, HF); bytes += (w >> 2) * (h >> 2) * 16;
    visRT = rt(1, 1, HF);
    if (!capRT) capRT = [rt(1, 1, HF, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), rt(1, 1, HF, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })];   // 眩しさの安全弁の量（1×1 を2枚、交互に。大きさが変わっても持ち越す）
    P.bytes = bytes;
  };
  P.sceneRT = () => sceneRT;
  P.setMsaa = (n) => { if ((opt.msaa || 0) === n) return; opt.msaa = n; const w = W, h = H; W = 0; if (w) P.resize(w, h); };   // 画質の段（docs/75 §10）：描画先を作り直す

  const mDown = sm(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
    vec3 S(vec2 o){ return texture2D(t, vUv + o * px).rgb; }
    void main(){
      vec3 a = S(vec2(-2, 2)), b = S(vec2(0, 2)), c = S(vec2(2, 2)), d = S(vec2(-2, 0)), e = S(vec2(0, 0)), f = S(vec2(2, 0)), g = S(vec2(-2, -2)), h = S(vec2(0, -2)), i = S(vec2(2, -2));
      vec3 j = S(vec2(-1, 1)), k = S(vec2(1, 1)), l = S(vec2(-1, -1)), m = S(vec2(1, -1));
      vec3 col = e * 0.125 + (a + c + g + i) * 0.03125 + (b + d + f + h) * 0.0625 + (j + k + l + m) * 0.125;
      if (first > 0.5) { col = (any(isnan(col)) || any(isinf(col))) ? vec3(0.0) : max(col, 0.0);
        { float ca = texture2D(t, vUv).a; col *= mix(1.0, 0.3, step(-0.0015, ca) * step(ca, -0.0002)); }   // 人物（shade.js の α＝−0.0006）はにじみを 3 割に：寄りで顔が自分の光の霞に埋もれ、瞳が灰・頬の赤みが消えていた（2026-12-07 統括、face_v2_r4）   // 入口で NaN・Inf・負を落とす：一画素の NaN が縮小のたびに 2 倍に広がり、黒い円の塊になっていた（docs/89 R-1。発生源は法線 0 の頂点、world.js・chars.js で直した）
        float br = max(col.r, max(col.g, col.b)); float kn = clamp((br - 1.05) / 1.6, 0.0, 1.0); col *= kn * kn * (3.0 - 2.0 * kn) * 0.85 + 0.004; col = min(col, vec3(24.0)); }  // 明部だけ強く、全体も薄くにじむ（ディフュージョン）。2026-12-07 統括：膝 0.75→1.05、全体 0.010→0.004（日の当たる肌・白い服まで乳白に霞み、寄りが眠かった）
      gl_FragColor = vec4(col, 1.0);
    }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
  const mUp = sm(/* glsl */`uniform sampler2D t, add; uniform vec2 px; uniform float w; varying vec2 vUv;
    void main(){ vec3 s = vec3(0.0);
      s += texture2D(t, vUv + vec2(-1, -1) * px).rgb + texture2D(t, vUv + vec2(1, -1) * px).rgb + texture2D(t, vUv + vec2(-1, 1) * px).rgb + texture2D(t, vUv + vec2(1, 1) * px).rgb;
      s += 2.0 * (texture2D(t, vUv + vec2(-1, 0) * px).rgb + texture2D(t, vUv + vec2(1, 0) * px).rgb + texture2D(t, vUv + vec2(0, 1) * px).rgb + texture2D(t, vUv + vec2(0, -1) * px).rgb);
      s += 4.0 * texture2D(t, vUv).rgb; gl_FragColor = vec4(texture2D(add, vUv).rgb + s / 16.0 * w, 1.0); }`, { t: { value: null }, add: { value: null }, px: { value: new THREE.Vector2() }, w: { value: 1 } });
  // 光芒：空の抜け（alpha）×明るさを、太陽の画面位置へ向けて放射状にぼかす（1/4 解像度、2回）
  const mRay = sm(/* glsl */`uniform sampler2D t; uniform vec2 sun; uniform float first, len, asp; varying vec2 vUv;
    float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){ vec2 d = (sun - vUv) * len / 10.0; vec3 s = vec3(0.0); float j = h(gl_FragCoord.xy) * (first > 0.5 ? 1.0 : 0.0);
      for (int i = 0; i < 10; i++){ vec2 u = vUv + d * (float(i) + j); vec4 c = texture2D(t, u);
        if (first > 0.5) { c.rgb = (any(isnan(c.rgb)) || any(isinf(c.rgb))) ? vec3(0.0) : max(c.rgb, 0.0); vec2 q = (u - sun) * vec2(asp, 1.0); float r = length(q); float lum = max(c.r, max(c.g, c.b)); c.rgb = c.rgb * max(c.a, 0.0) * smoothstep(0.9, 3.0, lum) * exp(-r * 2.4); }
        s += c.rgb; }
      gl_FragColor = vec4(s / 10.0, 1.0); }`, { t: { value: null }, sun: { value: new THREE.Vector2() }, first: { value: 1 }, len: { value: 0.5 }, asp: { value: 1 } });
  // 太陽がどれだけ見えているか（1×1。読み戻さず、フレアのシェーダーが直接読む）
  const mVis = sm(/* glsl */`uniform sampler2D t; uniform vec2 sun; uniform float asp;
    void main(){ float s = 0.0; for (int i = 0; i < 24; i++){ float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 24.0) * 0.012; vec2 u = sun + vec2(cos(a) / asp, sin(a)) * r;
        float inb = step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); s += max(texture2D(t, u).a, 0.0) * inb; }
      vec2 e = smoothstep(vec2(-0.12), vec2(0.03), sun) * smoothstep(vec2(1.12), vec2(0.97), sun);
      gl_FragColor = vec4(vec3(s / 24.0), 1.0); }`, { t: { value: null }, sun: { value: new THREE.Vector2() }, asp: { value: 1 } });
  // 眩しさの安全弁（docs/78 §12）：ブルームの一番小さい段（明部だけを残して縮めた絵）の平均＝「画面のどれだけが、どれだけ強く光っているか」。読み戻さず、1×1 の描画先に時間でなじませて持つ。
  //  上がる側はゆっくり（uUp：約 0.25 秒）＝一瞬の光（弾き・一拍の 0.3 秒以内）は通す。居座る光だけを合成の側で抑える（ブルーム・光芒・フレアを先に、露出を少し）。下がる側は速い（uDn）。
  const mCap = sm(/* glsl */`uniform sampler2D t, prev; uniform float uUp, uDn;
    void main(){ float g = 0.0; for (int y = 0; y < 6; y++) for (int x = 0; x < 4; x++){ vec3 c = texture2D(t, (vec2(float(x), float(y)) + 0.5) / vec2(4.0, 6.0)).rgb; g += max(c.r, max(c.g, c.b)); }
      g /= 24.0; float p = texture2D(prev, vec2(0.5)).r; p = p == p ? clamp(p, 0.0, 64.0) : 0.0; gl_FragColor = vec4(vec3(mix(p, g, g > p ? uUp : uDn)), 1.0); }`, { t: { value: null }, prev: { value: null }, uUp: { value: 0.05 }, uDn: { value: 0.1 } });
  const mComp = sm(/* glsl */`
    uniform float uXf; uniform vec3 uXfM0, uXfS0, uXfM1, uXfS1;
    uniform sampler2D tScene, tBloom, tRay, tVis, uNoise; uniform float uEdgeW; uniform vec2 sun; uniform sampler2D tCap; uniform float uCapMax, uCapOn; uniform vec4 uShock, uShockN, uSlice, uSliceN; uniform float uDay, uDaySat, uDayCon, uDayExpo; uniform vec3 uStLift, uStShadow, uStHigh; uniform float hzY, uTime, asp, sunFront, expo, fBloom, fRay, fFlare, fGrade, fVig, uDbg, uKick, uWhite, uShade, uTint; uniform vec3 uTintCol; varying vec2 vUv;
    float poly(vec2 p, float n, float r, float soft){ float a = atan(p.x, p.y) + 0.2; float k = 6.2831853 / n; float d = cos(floor(0.5 + a / k) * k - a) * length(p); return smoothstep(r, r - soft, d); }
    vec3 ghost(vec2 uv, float k, float r, vec3 tint, float n){ vec2 c = vec2(0.5); vec2 p = sun + (c - sun) * k; vec2 q = (uv - p) * vec2(asp, 1.0);
      float g = poly(q, n, r, r * 0.38); float ring = poly(q, n, r, r * 0.9);   // 縁を柔らかく（0.22→0.38。『すずめの戸締まり』の撮影：ゴーストはノイズで縁をやわらげる）
      float nz = texture2D(uNoise, uv * vec2(asp, 1.0) * 2.3 + k).r; return tint * (g * 0.5 + (g - ring * 0.6) * 0.5) * (0.7 + 0.6 * nz); }
    vec3 san(vec3 c){ return (any(isnan(c)) || any(isinf(c))) ? vec3(0.0) : max(c, 0.0); }   // NaN・Inf・負の画素を黒の 1 点で止める（docs/89 R-1）
    vec3 tone(vec3 c){ c = max(c, 0.0); const float Wt = 5.0; return c * (1.0 + c / (Wt * Wt)) / (1.0 + c); }
#ifdef NIGHT
    uniform float uRainK;
    float hh(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
#endif

    void main(){
      // 衝撃波（docs/78 §20、旧作『風の伝説』の fxShock）：弾けた接点から画面の屈折の輪が開く。輪の上だけ外へ押し、色をわずかに割る（色収差）。量が 0 のコマは何もしない
      vec2 uvS = vUv; float ringS = 0.0;
      // 2026-12-04 続き（docs/78 §21）：綺麗な円にしない＝角度で半径を揺らし（3・5 の波）、輪の幅と押しの強さを角度で変え、1〜2 か所は押さない（欠け）。位相は毎回変える（uShockN）
      if (uShock.w > 0.001) { vec2 d = (vUv - uShock.xy) * vec2(asp, 1.0); float an = atan(d.y, d.x); float r = length(d) / (1.0 + 0.11 * (0.6 * sin(3.0 * an + uShockN.x) + 0.4 * sin(5.0 * an + uShockN.y)));
        float wd = 0.06 * (0.6 + 0.8 * (0.5 + 0.5 * sin(2.0 * an + uShockN.z))), gp = smoothstep(-0.35, 0.3, sin(an + uShockN.w) + 0.5 * sin(4.0 * an + uShockN.x) + 0.35);
        ringS = smoothstep(uShock.z - wd, uShock.z, r) * (1.0 - smoothstep(uShock.z, uShock.z + wd, r)) * gp;
        uvS -= (d / max(r, 1e-4)) / vec2(asp, 1.0) * ringS * uShock.w * 0.022; }
      // 画面を斬る（docs/132 §6、とどめ）：一閃の線（uSlice.xy＝線上の点、uSliceN.xy＝線の法線＝縦横比を直した空間）の両側を、線に沿って逆向きに uSlice.w だけずらす。2〜4 コマ。線から離れた所は色を少し落とす（uSliceN.z）
      float slD = 0.0; if (uSlice.w > 0.0) { vec2 d = (vUv - uSlice.xy) * vec2(asp, 1.0); slD = dot(d, uSliceN.xy); vec2 tg = vec2(-uSliceN.y, uSliceN.x) / vec2(asp, 1.0); uvS += tg * (slD > 0.0 ? 1.0 : -1.0) * uSlice.w * smoothstep(0.0, 0.004, abs(slD)); }
      vec4 sc = texture2D(tScene, uvS); sc.rgb = san(sc.rgb);
      if (uSlice.w > 0.0) { float out1 = smoothstep(0.03, 0.12, abs(slD)) * uSliceN.z; float lu = dot(sc.rgb, vec3(0.2126, 0.7152, 0.0722)); sc.rgb = mix(sc.rgb, vec3(lu), out1 * 0.6) * (1.0 - out1 * 0.45); sc.rgb += vec3(7.0, 6.6, 5.6) * uSliceN.w * (exp(-pow(slD / 0.0016, 2.0)) + 0.25 * exp(-abs(slD) / 0.006)); }   /* 第 3 回：1 コマ目だけ線の上に白い芯（引いた画でも斬れたと読める） */
      if (ringS > 0.01) { vec2 ca = (uvS - uShock.xy) * ringS * uShock.w * 0.012; sc.r = texture2D(tScene, uvS + ca).r; sc.b = texture2D(tScene, uvS - ca).b; }
      if (uDbg > 0.5) { gl_FragColor = vec4(sc.rgb, 1.0); return; }
      vec3 col = sc.rgb;
      if (sc.a < -0.002) {   // 水たまり：地平線を軸に折り返した画面を映す（遠くの街と空は正しく、近くの物はおおよそ）。さざ波で揺らす
        vec2 rp = vec2(vUv.x, 2.0 * hzY - vUv.y);
        vec2 wob = (texture2D(uNoise, vUv * vec2(3.0, ${PUD.ny}) + vec2(uTime * 0.01, 0.0)).rg - 0.5) * vec2(0.004, ${PUD.ay}) * mix(1.0, 0.33, uDay);   // 昼＝逃げ水の揺らぎは 1/3（docs/89 R-4：波打つ汚れた帯に見えた）
        rp += wob * (1.0 + (rp.y - hzY) * ${PUD.near});   // docs/121 A-11：縦の目を粗く（9→3：1 目 約 6→18 画素）、手前の増し（×3→×1）と揺れ幅（0.010→0.008）を抑える＝隣の行の読む位置の差が 1 目の幅を越えず、映りが段に裂けない。?pud=0 で前
        float ok = step(rp.y, 0.999) * step(0.001, rp.y);
        vec4 rs = texture2D(tScene, clamp(rp, 0.001, 0.999)); rs.rgb = san(rs.rgb);
        { float rl = dot(rs.rgb, vec3(0.2126, 0.7152, 0.0722)); rs.rgb *= 1.0 / (1.0 + max(rl - 0.9, 0.0) * 0.7); }   // 映る灯りの頭を丸める：灯る窓を映すと水たまりが面ごと真っ白に飛び、路面の穴に見えた（docs/98 L）
        ok *= step(-0.002, rs.a);
        float k = -sc.a * ok;
        col = mix(col, rs.rgb * vec3(0.80, 0.82, 0.90), k);
      }
      // 安全弁：居座る眩しさ（明部の広さ×強さ×露出）が上限を超えた分だけ、にじみ・光芒・フレアを割り、露出を少し引く（capA：1〜0.25、capE：1〜0.6）
      float capG = texture2D(tCap, vec2(0.5)).r * expo / 1.15; float capOver = max(capG / max(uCapMax, 1e-4), 1.0); float capA = mix(1.0, max(1.0 / capOver, 0.25), uCapOn), capE = mix(1.0, max(inversesqrt(capOver), 0.6), uCapOn);
      vec3 bl = san(texture2D(tBloom, uvS).rgb) * capA;
      col += bl * fBloom;
      col += texture2D(tRay, vUv).rgb * fRay * capA;

#ifdef NIGHT
      // 雨の画面の層（夜）：遠くの雨の幕＝細い縦の筋が、明るい所（灯りの周り）でだけ光る。手前の雨粒のぼけ＝大きな粒が灯りを拾って落ちる
      { vec2 q = vec2(vUv.x * asp, vUv.y); vec3 lit = bl * 1.4 + sc.rgb * 0.18 + vec3(0.004, 0.005, 0.010);
        float rs = 0.0;
        for (int L = 0; L < 2; L++){ float cols = L == 0 ? 150.0 : 64.0, segs = L == 0 ? 3.0 : 1.6, spd = L == 0 ? 2.2 : 1.5, wid = L == 0 ? 0.10 : 0.07;
          vec2 qq = vec2(q.x + q.y * 0.06, q.y); float x = qq.x * cols; float c = floor(x); float hc = hh(vec2(c, cols));
          float y = qq.y * segs + uTime * spd * (0.8 + 0.4 * hc) + hc * 13.0; float id = floor(y); float fy = fract(y);
          float on = step(0.45, hh(vec2(c, id + cols))); float cx = 0.25 + 0.5 * hh(vec2(id, c));
          float wx = 1.0 - smoothstep(0.0, wid, abs(fract(x) - cx)); float ly = smoothstep(0.0, 0.05, fy) * (1.0 - smoothstep(0.10, 0.34, fy));
          rs += on * wx * ly * (L == 0 ? 0.55 : 0.9); }
        col += lit * rs * 0.55 * uRainK;
        // 手前の雨粒のぼけ（ピントの外の大きな粒。縦に流れる）
        vec2 g = vec2(q.x * 3.2, q.y * 1.9 + uTime * 1.25); vec2 ci = floor(g), f = fract(g); float hb = hh(ci + 0.5);
        if (hb < 0.20) { vec2 ctr = vec2(0.25 + 0.5 * hh(ci + 3.1), 0.3 + 0.4 * hh(ci + 7.7)); float rad = 0.10 + 0.10 * hh(ci + 1.7);
          vec2 dq = (f - ctr) * vec2(1.0 / 3.2, 1.0 / 1.9); float d = length(dq / vec2(rad * 0.30, rad * 0.30 * 2.2));
          vec2 cuv = vec2((ci.x + ctr.x) / 3.2 / asp, (ci.y + ctr.y - uTime * 1.25) / 1.9);
          vec3 bc = texture2D(tBloom, clamp(cuv, 0.0, 1.0)).rgb * 3.5 + texture2D(tScene, clamp(cuv, 0.0, 1.0)).rgb * 0.25;
          float disc = 1.0 - smoothstep(0.55, 1.0, d), rim = smoothstep(0.6, 0.95, d) * disc;
          col += bc * (0.5 + 0.4 * rim) * disc * 0.22 * uRainK; }
      }
#endif

      float vis = texture2D(tVis, vec2(0.5)).r * sunFront;
      if (fFlare > 0.0 && vis > 0.002) {
        vec2 q = (vUv - sun) * vec2(asp, 1.0); float r = length(q); vec3 f = vec3(0.0);
        f += vec3(1.0, 0.62, 0.36) * (0.020 / (r * r * 34.0 + 0.012));                                  // 芯のにじみ
        float an = atan(q.y, q.x); f += vec3(1.0, 0.75, 0.5) * pow(abs(cos(an * 3.0 + 0.4)), 60.0) * exp(-r * 7.0) * 0.55;  // 6本の光条
        f += vec3(0.55, 0.65, 1.0) * exp(-abs(q.y) * 90.0) * exp(-abs(q.x) * 2.6) * 0.30;                 // 横の筋
        float ring = exp(-pow((r - 0.30) * 16.0, 2.0)); f += vec3(0.5, 0.2, 0.6) * ring * 0.05 + vec3(0.2, 0.5, 0.6) * exp(-pow((r - 0.33) * 22.0, 2.0)) * 0.04;
        vec3 fg = vec3(0.0);   // ゴースト（六角の光の玉）は半分に（docs/89 R-9：ステージ5の夜明けで画の下半分を覆った）
        fg += ghost(vUv, 0.42, 0.030, vec3(0.20, 0.55, 0.60), 5.0) * 0.26;
        fg += ghost(vUv, 0.66, 0.055, vec3(0.65, 0.30, 0.55), 5.0) * 0.14;
        fg += ghost(vUv, 0.95, 0.018, vec3(0.90, 0.60, 0.25), 5.0) * 0.30;
        fg += ghost(vUv, 1.28, 0.085, vec3(0.25, 0.40, 0.75), 5.0) * 0.11;
        fg += ghost(vUv, 1.62, 0.040, vec3(0.75, 0.35, 0.30), 5.0) * 0.16;
        fg += ghost(vUv, 2.05, 0.140, vec3(0.30, 0.55, 0.45), 5.0) * 0.07;
        f += fg * 0.5;
        col += f * vis * fFlare * 2.2 * capA;
      }
      // 縦切りの手応え（docs/68 §3.2）：露出の跳ね（弾き）／逆光の白飛び（一拍：空と明部が白く飛び、人物は影絵に寄る）／翳り（斬られた・とどめの静けさ）
      col *= (1.0 + uKick) * capE;
      col += uWhite * (bl * 0.8 + vec3(2.6, 2.2, 1.8) * smoothstep(0.0, 0.6, max(sc.a, 0.0)) * 6.0 + col * 0.35 * smoothstep(0.6, 3.0, max(col.r, max(col.g, col.b))) * 8.0);   // 空と明部だけが飛ぶ（暗い人物は影絵のまま）
      col *= 1.0 - uShade;
      col *= expo * mix(1.0, uDayExpo, uDay);
      vec2 vq = (vUv - 0.5) * vec2(asp, 1.0);
      col *= mix(1.0, 1.0 - 0.34 * smoothstep(0.35, 1.05, length(vq)), fVig);
      col = mix(col, uTintCol, uTint * smoothstep(0.45, 1.15, length(vq)));
      col = clamp(tone(min(col, vec3(200.0))), 0.0, 1.0);
      col = mix(col, vec3(1.0), uEdgeW * smoothstep(0.5, 1.2, length(vq)));   // 画面の縁の白（一拍・とどめの当たりのコマだけ。clash.js、docs/101 §9）   // 縦切り：トーンの出力が 1 を超えると次の対比の式で負へ折れていた（強い光で黒と青の斑）。0〜1 に収める
      if (fGrade > 0.0 && uDay > 0.5) {   // 昼（ステージ1、docs/78 §29）：彩度の高い青と白。陰は青緑寄りの青（紫・灰へ沈めない）、日向は暖かい白。中間の対比を強く（強い影）
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, 1.0 + uDaySat * (0.55 + 0.35 * smoothstep(0.12, 0.60, l)));
        col *= mix(vec3(0.78, 0.97, 1.20), vec3(1.07, 1.02, 0.93), smoothstep(0.06, 0.50, l));
        col += vec3(0.000, 0.006, 0.026) * (1.0 - smoothstep(0.0, 0.25, l));
        col = mix(col, col * col * (3.0 - 2.0 * col), uDayCon);
        col = max(col, 0.0);
        col *= 1.0 - 0.07 * smoothstep(0.72, 1.0, dot(col, vec3(0.2126, 0.7152, 0.0722)));   // 日向の白い壁が一面 0.95 を越えて飛ばないよう、明部の肩を少し落とす
      } else if (fGrade > 0.0) {   // 分割トーン：暗部は青紫へ、明部は暖色へ。黒を置かない（底上げ）
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        col = mix(vec3(l), col, 1.0 + 0.30 * smoothstep(0.22, 0.65, l));          // 彩度は明部（日向・発光）にだけ足す
        col += uStLift * (1.0 - smoothstep(0.0, 0.30, l));      // 最暗部（既定は藍。黒を置かない）
        col *= mix(uStShadow, uStHigh, smoothstep(0.10, 0.70, l));   // 陰と明部の色（既定：陰は青紫、明部は暖色。ステージ2＝朱と金、ステージ3＝青紫。docs/89 S-1）
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.34);                         // 中間の対比
      }
      col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
      if (uXf > 0.0) col = mix(col, clamp((col - uXfM0) / max(uXfS0, vec3(0.02)) * uXfS1 + uXfM1, 0.0, 1.0), uXf * (1.0 - smoothstep(0.72, 0.95, dot(col, vec3(0.2126, 0.7152, 0.0722)))));   // 明るい所（白線・日向の白）は寄せない   // 時刻の寄せ（P2、docs/128 §12）：表示の色の平均と広がりを、次のステージの始めの画へ寄せる。既定 0＝何もしない
      gl_FragColor = vec4(col, dot(col, vec3(0.299, 0.587, 0.114)));
    }`, { uXf: { value: 0 }, uXfM0: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uXfS0: { value: new THREE.Vector3(0.2, 0.2, 0.2) }, uXfM1: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uXfS1: { value: new THREE.Vector3(0.2, 0.2, 0.2) }, tScene: { value: null }, uEdgeW: { value: 0 }, tBloom: { value: null }, tRay: { value: null }, tVis: { value: null }, uNoise: U.uNoise, uTime: U.uTime, hzY: { value: 0.5 }, sun: { value: new THREE.Vector2() }, asp: { value: 1 }, sunFront: { value: 1 }, expo: { value: 1.15 }, fBloom: { value: 1 }, fRay: { value: 1 }, fFlare: { value: 1 }, fGrade: { value: 1 }, fVig: { value: 1 }, uDbg: U.uDbg, uRainK: U.uRain, tCap: { value: null }, uCapMax: { value: 0.05 }, uCapOn: { value: 0 }, uKick: { value: 0 }, uWhite: { value: 0 }, uShade: { value: 0 }, uSlice: { value: new THREE.Vector4() }, uSliceN: { value: new THREE.Vector4() }, uShockN: { value: new THREE.Vector4() }, uShock: { value: new THREE.Vector4() }, uDay: { value: NOON ? 1 : 0 }, uStLift: { value: new THREE.Vector3(...ST_GRADE.lift) }, uStShadow: { value: new THREE.Vector3(...ST_GRADE.sh) }, uStHigh: { value: new THREE.Vector3(...ST_GRADE.hi) }, uDaySat: { value: 0.55 }, uDayCon: { value: 0.55 }, uDayExpo: { value: 1.10 }, uTint: { value: 0 }, uTintCol: { value: new THREE.Color(0.05, 0.06, 0.2) } });
  const mFxaa = sm(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float on, grain, time; varying vec2 vUv;
    float h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){
      vec4 M = texture2D(t, vUv); vec3 col = M.rgb;
      if (on > 0.5) {
        float lNW = texture2D(t, vUv + vec2(-1, -1) * px).a, lNE = texture2D(t, vUv + vec2(1, -1) * px).a, lSW = texture2D(t, vUv + vec2(-1, 1) * px).a, lSE = texture2D(t, vUv + vec2(1, 1) * px).a, lM = M.a;
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));
        float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0); float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
        dir = clamp(dir * rcp, -8.0, 8.0) * px;
        vec3 A = 0.5 * (texture2D(t, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(t, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
        vec3 B = A * 0.5 + 0.25 * (texture2D(t, vUv + dir * -0.5).rgb + texture2D(t, vUv + dir * 0.5).rgb);
        float lB = dot(B, vec3(0.299, 0.587, 0.114)); col = (lB < lMin || lB > lMax) ? A : B;
      }
      col += (h(gl_FragCoord.xy + time * 61.0) - 0.5) * grain;     // ごく弱い粒（帯状の階調割れを防ぐ）
      gl_FragColor = vec4(col, 1.0);
    }`, { t: { value: null }, px: { value: new THREE.Vector2() }, on: { value: 1 }, grain: { value: 0.012 }, time: U.uTime });
  P.xf = mComp.uniforms;   // 時刻の寄せ（main.js の R.rideOut が使う）
  P.cap = { max: 0.13, maxNight: 0.13, k: 1, up: 0.25, dn: 0.12 };   // 上限（max）は計測で決める（docs/78 §12）。k＝設定「光：弱く／切る」でさらに下げる（main.js）
  P.capRead = () => { const b = new Uint16Array(4); renderer.readRenderTargetPixels(capRT[capI], 0, 0, 1, 1, b); return THREE.DataUtils.fromHalfFloat(b[0]); };   // 計器（検証用。遊びの中では読み戻さない）
  P.grade = installGrade(P, mComp, mFxaa, opt);   // docs/96：シェーダーへ差し込む（?grade=0 で旧）
  P.comp = mComp.uniforms; P.fx = mFxaa.uniforms; P.nightExpo = 0.66; P.mats = [mComp];   // mats：区画の切り替えで NIGHT を入れ替える材質（夜は光芒とフレアを使わない＝太陽が無い）

  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
  // 衝撃波の口（fx.js の F.onShock から。main.js がつなぐ）：pos＝世界座標、amp＝強さ（弾き 0.75／一拍 1.2。設定「光」で fx.gain が掛かる）。実時間 0.38＋0.16×amp 秒で開き切って消える
  const SH = { pos: new THREE.Vector3(), t: 9, dur: 0.5, amp: 0 };
  P.shock = (pos, amp) => { if (off.shock || !(amp > 0)) return; SH.pos.copy(pos); SH.t = 0; SH.amp = Math.min(1.4, amp); SH.dur = 0.12 + SH.amp * 0.05;   /* 2026-12-07 統括：0.38〜0.6 秒・半径 0.36〜0.41 は画面の 6 割を硝子の泡が這い、衝撃ではなく描画の崩れに見えた（docs/98 O）。速く・小さく・二乗で消える */ mComp.uniforms.uShockN.value.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28); };
  // 画面を斬る口（fx2.js のとどめ）：a・b＝世界の 2 点（一閃の線）、px＝ずらす量（画の高さに対する割合）、n＝コマ数、dim＝外の色の落とし。コマごとに線を投影し直す
  const SL = { a: new THREE.Vector3(), b: new THREE.Vector3(), amt: 0, n: 0, f: 0, dim: 0 };
  P.slice = (a, b, amt, n, dim) => { if (off.slice) return; SL.a.copy(a); SL.b.copy(b); SL.amt = amt; SL.n = n; SL.f = 0; SL.dim = dim; SL.core = 1; P.stat = P.stat || {}; P.stat.slice = (P.stat.slice || 0) + 1; };
  P.skip = () => { if (SL.f < SL.n) SL.f++; };   // 描かずに進めたコマ（main.js の tick(dt, false)。撮る道具・heroBake）も切れ目の 1 コマに数える。数えないと、残った切れ目が後の最初の 1 コマに今のカメラで出た（統括 2026-12-11）。遊びのループは毎コマ描くので遊びの画は変わらない
  P.shockClear = () => { SH.t = 9; mComp.uniforms.uShock.value.w = 0; };
  P.shockNow = () => (SH.t < SH.dur ? +(SH.amp * (1 - SH.t / SH.dur)).toFixed(3) : 0);
  P.render = (scene, camera) => {
    renderer.setRenderTarget(sceneRT); renderer.clear(); renderer.render(scene, camera);
    { const U2 = mComp.uniforms.uShock.value; if (SH.t < SH.dur) { SH.t += Math.min(0.1, Math.max(0.001, P.dt)); const st = Math.min(1, SH.t / SH.dur); v.copy(SH.pos).project(camera);
        const R = (1 - Math.pow(1 - st, 3)) * (0.10 + 0.06 * SH.amp); U2.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, R, v.z < 1 && st < 1 ? SH.amp * (1 - st) * (1 - st) : 0); } else U2.w = 0; }   // 半径は画面の高さに対して（縦画面で横にはみ出し過ぎない 0.33〜0.41）
    { const U3 = mComp.uniforms.uSlice.value, N3 = mComp.uniforms.uSliceN.value; if (SL.f < SL.n) { const k = SL.n <= 1 ? 1 : 1 - SL.f / SL.n * 0.75; SL.f++; v.copy(SL.a).project(camera); v2.copy(SL.b).project(camera);
        const ax = (v2.x - v.x) * 0.5 * mComp.uniforms.asp.value, ay = (v2.y - v.y) * 0.5, l = Math.hypot(ax, ay) || 1; U3.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0, SL.amt * k); N3.set(-ay / l, ax / l, SL.dim * k, SL.f === 1 && SL.core ? 1 : 0); } else U3.w = 0; }
    // 太陽の画面位置
    v.copy(camera.position).addScaledVector(U.uSunDir.value, 1000).project(camera);
    const front = v.z < 1 ? 1 : 0; const sx = v.x * 0.5 + 0.5, sy = v.y * 0.5 + 0.5, asp = W / H;
    const dbg = U.uDbg.value > 0.5;
    if (P.on.bloom && !dbg) {
      let src = sceneRT.texture, sw = W, sh = H;
      for (let i = 0; i < NM; i++) { mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1 / sw, 1 / sh); mDown.uniforms.first.value = i === 0 ? 1 : 0; pass(mDown, mips[i][0]); src = mips[i][0].texture; sw = mips[i][0].width; sh = mips[i][0].height; }
      const wts = [1.0, 1.0, 1.1, 1.2, 1.3];
      let acc = mips[NM - 1][0];
      for (let i = NM - 2; i >= 0; i--) { mUp.uniforms.t.value = acc.texture; mUp.uniforms.add.value = mips[i][0].texture; mUp.uniforms.px.value.set(1 / acc.width, 1 / acc.height); mUp.uniforms.w.value = wts[i]; pass(mUp, mips[i][1]); acc = mips[i][1]; }
      mComp.uniforms.tBloom.value = acc.texture; mComp.uniforms.fBloom.value = (THEME.night ? 0.30 : 0.24) * (P.glare ? P.glare.bloom : 1);
      { const dtc = Math.min(0.1, Math.max(0.001, P.dt)); mCap.uniforms.t.value = mips[NM - 1][0].texture; mCap.uniforms.prev.value = capRT[capI].texture; mCap.uniforms.uUp.value = 1 - Math.exp(-dtc / P.cap.up); mCap.uniforms.uDn.value = 1 - Math.exp(-dtc / P.cap.dn); pass(mCap, capRT[1 - capI]); capI = 1 - capI; mComp.uniforms.tCap.value = capRT[capI].texture; mComp.uniforms.uCapOn.value = P.on.cap ? 1 : 0; mComp.uniforms.uCapMax.value = (THEME.night ? P.cap.maxNight : P.cap.max) * P.cap.k; }
    } else { mComp.uniforms.fBloom.value = 0; mComp.uniforms.uCapOn.value = 0; mComp.uniforms.tCap.value = capRT[capI].texture; }
    const rayOn = P.on.rays && !THEME.night && front && !dbg && sx > -0.5 && sx < 1.5 && sy > -0.5 && sy < 1.5;
    if (rayOn) {
      mRay.uniforms.sun.value.set(sx, sy); mRay.uniforms.asp.value = asp;
      mRay.uniforms.t.value = sceneRT.texture; mRay.uniforms.first.value = 1; mRay.uniforms.len.value = 0.42; pass(mRay, rayA);
      mRay.uniforms.t.value = rayA.texture; mRay.uniforms.first.value = 0; mRay.uniforms.len.value = 0.20; pass(mRay, rayB);
      mRay.uniforms.t.value = rayB.texture; mRay.uniforms.len.value = 0.08; pass(mRay, rayA);
      mComp.uniforms.tRay.value = rayA.texture; mComp.uniforms.fRay.value = 0.55 * (P.shotGrade ? P.shotGrade.ray : 1);
    } else mComp.uniforms.fRay.value = 0;
    if (P.on.flare && !THEME.night && front && !dbg) { mVis.uniforms.t.value = sceneRT.texture; mVis.uniforms.sun.value.set(sx, sy); mVis.uniforms.asp.value = asp; pass(mVis, visRT); mComp.uniforms.tVis.value = visRT.texture; mComp.uniforms.fFlare.value = P.shotGrade ? P.shotGrade.flare : 1; }
    else mComp.uniforms.fFlare.value = 0;
    { const f = camera.getWorldDirection(v2); f.y = 0; f.normalize(); v3.copy(camera.position).addScaledVector(f, 2000).project(camera); mComp.uniforms.hzY.value = v3.y * 0.5 + 0.5; }
    mComp.uniforms.tScene.value = sceneRT.texture; mComp.uniforms.sun.value.set(sx, sy); mComp.uniforms.asp.value = asp; mComp.uniforms.sunFront.value = front;
    mComp.uniforms.expo.value = (P.shotGrade ? P.shotGrade.expo : 1.15) * (THEME.night ? P.nightExpo : 1); mComp.uniforms.fGrade.value = P.on.grade ? 1 : 0; mComp.uniforms.fVig.value = P.on.vig ? 1 : 0;
    P.grade.tick(P.dt);
    pass(mComp, ldrRT);
    if (P.late && !off.late) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(ldrRT); P.late(renderer, camera, sceneRT.texture); renderer.autoClear = ac; }   // にじみを合成した後の画へ重ねる口（docs/121 B-12：予兆の閃きの暗い縁。にじみに埋められない）。奥行きは持たない。?off=late で切る
    mFxaa.uniforms.t.value = ldrRT.texture; mFxaa.uniforms.px.value.set(1 / W, 1 / H); mFxaa.uniforms.on.value = P.on.fxaa && !dbg ? 1 : 0; mFxaa.uniforms.grain.value = dbg || !P.on.vig ? 0 : 0.012;
    pass(mFxaa, null);
  };
  return P;
}
