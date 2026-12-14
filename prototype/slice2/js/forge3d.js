// forge3d.js（GA、docs/146 §15）：鍛えの場（3D）。人は映さず、金床の上の赤めた刀身を寄りで撮る。オーナー 2026-12-14「抜本的に作り直してよ」。
//   槌は画の外から入って打つ。打つたびに：刀身の赤熱が白く跳ねる、火花は本物の粒（重さで落ち、床で跳ね、白→黄→赤→消え）、酸化の鱗が剥がれて飛ぶ、当たりで画が止まり揺れる。
//   段で打つ数と最後が変わる（forge_lux.beats）。重い一打（国宝刀以上）は焼き入れ：刀身が水へ沈み、蒸気が噴き上がり、刃文が浮かぶ（神器刀は属性の色が刃に走る）。
//   カメラ：寄り・低い角度、後ろの炉はぼけた光の玉。打つごとに少し角度が回る。最後に引いて、箱の場の灯明へ（暗転なし）。?forge3d=0 で障子（forge_shoji.js）。
(function () {
  'use strict';
  const R = window.RIDE = window.RIDE || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ease = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const hr = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  const ON = (() => { try { return new URLSearchParams(location.search).get('forge3d') !== '0'; } catch (e) { return true; } })();
  const ELEMC = { wind: [0.55, 1.0, 0.9], thunder: [0.6, 0.72, 1.0], fire: [1.0, 0.55, 0.25] };

  // 暗い鍛冶場の質（金床の鉄・槌の頭・柄の木・床の土）：炉の火（後ろ）と刀身の熱（下から）と、当たりの白い光
  const VS = 'varying vec3 vP, vN, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const FS = `uniform float uKind, uHeatK, uHit, uFade; uniform vec3 uForge, uHot, uHitP; varying vec3 vP, vN, vW;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main(){ int k = int(uKind + 0.5); vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
      vec3 alb; float sp = 0.3, sh = 40.0;
      if (k == 0) { vec2 q2 = vP.xz + vP.yy * vec2(0.7, 1.3); float g = vn(q2 * 60.0) * 0.6 + vn(q2 * 220.0) * 0.4, pit = smoothstep(0.72, 0.8, vn(q2 * 90.0 + 3.0)); alb = vec3(0.028, 0.027, 0.026) * (0.7 + 0.6 * g) * (1.0 - 0.4 * pit); sp = 0.7 * (0.6 + 0.4 * g); sh = 70.0; }   /* 金床：使い込んだ鉄 */
      else if (k == 1) { alb = vec3(0.03, 0.029, 0.028) * (0.8 + 0.3 * vn(vP.xy * 80.0)); sp = 0.8; sh = 80.0; }   /* 槌の頭 */
      else if (k == 2) { float gr = vn(vec2(vP.y * 6.0, vP.x * 120.0)); alb = vec3(0.16, 0.09, 0.05) * (0.7 + 0.5 * gr); sp = 0.15; sh = 12.0; }   /* 柄の木 */
      else { float g = vn(vP.xz * 8.0) * 0.6 + vn(vP.xz * 40.0) * 0.4; alb = vec3(0.014, 0.01, 0.008) * (0.6 + 0.6 * g); sp = 0.03; sh = 8.0; }   /* 床の土 */
      vec3 Lf = normalize(uForge - vW); float df = max(dot(N, Lf), 0.0), rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
      vec3 fc = vec3(1.0, 0.42, 0.12), col = alb * (0.02 + 0.6 * df) * fc + fc * pow(max(dot(reflect(-Lf, N), V), 0.0), sh) * sp * 0.9 + fc * rim * 0.25 * sp;   /* 炉の火は後ろから：縁が光る */
      vec3 dh = uHot - vW; float hd = dot(dh, dh), hk = uHeatK / (1.0 + hd * 40.0); col += (alb * 2.2 * max(dot(N, normalize(dh)), 0.0) + vec3(sp * 0.15)) * vec3(1.0, 0.36, 0.08) * hk;   /* 刀身の熱が下から照らす */
      vec3 dq = uHitP - vW; float qd = dot(dq, dq); col += (alb * 3.0 + vec3(sp * 0.25)) * vec3(1.0, 0.85, 0.6) * uHit / (1.0 + qd * 120.0);   /* 当たりの白い光 */
      col = col / (1.0 + col * 0.5); gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)) * uFade, 1.0); }`;

  function forge3d(THREE, s) {
    const F = R.forgeShow, st = F && F.stage(s); if (!st) return null;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 390 / 844, 0.02, 30), U = { uForge: { value: new THREE.Vector3(-1.6, 0.6, -1.4) }, uHot: { value: new THREE.Vector3(0.2, 0.06, 0) }, uHeatK: { value: 1 }, uHit: { value: 0 }, uHitP: { value: new THREE.Vector3() }, uFade: { value: 1 } };
    const mat = (k) => new THREE.ShaderMaterial({ uniforms: Object.assign({ uKind: { value: k } }, U), vertexShader: VS, fragmentShader: FS });
    // 刀身（forge_show の刀身：赤熱・鉄肌・刃文の質）を、金床の上に寝かせる（面を上）
    st.scene.remove(st.blade); if (st.anv) { st.anv.geometry.dispose(); st.anv.material.dispose(); } if (st.ham) st.ham.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
    const G = new THREE.Group(); G.rotation.y = 1.0; scene.add(G);   /* 刀身と金床は、画の奥へ斜めに伸びる向き（縦の画に合う） */
    const blade = st.blade, BU = st.U, B = st.B, L = B.len; blade.rotation.set(-Math.PI / 2, 0, 0); blade.position.set(-L * 0.45, 0.062, 0.02); G.add(blade);
    // 金床：上の面が少し広い鉄の塊（角の丸い押し出し）、角の縁が炉の火に光る
    const anv = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.34, 1, 1, 1), mat(0)); anv.position.set(0.05, -0.19, 0); G.add(anv);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), mat(3)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.44; scene.add(floor);
    // 槌：手槌の頭（鉄）と柄（木）。画の外（右上）の手元を軸に振る
    const ham = new THREE.Group(), hh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), mat(1)), hd = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.55, 10), mat(2));
    hh.position.set(0, 0, 0); hd.rotation.x = Math.PI / 2; hd.position.set(0, 0, 0.3); ham.add(hh, hd); scene.add(ham);   /* lookAt：+z が手元を向く。頭は柄に直角 */
    // 後ろの炉：ぼけた光の玉（浅い被写界深度の代わり）
    const bok = new THREE.Group(); const bm = (c, a) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Vector3(...c) }, uA: { value: a } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vU; void main(){ float d = length(vU - 0.5) * 2.0, k = smoothstep(1.0, 0.75, d) * (0.75 + 0.25 * d) + 0.25 * exp(-d * d * 3.0); gl_FragColor = vec4(uC * k * uA, 1.0); }' });
    for (let i = 0; i < 9; i++) { const r = 0.18 + 0.4 * hr(i, 3), m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), bm([1.0, 0.45 + 0.25 * hr(i, 5), 0.12], 0.22 + 0.3 * hr(i, 7))); m.position.set(-1.1 + 2.2 * hr(i, 9), -0.1 + 1.1 * hr(i, 11), -0.6 * hr(i, 13)); bok.add(m); }
    const forgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.8), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0.6 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uA; varying vec2 vU; void main(){ vec2 d = (vU - vec2(0.45, 0.35)) * vec2(1.0, 1.6); float k = exp(-dot(d, d) * 6.0); gl_FragColor = vec4(vec3(1.0, 0.38, 0.1) * k * uA, 1.0); }' }));
    forgeGlow.position.set(-0.2, 0.1, -0.8); bok.add(forgeGlow); scene.add(bok);
    // 火花（粒）：重さで落ち、床で 1 度跳ねる。色は熱で白→黄→赤→消え。尾は線
    const NS = 320, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3), ss = new Float32Array(NS), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(ss, 1));
    const sparks = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      vertexShader: 'attribute float aS; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 4.0); gl_FragColor = vec4(vC * a, 1.0); }' })); sparks.frustumCulled = false; scene.add(sparks);
    const tp = new Float32Array(NS * 6), tc = new Float32Array(NS * 6), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
    const trails = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); trails.frustumCulled = false; scene.add(trails);
    // 鱗（酸化の皮）：黒い小片が剥がれて飛ぶ
    const NF = 60, fp = new Float32Array(NF * 3), fs2 = new Float32Array(NF), fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aS', new THREE.BufferAttribute(fs2, 1));
    const flakes = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float aS; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'void main(){ vec2 q = gl_PointCoord - 0.5; if (abs(q.x) + abs(q.y) * 1.6 > 0.5) discard; gl_FragColor = vec4(0.02, 0.015, 0.012, 0.95); }' })); flakes.frustumCulled = false; scene.add(flakes);
    // 蒸気（焼き入れ）：柔らかい白い玉が噴き上がる
    const NV = 70, vp = new Float32Array(NV * 3), va = new Float32Array(NV), vs = new Float32Array(NV), vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.BufferAttribute(vp, 3)); vg.setAttribute('aA', new THREE.BufferAttribute(va, 1)); vg.setAttribute('aS', new THREE.BufferAttribute(vs, 1));
    const steam = new THREE.Points(vg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute float aA, aS; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aS / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, d) * vA; gl_FragColor = vec4(vec3(0.85, 0.82, 0.78) * (0.6 + 0.4 * (1.0 - d)), a * 0.32); }' })); steam.frustumCulled = false; scene.add(steam);
    // 水（焼き入れの槽）：刀身の手前の下に、暗い水面。焼き入れの時だけ見える
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.8), new THREE.ShaderMaterial({ transparent: true, uniforms: { uT: { value: 0 }, uA: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uT, uA; varying vec2 vU; void main(){ float r = sin(length(vU - vec2(0.45, 0.5)) * 60.0 - uT * 18.0) * 0.5 + 0.5; vec3 c = vec3(0.02, 0.03, 0.035) + vec3(1.0, 0.4, 0.1) * 0.06 * r; gl_FragColor = vec4(c, uA); }' }));
    water.rotation.x = -Math.PI / 2; water.visible = false; scene.add(water);
    const trough = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.9), mat(2)); trough.visible = false; scene.add(trough); const QP = new THREE.Vector3(0, -0.2, -3.0);   /* 水槽（木）：金床から離れた所。焼き入れの寄りで映す */   /* 水槽（木）：焼き入れの時だけ、手前の低い所に */
    let rt = null; const blitS = new THREE.Scene(), blitC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), blit = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, uA: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; uniform float uA; varying vec2 vU; void main(){ vec4 c = texture2D(t, vU); vec2 q = vU - 0.5; float vg = smoothstep(0.85, 0.25, length(q * vec2(1.0, 0.75))); gl_FragColor = vec4(c.rgb * (0.4 + 0.6 * vg), uA); }' })); blit.frustumCulled = false; blitS.add(blit);
    // 打つ所：刀身の上を、打つたびに切先へ少しずつ進む
    const hitX = (i, n) => -L * 0.45 + L * (0.22 + 0.5 * (n > 1 ? i / (n - 1) : 0.5)), W3 = (x, y, z) => G.localToWorld(new THREE.Vector3(x, y, z));
    const el4 = s.tier >= 4 && K() ? K().elemOf(s) : null;
    function K() { return R.forgeShow && R.forgeShow.kit; }
    function pose(t, plan) {
      const st2 = plan.st, n = st2.length, quench = st2.some((x) => x.heavy), last = st2[n - 1], tq = quench ? last.t : 99;
      // 槌：直前の振り下ろし（0.09 秒）、当たりで止め（0.05）、跳ねて上へ抜ける
      let hk = 1, hi = 0; st2.forEach((x, i) => { if (quench && i === n - 1) return; const a = t - x.t; if (a > -0.16 && a < 0.3) { hi = i; hk = a < -0.09 ? 0.6 + 0.4 * ((-a - 0.09) / 0.07) : a < 0 ? 0.6 * Math.pow(-a / 0.09, 2.2) : a < 0.05 ? 0 : sm(0.05, 0.3, a) * 1.0; } });
      G.updateMatrixWorld(true); const hx = hitX(hi, n), hp = W3(hx, 0.105, 0.02), piv = hp.clone().add(new THREE.Vector3(0.18, 0.62, -0.12)), ang = 1.15 * hk, dv = hp.clone().sub(piv), ax = new THREE.Vector3(1, 0, 1).normalize();   /* 槌：画の外（上）の手元を軸に、頭が弧を描いて打つ所へ */
      const head = piv.clone().add(dv.clone().applyAxisAngle(ax, -ang)); ham.position.copy(head); ham.lookAt(piv); ham.visible = hk < 0.98;
      // 当たり：白い光と熱の跳ね
      let hit = 0, heatK = 0; st2.forEach((x, i) => { if (quench && i === n - 1) return; const a = t - x.t; if (a >= 0) { hit += (x.who === 's' ? 2.2 : 1.4) * Math.exp(-a / 0.07); heatK += 0.35 * Math.exp(-a / 0.12); } });
      U.uHit.value = hit; U.uHitP.value.copy(W3(hitX(hi, n), 0.08, 0.02));
      // 刀身の熱：赤く、当たりで白く跳ねる。焼き入れで冷える
      const cool = quench ? sm(tq, tq + 0.3, t) : 0; BU.uHeat.value = (0.82 + heatK) * (1 - cool); BU.uScale.value = Math.max(0, 0.75 - 0.18 * st2.filter((x) => t >= x.t).length) * (1 - cool); BU.uFire.value = 0.5; BU.uTime.value = t;
      BU.uHamA.value = quench ? 1.6 * sm(tq + 0.1, tq + 0.3, t) : 0; BU.uHead.value = quench ? 1.06 - 1.2 * sm(tq + 0.08, tq + 0.4, t) : -1; if (el4 && quench) { BU.uFlash.value = 0.8 * sm(tq + 0.15, tq + 0.3, t); BU.uFlashCol.value.set(...ELEMC[el4]); } else BU.uFlash.value = 0;
      if (BU.uGlow) BU.uGlow.value = 1 - cool; U.uHeatK.value = 1.2 * (1 - cool) + heatK; U.uHot.value.copy(W3(blade.position.x + L * 0.5, blade.position.y, 0.02));
      // 焼き入れ：刀身が手前の水へ沈む（傾けて）
      const QM = quench && t >= tq - 0.12; trough.visible = water.visible = QM;   /* 焼き入れ：重い一打の白い明滅に紛れて、水槽の寄りへ切り替える */
      if (QM) { if (blade.parent !== scene) { G.remove(blade); scene.add(blade); } const q = sm(tq - 0.12, tq + 0.18, t); trough.position.set(QP.x, QP.y - 0.17, QP.z); trough.rotation.set(0, 0, 0); water.position.set(QP.x, QP.y, QP.z); water.rotation.set(-Math.PI / 2, 0, 0); water.material.uniforms.uA.value = 1; water.material.uniforms.uT.value = t;
        blade.rotation.set(0, 0, -0.78); blade.position.set(QP.x - 0.3, QP.y + 0.78 - 0.2 * q, QP.z + 0.05); }   /* 面をこちらへ、切先を下げて水へ */
      else if (blade.parent !== G) { scene.remove(blade); G.add(blade); }
      // 火花の粒
      let np = 0; const g = 9.8, fl = -0.43;
      st2.forEach((x, si) => { if (quench && si === n - 1) return; const a0 = t - x.t; if (a0 < 0 || a0 > 1.2) return; const N = x.who === 's' ? 70 : 34, ox = hitX(si, n);
        for (let j = 0; j < N && np < NS; j++) { const life = 0.5 + 0.7 * hr(j + si * 31, 3); if (a0 > life) continue; const th = hr(j + si * 7, 5) * Math.PI * 2, el = (0.15 + 0.8 * hr(j + si * 13, 9)), v = (1.2 + 2.6 * hr(j + si * 11, 7)) * (x.who === 's' ? 1.25 : 1);
          const vx = Math.cos(th) * Math.cos(el) * v, vz = Math.sin(th) * Math.cos(el) * v * 0.8, vy = Math.sin(el) * v; let px = ox + vx * a0, pz = 0.02 + vz * a0, py = 0.08 + vy * a0 - 0.5 * g * a0 * a0;
          const tb = (vy + Math.sqrt(vy * vy + 2 * g * (0.08 - fl))) / g; if (a0 > tb) { const b = a0 - tb, vyb = -(vy - g * tb) * 0.32; px = ox + vx * tb + vx * 0.5 * b; pz = 0.02 + vz * tb + vz * 0.5 * b; py = fl + vyb * b - 0.5 * g * b * b; if (py < fl) py = fl; }   /* 床で 1 度跳ねる */
          const T = 1 - a0 / life, c = T > 0.7 ? [1, 0.95, 0.85] : T > 0.4 ? [1, 0.7, 0.2] : [1, 0.3, 0.06], k = Math.min(1, T * 1.6) * (0.7 + 0.3 * hr(j, 15));
          const wv = W3(px, py, pz); px = wv.x; py = wv.y; pz = wv.z; sp.set([px, py, pz], np * 3); sc.set([c[0] * k, c[1] * k, c[2] * k], np * 3); ss[np] = 26 * (0.6 + 0.6 * hr(j, 17));
          const dt = 0.02; tp.set([px - vx * dt, py - (vy - g * a0) * dt, pz - vz * dt, px, py, pz], np * 6); tc.set([0, 0, 0, c[0] * k * 0.8, c[1] * k * 0.8, c[2] * k * 0.8], np * 6); np++; } });
      for (let i = np; i < NS; i++) { sc.fill(0, i * 3, i * 3 + 3); tc.fill(0, i * 6, i * 6 + 6); } sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = sg.attributes.aS.needsUpdate = true; tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      // 鱗
      let nf = 0; st2.forEach((x, si) => { if (quench && si === n - 1) return; const a0 = t - x.t; if (a0 < 0 || a0 > 0.7) return; const ox = hitX(si, n);
        for (let j = 0; j < 10 && nf < NF; j++) { const th = hr(j + si * 5, 21) * Math.PI * 2, v = 0.6 + 1.0 * hr(j + si, 23); const fw = W3(ox + Math.cos(th) * v * a0, Math.max(-0.43, 0.08 + (0.8 + hr(j, 25)) * a0 - 4.9 * a0 * a0), 0.02 + Math.sin(th) * v * a0 * 0.7); fp.set([fw.x, fw.y, fw.z], nf * 3); fs2[nf] = 5 + 5 * hr(j, 27); nf++; } });
      for (let i = nf; i < NF; i++) fs2[i] = 0; fg.attributes.position.needsUpdate = fg.attributes.aS.needsUpdate = true;
      // 蒸気
      let nv = 0; if (quench && water.visible) { const a0 = t - tq; if (a0 > 0) for (let j = 0; j < NV; j++) { const a = a0 - 0.008 * j; if (a < 0) continue; const vw = water.position.clone().add(new THREE.Vector3(-0.05 + (hr(j, 31) - 0.5) * 0.5 + (hr(j, 33) - 0.5) * a * 0.9, 0.02 + a * (0.8 + 0.9 * hr(j, 35)), 0.05 + (hr(j, 37) - 0.5) * 0.3)); vp.set([vw.x, vw.y, vw.z], j * 3); va[j] = Math.min(1, a * 8) * Math.max(0, 1 - a / 1.4); vs[j] = 260 * (0.45 + a * 2.6); nv++; } }
      for (let j = nv; j < NV; j++) va[j] = 0; vg.attributes.position.needsUpdate = vg.attributes.aA.needsUpdate = vg.attributes.aS.needsUpdate = true;
      // カメラ：寄り・低い角度。打つごとに少しずつ回る。当たりで止まり揺れる。最後に引く
      const nh = st2.filter((x) => t >= x.t).length, rot = -0.35 + 0.09 * nh, shake = hit * 0.004, D = 1.05 + 0.6 * sm(plan.D - 0.35, plan.D + 0.2, t);
      const ctg = W3(0.02, 0.06, 0.0), az = 2.45 + rot, el = 0.34, DD = D * 1.25; cam.position.set(ctg.x + Math.cos(az) * Math.cos(el) * DD + Math.sin(t * 90) * shake, ctg.y + Math.sin(el) * DD + Math.cos(t * 77) * shake, ctg.z + Math.sin(az) * Math.cos(el) * DD); cam.lookAt(ctg);
      if (quench && t >= tq - 0.12) { const qa = t - tq; cam.position.set(QP.x + 0.12 + qa * 0.06, QP.y + 0.34 + qa * 0.05, QP.z + 1.75 + qa * 0.15); cam.lookAt(QP.x + 0.02, QP.y + 0.2, QP.z); const bk = new THREE.Vector3(QP.x, QP.y + 0.2, QP.z).sub(cam.position).normalize(); bok.position.copy(cam.position).addScaledVector(bk, 3.2); bok.position.y += 0.3; bok.lookAt(cam.position); }   /* 焼き入れの寄り：水面の低い所から */
      const back = ctg.clone().sub(cam.position).normalize(); bok.position.copy(ctg).addScaledVector(back, 2.2); bok.position.y += 0.45; bok.lookAt(cam.position);   /* 後ろの炉（ぼけた光）は、いつもカメラの向こうに */   /* 寄り・低い角度 */
      return hit; }
    return {
      v2: true,
      render(r, t, plan, a) { if (a <= 0) return; pose(t, plan); const sz = r.getSize(new THREE.Vector2()), pr = r.getPixelRatio(), W = Math.round(sz.x * pr), H = Math.round(sz.y * pr); cam.aspect = sz.x / sz.y; cam.updateProjectionMatrix();
        if (!rt || rt.width !== W || rt.height !== H) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: true, samples: 4 }); }
        const cc = new THREE.Color(), ca = r.getClearAlpha(), rt0 = r.getRenderTarget(), ac = r.autoClear; r.getClearColor(cc);
        r.setRenderTarget(rt); r.setClearColor(0x050302, 1); r.clear(true, true, false); r.render(scene, cam);
        blit.material.uniforms.t.value = rt.texture; blit.material.uniforms.uA.value = a; r.setRenderTarget(null); r.autoClear = false; r.render(blitS, blitC); r.autoClear = ac; r.setRenderTarget(rt0); r.setClearColor(cc, ca); },
      flareAt(t, plan) { let f = 0; for (const x of plan.st) { const g = t - x.t; if (g >= 0) f += (x.heavy ? 2.1 : x.who === 's' ? 1.05 : 0.6) * Math.exp(-g / (x.heavy ? 0.2 : 0.075)); } return f; },
      dispose() { if (rt) rt.dispose(); scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); blit.geometry.dispose(); blit.material.dispose(); } };
  }

  if (R.forgeLux) { R.forgeLux.FORGE3D = ON; R.forgeLux.forge3d = forge3d; }
})();
