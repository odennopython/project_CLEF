// 獣の動き（四つ足ほか）。欄は moves_creatures.js と同じ。F0前左 F1前右 F2後左 F3後右、f{i}w:1 でその足を床から離す
import { QL } from './rigs/quads.js';
import { ML } from './rigs/motes.js';
import { TL } from './rigs/tents.js';
import { HL, BL } from './rigs/hang.js';
export function install({ LANG, STC, MC, CC, CL, WL, NL, SL, LL, FL }) {
  const rest = t => ({ t, st: 1 }), set = (L, k, st, f) => { LANG[k] = L; const s = STC[k] = L.pose(null, st); MC[k] = f(s, (ks, o) => L.clip(s, ks, o)); };
  const hurt = (c, o = {}, d = .45) => c([{ t: .08, hz: -.06, cp: -.10, ns: .5, hu: .3, jaw: .4, ear: 1, e: 'out', ...o }, rest(d)], { mv: [0, .18, -.5] });
  const side = (c, o = {}, t = 1.2) => c([{ t: .28, hy: -.06, rol: .25, hu: .5, jaw: .6, ear: 1, e: 'out' }, { t: t * .75, hy: o.hy, rol: 1.38, hx: .10, nu: -.3, hu: .1, jaw: .3, ear: .6, tu: -.4, f0w: 1, F0: [.10, .14, .12], f1w: 1, F1: [-.16, .30, .10], f2w: 1, F2: [.10, .14, -.10], f3w: 1, F3: [-.16, .30, -.08], e: 'in', ...o }, { t, rol: 1.34, jaw: .15 }], { hold: 1, len: 99 });

  // ==== 霜狼：一頭が正面で止まり、吠えた別の一頭が来る ====
  set(QL, 'frostwolf', { nu: -.18, hu: .05, tu: -.35, ear: .1 }, (s, c) => ({
    bite: c([{ t: .42, hy: -.09, hz: -.12, cp: .10, nu: -.42, hu: .16, jaw: .22, ear: 1, tu: .1, rol: .24, hs: .35, e: 'out' }, { t: .74, hy: -.11, hz: -.17, jaw: .34, rol: .28, e: 'lin' }, { t: .86, rol: 0, hs: 0, hy: -.01, hz: .12, nu: -.05, nz: .16, hu: .20, jaw: .85, e: 'q' }, { t: .94, nz: .20, hu: -.10, jaw: .05, hr: .35, e: 'lin' }, { t: 1.22, hr: -.3, ns: .25, jaw: .05 }, rest(1.85)], { hit: [.83, .98, 22, 34], mv: [.74, .94, 1.9], track: .60, rad: .22, voice: .5, bark: .30 }),
    // 跳び越し：腰が落ち、相手の頭の高さを越える。下をくぐれる
    leap: c([{ t: .50, hy: -.30, hz: -.14, pp: .34, cp: .10, nu: .1, ear: 1, tu: 1.0, e: 'out' }, { t: .86, hy: -.35, hz: -.20, jaw: .2, e: 'lin' }, { t: .98, hy: .06, pit: -.36, cp: -.2, pp: -.2, f0w: 1, F0: [0, .34, .30], f1w: 1, F1: [0, .32, .26], jaw: .8, e: 'q' }, { t: 1.20, pit: .10, cp: .1, F0: [0, .30, .34], F1: [0, .28, .30], f2w: 1, F2: [0, .22, -.36], f3w: 1, F3: [0, .24, -.34], e: 'lin' }, { t: 1.42, pit: .20, hy: -.12, F0: [0, .02, .16], F1: [0, .02, .10], F2: [0, .20, -.2], F3: [0, .18, -.2], jaw: .2 }, { t: 1.62, pit: 0, hy: -.18, f0w: 0, f1w: 0, f2w: 0, f3w: 0 }, rest(2.45)], { jump: [.94, 1.44, 1.15, -1.0], hit: [1.18, 1.42, 26, 44], touch: .95, track: .72, voice: .6 }),
    // 吠える：首を上げ、空へ長く
    howl: c([{ t: .5, nu: .5, hu: .55, jaw: .10, ear: .8, hy: -.03, tu: -.6 }, { t: .8, nu: .62, hu: .85, jaw: .50 }, { t: 1.9, nu: .66, hu: .9, jaw: .55 }, rest(2.5)], { howl: .8, idle: 0 }),
    face: c([{ t: .4, hy: -.09, nu: -.34, jaw: .30, ear: 1, hz: .04, tu: .2 }, { t: 1.4, jaw: .42 }, rest(1.8)], { snarl: .4 }),
    // 扉の前に伏せる
    lie: c([{ t: .8, hy: -.30, pp: .35, nu: 0 }, { t: 1.5, hy: -.62, cp: .05, pp: .05, nu: -.55, hu: .35, f0w: .9, F0: [0, 0, .24], f1w: .9, F1: [0, 0, .24], f2w: .9, F2: [.04, 0, .16], f3w: .9, F3: [.04, 0, .16] }, { t: 6.0, ear: .2 }, { t: 6.4, nu: -.2, hs: .6 }, { t: 7.2, hs: -.5 }, { t: 8.2, hy: -.30, f0w: 0, f1w: 0, f2w: 0, f3w: 0 }, rest(9.2)], { idle: 1 }),
    sniff: c([{ t: .6, nu: -.95, hu: .45, hy: -.05 }, { t: 1.2, ns: .4 }, { t: 1.9, ns: -.4 }, { t: 2.3, nu: .1, hu: .3, ear: 0 }, rest(3)], { idle: 1 }),
    cower: c([{ t: .3, hy: -.18, nu: -.2, ear: 1, tu: .8, ns: .5, hz: -.1 }, { t: 1.6, ns: -.4 }, { t: 2.8, ns: .4 }, rest(3.4)], { open: [.2, 3.0], mv: [.2, 1.2, -1.6] }),
    hurt: hurt(c), stag: c([{ t: .30, hy: -.34, cp: .35, nu: -.6, hu: .3, jaw: .4, ear: 1, rol: .12, e: 'in' }, { t: 1.9, nu: -.5 }, rest(2.5)], { open: [.2, 2.0] }), die: side(c, { hy: -.70 }) }));
  CC.frostwolf = [{ w: 3, near: 0, far: 2.2, c: ['bite'] }, { w: 2.6, near: 1.4, far: 5.2, c: ['leap'] }];

  // ==== 提灯犬：灯の輪の中だけを見る。灯を置いてから噛む ====
  set(QL, 'lanternhound', { nu: -.35, hu: .20, tu: -.1, ear: 0 }, (s, c) => ({
    bark: c([{ t: .40, nu: -.10, hu: .2, hy: -.02, hz: -.05, ear: .5 }, { t: .86, nu: .16, hu: .42, hz: -.09, jaw: .1, e: 'lin' }, { t: 1.0, nu: .22, hu: .32, hz: .06, jaw: .95, cp: -.08, e: 'q' }, { t: 1.14, hz: -.03, jaw: .1 }, { t: 1.30, hz: .06, jaw: .95, e: 'q' }, { t: 1.44, jaw: .1, hz: -.03 }, { t: 1.60, hz: .06, jaw: .95, e: 'q' }, rest(2.4)], { call: [1.0], barks: [1.0, 1.30, 1.60], track: .7 }),
    // 首を地まで下げて灯を置き、そこから跳ね上げる
    bite: c([{ t: .42, nu: -1.15, hu: .55, cp: .22, hy: -.10, ear: .8, e: 'out' }, { t: .72, nu: -1.2, hz: -.14, hy: -.13, jaw: .25, e: 'lin' }, { t: .86, nu: .05, hu: .25, cp: -.05, hz: .16, nz: .12, hy: 0, jaw: .9, e: 'q' }, { t: .95, hu: -.05, jaw: .05, nz: .16, e: 'lin' }, { t: 1.25, ns: .3, hr: .3 }, rest(1.9)], { hit: [.82, .99, 18, 30], mv: [.72, .94, 1.7], track: .60, rad: .20, voice: .3, clink: .42 }),
    // 撫でられるのを待つ
    wait: c([{ t: .8, hy: -.10, pp: .75, hz: -.08, nu: .30, hu: .35, tu: .4, f2w: .9, F2: [.03, 0, .22], f3w: .9, F3: [.03, 0, .22] }, { t: 2.0, hr: .35, ts: .6 }, { t: 2.8, ts: -.6 }, { t: 3.6, ts: .6, hr: .5 }, { t: 4.6, ts: 0, hr: 0, nu: -.2 }, { t: 5.2, f2w: 0, f3w: 0, pp: 0 }, rest(6)], { idle: 1 }),
    listen: c([{ t: .4, nu: .15, hr: .45, hu: .1 }, { t: 1.6, hr: -.4 }, rest(2.4)], { idle: 1 }),
    // 灯が消えた：自分の道が分からず座り、鼻を鳴らす
    lost: c([{ t: .10, ns: .5, nu: .2, jaw: .4, e: 'out' }, { t: .9, hy: -.10, pp: .75, hz: -.08, nu: -.5, hu: .1, f2w: .9, F2: [.03, 0, .22], f3w: .9, F3: [.03, 0, .22] }, { t: 2.4, ns: .4 }, { t: 4.2, ns: -.4 }, { t: 6.0, ns: .3, nu: -.7 }, { t: 8.0, nu: .3, hu: .4, jaw: .2 }, { t: 9.4, f2w: 0, f3w: 0, pp: 0 }, rest(10)], { open: [.05, 9.0], whine: 1 }),
    hurt: hurt(c), stag: c([{ t: .3, hy: -.28, cp: .4, nu: -.7, ear: 1, e: 'in' }, { t: 1.8, ns: .3 }, rest(2.4)], { open: [.2, 1.9] }), die: side(c, { hy: -.62 }, 1.4) }));
  CC.lanternhound = [{ w: 4, near: 1.2, far: 6, c: ['bark'], cool: 9 }, { w: 3, near: 0, far: 2.0, c: ['bite'] }];

  // ==== 獺衆：三匹が一本の線で足もとを抜ける ====
  set(QL, 'ashi_kawauso', { nu: .10, tu: .1 }, (s, c) => ({
    rush: c([{ t: .40, nu: .7, hu: -.1, cp: -.25, hy: .02, e: 'out' }, { t: .60, nu: -.2, cp: 0, hy: -.14, hz: -.08, pp: .3, e: 'io' }, { t: .84, hy: -.16, hz: -.12, e: 'lin' }, { t: .95, hy: -.02, hz: .06, pp: 0, nu: -.15, jaw: .7, e: 'q' }, { t: 1.55, jaw: .3 }, { t: 1.9, jaw: 0 }, rest(2.3)], { hit: [.92, 1.22, 18, 52], mv: [.86, 1.50, 5.2], track: .66, touch: .42, line: 1, voice: .35 }),
    snatch: c([{ t: .45, nu: .9, cp: -.55, pp: .4, hy: .06, f0w: 1, F0: [-.02, .20, .10], f1w: 1, F1: [-.02, .20, .10], e: 'out' }, { t: .80, cp: -.65, F0: [-.03, .26, .06], F1: [-.03, .26, .06], e: 'lin' }, { t: .95, cp: -.2, hz: .12, F0: [-.01, .30, .24], F1: [-.01, .30, .24], jaw: .6, e: 'q' }, { t: 1.08, F0: [-.03, .10, .20], F1: [-.03, .10, .20], cp: .1, jaw: 0, e: 'lin' }, { t: 1.35, f0w: 0, f1w: 0, cp: 0 }, rest(1.9)], { hit: [.92, 1.12, 8, 30], mv: [.82, 1.05, 1.2], track: .66, seg: 0, rad: .24, loot: 1.05 }),
    // 岸に並べる：座って両手で光る物を回す
    sort: c([{ t: .6, cp: -.8, pp: .55, hy: .05, nu: .3, hu: -.5, f0w: 1, F0: [-.04, .22, .06], f1w: 1, F1: [-.04, .22, .06] }, { t: 1.1, F0: [-.04, .26, .10], F1: [-.04, .18, .04] }, { t: 1.6, F0: [-.04, .18, .04], F1: [-.04, .26, .10] }, { t: 2.1, F0: [-.04, .26, .10], F1: [-.04, .18, .04], hs: .4 }, { t: 2.8, f0w: 0, f1w: 0, cp: .1 }, rest(3.4)], { idle: 1 }),
    stand: c([{ t: .5, cp: -.95, pp: .65, hy: .10, nu: .5, f0w: 1, F0: [-.02, .24, -.02], f1w: 1, F1: [-.02, .24, -.02] }, { t: 1.2, hs: .7 }, { t: 2.0, hs: -.7 }, { t: 2.5, f0w: 0, f1w: 0, cp: 0 }, rest(3)], { idle: 1 }),
    hurt: hurt(c, { hy: .04 }, .4), stag: c([{ t: .2, hy: -.05, rol: .5, ns: .6, jaw: .5, e: 'out' }, { t: 1.4, rol: -.2, ns: -.4 }, rest(2.0)], { open: [.1, 1.6] }), die: side(c, { hy: -.24, F0: [.02, .10, .04], F1: [-.05, .14, .04], F2: [.02, .10, -.02], F3: [-.05, .14, -.02] }, .9) }));
  CC.ashi_kawauso = [{ w: 4, near: .8, far: 5.0, c: ['rush'] }, { w: 1.8, near: 0, far: 1.2, c: ['snatch'] }, { w: 1.2, near: 0, far: .9, c: ['rush'] }];

  // ==== 断崖山羊：崖の内側に立ち、外へ落とす ====
  set(QL, 'cindergoat', { nu: .05, tu: .3 }, (s, c) => ({
    // 後ろ脚で立ち、角から落ちて来る
    ram: c([{ t: .48, pit: -.52, hy: .16, hz: -.10, cp: -.25, pp: .3, nu: .1, hu: -.35, f0w: 1, F0: [0, .52, -.06], f1w: 1, F1: [0, .46, -.02], e: 'out' }, { t: .84, pit: -.60, hy: .19, hu: -.55, F0: [0, .58, -.10], e: 'lin' }, { t: .98, pit: -.05, hy: .02, hz: .10, nu: -.4, hu: -.75, F0: [0, .16, .22], F1: [0, .12, .20], e: 'q' }, { t: 1.08, pit: .10, hy: -.08, hz: .18, nu: -.55, F0: [0, 0, .12], F1: [0, 0, .10], e: 'lin' }, { t: 1.30, f0w: 0, f1w: 0, pit: 0 }, rest(2.2)], { hit: [.97, 1.13, 14, 78], mv: [.90, 1.10, 2.6], track: .72, seg: 'H', rad: .30, shove: 6.5, voice: .3 }),
    // 尻を向けて、後ろ脚で蹴る
    kick: c([{ t: .30, ns: .9, hy: -.03, ear: .8, e: 'out' }, { t: .62, ns: -.6, cp: .15, hy: -.07 }, { t: .78, cp: .28, pp: -.2, hz: .08, e: 'lin' }, { t: .92, pit: .42, hy: .04, f2w: 1, F2: [.02, .62, -.62], f3w: 1, F3: [.02, .58, -.58], f2c: 1.2, f3c: 1.2, ns: -.8, e: 'q' }, { t: 1.0, F2: [.02, .66, -.70], F3: [.02, .62, -.66], e: 'lin' }, { t: 1.3, pit: .05, f2w: 0, f3w: 0, f2c: 0, f3c: 0 }, rest(1.95)], { turn: [.18, .60, 3.14], hit: [.88, 1.04, 18, 70], seg: 2, rad: .30, shove: 5.5, track: .10, backhit: 1 }),
    // 平らな所で角が空を切ると、足がもつれる
    trip: c([{ t: .20, cp: .35, hy: -.18, rol: .22, nu: -.4, e: 'out' }, { t: .9, rol: -.15, hy: -.22 }, { t: 1.7, rol: .10 }, rest(2.3)], { open: [.05, 1.8] }),
    lick: c([{ t: .7, nu: .35, hu: .3, nz: .06 }, { t: 1.1, jaw: .3, hu: .5 }, { t: 1.5, jaw: 0, hu: .2 }, { t: 1.9, jaw: .3, hu: .5 }, { t: 2.3, jaw: 0, hu: .2 }, rest(3)], { idle: 1 }),
    peer: c([{ t: .8, nu: -.7, hu: .3, cp: .15, hz: .06 }, { t: 2.4, ns: .4 }, { t: 3.4, ns: -.3 }, rest(4.2)], { idle: 1 }),
    hurt: hurt(c, { ear: .6 }, .42), stag: c([{ t: .3, hy: -.36, cp: .42, nu: -.5, jaw: .4, e: 'in' }, { t: 2.0, ns: .3 }, rest(2.6)], { open: [.2, 2.1] }), die: side(c, { hy: -.74 }, 1.5) }));
  CC.cindergoat = [{ w: 4, near: .2, far: 3.0, c: ['ram'] }, { w: 2.4, near: 0, far: .9, c: ['kick'] }];

  // ==== 兜宿り：落ちている兜のふりをする。curl=兜を反らす roll=兜を前へ倒す ====
  set(CL, 'crabhelm', { Rs: -.5, Ls: -.45, Lo: .12, Ro: .12 }, (s, c) => ({
    nip: c([{ t: .42, curl: .55, hy: .02, hz: -.03, L: [.02, .06, -.06], Ls: .1, Lo: .75, eye: .3, e: 'out' }, { t: .70, curl: .62, L: [.03, .07, -.08], Lo: .85, e: 'lin' }, { t: .82, curl: .45, hz: .06, L: [-.05, .03, .13], Ls: -.35, Lo: .7, e: 'q' }, { t: .90, Lo: 0, L: [-.05, .02, .16], e: 'lin' }, { t: 1.15 }, rest(1.7)], { hit: [.80, .94, 10, 14], mv: [.70, .88, .45], track: .58, seg: 'L', rad: .16, clack: .40 }),
    // 兜突き：脚が縮み、角が前へ倒れ、跳ぶ
    butt: c([{ t: .45, roll: .35, hy: -.06, hz: -.05, spr: .15, e: 'out' }, { t: .80, roll: .55, hy: -.09, hz: -.08, eye: -.8, e: 'lin' }, { t: .92, roll: .60, hy: .10, hz: .10, spr: -.2, e: 'q' }, { t: 1.06, roll: .75, hy: .02, e: 'lin' }, { t: 1.35, hy: -.06, roll: .5 }, rest(2.1)], { hit: [.90, 1.08, 16, 34], mv: [.80, 1.08, 2.0], track: .66, seg: 'H', rad: .20, clack: .45 }),
    // 兜を取り替える：脱いで、眺めて、かぶり直す
    swap: c([{ t: .6, curl: .9, hy: .02 }, { t: 1.2, curl: 1.2, eye: .6 }, { t: 2.2, eye: -.3 }, { t: 2.9, curl: .3 }, { t: 3.1, curl: -.1, hy: -.03 }, rest(3.6)], { idle: 1 }),
    rise: c([{ t: .01, tuck: 1, hy: -.115 }, { t: .30, tuck: .7, hy: -.10, curl: .15 }, { t: .55, tuck: 0, hy: .03, curl: .3, eye: .4, e: 'back' }, rest(.95)], {}),
    // 裏返し：腹が上。脚が空を掻く
    flip: c([{ t: .22, roll: -.2, rol: 1.4, hy: .10, e: 'out' }, { t: .48, rol: 3.05, hy: .12, tuck: 1, e: 'in' }, { t: 1.2, tuck: .82, rol: 2.9 }, { t: 1.8, tuck: 1, rol: 3.25 }, { t: 2.4, tuck: .82, rol: 2.9 }, { t: 3.2, tuck: 1, rol: 3.2 }, { t: 3.6, rol: 1.4, hy: .06 }, rest(4.0)], { open: [.3, 3.4], belly: 1 }),
    hurt: c([{ t: .07, hz: -.06, rol: .15, curl: .3, e: 'out' }, rest(.42)], { mv: [0, .2, -.6] }), stag: c([{ t: .22, rol: 1.4, hy: .08, e: 'out' }, { t: .48, rol: 3.05, hy: .12, tuck: 1, e: 'in' }, { t: 2.2, rol: 2.95, tuck: .85 }, { t: 2.6, rol: 1.4, tuck: 0 }, rest(3.0)], { open: [.2, 2.4], belly: 1 }),
    die: c([{ t: .2, rol: 1.4, hy: .08, e: 'out' }, { t: .5, rol: 3.05, hy: .12, tuck: 1, e: 'in' }, { t: 1.3, rol: 3.1 }], { hold: 1, len: 99 }) }));
  CC.crabhelm = [{ w: 3, near: 0, far: .7, c: ['nip'] }, { w: 2.6, near: .1, far: 2.1, c: ['butt'], if: f => f.helm }];

  const flyP = o => WL.pose(null, { fold: 0, flap: .9, N: [0, -.05, .1], ...o }), wcl = (ks, o, b) => WL.clip(b ?? flyP(), ks, o);
  // ==== 骸啄み：真上で羽ばたきが止まり、落ちる。降りた後、翼を畳むまで首が動かない ====
  set(WL, 'bonegull', { fold: 1, N: [.04, -.10, .02], hr: .35, hp: .05 }, (s, c) => ({
    dive: wcl([{ t: .45, flap: 0, up: .55, pit: -.35, N: [0, .05, -.05], tuck: -1, e: 'out' }, { t: .80, up: .75, sw: .15, pit: -.30, e: 'lin' }, { t: .95, up: .30, sw: 1.0, fold: .45, pit: .85, N: [0, -.05, .20], tuck: 0, e: 'q' }, { t: 1.12, pit: .75, N: [0, -.12, .30], jaw: .3, e: 'lin' }, { t: 1.24, up: .8, sw: 0, fold: .05, pit: -.1, tuck: -1, hy: -.05 }, { t: 1.55, up: .55, tuck: 0, hy: -.08, pit: .1, N: [0, .06, .12] }, { t: 2.3, up: .35, fold: .4 }, { t: 2.8, fold: 1, up: 0 }, { t: 3.1, N: [.04, -.10, .02] }], { hit: [.97, 1.17, 16, 32], dive: [.82, 1.16], track: .72, seg: 'H', rad: .30, open: [1.35, 2.7], whistle: .82 }),
    sweep: c([{ t: .42, yaw: .45, foldR: -.85, upR: .35, swR: .55, pit: .05, N: [0, -.15, -.12], e: 'out' }, { t: .72, yaw: .55, upR: .42, swR: .70, e: 'lin' }, { t: .86, yaw: -.05, upR: .02, swR: 0, e: 'q' }, { t: .99, yaw: -.65, swR: -.6, upR: -.12, e: 'lin' }, { t: 1.3 }, rest(1.95)], { hit: [.83, 1.02, 12, 26], mv: [.72, .95, 1.2], track: .60, seg: 'WR', rad: .22 }),
    lift: c([{ t: .30, hy: -.14, pit: .20, fold: .3, up: .7, e: 'out' }, { t: .48, hy: -.18, up: .95, fold: .05, e: 'lin' }, { t: .70, hy: .1, up: -.5, fold: 0, e: 'q' }, { t: .95, up: .2, flap: 1.1 }], { rise: .5 }),
    // 目を覆う：片翼を伸ばして伏せ、しばらくそうしている
    cover: c([{ t: .8, hy: -.12, pit: .35, foldR: -.7, upR: -.45, swR: .1, N: [0, -.28, .16], hp: .5 }, { t: 3.4, hr: .1 }, rest(4.4)], { idle: 1 }),
    peck: c([{ t: .5, N: [0, -.36, .20], hp: .7, pit: .3 }, { t: .8, N: [.05, -.30, .16], hr: .9 }, { t: 1.1, N: [0, -.36, .20], hr: 0 }, { t: 1.5, N: [0, -.05, .05], hp: 0 }, rest(2.1)], { idle: 1 }),
    hurt: c([{ t: .07, N: [.1, -.05, -.18], hr: .8, pit: -.15, fold: .5, up: .5, jaw: .5, e: 'out' }, rest(.5)], { mv: [0, .2, -.8] }), stag: c([{ t: .25, hy: -.18, pit: .30, fold: .3, up: -.35, foldR: .4, N: [.05, -.32, .18], hr: .9, rol: .25, e: 'in' }, { t: 2.2, rol: .16 }, rest(2.9)], { open: [.2, 2.3] }),
    die: c([{ t: .22, up: .8, fold: .1, N: [0, .05, -.2], hr: -.8, jaw: .6, e: 'out' }, { t: .8, hy: -.34, pit: .3, rol: 1.2, fold: .1, up: .3, foldR: .7, N: [.18, -.40, .12], hh: 1.1, e: 'q' }, { t: 1.4, up: .1 }], { hold: 1, len: 99 }) }));
  CC.bonegull = [{ w: 3, near: .8, far: 9, c: ['dive'], if: f => f.fly, any: 1 }, { w: 3, near: 0, far: 1.0, c: ['sweep'], if: f => !f.fly }];

  // ==== 熾鴉：嘴の熾を落とす。火の尽きた一羽は光らない ====
  set(WL, 'emberbird', { fold: 1, N: [0, -.02, .02], hp: .08 }, (s, c) => ({
    drop: wcl([{ t: .50, pit: -.45, flap: 1.4, N: [0, -.02, .08], hp: .35, tuck: -1, e: 'out' }, { t: .85, pit: -.50, hp: .45, jaw: .05, e: 'lin' }, { t: 1.0, jaw: .6, hp: .6, pit: -.35 }, { t: 1.4, jaw: 0, tuck: 0, pit: 0, flap: 1 }, { t: 2.0, flap: .9 }], { shoot: [.98, 'ember'], hover: [.1, 1.3], track: .74, tellAt: 1 }),
    // 掠め火：翼が水平に固まり、腰の高さを抜ける
    skim: wcl([{ t: .50, flap: .1, up: .12, pit: .05, e: 'out' }, { t: .86, flap: 0, up: .04, pit: .12, e: 'lin' }, { t: 1.0, pit: .15, sw: .1 }, { t: 1.55 }, { t: 1.9, flap: 1.4, pit: -.3 }, { t: 2.4, flap: .9, pit: 0 }], { hit: [.98, 1.30, 18, 36], skim: [.55, 1.75], track: .72, seg: 'WR', seg2: 'WL', rad: .34, trailfire: [1.0, 1.6], touch: 1.0, round: 1 }),
    stab: c([{ t: .42, N: [0, -.04, -.16], pit: -.15, fold: .7, up: .3, e: 'out' }, { t: .74, N: [0, -.05, -.20], jaw: .15, e: 'lin' }, { t: .87, N: [0, -.16, .20], pit: .45, hz: .10, jaw: .3, e: 'q' }, { t: .95, N: [0, -.20, .24], jaw: 0, e: 'lin' }, { t: 1.2 }, rest(1.75)], { hit: [.83, .98, 16, 24], mv: [.74, .93, .7], track: .60, seg: 'H', rad: .24 }),
    lift: c([{ t: .30, hy: -.12, pit: .15, fold: .3, up: .7, e: 'out' }, { t: .48, hy: -.16, up: .95, fold: .05, e: 'lin' }, { t: .70, hy: .1, up: -.5, fold: 0, e: 'q' }, { t: .95, up: .2, flap: 1.1 }], { rise: .5 }),
    warm: c([{ t: .8, hy: -.18, fold: .75, up: .15, hp: .7, N: [0, -.10, -.02] }, { t: 2.0, foldR: -.1 }, { t: 2.4, foldR: .1 }, { t: 3.6, jaw: .1 }, rest(4.4)], { idle: 1 }),
    caw: c([{ t: .3, N: [0, -.05, -.05] }, { t: .55, N: [0, -.10, .10], jaw: .55, pit: .2, up: .2, fold: .85 }, { t: .8, jaw: .05, pit: 0 }, { t: 1.05, N: [0, -.10, .10], jaw: .55, pit: .2 }, rest(1.7)], { idle: 1, caws: [.5, 1.0] }),
    hurt: c([{ t: .07, N: [.06, -.02, -.12], hr: .5, pit: -.2, fold: .5, up: .6, jaw: .4, e: 'out' }, rest(.48)], { mv: [0, .2, -.8] }), stag: c([{ t: .25, hy: -.16, pit: .35, fold: .25, up: -.35, N: [.04, -.2, .1], rol: -.25, jaw: .3, e: 'in' }, { t: 2.0 }, rest(2.7)], { open: [.2, 2.1] }),
    die: c([{ t: .2, up: .8, fold: .05, jaw: .5, e: 'out' }, { t: .75, hy: -.36, pit: .9, fold: .05, foldR: .5, up: -.1, N: [.05, -.3, .1], rol: -.3, e: 'q' }, { t: 1.3, up: -.15, foldR: .2 }], { hold: 1, len: 99 }) }));
  CC.emberbird = [{ w: 3, near: .5, far: 13, c: ['drop'], if: f => f.fly && !f.dud, any: 1 }, { w: 2.2, near: 2, far: 12, c: ['skim'], if: f => f.fly, any: 1 }, { w: 3, near: 0, far: 1.2, c: ['stab'], if: f => !f.fly }];

  // ==== 籠鳥：戸が開くと歌が来る。籠が重く、倒れると起きられない。x は籠の傾き ====
  set(WL, 'cagebird', { fold: 1, N: [0, -.03, .02], hp: 0 }, (s, c) => ({
    song: c([{ t: .40, pit: -.18, N: [0, .02, -.02], hp: -.25, fan: .4, e: 'out' }, { t: .90, pit: -.22, hp: -.35, up: .12, fold: .9, e: 'lin' }, { t: 1.08, pit: .10, hp: .05, jaw: .45, N: [0, -.02, .06], e: 'q' }, { t: 1.3, jaw: .30 }, { t: 1.5, jaw: .5 }, { t: 1.75, jaw: .2 }, { t: 2.0, jaw: 0 }, rest(2.7)], { cast: [1.0, 'song', .30], door: [.35, 2.0], track: .78 }),
    // 籠が傾き、頭から落ちて来る
    fall: c([{ t: .45, hy: -.16, pit: .30, up: .3, fold: .7, N: [0, -.05, .05], hr: .2, e: 'out' }, { t: .80, hy: -.20, pit: .42, hr: .3, e: 'lin' }, { t: .95, hy: .08, pit: .35, fold: .15, up: .6, e: 'q' }, { t: 1.14, pit: .85, N: [0, -.12, .10], fold: .3, up: .3, e: 'lin' }, { t: 1.28, hy: -.20, pit: .80, fold: .55, up: 0 }, { t: 1.9, pit: .5, fold: .8 }, rest(2.6)], { jump: [.86, 1.22, 1.1, .7], hit: [1.0, 1.26, 20, 40], track: .72, seg: 'H', rad: .32, open: [1.4, 2.1] }),
    // 昔の潮の高さを、正しい時刻に言う
    recite: c([{ t: .5, N: [0, .03, 0], hp: -.2 }, { t: .8, jaw: .35 }, { t: 1.0, jaw: .1 }, { t: 1.2, jaw: .4 }, { t: 1.4, jaw: .1 }, { t: 1.7, jaw: .3 }, { t: 1.9, jaw: 0, hh: .5 }, rest(2.6)], { idle: 1, says: [.75, 1.15, 1.6] }),
    scratch: c([{ t: .6, N: [.06, -.10, .02], hr: .7, rol: .15 }, { t: .8, hr: .4 }, { t: 1.0, hr: .7 }, { t: 1.2, hr: .4 }, rest(1.8)], { idle: 1 }),
    topple: c([{ t: .25, rol: .7, up: .7, fold: .3, jaw: .4, e: 'out' }, { t: .6, rol: 1.45, hy: -.30, pit: .5, fold: .15, up: .1, e: 'in' }, { t: 1.2, up: .5 }, { t: 1.5, up: 0 }, { t: 2.2, up: .5 }, { t: 2.5, up: 0 }, { t: 3.4, rol: 1.4 }, { t: 4.0, rol: .3, hy: -.1 }, rest(4.4)], { open: [.3, 3.7] }),
    hurt: c([{ t: .07, N: [0, 0, -.08], pit: -.2, up: .4, fold: .7, jaw: .5, e: 'out' }, rest(.5)], { mv: [0, .2, -.4] }), stag: c([{ t: .25, rol: .7, up: .7, fold: .3, e: 'out' }, { t: .6, rol: 1.45, hy: -.30, pit: .5, fold: .15, e: 'in' }, { t: 2.8 }, rest(3.6)], { open: [.2, 3.0] }), die: c([{ t: .25, rol: -.6, up: .7, fold: .2, jaw: .5, e: 'out' }, { t: .7, rol: -1.5, hy: -.32, pit: .4, fold: .2, up: .1, e: 'in' }, { t: 1.4, jaw: .2, fold: .4 }], { hold: 1, len: 99 }) }));
  CC.cagebird = [{ w: 3, near: 1.2, far: 11, c: ['song'] }, { w: 3, near: .4, far: 4.0, c: ['fall'] }, { w: 1, near: 0, far: 1.2, c: ['song'], cool: 6 }];

  // ==== 霜虱：line=1 で一本に締まる。trail=1 で足跡の上 ====
  set(ML, 'frostflea', { r: .8, h: .7, trail: .55, agit: .2 }, (s, c) => ({
    chill: c([{ t: .45, trail: 1, r: .5, h: .2, agit: 0 }, { t: .80, trail: 1, r: .3, h: .12, e: 'lin' }, { t: 1.1, trail: 0, r: 1.1, h: 1.5, agit: 1, e: 'q' }, { t: 1.5, r: 1.2 }, rest(2.1)], { cast: [.30, 'chill', .80], track: .7 }),
    blade: c([{ t: .45, trail: 0, line: .6, len: 1.0, r: .3, h: .3, lift: .1, e: 'out' }, { t: .84, line: 1, len: 1.2, agit: 0, e: 'lin' }, { t: .98, line: 1, len: 4.6, fx: .4, e: 'q' }, { t: 1.12, len: 5.2, fx: .8, e: 'lin' }, { t: 1.3, len: 5.0 }, { t: 1.6, line: .2, len: 2 }, rest(2.1)], { hit: [.95, 1.14, 14, 24], track: .74, seg: 'LN', rad: .26 }),
    seek: c([{ t: .4, trail: 0, r: 1.6, h: 1.2, agit: 1 }, { t: 1.4, r: 1.0 }, { t: 2.4, r: 1.7 }, rest(3.2)], { open: [.2, 3.0] }),
    breath: c([{ t: .8, trail: 0, r: .35, h: 1.1 }, { t: 1.6, r: .7, h: .4 }, { t: 2.4, r: .35, h: 1.1 }, rest(3.4)], { idle: 1 }),
    hurt: c([{ t: .08, r: 1.5, h: 1.3, agit: 1, trail: 0, e: 'out' }, rest(.6)], {}), stag: c([{ t: .15, r: 1.9, h: 1.4, agit: 1, trail: 0, e: 'out' }, { t: 1.8, r: 1.6 }, rest(2.4)], { open: [.1, 1.9] }), die: c([{ t: .25, r: 2.0, h: 1.6, agit: 1, trail: 0, e: 'out' }, { t: 1.6, r: 2.4, h: .05, agit: .1 }], { hold: 1, len: 99 }) }));
  CC.frostflea = [{ w: 3, near: 0, far: 3.4, c: ['chill'] }, { w: 3, near: .6, far: 4.4, c: ['blade'] }];
  // ==== 火の粉虫 ====
  set(ML, 'cinderfly', { r: .75, h: .9, lift: .5, agit: .4 }, (s, c) => ({
    cling: c([{ t: .5, r: .35, h: .5, lift: .9, agit: 0, fx: -.5, e: 'out' }, { t: .86, r: .22, h: .3, fx: -.7, e: 'lin' }, { t: 1.02, r: .5, h: 1.1, lift: .2, fx: .7, agit: 1, e: 'q' }, { t: 1.4, r: .7, fx: .4 }, rest(2.1)], { hit: [.98, 1.26, 6, 8], mv: [.90, 1.20, 2.4], track: .74, touch: .7, round: 1 }),
    ring: c([{ t: .5, r: 1.0, h: .3, lift: 0, ring: .5 }, { t: .8, r: 2.0, ring: 1, gap: .62, h: .3, e: 'out' }, { t: 1.25, ring: 1, h: 1.0 }, { t: 1.6, ring: .4, r: 1.2 }, rest(2.3)], { cast: [.45, 'ring', .72], track: .3 }),
    huddle: c([{ t: 1, r: .25, h: .25, lift: .05, agit: 0 }, { t: 3.4, r: .22 }, rest(4.4)], { idle: 1 }),
    scatter: c([{ t: .2, r: 2.0, h: 1.4, agit: 1, e: 'out' }, { t: 1.6, r: 1.4 }, rest(2.4)], { open: [.1, 1.8] }),
    hurt: c([{ t: .08, r: 1.3, agit: 1, e: 'out' }, rest(.6)], {}), stag: c([{ t: .15, r: 1.8, h: 1.4, agit: 1, e: 'out' }, { t: 1.7 }, rest(2.3)], { open: [.1, 1.8] }), die: c([{ t: .3, r: 1.8, h: 2.2, lift: 1.2, agit: 1, e: 'out' }, { t: 1.6, lift: 0, h: .1, r: 2.2 }], { hold: 1, len: 99 }) }));
  CC.cinderfly = [{ w: 3, near: 0, far: 2.4, c: ['cling'], if: f => !f.stk }, { w: 2.2, near: 0, far: 6, c: ['ring'], if: f => !f.stk, cool: 6 }];

  // ==== 壺蛸：T0 T1 が真ん中の二本。壺の口は前だけ ====
  set(TL, 'potocto', { curl: .3 }, (s, c) => ({
    reel: c([{ t: .45, hz: -.06, T0: [-.10, .42, .46], t0w: 1, t0c: 1.6, t0b: .5, T1: [.12, .36, .44], t1w: 1, t1c: 1.6, t1b: .5, squash: -.06, e: 'out' }, { t: .84, T0: [-.12, .55, .30], T1: [.14, .50, .28], t0c: 2.0, t1c: 2.0, squash: -.10, e: 'lin' }, { t: .98, T0: [-.06, .28, 1.05], t0c: .1, t0b: .1, T1: [.08, .24, 1.05], t1c: .1, t1b: .1, squash: .06, e: 'q' }, { t: 1.12, T0: [-.02, .05, 1.22], T1: [.02, .05, 1.24], e: 'lin' }, { t: 1.45, T0: [-.05, .05, .55], t0c: 1.2, T1: [.05, .05, .55], t1c: 1.2 }, { t: 1.8, t0w: 0, t1w: 0 }, rest(2.45)], { hit: [.95, 1.18, 20, 58], track: .72, seg: 0, seg2: 1, rad: .34, drain: .45 }),
    lash: c([{ t: .42, T2: [-.75, .35, .10], t2w: 1, t2c: 1.2, yaw: .2, e: 'out' }, { t: .76, T2: [-.85, .42, -.05], yaw: .25, e: 'lin' }, { t: .90, T2: [-.20, .15, 1.0], t2c: .1, yaw: 0, e: 'q' }, { t: 1.02, T2: [.75, .12, .75], yaw: -.2, e: 'lin' }, { t: 1.3 }, { t: 1.5, t2w: 0 }, rest(1.95)], { hit: [.86, 1.05, 14, 26], track: .62, seg: 2, rad: .24 }),
    ink: c([{ t: .5, hy: .20, pit: -.45, lift: 0, squash: -.12, e: 'out' }, { t: .9, hy: .26, pit: -.55, squash: -.20, e: 'lin' }, { t: 1.08, squash: .22, pit: -.2, e: 'q' }, { t: 1.5, hy: .05, pit: 0, squash: .05 }, rest(2.6)], { cast: [.62, 'ink', .48], track: .5, open: [1.6, 2.4] }),
    // 壺を並べる：石を一つ拾っては口へ寄せる
    stack: c([{ t: .8, T0: [-.35, -.15, .55], t0w: 1, t0c: .8 }, { t: 1.5, T0: [-.15, .25, .35], t0c: 1.8 }, { t: 2.1, T0: [.05, -.15, .40], t0c: .6 }, { t: 2.8, t0w: 0 }, rest(3.6)], { idle: 1 }),
    peek: c([{ t: .5, squash: -.08, T1: [.10, .30, .30], t1w: 1, t1c: 1.5 }, { t: 1.8, T1: [.14, .34, .26] }, { t: 2.4, t1w: 0 }, rest(3)], { idle: 1 }),
    bare: c([{ t: .15, squash: -.25, lift: .8, spr: .6, hy: .1, e: 'out' }, { t: .8, squash: .25, lift: 0, hy: -.08 }, { t: 1.8, squash: .1 }, rest(2.4)], { open: [.1, 2.0] }),
    hurt: c([{ t: .08, squash: .14, hz: -.08, curl: 1.4, e: 'out' }, rest(.5)], { mv: [0, .15, -.2] }), stag: c([{ t: .3, squash: .22, curl: -.3, spr: .5, rol: .2, e: 'out' }, { t: 2.2 }, rest(2.9)], { open: [.2, 2.3] }), die: c([{ t: .3, squash: -.2, lift: 1, curl: 1.8, e: 'out' }, { t: 1.0, squash: .35, lift: 0, curl: 0, spr: .8, rol: .3, e: 'q' }, { t: 1.8, squash: .5, curl: -.2 }], { hold: 1, len: 99 }) }));
  CC.potocto = [{ w: 4, near: 0, far: 1.4, c: ['reel'] }, { w: 2.4, near: 0, far: 1.2, c: ['lash'] }, { w: 6, near: 0, far: 2.4, c: ['ink'], q: 'behind', any: 1, cool: 4 }];

  // ==== 墨吐き ====
  set(TL, 'sumi', { curl: .1 }, (s, c) => ({
    pool: c([{ t: .5, squash: -.16, hy: .06, spr: .3, pit: -.10, e: 'out' }, { t: .80, squash: -.22, hy: .09, e: 'lin' }, { t: .98, squash: .20, hy: -.14, pit: .18, spr: .6, e: 'q' }, { t: 1.4, squash: .10 }, rest(2.1)], { cast: [.55, 'pool', .55], track: .7 }),
    // 墨の手：裾の一本を床へ突き入れる。床の黒の縁が伸びた所から出る
    hand: c([{ t: .40, T0: [.10, .30, .45], t0w: 1, t0c: 1.2, t0b: .5, pit: -.08, e: 'out' }, { t: .55, T0: [.08, -.95, .50], t0c: 0, t0b: .7, pit: .12, e: 'q' }, { t: 1.05, T0: [.08, -1.0, .52] }, { t: 1.4, t0w: 0, pit: 0 }, rest(1.95)], { cast: [.50, 'hand', .48], track: .45 }),
    // 裾を二本まとめて払う
    sweep: c([{ t: .45, yaw: .35, T0: [-.80, -.10, .10], t0w: 1, t0c: .6, T1: [-.85, -.35, .0], t1w: 1, t1c: .6, e: 'out' }, { t: .78, yaw: .42, T0: [-.90, .0, -.10], e: 'lin' }, { t: .92, yaw: 0, T0: [-.10, -.15, 1.05], T1: [-.10, -.40, 1.0], t0c: .1, t1c: .1, e: 'q' }, { t: 1.05, yaw: -.4, T0: [.80, -.15, .60], T1: [.80, -.40, .55], e: 'lin' }, { t: 1.3 }, { t: 1.5, t0w: 0, t1w: 0, yaw: 0 }, rest(2.0)], { hit: [.88, 1.08, 14, 28], mv: [.76, .98, .6], track: .64, seg: 0, seg2: 1, rad: .26 }),
    // 色写し：背の岩の色になる
    fade: c([{ t: .5, hy: -.20, squash: .12, curl: .6 }, { t: 1.2, hy: -.26 }, { t: 1.7 }, rest(2.2)], { fade: .7 }),
    sit: c([{ t: .8, hy: -.38, squash: .16, curl: .8 }, { t: 3.6, hy: -.40 }, { t: 3.9, hy: -.30, yaw: .3 }, rest(4.6)], { idle: 1, blend: 1 }),
    wring: c([{ t: .6, T0: [-.12, .10, .42], t0w: 1, t0c: 1.4, T1: [.12, .10, .42], t1w: 1, t1c: 1.4 }, { t: 1.2, yaw: .2, squash: .06 }, { t: 1.8, yaw: -.2 }, { t: 2.3, t0w: 0, t1w: 0, yaw: 0 }, rest(3)], { idle: 1 }),
    hurt: c([{ t: .08, squash: -.12, hz: -.08, pit: -.18, e: 'out' }, rest(.5)], { mv: [0, .2, -.7] }), stag: c([{ t: .3, hy: -.40, squash: .25, pit: .3, spr: .5, e: 'in' }, { t: 2.1 }, rest(2.8)], { open: [.2, 2.2] }), die: c([{ t: .3, squash: -.25, hy: .1, lift: .7, spr: .8, e: 'out' }, { t: 1.1, hy: -.62, squash: .4, lift: 0, pit: .4, curl: -.2, e: 'q' }, { t: 2.0, hy: -.74, squash: .55, spr: .9 }], { hold: 1, len: 99 }) }));
  CC.sumi = [{ w: 3, near: 1.0, far: 8, c: ['pool'], cool: 5 }, { w: 3, near: .6, far: 7, c: ['hand'], if: f => f.pools?.length }, { w: 3, near: 0, far: 1.2, c: ['sweep'] }, { w: 1.2, near: 3, far: 9, c: ['fade'], cool: 11 }];

  // ==== 鎧鸚鵡：hood で頭巾が閉じる ====
  set(TL, 'chamberknight', { curl: .2 }, (s, c) => ({
    // 束ね突き：四本が一本に縒れる
    lance: c([{ t: .50, hz: -.14, pit: -.10, T0: [-.10, .05, .55], t0w: 1, T1: [.10, .05, .55], t1w: 1, T2: [-.06, -.08, .55], t2w: 1, T3: [.06, -.08, .55], t3w: 1, t0c: 1, t1c: 1, t2c: 1, t3c: 1, e: 'out' }, { t: .90, hz: -.20, T0: [-.03, .05, .45], T1: [.03, .05, .45], T2: [-.03, 0, .45], T3: [.03, 0, .45], e: 'lin' }, { t: 1.03, hz: .10, T0: [-.03, .10, 1.15], T1: [.03, .10, 1.15], T2: [-.03, .04, 1.15], T3: [.03, .04, 1.15], t0c: 0, t1c: 0, t2c: 0, t3c: 0, t0b: 0, t1b: 0, t2b: 0, t3b: 0, e: 'q' }, { t: 1.15, hz: .22, T0: [-.02, .08, 1.35], T1: [.02, .08, 1.35], T2: [-.02, .03, 1.35], T3: [.02, .03, 1.35], e: 'lin' }, { t: 1.6 }, { t: 1.9, t0w: 0, t1w: 0, t2w: 0, t3w: 0, hz: 0 }, rest(2.5)], { hit: [1.0, 1.20, 28, 46], mv: [.92, 1.14, 1.4], track: .76, seg: 0, rad: .30 }),
    // 殻回し：殻が片側へ傾き、その側へ一回り
    spin: c([{ t: .55, rol: .32, yaw: .3, hy: .04, e: 'out' }, { t: .96, rol: .38, yaw: .4, e: 'lin' }, { t: 1.12, rol: .15, yaw: 0, hy: .08, spr: .5, e: 'q' }, { t: 1.40, rol: -.20 }, { t: 1.8, rol: -.05, hy: -.08 }, rest(2.75)], { turn: [.98, 1.48, -6.28], hit: [1.06, 1.34, 30, 56], mv: [1.0, 1.4, .8], track: .78, touch: 1.25, round: 1, quake: .3, open: [1.6, 2.5] }),
    shut: c([{ t: .16, hood: 1, hy: -.16, hz: -.10, lift: .9, spr: -1, curl: 1.6, squash: .1, e: 'out' }, { t: 1.7 }, { t: 2.0, hood: .3, lift: 0 }, rest(2.3)], { shut: [.10, 1.75] }),
    stow: c([{ t: .7, T0: [-.2, -.35, .7], t0w: 1, t0c: .8 }, { t: 1.4, T0: [-.05, .35, .25], t0c: 1.6 }, { t: 2.0, T0: [-.05, .5, .05] }, { t: 2.6, t0w: 0 }, rest(3.4)], { idle: 1 }),
    puff: c([{ t: .5, squash: -.08 }, { t: .8, squash: .12, hy: .05, e: 'q' }, { t: 1.4, squash: -.03, hy: 0 }, rest(2.2)], { idle: 1 }),
    hurt: c([{ t: .08, squash: .10, hz: -.06, e: 'out' }, rest(.45)], {}), stag: c([{ t: .35, hy: -.22, rol: .25, squash: .15, spr: .6, e: 'in' }, { t: 2.6 }, rest(3.4)], { open: [.2, 2.7] }), die: c([{ t: .4, hy: .08, lift: .6, curl: 1.5, e: 'out' }, { t: 1.3, hy: -.34, rol: .75, lift: 0, curl: 0, spr: .6, e: 'q' }, { t: 2.0, rol: .85 }], { hold: 1, len: 99 }) }));
  CC.chamberknight = [{ w: 3, near: .3, far: 2.8, c: ['lance'] }, { w: 2.6, near: 0, far: 1.6, c: ['spin'], any: 1 }];

  // ==== 骨蟹：前へは半歩しか出られない。骨の鋏は長く、重い ====
  set(CL, 'kani', { Rs: -.35, Ls: -.35, Lo: .15, Ro: .15 }, (s, c) => ({
    ...Object.fromEntries([['jabL', 'L', 'R', 1], ['jabR', 'R', 'L', -1]].map(([n, a, b, k]) => [n, c([{ t: .48, hy: -.07, rol: .16 * k, yaw: -.35 * k, spr: .10, [a]: [.02, .06, -.22], [a + 's']: .5, [a + 'o']: .30, [b]: [-.08, .02, -.06], e: 'out' }, { t: .80, hy: -.09, rol: .20 * k, yaw: -.42 * k, e: 'lin' }, { t: .93, rol: -.08 * k, yaw: .15 * k, hy: 0, [a]: [.14, .02, .20], [a + 's']: .55, e: 'q' }, { t: 1.10, yaw: .28 * k, [a]: [.22, -.02, .26], [a + 's']: .65, [a + 'o']: 0, e: 'lin' }, { t: 1.4 }, rest(2.0)], { hit: [.89, 1.12, 22, 38], mv: [.82, 1.14, 3.4], track: .62, side: k, seg: a, rad: .24, rattle: .15 })])),
    // 骨鋏：骨だけが高く上がり、両側から閉じる
    clamp: c([{ t: .50, hy: .05, pit: -.18, L: [.12, .36, -.04], Ls: .25, Lu: .75, Lo: .75, R: [.12, .36, -.04], Rs: .25, Ru: .75, Ro: .75, e: 'out' }, { t: .90, hy: .07, pit: -.22, L: [.16, .40, -.08], R: [.16, .40, -.08], Lo: .85, Ro: .85, e: 'lin' }, { t: 1.04, hy: -.04, pit: .10, L: [.02, .02, .16], Lu: -.1, Ls: -.2, R: [.02, .02, .16], Ru: -.1, Rs: -.2, e: 'q' }, { t: 1.15, L: [-.08, -.04, .20], Ls: -.55, Lo: 0, R: [-.08, -.04, .20], Rs: -.55, Ro: 0, e: 'lin' }, { t: 1.55 }, rest(2.2)], { hit: [1.0, 1.21, 26, 58], mv: [.96, 1.14, .45], track: .74, seg: 'L', seg2: 'R', rad: .28, rattle: .2 }),
    fit: c([{ t: .7, R: [-.10, .10, .02], Rs: -.9, L: [-.06, .06, .04], Ls: -.8, Lo: .5 }, { t: 1.3, Lo: .05, L: [-.10, .08, .02] }, { t: 1.9, Lo: .5 }, { t: 2.4, Lo: .05 }, rest(3.2)], { idle: 1, rattle: 1.2 }),
    hurt: c([{ t: .07, pit: -.10, rol: .12, hy: -.04, e: 'out' }, rest(.45)], { mv: [0, .2, -.35] }), stag: c([{ t: .25, pit: .12, rol: .26, hy: -.14, L: [.1, -.12, 0], R: [.1, -.12, 0], Lo: .5, Ro: .5, e: 'out' }, { t: 2.3 }, rest(3)], { open: [.2, 2.4] }), die: c([{ t: .22, pit: -.25, hy: .06, Lo: .8, Ro: .8, e: 'out' }, { t: .8, hy: -.22, rol: .15, spr: .35, L: [.12, -.18, 0], R: [.12, -.18, 0], e: 'q' }, { t: 1.5, tuck: .7, hy: -.24 }], { hold: 1, len: 99 }) }));
  CC.kani = [{ w: 3, near: .4, far: 3.6, c: ['jabL'] }, { w: 3, near: 0, far: .9, c: ['clamp'] }];
  // ==== 主：砂呑みのハサ ====
  set(CL, 'boss_kuro_kyokaku', { Rs: -.10, Ls: -.10, Lo: .35, Ro: .35, hy: -.08 }, (s, c) => ({
    ...Object.fromEntries([['jabL', 'L', 'R', 1], ['jabR', 'R', 'L', -1]].map(([n, a, b, k]) => [n, c([{ t: .54, hy: -.10, rol: .16 * k, yaw: -.35 * k, spr: .10, [a]: [.02, .06, -.22], [a + 's']: .5, [a + 'o']: .40, [b]: [-.08, .02, -.06], e: 'out' }, { t: .86, hy: -.12, rol: .20 * k, yaw: -.42 * k, e: 'lin' }, { t: 1.00, rol: -.08 * k, yaw: .15 * k, hy: 0, [a]: [.14, .02, .20], [a + 's']: .55, e: 'q' }, { t: 1.18, yaw: .28 * k, [a]: [.22, -.02, .26], [a + 's']: .65, [a + 'o']: 0, e: 'lin' }, { t: 1.5 }, rest(2.1)], { hit: [.96, 1.20, 24, 46], mv: [.90, 1.20, 4.2], track: .70, side: k, seg: a, rad: .26 })])),
    // 大鋏：両側へ大きく開き、止まり、閉じる
    hasami: c([{ t: .56, hy: .06, pit: -.20, hz: -.08, L: [.24, .30, -.06], Ls: .60, Lu: .55, Lo: .95, R: [.24, .30, -.06], Rs: .60, Ru: .55, Ro: .95, e: 'out' }, { t: .96, hy: .08, pit: -.24, L: [.28, .34, -.10], R: [.28, .34, -.10], Lo: 1.05, Ro: 1.05, e: 'lin' }, { t: 1.10, hy: -.04, pit: .10, hz: .10, L: [.06, .0, .24], Lu: -.1, Ls: -.2, R: [.06, .0, .24], Ru: -.1, Rs: -.2, e: 'q' }, { t: 1.21, L: [-.08, -.06, .32], Ls: -.60, Lo: 0, R: [-.08, -.06, .32], Rs: -.60, Ro: 0, e: 'lin' }, { t: 1.75 }, rest(2.4)], { hit: [1.06, 1.27, 34, 62], mv: [1.00, 1.22, 1.7], track: .80, seg: 'L', seg2: 'R', rad: .30 }),
    // 砂へ噛んだ鋏
    kamu: c([{ t: .16, pit: .18, hy: -.14, L: [-.06, -.30, .34], Ls: -.4, Lu: -.7, R: [-.06, -.30, .34], Rs: -.4, Ru: -.7, e: 'out' }, { t: .60, pit: .06, hz: -.08, hy: -.06, e: 'io' }, { t: 1.05, pit: .18, hz: .02, hy: -.14, e: 'io' }, { t: 1.55, pit: .04, hz: -.10, hy: -.05, rol: .06, e: 'io' }, { t: 2.0, pit: .17, hy: -.13, rol: 0, e: 'io' }, { t: 2.35, pit: -.08, hy: .04, L: [.05, .20, .10], R: [.05, .20, .10], e: 'out' }, rest(2.9)], { open: [.08, 2.30] }),
    // 回し払い：張り付いた相手を、体ごと一回り
    furi: c([{ t: .46, hy: -.12, rol: .10, yaw: .45, L: [.30, .0, .0], Ls: .9, R: [.30, .0, .0], Rs: .9, spr: .12, e: 'out' }, { t: .80, yaw: .52, hy: -.14, e: 'lin' }, { t: .96, yaw: 0, hy: -.02, rol: 0, e: 'q' }, { t: 1.40 }, rest(2.2)], { turn: [.84, 1.36, -6.28], hit: [.88, 1.28, 24, 56], track: .62, touch: .98, round: 1, quake: .3 }),
    fuku: c([{ t: .56, pit: -.34, hy: .08, L: [.12, -.06, -.12], R: [.12, -.06, -.12], e: 'out' }, { t: .96, pit: -.40, hy: .10, e: 'lin' }, { t: 1.08, pit: .10, hz: .08, e: 'q' }, { t: 1.6, pit: .02 }, rest(2.1)], { shoot: [1.08, 'suna'], track: .86 }),
    wake: c([{ t: .0, hy: -.26, pit: .05, L: [.0, -.30, .10], R: [.0, -.30, .10], Lo: .1, Ro: .1 }, { t: .5, hy: -.20 }, { t: .95, hy: .12, pit: -.26, L: [.30, .40, -.10], Ls: .6, Lu: .7, Lo: 1.0, R: [.30, .40, -.10], Rs: .6, Ru: .7, Ro: 1.0, e: 'q' }, { t: 1.6, pit: -.22 }, rest(2.3)], {}),
    hurt: c([{ t: .07, pit: -.10, rol: .12, hy: -.04, e: 'out' }, rest(.45)], {}), stag: c([{ t: .25, pit: .14, rol: .20, hy: -.14, L: [.1, -.12, 0], R: [.1, -.12, 0], Lo: .6, Ro: .6, e: 'out' }, { t: 1.6 }, rest(2.2)], { open: [.2, 1.5] }), die: c([{ t: .3, pit: -.30, hy: .10, Lo: .9, Ro: .9, e: 'out' }, { t: 1.1, hy: -.26, rol: .18, spr: .35, L: [.12, -.22, 0], R: [.12, -.22, 0], e: 'q' }, { t: 2.0, tuck: .6, hy: -.30 }], { hold: 1, len: 99 }) }));
  MC.boss_kuro_kyokaku.hasa1 = { ...MC.boss_kuro_kyokaku.hasami, chain: 1.42 }; // 二度続く鋏の一つ目。まだ噛まない
  CC.boss_kuro_kyokaku = [{ p: 1, w: 2, near: 0, far: 3.4, c: ['hasami'] }, { p: 1, w: 2.4, near: 0, far: 3.4, c: ['hasa1', 'hasami'] }, { p: 1, w: 1, near: 0, far: 1.2, c: ['furi'] }, { p: 1, w: 2.4, near: 1.8, far: 40, c: ['fuku'] }, { p: 2, w: 1.4, near: .6, far: 4.2, c: ['hasami'] }, { p: 2, w: 2, near: .6, far: 4.2, c: ['hasa1', 'hasami'] }, { p: 2, w: 2.6, near: .6, far: 4.4, c: ['jabL'] }, { p: 2, w: 1.2, near: 0, far: 1.2, c: ['furi'] }, { p: 2, w: 1.6, near: 3.4, far: 40, c: ['fuku'] }];

  // ==== 穴の海豹：穴の水が膨らみ、突き上げる。外へ出ると重い ====
  set(NL, 'holeseal', { H: [0, .10, -.10], pit: -.1 }, (s, c) => ({
    breach: c([{ t: .02, H: [0, -.2, -.6], pit: -1.2 }, { t: .95, H: [0, -.1, -.6], pit: -1.3, jaw: .1 }, { t: 1.08, H: [0, 1.15, -.35], pit: -1.15, jaw: .95, e: 'q' }, { t: 1.24, H: [0, 1.35, -.10], pit: -.7, jaw: .2, e: 'lin' }, { t: 1.55, H: [0, .30, .30], pit: .25, jaw: 0, e: 'in' }, { t: 1.75, H: [0, .02, .20], pit: .1 }, { t: 2.6, H: [0, .12, 0], jaw: .3 }, rest(3.4)], { hit: [1.04, 1.26, 32, 66], track: .10, seg: 'H', rad: .42, rise: [.98, 1.14], open: [1.7, 3.2] }),
    // 三度鳴らして、氷の下から叩く
    knock: c([{ t: .3, H: [0, -.2, -.5] }, { t: 1.6 }, rest(2.4)], { track: .5, cast: [.60, 'ice', .65], knocks: [.10, .36, .60] }),
    snap: c([{ t: .45, H: [.10, .28, -.40], pit: -.2, jaw: .2, e: 'out' }, { t: .78, H: [.12, .32, -.48], jaw: .35, e: 'lin' }, { t: .92, H: [0, .10, .34], pit: .1, jaw: .8, e: 'q' }, { t: 1.0, H: [0, .06, .42], jaw: 0, e: 'lin' }, { t: 1.35 }, rest(2.1)], { hit: [.88, 1.03, 20, 34], mv: [.80, .98, .5], track: .62, seg: 'H', rad: .28 }),
    slip: c([{ t: .5, H: [0, .02, .20], pit: .3 }, { t: 1.6, H: [0, -.1, .1], pit: .5 }, rest(1.7)], { sink: .6 }),
    gnaw: c([{ t: .5, H: [.12, .02, .05], rol: .7, jaw: .6 }, { t: .8, jaw: .1, H: [-.08, .02, .05] }, { t: 1.1, jaw: .6, H: [.12, .02, .05] }, { t: 1.4, jaw: .1, H: [-.08, .02, .05] }, { t: 2.0, H: [0, .30, 0], rol: 0, pit: -.5 }, rest(3)], { idle: 1 }),
    hurt: c([{ t: .09, H: [.10, .16, -.24], jaw: .5, e: 'out' }, rest(.5)], {}), stag: c([{ t: .3, H: [.1, .0, .1], rol: .8, jaw: .5, thr: .1, e: 'out' }, { t: 2.2, thr: 0 }, rest(2.9)], { open: [.2, 2.3] }), die: c([{ t: .3, H: [0, .5, -.2], pit: -.6, jaw: .9, e: 'out' }, { t: 1.1, H: [.1, -.04, .15], pit: .2, rol: 1.2, jaw: .3, e: 'q' }], { hold: 1, len: 99 }) }));
  CC.holeseal = [{ w: 3, near: 0, far: 1.5, c: ['snap'], if: f => !f.under }];

  // ==== 霧吐き蟇：x1 舌の伸び x2 喉袋 ====
  set(QL, 'fogtoad', { x1: 0, x2: 0 }, (s, c) => ({
    fog: c([{ t: .5, x2: .5, cp: -.12, hu: .1 }, { t: 1.05, x2: 1.0, cp: -.18, hu: .2, hy: .04, e: 'lin' }, { t: 1.25, x2: -.4, jaw: .35, cp: .05, hy: -.05, e: 'q' }, { t: 2.2, x2: -.5, jaw: .2 }, rest(3.1)], { fogAt: [1.2, 2.1], open: [2.1, 2.9] }),
    tongue: c([{ t: .40, hy: .14, pit: -.30, cp: .08, hu: .05, wink: 1, e: 'out' }, { t: .78, hy: .17, pit: -.34, hz: -.05, jaw: .15, e: 'lin' }, { t: .88, hy: -.02, pit: 0, jaw: .6, x1: .5, hz: .04, e: 'q' }, { t: .97, x1: 1, e: 'lin' }, { t: 1.12, x1: .9 }, { t: 1.35, x1: 0, jaw: .1 }, rest(2.0)].map(({ wink, ...k }) => k), { hit: [.86, 1.02, 22, 40], track: .62, seg: 'T', rad: .20, croak: .1 }),
    // 跳んで押し潰す
    hop: c([{ t: .50, hy: -.20, pp: .15, x2: .4, rol: .10, e: 'out' }, { t: .82, hy: -.25, e: 'lin' }, { t: .95, hy: .12, pit: -.35, rol: 0, e: 'q' }, { t: 1.25, pit: .15 }, { t: 1.40, hy: -.20, pit: 0, spr: 0, e: 'lin' }, { t: 1.7, hy: -.14 }, rest(2.5)].map(({ spr, ...k }) => k), { jump: [.90, 1.36, 1.6, .2], boom: [1.36, 0, 1.15, 18, 44], track: .74, quake: .35, loud: .7 }),
    croak: c([{ t: .5, x2: .9 }, { t: .8, x2: .3 }, { t: 1.1, x2: 1 }, { t: 1.4, x2: .3 }, { t: 1.7, x2: 1 }, { t: 2.1, x2: .2 }, rest(3)], { idle: 1, croaks: [.5, 1.1, 1.7] }),
    hurt: c([{ t: .08, hy: -.05, x2: .4, jaw: .2, e: 'out' }, rest(.45)], { mv: [0, .15, -.3] }), stag: c([{ t: .3, hy: -.16, rol: .25, jaw: .4, x1: .15, e: 'out' }, { t: 2.1 }, rest(2.8)], { open: [.2, 2.2] }), die: c([{ t: .3, pit: -.4, x2: .8, jaw: .5, e: 'out' }, { t: 1.0, hy: -.22, rol: 1.0, pit: 0, x2: -.7, jaw: .3, x1: .2, e: 'q' }, { t: 1.8, rol: 1.15 }], { hold: 1, len: 99 }) }));
  CC.fogtoad = [{ w: 4, near: 0, far: 6, c: ['fog'], cool: 13 }, { w: 3, near: .4, far: 1.7, c: ['tongue'] }, { w: 2, near: 1.4, far: 4.2, c: ['hop'] }, { w: 1.4, near: 0, far: .8, c: ['hop'], any: 1 }];

  // ==== 吊り蛭 ====
  set(HL, 'leechrope', { len: .42, sway: 1 }, (s, c) => ({
    drop: c([{ t: .55, len: .34, sway: 0, e: 'out' }, { t: .84, len: .30, e: 'lin' }, { t: .98, len: .78, w: .7, T: [0, 1.25, .35], e: 'q' }, { t: 1.10, len: .92, T: [0, .95, .55], w: .85, e: 'lin' }, { t: 1.45, w: .5, len: .85 }, { t: 1.9, w: 0, len: .55 }, rest(2.4)], { hit: [.95, 1.14, 16, 34], track: .72, seg: 0, rad: .30, drips: [.12, .34, .56] }),
    whip: c([{ t: .40, len: .30, w: .5, T: [.70, 1.7, -.2], curl: -.2, e: 'out' }, { t: .72, w: .7, T: [.85, 1.8, -.35], len: .30, e: 'lin' }, { t: .85, T: [.1, 1.05, 1.45], w: .95, len: 1.0, curl: .2, e: 'q' }, { t: .97, T: [-.9, 1.1, .5], e: 'lin' }, { t: 1.25, w: .4 }, rest(1.95)], { hit: [.82, 1.0, 14, 26], track: .60, seg: 0, rad: .26 }),
    sip: c([{ t: 1, len: .55 }, { t: 2.4, len: .60 }, rest(3.6)], { idle: 1 }),
    hurt: c([{ t: .08, len: .30, w: .4, T: [.3, 2.2, -.4], e: 'out' }, rest(.6)], {}), stag: c([{ t: .25, len: .95, sway: 6, e: 'out' }, { t: 2.0, sway: 3 }, rest(2.7)], { open: [.1, 2.1] }), die: c([{ t: .25, len: .4, sway: 8, e: 'out' }, { t: .9, len: 1.05, sway: 1, thin: .5, e: 'in' }], { hold: 1, len: 99 }) }));
  CC.leechrope = [{ w: 3, near: 0, far: .9, c: ['drop'], any: 1 }, { w: 2, near: .3, far: 1.2, c: ['whip'], any: 1 }];

  // ==== 氷柱蝙蝠 ====
  set(BL, 'iciclebat', { fold: 1 }, (s, c) => { const f = o => BL.pose(null, { flap: 1, fold: 0, ...o }), fc = (k, o) => BL.clip(f(), k, o); return {
    stab: c([{ t: .40, fold: 1, shiver: 1 }, { t: .84, shiver: 0, y: .02, e: 'lin' }, { t: .92, fold: 1, dive: 0 }, { t: 1.3 }, { t: 1.7, fold: .2, flap: .4 }, { t: 2.2, fold: 0, flap: 1 }], { hit: [.98, 1.14, 22, 36], drop: [.88, 1.13], track: .60, seg: 'H', rad: .26, stuck: 1.9 }),
    swoop: fc([{ t: .5, flap: .2, pit: -.3, e: 'out' }, { t: .82, flap: 0, dive: .4, e: 'lin' }, { t: .98, dive: .7, jaw: .8, fold: .3, e: 'q' }, { t: 1.12, jaw: 0, dive: .3 }, { t: 1.5, flap: 1.3, dive: 0, fold: 0 }, { t: 2.1 }], { hit: [.94, 1.14, 10, 14], skim: [.70, 1.35], track: .66, seg: 'H', rad: .34 }),
    sleep: c([{ t: 1.4, shiver: .1 }, { t: 1.7, shiver: 0, hh: .3 }, rest(3)], { idle: 1 }),
    hurt: fc([{ t: .07, rol: .8, jaw: .6, e: 'out' }, { t: .45, rol: 0, jaw: 0 }], {}), stag: fc([{ t: .25, fold: .5, flap: .2, rol: 1.2, e: 'out' }, { t: 1.8, flap: .3 }, { t: 2.4, fold: 0, rol: 0 }], { open: [.1, 1.9] }), die: fc([{ t: .3, fold: .4, flap: 0, rol: 1.5, e: 'out' }, { t: .9, fold: .7, rol: 2.8 }], { hold: 1, len: 99 }) }; });
  CC.iciclebat = [{ w: 1, near: 0, far: 6, c: ['swoop'], if: f => f.fly, any: 1 }];

  // ==== 梯子喰い：x1 舌。壁では体が立つ ====
  set(QL, 'cliffeater', { nu: 0 }, (s, c) => ({
    drag: c([{ t: .50, pit: -.45, hy: .10, f0w: 1, F0: [-.05, .42, .20], f1w: 1, F1: [-.05, .42, .20], jaw: .2, e: 'out' }, { t: .88, pit: -.52, F0: [-.05, .50, .16], F1: [-.05, .50, .16], e: 'lin' }, { t: 1.03, pit: .06, hy: -.04, hz: .16, F0: [-.12, .06, .42], F1: [-.12, .06, .42], e: 'q' }, { t: 1.16, hz: .0, F0: [-.12, .02, .20], F1: [-.12, .02, .20], e: 'lin' }, { t: 1.6, f0w: 0, f1w: 0 }, rest(2.35)], { hit: [1.0, 1.20, 12, 60], mv: [.95, 1.12, 1.0], track: .74, seg: 0, seg2: 1, rad: .30, pull: 5 }),
    lash: c([{ t: .42, hz: -.10, nu: -.1, jaw: .1, cp: -.08, e: 'out' }, { t: .76, hz: -.14, jaw: .2, e: 'lin' }, { t: .88, hz: .10, nu: .1, jaw: .8, nz: .15, e: 'q' }, { t: .98, nz: .25, jaw: .1, e: 'lin' }, { t: 1.3 }, rest(2.0)], { hit: [.84, 1.02, 20, 32], mv: [.76, .96, 1.2], track: .62, rad: .28 }),
    tail: c([{ t: .45, py: .5, ts: 1.0, ns: .5, e: 'out' }, { t: .80, py: .6, ts: 1.3, e: 'lin' }, { t: .95, py: -.3, ts: -.4, yaw: .3, e: 'q' }, { t: 1.08, py: -.6, ts: -1.4, yaw: .5, e: 'lin' }, { t: 1.4 }, rest(2.0)], { hit: [.90, 1.12, 14, 30], track: .10, round: 1, touch: 1.15 }),
    chew: c([{ t: .5, nu: .2, hr: .5, jaw: .5 }, { t: .8, jaw: .05 }, { t: 1.1, jaw: .5 }, { t: 1.4, jaw: .05 }, { t: 1.7, jaw: .5, hr: -.4 }, { t: 2.0, jaw: .05 }, rest(2.8)], { idle: 1 }),
    // 落とされた：背から落ち、起きられない
    flop: c([{ t: .25, rol: 1.5, hy: .20, e: 'out' }, { t: .55, rol: 3.05, hy: -.04, f0w: 1, F0: [.05, .55, 0], f1w: 1, F1: [.05, .55, 0], f2w: 1, F2: [.05, .50, 0], f3w: 1, F3: [.05, .50, 0], e: 'in' }, { t: 1.4, F0: [.1, .45, .1], F1: [0, .6, -.1] }, { t: 2.2, F0: [0, .6, -.1], F1: [.1, .45, .1] }, { t: 3.2, rol: 3.1 }, { t: 3.6, rol: 1.4, hy: .1 }, { t: 3.9, f0w: 0, f1w: 0, f2w: 0, f3w: 0 }, rest(4.2)], { open: [.3, 3.4] }),
    hurt: hurt(c), stag: c([{ t: .3, hy: -.10, rol: .3, jaw: .5, e: 'out' }, { t: 2.0 }, rest(2.7)], { open: [.2, 2.1] }), die: c([{ t: .3, rol: 1.5, hy: .2, e: 'out' }, { t: .7, rol: 3.05, hy: -.04, f0w: 1, F0: [.05, .5, 0], f1w: 1, F1: [.05, .5, 0], f2w: 1, F2: [.05, .45, 0], f3w: 1, F3: [.05, .45, 0], jaw: .5, e: 'in' }, { t: 1.8, F0: [.12, .30, .05], F1: [.12, .30, .05], F2: [.12, .28, 0], F3: [.12, .28, 0] }], { hold: 1, len: 99 }) }));
  CC.cliffeater = [{ w: 3, near: .1, far: 1.8, c: ['drag'] }, { w: 3, near: .1, far: 1.8, c: ['lash'] }, { w: 3, near: 0, far: 1.0, c: ['tail'], q: 'behind', any: 1 }];

  // ==== 樋の獣：雨の日の仕事をまだしている。水を吐き、縁から落ちて来る ====
  set(QL, 'gutterbeast', { nu: -.1, jaw: .45 }, (s, c) => ({
    // 腹が膨らみ、顎が下がり、溜めた水を真っ直ぐ吐く
    spout: c([{ t: .50, cp: -.12, nu: .5, hu: .4, jaw: .1, hz: -.06, hy: .10, pit: -.24, e: 'out' }, { t: .96, nu: .58, hz: -.10, hy: .13, e: 'lin' }, { t: 1.12, hy: 0, pit: 0, nu: -.30, hu: -.10, jaw: .95, hz: .06, e: 'q' }, { t: 1.75, nu: -.34 }, { t: 2.0, jaw: .4 }, rest(2.7)], { cast: [.96, 'water', .28], spray: [1.10, 1.70], track: .80, open: [1.85, 2.5] }),
    pounce: c([{ t: .48, hy: -.28, pp: .28, hz: -.12, rol: .16, e: 'out' }, { t: .84, hy: -.32, e: 'lin' }, { t: .98, hy: .05, pit: -.30, f0w: 1, F0: [0, .30, .22], f1w: 1, F1: [0, .30, .22], e: 'q' }, { t: 1.22, pit: .18, F0: [0, .02, .26], F1: [0, .02, .26], e: 'lin' }, { t: 1.40, hy: -.16, f0w: 0, f1w: 0, pit: 0 }, rest(2.45)], { jump: [.92, 1.24, 1.2, .5], boom: [1.24, .5, 1.1, 24, 52], track: .72, quake: .45, loud: .9 }),
    gnash: c([{ t: .44, nu: .15, ns: .35, jaw: .8, hz: -.08, e: 'out' }, { t: .74, ns: .42, jaw: .9, e: 'lin' }, { t: .87, ns: -.1, nz: .12, hz: .10, jaw: .7, e: 'q' }, { t: .97, ns: -.35, jaw: 0, e: 'lin' }, { t: 1.25 }, rest(1.95)], { hit: [.83, 1.0, 18, 32], mv: [.74, .94, .8], track: .60, rad: .26 }),
    still: c([{ t: 2, jaw: .45 }, rest(4)], { idle: 1 }), drip: c([{ t: .6, nu: -.3, jaw: .7 }, { t: 2.0, jaw: .6 }, rest(2.8)], { idle: 1 }),
    hurt: hurt(c, { hz: -.03, ns: .15, ear: 0 }, .4), stag: c([{ t: .3, hy: -.18, rol: .15, nu: -.5, e: 'out' }, { t: 2.3 }, rest(3)], { open: [.2, 2.4] }), die: c([{ t: .3, hy: -.1, nu: .3, jaw: .9, e: 'out' }, { t: .9, hy: -.36, rol: .5, nu: -.6, cp: .3, e: 'in' }, { t: 1.3, rol: .55 }], { hold: 1, len: 99 }) }));
  CC.gutterbeast = [{ w: 3, near: 1.0, far: 5.5, c: ['spout'], cool: 4 }, { w: 3, near: 1.2, far: 4.2, c: ['pounce'] }, { w: 3, near: 0, far: 1.1, c: ['gnash'] }];

  // ==== 葦の手：株は動かない。走る足と、止まる足を掴む ====
  set(TL, 'reedhands', { curl: 0 }, (s, c) => ({
    ankle: c([{ t: .45, T0: [.05, .45, .10], t0w: .8, t0c: -.3, t0b: .3, e: 'out' }, { t: .84, T0: [.02, .55, -.05], t0c: -.6, e: 'lin' }, { t: .98, T0: [0, .16, .85], t0w: 1, t0c: .2, t0b: .4, e: 'q' }, { t: 1.10, T0: [0, .10, 1.05], t0c: .9, e: 'lin' }, { t: 1.4, T0: [0, .12, .75] }, { t: 1.7, t0w: 0 }, rest(2.15)], { hit: [.95, 1.16, 8, 40], track: .72, seg: 0, rad: .34 }),
    // 四本が同じ側から輪に倒れ、水へ引く
    drag: c([{ t: .55, T0: [-.35, .75, .2], t0w: .9, T1: [.35, .75, .2], t1w: .9, T2: [-.2, .8, -.1], t2w: .9, T3: [.2, .8, -.1], t3w: .9, e: 'out' }, { t: 1.02, T0: [-.42, .85, .05], T1: [.42, .85, .05], T2: [-.25, .9, -.2], T3: [.25, .9, -.2], e: 'lin' }, { t: 1.18, T0: [-.25, .25, .95], T1: [.25, .25, .95], T2: [-.12, .40, .85], T3: [.12, .40, .85], t0c: .8, t1c: .8, t2c: .8, t3c: .8, e: 'q' }, { t: 1.32, T0: [-.1, .08, .80], T1: [.1, .08, .80], T2: [-.05, .1, .7], T3: [.05, .1, .7], e: 'lin' }, { t: 1.8 }, { t: 2.2, t0w: 0, t1w: 0, t2w: 0, t3w: 0 }, rest(2.75)], { hit: [1.14, 1.36, 18, 62], track: .90, seg: 0, seg2: 1, rad: .44 }),
    send: c([{ t: .8, spr: .1, yaw: .3 }, { t: 1.8, yaw: -.3 }, rest(2.8)], { idle: 1 }),
    hurt: c([{ t: .08, spr: -.35, squash: .1, e: 'out' }, rest(.5)], {}), stag: c([{ t: .3, spr: .7, lift: .6, e: 'out' }, { t: 2.0 }, rest(2.7)], { open: [.2, 2.1] }), die: c([{ t: .3, spr: -.5, e: 'out' }, { t: 1.2, spr: .9, lift: 1, e: 'q' }, { t: 2.0, hy: -.5 }], { hold: 1, len: 99 }) }));
  CC.reedhands = [{ w: 3, near: 0, far: 1.0, c: ['ankle'], any: 1 }, { w: 2, near: 0, far: 1.0, c: ['drag'], any: 1, cool: 6 }];
  // ==== 熱水の管虫：hood=1 で房が引っ込む ====
  set(TL, 'tubeworm', { hood: 0 }, (s, c) => ({
    geyser: c([{ t: .12, hood: 1, e: 'out' }, { t: .6, squash: -.05 }, { t: 1.12, squash: -.10, e: 'lin' }, { t: 1.24, squash: .12, e: 'q' }, { t: 1.7, squash: 0 }, { t: 2.2, hood: .6 }, rest(2.9)], { cast: [.30, 'geyser', .92], track: .1, shut: [.10, 2.3] }),
    stab: c([{ t: .40, T0: [.0, 1.75, -.10], t0w: .8, t0b: .2, x: 0, e: 'out' }, { t: .74, T0: [0, 1.85, -.30], e: 'lin' }, { t: .88, T0: [0, 1.15, 1.10], t0w: 1, t0c: 0, e: 'q' }, { t: .98, T0: [0, .85, 1.35], e: 'lin' }, { t: 1.4 }, { t: 1.7, t0w: 0 }, rest(2.1)].map(({ x, ...k }) => k), { hit: [.84, 1.04, 14, 26], track: .62, seg: 0, rad: .26 }),
    sip: c([{ t: .6, hood: .5 }, { t: 1.4, hood: 0 }, { t: 2.4, hood: .3 }, rest(3.4)], { idle: 1 }),
    hurt: c([{ t: .06, hood: 1, e: 'out' }, { t: .9 }, rest(1.3)], {}), stag: c([{ t: .2, hood: -.4, spr: .3, e: 'out' }, { t: 2.2 }, rest(2.8)], { open: [.1, 2.3] }), die: c([{ t: .3, hood: 1, e: 'out' }, { t: 1.4, hood: -.3, spr: .7, lift: .8, e: 'q' }], { hold: 1, len: 99 }) }));
  CC.tubeworm = [{ w: 3, near: 0, far: 2.6, c: ['geyser'], any: 1, cool: 3.4 }, { w: 3, near: 0, far: 1.4, c: ['stab'], any: 1 }];
  // ==== 鎖蚯蚓 ====
  set(HL, 'chainworm', { len: .82, sway: 1 }, (s, c) => ({
    // 鎖が一節ずつ持ち上がり、鉤が前へ飛ぶ
    hook: c([{ t: .50, len: .62, w: .5, T: [.3, 1.9, -.7], curl: -.5, e: 'out' }, { t: .95, len: .60, w: .7, T: [.4, 2.2, -1.0], curl: -.7, e: 'lin' }, { t: 1.10, len: 1.0, w: .95, T: [0, .85, 1.7], curl: .3, e: 'q' }, { t: 1.22, T: [0, .55, 2.2], e: 'lin' }, { t: 1.7, T: [0, .5, 1.6] }, { t: 2.1, w: 0 }, rest(2.6)], { hit: [1.06, 1.28, 20, 60], track: .82, seg: 0, rad: .36, clank: [.2, .45, .7] }),
    // 全体が床に寝てから、横へ払う
    sweep: c([{ t: .50, len: 1.0, w: .85, T: [1.6, .25, .3], curl: .2, e: 'out' }, { t: .84, w: .95, T: [1.9, .22, -.1], e: 'lin' }, { t: 1.0, T: [.3, .28, 1.9], w: 1, e: 'q' }, { t: 1.14, T: [-1.6, .30, 1.0], e: 'lin' }, { t: 1.5 }, { t: 2.0, w: 0 }, rest(2.6)], { hit: [.96, 1.18, 26, 46], track: .72, seg: 0, rad: .34, clank: [.1, .3] }),
    feel: c([{ t: 1.0, w: .5, T: [.5, .4, .6] }, { t: 2.0, T: [-.5, .4, .6] }, { t: 3.0, w: 0 }, rest(4)], { idle: 1 }),
    hurt: c([{ t: .08, w: .3, T: [.5, 1.6, -.6], e: 'out' }, rest(.6)], {}), stag: c([{ t: .3, len: 1.1, sway: 8, e: 'out' }, { t: 2.3, sway: 3 }, rest(3)], { open: [.1, 2.4] }), die: c([{ t: .3, len: .7, sway: 9, e: 'out' }, { t: 1.0, len: 1.25, sway: 1, e: 'in' }], { hold: 1, len: 99 }) }));
  CC.chainworm = [{ w: 3, near: .4, far: 2.0, c: ['hook'], any: 1 }, { w: 3, near: 0, far: 1.7, c: ['sweep'], any: 1 }];
  // ==== 鬼火釣り：hood が口の開き。T0 は灯の茎 ====
  set(TL, 'lurelight', { hood: .06, T0: [0, 1.15, 1.05], t0w: 1, t0c: .3, t0b: .7 }, (s, c) => ({
    gulp: c([{ t: .30, T0: [0, 1.10, 1.0], blink: 1, e: 'out' }, { t: .92, hood: .10, hy: -.10, T0: [0, 1.05, .75], e: 'lin' }, { t: 1.06, hood: 1, hy: .16, hz: .30, pit: -.30, T0: [0, 1.5, .1], e: 'q' }, { t: 1.20, hood: .0, hy: .06, hz: .62, pit: .16, e: 'lin' }, { t: 1.7, hz: .35, pit: .05 }, { t: 2.4, hz: .1, hy: -.05 }, rest(3.2)].map(({ blink, ...k }) => k), { hit: [1.02, 1.24, 38, 68], mv: [.98, 1.20, .9], track: .78, touch: 1.15, open: [1.35, 2.7], blink: .15, quake: .4 }),
    drop: c([{ t: .45, T0: [0, 1.45, .8], e: 'out' }, { t: .80, T0: [0, 1.5, .7], e: 'lin' }, { t: .98, T0: [0, .10, 1.25], t0b: .9, e: 'q' }, { t: 1.4 }, rest(2.2)], { cast: [.40, 'lamp', .60], track: .72 }),
    hum: c([{ t: 1.2, T0: [.35, 1.1, 1.0], hood: .10 }, { t: 2.6, T0: [-.35, 1.2, 1.0], hood: .04 }, rest(4)], { idle: 1 }),
    // 茎を斬られた：口の在りかが自分でも分からない
    thrash: c([{ t: .15, hood: .9, t0w: 0, yaw: .4, e: 'out' }, { t: .5, hood: 0, yaw: -.5 }, { t: .85, hood: 1, yaw: .5 }, { t: 1.2, hood: 0, yaw: -.4 }, { t: 1.8, hood: .4, yaw: 0, squash: .1 }, { t: 2.8 }, rest(3.2)], { open: [1.2, 2.9], hit: [.80, .95, 20, 40], touch: 1.0, round: 1, track: 0 }),
    hurt: c([{ t: .08, hz: -.06, hood: .25, e: 'out' }, rest(.45)], {}), stag: c([{ t: .3, hood: .8, rol: .15, hy: -.06, e: 'out' }, { t: 2.4 }, rest(3.1)], { open: [.2, 2.5] }), die: c([{ t: .4, hood: 1, hy: .1, pit: -.2, e: 'out' }, { t: 1.4, hood: .5, hy: -.16, squash: .2, t0w: 0, pit: .1, e: 'q' }], { hold: 1, len: 99 }) }));
  CC.lurelight = [{ w: 4, near: 0, far: 1.3, c: ['gulp'] }, { w: 3, near: .6, far: 2.0, c: ['drop'], if: f => f.lure }, { w: 2, near: 0, far: .7, c: ['thrash'], if: f => !f.lure, any: 1, cool: 5 }];
  // ==== 立ち鷺 ====
  set(WL, 'heron', { fold: 1, N: [0, -.02, -.10], hp: .05 }, (s, c) => ({
    pierce: c([{ t: .60, N: [0, -.22, -.62], hp: .10, pit: -.12, e: 'out' }, { t: .94, N: [0, -.26, -.74], hp: .22, pit: -.16, e: 'lin' }, { t: 1.06, N: [0, -.62, .55], hp: .75, pit: .42, hz: .10, e: 'q' }, { t: 1.14, N: [0, -1.05, .72], hp: 1.0, pit: .52, hz: .16, e: 'lin' }, { t: 1.7, hr: .15 }, { t: 2.2, hr: -.15 }, { t: 2.7, hr: .15 }, { t: 3.2, hr: -.1 }, { t: 3.6, N: [0, -.5, .2], hp: .4, pit: .2 }, rest(4.4)], { hit: [1.02, 1.19, 36, 58], mv: [.98, 1.14, .8], track: .78, seg: 'H', rad: .24, open: [1.25, 3.5], still: [.1, .94] }),
    buffet: c([{ t: .50, yaw: .45, foldR: -.7, upR: .3, swR: .5, N: [0, -.05, -.25], e: 'out' }, { t: .80, yaw: .55, upR: .4, swR: .7, e: 'lin' }, { t: .95, yaw: -.05, upR: -.1, swR: 0, e: 'q' }, { t: 1.08, yaw: -.6, swR: -.6, upR: -.35, e: 'lin' }, { t: 1.45 }, rest(2.2)], { hit: [.91, 1.11, 20, 36], mv: [.80, 1.02, .9], track: .66, seg: 'WR', touch: 1.12, round: 1 }),
    post: c([{ t: 2, hh: .25 }, { t: 5, hh: -.1 }, rest(7)], { idle: 1 }),
    unfold: c([{ t: .8, N: [0, .06, .05], hp: -.1, fold: .8 }, { t: 1.4, fold: .4, up: .4 }, rest(2)], {}),
    hurt: c([{ t: .08, N: [.12, -.05, -.25], pit: -.1, up: .3, fold: .7, jaw: .4, e: 'out' }, rest(.5)], { mv: [0, .2, -.5] }), stag: c([{ t: .35, hy: -.30, pit: .25, fold: .35, up: -.2, N: [.1, -.5, .2], hr: .5, jaw: .3, e: 'in' }, { t: 2.3 }, rest(3.1)], { open: [.2, 2.4] }), die: c([{ t: .3, up: .7, fold: .15, N: [0, .1, -.2], jaw: .5, e: 'out' }, { t: 1.3, hy: -1.14, pit: .9, rol: .7, fold: .3, foldR: .4, up: -.1, N: [.2, -.9, .5], hp: .5, e: 'in' }], { hold: 1, len: 99 }) }));
  CC.heron = [{ w: 4, near: .8, far: 2.5, c: ['pierce'], cone: 1 }, { w: 3, near: 0, far: 1.2, c: ['buffet'], any: 1 }];
  // ==== 塩田蛙：泡の中から出ない ====
  set(QL, 'panfrog', { x1: 0, x2: 0 }, (s, c) => ({
    foam: c([{ t: .5, x2: .6, cp: -.10 }, { t: .92, x2: 1.1, cp: -.14, hy: .02, e: 'lin' }, { t: 1.06, x2: -.3, jaw: .3, hy: -.02, e: 'q' }, { t: 1.5, jaw: .1 }, rest(2.3)], { cast: [.62, 'foam', .46], track: .7, froth: 1.05 }),
    tongue: c([{ t: .36, cp: .06, hu: .05, e: 'out' }, { t: .72, hz: -.03, jaw: .12, e: 'lin' }, { t: .82, jaw: .5, x1: .5, e: 'q' }, { t: .90, x1: 1, e: 'lin' }, { t: 1.02, x1: .9 }, { t: 1.2, x1: 0, jaw: .1 }, rest(1.8)], { hit: [.80, .95, 12, 20], track: .56, seg: 'T', rad: .16 }),
    blink: c([{ t: .8, x2: .5 }, { t: 1.2, x2: 0 }, { t: 1.8, x2: .5 }, rest(2.8)], { idle: 1, croaks: [.7, 1.7] }),
    flee: c([{ t: .30, hy: -.05, pp: .2, e: 'out' }, { t: .45, hy: .06, pit: -.3, e: 'q' }, { t: .85, pit: .1 }, { t: 1.0, hy: -.04, pit: 0 }, rest(1.4)], { jump: [.40, .92, .7, -2.5], away: 1 }),
    hurt: c([{ t: .06, hy: -.04, x2: .3, e: 'out' }, rest(.4)], { mv: [0, .15, -.5] }), stag: c([{ t: .25, rol: .8, jaw: .4, x1: .1, e: 'out' }, { t: 1.8 }, rest(2.4)], { open: [.1, 1.9] }), die: c([{ t: .25, pit: -.4, x2: .8, e: 'out' }, { t: .8, rol: 2.6, hy: .02, pit: 0, x2: -.4, jaw: .3, e: 'q' }], { hold: 1, len: 99 }) }));
  CC.panfrog = [{ w: 4, near: 0, far: 7, c: ['foam'], cool: 3 }, { w: 3, near: .2, far: 1.1, c: ['tongue'] }];
  // ==== 砂鰭 ====
  set(NL, 'sandfin', { H: [0, 0, 0], jaw: .04 }, (s, c) => ({
    // 背びれが一度沈み、沈んだ線の先から跳び上がる
    breach: c([{ t: .45, H: [0, -.15, -.1], pit: .15, e: 'out' }, { t: .95, H: [0, -.2, -.2], pit: -.3, jaw: .2, e: 'lin' }, { t: 1.08, H: [0, .55, .25], pit: -.55, jaw: .95, e: 'q' }, { t: 1.22, H: [0, .70, .55], pit: -.15, jaw: .5, e: 'lin' }, { t: 1.36, H: [0, .25, .5], pit: .35, jaw: 0 }, { t: 1.7, H: [0, 0, 0], pit: .1 }, rest(2.6)], { hit: [1.04, 1.28, 34, 58], ride: [.55, 1.55, 11], burst: 1, dig: [.30, 1.02], track: .82, tr: 2.4, seg: 'H', rad: .42 }),
    // 尾だけが立ち、砂を扇に掛ける
    spray: c([{ t: .45, H: [0, -.1, -.2], pull: .4, thr: .05, e: 'out' }, { t: .80, H: [.1, -.1, -.3], yaw: .6, e: 'lin' }, { t: .98, H: [-.3, 0, 0], yaw: -.9, thr: .35, e: 'q' }, { t: 1.4, thr: 0 }, rest(2.2)], { cast: [.62, 'sand', .36], track: .55, tailup: [.3, 1.2] }),
    // 岩に乗り上げた：腹を見せて跳ねる
    beach: c([{ t: .25, H: [0, .3, -.2], rol: .8, jaw: .8, thr: .3, e: 'out' }, { t: .7, H: [0, .05, .1], rol: 2.4, thr: .4 }, { t: 1.5, rol: 2.7, thr: .15, jaw: .3 }, { t: 2.3, rol: 2.4, thr: .45, jaw: .8 }, { t: 3.6, rol: 2.6, thr: .1 }, rest(4.4)], { open: [.2, 3.8], up: 1 }),
    drift: c([{ t: 1.5, rol: .15 }, { t: 3, rol: -.15 }, rest(4.5)], { idle: 1 }),
    hurt: c([{ t: .08, H: [.12, .05, -.2], rol: .4, jaw: .4, e: 'out' }, rest(.5)], {}), stag: c([{ t: .3, H: [0, .1, 0], rol: 1.6, thr: .3, jaw: .6, e: 'out' }, { t: 2.2, thr: .1 }, rest(3)], { open: [.2, 2.3], up: 1 }), die: c([{ t: .3, H: [0, .5, -.2], pit: -.5, jaw: 1, thr: .4, e: 'out' }, { t: 1.1, H: [0, 0, .1], rol: 1.6, thr: .1, e: 'q' }, { t: 2, thr: 0, jaw: .3 }], { hold: 1, len: 99, up: 1 }) }));
  CC.sandfin = [{ w: 4, near: 1.5, far: 9, c: ['breach'], any: 1 }, { w: 2.4, near: 0, far: 3.5, c: ['spray'], any: 1, cool: 5 }];
  // ==== 鐘水母：squash の負が縮む（伸び切る）、正が開く ====
  set(TL, 'belljelly', { lift: 1, curl: .1 }, (s, c) => ({
    dangle: c([{ t: .55, squash: -.22, hy: .35, spr: -.3, e: 'out' }, { t: 1.02, squash: -.30, hy: .55, spr: -.45, e: 'lin' }, { t: 1.22, squash: .22, hy: -.55, spr: .5, e: 'q' }, { t: 1.42, hy: -.70, spr: .75, squash: .28 }, { t: 1.9, hy: -.55 }, rest(2.7)], { hit: [1.16, 1.44, 20, 40], mv: [.6, 1.1, 1.2], track: .95, touch: 1.2, round: 1 }),
    numb: c([{ t: .5, hy: -.1, squash: .1, e: 'out' }, { t: 1.05, hy: -.2, squash: -.18, e: 'lin' }, { t: 1.18, squash: .30, hy: .05, spr: .3, e: 'q' }, { t: 1.8, squash: .1 }, rest(2.7)], { ring: [1.15, 6.5, 6.5, 22], track: .5, rimrun: [.35, 1.10] }),
    bloom: c([{ t: 1.0, squash: .2, hy: .1 }, { t: 1.8, squash: -.15, hy: .25 }, { t: 2.8, squash: .2 }, { t: 3.6, squash: -.15 }, rest(4.6)], { idle: 1 }),
    hurt: c([{ t: .08, squash: -.22, hy: .15, e: 'out' }, rest(.6)], {}), stag: c([{ t: .35, squash: .3, hy: -.6, rol: .3, e: 'out' }, { t: 2.3, hy: -.7 }, rest(3.1)], { open: [.2, 2.4], dark: 1 }), die: c([{ t: .4, squash: -.3, hy: .3, e: 'out' }, { t: 1.8, squash: .55, hy: -1.25, lift: .6, rol: .3, e: 'in' }], { hold: 1, len: 99, dark: 1 }) }));
  CC.belljelly = [{ w: 3, near: 0, far: 1.4, c: ['dangle'], any: 1 }, { w: 2.6, near: 0, far: 5, c: ['numb'], any: 1, cool: 5 }];
}
