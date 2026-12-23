// 遠くで使う粗い形を、主スレッドを止めずに作る。頂点はそのまま使い、添字だけを減らす（meshoptimizer、MIT）
// 段1＝誤差3.5cm、段2＝10cm、段3＝30cm（小さい部品は大きさに合わせてもっと細かく）。細い枝や蔓（thin）は、消えないように枚数の下限を決める
import { MeshoptSimplifier as S } from '../vendor/meshopt_simplifier.js';
onmessage = async ({ data: { id, P, N, I, thin } }) => {
  try {
    await S.ready; const A = new Float32Array(P.length), J = new Uint32Array(I), out = []; for (let i = 0, n = P.length / 3; i < n; i++) for (let c = 0; c < 3; c++) A[i * 3 + c] = N[i * 4 + c] / 127;
    let R = 0; for (let i = 0; i < P.length; i += 3) R = Math.max(R, Math.hypot(P[i], P[i + 1], P[i + 2])); const E = [Math.min(.035, R * .016), Math.min(.1, R * .026), Math.min(.3, R * .05)], T = thin ? [3000, 1100, 420] : [0, 0, 0]; let last = J;
    for (let k = 0; k < 3; k++) { let [q] = S.simplifyWithAttributes(J, P, 3, A, 3, [E[k] * .5, E[k] * .5, E[k] * .5], null, Math.min(T[k] * 3, J.length), thin ? 1 : E[k], thin ? ['ErrorAbsolute', 'Permissive'] : ['ErrorAbsolute', 'Prune', 'Permissive']); if (q.length < 36) q = last; if (q.length > last.length * .85) q = last; last = q; out.push(new Uint16Array(q)); }
    postMessage({ id, out }, out.map(o => o.buffer));
  } catch (e) { postMessage({ id, err: String(e?.message ?? e) }); }
};
