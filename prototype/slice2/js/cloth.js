// cloth.js：マフラーの尾。長さ方向×幅方向の粒の網（幅方向にも自由度がある＝ねじれる・折れる）。ベルレ法＋距離の拘束＋体の球との当たり（体を貫かない）。
// 厚みのある帯（表・裏・縁）として毎コマ形を作り直す。背面法の線が出る。尾は何本でも1つの形（描画1回＋線1回）。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _n = V();
export class Cloth {
  constructor(strips, mat, lineOf) {   // strips：[{len, w0, w1, rows, cols, phase, grav, wind}]
    this.strips = strips.map((o) => Object.assign({ rows: 22, cols: 4, phase: 0, grav: 7, wind: 30, th: 0.006 }, o)); let nv = 0, idx = [];
    for (const s of this.strips) { const R = s.rows, C = s.cols; s.p = []; s.q = []; for (let i = 0; i < R * C; i++) { s.p.push(V()); s.q.push(V()); } s.base = nv; s.init = false;
      const f = (r, c) => nv + r * C + c, bk = (r, c) => nv + R * C + r * C + c;
      for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) { idx.push(f(r, c), f(r + 1, c), f(r, c + 1), f(r, c + 1), f(r + 1, c), f(r + 1, c + 1)); idx.push(bk(r, c), bk(r, c + 1), bk(r + 1, c), bk(r, c + 1), bk(r + 1, c + 1), bk(r + 1, c)); }
      for (let r = 0; r < R - 1; r++) { idx.push(f(r, 0), bk(r, 0), f(r + 1, 0), f(r + 1, 0), bk(r, 0), bk(r + 1, 0)); idx.push(f(r, C - 1), f(r + 1, C - 1), bk(r, C - 1), f(r + 1, C - 1), bk(r + 1, C - 1), bk(r, C - 1)); }
      for (let c = 0; c < C - 1; c++) { idx.push(f(R - 1, c), bk(R - 1, c), f(R - 1, c + 1), f(R - 1, c + 1), bk(R - 1, c), bk(R - 1, c + 1)); }
      nv += R * C * 2; }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.line = lineOf(this.mesh); this.group = new THREE.Group(); this.group.add(this.mesh, this.line); this.tris = idx.length / 3;
  }
  reset() { this.strips.forEach((s) => { s.init = false; }); }
  // anchors：尾ごとに [左端, 右端]（世界座標）。balls：[{c:Vector3, r}]（体の当たり）
  step(dt, anchors, balls, t, front, up) {   // up（任意）：{v：首→頭の向き（世界）, lim：留め具から上へ出してよい長さ}。尾は首の留め具より頭の側へ上げない＝頭に巻きつかない（docs/78 §18.7）
      // front（任意）：腰の正面の向き（世界）。尾は首の留め具を通るこの面より前へ出さない（胸の向きは斬りで大きくひねるので使わない）
    this.strips.forEach((s, si) => { const R = s.rows, C = s.cols, p = s.p, q = s.q, A = anchors[si], dl = s.len / (R - 1);
      const wAt = (r) => s.w0 + (s.w1 - s.w0) * Math.min(1, r / (R - 1) * 1.6);
      if (!s.init) { s.init = true; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c, u = c / (C - 1); p[k].lerpVectors(A[0], A[1], u); p[k].z += r * dl * 0.95; p[k].y += (u - 0.5) * (wAt(r) - s.w0) - r * dl * 0.15; q[k].copy(p[k]); } }
      const sub = dt > 0 ? 3 : 0, h = dt / 3;
      const E = this.env, ex = E ? E[0] * 12 : 0, ez = E ? E[1] * 12 : 0;   // 世界の風（docs/93 §7.3 P0-2：wind_state.js の向き×強さ。走りの向かい風 s.wind に足す）。無ければ前のまま
      for (let it = 0; it < sub; it++) {
        const damp = Math.pow(0.1, h);
        for (let r = 1; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c, v = r / (R - 1), u = c / (C - 1), ph = t * 7.5 - v * 5.2 + s.phase + (u - 0.5) * 1.6;
          const ax = (Math.sin(ph) * 22 + Math.sin(ph * 0.41 + 1.3) * 9) * v + ex * v, ay = -s.grav + Math.cos(ph * 0.83 + s.phase) * 10 * v + (u - 0.5) * 6, az = s.wind * (0.8 + 0.2 * Math.sin(ph * 0.6)) + ez * (0.5 + 0.5 * v);
          const x = p[k].x, y = p[k].y, z = p[k].z; p[k].x += (x - q[k].x) * damp + ax * h * h; p[k].y += (y - q[k].y) * damp + ay * h * h; p[k].z += (z - q[k].z) * damp + az * h * h; q[k].set(x, y, z); }
        for (let c = 0; c < C; c++) p[c].lerpVectors(A[0], A[1], c / (C - 1));
        const link = (i, j, L, st) => { const d = _a.subVectors(p[j], p[i]), l = d.length() || 1e-6, k = (l - L) / l * st; if (i < C) p[j].addScaledVector(d, -k); else { p[i].addScaledVector(d, k * 0.5); p[j].addScaledVector(d, -k * 0.5); } };
        for (let n = 0; n < 4; n++) { for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c; if (r < R - 1) link(k, k + C, dl, 1); if (c < C - 1 && r > 0) link(k, k + 1, wAt(r) / (C - 1), 1);
            if (r < R - 1 && c < C - 1) { const dg = Math.hypot(dl, wAt(r) / (C - 1)); link(k, k + C + 1, dg, 0.5); link(k + 1, k + C, dg, 0.5); } if (r < R - 2) link(k, k + 2 * C, dl * 2, 0.25); if (c < C - 2 && r > 0) link(k, k + 2, wAt(r) * 2 / (C - 1), 0.12); }   // 幅方向の曲げ：弱く（折れ目を角にせず、丸く折れる）
          for (const b of balls) for (let k = C; k < R * C; k++) { const d = _a.subVectors(p[k], b.c), l = d.length(); if (l < b.r) p[k].addScaledVector(d, (b.r - l) / (l || 1e-6)); }
          for (let k = C; k < R * C; k++) if (p[k].y < 0.03) p[k].y = 0.03;
          // 体の前へ回り込ませない：首の留め具より前（進行方向＝-z）へは出さない。屈みや斬りで体に巻きつくのを防ぐ（風は常に後ろ＝+z へ吹いている）
          const zf = Math.min(A[0].z, A[1].z) - 0.015; for (let k = 2 * C; k < R * C; k++) if (p[k].z < zf) p[k].z = zf;
          if (front) { _b.addVectors(A[0], A[1]).multiplyScalar(0.5); for (let k = 2 * C; k < R * C; k++) { const d = _a.subVectors(p[k], _b).dot(front) - 0.03; if (d > 0) p[k].addScaledVector(front, -d); } }
          if (up) { const ay = Math.max(A[0].dot(up.v), A[1].dot(up.v)) + up.lim; for (let k = 2 * C; k < R * C; k++) { const d = p[k].dot(up.v) - ay; if (d > 0) p[k].addScaledVector(up.v, -d); } } }
      } });
    this.build();
  }
  build() { const P = this.geo.attributes.position, N = this.geo.attributes.normal;
    for (const s of this.strips) { const R = s.rows, C = s.cols, p = s.p, th = s.th;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const k = r * C + c, r0 = Math.max(0, r - 1), r1 = Math.min(R - 1, r + 1), c0 = Math.max(0, c - 1), c1 = Math.min(C - 1, c + 1);
        _a.subVectors(p[r1 * C + c], p[r0 * C + c]); _b.subVectors(p[r * C + c1], p[r * C + c0]); _n.crossVectors(_a, _b).normalize();
        const f = s.base + k, bk = s.base + R * C + k, t2 = th * (c === 0 || c === C - 1 ? 0.5 : 1);
        P.setXYZ(f, p[k].x + _n.x * t2, p[k].y + _n.y * t2, p[k].z + _n.z * t2); N.setXYZ(f, _n.x, _n.y, _n.z); P.setXYZ(bk, p[k].x - _n.x * t2, p[k].y - _n.y * t2, p[k].z - _n.z * t2); N.setXYZ(bk, -_n.x, -_n.y, -_n.z); } }
    P.needsUpdate = true; N.needsUpdate = true; }
}
