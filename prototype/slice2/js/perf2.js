// 遊びの最中の毎コマの軽さ（PF、docs/127 §8）。?perf2=0 で前の動き。
export const PF2 = !/[?&]perf2=0\b/.test(location.search);
// 乗り物（ride）の行列だけを作り直す（docs/127 §8.3）。
//   前は ride.updateMatrixWorld() で、乗り物の下の全部（主人公・相手の骨など約 550）を 1 コマに 4 回（main.js の頭・present.js の影の板・cam.js・描く時）作り直していた。present.js の影の板の所の 1 回は要る（置いた後の人物の行列を、髪のばね（VRM）が読む）。main.js の頭の 1 回も要る（効果の粒が骨の行列を読む）。
//   呼ぶ所（cam.js のカメラの置き場）が使うのは ride.matrixWorld だけで、ride の位置はコマの頭（main.js）でしか動かない。下の物の行列は描く時に three が作り直す。
//   確かめ（tools/perf_same.js）：前と後で、遊びの状態・カメラ・見えている全部の物の行列・描いた画の全画素が、コマごとに一致する。
export const rideOnly = (ride) => { const C = window.__pf2chk; if (C) { C(ride); return; } if (PF2) ride.updateWorldMatrix(false, false); else ride.updateMatrixWorld(true); };

// program を捨てない（docs/127 §8.4）。
//   三 (three) は、材質を dispose した時にその program を使う材質がもう無ければ、program（と ShaderMaterial の shader の番号）を捨てる。
//   相手を入れ替えるたびに、前の相手の材質（型の部品 kumi・kumi_line、映り込みの代役 native_mirror など）を捨てて program が消え、
//   次の相手が同じ shader を一から組み直していた（登場のコマで 0.15〜0.7 秒、CPU×1 の swiftshader。iPhone では組み立ての重さ）。
//   直し：その program を使う最後の材質を dispose する時だけ、その材質を捨てずに 1 つ取っておく（program の鍵ごとに 1 つ）。次の相手の同じ材質は同じ program を使い回す。
//   取っておく材質は何も書き換えない（捨てた後にまた描かれても、前と同じ絵になる）。絵の GPU 側は各所の texture.dispose で前と同じく手放す。抱える数は program の鍵の数まで（L.progKeep.n）。
//   画は変わらない（同じ shader・同じ program）。?perf2=0 で前。
// コマの頭の乗り物の作り直し（main.js）。測りの道具（tools/perf_stale.js）が window.__pf2top で差し替える
const TOPR = /[?&]top=ride\b/.test(location.search);   // 測り用：コマの頭で乗り物の行列だけを作る（docs/127 §8.14）
export const topRide = (ride) => { const H = window.__pf2top; if (H) { H(ride); return; } if (TOPR) ride.updateWorldMatrix(false, false); else ride.updateMatrixWorld(true); };
export function keepPrograms(THREE, renderer) {
  if (!PF2) return null;
  const keep = new Map(), K = { n: 0, kept: keep };
  const d0 = THREE.Material.prototype.dispose;
  THREE.Material.prototype.dispose = function () {
    try {
      const pr = renderer.properties.get(this), p = pr && pr.currentProgram;
      if (p && keep.get(p.cacheKey) === this) return;   // 取っておいた材質が 2 回目に dispose された（同じ材質を 2 度捨てる所がある）
      if (p && p.usedTimes === 1 && p.cacheKey && !keep.has(p.cacheKey)) {
        keep.set(p.cacheKey, this); K.n++; return;
      }
    } catch (e) { /* 取っておけない時は前と同じく捨てる */ }
    return d0.call(this);
  };
  return K;
}

