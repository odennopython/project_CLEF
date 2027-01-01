// 葬り直し（docs/27-core.md §3）：力で倒してしまった主を、後から葬る道
//  葬れる主を力で倒すと S.who[主]=1・S.slain に入り、土地は芽吹かない。知らずに倒した人が二度と戻せないのは酷なので、その主の持っていた物が一つ、居た所に残る
//  物の前で跪くと、主がもう一度立つ。名はもう知られているので、体力は半分から、すぐに人が出る。葬れば S.laid が初めて書かれ、そこから芽吹く
//  負けても、また力で倒しても、物は残る。残響はもう貰えない。戸・灯・霧（slain: の変化）は、倒した時のまま動かさない。葬った時だけの物（ato.js の HAKA）は、葬り直した時に出る
import { HAI } from './shio_kie.js'; /* 灰の土地の主の新しい形（docs/114）は、この旗の内 */ import { THREE } from './engine.js';
import * as ATO from './ato.js';
import { MIZU } from './shio_kie.js'; import { butsu } from './mochi_ike.js'; import { Kouhai } from './kouhai.js';
const V3 = THREE.Vector3;
// 残る物：[部品, 大きさ, 横へずらす m, 向き]…。その主が何の仕事をしていたかが、見れば分かる物
export const MONO = {
  boss_oldrek: [['anchor_small', 1.25, 0, .4]], boss_salt: [['lamp_broken', 1.7, 0, .3]], boss_ashi_orusu: [['bell_hand', 1.6, 0, .8]], boss_ashi_yaso: [['oar_broken', 1.2, 0, .5]],
  boss_oto_mizukagami: [['oke_2', 1.1, -.45, .2], ['oke_2', 1.1, .45, 2.4]], boss_kuro_kagura: [HAI ? ['bell_small', 1.6, 0, .3] : ['cradle', 1.25, 0, .3]], boss_sake_uro: [['cairn_b', .6, 0, .2]], boss_shimo_shigure: [['lantern_ground', 1.5, 0, .5]] };
