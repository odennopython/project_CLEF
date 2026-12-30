// 描く回数を減らす（溺れ都の中だけ）。見た目は変えない：①カメラに入らない一枚物（灯りの柱・熱の揺らぎ。本体は画に入るかを見ずに毎コマ描く）を外す ②同じ種類の置物が細かさ違いで分かれている時、数の少ない方を、すぐ上の細かさへまとめる（手前の物ほど細かい、の順は崩れない）
import { THREE } from '../engine.js';
const S9 = new THREE.Sphere(), F9 = new THREE.Frustum(), M9 = new THREE.Matrix4(), TRI = 70000; // TRI：まとめて増えてよい三角の数（一種類ごと）
const kazu = L => { let n = 0; for (const b of L) n += b.end - b.a; return n; }, tri = g => (g?.index?.count ?? g?.attributes.position?.count ?? 0) / 3;
export class Herasu {
  constructor(W, R, on) { this.W = W; this.R = R; this.on = on; this.O = []; this.K = []; this.n = 0; }
  /** 置物の束（world.js の Pool）の組み立てを包む。並びは毎コマ作り直されるので、まとめても残らない */
  tsutsumu() {
    const pr = Object.getPrototypeOf(this.W.pools[0]), f = pr.flush, me = this; if (pr.herasu) return; pr.herasu = 1;
    pr.flush = function (i, A) { if (!i && me.on() && this.G) { const L = this.L, S = this.S, G = this.G, awase = (a, b) => { const n = L[b].length && L[a].length ? kazu(L[b]) : 0; if (!n || n * (tri(G[a]) - tri(G[b])) > TRI) return; L[a] = L[a].concat(L[b]); L[b] = []; if (b < 2) { S[a] = S[a].concat(S[b]); S[b] = []; } }; awase(0, 1); for (let b = 4; b > 1; b--) for (let a = b - 1; a >= 0; a--) if (L[a].length) { awase(a, b); break; } } return f.call(this, i, A); };
  }
  /** 描く直前。前のコマで外した物を戻してから選び直す */
  miru(c) {
    for (const [o, m] of this.O) o.layers.mask = m; this.O.length = 0; if (!this.on()) return;
    if (this.n++ % 40 === 0) this.K = this.R.scene.children.filter(o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.frustumCulled && !o.castShadow && !o.children.length && o.material.isShaderMaterial && !o.geometry.isInstancedBufferGeometry && o.position.lengthSq() > 1);
    F9.setFromProjectionMatrix(M9.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    for (const o of this.K) { if (!o.visible || !o.layers.mask) continue; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const s = o.scale, r = (g.boundingSphere.center.length() + g.boundingSphere.radius) * Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)); if (!(r < 120)) continue; S9.center.copy(o.position); S9.radius = r * 1.6 + 6; if (!F9.intersectsSphere(S9)) { this.O.push([o, o.layers.mask]); o.layers.mask = 0; } }
  }
}
