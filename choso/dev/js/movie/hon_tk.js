// 天空の都の表（docs/78-movie.md §6）：都へ渡る場面が二つ（道が降りる・初めて着く）と、都の主が三体
//  光・影・段・手は、都と神々の係の物（tenkuu/hikari.js・kami_fx.js・kami_nushi.js）を、そのまま動かして写す
import { THREE } from '../engine.js';
import { clip } from '../char.js';
import { MF, STF } from '../moves_foes.js';
import { M } from '../moves.js';
import * as HI from '../tenkuu/kami_fx.js';
import { tasu } from './hon_nushi.js';
export const NAKA_TK = { HI };
export function kumuTk() {
  const { sin: S, cos: C, PI, min, max } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => min(b, max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u)), MIYAKO = new V3(0, 900, -3120), TOU = new V3(-356, 1080, -3120); // 都の真ん中と、光の集まる所
  const tk = () => [MIYAKO, 0], muki = E => { const P = E.X.P.pos; return [P, Math.atan2(TOU.x - P.x, TOU.z - P.z)]; }; // 都の中の座標（横＝東、前＝南）／主人公から都へ向かう線

  // ================ 六つの光がそろい、道が降りる ================  六つ目の巨像の頂で、一度だけ
  tasu('tk_michi', { len: 13.2, wa: muki, fuchi: 1.1,
    junbi(E) { const h = E.h = E.X.W.tk?.HK; E.i6 = h ? Object.keys(E.X.W.tk.HK.k).findIndex((_, i) => h.s.hi[5] === ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo'][i]) : -1; E.X.A.dip?.(-10, 3, 2); },
    cut: [
      { t: 0, futari: 1, me: [[.8, 6.6, -4.2], [1.4, 10.5, -8.5], [2.0, 13, -14]], mi: [[0, .8, .4], [0, 1.0, 13]], fov: [50, 56], yure: .2, miru: 0 }, // 王冠の中に立つ主人公。目が昇ると、土地が開ける
      { t: 3.4, me: [[40, 8, 16], [44, 14, 12]], mi: [[0, 2, 0], [0, 9, 8]], fov: [46, 50], e: 'io', yure: .2 },                                                              // 横から、空へ伸びる筋
      { t: 6.4, me: [[.9, 1.9, 1.4], [.8, 2.0, 1.8]], mi: E => E.v.copy(TOU).setY(1010), fov: [22, 17], e: 'lin', yure: .02, miru: 0 },                                        // 六つの筋の集まる、空の都
      { t: 8.9, futari: 1, me: [[3.8, 9.4, -10.5], [2.6, 9.0, -11.5]], mi: [[0, 5.4, 14], [0, 1.6, 7]], fov: [58, 56], e: 'io', yure: .3, miru: 0 },                                           // 光の段が、上から一枚ずつ降りて並ぶ
      { t: 12, ato: [.3, -.2, -1.6] } ],
    koto: [[.8, E => { E.X.A.bell?.(.7); E.yure(.4); E.oto('koka/wa', 'hito', { dB: 4, r: .6 }); }], [3.6, E => E.oto('amb/gust', 'hito', { dB: 4 })], [6.5, E => E.X.A.bell?.(.35)], [9.0, E => E.X.A.bell?.(.5)], [9.2, E => E.oto('koka/wa', 'hito', { dB: 0, r: 1.1 })], [10.3, E => E.oto('koka/wa', 'hito', { dB: 1, r: 1.3 })], [11.3, E => E.oto('koka/wa', 'hito', { dB: 2, r: 1.5 })]],
    nagare(E, t, dt) { const h = E.h; if (!h) return; if (t < .8 && E.i6 >= 0) h.k[E.i6] = 0; if (h.dan) h.dan.k.value = t < 8.9 ? 0 : cl((t - 8.9) / 3.1); const P = E.X.P; P.face += Math.atan2(S(muki(E)[1] - P.face), C(muki(E)[1] - P.face)) * min(1, dt * 3); },
    owari(E) { const h = E.h; if (h) { if (h.dan) h.dan.k.value = 1; if (E.i6 >= 0) h.k[E.i6] = 1; } const { P, cam } = E.X; cam.yaw = P.face; E.h = null; } });

  // ================ 巨像の頂に立った（一〜五体目。MIZU9 の内、docs/121） ================  正面：目の水が止まり、冠から空へ昇り始める → 背：都へ曲がって行く
  //  頂の人の目は冠に塞がれるので、外から見せる。二体目からは後半だけ
  const zou = E => { const q = E.zo ??= E.X.W.tk?.HK?.zouMichi; return q ? [q.p, q.a] : [E.X.P.pos, 0]; };
  tasu('tk_mizu', { len: 8.0, wa: zou, fuchi: 1,
    junbi(E) { E.h = E.X.W.tk?.HK; E.zo = E.h?.zouMichi; E.t09 = 0; },
    cut: [
      { t: 0, me: E => [[9, E.zo.h * .62, 40], [7, E.zo.h * .72, 36]], mi: E => E.v.copy(E.zo.p).setY(E.zo.p.y + E.zo.h * (.80 + .62 * io((E.t - 1.5) / 2.2))), fov: [44, 56], e: 'io', yure: .06, miru: 0, ugokazu: 1 },
      { t: 3.9, me: E => [[-62, E.zo.h * .55, -76], [-74, E.zo.h * .6, -100]], mi: E => E.v.copy(E.zo.p).lerp(TOU, .16).setY(E.zo.p.y + E.zo.h + 150), fov: [64, 68], e: 'io', yure: .06, miru: 0, ugokazu: 1 },
      { t: 7.2, ato: [.3, -.2, -1.6] }],
    koto: [[1.2, E => { E.X.A.bell?.(.6); E.yure?.(.25); }], [1.6, E => E.oto?.('koka/kuda_shio', E.zo.p, { dB: 2, r: 1.2 })], [4.0, E => E.oto?.('amb/gust', 'hito', { dB: 2 })]],
    nagare(E, t) { const h = E.h; if (!h || !E.zo) return; if (t < 1.2) { h.k[E.zo.i] = 0; const q = h.zm?.L[E.zo.z]; if (q) q.k = 0; } },
    owari(E) { const h = E.h; if (h && E.zo) h.k[E.zo.i] = 1; if (h) h.zouMichi = null; E.zo = E.h = null; } });

  // ================ 大扉か灯火に初めて触れた ================  門の上の空から、大聖堂までの都の全部。鐘の一打ごとに、灯火の光が一つずつ立つ（shikake.js の hikari4）
  tasu('tk_tomo', { len: 7.4, wa: tk, fuchi: 1,
    junbi(E) { const K = E.K4 = E.X.W.tk?.K; if (K) { K.saki4 = [0, 1, 2, 3]; K.mi4 = 4; } },
    cut: [{ t: 0, me: [[500, 118, 52], [462, 108, 44], [436, 104, 40]], mi: [[-210, 62, 22], [-230, 72, 20]], fov: [52, 48], e: 'io', yure: .1, miru: 0 }, { t: 6.4, ato: [.3, -.2, -1.6] }],
    koto: [[.9, E => E.hi4(2)], [2.0, E => E.hi4(1)], [3.1, E => E.hi4(0)], [4.2, E => E.hi4(3)]],
    nagare(E) { E.hi4 ??= i => { const K = E.K4; if (K) K.saki4 = K.saki4.filter(v => v !== i); if (!K?.s.tomo.includes(['niwa', 'sho', 'haka', 'toride'][i])) E.X.A.bell?.(.5); }; },
    owari(E) { const K = E.K4; if (K) K.saki4 = []; E.K4 = null; } });

  // ================ 初めて都に着く ================  光の台から、大橋・門・町・大聖堂。字は名だけ
  tasu('tk_miyako', { len: 19.2, wa: tk, fuchi: 1.15, yami: [[0, 1], [.5, 1], [2.0, 0]], nafuda: '天空の都', na: [14.4, 3.2],
    junbi(E) { const P = E.X.P; P.face = -PI / 2; E.X.cam.yaw = P.face; E.X.cam.pitch = .06; E.X.cam.f = null; },
    cut: [
      { t: 0, wa: 'hito', me: [[.7, 1.45, -1.7], [.5, 1.75, -2.9]], mi: [[0, 2.0, 30], [0, 4.5, 60]], fov: [46, 50], e: 'out', yure: .3, miru: 0 },  // 着いた背
      { t: 3.6, me: [[641, 3.2, 3.5], [650, 16, 7], [660, 38, 14]], mi: [[380, 14, 0], [250, 24, 0]], fov: [52, 46], e: 'io', yure: .05, miru: 0 },   // 昇ると、雲の上に橋と門
      { t: 9.4, me: [[566, -5, 60], [500, 5, 57]], mi: [[310, 26, 0], [300, 30, 0]], fov: [50, 46], e: 'lin', yure: .05, miru: 0 },                   // 雲の海の低い所から、橋の足もと
      { t: 13.8, me: [[474, 58, 104], [436, 66, 112]], mi: [[-260, 58, -6], [-290, 66, -6]], fov: [40, 35], e: 'lin', yure: .02, miru: 0 },          // 門の向こうの町と、二つの塔
      { t: 17.8, ato: [.4, -.3, -1.4] } ],
    koto: [[1.0, E => E.oto('amb/gust', 'hito', { dB: 4 })], [4.2, E => E.X.A.bell?.(.30)], [9.6, E => E.oto('amb/gust', 'hito', { dB: 5, r: .8 })], [14.0, E => E.X.A.bell?.(.5)], [16.4, E => E.X.A.bell?.(.35)]],
    owari(E) { const { cam, P } = E.X; cam.yaw = P.face; cam.pitch = .06; } });

  if (!STF.boss_tk_mon) return; // 主の体がまだ無い版では、渡る場面だけ
  // ================ 門の主：天を閉ざすガルドラム ================  扉の開く時だけ、刃が通る
  { const s = (k, o) => clip(STF.boss_tk_mon, k, o); Object.assign(M, {
    eg_gn_tatsu: s([{ t: .02, yaw: 0, tw: 0, ln: .02, hy: -.02, R: [-.46, -.06, .24], B: [0, 1, 0], L: [.40, -.40, .14], fL: [.17, 0, .06, 0], fR: [-.17, 0, -.06, 0], hh: 0, hp: .22 }, { t: 2, hp: .25 }, { t: 4, hp: .20 }], { hold: 1, len: 99 }) }); }
  tasu('boss_tk_mon', { sorou: f => (f.body.yo||f.body.mesh.visible), len: 11.0, mijikai: [7.4, 9.1], wa: 'men', kara: 0, na: [8.0, 1.6], tatsu: 15,
    cut: [
      { t: 0, me: [[0, 1.3, 12.6], [0, 1.4, 11.2]], mi: [0, 3.3, 0], fov: [40, 38], yure: 0, e: 'lin' },                       // 閉じた門のように立つ
      { t: 2.7, me: [[.5, 3.7, 4.4], [.25, 3.8, 3.7]], mi: ['chest', 0, 0, .3], fov: [38, 34], yure: .3, e: 'lin' },           // 扉の合わせ目から、光が漏れて、閉じる
      { t: 4.7, wa: 'ma', futari: 1, me: E => [[-1.5, 1.5, E.dP + 3.0], [-1.3, 1.55, E.dP + 2.7]], mi: E => E.v.copy(E.f.pos).setY(E.f.pos.y + 2.9), fov: [48, 46], yure: .5 }, // 打つ時だけ、開く
      { t: 7.3, wa: 'ima', me: [[-1.7, .6, 6.6], [-1.3, .8, 7.8]], mi: ['chest', 0, .4, 0], fov: [54, 57], e: 'out' },
      { t: 9.5, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
    sei: [[0, 'eg_gn_tatsu', .4], [4.75, 'gn_otosu'], [7.35, 'gn_hoeru']], muku: [[4.0, 5.9, 2]],
    koto: [[.9, E => E.oto('world/chain', null, { dB: 3, r: .5 })], [2.9, E => E.oto('world/gate_stone', 'chest', { dB: 4, r: .8 })], [4.25, E => { E.X.A.clang?.(1.2); E.yure(.4); }], [4.95, E => E.oto('world/gate_iron', 'chest', { dB: 7, r: .7 })], [6.28, E => { E.X.A.slam?.(1); E.yure(1.2); const f = E.f, a = f.face; E.X.ctx.dust(f.pos.clone().add(new V3(S(a) * 4.6, .1, C(a) * 4.6)), 34, 2.2); }], [7.0, E => E.X.A.clang?.(1)],
      [7.4, E => E.okosu(0), 1], [8.3, E => { E.oto('v_giant/alert', 'head', { dB: 9, r: .5, w: 1.6 }); E.yure(.8); }]],
    nagare(E, t) { const f = E.f, k = t < 2.9 ? 0 : t < 4.2 ? .13 * io((t - 2.9) / .9) : t < 4.9 ? .13 * (1 - io((t - 4.2) / .10)) : t < 6.7 ? io((t - 4.9) / .35) : t < 7.5 ? 1 - io((t - 6.7) / .3) : io((t - 7.5) / .6); f.hi9 = k; const d = f.hdt; f.hdt = 0; f.after?.(); f.hdt = d; } });

  // ================ 中ほどの主：日喰みの聖女メルグレイア ================  日が欠けたら、光の落ちる所へ
  { const s = (k, o) => clip(STF.boss_tk_shoku, k, o); Object.assign(M, {
    eg_sk_oriru: s([{ t: .02, yaw: 0, tw: 0, ln: .22, hy: -.10, hp: .5, hh: 0, R: [-.16, -.10, .30], B: [0, 1, .1], L: [.16, -.10, .30], fL: [.06, 0, .06, .2], fR: [-.06, 0, .0, .3] }, { t: 1.0 }, { t: 2.6, ln: .02, hy: .02, hp: .16, fL: [.05, 0, .06, .7], fR: [-.06, 0, -.10, .9], e: 'io' }, { t: 3.6, hp: -.06, R: [-.34, -.20, .24], L: [.34, -.20, .24] }], { hold: 1, len: 99 }) }); }
  tasu('boss_tk_shoku', { sorou: f => (f.body.yo||f.body.mesh.visible), len: 12.2, mijikai: [9.0, 10.7], wa: 'men', kara: 0, na: [9.3, 1.6], tatsu: 8.2,
    cut: [
      { t: 0, me: [[4.9, .9, 4.6], [4.3, 1.0, 4.2]], mi: [[0, 1.5, 0], [0, 1.9, 0]], fov: [42, 40], yure: .2, e: 'lin' },      // 裾が床から離れ、影が遠のく
      { t: 3.0, me: [[1.2, 3.6, 4.4], [.8, 4.0, 3.7]], mi: ['head', 0, .08, 0], fov: [36, 33], yure: .3 },                      // 金の面と、黒い日輪
      { t: 5.5, wa: 'ma', futari: 1, me: [[3.4, 9.6, 9.6], [2.8, 11.0, 9.9]], mi: [[0, .6, 3.4], [0, .3, 3.8]], fov: [60, 62], e: 'lin', yure: .1 },   // 床が暗く喰われ、丸い光だけが残る。主人公は、その中
      { t: 9.0, wa: 'ma', futari: 1, me: E => [[-2.9, 1.3, E.dP + 2.3], [-2.6, 1.4, E.dP + 2.0]], mi: E => E.v.copy(E.f.pos).lerp(E.X.P.pos, .35).setY(E.f.pos.y + 2.3), fov: [44, 41], yure: .4 },
      { t: 11.0, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
    sei: [[0, 'eg_sk_oriru', .4], [4.5, 'sk_kurau'], [8.95, 'sk_hoeru']], muku: [[8.9, 11, 2]],
    koto: [[1.0, E => E.oto('foley/cape', null, { dB: 5, r: .7 })], [3.1, E => E.oto('breath/in_soft', 'head', { dB: 5, r: .8 })], [6.4, E => { const f = E.f, ar = f.arena, P = E.X.P.pos, W = [{ x: P.x, z: P.z, r: 2.7 }, ...[2.2, -1.7].map(q => { const a = E.aP + q; return { x: f.pos.x + S(a) * 10, z: f.pos.z + C(a) * 10, r: 2.7 }; })]; E.X.A.bell?.(1); E.yure(.5); HI.yami(f, { R: min(ar.w, ar.l, 22), T: 5.0, x: ar.x, z: ar.z, ana: () => W, end() { } }); }],
      [8.9, E => E.okosu(0), 1], [9.2, E => { E.oto('v_monk/alert', 'head', { dB: 9, r: .82, w: 1.6 }); }]],
    nagare(E, t) { const f = E.f; f.uki = .30 * io((t - 1.0) / 1.7) + .03 * S(t * 1.1) * io(t - 2.7); f.rise = max(0, f.uki); f.kb = .3 + .5 * io((t - 1) / 2) + .7 * io((t - 6.2) / .4) * (1 - io((t - 9) / 1)); f.rin.rotation.z += .004; const G = f.kasa; if (G) { G.material.opacity = min(1, f.kb * .65); G.scale.setScalar(1.9 + .7 * f.kb); } } });

  // ================ 都の神：見殺しの神 ================  大きさ。床に着いた手だけが、斬れる
  { const s = (k, o) => clip(STF.boss_tk_kami, k, o); Object.assign(M, {
    eg_km_suwaru: s([{ t: .02, hp: -.10, ln: 0 }, { t: 5.0, hp: -.10 }, { t: 7.2, hp: .40, ln: .16, e: 'io' }, { t: 12, hp: .42 }], { hold: 1, len: 99 }) }); }
  tasu('boss_tk_kami', { sorou: f => performance.now() - (f.mt9 ??= performance.now()) > 1500, len: 12.4, mijikai: [9.4, 10.9], wa: 'ma', kara: 0, na: [9.7, 1.5], tatsu: 17, fuchi: 1.1,
    junbi(E) { const P = E.X.P.pos, a = E.aP, W = E.X.W, at = (x, z) => { const p = new V3(P.x + C(a) * x + S(a) * z, 0, P.z - S(a) * x + C(a) * z); p.y = W.ground(p.x, p.z, P.y + 2); return p; }; E.ta = at(-3.0, -1.4); E.tb = at(1.2, -4.6); E.tq = E.f.te?.find(q => q.s > 0); },
    cut: [
      { t: 0, me: E => [[1.6, .8, E.dP + 3.8], [1.2, .9, E.dP + 3.2]], mi: E => E.v.copy(E.X.P.pos).lerp(E.ta, .62).setY(E.ta.y + 1.15), fov: [46, 44], yure: .2, e: 'lin' },                  // 主人公の脇の、白い岩
      { t: 2.6, me: E => [[2.6, .5, E.dP + 1.6], [2.4, .5, E.dP + 2.2]], mi: E => E.v.copy(E.tq?.g.position ?? E.ta), fov: [56, 60], yure: .3, oi: 9, miru: 0 },                                  // 指が動き、岩が浮く。手だった
      { t: 4.8, futari: 1, me: E => [[.5, .7, E.dP + 4.6], [.3, .9, E.dP + 5.4]], mi: E => E.v.copy(E.X.P.pos).setY(E.X.P.pos.y + 1).lerp(E.w9.copy(E.f.pos).setY(E.f.pos.y + E.f.h * .72), io((E.t - 5.0) / 1.4)), fov: [58, 60], yure: .1 }, // 見上げる
      { t: 7.3, ugokazu: 0, me: E => [[7.0, 1.5, E.dP - .6], [7.2, 1.7, E.dP - .2]], mi: E => E.v.copy(E.X.P.pos).lerp(E.tb, .6).setY(E.tb.y + 1.5), fov: [52, 52], yure: .4 },                    // 手が落ち、床に残る
      { t: 9.4, wa: 'men', me: E => [[2.2, E.f.h * .62, 10.5], [1.4, E.f.h * .66, 9.4]], mi: ['head', 0, 0, 0], fov: [36, 34], yure: .3 },
      { t: 11.3, ato: [.3, -.15, -2.4], hajime: E => E.mukeru() } ],
    sei: [[0, 'eg_km_suwaru', .4]], koto: [[1.4, E => E.oto('amb/moan', E.ta, { dB: 2, r: .5 })], [2.9, E => { E.oto('world/rockfall', E.ta, { dB: 6, r: .6 }); E.X.ctx.dust(E.ta, 26, 1.8); }], [5.1, E => E.oto('amb/gust', null, { dB: 5, r: .5 })], [8.12, E => { E.X.A.slam?.(1); E.yure(1.6); E.X.ctx.dust(E.tb, 40, 2.8); E.X.ctx.ring(E.tb.clone(), 4.2, 9, 0); }],
      [9.4, E => E.okosu(0), 1], [9.6, E => { E.oto('v_giant/alert', 'head', { dB: 9, r: .36, w: 1.6 }); E.yure(.5); }]],
    nagare(E, t, dt) { E.w9 ??= new V3(); const f = E.f, q = E.tq; if (!q) return; q.busy = 1; const y = 3.2, u = io((t - 3.3) / 1.4); if (t < 7.3) { q.kata('hira'); q.k = 60; q.p.copy(E.ta); q.p.y += .52 + .10 * S(max(0, t - 2.7) * 9) * (1 - u) * io((t - 2.7) / .2) + u * 9; q.e = [.10 - .3 * u, f.face, 0]; } else { const d = cl((t - 7.75) / .37); q.k = 60; q.p.copy(E.tb); q.p.y += .52 + (1 - d ** 3) * 8; q.e = [.10, f.face, 0]; } if (t < .1 || t >= 7.3 && t < 7.35) q.g.position.copy(q.p); },
    owari(E) { for (const q of E.f.te ?? []) { q.busy = 0; q.k = 2; } } });

  // ================ 野の主：日縛りのバルドゥーム ================  影の掛かった腕だけ、灯が消えて落ちる。日へ出ると戻る
  //  灯の消え方は、戦いの時と同じ物（kami_no.js の hieru）。先に起こしておき、立つ所（no_okiru の 1.6秒）の手前で止めて、柱の影だけを決めた角へ回す
  //  角：南西の柱の影は、144〜153度の間だけ長い腕を通り、体には掛からない
  if (STF.boss_tk_no) tasu('boss_tk_no', { sorou: f => f.so && performance.now() - (f.mt9 ??= performance.now()) > 1500, len: 11.8, mijikai: [7.7, 10.2], wa: 'men', kara: 0, na: [8.8, 1.7], tatsu: 46, fuchi: 1.1,
    junbi(E) { E.n9 = E.X.W.tk?.niwa ?? null; E.oc = E.ob = 0; E.od = undefined; E.rt = E.f.parts?.find(p => p.b === 5); E.f.hdt = 0; },
    cut: [
      { t: 0, me: [[2, 47, 37], [1, 39, 34]], mi: [[0, 0, 11], [-1, 0, 10]], fov: [56, 52], e: 'lin', yure: .02, miru: 0 },           // 真上近くから：寝た輪は日時計、柱の影は針
      { t: 2.6, me: [[3.4, 1.2, 20.6], [2.8, 1.1, 19.8]], mi: [[-3.0, 2.3, 10.5], [-3.3, 2.2, 11]], fov: [52, 48], e: 'lin', yure: .1, miru: 0 }, // 床の低い所から：影の縁が、灯の入った腕へ寄る
      { t: 5.6, me: [[2.2, .8, 19.4], [1.8, .7, 19.0]], mi: [[-3.4, 1.5, 10.5], [-3.0, 3.2, 9.5]], fov: [54, 56], yure: .1, miru: 0 },    // 影が離れ、灯が戻り、腕が上がる
      { t: 7.7, wa: 'ma', futari: 1, me: E => [[-1.7, 1.0, E.dP + 3.6], [-1.3, 1.2, E.dP + 3.0]], mi: E => E.v.copy(E.f.pos).setY(E.f.pos.y + 3 + 5 * io((E.t - 7.7) / 2)), fov: [40, 37], yure: .1 }, // 立つ
      { t: 10.5, ato: [.3, -.15, -2.4], hajime: E => E.mukeru() } ],
    koto: [[.7, E => E.okosu(0), 1], [.9, E => E.X.A.bell?.(.6)], [2.5, E => E.oto('world/creak', E.f.pos, { dB: 6, r: .5 })], [7.75, E => { E.X.A.bell?.(1); E.oto('world/gate_stone', E.f.pos, { dB: 8, r: .55 }); E.yure(.5); E.X.ctx.dust(E.f.pos, 60, 4); }], [8.8, E => { E.oto('v_giant/alert', 'chest', { dB: 9, r: .30, w: 1.6 }); E.yure(.5); }], [9.7, E => { E.X.A.slam?.(.7); E.yure(.6); }]],
    nagare(E, t, dt) { const f = E.f, so = f.so, q = E.rt; f.hdt = dt; if (!so) return; so.hi += ((t > .9 ? 1 : 0) - so.hi) * min(1, dt * 2.2); if (t >= 7.7) { if (E.ob !== 3) { E.ob = 3; if (f.cn === 'no_okiru') f.t = max(f.t, 1.6); } return; }
      if (E.n9) E.n9.th = (152 / 180 + .25) * PI + (t - 4) * (t < 4 ? .10 : .14); if (f.cn === 'no_okiru') f.t = min(f.t, .5);
      if (q && t > 5.3) q.sa = max(0, q.sa - dt * .9); const hi = q && q.sa > .4; if (hi && !E.oc) E.oc = t; so.tm = max(so.tm, .35 * so.hi); let y = .95 * io((t - 1.9) / 1.3); /* 冷えは本当は 2.5秒残る。画の中だけ早める */
      if (E.oc) { const u = cl((t - E.oc - .60) / .40); y *= 1 - u ** 2; if (u >= 1 && E.ob !== 2) { E.ob = 2; const p = f.wo(so.te, new V3()).setY(f.pos.y + .1); E.X.A.slam?.(1); E.X.A.clang?.(.8); E.yure(1); E.X.ctx.dust(p, 26, 2.2); } if (!hi && u >= 1) E.od ??= t; if (E.od) y = 1.15 * io((t - E.od) / 1.2); }
      so.te.set(S(-.32) * 14 / 2.85, .088 + y, C(-.32) * 14 / 2.85); so.tl.set(2.3, .12, .9); },
    owari(E) { E.od = undefined; E.n9 = null; } });
}
