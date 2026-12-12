// 遊びの最中の毎コマの軽さ（PF、docs/150）。?perf2=0 で前の動き。
export const PF2 = !/[?&]perf2=0\b/.test(location.search);
// 乗り物（ride）の行列だけを作り直す（docs/150 §3.1）。
//   前は ride.updateMatrixWorld() で、乗り物の下の全部（主人公・相手の骨など約 550）を 1 コマに 4 回（main.js の頭・present.js の影の板・cam.js・描く時）作り直していた。present.js の影の板の所の 1 回は要る（置いた後の人物の行列を、髪のばね（VRM）が読む）。main.js の頭の 1 回も要る（効果の粒が骨の行列を読む）。
//   呼ぶ所（cam.js のカメラの置き場）が使うのは ride.matrixWorld だけで、ride の位置はコマの頭（main.js）でしか動かない。下の物の行列は描く時に three が作り直す。
//   確かめ（tools/perf_same.js）：前と後で、遊びの状態・カメラ・見えている全部の物の行列・描いた画の全画素が、コマごとに一致する。
export const rideOnly = (ride) => { const C = window.__pf2chk; if (C) { C(ride); return; } if (PF2) ride.updateWorldMatrix(false, false); else ride.updateMatrixWorld(true); };

// program を捨てない（docs/150 §3.2）。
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
