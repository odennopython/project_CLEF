// 出来事「走る者」二つ（docs/99）。何も起きない長い道を埋める。どちらも説明の文は出さない
//  Nusutto  大書庫から王墓へ渡る橋。箱を抱えた者が墓から逃げて来て、門番が二人追う。一度だけ
//           見ていれば、橋の上で追いつかれて打ち倒され、箱が残り、門番は墓へ帰る。門番を打てば、逃げる者は箱を置いて走り去る。逃げる者を先に倒しても箱は残る
//  Tsuge    大門の内。主を倒した後、門番が主人公を見て、町の口の鐘へ走る。着けば鐘を打ち、近くの者が集まって来る。先に追いついて打てば鳴らない
import { THREE } from '../engine.js';
import { O } from './kazu.js';
const { hypot: H, atan2, min, abs, sin: S, cos: C } = Math, V3 = THREE.Vector3;
const muku = (f, x, z, k) => { const a = atan2(x - f.pos.x, z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, k); };
/** 走らせる：foes.js の「戻る」足を借りる。着くと真 */
const hashi = (f, x, z) => { if (H(f.pos.x - x, f.pos.z - z) < 1.6) { f.back = 0; f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; return 1; } f.home = { ...f.home, x, z }; f.path = [[x, z]]; f.pi = 0; f.back = 1; return 0; };
const oboe = f => ({ home: f.home, path: f.path, pi: f.pi ?? 0, hp: f.hp }), modosu = (f, m) => { f.home = m.home; f.path = m.path; f.pi = m.pi; f.back = 0; };
/** 抱えて走る箱：小さな形一つ（描く命令一つ）。地上の獺（michikusa.js）も使う */
export const hakoKata = () => { const P = [], N = [], K = [], I = [], bx = (x, y, z, w, h, l, c) => { const g = new THREE.BoxGeometry(w, h, l).translate(x, y, z), o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(...c); I.push(...[...g.index.array].map(i => i + o)); }, ki = [.13, .065, .028], kin = [.62, .40, .13]; bx(0, 0, 0, .62, .34, .40, ki); bx(0, .20, 0, .64, .08, .42, [.10, .05, .022]); for (const s of [-.22, .22]) bx(s, .03, 0, .06, .44, .43, kin); bx(0, .10, .215, .11, .13, .02, kin); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 })); m.castShadow = true; m.userData.sugu = 1; return m; };
const HZ = -237; // 橋の真ん中の筋（都の中の z）
export class Nusutto {
  constructor(d) { this.d = d; this.c = d.c; this.t = null; }
  tick(dt) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z, s = c.S.tk ??= {};
    if (this.t === null) { if (this.nk) this.kaeru(); if (s.nz9 || x > -30 || x < -106 || abs(z - HZ) > 14 || P.dead || c.boss || c.arena) return; const L = c.foes.filter(f => f.def?.koto === 'nusutto' && !f.dead && f.body?.root?.visible); if (L.length < 3 || L.some(f => f.aggro || f.hp < f.max || abs(f.pos.y - O.y - 40) > 3)) return; if (abs(c.W.ground(O.x - 92, O.z + HZ, p.y + 5) - p.y) > 9) return; /* 帰りに橋が落ちた後は起きない */
      s.nz9 = 1; c.save?.(); this.n = L.find(f => f.kind === 'tk_mai') ?? L[0]; this.L = L.filter(f => f !== this.n); this.m = new Map(L.map(f => [f, oboe(f)])); this.t = 0; this.d9 = 1; this.k = 0; this.hako(1); c.A.clang?.(.8); }
    this.t += dt; this.k += dt; const n = this.n, L = this.L, T = c.T, iru = f => !f.dead && c.foes.includes(f), mz = O.z + HZ;
    if (![n, ...L].every(f => f.dead || c.foes.includes(f)) || P.dead) return this.owari();
    this.motsu();
    if (n.dead && this.d9 < 3) { this.oku(n.pos); this.d9 = 4; this.k = 0; for (const f of L) if (iru(f)) f.back = 0; }
    const uta = L.some(f => f.dead || f.hp < this.m.get(f).hp);
    if (uta && this.d9 < 4) { /* 助けた */ this.d9 = 5; this.k = 0; n.c = null; n.cn = ''; this.oku(n.pos); for (const f of L) if (iru(f)) { modosu(f, this.m.get(f)); f.yT9 = 0; f.aggro = 1; } }
    if (this.d9 < 4) { for (const f of [n, ...L]) { f.yT9 = T + .4; if (f.aggro && f.hp >= this.m.get(f).hp) f.aggro = 0; } if (n.hp < this.m.get(n).hp && !n.dead && this.d9 < 2) { this.d9 = 2; this.k = 0; } }
    if (this.d9 === 1) { /* 主人公の 9m 手前か、橋の真ん中で、つまずく */ const tx = Math.max(O.x - 112, p.x - 9), a = hashi(n, tx, mz); L.forEach((f, i) => { if (this.k > .5) hashi(f, n.pos.x - 4.5, mz + (i ? 1.7 : -1.7)); }); if (a || this.k > 22) { this.d9 = 2; this.k = 0; } }
    if (this.d9 === 2) { if (this.k <= dt * 1.5) { n.back = 0; n.path = [[n.pos.x, n.pos.z]]; n.pi = 0; n.play(n.clips.stag, .12); c.A.play?.('impact/flesh_straight', { p: n.pos.clone(), dB: -4, ref: 8, max: 60, r: .8 }); }
      let ok = 0; L.forEach((f, i) => { if (f.fuk9) return; if (hashi(f, n.pos.x - 2.1, n.pos.z + (i ? 1.5 : -1.5)) || H(f.pos.x - n.pos.x, f.pos.z - n.pos.z) < 3.4) { f.back = 0; f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; ok++; muku(f, n.pos.x, n.pos.z, dt * 9); if (!f.c && this.k > .7 + i * .35) { f.fuk9 = 1; f.play('mb_tataku', .15); f.c = { ...f.c, hit: null, boom: null }; } } }); if (this.k > 14) return this.owari(); /* 追いつけない */ if (!n.c && !L.some(f => f.fuk9)) n.play(n.clips.stag, .2); else if (n.cn === n.clips.stag && n.t > 1.6 && this.k < 12) n.t = 1.2; /* 倒れ込んだまま、起きられない */
      if (L.every(f => f.fuk9)) { this.d9 = 3; this.k = 0; } }
    if (this.d9 === 3) { for (const f of L) muku(f, n.pos.x, n.pos.z, dt * 9); if (this.k > .75 && !n.dead) { c.A.slam?.(.8); c.ctx.dust?.(n.pos, 24, 2); n.aggro = 0; n.hoka = 1; const q = n.pos.clone(); c.ctx.killFoe?.(n); this.oku(q); this.d9 = 4; this.k = 0; } }
    if (this.d9 === 4) for (const f of L) if (!f.dead && f.hp >= this.m.get(f).hp && H(f.pos.x - p.x, f.pos.z - p.z) > 5) { f.yT9 = T + .5; f.aggro = 0; }
    if (this.d9 === 4 && this.k > 2.6) { this.nk = L.filter(iru); this.t = null; for (const f of L) { f.fuk9 = 0; f.c = null; f.cn = ''; } }
    if (this.d9 === 5) { /* 逃げ切る：大書庫の内へ走り、そこで隠れて襲わない */ n.yT9 = T + .5; if (n.hp >= n.max) n.aggro = 0; const a = this.k > .6 && hashi(n, O.x - 64, mz); if (a || this.k > 30 || n.dead) { this.tomo = n.dead ? null : n; if (!n.dead) n.play('hiza9_tk_mai', .3); /* 息が切れて、うずくまる */ this.t = null; this.nk = []; for (const f of L) f.fuk9 = 0; } }
  }
  /** 終わった後：兵は墓の口へ歩いて帰る。逃げ切った者は、打たれるまで襲わない */
  kaeru() { const T = this.c.T; for (const f of this.nk) { const m = this.m.get(f); if (f.dead || f.aggro) continue; if (f.hp >= f.max && H(f.pos.x - this.c.P.pos.x, f.pos.z - this.c.P.pos.z) > 5) f.yT9 = T + .5; /* 見ていただけの者は追わない */ f.home = m.home; f.path = [[m.home.x, m.home.z]]; f.pi = 0; } this.nk = this.nk.filter(f => !f.dead && !f.aggro && H(f.pos.x - this.m.get(f).home.x, f.pos.z - this.m.get(f).home.z) > 1.5); const n = this.tomo; if (n && !n.dead && n.hp >= n.max && this.c.foes.includes(n)) { n.yT9 = T + .5; n.aggro = 0; } else { if (n && n.cn === 'hiza9_tk_mai') { n.c = null; n.cn = ''; } this.tomo = null; } if (!this.nk.length && !this.tomo) this.nk = null; }
  oku(p) { if (!this.mo?.visible) return; this.mo.visible = false; this.c.okuru9?.({ id: 'tk_haka_hako', x: p.x, z: p.z, p: { x: p.x, y: p.y, z: p.z } }); }
  hako(v) { if (!this.mo) { this.mo = hakoKata(); this.c.R.scene.add(this.mo); } this.mo.visible = !!v; }
  motsu() { const n = this.n, m = this.mo; if (!m?.visible || n.dead) return; const w = this.w ??= new V3(); n.body.wp('chest', w); m.position.set(w.x + S(n.face) * .55 * n.sc * .6, w.y - .28 * n.sc, w.z + C(n.face) * .55 * n.sc * .6); m.rotation.set(0, n.face, .08 * S(this.t * 11)); m.scale.setScalar(1.15); }
  owari() { if (this.mo) this.mo.visible = false; if (this.m) for (const [f, m] of this.m) if (!f.dead) { modosu(f, m); f.fuk9 = 0; } this.t = null; this.nk = null; this.tomo = null; }
}
const KN = [264.5, -18]; // 下の都の口の鐘
export class Tsuge {
  constructor(d) { this.d = d; this.c = d.c; this.f = null; this.zumi = null; }
  tick(dt) {
    const c = this.c, P = c.P, p = P.pos, x = p.x - O.x, z = p.z - O.z;
    if (!this.f) { if (x < 262 || x > 335 || abs(z) > 24 || P.dead || c.boss || c.arena || !c.S.slain?.includes('boss_tk_mon')) return; const f = c.foes.find(f => f.def?.koto === 'tsuge' && !f.dead && f !== this.zumi && f.body?.root?.visible && !f.sdk9); if (!f) return; f.yT9 = c.T + .3; if (f.aggro || f.hp < f.max) { this.zumi = f; return; } const l = H(f.pos.x - p.x, f.pos.z - p.z); if (l > 24 || c.mieru9 && !c.mieru9(f)) return; this.f = f; this.m = oboe(f); this.t = 0; this.d9 = 0; }
    const f = this.f; this.t += dt; if (f.dead || !c.foes.includes(f) || P.dead) return this.owari(); if (f.hp < this.m.hp) { this.owari(); f.aggro = 1; return; }
    f.yT9 = c.T + .4; f.aggro = 0;
    if (this.d9 === 0) { muku(f, p.x, p.z, dt * 6); if (this.t > .8) { this.d9 = 1; c.A.clang?.(.6); } return; }
    const W = [[266, -2], [KN[0], KN[1] + 3.2]];
    if (this.d9 === 1 || this.d9 === 2) { const q = W[this.d9 - 1]; if (hashi(f, O.x + q[0], O.z + q[1])) { this.d9++; this.t = 0; } else if (this.t > 26) this.owari(); return; }
    /* 鐘を打つ：三つ */ const a = this.t; muku(f, O.x + KN[0], O.z + KN[1], dt * 9); this.n ??= 0; if (!f.c && this.n < 3 && a > .3) { f.play('mb_tataku', .15); this.ht = f.c.hit?.[0] ?? .8; f.c = { ...f.c, hit: null, boom: null, len: Math.min(f.c.len, this.ht + .55) }; this.u = 0; } if (f.c && f.t >= this.ht && !this.u) { this.u = 1; this.n++; this.naru(); }
    if (this.n >= 3 && !f.c || a > 14) { this.owari(); f.yT9 = 0; f.aggro = 1; }
  }
  naru() { const c = this.c, b = c.W.bells?.find(b => b.id === 'tk_m_shita'); if (b) b.sw = .5; c.A.bell?.(1, { id: 'tk_m_shita' }); c.ctx.vib?.(18); if (this.n !== 1) return; /* 一つ目で、町の口に居る者が四人まで駆けつける */ const L = c.foes.filter(f => f !== this.f && !f.dead && !f.boss && !f.aggro && !f.air && /^tk_(monban|mai|inori|yumi|shishi)$/.test(f.kind) && f.body?.root?.visible).map(f => [H(f.pos.x - O.x - KN[0], f.pos.z - O.z - KN[1]), f]).filter(q => q[0] < 46).sort((a, b) => a[0] - b[0]).slice(0, 4); for (const [, f] of L) { f.yT9 = 0; f.aggro = 1; f.cd = 1 + Math.random(); } }
  owari() { const f = this.f; if (f && !f.dead) { modosu(f, this.m); if (f.cn === 'mb_tataku') { f.c = null; f.cn = ''; } } this.zumi = f; this.f = null; this.n = 0; }
}
