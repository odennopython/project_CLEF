// 主の技の「始まりから当たりまで」が短すぎる物を、作りの数から拾う（遊ばずに分かる）。引数：境の秒　主の名,…（無ければ全部）
async ([b = '.45', L = '']) => { const { g } = TE, M = g.ctx.M, out = []; for (const n in M) { const c = M[n]; if (!c?.hit || L && !L.split(',').some(k => n.startsWith(k))) continue; if (c.hit[0] < +b) out.push(`${n} ${c.hit[0].toFixed(2)}${c.follow ? '（続き）' : ''}`); } return out.length + '\n' + out.join('、'); }
