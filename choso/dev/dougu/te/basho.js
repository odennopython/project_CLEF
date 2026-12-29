// 所の一覧（検査する場所を選ぶため）
async ([re = '.']) => { const W = TE.W, k = {}; for (const s of W.sites) (k[s.kind] ??= []).push(s); return Object.entries(k).map(([a, L]) => a + ' ' + L.length + '：' + L.filter(s => s.name && new RegExp(re).test(s.name)).slice(0, 40).map(s => `${s.name}(${s.id} ${s.x | 0},${s.z | 0} r${s.r ?? ''})`).join('、')).join('\n'); }
