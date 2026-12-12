// kazecue.js（slice2、docs/149 §8）：風乗りの合図。風乗りが出せる間（combat.js の kazeOk が真の間）だけ、主人公の板の足元から相手の足元へ、
//   地を這う金の風の筋を 2 本（地に沿って左右に揺れて曲がる。まっすぐな線の束にはしない）。修練の「間合いの線」の軽い版。文字は出さない。
//   決まり・数値は変えない（出せる間の長さ・場面の数はそのまま）。見せるだけ。
//   控えめに：予兆の光（画で一番明るい、docs/68 T10）より暗い。半透明の通常の重ね（加算しない）・幅 0.1m・主人公から 0.5m 先〜相手の 0.8m 手前・地から 4cm。
//   出さない時：とどめの寄せなどの画（cam.cine）・崩れ・倒れ・登場・教えの止め・修練（修練は dojo.js の間合いの線）。?kazecue=0 で前（何も作らない）
//   描く回数 +1（出ている間だけ）、三角形 2×2×SEG。main.js は makeKazeCue(...) を一度呼ぶだけ（present.update を包んで、その後に毎コマ走る）。
export function makeKazeCue(o) {
  const { R, hero, getEnemy, cam, ride, present, THREE } = o, Cm = R.combat, Q = R.query || new URLSearchParams(location.search);
  if (Q.get('kazecue') === '0' || !present || !ride) return null;
  const SEG = 36, NS = 2, W = 0.1, Y = 0.04;
  const pos = new Float32Array(NS * (SEG + 1) * 2 * 3), uv = new Float32Array(NS * (SEG + 1) * 2 * 2), idx = [];
  for (let s = 0; s < NS; s++) for (let i = 0; i <= SEG; i++) { const b = (s * (SEG + 1) + i) * 2; uv.set([i / SEG, -1, i / SEG, 1], b * 2); if (i < SEG) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const U = { uK: { value: 0 }, uT: { value: 0 }, uC: { value: new THREE.Color(1.0, 0.8, 0.42) } };
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // 筋の芯は濃く縁は薄い。主人公から相手へ流れる明るい波（1 秒に約 1.6 本）。両端は溶かす。最大の不透明は 0.42
    fragmentShader: 'uniform float uK; uniform float uT; uniform vec3 uC; varying vec2 vU; void main(){ float e = 1.0 - smoothstep(0.25, 1.0, abs(vU.y)); float ends = smoothstep(0.0, 0.12, vU.x) * (1.0 - smoothstep(0.82, 1.0, vU.x)); float w = 0.45 + 0.55 * pow(0.5 + 0.5 * sin((vU.x * 3.2 - uT * 1.6) * 6.2832), 3.0); float a = uK * e * ends * w * 0.42; if (a < 0.004) discard; gl_FragColor = vec4(uC * (0.75 + 0.25 * w), a); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 2; mesh.name = 'kazeCue'; ride.add(mesh);
  const K = { k: 0, t: 0, stat: { shownSec: 0, on: 0 } };
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();
  const want = (S) => { if (!S || (R.stages && R.stages.dojo) || S.hold || S.fightOver || (cam && cam.cine)) return false; if (['broken', 'falling', 'victory', 'defeat', 'intro', 'arrive', 'turn'].includes(S.mode)) return false; return !!(S.kazeOk && S.kazeOk()); };
  function draw(S, rdt) {
    const e = getEnemy(); if (!e || !e.root || e.root.visible === false) return false;
    P0.copy(hero.root.position); P1.copy(e.root.position);   // 乗り物の座標（hero・相手の根はどちらも ride の子）
    const dx = P1.x - P0.x, dz = P1.z - P0.z, d = Math.hypot(dx, dz); if (d < 1.6) return false;
    const fx = dx / d, fz = dz / d, nx = -fz, nz = fx, a0 = 0.5, a1 = d - 0.8, t = K.t;
    for (let s = 0; s < NS; s++) { const ph = s * 2.4, amp = 0.16 + 0.06 * s, side = s ? -1 : 1;
      for (let i = 0; i <= SEG; i++) { const u = i / SEG, L = a0 + (a1 - a0) * u, env = Math.sin(Math.PI * u);
        const off = side * 0.12 * env + amp * env * Math.sin(u * 7.5 - t * 3.1 + ph) + 0.05 * Math.sin(u * 17 + t * 5.3 + ph);   // 地に沿って揺れる 2 本（交わりながら相手へ）
        const tx = Math.cos(u * 7.5 - t * 3.1 + ph) * amp * env * 7.5 / Math.max(1, a1 - a0), wx = nx - fx * tx, wz = nz - fz * tx, wl = Math.hypot(wx, wz) || 1;   // 曲がりに沿った幅の向き
        const cx = P0.x + fx * L + nx * off, cz = P0.z + fz * L + nz * off, y = P0.y + (P1.y - P0.y) * (L / d) + Y, hw = W * (0.55 + 0.45 * env) / 2;
        const b = ((s * (SEG + 1) + i) * 2) * 3; pos[b] = cx - wx / wl * hw; pos[b + 1] = y; pos[b + 2] = cz - wz / wl * hw; pos[b + 3] = cx + wx / wl * hw; pos[b + 4] = y; pos[b + 5] = cz + wz / wl * hw; } }
    g.attributes.position.needsUpdate = true; return true; }
  const pu = present.update.bind(present);
  present.update = (rdt) => { pu(rdt); try { const S = Cm.sim(), on = want(S);
    K.k = Math.max(0, Math.min(1, K.k + (on ? rdt / 0.12 : -rdt / 0.2))); K.t += rdt;
    if (K.k <= 0) { mesh.visible = false; return; }
    const ok = draw(S, rdt); mesh.visible = ok; U.uK.value = K.k * K.k * (3 - 2 * K.k); U.uT.value = K.t; if (ok && on) K.stat.shownSec += rdt; K.stat.on = on ? 1 : 0;
  } catch (er) { mesh.visible = false; console.error('[kazecue]', er); } };
  return K;
}
