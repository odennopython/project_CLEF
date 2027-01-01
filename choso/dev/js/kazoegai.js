// 死者数えのヤゾフの得物「数え櫂」：流れて来た棺の板を割って、竿の先に縛った大きな櫂。一人数えるごとに釘を一本打つ。首には名札の束
//  前は鐘を吊った曲がり竿（props.py の staff。修道士と共用）で、横なぎの正面に金の玉が三つ並び、伏せた審査の二人ともが嫌な物の名を挙げた（docs/83）。
//  新しい絵は焼かない。持ち物の一枚絵（foeprops）の部品だけを組み替える。全長・握り・当たりの長さは前の竿と同じ
import * as THREE from 'three';
let KG = null; const V = THREE.Vector3, M4 = THREE.Matrix4, E3 = THREE.Euler, Q = THREE.Quaternion;
/** 形 g の、つながった固まりのうち yes(囲み) の物だけの番号 */
function kata(g, yes) {
  const p = g.attributes.position, I = g.index.array, n = p.count, o = new Int32Array(n).map((_, i) => i), f = i => { while (o[i] !== i) i = o[i] = o[o[i]]; return i; }, K = new Map();
  for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 5e3)).join(); const j = K.get(k); j === undefined ? K.set(k, i) : o[f(i)] = f(j); } /* 絵の継ぎ目で割れた点をつなぐ */
  for (let i = 0; i < I.length; i += 3) { o[f(I[i])] = f(I[i + 1]); o[f(I[i + 1])] = f(I[i + 2]); }
  const B = new Map(), v = new V(); for (let i = 0; i < n; i++) { const r = f(i); let b = B.get(r); if (!b) B.set(r, b = new THREE.Box3()); b.expandByPoint(v.fromBufferAttribute(p, i)); } for (const b of B.values()) b.ok = yes(b); return [...I].filter((_, i) => B.get(f(I[i - i % 3])).ok);
}
export function kazoegai(G) {
  if (KG) return KG; const P = [], N = [], U = [], I = [], a = new V(), b = new V(), put = (g, ix, m, mage) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, W = new Map(), q = new THREE.Matrix3().getNormalMatrix(m); for (const i of ix) { let j = W.get(i); if (j === undefined) { W.set(i, j = P.length / 3); a.fromBufferAttribute(p, i); mage?.(a); a.applyMatrix4(m); b.fromBufferAttribute(n, i).applyMatrix3(q).normalize(); P.push(a.x, a.y, a.z); N.push(b.x, b.y, b.z); U.push(u.getX(i), u.getY(i)); } I.push(j); } };
  const mt = (p, e, s) => new M4().compose(new V(...p), new Q().setFromEuler(new E3(...e)), new V(...[s].flat().length > 1 ? s : [s, s, s])), zen = g => [...g.index.array];
  // 竿：鐘と吊り縄を外す。先の曲がりは、板の裏でまっすぐに伸ばして隠す
  const st = G.staff, T = Math.PI * 1.45; put(st, kata(st, k => k.max.y - k.min.y > .09 && k.max.x < .36 && !(k.min.y > .8 && k.max.y < 1.28)), new M4(), v => { if (v.y > 1.0 && v.x > -.03 || v.x > .05) { const w = Math.atan2(v.y - 1.12, .17 - v.x), t = Math.min(1, Math.max(0, (w < -1.6 ? w + 2 * Math.PI : w) / T)), r = Math.hypot(v.x - .17, v.y - 1.12) - (.17 - .045 * t); v.set(-r * .8, 1.06 + t * .16, v.z); } });
  // 刃：棺の板。竿の側は細く、先は割れて斜め。背の取っ手は外す
  const bd = G.board, ji = x => .10 * Math.sin(x * 23) + .07 * Math.sin(x * 51 + 1); put(bd, kata(bd, k => k.min.z > -.062 && !(k.min.y > .55 && k.max.y < .71 && k.min.z > .015)), mt([0, .93, .020], [0, 0, 0], [.62, .50, .85]), v => { const t = (v.y + .7) / 1.4; v.y += Math.max(0, t - .72) * (ji(v.x) * 3.2 + v.x * 1.5); v.x *= .50 + .50 * Math.min(1, t * 1.25); });
  // 数えた釘：板を貫いて、両の面へ不ぞろいに出る
  const L = [[-.10, 1.14, 1], [-.03, 1.19, -1], [.05, 1.15, 1], [.12, 1.21, 1], [-.13, 1.02, -1], [-.05, 1.05, 1], [.03, 1.03, -1], [.11, 1.07, 1], [-.06, .92, 1], [.07, .94, -1]]; L.forEach(([x, y, s], i) => put(G.nail, zen(G.nail), mt([x, y, .02 - s * .03], [s * (1.57 + .30 * Math.sin(i * 2.7)), 0, .30 * Math.sin(i * 4.1)], [1.7, 2.1 + .7 * Math.sin(i * 1.9), 1.7])));
  // 名札：首に縛って垂らす
  [[.035, .62, .02, .25], [-.036, .58, .01, -.22], [.01, .50, .036, .1], [-.01, .54, -.036, -.1]].forEach(([x, y, z, r], i) => put(G.tag, zen(G.tag), mt([x, y, z], [Math.PI * 0 + (z > .03 ? -.18 : z < -.03 ? .18 : 0), i * 1.4, r], 1.25)));
  const g = KG = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
