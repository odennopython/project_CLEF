// 都の下の陸（y -72 前後）に、落ちた都の残骸・そこに棲む者・ここでしか取れない品（docs/99）。都から落ちた者が、昇る風へ向かう途中で会う七か所
//  形は都の部品（machi.bin）を置くだけ（riku.js の okuG が読む）。敵の拠点は、下の陸に居る間だけ W.sites に入れる：真上の都に居る時に、下の敵が本物の数（16 まで）を食わないため
//  高さ y は本物の頁で測って書いた（katachi/tenkuu/shita_taka.sh）。物を動かしたら測り直す事
import { O } from './kazu.js'; import { MACHI9 } from '../shio_kie.js';
import { SHITA_Y } from './shita_y.js';
const { PI, hypot: H, sin: S, cos: C, max, min } = Math, E = PI / 2, W_ = -PI / 2, N_ = PI, S_ = 0;
/** 所：[番号, x, z, 物[[部品, dx, dz, 向き, 大きさ, 当たりの半径, 当たりの高さ]…], 敵[[種, dx, dz, 向き, 足す物]…], 品[種, 番号, dx, dz]] */
export const TOKORO = [
  /* 割れた鐘に祈り続ける三人 */ ['inori', 335, 92, [['warekane', 0, -7, .4, 1.1, 2.6, 5], ['iekuzure', -17, 13, .7, 1, 6.5, 6], ['shokudai', -4, -4, 0, 1, .3, 2.4], ['shokudai', 4, -4.4, 0, 1, .3, 2.4], ['gareki', 9, 4, 1, 1.3], ['gareki', -9, -8, 2, 1.1], ['kusamura', 12, -6, 0, 1.4], ['kusamura', -7, 5, 1, 1.2], ['orebashira', 13, 10, 2.2, 1.1, 1, 3]],
    [['tk_inori', 0, 1.4, N_, { koto: 'sokoinori', honmono: 1 }], ['tk_inori', -3.4, .6, N_ - .4, { koto: 'sokoinori', honmono: 1 }], ['tk_inori', 3.4, .6, N_ + .4, { koto: 'sokoinori', honmono: 1 }], ['tk_yumi', -9, 16, S_]], ['c', 'nokorika', 0, -3.2]],
  /* 首の無い像の並木。二つは像ではない */ ['zou', 195, -178, [...[-13, -6.5, 6.5, 13].map((z, i) => ['zou_kubinashi', -5.5, z, E, 1.1, .9, 3.4]), ...[-13, 0, 6.5, 13].map(z => ['zou_kubinashi', 5.5, z, W_, 1.1, .9, 3.4]), ['gareki', -1.5, 8, .6, 1], ['buki', 9, -9, 1, 1], ['kusamura', -9, 3, 0, 1.3]],
    [['tk_ishi', -5.5, 0, E], ['tk_ishi', 5.5, -6.5, W_], ['tk_monban', 0, -18, S_]], ['c', 'osore', 0, -14]],
  /* 市ごと落ちた荷車を、番獣があさる */ ['ni', 112, 165, [['dashi', 0, 0, .5, 1.1, 2, 3], ['yatai', 8, 5, 2.1, 1, 1.8, 2.6], ['taru', -4.5, 3, 0, 1.2, .6, 1.2], ['taru', -5.6, 4.6, 1, 1.1, .6, 1.2], ['warezubo', 3, -3.6, 0, 1.1], ['warezubo', -2.6, -4.4, 2, 1], ['warezubo', 5.4, -1.8, 4, .9], ['nagadai', -9, -6, .9, 1.1, 1.2, 1.1], ['gareki', 11, -4, 0, 1.2], ['kusamura', 10, 10, 0, 1.3]],
    [['tk_shishi', -6.5, -1.5, E], ['tk_shishi', 5, -7, S_], ['tk_mai', 13, 12, W_]], ['c', 'sokonashi', 3.4, 2.8]],
  /* 落ちた鐘を、今も時ごとに打つ門番。音が遠くから聞こえる */ ['kane', -20, 329, [['warekane', 0, 0, 1.8, 1.25, 3, 6], ['orebashira', 11, -6, .4, 1.3, 1.1, 3.6], ['orebashira', -10, -7, 2, 1.2, 1.1, 3.4], ['gareki', 6, 5, 0, 1.3], ['gareki', -7, 4, 2, 1.1], ['kusamura', 13, 4, 0, 1.4], ['rinkiri', 16, -1, .5, 1.1, 2.4, 1.2]],
    [['tk_monban', 0, 5.4, N_, { koto: 'sokokane', honmono: 1 }], ['tk_inori', -13, -2, E]], ['w', 'kanemei', 0, -5]],
  /* 王墓から落ちた棺 */ ['hitsugi', -95, -215, [['hitsugi', -5, -7, .3, 1, 1.4, 2], ['hitsugi', 4, -9, 1.3, 1, 1.4, 2], ['hitsugi', 8, 1, 2.6, 1, 1.4, 2], ['hitsugi', -8, 4, 1.9, 1, 1.4, 2], ['hitsugi', 1, 8, .8, 1, 1.4, 2], ['zou_nageki', -11, -10, .8, 1.1, .9, 3.6], ['gareki', 3, 3, 0, 1.2], ['gareki', -3, 1, 2, 1], ['kusamura', 11, 8, 0, 1.3]],
    [['tk_soramori_hau', 5, -4, W_], ['tk_soramori_hau', -10, 9, E]], ['c', 'omoide', -1, -6]],
  /* 座像と向き合って座る巨人 */ ['kyojin', -520, -48, [['zou_suwaru', 0, 10, N_, 1, 3.6, 9], ['orebashira', 12, 4, 1, 1.2, 1.1, 3.4], ['orebashira', -13, 6, 2.4, 1.3, 1.1, 3.6], ['gareki', 7, 0, 0, 1.3], ['kusamura', -8, -4, 0, 1.4]],
    [['tk_kyojin', 0, -9, S_], ['tk_yumi', 15, 9, W_]], ['c', 'suisou', 0, 4.6]],
  /* 折れた柱の間に巣くう羽の兵 */ ['hane', -165, 106, [['orebashira', -8, -5, .2, 1.4, 1.2, 4], ['orebashira', -2, -9, 1.4, 1.5, 1.2, 4], ['orebashira', 6, -7, 2.6, 1.3, 1.2, 3.6], ['orebashira', 9, 1, 3.4, 1.4, 1.2, 4], ['orebashira', -9, 4, 4.6, 1.3, 1.2, 3.6], ['taoredai', 2, 5, .6, 2], ['gareki', -4, 3, 0, 1.3], ['gareki', 4, -3, 2, 1.2], ['kusamura', 7, 7, 0, 1.4]],
    [['tk_hane', -5, -1, E], ['tk_hane', 5, 2, W_], ['tk_ishi', 0, -13, S_]], ['c', 'utsusemi', 0, -4.5]],
];
/** 灯消し：上の都の者。灯が目障りで、下に人が居ると認めたくない。長い棹で、柱の灯を消して回る（docs/118、tomoshi.js） */
if (MACHI9) TOKORO.push(['hikeshi', -240, 99, [], [['tk_inori', 0, 0, N_, { koto: 'hikeshi', honmono: 1, tsuyo: 2.4, sc: 1.35 }]], null],
  /* 住む者：石工が四人。襲わず、話さない（見えている者は全て敵、馴れ合いは無い＝docs/27。襲わない人の身ぶりは docs/112）。柱を叩いて音を聴く・水を汲む番・石を積む */ ['ishiku', -206, 98, [], [['resident', -1.5, -18.4, N_, { job: { k: 'hammer', at: [-1.5, -20.3, N_] }, honmono: 1 }], ['resident', -15.4, .7, S_, { job: { k: 'keep', at: [-15.4, .7, S_] }, honmono: 1 }], ['resident', -7.6, 5.4, W_, { job: { k: 'keep', at: [-7.6, 5.4, W_] }, honmono: 1 }], ['resident', 26, 14.5, S_, { job: { k: 'cairn', at: [26, 14.5, S_] }, honmono: 1 }]], null]);
