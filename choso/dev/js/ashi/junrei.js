// 葦、沼の手前の斜面から聴罪院の上まで（docs/105 の 14 の下ごしらえ、docs/95 §11）：灯を提げた裸足の巡礼が、間を置いて、同じ道を聴罪院へ歩く
//  暗い崖の下で、道がどこか分からない人の目印になる。前にも後ろにも、いつも一つか二つ、動く灯が見える。誰も主人公に構わない。戻って来る者は居ない
//  列は一本。道のりを三つに分け、それぞれの拠点が、その中に居る者だけを受け持つ（境では、同じ所で受け渡す）
import { Ba, site } from '../michikusa4.js';
import { LAMP } from '../moves_life.js';
import { shiranu, okoru, hito } from '../shio/itonami.js';
import { fuseru } from '../shio/akari.js';
const { hypot: H, atan2 } = Math;
const MICHI = [[-1980, 1055], [-1991, 1055], [-2007, 1055], [-2023, 1055], [-2039, 1055], [-2052, 1047], [-2063, 1036], [-2079, 1035], [-2092, 1027], [-2106, 1023], [-2119, 1015], [-2132, 1007], [-2147, 1005], [-2161, 1000], [-2175, 995], [-2189, 990], [-2200, 979], [-2212, 967], [-2223, 956], [-2225, 941], [-2220, 926], [-2217, 911], [-2209, 897], [-2202, 881], [-2193, 870], [-2180, 860], [-2169, 849], [-2157, 837], [-2153, 823], [-2149, 806], [-2143.65, 791.7], [-2141.6, 791.9], [-2134, 787], [-2122, 786], [-2109, 785]], MON = 30; /* 葦の門の前（docs/106 の mon）：腰の鈴を外して、門の口の左の柱に結ぶ所（外から見ると、逆光の横姿になる）。それから門を抜けて、奥へ。戻る者は居ない */
const NAGA = []; { let d = 0; MICHI.forEach((p, i) => { if (i) d += H(p[0] - MICHI[i - 1][0], p[1] - MICHI[i - 1][1]); NAGA.push(d); }); }
/** 門に鈴を結ぶ所作と品は、人の目の審査が済むまで 0（docs/105 の決まり）。検査は globalThis.MON9 = 1 */
const DASU = globalThis.MON9 ?? 0;
const TOMARU = DASU ? 9 : 0; /* 鈴を結んでいる間（歩いた道のりに直した長さ。.84m/秒で 10.7 秒） */
const ZEN = NAGA.at(-1) + TOMARU, HAYASA = .84, AIDA = 34, MIGI = -1.9 /* 道の右へ寄って歩く：後ろを行く人の体に隠れない */; // 道のり全部・歩く速さ・前の人との間（m）
/** 道のり s の所：[x, z, 向き] */
const tokoro = s => { s = s < NAGA[MON] ? s : Math.max(NAGA[MON], s - TOMARU); let i = 0; while (i < NAGA.length - 2 && NAGA[i + 1] < s) i++; const [a, b] = [MICHI[i], MICHI[i + 1]], k = (s - NAGA[i]) / (NAGA[i + 1] - NAGA[i]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(b[0] - a[0], b[1] - a[1])]; };
const KU = [0, .34, .67, 1].map(k => k * ZEN), NIN = Math.ceil((KU[1] - KU[0]) / AIDA) + 1, AKA = { stand: LAMP, free: 0, *plan() { for (;;) yield { w: 5 }; } };
const KITE = [{ yosooi: 'junrei' }, { yosooi: 'junrei_naga', sc: 1.10 }, { yosooi: 'junrei' }, { yosooi: 'junrei_oi', sc: .90 }]; // 裸足、口を布で縛る。三つの背格好（docs/80）
const sasa = s => s > NAGA[MON] && s < NAGA[MON] + TOMARU, monN = s => DASU * Math.max(0, 1 - Math.max(0, NAGA[MON] - 4 - s, s - NAGA[MON] - TOMARU - 12) / 4); // 結んでいる間・門の近く（0〜1）
/** 巡礼の歩み：道の上の所へ、床に沿って運ぶ。足の拍は全員で同じ */
export const aruku9 = (c, f, x, z, a, T, tomari = 0) => { const W = c.W, g = W.ground(x, z, f.pos.y + 1.2); f.pos.x = x; f.pos.z = z; f.pos.y += (g - f.pos.y) * .35; const d = a - f.face; f.face += Math.atan2(Math.sin(d), Math.cos(d)) * .12; f.vx = f.vz = 0; f.w = 0; f.path = [[x, z]]; f.pi = 0; f.home.x = x; f.home.z = z; if (f.J) { f.J.at = f.J.home = [x, z, a]; f.home_ = 0; } if (tomari) { f.sus = .4; f.gaze = null; return; } if (f.cn !== 'jr_aru') f.play('jr_aru', .25); f.sus = .4; f.gaze = null; f.t = (T % 1.2 + 1.2) % 1.2; };
const kumi = q => { const s0 = KU[q], s1 = KU[q + 1], [cx, cz] = tokoro((s0 + s1) / 2); return class Junrei extends Ba {
  constructor(m) { super(m, 'junrei' + q, cx, cz, 175); }
  static site() { const S0 = site('junrei' + q, cx, cz, 40, 2, 'ashi', Array.from({ length: NIN }, (_, i) => { const [x, z, a] = tokoro(Math.min(s1 - 1, s0 + i * AIDA)); return hito(x - cx, z - cz, a, 'mk_junrei', { k: 'keep', at: [x - cx, z - cz, a] }, { prop: 'lantern', ...KITE[(i + q) % 4] }); })); if (DASU && q === 2) S0.items = [{ id: 'ashi_mon_suzu', kind: 'charm', stat: 'st', name: '舌を切った鈴', text: '振っても鳴らない。舌は、結んだ糸ごと切ってある。', x: -2125.5 - cx, z: 780.6 - cz }]; /* 舟で渡った人には会えない、陸の道の一つ */ return S0; }
  go(dt, p, L) {
    const c = this.c, W = c.W, M = L.filter(f => !f.dead); if (!M.length) return; this.d9 = 1; const T = this.m.jr9?.() ?? c.T; /* 息を止める葦原（iki.js）の間は、列の時計ごと止まる */
    for (const f of M) if (f.hp < f.max && !f.ika9) { /* 打たれた者と、15m 以内の者だけが怒る */ const E = M.filter(q => !q.ika9 && !q.kie9 && H(q.pos.x - f.pos.x, q.pos.z - f.pos.z) < 15); for (const q of E) q.ika9 = 1; okoru(c, E, p); }
    const owari = c.S.slain?.includes('boss_ashi_orusu'), base = T * HAYASA, k0 = Math.ceil((s0 - base) / AIDA), use = new Set(); /* いま、この区切りに居る番号 k（道のり base + k × 間） */ const K = []; for (let k = k0; base + k * AIDA < s1; k++) { if (k !== this.m.nuke9) K.push(k); /* 手に取られた者の所は、空いたまま進む */ } const aki = [];
    for (const f of M) { if (f.ika9) continue; if (K.includes(f.jn9) && !use.has(f.jn9)) use.add(f.jn9); else aki.push(f); }
    for (const k of K) if (!use.has(k)) { const f = aki.pop(); if (!f) break; use.add(k); f.jn9 = k; const [x, z, a] = tokoro(base + k * AIDA); f.pos.set(x, W.ground(x, z, W.raw(x, z) + 2), z); f.face = a; f.kie9 = 0; f.hid = 0; f.body.root.visible = true; if (f.cape) f.cape.m.visible = true; }
    for (const f of aki) { f.kie9 = 1; f.jn9 = undefined; f.hid = 1; f.body.root.visible = false; if (f.cape) f.cape.m.visible = false; if (c.lock === f) c.hodoku9?.(); shiranu(c, f); }
    for (const f of M) { if (f.ika9 || f.kie9 || f === this.m.iki9) continue; shiranu(c, f); const J = f.J; if (J && J.K !== AKA) { J.K = AKA; J.stand = LAMP; f.st = LAMP; } if (f.hang && f.ak9 !== f.hang.m) { f.ak9 = f.hang.m; f.gl9 = f.hang.m.children.find(q => q.isSprite); if (f.gl9) { f.gl9.material = f.gl9.material.clone(); f.gl9.material.fog = false; f.gl9.material.opacity = 1; } } if (f.gl9) { /* 遠くからも見える灯：画の中の大きさを、離れても保つ（120m まで） */ const l = c.R.cam.position.distanceTo(f.pos), u = Math.max(0, 1 - Math.max(0, l - 95) / 45); f.gl9.scale.setScalar(Math.max(1.15, l * .062) * u + .01); f.gl9.material.color.setRGB(2.4, 1.05, .30); }
      const s = base + f.jn9 * AIDA, [x, z, a] = tokoro(s); if (owari) { /* 主を討った後：歩くのをやめ、膝をついて灯を置く */ const n = fuseru(f.kind); if (n && f.cn !== n) f.play(n, .3); f.sus = .4; if (f.c && f.cn === n) f.t += dt; continue; }
      const d = H(f.pos.x - x, f.pos.z - z); if (d > 6 && H(f.pos.x - p.x, f.pos.z - p.z) > 26) { f.pos.set(x, W.ground(x, z, W.raw(x, z) + 2), z); f.face = a; } { /* 立っている人の脇へ、少しだけ避ける */ const e = H(x - p.x, z - p.z) < 3.4 ? 1.35 * ((p.x - x) * Math.cos(a) - (p.z - z) * Math.sin(a) > 0 ? -1 : 1) : 0, y9 = (MIGI + (e > 0 ? -MIGI * .4 : e)) * (1 - monN(s)); f.yk9 = (f.yk9 ?? MIGI) + (y9 - (f.yk9 ?? MIGI)) * Math.min(1, dt * 1.8); if (sasa(s) && Math.abs(f.yk9) < .5) { /* 舌を抜いた自分の鈴を、門へ納める */ aruku9(c, f, x, z, -2.57, 0, 1); if (f.cn !== 'jr_sasa') f.play('jr_sasa', .5); f.t = (s - NAGA[MON]) / HAYASA; } else aruku9(c, f, x + Math.cos(a) * f.yk9, z - Math.sin(a) * f.yk9, a, T); } }
  }
  modoru() { }
}; };
export const JU = Object.fromEntries([0, 1, 2].map(q => { const K = kumi(q); K.nokoru = 1; return ['junrei' + q, K]; }));
