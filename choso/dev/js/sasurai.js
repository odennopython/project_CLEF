// さすらい：敵の途切れた所へ来る群れ（オーナー、2026-12-27「敵も少ない気がするよ」。測ると、道のりの半分は、敵が一体も画に入っていなかった）
//  置いてある敵には触らない。見える敵が居ない時間が続いた時だけ、行く手の見えない所に、その土地の者を一〜四人置く。横切って行く群れと、こちらへ来る群れがある
//  重くしないための決まり：その場でもう読み終えている種だけ、同時に七人まで、離れたら消す。鐘のそば・主の所・屋根の下・登りと滑空の間は来ない
const { hypot: H, sin, cos, abs, random } = Math, KUMI = { axe: 4, spear: 3, elite: 2, hound: 4, archer: 2, knight: 1, reedknight: 2, ashghoul: 4, icehusk: 3, frostwolf: 4, netter: 2, hammerer: 1, hs_shiokaki: 3, hs_karamochi: 2, hs_moriuchi: 2, hs_ashigakure: 3, hs_mizusao: 2, hs_minomusha: 1, hs_konoe: 3, hs_hatamochi: 1, hs_souken: 3, hs_roban: 1, hs_haimaki: 2, hs_yakigama: 2, hs_kagite: 2, hs_ishikatsugi: 1, hs_kagefumi: 3, hs_hyouzuchi: 1, hs_tsuraraya: 3, hs_yukikaki: 2 };
export const SZ = { q: 0, mat: 4, n: 0, L: [], t: 0, kazu: 0 };
export function sasurai(dt, C) {
  if (globalThis.HITORI || (SZ.t += dt) < .5) return; /* HITORI：決まった敵だけで試す検査（honpen_rig.mjs） */ const st = SZ.t; SZ.t = 0; const { P, W, T, live } = C, near = f => H(f.pos.x - P.pos.x, f.pos.z - P.pos.z);
  for (const g of [...SZ.L]) { const L = live.get(g.id); if (!L) { SZ.L.splice(SZ.L.indexOf(g), 1); continue; } const iki = L.filter(f => !f.dead); if (iki.length ? iki.every(f => near(f) > 95) : L.every(f => f.dt > 9)) { C.nemuru(g.id); SZ.L.splice(SZ.L.indexOf(g), 1); continue; }
    if (T > g.tk) { g.tk = T + 5; for (const f of iki) if (!f.aggro && !f.back) { const a = P.face + (random() - .5) * 1.6, d = 6 + random() * 14, x = P.pos.x + sin(a) * d, z = P.pos.z + cos(a) * d; if (W.raw(x, z) > W.waterLevel(x, z) + .3) { f.home.set(x, W.ground(x, z, f.pos.y + 2), z); f.back = 1; } } } }
  const go = C.yoi(0); /* 端末の強さでは変えない。読み終えた種だけ、同時に七人までなので軽い */ if (!go || W.hama9?.(P.pos.x, P.pos.z)) { SZ.q = Math.min(SZ.q, SZ.mat * .5); return; } if (C.foes.some(f => !f.dead && !f.hid && near(f) < 34 && abs(f.pos.y - P.pos.y) < 16 && (f.aggro && near(f) < 30 || C.mieru(f)))) { SZ.q = 0; return; }
  if ((P.sp ?? 0) > 4) SZ.q += st; if (SZ.q < SZ.mat || SZ.L.reduce((n, g) => n + (live.get(g.id)?.filter(f => !f.dead).length ?? 0), 0) > 3) return; SZ.q = SZ.mat - 1; // 置けなければ、2秒後にまた探す
  // 誰が来るか：近くの拠点に居る種から。まだ読んでいない種は、次のために読んでおく
  const S = [], K = []; let lv = 1, bd = 1e9; for (const s of W.sites) { const d = H(s.x - P.pos.x, s.z - P.pos.z); if (d > 260) continue; if (s.arena && d < 70) return; S.push([d, s]); if (s.foes?.length && d < bd) { bd = d; lv = s.level ?? 1; } } for (const [d, s] of S) for (const f of s.foes ?? []) if (KUMI[f.k]) { if (C.aru(f.k)) K.push(f.k); } if (!K.length) return;
  const k = K[random() * K.length | 0], n = Math.max(1, KUMI[k] - (random() < .4 ? 1 : 0)), mv = P.ma ?? P.face, cam = C.cam;
  for (let i = 0; i < 24; i++) { const a = mv + (random() - .5) * (i < 9 ? 1.7 : 3.4), d = i < 12 ? 24 + random() * 20 : 61 + random() * 5, x = P.pos.x + sin(a) * d, z = P.pos.z + cos(a) * d, y = W.raw(x, z); if (abs(y - P.pos.y) > 16 || y < W.waterLevel(x, z) + .3 || [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([u, v]) => abs(W.raw(x + u, z + v) - y) > 1.7) || W.bells.some(b => H(b.x - x, b.z - z) < 22)) continue;
    if (d < 60 && !C.kakure(x, y, z)) continue; // 目の前には湧かない：物の陰か、画の外だけ
    const id = 'sasurai:' + ++SZ.n, L = [], s = { id, x, z, r: 8, level: lv, foes: [] }; live.set(id, L); const kuru = random() < .4, hx = P.pos.x + sin(mv) * 13, hz = P.pos.z + cos(mv) * 13;
    for (let j = 0; j < n; j++) { const e = { k: j && k === 'axe' && random() < .4 && C.aru('spear') ? 'spear' : k, x: (j - (n - 1) / 2) * 1.9 + random() * .5, z: random() * 2.4, a: Math.atan2(hx - x, hz - z) }; s.foes.push(e); C.oku(s, e, j, L); }
    if (!L.length) { live.delete(id); return; } for (const f of L) { f.sasu = 1; f.home.set(hx + (random() - .5) * 5, W.ground(hx, hz, P.pos.y + 2), hz + (random() - .5) * 5); f.back = 1; if (kuru) { f.home.set(P.pos.x, P.pos.y, P.pos.z); f.back = 0; f.aggro = 1; } } SZ.L.push({ id, tk: T + 6 }); if (!kuru && random() < .3) C.tsui?.(s, k, L); SZ.q = 0; SZ.mat = 3 + random() * 5; SZ.kazu++; return; }
}
// 組：一人で立っている名の無い兵や獣を、二〜三人組にする（拠点が起きる時に一度だけ。どこを増やすかは、いつも同じ）。人（who）・主・潮で出る者・高い所の者・鐘のそばは、そのまま
const SOU = { spear: 'axe', axe: 'spear' };
export function kumi(s, W) { // 端末の強さでは変えない。前は、落ちにくい構えが二段より深い端末（オーナーの端末は三段）で増やさず、地上の敵が 3,341 体（二割六分）少なかった。重さは、一度に動かす数（seki.js の waku）で守る
  if (globalThis.HITORI || s.kumi || !s.foes?.length || s.arena || s.start) return; s.kumi = 1; const F = s.foes, n0 = F.length; if (n0 > 3 || W.bells.some(b => H(b.x - s.x, b.z - s.z) < 24)) return; let h = 7; for (const c of s.id) h = (h * 31 + c.charCodeAt(0)) % 2147483647; const rn = () => (h = h * 16807 % 2147483647) / 2147483647; rn();
  let near = 0; for (const o of W.sites) if (o !== s && o.foes?.length && H(o.x - s.x, o.z - s.z) < 26) near += o.foes.length; if (near + n0 > 5) return;
  for (let i = 0; i < n0; i++) { const d = F[i]; if (!KUMI[d.k] || KUMI[d.k] < 2 || d.who || d.named || d.when || d.tide || d.y !== undefined || d.path || d.sc > 1.3) continue; const m = Math.min(KUMI[d.k] - 1, rn() < .25 ? 0 : rn() < .6 ? 1 : 2); if (F.length + m > 5) return;
    for (let j = 0, t = 0; j < m && t < 14; t++) { const a = rn() * 6.283, r = 1.7 + rn() * 1.8, x = d.x + sin(a) * r, z = d.z + cos(a) * r, y0 = W.raw(s.x + d.x, s.z + d.z), y = W.raw(s.x + x, s.z + z); if (abs(y - y0) > .8 || y < W.waterLevel(s.x + x, s.z + z) + .25 || W.grid?.at(s.x + x, s.z + z)?.c.some(c => H(c.x - s.x - x, c.z - s.z - z) < (c.r ?? Math.max(c.w, c.l)) + .6)) continue; F.push({ k: rn() < .35 ? SOU[d.k] ?? d.k : d.k, x, z, a: (d.a ?? 0) + (rn() - .5) * 1.2, masi: 1 }); j++; } }
}
