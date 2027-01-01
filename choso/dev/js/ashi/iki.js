// 息を止める葦原（docs/105 の 14）：崖の下の道、折れた古い耳の正面。一度だけ。
//  同じコマで：光が鈍る・葦が倒れたまま止まる・虫の声が切れる・巡礼が全員、足を止める。大きな耳の方から、土が割れて近づく。前の一人が鈴を落とし、鳴った所へ手が降りる
//  それから葦が起きるまでの間、音を立てた人の所へも、手は降りる（影で分かる。避けられる。一打ちでは死なない）。止まっていた人には降りない
import { THREE } from '../engine.js';
import { Ba } from '../michikusa4.js';
import { shiranu } from '../shio/itonami.js';
import { fuseru } from '../shio/akari.js';
import { kata } from './michi.js';
import { Te } from './te.js';
import { kageru } from '../tenkuu/kincho.js';
const { abs, hypot: H, atan2, min, max, sin: S, cos: C } = Math, MIMI = [-1838, 988]; // 手の来る方：道の左手の、葦の池
const HO = [[.9, 40], [1.75, 30], [2.45, 21], [3.0, 13], [3.42, 7]]; // 近づく足音：[秒, 鈴の人からの隔たり]
const NAKA = [-1818, 947]; // 光の道の上（docs/123）。前は (-2174, 994) で、光の道が近道に変わった後は 209m 脇に在り、誰も会えなかった
export class Iki extends Ba {
  constructor(m) { super(m, 'iki', ...NAKA, 90); this.st = 0; this.g = {}; this.k = 0; m.jstop9 = 0; m.jr9 = () => m.c.T - m.jstop9; }
  static site() { return null; }
  /** 近くで働いていた三人を、道の左右へ。膝をついて待つ（数は増やさない） */
  static kumikae(W) { for (const [id, i, x, z] of [['kib_64', 0, -1799, 952.4], ['kata_ashi_51', 1, -1814, 953], ['ume_ashi_225', 0, -1825, 941.8]]) { const s = W.sites.find(s => s.id === id), d = s?.foes?.[i]; if (!d || d.iki9) continue; d.iki9 = 1; d.x = x - s.x; d.z = z - s.z; d.a = atan2(-1812 - x, 947 - z); d.k = 'resident'; delete d.k0; d.job = { k: 'keep', at: [d.x, d.z, d.a] }; delete d.pose; delete d.path; } }
  /** 前を歩く巡礼。落とす手元が見える近さの者（手の届く輪は、来た人の手前で止まる） */
  mae(p) { let b = null, m = 99; for (const f of this.c.foes) { if (f.def?.koto !== 'mk_junrei' || f.dead || f.ika9 || f.kie9 || !f.body.root.visible || f.pos.x > p.x - 4.5 || f.pos.x > -1798 || f.pos.x < -1858 || abs(f.pos.z - 947) > 12) continue; const d = H(f.pos.x - p.x, f.pos.z - p.z); if (d > 6.6 && d < 10.5 && d < m) { m = d; b = f; } } return b; }
  /** この場所の決まりを知っている者たち：道の両脇で膝をつき、息を殺している。誰かが傷を負えば、みな立つ */
  shizumeru(dt, p) { const c = this.c; if (this.ika || this.m.s.iki && !this.aru) return; if (H(p.x - this.x, p.z - this.z) > 95) { this.aru = 0; return; } this.aru = 1; for (const f of c.foes) { if (f.dead || f.boss || f.def?.koto === 'mk_junrei' || H(f.pos.x - this.x, f.pos.z - this.z) > 44) continue; if (f.hp < (f.iki8 ??= f.hp) - .5) { this.ika = 1; for (const q of c.foes) if (/^fuse9_/.test(q.cn ?? '')) { q.c = null; q.cn = ''; q.sus = 1; } return; } f.iki8 = f.hp; shiranu(c, f); f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; let k = fuseru(f.kind); if (!k) continue; f.sus = .4; if (this.st === 1 && f.kind === 'resident') { /* 始まったら、こちらを見て口に指を当てる。鈴が落ちたら、みな鈴の方を見る */ const q = this.t > 3.7 && this.bx !== undefined ? { x: this.bx, z: this.bz } : p, a = atan2(q.x - f.pos.x, q.z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, dt * 5); if (!this.ta && H(p.x - f.pos.x, p.z - f.pos.z) < 26) k = 'nm_shii'; } if (f.cn !== k) f.play(k, .3); else f.t += dt; } }
  tick(dt, p) {
    this.shizumeru(dt, p); if (this.ika && H(p.x - this.x, p.z - this.z) > 120) this.ika = 0;
    const c = this.c, P = c.P, m = this.m; this.te?.tick(dt); this.te2?.tick(dt); const k0 = this.k; this.k += ((this.st === 1 ? 1 : 0) - this.k) * min(1, dt * (this.st === 1 ? 14 : 1.6)); if (this.k > .002 || k0 > .002) { if (this.k < .002) this.k = 0; kageru(c.R, 'iki', this.k); if (c.W.yabu) c.W.yabu.uTo.value = this.k > .02 ? min(1, this.k * 1.02) : 0; if (c.A.S) c.A.S.shizu9 = 1 - this.k; }
    if (this.st === 1) return this.susumu(dt, p); if (m.s.iki || this.st === 2) return; if (H(p.x - this.x, p.z - this.z) > 150) return; /* 70m からでは、混んでいる時に鈴の形が間に合わず、始まらないまま通り過ぎた */ for (const k of ['bell_hand']) kata(c, this.g, k); if (P.dead || P.inAir || p.x > -1786 || p.x < -1850 || H(p.x - this.x, p.z - this.z) > 42 || !this.g.bell_hand || c.foes.some(f => f.aggro && !f.dead && H(f.pos.x - p.x, f.pos.z - p.z) < 30)) return;
    const f = this.mae(p); if (!f) return; this.st = 1; this.t = 0; this.f = f; m.iki9 = f; this.oto = 0; this.kz = 0; this.dt9 = 0; if (!this.te) { this.te = new Te(c); this.te2 = new Te(c); }
    { const e = this.g.bell_hand.geometry; if (!this.hg) { const g = this.hg = new THREE.BufferGeometry(); g.setIndex(e.index); g.setAttribute('position', e.attributes.position); if (e.attributes.nao) g.setAttribute('normal', e.attributes.nao); this.g.bell_hand.geometry = g; this.g.bell_hand.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(.50, .27, .085), roughness: .40, metalness: .5, emissive: new THREE.Color(.34, .20, .06) }); } }
    c.vib?.(18);
  }
  susumu(dt, p) {
    const c = this.c, W = c.W, P = c.P, m = this.m, f = this.f, t0 = this.t, t = this.t += dt, q = this.g.bell_hand; m.jstop9 += dt; if (!f || f.hp < f.max && !this.ta || H(p.x - this.x, p.z - this.z) > 85 || P.dead) return this.owaru(t > 4.4);
    const fx = this.bx ?? f.pos.x, fz = this.bz ?? f.pos.z, a = atan2(MIMI[0] - fx, MIMI[1] - fz);
    /* 耳の方から、見えない手が一歩ずつ地面を打って近づく。間が詰まり、土が高く上がる */ { const n = HO.findIndex(([q]) => t0 < q && t >= q); if (n >= 0) { const d = HO[n][1], e = n % 2 ? 1.6 : -1.6, x = fx + S(a) * d + C(a) * e, z = fz + C(a) * d - S(a) * e, g = new THREE.Vector3(x, W.ground(x, z, f.pos.y + 8) + .3, z), u = n / (HO.length - 1); c.dust?.(g, 34 + 26 * u, 3 + 1.6 * u); c.ring?.(g, 9 + 5 * u, 11, 0); if ((W.waterLevel?.(x, z) ?? -9) > W.raw(x, z) - .1) c.splash?.(g, 30, 2); c.shake?.(.12 + .34 * u); c.vib?.(12 + 22 * u); c.A.slam?.(.5 + .8 * u, { p: g }); } }
    if (f && !this.ta) { shiranu(c, f); f.sus = .4; if (t < 2.1) { this.vy = undefined; if (q) q.visible = false; } }
    /* 抱えた鈴が手から抜け、宙で掴み直す。これで、次に落ちる物が何かを先に見せる */ if (t >= 2.1 && t < 3.7 && !this.ta) { if (f.cn !== 'ik_tsukami') { f.play('ik_tsukami', .12); c.A.bell?.(.10, { id: 'mk_iki0' }); } else f.t += dt; /* 滑った鈴を追って、体がこちらへ回る */ { const a2 = atan2(p.x - f.pos.x, p.z - f.pos.z) - .35 - f.face; f.face += atan2(S(a2), C(a2)) * min(1, dt * 9); } if (q) { const A = f.body.wp('handR', this.va ??= new THREE.Vector3()), B = f.body.wp('handL', this.vb ??= new THREE.Vector3()), u = min(1, max(0, (t - 2.22) / .34)), e = f.face; A.add(B).multiplyScalar(.5); this.vy ??= A.y; q.visible = true; q.scale.setScalar(2.3); if (u < 1) { /* 抜けて落ちる間だけ、手から離れる */ q.position.set(A.x + S(e) * .10, this.vy + .10 * u - .62 * u * u, A.z + C(e) * .10); q.rotation.set(1.6 * u, e, .5 * u); } else { q.position.set(A.x + S(e) * .06, A.y - .10, A.z + C(e) * .06); q.rotation.set(.25, e, .1 * S(t * 40) * max(0, 2.9 - t)); } q.material.emissiveIntensity = .16; } if (!f.aka9) { f.aka9 = 1; for (const m of [f.body.mat].flat()) if (m?.color) m.color.multiplyScalar(1.9); /* 木の暗がりに沈まないように */ } }
    if (t0 < 3.7 && t >= 3.7) { /* 膝が崩れ、抱えていた鈴が落ちる */ f.play('lr_stag', .12); { const e = atan2(p.x - f.pos.x, p.z - f.pos.z); this.bx = f.pos.x + S(e) * 1.2; this.bz = f.pos.z + C(e) * 1.2; } /* 後ろから来る人の側へ転がる */ c.A.bell?.(.32, { id: 'mk_iki' }); c.ring?.(new THREE.Vector3(this.bx, f.pos.y + .25, this.bz), 13, 12, 0); }
    if (t >= 3.7 && !this.ta && f.cn === 'lr_stag') f.t += dt;
    if (t >= 3.7 && q) { const k = min(1, (t - 3.7) / .4); q.visible = true; q.scale.setScalar(2.6); q.material.emissiveIntensity = t < 6.5 ? .14 + .30 * max(0, 1 - (t - 3.7) / .9) : .12; /* 光の鈍った中で、ただ一つ照る物 */ q.position.set(this.bx, W.ground(this.bx, this.bz, f.pos.y + 1) + .2 + (1 - k * k) * .9, this.bz); q.rotation.set(1.3 * k, t0 < 4.4 ? t * 3 : 13, 0); }
    if (t0 < 4.4 && t >= 4.4) this.te.oroshi(this.bx, this.bz, a, { sc: 1.3, r: 3.2, itami: 34, ataru: () => { this.ta = 1; f.kie9 = 1; f.hid = 1; f.body.root.visible = false; if (f.cape) f.cape.m.visible = false; m.nuke9 = f.jn9; f.jn9 = undefined; m.iki9 = null; } });
    /* 音を立てた人へ。最初の手が落ちてから */ { const v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3), h = P.c?.hit && P.t > P.c.hit[0] - .05 && P.t < P.c.hit[1] + .1; this.px = p.x; this.pz = p.z; const vv = this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 7); if (t > 5.7) { this.oto = max(0, this.oto + (h ? 6 : P.hop ? 3 : vv > 3.1 ? 1.5 : -.8) * dt); if (this.oto > .55 && !this.te2.iru && t < 12.5 /* 走り続ける人を、いつまでも追わない。前は 27 秒で五度打った */) { this.oto = 0; this.kita = 1; this.te2.oroshi(p.x + S(P.face) * min(3, vv * .45), p.z + C(P.face) * min(3, vv * .45), atan2(MIMI[0] - p.x, MIMI[1] - p.z), { sc: 1.15, r: 2.7, itami: 28 }); c.vib?.(25); } } }
    if (t > 12.5 && !this.te.iru && !this.te2.iru) this.owaru(1);
  }
  owaru(sumi) { this.st = sumi ? 2 : 0; if (this.f?.aka9 && !this.ta) { this.f.aka9 = 0; for (const m of [this.f.body.mat].flat()) if (m?.color) m.color.multiplyScalar(1 / 1.9); } this.m.iki9 = null; if (sumi) this.sumi(); else { this.bx = this.bz = undefined; if (this.g.bell_hand) this.g.bell_hand.visible = false; } }
  kesu() { this.te?.kesu(); this.te2?.kesu(); for (const k in this.g) this.g[k]?.removeFromParent?.(); this.g = {}; }
}
Iki.nokoru = 1;
export const IK = { iki: Iki };
