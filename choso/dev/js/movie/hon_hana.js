// 主を葬った後の場面（docs/78-movie.md §10）。葬られる体 → 塩が引き、その場から緑が輪になって広がる → 高い所から、変わっていく土地 → 主人公の背へ
//  輪も草木も、遊びと同じ物（world.js の bury）。画の間だけ早く広げ、広げた分は S.laid の五つめ（分）に残すので、戻った後に縮まない
//  向きの輪は、葬った所を真ん中にした世の向き（横＝東、前＝南）
import { THREE } from '../engine.js';
import { rin } from '../ato.js';
import { tasu } from './hon_nushi.js';
export const NAKA_HA = { rin };
export const HAYA9 = 12; // 早回しで進める分
export function kumuHana() {
  const { sin: S, cos: C, PI, min, max } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => min(b, max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u));
  const haka = E => [E.hk, 0], ba = E => [E.ba, 0], nushi = E => [E.hk, E.ga], T1 = 4.3, T2 = 6.9, T3 = 10.8;
  // 葬られた体を、いつもの決まりのとおりに動かす（ムービーの間は、遊びの側の毎コマが止まっている）
  const karada = (E, dt) => { const f = E.g; if (!f?.body?.root) return; f.dt += dt; if (!f.body.root.visible) return; f.anim(dt); if (f.cape && !f.cape.jibun) f.cape.step(dt, E.X.T, () => f.pos.y); f.body.dis.value = f.dt > (f.laid ? 5 : 3.4) ? 2 + cl((f.dt - (f.laid ? 5 : 3.4)) / 2.2) : 0; };
  // 輪：T1 から足もとを走り、T2 から一息に遠くまで。画の終わりの大きさは、遊びへ戻った時の大きさと同じ
  const wa9 = (E, t, dt) => { const { W, S: G } = E.X, L = G.laid?.[E.g?.bid]; if (!L) return; const R = E.r9 ??= rin(L[4] ?? HAYA9, L[3])[0], a = io((t - T1) / (T2 - T1)), b = io((t - T2) / (T3 - .5 - T2)), r = t < T1 ? .5 : 1.5 + min(24, R * .5) * a + (R - 1.5 - min(24, R * .5)) * b, k = t < T1 ? 0 : cl(.35 + (t - T1) / 1.6); if ((E.w8t = (E.w8t ?? 0) - dt) < 0) { E.w8t = .09; W.bury?.(E.g.bid, L[0], L[1], r, k); } };
  // 迎えの海：足もとの画に入る所で引き始め、輪が走る前に床が現れる
  const umi = (E, v) => { const W = E.X.W, K = W.call; if (K && v === 0) { W.call = null; W.tide = W.tideTo; return; } /* 裂け目の船は水に浮いているので、海を動かすと甲板ごと動く */ if (K && !K.h9) { K.h9 = 1; K.up = 2.7; K.hold = 1.0; K.down = 3.2; } };
  // 草木：輪の通った区画から、真ん中に近い順に育て直す（いつもは 5秒に一度・1コマに一つ）。画の間は敵の頭が止まっているので、その分の時間を回す
  const kusa = (E, t) => { const F = E.X.W.flora; if (t < T1 || !F?.E || !F._sum) return; const t0 = performance.now(), L = E.L9 ??= [...F.ch.values()].map(c => [Math.hypot(c.cx - E.hk.x, c.cz - E.hk.z), c.k]).sort((a, b) => a[0] - b[0]); let n = 0; while (performance.now() - t0 < 3.2 && n++ < 60) { if (F.job) { if (F.job.next().done) { F._end(F.jc); F.job = null; } continue; } const q = L[E.l9 = ((E.l9 ?? -1) + 1) % L.length], c = q && F.ch.get(q[1]); if (c && Math.abs(F._sum(c) - c.s) > .05) F._go(c); } };
  const HI9 = [.707, -.707]; // 日のある向き（横, 前）。目は日を背にする側を好む
  // 目の置き場：葬った所と主人公が見通せて、崖・壁・床の中に居ない所を、まわりの 24 の向きから選ぶ。主の倒れる所は毎回違うので、決め打ちにしない
  //  g 見る点、Rs 離れる長さ、h 高さ二つ、k 寄りの割合二つ、konomi 向きの好み（多いほど良い）
  const sagasu9 = (E, g, Rs, h, k, konomi) => { const { W, P } = E.X, H0 = E.hk, p = new V3(), q = new V3(), e = new V3(P.pos.x, P.pos.y + 1.2, P.pos.z); let best = null, bs = -9; for (const R of Rs) { for (let i = 0; i < 24; i++) { const w = i / 24 * 2 * PI, L = [0, 1].map(j => [S(w) * R * k[j], h[j], C(w) * R * k[j]]); let s = 0; for (const [x, y, z] of L) { p.set(H0.x + x, H0.y + y, H0.z + z); if (p.y < W.raw(p.x, p.z) + .5) { s = -9; break; } s += W.ray(g, p, .15, 1) * 2 + W.ray(e, p, .2, 1); for (const [u, v] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) if (W.ray(p, q.set(p.x + u, p.y, p.z + v), .1) < .95) s -= .5; if (Math.hypot(p.x - e.x, p.z - e.z) < 1.6) s -= 2; } s += konomi(w) + .45 * (S(w) * HI9[0] + C(w) * HI9[1]); if (s > bs) { bs = s; best = L; } } if (bs > 5.7) break; } (E.log9 ??= []).push(+bs.toFixed(2)); return best; };
  // 足もと：場の真ん中を奥に見る側を好む（床が広く写る）
  const ashiba = E => { const g = E.hk, a = E.ba, d = max(3, Math.hypot(g.x - a.x, g.z - a.z)); return sagasu9(E, new V3(g.x, g.y + .45, g.z), [8, 6.8, 5.6, 4.6], [1.3, 2.5], [.78, 1], w => .5 * (S(w) * (g.x - a.x) + C(w) * (g.z - a.z)) / d); };
  // 葬られる体：主の大きさに合わせて離れ、斜め前を好む
  const MEN = [{ me: E => { const k = max(.75, (E.g.sc ?? 2.2) / 2.2); return sagasu9(E, E.g.body.wp('chest', new V3()), [7.6 * k, 6.2 * k, 5 * k], [1.7 * k, 1.3 * k], [1, .86], w => .6 * C(Math.abs(Math.atan2(S(w - E.ga), C(w - E.ga))) - .85)); }, wa: haka, ugokazu: 1, mi: E => E.g.body.wp('chest', E.v).lerp(E.hk, .25), fov: [50, 44] }];
  /** o：{ men: 葬られる体の画, ato: 足もとの画, taka: 高い所の画, yaw: 戻った時に主人公の向く先, koto, nagare } */
  const hana = (k, o) => tasu('ha_' + k, { hana: o.haya ?? HAYA9, len: 12.0, wa: nushi, fuchi: 1.1,
    junbi(E) { const f = E.g; E.hk = f.pos.clone(); E.ga = f.face; { const a = f.arena ?? f.pos; E.ba = new V3(a.x, f.pos.y, a.z); } E.log9 = E.r9 = E.w8t = E.L9 = E.l9 = undefined; o.junbi?.(E); },
    cut: [...(o.men ?? MEN).map(c => ({ yure: .3, ...c, t: c.t ?? 0 })), { t: T1, wa: haka, yure: .15, e: 'lin', me: ashiba, ugokazu: 1, mi: [[0, .2, 0], [0, 0, 0]], fov: [52, 58], ...o.ashi }, { t: T2, wa: ba, yure: .02, e: 'io', miru: 0, ugokazu: 1, ...o.taka }, { t: T3, ato: [.3, -.2, -1.8], hajime: E => { for (const q of E.haco) q.visible = true; } }],
    koto: [[T1 + .1, E => E.oto('koka/kuda_shio', E.hk, { dB: 4, r: .8 })], [T1 + .6, E => E.oto('koka/keri_grass', E.hk, { dB: 3, r: .8 })], [T2, E => E.X.A.play?.('amb/gust', { dB: 4, r: .8 })], [T2 + .4, E => E.X.A.bell?.(.45)], ...(o.koto ?? [])].sort((a, b) => a[0] - b[0]),
    nagare(E, t, dt) { karada(E, dt); umi(E, o.umi); wa9(E, t, dt); kusa(E, t); E.X.ato?.(dt); o.nagare?.(E, t, dt); },
    owari(E) { const { P, cam, W, S: G } = E.X, L = G.laid?.[E.g?.bid]; if (L) W.bury?.(E.g.bid, L[0], L[1], ...rin((Date.now() - L[2]) / 6e4 + (L[4] ?? 0), L[3])); if (o.yaw !== undefined) { P.face = cam.yaw = o.yaw; } cam.pitch = .06; cam.f = null; o.owari?.(E); E.g = E.L9 = null; } });

  // 高い所の目は、場の真ん中からの決まった所（葬る前と後を撮り比べて、いちばん変わりが見える向きを選んだ）
  // 塩の港：灯守ハルヴァン。灯台の崖から、塩が消える
  hana('boss_salt', { taka: { me: [[104, 70, 4], [124, 88, 0]], mi: [[-10, 6, 0], [-24, 0, 0]], fov: [50, 54] } });
  // 葦の入り江：聴き女オルセイン。沈んだ宮の床が、一つずつ緑になる
  hana('boss_ashi_orusu', { taka: { me: [[84, 48, 6], [104, 66, 0]], mi: [[0, 0, 0], [-14, 0, 0]], fov: [52, 56] } });
  // 弔鐘の丘：水鏡の二人
  hana('boss_oto_mizukagami', { taka: { me: [[-10, 54, 104], [-10, 74, 136]], mi: [[0, 0, 0], [0, 6, 0]], fov: [52, 56] } });
  // 火葬の浜：鐘の乳母ガグラード。灰の下から
  hana('boss_kuro_kagura', { taka: { me: [[80, 44, 8], [100, 64, 0]], mi: [[0, 2, 0], [-8, 0, 0]], fov: [52, 56] } });
  // 裂け目：底荷の番ウルゴーン
  hana('boss_sake_uro', { umi: 0, taka: { me: [[78, 44, 0], [98, 64, 0]], mi: [[0, 0, 0], [0, 0, 0]], fov: [52, 56] } });
  // 座礁の嶺：船長グラスヴェン。雪が解ける
  hana('boss_shimo_shigure', { taka: { me: [[52, 30, -70], [64, 46, -88]], mi: [[0, 0, 0], [0, 0, 4]], fov: [54, 56] } });
  // 大聖堂：司教オルドレク。戦いの場の返事の輪からも、同じ順に芽吹く（ato.js の TOKORO）
  hana('boss_oldrek', { taka: { me: [[92, 40, 0], [116, 58, 0]], mi: [[0, 4, 0], [0, 0, 0]], fov: [48, 52] } });
  // 大聖堂：弔われぬ王ドラウン。島の岸まで
  hana('boss_saigo', { haya: 90, taka: { me: [[120, 60, 70], [168, 96, 44]], mi: [[0, 4, 0], [-10, -36, 0]], fov: [50, 56] } });
}
