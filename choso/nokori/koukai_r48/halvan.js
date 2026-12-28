// 灯守 ハルヴァン（白塩、倒れ灯台）。docs/27-core.md
// 何を待っているか：海からの灯の返事。灯を回すのは、裁くためでなく、帰る船を探すため。殻のある間は、見つけた者が誰でも裁きを落とす
//  前半から同じ：灯の一巡（bs_beam）を、塩柱の陰か転がりでやり過ごす。照らされると裁きが落ちる
//  この主でしか起きない読み：灯が誰も見つけずに過ぎると、灯守は場の真ん中へ戻り、灯を海へ向けて返事を待つ。前半は一度だけ、短く（前触れ）
//  葬る一手：それまで隠れ続けた光へ、海の側から自分で入る。船の居るほど離れて、光の中に立ち続ける。それが返る船になる
//   一度めは確かめるだけ：灯を下ろし、また戦いに戻る。二度めは灯がゆっくり左右へ動く。船なら、光に付いて来る。光の中を歩いて、離れない
//   近すぎると船に見えない（灯の足もとは暗い）。背から斬れば深く入るが、待つのをやめて振り返る。誰も立たなければ、灯を下ろして向かって来る
//  葬ると：灯が赤から白へ変わり、沖に小舟の灯が三つともる。力で倒すと：灯は赤いまま消え、海は暗いまま
import { THREE } from './engine.js';
import { clip } from './char.js';
import { MF, STF, COMBOS, rest } from './moves_foes.js';
import { hito, lay, later, snd } from './nushi.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), cl = (x, a, b) => Math.min(b, Math.max(a, x)), PI = Math.PI;
export const K = 'boss_salt', NEAR = 5.2, FAR = 19, HOLD = 1.9, HOLD2 = 4.4, WAIT = 6.5, YURE = .55; // 船に見える間合い（m）・一度めに立ち続ける秒・二度めに付いて行く秒・待つ秒・二度めの灯の振れ（ラジアン）
const b = STF[K], c = (k, o) => clip(b, k, o);
Object.assign(MF, {
  // 殻が割れる：両手で灯を庇う。割れて、背が起きる
  bh_ware: c([{ t: .40, yaw: 0, tw: 0, ln: .44, hy: -.24, two: 0, hh: 0, hp: .5, R: [-.20, .10, .34], B: [.05, 1, .12], L: [.10, .42, .22], fL: [.19, 0, .22, 0], fR: [-.21, .02, -.26, .5], e: 'q' }, { t: 1.10, ln: .50, hy: -.28, hp: .6 }, { t: 1.34, ln: .06, hp: -.28, L: [.40, .10, .26], e: 'out' }, { t: 1.95, ln: -.02, hy: -.03, hp: -.20, L: [.32, -.20, .24], fL: [.19, 0, .14, 0], fR: [-.21, 0, -.14, .05] }, rest(b, 2.9)], { crack: 1.18 }),
  // 灯を海へ向けて待つ：帆柱を立て、空いた手を灯の横へ上げて風を除ける。体は動かない
  bh_umi: c([{ t: .70, yaw: 0, tw: 0, ln: -.04, hy: .0, two: 0, hh: 0, hp: -.10, R: [-.62, .10, .10], B: [-.12, 1, .0], L: [.52, .56, .10], fL: [.17, 0, .10, 0], fR: [-.18, 0, -.10, .05], e: 'io' }, { t: 2.4, ln: .02, hp: -.04 }, { t: 4.2, ln: -.03 }, { t: 6.0, ln: .02 }], { hold: 1, len: 99, wait: 1 }),
  // 光の中に影が見えた：身を乗り出し、上げた手がゆっくり開く
  bh_kage: c([{ t: .6, yaw: 0, tw: 0, ln: .46, hy: -.10, two: 0, hh: 0, hp: -.20, R: [-.60, .0, .16], B: [-.22, 1, .10], L: [.30, .10, .56], fL: [.18, 0, .30, 0], fR: [-.19, 0, -.16, .1], e: 'io' }, { t: 2.2, ln: .52, L: [.26, .06, .60] }], { hold: 1, len: 99, wait: 1 }),
  // 一度めの返事：灯を下げ、目で確かめる。まだ信じない
  bh_tashika: c([{ t: .5, ln: .30, hp: .05, L: [.40, .10, .46], hh: 0 }, { t: 1.5, ln: .10, hp: .18, L: [.34, -.24, .30] }, { t: 2.2, hh: .3 }, rest(b, 3.0)], {}),
  // 返事が無かった：手が落ち、灯を下ろす
  bh_inai: c([{ t: .45, ln: .20, hp: .45, L: [.34, -.40, .14], e: 'io' }, { t: .85, ln: .10, hp: .05, hh: .4 }, { t: 1.0 }], { chain: .95, track2: [.45, 1.0] }),
  // 葬られる：帆柱を置き、膝をつき、両手で灯を包む。灯が白く小さくなって消える
  bh_lay: c([{ t: .8, yaw: 0, tw: 0, ln: .10, hh: 0, hp: -.10, two: 0, R: [-.36, -.10, .30], B: [-.3, 1, .1], L: [.36, -.10, .34] }, { t: 2.0, hy: -.44, ln: .20, hp: .10, R: [-.40, -.40, .30], B: [-.98, .04, .16], fL: [.15, .03, -.24, 1.0], fR: [-.15, .03, -.28, 1.0], e: 'io' }, { t: 3.1, ln: .10, hp: .02, R: [-.12, .46, .20], L: [.12, .46, .20], hy: -.46 }, { t: 3.9, hp: .10 }, { t: 5.0, hp: .85, ln: .46, hy: -.50, R: [-.08, .20, .28], L: [.08, .20, .28] }], { hold: 1, len: 99, put: 1.9 }) });

