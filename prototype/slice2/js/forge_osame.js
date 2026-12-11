// forge_osame.js（GA、docs/145）：鍛冶の演出「納め」（docs/144 §3 案 B、オーナーの決定 2026-12-11）。
//   1 回：障子越しの鍛冶の影と音（≤1 秒）→ 畳に桐箱（一点の光）→ 蓋を滑らせる → 刀袋を引く → 鞘を払う → 拵えと並べて刀掛け、銘。
//   兆しは 4 段：真田紐の色（白＝侍刀・名刀／紫＝宝刀以上）→ 刀袋の布（無地・縞・綾・錦）→ 光の強まり（国宝刀以上）→ 無音（神器刀）。結果どおりにだけ出す（偽の兆しは無い）。
//   手：蓋を滑らせる・袋を引く・鞘を払う（触れる・なぞる）。触らなければ 0.8 秒で自動で進む。スキップはいつでも効く。結果は押した時に決まっている（forge.js の strike()）。
//   10 連：畳に桐箱 10 個。紐の色が先に全部見える。開ける順を選べる（触れた箱から）。「全部開ける」。低い段はテンポよく、宝刀以上は鞘を払うまで通しで。最後に 10 振りが刀掛けに並ぶ。約 15 秒以内。
//   ?osame=0 で前の演出（forge_show.js）。R.forgeOsame._clock：撮影の道具が時刻を決める。
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const K = () => R.forgeShow && R.forgeShow.kit;
  let CUR = null;

  // ───────────────────────── 段の兆し（結果どおりにだけ） ─────────────────────────
  const RIB = ['#e8e0cf', '#e8e0cf', '#5b3c7e', '#5b3c7e', '#5b3c7e'];   // 真田紐：白＝侍刀・名刀、紫＝宝刀以上（10 連は先に全部見える）
  const CLOTH = [{ a: '#1d2a44', b: '#24324f', pat: 0 }, { a: '#3b2a1e', b: '#7a5a38', pat: 1 }, { a: '#3e2552', b: '#58376f', pat: 2 }, { a: '#6a1420', b: '#d9b25a', pat: 3 }, { a: '#6a1420', b: '#d9b25a', pat: 3 }];   // 刀袋の布：藍の無地・縞・紫の綾・錦（国宝刀以上）
  const ELEMC = { wind: [0.55, 1.0, 0.9], thunder: [0.6, 0.72, 1.0], fire: [1.0, 0.55, 0.25] };

  // ───────────────────────── 質（木目・織り・漆・光） ─────────────────────────
  const VSL = 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FSL = `uniform float uKind, uPat, uSpotR, uSpotK, uWarm, uFade, uA, uSeed; uniform vec3 uColA, uColB, uSpot; varying vec3 vP, vN, vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.3) * 0.15; }
    void main(){ int k = int(uKind + 0.5); vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
      vec3 alb = uColA; float spec = 0.04, shin = 16.0, sheen = 0.0;
      if (k == 0) {   // 畳：藺草の目（細い畝）と、縁（黒い布の帯）
        float row = fract(vP.x * 95.0), weave = 0.75 + 0.25 * smoothstep(0.1, 0.5, abs(row - 0.5) * 2.0); float g = fb(vec2(vP.x * 40.0, vP.z * 3.0));
        alb = mix(vec3(0.17, 0.165, 0.095), vec3(0.24, 0.215, 0.12), g) * weave; vec2 tl = vec2(mod(vP.x + 0.45, 0.9), mod(vP.z + 0.9, 1.8)); float edge = step(tl.x, 0.035) + step(0.865, tl.x);
        alb = mix(alb, vec3(0.025, 0.025, 0.03) + 0.02 * vn(vP.xz * 300.0), clamp(edge, 0.0, 1.0)); spec = 0.06; shin = 10.0; }
      else if (k == 1 || k == 2) {   // 桐：柾目（長さの向きの細い線）、淡い銀を帯びた白茶。内側（2）は少し明るく無垢
        float gr = fb(vec2(vP.x * 2.5, vP.z * 140.0 + vP.y * 140.0 + fb(vP.xy * vec2(3.0, 9.0)) * 4.0)); float line = smoothstep(0.62, 0.7, gr) * 0.35;
        alb = mix(uColA, uColB, fb(vec2(vP.x * 1.2, (vP.z + vP.y) * 18.0))) * (1.0 - line) * (k == 2 ? 1.08 : 1.0); spec = 0.05; shin = 20.0; }
      else if (k == 3) {   // 布：織り目。uPat 0 無地／1 縞／2 綾（斜め）／3 錦（金糸の菱の文様）
        vec2 q = vec2(vP.x, vP.z + vP.y) * 260.0; float wv = 0.85 + 0.15 * (step(0.5, fract(q.x)) * 0.5 + step(0.5, fract(q.y)) * 0.5);
        alb = uColA * wv; float p = uPat;
        if (p > 0.5 && p < 1.5) alb = mix(uColA, uColB, step(0.5, fract((vP.z + vP.y) * 26.0))) * wv;
        if (p > 1.5 && p < 2.5) alb = mix(uColA, uColB, 0.5 + 0.5 * sin((vP.x * 60.0 + (vP.z + vP.y) * 60.0))) * wv;
        if (p > 2.5) { vec2 m = vec2(vP.x * 22.0, (vP.z + vP.y) * 22.0); vec2 c = abs(fract(m + 0.5 * floor(m.y)) - 0.5); float dia = step(abs(c.x) + abs(c.y), 0.3) - step(abs(c.x) + abs(c.y), 0.2); float dot2 = step(length(c), 0.07);
          float gold = clamp(dia + dot2, 0.0, 1.0); alb = mix(uColA * wv, uColB, gold); sheen = gold * 0.5; spec = 0.08 + gold * 0.35; shin = 30.0; } }
      else if (k == 4) {   // 白鞘：朴の木。きめ細かく、ほぼ無地のクリーム
        float gr = fb(vec2(vP.x * 6.0, (vP.y + vP.z) * 70.0)); alb = mix(uColA, uColB, gr * 0.6); spec = 0.06; shin = 24.0; }
      else if (k == 5) {   // 黒漆：深い黒に赤みの奥行き、強い照り
        alb = vec3(0.016, 0.011, 0.010) + vec3(0.012, 0.003, 0.0) * fb(vP.xy * 30.0); spec = 1.6; shin = 80.0; sheen = 0.3; }
      else if (k == 6) {   // 柄巻：組紐の菱（紺）の間から鮫皮（白）がのぞく
        vec2 m = vec2(vP.x * 38.0, (vP.y + vP.z) * 38.0); vec2 c = abs(fract(m) - 0.5); float dia = step(abs(c.x) + abs(c.y), 0.32);
        alb = mix(vec3(0.03, 0.035, 0.07) * (0.8 + 0.4 * vn(m * 6.0)), vec3(0.75, 0.72, 0.64) * (0.8 + 0.3 * vn(m * 18.0)), dia); spec = 0.1; shin = 18.0; }
      else if (k == 7) {   // 真田紐：平たい組紐（細かい山形の織り）
        float hb = abs(fract(vP.x * 160.0 + abs(fract((vP.z + vP.y) * 120.0) - 0.5)) - 0.5); alb = uColA * (0.78 + 0.3 * smoothstep(0.1, 0.4, hb)); spec = 0.08; shin = 14.0; sheen = 0.15; }
      else if (k == 8) {   // 金（鎺・鍔の縁）：落ち着いた古い金
        alb = vec3(0.55, 0.40, 0.16) * (0.85 + 0.3 * vn(vP.xy * 200.0)); spec = 1.0; shin = 60.0; }
      vec3 L = normalize(uSpot - vW), H = normalize(L + V); float r = length(vW.xz - uSpot.xz), cone = exp(-r * r / (uSpotR * uSpotR)) * uSpotK;
      float dif = max(dot(N, L), 0.0), sp = pow(max(dot(N, H), 0.0), shin) * spec, rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * sheen;
      vec3 warm = mix(vec3(1.0), vec3(1.06, 0.97, 0.86), uWarm);
      vec3 col = alb * (0.012 + cone * (0.1 + 0.9 * dif)) * warm + (sp + rim * 0.4) * cone * vec3(1.0, 0.95, 0.86) * warm;
      col = col / (1.0 + col * 0.55); gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)) * uFade, uA); }`;

  // ───────────────────────── 形（桐箱・紐・刀袋・白鞘・拵え・刀掛け） ─────────────────────────
  function merge(THREE, list) {   // [geometry, matrix] を 1 つの形に（描く回数を減らす）
    const P = [], Nn = [], I = []; let base = 0;
    for (const [g0, m] of list) { const g = g0.index ? g0 : g0; const pos = g.attributes.position, nor = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); Nn.push(v.x, v.y, v.z); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + base); else for (let i = 0; i < pos.count; i++) I.push(i + base); base += pos.count; g0.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); return g; }
  const M4 = (THREE, x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  // 刀身の中心の線に沿って、楕円の断面を掃く（白鞘・拵えの鞘・柄）。u は鎺→切先。u<0 は茎の側へまっすぐ延ばす
  function sweep(THREE, B, u0, u1, rz, pad, n, ry, caps) {   /* caps：[始め, 終わり] を丸めるか */
    const cs = caps || [true, true];
    const P = [], I = [], S = 12, c = (u) => { const uu = clamp(u, 0, 1), a = B.at(uu, 0), e = B.at(uu, 1), cx = (a[0] + e[0]) / 2, cy = (a[1] + e[1]) / 2, w = Math.abs(a[1] - e[1]) / 2; if (u >= 0) return [cx, cy, w];
      const a1 = B.at(0.02, 0), e1 = B.at(0.02, 1), dx = (a1[0] + e1[0]) / 2 - cx, dy = ((a1[1] + e1[1]) / 2 - cy) * 0.25, L = Math.hypot(dx, dy) || 1;   /* 柄は刀身の向きにほぼまっすぐ */ return [cx + dx / L * u * B.len, cy + dy / L * u * B.len, w]; };
    for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n, [x, y, w] = c(u), [x2, y2] = c(u + 0.002), tx = x2 - x, ty = y2 - y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl, hy = ry != null ? ry : w + pad, cap = Math.min(1, Math.min(cs[0] ? i : 99, cs[1] ? n - i : 99) / 1.5 + 0.35);
      for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, oy = Math.cos(a) * hy * cap, oz = Math.sin(a) * rz * cap; P.push(x + nx * oy, y + ny * oy, oz); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; I.push(a, a + S, b, b, a + S, b + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }

  function matF(THREE, U0, kind, o = {}) {
    const lin = K().lin, u = { uKind: { value: kind }, uPat: { value: o.pat || 0 }, uColA: { value: new THREE.Vector3(...lin(o.a || '#ffffff')) }, uColB: { value: new THREE.Vector3(...lin(o.b || o.a || '#ffffff')) }, uA: { value: 1 }, uSeed: { value: 0 },
      uSpot: U0.uSpot, uSpotR: U0.uSpotR, uSpotK: U0.uSpotK, uWarm: U0.uWarm, uFade: U0.uFade };
    return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VSL, fragmentShader: FSL, side: THREE.DoubleSide, transparent: !!o.tr, depthWrite: !o.tr }); }

  // 1 振り分の物：桐箱（身・蓋・紐）、刀袋、白鞘（柄・鞘）と鎺、刀身（forge_show の刀身と同じ質）。sg：刀の姿
  function kit1(THREE, U0, s, o = {}) {
    const S = R.swords, F = R.forgeShow, st = F.stage(s); if (!st) return null;
    st.scene.remove(st.blade); st.anv.geometry.dispose(); st.anv.material.dispose(); if (st.ham) st.ham.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
    const B = st.B, L = B.len, tier = s.tier, BL = L + 0.44, BW = 0.15, BH = 0.085, T = 0.012, root = new THREE.Group(), box = new THREE.Group(), cl = CLOTH[tier];
    const wA = '#d8c7a6', wB = '#bba27c';
    // 箱の身（底と 4 つの壁を 1 つの形に）
    const body = new THREE.Mesh(merge(THREE, [[new THREE.BoxGeometry(BL, T, BW), M4(THREE, 0, T / 2, 0)], [new THREE.BoxGeometry(BL, BH, T), M4(THREE, 0, BH / 2, BW / 2 - T / 2)], [new THREE.BoxGeometry(BL, BH, T), M4(THREE, 0, BH / 2, -BW / 2 + T / 2)],
      [new THREE.BoxGeometry(T, BH, BW), M4(THREE, BL / 2 - T / 2, BH / 2, 0)], [new THREE.BoxGeometry(T, BH, BW), M4(THREE, -BL / 2 + T / 2, BH / 2, 0)]]), matF(THREE, U0, 1, { a: wA, b: wB }));
    const lid = new THREE.Mesh(new THREE.BoxGeometry(BL + 0.006, 0.014, BW + 0.006), matF(THREE, U0, 1, { a: wA, b: wB })); lid.position.y = BH + 0.007;
    // 真田紐：蓋の上を縦に 1 本、横に 2 本。真ん中で結ぶ（蝶結び＝平たい輪 2 つ）
    const rw = 0.011, rt = 0.003, yT = BH + 0.016, parts = [[new THREE.BoxGeometry(BL + 0.012, rt, rw), M4(THREE, 0, yT, 0)]];
    for (const x of [-BL * 0.27, BL * 0.27]) { parts.push([new THREE.BoxGeometry(rw, rt, BW + 0.012), M4(THREE, x, yT, 0)], [new THREE.BoxGeometry(rw, BH + 0.02, rt), M4(THREE, x, BH / 2 + 0.005, BW / 2 + 0.006)], [new THREE.BoxGeometry(rw, BH + 0.02, rt), M4(THREE, x, BH / 2 + 0.005, -BW / 2 - 0.006)]); }
    for (const sd of [-1, 1]) parts.push([new THREE.TorusGeometry(0.018, 0.004, 6, 14), M4(THREE, sd * 0.019, yT + 0.004, 0, Math.PI / 2, 0, sd * 0.25, 1, 0.55, 1)]);
    parts.push([new THREE.BoxGeometry(0.014, 0.008, 0.016), M4(THREE, 0, yT + 0.004, 0)], [new THREE.BoxGeometry(0.008, 0.003, 0.05), M4(THREE, 0.006, yT + 0.002, 0.03, 0, 0.5, 0)], [new THREE.BoxGeometry(0.008, 0.003, 0.05), M4(THREE, -0.006, yT + 0.002, 0.034, 0, -0.4, 0)]);
    const rib = new THREE.Mesh(merge(THREE, parts), matF(THREE, U0, 7, { a: RIB[tier], tr: true }));
    box.add(body, lid, rib);
    // 中身：刀身・白鞘・鎺を 1 つの群れに（箱の中では刃を上に寝かせる＝面が上を向く）
    const sw = new THREE.Group(); sw.add(st.blade);
    const tsuka = new THREE.Mesh(sweep(THREE, B, -0.3, -0.003, 0.014, 0.008, 10, null, [true, false]), matF(THREE, U0, 4, { a: '#eadfc6', b: '#d9c9a6' }));
    const saya = new THREE.Mesh(sweep(THREE, B, 0.035, 1.03, 0.013, 0.009, 40, null, [false, true]), matF(THREE, U0, 4, { a: '#eadfc6', b: '#d9c9a6' }));
    const hab = new THREE.Mesh(sweep(THREE, B, -0.003, 0.035, 0.0085, 0.003, 2, null, [false, false]), matF(THREE, U0, 8)); sw.add(tsuka, saya, hab);
    sw.rotation.set(-Math.PI / 2, 0, 0); sw.position.set(-L / 2 + 0.13, BH * 0.62, 0.012);
    // 刀袋：中身を包む、ふくらんだ長い袋（錦などの布）
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, L + 0.3, 4, 12), matF(THREE, U0, 3, { a: cl.a, b: cl.b, pat: cl.pat, tr: true })); bag.rotation.z = Math.PI / 2; bag.scale.set(1.25, 1, 2.0); bag.position.set(0.0, BH * 0.6, 0.0);
    box.add(sw, bag); root.add(box);
    return { st, root, box, body, lid, rib, bag, sw, saya, tsuka, hab, L, BL, BW, BH, s, tier, U: st.U, B };
  }
  // 拵え（刀掛けで刀身と並べる）：黒漆の鞘、柄巻の柄、鍔
  function koshirae(THREE, U0, k) {
    const g = new THREE.Group(), B = k.B;
    g.add(new THREE.Mesh(sweep(THREE, B, 0.0, 1.04, 0.014, 0.01, 40, null, [false, true]), matF(THREE, U0, 5)), new THREE.Mesh(sweep(THREE, B, -0.3, -0.02, 0.015, 0.008, 10, null, [true, false]), matF(THREE, U0, 6)));
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 28), matF(THREE, U0, 8)); const a0 = B.at(0, 0), e0 = B.at(0, 1); tb.position.set(-0.012, (a0[1] + e0[1]) / 2, 0); tb.rotation.z = Math.PI / 2; g.add(tb);
    return g; }
  // 刀掛け（縦に立てる。黒漆）：台と、刀を受ける縦の柱。n 振り分の幅
  function rack(THREE, U0, n, gap) {
    const W = (n - 1) * gap + 0.3, Ht = 0.78, parts = [[new THREE.BoxGeometry(W, 0.05, 0.24), M4(THREE, 0, 0.025, 0)], [new THREE.BoxGeometry(W - 0.04, 0.025, 0.2), M4(THREE, 0, 0.0625, 0)], [new THREE.BoxGeometry(W + 0.06, 0.035, 0.055), M4(THREE, 0, Ht, -0.06)], [new THREE.BoxGeometry(W - 0.02, 0.022, 0.04), M4(THREE, 0, 0.32, -0.06)]];   /* 台・受けの段・上の笠木・中の貫 */
    for (const sd of [-1, 1]) parts.push([new THREE.BoxGeometry(0.04, Ht, 0.055), M4(THREE, sd * (W / 2 - 0.02), Ht / 2 + 0.02, -0.06)]);
    return new THREE.Mesh(merge(THREE, parts), matF(THREE, U0, 5)); }

  // ───────────────────────── 描く（深度付きの描き先に描いて、画面へ写す） ─────────────────────────
  function mkScene(THREE) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 390 / 844, 0.02, 30);
    const U0 = { uSpot: { value: new THREE.Vector3(0, 1.8, 0.25) }, uSpotR: { value: 0.75 }, uSpotK: { value: 1.0 }, uWarm: { value: 0.4 }, uFade: { value: 0 } };
    const tat = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), matF(THREE, U0, 0)); tat.rotation.x = -Math.PI / 2; scene.add(tat);
    return { THREE, scene, cam, U0, tat }; }
  function draw(sc) {
    const Lx = window.__slice, r = Lx.renderer, THREE = sc.THREE, sz = r.getSize(new THREE.Vector2()); sc.cam.aspect = sz.x / sz.y; sc.cam.updateProjectionMatrix();
    const pw = Math.round(sz.x * r.getPixelRatio()), ph = Math.round(sz.y * r.getPixelRatio());
    if (!sc.rt || sc.rt.width !== pw || sc.rt.height !== ph) { if (sc.rt) sc.rt.dispose(); sc.rt = new THREE.WebGLRenderTarget(pw, ph, { depthBuffer: true, samples: 4 }); }
    if (!sc.blit) { sc.blitS = new THREE.Scene(); sc.blitC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); sc.blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main(){ gl_FragColor = texture2D(t, vU); }' })); sc.blitS.add(sc.blit); }
    r.setRenderTarget(sc.rt); r.setClearColor(0x030202, 1); r.clear(true, true, false); r.render(sc.scene, sc.cam);
    sc.blit.material.uniforms.t.value = sc.rt.texture; r.setRenderTarget(null); r.render(sc.blitS, sc.blitC); }
  const look = (cam, p, at, up) => { cam.position.set(...p); cam.up.set(...(up || [0, 1, 0])); cam.lookAt(...at); };
  const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const px = (THREE, cam, v, w, h) => { const p = v.clone().project(cam); return [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h]; };

  // ───────────────────────── 共通の外枠（DOM：スキップ・2D の層・結果） ─────────────────────────
  function shell(o) {
    const k = K(); k.css(); cssO(); const $ = k.$, Lx = window.__slice;
    const el = $('div', 'kz-gs kz-osm'), fx = $('canvas', 'fx'), skip = $('button', 'skip', 'スキップ'); el.append(fx, skip); document.body.appendChild(el);
    const cv = Lx.renderer.domElement, hidden = []; for (const c of document.body.children) if (c !== el && !c.contains(cv) && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') { hidden.push([c, c.style.visibility]); c.style.visibility = 'hidden'; }
    const tick0 = Lx.tick; Lx.tick = () => {};
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth || 390, h = el.clientHeight || 844; fx.width = Math.round(w * dpr); fx.height = Math.round(h * dpr); const x = fx.getContext('2d'); x.scale(dpr, dpr);
    const t0 = performance.now(); let last = null;
    const now = () => (R.forgeOsame._clock != null ? R.forgeOsame._clock : (performance.now() - t0) / 1000);
    const dt = () => { const t = now(), d = last == null ? 0 : clamp(t - last, 0, 0.1); last = t; return [t, d]; };
    return { el, fx, x, skip, w, h, now, dt, Lx, hidden, tick0, restore: () => { Lx.tick = tick0; for (const [c, v] of hidden) c.style.visibility = v; el.remove(); } }; }
  let cssOn = false; function cssO() { if (cssOn) return; cssOn = true; const e = document.createElement('style'); e.textContent = `
    .kz-osm .all{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 28px);min-width:160px;height:44px;border:1px solid rgba(239,233,223,.4);border-radius:22px;background:rgba(10,7,6,.55);color:#efe9df;font:500 14px/1 var(--f-got,system-ui);letter-spacing:.2em;opacity:0;transition:opacity .4s}
    .kz-osm .all.on{opacity:1}`; document.head.appendChild(e); }
  function vign(x, w, h, a) { const g = x.createRadialGradient(w / 2, h * 0.46, h * 0.18, w / 2, h * 0.46, h * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }   /* 周りを暗く（一点の光の外） */
  // 触れる所の合図（文字なし）：指の点と、なぞる向き
  function hint(x, X, Y, dx, dy, t, a) { if (a <= 0) return; const p = (t % 1.2) / 1.2, e = ease(p); x.save(); x.globalAlpha = a * (1 - p * 0.6); x.strokeStyle = 'rgba(255,244,220,0.85)'; x.lineWidth = 1.4; x.beginPath(); x.arc(X + dx * e, Y + dy * e, 12, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(255,244,220,0.9)'; x.beginPath(); x.arc(X + dx * e, Y + dy * e, 3.2, 0, Math.PI * 2); x.fill(); x.globalAlpha = a * 0.35; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + dx * e, Y + dy * e); x.stroke(); x.restore(); }
  // 障子越しの鍛冶（B1）：紙の格子の向こうに炉の火、槌の影が打つたびに火花。≤1 秒
  function shoji(x, w, h, t, T, a, hits0) { if (a <= 0) return; x.save(); x.globalAlpha = a; x.fillStyle = '#0d0907'; x.fillRect(0, 0, w, h);
    const hits = hits0 || [0.18, 0.46, 0.74], li = hits.filter((v) => v <= t).length, since = li ? t - hits[li - 1] : 9, flare = Math.exp(-since * 9);
    const g = x.createRadialGradient(w * 0.42, h * 0.56, 0, w * 0.42, h * 0.56, h * 0.42); g.addColorStop(0, `rgba(255,${150 + 40 * flare | 0},70,${0.55 + 0.35 * flare})`); g.addColorStop(1, 'rgba(120,40,10,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(232,220,196,0.06)'; x.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.6);
    x.strokeStyle = 'rgba(25,16,10,0.9)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { const X = w * 0.08 + w * 0.84 * i / 4; x.beginPath(); x.moveTo(X, h * 0.2); x.lineTo(X, h * 0.8); x.stroke(); } for (let j = 0; j <= 6; j++) { const Y = h * 0.2 + h * 0.6 * j / 6; x.beginPath(); x.moveTo(w * 0.08, Y); x.lineTo(w * 0.92, Y); x.stroke(); }
    const nx = hits.find((v) => v > t - 1e-4), up = nx != null ? clamp((nx - t) / 0.28, 0, 1) : 1, ang = -0.2 - 1.0 * up;   // 槌の影：振り上げて、打つ
    x.save(); x.translate(w * 0.62, h * 0.47); x.rotate(ang); x.fillStyle = 'rgba(8,5,3,0.75)'; x.fillRect(-4, -110, 8, 110); x.fillRect(-18, -126, 36, 22); x.restore();
    x.fillStyle = 'rgba(8,5,3,0.7)'; x.fillRect(w * 0.3, h * 0.6, w * 0.4, 16); x.fillRect(w * 0.42, h * 0.6 + 16, w * 0.16, 70);
    if (since < 0.3) for (let i = 0; i < 16; i++) { const an = -Math.PI * (0.1 + 0.8 * K().hr(i + li * 17, 3)), sp = 60 + 120 * K().hr(i, 5), d = since * sp; x.fillStyle = `rgba(255,${200 - 60 * K().hr(i, 7) | 0},110,${0.8 * (1 - since / 0.3)})`; x.fillRect(w * 0.5 + Math.cos(an) * d, h * 0.6 + Math.sin(an) * d, 2, 2); }
    x.restore(); }

  // ───────────────────────── 1 回 ─────────────────────────
  //   段（phase）と自動の秒：B1 1.0 → 箱 0.45 → 蓋（待ち 0.8＋0.45）→ 袋（待ち 0.8＋0.5）→ 鞘（待ち 0.8＋払う 1.0、宝刀以上 1.4）→ 刀掛け 0.9（かぶりは＋0.9）→ 結果
  const WAIT = 0.8;
  function plan1(tier, kind, sure) { const up = kind && kind !== 'new', drawD = tier >= 2 ? 1.4 : 1.0; let t = 1.0; const tBox = t; t += 0.45; const tLid = t + WAIT; t = tLid + 0.45; const tBag = t + WAIT; t = tBag + 0.5; const tDraw = t + WAIT; t = tDraw + drawD; const tStand = t + 0.25; t = tStand + 0.9; const tHit = up ? tStand + 0.35 : -1; if (up) t += 0.9;
    return { tBox, tLid, tBag, tDraw, drawD, tStand, tHit, tRes: t, kind: kind || 'new', beats: [tBox, tLid, tBag, tDraw, tStand, t], best: tier, strikes: (sure ? [0.46] : [0.18, 0.46, 0.74]).map((v) => ({ t: v })), hits: sure ? [0.46] : [0.18, 0.46, 0.74] }; }   /* 確定の一振りは、障子の向こうで一打だけ */
  function run(res, o = {}) {
    if (CUR) CUR.end(true); const S = R.swords, k = K(), Lx = window.__slice; if (!Lx || !Lx.renderer || !Lx.THREE || !k) return null; const THREE = Lx.THREE;
    const r0 = res[0], s = S.get(r0.id), tier = s.tier, T = S.TIERS[tier], kind = r0.isNew ? 'new' : r0.refund ? 'cap' : r0.up === 'kas' ? 'kas' : 'dup', pl = Object.assign(plan1(tier, kind, !!o.sure), { sure: !!o.sure });
    const sc = mkScene(THREE), K1 = kit1(THREE, sc.U0, s); if (!K1) return null; sc.scene.add(K1.root); const ko = koshirae(THREE, sc.U0, K1); ko.visible = false; sc.scene.add(ko); const rk = rack(THREE, sc.U0, 2, 0.34); rk.visible = false; sc.scene.add(rk);
    const sh = shell(o), { el, x, w, h, skip } = sh, mei = k.$('div', 'mei', `<small>${T.name}</small>${s.name}`); el.appendChild(mei);
    const el4 = tier >= 4 ? k.elemOf(s) : null;
    // 状態：各段の進み（0〜1）。触れる・なぞる・時間で進む
    const P = { ph: 'b1', lid: 0, bag: 0, draw: 0, act: -1, ws: 0, drag: null, skipped: false };
    let done = false, raf = 0, resEl = null; const played = {}, once = (key, fn) => { if (played[key]) return; played[key] = 1; if (!P.skipped) fn(); };
    const wantDir = () => (P.ph === 'lid' ? [1, 0] : P.ph === 'bag' ? [0, 1] : [0, -1]);   // 蓋：右へ、袋：下へ、鞘：上へ
    const act = () => { if (P.ph === 'lid' || P.ph === 'bag' || P.ph === 'draw') P.act = 1; };
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); P.drag = { x: e.clientX, y: e.clientY, p0: P[P.ph] || 0 }; });
    el.addEventListener('pointermove', (e) => { if (!P.drag || !(P.ph === 'draw')) return; const d = (P.drag.y - e.clientY) / (h * 0.5); P.draw = clamp(Math.max(P.draw, P.drag.p0 + d), 0, 1); P.act = 0; });   // 鞘：引いた分だけ刀身が出る
    el.addEventListener('pointerup', (e) => { if (!P.drag) return; P.drag = null; act(); });
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); P.skipped = true; P.ph = 'res'; P.lid = P.bag = P.draw = 1; });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); sh.restore(); k.freeSt([{ scene: sc.scene, rt: sc.rt, blit: sc.blit, blitS: sc.blitS }]); CUR = null; if (!quiet && o.after) o.after(); };
    const KM = S.KAS_MAX || 0, kTo = r0.kasane != null ? r0.kasane : KM, kFrom = kind === 'kas' ? Math.max(0, kTo - 1) : kTo, togiTo = r0.togi || 0, togiFrom = kind === 'dup' ? Math.max(0, togiTo - 1) : togiTo;
    const pw0 = S.powNum(s.id, togiFrom, kFrom), pw1 = r0.isNew ? S.powNum(s.id, 0, 0) : S.powNum(s.id, togiTo, kTo), refund = r0.refund || 0, tama1 = R.meta && R.meta.tama ? R.meta.tama() : 0, tama0 = o.demo ? tama1 : Math.max(0, tama1 - refund);
    const result = () => { const e0 = S.get(o.eq0 || S.equipped().id), d = pw1 - S.powNum(e0.id);
      resEl = k.$('div', 'res'); resEl.innerHTML = `<div class="tr" style="color:${T.ui}">${T.name}</div><div class="ln"><span>${k.stTxt(r0)}</span><span>威力 <b>${pw1}</b></span>${e0.id !== s.id && d ? `<span>${d > 0 ? '＋' : '−'}${Math.abs(d)}</span>` : ''}</div>`;
      const bar = k.$('div', 'bar'); resEl.appendChild(bar); const back = k.$('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (S.equipped().id !== s.id) { const g = k.$('button', 'go', '装備する'); g.addEventListener('click', () => { S.equip(s.id); g.textContent = '装備中'; g.disabled = true; k.sfx('tap', { gain: 1 }); }); bar.appendChild(g); }
      if (!o.demo && o.n && R.forge && R.meta) { const cost = R.forge.RULE.one; if (R.meta.tama() >= cost) { const a = k.$('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(1, o.after); }); bar.appendChild(a); } }
      el.appendChild(resEl); requestAnimationFrame(() => resEl.classList.add('on')); skip.style.display = 'none'; };
    const camBox = () => { const D = K1.BL * 1.95; return [[0.02, D * 0.93, D * 0.36], [0.02, 0, 0.0], [1, 0, 0]]; };   // 上から（箱の長さが画の縦）
    const camDraw = () => { const D = (K1.L + 0.34) * 1.85; return [[0.02, D * 0.96, D * 0.22], [0.0, 0, 0.0], [1, 0, 0]]; };
    let tStandAt = -1, tHitAt = -1;
    const frame = () => { if (done) return; const [t, d] = sh.dt();
      try {
        // ── 段の進み（自動は待ち 0.8 秒）。スキップは結果へ
        if (P.ph === 'b1' && t >= 1.0) { P.ph = 'box'; P.ws = t; }
        if (P.ph === 'box' && t >= P.ws + 0.45) { P.ph = 'lid'; P.ws = t; P.act = -1; }
        const go = (key, dur) => { if (P.act === 1 || t >= P.ws + WAIT) P[key] = Math.min(1, P[key] + d / dur); return P[key] >= 1; };
        if (P.ph === 'lid' && go('lid', 0.45)) { P.ph = 'bag'; P.ws = t; P.act = -1; }
        else if (P.ph === 'bag' && go('bag', 0.5)) { P.ph = 'draw'; P.ws = t; P.act = -1; }
        else if (P.ph === 'draw') { if (!P.drag) go('draw', pl.drawD); if (P.draw >= 1) { P.ph = 'stand'; P.ws = t; tStandAt = t + 0.25; if (pl.tHit > 0) tHitAt = tStandAt + 0.35; } }
        else if (P.ph === 'stand' && t >= tStandAt + 0.9 + (pl.tHit > 0 ? 0.9 : 0)) P.ph = 'res';
        if (P.ph === 'res' && !resEl) { if (tStandAt < 0) { tStandAt = t - 2; if (pl.tHit > 0) tHitAt = tStandAt + 0.35; } result(); mei.classList.add('on'); }
        // ── 画：光・箱・紐・蓋・袋・鞘
        const U0 = sc.U0, standK = tStandAt > 0 ? sm(tStandAt - 0.25, tStandAt + 0.1, t) : 0, hiLight = tier >= 3 ? sm(0.2, 0.9, P.bag) : 0;
        U0.uFade.value = P.ph === 'b1' ? 0 : sm(1.0, 1.4, t) * (1 - (tStandAt > 0 ? clamp(1 - Math.abs(t - (tStandAt - 0.1)) / 0.18, 0, 1) * 0.9 : 0));
        U0.uSpotK.value = 1.15 + 1.3 * hiLight; U0.uWarm.value = 0.35 + 0.4 * hiLight; U0.uSpotR.value = (P.ph === 'draw' ? 0.5 : 0.42) + 0.08 * hiLight;
        const rl = clamp(P.lid / 0.35, 0, 1); K1.rib.material.uniforms.uA.value = 1 - rl; K1.rib.position.y = 0.02 * rl; K1.rib.visible = rl < 1;
        const lk = ease(clamp((P.lid - 0.25) / 0.75, 0, 1)); K1.lid.position.set(0, K1.BH + 0.007 + 0.05 * Math.sin(lk * Math.PI) + 0.04 * lk, lk * 0.85); K1.lid.rotation.x = -0.15 * lk; K1.lid.visible = lk < 0.995;
        const bk = ease(P.bag); K1.bag.position.x = -bk * (K1.BL + 0.2); K1.bag.material.uniforms.uA.value = 1 - sm(0.6, 1, P.bag); K1.bag.visible = P.lid > 0.25 && P.bag < 1; if (standK <= 0) { const inside = P.bag > 0.15; K1.saya.visible = inside; K1.tsuka.visible = inside; K1.hab.visible = inside; K1.st.blade.visible = inside && P.draw > 0; }
        const dk = ease(P.draw); K1.saya.position.x = dk * (K1.L + 0.12); K1.saya.position.y = dk * 0.02;
        // 刀身の光：払った所まで刃文の光が走る（国宝刀以上は強く、神器刀は属性の色が刃に）
        const U = K1.U; U.uHeat.value = 0; U.uScale.value = 0; U.uFire.value = 0.45; U.uTime.value = t; U.uFrost.value = 0.5;
        U.uHead.value = P.ph === 'draw' ? 1 - dk + 0.06 : standK > 0 ? (t - tStandAt) / 0.8 : -1; U.uHamA.value = P.ph === 'draw' ? (tier >= 3 ? 1.5 : 1.1) : standK > 0 ? 1 - 0.4 * sm(tStandAt + 0.6, tStandAt + 1.2, t) : 0;
        U.uFlash.value = el4 && P.ph === 'draw' ? 0.9 * Math.sin(Math.PI * dk) : 0; if (el4) U.uFlashCol.value.set(...ELEMC[el4]);
        if (pl.tHit > 0 && tHitAt > 0 && t >= tHitAt) { const a = t - tHitAt; U.uFlash.value = Math.max(U.uFlash.value, 1.1 * Math.exp(-a / 0.22) + (kind === 'cap' ? 0 : 0.38)); U.uFlashCol.value.set(1.0, 0.86, 0.62); }
        // 刀掛け（B6）：刀身と拵えを縦に立てて並べる。前から
        if (standK > 0) { K1.box.visible = false; ko.visible = true; rk.visible = true; sc.tat.visible = true;
          K1.box.remove(K1.sw); sc.scene.add(K1.sw); K1.st.blade.visible = true; K1.tsuka.visible = true; K1.hab.visible = true; K1.sw.rotation.set(0, 0, Math.PI / 2); K1.sw.position.set(-0.15, 0.08 + 0.3 * K1.L, 0.02); K1.saya.visible = false;
          ko.rotation.set(0, 0, Math.PI / 2); ko.position.set(0.15, 0.08 + 0.3 * K1.L, -0.01);
          rk.position.set(0, 0, -0.06); const H2 = K1.L * 1.3 + 0.12, D = H2 * 1.75; look(sc.cam, [0, H2 * 0.52, D], [0, H2 * 0.5, 0]); U0.uSpot.value.set(0.05, H2 + 0.6, 0.55); U0.uSpotR.value = 0.62; U0.uSpotK.value = 1.25; }
        else { const A = camBox(), Bc = camDraw(), k2 = P.ph === 'draw' ? sm(0, 1, (t - P.ws) / 0.5) : 0, cp = lerp3(A[0], Bc[0], k2), cl = lerp3(A[1], Bc[1], k2); const push = 1 - 0.06 * sm(1.0, 2.6, t); look(sc.cam, cp.map((v, i) => (i === 1 ? v * push : v)), cl, A[2]); U0.uSpot.value.set(0, 1.6, 0.15); }
        draw(sc);
        // ── 2D：障子・合図・光のにじみ・かぶりの印
        x.clearRect(0, 0, w, h);
        vign(x, w, h, 0.75); shoji(x, w, h, t, T, 1 - sm(0.85, 1.15, t), pl.hits);
        if (hiLight > 0 && P.ph !== 'stand' && P.ph !== 'res') { const c = px(THREE, sc.cam, new THREE.Vector3(0, 0.05, 0), w, h); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], h * 0.5); g.addColorStop(0, `rgba(255,214,150,${0.32 * hiLight})`); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }   // 国宝刀以上：箱の中から光
        const waiting = (P.ph === 'lid' || P.ph === 'bag' || P.ph === 'draw') && P[P.ph] === 0 && !P.drag, ha = waiting ? sm(P.ws + 0.15, P.ws + 0.4, t) : 0;
        if (ha > 0) { const c = P.ph === 'lid' ? px(THREE, sc.cam, new THREE.Vector3(0, K1.BH, 0.03), w, h) : P.ph === 'bag' ? px(THREE, sc.cam, new THREE.Vector3(K1.BL * 0.3, K1.BH, 0), w, h) : [w * 0.5, h * 0.62], dv = wantDir(); hint(x, c[0], c[1], dv[0] * 60, dv[1] * 60, t, ha); }
        if (el4 && P.ph === 'draw' && P.draw > 0 && P.tD == null) P.tD = t; if (el4 && P.tD != null && t - P.tD < 1.0 && P.ph !== 'res') k.elemFx(x, w, h, el4, t - P.tD, stv, T);   /* 神器刀：鞘を払う所で、無音の中に属性（風・雷・炎） */
        if (standK > 0) upFx(x, w, h, t);
        // ── 音：障子の向こうの槌、蓋、袋、鞘（神器刀は無音）
        pl.hits.forEach((v, i) => { if (t >= v) once('h' + i, () => { k.sfx('blocked', { rate: 0.62 + 0.03 * i, gain: 0.45 }); if (i === 2) k.sfx('don', { rate: 0.7, gain: 0.3 }); }); });
        if (P.lid > 0) once('lid', () => k.sfx('kaze', { rate: 1.5, gain: 0.35 }));
        if (P.bag > 0) once('bag', () => k.sfx('tap', { rate: 0.7, gain: 0.7 }));
        if (P.draw > 0) once('draw', () => { if (!el4) k.sfx('koiguchi', { gain: 0.9 }); });
        if (P.draw >= 0.95) once('glint', () => k.sfx('glint', { rate: el4 ? 0.8 : 1.15 - 0.08 * tier, gain: el4 ? 0.5 : 0.8 + 0.1 * tier }));
        if (tHitAt > 0 && t >= tHitAt) once('up', () => { k.sfx('blocked', { rate: 0.62, gain: 1.0 }); k.sfx('glint', { rate: 1.0, gain: 0.9 }); });
        if (standK > 0.5) mei.classList.add('on');
      } catch (e) { console.error('[納め]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    // かぶりの印（重ねの灯りと峰の刻み・研ぎの目盛り・玉鋼の粒）。刀掛けの画で、立てた刀身に重ねて
    const stv = { THREE, B: K1.B, blade: K1.st.blade, cam: sc.cam };
    const upFx = (x, w, h, t) => { if (kind === 'new') { const c = px(THREE, sc.cam, new THREE.Vector3(-0.17, 0.1 + K1.L * 0.55, 0.02), w, h); k.ringFx(x, c[0], c[1], t - tStandAt, T.ui); return; }
      if (tHitAt < 0) return; const gy = h - 236, fin = sm(tStandAt, tStandAt + 0.25, t), flare = t >= tHitAt ? Math.exp(-(t - tHitAt) / 0.5) : 0;
      k.notches(x, stv, w, h, kind === 'kas' ? (t >= tHitAt ? kTo : kFrom) : KM, kind === 'kas' ? kTo - 1 : -1, flare, KM, fin);
      if (kind === 'kas') k.lights(x, w / 2, gy - 4, t >= tHitAt ? kTo : kFrom, kTo - 1, flare, KM, fin, true); else if (KM) k.lights(x, w / 2, gy - 34, KM, -1, 0, KM, fin, false);
      if (kind === 'dup') k.gauge(x, w / 2, gy, togiFrom + (togiTo - togiFrom) * sm(tHitAt, tHitAt + 0.45, t), Math.floor(togiTo / 10.0001), flare, false, fin);
      if (kind === 'cap') { k.gauge(x, w / 2, gy, 100, 9, t >= tHitAt ? 0.4 + 0.3 * Math.sin((t - tHitAt) * 6) : 0, true, fin); const C = [44, 66], Bc = px(THREE, sc.cam, new THREE.Vector3(-0.17, 0.1 + K1.L * 0.5, 0.02), w, h);
        if (t >= tHitAt) { for (let i = 0; i < 8; i++) { const a = clamp((t - tHitAt - 0.04 * i) / 0.5, 0, 1); if (a <= 0 || a >= 1) continue; const e = a * a; k.nugget(x, Bc[0] + (C[0] - Bc[0]) * e, Bc[1] + (C[1] - Bc[1]) * e - Math.sin(a * Math.PI) * 90, 7, a * 9 + i); }
          k.tamaCounter(x, C[0], C[1], Math.round(tama0 + refund * sm(tHitAt + 0.3, tHitAt + 0.8, t)), refund, sm(tHitAt, tHitAt + 0.2, t), 0); } }
      if ((kind === 'kas' || kind === 'dup') && t >= tHitAt) k.upNum(x, w / 2, gy + 34, pw0, Math.round(pw0 + (pw1 - pw0) * sm(tHitAt + 0.05, tHitAt + 0.55, t)), sm(tHitAt, tHitAt + 0.2, t)); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now: sh.now, st: K1.st, osame: true, P, K1, sc }; return CUR;
  }

  // ───────────────────────── 10 連 ─────────────────────────
  //   畳に桐箱 10 個（2 段 × 5 列）。紐の色が先に全部見える。触れた箱から開く。「全部開ける」（1.2 秒触らなければ自動）。
  //   低い段：その場で蓋・袋・鞘が順に開き、0.3 秒ずつずらして次へ。宝刀以上：その箱へ寄って、鞘を払うまで通しで。最後に 10 振りが刀掛けに並ぶ。
  function plan10(res) { const hi = res.filter((r) => r.tier >= 2), lo = res.length - hi.length, hiD = hi.reduce((a, r) => a + (r.tier >= 3 ? 2.5 : 1.7), 0), kH = Math.min(1, 7.2 / Math.max(0.01, hiD));
    const t0 = 0.7 + 0.5 + 1.2, open = 0.32 * lo + 0.5 + hiD * kH, tRack = t0 + open + 0.3, tEnd = tRack + 1.2; return { kH, tGrid: 0.7, tAuto: t0, tRack, tEnd, tRes: tEnd, beats: [0.7, t0, tRack, tEnd], ups: res.map((r, i) => (r.isNew ? -1 : i)).filter((i) => i >= 0) }; }
  function run10(res, o = {}) {
    if (CUR) CUR.end(true); const S = R.swords, k = K(), Lx = window.__slice; if (!Lx || !Lx.renderer || !Lx.THREE || !k) return null; const THREE = Lx.THREE, pl = plan10(res);
    const sc = mkScene(THREE), kits = res.map((r) => kit1(THREE, sc.U0, S.get(r.id))); if (kits.some((z) => !z)) return null;
    const BLm = Math.max(...kits.map((z) => z.BL)), GX = 0.2, cells = kits.map((z, i) => { const col = i % 5, row = Math.floor(i / 5); return [(row ? -1 : 1) * (BLm / 2 + 0.05), (col - 2) * GX]; });
    kits.forEach((z, i) => { z.root.position.set(cells[i][0], 0, cells[i][1]); z.st.blade.visible = false; sc.scene.add(z.root); });
    const gap = 0.066, rk = rack(THREE, sc.U0, 10, gap); rk.visible = false; sc.scene.add(rk);
    const sh = shell(o), { el, x, w, h, skip } = sh, all = k.$('button', 'all', '全部開ける'); el.appendChild(all);
    const st = res.map(() => ({ q: -1, t0: -1, lid: 0, bag: 0, draw: 0, done: false }));   // q：開く順（並んだ番号）
    let done = false, raf = 0, listEl = null, order = [], mode = 'wait', cur = -1, curT = 0, nextLo = 0, auto = false, tRack = -1; const played = {}, once = (key, fn) => { if (played[key]) return; played[key] = 1; if (!sh.skipped) fn(); };
    const isHi = (i) => res[i].tier >= 2, durHi = (i) => (res[i].tier >= 3 ? 2.5 : 1.7) * pl.kH;
    const enqueue = (i) => { if (st[i].q >= 0) return; st[i].q = order.length; order.push(i); };
    const openAll = () => { auto = true; [...res.keys()].filter((i) => !isHi(i)).forEach(enqueue); [...res.keys()].filter(isHi).sort((a, b) => res[a].tier - res[b].tier).forEach(enqueue); all.classList.remove('on'); };   // 低い段から、最後に高い段（最高の段が締め）
    all.addEventListener('click', (e) => { e.stopPropagation(); openAll(); });
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (mode !== 'wait' && mode !== 'open') return;
      let best = -1, bd = 1e9; kits.forEach((z, i) => { const c = px(THREE, sc.cam, new THREE.Vector3(cells[i][0], 0.05, cells[i][1]), w, h), d = Math.hypot(c[0] - e.clientX, (c[1] - e.clientY) * 0.35); if (d < bd) { bd = d; best = i; } }); if (best >= 0 && bd < 60) enqueue(best); });
    const finish = () => { sh.skipped = true; st.forEach((z) => { z.lid = z.bag = z.draw = 1; z.done = true; }); mode = 'rack'; tRack = -10; };
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); finish(); });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); sh.restore(); k.freeSt([{ scene: sc.scene, rt: sc.rt, blit: sc.blit, blitS: sc.blitS }]); CUR = null; if (!quiet && o.after) o.after(); };
    const refundAll = res.reduce((a, r) => a + (r.refund || 0), 0);
    const list = () => { listEl = k.$('div', 'res list'); const rows = res.map((r) => { const sw = S.get(r.id), T = S.TIERS[sw.tier]; return `<div class="row"><i style="background:${T.ui}"></i><span class="nm">${sw.name}</span><span class="tn" style="color:${T.ui}">${T.name}</span><span class="mk ${r.isNew ? 'new' : r.refund ? 'cap' : 'up'}" style="--c:${T.ui}"></span><span class="st">${k.stTxt(r)}</span></div>`; }).join('');
      const nN = res.filter((r) => r.isNew).length, nC = res.filter((r) => !r.isNew && r.refund).length, nU = res.length - nN - nC, gain = res.reduce((a, r) => a + (r.isNew || r.refund ? 0 : r.up === 'kas' ? S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, r.togi, Math.max(0, r.kasane - 1)) : S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, Math.max(0, r.togi - 1), r.kasane)), 0);
      const sum = `<div class="sum">${nN ? `<span><span class="mk new" style="--c:#efe9df"></span>${nN}</span>` : ''}${nU ? `<span><span class="mk up"></span>${nU}<small>威力 ＋${gain}</small></span>` : ''}${nC ? `<span><span class="mk cap"></span>${nC}<small>＋${refundAll}</small></span>` : ''}</div>`;
      listEl.innerHTML = `<div class="tr">10連</div>${sum}<div class="rows">${rows}</div>`; const bar = k.$('div', 'bar'); listEl.appendChild(bar);
      const back = k.$('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (!o.demo && R.forge && R.meta && R.meta.tama() >= R.forge.RULE.ten) { const a = k.$('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(10, o.after); }); bar.appendChild(a); }
      el.appendChild(listEl); requestAnimationFrame(() => listEl.classList.add('on')); skip.style.display = 'none'; all.remove(); };
    const camGrid = () => [[0.0, 5.0, 1.15], [0.0, 0, 0.0], [1, 0, 0]];
    const camBoxI = (i) => { const D = kits[i].BL * 1.95, c = cells[i]; return [[c[0] + 0.02, D * 0.95, c[1] + D * 0.2], [c[0], 0, c[1]], [1, 0, 0]]; };
    const frame = () => { if (done) return; const [t, d] = sh.dt();
      try {
        if (mode === 'wait' && t >= pl.tGrid + 0.5) { mode = 'open'; all.classList.add('on'); }
        if (mode === 'open' && !auto && order.length === 0 && t >= pl.tAuto) openAll();
        // 開く：低い段は並べて（0.32 秒ずらし）、高い段は 1 つずつ寄って
        if (mode === 'open') { if (cur < 0) { const pend = order.filter((i) => st[i].t0 < 0), lowsBusy = st.some((z, i) => !isHi(i) && z.t0 >= 0 && !z.done), f0 = pend[0], nx = f0 == null ? null : isHi(f0) ? (lowsBusy ? null : f0) : (t >= nextLo ? f0 : null);   /* 高い段は、開いている低い段が終わってから寄る */ if (nx != null) { st[nx].t0 = t; if (isHi(nx)) { cur = nx; curT = t; } else nextLo = t + 0.32; } }
          st.forEach((z, i) => { if (z.t0 < 0 || z.done) return; const a = t - z.t0; if (isHi(i)) { const D = durHi(i), f = a / D; z.lid = clamp((f - 0.12) / 0.16, 0, 1); z.bag = clamp((f - 0.3) / 0.16, 0, 1); z.draw = clamp((f - 0.5) / 0.38, 0, 1); if (f >= 1) { z.done = true; cur = -1; } }
            else { z.lid = clamp(a / 0.22, 0, 1); z.bag = clamp((a - 0.18) / 0.2, 0, 1); z.draw = clamp((a - 0.34) / 0.25, 0, 1); if (a >= 0.6) z.done = true; } });
          if (st.every((z) => z.done)) { mode = 'rack'; tRack = t + 0.35; } }
        // 画：箱ごと
        const U0 = sc.U0; U0.uFade.value = sm(0.6, 1.0, t) * (tRack > 0 ? 1 - 0.85 * clamp(1 - Math.abs(t - (tRack - 0.12)) / 0.2, 0, 1) : 1);
        let hiLight = 0; kits.forEach((z, i) => { const s2 = st[i]; const rl = clamp(s2.lid / 0.35, 0, 1); z.rib.material.uniforms.uA.value = 1 - rl; z.rib.visible = rl < 1;
          const lk = ease(clamp((s2.lid - 0.25) / 0.75, 0, 1)); z.lid.position.set(0, z.BH + 0.007 + 0.06 * lk, lk * 0.24); z.lid.visible = lk < 0.98; const bk = ease(s2.bag); z.bag.position.x = -bk * 0.4; z.bag.material.uniforms.uA.value = 1 - sm(0.3, 1, s2.bag); z.bag.visible = s2.lid > 0.25 && s2.bag < 1;
          const dk = ease(s2.draw); z.saya.position.x = dk * (z.L + 0.12); const inside = s2.bag > 0.15; z.saya.visible = inside && dk < 0.98; z.st.blade.visible = inside && s2.draw > 0; z.tsuka.visible = inside; z.hab.visible = inside;   /* 見えない物は描かない（袋の下・鞘の中） */
          const U = z.U; U.uHeat.value = 0; U.uScale.value = 0; U.uTime.value = t; U.uHead.value = s2.draw > 0 && s2.draw < 1 ? 1 - dk + 0.06 : -1; U.uHamA.value = s2.draw > 0 && s2.draw < 1 ? (res[i].tier >= 3 ? 1.5 : 1.0) : 0;
          const e4 = res[i].tier >= 4 ? k.elemOf(z.s) : null; U.uFlash.value = e4 && s2.draw > 0 && s2.draw < 1 ? 0.55 * Math.sin(Math.PI * dk) : 0; if (e4) U.uFlashCol.value.set(...ELEMC[e4]);
          if (i === cur && res[i].tier >= 3) hiLight = Math.max(hiLight, sm(0.2, 0.9, s2.bag)); });
        U0.uSpotK.value = 1.0 + 0.7 * hiLight; U0.uWarm.value = 0.35 + 0.4 * hiLight;
        // カメラ：全体（上から）→ 高い段はその箱へ寄る → 刀掛け
        if (mode === 'rack' && t >= tRack - 0.05) { kits.forEach((z, i) => { if (z.box.visible) { z.box.visible = false; z.box.remove(z.sw); sc.scene.add(z.sw); } z.sw.rotation.set(0, 0, Math.PI / 2); z.sw.position.set((i - 4.5) * gap, 0.08 + 0.3 * z.L, 0.0); z.saya.visible = false; z.st.blade.visible = true; z.U.uHamA.value = 0; z.U.uFlash.value = 0; });
          rk.visible = true; rk.position.set(0, 0, -0.06); const H2 = Math.max(...kits.map((z) => z.L)) * 1.3 + 0.12, Wd = 9 * gap + 0.36, D = Math.max(H2 * 1.75, Wd / 2 / (Math.tan(16 * Math.PI / 180) * sc.cam.aspect) * 1.04); look(sc.cam, [0, H2 * 0.5, D], [0, H2 * 0.5, 0]); U0.uSpot.value.set(0, H2 + 0.9, 1.0); U0.uSpotR.value = 1.1; U0.uSpotK.value = 1.0; }
        else { const G = camGrid(); let cp = G[0], cl = G[1]; if (cur >= 0) { const B2 = camBoxI(cur), a = t - curT, D = durHi(cur), e = sm(0, 0.35, a) * (1 - sm(D - 0.3, D, a)); cp = lerp3(G[0], B2[0], e); cl = lerp3(G[1], B2[1], e); U0.uSpot.value.set(cells[cur][0] * e, 1.6, cells[cur][1] * e); U0.uSpotR.value = 1.6 - 1.0 * e; }
          else { U0.uSpot.value.set(0, 1.8, 0); U0.uSpotR.value = 1.6; } look(sc.cam, cp, cl, G[2]); }
        draw(sc);
        x.clearRect(0, 0, w, h); vign(x, w, h, 0.7); shoji(x, w, h, t + 0.3, null, 1 - sm(0.55, 0.85, t));
        if (mode === 'open' && !order.length) { const a = sm(pl.tGrid + 0.5, pl.tGrid + 0.8, t); const c = px(THREE, sc.cam, new THREE.Vector3(cells[2][0], 0.09, cells[2][1]), w, h); hint(x, c[0], c[1], 0, 0, t, a * 0.8); }
        if (mode === 'rack' && t >= tRack) { const KM = S.KAS_MAX || 0; res.forEach((r, i) => { const z = kits[i], top = px(THREE, sc.cam, new THREE.Vector3((i - 4.5) * gap, 0.08 + 1.3 * z.L + 0.05, 0), w, h), a = sm(tRack, tRack + 0.3, t);   // 刀掛けの上：初入手は輪、かぶりは重ねの灯り（縦に 4 つ）、上限は粒
          x.save(); x.globalAlpha = a; if (r.isNew) { x.strokeStyle = k.rgbaHex(S.TIERS[r.tier].ui, 0.95); x.lineWidth = 2; x.beginPath(); x.arc(top[0], top[1], 7, 0, Math.PI * 2); x.stroke(); }
          else if (r.refund) k.nugget(x, top[0], top[1], 6, 0.3);
          else for (let j = 0; j < KM; j++) { const Y = top[1] - j * 9, on = j < (r.kasane != null ? r.kasane : KM); x.save(); x.translate(top[0], Y); x.rotate(Math.PI / 4); if (on) { x.fillStyle = '#ffd27a'; x.fillRect(-3, -3, 6, 6); } x.strokeStyle = on ? '#ffe6b0' : 'rgba(255,214,140,0.45)'; x.lineWidth = 1; x.strokeRect(-3, -3, 6, 6); x.restore(); }
          x.restore(); }); }
        // 音
        [0.18, 0.46].forEach((v, i) => { if (t + 0.3 >= v + 0.3 && t >= v) once('h' + i, () => k.sfx('blocked', { rate: 0.64, gain: 0.4 })); });
        st.forEach((z, i) => { if (z.lid > 0) once('l' + i, () => k.sfx('tap', { rate: 1.1 + 0.03 * (i % 4), gain: 0.5 })); if (z.draw > 0) once('d' + i, () => { if (isHi(i) && res[i].tier < 4) k.sfx('koiguchi', { gain: 0.8 }); }); if (z.draw >= 0.95) once('g' + i, () => { if (isHi(i)) k.sfx('glint', { rate: 1.15 - 0.08 * res[i].tier, gain: 0.7 + 0.1 * res[i].tier }); }); });
        if (mode === 'rack' && t >= tRack) once('rack', () => k.sfx('koiguchi', { gain: 0.8 }));
        if (mode === 'rack' && t >= tRack + 0.6 && !listEl) list();
      } catch (e) { console.error('[納め 10 連]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now: sh.now, osame: true, st: kits[0] && kits[0].st, sts: kits.map((z) => z.st) }; return CUR;
  }

  R.forgeOsame = { run, run10, plan1, plan10, cur: () => CUR, _clock: null };
})();
