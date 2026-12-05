// stage1.js：ステージ1「凪の坂」（坂の住宅街・炎天の昼下がり・無風。docs/87 §5.1・§9、docs/78 §26）。?stage=1 の時だけ働く。
//   (1) 舞台の小物：祭りの幟（道の両脇）・洗濯物（空き地の物干し）・風鈴（軒先）。全部「風で揺れる物」で、揺れは mat.js の GLSL_SWAY が風の強さ（uWindLvl）一つで動かす＝凪では止まっている
//   (2) 遊びの段取り：ステージ1の間は区画（夕方→宵→雨の夜）を切り替えない（combat.js の rounds の theme を 'dusk' に揃える。ファイルは編集せず、起動時に値だけ書き換える。docs/78 §27 の要望で正式な口にする）
//  形は描き込んだ絵を使わない（新しいテクスチャ 0。白い升 WH ＋頂点の色、幟の紋は mat.js のシェーダーで描く）。街の部品と同じバッチ（B.p）に入れる＝描画回数は増えない。
//  座標：world.js は最後に道幅を広げる（wideX：|x|≤2.8 を伸ばし、その外を 2.4m ずらす）。ここでは「広げた後の座標」で形を決め、x を逆に写してから入れる（広げた後にちょうどその形になる）
import { NOON } from './mat.js';

const R = window.RIDE;
if (NOON && R && R.combat && R.combat.CFG && R.combat.CFG.rounds) for (const rd of R.combat.CFG.rounds) rd.theme = 'dusk';   // ステージ1は昼のまま（区画を跳ばない）

