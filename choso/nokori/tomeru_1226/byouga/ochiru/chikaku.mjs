// 近くだけ見る版が、総なめと同じ答えを出すか
const { boot } = await import(process.env.TOOLS + '/honpen_sekai.mjs'), g = await boot(), { W, P, S } = g; const M = await import(process.env.HONPEN + '/js/mech.js');
const Lf = globalThis.__live9; let ng = 0, n = 0, on = 0, mn = 0; S.slain.push('boss_oldrek'); P.pos.set(-1100, 100, 1650); let a = 1;
for (let i = 0; i < 160; i++) { a += (Math.random() - .5); const v = i % 20 === 19 ? 900 : 18; P.pos.x = Math.max(-2400, Math.min(2400, P.pos.x + Math.sin(a) * v)); P.pos.z = Math.max(-2400, Math.min(2400, P.pos.z + Math.cos(a) * v)); W.fit(P.pos.x, P.pos.z); await g.wait(); P.pos.y = W.ground(P.pos.x, P.pos.z, 999); P.hp = 100; P.dead = 0; P.safe = 9; const x = P.pos.x, z = P.pos.z; for (let k = 0; k < 20; k++) { g.step(.05); P.pos.x = x; P.pos.z = z; P.hp = 100; }
  const live = Lf?.(); if (live) for (const s of W.sites) { const d = Math.hypot(x - s.x, z - s.z) - (s.r ?? 40); n++; if (live.has(s.id)) on++; if (d < 149 && !live.has(s.id) && W.loaded?.(s.x, s.z) !== false || d > 201 && live.has(s.id)) { if (ng++ < 5) console.log('違う', s.id, d.toFixed(1), live.has(s.id)); } }
  mn += M.awakeList().length; }
console.log('拠点', n, '起きている', on, '違い', ng, '仕掛け', mn, 'live', !!Lf); process.exit(ng ? 1 : 0);
