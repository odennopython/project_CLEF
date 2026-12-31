// 近い部品のまとめ描き（画だけ。影は world.js の Pool のまま）：種類も細かさの段も違う部品を、材の式ごとに一命令で描く
//  いま写っている種類の形だけを、小さな置き場へ写す（点は GPU から GPU へ、番号は手元の写しから）。長く使わない形から場所を譲る。元の形は、ほかの仕掛けも使うので触らない
//  何番目の範囲かは gl_DrawID で知る。WEBGL_multi_draw の無い端末では、番号を uniform（_gl_DrawID）で渡して続けて描く（vendor/three.module.js の tane9 の ban）
//  点の式は InstancedMesh と同じ（USE_INSTANCING と instanceMatrix の名をそのまま使う）。種ごとに違う材の値（三方貼りの色・層・大きさ）は、範囲の行から読む
import * as THREE from 'three';
const W = 256, H = 64, ND = 256, NM = (H - 4) * W / 3 | 0, uKn = { value: null };
const NA = { tint: '.yzw', lay: '.x', scl: '.y', bmp: '.z', soil: '.w', metalness: '.x' }, GY = { tint: 0, lay: 1, scl: 1, bmp: 1, soil: 1, metalness: 2 }, TY = { tint: 'vec3' };
const hazusu = (src, d) => { let g = ''; src = src.replace(/uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;{}()]+);/g, (a, ty, li) => { const N = li.split(',').map(x => x.trim()), no = N.filter(x => !(x in NA)); if (no.length === N.length) return a; let q = ''; for (const x of N) if (x in NA) { q += `${ty} ${x}; `; g += `${x}=texelFetch(uKn,ivec2(${d},${GY[x]}),0)${NA[x]}; `; } return (no.length ? a.replace(li, no.join(',')) : '') + q; }); return [src, g]; };
const OMO = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/;
const kae = (s, of, tri) => {
  s.uniforms.uKn = uKn; s.uniforms.uOf = of; let v = s.vertexShader, f = s.fragmentShader, gv = '', gf = ''; if (tri) { [v, gv] = hazusu(v, 'dr9'); [f, gf] = hazusu(f, 'dr9'); s.fragmentShader = 'uniform highp sampler2D uKn; varying float vDr; int dr9;\n' + f.replace(OMO, `void main() { dr9=int(vDr+.5); ${gf}`); }
  s.vertexShader = `#ifndef GL_ANGLE_multi_draw
#define gl_DrawID _gl_DrawID
uniform int _gl_DrawID;
#endif
#define USE_INSTANCING
uniform highp sampler2D uKn; uniform int uOf; ${tri ? 'varying float vDr;' : ''} int dr9; mat4 instanceMatrix;
void kin9(){ dr9=uOf+gl_DrawID; ${tri ? 'vDr=float(dr9);' : ''} int j=(int(texelFetch(uKn,ivec2(dr9,0),0).x+.5)+gl_InstanceID)*3; vec4 a=texelFetch(uKn,ivec2(j%${W},j/${W}+4),0),b=texelFetch(uKn,ivec2((j+1)%${W},(j+1)/${W}+4),0),c=texelFetch(uKn,ivec2((j+2)%${W},(j+2)/${W}+4),0); instanceMatrix=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
` + v.replace(OMO, `void main() { kin9(); ${gv}`);
};
let ids = 0; const utsushi = (m, of, tri) => { const c = Object.create(m); Object.defineProperty(c, 'id', { value: 3e8 + ids++ }); c.uuid = THREE.MathUtils.generateUUID(); c._listeners = {}; c.program9 = undefined; c.extensions = { ...m.extensions, multiDraw: true }; c.onBeforeCompile = (s, r) => { m.onBeforeCompile.call(m, s, r); s.uniforms = { ...s.uniforms }; kae(s, of, tri); }; c.customProgramCacheKey = () => m.customProgramCacheKey() + 'kin9'; return c; };
const toru = (L, n, max) => { let a = 0, i = 0; for (; i < L.length; i++) { if (L[i][0] - a >= n) break; a = L[i][0] + L[i][1]; } if (i === L.length && a + n > max) return null; const e = [a, n]; L.splice(i, 0, e); return e; }, modosu = (L, e) => { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
const NAN = () => { };
/** 形の置き場。K：[名, 型, 数, 一つの大きさ, 正規化] */
class Oki {
  constructor(X, K, nv, ni, mv, mi) { this.X = X; this.K = K; this.v = []; this.i = []; this.E = new Map(); this.T = new Map(); this.mv = mv; this.mi = mi; this._oki(nv, ni); }
  _oki(nv, ni) {
    const gl = this.X.gl, old = this.b, onv = this.nv, oni = this.ni; this.nv = nv; this.ni = ni; this.b = {}; const g = new THREE.BufferGeometry(); for (const [k, ty, d, w, n] of this.K) { const b = this.b[k] = gl.createBuffer(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.bufferData(gl.COPY_WRITE_BUFFER, nv * d * w, gl.STATIC_DRAW); if (old) { gl.bindBuffer(gl.COPY_READ_BUFFER, old[k]); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, onv * d * w); gl.deleteBuffer(old[k]); } const a = new THREE.GLBufferAttribute(b, ty, d, w, nv, n); a.oki9 = 1; a.bytes = nv * d * w; g.setAttribute(k, a); }
    const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING), b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ni * 4, gl.STATIC_DRAW); if (old) { gl.bindBuffer(gl.COPY_READ_BUFFER, old.ix9); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ELEMENT_ARRAY_BUFFER, 0, 0, oni * 4); gl.deleteBuffer(old.ix9); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); gl.bindVertexArray(va); this.b.ix9 = b; const ix = new THREE.GLBufferAttribute(b, 5125, 1, 4, ni); ix.oki9 = 1; ix.bytes = ni * 4; g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); this.g?.dispose(); this.g = g; for (const m of this.M ?? []) m.geometry = g;
  }
  /** 場所を取る。空きが無ければ、長く使っていない形から譲り、それでも無ければ伸ばす */
  _basho(L, n, v, now) { let e = toru(L, n, v ? this.nv : this.ni); if (e) return e; for (const [g, q] of [...this.E].sort((a, b) => a[1].t - b[1].t)) { if (now - q.t < 4000) break; this.suteru(g); if (e = toru(L, n, v ? this.nv : this.ni)) return e; } const o = L.at(-1), a = Math.ceil(((o ? o[0] + o[1] : 0) + n) * 1.12 / 64) * 64; if (a > (v ? this.mv : this.mi)) return null; v ? this._oki(a, this.ni) : this._oki(this.nv, a); return toru(L, n, v ? this.nv : this.ni); }
  /** 形 g の範囲。写せなければ null */
  kata(g, now) {
    let e = this.E.get(g); if (e) { e.t = now; return e; } if (this.X.kyou <= 0) return null; const gl = this.X.gl, r = this.X.r, P = g.attributes.position, J = g.index?.array, n = J?.length, nv = P.count; if (!n || nv > 16000 || n > 60000) return null; /* 家のような大きな形は、一つで場所を取り過ぎる */ const src = []; for (const [k, , d, w] of this.K) { const a = g.attributes[k]; if (!a) { src.push(null); continue; } if (a.array.length === nv * d) src.push(a.array); else { const b = k === 'mi' ? null : r.hako9(a); if (!b || a.itemSize !== d) return null; src.push(b); } }
    let T = this.T.get(P); if (!T) { const v = this._basho(this.v, nv, 1, now); if (!v) return null; this.T.set(P, T = { v, n: 0 }); this.K.forEach(([k, , d, w], j) => { let s = src[j]; const o = v[0] * d * w, B = nv * d * w; if (s && k === 'mi') s = Float32Array.from(s); gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.b[k]); if (!s) gl.bufferSubData(gl.COPY_WRITE_BUFFER, o, new Uint8Array(B)); else if (s.buffer) gl.bufferSubData(gl.COPY_WRITE_BUFFER, o, s); else { gl.bindBuffer(gl.COPY_READ_BUFFER, s); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, o, B); gl.bindBuffer(gl.COPY_READ_BUFFER, null); } }); }
    T.n++; const i = this._basho(this.i, n, 0, now); if (!i) { if (!--T.n) { modosu(this.v, T.v); this.T.delete(P); } gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); return null; } const A = new Uint32Array(n), o = T.v[0]; for (let k = 0; k < n; k++) A[k] = J[k] + o; gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.b.ix9); gl.bufferSubData(gl.COPY_WRITE_BUFFER, i[0] * 4, A); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); this.X.kyou--; this.E.set(g, e = { i, P, t: now, su: () => this.suteru(g) }); g.addEventListener('dispose', e.su); return e;
  }
  suteru(g) { const e = this.E.get(g); if (!e) return; g.removeEventListener('dispose', e.su); this.E.delete(g); modosu(this.i, e.i); const T = this.T.get(e.P); if (T && !--T.n) { modosu(this.v, T.v); this.T.delete(e.P); } }
}
export class Kinkei {
  constructor(world) {
    this.W = world; const r = this.r = world.R.r; this.gl = r.getContext(); this.on = 1; this.kyou = 1e9; const t = this.t = new THREE.DataTexture(new Float32Array(W * H * 4), W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; uKn.value = t; this.d = t.image.data; this.G = new Map(); this.L = [];
    const F = 5126; this.OK = new Oki(this, [['position', F, 3, 4, false], ['nao', 5120, 4, 1, true], ['mi', F, 1, 4, false], ['uvs', 5123, 2, 2, true]], 24000, 60000, 120000, 340000); this.OT = new Oki(this, [['position', F, 3, 4, false], ['nao', 5120, 4, 1, true]], 8000, 20000, 60000, 160000);
  }
  /** 部品が生まれた時（Pool.init）：番号と材の番号の、手元の写しを残す（点は GPU から写せる） */
  umare(P) { for (const g of new Set(P.G)) { if (g?.index?.array?.length) g.index.onUpload(NAN); const m = g?.attributes.mi; if (m?.array.length) m.onUpload(NAN); } }
  _gumi(P) { const m = P.mat; if (Array.isArray(m)) return null; const kit = m === this.W.kitM, k = kit ? 'kit' : m.customProgramCacheKey(); if (!kit && !/^tri/.test(k)) return null; let G = this.G.get(k); if (!G) { const O = kit ? this.OK : this.OT, of = { value: 0 }, c = utsushi(m, of, !kit), M = new THREE.Mesh(O.g, c); M.name = 'kinkei'; M.frustumCulled = false; M.matrixAutoUpdate = false; M.receiveShadow = true; M.userData.sugu = M.userData.crowd = 1; M.tane9 = { b: 4, ban: 1, s: new Int32Array(ND), c: new Int32Array(ND), i: new Int32Array(ND), n: 0 }; (O.M ??= []).push(M); this.W.scene.add(M); this.G.set(k, G = { O, of, m: c, M, L: [], kit }); } if (!G.ok) { const q = this.r.properties.get(G.m).currentProgram; G.ok = !!q && q.sunda9(); } return G; }
  hajime() { this.kyou = this.W.load ? 1e9 : 2; this.now = performance.now(); this.h9 = 0; for (const G of this.G.values()) G.L.length = 0; this.n = 0; this.nd = 0; }
  /** 種 P の段 i を、こちらで描くか */
  kaku(P, i) {
    if (!this.on) return false; const S = P.L[i]; if (!S.length || P.hero || P.fm || this.now - P.t0 < 400 || this.now - (P.nr ?? -1e9) < 350) return false; const G = this._gumi(P); if (!G?.ok || this.nd >= ND) return false; let n = 0; for (const b of S) n += b.end - b.a; if (this.n + n > NM) return false; const e = G.O.kata(P.G[i], this.now); if (!e) return false; this.n += n; this.nd++; let h = Math.imul(this.h9, 31) + P.k * 8 + i | 0; for (const b of S) h = Math.imul(h, 31) + b.a | 0; this.h9 = h; G.L.push(P, S, e, n); return true;
  }
  owari(A) {
    const d = this.d, h = Math.imul(this.h9, 31) + A.x * 7 + A.z | 0, onaji = h === this.ha && this.nd === this.hn; this.ha = h; this.hn = this.nd; const src = this.W.tiles.mat; let o = 0, k = 0;
    for (const G of this.G.values()) { const T = G.M.tane9, L = G.L; G.of.value = k; T.n = 0; for (let q = 0; q < L.length; q += 4) { const e = L[q + 2], a = k * 4; d[a] = o; if (!G.kit) this._zai(L[q].mat, k); T.s[T.n] = e.i[0] * 4; T.c[T.n] = e.i[1]; T.i[T.n++] = L[q + 3]; if (!onaji) { let w = (o * 3 + 4 * W) * 4; for (const b of L[q + 1]) { const dx = b.T.x - A.x, dz = b.T.z - A.z; for (let i = b.a; i < b.end; i++) { const y = i * 16; d[w] = src[y]; d[w + 1] = src[y + 4]; d[w + 2] = src[y + 8]; d[w + 3] = src[y + 12] + dx; d[w + 4] = src[y + 1]; d[w + 5] = src[y + 5]; d[w + 6] = src[y + 9]; d[w + 7] = src[y + 13]; d[w + 8] = src[y + 2]; d[w + 9] = src[y + 6]; d[w + 10] = src[y + 10]; d[w + 11] = src[y + 14] + dz; w += 12; } } } o += L[q + 3]; k++; }
      const M = G.M; M.visible = T.n > 0 || !G.ok; /* 式が組めるまでは、空のまま場面に置いて組ませる */ M.matrix.makeTranslation(A.x, 0, A.z); M.matrixWorldNeedsUpdate = true; }
    if (k) this._okuru(onaji ? 3 : 4 + Math.ceil(o * 3 / W));
  }
  _zai(m, k) { const u = m.tri9, d = this.d; let a = k * 4; const c = u.tint.value; d[a + 1] = c.r; d[a + 2] = c.g; d[a + 3] = c.b; a += W * 4; d[a] = u.lay.value; d[a + 1] = u.scl.value; d[a + 2] = u.bmp.value; d[a + 3] = u.soil.value; a += W * 4; d[a] = m.metalness; }
  _okuru(h) { const r = this.r, gl = this.gl, S = r.state, x = r.properties.get(this.t); if (!x.__webglTexture) { r.initTexture(this.t); return; } S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, x.__webglTexture); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0]]) S.pixelStorei ? S.pixelStorei(k, v) : gl.pixelStorei(k, v); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, h, gl.RGBA, gl.FLOAT, this.d, 0); }
}
