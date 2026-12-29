// 書き置き（docs/72）：世界の中で読む物。札・石・板。人が人に向けて残した実用の文だけを置く（世界の説明はしない）
//  三つの働き：敵の癖を教える ／ 品の在りかを地図に書く ／ 続き物（同じ書き手が、道に沿って何枚か残す。最後の一枚の所に箱がある）
import { THREE } from './engine.js';
import { Men, basho } from './hako.js';
import { bamen } from './kurashi.js';
import { SB } from './shiraberu.js';
const { sin: S, cos: C, hypot: H, PI, abs, min } = Math;
// 癖：[敵の種, 文]。その敵の居る拠点のそばに立つ
const KUSE = [
  ['hs_shiokaki', '棹の先に塩がこびり付いているうちは、二度突いてくる。二度目が済んだら入れ。'], ['hs_karamochi', '貝の盾は正面だけ。割りたいなら重い物で三つ。'], ['hs_moriuchi', '投げた後、次の銛を抜くまで息を二つ数えられる。'],
  ['hs_ashigakure', '低い笠を見たら距離を置くな。離れると跳んでくる。'], ['hs_mizusao', '櫂は足から来る。後ろへ逃げず、柄の内側へ。'], ['hs_minomusha', '蓑の男とは、雨の日に戦わないこと。火を持っていけ。'],
  ['hs_konoe', '近衛は三人で一列。端から崩せ。真ん中を殴ると両側が突く。'], ['hs_hatamochi', '旗を振らせるな。振った後は、まわりの連中が休まなくなる。'], ['hs_souken', '左が空くのは、右を振った後だけ。'],
  ['hs_roban', '槌が地に付いたら離れろ。土が燃える。'], ['hs_haimaki', '灰を吸うと足が止まる。風上へ回れ。'], ['hs_yakigama', '鎌は引く時に刃が来る。突っ立つな、潜れ。'],
  ['hs_kagite', '鉤に掛けられたら、逆らわず前へ。向こうの息が切れている。'], ['hs_ishikatsugi', '背の岩は投げるためにある。遠くで安心するな。'], ['hs_kagefumi', '背中を見せるな。見せたら、そこに居る。'],
  ['hs_hyouzuchi', '氷は真っすぐにしか走らない。横へ二歩。'], ['hs_tsuraraya', '槍の氷は日なたで折れる。連れ出せ。'], ['hs_yukikaki', '雪玉に石が入っている。笑って受けた弟は、右の目を失った。'],
  ['mourner', '髪を梳いている女には声をかけないこと。走って通らないこと。'], ['ringer', '鈴を三つ聞いたら、もう隠れても無駄。'], ['knight', '盾の男は、振った後だけ腹が見える。'], ['frostwolf', '狼は四頭目が後ろから来る。三頭しか見えない時に振り返れ。'], ['saltstatue', '像の数を数えておけ。帰りに一つ増えていたら、道を変えろ。'], ['ashi_kawauso', '獺は水へ戻る前に一度だけ止まる。'], ['giant', '大きいのは足もとが見えていない。'], ['archer', '弓の前に光る。光ってから隠れても間に合う。'] ];
// 続き物：[書き手, 土地, 文…]。歩いて次が見つかるくらいの間に置く
const TSUZUKI = [
  ['飛脚', 'shio', '手紙を預かっている。宛名は「橋の向こうの姉さん」。橋が無い。', '三日待った。舟も無い。泳いだ者は戻らない。', '封が濡れたので乾かした。読んでしまった。金の無心だった。', '返事は私が書くことにする。金は、この箱に。'],
  ['子ども', 'ashi', 'もういいかい', 'まあだだよ', 'もういいかい　（字が大きくなっている）', 'みんな帰ってこない。かくれるのをやめた。ここにいる。'],
  ['測量師', 'oto', '塔の高さ、四十二。先月より二つ低い。', '塔は動いていない。水が上がったのでもない。物差しも正しい。', '下の階から順に、数が一つずつ減っている。階段で誰ともすれ違わないのに。', '数え方を変えた。もう下りない。道具は置いていく。'],
  ['炉の番人', 'kuro', '一番炉、消えた。薪はある。', '二番炉、消えた。薪はある。火が付かない。', '三番炉は消えない。何もくべていないのに。', '四番の蓋は開けるな。鍵は箱の中。'],
  ['綱職人', 'sake', '綱は百尋で足りる。', '二百尋。まだ底に着かない。', '三百尋。引き上げたら、先に結び目が三つ。私は結んでいない。', '綱を全部やる。代わりに名前を聞くな。'],
  ['船医', 'shimo', '凍えた足は、火に当てず雪でこすれ。', '熱を欲しがる者から死ぬ。', '助かった十一人の名を書いておく。……（十一行、削られている）', '薬は十二人分ある。取っていけ。'] ];
