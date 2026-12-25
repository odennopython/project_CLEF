// 近くの形を軽くする二つの道具（共通）。形を作り終えた後に呼ぶ
//  matome(G, 除く物) … G の直下の、同じ材の動かない形を一つにまとめる（描く命令を減らす）
//  tooku(G, { d, cell, nuki }) → T(距離, 札) … d m より遠くで、G の直下を、頂点を cell m の升へ寄せた粗い一枚に替える。札が変わると（戸が開いた等）作り直す。
//     nuki＝いつもそのまま見せる物（灯・布など）。呼んだ後に G へ足した物も、そのまま残る
import { THREE } from './base.js';
const V = THREE.Vector3, key = g => Object.keys(g.attributes).sort().map(k => k + g.attributes[k].itemSize).join();
/** 形の列 [geometry, matrix]（材と属性の組が同じ物）を一つに */
function tasu(L) {
  const g = new THREE.BufferGeometry(), A = L[0][0].attributes, O = {}; let nv = 0, ni = 0, n = 0, m0 = 0; for (const [q] of L) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; } for (const k in A) O[k] = new Float32Array(nv * A[k].itemSize); const I = new Uint32Array(ni), p = new V(), N3 = new THREE.Matrix3();
  for (const [q, m] of L) { N3.getNormalMatrix(m); const c = q.attributes.position.count; for (const k in A) { const a = q.attributes[k], s = a.itemSize, o = O[k], at = n * s; if (k === 'position' || k === 'normal') for (let i = 0; i < c; i++) { p.fromBufferAttribute(a, i); if (k === 'position') p.applyMatrix4(m); else p.applyMatrix3(N3).normalize(); o[at + i * 3] = p.x; o[at + i * 3 + 1] = p.y; o[at + i * 3 + 2] = p.z; } else if (a.normalized) for (let i = 0; i < c * s; i++) o[at + i] = a.getComponent(i / s | 0, i % s); else o.set(a.array.subarray(0, c * s), at); } const x = q.index?.array, k = q.index ? q.index.count : c; for (let i = 0; i < k; i++) I[m0 + i] = (x ? x[i] : i) + n; n += c; m0 += k; }
  for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(O[k], A[k].itemSize)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.own = 1; return g;
}
export function matome(G, nuki = []) {
  const B = new Map(); for (const o of [...G.children]) { if (!o.isMesh || o.isInstancedMesh || nuki.includes(o) || o.children.length || !o.visible || o.customDepthMaterial) continue; const k = o.material.uuid + key(o.geometry) + o.castShadow; B.has(k) || B.set(k, []); B.get(k).push(o); }
  for (const L of B.values()) if (L.length > 1) { L.forEach(o => o.updateMatrix()); const q = L[0]; const g = tasu(L.map(o => [o.geometry, o.matrix])); for (const o of L) { o.geometry.dispose(); if (o !== q) G.remove(o); } q.geometry = g; q.position.set(0, 0, 0); q.quaternion.identity(); q.scale.set(1, 1, 1); }
}
/** 頂点を升へ寄せる。同じ升でも、面の向き（六方）が違えば別に残すので、薄い板の表と裏がつぶれて混ざらない */
export function arasu(g, cell) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, c = g.attributes.position.count, m = new Map(), to = new Uint32Array(c), W = new Uint16Array(c), R = v => Math.round(v / cell) + 512; let n = 0;
  for (let i = 0; i < c; i++) { const j = i * 3, x = Math.abs(N[j]), y = Math.abs(N[j + 1]), z = Math.abs(N[j + 2]), d = x > y && x > z ? 0 : y > z ? 1 : 2, k = ((R(P[j]) * 1024 + R(P[j + 1])) * 1024 + R(P[j + 2])) * 6 + d * 2 + (N[j + d] > 0 ? 1 : 0); let q = m.get(k); if (q === undefined) m.set(k, q = n++); to[i] = q; W[q]++; }
  const o = new THREE.BufferGeometry(); for (const q in g.attributes) { const z = g.attributes[q].itemSize, s = g.attributes[q].array, a = new Float32Array(n * z); for (let i = 0; i < c; i++) for (let t = 0, b = to[i] * z; t < z; t++) a[b + t] += s[i * z + t]; if (q === 'normal') for (let i = 0; i < a.length; i += 3) { const l = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1; a[i] /= l; a[i + 1] /= l; a[i + 2] /= l; } else for (let i = 0; i < a.length; i++) a[i] /= W[i / z | 0]; o.setAttribute(q, new THREE.BufferAttribute(a, z)); }
  const I = [], X = g.index.array, seen = new Set(); for (let i = 0; i < X.length; i += 3) { const a = to[X[i]], b = to[X[i + 1]], d = to[X[i + 2]]; if (a === b || b === d || a === d) continue; const l = Math.min(a, b, d), h = Math.max(a, b, d), k = (l * n + h) * n + (a + b + d - l - h); if (seen.has(k)) continue; seen.add(k); I.push(a, b, d); } o.setIndex(I); o.own = 1; return o;
}
export function tooku(G, { d = 60, cell = .28, nuki = [] } = {}) {
  const NG = new THREE.Group(); for (const o of [...G.children]) if (!nuki.includes(o)) NG.add(o); G.add(NG); let FG = null, fuda, far = false, S = null;
  // 作るのは材ごとに1コマずつ（一度に作ると、そこで一瞬止まる）。出来るまでは、近くの形のまま
  const hajime = () => { G.updateMatrixWorld(true); const inv = NG.matrixWorld.clone().invert(), B = new Map(); NG.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.normal || !o.geometry.index || o.material.isShaderMaterial) return; for (let q = o; q !== NG; q = q.parent) if (!q.visible) return; o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < cell * 1.2) return; const k = o.material.uuid + key(o.geometry); B.has(k) || B.set(k, [o.material, []]); B.get(k)[1].push([o.geometry, inv.clone().multiply(o.matrixWorld)]); }); return { L: [...B.values()], g: new THREE.Group() }; };
  const susumu = () => { const q = S.L.shift(); if (q) { const g = arasu(tasu(q[1]), cell); if (g.index.count) { const o = new THREE.Mesh(g, q[0]); o.castShadow = o.receiveShadow = true; S.g.add(o); } } if (!S.L.length) { if (FG) { FG.traverse(o => o.geometry?.dispose()); G.remove(FG); } G.add(FG = S.g); S = null; } };
  return Object.defineProperties((D, k = 0) => { far = D > (far ? d * .92 : d); if (far && fuda !== k) { fuda = k; if (S) for (const o of S.g.children) o.geometry.dispose(); NG.visible = true; S = hajime(); } if (S) susumu(); const on = far && FG && !S; NG.visible = !on; if (FG) FG.visible = !!on; return !!on; }, { FG: { get: () => FG }, tsukuri: { get: () => !!S } });
}
