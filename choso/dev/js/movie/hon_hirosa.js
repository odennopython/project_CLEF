// 始まりの「広い」映像（docs/125）。最初から遊ぶ人に、浜の鐘へ近づいた時、一度だけ。切らない一続き：
//  足もと → 沢 → 大聖堂の岩壁 → 頂を越えて大陸 → 溺れ都 → 雪の山 → 空の都の岩の腹 → 日の前 → 都を見たまま、越えて来た土地の上を後ろ向きに引く → 始まりの島の沖で題 → 雨粒として落ちて、足もとへ
//  主人公は島に居たまま、目だけが飛ぶ。遠景の段だけで持つ（タイルは読み足さない）。曲は主題の本編の 29〜72 秒：34 で膨らみ（崖を昇る）、50 で頂（都）、66 で急に落ちる（落ちて帰る）
import { THREE } from '../engine.js';
import { tasu } from './hon_nushi.js';
const V3 = THREE.Vector3, { min, max, hypot: H, exp } = Math, cl = x => min(1, max(0, x)), io = u => u * u * (3 - 2 * u);
export const KYOKU0 = 29.4, DAI = 27.6, OCHI = 36.6, LEN = 42.4; // 曲の始まる所（秒）・題の出る秒・落ち始め・長さ
/** [秒, 目 x,y,z, 見る所 x,y,z, 画角] */
export const MICHI = [[0, -1152, 5, 2140, -1152, 6, 2080, 56], [1.6, -1158, 2.6, 2118, -1152, 12, 2000, 60], [3, -1172, 2.6, 2054, -1146, 46, 1920, 62], [4.2, -1138, 34, 2006, -1140, 104, 1900, 62], [6, -1128, 124, 1925, -950, 90, 1500, 62], [8, -1040, 118, 1790, -500, 60, 900, 62], [12.6, -960, 110, 1380, -340, 115, 500, 62], [16.6, -540, 150, 760, -58, 215, 194, 58], [18.7, -210, 390, 420, 60, 230, -260, 60], [19.9, 0, 600, -420, 160, 760, -1900, 60], [20.8, -40, 740, -1020, 90, 1060, -2500, 61], [21.6, -420, 850, -1230, 20, 1250, -2900, 59], [22.6, -1080, 1060, -1080, 20, 1320, -3000, 55], [23.5, -1480, 1120, -420, 160, 1160, -2850, 55], [24.9, -1560, 1060, 480, 380, 940, -2000, 57], [26.7, -1600, 900, 1550, 20, 890, -520, 60], [29.2, -1660, 750, 2750, -130, 745, 650, 62], [36.6, -1750, 740, 3850, -250, 640, 1780, 61]];
/** 道の上の値：時刻の付いた点を、速さを揃えて繋ぐ */
export const ten = (K, t, j) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[max(0, i - 1)], b = K[i], c = K[i + 1], d = K[min(K.length - 1, i + 2)], h = c[0] - b[0], u = cl((t - b[0]) / h), m0 = i ? (c[j] - a[j]) / (c[0] - a[0]) * h : 0, m1 = c !== d ? (d[j] - b[j]) / (d[0] - b[0]) * h : 0, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m1; };
/** 映像の間だけの色：金と、深い青。島の空は色を抜いてある（world.js の _iro）ので、そのままだと題の画が灰色に沈む。k は 0〜1 */
const KIN = { S: [.42, .74, 1.30], K: [1.06, .82, .66, .36], H: [1.34, 1.00, .68], A: [1.10, 1.0, .86], B: [.66, .92, 1.40] };
function iro(fx, G, k) { const u = (v, a) => { v.x += (a[0] - v.x) * k; v.y += (a[1] - v.y) * k; v.z += (a[2] - v.z) * k; if (a.length > 3) v.w += (a[3] - v.w) * k; }; u(G.uTcS.value, KIN.S); u(G.uTcK.value, KIN.K); u(G.uTcH.value, KIN.H); u(fx.tcA, KIN.A); u(fx.tcB, KIN.B); fx.tcS *= 1 - k; fx.tcW *= 1 - k; fx.tcD += (.85 - fx.tcD) * k; fx.tcG += (.74 - fx.tcG) * k; }
/** 渡る鳥：土地の上を過ぎる間、前を行く群れに追い付き、脇を抜ける。大きさの物差しと、生きている気配（焚き火の煙は、逆光では汚れに見えた）。far.js の輪の席を借りるので、命令は増えない */
const TORI = [[0, 0, 0], [-34, 7, 26], [30, -5, 38], [-62, 15, 58], [66, 4, 74]], tori = (E, t) => { const F = E.X.W.farLife; if (!F?.wa) return; const on = t > 7 && t < 18.5; if (!on) { if (E.to9) TORI.forEach((_, i) => F.wa(i + 1, null)); E.to9 = 0; return; } E.to9 = 1; const k = t - 12.3; TORI.forEach(([a, b, c], i) => F.wa(i + 1, [-872 + a * .8 + 7 * k, 142 + b, 1325 - c * .7 - 13 * k])); };
/** 始めて良いか（eiga.js の mi から毎コマ）。最初からの遊びで、まだ鐘に触れていない時だけ。岩（空の大陸）が作り終わるまでは、鐘のすぐ前まで待つ */
export function hajimeru(X) {
  const { S, P, W, foes } = X; if (S.eiga?.hirosa || S.bells?.length || S.slain?.length || P.c || P.pos.z < 2100) return 0; const b = W.bells?.find(b => b.id === 'shima_0'); if (!b) return 0; const d = H(P.pos.x - b.x, P.pos.z - b.z); if (d > 20 || !W.tk?.HK?.ok && d > 6) return 0;
  return !foes.some(f => f.aggro && !f.dead && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30);
}
/** 雨粒が着いた輪：足もとの水に、大きさ違いで三つ */
const wa = E => { const X = E.X, P = X.P, K = X.ctx?.FX; for (const [d, s] of [[0, 1.5], [90, 1.1], [200, .8]]) setTimeout(() => K?.hamon?.(P.pos, P.pos.y + .03, s), d); };
export function hirosaKumu() {
  const p = new V3(), m = new V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), o = new THREE.Object3D(), muki = (at, to, q) => { const M = (o.M ??= new THREE.Matrix4()).lookAt(at, to, o.up); return q.setFromRotationMatrix(M); };
  tasu('hirosa', { osu: 1 /* 字を押した時だけ飛ぶ */, ato1: 'hirosa' /* 印は終わりで */, len: LEN, wa: 'yo', fuchi: .55, hirosa: 1, cut: [{ t: 0, me: [[0, 3, 0]], mi: 'chest', kimeta: 1, yure: 0 }],
    junbi(E) { const X = E.X, K = globalThis.__g?.KK9; E.q9 = null; K?.hirosa?.(KYOKU0, () => E.t); X.A.dip?.(-9, LEN - 5, 3); const W = X.W; W.iroE = (fx, G) => { const t = E.t, k = io(cl((t - 2) / 4)) * (1 - io(cl((t - LEN + 2.2) / 2))); iro(fx, G, k); }; },
    /** 曲と画を揃える：重いコマで画が遅れたら、曲に追い付く */
    nagare(E, t, dt) { const K = globalThis.__g?.KK9, q = K?.cur; if (q?.n === 'hon' && K.c?.state === 'running' && t > 1 && t < LEN - 1) { const d = K.c.currentTime - q.t0 - KYOKU0 - t; if (Math.abs(d) < 6) E.t += max(-dt * .5, min(.12, d * min(1, dt * 2))); } },
    /** 目。普段の目（q）が決まった後に呼ばれる */
    michi(E, t, q) {
      const X = E.X, W = X.W; E.fv0 = q.fov; const e0 = E.e9 ??= { p: new V3(), q: new THREE.Quaternion() }; e0.p.copy(q.position); e0.q.copy(q.quaternion); const fv = q.fov, K = MICHI, tt = min(t, OCHI); p.set(ten(K, tt, 1), ten(K, tt, 2), ten(K, tt, 3)); m.set(ten(K, tt, 4), ten(K, tt, 5), ten(K, tt, 6)); let f = ten(K, tt, 7); muki(p, m, q0);
      tori(E, t); if (t < 2.2) { /* 普段の目から、道へ重なる */ const k = io(cl(t / 2.2)); p.lerpVectors(e0.p, p, k); q0.copy(q1.copy(e0.q).slerp(q0, k)); f = fv + (f - fv) * k; }
      if (t > OCHI) { /* 雨粒：先に主人公の真上へ寄り、あとは真っすぐ落ちる（斜めに降りると、浜の岩に主人公が隠れる）。目は主人公から離さず、着く手前で普段の目に重なる */ const u = (t - OCHI) / (LEN - OCHI), sh = io(cl(u / .56)), s1 = 1 - 38 / max(60, (E.s9 ?? p).y - e0.p.y), v = cl((u - .74) / .245), s = u < .74 ? s1 * (u / .74) ** 1.7 : s1 + (1 - s1) * v * (2 - v) /* 真上 38m からは緩めて降り、赤い外套の主人公が見える間を置く */, w = io(cl((u - .84) / .15)), h = X.P.pos; E.s9 ??= p.clone(); p.set(E.s9.x + (e0.p.x - E.s9.x) * sh, E.s9.y + (e0.p.y - E.s9.y) * s, E.s9.z + (e0.p.z - E.s9.z) * sh); m.set(h.x, h.y + 1.2, h.z).sub(p).normalize(); const d = H(h.x - e0.p.x, h.z - e0.p.z) || 1, k = m.y * m.y; o.up.set((h.x - e0.p.x) / d * k, 1 - k, (h.z - e0.p.z) / d * k); m.add(p); muki(p, m, q1); o.up.set(0, 1, 0); q0.slerp(q1, io(cl(u / .26))); q0.slerp(e0.q, w); f += (46 - f) * io(cl(u / .5)) * (1 - w); f += (fv - f) * w; }
      const g = max(W.raw(p.x, p.z), W.waterLevel?.(p.x, p.z) ?? -99) + .9; if (p.y < g && t < LEN - .5) p.y = g; q.position.copy(p); q.quaternion.copy(q0); q.up.set(0, 1, 0); q.fov = f; { const h = W.tk?.HK, am = globalThis.__g?.GDo?.me?.o; if (h) { h.u.ei.value = io(cl((t - 14.5) / 3)) * (1 - io(cl((t - OCHI) / 2))); if (h.kumo) h.kumo.material.visible = !(h.u.ei.value > .02); /* 都の下に敷いた雲の板は、高い目からは岩の先だけを白く塗り潰す */ } if (am) am.material.visible = p.y < 60; /* 昇る雨は、空から見下ろすと黒い塊に見える */ } E.c.near = p.y > 200 ? 2 : p.y > 40 ? .6 : undefined; },
    koto: [[DAI - .2, E => { const d = document.getElementById('dai')?.querySelector('svg')?.cloneNode(true); if (!d || !E.e) return; const b = E.dai9 = document.createElement('div'); b.className = 'dai9'; b.append(d); E.e.append(b); void b.offsetWidth; b.classList.add('on'); }], [OCHI - 1.9, E => E.dai9?.classList.remove('on')] /* 落ちる前に、始まりの島だけを見せる間 */, [LEN - .55, E => { const P = E.X.P; E.X.A.play?.('water/drip', { p: P.pos, dB: 4, ref: 9 }); wa(E); }]],
    owari(E) { const W = E.X.W, h = W.tk?.HK, am = globalThis.__g?.GDo?.me?.o; W.iroE = null; tori(E, 99); if (h) { h.u.ei.value = 0; if (h.kumo) h.kumo.material.visible = true; } if (am) am.material.visible = true; E.dai9 = null; E.s9 = null; globalThis.__g?.KK9?.stop?.(E.nuke ? 1.2 : 5); } });
}
