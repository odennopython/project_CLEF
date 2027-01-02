// 全体の手強さを一段下げる表（オーナー 2027-01-02「全体的に少し難しすぎる。敵の数を減らすより HP かな。慎重に」、docs/125 §6・§10、docs/119 §36）
//  動かすのは体力と、一度に打って来る数だけ。痛さ・動き・技の種類は変えない。次に動かす時も、ここだけを触る
//  1 を掛けると前の形。全部を前へ戻して比べる時は globalThis.YASASHI0=1
const { max, min, round } = Math;
export const ZAKO = .8, KYOU = .7;
/** 主ごと。ここに無い地上の主は .8、都の主は .85 */
export const NUSHI = { boss_oldrek: 1, boss_ashi_orusu: .75, boss_kuro_kagura: .8, boss_sake_uro: .9, boss_salt: .9, boss_shimo_shigure: .9 /* 部屋12：二戦二勝・220〜260 秒で、ちょうど良い */, boss_saigo: .9, boss_tk_kami: .8, boss_tk_shoku: .85 };
/** 着く頃の一振りの、およそ二倍（拠点の段 1〜5）。これより少ない命へは下げない：二振りで倒れる者は、もう長くない */
const NI = [60, 84, 120, 160, 170];
/** 強敵のうち、測って決めた者（te/tsuyosa.js の避ける機械。着く頃の体で、軽い武器と重い武器の真ん中が一分。docs/119 §37）。ro6 と ya1 は .7 では短過ぎて（18〜43 秒）、技を見る前に終わるので戻した */
const SOROI = { boss_ro1: .5, boss_ro2: .56, boss_ro3: .52, boss_ro4: .64, boss_ro5: .5, boss_ro6: .85, boss_ro7: .58, boss_ya1: .9, boss_ya2: .55 };
/** ほかの強敵の、命の上限（拠点の段 1〜5）。着く頃の一振りの 75 回分：測った強敵では、これがおよそ一分 */
const KAGIRI = [2250, 3150, 4500, 6000, 6400];
/** 強敵：七挺櫓・四ツ銘・名乗らず・竜と歩き灯台。借り物の体の主（stand.js） */
const TSUWA = f => f.chief || /^(boss_(ro|ya)\d|boss_nz|oo_)/.test(f.bid ?? '');
export const bairitsu = f => f.boss && f.bid in NUSHI ? NUSHI[f.bid] : TSUWA(f) ? SOROI[f.bid] ?? KYOU : f.boss ? /^boss_tk/.test(f.bid ?? '') ? .85 : .8 : f.kind === 'tk_monban' ? .85 /* 長いだけではなかった（部屋12 の測り直し） */ : ZAKO;
/** 体力が決まった後に、一度だけ掛ける。名のある人（who。村の父と母も）は、体力の数で場面が組んであるので触らない。大きな主にも who が付いているので、主は分けて見る */
export function yawarageru(f, level) {
  if (globalThis.YASASHI0 || !f || f.ysh9 || f.yw9 > 0 /* 始まりの島の弱い雑魚（hajimeyasu.js）には重ねない */ || !(f.max > 1) || f.who && (!f.boss || /^mura_/.test(f.def?.k ?? f.kind ?? ''))) return f; f.ysh9 = 1; const k = bairitsu(f); if (k === 1) return f;
  const L9 = max(1, min(5, round(level ?? 1))) - 1, m = f.chief ? min(f.max * k, KAGIRI[L9]) : f.boss ? f.max * k : max(min(f.max, NI[L9]), f.max * k), u = f.hp / f.max; f.max = round(m); f.hp = round(f.max * u); return f; }
/** いっしょに打って来てよい数：雑魚は一人ずつ、後半の土地（段 3 から）でも二人まで。主や名のある者と戦っている所へは一人（一頭）まで。主そのものは数えない */
export function uteru(f, ctx) {
  if (globalThis.YASASHI0) return 9; if (f.boss || f.chief) return 9; const B = ctx.boss; if (B && !B.dead && !B.sleep || ctx.foes.some(o => o !== f && !o.dead && o.aggro && (o.boss && !o.sleep || o.chief || o.who) && ctx.near(o, ctx.P) < 24)) return 1;
  return ((f.def?.site ?? f.site)?.level ?? 1) >= 3 ? 2 : 1; }
