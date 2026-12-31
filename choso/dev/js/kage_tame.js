// 影の溜め（docs/94 §38）：動かない物（部品・小物の束・家）の近い影を、一度だけ描いて使い回す。毎コマ描くのは動く物だけ
//   絵は一つの配列（一目 2.5cm、16bit）。層 0 動く物、層 1 溜めた動かない物（溜める間だけ在る）。層ごとに描く先を付けるので、写しは要らない
//   日は動かない（SUN は定数）。層 1 は世界に貼り付けた巻き取り式で、歩いて新しく入った帯だけを描き足し、端は反対側へ巻く。目の置き方が世界に固定なので、継ぎ目が動かない
//   切り替え：KAGE9=1 で溜める。0 は前の形（毎コマ全部を層 0 へ）。遊んでいる途中でも替えられる
import { THREE, G, SUN, SMAP } from './engine.js';
const V3 = THREE.Vector3, { floor: F, round, abs, min, max, hypot: H, ceil } = Math;
const S9 = 52 /* 一枚が覆う幅 m */, ZR = 125, FAR9 = 250;
let N9 = 0, PX = 0, OBI = 0 /* 1m 動くごとに帯を足す */, X9, Y9; const dot = (a, x, y, z) => a.x * x + a.y * y + a.z * z;
const hajime = () => { if (N9) return; N9 = SMAP; PX = S9 / N9; OBI = ceil(1 / PX); X9 = new V3(0, 1, 0).cross(SUN).normalize(); Y9 = new V3().copy(SUN).cross(X9); /* 日から見た右・上（three.js の lookAt と同じ取り方）。engine.js の値は、読み込みの途中ではまだ無い */ };
export class KageTame {
  constructor(R) {
    hajime(); this.R = R; this.s = new THREE.Scene(); this.s.matrixWorldAutoUpdate = false; this.c = new THREE.OrthographicCamera(); this.c.near = 1; this.c.far = FAR9; this.m = {}; this.cx = null; this.Q = []; this.on = 0; this.kazu = { obi: 0, zen: 0, meirei: 0 }; this.tsukuru(1);
  }
  /** 影の絵を作る。k：層の数（溜めない間は、動く物の一枚だけ。約 8MB） */
  tsukuru(k) {
    const { R } = this, r = R.r, gl = this.gl = r.getContext(), n = N9;
    if (this.L) { for (const o of this.L) if (o) { gl.deleteFramebuffer(r.properties.get(o).__webglFramebuffer); r.properties.remove(o); } gl.deleteTexture(this.g); r.properties.remove(this.T); r.resetState(); } this.k = k; const t = this.T = new THREE.DepthTexture(n, n, THREE.UnsignedShortType, undefined, THREE.RepeatWrapping, THREE.RepeatWrapping, THREE.LinearFilter, THREE.LinearFilter, 1, THREE.DepthFormat, k); t.compareFunction = THREE.LessEqualCompare; t.isArrayTexture = true;
    // 絵は自分で確保する（three は、中身の無い配列の奥行きを、描く先としてしか作らない）
    const q = r.properties.get(t), g = this.g = gl.createTexture(); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, g); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, n, n, k); for (const [k, v] of [['TEXTURE_WRAP_S', 'REPEAT'], ['TEXTURE_WRAP_T', 'REPEAT'], ['TEXTURE_MIN_FILTER', 'LINEAR'], ['TEXTURE_MAG_FILTER', 'LINEAR'], ['TEXTURE_COMPARE_MODE', 'COMPARE_REF_TO_TEXTURE'], ['TEXTURE_COMPARE_FUNC', 'LEQUAL']]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl[k], gl[v]); r.state.unbindTexture?.(); q.__webglTexture = g; q.__webglInit = true; q.__version = t.version;
    this.L = [0, 1].map(i => { if (i >= k) return null; const f = gl.createFramebuffer(); r.state.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, g, 0, i); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); this.ng ??= gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE ? undefined : 1; gl.clearDepth(1); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); const o = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false }); r.setRenderTargetFramebuffer(o, f); return o; }); r.state.bindFramebuffer(gl.FRAMEBUFFER, null); r.resetState(); if (this.ng) console.warn('影の溜め：描く先が作れない');
    G.uKgT9.value = t; if (R.sun) R.sun.shadow.map = this.L[0];
  }
  /** 部品と小物の世界（world.js）を受け持つ */
  tsunagu(W) { this.W = W; W.kt9 = null; this.okN = -1; }
  kaeru(v) { v = v && !this.ng && this.W ? 1 : 0; if (v === this.on) return; this.on = v; if ((v ? 2 : 1) !== this.k) this.tsukuru(v ? 2 : 1); this.W.kt9 = v ? this : null; this.cx = null; this.Q.length = 0; for (const P of this.W.pools) for (let i = 0; i < 2; i++) if (P.M[i]) P.M[i].castShadow = !v; if (this.W.er9) this.W.er9[6] = 0, this.W.er9[0] = 1e9; }
  /** 形が替わった所（世界の球）。次のコマに、その四角だけを描き直す */
  yogosu(x, y, z, r) { if (this.cx === null) return; if (this.Q.length > 6) { this.cx = null; return; } const u = dot(X9, x, y, z) / PX, v = dot(Y9, x, y, z) / PX, k = r / PX + 4; this.Q.push([F(u - k), ceil(u + k), F(v - k), ceil(v + k)]); }
  /** 毎コマ、近い影の箱の芯 f が決まった後に呼ぶ */
  tick(f) {
    this.kaeru(globalThis.KAGE9 === 1); /* まだ試し。既定は切（前の形）。確かめ終えたら !== 0 にする */ const U = G.uKgZ9.value; if (!this.on) { U.z = 0; return; } const W = this.W, up = !!(W.tk?.on || G.uTk.value.x); if (up) { U.z = 0; this.cx = null; return; }
    const u = round(dot(X9, f.x, f.y, f.z) / PX), v = round(dot(Y9, f.x, f.y, f.z) / PX), z = dot(SUN, f.x, f.y, f.z), h = N9 / 2, half = W.kOf?.(W.tideTo) > .5 ? 1 : 0;
    if (W.okN !== this.okN && this.cx !== null) { const t = performance.now(); if (t - (this.t0 ?? -1e9) > 600) { this.t0 = t; this.okN = W.okN; if (this.chikai(f)) this.cx = null; } } if (half !== this.half) this.cx = null; /* 遅れて届いた部品、潮 */
    if (this.cx === null || abs(u - this.cx) >= N9 || abs(v - this.cy) >= N9 || abs(z - this.cz) > 28) { this.cx = u; this.cy = v; this.cz = z; this.okN = W.okN; this.half = half; this.t0 = performance.now(); this.Q.length = 0; this.kazu.zen++; this.kaku(u - h, u + h, v - h, v + h, f); }
    else { const a = this.cx, b = this.cy; if (abs(u - a) >= OBI) { this.cx = u; u > a ? this.kaku(a + h, u + h, b - h, b + h, f) : this.kaku(u - h, a - h, b - h, b + h, f); this.kazu.obi++; } if (abs(v - b) >= OBI) { const c = this.cx; this.cy = v; v > b ? this.kaku(c - h, c + h, b + h, v + h, f) : this.kaku(c - h, c + h, v - h, b - h, f); this.kazu.obi++; } if (this.Q.length) { const [x0, x1, y0, y1] = this.Q.shift(), A = max(x0, this.cx - h), B = min(x1, this.cx + h), C = max(y0, this.cy - h), D = min(y1, this.cy + h); if (A < B && C < D) this.kaku(A, B, C, D, f); } }
    // 動く物の箱の座標 → 溜めた絵の座標（どちらも同じ向き・同じ細かさ）
    const w = x => x - F(x); U.set(w(dot(X9, f.x, f.y, f.z) / S9 - .5), w(dot(Y9, f.x, f.y, f.z) / S9 - .5), 189 / (FAR9 - 1), (this.cz + ZR - 1 - z - 94) / (FAR9 - 1));
  }
  /** 前に見た後で形の届いた部品が、近くに在るか */
  chikai(f) { const W = this.W, S = new Set(); for (const P of W.pools) if (P.ok === 2 && !P.kn9) { P.kn9 = 1; S.add(P.k); } if (!S.size) return false; for (const T of W.tiles.tiles) { if (T.x > f.x + 90 || T.x + 256 < f.x - 90 || T.z > f.z + 90 || T.z + 256 < f.z - 90) continue; for (const b of T.B) if (!b.small && S.has(b.k) && H(b.x - f.x, b.z - f.z) - b.R < 60) return true; } return false; }
  zai(m) { const s = m.side === THREE.DoubleSide ? 2 : m.side === THREE.BackSide ? 0 : 1; return this.m[s] ??= new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, side: [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide][s] }); } // 表だけの物は裏を描く（three.js の影と同じ）
  /** 部品 P の、影用の形と材（影は、前からいちばん粗い番号で描いている） */
  katachi(P) {
    if (P.K9) return P.K9; const g = P.G[1], lo = P.G[3]; let k = g; if (lo.index !== g.index) { k = new THREE.BufferGeometry(); for (const a in g.attributes) k.setAttribute(a, g.attributes[a]); k.setIndex(lo.index); }
    const A = Array.isArray(P.mat) ? P.mat : [P.mat], d = A.find(x => x.userData.depth)?.userData.depth; if (!d && k !== g && P.e?.kb) k.setIndex(P.e.kb); const L = [...new Set(A.map(x => this.zai(x)))]; return P.K9 = { g: k, m: d ?? (L.length === 1 ? L[0] : L[0].side === THREE.DoubleSide ? L[0] : L.find(x => x.side === THREE.DoubleSide) ?? L[0]) };
  }
  /** 溜めた絵の [x0,x1)×[y0,y1)（目の番号）を描き直す */
  kaku(x0, x1, y0, y1, f) {
    const W = this.W, r = this.R.r, c = this.c, s = this.s, ux = (x0 + x1) / 2 * PX, uy = (y0 + y1) / 2 * PX, wx = (x1 - x0) / 2 * PX, wy = (y1 - y0) / 2 * PX, cz = this.cz, A = W.anchor(f), iru = (x, y, z, q) => abs(dot(X9, x, y, z) - ux) < wx + q && abs(dot(Y9, x, y, z) - uy) < wy + q && abs(dot(SUN, x, y, z) - cz) < ZR + q;
    for (const o of s.children) o.visible = false; let n = 0;
    for (const P of W.pools) if (P.ok === 2) P.kn9 = 1;
    // 部品
    const PL = this.PL ??= new Map(); for (const L of PL.values()) L.length = 0; for (const T of W.tiles.tiles) { if (!T.B.length || T.x > f.x + 90 || T.x + 256 < f.x - 90 || T.z > f.z + 90 || T.z + 256 < f.z - 90) continue; for (const b of T.B) { if (b.small) continue; const P = W.pools[b.k]; if (P.ok !== 2 || b.tide && W.hid(b.tide) || H(b.x - f.x, b.z - f.z) - b.R > 60 || !iru(b.x, b.y, b.z, b.R + .6)) continue; let L = PL.get(P); if (!L) PL.set(P, L = []); L.push(b); } }
    for (const [P, L] of PL) { if (!L.length) continue; let k = 0; for (const b of L) k += b.end - b.a; let m = P.KM; if (!m || m.instanceMatrix.count < k) { m?.removeFromParent(); m?.dispose(); const K = this.katachi(P); m = P.KM = new THREE.InstancedMesh(K.g, K.m, max(8, 2 ** ceil(Math.log2(k * 1.3)))); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.matrixAutoUpdate = false; s.add(m); } const d = m.instanceMatrix.array, src = W.tiles.mat; let o = 0; for (const b of L) { const dx = b.T.x - A.x, dz = b.T.z - A.z; for (let i = b.a * 16, e = b.end * 16; i < e; i += 16, o += 16) { for (let j = 0; j < 16; j++) d[o + j] = src[i + j]; d[o + 12] += dx; d[o + 14] += dz; } } const at = m.instanceMatrix; at.clearUpdateRanges(); at.addUpdateRange(0, o); at.needsUpdate = true; m.count = k; m.matrix.makeTranslation(A.x, 0, A.z); m.matrixWorld.copy(m.matrix); m.visible = true; n++; }
    // 小物の束と、一つ物（家・塀）：大きな置き場（kukaku_oki.js）ごとに一つの命令
    const O9 = W.oki9; if (O9) for (const B of O9.L) { const m = O9.tame(B, iru, this.zai(O9.mat).side); if (!m) continue; if (m.parent !== s) s.add(m); m.visible = true; n++; }
    this.kazu.meirei = n; c.position.copy(SUN).multiplyScalar(cz + ZR); c.matrixWorld.makeBasis(X9, Y9, SUN).setPosition(c.position); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false;
    const o = this.L[1], old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; o.scissorTest = true;
    for (let a = x0; a < x1;) { const ma = ((a % N9) + N9) % N9, a1 = min(x1, a + N9 - ma); for (let b = y0; b < y1;) { const mb = ((b % N9) + N9) % N9, b1 = min(y1, b + N9 - mb); o.viewport.set(ma, mb, a1 - a, b1 - b); o.scissor.copy(o.viewport); c.left = a * PX; c.right = a1 * PX; c.bottom = b * PX; c.top = b1 * PX; c.updateProjectionMatrix(); r.setRenderTarget(o); r.clear(false, true, false); if (n) r.render(s, c); b = b1; } a = a1; }
    r.autoClear = ac; r.setRenderTarget(old);
  }
}
