// 道しるべ（docs/30 §4 の導きの中身）。「主の居る方」でなく「次に歩く所」を指す
//  始まりの島に居て、司教がまだ居る間：島の道だけ。船の出口 → 浜の鐘 → 村 → 頂の鐘 → 大聖堂。六つの地の光の筋も、この間は消して大聖堂の一本だけにする
//  そのほか：tools/yaku_michi2.mjs が焼いた「歩ける道」（assets/world/michi.bin）を辿り、海や崖でなく、途中の鐘を順に指す。主は、直線でなく道のりがいちばん近い者
export const SHIMA = [[-1168.9, 2196.8, 1.3], [-1152, 2193.5, 1.6], [-1146, 2194, 1.7], [-1141.5, 2192.5, 2.2], [-1137, 2190, 2.7], [-1133, 2186, 3.3], [-1136, 2176, 4.6], [-1148, 2173, 6], [-1153.5, 2168.5, 7.2], [-1153, 2166, 7.7], [-1151, 2160.5, 9.4], [-1142, 2160, 10.2], [-1147, 2150.5, 7.6], [-1147, 2110, 0.5], [-1148, 2073, 1], [-1152, 2053, 1.7], [-1156, 2030, 3.7], [-1160, 2016, 6.4], [-1163, 2002, 11.8], [-1161.5, 1996.5, 13.5], [-1158.5, 1992.5, 14.8], [-1158, 1984, 18.5], [-1146.5, 1980, 18.5], [-1138.1, 1978.9, 18.9], [-1138.1, 1969.6, 23.4], [-1136.6, 1967.3, 23.9], [-1136.4, 1962.5, 26.8], [-1137.5, 1962.2, 27], [-1137.4, 1954.8, 31.6], [-1141, 1954.3, 32.2], [-1141.3, 1965.4, 38.6], [-1143.9, 1965.2, 38.7], [-1144.6, 1964, 39.1], [-1145.3, 1957.8, 43], [-1145.2, 1950.8, 47.2], [-1144.3, 1944.5, 51], [-1143.4, 1941.1, 52.9], [-1142.6, 1940, 54], [-1139.9, 1939.4, 55.6], [-1137.7, 1946.6, 59.9], [-1137.2, 1948.4, 59.9], [-1130, 1948.4, 59.9], [-1129, 1947, 60.2], [-1126.2, 1946.6, 61], [-1120.1, 1946.7, 63.2], [-1118.5, 1946, 63.9], [-1116.3, 1944.5, 64.7], [-1110.3, 1939.9, 65.9], [-1103, 1935.7, 66.9], [-1101.2, 1932.2, 69], [-1100.1, 1923.3, 74], [-1099.6, 1919.8, 74.8], [-1098.8, 1912.2, 79.3], [-1098.9, 1909.8, 79.8], [-1098.6, 1907.7, 80.9], [-1098.9, 1899.6, 85.5], [-1099.1, 1897.3, 87], [-1099.8, 1895.3, 88], [-1101.5, 1893.4, 89.6], [-1106.5, 1892.6, 92.5], [-1109.5, 1892.8, 94.2], [-1112.9, 1894.1, 96.3], [-1116, 1895.9, 98.2], [-1120, 1899.6, 100.8], [-1121.6, 1900.5, 101.4], [-1126.4, 1899.3, 102.8], [-1126, 1898, 103.2], [-1137, 1902.5, 102.5], [-1144.5, 1895, 105.2], [-1150, 1893.5, 105.2], [-1150, 1860, 103.1]];
const IDS = ['shio_lighthouse', 'ashi_miya', 'oto_naien', 'kuro_tatara', 'sake_tei', 'shimo_fleet', '最後の鐘', '始まりの船'], M = 128, T = M * M; let F = null, on = 0;
const load = async () => { try { const r = await fetch('assets/world/michi.bin', { pri: 2 }); if (!r.ok) throw Error('michi.bin ' + r.status); F = new Int8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { console.warn('道しるべは直線で指す', e); } };
/** 読む前・試し用に、焼いた物をじかに渡す */
export const setMichi = b => { F = b; on = 1; };
export const shima = (S, W, p) => !S.slain.includes('boss_oldrek') && W.region?.(p.x, p.z) === 6;
// 次の点：今いる升の「差」を足す。行き先の近く（差が 0）なら null
const step = (k, x, z) => { const i = Math.max(0, Math.min(M - 1, Math.floor((x + 2560) / 40))), j = Math.max(0, Math.min(M - 1, Math.floor((z + 2560) / 40))), o = k * T * 2 + j * M + i, a = F[o], b = F[o + T]; return a || b ? [i * 40 - 2540 + a * 10, j * 40 - 2540 + b * 10] : null; };
const walk = (g, x, z) => { const k = IDS.indexOf(g.id === 'owari' ? g.name : g.id), P = []; let d = 0; if (k < 0) return null; for (let n = 0; n < 90; n++) { if (Math.hypot(g.x - x, g.z - z) < 90) break; const q = step(k, x, z); if (!q) break; d += Math.hypot(q[0] - x, q[1] - z); P.push(q); [x, z] = q; } return { g, P, d: d + Math.hypot(g.x - x, g.z - z) }; };
// 島の道：点を結ぶ線のうち、いちばん近い所から、道なりに 4m 先を指す（すぐ足もとの点を指して、向きが暴れないように）。折り返しでは、角を切って段から落ちないよう、手前までにする
//  点は、tools/yaku_shima.mjs の「歩ける所」と、石段（tools/bake_kit.py）の段の真ん中から。tools/check_michi.mjs が、本物の地面の上を指す方へ半歩ずつ歩いて、落ちずに着くかを確かめる
const near = (p, i0 = 0) => { let b = i0, d = 1e9, t = 0; for (let i = i0; i < SHIMA.length - 1; i++) { const q = SHIMA[i], r = SHIMA[i + 1], u = [r[0] - q[0], r[1] - q[1], (r[2] - q[2]) * 1.5], v = [p.x - q[0], p.z - q[1], (p.y - q[2]) * 1.5], k = Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2))), e = Math.hypot(v[0] - u[0] * k, v[1] - u[1] * k, v[2] - u[2] * k); if (e < d + 1e-6) { d = e; b = i; t = k; } } return [b, t]; };
const len = i => Math.hypot(SHIMA[i + 1][0] - SHIMA[i][0], SHIMA[i + 1][1] - SHIMA[i][1]) || .01, mid = (b, k) => SHIMA[b].map((v, i) => v + (SHIMA[b + 1][i] - v) * k);
// 道の b 本目・t の所から、向き w（1 先へ、-1 戻る）へ道なりに s m
const saki = (p, b, t, w, s0 = 4) => { const o = [p.x, p.z]; for (const s1 of [s0, s0 * .7, s0 * .45, s0 * .25]) { let i = b, s = s1 + len(b) * (w > 0 ? t : 1 - t), kado = []; while (s > len(i) && (w > 0 ? i < SHIMA.length - 2 : i > 0)) { s -= len(i); kado.push(SHIMA[w > 0 ? i + 1 : i]); i += w; } const k = Math.min(1, s / len(i)), n = mid(i, w > 0 ? k : 1 - k), X = n[0] - o[0], Z = n[1] - o[1], l = X * X + Z * Z || 1; if (kado.every(q => { const f = Math.max(0, Math.min(1, ((q[0] - o[0]) * X + (q[1] - o[1]) * Z) / l)); return Math.hypot(q[0] - o[0] - X * f, q[1] - o[1] - Z * f) < .45; }) || s1 < s0 * .3) return n; } };
// 浜の鐘は、道から東へ9mの寄り道。稜線を北へ越えた人には、戻らせずに村を指す
const KANE = SHIMA.findIndex(q => q[0] === -1142 && q[1] === 2160), MURA = SHIMA.findIndex(q => q[2] > 18.4);
const onShima = p => { const [b, t] = near(p, p.z < 2158.5 && p.z > 2000 ? KANE + 1 : 0), e = SHIMA.at(-1); return { id: 'shima_cathedral', bid: 'boss_oldrek', reg: '始まりの島', name: '沈鐘の大聖堂', x: e[0], z: e[1], y: e[2], via: b === 0 && t < .85 ? SHIMA[1] /* 船の中では、必ず出口そのもの */ : saki(p, b, t, 1) }; };
// 司教の後：頂から本土へ下りる時も、崖でなく、来た石段を村まで戻る（飛べる人は、どこからでも飛べる）
const kudari = p => { if (p.y < 20) return null; const [b, t] = near(p); return b <= MURA ? null : saki(p, b, t, -1); };
export function michishirube(G, p) {
  const { S, W } = G; if (shima(S, W, p)) return onShima(p); if (!on) { on = 1; load(); } if (!F) return null;
  const m = G.mi, L = G.left(), all = L.length ? L : G.last ? [G.last] : []; if (m && all.includes(m.g) && Math.hypot(m.x - p.x, m.z - p.z) < 6) return m.o;
  let b = null; for (const g of all) { const w = walk(g, p.x, p.z); if (w && (!b || w.d * (g === m?.g ? .87 : 1) < b.d * (b.g === m?.g ? .87 : 1))) b = w; } if (!b) return null;
  // 光は、次の点（十歩より先）へ。名を出すのは、道の途中の最初の鐘
  const kd = W.region?.(p.x, p.z) === 6 && p.y !== undefined ? kudari(p) : null; if (kd) { const o = Object.assign(Object.create(b.g), { via: kd, kane: null, michi: b.d }); G.mi = { g: b.g, x: 1e9, z: 0, o }; return o; }
  const v = b.P.find(q => Math.hypot(q[0] - p.x, q[1] - p.z) > 25) ?? [b.g.x, b.g.z]; let kane = null, x = p.x, z = p.z; for (const q of b.P) { const n = Math.ceil(Math.hypot(q[0] - x, q[1] - z) / 20); for (let i = 1; i <= n && !kane; i++) { const u = x + (q[0] - x) * i / n, w = z + (q[1] - z) * i / n; kane = W.bells.find(k => { const e = Math.hypot(k.x - p.x, k.z - p.z); return Math.hypot(k.x - u, k.z - w) < 110 && e > 40 && (walk(b.g, k.x, k.z)?.d ?? 1e9) < b.d - e * .5; }) ?? null; } if (kane) break; [x, z] = q; }
  // 鐘が次の点と同じくらいの近さなら、鐘そのものを指す
  const near = kane && Math.hypot(kane.x - p.x, kane.z - p.z) < Math.hypot(v[0] - p.x, v[1] - p.z) + 60; const o = Object.assign(Object.create(b.g), { via: near ? [kane.x, kane.z] : v, kane, michi: b.d }); G.mi = { g: b.g, x: p.x, z: p.z, o }; return o;
}
/** 光の筋：島に居る間は、大聖堂の一本だけ（主の筋を消し、一本目を借りる） */
export function hashira(G, p) {
  const a = G.pa.array, s = shima(G.S, G.W, p), e = SHIMA.at(-1), g = G.goals[0]; if (!g) return; if (s) for (let i = 1; i < G.goals.length; i++) if (a[i * 4 + 3]) { a[i * 4 + 3] = 0; G.pa.needsUpdate = true; }
  const q = s ? [e[0], e[2], e[1]] : [g.x, g.y, g.z]; if (a[0] !== Math.fround(q[0])) { a[0] = q[0]; a[1] = q[1]; a[2] = q[2]; G.pa.needsUpdate = true; } if (s && !a[3]) { a[3] = 1; G.pa.needsUpdate = true; }
}
