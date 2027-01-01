// 鋼が日を返す一筋（docs/94 §45）：弾ける瞬間・矢を放つ前に、刃の縁を根もとから先へ細い線が一度だけ走って消える（.1 秒）。にじみも玉も無い
//  光るのは、形に刃と鋼の在る得物だけ。木の棒・拳・岩・骨・塩は光らない（構えの形だけで見せる）
import { THREE } from './engine.js';
const V3 = THREE.Vector3, IRO = [3.4, 3.4, 3.3], T9 = .10, A = new V3(), B = new V3(), v = new V3();
/** 形 g に、刃の始まる高さ（長さの割合）を書いておく。材の印（am）を持たない得物だけ */
export const haTuke = (g, lo) => { if (g) g.userData.ha0 = lo; };
/** 刃の両端 [根もと, 先]（得物の座標）。刃が無ければ null。形ごとに一度だけ調べる */
export function haOf(g) {
  const u = g.userData; if (u.ha9 !== undefined) return u.ha9; const p = g.attributes.position, am = g.attributes.am, L = []; u.ha9 = null; if (!p) return null;
  let Y = 0; for (let i = 0; i < p.count; i++) Y = Math.max(Y, p.getY(i)); if (am && am.normalized) { for (let i = 0; i < p.count; i++) { const b = Math.round(am.getX(i) * 255), k = b & 15; if (p.getY(i) > Math.max(.08, Y * .2) /* 鍔と柄は刃でない */ && (k < 3 || k === 12) && ((b >> 4) === 3 || am.getY(i) > .5)) L.push(i); } }   // 材 0 鋼 1 鉄 2・12 真鍮、柄 3 研いだ面、y 縁
  else if (u.ha0 !== undefined) { for (let i = 0; i < p.count; i++) if (p.getY(i) > Y * u.ha0) L.push(i); }
  if (L.length < 3) return null; let X = 0, x9 = 0, y9 = 0; for (const i of L) { const q = Math.abs(p.getX(i)); if (q > X) { X = q; x9 = Math.sign(p.getX(i)); y9 = p.getY(i); } }
  const E = X > .10 && y9 > Y * .5 ? L.filter(i => p.getX(i) * x9 > X * .8) : L; /* 斧・鎌のように横へ張り出す物は、張り出した縁だけ */ let a = E[0], b = E[0]; for (const i of E) { if (p.getY(i) < p.getY(a)) a = i; if (p.getY(i) > p.getY(b)) b = i; }
  const q = [new V3().fromBufferAttribute(p, a), new V3().fromBufferAttribute(p, b)]; return u.ha9 = q[0].distanceTo(q[1]) > .05 ? q : null;
}
let K = null;
/** f の得物の刃を走らせる。刃が無ければ何もせず false。KZ は飛ぶ筋の置き場（kizu.js） */
export function hirameki(f, KZ) { const w = f.body?.weapon, h = w?.visible !== false && w?.geometry && haOf(w.geometry); if (!h || !KZ) return false; if (K) kesu(); K = { f, w, h, KZ, t: 0, q: KZ.add(f.pos, v.set(0, 0, 0), 4, .0055, IRO, .2, { g: 0, d: 0 }) }; okuru(0); return true; }
const kesu = () => { if (K.q.c === IRO) K.q.al = 0; K = null; };
/** 毎コマ。体の姿を決めた後に呼ぶ（構えの上書きの後の、描かれる得物に付ける） */
export function okuru(dt) {
  if (!K) return; K.t += dt; const { f, w, h, q } = K, u = K.t / T9; if (u > 1 || f.dead || q.c !== IRO /* 使い回された */) return kesu(); w.updateWorldMatrix(true, false); A.copy(h[0]).applyMatrix4(w.matrixWorld); B.copy(h[1]).applyMatrix4(w.matrixWorld);
  const a = Math.max(0, u * 1.45 - .45), b = Math.min(1, u * 1.45 + .05), c = K.KZ.R?.cam; v.subVectors(B, A); q.x = A.x + v.x * (a + b) / 2; q.y = A.y + v.y * (a + b) / 2; q.z = A.z + v.z * (a + b) / 2; v.multiplyScalar(b - a);
  if (c) { q.r = Math.max(.0045, c.position.distanceTo(q) * Math.tan(c.fov * Math.PI / 360) * .0060); /* 画の上で太さ約 2.3 点（高さ 390 の画で）。遠くても近くても、細い一筋のまま見える */ A.copy(c.position).sub(q).normalize(); v.addScaledVector(A, -v.dot(A)); const l = v.length(), m = q.r * 9; if (l < m) { if (l < m * .2) v.y += m * .3; v.addScaledVector(A, -v.dot(A)).setLength(m); } } /* 刃が手前を向いた時（番えた矢など）も、点に潰さず短い筋のまま */
  q.u = v.x; q.v = v.y; q.w = v.z; q.l = q.L; q.al = 1;
}
