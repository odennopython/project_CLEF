// 地上の部品のまとめ描き：遠い二段（world.js の Pool の 3 と 4）を、種類が違っても一つの命令で描く。見える形と材の式は変えない（都の tenkuu/matome.js と同じ考え）
//  形は、部品が生まれた時（world.js の Pool.init。一度描くと手元の写しは消える）に数の絵へ入れる。絵は 4MB の輪で、溢れたら古い物の上へ書く（上書きされた種類は、前の描き方へ戻る）。頂点の側が gl_VertexID で引く。一つの置き物を、三角 192・48・12 枚の塊に割って並べる
//  三角の多い組（柳や崖）は、頂点の使い回しが効く前の描き方のまま（KIRI）。近い段・影・現れかけも前のまま
import { THREE, kitMat } from './engine.js'; import { tsukaeru } from './tenkuu/matome.js';
const W = 2048, H = 128, N = W * H, KO = [576, 144, 36], KIRI = 9000;
const HIKU = `uniform highp isampler2D uHi; attribute float hm; vec3 pos9; vec4 nao; vec2 uvs; float mi;
#define position pos9
ivec4 hi9(int i){ return texelFetch(uHi,ivec2(i%${W},i/${W}),0); }
void hiku9(){ int c=int(hm+.5)+gl_VertexID; ivec4 q=hi9(c>>2); int e=c&3; ivec4 v=hi9(e==0?q.x:e==1?q.y:e==2?q.z:q.w); vec2 a=unpackHalf2x16(uint(v.x)); pos9=vec3(a,unpackHalf2x16(uint(v.y)).x); mi=float((v.y>>16)&255); nao=max(vec4(ivec4(v.z<<24,v.z<<16,v.z<<8,v.z)>>24)/127.,vec4(-1.)); uvs=vec2(float(v.w&65535),float((v.w>>16)&65535))/65535.; }
`;
const hf = THREE.DataUtils.toHalfFloat;
export class BuhinMatome {
  constructor(world) {
    this.W = world; this.on = 1; this.L = []; /* 使えない端末でも hajime は毎コマ呼ばれる。無いと、映す物を選ぶ仕事が丸ごと止まり、草も小物も消える */ const r = this.r = world.R.r; if (!tsukaeru(r)) { this.on = 0; return; }
    const t = this.t = new THREE.DataTexture(null, W, H, THREE.RGBAIntegerFormat, THREE.IntType); t.internalFormat = 'RGBA32I'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; this.E = new Map(); this.head = 0; this.koma = 0; this.ha = 0; this.seen = 0;
    const m = this.m = kitMat({ tsuchi: 0 }) /* 土を含む部品は入れない（umare・kaku の kitM） */, f0 = m.onBeforeCompile, u = { value: t }; m.onBeforeCompile = (s, q) => { f0.call(m, s, q); s.uniforms.uHi = u; s.vertexShader = HIKU + s.vertexShader.replace('attribute vec4 nao; attribute vec2 uvs;', '').replace('attribute float mi;', '').replace('void main() {', 'void main() { hiku9();'); }; m.customProgramCacheKey = () => 'kit000nhiku';
    this.M = KO.map(n => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); return this._mesh(g, 64); }); this.w = [0, 0, 0];
  }
  _mesh(g, cap) { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hm', a); const m = new THREE.InstancedMesh(g, this.m, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.name = 'buhin_matome'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.count = 0; this.W.scene.add(m); return m; }
  /** 部品が生まれた時：遠い二段を入れる */
  umare(P) { if (this.on && P.mat === this.W.kitM) for (const i of P.G?.[3] === P.G?.[4] ? [3] : [3, 4]) this._ireru(P, i); }
  /** 種類 P の段 i の形を数の絵へ：s 始まり、n 長さ、c 番号の始まり、u 塊の数（12 枚ずつ） */
  _ireru(P, i) {
    const k = P.k * 8 + i, g = P.G[i], A = g.attributes, I = g.index?.array, p = A.position.array, nn = A.nao?.array, mi = A.mi?.array, uv = A.uvs?.array; if (!I?.length || !p?.length || !nn?.length || !mi?.length || A.uvs && !uv?.length) return;
    const ni = I.length, u = Math.ceil(ni / 36), mp = new Map(), id = []; for (const x of I) if (!mp.has(x)) { mp.set(x, id.length); id.push(x); } const nv = id.length, tot = nv + u * 9; if (tot > 5200) return; /* 難破船や大岩は、一つで場所を取り過ぎる */
    let s = this.head; if (s + tot > N) s = 0; for (const [q, o] of this.E) if (o.s < s + tot && o.s + o.n > s) { this.E.delete(q); this.ha = -1; }
    const D = new Int32Array(tot * 4), b = x => x & 255; for (let j = 0; j < nv; j++) { const v = id[j], a = j * 4; D[a] = hf(p[v * 3]) | hf(p[v * 3 + 1]) << 16; D[a + 1] = hf(p[v * 3 + 2]) | mi[v] << 16; D[a + 2] = b(nn[v * 4]) | b(nn[v * 4 + 1]) << 8 | b(nn[v * 4 + 2]) << 16 | nn[v * 4 + 3] << 24; D[a + 3] = uv ? uv[v * 2] | uv[v * 2 + 1] << 16 : 0; }
    for (let j = 0; j < u * 36; j++) D[nv * 4 + j] = s + mp.get(I[Math.min(j, ni - 1)]); this._okuru(s, D); this.head = s + tot; this.E.set(k, { s, n: tot, c: (s + nv) * 4, u });
  }
  _okuru(s, D) {
    const r = this.r, gl = r.getContext(); let x = r.properties.get(this.t).__webglTexture; if (!x) { this.t.source.dataReady = false; /* 先に立てる：中身の無い絵を送ろうとして、GL の誤り（INVALID_VALUE）が起動のたびに一つ出ていた */ r.initTexture(this.t); x = r.properties.get(this.t).__webglTexture; } const S = r.state; S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0]]) S.pixelStorei ? S.pixelStorei(k, v) : gl.pixelStorei(k, v);
    for (let o = 0, n = D.length / 4; o < n;) { const c = (s + o) % W, y = (s + o) / W | 0, w = c ? Math.min(W - c, n - o) : Math.min(W, n - o), h = c || n - o < W ? 1 : (n - o) / W | 0; gl.texSubImage2D(gl.TEXTURE_2D, 0, c, y, w, h, gl.RGBA_INTEGER, gl.INT, D.subarray(o * 4, (o + w * h) * 4)); o += w * h; }
  }
  /** 毎コマ：hajime → 種類の段ごとに kaku（真なら、こちらで描く） → owari */
  hajime() { this.koma++; this.L.length = 0; this.h9 = 0; this.ok = this.on && this._yoi(); }
  kaku(P, i) {
    if (!this.ok) return false; const S = P.L[i]; if (!S.length || P.mat !== this.W.kitM || P.fm || performance.now() - P.t0 < 400) return false; const e = this.E.get(P.k * 8 + i) ?? (i === 4 && P.G[3] === P.G[4] ? this.E.get(P.k * 8 + 3) : null); if (!e) return false; let n = 0; for (const b of S) n += b.end - b.a; if (n * e.u * 12 > KIRI) return false; let h = Math.imul(this.h9, 31) + e.c | 0; for (const b of S) h = Math.imul(h, 31) + b.a | 0; this.h9 = h; this.L.push(S, e); return true;
  }
  owari(A) {
    if (!this.on) return 0; const h = Math.imul(this.h9, 31) + A.x * 7 + A.z | 0, L = this.L; let n = 0;
    if (h !== this.ha || L.length !== this.seen) { this.ha = h; this.seen = L.length; const c = [0, 0, 0], src = this.W.tiles.mat; for (let q = 0; q < L.length; q += 2) { let k = 0; for (const b of L[q]) k += b.end - b.a; const u = L[q + 1].u; c[0] += k * (u >> 4); c[1] += k * (u >> 2 & 3); c[2] += k * (u & 3); }
      this.M.forEach((m, k) => { if (m.instanceMatrix.count < c[k]) { const g = m.geometry; m.removeFromParent(); m.dispose(); g.dispose(); this.M[k] = this._mesh(g, Math.ceil(c[k] * 1.4)); } }); const B = this.M.map(m => m.instanceMatrix.array), F = this.M.map(m => m.geometry.attributes.hm.array), w = [0, 0, 0];
      for (let q = 0; q < L.length; q += 2) { const e = L[q + 1]; for (const b of L[q]) { const dx = b.T.x - A.x, dz = b.T.z - A.z; for (let i = b.a; i < b.end; i++) { let s = e.c, u = e.u; for (let k = 0; k < 3; k++) { const z = k ? k > 1 ? 1 : 4 : 16; while (u >= z) { const o = w[k]++, d = B[k], a = o * 16, y = i * 16; for (let j = 0; j < 16; j++) d[a + j] = src[y + j]; d[a + 12] += dx; d[a + 14] += dz; F[k][o] = s; s += z * 36; u -= z; } } } } }
      this.M.forEach((m, k) => { m.count = w[k]; m.matrix.makeTranslation(A.x, 0, A.z); m.matrixWorldNeedsUpdate = true; for (const [a, z] of [[m.instanceMatrix, 16], [m.geometry.attributes.hm, 1]]) { a.clearUpdateRanges(); a.addUpdateRange(0, w[k] * z); a.needsUpdate = true; } }); }
    for (const m of this.M) { m.visible = L.length > 0 && m.count > 0; if (m.visible) n++; } return n;
  }
  /** 式がそろったか。先に裏で組み、そろうまでは前の描き方（three の matazu は、式がそろうまで物を描かない）。組めない端末は、ずっと前の描き方 */
  _yoi() {
    if (this.sumi) return true; const r = this.r, gl = r.getContext(), q = r.properties.get(this.m).currentProgram; if (!q) { if (!this.kum9 && this.W.R.rt && this.W.R.cam) { this.kum9 = 1; const o = r.getRenderTarget(); r.setRenderTarget(this.W.R.rt); r.compile(this.M[0], this.W.R.cam, this.W.R.scene); r.setRenderTarget(o); } return false; }
    if (this.koma % 4 || !q.program || q.isReady && !q.isReady()) return false; this.sumi = 1; if (gl.getProgramParameter(q.program, gl.LINK_STATUS)) return true; console.warn('部品のまとめ描きの式が組めない。前の描き方へ戻す'); this.kiru(0); this.t = null; return false;
  }
  /** 入／切（休みの画の測りと、戻り道） */
  kiru(v) { this.on = v && this.t ? 1 : 0; if (!this.on) for (const m of this.M ?? []) m.visible = false; this.ha = -1; }
  // 休みの画の測り（omosa_wake.js）が使う口。都の部品（tenkuu/machi.js）と同じ名
  get mt() { return this.t && this.sumi; } get mtK() { return !this.on; } matomeKiru(v) { this.kiru(v ? 0 : 1); }
}
