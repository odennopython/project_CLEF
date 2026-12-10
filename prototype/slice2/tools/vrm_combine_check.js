// vrm_combine.js（予算で区切る骨の束ね）が、three-vrm の VRMUtils.combineSkeletons と同じ結果になるかを確かめる（docs/127）。
//   node tools/vrm_combine_check.js   見本 A・B・C を 2 回ずつ読み、片方は元、片方は写しで束ね、骨の並び（名）・逆行列・bindMatrix・skinIndex・形の共有の形を全部比べる
const { open, launch } = require('./harness');
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 195, 422, 1, 'q=low&fresh&stage=1');
  const r = await p.evaluate(async () => {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), V = await import('@pixiv/three-vrm'), C = await import('./js/vrm_combine.js'), out = {};
    const load = async (k) => { const l = new GLTFLoader(); l.register((q) => new V.VRMLoaderPlugin(q)); const g = await l.loadAsync('assets/vrm/AvatarSample_' + k + '.vrm'); const vrm = g.userData.vrm; V.VRMUtils.rotateVRM0(vrm); return vrm; };
    const dump = (vrm) => { const ms = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh) ms.push(o); }); const geos = new Map();
      return ms.map((m) => { if (!geos.has(m.geometry)) geos.set(m.geometry, geos.size); const sk = m.skeleton;
        return { name: m.name, geo: geos.get(m.geometry), bones: sk.bones.map((x) => x.name).join(','), inv: sk.boneInverses.map((x) => Array.from(x.elements)), bind: Array.from(m.bindMatrix.elements), si: Array.from(m.geometry.getAttribute('skinIndex').array), siType: m.geometry.getAttribute('skinIndex').array.constructor.name, skId: sk.uuid }; }); };
    for (const k of 'ABC') { const a = await load(k), c = await load(k); V.VRMUtils.combineSkeletons(a.scene); let steps = 0; await C.combineSkeletonsAsync(c.scene, () => { steps++; return null; });
      const da = dump(a), dc = dump(c); let diff = 0, n = 0; const skA = new Map(), skC = new Map();
      for (let i = 0; i < Math.max(da.length, dc.length); i++) { const x = da[i], y = dc[i]; n++; if (!x || !y) { diff++; continue; }
        const same = x.name === y.name && x.geo === y.geo && x.bones === y.bones && JSON.stringify(x.inv) === JSON.stringify(y.inv) && JSON.stringify(x.bind) === JSON.stringify(y.bind) && x.siType === y.siType && x.si.length === y.si.length && x.si.every((v, j) => v === y.si[j]);
        if (!skA.has(x.skId)) skA.set(x.skId, skA.size); if (!skC.has(y.skId)) skC.set(y.skId, skC.size); if (!same || skA.get(x.skId) !== skC.get(y.skId)) diff++; }
      out[k] = { meshes: n, diff, skeletons: [skA.size, skC.size], steps }; }
    return out; });
  console.log(JSON.stringify({ r, errs }, null, 1)); await b.close();
})();
