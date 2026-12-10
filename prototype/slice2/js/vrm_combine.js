// vrm_combine.js：three-vrm 3.6.1 の VRMUtils.combineSkeletons を、手順と結果はそのままに、頂点の繰り返しの途中で
//   時間の予算（budget.js の step）に区切れる async の形へ写した物（docs/127 P1 の 3 周目）。
//   元：@pixiv/three-vrm 3.6.1 lib/three-vrm.module.js の src/VRMUtils/combineSkeletons.ts（MIT License, Copyright (c) 2019-2024 pixiv Inc.）。
//   違いは await step() を足した所だけ（Map の順・数の読み書き・Skeleton の作り方は同じ）。確かめ：tools/vrm_combine_check.js（元と骨・逆行列・skinIndex を全部比べる）
import * as THREE from 'three';

const getC = (a, i, j) => { if (a.getComponent) return a.getComponent(i, j); let v = a.array[i * a.itemSize + j]; if (a.normalized) v = THREE.MathUtils.denormalize(v, a.array); return v; };
const setC = (a, i, j, v) => { if (a.setComponent) a.setComponent(i, j, v); else { if (a.normalized) v = THREE.MathUtils.normalize(v, a.array); a.array[i * a.itemSize + j] = v; } };
const STEP_N = 2048;   // 頂点 2048 個ごとに予算を見る
class Disp { constructor() { this.m = new Map(); this.i = 0; } getOrCreate(o) { let k = this.m.get(o); if (k == null) { k = this.i++; this.m.set(o, k); } return k; } }
function shallowClone(geometry) {
  const clone = new THREE.BufferGeometry(); clone.name = geometry.name; clone.setIndex(geometry.index);
  for (const [name, attribute] of Object.entries(geometry.attributes)) clone.setAttribute(name, attribute);
  for (const [key, ma] of Object.entries(geometry.morphAttributes)) clone.morphAttributes[key] = ma.concat();
  clone.morphTargetsRelative = geometry.morphTargetsRelative; clone.groups = []; for (const g of geometry.groups) clone.addGroup(g.start, g.count, g.materialIndex);
  clone.boundingSphere = geometry.boundingSphere ? geometry.boundingSphere.clone() : null; clone.boundingBox = geometry.boundingBox ? geometry.boundingBox.clone() : null;
  clone.drawRange.start = geometry.drawRange.start; clone.drawRange.count = geometry.drawRange.count; clone.userData = geometry.userData; return clone;
}
async function listUsedIndices(si, sw, step) { const used = new Set(); for (let i = 0; i < si.count; i++) { if (i && !(i % STEP_N)) await step(); for (let j = 0; j < si.itemSize; j++) { const index = getC(si, i, j), w = getC(sw, i, j); if (w !== 0) used.add(index); } } return used; }
function listUsedBones(mesh, map) {
  const out = new Map(), sk = mesh.skeleton, g = mesh.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), m = map.get(si), used = m == null ? undefined : m.get(sw);
  if (!used) throw new Error('Unreachable. attributeUsedIndexSetMap does not know the skin index attribute or the skin weight attribute.');
  for (const index of used) out.set(sk.bones[index], sk.boneInverses[index]); return out;
}
function matrixEquals(a, b, tol) { tol = tol || 1e-4; if (a.elements.length != b.elements.length) return false; for (let i = 0; i < a.elements.length; i++) if (Math.abs(a.elements[i] - b.elements[i]) > tol) return false; return true; }
function mergeable(toCheck, cand) { for (const [bone, inv] of toCheck.entries()) { const c = cand.get(bone); if (c != null && !matrixEquals(inv, c)) return false; } return true; }
async function remap(attr, oldBones, newBones, step) {
  const oldIdx = new Map(); for (const b of oldBones) oldIdx.set(b, oldIdx.size);
  const o2n = new Map(); for (const [i, b] of newBones.entries()) o2n.set(oldIdx.get(b), i);
  for (let i = 0; i < attr.count; i++) { if (i && !(i % STEP_N)) await step(); for (let j = 0; j < attr.itemSize; j++) setC(attr, i, j, o2n.get(getC(attr, i, j))); }
  attr.needsUpdate = true;
}
export async function combineSkeletonsAsync(root, step = () => null) {
  const meshes = new Set(); root.traverse((o) => { if (o.isSkinnedMesh) meshes.add(o); });
  const geos = new Set(); for (const m of meshes) { if (geos.has(m.geometry)) m.geometry = shallowClone(m.geometry); geos.add(m.geometry); }
  const usedMap = new Map();
  for (const g of geos) { const si = g.getAttribute('skinIndex'), m = usedMap.get(si) ?? new Map(); usedMap.set(si, m); const sw = g.getAttribute('skinWeight'); m.set(sw, await listUsedIndices(si, sw, step)); await step(); }
  const meshInv = new Map(); for (const m of meshes) meshInv.set(m, listUsedBones(m, usedMap));
  const groups = [];
  for (const [mesh, inv] of meshInv) { let found = false; for (const c of groups) { if (mergeable(inv, c.boneInverseMap)) { found = true; c.meshes.add(mesh); for (const [b, bi] of inv) c.boneInverseMap.set(b, bi); break; } } if (!found) groups.push({ boneInverseMap: inv, meshes: new Set([mesh]) }); }
  const cache = new Map(), siD = new Disp(), skD = new Disp(), boneD = new Disp();
  for (const group of groups) {
    const { boneInverseMap, meshes: ms } = group, newBones = Array.from(boneInverseMap.keys()), newInv = Array.from(boneInverseMap.values()), sk = new THREE.Skeleton(newBones, newInv), skKey = skD.getOrCreate(sk);
    for (const mesh of ms) { const si = mesh.geometry.getAttribute('skinIndex'), siKey = siD.getOrCreate(si), bones = mesh.skeleton.bones, bonesKey = bones.map((b) => boneD.getOrCreate(b)).join(','), key = `${siKey};${skKey};${bonesKey}`;
      let nsi = cache.get(key); if (nsi == null) { nsi = si.clone(); await remap(nsi, bones, newBones, step); cache.set(key, nsi); } mesh.geometry.setAttribute('skinIndex', nsi); await step(); }
    for (const mesh of ms) mesh.bind(sk, new THREE.Matrix4());
  }
}
