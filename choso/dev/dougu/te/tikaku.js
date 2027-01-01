// その点のまわりの敵を、拠点の表から全部書き出す。引数 x z 半径
async ([x, z, r = 50]) => TE.W.sites.flatMap(s => (s.foes ?? []).map(d => [Math.hypot(s.x + d.x - x, s.z + d.z - z), s, d])).filter(q => q[0] < r).sort((a, b) => a[0] - b[0]).map(([l, s, d]) => `${l.toFixed(0)}m ${s.id} 段${s.level} (${(s.x + d.x).toFixed(0)},${(s.z + d.z).toFixed(0)}) ${JSON.stringify(d)}`).join('\n')
