// ある所の名（一部）の拠点の、敵の種と命を全部出す
async ([n]) => TE.W.sites.filter(s => (s.name ?? '').includes(n) || (s.k ?? '').includes(n)).map(s => s.name + ' 段' + s.level + ' ' + s.region + '：' + (s.foes ?? []).map(f => f.k + (f.name ? '(' + f.name + ')' : '') + (f.hp ? ' hp' + f.hp : '')).join('、')).join('\n') + '\n' + TE.g.foes.length
