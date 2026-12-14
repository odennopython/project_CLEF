// tsuji.js：エンド「辻風」の 0 段の技術の試し（docs/150 §6.1.1、docs/160）。?tworld=1&stage=1 の時だけ働く（本編には効かない）。
//   街の 1 区間（PERIOD）を「部品」として、seed で決めた並びの順に 4 つの枠へ置き直す。部品は 3 つ：
//     P1＝共通の街の 1 区間（S1 の家並みそのもの）、P2＝P1＋S2 のアーケードの重ね（stage2.js の buildStage2）、P3＝P1＋S6 の石段（4.8m 下る。stage6.js の tsujiStairs）、
//     P4＝P1 の右側＋S3 の川沿い（stage3.js の buildStage3 の左）、P5＝P1 の右側＋S5 の浜（stage5.js の buildStage5 の左と海）。P4・P5 の区間は、土台の道の左（x＜−5.65）を地面の下へ畳む（mat.js の TWBASE）
//   どの部品も街の土台（P1）は同じ形なので、置き直しは「枠の位置を変え、重ね（P2・P3）を見せる・隠す」だけ（形は起動時に全部作る）。
//   高さ（T0-3）：並びから地形の表（terrain.js の T.rebuild）を作り、P3 の所にだけ石段を入れる。街の家は家の中心の z に据える（world.js の anchorTsuji。S6 の keepSide と同じ ancV）。
//   影（T0-2）：土台の影は今の S1 と同じ 1 枚（区間へ折り返して読む）。P2・P3 の重ねの影だけを、部品ごとの小さな影の地図に焼き、その z の部品から選んで重ねる（mat.js の TSUJI）。
const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);

export const TSUJI = Q.get('tworld') === '1' && !Q.has('ring') && (!Q.get('stage') || Q.get('stage') === '1');
export const PARTS = ['P1', 'P2', 'P3', 'P4', 'P5'];   // P4＝P1 の右側＋S3 の川沿い（左）、P5＝P1 の右側＋S5 の浜（左。防波堤と海）
// 石段（P3）の位置：区間の頭（world.zStart＝26）からの z。踏切（z −63.5〜−77.4）と路面の貼り絵を避ける
export const ST = { zTop: -110, dh: -4.8, run: 7.2 };

// 並び：seed（?tseed、既定 7）で決める。最初の 2 つは P1（主人公の始まりの区間と次）。同じ部品は 3 つまで続ける
const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const TS = R.tsuji = { on: TSUJI, seed: +(Q.get('tseed') || 7), seq: [], n: 0, period: 0, z0: 26, moves: 0, lastMoveAt: -1,
  base: 0,   // 組 0 の区間（世界の区間の番号）。組 k は区間 base＋k の上で戦う（docs/150 §18.2「1 組＝1 区間」）。負けて戻る時に main.js が書き直す
  bandBase: 0,   // 組 0 の帯の区間（地形の帯だけが使う）。作り直しのたびに「次の組＝主人公の今の区間」へ付け直す（組と区間のずれが伸びても、今の組の帯が表の中に残る。docs/160 §11）。base（ED の口の数え方）は変えない
  manual: false,   // ED（end.js）が辻の札の間に自分で plan・rebuild を呼ぶなら true にする。false の間は、辻の札で main.js が先の 15 区間を作り直す（並びは seed のまま）
  onPlan: [], rebuildMs: [] };
const SEQN = 1024;   // 並びの長さ（区間の数。1 区間 189.8m で約 194km。影の並びの絵も同じ幅）
if (TSUJI) {
  const r = mul(TS.seed * 7919 + 13); const seq = [0, 0];
  if (Q.get('tseq')) { for (const c of Q.get('tseq').split(',')) seq.push(Math.max(0, Math.min(PARTS.length - 1, (+c | 0) - 1))); }   // ?tseq=1,2,3,…（確かめ用に並びを決め打ち）
  const NP = Q.get('tparts') === '3' ? 3 : PARTS.length;   // ?tparts=3：前の 3 部品だけ（T0 の測りの並び）
  while (seq.length < SEQN) { let k = Math.floor(r() * NP); const L = seq.length; if (seq[L - 1] === k && seq[L - 2] === k && seq[L - 3] === k) k = (k + 1) % NP; seq.push(k); }
  TS.seq = seq;
}
// 区間 n（0＝主人公の始まりの区間）の部品
export const partAt = (n) => (n < 0 ? 0 : TS.seq[Math.min(TS.seq.length - 1, n)]);

