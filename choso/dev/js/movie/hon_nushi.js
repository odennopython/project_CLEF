// 主の登場の表（docs/78-movie.md §3）。一体ずつ、構図・間・音を変える。登場で見せる事は「何に気づく相手か」「何をすれば隙ができるか」の一つだけ
//  向きの輪 men：主の正面が前（z）、主の右手の逆が横（x）。ma：主から主人公へ向かう線が前。数字は m
//  天空の都の主など、後から足す主は、同じ形の表を足す（tasu('boss_tk_mon', {…})）。書かれていない主は、今までどおりに始まる
import { THREE } from '../engine.js';
import { clip } from '../char.js';
import { MF, STF } from '../moves_foes.js';
import { ST } from '../moves.js';
const { sin: S, cos: C, PI } = Math, V3 = THREE.Vector3, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = u => (u = cl(u), u * u * (3 - 2 * u)), rnd = (a, b) => a + Math.random() * (b - a);
const on = b => (k, o) => clip(b, k, o), HIZA = { hy: -.40, fL: [.17, .0, .26, 0], fR: [-.17, .02, -.30, .9] }; // 片膝
export const HON = {};
export const NAKA = { THREE, clip, MF, STF, ST }; // 撮る道具が、表だけを差し替えるための口
/** 主を足す：tasu(種の番号, 表) */
export const tasu = (k, d) => { d.id = k; HON[k] = d; };

// 主人公の芝居
const mono = (k, o) => clip(ST.player, k, o), ME = {
  mabushii: mono([{ t: .30, L: [.10, .34, .34], ln: .10, hp: .18, tw: .12, e: 'out' }, { t: 1.6, L: [.09, .35, .33] }, { t: 2.2 }], { hold: 1, len: 99 }), // 光に手をかざす
};

// ================ 海の骸：夜灼きのハルヴァン ================  灯に見つかると、裁きが落ちる
//  見せる事：灯は、探している。見つかった時に色が変わる
{ const s = on(STF.boss_salt); Object.assign(MF, {
  eg_sa_neru: s([{ t: .02, ...HIZA, yaw: 0, tw: 0, ln: .50, hp: .62, hh: -.10, two: 0, R: [-.44, .02, .30], B: [-.10, 1, .12], L: [.18, -.34, .30], sd: .03 }, { t: 1.5, sd: -.035, hp: .58 }, { t: 3.0, sd: .03, hp: .62 }], { hold: 1, len: 99 }),
  // 杖にすがって、灯だけが先に起きる。体は後から
  eg_sa_okiru: s([{ t: .55, hp: -.02, hh: -.62, ln: .40 }, { t: 1.5, hy: -.20, ln: .16, hh: -.40, L: [.40, -.10, .24], fL: [.19, 0, .22, 0], fR: [-.21, .02, -.26, .5] }, { t: 2.45, hy: -.04, ln: .04, hh: 0, hp: .10 }], { hold: 1, len: 99 }),
}); }
tasu('boss_salt', { len: 10.2, mijikai: [7.0, 8.7], wa: 'ma', na: [7.7, 1.9],
  cut: [
    { t: 0, wa: 'men', me: [[2.1, 2.6, 4.3], [1.4, 2.9, 3.4]], mi: ['head', 0, .30, 0], fov: [38, 34], yure: .6, e: 'lin' },       // 消えかけた灯
    { t: 2.7, me: E => [[-2.4, 5.8, -5.6], [-1.6, 5.4, -5.0]], mi: E => E.v.copy(E.f.pos).lerp(E.X.P.pos, .55).setY(E.f.pos.y + 1.2), fov: [50, 46], e: 'lin' }, // 肩ごしに、灯が場を掃く
    { t: 5.0, me: E => [[.75, 1.25, E.dP + 2.3], [.55, 1.35, E.dP + 1.9]], mi: ['head', 0, .2, 0], fov: [34, 31], yure: .8 },              // 照らされた背
    { t: 6.7, me: [[-1.5, .55, 5.4], [-1.1, .75, 6.3]], mi: ['chest', 0, .55, 0], fov: [50, 54], e: 'out', roll: [.03, -.01] },            // 見上げる
    { t: 9.0, ato: [.5, -.3, 1.2], hajime: E => E.mukeru() } ],
  sei: [[0, 'eg_sa_neru', .5], [2.6, 'eg_sa_okiru'], [6.55, 'bs_roar']], muku: [[4.6, 6.6, 1.6]],
  hito: [[5.0, ME.mabushii]],
  koto: [[.5, E => E.oto('world/creak', 'head', { dB: 2, r: .7 })], [2.0, E => E.oto('world/creak', 'head', { dB: 4, r: .82 })], [2.75, E => { E.oto('world/chain', 'head', { dB: 5, r: .7 }); E.oto('foley/plate_big', null, { dB: 3, r: .7 }); }],
    [4.95, E => { E.oto('v_salt/tell_bs_beam', 'head', { dB: 6 }); E.oto('koka/wa', 'hito', { dB: 2, r: .8 }); }], [7.55, E => { E.okosu(); E.X.A.roar({ p: E.basho('head') }); E.yure(.9); E.tsuchi(null, 34, 2); }, 1]],
  // 灯の筋：左の端から場を掃き、主人公を見つけて止まる。見つけた時に、黄から赤へ
  nagare(E, t) {
    const f = E.f, B = f.beams?.[0], o = f.body.wp('head', new V3()); o.y += .29 * f.sc; const k = t < 2.7 ? .10 + .05 * S(t * 7.3) * S(t * 2.9) : t < 5 ? .5 + .5 * io((t - 2.7) / .8) : 1.25, m = io((t - 5) / .35);
    f.core?.material.color.setRGB(9 * k, 6 * k * (1 - .55 * m), 2.6 * k * (1 - .7 * m)); if (f.glow) { f.glow.material.opacity = Math.min(1, k * .8); f.glow.scale.setScalar(.7 + k * .55); } f.lt = k;
    { const g = f.glow, m2 = m * (1 - io((t - 6.5) / .2)); if (g && E.i === 2) { g.scale.setScalar(1.4 + 4.2 * io((t - 4.8) / .35)); g.material.color.setRGB(1.6 + .8 * m2, 1.0 - .72 * m2, .42 - .38 * m2); } else g?.material.color.setRGB(1.6, 1.0, .42); } /* 照らされた画は、筋でなく、目に入る光の玉で */
    if (!B) return; const al = E.i > 1 ? 0 : io((t - 2.7) / .5); B.visible = al > .01; if (!B.visible) return; const a = E.aPima() - 1.75 * (1 - io((t - 2.9) / 2.05)), P = E.X.P.pos, r = Math.max(7, E.dP);
    B.position.copy(o); B.rotation.set(Math.atan2(o.y - P.y - 1.1, r), a, 0, 'YXZ'); B.mat.uniforms.a.value = al * (.75 + .5 * m); B.mat.uniforms.c.value.setRGB(2.6 + 1.2 * m, 1.75 - 1.1 * m, .8 - .6 * m);
  },
  owari(E) { E.f.glow?.material.color.setRGB(1.6, 1.0, .42); for (const b of E.f.beams ?? []) { b.visible = false; b.mat.uniforms.c.value.setRGB(2.6, 1.75, .8); } E.f.beamT = E.X.T - 8; } });
