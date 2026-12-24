def load(q):
    global p,s; p=q; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
def save(): open(p,'w').write(s)
load('game/js/moves_life.js')
R("import { pose, clip, ZERO } from './char.js';","import { pose, clip, ZERO } from './char.js';\nimport { M as M0, ST as ST0 } from './moves.js';")
R("  none: pose(s, { yaw: -.1, ln: .22,","  axe: pose(ST0.soldier, {}), pike: pose(ST0.spear, {}),\n  none: pose(s, { yaw: -.1, ln: .22,")
R("  stack: pose(s, { ln: .22,","""  carry: pose(s, { ln: .10, R: [-.22, .02, .10], B: [-.1, .5, -.86], L: [.25, -.40, .12], hp: .02 }), pole8: pose(s, { ln: .04, R: [-.26, -.06, .20], B: [0, 1, -.06], L: [.24, -.40, .10] }),
  sit: pose(s, { hy: -.62, ln: .34, yaw: 0, R: [-.16, -.26, .34], B: [.3, .2, .9], L: [.16, -.24, .36], fL: [.20, .02, .42, .0], fR: [-.20, .02, .38, .0], hp: .20 }), sleep: pose(s, { hy: -.66, ln: .72, yaw: .06, tw: .10, sd: .08, R: [-.20, -.34, .26], B: [.4, 0, .9], L: [.18, -.32, .28], fL: [.22, .02, .40, .0], fR: [-.18, .02, .34, .1], hp: .62, hh: .2 }),
  chop: pose(s, { ln: .20, hy: -.06, R: [-.20, -.10, .28], B: [.0, .5, .86], L: [.06, -.16, .34], fL: [.15, 0, .16, 0], fR: [-.16, 0, -.14, .1], hp: .24 }), loot: pose(s, { hy: -.44, ln: .62, yaw: .06, R: [-.18, -.42, .42], B: [.4, 0, .9], L: [.16, -.46, .42], fL: [.16, .02, .18, .2], fR: [-.17, .03, -.24, .9], hp: .26 }),
  stack: pose(s, { ln: .22,""")
R("  // 槍の番：石突きで","""  // ---- 野の者たち ----
  // 見張り：手を額にかざし、左から右へ。時々、背を確かめる
  jy_scan: at('pole8', b => [{ t: .5, L: [.06, .24, .26], hp: -.10, hh: -.5, ln: .0, e: 'io' }, { t: 2.0, hh: .7, yaw: .10, e: 'io' }, { t: 2.5, L: [.24, -.36, .12], hh: .2, e: 'io' }, { t: 3.1, yaw: .5, tw: .4, hh: 1.0, e: 'io' }, { t: 3.7 }, rest(b, 4.4)], {}),
  jy_scan2: at('carry', b => [{ t: .6, hh: -.7, hp: -.06, ln: .04, e: 'io' }, { t: 1.6, hh: .75, e: 'io' }, { t: 2.2, L: [.20, -.02, .30], hp: .1, hh: .2 }, { t: 2.8, L: [.05, .10, .22], hp: .22, e: 'io' }, rest(b, 3.6)], {}),
  // 火のまわり：手をかざす、薪をつつく、うつらうつら
  js_warm: at('sit', b => [{ t: .9, R: [-.12, -.10, .50], L: [.12, -.08, .52], ln: .42, e: 'io' }, { t: 2.4, R: [-.10, -.12, .50], L: [.14, -.10, .50] }, { t: 3.0, R: [-.04, -.12, .34], L: [.04, -.12, .34], hp: .3 }, { t: 3.6, R: [-.07, -.10, .34], L: [.06, -.13, .34] }, { t: 4.2, R: [-.04, -.12, .34], L: [.04, -.10, .34] }, rest(b, 5.2)], {}),
  js_poke: at('sit', b => [{ t: .7, ln: .52, R: [-.14, -.22, .56], B: [.05, -.2, 1], e: 'io' }, { t: 1.0, R: [-.10, -.24, .60] }, { t: 1.3, R: [-.16, -.20, .54] }, { t: 1.6, R: [-.10, -.24, .60] }, rest(b, 2.6)], { at: [1.0, 1.6] }),
  js_doze: at('sit', b => [{ t: 1.8, ln: .56, hp: .58, hh: .15, e: 'io' }, { t: 3.0, ln: .62, hp: .66, e: 'io' }, { t: 3.18, ln: .40, hp: .05, e: 'out' }, { t: 3.9, hh: .5, e: 'io' }, { t: 4.6, hh: -.4, e: 'io' }, rest(b, 5.6)], {}),
  js_sleep: at('sleep', b => [{ t: 1.6, ln: .75, hp: .64, e: 'io' }, { t: 3.4, ln: .70, hp: .61, e: 'io' }, rest(b, 5.0)], {}),
  // 亡骸や荷を漁る
  jq_loot: at('loot', b => [{ t: .4, R: [-.10, -.52, .50], e: 'io' }, { t: .8, L: [.06, -.54, .48], R: [-.22, -.46, .40], e: 'io' }, { t: 1.2, R: [-.06, -.54, .50], L: [.20, -.46, .40], e: 'io' }, { t: 1.7, R: [-.08, -.14, .30], hp: .34, ln: .44, e: 'io' }, { t: 2.6, R: [-.08, -.12, .28], hp: .40 }, { t: 3.0, R: [-.36, -.40, .10], hh: -.4 }, rest(b, 3.8)], { at: [.8, 1.2] }),
  jq_peek: at('loot', b => [{ t: .5, ln: .30, hp: -.14, hh: .8, e: 'io' }, { t: 1.5, hh: -.8, e: 'io' }, rest(b, 2.3)], {}),
  // 割る・打つ・削る
  jq_chop: at('chop', b => [{ t: .5, ln: -.12, hy: .0, yaw: -.15, tw: -.15, R: [-.18, .36, -.02], B: [0, .5, -.85], L: [.10, .24, .10], hp: .0, e: 'io' }, { t: .62, ln: -.15, e: 'lin' }, { t: .82, ln: .52, hy: -.16, yaw: .02, tw: .04, R: [-.05, -.26, .48], B: [.02, -.3, .95], L: [.06, -.24, .44], hp: .24, e: 'in' }, { t: 1.05 }, rest(b, 1.7)], { at: [.82] }),
  // 槍の番：石突きで""")
