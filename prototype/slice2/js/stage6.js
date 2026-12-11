// stage6.js：ステージ 6「影追いの石段」（docs/137 §3）。山の手の尾根から、石段・擁壁・水路を通って旧町へ下る。夕の入り。
//   (1) 繰り返す街（B.p。world.js の区間の繰り返しに乗る）：道の左（山側）は間知石の擁壁と、その上の段に建つ家。右（谷側）は低い塀と、道より低い段に建つ家（屋根が道の高さに来る）。
//       家・電柱は据える z（Batch.anchored）でまるごと上下する＝坂で斜めに歪まない。擁壁・塀・段の地面は頂点ごとに道の高さに沿う（2m ごとに割る）。
//   (2) 据え物（繰り返さない。attach が root に 1 つ足す＝描く回数 +1）：石段（落ちる段 1m 以上）、擁壁の面（低い段）、水路の壁（組 6 の帯）、遠くの海。
//       道のりの位置（terrain の steps・bands）で置く。負けて 1 戦目へ戻る時は terrain が付け直すので、その分だけ群を動かす（T.onAnchor）。
//   座標：world.js は最後に道幅を広げる（wideX）。繰り返す街は「広げた後の座標」で決めて x を逆に写す（stage3.js と同じ）。据え物は広げないので、そのままの座標。
import * as THREE from 'three';
import { U } from './mat.js';
import { makeRoofKit } from './stage7.js';   // 瓦屋根の部品（ST7 と共通。docs/137 §4 #21）

const R = window.RIDE = window.RIDE || {};

