// 焼けた草の地図：1.5m の升を 96×96、輪のように使い回す。草の点の式（flora.js）がここを読み、焼けた株を縮めて黒くする
import * as THREE from 'three';
export const N = 96, CELL = 1.5, D = new Uint8Array(N * N), T = new THREE.DataTexture(D, N, N, THREE.RedFormat, THREE.UnsignedByteType); T.magFilter = T.minFilter = THREE.NearestFilter; T.needsUpdate = true;
const m = i => ((i % N) + N) % N;
export const put = (i, j, v) => { const k = m(j) * N + m(i), q = Math.round(255 * v); if (D[k] !== q) { D[k] = q; T.needsUpdate = true; } };
export const uYk = { value: T };
