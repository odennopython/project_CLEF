// 種の名を、語で探す
async ([re]) => { const W = TE.W, m = {}; for (const s of W.sites) for (const f of s.foes ?? []) if (new RegExp(re).test(f.k)) (m[f.k] ??= []).push(`${s.id}@${s.x | 0},${s.z | 0}`); return Object.entries(m).map(([k, v]) => k + ' ' + v.length + ' ' + v[0]).join('\n'); }
