// 道しるべ（docs/30 §4 の導きの中身）。「主の居る方」でなく「次に歩く所」を指す
//  始まりの島に居て、司教がまだ居る間：島の道だけ。船の出口 → 浜の鐘 → 村 → 頂の鐘 → 大聖堂。六つの地の光の筋も、この間は消して大聖堂の一本だけにする
//  そのほか：tools/yaku_michi2.mjs が焼いた「歩ける道」（assets/world/michi.bin）を辿り、海や崖でなく、途中の鐘を順に指す。主は、直線でなく道のりがいちばん近い者
export const SHIMA = [[-1168.9, 2196.8, 1.3], [-1152, 2193.5, 2], [-1144, 2192, 2.2], [-1136, 2184, 3.5], [-1136, 2178, 4.4], [-1140, 2170, 8.2], [-1142, 2160, 9.6], [-1148, 2152, 8.5], [-1150, 2144, 4.6], [-1150, 2130, 1.2], [-1150, 2104, .3], [-1158, 2080, .3], [-1160, 2048, 1.2], [-1160, 2016, 6.4], [-1156.2, 2003.5, 8.8], [-1162.4, 1998.3, 13.4], [-1158.2, 1993.8, 14], [-1158.1, 1984.2, 18.5], [-1146, 1979.8, 18.5], [-1138.1, 1978.9, 18.9], [-1138.1, 1969.6, 23.4], [-1137.7, 1967.3, 23.9], [-1137.4, 1954.8, 31.6], [-1141, 1954.3, 32.2], [-1141.3, 1965.1, 38.7], [-1144.5, 1964.4, 39.1], [-1145.2, 1950.6, 47.3], [-1139.9, 1939.4, 55.7], [-1137.7, 1946.6, 59.9], [-1126.2, 1946.6, 61], [-1116.3, 1944.5, 64.7], [-1103, 1935.7, 66.9], [-1100.1, 1923.3, 74], [-1098.8, 1911, 79.5], [-1099.8, 1895.2, 88.1], [-1113, 1894.2, 96.4], [-1126, 1898, 103.2], [-1150, 1893.5, 105.2], [-1150, 1860, 103.1]];
const IDS = ['shio_lighthouse', 'ashi_miya', 'oto_naien', 'kuro_tatara', 'sake_tei', 'shimo_fleet', '最後の鐘', '始まりの船'], M = 128, T = M * M; let F = null, on = 0;
const load = async () => { try { const r = await fetch('assets/world/michi.bin', { pri: 2 }); if (!r.ok) throw Error('michi.bin ' + r.status); F = new Int8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); } catch (e) { console.warn('道しるべは直線で指す', e); } };
/** 読む前・試し用に、焼いた物をじかに渡す */
export const setMichi = b => { F = b; on = 1; };
export const shima = (S, W, p) => !S.slain.includes('boss_oldrek') && W.region?.(p.x, p.z) === 6;
// 次の点：今いる升の「差」を足す。行き先の近く（差が 0）なら null
const step = (k, x, z) => { const i = Math.max(0, Math.min(M - 1, Math.floor((x + 2560) / 40))), j = Math.max(0, Math.min(M - 1, Math.floor((z + 2560) / 40))), o = k * T * 2 + j * M + i, a = F[o], b = F[o + T]; return a || b ? [i * 40 - 2540 + a * 10, j * 40 - 2540 + b * 10] : null; };
const walk = (g, x, z) => { const k = IDS.indexOf(g.id === 'owari' ? g.name : g.id), P = []; let d = 0; if (k < 0) return null; for (let n = 0; n < 90; n++) { if (Math.hypot(g.x - x, g.z - z) < 90) break; const q = step(k, x, z); if (!q) break; d += Math.hypot(q[0] - x, q[1] - z); P.push(q); [x, z] = q; } return { g, P, d: d + Math.hypot(g.x - x, g.z - z) }; };
// 島の道：点を結ぶ線のうち、いちばん近い一本の先の点。着く手前（3m）で次の線へ移る。段は tools/bake_kit.py の石段（狭い口〜頂への石段）の足もとと頭
const onShima = (W, p) => { let b = 0, d = 1e9; for (let i = 0; i < SHIMA.length - 1; i++) { const q = SHIMA[i], r = SHIMA[i + 1], u = [r[0] - q[0], r[1] - q[1], (r[2] - q[2]) * 1.5], v = [p.x - q[0], p.z - q[1], (p.y - q[2]) * 1.5], k = Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (u[0] ** 2 + u[1] ** 2 + u[2] ** 2))), e = Math.hypot(v[0] - u[0] * k, v[1] - u[1] * k, v[2] - u[2] * k); if (e < d + 1e-6) { d = e; b = i; } } if (Math.hypot(SHIMA[b + 1][0] - p.x, SHIMA[b + 1][1] - p.z) < 3) b++; const n = SHIMA[Math.min(SHIMA.length - 1, b + 1)], e = SHIMA.at(-1); return { id: 'shima_cathedral', bid: 'boss_oldrek', reg: '始まりの島', name: '沈鐘の大聖堂', x: e[0], z: e[1], y: e[2], via: [n[0], n[1], n[2]] }; };
export function michishirube(G, p) {
  const { S, W } = G; if (shima(S, W, p)) return onShima(W, p); if (!on) { on = 1; load(); } if (!F) return null;
  const m = G.mi, L = G.left(), all = L.length ? L : G.last ? [G.last] : []; if (m && all.includes(m.g) && Math.hypot(m.x - p.x, m.z - p.z) < 6) return m.o;
  let b = null; for (const g of all) { const w = walk(g, p.x, p.z); if (w && (!b || w.d * (g === m?.g ? .87 : 1) < b.d * (b.g === m?.g ? .87 : 1))) b = w; } if (!b) return null;
  // 光は、次の点（十歩より先）へ。名を出すのは、道の途中の最初の鐘
  const v = b.P.find(q => Math.hypot(q[0] - p.x, q[1] - p.z) > 25) ?? [b.g.x, b.g.z]; let kane = null, x = p.x, z = p.z; for (const q of b.P) { const n = Math.ceil(Math.hypot(q[0] - x, q[1] - z) / 20); for (let i = 1; i <= n && !kane; i++) { const u = x + (q[0] - x) * i / n, w = z + (q[1] - z) * i / n; kane = W.bells.find(k => { const e = Math.hypot(k.x - p.x, k.z - p.z); return Math.hypot(k.x - u, k.z - w) < 110 && e > 40 && (walk(b.g, k.x, k.z)?.d ?? 1e9) < b.d - e * .5; }) ?? null; } if (kane) break; [x, z] = q; }
  // 鐘が次の点と同じくらいの近さなら、鐘そのものを指す
  const near = kane && Math.hypot(kane.x - p.x, kane.z - p.z) < Math.hypot(v[0] - p.x, v[1] - p.z) + 60; const o = Object.assign(Object.create(b.g), { via: near ? [kane.x, kane.z] : v, kane, michi: b.d }); G.mi = { g: b.g, x: p.x, z: p.z, o }; return o;
}
/** 光の筋：島に居る間は、大聖堂の一本だけ（主の筋を消し、一本目を借りる） */
export function hashira(G, p) {
  const a = G.pa.array, s = shima(G.S, G.W, p), e = SHIMA.at(-1), g = G.goals[0]; if (!g) return; if (s) for (let i = 1; i < G.goals.length; i++) if (a[i * 4 + 3]) { a[i * 4 + 3] = 0; G.pa.needsUpdate = true; }
  const q = s ? [e[0], e[2], e[1]] : [g.x, g.y, g.z]; if (a[0] !== Math.fround(q[0])) { a[0] = q[0]; a[1] = q[1]; a[2] = q[2]; G.pa.needsUpdate = true; } if (s && !a[3]) { a[3] = 1; G.pa.needsUpdate = true; }
}