export function buildStage1({ B, lots, yards, poles, WH, mulberry, WIDE }) {
  const r = mulberry(5150101), stat = { nobori: 0, laundry: 0, furin: 0, at: { nobori: [], laundry: [], furin: [] }, tris0: B.p.i.length / 3 };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);   // wideX の逆
  const P = (x, y, z) => [inv(x), y, z];
  const out = (x) => (Math.abs(x) <= WIDE.band ? x * (WIDE.band + WIDE.add) / WIDE.band : x + Math.sign(x) * WIDE.add);   // 区画の x（広げる前）を広げた後へ
  // 箱（揺れない）：広げた後の座標で
  const box = (x0, y0, z0, x1, y1, z1, col) => B.p.box(inv(Math.min(x0, x1)), y0, z0, inv(Math.max(x0, x1)), y1, z1, { all: WH }, col);
  // 揺れる布：吊り元（上の辺）から下へ垂れる面。nx×ny の升に分け、両面を張る。kind 1＝幟・2＝洗濯物・3＝風鈴の短冊。
  //   a：上の辺の始まり（広げた後）、ux・uz：横の向き（長さ w）、h：垂れ丈。法線は横の向きと下向きの外積
  const cloth = (a, ux, uz, w, h, nx, ny, kind, col, stiffTop = 1) => {
    const ph = r() * 6.28, V = (i, j) => { const u = i / nx, v = j / ny, x = a[0] + ux * w * u, y = a[1] - h * v, z = a[2] + uz * w * u, rr = h * v;
      return { p: P(x, y, z), s: [Math.pow(Math.min(1, rr / Math.max(0.3, h * stiffTop)), 0.8), kind * 10 + ph, u, rr] }; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = [V(i, j + 1), V(i + 1, j + 1), V(i + 1, j), V(i, j)];   // 下左・下右・上右・上左
      B.p.quad(q[0].p, q[1].p, q[2].p, q[3].p, WH, col, 0, undefined, q.map((o) => o.s));
      B.p.quad(q[1].p, q[0].p, q[3].p, q[2].p, WH, col.map((c) => c * 0.9), 0, undefined, [q[1].s, q[0].s, q[3].s, q[2].s]);
    }
  };

  // ── 祭りの幟（道の両脇、約 13m ごとに互い違い）：竿は縁石の外（|x|=5.66）、腕は道の中ほどへ 0.66m、布は 0.58×2.4m を腕から垂らす（面は道の先と手前を向く＝走りながら紋が見える）。
  //   踏切（z −62〜−78）と電柱の近く（±1.6m）は避ける。凪では真っ直ぐ垂れ、風が出ると風下（手前）へ持ち上がってはためく
  const poleZ = poles.map((p) => p.z);
  let side = -1;
  for (let z = 21; z > -157; z -= 12.5 + r() * 2.5) {
    side = -side; if (z < -60 && z > -80) continue; if (poleZ.some((pz) => Math.abs(pz - z) < 1.6)) z -= 1.8;
    const xp = side * 5.66, xa = side * 5.0, top = 4.55;
    box(xp - 0.05, 0, z - 0.05, xp + 0.05, top + 0.25, z + 0.05, [0.50, 0.45, 0.32]);                           // 竹の竿
    box(xp - 0.16, 0, z - 0.16, xp + 0.16, 0.22, z + 0.16, [0.55, 0.55, 0.56]);                                    // 重しの台
    box(Math.min(xp, xa), top - 0.02, z - 0.018, Math.max(xp, xa), top + 0.02, z + 0.018, [0.50, 0.45, 0.32]);      // 腕（乳を通す横棒）
    cloth([xp - side * 0.04, top - 0.03, z], -side, 0, 0.58, 2.4, 3, 8, 1, [0.93, 0.92, 0.88], 0.9);
    stat.nobori++; stat.at.nobori.push([side * 5.0, +z.toFixed(1)]);
  }

  // ── 洗濯物（空き地の物干し）：竿は道に直交（x の向き）、高さ 1.9m。タオル・シャツ・手拭い。色はくすんだ白・水色・藍・薄桃（黄はナギだけの色なので使わない、docs/87 §3.1）──
  const LC = [[0.92, 0.92, 0.90], [0.62, 0.78, 0.90], [0.22, 0.27, 0.45], [0.90, 0.72, 0.74], [0.85, 0.86, 0.82], [0.55, 0.62, 0.58]];
  for (const Y of yards) {
    if (r() < 0.25) continue;
    const s = Y.side, x0 = out(s * 3.3) + s * 0.9, x1 = x0 + s * (2.6 + r() * 1.2), z = Y.zc + (r() - 0.5) * Math.max(0, Y.gw - 3), y = 1.9;
    for (const xx of [x0, x1]) box(xx - 0.03, 0, z - 0.03, xx + 0.03, y + 0.1, z + 0.03, [0.62, 0.62, 0.64]);
    box(Math.min(x0, x1), y - 0.015, z - 0.015, Math.max(x0, x1), y + 0.015, z + 0.015, [0.70, 0.72, 0.74]);
    stat.at.laundry.push([+((x0 + x1) / 2).toFixed(1), +z.toFixed(1)]);
    let x = x0 + s * 0.15; const end = Math.abs(x1) - 0.15;
    while (Math.abs(x) < end - 0.3) { const kind = r(), w = kind < 0.5 ? 0.42 + r() * 0.2 : 0.55 + r() * 0.25, h = kind < 0.5 ? 0.62 + r() * 0.25 : 0.5 + r() * 0.2;
      if (Math.abs(x) + w > end) break;
      cloth([x, y - 0.02, z], s, 0, w, h, 2, 3, 2, LC[(r() * LC.length) | 0]); stat.laundry++; x += s * (w + 0.08 + r() * 0.15); }
  }

  // ── 風鈴（軒先）：家と店の正面から 0.3m 出た所、高さ 2.5m。紐・硝子の鐘（八角の短い筒と蓋）・短冊。凪では鳴らない＝動かない（音は audio.js が同じ風の強さで鳴らす）──
  const TC = [[0.55, 0.75, 0.92], [0.85, 0.35, 0.32], [0.55, 0.78, 0.55], [0.93, 0.92, 0.88]];
  for (const L of lots) {
    if (!(L.kind === 'house' || L.kind === 'shop' || L.kind === 'glb' || L.kind === 'izakaya') || r() > 0.42) continue;
    const s = L.side, xf = out(L.xs) - s * 0.32, z = L.zc + (r() - 0.5) * Math.max(0, L.w - 3), yt = 2.62;
    box(xf - 0.004, yt - 0.16, z - 0.004, xf + 0.004, yt, z + 0.004, [0.3, 0.3, 0.32]);                              // 吊り紐
    const yb = yt - 0.16, rb = 0.045, hb = 0.05, gc = [0.62, 0.82, 0.92];
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);   // 鐘の胴（外向き）と肩
      B.p.quad(P(xf + c0 * rb, yb - hb, z + s0 * rb), P(xf + c1 * rb, yb - hb, z + s1 * rb), P(xf + c1 * rb * 0.75, yb, z + s1 * rb * 0.75), P(xf + c0 * rb * 0.75, yb, z + s0 * rb * 0.75), WH, gc);
      B.p.quad(P(xf + c0 * rb * 0.75, yb, z + s0 * rb * 0.75), P(xf + c1 * rb * 0.75, yb, z + s1 * rb * 0.75), P(xf, yb + 0.012, z), P(xf, yb + 0.012, z), WH, gc.map((c) => c * 1.05)); }
    cloth([xf - 0.028, yb - hb - 0.07, z], 1, 0, 0.056, 0.2, 1, 2, 3, TC[(r() * TC.length) | 0]);                 // 短冊（舌の先に吊る）
    box(xf - 0.002, yb - hb - 0.07, z - 0.002, xf + 0.002, yb - 0.01, z + 0.002, [0.3, 0.3, 0.32]);                   // 舌の糸
    stat.furin++; stat.at.furin.push([+xf.toFixed(2), +z.toFixed(1)]);
  }
  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0;
  return { stat };
}
