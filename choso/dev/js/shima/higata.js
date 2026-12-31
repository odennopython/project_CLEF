// 始まりの島：干潟で貝を掘る者たち（docs/105 の 1）。逆光の中に、しゃがんだ背中が三つ。一人だけが低い灯を提げる
//  歩いて通れば、掘り続ける。走ると、みなの手が同じコマで止まり、顔だけがこちらを向く。この世界の「音を立てると見られる」の、一番やさしい一つ目
//  止まるか歩けば、また掘り始める。それでも走り続けた人の所へは、灯の一人だけが立って来る
import { Ba, site } from '../michikusa4.js';
import { shiranu, okoru, hito } from '../shio/itonami.js';
const { hypot: H, atan2, min, max, sin: S, cos: C, PI } = Math, X0 = -1147, Z0 = 2090;
const HI = [[-1152.4, 2104.2, 2.9], [-1143.4, 2103.0, 3.4], [-1153.6, 2098.0, 3.0]], TO = 1; // 立つ所と向き（背を、来る人へ）・灯の者
export class Higata extends Ba {
  constructor(m) { super(m, 'higata', X0, Z0, 60); this.k = 0; this.t = 0; }
  static site() { return site('higata', X0, Z0, 30, 1, 'shima', HI.map(([x, z, a], i) => hito(x - X0, z - Z0, a, 'mk_kai', { k: 'keep', at: [x - X0, z - Z0, a] }, { yosooi: 'kaihori' /* 背が岩に見える（docs/80） */, ...(i === TO ? { prop: 'lantern' } : {}) }))); }
  /** 浜は描く命令がいっぱい（docs/97 §7）。三人足した分、筋から遠い三人を外す：寝ている槍・入口の番の斧・物陰の犬の片方。名のある者は外さない */
  static kumikae(W) { for (const [id, L] of [['shima_flat', [6, 7]], ['shima_kojima', [0]]]) { const s = W.sites.find(s => s.id === id); for (const i of L) if (s?.foes?.[i] && !s.foes[i].who) s.foes[i].gone9 = 1; } }
  go(dt, p, L) {
    this.d9 = 1; const c = this.c, P = c.P, M = L.filter(f => !f.dead && !f.ika9); if (!M.length) return; for (const f of M) if (f.hp < f.max) { for (const q of M) { q.ika9 = 1; this.nimotsu(q, 1); if (/^hg_/.test(q.cn ?? '')) { q.c = null; q.cn = ''; } } okoru(c, M, p); return; }
    const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 7); const l = min(H(p.x - X0, p.z - Z0 - 4) - 6, ...M.map(f => H(f.pos.x - p.x, f.pos.z - p.z))), h = P.c?.hit && P.t > P.c.hit[0] - .05 && P.t < P.c.hit[1] + .1, oto = P.dead || l > 21 ? 0 : h ? 2.5 : this.vv > 3.1 ? 1 : 0;
    /* もとから居る職人たち（shima_flat の五人）も、同じ決まりを守る：歩けば仕事を続け、走れば手を止めて見る */ for (const f of c.foes) if (f.site?.id === 'shima_kojima' && !f.dead && f.hp >= f.max && this.k < 3.4 && !f.ka9 && H(f.pos.x - p.x, f.pos.z - p.z) > 9) shiranu(c, f); else if (f.site?.id === 'shima_kojima') f.ka9 = 1; /* 小島の犬：走り続けるか、寄った人にだけ来る。歩いて通る人を追わない */ const N = c.foes.filter(f => f.site?.id === 'shima_flat' && f.kind === 'resident' && !f.dead); if (N.some(f => f.hp < f.max)) { if (!this.ika) { this.ika = 1; okoru(c, [...M, ...N.filter(f => H(f.pos.x - p.x, f.pos.z - p.z) < 16)], p); for (const q of M) { q.ika9 = 1; this.nimotsu(q, 1); q.c = null; q.cn = ''; } } return; }
    if ((this.ht = (this.ht ?? 0) - dt) < 0) { this.ht = 1; for (const f of M) this.nimotsu(f, 0); }
    this.k = max(0, min(5, this.k + (oto ? oto : -.7) * dt)); const ao = this.ao ? this.k > .15 : this.k > .45; if (ao && !this.ao) { c.A.play?.('foley/leather', { p: M[0].pos.clone(), dB: 3, r: .55 }); c.vib?.(14); } this.ao = ao; this.t += dt;
    M.forEach((f, i) => { shiranu(c, f); f.sus = .4; if (ao) { const a = atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 4.5); f.gaze = p; if (f.cn !== 'hg_kao') f.play('hg_kao', .12); else f.t += dt; } else { f.gaze = null; const d = (f.def.a ?? 0) - f.face; f.face += atan2(S(d), C(d)) * min(1, dt * 1.6); if (f.cn !== 'hg_hori') f.play('hg_hori', .4); f.t = (this.t * (1 + .07 * i) + i * .41) % 1.7; } });
    for (const f of N) { shiranu(c, f); if (ao && H(f.pos.x - p.x, f.pos.z - p.z) < 26) { f.sus = .45; const a = atan2(p.x - f.pos.x, p.z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 4); f.gaze = p; } else if (f.gaze === p) f.gaze = null; }
    if (this.k > 3.4) { const f = M.find(f => f.hang) ?? M[0]; f.ika9 = 1; this.nimotsu(f, 1); f.c = null; f.cn = ''; f.gaze = null; okoru(c, [f], p, .8); this.k = 2; }
  }
  /** しゃがんだ影に要らない背負い物は、立つまで隠す（一人で 2〜4 命令）。提げた灯は残す */
  nimotsu(f, v) { const h = f.hang?.m; f.body.root.traverse(q => { if (q.isSkinnedMesh && q.geometry.index?.count > 60000) q.castShadow = !!v; /* 装いの影は落とし、体の影だけ残す */ if (!q.isMesh || q.isSkinnedMesh) return; for (let p = q; p; p = p.parent) if (p === h) return; if (v ? q.userData.hg9 : q.visible && q !== f.body.weapon) { q.userData.hg9 = v ? 0 : 1; q.visible = !!v; } }); }
  modoru() { this.k = 0; this.ao = 0; }
}
Higata.nokoru = 1;
export const HG = { higata: Higata };
