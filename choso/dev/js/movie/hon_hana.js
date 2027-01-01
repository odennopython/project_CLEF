// 主を葬った後の場面（docs/78-movie.md §10）。葬られる体 → 塩が引き、その場から緑が輪になって広がる → 高い所から、変わっていく土地 → 主人公の背へ
//  輪も草木も、遊びと同じ物（world.js の bury）。画の間だけ早く広げ、広げた分は S.laid の五つめ（分）に残すので、戻った後に縮まない
//  向きの輪は、葬った所を真ん中にした世の向き（横＝東、前＝南）
import { HAI } from '../shio_kie.js'; import { THREE, G } from '../engine.js';
import { rin } from '../ato.js';
import { tasu } from './hon_nushi.js';
import { KUSARI } from '../shio_kie.js';
export const NAKA_HA = { rin, G };
export const HAYA9 = 12; // 早回しで進める分
export function kumuHana() {
  const { sin: S, cos: C, PI, min, max } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => min(b, max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u));
  const haka = E => [E.hk, 0], ba = E => [E.ba, 0], nushi = E => [E.hk, E.ga], T1 = 4.3, T2 = 6.9, T3 = 10.8;
  // 葬られた体を、いつもの決まりのとおりに動かす（ムービーの間は、遊びの側の毎コマが止まっている）
  const karada = (E, dt) => { const f = E.g; if (!f?.body?.root) return; f.dt += dt; if (!f.body.root.visible) return; f.anim(dt); if (f.cape && !f.cape.jibun) f.cape.step(dt, E.X.T, () => f.pos.y); f.body.dis.value = f.dt > (f.laid ? 5 : 3) ? 2 + cl((f.dt - (f.laid ? 5 : 3)) / (f.laid ? 2.2 : 1.6)) : 0; };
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
  // 主人公の背へ戻る向き：背の側が広く空いていて、いまの向きに近い所。壁ぎわで葬っても、目が壁に寄らない
  const senaka = E => { const { P, cam, W } = E.X, h = new V3(P.pos.x, P.pos.y + 1.6, P.pos.z), q = new V3(), r = new V3(), y0 = cam.yaw; let best = y0, bs = -9; for (let i = 0; i < 24; i++) { const w = y0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * PI / 12, x = -S(w), z = -C(w); let s = 0; for (const o of [-.6, 0, .6]) s += W.ray(h, q.set(h.x + x * 5.4 + z * o, h.y + .7, h.z + z * 5.4 - x * o), .3, 1); q.set(h.x + x * 4.2, h.y + .5, h.z + z * 4.2); for (const [u, v] of [[.8, 0], [-.8, 0], [0, .8], [0, -.8]]) if (W.ray(q, r.set(q.x + u, q.y, q.z + v), .1) < .95) s -= .6; s -= .25 * Math.abs(Math.atan2(S(w - y0), C(w - y0))); if (s > bs) { bs = s; best = w; } } P.face = cam.yaw = best; cam.pitch = .06; cam.f = null; };
  // 高い所からは豆粒の、人の体は描かない（描く回数を、遊びの枠に収める）
  const kakusu = E => { for (const f of E.X.foes) { const r = f.body?.root; if (r?.visible && !E.hid.includes(f)) { r.visible = false; E.hid.push(f); if (f.cape?.m?.visible) { f.cape.m.visible = false; (E.hc ??= []).push(f.cape.m); } } } }, modosu = E => { for (const f of E.hid) if (f.body?.root) f.body.root.visible = true; for (const m of E.hc ?? []) m.visible = true; E.hid = []; E.hc = null; };
  // 立ち直る：倒れた姿を覚えておき、仕事の型を頭から。neru9 で元へ返す
  const okiru = E => { const f = E.g; if (!f?.body?.root || E.ne9) return; E.ne9 = [f.c, f.cn, f.t, Float32Array.from(f.buf), f.pos.clone()]; const i = E.hid.indexOf(f); if (i >= 0) E.hid.splice(i, 1); f.body.root.visible = true; f.c = null; f.buf.set(f.st); f.from.set(f.st); f.vx = f.vz = 0; };
  const neru9 = E => { const f = E.g, q = E.ne9; if (!q || !f?.body?.root) return; [f.c, f.cn, f.t] = q; f.buf.set(q[3]); f.from.set(q[3]); f.pos.copy(q[4]); E.ne9 = null; f.anim(0); };
  /** o：{ men: 葬られる体の画, ato: 足もとの画, taka: 高い所の画, yaw: 戻った時に主人公の向く先, koto, nagare } */
  const hana = (k, o) => { tasu('ha_' + k, { hana: o.haya ?? HAYA9, len: 12.0, wa: nushi, fuchi: 1.1,
    junbi(E) { const f = E.g; E.hk = f.pos.clone(); E.ga = f.face; { const a = f.arena ?? f.pos; E.ba = new V3(a.x, f.pos.y, a.z); } E.log9 = E.r9 = E.w8t = E.L9 = E.l9 = undefined; o.junbi?.(E); },
    cut: [...(o.men ?? MEN).map(c => ({ yure: .3, ...c, t: c.t ?? 0 })), { t: T1, wa: haka, yure: .15, e: 'lin', me: ashiba, ugokazu: 1, mi: [[0, .2, 0], [0, 0, 0]], fov: [52, 58], ...o.ashi }, { t: T2, wa: ba, yure: .02, e: 'io', miru: 0, ugokazu: 1, hajime: kakusu, ...o.taka }, { t: T3, ato: [.3, -.2, -1.8], hajime: E => { modosu(E); for (const q of E.haco) q.visible = true; senaka(E); } }],
    ...(o.ha ? { moji: [[T2 + .1, 3.8, o.ha]] } : {}),
    koto: [[T1 + .1, E => E.oto('koka/kuda_shio', E.hk, { dB: 4, r: .8 })], [T1 + .6, E => E.oto('koka/keri_grass', E.hk, { dB: 3, r: .8 })], [T2, E => E.X.A.play?.('amb/gust', { dB: 4, r: .8 })], [T2 + .4, E => E.X.A.bell?.(.45)], ...(o.koto ?? [])].sort((a, b) => a[0] - b[0]),
    nagare(E, t, dt) { karada(E, dt); umi(E, o.umi); wa9(E, t, dt); kusa(E, t); E.X.ato?.(dt); o.nagare?.(E, t, dt); },
    owari(E) { const { P, cam, W, S: G } = E.X, L = G.laid?.[E.g?.bid]; if (L) W.bury?.(E.g.bid, L[0], L[1], ...rin((Date.now() - L[2]) / 6e4 + (L[4] ?? 0), L[3])); if (o.yaw !== undefined) { P.face = cam.yaw = o.yaw; } cam.pitch = .06; cam.f = null; modosu(E); o.owari?.(E); E.g = E.L9 = null; } });
    // 力で倒した時の、対の画：同じ高い所から、変わらない土地。体が残り、風が止む。字は一行だけ（倒し方は言わない）。後で葬り直せば（horinaoshi.js）、上の場面が出る
    //  高い所からは、主が元の仕事の姿で立ち直っている（葬られなければ、また起き上がる）。型は今ある物（o.shigoto）を繰り返す。戻る時に、倒れた姿へ返す
    if (o.ji) tasu('ma_' + k, { hana: 0, len: 6.8, fuchi: 1.1, wa: ba, ...(o.siro ? { siro: o.siro } : {}), moji: [[1.8, 4.1, o.ji]],
      junbi(E) { const f = E.g; E.hk = f.pos.clone(); E.ga = f.face; E.log9 = undefined; E.ne9 = null; const a = f.arena ?? f.pos; E.ba = new V3(a.x, f.pos.y, a.z); const w = G.uAir.value; E.kazeT = [w.x, w.y, w.x, w.y]; E.X.A.dip?.(-14, 3.2, 1.2); },
      cut: [{ ...MEN[0], t: 0, yure: .1 }, { t: 1.5, wa: ba, yure: .02, e: 'io', miru: 0, ugokazu: 1, hajime: E => { kakusu(E); okiru(E); }, ...o.taka }, { t: 6.0, ato: [.3, -.2, -1.8], hajime: E => { neru9(E); modosu(E); for (const q of E.haco) q.visible = true; senaka(E); } }],
      nagare(E, t, dt) { const f = E.g; if (f?.body?.root.visible) { if (E.ne9 && !f.c && o.shigoto) f.play(o.shigoto, .3); f.anim(dt); if (f.cape && !f.cape.jibun) f.cape.step(dt, E.X.T, () => f.pos.y); f.body.dis.value = 0; } E.X.ato?.(dt); o.nagareM?.(E, t, dt); const w = G.uAir.value, K = E.kazeT, v = 1 - io((t - .6) / 1.1); K[2] += (w.x - K[0]) * v; K[3] += (w.y - K[1]) * v; w.x = K[0] = K[2]; w.y = K[1] = K[3]; /* 風が止む */ },
      owari(E) { neru9(E); modosu(E); o.owariM?.(E); E.g = null; } }); };

  // 高い所の目は、場の真ん中からの決まった所（葬る前と後を撮り比べて、いちばん変わりが見える向きを選んだ）
  // 塩の港：灯守ハルヴァン。灯台の崖から、塩が消える
  hana('boss_salt', { nagare: (E, t) => { const o = E.X.W.shioTou; if (o) { o.toke9 = io((t - T2 - .3) / 2.7); o._toke(); } } /* 崖に垂れた塩が、上から溶けて落ちる。葬った後は、ずっと無い（shio.js） */, owari: E => { const o = E.X.W.shioTou; if (o) o.toke9 = undefined; }, shigoto: 'bh_umi', ji: '船の灯を、数えている。', ha: '船の灯を、数え終えた。', taka: { me: [[-86, 39, -115], [-88, 43, -117]], mi: [[0, 6, 0], [0, 8, 0]], fov: [50, 53] } /* これより離れると、崖の先が遠い形へ替わって低くなる */ });
  // 葦の入り江：聴き女オルセイン。沈んだ宮の床が、一つずつ緑になる
  hana('boss_ashi_orusu', { nagare: (E, t) => { const W = E.X.W; if (t < T2 || W.call || E.hi9) return; if (t < T3) W.tide = W.tideTo - 3.4 * io((t - T2) / 1.8); else { E.hi9 = 1; W.tide = W.tideTo; } } /* 床が乾く：高い所の画の間だけ、潮の値を下げる */, junbi: E => { E.hi9 = 0; }, owari: E => { const W = E.X.W; if (!W.call) W.tide = W.tideTo; }, shigoto: 'or_yuka', ji: '次の名を待っている。', ha: '最後の名まで聴いた。', taka: { me: [[84, 48, 6], [104, 66, 0]], mi: [[0, 0, 0], [-8, -4, 0]], fov: [50, 48] } });
  // 弔鐘の丘：水鏡の二人
  hana('boss_oto_mizukagami', { junbi: E => { const W = E.X.W; E.td9 = W.tideTo; W.tideTo = 3.2; } /* 庭の水は、画の間だけ残す（倒した後は潮が引く） */, owari: E => { E.X.W.tideTo = E.td9; }, shigoto: 'mi_wait', ji: '一人で立っている。', ha: '二人で立っている。', taka: { me: [[16, 6, 18], [18.5, 7.2, 21]], mi: [[0, .6, 0], [0, 1, 0]], fov: [50, 52] } /* 浅い水は、低い目からしか水に見えない */ });
  // 鐘待ちの浜：鋳場の火の番ゾルムンド。灰の下から
  hana('boss_kuro_kagura', { shigoto: 'kg_ubugi1', ji: '素焼きの鐘を抱いている。', ha: '低く一つ、鳴った。', taka: HAI ? /* 型から流れ下りた鉄と、空だけの鐘を見上げる（docs/114） */ { me: [[-18, 26, 31], [-21, 31, 37]], mi: [[22, 112, -250], [22, 136, -250]], fov: [58, 56] } : { me: [[66, 46, 8], [80, 62, 0]], mi: [[0, -4, 0], [6, -8, 0]], fov: [50, 50] }, ...(HAI ? { koto: [[T2 + 1.1, E => E.X.A.bell?.(1)]] /* 鐘は無いのに、低い一打が遠い海まで渡る。力で倒した時は、何も鳴らない */ } : {}) });
  // 裂け目：底荷の番ウルゴーン
  //  主を倒すと、3.2秒で船が浮き上がる（ato.js の tomaru）。画の間に浮くと、主の体だけが底に残るので、終わるまで船を止めておく
  const fune9 = E => E.X.W.sites.find(s => s.id === 'sake_tei')?.mech?.find(m => m.m === 'great_deck'), tome9 = E => { const d = fune9(E); if (d?.tomaru) { d.tomaru = 0; E.uk9 = 1; } }, hanasu9 = E => { const d = fune9(E); if (d && E.uk9) d.tomaru = 1; E.uk9 = 0; };
  hana('boss_sake_uro', { nagare: tome9, nagareM: tome9, owari: hanasu9, owariM: hanasu9, shigoto: 'ur_tsuri', ji: '手を広げている。', ha: '手を下ろした。', umi: 0, taka: { me: [[-8, 34, -42], [-10, 40, -52]], mi: [[0, 2, 0], [0, 2, 0]], fov: [52, 54] } /* 帆桁の天秤を、正面から。横からは傾きが見えない */ });
  // 座礁の嶺：船長グラスヴェン。雪が解ける
  hana('boss_shimo_shigure', { nagareM: (E, t) => { const c = E.X.R.cam.position, r9 = (a, b) => a + Math.random() * (b - a); if (t > 1.5 && t < 6) for (let i = 0; i < 12; i++) { const a = r9(0, 6.28), r = r9(2.2, 7); E.X.ctx.FX.add({ x: c.x + S(a) * r, y: c.y + r9(-.4, 2.4), z: c.z + C(a) * r }, { x: r9(-.4, .8), y: r9(-1.6, -.9), z: r9(-.5, .5) }, [.80, .85, .92, .8], r9(.022, .040), r9(.9, 1.5), .4, 0, 0, 0); } /* 降る雪。登場の画と同じ粒 */ }, siro: [[1.45, 0], [1.5, .22], [5.95, .22], [6.0, 0]], shigoto: 'sh_aizu', ji: '岸へ灯を振っている。', ha: '岸に灯が見えた。', taka: KUSARI ? { me: [[-2, 4.5, 15], [-7, 6.5, 18]], mi: [[112, 60, 50], [120, 62, 56]], fov: [62, 62] } /* 主の場から、頭上の綱・塔・空の岩（yuki_ookii.js） */ : { me: [[-56, 36, 40], [-70, 50, 50]], mi: [[2, 0, 0], [0, 0, 0]], fov: [48, 48] } });
  // 大聖堂：司教オルドレク。戦いの場の返事の輪からも、同じ順に芽吹く（ato.js の TOKORO）
  hana('boss_oldrek', { shigoto: 'o_inai', ji: '錨を担ぎなおした。', ha: '錨を床に置いた。', taka: { me: [[92, 40, 0], [116, 58, 0]], mi: [[0, 4, 0], [0, 0, 0]], fov: [48, 52] } });
  // 大聖堂：弔われぬ王ドラウン。島の岸まで
  hana('boss_saigo', { haya: 90, taka: { me: [[116, 54, -44], [152, 82, -60]], mi: [[0, 4, 0], [0, -30, 0]], fov: [46, 48] } });

  // ================ 天空の都 ================  塩の土地ではないので、主ごとに、倒した後に残る変化（tenkuu/shikake.js の atoTk・tobira・niwa）を見せる。向きの輪は都の座標
  const tk = () => [new V3(0, 900, -3120), 0], miyako = (k, o) => tasu('ha_' + k, { hana: HAYA9, len: 12.2, wa: tk, fuchi: 1.1,
    junbi(E) { const f = E.g; E.hk = f.pos.clone(); E.ga = f.face; E.log9 = undefined; const a = f.arena ?? f.pos; E.ba = new V3(a.x, f.pos.y, a.z); },
    cut: [{ ...MEN[0], t: 0, yure: .3, ...(o.men ?? {}) }, { yure: .05, miru: 0, ugokazu: 1, ...o.a, t: T1 }, { yure: .03, miru: 0, ugokazu: 1, ...o.b, t: 7.6 }, { t: 11, ato: [.3, -.2, -1.8], hajime: E => { for (const q of E.haco) q.visible = true; if (o.yaw !== undefined) { const { P, cam } = E.X; P.face = cam.yaw = o.yaw; cam.pitch = .06; cam.f = null; } } }],
    koto: [[T1 + .3, E => { E.X.W.tk.matsu = null; }, 1], ...(o.koto ?? [])],
    nagare(E, t, dt) { karada(E, dt); if (t >= T1 && !E.g.so) E.g.body.root.visible = false; /* 消えた体の、輪だけが残らないように */ o.nagare?.(E, t, dt); }, owari(E) { const { cam, W } = E.X; if (W.tk) W.tk.matsu = null; cam.pitch = .06; cam.f = null; o.owari?.(E); E.g = null; } });
  // 門の主：格子が上がり、大通りが開く
  miyako('boss_tk_mon', { yaw: -PI / 2, a: { me: [[297, 7.0, 7.5], [293, 7.4, 5]], mi: [[267, 10, 0], [262, 11, 0]], fov: [56, 52], e: 'lin' }, b: { me: [[250, 24, 0], [214, 44, 0]], mi: [[100, 22, 0], [-200, 46, 0]], fov: [56, 50], e: 'io' }, koto: [[T1 + .4, E => { E.X.A.bell?.(.5); E.yure(.5); }]] });
  // 中ほどの主：喰われていた日が、間に戻る
  miyako('boss_tk_shoku', { a: { me: [[-347, 51.4, 9], [-348, 52, 10]], mi: [[-359.5, 52, 0], [-357, 58, -2]], fov: [60, 64], e: 'lin' }, b: { me: [[-370, 63, 9], [-371, 67, 10]], mi: [[-358, 50, -1], [-356, 52, -3]], fov: [58, 62], e: 'lin' }, koto: [[T1 + .5, E => E.X.A.bell?.(.6)], [T1 + .8, E => E.X.A.play?.('amb/gust', { dB: 2 })]] });
  // 都の神：雲が割れ、見殺しにされていた六つの土地が見える
  miyako('boss_tk_kami', { a: { me: [[-400, 96, 560], [-398, 100, 575]], mi: [[-300, -560, 1240], [-296, -560, 1280]], fov: [54, 54], e: 'lin' }, b: { me: [[-396, 104, 585], [-380, 130, 640]], mi: [[-280, -700, 1500], [-200, -760, 2100]], fov: [54, 60], e: 'io' }, koto: [[T1 + .4, E => E.X.A.play?.('amb/gust', { dB: 5, r: .6 })], [7.7, E => E.X.A.bell?.(.7)]],
    nagare(E, t) { E.X.W.tk.hr9 = t < T1 ? 0 : -.30 * (1 - io((t - T1 - .5) / 3)); }, owari(E) { E.X.W.tk.hr9 = 0; } }); // 初めは雲が閉じている
  // 野の主：回っていた影が、本当の日の向きで止まり、日が一段傾く
  miyako('boss_tk_no', { men: { me: E => sagasu9(E, E.hk.clone().setY(E.hk.y + 5), [34, 27], [3.2, 2.6], [1, .88], w => .6 * C(Math.abs(Math.atan2(S(w - E.ga), C(w - E.ga))) - .7)), mi: E => E.v.copy(E.hk).setY(E.hk.y + 6), fov: [46, 42] },
    a: { me: [[902, 193, -1297], [901, 187, -1294]], mi: [[900, 146, -1322], [899, 146, -1322]], fov: [58, 54], e: 'lin' }, b: { me: [[962, 196, -1392], [986, 214, -1420]], mi: [[890, 150, -1300], [760, 140, -1100]], fov: [50, 54], e: 'io' }, koto: [[T1 + .4, E => E.oto('world/creak', E.hk, { dB: 5, r: .4 })], [6.6, E => { E.X.A.bell?.(1); E.yure(.4); }]] });
}
