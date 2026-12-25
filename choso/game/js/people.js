// 忘れ村の、仕事の道具で戦う三人。網の女・棺屋・鍵の男。父と井戸の母と同じ骨を持つ：
//  気づくまでは仕事（jobs.js）→ 気づけば襲う → 斬ると殻が割れる → 残り55%で顔が出る（f.bare、名が変わる）→ その人だけの瞬間（技の look の間）だけ f.hush
//  隙の作り方が、一人ずつ違う：
//   網の女：投げた網が空で戻ると、必ず中を覗く。網に掛かると覗かない ＝ 避けて、空にさせる
//   棺屋  ：大鋸の叩きつけが地に食い込むと、板を当てて寸法を測り直す ＝ 横薙ぎの内に居続け、叩きつけを誘う
//   鍵の男：戸の傍（3.4m）で手が空くと、灯を置いて錠を試す ＝ 戸口へ誘い込む
// 拠点の foes：{ k:'mura_ami'|'mura_kan'|'mura_kagi', x, z, a, who:{…}, job:{ …仕事の場所。k は省ける } }
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
import { HOLD } from './moves_life.js';
import { Rope, along } from './haha.js';
import { keep } from './mure.js';
import { crust, landed, recoil, stagger } from './kara.js';
import { yoko } from './shizume.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), UP = v(0, 1, 0);
export const PEOPLE = {
  mura_ami: { mesh: 'ami', job: 'net', id: 'mura_gyofu', see: '網を結ぶもの', who: '漁師の妻', hp: 560, pz: 64, echo: 210, shell: [3, 2], face: [1], hold: 'none', ph: { lo: .8, hi: 2.6, side: .7 } },
  mura_kan: { mesh: 'kan', job: 'saw', id: 'mura_hitsugi', see: '鋸を当てるもの', who: '棺屋', hp: 760, pz: 90, echo: 260, shell: [3, 4, 2], face: [1], hold: 'long', tough: 1, mass: 1.3, ph: { lo: .8, hi: 1.9, side: .35 } },
  mura_kagi: { mesh: 'kagi', job: 'keys', id: 'mura_kagi', see: '灯を持つもの', who: '鍵を預かる男', hp: 640, pz: 74, echo: 240, shell: [4, 3, 2], face: [1], hold: 'hang', ph: { lo: .7, hi: 2.2, side: .8 } } };

