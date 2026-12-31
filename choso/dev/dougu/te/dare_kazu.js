// 引数の名の敵が、置き場の表（追加の後）に何人居るか。画は撮らない
async ([, ...na]) => { const { W, STAND } = TE, c = {}; for (const s of W.sites) for (const f of s.foes ?? []) c[f.k] = (c[f.k] ?? 0) + 1; return na.map(k => k + ' ' + (c[k] ?? 0)).join('　') + '　全部 ' + Object.values(c).reduce((a, b) => a + b, 0); }
