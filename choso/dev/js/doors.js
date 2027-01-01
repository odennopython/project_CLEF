// 村の戸。どの戸も叩ける。返るものは家ごとに違う（docs/27-core.md §8、docs/regions/mura.md）。父の戸も、その中の一つとして同じ言葉で出る
// 誰も招き入れない。家の半分は、二度に一度、中から襲ってくる（オーナー決定 2026-12-23「見えているものは全て敵」）：
//   息を吸う音 → 戸板が軋み、上から埃が落ちる → 0.85秒後、板を破って槍先が出る。穴は残る。gate を書いた戸は、槍を引いた後に蹴り開けて出てくる
//   どの家かは id で決まり、変わらない。amb:0 で襲わない、amb:1 で必ず襲う家。gate:'門の id' は、開く戸のある家だけ。prop は出てくる者の道具
// 拠点に doors: [{ id, x, z, a, k, amb?, gate?, prop? }]。x, z は戸の面の真ん中、a は戸へ向く向き。k は下の表の名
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
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const ambush = d => d.amb ?? (d.k === 'swing' || d.k === 'small' ? 0 : hash(d.id) % 2);
export const STAB = { breath: .55, tell: 1.15, hit: 2.0, reach: 1.15, out: 3.4 };
export function install(FOES) {
  let near = [], T0 = -9, pk = null, C0 = null, men = []; const p = (d, up = 1.0, inn = .4) => new V3(d.x + Math.sin(d.a) * inn, d.y + up, d.z + Math.cos(d.a) * inn);
  /** 遊び手が三つ叩く。i 打目のたびに on(i)、三つ終われば done() */
  function knock(ctx, d, done) { const P = ctx.P; P.face = d.a; P.play('pl_knock'); d.wait = ctx.T + 2.4; pk = { d, i: 0, done }; }
  // 中から、板ごしに突く
  function stab(ctx, d) { d.sb = { t: 0, k: 0 }; d.wait = ctx.T + (d.gate ? 1e9 : 5); }
  function stepStab(dt, ctx, d) {
    const q = d.sb, { P, A } = ctx, F = new V3(-Math.sin(d.a), 0, -Math.cos(d.a)); q.t += dt; const once = (k, t) => q.t >= t && !(q.k & k) && (q.k |= k), H = 1.12, at = p(d, H, 0);
    if (once(1, STAB.breath)) A.play?.('breath/in_hard', { p: p(d, 1.4, .3), dB: -4, r: .85, ref: 4, max: 20, occ: 0 });
    if (once(2, STAB.tell)) { A.play?.('work/plank_give', { p: at, dB: 3, r: .8 }); for (let i = 0; i < 22; i++) ctx.FX.add(p(d, 1.9, -.05).add(new V3(rnd(-.5, .5) * Math.cos(d.a), 0, -rnd(-.5, .5) * Math.sin(d.a))), { x: F.x * .2, y: -.3, z: F.z * .2 }, [.32, .29, .24, .30], rnd(.02, .07), rnd(.8, 1.5), -.8); }
    if (q.t > STAB.hit - .06 && !q.m) { const e = ctx.W.env?.spear, m = q.m = new THREE.Mesh(e?.g ?? new THREE.CylinderGeometry(.012, .012, 1.8), ctx.W.steel); m.castShadow = true; m.quaternion.setFromUnitVectors(new V3(0, 1, 0), F); ctx.R.scene.add(m); (e?.g ?? m.geometry).boundingBox ?? m.geometry.computeBoundingBox(); q.top = m.geometry.boundingBox.max.y; }
    if (q.m) { const u = q.t - STAB.hit, o = u < 0 ? 0 : u < .07 ? u / .07 : u < .42 ? 1 : Math.max(0, 1 - (u - .42) / .30); q.m.position.copy(at).addScaledVector(F, STAB.reach * o - q.top); q.m.visible = o > 0;
      if (once(4, STAB.hit)) { A.play?.('impact/wood_axe', { p: at, dB: 3, r: 1.15 }); A.swing?.(1.4, .5); for (let i = 0; i < 16; i++) ctx.FX.add(at, { x: F.x * rnd(1, 4) + rnd(-1, 1), y: rnd(-.5, 1.5), z: F.z * rnd(1, 4) + rnd(-1, 1) }, [.20, .16, .11, 1], rnd(.01, .035), rnd(.4, .8), -8); if (!d.hole) { d.hole = new THREE.Mesh(new THREE.CircleGeometry(1, 7), new THREE.MeshBasicMaterial({ color: 0x050403 })); d.hole.scale.set(.022, .060, 1); d.hole.position.copy(at).addScaledVector(F, .012); d.hole.rotation.y = d.a + Math.PI; ctx.R.scene.add(d.hole); } }
      if (u > .02 && u < .30 && !q.hit && !P.dead) { const x = P.pos.x - at.x, z = P.pos.z - at.z, l = x * F.x + z * F.z, w = Math.abs(x * F.z - z * F.x); if (l > -.2 && l < STAB.reach * o + P.r * .6 && w < P.r + .06 && P.pos.y < at.y && P.pos.y + 1.8 > at.y) { q.hit = 1; ctx.hurtMe(24, 40, at.clone(), 0); } } if (u > .75) { q.m.removeFromParent(); q.m = null; q.gone = 1; } }
    if (q.gone) { if (!d.gate) { d.sb = null; d.wait = ctx.T + 1; } else if (q.t > STAB.out) { d.sb = null; burst(ctx, d); } }
  }
  // 蹴り開けて出てくる
  function burst(ctx, d) { const g = ctx.W.gates?.find(g => g.id === d.gate); if (g) { ctx.W.setGate(g, true); ctx.opened?.(g); } d.off = () => 1; ctx.A.play?.('world/door_wood', { p: p(d, 1, 0), dB: 5, r: 1.15 }); ctx.dust(p(d, .8, -.2), 14, .8); if (!FOES?.resident?.ready()) return; const f = FOES.resident.make(ctx, { x: d.x + Math.sin(d.a) * .8, z: d.z + Math.cos(d.a) * .8, y: d.y, a: d.a + Math.PI, site: d.site, prop: d.prop, who: d.who }); f.ext = FOES.resident; f.site = d.site; f.aggro = 1; f.sus = 1.2; f.seenT = ctx.T; f.seen = { x: ctx.P.pos.x, z: ctx.P.pos.z }; f.cd = .85; ctx.foes.push(f); men.push(f); }
  function send(ctx, f) { const i = ctx.foes.indexOf(f); if (i >= 0) ctx.foes.splice(i, 1); f.body.dispose(); f.dispose?.(); if (ctx.lock === f) ctx.unlock?.(); }
  /** 返事を、画にも出す（初見の三人が「叩く」に答えが無いと読んだ。答えは音だけだった）：板の継ぎ目から、音の出た高さに埃・息・屑が落ちる。n 音の名（tataku＝こちらの拳） */
  function miru(ctx, d, n) {
    const F = ctx.FX, fx = -Math.sin(d.a), fz = -Math.cos(d.a), w = (d.w ?? 1.1) * .45, put = (k, y0, y1, c, al, r, L, o, vo = .25) => { for (let i = 0; i < k; i++) { const u = rnd(-w, w); F?.put?.(o.ty ?? 5, { x: d.x + Math.cos(d.a) * u + fx * .06, y: d.y + rnd(y0, y1), z: d.z - Math.sin(d.a) * u + fz * .06 }, { x: fx * rnd(.1, 1) * vo, y: o.vy ?? rnd(-.2, .1), z: fz * rnd(.1, 1) * vo }, r * rnd(.6, 1.4), c, al, L * rnd(.7, 1.3), o); } }, H = [.34, .30, .24], I = { g: -3.2, d: 1.6, st: .03 };
    if (n === 'tataku') { put(7, 1.0, 1.4, H, 1, .007, .7, I, .6); put(1, 1.1, 1.3, H, .22, .10, .8, { ty: 0, gw: .5, d: 2, vy: .05 }); return; }
    if (/breath/.test(n)) { put(3, 1.35, 1.5, [.72, .76, .80], .30, .07, 1.5, { ty: 0, gw: .55, d: 1.8, vy: .10 }, 1.1); return; }
    if (/step/.test(n)) { put(8, .03, .10, H, 1, .006, .8, { ...I, vy: .35 }, .9); put(2, .05, .12, H, .30, .12, 1.1, { ty: 0, gw: .6, d: 2, vy: .06 }, .8); return; }
    if (/leather|tag|cloth/.test(n)) { put(10, .08, .42, [.40, .33, .22], 1, .007, .8, I, .7); return; }
    put(/plank|hammer|creak/.test(n) ? 20 : 8, 1.75, 1.95, H, 1, .008, 1.3, { ...I, g: -2.4 }); put(3, 1.7, 1.9, H, .28, .14, 1.6, { ty: 0, gw: .5, d: 1.6, vy: -.35, g: -.4 }); if (/plank|hammer/.test(n)) ctx.shake?.(.05);
  }
  // 内の灯：叩かれると、戸の下の隙間から光が漏れて、石畳へ広がる。足音や息の時は、人影がよぎって一度陰る。返事が済むと、灯は消される
  let HT = null; const hiE = () => HT ??= (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), I = x.createImageData(128, 64); for (let j = 0; j < 64; j++) for (let i = 0; i < 128; i++) { const u = (i / 127 - .5) * 2, v = j / 63, w = .40 + .56 * v, k = Math.max(0, Math.min(1, (1 - Math.abs(u) / w) * (2.6 - 1.3 * v))), a = k * k * (3 - 2 * k) * (1 - v) ** 1.5 * .9 + (v < .05 && Math.abs(u) < .42 ? .2 : 0), q = (j * 128 + i) * 4; I.data[q] = I.data[q + 1] = I.data[q + 2] = Math.min(255, 255 * a); I.data[q + 3] = 255; } x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; return t; })();
  function akari(ctx, d, L) { d.hi ??= (() => { const g = new THREE.PlaneGeometry(1.9, 1.5, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.75), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: hiE(), color: new THREE.Color(0, 0, 0), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor /* 下の石の色に掛けて足す。足すだけだと、模様が消えて白い板に見える */, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.rotation.y = d.a; m.position.set(d.x - Math.sin(d.a) * .02, d.y + .035, d.z - Math.cos(d.a) * .02); m.renderOrder = 7; ctx.R.scene.add(m); return { m, k: 0 }; })(); d.hi.t0 = ctx.T; d.hi.t1 = ctx.T + Math.max(1.3, L) + 1.1; d.hi.kage = -9; d.hi.m.visible = true; }
  function akariE(dt, ctx, d) { const h = d.hi; if (!h?.m.visible) return; const T = ctx.T, on = T > h.t0 + .35 && T < h.t1, s = T - h.kage; h.k += ((on ? 1 : 0) - h.k) * Math.min(1, dt * (on ? 5 : 9)); const kage = s > 0 && s < .7 ? 1 - .88 * Math.sin(s / .7 * Math.PI) : 1, v = h.k * kage * (.86 + .14 * Math.sin(T * 11 + d.x) * Math.sin(T * 7.3)); h.m.material.color.setRGB(9 * v, 4.5 * v, 1.5 * v); if (T > h.t1 && h.k < .02) h.m.visible = false; }
  function heard(ctx, d) { d.kn = (d.kn ?? 0) + 1; if (ambush(d) && d.kn % 2 === 0) return stab(ctx, d); const r = REPLY[d.k] ?? REPLY.none, L = Array.isArray(r) ? r : r.r; d.q = L.map(e => ({ t: ctx.T + e[0], e })); akari(ctx, d, L.length ? Math.min(9, L.at(-1)[0]) : 0); d.wait = Math.max(d.wait ?? 0, ctx.T + (L.length ? L.at(-1)[0] : 1) + (ambush(d) ? 7 : 40)); /* 返事の後は、札を引っ込める。すぐ戻ると「何も起きなかった」と読まれた（十二人目） */ for (const g of ctx.W.gates ?? []) if (!g.done && Math.hypot(g.x - d.x, g.z - d.z) < 1.4) g.tm9 = 1; /* 叩いた戸に「施錠中」は重ねない */ if (r.hush) d.hush = ctx.T + r.hush; if (r.swing) d.kick = ctx.T; }
  const offer = d => ({ x: d.x - Math.sin(d.a) * .55, z: d.z - Math.cos(d.a) * .55, r: 1.2, s: '戸を叩く', door: 1, ok: () => C0.T > (d.wait ?? 0) && Math.abs(C0.wrap(d.a - C0.P.face)) < 1.6 && !d.off?.(), f: () => knock(C0, d, () => heard(C0, d)) });
  // 揺れる戸：開いた家（若者たちの家）
  function leaf(ctx, d) { const W = ctx.W, e = W.env?.door_leaf; if (d.m || !d.swing) return; if (!e) { if (!d.need) { d.need = 1; W.env?.lazy?.has?.('door_leaf') && W.env.lazy.need('door_leaf'); } return; } const g = d.m = new THREE.Group(), m = new THREE.Mesh(e.g, (W.doorMat ?? W.matOf).call(W, e, 'door_leaf')); m.scale.set((d.w ?? 1.1) / 1.5, .62, .8); m.castShadow = m.receiveShadow = true; g.add(m); g.position.set(d.x - Math.cos(d.a) * (d.w ?? 1.1) / 2, d.y, d.z + Math.sin(d.a) * (d.w ?? 1.1) / 2); ctx.R.scene.add(g); }
  function update(dt, ctx) {
    C0 = ctx; const { T, P, W } = ctx; if (T - T0 > .8) { T0 = T; const L = []; const N9 = W.sites ?? []; for (let i = 0; i < N9.length; i++) if (N9[i].doors && Math.hypot(P.pos.x - N9[i].x, P.pos.z - N9[i].z) < (N9[i].r ?? 40) + 60) for (const q of N9[i].doors) { const s = N9[i]; const d = q._ ??= { ...q, x: s.x + q.x, z: s.z + q.z, a: q.a ?? 0, site: s, swing: REPLY[q.k]?.swing }; if (q.gate && !d.off && W.gates?.find(g => g.id === q.gate)?.done) d.off = () => 1; /* もう開いている戸は叩けない */ if (Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 45) { d.y ??= W.ground(d.x - Math.sin(d.a) * .5, d.z - Math.cos(d.a) * .5, q.y ?? W.raw(d.x, d.z) + 2); L.push(d); } } for (const d of near) if (!L.includes(d)) { if (d.m) { d.m.removeFromParent(); d.m = null; } if (d.hi) { d.hi.m.removeFromParent(); d.hi.m.geometry.dispose(); d.hi.m.material.dispose(); d.hi = null; } } near = L; ctx.uses = [...(ctx.uses ?? []).filter(u => !u.door), ...L.filter(d => !d.father).map(d => d.u ??= offer(d))]; }
    if (pk) { const a = MF.pl_knock.at; if (P.cn !== 'pl_knock') pk = null; else if (P.t >= a[pk.i]) { ctx.A.play?.(K, { p: p(pk.d, 1.2, -.02), dB: -6, r: rnd(.80, .85), ref: 6, max: 40 }); ctx.vib?.(8); miru(ctx, pk.d, 'tataku'); if (++pk.i === 3) { const k = pk; pk = null; k.done(); } } }
    men = men.filter(f => { if (Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z) < 75 && (!f.dead || f.dt < 5)) return true; send(ctx, f); return false; });
    for (const d of near) { akariE(dt, ctx, d); if (d.sb) stepStab(dt, ctx, d); const r = REPLY[d.k]; if (d.q) d.q = d.q.filter(o => { if (T < o.t) return true; const [, n, dB, k] = o.e; ctx.A.play?.(n, { p: p(d), dB, r: k, ref: 4, max: 24, occ: 0 }); miru(ctx, d, n); if (d.hi) d.hi.kage = T; d.said = (d.said ?? 0) + 1; return false; });
      if (r?.idle && T > (d.hush ?? 0) && T > (d.next ??= T + rnd(0, r.idle[0]))) { d.next = T + r.idle[0] * rnd(.85, 1.2); ctx.A.work?.(r.idle[1], { f: d.f ??= { pos: p(d), dead: 0 }, p: p(d, .8, 1.6), v: .8 }); }
      if (d.swing) { leaf(ctx, d); const k = d.kick ? Math.max(0, 1 - (T - d.kick) / 6) : 0; d.ang = .95 + .16 * Math.sin(T * .43 + d.x) * Math.sin(T * .17) + .5 * k * Math.sin((T - (d.kick ?? 0)) * 2.6); if (d.m) d.m.rotation.y = d.a + d.ang; const s = Math.sign(Math.cos(T * .43 + d.x)); if (s !== d.sg) { d.sg = s; if (Math.hypot(P.pos.x - d.x, P.pos.z - d.z) < 22) ctx.A.play?.(C, { p: p(d, 1, 0), dB: -12, r: rnd(.9, 1.15), ref: 4, max: 26 }); } } }
  }
  return { update, knock, REPLY, clear() { for (const f of men) if (C0) send(C0, f); men = []; for (const d of near) { d.sb?.m?.removeFromParent(); d.sb = null; d.hi?.m.removeFromParent(); d.hi = null; d.hole?.removeFromParent(); d.hole = null; d.kn = 0; d.off = undefined; d.m?.removeFromParent(); d.m = null; d.q = null; d.wait = d.hush = 0; } near = []; T0 = -9; pk = null; if (C0?.uses) C0.uses = C0.uses.filter(u => !u.door); }, get list() { return near; } };
}