export function install(E) {
  const { FOES, drop, gy, brain, finish, FACE, mesh } = E, all = new Set(), play = (ctx, n, p, o) => ctx.A.play?.(n, { p, ...o });
  function crack(f, ctx, n) {
    if (!f.shell.has(n)) return; f.shell.delete(n); const m = f.body.shed?.('crust_' + n); if (!m) return; const o = m.material; m.material = new THREE.MeshStandardMaterial({ map: o.map, roughnessMap: o.roughnessMap, metalnessMap: o.metalnessMap, normalMap: o.normalMap, aoMap: o.aoMap, roughness: 1, metalness: 1, side: THREE.DoubleSide, color: o.color }); f.bits8.push(m); m.gone8 = ctx.T + 50;
    const P = ctx.P.pos, s = v(m.position.x - P.x, 0, m.position.z - P.z).normalize(), b = drop(ctx, m, v(s.x * rnd(.6, 1.5), rnd(.8, 1.7), s.z * rnd(.6, 1.5)), { r: .035, snd: 'step/salt' }); b.lie.setFromEuler(new THREE.Euler(rnd(-.3, .3) - 1.3, rnd(0, 6), rnd(-.3, .3))); play(ctx, 'world/salt_spike', m.position.clone(), { dB: f.cfg.face.includes(n) ? -5 : -10, r: rnd(.95, 1.3) }); for (let i = 0; i < 12; i++) ctx.FX.add(m.position, { x: rnd(-1, 1), y: rnd(0, 1.8), z: rnd(-1, 1) }, [.62, .60, .55, .7], rnd(.008, .022), rnd(.4, .9), -6);
  }
  // ---- 投網：束を持つ → 開いて飛び、落ちて沈む → 手繰って戻る ----
  function net(f, ctx) {
    const o = f.body.tool?.('toami'), t = f.body.tool?.('toami_taba'); if (!o || !t) return; f.body.weapon?.removeFromParent(); f.body.arm(t.geo, t.mat, 1, .15); const m = f.net = new THREE.Mesh(o.geo, o.mat); m.castShadow = true; m.frustumCulled = false; m.visible = false; ctx.R.scene.add(m); const R = f.rope8 = new Rope(ctx.R.scene, 9, .008); R.visible = false;
    f.step8 = (dt, ctx) => { const c = f.c, k = c?.net; if (!k || f.dead) { m.visible = false; R.visible = false; f.body.weapon.visible = f.aggro || !!f.dead; return; } const [t0, t1, t2, t3] = k, on = f.t > t0 && f.t < t3; m.visible = R.visible = on; f.body.weapon.visible = !on; if (!on) return; const F = FACE(f), H = f.body.wp('handR', v()); if (!f.netA) f.netA = v(); if (f.t - dt <= t0 || !f.fl.nt) { f.fl.nt = 1; f.netF = F.clone(); f.netA.copy(H); }
      const g = v().copy(f.pos).addScaledVector(f.netF, 2.9), y = gy(g.x, g.z, f.pos.y + 1); let u, s, h; if (f.t < t1) { u = (f.t - t0) / (t1 - t0); s = .22 + .95 * Math.min(1, u * 1.35); h = 1; m.position.lerpVectors(f.netA, g, u); m.position.y = f.netA.y + (y + .20 - f.netA.y) * u * u + 1.5 * u * (1 - u) * 2 + .3 * (1 - u); m.scale.set(s, .5 + .5 * u, s); } else if (f.t < t2) { m.position.set(g.x, y + .16, g.z); m.scale.set(1.17, .28, 1.17); } else { u = (f.t - t2) / (t3 - t2); m.position.lerpVectors(v(g.x, y + .2, g.z), v(H.x + f.netF.x * .3, H.y, H.z + f.netF.z * .3), u); s = 1.17 - u; m.scale.set(s, .28 + .8 * u, s); }
      m.rotation.y = f.face + f.t * 1.4; R.step(dt, H, v(m.position.x, m.position.y + .05, m.position.z), H.distanceTo(m.position) * 1.08, gy, f.pos.y + 1); };
    f.free8 = () => { m.removeFromParent(); R.dispose(); };
  }
  // ---- 鍵束の鎖：左手から。技の間は決めた通り道、普段は提がる ----
  function chain(f, ctx) {
    const k = f.body.tool?.('kagitaba'), l = f.body.tool?.('hi'); if (l && f.hang) { f.hang.m.geometry = l.geo; f.hang.m.material = l.mat; } if (!k) return; const m = new THREE.Mesh(k.geo, k.mat); m.castShadow = true; m.frustumCulled = false; ctx.R.scene.add(m); const at = v(), pr = v(); let init = 0;
    f.step8 = (dt, ctx) => { m.visible = f.body.root.visible && !f.dead; if (f.dead) return; const c = f.c, H = f.body.wp('handL', v()); pr.copy(at); if (c?.bk) { const [az, r, h] = along(c.bk, f.t), a = f.face + az; at.set(f.pos.x + Math.sin(a) * r, f.pos.y + h, f.pos.z + Math.cos(a) * r); if (f.t < .2) at.lerp(v(H.x, H.y - .55, H.z), 1 - f.t / .2); } else at.lerp(v(H.x, H.y - .55, H.z), init ? 1 - Math.exp(-12 * dt) : 1); init = 1;
      const d = v().subVectors(at, H), L = d.length() || 1; d.divideScalar(L); m.position.copy(H); m.quaternion.setFromUnitVectors(v(0, -1, 0), d); m.scale.set(1, L / 1.1 < .5 ? .5 : L / 1.1, 1); if (f.aggro && c?.bk) { const B = f.body; B.tip.copy(at).addScaledVector(d, .08); B.grip.copy(at).addScaledVector(d, -.35); B.mid.copy(H).addScaledVector(d, L * .4); if (at.distanceTo(pr) / dt > 5 && Math.random() < dt * 9) ctx.A.work?.('keys', { f, p: at.clone(), v: 1 }); } };
    f.free8 = () => m.removeFromParent();
  }
  const doorsOf = f => (f.def?.site ?? f.site)?.doors?.map(d => ({ x: f.def.site.x + d.x, z: f.def.site.z + d.z, a: d.a })) ?? [];
  // ---- 頭 ----
  function ai(f, dt, ctx) {
    const { P, near, inW, T } = ctx, C = f.cfg; let c = f.c; f.hush = 0; recoil(f, ctx); landed(f, P, /^kn_fit$/); if (!f.aggro) { f.fin8 = 0; return FOES.resident.ai(f, dt, ctx); } if (!f.fin8) { f.fin8 = 1; f.st = HOLD[C.hold]; f.lost0 = 1; if (f.J) f.J.step = null; f.gaze = null; }
    if (f.back || P.dead && !c || T - Math.max(f.seenT, f.see8 ?? -9) > 6 && !c) { f.back = 0; f.aggro = 0; f.sus = 0; f.lost0 = 0; f.home_ = 1; f.comb = []; f.hi = null; return FOES.resident.ai(f, dt, ctx); } if (near(f, P) < 5 && Math.abs(P.pos.y - f.pos.y) < 3 || near(f, P) < 20 && (!ctx.W.ray || ctx.W.ray(f.pos.clone().setY(f.pos.y + 1.5), P.pos.clone().setY(P.pos.y + 1.2), .1) > .97)) f.see8 = T;
    if ((!f.ph2 || !f.bare && f.cn !== 'pp_crack' && !c?.open) && f.hp < f.max * .55 && !(c?.hit && f.t < c.hit[1])) { f.ph2 = 1; f.comb = []; f.play('pp_crack'); c = f.c; }
    if (f.cn === 'pp_crack') { if (f.t > .5 && !f.fl.b2) { f.fl.b2 = 1; for (const n of C.shell) crack(f, ctx, n); } if (f.t > c.crack && !f.fl.k) { f.fl.k = 1; for (const n of C.face) crack(f, ctx, n); f.bare = 1; ctx.WHO?.know(f.who.id); play(ctx, 'breath/gasp', f.body.wp('head', v()), { dB: 0, r: f.vo }); f.dmg = 1; } }
    const strike = P.crit === f && P.cn === 'crit'; if (c?.look?.[1]) { if (strike && f.t > c.look[1] - .1) f.t = c.look[1] - .1; if (f.bare && (strike || inW(f.t, c.look))) f.hush = 1; }
    // 網：掛かったら息が乱れる。空なら覗く
    if (f.cn === 'am_net' && f.hitSet.has(P) && !f.fl.ct) { f.fl.ct = 1; P.stm = Math.min(P.stm ?? 0, 10); f.comb = f.comb.filter(n => n !== 'am_empty'); f.comb.unshift('am_needle'); }
    // 鍵の男：戸の傍で手が空くと、必ず錠を試す
    if (C.mesh === 'kagi') { if (f.cn === 'kg_try') { f.dr.m ??= yoko(f.dr.a, ctx.angTo(f, P), f.dr.l === undefined ? 3.2 : 1.3); /* 錠を試す間、主人公の側へ体を開く。戸の無い所では、手の中の鍵なので、こちらを向く。向きは始めに決め、回り込まれても追わない */ f.turn(f.dr.m, 7, dt); if (f.t > .55 && !f.fl.l) { f.fl.l = 1; ctx.A.work?.('keys', { f, p: f.body.wp('handL', v()), v: 1 }); } if (f.t > 1.35 && !f.fl.n) { f.fl.n = 1; play(ctx, 'world/deny', f.body.wp('handL', v()), { dB: -8, r: 1.2 }); } }
      else if (!c && !P.cl && T > (f.dt8 ?? 0)) { const d = f.dr = doorsOf(f).map(d => ({ ...d, l: Math.hypot(d.x - f.pos.x, d.z - f.pos.z) })).filter(d => d.l < 3.4).sort((a, b) => a.l - b.l)[0]; if (!d && f.bare && T - (f.tr8 ??= T) > 11) { f.tr8 = T; f.dr = { a: f.face }; f.play('kg_try'); finish(f, dt, ctx, 0, 0); return; } /* 戸の無い所では、手の中の鍵を一本ずつ確かめる */ if (d) { f.tr8 = T; const x = d.x - Math.sin(d.a) * .55 - f.pos.x, z = d.z - Math.cos(d.a) * .55 - f.pos.z, l = Math.hypot(x, z); if (l < .35 || (f.dgo = (f.dgo ?? 0) + dt) > 2.4) { f.dgo = 0; f.dt8 = T + 9; if (l < .8) { f.play('kg_try'); finish(f, dt, ctx, 0, 0); return; } } else { f.turn(Math.atan2(x, z), 6, dt); finish(f, dt, ctx, x / l * 2.6, z / l * 2.6); return; } } } }
    brain(f, dt, ctx, { walk: f.ph2 ? 2.2 : 1.9, run: f.ph2 ? 3.9 : 3.4, face: .7, cd: f.ph2 ? [.4, .9] : [.7, 1.5], ...C.ph });
  }
  for (const [K, C] of Object.entries(PEOPLE)) FOES[K] = { ready: () => FOES.resident.ready() && E.HAVE.has(C.mesh), load: () => Promise.all([FOES.resident.load(), E.HAVE.has(C.mesh) ? 0 : E.loadChar(C.mesh).then(() => E.HAVE.add(C.mesh))]), state: 'candidate',
    make(ctx, d) {
      const f = FOES.resident.make(ctx, { ...d, mesh: C.mesh, job: d.job && { ...d.job, k: d.job.k ?? C.job } }); f.kind = K; f.cfg = C; f.who = d.who ?? { id: C.id, see: C.see, who: C.who, name: '〔仮〕' }; const lv = f.max / 72; f.hp = f.max = Math.round(C.hp * lv); f.pz = f.poise = C.pz; f.echo = Math.round(f.echo / 38 * C.echo); f.tough = C.tough; f.mass = C.mass ?? 1; f.shell = new Set([...C.shell, ...C.face]); f.bits8 = []; f.ph2 = 0;
      if (ctx.WHO?.st(f.who.id) === 1) for (const n of C.face) { f.body.part?.('crust_' + n, false); f.shell.delete(n); } // 会い直すと、顔の殻だけが無い
      if (C.mesh === 'ami') net(f, ctx); if (C.mesh === 'kagi') chain(f, ctx); if (C.mesh === 'kan') { const t = f.body.tool?.('noko'); if (t) { f.body.weapon?.removeFromParent(); f.body.arm(t.geo, t.mat, 1, .92); } }
      const af = f.after; f.after = () => { af?.(); f.step8?.(f.hdt ?? .016, ctx); }; const h0 = f.onHit; f.onHit = h => { const r = keep(f, crust(f, h0(h), ctx, /^(am_empty|am_pull|kn_fit|kg_try)$/.test(f.cn))), k = (f.hp - (r?.dm ?? h.dm)) / f.max, L = C.shell.filter(n => f.shell.has(n)), i = C.shell.length - L.length; if (k > 0 && L.length && k < [.86, .75, .64][i]) crack(f, ctx, L[0]); return r; };
      const pl = f.play; f.play = (c, b) => { if (c === f.clips.die || c === 's_die' || c === 'b_die') { pl(c, b); if (f.net) f.net.visible = false; if (f.laid) return pl('pp_lay', b); return; } return pl(c, b); };
      stagger(f, ctx); const ds = f.dispose; f.dispose = () => { ds?.(); f.free8?.(); f.bits8.forEach(m => m.removeFromParent()); all.delete(f); }; all.add(f); return f;
    }, ai };
  return { update(dt, ctx) { for (const f of all) { if (f.bits8.length) f.bits8 = f.bits8.filter(m => ctx.T < m.gone8 || (m.removeFromParent(), false)); if (f.dead && !f.laid && !f.fl8) { f.fl8 = 1; for (const n of C0(f)) crack(f, ctx, n); } } }, clear() { for (const f of [...all]) { f.free8?.(); f.bits8.forEach(m => m.removeFromParent()); } all.clear(); } };
  function C0(f) { return f.cfg.face; }
}
