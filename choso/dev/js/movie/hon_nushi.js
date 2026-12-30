// 主の登場の表（docs/78-movie.md §3）。一体ずつ、構図・間・音を変える。登場で見せる事は「何に気づく相手か」「何をすれば隙ができるか」の一つだけ
//  向きの輪 men：主の正面が前（z）、主の右手の逆が横（x）。ma：主から主人公へ向かう線が前。数字は m
//  天空の都の主など、後から足す主は、同じ形の表を足す（tasu('boss_tk_mon', {…})）。書かれていない主は、今までどおりに始まる
import { THREE } from '../engine.js';
import { clip } from '../char.js';
import { MF, STF } from '../moves_foes.js';
import { M, ST } from '../moves.js';
const { sin: S, cos: C, PI } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u)), rnd = (a, b) => a + Math.random() * (b - a);
const on = b => (k, o) => clip(b, k, o), HIZA = { hy: -.40, fL: [.17, .0, .26, 0], fR: [-.17, .02, -.30, .9] }; // 片膝
export const HON = {};
export const NAKA = { THREE, clip, MF, STF, ST, M }; // 撮る道具が、表だけを差し替えるための口
/** 主を足す：tasu(種の番号, 表) */
export const tasu = (k, d) => { d.id = k; for (const n of ['koto', 'sei', 'hito']) d[n]?.sort((a, b) => a[0] - b[0]); HON[k] = d; };

// 主人公の芝居
const mono = (k, o) => clip(ST.player, k, o), ME = {
  mabushii: mono([{ t: .30, L: [.10, .34, .34], ln: .10, hp: .18, tw: .12, e: 'out' }, { t: 1.6, L: [.09, .35, .33] }, { t: 2.2 }], { hold: 1, len: 99 }), // 光に手をかざす
};

