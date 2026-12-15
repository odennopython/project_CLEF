// forge_osame.js（GA、docs/146）：鍛冶の演出「納め」（docs/144 §3 案 B、オーナーの決定 2026-12-11）。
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
  // 音：docs/111 の決まり（音の変更はオーナーが聞くまで既定にしない）。納めの音は ?osnd=1 の時だけ鳴らす。既定は無音（新しい効果音は足さない）
  const SND = (() => { try { return new URLSearchParams(location.search).get('osnd') === '1'; } catch (e) { return false; } })(), sfx = (k, n, o) => { if (SND) k.sfx(n, o); };   /* 自分を呼ばない（前は ?osnd=1 で止まらなかった） */
  const LX = () => (R.forgeLux && R.forgeLux.ON ? R.forgeLux : null);   // 高級化（docs/146 §10）。?lux=0 で前の見た目
  let CUR = null;

  // ───────────────────────── 段の兆し（結果どおりにだけ） ─────────────────────────
  const RIB = ['#e8e0cf', '#e8e0cf', '#5b3c7e', '#5b3c7e', '#5b3c7e'];   // 真田紐：白＝侍刀・名刀、紫＝宝刀以上（10 連は先に全部見える）
  const CLOTH = [{ a: '#1d2a44', b: '#24324f', pat: 0 }, { a: '#3b2a1e', b: '#7a5a38', pat: 1 }, { a: '#3e2552', b: '#58376f', pat: 2 }, { a: '#6a1420', b: '#d9b25a', pat: 3 }, { a: '#6a1420', b: '#d9b25a', pat: 3 }];   // 刀袋の布：藍の無地・縞・紫の綾・錦（国宝刀以上）
  const ELEMC = { wind: [0.55, 1.0, 0.9], thunder: [0.6, 0.72, 1.0], fire: [1.0, 0.55, 0.25] };

  // ───────────────────────── 質（木目・織り・漆・光） ─────────────────────────
  const VSL = 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FSL = `uniform float uKind, uPat, uSpotR, uSpotK, uWarm, uFade, uA, uSeed, uLampK; uniform vec3 uColA, uColB, uSpot, uLamp0, uLamp1, uTint; uniform vec2 uAim; varying vec3 vP, vN, vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.3) * 0.15; }
    void main(){ int k = int(uKind + 0.5); vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
      vec3 alb = uColA; float spec = 0.04, shin = 16.0, sheen = 0.0;
      if (k == 0) {   // 畳：藺草の目（細い畝）と、縁（黒い布の帯）
        float row = fract(vP.x * 95.0), weave = 0.75 + 0.25 * smoothstep(0.1, 0.5, abs(row - 0.5) * 2.0); float g = fb(vec2(vP.x * 40.0, vP.z * 3.0));
        alb = mix(vec3(0.085, 0.082, 0.05), vec3(0.125, 0.11, 0.065), g) * weave; vec2 tl = vec2(mod(vP.x + 0.45, 0.9), mod(vP.z + 0.9, 1.8)); float edge = step(tl.x, 0.035) + step(0.865, tl.x);
        alb = mix(alb, vec3(0.025, 0.025, 0.03) + 0.02 * vn(vP.xz * 300.0), clamp(edge, 0.0, 1.0)); spec = 0.06; shin = 10.0; }
      else if (k == 1 || k == 2) {   // 桐：柾目（長さの向きの細い線）、淡い銀を帯びた白茶。内側（2）は少し明るく無垢
        float c = vP.z + vP.y, q = c * 330.0 + fb(vec2(vP.x * 1.4, c * 5.0)) * 7.0, fw = fwidth(q); float line = (pow(0.5 + 0.5 * sin(q), 6.0) * 0.16 + smoothstep(0.58, 0.72, fb(vec2(vP.x * 0.9, c * 70.0))) * 0.14) * clamp(1.4 - fw * 0.35, 0.0, 1.0);   /* 柾目：細くまっすぐな線（遠いと薄く＝ちらつかない） */
        alb = mix(uColA, uColB, 0.35 + 0.4 * fb(vec2(vP.x * 0.8, c * 9.0))) * (1.0 - line) * (k == 2 ? 0.82 : 1.0); spec = 0.07; shin = 22.0; sheen = 0.06; }
      else if (k == 3) {   // 布：織り目。uPat 0 無地／1 縞／2 綾（斜め）／3 錦（金糸の菱の文様）
        N = normalize(N + vec3(0.0, 0.0, 0.0) + normalize(vec3(sin(vP.x * 46.0 + sin(vP.x * 13.0) * 2.0), 0.0, 0.0)) * 0.12 * sin(vP.x * 23.0));   /* 布の皺（長さの向きに緩い波） */
        vec2 q = vec2(vP.x, vP.z + vP.y) * 260.0; float wv = 0.85 + 0.15 * (step(0.5, fract(q.x)) * 0.5 + step(0.5, fract(q.y)) * 0.5);
        alb = uColA * wv; float p = uPat;
        if (p > 0.5 && p < 1.5) alb = mix(uColA, uColB, step(0.5, fract((vP.z + vP.y) * 26.0))) * wv;
        if (p > 1.5 && p < 2.5) alb = mix(uColA, uColB, 0.5 + 0.5 * sin((vP.x * 60.0 + (vP.z + vP.y) * 60.0))) * wv;
        if (p > 2.5) { vec2 m = vec2(vP.x * 22.0, (vP.z + vP.y) * 22.0); vec2 c = abs(fract(m + 0.5 * floor(m.y)) - 0.5); float dia = step(abs(c.x) + abs(c.y), 0.3) - step(abs(c.x) + abs(c.y), 0.2); float dot2 = step(length(c), 0.07);
          float gold = clamp(dia + dot2, 0.0, 1.0); alb = mix(uColA * wv, uColB, gold); sheen = gold * 0.5; spec = 0.08 + gold * 0.35; shin = 30.0; } }
      else if (k == 4) {   // 白鞘：朴の木。きめ細かく、ほぼ無地のクリーム
        float gr = fb(vec2(vP.x * 3.5, (vP.y + vP.z) * 120.0 + fb(vP.xy * vec2(2.0, 6.0)) * 3.0)); float ln = smoothstep(0.58, 0.66, gr) * 0.38; alb = mix(uColA, uColB, gr) * (1.0 - ln); spec = 0.09; shin = 26.0; sheen = 0.05; }   /* 朴の柾目を読めるように */
      else if (k == 5) {   // 黒漆：深い黒に赤みの奥行き、強い照り
        alb = vec3(0.006, 0.005, 0.005) + vec3(0.004, 0.001, 0.0) * fb(vP.xy * 30.0); spec = 0.45; shin = 220.0; sheen = 0.05; }
      else if (k == 6) {   // 柄巻：組紐の菱（紺）の間から鮫皮（白）がのぞく
        vec2 m = vec2(vP.x * 38.0, (vP.y + vP.z) * 38.0); vec2 c = abs(fract(m) - 0.5); float dia = step(abs(c.x) + abs(c.y), 0.32);
        alb = mix(vec3(0.03, 0.035, 0.07) * (0.8 + 0.4 * vn(m * 6.0)), vec3(0.75, 0.72, 0.64) * (0.8 + 0.3 * vn(m * 18.0)), dia); spec = 0.1; shin = 18.0; }
      else if (k == 7) {   // 真田紐：平たい組紐（細かい山形の織り）
        float hb = abs(fract(vP.x * 160.0 + abs(fract((vP.z + vP.y) * 120.0) - 0.5)) - 0.5); alb = uColA * (0.78 + 0.3 * smoothstep(0.1, 0.4, hb)); spec = 0.08; shin = 14.0; sheen = 0.15; }
      else if (k == 8) {   // 金（鎺・鍔の縁）：落ち着いた古い金
        alb = vec3(0.55, 0.40, 0.16) * (0.85 + 0.3 * vn(vP.xy * 200.0)); spec = 1.0; shin = 60.0; }
      vec3 L = normalize(uSpot - vW), H = normalize(L + V); float r = length(vW.xz - uAim), cone = exp(-r * r / (uSpotR * uSpotR)) * uSpotK;
      float dif = max(dot(N, L), 0.0), sp = pow(max(dot(N, H), 0.0), shin) * spec, rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * sheen;
      vec3 warm = mix(vec3(1.0), vec3(1.06, 0.97, 0.86), uWarm) * uTint;
      vec3 col = alb * (0.012 + cone * (0.1 + 0.9 * dif)) * warm + (sp + rim * 0.4) * cone * vec3(1.0, 0.95, 0.86) * warm;
      if (uLampK > 0.0) { vec3 lc = vec3(1.0, 0.6, 0.28); for (int i = 0; i < 2; i++) { vec3 dl = (i == 0 ? uLamp0 : uLamp1) - vW; float dd = dot(dl, dl); vec3 Ll = dl * inversesqrt(dd); float at = uLampK / (1.0 + dd * 5.0);   /* 灯明（燭台の炎）：暖かい点の光が二つ */
        col += (alb * max(dot(N, Ll), 0.0) + spec * pow(max(dot(N, normalize(Ll + V)), 0.0), shin) * 0.6) * at * lc; if (k == 5 || k == 8) col += lc * pow(max(dot(reflect(-V, N), Ll), 0.0), 160.0) * at * 1.6; } }
      if (k == 5 || k == 8) { vec3 Rf = reflect(-V, N); col += vec3(1.0, 0.94, 0.85) * pow(max(dot(Rf, L), 0.0), 260.0) * 3.0 * cone * (k == 5 ? 1.0 : 0.6); }   /* 一点の光の映り込み（黒漆・金） */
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
      uSpot: U0.uSpot, uAim: U0.uAim, uSpotR: U0.uSpotR, uSpotK: U0.uSpotK, uWarm: U0.uWarm, uFade: U0.uFade, uLamp0: U0.uLamp0, uLamp1: U0.uLamp1, uLampK: U0.uLampK, uTint: U0.uTint };
    return new THREE.ShaderMaterial({ uniforms: u, vertexShader: VSL, fragmentShader: FSL, side: THREE.DoubleSide, transparent: !!o.tr, depthWrite: !o.tr }); }

  // 1 振り分の物：桐箱（身・蓋・紐）、刀袋、白鞘（柄・鞘）と鎺、刀身（forge_show の刀身と同じ質）。sg：刀の姿
  function kit1(THREE, U0, s, o = {}) {
    const S = R.swords, F = R.forgeShow, st = F.stage(s); if (!st) return null;
    st.scene.remove(st.blade); st.anv.geometry.dispose(); st.anv.material.dispose(); if (st.ham) st.ham.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
    const B = st.B, L = B.len, tier = s.tier, BL = L + 0.44, BW = 0.15, BH = 0.085, T = 0.012, root = new THREE.Group(), box = new THREE.Group(), cl = CLOTH[tier];
    const wA = LX() ? '#cdb58a' : '#ecd5a8', wB = LX() ? '#a88a60' : '#cfae7e';   /* 高級化：白木を一段落とし、灯明の照り返しで木目が浮くように */   /* 桐：温かく明るく（畳は暗く）。統括の差し戻し */
    // 箱の身（底と 4 つの壁を 1 つの形に）
    const lx = LX(), body = new THREE.Mesh(lx ? merge(THREE, lx.boxBody(THREE, BL, BW, BH, T).map((g) => [g, new THREE.Matrix4()])) : merge(THREE, [[new THREE.BoxGeometry(BL, T, BW), M4(THREE, 0, T / 2, 0)], [new THREE.BoxGeometry(BL, BH, T), M4(THREE, 0, BH / 2, BW / 2 - T / 2)], [new THREE.BoxGeometry(BL, BH, T), M4(THREE, 0, BH / 2, -BW / 2 + T / 2)],
      [new THREE.BoxGeometry(T, BH, BW), M4(THREE, BL / 2 - T / 2, BH / 2, 0)], [new THREE.BoxGeometry(T, BH, BW), M4(THREE, -BL / 2 + T / 2, BH / 2, 0)]]), matF(THREE, U0, 1, { a: wA, b: wB }));   /* 高級化：角の丸い身（押し出し） */
    const lid = new THREE.Mesh(lx ? lx.boxLid(THREE, BL + 0.008, BW + 0.008, 0.022) : new THREE.BoxGeometry(BL + 0.008, 0.022, BW + 0.008), matF(THREE, U0, 1, { a: wA, b: wB })); lid.position.y = BH + 0.011;   /* 蓋は厚み 22mm（縁が立体に見える） */
    // 真田紐：蓋の上を縦に 1 本、横に 2 本。真ん中で結ぶ（蝶結び＝平たい輪 2 つ）
    const rw = 0.011, rt = 0.003, yT = BH + 0.024, parts = [[new THREE.BoxGeometry(BL + 0.012, rt, rw), M4(THREE, 0, yT, 0)]];
    for (const x of [-BL * 0.27, BL * 0.27]) { parts.push([new THREE.BoxGeometry(rw, rt, BW + 0.012), M4(THREE, x, yT, 0)], [new THREE.BoxGeometry(rw, BH + 0.02, rt), M4(THREE, x, BH / 2 + 0.005, BW / 2 + 0.006)], [new THREE.BoxGeometry(rw, BH + 0.02, rt), M4(THREE, x, BH / 2 + 0.005, -BW / 2 - 0.006)]); }
    for (const sd of [-1, 1]) parts.push([new THREE.TorusGeometry(0.018, 0.004, 6, 14), M4(THREE, sd * 0.019, yT + 0.004, 0, Math.PI / 2, 0, sd * 0.25, 1, 0.55, 1)]);
    parts.push([new THREE.BoxGeometry(0.014, 0.008, 0.016), M4(THREE, 0, yT + 0.004, 0)], [new THREE.BoxGeometry(0.008, 0.003, 0.05), M4(THREE, 0.006, yT + 0.002, 0.03, 0, 0.5, 0)], [new THREE.BoxGeometry(0.008, 0.003, 0.05), M4(THREE, -0.006, yT + 0.002, 0.034, 0, -0.4, 0)]);
    const rib = new THREE.Mesh(merge(THREE, parts), matF(THREE, U0, 7, { a: (lx ? lx.RIB : RIB)[tier], tr: true }));
    let glow = null; if (lx && tier >= 3) { const tg = [[new THREE.CylinderGeometry(0.0032, 0.0032, 0.034, 6), M4(THREE, -0.004, yT + 0.005, 0.022, Math.PI / 2, 0, 0)], [new THREE.CylinderGeometry(0.0035, 0.011, 0.036, 10), M4(THREE, -0.006, yT + 0.007, 0.054, Math.PI / 2, 0, 0)]]; rib.add(new THREE.Mesh(merge(THREE, tg), matF(THREE, U0, 8)));   /* 国宝刀以上：結びに金の房 */
      const e4 = tier >= 4 ? K().elemOf(s) : null; glow = lx.seam(THREE, BL + 0.008, BW + 0.008, BH + 0.003, e4 ? ELEMC[e4] : [1.0, 0.74, 0.36]); box.add(glow); }   /* 蓋の合わせ目から漏れる光（開ける前の兆し） */
    box.add(body, lid, rib);
    // 中身：刀身・白鞘・鎺を 1 つの群れに（箱の中では刃を上に寝かせる＝面が上を向く）
    const sw = new THREE.Group(); sw.add(st.blade);
    const tsuka = new THREE.Mesh(sweep(THREE, B, -0.3, -0.007, 0.014, 0.008, 10, null, [true, false]), matF(THREE, U0, 4, { a: '#cdbf98', b: '#a99a70' }));
    const saya = new THREE.Mesh(sweep(THREE, B, -0.004, 1.03, 0.0135, 0.0095, 44, null, [false, true]), matF(THREE, U0, 4, { a: '#cdbf98', b: '#a99a70' }));
    const hab = new THREE.Mesh(sweep(THREE, B, -0.003, 0.035, 0.0085, 0.003, 2, null, [false, false]), matF(THREE, U0, 8)); const seam = new THREE.Mesh(sweep(THREE, B, -0.0075, -0.0035, 0.0125, 0.0085, 1, null, [false, false]), matF(THREE, U0, 5)); sw.add(tsuka, saya, hab, seam);   /* 鯉口の線：柄と鞘の合わせ目（暗い細い帯） */
    sw.rotation.set(-Math.PI / 2, 0, 0); sw.position.set(-L / 2 + 0.13, BH * 0.62, 0.012);
    // 刀袋：中身を包む、ふくらんだ長い袋（錦などの布）
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, L + 0.3, 4, 12), matF(THREE, U0, 3, { a: cl.a, b: cl.b, pat: cl.pat, tr: true })); bag.rotation.z = Math.PI / 2; bag.scale.set(0.9, 1, 2.2); bag.position.set(0.0, BH * 0.52, 0.0);
    box.add(sw, bag); root.add(box); const shd = shadowQ(THREE, BL + 0.16, BW + 0.24, 0.8); shd.position.set(0.08, 0.002, -0.1); root.add(shd);   /* 箱が畳に落とす影（光は左前の上から） */
    return { st, root, box, body, lid, rib, glow, bag, sw, saya, tsuka, hab, seam, shd, L, BL, BW, BH, s, tier, U: st.U, B };
  }
  // 拵え（刀掛けで刀身と並べる）：黒漆の鞘、柄巻の柄、鍔
  function koshirae(THREE, U0, k) {
    const g = new THREE.Group(), B = k.B;
    g.add(new THREE.Mesh(sweep(THREE, B, 0.0, 1.04, 0.014, 0.01, 40, null, [false, true]), matF(THREE, U0, 5)), new THREE.Mesh(sweep(THREE, B, -0.3, -0.02, 0.015, 0.008, 10, null, [true, false]), matF(THREE, U0, 6)));
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 28), matF(THREE, U0, 8)); const a0 = B.at(0, 0), e0 = B.at(0, 1); tb.position.set(-0.012, (a0[1] + e0[1]) / 2, 0); tb.rotation.z = Math.PI / 2; g.add(tb);
    return g; }
  // 柔らかい影（四角の縁がぼける）：畳の上に置く
  function shadowQ(THREE, w, d, a) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: a } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA; varying vec2 vU; void main(){ vec2 q = abs(vU - 0.5) * 2.0; float k = (1.0 - smoothstep(0.78, 1.0, q.x)) * (1.0 - smoothstep(0.55, 1.0, q.y)); gl_FragColor = vec4(0.0, 0.0, 0.0, uA * k); }' }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m; }
  // 横に掛ける刀掛け（黒漆）：左右の板（上が反る）と、各段の腕。ys：段の高さ、span：腕の間
  function rackH(THREE, U0, ys, span) {
    const top = Math.max(...ys) + 0.09, parts = [[new THREE.BoxGeometry(span + 0.22, 0.04, 0.26), M4(THREE, 0, 0.02, 0)]];
    for (const sd of [-1, 1]) { const x = sd * span / 2; parts.push([new THREE.BoxGeometry(0.03, top, 0.16), M4(THREE, x, top / 2 + 0.03, -0.02)], [new THREE.BoxGeometry(0.03, 0.022, 0.2), M4(THREE, x, top + 0.035, -0.02, 0, 0, sd * 0.06)]);   /* 板と、反った笠 */
      for (const y of ys) parts.push([new THREE.BoxGeometry(0.026, 0.024, 0.1), M4(THREE, x, y - 0.012, 0.09)], [new THREE.BoxGeometry(0.026, 0.03, 0.012), M4(THREE, x, y + 0.006, 0.135)]); }   /* 腕と、先の爪（刀が落ちない） */
    return new THREE.Mesh(merge(THREE, parts), matF(THREE, U0, 5)); }
  // 刀を横に掛ける位置：棟（v=0）の 2 点（鎺の近く・物打ちの手前）が腕に乗るように。刃を上（rotation.x＝π）にして掛ける
  function hang(B, yArm, xc) { const p1 = B.at(0.04, 0), p2 = B.at(0.7, 0); return { x: xc - (p1[0] + p2[0]) / 2, y: yArm + (p1[1] + p2[1]) / 2, span: p2[0] - p1[0] }; }

  // ───────────────────────── 描く（深度付きの描き先に描いて、画面へ写す） ─────────────────────────
  function mkScene(THREE) {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 390 / 844, 0.02, 30);
    const U0 = { uAim: { value: new THREE.Vector2(0, 0) }, uSpot: { value: new THREE.Vector3(0, 1.8, 0.25) }, uSpotR: { value: 0.75 }, uSpotK: { value: 1.0 }, uWarm: { value: 0.4 }, uFade: { value: 0 }, uLamp0: { value: new THREE.Vector3(0, 0.7, 0.8) }, uLamp1: { value: new THREE.Vector3(0, 0.7, -0.8) }, uLampK: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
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
    let off = 0; const now = () => (R.forgeOsame._clock != null ? R.forgeOsame._clock : (performance.now() - t0) / 1000 + off);
    const dt = () => { const t = now(), d = last == null ? 0 : clamp(t - last, 0, 0.1); last = t; return [t, d]; };
    return { el, fx, x, skip, w, h, now, dt, jump: (sec) => { if (sec > 0) off += sec; }, Lx, hidden, tick0, restore: () => { Lx.tick = tick0; for (const [c, v] of hidden) c.style.visibility = v; el.remove(); } }; }
  let cssOn = false; function cssO() { if (cssOn) return; cssOn = true; const e = document.createElement('style'); e.textContent = `
    .kz-osm .all{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 28px);min-width:160px;height:44px;border:1px solid rgba(239,233,223,.4);border-radius:22px;background:rgba(10,7,6,.55);color:#efe9df;font:500 14px/1 var(--f-got,system-ui);letter-spacing:.2em;opacity:0;transition:opacity .4s}
    .kz-osm .all{pointer-events:none}.kz-osm .all.on{opacity:1;pointer-events:auto}`; document.head.appendChild(e); }
  function vign(x, w, h, a) { const g = x.createRadialGradient(w / 2, h * 0.46, h * 0.18, w / 2, h * 0.46, h * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }   /* 周りを暗く（一点の光の外） */
  // つなぎ（V2）：最後の一打の白い明滅を、そのまま次の場の灯りへ溶かす（黒へ落とさない）。丸いにじみだけ
  function bridge(x, w, h, t, TB) { const a = sm(TB - 0.2, TB - 0.02, t) * (1 - sm(TB + 0.02, TB + 1.0, t)); if (a <= 0) return; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, h * 0.6); g.addColorStop(0, `rgba(255,214,160,${0.42 * a})`); g.addColorStop(0.6, `rgba(255,170,100,${0.16 * a})`); g.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }
  // 触れる所の合図（文字なし）：指の点と、なぞる向き
  function hint(x, X, Y, dx, dy, t, a) { if (a <= 0) return; const p = (t % 1.2) / 1.2, e = ease(p); x.save(); x.globalAlpha = a * (1 - p * 0.6); x.strokeStyle = 'rgba(255,244,220,0.85)'; x.lineWidth = 1.4; x.beginPath(); x.arc(X + dx * e, Y + dy * e, 12, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(255,244,220,0.9)'; x.beginPath(); x.arc(X + dx * e, Y + dy * e, 3.2, 0, Math.PI * 2); x.fill(); x.globalAlpha = a * 0.35; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + dx * e, Y + dy * e); x.stroke(); x.restore(); }
  // 障子越しの鍛冶（B1）：紙の向こうに炉の火（ゆらぐ）、鍛冶の腕が肩から振り下ろす影（揺れてにじむ）、打つたびに火花が紙越しににじむ。≤1 秒
  //   影と火花は小さい板に描いて引き伸ばす（＝ぼける。どの端末でも同じに効く）
  let SJ = null; function sjInit(w, h) { if (SJ && SJ.w === w && SJ.h === h) return SJ; const mk = (cw, ch) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
    const tex = mk(Math.round(w / 2), Math.round(h / 2)), tx = tex.getContext('2d'); for (let i = 0; i < 2600; i++) { const r = K().hr(i, 11), q = K().hr(i, 13); tx.fillStyle = `rgba(60,36,18,${0.05 + 0.1 * K().hr(i, 17)})`; tx.fillRect(r * tex.width, q * tex.height, 1, 1); }
    tx.strokeStyle = 'rgba(90,60,30,0.07)'; tx.lineWidth = 0.6; for (let i = 0; i < 90; i++) { const X = K().hr(i, 19) * tex.width, Y = K().hr(i, 23) * tex.height, an = K().hr(i, 29) * 6.28, l = 6 + 18 * K().hr(i, 31); tx.beginPath(); tx.moveTo(X, Y); tx.quadraticCurveTo(X + Math.cos(an + 0.6) * l * 0.5, Y + Math.sin(an + 0.6) * l * 0.5, X + Math.cos(an) * l, Y + Math.sin(an) * l); tx.stroke(); }   /* 和紙の繊維 */
    SJ = { w, h, tex, sil: mk(Math.round(w / 7), Math.round(h / 7)), spk: mk(Math.round(w / 3), Math.round(h / 3)) }; return SJ; }
  function shoji(x, w, h, t, T, a, hits0) { if (a <= 0) return; const J = sjInit(w, h); x.save(); x.globalAlpha = a; x.fillStyle = '#0b0705'; x.fillRect(0, 0, w, h);
    const hits = hits0 || [0.18, 0.46, 0.74], li = hits.filter((v) => v <= t).length, since = li ? t - hits[li - 1] : 9, flare = Math.exp(-since * 8), fl = 0.86 + 0.08 * Math.sin(t * 31) + 0.06 * Math.sin(t * 47 + 1.3);   /* 炉の火のゆらぎ */
    const X0 = w * 0.06, Y0 = h * 0.17, PW = w * 0.88, PH = h * 0.66, fX = w * 0.4, fY = h * 0.66;
    x.save(); x.beginPath(); x.rect(X0, Y0, PW, PH); x.clip();
    const g = x.createRadialGradient(fX, fY, 0, fX, fY, h * 0.5 * fl); g.addColorStop(0, `rgba(255,${172 + 40 * flare | 0},96,${(0.78 + 0.2 * flare) * fl})`); g.addColorStop(0.45, `rgba(214,112,46,${0.45 * fl})`); g.addColorStop(1, 'rgba(70,26,8,0.25)'); x.fillStyle = '#2a1a10'; x.fillRect(X0, Y0, PW, PH); x.fillStyle = g; x.fillRect(X0, Y0, PW, PH);
    x.drawImage(J.tex, X0, Y0, PW, PH);
    // 影：鍛冶（座って、肩から腕を振る）と金床。光が揺れると影も揺れる（大きさ・位置）
    const upOf = (tt) => { const n = hits.find((v) => v > tt + 1e-4), pv = [...hits].reverse().find((v) => v <= tt + 1e-4), rise = pv == null ? 1 : sm(0.03, 0.2, tt - pv); return Math.min(rise, n != null ? clamp((n - tt) / 0.12, 0, 1) : 1); }   /* 打った後にゆっくり振り上げ、打つ前に速く振り下ろす */, sx = J.sil.width / w, sy = J.sil.height / h, sc = 1 + 0.025 * Math.sin(t * 23) + 0.015 * Math.sin(t * 37);
    const S2 = J.sil.getContext('2d'); S2.setTransform(1, 0, 0, 1, 0, 0); S2.clearRect(0, 0, J.sil.width, J.sil.height); S2.setTransform(sx * sc, 0, 0, sy * sc, -fX * sx * (sc - 1), -fY * sy * (sc - 1) + Math.sin(t * 19) * 0.6);
    const sh = [w * 0.66, h * 0.43], arm = (up, al) => { const a1 = 0.6 - 2.5 * ease(up), a2 = a1 + 0.3 - 0.9 * up; S2.globalAlpha = al; S2.strokeStyle = S2.fillStyle = '#000'; S2.lineCap = 'round';
      const e = [sh[0] - Math.cos(a1) * 66, sh[1] + Math.sin(a1) * 66], hd = [e[0] - Math.cos(a2) * 58, e[1] + Math.sin(a2) * 58], tip = [hd[0] - Math.cos(a2) * 58, hd[1] + Math.sin(a2) * 58];
      S2.lineWidth = 22; S2.beginPath(); S2.moveTo(...sh); S2.lineTo(...e); S2.lineTo(...hd); S2.stroke(); S2.lineWidth = 7; S2.beginPath(); S2.moveTo(...hd); S2.lineTo(...tip); S2.stroke();
      S2.save(); S2.translate(...tip); S2.rotate(Math.atan2(Math.sin(a2), -Math.cos(a2)) + Math.PI / 2); S2.fillRect(-20, -12, 40, 24); S2.restore(); };   /* 上腕・前腕・柄・槌の頭 */
    S2.globalAlpha = 1; S2.fillStyle = '#000'; S2.beginPath(); S2.arc(w * 0.7, h * 0.365, 25, 0, Math.PI * 2); S2.fill();
    S2.beginPath(); S2.moveTo(w * 0.6, h * 0.45); S2.quadraticCurveTo(w * 0.7, h * 0.395, w * 0.8, h * 0.44); S2.quadraticCurveTo(w * 0.86, h * 0.55, w * 0.84, h * 0.62); S2.quadraticCurveTo(w * 0.92, h * 0.66, w * 0.9, h * 0.7); S2.lineTo(w * 0.56, h * 0.7); S2.quadraticCurveTo(w * 0.6, h * 0.6, w * 0.6, h * 0.45); S2.fill();   /* 背を丸めて座る胴と、折った脚 */   /* 頭と、座った胴 */
    S2.fillRect(w * 0.22, h * 0.6, w * 0.3, h * 0.035); S2.fillRect(w * 0.31, h * 0.635, w * 0.12, h * 0.08);   /* 金床と台 */
    const u0 = upOf(t); arm(Math.min(1, upOf(t - 0.05) + 0.0), 0.22); arm(Math.min(1, upOf(t - 0.025)), 0.4); arm(u0, 1);   /* 振る腕は、少し前の位置にも薄く残る（動きのぶれ） */
    x.save(); x.globalAlpha = a * (0.62 + 0.12 * fl); x.imageSmoothingEnabled = true; x.drawImage(J.sil, 0, 0, w, h); x.restore();
    // 火花：打った所から飛ぶ。小さい板に描いて引き伸ばし、明るく重ねる（紙越しのにじみ）
    if (since < 0.45) { const P2 = J.spk.getContext('2d'), kx = J.spk.width / w, ky = J.spk.height / h, ip = [w * 0.37, h * 0.595]; P2.setTransform(1, 0, 0, 1, 0, 0); P2.clearRect(0, 0, J.spk.width, J.spk.height); P2.setTransform(kx, 0, 0, ky, 0, 0);
      const gg = P2.createRadialGradient(ip[0], ip[1], 0, ip[0], ip[1], 90); gg.addColorStop(0, `rgba(255,220,150,${0.9 * Math.exp(-since * 10)})`); gg.addColorStop(1, 'rgba(255,140,60,0)'); P2.fillStyle = gg; P2.fillRect(ip[0] - 90, ip[1] - 90, 180, 180);
      for (let i = 0; i < 22; i++) { const an = -Math.PI * (0.05 + 0.9 * K().hr(i + li * 17, 3)), sp = 140 + 260 * K().hr(i + li * 5, 5), d = since * sp, X = ip[0] + Math.cos(an) * d, Y = ip[1] + Math.sin(an) * d + 240 * since * since, al = Math.max(0, 1 - since / (0.25 + 0.2 * K().hr(i, 9)));
        P2.strokeStyle = `rgba(255,${190 + 50 * K().hr(i, 7) | 0},120,${al})`; P2.lineWidth = 3.5; P2.lineCap = 'round'; P2.beginPath(); P2.moveTo(X, Y); P2.lineTo(X - Math.cos(an) * sp * 0.035, Y - (Math.sin(an) * sp + 480 * since) * 0.035); P2.stroke(); }   /* 火花は短い筋（飛ぶ向きに伸びる） */
      x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(J.spk, 0, 0, w, h); x.restore(); }
    x.restore();
    // 障子の組子（木の桟）：太い外枠と細い格子。火の側が少し明るい
    x.strokeStyle = 'rgba(22,13,8,0.95)'; x.lineWidth = 5; for (let i = 0; i <= 4; i++) { const X = X0 + PW * i / 4; x.beginPath(); x.moveTo(X, Y0); x.lineTo(X, Y0 + PH); x.stroke(); } for (let j = 0; j <= 6; j++) { const Y = Y0 + PH * j / 6; x.beginPath(); x.moveTo(X0, Y); x.lineTo(X0 + PW, Y); x.stroke(); }
    x.strokeStyle = `rgba(255,190,120,${0.08 + 0.06 * flare})`; x.lineWidth = 1; for (let i = 0; i <= 4; i++) { const X = X0 + PW * i / 4 + 2.5; x.beginPath(); x.moveTo(X, Y0); x.lineTo(X, Y0 + PH); x.stroke(); }
    x.strokeStyle = '#140b06'; x.lineWidth = 12; x.strokeRect(X0 - 4, Y0 - 4, PW + 8, PH + 8);
    x.restore(); }

  // ───────────────────────── 1 回 ─────────────────────────
  //   段（phase）と自動の秒：B1 1.0 → 箱 0.45 → 蓋（待ち 0.8＋0.45）→ 袋（待ち 0.8＋0.5）→ 鞘（待ち 0.8＋払う 1.0、宝刀以上 1.4）→ 刀掛け 0.9（かぶりは＋0.9）→ 結果
  const WAIT = 0.8;
  function plan1(tier, kind, sure) { const b1 = LX() ? (LX().FORGE3D && LX().beats3d ? LX().beats3d(tier, sure) : LX().beats(tier, sure)) : null,   /* 3D の鍛えは専用の拍（約 3 秒） */ up = kind && kind !== 'new', drawD = tier >= 2 ? 1.4 : 1.0; let t = b1 ? b1.D : 1.0; const tB1 = t, tBox = t; t += 0.45; const tLid = t + WAIT; t = tLid + 0.45; const tBag = t + WAIT; t = tBag + 0.5; const tDraw = t + WAIT; t = tDraw + drawD; const tStand = t + 0.25; t = tStand + 0.9; const tHit = up ? tStand + 0.35 : -1; if (up) t += 0.9;
    const hits = b1 ? b1.st.map((x) => x.t) : sure ? [0.46] : [0.18, 0.46, 0.74];
    return { b1, tB1, tBox, tLid, tBag, tDraw, drawD, tStand, tHit, tRes: t, kind: kind || 'new', beats: [tBox, tLid, tBag, tDraw, tStand, t], best: tier, strikes: hits.map((v) => ({ t: v })), hits }; }   /* 確定の一振りは、障子の向こうで一打だけ */
  function run(res, o = {}) {
    if (CUR) CUR.end(true); const S = R.swords, k = K(), Lx = window.__slice; if (!Lx || !Lx.renderer || !Lx.THREE || !k) return null; const THREE = Lx.THREE;
    const r0 = res[0], s = S.get(r0.id), tier = s.tier, T = S.TIERS[tier], kind = r0.isNew ? 'new' : r0.refund ? 'cap' : r0.up === 'kas' ? 'kas' : 'dup', pl = Object.assign(plan1(tier, kind, !!o.sure), { sure: !!o.sure });
    const sc = mkScene(THREE), K1 = kit1(THREE, sc.U0, s); if (!K1) return null; sc.scene.add(K1.root); const ko = koshirae(THREE, sc.U0, K1); ko.visible = false; sc.scene.add(ko); const YS = [0.52, 0.3], hg = hang(K1.B, YS[0], 0), rk = rackH(THREE, sc.U0, YS, hg.span), rkS = shadowQ(THREE, hg.span + 0.5, 0.5, 0.6); rk.visible = rkS.visible = false; rkS.position.set(0.06, 0.003, -0.08); sc.scene.add(rk, rkS);   /* 刀掛け：上の段に抜いた刀身、下の段に拵え */
    const sh = shell(o), { el, x, w, h, skip } = sh, mei = k.$('div', 'mei', `<small>${T.name}</small>${s.name}`); el.appendChild(mei); const SM = pl.b1 ? (LX().FORGE3D && LX().forge3d ? LX().forge3d(THREE, s) : LX().SHOJI && LX().smithB ? LX().smithB(THREE) : LX().smith(THREE)) : null,   /* 鍛えの場（3D、docs/146 §15）。?forge3d=0 で障子 */ TB = pl.tB1, V2 = !!(SM && SM.v2);   /* V2：仕上げた障子（docs/146 §14）。?shoji=0 で前の障子 */   /* 障子越しの相槌（3D の人形の影） */
    const el4 = tier >= 4 ? k.elemOf(s) : null;
    // 状態：各段の進み（0〜1）。触れる・なぞる・時間で進む
    const P = { ph: 'b1', lid: 0, bag: 0, draw: 0, act: -1, ws: 0, drag: null, skipped: false };
    let done = false, raf = 0, resEl = null; const played = {}, once = (key, fn) => { if (played[key]) return; played[key] = 1; if (!P.skipped) fn(); };
    const wantDir = () => (P.ph === 'lid' ? [1, 0] : P.ph === 'bag' ? [0, 1] : [0, -1]);   // 蓋：右へ、袋：下へ、鞘：上へ
    const act = () => { if (P.ph === 'lid' || P.ph === 'bag' || P.ph === 'draw') P.act = 1; };
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (P.ph === 'b1' && pl.b1 && LX().nextBeat && LX().FORGE3D) { const t = sh.now(); sh.jump(LX().nextBeat(t, pl.b1) - t); return; } P.drag = { x: e.clientX, y: e.clientY, p0: P[P.ph] || 0 }; });   /* 鍛えの間は、触れたら次の拍へ早送り */
    el.addEventListener('pointermove', (e) => { if (!P.drag || !(P.ph === 'draw')) return; const d = (P.drag.y - e.clientY) / (h * 0.5); P.draw = clamp(Math.max(P.draw, P.drag.p0 + d), 0, 1); P.act = 0; });   // 鞘：引いた分だけ刀身が出る
    el.addEventListener('pointerup', (e) => { if (!P.drag) return; P.drag = null; act(); });
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); P.skipped = true; P.ph = 'res'; P.lid = P.bag = P.draw = 1; });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); sh.restore(); if (SM) SM.dispose(); k.freeSt([{ scene: sc.scene, rt: sc.rt, blit: sc.blit, blitS: sc.blitS }]); CUR = null; if (!quiet && o.after) o.after(); };
    const KM = S.KAS_MAX || 0, kTo = r0.kasane != null ? r0.kasane : KM, kFrom = kind === 'kas' ? Math.max(0, kTo - 1) : kTo, togiTo = r0.togi || 0, togiFrom = kind === 'dup' ? Math.max(0, togiTo - 1) : togiTo;
    const pw0 = S.powNum(s.id, togiFrom, kFrom), pw1 = r0.isNew ? S.powNum(s.id, 0, 0) : S.powNum(s.id, togiTo, kTo), refund = r0.refund || 0, tama1 = R.meta && R.meta.tama ? R.meta.tama() : 0, tama0 = o.demo ? tama1 : Math.max(0, tama1 - refund);
    const result = () => { const e0 = S.get(o.eq0 || S.equipped().id), d = pw1 - S.powNum(e0.id);
      resEl = k.$('div', 'res'); resEl.innerHTML = `<div class="tr" style="color:${T.ui}">${T.name}</div><div class="ln"><span>${k.stTxt(r0)}</span><span>威力 <b>${pw1}</b></span>${e0.id !== s.id && d ? `<span>${d > 0 ? '＋' : '−'}${Math.abs(d)}</span>` : ''}</div>`;
      const bar = k.$('div', 'bar'); resEl.appendChild(bar); const back = k.$('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (S.equipped().id !== s.id) { const g = k.$('button', 'go', '装備する'); g.addEventListener('click', () => { S.equip(s.id); g.textContent = '装備中'; g.disabled = true; k.sfx('tap', { gain: 1 }); }); bar.appendChild(g); }
      if (!o.demo && o.n && R.forge && R.meta) { const cost = R.forge.RULE.one; if (R.meta.tama() >= cost) { const a = k.$('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(1, o.after); }); bar.appendChild(a); } }
      el.appendChild(resEl); requestAnimationFrame(() => resEl.classList.add('on')); skip.style.display = 'none'; };
    const camBox = () => { const B = K1.BL; return [[-1.42 * B, 0.98 * B, 0.6 * B], [0.08 * B, 0.0, -0.03]]; };   // 低い斜め：柄の側から、箱が奥へ伸びる（蓋の厚み・縁・紐の結びが立体に見える）
    const camDraw = () => { const B = K1.BL; return [[-1.25 * B, 1.12 * B, 0.48 * B], [0.1 * B, 0.0, 0.0]]; };   // 鞘を払う：半歩引いて、白鞘の全体と鯉口の線が一度に見える高さ   // 鞘を払う：少し高く、刀身の面を見下ろす
    let tStandAt = -1, tHitAt = -1;
    const frame = () => { if (done) return; const [t, d] = sh.dt();
      try {
        // ── 段の進み（自動は待ち 0.8 秒）。スキップは結果へ
        if (P.ph === 'b1' && t >= TB) { P.ph = 'box'; P.ws = t; }
        if (P.ph === 'box' && t >= P.ws + 0.45) { P.ph = 'lid'; P.ws = t; P.act = -1; }
        const go = (key, dur) => { if (P.act === 1 || t >= P.ws + WAIT) P[key] = Math.min(1, P[key] + d / dur); return P[key] >= 1; };
        if (P.ph === 'lid' && go('lid', 0.45)) { P.ph = 'bag'; P.ws = t; P.act = -1; }
        else if (P.ph === 'bag' && go('bag', 0.5)) { P.ph = 'draw'; P.ws = t; P.act = -1; }
        else if (P.ph === 'draw') { if (!P.drag) go('draw', pl.drawD); if (P.draw >= 1) { P.ph = 'stand'; P.ws = t; tStandAt = t + 0.25; if (pl.tHit > 0) tHitAt = tStandAt + 0.35; } }
        else if (P.ph === 'stand' && t >= tStandAt + 0.9 + (pl.tHit > 0 ? 0.9 : 0)) P.ph = 'res';
        if (P.ph === 'res' && !resEl) { if (tStandAt < 0) { tStandAt = t - 2; if (pl.tHit > 0) tHitAt = tStandAt + 0.35; } result(); mei.classList.add('on'); }
        // ── 画：光・箱・紐・蓋・袋・鞘
        const U0 = sc.U0, standK = tStandAt > 0 ? sm(tStandAt - 0.25, tStandAt + 0.1, t) : 0, hiLight = tier >= 3 ? sm(0.2, 0.9, P.bag) : 0;
        U0.uFade.value = (V2 ? sm(TB - 0.25, TB + 0.15, t) : P.ph === 'b1' ? 0 : sm(TB, TB + 0.4, t)) * (1 - (tStandAt > 0 ? clamp(1 - Math.abs(t - (tStandAt - 0.1)) / 0.18, 0, 1) * 0.9 : 0));
        U0.uSpotK.value = 1.4 + 1.2 * hiLight; U0.uWarm.value = 0.35 + 0.4 * hiLight; U0.uSpotR.value = (P.ph === 'draw' ? 0.5 : 0.42) + 0.08 * hiLight;
        const rl = clamp(P.lid / 0.35, 0, 1); if (K1.glow) K1.glow.material.uniforms.uA.value = (0.45 + 0.3 * Math.sin(t * 3.4)) * (1 - clamp(P.lid / 0.3, 0, 1)) * sm(TB, TB + 0.6, t); K1.rib.material.uniforms.uA.value = 1 - rl; K1.rib.position.y = 0.02 * rl; K1.rib.visible = rl < 1;
        const lk = ease(clamp((P.lid - 0.25) / 0.75, 0, 1)); K1.lid.position.set(0, K1.BH + 0.007 + 0.05 * Math.sin(lk * Math.PI) + 0.04 * lk, lk * 0.85); K1.lid.rotation.x = -0.15 * lk; K1.lid.visible = lk < 0.995;
        const bk = ease(P.bag); K1.bag.position.x = -bk * (K1.BL + 0.2); K1.bag.material.uniforms.uA.value = 1 - sm(0.6, 1, P.bag); K1.bag.visible = P.lid > 0.25 && P.bag < 1; if (standK <= 0) { const inside = P.bag > 0.15; K1.saya.visible = inside; K1.tsuka.visible = inside; K1.hab.visible = inside; K1.st.blade.visible = inside && P.draw > 0; }
        const dk = ease(P.draw); K1.saya.position.x = dk * (K1.L + 0.12); K1.saya.position.y = dk * 0.02;
        // 刀身の光：払った所まで刃文の光が走る（国宝刀以上は強く、神器刀は属性の色が刃に）
        const U = K1.U; U.uHeat.value = 0; U.uScale.value = 0; U.uFire.value = 0.12; U.uPol.value = 1;   /* 研いだ鋼の照り */ U.uTime.value = t; U.uFrost.value = 0.5;
        U.uHead.value = P.ph === 'draw' ? 1 - dk + 0.06 : standK > 0 ? (t - tStandAt) / 0.8 : -1; U.uHamA.value = P.ph === 'draw' ? (tier >= 3 ? 1.5 : 1.1) : standK > 0 ? 1 - 0.4 * sm(tStandAt + 0.6, tStandAt + 1.2, t) : 0;
        U.uFlash.value = el4 && P.ph === 'draw' ? 0.9 * Math.sin(Math.PI * dk) : 0; if (el4) U.uFlashCol.value.set(...ELEMC[el4]);
        if (pl.tHit > 0 && tHitAt > 0 && t >= tHitAt) { const a = t - tHitAt; U.uFlash.value = Math.max(U.uFlash.value, 1.1 * Math.exp(-a / 0.22) + (kind === 'cap' ? 0 : 0.38)); U.uFlashCol.value.set(1.0, 0.86, 0.62); }
        // 刀掛け（B6）：刀身と拵えを縦に立てて並べる。前から
        if (standK > 0) { if (K1.box.visible) { K1.box.visible = false; K1.shd.visible = false; ko.visible = rk.visible = rkS.visible = true; K1.box.remove(K1.sw); sc.scene.add(K1.sw); }
          K1.st.blade.visible = true; K1.tsuka.visible = true; K1.hab.visible = true; K1.seam.visible = true; K1.saya.visible = false; K1.sw.rotation.set(Math.PI, 0, 0); K1.sw.position.set(hg.x, hg.y, 0.1);
          const h2 = hang(K1.B, YS[1] + 0.011, 0); ko.rotation.set(Math.PI, 0, 0); ko.position.set(h2.x, h2.y, 0.1);
          const ps = 1 - 0.04 * sm(tStandAt, tStandAt + 2.0, t), D = 3.9 * ps, th = 0.9; look(sc.cam, [-0.1 - Math.sin(th) * D, 0.5 + 0.28 * D, 0.05 + Math.cos(th) * D], [-0.1, 0.46, 0.05]); U0.uSpot.value.set(1.6, 1.35, 1.05); U0.uAim.value.set(0.0, 0.15); U0.uSpotR.value = 1.15; U0.uSpotK.value = 1.25; }   /* 斜め前から（3/4）。光は右前の上（黒漆の鞘に一点の映り込みが出る向き） */
        else { const A = camBox(), Bc = camDraw(), k2 = P.ph === 'draw' ? sm(0, 1, (t - P.ws) / 0.5) : 0, cp = lerp3(A[0], Bc[0], k2), cl = lerp3(A[1], Bc[1], k2), push = 1 - 0.07 * sm(TB, TB + 2.0, t); look(sc.cam, cp.map((v, i) => cl[i] + (v - cl[i]) * push), cl); U0.uSpot.value.set(-0.45 * K1.BL, 1.25, 0.8); U0.uAim.value.set(-0.05, 0); U0.uSpotR.value *= K1.BL * 1.5; }   /* 低い斜め（柄の側から）。光は横上から一灯 */
        const kc = new THREE.Vector3(0, 0.25, 0.05); for (const z of (typeof kits !== 'undefined' ? kits : [K1])) z.U.uKeyDir.value.copy(sc.U0.uSpot.value).sub(kc).normalize();   /* 刀身の照りの光の向き＝場の一灯 */
        if (R.forgeOsame._cam) look(sc.cam, ...R.forgeOsame._cam);   /* 撮る時だけ：カメラを決める */
        const f3 = SM && SM.v2 && LX().FORGE3D && P.ph === 'b1' && !P.skipped && t < TB - 0.6;   /* 3D の鍛えの間は箱の場を描かない（見えない）。その組み立ては鍛えの最初のコマと分けて 2 コマ目以降に */
        if (f3) { if (!sc.warm && (sc.nf = (sc.nf || 0) + 1) >= 3) { sc.warm = 1; try { Lx.renderer.compile(sc.scene, sc.cam); } catch (e) { /* */ } } } else draw(sc); if (SM) SM.render(Lx.renderer, P.skipped ? 9 : t, pl.b1, P.skipped ? 0 : V2 ? 1 - sm(TB - 0.12, TB + 0.22, t) : 1 - sm(TB - 0.15, TB + 0.15, t));
        // ── 2D：障子・合図・光のにじみ・かぶりの印
        x.clearRect(0, 0, w, h);
        vign(x, w, h, 0.75); if (!SM) shoji(x, w, h, t, T, 1 - sm(0.85, 1.15, t), pl.hits); if (V2 && !P.skipped) bridge(x, w, h, t, TB);
        if (hiLight > 0 && P.ph !== 'stand' && P.ph !== 'res') { const c = px(THREE, sc.cam, new THREE.Vector3(0, 0.05, 0), w, h); x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], h * 0.5); g.addColorStop(0, `rgba(255,214,150,${0.32 * hiLight})`); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }   // 国宝刀以上：箱の中から光
        const waiting = (P.ph === 'lid' || P.ph === 'bag' || P.ph === 'draw') && P[P.ph] === 0 && !P.drag, ha = waiting ? sm(P.ws + 0.15, P.ws + 0.4, t) : 0;
        if (ha > 0) { const c = P.ph === 'lid' ? px(THREE, sc.cam, new THREE.Vector3(0, K1.BH, 0.03), w, h) : P.ph === 'bag' ? px(THREE, sc.cam, new THREE.Vector3(K1.BL * 0.3, K1.BH, 0), w, h) : [w * 0.5, h * 0.62], dv = wantDir(); hint(x, c[0], c[1], dv[0] * 60, dv[1] * 60, t, ha); }
        if (el4 && P.ph === 'draw' && P.draw > 0 && P.tD == null) P.tD = t; if (el4 && P.tD != null && t - P.tD < 1.0 && P.ph !== 'res') k.elemFx(x, w, h, el4, t - P.tD, stv, T);   /* 神器刀：鞘を払う所で、無音の中に属性（風・雷・炎） */
        if (standK > 0) upFx(x, w, h, t);
        // ── 音：障子の向こうの槌、蓋、袋、鞘（神器刀は無音）
        pl.hits.forEach((v, i) => { if (t >= v) once('h' + i, () => { sfx(k, 'blocked', { rate: 0.62 + 0.03 * i, gain: 0.45 }); if (i === 2) sfx(k, 'don', { rate: 0.7, gain: 0.3 }); }); });
        if (P.lid > 0) once('lid', () => sfx(k, 'kaze', { rate: 1.5, gain: 0.35 }));
        if (P.bag > 0) once('bag', () => sfx(k, 'tap', { rate: 0.7, gain: 0.7 }));
        if (P.draw > 0) once('draw', () => { if (!el4) sfx(k, 'koiguchi', { gain: 0.9 }); });
        if (P.draw >= 0.95) once('glint', () => sfx(k, 'glint', { rate: el4 ? 0.8 : 1.15 - 0.08 * tier, gain: el4 ? 0.5 : 0.8 + 0.1 * tier }));
        if (tHitAt > 0 && t >= tHitAt) once('up', () => { sfx(k, 'blocked', { rate: 0.62, gain: 1.0 }); sfx(k, 'glint', { rate: 1.0, gain: 0.9 }); });
        if (standK > 0.5) mei.classList.add('on');
      } catch (e) { console.error('[納め]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    // かぶりの印（重ねの灯りと峰の刻み・研ぎの目盛り・玉鋼の粒）。刀掛けの画で、立てた刀身に重ねて
    const stv = { THREE, B: K1.B, blade: K1.st.blade, cam: sc.cam };
    const upFx = (x, w, h, t) => { if (kind === 'new') return;   /* 初入手：印は出さない（刀と銘だけ） */
      if (tHitAt < 0) return; const gy = h - 236, fin = sm(tStandAt, tStandAt + 0.25, t), flare = t >= tHitAt ? Math.exp(-(t - tHitAt) / 0.5) : 0;
      k.notches(x, stv, w, h, kind === 'kas' ? (t >= tHitAt ? kTo : kFrom) : KM, kind === 'kas' ? kTo - 1 : -1, flare, KM, fin);
      if (kind === 'kas') k.lights(x, w / 2, gy - 4, t >= tHitAt ? kTo : kFrom, kTo - 1, flare, KM, fin, true); else if (KM) k.lights(x, w / 2, gy - 34, KM, -1, 0, KM, fin, false);
      if (kind === 'dup') k.gauge(x, w / 2, gy, togiFrom + (togiTo - togiFrom) * sm(tHitAt, tHitAt + 0.45, t), Math.floor(togiTo / 10.0001), flare, false, fin);
      if (kind === 'cap') { k.gauge(x, w / 2, gy, 100, 9, t >= tHitAt ? 0.4 + 0.3 * Math.sin((t - tHitAt) * 6) : 0, true, fin); const C = [44, 66], Bc = px(THREE, sc.cam, new THREE.Vector3(0, YS[0] + 0.03, 0.1), w, h);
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
    const b1 = LX() ? (LX().FORGE3D && LX().beats10 ? LX().beats10(res) : LX().beats(Math.max(...res.map((r) => r.tier)), false)) : null, tB1 = b1 ? b1.D : 0.7,   /* 3D の鍛えは十連の拍 */ tGrid = tB1 + (b1 ? 0.45 : 0);   /* 高級化：相槌は 10 振りの最高の段で（重い一打）。灯明が点く 0.45 秒 */
    const XL = b1 && Math.max(...res.map((r) => r.tier)) >= 3 ? 1.15 : 0, t0 = tGrid + (b1 ? 1.0 : 1.7), open0 = 0.32 * lo + 0.5 + hiD * kH, E = t0 - 2.4, f = b1 ? Math.max(0.6, Math.min(1, (open0 - E - XL - 1.05) / (open0 - 0.5))) : 1, open = (open0 - 0.5) * f + 0.5 + XL,   /* 詰めるのは開ける間と寄りの長さだけ。1.05＝詰まらない最後の低い段の尾 0.5＋実測の差の余裕 0.55（一覧が出る時刻を前以下にする） */ tRack = t0 + open + 0.3, tEnd = tRack + 1.2;   /* XL：最後の一拍の溜め（伏せ 0.3＋箱から上がる 0.35＋横から見せて止める 0.5）。その分も前の箱開けから詰める */   /* 入りが前より長い分（E）だけ、開ける間を詰める（通しは前より長くしない。詰めは 2 割まで） */
    return { b1, tB1, f, XL, kH: kH * f, tGrid, tAuto: t0, tRack, tEnd, tRes: tEnd, beats: [tGrid, t0, tRack, tEnd], ups: res.map((r, i) => (r.isNew ? -1 : i)).filter((i) => i >= 0) }; }
  function run10(res, o = {}) {
    if (CUR) CUR.end(true); const S = R.swords, k = K(), Lx = window.__slice; if (!Lx || !Lx.renderer || !Lx.THREE || !k) return null; const THREE = Lx.THREE, pl = plan10(res);
    const sc = mkScene(THREE), kits = res.map((r) => kit1(THREE, sc.U0, S.get(r.id))); if (kits.some((z) => !z)) return null;
    const BLm = Math.max(...kits.map((z) => z.BL)), GX = 0.2, cells = kits.map((z, i) => { const col = i % 5, row = Math.floor(i / 5); return [(row ? -1 : 1) * (BLm / 2 + 0.05), (col - 2) * GX]; });
    const lx = LX(), DY = lx ? 0.06 : 0; kits.forEach((z, i) => { z.root.position.set(cells[i][0], DY, cells[i][1]); z.st.blade.visible = false; sc.scene.add(z.root); });
    // 高級化：黒漆の台（2 列）と、奥に燭台二つ。相槌の影（3D の人形）
    const HL = lx ? lx.hall(THREE, matF, sc.U0, { dais: [-1, 1].map((sd) => [sd * (BLm / 2 + 0.05) - BLm / 2 - 0.07, sd * (BLm / 2 + 0.05) + BLm / 2 + 0.07, -0.53, 0.53]), lamps: [[BLm + 0.22, 0.62], [BLm + 0.22, -0.62]] }) : null; if (HL) { sc.scene.add(HL.g); sc.U0.uLamp0.value.set(...HL.pos[0]); sc.U0.uLamp1.value.set(...HL.pos[1]); }
    const best = res.reduce((a, r, i) => (r.tier > res[a].tier ? i : a), 0), SM = pl.b1 ? (lx.FORGE3D && lx.forge3d ? lx.forge3d(THREE, S.get(res[best].id)) : lx.SHOJI && lx.smithB ? lx.smithB(THREE) : lx.smith(THREE)) : null,   /* 十連は最高の段の 1 振りを鍛える */ TB = pl.tB1, V2 = !!(SM && SM.v2), tD4 = {}; let TG = null;
        // 刀掛け（10 段・横掛け）：段の高い物ほど上の段。同じ段は引いた順
    const lv = [...res.keys()].sort((a, b) => res[b].tier - res[a].tier || a - b), LV = []; lv.forEach((i, l) => { LV[i] = l; });
    const YS10 = res.map((_, l) => 0.14 + (res.length - 1 - l) * 0.1), span10 = Math.min(...kits.map((z) => hang(z.B, 0, 0).span)), rk = rackH(THREE, sc.U0, YS10, span10), rkS = shadowQ(THREE, span10 + 0.5, 0.5, 0.6); rk.visible = rkS.visible = false; rkS.position.set(0.06, 0.003, -0.08); sc.scene.add(rk, rkS);
    const sh = shell(o), { el, x, w, h, skip } = sh, all = k.$('button', 'all', '全部開ける'); el.appendChild(all);
    const st = res.map(() => ({ q: -1, t0: -1, lid: 0, bag: 0, draw: 0, done: false }));   // q：開く順（並んだ番号）
    let done = false, raf = 0, listEl = null, order = [], mode = 'wait', cur = -1, curT = 0, nextLo = 0, auto = false, tRack = -1; const played = {}, once = (key, fn) => { if (played[key]) return; played[key] = 1; if (!sh.skipped) fn(); };
    const isHi = (i) => res[i].tier >= 2, isLast = (i) => pl.XL > 0 && order.length === res.length && i === order[order.length - 1] && res[i].tier >= 3, PRE = 0.3, baseHi = (i) => (res[i].tier >= 3 ? 2.5 : 1.7) * pl.kH, durHi = (i) => baseHi(i) + (isLast(i) ? pl.XL : 0);   /* 最後の一拍：伏せ PRE 秒 → 開ける → 払った後に寄って止める */
    const SHOW = (a, i) => sm(PRE + 0.88 * baseHi(i), PRE + 0.88 * baseHi(i) + 0.35, a);   /* 払った 1 振りが箱から上がり、面をこちらへ向けて立つ */
    const lastDim = (a, i) => { const lid0 = PRE + 0.12 * baseHi(i); return a < lid0 ? 1 - 0.85 * sm(0, 0.24, a) : 0.15 + 0.85 * sm(lid0, lid0 + 0.28, a); };   /* 灯が伏せて、蓋が開く時に合わせ目の光と一緒に戻る */
    let SHI = -1; const SHC = { kok: [1.0, 0.66, 0.22], wind: [0.3, 1.0, 0.78], thunder: [0.55, 0.62, 1.0], fire: [1.0, 0.38, 0.12] }, SHTH = 1.1, SP0 = new THREE.Vector3(), SQ0 = new THREE.Quaternion(), showC = (i) => [cells[i][0] - 0.2, DY + 0.62, cells[i][1]];   /* 見せる所：箱の上、刀身の傾き 63° */
    const enqueue = (i) => { if (st[i].q >= 0) return; st[i].q = order.length; order.push(i); };
    const openAll = () => { auto = true; [...res.keys()].filter((i) => !isHi(i)).forEach(enqueue); [...res.keys()].filter(isHi).sort((a, b) => res[a].tier - res[b].tier).forEach(enqueue); all.classList.remove('on'); };   // 低い段から、最後に高い段（最高の段が締め）
    all.addEventListener('click', (e) => { e.stopPropagation(); if (!all.classList.contains('on')) return; openAll(); });   /* 見えるまでは効かない（QA 15 巡） */
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (mode !== 'open') return;   /* 箱に触れるのも、全部開けるが見えてから（QA 15 巡） */
      const X = e.clientX, Y = e.clientY, inQ = (q) => { let sg = 0; for (let j = 0; j < 4; j++) { const [ax, ay] = q[j], [bx, by] = q[(j + 1) % 4], cr = (bx - ax) * (Y - ay) - (by - ay) * (X - ax); if (cr !== 0) { if (sg && Math.sign(cr) !== sg) return false; sg = Math.sign(cr); } } return true; };
      let best = -1, bd = 1e9; kits.forEach((z, i) => { if (st[i].q >= 0) return; const yT = (lx ? DY : 0) + z.BH + 0.02, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => px(THREE, sc.cam, new THREE.Vector3(cells[i][0] + sx * z.BL / 2, yT, cells[i][1] + sz * (z.BW / 2 + 0.01)), w, h)), c = px(THREE, sc.cam, new THREE.Vector3(cells[i][0], yT, cells[i][1]), w, h), d = Math.hypot(c[0] - X, c[1] - Y);
        const sc2 = inQ(q) ? d * 0.001 : d + 1e4; if (sc2 < bd) { bd = sc2; best = i; } });   /* 見えている箱の蓋の形（4 隅を画面へ写した四角）の内を触れたら、その箱（QA 17 巡）。外なら、近い箱の中心から 40px まで */
      if (best >= 0 && (bd < 1e4 || bd - 1e4 < 40)) enqueue(best); });
    const finish = () => { sh.skipped = true; st.forEach((z) => { z.lid = z.bag = z.draw = 1; z.done = true; }); mode = 'rack'; tRack = -10; };
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); finish(); });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); sh.restore(); if (SM) SM.dispose(); if (TG) TG.dispose(); k.freeSt([{ scene: sc.scene, rt: sc.rt, blit: sc.blit, blitS: sc.blitS }]); CUR = null; if (!quiet && o.after) o.after(); };
    const refundAll = res.reduce((a, r) => a + (r.refund || 0), 0);
    const list = () => { listEl = k.$('div', 'res list'); const rows = res.map((r) => { const sw = S.get(r.id), T = S.TIERS[sw.tier]; return `<div class="row"><i style="background:${T.ui}"></i><span class="nm">${sw.name}</span><span class="tn" style="color:${T.ui}">${T.name}</span><span class="mk ${r.isNew ? 'new' : r.refund ? 'cap' : 'up'}" style="--c:${T.ui}"></span><span class="st">${k.stTxt(r)}</span></div>`; }).join('');
      const nN = res.filter((r) => r.isNew).length, nC = res.filter((r) => !r.isNew && r.refund).length, nU = res.length - nN - nC, gain = res.reduce((a, r) => a + (r.isNew || r.refund ? 0 : r.up === 'kas' ? S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, r.togi, Math.max(0, r.kasane - 1)) : S.powNum(r.id, r.togi, r.kasane) - S.powNum(r.id, Math.max(0, r.togi - 1), r.kasane)), 0);
      const sum = `<div class="sum">${nN ? `<span><span class="mk new" style="--c:#efe9df"></span>${nN}</span>` : ''}${nU ? `<span><span class="mk up"></span>${nU}<small>威力 ＋${gain}</small></span>` : ''}${nC ? `<span><span class="mk cap"></span>${nC}<small>＋${refundAll}</small></span>` : ''}</div>`;
      listEl.innerHTML = `<div class="tr">10連</div>${sum}<div class="rows">${rows}</div>`; const bar = k.$('div', 'bar'); listEl.appendChild(bar);
      const back = k.$('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (!o.demo && R.forge && R.meta && R.meta.tama() >= R.forge.RULE.ten) { const a = k.$('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(10, o.after); }); bar.appendChild(a); }
      el.appendChild(listEl); requestAnimationFrame(() => listEl.classList.add('on')); skip.style.display = 'none'; all.remove(); };
    const camGrid = () => (lx ? [[-4.5, 2.2, 0.7], [0.45, 0.16, 0.0]] : [[-4.7, 4.1, 0.55], [0.05, 0, 0.0]]);   // 低い斜め：手前の端から、2 列の箱が奥へ並ぶ（紐の色は全部見える）
    const camBoxI = (i) => { const B = kits[i].BL, c = cells[i]; return [[c[0] - 1.15 * B, 1.8 * B, c[1] + 0.5 * B], [c[0] + 0.1 * B, 0, c[1] - 0.02]]; };   /* 手前の列の箱に遮られないよう、高めから */
    const frame = () => { if (done) return; const [t, d] = sh.dt();
      try {
        if (mode === 'wait' && t >= pl.tGrid + 0.5) { mode = 'open'; all.classList.add('on'); }
        if (mode === 'open' && !auto && order.length === 0 && t >= pl.tAuto) openAll();
        // 開く：低い段は並べて（0.32 秒ずらし）、高い段は 1 つずつ寄って
        if (mode === 'open') { if (cur < 0) { const pend = order.filter((i) => st[i].t0 < 0), lowsBusy = st.some((z, i) => !isHi(i) && z.t0 >= 0 && !z.done), f0 = pend[0], nx = f0 == null ? null : isHi(f0) ? (lowsBusy ? null : f0) : (t >= nextLo ? f0 : null);   /* 高い段は、開いている低い段が終わってから寄る */ if (nx != null) { st[nx].t0 = t; if (isHi(nx)) { cur = nx; curT = t; } else nextLo = t + 0.32 * pl.f; } }
          st.forEach((z, i) => { if (z.t0 < 0 || z.done) return; const a = t - z.t0; if (isHi(i)) { const D = durHi(i), f = isLast(i) ? (a - PRE) / baseHi(i) : a / D; z.lid = clamp((f - 0.12) / 0.16, 0, 1); z.bag = clamp((f - 0.3) / 0.16, 0, 1); z.draw = clamp((f - 0.5) / 0.38, 0, 1); if (a >= D) { z.done = true; if (isLast(i)) SHI = i; cur = -1; } }
            else { z.lid = clamp(a / 0.22, 0, 1); z.bag = clamp((a - 0.18) / 0.2, 0, 1); z.draw = clamp((a - 0.34) / 0.25, 0, 1); if (a >= 0.6) z.done = true; } });
          if (st.every((z) => z.done)) { mode = 'rack'; tRack = t + 0.35; } }
        // 画：箱ごと
        const IB = V2 ? 1 - sm(TB + 0.1, TB + 1.5, t) : 0, U0 = sc.U0, LC = cur >= 0 && isLast(cur) ? cur : -1, la = LC >= 0 ? t - curT : 0; U0.uFade.value = (V2 ? sm(TB - 0.25, TB + 0.15, t) : sm(TB - 0.1, TB + 0.3, t)) * (tRack > 0 ? 1 - 0.85 * clamp(1 - Math.abs(t - (tRack - 0.12)) / 0.2, 0, 1) : 1) * (LC >= 0 ? (0.2 + 0.8 * lastDim(la, LC)) * (1 - 0.8 * SHOW(la, LC)) : 1);   /* 最後の一拍：伏せは場の全部を落とす（燭の火と合わせ目の光だけ残る）。見せる間も周りは伏せと同じ 2 割に */
        let hiLight = 0; kits.forEach((z, i) => { const s2 = st[i]; const rl = clamp(s2.lid / 0.35, 0, 1); if (z.glow) z.glow.material.uniforms.uA.value = (0.45 + 0.3 * Math.sin(t * 3.4 + i)) * (1 - clamp(s2.lid / 0.3, 0, 1)) * sm(TB, TB + 0.6, t) * (i === cur && isLast(i) ? 1 + 1.6 * (1 - lastDim(t - curT, i)) : 1);   /* 暗い中で、合わせ目の光だけが強く残る */ z.rib.material.uniforms.uA.value = 1 - rl; z.rib.visible = rl < 1;
          const lk = ease(clamp((s2.lid - 0.25) / 0.75, 0, 1)); z.lid.position.set(0, z.BH + 0.007 + 0.06 * lk, lk * 0.24); z.lid.visible = lk < 0.98; const bk = ease(s2.bag); z.bag.position.x = -bk * 0.25; z.bag.material.uniforms.uA.value = 1 - sm(0.1, 0.6, s2.bag); z.bag.visible = s2.lid > 0.25 && s2.bag < 1;
          const dk = ease(s2.draw); z.saya.position.x = dk * (z.L + 0.12); const inside = s2.bag > 0.15; z.saya.visible = inside && dk < 0.98; z.st.blade.visible = inside && s2.draw > 0; z.tsuka.visible = inside; z.hab.visible = inside;   /* 見えない物は描かない（袋の下・鞘の中） */
          const U = z.U; U.uHeat.value = 0; U.uScale.value = 0; U.uFire.value = 0.12; U.uPol.value = 1; U.uTime.value = t; U.uHead.value = s2.draw > 0 && s2.draw < 1 ? 1 - dk + 0.06 : -1; U.uHamA.value = s2.draw > 0 && s2.draw < 1 ? (res[i].tier >= 3 ? 1.5 : 1.0) : 0;
          const e4 = res[i].tier >= 4 ? k.elemOf(z.s) : null; U.uFlash.value = e4 && s2.draw > 0 && s2.draw < 1 ? 0.55 * Math.sin(Math.PI * dk) : 0; if (e4) U.uFlashCol.value.set(...ELEMC[e4]);
          if (i === cur && res[i].tier >= 3) hiLight = Math.max(hiLight, sm(0.2, 0.9, s2.bag)); });
        U0.uSpotK.value = (lx ? 0.48 : 1.0) + 0.7 * hiLight; U0.uWarm.value = 0.35 + 0.4 * hiLight;
        if (HL) { const fa = V2 ? [sm(TB - 0.3, TB, t), sm(TB - 0.15, TB + 0.15, t)] : [sm(TB + 0.05, TB + 0.35, t), sm(TB + 0.2, TB + 0.5, t)],   /* V2：最後の一打の白い明滅の中で、もう灯明が点いている（暗転しない） */ fk = 0.9 + 0.06 * Math.sin(t * 13) + 0.04 * Math.sin(t * 29 + 1), dim = cur >= 0 && isLast(cur) ? lastDim(t - curT, cur) : 1;   /* 灯明が順に点く。最後の一拍の前に、灯が一度伏せる */
          HL.fl.forEach((m, j) => { m.material.uniforms.uA.value = fa[j] * (0.75 + 0.25 * dim); m.material.uniforms.uT.value = t; m.quaternion.copy(sc.cam.quaternion); }); U0.uLampK.value = 1.1 * (fa[0] + fa[1]) / 2 * fk * dim * (V2 ? 1 + 1.8 * IB : 1); }
        // カメラ：全体（上から）→ 高い段はその箱へ寄る → 刀掛け
        if (mode === 'rack' && t >= tRack - 0.05) { if (HL) { HL.g.visible = false; U0.uLampK.value = 0; } kits.forEach((z, i) => { if (z.box.visible) { z.box.visible = false; z.shd.visible = false; z.box.remove(z.sw); sc.scene.add(z.sw); } const hg = hang(z.B, YS10[LV[i]], 0); z.sw.rotation.set(Math.PI, 0, 0); z.sw.position.set(hg.x, hg.y, 0.1); z.saya.visible = false; z.st.blade.visible = true; z.tsuka.visible = z.hab.visible = z.seam.visible = true; z.U.uHamA.value = 0; z.U.uFlash.value = 0; });
          if (lx && !TG) { const KM = S.KAS_MAX || 0; TG = lx.tags(THREE, res.map((r, i) => { const z = kits[i], y = YS10[LV[i]], hg = hang(z.B, y, 0), ex = hg.x - 0.3 * z.L; return { x: ex - 0.035, y: y + 0.03, z: 0.13, ex, ey: y + 0.025, ez: 0.1, col: S.TIERS[r.tier].ui, mark: r.isNew ? 'new' : r.refund ? 'cap' : 'kas', kas: r.kasane != null ? r.kasane : KM }; }), KM); sc.scene.add(TG.mesh, TG.cord); }   /* 札：柄の端から下げる和紙の札 */
          if (TG) TG.set(t, sm(tRack + 0.1, tRack + 0.45, t), 1.0);
          rk.visible = rkS.visible = true; const ps = 1 - 0.03 * sm(tRack, tRack + 1.5, t), D = (lx ? 6.3 : 5.7) * ps, th = 0.9; look(sc.cam, [-0.1 - Math.sin(th) * D, 0.62 + 0.3 * D, 0.05 + Math.cos(th) * D], [lx ? -0.14 : -0.02, lx ? -0.62 : -0.28, 0.05]);   /* 刀掛けは画の上半分（下に一覧が出る） */ U0.uSpot.value.set(1.6, 1.9, 1.2); U0.uAim.value.set(0.0, 0.15); U0.uSpotR.value = 1.4; U0.uSpotK.value = 1.25; }   /* 斜め前から、10 段の刀掛け */
        else { const G = camGrid(); let cp = G[0], cl = G[1], e = 0; if (lx) { const ei = sm(TB, pl.tGrid + 0.35, t); cp = lerp3([-2.4, 0.42, 0.05], G[0], ei); cl = lerp3([1.6, 0.3, 0.0], G[1], ei); }   /* 入り：台の間の低い所から、引いて全体へ */ if (cur >= 0) { const B2 = camBoxI(cur), a = t - curT, D = durHi(cur), L1 = isLast(cur); e = sm(0, 0.35, a) * (L1 ? 1 : 1 - sm(D - 0.3, D, a)); cp = lerp3(G[0], B2[0], e); cl = lerp3(G[1], B2[1], e);
            if (lx) { cp[1] += DY; cl[1] += DY; }
            if (L1) { const sk = SHOW(a, cur); if (sk > 0) { const C = showC(cur); cp = lerp3(cp, [C[0] - 2.1, C[1] + 0.06, C[2]], sk); cl = lerp3(cl, C, sk); } } }
          if (cur < 0 && SHI >= 0) { const C = showC(SHI); cp = [C[0] - 2.1, C[1] + 0.06 + DY * 0, C[2]]; cl = C; }   /* 見せ終えたら、刀掛けへ移るまでその画のまま */   /* 見せる：横から水平に、刀身を画の幅いっぱいに */
          const c = cur >= 0 ? cells[cur] : [0, 0], B = cur >= 0 ? kits[cur].BL : 1.5; U0.uSpot.value.set(-1.3 + (c[0] - 0.45 * B + 1.3) * e, 2.4 - 1.15 * e, 1.4 + (c[1] + 0.8 - 1.4) * e); U0.uAim.value.set(c[0] * e, c[1] * e); const R0 = lx ? 1.45 : 2.3, lastHi = lx && cur >= 0 && cur === order[order.length - 1] && res[cur].tier >= 3; U0.uSpotR.value = R0 - (R0 - (lastHi ? 0.55 : 0.75) * B) * e; U0.uTint.value.set(1, 1, 1);
          if (lastHi && isLast(cur)) { const a = t - curT, D = durHi(cur), b0 = PRE + 0.5 * baseHi(cur), tk = sm(b0, b0 + 0.22 * baseHi(cur), a) * (1 - sm(D - 0.12, D, a)), e4 = res[cur].tier >= 4 ? k.elemOf(kits[cur].s) : null, c = e4 ? ELEMC[e4] : [1.0, 0.84, 0.6]; U0.uTint.value.set(1 + (c[0] - 1) * 0.22 * tk, 1 + (c[1] - 1) * 0.22 * tk, 1 + (c[2] - 1) * 0.22 * tk); U0.uSpotK.value += 1.1 * tk; kits[cur].U.uFlash.value = Math.max(kits[cur].U.uFlash.value, 0.8 * tk); U0.uSpotK.value *= 0.25 + 0.75 * lastDim(a, cur); const sk = SHOW(a, cur); if (sk > 0) { const C = showC(cur); U0.uSpot.value.set(C[0] - 1.7 * sk + U0.uSpot.value.x * (1 - sk), C[1] + 0.9, C[2] - 0.7 * sk); U0.uAim.value.set(C[0] - 0.4, C[2]); U0.uSpotR.value = 0.9 + 0.6 * (1 - sk); U0.uSpotK.value *= 1 - 0.6 * sk; } }   /* 最後の一拍（最高の段）：光を箱に絞り、鞘を払う所で光が段の色（神器刀は属性の色）に満ちる。線は描かない */ if (V2 && IB > 0) { U0.uSpotK.value *= 1 + 1.7 * IB; U0.uSpotR.value *= 1 + 0.5 * IB; }   /* 移り（V2）：箱の場は明るく始まり、1.4 秒かけて儀式の暗さへ落ち着く（暗い茶へ沈まない） */ look(sc.cam, cp, cl); }   /* 光は横上から一灯。寄る時は、その箱に絞る */
        const kc = new THREE.Vector3(0, 0.25, 0.05); for (const z of (typeof kits !== 'undefined' ? kits : [K1])) z.U.uKeyDir.value.copy(sc.U0.uSpot.value).sub(kc).normalize();   /* 刀身の照りの光の向き＝場の一灯 */
        if (LC >= 0 && mode === 'open') { const sk = SHOW(la, LC), z = kits[LC]; if (sk > 0) { if (z.sw.parent !== sc.scene) { z.sw.updateMatrixWorld(true); z.sw.getWorldPosition(SP0); z.sw.getWorldQuaternion(SQ0); z.box.remove(z.sw); sc.scene.add(z.sw); }   /* 箱から出して、場に置き直す */
            const C = showC(LC), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, SHTH)), mid = new THREE.Vector3(0.5 * z.L, 0.02, 0).applyQuaternion(q1), e2 = ease(sk);
            z.sw.quaternion.copy(SQ0).slerp(q1, e2); z.sw.position.set(...lerp3([SP0.x, SP0.y, SP0.z], [C[0] - mid.x, C[1] - mid.y, C[2] - mid.z], e2)); z.saya.visible = false; z.st.blade.visible = z.tsuka.visible = z.hab.visible = z.seam.visible = true;
            const U = z.U, h0 = PRE + 0.88 * baseHi(LC) + 0.3; U.uKeyDir.value.copy(sc.U0.uSpot.value).sub(new THREE.Vector3(...C)).normalize(); const e4 = res[LC].tier >= 4 ? k.elemOf(z.s) : null, hc = e4 ? SHC[e4] : SHC.kok; U.uHead.value = 1.06 - 1.2 * sm(h0, h0 + 0.55, la); U.uHamA.value = 3.4 * sk; U.uHamCol.value.set(...hc); U.uFlash.value = 0.85 * sk; U.uFlashCol.value.set(...hc); } }   /* 見せる間の段の色：国宝刀＝金、神器刀＝属性の色（風＝青緑・雷＝青白・炎＝朱）。刃文に光が走り、刀身もその色に照る */   /* 刃文に段の色の光が切先から走る */
        if (R.forgeOsame._cam) look(sc.cam, ...R.forgeOsame._cam);   /* 撮る時だけ：カメラを決める */
        draw(sc);
        if (SM) SM.render(Lx.renderer, sh.skipped ? 9 : t, pl.b1, sh.skipped ? 0 : V2 ? 1 - sm(TB - 0.12, TB + 0.22, t) : 1 - sm(TB - 0.15, TB + 0.15, t));
        x.clearRect(0, 0, w, h); vign(x, w, h, 0.7); if (!SM) shoji(x, w, h, t + 0.3, null, 1 - sm(0.55, 0.85, t)); if (V2 && !sh.skipped) bridge(x, w, h, t, TB);
        if (lx && hiLight > 0 && cur >= 0 && mode === 'open' && !(LC >= 0 && SHOW(la, LC) > 0.99)) { hiLight *= LC >= 0 ? 1 - SHOW(la, LC) : 1;   /* 見せる間は、箱の中からの光（2D）を消す */ const e4 = res[cur].tier >= 4 ? k.elemOf(kits[cur].s) : null, cc = e4 ? ELEMC[e4].map((v) => Math.round(150 + 105 * v)) : [255, 214, 150], c = px(THREE, sc.cam, new THREE.Vector3(cells[cur][0], DY + 0.06, cells[cur][1]), w, h);
          x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], h * 0.42); g.addColorStop(0, `rgba(${cc[0]},${cc[1]},${cc[2]},${0.34 * hiLight})`); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore(); }   /* 国宝刀以上：箱の中から光が満ちる（神器刀は属性の色）。丸いにじみだけで、線は描かない */
        if (mode === 'open' && !order.length) { const a = sm(pl.tGrid + 0.5, pl.tGrid + 0.8, t); const c = px(THREE, sc.cam, new THREE.Vector3(cells[2][0], 0.09, cells[2][1]), w, h); hint(x, c[0], c[1], 0, 0, t, a * 0.8); }
        if (mode === 'rack' && t >= tRack && !lx) { const KM = S.KAS_MAX || 0, a = sm(tRack + 0.1, tRack + 0.4, t); res.forEach((r, i) => { const z = kits[i], hg = hang(z.B, YS10[LV[i]], 0), p0 = px(THREE, sc.cam, new THREE.Vector3(hg.x - 0.29, YS10[LV[i]] + 0.03, 0.1), w, h);   // 札：柄の端に結ぶ横長の和紙の札（左に段の色、中に印：初入手は「新」、かぶりは重ねの灯り、上限は玉鋼の粒）
          x.save(); x.globalAlpha = a; const X = p0[0] - 52, Y = p0[1] - 7; x.strokeStyle = 'rgba(220,200,160,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p0[0], p0[1]); x.lineTo(X + 40, Y + 7); x.stroke();
          x.fillStyle = '#e9dfca'; x.fillRect(X, Y, 40, 15); x.fillStyle = S.TIERS[r.tier].ui; x.fillRect(X, Y, 4, 15); x.strokeStyle = 'rgba(60,40,20,0.35)'; x.strokeRect(X + 0.5, Y + 0.5, 39, 14);
          if (r.isNew) { x.fillStyle = '#8a2a1c'; x.font = '600 11px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('新', X + 22, Y + 8); }
          else if (r.refund) k.nugget(x, X + 22, Y + 7.5, 4.5, 0.3);
          else for (let j = 0; j < KM; j++) { const on = j < (r.kasane != null ? r.kasane : KM); x.save(); x.translate(X + 11 + j * 7.5, Y + 7.5); x.rotate(Math.PI / 4); x.fillStyle = on ? '#b8862e' : 'rgba(0,0,0,0)'; x.fillRect(-2.4, -2.4, 4.8, 4.8); x.strokeStyle = on ? '#7a5418' : 'rgba(120,90,50,0.6)'; x.lineWidth = 1; x.strokeRect(-2.4, -2.4, 4.8, 4.8); x.restore(); }   /* 重ねの灯り：左から灯る */
          x.restore(); }); }
        // 音
        [0.18, 0.46].forEach((v, i) => { if (t + 0.3 >= v + 0.3 && t >= v) once('h' + i, () => sfx(k, 'blocked', { rate: 0.64, gain: 0.4 })); });
        st.forEach((z, i) => { if (z.lid > 0) once('l' + i, () => sfx(k, 'tap', { rate: 1.1 + 0.03 * (i % 4), gain: 0.5 })); if (z.draw > 0) once('d' + i, () => { if (isHi(i) && res[i].tier < 4) sfx(k, 'koiguchi', { gain: 0.8 }); }); if (z.draw >= 0.95) once('g' + i, () => { if (isHi(i)) sfx(k, 'glint', { rate: 1.15 - 0.08 * res[i].tier, gain: 0.7 + 0.1 * res[i].tier }); }); });
        if (mode === 'rack' && t >= tRack) once('rack', () => sfx(k, 'koiguchi', { gain: 0.8 }));
        if (mode === 'rack' && t >= tRack + 0.6 && !listEl) list();
      } catch (e) { console.error('[納め 10 連]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now: sh.now, osame: true, st: kits[0] && kits[0].st, sts: kits.map((z) => z.st), nOpen: () => order.length }; return CUR;
  }

  R.forgeOsame = { run, run10, plan1, plan10, cur: () => CUR, _clock: null };
})();
