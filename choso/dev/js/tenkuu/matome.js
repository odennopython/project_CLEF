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
const kaeru = (s, u) => { s.uniforms.uHi = u; const a = 'attribute float mw; attribute vec2 tuv; attribute float sk; attribute vec4 isk;'; s.vertexShader = HIKU + s.vertexShader.replace(a, '').replace('void main() {', 'void main() { hiku9();'); };
export class Matome {
  /** K：部品の種類（machi.js）。Q：種類 → 段 → ほどいた形 {P,N,U,I} */
  constructor(root, K, Q) {
    let nv = 0, ni = 0, no = 0; for (const e of K) { e.pl = null; const q = Q.get(e.k); if (!q || e.n < 1) continue; for (const L of [1, 2]) if (q[L]) { nv += q[L].P.length / 4; ni += Math.ceil(q[L].I.length / 36) * 36; } no += e.n * 3; }
    const h = Math.ceil((nv + ni / 4 + no) / W), D = new Int32Array(W * h * 4), F = new Float32Array(D.buffer); let v = 0, c = nv * 4, o = nv + ni / 4;
    for (const e of K) { const q = Q.get(e.k); if (!q || e.n < 1) continue; e.pl = [null, null, null]; for (const L of [1, 2]) { const g = q[L]; if (!g) continue; const m = g.P.length / 4, v0 = v; for (let i = 0; i < m; i++) { const p = v++ * 4, a = i * 4, N = g.N; D[p] = g.P[a] & 65535 | g.P[a + 1] << 16; D[p + 1] = g.P[a + 2] & 65535 | g.P[a + 3] << 16; D[p + 2] = N[a] & 255 | (N[a + 1] & 255) << 8 | (N[a + 2] & 255) << 16 | N[a + 3] << 24; D[p + 3] = g.U[i * 2] & 65535 | g.U[i * 2 + 1] << 16; }
        const c0 = c, n = g.I.length, u = Math.ceil(n / 36); for (let i = 0; i < u * 36; i++) D[c++] = v0 + g.I[Math.min(i, n - 1)]; /* 端数は、つぶれた三角で埋める */ e.pl[L] = { c: c0, u, t: n / 3, s: 1 / e.l[L].s }; }
      e.o9 = o; for (let i = 0; i < e.n; i++) { const A = e.A, a = i * 16, p = (o + i * 3) * 4, S = i * 4; F[p] = A[a + 12]; F[p + 1] = A[a + 13]; F[p + 2] = A[a + 14]; F[p + 3] = A[a]; F[p + 4] = A[a + 2]; F[p + 5] = A[a + 5]; F[p + 6] = H(A[a + 8], A[a + 10]) / (H(A[a], A[a + 2]) || 1); F[p + 7] = e.S[S]; F[p + 8] = e.S[S + 1]; F[p + 9] = e.S[S + 2]; } o += e.n * 3; }
    const t = this.t = new THREE.DataTexture(D, W, h, THREE.RGBAIntegerFormat, THREE.IntType); t.internalFormat = 'RGBA32I'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image = { width: W, height: h, data: null }; t.source.dataReady = false; }; this.byte = D.byteLength;
    const u = { value: t }, m = this.m = ishi({ inst: 2 }); { const f0 = m._obc; m.onBeforeCompile = (s, r) => { f0(s, r); kaeru(s, u); }; }
    const kt = this.kt = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, fog: false }), dm = this.dm = new THREE.MeshDepthMaterial(); dm.onBeforeCompile = s => kaeru(s, u); dm.customProgramCacheKey = () => 'tkmatome'; kt.onBeforeCompile = s => kaeru(s, u); kt.customProgramCacheKey = () => 'tkmatomek';
    const tsukuru = (n, kage) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const e = new THREE.Mesh(g, kage ? kt : m); e.frustumCulled = false; e.receiveShadow = !kage; e.castShadow = !!kage; e.name = 'matome'; e.n9 = 0; g.instanceCount = 0; if (kage) { e.customDepthMaterial = dm; e.onBeforeRender = () => { g.instanceCount = 0; }; e.onBeforeShadow = () => { g.instanceCount = e.n9; }; } e.visible = false; root.add(e); return e; };
    this.E = KO.map(n => tsukuru(n, 0)); this.S = KO.map(n => tsukuru(n, 1)); this.ha = [0, 0]; this.no = 0;
  }
  /** 選んだ部品を、三つの束へ並べる。顔ぶれが同じなら何もしない。描く命令の数を返す */
  kaku(K) {
    let n = 0; for (const kage of [0, 1]) { const Ls = kage ? [3] : [1, 2], M = kage ? this.S : this.E; let h = this.no, c = [0, 0, 0]; for (const e of K) { if (!e.pk) continue; for (const L of Ls) { const N = e.pn[L]; if (!N) continue; const I = e.pk[L], p = e.pl[L === 3 ? 1 : L], u = p.u; c[0] += N * (u >> 4); c[1] += N * (u >> 2 & 3); c[2] += N * (u & 3); h = Math.imul(h, 31) + p.c + L | 0; for (let j = 0; j < N; j++) h = Math.imul(h, 31) + I[j] | 0; } }
      if (h !== this.ha[kage]) { this.ha[kage] = h; const B = M.map((e, k) => { let a = e.at; if (!a || a.count < c[k]) { const g = e.geometry; if (a) g.dispose(); a = e.at = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(64, Math.ceil(c[k] * 1.5)) * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('hm', a); } return a.array; }), w = [0, 0, 0];
        for (const e of K) { if (!e.pk) continue; for (const L of Ls) { const N = e.pn[L]; if (!N) continue; const I = e.pk[L], p = e.pl[L === 3 ? 1 : L]; for (let j = 0; j < N; j++) { const i = I[j], o = e.o9 + i * 3, f = e.S[i * 4 + 3]; let c9 = p.c, u = p.u; for (let k = 0; k < 3; k++) { const q = k ? k > 1 ? 1 : 4 : 16, A = B[k]; while (u >= q) { let a = w[k]++ * 4; A[a] = c9; A[a + 1] = o; A[a + 2] = p.s; A[a + 3] = f; c9 += q * 36; u -= q; } } } } }
        M.forEach((e, k) => { e.n9 = w[k]; e.at.clearUpdateRanges(); e.at.addUpdateRange(0, w[k] * 4); e.at.needsUpdate = true; }); }
      for (const e of M) { e.visible = e.n9 > 0; if (!kage) e.geometry.instanceCount = e.n9; if (e.visible) n++; } } return n;
  }
  sute() { this.t.dispose(); this.m.dispose(); this.kt.dispose(); this.dm.dispose(); for (const e of [...this.E, ...this.S]) { e.removeFromParent(); e.geometry.dispose(); } }
}
