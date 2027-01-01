// 部品のまとめ描き：種類の違う部品を、一度の命令で描く（描く命令を減らす。見える形は変えない）
//  形（中ほど・遠くの段）と置き場を、数の絵一枚に入れておく。頂点の側が gl_VertexID と「どの形の何番目から・どの置き場」で引く。
//  命令は、三角 192・48・12 枚の三つの束だけ。同じ頂点の使い回しが効かないので、三角の多い組は今までどおり種類ごとに描く（KIRI）
import { THREE } from '../engine.js'; import { ishi } from './ishi.js';
const W = 2048, KO = [576, 144, 36], H = Math.hypot;
/** 一度に描く三角がこれを越える組は、まとめない */ export const KIRI = 24000;
const HIKU = `#define USE_INSTANCING
uniform highp isampler2D uHi; attribute vec4 hm; mat4 instanceMatrix; vec3 pos9,nor9; float mw,sk; vec2 tuv; vec4 isk;
#define position pos9
#define normal nor9
ivec4 hi9(int i){ return texelFetch(uHi,ivec2(i%${W},i/${W}),0); }
void hiku9(){ int c=int(hm.x+.5)+gl_VertexID; ivec4 q=hi9(c>>2); int e=c&3; ivec4 v=hi9(e==0?q.x:e==1?q.y:e==2?q.z:q.w);
 pos9=vec3(float((v.x<<16)>>16),float(v.x>>16),float((v.y<<16)>>16)); mw=float(v.y>>16); vec4 n=max(vec4(ivec4(v.z<<24,v.z<<16,v.z<<8,v.z)>>24)/127.,vec4(-1.)); nor9=n.xyz; sk=n.w; tuv=vec2(float((v.w<<16)>>16),float(v.w>>16));
 int o=int(hm.y+.5); vec4 a=intBitsToFloat(hi9(o)), b=intBitsToFloat(hi9(o+1)), d=intBitsToFloat(hi9(o+2)); float s=hm.z;
 instanceMatrix=mat4(a.w*s,0.,b.x*s,0., 0.,b.y*s,0.,0., -b.x*b.z*s,0.,a.w*b.z*s,0., a.xyz,1.); isk=vec4(b.w,d.x,d.y,hm.w); }
`;
/** 前の描き方へ戻す覚え：一度でも組めなかった端末は、次からは初めから前の描き方（システムが新しくなって名乗りが変われば、もう一度試す） */
const KAGI = 'choso.mt0', na = () => navigator.userAgent.slice(0, 160), Q9 = /[?&]matome=(\w+)/.exec(location.search)?.[1] /* 0＝使わない、9＝わざと壊した式（戻り道の確かめ） */;
const oboe = () => { try { localStorage.setItem(KAGI, na()); } catch { } };
/** この端末で使えるか。絵の大きさ・頂点の側の絵の口を見て、小さな絵で本当に引けるかを一度だけ試す（数の絵と gl_VertexID で四角を一つ描き、色を読む） */
export function tsukaeru(r) {
  if (Q9 === '0') return 0; if (Q9 === '9') return 1; try { if (localStorage.getItem(KAGI) === na()) return 0; } catch { }
  const gl = r.getContext(); if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < W || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 4 || gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) < 24) return 0;
  if (globalThis.KARA) return 1; /* 撮る道具が、描く命令を空にしている間は試せない */
  const D = new Int32Array(16), F = new Float32Array(D.buffer); D[0] = 65535 | -1 << 16; D[1] = 3 | -1 << 16; D[2] = 65535 | 3 << 16; F[3] = .5; /* 三つの角 (-1,-1)(3,-1)(-1,3) を 16 桁ずつ、色を小数の桁のまま */
  const t = new THREE.DataTexture(D, 4, 1, THREE.RGBAIntegerFormat, THREE.IntType); t.internalFormat = 'RGBA32I'; t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setAttribute('hm', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, 1, 1]), 4)); g.instanceCount = 1;
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { u: { value: t } }, vertexShader: 'precision highp float; precision highp int; uniform highp isampler2D u; in vec4 hm; flat out float c; void main(){ ivec4 q=texelFetch(u,ivec2(int(hm.x+.5),0),0); int v=gl_VertexID==0?q.x:gl_VertexID==1?q.y:q.z; c=intBitsToFloat(q.w); gl_Position=vec4(float((v<<16)>>16),float(v>>16),0.,1.); }', fragmentShader: 'precision highp float; flat in float c; out vec4 o; void main(){ o=vec4(c,1.,1.-c,1.); }' });
  const e = new THREE.Mesh(g, m), s = new THREE.Scene(), k = new THREE.Camera(), rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false }), px = new Uint8Array(16), mae = r.getRenderTarget(), ac = r.autoClear; e.frustumCulled = false; s.add(e); let ok = 0;
  try { r.autoClear = true; r.setRenderTarget(rt); r.render(s, k); r.readRenderTargetPixels(rt, 0, 0, 2, 2, px); ok = Math.abs(px[0] - 128) < 4 && px[1] > 250 && Math.abs(px[2] - 128) < 4 && Math.abs(px[12] - 128) < 4 && px[13] > 250 ? 1 : 0; } catch (x) { console.warn('まとめ描きの試し', x.message); }
  r.autoClear = ac; r.setRenderTarget(mae); rt.dispose(); t.dispose(); g.dispose(); m.dispose(); if (!ok) oboe(); return ok;
}
const kaeru = (s, u) => { s.uniforms.uHi = u; const a = 'attribute float mw; attribute vec2 tuv; attribute float sk; attribute vec4 isk;'; s.vertexShader = HIKU + (Q9 === '9' ? '\nkowareta shiki;\n' : '') + s.vertexShader.replace(a, '').replace('void main() {', 'void main() { hiku9();'); };
export class Matome {
  /** K：部品の種類（machi.js）。Q：種類 → 段 → ほどいた形 {P,N,U,I} */
  constructor(root, K, Q) {
    let nv = 0, ni = 0, no = 0; for (const e of K) { e.pl = null; const q = Q.get(e.k); if (!q || e.n < 1) continue; for (const L of [1, 2]) if (q[L]) { nv += q[L].P.length / 4; ni += Math.ceil(q[L].I.length / 36) * 36; } no += e.n * 3; }
    const h = Math.ceil((nv + ni / 4 + no) / W), D = new Int32Array(W * h * 4), F = new Float32Array(D.buffer); let v = 0, c = nv * 4, o = nv + ni / 4;
    for (const e of K) { const q = Q.get(e.k); if (!q || e.n < 1) continue; e.pl = [null, null, null]; for (const L of [1, 2]) { const g = q[L]; if (!g) continue; const m = g.P.length / 4, v0 = v; for (let i = 0; i < m; i++) { const p = v++ * 4, a = i * 4, N = g.N; D[p] = g.P[a] & 65535 | g.P[a + 1] << 16; D[p + 1] = g.P[a + 2] & 65535 | g.P[a + 3] << 16; D[p + 2] = N[a] & 255 | (N[a + 1] & 255) << 8 | (N[a + 2] & 255) << 16 | N[a + 3] << 24; D[p + 3] = g.U[i * 2] & 65535 | g.U[i * 2 + 1] << 16; }
        const c0 = c, n = g.I.length, u = Math.ceil(n / 36); for (let i = 0; i < u * 36; i++) D[c++] = v0 + g.I[Math.min(i, n - 1)]; /* 端数は、つぶれた三角で埋める */ e.pl[L] = { c: c0, u, t: n / 3, s: 1 / e.l[L].s }; }
      e.o9 = o; for (let i = 0; i < e.n; i++) { const A = e.A, a = i * 16, p = (o + i * 3) * 4, S = i * 4; F[p] = A[a + 12]; F[p + 1] = A[a + 13]; F[p + 2] = A[a + 14]; F[p + 3] = A[a]; F[p + 4] = A[a + 2]; F[p + 5] = A[a + 5]; F[p + 6] = H(A[a + 8], A[a + 10]) / (H(A[a], A[a + 2]) || 1); F[p + 7] = e.S[S]; F[p + 8] = e.S[S + 1]; F[p + 9] = e.S[S + 2]; } o += e.n * 3; }
    const t = this.t = new THREE.DataTexture(D, W, h, THREE.RGBAIntegerFormat, THREE.IntType); t.internalFormat = 'RGBA32I'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: W, height: h, data: null }; t.source.dataReady = false; D.buffer.transfer?.(0); /* 6.6MB */ }; this.byte = D.byteLength;
    const u = { value: t }, m = this.m = ishi({ inst: 2 }); { const f0 = m._obc; m.onBeforeCompile = (s, r) => { f0(s, r); kaeru(s, u); }; }
    const kt = this.kt = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }), dm = this.dm = new THREE.MeshDepthMaterial(); dm.onBeforeCompile = s => kaeru(s, u); dm.customProgramCacheKey = () => 'tkmatome'; kt.onBeforeCompile = s => kaeru(s, u); kt.customProgramCacheKey = () => 'tkmatomek';
    const tsukuru = (n, kage) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const e = new THREE.Mesh(g, kage ? kt : m); e.frustumCulled = false; e.receiveShadow = !kage; e.castShadow = !!kage; e.name = 'matome'; e.n9 = 0; g.instanceCount = 0; if (kage) { e.customDepthMaterial = dm; e.onBeforeRender = () => { g.instanceCount = 0; }; e.onBeforeShadow = () => { g.instanceCount = e.n9; }; } e.visible = false; root.add(e); return e; };
    this.E = KO.map(n => tsukuru(n, 0)); this.S = KO.map(n => tsukuru(n, 1)); this.ha = [0, 0]; this.no = 0; this.koma = 0;
  }
  /** 選んだ部品を、三つの束へ並べる。顔ぶれが同じなら何もしない。描く命令の数を返す */
  kaku(K) {
    let n = 0; for (const kage of [0, 1]) { const Ls = kage ? [3] : [1, 2], M = kage ? this.S : this.E; let h = this.no, c = [0, 0, 0]; for (const e of K) { if (!e.pk) continue; for (const L of Ls) { const N = e.pn[L]; if (!N) continue; const I = e.pk[L], p = e.pl[L === 3 ? 1 : L], u = p.u; c[0] += N * (u >> 4); c[1] += N * (u >> 2 & 3); c[2] += N * (u & 3); h = Math.imul(h, 31) + p.c + L | 0; for (let j = 0; j < N; j++) h = Math.imul(h, 31) + I[j] | 0; } }
      if (h !== this.ha[kage]) { this.ha[kage] = h; const B = M.map((e, k) => { let a = e.at; if (!a || a.count < c[k]) { const g = e.geometry; if (a) g.dispose(); a = e.at = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(64, Math.ceil(c[k] * 1.5)) * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hm', a); } return a.array; }), w = [0, 0, 0];
        for (const e of K) { if (!e.pk) continue; for (const L of Ls) { const N = e.pn[L]; if (!N) continue; const I = e.pk[L], p = e.pl[L === 3 ? 1 : L]; for (let j = 0; j < N; j++) { const i = I[j], o = e.o9 + i * 3, f = e.S[i * 4 + 3]; let c9 = p.c, u = p.u; for (let k = 0; k < 3; k++) { const q = k ? k > 1 ? 1 : 4 : 16, A = B[k]; while (u >= q) { let a = w[k]++ * 4; A[a] = c9; A[a + 1] = o; A[a + 2] = p.s; A[a + 3] = f; c9 += q * 36; u -= q; } } } } }
        M.forEach((e, k) => { e.n9 = w[k]; e.at.clearUpdateRanges(); e.at.addUpdateRange(0, w[k] * 4); e.at.needsUpdate = true; }); }
      for (const e of M) { e.visible = e.n9 > 0; if (!kage) e.geometry.instanceCount = e.n9; if (e.visible) n++; } } return n;
  }
  /** 式が組めたか：初めて使った後に、式ごとに一度だけ聞く（並列の組み立てが終わってから）。1＝まだ・良い、0＝組めていない */
  kenme(r) {
    if (this.sumi) return 1; const P = r.properties, gl = r.getContext(), L = this.mada ??= [this.m, this.dm, this.kt]; if (++this.koma < 4) return 1;
    for (let i = L.length - 1; i >= 0; i--) { const q = P.get(L[i]).currentProgram; if (!q?.program || q.isReady && !q.isReady()) continue; if (!gl.getProgramParameter(q.program, gl.LINK_STATUS)) { console.warn('まとめ描きの式が組めない。前の描き方へ戻す'); oboe(); return 0; } L.splice(i, 1); }
    if (!L.length || this.koma > 1800) this.sumi = 1; return 1;
  }
  sute() { this.t.dispose(); this.m.dispose(); this.kt.dispose(); this.dm.dispose(); for (const e of [...this.E, ...this.S]) { e.removeFromParent(); e.geometry.dispose(); } }
}
