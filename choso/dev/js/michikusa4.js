// 残り四つの土地の、一番長く何も起きない道（docs/99 の「地上」）。どれも一度だけ（印は S.mk9）。説明の文は出さない
//  Fune      喉、鐘 kane_97 の東の下り坂。坂の上の舟が、二人を乗せたまま滑り落ちる。当たると痛い。坂の下で割れ、箱がこぼれる
//  Ookami    雪、(-530,-1602) の谷。両側の斜面を狼が四匹、少し前を並んで走る。歩き続ければ襲わない。立ち止まると、一匹ずつ降りて来る
//  Shinkirou 塩、(-916,1682) の道。前を歩く喪服の人影。追いつくと、一人ずつ消える。最後の一人だけは消えない
//  Nigekemono 灰、(1622,-578) の道。獣が群れで駆けて来て、主人公の脇を抜ける。何から逃げていたかは、その後に分かる
import { THREE } from './engine.js';
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, sqrt, PI } = Math;
export const site = (id, x, z, r, level, region, foes) => ({ id: 'mk_' + id, kind: 'soko', x, z, r, level, region, doors: [], life: [], items: [], foes });
export const muku = (f, x, z, k) => { const a = atan2(x - f.pos.x, z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, k); };
/** 見える速さで走らせる（foes.js の見回りの足に、足りない分を足す） */
export const hashire = (c, f, x, z, v, dt) => { const d = H(x - f.pos.x, z - f.pos.z); f.path = [[x, z]]; f.pi = 0; f.back = 0; if (d < .9) { f.path = [[f.pos.x, f.pos.z]]; return 0; } muku(f, x, z, dt * 8); const u = min(d, max(0, v - 1.1 * sqrt(f.sc)) * dt); c.W.move(f.pos, (x - f.pos.x) / d * u, (z - f.pos.z) / d * u, f.r); f.w = 1; f.vz = v; return d; };
const tome = f => { f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; f.back = 0; };
export class Ba {
  constructor(m, id, x, z, r) { this.m = m; this.c = m.c; this.id = id; this.x = x; this.z = z; this.r = r; this.d9 = 0; this.t = 0; }
  get L() { return this.c.foes.filter(f => f.site?.id === 'mk_' + this.id); }
  hazu(f) { f.yT9 = this.c.T + .4; f.aggro = 0; }
  ikaru(f, cd = .5) { f.yT9 = 0; f.aggro = 1; f.cd = max(f.cd ?? 0, cd); }
  hako(p, region, level) { this.c.kane({ id: 'mk_' + this.id, x: p.x, z: p.z, region, level, p: { x: p.x, y: p.y, z: p.z } }); }
  /** 形を読む（部品の置き場 kit の boat・cart。読めるまでは何も起きない） */
  yomu(k) { const W = this.c.W, lz = W.env.lazy, G = (this.g ??= {}); if (G[k] !== undefined) return G[k]; G[k] = null; if (!W.env[k] && !lz?.has(k)) { G[k] = 0; return 0; } Promise.resolve(W.env[k] ?? lz.need(k)).then(() => { const E = W.env[k], m = new THREE.Mesh(E.g, W.matOf(E, k)); m.castShadow = m.receiveShadow = true; m.visible = false; { /* 点の並びは GPU へ渡した後に捨てられている。粗い殻（oc）から大きさを取る */ const T = E.oc?.T ?? [], q = (E.e?.r ?? 3) / 32767, a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < T.length; i++) { const v = T[i] * q; a[i % 3] = min(a[i % 3], v); b[i % 3] = max(b[i % 3], v); } m.userData.y0 = T.length ? a[1] : 0; m.userData.yoko = b[0] - a[0] > b[2] - a[2] ? PI / 2 : 0; } this.c.R.scene.add(m); G[k] = m; }).catch(e => { G[k] = 0; console.warn('舟の形', e.message); }); return null; }
  sumi() { this.m.s[this.id] = 1; this.c.save?.(); }
  tick(dt, p) { const l = H(p.x - this.x, p.z - this.z); if (l > this.r) { if (this.d9 && (!this.m.s[this.id] || this.constructor.nokoru)) this.modoru?.(); if (this.m.s[this.id] && !this.constructor.nokoru && l > this.r + 20) { this.kesu?.(); this.m.hazusu(this.id); } return; } const L = this.L; if (L.length || this.d9 || (this.constructor.nokotta && this.m.s[this.id])) /* 済んだ後の場は、担ぎ手の居ない側から来ても残っている */ this.go(dt, p, L); }
}
// ---- 喉：滑り落ちる舟
const A9 = [-732, -872], B9 = [-611, -905.4], NL = H(B9[0] - A9[0], B9[1] - A9[1]), UX = (B9[0] - A9[0]) / NL, UZ = (B9[1] - A9[1]) / NL, AN = atan2(UX, UZ);
export class Fune extends Ba {
  constructor(m) { super(m, 'sake', -672, -888, 105); this.s = 0; this.v = 0; this.V = new THREE.Vector3(); }
  static site() { return site('sake', A9[0], A9[1], 40, 3, 'sake', [{ k: 'spear', x: .3, z: .1, a: AN, koto: 'mk_nori' }, { k: 'archer', x: -1.3, z: .5, a: AN, koto: 'mk_nori' }, { k: 'resident', x: -4.6, z: 1.4, a: AN, koto: 'mk_osu', who: { id: 'na_tomozuna', see: '舟に残るもの', who: '舟押し', name: 'トモヅナ', kazu0: 1 } }]); }
  oku(m, s, yure = 0) { const W = this.c.W, x = A9[0] + UX * s, z = A9[1] + UZ * s, h = q => W.ground(x + UX * q, z + UZ * q, 60), y = (h(-1.8) + h(1.8)) / 2; m.visible = true; m.position.set(x, y - m.userData.y0 * .9, z); m.rotation.set(-atan2(h(1.8) - h(-1.8), 3.6), AN, yure, 'YXZ'); if (m.userData.yoko) m.rotateY(m.userData.yoko); return y; }
  go(dt, p, L) {
    const c = this.c, m = this.yomu('boat'), n = this.yomu('boat_half'); if (this.m.s.sake) return; const N = L.filter(f => f.def.koto === 'mk_nori'), o = L.find(f => f.def.koto === 'mk_osu'); if (!m) return;
    if (this.d9 === 0) { this.oku(m, 0); if (N.some(f => f.hp < f.max || f.dead)) { this.d9 = 3; return; } for (const f of N) { this.hazu(f); this.noseru(f, m, N.indexOf(f)); } const l = H(m.position.x - p.x, m.position.z - p.z); if (o && !o.dead && o.hp >= o.max) this.hazu(o); /* 打たれたら、舟より先に向き合う */ if (N.length === 2 && N.every(f => f.body?.root?.visible) && l < 38 && l > 4 && !c.P.dead && abs(p.y - m.position.y) < 24) { this.d9 = 1; this.t = 0; c.A.play?.('world/creak', { p: m.position.clone(), dB: 3, ref: 16, max: 120, r: .8 }); } return; }
    if (this.d9 === 1) { this.t += dt; const s0 = this.s; this.v = min(10.5, this.v + (this.t < .9 ? .6 : 3.2) * dt); this.s += this.v * dt; this.oku(m, this.s, S(this.t * 9) * .035 * min(1, this.v / 5)); for (const f of N) if (!f.dead) { this.hazu(f); f.hp = f.max; this.noseru(f, m, N.indexOf(f)); } if (o && !o.dead && o.hp >= o.max) this.hazu(o); /* 打たれたら、舟より先に向き合う */
      if ((this.kt = (this.kt ?? 0) - dt) < 0) { this.kt = .12; c.dust?.(this.V.copy(m.position).setY(m.position.y - .3), 5, 1.4); } if ((this.ot = (this.ot ?? 0) - dt) < 0) { this.ot = .55; c.A.play?.('world/creak', { p: m.position.clone(), dB: -2, ref: 14, max: 110, r: 1.1 + Math.random() * .3 }); }
      if (!this.at && this.v > 2 && H(p.x - m.position.x, p.z - m.position.z) < 1.9 && abs(p.y - m.position.y) < 2) { this.at = 1; c.hurtMe?.(22, 70, m.position, 1); }
      if (this.s >= NL) { this.d9 = 2; this.t = 0; m.visible = false; if (n) this.oku(n, NL, .22); const q = this.V.set(B9[0], c.W.ground(...B9, 60), B9[1]); c.A.slam?.(1.2); c.shake?.(max(0, 1 - H(p.x - q.x, p.z - q.z) / 60)); c.dust?.(q, 50, 4); this.hako({ x: q.x + UX * 2.4, y: q.y, z: q.z + UZ * 2.4 }, 'sake', 3); N.forEach((f, i) => { if (f.dead) return; f.air = 0; f.pos.set(q.x + (i ? 1.8 : -1.8), q.y, q.z + (i ? -1.2 : 1.4)); f.home = { ...f.home, x: f.pos.x, z: f.pos.z }; tome(f); if (f.clips?.stag) f.play(f.clips.stag, .1); else f.play('s_stag', .1); }); this.sumi(); } return; }
    if (this.d9 === 3) { for (const f of N) if (!f.dead) { f.air = 0; this.ikaru(f); } this.hako(m.position, 'sake', 3); this.sumi(); }
  }
  noseru(f, m, i) { const q = i ? -1.1 : .7; f.pos.set(m.position.x + UX * q, m.position.y + .25, m.position.z + UZ * q); f.face = AN; f.air = 1; f.path = null; f.back = 0; }
  modoru() { if (this.d9 === 1) { this.s = NL; } }
  kesu() { for (const k in this.g ?? {}) this.g[k]?.removeFromParent?.(); this.g = {}; }
}
// ---- 雪：並んで走る狼
const K0 = [-541, -1596], K1 = [-452, -1637], KL = H(K1[0] - K0[0], K1[1] - K0[1]), KX = (K1[0] - K0[0]) / KL, KZ = (K1[1] - K0[1]) / KL;
export class Ookami extends Ba {
  constructor(m) { super(m, 'shimo', -496, -1616, 85); this.to = 0; }
  static site() { return site('shimo', -496, -1616, 40, 4, 'shimo', [[-1, -8], [-1, -2], [1, -6], [1, 0]].map(([q, s]) => ({ k: 'frostwolf', x: +(-KZ * 6.5 * q + KX * s).toFixed(1), z: +(KX * 6.5 * q + KZ * s).toFixed(1), a: atan2(KX, KZ), koto: 'mk_oo' }))); }
  go(dt, p, L) {
    const c = this.c, u = (p.x - K0[0]) * KX + (p.z - K0[1]) * KZ, w = abs((p.x - K0[0]) * -KZ + (p.z - K0[1]) * KX), M = L.filter(f => !f.dead && f.def.koto === 'mk_oo'), v = H(p.x - (this.px ?? p.x), p.z - (this.pz ?? p.z)) / max(dt, 1e-3); this.px = p.x; this.pz = p.z; this.vv = (this.vv ?? 0) + (min(v, 9) - (this.vv ?? 0)) * min(1, dt * 4);
    if (this.m.s.shimo) { for (const f of M) if (!f.ori9 && f.hp >= f.max) { this.hazu(f); const q = f.gawa9 ?? 1; hashire(c, f, f.pos.x - KZ * 20 * q, f.pos.z + KX * 20 * q, 4.5, dt); } return; }
    if (!M.length) { if (this.d9) { this.hako(p, 'shimo', 4); this.sumi(); } return; } if (M.some(f => f.hp < f.max)) for (const f of M) if (!f.ori9) { f.ori9 = 1; this.ikaru(f, .3 + Math.random()); }
    if (this.d9 === 0) { for (const f of M) this.hazu(f); if (M.length >= 3 && u > -4 && u < KL + 4 && w < 9 && !c.P.dead) { this.d9 = 1; this.t = 0; this.mk = u < KL / 2 ? 1 : -1; M.forEach((f, i) => { f.gawa9 = ((f.pos.x - K0[0]) * -KZ + (f.pos.z - K0[1]) * KX) > 0 ? 1 : -1; f.ban9 = i; }); c.A.growl?.(.7, 1); c.vib?.(10); } return; }
    this.t += dt; if (this.vv < .8 && this.t > 2.5) this.to += dt; else this.to = max(0, this.to - dt * 2);
    if (this.to > 3) { this.to = 1; const f = M.filter(f => !f.ori9).sort((a, b) => H(a.pos.x - p.x, a.pos.z - p.z) - H(b.pos.x - p.x, b.pos.z - p.z))[0]; if (f) { f.ori9 = 1; this.ikaru(f, .2); c.A.growl?.(1, .8); } }
    for (const f of M) if (!f.ori9) { this.hazu(f); const s = u + this.mk * ((f.ban9 % 2 ? 4.5 : 8.5) + S(this.t * .7 + f.ban9) * 1.5), x = K0[0] + KX * s - KZ * 4.9 * f.gawa9, z = K0[1] + KZ * s + KX * 4.9 * f.gawa9, d = H(x - f.pos.x, z - f.pos.z); if (d > 1.6) { hashire(c, f, x, z, min(7.5, 1.5 + d * 1.4), dt); if (random() < dt * 7) c.dust?.(f.pos, 4, .7); if (random() < dt * .12) c.A.growl?.(1.1, .35); /* 日陰の雪に溶ける色なので、雪煙と声で気づかせる */ } else { tome(f); muku(f, p.x, p.z, dt * 5); } }
    const de = this.mk > 0 ? u > KL - 1 : u < 1; if (de || w > 26) { const E = this.mk > 0 ? K1 : K0, x = E[0] + KX * 3 * this.mk, z = E[1] + KZ * 3 * this.mk; if (de && w < 12) { this.hako({ x, y: c.W.ground(x, z, p.y + 3), z }, 'shimo', 4); c.A.growl?.(.6, .8); this.sumi(); } else this.modoru(); }
  }
  modoru() { this.d9 = 0; this.to = 0; for (const f of this.L) { f.ori9 = 0; if (!f.dead) { tome(f); f.back = 1; } } }
}
// ---- 塩：消える人影
const M0 = [-908, 1696], M1 = [-947, 1612], ML = H(M1[0] - M0[0], M1[1] - M0[1]), MX = (M1[0] - M0[0]) / ML, MZ = (M1[1] - M0[1]) / ML;
export class Shinkirou extends Ba {
  constructor(m) { super(m, 'shio', -928, 1654, 80); }
  static site() { return site('shio', -928, 1654, 34, 1, 'shio', [-6, -2, 2, 6, 10].map((s, i) => ({ k: 'mourner', x: +(MX * s + MZ * (i % 2 ? .8 : -.8)).toFixed(1), z: +(MZ * s - MX * (i % 2 ? .8 : -.8)).toFixed(1), a: atan2(MX, MZ), koto: 'mk_kage', honmono: 1 }))); }
  go(dt, p, L) {
    const c = this.c, M = L.filter(f => !f.dead && !f.kie9); for (const f of L) if (f.kie9) { this.hazu(f); f.hid = 1; f.body.root.visible = false; if (f.cape) f.cape.m.visible = false; tome(f); } if (this.m.s.shio) return;
    if (this.d9 === 2) { const f = this.nokori; if (!f || f.dead) { if (f) { this.hako(f.pos, 'shio', 1); this.sumi(); } } return; }
    if (this.d9 === 0) { for (const f of M) this.hazu(f); if (M.length < 5) return; const n = min(...M.map(f => H(f.pos.x - p.x, f.pos.z - p.z))); if (n < 24 && !c.P.dead) { this.d9 = 1; const u = (p.x - M0[0]) * MX + (p.z - M0[1]) * MZ, q = M.reduce((a, f) => a + (f.pos.x - M0[0]) * MX + (f.pos.z - M0[1]) * MZ, 0) / 5; this.mk = u < q ? 1 : -1; } return; }
    const J = M.sort((a, b) => H(a.pos.x - p.x, a.pos.z - p.z) - H(b.pos.x - p.x, b.pos.z - p.z)); J.forEach((f, i) => { this.hazu(f); const s = this.mk > 0 ? ML + 6 : -6; hashire(c, f, M0[0] + MX * s + MZ * (i % 2 ? .8 : -.8), M0[1] + MZ * s - MX * (i % 2 ? .8 : -.8), 2.1, dt); }); const f = J[0]; if (!f) return; const l = H(f.pos.x - p.x, f.pos.z - p.z);
    if (J.some(q => q.hp < q.max)) { const q = J.find(q => q.hp < q.max); if (J.length > 1) { q.hp = q.max; this.kieru(q); } }
    else if (J.length > 1 && l < 6.5 && c.T > (this.kt ?? 0)) { this.kt = c.T + .5; this.kieru(f); } if (J.length === 1 && l < 7) { this.d9 = 2; this.nokori = f; tome(f); this.ikaru(f, 1.1); f.max *= 1.8; f.hp = f.max; f.dmg *= 1.25; c.A.bell?.(.35, { id: 'mk_shio' }); }
  }
  kieru(f) { f.kie9 = 1; if (this.c.lock === f) this.c.hodoku9?.(); const q = f.pos.clone(); q.y += .9; this.c.dust?.(q, 22, 1.2); this.c.A.play?.('amb/tide_rise', { p: q, dB: -8, ref: 6, max: 40, r: 1.6 }); }
}
// ---- 灰：逃げて来る獣
export class Nigekemono extends Ba {
  constructor(m) { super(m, 'kuro', 1642, -593, 80); }
  static site() { return site('kuro', 1642, -593, 34, 2, 'kuro', [...[[-1.5, -1.5], [1.8, 1], [-.5, 2.6], [2.4, -2]].map(([x, z]) => ({ k: 'cindergoat', x, z, a: atan2(-28, 22), koto: 'mk_kemono' })), { k: 'elite', x: 24, z: -20.5, a: atan2(-28, 22), koto: 'mk_ou', honmono: 1, sc: 1.35 }]); }
  go(dt, p, L) {
    const c = this.c, G = L.filter(f => f.def.koto === 'mk_kemono' && !f.dead), o = L.find(f => f.def.koto === 'mk_ou'); if (this.m.s.kuro) return;
    if (this.d9 === 0) { for (const f of G) this.hazu(f); if (o && !o.dead) this.hazu(o); if (o && o.dead) { this.hako(o.pos, 'kuro', 2); this.sumi(); return; } if (!o || G.length < 3) return; const n = min(...G.map(f => H(f.pos.x - p.x, f.pos.z - p.z))); if (n > 30 || c.P.dead) return; this.d9 = 1; this.t = 0; c.A.growl?.(.5, 1); const l = H(p.x - this.x, p.z - this.z) || 1; this.ux = (p.x - this.x) / l; this.uz = (p.z - this.z) / l; G.forEach((f, i) => f.ban9 = i); if (!o.tuy9) { o.tuy9 = 1; o.max = Math.round(o.max * 1.8); o.hp = o.max; } }
    this.t += dt; for (const f of G) { if (f.hp < (f.hp9 ??= f.hp) - 8) { this.ikaru(f); f.ori9 = 1; } if (f.ori9) continue; this.hazu(f); if (this.t < .25 * f.ban9) continue; const w = (f.ban9 % 2 ? 1 : -1) * (2.2 + (f.ban9 >> 1) * 1.6), s = f.nk9 ? 46 : 0, x = (f.nk9 ? f.nk9[0] : p.x) + this.ux * s - this.uz * w, z = (f.nk9 ? f.nk9[1] : p.z) + this.uz * s + this.ux * w; hashire(c, f, x, z, 7.2, dt); if (!f.nk9 && ((f.pos.x - p.x) * this.ux + (f.pos.z - p.z) * this.uz > -1.5 || this.t > 9)) f.nk9 = [p.x, p.z]; if (random() < dt * 5) c.dust?.(f.pos, 3, .8); }
    if (!o) return; if (o.dead) { this.hako(o.pos, 'kuro', 2); this.sumi(); return; } if (this.d9 === 1) { if (o.hp < o.max || this.t > 2.4) { this.d9 = 2; c.A.slam?.(.6); c.shake?.(.35); } else this.hazu(o); return; }
    if (this.d9 === 2) { const l = H(o.pos.x - p.x, o.pos.z - p.z); if (l < 13 || o.hp < o.max || this.t > 22) { this.d9 = 3; this.ikaru(o, .5); } else { this.hazu(o); hashire(c, o, p.x, p.z, 3.4, dt); if ((this.kt = (this.kt ?? 0) - dt) < 0) { this.kt = .62; c.A.slam?.(.25); c.shake?.(.12 * max(0, 1 - l / 40)); } } }
  }
  modoru() { this.d9 = 0; for (const f of this.L) { f.nk9 = null; f.ori9 = 0; if (!f.dead) { tome(f); f.back = 1; } } }
}
const random = Math.random;
export const BA4 = { sake: Fune, shimo: Ookami, shio: Shinkirou, kuro: Nigekemono };
