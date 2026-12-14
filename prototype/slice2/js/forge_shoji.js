// forge_shoji.js（GA、docs/146 §14）：障子越しの相槌の仕上げ（オーナー 2026-12-14「影の演出が安すぎる」）。?shoji=0 で前の障子（forge_lux.js の smith）。
//   構え：障子（引き違いの 2 枚）を画面いっぱいに近く。左右に柱、上に鴨居、下に敷居と板の間（紙の灯りと影が床に映る）。
//   影：人形は 2D の輪郭（烏帽子・袖・袴・股引・大槌の頭）を押し出した形で作り、影で一目で読めるようにする。
//       紙に近い刀匠・金床は赤、炉に近い向こう槌は青に描き、紙の描き方で赤は狭く（くっきり）、青は広く（にじむ）ぼかす。影の板は 420×768。
//   打つ：溜め → 速い振り下ろし → 当たりで止める（約 0.06 秒）→ 小さい跳ね。当たりの瞬間に紙全体が火で白く明滅し、火花は尾を引いて紙越しに流れる。重い一打は明滅と揺れが大きい。
//   紙：和紙の繊維・厚みのむら（雲）・紙の継ぎ目。組子は細く、影は組子の後ろ（紙の上）に落ちる。
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hr = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const D2R = Math.PI / 180, ON = (() => { try { return new URLSearchParams(location.search).get('shoji') !== '0'; } catch (e) { return true; } })();
  const PX0 = 0.065, PX1 = 0.935, PY0 = 0.07, PY1 = 0.8;   // 紙（障子の内）の画面の範囲（左上が 0）

  // 振りの量 k（0＝当たり、1＝振りかぶり）。溜め → 速い振り下ろし → 当たりで止める → 小さい跳ね → 構え
  function swing(t, st, who) {
    const mine = st.filter((s) => s.who === who); let k = 0.25, prev = null;
    for (const s of mine) {
      const w = s.heavy ? 0.46 : who === 's' ? 0.24 : 0.15, D = s.heavy ? 0.085 : 0.065, H = 0.06, top = s.heavy ? 1.12 : 1;
      if (t >= s.t - w && t < s.t - D) { const x = (t - (s.t - w)) / (w - D), e = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, base = prev ? 0.22 : 0.25; return Math.max(0, base + (top - base) * e - 0.07 * Math.sin(Math.PI * Math.min(1, x * 3)) * (1 - x)); }   /* 溜め（少し沈んでから上げる） */
      if (t >= s.t - D && t < s.t) { const x = (t - (s.t - D)) / D; return top * (1 - Math.pow(x, 2.6)); }   /* 振り下ろし（最後が一番速い） */
      if (t >= s.t && t < s.t + H) return 0;   /* 当たりで止める */
      if (t >= s.t + H && t < s.t + H + 0.13) { const x = (t - s.t - H) / 0.13; return 0.17 * Math.sin(Math.PI * x); }   /* 小さい跳ね */
      if (t >= s.t + H + 0.13) { k = 0.22 * sm(0, 0.16, t - s.t - H - 0.13); prev = s; } }
    return k; }
  const hitAge = (t, st, who) => { let a = 9; for (const s of st) if (s.who === who && t >= s.t) a = t - s.t; return a; };

  // 輪郭（2D）を押し出した形。pts は [x, y] の列（反時計回り）、滑らかに結ぶ
  function shp(THREE, pts, depth) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); s.splineThru(pts.slice(1).concat([pts[0]]).map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: depth || 0.12, bevelEnabled: false, curveSegments: 6, steps: 1 }); g.translate(0, 0, -(depth || 0.12) / 2); return g; }
  const circ = (cx, cy, r, n, a0) => [...Array(n)].map((_, i) => { const a = (a0 || 0) + i / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

  function smithB(THREE) {
    const fig = new THREE.Scene(), parts = [];
    const mat = (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), depthTest: false, depthWrite: false, transparent: true, opacity: 0 });   /* 透明度 0＝A（火花の熱）を汚さない */ m.blending = THREE.CustomBlending; m.blendEquation = THREE.MaxEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; m.blendEquationAlpha = THREE.MaxEquation; return m; };
    const NEAR = mat(1, 0, 0), FAR = mat(0, 0, 1);   // 赤＝紙に近い（くっきり）、青＝炉に近い（にじむ）
    const node = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z || 0); parent.add(g); return g; };
    const mesh = (parent, geo, m, x, y) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, 0); parent.add(o); parts.push(o); return o; };
    const ZM = -0.72, ZA = -0.84, ZS = -0.98, AX = -0.06, MX = -0.5, SX = 0.78;
    // ── 金床：根の張った切り株の台、厚い鉄の塊（上に縁）、焼けた刀（箸で押さえる）
    const anv = node(fig, AX, 0, ZA);
    mesh(anv, shp(THREE, [[-0.2, 0], [0.2, 0], [0.16, 0.05], [0.14, 0.2], [0.17, 0.22], [-0.17, 0.22], [-0.14, 0.2], [-0.16, 0.05]]), NEAR);
    mesh(anv, shp(THREE, [[-0.15, 0.215], [0.15, 0.215], [0.16, 0.33], [0.18, 0.36], [-0.18, 0.36], [-0.16, 0.33]]), NEAR);
    mesh(anv, shp(THREE, [[-0.36, 0.36], [0.16, 0.36], [0.2, 0.372], [0.16, 0.382], [-0.36, 0.378]], 0.04), NEAR);
    // ── 刀匠（座って小槌と箸）：袴の山、胴、頭（鼻と顎のある横顔）、烏帽子（高く、先が後ろへ折れる）、右腕（袖・小槌）、左腕（箸）
    const M = node(fig, MX, 0, ZM);
    mesh(M, shp(THREE, [[-0.3, 0], [0.34, 0], [0.4, 0.05], [0.4, 0.16], [0.32, 0.25], [0.12, 0.3], [-0.06, 0.36], [-0.22, 0.33], [-0.32, 0.22], [-0.34, 0.08]]), NEAR);   /* 正座の袴 */
    const mT = node(M, -0.04, 0.32);
    mesh(mT, shp(THREE, [[-0.16, -0.02], [0.13, -0.02], [0.16, 0.12], [0.15, 0.3], [0.11, 0.42], [0.03, 0.48], [-0.1, 0.47], [-0.17, 0.36], [-0.19, 0.16]]), NEAR);   /* 胴（白装束） */
    const mH = node(mT, 0.03, 0.47);
    const FACE = [[-0.05, 0.0], [0.035, 0.0], [0.05, 0.035], [0.085, 0.05], [0.09, 0.075], [0.08, 0.088], [0.118, 0.112], [0.088, 0.128], [0.092, 0.165], [0.06, 0.2], [-0.02, 0.215], [-0.085, 0.17], [-0.1, 0.11], [-0.08, 0.05]];   /* 横顔：顎・口・鼻（はっきり前へ出す）・額 */
    mesh(mH, shp(THREE, FACE), NEAR);
    mesh(mH, shp(THREE, [[-0.085, 0.16], [0.07, 0.19], [0.095, 0.31], [0.118, 0.43], [0.102, 0.462], [0.05, 0.472], [-0.02, 0.452], [-0.062, 0.33]]), NEAR);   /* 烏帽子：頭の上に高く立つ黒い筒、少し前へ傾く */
    const mSh = node(mT, 0.03, 0.4), mUa = node(mSh, 0, 0), mFa = node(mUa, 0, -0.25), mHn = node(mFa, 0, -0.23);
    mesh(mSh, shp(THREE, [[-0.02, 0.03], [0.05, -0.02], [0.02, -0.2], [-0.1, -0.3], [-0.2, -0.26], [-0.16, -0.08]], 0.05), NEAR);   /* 袖（垂れる） */
    mesh(mUa, shp(THREE, [[-0.045, 0.02], [0.05, 0.02], [0.04, -0.26], [-0.04, -0.26]]), NEAR); mesh(mFa, shp(THREE, [[-0.04, 0.02], [0.04, 0.02], [0.03, -0.24], [-0.035, -0.24]]), NEAR);
    mesh(mHn, shp(THREE, [[-0.04, 0.02], [0.04, 0.02], [0.035, -0.05], [-0.035, -0.05]]), NEAR);
    const mTool = node(mHn, 0, -0.02); mesh(mTool, shp(THREE, [[-0.011, 0], [0.011, 0], [0.011, -0.3], [-0.011, -0.3]], 0.04), NEAR); const mHead = mesh(mTool, shp(THREE, [[-0.035, -0.27], [0.035, -0.27], [0.04, -0.33], [-0.04, -0.33]].map(([x, y]) => [y + 0.3 > 0 ? x : x, y]), 0.06), NEAR);
    mHead.geometry.dispose(); mHead.geometry = shp(THREE, [[-0.07, -0.29], [0.07, -0.29], [0.075, -0.33], [0.07, -0.355], [-0.07, -0.355], [-0.075, -0.33]], 0.06);   /* 小槌の頭（柄に直角） */
    const mL = node(mT, 0.06, 0.36), mL2 = node(mL, 0, 0);
    mesh(mL2, shp(THREE, [[-0.04, 0.02], [0.05, 0.0], [0.32, -0.12], [0.36, -0.08], [0.33, -0.05], [0.04, 0.06]], 0.08), NEAR);   /* 左腕（前へ伸ばす） */
    // 箸：手から金床の刀へ（2 本の細い棒と、先の挟み）
    const tongs = mesh(fig, shp(THREE, [[0, -0.008], [1, -0.004], [1, 0.006], [0, 0.008]], 0.03), NEAR);
    // ── 向こう槌（立って大槌）：腰を落とし、背は伸びる。股引の脚（前は膝を曲げて前へ、後ろは斜めに張る）、帯、胴、鉢巻の頭と尾。両腕は肩から手まで 2 本の骨（肘が曲がる）、大槌は手から
    const S = node(fig, SX, 0, ZS), mir = (pts) => pts.map(([x, y]) => [-x, y]);
    mesh(S, shp(THREE, [[0.02, 0.8], [0.15, 0.8], [0.27, 0.45], [0.35, 0.08], [0.41, 0.0], [0.22, 0.0], [0.25, 0.08], [0.17, 0.43], [0.04, 0.7]]), FAR);   /* 後ろの脚 */
    mesh(S, shp(THREE, [[-0.1, 0.8], [0.05, 0.78], [-0.16, 0.5], [-0.15, 0.08], [-0.1, 0.0], [-0.36, 0.0], [-0.28, 0.07], [-0.31, 0.46]]), FAR);   /* 前の脚（膝を前へ） */
    const sT = node(S, 0.0, 0.8);
    mesh(sT, shp(THREE, [[-0.16, -0.04], [0.16, -0.04], [0.17, 0.1], [0.15, 0.32], [0.12, 0.5], [0.04, 0.57], [-0.08, 0.57], [-0.15, 0.48], [-0.17, 0.28], [-0.18, 0.1]]), FAR);   /* 胴（背は伸びる） */
    mesh(sT, shp(THREE, [[-0.19, -0.08], [0.19, -0.08], [0.2, 0.04], [-0.2, 0.04]], 0.14), FAR);   /* 帯 */
    const sH = node(sT, -0.02, 0.57); mesh(sH, shp(THREE, circ(0.0, 0.11, 0.1, 12, 0)), FAR); mesh(sH, shp(THREE, [[-0.085, 0.09], [-0.125, 0.115], [-0.13, 0.14], [-0.095, 0.15]], 0.05), FAR);   /* 頭と鼻 */
    mesh(sH, shp(THREE, [[-0.09, 0.15], [0.09, 0.14], [0.095, 0.175], [-0.09, 0.185]], 0.13), FAR);   /* 鉢巻 */
    const sTail = node(sH, 0.09, 0.16); mesh(sTail, shp(THREE, [[0, 0.015], [0.2, 0.0], [0.22, -0.03], [0.0, -0.015]], 0.02), FAR); const sTail2 = node(sH, 0.09, 0.15); mesh(sTail2, shp(THREE, [[0, 0.012], [0.16, -0.04], [0.16, -0.065], [0.0, -0.012]], 0.02), FAR);   /* 鉢巻の尾 */
    const sUa = mesh(S, shp(THREE, [[-0.06, 0.03], [0.06, 0.03], [0.05, -0.28], [-0.05, -0.28]]), FAR), sFa = mesh(S, shp(THREE, [[-0.05, 0.02], [0.05, 0.02], [0.045, -0.27], [-0.045, -0.27]]), FAR), sFist = mesh(S, shp(THREE, circ(0, 0, 0.05, 8, 0)), FAR);
    const LH = 0.63, sHandle = mesh(S, shp(THREE, [[-0.022, -0.06], [0.022, -0.06], [0.02, LH], [-0.02, LH]], 0.05), FAR);
    const sHead = mesh(S, shp(THREE, [[-0.13, -0.07], [0.13, -0.07], [0.145, -0.04], [0.145, 0.04], [0.13, 0.075], [-0.13, 0.075], [-0.145, 0.04], [-0.145, -0.04]], 0.1), FAR);   /* 大槌の頭（樽形、柄に直角） */
    // 火花：尾を引く筋（緑）と、当たりの光（緑の大きい粒）
    const NS = 260, lp = new Float32Array(NS * 6), lc = new Float32Array(NS * 4), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aGA', new THREE.BufferAttribute(lc, 2));
    const addB = (m) => { m.blending = THREE.CustomBlending; m.blendEquation = m.blendEquationAlpha = THREE.AddEquation; m.blendSrc = m.blendDst = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; return m; };   /* 緑＝火花の明るさ、A＝明るさ × 熱（白→黄→赤） */
    const lines = new THREE.LineSegments(lg, addB(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'attribute vec2 aGA; varying vec2 vC; void main(){ vC = aGA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vC; void main(){ gl_FragColor = vec4(0.0, vC.x, 0.0, vC.y); }' }))); lines.frustumCulled = false; fig.add(lines);
    const NP = 8, pp = new Float32Array(NP * 3), pb = new Float32Array(NP), ps2 = new Float32Array(NP), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aB', new THREE.BufferAttribute(pb, 1)); pg.setAttribute('aS', new THREE.BufferAttribute(ps2, 1));
    const flash = new THREE.Points(pg, addB(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'attribute float aB, aS; varying float vB; void main(){ vB = aB; gl_PointSize = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vB; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = max(0.0, 1.0 - d * d) * vB; gl_FragColor = vec4(0.0, a, 0.0, a); }' }))); flash.frustumCulled = false; fig.add(flash);
    let detRender = null, detDone = false; const pC0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const RW = 420, RH = 768, rt = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: false }), cam = new THREE.PerspectiveCamera();
    // ── 紙と部屋（画面いっぱいの板）
    const FS = `uniform sampler2D uSh, uDet; uniform vec2 uRes, uShake, uLp, uAp, uTx; uniform float uT, uFlare, uFl, uA, uHot, uZoom; varying vec2 vU;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 3.7) * 0.28 + vn(p * 4.1 + 1.3) * 0.14 + vn(p * 8.3 + 7.9) * 0.08; }
      vec4 tapS(vec2 u, float r1, float r2){ vec4 o = vec4(0.0); const int N = 8; for (int i = 0; i < N; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + 0.5) / float(N)); vec2 d = vec2(cos(a), sin(a)) * q * uTx;
          o.r += texture2D(uSh, u + d * r1).r; o.b += texture2D(uSh, u + d * r2).b; vec4 c2 = texture2D(uSh, u + d * r1 * 2.2); o.g += c2.g; o.a += c2.a; } return o / float(N); }
      float tapF(vec2 u, float r){ float o = 0.0; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.6; vec2 d = vec2(cos(a), sin(a)) * 0.7 * uTx * r; vec4 c = texture2D(uSh, u + d); o += max(c.r, c.b * 0.92); } return o * 0.25; }   /* 床の映り：4 点だけ（軽く） */
      vec3 fire(){ return mix(vec3(1.0, 0.45, 0.14), vec3(1.0, 0.93, 0.8), clamp(uFlare * 0.45, 0.0, 1.0)); }
      // 紙の上の灯り（影・火花を含む）。pu：紙の上の位置（0〜1、左上が 0）、bl：ぼかしの倍
      vec3 lightAt(vec2 pu, vec2 ps, float bl, out float oc){ vec2 d = (pu - uLp) * ps, da = (pu - uAp) * ps; float r2 = dot(d, d);
        float I = (0.04 + 1.0 * exp(-r2 / 0.07) + 0.3 * exp(-r2 / 0.5)) * uFl + exp(-dot(da, da) / 0.0035) * (0.45 + uHot);
        I *= 1.0 + uFlare * (1.3 + 0.9 * exp(-r2 / 0.3));   /* 当たり：紙全体が火で明るむ（近い所ほど強い） */
        vec2 ru = vec2(1.0 - pu.x, 1.0 - pu.y); vec4 s = tapS(ru, 1.7 * bl, 3.6 * bl); oc = max(s.r, s.b * 0.92); float heat = clamp(s.a / max(s.g, 1e-3), 0.0, 1.0); vec3 sc = mix(vec3(1.0, 0.22, 0.05), mix(vec3(1.0, 0.7, 0.18), vec3(1.0, 0.97, 0.88), smoothstep(0.55, 0.95, heat)), smoothstep(0.1, 0.55, heat));   /* 火花の色：熱い白 → 黄 → 冷えた赤 */
        float smk = vn(vec2(pu.x * 3.0 + uT * 0.05, pu.y * 2.2 + uT * 0.35)) * smoothstep(0.75, 0.1, pu.y) * 0.22;   /* 炉の煙（上へ流れる薄い影） */
        return fire() * I * (1.0 - min(0.985, 0.9 + 0.05 * uFlare) * oc) * (1.0 - smk) + sc * s.g * 7.0; }
      void main(){
        vec2 st = (vec2(vU.x, 1.0 - vU.y) - 0.5) / uZoom + 0.5 + uShake; float asp = uRes.x / uRes.y;
        vec2 P0 = vec2(${PX0}, ${PY0}), P1 = vec2(${PX1}, ${PY1}), pu = (st - P0) / (P1 - P0), ps = (P1 - P0) * vec2(asp, 1.0); vec3 col;
        float inX = step(P0.x, st.x) * step(st.x, P1.x), inY = step(P0.y, st.y) * step(st.y, P1.y);
        if (inX * inY > 0.5) {
          float oc; vec3 L = lightAt(pu, ps, 1.0, oc);
          float trans = texture2D(uDet, pu).r * 1.25;   /* 和紙の透け（繊維・雲・粒・継ぎ目）：始めに 1 度だけ描いた板から読む */
          col = L * trans + vec3(0.02, 0.014, 0.01) * (1.0 - oc);
          // 組子：細い桟（画面の幅の 0.22%）、真ん中の腰の桟は太め、戸の框（外の枠と引き違いの合わせ）は太い。桟の縁は紙越しの光がわずかに回って明るい。影は桟の後ろ
          vec2 cu = vec2(fract(pu.x * 2.0), pu.y), g = abs(fract(cu * vec2(3.0, 8.0) + 0.5) - 0.5) / vec2(3.0, 8.0);
          float sx = (P1.x - P0.x) * 0.5, sy = (P1.y - P0.y) / asp, wk = 0.0022, wr = 0.0055, wf = 0.016;   /* 太さ（画面の幅に対して） */
          float dK = min(g.x * sx, g.y * sy), dR = abs(pu.y - 0.69) * sy, dF = min(min(cu.x, 1.0 - cu.x) * sx, min(pu.y, 1.0 - pu.y) * sy);
          float bar = 0.0, edge = 0.0; vec3 woodC = vec3(0.05, 0.032, 0.02) * (0.75 + 0.5 * vn(vec2(pu.x * 40.0, pu.y * 900.0)));
          if (dF < wf) { bar = 1.0; edge = smoothstep(wf * 0.55, wf, dF); woodC *= 1.15; } else if (dR < wr) { bar = 1.0; edge = smoothstep(wr * 0.4, wr, dR); } else if (dK < wk) { bar = 1.0; edge = smoothstep(wk * 0.3, wk, dK); }
          float aa = (dF < wf ? 1.0 : 1.0 - smoothstep(0.0, 0.0012, min(dK - wk, dR - wr))); bar = clamp(max(bar, aa), 0.0, 1.0);
          col = mix(col, woodC + L * (0.05 + 0.32 * pow(edge, 2.0)), bar);   /* 桟の縁：紙の灯りがわずかに回る */
        } else {
          // 部屋：鴨居・柱・敷居・板の間（紙の灯りが床に映る）
          float glowX = exp(-pow((st.x - 0.5) / 0.55, 2.0));
          if (st.y < P0.y) { float yy = st.y / P0.y; col = mix(vec3(0.012, 0.01, 0.009), vec3(0.06, 0.038, 0.024) * (0.8 + 0.4 * vn(vec2(st.x * 80.0, st.y * 400.0))), smoothstep(0.45, 0.6, yy)) + fire() * uFl * 0.06 * smoothstep(0.6, 1.0, yy) * glowX; }   /* 鴨居（下から紙の灯りを受ける） */
          else if (st.y <= P1.y) { float side = st.x < P0.x ? (P0.x - st.x) / P0.x : (st.x - P1.x) / (1.0 - P1.x), rim = exp(-side * 9.0);
            col = vec3(0.055, 0.035, 0.022) * (0.7 + 0.5 * vn(vec2(st.x * 260.0, st.y * 18.0))) * (0.55 + 0.45 * (1.0 - side)) + fire() * uFl * rim * 0.12 * (1.0 + uFlare); }   /* 柱（縦の木目、紙の側が明るい） */
          else { float yy = (st.y - P1.y) / (1.0 - P1.y);
            if (yy < 0.08) col = vec3(0.07, 0.045, 0.028) * (0.8 + 0.4 * vn(vec2(st.x * 300.0, yy * 30.0))) + fire() * uFl * 0.1 * glowX;   /* 敷居 */
            else { float z = (yy - 0.08) / 0.92, board = abs(fract(1.0 / (0.12 + z * 0.9) * 2.2) - 0.5);
              float px2 = (st.x - P0.x) / (P1.x - P0.x), dmx = (px2 - uLp.x) * ps.x, band = (0.25 + exp(-dmx * dmx / 0.09)) * uFl * (1.0 + uFlare * 1.6) * exp(-z * 3.2);   /* 紙の灯りの照り返し：敷居の近くが明るい柔らかい帯（火は障子の向こうなので、人の影は床に落ちない） */
              vec2 cg = abs(fract(vec2(fract(px2 * 2.0) * 3.0 + 0.5, 0.5)) - 0.5); float lat = 1.0 - 0.18 * (1.0 - smoothstep(0.03, 0.12 + z * 0.2, cg.x)) * step(0.0, px2) * step(px2, 1.0);   /* 組子の淡い格子（縦の桟だけ、遠いほどにじむ） */
              col = vec3(0.035, 0.022, 0.014) * (0.75 + 0.4 * vn(vec2(st.x * 30.0, 1.0 / (0.12 + z) * 40.0))) * (1.0 - 0.25 * smoothstep(0.47, 0.5, board)) + fire() * band * 0.16 * lat; } } }   /* 板の間（横の継ぎ目） */
        float vg = smoothstep(1.25, 0.35, length((st - vec2(0.5, 0.46)) * vec2(asp * 1.2, 1.0))); col *= 0.35 + 0.65 * vg;
        col = col / (1.0 + col * 0.42); gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), uA); }`;
    // 和紙の透けの板（始めに 1 度だけ描く）：雲（厚みのむら）・繊維・粒・継ぎ目
    const det = new THREE.WebGLRenderTarget(512, 1024, { depthBuffer: false });
    { const dm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
          float fb(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 3.7) * 0.28 + vn(p * 4.1 + 1.3) * 0.14 + vn(p * 8.3 + 7.9) * 0.08; }
          void main(){ vec2 pu = vU; float cl = fb(pu * vec2(3.0, 5.0)), fib = 0.0; for (int k = 0; k < 3; k++) { float fk = float(k); vec2 q = pu * vec2(26.0 + fk * 13.0, 9.0 + fk * 4.0) + vec2(fb(pu * 5.0 + fk) * 3.0, fk * 1.7); fib += smoothstep(0.93, 1.0, 1.0 - abs(sin(q.x + q.y * 0.35 + vn(q * 0.5) * 4.0))) * 0.33; }
            float grain = vn(pu * vec2(380.0, 690.0)) * 0.5 + vn(pu * vec2(150.0, 260.0)) * 0.5, seam = 1.0 - smoothstep(0.0, 0.006, abs(abs(fract(pu.y * 4.0) - 0.5) - 0.5));
            float tr = (0.72 + 0.36 * cl) * (0.9 + 0.12 * grain) * (1.0 - 0.16 * fib) * (1.0 - 0.12 * seam); gl_FragColor = vec4(vec3(tr / 1.25), 1.0); }` });
      const dS = new THREE.Scene(), dq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dm); dq.frustumCulled = false; dS.add(dq); detRender = (r) => { if (detDone) return; const rt0 = r.getRenderTarget(); r.setRenderTarget(det); r.render(dS, pC0); r.setRenderTarget(rt0); detDone = true; dm.dispose(); dq.geometry.dispose(); }; }
    const pm = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uSh: { value: rt.texture }, uDet: { value: det.texture }, uRes: { value: new THREE.Vector2(390, 844) }, uShake: { value: new THREE.Vector2() }, uLp: { value: new THREE.Vector2(0.5, 0.8) }, uAp: { value: new THREE.Vector2(0.5, 0.8) }, uTx: { value: new THREE.Vector2(1 / RW, 1 / RH) }, uT: { value: 0 }, uFlare: { value: 0 }, uFl: { value: 1 }, uA: { value: 1 }, uHot: { value: 0 }, uZoom: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS });
    const pS = new THREE.Scene(), pC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pm); quad.frustumCulled = false; pS.add(quad);
    const IMP = [AX - 0.06, 0.38, ZA];
    // 骨を動かす：刀匠の小槌、向こう槌の大槌、当たりの体の沈み
    const armM = (k) => { const fm = (-62 + (95 + 62) * Math.min(1.12, k)) * D2R; return fm; }, armS = (k) => (238 - (238 - 92) * Math.min(1.12, k)) * D2R;
    function poseM(k, dip) { mT.rotation.z = -(0.14 + 0.1 * (1 - Math.min(1, k))) - dip * 0.06; mH.rotation.z = 0.1 + 0.08 * (1 - Math.min(1, k));
      const fm = armM(k); mUa.rotation.z = fm + Math.PI / 2 - 0.25 + 0.2 * k; mFa.rotation.z = -0.5 + 0.55 * (1 - k); mHn.rotation.z = 0; mTool.rotation.z = -0.9 + 0.35 * k; }
    // 向こう槌：手の位置を、当たり（金床の上に槌の頭が乗る）から振りかぶり（頭の上）まで弧で動かし、肩から手を 2 本の骨で結ぶ（肘が曲がる）
    const HS = [-0.28, 0.8], HC = [-0.5, 1.36], HT = [0.05, 1.58], bez = (a, b, c, u) => a.map((v, i) => (1 - u) * (1 - u) * v + 2 * (1 - u) * u * b[i] + u * u * c[i]);
    function poseS(k, dip) { const kk = Math.min(1.12, k), lean = 0.28 - 0.34 * Math.min(1, kk) + dip * 0.05; sT.rotation.z = lean; sT.position.y = 0.8 - dip * 0.035; sH.rotation.z = -lean * 0.5;
      const sh = [-0.02 * Math.cos(lean) - 0.48 * Math.sin(lean), 0.8 - dip * 0.035 - 0.02 * Math.sin(lean) + 0.48 * Math.cos(lean)], u = Math.min(1, kk), Hd = bez(HS, HC, HT, u), Hp = kk > 1 ? [Hd[0] + 0.5 * (kk - 1), Hd[1] + 0.3 * (kk - 1)] : Hd;
      const phi = (203 - (203 - 95) * u - (kk > 1 ? 160 * (kk - 1) : 0)) * D2R, dx = Hp[0] - sh[0], dy = Hp[1] - sh[1], A = 0.28, B = 0.27, dd = Math.min(A + B - 0.002, Math.hypot(dx, dy)), an = Math.atan2(dy, dx), th = Math.acos(clamp((A * A + dd * dd - B * B) / (2 * A * dd), -1, 1)) * (2 * Math.min(1, kk) - 1), ea = an + th,   /* 肘：当たりでは前へ、振りかぶりでは後ろへ曲がる */ el = [sh[0] + Math.cos(ea) * A, sh[1] + Math.sin(ea) * A];
      const hand = [sh[0] + Math.cos(an) * dd, sh[1] + Math.sin(an) * dd], fa = Math.atan2(hand[1] - el[1], hand[0] - el[0]);
      sUa.position.set(sh[0], sh[1], 0); sUa.rotation.z = ea + Math.PI / 2; sFa.position.set(el[0], el[1], 0); sFa.rotation.z = fa + Math.PI / 2; sFist.position.set(hand[0], hand[1], 0);
      sHandle.position.set(hand[0], hand[1], 0); sHandle.rotation.z = phi - Math.PI / 2; sHead.position.set(hand[0] + Math.cos(phi) * LH, hand[1] + Math.sin(phi) * LH, 0); sHead.rotation.z = phi - Math.PI / 2; }
    function placeTongs() { mL2.updateMatrixWorld(true); const hp = new THREE.Vector3(0.34, -0.08, 0).applyMatrix4(mL2.matrixWorld), tip = new THREE.Vector3(AX - 0.1, 0.375, ZA), d = tip.clone().sub(hp); tongs.position.copy(hp); tongs.scale.set(d.length(), 1, 1); tongs.rotation.set(0, 0, Math.atan2(d.y, d.x)); }
    function pose(t, st) {
      const km = swing(t, st, 'm'), ks = swing(t, st, 's'), dm = Math.exp(-hitAge(t, st, 'm') / 0.09), ds = Math.exp(-hitAge(t, st, 's') / 0.1); poseM(km, dm); poseS(ks, ds); sTail.rotation.z = -0.35 + Math.sin(t * 15) * 0.12 + ds * 0.3; sTail2.rotation.z = -0.55 + Math.sin(t * 13 + 1) * 0.1;
      fig.updateMatrixWorld(true); placeTongs();
      fig.updateMatrixWorld(true);
      // 火花：尾を引く筋（今の位置と 0.035 秒前の位置）。打った数だけ、決まった乱数で
      let n = 0, q = 0; const P = (s, j, si, a) => { const an = (8 + 164 * hr(j + si * 7, 5)) * D2R, v = (1.6 + 3.0 * hr(j + si * 13, 7)) * (s.heavy ? 1.35 : 1), vz = (hr(j + si * 3, 9) - 0.25) * 1.5; return [IMP[0] + Math.cos(an) * v * a, IMP[1] + Math.sin(an) * v * a - 4.9 * a * a, IMP[2] + vz * a]; };
      st.forEach((s, si) => { const age = t - s.t; if (age < 0 || age > 0.9) return; const N = s.heavy === 2 ? 110 : s.heavy ? 85 : s.who === 's' ? 40 : 18;
        if (q < NP) { pp.set(IMP, q * 3); pb[q] = Math.exp(-age / (s.heavy ? 0.12 : 0.06)) * 1.6; ps2[q] = s.heavy ? 46 : s.who === 's' ? 30 : 20; q++; }
        for (let j = 0; j < N && n < NS; j++) { const life = 0.3 + 0.5 * hr(j + si * 31, 3); if (age > life) continue; const a1 = P(s, j, si, age), a0 = P(s, j, si, Math.max(0, age - 0.035)), b = (1 - age / life) * (0.6 + 0.5 * hr(j, 11));
          lp.set(a0, n * 6); lp.set(a1, n * 6 + 3); const hh = Math.max(0, 1 - 1.25 * age / life); lc.set([b * 0.5, b * 0.5 * Math.max(0, hh - 0.35), b * 1.4, b * 1.4 * hh], n * 4); n++; } });   /* 尾は頭より冷たい */
      for (let i = n; i < NS; i++) lc.fill(0, i * 4, i * 4 + 4); lg.attributes.position.needsUpdate = lg.attributes.aGA.needsUpdate = true; lg.setDrawRange(0, Math.max(2, n * 2));
      for (let i = q; i < NP; i++) pb[i] = 0; pg.attributes.position.needsUpdate = pg.attributes.aB.needsUpdate = pg.attributes.aS.needsUpdate = true; pg.setDrawRange(0, Math.max(1, q)); }
    return {
      v2: true,
      render(r, t, plan, a) { if (a <= 0) return; detRender(r); const st = plan.st, sz2 = r.getSize(new THREE.Vector2()), W = sz2.x, H = sz2.y;
        pose(t, st);
        const lx = 0.15 + 0.02 * Math.sin(t * 23) + 0.012 * Math.sin(t * 37 + 1), ly = 0.55 + 0.014 * Math.sin(t * 31 + 2), lz = -3.2, X0 = -1.28, X1 = 1.3, Y0 = -0.36, Y1 = Y0 + (X1 - X0) * ((PY1 - PY0) * H) / ((PX1 - PX0) * W);
        const n = 0.05, d = -lz; cam.position.set(lx, ly, lz); cam.up.set(0, 1, 0); cam.lookAt(lx, ly, 0); cam.updateMatrixWorld();
        cam.projectionMatrix.makePerspective(-(X1 - lx) * n / d, -(X0 - lx) * n / d, (Y1 - ly) * n / d, (Y0 - ly) * n / d, n, 8); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        // 当たりの明滅と揺れ：重い一打は大きく、明滅を 2〜3 度
        let flare = 0, shx = 0, shy = 0, zm = 0, hot = 0; for (const s of st) { const g = t - s.t; if (g < -0.02) continue; const gg = Math.max(0, g), A = s.heavy === 2 ? 2.6 : s.heavy ? 2.1 : s.who === 's' ? 1.05 : 0.6, tau = s.heavy ? 0.2 : 0.075;
          flare += A * Math.exp(-gg / tau) * (s.heavy ? 0.72 + 0.28 * Math.cos(gg * 70) : 1) + (g < 0 ? 0 : 0); hot += (s.heavy ? 0.9 : 0.4) * Math.exp(-gg / 0.35);
          const am = s.heavy ? 0.011 : s.who === 's' ? 0.0035 : 0.0012, e = am * Math.exp(-gg / (s.heavy ? 0.14 : 0.08)); shx += e * Math.sin(gg * 95 + s.t * 7); shy += e * Math.cos(gg * 77); zm += (s.heavy ? 0.018 : 0.004) * Math.exp(-gg / 0.12); }
        const cc = new THREE.Color(), ca = r.getClearAlpha(), rt0 = r.getRenderTarget(), ac = r.autoClear; r.getClearColor(cc);
        r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, false, false); r.render(fig, cam);
        const U = pm.uniforms, d2 = 3.2 - 0.82; U.uRes.value.set(W, H); U.uShake.value.set(shx, shy); U.uZoom.value = 1 + zm; U.uLp.value.set((lx - X0) / (X1 - X0), (Y1 - ly) / (Y1 - Y0));
        const ax = lx + (IMP[0] - lx) * d / d2, ay = ly + (IMP[1] - ly) * d / d2; U.uAp.value.set((ax - X0) / (X1 - X0), (Y1 - ay) / (Y1 - Y0));
        U.uT.value = t; U.uFlare.value = flare; U.uHot.value = hot; U.uFl.value = 0.86 + 0.08 * Math.sin(t * 29) + 0.06 * Math.sin(t * 43 + 1.3); U.uA.value = a;
        r.setRenderTarget(null); r.autoClear = false; r.render(pS, pC); r.autoClear = ac; r.setRenderTarget(rt0); r.setClearColor(cc, ca); },
      // 終わりの白い明滅の強さ（つなぎ：箱の場の灯明へ）
      flareAt(t, plan) { let f = 0; for (const s of plan.st) { const g = t - s.t; if (g >= 0) f += (s.heavy ? 2.1 : s.who === 's' ? 1.05 : 0.6) * Math.exp(-g / (s.heavy ? 0.2 : 0.075)); } return f; },
      dispose() { rt.dispose(); det.dispose(); pm.dispose(); for (const m of [NEAR, FAR]) m.dispose(); lg.dispose(); lines.material.dispose(); pg.dispose(); flash.material.dispose(); quad.geometry.dispose(); fig.traverse((m) => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); },
      _parts: parts.length };
  }

  if (R.forgeLux) { R.forgeLux.SHOJI = ON; R.forgeLux.smithB = smithB; }
})();
