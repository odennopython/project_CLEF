// 働く人々：溺れた海の民の仕事と、その仕事から来る決まり。骨組みと頭は creatures.js、動きは moves_jobs.js
import { THREE } from './engine.js';
import { muki } from './char.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), PI = Math.PI, cl = (x, a, b) => Math.min(b, Math.max(a, x));
export function install({ def, spawn, brain, gy, FACE, MC, STC, CC, addProjectile, LimbBody }) {
  const two = { steps: { reach: .28, time: .32, lift: .10 }, phase: [0, 1], sway: .5, dip: .02 };
  /** 人の体の種類を一つ生む。b=体の開き方 */
  const man = (ctx, d, o, b = {}) => { const f = spawn(ctx, d, { r: .36, h: 1.7, sc: 1, br: 1.6, step: .45, ...o, body: (s, sc, t) => new LimbBody('c_' + o.kind, s, sc, { tint: t, grain: 5.5, gamt: .0010, sss: .4, ...two, ...b, steps: { ...two.steps, ...b.steps } }) }); return f; };
  const heavy = h => h.hv || h.ps >= 34, facing = (ctx, f) => Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face));
  const wake = (ctx, f, r) => { let n = 0; for (const o of ctx.foes) if (o !== f && !o.boss && !o.dead && !o.under && ctx.near(o, f) < r) { o.passive = 0; if (!o.aggro) n++; o.aggro = 1; o.hidden = 0; } return n; };
  /** 目の利かない者に渡す景色：相手の位置だけが、最後に聞こえた所になる */
  const hearing = (f, ctx) => { f.ear ??= { pos: ctx.P.pos.clone() }; const ghost = Object.create(ctx.P, { pos: { value: f.ear.pos } }); return Object.create(ctx, { P: { get: () => ghost } }); };
  const loud = (f, ctx) => { const P = ctx.P, d = ctx.near(f, P), sp = f.psp ?? 0; return d < 1.5 || sp > 4.2 && d < 15 || sp > 2.0 && d < 7.5 || P.c?.hit && d < 9; };
  const speed = (f, dt, ctx) => { const p = ctx.P.pos; if (f.pq) f.psp = (f.psp ?? 0) * .8 + Math.hypot(p.x - f.pq.x, p.z - f.pq.z) / Math.max(dt, 1e-3) * .2; (f.pq ??= p.clone()).copy(p); };

  // 霧鐘の子：遠くで三つ鳴らす。三つ目が鳴ると、近くの者がみな起きる。重い一撃で舌の紐が切れると、もう鳴らない
  def('ringer', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'ringer', h: 1.55, r: .32, hp: 62, pz: 24, echo: 70, tr: 4.5, view: 17, br: 2.2 }, { dip: .03 }); f.tongue = 1; f.calls = 0;
      f.during = (c, dt) => { (c.rings ?? []).forEach((t, i) => { if (f.t >= t && !f.fl['g' + i]) { f.fl['g' + i] = 1; f.tongue ? ctx.A.bell?.(i === 2 ? .9 : .45) : ctx.A.clang?.(.15); } }); if (c.bellAt && f.t >= c.bellAt && !f.fl.ba) { f.fl.ba = 1; ctx.A.bell?.(.3); } };
      f.call = () => { f.calls++; f.recall = ctx.T + 22; if (f.tongue) { const wet = (ctx.waterDepth?.(f.pos) ?? 0) > .05 || ctx.W.tide > 1; wake(ctx, f, wet ? 42 : 24); ctx.ring(f.pos.clone().setY(f.pos.y + .1), wet ? 14 : 9, 14, 0); ctx.shake(.12); } };
      f.onHit = h => { if (f.dead) return h; if (f.tongue && (heavy(h) || f.c === MC.ringer.call && f.t > 2.2)) { f.tongue = 0; ctx.spark(f.body.wp('handR'), 8); ctx.A.clang?.(.3); f.open = 1; f.play('mute'); return { ...h, broke: 1 }; } if (f.c === MC.ringer.call) { f.play('hurt'); f.cd = 1.4; } return h; }; return f;
    }, ai(f, dt, ctx) { if (f.recall && ctx.T > f.recall) { f.calls = 0; f.recall = 0; } const far = f.tongue && !f.calls; f.mk = f.tongue ? 1 : 1.15; brain(f, dt, ctx, { lo: far ? 6 : f.tongue ? 3.5 : .4, hi: far ? 11 : f.tongue ? 7 : 1.0, bk: 1.9, walk: 1.5, run: 3.6, side: 1.1, cd: far ? [.2, .5] : [.8, 1.8], roam: 3, cone: .9, chores: ['seek', 'doze', 'doze'] }); }
  });

  // 弔い女：梳いている間は何も見ない。走る、打つ、触れる、で起きる。離れれば座り直して続きを梳く
  def('mourner', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'mourner', h: 1.7, r: .40, hp: 128, pz: 48, echo: 120, tr: 2.6, view: 9, br: 1.0 }, { dip: .006, sway: .2, steps: { reach: .16, time: .26, lift: .05 }, dangle: { g: 6, d: .97 } }); f.passive = 1; f.sat = 1;
      const wk = () => { if (!f.sat || f.dead) return; f.sat = 0; f.passive = 0; f.aggro = 1; f.play('rise'); ctx.A.tone?.(520, 180, .7, .05); }; f.wakeUp = wk;
      f.mood = p => { if (f.sat) p.set(sitP); }; f.onHit = h => { if (f.sat && !f.dead) { wk(); return { ...h, dm: h.dm * 1.5 }; } return h; };
      f.during = c => { if (c.comb && Math.random() < .02) ctx.A.tone?.(1900, 1500, .05, .006); if (c.hush && f.t > .2 && !f.fl.hu) { f.fl.hu = 1; f.quiet = ctx.T + 1.2; } if (c.swirl && f.t > .9 && !f.fl.sw2) { f.fl.sw2 = 1; ctx.A.swing?.(.8, .9); ctx.dust(f.pos, 14, 1.2); } };
      f.hold = () => { if (f.aggro && !f.dead && ctx.T > (f.quiet ?? 0) && ctx.T - (f.sob ?? 0) > 1.7 && ctx.near(f, ctx.P) < 18) { f.sob = ctx.T; ctx.A.tone?.(410 + Math.random() * 90, 330, .55, .02); } }; return f;
    }, ai(f, dt, ctx) {
      speed(f, dt, ctx); const d = ctx.near(f, ctx.P); if (f.sat && !ctx.P.dead) { const comb = f.c === MC.mourner.comb; if (f.aggro || d < 1.15 || (f.psp > 4.4 && d < 6.5) || (!comb && d < 7 && Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)) < 1.0 && f.c === MC.mourner.look)) f.wakeUp(); else if (!f.c) { f.combs = (f.combs ?? 0) + 1; f.play(f.combs % 2 ? 'comb' : 'look'); } }
      brain(f, dt, ctx, { lo: .6, hi: 1.5, walk: 1.05, run: 2.5, side: .5, cd: [.7, 1.6], cone: 1.1 }); if (!f.sat && !f.aggro && !f.back && !f.c) { f.sat = 1; f.passive = 1; f.combs = 0; }
    }
  });
  const sitP = Float32Array.from(MC.mourner.look.ks[3].p);

  // 壺かぶり：足音を追う。止まれば見失い、最後に聞こえた所を手探る。壺は重い二発で割れ、目が戻って荒れる
  def('ashi_tsubo', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'ashi_tsubo', sc: 1.03, h: 1.9, r: .42, hp: 135, pz: 54, echo: 105, tr: 3.2, view: 0, br: 1.4 }); f.pot = 60; f.parts = null; f.heard = -9; f.phase = 1;
      f.onHit = h => { if (f.dead || f.pot <= 0) return h; f.heard = ctx.T; (f.ear ??= { pos: ctx.P.pos.clone() }).pos.copy(ctx.P.pos); f.aggro = 1; f.pot -= h.ps * (heavy(h) ? 1.25 : .5); ctx.A.clang?.(.35); ctx.dust(h.at ?? f.pos, 5, .5); if (f.pot > 0) return { ...h, dm: h.dm * .5, ps: h.ps * .6, blocked: 1 }; f.body.hide('pot'); f.phase = 2; f.open = 1; f.view = 14; const p = f.body.wp('pot'); for (let i = 0; i < 9; i++) { const a = i * .7, to = v(f.pos.x + Math.sin(a) * (1 + i % 3 * .5), 0, f.pos.z + Math.cos(a) * (1 + i % 3 * .5)); to.y = gy(to.x, to.z, f.pos.y + 1); addProjectile({ k: 'rock', p: p.clone(), to, T: .45 + i % 3 * .08, H: .6, s: .5 }); } ctx.A.slam?.(.5); f.play('crack'); return { ...h, broke: 1 }; };
      f.alias = n => n; return f;
    }, ai(f, dt, ctx) {
      speed(f, dt, ctx); const wet = (ctx.waterDepth?.(f.pos) ?? 0) > .1; if (f.pot <= 0) { f.mk = 1.3; return brain(f, dt, ctx, { lo: .3, hi: 1.5, walk: 1.7, run: 4.2, dash: 1.5, side: 1.2, cd: [.4, .9], roam: 2 }); }
      f.mk = wet ? .7 : 1; if (loud(f, ctx)) { (f.ear ??= { pos: ctx.P.pos.clone() }).pos.copy(ctx.P.pos); f.heard = ctx.T; if (!f.aggro && !ctx.P.dead) { f.aggro = 1; f.cd = 1; ctx.A.growl?.(.7, .25); } } else if (f.aggro && ctx.T - f.heard > 5) { f.aggro = 0; f.goal = null; }
      brain(f, dt, hearing(f, ctx), { lo: .3, hi: 1.2, walk: 1.2, run: 2.5, dash: 2, side: 0, cd: [.7, 1.5], cone: .8, roam: 3, chores: ['listen', 'nod'] });
    }
  });

  // 泥被り：水から離れて二十数えると乾いて固まる。固まった体は刃を弾くが、拳を外した後の胸の罅だけは割れる
  def('ashi_doro', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'ashi_doro', sc: 1.04, h: 1.65, r: .50, hp: 165, pz: 66, echo: 110, tough: 1, tr: 2.6, view: 11, br: 1.0, wade: 1.4 }, { sss: .05, gamt: .0024, dip: .03, steps: { reach: .24, time: .40, lift: .09 } }); f.dry = 0; f.col0 = f.body.mat.color.clone();
      f.hold = dt => { const w = (ctx.waterDepth?.(f.pos) ?? 0) > .04 || ctx.W.tide > 1.2; f.dry = cl(f.dry + (w ? -dt / 4 : f.aggro ? dt / 20 : dt / 60), 0, 1); f.body.mat.color.copy(f.col0).multiplyScalar(1 + .85 * f.dry); f.body.mat.roughness = .72 + .5 * f.dry; if (f.dry > .5 && f.aggro && ctx.T - (f.ck ?? 0) > 1.1 && !f.c?.hush && ctx.near(f, ctx.P) < 14) { f.ck = ctx.T; ctx.A.tone?.(260 + Math.random() * 200, 90, .05, .03); } };
      f.onHit = h => { if (f.dead) return h; if (f.dry < .6) return { ...h, dm: h.dm * 1.1, ps: h.ps * .55 }; if ((f.c === MC.ashi_doro.fist && f.t > 1.3 || f.open) && facing(ctx, f) < 1.3) { f.dry = 0; f.open = 1; ctx.dust(h.at ?? f.pos, 26, 1.6); ctx.A.slam?.(.4); f.play('shed'); return { ...h, dm: h.dm * 2, broke: 1 }; } ctx.dust(h.at ?? f.pos, 6, .6); ctx.A.clang?.(.3); return { ...h, dm: h.dm * (heavy(h) ? .55 : .3), ps: h.ps * .7, blocked: 1 }; }; return f;
    }, ai(f, dt, ctx) { f.mk = 1.25 - .60 * f.dry; brain(f, dt, ctx, { lo: .3, hi: 1.2, walk: 1.4, run: 3.1, dash: 2, side: .5, cd: [.6, 1.5], roam: 3, chores: ['sky', 'sky', 'daub'] }); }
  });

  // 葦刈り：背の束を負うて沈み、葦を回りこむ。後ろから束の縄を断てば、隠れる所を失って背を丸める
  def('reedknight', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'reedknight', sc: 1.08, h: 1.8, r: .36, hp: 140, pz: 46, echo: 150, tr: 4.0, view: 15, br: 1.5 }, { steps: { reach: .34, time: .34, lift: .12 }, dangle: { g: 7, d: .96 } }); f.taba = 2; f.trail = new ctx.Trail(ctx.R.scene, [.55, .58, .48]); f.lowK = 0;
      f.mood = p => { const I = f.body.lang.I; if (f.low) { p[I.hy] = -.40; p[I.ln] = .34; p[I.hp] = -.45; p[I.sd] = Math.sin(ctx.T * 7) * .05; } if (f.taba <= 0) { p[I.ln] += .28; p[I.hp] += .2; } };
      f.hold = () => { if (f.low && ctx.T - (f.rs ?? 0) > .8 && ctx.near(f, ctx.P) < 16) { f.rs = ctx.T; ctx.A.tone?.(3200, 1800, .14, .010); } };
      f.onHit = h => { if (f.dead || f.taba <= 0) return f.taba <= 0 ? { ...h, dm: h.dm * 1.2 } : h; if (facing(ctx, f) > 1.8) { f.taba -= heavy(h) ? 2 : 1; ctx.dust(f.body.wp('taba'), 14, 1); if (f.taba <= 0) { f.body.hide('taba'); f.low = 0; f.open = 1; f.play('shorn'); return { ...h, broke: 1 }; } } else if (f.low) return { ...h, ps: h.ps * 1.5 }; return h; }; return f;
    }, ai(f, dt, ctx) { const d = ctx.near(f, ctx.P); f.low = f.aggro && f.taba > 0 && d > 2.6 && !f.c; f.mk = f.taba > 0 ? 1 : .8; brain(f, dt, ctx, f.taba > 0 ? { lo: f.cd > .5 ? 3.6 : .8, hi: f.cd > .5 ? 5.4 : 1.7, walk: 1.9, run: 3.8, side: 2.2, bk: 1.2, cd: [1.6, 2.8], roam: 4, chores: ['reap', 'reap'] } : { lo: 1.0, hi: 1.8, walk: 1.4, run: 2.6, side: .8, cd: [.9, 1.7] }); }
  });

  // 投網打ち：体の捻りの側へ網が開く。網が手に無い間だけ、腰の銛
  const netTex = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff'; g.lineWidth = 3.2; for (let i = -16; i <= 32; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 - 256, 256); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }; let NT = null;
  class NetMesh { // 飛んで開き、落ちて地に沿い、手繰られて戻る網
    constructor(scene, r) { this.s = scene; this.r = r; const g = new THREE.CircleGeometry(1, 40, 0, PI * 2), N = 6, M = 40, p = [], u = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = j / M * PI * 2, q = i / N; p.push(Math.cos(a) * q, 0, Math.sin(a) * q); u.push(Math.cos(a) * q * 1.4, Math.sin(a) * q * 1.4); if (i < N && j < M) { const k = i * (M + 1) + j; ix.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); } } g.dispose(); this.g = new THREE.BufferGeometry(); this.g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); this.g.setIndex(ix); this.g.computeVertexNormals(); this.b = Float32Array.from(p); this.m = new THREE.Mesh(this.g, new THREE.MeshStandardMaterial({ color: 0x4a4030, alphaMap: NT ??= netTex(), alphaTest: .42, side: THREE.DoubleSide, roughness: .9 })); this.m.castShadow = true; this.m.frustumCulled = false; scene.add(this.m); }
    set(c, open, drop, ground) { const P = this.g.attributes.position, b = this.b, k9 = this.k9 ??= [], y0 = ground(c.x, c.z); if (k9[0] === c.x && k9[1] === c.y && k9[2] === c.z && k9[3] === open && k9[4] === drop && k9[5] === y0) return; /* 地に着いて動かない間は、組み直さない */ k9[0] = c.x; k9[1] = c.y; k9[2] = c.z; k9[3] = open; k9[4] = drop; k9[5] = y0; for (let i = 0; i < P.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], q = Math.hypot(x, z), R = this.r * open, wx = c.x + x * R, wz = c.z + z * R, hang = c.y + (1 - q) * .35 - q * q * .55 * open; const g = ground(wx, wz) + .035 + .03 * Math.sin(x * 19 + z * 7) ** 2; P.setXYZ(i, wx, Math.max(g, hang * (1 - drop) + g * drop), wz); } P.needsUpdate = true; muki(this.g, 41, 7); const N = this.g.attributes.normal.array; for (let i = 0; i < 123; i++) N[i] = N[i + 123]; /* 真ん中の一点は、すぐ外の輪の向き */ }
    dispose() { this.s.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
  }
  def('netter', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'netter', sc: 1.05, h: 1.75, r: .38, hp: 118, pz: 42, echo: 115, tr: 3.6, view: 16 }, { dangle: { g: 8, d: .95 } }); f.out = 0; f.body.hide('spear'); const g = (x, z) => gy(x, z, f.pos.y + 2);
      f.alias = n => n === 'castR' && Math.random() < .5 ? 'castL' : n;
      f.cast = (k, tell) => { const s = k === 'netR' ? 1 : -1, P = ctx.P, a = ctx.angTo(f, P), n = cl(ctx.near(f, P), 1.8, 7), to = v(f.pos.x + Math.sin(a + s * .55 / Math.max(1, n * .5)) * n, 0, f.pos.z + Math.cos(a + s * .55 / Math.max(1, n * .5)) * n); to.y = g(to.x, to.z); f.body.hide('net'); f.out = 1; f.net ??= new NetMesh(ctx.R.scene, 1.75); f.nt = { from: f.body.wp('handR'), to, t: 0, T: tell, back: 0 }; ctx.A.swing?.(.6, .9); addProjectile({ k: 'zone', p: to.clone().setY(to.y + .5), r: 1.7, tell, dm: 8 * f.dmg, ps: 62 }); f.q ??= []; f.q.push({ t: ctx.T + tell, fn: () => ctx.A.clang?.(.2) }); };
      f.during = c => { if (!c.cast || !c.side0 || f.out || f.t < .32) return; if (!f.net) { f.net = new NetMesh(ctx.R.scene, 1.75); f.body.hide('net'); ctx.A.swing?.(.4, .5); } const p = f.body.wp('handR'), a = ctx.T * 9 * c.side0; p.x += Math.sin(a) * .28; p.z += Math.cos(a) * .28; p.y -= .10; f.net.set(p, .16 + .10 * Math.min(1, f.t), 0, g); }; const pl0 = f.play; f.play = (n, b) => { if (f.net && !f.out && !(typeof n === 'string' && n.startsWith('cast'))) { f.net.dispose(); f.net = null; if (n !== 'die' && n !== 's_die' && n !== 'b_die') f.body.hide('net', false); } return pl0(n, b); };
      f.hold = dt => { const n = f.nt; if (!n) return; n.t += dt; const u = Math.min(1, n.t / n.T); if (f.c?.haul) n.back = cl(f.t / f.c.haul, 0, 1); const p = tp.lerpVectors(n.from, n.to, u); p.y += Math.sin(u * PI) * 1.5 + .4 * (1 - u); if (n.back) { p.lerpVectors(n.to, f.body.wp('handR'), n.back * n.back); } f.net.set(p, n.back ? 1 - n.back * .8 : .15 + .85 * u, n.back ? 1 - n.back : u >= 1 ? 1 : u ** 6, g); if (n.back >= 1 || f.dead && n.t > 6) { f.net.dispose(); f.net = f.nt = null; if (!f.dead) { f.out = 0; f.body.hide('net', false); f.body.hide('spear'); } } else if (n.t > .9 && !f.spr && f.out) f.body.hide('spear', false); };
      const old = f.dispose; f.dispose = () => { f.net?.dispose(); old(); }; return f;
    }, ai(f, dt, ctx) { brain(f, dt, ctx, { lo: f.out ? .6 : 2.6, hi: f.out ? 1.6 : 5.0, bk: 1.0, walk: 1.5, run: 3.4, side: 1.3, cd: f.out ? [.5, 1.1] : [.7, 1.6], roam: 4, chores: ['mend'] }); }
  });
  const tp = v();

  // 鎚打ち：一、二、三。一と二の間に重い一撃が入ると拍を見失い、初めから数え直す。潮で鎚が冷えると火花は出ない
  def('hammerer', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'hammerer', sc: 1.12, h: 1.8, r: .46, hp: 265, pz: 96, echo: 230, tough: 1, tr: 2.6, view: 15, br: 1.2, quake: .10, step: .9 }, { spring: 280, steps: { reach: .30, time: .38, lift: .10 } }); f.trail = new ctx.Trail(ctx.R.scene, [1.0, .55, .25]);
      f.during = c => { (c.taps ?? []).forEach((t, i) => { if (f.t >= t && !f.fl['t' + i]) { f.fl['t' + i] = 1; const p = f.body.tip, d = ctx.near(f, ctx.P); if (d < 28) ctx.A.clang?.(i === 1 ? .35 : .7); ctx.spark(v(p.x, gy(p.x, p.z, f.pos.y + 1) + .1, p.z), i === 1 ? 6 : 12); if (!c.idle) ctx.shake(.12 * cl(1.3 - d / 12, 0, 1)); } }); if (c.sparkAt && f.t > c.sparkAt && f.t < 1.0 && !f.cold && Math.random() < .5) ctx.spark(f.body.tip, 2); };
      f.cast = (k, tell) => { if (f.cold) return; for (const [r, a] of [[2.2, .35], [2.2, -.35], [3.5, 0]]) addProjectile({ k: 'zone', kind: 'light', p: v(f.pos.x + Math.sin(f.face + a) * r, f.pos.y + .5, f.pos.z + Math.cos(f.face + a) * r), r: 1.0, tell, dm: 12 * f.dmg, ps: 16 }); ctx.spark(f.body.tip, 26); };
      f.onHit = h => { if (!f.dead && f.c === MC.hammerer.beat && f.t < 1.45 && heavy(h)) { f.play('lost'); f.cd = .5; return { ...h, broke: 1 }; } return h; }; return f;
    }, ai(f, dt, ctx) { f.cold = ctx.W.tide > 1 && (ctx.waterDepth?.(f.pos) ?? 0) > .05; brain(f, dt, ctx, { lo: .7, hi: 1.9, walk: 1.5, run: 2.8, side: .5, cd: [.8, 1.7], chores: ['forge', 'forge'] }); }
  });

  // 灰掻き：灰の山に見える背だけを出して待つ。逃がすと、別の所でまた埋まる
  def('ashghoul', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'ashghoul', h: 1.25, r: .42, hp: 96, pz: 36, echo: 100, tr: 5.0, view: 12, br: 2.0, step: .3 }, { steps: { reach: .30, time: .26, lift: .10 } }); const LB = ['A0La', 'A0Lb', 'A0Lc', 'A0Lf', 'A0Ra', 'A0Rb', 'A0Rc', 'A0Rf', 'G0La', 'G0Lb', 'G0Lc', 'G0Lf', 'G0Ra', 'G0Rb', 'G0Rc', 'G0Rf', 'head', 'neck', 'hips']; f.bur = 1; f.passive = 1; const P0 = Float32Array.from(MC.ashghoul.dig.ks[1].p); f.mood = p => { if (f.bur) p.set(P0); }; f.buf.set(P0); f.from.set(P0); f.tmp?.set?.(P0); f.hold = () => { const b = f.bur && !f.c || f.c?.ashAt && f.t < .80 ? 1 : 0; if (b !== f.hb) { f.hb = b; f.body.hide(LB, !!b); } };
      f.during = c => { (c.ashAt ?? []).forEach((t, i) => { if (f.t >= t && !f.fl['a' + i]) { f.fl['a' + i] = 1; ctx.dust(f.pos, i ? 40 : 10, i ? 2.0 : .9); i ? ctx.A.slam?.(.35) : ctx.A.growl?.(1.4, .2); } }); if (c.burrow && f.t > .3) { if (Math.random() < dtk) ctx.dust(f.pos, 3, .9); if (f.t >= c.burrow) f.bur = 1; } };
      f.cast = (k, tell) => { const n = f.body.wp('handR'); ctx.dust(n, 24, 1.6); for (const [r, a] of [[1.6, 0], [2.7, .42], [2.7, -.42], [3.7, 0]]) { const p = v(f.pos.x + Math.sin(f.face + a) * r, f.pos.y + .5, f.pos.z + Math.cos(f.face + a) * r); addProjectile({ k: 'zone', p, r: .95, tell, dm: 6 * f.dmg, ps: 22 }); (f.q ??= []).push({ t: ctx.T + tell, fn: () => ctx.dust(p.clone(), 12, 1.8) }); } };
      f.onHit = h => { if (f.bur && !f.dead) { f.bur = 0; f.passive = 0; f.aggro = 1; f.open = 1; ctx.dust(f.pos, 30, 1.8); f.play('stag'); return { ...h, dm: h.dm * 1.6, broke: 1 }; } return h; }; return f;
    }, ai(f, dt, ctx) {
      const d = ctx.near(f, ctx.P), wet = ctx.W.tide > 1.2 && (ctx.waterDepth?.(f.pos) ?? 0) > .1; f.mk = wet ? .55 : 1; if (f.bur && !ctx.P.dead && d < 2.7) { f.bur = 0; f.passive = 0; f.aggro = 1; f.face = f.face + ctx.wrap(ctx.angTo(f, ctx.P) - f.face) * .6; f.play('burst'); f.cd = 1; } else if (f.bur && f.aggro) f.aggro = 0;
      if (!f.bur && !f.c && !wet && (f.aggro && d > 8.5 || !f.aggro && !f.back)) { f.passive = 1; f.aggro = 0; f.play('dig'); f.home.set(f.pos.x, f.pos.y, f.pos.z); } if (f.bur) { f.lookY = 0; if (Math.random() < dt * .35 && d < 14) { ctx.dust(f.pos, 2, .5); ctx.A.growl?.(2.2, .06); } }
      brain(f, dt, ctx, f.bur ? { lo: 0, hi: 99, walk: 0, run: 0, side: 0, cd: [1, 1] } : { lo: .4, hi: 1.5, walk: 1.8, run: 4.4, dash: 2, side: 1.6, cd: [.5, 1.2] });
    }
  }); const dtk = .4;

  // 素潜り女：間合いの外から、岩を蹴って一息に来る。来る前に髪の水が三つ落ち、着いた後は水を払うまで動けない
  def('ama', {
    make(ctx, d) {
      const f = man(ctx, d, { kind: 'ama', sc: .99, h: 1.6, r: .33, hp: 92, pz: 34, echo: 105, tr: 4.8, view: 17, br: 1.1, swims: 1 }, { dip: .03, steps: { reach: .34, time: .27, lift: .13 }, dangle: { g: 9, d: .95 } }); f.trail = new ctx.Trail(ctx.R.scene, [.55, .62, .64]); const q = new THREE.Quaternion();
      f.body.extra = () => { const o = f.c?.oke; if (!o || f.t < o[0] || f.t > o[1]) return; const b = f.body, w = b.w.A0Lc, u = cl((f.t - o[0]) / .16, 0, 1) * cl((o[1] - f.t) / .16, 0, 1); b.at('A0Lf', b.T.A0Lf, tp); b.w.oke.p.lerp(tp, u); b.w.oke.q.slerp(q.copy(w.q).multiply(FLIP), u); };
      f.during = c => { (c.drip ?? []).forEach((t, i) => { if (f.t >= t && !f.fl['d' + i]) { f.fl['d' + i] = 1; ctx.A.tone?.(1500 + i * 180, 700, .06, .05); ctx.splash?.(f.body.wp('head'), 3, .4); } }); if (c.breath && f.t >= c.breath && !f.fl.br) { f.fl.br = 1; if (ctx.near(f, ctx.P) < 34) ctx.A.tone?.(1250, 1050, 1.3, .035); } }; return f;
    }, ai(f, dt, ctx) { const wet = (ctx.waterDepth?.(f.pos) ?? 0) > .5; f.mk = wet ? 1.2 : 1; brain(f, dt, ctx, { lo: f.cd > .6 ? 3.4 : 1.2, hi: f.cd > .6 ? 5.6 : 4.2, bk: 1.7, walk: 1.9, run: 4.2, side: 1.9, cd: [.9, 2.0], roam: 6, chores: ['whistle', 'crouch'] }); }
  }); const FLIP = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), PI * .5);
}