R("const on_ = n => ({ ok: f => f.grip_ === n, prep: f => f.equip?.({ short: 'hammer', long: 'spade', hang: 'lantern', none: '' }[n]) });","for (const n of ['s_chop', 's_wide', 's_thrust']) MF[n] = M0[n]; MF.s_chop.st = MF.s_wide.st = HOLD.axe; MF.s_thrust.st = HOLD.pike; MF.s_wide.dir2 = 'h';\nconst on_ = n => ({ ok: f => f.grip_ === n, prep: f => f.equip?.({ short: 'hammer', long: 'spade', hang: 'lantern', none: '', axe: 'axe', pike: 'pike' }[n]) });")
R("c: ['lr_lamp'], ...on_('hang') }];","c: ['lr_lamp'], ...on_('hang') }, { w: 3, near: 0, far: 1.9, c: ['s_chop'], ...on_('axe') }, { w: 2, near: 0, far: 1.8, c: ['s_wide'], ...on_('axe') }, { w: 3, near: .4, far: 2.5, c: ['s_thrust'], ...on_('pike') }];")
save()

load('game/js/jobs.js')
R("spear: { geo: c => [c.W.env.spear.g, c.W.steel], hold: 'long', len: 1.5 },","spear: { geo: c => [c.W.env.spear.g, c.W.steel], hold: 'long', len: 1.5 }, pike: { geo: c => [c.W.env.spear.g, c.W.steel], hold: 'pike', len: 1.5 }, axe: { geo: c => [c.W.env.axe.g, c.W.steel], hold: 'axe', len: 1.0 },")
R("const J = f.J = { ...j, K: Kd,","const J = f.J = { ...j, K: Kd, eye: j.eye,")
R("J.it = Kd.plan(f, J); equip(f, j.prop ?? Kd.tool);","J.it = Kd.plan(f, J); if (Kd.eye || j.eye) f.eye = j.eye ?? Kd.eye; if (j.with) f.lead8 = j.with; equip(f, d.prop ?? j.prop ?? Kd.tool);")
R("f.st = Kd.stand; f.buf.set(f.st);","f.st = J.stand = (typeof Kd.stand === 'function' ? Kd.stand(f, J) : Kd.stand); f.buf.set(f.st);")
R("J.K !== JOB.water && J.K !== JOB.patrol && J.K !== JOB.keys)","J.K !== JOB.water && J.K !== JOB.patrol && J.K !== JOB.keys && !J.K.free)")
R("    haul: { tool: 'futon'","""    // ---- 野の者たち（tools/deai.py が組み合わせて置く）。立って待つ者は居ない ----
    // 見張り：持ち場のまわりの三〜四点を歩き、かざした手で遠くを見る。遠くまで見え、気づくと声で 30m の仲間を起こす
    watch: { tool: 'axe', free: 1, eye: 24, stand: f => f.tool === 'pike' || f.tool === 'spear' ? POSE.pole8 : POSE.carry, place: (f, J) => J.at,
      *plan(f, J) { const [x, z, a = 0] = J.at, r = J.r ?? 3.2, y = f.pos.y, P = [[0, 0]]; for (let i = 0; i < 9 && P.length < 4; i++) { const b = a + rnd(-2.2, 2.2), q = [Math.sin(b) * r * rnd(.6, 1), Math.cos(b) * r * rnd(.6, 1)]; if (Math.abs(gy(x + q[0], z + q[1], y + 1) - y) < 1.1) P.push(q); } const pk = J.stand === POSE.pole8; yield wait(rnd(0, 2)); for (let i = 0;; i++) { const q = P[i % P.length]; yield go([x + q[0], z + q[1]], { sp: rnd(.8, 1.1) }); yield act(pk ? Math.random() < .4 ? 'jg_butt' : 'jy_scan' : 'jy_scan2', { face: a + rnd(-.9, .9), sp: rnd(.85, 1.15) }); } }, hit(f, J, ctx) { snd(ctx, 'stone', f, f.pos.clone(), undefined, .45); } },
    // 列：先頭は path を行き来する。後ろの者は with に先頭の id、back に何m後ろか。先頭が倒れても、次の者が道を続ける
    march: { tool: 'axe', free: 1, eye: 17, stand: f => f.tool === 'pike' || f.tool === 'spear' ? POSE.pole8 : f.hang ? LAMP : POSE.carry, place: (f, J) => { const p = J.path[0], q = J.path[1] ?? p, a = Math.atan2(q[0] - p[0], q[1] - p[1]), b = J.back ?? 0; return [p[0] - Math.sin(a) * b, p[1] - Math.cos(a) * b, a]; },
      *plan(f, J) { const L = J.path, n = L.length, ring = J.loop || Math.hypot(L[0][0] - L[n - 1][0], L[0][1] - L[n - 1][1]) < 4; let i = J.pi ?? 1, s = 1; for (;;) { const m = J.with && who.get(J.with); if (m && !m.dead) { yield { fol: m, t8: J.back ?? 2 }; J.pi = m.J.pi ?? i; continue; } const p = L[J.pi = Math.max(0, Math.min(n - 1, i))]; yield go(p, { sp: J.sp ?? 1.15 }); if (p[2]) yield act(J.stand === POSE.pole8 ? 'jy_scan' : J.stand === LAMP ? 'jn_lift' : 'jy_scan2', { sp: rnd(.9, 1.1) }); i += s; if (i >= n || i < 0) { if (ring) i = 0; else { s = -s; i += 2 * s; } } } },
      foot(f, J, ctx) { J.ft = (J.ft ?? 0) + 1; if (J.snd && J.ft % 2 === 0) snd(ctx, J.snd, f, f.pos.clone(), undefined, .7); } },
    sit: { tool: 'axe', eye: 9, stand: POSE.sit, place: (f, J) => J.at, *plan(f, J) { yield wait(rnd(0, 2)); for (;;) { const u = Math.random(); yield act(u < .4 ? 'js_warm' : u < .7 ? 'js_doze' : 'js_poke', { sp: rnd(.85, 1.1) }); } }, hit(f, J, ctx) { const q = J.fire ? v(J.fire[0], f.pos.y + (J.fire[2] ?? .2), J.fire[1]) : null; if (q) for (let i = 0; i < 8; i++) ctx.FX.add(q, { x: rnd(-.4, .4), y: rnd(.6, 1.8), z: rnd(-.4, .4) }, [5, 2.2, .6, .9], rnd(.008, .02), rnd(.4, 1.1), -1.2, 1, .6); } },
    // 眠る者：目は見えない。足音と刃の音でだけ起きる。歩いて近づけば、起きる前に斬れる
    sleep: { tool: 'axe', eye: 1.6, deep: 1, stand: POSE.sleep, place: (f, J) => J.at, *plan(f, J) { for (;;) yield act('js_sleep', { sp: rnd(.8, 1.1) }); } },
    loot: { tool: 'axe', eye: 8, stand: POSE.loot, place: (f, J) => J.at, *plan(f, J) { yield wait(rnd(0, 1.5)); for (;;) { for (let n = rnd(2, 5) | 0; n > 0; n--) yield act('jq_loot', { sp: rnd(.85, 1.15) }); yield act('jq_peek', { sp: rnd(.9, 1.1) }); } }, hit(f, J, ctx) { ctx.A.play?.('foley/leather', { p: f.body.wp('handR', v()), dB: -12, r: rnd(.9, 1.2) }); } },
    chop: { tool: 'axe', loud: .8, eye: 11, stand: POSE.chop, place: (f, J) => J.at, *plan(f, J) { yield wait(rnd(0, 2)); for (;;) { for (let n = rnd(3, 7) | 0; n > 0; n--) yield act('jq_chop', { sp: rnd(.85, 1.1) }); yield wait(rnd(1.2, 3.5)); } }, hit(f, J, ctx) { const p = f.body.tip.clone(); f.loudT = ctx.T; if (J.mat === 'wood') snd(ctx, 'strip', f, p, undefined, .8); else snd(ctx, 'stone', f, p, undefined, .9); for (let n = 0; n < 7; n++) ctx.FX.add(p, { x: rnd(-1, 1), y: rnd(.5, 1.8), z: rnd(-1, 1) }, J.mat === 'ice' ? [.55, .62, .66, .8] : J.mat === 'wood' ? [.26, .20, .13, .9] : [.24, .22, .20, .8], rnd(.01, .035), .6, -8); } },
    haul: { tool: 'futon'""")
