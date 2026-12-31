// 始まりの島：目覚めて最初に見る者（docs/105 の「始まりの島」）。船の腹の暗がりに、明るい口を背にした影が一つ。人の足首を後ろ手に持ち、背を向けたまま、骸を引いて涸れ沢を登って行く。
//  追えば、その背をずっと見て行ける。先に気づくのは、必ず遊ぶ人。5m まで寄るか打つと、手を離して振り向く。放っておけば、いつもの穴（shima_beach の墓掘り hama_hori の持ち場）に着いて、骸を下ろし、掘り始める
import { THREE, triMat } from '../engine.js';
import { Ba } from '../michikusa4.js';
import { shiranu } from '../shio/itonami.js';
import { kuda, ami } from '../ashi/te.js';
const { hypot: H, atan2, min, max, sin: S, cos: C, PI } = Math, HAYASA = 1.3;
const PL = [[-1154.6, 2195.1], [-1148, 2193.7], [-1142.6, 2193.0], [-1138.6, 2191.6], [-1134.4, 2187.4], [-1133.9, 2182], [-1136.6, 2177.8], [-1140.6, 2175.6], [-1142.4, 2175]], NG = [0]; PL.forEach((p, i) => { if (i) NG.push(NG[i - 1] + H(p[0] - PL[i - 1][0], p[1] - PL[i - 1][1])); });
const ALL = NG.at(-1), tokoro = s => { if (s < 0) { const a = atan2(PL[1][0] - PL[0][0], PL[1][1] - PL[0][1]); return [PL[0][0] + S(a) * s, PL[0][1] + C(a) * s, a]; } let i = 0; while (i < NG.length - 2 && NG[i + 1] < s) i++; const [a, b] = [PL[i], PL[i + 1]], k = min(1, (s - NG[i]) / (NG[i + 1] - NG[i])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[0] - a[0], b[1] - a[1])]; };
/** 骸：足首（+z の端）を持たれ、仰向けに引かれる。両腕は頭の先へ流れる。布にくるまれ、膝と腰で括ってある */
function kata() { const O = { p: [], i: [], a: [] }; kuda(O, [[0, .10, -.92, .05], [0, .13, -.84, .105], [0, .125, -.72, .10], [0, .11, -.62, .07], [0, .14, -.50, .19], [0, .15, -.30, .205], [0, .135, -.05, .165], [0, .14, .14, .185]], 10, .06); for (const g of [1, -1]) { kuda(O, [[.07 * g, .13, .10, .115], [.075 * g, .12, .38, .095], [.07 * g, .13, .56, .075], [.055 * g, .16, .82, .05], [.05 * g, .20, .95, .045], [.05 * g, .27, .99, .04], [.05 * g, .33, 1.0, .02]], 8, .05); kuda(O, [[.17 * g, .12, -.50, .06], [.25 * g, .06, -.74, .048], [.22 * g, .05, -.98, .040], [.19 * g + .03, .04, -1.18, .034], [.18 * g + .04, .035, -1.30, .028]], 6, .06); }
  for (const [z, r, y] of [[-.05, .185, .135], [.55, .16, .13]]) { const R = []; for (let j = 0; j <= 12; j++) { const e = j / 12 * 2 * PI; R.push([C(e) * r, y + S(e) * r * .82, z + .02 * S(e * 2), .017]); } kuda(O, R, 4, .05); } return ami(O); }
