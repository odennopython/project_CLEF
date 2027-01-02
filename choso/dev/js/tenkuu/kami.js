// 天空の都に居る者（docs/77）。影だけで見分けがつき、一人ずつ読み方が違う
//   大きな門番　扉を盾にする。正面は通らない。扉を床に立てた後は、盾が無い
//   祈り手　　　背の輪の燭の数だけ、光を落とす。使い切ると、灯し直すまで動けない
import { THREE } from '../engine.js';
import { MF } from '../moves_foes.js';
import { v, rnd, cl, junbi, EK, kata, mono, motsu, kiru, oku, UP } from './kami_kata.js';
import { ireru } from './kami_ugoki.js';
import { hikage } from './kami_no.js';
import * as HI from './kami_fx.js';
import { install2 } from './kami_mutsu.js';
import { install3, henjiUgoku } from './kami_sora.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI, random } = Math;
let made = 0;
export function install(E, ctx0) {
  EK.load9 = E.load9; E.ctx = ctx0; E.glow = () => { const n = 64, a = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const x = (i % n + .5) / n * 2 - 1, y = ((i / n | 0) + .5) / n * 2 - 1, k = max(0, 1 - H(x, y)) ** 2.6 * 255; a.set([k, k, k, 255], i * 4); } const t = new THREE.DataTexture(a, n, n); t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; return t; };
  HI.setup(E); ireru(ctx0); install3(E, ctx0); if (made) return; made = 1; E.hito.push({ update(dt, ctx) { E.ctx = ctx; HI.update(dt); henjiUgoku(dt, ctx); }, clear() { HI.clear(); } }); hikage(E);
  const { FOES, spawn, rig, brain, shot } = E;
  /** 種を一つ登録する。o：{ body, yo, W 要る置き物, sp spawn の数, hold(f) 体の後, make, think(f,dt,c)→[vx,vz]|undefined, gap } */
  const tane = (k, p, o) => { let ok = 0; FOES[k] = { ready: () => ok && E.HAVE.has(o.body ?? 'player'), load: () => junbi(E, o.body ?? 'player', o.yo ?? k, o.W ?? []).then(() => { ok = 1; }), state: 'candidate',
    make(c, d) { const f = spawn(c, d, { kind: k, mesh: o.body ?? 'player', r: .36, h: 1.85, clips: { hurt: p + '_hurt', stag: p + '_stag', die: p + '_die' }, ...o.sp }); f.tr = o.tr ?? 3; f.kami = 1; o.arm?.(f, c); if (!f.body.weapon) E.strap(f, [E.G.none, E.MT.string], [], .2); rig(f, c); kiru(f, o.yo ?? k, { gai: o.gai ?? [1, 1, 1] }); o.make?.(f, c); return f; },
    ai(f, dt, c) { if (o.think?.(f, dt, c) === 1) return; brain(f, dt, c, typeof o.gap === 'function' ? o.gap(f) : o.gap); } }; };
  const once = (f, k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1), F = v(), L = v(), N = v(), Q = v(), D = v();

  // ---------- 大きな門番 ----------
  const TT = 6.5; // 立てた扉の残る秒
  /** 二人目の門番：一人目と打ち合う間は、6m より外で構えて待つ（挟まれると、5 秒に三打で死んだ。docs/119 §38）。相手にされている方（近い方、打たれた方）が一人目。一人目が倒れれば、すぐ出て来る */
  const niban = (f, c) => { if (f.dead || !f.aggro || globalThis.YASASHI0) { f.nib9 = 0; return; } if (c.T > (f.nbT ?? 0)) { f.nbT = c.T + .25; const te = o => c.near(o, c.P) - (o.nib9 ? 0 : 2.5) - (c.T - (o.utT ?? -99) < 4 ? 5 : 0) - (o.c ? 6 : 0); let a = 0; for (const o of c.foes) if (o !== f && o.kind === f.kind && !o.dead && o.aggro && c.near(o, f) < 24) { const d = te(o) - te(f); if (d < 0 || d === 0 && c.foes.indexOf(o) < c.foes.indexOf(f)) a = 1; } if (!a && f.nib9) f.cd = max(f.cd, .7); f.nib9 = a; } if (f.nib9) f.cd = max(f.cd, .4); };
  tane('tk_monban', 'mb', { W: ['tobira', 'kagihoko'], tr: 2.5, gap: f => f.nib9 ? { lo: 6.6, hi: 9, bk: 1.6, walk: 1.6, run: 3.2, dash: 99, side: .45, cd: [.8, 1.7] } : f.tatT ? { lo: 1.2, hi: 2.6, walk: 2.1, run: 4.2, dash: 2, side: .5, cd: [.4, 1.0] } : { lo: 1.4, hi: 2.8, walk: 1.5, run: 3.2, dash: 2.4, side: .3, cd: [.8, 1.7] },
    sp: { sc: 1.72, r: .44, h: 1.95, hp: 330, pz: 110, echo: 380, tough: 1, metal: 1, step: 1.3, quake: .12, br: .8, view: 18 },
    arm(f) { motsu(f, 'kagihoko', .92); f.tob = mono(f.body.root, 'tobira', .66); f.guard = f.gmax = 105; f.ta9 = v(); },
    make(f, c) {
      f.trail = new c.Trail(c.R.scene, [.75, .62, .36]); const tate = on => { const m = f.tob; if (on) { m.updateWorldMatrix(true, false); f.body.root.remove(m); c.R.scene.add(m); m.scale.setScalar(.66 * f.sc); const x = f.pos.x + S(f.face) * 1.75, z = f.pos.z + C(f.face) * 1.75, y = E.gy(x, z, f.pos.y + 1.5); m.position.set(x, y + 1.08 * .66 * f.sc, z); m.quaternion.setFromEuler(new THREE.Euler(-.05, f.face, .03, 'YXZ')); f.pil = { x, z, r: .72, o: { stand: 99, t: 0, tell: 0 } }; E.pillars().push(f.pil); f.tatT = c.T + TT; } else { m.removeFromParent(); f.body.root.add(m); m.scale.setScalar(.66); f.nukiPil(); f.tatT = 0; f.guard = f.gmax; } };
      f.tate9 = tate; f.nukiPil = () => { const A = E.pillars(), i = A.indexOf(f.pil); if (i >= 0) A.splice(i, 1); f.pil = null; }; f.dispose = () => { f.nukiPil(); f.tob.removeFromParent(); f.trail?.dispose?.(); };
      // 扉：左の手から提げる。守る間は体の正面、振る間は横へ外れる
      f.after = () => { if (f.tatT) return; const b = f.body, sk = f.dead || f.cn === 'mb_stag' ? 0 : 1, c9 = f.c, mae = !c9 || c9 === MF.mb_osu || c9 === MF.mb_tateru || c9 === MF.mb_hurt ? 1 : f.t < .35 ? 1 - f.t / .35 * .75 : .25; f.mae = (f.mae ?? 1) + ((sk ? mae : .1) - (f.mae ?? 1)) * min(1, (f.hdt ?? .016) * 9); b.wp('handL', Q); F.set(S(f.face), 0, C(f.face)); L.set(F.z, 0, -F.x); N.copy(F).multiplyScalar(.25 + .75 * f.mae).addScaledVector(L, 1 - f.mae + .10); Q.addScaledVector(N.normalize(), .15 * f.sc); Q.y = max(Q.y - .10 * f.sc, E.gy(Q.x, Q.z, f.pos.y + 1) + (sk ? .80 : .55) * f.sc); if (f.cn === 'mb_tateru' && f.t < 1.14) Q.y += .10 * f.sc; oku(f.tob, b, Q, D.copy(UP).addScaledVector(F, sk ? .02 : -.5), N); };
      f.onHit = h => { if (f.dead) return h; const a = abs(c.wrap(c.angTo(f, c.P) - f.face)), up = !f.tatT && a < 1.05 && f.aggro && (!f.c || f.c === MF.mb_osu && f.t < 1.1 || f.c === MF.mb_tateru && f.t < 1.1) && !f.open; if (!up) return h; f.gT = c.T; f.guard -= h.ps * (h.hv ? 1.3 : .8); c.spark(h.at ?? f.pos, 12); if (f.guard <= 0) { f.guard = f.gmax; f.open = 1; f.comb = []; f.play('mb_stag'); c.A.clang?.(1.3); c.shake(.3); return { ...h, dm: h.dm * .4, ps: 0, blocked: 1, broke: 1 }; } c.A.clang?.(.9); f.cd = min(f.cd, .5); return { ...h, dm: h.dm * .06, ps: 0, blocked: 1 }; };
    },
    think(f, dt, c) { niban(f, c); if (!f.dead && f.c?.tate && once(f, 'ta', f.c.tate)) { f.tate9(1); c.dust(f.tob.position.clone().setY(f.pos.y + .2), 26, 1.8); } if (f.c?.nuku && once(f, 'nu', f.c.nuku)) f.tate9(0); if (f.dead && f.pil) f.nukiPil(); if (f.tatT && !f.dead && c.T > f.tatT && !f.c) { const x = f.tob.position.x - f.pos.x, z = f.tob.position.z - f.pos.z, l = H(x, z); if (l < 2.6 || c.T > f.tatT + 6) f.play('mb_nuku'); else { f.turn(Math.atan2(x, z), 4, dt); if (f.body.root.visible) { E.finish(f, dt, c, x / l * 2.6, z / l * 2.6); return 1; } } } } });

  // ---------- 祈り手 ----------
  const NR = 12;
  /** 祈り手の得物：柄の長い、三日月の刃の杖。前は手ぶらに見え、遠目に敵か住人か分からなかった（docs/95 §6） */
  let TSUE = null; const tsue = () => { if (TSUE) return TSUE; const P = [], N = [], K = [], I = [], put = (p, n, c) => { P.push(...p); N.push(...n); K.push(...c); return P.length / 3 - 1; }, ki = [.055, .040, .030], ha = [.045, .042, .044], hs9 = [.13, .125, .12], kin = [.50, .33, .12]; for (const [y0, y1, r0, r1, c] of [[-1.15, 1.72, .022, .020, ki], [1.60, 1.86, .040, .034, kin], [-1.22, -1.10, .006, .034, kin]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, b = (i + 1) / 6 * 6.2832, q = [[a, y0, r0], [b, y0, r0], [b, y1, r1], [a, y1, r1]].map(([t, y, r]) => put([S(t) * r, y, C(t) * r], [S(t), 0, C(t)], c)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } /* 刃：柄の頭から弧を描いて前へ張り出す。背は厚く、刃先は薄い */ const M9 = 14; for (const f of [1, -1]) { let v0 = null; for (let i = 0; i <= M9; i++) { const u = i / M9, t = -2.25 + 3.5 * u, r1 = .60, w = .25 * S(Math.min(1, u * 1.08 + .02) * PI) ** .7 + .004, cx = S(t), cy = C(t), a = put([f * .013, 2.16 + cy * r1, .47 + cx * r1], [f, 0, 0], ha), b = put([0, 2.16 + cy * (r1 + w), .47 + cx * (r1 + w)], [f * .7, cy * .7, cx * .7], hs9); if (v0) f > 0 ? I.push(v0[0], v0[1], b, v0[0], b, a) : I.push(v0[0], b, v0[1], v0[0], a, b); v0 = [a, b]; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); g.rotateY(PI / 4); /* 正面からも横からも、刃の弧が見える向き */ return TSUE = [g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .25, side: 2 })]; };
  tane('tk_inori', 'in', { arm: f => { E.strap(f, tsue(), [], 1.9); f.body.weapon.castShadow = true; }, W: ['rin'], tr: 3.4, gap: { lo: 7, hi: 14, bk: .9, walk: 1.5, run: 2.6, dash: 5, side: .55, face: .9, cd: [.9, 1.8], sight: 1 },
    sp: { sc: 1.16, r: .36, h: 2.0, hp: 120, pz: 36, echo: 190, br: .7, step: 9, view: 24 },
    make(f, c) {
      f.uki = .34; f.shoku = NR; f.rin = mono(f.body.b.chest, 'rin', 1); f.rin.position.set(0, .80, -.05); f.akari = HI.tomoshibi(NR, .34); c.R.scene.add(f.akari); f.kk = new Float32Array(NR); f.dispose = () => { f.akari.removeFromParent(); f.akari.geometry.dispose(); f.akari.material.dispose(); }; f.onStep = () => { };
      f.after = () => { const b = f.body, dt = f.hdt ?? .016, g = f.dead || f.cn === 'in_stag' || f.cn === 'in_tomosu' ? 0 : 1; f.uki += (g * (.34 + .05 * S(c.T * 1.5 + f.ph0)) - f.uki) * min(1, dt * (g ? 2 : 6)); f.rise = max(0, f.uki); const w = f.rin; w.rotation.set(-PI / 2 + .16, .05, (f.rz = (f.rz ?? 0) + dt * (f.c?.toge ? .9 : .12))); w.updateWorldMatrix(true, false); for (let i = 0; i < NR; i++) { const a = i * PI / 6, on = i < f.shoku && !f.dead ? 1 : 0; f.kk[i] += (on - f.kk[i]) * min(1, dt * 7); Q.set(S(a) * .61, C(a) * .61, -.31).applyMatrix4(w.matrixWorld); f.akari.oku(i, Q.x, Q.y, Q.z); f.akari.teru(i, f.kk[i] * (.85 + .15 * S(c.T * 13 + i * 2.1)) * (b.root.visible ? 1 : 0)); } f.akari.material.size = .34 * f.sc; b.b.thighL?.scale.setScalar(.01); b.b.thighR?.scale.setScalar(.01); };   // 脚は持たない。裾の中は空
    },
    think(f, dt, c) {
      if (f.dead) return; const { P, T } = c, q = f.c; if (T > (f.nkT ?? 0)) { f.nkT = T + .8; f.nakama = null; let b = 1; for (const o of c.foes) if (o !== f && !o.dead && !o.boss && o.kind !== f.kind && c.near(o, f) < 18) { const r = o.hp / o.max; if (r < b) { b = r; f.nakama = o; } } if (b > .92) f.nakama = null; }
      if (f.shoku <= 0 && !q && f.aggro) { f.comb = []; f.play('in_tomosu'); f.open = 1; c.A.tone?.(520, 240, .8, .04); return; }
      if (f.cn === 'in_tomosu' && f.t > 2.6) f.shoku = min(NR, max(f.shoku, Math.floor((f.t - 2.6) / .09)));
      if (q?.toge && once(f, 'to', q.toge[0])) { const k = q.toge[1]; if (k === 'hashira') { const n = min(4, f.shoku), g = { t: -9, get n() { return c.T - this.t < .9 ? 1 : 0; }, set n(v) { this.t = c.T; } }; /* 柱は .44 秒おき。一本に当たると、よろめく間に次が必ず入り、三本で命の六割を失った。当たった後 .9 秒は、次の柱が当たらない（docs/117 T-38） */ for (let i = 0; i < n; i++) (f.q ??= []).push({ t: T + i * .44, o: { k: 'zone', kind: 'light', grp: g, r: 1.5, tell: 1.05, dm: 22 * f.dmg, ps: 44, lead: i % 2 ? .45 : 0 } }); f.shoku -= n; } else if (k === 'suji') { const n = 9, a = f.face, g = {}; for (let i = 0; i < n; i++) { const r = 2.4 + i * 1.7, p = v(f.pos.x + S(a) * r, f.pos.y + .5, f.pos.z + C(a) * r); shot({ k: 'zone', kind: 'light', grp: g, p, r: 1.05, tell: .80 + i * .07, dm: 24 * f.dmg, ps: 46 }); } f.shoku -= min(3, f.shoku); } else if (k === 'megumi' && f.nakama && !f.nakama.dead) { const o = f.nakama; f.shoku -= min(2, f.shoku); o.hp = min(o.max, o.hp + o.max * .35); o.ki9 = T + 7; o.cd = min(o.cd ?? 0, .3); o.poise = o.pz; HI.hashira(o.pos, 5.5, 1.5, 1.6, [2.2, 1.5, .6], () => o.pos); c.A.bell?.(.4); } }
    } });
  install2(E, tane, once);
}
