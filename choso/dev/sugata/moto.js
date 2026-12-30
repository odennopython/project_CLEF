// 「姿だけ」の元になった本物の形の印。焼く時も検査の時（yaku.cjs に MITE=1）も、同じ所で出す
//  部品ごとに：名・点の数・三角の数・点の置き場の足し算（1mm に丸める）・骨の据え方。動きの録りと材の色は入らない（それだけを変えた時は、自分で焼き直す）。持ち物の付き方と絵の大きさは、動きと届く順で変わるので見ない
globalThis.MOTO9 = (f, src) => {
  const h = (a, n = 1e3) => { let x = 2166136261; for (let i = 0; i < a.length; i++) x = Math.imul(x ^ Math.round(a[i] * n), 16777619); return (x >>> 0).toString(36); };
  const L = src.map(o => { const g = o.geometry, p = g.attributes.position, P = []; for (let i = 0; i < p.count; i++) P.push(p.getX(i), p.getY(i), p.getZ(i)); return ['r', p.count, (g.index?.count ?? p.count) / 3, h(P)].concat(o.isSkinnedMesh ? h(o.skeleton.boneInverses.flatMap(b => b.elements)) : []).join('.').replace(/^r/, o.isSkinnedMesh ? 's' : 'r'); }).sort();
  return { sc: +f.body.root.scale.x.toFixed(3), L };
};
