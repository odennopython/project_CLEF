// 鳴った所へ降りる、大きな手（docs/105 の 11・14）：葦と泥で出来た、腕だけの物。上は霧の中で、誰の手かは見せない。
//  落ちる前に、下の影と水の輪で分かる（1.1 秒）→ 落ちる → 指が泥に食い込んで、3 秒抜けない → 上がる
import { THREE, triMat } from '../engine.js';
const { sin: S, cos: C, PI, min, max, hypot: H } = Math, h1 = i => { const s = S(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
/** 太さの変わる管。節と、縦の筋（束ねた葦）を持つ。P [[x,y,z,半径]…] */
function kuda(O, P, n, tate = .1, sue = 1) {
  const up = new THREE.Vector3(0, 0, 1), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let pre = -1; const L = []; for (let i = 0; i < P.length - 1; i++) { const m = i < P.length - 1 ? 3 : 1; for (let k = 0; k < m; k++) { const u = k / m, a = P[i], b = P[i + 1], q = P[max(0, i - 1)], w = P[min(P.length - 1, i + 2)]; L.push([0, 1, 2, 3].map(c => { const v = u * u, t = v * u; return .5 * (2 * a[c] + (b[c] - q[c]) * u + (2 * q[c] - 5 * a[c] + 4 * b[c] - w[c]) * v + (3 * a[c] - q[c] - 3 * b[c] + w[c]) * t); })); } } L.push(P.at(-1));
  const s0 = O.sd = (O.sd ?? 0) + 7; L.forEach((p, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); A.crossVectors(Math.abs(T.z) > .95 ? new THREE.Vector3(1, 0, 0) : up, T).normalize(); B.crossVectors(T, A); const st = O.p.length / 3; for (let j = 0; j < n; j++) { const e = j / n * 2 * PI, suji = 1 + tate * (S(e * 5 + s0) * .5 + S(e * 9 + i * .35 + s0) * .5) + tate * .8 * (h1(i * 13 + j + s0) - .5), r = max(.01, p[3]) * suji; O.p.push(p[0] + (A.x * C(e) + B.x * S(e)) * r, p[1] + (A.y * C(e) + B.y * S(e)) * r, p[2] + (A.z * C(e) + B.z * S(e)) * r); O.a.push(.55 + .45 * min(1, max(0, .5 + (suji - 1) * 5))); } if (pre >= 0) for (let j = 0; j < n; j++) { const k = (j + 1) % n; O.i.push(pre + j, pre + k, st + k, pre + j, st + k, st + j); } pre = st; });
  if (sue) { const p = L.at(-1), k = O.p.length / 3; O.p.push(p[0] + T.x * p[3] * .6, p[1] + T.y * p[3] * .6, p[2] + T.z * p[3] * .6); O.a.push(.8); for (let j = 0; j < n; j++) O.i.push(pre + j, pre + (j + 1) % n, k); }
}
const ami = O => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(O.p, 3)); g.setIndex(O.i); g.computeVertexNormals(); const N = g.attributes.normal, a = new Float32Array(N.count * 4); for (let i = 0; i < N.count; i++) { a[i * 4] = N.getX(i); a[i * 4 + 1] = N.getY(i); a[i * 4 + 2] = N.getZ(i); a[i * 4 + 3] = O.a[i]; } g.setAttribute('nao', new THREE.BufferAttribute(a, 4)); return g; };
const YUBI = [[-1.28, 3.0, .92, -.16], [-.45, 3.75, 1.02, -.05], [.42, 3.55, 1, .05], [1.22, 2.75, .86, .17]]; // 付け根の x・長さ・太さ・開き
function kata() {
  const U = { p: [], i: [], a: [] }, Y = { p: [], i: [], a: [] };
  // 腕：霧の中から斜めに降り、手首で折れる。ほどけた葦の束が垂れる
  kuda(U, [[1.2, 42, -30, 1.9], [.6, 30, -21, 1.75], [-.3, 20, -13.5, 1.55], [.1, 12, -7.6, 1.2], [.2, 6, -4.2, 1.0], [0, 2.4, -2.3, .82], [0, 1.15, -1.15, .95]], 16, .15, 0);
  for (let i = 0; i < 26; i++) { const u = h1(i * 3) * .8, y = 3 + 24 * u, z = -2.8 - 15.5 * u, b = h1(i * 5) * 6.28, r = 1 + .6 * u, l = 1.5 + 3.4 * h1(i * 7), x = C(b) * r; kuda(U, [[x, y, z + S(b) * r, .07], [x * 1.25, y - l * .5, z + S(b) * r * 1.3, .055], [x * 1.3 + .3 * h1(i), y - l, z + S(b) * r * 1.35, .012]], 5, .05); }
  // 掌と、骨の筋
  kuda(U, [[0, 1.2, -1.5, .9], [0, .95, -.4, 1.25], [0, .86, .7, 1.42], [0, .80, 1.55, 1.34]], 14, .09); for (const [x, , w] of YUBI) kuda(U, [[x * .45, 1.95, -.9, .16], [x * .8, 1.98, .3, .26 * w], [x, 1.50, 1.5, .46 * w]], 8, .12);
  kuda(U, [[1.0, 1.0, -.6, .55], [2.1, 1.05, .15, .52], [2.75, .85, 1.15, .42], [2.95, .30, 2.05, .30], [2.95, .02, 2.45, .13]], 10, .12); /* 親指 */
  // 四本の指：節が太く、先は細い。付け根（z=1.5, y=1.2）で一度に曲がる
  for (const [x, l, w, k] of YUBI) { const f = (u, y, r) => [x + k * u * l, y, u * l, r * w]; kuda(Y, [f(-.08, .12, .50), f(.10, .42, .46), f(.36, .62, .37), f(.46, .66, .45), f(.66, .30, .30), f(.75, .05, .36), f(.92, -.72, .22), f(1.0, -1.10, .09)], 10, .13); }
  return [ami(U), ami(Y)];
}
let G = null, ZAI = null, KAGE = null;
const kageZai = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.92)'); g.addColorStop(.55, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, color: 0, polygonOffset: true, polygonOffsetFactor: -4 }); };
export class Te {
  constructor(c) { this.c = c; this.t = -1; }
  /** (x,z) へ、a の方角（腕の来る側）から降ろす。ataru＝着いた時に呼ぶ */
  oroshi(x, z, a, o = {}) { const c = this.c, W = c.W; if (this.t >= 0) return false; G ??= kata(); ZAI ??= triMat('thatch', .5, { tint: [.50, .43, .30], bump: 1.6 }); KAGE ??= kageZai();
    if (!this.g) { const g = this.g = new THREE.Group(); const u = new THREE.Mesh(G[0], ZAI), y = this.y = new THREE.Mesh(G[1], ZAI); y.position.set(0, 1.2, 1.5); for (const m of [u, y]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); } g.scale.setScalar(o.sc ?? 1.25); g.rotation.order = 'YXZ'; c.R.scene.add(g); this.k = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), KAGE.clone()); this.k.renderOrder = 3; c.R.scene.add(this.k); }
    this.x = x; this.z = z; this.o = o; const s = W.raw(x, z), l = W.waterLevel?.(x, z) ?? -99; this.mizu = l > s + .15; this.y0 = max(s, l - 1.1) - .15; this.t = 0; this.ta = 0; this.g.rotation.y = a + PI; this.g.visible = false; this.k.visible = true; this.k.position.set(x, max(s, l) + .07, z); c.A.play?.('amb/gust', { p: { x, y: this.y0 + 3, z }, dB: 4, ref: 14, max: 130, r: .55 }); return true; }
  get iru() { return this.t >= 0; }
  tick(dt) {
    if (this.t < 0) return; const t = this.t += dt, c = this.c, g = this.g, o = this.o, q = { x: this.x, y: this.y0 + .3, z: this.z };
    const k = min(1, t / 1.1), kd = t > 4.6 ? max(0, 1 - (t - 4.6) / 1.2) : 1; this.k.scale.setScalar(5 + 7.5 * k); this.k.material.opacity = .85 * k * kd; if (this.mizu && t < 1.1 && (this.w = (this.w ?? 0) - dt) < 0) { this.w = .28; c.splash?.({ x: q.x + (Math.random() - .5) * 5, y: q.y + 1, z: q.z + (Math.random() - .5) * 5 }, 4, .5); }
    g.visible = t > .78; const f = min(1, max(0, (t - .78) / .34)), u = t < 4.4 ? 0 : (t - 4.4) / 2.3; let y = 34 * (1 - f * f) + (u > 0 ? 36 * u * u * (3 - 2 * u) : 0); /* 抜く前に、二度だけ引く */ if (t > 3.5 && t < 4.4) y += .22 * max(0, S((t - 3.5) / .9 * 4 * PI));
    g.position.set(this.x, this.y0 + y, this.z); g.rotation.x = .10 * (1 - f) + .16 * max(0, u); g.rotation.z = .02 * S(t * 2.3); const nigiri = t < 1.12 ? -.34 : min(.34, -.34 + (t - 1.12) * 1.7); this.y.rotation.x = nigiri + (t > 1.6 && t < 4.4 ? .05 * S(t * 7) : 0) - .3 * max(0, u);
    if (!this.ta && t >= 1.12) { this.ta = 1; c.A.slam?.(1.5, { p: q }); c.shake?.(max(.12, .75 * (1 - H(c.P.pos.x - q.x, c.P.pos.z - q.z) / 70))); c.vib?.(40); if (this.mizu) { for (let i = 0; i < 7; i++) c.splash?.({ x: q.x + S(i * .9) * 3.4, y: q.y + 1, z: q.z + C(i * .9) * 3.4 }, 16, 1.7); } c.dust?.(q, 46, 3.4); if (!c.P.dead && !c.P.inAir && H(c.P.pos.x - q.x, c.P.pos.z - q.z) < (o.r ?? 0)) c.hurtMe?.(o.itami ?? 24, 90, q, 1); o.ataru?.(); }
    if (t > 6.7) { this.t = -1; g.visible = this.k.visible = false; o.owari?.(); }
  }
  kesu() { this.t = -1; this.g?.removeFromParent(); this.k?.removeFromParent(); this.k?.material.dispose(); this.g = this.k = null; }
}
