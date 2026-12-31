// 漁師の父（docs/27-core.md）。最初の一人。敵。釘と槌で戦う。
// 何を待っているか：戸の内側の返事。三つ打つと、4.2秒後に内側から三つ、いつも本当に返る。父は待ち切れず次へ移るので、一度も聞いていない。
//  戦い：三打を振り切るたび、必ず戸へ耳を向ける。殻が割れて人が出た後は、その約1秒だけが鎮められる間（f.hush）。前半はただの隙
//  手：釘の山を散らすと、次の釘が無いぶん、耳を長く向けて待つ。戸を背にした相手には、横に払わない（縦か、掴んで引き離すだけ）
//  鎮めの一撃と、潮と、体が消えるのは game.js。戸は WHO.lay で開き、打たれた釘が抜け落ちる
//  鎮めずに倒すと：数秒の静けさの後、内側から弱く三度。休めば、また打っている。顔の殻だけが無い
// 拠点の foes：{ k:'mura_chichi', x, z, a, who:{ id:'mura_chichi', see, who, name }, job:{ at:[釘の x, z, 戸へ向く向き], pile:[x, z]? } }
// 戸：拠点の gates に { id, x, z, a, w, open:'laid:mura_chichi' }
import { THREE } from './engine.js';
import { sugu, aizu } from './aizu.js';
import { MF } from './moves_foes.js';
import { keep } from './mure.js';
import { crust, landed, recoil, stagger } from './kara.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = v(0, 1, 0), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x));
export const ID = 'mura_chichi', REPLY = 4.2, GAP = .72, NAILS = 2; // 返事までの秒・返事の三つの間・頭の浮いた太い釘

