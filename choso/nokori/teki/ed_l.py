import re
p='game/js/lords.js'; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)>=1,(a[:80]); s=s.replace(a,b)
R("//  白塩 白塩の灯守","//  葦  聴き女 オルス      ：目が無い。鳴った所を叩く。走る・斬る・転がる、の足もとが鳴る。鳴らして、静かに離れれば、手が床に食い込む（3秒）。鳴らずにいると、声を広げて探す\n//  白塩 白塩の灯守")
# 影を散らす時は、ねらいが外れるように
R("dead8.push(s); }\n  const dead8 = [];","s.dead = s.hid = s.under = 1; dead8.push(s); }\n  const dead8 = [];")
R("if (ctx.lock === s) ctx.unlock?.(f); }","}")
R("s.body.dispose(); s.dispose?.(); if (ctx.lock === s) ctx.unlock?.(); } }, clear() { dead8.length = 0; } };","s.body.dispose(); s.dispose?.(); } fires(dt, ctx); }, clear(ctx) { while (dead8.length) dead8.pop().body.dispose(); fire = []; } };")
R("E.G.board8 ?? E.C.W.env.sword?.g ?? E.C.W.env.spear.g, E.C.W.steel], [], 1.25, 1)","E.G.wedgeknife, E.MT.prop], [], 1.20, 1.05)")
R("ctxA(ctx, 'water/splash', s.pos, { dB: 2 });","ctxA(ctx, 'water/plunge', s.pos, { dB: 2 });")
# 主の始まりの一言
R("ctx.startFight?.(f); A.roar?.(); ctx.shake(.5); f.cd = 1.4; f.wk8 = T; }","ctx.startFight?.(f); A.roar?.(); ctx.shake(.5); f.cd = 1.4; f.wk8 = T; o.wake?.(f, ctx); if (o.say) ctx.tip(o.say, 3.2); }")
for k,t in [("name: '渡し守 ヤソ'","櫂が床を突く　その数で、次の手が決まる"),("name: '水鏡の縁を守る二人'","一人は水の影　影の足もとには、輪が立たない"),("name: '炉の乳母 カグラ'","赤いうちは刃が通らない　火を使わせて、冷ます"),("name: '底荷の番 ウロ'","走り出したら曲がれない　立った石を、間に挟む"),("name: '帰らぬ船長 シグレ'","雪に消えたら、鳴る灯の方から来る")]: R(k,k+f", say: '{t}'")
# カグラ：冷えた後の一回り
a=s.index("      if (f.cold && !f.c) {"); b=s.index("if (f.cn === 'kg_heat') {",a); e=s.index("return null; } });",b)
s=s[:a]+"""      const hz = f.hz8; hz.position.set(ar.x, gy(ar.x, ar.z, ar.y + 1) + .5, ar.z); hz.material.opacity = f.cold ? .9 + .1 * S(T * 5) : .35; hz.scale.setScalar(f.cold ? 4.2 : 2.6); if (Math.random() < dt * (f.cold ? 26 : 7)) ctx.FX.add(hz.position.clone().add(v(rnd(-.8, .8), 0, rnd(-.8, .8))), { x: 0, y: rnd(1, 3), z: 0 }, [5, 2, .5, .9], rnd(.02, .06), rnd(.6, 1.3), -1, 1, .5);
      if (!f.cold) f.heat = Math.max(0, f.heat - dt * .008);
      if (f.cold && !f.c) { const x = ar.x - f.pos.x, z = ar.z - f.pos.z, l = Math.hypot(x, z), d = ctx.near(f, P) - f.r - P.r; f.cd -= dt; if (f.cd <= 0 && d < 2.6 && !P.dead && Math.abs(ctx.wrap(ctx.angTo(f, P) - f.face)) < .9) { act(f, Math.random() < .5 ? ['kg_press'] : ['kg_arm']); f.cd = 3.4; return null; } if (l > 1.4) { f.turn(Math.atan2(x, z), 2, dt); const q = d < 2.2 ? .8 : 1.35; return [x / l * q, z / l * q]; } f.cut8 = 0; f.play('kg_heat'); return null; } // 炉へ、ゆっくり戻る
      if (f.cn === 'kg_heat') { if (f.cut8 >= 3 && f.t < 3) { f.cut8 = 0; f.cut9 = (f.cut9 ?? 0) + 1; if (f.cut9 <= 1) { f.play('kg_cold'); return null; } } f.heat = Math.max(f.heat, cl((f.t - .6) / 2.4, 0, 1)); if (f.t > 3.0 && f.cold) { f.cold = 0; f.cut9 = 0; f.heat = 1; f.dmg /= .8; ctx.A.roar?.(); ctx.ring(f.pos.clone(), 9, 11, 16 * f.dmg); } } return null;"""+s[e+len("return null;"):]