R("    if (s.w) { if (s.t >= s.w) J.step = null; return [0, 0]; }","""    if (s.w) { if (s.t >= s.w) J.step = null; return [0, 0]; }
    if (s.fol) { const m = s.fol; if (m.dead || s.t > 6) { J.step = null; return [0, 0]; } const T8 = m.trail8 ?? []; if (m.aggro && !f.aggro && m.seen) { f.sus = Math.max(f.sus, .7); f.seen ??= { ...m.seen }; f.seenT = ctx.T; } let l = s.t8, q = null; for (let i = T8.length - 1; i > 0; i--) { l -= Math.hypot(T8[i][0] - T8[i - 1][0], T8[i][1] - T8[i - 1][1]); if (l <= 0) { q = T8[i - 1]; break; } } if (!q) { const d = ctx.near(f, m); if (d < s.t8 + .3) return [0, 0]; q = [m.pos.x, m.pos.z]; } const g = Math.hypot(q[0] - f.pos.x, q[1] - f.pos.z); return g < .25 ? [0, 0] : walk(f, q, Math.min(2.4, .9 + g * .6), dt) ?? [0, 0]; }""")
R("    const J = f.J, T = ctx.T; if (f.home_)","    const J = f.J, T = ctx.T; if (J.K === JOB.march && !J.with) { const Q = f.trail8 ??= [], e = Q.at(-1); if (!e || Math.hypot(e[0] - f.pos.x, e[1] - f.pos.z) > .4) { Q.push([f.pos.x, f.pos.z]); if (Q.length > 60) Q.shift(); } } if (f.home_)")
# 眠り：起きるのに時間が掛かる
R("(up && f.t > .65 || d < 1.3)","(up && f.t > (J?.K.deep ? 1.5 : .65) || d < 1.3 && !J?.K.deep)")
R("if (d < f.eye && off < 1.0 &&","if (d < f.eye && off < (f.J?.K.eye > 20 ? 1.25 : 1.0) &&"); R("d < 26 && Math.abs(P.pos.y - f.pos.y) < (P.cl ? 14 : 5)","d < Math.max(26, f.eye + 2) && Math.abs(P.pos.y - f.pos.y) < (P.cl || P.gl ? 20 : f.J?.K.eye > 20 ? 14 : 5)")
R("near(o, f) < (f.def?.site?.yose?.wake ?? 9))","near(o, f) < (J?.K === JOB.watch ? 30 : f.def?.site?.yose?.wake ?? 9))")
save()
