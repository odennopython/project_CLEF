// 飆の見た目 案 A「眼の中の浮き街」の、仕上げに近い一枚（docs/150 §19.8、統括 2026-12-14 の頼み 4）。
//   本物の遊び（stage=1、人物・HUD・後処理はそのまま）を組の中（相手が近い所）まで進め、街・地面・空の材質を隠して、A の世界（欠片の道・雲の海・眼の壁・宙の欠片）を同じ scene に足して撮る。
//   作りの試しで、部品の作りの本番ではない（形は箱と押し出し、絵は canvas で描いた物）。相手の衣は本編のまま（衣替えはまだ無い）。
//   node tools/eye_mock.js <出力のフォルダ> [光=noon,dusk,storm]  → eye_<光>.png
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots/eyemock')), LOOKS = (process.argv[3] || 'noon,dusk,storm').split(','); fs.mkdirSync(OUT, { recursive: true });

// ── ページの中で動く：A の世界を作る ──
function buildEye(look) {
  const L = window.__slice, T = L.THREE, scene = L.scene, hero = L.hero.root;
  const hp = hero.getWorldPosition(new T.Vector3());
  // 1) 本編の世界の材質を隠す（区間の塊は毎コマ見せ直されるので、物でなく材質の visible を切る。tools/art_metrics.js と同じ流儀）
  const ride = scene.children.find((c) => { let f = false; c.traverse((o) => { if (o === hero) f = true; }); return f; });
  for (const c of scene.children) { if (c === ride || c.isLight) continue; c.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.visible = false; }); }); }
  // 乗り物の組の中の、人物と効果以外（道の板・影の板）も隠す：人物（VRM の root）の外の Mesh で、大きい物
  ride.traverse((o) => { if (!o.isMesh || !o.geometry) return; let p = o, inChar = false; while (p) { if (p === hero || (L.enemy && p === L.enemy.root) || (p.userData && p.userData.vrm)) { inChar = true; break; } p = p.parent; } if (inChar) return; o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius > 30) o.material.visible = false; });
  const LK = {
    noon: { top: '#2f73c8', mid: '#7fb0ea', hor: '#e6f0f8', sea: '#ffffff', seaSh: '#b5c8e2', wallLit: '#ffffff', wallSh: '#9fb6d6', sun: '#fff6e8', sunI: 2.4, el: 1.0, amb: '#b9cbe0', ambI: 0.9, fog: '#d8e2ea', wallK: 0.15 },
    dusk: { top: '#2c3f72', mid: '#c98a73', hor: '#ffd59a', sea: '#ffe2bf', seaSh: '#b08aa2', wallLit: '#ffd7a6', wallSh: '#6d5c82', sun: '#ffbf73', sunI: 2.6, el: 0.22, amb: '#c79aa6', ambI: 0.8, fog: '#f1c9a0', wallK: 0.3 },
    storm: { top: '#3a4656', mid: '#5f6b78', hor: '#9aa3ab', sea: '#a6adb3', seaSh: '#5b6672', wallLit: '#b9c0c6', wallSh: '#3c4650', sun: '#dfe6ee', sunI: 1.5, el: 0.7, amb: '#7d8996', ambI: 0.9, fog: '#8f99a3', wallK: 0.75 },
  }[look];
  const C = (c) => new T.Color(c);
  const G = new T.Group(); G.name = 'eyeMock'; G.position.copy(hp); scene.add(G);
  // 2) 光：日は上から（眼の穴）。本編の日と環の光を替える
  const sun = scene.children.find((c) => c.isDirectionalLight), amb = scene.children.find((c) => c.isAmbientLight);
  const sd = new T.Vector3(0.35, LK.el, -0.6).normalize();
  if (sun) { sun.color.set(LK.sun); sun.intensity = LK.sunI * 1.6; sun.position.copy(hp).addScaledVector(sd, 80); sun.target.position.copy(hp); sun.target.updateMatrixWorld(); }
  if (amb) { amb.color.set(LK.amb); amb.intensity = LK.ambI; }
  const hemi = new T.HemisphereLight(C(LK.amb), C(LK.seaSh), 0.8); G.add(hemi);
  const key = new T.DirectionalLight(C(LK.sun), LK.sunI); key.position.copy(sd).multiplyScalar(80); key.target.position.set(0, 0, -20); G.add(key); G.add(key.target);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -40, right: 40, top: 60, bottom: -60, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.04;
  L.renderer.shadowMap.enabled = true;
  // 3) 空：上の眼（青）→ 眼の壁（アニメの積雲の帯、上から光）→ 地平の下は雲の海。塗りは 3 段の階調で切る（本編の雲の塗りに寄せる）
  const skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: C(LK.top) }, mid: { value: C(LK.mid) }, hor: { value: C(LK.hor) }, lit: { value: C(LK.wallLit) }, sh: { value: C(LK.wallSh) }, sea: { value: C(LK.sea) }, seaSh: { value: C(LK.seaSh) }, sd: { value: sd }, sc: { value: C(LK.sun) }, k: { value: LK.wallK } },
    vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, hor, lit, sh, sea, seaSh, sc, sd; uniform float k; varying vec3 vd;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0., w = 0.5; for (int i = 0; i < 5; i++){ a += w * n2(p); p *= 2.03; w *= 0.5; } return a; }
      void main(){ float y = vd.y, a = atan(vd.z, vd.x);
        vec3 c = mix(hor, mid, smoothstep(0.05, 0.35, y)); c = mix(c, top, smoothstep(0.3, 0.85, y));
        // 眼の壁：地平の上 −0.05〜0.42 の帯。上の縁は積雲の盛り上がり（fbm で揺らす）
        float edge = 0.15 + 0.12 * k + 0.16 * (fbm(vec2(a * 3.0, 1.7)) - 0.5) + 0.07 * (fbm(vec2(a * 11.0, 4.1)) - 0.5);
        float inWall = smoothstep(edge + 0.012, edge - 0.012, y) * smoothstep(-0.2, -0.02, y);
        // 雲の塊の明暗：fbm の勾配を日の向き（上）へずらして差を取る（2D の雲の塗りの手）。3 段に切る
        vec2 q = vec2(a * 6.0, y * 11.0); float f0 = fbm(q) * 0.65 + fbm(q * 2.7) * 0.35; float f1 = fbm(q + vec2(0.0, 0.18)) * 0.65 + fbm((q + vec2(0.0, 0.18)) * 2.7) * 0.35;
        float l = clamp(0.55 + (f0 - f1) * 5.0 + (y - edge + 0.1) * 2.0, 0., 1.);
        vec3 wc = l > 0.55 ? lit : (l > 0.3 ? mix(sh, lit, 0.62) : mix(sh, lit, 0.25));
        wc = mix(wc, wc * 0.62, k * smoothstep(0.1, -0.1, y));
        c = mix(c, wc, inWall);
        // 縁の光の筋（日に向いた雲の縁）
        c += sc * 0.25 * smoothstep(0.012, 0.0, abs(y - edge)) * (0.5 + 0.5 * dot(normalize(vec2(vd.x, vd.z)), normalize(vec2(sd.x, sd.z))));
        // 雲の海（地平の下）：明るい地と、うねりの影
        if (y < -0.0) { float g = fbm(vec2(vd.x / (-y + 0.05) * 1.6, vd.z / (-y + 0.05) * 1.6)); vec3 s = g > 0.55 ? sea : mix(seaSh, sea, 0.45); c = mix(mix(hor, s, smoothstep(0.0, -0.08, y)), c, inWall * 0.0); }
        float s2 = max(dot(vd, sd), 0.); c += sc * (pow(s2, 900.) * 3. + pow(s2, 30.) * 0.25);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` });
  const sky = new T.Mesh(new T.SphereGeometry(3000, 64, 32), skyM); sky.frustumCulled = false; sky.renderOrder = -10; G.add(sky);
  // 4) 絵（canvas）：道の舗装（ひびと剥げた白線）、欠片の裏の土（層と根）、瓦、漆喰の壁
  const tex = (w, h, draw, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; return t; };
  const rnd = ((a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(look.length * 977 + 11);
  const R = (a, b) => a + (b - a) * rnd();
  const asphalt = tex(512, 1024, (x, w, h) => { x.fillStyle = '#5d5f63'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 70 + rnd() * 50 | 0; x.fillStyle = `rgba(${v},${v},${v + 4},0.35)`; x.fillRect(rnd() * w, rnd() * h, 2, 2); }
    x.fillStyle = 'rgba(40,40,44,0.35)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 14 + rnd() * 30, 8 + rnd() * 16, rnd() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(35,35,38,0.55)'; x.lineWidth = 1.5; for (let i = 0; i < 12; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 8; j++) { px += (rnd() - 0.5) * 60; py += (rnd() - 0.5) * 60; x.lineTo(px, py); } x.stroke(); }
    x.fillStyle = 'rgba(236,232,220,0.8)'; for (let y = 0; y < h; y += 140) { if (rnd() < 0.8) continue; x.fillRect(w * (0.3 + rnd() * 0.4) - 6, y, 12, 40 + rnd() * 40); }
    for (let i = 0; i < 9; i++) { x.fillStyle = ['#6b553f', '#5d4a37', '#7a6650'][(rnd() * 3) | 0]; x.beginPath(); const cx = rnd() * w, cy = rnd() * h; x.moveTo(cx, cy); for (let j = 0; j < 7; j++) x.lineTo(cx + (rnd() - 0.5) * 90, cy + (rnd() - 0.5) * 60); x.fill(); }
    for (let i = 0; i < 50; i++) { const v = 95 + rnd() * 30 | 0; x.fillStyle = `rgba(${v},${v - 6},${v - 14},0.8)`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 2 + rnd() * 4, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(90,120,70,0.7)'; for (let i = 0; i < 60; i++) { const gx = rnd() * w, gy = rnd() * h; for (let k = 0; k < 6; k++) x.fillRect(gx + (rnd() - 0.5) * 10, gy - rnd() * 8, 1.5, 6); } }, [1, 1]);
  const soil = tex(256, 256, (x, w, h) => { const band = ['#5b4634', '#6e563e', '#4a3a2d', '#7a6247', '#3f322a']; let y = 0; while (y < h) { const t = 8 + rnd() * 26; x.fillStyle = band[(rnd() * band.length) | 0]; x.fillRect(0, y, w, t); y += t; }
    for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${30 + rnd() * 60 | 0},${25 + rnd() * 40 | 0},${20 + rnd() * 30 | 0},0.5)`; x.fillRect(rnd() * w, rnd() * h, 3, 3); }
    x.strokeStyle = 'rgba(40,30,20,0.9)'; x.lineWidth = 1.5; for (let i = 0; i < 18; i++) { let px = rnd() * w, py = 0; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 10; j++) { px += (rnd() - 0.5) * 18; py += 14 + rnd() * 14; x.lineTo(px, py); } x.stroke(); } }, [1, 1]);
  const tiles = tex(256, 256, (x, w, h) => { x.fillStyle = '#3c4350'; x.fillRect(0, 0, w, h); for (let c = 0; c < 8; c++) { x.fillStyle = c % 2 ? '#4d5564' : '#434a58'; x.fillRect(c * 32 + 4, 0, 22, h); x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(c * 32 + 8, 0, 5, h); } for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(0, y, w, 3); } }, [2, 2]);
  const plaster = tex(256, 256, (x, w, h) => { x.fillStyle = '#ddd3c2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(${150 + rnd() * 60 | 0},${140 + rnd() * 50 | 0},${120 + rnd() * 40 | 0},0.25)`; x.fillRect(rnd() * w, rnd() * h, 3, 3); }
    x.fillStyle = '#3a3f46'; x.fillRect(w * 0.18, h * 0.25, w * 0.25, h * 0.3); x.fillRect(w * 0.58, h * 0.25, w * 0.25, h * 0.3); x.fillStyle = '#8a6a48'; x.fillRect(0, h * 0.86, w, h * 0.14); x.strokeStyle = 'rgba(60,50,40,0.6)'; x.strokeRect(w * 0.18, h * 0.25, w * 0.25, h * 0.3); x.strokeRect(w * 0.58, h * 0.25, w * 0.25, h * 0.3); }, [1, 1]);
  const M = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0 }, o));
  const planks = tex(256, 256, (x, w, h) => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#8a6a47', '#7d5f40', '#94744f'][i % 3]; x.fillRect(i * 32, 0, 31, h); x.fillStyle = 'rgba(40,25,15,0.5)'; x.fillRect(i * 32 + 31, 0, 1, h); } for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(50,35,20,0.25)'; x.fillRect(rnd() * w, rnd() * h, 1, 10); } }, [1, 1]);
  const mWood2 = M({ map: planks, roughness: 0.8 }), mRoad = M({ map: asphalt, roughness: 0.85 }), mSoil = M({ map: soil, roughness: 1 }), mTile = M({ map: tiles, roughness: 0.6 }), mWall = M({ map: plaster }), mPole = M({ color: C('#7b7872'), roughness: 0.8 }), mRust = M({ color: C('#8a4a2e'), roughness: 0.7, metalness: 0.3 }), mRail = M({ color: C('#6a6460'), roughness: 0.4, metalness: 0.7 }), mWood = M({ color: C('#7a5a3c') });
  // 5) 欠片の道：縁がぎざぎざの板（上は舗装、横と下は土）。下へ細る土の塊を付ける
  const jag = (len, wid, seed) => { const s = new T.Shape(), n = 26, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([-wid / 2 - R(0, 1.4) * (i % 3 ? 1 : 0.4), -len / 2 + t * len]); } for (let i = n; i >= 0; i--) { const t = i / n; pts.push([wid / 2 + R(0, 1.4) * (i % 3 ? 1 : 0.4), -len / 2 + t * len]); }
    s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); return s; };
  const slab = (len, wid, x, y, z, ry, rx, rz) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); G.add(g);
    const sh = jag(len, wid), eg = new T.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }); eg.rotateX(Math.PI / 2); eg.translate(0, 0, 0);
    // 上の面：剥がれた舗装の板（長さ 4〜9m）を、少しずつずらし・傾けて並べる。板の間は土が覗く
    for (let zz = -len / 2; zz < len / 2; ) { const pl = Math.min(len / 2 - zz, R(5, 12)), cut = rnd() < 0.45 ? null : R(-wid * 0.3, wid * 0.3);
      const spans = cut == null ? [[-wid / 2 + R(0, 0.5), wid / 2 - R(0, 0.5)]] : [[-wid / 2 + R(0, 0.5), cut - 0.08], [cut + 0.08, wid / 2 - R(0, 0.5)]];
      for (const [x0, x1] of spans) { const pw = x1 - x0, u = rnd(), mat = u < 0.12 ? mWood2 : u < 0.2 ? mTile : mRoad, plate = new T.Mesh(new T.BoxGeometry(pw, 0.22, pl - R(0.1, 0.35)), mat);
        plate.position.set((x0 + x1) / 2, 0.11 + R(-0.05, 0.12), -(zz + pl / 2)); plate.rotation.set(R(-0.02, 0.02), R(-0.015, 0.015), R(-0.025, 0.025)); plate.receiveShadow = plate.castShadow = true;
        const uv = plate.geometry.attributes.uv, ps = plate.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + plate.position.x) / 5 + 0.5, (ps.getZ(i) + plate.position.z) / 10); uv.needsUpdate = true; g.add(plate); }
      zz += pl; }
    const top = new T.Mesh(new T.ShapeGeometry(sh), mSoil); top.rotation.x = -Math.PI / 2; top.position.y = -0.02; top.receiveShadow = true; g.add(top);
    const side = new T.Mesh(eg, mSoil); side.castShadow = side.receiveShadow = true; g.add(side);
    const lump = new T.Mesh(new T.ConeGeometry(Math.min(len, wid) * 0.48, R(6, 14), 7, 3), mSoil); lump.rotation.x = Math.PI; lump.scale.z = len / wid * 0.9; lump.position.y = -1.4 - lump.geometry.parameters.height / 2; lump.castShadow = true; g.add(lump);
    const lp = lump.geometry.attributes.position; for (let i = 0; i < lp.count; i++) { lp.setX(i, lp.getX(i) * R(0.8, 1.2)); lp.setZ(i, lp.getZ(i) * R(0.8, 1.2)); } lump.geometry.computeVertexNormals();
    return g; };
  // 道の欠片：主人公の足元から先へ。最初の 2 枚は戦いの帯（平ら・幅 9m）。先は傾き・高さが変わる
  let z = 26, y = -0.0; const parts = [];
  for (let i = 0; i < 9; i++) { const len = i < 2 ? 70 : R(18, 34), wid = i < 2 ? 8.5 : R(7, 10); const gz = z - len / 2;
    const g = slab(len, wid, i < 2 ? 0 : R(-3, 3), y, gz, i < 2 ? 0 : R(-0.15, 0.15), i < 2 ? 0 : R(-0.06, 0.06), i < 2 ? 0 : R(-0.12, 0.12)); parts.push({ g, len, wid, y, z: gz });
    z -= len + (i < 1 ? 0.0 : R(3, 8)); y += i < 1 ? 0 : R(-4, 6); }
  // 6) 剥がれて載った物：家の壁（漆喰と窓）、瓦屋根の欠け（逆さ・斜め）、電柱、線路の切れ端、ガードレール
  const box = (w, h, d, m, par, x, yy, zz, rx, ry, rz) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, yy, zz); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const roof = (par, x, yy, zz, rx, ry, rz, s) => { const g = new T.Group(); g.position.set(x, yy, zz); g.rotation.set(rx, ry, rz); g.scale.setScalar(s); par.add(g); box(6, 0.25, 4, mTile, g, 0, 0, 0, 0, 0, 0); box(6, 0.25, 4, mTile, g, 0, -1.1, 3.4, 0.6, 0, 0); box(6.2, 0.4, 0.5, mTile, g, 0, 0.3, -1.9, 0, 0, 0); box(5.6, 2.4, 0.25, mWall, g, 0, -1.4, -1.6, 0, 0, 0); return g; };
  parts.forEach((p, i) => { const n = i < 2 ? 3 : 2 + (rnd() * 3 | 0);
    for (let j = 0; j < n; j++) { const sx = (rnd() < 0.5 ? -1 : 1) * (p.wid / 2 + R(0.6, 3.5)) * (i < 2 ? 1.05 : 0.8), sz = R(-p.len / 2, p.len / 2), t = rnd();
      if (i < 2 && Math.abs(sz + p.len / 2 - (p.z > -40 ? 20 : 0)) < 0) continue;
      if (t < 0.35) roof(p.g, sx * 1.2, R(1.2, 3.5), sz, R(-0.9, 0.9), R(-1, 1), R(-0.8, 0.8) + (rnd() < 0.3 ? Math.PI : 0), R(0.7, 1.1));
      else if (t < 0.55) box(R(3, 5.5), R(3, 5), 0.3, mWall, p.g, sx, R(1.5, 2.5), sz, R(-0.5, 0.5), R(-1, 1), R(-0.4, 0.4));
      else if (t < 0.75) { const o = new T.Mesh(new T.CylinderGeometry(0.15, 0.2, R(7, 10), 10), mPole); o.position.set(sx, 3, sz); o.rotation.set(R(-0.4, 0.4), 0, R(-0.9, 0.9)); o.castShadow = true; p.g.add(o); box(1.8, 0.12, 0.12, mPole, o, 0, 3.6, 0, 0, 0, 0); }
      else if (t < 0.88) { for (const dx of [-0.75, 0.75]) box(0.12, 0.16, R(6, 12), mRail, p.g, sx + dx, 0.15, sz, 0, R(-0.1, 0.1), 0); for (let k = 0; k < 6; k++) box(2.2, 0.15, 0.25, mWood, p.g, sx, 0.05, sz - 4 + k * 1.4, 0, R(-0.1, 0.1), 0); }
      else box(R(3, 6), 0.4, 0.1, mRust, p.g, sx * 0.9, 0.7, sz, 0, R(-0.4, 0.4), R(-0.2, 0.2)); } });
  // 7) 宙を回る欠片（近い所は形、遠い所は群れ）。間を結ぶ綱（電線の切れ端）
  const dm = [mWall, mTile, mWood, mSoil, mPole];
  for (let i = 0; i < 170; i++) { const a = R(0, Math.PI * 2), r = R(25, 420), s = R(0.3, 2.6) * (r > 150 ? 2.5 : 1); const yy = R(-30, 110) * (r > 150 ? 1.4 : 0.6);
    const z0 = -Math.abs(Math.sin(a) * r) * 0.9 - 10, x0 = Math.cos(a) * r; if (Math.abs(x0) < 8 && z0 > -120 && yy < 12) continue; box(s, s * R(0.15, 0.7), s * R(0.4, 1), dm[(rnd() * dm.length) | 0], G, x0, yy, z0, R(0, 6), R(0, 6), R(0, 6)); }
  for (let i = 0; i < 6; i++) { const pa = parts[i], pb = parts[i + 1]; const g = new T.BufferGeometry().setFromPoints([new T.Vector3(R(-4, 4), pa.y + 3, pa.z - pa.len / 2), new T.Vector3(R(-4, 4), (pa.y + pb.y) / 2 - 2, (pa.z - pa.len / 2 + pb.z + pb.len / 2) / 2), new T.Vector3(R(-4, 4), pb.y + 3, pb.z + pb.len / 2)]); G.add(new T.Line(g, new T.LineBasicMaterial({ color: C('#2b2b2e') }))); }
  // 8) 嵐の時：横殴りの雨と細かい欠片
  if (look === 'storm') { const n = 2600, a = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = R(-40, 40), yy = R(-5, 30), zz = R(-160, 25); a.set([x, yy, zz, x + 2.4, yy - 0.7, zz + 0.3], i * 6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); G.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: C('#dfe6ec'), transparent: true, opacity: 0.35, depthWrite: false }))); }
  scene.fog = new T.FogExp2(C(LK.fog), look === 'storm' ? 0.006 : look === 'noon' ? 0.0009 : 0.0016);
  return { hp: [hp.x, hp.y, hp.z], parts: parts.length };
}

