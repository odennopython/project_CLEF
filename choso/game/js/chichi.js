// 漁師の父（docs/27-core.md §8）。最初の一人。
// 事の芯：戸を三つ打つと、4.2秒後に内側から三つ返る。父は待ち切れず次の釘を拾うので、一度も聞いていない。返事はいつも本当に鳴っている。
//   父が聞くのは「返事が鳴った時に、耳が戸へ向いている」時だけ。聞かせる筋書きは無い。釘が無くなれば待つしかなくなり、遊び手が戸を叩けば何の音かと止まる。どちらも結果として耳が間に合う。
// 拠点の foes：{ k:'mura_chichi', x, z, a, who:{ id:'mura_chichi', see, who, name }, job:{ at:[釘の x, z, 戸へ向く向き], pile:[x, z]?, inside:戸口から膝をつく所までの m（既定1.5）, yard:潮が満ちる庭の半分の幅 m（既定2.6。広すぎると、庭の外の低い所で水の板が宙に浮く） } }
// 戸：拠点の gates に { id, x, z, a, w, open:'laid:mura_chichi' }。葬ると開く
// game.js へ：触れる物は ctx.uses に { x, z, r, s, ok(), f() } で並ぶ（near1 から見る）
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = v(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x));
export const ID = 'mura_chichi', REPLY = 4.2, GAP = .72, NAILS = 2; // 返事までの秒・返事の三つの間・遊び手が抜く本数