const OKI9 = new Set(['boss_oto_mizukagami', 'boss_sake_uro']);
export class Horinaoshi {
  constructor(x) { this.x = x; this.on = null; this.t = 0; }
  /** 主の一覧。葬れる主は、who.id が主の種の名と同じ */
  get L() { return this.L_ ??= (this.x.W.sites ?? []).flatMap(s => (s.foes ?? []).flatMap((d, i) => MONO[d.k] ? [{ s, d, i, k: d.k, id: d.who?.id ?? d.k, x: s.x + d.x, z: s.z + d.z }] : [])); }
  nokoru(q) { const { S } = this.x; return S.slain.includes(q.k) && S.who[q.id] === 1 && !S.laid?.[q.k] && !S.laid?.[q.id]; }
  body(q) { return this.x.foes.find(f => f.bid === q.k && !f.dead); }
  async build(q) { const { W, R } = this.x, env = W.env; try { const G = new THREE.Group(); if (MIZU && OKI9.has(q.k)) { /* 葬った跡に残る物（mochi_ike.js）と、同じ物を */ const b = await butsu(q.k, 1); b.g.position.set(q.x, W.ground(q.x, q.z, q.y + 1.2), q.z); b.e.castShadow = true; G.add(b.g); } else for (const [m, sc, dx, a] of MONO[q.k]) { if (!env[m]) { if (!env.lazy?.has(m)) throw Error('部品が無い ' + m); await env.lazy.need(m); } const o = new THREE.Mesh(env[m].g, W.doorMat(env[m], m)); o.scale.setScalar(sc); o.position.set(q.x + dx, 0, q.z); o.position.y = W.ground(q.x + dx, q.z, q.y + 1.2); o.rotation.y = a; o.castShadow = o.receiveShadow = true; G.add(o); } q.G = G; G.visible = false; R.scene.add(G); q.hi = new Kouhai(R.scene, R.time, q.x, q.z, () => q.y, { s: .42, min: .55 }); } catch (e) { console.error('葬り直し', q.k, e.message); } }
  tick(dt) {
    const { x } = this, { W, P, S, ctx } = x; if (!W?.sites || (this.t -= dt) > 0) return; this.t = .25;
    for (const q of this.L) { const n = this.nokoru(q), d = Math.hypot(P.pos.x - q.x, P.pos.z - q.z), now = this.on === q.k; if (now && x.T - this.t0 > 3 && !this.body(q)) this.on = null; if (q.G) q.G.visible = n && !now && d < 160; if (q.hi) { if (q.hi.y !== q.y) q.hi.y = 0; q.hi.tick(.25, P.pos, n && !now); } if (!n || d > 120 || W.loaded?.(q.x, q.z) === false) continue;
      const y0 = q.y; q.y = this.floor(q); if (!q.b) { q.b = 1; this.build(q); x.load?.(q.k); /* 主の体を、跪く前に読んでおく */ } else if (q.G && y0 !== q.y) q.G.position.y += q.y - y0; const u = q.u ??= { x: q.x, z: q.z, r: 3.2, s: '葬り直す', ato: 1, ok: () => this.nokoru(q) && !this.on && !x.boss && x.calm() && Math.abs(P.pos.y - q.y) < 3 && (!q.d.tide || q.uki || (q.d.tide === 'high') === (W.tideTo > 1)), f: () => this.yobu(q) }; if (!ctx.uses?.includes(u)) ctx.uses = [...(ctx.uses ?? []), u]; }
  }
  floor(q) { const { W } = this.x, h = q.d.y !== undefined ? Math.max(W.raw(q.s.x, q.s.z) + q.d.y, W.raw(q.x, q.z)) : W.raw(q.x, q.z); const g = W.ground(q.x, q.z, h + 1.4); q.uki = 0; for (const p of W.plat ?? []) { const X = q.x - p.x, Z = q.z - p.z; if (p.off || Math.abs(X * p.c - Z * p.s) > p.w || Math.abs(X * p.s + Z * p.c) > p.l || p.y0 < g - 1) continue; if (p.y0 > g + 2 || q.uki) q.uki = Math.max(q.uki || -1e9, p.y0); } return q.uki || g; } // uki：倒した後に上がったままの大船の甲板（裂け目）。物も主も、その上に居る
  /** 跪く → 主が、物の向こうに立つ */
  yobu(q) {
    const { x } = this, { P, A } = x; x.unlock(); P.play('kneel'); P.face = Math.atan2(q.x - P.pos.x, q.z - P.pos.z); const a = P.face; this.on = q.k; this.t0 = x.T + 3; A.bell?.(.35); A.play?.('foley/cloth', { p: P.pos.clone(), dB: -4 });
    x.after(1.9, () => { if (P.dead || !x.place(q)) { this.on = null; return; } });
    x.after(2.1, () => { if (P.cn === 'kneel') { P.c = null; P.cn = ''; P.bl = .35; } this.tatsu(q, a, 0); });
  }
  /** 体がまだ読めていない端末では、読めるまで待つ（12秒まで。待つ間、足は止めない） */
  tatsu(q, a, n) {
    const { x } = this, { P, A } = x, f = this.body(q); if (!f) { if (n > 60 || P.dead || this.on !== q.k) { if (this.on === q.k) this.on = null; return; } this.t0 = x.T + 1; x.after(.2, () => this.tatsu(q, a, n + 1)); return; } f.naoshi = 1; f.echo = 0; if (f.arena) f.arena = { ...f.arena, y: q.y }; f.hp = f.max * .5; f.dmg = f.dmg ?? 1; const r = f.arena, X = q.x + Math.sin(a) * 3.4, Z = q.z + Math.cos(a) * 3.4, c = (v, o, w) => Math.min(o + w - f.r - .4, Math.max(o - w + f.r + .4, v)); f.pos.x = r ? c(X, r.x, r.w) : X; f.pos.z = r ? c(Z, r.z, r.l) : Z; f.pos.y = x.W.ground(f.pos.x, f.pos.z, q.y + 1.4); f.home?.copy(f.pos); f.face = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); const p = f.pos.clone(); x.ctx.dust(p, 26, 1.3); x.ctx.ring(p.clone().setY(p.y + .15), 2.6, 9, 0); x.ctx.shake(.35); A.play?.('world/salt_spike', { p, dB: 2, r: .7 }); this.t = 0;
  }
  /** killFoe から。葬れた時だけ、塩が割れて草が起きる音を走らせる（変化はもう済んでいるので、ato.js からは鳴らない） */
  fell(f) { if (!f.naoshi) return; this.on = null; this.t = .1; if (f.laid) this.x.after(3.3, () => this.x.A.hashiru?.({ x: f.pos.x, z: f.pos.z, R: ATO.sizeOf(f.bid), in: 0, v: 55, laid: 1 })); }
}