// ── ED との口（docs/150 §18.5）。区間の番号は「組の番号」で数える（区間 k＝組 k の区間＝世界の区間 base＋k） ──
const idxOf = (p) => (typeof p === 'number' ? Math.max(0, Math.min(PARTS.length - 1, p | 0)) : Math.max(0, PARTS.indexOf(p)));
// 並びを書く：区間 head から parts（'P1'〜'P5' か 0 始まりの番号）を並べる。見た目（重ね・影の並びの絵）はすぐ変わる。地形（石段）は rebuild を呼ぶまで変わらない
TS.plan = (head, parts) => { for (let i = 0; i < (parts || []).length; i++) { const n = TS.base + head + i; if (n >= 2 && n < TS.seq.length) TS.seq[n] = idxOf(parts[i]); } for (const f of TS.onPlan) f(); };   // 区間 0・1（始まり）は P1 のまま
TS.partAt = (k) => PARTS[partAt(TS.base + k)];   // 区間 k（組 k）の部品の名
TS.partAtZ = (z) => { const n = Math.floor((TS.z0 - z) / (TS.period || 1)); return { k: n - TS.base, n, part: PARTS[partAt(n)] }; };   // 世界の z の区間（組の番号 k）と部品
TS.rebuild = (head, count = 15) => (TS.doRebuild ? TS.doRebuild(TS.base + head, count) : 0);   // 地形の表と影の並びの絵を、区間 head から count 区間ぶんで作り直す（main.js の doRebuild。かかった ms を返す）。遊びが止まっている間だけ呼ぶ

// 地形の表（転がす窓）：区間 n0 の頭を道のり s＝0 にし、count 区間ぶん。区間 n の組 k＝n−base の帯（fight: k）は、区間の頭から石段の頭まで（P3）か区間の終わりまで（他）。
//   石段の頭の世界の z＝zTop − n·P。表の始まりの世界の z（zs）＝z0 − n0·P（terrain.js の T.rebuild が高さを続けて付け直す）
// ?eye=1（docs/173、案 A）：区間＝宙の欠片。区間の終わりに 6m の割れ目の段（高さの差 dh、跳ぶ＝terrain.js の jump）。|dh| は 0.8〜3.6m（小さい差は跳びに見えない）
export const EYEQ = TSUJI && Q.get('eye') === '1', EYE_GAP_T = 6;
const mulE = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const eyeDh = (n) => { if (n < 1) return 0; const r = mulE(TS.seed * 131 + n * 977); return +((r() < 0.55 ? -1 : 1) * (0.8 + r() * 2.8)).toFixed(2); };
export function tsujiTerrain(P, n0 = 0, count = 37) {
  const segs = [], zs = TS.z0 - n0 * P; let s = 0;
  const flat = (len, k) => { if (len > 0.01) segs.push(k != null && k >= 0 ? { k: 'flat', len, fight: k } : { k: 'flat', len }); };
  for (let n = Math.max(0, n0); n < n0 + count && n < TS.seq.length; n++) { const k = n - TS.bandBase, a = (n - n0) * P;
    if (EYEQ && n === 0) { flat(a + P - s, k); s = a + P; continue; }   // ?eye=1：走り出しの区間（主人公は欠片の残り約 40m から始まり、最初の戦いは門で待たせられない）の割れ目は、落ちた看板の板の橋で渡る（eye.js makeEyeDebris の bridge。docs/173 §9）
    if (EYEQ) { const e = a + P - EYE_GAP_T; flat(e - 1.5 - s, k); flat(1.5, null); segs.push({ k: 'step', dh: eyeDh(n), run: EYE_GAP_T, jump: true }); s = a + P; continue; }
    if (TS.seq[n] === 2) { const sTop = a + (TS.z0 - ST.zTop); flat(sTop - 1.5 - s, k); flat(1.5, null); segs.push({ k: 'step', dh: ST.dh, run: ST.run }); s = sTop + ST.run; }   // 帯の終わり（伸ばしの継ぎ目）は段の頭の 1.5m 手前：表は 1m 刻みで混ぜて読むので、段の頭ちょうどだと継ぎ目の後ろが段の下りを少し読み、上りに見えて流れが 0.6 を割った（docs/160 §12）
    flat(a + P - s, TS.seq[n] === 2 ? null : k); s = a + P; }
  segs.push({ k: 'flat', len: 400 });
  return { segs, fightSec: 24, camLook: null, step: 1.0, zs };   // step：標本の刻み 1m（0.5m では 7km の表が高さの絵の上限を越えた）
}