const REACH0 = 1;
export function install(E) {
  const { FOES, JOB, act, wait, mesh, drop, loose, gy, shatter, brain, gate, finish, FACE } = E; let D = null; // 戸。父が倒れても残る
  const play = (ctx, n, p, o) => ctx.A.play?.(n, { p, ...o });
  // ---- 戸：返事・釘の山・遊び手の手 ----
  function door(ctx, f, J) {
    close(); const [x, z, a] = J.at, F = v(Math.sin(a), 0, Math.cos(a)), X = v(F.z, 0, -F.x), y = gy(x - F.x * .6, z - F.z * .6, f.pos.y + 1); D = { shells: [], x, z, a, F, X, y, p: v(x, y + 1.2, z), due: [], said: 0, n: NAILS, pegs: [], f, st: 'work', t: 0, ctx };
    // 遊び手が後で抜く釘：腰と肩の高さに、頭の浮いた太い釘が二本。最後の一本は父の打っていた所
    for (let i = 0; i < NAILS + 1; i++) { const m = mesh(E.G.nail, E.MT.prop); m.scale.setScalar(1.6); m.quaternion.setFromUnitVectors(UP, F); m.position.copy(D.p).addScaledVector(X, [-.34, .36, 0][i]).addScaledVector(UP, [.34, -.28, .06][i]).addScaledVector(F, -.045); ctx.R.scene.add(m); D.pegs.push(m); }
    const q = J.pile ?? [x - F.x * .52 + X.x * .62, z - F.z * .52 + X.z * .62]; D.pile = { x: q[0], z: q[1], n: 34, m: [] }; for (let i = 0; i < 34; i++) { const m = mesh(E.G.nail, E.MT.prop), r = .20 * Math.random() ** .8, t = rnd(0, 6.28); m.position.set(q[0] + Math.sin(t) * r, gy(q[0], q[1], y + .5) + .010 + .055 * Math.max(0, 1 - r / .17) * rnd(.3, 1), q[1] + Math.cos(t) * r); m.rotation.set(Math.PI / 2 + rnd(-.3, .3), 0, rnd(0, 6.28)); m.scale.setScalar(rnd(1.3, 1.7)); ctx.R.scene.add(m); D.pile.m.push(m); }
    const at = v(x, y, z).addScaledVector(F, -.55); D.uses = [
      { x: at.x, z: at.z, r: 1.25, s: '戸を叩く', ok: () => D && D.st !== 'open' && D.st !== 'still' && D.st !== 'last' && !(ctx.T < (D.wait ?? 0)) && facing(ctx), f: () => E.DOORS.knock(ctx, D, () => { answer(ctx.T, 2.3); if (!D.f.dead && ctx.near(D.f, ctx.P) < 12 && D.st === 'work') D.f.hark = ctx.T + 7; }) },
      { x: at.x, z: at.z, r: 1.35, s: '釘を抜く', ok: () => D && D.st === 'still' && D.n > 0 && !D.pull, f: () => { turnP(ctx); ctx.P.play('pl_pull'); D.pull = ctx.T + MF.pl_pull.out; } }]; ctx.uses = (ctx.uses ?? []).filter(u => !u.chichi); for (const u of D.uses) { u.chichi = 1; ctx.uses.push(u); }
  }
  const facing = ctx => Math.abs(ctx.wrap(D.a - ctx.P.face)) < 1.6, turnP = ctx => { ctx.P.face = D.a; };
  function close() { if (!D) return; for (const m of [...D.pegs, ...D.pile.m, ...D.shells]) m.removeFromParent(); if (D.ctx.uses) D.ctx.uses = D.ctx.uses.filter(u => !u.chichi); if (D.tide) D.ctx.W.poolTo = -99; D = null; }
  /** 戸が三つ鳴った。内側から、遅れて三つ返る */
  const answer = (T, late = REPLY, weak = 0) => { if (!D || D.st === 'open') return; D.due = [0, 1, 2].map(i => ({ t: T + late + i * GAP * (weak ? 1.45 : 1), i, weak })); };
  function scatter(ctx, from) { const q = D.pile; if (!q.n) return; q.n = 0; for (const m of q.m) { const d = v(m.position.x - from.x, 0, m.position.z - from.z).normalize(); drop(ctx, m, v(d.x * rnd(1.2, 3.6) + rnd(-.8, .8), rnd(.8, 2.4), d.z * rnd(1.2, 3.6) + rnd(-.8, .8)), { r: .006, snd: 'step/iron' }); } play(ctx, 'work/nail_pick', v(q.x, D.y, q.z), { dB: 6 }); play(ctx, 'step/iron', v(q.x, D.y, q.z), { dB: -4, r: 1.5 }); }
  const tell = (f, ctx, n, dB) => play(ctx, n, f.body.wp('head', v()), { dB, r: f.vo });

  // ---- 塩の殻：1 顔／2 後頭／3 右肩と背／4 左肩と胸／5 打つ腕。斬った所の近くから落ち、顔が最後。落ちた顔はこちらを向いて残る ----
  const AT = { 1: 'head', 2: 'head', 3: 'armR', 4: 'clavL', 5: 'foreR' };
  function crack(f, ctx, n, from, quiet) {
    if (!f.shell?.has(n)) return null; const m = f.body.shed?.('crust_' + n); f.shell.delete(n); if (!m) return null; const o = m.material; m.material = new THREE.MeshStandardMaterial({ map: o.map, roughnessMap: o.roughnessMap, metalnessMap: o.metalnessMap, normalMap: o.normalMap, aoMap: o.aoMap, roughness: 1, metalness: 1, side: THREE.DoubleSide, color: o.color }); D?.shells.push(m); if (quiet) return m;
    const F = FACE(f), s = from ? v(m.position.x - from.x, 0, m.position.z - from.z).normalize() : v(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), b = drop(ctx, m, n === 1 ? v(F.x * .9, 1.1, F.z * .9) : v(s.x * rnd(.6, 1.6), rnd(.8, 1.8), s.z * rnd(.6, 1.6)), { r: n === 1 ? .055 : .03, snd: 'step/salt' }); if (n === 1) faceUp(ctx, f, m, b); else { b.lie.setFromEuler(new THREE.Euler(rnd(-.4, .4) + 1.2, rnd(0, 6), rnd(-.4, .4))); m.gone8 = ctx.T + 45; }
    play(ctx, 'world/salt_spike', m.position.clone(), { dB: n === 1 ? -4 : -10, r: n === 1 ? .9 : rnd(1.2, 1.5) }); for (let i = 0; i < 14; i++) ctx.FX.add(m.position, { x: rnd(-1, 1), y: rnd(0, 1.8), z: rnd(-1, 1) }, [.62, .60, .55, .7], rnd(.008, .022), rnd(.4, .9), -6); return m;
  }
  // 顔の殻は仰向けに落ち、遊び手の方を向いて止まる
  function faceUp(ctx, f, m, b) { const P = ctx.P, a = Math.atan2(P.pos.x - m.position.x, P.pos.z - m.position.z), X = v(Math.cos(a), 0, -Math.sin(a)); b.lie = new THREE.Quaternion().setFromAxisAngle(X, -.85).multiply(new THREE.Quaternion().setFromAxisAngle(UP, a - f.face - (f.buf[25] ?? 0))); m.face8 = 1; }
  // ---- 毎コマ（父が居なくても動く） ----
  function update(dt, ctx) {
    if (!D) return; const { T, P } = ctx, f = D.f; D.t += dt;
    if (D.pull) { if (P.cn !== 'pl_pull') D.pull = 0; else if (T >= D.pull) { D.pull = 0; const m = D.pegs[NAILS - D.n]; D.n--; drop(ctx, m, v(-D.F.x * 1.1, .7, -D.F.z * 1.1), { r: .008, snd: 'step/iron' }); play(ctx, 'world/creak', m.position.clone(), { dB: 2, r: 1.3 }); ctx.vib?.(16); if (!D.n) D.st = 'last'; } }
    // 内側からの返事。いつも本当に鳴る。聞こえるかどうかは、父の耳がどこにあるかで決まる
    while (D.due.length && T >= D.due[0].t) { const k = D.due.shift(), p = v().copy(D.p).addScaledVector(D.F, .35).setY(D.y + .75); play(ctx, 'impact/wood_hammer', p, { dB: k.weak ? -17 : -13, r: .60, ref: 5, max: 26, occ: 0 }); D.said++; ctx.FX.add(v().copy(D.p).addScaledVector(D.F, -.06).setY(D.y + rnd(.7, 1.6)), { x: 0, y: -.2, z: 0 }, [.32, .29, .24, .14], .05, .9, .2); if (!f.dead && D.st === 'work') { const c = f.c, e = c?.ear, on = e && f.t > e[0] && f.t < e[1] && Math.hypot(f.pos.x - D.x, f.pos.z - D.z) < 12; D.heard = on ? (D.heard ?? 0) + 1 : 0; if (D.heard >= 2 && k.i === 2) hear(f, ctx); } }
    // 釘の山を蹴る・斬り払う
    if (D.pile.n && !P.dead) { const q = D.pile, d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), sp = Math.hypot(P.vx ?? 0, P.vz ?? 0), h = P.c?.hit; if (d < .55 && sp > 1.4) scatter(ctx, P.pos); else if (h && P.t > h[0] && P.t < h[1] && Math.hypot(P.body.tip.x - q.x, P.body.tip.z - q.z) < .6 && P.body.tip.y < D.y + .7) scatter(ctx, P.pos); }
    // 力で倒した後：数秒の静けさ。それから、内側から弱く三度
    if (D.shells.some(m => m.gone8 && T > m.gone8)) D.shells = D.shells.filter(m => { if (!(m.gone8 && T > m.gone8)) return true; m.removeFromParent(); return false; });
    if (f.dead && !f.laid && !D.after) { crack(f, ctx, 1); for (const m of D.shells) if (m.gone8) m.gone8 = Math.min(m.gone8, T + 4.5); D.after = 1; D.due = []; answer(T, 5.2, 1); }
    if (D.tide) tide(dt, ctx);
  }
  function hear(f, ctx) { D.st = 'heard'; D.due = []; f.aggro = 0; f.sus = 0; f.gaze = null; f.comb = []; f.open = 0; f.peace = 1; f.play('jd_hear'); tell(f, ctx, 'breath/spent', -2); ctx.WHO?.know(ID); }

  // ---- 父の頭 ----
  function ai(f, dt, ctx) {
    const { T, P, near, wrap, angTo } = ctx, J = f.J, c = f.c; if (!D || D.f !== f) return false;
    if (D.st !== 'work') return calm(f, dt, ctx);
    // 何の音か、と全身が止まる。振っている一撃は止まらない
    if (f.hark > T && !(c?.hit && f.t < c.hit[1]) && f.cn !== 'cj_hark') { f.comb = []; f.aggro = 0; f.sus = 0; f.play('cj_hark'); }
    if (f.cn === 'cj_hark') { gate(f, ctx, 130); f.turn(Math.atan2(D.x - f.pos.x, D.z - f.pos.z), 4, dt); if (f.t > 6.9 && near(f, P) < 9) f.aggro = 1; finish(f, dt, ctx, 0, 0); return true; }
    if (f.back || f.aggro && near(f, P) > 17) { f.back = 0; f.aggro = 0; f.sus = 0; f.home_ = 1; J.step = null; J.calm = 1; }
    if (!f.aggro) { if (f.fin) { f.fin = 0; f.st = J.K.stand; } return false; } // 仕事と、気づくまでは住人と同じ
    f.fin = 1; const dp = Math.hypot(P.pos.x - D.x, P.pos.z - D.z); f.atDoor = f.lockDoor || (dp < 1.6 && Math.abs(wrap(Math.atan2(P.pos.x - D.x, P.pos.z - D.z) - (D.a + Math.PI))) < 1.5) ? 1 : 0;
    if (!f.ph2 && f.hp < f.max * .55 && !(c?.hit && f.t < c.hit[1])) { f.ph2 = 1; f.comb = []; f.play('cj_crack'); }
    if (f.cn === 'cj_crack' && f.t > MF.cj_crack.crack && !f.fl.k) { f.fl.k = 1; crack(f, ctx, 1); f.vo *= 1.08; tell(f, ctx, 'breath/gasp', 0); f.br = 2.1; f.dmg = 1; }
    if (f.cn === 'cj_crack' && f.t > .35 && !f.fl.b2) { f.fl.b2 = 1; for (const n of [5, 4, 3, 2]) crack(f, ctx, n, P.pos); }
    if (f.cn === 'cj_ear') { f.turn(Math.atan2(D.x - f.pos.x, D.z - f.pos.z), 7, dt); if (!f.fl.a) { f.fl.a = 1; answer(T); f.mouth = (f.mouth ?? 3) - 1; } }
    if (c?.drag && f.t < c.drag + .45 && f.t > c.hit[0] && f.hitSet.has(P) && !P.dead) { const a = Math.atan2(P.pos.x - D.x, P.pos.z - D.z) + .5 * f.or, s = 5.2 * dt; ctx.W.move(P.pos, Math.sin(a) * s, Math.cos(a) * s, P.r); }
    // 釘が尽きた：拾いに行く。山が散っていれば探し、見つからず、戸の前で待つ
    if ((f.mouth ?? 3) <= 0 && !f.c) return forage(f, dt, ctx);
    // 後半は、遊び手と戸の間に入ってから打つ
    if (f.ph2 && !f.c && !P.dead) { const a = Math.atan2(D.x - P.pos.x, D.z - P.pos.z), x = P.pos.x + Math.sin(a) * 1.7 - f.pos.x, z = P.pos.z + Math.cos(a) * 1.7 - f.pos.z, l = Math.hypot(x, z), between = Math.abs(wrap(angTo(P, f) - a)) < 1.0; if (!between && dp > 1.7 && l > .5 && (f.gb = (f.gb ?? 0) + dt) < 2.4) { f.turn(angTo(f, P), 5, dt); finish(f, dt, ctx, x / l * 3.3, z / l * 3.3); return true; } if (between) f.gb = 0; }
    // 近い時は、画の真ん中で遊び手と重ならない：視点から見て左右どちらかへ寄る
    let side = null; const cam = ctx.R.cam; if (!f.c && cam && near(f, P) < 3.4) { const vx = P.pos.x - cam.position.x, vz = P.pos.z - cam.position.z, l = Math.hypot(vx, vz) || 1, rx = vz / l, rz = -vx / l, lat = (f.pos.x - P.pos.x) * rx + (f.pos.z - P.pos.z) * rz, a = angTo(f, P), k = Math.cos(a) * rx - Math.sin(a) * rz; if (Math.abs(lat) < 1.0) { f.or = Math.sign(k * (Math.abs(lat) < .12 ? f.or || 1 : Math.sign(lat))) || 1; side = 1.5; } }
    brain(f, dt, ctx, f.ph2 ? { lo: .5, hi: 1.5, walk: 2.2, run: 4.0, side: side ?? .35, face: .8, cd: [.35, .8] } : { lo: .5, hi: 1.6, walk: 1.9, run: 3.6, side: side ?? .3, face: .8, cd: [.7, 1.4] }); return true;
  }
  function forage(f, dt, ctx) {
    const q = D.pile, ex = q.n ? [q.x, q.z] : [f.J.home[0], f.J.home[1]], x = ex[0] - f.pos.x, z = ex[1] - f.pos.z, l = Math.hypot(x, z), near_ = q.n ? .62 : .35; if (!gate(f, ctx)) return true;
    if (l > near_ && (f.fg = (f.fg ?? 0) + dt) < 6) { f.turn(Math.atan2(x, z), 6, dt); finish(f, dt, ctx, x / l * 3.0, z / l * 3.0); return true; } f.fg = 0;
    if (q.n) { f.play('cj_pick'); f.mouth = 3; f.took = 0; } else { f.mouth = 1; f.aggro = 0; f.sus = 0; f.numb = ctx.T + 16; f.J.calm = 1; f.lost0 = 0; f.J.step = null; f.home_ = 1; f.J.seek = 1; } // 襲うのをやめ、床を探し、戸の前で待つ
    finish(f, dt, ctx, 0, 0); return true;
  }
  // 聞いた後：もう誰も襲わない
  function calm(f, dt, ctx) {
    gate(f, ctx, 130); const H = f.J.home, go = (x, z, a, sp) => { const dx = x - f.pos.x, dz = z - f.pos.z, l = Math.hypot(dx, dz); if (l > .14) { f.turn(Math.atan2(dx, dz), 4, dt); return [dx / l * Math.min(sp, l * 3 + .2), dz / l * Math.min(sp, l * 3 + .2)]; } f.turn(a, 4, dt); return Math.abs(ctx.wrap(a - f.face)) > .06 ? [0, 0] : null; }; let r = null; f.aggro = 0; f.sus = 0; f.open = 0; f.st = E.CALM;
    if (f.cn === 'jd_unmask') { const c = f.c; if (f.t > c.off && !f.fl.m) { f.fl.m = 1; f.mask = crack(f, ctx, 1, null, 1); if (f.mask) { f.mq = f.mask.quaternion.clone(); play(ctx, 'world/salt_spike', f.mask.position.clone(), { dB: -12, r: .8 }); } } if (f.mask && f.t < c.let) { const H = f.body.wp('handL', v()), h = v().subVectors(H, f.body.wp('foreL', v())).normalize(); f.mask.position.lerp(H.addScaledVector(h, .10), 1 - Math.exp(-14 * dt)); } else if (f.mask && !f.fl.l) { f.fl.l = 1; const b = drop(ctx, f.mask, v(0, .2, 0), { r: .055, snd: 'step/salt' }); faceUp(ctx, f, f.mask, b); f.mask = null; } if (f.t < 5.3) { finish(f, dt, ctx, 0, 0); return true; } f.bare = 1; }
    if (D.st === 'heard' && f.cn === 'jd_hear' && f.t > 3.4 && f.shell?.has(1)) { f.play('jd_unmask', .4); finish(f, dt, ctx, 0, 0); return true; }
    if (D.st === 'heard') { if (f.t > 3.4 || !f.c) { if (f.c) { f.c = null; f.cn = ''; f.bl = .3; } r = go(H[0] + D.X.x * -.30, H[1] + D.X.z * -.30, H[2], 1.1); if (!r) { D.st = 'still'; f.play('jd_palm', .4); } } }
    else if (D.st === 'last') { if (f.cn !== 'jd_draw') { r = f.c ? (f.c = null, f.cn = '', [0, 0]) : go(H[0], H[1], H[2], .9); if (!r) f.play('jd_draw', .3); } else { const c = f.c; if (f.t > c.out && !f.fl.o) { f.fl.o = 1; drop(ctx, D.pegs[NAILS], v(-D.F.x * .8, .6, -D.F.z * .8), { r: .008, snd: 'step/iron' }); play(ctx, 'world/creak', D.p.clone(), { dB: 4, r: 1.1 }); } if (f.t > 3.0 && !f.fl.d) { f.fl.d = 1; ctx.WHO?.lay(ID); play(ctx, 'world/door_wood', D.p.clone(), { dB: 4 }); } if (f.t > 4.1) { D.st = 'open'; f.c = null; f.cn = ''; f.bl = .3; D.t = 0; } } }
    else if (D.st === 'open') { const k = f.J.inside ?? 1.5; if (f.cn !== 'jd_kneel') { f.ghost = 1; const x = D.x + D.F.x * k - f.pos.x, z = D.z + D.F.z * k - f.pos.z, l = Math.hypot(x, z); f.turn(D.a, 4, dt); if (l > .15 && D.t < 5) { const s = Math.min(1.0, l * 2 + .2) * dt; f.pos.x += x / l * s; f.pos.z += z / l * s; f.pos.y += (gy(f.pos.x, f.pos.z, f.pos.y + .6) - f.pos.y) * .2; f.w = 1; f.vz = .9; f.ph = (f.ph + dt * .9) % 1; f.anim(dt); return true; } f.w = 0; f.vz = 0; f.play('jd_kneel', .3); D.tide = { t: 0 }; } f.anim(dt); return true; }
    finish(f, dt, ctx, ...(r ?? [0, 0])); return true;
  }
  // 潮が庭まで来る。15秒以内。操作も視点も奪わない
  function tide(dt, ctx) { const q = D.tide, W = ctx.W, f = D.f; q.t += dt; if (!q.on) { q.on = 1; if (W.callSea) W.callSea(D.y + .32, 4.4, 2.4, 4.2); else { W.setPool?.({ x: D.x - D.F.x * 1.2, z: D.z - D.F.z * 1.2, w: f.J.yard ?? 2.6, l: f.J.yard ?? 2.6, y: D.y }); W.poolTo = D.y + .16; } play(ctx, 'amb/tide_rise', D.p.clone(), { dB: 2 }); } if (q.t > 4.8 && !f.dead) { f.laid = 1; f.dead = 1; f.dt = 0; f.hp = 0; play(ctx, 'water/wave', D.p.clone(), { dB: 0 }); if (ctx.lock === f) ctx.unlock?.(); } if (q.t > 8.2 && !q.off) { q.off = 1; W.poolTo = -99; play(ctx, 'amb/tide_fall', D.p.clone(), { dB: 0 }); } if (q.t > 11) D.tide = null; }

  FOES[ID] = { ready: () => FOES.resident.ready() && E.HAVE.has('chichi'), load: () => Promise.all([FOES.resident.load(), E.HAVE.has('chichi') ? 0 : E.loadChar('chichi').then(() => E.HAVE.add('chichi'))]), state: 'candidate',
    make(ctx, d) {
      const f = FOES.resident.make(ctx, { ...d, mesh: 'chichi', job: { calm: 1, ...(d.job ?? { at: [0, REACH0, 0] }), k: 'hammer', per: 1 } }); f.kind = ID; f.who = d.who ?? { id: ID, see: '戸を打つもの', who: '漁師の父', name: '〔仮〕' }; f.hp = f.max = Math.round(f.max / 72 * 250); f.pz = f.poise = 62; f.echo = Math.round(f.echo / 38 * 320); f.tough = 1; f.mass = 1.4; f.mouth = 3; const J = f.J; door(ctx, f, J); J.touch = 0; J.met = ctx.WHO?.st(ID) === 1; J.done = () => answer(ctx.T); J.empty = () => !D?.pile.n;
      f.shell = new Set([5, 4, 3, 2, 1]); if (J.met) { f.body.part?.('crust_1', false); f.shell.delete(1); } // 会い直した父は、顔の殻だけが無い
      const h0 = f.onHit; f.onHit = h => { if (f.peace) { f.hs = .05; return { ...h, dm: h.dm }; } if ((f.cn === 'cj_pick' && f.t < 1.3 || f.cn === 'jd_pick' && f.t < 1.4) && D) { scatter(ctx, ctx.P.pos); f.mouth = 0; f.comb = []; f.play('lr_hurt'); } const r = h0(h), k = (f.hp - (r?.dm ?? h.dm)) / f.max, left = [5, 4, 3].filter(n => f.shell.has(n)); if (left.length && k < [.66, .77, .88][left.length - 1] && k > 0) { const at = h.at ?? ctx.P.pos; left.sort((a, b) => f.body.wp(AT[a], v()).distanceTo(at) - f.body.wp(AT[b], v()).distanceTo(at)); crack(f, ctx, left[0], ctx.P.pos); } return r; };
      const ds = f.dispose; f.dispose = () => { ds(); if (D?.f === f) close(); }; f.per = ai; return f;
    },
    ai: (f, dt, ctx) => { if (f.laid) return; if (!ai(f, dt, ctx)) FOES.resident.ai(f, dt, ctx); } };
  return { update, clear: close, get door() { return D; }, answer };
}
