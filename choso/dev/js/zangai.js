// 地上に落ちた空守（docs/82）：天空の都から落ちて、壊れ、錆び、苔むし、塩と砂に埋もれた巨人兵。64 か所
//  土地の形で姿が決まる。崖の裾では背を預けて座り込み、野では伏せ、尾根では遠くを向いたまま止まり、水ぎわでは手だけが出ている
//  近づいた所だけ形を読み、離れたら手放す。当たりは近い間だけ置く
import { THREE } from './engine.js';
import { ZAN as OKU } from './zangai_oku.js';
import { ZAN as KATA, zangai } from './tenkuu/kami_sora.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI } = Math, TOOI = 270, h01 = (a, b) => { const s = S(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
const FU = { shio: 1, ashi: 2, oto: 2, kuro: 1, sake: 2, shimo: 3 };
const HAU = new Set([4, 5, 14, 16, 25, 27, 36, 38, 48, 50, 56, 57]); // まだ動く者：伏せて眠り、日の当たる所で近づくと芯に灯が入る（tk_soramori_hau）
// 立ったまま眠る、壊れた空守（tk_soramori_kowa）：まわり 9m の高低 1.7m まで・壁まで 5m・20m 走れる所を、細かい地面で測って選んだ 15 か所。37・49・59 は、主な道の真ん中に居たので、道から 18〜23m の脇へ移した（te/noke.js、docs/119 §15）。[番号]: [ずらす x, z]。都の完全体ほどの力は出ないが、強い
const KOWA = { 1: [-2.8, 29.6], 3: [-22.2, 12.8], 15: [-3.2, 2.8], 17: [4, -6.9], 23: [0, 30], 26: [6.9, -4], 35: [6.2, 10.7], 37: [13.2, -14.2], 39: [-4, -6.9], 44: [-6.2, -10.7], 47: [-12.4, 0], 49: [41.6, 10], 58: [5.1, 6.8], 59: [1.6, -30.6], 28: [0, 0] };
const NUSHI = { gake: ['suwari', 'suwari', 'hanshin'], no: ['utsubuse', 'hanshin', 'suwari', 'utsubuse'], one: ['suwari', 'te'], mizu: ['te', 'ude_naga', 'hanshin'] }, SOE = { gake: ['yama', 'ude_mijika', 'wa'], no: ['ashi', 'yama', 'ude_naga', 'shin'], one: ['yama', 'shin', 'ude_mijika'], mizu: ['wa', 'ude_mijika', 'yama'] };
export const narabe11 = W => OKU.forEach(([, x, z, , region, level], i) => W.sites.push({ id: 'zan' + i, kind: 'kakure', kt: 'zan', x, z, r: 8, level: min(5, level + 1), region, foes: KOWA[i] ? [{ k: 'tk_soramori_kowa', x: KOWA[i][0], z: KOWA[i][1], a: i * 1.7, ...(i === 44 && { neru: 1 }) }] : HAU.has(i) ? [{ k: 'tk_soramori_hau', x: 0, z: 0, a: i * 1.7 }] : [], items: [], life: [], doors: [] }));
export class Zangai {
  constructor(c) { this.c = c; c.S.zan ??= {}; this.t = 0; this.on = new Map(); this.job = 0; this.s = OKU.map((_, i) => c.W.sites.find(s => s.id === 'zan' + i)); }
  // 一か所に置く物：[形, x, z, 向き]。主な一つと、その周りの欠け
  _kumi(i) {
    const [t, x0, z0, a, , ] = OKU[i], [ox, oz] = KOWA[i] ?? [0, 0], x = x0 + ox, z = z0 + oz, { W } = this.c, u = n => h01(i * 7.13 + n, n * 3.7), N = NUSHI[t], L = [[N[u(1) * N.length | 0], x, z, t === 'gake' ? a + PI + (u(2) - .5) * .5 : t === 'one' ? a + (u(2) - .5) : u(2) * 6.283]], G = SOE[t], n = 2 + (u(3) * 3 | 0);
    for (let k = 0, q = 0; k < n && q < 14; q++) { const b = u(10 + q) * 6.283, d = 10 + u(30 + q) * 13, X = x + S(b) * d, Z = z + C(b) * d, y = W.raw(X, Z); if (y < W.waterLevel(X, Z) - (t === 'mizu' ? 1.6 : -.2) || [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([e, f]) => abs(W.raw(X + e, Z + f) - y) > .9) || L.some(p => H(p[1] - X, p[2] - Z) < 7) || W.grid?.at(X, Z)?.c.some(c => H(c.x - X, c.z - Z) < (c.r ?? min(c.w ?? 1, c.l ?? 1)) + 1.4)) continue; L.push([G[k % G.length], X, Z, u(50 + q) * 6.283]); k++; } return L;
  }
  async _oku(i) {
    const { W } = this.c, o = { m: [], k: [] }; this.on.set(i, o); this.job++; try { const oo = OKU[i][0] === 'mizu' ? 2.6 : h01(i, 2.2) < .36 ? 3.4 : 1.9; /* 三つに一つは、いま動いている者よりずっと大きい、古い型 */ let n9 = 0; for (const [k, x, z, a] of this._kumi(i)) { if (!n9 && (HAU.has(i) || KOWA[i])) { n9++; continue; } const sc = n9++ ? min(2.3, oo) * (.75 + .5 * h01(n9, i)) : oo;  const m = await zangai(k, FU[OKU[i][4]] ?? 2); if (o.nai) return; const c = C(a), sn = S(a), B = KATA[k].box; let y = W.raw(x, z); for (const [bx, bz, bw, bl] of B) for (const [e, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = (bx + e * bw * .7) * sc, Z = (bz + f * bl * .7) * sc; y = min(y, W.raw(x + X * c + Z * sn, z - X * sn + Z * c) + .14 * sc); }
      y = max(y, W.raw(x, z) - .75 * sc); /* 尾根では、端が谷に掛かっても、谷底まで沈めない */ m.position.set(x, y, z); m.rotation.y = a; m.scale.setScalar(sc); m.matrixAutoUpdate = false; m.updateMatrix(); W.scene.add(m); o.m.push(m); for (const [bx, bz, bw, bl, bh] of B) { const X = bx * sc, Z = bz * sc, q = { x: x + X * c + Z * sn, z: z - X * sn + Z * c, c, s: sn, w: bw * .9 * sc, l: bl * .9 * sc, top: y + bh * .94 * sc, bot: y - 2, off: false }; q.R2 = (H(q.w, q.l) + 2) ** 2; W.dyn.push(q); o.k.push(q); } } } catch (e) { if (!this.ng) { this.ng = 1; console.error('残骸', e); } } finally { this.job--; }
  }
  _kesu(i) { const { W } = this.c, o = this.on.get(i); o.nai = 1; for (const m of o.m) { m.removeFromParent(); if (m.isInstancedMesh) m.dispose(); } for (const q of o.k) { const n = W.dyn.indexOf(q); if (n >= 0) W.dyn.splice(n, 1); } this.on.delete(i); }
  tick(dt) {
    if ((this.t -= dt) > 0) return; this.t = .45; const { W, ctx, S: Sv, YM, save } = this.c, p = ctx.P.pos; if (p.z < -2590) { for (const i of [...this.on.keys()]) this._kesu(i); return; }
    for (let i = 0; i < OKU.length; i++) { const [, x, z] = OKU[i], d = H(x - p.x, z - p.z), on = this.on.has(i); if (on && d > TOOI + 45) this._kesu(i); else if (!on && d < TOOI && this.job < 1 && W.loaded?.(x, z) !== false) this._oku(i);
      if (d < 130 && h01(i, 9.1) < .45 && !this.s[i].items.length && !Sv.got.includes('zan' + i + '_m') && YM()) { const a = h01(i, 4) * 6.283, s = this.s[i]; let q = [0, 0]; for (const r of [9, 10.5, 12, 7.5]) for (let k = 0; k < 8; k++) { const X = S(a + k * .785) * r, Z = C(a + k * .785) * r; if (!q[0] && W.raw(x + X, z + Z) > W.waterLevel(x + X, z + Z) + .1 && abs(W.raw(x + X, z + Z) - W.raw(x, z)) < 1.6) q = [X, Z]; } s.items = [{ id: 'zan' + i + '_m', kind: 'weapon', gear: YM().erabu(s, 'kibutsu'), name: '', x: q[0], z: q[1] }]; this.c.yobi(); }
      if (d < 17 && !Sv.zan[i]) { Sv.zan[i] = 1; save(); const n = Object.keys(Sv.zan).length; if (n === 1) this.c.tip('', 4); } }
  }
  get kazu() { return [Object.keys(this.c.S.zan).length, OKU.length]; }
}
