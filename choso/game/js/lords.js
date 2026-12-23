// 六つの地の大きな主（docs/30）。体は手持ちの体を大きくして使うが、戦い方は一体ずつ別。「どう読めば勝てるか」が違う。
//  葦  渡し守 ヤソ        ：床を突く音を数える。一つ＝突き、二つ＝払い、三つ＝大波。大波の後、櫂が床から抜けない（2.6秒）
//  王都 水鏡の二人        ：二人のうち一人は水の影。足もとに水の輪が立ち、影を落とすのが本物。影を斬ると水になって散り、入れ替わる。本物を四度斬ると、影が崩れて膝をつく
//  黒砂 炉の乳母 カグラ    ：熱い間は刃がほとんど通らない。火を投げさせる（離れる）ほど早く冷える。冷え切ると崩れ、炉（場の真ん中）へ火を戻しに行く。戻る前が斬り時、戻る間に斬れば火が付かない
//  裂け目 底荷の番 ウロ    ：叩くたびに石を立てる。まっすぐしか走れない。立った石を間に挟んで突進を誘えば、石に当たって荷が崩れる（3秒）
//  霜  帰らぬ船長 シグレ   ：雪に消え、灯の鳴る方から斬り上げてくる。音の方を向いて避ければ、舵柄が氷に食い込む（2.1秒）。後半は偽の灯が混じる（本物だけが鳴る）
//  葦  聴き女 オルス      ：目が無い。鳴った所を叩く。走る・斬る・転がる、の足もとが鳴る。鳴らして、静かに離れれば、手が床に食い込む（3秒）。鳴らずにいると、声を広げて探す
//  白塩 白塩の灯守（boss_salt）は foes.js に前からある：光の筋を塩柱で遮る
import { THREE } from './engine.js';
import { MF, COMBOS } from './moves_foes.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), S = Math.sin, C = Math.cos;
export function install(E) {
  const { FOES, spawn, strap, rig, run, space, act, finish, FACE, gy, shot, glow } = E;
  const lord = (k, o) => { FOES[k] = { state: 'candidate', mesh8: o.mesh, make(ctx, d) {
    const f = spawn(ctx, { ...d, sc: undefined }, { kind: k, mesh: o.mesh, boss: 1, tough: 1, br: .9, step: 1.4, quake: .10, ...o.body, clips: { hurt: o.p + '_stag', stag: o.p + '_stag', die: o.p + '_die' } }); f.boss = true; f.name = o.name; f.end = o.end; f.sleep = 1; f.phase = 1; f.comb = []; f.tr = o.tr ?? 3.6; f.dmg = 1 + ((ctx.level?.(d.site) ?? 1) - 1) * .5; if (o.tint) f.body.mat.color.multiply(new THREE.Color(...o.tint)); o.arm(f, ctx); rig(f, ctx); f.left8 = []; const ds = f.dispose; f.dispose = () => { ds?.(); o.free?.(f, ctx); f.left8.forEach(m => { m.removeFromParent(); }); }; o.make?.(f, ctx); return f; },
    ai(f, dt, ctx) {
      const { P, T, A, near, angTo, wrap } = ctx, ar = f.arena ??= ctx.arena ?? { x: f.home.x, z: f.home.z, w: 18, l: 18, y: f.home.y }, d = near(f, P); if (d > 170) { f.body.root.visible = false; return; } f.body.root.visible = !f.under; if (!f.under && f.pos.y < ar.y - .6) f.pos.y = ar.y;
      if (f.sleep) { f.anim(dt, t => { t[1] = -.34; t[5] = .42; t[26] = .5; t[25] = 0; t[23] = -.30; t[24] = .8; t[19] = .24; }); if (!P.dead && Math.abs(P.pos.x - ar.x) < ar.w - 1 && Math.abs(P.pos.z - ar.z) < ar.l - 1 && Math.abs(P.pos.y - ar.y) < 6) { f.sleep = 0; f.arena = ar; ctx.startFight?.(f); A.roar?.(); ctx.shake(.5); f.cd = 1.4; f.wk8 = T; o.wake?.(f, ctx); if (o.say) ctx.tip(o.say, 3.2); } return; }
      if (f.phase === 1 && f.hp < f.max * .55 && !f.c?.hit && !f.c?.open && !f.under) { f.phase = 2; A.roar?.(); ctx.shake(.7); ctx.ring(f.pos.clone(), 7, 10, 0); f.cd = .6; o.half?.(f, ctx); }
      const r0 = o.think?.(f, dt, ctx, ar); let r = r0; if (r === 1) return; if (!r) { if (f.c) r = run(f, dt, ctx); else { f.cd -= dt; if (P.dead) r = [0, 0]; else { if (f.cd <= 0 && Math.abs(wrap(angTo(f, P) - f.face)) < .65) { const g = d - f.r - P.r, L = COMBOS[k].filter(q => g >= q.near && g <= q.far && (!q.p || f.phase === q.p) && (!q.ok || q.ok(f))), M = L.filter(q => q.c.join() !== f.last); const Q = M.length ? M : L; if (Q.length) { let u = Math.random() * Q.reduce((s, q) => s + q.w, 0); for (const q of Q) if ((u -= q.w) <= 0) { f.last = q.c.join(); f.seq8 = q.c; act(f, q.c); break; } f.cd = (f.phase === 2 ? o.cd[0] * .6 : o.cd[0]) + rnd(0, o.cd[1]); r = [0, 0]; } } r ??= space(f, dt, ctx, o.gap); } } }
      if (!f.dead) finish(f, dt, ctx, ...r);
    } }; };
  const ctxA = (ctx, n, p, o) => ctx.A.play?.(n, { p: p.clone(), ...o });

  // この技の間に、本当に傷を負わせたか（転がりでくぐられたのは、当たりに数えない）
  const got = (f, P) => { f.fl.h0 ??= P.hp; f.fl.h0 = Math.max(f.fl.h0, P.hp); return P.hp < f.fl.h0 - .5; };

  // ---- 葦：櫂の拍 ----
  lord('boss_ashi_yaso', { p: 'ya', mesh: 'monk', name: '渡し守 ヤソ', say: '櫂が床を突く　その数で、次の手が決まる', end: '渡し賃は、もう要らない', tint: [.55, .60, .58], tr: 3.2, cd: [.9, .8], gap: { lo: 1.4, hi: 3.6, walk: 1.7, run: 3.6, side: .5 },
    body: { sc: 1.85, r: .40, h: 2.0, hp: 1500, pz: 130, echo: 2600 }, arm(f) { strap(f, [E.G.staff, E.MT.prop], [], 1.85, 1.45); },
    think(f, dt, ctx) { const c = f.c, T8 = ctx.T; if (c?.knock8 && f.t > c.knock8 && !f.fl.kn) { f.fl.kn = 1; const p = f.pos.clone(); ctxA(ctx, 'impact/wood_hammer', p, { dB: 4, r: .55, ref: 9, max: 90 }); ctx.ring(p, 2.2, 5, 0); ctx.shake(.12); f.beat8 = (f.beat8 ?? 0) + 1; if (f.phase === 2) f.wait8 = [0, 0, .22, .38][Math.random() * 4 | 0]; } // 後半は、拍の間が揺れる
      if (c?.knock8 && f.wait8 > 0 && f.t > c.chain - .06) { f.wait8 -= dt; f.t = c.chain - .06 - dt; } if (f.cn === 'ya_wave' && f.t > .98 && f.phase === 2 && !f.fl.w2) { f.fl.w2 = 1; const L = FACE(f); for (const s of [-1, 1]) shot({ k: 'front', p: f.pos.clone().add(v(L.z * 3.4 * s + L.x, 0, -L.x * 3.4 * s + L.z)), dir: f.face + .22 * s, w: 1.7, len: 15, sp: 8, tell: .75, dm: 22 * f.dmg, ps: 62, h: 1.35 }); }
      if (f.cn === 'ya_stuck' && !f.fl.st && T8 - (f.got8 ?? -9) < 1.2) { f.c = null; f.cn = ''; f.cd = .5; return null; } // 当たった櫂は、床まで届かない
      if (f.cn === 'ya_wave' && got(f, ctx.P)) f.got8 = T8;
      if (f.cn === 'ya_stuck') { f.turn(f.face, 0, dt); if (!f.fl.st) { f.fl.st = 1; ctxA(ctx, 'work/plank_give', f.pos, { dB: 4, r: .7 }); } } return null; } });

  // ---- 王都：水鏡 ----
  const twinArm = f => { strap(f, [E.G.wedgeknife, E.MT.prop], [], 1.20, 1.05); };
  lord('boss_oto_mizukagami', { p: 'mi', mesh: 'knight', name: '水鏡の縁を守る二人', say: '一人は水の影　影の足もとには、輪が立たない', end: '水が、一人ぶんの影を映している', tint: [.85, 1.05, 1.15], cd: [.7, .7], gap: { lo: .8, hi: 2.4, walk: 2.1, run: 4.2, side: .8 },
    body: { sc: 1.45, r: .38, h: 1.9, hp: 2300, pz: 120, echo: 2600 }, arm: twinArm,
    make(f, ctx) { f.cut8 = 0; const h0 = f.onHit; f.onHit = h => { const r = h0?.(h) ?? h; if (!f.open && !f.sleep) { f.cut8++; if (f.cut8 >= 4 && f.sh8) { f.cut8 = 0; fade(f, ctx); f.open = 1; f.comb = []; f.play('mi_stag'); } } return r; }; },
    half(f) { f.quick8 = 1; }, free(f, ctx) { gone(f, ctx); },
    think(f, dt, ctx) { const T = ctx.T; if (!f.sh8 && !f.open && T > (f.shT ?? T - 1)) shade(f, ctx); // 足もとの水の輪：本物だけ
      if (Math.hypot(f.vx, f.vz) > .4 || f.c) { f.rp8 = (f.rp8 ?? 0) + dt; if (f.rp8 > .42) { f.rp8 = 0; ctx.ring(f.pos.clone(), 1.5, 2.2, 0); ctxA(ctx, 'water/drip', f.pos, { dB: -4 }); } } return null; } });
  // 影：同じ姿で同じ技を出すが、水の輪も影も落とさない。斬ると水になって散る
  function shade(f, ctx) {
    const { P } = ctx, a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) + (Math.random() < .5 ? 2.2 : -2.2), q = v(P.pos.x + S(a) * 4.5, f.pos.y, P.pos.z + C(a) * 4.5), ar = f.arena; if (ar) { q.x = cl(q.x, ar.x - ar.w + 1, ar.x + ar.w - 1); q.z = cl(q.z, ar.z - ar.l + 1, ar.z + ar.l - 1); }
    const s = f.sh8 = spawn(ctx, { ...f.def, x: q.x, z: q.z, y: q.y, a: a + Math.PI, sc: undefined }, { kind: 'boss_oto_mizukagami', mesh: 'knight', sc: 1.45, r: .38, h: 1.9, hp: 1e9, pz: 1e9, echo: 0, boss: 1, tough: 1, br: .9, step: 0, clips: { hurt: 'mi_stag', stag: 'mi_stag', die: 'mi_die' } }); s.name = ''; s.shade8 = f; s.dmg = f.dmg * .7; s.tr = f.tr; s.comb = []; s.body.mat.color.copy(f.body.mat.color); twinArm(s); rig(s, ctx); s.body.mesh.castShadow = false; s.body.weapon && (s.body.weapon.castShadow = false); s.onStep = () => { }; s.cd = rnd(.8, 1.4); s.aggro = 1; s.arena = f.arena;
    s.onHit = h => { fade(f, ctx); return { ...h, dm: 0, ps: 0, blocked: 1 }; }; s.ext = { ai(q, dt, c) { if (f.dead || f.sh8 !== s) return; const d = c.near(q, c.P); if (q.c) { finish(q, dt, c, ...run(q, dt, c)); return; } q.cd -= dt; const g = d - q.r - c.P.r; if (q.cd <= 0 && !c.P.dead && g < 2.6 && !(f.c?.hit) && Math.abs(c.wrap(c.angTo(q, c.P) - q.face)) < .6) { act(q, Math.random() < .6 ? ['mi_cut', 'mi_back'] : ['mi_drop']); q.cd = rnd(1.0, 2.0); } finish(q, dt, c, ...space(q, dt, c, { lo: .8, hi: 2.4, walk: 2.1, run: 4.2, side: -.8 })); } }; ctx.foes.push(s); for (let i = 0; i < 24; i++) ctx.FX.add(s.pos.clone().setY(s.pos.y + rnd(.1, 2)), { x: rnd(-.6, .6), y: rnd(.5, 2), z: rnd(-.6, .6) }, [.5, .6, .66, .7], .06, .7, -6);
  }
  function gone(f, ctx) { const s = f.sh8; f.sh8 = null; if (!s) return; const i = ctx.foes.indexOf(s); if (i >= 0) ctx.foes.splice(i, 1); s.body.dispose(); s.dispose?.(); }
  function fade(f, ctx) { const s = f.sh8; if (!s) return; ctx.splash(s.pos, 40, 2); ctxA(ctx, 'water/plunge', s.pos, { dB: 2 }); f.shT = ctx.T + (f.quick8 ? 1.4 : 2.6); f.q8 = s; s.fadeT = 1; f.drop8 = 1; f.sh8 = null; s.dead = s.hid = s.under = 1; dead8.push(s); }
  const dead8 = [];

  // ---- 黒砂：熱さ ----
  lord('boss_kuro_kagura', { p: 'kg8', mesh: 'giant', name: '炉の乳母 カグラ', say: '赤いうちは刃が通らない　火を使わせて、冷ます', end: '鐘は、割れずに冷めた', tint: [1.1, .62, .45], tr: 2.6, cd: [.7, .7], gap: { lo: 1.4, hi: 3.0, walk: 1.7, run: 3.0, side: .35 },
    body: { sc: 2.75, r: .42, h: 1.95, hp: 1750, pz: 170, echo: 3000 }, arm(f) { strap(f, [E.G.none, E.MT.string], [], .5); },
    make(f, ctx) { f.heat = 1; const s = f.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: new THREE.Color(3, 1.1, .3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(1.5); s.position.set(0, .02, .16); f.body.b.chest.add(s); f.c0 = f.body.mat.color.clone(); const hz = f.hz8 = new THREE.Sprite(s.material.clone()); ctx.R.scene.add(hz); const h0 = f.onHit; f.onHit = h => { const r = h0?.(h) ?? h; if (f.cold || f.open) { f.cut8 = (f.cut8 ?? 0) + 1; return r; } ctx.spark(h.at ?? f.pos, 12); return { ...r, dm: r.dm * (.22 + .4 * (1 - f.heat)), ps: r.ps * .4 }; }; },
    free(f) { f.hz8.removeFromParent(); },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx; f.glow.material.opacity = f.heat * (.8 + .2 * S(T * 7)); f.body.mat.color.copy(f.c0).lerp(new THREE.Color(.42, .42, .46), 1 - f.heat); if (!f.cold && Math.random() < dt * 14 * f.heat) ctx.FX.add(f.body.wp('chest', v()), { x: rnd(-.8, .8), y: rnd(.8, 2.4), z: rnd(-.8, .8) }, [5, 2, .5, .9], rnd(.02, .05), rnd(.5, 1.1), -1, 1, .5);
      if (f.pend8?.length) f.pend8 = f.pend8.filter(q => T < q.t || (fire.push({ p: q.p, r: 1.3, t: 4.5 }), false));
      if (f.fl && f.c?.boom && f.t > f.c.boom[0] && !f.fl.ht) { f.fl.ht = 1; f.heat = Math.max(0, f.heat - .06); if (!f.cold) for (let i = 0; i < 3; i++) { const a = f.face + rnd(-1.2, 1.2), r = rnd(2.6, 5); shot({ k: 'zone', kind: 'light', p: f.pos.clone().add(v(S(a) * r, .5, C(a) * r)), r: 1.2, tell: .8 + i * .2, dm: 18 * f.dmg, ps: 40 }); } }
      if (!f.cold && f.heat <= .02 && !f.c) { f.cold = 1; f.comb = []; f.play('kg_cold'); ctx.A.clang?.(1.2); ctx.dust(f.pos, 40, 2.4); f.dmg *= .8; return null; }
      const hz = f.hz8; hz.position.set(ar.x, gy(ar.x, ar.z, ar.y + 1) + .5, ar.z); hz.material.opacity = f.cold ? .9 + .1 * S(T * 5) : .35; hz.scale.setScalar(f.cold ? 4.2 : 2.6); if (Math.random() < dt * (f.cold ? 26 : 7)) ctx.FX.add(hz.position.clone().add(v(rnd(-.8, .8), 0, rnd(-.8, .8))), { x: 0, y: rnd(1, 3), z: 0 }, [5, 2, .5, .9], rnd(.02, .06), rnd(.6, 1.3), -1, 1, .5);
      if (!f.cold) f.heat = Math.max(0, f.heat - dt * .008);
      if (f.cold && !f.c) { const x = ar.x - f.pos.x, z = ar.z - f.pos.z, l = Math.hypot(x, z), d = ctx.near(f, P) - f.r - P.r; f.cd -= dt; if (f.cd <= 0 && d < 2.6 && !P.dead && Math.abs(ctx.wrap(ctx.angTo(f, P) - f.face)) < .9) { act(f, Math.random() < .5 ? ['kg_press'] : ['kg_arm']); f.cd = 3.4; return null; } if (l > 1.4) { f.turn(Math.atan2(x, z), 2, dt); const q = d < 2.2 ? .8 : 1.35; return [x / l * q, z / l * q]; } f.cut8 = 0; f.play('kg_heat'); return null; } // 炉へ、ゆっくり戻る
      if (f.cn === 'kg_heat') { if (f.cut8 >= 3 && f.t < 3) { f.cut8 = 0; f.cut9 = (f.cut9 ?? 0) + 1; if (f.cut9 <= 1) { f.play('kg_cold'); return null; } } f.heat = Math.max(f.heat, cl((f.t - .6) / 2.4, 0, 1)); if (f.t > 3.0 && f.cold) { f.cold = 0; f.cut9 = 0; f.heat = 1; f.dmg /= .8; ctx.A.roar?.(); ctx.ring(f.pos.clone(), 9, 11, 16 * f.dmg); } } return null; } });

  // ---- 裂け目：石と突進 ----
  lord('boss_sake_uro', { p: 'ur', mesh: 'nagare', name: '底荷の番 ウロ', say: '走り出したら曲がれない　立った石を、間に挟む', end: '船は、もう傾かない', tint: [.62, .66, .74], tr: 3.0, cd: [.7, .7], gap: { lo: 1.6, hi: 4.2, walk: 1.8, run: 3.0, side: .5 },
    body: { sc: 2.05, r: .44, h: 1.95, hp: 1700, pz: 165, echo: 2800 }, arm(f) { strap(f, [E.G.log, E.MT.prop], [], 1.5, 1.15); f.body.b.chest.add(Object.assign(new THREE.Mesh(E.G.rock, E.MT.prop), { castShadow: true })); const r = f.body.b.chest.children.at(-1); r.position.set(0, .10, -.24); r.scale.setScalar(1.15); },
    think(f, dt, ctx) {
      const { P } = ctx, c = f.c; if (c?.cast?.[1] === 'stones' && f.t > c.cast[0] && !f.fl.s8) { f.fl.s8 = 1; const n = f.phase === 2 ? 3 : 2; for (let i = 0; i < n; i++) { const a = f.face + (i - (n - 1) / 2) * .9 + rnd(-.15, .15), r = rnd(3.8, 5.2), p = v(f.pos.x + S(a) * r, f.pos.y + .5, f.pos.z + C(a) * r), ar = f.arena; if (ar && (Math.abs(p.x - ar.x) > ar.w - 1 || Math.abs(p.z - ar.z) > ar.l - 1)) continue; shot({ k: 'spike', p, r: 1.05, tell: c.cast[2] + i * .1, dm: 24 * f.dmg, ps: 62, stand: 22 }); } }
      if (c?.rush8) { const [a, b, s] = c.rush8; if (f.t > a && f.t < b) { const L = E.pillars(), w = L.find(p => Math.hypot(p.x - f.pos.x, p.z - f.pos.z) < f.r + p.r + .25); if (Math.random() < dt * 30) ctx.dust(f.pos, 3, .8); if (w) { w.o.stand = Math.min(w.o.stand, w.o.t - w.o.tell); f.open = 1; f.comb = []; f.play('ur_down'); ctx.A.slam?.(1.2); ctx.shake(.9); ctx.dust(f.pos, 50, 2.4); return [0, 0]; } if (!f.hitSet.has(P) && ctx.near(f, P) < f.r + P.r + .35 && ctx.hurtMe(34 * f.dmg, 70, f.pos, 1)) f.hitSet.add(P); f.fl.mv8 = 1; return [S(f.face) * s, C(f.face) * s]; } }
      return null; } });

  // ---- 霜：灯の鳴る方 ----
  lord('boss_shimo_shigure', { p: 'sh', mesh: 'icehusk', name: '帰らぬ船長 シグレ', say: '雪に消えたら、鳴る灯の方から来る', end: '灯が、岸の方を向いた', tint: [.80, .95, 1.15], cd: [.8, .8], gap: { lo: 1.0, hi: 3.0, walk: 1.9, run: 3.8, side: .7 },
    body: { sc: 1.6, r: .38, h: 1.95, hp: 1800, pz: 130, echo: 2800 }, arm(f) { strap(f, [E.G.mast, E.MT.prop], [], 1.55, .62); },
    make(f, ctx) { f.lamps = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: new THREE.Color(3.2, 1.9, .7), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(1.3); s.visible = false; ctx.R.scene.add(s); return s; }); }, free(f) { f.lamps.forEach(s => s.removeFromParent()); },
    think(f, dt, ctx, ar) {
      const { P, T, A } = ctx, c = f.c; if (f.cn === 'sh_fade') { if (f.t > .1 && Math.random() < dt * 60) ctx.FX.add(f.body.wp('chest', v()).add(v(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), { x: rnd(-1, 1), y: rnd(-.2, 1), z: rnd(-1, 1) }, [.7, .76, .82, .5], rnd(.2, .6), 1, 0, 1, .6); if (f.t > c.fade8 && !f.under) { f.under = f.hid = 1; f.fT = T; f.comb = ['sh_rise', 'sh_stuck']; f.c = null; f.cn = ''; const n = f.phase === 2 ? 3 : 1, b = P.face + Math.PI + rnd(-1.3, 1.3); f.at8 = Array.from({ length: n }, (_, i) => { const a = b + i * 2.09, q = v(P.pos.x + S(a) * 5.2, 0, P.pos.z + C(a) * 5.2); q.x = cl(q.x, ar.x - ar.w + 1.5, ar.x + ar.w - 1.5); q.z = cl(q.z, ar.z - ar.l + 1.5, ar.z + ar.l - 1.5); q.y = gy(q.x, q.z, f.pos.y + 1); return q; }); } }
      if (f.under) { const t = T - f.fT, W = MF.sh_fade.wait8 * (f.phase === 2 ? .85 : 1); f.body.root.visible = false; f.at8.forEach((q, i) => { const s = f.lamps[i]; s.visible = t > .35; s.position.set(q.x, q.y + 1.5, q.z); s.material.opacity = cl((t - .35) * 2, 0, 1) * (.75 + .25 * S(T * 9 + i)); }); if (t > .45 && T - (f.bT ?? -9) > .30) { f.bT = T; const q = f.at8[0]; ctxA(ctx, 'work/keys', v(q.x, q.y + 1.4, q.z), { dB: 5, r: .6, ref: 8, max: 60 }); } // 鳴るのは本物だけ
        if (t > W) { f.under = f.hid = 0; const q = f.at8[0]; f.pos.copy(q); f.face = Math.atan2(P.pos.x - q.x, P.pos.z - q.z); f.lamps.forEach(s => s.visible = false); f.body.root.visible = true; f.play(f.comb.shift()); ctx.dust(f.pos, 26, 1.6); A.growl?.(.7, .6); } return f.under ? 1 : null; }
      if (f.cn === 'sh_rise' && got(f, P)) { f.comb = []; } // 当たれば、氷までは届かない
      if (f.cn === 'sh_stuck' && !f.fl.st) { f.fl.st = 1; ctx.A.clang?.(.8); ctx.spark(f.body.tip, 12); } return null; } });

  // ---- 葦：聴き女 ----  目は使わない。f.snd＝最後に鳴った所。走る・斬る・転がる・落ちるの、足もとが鳴る
  const NOISY = 2.6;
  function hear(f, dt, ctx) {
    const { P, T } = ctx, q = f.e8 ??= { x: P.pos.x, z: P.pos.z, v: 0, cn: '', t: -9 }, sp = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) / Math.max(dt, 1e-3); q.x = P.pos.x; q.z = P.pos.z; if (sp < 30) q.v += (sp - q.v) * Math.min(1, dt * 10);
    let n = 0; if (P.cn !== q.cn) { q.cn = P.cn; if (P.cn === 'roll' || P.cn === 'back') n = 1; } if (P.fl?.sw && P.fl !== q.fl) { q.fl = P.fl; n = 1; } if (q.air && !P.inAir) n = 1; q.air = P.inAir; if (P.cn === 'roll' || P.cn === 'back') q.rt = T; else if (T - (q.rt ?? -9) > .40 && q.v > NOISY && T - q.t > .32) n = 1; // 転がりは、蹴り出した所だけが鳴る if (f.hit8) { f.hit8 = 0; n = 1; }
    if (n) { q.t = T; f.snd = { p: P.pos.clone(), t: T }; (f.last3 ??= []).unshift(f.snd); f.last3.length = Math.min(3, f.last3.length); ctx.ring(P.pos.clone(), 1.7, 4, 0); }
  }
  lord('boss_ashi_orusu', { p: 'or', mesh: 'giant', name: '聴き女 オルス', say: '目は無い　鳴った所を叩く', end: '聴く者が居なくなって、水が静まる', tint: [.78, 1.0, .92], tr: 2.6, cd: [.8, .8], gap: { lo: 1, hi: 4, walk: 1.6, run: 2.4, side: 0 },
    body: { sc: 3.3, r: .46, h: 1.6, hp: 2800, pz: 170, echo: 2800, quake: .16 }, arm(f) { strap(f, [E.G.none, E.MT.string], [], .5); for (const s of [-1, 1]) { const m = new THREE.Mesh(E.G.shroud, E.MT.prop); m.position.set(.10 * s, .10, -.02); m.rotation.set(0, s * 1.2, s * .5); m.scale.setScalar(.42); m.castShadow = true; f.body.b.head.add(m); } },
    make(f, ctx) { const y = gy(f.pos.x, f.pos.z, f.pos.y + 1); f.arena = { x: f.pos.x, z: f.pos.z, w: 14, l: 14, y, own8: 1 }; const h0 = f.onHit; f.onHit = h => { f.hit8 = 1; return h0?.(h) ?? h; }; }, wake(f, ctx) { f.snd = { p: ctx.P.pos.clone(), t: ctx.T }; f.qt = ctx.T; },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx; hear(f, dt, ctx); const c = f.c, s = f.snd ??= { p: P.pos.clone(), t: T }, a = Math.atan2(s.p.x - f.pos.x, s.p.z - f.pos.z), far = Math.hypot(s.p.x - f.pos.x, s.p.z - f.pos.z), cx = Object.create(ctx, { P: { value: { ...P, pos: s.p, r: P.r } } });
      if (c?.snd8) { const [t0, t1, r, dm] = c.snd8; if (f.t < t0) f.turn(a, 3.6, dt); else if (!f.fl.lk) { f.fl.lk = 1; f.at8 = (f.tw8 && f.last3?.[1] || s).p.clone(); f.lk8 = T; shot({ k: 'zone', kind: 'rock', p: f.at8.clone().setY(f.at8.y + .5), r, tell: t1 - t0, dm: dm * f.dmg, ps: 62 }); } const L = Math.hypot((f.at8 ?? s.p).x - f.pos.x, (f.at8 ?? s.p).z - f.pos.z); let w = 0; if (f.fl.lk && f.t < t1) { f.turn(Math.atan2(f.at8.x - f.pos.x, f.at8.z - f.pos.z), 5, dt); w = cl((L - 2.5) / Math.max(.12, t1 - f.t), 0, 11); }
        if (f.t >= t1 && !f.fl.dn) { f.fl.dn = 1; ctx.A.slam?.(1); ctx.shake(.7); ctx.vib(30); const D = Math.hypot(P.pos.x - f.at8.x, P.pos.z - f.at8.z), left = s.t > f.lk8 && Math.hypot(s.p.x - f.at8.x, s.p.z - f.at8.z) > r + .2; f.res8 = D > r + P.r * .4 && !left ? 'or_stuck' : left ? 'or_sweep' : null; } // 静かに離れた＝食い込む／離れる音を聞いた＝そちらを払う
        if (f.t > t1 + .30 && f.res8) { let n = f.res8; f.res8 = null; f.comb = []; if (n === 'or_stuck' && f.phase === 2 && !f.tw8) { f.tw8 = 1; f.play('or_slam'); return [0, 0]; } f.tw8 = 0; // 後半は、一つ前に鳴った所も、続けて叩く
          f.play(n); if (n === 'or_stuck') ctxA(ctx, 'work/plank_give', f.pos, { dB: 5, r: .6 }); return [0, 0]; } return [S(f.face) * w, C(f.face) * w]; }
      if (c?.drip8 && f.t > c.drip8 && !f.fl.dr) { f.fl.dr = 1; for (const [i, q] of (f.last3 ?? [s]).entries()) shot({ k: 'zone', p: q.p.clone().setY(q.p.y + .5), r: 1.7, tell: .95 + i * .25, dm: 20 * f.dmg, ps: 46 }); }
      if (c) return run(f, dt, cx);
      f.cd -= dt; f.turn(a, T - s.t < 1 ? 2.6 : .6, dt); if (P.dead) return [0, 0];
      const fr = T - s.t < 1.6, fc = Math.abs(ctx.wrap(a - f.face)) < .6;
      if (f.cd <= 0 && fr && fc) { act(f, far < 8.5 ? ['or_slam'] : ['or_drip']); f.cd = (f.phase === 2 ? .35 : .8) + rnd(0, .6); f.qt = T; return [0, 0]; }
      if (f.cd <= 0 && T - Math.max(s.t, f.qt ?? 0) > 4.2) { act(f, ['or_call']); f.cd = 1.2; f.qt = T; return [0, 0]; } // 鳴らずにいると、声で探す。声の輪に触れると、そこが鳴る
      if (fr && far > 5) return [S(f.face) * 1.7, C(f.face) * 1.7]; return [0, 0]; } });

  // 火の跡：踏んでいる間だけ熱い
  let fire = []; function fires(dt, ctx) { fire = fire.filter(q => { q.t -= dt; if (Math.random() < dt * 30) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * q.r; ctx.FX.add(q.p.clone().add(v(S(a) * r, .05, C(a) * r)), { x: 0, y: rnd(.6, 2), z: 0 }, [5, 1.8, .4, .9], rnd(.03, .09), rnd(.3, .7), -1, 1, .4); } const P = ctx.P; if (q.t > .3 && !P.dead && Math.hypot(P.pos.x - q.p.x, P.pos.z - q.p.z) < q.r && Math.abs(P.pos.y - q.p.y) < 1.2 && ctx.T - (P.fire8 ?? -9) > .7) { P.fire8 = ctx.T; ctx.hurtMe(8, 12, q.p, 0); } return q.t > 0; }); }
  E.SHOOT.coal = (f, ctx) => { const { P } = ctx, p = f.body.wp('handR', v()), n = f.phase === 2 ? 3 : 1; f.heat = Math.max(0, f.heat - .34); for (let i = 0; i < n; i++) { const to = P.pos.clone(), a = i * 2.1 + rnd(0, 6), q = i ? 2.6 : 0; to.x += S(a) * q; to.z += C(a) * q; to.y = gy(to.x, to.z, to.y + 1); const T = cl(ctx.near(f, P) / 12, .85, 1.5) + i * .18; ctx.A.swing?.(2, .8); shot({ k: 'rock', p, to, T, H: 1.8 + T * 1.6, s: 1.0 }); shot({ k: 'zone', kind: 'light', p: to.clone(), r: 1.7, tell: T, dm: 24 * f.dmg, ps: 46 }); f.fq8 = 1; (f.pend8 ??= []).push({ t: ctx.T + T, p: to.clone() }); } };
  // 影の後始末と、火の跡
  return { update(dt, ctx) { while (dead8.length) { const s = dead8.pop(), i = ctx.foes.indexOf(s); if (i >= 0) ctx.foes.splice(i, 1); s.body.dispose(); s.dispose?.(); } fires(dt, ctx); }, clear(ctx) { while (dead8.length) dead8.pop().body.dispose(); fire = []; } };
}
