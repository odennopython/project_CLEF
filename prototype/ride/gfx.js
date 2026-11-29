// gfx.js：描画の土台（レンダラ・2階調の塗り・墨線・カメラリグ・空・演出の重ね画面・火花）。担当A。docs/59 の契約を守って拡張する。
(() => {
  const R = window.RIDE, T = THREE, U = R.util;
  const G = R.gfx;
  const C = { sun: new T.Color('#fff1d6'), shade: new T.Color('#4d4fa8'), ink: new T.Color('#1b1c4a'), acc: '#ffd21f' };
  const LIGHT = new T.Vector3(0.55, 0.62, 0.4).normalize();   // 光の来る向き（固定の太陽）
  const UN = { uLv: { value: new T.Vector3() }, uSun: { value: new T.Vector3(C.sun.r, C.sun.g, C.sun.b) }, uShade: { value: new T.Vector3(C.shade.r, C.shade.g, C.shade.b) }, uRes: { value: new T.Vector2(1, 1) } };
  const TOON_V = 'varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(normalMatrix * normal); vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }';
  const TOON_F = `uniform vec3 uBase, uSun, uShade, uLv; uniform float uFlat, uTh, uForce, uBrush, uFlash; varying vec3 vN; varying vec3 vW;
    float h(vec3 p){ p = fract(p*0.3183+0.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y), mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y), f.z); }
    void main(){
      vec3 N = normalize(vN); float d = dot(N, normalize(uLv))*.5+.5; float aa = fwidth(d)*.9+.004;
      float lit = uForce < 0. ? smoothstep(uTh-aa, uTh+aa, d) : uForce;
      float m = n3(vW*1.3)*.6 + n3(vW*5.1)*.4 - .5;
      vec3 base = uBase*(1.+m*uBrush);
      vec3 sh = mix(base*uShade*1.55, uShade*.85, uFlat);
      vec3 col = mix(sh, base*uSun, lit);
      gl_FragColor = vec4(mix(col, vec3(1.), uFlash), 1.);
    }`;
  // 2階調の塗りの材質。o: { flat（陰の中の色差を潰す量）, th（光と陰の境）, force（-1=計算／0=常に陰／1=常に光）, brush（筆むらの量）, ink（0=線なし／'thin'／'mid'）}
  G.toon = (hex, o) => {
    o = o || {}; const c = new T.Color(hex);
    return new T.ShaderMaterial({ extensions: { derivatives: true }, vertexShader: TOON_V, fragmentShader: TOON_F,
      uniforms: Object.assign({ uBase: { value: new T.Vector3(c.r, c.g, c.b) }, uFlat: { value: o.flat !== undefined ? o.flat : 0.45 }, uTh: { value: o.th || 0.52 }, uForce: { value: o.force !== undefined ? o.force : -1 }, uBrush: { value: o.brush !== undefined ? o.brush : 0.12 }, uFlash: { value: 0 } }, UN) });
  };
  const outlineMat = (px) => new T.ShaderMaterial({ side: T.BackSide, uniforms: { uPx: { value: px }, uCol: { value: new T.Vector3(C.ink.r, C.ink.g, C.ink.b) }, uRes: UN.uRes },
    vertexShader: 'uniform float uPx; uniform vec2 uRes; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); vec4 c = projectionMatrix*mv; vec2 dir = normalize((projectionMatrix*vec4(n,0.)).xy + 1e-5); c.xy += dir*uPx*2./uRes*c.w; gl_Position = c; }',
    fragmentShader: 'uniform vec3 uCol; void main(){ gl_FragColor = vec4(uCol,1.); }' });
  G.OUT = { thin: outlineMat(1.3), mid: outlineMat(2.0), bold: outlineMat(3.0) };
  // 墨線つきのメッシュ
  G.mesh = (geo, hex, o) => { o = o || {}; const m = new T.Mesh(geo, G.toon(hex, o)); if (o.ink !== 0) m.add(new T.Mesh(geo, G.OUT[o.ink || 'mid'])); return m; };
  G.GEO = { cyl: new T.CylinderGeometry(1, 1, 1, 10, 1, true), sph: new T.SphereGeometry(1, 12, 9), box: new T.BoxGeometry(1, 1, 1) };
  const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  G.V = V;
  // 二点のあいだの太い棒（両端が丸い）。g.set(a, b, r2) で更新
  G.seg = (r, hex, o) => {
    const g = new T.Group(), cyl = G.mesh(G.GEO.cyl, hex, o), s1 = G.mesh(G.GEO.sph, hex, o), s2 = G.mesh(G.GEO.sph, hex, o); g.add(cyl, s1, s2);
    g.set = (a, b, r2) => { const d = b.clone().sub(a), L = Math.max(1e-4, d.length()); cyl.position.copy(a).add(b).multiplyScalar(0.5); cyl.scale.set(r, L, r); cyl.quaternion.setFromUnitVectors(UP, d.normalize()); s1.position.copy(a); s1.scale.setScalar(r); s2.position.copy(b); s2.scale.setScalar(r2 || r); };
    return g;
  };
  G.ik2 = (root, target, l1, l2, bend) => {
    const d = target.clone().sub(root); let L = d.length(); L = Math.min(Math.max(L, 0.05), (l1 + l2) * 0.999); d.normalize();
    const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const e = bend.clone().addScaledVector(d, -bend.dot(d)).normalize();
    return root.clone().addScaledVector(d, a).addScaledVector(e, hh);
  };
  // ── 初期化 ──
  G.init = (host) => {
    G.host = host; G.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); G.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.appendChild(G.renderer.domElement); G.canvas = G.renderer.domElement; G.canvas.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%';
    G.scene = new T.Scene(); G.camera = new T.PerspectiveCamera(78, 16 / 9, 0.05, 600);
    // 演出の重ね画面（インパクトフレーム・速度線）
    G.ov = document.createElement('canvas'); G.ov.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; host.appendChild(G.ov); G.ovc = G.ov.getContext('2d');
    G.sky = new T.Mesh(new T.SphereGeometry(300, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: {}, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6+.15, 0., 1.); vec3 a = vec3(.96,.94,.9), b = vec3(.62,.82,.98), c = vec3(.36,.58,.9); vec3 col = h < .35 ? mix(a,b,smoothstep(0.,.35,h)) : mix(b,c,smoothstep(.35,1.,h)); col = floor(col*7.+.5)/7.*.5 + col*.5; gl_FragColor = vec4(col,1.); }' }));
    G.scene.add(G.sky); G.resize(); window.addEventListener('resize', G.resize);
  };
  G.resize = () => {
    if (!G.renderer) return; const W = G.host.clientWidth || window.innerWidth, H = G.host.clientHeight || window.innerHeight;
    G.renderer.setSize(W, H, false); G.ov.width = W; G.ov.height = H; G.camera.aspect = W / H; G.camera.updateProjectionMatrix();
    const pr = G.renderer.getPixelRatio(); UN.uRes.value.set(W * pr, H * pr); G.W = W; G.H = H;
  };
  // ── カメラリグ：場面ごとの構図へ、指数でなじませる。揺れは 24fps 相当の離散オフセット ──
  const PRESETS = {
    run:   (o) => ({ pos: V(3.0, 0.5, -1.6), look: V(0, 0.85, 0), fov: 78, roll: 0.1 }),
    duel:  (o) => { const s = o.side || 1; return { pos: V(-s * 3.4, 0.55, 1.8), look: V(s * 0.9, 0.9, -0.3), fov: 80, roll: 0.09 * s }; },
    parry: (o) => { const s = o.side || 1; return { pos: V(-s * 1.7, 0.7, 0.6), look: V(s * 0.8, 1.0, -0.2), fov: 62, roll: -0.12 * s }; },
    finisher: (o) => { const s = o.side || 1; return { pos: V(s * 1.2, 0.3, -2.6), look: V(0, 0.9, 0), fov: 92, roll: 0.2 * s }; },
    intro: () => ({ pos: V(1.6, 0.35, 2.4), look: V(0, 0.9, 0), fov: 70, roll: 0.05 }),
    low: () => ({ pos: V(2.2, 0.2, -1.0), look: V(0, 0.9, 0), fov: 95, roll: 0.14 }),
  };
  const rig = G.rig = { name: 'run', opts: {}, cur: { pos: V(3, 0.5, -1.6), look: V(0, 0.85, 0), fov: 78, roll: 0.1 }, k: 6, shakeAmp: 0, shakeT: 0, off: V(0, 0, 0) };
  rig.go = (name, opts) => { rig.name = name; rig.opts = opts || {}; rig.k = (opts && opts.k) || 6; if (opts && opts.snap) { const p = PRESETS[name](rig.opts); rig.cur.pos.copy(p.pos); rig.cur.look.copy(p.look); rig.cur.fov = p.fov; rig.cur.roll = p.roll; } };
  G.shake = (amp, dur) => { rig.shakeAmp = Math.max(rig.shakeAmp, amp); rig.shakeT = Math.max(rig.shakeT, dur || 0.2); };
  // ── 演出：インパクトフレーム・速度線（2D の重ね画面。frames は 60fps 換算のコマ数） ──
  const imp = { kind: null, left: 0, total: 0 }, spd = { on: 0, t: 0 };
  G.impact = (kind, frames) => { imp.kind = kind; imp.left = (frames || 2) / 60; imp.total = imp.left; };
  G.speedLines = (strength) => { spd.on = strength || 0; };
  function drawOverlay(rdt) {
    const c = G.ovc, W = G.W, H = G.H; c.clearRect(0, 0, W, H);
    if (spd.on > 0.01) {   // 集中線：12fps 打ち
      spd.t += rdt; const k = Math.floor(spd.t * 12), r = U.rng(k * 7919 + 13); c.save(); c.translate(W / 2, H / 2); c.fillStyle = `rgba(27,28,74,${0.5 * spd.on})`;
      const n = 46; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.12, w = 0.012 + r() * 0.02, r0 = Math.hypot(W, H) * (0.22 + r() * 0.16), r1 = Math.hypot(W, H) * 0.75; c.beginPath(); c.moveTo(Math.cos(a - w) * r1, Math.sin(a - w) * r1); c.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a + w) * r1, Math.sin(a + w) * r1); c.closePath(); c.fill(); } c.restore();
    }
    if (imp.left > 0) {
      imp.left -= rdt; const f = Math.round((imp.total - imp.left) * 60);
      if (imp.kind === 'white') { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); } else if (imp.kind === 'ink') { c.fillStyle = '#1b1c4a'; c.fillRect(0, 0, W, H); }
      else if (imp.kind === 'invert') { c.globalCompositeOperation = 'difference'; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
      else if (imp.kind === 'yellow') { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, W, H); }
    }
  }
  // ── 火花・弧：不透明で硬い形、12fps 打ちで消える ──
  const fx = G.fx = { list: [] };
  const sparkGeo = new T.OctahedronGeometry(1, 0), sparkMat = {};
  fx.spark = (pos, dir, color, n) => {
    const hex = color || C.acc; sparkMat[hex] = sparkMat[hex] || new T.MeshBasicMaterial({ color: new T.Color(hex) });
    for (let i = 0; i < (n || 8); i++) { const m = new T.Mesh(sparkGeo, sparkMat[hex]); m.position.copy(pos); const v = (dir ? dir.clone() : V(0, 1, 0)).add(V((Math.random() - 0.5) * 1.6, (Math.random() - 0.2) * 1.2, (Math.random() - 0.5) * 1.6)).multiplyScalar(2 + Math.random() * 4); m.scale.set(0.012, 0.045 + Math.random() * 0.05, 0.012); G.scene.add(m); fx.list.push({ m, v, life: 0.28 + Math.random() * 0.12, t: 0 }); }
  };
  fx.ring = (pos, color, size) => { const hex = color || '#ffffff'; sparkMat[hex] = sparkMat[hex] || new T.MeshBasicMaterial({ color: new T.Color(hex), side: T.DoubleSide }); const m = new T.Mesh(new T.RingGeometry(0.8, 1, 24), sparkMat[hex]); m.position.copy(pos); m.lookAt(G.camera.position); G.scene.add(m); fx.list.push({ m, ring: size || 1.2, life: 0.22, t: 0 }); };
  fx.slashArc = (a, b, color) => { const hex = color || '#ffffff'; sparkMat[hex] = sparkMat[hex] || new T.MeshBasicMaterial({ color: new T.Color(hex), side: T.DoubleSide }); const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b); const m = new T.Mesh(new T.PlaneGeometry(1, 1), sparkMat[hex]); m.position.copy(mid); m.lookAt(G.camera.position); m.rotateZ(Math.atan2(b.y - a.y, b.x - a.x)); m.scale.set(len, 0.06, 1); G.scene.add(m); fx.list.push({ m, arc: true, life: 0.1, t: 0 }); };
  function updateFx(dt) {
    for (let i = fx.list.length - 1; i >= 0; i--) { const f = fx.list[i]; f.t += dt; const q = Math.floor(f.t * 24) / 24;
      if (f.v) { f.m.position.addScaledVector(f.v, dt); f.v.y -= 9 * dt; f.m.scale.y *= 0.96; } if (f.ring) { const s = 0.2 + (q / f.life) * f.ring; f.m.scale.setScalar(s); } if (f.arc) f.m.scale.y = 0.06 * (1 - q / f.life);
      if (f.t >= f.life) { G.scene.remove(f.m); if (f.m.geometry !== sparkGeo) f.m.geometry.dispose(); fx.list.splice(i, 1); } }
  }
  // ── 毎コマの更新と描画 ──
  G.update = (dt, rdt) => {
    const p = PRESETS[rig.name](rig.opts), k = 1 - Math.exp(-rdt * rig.k), c = rig.cur;
    c.pos.lerp(p.pos, k); c.look.lerp(p.look, k); c.fov = U.lerp(c.fov, p.fov, k); c.roll = U.lerp(c.roll, p.roll, k);
    rig.shakeT = Math.max(0, rig.shakeT - rdt); if (rig.shakeT <= 0) rig.shakeAmp *= 0.8;
    const q = Math.floor(R.time.real * 24), rr = U.rng(q * 31 + 7); rig.off.set((rr() - 0.5) * rig.shakeAmp, (rr() - 0.5) * rig.shakeAmp, 0);
    G.camera.fov = c.fov; G.camera.updateProjectionMatrix(); G.camera.position.copy(c.pos).add(rig.off); G.camera.lookAt(c.look); G.camera.rotation.z += c.roll; G.camera.updateMatrixWorld(true);
    UN.uLv.value.copy(LIGHT).transformDirection(G.camera.matrixWorldInverse);
    G.sky.position.copy(G.camera.position); updateFx(dt);
  };
  G.render = (rdt) => { drawOverlay(rdt); G.renderer.render(G.scene, G.camera); };
  G.C = C; G.LIGHT = LIGHT;
})();
