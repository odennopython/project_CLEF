// 成長と報酬の決まり（docs/38）：瓶・鍛え石・効く相手・積み石。数はここだけに置く。画も保存も触らない（gear.js・arms.js・game.js が読む）
const max = Math.max, min = Math.min, fl = Math.floor, num = x => max(0, fl(+x || 0));

// ---------- 瓶 ----------
// 4本から始まり12本まで。n 本目に n つ要る（1・2・3…8、合わせて36）。始めの一つは、その場で一本増える。満ちた後は7つごとに一口が深くなる。保存は「拾った数」（S.flask）のままなので、前の版の大きな数もそのまま読める
export const BIN = { hajime: 4, saidai: 12, kuchi: [.45, .50, .55], fukaku: 7 };
/** 拾った数 → { b 瓶の数, kuchi 一口の量（命の割合）, ato 次まであと何つ（0 はもう先が無い）, michi 瓶が満ちたか } */
export function bin(n) { let r = num(n), b = BIN.hajime, k = 1; while (b < BIN.saidai && r >= k) { r -= k++; b++; } if (b < BIN.saidai) return { b, kuchi: BIN.kuchi[0], ato: k - r, michi: 0 }; const i = min(BIN.kuchi.length - 1, fl(r / BIN.fukaku)); return { b, kuchi: BIN.kuchi[i], ato: i < BIN.kuchi.length - 1 ? BIN.fukaku - r % BIN.fukaku : 0, michi: 1 }; }
/** 一つ拾った時の札の言葉と、その場で戻る分。[言葉, 戻る瓶の数]（いつでも、少なくとも一本は戻る） */
export function binFuda(n) { const a = bin(n), b = bin(num(n) + 1); if (b.b > a.b) return [`回復薬が増えた（${b.b}本）` + (b.michi ? '\n回復薬は最大になった' : ''), 1]; if (b.kuchi > a.kuchi) return ['回復量が上がった', 1]; if (b.ato) return [b.michi ? `あと${b.ato}つで、回復量が上がる` : `あと${b.ato}つで、1本増える`, 1]; return ['回復薬は最大になった', BIN.saidai]; }

// ---------- 鍛え石 ----------
// 三段。どの段かは品でなく、拾った土地で決まる（world.region の並び：白塩・葦・溺れ都・炉浜・裂け目・霜・始まりの島）
export const DAN = [0, 0, 1, 1, 1, 2, 0], DANNA = ['砥石', '荒砥', '名砥'], DANTO = ['海の骸・息止めの森', '溺れ都・火葬の浜・千尋の喉', '座礁の嶺'], MAXF = 10;
const HI = [2, 3, 4, 4, 5, 6, 5, 6, 7, 8];                 // +1〜+10 に要る数（9・15・26、合わせて50）
export const FUKURO = [5, 6, 9];                           // 袋に入る数。合わせて20。どの段も、一番高い一打ちより多い
const NOKOSU = [.15, .20, .60], ZANKYO = [80, 140, 220];   // 置いてある石のうち、石のまま残す割合。残りはその土地の残響になる
export const dan = r => DAN[r] ?? 0, danOf = n => n < 3 ? 0 : n < 6 ? 1 : 2, hiyo = n => HI[n] ?? Infinity;
/** 置いてある石を、石のまま出すか。始まりの島は全部。h は品ごとに決まった 0〜1 の数 */
export const ishiKa = (h, r) => r === 6 || h < NOKOSU[dan(r)];
export const zankyo = (t, n = 1) => ZANKYO[t] * n;
/** 保存の石。前の版の一種類の石（stone）は、全部を一段目に移す。袋より多くても減らさない */
export const ishi = S => { if (!Array.isArray(S.ishi)) { S.ishi = [num(S.stone), 0, 0]; S.stone = 0; } else for (let i = 0; i < 3; i++) S.ishi[i] = num(S.ishi[i]); return S.ishi; };
/** 石を袋へ。入り切らなかった数を返す。zenbu：袋を越えても全部渡す（主の石） */
export function hirou(S, t, n, zenbu) { const L = ishi(S), k = zenbu ? n : min(n, max(0, FUKURO[t] - L[t])); L[t] += k; return n - k; }
/** 段 t の石が k 要る時に使う石 [砥石, 荒砥, 名砥]。足りない分は、上の段の石が代わりになる（途中で武器を替えた人が、始めの段で詰まらないように）。それでも足りなければ null */
export function harau(S, t, k) { const L = ishi(S), u = [0, 0, 0]; for (let i = t; i < 3 && k > 0; i++) { u[i] = min(k, L[i]); k -= u[i]; } return k > 0 ? null : u; }
/** 大きな主が渡す石 [段, 数]。どの主かでなく、六つの主の何人目かで決まる（0 は始まりの島の司教）。一人ごとに、次の一段ぶん：葦に着く頃 +1、王に着く頃 +7 */
export const WATASU = [[0, 2], [0, 3], [0, 4], [1, 4], [1, 5], [1, 6], [2, 5]];
export const utero = (S, id) => { const n = S.forge[id] ?? 0; return n < MAXF && !!harau(S, danOf(n), hiyo(n)); };
export function utsu(S, id) { if (!utero(S, id)) return false; const n = S.forge[id] ?? 0; harau(S, danOf(n), hiyo(n)).forEach((v, i) => { S.ishi[i] -= v; }); S.forge[id] = n + 1; return true; }