const SORA = .34;
/** riku.js の okuG へ：[部品, x, y, z, 向き, 大きさ] と、当たり [x, z, 半径, 下, 上] */
/** 街の暮らしの物（docs/118）：[部品, x, z, 向き, 大きさ, 当たりの半径, 当たりの高さ]。足もとは地面の式から */
const KURASHI = [['nagadai', -262, 94.5, .1, 1, 1.2, 1.1], ['isu', -260.6, 92.6, .4, 1], ['isu', -263.8, 92.8, -.3, 1], ['tsubo', -266.5, 90.5, 0, .8, .5, 1.3], ['tsubo', -267.6, 91.8, 1, .6, .4, 1], ['taru', -250.5, 91, 0, 1, .6, 1.1], ['taru', -249.4, 92.2, 1, .9, .6, 1], ['yatai', -243, 92.6, .05, 1, 1.8, 2.6], ['nagadai', -290, 115.5, PI, 1, 1.2, 1.1], ['hachi', -286.4, 116.4, 0, .9, .7, 1.2], ['hachi', -293.6, 116.6, 1, .8, .6, 1.1], ['dashi', -303, 93, 1.45, .95, 1.9, 2.6], ['taru', -306.6, 91.4, .5, 1, .6, 1.1], ['tsubo', -313, 116.5, 0, .8, .5, 1.3], ['ki', -285.5, 113.5, .6, .8, .4, 4], ['kusakabu', -287, 112.3, 0, 1.1], ['kusakabu', -284.2, 114.8, 1, 1.2], ['kusakabu', -284, 112.4, 2, .9], ['ki', -236, 117.5, 2.1, .72, .4, 4], ['kusakabu', -234.6, 118.6, 0, 1], ['kusakabu', -237.6, 117, 1, 1.1], ['isu', -233, 115.6, 2.6, 1], ['nagadai', -199, 93.5, .2, 1, 1.2, 1.1], ['tsubo', -196, 92.4, 0, .9, .5, 1.4], ['hachi', -178, 112.4, 0, .9, .7, 1.2], ['hachi', -174.6, 112.8, 1, .9, .7, 1.2], ['taru', -171, 95, 0, 1, .6, 1.1], ['tsubo', -223.3, 98.9, .7, .8, .5, 1.3], ['tsubo', -219.2, 99.1, 2, .6, .4, 1], ['tsubo', -218.2, 98.7, 1, .8, .5, 1.3], ['tsubo', -213.2, 101.9, 1, .8, .5, 1.3], ['taru', -212.6, 105.6, 0, .9, .6, 1], ['tsubo', -113.5, 93.6, .4, .85, .5, 1.3]];
export function shitaOku(o, c, ue) { if (MACHI9) for (const [k, x, z, a, s, r, h] of KURASHI) { const y = (ue(x, z) ?? -72.5) + .12; (o[k] ??= []).push([x, +y.toFixed(2), z, a, s, 1, .34, .3]); if (r) c.push([x, z, r, y - 1, y + h, 0]); } TOKORO.forEach(([na, X, Z, M], i) => MACHI9 && na === 'hane' /* 街の広場に成る。残骸は退ける */ ? 0 : M.forEach(([k, dx, dz, a, s, r, h], j) => { const x = X + dx, z = Z + dz, y = SHITA_Y[i][j]; (o[k] ??= []).push([+x.toFixed(1), +(y - (/^(gareki|kusamura|warezubo|taoredai)$/.test(k) ? .08 : .25)).toFixed(2), +z.toFixed(1), a, s, 1, /^(kusa|ware|iekuzure|tak|yatai|dashi|taru)/.test(k) ? .7 : SORA, .3]); /* 終わりの二つは空と返りの光。都の上と同じにすると、暗い擁壁の前で白く浮く */ if (r) c.push([x, z, r, y - 1.5, y + h, 0]); })); }
if (MACHI9) { const q = TOKORO.find(q => q[0] === 'hane'); q[1] = -405; q[2] = 112; } /* 羽の兵は、街の外（西の口の先）へ。柱のそばに浮くと、人がぶら下がって見えた */
if (MACHI9) TOKORO.push(
  /* 街の品三つ（docs/108 §33）：見回った柱の足もと・物干しの綱の下・特別な台の、街の側の口。箱でなく、置いてある */ ['hin_toushin', -190.2, 127.4, [], [], ['c', 'toushin', 0, 0, 0]], ['hin_tenugui', -290.2, 110.2, [], [], ['c', 'ai_tenugui', 0, 0, 0]], ['hin_fuda', -150.2, 117.6, [], [], ['c', 'mizuban', 0, 0, 0]]);
