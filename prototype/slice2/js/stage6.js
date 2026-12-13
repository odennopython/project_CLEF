// stage6.js：ステージ 6「影追いの石段」（docs/137 §3、画の作り直し docs/147）。山の手の尾根から、石段・擁壁・水路を通って旧町へ下る。夕の入り（日は前の海の上＝逆光）。
//   (1) 共通の街（world.js）を片側だけ使い回す（keepCity）：山側（+x）の家並み・電柱・電線・木・生け垣・塀は S1〜S5 と同じ部品（描いた正面）を、擁壁の上へ lift m 持ち上げる。
//       谷側（−x）の家と踏切・路面の貼り絵は world.js の keepSide が落とす（谷側の電柱と電線は残す＝夕空に電線）。路面は石畳の絵（s6paint.js）に替える。
//   (2) 繰り返す街（B.s6＝S6 の絵の地図、B.f0・B.f1・B.p・B.fol＝共通の地図）：山側の間知石の擁壁と笠石・天端の土、家の下の基礎、
//       谷側の低い石の柵・段々の石垣と段の土・段に建つ家（描いた正面・瓦の絵の屋根）・木と草。家と木は据える z（Batch.anchored）でまるごと上下する。
//   (3) 据え物（繰り返さない。attach が root に 1 つ足す）：石段・擁壁の面・水路・見晴らし台の町・遠くの海。道のりの位置（terrain の steps・bands）で置く。
//   座標：world.js は最後に道幅を広げる（wideX）。繰り返す街は「広げた後の座標」で決めて x を逆に写す（stage3.js と同じ）。据え物は広げないので、そのままの座標。
import * as THREE from 'three';
import { U, paintMat } from './mat.js';
import { makeStoneRoad, makeS6Atlas, CELL6 } from './s6paint.js';

const R = window.RIDE = window.RIDE || {};
const LIFT = 3.0;   // 山側の街を持ち上げる高さ（擁壁の天端 2.95〜3.6m に建つ）
let SX = null;   // S6 の絵の地図（build で描く。attach で材質にする）

