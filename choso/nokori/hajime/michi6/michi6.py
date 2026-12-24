# 導きの六つ目：①道の焼きが、升の途中の崖を「急な坂」と見て、12m の壁を登らせていた → 登る高さ・落ちる高さを 1m ずつ測った物で焼き直した michi.bin ②光の先が家や木の向こうに出て、まっすぐ歩くと壁に当たった → 見通せて歩ける点だけを指し、塞がれていれば脇へ寄った点を指す：python3 michi6.py <choso>　（michi5 の後に。二度当てても同じ）
import sys, os, shutil
C = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); p = C + '/game/js/michishirube.js'; s = open(p).read(); q = C + '/game/js/game.js'; t = open(q).read(); mae = 'mitoshi' in s
def r(a, b, n):
    global s
    if mae: return
    if s.count(a) != 1: sys.exit(f'当たらない（{s.count(a)}）：{n}。何も書いていない')
    s = s.replace(a, b)
r("if (Math.abs(u * Z - w * X) / l > 5) ok = 0;", "if (Math.abs(u * Z - w * X) / l > 3) ok = 0;", '角の切り方')
r(": saki8(b.P, p); let kane", ": mitoshi(W, b.P, p); let kane", '指す点')
r("export function michishirube(G, p) {", """// 光の先が、家・塀・木・崖の向こうなら、手前の点へ。それも塞がれていれば、道の脇へ 3〜9m 寄った点へ（壁へ向かって歩かせない）。どこも駄目なら、道の次の升（登る所）
const fuchi = (W, p, q) => { const l = Math.hypot(q[0] - p.x, q[1] - p.z) || 1, u = (q[0] - p.x) / l, w = (q[1] - p.z) / l, h0 = W.raw(p.x, p.z), h1 = W.raw(q[0], q[1]), ue = Math.max(h0, h1) + 2.5, sita = Math.min(h0, h1) - 4; for (let d = 2; d < Math.min(l, 40); d += 2) { const x = p.x + u * d, z = p.z + w * d, h = W.raw(x, z); if (h > ue || h < sita || W.waterLevel(x, z) - h > 1.05 || W.raw(x + u * 2, z + w * 2) - h > 1.6 || h - W.raw(x - w * 1.6, z + u * 1.6) > 3.6 || h - W.raw(x + w * 1.6, z - u * 1.6) > 3.6) return true; } return false; }; /* 歩く筋のすぐ脇が穴や崖の縁か、筋の途中に山・谷や、登る坂や、泳ぐ深さの水が在るか */
const mitoshi = (W, P, p) => { const f = saki8(P, p), ok = q => yokeru(W, p, { x: q[0], z: q[1] }) && !fuchi(W, p, q); if (ok(f)) return f; const m = Math.min(P.length - 1, 4); for (let i = Math.min(m, Math.max(0, P.indexOf(f))); i >= 0; i--) if (Math.hypot(P[i][0] - p.x, P[i][1] - p.z) > 5 && ok(P[i])) return P[i]; for (const o of [3, -3, 6, -6, 9, -9]) for (let i = Math.min(m, 2); i >= 0; i--) { const a = P[i], b = P[i + 1] ?? P[i - 1]; if (!b) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [a[0] - (b[1] - a[1]) / l * o, a[1] + (b[0] - a[0]) / l * o]; const s = P[i + 1] ?? P[i]; if (Math.hypot(q[0] - p.x, q[1] - p.z) > 4 && ok(q) && yokeru(W, { x: q[0], z: q[1] }, { x: s[0], z: s[1] })) { q.tsugi = i + 1; return q; } /* 寄った先から、次の点が見える時だけ */ } if (P.a0 && Math.hypot(P.a0[0] - p.x, P.a0[1] - p.z) > 2.5 && Math.hypot(P[0][0] - p.x, P[0][1] - p.z) > Math.hypot(P[0][0] - P.a0[0], P[0][1] - P.a0[1]) + 1 && ok(P.a0)) return P.a0; /* 足場より手前に居る時だけ、足場へ戻す */ return P[P.length > 1 && Math.hypot(P[0][0] - p.x, P[0][1] - p.z) < 4 ? 1 : 0]; };
export function michishirube(G, p) {""", '見通し')
r("Math.hypot(b.g.x - p.x, b.g.z - p.z) < 30 || !b.P.length ? [b.g.x, b.g.z] :", "uro(b.g, W, p) ?? (sue(b.g, W, p, b.P.length) ??", 'ウロの手前')
r("O[k * T + i] = v === 0 ? O[(k - 1) * T + i] : v === 1 ? (i % M ? O[k * T + i - 1] : 8) : v - 2; } return O; };", "O[k * T + i] = v === 0 ? O[(k - 1) * T + i] : v === 1 ? (i % M ? O[k * T + i - 1] : 8) : v - 2; } AS = b[3] ? b.subarray(o, o + T) : null; return O; };", '足場を読む')
r("let i = Math.max(0, Math.min(M - 1, Math.round((x + 2555) / 10))), j = Math.max(0, Math.min(M - 1, Math.round((z + 2555) / 10))); for", "let [i, j, a0] = hajimari(x, z, y); P.a0 = a0; for", '始まりの升')
r("const walk = (g, x, z) =>", """const KD = new Map(), kaneD = (g, k) => { const n = g.id + g.name + k.id + HI; let d = KD.get(n); if (d === undefined) KD.set(n, d = walk(g, k.x, k.z, k.y)?.d ?? 1e9); return d; }; // 鐘から主までの道のり。一度測れば変わらない
const ashi = (i, j) => { const n = (AS?.[j * M + i] || 13) - 1; return [i * 10 - 2555 + (n % 5 - 2) * 2, j * 10 - 2555 + ((n / 5 | 0) - 2) * 2]; }; // 升の足場：縁や壁から離れた平らな点
// 始まりの升：真下の升でなく、いま立っている高さに足場が在る、いちばん近い升（崖の際では、真下の升の足場が 25m 下に在る）
const hajimari = (x, z, y) => { const I = Math.max(1, Math.min(M - 2, Math.round((x + 2555) / 10))), J = Math.max(1, Math.min(M - 2, Math.round((z + 2555) / 10))); let b = null, m = 1e9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const a = ashi(I + u, J + v), e = Math.hypot(a[0] - x, a[1] - z) + (y === undefined ? 0 : 2.5 * Math.max(0, Math.abs(WW.raw(a[0], a[1]) - y) - 1.5)) + (F[2 * T + (J + v) * M + I + u] > 7 ? 5 : 0); if (e < m) { m = e; b = [I + u, J + v, a]; } } return b; };
const walk = (g, x, z, y) =>""", '足場')
r("const X = i * 10 - 2555, Z = j * 10 - 2555; d +=", "const [X, Z] = ashi(i, j); d +=", '足場の点')
r("const w = walk(g, p.x, p.z);", "const w = walk(g, p.x, p.z, p.y);", '高さを渡す')
r("(walk(b.g, k.x, k.z)?.d ?? 1e9)", "kaneD(b.g, k)", '鐘の高さを渡す')
r("if (Math.hypot(g.x - X, g.z - Z) < 25) break;", "if (Math.hypot(g.x - X, g.z - Z) < 8) break;", '道の終わり')
r("mitoshi(W, b.P, p); let kane", "mitoshi(W, b.P, p)); let kane", 'ウロの手前の括弧')
r("export function michishirube(G, p) {", """// 底荷の番 ウロ：主の居る甲板は、引き潮の間は 31m 下の底に在り、まっすぐ行くと落ちて死ぬ。棚の小鐘を打って船を浮かべ、もう一度打って、沈み始めた甲板に乗って降りる（design/regions/sake.json の作り）
const uro = (g, W, p) => { if (g.id !== 'sake_tei' || Math.hypot(p.x - 164, p.z + 640) > 60) return null; const hi = W.kOf(W.tideTo) > .5, deck = Math.abs(p.x - 164) < 15 && p.z < -638 && p.z > -673; if (p.y < -20 && !deck) return null; if (deck) return p.y < -20 || !hi ? [g.x, g.z] : [162, -628]; return Math.hypot(p.x - 162, p.z + 632) < 22 ? (!hi && (W.mk ?? 0) > .7 ? [164, -646] : [162, -627]) : null; };
export function michishirube(G, p) {""", 'ウロ')
# 水鏡の二人は、潮が満ちた時だけ立つ。引き潮のまま庭へ導くと、主の居ない庭に着いて終わっていた。庭の手前の鐘を先に指す
r("'最後の鐘', '始まりの船'], M = 512", "'最後の鐘', '始まりの船', 'oto_mizuban'], M = 512", '行き先')
r("let F = null, on = 0;", "let F = null, on = 0, HI = 0, AS = null, WW = null; /* AS 升の中の足場 */ const MIZUBAN = [-130, 188]; /* 水盤の鐘：水鏡の二人は、潮が満ちた時だけ立つ */", '潮')
r("const k = IDS.indexOf(g.id === 'owari' ? g.name : g.id), P = [];", "const k = IDS.indexOf(g.id === 'owari' ? g.name : g.id === 'oto_naien' && !HI ? 'oto_mizuban' : g.id), P = [];", '引き潮の行き先')
r("if (!F) return null;\n", "if (!F) return null; WW = W; HI = W.kOf(W.tideTo) > .5;\n", '潮を見る')
r("if (m && all.includes(m.g) && Math.hypot(m.x - p.x, m.z - p.z) < 6) return m.o;", "if (m && m.hi === HI && all.includes(m.g) && Math.hypot(m.x - p.x, m.z - p.z) < 6 && !(m.o.via && Math.hypot(m.o.via[0] - p.x, m.o.via[1] - p.z) < 3)) return m.o; /* 指した点に着いたら、すぐ次を指す */", '覚え')
r("G.mi = { g: b.g, x: k && e < 14 ? 1e9 : p.x, z: p.z, o }; return o;", """const utsu = b.g.id === 'oto_naien' ? !HI && Math.hypot(p.x - MIZUBAN[0], p.z - MIZUBAN[1]) < 16 : b.g.id === 'sake_tei' && o.via[1] === -627 && Math.hypot(p.x - 162, p.z + 627) < 16;
  if (utsu) { const i = b.g.id === 'oto_naien' ? 0 : HI ? 2 : 1; if (G.itta !== i && G.koe?.(KOE[i], i === 2)) G.itta = i; } /* 主に会うために潮を動かす所では、一度だけ言葉で言う */
  o.utsu = utsu; G.mi = { g: b.g, hi: HI, x: k && e < 14 || utsu || b.g.id === 'sake_tei' && p.z < -560 ? 1e9 : p.x, z: p.z, o }; return o;""", '言葉')
