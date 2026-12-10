// forge_show.js（GA、docs/135）：鍛冶場のガチャの演出（作り直し）。クラシックのスクリプト（swords.js・forge.js の後）。
//   鍛冶の手順そのものを演出にする：火入れ → 槌の数打 → （高い段だけ溜め）→ 焼き入れの湯気 → 刃文に沿って光が走る → 姿 → 銘と結果。
//   UI の枠や文字はほぼ出さない。段は、刃の色温度・槌の音の重さ・刃文の光の色（swords.js の TIERS の heat）でだんだん分かる。偽の昇格は使わない。
//   刀身は 3D（遊びと同じ renderer）：鎬造りの断面を反りに沿って伸ばした形を手続きで作り、刃文（swords.js の hamonF と同じ形）・地鉄・焼け・走る光をシェーダで描く。
//   2D の drawSword を寄りで大きく描くと、平たい板に見えた（shots/ga/still_a・still_b）。
(() => {
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const HAMON = { sugu: 0, notare: 1, gunome: 2, choji: 3, midare: 4, hitatsura: 5, fuji: 6 };
  const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map((c) => Math.pow(c, 2.2)); };

  // 刀身の形（長さ sg.len、鎺が x=0、切先が +x、刃が下 -y、厚みが z）。swords.js の drawSword と同じ姿の式
  function bladeGeo(THREE, sg) {
    const N = 140, L = sg.len, sori = 0.035 * sg.sori, w0 = 0.046 * sg.w, k0 = 1 - sg.kis, t0 = 0.0105;
    const C = (u) => [u * L, sori * Math.sin(Math.PI * Math.min(1, 0.92 * Math.pow(u, 0.92 / sg.pos))) + sori * 0.6 * u];
    const Wd = (u) => w0 * (1 - 0.32 * u) * (u > k0 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - k0) / sg.kis, 2))) * 0.85 + 0.15 * (1 - (u - k0) / sg.kis) : 1);
    // 断面：棟（上）→ 鎬（幅の 0.34）→ 刃先（下）。厚み：棟 0.55、鎬 1、刃先 0
    const ring = (u) => { const [x, y] = C(u), w = Wd(u), t = t0 * (1 - 0.45 * u) * (u > k0 ? 0.75 : 1); return { x, back: y, shin: y - w * 0.34, edge: y - w, tb: t * 0.55, ts: t }; };
    const pos = [], uv = [], idx = []; const strip = (fa, fb, va, vb) => { const b0 = pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, r = ring(u), A = fa(r), B = fb(r); pos.push(r.x, A[0], A[1], r.x, B[0], B[1]); uv.push(u, va, u, vb); }
      for (let i = 0; i < N; i++) { const a = b0 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
    strip((r) => [r.back, r.tb], (r) => [r.shin, r.ts], 0, 0.34);   // 表の鎬地
    strip((r) => [r.shin, r.ts], (r) => [r.edge, 0], 0.34, 1);       // 表の平地と刃
    strip((r) => [r.edge, 0], (r) => [r.shin, -r.ts], 1, 0.34);      // 裏
    strip((r) => [r.shin, -r.ts], (r) => [r.back, -r.tb], 0.34, 0);
    strip((r) => [r.back, -r.tb], (r) => [r.back, r.tb], 0, 0);     // 棟
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tip = ring(1); return { g, tip: [tip.x, tip.back], len: L, at: (u, v) => { const r = ring(clamp(u, 0, 1)); return [r.x, r.back + (r.edge - r.back) * v, 0.004]; } };   // at：刀身の上の点（u＝鎺→切先、v＝棟→刃先）
  }

  const VS = 'varying vec2 vU; varying vec3 vN, vW; void main(){ vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = `
    uniform float uHeat, uFire, uHead, uHamA, uKind, uSeed, uTime, uFrost, uScale; uniform vec3 uHeatCol, uHamCol, uFirePos; varying vec2 vU; varying vec3 vN, vW;
    float r1(float x){ return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }
    float hamon(float u){ float s = uSeed; int k = int(uKind + 0.5);
      if (k == 0) return 0.3 + 0.01 * sin(u * 40.0);
      if (k == 1) return 0.32 + 0.08 * sin(u * 9.0 + s);
      if (k == 2) { float p = fract(u * 16.0 + s); return 0.26 + 0.14 * pow(sin(3.14159 * p), 0.6); }
      if (k == 3) { float p = fract(u * 13.0 + s); return 0.24 + 0.16 * pow(sin(3.14159 * p), 2.0) + 0.06 * pow(max(0.0, sin(3.14159 * fract(p * 2.0))), 3.0); }
      if (k == 4) return 0.3 + 0.1 * sin(u * 11.0 + s) + 0.07 * sin(u * 27.0 + s * 3.0) + 0.05 * (r1(floor(u * 18.0)) - 0.5);
      if (k == 5) return 0.34 + 0.1 * sin(u * 14.0 + s) + 0.06 * sin(u * 31.0);
      float p = fract(u * 7.0 + s); return 0.24 + 0.2 * max(0.0, 1.0 - abs(p - 0.5) * 3.2); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    // 部屋：暗がり。炉の火（左下の低い位置、暖かい）と、天井の細い明かり取り（冷たい、刃の上の筋の光）
    vec3 env(vec3 r){ vec3 fd = normalize(uFirePos - vW); float c = max(dot(r, fd), 0.0), f = pow(c, 18.0) * 1.1 + pow(c, 220.0) * 7.0;
      float sky = smoothstep(0.55, 0.95, r.y) * 0.35 + pow(max(r.y, 0.0), 30.0) * 1.2; vec3 kd = normalize(vec3(0.5, 0.45, 0.75)); float key = pow(max(dot(r, kd), 0.0), 3.0) * 0.6 + pow(max(dot(r, kd), 0.0), 60.0) * 5.0;   /* 障子越しの柔らかい明かり（右上の前）＝刃の面の広い照りと、鎬の筋の光 */ sky += key; return vec3(1.0, 0.42, 0.14) * f * uFire + vec3(0.55, 0.6, 0.72) * sky + vec3(0.010, 0.009, 0.011); }
    void main(){
      vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;   /* 面の向きは見る側へそろえる（帯の巻きの向きに頼らない） */ float u = vU.x, v = vU.y;
      float hb = 1.0 - hamon(u) * (u > 0.88 ? 0.75 : 1.0);   // 刃文の境（v、棟 0 → 刃先 1）
      float grain = vnoise(vec2(u * 260.0, v * 9.0 + vnoise(vec2(u * 40.0, v * 3.0)) * 3.0));   // 地鉄の肌（板目）
      float ha = smoothstep(hb - 0.012, hb + 0.012, v);   // 刃（焼きの入った所）
      vec3 Nn = normalize(N + vec3(0.0, (grain - 0.5) * 0.08 * (1.0 - ha), 0.0));
      vec3 Rf = reflect(-V, Nn); float fr = 0.6 + 0.4 * pow(1.0 - max(dot(Nn, V), 0.0), 5.0);
      vec3 ji = env(Rf) * fr * mix(0.26, 0.46, grain) * vec3(0.7, 0.82, 1.08) + vec3(0.004, 0.006, 0.012);                       // 地：暗い鏡（青みの鋼）
      float edgeK = smoothstep(hb, 1.0, v);
      vec3 hz = vec3(0.74, 0.75, 0.78) * (0.42 + 0.26 * uFrost) * (0.8 + 0.4 * vnoise(vec2(u * 120.0, v * 30.0))) * (0.75 + 0.5 * uFire * 0.4) + env(Rf) * 0.22 + vec3(0.08) * edgeK;   // 刃：乳白に霞む（光を散らす）
      float nioi = exp(-pow((v - hb) / 0.012, 2.0)) * 0.12;   // 匂口：境の細い明るい線
      vec3 col = mix(ji, hz, ha) + vec3(0.85, 0.88, 0.95) * nioi;
      float nie = step(0.93, hash(floor(vec2(u * 900.0, v * 140.0)))) * exp(-pow((v - hb) / 0.035, 2.0));   // 沸（にえ）：境のきわの細かい粒
      // 走る光：切先（u=1）から茎（u=0）へ。境に沿う帯と、通った後に淡く残る
      float d = (1.0 - u) - uHead, win = exp(-pow(d / 0.09, 2.0)), trail = d < 0.0 ? 0.22 * exp(d / 0.45) : 0.0, band = exp(-pow((v - hb) / 0.03, 2.0));
      col += uHamCol * (band * (win * 9.0 + trail * 2.0) + nie * (win * 10.0 + trail * 2.4) + ha * (win * 2.6 + trail * 0.35)) * uHamA;   // 光は刃文の上（刃の白い所と境）だけ。刀身の外へ出さない
      // 焼け（熱い鉄）：芯ほど明るく、表に黒い酸化の皮（鉄肌）がまだらに乗る。打つたびに皮が落ちる（uScale が減る）。揺らぎは炉の息
      /* 熱い鉄：芯（鎬のあたりの厚い所）が段の色の白熱、外（刃先・棟）へ赤く冷える。炉の息で揺らぐ。鉄肌は細かい黒い皮（打つと飛ぶ＝2D の薄片） */
      float dv = v - 0.34, core = (dv < 0.0 ? exp(-pow(dv / 0.16, 2.0)) : exp(-pow(dv / 0.42, 2.0))) * (0.88 + 0.12 * vnoise(vec2(u * 30.0 - uTime * 0.5, v * 3.0)));   // 鎬（v=0.34）が一番熱い。棟の側は急に、刃先の側はゆっくり冷える
      float face = v < 0.34 ? 0.78 : 1.0;   // 鎬の稜線で明暗を割る（鎬地は少し暗い）
      vec3 hot = (core > 0.55 ? mix(vec3(1.0, 0.42, 0.08), uHeatCol * 2.4, smoothstep(0.55, 1.0, core)) : mix(vec3(0.14, 0.01, 0.0), vec3(1.0, 0.42, 0.08), smoothstep(0.05, 0.55, core))) * face * (0.96 + 0.04 * sin(uTime * 7.0 + u * 20.0));
      float scn = vnoise(vec2(u * 120.0, v * 9.0) + vec2(uSeed)) * 0.62 + vnoise(vec2(u * 380.0, v * 30.0)) * 0.38, sc = smoothstep(1.0 - uScale * 0.62, 1.0 - uScale * 0.62 + 0.025, scn);   // 鉄肌：黒い殻の斑（くっきり。被る量は打つたびに減る）
      col = mix(col, mix(hot, vec3(0.010, 0.007, 0.006) + hot * 0.04, sc), uHeat);
      col = col / (1.0 + col * 0.6); gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0); }`;

  // 場（シーン・カメラ・刀身・金床）を作る。s＝刀
  function stage(s) {
    const Lx = window.__slice, THREE = Lx && Lx.THREE; if (!THREE) return null;
    const S = R.swords, T = S.TIERS[s.tier], sg = S.sugata(s), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 390 / 844, 0.01, 20);
    const B = bladeGeo(THREE, sg), U = { uHeat: { value: 0 }, uHeatCol: { value: new THREE.Vector3(...lin('#ff6a2a')) }, uFire: { value: 1 }, uFirePos: { value: new THREE.Vector3(-0.4, -0.35, 0.5) }, uHead: { value: -1 }, uHamA: { value: 0 },
      uHamCol: { value: new THREE.Vector3(...lin(T.heat)) }, uKind: { value: HAMON[s.look.hamon] || 0 }, uSeed: { value: (s.i || 0) * 1.37 }, uTime: { value: 0 }, uFrost: { value: 0.5 }, uScale: { value: 0 } };
    const blade = new THREE.Mesh(B.g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide })); scene.add(blade);
    // 金床：刃の下の黒い鉄の塊。上の面の縁だけが火に照る
    // 金床：使い込んだ鉄。上の面に打ち傷（小さな窪みの縁が光る）、油の照り（正面の明かりの映り込み）、縁の欠け。熱い刀身の光が落ちる
    const anv = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.2), new THREE.ShaderMaterial({ uniforms: { uFire: U.uFire, uHeat: U.uHeat, uHeatCol: U.uHeatCol },
      vertexShader: 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform float uFire, uHeat; uniform vec3 uHeatCol; varying vec3 vP, vN, vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float top = step(0.5, vN.y); vec3 V = normalize(cameraPosition - vW); vec2 q = vP.xz * 70.0; vec2 c = floor(q), f = fract(q) - 0.5; vec2 o = vec2(h(c), h(c + 7.1)) - 0.5; float r = length(f - o * 0.6), rad = 0.06 + 0.12 * h(c + 3.3);
          float dent = step(0.72, h(c + 1.7)) * (smoothstep(rad, rad * 0.5, r) * -0.12 + smoothstep(rad * 0.85, rad, r) * smoothstep(rad * 1.2, rad, r) * 0.35);   // 打ち傷：中が暗く、縁が光る
          vec3 N = normalize(vN + top * vec3((vn(q * 0.7) - 0.5) * 0.25, 0.0, (vn(q * 0.7 + 9.0) - 0.5) * 0.25)); vec3 R = reflect(-V, N), kd = normalize(vec3(0.5, 0.45, 0.75));
          float oil = pow(max(dot(R, kd), 0.0), 18.0) * (0.35 + 0.65 * vn(vP.xz * 9.0)) * top;   // 油の照り（まだら）
          float edge = (1.0 - top) * step(0.5, vN.z) * smoothstep(0.012, 0.0, 0.15 - vP.y) * (0.4 + 0.6 * step(0.35, vn(vec2(vP.x * 80.0, 0.0))));   // 手前の縁（欠けで途切れる）
          vec3 base = vec3(0.012, 0.011, 0.012) * (0.7 + 0.6 * vn(q * 2.0)) * (1.0 + top * 0.6);
          vec3 col = base + vec3(0.09, 0.1, 0.12) * oil + vec3(0.05, 0.05, 0.055) * dent * top + vec3(0.6, 0.2, 0.06) * uFire * edge * 0.3
            + uHeatCol * uHeat * top * (exp(-abs(vP.z) / 0.02) * 0.2 + exp(-abs(vP.z) / 0.06) * 0.02);
          gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0); }` }));
    // 槌：鋼の頭と樫の柄。打つ時だけ画の上から振り下ろされる（render が位置を決める）
    const hamG = new THREE.Group(); { const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.1), new THREE.ShaderMaterial({ uniforms: { uFire: U.uFire, uHeat: U.uHeat, uHeatCol: U.uHeatCol },   /* 角のある鋼の頭（四角い断面）。打つ面（下）の縁に細い照り、刀身の熱が下から照る */
        vertexShader: 'varying vec3 vN, vW, vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uFire, uHeat; uniform vec3 uHeatCol; varying vec3 vN, vW, vP; void main(){ vec3 V = normalize(cameraPosition - vW), N = normalize(vN), R = reflect(-V, N); float s = pow(max(dot(R, normalize(vec3(0.5, 0.45, 0.75))), 0.0), 20.0) * 0.35; float ed = max(smoothstep(0.022, 0.025, abs(vP.x)), smoothstep(0.047, 0.05, abs(vP.z))) * smoothstep(-0.018, -0.025, vP.y); float under = smoothstep(0.0, -0.025, vP.y) * max(-N.y, 0.0); vec3 c = vec3(0.008, 0.008, 0.009) * (1.0 + 0.5 * step(0.5, abs(N.x))) + vec3(0.55, 0.6, 0.7) * s + vec3(0.9, 0.85, 0.78) * ed * 0.35 + uHeatCol * uHeat * under * 0.5; gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0); }' }));
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.5, 8), new THREE.MeshBasicMaterial({ color: 0x2a1a10 })); handle.rotation.z = Math.PI / 2; handle.position.set(-0.27, 0, 0);   /* 柄：頭の真ん中の穴から、画の外へ */ hamG.add(head, handle); hamG.visible = false; scene.add(hamG); }
    anv.position.set(0.48, -0.162, 0.02); scene.add(anv);
    return { THREE, scene, cam, blade, anv, ham: hamG, U, B, T, s };
  }

  // 1 コマ描く。ph＝{ heat, heatCol, fire, head, hamA, cam:[x,y,z], look:[x,y,z], anvil }
  function render(st, ph, t) {
    const Lx = window.__slice, r = Lx.renderer, U = st.U, sz = r.getSize(new st.THREE.Vector2());
    U.uHeat.value = ph.heat || 0; if (ph.heatCol) U.uHeatCol.value.set(...lin(ph.heatCol)); U.uFire.value = ph.fire == null ? 1 : ph.fire; U.uHead.value = ph.head == null ? -1 : ph.head; U.uHamA.value = ph.hamA || 0; U.uTime.value = t || 0; U.uScale.value = ph.scale || 0;
    const up = ph.up || 0; st.blade.rotation.set(-(ph.lay || 0) * Math.PI / 2, (ph.tilt || 0), up * Math.PI / 2);   /* lay：金床に平らに寝かせる */ st.blade.position.set(-(ph.slide || 0), 0, 0); st.blade.scale.set(1, ph.wk || 1, 1);   // up：寝かせる（打つ）0 → 立てる（姿）1
    st.anv.visible = (ph.anvil || 0) > 0.5; if (st.ham) { st.ham.visible = ph.ham != null; if (ph.ham != null) { const k = ph.ham; st.ham.position.set(ph.hamX || 0.62, 0.042 + 0.22 * k, 0.012); st.ham.rotation.set(0, ph.hamYaw == null ? -1.15 : ph.hamYaw, -0.25 - 0.7 * k); } }   /* ham：0＝刀身に当たった瞬間、1＝振り上げた所 */ st.cam.aspect = sz.x / sz.y; st.cam.position.set(...ph.cam); st.cam.up.set(...(ph.camUp || [0, 1, 0])); st.cam.lookAt(...ph.look); st.cam.updateProjectionMatrix();
    // 遊びの canvas には深度の層が無い（depth:false。遊びは後処理の描き先で深度を持つ）：深度付きの描き先に描いてから、画面へ写す
    const pw = Math.round(sz.x * r.getPixelRatio()), phh = Math.round(sz.y * r.getPixelRatio()), THREE = st.THREE;
    if (!st.rt || st.rt.width !== pw || st.rt.height !== phh) { if (st.rt) st.rt.dispose(); st.rt = new THREE.WebGLRenderTarget(pw, phh, { depthBuffer: true, samples: 4 }); }
    if (!st.blit) { st.blitS = new THREE.Scene(); st.blitC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); st.blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; void main(){ gl_FragColor = texture2D(t, vU); }' })); st.blitS.add(st.blit); }
    r.setRenderTarget(st.rt); r.setClearColor(0x050306, 1); r.clear(true, true, false); r.render(st.scene, st.cam);
    st.blit.material.uniforms.t.value = st.rt.texture; r.setRenderTarget(null); r.render(st.blitS, st.blitC);
  }

  // ───────────────────────── 通し（単発） ─────────────────────────
  //   拍（秒）：火入れ 0 → 槌（並 3 打・宝刀より上 4 打。国宝刀より上は最後の打の前に溜め）→ 焼き入れ → 刃文の光 → 姿 → 結果。並で 3.8 秒、国宝刀で 5.3 秒
  function plan1(tier) {
    const n = tier >= 2 ? 4 : 3, hold = tier >= 3 ? 0.55 + 0.1 * (tier - 3) : 0, hits = []; let t = 0.6;
    for (let i = 0; i < n; i++) { if (i === n - 1) t += hold; hits.push(t); t += 0.45; }
    const tq = hits[n - 1] + 0.35, tHam = tq + 0.55, hamDur = 0.9 + 0.15 * tier, tPose = tHam + hamDur, tRes = tPose + 0.5;
    return { n, hold, hits, tHold: hold ? hits[n - 2] + 0.3 : -1, tq, tHam, hamDur, tPose, tRes, beats: [...hits, tq, tHam, tPose, tRes] };
  }
  const CSS = `.kz-gs{position:fixed;inset:0;z-index:200;touch-action:none;user-select:none;-webkit-user-select:none;color:#efe9df}
    .kz-gs canvas.fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .kz-gs .skip{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:14px;min-width:84px;height:36px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(239,233,223,.28);border-radius:18px;background:rgba(10,8,12,.35);font:500 13px/1 var(--f-got,system-ui);letter-spacing:.12em;color:rgba(239,233,223,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    .kz-gs .mei{position:absolute;right:calc(14% - 10px);top:16%;writing-mode:vertical-rl;font-family:var(--f-min,serif);font-size:44px;letter-spacing:.18em;opacity:0;transition:opacity .9s ease;text-shadow:0 0 18px rgba(0,0,0,.8)}
    .kz-gs .mei small{display:block;font-size:12px;letter-spacing:.3em;margin-left:10px;opacity:.75}
    .kz-gs .mei.on{opacity:1}
    .kz-gs .res{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 18px);padding:16px 16px 14px;border-top:1px solid rgba(239,233,223,.16);background:linear-gradient(180deg,rgba(6,4,8,0),rgba(6,4,8,.72) 30%);opacity:0;transform:translateY(8px);transition:opacity .5s ease,transform .5s ease}
    .kz-gs .res.on{opacity:1;transform:none}
    .kz-gs .res .tr{font:500 12px/1.4 var(--f-got,system-ui);letter-spacing:.24em}
    .kz-gs .res .ln{display:flex;align-items:baseline;gap:14px;margin:6px 0 14px;font:400 13px/1.4 var(--f-got,system-ui);color:rgba(239,233,223,.8)}
    .kz-gs .res .ln b{font:500 22px/1 var(--f-num,var(--f-got,system-ui));color:#efe9df;letter-spacing:.02em}
    .kz-gs .res .bar{display:flex;gap:10px}
    .kz-gs .res button{flex:1 1 0;height:46px;display:flex;align-items:center;justify-content:center;padding:0 8px;border:1px solid rgba(239,233,223,.3);border-radius:4px;background:rgba(20,16,22,.6);color:#efe9df;font:500 15px/1 var(--f-got,system-ui);letter-spacing:.14em;white-space:nowrap}
    .kz-gs .res button.go{background:#e9dcc4;color:#16110e;border-color:#e9dcc4}
    .kz-gs .res button:disabled{opacity:.55}`;
  let cssOn = false; const css = () => { if (cssOn) return; cssOn = true; const e = document.createElement('style'); e.textContent = CSS; document.head.appendChild(e); };
  const W2 = () => R.swords;
  const sfx = (n, o) => { try { if (R.audio && R.audio.sfx) R.audio.sfx(n, o); } catch (e) { /* 無音でも進む */ } };
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  let CUR = null;

  // res：[{ id, tier, isNew, togi, refund, prev }]（1 振り）、o：{ after, n, eq0, demo }
  function run(res, o = {}) {
    if (CUR) CUR.end(true); css();
    const S = R.swords, r0 = res[0], s = S.get(r0.id), tier = s.tier, T = S.TIERS[tier], pl = plan1(tier), Lx = window.__slice, st = stage(s); if (!st || !Lx || !Lx.renderer) return null;
    const el = $('div', 'kz-gs'), fx = $('canvas', 'fx'), skip = $('button', 'skip', 'スキップ'), mei = $('div', 'mei', `<small>${T.name}</small>${s.name}`); el.append(fx, mei, skip); document.body.appendChild(el);
    // 3D は遊びの画面の canvas に描く：その canvas を含まない物（ホーム・鍛冶場の画面）を隠し、遊びの tick を止める
    const cv = Lx.renderer.domElement, hidden = []; for (const c of document.body.children) if (c !== el && !c.contains(cv) && c.tagName !== 'SCRIPT' && c.tagName !== 'STYLE') { hidden.push([c, c.style.visibility]); c.style.visibility = 'hidden'; }
    const tick0 = Lx.tick; Lx.tick = () => {};
    const k = Math.min(2, window.devicePixelRatio || 1), w = el.clientWidth || 390, h = el.clientHeight || 844; fx.width = Math.round(w * k); fx.height = Math.round(h * k); const x = fx.getContext('2d'); x.scale(k, k);
    const t0 = performance.now(); let jump = 0, raf = 0, done = false, resEl = null; const played = {}, sparks = [];
    const now = () => (R.forgeShow._clock != null ? R.forgeShow._clock : (performance.now() - t0) / 1000) + jump;   // _clock：撮影の道具が時刻を決める（動画を一定の間隔で撮る）
    const next = () => { const t = now(), b = pl.beats.find((v) => v > t + 0.02); if (b != null) jump += b - t; };
    skip.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); const t = now(); if (t < pl.tRes) { jump += pl.tRes - t; played.skipped = 1; } });
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); if (now() < pl.tRes) next(); });
    const end = (quiet) => { if (done) return; done = true; cancelAnimationFrame(raf); Lx.tick = tick0; for (const [c, v] of hidden) c.style.visibility = v; el.remove(); st.blade.geometry.dispose(); st.blade.material.dispose(); st.anv.geometry.dispose(); st.anv.material.dispose(); if (st.rt) st.rt.dispose(); if (st.blit) { st.blit.geometry.dispose(); st.blit.material.dispose(); } CUR = null; if (!quiet && o.after) o.after(); };
    const once = (key, at, fn) => { if (played[key] || now() < at) return; played[key] = 1; if (!played.skipped) fn(); };
    const dull = '#7a1604', heatAt = (t) => { const done = pl.hits.filter((v) => v <= t).length; return mixHex(dull, T.heat, Math.min(1, done / pl.n)); };
    // 打つ所（画面）：刃の真ん中を、打つ時のカメラで写した位置
    const hitPx = () => { const v = new st.THREE.Vector3(0.62, 0.012, 0.0).project(st.cam); /* 槌の当たる所 */ return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h]; };
    const result = () => { const e0 = S.get(o.eq0 || S.equipped().id), pw = S.powNum(s.id), state = r0.isNew ? '初入手' : r0.refund ? `玉鋼 ＋${r0.refund}` : `研ぎ ＋${r0.togi}`, d = pw - S.powNum(e0.id);
      resEl = $('div', 'res'); resEl.innerHTML = `<div class="tr" style="color:${T.ui}">${T.name}</div><div class="ln"><span>${state}</span><span>威力 <b>${pw}</b></span>${e0.id !== s.id && d ? `<span>${d > 0 ? '＋' : '−'}${Math.abs(d)}</span>` : ''}</div>`;
      const bar = $('div', 'bar'); resEl.appendChild(bar);
      const back = $('button', '', '戻る'); back.addEventListener('click', () => end()); bar.appendChild(back);
      if (S.equipped().id !== s.id) { const g = $('button', 'go', '装備する'); g.addEventListener('click', () => { S.equip(s.id); g.textContent = '装備中'; g.disabled = true; sfx('tap', { gain: 1 }); }); bar.appendChild(g); }
      if (!o.demo && o.n && R.forge && R.meta) { const cost = o.n === 10 ? R.forge.RULE.ten : R.forge.RULE.one; if (R.meta.tama() >= cost) { const a = $('button', '', 'もう1回'); a.addEventListener('click', () => { end(true); R.forge.buy(o.n, o.after); }); bar.appendChild(a); } }
      el.appendChild(resEl); requestAnimationFrame(() => resEl.classList.add('on')); skip.style.display = 'none'; };
    const frame = () => { if (done) return; const t = now();
      try {
        const forging = t < pl.tq, fire = sm(0, 0.5, t) * (pl.tHold > 0 && t > pl.tHold && t < pl.tq ? 1.35 : 1);
        let ph;
        if (forging) { const last = pl.hits.filter((v) => v <= t).pop(), since = last != null ? t - last : 9, shake = Math.exp(-since * 18) * 0.008, pz = sm(0, pl.tq, t), nx = pl.hits.find((v) => v > t - 1e-4);
          // 槌：次の打の 0.22 秒前から加速して振り下ろし（1→0）、当たった後は 0.5 まで跳ね返り、次の振り上げへ
          let hk = 1; if (nx != null && t > nx - 0.22) { const a = (t - (nx - 0.22)) / 0.22; hk = 1 - a * a; } else if (last != null && since < 0.3) hk = 0.5 * Math.sin(Math.min(1, since / 0.3) * Math.PI / 2); else if (last != null) hk = 0.5 + 0.5 * sm(0.3, 0.45, since);
          ph = { heat: 0.92, heatCol: heatAt(t), scale: clamp(0.85 * (1 - pl.hits.filter((v) => v <= t).length / Math.min(3, pl.n)), 0, 1), wk: 0.83, fire, hamA: 0, anvil: 1, lay: 1, ham: t > 0.25 ? hk : null, hamYaw: -0.75,
            cam: [0.74 - 0.03 * pz, 0.98 - 0.08 * pz - shake, 0.6 - 0.03 * pz], look: [0.8, -shake, 0.0], camUp: [1, 0.2, -0.5] }; }
        else { const q = t - pl.tq, cool = 1 - sm(0, 0.35, q), up = sm(pl.tHam, pl.tPose + 0.3, t), hd = (t - pl.tHam) / pl.hamDur;
          ph = { heat: 0.92 * cool, heatCol: T.heat, scale: 0, fire: 0.45, head: hd, hamA: t > pl.tHam ? 1 - 0.4 * sm(pl.tPose, pl.tPose + 0.6, t) : 0, anvil: 0, up: 1, tilt: 0.45,
            cam: [0.05, 0.86 - 0.26 * up, 1.05 + 0.95 * up], look: [0, 0.8 - 0.25 * up, 0] }; }
        render(st, ph, t);
        // 火の粉（打つたび。色＝その時の鉄の色）と、槌の影
        x.clearRect(0, 0, w, h);
        if (forging) { const g = x.createRadialGradient(-w * 0.1, h * 0.12, 0, -w * 0.1, h * 0.12, h * 0.55); g.addColorStop(0, `rgba(255,96,30,${0.16 * fire})`); g.addColorStop(1, 'rgba(255,96,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // 奥の炉の火（暗がりの中の気配）
        else { const g = x.createRadialGradient(w * 0.15, h * 1.05, 0, w * 0.15, h * 1.05, h * 0.8); g.addColorStop(0, 'rgba(120,52,24,0.14)'); g.addColorStop(1, 'rgba(120,52,24,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }   // 姿：左下に炉の名残り
        // 熱い刀身の光のにじみ（刀身に沿って、加算の太い線を 2 本。空気と金床の面に光が回る）
        if (forging) { const pts2 = []; for (let i = 0; i <= 24; i++) { const lp = st.B.at(0.18 + 0.82 * i / 24, 0.4), v3 = new st.THREE.Vector3(...lp).applyMatrix4(st.blade.matrixWorld).project(st.cam); pts2.push([(v3.x * 0.5 + 0.5) * w, (0.5 - v3.y * 0.5) * h]); }
          const hc = heatAt(t), hk = 0.6 + 0.4 * (pl.hits.filter((v) => v <= t).length / pl.n); x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
          for (const [lw, al] of [[54, 0.05], [26, 0.09], [12, 0.12]]) { x.strokeStyle = rgbaHex(hc, al * hk); x.lineWidth = lw; x.beginPath(); pts2.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.stroke(); } x.restore(); }
        // 火花（打つたび。打点から低く速く飛び、金床の面で跳ねる。色＝その時の鉄の色から橙へ）と、鉄肌の黒い薄片
        pl.hits.forEach((ht, i) => { if (t >= ht && !played['sp' + i]) { played['sp' + i] = 1; const [px, py] = hitPx(), c = heatAt(ht), R0 = (k) => hr(i * 97 + k, 5);
          for (let j = 0; j < 40; j++) { const sd = R0(j) < 0.5 ? -1 : 1, a = 0.1 + 0.75 * R0(j + 300), sp = 480 + 640 * R0(j + 600), bounce = R0(j + 1500) < 0.27;   // 2〜3 割は金床で跳ねる
            const ox = sd * (14 + 10 * R0(j + 1800)), oy = 4 * (R0(j + 1900) - 0.5); sparks.push({ k: 's', x: px + ox, y: py + oy, vx: sd * Math.cos(a) * sp, vy: -Math.sin(a) * sp, t: ht, c, life: 0.5 + 0.45 * R0(j + 900), gy: bounce ? py + oy + 8 + 22 * R0(j + 1200) : 1e9 }); }
          for (let j = 0; j < 4; j++) { const an = R0(j + 2000) * Math.PI * 2, sp = 500 + 400 * R0(j + 2100); sparks.push({ k: 'b', x: px, y: py, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 200, t: ht + 0.02 * j, life: 0.35 + 0.15 * R0(j + 2200) }); }   // 手前へ大きくぼけて飛ぶ粒
          for (let j = 0; j < 12; j++) { const sd = R0(j + 50) < 0.5 ? -1 : 1, a = 0.4 + 0.9 * R0(j + 350), sp = 180 + 320 * R0(j + 650); sparks.push({ k: 'f', x: px, y: py, vx: sd * Math.cos(a) * sp, vy: -Math.sin(a) * sp, t: ht, life: 0.55 + 0.3 * R0(j + 950), r0: R0(j + 1250) * 6, sz: 3 + 4 * R0(j + 1550), gy: py + 16 }); } } });
        // 1 粒の位置（a 秒後）：重力で曲がる弧。gy（金床の面）に当たったら、速さの 3 割で跳ね返る
        const posAt = (p, a, G) => { let X = p.x + p.vx * a, Y = p.y + p.vy * a + G * a * a * 0.5; if (Y > p.gy) { const tb = Math.max(0, (-p.vy - Math.sqrt(Math.max(0, p.vy * p.vy + 2 * G * (p.gy - p.y)))) / -G), bx = p.x + p.vx * tb, vyb = -(p.vy + G * tb) * 0.32, a2 = a - tb; X = bx + p.vx * 0.55 * a2; Y = Math.min(p.gy, p.gy + vyb * a2 + G * a2 * a2 * 0.5); } return [X, Y]; };
        x.save(); x.lineCap = 'round';
        for (const p of sparks) { const a = t - p.t; if (a < 0 || a > p.life) continue; const f = 1 - a / p.life;
          if (p.k === 's') { const G = 1500; x.globalCompositeOperation = 'lighter'; const tail = [], N = 7; for (let k = 0; k <= N; k++) tail.push(posAt(p, Math.max(0, a - 0.11 * k / N), G));   // 尾：0.11 秒前までの弧
            for (let k = 0; k < N; k++) { const q0 = tail[k], q1 = tail[k + 1], ff = 1 - k / N; x.strokeStyle = rgbaHex(mixHex('#ffb040', '#c02a08', 1 - ff), 0.85 * f * ff); x.lineWidth = 1.8 * ff + 0.4; x.beginPath(); x.moveTo(q0[0], q0[1]); x.lineTo(q1[0], q1[1]); x.stroke(); }
            x.fillStyle = rgbaHex('#ffd890', f); x.beginPath(); x.arc(tail[0][0], tail[0][1], 1.2, 0, Math.PI * 2); x.fill(); }
          else if (p.k === 'b') { x.globalCompositeOperation = 'lighter'; const X = p.x + p.vx * a, Y = p.y + p.vy * a + 600 * a * a, r = 6 + 90 * a, g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, `rgba(255,150,60,${0.32 * f})`); g.addColorStop(0.6, `rgba(255,110,40,${0.12 * f})`); g.addColorStop(1, 'rgba(255,110,40,0)'); x.fillStyle = g; x.fillRect(X - r, Y - r, r * 2, r * 2); }
          else { const [X, Y] = posAt(p, a, 1300); x.globalCompositeOperation = 'source-over'; x.save(); x.translate(X, Y); x.rotate(p.r0 + a * 14); x.fillStyle = `rgba(14,10,9,${0.92 * f})`; x.fillRect(-p.sz / 2, -p.sz * 0.35, p.sz, p.sz * 0.7); x.restore(); } }
        x.restore();
        pl.hits.forEach((ht) => { const d = ht - t; if (d > 0 && d < 0.14) { const [px, py] = hitPx(), g = x.createRadialGradient(px, py, 0, px, py, 160); g.addColorStop(0, `rgba(0,0,0,${0.5 * (1 - d / 0.14)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } });   // 槌が振り下ろされる影
        // 湯気：焼き入れから。画面を下から覆って、晴れる
        if (t > pl.tq - 0.05 && t < pl.tHam + 0.8) { const q = t - pl.tq, a = sm(-0.05, 0.2, q) * (1 - sm(0.3, 0.72, q)); steam(x, w, h, q, a); }
        // 音
        once('fire', 0.02, () => sfx('kaze', { rate: 0.5, gain: 0.5 }));
        pl.hits.forEach((ht, i) => once('h' + i, ht, () => { sfx('blocked', { rate: 0.66 - 0.04 * tier + 0.02 * (i % 2), gain: 1.0 + 0.1 * tier }); sfx('don', { rate: 0.72 - 0.05 * tier, gain: 0.45 + 0.15 * tier + (i === pl.n - 1 ? 0.3 : 0) }); }));
        if (pl.tHold > 0) once('hold', pl.tHold, () => sfx('inhale', { rate: 0.6, gain: 0.7 }));
        once('q', pl.tq, () => sfx('quench', { gain: 0.9 }));
        once('ham', pl.tHam, () => sfx('glint', { rate: 1.15 - 0.1 * tier, gain: 0.8 + 0.15 * tier }));
        once('pose', pl.tPose, () => sfx('koiguchi', { gain: 1.0 }));
        if (t >= pl.tPose - 0.1) mei.classList.add('on');
        if (t >= pl.tRes && !resEl) result();
      } catch (e) { console.error('[鍛冶の演出]', e); end(); return; }
      raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    CUR = { end, el, pl, now, st }; return CUR;
  }
  let FOG2 = null; const fog = () => { if (FOG2) return FOG2; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 80; i++) { const r = 20 + 40 * hr(i, 3), px = r + (256 - 2 * r) * hr(i, 1), py = r + (256 - 2 * r) * hr(i, 2), gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(235,232,228,${0.06 + 0.08 * hr(i, 4)})`); gr.addColorStop(1, 'rgba(235,232,228,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); } FOG2 = c; return c; };
  function steam(x, w, h, q, a) { if (a <= 0.003) return; const f = fog(); x.save(); for (let i = 0; i < 10; i++) { const sz = w * (1.1 + 0.9 * hr(i, 43)), sx = w * (hr(i, 41) * 1.2 - 0.6), sy = h * (0.85 - 0.75 * hr(i, 45)) - q * h * (0.25 + 0.2 * hr(i, 42));
    x.globalAlpha = clamp(a * (0.7 + 0.5 * hr(i, 44)), 0, 1); x.drawImage(f, sx, sy, sz, sz); } x.restore(); }
  const hr = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 0.5) * 43758.5453; return v - Math.floor(v); };
  const hx = (hh) => { const n = parseInt(hh.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mixHex = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const rgbaHex = (hh, al) => { const c = hx(hh); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(al, 0, 1).toFixed(3)})`; };

  R.forgeShow = { stage, render, bladeGeo, sm, run, plan1 };
})();
