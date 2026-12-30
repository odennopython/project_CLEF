// 出来事「灯が一つずつ消える」（docs/99）。初めて大橋を渡る時、一度だけ
//  灯を運ぶ五人に近づくと、雲の影が橋を渡って来て、橋の灯が大門の側から一対ずつ消え、列が止まって全員がこちらを向く。灯は五人の持つ物だけになる
//  動かずに居ると、列はまた歩き出し、主人公の両脇を抜けて行く。最後の一人が膝をついて品を置き、橋の灯が手前から戻る。通してくれた五人は、斬られるまで襲わない
//  寄るだけなら、首で追うだけで通す。脇を走り抜ければ、灯は主人公の後ろから戻って追い越して行く。そばで得物を振った時だけ、暗がりの中で五人と戦う（初見の人が、一番目か二番目に「近づく」「脇を走り抜ける」と答えたため。docs/95 §6）
//  引き返せば、灯は戻り、列は元の道へ戻る。もう気づかれている時は起きない
import { O } from './kazu.js';
import { kurasa } from './kincho.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C } = Math, TSUI = [394.5, 454.5, 492.5, 555, 593.7], KEY = /#[0-4]$/, KOKU = .62; // 橋の灯の対（大門の側から）・一対ごとの間
export class Hashihi {
  constructor(d) { this.d = d; this.c = d.c; this.d9 = 0; this.k = 0; this.kn = 0; this.kage = 0; }
  /** この灯は消えているか（shikake.js の灯の決まりが、先に尋ねる） */
  kie(x, z) { return this.kn > 0 && abs(z) < 20 && TSUI.findIndex(t => abs(t - x) < 6) >= 0 && TSUI.findIndex(t => abs(t - x) < 6) < this.kn; }
  _hi(n) { if (n === this.kn) return; const t = this.d.t, i = n > this.kn ? n - 1 : n, ue = n < this.kn; this.kn = n; if (t.hiF) t.M.tomosu(t.hiF); for (const z of [-7.1, 7.1]) this.c.A?.play?.('world/fire', { p: { x: TSUI[i] + O.x, y: 905, z: z + O.z }, dB: ue ? 0 : -3, r: ue ? 1.15 : .55, ref: 14, max: 160 }); if (!ue && n === TSUI.length) this.c.ctx?.vib?.(12); }
  tick(dt) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z, s = c.S.tk ??= {}, T = c.T;
    this.kage += ((this.kn ? .25 + .75 * this.kn / TSUI.length : 0) - this.kage) * min(1, dt * 1.6); kurasa(c.R, 'hashi', this.kage);
    if (!this.L && (s.hs9 || x < 500 || x > 626 || abs(z) > 12 || P.dead || c.arena || c.boss)) { if (this.d9 === 5) this.modosu(dt); return; }
    if (!this.L) { const L = c.foes.filter(f => f.site?.id === 'tk_s_hashi1' && KEY.test(f.key ?? '') && !f.dead); if (L.length < 5) return; for (const f of L) if (!f.aggro) f.yT9 = T + .3; if (L.some(f => f.hp < f.max || f.aggro)) { s.hs9 = 1; return; }
      if (x > 612 || L.some(f => f.sdk9 || !f.body?.root?.visible) || c.foes.some(f => f.aggro && !f.dead && H(f.pos.x - p.x, f.pos.z - p.z) < 45)) return; const m = Math.min(...L.map(f => H(f.pos.x - p.x, f.pos.z - p.z))); if (m > 11) return;
      s.hs9 = 1; c.save?.(); this.L = L.sort((a, b) => H(a.pos.x - p.x, a.pos.z - p.z) - H(b.pos.x - p.x, b.pos.z - p.z)); this.d9 = 1; this.k = 0; this.jt = 0; this.go = 0; this.sg = Math.sign(L.reduce((a, f) => a + f.pos.x, 0) / 5 - p.x) || -1; this.o = [p.x, p.z]; for (const f of L) { f.gon9 = [f.path, f.pi ?? 0, f.hp]; f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; } }
    const L = this.L; this.k += dt; if (this.d9 < 4) { for (const f of c.foes) if (!f.dead && !f.aggro && H(f.pos.x - p.x, f.pos.z - p.z) < 70) f.yT9 = T + .3; }
    if (L.some(f => !f.dead && !c.foes.includes(f))) return this.owari(0); // 鐘で休むなどして、敵が置き直された
    const ikari = L.some(f => f.dead || f.hp < f.gon9[2]), ug = H(p.x - this.o[0], p.z - this.o[1]); this.o = [p.x, p.z];
    const hu = P.c?.hit && P.t > P.c.hit[0] - .05 && P.t < P.c.hit[1] + .05, chi = Math.min(...L.map(f => H(f.pos.x - p.x, f.pos.z - p.z))); if (this.d9 < 4 && (ikari || P.dead || hu && chi < 4.2)) return this.ikusa();
    if (this.d9 < 3 && Math.min(...L.map(f => (p.x - f.pos.x) * this.sg)) > 2.5) return this.owari(1); /* 待たずに抜けた */
    if (this.d9 < 3) { for (const f of L) { const a = atan2(p.x - f.pos.x, p.z - f.pos.z); f.face += atan2(S(a - f.face), C(a - f.face)) * min(1, dt * 3.2); }
      if (this.d9 === 1) { this._hi(min(TSUI.length, this.k / KOKU | 0)); if (this.k > KOKU * TSUI.length + .5) { this.d9 = 2; this.k = 0; } return; }
      const m = Math.min(...L.map(f => H(f.pos.x - p.x, f.pos.z - p.z))); if (m > 24) return this.owari(0); if (ug > dt * .5) this.jt = 0; else this.jt += dt; if (this.jt > 3.2 || this.k > 14) this.tooru(p); return; }
    if (this.d9 === 3) { const e = L.at(-1); if (!this.oi && (H(e.pos.x - p.x, e.pos.z - p.z) < 2.6 || e.pi > 0 || this.k > 26)) { this.oi = .01; e.path = [[e.pos.x, e.pos.z]]; e.pi = 0; e.play('hiza9_' + e.kind, .25); }
      if (this.oi) { const a = this.oi; this.oi += dt; if (a < 1.5 && this.oi >= 1.5) c.okuru9?.({ id: 'tk_hashi_hi', x: e.pos.x, z: e.pos.z, p: { x: e.pos.x + S(e.face) * .8, y: e.pos.y, z: e.pos.z + C(e.face) * .8 } }); if (this.oi > 3.2) { if (/^hiza9/.test(e.cn ?? '')) { e.c = null; e.cn = ''; } this.owari(1); } } return; }
    if (this.d9 === 4) { if (L.every(f => f.dead || !f.aggro) || x < 380 || x > 640 || abs(z) > 30 || P.dead) this.owari(0); }
  }
  /** 両脇を抜ける：近い者から、左右へ交互に分かれて、背の向こう 12m まで歩く */
  tooru(p) { this.d9 = 3; this.k = 0; this.oi = 0; const L = this.L, mx = L.reduce((a, f) => a + f.pos.x, 0) / L.length, u = p.x > mx ? 1 : -1; L.forEach((f, i) => { const r = i % 2 ? 1 : -1, z = max(O.z - 6, min(O.z + 6, p.z + r * 1.9)), z2 = max(O.z - 5, min(O.z + 5, p.z + r * 1.5)); f.path = [[p.x - u * 2, z], [p.x + u * 1.2, z], [p.x + u * 12, z2]]; f.pi = 0; }); }
  ikusa() { this.d9 = 4; this._hi(TSUI.length); for (const f of this.L) { [f.path, f.pi] = f.gon9; f.yT9 = 0; if (!f.dead) { f.aggro = 1; f.cd = max(f.cd ?? 0, .4 + Math.random() * .8); } } }
  /** 終わり：yurusu なら、五人は斬られるまで襲わない */
  owari(yurusu) { for (const f of this.L) { [f.path, f.pi] = f.gon9; } this.nk = yurusu ? this.L.map(f => [f, f.hp]) : null; this.L = null; this.d9 = 5; this.k = 0; }
  /** 灯が手前から戻る */
  modosu(dt) { this.k += dt; if (this.kn && this.k > .45) { this.k = 0; this._hi(this.kn - 1); } }
  /** 通してくれた五人 */
  nakama(T) { if (this.nk) for (const q of this.nk) if (q[0].hp >= q[1] && !q[0].dead) { q[0].yT9 = T + .4; if (q[0].aggro) q[0].aggro = 0; } else this.nk = this.nk.filter(a => a !== q); }
  sute() { if (this.L) { for (const f of this.L) [f.path, f.pi] = f.gon9; this.L = null; } this.nk = null; this.d9 = 0; this.kage = 0; kurasa(this.c.R, 'hashi', 0); if (this.kn) { this.kn = 0; const t = this.d.t; if (t.hiF && t.on) t.M.tomosu(t.hiF); } }
}
