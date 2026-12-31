// 始まりの島：目覚めて最初に見る者（docs/105 の「始まりの島」）。船の腹の暗がりに、明るい口を背にした影が一つ。人の足首を後ろ手に持ち、背を向けたまま、骸を引いて涸れ沢を登って行く。
//  追えば、その背をずっと見て行ける。先に気づくのは、必ず遊ぶ人。5m まで寄るか打つと、手を離して振り向く。放っておけば、いつもの穴（shima_beach の墓掘り hama_hori の持ち場）に着いて、骸を下ろし、掘り始める
import { THREE, triMat } from '../engine.js';
import { Ba } from '../michikusa4.js';
import { shiranu } from '../shio/itonami.js';
/** 0 の間、この場面は出さない。r120 の骸は寄ると裸の人形に見えた（docs/105）。帆布で巻いた骸と縄の引き手が見直しを通ったら 1 に戻す。検査は globalThis.HIKI9 = 1 で出せる */
const DASU = globalThis.HIKI9 ?? 0;
const { hypot: H, atan2, min, max, sin: S, cos: C, PI } = Math, HAYASA = 1.3;
const PL = [[-1154.6, 2195.1], [-1148, 2193.7], [-1142.6, 2193.0], [-1138.6, 2191.6], [-1134.4, 2187.4], [-1133.9, 2182], [-1136.6, 2177.8], [-1140.6, 2175.6], [-1142.4, 2175]], NG = [0]; PL.forEach((p, i) => { if (i) NG.push(NG[i - 1] + H(p[0] - PL[i - 1][0], p[1] - PL[i - 1][1])); });
const ALL = NG.at(-1), tokoro = s => { if (s < 0) { const a = atan2(PL[1][0] - PL[0][0], PL[1][1] - PL[0][1]); return [PL[0][0] + S(a) * s, PL[0][1] + C(a) * s, a]; } let i = 0; while (i < NG.length - 2 && NG[i + 1] < s) i++; const [a, b] = [PL[i], PL[i + 1]], k = min(1, (s - NG[i]) / (NG[i + 1] - NG[i])); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[0] - a[0], b[1] - a[1])]; };
/** 骸：本物の人体を寝かせ、裂けた服を着せて焼き出した物（katachi/nushi/mukuro.py）。+z が持たれる足首、-z が頭。服・肌・髪の三つの材 */
async function kata() { const b = await fetch('assets/ba/mukuro.bin').then(r => { if (!r.ok) throw Error('骸 ' + r.status); return r.arrayBuffer(); }), [n, a, c, d] = new Uint32Array(b, 0, 4), q = new Int16Array(b, 16, n * 4), m = new Int8Array(b, 16 + n * 8, n * 4), P = new Float32Array(n * 3), N = new Float32Array(n * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[i * 4 + k] / 12000; N[i * 4 + k] = m[i * 4 + k] / 127; } N[i * 4 + 3] = q[i * 4 + 3] / 32767; }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('nao', new THREE.BufferAttribute(N, 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, 16 + n * 12, (a + c + d) * 3), 1)); let o = 0; [a, c, d].forEach((k, i) => { g.addGroup(o * 3, k * 3, i); o += k; }); g.computeBoundingSphere(); return g; }
const zai = () => [triMat('cloth', 1.5, { tint: [.80, .71, .58], bump: 1.8 }), triMat('cloth', 5, { tint: [.52, .42, .28], bump: 1.4 }), triMat('cloth', 4, { tint: [.60, .56, .52], bump: .3 })]; // 帆布・縄・足の裏の肌
export class Hiki extends Ba {
  constructor(m) { super(m, 'hiki', -1143, 2185, 70); this.t = 0; this.s = 0; }
  static site() { return null; }
  static kumikae(W) { const d = W.sites.find(s => s.id === 'shima_beach')?.foes?.[0]; if (d && !d.koto) { if (DASU) d.koto = 'mk_hiki'; d.yosooi ??= 'hama'; /* 左腕の長過ぎる体（docs/80）*/ } for (const f of W.sites.find(s => s.id === 'shima_okuriba')?.foes ?? []) if (f.k === 'elite') f.yosooi ??= 'okuri'; /* 送りの頭：担ぎ棒だけが肩に残った男 */ }
  get L() { return this.c.foes.filter(f => f.def?.koto === 'mk_hiki'); }
  oku(s, dt) { const W = this.c.W, m = this.g ??= (() => { const q = new THREE.Mesh(new THREE.BufferGeometry(), zai()); q.castShadow = q.receiveShadow = true; kata().then(g => { if (this.g !== q) return g.dispose(); q.geometry.dispose(); q.geometry = g; this.c.R.scene.add(q); }, e => console.warn(e)); return q; })(); const [ax, az] = tokoro(s - .42), [bx, bz] = tokoro(s - 2.5), ya = W.ground(ax, az, 9), yb = W.ground(bx, bz, 9), l = H(ax - bx, az - bz) || 1; m.position.set((ax + bx) / 2, (ya + yb) / 2 + .06, (az + bz) / 2); m.rotation.set(-atan2(ya - yb, l) - .10 * (this.mochi ?? 0), atan2(ax - bx, az - bz), .05 * S(s * 3.1), 'YXZ'); m.visible = true; }
  go(dt, p, L) {
    if (!DASU) return;
    const c = this.c, W = c.W, f = L.find(f => !f.dead), S9 = this.m.s; if (this.d9 === 9 || this.d9 === 4) return;
    if (!this.d9) { if (S9.hiki || !f || p.x > -1160 || c.P.dead) { if (S9.hiki || p.x > -1160) { this.d9 = 9; if (S9.hiki === 1) { this.mochi = 0; this.oku(ALL, 0); } } return; } this.d9 = 1; this.t = 0; this.s = 0; }
    const aru = f && !f.dead; if (!aru || f.hp < f.max || H(p.x - f.pos.x, p.z - f.pos.z) < (this.d9 === 1 ? 7 : 5)) { /* 手を離して振り向く */ this.d9 = 4; for (const [m, q] of this.iro ?? []) { m.color.copy(q); m.envMapIntensity = m.userData.env9; } this.mochi = 0; this.oku(this.s, 0); if (aru) { f.sus = f.hp < f.max ? 1.2 : .6; f.seen = { x: p.x, y: p.y, z: p.z }; f.seenT = c.T; f.yT9 = 0; if (/^hk_/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } if (f.J && this.at0) { f.J.at = this.at0; f.J.home = this.at0; } c.A.play?.('foley/body_ground', { p: f.pos.clone(), dB: -4 }); } S9.hiki = 2; c.save?.(); return; }
    shiranu(c, f); this.at0 ??= f.J?.at ? [...f.J.at] : null; f.sus = .4; f.gaze = null; this.t += dt;
    if (this.d9 === 1) { /* 口の明るみで、足首を取る。歩き出すのは、目を覚ました人が前を向いた頃 */ if (this.t > 2.6) { this.d9 = 2; this.t = 0; } } else if (this.d9 === 2) { this.mochi = min(1, (this.mochi ?? 0) + dt * 2); { /* 後ろが近いほど、少し急ぐ：曲がり角の先でも、背が見え続ける */ const l = H(p.x - f.pos.x, p.z - f.pos.z), v = HAYASA + 1.25 * min(1, max(0, (15 - l) / 7)); this.v = (this.v ?? HAYASA) + (v - (this.v ?? HAYASA)) * min(1, dt * 1.5); this.ph = (this.ph ?? 0) + dt * this.v / HAYASA; } this.s += this.v * min(1, this.t / .8) * dt * (1 + .22 * S(this.t * 11.4)); if ((this.kt = (this.kt ?? 0) - dt) < 0) { this.kt = .55; c.A.play?.('step/gravel', { p: f.pos.clone(), dB: -7, r: .6 }); c.dust?.(this.g.position, 3, .5); } if (this.s >= ALL) { this.d9 = 3; this.t = 0; } }
    const [x, z, a] = tokoro(this.s); f.pos.x = x; f.pos.z = z; f.pos.y = W.ground(x, z, 9); const d = a - f.face + (this.d9 === 1 ? PI : 0); f.face += atan2(S(d), C(d)) * min(1, dt * (this.d9 === 1 ? 20 : 6)); f.vx = f.vz = 0; f.w = 0; f.path = [[x, z]]; f.pi = 0; f.home.x = x; f.home.z = z; if (f.J) { f.J.at = f.J.home = [x, z, f.face]; f.home_ = 0; } if (f.body.weapon) f.body.weapon.visible = false;
    const cn = this.d9 === 2 ? 'hk_hiku' : 'hk_toru'; if (f.cn !== cn) f.play(cn, .3); f.t = this.d9 === 2 ? (this.ph ?? 0) % 1.1 : f.t + dt; this.oku(this.s, dt);
    { /* 船の腹の暗がりに居る間は、影の色 */ const k = .16 + .84 * min(1, max(0, (this.s - 5.5) / 5)); for (const m of [f.body.mat].flat()) if (m?.color) { const q = (this.iro ??= new Map()); if (!q.has(m)) { q.set(m, m.color.clone()); m.userData.env9 = m.envMapIntensity ?? 1; } m.color.copy(q.get(m)).multiplyScalar(k); m.envMapIntensity = m.userData.env9 * k * k; }  }
    if (this.d9 === 3) { this.mochi = max(0, 1 - this.t); if (this.t > 1.8) { this.d9 = 9; S9.hiki = 1; c.save?.(); if (f.body.weapon) f.body.weapon.visible = true; if (this.at0 && f.J) { f.J.at = this.at0; f.J.home = this.at0; f.home.x = this.at0[0]; f.home.z = this.at0[1]; f.home_ = 1; } f.c = null; f.cn = ''; f.sus = 0; } }
  }
  modoru() { }
  kesu() { this.g?.geometry.dispose(); this.g?.material.forEach(m => m.dispose()); this.g?.removeFromParent(); this.g = null; }
}
Hiki.nokoru = Hiki.nokotta = 1;
export const HJ = { hiki: Hiki };
