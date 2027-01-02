// 始まりの「広い」映像（docs/125）。最初から遊ぶ人に、浜の鐘へ近づいた時、一度だけ。切らない一続き：
//  足もと → 沢 → 大聖堂の岩壁 → 頂を越えて大陸 → 溺れ都 → 雪の山 → 空の都の岩の腹 → 日の前 → 都を見たまま、越えて来た土地の上を後ろ向きに引く → 始まりの島の沖で題 → 雨粒として落ちて、足もとへ
//  主人公は島に居たまま、目だけが飛ぶ。遠景の段だけで持つ（タイルは読み足さない）。曲は主題の本編の 28〜70 秒：34 で膨らみ（頂を越える）、50 で頂（都）、66 で急に落ちる（落ちて帰る）
import { THREE } from '../engine.js';
import { tasu } from './hon_nushi.js';
const V3 = THREE.Vector3, { min, max, hypot: H, exp } = Math, cl = x => min(1, max(0, x)), io = u => u * u * (3 - 2 * u);
export const KYOKU0 = 28, DAI = 30.4, OCHI = 38, LEN = 42; // 曲の始まる所（秒）・題の出る秒・落ち始め・長さ
/** [秒, 目 x,y,z, 見る所 x,y,z, 画角] */
export const MICHI = [[0, -1152, 5, 2140, -1152, 6, 2080, 56], [1.6, -1158, 2.6, 2118, -1152, 12, 2000, 60], [3, -1172, 2.6, 2054, -1146, 46, 1920, 62], [4.2, -1138, 34, 2006, -1140, 104, 1900, 62], [6, -1128, 124, 1925, -950, 90, 1500, 62], [8, -1040, 118, 1790, -500, 60, 900, 62], [11, -800, 95, 1380, -300, 110, 500, 62], [14, -430, 130, 760, -58, 210, 194, 58], [16, -180, 330, 430, 60, 160, -200, 60], [18, 40, 290, -420, 190, 420, -1900, 58], [19.5, 70, 330, -1040, 120, 860, -2400, 62], [21.2, -180, 560, -1240, 40, 1180, -2800, 62], [23.4, -820, 900, -1200, 0, 1330, -3000, 56], [25.8, -1380, 1180, -900, 60, 1330, -3000, 52], [28, -1560, 1130, 100, 260, 1000, -2700, 54], [30.5, -1660, 900, 1420, 180, 880, -1100, 60], [33, -1800, 720, 2380, -100, 735, 360, 62], [38, -2140, 620, 3180, -560, 625, 1300, 62]];
/** 道の上の値：時刻の付いた点を、速さを揃えて繋ぐ */
export const ten = (K, t, j) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[max(0, i - 1)], b = K[i], c = K[i + 1], d = K[min(K.length - 1, i + 2)], h = c[0] - b[0], u = cl((t - b[0]) / h), m0 = i ? (c[j] - a[j]) / (c[0] - a[0]) * h : 0, m1 = c !== d ? (d[j] - b[j]) / (d[0] - b[0]) * h : 0, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[j] + (u3 - u2) * m1; };
/** 映像の間だけの色：金と、深い青。島の空は色を抜いてある（world.js の _iro）ので、そのままだと題の画が灰色に沈む。k は 0〜1 */
const KIN = { S: [.42, .74, 1.30], K: [1.06, .82, .66, .36], H: [1.34, 1.00, .68], A: [1.10, 1.0, .86], B: [.66, .92, 1.40] };
function iro(fx, G, k) { const u = (v, a) => { v.x += (a[0] - v.x) * k; v.y += (a[1] - v.y) * k; v.z += (a[2] - v.z) * k; if (a.length > 3) v.w += (a[3] - v.w) * k; }; u(G.uTcS.value, KIN.S); u(G.uTcK.value, KIN.K); u(G.uTcH.value, KIN.H); u(fx.tcA, KIN.A); u(fx.tcB, KIN.B); fx.tcS *= 1 - k; fx.tcW *= 1 - k; fx.tcD += (.85 - fx.tcD) * k; fx.tcG += (.74 - fx.tcG) * k; }
/** 始めて良いか（eiga.js の mi から毎コマ）。最初からの遊びで、まだ鐘に触れていない時だけ。岩（空の大陸）が作り終わるまでは、鐘のすぐ前まで待つ */
export function hajimeru(X) {
  const { S, P, W, foes } = X; if (S.eiga?.hirosa || S.bells?.length || S.slain?.length || P.c || P.pos.z < 2100) return 0; const b = W.bells?.find(b => b.id === 'shima_0'); if (!b) return 0; const d = H(P.pos.x - b.x, P.pos.z - b.z); if (d > 20 || !W.tk?.HK?.ok && d > 6) return 0;
  return !foes.some(f => f.aggro && !f.dead && H(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < 30);
}
/** 雨粒が着いた輪：足もとの水に、大きさ違いで三つ */
const wa = E => { const X = E.X, P = X.P, K = X.ctx?.FX; for (const [d, s] of [[0, 1.5], [90, 1.1], [200, .8]]) setTimeout(() => K?.hamon?.(P.pos, P.pos.y + .03, s), d); };
export function hirosaKumu() {
  const p = new V3(), m = new V3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), o = new THREE.Object3D(), muki = (at, to, q) => { const M = (o.M ??= new THREE.Matrix4()).lookAt(at, to, o.up); return q.setFromRotationMatrix(M); };
  tasu('hirosa', { len: LEN, wa: 'yo', fuchi: .55, hirosa: 1, cut: [{ t: 0, me: [[0, 3, 0]], mi: 'chest', kimeta: 1, yure: 0 }],
    junbi(E) { const X = E.X, K = globalThis.__g?.KK9; E.q9 = null; K?.hirosa?.(KYOKU0, () => E.t); X.A.dip?.(-9, LEN - 5, 3); const W = X.W; W.iroE = (fx, G) => { const t = E.t, k = io(cl((t - 2) / 4)) * (1 - io(cl((t - LEN + 2.2) / 2))); iro(fx, G, k); }; },
    /** 曲と画を揃える：重いコマで画が遅れたら、曲に追い付く */
    nagare(E, t, dt) { const K = globalThis.__g?.KK9, q = K?.cur; if (q?.n === 'hon' && K.c?.state === 'running' && t > 1 && t < LEN - 1) { const d = K.c.currentTime - q.t0 - KYOKU0 - t; if (Math.abs(d) < 6) E.t += max(-dt * .5, min(.12, d * min(1, dt * 2))); } },
    /** 目。普段の目（q）が決まった後に呼ばれる */
    michi(E, t, q) {
      const X = E.X, W = X.W; E.fv0 = q.fov; const e0 = E.e9 ??= { p: new V3(), q: new THREE.Quaternion() }; e0.p.copy(q.position); e0.q.copy(q.quaternion); const fv = q.fov, K = MICHI, tt = min(t, OCHI); p.set(ten(K, tt, 1), ten(K, tt, 2), ten(K, tt, 3)); m.set(ten(K, tt, 4), ten(K, tt, 5), ten(K, tt, 6)); let f = ten(K, tt, 7); muki(p, m, q0);
      if (t < 2.2) { /* 普段の目から、道へ重なる */ const k = io(cl(t / 2.2)); p.lerpVectors(e0.p, p, k); q0.copy(q1.copy(e0.q).slerp(q0, k)); f = fv + (f - fv) * k; }
      if (t > OCHI) { /* 雨粒：先に主人公の真上へ寄り、あとは真っすぐ落ちる（斜めに降りると、浜の岩に主人公が隠れる）。目は主人公から離さず、着く手前で普段の目に重なる */ const u = (t - OCHI) / (LEN - OCHI), a = cl(u / .74), b = cl(u / .94), sh = io(a), s = b < .9 ? .955 * (b / .9) ** 2.1 : .955 + .045 * (1 - ((1 - b) / .1) ** 2), w = io(cl((u - .74) / .24)), h = X.P.pos; E.s9 ??= p.clone(); p.set(E.s9.x + (e0.p.x - E.s9.x) * sh, E.s9.y + (e0.p.y - E.s9.y) * s, E.s9.z + (e0.p.z - E.s9.z) * sh); m.set(h.x, h.y + 1.2, h.z).sub(p).normalize(); const d = H(h.x - e0.p.x, h.z - e0.p.z) || 1, k = m.y * m.y; o.up.set((h.x - e0.p.x) / d * k, 1 - k, (h.z - e0.p.z) / d * k); m.add(p); muki(p, m, q1); o.up.set(0, 1, 0); q0.slerp(q1, io(cl(u / .30))); q0.slerp(e0.q, w); f += (62 - f) * io(cl(u / .5)) * (1 - w); f += (fv - f) * w; }
      const g = max(W.raw(p.x, p.z), W.waterLevel?.(p.x, p.z) ?? -99) + .9; if (p.y < g && t < LEN - .5) p.y = g; q.position.copy(p); q.quaternion.copy(q0); q.up.set(0, 1, 0); q.fov = f; { const h = W.tk?.HK, am = globalThis.__g?.GDo?.me?.o; if (h) h.u.ei.value = io(cl((t - 17) / 3)) * (1 - io(cl((t - OCHI) / 2))); if (am) am.material.visible = p.y < 60; /* 昇る雨は、空から見下ろすと黒い塊に見える */ } E.c.near = p.y > 200 ? 2 : p.y > 40 ? .6 : undefined; },
    koto: [[DAI - .2, E => { const d = document.getElementById('dai')?.querySelector('svg')?.cloneNode(true); if (!d || !E.e) return; const b = E.dai9 = document.createElement('div'); b.className = 'dai9'; b.append(d); E.e.append(b); void b.offsetWidth; b.classList.add('on'); }], [OCHI - .7, E => E.dai9?.classList.remove('on')], [LEN - .55, E => { const P = E.X.P; E.X.A.play?.('water/drip', { p: P.pos, dB: 4, ref: 9 }); wa(E); }]],
    owari(E) { const W = E.X.W, h = W.tk?.HK, am = globalThis.__g?.GDo?.me?.o; W.iroE = null; if (h) h.u.ei.value = 0; if (am) am.material.visible = true; E.dai9 = null; E.s9 = null; globalThis.__g?.KK9?.stop?.(E.nuke ? 1.2 : 5); } });
}
