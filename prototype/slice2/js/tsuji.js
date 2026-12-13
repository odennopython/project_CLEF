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
export const TS = R.tsuji = { on: TSUJI, seed: +(Q.get('tseed') || 7), seq: [], n: 0, period: 0, z0: 26, moves: 0, lastMoveAt: -1 };
if (TSUJI) {
  const r = mul(TS.seed * 7919 + 13); const seq = [0, 0];
  if (Q.get('tseq')) { for (const c of Q.get('tseq').split(',')) seq.push(Math.max(0, Math.min(PARTS.length - 1, (+c | 0) - 1))); }   // ?tseq=1,2,3,…（確かめ用に並びを決め打ち）
  const NP = Q.get('tparts') === '3' ? 3 : PARTS.length;   // ?tparts=3：前の 3 部品だけ（T0 の測りの並び）
  while (seq.length < 400) { let k = Math.floor(r() * NP); const L = seq.length; if (seq[L - 1] === k && seq[L - 2] === k && seq[L - 3] === k) k = (k + 1) % NP; seq.push(k); }
  TS.seq = seq;
}
// 区間 n（0＝主人公の始まりの区間）の部品
export const partAt = (n) => (n < 0 ? 0 : TS.seq[Math.min(TS.seq.length - 1, n)]);

// 地形の表：区間 n の石段の頭の世界の z＝zTop − n·P。道のり s＝zs − z（zs＝−120＝主人公の始まり）。並びの P3 ごとに 1 段
export function tsujiTerrain(P, zs = -120, len = 7000) {
  const segs = []; let s = 0;
  for (let n = 0; n < TS.seq.length; n++) { if (TS.seq[n] !== 2) continue; const sTop = zs - (ST.zTop - n * P); if (sTop < 20) continue; if (sTop > len) break;
    if (sTop > s) segs.push({ k: 'flat', len: sTop - s }); segs.push({ k: 'step', dh: ST.dh, run: ST.run }); s = sTop + ST.run; }
  if (s < len) segs.push({ k: 'flat', len: len - s });
  return { segs, fightSec: 24, camLook: null, step: 1.0 };   // step：標本の刻み 1m（7km の表を高さの絵 8,000 画素に収める。0.5m では 16,002 画素で、絵の大きさの上限を越えた）
}