function build({ B, WH, mulberry, WIDE, Batch, period, terrain: T }) {
  const r = mulberry(6060606), stat = { houses: 0, poles: 0, stairs: 0, ledges: 0, tris0: B.p.i.length / 3 };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  // MX：左右を返す（−1＝谷を左に置く）。戦いのカメラは主人公の右後ろから左を向くので、谷（下の町と海の見晴らし）を左に置くと戦いの奥に見える
  const MX = -1, fx = (x) => inv(MX * x);
  const box = (b, x0, y0, z0, x1, y1, z1, col, em = 0) => { const a = fx(x0), c = fx(x1); b.box(Math.min(a, c), y0, Math.min(z0, z1), Math.max(a, c), y1, Math.max(z0, z1), { all: WH }, col, em); };
  const quad = (b, p0, p1, p2, p3, col, em = 0) => { const P = [p0, p1, p2, p3].map((p) => [fx(p[0]), p[1], p[2]]); b.quad(P[0], P[1], P[2], P[3], WH, col, em); b.quad(P[3], P[2], P[1], P[0], WH, col, em); };   // 板は表裏の両面（屋根・段の地面・窓をどちらから見ても描く。材質は片面）
  const jit = (c, a = 0.1) => { const k = 1 + (r() - 0.5) * a * 2; return [c[0] * k, c[1] * (1 + (r() - 0.5) * a), c[2] * k]; };
  const ZT = 27, ZB = 26 - period - 1;
  const STONE = [0.50, 0.48, 0.45], STONE_D = [0.36, 0.35, 0.34], BLOCK = [0.62, 0.60, 0.56], EARTH = [0.17, 0.16, 0.15], MOSS = [0.14, 0.17, 0.12];   // 段の地面は暗く（屋根と壁の形が浮くように）
  const WALLS = [[0.58, 0.55, 0.50], [0.54, 0.48, 0.40], [0.42, 0.33, 0.26], [0.62, 0.60, 0.56], [0.38, 0.30, 0.24]], WOOD = [0.17, 0.125, 0.10], ROOF = [[0.44, 0.46, 0.54], [0.52, 0.50, 0.56], [0.60, 0.38, 0.30]];   // 屋根は空の光を受けて明るい瓦（銀鼠・赤瓦）
  // ── 統括の判定（2026-12-10）：足元の部品を S2 の街から変える。路面は石畳（白線と電柱の列なし）、山側は目地の見える石垣、谷側は低い石の柵と段々の石垣、
  //    宮守の縄張りの印（石灯籠・小さな鳥居・社の幟）を戦いの画に入る近さに。谷の家並みは奥ほど靄の色へ（屋根の稜線が 3〜4 層）
  // 片面の板：向く先 tw（返した後の座標の点）の側を表にする（石垣の石・瓦の筋。両面にすると三角形が倍になる）
  const q1 = (b, p0, p1, p2, p3, col, tw) => { let P = [p0, p1, p2, p3].map((p) => [fx(p[0]), p[1], p[2]]); const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], c = [(P[0][0] + P[2][0]) / 2, (P[0][1] + P[2][1]) / 2, (P[0][2] + P[2][2]) / 2], t = [fx(tw[0]) - c[0], tw[1] - c[1], tw[2] - c[2]];
    if (n[0] * t[0] + n[1] * t[1] + n[2] * t[2] < 0) P = P.reverse(); b.quad(P[0], P[1], P[2], P[3], WH, col); };
  const up = (b, xa, xb, za, zb, y, col, em = 0) => { const X0 = Math.min(fx(xa), fx(xb)), X1 = Math.max(fx(xa), fx(xb)), Z0 = Math.max(za, zb), Z1 = Math.min(za, zb); b.quad([X0, y, Z0], [X1, y, Z0], [X1, y, Z1], [X0, y, Z1], WH, col, em); };   // 上向きの板（片面）
  const SWC = [[0.74, 0.58, 0.40], [0.56, 0.46, 0.34], [0.88, 0.70, 0.48], [0.40, 0.34, 0.28], [0.66, 0.54, 0.36], [0.48, 0.46, 0.32]], SW = () => SWC[(r() * SWC.length) | 0];   // 石垣の石：暖かい灰の 4 色（青いタイルに見えないよう石ごとに色と明るさを変える）
  const KIT = R.query && R.query.get('s6kit') === '0' ? null : makeRoofKit({ B, WH, mulberry, WIDE, seed: 6161616 })   /* 自分の種（S6 の r を減らさない＝家並みの置き方は前と同じ） */;   // ?s6kit=0 で前の瓦（q1 の筋）
  const HAZE = [0.42, 0.36, 0.52], mixc = (c, h, t) => c.map((v, i) => v + (h[i] - v) * t);
  const RW = 5.15, PAVE = [0.255, 0.285, 0.33];   // 石畳は灰の御影：地の色をわずかに青灰へ寄せ、夕日の暖色と打ち消して灰に見せる（統括 2026-12-10「桃色に寄る件は地の色で直す」）
  const gj = (c, a) => { const k = 1 + (r() - 0.5) * a * 2; return c.map((v) => v * k); };   // 明るさだけ揺らす（色相を変えない）
  const STONEC = () => (r() < 0.06 ? PAVE.map((v) => v * 1.22) : gj(PAVE, 0.22));   // 明るい石・ふつうの石（苔は石の色にせず、目地から滲む細い帯で描く。統括 2026-12-10）
  // 石畳：0.55〜0.7m の列ごとに、0.7〜1.1m の石を互い違いに。石の下に暗い目地の板（石の間の 4cm の隙間から見える）
  for (let z = ZT; z > ZB; ) { const d = 0.34 + r() * 0.2, z1 = Math.max(ZB, z - d);   // 石は小さく不揃い（0.34〜0.54 × 0.35〜0.75m）
    up(B.p, -RW, RW, z, z1, -0.02, [0.09, 0.09, 0.09]);   // 暗い目地
    let x = -RW + r() * 0.3;
    while (x < RW) { const w = 0.35 + r() * 0.4, x1 = Math.min(RW, x + w), jz = (r() - 0.5) * 0.05; up(B.p, x, x1 - 0.035, z - 0.02 + jz, z1 + 0.02 + jz, 0, STONEC());
      if (r() < 0.05) up(B.p, x + w * 0.2, x + w * 0.45, z - d * 0.3, z - d * 0.6, 0.002, [0.13, 0.13, 0.13]);   // 欠け
      if (r() < 0.04) { const mw = 0.05 + r() * 0.05; up(B.p, x, x1 - 0.035, z1 + 0.02 + mw, z1 + 0.02, 0.003, [0.13, 0.16, 0.12]); up(B.p, x, x1 - 0.035, z1 + 0.02 + mw * 2.2, z1 + 0.02 + mw, 0.002, [0.19, 0.22, 0.18]); }   // 苔：目地の側から滲む暗い緑灰の細い帯（2 段で薄まる）
      x = x1; }
    z = z1; }
  // 山側（+x を返して左右を入れ替える前の座標）：目地の見える積み石の石垣（石ごとの板、下に暗い面）。12m ごとに高さを変える
  const SEG = 2; let hL = 3.0, hR = -2.8;   // hR：谷側の 1 段目は道より 2.8m 低いだけ（戦いの画に入る近さの段々の石垣）
  const ROWS = 7, RS = 8, RD = 2.8;
  for (let z = ZT; z > ZB; z -= SEG) { const z1 = Math.max(ZB, z - SEG);
    if (Math.floor(z / 12) !== Math.floor((z + SEG) / 12)) { hL = 2.4 + r() * 1.8; }
    quad(B.p, [-RW - 0.14, 0, z], [-RW - 0.14, 0, z1], [-RW - 0.14, hL, z1], [-RW - 0.14, hL, z], [0.15, 0.115, 0.09]);   // 目地の面（石の 14cm 奥＝目地に奥行き）
    quad(B.p, [-RW + 0.06, hL - 0.18, z1], [-RW + 0.06, hL - 0.18, z], [-RW + 0.06, hL + 0.1, z], [-RW + 0.06, hL + 0.1, z1], [0.24, 0.235, 0.23]);   // 笠石の正面（厚み 0.28m、少し張り出す）
    quad(B.p, [-RW + 0.06, hL - 0.18, z], [-RW + 0.06, hL - 0.18, z1], [-RW - 0.05, hL - 0.18, z1], [-RW - 0.05, hL - 0.18, z], [0.06, 0.06, 0.06]);   // 笠石の下の影
    quad(B.p, [-RW + 0.06, hL + 0.1, z1], [-RW + 0.06, hL + 0.1, z], [-RW - 0.6, hL + 0.12, z], [-RW - 0.6, hL + 0.12, z1], [0.2, 0.2, 0.2]);   // 天端（明るさを落とす）
    quad(B.p, [-RW - 0.6, hL + 0.08, z1], [-RW - 0.6, hL + 0.08, z], [-40, hL + 0.08, z], [-40, hL + 0.08, z1], jit(EARTH, 0.08));
    for (let y = 0; y < hL - 0.05; ) { const hh = Math.min(hL - y, 0.3 + r() * 0.34); let zz = z - r() * 0.4;   // 積み石（布積み）
      while (zz > z1) { const w = 0.4 + r() * 0.85, za = zz, zb = Math.max(z1, zz - w); q1(B.p, [-RW, y + 0.03, za - 0.06], [-RW, y + 0.03, zb], [-RW, y + hh - 0.035, zb], [-RW, y + hh - 0.035, za - 0.06], gj(SW(), 0.4).map((v) => v * (y < 0.4 ? 0.7 : 1)), [0, y, za]); zz = zb; }
      y += hh; }
    // 谷側：低い石の柵（親柱と笠木）と、段々の石垣
    up(B.p, RW, RW + 0.8, z, z1, 0, jit(PAVE, 0.1));
    quad(B.p, [RW + 0.92, 0, z1], [RW + 0.92, 0, z], [RW + 0.92, hR, z], [RW + 0.92, hR, z1], [0.06, 0.06, 0.06]);
    for (let y = hR; y < -0.05; ) { const hh = Math.min(-y, 0.4 + r() * 0.15); let zz = z - r() * 0.4; while (zz > z1) { const w = 0.55 + r() * 0.5, zb = Math.max(z1, zz - w); q1(B.p, [RW + 0.82, y + 0.03, zz - 0.03], [RW + 0.82, y + 0.03, zb], [RW + 0.82, y + hh - 0.03, zb], [RW + 0.82, y + hh - 0.03, zz - 0.03], gj(SW(), 0.28), [RW + 20, y, zz]); zz = zb; } y += hh; }
    if (Math.floor(z / 4) !== Math.floor((z + SEG) / 4)) box(B.p, RW + 0.25, 0, z - 0.14, RW + 0.53, 0.95, z + 0.14, jit(STONE_D, 0.05));   // 柵の親柱（4m ごと）
    box(B.p, RW + 0.24, 0.8, z1, RW + 0.54, 0.95, z, gj([0.27, 0.265, 0.26], 0.05)); quad(B.p, [RW + 0.24, 0.79, z], [RW + 0.24, 0.79, z1], [RW + 0.24, 0.6, z1], [RW + 0.24, 0.6, z], [0.07, 0.07, 0.07]);   // 笠木（厚み 0.15m、暗い灰）と下の影
    for (let k = 0; k < ROWS; k++) { const xa = RW + 0.8 + k * RS, xb = xa + RS, y = hR - k * RD;   // 段の地面と、次の段への石垣（奥ほど靄の色）
      up(B.p, xa, xb, z, z1, y, mixc(jit(k % 2 ? EARTH : MOSS, 0.1), HAZE, Math.min(0.7, k * 0.1)));
      quad(B.p, [xb, y, z], [xb, y, z1], [xb, y - RD, z1], [xb, y - RD, z], mixc(jit(STONE_D, 0.06), HAZE, Math.min(0.75, k * 0.11))); }
  }
  // ── 家（据える z でまるごと上下）：切妻の屋根、灯った窓（少なめ）。haze＝奥の列ほど靄の色へ ──
  const house = (side, z, base, xs, haze = 0, tiles = false) => { const w = 5 + r() * 4, d = 6 + r() * 3, h = 4.6 + r() * 2.2, x0 = xs != null ? xs : side < 0 ? -6.8 - r() * 1.5 : 6.6 + r() * 1.5, x1 = x0 + side * d;
    const zc = z - w / 2, col = mixc(WALLS[(r() * WALLS.length) | 0], HAZE, haze), rf = mixc(ROOF[(r() * ROOF.length) | 0], HAZE, haze * 0.8);
    B.p.anchored(zc, () => {
      box(B.p, x0, base, z - w, x1, base + h, z, col);
      const xm = (x0 + x1) / 2, rh = 1.6 + r() * 0.6, ov = 0.5;   // 切妻：棟は道に平行（z の向き）
      quad(B.p, [x0 - side * ov, base + h, z + ov], [x0 - side * ov, base + h, z - w - ov], [xm, base + h + rh, z - w - ov], [xm, base + h + rh, z + ov], rf);
      quad(B.p, [x1 + side * ov, base + h, z - w - ov], [x1 + side * ov, base + h, z + ov], [xm, base + h + rh, z + ov], [xm, base + h + rh, z - w - ov], rf.map((v) => v * 0.8));
      if (tiles && KIT) {   // 瓦屋根の部品（makeRoofKit）：座標は返した後（MX）＝部品の wide で広げる（fx と同じ）。畝・熨斗 3 段・鬼瓦
        const y0 = base + h, y1 = base + h + rh, e = Math.abs(x1 - x0) / 2 + ov, mx = MX * xm, kc = rf.map((v) => v * 0.9);   /* 部品の丸瓦は色 ×1.25（前の筋は ×1.12）：0.9 を掛けて前の明るさにそろえる（素焼きの色の家が橙に浮かない。統括 2026-12-11） */
        for (const sg of [-1, 1]) KIT.slope(sg, 0, y1, e, y0, z + ov, z - w - ov, { cx: mx, col: kc, pitch: 0.44 });
        KIT.noshi(mx - 0.2, mx + 0.2, z + ov, z - w - ov, { y: y1, col: rf });
        for (const zz of [z + ov, z - w - ov]) KIT.onigawara(mx - 0.28, mx + 0.28, zz, { y: y1, col: rf }); }
      else if (tiles) {   // 瓦屋根（ST7 と同じ考え方：丸瓦の列が斜面を下る・太い棟・端の鬼瓦）。近い列だけ（三角形の予算）
        const y0 = base + h, y1 = base + h + rh, xe0 = x0 - side * ov, xe1 = x1 + side * ov, tc = rf.map((v) => v * 1.12), td = rf.map((v) => v * 0.55);
        for (let zz = z + ov - 0.22; zz > z - w - ov + 0.1; zz -= 0.44) for (const [xa, xb] of [[xe0, xm], [xe1, xm]]) {
          q1(B.p, [xa, y0 + 0.07, zz + 0.07], [xa, y0 + 0.07, zz - 0.07], [xb, y1 + 0.07, zz - 0.07], [xb, y1 + 0.07, zz + 0.07], tc, [xa, y1 + 30, zz]);   // 丸瓦の上の面（明るい筋）
          q1(B.p, [xa, y0, zz - 0.07], [xa, y0 + 0.07, zz - 0.07], [xb, y1 + 0.07, zz - 0.07], [xb, y1, zz - 0.07], td, [xa, y1, zz - 20]); }   // 丸瓦の脇の影
        box(B.p, xm - 0.2, y1 - 0.05, z - w - ov, xm + 0.2, y1 + 0.28, z + ov, rf.map((v) => v * 0.75));   // 棟（熨斗瓦の積み）
        for (const zz of [z + ov, z - w - ov]) box(B.p, xm - 0.28, y1 - 0.1, zz - 0.12, xm + 0.28, y1 + 0.55, zz + 0.12, rf.map((v) => v * 0.6)); }   // 鬼瓦
      quad(B.p, [xm - 0.08, base + h + rh + 0.02, z + ov], [xm - 0.08, base + h + rh + 0.02, z - w - ov], [xm + 0.08, base + h + rh + 0.02, z - w - ov], [xm + 0.08, base + h + rh + 0.02, z + ov], mixc([0.78, 0.76, 0.8], HAZE, haze));   // 棟（明るい線＝稜線が読める）
      quad(B.p, [x0, base + h, z], [x1, base + h, z], [xm, base + h + rh, z], [xm, base + h + rh, z], col.map((v) => v * 0.9));
      quad(B.p, [x1, base + h, z - w], [x0, base + h, z - w], [xm, base + h + rh, z - w], [xm, base + h + rh, z - w], col.map((v) => v * 0.9));
      const xf = x0 - side * 0.02;
      if (!tiles) { for (let k = 0; k < 2; k++) if (r() < 0.3) { const zz = z - w * (0.25 + 0.5 * k), y = base + 1.4 + (r() < 0.5 ? 0 : 2.2); quad(B.p, [xf, y, zz + 0.5], [xf, y, zz - 0.5], [xf, y + 0.9, zz - 0.5], [xf, y + 0.9, zz + 0.5], [1.0, 0.72, 0.42], 1); } }
      else {   /* 近い列の壁：腰の板張り（焼杉の暗い板と押縁）と、上の漆喰に格子の窓。道を向く面（x0）と、手前を向く妻の面（z）の 2 面。片面の板 */
        const wd = mixc(gj(WOOD, 0.2), HAZE, haze), wl = wd.map((v) => v * 1.7), hs = base + h * (r() < 0.3 ? 0.94 : 0.5), tx = [x0 - side * 30, base, z], tz = [xm, base, z + 30];
        const fX = (za, zb, ya, yb, o, c, em) => (em ? quad(B.p, [x0 - side * o, ya, za], [x0 - side * o, ya, zb], [x0 - side * o, yb, zb], [x0 - side * o, yb, za], c, 1) : q1(B.p, [x0 - side * o, ya, za], [x0 - side * o, ya, zb], [x0 - side * o, yb, zb], [x0 - side * o, yb, za], c, tx));
        const fZ = (xa, xb, ya, yb, o, c, em) => (em ? quad(B.p, [xa, ya, z + o], [xb, ya, z + o], [xb, yb, z + o], [xa, yb, z + o], c, 1) : q1(B.p, [xa, ya, z + o], [xb, ya, z + o], [xb, yb, z + o], [xa, yb, z + o], c, tz));
        fX(z, z - w, base, hs, 0.04, wd); fZ(x0, x1, base, hs, 0.04, wd); fX(z, z - w, hs, hs + 0.12, 0.08, wl); fZ(x0, x1, hs, hs + 0.12, 0.08, wl);   /* 板張りと見切り */
        for (let q = z - 0.3; q > z - w + 0.1; q -= 0.75) fX(q, q - 0.06, base, hs, 0.07, wd.map((v) => v * 0.5));   /* 押縁 */
        for (let q = 0.3; q < d - 0.1; q += 0.75) fZ(x0 + side * q, x0 + side * (q + 0.06), base, hs, 0.07, wd.map((v) => v * 0.5));
        const lat = (f, a0, a1, ya, yb) => { const lit = r() < 0.35; f(a0, a1, ya, yb, 0.06, lit ? [1.0, 0.70, 0.40] : [0.07, 0.065, 0.07], lit); f(a0, a1, yb, yb + 0.1, 0.1, wl); f(a0, a1, ya - 0.1, ya, 0.1, wl);
          const n = 7, st = (a1 - a0) / n; for (let i = 0; i <= n; i++) f(a0 + st * i - 0.035 * Math.sign(st), a0 + st * i + 0.035 * Math.sign(st), ya, yb, 0.1, wd.map((v) => v * 1.3)); };   /* 格子：暗い（または灯った）開口の前に縦の桟 */
        const ly = hs < base + h * 0.7 ? hs + 0.55 : base + 1.2, lh = Math.min(1.25, base + h - ly - 0.3);
        if (lh > 0.6) { lat(fX, z - w * 0.2, z - w * 0.2 - 1.7, ly, ly + lh); if (w > 6.5) lat(fX, z - w * 0.62, z - w * 0.62 - 1.7, ly, ly + lh); lat(fZ, x0 + side * d * 0.3, x0 + side * (d * 0.3 + 1.6), ly, ly + lh); } }
    }); stat.houses++; };
  let hz = ZT - 2; while (hz > ZB + 10) { house(-1, hz, 2.8 + r() * 1.2, -RW - 1.4 - r() * 1.2, 0, true); hz -= 8 + r() * 5; }
  for (let k = 1; k < ROWS; k++) { hz = ZT - 3 - r() * 6; while (hz > ZB + 10) { if (r() < 0.85) house(1, hz, hR - k * RD + 0.05, RW + 1.6 + k * RS + r() * 1.2, Math.min(0.7, (k - 1) * 0.14), k <= 3); hz -= 7 + r() * 6; } }   // 谷側：1 段目は庭（石垣を見せる）、2 段目から家
  // 宮守の縄張りの印：石灯籠（谷側の柵の内）・小さな鳥居（山側の石段の口）・社の幟（赤白）。1 区間に 3 か所ずつ
  const toro = (z) => B.p.anchored(z, () => { const x = RW - 0.5; box(B.p, x - 0.35, 0, z - 0.35, x + 0.35, 0.25, z + 0.35, STONE_D); box(B.p, x - 0.1, 0.25, z - 0.1, x + 0.1, 1.0, z + 0.1, STONE); box(B.p, x - 0.32, 1.0, z - 0.32, x + 0.32, 1.12, z + 0.32, STONE_D);
    box(B.p, x - 0.24, 1.12, z - 0.24, x + 0.24, 1.48, z + 0.24, STONE); box(B.p, x - 0.2, 1.2, z - 0.25, x + 0.2, 1.4, z - 0.24, [1.0, 0.7, 0.4], 1); box(B.p, x - 0.42, 1.48, z - 0.42, x + 0.42, 1.6, z + 0.42, STONE_D); box(B.p, x - 0.08, 1.6, z - 0.08, x + 0.08, 1.78, z + 0.08, STONE); });
  const torii = (z) => B.p.anchored(z, () => { const x0 = -RW - 0.3, x1 = -RW - 3.1, V = [0.72, 0.16, 0.10], top = 3.4; box(B.p, x0 - 0.14, 0, z - 0.14, x0 + 0.14, top, z + 0.14, V); box(B.p, x1 - 0.14, 0, z - 0.14, x1 + 0.14, top, z + 0.14, V);
    box(B.p, x1 - 0.6, top, z - 0.18, x0 + 0.6, top + 0.24, z + 0.18, [0.16, 0.14, 0.14]); box(B.p, x1 - 0.2, top - 0.6, z - 0.1, x0 + 0.2, top - 0.42, z + 0.1, V); });
  const nobori = (z, side) => B.p.anchored(z, () => { const x = side * (RW - 0.25); box(B.p, x - 0.04, 0, z - 0.04, x + 0.04, 4.2, z + 0.04, [0.3, 0.26, 0.22]); quad(B.p, [x, 1.6, z - 0.05], [x, 1.6, z - 0.75], [x, 4.1, z - 0.75], [x, 4.1, z - 0.05], [0.92, 0.9, 0.86]); quad(B.p, [x + 0.01, 3.6, z - 0.05], [x + 0.01, 3.6, z - 0.75], [x + 0.01, 4.1, z - 0.75], [x + 0.01, 4.1, z - 0.05], [0.8, 0.14, 0.1]); });
  for (let z = ZT - 10; z > ZB + 8; z -= 31) { toro(z); if (r() < 0.5) torii(z - 12); else { nobori(z - 12, 1); nobori(z - 15, 1); } nobori(z - 20, -1); }   // 宮守の印：31m ごと（4 枚の画に 1 つは入る間隔）
  // 細かい物（戦いの画に入る近さ、1 区間に 5〜6 個ずつ）：手すり（谷側の柵の内の鉄の管）、排水の溝（山側の石垣の足元）、鉢植え、石の脇の草
  for (let z = ZT; z > ZB; z -= SEG) { const z1 = Math.max(ZB, z - SEG); up(B.p, -RW + 0.05, -RW + 0.45, z, z1, 0.004, [0.07, 0.07, 0.075]); }   // 排水の溝（暗い帯）
  for (let z = ZT - 5; z > ZB + 4; z -= 34) { const zz = z - r() * 6;
    B.p.anchored(zz, () => { box(B.p, RW - 0.15, 0, zz - 4, RW - 0.1, 1.0, zz, [0.18, 0.2, 0.2]); box(B.p, RW - 0.2, 0.95, zz - 4, RW - 0.05, 1.02, zz, [0.22, 0.24, 0.24]); });   // 手すり
    // 鉢植えは外した（形が作れず黄色い箱に見えた。統括 2026-12-10）
    B.p.anchored(zz - 18, () => { for (let i = 0; i < 5; i++) { const q = zz - 18 - i * 0.5, x = (i % 2 ? 1 : -1) * (RW - 0.25); quad(B.p, [x - 0.2, 0, q], [x + 0.2, 0, q], [x + 0.05, 0.35 + r() * 0.2, q - 0.1], [x - 0.05, 0.35, q - 0.1], gj([0.2, 0.32, 0.14], 0.25)); } }); }   // 石の脇の草
  // ── 据え物（繰り返さない）──
  const A = new Batch(), P = T ? T.steps || [] : [], zs0 = T ? T.zs0 : -120, zOf = (s) => zs0 - s;
  const RW2 = 5.15;   // 据え物の道の半幅（石畳と同じ）
  const HEAD = !(R.query && R.query.get('s6head') === '0');   // 石段の口の印（?s6head=0 で前）
  for (const st of P) { const z0 = zOf(st.s);
    if (st.stairs) {   // 石段：蹴上げ 0.3m・踏み面 0.36m。両脇に石の袖壁
      const n = Math.max(1, Math.round(-st.dh / 0.3)), rise = -st.dh / n, t = st.run / n;
      A.anchored(z0, (b) => { for (let i = 0; i < n; i++) { const za = z0 - i * t, zb = za - t, y = -(i + 1) * rise, c = jit(STONE, 0.05);
          b.quad([-RW2, y, za], [RW2, y, za], [RW2, y, zb], [-RW2, y, zb], WH, c.map((v) => v * 1.25));   // 踏面（明るい）
        b.quad([-RW2, y, za], [RW2, y, za], [RW2, y + rise, za], [-RW2, y + rise, za], WH, c.map((v) => v * 0.38));   // 蹴上げ（暗い影）
          b.box(-RW2 - 0.6, y - 0.9, zb, -RW2, y + 0.85, za, { all: WH }, STONE_D); b.box(RW2, y - 0.9, zb, RW2 + 0.6, y + 0.85, za, { all: WH }, STONE_D); }
        if (HEAD) { b.box(-RW2, -0.05, z0 - 0.2, RW2, 0.035, z0 + 0.02, { all: WH }, [0.80, 0.76, 0.70]);   // 石段の口の印（遊ぶ距離で「この先は下りの段」と読む。統括 2026-12-11 の判定：段に見えにくい）：明るい段鼻の帯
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
  stat.trisSet = A.i.length / 3; stat.tris = B.p.i.length / 3 - stat.tris0 + stat.trisSet;
  return { stat, attach(root, mats) { for (const k of ['road', 'gnd']) if (mats[k]) root.traverse((o) => { if (o.material === mats[k]) o.visible = false; });   /* 共通の路面（アスファルト・白線）と地面を隠す＝石畳だけ */
    const m = A.mesh(mats.p); m.userData.s6 = 'set'; root.add(m); if (T) T.onAnchor.push((dz) => { m.position.z = dz; }); } };
}
export const STAGE6X = { replaceCity: true, build };

// ───────── 光：後ろの尾根の影（docs/137 §3.4、統括 2026-12-10）─────────
// 夕日は主人公の背中の低い所（山の側）。後ろの尾根が落とす影の縁（uShadeH＝縁の世界の z）が、時とともに海の側へ伸びてくる＝「影に追われて下る」。
//   縁は主人公の後ろ d(組) m にあり、組が進むほど近づく（組 1：140m → 組 10：8m）。ボスの間に主人公を越え、前の町と海は最後まで日向（金）。
//   影かどうかは z だけで決める（高さではない）。人物の光（ENV の日と縁の光）も同じ縁で落とす。
const SS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
if (R.query && R.query.get('stage') === '6' && R.terrain && R.terrain.on && R.bus) {
  const T = R.terrain, D = [140, 120, 100, 82, 66, 52, 40, 30, 21, 13, 8];
  const FOGK = R.query.has('s6fog') ? +R.query.get('s6fog') : 0.2, SUNK = R.query.has('s6sun') ? +R.query.get('s6sun') : 0.62;
  let tgt = D[0], d = D[0], sEdge = null, boss = 0;
  R.bus.on('duel:start', (e) => { if (!e) return; const k = Math.max(0, Math.min(10, e.set | 0)); tgt = D[k]; boss = k === 10 ? 1 : 0; if (e.restart || k === 0) { d = tgt; sEdge = null; } });
  R.bus.on('set:clear', (e) => { if (e && e.boss) tgt = -80; });   // ボスの後：影が主人公を越えて前へ（前の海辺はまだ日向＝S2 の西日へ）
  T.shadeSet = (k) => { tgt = d = D[Math.max(0, Math.min(10, k))]; sEdge = null; };   // 測りの道具だけが使う
  T.light = (ENV, dt) => { const sH = T.sOf(R.roll ? R.roll.z : T.zs);
    if (boss) tgt = Math.max(-6, tgt - dt * 1.2);   // ボス戦の間、縁は少しずつ詰め、最後に足元を越える
    d += (tgt - d) * (1 - Math.exp(-dt / 6)); const want = sH - d; sEdge = sEdge == null ? want : Math.max(sEdge, sEdge + (want - sEdge) * (1 - Math.exp(-dt / 2)));   // 縁は前へだけ進む
    T.uniforms.uShadeH.value = T.zs - sEdge;
    U.uFogDen.value *= FOGK;   // 山の手からの見晴らし：靄を薄く（下の町と海が読めるように）
    U.uSunCol.value.multiplyScalar(SUNK); ENV.sunCol.multiplyScalar(SUNK);   // 夕日の当たる面の明るさの上限を下げる（白飛び。光の色はそのまま。統括 2026-12-10）
    const lit = SS(-1.2, 1.2, sH - sEdge); ENV.sunCol.multiplyScalar(0.22 + 0.78 * lit); ENV.rimCol.multiplyScalar(0.55 + 0.45 * lit); };
}