// 題名・章の札の間に shader を 1 つずつ先に組む（docs/127 §8.5）。
//   P1（docs/121 A-17）の先組みは、並列の組み立て（KHR_parallel_shader_compile）がある端末だけ。無い端末では、効果（火花・弧・光）の shader を
//   最初の戦いの最初の打ち合いで組んでいた（headless の swiftshader：戦いの中で 10 本前後）。
//   直し：並列が無い端末でも、題名の間に、まだ program の無い材質を持つ物を 30ms おきに 1 つずつ renderer.compile する（描かない＝画は変わらない）。
//   組む時は遊びの描き先（post の sceneRT）を当てる（program の鍵が遊びで描く時と同じになる）。題名を出ると止める（残りは前と同じく使う時に組む）。
const WARMV = !/[?&]warmv=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // §8.29：隠れている物も先に組む。?warmv=0 で前
export const WARME = !/[?&]warme=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // §8.29：頁ができた所で先の組み立てを始める。?warme=0 で前
const WARMB = (() => { const m = typeof location !== 'undefined' && /[?&]warmb=(\d+(?:\.\d+)?)/.exec(location.search); return m ? +m[1] : 4; })();
const WARMN = !/[?&]warmn=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // §8.29：夜の区画の材質を先に組む。?warmn=0 で前
const WARM1 = !/[?&]warm1=0\b/.test(typeof location !== 'undefined' ? location.search : '');
export function warmSpread({ renderer, scene, camera, rt, live, first, rescan, variants }) {
  if (!PF2) return null;
  const todo = [], seen = new Set();
  const under = (o, F) => { for (let x = o; x; x = x.parent) if (F.includes(x)) return true; return false; };
  // 組んでいない材質を持つ物を集める（1 つの材質は 1 度だけ）。§8.25：始めの画に出る物（最初の相手の体と型の部品）を先に。?warm1=0 で前の順
  const scan = () => { const add = []; scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m && !seen.has(m)) { seen.add(m); if (!renderer.properties.get(m).currentProgram) { add.push(o); break; } } });
    const F = WARM1 && first ? first().filter(Boolean) : []; let a = [], b = add; if (F.length) { a = add.filter((o) => under(o, F)); b = add.filter((o) => !a.includes(o)); }
    if (rescan) { const sk = b.filter((o) => o.isSkinnedMesh); if (sk.length) { b = b.filter((o) => !o.isSkinnedMesh); a = a.concat(sk); } }   // §8.29：人物（骨つきの形）は効果より先に（走りの始めに隠れていた人物が出て、そこで組んでいた）
    todo.splice(i, 0, ...a); todo.push(...b); W.n = todo.length; W.first += a.length; return add.length; };
  let i = 0, lastScan = performance.now(); const W = { at: Math.round(performance.now()), n: 0, done: 0, ms: 0, stop: '', first: 0, scans: 0 };
  scan();
  // §8.29（variants）：後で材質の定義が替わる物（夜の区画の NIGHT）は、替わった形の写しの材質で先に組む。写しは描かず、本物の材質は触らない。
  //   three の program は鍵（シェーダと定義）で使い回すので、本物が切り替わった時は組んだ物を拾う。写しは捨てない（捨てると program も捨てられる）
  if (WARMN && variants) { const vs = variants(); W.variants = vs.length; todo.push(...vs.map((v) => ({ v }))); W.n = todo.length; }
  // §8.29（rescan）：頁ができた所で始め、組む物が尽きたら 0.5 秒おきに見直す（後から入る最初の相手・効果も拾う）。相手を待たずに始めるため。?warme=0 で前（相手ができてから 1 度だけ集める）
  const step = () => {
    if (!live()) { W.stop = 'left'; return; }
    if (i >= todo.length) { if (!rescan) { W.stop = 'end'; return; } W.stop = 'idle'; W.scans++; scan(); setTimeout(step, i >= todo.length ? 500 : 30); return; }
    W.stop = ''; const s0 = performance.now(); if (rescan && s0 - lastScan > 250) { lastScan = s0; W.scans++; scan(); }   // §8.29：後から入る人物を早く拾う（0.25 秒おきに見直す。新しい人物は列の頭へ）
    let k = 0; do { const it = todo[i++];
    if (it.v) { const [o, m0, c] = it.v, sv = o.material, t0 = performance.now(), prev = renderer.getRenderTarget(), hv = !o.visible, n0 = renderer.info.programs.length; o.material = Array.isArray(sv) ? sv.map((x) => (x === m0 ? c : x)) : c; if (hv) o.visible = true;
      try { renderer.setRenderTarget(rt); renderer.compile(o, camera, scene); } catch (e) { /* 組めない物は使う時に組む */ } o.material = sv; if (hv) o.visible = false; renderer.setRenderTarget(prev); W.vdone = (W.vdone || 0) + 1; W.mk = (W.mk || 0) + renderer.info.programs.length - n0; W.ms += performance.now() - t0; continue; }
    const o = it, ms = Array.isArray(o.material) ? o.material : [o.material], n0 = renderer.info.programs.length;
    if (ms.some((m) => m && !renderer.properties.get(m).currentProgram)) { const t0 = performance.now(), prev = renderer.getRenderTarget(); const hv = WARMV && !o.visible; if (hv) o.visible = true;   /* §8.29：renderer.compile は見えている物だけ組む（traverseVisible）。隠れている効果（剣筋・火花・影）は組まれず、始まりで初めて組んでいた。同じ流れの中で戻す（描かないので画は変わらない） */
      try { renderer.setRenderTarget(rt); renderer.compile(o, camera, scene); } catch (e) { /* 組めない物は使う時に組む（前と同じ） */ } if (hv) o.visible = false; renderer.setRenderTarget(prev); W.done++; W.mk = (W.mk || 0) + renderer.info.programs.length - n0; W.ms += performance.now() - t0; }
    } while (WARMB > 0 && i < todo.length && performance.now() - s0 < WARMB && ++k < 8);   // §8.29：1 度に WARMB ms まで（多くて 8 個）続けて組む（時計を止める確かめ＝perf_same の DET でも抜ける。1 つずつだと、読み込みの仕事に押されて 1 秒に 3〜5 個しか進まない）。?warmb=0 で 1 つずつ
    setTimeout(step, 30); };
  setTimeout(step, 30);
  return W;
}