function build({ B, WH: WHC, CELL, uvc, AT, fb, mulberry, WIDE, Batch, period, card, tree, lots, terrain: T }) {
  SX = makeS6Atlas(); const S = B.s6 = new Batch();
  const r = mulberry(6060606), stat = { houses: 0, poles: 0, stairs: 0, ledges: 0, tris0: 0 };
  const u6 = (n, sub) => { const c = CELL6[n], Z = SX.S, pad = 0.5; let x0 = (c.x + pad) / Z, y0 = (c.y + pad) / Z, x1 = (c.x + c.w - pad) / Z, y1 = (c.y + c.h - pad) / Z; if (sub) { const w = x1 - x0, h = y1 - y0; return [x0 + w * sub[0], y0 + h * sub[1], x0 + w * sub[2], y0 + h * sub[3]]; } return [x0, y0, x1, y1]; };
  const WH = u6('white');   // S6 の地図の白（据え物と S6 の繰り返しの単色の形）
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  // MX：左右を返す（−1＝谷を左に置く）。戦いのカメラは主人公の右後ろから左を向くので、谷（下の町と海の見晴らし）を左に置くと戦いの奥に見える
  const MX = -1, fx = (x) => inv(MX * x);
  const tbox = (b, x0, y0, z0, x1, y1, z1, uv, col, em = 0) => { const a = fx(x0), c = fx(x1); b.box(Math.min(a, c), y0, Math.min(z0, z1), Math.max(a, c), y1, Math.max(z0, z1), typeof uv[0] === 'number' ? { all: uv } : uv, col, em); };
  // 絵を貼る片面の板：tw（返す前の座標の点）の側を表に。裏返す時は頂点の順を [1,0,3,2] にして u を入れ替える（絵が上下に返らない）
  const tq = (b, P0, uv, col, tw, em = 0) => { let P = P0.map((p) => [fx(p[0]), p[1], p[2]]), U2 = uv; const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2, (P[0][2] + P[2][2]) / 2], t = [fx(tw[0]) - c[0], tw[1] - c[1], tw[2] - c[2]];
    if (n[0] * t[0] + n[1] * t[1] + n[2] * t[2] < 0) { P = [P[1], P[0], P[3], P[2]]; U2 = [uv[2], uv[1], uv[0], uv[3]]; } b.quad(P[0], P[1], P[2], P[3], U2, col, em); };
  const up = (b, xa, xb, za, zb, y, uv, col, em = 0) => { const X0 = Math.min(fx(xa), fx(xb)), X1 = Math.max(fx(xa), fx(xb)), Z0 = Math.max(za, zb), Z1 = Math.min(za, zb); b.quad([X0, y, Z0], [X1, y, Z0], [X1, y, Z1], [X0, y, Z1], uv, col, em); };   // 上向きの板（片面）
  const jit = (c, a = 0.1) => { const k = 1 + (r() - 0.5) * a * 2; return [c[0] * k, c[1] * (1 + (r() - 0.5) * a), c[2] * k]; };
  const gj = (c, a) => { const k = 1 + (r() - 0.5) * a * 2; return c.map((v) => v * k); };   // 明るさだけ揺らす（色相を変えない）
  const HAZE = [0.42, 0.36, 0.52], mixc = (c, h, t) => c.map((v, i) => v + (h[i] - v) * t);
  const STONE = [0.50, 0.48, 0.45], STONE_D = [0.36, 0.35, 0.34];
  const ZT = 27, ZB = 26 - period - 1, RW = 5.15, SEG = 2;
  // 据える z：いくつもの入れ物（S6 の地図・共通の地図・葉）にまたがる形を、ひとまとめに z で据える
  const anc = (zc, fn) => { const bs = [S, B.f0, B.f1, B.p, B.fol], k0 = bs.map((b) => b.p.length / 3); fn(); bs.forEach((b, i) => { const k1 = b.p.length / 3; if (k1 > k0[i]) (b.anc = b.anc || []).push([k0[i], k1, zc]); }); };
  const lift = (b, fn, dy) => { const k0 = b.p.length / 3; fn(); for (let i = k0; i < b.p.length / 3; i++) b.p[i * 3 + 1] += dy; };   // 共通の木・草（地面 y=0 で作る）を段の高さへ
  const fxW = (x) => fx(x);   // 共通の部品（card・tree）は広げる前の世界の座標で受ける
  // ── 山側（返す前の −x）：間知石の擁壁（谷積みの絵）・笠石・天端の土。高さは 12m ごとに 2.95〜3.6m（家の土台 LIFT＝3.0m を隠す）──
  let hL = 3.2, hR = -2.8;   // hR：谷側の 1 段目は道より 2.8m 低い（戦いの画に入る近さの段々の石垣）
  const ROWS = 7, RS = 8, RD = 2.8;
  for (let z = ZT; z > ZB; z -= SEG) { const z1 = Math.max(ZB, z - SEG), uA = (((ZT - z) % 4) + 4) % 4 / 4, uB = uA + (z - z1) / 4;
    if (Math.floor(z / 12) !== Math.floor((z + SEG) / 12)) hL = 2.95 + r() * 0.65;
    const wt = r() < 0.2 ? [0.82, 0.92, 0.78] : r() < 0.2 ? [0.78, 0.8, 0.86] : gj([1, 1, 1], 0.1);   // 区切りごとの色の揺らぎ（苔の緑・濡れの青み）
    tq(S, [[-RW, 0, z], [-RW, 0, z1], [-RW, hL, z1], [-RW, hL, z]], u6('ishi', [uA, 0, uB, hL / 4]), wt, [0, 1, z]);   // 擁壁の面
    tq(S, [[-RW + 0.075, hL + 0.18, z], [-RW + 0.075, hL + 0.18, z1], [-RW + 0.075, hL + 0.23, z1], [-RW + 0.075, hL + 0.23, z]], u6('glow'), [1.0, 0.68, 0.42], [0, hL, z], 0.5);   // 笠石の上の縁に日が当たる線（逆光の暗い面を上で切る。統括の判定 5）
    tq(S, [[-RW + 0.07, hL - 0.06, z], [-RW + 0.07, hL - 0.06, z1], [-RW + 0.07, hL + 0.22, z1], [-RW + 0.07, hL + 0.22, z]], u6('kasa', [uA, 0, uB, 0.56]), [1, 1, 1], [0, hL, z]);   // 笠石の正面（7cm 張り出す）
    tq(S, [[-RW + 0.07, hL - 0.06, z], [-RW + 0.07, hL - 0.06, z1], [-RW - 0.02, hL - 0.06, z1], [-RW - 0.02, hL - 0.06, z]], WH, [0.05, 0.05, 0.06], [0, hL - 5, z]);   // 笠石の下の影
    up(S, -RW + 0.07, -RW - 0.55, z, z1, hL + 0.22, u6('kasa', [uA, 0.1, uB, 0.5]), [0.85, 0.85, 0.85]);   // 天端
    up(S, -RW - 0.55, -RW - 9, z, z1, hL + 0.08, u6('tsuchi', [0, 0, 1, 1]), [0.9, 0.9, 0.85]);   // 天端の土（家の前庭。奥は家が覆う）
    // ── 谷側（返す前の +x）：低い石の柵（親柱と笠木）と、段々の石垣（間知石）・段の土 ──
    up(S, RW, RW + 0.8, z, z1, 0.012, u6('kasa', [uA, 0, uB, 1]), [0.8, 0.8, 0.8]);   // 柵の足元の石の帯（路面の絵より 1.2cm 上）
    tq(S, [[RW + 0.92, 0, z1], [RW + 0.92, 0, z], [RW + 0.92, hR, z], [RW + 0.92, hR, z1]], u6('ishi', [uA, 0, uB, -hR / 4]), [0.9, 0.9, 0.9], [RW + 20, -1, z]);
    if (Math.floor(z / 4) !== Math.floor((z + SEG) / 4)) tbox(S, RW + 0.25, 0, z - 0.14, RW + 0.53, 0.95, z + 0.14, u6('gran'), gj([0.95, 0.93, 0.9], 0.08));   // 柵の親柱（4m ごと）
    tbox(S, RW + 0.24, 0.8, z1, RW + 0.54, 0.95, z, { px: u6('kasa', [uA, 0, uB, 0.5]), nx: u6('kasa', [uA, 0, uB, 0.5]), all: u6('gran') }, [0.9, 0.88, 0.86]);   // 笠木
    tq(S, [[RW + 0.24, 0.79, z], [RW + 0.24, 0.79, z1], [RW + 0.24, 0.6, z1], [RW + 0.24, 0.6, z]], WH, [0.07, 0.07, 0.08], [0, 0.7, z]);   // 笠木の下の影
    for (let k = 0; k < ROWS; k++) { const xa = RW + 0.92 + k * RS, xb = xa + RS, y = hR - k * RD, hz = Math.min(0.55, k * 0.08);   // 段の土（草）と次の段への石垣（奥ほど靄へ。霧も足す）
      up(S, xa, xb, z, z1, y, u6('tsuchi', [0, 0, 1, 0.5]), mixc(gj([0.95, 1, 0.9], 0.12), HAZE, hz));
      tq(S, [[xb, y, z1], [xb, y, z], [xb, y - RD, z], [xb, y - RD, z1]], u6('ishi', [uA, 0, uB, RD / 4]), mixc([0.85, 0.85, 0.85], HAZE, hz), [xb - 20, y, z]); }
  }
  // ── 擁壁の上から垂れる植え込み（共通の生け垣の絵。面を割る、風で揺れる）──
  { let gz = ZT - 3 - r() * 5; while (gz > ZB + 3) { const w = 1.8 + r() * 2.2; card('hedge', fxW(-RW + 0.1), 2.2 + r() * 0.5, gz, w, 1.3 + r() * 0.4, 'z', [0.8 + r() * 0.15, 0.92, 0.78]); gz -= 5 + r() * 9; } }
  // ── 山側の家の土台（共通の街の家は LIFT m 持ち上げてある。石段で道が下ると家の下が空く＝基礎の石垣を下へ 3.5m 伸ばして隠す）──
  //    lots：keepSide の後の山側の家（広げる前の世界の座標。返していない）。x0＝正面、xs＋D＝奥
  for (const L of lots) { if (L.side < 0) continue; const D = L.D || 8, z0 = L.zc - L.w / 2, z1 = L.zc + L.w / 2, xa = L.xs + 0.02, xb = L.xs + D, ya = LIFT - 3.5, yb = LIFT + 0.05, uv = u6('conc', [0, 0.55, Math.min(1, L.w / 4), 1]);
    anc(L.zc, () => { S.quad([xa, ya, z1], [xa, ya, z0], [xa, yb, z0], [xa, yb, z1], uv, [0.62, 0.6, 0.6]); S.quad([xa, ya, z1 + 0.02], [xb, ya, z1 + 0.02], [xb, yb, z1 + 0.02], [xa, yb, z1 + 0.02], u6('conc', [0, 0.55, Math.min(1, D / 4), 1]), [0.55, 0.53, 0.55]); }); }
  // ── 谷側の段に建つ家：描いた正面（共通の地図の家の正面）・妻の壁（共通の側面）・瓦の絵の屋根。正面は道を向く。三角形は 1 軒 14 ほど ──
  const FR = AT.fronts.map((f, i) => ({ f, i })).filter((o) => o.f.kind === 'house' || o.f.kind === 'apart'), ru = uvc(CELL.roof);
  const house = (z, base, xs, k) => { const o = FR[(r() * FR.length) | 0], f = o.f, w = f.wm * (0.95 + r() * 0.1), h = f.hm, d = 6 + r() * 3, x0 = xs, x1 = x0 + d, zc = z - w / 2, xm = (x0 + x1) / 2, rh = 1.4 + r() * 0.7, ov = 0.45;
    const tint = mixc(gj([1, 0.98, 0.95], 0.1), HAZE, Math.min(0.45, (k - 1) * 0.08)), sd = AT.sides[(r() * 2) | 0], su = uvc(sd, 2048, [0, 0, Math.min(1, d / sd.wm), Math.min(1, h / sd.hm)]);
    anc(zc, () => {
      tq(fb(f.tex), [[x0, base, z], [x0, base, z - w], [x0, base + h, z - w], [x0, base + h, z]], uvc(f), tint, [x0 - 30, base + 2, zc], 1);   // 正面（道を向く）
      tq(B.p, [[x0, base, z], [x1, base, z], [x1, base + h, z], [x0, base + h, z]], su, tint.map((v) => v * 0.92), [xm, base, z + 30], 1);   // 手前の妻の壁
      tq(S, [[x0 - ov, base + h, z + 0.02], [x1 + ov, base + h, z + 0.02], [xm, base + h + rh, z + 0.02], [xm, base + h + rh, z + 0.02]], WH, tint.map((v) => v * 0.55), [xm, base, z + 30]);   // 妻の三角（陰）
      for (let za = z + ov; za > z - w - ov + 0.01; za -= 4) { const zb = Math.max(z - w - ov, za - 4), uu = [ru[0], ru[1], ru[0] + (ru[2] - ru[0]) * (za - zb) / 4, ru[3]];   // 屋根：4m ごとに瓦の絵を貼る（伸ばさない）
        tq(B.p, [[x0 - ov, base + h - 0.15, za], [x0 - ov, base + h - 0.15, zb], [xm, base + h + rh, zb], [xm, base + h + rh, za]], uu, mixc([0.95, 0.95, 1], HAZE, Math.min(0.4, (k - 1) * 0.07)), [x0 - 10, base + h + 30, za]);   // 道の側の面
        tq(B.p, [[xm, base + h + rh, za], [xm, base + h + rh, zb], [x1 + ov, base + h - 0.15, zb], [x1 + ov, base + h - 0.15, za]], uu, mixc([0.7, 0.7, 0.76], HAZE, Math.min(0.4, (k - 1) * 0.07)), [x1 + 10, base + h + 30, za]); }   // 谷の側の面（陰）
      tbox(S, xm - 0.14, base + h + rh - 0.06, z - w - ov, xm + 0.14, base + h + rh + 0.14, z + ov, WH, mixc([0.16, 0.16, 0.2], HAZE, Math.min(0.4, (k - 1) * 0.07)));   // 棟
      tq(S, [[x0 - ov, base + h - 0.15, z + ov], [x0 - ov, base + h - 0.15, z - w - ov], [x0 - 0.02, base + h - 0.9, z - w - ov], [x0 - 0.02, base + h - 0.9, z + ov]], WH, [0.08, 0.07, 0.1], [x0 - 30, base, zc]);   // 軒の下の影（正面の上）
    }); stat.houses++; };
  for (let k = 1; k < ROWS; k++) { let hz = ZT - 3 - r() * 6; while (hz > ZB + 10) { if (r() < 0.82) house(hz, hR - k * RD + 0.05, RW + 0.92 + (k - 1) * RS + 1.0 + r() * 1.0, k); hz -= 9 + r() * 6; } }
  // ── 谷側の緑：段の縁の木（共通の木。風で揺れる）と、柵の足元・段の土の草 ──
  for (let k = 0; k < 4; k++) { let tz = ZT - 6 - r() * 10; while (tz > ZB + 6) { const x = RW + 0.92 + k * RS + (k === 0 ? 1.2 + r() * 2.5 : RS - 1.2 - r() * 1.5), y = hR - k * RD, s = 0.9 + r() * 0.6;
      anc(tz, () => lift(B.fol, () => tree(fxW(x), tz, s, [0.85 + r() * 0.2, 0.95, 0.85]), y)); tz -= (k === 0 ? 14 : 20) + r() * 14; } }
  for (let z = ZT - 2; z > ZB + 2; z -= 5 + r() * 4) card('weeds', fxW(RW + 0.7), 0, z, 2.2 + r() * 1.5, 0.45 + r() * 0.35, 'z', [0.8, 0.9, 0.8]);
  // ── 宮守の縄張りの印：石灯籠（谷側の柵の内、御影石の絵）・小さな鳥居（山側の擁壁の口）。1 区間に 2〜3 か所 ──
  const G = u6('gran');
  const toro = (z) => anc(z, () => { const x = RW - 0.5; tbox(S, x - 0.35, 0, z - 0.35, x + 0.35, 0.25, z + 0.35, G, [0.8, 0.78, 0.76]); tbox(S, x - 0.1, 0.25, z - 0.1, x + 0.1, 1.0, z + 0.1, G, [1, 1, 1]); tbox(S, x - 0.32, 1.0, z - 0.32, x + 0.32, 1.12, z + 0.32, G, [0.8, 0.78, 0.76]);
    tbox(S, x - 0.24, 1.12, z - 0.24, x + 0.24, 1.48, z + 0.24, G, [1, 1, 1]); tbox(S, x - 0.2, 1.2, z - 0.25, x + 0.2, 1.4, z - 0.24, u6('glow'), [1.0, 0.7, 0.4], 1); tbox(S, x - 0.42, 1.48, z - 0.42, x + 0.42, 1.6, z + 0.42, G, [0.8, 0.78, 0.76]); tbox(S, x - 0.08, 1.6, z - 0.08, x + 0.08, 1.78, z + 0.08, G, [1, 1, 1]); });
  const torii = (z) => anc(z, () => { const x0 = -RW - 0.3, x1 = -RW - 3.1, V = [0.72, 0.16, 0.10], top = LIFT + 3.4, y0 = LIFT; tbox(S, x0 - 0.14, y0, z - 0.14, x0 + 0.14, top, z + 0.14, WH, V); tbox(S, x1 - 0.14, y0, z - 0.14, x1 + 0.14, top, z + 0.14, WH, V);
    tbox(S, x1 - 0.6, top, z - 0.18, x0 + 0.6, top + 0.24, z + 0.18, WH, [0.16, 0.14, 0.14]); tbox(S, x1 - 0.2, top - 0.6, z - 0.1, x0 + 0.2, top - 0.42, z + 0.1, WH, V); });
  for (let z = ZT - 10; z > ZB + 8; z -= 31) { toro(z); if (r() < 0.4) torii(z - 12); }
  // ── 谷側の手すり（鉄の管）──
  for (let z = ZT - 5; z > ZB + 4; z -= 34) { const zz = z - r() * 6; anc(zz, () => { tbox(S, RW - 0.15, 0, zz - 4, RW - 0.1, 1.0, zz, WH, [0.18, 0.2, 0.2]); tbox(S, RW - 0.2, 0.95, zz - 4, RW - 0.05, 1.02, zz, WH, [0.22, 0.24, 0.24]); }); }
  // ── 据え物（繰り返さない）──
  const A = new Batch(), P = T ? T.steps || [] : [], zs0 = T ? T.zs0 : -120, zOf = (s) => zs0 - s;
  const RW2 = 5.15;   // 据え物の道の半幅（石畳と同じ）
  const HEAD = !(R.query && R.query.get('s6head') === '0');   // 石段の口の印（?s6head=0 で前）
  for (const st of P) { const z0 = zOf(st.s);
    if (st.stairs) {   // 石段：蹴上げ 0.3m・踏み面 0.36m。両脇に石の袖壁
      const n = Math.max(1, Math.round(-st.dh / 0.3)), rise = -st.dh / n, t = st.run / n;
      A.anchored(z0, (b) => { for (let i = 0; i < n; i++) { const za = z0 - i * t, zb = za - t, y = -(i + 1) * rise, c = gj([1, 1, 1], 0.06), zm = za - t * 0.45, zn = zb + 0.05, uS = u6('kasa', [0, (i % 4) * 0.25, 1, (i % 4) * 0.25 + 0.22]);
          // 段を数えられるように（統括 2026-12-12：一本の白い線に見える）：下りは蹴上げが向こうを向き、上からは踏面しか見えない。踏面を奥（上の段の影）・手前・段鼻の 3 つに分け、
          //   奥を暗く、段鼻に前の低い西日が当たる明るい縁を置く。段ごとに「暗い→明るい線」が繰り返す縞になる。石は S6 の笠石の絵（白ではない）
          b.quad([-RW2, y, za], [RW2, y, za], [RW2, y, zm], [-RW2, y, zm], uS, c.map((v) => v * 0.42));   // 踏面の奥（上の段の影）
          b.quad([-RW2, y, zm], [RW2, y, zm], [RW2, y, zn], [-RW2, y, zn], uS, c.map((v) => v * 0.78));   // 踏面の手前
          b.quad([-RW2, y + 0.004, zn], [RW2, y + 0.004, zn], [RW2, y + 0.004, zb], [-RW2, y + 0.004, zb], WH, [1.0, 0.74, 0.5], 0.35);   // 段鼻：西日を受ける縁（5cm）
          b.quad([RW2, y - rise, zb], [-RW2, y - rise, zb], [-RW2, y, zb], [RW2, y, zb], u6('ishi', [0, 0, 1, 0.08]), [0.5, 0.48, 0.5]);   // 蹴上げ（前＝下の段から見える面）
          b.box(-RW2 - 0.6, y - 0.9, zb, -RW2, y + 0.85, za, { all: u6('gran') }, STONE_D); b.box(RW2, y - 0.9, zb, RW2 + 0.6, y + 0.85, za, { all: u6('gran') }, STONE_D); }
        if (HEAD) { b.box(-RW2, -0.05, z0 - 0.2, RW2, 0.035, z0 + 0.02, { all: u6('kasa', [0, 0, 1, 0.3]) }, [0.72, 0.7, 0.68]);   // 石段の口の印（遊ぶ距離で「この先は下りの段」と読む。統括 2026-12-11 の判定：段に見えにくい）：明るい段鼻の帯
          for (const sx of [-1, 1]) { const xc = sx * (RW2 - (sx < 0 ? 0.4 : 0.1));   /* 谷側（−x）は柵と重ならないよう 0.3m 道の内へ（統括） */ b.box(xc - 0.24, 0, z0 - 0.24, xc + 0.24, 1.75, z0 + 0.24, { all: WH }, [0.44, 0.42, 0.40]); b.box(xc - 0.34, 1.75, z0 - 0.34, xc + 0.34, 1.9, z0 + 0.34, { all: WH }, [0.30, 0.29, 0.28]);   // 親柱と笠
            b.box(xc - 0.2, 1.38, z0 + 0.235, xc + 0.2, 1.62, z0 + 0.25, { all: WH }, [1.0, 0.72, 0.42], 1); } }   // 柱の灯（手前を向く面だけ光る）
      }); stat.stairs++; }
    else if (st.dh < 0) {   // 擁壁の面：段の縁から下まで
      A.anchored(z0, (b) => { b.box(-RW2 - 0.6, st.dh - 0.3, z0 - st.run - 0.05, RW2 + 0.6, 0.02, z0 - st.run + 0.25, { all: WH }, jit(STONE, 0.05)); b.box(-RW2 - 0.6, 0.02, z0 - 0.3, RW2 + 0.6, 0.12, z0, { all: WH }, STONE_D); }); stat.ledges++; }
  }
  // 水路（組 6 の帯＝fight 5）：両側にコンクリートの壁。空が細い帯になる
  { const bd = T && T.bands && T.bands[5]; if (bd) { const za = zOf(bd.a - 6), zb = zOf(bd.b + 10);
    for (let z = za; z > zb; z -= SEG) { const z1 = Math.max(zb, z - SEG);
      const ln = T.lanes && T.lanes.find((l) => l.fight === 5);
      for (const sx of [-1, 1]) { if (ln && sx === ln.side) continue; A.box(sx < 0 ? -RW2 - 0.4 : RW2, 0, z1, sx < 0 ? -RW2 : RW2 + 0.4, 3.2, z, { all: WH }, jit([0.58, 0.57, 0.55], 0.04)); }
      if (ln) { const Q2 = (p0, p1, p2, p3, c, em = 0) => { A.quad(p0, p1, p2, p3, WH, c, em); A.quad(p3, p2, p1, p0, WH, c, em); };   /* 両面（水の面・底は向きで消えた） */ const sd = ln.side, dy = ln.dy, x0 = sd * ln.x, x1 = sd * (ln.x + (ln.w || 1.6)), CON = jit([0.58, 0.57, 0.55], 0.04);   // 水路沿いの上の道（横の帯）：谷側の柵の外に、道より |dy| 低い水路。内壁は町の繰り返しの石垣の面（RW+0.92）がそのまま使える
        const E0 = sd * (ln.x - 0.14), E1 = sd * (ln.x + 0.06), WTR = dy + 0.32;   // 読める形（統括 2026-12-11）：縁石（明るい石・低い縁）、道側の内壁（明るい石の面）、水の面（空を映す青）。柵は帯の間だけシェーダーで畳む（mat.js の TERRAIN_LANE）
        A.box(Math.min(E0, E1), -0.12, z1, Math.max(E0, E1), 0.2, z, { all: WH }, [0.70, 0.67, 0.62]);   // 縁石（道より 0.2m 高い＝足を止める縁。柵の代わり）
        A.quad([x0, dy, z], [x0, dy, z1], [x0, -0.12, z1], [x0, -0.12, z], WH, [0.22, 0.21, 0.20]); A.quad([x0, -0.12, z], [x0, -0.12, z1], [x0, dy, z1], [x0, dy, z], WH, [0.22, 0.21, 0.20]);   // 道側の内壁（両面）
        Q2([x0, dy + 0.02, z], [x1, dy + 0.02, z], [x1, dy + 0.02, z1], [x0, dy + 0.02, z1], [0.10, 0.11, 0.12]);   // 水路の底（暗い）
        Q2([x0, WTR, z], [x1, WTR, z], [x1, WTR, z1], [x0, WTR, z1], [0.06, 0.13, 0.17], 0.12);   // 水の面（底から 0.32m。相手の足首が浸かる＝水路の中と読める）
        /* 水の照り：横の白線（駐車の枠に見えた）も流れに沿う筋（道の中央線に見えた）もやめ、暗い水の面と水際の濡れた筋だけにした（統括 2026-12-11） */
        A.box(Math.min(x1, x1 + sd * 0.4), -2.9, z1, Math.max(x1, x1 + sd * 0.4), -0.05, z, { all: WH }, [0.70, 0.64, 0.56]);   /* 向こうの縁の面＝道から見える段差の壁：日の当たる明るい石（1.2m の段差が縦の帯で読める） */ A.box(Math.min(x1, x1 - sd * 0.02), WTR - 0.02, z1, Math.max(x1, x1 - sd * 0.02), WTR + 0.12, z, { all: WH }, [0.30, 0.30, 0.28]);   /* 水際の濡れた筋 */
        for (const yj of [WTR + 0.42, WTR + 0.72]) A.box(Math.min(x1, x1 - sd * 0.012), yj, z1, Math.max(x1, x1 - sd * 0.012), yj + 0.035, z, { all: WH }, [0.36, 0.32, 0.28]);   /* 石の目地（横の段 2 本）＝明るい帯を縦の壁の面として読ませる（統括 2026-12-11） */
        if (Math.floor(z / 1.2) !== Math.floor((z + SEG) / 1.2)) for (const [ya, yb] of [[WTR + 0.12, WTR + 0.42], [WTR + 0.455, WTR + 0.72], [WTR + 0.755, -0.05]]) { const zz = z - ((ya * 7) % 1) * 0.6; A.box(Math.min(x1, x1 - sd * 0.012), ya, zz - 0.03, Math.max(x1, x1 - sd * 0.012), yb, zz, { all: WH }, [0.40, 0.36, 0.31]); }   /* 縦の目地（段ごとにずらす） */ A.box(Math.min(x1, x1 + sd * 0.45), -0.05, z1, Math.max(x1, x1 + sd * 0.45), 0.08, z, { all: WH }, [0.70, 0.67, 0.62]); } } } }   // 向こうの縁（向こうの地面と同じ高さ＝道に掘った水路に見える。下の段々まで降ろす＝浮かない）と縁の笠石
  // 谷の町（見晴らし、統括 2026-12-11「尾根から町と海を見下ろして下る」）：道の谷側（−x）の斜面に、屋根の重なりを道に沿って敷く。道から離れるほど低く・小さく・靄の色へ
  //   （手前ほど大きく、奥ほど細かい＝平らな板に見せない）。1 軒＝屋根の両面（両面の板 2 枚）＋道を向く壁 1 枚。自分の種（S6 の r を減らさない）。?s6town=1 で入る（試し）
  const VW = T && T.def && T.def.view && !(R.query && R.query.get('s6view') === '0') ? T.def.view : null;
  if (VW) {   /* 見晴らし台の下の斜面の町（統括の案 A、docs/137 §8.17）。見晴らし台の手前から先 300m まで */ const q = mulberry(6262626), TS = R.query && R.query.has('s6ts') ? +R.query.get('s6ts') : 0.3, RFS = [[0.035, 0.04, 0.06], [0.05, 0.05, 0.07], [0.08, 0.05, 0.045]],   /* 遠い靄で淡く寄るので、地の色はかなり暗く */   /* 手前の家と同じ暗い瓦（統括 2026-12-11：淡い四角は豆腐に見えた） */ WLS = [[0.14, 0.10, 0.08], [0.11, 0.08, 0.07]],   /* 焼杉の暗い板壁（手前の家と同じ系統） */ GND = [0.09, 0.11, 0.08];   // 屋根は暗い瓦（夕日の明るい板に見せない）
    const MK = 0.0005, dq = (b, p0, p1, p2, p3, c) => { b.quad(p0, p1, p2, p3, WH, c, MK); b.quad(p3, p2, p1, p0, WH, c, MK); };   // MK：畳まない印（mat.js の TERRAIN_VIEW）
    // 向きを決めた片面の板（dir の側を表に。両面にしない＝三角形の節約）
    const face = (b, P, c, dir, em = MK) => { const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const Q4 = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [P[3], P[2], P[1], P[0]] : P; b.quad(Q4[0], Q4[1], Q4[2], Q4[3], WH, c, em); };
    // 谷の地面の形（道の縁から急に落ち、30m より先は緩く）。mat.js の TERRAIN_VIEW の段々の押し下げと同じ式
    const GY = (xo) => (xo < 30 ? -1 - 0.45 * (xo - 5.5) : -12.03 - 0.22 * (xo - 30)), UP = [0, 1, 0], RD = [1, 0, 0], FR = [0, 0, 1];
    { const za = zOf(VW.a), zb = zOf(VW.b); for (let z = za; z > zb; z -= SEG) { const z1 = Math.max(zb, z - SEG);   // 台の縁：低い縁石（0.12m）だけ＝見下ろす角を塞がない
        A.box(-RW2 - 0.35, -0.05, z1, -RW2, 0.12, z, { all: WH }, [0.66, 0.62, 0.57], MK); face(A, [[-RW2 - 0.35, -0.05, z], [-RW2 - 0.35, -0.05, z1], [-RW2 - 0.35, -4.5, z1], [-RW2 - 0.35, -4.5, z]], [0.30, 0.28, 0.26], [-1, 0, 0]); } }   // 縁の外の落ちる石の面
    for (let sv = VW.a - 30; sv < VW.b + 220; sv += 15) { const z0 = zOf(sv);
      A.anchored(z0, (b) => {
        for (const [xa, xb] of [[5.5, 30], [30, 90], [90, 260]]) face(b, [[-xa, GY(xa), z0 + 0.5], [-xb, GY(xb), z0 + 0.5], [-xb, GY(xb), z0 - 15.5], [-xa, GY(xa), z0 - 15.5]], mixc(GND, HAZE, Math.min(0.6, xb / 450)), UP);   // 谷の斜面の地面
        for (let i = 0; i < 11; i++) { const u = q(), xo = 14 + Math.pow(u, 0.8) * 200, hz = 0;   /* 靄の色は描く時の霧が足すので、ここでは混ぜない */
          const sc = (1.2 - 0.55 * Math.min(1, xo / 220)) * (0.8 + 0.45 * q()), rot = q() < 0.4, W0 = (5 + q() * 4) * sc, D0 = (4 + q() * 3) * sc, h = 2.6 * sc, rh = (1.2 + q() * 0.8) * sc, zc = z0 - q() * 15, y = GY(xo + 4) - 0.2;   // 大きさと向きを散らす（4 割は棟が x の向き）
          const rf = mixc(RFS[(q() * RFS.length) | 0], HAZE, hz), wl = mixc(WLS[(q() * WLS.length) | 0], HAZE, hz), ym = y + h, yr = ym + rh, win = q() < 0.45, lit = rf.map((v) => v * 1.15), shd = rf.map((v) => v * 0.55), RIDGE = [0.05, 0.05, 0.06];
          if (!rot) { const x0 = -xo - W0 / 2, x1 = -xo + W0 / 2, xm = -xo, zz = zc, d = D0;   // 棟が z の向き：屋根は手前（+z、夕日の側）と奥へ下る
            face(b, [[x0 - 0.3, ym, zz + 0.3], [x1 + 0.3, ym, zz + 0.3], [x1 + 0.3, yr, zz - d / 2], [x0 - 0.3, yr, zz - d / 2]], lit, UP);
            face(b, [[x0 - 0.3, yr, zz - d / 2], [x1 + 0.3, yr, zz - d / 2], [x1 + 0.3, ym, zz - d - 0.3], [x0 - 0.3, ym, zz - d - 0.3]], shd, UP);
            face(b, [[x0 - 0.3, yr + 0.03, zz - d / 2 + 0.1 * sc], [x1 + 0.3, yr + 0.03, zz - d / 2 + 0.1 * sc], [x1 + 0.3, yr + 0.03, zz - d / 2 - 0.1 * sc], [x0 - 0.3, yr + 0.03, zz - d / 2 - 0.1 * sc]], RIDGE, UP);   // 棟の線
            face(b, [[x1, y, zz], [x1, y, zz - d], [x1, ym, zz - d], [x1, ym, zz]], wl.map((v) => v * 0.72), RD);
            face(b, [[x1 + 0.01, ym - 0.45 * sc, zz + 0.3], [x1 + 0.01, ym - 0.45 * sc, zz - d - 0.3], [x1 + 0.01, ym, zz - d - 0.3], [x1 + 0.01, ym, zz + 0.3]], [0.06, 0.05, 0.06], RD);
            face(b, [[x0, y, zz + 0.01], [x1, y, zz + 0.01], [xm, yr, zz + 0.01], [x0, ym, zz + 0.01]], wl, FR);
            if (win) { const wz = zz - d * (0.3 + 0.4 * q()), ww = 0.55 * sc, wy = y + h * 0.42; face(b, [[x1 + 0.02, wy, wz], [x1 + 0.02, wy, wz - ww], [x1 + 0.02, wy + ww * 0.8, wz - ww], [x1 + 0.02, wy + ww * 0.8, wz]], [1.0, 0.70, 0.40], RD, 1); } }
          else { const W = D0, D = W0, x0 = -xo - W / 2, x1 = -xo + W / 2, zf = zc, zb2 = zc - D, zm = zc - D / 2;   // 棟が x の向き（道に直角）：屋根は道の側（+x）と谷の側へ下る
            face(b, [[x1 + 0.3, ym, zf + 0.3], [x1 + 0.3, ym, zb2 - 0.3], [-xo, yr, zb2 - 0.3], [-xo, yr, zf + 0.3]], rf.map((v) => v * 1.2), UP);   // 道の側の面
            face(b, [[-xo, yr, zf + 0.3], [-xo, yr, zb2 - 0.3], [x0 - 0.3, ym, zb2 - 0.3], [x0 - 0.3, ym, zf + 0.3]], shd, UP);   // 谷の側の面
            face(b, [[-xo + 0.1 * sc, yr + 0.03, zf + 0.3], [-xo + 0.1 * sc, yr + 0.03, zb2 - 0.3], [-xo - 0.1 * sc, yr + 0.03, zb2 - 0.3], [-xo - 0.1 * sc, yr + 0.03, zf + 0.3]], RIDGE, UP);   // 棟の線
            face(b, [[x0, y, zf + 0.01], [x1, y, zf + 0.01], [x1, ym, zf + 0.01], [x0, ym, zf + 0.01]], wl, FR);   // 手前の壁（日向）
            face(b, [[x0, ym - 0.45 * sc, zf + 0.32], [x1, ym - 0.45 * sc, zf + 0.32], [x1, ym, zf + 0.32], [x0, ym, zf + 0.32]], [0.06, 0.05, 0.06], FR);   // 軒の影
            face(b, [[x1, y, zf], [x1, y, zb2], [x1, ym, zb2], [x1, ym, zf]], wl.map((v) => v * 0.72), RD);   // 道を向く妻の側
            if (win) { const wx = x0 + W * (0.3 + 0.4 * q()), ww = 0.55 * sc, wy = y + h * 0.42; face(b, [[wx, wy, zf + 0.02], [wx + ww, wy, zf + 0.02], [wx + ww, wy + ww * 0.8, zf + 0.02], [wx, wy + ww * 0.8, zf + 0.02]], [1.0, 0.70, 0.40], FR, 1); } } }
      });
      stat.town = (stat.town || 0) + 11; }
    // 谷の下の金の海（前の決め：海は最後まで金色に残す）：町の斜面の先（約 230m）の下に、夕日の金の海の面を台の手前から道の終わりまで敷く
    { const zA = zOf(VW.a - 80), ze = zOf(T.total), zE = ze - 3000; A.anchored(ze, (b) => { face(b, [[-120, -8, zA], [-2600, -8, zA], [-2600, -8, zE], [-120, -8, zE]], [1.0, 0.72, 0.44], UP, 0.9); }); }   /* 道の終わりの高さ −8m（道より常に下） */
  }

  // 遠くの海：道の終わりの高さより 6m 下、道の先 2km
  { const end = T ? T.total : 2000, ze = zOf(end); A.anchored(ze, (b) => { b.quad([-2400, -6, ze + 300], [2400, -6, ze + 300], [2400, -6, ze - 3000], [-2400, -6, ze - 3000], WH, [1.0, 0.70, 0.42], 0.9);   // 夕日の残る金の海
    // 海辺の町（遠景）：低い屋根の群れ。日向の金と影の紫を混ぜる。窓の灯をところどころ
    for (let i = 0; i < 260; i++) { const x = -420 + r() * 840, z = ze + 260 - r() * 520, w = 4 + r() * 6, dd = 4 + r() * 5, h = 2.5 + r() * 4, y0 = -5.5, rh = 1.2 + r();
      if (Math.abs(x) < 12 && z > ze - 20) continue; const c = r() < 0.5 ? [0.95, 0.72, 0.52] : [0.62, 0.52, 0.66], rf = r() < 0.5 ? [0.40, 0.33, 0.40] : [0.62, 0.42, 0.34];
      b.box(x, y0, z - dd, x + w, y0 + h, z, { all: WH }, c);
      b.quad([x - 0.3, y0 + h, z + 0.3], [x + w + 0.3, y0 + h, z + 0.3], [x + w / 2, y0 + h + rh, z - dd / 2], [x + w / 2, y0 + h + rh, z - dd / 2], WH, rf);
      if (r() < 0.25) b.quad([x + w * 0.3, y0 + 1, z + 0.02], [x + w * 0.5, y0 + 1, z + 0.02], [x + w * 0.5, y0 + 1.8, z + 0.02], [x + w * 0.3, y0 + 1.8, z + 0.02], WH, [1.0, 0.75, 0.45], 1); } }); }
  stat.trisSet = A.i.length / 3; stat.tris = S.i.length / 3 + stat.trisSet;
  return { stat, mats: { s6: paintMat(SX.tex) }, attach(root, mats) { const m = A.mesh(mats.s6); m.userData.s6 = 'set'; root.add(m); if (T) T.onAnchor.push((dz) => { m.position.z = dz; }); } };
}
export const STAGE6X = { keepCity: { lift: LIFT, off: 0, pref: [0, 1, 6, 2], tint: [1.02, 0.98, 0.94], road: makeStoneRoad }, build };