export function install(E) {
  const { finish, FACE } = E; let ships = [];
  /** 海の向き：場の外で、いちばん低く、いちばん広い向き */
  function sea(ctx, ar) { if (ar.sea8 !== undefined) return ar.sea8; let best = 0, lo = 1e9; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; let s = 0; for (const [w, q] of [[-.13, .5], [0, 1], [.13, .5]]) for (const r of [22, 34, 50, 70, 95]) s += Math.max(-6, ctx.W.raw(ar.x + Math.sin(a + w) * r, ar.z + Math.cos(a + w) * r) - ar.y) * q; if (s < lo - 1e-6) { lo = s; best = a; } } return ar.sea8 = best; }
  function stop(f) { f.beams?.[0].mat.uniforms.c.value.setRGB(2.6, 1.75, .8); f.h8.umi = 0; f.h8.lit = 0; f.h8.cut = 0; f.h8.t0 = f.T8; }
  const shade = (f, ctx, o, q) => { const dx = q.x - o.x, dz = q.z - o.z, k = dx * dx + dz * dz; return E.pillars().some(p => { const e = ((p.x - o.x) * dx + (p.z - o.z) * dz) / k; return e > 0 && e < 1 && Math.hypot(o.x + dx * e - p.x, o.z + dz * e - p.z) < p.r; }); };
  function think(f, dt, ctx) {
    const { P, T, near, wrap } = ctx, h = f.h8, ar = f.arena; if (!ar) return; f.T8 = T; const s = sea(ctx, ar);
    // 灯が一巡した。誰か見つかったか
    if (f.cn === 'bs_beam') { if (f.t < .1) h.m0 = P.mark ?? 0; h.beam = 1; if ((P.mark ?? 0) > Math.max(T, h.m0 ?? 0)) h.beam = 0; if (h.beam && f.t > f.c.beam[1] + .5 && (f.bare || f.phase === 1 && !h.sign) && !h.umi) { h.umi = 1; h.u0 = T; h.beam = 0; f.comb = []; f.c = null; f.cn = ''; if (!f.bare) h.sign = 1; } }
    if (!h.umi) { h.s0 ??= T; if ((f.bare ? T - Math.max(h.t0, f.beamT ?? -99) > 9 : f.phase === 1 && !h.sign && T - h.s0 > 3.5 && T - (f.b8 ?? -99) > 9) && !f.c && f.cd < .3 && !((P.mark ?? 0) > T) && !P.dead) { f.beamT = f.b8 = T; f.play('bs_beam'); f.or = Math.random() < .5 ? 1 : -1; } return; }
    if (f.open || f.cn === f.clips.stag || f.dead) { stop(f); return; }
    const o = f.body.wp('head', v()), x = ar.x - Math.sin(s) * 5 - f.pos.x, z = ar.z - Math.cos(s) * 5 - f.pos.z, l = Math.hypot(x, z);
    if (h.umi === 1) { // 場の奥へ歩いて戻り、灯を海へ
      if (l > .5 && T - h.u0 < 5) { f.turn(Math.atan2(x, z), 3, dt); finish(f, dt, ctx, x / l * 3.4, z / l * 3.4); return 1; } h.umi = 2; h.u1 = T; h.lit = 0; f.play('bh_umi', .4); }
    const need = h.seen ? HOLD2 : HOLD; if (h.seen && h.lit > .5) h.mv = (h.mv ?? 0) + dt; const s1 = s + (h.seen ? YURE * Math.sin((h.mv ?? 0) * .62) * h.mvd : 0); f.turn(s1, 1.9, dt); const on = T - h.u1, max = f.bare ? WAIT + (h.seen ? 3 : 0) : 2.6, d = near(f, P), a = Math.atan2(P.pos.x - o.x, P.pos.z - o.z), up = Math.abs(wrap(f.face - s1)) < .12 && on > .8;
    const inL = up && !P.dead && d > NEAR && d < FAR && Math.abs(wrap(a - f.face)) < .075 + P.r / d && !shade(f, ctx, o, P.pos) && ctx.W.ray(o.clone(), P.pos.clone().setY(P.pos.y + 1.1), .05) > .95; h.on = up;
    if (f.bare) { h.lit = cl(h.lit + (inL ? dt : -dt * .7), 0, need); if (h.lit > .3 && f.cn === 'bh_umi') { f.play('bh_kage', .3); snd(ctx, 'breath/in_soft', o, { dB: 4, r: .7 }); } else if (h.lit <= .02 && f.cn === 'bh_kage') f.play('bh_umi', .4); }
    if (h.lit >= need && !h.seen) { stop(f); h.seen = 1; h.mv = 0; h.mvd = Math.random() < .5 ? -1 : 1; f.comb = []; f.play('bh_tashika', .3); snd(ctx, 'breath/out_soft', o, { dB: 4, r: .7 }); return; }
    if (h.lit >= need) { light(f, ctx, s); f.end = '灯守、船の灯を見る'; stop(f); return lay(f, ctx), 1; }
    if (h.cut && T > h.cut + .5) { stop(f); h.seen = 0; f.comb = []; f.play(d < 4.4 ? 'bs_sweep' : 'bs_leap'); return; }
    if (on > max && !(h.lit > .3 && on < max + need)) { stop(f); f.comb = f.bare ? [d < 5 ? 'bs_sweep' : 'bs_leap'] : []; f.play('bh_inai'); }
  }
  // 灯の見た目：海へ伸びる一筋。影が見えると、赤みが抜けて白くなる
  function after(f, dt, ctx) { const h = f.h8, B = f.beams; if (!h.umi || h.umi < 2 || !B) return; const m = B[0], s = f.arena.sea8, o = f.body.wp('head', v()); o.y += .29 * f.sc; m.visible = true; m.position.copy(o); const P = ctx.P, dx = P.pos.x - o.x, dz = P.pos.z - o.z, ds = Math.hypot(dx, dz), inn = f.bare && h.on && ds > NEAR && Math.abs(ctx.wrap(Math.atan2(dx, dz) - f.face)) < .12, far = cl(inn ? ds : 11, 7, 17), dn = Math.atan2(o.y - (inn ? P.pos.y : f.pos.y) - .9, far); h.dn8 = (h.dn8 ?? dn) + (dn - (h.dn8 ?? dn)) * Math.min(1, dt * 3); m.rotation.set(h.dn8, f.face, 0, 'YXZ'); /* 筋は、船の居るはずの所（11m 先）の胸の高さへ落ちる。人影が入れば、その人を照らす */ m.mat.uniforms.a.value = cl((ctx.T - h.u1 - .3) / .6, 0, 1) * (f.bare ? 1 : .55); const w = h.lit / (h.seen ? HOLD2 : HOLD); m.mat.uniforms.c.value.setRGB(2.6 + w * .6, 1.75 + w * 1.3, .8 + w * 2.0); f.core.material.color.setRGB(17, 11 + 5 * w, 5 + 10 * w); }
  // 沖に、小舟の灯が三つともる
  function light(f, ctx, s) { const ar = f.arena, T = ctx.T; for (let i = 0; i < 3; i++) later(T + 1.4 + i * 1.1, () => { const a = s + (i - 1) * .16 + .03, r = 62 + i * 9, m = new THREE.Sprite(new THREE.SpriteMaterial({ map: E.glow(), color: new THREE.Color(3.2, 2.7, 1.9), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, opacity: 0 })); m.scale.setScalar(1.6); const x = ar.x + Math.sin(a) * r, z = ar.z + Math.cos(a) * r; m.position.set(x, Math.max(ctx.W.raw(x, z), ctx.W.tide ?? -99, ctx.W.waterLevel?.(x, z) ?? -99) + 1.6, z); ctx.R.scene.add(m); ships.push({ m, t: ctx.T, y: m.position.y, i }); snd(ctx, 'impact/metal_hammer', v(ar.x + Math.sin(a) * 16, ar.y + 2, ar.z + Math.cos(a) * 16), { dB: -9, r: .8 + .12 * i, ref: 14, max: 80, occ: 0 }); }); }
  hito(E, K, { see: '灯を回すもの', who: '倒れ灯台の灯守', ware: 'bh_ware', lay: 'bh_lay', putS: 'impact/wood_hammer', putR: .5, think, after, bare(f, ctx) { f.beamT = ctx.T - 3; f.h8.t0 = -99; },
    make(f, ctx) { const p = f.play; f.play = (q, bl) => p.call(f, q === 'bs_roar' && f.phase === 2 && !f.bare ? 'bh_ware' : q, bl); if (!f.beams) { f.beams = E.lamps(ctx); } },
    hit(f, r, ctx) { const h = f.h8; if (f.cn === 'bs_beam' || h.umi === 1) return { ...r, ps: 0 }; /* 灯を回す間は、斬られても体勢を崩さない（足もとは暗く、斬れる） */ if (h.umi === 2) { f.lur8 = ctx.T; if (f.bare && !h.cut) h.cut = ctx.T; return { ...r, dm: r.dm * 1.3, ps: 0 }; } },
    dead(f, dt, ctx) { if (!f.laid) return; const k = cl(1 - (f.dt - 3.4) / 1.3, 0, 1); f.core.material.color.setRGB(15 * k, 14 * k, 12 * k); f.glow.material.opacity = .7 * k; f.glow.material.color.setRGB(1.5, 1.4, 1.2); } });
  return { update(dt, ctx) { for (const q of ships) { const u = cl((ctx.T - q.t) / 1.2, 0, 1); q.m.material.opacity = u * (.85 + .15 * Math.sin(ctx.T * 7 + q.i * 2)); q.m.position.y = q.y + .12 * Math.sin(ctx.T * .8 + q.i); } }, clear() { for (const q of ships) { q.m.removeFromParent(); q.m.material.dispose(); } ships = []; } };
}