// 先に作る物（docs/127 §8.5）が Math.random を引かないように（three は物を作るたびに uuid のために Math.random を引く）。
//   引くと遊びの乱数の並び（舞う粒など）がずれ、前と後の画素の比べが乱数の違いで食い違う。作る間だけ自前の乱数に替える（uuid の重なりは起きない）。
let qs = (Date.now() ^ 0x9e3779b9) >>> 0;
export const quietRandom = (f) => { const r0 = Math.random; Math.random = () => { qs ^= qs << 13; qs >>>= 0; qs ^= qs >>> 17; qs ^= qs << 5; qs >>>= 0; return qs / 4294967296; }; try { return f(); } finally { Math.random = r0; } };
// 骨つきの形の外接球（docs/127 §8.12）。three は初めて見えた時に、全部の頂点へ骨の変形を掛けて 1 度だけ作る（S5 の囲みで 1 コマ 1.3 秒、CPU×4）。
//   重さの大半は、頂点ごと・影響ごとに「骨の行列×骨の逆の行列」（64 回の掛け算）を作り直す所。骨ごとに 1 度だけ、three の同じ関数で作って使い回す。
//   ほかの計算（頂点の読み・形の変わり・bindMatrix・足し・bindMatrixInverse・球を広げる）は three の関数をそのまま同じ順で呼ぶ＝作る球は前とビット単位で同じ（作る時も同じ）
// 骨の重みの正規化（docs/127 §8.37）：GLTF の展開が骨つきの形ごとに呼ぶ SkinnedMesh.normalizeSkinWeights を、重みが普通の Float32 の配列
//   （正規化なし・itemSize 4・間引きなし）の時だけ配列を直に読み書きする形に。計算の順と型は three の元（4 つの絶対値の和で割る・1/0 なら (1,0,0,0)・Float32 へ入れる）
//   と同じ＝結果はビット単位で同じ。ほかの形は元の関数。?fsn=0 で前
export function fastSkinNormalize(THREE) {
  const SM = THREE.SkinnedMesh.prototype, orig = SM.normalizeSkinWeights;
  if (!PF2 || (typeof location !== 'undefined' && /[?&]fsn=0\b/.test(location.search))) return;
  SM.normalizeSkinWeights = function () {
    const sw = this.geometry && this.geometry.attributes.skinWeight;
    if (!sw || sw.isInterleavedBufferAttribute || sw.normalized || sw.itemSize !== 4 || !(sw.array instanceof Float32Array)) return orig.call(this);
    const a = sw.array;
    for (let i = 0, l = sw.count; i < l; i++) { const k = i * 4; let x = a[k], y = a[k + 1], z = a[k + 2], w = a[k + 3]; const scale = 1.0 / (Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(w));
      if (scale !== Infinity) { x *= scale; y *= scale; z *= scale; w *= scale; } else { x = 1; y = 0; z = 0; w = 0; }
      a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = w; } };
}
export function fastSkinSphere(THREE) {
  const SM = THREE.SkinnedMesh.prototype, orig = SM.computeBoundingSphere, getPos = THREE.Mesh.prototype.getVertexPosition;
  const v = new THREE.Vector3(), base = new THREE.Vector4(), t4 = new THREE.Vector4(), si = new THREE.Vector4(), sw = new THREE.Vector4();
  SM.computeBoundingSphere = function () {
    const g = this.geometry, sk = this.skeleton, A = g.attributes;
    if (!PF2 || !sk || !A.skinIndex || !A.skinWeight || window.__pf2sphere === 0 || this.getVertexPosition !== SM.getVertexPosition || this.applyBoneTransform !== SM.applyBoneTransform) return orig.call(this);   // 頂点の読み方を替えた形は前のまま
    if (this.boundingSphere === null) this.boundingSphere = new THREE.Sphere();
    const S = this.boundingSphere, P = g.getAttribute('position'), M = [];
    S.makeEmpty();
    if (!g.morphAttributes.position || !this.morphTargetInfluences) {   // 形の変わりが無い形：three の各関数の中身を、同じ式・同じ順で書き下す（倍精度の計算は順が同じなら同じ値）
      const bm = this.bindMatrix.elements, bi = this.bindMatrixInverse.elements, I = A.skinIndex, W = A.skinWeight, c = S.center; let cx = c.x, cy = c.y, cz = c.z, r = S.radius;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        const bx = bm[0] * x + bm[4] * y + bm[8] * z + bm[12] * 1, by = bm[1] * x + bm[5] * y + bm[9] * z + bm[13] * 1, bz = bm[2] * x + bm[6] * y + bm[10] * z + bm[14] * 1, bw = bm[3] * x + bm[7] * y + bm[11] * z + bm[15] * 1;
        let tx = 0, ty = 0, tz = 0;
        for (let k = 0; k < 4; k++) { const w = k === 0 ? W.getX(i) : k === 1 ? W.getY(i) : k === 2 ? W.getZ(i) : W.getW(i); if (w !== 0) { const b = k === 0 ? I.getX(i) : k === 1 ? I.getY(i) : k === 2 ? I.getZ(i) : I.getW(i);
          const e = (M[b] || (M[b] = new THREE.Matrix4().multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]))).elements;
          tx += (e[0] * bx + e[4] * by + e[8] * bz + e[12] * bw) * w; ty += (e[1] * bx + e[5] * by + e[9] * bz + e[13] * bw) * w; tz += (e[2] * bx + e[6] * by + e[10] * bz + e[14] * bw) * w; } }
        const q = 1 / (bi[3] * tx + bi[7] * ty + bi[11] * tz + bi[15]), px = (bi[0] * tx + bi[4] * ty + bi[8] * tz + bi[12]) * q, py = (bi[1] * tx + bi[5] * ty + bi[9] * tz + bi[13]) * q, pz = (bi[2] * tx + bi[6] * ty + bi[10] * tz + bi[14]) * q;
        if (r < 0) { cx = px; cy = py; cz = pz; r = 0; continue; }
        const dx = px - cx, dy = py - cy, dz = pz - cz, l2 = dx * dx + dy * dy + dz * dz;
        if (l2 > r * r) { const l = Math.sqrt(l2), d = (l - r) * 0.5, f = d / l; cx += dx * f; cy += dy * f; cz += dz * f; r += d; }
      }
      c.set(cx, cy, cz); S.radius = r; return;
    }
    for (let i = 0; i < P.count; i++) {
      getPos.call(this, i, v);
      si.fromBufferAttribute(A.skinIndex, i); sw.fromBufferAttribute(A.skinWeight, i);
      base.set(v.x, v.y, v.z, 1); v.set(0, 0, 0); base.applyMatrix4(this.bindMatrix);
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(k); if (w !== 0) { const b = si.getComponent(k); const m = M[b] || (M[b] = new THREE.Matrix4().multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b])); v.addScaledVector(t4.copy(base).applyMatrix4(m), w); } }
      v.applyMatrix4(this.bindMatrixInverse); S.expandByPoint(v);
    }
  };
  SM.computeBoundingSphere.orig = orig;
  // 骨つきの形の箱（docs/127 §8.15）。present.js の立ち位置の箱（Box3.setFromObject）が初めて人物を囲む時、three は全部の頂点へ骨の変形を掛けて 1 度だけ作る（S1〜S3 の「初めて見える人物」の 250〜535ms のコマ、CPU×1）。
  //   球と同じく、骨ごとの行列だけを使い回し、ほかは three と同じ式・同じ順。箱を広げるのは Math.min / Math.max なので同じ箱になる
  const origBox = SM.computeBoundingBox;
  SM.computeBoundingBox = function () {
    const g = this.geometry, sk = this.skeleton, A = g.attributes;
    if (!PF2 || !sk || !A.skinIndex || !A.skinWeight || window.__pf2sphere === 0 || this.getVertexPosition !== SM.getVertexPosition || this.applyBoneTransform !== SM.applyBoneTransform) return origBox.call(this);
    if (this.boundingBox === null) this.boundingBox = new THREE.Box3();
    const B = this.boundingBox, P = g.getAttribute('position'), M = [];
    B.makeEmpty();
    if (g.morphAttributes.position && this.morphTargetInfluences) {   // 形の変わりがある形（VRM の顔など）：球の同じ所と同じく three の関数を同じ順で、骨の行列だけ使い回す
      for (let i = 0; i < P.count; i++) {
        getPos.call(this, i, v);
        si.fromBufferAttribute(A.skinIndex, i); sw.fromBufferAttribute(A.skinWeight, i);
        base.set(v.x, v.y, v.z, 1); v.set(0, 0, 0); base.applyMatrix4(this.bindMatrix);
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(k); if (w !== 0) { const b = si.getComponent(k); const m = M[b] || (M[b] = new THREE.Matrix4().multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b])); v.addScaledVector(t4.copy(base).applyMatrix4(m), w); } }
        v.applyMatrix4(this.bindMatrixInverse); B.expandByPoint(v);
      }
      return;
    }
    const bm = this.bindMatrix.elements, bi = this.bindMatrixInverse.elements, I = A.skinIndex, W = A.skinWeight;
    let x0 = B.min.x, y0 = B.min.y, z0 = B.min.z, x1 = B.max.x, y1 = B.max.y, z1 = B.max.z;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const bx = bm[0] * x + bm[4] * y + bm[8] * z + bm[12] * 1, by = bm[1] * x + bm[5] * y + bm[9] * z + bm[13] * 1, bz = bm[2] * x + bm[6] * y + bm[10] * z + bm[14] * 1, bw = bm[3] * x + bm[7] * y + bm[11] * z + bm[15] * 1;
      let tx = 0, ty = 0, tz = 0;
      for (let k = 0; k < 4; k++) { const w = k === 0 ? W.getX(i) : k === 1 ? W.getY(i) : k === 2 ? W.getZ(i) : W.getW(i); if (w !== 0) { const b = k === 0 ? I.getX(i) : k === 1 ? I.getY(i) : k === 2 ? I.getZ(i) : I.getW(i);
        const e = (M[b] || (M[b] = new THREE.Matrix4().multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]))).elements;
        tx += (e[0] * bx + e[4] * by + e[8] * bz + e[12] * bw) * w; ty += (e[1] * bx + e[5] * by + e[9] * bz + e[13] * bw) * w; tz += (e[2] * bx + e[6] * by + e[10] * bz + e[14] * bw) * w; } }
      const q = 1 / (bi[3] * tx + bi[7] * ty + bi[11] * tz + bi[15]), px = (bi[0] * tx + bi[4] * ty + bi[8] * tz + bi[12]) * q, py = (bi[1] * tx + bi[5] * ty + bi[9] * tz + bi[13]) * q, pz = (bi[2] * tx + bi[6] * ty + bi[10] * tz + bi[14]) * q;
      x0 = Math.min(x0, px); y0 = Math.min(y0, py); z0 = Math.min(z0, pz); x1 = Math.max(x1, px); y1 = Math.max(y1, py); z1 = Math.max(z1, pz);
    }
    B.min.set(x0, y0, z0); B.max.set(x1, y1, z1);
  };
  SM.computeBoundingBox.orig = origBox;
}
// 人物を作るたびに VRM の埋めた絵を解き直さない（docs/127 §8.17・§8.18）。GLTFLoader は 1 回の読み込みの中では同じ絵を 1 度だけ解くが（sourceCache）、
//   相手を作るたびに読み込み直すので、同じ VRM の同じ絵（PNG 13・JPEG 8 枚）を毎回 Blob → createImageBitmap で解いていた。
//   絵の bytes（2 通りの FNV の指紋と長さ）と型・解きの設定ごとに、解いた直後の Texture の写し（誰も触る前）を持ち、次からはその写しを返す＝
//   three 自身の sourceCache と同じ形（texture.clone()、画は同じ ImageBitmap を共有）。KTX2 と uri の絵は前のまま。?imgc=0 で前
const IMGC = PF2 && !/[?&]imgc=0\b/.test(location.search), IMG = new Map(); export const imgStat = window.__kzImg = { hit: 0, miss: 0, n: 0, MB: 0 };
const fnv2 = (u8) => { let a = 0x811c9dc5, b = 0x01000193 ^ 0x5bd1e995; for (let i = 0; i < u8.length; i++) { const x = u8[i]; a = Math.imul(a ^ x, 16777619); b = Math.imul(b ^ x, 0x01000193) + i | 0; } return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36); };
export function imgReuse(parser) {
  if (IMGC && !parser.__kzImg) { parser.__kzImg = true; const orig = parser.loadImageSource;
    parser.loadImageSource = function (si, loader) {
      const def = this.json.images[si];
      if (this.sourceCache[si] !== undefined || def.bufferView === undefined || !loader || loader.isKTX2Loader === true) return orig.call(this, si, loader);
      const promise = this.getDependency('bufferView', def.bufferView).then((bv) => {
        const key = (def.mimeType || '') + '|' + (loader.isImageBitmapLoader ? 'ib' + JSON.stringify(loader.options || {}) : 'tx') + '|' + bv.byteLength + '|' + fnv2(new Uint8Array(bv));
        let c = IMG.get(key);
        if (!c) { imgStat.miss++; delete this.sourceCache[si]; const first = orig.call(this, si, loader); c = first.then((t) => { const im = t.image; if (im && im.width) { imgStat.n++; imgStat.MB = +(imgStat.MB + im.width * im.height * 4 / 1e6).toFixed(2); } return t.clone(); }); IMG.set(key, c); c.catch(() => IMG.delete(key)); return first; }
        imgStat.hit++; return c.then((t) => { const x = t.clone(); x.userData = {}; if (def.extras && typeof def.extras === 'object') Object.assign(x.userData, def.extras); x.userData.mimeType = def.mimeType; return x; });
      });
      this.sourceCache[si] = promise; return promise; };
  }
  return { name: 'KZ_img_reuse' };
}