// ───────── 光：海へ沈んでいく日（docs/147 §8、統括 2026-12-12。docs/137 §3.1 の「後ろの尾根の影」から替えた）─────────
// 日は前の海の上の低い所（逆光、docs/68 柱 2）。組を倒すごとに日が沈み、光は赤く暗くなり、光の当たる範囲が坂の下の町と海へ退く。題の「影追い」＝「最後の光を追う」。
//   光の範囲の縁（uShadeH＝縁の世界の z。それより後ろ＝坂の上は日が届かない）は主人公の後ろ d(組) m にあり、組が進むほど近づく（組 1：140m → 組 10：8m）。
//   ボスの後は縁が主人公を越え、坂の下の商店街の屋根だけが西日に残る（→ S2 の西日）。人物の光（ENV の日と縁の光）も同じ縁で落とす。
//   日の色：組の進み k（0〜1、ボスの後 1.15）で、日の当たる面の光を赤く（G・B を下げる）暗く（最大 −42%）する。日の向き（影の地図）は変えない＝影は焼いたまま。
//   ?s6set=0 で色の沈みを切る（縁だけ）
const SS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
if (R.query && R.query.get('stage') === '6' && R.terrain && R.terrain.on && R.bus) {
  const T = R.terrain, D = [140, 120, 100, 82, 66, 52, 40, 30, 21, 13, 8];
  const FOGK = R.query.has('s6fog') ? +R.query.get('s6fog') : 0.2, SUNK = R.query.has('s6sun') ? +R.query.get('s6sun') : 0.62;
  let tgt = D[0], d = D[0], sEdge = null, boss = 0, kT = 0, kS = 0; const SETK = R.query.get('s6set') !== '0';
  R.bus.on('duel:start', (e) => { if (!e) return; fin = 0; const k = Math.max(0, Math.min(10, e.set | 0)); tgt = D[k]; kT = k / 10; boss = k === 10 ? 1 : 0; if (e.restart || k === 0) { d = tgt; sEdge = null; kS = kT; } });
  let fin = 0; R.bus.on('set:clear', (e) => { if (e && e.boss) { tgt = -80; kT = 1.15; fin = 1; } });   // 締め（docs/151）：主の後、光の縁は道の終わりの商店街の手前まで退き、その屋根と海だけが西日に残る   // ボスの後：影が主人公を越えて前へ（前の海辺はまだ日向＝S2 の西日へ）
  T.shadeSet = (k) => { tgt = d = D[Math.max(0, Math.min(10, k))]; kT = kS = Math.max(0, Math.min(10, k)) / 10; sEdge = null; };   // 測りの道具だけが使う
  // 主人公（MToon の VRM）の輪郭の光（parametricRim）は光の向きに依らず足される＝山の影の中でも縁だけが白く残り、幽霊のように見えた（統括 2026-12-12、docs/151 §8）。
  //   S6 の影の中だけ、その強さを日の当たり具合に合わせて落とす（日向では元のまま）。ENV の縁の色（相手の縁）を 0.08 倍まで落としても主人公は変わらなかった（撮って確認）
  const HR = { who: null, list: [] }, heroRim = (f) => { const L = window.__slice, h = L && L.hero; if (!h || !h.root) return;
    if (HR.who !== h) { HR.who = h; HR.list = []; h.root.traverse((o) => { if (!o.material) return; for (const m of [].concat(o.material)) { const u = m.uniforms && m.uniforms.parametricRimColorFactor; if (u && u.value && u.value.clone && !HR.list.some((x) => x[0] === u.value)) HR.list.push([u.value, u.value.clone()]); } }); }
    for (const [v, b] of HR.list) v.copy(b).multiplyScalar(f); };
  T.light = (ENV, dt) => { const sH = T.sOf(R.roll ? R.roll.z : T.zs);
    if (boss) tgt = Math.max(-6, tgt - dt * 1.2);   // ボス戦の間、縁は少しずつ詰め、最後に足元を越える
    d += (tgt - d) * (1 - Math.exp(-dt / 6)); const want = sH - d; sEdge = sEdge == null ? want : Math.max(sEdge, sEdge + (want - sEdge) * (1 - Math.exp(-dt / 2)));   // 縁は前へだけ進む
    if (fin && T.total) sEdge = Math.max(sEdge, sEdge + (T.total - 60 - sEdge) * (1 - Math.exp(-dt / 2.5)));   // 締め：縁を道の終わりの 60m 手前へ（約 5 秒で）
    T.uniforms.uShadeH.value = T.zs - sEdge;
    U.uFogDen.value *= FOGK;   // 山の手からの見晴らし：靄を薄く（下の町と海が読めるように）
    U.uSunCol.value.multiplyScalar(SUNK); ENV.sunCol.multiplyScalar(SUNK);
    kS += (kT - kS) * (1 - Math.exp(-dt / 4)); if (SETK) { const k = kS, a = 1 - 0.42 * k, g = a * (1 - 0.36 * k), bl = a * (1 - 0.58 * k);   // 日が沈む：赤く暗く
      for (const c of [U.uSunCol.value, ENV.sunCol, ENV.rimCol]) { c.r *= a; c.g *= g; c.b *= bl; } }   // 夕日の当たる面の明るさの上限を下げる（白飛び。光の色はそのまま。統括 2026-12-10）
    const lit = SS(-1.2, 1.2, sH - sEdge); ENV.sunCol.multiplyScalar(0.22 + 0.78 * lit); ENV.rimCol.multiplyScalar(0.55 + 0.45 * lit); heroRim(0.12 + 0.88 * lit); };   // heroRim：下の注。（ENV.rimCol は相手の縁。0.55 のまま）（0.55・0.3 では背の白い縁だけが残り、影の中の主人公が幽霊のように見えた。docs/151 §8）
}