// ---------- 刃の段 ----------
export const YAIBA = .07;                                  // 刃を一段継ぐごとの威力（docs/38 決め2。前は .11）

// ---------- 敵の手の武器 ----------
// 三つの種は、遊び手が持てなかった武器を手にしている。倒すたびに落とす見込みが上がるので、狙えば必ず出る。[武器, 始めの見込み, 一体ごとに足す分]
export const TE = { axe: ['hokiori', .03, .01], spear: ['shiozao', .03, .01], elite: ['fujitsubo', .10, .10] };
/** その種を n 体倒した後の、次の一体が落とす見込み */
export const teMikomi = (k, n) => Object.hasOwn(TE, k) ? min(1, TE[k][1] + TE[k][2] * num(n)) : 0;

// ---------- 効く相手 ----------
export const ATE = { hito: '人型', kemono: '獣', kyo: '巨人', tetsu: '鎧', shio: '結晶', kara: '甲殻', ki: '草木', hai: '炎', doro: '泥' };
export const KIKU = 1.35, KUZU = 1.25;                      // 効く相手への、威力と崩しの倍
const KEMONO = /hound|wolf|kawauso|gull|cormorant|heron|funamushi|leech|gutterbeast|bird|bat|flea|goat|fly|same$|mosquito/, YOROI = /^(elite|knight|chamberknight|coralknight|crabhelm_)$/, OKINA = 160;
/** 敵がどの相手に当たるか。naka は kizu.js の体の中身。肉の体だけは、大きさと暮らしで 人・獣・大きな者 に分ける */
export function ate(f, naka) { const k = f.kind ?? ''; if (naka === 'tetsu' || YOROI.test(k)) return 'tetsu'; if (naka === 'koori' || naka === 'shio') return 'shio'; if (naka === 'sumi' || naka === 'doro') return 'doro'; if (naka === 'kara' || naka === 'ki' || naka === 'hai') return naka; if (KEMONO.test(k)) return 'kemono'; return f.boss || f.pz >= 64 ? 'kyo' : 'hito'; }

// ---------- 積み石 ----------
// 袋に入らない石は、拾ったその場に積める。次に倒れた時、鐘でなくそこで一度だけ目を覚まし、石は崩れる。一つだけ
const yoshi = t => Array.isArray(t) && t.length >= 4 && t.every(Number.isFinite);
/** 目を覚ます所。積み石があればそこ、無ければ（か、潮に沈んでいれば）鐘。mizu(x, y, z) は水の深さ */
export const kaeri = (S, b, mizu) => { const t = S.tsumi; return yoshi(t) && !(mizu?.(t[0], t[1], t[2]) > .9) ? { x: t[0], y: t[1], z: t[2], a: t[3], tsumi: 1 } : { x: b.x + Math.sin(b.a) * 1.7, y: b.y, z: b.z + Math.cos(b.a) * 1.7, a: b.a + Math.PI, tsumi: 0 }; };
