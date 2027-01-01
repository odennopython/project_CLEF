// 人の組：骨のある体と具足を、材の式ごとに一命令で描く（画・近い影・動きの跡）。crowd.js が使う
//  形は、粗い段ごとに一度だけ大きな入れ物へ写す。一人ずつ違う物（置き方の行列・骨・色や染みの値）は絵に置き、点の側と画素の側が自分の行を引く。だから、何人居ても・何段混じっても、入れ物一つにつき一命令
//  材の式は変えない。一人ずつ違う uniform の宣言を外して、同じ名の値を絵から読むだけ（KAE にその名を書く。材に hito9 として付ける）
//  形の番号は点に持たせ、並び（uLi）から「この形を着た何人目か」を引く。gl_DrawID は使わない。WEBGL_multi_draw の無い端末では、同じ範囲を続けて描く
import * as THREE from 'three'; import { dropFree } from './engine.js'; import { utsusu } from './naka.js'; import { okuTa } from './kioku.js';
const NS = 96, SW = 64, BW = 256, BH = 72, LW = 256; /* 同時に描く数、一人の行の長さ、骨の絵（一人 28〜64 本。1 本 3 画素）、並びの長さ */
const STAIN = { uHit: [4, 6], uHd: [4, 6], uInk: 4, uHL: 4, uHn: 1, uHr: 1 };
export const KAE = {
  karada: { diffuse: 3, emissive: 3, roughness: 1, uFlash: 1, uDis: 1, uFade: 1, uSoak: 1, uGai: 3, uSita: 4, uNig: 2, uNiL: 3, uNiR: 3, ...STAIN },
  yoroi: { diffuse: 3, emissive: 3, yO: 1, yH: 1, yT: 4, yA: 3, yB: 3, yC: 3, yD: 3, yG: 3, yP: 4, uFlash: 1, uDis: 1, uFade: 1, uAsi: [3, 7], ...STAIN }
};
const TY = { 1: 'float', 2: 'vec2', 3: 'vec3', 4: 'vec4' }, SZ = { 1: '', 2: '.xy', 3: '.xyz', 4: '' };
// 値の置き場：0〜11 は行列（物・bind・bindの逆）、12 は [骨の始まり, 一コマ前の骨の始まり, -, -]、13 から先が材の値
const haichi = K => { const L = []; let o = 13, s = 0, so = -1; for (const k in K) if (Array.isArray(K[k])) { L.push({ k, d: K[k][0], n: K[k][1], o }); o += K[k][1]; } else if (K[k] > 1) L.push({ k, d: K[k], n: 0, o: o++ }); for (const k in K) if (K[k] === 1) { if (!(s & 3)) so = o++; L.push({ k, d: 1, n: 0, o: so, c: s++ & 3 }); } if (o > SW) throw Error('人の値が一行に収まらない'); return L; };
const uTx = { uPr: { value: null }, uBn: { value: null }, uBp: { value: null }, uLi: { value: null } };
/** uniform の宣言から L の名を外し、同じ名の値へ替える。返すのは [式, 初めに読む文] */
function yomikae(src, L, sl) {
  const by = new Map(L.map(q => [q.k, q])), aru = new Set(); src = src.replace(/uniform\s+(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+([^;{}()]+);/g, (a, ty, li) => { const N = li.split(',').map(x => x.trim()), no = N.filter(x => !by.has(x.replace(/\s*\[.*$/, ''))); if (no.length === N.length) return a; let g = ''; for (const x of N) { const k = x.replace(/\s*\[.*$/, ''), q = by.get(k); if (!q) continue; aru.add(k); if (!q.n) g += `${TY[q.d]} ${k}; `; } return (no.length ? a.replace(li, no.join(',')) : '') + g; });
  let yo = ''; for (const k of aru) { const q = by.get(k); if (q.n) src = src.replace(new RegExp(`\\b${k}\\[([^\\]]+)\\]`, 'g'), (a, i) => `(texelFetch(uPr,ivec2(${q.o}+int(${i}),${sl}),0)${SZ[q.d]})`); else yo += `${k}=texelFetch(uPr,ivec2(${q.o},${sl}),0)${q.d === 1 ? '.' + 'xyzw'[q.c] : SZ[q.d]}; `; } return [src, yo];
}
const TEN = p => `#ifndef USE_SKINNING
#define USE_SKINNING
#endif
uniform highp sampler2D uPr,uBn,uBp,uLi; attribute vec4 skinIndex,skinWeight; attribute float ge9; varying float vSl; int sl9; mat4 U9m(){ return modelMatrix; } mat4 U9v(){ return modelViewMatrix; } mat4 M9m,M9v,bindMatrix,bindMatrixInverse; mat3 M9n; int bo9;
mat4 mt9(int k){ return mat4(texelFetch(uPr,ivec2(k,sl9),0),texelFetch(uPr,ivec2(k+1,sl9),0),texelFetch(uPr,ivec2(k+2,sl9),0),texelFetch(uPr,ivec2(k+3,sl9),0)); }
mat4 hone9(highp sampler2D t,int o,float i){ int j=o+int(i)*3; vec4 a=texelFetch(t,ivec2(j%${BW},j/${BW}),0),b=texelFetch(t,ivec2((j+1)%${BW},(j+1)/${BW}),0),c=texelFetch(t,ivec2((j+2)%${BW},(j+2)/${BW}),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
mat4 getBoneMatrix(float i){ return hone9(uBn,bo9,i); }
mat4 mae9(float i){ return hone9(uBp,int(texelFetch(uPr,ivec2(12,sl9),0).y+.5),i); }
void hito9(){ int b=int(texelFetch(uLi,ivec2(int(ge9+.5),${p * 2}),0).r+.5); sl9=int(texelFetch(uLi,ivec2(b+gl_InstanceID,${p * 2 + 1}),0).r+.5); vSl=float(sl9); mat4 I=mt9(0); bindMatrix=mt9(4); bindMatrixInverse=mt9(8); bo9=int(texelFetch(uPr,ivec2(12,sl9),0).x+.5); M9m=U9m()*I; M9v=U9v()*I; M9n=transpose(inverse(mat3(M9v))); }
#undef modelMatrix
#define modelMatrix M9m
#undef modelViewMatrix
#define modelViewMatrix M9v
#undef normalMatrix
#define normalMatrix M9n
`;
const OMO = /void\s+main\s*\(\s*(void)?\s*\)\s*\{/, tenKae = (s, L, p) => { Object.assign(s.uniforms, uTx); const [v, y] = yomikae(s.vertexShader.replace('#include <skinning_pars_vertex>', ''), L, 'sl9'); s.vertexShader = TEN(p) + v.replace(OMO, `void main() { hito9(); ${y}`); };
const NE = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'], TOUJI = ['side', 'normalScale', 'aoMapIntensity', 'envMapIntensity', 'flatShading', 'vertexColors', 'emissiveIntensity', 'metalness', 'fog', 'opacity', 'alphaTest'];
const utsushi = (m, L) => { const c = Object.create(m); Object.defineProperty(c, 'id', { value: 2e8 + m.id }); c.uuid = THREE.MathUtils.generateUUID(); c._listeners = {}; c.program9 = undefined; c.onBeforeCompile = (s, r) => { m.onBeforeCompile.call(m, s, r); s.uniforms = { ...s.uniforms }; tenKae(s, L, 0); const [f, y] = yomikae(s.fragmentShader, L, 'sl9'); s.fragmentShader = 'uniform highp sampler2D uPr; varying float vSl; int sl9;\n' + f.replace(OMO, `void main() { sl9=int(vSl+.5); ${y}`); }; c.customProgramCacheKey = () => m.customProgramCacheKey() + 'hito9'; return c; };
const toru = (L, n, max) => { let a = 0, i = 0; for (; i < L.length; i++) { if (L[i][0] - a >= n) break; a = L[i][0] + L[i][1]; } if (i === L.length && a + n > max) return null; const e = [a, n]; L.splice(i, 0, e); return e; }, modosu = (L, e) => { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
/** 一人で描いた時に GPU へ送った分を返す */
const P9 = (r, a) => r.hanasu9?.(a);
const retsu = () => ({ b: 4, s: new Int32Array(LW), c: new Int32Array(LW), i: new Int32Array(LW), n: 0 }), GTY = { Float32Array: 5126, Int8Array: 5120, Uint8Array: 5121, Uint16Array: 5123, Int16Array: 5122 };
const sumi = a => { a.ire9 = 1; if (a.ag9) { a.ag9 = 0; dropFree.call(a); } }, KARA = new Uint8Array(0); /* 影だけの番号：入れ物へ写し終え、もう GPU へ送ってある物は、手元の写しを捨てる */
const YO9 = 5e5; /* 一コマに写す形の上限。越えた分は、次のコマまで一人ずつ描く */
let gban = []; for (let i = LW; i--;) gban.push(i);
/** 形の入れ物：属性の並びが同じ形を、一つの大きな置き場へ */
class Ire {
  constructor(H, g) { this.H = H; this.v = []; this.i = []; this.G = new Map(); this.K = []; const same = new Map(); for (const k in g.attributes) { const a = g.attributes[k]; if (same.has(a)) { this.K.push({ k, to: same.get(a) }); continue; } same.set(a, k); this.K.push({ k, d: a.itemSize, n: a.normalized, w: a.array.BYTES_PER_ELEMENT, ty: a.isFloat16BufferAttribute ? 5131 : GTY[a.array.constructor.name] }); } this._oki(64, 96); /* 空でも、属性はそろえておく。向きの無い形のまま式を先に組むと、別の（壊れた）式になる */ }
  _oki(nv, ni) {
    const gl = this.H.gl, old = this.b, onv = this.nv, oni = this.ni; /* 大きさは要る分だけ。余りは一割 */ this.nv = nv; this.ni = ni; this.b = {}; const at = this.at = {}, mk = (n, w, prev, pw) => { const b = gl.createBuffer(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.bufferData(gl.COPY_WRITE_BUFFER, n, gl.STATIC_DRAW); if (prev) { gl.bindBuffer(gl.COPY_READ_BUFFER, prev); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, pw); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.deleteBuffer(prev); } gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); return b; };
    for (const q of [...this.K, { k: 'ge9', d: 1, w: 4, ty: 5126 }]) { if (q.to) { at[q.k] = at[q.to]; continue; } const w = q.d * q.w; if (w & 3) throw Error('4 の倍数でない属性 ' + q.k); this.b[q.k] = mk(nv * w, w, old?.[q.k], onv * w); at[q.k] = new THREE.GLBufferAttribute(this.b[q.k], q.ty, q.d, q.w, nv, !!q.n); at[q.k].bytes = nv * w; at[q.k].oki9 = 1; at[q.k].array = KARA; }
    const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING), b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ni * 4, gl.STATIC_DRAW); if (old) { gl.bindBuffer(gl.COPY_READ_BUFFER, old.ix9); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ELEMENT_ARRAY_BUFFER, 0, 0, oni * 4); gl.bindBuffer(gl.COPY_READ_BUFFER, null); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); if (old) gl.deleteBuffer(old.ix9); this.b.ix9 = b; const ix = this.ix = new THREE.GLBufferAttribute(b, 5125, 1, 4, ni); ix.bytes = ni * 4; ix.oki9 = 1; ix.array = KARA;
    const g0 = this.g, g = this.g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); if (g0) { for (const k of Object.keys(g0.attributes)) delete g0.attributes[k]; g0.index = null; g0.dispose(); } for (const m of this.M ?? []) m.geometry = g; for (const e of this.G.values()) if (e.kae) this._kari(e);
  }
  /** 粗い形は、入れ物へ写したら、自分の点を捨てて入れ物の範囲を指す（二重に持たない。一人ずつ描く時も、同じ所から描ける） */
  _kari(e) { const g = e.g; e.kae = 1; for (const q of this.K) g.setAttribute(q.k, this.at[q.k]); g.setIndex(this.ix); g.setDrawRange(e.m[0], e.m[1]); }
  /** 形 g（影には別の番号 kage を使う事がある）。写しが手元に無ければ null */
  kata(g, kage) {
    let e = this.G.get(g); if (e && (e.ks || !kage)) return e; const P = g.attributes.position, nv = P?.count, J = g.index?.array, gl = this.H.gl; if (!J?.length || kage && !kage.array?.length) return e ?? null;
    if (!e) { for (const q of this.K) { const a = g.attributes[q.k]; if (!a || a.array.length !== nv * a.itemSize || !q.to && (a.itemSize !== q.d || a.array.BYTES_PER_ELEMENT !== q.w)) return null; } if (!gban.length) return null; { const B9 = nv * 36 + J.length * 4; if (this.H.yo9 < B9 && this.H.yo9 < YO9 || okuTa() > 1e6) return null; this.H.yo9 -= B9; } let v = toru(this.v, nv, this.nv); if (!v) { this._oki(this._tariru(this.v, nv, 6000), this.ni); v = toru(this.v, nv, this.nv); } const no = gban.pop(); e = { g, v, no, r: [], n: [0, 0, 0] }; for (const q of this.K) if (!q.to) { utsusu(gl, false, this.b[q.k], v[0] * q.d * q.w, g.attributes[q.k].array); } utsusu(gl, false, this.b.ge9, v[0] * 4, new Float32Array(nv).fill(no)); this.G.set(g, e); e.m = this._ban(J, v[0], e); const su = () => { g.removeEventListener('dispose', su); this.suteru(g); }; g.addEventListener('dispose', su); if (g.arai9) { e.moto = [...Object.values(g.attributes), g.index]; this._kari(e); } }
    if (kage && !e.ks) { e.ks = this._ban(kage.array, e.v[0], e); sumi(kage); } return e;
  }
  /** いま使っている終わりの所＋n＋一割 */
  _tariru(L, n, m) { const e = L.at(-1), a = (e ? e[0] + e[1] : 0) + n; return Math.ceil((a + Math.max(m, a * .1)) / 64) * 64; }
  _ban(J, o, e) { const n = J.length; let i = toru(this.i, n, this.ni); if (!i) { this._oki(this.nv, this._tariru(this.i, n, 20000)); i = toru(this.i, n, this.ni); } const A = new Uint32Array(n); for (let k = 0; k < n; k++) A[k] = J[k] + o; utsusu(this.H.gl, true, this.b.ix9, i[0] * 4, A); e.r.push(i); return i; }
  suteru(g) { const e = this.G.get(g); if (!e) return; this.G.delete(g); modosu(this.v, e.v); for (const i of e.r) modosu(this.i, i); gban.push(e.no); }
}
/** 組：同じ式・同じ絵の材 */
class Gumi { constructor(H, o, L, ire) { this.L = L; this.ire = ire; this.m = utsushi(o.material, L); this.I = H._mesh(ire, this.m, 'hito'); this.te = this.I.tane9 = retsu(); this.O = new Set(); this.q = new Map(); } }
export class Hito {
  constructor(R) {
    this.R = R; this.S = R.scene; this.gl = R.r.getContext(); this.G = new Map(); this.IR = new Map(); this.E = new Map(); this.A = new THREE.Vector3(); this.M4 = new THREE.Matrix4(); this.n = 0; const mk = (w, h, f = THREE.RGBAFormat) => { const t = new THREE.DataTexture(new Float32Array(w * h * (f === THREE.RedFormat ? 1 : 4)), w, h, f, THREE.FloatType); t.needsUpdate = true; return t; };
    this.pr = mk(SW, NS); this.b = [mk(BW, BH), mk(BW, BH)]; this.li = mk(LW, 6, THREE.RedFormat); uTx.uPr.value = this.pr; uTx.uLi.value = this.li; this.dm = new THREE.MeshDepthMaterial(); this.dm.onBeforeCompile = s => tenKae(s, [], 1); this.dm.customProgramCacheKey = () => 'hito9D';
  }
  _mesh(ire, m, n) { const I = new THREE.Mesh(ire.g, m); I.name = n; I.frustumCulled = false; I.matrixAutoUpdate = I.matrixWorldAutoUpdate = false; I.matrixWorld = this.M4; I.receiveShadow = true; I.userData.crowd = I.userData.sugu = 1; I.visible = false; (ire.M ??= []).push(I); this.S.add(I); return I; }
  _key(o) { const m = o.material; return m.hito9 + '|' + m.customProgramCacheKey().length + '|' + NE.map(k => m[k]?.uuid ?? '').join() + '|' + TOUJI.map(k => { const v = m[k]; return v?.isVector2 ? v.x + '/' + v.y : v; }).join() + '|' + this._sig(o.geometry) + (o.receiveShadow ? 1 : 0); }
  _sig(g) { return g.hs9 ??= Object.keys(g.attributes).map(k => { const a = g.attributes[k]; return k + a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : ''); }).join(); }
  /** その物の、一人ずつ違う値の持ち主を集める（材の式を一度だけ空で通す）。決めた名のほかに違う値があれば、組に入れない */
  _atai(o, G) { const m = o.material, s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; try { m.onBeforeCompile(s, this.R.r); } catch { return null; } const U = s.uniforms; G.U0 ??= U; for (const k in U) if (!G.L.some(q => q.k === k) && U[k] !== G.U0[k] && !(typeof U[k].value !== 'object' && U[k].value === G.U0[k]?.value)) { if (!(this.war ??= new Set()).has(k)) { this.war.add(k); console.warn('人の組に入れない：一人ずつ違う値', k); } return null; } return U; }
  /** 顔ぶれ（crowd.js の P：場面の骨のある体の全部）。入った物の集まりを返す */
  scan(P, crowd) {
    const now = new Set(); for (const o of P) { const m = o.material; if (!m.hito9 || Array.isArray(m) || m.transparent || !m.visible || o.renderOrder || o.customDepthMaterial || o.bindMode !== 'attached' || o.layers.mask === 0 && !o.userData.held || !o.geometry.index) continue; let e = this.E.get(o); if (e && (e.m !== m || e.K !== o.skeleton)) { this._dasu(o, crowd); e = null; } if (!e) { if (o.skeleton.bones.length * 3 > BW * 2) continue; const sig = this._sig(o.geometry), k = this._key(o); let G = this.G.get(k); if (!G) { let ire = this.IR.get(sig); if (!ire) { if (!o.geometry.attributes.position.array.length) continue; this.IR.set(sig, ire = new Ire(this, o.geometry)); ire.jun = m.hito9 === 'yoroi' ? 2 : 1; } this.G.set(k, G = new Gumi(this, o, haichi(KAE[m.hito9]), ire)); G.k = k; } const U = this._atai(o, G); if (!U) continue; this.E.set(o, e = { o, m, K: o.skeleton, G, U, s: -1, pb: -1, pn: -9, v: 0 }); G.O.add(o); } now.add(o); }
    for (const o of [...this.E.keys()]) if (!now.has(o)) this._dasu(o, crowd); for (const [k, G] of this.G) if (!G.O.size) { if ((G.nashi = (G.nashi ?? 0) + 1) > 40) { G.I.removeFromParent(); G.ire.M.splice(G.ire.M.indexOf(G.I), 1); G.m.dispatchEvent({ type: 'dispose', target: G.m }); this.G.delete(k); } } else G.nashi = 0;
  }
  _dasu(o, crowd) { const e = this.E.get(o); if (!e) return; e.G.O.delete(o); this.E.delete(o); if (e.motu) { e.motu = 0; crowd.free(o); } }
  /** 毎コマ（crowd.js が体の粗さを選んだ後）：見える者の値と骨を書き、形ごとの並びを作る。miru(物) → 1 画・2 影 */
  tick(cam, miru, crowd) {
    this.yo9 = YO9; const r = this.R.r, p = cam.position, A = this.A, P = r.properties; if (Math.hypot(p.x - A.x, p.z - A.z) > 192) { A.set(Math.round(p.x / 64) * 64, 0, Math.round(p.z / 64) * 64); this.M4.makeTranslation(A.x, 0, A.z); this.pn = -9; } this.n++; if (!this.E.size) { for (const G of this.G.values()) G.I.visible = false; return; }
    const sun = m => { const q = P.get(m).currentProgram; return !!q && q.sunda9(); }; this.dmOK ||= sun(this.dm); for (const ire of this.IR.values()) for (const e of ire.G.values()) if (e.moto) { for (const a of e.moto) P9(r, a); e.moto = null; } const D = this.pr.image.data, B = this.b[this.n & 1], b = B.image.data, li = this.li.image.data; uTx.uBn.value = B; uTx.uBp.value = this.b[1 - (this.n & 1)]; let ns = 0, nb = 0; const Kb = this.Kb ??= new Map(); Kb.clear(); for (const ire of this.IR.values()) for (const e of ire.G.values()) e.n[0] = e.n[1] = e.n[2] = 0; const L = this.Lb ??= []; L.length = 0;
    for (const e of this.E.values()) {
      const o = e.o, G = e.G, m = e.m; e.s = -1; if (o.material !== m || m.transparent || m.visible === false) { if (e.motu) { e.motu = 0; crowd.free(o); } continue; } const v = miru(o); if (!v) continue; const u = o.userData, kg = v & 2 && !(u.lv > 0) && u.lods?.length > 1 ? u.lods[Math.min(u.lods.length - 1, 2)] : null, q = (o.geometry.arai9 || o.geometry.drawRange.count === Infinity) && ns < NS ? G.ire.kata(o.geometry, kg && kg !== o.geometry ? kg.kage ?? kg.index : null) : null;
      if (!q || q.t9 === this.n && q.G !== G) { if (e.motu) { e.motu = 0; crowd.free(o); } continue; } /* 切り抜いた形・写しの無い形は、一つずつの方で描く */ q.t9 = this.n; q.G = G;
      const K = e.K, nk = K.bones.length; let bo = Kb.get(K); if (bo === undefined) { if (nb + nk * 3 > BW * BH) { if (e.motu) { e.motu = 0; crowd.free(o); } continue; } bo = nb; nb += nk * 3; Kb.set(K, bo); if (K.t9 !== this.n) { K.t9 = this.n; K.update(); } const M = K.boneMatrices; for (let i = 0; i < nk; i++) { const a = i * 16, d = (bo + i * 3) * 4; b[d] = M[a]; b[d + 1] = M[a + 4]; b[d + 2] = M[a + 8]; b[d + 3] = M[a + 12]; b[d + 4] = M[a + 1]; b[d + 5] = M[a + 5]; b[d + 6] = M[a + 9]; b[d + 7] = M[a + 13]; b[d + 8] = M[a + 2]; b[d + 9] = M[a + 6]; b[d + 10] = M[a + 10]; b[d + 11] = M[a + 14]; } }
      const s = e.s = ns++, d = s * SW * 4, W = o.matrixWorld.elements; D.set(W, d); D[d + 12] -= A.x; D[d + 14] -= A.z; D.set(o.bindMatrix.elements, d + 16); D.set(o.bindMatrixInverse.elements, d + 32); D[d + 48] = bo; D[d + 49] = e.pn === this.n - 1 ? e.pb : -1; e.pb = bo; e.pn = this.n; this._kaku(D, d, e); e.q = q; e.v = v; if (v & 1) q.n[0]++; if (v & 2) q.n[1]++; L.push(e); }
    // 形ごとに、着ている者の番号を続けて並べる
    for (const k of [0, 1]) { let a = 0; for (const ire of this.IR.values()) for (const q of ire.G.values()) { q.a = a; li[k * 2 * LW + q.no] = a; a += q.n[k]; q.w = 0; } for (const e of L) if (e.v >> k & 1) li[(k * 2 + 1) * LW + e.q.a + e.q.w++] = e.s; }
    for (const G of this.G.values()) { const T = G.te; T.n = 0; G.kg = 0; } for (const ire of this.IR.values()) { ire.tk ??= retsu(); ire.tk.n = 0; for (const q of ire.G.values()) if (q.n[1]) { const T = ire.tk, i = q.ks ?? q.m; T.s[T.n] = i[0] * 4; T.c[T.n] = i[1]; T.i[T.n++] = q.n[1]; } }
    for (const e of L) if (e.v & 1 && !e.q.sumi) { e.q.sumi = 1; const T = e.G.te, q = e.q; T.s[T.n] = q.m[0] * 4; T.c[T.n] = q.m[1]; T.i[T.n++] = q.n[0]; } for (const e of L) e.q.sumi = 0;
    for (const G of this.G.values()) { const I = G.I; I.visible = G.te.n > 0; I.castShadow = false; if (!G.ok && sun(G.m) && G.kaita && this.dmOK && this.utOK()) G.ok = 1; G.kaita = G.te.n > 0; }
    /* 影は入れ物ごとに一枚 */ for (const ire of this.IR.values()) { if (!ire.g) continue; if (!ire.Ik) { const I = ire.Ik = this._mesh(ire, ire.M[0].material, 'hito_kage'); I.kage9 = true; I.customDepthMaterial = this.dm; I.castShadow = true; I.tane9 = retsu(); I.onBeforeShadow = () => { I.tane9 = ire.tk; }; } ire.Ik.material = ire.M.find(q => q !== ire.Ik)?.material ?? ire.Ik.material; ire.Ik.visible = ire.tk.n > 0 || !this.dmOK; }
    for (const e of L) if (e.G.ok && !e.motu) { e.motu = 1; crowd.kakusu([e.o]); } this._okuru(this.pr, SW, ns); this._okuru(B, BW, Math.ceil(nb / BW)); this._okuru(this.li, LW, 4);
  }
  _kaku(D, d, e) { const U = e.U, m = e.m; for (const q of e.G.L) { const o = d + q.o * 4, k = q.k; let v; if (k === 'diffuse') v = m.color; else if (k === 'emissive') { const x = m.emissiveIntensity; D[o] = m.emissive.r * x; D[o + 1] = m.emissive.g * x; D[o + 2] = m.emissive.b * x; continue; } else if (k === 'roughness') v = m.roughness; else v = U[k]?.value; if (v === undefined || v === null) continue; if (q.n) { for (let i = 0; i < q.n; i++) { const w = v[i], a = o + i * 4; D[a] = w.x; D[a + 1] = w.y; D[a + 2] = w.z; if (q.d > 3) D[a + 3] = w.w; } } else if (q.d === 1) D[o + q.c] = v; else if (v.isColor) { D[o] = v.r; D[o + 1] = v.g; D[o + 2] = v.b; } else { D[o] = v.x; D[o + 1] = v.y; D[o + 2] = v.z ?? 0; D[o + 3] = v.w ?? 0; } } }
  _okuru(t, w, h) { const r = this.R.r, gl = this.gl, S = r.state, x = r.properties.get(t); if (!x.__webglTexture) { r.initTexture(t); return; } if (!h) return; S.activeTexture(gl.TEXTURE0); S.bindTexture(gl.TEXTURE_2D, x.__webglTexture); for (const [k, v] of [[gl.UNPACK_FLIP_Y_WEBGL, false], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4], [gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0]]) S.pixelStorei ? S.pixelStorei(k, v) : gl.pixelStorei(k, v); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, t.format === THREE.RedFormat ? gl.RED : gl.RGBA, gl.FLOAT, t.image.data.subarray(0, w * h * (t.format === THREE.RedFormat ? 1 : 4))); }
  // ---- 動きの跡（chou.js の Ugoki が使う）。ug：骨のある体の跡の mesh を場面 S へ入れ、並びを作る
  utOK() { return !!this.ug9 && (() => { const q = this.R.r.properties.get(this.ug9).currentProgram; return !!q && q.sunda9(); })(); }
  /** この物の跡を、こちらで描けるか（いまのコマと一つ前のコマの骨が、両方とも絵に在る） */
  ato(o) { const e = this.E.get(o); return e?.motu && e.s >= 0 && this.pr.image.data[(e.s * SW + 12) * 4 + 1] >= 0 ? e : null; }
  /** 跡を描く者の並び L（ato が返した物）を、場面 S へ */
  atoKaku(S, L, U) {
    const mt = this.ug9 ??= (() => { const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false, uniforms: { ...U.U }, vertexShader: U.v, fragmentShader: U.f }); m.onBeforeCompile = s => tenKae(s, [], 2); m.customProgramCacheKey = () => 'hito9U'; return m; })();
    if (!L.length && this.utOK()) return; const li = this.li.image.data; for (const e of L) e.q.n[2]++; let a = 0; for (const ire of this.IR.values()) { if (!ire.g) continue; const T = ire.tu ??= retsu(); T.n = 0; for (const q of ire.G.values()) { if (!q.n[2]) continue; q.a = a; li[4 * LW + q.no] = a; T.s[T.n] = q.m[0] * 4; T.c[T.n] = q.m[1]; T.i[T.n++] = q.n[2]; a += q.n[2]; q.w = 0; } if (!ire.Iu) { ire.Iu = new THREE.Mesh(ire.g, mt); ire.Iu.frustumCulled = false; ire.Iu.matrixAutoUpdate = false; ire.Iu.matrixWorldAutoUpdate = false; ire.Iu.matrixWorld = this.M4; ire.Iu.tane9 = T; ire.Iu.renderOrder = ire.jun - 3; /* 跡は奥行きを見ずに重ねる。前と同じく、体 → 具足 → 得物 の順（three は式ごとに並べ、得物は骨の無い方の式で後から描かれていた） */ } ire.Iu.geometry = ire.g; if (T.n || !this.utOK()) S.children.push(ire.Iu); }
    for (const e of L) li[5 * LW + e.q.a + e.q.w++] = e.s; if (L.length) { const r = this.R.r, gl = this.gl, x = r.properties.get(this.li); r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, x.__webglTexture); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 4, LW, 2, gl.RED, gl.FLOAT, li.subarray(4 * LW, 6 * LW)); }
  }
}