export class Hiki extends Ba {
  constructor(m) { super(m, 'hiki', -1143, 2185, 70); this.t = 0; this.s = 0; }
  static site() { return null; }
  static kumikae(W) { const d = W.sites.find(s => s.id === 'shima_beach')?.foes?.[0]; if (d && !d.koto) d.koto = 'mk_hiki'; }
  get L() { return this.c.foes.filter(f => f.def?.koto === 'mk_hiki'); }
  oku(s, dt) { const W = this.c.W, m = this.g ??= (() => { const q = new THREE.Mesh(kata(), triMat('cloth', .5, { tint: [1.35, 1.26, 1.08], bump: 1.2 })); q.castShadow = q.receiveShadow = true; this.c.R.scene.add(q); return q; })(); const [ax, az] = tokoro(s - .42), [bx, bz] = tokoro(s - 2.5), ya = W.ground(ax, az, 9), yb = W.ground(bx, bz, 9), l = H(ax - bx, az - bz) || 1; m.position.set((ax + bx) / 2, (ya + yb) / 2 + .06, (az + bz) / 2); m.rotation.set(-atan2(ya - yb, l) - .10 * (this.mochi ?? 0), atan2(ax - bx, az - bz), .05 * S(s * 3.1), 'YXZ'); m.visible = true; }
  go(dt, p, L) {
    const c = this.c, W = c.W, f = L.find(f => !f.dead), S9 = this.m.s; if (this.d9 === 9 || this.d9 === 4) return;
    if (!this.d9) { if (S9.hiki || !f || p.x > -1160 || c.P.dead) { if (S9.hiki || p.x > -1160) { this.d9 = 9; if (S9.hiki === 1) { this.mochi = 0; this.oku(ALL, 0); } } return; } this.d9 = 1; this.t = 0; this.s = 0; }
    const aru = f && !f.dead; if (!aru || f.hp < f.max || H(p.x - f.pos.x, p.z - f.pos.z) < (this.d9 === 1 ? 7 : 5)) { /* 手を離して振り向く */ this.d9 = 4; for (const [m, q] of this.iro ?? []) { m.color.copy(q); m.envMapIntensity = m.userData.env9; } this.mochi = 0; this.oku(this.s, 0); if (aru) { f.sus = f.hp < f.max ? 1.2 : .6; f.seen = { x: p.x, y: p.y, z: p.z }; f.seenT = c.T; f.yT9 = 0; if (/^hk_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } if (f.J && this.at0) { f.J.at = this.at0; f.J.home = this.at0; } c.A.play?.('foley/body_ground', { p: f.pos.clone(), dB: -4 }); } S9.hiki = 2; c.save?.(); return; }
    shiranu(c, f); this.at0 ??= f.J?.at ? [...f.J.at] : null; f.sus = .4; f.gaze = null; this.t += dt;
    if (this.d9 === 1) { /* 口の明るみで、足首を取る。歩き出すのは、目を覚ました人が前を向いた頃 */ if (this.t > 2.6) { this.d9 = 2; this.t = 0; } } else if (this.d9 === 2) { this.mochi = min(1, (this.mochi ?? 0) + dt * 2); { /* 後ろが近いほど、少し急ぐ：曲がり角の先でも、背が見え続ける */ const l = H(p.x - f.pos.x, p.z - f.pos.z), v = HAYASA + 1.25 * min(1, max(0, (15 - l) / 7)); this.v = (this.v ?? HAYASA) + (v - (this.v ?? HAYASA)) * min(1, dt * 1.5); this.ph = (this.ph ?? 0) + dt * this.v / HAYASA; } this.s += this.v * min(1, this.t / .8) * dt * (1 + .22 * S(this.t * 11.4)); if ((this.kt = (this.kt ?? 0) - dt) < 0) { this.kt = .55; c.A.play?.('step/gravel', { p: f.pos.clone(), dB: -7, r: .6 }); c.dust?.(this.g.position, 3, .5); } if (this.s >= ALL) { this.d9 = 3; this.t = 0; } }
    const [x, z, a] = tokoro(this.s); f.pos.x = x; f.pos.z = z; f.pos.y = W.ground(x, z, 9); const d = a - f.face + (this.d9 === 1 ? PI : 0); f.face += atan2(S(d), C(d)) * min(1, dt * (this.d9 === 1 ? 20 : 6)); f.vx = f.vz = 0; f.w = 0; f.path = [[x, z]]; f.pi = 0; f.home.x = x; f.home.z = z; if (f.J) { f.J.at = f.J.home = [x, z, f.face]; f.home_ = 0; } if (f.body.weapon) f.body.weapon.visible = false;
    const cn = this.d9 === 2 ? 'hk_hiku' : 'hk_toru'; if (f.cn !== cn) f.play(cn, .3); f.t = this.d9 === 2 ? (this.ph ?? 0) % 1.1 : f.t + dt; this.oku(this.s, dt);
    { /* 船の腹の暗がりに居る間は、影の色 */ const k = .16 + .84 * min(1, max(0, (this.s - 5.5) / 5)); for (const m of [f.body.mat].flat()) if (m?.color) { const q = (this.iro ??= new Map()); if (!q.has(m)) { q.set(m, m.color.clone()); m.userData.env9 = m.envMapIntensity ?? 1; } m.color.copy(q.get(m)).multiplyScalar(k); m.envMapIntensity = m.userData.env9 * k * k; } this.g.material.emissive?.setScalar(0); }
    if (this.d9 === 3) { this.mochi = max(0, 1 - this.t); if (this.t > 1.8) { this.d9 = 9; S9.hiki = 1; c.save?.(); if (f.body.weapon) f.body.weapon.visible = true; if (this.at0 && f.J) { f.J.at = this.at0; f.J.home = this.at0; f.home.x = this.at0[0]; f.home.z = this.at0[1]; f.home_ = 1; } f.c = null; f.cn = ''; f.sus = 0; } }
  }
  modoru() { }
  kesu() { this.g?.geometry.dispose(); this.g?.removeFromParent(); this.g = null; }
}
Hiki.nokoru = Hiki.nokotta = 1;
export const HJ = { hiki: Hiki };
