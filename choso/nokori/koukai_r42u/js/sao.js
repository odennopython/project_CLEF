// 客待ちのサオ（boss_shio_ferryman。島を出て最初の主。docs/46-nushi.md）
//  読み①：竿は長い。刃は先にしか無い。懐なら当たらないが、居続けると石突きで突き放される
//  読み②：突きは杭に刺さって、抜けなくなる（2.4秒）。払いは杭をへし折る。杭を盾にして、突きを誘う。場の杭は五本。外周の杭は折れない
//  半分で竿が折れ、読みが裏返る：短い二本で懐が一番危ない。三つ目の叩きつけを外させると、二本とも泥に刺さる（2.2秒）
import { THREE } from './engine.js';
import { STF } from './moves_foes.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), S = Math.sin, C = Math.cos, H = Math.hypot;
export const SOTO = [[17.13, -.07], [13.74, 10], [5.17, 16.03], [-5.25, 16.3], [-13.78, 9.98], [-16.96, 0], [-13.61, -10.07], [-5.28, -16.3], [5.37, -16.12], [13.67, -10.13]]; // 外周の杭（資料の chain_post）
const NAKA = [0, 1, 2, 3, 4].map(i => [S(i * 1.2566 + .5) * 7.4, C(i * 1.2566 + .5) * 7.4]), RK = .30, G1 = { lo: 2.9, hi: 4.9, bk: .85, walk: 1.8, run: 3.6, side: .6 }, G2 = { lo: .3, hi: 1.3, bk: .4, walk: 2.4, run: 5.0, dash: 2, side: .8 };
export function sao({ E, lord, ctxA }) {
  const { strap, FACE, gy } = E, gap = { ...G1 };
  const kuitate = (f, ctx, ar) => { // 場の杭：丸太を立てて、水の底まで沈める
    f.kui = NAKA.map(([x, z], i) => { const g = new THREE.Group(), m = new THREE.Mesh(E.G.log, E.MT.prop), y = gy(ar.x + x, ar.z + z, ar.y + 2); /* 丸太は細い方を上に */ m.rotation.set(Math.PI, i * 1.7, 0); m.scale.set(1.5, 1.5, 1.5); m.position.y = 1.83; m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(ar.x + x, y, ar.z + z); g.rotation.set(S(i * 2.1) * .07, 0, C(i * 1.3) * .07); ctx.R.scene.add(g); f.left8.push(g); return { x: ar.x + x, z: ar.z + z, m: g, on: 1 }; });
    f.kui.push(...SOTO.map(([x, z]) => ({ x: ar.x + x, z: ar.z + z, on: 1, soto: 1 })));
  };
  const oru = (f, ctx, q) => { q.on = 0; q.t = 0; q.a = Math.atan2(q.x - f.pos.x, q.z - f.pos.z); ctxA(ctx, 'impact/wood_axe', v(q.x, f.pos.y + 1, q.z), { dB: 4, r: .7 }); ctx.dust(v(q.x, f.pos.y + .6, q.z), 14, 1.2); ctx.splash(v(q.x, f.pos.y, q.z), 24, 1.4); };
  const mijikai = (f, ctx) => { // 竿が折れる：短い二本になる。先の半分は水へ落ちる
    if (f.oreta) return; f.oreta = 1; const p = f.body.wp('handR', v()), w = f.body.weapon; w?.removeFromParent(); strap(f, [E.G.mast, E.MT.prop], [], 1.08); f.body.weapon.scale.set(.78, .42, .78); { const m = f.clawL = new THREE.Mesh(E.G.mast, E.MT.prop); m.scale.set(.78, .42, .78); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; f.body.root.add(m); } /* 左の一本は、前腕に沿う（foes.js の rig） */
    const m = f.saki = new THREE.Mesh(E.G.mast, E.MT.prop); m.scale.set(f.sc, f.sc * .5, f.sc); m.position.copy(p).add(FACE(f).multiplyScalar(1.4)); m.rotation.set(1.35, f.face, .2); m.castShadow = true; ctx.R.scene.add(m); f.left8.push(m); m.vy = 1.5;
    ctxA(ctx, 'impact/wood_axe', p, { dB: 8, r: .55, ref: 12, max: 90 }); ctx.dust(p, 26, 1.6); ctx.shake(.5); f.st = STF.sao2; ctx.tip('竿が折れた。懐から離れろ', 3.2);
  };
  lord('boss_shio_ferryman', { p: 'sa8', v8: ['v_monk/alert', .62], mesh: 'ami', name: '岸なき渡し守', say: '竿は長い。懐へ入れ', end: '', tint: [.80, .84, .80], tr: 3.0, cd: [.75, .7], gap,
    body: { sc: 1.85, r: .36, h: 1.72, hp: 1200, pz: 120, echo: 1500 }, arm(f) { strap(f, [E.G.mast, E.MT.prop], [], 2.52); },
    make(f, ctx) {
      const s0 = f.strike.bind(f); f.strike = (L, on) => s0(L, on && f.phase === 1 && !f.oreta ? (o, h) => { if (H(ctx.P.pos.x - f.pos.x, ctx.P.pos.z - f.pos.z) - f.r - ctx.P.r < 1.45) { if (!f.fl.fu) { f.fl.fu = 1; ctxA(ctx, 'work/knock_in', ctx.P.pos, { dB: -4, r: .8 }); } return; } on(o, h); } : on); // 懐：刃の無い所
      const h0 = f.onHit; f.onHit = h => { const r = h0?.(h) ?? h; if (f.phase === 1 && !f.open && !f.sleep && ++f.kirare >= 3) f.nige = 1; return r; }; f.kirare = 0;
    },
    half(f) { f.comb = []; f.play('sa_oreru'); },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx, c = f.c; if (!f.kui) kuitate(f, ctx, ar); Object.assign(gap, f.oreta ? G2 : G1);
      for (const q of f.kui) { if (q.m && !q.on && q.t < 3) { q.t += dt; const u = Math.min(1, q.t * 1.3); q.m.rotation.set(C(q.a) * u * u * 1.45, 0, -S(q.a) * u * u * 1.45); q.m.position.y -= dt * (q.t > .8 ? .5 : 0); } if (q.m && q.on) for (const o of [P, f]) { const x = o.pos.x - q.x, z = o.pos.z - q.z, l = H(x, z), m = RK + o.r * .9; if (l < m && l > .01) { o.pos.x = q.x + x / l * m; o.pos.z = q.z + z / l * m; } } }
      if (f.saki && f.saki.vy !== undefined) { const m = f.saki; m.vy -= 9 * dt; m.position.y += m.vy * dt; m.rotation.x += dt * .5; const y = gy(m.position.x, m.position.z, ar.y + 2); if (m.position.y < y + .15) { m.position.y = y + .15; m.rotation.x = 1.52; m.vy = undefined; ctx.splash(m.position, 20, 1.2); } }
      // 竿が杭に当たる
      if (c?.kui && !f.oreta && f.t > c.hit[0] - .12 && f.t < c.hit[1] + .02) { const a = f.body.grip, b = f.body.tip, x = b.x - a.x, z = b.z - a.z, l2 = x * x + z * z; for (const q of f.kui) { if (!q.on || l2 < 1) continue; const u = Math.min(1, ((q.x - a.x) * x + (q.z - a.z) * z) / l2); if (u < .14 || H(a.x + x * u - q.x, a.z + z * u - q.z) > RK + .16) continue; if (c.kui === 2) { if (!q.soto) { oru(f, ctx, q); ctx.shake(.3); } continue; } /* 払いは、杭をへし折って通る */ f.comb = []; f.fl.kq = 1; f.play('sa_kui'); f.kq = q; ctxA(ctx, 'impact/wood_hammer', v(q.x, f.pos.y + 1.2, q.z), { dB: 7, r: .6, ref: 10, max: 90 }); ctx.shake(.45); ctx.vib(20); ctx.dust(v(q.x, f.pos.y + 1.3, q.z), 12, .9); f.kazu = (f.kazu ?? 0) + 1; break; } }
      if (f.cn !== 'sa_kui' && f.kq) { if (!f.kq.soto) oru(f, ctx, f.kq); f.kq = null; }
      if (f.cn === 'sa_kui' && !f.fl.gi && f.t > .9) { f.fl.gi = 1; ctxA(ctx, 'work/plank_give', f.pos, { dB: 2, r: .75 }); }
      if (f.cn === 'sa_oreru' && f.t > .82) mijikai(f, ctx); else if (f.phase === 2 && !f.oreta && !f.c) f.play('sa_oreru');
      // 三度斬られたら、技の切れ目で後ろへ跳び、突きへつなぐ
      if (f.open) f.kirare = f.nige = 0; if (f.nige && !f.oreta && f.phase === 1 && !P.dead && (!c || c.hit && f.t > c.hit[1] + .25 || c.boom && !c.hit && f.t > c.boom[0] + .30)) { f.kirare = f.nige = 0; f.comb = Math.random() < .35 ? ['sa_tsuki'] : []; f.play('sa_hiku'); f.cd = .5; ctxA(ctx, 'water/plunge', f.pos, { dB: -4, r: 1.2 }); ctx.splash(f.pos, 14, 1); return [0, 0]; }
      // 三つ目の叩きつけ：当たれば続く。離れて外せば、二本とも泥に刺さる。懐に居れば、回し払いが続く
      if (f.cn === 'sb_c') { f.fl.h0 = Math.max(f.fl.h0 ?? 0, P.hp); if (f.t > c.hit[1] + .10 && !f.fl.nu) { f.fl.nu = 1; if (P.hp >= f.fl.h0 - .5) { if (H(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.r - P.r > 1.5) { f.play('sb_nuke'); ctxA(ctx, 'water/plunge', f.pos, { dB: 3 }); ctx.splash(f.body.tip, 26, 1.5); } else f.fl.tsugi = 1; } } if (f.fl.tsugi && f.t > c.hit[1] + .34) f.play('sb_mawashi'); }
      return null;
    } });
}
