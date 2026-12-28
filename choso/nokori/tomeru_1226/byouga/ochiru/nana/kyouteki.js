// 強敵の出し入れと、倒した時に変わる事（docs/64）。七挺櫓・名乗らず・歩き灯台・竜をまとめる
//  褒美は、数の上乗せではなく「できる事が変わる」物だけにする：
//   七挺櫓を七人　グライダーがスタミナを使わない　／　名乗らず　弾ける間が一度ごとに延び、五度目からは弾くとスタミナが全て戻る
//   歩き灯台　その土地の、まだ取っていない物が地図に出る　／　竜　四頭で四つ、火・息・水と岩・空の決まりが変わる
import { Oogata, RYUU } from './oogata.js';
import { SHICHI, NA } from './renshu.js';
import { Shizuku, SU } from './shizuku.js';
import { Obiki } from './obiki.js';
const { sin: S, cos: C, hypot: H, abs, PI } = Math;
// 七人の居る所：空の船が下ろした錨のそばの、平らな所（nana/oki.mjs が選んだ）。一番櫓だけは、陸に上がった王の船の跡
const OKU3 = [[310.5, 1446, 'shio', 4], [-1805.2, 252.5, 'ashi', 2], [408, 67.8, 'oto', 3], [-1604.3, 1700.6, 'ashi', 2], [1787.2, 1589.2, 'kuro', 3], [1395.4, -1588.8, 'shimo', 4], [-1612.7, 979.8, 'ashi', 3]]; // 道しるべの道から 26m 以上離す（望まない人を戦わせない）
export const narabe3 = W => SHICHI.forEach(([id], i) => { const [x, z, region, level] = OKU3[i]; if (W.sites.some(s => s.id === 'ro_' + id)) return; for (const s of W.sites) if (s.kind === 'fill' && H(s.x - x, s.z - z) < 30 + (s.r ?? 10)) s.foes = s.foes.filter(f => f.who || H(s.x + f.x - x, s.z + f.z - z) > 24); W.sites.push({ id: 'ro_' + id, kind: 'boss', x, z, r: 22, level, region, boss: { k: 'boss_' + id }, arena: { x: 0, z: 0, w: 15, l: 15 }, foes: [{ k: 'boss_' + id, x: 0, z: 0, a: i * .9 }], items: [], mech: [], life: [], doors: [] }); });
const MITSU = [2, 7, 14, 24, 38]; // 奇物の品を、これだけ拾った後に来る
export const megumi = s => ({ umi: !!s.umi, hi: !!s.kimo?.oki, iki: s.kimo?.shimo ? 1.35 : 1, mizu: s.kimo?.senjin ? .35 : 1, tobi: !!s.kimo?.oishio, kaze: s.nana7 ? 0 : 1, ma: (s.nana?.n ?? 0) * .02, modoru: (s.nana?.n ?? 0) >= 5 });
export class Kyouteki {
  constructor(c) { this.c = c; const { S: Sv } = c; Sv.nana ??= { n: 0 }; this.oo = new Oogata(c); this.sz = new Shizuku(c, this.oo, c.goals); this.ob = new Obiki(c); this.t = 3; this.n7 = this.nana7(); }
  nana7() { return this.c.S.slain.filter(k => /^boss_ro\d$/.test(k)).length; }
  shirushi() { const L = this.oo.shirushi().filter(q => q[2] !== 'nagi'); if (!this.c.S.umi) L.push([...SU, 'nagi']); return L; } // 空の雫は、始まりから見えているので、始まりから載る
  tick(dt, T) {
    const { S: Sv, ctx, W, fuda, tip, save } = this.c; this.oo.tick(dt, T); this.sz.tick(dt, T); this.ob.tick(dt, T); const n = this.nana7(); if (n > this.n7) { this.n7 = n; this.c.ato(5.2, () => { if (n < 7) tip(`七挺櫓　残り${7 - n}人`, 4); else { Sv.nana7 = 1; save(); fuda({ t: 'oo', ic: 'feather', name: '七挺櫓の帆', sub: '七人を討った', line: 'グライダーがスタミナを使わない' }); } }); }
    const f = this.nz; if (f) { if (f.dead && !f.m9) { f.m9 = 1; const k = Sv.nana.n = Math.min(5, Sv.nana.n + 1); save(); this.c.ato(4.6, () => fuda({ t: 'oo', ic: k < 5 ? 'shell' : 'eye', name: k < 5 ? 'つばぜり' : NA[4], sub: `${k}／5`, line: k < 5 ? 'ジャストガードの間が延びた' : '弾くと、スタミナが全て戻る' })); } if (f.dead ? f.dt > 9 : ctx.P.dead ? (f.wt9 = (f.wt9 ?? 0) + dt) > 3 : H(f.pos.x - ctx.P.pos.x, f.pos.z - ctx.P.pos.z) > 85) { this.c.kesu(f); this.nz = null; this.mt = T + 150; } return; }
    if ((this.t -= dt) > 0) return; this.t = 1; if (Sv.nana.n >= 5 || T < (this.mt ?? 0)) return; const h = Sv.got.reduce((a, id) => a + (id.endsWith('_m') ? 1 : 0), 0); if (h < MITSU[Sv.nana.n] || !this.c.shizuka()) { this.w = 0; return; } if ((this.w = (this.w ?? 0) + 1) < 12) return; this._kuru(); }
  /** 背の方、少し離れた所に立つ */
  _kuru() { const { ctx, W } = this.c, P = ctx.P, p = P.pos; if (P.gl || P.cl || P.swim || W.bells.some(b => H(b.x - p.x, b.z - p.z) < 60)) return; const y0 = W.ground(p.x, p.z, p.y + 1); if (abs(y0 - p.y) > .6) return; for (const o of [PI, PI * .8, PI * 1.2, PI * .6, PI * 1.4]) { const a = ctx.cam.yaw + o, x = p.x + S(a) * 13, z = p.z + C(a) * 13, y = W.ground(x, z, p.y + 3); let ok = abs(y - p.y) < 1.6 && y > W.waterLevel(x, z) + .2; for (let i = 1; i < 7 && ok; i++) { const X = p.x + S(a) * i * 2, Z = p.z + C(a) * i * 2; if (abs(W.ground(X, Z, p.y + 3) - p.y) > 1.8 || W.raw(X, Z) < W.waterLevel(X, Z)) ok = false; } if (!ok) continue; this.nz = this.c.yobu('boss_nz', x, z, a + PI); if (this.nz) this.nz.arena = { x: p.x, z: p.z, w: 30, l: 30, y: p.y, abs: 1 }; return; } }
  /** 灯台を倒した土地の、残りの物を地図へ */
  akasu(r) { const { S: Sv, YM, h9, W } = this.c, M = Sv.mi ??= {}; let n = 0; for (const s of W.sites) if (s.region === r && YM().CHI.has(s.kind)) { const k = h9(s.id); if (!M[k]) { M[k] = 2; n++; } } return n; }
}
