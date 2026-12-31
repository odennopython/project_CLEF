// 忘れ村の井戸の母（docs/27-core.md、docs/regions/mura.md §4-2）。敵。釣瓶の桶と綱で戦う。
// 何を待っているか：十三本目の綱の家の者が、水を汲みに来ること。だから、自分の手でなく滑車が鳴ると、必ず井戸の口を振り返る。
//  戦い：綱を振り切るたびに桶を落とし、綱が滑車へ走って戻り、鳴る。母は振り返る。殻が割れて人が出た後は、その間だけが鎮められる（f.hush）
//  地の利：桶を壁や柱に引っ掛けさせると、綱が手を抜けて走り、長く振り返る
//  殻：顔の幕に罅（hibi）→ 背の殻の片側（中が空だと見える）→ 背のもう片側 → 体力55%で顔の幕が二枚とも。背に残るのは空のおぶい紐
//  鎮めずに倒すと：しばらくして、滑車が独りで一度だけ鳴り、桶が深い所で水に着く。休めば、また汲んでいる。背の殻だけが無い
// 拠点の foes：{ k:'mura_haha', x, z, a, who:{ id:'mura_ido', see:'水を汲むもの', who:'井戸の母', name }, job:{ at:[立つ x, z, 井戸へ向く向き], well:[井戸の真ん中 x, z, 滑車の高さ m（既定1.99）, 縁の半径 m（既定.85）]? }。省けば、村の井戸 v_ido（立つ所から .9m 先が口、空いた五番目の掛け釘は右手の前）に合う }
import { tomaru } from './todoku.js';
import { THREE } from './engine.js';
import { MF, STF } from './moves_foes.js';
import { POSE, WELL_ST } from './moves_life.js';
import { keep } from './mure.js';
import { crust, landed, recoil, stagger } from './kara.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = v(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), Q4 = THREE.Quaternion;
export const ID = 'mura_haha', WHO_ = 'mura_ido', TETHER = 7.6; // 綱の届く所まで

