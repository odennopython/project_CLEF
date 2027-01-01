// 鳴らずの浜の大きな物（docs/114）：鐘の形に空の抜けた、巨大な鐘の型。浜の人々が一言ずつ預けた声と鉄は、裾のひびから漏れていた。鉄は崖を下り、主の場の裏で固まっている
//  形は katachi/tenkuu/hai.mjs。材は ookina.js の一つの式（新しい式は無い）。動かないので、毎コマの仕事は見える・見えないと段だけ
import { THREE } from './engine.js'; import { tetsuO } from './ookina.js'; import { yomu, katachi, Dashiire } from './ookii_yomi.js'; import { Obore, toku } from './obore_ookii.js';
const { hypot: H, sin: S, cos: K, min } = Math, CX = 1856, CZ = -178, t9 = { value: 0 };
const BUHIN = { kata: { c: [1856, -178], m: 2600, d: [300, 800], k: 300 }, michi: { c: [1718, 190], m: 420, d: [110, 210], k: 150 } }; /* 真ん中、見える遠さ、段の替わる遠さ、影 */
export class Hai {
  constructor(c) { this.c = c; this.ob = []; this.DI = new Dashiire(this, 'assets/hai.bin', 760, 980); /* 替えた物（kuchi_oki.js の HAI_F）の上に居た者と品を、地面へ下ろす */ for (const t of c.W.sites ?? []) { if (t.id === 'ume_kuro_298') for (const f of t.foes) if (f.y > 2) { f.y = undefined; f.x = 4; } if (t.id === 'ume_kuro_471') for (const i of t.items) if (i.y > 1) { i.y = undefined; i.x = 4.2; } } }
  d(p) { return p.z < -2590 ? 1e9 : H(p.x - CX, p.z - CZ); }
  async load() { const Y = await yomu('assets/hai.bin'); this.J = Y.J; await this.DI.kumu(Y, this.DI.nozomi(this.d(this.c.P.pos))); this.on = 1; }
  async _kumu({ b, J, o0 }, zen) { const { R } = this.c, m9 = this.m9 ??= tetsuO(['blacksand', .35, .9], t9, 0, [.290, .215, .145]), m8 = this.m8 ??= tetsuO(['blacksand', .35, .9], t9, 0, [1.62, 1.22, .86], 'mud') /* 型の突き固めた土。式は同じで、色の倍率だけ違う */, L = [];
    for (const k in BUHIN) { const q = J[k], G = katachi(b, o0, q, !zen, 1, toku), e = new THREE.Mesh(G.at(-1), k === 'kata' ? m8 : m9), m = q.m; if (zen) Obore.prototype._kage(G, e); e.name = 'hai_' + k; e.matrix.set(m[0], m[3], m[6], q.p[0], m[1], m[4], m[7], q.p[1], m[2], m[5], m[8], q.p[2], 0, 0, 0, 1); e.matrixAutoUpdate = false; e.matrixWorldNeedsUpdate = true; e.receiveShadow = true; e.visible = false; if (!this.kn9) { e.layers.mask = 0; const on = () => { e.layers.mask = 1; this.kn9 = 1; }; try { R.r.compileAsync(e, R.cam, R.scene).then(on, on); } catch { on(); } } R.scene.add(e); L.push({ k, e, G, n: -1, q: BUHIN[k] }); await new Promise(o => setTimeout(o, 0)); }
    return L; }
  _atari() { const G = this.c.W.grid, L = this.keys = [], own = 'hai9'; for (const [x, z, w, l, a, b, t, m] of this.J.col) { const R = H(w, l), o = { x, z, w, l, R2: (R + 2) ** 2, top: t - .2, bot: b, own, n: m ? 'v_fune_hai' : 'kibutsu', nt: 0, tide: 0, c: K(a), s: S(a) }; if (!l) { o.r = w; delete o.w; delete o.l; } G.add('c', o, R, L); } }
  tick(dt, T) { const { P, R, W } = this.c, p = P.pos, d = this.d(p), cam = R.cam.position; if (!this.on) { if (d < 2800 && !this.p && !(this.ma > performance.now())) this.p = this.load().catch(e => { console.error('鳴らずの浜の大きな物', e); this.p = null; this.ma = performance.now() + 9000; }); return; }
    t9.value = T; this.DI.tick(d); if (d < 500 && !this.keys) this._atari(); else if (d > 700 && this.keys) { W.grid.drop(this.keys, 'hai9'); this.keys = null; }
    for (const o of this.ob) { const { c, m, d: L, k } = o.q, D = H(c[0] - cam.x, c[1] - cam.z), v = d < 1e8 && D < m; if (o.e.visible !== v) o.e.visible = v; if (!v) continue; const n = D < L[0] + (o.n === 0 ? 10 : 0) ? 0 : D < L[1] + (o.n === 1 ? 25 : 0) ? 1 : 2; if (n !== o.n) { o.n = n; o.e.geometry = o.G[min(n, o.G.length - 1)]; } o.e.castShadow = D < k; } }
}
