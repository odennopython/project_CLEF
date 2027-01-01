// 争い（docs/57）：違う群れどうしが戦っている所に、行き合う。待って残りを取る・割って入る・素通りする、は遊び手が決める
//  仕組み：敵の頭は「遊び手（P）」を狙うように書いてある。争う者の頭を動かす間だけ、P を争う相手に差し替える（game.js の kawari）。種類ごとの頭は一つも書き換えない
//  決まり：遊び手に斬られた者と、間近で見つけた者は、遊び手へ向く。相手が居なくなれば、いつもの暮らしへ戻る
const { hypot: H, sin, cos, abs, random } = Math;
const HA = { axe: 1, spear: 1, elite: 1, knight: 1, reedknight: 1, netter: 1, hammerer: 1, chamberknight: 1, harpooner: 1, crabhelm: 1, hound: 2, frostwolf: 2, saltcrab: 2, slagcrab: 2, lanternhound: 2, gutterbeast: 2, cindergoat: 2, icehusk: 3, nagare: 3 }; // 待ち伏せる種（灰の者・塩の像・泥）は、自分からは攻めないので入れない
const KAO = { ...HA, ashghoul: 3, saltstatue: 3, ashi_doro: 3 };
const KAZU = { knight: 1, elite: 2, reedknight: 2, hammerer: 2, chamberknight: 1, crabhelm: 2, nagare: 2, saltstatue: 2, netter: 2, harpooner: 2, gutterbeast: 2, slagcrab: 2 };
const ha = f => HA[f.def?.k] ?? HA[f.kind]; // 仕事の道具で戦う者は、体の種類が「住人」になっている
const h01 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
export class Arasoi {
  constructor(c) { this.c = c; this.t = 0; this.sumi = new Set(); this.shi = []; this.kazu = 0; this.taosareta = 0; }
  /** この者が今、遊び手でなく狙っている相手 */
  teki(f) { const o = f.teki8; return o && !f.aggro && !o.dead && o.hp > 0 && !this.c.P.dead ? o : null; }
  // 争う相手の刃が当たった
  utsu(o, dm, ps, from, me) {
    if (o.dead || o.hp <= 0) return 0; const { c } = this, d = H(o.pos.x - me.pos.x, o.pos.z - me.pos.z), k = d < 46 ? 1 : .3; let h = { dm: o.max * (ps >= 50 ? .17 : .11) * k, /* 十回ほど当たれば倒れる。敵の体力は遊び手の刃に合わせて増やしてあるので、敵の刃の数字のままでは終わらない */ ps: ps * .7 }; o.hp -= h.dm; o.poise = (o.poise ?? 30) - h.ps; o.pzT = c.T;
    if (d < 46) { const p = o.body.wp('chest', o.pos.clone()); c.ichor(p, o.pos.clone().sub(from).setY(.2).normalize(), 8); c.A.play?.(o.metal ? 'impact/metal_straight' : 'impact/flesh_straight', { p, dB: -2, ref: 7, max: 70, pri: 3 }); }
    if (o.hp <= 0) { o.hp = .01; o.hoka = 1; this.shi.push(o); } else if (o.poise <= 0) { o.poise = o.pz; if (!o.boss && !o.chief) o.play('s_hurt'); } return 1;
  }
  tick(dt) {
    const { c } = this; while (this.shi.length) { const o = this.shi.pop(); if (!o.dead) { this.taosareta++; c.killFoe(o); } }
    if ((this.t -= dt) > 0) return; this.t = .35; const { P, foes } = c, near = f => H(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
    const L = foes.filter(f => !f.dead && !f.boss && !f.chief && !f.who && !f.hid && !f.under && ha(f) && near(f) < 72); for (const f of L) if (f.kim9 && !f.te9 && near(f) < 48) { f.te9 = f.kim9; f.kim9 = 0; } /* 決まった所の争い（shima/naoshi.js）：端末の段によらず、来た人の前で始まる */ const te = L.some(f => f.te9);
    /* 後ろから（shima/naoshi.js の ato）：通り過ぎるまで動かない。背を向けた人へ、唸ってから追う（打つまで 1.3 秒は置く） */ for (const f of foes) { if (!f.ato9 || f.dead) continue; const n = near(f), a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - P.face, ura = abs(Math.atan2(sin(a), cos(a))) > 1.9; if (f.hp < f.max || n < 2.2 || ura && n < 15 && n > 3.5 && abs(f.pos.y - P.pos.y) < 5) { f.ato9 = 0; f.yT9 = 0; f.aggro = 1; f.cd = Math.max(f.cd ?? 0, 1.3); c.A?.growl?.(1.1, .5, { p: f.pos }); } else if (n < 60) { f.yT9 = c.T + .8; f.aggro = 0; if (f.sus > .1) f.sus = .1; } }
    for (const f of L) { if (!te) { f.teki8 = null; continue; } if (f.aggro) { f.teki8 = null; continue; } const n = near(f); if (n < 6.5 && abs(f.pos.y - P.pos.y) < 4 && random() < (n < 3.5 ? .5 : .14) && !P.dead && c.mieru(f)) { f.aggro = 1; f.teki8 = null; continue; }
      let b = null, bd = 27; for (const o of L) if (o !== f && (o.te9 || f.te9) && o.te9 !== f.te9 && abs(o.pos.y - f.pos.y) < 5) { const d = H(o.pos.x - f.pos.x, o.pos.z - f.pos.z) - (o === f.teki8 ? 2.5 : 0) + (o.teki8 && o.teki8 !== f ? 1.5 : 0); if (d < bd) { bd = d; b = o; } } if (b && !f.teki8 && !b.teki8) b.teki8 = f; f.teki8 = b; }
    if (c.karui()) this.mawari(near);
  }
  // 近づいて来た拠点のうち、決まった所へ、別の群れが攻め込んでいる
  mawari() {
    const { c } = this, { P, W, live, foes } = c; if (W.region?.(P.pos.x, P.pos.z) === 6 && P.pos.z > -2590 && !c.S?.slain?.includes('boss_oldrek')) return; /* 始まりの島：最初の主を倒すまでは、一人ずつ会わせる */ if (foes.length > 44 || foes.some(f => f.te9 && !f.dead)) return;
    const S = W.sites9 ?? W.sites; for (let i = 0; i < S.length; i++) { const s = S[i], d = H(s.x - P.pos.x, s.z - P.pos.z); if (d > 74 || d < 26 || this.sumi.has(s.id)) continue; if (this._mawari1(s)) return; }
  }
  _mawari1(s) { // 拠点を一つ調べる（輪の中で閉包を作らない）
    { const { c } = this, { W, live } = c, L = live.get(s.id); if (!L || !s.foes?.length || s.arena || s.start || s.kind === 'npc' || s.kind === 'bell') return; const A = L.filter(f => !f.dead && ha(f) && !f.who && !f.boss && !f.chief); if (A.length < 2) return; this.sumi.add(s.id); if (h01(s.id + 'arasoi') > .34 || A.some(f => f.aggro) || W.bells.some(b => H(b.x - s.x, b.z - s.z) < 30)) return;
      const m = A.reduce((q, f) => [q[0] + f.pos.x / A.length, q[1] + f.pos.z / A.length], [0, 0]); if (this.semeru(m[0], m[1], ha(A[0]), Math.min(4, Math.max(2, A.length)), s.level ?? 1)) return 1; }
  }
  /** さすらいの群れが、別の群れと行き合っている */
  tsui(s, k, L) { if (!HA[k]) return; if (this.semeru(s.x, s.z, HA[k], L.length, s.level)) for (const f of L) f.te9 = s.id; }
  /** (x,z) に居る群れへ、別の群れを差し向ける */
  semeru(x, z, h0, n, lv) {
    const { c } = this, { P, W, live } = c, K = []; for (const s of W.sites) if (H(s.x - x, s.z - z) < 280) for (const f of s.foes ?? []) if (HA[f.k] && HA[f.k] !== h0 && c.aru(f.k)) K.push(f.k); if (!K.length) for (const k of h0 === 1 ? ['hound', 'frostwolf', 'icehusk'] : ['axe', 'spear', 'elite']) if (c.aru(k)) K.push(k); if (!K.length) return 0;
    const U = [...new Set(K)], k = U[random() * U.length | 0], q = Math.min(n, KAZU[k] ?? 4), a0 = Math.atan2(P.pos.x - x, P.pos.z - z);
    for (let i = 0; i < 16; i++) { const a = a0 + (i % 2 ? 1 : -1) * (1.2 + random() * 1.2), r = 9 + random() * 6, px = x + sin(a) * r, pz = z + cos(a) * r, y = W.raw(px, pz); if (abs(y - W.raw(x, z)) > 3.5 || y < W.waterLevel(px, pz) + .3 || H(px - P.pos.x, pz - P.pos.z) < 20 || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => abs(W.raw(px + u, pz + v) - y) > 1.7)) continue;
      const id = 'arasoi:' + ++this.kazu, L = [], s = { id, x: px, z: pz, r: 8, level: lv, foes: [] }; live.set(id, L); for (let j = 0; j < q; j++) { const e = { k, x: (j - (q - 1) / 2) * 1.8, z: random() * 2, a: Math.atan2(x - px, z - pz) }; s.foes.push(e); c.oku(s, e, j, L); } if (!L.length) { live.delete(id); return 0; } for (const f of L) { f.te9 = id; f.sasu = 1; } c.nokosu(id); return 1; } return 0;
  }
}
// ---- 顔ぶれ：斧と槍の兵が、世界の敵の半分を占めていた。同じ土地で、すでに近くに暮らしている種へ、三人に一人を入れ替える（新しい種は呼ばないので、読む物は増えない） ----
export function kaobure(sites) {
  const G = new Map(), C = 160, ky = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C); for (const s of sites) for (const f of s.foes ?? []) if (KAO[f.k] && f.k !== 'axe' && f.k !== 'spear' && f.k !== 'elite' && f.y === undefined && !f.tide && !f.when && !f.who) { const k = ky(s.x, s.z); (G.get(k) ?? G.set(k, new Set()).get(k)).add(f.k); }
  let n = 0; for (const s of sites) { if (s.start || s.arena || s.region === 'shima' || !s.foes) continue; let U = null; s.foes.forEach((d, i) => { if (d.k !== 'axe' && d.k !== 'spear' || d.who || d.named || d.when || d.tide || d.y !== undefined || d.path || d.sc > 1.3 || d.own) return; const u = h01(s.id + i + 'kao'); if (u > .36) return; if (!U) { U = []; const a = Math.floor(s.x / C), b = Math.floor(s.z / C); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) for (const k of G.get(a + p + ',' + (b + q)) ?? []) if (!U.includes(k)) U.push(k); U.sort(); } if (!U.length) return; d.k = U[h01(s.id + 'kao') * Math.min(U.length, 3) | 0]; n++; }); } return n;
}
