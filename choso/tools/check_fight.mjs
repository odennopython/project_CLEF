// 技ごとに実際に戦わせて確かめる。 node tools/check_fight.mjs [種類…] [-v]
//  1) 立ち止まる相手に、選ばれる間合いのどこかで当たる（空振りしかしない技は無意味）
//  2) 前転を一度ずつ合わせれば、どこかの向きで無傷になる（無敵 .02〜.42秒、.50秒で3.9m、次の行動は .54秒から）
//  3) 地面の術は、見えてから .35秒 遅れて歩き出しても（毎秒4.25m）避けられる
//  4) 光の一巡は、塩柱の陰か前転で印を避けられる
//     （技が届く間合いに相手がいるのに合計8秒を超えて何もしない、も違反）
//  5) 3分間の自動戦闘を、乱数を変えて3回回し、止まる・飛ぶ・数が壊れることが無い
import { MISSING, THREE, F, MF, COMBOS, M, ctx, P, W, near, angTo, wrap, clamp, inW, clock, hook } from './foe_rig.mjs';
const verb = process.argv.includes('-v'), want = process.argv.slice(2).filter(a => a[0] !== '-'), bad = [], rows = []; let sd = 1; const rand = () => (sd = (sd * 16807) % 2147483647) / 2147483647; hook.rand = rand; Math.random = rand;
const dt = 1 / 60, ROLL = { inv: [.02, .42], mv: 3.9, T: .5, free: .54 };
const make = k => { const f = F.FOES[k].make(ctx, { k, x: 0, z: 0, a: 0 }); f.face = 0; f.aggro = 1; f.sleep = 0; f.under = f.hid = 0; if (f.boss) f.arena = { x: 0, z: 0, w: 24, l: 24, y: 0 }; ctx.foes.length = 0; ctx.foes.push(f); f.cd = 1e9; return f; };
// 一つの技（列）を、与えた動きの相手に当てる
function trial(k, seq, d, plan, o = {}) {
  sd = o.seed ?? 7; F.clear(ctx); const f = make(k); f.or = o.or ?? 1; if (k === 'boss_shimo_zou') f.tsukaT = 1e9; /* 立ち止まった足をつかむのは、技の外の決まり（ここの相手は、技の後も突っ立っている） */ P.pos.set(0, 0, d + f.r + P.r); P.face = Math.PI; P.dead = 0; P.mark = o.mark ? clock.T + 9 : 0; P.c = null; P.t = 0; P.vx = P.vz = 0; if (o.behind) P.pos.z *= -1; if (o.phase) { f.phase = o.phase; if (o.phase > 1 && f.h8) f.bare = 1; /* 後半の技は、殻が割れた後の状態で確かめる */ } o.prep?.(f); let hits = [], t = 0, rl = null, last = -9; const ev = []; hook.hurt = (dm, ps) => { if (rl && inW(rl.t, ROLL.inv)) return 0; hits.push([+t.toFixed(2), Math.round(dm)]); return 1; }; hook.tip = s => { if (/灯/.test(s)) hits.push([+t.toFixed(2), 'mark']); };
  for (let i = 0; i < 20; i++) { clock.T += dt; f.anim(dt); } f.comb = seq.slice(1); f.play(seq[0]); const T0 = clock.T; const cl = seq.map(n => MF[n]); let base = 0; const D = []; cl.forEach((c, i) => { for (const e of [c.hit, c.hit2]) if (e) D.push(base + e[0]); if (c.boom && !c.hit) D.push(base + c.boom[0]); if (c.boom && c.hit && c.boom[0] - c.hit[1] > .1) D.push(base + c.boom[0]); if (c.ring) D.push(base + c.ring[0] + Math.max(0, d) / c.ring[2]); base += (c.chain ?? c.len) + (c.wait8 ?? 0); });
  const end = o.secs ?? base + 1.2; for (; t < end; t += dt) { clock.T += dt; plan({ t, f, D, roll: a => { if (!rl || rl.t >= ROLL.free) rl = { t: 0, a }; }, walk: (a, s = 4.25) => { if (!rl || rl.t >= ROLL.free) { P.pos.x += Math.sin(a) * s * dt; P.pos.z += Math.cos(a) * s * dt; } }, a: angTo(P, f) }); P.c = null; if (rl) { rl.t += dt; if (rl.t < ROLL.T) { P.pos.x += Math.sin(rl.a) * ROLL.mv / ROLL.T * dt; P.pos.z += Math.cos(rl.a) * ROLL.mv / ROLL.T * dt; } if (rl.t < ROLL.free) { P.c = { inv: ROLL.inv }; P.t = rl.t; } } for (const g of rings) stepRing(g); F.FOES[k].ai(f, dt, ctx); F.update(dt, ctx); f.cd = 1e9; if (!isFinite(f.pos.x + f.pos.z + f.face + f.buf[0])) { bad.push(`${k} ${seq}: 数が壊れた`); break; } }
  f.body.dispose(); f.dispose?.(); rings.length = 0; return hits;
}
const rings = []; ctx.ring = (p, mx, sp, dm) => { if (dm) rings.push({ p: p.clone(), r: .5, mx, sp, dm }); }; const stepRing = g => { const o = g.r; g.r += g.sp * dt; if (g.done || g.r > g.mx) return; const d = Math.hypot(P.pos.x - g.p.x, P.pos.z - g.p.z); if (d < g.r && d >= o - .5) { g.done = 1; ctx.hurtMe(g.dm, 65, g.p, 1); } };
const still = () => { };
const rolls = (lead, dir) => { const n = {}; return ({ t, D, roll, a }) => { D.forEach((x, i) => { if (!n[i] && t >= x - lead) { n[i] = 1; roll(a + (Array.isArray(dir) ? dir[i % dir.length] : dir)); } }); }; };
const DIR = [0, Math.PI, 1.57, -1.57, .8, -.8, 2.4, -2.4];
// 検査が働いている証拠（--self）：わざと不公平にした技を入れ、この検査が必ず不合格にすることを確かめる。一つでも通ったら検査の側の故障
const SELF = process.argv.includes('--self'); if (SELF) {
  const sab = (k, n, o, why) => ({ k, n, o, why }), S = { ...MF }; for (const x of Object.keys(COMBOS)) delete COMBOS[x];
  // 突いた後、半径30mの床打ちを 0.11秒ごとに10回＝前転と前転の間（無敵の無い .14秒）が必ず埋まる
  MF.x_long = { ...S.k_thrust, chain: S.k_thrust.hit[0] + .06, track: 9 }; MF.x_tick = { ...S.k_thrust, hit: undefined, boom: [.02, 0, 30, 30, 40], chain: .11, track: 0, mv: undefined };
  // 届かない斬り＝空振りしかしない
  MF.x_miss = { ...S.k_slash, mv: undefined };
  // 予兆が 0.05秒しか無い水溜まり＝見てから歩いても間に合わない
  MF.x_flash = { ...S.m_pool, cast: [S.m_pool.cast[0], S.m_pool.cast[1], .05] };
  Object.assign(M, { x_long: MF.x_long, x_tick: MF.x_tick, x_miss: MF.x_miss, x_flash: MF.x_flash }); // 体が動きを引く表にも載せる（載せないと技が出ず、「当たらない」で不合格になってしまい証拠にならない）
  COMBOS.knight = [{ w: 1, near: 0, far: 2, c: ['x_long', ...Array(10).fill('x_tick')] }, { w: 1, near: 9, far: 12, c: ['x_miss'] }];
  // m_pool は対照。元の公平な技は合格のままでなければならない
  COMBOS.monk = [{ w: 1, near: 3, far: 14, c: ['x_flash'] }, { w: 1, near: 3, far: 14, c: ['m_pool'] }];
}
for (const [k, L] of Object.entries(COMBOS)) {
  if (want.length && !want.includes(k)) continue; if (MISSING.includes(k)) { bad.push(`${k}: 体か持ち物の資産が無く、調べていない`); continue; } const KUMI9 = process.argv.find(q => q.startsWith('--kumi=')), list = L.map(o => ({ ...o })).filter((_, i) => !KUMI9 || KUMI9.slice(7).split(',').includes(String(i))); /* --kumi=0,3：その番号の組だけ（長い組を持つ主を分けて回す） */ if (k === 'diver') list.push({ c: ['d_rise'], near: .4, far: 2.4 });
  for (const o of list) {
    const at = o.c.findIndex(n => { const c = MF[n]; return c.hit || c.boom || c.ring || c.cast || c.shoot; }); if (at < 0) continue; const c = MF[o.c[at]], b0 = o.c.slice(0, at).reduce((s, n) => s + (MF[n].chain ?? MF[n].len) + (MF[n].wait8 ?? 0), 0); // 前ぶれの動き（床を突く・雪に消える）から始まる組も、その先の技で調べる
    const ph = o.p ?? 1, far = Math.min(o.far, 16), ds = [0, .25, .5, .75, 1].map(u => o.near + (far - o.near) * u), opt = { phase: ph, behind: o.q === 'behind', mark: o.q === 'marked', secs: o.q === 'tide' ? 11 : undefined, prep: o.prep }; if (opt.behind) ds.splice(3);
    const hitAt = ds.filter(d => trial(o.c[0] && k, o.c, d, still, opt).length); if (!hitAt.length) { bad.push(`${k} ${o.c}: 立ち止まる相手にどの間合いでも当たらない`); }
    let worst = '', ok = 0; for (const d of hitAt) { let safe = null; const ranged = c.cast || c.shoot;
      if (ranged) { // 撃たれる・見えるまで待ち、.35秒遅れて横へ歩く。駄目なら前転も使う
        const t0 = b0 + (c.bow ? c.shoot[0] - .42 + .35 : (c.cast ?? c.shoot)[0] + .35); // 弓は放つ .42秒前の光が合図
        for (const [nm, pl] of [['歩き', ({ t, walk, a }) => { if (t > t0) walk(a + 1.57); }], ['歩き左', ({ t, walk, a }) => { if (t > t0) walk(a - 1.57); }], ['離れる', ({ t, walk }) => { if (t > t0) walk(0); }], ['近づく', ({ t, walk, a }) => { if (t > t0) walk(a); }]]) if (!trial(k, o.c, d, pl, opt).length) { safe = nm; break; }
        if (!safe) stop: for (const y of [1.57, -1.57, 0, Math.PI]) for (let u = .4; u < 2.5; u += .15) if (!trial(k, o.c, d, ({ t, walk, a }) => { if (t > t0 && t < t0 + u) walk(a + y); }, opt).length) { safe = `歩き、${u.toFixed(2)}秒で止まる`; break stop; } // 潮の壁の切れ目のように、歩いて入って止まる所のある技
        if (!safe) for (const x of DIR) { for (let q = 0; q < 24 && !safe; q++) { const tt = t0 + q * .1; let done = 0; if (!trial(k, o.c, d, ({ t, roll, a }) => { if (!done && t > tt) { done = 1; roll(a + x); } }, opt).length) safe = `前転${x.toFixed(1)}`; } if (safe) break; }
        // 打ち付けてから術が走る技：打つ所を前転でくぐり、その後に .35秒遅れて歩く
        if (!safe && c.boom) out3: for (const lead of [.12, .2, .28]) for (const x of DIR) for (const y of [1.57, -1.57, 0, Math.PI]) { let q = 0; if (!trial(k, o.c, d, ({ t, roll, walk, a }) => { if (!q && t > b0 + c.boom[0] - lead) { q = 1; roll(a + x); } if (t > t0) walk(a + y); }, opt).length) { safe = `前転${x.toFixed(1)}の後に歩き`; break out3; } }
        if (!safe) { const n = {}; for (const x of DIR) { let nx = 0; if (!trial(k, o.c, d, ({ t, roll, a }) => { if (t > t0 + nx) { nx += .62; roll(a + x + (Math.round(nx / .62) % 2) * 0); } }, opt).length) { safe = `前転を続ける${x.toFixed(1)}`; break; } } }
      } else { out: for (const lead of [.12, .2, .06, .28]) for (const x of DIR) if (!trial(k, o.c, d, rolls(lead, x), opt).length) { safe = `前転${x.toFixed(1)}`; break out; } if (!safe) { out2: for (const lead of [.12, .2]) for (const x of DIR) for (const y of DIR) if (!trial(k, o.c, d, rolls(lead, [x, y]), opt).length) { safe = `前転${x.toFixed(1)}→${y.toFixed(1)}`; break out2; } } }
      if (safe && c.cast && !c.beam && !/歩き|離れる|近づく/.test(safe)) { bad.push(`${k} ${o.c.join('→')}: 間合い ${d.toFixed(1)}m で、.35秒遅れて歩くと避けられない（${safe} だけ）`); }
      if (safe) { ok++; worst = safe; } else bad.push(`${k} ${o.c.join('→')}: 間合い ${d.toFixed(1)}m で、どう前転しても当たる`); }
    rows.push({ 種: k, 技: o.c.join('→'), 間合い: `${o.near}〜${o.far}m`, 当たる: hitAt.map(d => d.toFixed(1)).join(' '), 避け方: worst });
  }
  // 3分の自動戦闘
  if (SELF) continue;
  const seen_ = {}; for (const seed of [11, 23, 57]) { sd = seed; F.clear(ctx); const f = make(k); f.cd = .5; f.phase = 1; P.pos.set(0, 0, 7); P.c = null; hook.hurt = () => { n++; return 1; }; hook.tip = () => { }; let n = 0, mx = 0, used = {}, idle = 0, mi = 0; for (let t = 0; t < 180; t += 1 / 30) { clock.T += 1 / 30; const a = t * .35, R = 6 + 6 * Math.sin(t * .13), bk = Math.floor(t / 7) % 5 === 4; { const tx = f.pos.x + (bk ? -Math.sin(f.face) * (f.r + 1) : Math.sin(a) * R), tz = f.pos.z + (bk ? -Math.cos(f.face) * (f.r + 1) : Math.cos(a) * R), l = Math.hypot(tx - P.pos.x, tz - P.pos.z), v = Math.min(l, 4.25 / 30) / Math.max(l, 1e-3); P.pos.x += (tx - P.pos.x) * v; P.pos.z += (tz - P.pos.z) * v; } if (t > 90) f.hp = f.max * .5; rings.forEach(stepRing); f.home?.copy(f.pos); /* 持ち場から離れて帰る間を「何もしない」に数えない */ F.FOES[k].ai(f, 1 / 30, ctx); F.update(1 / 30, ctx); if (f.c && f.cn) used[f.cn] = 1; if (f.c?.hit || f.c?.cast || f.c?.shoot || f.c?.boom || f.c?.ring || f.under || f.c) idle = 0; else { const g = near(f, P) - f.r - P.r; if (L.some(o => !o.q && !o.p && (!o.ok || o.ok(f)) && g >= o.near && g <= o.far)) idle += 1 / 30; } mi = Math.max(mi, idle); mx = Math.max(mx, Math.hypot(f.pos.x, f.pos.z)); if (!isFinite(f.pos.x + f.face)) { bad.push(`${k}: 自動戦闘で数が壊れた`); break; } } Object.assign(seen_, used); if (seed === 57) { const miss = [...new Set(L.filter(o => !o.prep).flatMap(o => o.c))].filter(x => !seen_[x]); if (miss.length) bad.push(`${k}: 3分×3回の戦闘で一度も出ない技 ${miss}`); } if (mi > 8) bad.push(`${k}: ${mi.toFixed(0)}秒 何もしない`); if (verb) console.log(k, '被弾', n, '最長の間', mi.toFixed(1), '使った技', Object.keys(used).length); f.body.dispose(); f.dispose?.(); rings.length = 0; }
}
if (SELF) { const want_ = { x_long: /どう前転しても当たる/, x_miss: /どの間合いでも当たらない/, x_flash: /歩くと避けられない|どう前転しても当たる/, m_pool: null }; let ng = 0; for (const [n, w] of Object.entries(want_)) { const g = bad.filter(b => b.includes(n)); const ok = w ? g.length > 0 && g.every(x => w.test(x)) : !g.length; if (!ok) ng++; console.log(ok ? '正しい' : '検査の故障', n, w ? '不合格になるべき' : '合格になるべき', '→', g.length ? `不合格：${g[0]}` : '合格'); } process.exit(ng ? 1 : 0); }
console.table(rows); for (const b of bad) console.log('違反', b); console.log(bad.length ? `違反 ${bad.length} 件` : `合格 ${rows.length} 組`); process.exit(bad.length ? 1 : 0);
