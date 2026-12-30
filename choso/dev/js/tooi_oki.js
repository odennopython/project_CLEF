// 遠い区画（62m より先）の形の置き場。区画ごとの形を、大きな置き場へ続けて並べ、画に入る分だけを一つの命令で描く（WEBGL_multi_draw。無い端末では続けて描く）
//  近い区画は、よく作り直す・影を落とす・抜ける事があるので、これまで通り一つずつ。現れかけ・消えかけの間も、同じ置き場の自分の範囲を一枚で描く
import { THREE } from './engine.js';
const NV = 52000, NI = 126000, SP = 1800, YB = -80; /* 一つの置き場の点（番号が 16 桁に収まる数）と番号（実の比は 1 対 2.4）。SP：置き場の升の一辺（m）。65535 で割るので、点の刻みは 2.7cm。62m 先の画素（約 9cm）より細かい */
const KATA = [['position', 'P', 5123, 4, 2], ['nao', 'N', 5120, 4, 1], ['cq', 'Q', 5120, 4, 1], ['lp', 'L', 5122, 4, 2], ['uvs', 'U', 5123, 2, 2]];
// 使っている範囲 [始まり, 長さ] の並び（始まりの順）から、n だけ空いた所を取る
const toru = (L, n, max) => { let a = 0, i = 0; for (; i < L.length; i++) { if (L[i][0] - a >= n) break; a = L[i][0] + L[i][1]; } if (i === L.length && a + n > max) return null; const e = [a, n]; L.splice(i, 0, e); return e; }, modosu = (L, e) => { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
export class TooiOki {
  constructor(W) { this.W = W; this.L = []; this.O = null; this.span = SP; }
  /** 区画 c の形を、どの升の割合で作るか。{x,y,z}。入り切らない区画（とても高い物）は null */
  masu(c, p, pad) {
    if (c.y0 - 2 < YB || c.y1 + 4 > YB + SP) return null; const ok = O => O && c.x - pad >= O.x && c.z - pad >= O.z && c.x + c.w + pad <= O.x + SP && c.z + c.w + pad <= O.z + SP;
    if (!ok(this.O)) this.O = { x: Math.round(p.x - SP / 2), y: YB, z: Math.round(p.z - SP / 2) }; return ok(this.O) ? this.O : null;
  }
  _atarashii(O, mat) {
    const gl = this.W.R.r.getContext(), g = new THREE.BufferGeometry(), B = { O, v: [], i: [], b: [], at: {}, s: new Int32Array(512), c: new Int32Array(512), d: new Float32Array(512), n: 0 }; 
    for (const [n, , t, k, w] of KATA) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, NV * k * w, gl.DYNAMIC_DRAW); B.b.push(b); g.setAttribute(n, B.at[n] = new THREE.GLBufferAttribute(b, t, k, w, NV, true)); }
    const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING), b = gl.createBuffer(); gl.bindVertexArray(null); /* 番号の置き場は、いま結んである形の箱に付いてしまうので、外してから作る */ gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, NI * 2, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); B.b.push(b); B.ix = new THREE.GLBufferAttribute(b, 5123, 1, 2, NI); g.setIndex(B.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const m = B.m = new THREE.Mesh(g, mat); m.name = 'tooi_oki'; m.frustumCulled = false; m.receiveShadow = true; m.visible = false; this._oku(m, O); m.tane9 = { b: 2, s: B.s, c: B.c, n: 0 }; this.W.scene.add(m); this.L.push(B); return B;
  }
  _oku(m, O) { m.matrixAutoUpdate = false; m.matrix.makeScale(SP, SP, SP).setPosition(O.x, O.y, O.z); m.matrixWorld.copy(m.matrix); m.matrixWorldAutoUpdate = false; }
  /** 裏方で出来た形 r を置き場へ。区画一つ分の mesh を返す（置き場に入らない大きさなら null） */
  ireru(r, O, mat) {
    const nv = r.P.length / 4, ni = r.J.length; if (nv > NV || ni > NI) return null; let B = null, v, i; for (const q of this.L) { if (q.O !== O) continue; if (!(v = toru(q.v, nv, NV))) continue; if ((i = toru(q.i, ni, NI))) { B = q; break; } modosu(q.v, v); }
    if (!B) { B = this._atarashii(O, mat); v = toru(B.v, nv, NV); i = toru(B.i, ni, NI); }
    const gl = this.W.R.r.getContext(); KATA.forEach(([, k, , n, w], j) => { gl.bindBuffer(gl.ARRAY_BUFFER, B.b[j]); gl.bufferSubData(gl.ARRAY_BUFFER, v[0] * n * w, r[k]); }); const J = r.J; if (v[0]) for (let q = 0; q < ni; q++) J[q] += v[0]; gl.bindBuffer(gl.COPY_WRITE_BUFFER, B.b[5]); gl.bufferSubData(gl.COPY_WRITE_BUFFER, i[0] * 2, J); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
    const g = new THREE.BufferGeometry(); for (const n in B.at) g.setAttribute(n, B.at[n]); g.setIndex(B.ix); g.setDrawRange(i[0], ni); const m = new THREE.Mesh(g, mat); this._oku(m, O); m.oki9 = { B, v, i }; return m;
  }
  /** 区画を片づける。置き場は残し、範囲だけ返す。空になった置き場は捨てる */
  suteru(m) { const { B, v, i } = m.oki9; m.oki9 = null; modosu(B.v, v); modosu(B.i, i); this._hazusu(m.geometry); if (B.v.length) return; const gl = this.W.R.r.getContext(); this.L.splice(this.L.indexOf(B), 1); B.m.removeFromParent(); this._hazusu(B.m.geometry); for (const b of B.b) gl.deleteBuffer(b); }
  _hazusu(g) { for (const k of Object.keys(g.attributes)) delete g.attributes[k]; g.index = null; g.dispose(); } /* 置き場ごと捨てられないように、外してから捨てる */
  /** 毎コマ：hajime → 描く区画ごとに kaku → owari */
  hajime() { for (const B of this.L) B.n = 0; }
  kaku(m, d) { const { B, i } = m.oki9; let k = B.n++; if (k >= 512) { B.n--; return false; } for (; k > 0 && B.d[k - 1] > d; k--) { B.d[k] = B.d[k - 1]; B.s[k] = B.s[k - 1]; B.c[k] = B.c[k - 1]; } B.d[k] = d; B.s[k] = i[0] * 2; B.c[k] = i[1]; return true; } /* 近い順 */
  owari() { for (const B of this.L) { B.m.tane9.n = B.n; B.m.visible = B.n > 0; } }
}