const SITES = TOKORO.map(([id, X, Z, , F, hin]) => { const [t, g, dx, dz, hako = 1] = hin ?? []; return ({ id: 'tk_b_' + id, kind: 'soko', x: X + O.x, z: Z + O.z, r: 24, level: 5, region: 'tenkuu', doors: [], life: [], foes: F.map(([k, x, z, a, o]) => ({ k, x, z, a, ...o })), items: [{ id: 'tk_bi_' + id, kind: 'weapon', gear: [t, g], name: '', x: dx, z: dz, ...(hako ? { hako: 1 } : {}), a: 0 }].filter(() => hin) }); });
export class Shita {
  constructor(d) { this.d = d; this.c = d.c; this.on = 0; this.kt = 4; }
  tick(dt, p) {
    const c = this.c, W = c.W, y = p ? p.y - O.y : 99; if (!this.on && y < -40 && p.z < -2590 && p.z > O.z - 420 && Math.abs(p.x) < 760) { this.on = 1; for (const s of SITES) if (!W.sites.includes(s)) W.sites.push(s); } else if (this.on && !(y < -24)) this.sute(); if (!this.on) return;
    const T = c.T; let k = null; for (const f of c.foes) { if (f.site?.id === 'tk_b_ishiku' && !f.dead && f.hp >= f.max) { /* 襲わない人の印（shio/itonami.js の shiranu と同じ。あちらを読み込むと、焼く道具がここを読めなくなる） */ f.hei9 = f.yT9 = T + .4; f.aggro = 0; if (f.sus > .1) f.sus = .1; } const o = f.def?.koto; if (o === 'sokokane') k = f; if (o !== 'sokoinori' || f.dead) continue;
      if (f.aggro && f.hp >= f.max && !this.sw) f.aggro = 0; if (f.hp < f.max || c.S.got.includes('tk_bi_inori')) { if (!f.in9) { f.in9 = 1; f.yT9 = 0; f.aggro = 1; if (/^hiza9/.test(f.cn ?? '')) { f.c = null; f.cn = ''; } } continue; } if (f.in9) continue; f.yT9 = T + .5; if (!f.c && !f.sdk9) f.play('hiza9_' + f.kind, .3); }
    this.kane(dt, k, p);
  }
  /** 落ちた鐘を打つ門番：9 秒ごと。遠くでは音だけが小さく届く */
  kane(dt, f, p) { const c = this.c, [, X, Z] = TOKORO[3], l = H(p.x - O.x - X, p.z - O.z - Z); if (l > 190) return; const shinda = f ? f.dead || f.aggro || f.hp < f.max : c.downed9?.('tk_b_kane#0'); if (shinda) return; this.kt -= dt; if (f && !f.sdk9 && f.body?.root?.visible) { if (this.kt < 1.15 && !f.c && !this.fu) { this.fu = 1; f.play('mb_tataku', .2); f.c = { ...f.c, hit: null, boom: null }; } } if (this.kt < 0) { this.kt = 9; this.fu = 0; c.A.bell?.(max(.12, .95 * (1 - l / 200)), { id: 'tk_soko9' }); } }
  sute() { this.on = 0; const W = this.c.W; for (const s of SITES) { const i = W.sites.indexOf(s); if (i < 0) continue; this.c.nemu9?.(s.id); W.sites.splice(i, 1); } }
}