R("if (f.cold || f.open) return r;","if (f.cold || f.open) { f.cut8 = (f.cut8 ?? 0) + 1; return r; }")
R("f.c0 = f.body.mat.color.clone(); const h0","f.c0 = f.body.mat.color.clone(); const hz = f.hz8 = new THREE.Sprite(s.material.clone()); ctx.R.scene.add(hz); const h0")
R("    think(f, dt, ctx, ar) {\n      const { P, T } = ctx; f.glow","    free(f) { f.hz8.removeFromParent(); },\n    think(f, dt, ctx, ar) {\n      const { P, T } = ctx; f.glow")
# オルス
orusu = r"""
  // ---- 葦：聴き女 ----  目は使わない。f.snd＝最後に鳴った所。走る・斬る・転がる・落ちるの、足もとが鳴る
  const NOISY = 2.6;
  function hear(f, dt, ctx) {
    const { P, T } = ctx, q = f.e8 ??= { x: P.pos.x, z: P.pos.z, v: 0, cn: '', t: -9 }, sp = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) / Math.max(dt, 1e-3); q.x = P.pos.x; q.z = P.pos.z; if (sp < 30) q.v += (sp - q.v) * Math.min(1, dt * 10);
    let n = 0; if (P.cn !== q.cn) { q.cn = P.cn; q.sw = 0; if (P.cn === 'roll' || P.cn === 'back') n = 1; } if (P.fl?.sw && !q.sw) { q.sw = 1; n = 1; } if (q.air && !P.inAir) n = 1; q.air = P.inAir; if (P.cn !== 'roll' && q.v > NOISY && T - q.t > .32) n = 1; if (f.hit8) { f.hit8 = 0; n = 1; }
    if (n) { q.t = T; f.snd = { p: P.pos.clone(), t: T }; (f.last3 ??= []).unshift(f.snd); f.last3.length = Math.min(3, f.last3.length); ctx.ring(P.pos.clone(), 1.7, 4, 0); }
  }
  lord('boss_ashi_orusu', { p: 'or', mesh: 'giant', name: '聴き女 オルス', say: '目は無い　鳴った所を叩く', end: '聴く者が居なくなって、水が静まる', tint: [.78, 1.0, .92], tr: 2.6, cd: [.8, .8], gap: { lo: 1, hi: 4, walk: 1.6, run: 2.4, side: 0 },
    body: { sc: 3.3, r: .46, h: 1.6, hp: 1650, pz: 170, echo: 2800, quake: .16 }, arm(f) { strap(f, [E.G.none, E.MT.string], [], .5); for (const s of [-1, 1]) { const m = new THREE.Mesh(E.G.shroud, E.MT.prop); m.position.set(.10 * s, .10, -.02); m.rotation.set(0, s * 1.2, s * .5); m.scale.setScalar(.42); m.castShadow = true; f.body.b.head.add(m); } },
    make(f, ctx) { const y = gy(f.pos.x, f.pos.z, f.pos.y + 1); f.arena = { x: f.pos.x, z: f.pos.z, w: 14, l: 14, y, own8: 1 }; const h0 = f.onHit; f.onHit = h => { f.hit8 = 1; return h0?.(h) ?? h; }; }, wake(f, ctx) { f.snd = { p: ctx.P.pos.clone(), t: ctx.T }; f.qt = ctx.T; },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx; hear(f, dt, ctx); const c = f.c, s = f.snd ??= { p: P.pos.clone(), t: T }, a = Math.atan2(s.p.x - f.pos.x, s.p.z - f.pos.z), far = Math.hypot(s.p.x - f.pos.x, s.p.z - f.pos.z), cx = Object.create(ctx, { P: { value: { ...P, pos: s.p, r: P.r } } });
      if (c?.snd8) { const [t0, t1, r, dm] = c.snd8; if (f.t < t0) f.turn(a, 3.6, dt); else if (!f.fl.lk) { f.fl.lk = 1; f.at8 = s.p.clone(); f.lk8 = T; shot({ k: 'zone', kind: 'rock', p: f.at8.clone().setY(f.at8.y + .5), r, tell: t1 - t0, dm: dm * f.dmg, ps: 62 }); } const L = Math.hypot((f.at8 ?? s.p).x - f.pos.x, (f.at8 ?? s.p).z - f.pos.z); let w = 0; if (f.fl.lk && f.t < t1) { f.turn(Math.atan2(f.at8.x - f.pos.x, f.at8.z - f.pos.z), 5, dt); w = cl((L - 2.5) / Math.max(.12, t1 - f.t), 0, 11); }
        if (f.t >= t1 && !f.fl.dn) { f.fl.dn = 1; ctx.A.slam?.(1); ctx.shake(.7); ctx.vib(30); const D = Math.hypot(P.pos.x - f.at8.x, P.pos.z - f.at8.z), left = s.t > f.lk8 && Math.hypot(s.p.x - f.at8.x, s.p.z - f.at8.z) > r + .2; f.res8 = D > r + P.r * .4 && !left ? 'or_stuck' : left ? 'or_sweep' : null; } // 静かに離れた＝食い込む／離れる音を聞いた＝そちらを払う
        if (f.t > t1 + .30 && f.res8) { const n = f.res8; f.res8 = null; f.comb = []; f.play(n); if (n === 'or_stuck') ctxA(ctx, 'work/plank_give', f.pos, { dB: 5, r: .6 }); return [0, 0]; } return [S(f.face) * w, C(f.face) * w]; }
      if (c?.drip8 && f.t > c.drip8 && !f.fl.dr) { f.fl.dr = 1; for (const [i, q] of (f.last3 ?? [s]).entries()) shot({ k: 'zone', p: q.p.clone().setY(q.p.y + .5), r: 1.7, tell: .95 + i * .25, dm: 20 * f.dmg, ps: 46 }); }
      if (c) return run(f, dt, cx);
      f.cd -= dt; f.turn(a, T - s.t < 1 ? 2.6 : .6, dt); if (P.dead) return [0, 0];
      const fr = T - s.t < 1.6, fc = Math.abs(ctx.wrap(a - f.face)) < .6;
      if (f.cd <= 0 && fr && fc) { act(f, far < 8.5 ? ['or_slam'] : ['or_drip']); f.cd = (f.phase === 2 ? .35 : .8) + rnd(0, .6); f.qt = T; return [0, 0]; }
      if (f.cd <= 0 && T - Math.max(s.t, f.qt ?? 0) > 4.2) { act(f, ['or_call']); f.cd = 1.2; f.qt = T; return [0, 0]; } // 鳴らずにいると、声で探す。声の輪に触れると、そこが鳴る
      if (fr && far > 5) return [S(f.face) * 1.7, C(f.face) * 1.7]; return [0, 0]; } });

  // 火の跡：踏んでいる間だけ熱い
  let fire = []; function fires(dt, ctx) { fire = fire.filter(q => { q.t -= dt; if (Math.random() < dt * 30) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * q.r; ctx.FX.add(q.p.clone().add(v(S(a) * r, .05, C(a) * r)), { x: 0, y: rnd(.6, 2), z: 0 }, [5, 1.8, .4, .9], rnd(.03, .09), rnd(.3, .7), -1, 1, .4); } const P = ctx.P; if (q.t > .3 && !P.dead && Math.hypot(P.pos.x - q.p.x, P.pos.z - q.p.z) < q.r && Math.abs(P.pos.y - q.p.y) < 1.2 && ctx.T - (P.fire8 ?? -9) > .7) { P.fire8 = ctx.T; ctx.hurtMe(8, 12, q.p, 0); } return q.t > 0; }); }
  E.SHOOT.coal = (f, ctx) => { const { P } = ctx, p = f.body.wp('handR', v()), n = f.phase === 2 ? 3 : 1; f.heat = Math.max(0, f.heat - .24); for (let i = 0; i < n; i++) { const to = P.pos.clone(), a = i * 2.1 + rnd(0, 6), q = i ? 2.6 : 0; to.x += S(a) * q; to.z += C(a) * q; to.y = gy(to.x, to.z, to.y + 1); const T = cl(ctx.near(f, P) / 12, .85, 1.5) + i * .18; ctx.A.swing?.(2, .8); shot({ k: 'rock', p, to, T, H: 1.8 + T * 1.6, s: 1.0 }); shot({ k: 'zone', kind: 'light', p: to.clone(), r: 1.7, tell: T, dm: 24 * f.dmg, ps: 46 }); f.fq8 = 1; (f.pend8 ??= []).push({ t: ctx.T + T, p: to.clone() }); } };
"""
s=s.replace("  // 影の後始末と、消えていく水\n",orusu+"  // 影の後始末と、火の跡\n")
R("      if (f.fl && f.c?.boom","      if (f.pend8?.length) f.pend8 = f.pend8.filter(q => T < q.t || (fire.push({ p: q.p, r: 1.3, t: 4.5 }), false));\n      if (f.fl && f.c?.boom")
open(p,'w').write(s)
p='game/js/foes.js'; s=open(p).read()
R("import { rules } from './rule.js';","import { rules } from './rule.js';\nimport { install as lords } from './lords.js';")
R("  const { P, clamp, near, A } = ctx;\n  if (kind === 'rock')","  const { P, clamp, near, A } = ctx; if (SHOOT[kind]) return SHOOT[kind](f, ctx);\n  if (kind === 'rock')")
R("function shoot(f, kind, ctx) {","const SHOOT = {}; // 主が持ち込む飛び道具（lords.js）\nfunction shoot(f, kind, ctx) {")
R("for (const k in FOES) if (!FOES[k].load) Object.assign","const LORDS = lords({ FOES, spawn, strap, rig, run, space, act, finish, FACE, gy, shot: addProjectile, glow: () => glowTex(), pillars: () => pillars, SHOOT, get G() { return G; }, get MT() { return MT; } });\nfor (const k in FOES) if (FOES[k].mesh8) Object.assign(FOES[k], { ready: () => HAVE.has(FOES[k].mesh8) && HAVE.has('props'), load: () => load(FOES[k].mesh8) });\nfor (const k in FOES) if (!FOES[k].load) Object.assign")
R("stepBits(dt); LIFE.update(dt, ctx);","stepBits(dt); LORDS.update(dt, ctx); LIFE.update(dt, ctx);")
R("export function clear() { HIGH.reset();","export function clear() { HIGH.reset(); LORDS.clear();")
open(p,'w').write(s)
p='game/js/moves_lords.js'; s=open(p).read()
R("const y = (k, o) => clip(Y, k, o)","""// 聴き女 オルス：低く屈み、両の掌を床に付けて、響きを待つ
const O = STF.boss_ashi_orusu = P({ yaw: 0, tw: 0, ln: .66, hy: -.34, R: [-.34, -.46, .44], B: [-.2, -.4, .9], L: [.34, -.46, .44], fL: [.24, 0, .24, 0], fR: [-.24, .02, -.10, .5], hp: -.35 });
const y = (k, o) => clip(Y, k, o)""")
R("g = (k, o) => clip(G, k, o);","g = (k, o) => clip(G, k, o), o8 = (k, o) => clip(O, k, o);")
R("  // ---- シグレ：雪に消え","""  // ---- オルス：鳴った所を叩く。snd8＝[ねらいを決める時, 打つ時, 半径, 痛み] ----
  or_slam: o8([{ t: .40, ln: .30, yaw: -.30, tw: -.25, R: [-.44, .10, .10], hp: -.5, hh: .3, e: 'io' }, { t: .95, ln: -.12, hy: -.10, yaw: -.55, tw: -.45, R: [-.30, .56, -.02], L: [.36, -.20, .40], hp: -.3, e: 'io' }, { t: 1.08, R: [-.30, .60, -.06], e: 'lin' }, { t: 1.25, ln: .80, hy: -.36, yaw: .15, tw: .25, R: [-.06, -.44, .58], hh: 0, fL: [.24, 0, .46, 0], fR: [-.24, .02, -.30, .5], e: 'in' }, { t: 1.75 }, rest(O, 2.8)], { snd8: [.45, 1.25, 2.3, 32], voice: .4 }),
  or_stuck: o8([{ t: .15, ln: .82, hy: -.38, R: [-.06, -.50, .56], fL: [.24, 0, .46, 0], fR: [-.24, .02, -.30, .5], hp: .1, e: 'io' }, { t: .7, ln: .60, tw: -.20, R: [-.06, -.46, .52], e: 'io' }, { t: 1.2, ln: .84, tw: .1, e: 'io' }, { t: 1.9, ln: .58, tw: -.25, e: 'io' }, { t: 2.5, ln: .82, tw: .1, e: 'io' }, { t: 3.05, ln: .20, R: [-.40, .10, .20], e: 'out' }, rest(O, 3.7)], { open: [.05, 3.0] }),
  or_sweep: o8([{ t: .50, yaw: -.90, tw: -.80, ln: .56, hy: -.30, R: [-.60, -.30, -.10], hh: .8, e: 'out' }, { t: .78, tw: -.92, e: 'lin' }, { t: .96, yaw: -.05, tw: .0, R: [-.10, -.36, .60], hh: 0, e: 'q' }, { t: 1.14, yaw: .80, tw: .85, R: [.40, -.34, .36], e: 'lin' }, { t: 1.6 }, rest(O, 2.5)], { hit: [.88, 1.16, 28, 60], seg: 'R', rad: .40, mv: [.60, 1.10, 3.2], track: .62, voice: .3, follow: 1 }),
  or_call: o8([{ t: .60, ln: -.10, hy: -.16, R: [-.60, .0, .10], L: [.60, .0, .12], hp: -.5, e: 'io' }, { t: 1.20, ln: -.20, hp: -.6, e: 'io' }, { t: 1.45, ln: .60, hp: .1, R: [-.50, -.20, .40], L: [.50, -.20, .42], e: 'q' }, { t: 2.0 }, rest(O, 2.9)], { ring: [1.40, 15, 6.5, 16], voice: .2 }),
  or_drip: o8([{ t: .60, ln: .20, R: [-.24, .14, .26], L: [.24, .14, .28], hp: .3, e: 'io' }, { t: 1.0, ln: .10, R: [-.20, .30, .22], L: [.20, .30, .24], e: 'io' }, { t: 1.2, ln: .50, R: [-.40, -.20, .48], L: [.40, -.20, .50], e: 'q' }, rest(O, 2.3)], { drip8: 1.05, voice: .3 }),
  // ---- シグレ：雪に消え""")
R("['sh', G, 3.0]]","['sh', G, 3.0], ['or', O, 3.6]]")
R("ur_sweep: 'h', sh","ur_sweep: 'h', or_sweep: 'h', sh")
s=s.rstrip()+"\nCOMBOS.boss_ashi_orusu = [{ w: 3, near: 0, far: 8, c: ['or_slam'] }, { w: 1, near: 0, far: 4, c: ['or_sweep'] }, { w: 1, near: 3, far: 14, c: ['or_call'] }, { w: 2, near: 8, far: 20, c: ['or_drip'] }];\n"
open(p,'w').write(s)
