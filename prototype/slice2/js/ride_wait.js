// 待ちの間の道（P2、docs/128 §17・§18）：殻の道で時刻を移し終えても次の用意ができていない時、道の先に次のステージの景が霞から現れて、ゆっくり近づく（着かない）。
//   景は 1 回で描く（形はすべて 1 つの形に焼く）。色は画素ごとに距離で霞へ寄せる（空気遠近：遠いほど空の色に近く、対比が低い）。
//   灯は 1 回（大きさと明るさをばらつかせた点）、灯台の灯は 1 回（回る光がこちらを向くたびに強く光る）。描画は合わせて +3 回。
//   どの景も根元は海の面より下（y＝-6）まで下ろす＝地面か水の線に接地する。
import * as THREE from 'three';

// 切妻の屋根：断面が三角（幅 1、高さ 1、頂は真ん中）、棟は z の向き（長さ 1）
function gable() {
  const a = [-0.5, 0, 0.5], b = [0.5, 0, 0.5], c = [0, 1, 0.5], d = [-0.5, 0, -0.5], e = [0.5, 0, -0.5], f = [0, 1, -0.5];
  const T = [a, b, c, e, d, f, a, c, f, a, f, d, b, e, f, b, f, c, a, d, e, a, e, b];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(), 3)); return g;
}
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), GAB = gable(), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0),
  CONE = new THREE.ConeGeometry(0.5, 1, 10).translate(0, 0.5, 0), TOWER = new THREE.CylinderGeometry(0.12, 0.5, 1, 4).translate(0, 0.5, 0);
const GROUND = -6;   // 根元（海の面 -2.7 より下）

