// 村の戸。どの戸も叩ける。返るものは家ごとに違う（docs/27-core.md §8、docs/regions/mura.md）。父の戸も、その中の一つとして同じ言葉で出る
// 拠点に doors: [{ id, x, z, a, k }]。x, z は戸の面の真ん中、a は戸へ向く向き。k は下の表の名
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
const V3 = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a);
const K = 'impact/wood_hammer', C = 'world/creak';
// [秒, 音, 大きさdB, 高さ] を並べる。音は戸の内側から鳴る。idle は、叩かれる前からしている音
export const REPLY = {
  none: [], // 何も返らない
  twice: [[3.4, K, -15, .66], [4.5, K, -17, .62]], // 内から二度
  late: [[8.2, K, -18, .58]], // 忘れた頃に一度
  bed: [[1.7, C, -9, .72], [2.5, 'foley/cloth', -12, .8], [5.2, C, -13, .66]], // 寝台が軋み、また伏せる
  bowls: { hush: 22, idle: [9, 'bowl'], r: [[24, 'work/bowl', -8, 1]] }, // 椀の音が止まる。長い間の後、一つだけ置かれる
  stairs: [[1.2, 'step/wood', -8, .8], [2.0, 'step/wood', -7, .8], [2.9, 'step/wood', -6, .78]], // 足音が戸の向こうまで来て、そこで止まる
  small: [[.9, 'step/wood', -12, 1.5], [1.12, 'step/wood', -13, 1.5], [1.33, 'step/wood', -15, 1.55], [1.52, 'step/wood', -17, 1.6]], // 小さな足が、奥へ逃げる
  latch: [[2.2, 'world/deny', -14, 1.15], [3.1, 'world/deny', -15, 1.1]], // 内から錠を確かめる
  scratch: [[2.4, 'foley/leather', -9, 1.7], [2.9, 'foley/leather', -10, 1.75], [3.3, 'foley/leather', -9, 1.7]], // 低い所を、爪が掻く
  breath: [[.5, 'breath/in_hard', -12, .95], [6.5, 'breath/out_soft', -12, .92]], // すぐ向こうで息を止め、六秒してから吐く
  plank: [[1.4, 'work/plank_give', -4, .85], [2.6, K, -20, .5]], // 戸板に、体の重みが寄りかかる
  tag: [[2.0, 'work/tag', -7, 1], [4.4, 'work/tag', -9, .95]], // 札が一枚、戸の下へ差し出されて、引かれる
  swing: { swing: 1, r: [] } // 開いたまま揺れる。誰も居ない
};
export function install() {
  let near = [], T0 = -9, pk = null, C0 = null; const p = (d, up = 1.0, inn = .4) => new V3(d.x + Math.sin(d.a) * inn, d.y + up, d.z + Math.cos(d.a) * inn);
  /** 遊び手が三つ叩く。i 打目のたびに on(i)、三つ終われば done() */
  function knock(ctx, d, done) { const P = ctx.P; P.face = d.a; P.play('pl_knock'); d.wait = ctx.T + 2.4; pk = { d, i: 0, done }; }
  function heard(ctx, d) { const r = REPLY[d.k] ?? REPLY.none, L = Array.isArray(r) ? r : r.r; d.q = L.map(e => ({ t: ctx.T + e[0], e })); if (r.hush) d.hush = ctx.T + r.hush; if (r.swing) d.kick = ctx.T; }
  const offer = d => ({ x: d.x - Math.sin(d.a) * .55, z: d.z - Math.cos(d.a) * .55, r: 1.2, s: '戸を叩く', door: 1, ok: () => C0.T > (d.wait ?? 0) && Math.abs(C0.wrap(d.a - C0.P.face)) < 1.6 && !d.off?.(), f: () => knock(C0, d, () => heard(C0, d)) });
  // 揺れる戸：開いた家（若者たちの家）
  function leaf(ctx, d) { const W = ctx.W, e = W.env?.door_leaf; if (d.m || !d.swing) return; if (!e) { if (!d.need) { d.need = 1; W.env?.lazy?.has?.('door_leaf') && W.env.lazy.need('door_leaf'); } return; } const g = d.m = new THREE.Group(), m = new THREE.Mesh(e.g, W.matOf(e, 'door_leaf')); m.scale.set((d.w ?? 1.1) / 1.5, .62, .8); m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(d.x - Math.cos(d.a) * (d.w ?? 1.1) / 2, d.y, d.z + Math.sin(d.a) * (d.w ?? 1.1) / 2); ctx.R.scene.add(g); }
  function update(dt, ctx) {
    C0 = ctx; const { T, P, W } = ctx; if (T - T0 > .8) { T0 = T; const L = []; for (const s of W.sites ?? []) if (s.doors && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < (s.r ?? 40) + 60) for (const q of s.doors) { const d = q._ ??= { ...q, x: s.x + q.x, z: s.z + q.z, a: q.a ?? 0, site: s, swing: REPLY[q.k]?.swing }; if (Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 45) { d.y ??= W.ground(d.x - Math.sin(d.a) * .5, d.z - Math.cos(d.a) * .5, q.y ?? W.raw(d.x, d.z) + 2); L.push(d); } } for (const d of near) if (!L.includes(d) && d.m) { d.m.removeFromParent(); d.m = null; } near = L; ctx.uses = [...(ctx.uses ?? []).filter(u => !u.door), ...L.filter(d => !d.father).map(d => d.u ??= offer(d))]; }
    if (pk) { const a = MF.pl_knock.at; if (P.cn !== 'pl_knock') pk = null; else if (P.t >= a[pk.i]) { ctx.A.play?.(K, { p: p(pk.d, 1.2, -.02), dB: -6, r: rnd(.80, .85), ref: 6, max: 40 }); ctx.vib?.(8); if (++pk.i === 3) { const k = pk; pk = null; k.done(); } } }
    for (const d of near) { const r = REPLY[d.k]; if (d.q) d.q = d.q.filter(o => { if (T < o.t) return true; const [, n, dB, k] = o.e; ctx.A.play?.(n, { p: p(d), dB, r: k, ref: 4, max: 24, occ: 0 }); d.said = (d.said ?? 0) + 1; return false; });
      if (r?.idle && T > (d.hush ?? 0) && T > (d.next ??= T + rnd(0, r.idle[0]))) { d.next = T + r.idle[0] * rnd(.85, 1.2); ctx.A.work?.(r.idle[1], { f: d.f ??= { pos: p(d), dead: 0 }, p: p(d, .8, 1.6), v: .8 }); }
      if (d.swing) { leaf(ctx, d); const k = d.kick ? Math.max(0, 1 - (T - d.kick) / 6) : 0; d.ang = .95 + .16 * Math.sin(T * .43 + d.x) * Math.sin(T * .17) + .5 * k * Math.sin((T - (d.kick ?? 0)) * 2.6); if (d.m) d.m.rotation.y = d.a + d.ang; const s = Math.sign(Math.cos(T * .43 + d.x)); if (s !== d.sg) { d.sg = s; if (Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 22) ctx.A.play?.(C, { p: p(d, 1, 0), dB: -12, r: rnd(.9, 1.15), ref: 4, max: 26 }); } } }
  }
  return { update, knock, REPLY, clear() { for (const d of near) { d.m?.removeFromParent(); d.m = null; d.q = null; d.wait = d.hush = 0; } near = []; T0 = -9; pk = null; if (C0?.uses) C0.uses = C0.uses.filter(u => !u.door); }, get list() { return near; } };
}