r("export function michishirube(G, p) {", "// 道の終わり：まっすぐ見えて歩けるなら、行き先そのもの\nconst sue = (g, W, p, n) => { const [x, z] = g.id === 'oto_naien' && !HI ? MIZUBAN : [g.x, g.z], d = Math.hypot(x - p.x, z - p.z); return !n || d < 9 || d < 30 && yokeru(W, p, { x, z }) ? [x, z] : null; };\nconst KOE = ['水鏡の二人は、潮が満ちた時だけ立つ', '主は船の上。小鐘を打つと、船が上がる', '船が上がったら、もう一度打って乗る'];\nexport function michishirube(G, p) {", '言葉の表')
r("const [b, t] = near(p); return b <= MURA ? null : saki(p, b, t, -1); };", "const [b, t] = near(p); if (b <= MURA) return null; const q = mid(b, t); return Math.hypot(q[0] - p.x, q[1] - p.z) > 14 ? null : saki(p, b, t, -1); }; /* 石段から離れた山腹の人を、頂へ登らせない */", '石段を下りる')
r("kane = W.bells.find(k => { const e = Math.hypot(k.x - p.x, k.z - p.z);", "kane = W.bells.find(k => { const f = k.x - u, h = k.z - w; if (f * f + h * h > 12100) return false; const e = Math.hypot(k.x - p.x, k.z - p.z);", '鐘を探す手間')
r("  // 光は、次の点（十歩より先）へ。", """  // いま辿っている道から 8m 以内に居る間は、その道を続ける（升が替わるたびに選び直すと、二つの道の間で行ったり来たりさせてしまう）
  if (m?.g === b.g && m.hi === HI && m.P?.length) { const Q = [m.P.a0, ...m.P].slice(0, 14); let k = -1, d = 8; for (let i = 0; i < Q.length - 1; i++) { const u = Q[i + 1][0] - Q[i][0], w = Q[i + 1][1] - Q[i][1], f = Math.max(0, Math.min(1, ((p.x - Q[i][0]) * u + (p.z - Q[i][1]) * w) / (u * u + w * w || 1))), e = Math.hypot(p.x - Q[i][0] - u * f, p.z - Q[i][1] - w * f), h = W.raw(Q[i][0], Q[i][1]) * (1 - f) + W.raw(Q[i + 1][0], Q[i + 1][1]) * f; if (e < d && Math.abs(h - (p.y ?? h)) < 7) { d = e; k = i; } } if (k >= 0) { const R = m.P.slice(k); R.a0 = Q[k]; b.P = R; } if (m.tsugi?.length && Math.hypot(m.o.via[0] - p.x, m.o.via[1] - p.z) < 3.2) { b.P = m.tsugi; b.P.a0 = m.o.via; } /* 脇へ寄った点に着いたら、そこから見える次の点へ */ }\n  while (b.P.length > 1 && Math.hypot(b.P[0][0] - p.x, b.P[0][1] - p.z) < 3) { const R = b.P.slice(1); R.a0 = b.P[0]; b.P = R; }
  // 光は、次の点（十歩より先）へ。""", '道を続ける')
r("G.mi = { g: b.g, hi: HI,", "G.mi = { g: b.g, P: b.P, tsugi: !k && v.tsugi ? b.P.slice(v.tsugi) : null, hi: HI,", '道を覚える')
a = "GD = new Guide(W, R.scene, R.time, S);"; c = a + " GD.koe = (s, kotae) => (kotae ? T > tipT : aki(1)) && calmNow() ? (tip(s, 5), 1) : 0; /* kotae：鐘を打った返事 */ /* 導きの言葉（michishirube.js の KOE） */"
if c not in t:
    if t.count(a) != 1: sys.exit('当たらない：game.js の Guide。何も書いていない')
    t = t.replace(a, c)
b = C + '/game/assets/world/michi.bin'; shutil.copy(H + '/michi.bin', b + '.t'); os.replace(b + '.t', b); open(p + '.t', 'w').write(s); os.replace(p + '.t', p); open(q + '.t', 'w').write(t); os.replace(q + '.t', q); print('当てた', C)