export function buildWait(to, o = {}) {
  to = String(to || ''); const s5 = to === '5', tall = to === '3', P = [], W = [];
  let seed = 7 + to.length * 31 + (+to || 9); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
  const add = (geo, x, y, z, sx, sy, sz, ry = 0) => { const g = geo.clone(); g.scale(sx, sy, sz); if (ry) g.rotateY(ry); g.translate(x, y, z); const n = g.index ? g.toNonIndexed() : g; const a = n.attributes.position.array; for (let i = 0; i < a.length; i++) P.push(a[i]); };
  const grounded = (geo, x, top, z, sx, sz, ry) => add(geo, x, GROUND, z, sx, top - GROUND, sz, ry);   // 根元を下ろした箱（top＝上の高さ）
  // 窓の灯：数は少なめ。大きさ（画素）と明るさをばらつかせる。t＝色の種類
  const win = (x, y, z, t, k = 1) => W.push(x, y, z, rr(1.4, 3.6) * k, rr(0.35, 1.25), t);
  const pole = (x, z, h) => { grounded(BOX, x, h, z, 0.35, 0.35); add(BOX, x, h - 1.2, z, 2.2, 0.18, 0.18); };   // 電柱と腕木
  const pylon = (x, z, h) => { grounded(TOWER, x, h, z, h * 0.16, h * 0.16); for (const [y, w] of [[h * 0.78, h * 0.42], [h * 0.62, h * 0.52], [h * 0.46, h * 0.36]]) add(BOX, x, y, z, w, 0.5, 0.5); };   // 鉄塔（四角錐と三段の腕）
  const waterTower = (x, y, z) => { for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) add(BOX, x + dx, y, z + dz, 0.22, 2.6, 0.22); add(CYL, x, y + 2.6, z, 2.6, 2.4, 2.6); add(CONE, x, y + 5.0, z, 2.8, 1.1, 2.8); };
  const sign = (x, y, z, sd) => { add(BOX, x - 1.6, y, z, 0.25, 2.2, 0.25); add(BOX, x + 1.6, y, z, 0.25, 2.2, 0.25); add(BOX, x, y + 2.2, z, rr(5, 8), rr(2.2, 3.4), 0.3, sd * 0.25); };   // 屋上の看板
  if (s5) {
    // 堤防：低い壁の上に消波ブロック（大きさと向きの違う塊を不揃いに）
    grounded(BOX, 14, 0.6, -110, 5.0, 230);
    for (let z = 4; z > -225; z -= rr(1.6, 3.2)) add(BOX, 12.6 + rr(-0.8, 0.8), 0.4, z, rr(1.2, 2.2), rr(0.9, 2.0), rr(1.2, 2.2), rr(0, 1.5));
    // 灯台：台・胴（すぼまる）・回廊・灯室・屋根
    const lx = 15, lz = -150; grounded(BOX, lx, 2.2, lz, 9, 9); add(new THREE.CylinderGeometry(1.7, 2.6, 1, 14).translate(0, 0.5, 0), lx, 2.2, lz, 1, 20, 1); add(CYL, lx, 22.2, lz, 4.8, 0.5, 4.8); add(CYL, lx, 22.7, lz, 2.4, 2.4, 2.4); add(CONE, lx, 25.1, lz, 3.2, 1.5, 3.2); add(BOX, lx, 26.6, lz, 0.15, 1.0, 0.15);
    // 港町（左の奥）：屋根の高さを不揃いに・切妻と平屋根・煙突・岸壁のクレーン
    for (let k = 0; k < 46; k++) { const x = -rr(34, 190), z = -rr(20, 200), w = rr(5, 13), d = rr(5, 12), h = rnd() < 0.2 ? rr(14, 30) : rr(3.5, 10);
      grounded(BOX, x, h, z, d, w); if (h < 11 && rnd() < 0.6) add(GAB, x, h, z, d * 1.05, rr(1.6, 3.2), w * 1.04); else if (rnd() < 0.3) waterTower(x + rr(-1, 1), h, z);
      if (rnd() < 0.5) win(x + d / 2 + 0.2, rr(1, h * 0.85), z + rr(-w, w) * 0.35, 1); }
    for (const [x, z, h] of [[-52, -70, 22], [-70, -105, 26], [-46, -150, 20]]) { add(BOX, x - 2, GROUND, z, 0.9, h - GROUND, 0.9); add(BOX, x + 2, GROUND, z, 0.9, h - GROUND, 0.9); add(BOX, x, h, z, 5.6, 2.4, 2.6); add(BOX, x + 9, h + 1.0, z, 18, 0.9, 0.9); add(BOX, x - 5, h + 1.0, z, 6, 0.9, 0.9); add(BOX, x, h + 2.4, z, 0.5, 4.5, 0.5); }   // 岸壁のクレーン（脚・機械室・腕は塔の頂から海の側へ・釣り合いの腕・頂の柱）
    for (const [x, z, h] of [[-92, -120, 34], [-130, -80, 40]]) { grounded(CYL, x, h, z, 2.2, 2.2); win(x, h - 0.6, z, 4, 0.8); }   // 煙突（頂に赤い灯）
    pylon(-150, -170, 52);
  } else {
    for (const sd of [-1, 1]) {
      // 通りの家並み（道に面した 2 階家。切妻の棟は道の向き、ところどころ向きを変える）
      for (let z = 2; z > -185; z -= rr(7, 14)) { const w = rr(6, 12), d = rr(7, 12), h = rr(4.2, 9.5), x = sd * (10 + d / 2 + rr(0, 3)), turn = rnd() < 0.3;
        grounded(BOX, x, h, z, d, w); if (rnd() < 0.8) add(GAB, x, h, z, turn ? w * 1.05 : d * 1.06, rr(1.8, 3.4), turn ? d * 1.04 : w * 1.05, turn ? Math.PI / 2 : 0); else if (rnd() < 0.5) sign(x, h, z, sd);
        if (rnd() < 0.45) win(x - sd * d / 2 - 0.2, rr(1.5, h * 0.9), z + rr(-w, w) * 0.3, 1); }
      // 奥の街（屋根の線を高低に。ビルの屋上に給水塔・看板・アンテナ）
      for (let k = 0; k < 26; k++) { const x = sd * rr(28, 120), z = -rr(10, 190), w = rr(7, 16), d = rr(7, 14), h = rnd() < 0.3 ? rr(16, tall ? 46 : 30) : rr(7, 14);
        grounded(BOX, x, h, z, d, w); const r = rnd(); if (r < 0.25) waterTower(x + rr(-2, 2), h, z + rr(-2, 2)); else if (r < 0.45) sign(x, h, z, sd); else if (r < 0.6) add(BOX, x + rr(-2, 2), h, z, 0.2, rr(4, 9), 0.2); else if (h < 15) add(GAB, x, h, z, d * 1.05, rr(2, 3.5), w * 1.04);
        if (rnd() < 0.55) win(x - sd * d / 2 - 0.2, rr(2, h * 0.9), z + rr(-w, w) * 0.3, rnd() < 0.3 ? 2 : 1); }
      // 電柱（通りの両側）と鉄塔（奥）
      for (let z = -4; z > -185; z -= rr(22, 30)) pole(sd * 9.2, z, rr(8.5, 10));
      pylon(sd * rr(70, 95), -rr(60, 150), rr(40, 55));
      // 通りの灯（S2＝提灯、S3・S4＝看板、ほか＝街灯）
      for (let z = 0; z > -180; z -= rr(8, 15)) win(sd * 8.6, rr(3.4, 4.6), z, 3, 1.2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const U = { haze: { value: new THREE.Color(0.5, 0.5, 0.55) }, ink: { value: new THREE.Color(s5 ? 0x0a0e18 : 0x1a1e2c) }, L: { value: s5 ? 150 : 230 }, fade: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, depthWrite: true,
    vertexShader: 'varying float vD, vY; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = length(w.xyz - cameraPosition); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    // 空気遠近：遠いほど霞（空の地平の色）へ。水の近くは靄でさらに薄い。fade（現れ始め）が低いうちは全部が霞の色
    fragmentShader: 'uniform vec3 haze, ink; uniform float L, fade; varying float vD, vY; void main(){ float f = 1.0 - exp(-vD / L); f = mix(f, 1.0, 0.35 * exp(-max(vY + 2.7, 0.0) / 5.0)); f = mix(1.0, f, fade); gl_FragColor = vec4(mix(ink, haze, clamp(f, 0.0, 1.0)), 1.0); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 12;   // 空の重ね（遠い面）より後
  // 灯：位置・大きさ・明るさ・色の種類
  const n = W.length / 6, pos = new Float32Array(n * 3), att = new Float32Array(n * 2), col = new Float32Array(n * 3);
  const C = (t) => (t === 4 ? [1.6, 0.2, 0.15] : s5 ? [1.0, 0.82, 0.55] : t === 3 ? (to === '2' ? [1.5, 0.6, 0.2] : to === '3' || to === '4' ? [0.6, 0.85, 1.4] : [1.2, 0.95, 0.6]) : t === 2 ? [1.3, 0.55, 0.85] : [1.15, 0.92, 0.6]);
  for (let i = 0; i < n; i++) { pos.set(W.slice(i * 6, i * 6 + 3), i * 3); att.set([W[i * 6 + 3], W[i * 6 + 4]], i * 2); col.set(C(W[i * 6 + 5]), i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('sb', new THREE.BufferAttribute(att, 2)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pm = new THREE.ShaderMaterial({ uniforms: { op: { value: 0 }, px: { value: o.px || 1 }, L: U.L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec2 sb; attribute vec3 color; uniform float px, L; varying vec3 vC; varying float vK; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float d = length(w.xyz - cameraPosition); vK = sb.y * exp(-d / (L * 1.6)); vC = color; gl_PointSize = sb.x * px * clamp(260.0 / d, 0.6, 1.8); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float op; varying vec3 vC; varying float vK; void main(){ float r = length(gl_PointCoord - 0.5); float a = 1.0 - smoothstep(0.12, 0.5, r); gl_FragColor = vec4(vC * a * vK * op, 1.0); }' });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 13;
  const grp = new THREE.Group(); grp.add(mesh, pts);
  let lamp = null; if (s5) { const lm = new THREE.PointsMaterial({ color: new THREE.Color(2.2, 1.9, 1.3), size: 6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute([15, 24, -150], 3)); lamp = new THREE.Points(lg, lm); lamp.frustumCulled = false; lamp.renderOrder = 13; grp.add(lamp); }
  return { group: grp, tris: P.length / 9, lights: n,
    // e：現れの度合い（0〜1）、t：道の時間、haze：道の先の地平の空の色（リニア）
    update(e, t, haze) { if (haze) U.haze.value.copy(haze); U.fade.value = e; pm.uniforms.op.value = Math.min(1, 0.1 + 1.1 * e);
      if (lamp) { const b = Math.pow(Math.max(0, Math.cos(t * 0.75)), 14); lamp.material.opacity = Math.min(1, 0.25 + 0.9 * e); lamp.material.size = (5 + 4 * e) * (1 + 2.2 * b); } },
    dispose() { g.dispose(); m.dispose(); pg.dispose(); pm.dispose(); if (lamp) { lamp.geometry.dispose(); lamp.material.dispose(); } } };
}
