// 住人の体当たり：0.4〜1.6m で60コマでも30コマでも当たり、横へ一歩で外れるか
// 技ごとに実際に戦わせて確かめる。 node tools/check_fight.mjs [種類…] [-v]
//  1) 立ち止まる相手に、選ばれる間合いのどこかで当たる（空振りしかしない技は無意味）
//  2) 前転を一度ずつ合わせれば、どこかの向きで無傷になる（無敵 .02〜.42秒、.50秒で3.9m、次の行動は .54秒から）
//  3) 地面の術は、見えてから .35秒 遅れて歩き出しても（毎秒4.25m）避けられる
//  4) 光の一巡は、塩柱の陰か前転で印を避けられる
//     （技が届く間合いに相手がいるのに合計8秒を超えて何もしない、も違反）
//  5) 3分間の自動戦闘を、乱数を変えて3回回し、止まる・飛ぶ・数が壊れることが無い
import { MISSING, THREE, F, MF, COMBOS, M, ctx, P, W, near, angTo, wrap, clamp, inW, clock, hook } from './foe_rig.mjs';
const verb = process.argv.includes('-v'), want = process.argv.slice(2).filter(a => a[0] !== '-'), bad = [], rows = []; let sd = 1; const rand = () => (sd = (sd * 16807) % 2147483647) / 2147483647; hook.rand = rand; Math.random = rand;
let dt = 1 / 60; const ROLL = { inv: [.02, .42], mv: 3.9, T: .5, free: .54 };
const make = k => { const f = F.FOES[k].make(ctx, { k, x: 0, z: 0, a: 0 }); f.face = 0; f.aggro = 1; f.sleep = 0; f.under = f.hid = 0; if (f.boss) f.arena = { x: 0, z: 0, w: 24, l: 24, y: 0 }; ctx.foes.length = 0; ctx.foes.push(f); f.cd = 1e9; return f; };
// 一つの技（列）を、与えた動きの相手に当てる
function trial(k, seq, d, plan, o = {}) {
  sd = o.seed ?? 7; F.clear(ctx); const f = make(k); f.or = o.or ?? 1; P.pos.set(0, 0, d + f.r + P.r); P.face = Math.PI; P.dead = 0; P.mark = o.mark ? clock.T + 9 : 0; P.c = null; P.t = 0; P.vx = P.vz = 0; if (o.behind) P.pos.z *= -1; if (o.phase) { f.phase = o.phase; if (o.phase > 1 && f.h8) f.bare = 1; /* 後半の技は、殻が割れた後の状態で確かめる */ } o.prep?.(f); let hits = [], t = 0, rl = null, last = -9; const ev = []; hook.hurt = (dm, ps) => { if (rl && inW(rl.t, ROLL.inv)) return 0; hits.push([+t.toFixed(2), Math.round(dm)]); return 1; }; hook.tip = s => { if (/灯/.test(s)) hits.push([+t.toFixed(2), 'mark']); };
  for (let i = 0; i < 20; i++) { clock.T += dt; f.anim(dt); } f.comb = seq.slice(1); f.play(seq[0]); const T0 = clock.T; const cl = seq.map(n => MF[n]); let base = 0; const D = []; cl.forEach((c, i) => { for (const e of [c.hit, c.hit2]) if (e) D.push(base + e[0]); if (c.boom && !c.hit) D.push(base + c.boom[0]); if (c.boom && c.hit && c.boom[0] - c.hit[1] > .1) D.push(base + c.boom[0]); if (c.ring) D.push(base + c.ring[0] + Math.max(0, d) / c.ring[2]); base += (c.chain ?? c.len) + (c.wait8 ?? 0); });
  const end = o.secs ?? base + 1.2; for (; t < end; t += dt) { clock.T += dt; plan({ t, f, D, roll: a => { if (!rl || rl.t >= ROLL.free) rl = { t: 0, a }; }, walk: (a, s = 4.25) => { if (!rl || rl.t >= ROLL.free) { P.pos.x += Math.sin(a) * s * dt; P.pos.z += Math.cos(a) * s * dt; } }, a: angTo(P, f) }); P.c = null; if (rl) { rl.t += dt; if (rl.t < ROLL.T) { P.pos.x += Math.sin(rl.a) * ROLL.mv / ROLL.T * dt; P.pos.z += Math.cos(rl.a) * ROLL.mv / ROLL.T * dt; } if (rl.t < ROLL.free) { P.c = { inv: ROLL.inv }; P.t = rl.t; } } for (const g of rings) stepRing(g); F.FOES[k].ai(f, dt, ctx); F.update(dt, ctx); f.cd = 1e9; if (!isFinite(f.pos.x + f.pos.z + f.face + f.buf[0])) { bad.push(`${k} ${seq}: 数が壊れた`); break; } }
  f.body.dispose(); f.dispose?.(); rings.length = 0; return hits;
}
const rings = []; ctx.ring = (p, mx, sp, dm) => { if (dm) rings.push({ p: p.clone(), r: .5, mx, sp, dm }); }; const stepRing = g => { const o = g.r; g.r += g.sp * dt; if (g.done || g.r > g.mx) return; const d = Math.hypot(P.pos.x - g.p.x, P.pos.z - g.p.z); if (d < g.r && d >= o - .5) { g.done = 1; ctx.hurtMe(g.dm, 65, g.p, 1); } };
const still = () => { };
const rolls = (lead, dir) => { const n = {}; return ({ t, D, roll, a }) => { D.forEach((x, i) => { if (!n[i] && t >= x - lead) { n[i] = 1; roll(a + (Array.isArray(dir) ? dir[i % dir.length] : dir)); } }); }; };
const DIR = [0, Math.PI, 1.57, -1.57, .8, -.8, 2.4, -2.4];


let ng = 0; const o = COMBOS.resident.find(o => o.c[0] === 'el_tackle'), J = x => x.map(q => q.d.toFixed(1) + (q.h ? '○' : '×')).join(' ');
for (const hz of [60, 30]) { dt = 1 / hz; const one = plan => { const r = []; for (const d of [.4, .6, .8, 1, 1.2, 1.4, 1.6, 2.2, 2.8]) r.push({ d, h: trial('resident', ['el_tackle'], d, plan, { phase: 1, prep: o.prep, seed: 7 }).length }); return r; };
  const s = one(still), a = one(({ t, walk, a }) => { if (t > .62 && t < .62 + .25) walk(a + 1.57); }), b = one(({ t, walk, a }) => { if (t > .62 && t < .62 + .25) walk(a - 1.57); }); const mid = x => x.filter(q => q.d > .35 && q.d < 1.65); const k = mid(s).every(q => q.h), y = mid(a).every(q => !q.h) || mid(b).every(q => !q.h);
  console.log(k ? '○' : '×', hz + 'コマ 立ち止まる', J(s)); console.log(y ? '○' : '×', hz + 'コマ 横へ1.06m（右）', J(a)); console.log('  ', hz + 'コマ 横へ1.06m（左）', J(b)); if (!k) ng++; if (!y) ng++; }
console.log(ng ? '不合格 ' + ng : '合格'); process.exit(ng ? 1 : 0);
