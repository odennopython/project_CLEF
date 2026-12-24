// 水と押しへの反応を、全種類で確かめる。 node tools/check_water.mjs
import { MISSING, F, ctx, P, W, clock, hook } from './foe_rig.mjs';
const bad = [], rows = [], dt = 1 / 60; let sd = 5; hook.rand = () => (sd = (sd * 16807) % 2147483647) / 2147483647; Math.random = hook.rand;
const mk = (k, x, z) => { const f = F.FOES[k].make(ctx, { k, x, z, a: 0 }); f.sleep = 0; f.under = f.hid = 0; f.thaw?.(1); f.wakeUp?.(); f.lose?.(1); if (f.fall) f.fall.rest = 0, f.pk = 1e9; f.sit = 0; /* 氷・塩・荷・しゃがみを解いた姿で測る */ f.aggro = 1; f.cd = 1e9; f.pos.y = W.ground(x, z); ctx.foes.length = 0; ctx.foes.push(f); return f; };
const terrain = h => { W.raw = h; W.ground = h; }, run = (f, s, fn) => { for (let t = 0; t < s && !f.dead; t += dt) { clock.T += dt; F.FOES[f.kind].ai(f, dt, ctx); f.cd = 1e9; if (fn?.(t)) return t; } return s; }; hook.hurt = () => 0;
for (const k of Object.keys(F.FOES)) { if (k === 'boss_oldrek') continue; /* 体は game.js が作るので、この土台には居ない（check_oldrek.mjs で見る） */ if (MISSING.includes(k)) { bad.push(`${k}: 資産が無く、調べていない`); continue; }
  const diver = k === 'diver', row = { 種: k }; const speed = tide => { terrain(() => 0); W.tide = tide; P.pos.set(0, 0, 24); const f = mk(k, 0, 0); f.arena = { x: 0, z: 0, w: 60, l: 60, y: 0 }; run(f, 1.5); const a = f.pos.z; run(f, 1); const v = f.pos.z - a; f.body.dispose(); f.dispose?.(); return v; }; const dry = speed(-9), wet = speed(.5), k0 = wet / dry; row.膝の水の速さ = k0.toFixed(2); if (!diver && Math.abs(k0 - .6) > .06) bad.push(`${k}: 0.5mの水で速さが ${k0.toFixed(2)}倍（0.6倍のはず）`);
  // 0.9m の窪地から、西の岸へ
  terrain((x) => x < -6 ? .9 : 0); W.tide = .9; P.pos.set(6, 0, 0); let f = mk(k, 0, 0); f.arena = null; if (f.boss) f.arena = { x: 0, z: 0, w: 60, l: 60, y: 0 }; const t = run(f, 14, () => ctx.waterDepth(f.pos) < .3); row.岸へ秒 = t.toFixed(1); if (!diver && t > 12) bad.push(`${k}: 0.9mの水から高い所へ逃げない`); if (diver && t < 14) row.岸へ秒 = '逃げない'; f.body.dispose(); f.dispose?.();
  // 1.6m、どこも同じ深さ
  terrain(() => 0); W.tide = 1.6; f = mk(k, 0, 0); f.arena = { x: 0, z: 0, w: 60, l: 60, y: 0 }; let d = 0; run(f, 6, tt => { d = tt; }); row.沈む秒 = f.dead ? d.toFixed(2) : '沈まない'; if (!diver && (!f.dead || Math.abs(d - 3.3) > .1)) bad.push(`${k}: 1.6mで沈むのが ${row.沈む秒}`); if (diver && f.dead) bad.push('潜りが溺れた'); f.body.dispose(); f.dispose?.();
  // 押し
  W.tide = -99; P.pos.set(0, 0, 45); f = mk(k, 0, 0); f.arena = null; f.aggro = 0; f.view = 0; if (f.J) f.J.step = { w: 99, t: 0 }; /* 仕事で歩く分を混ぜない */ run(f, .1); const x0 = f.pos.x; const w = F.push(f, Math.PI / 2, 1); run(f, .8); row['1m押して動く'] = (f.pos.x - x0).toFixed(2); if (Math.abs(f.pos.x - x0 - w) > .06) bad.push(`${k}: 押しの距離が合わない ${(f.pos.x - x0).toFixed(2)} / ${w.toFixed(2)}`); f.body.dispose(); f.dispose?.(); rows.push(row);
}
console.table(rows); for (const b of bad) console.log('違反', b); console.log(bad.length ? `違反 ${bad.length} 件` : `合格 ${rows.length} 種`); process.exit(bad.length ? 1 : 0);
