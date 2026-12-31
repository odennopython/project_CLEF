// 小物の区画（props.js）の形の置き場。近い区画も遠い区画も、大きな置き場へ続けて並べ、画・近い影・遠い影のそれぞれを、置き場一つにつき一つの命令で描く
//  WEBGL_multi_draw が無い端末では、同じ範囲を続けて描く（vendor/three.module.js の tane9）。画は同じ
//  区画ごとに違う置き方（ずらしと大きさ）は、点の 4 つ目の数（区画の番号）で小さな絵から引く。だから gl_DrawID も、区画ごとの uniform も要らない
//  現れかけ・消えかけ・見通しの筒が触れる区画は材が違うので、同じ置き場の自分の範囲を一枚で描く
import * as THREE from 'three'; const letGo = a => { const b = a?.buffer; if (b?.transfer && b.byteLength === a.byteLength && b.byteLength > 4096) b.transfer(0); }; /* engine.js の letGo と同じ（engine.js がこのファイルを読むので、こちらに置く） */
const NV = 180000, NI = 480000, NS = 1024 /* 一つの置き場の点と番号（一つ 7MB）、区画の番号の数 */, OKU = 1e6; /* 一コマに送る量 */
const KATA = [['p4', 'P', 5123, 4, 2], ['nao', 'N', 5120, 4, 1], ['cq', 'Q', 5120, 4, 1], ['lp', 'L', 5122, 4, 2], ['uvs', 'U', 5123, 2, 2]];
/** 点の式。p4.w が区画の番号、uKu がその置き方（x,y,z,大きさ） */
export const KU_V = 'attribute vec4 p4; uniform highp sampler2D uKu;', KU_P = 'vec4 ku9=texelFetch(uKu,ivec2(int(p4.w*65535.+.5),0),0); vec3 transformed=ku9.xyz+p4.xyz*ku9.w;';
export const uKu = { value: null };
const kuShiki = (m, k) => { m.onBeforeCompile = s => { s.uniforms.uKu = uKu; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + KU_V).replace('#include <begin_vertex>', KU_P); }; m.customProgramCacheKey = () => k; return m; };
// 使っている範囲 [始まり, 長さ] の並び（始まりの順）から、n だけ空いた所を取る
const toru = (L, n, max) => { let a = 0, i = 0; for (; i < L.length; i++) { if (L[i][0] - a >= n) break; a = L[i][0] + L[i][1]; } if (i === L.length && a + n > max) return null; const e = [a, n]; L.splice(i, 0, e); return e; }, modosu = (L, e) => { const i = L.indexOf(e); if (i >= 0) L.splice(i, 1); };
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), SP = new THREE.Sphere();
const retsu = () => ({ b: 4, s: new Int32Array(NS), c: new Int32Array(NS), d: new Float32Array(NS), n: 0 });
export class KukakuOki {
  constructor(W, mat, matT, tuti) {
    this.W = W; this.mat = mat; this.matT = matT; this.tuti = tuti; this.L = []; this.live = new Set(); this.aki = Array.from({ length: NS }, (_, i) => NS - 1 - i); this.w8 = new Float64Array(NS * 4); this.A = new THREE.Vector3(); this.M4 = new THREE.Matrix4(); this.mv = 0; this.yo = OKU; this.ak9 = null;
    const t = this.t = new THREE.DataTexture(new Float32Array(NS * 4), NS, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; uKu.value = t; this.dm = kuShiki(new THREE.MeshDepthMaterial(), 'kukakuD'); this.mm = kuShiki(new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false }), 'kukakuM');
    this.mid = new THREE.Group(); this.mid.matrixAutoUpdate = false;
  }
  /** 基点：点は、目の近くの基点からの差で持つ（世界の座標のままだと、2km 先で小数の刻みが 0.1mm を越える） */
  kiten(p) { const A = this.A; if (Math.hypot(p.x - A.x, p.z - A.z) < 192) return; A.set(Math.round(p.x / 64) * 64, 0, Math.round(p.z / 64) * 64); this.M4.makeTranslation(A.x, 0, A.z); for (let i = 0; i < NS; i++) this._kaku1(i); for (const m of this.live) m.geometry.boundingSphere.center.copy(m.c9).sub(A); }
  _kaku1(i) { const a = this.t.image.data, w = this.w8, o = i * 4; a[o] = w[o] - this.A.x; a[o + 1] = w[o + 1]; a[o + 2] = w[o + 2] - this.A.z; a[o + 3] = w[o + 3]; this.t.needsUpdate = true; }
  _oku(m) { m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.frustumCulled = false; m.matrix = m.matrixWorld = this.M4; return m; }
  _atarashii() {
    const gl = this.W.R.r.getContext(), g = new THREE.BufferGeometry(), B = { v: [], i: [], b: [], at: {}, C: new Set(), e: retsu(), t: null, k: retsu(), n: retsu() };
    for (const [n, , t, k, w] of KATA) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, NV * k * w, gl.DYNAMIC_DRAW); B.b.push(b); B.at[n] = new THREE.GLBufferAttribute(b, t, k, w, NV, true); B.at[n].bytes = NV * k * w; } B.at.position = B.at.p4;
    const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING), b = gl.createBuffer(); gl.bindVertexArray(null); /* 番号の置き場は、いま結んである形の箱に付いてしまうので、外してから作る */ gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, NI * 4, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); B.b.push(b); B.ix = new THREE.GLBufferAttribute(b, 5125, 1, 4, NI); B.ix.bytes = NI * 4;
    for (const n in B.at) g.setAttribute(n, B.at[n]); g.setIndex(B.ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    // 画と近い影：一枚の mesh が、段ごとに範囲の並びを持ち替える
    const m = B.m = this._oku(new THREE.Mesh(g, this.mat)); m.name = 'kukaku_oki'; m.receiveShadow = true; m.visible = false; m.customDepthMaterial = this.dm; m.tane9 = B.e; m.onBeforeShadow = (r, o, c, sc) => { this._kage(B, sc); m.tane9 = B.k; }; m.onAfterShadow = () => { m.tane9 = B.e; }; this.W.scene.add(m);
    // 遠い影（world.js の mid）：置いてある近い区画を全部
    const q = B.q = this._oku(new THREE.Mesh(g, this.mm)); q.name = 'kukaku_mid'; q.tane9 = B.n; q.visible = false; this.mid.add(q); this.L.push(B); return B;
  }
  /** 日の側から見える物だけを、影の並びへ（前は three が区画ごとに同じ事を調べていた） */
  _kage(B, sc) { FR.setFromProjectionMatrix(PM.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse)); const K = B.k; let n = 0; for (const c of B.C) { const o = c.oki9; if (!o.kg || !o.ks[1]) continue; SP.center.copy(c.c9); SP.radius = c.r9; if (!FR.intersectsSphere(SP)) continue; K.s[n] = (o.i[0] + o.ks[0]) * 4; K.c[n++] = o.ks[1]; } K.n = n; }
  /** 番号を一つ。置き方は x,y,z と大きさ */
  bango(x, y, z, s) { const i = this.aki.pop(); if (i === undefined) return -1; this.w8.set([x, y, z, s], i * 4); this._kaku1(i); return i; }
  /** 裏方で出来た形 r の置き場を決める（まだ送らない）。返り値を susumu へ渡し、送り終えたら ireru で mesh にする。大きすぎる区画は、自分の入れ物 b9 を持つ（一つだけ使い回す） */
  hajimeru(r, id) {
    const T = this.tuti; let tsu = 0; if (r.U) for (let i = 0, n = r.tv ?? r.P.length / 4; i < n; i++) if (r.U[i * 2] > 0 && T.has(r.L[i * 4 + 3])) { tsu = 1; break; } if (!tsu && r.ti) tsu = 2; /* 寄せた土：1 物の中に在る（丸ごと縁を溶かす式で描く）、2 後ろに足した帯だけ（そこだけを分けて描く） */ const nv = r.P.length / 4, ni = r.J.length, P = r.P, gl = this.W.R.r.getContext(); for (let i = 3; i < P.length; i += 4) P[i] = id; let B = null, v, i, b9 = null; if (nv <= NV * .6 && ni <= NI * .6) { for (const q of this.L) { if (!(v = toru(q.v, nv, NV))) continue; if ((i = toru(q.i, ni, NI))) { B = q; break; } modosu(q.v, v); } if (!B) { B = this._atarashii(); v = toru(B.v, nv, NV); i = toru(B.i, ni, NI); } }
    else { const a = this.ak9; if (a && a.nv >= nv && a.ni >= ni) { b9 = a; this.ak9 = null; } else b9 = this._hako9(Math.ceil(nv * 1.1), Math.ceil(ni * 1.1)); v = [0, nv]; i = [0, ni]; }
    const J = new Uint32Array(ni), v0 = v[0]; for (let q = 0; q < ni; q++) J[q] = r.J[q] + v0; const H = B ?? b9; return { r, id, tsu, B, b9, v, i, ni, S: [...KATA.map(([, k, , a, w], j) => [gl.ARRAY_BUFFER, H.b[j], v0 * a * w, r[k]]), [gl.COPY_WRITE_BUFFER, H.b[5], i[0] * 4, J]], k: 0, o: 0 };
  }
  /** 送る。一コマに OKU バイトまで（前は出来た束を丸ごと送り、村で一コマ 15MB になっていた。docs/81 §60）。終わったら真 */
  susumu(q, all) {
    const gl = this.W.R.r.getContext(); while (q.k < q.S.length) { if (!all && this.yo <= 0) return false; const [t, b, o, a] = q.S[q.k], e = a.BYTES_PER_ELEMENT, n = all ? a.length - q.o : Math.min(a.length - q.o, Math.max(4096, this.yo / e | 0) & ~3 || 4); this._utsusu(gl, t !== gl.ARRAY_BUFFER, b, o + q.o * e, a, q.o, n); this.yo -= n * e; q.o += n; if (q.o >= a.length) { q.k++; q.o = 0; letGo(a); /* 送り終えた写しは、掃除を待たずに返す（一度渡るたびに 14MB 積もっていた） */ } } q.S = null; letGo(q.r.J); q.r.J = { length: q.ni }; return true;
  }
  /** 大きな置き場の一部を書き直す：小さな中継ぎの置き場へ入れて、GPU の中で写す（copyBufferSubData）。じかに bufferSubData を呼ぶと、iPhone（ANGLE の Metal）では、使用中の置き場を一回ごとに丸ごと新しく作って残りを写す。
   *  村で 14 秒走る間に、17MB を書くのに 776MB 分を作り直す計算だった（docs/88 §43）。番号の置き場は、番号の置き場どうしでしか写せないので、中継ぎも二つ */
  _utsusu(gl, bango, b, at, a, from, n) {
    const T = this.naka ??= [null, null]; let h = T[+bango]; if (!h) { h = T[+bango] = gl.createBuffer(); if (bango) { const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, h); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); } }
    gl.bindBuffer(gl.COPY_READ_BUFFER, h); gl.bufferData(gl.COPY_READ_BUFFER, a, gl.STREAM_DRAW, from, n); gl.bindBuffer(gl.COPY_WRITE_BUFFER, b); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, at, n * a.BYTES_PER_ELEMENT); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
  }
  _hako9(nv, ni) {
    const gl = this.W.R.r.getContext(), H = { b: [], at: {}, nv, ni }; for (const [n, , t, k, w] of KATA) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, nv * k * w, gl.DYNAMIC_DRAW); H.b.push(b); H.at[n] = new THREE.GLBufferAttribute(b, t, k, w, nv, true); H.at[n].bytes = nv * k * w; } H.at.position = H.at.p4;
    const b = gl.createBuffer() /* 初めに番号の置き場として結ぶ（最初の結び方で種類が決まる） */; const va = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ni * 4, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindVertexArray(va); H.b.push(b); H.ix = new THREE.GLBufferAttribute(b, 5125, 1, 4, ni); H.ix.bytes = ni * 4; return H;
  }
  _sute9(H) { if (!H) return; const gl = this.W.R.r.getContext(); for (const b of H.b) gl.deleteBuffer(b); }
  /** 送りかけをやめる */
  yameru(q) { if (q.B) { modosu(q.B.v, q.v); modosu(q.B.i, q.i); } else this._sute9(q.b9); this.aki.push(q.id); }
  /** 送り終えた q から、区画一つ分の mesh。c9・r9：世界での中心と半径。ks：影に落とす番号の範囲 */
  ireru(q, c9, r9, n, ks, mid) {
    const { B, b9, v, i, id } = q, g = new THREE.BufferGeometry(), H = B ?? b9; g.boundingSphere = new THREE.Sphere(c9.clone().sub(this.A), r9); const m = this._oku(new THREE.Mesh(g, q.tsu ? this.matT : this.mat)); m.tsu9 = q.tsu; m.ti9 = q.r.ti; m.receiveShadow = true; m.visible = false; m.c9 = c9; m.r9 = r9; m.id9 = id; this.live.add(m);
    for (const n in H.at) g.setAttribute(n, H.at[n]); g.setIndex(H.ix); g.setDrawRange(i[0], n); if (B) { m.oki9 = { B, v, i, n, ks, kg: 0, mid }; B.C.add(m); if (mid) this._mid(B); } else { m.dai9 = 1; m.b9 = b9; }
    return m;
  }
  _mid(B) { let n = 0; for (const m of B.C) if (m.oki9.mid) { const o = m.oki9, k = o.mid; /* 家：刻む前の形の番号 [始まり, 長さ]。遠い影の一目は 16×11cm で、刻んだ角は写らない */ B.n.s[n] = (o.i[0] + (k.length ? k[0] : 0)) * 4; B.n.c[n++] = k.length ? k[1] : o.n; } B.n.n = n; B.q.visible = n > 0; }
  /** 区画を片づける。置き場は残し、範囲と番号を返す。空になった置き場は捨てる */
  suteru(m) {
    this.live.delete(m); this.aki.push(m.id9); if (!m.oki9) { this._hazusu(m.geometry); const a = this.ak9; this.ak9 = m.b9; this.ak9.t = performance.now(); m.b9 = null; this._sute9(a); return; } const { B, v, i, mid } = m.oki9; m.oki9 = null; B.C.delete(m); modosu(B.v, v); modosu(B.i, i); this._hazusu(m.geometry); if (mid) this._mid(B); if (B.v.length) return;
    const gl = this.W.R.r.getContext(); this.L.splice(this.L.indexOf(B), 1); B.m.removeFromParent(); B.q.removeFromParent(); B.t?.m.removeFromParent(); B.km?.removeFromParent(); this._hazusu(B.m.geometry); for (const b of B.b) gl.deleteBuffer(b);
  }
  _hazusu(g) { for (const k of Object.keys(g.attributes)) delete g.attributes[k]; g.index = null; g.dispose(); } /* 置き場ごと捨てられないように、外してから捨てる */
  /** 毎コマ：hajime → 描く区画ごとに kaku（近い順に並べる） → owari */
  /** 影の溜め：置き場 B のうち、iru に入る区画だけを一つの命令で描く mesh（kage_tame.js） */
  tame(B, iru, side) { const K = B.kk ??= retsu(); let n = 0; for (const c of B.C) { const o = c.oki9; if (o.mid && o.ks[1] && iru(c.c9.x, c.c9.y, c.c9.z, c.r9)) { K.s[n] = (o.i[0] + o.ks[0]) * 4; K.c[n++] = o.ks[1]; } } K.n = n; if (!n) return null; this.km ??= kuShiki(new THREE.MeshBasicMaterial({ colorWrite: false, side, fog: false }), 'kukakuM'); const m = B.km ??= this._oku(new THREE.Mesh(B.m.geometry, this.km)); m.tane9 = K; return m; }
  hajime(p) { this.yo = OKU; if (this.ak9 && performance.now() - this.ak9.t > 4000) { this._sute9(this.ak9); this.ak9 = null; } /* 空いた入れ物は 4 秒で捨てる */ this.kiten(p); for (const B of this.L) { B.e.n = 0; if (B.t) B.t.n = 0; } }
  kaku(m, d) { const o = m.oki9, B = o.B, z = m.tsu9, a = o.i[0] * 4; if (!z) return this._naraberu(B.e, d, a, o.n); const t = B.t ?? this._tuti(B); if (z === 1) return this._naraberu(t, d, a, o.n); if (B.e.n >= NS || t.n >= NS) return false; this._naraberu(B.e, d, a, m.ti9); return this._naraberu(t, d, a + m.ti9 * 4, o.n - m.ti9); }
  _naraberu(E, d, s, c) { let k = E.n; if (k >= NS) return false; for (E.n++; k > 0 && E.d[k - 1] > d; k--) { E.d[k] = E.d[k - 1]; E.s[k] = E.s[k - 1]; E.c[k] = E.c[k - 1]; } E.d[k] = d; E.s[k] = s; E.c[k] = c; return true; }
  /** 寄せた土の範囲の並びと、その mesh（同じ置き場を、縁を溶かす式で描く。影は B.m が受け持つ） */
  _tuti(B) { const t = B.t = retsu(), m = t.m = this._oku(new THREE.Mesh(B.m.geometry, this.matT)); m.name = 'kukaku_oki'; m.receiveShadow = true; m.visible = false; m.tane9 = t; this.W.scene.add(m); return t; }
  owari() { const kt = this.W.kt9; for (const B of this.L) { let kg = false; if (!kt) /* 溜めている間は kage_tame.js が描く */ for (const m of B.C) if (m.oki9.kg && m.oki9.ks[1]) { kg = true; break; } B.m.castShadow = kg; B.m.kage9 = !B.e.n; B.m.visible = B.e.n > 0 || kg; if (B.t) B.t.m.visible = B.t.n > 0; } }
}
