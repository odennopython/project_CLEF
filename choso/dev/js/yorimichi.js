import { seki9, soro, semai } from './hako.js';
// 寄り道（docs/56）：決まりは二つだけ。①敵の居る所を片付ければ、まだ持っていない物が手に入る ②高台に着けば、周りの行き先が地図に載る
//  受ける・報告する・選ぶ、は無い。印も数も、遊び手が覚える事も増やさない
import { DATA, S as AS } from './arms.js';
import { GAITOU } from './gaitou.js';
import { IWA_NOMI } from './iwamono.js';
import { Michikusa } from './michikusa.js';
const H = Math.hypot, OF = new Set(['camp', 'dungeon', 'legacy', 'field', 'secret', 'boss']), CHI = new Set(['camp', 'dungeon', 'legacy', 'secret', 'boss', 'vista', 'kibutsu']), MIH = 620;
export const h01 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export class Yorimichi {
  constructor(c) { this.c = c; this.t = 0; this.now = null; }
  get CHI() { return CHI; }
  get S() { return this.c.S; }
  teki(s) { const { ok } = this.c; const L = []; s.foes.forEach((d, i) => { if (!d.gone9 && !d.who && !d.k.startsWith('boss') && ok(s, d)) L.push(i); }); return L; }
  // ほかの敵や日の光に倒され、まだ起き上がっていない者
  hokaN(s) { const D = this.c.downed, H9 = this.hoka9; if (!H9?.size) return () => false; for (const k of H9) if (!D?.has(k)) H9.delete(k); return i => H9.has(s.id + '#' + i); }
  nokori(s) { const k = this.S.ko?.[this.c.h9(s.id)] ?? 0; const h = this.hokaN(s); return this.teki(s).filter(i => !(k & 1 << i % 30) && !h(i)).length; }
  sumi(s) { return !!this.S.yori?.[this.c.h9(s.id)]; }
  // 何が手に入るか。まだ持っていない物から、その土地と段に合う順に
  // 近くに見えている別の品と、同じ物は選ばない（yaku：所 → 選んだ物）
  erabu(s, kind) { const Y = this.yaku ??= new Map(); Y.delete(s.id); const g = this.erabu9(s, kind, new Set(Y.values())); if (g[0] === 'w' || g[0] === 'y' || g[0] === 'c') { Y.set(s.id, g[1]); if (Y.size > 60) Y.delete(Y.keys().next().value); } return g; }
  erabu9(s, kind, yk) {
    const u = h01(s.id + kind), lv = s.level ?? 1, own = new Set([...AS.own, ...AS.charmOwn, ...(AS.yOwn ?? [])]), fell = new Set(Object.values(this.S.fell ?? {}).map(q => q[1]?.[1])), nai = i => !IWA_NOMI.has(i) && !own.has(i) && !fell.has(i) && !yk.has(i), r = s.region, by = (L, f) => L.map(x => [f(x) + h01(s.id + x.id) * 1.6, x]).sort((a, b) => a[0] - b[0])[0]?.[1];
    const w = by(Object.values(DATA.weapon).filter(w => w.yori && nai(w.id)), w => Math.abs((w.tier ?? 1) - lv) * 2 + (w.region === r ? 0 : 1.2)), y = by(Object.entries(GAITOU).filter(([i]) => i !== 'hyouchaku_g' && !GAITOU[i].yo && nai(i)).map(([id, g]) => ({ id, ...g })), g => g.r === r ? 0 : 2), ch = by(Object.values(DATA.charm).filter(c => nai(c.id)), c => c.region === r ? 0 : 1);
    const P = kind === 'nushi' || kind === 'dungeon' || kind === 'legacy' ? [['w', .52], ['y', .70], ['c', .82], ['f', 1]] : kind === 'kane' ? [['w', .40], ['y', .72], ['c', 1]] : kind === 'camp' || kind === 'boss' ? [['w', .22], ['y', .30], ['c', .42], ['f', .68], ['hp', .84], ['st', 1]] : kind === 'takami' ? [['w', .30], ['y', .44], ['c', .60], ['f', .72], ['hp', .80], ['st', .88], ['stone', 1]] : kind === 'kibutsu' ? [['w', .16], ['y', .24], ['c', .36], ['f', .50], ['hp', .57], ['st', .64], ['stone', 1]] : [['c', .10], ['w', .16], ['f', .42], ['hp', .62], ['st', .82], ['stone', 1]];
    let k = P.find(q => u < q[1])[0]; if (k === 'w' && !w) k = 'y'; if (k === 'y' && !y) k = 'c'; if (k === 'c' && !ch) k = w ? 'w' : 'f'; if (k === 'f' && (+this.S.flask || 0) >= 50) k = 'hp';
    return k === 'w' ? ['w', w.id] : k === 'y' ? ['y', y.id] : k === 'c' ? ['c', ch.id] : k === 'f' ? ['f', 1] : k === 'stone' ? ['stone', 2] : [k, 1];
  }
  /** 近づいた拠点に箱を据える。敵の残る間は封をしておく */
  hakoban() { const { P, W, S } = this.c; for (const s of this.c.chika()) { if (!OF.has(s.kind) || s.hk9 === 0) continue; const d = H(P.pos.x - s.x, P.pos.z - s.z); if (d > 85 || !soro(W, s.x, s.z, 32)) continue; seki9(W, s, 'yori'); let n9 = 0; for (const i of s.items ?? []) if (i.oki && i.x === undefined) { const p = seki9(W, s, 'oki' + n9++); i.oki = 0; if (p) { this.sueru(i, s, p); } else { const b = s.foes?.find(q => /^boss/.test(q.k)), a = h01(s.id) * 6.28; i.x = b ? b.x + Math.sin(a) * 6.5 : 0; i.z = b ? b.z + Math.cos(a) * 6.5 : 0; /* 主の体に箱が重ならないように */ } } const n = this.teki(s).length, k = this.c.h9(s.id), id = 'yori_' + k; s.hk9 = 0; if (n < 2 || S.got.includes(id) || S.fell?.[id] || (s.items ?? []).some(i => i.id === id)) continue; const p = seki9(W, s, 'yori'); if (!p) continue; const i = { id, kind: 'weapon', gear: this.erabu(s, s.kind), name: '', hako: 1, fu: this.sumi(s) ? 0 : 1 }; this.sueru(i, s, p); (s.items ??= []).push(i); } }
  sueru(i, s, p) { i.x = p[0] - s.x; i.z = p[1] - s.z; i.y = p[2] - this.c.W.raw(s.x, s.z); i.a = p[3]; }
  /** 主人公のそばで、脇を通れる所。向く先から順に探す。どこも狭ければ、すぐ前（箱の当たりは gear.js が切る） */
  mae() { const { P, W } = this.c, o = P.pos; for (const r of [1.8, 2.6, 3.6]) for (const b of [.6, -.6, 1.2, -1.2, 0, 1.9, -1.9, 2.6, -2.6]) { const x = o.x + Math.sin(P.face + b) * r, z = o.z + Math.cos(P.face + b) * r, y = W.ground(x, z, o.y + .5); if (Math.abs(y - o.y) < .8 && (W.waterLevel?.(x, z) ?? -99) < y + .2 && !semai(W, x, y, z)) return { x, y, z }; } return { x: o.x + Math.sin(P.face) * 1.6, y: o.y, z: o.z + Math.cos(P.face) * 1.6 }; }
  oku(s, p, g, id) { const W = this.c.W, y = W.ground(p.x, p.z, p.y + 1), d = { id, kind: 'weapon', gear: g, name: '', x: p.x - s.x, z: p.z - s.z, y: y - W.raw(s.x, s.z) }; (s.items ??= []).push(d); (this.S.fell ??= {})[id] = [s.id, g, '', d.x, d.z, d.y]; }
  /** 制圧は、主人公が最後の一人を倒した時だけ。主人公でない者に倒された敵は、残りには数えないが、それだけでは片付いた事にしない */
  taoshita(f) { const s = f.site; if (f.hoka) { if (f.key) (this.hoka9 ??= new Set()).add(f.key); return; } if (!s || !OF.has(s.kind) || f.sasu || this.sumi(s)) return; const n = this.teki(s).length; if (n < 2 || this.nokori(s)) return; const S = this.S, k = this.c.h9(s.id); (S.yori ??= {})[k] = 1; (S.mi ??= {})[k] = 1; this.now = { s, p: f.pos.clone(), t: 1.5 }; }
  /** 天空の都の鐘に、初めて触れた時の褒美：まだ持っていない物を一つ、鐘のそばに置く */
  kane(b) { const id = 'kane_' + this.c.h9(b.id), S = this.S; if (S.got.includes(id) || S.fell?.[id]) return; const s = this.c.W.sites.filter(s => (b.region ? s.x !== undefined && s.kind !== 'soko' && !/^(tk_|iwa9_|sora9_)/.test(s.id) : /^tk_[sn]_/.test(s.id)) && !s.boss).sort((a, c) => H(a.x - b.x, a.z - b.z) - H(c.x - b.x, c.z - b.z))[0]; if (!s) return; this.oku(s, b.p ?? this.mae(), this.erabu({ id: b.id, level: b.level ?? 5, region: b.region ?? 'tenkuu' }, 'kane'), id); }
  // 主の落とす物：石だけだった小さな主も、必ず新しい物を持つ
  nushi(f) { return this.erabu(f.site ?? { id: f.bid, level: 1, region: 'shima' }, 'nushi'); }
  tick(dt) {
    (this.MK ??= new Michikusa(Object.create(this.c, { kane: { value: b => this.kane(b) } }))).tick(dt); // 長い道の途中で起きる事
    const { P, W, A, S } = this.c, q = this.now; if (q && (q.t -= dt) < 0) { this.now = null; const hk = (q.s.items ?? []).find(i => i.id === 'yori_' + this.c.h9(q.s.id)); if (hk) { hk.fu = 0; this.c.save(); this.c.tip('制圧\n宝箱の開放', 3); A.kachi?.(); A.clang?.(.4); this.c.vib?.(24); return; } let p = q.p; if (H(p.x - P.pos.x, p.z - P.pos.z) > 30 || (W.waterLevel?.(p.x, p.z) ?? -99) > W.ground(p.x, p.z, p.y + 1) + .3 || Math.abs(W.ground(p.x, p.z, p.y + 1) - p.y) > 2) p = this.mae(); this.oku(q.s, p, this.erabu(q.s, q.s.kind), 'yori_' + this.c.h9(q.s.id)); this.c.save(); this.c.tip('制圧', 2.4); A.kachi?.(); this.c.vib?.(24); }
    if ((this.t -= dt) > 0) return; this.t = .7; this.hakoban(); const M = S.mi ??= {}; let nu = 0;
    for (const s of this.c.chika()) { if (!CHI.has(s.kind)) continue; const d = H(P.pos.x - s.x, P.pos.z - s.z); if (d > (s.r ?? 20) + 22) continue; const k = this.c.h9(s.id); if (M[k]) continue; if (s.kind === 'vista') { if (d > (s.r ?? 10) + 6 || P.gl || P.inAir || s.zou && !(P.pos.y > W.raw(s.x, s.z) - 3 && this.c.zouOk())) continue; let n = 0; for (const o of W.sites) if (CHI.has(o.kind) && o !== s && H(o.x - s.x, o.z - s.z) < MIH) { const j = this.c.h9(o.id); if (!M[j]) { M[j] = 2; n++; } } M[k] = 1; nu = 1; if (n) { this.c.tip(`見えた場所　${n}か所を地図に記録`, 3.2); A.kachi?.(1); } } else { M[k] = 1; nu = 1; } }
    if (nu) this.c.save();
  }
  // 地図に載せる印：[拠点, 片付いたか]
  chizu() { const M = this.S.mi ?? {}, L = []; for (const s of this.c.W.sites) if (CHI.has(s.kind) && M[this.c.h9(s.id)]) L.push([s, s.kind === 'vista' ? M[this.c.h9(s.id)] === 1 : this.sumi(s) || s.kt && this.S.got.includes(s.id + '_m') || s.boss && this.S.slain.includes(s.boss.k) || s.kind === 'boss' && s.foes?.some(f => /^boss_/.test(f.k) && this.S.slain.includes(f.k)) /* 大聖堂の司教：倒しても、赤い冠のままだった */]); return L; }
}
