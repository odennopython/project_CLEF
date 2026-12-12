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
export function warmSpread({ renderer, scene, camera, rt, live }) {
  if (!PF2) return null;
  const todo = [], seen = new Set();
  scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && !seen.has(m)) { seen.add(m); if (!renderer.properties.get(m).currentProgram) { todo.push(o); break; } } });
  const W = { n: todo.length, done: 0, ms: 0, stop: '' }; let i = 0;
  const step = () => {
    if (i >= todo.length) { W.stop = 'end'; return; } if (!live()) { W.stop = 'left'; return; }
    const o = todo[i++], ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some((m) => m && !renderer.properties.get(m).currentProgram)) { const t0 = performance.now(), prev = renderer.getRenderTarget(); try { renderer.setRenderTarget(rt); renderer.compile(o, camera, scene); } catch (e) { /* 組めない物は使う時に組む（前と同じ） */ } renderer.setRenderTarget(prev); W.done++; W.ms += performance.now() - t0; }
    setTimeout(step, 30); };
  setTimeout(step, 30);
  return W;
}

// 先に作る物（docs/127 §8.5）が Math.random を引かないように（three は物を作るたびに uuid のために Math.random を引く）。
//   引くと遊びの乱数の並び（舞う粒など）がずれ、前と後の画素の比べが乱数の違いで食い違う。作る間だけ自前の乱数に替える（uuid の重なりは起きない）。
let qs = (Date.now() ^ 0x9e3779b9) >>> 0;
export const quietRandom = (f) => { const r0 = Math.random; Math.random = () => { qs ^= qs << 13; qs >>>= 0; qs ^= qs >>> 17; qs ^= qs << 5; qs >>>= 0; return qs / 4294967296; }; try { return f(); } finally { Math.random = r0; } };
