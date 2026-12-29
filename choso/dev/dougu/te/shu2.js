// 主の種と、技の表の数
async ([re]) => { const { g, W } = TE, C = g.ctx, m = {}; for (const s of W.sites) for (const f of s.foes ?? []) if (new RegExp(re).test(f.k)) m[f.k] = s.id; return Object.keys(m).map(k => k + ' ' + JSON.stringify([...(C.waza8?.[k] ?? []), ...(C.waza9?.[k] ?? [])].map(q => [q.c?.join?.('+') ?? q.c, q.near, q.far]))).join('\n'); }