const REACH0 = 1;
// 釘の山を一つの形へ（材は一本の時と同じ）
function yama(L, g, mat) { const o = new THREE.BufferGeometry(), n = g.attributes.position.count, I = []; for (const k in g.attributes) { const a = g.attributes[k], q = new Float32Array(L.length * n * a.itemSize), v = new THREE.Vector3(); L.forEach((m, i) => { m.updateMatrix(); const N = new THREE.Matrix3().getNormalMatrix(m.matrix); for (let j = 0; j < n; j++) { const e = (i * n + j) * a.itemSize; if (a.itemSize === 3) { v.fromBufferAttribute(a, j); k === 'normal' ? v.applyMatrix3(N).normalize() : k === 'position' && v.applyMatrix4(m.matrix); q[e] = v.x; q[e + 1] = v.y; q[e + 2] = v.z; } else for (let c = 0; c < a.itemSize; c++) q[e + c] = a.getComponent(j, c); } }); o.setAttribute(k, new THREE.BufferAttribute(q, a.itemSize)); } const X = g.index; L.forEach((m, i) => { for (let j = 0; j < (X ? X.count : n); j++) I.push(i * n + (X ? X.getX(j) : j)); }); o.setIndex(I); const M = new THREE.Mesh(o, mat); M.receiveShadow = true; M.name = 'kugiyama'; return M; }
export function install(E) {
  const { FOES, JOB, act, wait, mesh, drop, loose, gy, shatter, brain, gate, finish, FACE } = E; let D = null; // 戸。父が倒れても残る
  const play = (ctx, n, p, o) => ctx.A.play?.(n, { p, ...o });
  // ---- 戸：返事・釘の山・遊び手の手 ----
  function door(ctx, f, J) {
    close(); const [x, z, a] = J.at, F = v(Math.sin(a), 0, Math.cos(a)), X = v(F.z, 0, -F.x), y = gy(x - F.x * .6, z - F.z * .6, f.pos.y + 1); D = { shells: [], x, z, a, F, X, y, p: v(x, y + 1.2, z), due: [], said: 0, pegs: [], f, t: 0, ctx };
    // 頭の浮いた太い釘が三本。戸が開く時に抜け落ちる
    for (let i = 0; i < NAILS + 1; i++) { const m = mesh(E.G.nail, E.MT.prop); m.scale.setScalar(1.6); m.quaternion.setFromUnitVectors(UP, F); m.position.copy(D.p).addScaledVector(X, [-.34, .36, 0][i]).addScaledVector(UP, [.34, -.28, .06][i]).addScaledVector(F, -.045); ctx.R.scene.add(m); D.pegs.push(m); }
    const q = J.pile ?? [x - F.x * .52 + X.x * .62, z - F.z * .52 + X.z * .62]; D.pile = { x: q[0], z: q[1], n: 34, m: [] }; for (let i = 0; i < 34; i++) { const m = mesh(E.G.nail, E.MT.prop), r = .20 * Math.random() ** .8, t = rnd(0, 6.28); m.position.set(q[0] + Math.sin(t) * r, gy(q[0], q[1], y + .5) + .010 + .055 * Math.max(0, 1 - r / .17) * rnd(.3, 1), q[1] + Math.cos(t) * r); m.rotation.set(Math.PI / 2 + rnd(-.3, .3), 0, rnd(0, 6.28)); m.scale.setScalar(rnd(1.3, 1.7)); D.pile.m.push(m); } D.pile.I = yama(D.pile.m, E.G.nail, E.MT.prop); ctx.R.scene.add(D.pile.I); /* 散らすまでは、一つの形で描く */
  }
  // 戸の向こうに、灯を持つ者が居る：床板が鳴る時、板の隙間が明るくなる（耳を向ける合図。どの向きからも見える）
  const slM = () => sugu(new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), flM = () => sugu(new THREE.MeshBasicMaterial({ color: 0, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  aizu(() => [slM(), flM()]);
  function slits(ctx) { if (!D || D.sl) return; const g = new THREE.PlaneGeometry(1, 1), m = D.slm = slM(); D.sl = [[-.36, .030, 1.74, 0], [-.13, .018, 1.60, .05], [.10, .034, 1.76, 0], [.31, .016, 1.50, -.08], [0, .86, .026, -.92]].map(([x, w, h, y]) => { const o = new THREE.Mesh(g, m); o.scale.set(w, h, 1); o.position.copy(D.p).addScaledVector(D.X, x).addScaledVector(D.F, -.11); o.position.y = D.y + 1.0 + y; o.rotation.y = D.a + Math.PI; o.renderOrder = 9; ctx.R.scene.add(o); return o; });
    // 灯は戸の下からも漏れて、父の足もとへ筋になって伸びる（父や遊び手が戸を隠しても、床で分かる）
    const P = [], C = [], I = [], N = 7, put = (x0, x1, w0, w1, len, k) => { const b = P.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, d = .13 + len * u, m = x0 + (x1 - x0) * u, w = w0 + (w1 - w0) * u, q = k * (1 - u) ** 1.7; for (const [e, z] of [[-1, 0], [-.55, 1], [.55, 1], [1, 0]]) { const x = D.p.x + D.X.x * (m + w * e) - D.F.x * d, y = D.p.z + D.X.z * (m + w * e) - D.F.z * d; const g0 = gy(x, y, D.y + .5); P.push(x, (Math.abs(g0 - D.y) < .5 ? g0 : D.y) + .022, y); C.push(q * z, q * z, q * z); } } for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; I.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } };
    put(0, 0, .44, .62, .75, .16); put(-.36, -.62, .05, .12, 1.9, .15); put(-.13, -.22, .04, .09, 1.6, .10); put(.10, .18, .05, .12, 2.0, .16); put(.31, .55, .035, .08, 1.5, .09);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.setIndex(I); const fm = D.flm = flM(), o = new THREE.Mesh(G, fm); o.renderOrder = 8; ctx.R.scene.add(o); D.sl.push(o); }
  function close() { if (!D) return; D.pile.I.geometry.dispose(); for (const m of [...D.pegs, ...D.pile.m, D.pile.I, ...D.shells, ...(D.sl ?? [])]) m.removeFromParent(); D.slm?.dispose(); if (D.flm) { D.sl.at(-1).geometry.dispose(); D.flm.dispose(); } D = null; }
  /** 戸が三つ鳴った。内側から、遅れて三つ返る */
  const answer = (T, late = REPLY, weak = 0) => { if (!D) return; D.due = [0, 1, 2].map(i => ({ t: T + late + i * GAP * (weak ? 1.45 : 1), i, weak })); };
  function scatter(ctx, from) { const q = D.pile; if (!q.n) return; q.n = 0; q.I.removeFromParent(); for (const m of q.m) { ctx.R.scene.add(m); const d = v(m.position.x - from.x, 0, m.position.z - from.z).normalize(); drop(ctx, m, v(d.x * rnd(1.2, 3.6) + rnd(-.8, .8), rnd(.8, 2.4), d.z * rnd(1.2, 3.6) + rnd(-.8, .8)), { r: .006, snd: 'step/iron' }); } play(ctx, 'work/nail_pick', v(q.x, D.y, q.z), { dB: 6 }); play(ctx, 'step/iron', v(q.x, D.y, q.z), { dB: -4, r: 1.5 }); const f = D.f; if (!f.dead && !f.aggro && ctx.near(f, ctx.P) < 11) { f.sus = Math.max(f.sus, .75); f.seen = { x: q.x, z: q.z }; f.seenT = ctx.T; } }
  const tell = (f, ctx, n, dB) => play(ctx, n, f.body.wp('head', v()), { dB, r: f.vo });

  // ---- 塩の殻：1 顔／2 後頭／3 右肩と背／4 左肩と胸／5 打つ腕。斬った所の近くから落ち、顔が最後。落ちた顔はこちらを向いて残る ----
  const AT = { 1: 'head', 2: 'head', 3: 'armR', 4: 'clavL', 5: 'foreR' };
  function crack(f, ctx, n, from) {
    if (!f.shell?.has(n)) return null; const m = f.body.shed?.('crust_' + n); f.shell.delete(n); if (!m) return null; const o = m.material; m.material = new THREE.MeshStandardMaterial({ map: o.map, roughnessMap: o.roughnessMap, metalnessMap: o.metalnessMap, normalMap: o.normalMap, aoMap: o.aoMap, roughness: 1, metalness: 1, side: THREE.DoubleSide, color: o.color }); D?.shells.push(m);
    const F = FACE(f), s = from ? v(m.position.x - from.x, 0, m.position.z - from.z).normalize() : v(rnd(-1, 1), 0, rnd(-1, 1)).normalize(), b = drop(ctx, m, n === 1 ? v(F.x * .9, 1.1, F.z * .9) : v(s.x * rnd(.6, 1.6), rnd(.8, 1.8), s.z * rnd(.6, 1.6)), { r: n === 1 ? .055 : .03, snd: 'step/salt' }); if (n === 1) { faceUp(ctx, f, m, b); ctx.WHO?.know(f.who.id); } else { b.lie.setFromEuler(new THREE.Euler(rnd(-.4, .4) + 1.2, rnd(0, 6), rnd(-.4, .4))); m.gone8 = ctx.T + 45; }
    play(ctx, 'world/salt_spike', m.position.clone(), { dB: n === 1 ? -4 : -10, r: n === 1 ? .9 : rnd(1.2, 1.5) }); for (let i = 0; i < 14; i++) ctx.FX.add(m.position, { x: rnd(-1, 1), y: rnd(0, 1.8), z: rnd(-1, 1) }, [.62, .60, .55, .7], rnd(.008, .022), rnd(.4, .9), -6); return m;
  }
  // 顔の殻は仰向けに落ち、遊び手の方を向いて止まる
  function faceUp(ctx, f, m, b) { const P = ctx.P, a = Math.atan2(P.pos.x - m.position.x, P.pos.z - m.position.z), X = v(Math.cos(a), 0, -Math.sin(a)); b.lie = new THREE.Quaternion().setFromAxisAngle(X, -.85).multiply(new THREE.Quaternion().setFromAxisAngle(UP, a - f.face - (f.buf[25] ?? 0))); m.face8 = 1; }
  // ---- 毎コマ（父が居なくても動く） ----
  function update(dt, ctx) {
    if (!D) return; const { T, P } = ctx, f = D.f; D.t += dt; { const u = T - (D.lit ?? -9), on = !D.free && !f.dead && /^cj_ear/.test(f.cn) && f.t < (f.c?.open?.[1] ?? 0); if (on) slits(ctx); if (D.slm) { D.sk = Math.max(0, Math.min(1, (D.sk ?? 0) + (on ? dt / .14 : -dt / .22))); const k = D.sk * (.82 + .18 * Math.sin(T * 13) * Math.sin(T * 5.3)); /* 耳を離すと、灯も引く */ D.slm.color.setRGB(7.5 * k, 3.7 * k, 1.05 * k); D.flm.color.copy(D.slm.color); for (const o of D.sl) o.visible = k > .01; } if (on && u < .5 && Math.random() < dt * 40) ctx.FX.add(v().copy(D.p).addScaledVector(D.F, -.14).addScaledVector(D.X, rnd(-.4, .4)).setY(D.y + rnd(1.2, 2.0)), { x: -D.F.x * .3, y: -.3, z: -D.F.z * .3 }, [.55, .48, .36, .5], rnd(.02, .05), .8, -1.4); }
    // 葬られた：戸の釘が、上から順に抜け落ちる
    if (!D.free && ctx.WHO?.st(f.who.id) > 1) { D.free = 1; const L = [...D.pegs, ...(f.J?.pegs ?? [])].sort((a, b) => b.position.y - a.position.y); D.off = L.map((m, i) => ({ t: T + i * rnd(.05, .12), m })); play(ctx, 'world/door_wood', D.p.clone(), { dB: 3, r: .9 }); }
    if (D.off?.length) D.off = D.off.filter(o => { if (T < o.t) return true; if (o.m.parent) { drop(ctx, o.m, v(-D.F.x * rnd(.4, 1.1), rnd(.2, .7), -D.F.z * rnd(.4, 1.1)), { r: .008, snd: 'step/iron' }); D.shells.push(o.m); } return false; });
    // 内側からの返事。いつも本当に鳴る。聞こえるかどうかは、父の耳がどこにあるかで決まる
    while (D.due.length && T >= D.due[0].t) { const k = D.due.shift(), p = v().copy(D.p).addScaledVector(D.F, .35).setY(D.y + .75); play(ctx, 'impact/wood_hammer', p, { dB: k.weak ? -17 : -13, r: .60, ref: 5, max: 26, occ: 0 }); D.said++; ctx.FX.add(v().copy(D.p).addScaledVector(D.F, -.06).setY(D.y + rnd(.7, 1.6)), { x: 0, y: -.2, z: 0 }, [.32, .29, .24, .14], .05, .9, .2); if (f.laid && f.cn === 'cj_lay') f.play('cj_lay2', .4); }
    // 釘の山を蹴る・斬り払う
    if (D.pile.n && !P.dead) { const q = D.pile, d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), sp = Math.hypot(P.vx ?? 0, P.vz ?? 0), h = P.c?.hit; if (d < .55 && sp > 1.4) scatter(ctx, P.pos); else if (h && P.t > h[0] && P.t < h[1] && Math.hypot(P.body.tip.x - q.x, P.body.tip.z - q.z) < .6 && P.body.tip.y < D.y + .7) scatter(ctx, P.pos); }
    // 力で倒した後：数秒の静けさ。それから、内側から弱く三度
    if (D.shells.some(m => m.gone8 && T > m.gone8)) D.shells = D.shells.filter(m => { if (!(m.gone8 && T > m.gone8)) return true; m.removeFromParent(); return false; });
    if (f.dead && !D.after) { D.after = 1; if (f.laid) { if (!D.due.length) answer(T, 2.6); const o = D.due.at(-1).t - (T + 4.9); if (o > 0) for (const k of D.due) k.t -= o; } else { crack(f, ctx, 1); for (const m of D.shells) if (m.gone8) m.gone8 = Math.min(m.gone8, T + 4.5); D.due = []; answer(T, 5.2, 1); } } // 鎮めた時は、待っていた返事がそのまま届く
  }

  // ---- 父の頭 ----
  function ai(f, dt, ctx) {
    const { T, P, near, wrap, angTo } = ctx, J = f.J; let c = f.c; if (!D || D.f !== f) return false; f.hush = 0; recoil(f, ctx); if (f.ear1) landed(f, P, /^cj_ear/); if (/^cj_ear/.test(f.cn)) f.ear1 = 1; else if (f.aggro && !f.bare) { f.t08 ??= T; if (!f.ear1 && T - f.t08 > 4.2 && (!c || !c.drag && f.t > (c.hit?.[1] ?? 9) + .1)) { f.comb = []; f.play('cj_ear'); f.ear1 = 1; c = f.c; } } /* 初めの一度は、当てても当てなくても六秒ほどで必ず耳を向ける（法則に気づく機会） */
    if (f.back || f.aggro && near(f, P) > 17) { f.back = 0; f.aggro = 0; f.sus = 0; f.home_ = 1; J.step = null; }
    if (!f.aggro) { if (f.fin) { f.fin = 0; f.st = J.K.stand; } return false; } // 仕事と、気づくまでは住人と同じ
    f.fin = 1; const dp = Math.hypot(P.pos.x - D.x, P.pos.z - D.z); f.atDoor = f.lockDoor || (dp < 1.6 && Math.abs(wrap(Math.atan2(P.pos.x - D.x, P.pos.z - D.z) - (D.a + Math.PI))) < 1.5) ? 1 : 0;
    if ((!f.ph2 || !f.bare && f.cn !== 'cj_crack' && !c?.open) && f.hp < f.max * .55 && !(c?.hit && f.t < c.hit[1])) { f.ph2 = 1; f.comb = []; f.play('cj_crack'); }
    if (f.cn === 'cj_crack' && f.t > MF.cj_crack.crack && !f.fl.k) { f.fl.k = 1; crack(f, ctx, 1); f.bare = 1; ctx.WHO?.know(f.who.id); f.vo *= 1.08; tell(f, ctx, 'breath/gasp', 0); f.br = 2.1; }
    if (f.cn === 'cj_crack' && f.t > .35 && !f.fl.b2) { f.fl.b2 = 1; for (const n of [5, 4, 3, 2]) crack(f, ctx, n, P.pos); }
    if (f.cn === 'cj_ear' || f.cn === 'cj_ear2') { f.turn(Math.atan2(D.x - f.pos.x, D.z - f.pos.z), 7, dt); { const x = D.x - D.F.x * .60 - f.pos.x, z = D.z - D.F.z * .60 - f.pos.z, l = Math.hypot(x, z); if (f.t > .10 && f.t < .62 && l > .06 && l < 3.2 && !D.free) { const q = Math.min(l, 4.6 * dt); ctx.W.move(f.pos, x / l * q, z / l * q, f.r * .6); } } /* 戸へ寄って、耳を押し当てる */ if (!f.fl.a) { f.fl.a = 1; D.lit = T; answer(T, REPLY + .45); play(ctx, 'work/plank_give', v().copy(D.p).setY(D.y + .3), { dB: 5, r: 1.25, ref: 7, max: 32, occ: 0 }); play(ctx, 'world/creak', v().copy(D.p).setY(D.y + .3), { dB: 1, r: 1.5, ref: 7, max: 32, occ: 0, delay: .12 }); /* 戸の内側で、床板が鳴る。父はその音に振り向く */ f.mouth = Math.max(0, (f.mouth ?? 3) - 1); } const e = c.ear, hit = P.crit === f && P.cn === 'crit'; if (hit && f.t > e[1] - .1) f.t = e[1] - .1; if (f.bare && (hit || f.t > e[0] && f.t < e[1])) f.hush = 1; }
    if (c?.drag && f.t < c.drag + .45 && f.t > c.hit[0] && f.hitSet.has(P) && !P.dead) { const a = Math.atan2(P.pos.x - D.x, P.pos.z - D.z) + .5 * f.or, s = 5.2 * dt; ctx.W.move(P.pos, Math.sin(a) * s, Math.cos(a) * s, P.r); }
    // 釘が尽きた：拾いに行く。山が散っていれば一度だけ手探りし、後は釘なしで打つ
    if ((f.mouth ?? 3) <= 0 && !f.c && !P.cl && (D.pile.n || !f.sought)) return forage(f, dt, ctx);
    // 後半は、遊び手と戸の間に入ってから打つ
    if (f.ph2 && !f.c && !P.dead) { const a = Math.atan2(D.x - P.pos.x, D.z - P.pos.z), x = P.pos.x + Math.sin(a) * 1.7 - f.pos.x, z = P.pos.z + Math.cos(a) * 1.7 - f.pos.z, l = Math.hypot(x, z), between = Math.abs(wrap(angTo(P, f) - a)) < 1.0; if (!between && dp > 1.7 && l > .5 && (f.gb = (f.gb ?? 0) + dt) < 2.4) { f.turn(angTo(f, P), 5, dt); finish(f, dt, ctx, x / l * 3.3, z / l * 3.3); return true; } if (between) f.gb = 0; }
    // 近い時は、画の真ん中で遊び手と重ならない：視点から見て左右どちらかへ寄る
    let side = null; const cam = ctx.R.cam; if (!f.c && cam && near(f, P) < 3.4) { const vx = P.pos.x - cam.position.x, vz = P.pos.z - cam.position.z, l = Math.hypot(vx, vz) || 1, rx = vz / l, rz = -vx / l, lat = (f.pos.x - P.pos.x) * rx + (f.pos.z - P.pos.z) * rz, a = angTo(f, P), k = Math.cos(a) * rx - Math.sin(a) * rz; if (Math.abs(lat) < 1.0) { f.or = Math.sign(k * (Math.abs(lat) < .12 ? f.or || 1 : Math.sign(lat))) || 1; side = 1.5; } }
    brain(f, dt, ctx, f.ph2 ? { lo: .5, hi: 1.5, walk: 2.2, run: 4.0, side: side ?? .35, face: .8, cd: [.35, .8] } : { lo: .5, hi: 1.6, walk: 1.9, run: 3.6, side: side ?? .3, face: .8, cd: [.7, 1.4] }); return true;
  }
  function forage(f, dt, ctx) {
    const q = D.pile, x = q.x - f.pos.x, z = q.z - f.pos.z, l = Math.hypot(x, z); if (!gate(f, ctx)) return true;
    if (l > .62 && (f.fg = (f.fg ?? 0) + dt) < 6) { f.turn(Math.atan2(x, z), 6, dt); finish(f, dt, ctx, x / l * 3.0, z / l * 3.0); return true; } f.fg = 0;
    if (q.n) { f.play('cj_pick'); f.mouth = 3; f.took = 0; } else { f.sought = 1; f.play('cj_grope'); }
    finish(f, dt, ctx, 0, 0); return true;
  }

  FOES[ID] = { ready: () => FOES.resident.ready() && E.HAVE.has('chichi'), load: () => Promise.all([FOES.resident.load(), E.HAVE.has('chichi') ? 0 : E.loadChar('chichi').then(() => E.HAVE.add('chichi'))]), state: 'candidate',
    make(ctx, d) {
      const f = FOES.resident.make(ctx, { ...d, mesh: 'chichi', job: { ...(d.job ?? { at: [0, REACH0, 0] }), k: 'hammer', per: 1 } }); f.kind = ID; f.who = d.who ?? { id: ID, see: '戸を打つもの', who: '漁師の父', name: '〔仮〕' }; f.hp = f.max = Math.round(f.max / 72 * 1300); f.pz = f.poise = 120; f.echo = Math.round(f.echo / 38 * 320); f.tough = 1; f.mass = 1.4; f.dmg *= 1.25; f.mouth = 3; const J = f.J; door(ctx, f, J); J.met = ctx.WHO?.st(ID) === 1; J.done = () => answer(ctx.T); J.empty = () => !D?.pile.n;
      f.shell = new Set([5, 4, 3, 2, 1]); if (J.met) { f.body.part?.('crust_1', false); f.shell.delete(1); } // 会い直した父は、顔の殻だけが無い
      const h0 = f.onHit; f.onHit = h => { if ((f.cn === 'cj_pick' && f.t < 1.3 || f.cn === 'jd_pick' && f.t < 1.4) && D) { scatter(ctx, ctx.P.pos); f.mouth = 0; f.comb = []; f.play('lr_hurt'); } const r = keep(f, crust(f, h0(h), ctx, /^cj_ear/.test(f.cn))), k = (f.hp - (r?.dm ?? h.dm)) / f.max, left = [5, 4, 3].filter(n => f.shell.has(n)); if (left.length && k < [.66, .77, .88][left.length - 1] && k > 0) { const at = h.at ?? ctx.P.pos; left.sort((a, b) => f.body.wp(AT[a], v()).distanceTo(at) - f.body.wp(AT[b], v()).distanceTo(at)); crack(f, ctx, left[0], ctx.P.pos); } return r; };
      const pl = f.play; f.play = (c, b) => { if (c === 'cj_ear' && !D?.pile.n) c = 'cj_ear2'; if (f.laid && (c === 's_die' || c === 'b_die' || c === f.clips.die)) { pl(c, b); return pl('cj_lay', b); } return pl(c, b); }; stagger(f, ctx); const ds = f.dispose; f.dispose = () => { ds(); if (D?.f === f) close(); }; f.per = ai; return f;
    },
    ai: (f, dt, ctx) => { if (!ai(f, dt, ctx)) FOES.resident.ai(f, dt, ctx); } };
  return { update, clear: close, get door() { return D; }, answer };
}
