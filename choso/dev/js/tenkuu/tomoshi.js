// 灯の消えた柱（docs/118）。柱の灯は「今夜、この柱は無事」の印。一本だけ、灯消しに消された柱が在る
//  灯消しを退ける → 二の段で、緩んだ楔を打つ（確かめずに掛けた灯は、嘘の印になる）→ 灯を掛ける → 火が下から上へ走り、都から、灯籠が一つ、綱で目の前へ下りて来る → 谷の特別な台が動く
//  保存は S.tk.th9：1 退けた・2 楔を打った・3 掛けた
import { O } from './kazu.js';
const { hypot: H, abs, min } = Math, UTSU = [.25, 1.0, 1.75], HITO = .42 /* 灯一つの間 */, KAZU = 8, KAESU = 1.4 /* 都が返し始めるまで */, ORI = 6.5 /* 灯籠が下りる間 */, TSURI = [2.7, 1.55, 1.5, 34] /* 灯籠の止まる所（楔から x・y・z）と、下り始めの高さ */, SITE = 'tk_b_hikeshi';
export class Tomoshi {
  constructor(m) { this.m = m; this.c = m.c; this.t = null; this.k = null; const me = this; this.USE = { x: 0, z: 0, r: 2.3, s: '楔を打つ', ok: () => !!me.ok, f: () => me.osu() }; }
  get st() { return this.c.S.tk?.th9 ?? 0; }
  set st(v) { (this.c.S.tk ??= {}).th9 = v; this.c.save?.(); }
  _oto(n, y, o) { const [x, , z] = this.m.J.kusabi; this.c.A?.play?.(n, { p: { x: x + O.x, y: y + O.y, z: z + O.z }, ref: 12, max: 160, ...o }); }
  osu() { if (this.t !== null || !this.ok) return; this.t = 0; this.n = 0; this.nani = this.st < 2 ? 'kusabi' : 'hi'; this.c.vib?.(18); }
  /** 灯の網：掛けた数だけ描く */ hi(e, n) { const st = this.st, u = st >= 3 ? KAZU : this.nani === 'hi' && this.t !== null ? this.n : 0; e.m.forEach((m, i) => { const v = u > 0 && i === n; if (m.visible !== v) m.visible = v; if (v) { const c = this.m.J.ku.kie.cum[i][u - 1]; if (m.geometry.drawRange.count !== c) m.geometry.setDrawRange(0, c); } }); }
  tick(dt, x, y, z) {
    const c = this.c, J = this.m.J, [kx, ky, kz] = J.kusabi; if (!this.k && this.m.U) { this.k = this.m.katachi9('kusabi'); this.k.position.set(kx, ky, kz); this.oku = this.st >= 2 ? .34 : 0; } if (!this.k) return;
    const nb = c.W.tk?.K?.nb; if (nb?.tomeru && !this.nb9) { this.nb9 = 1; nb.tomeru(-156, 124, () => this.st < 3); } /* 特別な台は、灯がそろうまで動かない（部屋5 の nobori.js） */
    if (this.st < 1 && c.downed9?.(SITE + '#0')) this.st = 1;
    const U = c.ctx.uses ??= []; if (!U.includes(this.USE)) U.push(this.USE); this.USE.x = kx + O.x; this.USE.z = kz + 1.7 + O.z; this.USE.s = this.st < 2 ? '楔を打つ' : '灯を掛ける'; this.ok = this.t === null && this.st >= 1 && this.st < 3 && abs(y - ky) < 1.6 && !c.P.dead;
    if (this.t !== null) { this.t += dt;
      if (this.nani === 'kusabi') { if (this.n < 3 && this.t > UTSU[this.n]) { this.n++; this._oto('impact/wood_hammer', ky + 1.3, { r: .8 + .08 * this.n, dB: 2 }); c.A?.clang?.(.35); c.vib?.(26); c.ctx.dust?.({ x: kx + O.x, y: ky + O.y + 1.2, z: kz + O.z + .3 }, 7, .8); } if (this.t > 2.9 + .42 * (this.n - 3) && this.n < 6) { this.n++; this._oto('impact/wood_hammer', ky + 2, { r: .62, dB: -7 }); /* 柱の向こうから、三つ叩き返す。下に残った誰かが、まだ聴いている */ } if (this.t > 4.6) { this.t = null; this.nani = null; this.st = 2; } }
      else { const n = min(KAZU, 1 + Math.floor(this.t / HITO)), w = this.t - HITO * KAZU - KAESU; if (n !== this.n) { this.n = n; c.A?.bell?.(.10 + .03 * n, { id: 'tk_tomoshi' }); c.vib?.(8); }
        if (w > ORI) { this.st = 3; this.t = null; this.nani = null; c.A?.bell?.(.5, { id: 'tk_tomoshi' }); c.vib?.(30); const h = { x: kx + 2.7 + O.x, y: ky + O.y, z: kz + 2.6 + O.z }; c.okuru9?.({ id: 'tk_tomoshi_hako', x: h.x, z: h.z, p: h }); } else if (w > 0 && !this.ot) { this.ot = 1; c.A?.play?.('world/creak', { p: { x: kx + O.x, y: ky + O.y + 20, z: kz + O.z }, ref: 20, max: 120, dB: -4, r: 1.3 }); } } }
    { /* 灯籠：都の誰かが、綱で下ろす。初めは速く、終わりはそっと。止まった後は、わずかに揺れる */ const w = this.t !== null && this.nani === 'hi' ? this.t - HITO * KAZU - KAESU : -1, on = this.st >= 3 || w > 0; if (on && !this.l) this.l = this.m.katachi9('tsuri'); if (this.l) { const u = this.st >= 3 ? 1 : min(1, Math.max(0, w / ORI)), e = 1 - (1 - u) ** 2.2, s = Math.sin(c.T * 1.1) * .05; this.l.visible = on && H(x - kx, z - kz) < 110; this.l.position.set(kx + TSURI[0] + s, ky + TSURI[1] + TSURI[3] * (1 - e), kz + TSURI[2] + s * .6); this.l.rotation.y = c.T * .12; } }
    const m = this.st >= 2 ? .34 : this.nani === 'kusabi' ? .115 * min(3, this.n) : 0; this.oku += (m - this.oku) * min(1, dt * 26); this.k.position.z = kz - this.oku; this.k.visible = H(x - kx, z - kz) < 70;
  }
  sute() { this.k?.removeFromParent(); this.l?.removeFromParent(); this.k = this.l = null; if (this.t !== null) { this.t = null; this.nani = null; } }
}