// 在りか：[文]。読むと、近くの拠点をひとつ地図に書く
const DOKO = ['箱はまだ開けていない。連中が居る。', '荷を捨てた。場所は地図に。取りに行けるなら、くれてやる。', '夜のうちに三人やられた。残りの荷はあそこ。', '近道あり。ただし番が立つ。', '見張りは昼に一人減る。', '借りた物を返しに来た。留守だったので、向こうの拠点に預けた。', '兄へ。先に行く。あそこで落ち合おう。', '火の跡を見たら近づくな。それでも行くなら、箱は奥。', '拾った錠前。合う箱はあの拠点。', '売れ残りを置いてきた。値は付けなくていい。', '道に迷ったら、あの煙の方へ。煙が二本なら引き返せ。', 'わたしの分まで取ってくれ。'];
const h01 = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
let G = null; const geo = () => G ??= [0, 1, 2].map(k => { const m = new Men(); if (k === 0) { m.hako(0, -.4, 0, .075, 1.75, .06); m.hako(0, .82, .045, .52, .40, .028); m.hako(0, 1.22, .03, .60, .035, .09); } else if (k === 1) { const N = 6, R = y => [.27, .25, .22, .13][y]; for (let y = 0; y < 3; y++) for (let i = 0; i < N; i++) { const a = i / N * PI * 2, b = (i + 1) / N * PI * 2, q = (t, j) => [S(t) * R(j) * 1.15, [-.3, .30, .78, .98][j] + .03 * S(t * 3 + j), C(t) * R(j) * .52]; m.quad(q(a, y), q(b, y), q(b, y + 1), q(a, y + 1)); if (y === 2) m.tri([0, 1.0, 0], q(a, 3), q(b, 3)); } } else { m.hako(-.30, -.3, 0, .06, 1.15, .06); m.hako(.30, -.3, 0, .06, 1.15, .06); m.hako(0, .42, .01, .78, .17, .03); m.hako(.02, .62, .015, .74, .16, .03); } return m.geo(); });
export class Kakioki {
  constructor(c) { this.c = c; this.t = 0; this.L = null; c.S.yonda ??= {}; }
  narabe() {
    const { W } = this.c, used = new Set(), ok = s => !used.has(s.id) && abs(s.x) < 2400 && abs(s.z) < 2400 && !s.arena && !s.start, L = this.L = [], put = (s, id, t, o = {}) => { used.add(s.id); L.push({ id, s, t, k: o.k ?? (h01(id) * 3 | 0), ...o }); };
    for (const [k, t] of KUSE) { let n = 0; for (const s of W.sites) { if (!ok(s) || !(s.foes ?? []).some(f => f.k === k) || h01(s.id + 'k') > .22) continue; put(s, `k_${k}_${n}`, t, { soto: 1 }); if (++n >= 3) break; } }
    TSUZUKI.forEach(([who, r, ...T], i) => { const C9 = W.sites.filter(s => ok(s) && s.region === r && (s.kind === 'fill' || s.kind === 'vista' || s.kind === 'field') && W.raw(s.x, s.z) > W.waterLevel(s.x, s.z) + .8); if (!C9.length) return; let s = C9[Math.floor(h01(who) * C9.length)]; T.forEach((t, j) => { if (!s) return; put(s, `t_${i}_${j}`, t, { who, saigo: j === T.length - 1, k: 2 }); const p = s; s = C9.filter(q => ok(q)).map(q => [abs(H(q.x - p.x, q.z - p.z) - 120), q]).sort((a, b) => a[0] - b[0])[0]?.[1]; }); });
    let n = 0; for (const s of W.sites) { if (!ok(s) || s.kind !== 'field' && s.kind !== 'secret' || h01(s.id + 'd') > .20) continue; const to = W.sites.filter(q => q !== s && ['camp', 'dungeon', 'legacy'].includes(q.kind) && (q.foes?.length ?? 0) >= 2).map(q => [H(q.x - s.x, q.z - s.z), q]).sort((a, b) => a[0] - b[0])[0]; if (!to || to[0] > 520) continue; put(s, 'd_' + s.id, DOKO[n++ % DOKO.length], { to: to[1] }); }
    // 暮らしの跡を調べる：一つの文は、世界に一か所だけ
    { const B = bamen(), q9 = this.B = []; SB.forEach((T, v) => { const L9 = B.map((b, i) => [h01('sb' + i), i, b]).filter(q => q[2][0] === v).sort((a, b) => a[0] - b[0]), U = []; for (const [, i, b] of L9) { if (U.length >= T.length) break; if (U.some(q => H(q[1] - b[1], q[2] - b[2]) < 320)) continue; U.push(b); q9.push({ id: `b_${v}_${U.length - 1}`, x: b[1], z: b[2], y: b[3], t: T[U.length - 1] }); } }); }
    const me = this; this.USE2 = { x: 0, z: 0, r: 2.0, s: '調べる', ok: () => !!me.b9 && !me.at && abs(me.b9.y - me.c.P.pos.y) < 1.6, f: () => me.yomu(me.b9) }; this.USE = { x: 0, z: 0, r: 2.2, s: '読む', ok: () => !!me.at && abs(me.at.y - me.c.P.pos.y) < 2.2, f: () => me.yomu(me.at) };
  }
  tick(dt) {
    const { P, W, R, ctx } = this.c; if (!this.L) { if (!W.sites?.length) return; this.narabe(); } if ((this.t -= dt) > 0) return; this.t = .3; const U = ctx.uses ??= []; if (!U.includes(this.USE)) U.push(this.USE); if (!U.includes(this.USE2)) U.push(this.USE2); this.b9 = null; { let d9 = 2.6; for (const q of this.B) { const d = H(q.x - P.pos.x, q.z - P.pos.z); if (d < d9) { d9 = d; this.b9 = q; this.USE2.x = q.x; this.USE2.z = q.z; } } } this.at = null; let bd = 2.4;
    for (const q of this.L) { const d = H(q.s.x - P.pos.x, q.s.z - P.pos.z); if (d > 110) { if (q.m && d > 135) { q.m.removeFromParent(); q.m = null; } continue; }
      if (!q.m) { if (W.loaded?.(q.s.x, q.s.z) === false || d > 80) continue; if (!q.p) { const yo = (q.s.items ?? []).filter(i => i.x !== undefined).map(i => [q.s.x + i.x, q.s.z + i.z]), r = q.s.r ?? 12; q.p = basho(W, { ...q.s, r: q.soto ? Math.min(24, r * 1.5) : r }, yo) ?? 0; if (q.p && q.saigo) { const b = basho(W, { ...q.s, r }, [...yo, [q.p[0], q.p[1]]]); if (b && !this.c.S.got.includes('kaki_' + q.id)) (q.s.items ??= []).push({ id: 'kaki_' + q.id, kind: 'weapon', gear: this.c.YM().erabu(q.s, 'nushi'), name: '', hako: 1, x: b[0] - q.s.x, z: b[1] - q.s.z, y: b[2] - W.raw(q.s.x, q.s.z), a: b[3] }); } } if (!q.p) continue; q.y = q.p[2]; const m = q.m = new THREE.Mesh(geo()[q.k], q.k === 1 ? W.mats.rock : W.mats.wood); m.position.set(q.p[0], q.y, q.p[1]); m.rotation.set((h01(q.id) - .5) * .12, q.p[3] + (h01(q.id + 'r') - .5) * .7, (h01(q.id + 'z') - .5) * .16); m.castShadow = m.receiveShadow = true; R.scene.add(m); }
      const e = H(q.p[0] - P.pos.x, q.p[1] - P.pos.z); if (e < bd) { bd = e; this.at = q; this.USE.x = q.p[0]; this.USE.z = q.p[1]; } }
  }
  /** [読んだ数, 全部の数] */
  get kazu() { return [Object.keys(this.c.S.yonda).length, (this.L?.length ?? 0) + (this.B?.length ?? 0)]; }
  yomu(q) {
    const { S: Sv, save, tip, A, h9 } = this.c; if (!q) return; const hatsu = !Sv.yonda[q.id]; Sv.yonda[q.id] = 1; A.play?.('foley/leather', { self: 1, pri: 5 }); let add = ''; if (q.to) { const k = h9(q.to.id); if (!(Sv.mi ??= {})[k]) { Sv.mi[k] = 2; add = '\n（地図に記録）'; } } tip(q.t + add, Math.min(9, 3 + q.t.length * .11)); if (hatsu) save(); }
}
