// 見えない物を出さない（docs/88 §75）：少し前に描いた画の奥行きを小さく縮めて読み戻し、手前の物に丸ごと隠れると分かる物の、描く命令を出さない
//  村・主の場・都の本描きの命令の四〜六割は、一画素も画に出ていなかった（dougu/te/mienai.js で数えた）
//  ・縮め：144×84 の目ごとに、いちばん遠い奥行き。だから「目の中の全部の画素より奥」の時だけ隠れると言える。空の見える目は、何も隠さない
//  ・読み戻しは待たない（目印が済んだ物だけを使う。済むまで次は撮らない）。答えは二〜三コマ前の画なので、その時の目の置き方で確かめる。向きの変化は正確に効く。目が動いた分は、手前の物の近さに応じて四角を広げて確かめる
//  ・前の画の外から入って来た物、近い物、答えの古い時・目が飛んだ時は、必ず描く
//  ・影は別の所で選ぶので、ここでは触らない
import * as THREE from 'three';
const W = 144, H = 84, MAX = 16 /* log2 の上の端 */, LUT = new Float32Array(65536); for (let i = 0; i < 65536; i++) LUT[i] = i > 65000 ? 1e9 : 2 ** (i / 65535 * (MAX + 4) - 4);
const YOYU = .3 /* 動く物・答えの遅れの余り（m） */, TOBI = 4 /* これより目が動いたら使わない（m） */, FURUI = 500 /* これより古い答えは使わない（ms）。検査だけ R.mie.furui で延ばす */;
const v = new THREE.Vector3(), haba = (e, o = 0) => Math.sqrt(Math.max(e[o] * e[o] + e[o + 1] * e[o + 1] + e[o + 2] * e[o + 2], e[o + 4] * e[o + 4] + e[o + 5] * e[o + 5] + e[o + 6] * e[o + 6], e[o + 8] * e[o + 8] + e[o + 9] * e[o + 9] + e[o + 10] * e[o + 10])) /* 行列の、いちばん大きい倍率 */;
const FR = new THREE.Frustum(), PM = new THREE.Matrix4(), BX = new THREE.Box3();
const soto = (f, x, y, z, r) => { const P = f.planes; for (let i = 0; i < 6; i++) { const p = P[i], n = p.normal; if (n.x * x + n.y * y + n.z * z + p.constant < -r) return true; } return false; };
/** 遠い地形の升の形 h（p：16bit の x, y, z）から、64m ごとの下と上の端。三角の掛かる升の全部へ入れる */
export const kubun = h => { const Q = new Float32Array(32), P = h.p, I = h.i, K = 512 / 65535 / 64; for (let i = 0; i < 16; i++) { Q[i * 2] = 1e9; Q[i * 2 + 1] = -1e9; } for (let i = 0; i < I.length; i += 3) { let x0 = 9e9, x1 = 0, y0 = 9e9, y1 = 0, z0 = 9e9, z1 = 0; for (let j = 0; j < 3; j++) { const q = I[i + j] * 4, x = P[q], y = P[q + 1], z = P[q + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } const c = v => Math.max(0, Math.min(3, Math.floor(v * K - 2))), a = y0 / 65535 * 640 - 64, b = y1 / 65535 * 640 - 64; for (let m = c(z0), n = c(z1); m <= n; m++) for (let u = c(x0), w = c(x1); u <= w; u++) { const o = (m * 4 + u) * 2; if (a < Q[o]) Q[o] = a; if (b > Q[o + 1]) Q[o + 1] = b; } } return Q; };
/** 本描きの間だけ m が入る。描く入口（habuku.js）が、ほかの判定を全部通った物だけを尋ねる */
export const MIE = { m: null, c: null };
export class Mienai {
  constructor(R) { this.R = R; this.on = /[?&]mienai\b/.test(location.search); /* 既定は切。iPhone の GPU は、描いた画を途中で読むと描きの区切りが増え、得より損が大きい恐れがある。実機の「描画の計測」の数を見てから決める */ this.ok = 0; this.D = [new Float32Array(W * H), new Float32Array(W * H / 4), new Float32Array(W * H / 16)]; this.M = new Float64Array(16); this.Mn = new Float64Array(16); this.e = new THREE.Vector3(1e9, 0, 0); this.en = new THREE.Vector3(); this.kazu = { tasu: 0, kesu: 0 }; }
  _tsukuru() {
    const gl = this.gl = this.R.r.getContext(); this.t = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }); this.b = new Uint8Array(W * H * 4); this.pb = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.bufferData(gl.PIXEL_PACK_BUFFER, this.b.length, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.m = new THREE.ShaderMaterial({ fog: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { dz: { value: null }, P: { value: new THREE.Vector4() } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform highp sampler2D dz; uniform vec4 P; void main(){ highp vec2 s=vec2(textureSize(dz,0)), k=s/vec2(${W}.,${H}.), c=floor(gl_FragCoord.xy); ivec2 a=ivec2(floor(c*k)), b=min(ivec2(ceil((c+1.)*k)),ivec2(s)); highp float m=0.; for(int y=a.y;y<b.y;y++) for(int x=a.x;x<b.x;x++) m=max(m,texelFetch(dz,ivec2(x,y),0).r); highp float z=m>=1.?1e9:abs(P.x/(m-P.y)), q=clamp((log2(max(z,.07))+4.)/${MAX + 4}.,0.,1.); q=m>=1.?1.:min(q,.985); q=floor(q*65535.+1.); q=min(q,65535.); gl_FragColor=vec4(floor(q/256.)/255.,mod(q,256.)/255.,0.,1.); }` }); this.m.name = 'mienai';
  }
  /** 描く物を選ぶ前に：済んだ答えを受け取り、いまの目との差を見る */
  hajime(c) {
    if (!this.on) { this.ok = 0; return; } const now = performance.now(), gl = this.gl; if (this.sy && !gl.isContextLost() && gl.getSyncParameter(this.sy, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(this.sy); this.sy = null; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.b); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const b = this.b, [A, B, C] = this.D; for (let i = 0; i < A.length; i++) A[i] = LUT[b[i * 4] << 8 | b[i * 4 + 1]]; const mip = (S, D, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * 2 * w + x) * 2; D[y * w + x] = Math.max(S[o], S[o + 1], S[o + w * 2], S[o + w * 2 + 1]); } }; mip(A, B, W / 2, H / 2); mip(B, C, W / 4, H / 4); this.M.set(this.Mn); this.e.copy(this.en); this.ta = this.tn; this.tx = this.txn; this.ty = this.tyn; this.aru = 1; }
    const e = c.matrixWorld.elements, d = this.d = Math.hypot(e[12] - this.e.x, e[13] - this.e.y, e[14] - this.e.z), K = this.M; FR.setFromProjectionMatrix(PM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    /* 向きがほとんど変わっていない間は、いまの画の外は前の画の外でもある。だから、画の端に掛かった物も、画の中の分だけで決めてよい */ this.onaji = d < .6 && e[8] * K[2] + e[9] * K[6] + e[10] * K[10] > .99999 && e[4] * K[1] + e[5] * K[5] + e[6] * K[9] > .99999; this.ok = this.aru && d < TOBI && now - this.ta < (this.furui ?? FURUI) ? 1 : 0;
  }
  /** 場面を描いた直後に：奥行きを縮めて、読み戻しを頼む */
  toru(rt, c, P) {
    if (!this.on || this.sy || !rt.depthTexture) return; if (!this.t) this._tsukuru(); const { gl, R, m } = this, r = R.r; m.uniforms.dz.value = rt.depthTexture; m.uniforms.P.value.copy(P); R.pass(m, this.t); const q = r.properties.get(m).currentProgram; if (!q || q.isReady && !q.isReady()) return; r.setRenderTarget(this.t); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pb); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.sy = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); this.Mn.set(c.matrixWorldInverse.elements); this.en.setFromMatrixPosition(c.matrixWorld); this.tn = performance.now(); this.txn = P.z; this.tyn = P.w;
  }
  /** 前の画の、左右 x0〜x1・上下 y0〜y1（奥行き 1 での傾き）に、n より奥の物が全部隠れるか */
  _shikaku(x0, x1, y0, y1, n) {
    const { tx, ty, D } = this; if (this.onaji) { if (x0 < -tx) x0 = -tx; if (x1 > tx) x1 = tx; if (y0 < -ty) y0 = -ty; if (y1 > ty) y1 = ty; if (x0 > x1 || y0 > y1) return true; } else if (x0 < -tx || x1 > tx || y0 < -ty || y1 > ty) return false; /* 前の画に入り切っていない */ const g = n - .3 - n * .012; let L = 0, w = W, h = H; let a = (x0 / tx * .5 + .5) * w, b = (x1 / tx * .5 + .5) * w, c = (y0 / ty * .5 + .5) * h, d = (y1 / ty * .5 + .5) * h; while (L < 2 && (b - a) * (d - c) > 60) { L++; w >>= 1; h >>= 1; a /= 2; b /= 2; c /= 2; d /= 2; }
    const A = D[L], i0 = a | 0, i1 = Math.min(w - 1, b | 0), j0 = c | 0, j1 = Math.min(h - 1, d | 0); let z = 1e9; for (let j = j0; j <= j1; j++) for (let i = i0, o = j * w + i0; i <= i1; i++, o++) { const q = A[o]; if (q >= g) return false; if (q < z) z = q; } this.z9 = z; return true;
  }
  _futatabi(x0, x1, y0, y1, n) { if (!this._shikaku(x0, x1, y0, y1, n)) return false; const k = (this.d * 1.5 + YOYU) / Math.max(.3, this.z9); /* 手前の物の近さに応じて広げる */ return this._shikaku(x0 - k, x1 + k, y0 - k, y1 + k, n); }
  /** 球が、手前の物に丸ごと隠れているか */
  kyu(x, y, z, r) {
    if (!this.ok) return false; const M = this.M, X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], Z = -(M[2] * x + M[6] * y + M[10] * z + M[14]), n = Z - r, f = Z + r; if (n < 3) return false; const a = X - r, b = X + r, c = Y - r, d = Y + r; return this._futatabi(a < 0 ? a / n : a / f, b > 0 ? b / n : b / f, c < 0 ? c / n : c / f, d > 0 ? d / n : d / f, n);
  }
  /** 箱が、手前の物に丸ごと隠れているか */
  hako(x0, y0, z0, x1, y1, z1) {
    if (!this.ok) return false; const M = this.M; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, n = 1e9; for (let i = 0; i < 8; i++) { const x = i & 1 ? x1 : x0, y = i & 2 ? y1 : y0, z = i & 4 ? z1 : z0, Z = -(M[2] * x + M[6] * y + M[10] * z + M[14]); if (Z < 3) return false; const X = (M[0] * x + M[4] * y + M[8] * z + M[12]) / Z, Y = (M[1] * x + M[5] * y + M[9] * z + M[13]) / Z; if (X < a) a = X; if (X > b) b = X; if (Y < c) c = Y; if (Y > d) d = Y; if (Z < n) n = Z; } return this._futatabi(a, b, c, d, n);
  }
  /** 遠い地形の升 T（world.js）：64m ごとの箱が、全部隠れているか。前に見えていた箱から確かめる */
  masu(T) { const Q = T.mb9; if (!this.ok || !Q) return false; for (let i = 0; i < 16; i++) { const k = i + (T.mk9 ?? 0) & 15, a = Q[k * 2], b = Q[k * 2 + 1]; if (a > b) continue; const x = T.x + (k & 3) * 64, z = T.z + (k >> 2) * 64; BX.min.set(x - 1, a - 1, z - 1); BX.max.set(x + 65, b + 1, z + 65); if (FR.intersectsBox(BX) && !this.hako(x - 1, a - 1, z - 1, x + 65, b + 1, z + 65)) { T.mk9 = k; return false; } } return true; }
  /** 描く入口（habuku.js ⑦）が尋ねる。真なら出さない。入る球が確かな物だけを見る */
  mesh(o, g, m, fr = FR) {
    if (m.depthTest === false || o.tane9 !== undefined) return false; if (o.isInstancedMesh) return m.isShaderMaterial || o.count === 0 ? false : this._kazoe(this._mure(o, g, fr)); let s, k9 = 1, t9 = 0;
    if (o.frustumCulled) s = o.boundingSphere ?? g.boundingSphere; else { s = this._katai(o, g, m); k9 = 1.25; t9 = .4; } if (!s || !(s.radius >= 0 && s.radius < 1e4)) return false;
    v.copy(s.center).applyMatrix4(o.matrixWorld); const r = s.radius * haba(o.matrixWorld.elements) * k9 + t9, u = o.userData, ho = u.mx9 === undefined ? 0 : Math.hypot(v.x - u.mx9, v.y - u.my9, v.z - u.mz9); u.mx9 = v.x; u.my9 = v.y; u.mz9 = v.z; /* 速い物は、進んだ分だけ大きく見る */
    return this._kazoe(t9 > 0 && soto(fr, v.x, v.y, v.z, r + ho) || this.kyu(v.x, v.y, v.z, r + Math.min(6, ho * 4)));
  }
  /** 「画の外でも外さない」と印の付いた物の球。点が動かない形だけ（布・紐・式で曲がる得物は見ない） */
  _katai(o, g, m) {
    if (m.isShaderMaterial || g.isInstancedBufferGeometry || o.isSkinnedMesh || o.customDepthMaterial || m.U && m.depth || g.attributes.aDet) return null; const P = g.attributes.position; if (!P) return null; if (P.isGLBufferAttribute) return o.c9 ? g.boundingSphere : null; /* 小物の区画（kukaku_oki.js）は、球を自分で持つ */
    if (P.version > 1 || P.usage !== undefined && P.usage !== THREE.StaticDrawUsage || P.isInterleavedBufferAttribute) return null; if (!g.boundingSphere) { if (!P.array?.length) return null; g.computeBoundingSphere(); } return g.boundingSphere;
  }
  _kazoe(b) { this.kazu.tasu++; if (b) this.kazu.kesu++; return b; }
  /** 同じ形の群れ（InstancedMesh）：全部が画の外か、手前の物の裏なら真。まず全体の球で見て、散らばった小さな群れは一つずつ見る */
  _mure(o, g, fr) {
    const a = o.instanceMatrix, n = o.count, b = g.boundingSphere; if (!a.array?.length || n > 1500) return false; if (!b) { if (g.attributes.position?.array?.length) g.computeBoundingSphere(); return false; } if (!(b.radius < 1e4)) return false; let q = o.mu9; if (!q) q = o.mu9 = { v: -1, n: -1, c: new THREE.Vector3(), L: new THREE.Box3(), r: 0, m: 0 }; const A = a.array, R = b.radius + b.center.length();
    if (q.v !== a.version || q.n !== n) { q.v = a.version; q.n = n; const L = q.L.makeEmpty(); let r = 0; for (let i = 0; i < n; i++) { const e = i * 16, k = haba(A, e); if (k < 1e-5) continue; v.set(A[e + 12], A[e + 13], A[e + 14]); L.expandByPoint(v); r = Math.max(r, k); } q.m = r * R; if (L.isEmpty()) { q.r = -1; return true; } L.getCenter(q.c); q.r = L.max.distanceTo(L.min) / 2 + q.m; } if (q.r < 0) return true; /* 大きさ 0 の物だけ */
    const e = o.matrixWorld.elements, k = haba(e); v.copy(q.c).applyMatrix4(o.matrixWorld); if (soto(fr, v.x, v.y, v.z, q.r * k) || this.kyu(v.x, v.y, v.z, q.r * k)) return true; if (n > 48) return false;
    for (let i = 0; i < n; i++) { const d = i * 16, h = haba(A, d); if (h < 1e-5) continue; const x = A[d + 12], y = A[d + 13], z = A[d + 14], X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14], r = h * k * R; if (!soto(fr, X, Y, Z, r) && !this.kyu(X, Y, Z, r)) return false; } return true;
  }
}