// ---- 綱：重さのある点の列。張れば真っ直ぐ、弛めば地面へ落ちる。描くのは一度 ----
export class Rope {
  constructor(scene, n, r = .0125) { this.n = n; this.p = Array.from({ length: n }, () => v()); this.o = this.p.map(q => q.clone()); const g = new THREE.CylinderGeometry(r, r, 1, 6, 1), m = new THREE.MeshStandardMaterial({ color: 0x7d6a48, roughness: .96 }); this.m = new THREE.InstancedMesh(g, m, n - 1); this.m.castShadow = true; this.m.receiveShadow = true; this.m.frustumCulled = false; scene.add(this.m); this.s = scene; this.on = 0; }
  lay(a, b) { this.p.forEach((q, i) => { q.lerpVectors(a, b, i / (this.n - 1)); this.o[i].copy(q); }); this.on = 1; }
  // a, b：両端（null なら自由）。L：長さ
  step(dt, a, b, L, gy, hint) {
    const p = this.p, o = this.o, n = this.n, seg = L / (n - 1), w = v(), d = v(); if (!this.on) this.lay(a ?? p[0], b ?? a ?? p[0]); dt = Math.min(dt, 1 / 30);
    for (let i = 0; i < n; i++) { w.copy(p[i]); p[i].addScaledVector(d.subVectors(p[i], o[i]), .975); p[i].y -= 9.8 * dt * dt; o[i].copy(w); }
    for (let k = 0; k < 10; k++) { if (a) p[0].copy(a); if (b) p[n - 1].copy(b); for (let i = 1; i < n; i++) { d.subVectors(p[i], p[i - 1]); const l = d.length() || 1e-4; if (l <= seg) continue; const e = (l - seg) / l, h0 = i === 1 && a ? 0 : i === n - 1 && b ? 1 : .5; p[i - 1].addScaledVector(d, e * h0); p[i].addScaledVector(d, -e * (1 - h0)); } }
    this.gt = ((this.gt ?? 0) + 1) % 3; this.gh ??= new Float32Array(n).fill(-1e9); for (let i = this.gt; i < n; i += 3) this.gh[i] = gy(p[i].x, p[i].z, hint); for (let i = 0; i < n; i++) if (p[i].y < this.gh[i] + .015 && !(i === 0 && a) && !(i === n - 1 && b)) { p[i].y = this.gh[i] + .015; o[i].x += (p[i].x - o[i].x) * .5; o[i].z += (p[i].z - o[i].z) * .5; }
    this.draw();
  }
  draw() { const M = new THREE.Matrix4(), q = new Q4(), s = v(), c = v(), d = v(); for (let i = 1; i < this.n; i++) { d.subVectors(this.p[i], this.p[i - 1]); const l = d.length(); c.addVectors(this.p[i], this.p[i - 1]).multiplyScalar(.5); q.setFromUnitVectors(UP, l > 1e-5 ? d.divideScalar(l) : UP); M.compose(c, q, s.set(1, l * 1.04, 1)); this.m.setMatrixAt(i - 1, M); } this.m.instanceMatrix.needsUpdate = true; }
  set visible(x) { this.m.visible = x; }
  dispose() { this.s.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
// 通り道の補間：点を滑らかにつなぐ
export function along(K, t) { let i = 0; while (i < K.length && K[i][0] < t) i++; if (!i) return K[0].slice(1); if (i >= K.length) return K.at(-1).slice(1); const a = K[i - 1], b = K[i], z = K[i - 2] ?? a, y = K[i + 1] ?? b, h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u; return [1, 2, 3].map(k => { const m0 = (b[k] - z[k]) / Math.max(1e-3, b[0] - z[0]) * h, m1 = (y[k] - a[k]) / Math.max(1e-3, y[0] - a[0]) * h; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m1; }); }

export function install(E) {
  const { FOES, JOB, act, wait, mesh, drop, gy, shatter, brain, gate, finish, FACE, puddle } = E; let D = null;
  const play = (ctx, n, p, o) => ctx.A.play?.(n, { p, ...o }), tell = (f, ctx, n, dB) => play(ctx, n, f.body.wp('head', v()), { dB, r: f.vo });
  // 井戸：滑車・口・縁。母が倒れても残る
  function well(ctx, f, J) { close(); const [x, z, a] = J.at, w = J.well ?? [x + Math.sin(a) * .9, z + Math.cos(a) * .9], y = gy(x, z, f.pos.y + 1); D = { f, ctx, x: w[0], z: w[1], y, pul: v(w[0], y + (w[2] ?? 1.99), w[1]), R: w[3] ?? .85, due: [], left: [], chips: 0 }; }
  function close() { if (!D) return; for (const m of D.left) m.removeFromParent(); D.rope?.dispose(); D = null; }
  /** 滑車が鳴る。いつも井戸の所で、本当に鳴る */
  function ring(ctx, v_ = 1) { ctx.A.work ? ctx.A.work('well', { f: D.f.dead ? { pos: D.pul, dead: 0 } : D.f, p: D.pul.clone(), v: v_ }) : 0; play(ctx, 'world/creak', D.pul.clone(), { dB: -7, r: 1.75, ref: 5, max: 40 }); play(ctx, 'work/pulley', D.pul.clone(), { dB: 1, r: 1.12, ref: 6, max: 50 }); D.n = (D.n ?? 0) + 1; }
  const plunge = ctx => play(ctx, 'water/plunge', v(D.x, D.y - 3, D.z), { dB: -9, r: .8, ref: 5, max: 36 });

  // ---- 塩の殻：1 顔（右から上）／2 顔（左から下）／3・4 背（左右） ----
  function crack(f, ctx, n, from) {
    if (!f.shell?.has(n)) return null; f.body.part?.('hibi', false); const m = f.body.shed?.('crust_' + n); f.shell.delete(n); if (!m) return null; const o = m.material; m.material = new THREE.MeshStandardMaterial({ map: o.map, roughnessMap: o.roughnessMap, metalnessMap: o.metalnessMap, normalMap: o.normalMap, aoMap: o.aoMap, roughness: 1, metalness: 1, side: THREE.DoubleSide, color: o.color }); D?.left.push(m);
    const F = FACE(f), sd = n === 4 ? 1 : -1, B = n > 2 ? v(-F.x * 1.1 + F.z * sd * .5, 1.0, -F.z * 1.1 - F.x * sd * .5) : v(F.x * .9, .9, F.z * .9), b = drop(ctx, m, B, { r: .035, snd: 'step/salt' }); b.lie.setFromEuler(new THREE.Euler(n > 2 ? rnd(-.3, .3) - 1.3 : -1.2, rnd(0, 6), rnd(-.3, .3))); if (n !== 3) m.gone8 = ctx.T + 60;
    play(ctx, 'world/salt_spike', m.position.clone(), { dB: n > 2 ? -5 : -9, r: n > 2 ? .85 : 1.2 }); for (let i = 0; i < 14; i++) ctx.FX.add(m.position, { x: rnd(-1, 1), y: rnd(0, 1.8), z: rnd(-1, 1) }, [.62, .60, .55, .7], rnd(.008, .022), rnd(.4, .9), -6); return m;
  }
  function know(ctx) { ctx.WHO?.know(D.f.who.id); }

  // ---- 釣瓶と綱 ----
  function sling(f, ctx) {
    const at = v(), prev = v(), hand = v(), left = v(), HALF = .36, a = new Rope(ctx.R.scene, 12), b = D.rope = new Rope(ctx.R.scene, 18); let cn = '', from = v(), init = 0, sag = 0, spin = 0, len = 6; const Q = new Q4(), S = { a, b, at, dispose() { a.dispose(); if (D?.rope === b) D.rope = null; b.dispose(); } };
    // その時刻に釣瓶が居るはずの所。技の間は決めた通り道、それ以外は手から提がる
    S.path = (c, t) => { const [az, r, h] = along(c.bk, t), k = f.face + az, x = f.pos.x + Math.sin(k) * r * f.sc, z = f.pos.z + Math.cos(k) * r * f.sc; return v(x, f.pos.y + h, z); };
    S.step = (dt, ctx) => {
      const B = f.body, h = f.hang, c = f.c, J = f.J; if (!h || f.dead) return; dt = Math.max(dt, 1e-3); B.wp('handR', hand); hand.addScaledVector(v().subVectors(hand, B.wp('foreR', v())).normalize(), .06); B.wp('handL', left); prev.copy(at); let below = 0;
      if (h.dn > .05 || !f.aggro && !c?.bk && f.J?.K === JOB.well && (c?.lower || f.cn === '')) { below = 1; const H = hand.clone().lerp(left, .5), G = D.pul; const u = cl(h.dn / .8, 0, 1); at.set(H.x + (G.x - H.x) * u, Math.min(H.y, G.y) - .50 - h.dn, H.z + (G.z - H.z) * u); if (c?.run && f.t > c.run) sag = 1; }
      else if (c?.bk) { if (cn !== f.cn || f.t < .02) { cn = f.cn; from.copy(at); } at.copy(S.path(c, f.t)); const k = cl(1 - f.t / .22, 0, 1); if (k > 0) at.lerp(from, k * k * (3 - 2 * k)); at.y = Math.max(at.y, gy(at.x, at.z, f.pos.y + .8) + .14); }
      else { cn = ''; const T = v(hand.x, hand.y - .16 - HALF, hand.z); if (c?.snag) { S.stuck && at.copy(S.stuck); } else { at.lerp(T, 1 - Math.exp(-9 * dt)); const g = gy(at.x, at.z, f.pos.y + .8) + .14; if (at.y < g) at.y = g; } }
      { const m = 34 * dt, l = at.distanceTo(prev); if (init && f.aggro && l > m) at.lerpVectors(prev, at, m / l); } // 井戸の底から引き上げる時も、飛ばずに走って上がる
      if (!init) { init = 1; at.set(hand.x, hand.y - .16 - HALF, hand.z); prev.copy(at); }
      // 向き：綱の張る向きへ起きる。地面にある間は倒れて転がる
      const g = gy(at.x, at.z, f.pos.y + .8), low = at.y - g < .24 && !below, Y = v().subVectors(hand, at); if (below) Y.set(0, 1, 0); if (low && c?.bk) Y.y *= .25; Y.normalize(); const sp = at.distanceTo(prev) / dt; spin += Math.min(9, sp * .7) * dt; const X = v(Math.cos(spin), 0, -Math.sin(spin)).addScaledVector(Y, -v(Math.cos(spin), 0, -Math.sin(spin)).dot(Y)).normalize(), Z = v().crossVectors(X, Y); Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); h.m.quaternion.copy(Q).premultiply(B.root.getWorldQuaternion(new Q4()).invert()); if (h.tilt) { const F = FACE(f), W = Q4 && new Q4().setFromAxisAngle(v(F.z, 0, -F.x), h.tilt); h.m.quaternion.premultiply(B.root.getWorldQuaternion(new Q4()).invert().multiply(W).multiply(B.root.getWorldQuaternion(new Q4()))); }
      const up = v(0, 1, 0).applyQuaternion(h.m.quaternion).applyQuaternion(B.root.getWorldQuaternion(new Q4())), p = at.clone().addScaledVector(up, HALF); h.m.position.copy(B.root.worldToLocal(p.clone())); if (h.water) h.water.visible = !!J?.full && !f.aggro; S.speed = sp;
      // 綱二本：手 → 釣瓶、左手 → 滑車（弛んだぶんは地面へ落ちる）
      a.step(dt, h.dn > .3 && below ? D.pul : hand, p, Math.max(.3, (h.dn > .3 && below ? D.pul : hand).distanceTo(p) * (c?.bk && inHit(c, f.t) ? 1.0 : 1.04)), gy, f.pos.y + .8); const L0 = left.distanceTo(D.pul), want = f.cn.startsWith('hh_ring') && f.t > c.rung || c?.run && f.t > c.run ? L0 * 1.01 : L0 + (f.aggro ? 1.5 : .12); len += (want - len) * (1 - Math.exp(-(want < len ? 14 : 3) * dt)); b.step(dt, below ? hand : left, D.pul, Math.max(len, L0), gy, f.pos.y + .8);
      // 当たりは桶だけ。刃の代わりに、手から桶までの向きを渡す（壁で止まるのは同じ決まり）
      if (f.aggro && c?.bk) { const d = v().subVectors(at, hand), l = d.length() || 1; d.divideScalar(l); B.tip.copy(at).addScaledVector(d, .06); B.grip.copy(at).addScaledVector(d, -.12); B.mid.copy(hand).addScaledVector(d, l * .35); if (Math.hypot(at.x - D.x, at.z - D.z) < D.R + .8) B.mid.y += 99; /* 自分の井戸には引っ掛けない（使い慣れた手つき）。他の壁と柱には掛かる */ if (sp > 4 && f.pos.distanceTo(ctx.P.pos) < 24) { S.wt = (S.wt ?? 0) + sp * dt; if (S.wt > 5.5) { S.wt = 0; ctx.A.swing?.(1.7, .35); } if (Math.random() < dt * 26) ctx.FX.add(p, { x: rnd(-.6, .6), y: rnd(-.4, .6), z: rnd(-.6, .6) }, [.34, .38, .40, .6], .018, .5, -8); } }
    };
    return S;
  }
  const inHit = (c, t) => c.hit && t > c.hit[0] - .1 && t < c.hit[1] + .05;

  // ---- 仕事：汲む・空ける・放す。滑車が独りで鳴って、振り返る ----
  function* plan(f, J) { yield wait(rnd(0, .8)); if (J.met) yield act('hw_glance', { look: E.C?.P }); for (;;) { yield act('hw_haul', { sp: rnd(.92, 1.06) }); yield act('hw_ring', { sp: rnd(.94, 1.06) }); yield wait(rnd(.3, 1.2)); } }

  // ---- 毎コマ（母が居なくても動く） ----
  function update(dt, ctx) {
    if (!D) return; const { T } = ctx, f = D.f; while (D.due.length && T >= D.due[0].t) { const k = D.due.shift(); k.f(); }
    if (D.left.some(m => m.gone8 && T > m.gone8)) D.left = D.left.filter(m => { if (!(m.gone8 && T > m.gone8)) return true; m.removeFromParent(); return false; });
    if (f.dead && !D.after) { D.after = 1; const S = f.sling; if (!f.laid) for (const n of [3, 4]) crack(f, ctx, n); if (S) { D.end = S; D.fall = 0; } // 力で倒した後：静けさ。滑車が独りで一度鳴り、桶が深い所で水に着く
      D.due.push({ t: T + (f.laid ? 3.0 : 5.4), f: () => { ring(ctx, .9); if (f.laid && f.cn === 'hh_lay') f.play('hh_lay2', .5); } }, { t: T + (f.laid ? 4.3 : 7.1), f: () => plunge(ctx) }); }
    if (D.end) { const S = D.end; D.fall += dt; S.a.visible = f.body.root.visible; if (D.fall < 6) { S.a.step(dt, null, null, 1.6, gy, D.y + .8); S.b.step(dt, null, D.fall < .3 ? D.pul : null, Math.max(1.0, 6 - D.fall * .2), gy, D.y + .8) /* 綱は滑車を抜けて地に落ちる：倒れた体の上に縦の綱を残さない */; } }
  }

  // ---- 母の頭 ----
  const looking = f => f.cn === 'hh_ring' || f.cn === 'hh_ring2';
  function ai(f, dt, ctx) {
    const { T, P, near, wrap, angTo, inW } = ctx; let c = f.c; if (!D || D.f !== f) return false; f.hush = 0; recoil(f, ctx); landed(f, P, /^hh_ring/); const out = Math.hypot(f.pos.x - D.x, f.pos.z - D.z);
    if (f.cn === 'hw_haul' && f.t > c.run && !f.fl.rn) { f.fl.rn = 1; D.due.push({ t: T + .75, f: () => { if (!f.dead && !f.aggro) { ring(ctx, .8); plunge(ctx); } } }); }
    if (f.aggro && (f.back || Math.hypot(P.pos.x - D.x, P.pos.z - D.z) > TETHER + 7)) { f.back = 0; f.aggro = 0; f.sus = 0; f.home_ = 1; f.J.step = null; } if (!f.aggro) { if (f.fin) { f.fin = 0; f.st = POSE.haha; } return false; } if (!f.fin) { f.fin = 1; f.st = WELL_ST; f.hang.dn = 0; f.hang.tilt = 0; if (f.J.full) { f.J.full = 0; puddle(ctx, f.pos.clone(), 1.2, 4, 200); } }
    if ((!f.ph2 || !f.bare && f.cn !== 'hh_crack' && !c?.open) && f.hp < f.max * .55 && !(c?.hit && f.t < c.hit[1])) { f.ph2 = 1; f.comb = []; f.play('hh_crack'); c = f.c; }
    if (f.cn === 'hh_crack') { if (f.t > c.back2 && !f.fl.b2) { f.fl.b2 = 1; for (const n of [3, 4, 2]) crack(f, ctx, n, P.pos); } if (f.t > c.crack && !f.fl.k) { f.fl.k = 1; crack(f, ctx, 1); f.bare = 1; know(ctx); f.vo *= 1.06; tell(f, ctx, 'breath/gasp', 0); f.br = 2.0; } }
    if (looking(f)) { // 滑車が鳴った。体ごと井戸の口へ
      f.turn(Math.atan2(D.x - f.pos.x, D.z - f.pos.z), 8, dt); if (f.t > c.rung && !f.fl.r) { f.fl.r = 1; ring(ctx); } if (f.t > .16 && !f.fl.dn) { f.fl.dn = 1; play(ctx, 'work/bucket', f.sling?.at.clone() ?? f.pos.clone(), { dB: 0 }); }
      if (f.bare && inW(f.t, c.look)) f.hush = 1; if (P.crit === f && P.cn === 'crit' && f.t > c.look[1] - .1) f.t = c.look[1] - .1; if (P.crit === f && P.cn === 'crit') f.hush = f.bare ? 1 : 0; }
    if (f.cn === 'hh_drop' && f.t > 1.17 && !f.fl.rim) { f.fl.rim = 1; const q = f.sling?.at; if (q && Math.hypot(q.x - D.x, q.z - D.z) < D.R + 1.0) rim(ctx, q); play(ctx, 'work/bucket', (q ?? f.pos).clone(), { dB: 5, r: .8 }); }
    if (f.cn === 'hh_pull') { if (f.t > 1.28 && !f.fl.ld) { f.fl.ld = 1; const q = f.sling?.at.clone() ?? f.pos.clone(); play(ctx, 'work/bucket', q, { dB: 3 }); ctx.dust(q, 6, .5); ctx.splash(q, 5, .6); } // 引き戻しに掛かると、手前まで連れて来られる
      if (f.hitSet.has(P) && f.t < 2.2 && !P.dead && !P.cl && near(f, P) > 1.35) { const a = angTo(P, f), s = 6.4 * dt; ctx.W.move(P.pos, Math.sin(a) * s, Math.cos(a) * s, P.r); } }
    // 綱の届く所より外へは出ない
    if (!c && out > TETHER && !tomaru(f, 'ido', out, T)) { f.turn(angTo(f, P), 5, dt); const a = Math.atan2(D.x - f.pos.x, D.z - f.pos.z); finish(f, dt, ctx, Math.sin(a) * 2.4, Math.cos(a) * 2.4); return true; }
    const lim = out > TETHER - 1.2 && near(f, P) > 3 ? 0 : 1; brain(f, dt, ctx, f.ph2 ? { lo: 1.2, hi: 2.5, walk: 2.0 * lim, run: 3.6 * lim, side: .75, face: .7, cd: [.4, .9] } : { lo: 1.4, hi: 3.0, walk: 1.7 * lim, run: 3.1 * lim, side: .55, face: .7, cd: [.8, 1.6] }); return true;
  }
  // 井戸端が割れる：縁の石が欠けて落ちる。三度まで
  function rim(ctx, q) { if (D.chips >= 3) return; D.chips++; const a = Math.atan2(q.x - D.x, q.z - D.z), p = v(D.x + Math.sin(a) * D.R, D.y + .55, D.z + Math.cos(a) * D.R); play(ctx, 'world/rockfall', p, { dB: -8, r: 1.3 }); play(ctx, 'impact/slam', p, { dB: -6 }); shatter(ctx, p, .5, 10, E.MT.prop, 2.0); for (let i = 0; i < 4; i++) { const m = mesh(E.G.rock, E.MT.prop); m.scale.setScalar(rnd(.35, .8)); m.position.copy(p).add(v(rnd(-.3, .3), rnd(0, .2), rnd(-.3, .3))); ctx.R.scene.add(m); drop(ctx, m, v(Math.sin(a) * rnd(.6, 2) + rnd(-.6, .6), rnd(.6, 1.6), Math.cos(a) * rnd(.6, 2) + rnd(-.6, .6)), { r: .06, snd: 'step/gravel' }); D.left.push(m); } }

  FOES[ID] = { ready: () => FOES.resident.ready() && E.HAVE.has('haha'), load: () => Promise.all([FOES.resident.load(), E.HAVE.has('haha') ? 0 : E.loadChar('haha').then(() => E.HAVE.add('haha'))]), state: 'candidate',
    make(ctx, d) {
      E.C = ctx; const f = FOES.resident.make(ctx, { ...d, mesh: 'haha', job: { ...(d.job ?? { at: [0, 0, 0] }), k: 'well' } }); f.kind = ID; f.who = d.who ?? { id: WHO_, see: '水を汲むもの', who: '井戸の母', name: '〔仮〕' }; f.hp = f.max = Math.round(f.max / 72 * 1100); f.pz = f.poise = 100; f.echo = Math.round(f.echo / 38 * 300); f.tough = 1; f.mass = 1.2; f.dmg *= 1.5; f.r = .34; f.tr = 4.6; f.lost0 = 0; f.clips = { hurt: 'hh_hurt', stag: 'hh_stag', die: 'hh_die' }; const J = f.J; if (d.job?.well) { const s = d.site ?? { x: 0, z: 0 }; J.well = [d.job.well[0] + s.x, d.job.well[1] + s.z, ...d.job.well.slice(2)]; } J.met = ctx.WHO?.st(f.who.id) === 1; J.plan = plan; J.stand = POSE.haha; f.st = POSE.haha; J.it = plan(f, J);
      well(ctx, f, J); f.shell = new Set([1, 2, 3, 4]); if (J.met) { for (const n of [3, 4]) { f.body.part?.('crust_' + n, false); f.shell.delete(n); } } const tl = f.body.tool?.('oke'); if (tl) { f.hang.m.geometry = tl.geo; f.hang.m.material = tl.mat; if (f.hang.water) f.hang.water.position.y = -.29; } f.sling = sling(f, ctx);
      const h0 = f.onHit; f.onHit = h => { const r = keep(f, crust(f, h0(h), ctx, /^hh_ring/.test(f.cn))), k = (f.hp - (r?.dm ?? h.dm)) / f.max; if (k > 0) { f.body.part?.('hibi', false); const L = [3, 4].filter(n => f.shell.has(n)); if (L.length && k < [.70, .85][L.length - 1]) { const at = h.at ?? ctx.P.pos, F = FACE(f), sd = (at.x - f.pos.x) * F.z - (at.z - f.pos.z) * F.x; crack(f, ctx, L.length === 1 ? L[0] : sd > 0 ? 4 : 3, ctx.P.pos); } } return r; };
      const pl = f.play; f.play = (c, b) => { if (c === 's_wall') { f.sling.stuck = f.sling.at.clone(); f.comb = ['hh_ring2']; return pl('hh_snag', b); } if (f.laid && (c === 's_die' || c === 'b_die' || c === f.clips.die)) { pl(c, b); f.face = Math.atan2(D.x - f.pos.x, D.z - f.pos.z); return pl('hh_lay', b); } if (c === 'hh_ring' && ctx.WHO?.st('mura_chichi') > 1) c = 'hh_ring2'; return pl(c, b); }; // 父が葬られ、十三本目の綱が掛かった後は、もっと長く待つ
      stagger(f, ctx); const ds = f.dispose; f.dispose = () => { ds(); f.sling?.a.dispose(); if (D?.f === f) close(); }; f.per = ai; return f;
    },
    ai: (f, dt, ctx) => { if (!ai(f, dt, ctx)) FOES.resident.ai(f, dt, ctx); } };
  return { update, clear: close, get well() { return D; }, ring };
}