/** 表を組む。主の構え（STF）は敵の部品と一緒に後から届くので、初めて主の前へ来た時に一度だけ呼ぶ */
export function kumu() {
// ================ 海の骸：夜灼きのハルヴァン ================  灯に見つかると、裁きが落ちる
//  見せる事：灯は、探している。見つかった時に色が変わる
{ const s = on(STF.boss_salt); Object.assign(M, {
  eg_sa_neru: s([{ t: .02, ...HIZA, yaw: 0, tw: 0, ln: .50, hp: .62, hh: -.10, two: 0, R: [-.44, .02, .30], B: [-.10, 1, .12], L: [.18, -.34, .30], sd: .03 }, { t: 1.5, sd: -.035, hp: .58 }, { t: 3.0, sd: .03, hp: .62 }], { hold: 1, len: 99 }),
  // 杖にすがって、灯だけが先に起きる。体は後から
  eg_sa_okiru: s([{ t: .55, hp: -.02, hh: -.62, ln: .40 }, { t: 1.5, hy: -.20, ln: .16, hh: -.40, L: [.40, -.10, .24], fL: [.19, 0, .22, 0], fR: [-.21, .02, -.26, .5] }, { t: 2.45, hy: -.04, ln: .04, hh: 0, hp: .10 }], { hold: 1, len: 99 }),
}); }
tasu('boss_salt', { len: 10.2, mijikai: [7.0, 8.7], wa: 'ma', na: [7.7, 1.9],
  cut: [
    { t: 0, wa: 'men', me: [[2.1, 2.6, 4.3], [1.4, 2.9, 3.4]], mi: ['head', 0, .30, 0], fov: [38, 34], yure: .6, e: 'lin' },       // 消えかけた灯
    { t: 2.7, me: E => [[-2.4, 5.8, -5.6], [-1.6, 5.4, -5.0]], mi: E => E.v.copy(E.f.pos).lerp(E.X.P.pos, .55).setY(E.f.pos.y + 1.2), fov: [50, 46], e: 'lin' }, // 肩ごしに、灯が場を掃く
    { t: 5.0, me: E => [[.75, 1.25, E.dP + 2.3], [.55, 1.35, E.dP + 1.9]], mi: ['head', 0, .2, 0], fov: [34, 31], yure: .8, futari: 1 },              // 照らされた背
    { t: 6.7, me: [[-1.5, .55, 5.4], [-1.1, .75, 6.3]], mi: ['chest', 0, .55, 0], fov: [50, 54], e: 'out', roll: [.03, -.01] },            // 見上げる
    { t: 9.0, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_sa_neru', .5], [2.6, 'eg_sa_okiru'], [6.55, 'bs_roar']], muku: [[4.6, 6.6, 1.6]],
  hito: [[5.0, ME.mabushii]],
  koto: [[.5, E => E.oto('world/creak', 'head', { dB: 2, r: .7 })], [2.0, E => E.oto('world/creak', 'head', { dB: 4, r: .82 })], [2.75, E => { E.oto('world/chain', 'head', { dB: 5, r: .7 }); E.oto('foley/plate_big', null, { dB: 3, r: .7 }); }],
    [4.95, E => { E.oto('v_salt/tell_bs_beam', 'head', { dB: 6 }); E.oto('koka/wa', 'hito', { dB: 2, r: .8 }); }], [7.55, E => { E.okosu(); E.X.A.roar({ p: E.basho('head') }); E.yure(.9); E.tsuchi(null, 34, 2); }, 1]],
  // 灯の筋：左の端から場を掃き、主人公を見つけて止まる。見つけた時に、黄から赤へ
  nagare(E, t) {
    const f = E.f, B = f.beams?.[0], o = f.body.wp('head', new V3()); o.y += .29 * f.sc; const k = t < 2.7 ? .10 + .05 * S(t * 7.3) * S(t * 2.9) : t < 5 ? .5 + .5 * io((t - 2.7) / .8) : 1.25, m = io((t - 5) / .35);
    f.core?.material.color.setRGB(9 * k, 6 * k * (1 - .55 * m), 2.6 * k * (1 - .7 * m)); f.body.yo?.material.yU?.yG.value.setRGB(3.4, 1.9 * (1 - .55 * m), .70 * (1 - .7 * m)).multiplyScalar(Math.min(1.5, .12 + .88 * k)); if (f.glow) { f.glow.material.opacity = Math.min(1, k * .8); f.glow.scale.setScalar(.7 + k * .55); } f.lt = k;
    { const g = f.glow, m2 = m * (1 - io((t - 6.5) / .2)); if (g && E.i === 2) { g.scale.setScalar(1.4 + 4.2 * io((t - 4.8) / .35)); g.material.color.setRGB(1.6 + .8 * m2, 1.0 - .72 * m2, .42 - .38 * m2); } else g?.material.color.setRGB(1.6, 1.0, .42); } /* 照らされた画は、筋でなく、目に入る光の玉で */
    if (!B) return; const al = E.i > 1 ? 0 : io((t - 2.7) / .5); B.visible = al > .01; if (!B.visible) return; const a = E.aPima() - 1.75 * (1 - io((t - 2.9) / 2.05)), P = E.X.P.pos, r = Math.max(7, E.dP);
    B.position.copy(o); B.rotation.set(Math.atan2(o.y - P.y - 1.1, r), a, 0, 'YXZ'); B.mat.uniforms.a.value = al * (.75 + .5 * m); B.mat.uniforms.c.value.setRGB(2.6 + 1.2 * m, 1.75 - 1.1 * m, .8 - .6 * m);
  },
  owari(E) { E.f.glow?.material.color.setRGB(1.6, 1.0, .42); for (const b of E.f.beams ?? []) { b.visible = false; b.mat.uniforms.c.value.setRGB(2.6, 1.75, .8); } E.f.beamT = E.X.T - 8; } });

// ================ 息止めの森：聴罪の母オルセイン ================  目は見えない。鳴った所を叩く
//  見せる事：崩れた石の音へ腕が落ち、その間、主人公には気づかない。靴の一鳴りで、顔がこちらを向く
{ const s = on(STF.boss_ashi_orusu); Object.assign(M, {
  eg_or_nemu: s([{ t: .02, hy: -.36, ln: .34, hp: .50, R: [-.20, .10, .24], L: [.20, .10, .24], hh: 0, yaw: 0, tw: 0 }, { t: 1.6, ln: .37, hp: .54 }, { t: 3.2, ln: .34, hp: .50 }], { hold: 1, len: 99 }),
  eg_or_mimi: s([{ t: .16, hh: 1.15, hp: -.16, ln: .18, tw: .25, e: 'q' }, { t: .55, hh: 1.10 }, { t: .9, hy: -.30, ln: .28, hh: .3, R: [-.34, .0, .20] }], { hold: 1, len: 99 }),
  // 腕を床に付けたまま、顔だけが起きる
  eg_or_miru: s([{ t: .02, ln: .74, hy: -.36, yaw: .10, tw: .15, R: [-.10, -.44, .54], L: [.34, -.30, .36], fL: [.24, 0, .46, 0], fR: [-.24, .02, -.30, .5], hp: .3, hh: .2 }, { t: .45, hp: .28 }, { t: .60, hp: -.62, hh: -.05, e: 'q' }, { t: 1.6, hp: -.66, hh: .05 }], { hold: 1, len: 99 }),
}); }
tasu('boss_ashi_orusu', { len: 10.6, mijikai: [7.7, 9.3], wa: 'ma', na: [8.3, 1.4],
  junbi(E) { const f = E.f, a = E.aP + .62, r = Math.min(8.5, E.dP * .72), W = E.X.W; E.q = f.pos.clone().add(new V3(S(a) * r, 0, C(a) * r)); E.q.y = W.ground(E.q.x, E.q.z, f.pos.y + 2); E.X.A.dip?.(-16, 2.8, 1.2); },
  cut: [
    { t: 0, me: E => [[1.5, 1.55, E.dP + 2.7], [1.3, 1.6, E.dP + 2.3]], mi: E => E.v.copy(E.p0).setY(E.p0.y + 2.6), fov: [44, 42], yure: 0, e: 'lin', futari: 1 },   // 遠い。何も鳴らない
    { t: 2.6, wa: 'men', me: [[2.7, 3.5, 3.0], [2.5, 3.6, 2.8]], mi: ['head', 0, 0, 0], fov: [34, 32], yure: .3 },                                       // 耳
    { t: 4.2, wa: 'men', me: E => { const d = E.q.clone().sub(E.p0), a = E.a0, x = C(a) * d.x - S(a) * d.z, z = S(a) * d.x + C(a) * d.z, l = Math.hypot(x, z), k = (l + 2.7) / l; return [[x * k + .9, .8, z * k], [x * k + .8, .9, z * k]]; }, mi: ['chest', 0, -.5, 0], fov: [60, 56], oi: 7 }, // 落ちて来る腕の、すぐ向こう
    { t: 6.4, wa: 'hito', me: [[.75, .24, .85], [.6, .22, .75]], mi: [0, .10, .05], fov: [34, 32], yure: 0 },                                             // 靴
    { t: 7.6, wa: 'ima', me: [[.5, 1.5, 6.4], [.3, 1.6, 5.4]], mi: ['head', 0, 0, 0], fov: [34, 30], e: 'out', yure: .5 },                                // こちらを向く顔
    { t: 9.4, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_or_nemu', .4], [3.5, 'eg_or_mimi'], [4.25, 'or_slam'], [6.4, 'eg_or_miru', 0], [9.7, 'or_stuck']],
  koto: [[3.35, E => { E.oto('world/rockfall', E.q, { dB: 8, r: 1.2 }); E.X.ctx.dust(E.q, 14, .9); }], [3.5, E => E.oto('breath/in_soft', 'head', { dB: 6, r: .5 })], [4.3, E => E.oto('foley/cloth_big', null, { dB: 6, r: .6 })],
    [5.5, E => { E.X.A.slam?.(1); E.yure(1); E.X.ctx.ring(E.q.clone(), 2.4, 7, 0); E.X.ctx.dust(E.q, 34, 2); }], [6.35, E => E.X.A.dip?.(-16, 1.0, .5)],
    [7.0, E => { E.oto('step/gravel', 'hito', { dB: 12, r: .9 }); E.X.ctx.ring(E.X.P.pos.clone(), 1.7, 4, 0); }], [8.2, E => { E.okosu(); E.yure(.35); }, 1]],
  hito: [[6.9, clip(ST.player, [{ t: .14, fR: [-.15, .05, .02, .15], hy: -.03, e: 'out' }, { t: .30, fR: [-.16, 0, .12, 0], hy: -.04 }, { t: 1.2 }], { hold: 1, len: 99 })]],
  nagare(E, t, dt) { const f = E.f; if (t > 4.3 && t < 5.48) { const x = E.q.x - f.pos.x, z = E.q.z - f.pos.z, l = Math.hypot(x, z), a = Math.atan2(x, z); f.turn(a, 6, dt); const v = cl((l - 2.5) / Math.max(.10, 5.48 - t), 0, 12); if (v > .1) E.X.W.move(f.pos, x / l * v * dt, z / l * v * dt, f.r); } else if (t > 7.5 && t < 8.3) f.turn(E.aPima(), 3.2, dt); } });

// ================ 溺れ都：独りの双騎士 ================  二人のうち、水の輪が立つのは一人だけ
{ const s = on(STF.boss_oto_mizukagami); Object.assign(M, {
  eg_mi_tatsu: s([{ t: .02, ...HIZA, ln: .30, hp: .40, yaw: 0, tw: 0, two: 0, hh: 0, R: [-.16, -.20, .40], B: [0, -1, .1], L: [.14, -.10, .36] }, { t: .9 }, { t: 2.0, hy: -.02, ln: .02, hp: 0, fL: [.12, 0, .08, 0], fR: [-.12, 0, -.08, 0], R: [-.05, .10, .34], B: [0, 1, .02], two: .8 }], { hold: 1, len: 99 }),
  eg_mi_rei: s([{ t: .02, yaw: 0, tw: 0, ln: .02, hy: -.02, two: .8, hh: 0, hp: 0, R: [-.05, .10, .34], B: [0, 1, .02], fL: [.12, 0, .08, 0], fR: [-.12, 0, -.08, 0] }, { t: .9, ln: .66, hp: .50, hy: -.05 }, { t: 1.7, ln: .68 }, { t: 2.4, ln: .0, hp: -.04, hy: -.02 }, { t: 3.5 }], { hold: 1, len: 99 }),
  eg_mi_muku: s([{ t: .35, hh: .0, R: [-.30, -.22, .24], B: [-.40, -.55, .72], two: 0, L: [.24, -.34, .16], yaw: 0, ln: .06, e: 'q' }, { t: 1.4, ln: .10 }], { hold: 1, len: 99 }),
}); }
tasu('boss_oto_mizukagami', { terasu: [[0, 1], [2.45, 1], [2.5, 1.7], [4.55, 1.7], [4.6, 1]], tatsu: 9.5, len: 11.0, mijikai: [8.3, 9.7], wa: 'men', na: [8.6, 1.6],
  cut: [
    { t: 0, me: [[1.5, .74, 2.9], [1.1, .70, 2.6]], mi: [[0, .30, 0], [0, .42, 0]], fov: [40, 36], yure: .3, e: 'lin' },                                     // 足もとの水の輪
    { t: 2.5, me: [[0, 1.75, 4.4], [0, 1.8, 3.8]], mi: ['chest', 0, .05, 0], fov: [36, 34], yure: 0, e: 'lin' },                                           // 誰もいない前へ、礼をする
    { t: 4.6, me: [[7.2, 1.25, 1.7], [6.4, 1.2, 1.7]], mi: [0, 1.25, 1.7], fov: [40, 38], yure: 0, e: 'lin' },                                             // 横から見ると、二人いる
    { t: 7.0, me: [[2.6, .42, -.9], [2.6, .42, 3.6]], mi: [[0, .22, .1], [0, .22, 3.3]], fov: [38, 38], yure: 0 },                                         // 輪は、片方にだけ立つ
    { t: 8.3, wa: 'ma', me: [[2.0, .85, 5.6], [1.7, .95, 6.4]], mi: E => E.v.copy(E.f.pos).lerp(E.f.sh8?.pos ?? E.f.pos, .5).setY(E.f.pos.y + 1.55), fov: [46, 48], e: 'out' },
    { t: 9.8, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_mi_tatsu', .3], [2.7, 'eg_mi_rei'], [4.6, 'eg_mi_rei', 0], [8.3, 'eg_mi_muku']], muku: [[8.25, 9.8, 7]],
  koto: [[.3, E => E.oto('water/drip', null, { dB: 6 })], [1.1, E => E.oto('water/drip', null, { dB: 5, r: .9 })], [1.0, E => E.oto('foley/plate', null, { dB: 4, r: .85 })], [1.9, E => E.oto('water/drip', null, { dB: 6 })], [3.0, E => E.oto('foley/leather', null, { dB: 4, r: .8 })],
    [1.0, E => { E.kyoku(0); E.okosu(0); E.atama(2); E.matu = 0; }, 1], [4.62, E => { E.kyoku(1); E.f.sh8?.play('eg_mi_rei', 0); E.oto('water/drip', null, { dB: 7, r: .7 }); }], [6.7, E => E.oto('foley/plate', null, { dB: 4, r: .8 })], [7.1, E => E.oto('water/drip', null, { dB: 7 })], [7.6, E => E.oto('water/drip', null, { dB: 5, r: 1.1 })],
    [8.3, E => { E.f.sh8?.play('eg_mi_muku'); E.oto('foley/plate_big', null, { dB: 6, r: .85 }); }], [8.7, E => { E.oto('v_knight/alert', 'head', { dB: 7, r: .82 }); E.oto('v_knight/alert', 'head', { dB: 4, r: .78, delay: .16 }); }]],
  nagare(E, t, dt) { const f = E.f, s = f.sh8, m = f.wat8, W = E.X.W; if (m) { m.position.set(f.pos.x, f.pos.y + .07, f.pos.z); m.visible = true; m.material.uniforms.a.value = .55 + .45 * S(t * 1.7) ** 2; }
    if (t > (E.w9 ?? 0)) { E.w9 = t + .85; if (t < 9.6) E.X.ctx.ring(f.pos.clone(), 1.5, 2.0, 0); }
    if (t > 4.5 && t < 4.6 && s?.body?.root?.userData?.mada && (E.matu += dt) < 2.5) E.t = 4.5; // 二人目の体が揃うまで、礼の画で待つ
    if (s && !s.dead) { { const n = t < 4.6 ? 1 : 2; if (s.eg !== n) { s.eg = n; const r = n < 2 ? 8 : 3.4; /* 横から見る画までは、目の後ろに居る（絵と式を先に揃える） */ s.pos.set(E.p0.x + S(E.a0) * r, 0, E.p0.z + C(E.a0) * r); s.pos.y = W.ground(s.pos.x, s.pos.z, f.pos.y + 1); s.face = E.a0 + PI; } } if (t > 8.25) s.turn(Math.atan2(E.X.P.pos.x - s.pos.x, E.X.P.pos.z - s.pos.z), 7, dt); s.go(dt, 0, 0); s.anim(dt); } },
  owari(E) { const s = E.f.sh8; if (s) { s.cd = 1.8; if (s.c?.hold) { s.from.set(s.buf); s.c = null; s.cn = ''; } } } });

// ================ 火葬の浜：火孕みのガグラード ================  熱いうちは刃が通らない。火を投げると、冷える
{ const s = on(STF.boss_kuro_kagura); Object.assign(M, {
  eg_kg_fuigo: s([{ t: .02, hy: -.38, ln: .56, hp: .55, yaw: 0, tw: 0, hh: 0, R: [-.26, -.34, .34], L: [.26, -.34, .34], fL: [.20, 0, .26, 0], fR: [-.20, .02, -.28, .9] }, { t: .7, ln: .46 }, { t: 1.3, ln: .58 }, { t: 2.0, ln: .42 }, { t: 2.6, ln: .56 }], { hold: 1, len: 99 }),
  eg_kg_okiru: s([{ t: .5, ln: .66, hy: -.42, hp: .2 }, { t: 1.5, hy: -.04, ln: .02, hp: -.35, R: [-.46, -.16, .22], L: [.46, -.16, .22], fL: [.20, 0, .10, 0], fR: [-.20, 0, -.14, .05], e: 'io' }, { t: 2.2, ln: .06 }], { hold: 1, len: 99 }),
  eg_kg_same: s([{ t: .35, ln: .50, hy: -.20, hp: .45, R: [-.18, -.10, .40], L: [.30, -.40, .30], e: 'q' }, { t: 1.2, ln: .44, R: [-.18, -.02, .42] }], { hold: 1, len: 99 }), // 黒くなった手を見る
}); }
tasu('boss_kuro_kagura', { len: 11.2, mijikai: [8.2, 9.9], wa: 'ma', na: [8.7, 1.5],
  junbi(E) { const P = E.X.P.pos, a = E.aP; E.q = P.clone().add(new V3(C(a) * 3.4 - S(a) * 1.2, 0, -S(a) * 3.4 - C(a) * 1.2)); E.q.y = E.X.W.ground(E.q.x, E.q.z, P.y + 2); E.h0 = E.f.heat; },
  cut: [
    { t: 0, wa: 'men', me: [[1.9, 2.0, 4.0], [1.2, 2.1, 3.3]], mi: ['chest', 0, 0, 0], fov: [36, 32], yure: .5, e: 'lin' },                                 // 黒い体の芯に、火が入る
    { t: 2.7, wa: 'men', me: [[-7.5, 1.0, 1.5], [-6.6, 1.5, 3.2]], mi: ['chest', 0, .1, 0], fov: [48, 48], e: 'lin', roll: [-.02, .01] },                  // 立つ
    { t: 4.4, futari: 1, me: E => [[-1.3, 1.5, E.dP + 2.8], [-1.1, 1.55, E.dP + 2.5]], mi: E => E.v.copy(E.f.pos).lerp(E.X.P.pos, .5).setY(E.X.P.pos.y + 2.0), fov: [52, 54] }, // 投げた火が、脇へ落ちる
    { t: 7.1, wa: 'ima', me: [[1.6, 2.3, 4.6], [1.2, 2.5, 4.0]], mi: ['chest', 0, .15, 0], fov: [38, 34], yure: .4 },                                      // 冷えて、黒ずむ腕
    { t: 8.2, wa: 'ima', me: [[-1.5, .6, 6.6], [-1.2, .8, 7.6]], mi: ['chest', 0, .7, 0], fov: [50, 54], e: 'out' },
    { t: 10, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_kg_fuigo', .3], [2.7, 'eg_kg_okiru'], [4.45, 'kg_coal'], [7.1, 'eg_kg_same'], [8.2, 'eg_kg_okiru', .3]], muku: [[2.9, 4.4, 1.2], [8.2, 10, 2]], jitsu: [[4.45, 6.4]],
  atama(E, dt) { E.atama(1, E.q, dt); },
  koto: [[.2, E => E.oto('work/bellows', null, { dB: 6, r: .7 })], [1.35, E => E.oto('work/bellows', null, { dB: 8, r: .66 })], [2.3, E => E.oto('breath/heart', 'chest', { dB: 8, r: .6 })], [2.75, E => { E.oto('world/chain', null, { dB: 5, r: .6 }); E.oto('naga/fire', null, { dB: 4 }); }], [3.6, E => { E.yure(.4); E.oto('koka/ochi_sand', null, { dB: 8, r: .5 }); }],
    [4.4, E => E.okosu(0), 1], [4.55, E => E.oto('v_giant/tell_g_throw', 'head', { dB: 6, r: .8 })], [7.1, E => E.oto('world/steam', 'chest', { dB: 8 })], [8.65, E => { E.oto('v_giant/alert', 'head', { dB: 9, r: .78, w: 1.6 }); E.oto('v_giant/alert', 'head', { dB: 5, r: .58, w: 1.6, delay: .06 }); E.yure(.8); }]],
  nagare(E, t) { const f = E.f, fu = .5 + .5 * S((t - .35) * 4.8), h = t < 2.7 ? .06 + io(t / 2.6) * (.45 + .4 * fu) : t < 5.8 ? 1 : t < 8.3 ? 1 - .72 * io((t - 5.8) / 1.6) : .28 + .72 * io((t - 8.3) / .7); f.heat = Math.max(.05, h); if (f.netsu8) f.netsu8.value = h * .95; f.body.yo?.material.yU?.yG.value.setRGB(3, .95, .2).multiplyScalar(.04 + .96 * h); if (f.glow) f.glow.material.opacity = h * .16; if (f.c0) f.body.mat.color.copy(f.c0).lerp(new THREE.Color(.42, .42, .46), 1 - h);
    if (Math.random() < h * .4) E.X.ctx.FX.add(f.body.wp('chest', new V3()), { x: rnd(-.8, .8), y: rnd(.8, 2.4), z: rnd(-.8, .8) }, [4, 1.2, .25, .9], rnd(.012, .03), rnd(.5, 1.1), -1, 1, -.01);
    if (t > 7.0 && t < 8.1 && Math.random() < .5) E.X.ctx.FX.add(f.body.wp('handR', new V3()), { x: rnd(-.2, .2), y: rnd(.5, 1.2), z: rnd(-.2, .2) }, [.5, .5, .5, .25], rnd(.12, .3), rnd(.8, 1.4), 0, 1, .5); },
  owari(E) { E.f.heat = 1; if (E.f.netsu8) E.f.netsu8.value = .92; } });

// ================ 千尋の喉：海呑みのウルゴーン ================  甲板から石を立て、まっすぐにしか走れない
//  見せる事：自分で立てた石に、自分でぶつかる
{ const s = on(STF.boss_sake_uro); Object.assign(M, {
  eg_ur_omori: s([{ t: .02, hy: -.36, ln: .44, hp: .40, yaw: 0, tw: 0, hh: 0, fL: [.19, 0, .24, 0], fR: [-.20, .02, -.28, .9], sd: .05 }, { t: 1.5, sd: -.06 }, { t: 3.0, sd: .05 }], { hold: 1, len: 99 }),
  eg_ur_yureru: s([{ t: .4, hy: -.24, ln: .62, hp: .6, sd: .10, two: 0, L: [.40, -.30, .20], e: 'io' }, { t: .9, sd: -.10 }, { t: 1.25, sd: .04, ln: .16, hp: -.40, hy: -.08, e: 'out' }, { t: 2.2 }], { hold: 1, len: 99 }), // 頭を振って、身を起こす
}); }
const URO = .45; // 右の石のある向き（主の正面から）
tasu('boss_sake_uro', { len: 11.0, mijikai: [7.9, 9.6], wa: 'men', na: [8.5, 1.5],
  junbi(E) { const f = E.f, a = E.a0 + URO; E.q = f.pos.clone().add(new V3(S(a) * 14, 0, C(a) * 14)); E.q0 = f.pos.clone().add(new V3(S(E.a0) * 14, 0, C(E.a0) * 14)); },
  cut: [
    { t: 0, me: [[-3.4, .5, 7.6], [-2.6, .55, 6.4]], mi: ['chest', 0, 0, 0], fov: [40, 38], yure: 0, e: 'lin', roll: t => .085 * S(t * 1.35) },             // 傾き続ける甲板
    { t: 2.6, me: [[4.4, 1.1, 5.0], [4.0, 1.3, 5.6]], mi: [.6, 1.7, 2.2], fov: [54, 56], e: 'out', roll: t => .03 * S(t * 1.35) },                       // 櫂の丸太が落ち、石が立つ
    { t: 5.0, ugokazu: 1, me: [[4.3, .75, 8.4], [4.3, .80, 7.9]], mi: ['chest', 0, 0, 0], fov: [42, 46], oi: 9, yure: .6 },                               // 石の、こちら側
    { t: 7.9, wa: 'ima', me: [[-1.3, .7, 5.4], [-1.0, .9, 6.0]], mi: ['chest', 0, .4, 0], fov: [48, 50], e: 'out', roll: t => .03 * S(t * 1.35) },
    { t: 9.7, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_ur_omori', .3], [2.65, 'ur_slam'], [5.0, 'ur_rush'], [7.4, 'eg_ur_yureru', .3]], muku: [[4.4, 5.0, 2.2, URO], [7.9, 9.7, 2]], jitsu: [[2.65, 4.4], [5.0, 7.2]],
  atama(E, dt) { const r = Math.random; if (E.t < 4.4) Math.random = () => .5; /* 石の立つ所を、いつも同じに */ try { E.atama(1, E.t < 4.4 ? E.q0 : E.q, dt); } finally { Math.random = r; } },
  koto: [[.2, E => E.oto('world/creak', null, { dB: 8, r: .5 })], [1.7, E => E.oto('world/creak', null, { dB: 9, r: .44 })], [2.0, E => E.oto('work/plank_give', null, { dB: 4, r: .6 })], [2.6, E => E.okosu(0), 1], [3.82, E => { E.yure(1.1); E.oto('koka/ochi_wood', null, { dB: 10, r: .5 }); }],
    [5.2, E => E.oto('v_giant/tell_g_stomp', 'head', { dB: 6, r: .62 })], [8.4, E => { E.oto('v_giant/alert', 'head', { dB: 9, r: .60, w: 1.6 }); E.oto('v_giant/alert', 'head', { dB: 5, r: .46, w: 1.6, delay: .06 }); E.yure(.7); }], [9.0, E => E.oto('world/creak', null, { dB: 8, r: .5 })]],
  nagare(E, t) { if (t > 5 && t < 7.4 && E.f.cn === 'ur_down' && !E.ut) { E.ut = 1; E.yure(1.4); } if (t < .1) E.ut = 0; } });

// ================ 座礁の嶺：還らずの提督グラスヴェン ================  雪に消え、灯の鳴る方から来る
{ const s = on(STF.boss_shimo_shigure); Object.assign(M, {
  eg_sh_machi: s([{ t: .02, hy: -.36, ln: .30, hp: .42, yaw: 0, tw: 0, hh: 0, R: [-.26, -.10, .32], B: [0, 1, .1], L: [.22, -.06, .34], fL: [.16, 0, .24, 0], fR: [-.16, .02, -.28, .9] }, { t: 1.2, hp: .05, L: [.26, .24, .34], e: 'io' }, { t: 2.0, hp: 0 }], { hold: 1, len: 99 }),
  eg_sh_ushiro: s([{ t: .02, yaw: 0, tw: 0, ln: .10, hy: 0, hp: .12, hh: 0, R: [-.30, -.34, .16], B: [-.2, -.6, .7], L: [.30, .10, .36], fL: [.13, 0, .10, 0], fR: [-.15, 0, -.10, .05] }, { t: 1.3, L: [.30, .56, .30], ln: .02, hp: .06, e: 'io' }, { t: 2.4 }], { hold: 1, len: 99 }), // 灯を、顔の高さへ上げる
}); }
tasu('boss_shimo_shigure', { len: 11.4, mijikai: [8.4, 10.0], wa: 'men', na: [8.8, 1.5],
  junbi(E) { const a = E.aP, P = E.X.P.pos, W = E.X.W, at = (w, r) => { const p = new V3(P.x + S(w) * r, 0, P.z + C(w) * r); p.y = W.ground(p.x, p.z, P.y + 3); return p; }; E.l1 = at(a + PI - .62, 9); E.l2 = at(a + PI + .70, 8); E.u = at(a, 3.7); E.sya = 0; },
  cut: [
    { t: 0, me: [[1.5, 1.2, 4.0], [1.1, 1.3, 3.2]], mi: ['chest', 0, .25, 0], fov: [36, 34], yure: .6, e: 'lin' },                                          // 灯を持って待つ
    { t: 2.4, wa: 'hito', me: [[1.5, 1.7, -3.6], [1.2, 1.7, -3.2]], mi: E => E.v.copy(E.X.P.pos).add(new V3(S(E.X.P.face) * 6, 1.3, C(E.X.P.face) * 6)), fov: [56, 54], e: 'lin', futari: 1 }, // 雪だけになる。灯が左、右
    { t: 6.0, wa: 'hito', me: [[1.0, 1.5, 3.3], [.75, 1.55, 2.9]], mi: E => E.v.copy(E.X.P.pos).lerp(E.f.pos, .45).setY(E.X.P.pos.y + 1.85), fov: [44, 42], yure: .5, e: 'lin' }, // 鳴ったのは、背の後ろ
    { t: 8.4, wa: 'ima', me: [[-2.7, .7, 2.6], [-2.6, .9, 3.2]], mi: ['chest', .1, .55, 0], fov: [50, 52], e: 'out' },
    { t: 10.2, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_sh_machi', .4], [1.9, 'sh_fade'], [6.0, 'eg_sh_ushiro', 0]], muku: [[8.4, 10.4, 3]],
  hito: [[3.5, clip(ST.player, [{ t: .3, hh: .7, tw: .12, e: 'out' }, { t: 1.1, hh: .65 }, { t: 1.4, hh: -.75, tw: -.12, e: 'out' }, { t: 2.4, hh: -.7 }, { t: 3.4, hh: -.1, tw: 0 }], { hold: 1, len: 99 })]],
  siro: [[1.8, 0], [2.4, .75], [3.2, .42], [5.6, .5], [6.0, .3], [8.3, .06], [9.2, 0]],
  koto: [[.2, E => E.oto('amb/gust', null, { dB: 6 })], [1.2, E => E.oto('nushi/tick', 'handL', { dB: 4, r: .6 })], [1.9, E => { E.X.A.noise?.(1.2, 500, 1400, .18, .5); E.oto('foley/cloth_big', null, { dB: 5 }); }],
    [3.4, E => E.tomosu(0, E.l1)], [4.4, E => E.tomosu(0)], [4.7, E => E.tomosu(1, E.l2)], [5.6, E => E.tomosu(1)], [6.6, E => E.suzu(E.f.body.wp('handL', new V3()), 3)], [7.4, E => E.suzu(E.f.body.wp('handL', new V3()), 6)],
    [8.45, E => { E.okosu(0); E.oto('v_soldier/alert', 'head', { dB: 9, r: .66, w: 1.6 }); E.oto('v_soldier/alert', 'head', { dB: 5, r: .48, w: 1.6, delay: .06 }); E.yure(.5); }, 1]],
  nagare(E, t) { const f = E.f, X = E.X, FX = X.ctx.FX, R = f.body.root; E.tomosu ??= (i, p) => { const s = E.f.lamps?.[i]; if (!s) return; s.visible = !!p; if (p) { s.position.copy(p); s.position.y += 1.5; E.suzu(s.position, 0); } }; E.suzu ??= (p, v) => E.X.A.play?.('work/keys', { p: p.clone(), dB: v + 5, r: .6, ref: 8, max: 90, occ: 0 });
    for (const [i, s] of (f.lamps ?? []).entries()) if (s.visible) { s.rotation.set(.16 * S(X.T * 7 + i), 0, .22 * S(X.T * 5.3 + i * 2)); s.material.opacity = .8 + .2 * S(X.T * 9 + i); if (s.children[0]) s.children[0].visible = true; FX.hi?.(s, { x: s.position.x, y: s.position.y - .08, z: s.position.z }, .26, [3.4, 2.8, 2.4], s.material.opacity); }
    if (t > 1.6 && t < 2.9) for (let i = 0; i < 3; i++) FX.add(f.body.wp('chest', new V3()).add(new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), { x: rnd(-1, 1), y: rnd(-.2, 1), z: rnd(-1, 1) }, [.7, .76, .82, .5], rnd(.2, .6), 1, 0, 1, .6);
    const c = X.R.cam.position; if (t > 1.8 && t < 8.6) for (let i = 0; i < 5; i++) { const a = rnd(0, 6.28), r = rnd(1.5, 7); FX.add({ x: c.x + S(a) * r, y: c.y + rnd(-1, 1.6), z: c.z + C(a) * r }, { x: rnd(5, 9), y: rnd(-1, .4), z: rnd(-2, 2) }, [.80, .85, .92, .8], rnd(.014, .040), rnd(.4, .8), .4, 0, 0, 0); } /* 横なぐりの雪 */
    const inai = t > 2.4 && t < 6.0; if (R.visible === inai) R.visible = !inai; if (t >= 6.0 && !E.sya) { E.sya = 1; f.pos.copy(E.u); f.face = Math.atan2(X.P.pos.x - f.pos.x, X.P.pos.z - f.pos.z); }
    const L = f.lamps?.[2]; if (L) { L.visible = t < 2.2 || t >= 6.0 && t < 10.6; if (L.visible) { f.body.wp('handL', L.position); L.position.y -= .30; L.children[0]?.scale.setScalar(.75); } else L.children[0]?.scale.setScalar(2.2); L.children[0] && (L.children[0].material.opacity = Math.min(L.children[0].material.opacity, .75)); } },
  owari(E) { const f = E.f, { P, W } = E.X; f.body.root.visible = true; f.lamps?.forEach(s => { s.visible = false; s.children[0]?.scale.setScalar(2.2); }); if (!E.sya && !E.t0) { f.pos.copy(E.u); } const a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); f.face = a + PI; E.sya = 0; } });

// ================ 弔われぬ王ドラウン ================  鐘の数で、次の手が決まる
//  見せる事：三つ鳴ると、王のまわりを火が囲む。画は動かさず、一打ちごとに同じ軸で寄る
{ const s = on(STF.boss_saigo); Object.assign(M, {
  eg_sg_inori: s([{ t: .02, hy: -.42, ln: .30, hp: .48, yaw: 0, tw: 0, hh: 0, two: 1, R: [-.05, .06, .40], B: [0, -1, .05], L: [.05, .12, .38], fL: [.16, 0, .26, 0], fR: [-.16, .03, -.32, 1.] }, { t: 1.6, ln: .33 }, { t: 3.0, ln: .30 }], { hold: 1, len: 99 }),
  eg_sg_tatsu: s([{ t: .5, ln: .40, hy: -.40 }, { t: 1.7, hy: -.04, ln: .03, hp: .10, R: [-.06, .16, .38], L: [.06, .22, .36], fL: [.14, 0, .12, 0], fR: [-.15, 0, -.10, .05], e: 'io' }, { t: 2.4 }], { hold: 1, len: 99 }),
  // 柄で床を打ち、そのまま止まる
  eg_sg_ne: s([{ t: .02, yaw: 0, tw: 0, ln: .02, hy: -.04, R: [-.06, .16, .38], B: [0, -1, .05], two: 1, L: [.06, .22, .36], hh: 0, hp: .14, fL: [.14, 0, .12, 0], fR: [-.15, 0, -.10, .05] }, { t: .16, ln: -.04, R: [-.06, .34, .36], L: [.06, .40, .34], e: 'out' }, { t: .28, ln: .16, hy: -.10, R: [-.06, .02, .40], L: [.06, .08, .38], hp: .24, e: 'in' }, { t: .8, ln: .10, hy: -.07 }], { hold: 1, len: 99 }),
  eg_sg_me: s([{ t: .02, hp: .24, ln: .10, hy: -.07, yaw: 0, tw: 0, two: 1, R: [-.06, .02, .40], B: [0, -1, .05], L: [.06, .08, .38] }, { t: .5, hp: .24 }, { t: .8, hp: -.10, e: 'q' }, { t: 1.6 }], { hold: 1, len: 99 }),
}); }
tasu('boss_saigo', { kara: 0, tatsu: 16.5, terasu: [[0, 1], [2.9, 1], [3.0, 2.6], [4.7, 2.6], [4.75, 2], [6.9, 2], [6.95, 3], [8.9, 3], [9.1, 1.8], [10.7, 1]], sorou: f => performance.now() - (f.mt9 ??= performance.now()) > 1200, len: 12.0, mijikai: [9.0, 10.4], wa: 'men', na: [9.2, 1.7], fuchi: 1.15,
  junbi(E) { E.X.A.dip?.(-12, 3.4, 1.4); E.nn = 0; },
  cut: [
    { t: 0, me: [[1.5, 2.9, -4.6], [1.1, 2.7, -3.9]], mi: E => E.v.copy(E.f.pos).lerp(E.X.P.pos, .45).setY(E.f.pos.y + 1.5), fov: [40, 38], yure: 0, e: 'lin', futari: 1 }, // 王の背と、遠い戸口の人影
    { t: 3.0, me: [[-1.0, 2.2, 3.2], [-1.0, 3.6, 2.9]], mi: ['head', 0, .05, 0], fov: [34, 32], yure: .3 },                                                  // 割れた冠
    { t: 4.7, me: [[0, 1.9, 10.5]], mi: [0, 2.0, 0], fov: [38], yure: 0 },                                                                                 // 一つ
    { t: 5.8, me: [[0, 1.9, 6.6]], mi: [0, 2.1, 0], fov: [38], yure: 0 },                                                                                  // 二つ
    { t: 6.9, me: [[0, 2.7, 3.2], [0, 2.75, 3.0]], mi: ['head', 0, .02, 0], fov: [32, 31], yure: 0, e: 'lin' },                                             // 三つ。静まる
    { t: 9.0, me: [[0, 2.6, 12.5], [0, 2.4, 13.5]], mi: [0, 2.0, 0], fov: [46, 48], e: 'out', yure: .4 },                                                   // 火が囲む
    { t: 10.7, ato: [.3, -.15, -2.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_sg_inori', .4], [2.7, 'eg_sg_tatsu'], [4.72, 'eg_sg_ne', 0], [5.82, 'eg_sg_ne', 0], [6.92, 'eg_sg_ne', 0], [7.55, 'eg_sg_me'], [8.55, 'sg_hana3']], jitsu: [[8.55, 9.8]],
  atama(E, dt) { E.atama(1, E.X.P.pos.clone(), dt); },
  koto: [[.6, E => E.oto('amb/moan', null, { dB: -2, r: .7 })], [2.8, E => E.oto('foley/plate_big', null, { dB: 5, r: .7 })], [3.6, E => E.oto('foley/cape', null, { dB: 5, r: .7 })],
    [5.0, E => E.utsu(1)], [6.1, E => E.utsu(2)], [7.2, E => E.utsu(3)], [8.35, E => E.oto('breath/in_hard', 'head', { dB: 6, r: .6 })], [8.5, E => E.okosu(0), 1], [9.25, E => { E.X.A.slam?.(1); E.yure(1); }], [9.6, E => { E.oto('v_knight/alert', 'head', { dB: 9, r: .6, w: 1.6 }); }]],
  nagare(E, t) { const f = E.f; E.utsu ??= n => { const p = E.basho(null), X = E.X; X.A.bell(.5 + n * .18); E.oto('impact/wood_hammer', p, { dB: 2 + n, r: .5 }); X.ctx.ring(p, 1.8 + n * 1.2, 6, 0); E.yure(.16 + .1 * n); }; const k = t < 3 ? .1 : t < 8.3 ? .35 : .95; for (const q of f.me8 ?? []) { q.material.opacity = k; q.scale.setScalar(t < 8.3 ? .05 : .05 + .05 * io((t - 8.3) / .2)); } } });
}