// ?tworld=1（エンド「辻風」の 0 段の試し、docs/160）：部品 P3 の重ね＝S6 の石段の据え物だけを作る。S6 の道筋（build）は通らない＝S6 の画は変わらない。
//   作りは build の石段（st.stairs）と同じ（踏面の奥・手前・段鼻、蹴上げ、袖壁、口の親柱）。道の半幅は S1 の広げた道に合わせる。石段の頭（zTop）に据える（Batch.anchored）
export function tsujiStairs(Batch, { zTop, dh, run, rw = 5.5 }) {
  if (!SX) SX = makeS6Atlas();
  const u6 = (n, sub) => { const c = CELL6[n], Z = SX.S, pad = 0.5; let x0 = (c.x + pad) / Z, y0 = (c.y + pad) / Z, x1 = (c.x + c.w - pad) / Z, y1 = (c.y + c.h - pad) / Z; if (sub) { const w = x1 - x0, h = y1 - y0; return [x0 + w * sub[0], y0 + h * sub[1], x0 + w * sub[2], y0 + h * sub[3]]; } return [x0, y0, x1, y1]; };
  const WH = u6('white'), STONE_D = [0.36, 0.35, 0.34], A = new Batch(), z0 = zTop, RW2 = rw; let sd = 6060606; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), gj = (c, a) => { const k = 1 + (r() - 0.5) * a * 2; return c.map((v) => v * k); };
  const n = Math.max(1, Math.round(-dh / 0.3)), rise = -dh / n, t = run / n;
  A.anchored(z0, (b) => { for (let i = 0; i < n; i++) { const za = z0 - i * t, zb = za - t, y = -(i + 1) * rise, c = gj([1, 1, 1], 0.06), zm = za - t * 0.45, zn = zb + 0.05, uS = u6('kasa', [0, (i % 4) * 0.25, 1, (i % 4) * 0.25 + 0.22]);
      b.quad([-RW2, y, za], [RW2, y, za], [RW2, y, zm], [-RW2, y, zm], uS, c.map((v) => v * 0.42)); b.quad([-RW2, y, zm], [RW2, y, zm], [RW2, y, zn], [-RW2, y, zn], uS, c.map((v) => v * 0.78));
      b.quad([-RW2, y + 0.004, zn], [RW2, y + 0.004, zn], [RW2, y + 0.004, zb], [-RW2, y + 0.004, zb], WH, [1.0, 0.74, 0.5], 0.35);
      b.quad([RW2, y - rise, zb], [-RW2, y - rise, zb], [-RW2, y, zb], [RW2, y, zb], u6('ishi', [0, 0, 1, 0.08]), [0.5, 0.48, 0.5]);
      b.box(-RW2 - 0.6, y - 0.9, zb, -RW2, y + 0.85, za, { all: u6('gran') }, STONE_D); b.box(RW2, y - 0.9, zb, RW2 + 0.6, y + 0.85, za, { all: u6('gran') }, STONE_D); }
    b.box(-RW2, -0.05, z0 - 0.2, RW2, 0.035, z0 + 0.02, { all: u6('kasa', [0, 0, 1, 0.3]) }, [0.72, 0.7, 0.68]);
    for (const sx of [-1, 1]) { const xc = sx * (RW2 - 0.1); b.box(xc - 0.24, 0, z0 - 0.24, xc + 0.24, 1.75, z0 + 0.24, { all: WH }, [0.44, 0.42, 0.40]); b.box(xc - 0.34, 1.75, z0 - 0.34, xc + 0.34, 1.9, z0 + 0.34, { all: WH }, [0.30, 0.29, 0.28]);
      b.box(xc - 0.2, 1.38, z0 + 0.235, xc + 0.2, 1.62, z0 + 0.25, { all: WH }, [1.0, 0.72, 0.42], 1); } });
  return { batch: A, mat: paintMat(SX.tex) };
}
