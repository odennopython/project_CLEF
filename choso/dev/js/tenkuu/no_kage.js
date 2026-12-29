// 野の物の足もとの陰：近い物の下へ、地面の形に沿った薄い暗がりを一枚の形にまとめて敷く（描く数は全部で一つ）。物が地面に触れて見えるのは、地面の側が暗くなるから
//  部品ごとの足もとの大きさは焼いた表の b（半幅 x・z、真ん中のずれ x・z）。一つは真ん中と二重の輪で 21 点。高さは一度だけ尋ねて物に持たせる
import { THREE } from '../engine.js';
const { sin: S, cos: C, min, max, hypot: H } = Math, N = 10, PN = 1 + N * 2, KAZU = 190, TOO = 42, IX = (() => { const o = []; for (let i = 0; i < N; i++) { const j = (i + 1) % N; o.push(0, 1 + i, 1 + j, 1 + i, 1 + N + i, 1 + N + j, 1 + i, 1 + N + j, 1 + j); } return o; })();
export class Kage {
  constructor(E) {
    this.E = E; const g = this.g = new THREE.BufferGeometry(), I = new Uint16Array(KAZU * IX.length); for (let k = 0; k < KAZU; k++) for (let i = 0; i < IX.length; i++) I[k * IX.length + i] = IX[i] + k * PN; g.setIndex(new THREE.BufferAttribute(I, 1)); this.P = new Float32Array(KAZU * PN * 3); this.A = new Float32Array(KAZU * PN); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.A, 1)); g.setDrawRange(0, 0);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, vertexShader: 'attribute float a; varying float vA; varying vec3 vP; void main(){ vA=a; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float vA; varying vec3 vP; void main(){ float d=distance(vP,cameraPosition); gl_FragColor=vec4(.020,.016,.013,vA*vA*(3.-2.*vA)*smoothstep(42.,30.,d)); }' });
    const e = this.e = new THREE.Mesh(g, this.m); e.frustumCulled = false; e.renderOrder = 2; e.visible = false; e.matrixAutoUpdate = false; E.root.add(e); e.updateMatrixWorld(true); this.x = 1e9; this.z = 1e9; this.nk = 0; this.L = []; this.i = 0;
  }
  /** 一つ分の点（地面を尋ねるのは初めの一度だけ） */
  ten(o, b) { const E = this.E, s = o.s ?? 1, a = o.a ?? 0, c = C(a), n = S(a), P = new Float32Array(PN * 3), put = (i, x, z) => { const X = o.x + (x * c + z * n) * s, Z = o.z + (z * c - x * n) * s; P[i * 3] = X; P[i * 3 + 1] = (E.ue(X, Z) ?? -999) + .035; P[i * 3 + 2] = Z; }; put(0, b[2], b[3]); const soto = .22 + .30 * min(1.6, max(b[0], b[1])); for (let i = 0; i < N; i++) { const u = i / N * 6.2832, x = S(u), z = C(u); put(1 + i, b[2] + x * b[0] * .92, b[3] + z * b[1] * .92); put(1 + N + i, b[2] + x * (b[0] + soto / s), b[3] + z * (b[1] + soto / s)); } let lo = 1e9; for (let i = 0; i < PN; i++) lo = min(lo, P[i * 3 + 1]); return lo < -900 ? 0 : P; }
  tick(x, z, T) {
    const E = this.E; if (H(x - this.x, z - this.z) > 3.5 || T - (this.t ?? -9) > 4 || T < this.t) { this.x = x; this.z = z; this.t = T; const L = []; for (const q of E.c64.values()) if (q.d < TOO && q.b[0]) for (const o of q.L) { const b = E.J[o.k]?.b; if (!b || o.uchi || o.ku || o.rx || o.dy > .4) continue; const d = H(o.x - x, o.z - z); if (d < TOO) L.push([d, o, b]); } L.sort((p, q) => p[0] - q[0]); this.L = L.slice(0, KAZU); this.i = 0; this.w = 0; }
    /* 一コマに、点を新しく作るのは四つまで。写すだけの物は四十まで */
    if (this.i < this.L.length) { let atara = 0, n = 0; while (this.i < this.L.length && atara < 4 && n < 40) { const [, o, b] = this.L[this.i++]; if (o.kg9 === undefined) { o.kg9 = this.ten(o, b); atara++; } n++; if (!o.kg9) continue; const k = this.w++, k9 = o.k, usu = /^(mugi|take_s|hinata|utsuwa|koishi|hone|saku)$/.test(k9) ? .34 : .62; this.P.set(o.kg9, k * PN * 3); for (let i = 0; i < PN; i++) this.A[k * PN + i] = i > N ? 0 : i ? usu : usu * 1.1; } this.g.attributes.position.needsUpdate = this.g.attributes.a.needsUpdate = true; if (this.w > this.nk || this.i >= this.L.length) { this.nk = this.w; this.g.setDrawRange(0, this.w * IX.length); } this.e.visible = this.nk > 0; }
  }
  hanatsu() { this.g.dispose(); this.m.dispose(); this.e.removeFromParent(); }
}
