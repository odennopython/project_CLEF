// 天空の都の三体（docs/77）
//   天鎖しのガルドラム（門の主）　二枚の扉で前を閉ざす。打つ時だけ開く。半分で扉を床へ投げ、閃きを放つ。扉の陰に居れば当たらない
import { THREE } from '../engine.js';
import { MF, COMBOS } from '../moves_foes.js';
import { v, rnd, cl, junbi, mono, motsu, kiru } from './kami_kata.js';
import { ireru } from './kami_ugoki.js';
import * as HI from './kami_fx.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI, random } = Math;
export function nushi({ E, lord, ctxA }) {
  ireru(); const { FOES, gy, FACE } = E, once = (f, k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1), Q = v(), D = v();
  const yomu = (k, yo, W) => { let ok = 0; Object.assign(FOES[k], { mesh8: undefined, ready: () => ok, load: () => junbi(E, 'player', yo, W).then(() => { ok = 1; }) }); };
  const K = (k, L) => { COMBOS[k] = L.map(([w, near, far, c, p, ok]) => ({ w, near, far, c: c.split(' '), ...(p && { p }), ...(ok && { ok }) })); };
  // ================= 天鎖しのガルドラム =================
  K('boss_tk_mon', [[3, 0, 5.4, 'gn_nagi', 1], [2.4, 0, 6.4, 'gn_otosu', 1], [2.6, 3.4, 11, 'gn_tsuku', 1], [2.4, 3, 26, 'gn_hasamu', 1], [3, 0, 5.4, 'gn_nagi gn_kaesu', 2], [2, 0, 5.4, 'gn_nagi gn_kaesu gn_otosu', 2], [2.4, 3.4, 11, 'gn_tsuku gn_kaesu', 2], [2.6, 6, 22, 'gn_tobi', 2], [2.2, 3, 26, 'gn_hasamu gn_tsuku', 2], [6, 0, 40, 'gn_tozasu', 2, f => f.E9T !== undefined && f.T9 > f.E9T]]);
  const KT = .60, HZ = .335; // 扉の大きさと、面の前後
  lord('boss_tk_mon', { yuka: 1, p: 'gn', v8: ['v_giant/alert', .50], mesh: 'player', name: '天鎖しのガルドラム', say: '扉の開く時だけ、刃が通る', end: '', tr: 1.9, cd: [.9, .8], gap: { lo: 1.8, hi: 4.4, walk: 1.9, run: 3.6, dash: 3, side: .35 },
    body: { sc: 3.05, r: .40, h: 1.95, hp: 5200, pz: 210, echo: 16000, step: 1.6, quake: .20 },
    arm(f) { motsu(f, 'kannuki9', .86); },
    make(f, ctx) {
      f.dmg *= 1; f.kami = 1; f.hi9 = 0; f.guard = f.gmax = 220; f.tobi = [1, -1].map(s => { const g = new THREE.Group(); f.body.b.chest.add(g); const m = mono(g, 'tobira', KT); m.scale.x = KT * -s; m.position.set(-s * .50 * KT, 0, 0); g.s9 = s; g.m9 = m; g.nokori = 1; return g; }); f.tate = [];
      kiru(f, 'tk_mon', { gai: [1, 1, 1] }); f.trail = new ctx.Trail(ctx.R.scene, [1, .78, .40]); const G = f.mune = new THREE.Sprite(new THREE.SpriteMaterial({ map: E.glow(), color: new THREE.Color(2.4, 1.5, .6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); G.position.set(0, .01, .24); G.scale.setScalar(.5); f.body.b.chest.add(G);
      f.after = () => { const dt = f.hdt ?? .016, aku = f.dead || f.open || f.c && f.cn !== 'gn_stag' && f.t > .20 || f.phase === 2 ? 1 : f.sleep ? 0 : 0; f.hi9 += (aku - f.hi9) * (1 - Math.exp(-dt * (aku ? 7 : 3.2))); f.tobi.forEach(g => { if (!g.nokori) return; const s = g.s9, a = f.hi9; g.position.set(s * (.505 * KT * 2 * .985 + .03 * a), -.16 + .06 * a, HZ - .26 * a); g.rotation.set(0, s * (a * 2.35), 0); }); G.material.opacity = (.35 + .65 * f.hi9) * (f.dead ? max(0, 1 - f.dt) : 1) * (.85 + .15 * S(ctx.T * 3)); };
      const h0 = f.onHit; f.onHit = h => { const r = h0?.(h) ?? h; if (f.sleep || f.dead) return r; const a = abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)), ari = f.tobi.filter(g => g.nokori).length; if (!ari || f.hi9 > .45 || a > 1.15 || f.open) return a < 1 && f.hi9 > .5 ? { ...r, dm: r.dm * 1.12 } : r; f.guard -= h.ps * (h.hv ? 1.35 : 1); ctx.spark(h.at ?? f.pos, 16); ctx.A.clang?.(1); if (f.guard <= 0) { f.guard = f.gmax; ctx.A.clang?.(1.4); ctx.shake(.4); f.open = 1; f.comb = []; f.play('b_stag'); return { ...r, dm: r.dm * .4, ps: 0, blocked: 1, broke: 1 }; } return { ...r, dm: r.dm * .10, ps: 0, blocked: 1 }; };
      // 扉を一枚、床へ立てる
      f.nageru = (g, x, z) => { const m = g.m9; g.nokori = 0; m.updateWorldMatrix(true, false); const p0 = v(), q0 = new THREE.Quaternion(), k = KT * f.sc; m.getWorldPosition(p0); m.getWorldQuaternion(q0); m.removeFromParent(); m.position.copy(p0); m.quaternion.copy(q0); m.scale.set(k, k, k); ctx.R.scene.add(m); const y = gy(x, z, f.pos.y + 2), a = Math.atan2(f.pos.x - x, f.pos.z - z), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.10, a, rnd(-.07, .07), 'YXZ')), pil = { x, z, r: k * .56, o: { stand: 999, t: 0, tell: 0 } }; f.left8.push(m); HI.ugoku([], (dt, t) => { if (f.gone9) return true; const u = min(1, t / .85); m.position.lerpVectors(p0, D.set(x, y + 1.02 * k, z), u); m.position.y += 4 * u * (1 - u) * 3.2; m.quaternion.slerpQuaternions(q0, q1, min(1, u * 1.15)); if (u < 1) return false; ctx.A.slam?.(.9); ctx.shake(.6); ctx.dust(v(x, y + .2, z), 34, 2.2); E.pillars().push(pil); f.tate.push(pil); return true; }); };
    },
    free(f) { f.gone9 = 1; const A = E.pillars(); for (const q of f.tate) { const i = A.indexOf(q); if (i >= 0) A.splice(i, 1); } f.trail?.dispose?.(); },
    wake(f, ctx) { f.play('gn_hoeru'); ctx.A.bell?.(1); HI.hashira(f.pos, 16, 5, 3, [1.5, 1.0, .45], () => f.pos); },
    half(f, ctx) { f.comb = []; f.play('gn_hoeru'); f.han = 1; f.E9T = ctx.T + 5; },
    think(f, dt, ctx, ar) {
      f.T9 = ctx.T; const c = f.c, { P } = ctx; if (f.han && f.t > .9 && f.cn === 'gn_hoeru') { f.han = 0; const w = min(ar.w, ar.l, 13) * .58; f.tobi.forEach(g => { if (!g.nokori) return; const a = f.face + g.s9 * 1.15, x = cl(f.pos.x + S(a) * w, ar.x - ar.w + 2, ar.x + ar.w - 2), z = cl(f.pos.z + C(a) * w, ar.z - ar.l + 2, ar.z + ar.l - 2); f.nageru(g, x, z); }); f.tr = 2.6; }
      if (c?.toge && once(f, 'to', c.toge[0])) { const k = c.toge[1]; if (k === 'hasamu') { const go = (w, d) => { const p = P.pos.clone(); p.x += (P.vx ?? 0) * d; p.z += (P.vz ?? 0) * d; HI.hasamu(p, ctx.angTo(f, P) + PI / 2 + w, { tell: 1.20, dm: 30 * f.dmg, ps: 56, w: 5.4, hw: 1.0 }); }; go(0, .2); if (f.phase === 2) { let t9 = 0; HI.ugoku([], (d, t) => { if (f.dead) return true; if (t > .75) { go(PI / 2, .3); return true; } }); } } else if (k === 'tozasu') { f.E9T = ctx.T + rnd(17, 23); HI.hirameki(f, { R: 24, tell: 2.35, dm: 58 * f.dmg, at: () => f.body.wp('chest', Q).addScaledVector(FACE(f), 1.0), kabe: () => f.tate }); } }
      if (c?.wa && once(f, 'wa', c.wa)) ctx.ring(f.pos.clone().addScaledVector(FACE(f), 5).setY(f.pos.y + .1), 9, 10, f.phase === 2 ? 18 * f.dmg : 0);
      return null; } });
  yomu('boss_tk_mon', 'tk_mon', ['tobira', 'kannuki9']);
}
