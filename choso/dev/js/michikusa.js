// 地上の長い道の途中で起きる事（docs/99 の「地上」）。どちらも一度だけ。説明の文は出さない
//  Kawauso  葦、鐘 kane_67 の西。獺が箱を抱えて道の先へ逃げる。離されると振り返って待つ。打てば箱を落とす。逃げ切っても、箱は巣穴の口につかえて残る
//  Kettou   溺れ都。市の者が輪を作って見物する中で、騎士と一対一。見物を打つと、みな敵になる。輪を出れば騎士は元の所へ戻る
import { hakoKata } from './tenkuu/hashiru.js';
import { Akari, kumikae } from './shio/akari.js'; // 塩：灯が人を探す
import { IT, herasu, kako } from './shio/itonami.js'; // 塩の営み
import { JU } from './ashi/junrei.js';
import { NU } from './ashi/numa.js';
import { HG } from './shima/higata.js';
import { HJ } from './shima/hiki.js';
import { OK } from './shima/okuri.js';
import { IK } from './ashi/iki.js';
import { RP } from './ashi/rappa.js';
import { RT } from './shio/retsu.js';
import { AS } from './ashi/michi.js'; // 葦への道
import { soko } from './nodo/soko.js';
import { Kiri } from './nodo/kiri.js'; // 裂け目の底
import { BA4 as BA40 } from './michikusa4.js'; // 塩・灰・喉・雪
const BA4 = { ...BA40, ...IT, kiri: Kiri, ...AS, ...JU, ...NU, ...RT, ...IK, ...HJ, ...HG, ...OK, ...RP };
const { hypot: H, atan2, min, max, abs, sin: S, cos: C, PI } = Math;
const muku = (f, x, z, k) => { const a = atan2(x - f.pos.x, z - f.pos.z) - f.face; f.face += atan2(S(a), C(a)) * min(1, k); };
const MICHI = [[-1921, 1013], [-1939, 1022], [-1959, 1033], [-1979, 1044], [-1997, 1053]], WA = [-412, 327, 6]; // 獺の道（鐘の側から）・見物の輪 [x, z, 半径]
const site = (id, x, z, r, level, region, foes) => ({ id, kind: 'soko', x, z, r, level, region, doors: [], life: [], items: [], foes });
const OKI = {
  ashi: () => site('mk_ashi', ...MICHI[0], 30, 2, 'ashi', [{ k: 'ashi_kawauso', x: 0, z: 0, a: 1, koto: 'mk_hako' }, { k: 'ashi_kawauso', x: 1.9, z: 1.2, a: -2, koto: 'mk_nakama' }, { k: 'ashi_kawauso', x: -.6, z: 2.3, a: 3, koto: 'mk_nakama' }]),
  oto: () => site('mk_oto', WA[0], WA[1], 24, 3, 'oto', [{ k: 'knight', x: 0, z: -.5, a: .3, koto: 'mk_kishi' }, ...['resident', 'beggar', 'resident', 'taxman', 'resident', 'beggar'].map((k, i) => { const a = .9 + i * .87; return { k, x: +(S(a) * WA[2]).toFixed(2), z: +(C(a) * WA[2]).toFixed(2), a: a + PI, koto: 'mk_kenbutsu' }; })]),
};
export class Michikusa {
  constructor(c) { this.c = c; this.m = {}; }
  get s() { return this.c.S.mk9 ??= {}; }
  /** 済んでいない場面の拠点だけを足す。済んだ物は、離れた時に外す */
  oku() { const W = this.c.W; kumikae(W); herasu(W); kako(W); soko(W); { /* 石畳の右、木枠の下で地面の色に溶けていた者（docs/95 §11）を、道の左手へ */ const s = W.sites.find(s => s.id === 'ashi_dote'), d = s?.foes?.[5]; if (d?.k === 'hs_minomusha' && !s.kk9) { s.kk9 = 1; d.x = -1323 - s.x; d.z = 1190.5 - s.z; d.a = 1.9; } } { /* 葦の野営地の口：道の右手の、攻撃と跳ぶ釦の陰にしゃがんでいた者を、道の先の左手へ（docs/95-meate §6） */ const s = W.sites.find(s => s.id === 'ashi_tanishi_no_utage'), d = s?.foes?.[0]; if (d?.k === 'reedknight' && !s.kk9) { s.kk9 = 1; d.x = -1877 - s.x; d.z = 1001 - s.z; d.a = 1.8; d.path = [[d.x, d.z], [d.x + 4, d.z + 2.5], [d.x + 1, d.z + 5]]; /* 立ったままだと案山子に見える */ } } for (const k in BA4) if ((!this.s[k] || BA4[k].nokoru) && !W.sites.some(s => s.id === 'mk_' + k)) { BA4[k].kumikae?.(W); const q = BA4[k].site(); if (q) W.sites.push(q); } for (const k in OKI) if (!this.s[k] && !W.sites.some(s => s.id === 'mk_' + k)) W.sites.push(OKI[k]()); }
  hazusu(k) { const W = this.c.W, i = W.sites.findIndex(s => s.id === 'mk_' + k); if (i < 0) return; this.c.nemu9?.('mk_' + k); W.sites.splice(i, 1); }
  tick(dt) {
    const p = this.c.P.pos; if (p.z < -2590) { this.AK?.sute(); this.B?.shiomachi?.yameru(); this.B?.kiri?.kosa(0); return; } if (!this.ok) { this.ok = 1; this.oku(); }
    for (const k in BA4) (this.B ??= {})[k] ??= new BA4[k](this); for (const k in this.B) this.B[k].tick(dt, p); (this.AK ??= new Akari(this)).tick(dt, p);
    if (H(p.x - MICHI[2][0], p.z - MICHI[2][1]) < 170) this.kawauso(dt, p); else if (this.K) this.owaru(); if (H(p.x - WA[0], p.z - WA[1]) < 120) this.kettou(dt, p);
  }
  foes(id) { return this.c.foes.filter(f => f.site?.id === id); }
  // ---- 獺
  kawauso(dt, p) {
    const c = this.c, T = c.T; let K = this.K;
    if (!K) { if (this.mogu) { const f = this.mogu; if (c.foes.includes(f)) { f.yT9 = T + .5; f.aggro = 0; f.hid = 1; f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; f.back = 0; f.body.root.visible = false; } else this.mogu = null; } /* 潜った獺：離れて片づくまで、何もしない */ if (this.s.ashi) { if (H(p.x - MICHI[4][0], p.z - MICHI[4][1]) > 70) this.hazusu('ashi'); return; } const L = this.foes('mk_ashi').filter(f => !f.dead), f = L.find(f => f.def.koto === 'mk_hako'); if (!f?.body?.root?.visible) return; K = this.K = { f, L: L.filter(q => q !== f), d9: 0, i: 1, t: 0, hp: f.hp }; this.hako(1); }
    const f = K.f; K.t += dt; if (!f.dead && !c.foes.includes(f)) return this.owaru(); this.motsu(f); if (f.dead || f.hp < K.hp) { this.otosu(f); if (K.d9 < 3) { K.d9 = 3; if (!f.dead) f.yT9 = 0; } }
    for (const q of K.L) if (!q.dead) { if (K.d9 && !q.mknige) { q.mknige = 1; const a = atan2(q.pos.x - p.x, q.pos.z - p.z) + (q === K.L[0] ? .8 : -.8); q.home = { ...q.home, x: q.pos.x + S(a) * 14, z: q.pos.z + C(a) * 14 }; q.back = 1; } if (q.hp >= q.max && (!K.d9 || K.t < 6)) { q.yT9 = T + .4; q.aggro = 0; } }
    if (K.d9 === 3) { if (f.dead || K.t > 8) this.sumi('ashi'); return; }
    f.yT9 = T + .4; f.aggro = 0; const l = H(f.pos.x - p.x, f.pos.z - p.z);
    if (K.d9 === 0) { if (l < 15 && !c.P.dead && (l < 8 || (c.mieru9?.(f) ?? 1))) { K.d9 = 1; K.t = 0; c.A.play?.('impact/flesh_straight', { p: f.pos.clone(), dB: -10, ref: 6, max: 40, r: 1.7 }); } return; }
    if (K.d9 === 1) { const [x, z] = MICHI[K.i], d = H(f.pos.x - x, f.pos.z - z); /* 近いほど必死に、離すと振り返って待つ。走る主人公（毎秒 5.2m）より、わずかに遅い */ const v = l > 17 ? 0 : l > 10 ? 3.4 : 4.9;
      if (!v) { muku(f, p.x, p.z, dt * 6); f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; } else { f.path = [[x, z]]; f.pi = 0; f.back = 0; muku(f, x, z, dt * 9); const u = max(0, v - 1.1 * Math.sqrt(f.sc)) * dt; c.W.move(f.pos, (x - f.pos.x) / (d || 1) * u, (z - f.pos.z) / (d || 1) * u, f.r); f.w = 1; f.vz = v; }
      if (d < 1.8 && ++K.i >= MICHI.length) { K.d9 = 2; K.t = 0; } if (K.t > 70) { K.d9 = 2; K.t = 0; } return; }
    /* 巣穴：体だけ潜って、箱はつかえる */ f.path = [[f.pos.x, f.pos.z]]; f.pi = 0; const q = min(1, K.t / .7); K.sc ??= f.body.root.scale.x; if (K.t > .25) this.otosu(f); f.body.root.scale.setScalar(max(.01, K.sc * (1 - q))); if (q >= 1) { f.hid = 1; f.body.root.visible = false; if (f.cape) f.cape.m.visible = false; if (c.lock === f) c.hodoku9?.(); if (K.t > 1.2) { this.mogu = f; this.sumi('ashi'); } }
  }
  hako(v) { if (!this.mo) { this.mo = hakoKata(); this.c.R.scene.add(this.mo); } this.mo.visible = !!v; }
  motsu(f) { const m = this.mo; if (!m?.visible || f.dead) return; m.position.set(f.pos.x + S(f.face) * .5 * f.sc, f.pos.y + .75 * f.sc, f.pos.z + C(f.face) * .5 * f.sc); m.rotation.set(0, f.face, .10 * S(this.c.T * 12)); m.scale.setScalar(.8); }
  otosu(f) { if (!this.mo?.visible) return; this.mo.visible = false; this.c.kane({ id: 'mk_ashi', x: f.pos.x, z: f.pos.z, region: 'ashi', level: 2, p: { x: f.pos.x, y: f.pos.y, z: f.pos.z } }); }
  owaru() { if (this.mo) this.mo.visible = false; this.K = null; }
  sumi(k) { this.s[k] = 1; this.c.save?.(); if (k === 'ashi') this.owaru(); }
  // ---- 一騎打ち
  kettou(dt, p) {
    const c = this.c, T = c.T, L = this.foes('mk_oto'); if (!L.length) return; const f = L.find(f => f.def.koto === 'mk_kishi'), K = L.filter(q => q !== f && !q.dead), l = H(p.x - WA[0], p.z - WA[1]);
    if (this.s.oto) { for (const q of K) if (q.hp >= q.max && !this.ran) { q.yT9 = T + .5; q.aggro = 0; if (!q.mkkaeru) { q.mkkaeru = 1; const a = atan2(q.pos.x - WA[0], q.pos.z - WA[1]); q.path = [[q.pos.x + S(a) * 9, q.pos.z + C(a) * 9]]; q.pi = 0; } } if (l > 70) this.hazusu('oto'); return; }
    if (!f) return; if (!this.ran && K.some(q => q.hp < q.max)) { this.ran = 1; for (const q of K) { q.yT9 = 0; q.aggro = 1; q.cd = .4 + Math.random() * 1.5; } }
    if (!this.ran) for (const q of K) { q.yT9 = T + .5; q.aggro = 0; const w = this.ta ? p : f.pos; muku(q, w.x, w.z, dt * 2.5); }
    if (f.dead) { this.ta = 0; this.s.oto = 1; c.save?.(); c.kane({ id: 'mk_oto', x: f.pos.x, z: f.pos.z, region: 'oto', level: 3, p: { x: f.pos.x, y: f.pos.y, z: f.pos.z } }); return; }
    if (!this.ta) { if (f.hp < f.max || l < WA[2] - .5 && !c.P.dead && abs(p.y - f.pos.y) < 3) { this.ta = 1; f.yT9 = 0; f.aggro = 1; f.cd = .9; c.A.clang?.(.9); } else { f.yT9 = T + .5; f.aggro = 0; if (l < 24) muku(f, p.x, p.z, dt * 3); } }
    else if (l > 22 || c.P.dead) { this.ta = 0; f.aggro = 0; f.back = 1; this.ran = 0; }
  }
}