(async () => { const res = [];
  for (const look of LOOKS) { const b = await Q.launch();
    const r = await Q.openQA(b, `stage=1&autostart&seed=7&q=high&noteach`, { init: Q.seed(Q.PROG(), Q.META()) }), p = r.p; await Q.wait(p, 2500);
    for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!(window.RIDE.combat.sim && window.RIDE.combat.sim()))) break; await Q.wait(p, 500); }
    // 2 組目の相手が前から寄ってくる所（間 9〜22m、相手が見えている）まで進める。速回しを 30 コマずつに割り、間に実時間を挟む（次の相手の読み込みの Promise が進むように）
    await p.evaluate(() => { window.RIDE.combat.bot(true, 'human'); window.__eyeD0 = 4.5; window.__eyeD1 = 16; });
    let at = null; const tr = [];
    for (let c = 0; c < 900 && !at; c++) {
      at = await p.evaluate(() => { const L = window.__slice, T = L.THREE; for (let i = 0; i < 30; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); const S2 = L.R.combat.sim();
        if (S2 && S2.ei >= +(window.__eyeEi || 1) && L.enemy && L.enemy.root.visible && !(L.cam && L.cam.cine) && /stalk|approach|open|attack/.test(S2.mode)) { const d = L.enemy.root.getWorldPosition(new T.Vector3()).distanceTo(L.hero.root.getWorldPosition(new T.Vector3())); if (d > +(window.__eyeD0 || 9) && d < +(window.__eyeD1 || 22)) return { ei: S2.ei, mode: S2.mode, d: +d.toFixed(1) }; } } return null; });
      if (!at) await p.waitForTimeout(25); }
    const info = await p.evaluate(buildEye, look);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 24; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i % 4 === 3); } });
    const f = await Q.shot(p, OUT, 'eye_' + look); res.push({ look, at, info, errs: r.errs.slice(0, 5) }); console.log(look, JSON.stringify(at), JSON.stringify(info), r.errs.length);
    await b.close(); }
  fs.writeFileSync(path.join(OUT, 'eye.json'), JSON.stringify(res, null, 1)); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
