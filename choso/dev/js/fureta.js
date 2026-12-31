// 見えた通りに当てる（docs/89 §4）：敵の当たりには太さ（rad）があり、細い手や角では、見える形が 30〜45cm 離れたまま打たれていた。
// 太さの分だけで届いた時に、その瞬間に見えている形（体と得物の頂点を間引いた物）が主人公の体から 18cm 以内に来ているかを確かめる。届くまでは当てず、振りの終わりまで待つ
import { THREE } from './engine.js';
export const HOSO = .35, SUKI = .18, KARADA = .22, OKISA = f => Math.max(1, (f.h ?? 1.8) / 1.8); // OKISA：背の高い敵ほど、腕も得物も太い。人の寸法のままだと、4m の得物の当たりを消していた（docs/89 §9）
// 線だけで当たる距離（体の芯から）、許すすき間、主人公の体の太さ
const v = new THREE.Vector3();
const ten = (b, o) => { const k = b.weapon?.uuid ?? '', c = b.ten9; if (c && c.k === k) return c; const L = []; let n = 0; b.root.traverse(m => { const A = m.isMesh && m.geometry?.attributes?.position; if (!A) return; const st = Math.max(1, A.count / ((m.isSkinnedMesh ? 700 : 160) * o) | 0); L.push([m, A, st]); n += A.count / st; }); return b.ten9 = { k, L, n }; };
/** 敵 f の見える形が、主人公 P に触れて見えるか。形の点が取れない敵（板だけの虫など）は、今まで通り当てる */
export function fureta(f, P) {
  const c = f.body?.root?.traverse ? ten(f.body, OKISA(f)) : null; if (!c || c.n < 60) return true; const y0 = P.pos.y + .15, y1 = P.pos.y + (P.h ?? 1.8) - .2, q = (KARADA + SUKI * OKISA(f)) ** 2;
  for (const [m, A0, s0] of c.L) { if (!m.visible) continue; const A = m.geometry?.attributes?.position, st = A === A0 ? s0 : Math.max(1, s0 * (A?.count ?? 0) / Math.max(1, A0.count) | 0); /* 遠い形へ替わると点の数が減る。覚えた数のまま読むと、無い点を読んで落ちる */ if (!A?.array?.length) continue; for (let i = 0; i < A.count; i += st) { if (m.isSkinnedMesh) m.getVertexPosition(i, v); else v.fromBufferAttribute(A, i); v.applyMatrix4(m.matrixWorld); const dx = v.x - P.pos.x, dz = v.z - P.pos.z, d = dx * dx + dz * dz; if (d < q && d + (v.y - Math.min(y1, Math.max(y0, v.y))) ** 2 < q) return true; } }
  return false;
}
