// signs.js（docs/100 §6「何を目指しているのか分からない」）：情報を消すのではなく、世界の物に載せる。文字は使わない。
//   (1) 目的＝道の先の「向かう先」（ステージごと）：坂の下の祭り（1）・参道の先の神社（2）・川辺のねぐらの大樹（3）・足場の塔（4）。ステージ5は stage5.js の灯台。
//       倒したセットの分だけ近づき、灯が足元から一つずつ増える（ステージ3はムクドリの群れが大きくなる）。形は箱と板、頂点の色だけ（絵 0 枚）。
//       ＋道の灯（docs/100 §6.6 の続き、docs/78 §58）：向かう先から主人公の側へ、道に沿って灯が並ぶ（提灯の綱・献灯・石灯籠・工事灯・誘導灯）。組を倒すほど灯の先頭が近づき、
//         戦いの画（カメラは見下ろし、遠景は画の外）の上の端に灯った列が入ってくる。灯は向かう先に近いほど明るい＝列の明るさの勾配が「あちら」を指す。向かう先と同じ形の中＝描画は 1 回
//   (2) 道程＝電柱の短冊（ステージ1）：形は stage1.js（街のバッチの中）。ここは倒したセットの数を mat.js の uTanz へ書くだけ（なめらかに増える）
//   (3) 相手の崩れ＝得物の割れ：相手ごとに own.uCrack（shade.js の USE_CRK）。体幹の崩し（R.state.enemy.posture、0〜1）が増えるほど、得物が先から握りへ裂けて開き、
//       裂け目が光り、縁が欠ける。崩しが入った瞬間は裂けた所から破片が飛ぶ（fx.js の F.shards）。崩れ切った（とどめが入る）間は裂けが一段開き、白熱して脈打ち、破片がこぼれ続ける。
//       相手が何人いても人物ごとに値を持つ（crack(C, posture, ready) を、多対一の側から人物ごとに呼べる）。前の相手（倒れた体）は最後の割れのまま
//   (4) 自分の体＝板の灯：主人公の板の裏の帯（chars.js の kind 8、own.uBoard）。傷（ui.js の視界の藍と同じ hp）で暗くなり、深手（35% 未満）では同じ鼓動の拍で明滅
//   墨の点（セットの切れ目だけ 2 秒）は画面の層（home.js・ui.css）。
//   呼び口：present.js の PR.update の終わりで update(rdt)。?nosigns で全部切る、?nofest で向かう先と道の灯だけ切る（比べる用）
import * as THREE from 'three';
import { U, GLSL_BEND, GLSL_SKY, GLSL_FOG, NOON, STAGE2, STAGE3, STAGE4, STAGE5 } from './mat.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ── 形の道具：x＝道の横、y＝上、z＝手前（+、主人公の側）。原点＝向かう先の足元。頂点の属性 aK＝(種類, 順, 繰り返し)、aB＝鳥の(位相, 半径, 高さ)
//   種類 0＝影絵（空の光に沈む）、1＝向かう先の灯（順＝灯る順 0〜1）、2＝道の灯（主人公の側へ間隔ごとに繰り返す。灯るかは向かう先からの距離で決まる）、3＝鳥（向かう先の上を回る。順＝現れる順）
function builder() {
  const pos = [], col = [], ak = [], ab = [], ix = [];
  const add = (p, c, k) => { pos.push(p[0], p[1], p[2]); col.push(c[0], c[1], c[2]); ak.push(k[0], k[1], k[2]); ab.push(k[3] || 0, k[4] || 0, k[5] || 0); };
  const quad = (a, b, c, d, cl, k = [0, 0, 0], cl2 = cl) => { const n = pos.length / 3; add(a, cl, k); add(b, cl, k); add(c, cl2, k); add(d, cl2, k); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const box = (x0, y0, z0, x1, y1, z1, cl, k = [0, 0, 0], top = true) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cl, k);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cl.map((v) => v * 0.8), k);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cl.map((v) => v * 0.88), k);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cl.map((v) => v * 0.88), k);
    if (top) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cl.map((v) => v * 1.05), k); };
  const S = [0.16, 0.17, 0.24];
  // 提灯（灯）：六角の胴を中ほどで膨らませた形（角の箱は遠目に平たい札に見えた）。面ごとの明るさ（頂点の色）で丸みを出し、上下は黒い枠の蓋。kind 1（向かう先、順 li）か 2（道、繰り返し）
  //   cap＝false は灯籠・工事灯（胴だけ、蓋は灯の色のまま）
  const lantern = (x, y, z, s, kind, li, rep, cap = true, N = 6) => { const R = [0.27, 0.4, 0.27], Y = [-0.5, 0, 0.5], k = [kind, li, rep], P = (j, a) => [x + Math.cos(a) * R[j] * s, y + Y[j] * s, z + Math.sin(a) * R[j] * s];
    for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, sh = 0.72 + 0.28 * Math.max(0, Math.cos((a0 + a1) / 2 - 1.9));
      for (let j = 0; j < 2; j++) quad(P(j, a0), P(j, a1), P(j + 1, a1), P(j + 1, a0), [sh * (j ? 0.97 : 0.9), 0, 0], k);
      if (cap) { const c = [x, y + 0.5 * s, z], d = [x, y - 0.5 * s, z]; quad(P(2, a0), P(2, a1), c, c, S, [0, 0, rep]); quad(P(0, a1), P(0, a0), d, d, S, [0, 0, rep]); } } };
  const rope = (a, b, sag, w, rep, n = 16) => { const P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * Math.sin(Math.PI * t), lerp(a[2], b[2], t)];
    for (let k = 0; k < n; k++) { const p0 = P(k / n), p1 = P((k + 1) / n); quad([p0[0], p0[1] - w, p0[2]], [p1[0], p1[1] - w, p1[2]], [p1[0], p1[1] + w, p1[2]], [p0[0], p0[1] + w, p0[2]], S, [0, 0, rep]); } return P; };
  const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aK', new THREE.Float32BufferAttribute(ak, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(ab, 3)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 400; return { g, tris: ix.length / 3 }; };   // 坂で曲げ、道の灯はずらして描くので、外れ判定は広く
  // 塊（樹冠など）：上下 4 段・N 方向の低い多面の楕円体。面ごとに上ほど明るく（箱の塊は遠目に段々の建物に見えた）
  const blob = (x, y, z, rx, ry, rz, cl, N = 7, seed = 0) => { const PH = [-0.5, -0.2, 0.2, 0.5].map((v) => v * Math.PI), P = (j, i) => { const a = (i / N) * Math.PI * 2 + seed, c = Math.cos(PH[j]), w = 1 + 0.18 * Math.sin(i * 2.7 + seed * 5 + j);
      return [x + Math.cos(a) * c * rx * w, y + Math.sin(PH[j]) * ry, z + Math.sin(a) * c * rz * w]; };
    for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const s = 0.78 + 0.16 * j; quad(P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i), cl.map((v) => v * s)); } };
  const scale = (s) => { for (let i = 0; i < pos.length; i++) pos[i] *= s; };   // 向かう先の形を足元（原点）から拡げる（道の灯を足す前に呼ぶ）
  // 流れ物（kind 4）：ng 組 × 1 組 m 個。組は同じ種（同じ揺れ）で、列（紙・花・火の粉＝流れる向きに並ぶ帯）か V 字の編隊（鳥）。止め絵でも向きが読める：
  //   紙・花・火の粉＝頭が広く明るく、尾（流れの後ろ＝手前）へ細く暗くなる彗星の形（長さ len、尾は少し上がる）。鳥＝く の字の翼、先頭が向かう先の側の V。
  //   cols＝色、w＝幅 m、X＝道の横の範囲 [内, 外]（両側）、Y＝高さ、V＝速さ m/秒（主人公に対して、向かう先へ）、kind＝1 紙・花 2 火の粉 3 鳥、gap＝組の中の間隔 m
  //   o（任意・火の粉）＝{ len:[短, 長] 粒ごとの長さ, gap:[狭, 広] 粒ごとの間隔, yaw/yawP：組・粒ごとの向きの散り（度、±）, arc：尾が重さで垂れる弧 }。o が無い流れ物は前と同じ形
  const flyer = (ng, m, cols, w, X, Y, V, kind = 1, len = 1.2, gap = 1.6, side = 0, o = null) => { if (o) return spark(ng, m, cols, w, X, Y, V, kind, side, o); for (let i = 0; i < ng; i++) { const sd = rnd1(i * 3.3 + 7.1), sx = side || (i % 2 ? 1 : -1), x = sx * (X[0] + (X[1] - X[0]) * rnd1(i * 1.7 + 2)), y = Y[0] + (Y[1] - Y[0]) * rnd1(i * 2.9 + 5), v = V[0] + (V[1] - V[0]) * rnd1(i * 4.1 + 1);
    const k = [4, sd, kind, x, y, v];
    for (let j = 0; j < m; j++) { const c = cols[(i + j) % cols.length], dim = c.map((q) => q * 0.35);
      if (kind === 3) { const row = Math.ceil(j / 2), side = j % 2 ? 1 : -1, ox = j ? side * row * w * 2.2 : 0, oz = row * w * 2.2, h = w * 0.45;   // V 字：先頭は向かう先の側（−z）
        quad([ox, -h * 0.5, oz], [ox + w, h * 0.7, oz + w * 0.3], [ox, 0, oz], [ox - w, h * 0.7, oz + w * 0.3], c, k); }
      else { const oz = j * gap + (rnd1(i * 7 + j) - 0.5) * gap * 0.4, oy = (rnd1(i * 5 + j * 3) - 0.5) * 0.3;
        quad([-w, oy, oz], [w, oy, oz], [w * 0.12, oy + len * 0.25, oz + len], [-w * 0.12, oy + len * 0.25, oz + len], c, k, dim); } } } };
  // 火の粉：組ごと・粒ごとに向きが散り（上から見た向きと上下の向き）、尾は弧を描いて垂れる。長さも間隔も粒ごとに違う（同じ角度の棒の列に読ませない）
  const spark = (ng, m, cols, w, X, Y, V, kind, side, o) => { const D = Math.PI / 180;
    for (let i = 0; i < ng; i++) { const sd = rnd1(i * 3.3 + 7.1), sx = side || (i % 2 ? 1 : -1), x = sx * (X[0] + (X[1] - X[0]) * rnd1(i * 1.7 + 2)), y = Y[0] + (Y[1] - Y[0]) * rnd1(i * 2.9 + 5), v = V[0] + (V[1] - V[0]) * rnd1(i * 4.1 + 1);
      const k = [4, sd, kind, x, y, v], gy = (rnd1(i * 6.1 + 3) - 0.5) * 2 * o.yaw * D; let oz = 0;
      for (let j = 0; j < m; j++) { const r = (q) => rnd1(i * 13.7 + j * 5.3 + q), c = cols[(i + j) % cols.length], dim = c.map((q) => q * 0.3), mid = c.map((q) => q * 0.62);
        const L = o.len[0] + (o.len[1] - o.len[0]) * r(1), th = gy + (r(2) - 0.5) * 2 * o.yawP * D, pt = (r(3) - 0.5) * 0.5, oy = (r(4) - 0.5) * 0.5, ww = w * (0.7 + 0.5 * r(5)), cs = Math.cos(th), sn = Math.sin(th);
        if (j) oz += o.gap[0] + (o.gap[1] - o.gap[0]) * r(6);
        const P = (u, t) => { const zz = t * L, yy = oy + L * (pt * t + o.arc * (0.9 * t - t * t)); return [u * cs + zz * sn, yy, oz - u * sn + zz * cs]; };   // t＝頭 0 → 尾 1、u＝幅
        const a0 = ww, a1 = ww * 0.5, a2 = ww * 0.1;
        quad(P(-a0, 0), P(a0, 0), P(a1, 0.5), P(-a1, 0.5), c, k, mid); quad(P(-a1, 0.5), P(a1, 0.5), P(a2, 1), P(-a2, 1), mid, k, dim); } } };
  return { quad, box, lantern, rope, blob, scale, flyer, done, S };
}
// 灯の順（向かう先の灯）：足元に近い物から 0 → 1
const order = (L) => { L.sort((p, q) => p.d - q.d); L.forEach((p, i) => { p.li = i / Math.max(1, L.length - 1) * 0.999; }); return L; };
const rnd1 = (k) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };

// ── ステージごとの「向かう先」と「道の灯」。D0→D1＝はじめ → 最後の組の後の距離（m、主人公から）、SP＝道の灯の間隔、x＝向かう先の道の横の位置、lamp・off＝灯った・まだの色 ──
const DEST = {
  // ステージ1：坂の下の祭り（櫓・紅白の幕・吊った提灯の綱・参道の提灯）。道の灯＝道を横切る提灯の綱（14m ごと、6 灯。綱は低め 5.1m＝戦いの見下ろしの画でも 20〜40m 先の綱が画の上の端に入る）
  1: { vh: 24, pathA: 82, D0: 270, D1: 95, SP: 14, x: 0, lamp: [3.4, 1.55, 0.55], off: [0.72, 0.70, 0.68], build(G) {
    const { box, quad, lantern, rope, S } = G, WOOD = [0.24, 0.20, 0.22], RED = [0.70, 0.10, 0.08], WHITE = [0.86, 0.85, 0.82], W = 4.2, Hd = 11.5, Hr = 19.5;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * W - 0.35, 0, sz * W - 0.35, sx * W + 0.35, Hr, sz * W + 0.35, WOOD);   // 櫓の脚
    box(-W - 0.6, Hd - 0.5, -W - 0.6, W + 0.6, Hd, W + 0.6, WOOD);                                                                       // 台
    for (let k = 0; k < 14; k++) { const x0 = -W - 0.6 + (2 * W + 1.2) * k / 14, x1 = -W - 0.6 + (2 * W + 1.2) * (k + 1) / 14; quad([x0, Hd - 3.0, W + 0.62], [x1, Hd - 3.0, W + 0.62], [x1, Hd - 0.5, W + 0.62], [x0, Hd - 0.5, W + 0.62], k % 2 ? WHITE : RED); }   // 紅白の幕
    for (const sx of [-1, 1]) for (let k = 0; k < 14; k++) { const z0 = -W - 0.6 + (2 * W + 1.2) * k / 14, z1 = -W - 0.6 + (2 * W + 1.2) * (k + 1) / 14, x = sx * (W + 0.62);
      if (sx < 0) quad([x, Hd - 3.0, z0], [x, Hd - 3.0, z1], [x, Hd - 0.5, z1], [x, Hd - 0.5, z0], k % 2 ? WHITE : RED); else quad([x, Hd - 3.0, z1], [x, Hd - 3.0, z0], [x, Hd - 0.5, z0], [x, Hd - 0.5, z1], k % 2 ? WHITE : RED); }
    box(-W - 0.4, Hd + 1.6, -W - 0.4, W + 0.4, Hd + 2.0, W + 0.4, WOOD, [0, 0, 0], false);                                              // 手すり
    { const E = W + 2.2, y0 = Hr, y1 = Hr + 4.2, R0 = [0.14, 0.13, 0.20];                                                               // 屋根
      quad([-E, y0, E], [E, y0, E], [0, y1, 0], [0, y1, 0], R0); quad([E, y0, -E], [-E, y0, -E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.8));
      quad([-E, y0, -E], [-E, y0, E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.9)); quad([E, y0, E], [E, y0, -E], [0, y1, 0], [0, y1, 0], R0.map((v) => v * 0.9));
      box(-0.25, y1 - 0.2, -0.25, 0.25, y1 + 2.6, 0.25, S); }
    const lan = [];
    for (const [ex, ez] of [[-17, 6], [17, 6], [-15, 26], [15, 26], [-9, 44], [9, 44]]) { const P = rope([0, Hr + 1.0, 0], [ex, 5.5, ez], 2.2, 0.07, 0, 24);   // 櫓の頂から垂れる提灯の綱
      for (let k = 1; k <= 9; k++) { const p = P(k / 10); lan.push({ x: p[0], y: p[1] - 0.75, z: p[2], s: 1.15, d: Math.hypot(p[0], p[2]) }); } }
    for (const sx of [-1, 1]) for (let z = 9; z <= 76; z += 5.6) { const x = sx * 6.8; box(x - 0.12, 0, z - 0.12, x + 0.12, 5.2, z + 0.12, S); lan.push({ x, y: 4.4, z, s: 1.3, d: z + 3 }); }   // 参道の提灯の列
    for (const L of order(lan)) lantern(L.x, L.y, L.z, L.s, 1, L.li, 0); },
    path(G, z) { const P = G.rope([-7.3, 5.1, z], [7.3, 5.1, z], 0.7, 0.035, 1, 10); for (let k = 1; k <= 6; k++) { const p = P(k / 7); G.lantern(p[0], p[1] - 0.6, p[2], 0.75, 2, 0, 1); } } },
  // ステージ2：参道の先の神社（大鳥居・石段の台・社殿・献灯の列・夜店の灯）。道の灯＝道の両脇の献灯（竿の上の提灯、10m ごと）
  2: { vh: 25, pathA: 124, D0: 300, D1: 115, SP: 10, x: 0, sc: 1.35, lampFog: 0.12, lamp: [3.6, 1.2, 0.45], off: [0.62, 0.55, 0.52], build(G) {
    const { box, quad, lantern, S } = G, VER = [0.74, 0.14, 0.07], BLK = [0.10, 0.09, 0.12], STONE = [0.42, 0.42, 0.46], WOOD = [0.20, 0.15, 0.16], ROOF = [0.12, 0.12, 0.17];
    { const z = 42; for (const sx of [-1, 1]) box(sx * 5.6 - 0.55, 0, z - 0.55, sx * 5.6 + 0.55, 13.2, z + 0.55, VER);                   // 大鳥居（柱・貫・島木・笠木・額束）
      box(-6.9, 10.2, z - 0.4, 6.9, 11.0, z + 0.4, VER); box(-8.6, 12.6, z - 0.6, 8.6, 13.5, z + 0.6, VER); box(-9.2, 13.5, z - 0.7, 9.2, 14.3, z + 0.7, BLK); box(-0.45, 11.0, z - 0.3, 0.45, 12.6, z + 0.3, BLK); }
    for (let k = 0; k < 6; k++) box(-6 - k * 0.2, k * 0.55, -14 - k * 0.6, 6 + k * 0.2, (k + 1) * 0.55, 18 - k * 1.5, STONE.map((v) => v * (1 - k * 0.04)));   // 石段の台
    box(-10, 3.3, -12, 10, 10, 6, WOOD);                                                                                                 // 社殿
    { const y0 = 9.6, y1 = 18.5, E = 15, F = 12; quad([-E, y0, F], [E, y0, F], [5, y1, -3], [-5, y1, -3], ROOF); quad([E, y0, -F - 6], [-E, y0, -F - 6], [-5, y1, -3], [5, y1, -3], ROOF.map((v) => v * 0.8));
      quad([-E, y0, -F - 6], [-E, y0, F], [-5, y1, -3], [-5, y1, -3], ROOF.map((v) => v * 0.9)); quad([E, y0, F], [E, y0, -F - 6], [5, y1, -3], [5, y1, -3], ROOF.map((v) => v * 0.9)); box(-5.4, y1 - 0.2, -3.6, 5.4, y1 + 0.5, -2.4, BLK); }
    const lan = [];
    for (const sx of [-1, 1]) { lan.push({ x: sx * 4.5, y: 7.6, z: 7, s: 1.6, d: 0 }); for (let z = 48; z <= 120; z += 6) { box(sx * 6.4 - 0.1, 0, z - 0.1, sx * 6.4 + 0.1, 2.0, z + 0.1, S); lan.push({ x: sx * 6.4, y: 2.5, z, s: 0.9, d: z }); }
      for (let z = 16; z <= 36; z += 2.6) lan.push({ x: sx * 9.2, y: 2.6, z, s: 0.7, d: z * 0.6 }); }                                       // 夜店の灯
    for (const L of order(lan)) lantern(L.x, L.y, L.z, L.s, 1, L.li, 0); },
    path(G, z) { for (const sx of [-1, 1]) { const x = sx * 5.15; G.box(x - 0.07, 0, z - 0.07, x + 0.07, 2.75, z + 0.07, G.S, [0, 0, 1]); G.lantern(x, 3.35, z, 1.15, 2, 0, 1); } } },   // 逆光で沈まないよう、灯の列を主に（大きく・高く・霞を薄く＝収束する二本の灯の線が向かう先を指す）
  // ステージ3：川辺のねぐらの大樹（暗い樹冠・根元の石灯籠・上を回るムクドリ＝組を倒すほど群れが大きくなる）。道の灯＝土手の石灯籠（12m ごと）
  3: { vh: 30, pathA: 36, D0: 300, D1: 110, SP: 12, x: -10, lamp: [3.0, 1.7, 0.75], off: [0.45, 0.44, 0.46], build(G) {
    const { box, lantern, blob, quad } = G, TR = [0.13, 0.11, 0.13], LF = [0.08, 0.11, 0.12], STONE = [0.38, 0.38, 0.42];
    quad([-2.2, 0, 0], [2.2, 0, 0], [1.1, 15, 0], [-1.1, 15, 0], TR); quad([0, 0, -2.2], [0, 0, 2.2], [0, 15, 1.1], [0, 15, -1.1], TR);   // 幹（根元で広がる）
    for (const [x0, y0, x1, y1] of [[-0.5, 9, -9, 15], [0.5, 10.5, 10, 17], [0, 13, -4, 21], [0, 13, 5, 22]]) quad([x0 - 0.5, y0, 0], [x0 + 0.5, y0, 0], [x1 + 0.25, y1, 0], [x1 - 0.25, y1, 0], TR);   // 枝
    for (let k = 0; k < 15; k++) { const a = k / 15 * Math.PI * 2, rr = 6 + 7 * rnd1(k), y = 16 + 8 * rnd1(k + 3), sz = 5 + 3.5 * rnd1(k + 7);   // 樹冠：丸い塊を重ねて、横に広い傘の形
      blob(Math.cos(a) * rr * 1.25, y, Math.sin(a) * rr * 0.6, sz * 1.2, sz * 0.75, sz, LF.map((v) => v * (0.85 + 0.3 * rnd1(k + 9))), 7, k); }
    blob(0, 25, 0, 10, 5, 7, LF, 8, 3);
    const lan = []; for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { const x = sx * 3.4, z = 8 + k * 7; box(x - 0.5, 0, z - 0.5, x + 0.5, 1.3, z + 0.5, STONE); box(x - 0.7, 2.2, z - 0.7, x + 0.7, 2.6, z + 0.7, STONE); lan.push({ x, y: 1.75, z, s: 0.9, d: z }); }
    for (const L of order(lan)) lantern(L.x, L.y, L.z, L.s, 1, L.li, 0, false);
    for (let i = 0; i < 120; i++) { const w = 0.34, k = [3, i / 120, 0, rnd1(i + 31) * 6.283, 6 + 14 * rnd1(i + 57), 31 + 10 * rnd1(i + 83)];   // ムクドリ 120 羽（板。位置は時計で回す）
      G.quad([-w, 0, 0], [w, 0, 0], [w, w * 0.5, 0], [-w, w * 0.5, 0], [0.05, 0.05, 0.08], k); } },
    path(G, z) { const ST = [0.36, 0.36, 0.4]; for (const sx of [-1, 1]) { const x = sx * 5.2; G.box(x - 0.22, 0, z - 0.22, x + 0.22, 0.75, z + 0.22, ST, [0, 0, 1]); G.box(x - 0.32, 1.12, z - 0.32, x + 0.32, 1.3, z + 0.32, ST, [0, 0, 1]); G.lantern(x, 0.94, z, 0.6, 2, 0, 1, false, 4); } } },
  // ステージ4：足場に囲まれた塔（ボスの舞台＝最上段）とタワークレーン。工事灯が下から最上段へ一段ずつ灯る。道の灯＝道の両脇の工事灯（停電の街で残る灯。9m ごと、ずれて明滅）
  4: { vh: 62, pathA: 30, D0: 320, D1: 130, SP: 9, x: 6, lamp: [3.6, 2.0, 0.5], off: [0.30, 0.28, 0.26], blink: 1, build(G) {
    const { box, quad, lantern } = G, B0 = [0.10, 0.10, 0.13], PIPE = [0.30, 0.31, 0.36], CR = [0.50, 0.40, 0.14];
    box(-9, 0, -9, 9, 58, 9, B0);
    for (let y = 3.5; y <= 56; y += 3.5) box(-9.8, y - 0.12, 9.4, 9.8, y + 0.12, 9.7, PIPE, [0, 0, 0], false);                              // 足場の横の管
    for (let x = -9.6; x <= 9.7; x += 3.2) box(x - 0.1, 0, 9.4, x + 0.1, 57, 9.7, PIPE, [0, 0, 0], false);                                // 縦の管
    box(13, 0, -1, 14.4, 76, 0.4, CR); box(-22, 73, -0.9, 44, 74.6, 0.3, CR); box(-22, 70.5, -1.6, -16, 73, 1.0, B0); quad([13, 76, -0.3], [14.4, 76, -0.3], [13.7, 82, -0.3], [13.7, 82, -0.3], CR);   // クレーン
    const lan = []; for (let y = 3.5; y <= 56; y += 3.5) for (const x of [-9.6, 9.6]) lan.push({ x, y: y + 0.6, z: 9.9, s: 0.75, d: y });
    lan.push({ x: 0, y: 59, z: 0, s: 1.6, d: 99 });                                                                                     // 最上段の灯（最後に灯る）
    for (const L of order(lan)) lantern(L.x, L.y, L.z, L.s, 1, L.li, 0, false); },
    path(G, z) { for (const sx of [-1, 1]) { const x = sx * 5.2; G.box(x - 0.05, 0, z - 0.05, x + 0.05, 1.0, z + 0.05, [0.5, 0.42, 0.12], [0, 0, 1]); G.lantern(x, 1.2, z, 0.42, 2, 0, 1, false, 4); } } },
  // ステージ5：灯台は stage5.js（道の先に常に見え、近づく）。ここは道の灯だけ＝波返しの壁の上の誘導灯（灯台の側から灯る）。距離は stage5.js の S5.dist から
  5: { vh: 30, pathA: 36, D0: 248, D1: 40, SP: 12, x: 9, lamp: [1.6, 3.2, 2.4], off: [0.30, 0.32, 0.34], build() {},
    path(G, z) { for (const sx of [-1, 1]) G.lantern(sx * 6.15, 1.36, z, 0.5, 2, 0, 1, false, 4); } },
};
// 流れ物：戦いの見下ろしの画の中で「あちらへ」を出す（向かう先そのものは画の外）。主人公のまわり（道の脇、人物に掛からない |x|≥2.6m）から向かう先へ流れ続ける
const FLOW = {
  1: (G) => G.flyer(14, 4, [[1.0, 0.2, 0.14], [1.0, 0.82, 0.18], [0.2, 0.55, 1.0], [1.0, 0.98, 0.94], [0.3, 0.9, 0.45]], 0.16, [2.8, 7.5], [1.4, 4], [5, 8], 1, 1.4, 1.7),   // 祭りの紙吹雪の帯
  2: (G) => G.flyer(14, 4, [[0.95, 0.3, 0.56], [1.0, 0.46, 0.68], [0.88, 0.22, 0.48]], 0.15, [2.8, 7.5], [1.2, 3.6], [4, 7], 1, 1.1, 1.5),                        // 花びらの帯（桃色＝夕方の路面の茶から分ける）
  3: (G) => G.flyer(7, 5, [[0.55, 0.42, 0.5]], 0.6, [3, 9], [3, 6.5], [12, 16], 3),                                                                            // ねぐらへ帰るムクドリの編隊（夕日に照る腹）
  4: (G) => (new URLSearchParams(globalThis.location?.search || '').get('s4spark') === '0' ? G.flyer(14, 4, [[1.0, 0.42, 0.1], [1.0, 0.58, 0.18]], 0.11, [3.6, 5.6], [1.5, 3.0], [4, 8], 2, 1.7, 1.5, -1) : G.flyer(8, 4, [[1.0, 0.42, 0.1], [1.0, 0.58, 0.18], [1.0, 0.74, 0.32]], 0.075, [3.6, 5.6], [1.5, 3.0], [4, 8], 2, 0, 0, -1, { len: [0.4, 0.8], gap: [1.2, 2.6], yaw: 25, yawP: 25, arc: 0.5 })),   // 工事の火の粉（舞って落ちる粒。?spark=0＝前の同じ角度の筋。?spark=0 は spark2.js の火花の旗）
  5: (G) => G.flyer(5, 5, [[0.92, 0.94, 0.98]], 0.62, [4, 11], [3, 7], [8, 11], 3),                                                                           // 灯台へ向かう鷗の編隊
};
function destMat(def) {
  return new THREE.ShaderMaterial({
    uniforms: Object.assign({}, U, { uFest: { value: 0 }, uFestK: { value: 0.5 }, uScroll: { value: 0 }, uReach: { value: 0 }, uPathA: { value: 0 }, uPathB: { value: 999 }, uLampC: { value: new THREE.Color(...def.lamp) }, uOffC: { value: new THREE.Color(...def.off) }, uBlink: { value: def.blink ? 1 : 0 }, uHeroD: { value: 200 }, uLampFog: { value: def.lampFog !== undefined ? def.lampFog : 0.4 } }),
    vertexColors: true, side: THREE.DoubleSide,
    vertexShader: `${GLSL_BEND}
attribute vec3 aK, aB; uniform float uScroll, uPathA, uPathB, uFest, uTime, uHeroD; varying vec3 vW, vC, vK; varying float vZ, vA;
void main(){ vC = color; vK = aK; vec3 p = position; vA = 1.; float kc = 99.;
  if (aK.x > 3.5) {   // 流れ物（紙吹雪・花びら・鳥・火の粉）：主人公のまわりから向かう先へ流れ続ける（戦いの見下ろしの画の中に「あちらへ」を出す）。aK.y＝種、aB＝(横, 高さ, 速さ m/秒)
    float sd = aK.y, L = 64., ph = fract(sd*7.31 + uTime*aB.z/L), a = uTime*(2. + 3.*fract(sd*5.7)) + sd*40.;
    vec3 c = vec3(aB.x + 1.2*sin(uTime*.8 + sd*17.), aB.y + .5*sin(uTime*1.3 + sd*23.), uHeroD + 14. - ph*L);
    if (aK.z > 2.5) { float fl = .5 + .5*sin(uTime*11. + sd*60. + p.z*3.); p = c + vec3(p.x, p.y*fl*2. - .05, p.z); }   // 鳥：く の字の翼（羽ばたきで開閉）
    else p = c + vec3(p.x*(.75 + .25*cos(a)), p.y + .12*sin(a + p.z), p.z);   // 紙・花びら・火の粉：向きを保った彗星の形で、幅だけ舞う（ひらめく）
    vA = smoothstep(0., .08, ph)*(1. - smoothstep(.8, 1., ph)); kc = length((modelMatrix*vec4(c, 1.)).xyz - cameraPosition); }   // 近さは組の中心で測る（頂点ごとだと帯の途中で三角形が伸びる）
  else { if (aK.z > .5) p.z -= uScroll;                                                     // 道の灯：世界に止まって見える（間隔ごとに一つずらして繰り返す）
  if (aK.x > 2.5) { float a = uTime*(.35 + .25*fract(aB.x*3.1)) + aB.x, r = aB.y*(1. + .25*sin(uTime*.7 + aB.x*2.)); vec3 c = vec3(cos(a)*r, aB.z + 2.5*sin(a*2. + aB.x) + 1.5*sin(uTime*.9 + aB.y), sin(a)*r*.6);
    float fl = .5 + .5*sin(uTime*14. + aB.x*9.); p = c + vec3(p.x*cos(a), p.y*fl*2. - .1, p.x*sin(a)); if (aK.y > uFest) p = vec3(0., -60., 0.); } }   // 鳥：時計で回る。まだ来ていない鳥は地の下
  vZ = p.z; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(bendW(w.xyz), 1.0);
  if (aK.x < 3.5 && aK.z > .5 && (p.z < uPathA || p.z > uPathB)) gl_Position = vec4(2., 2., 2., 1.);
  if (aK.x > 3.5 && (vA < .02 || kc < (aK.z > 2.5 ? 10. : 11.))) gl_Position = vec4(2., 2., 2., 1.); }`,   // カメラの 5m より近い流れ物は描かない（大きな粒が画を塞がない）
    fragmentShader: /* glsl */`
uniform vec3 uSunCol, uSkyCol, uWarmCol, uLampC, uOffC; uniform float uDbg, uFest, uFestK, uTime, uReach, uBlink, uLampFog; varying vec3 vW, vC, vK; varying float vZ, vA;
${GLSL_SKY}
${GLSL_FOG}
void main(){
  vec3 col = vC * (uSkyCol * 0.95 + uWarmCol * 0.4 + uSunCol * 0.18); float em = 0.0, lamp = 0.;   // 影絵：空の光に沈む（遠景の板と同じ考え）
  if (vK.x > .5 && vK.x < 2.5) { lamp = 1.;
    float on = vK.x < 1.5 ? smoothstep(0.0, 0.03, uFest - vK.y) : mix(.4, 1., smoothstep(0., 6., uReach - vZ)), fl = 0.92 + 0.08 * sin(uTime * 3.1 + vK.y * 61.0 + vZ * 1.7);
    if (uBlink > .5) fl *= .3 + .7*step(.45, fract(uTime*.9 + vZ*.037 + vK.y*7.));              // 工事灯は明滅（列の灯がずれて点く）
    float near = vK.x > 1.5 ? mix(1.15, .55, clamp(vZ/max(uReach, 1.), 0., 1.)) : 1.;           // 道の灯：向かう先に近いほど明るい（明るさの勾配が「あちら」を指す）
    if (vK.x > 1.5) near *= 1. + 1.4*on*smoothstep(.82, 1., fract(vZ/26. + uTime*1.1));          // 灯の波：灯った列を、手前から向かう先へ光が順に走る（秒 29m。止め絵でも列の一つ二つが強い）
    col = mix(uOffC * (uSkyCol * 0.8 + uWarmCol * 0.5), uLampC * fl * near, on) * mix(vC.r, 1., .35*on); em = on; }   // 胴の面ごとの明るさ（丸み）。灯るほど内から均される
  if (vK.x > 3.5) { col = vK.z > 1.5 && vK.z < 2.5 ? vC*3.2 : vK.z > 2.5 ? vC*(uSkyCol*.6 + uWarmCol*.6 + uSunCol*.6 + .25) : vC*(1.25 + .35*uSunCol); lamp = 1.; em = vK.z < 2.5 ? 1. : 0.; }   // 流れ物：紙・花びらは自ら明るい色（背景から分ける）、火の粉は光る、鳥は空の光
  vec3 f = applyFog(col, vW); col = mix(col, f, lamp > .5 ? uFestK * uLampFog : uFestK);
  if (uDbg > 0.5) { gl_FragColor = vec4(0.0, clamp(length(vW - cameraPosition) / 400.0, 0.0, 1.0), em, 0.0); return; }
  gl_FragColor = vec4(col, 0.0);
}`,
  });
}

export function makeSigns(o) {
  const { R, hero, getEnemy, ride, fx } = o, Q = R.query || new URLSearchParams(location.search), OFF = Q.has('nosigns') || (Q.get('tworld') === '1' && Q.get('eye') === '1');   /* ?eye=1（飆の専用の世界、docs/173）：本編の道の灯・祭りの印は出さない */
  const SN = NOON ? 1 : STAGE2 ? 2 : STAGE3 ? 3 : STAGE4 ? 4 : STAGE5 ? 5 : 0, DEF = DEST[SN];
  const st = { done: 0, of: 11, fest: 0, festD: 330, reach: 0, tanz: 0, crack: new Map(), stat: {}, stage: SN };
  // 倒したセットの数：duel:start（その組の番号）と set:clear（その組＋1）で決める。タイトル・やり直しでは R.state から読み直す
  if (R.bus) {
    R.bus.on('duel:start', (d) => { if (d && Number.isFinite(+d.set)) st.done = +d.set; });
    R.bus.on('set:clear', (d) => { if (d && Number.isFinite(+d.set)) { st.done = +d.set + 1; if (d.of) st.of = +d.of; } });
    R.bus.on('title', () => { st.done = 0; });
  }
  // (1) 向かう先と道の灯（1 つの形・描画 1 回）
  let fest = null;
  const DJ = Q.has('dojo') && !(Q.get('dojobg') === '0');   // 修練の場（docs/118 §7）：向かう先は無い（高架の下の稽古場。?dojobg=0 で前の街と祭り）
  if (DEF && !OFF && !Q.has('nofest') && !DJ) { const G = builder(); DEF.build(G); if (DEF.sc) G.scale(DEF.sc); const D0 = G.done(), t0 = D0.tris, v0 = D0.g.attributes.position.count, PA = DEF.pathA, K = Math.ceil((DEF.D0 + 12 - PA) / DEF.SP) + 2;   // 道の灯は向かう先の足元（PA）からカメラの少し先までに要る数だけ
    for (let k = 0; k < K; k++) DEF.path(G, PA + k * DEF.SP); const t1 = G.done().tris; if (FLOW[SN] && !Q.has("noflow")) FLOW[SN](G);   // ?noflow で流れ物だけ切る
    const F = G.done();
    if (DEF.x) { const P = F.g.attributes.position, B = F.g.attributes.aB, K4 = F.g.attributes.aK; for (let i = v0; i < P.count; i++) { if (K4.getX(i) > 3.5) B.setX(i, B.getX(i) - DEF.x); else P.setX(i, P.getX(i) - DEF.x); } }   // 道の灯と流れ物は道（x＝0）に対して置く。向かう先だけが横（DEF.x）にずれる（S3〜S5 で道の灯が路面の上に立ち、流れ物が人物に掛かっていた：docs/78 §61）
    fest = new THREE.Mesh(F.g, destMat(DEF)); fest.frustumCulled = false; fest.renderOrder = 1; (ride.parent || ride).add(fest); st.stat.fest = { stage: SN, tris: F.tris, dest: t0, path: t1 - t0, flow: F.tris - t1, K }; }
  const _p = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3();
  // (3) 割れ：人物ごと。posture 0〜1、ready＝崩れ切った（とどめが入る）
  // 崩れの姿勢（体で運ぶ：細い得物だけでは中段の崩れが遊ぶ距離で読めない）。chars.js が毎コマ、ばねを通した後の姿勢 P に足す。
  //   崩れ k ほど：構えが下がる（両手・得物の先が落ちる）、胸と頭が前へ落ちる、膝が沈む、肩で息をする（速く深く）、踏ん張りがぐらつく（腰の横揺れ・傾き、k² で効く）。
  //   予兆と打ち（rv_*_t／_s：溜め・大振り）と倒れ（k_*）・登場の間は 0.07 秒で外す＝読みの問いの形は変えない。とどめが入る間（g）は、さらに深く沈み得物の先が路面へ垂れる
  const PREDICT = /^rv_.*_[ts][A-Z]*$|^k_|^intro$/;
  const poseMod = (C, c) => (P, dt) => { if (!(dt >= 0)) return; const bad = PREDICT.test(C.animRaw || C.anim || ''); c.pw += ((bad ? 0 : 1) - c.pw) * (1 - Math.exp(-dt * (bad ? 14 : 2.5)));
    const k = sm(c.v) * c.pw, g = c.g * c.pw; if (k < 0.01) return;
    c.ph += dt * Math.PI * 2 * (0.5 + 0.85 * k); const br = Math.sin(c.ph), w1 = Math.sin(c.ph * 0.41 + 1.3) + 0.5 * Math.sin(c.ph * 0.17), k2 = k * k;
    const dn = 0.3 * k + 0.12 * g;
    P.rh[1] -= dn - 0.04 * k * br; P.lh[1] -= dn - 0.04 * k * br; P.rh[2] -= 0.08 * k; P.lh[2] -= 0.08 * k; P.rh[0] *= 1 - 0.25 * k; P.lh[0] *= 1 - 0.25 * k;
    P.sw[1] -= 1.2 * k + 0.9 * g; { const l = Math.hypot(P.sw[0], P.sw[1], P.sw[2]) || 1; P.sw[0] /= l; P.sw[1] /= l; P.sw[2] /= l; }
    P.cr[1] += 0.4 * k + 0.3 * g - 0.09 * k * br; P.hd[1] += 0.25 * k + 0.2 * g - 0.05 * k * br;
    P.hp[1] -= 0.09 * k + 0.08 * g - 0.02 * k * br; P.kn += 0.3 * k + 0.2 * g;
    P.hp[0] += 0.06 * k2 * w1; P.hr[2] += 0.12 * k2 * w1; P.cr[2] -= 0.05 * k2 * w1;
    // 猫足（両手に短い刃を開く構え）：上の重ね方では 0 と 0.5 が見分けられなかった（docs/78 §60）。腰をさらに落とし、頭を下げ、
    //   左の刃を持つ手が崩れとともに腰の脇へ垂れて戻らない（崩れの最大 vmax で決まる＝息を継いでも上がらない）。予兆と打ちの間は pw で外す（問いの形は同じ）
    if (c.neko) { const kd = clamp((c.vmax - 0.12) / 0.3, 0, 1), d = kd * kd * (3 - 2 * kd) * c.pw;
      P.lh[0] = lerp(P.lh[0], 0.4, d); P.lh[1] = lerp(P.lh[1], 0.28 + 0.03 * br * k, d); P.lh[2] = lerp(P.lh[2], -0.02, d); P.le[1] = lerp(P.le[1], 0.4, d);
      P.hp[1] -= 0.13 * k + 0.06 * d; P.kn += 0.25 * k + 0.1 * d; P.cr[1] += 0.3 * k + 0.12 * d; P.hd[1] += 0.45 * k + 0.15 * d; P.hr[2] += 0.1 * d; P.cr[2] += 0.12 * d; } };
  const crack = (C, posture, ready) => { if (!C || !C.own || !C.own.uCrack) return; let c = st.crack.get(C); if (!c) { c = { v: 0, g: 0, pw: 1, ph: 0, vmax: 0, snap: false }; st.crack.set(C, c); if (!C.isHero) C.poseMod = poseMod(C, c); } c.want = clamp(posture, 0, 1); c.ready = !!ready; c.seen = R.time.real; const an = C.animRaw || ''; if (/^rv_/.test(an)) c.neko = /^rv_nek_/.test(an); };
  // 破片：崩しが入った瞬間（崩れが一度に 0.025 以上増えた）に、裂けた所から。崩れ切った間は少しずつこぼれ続ける
  const shards = (C, c, n) => { if (!fx || !fx.shards || !C.grip || !C.tip || !C.root || !C.root.visible) return; C.grip(_a); C.tip(_b); fx.shards(_a, _b, clamp(1 - (0.14 + 0.72 * c.v), 0.1, 0.95), n, 1, C);   /* C＝欠片の色を得物の地の色から取る（docs/121 B-11） */ st.stat.shards = (st.stat.shards || 0) + n; };
  // 欠片の音（docs/122 §9.13）：崩しが入った瞬間と猫足の刃先の折れだけ（こぼれ続ける間・とどめで砕ける時は鳴らさない＝とどめの音を食わない）。光らない欠片の時だけ（?sk=kakera の白熱の粒には付けない）
  const kakeraSnd = (C, n) => { if (!R.bus || !fx || fx.kakera === false || !C.root || !C.root.visible) return; try { R.bus.emit('kakera', { C, n }); } catch (er) { /* 無音でも進む */ } };
  const tickCrack = (rdt) => { for (const [C, c] of st.crack) { if (C.disposed) { st.crack.delete(C); continue; }
    if (c.want === undefined) continue;
    const jump = c.want - (c.last === undefined ? c.want : c.last); c.last = c.want;
    if (jump > 0.025 && c.want > 0.12) { const n = Math.round(clamp(6 + jump * 70, 6, 16)); shards(C, c, n); kakeraSnd(C, n); }
    c.v += (c.want - c.v) * (c.want > c.v ? 1 - Math.exp(-rdt * 14) : 1 - Math.exp(-rdt * (c.fade ? 7 : 1.5)));   // 入る時は速く（弾きの瞬間に裂けが走る）、戻る時（息を継ぐ）はゆっくり閉じる
    c.g += ((c.ready ? 1 : c.want > 0.86 ? 0.35 : 0) - c.g) * (1 - Math.exp(-rdt * 10));
    if (!c.fade) c.vmax = Math.max(c.vmax || 0, c.v);
    if (c.neko && !c.snap && c.v / 0.95 > 0.44) { c.snap = true; shards(C, c, 16); kakeraSnd(C, 16); }   // 猫足：短い刃の先が折れて飛ぶ（shade.js の折れ。一度折れたら戻らない）
    if (c.ready) { c.drip = (c.drip || 0) + rdt * 2.2; if (c.drip >= 1) { c.drip -= 1; shards(C, c, 1); } } else c.drip = 0;
    C.own.uCrack.value.set(clamp(c.v / 0.95, 0, 1) * (c.v > 0.015 ? 1 : 0), c.g, (c.snap ? -1 : 1) * (R.time.real + 1)); } };   // z の符号＝先が折れた（shade.js）
  const S0 = { done: -1, e: null, reset: false };
  if (R.bus) R.bus.on('duel:start', () => { S0.reset = true; });   // 新しい相手・やり直し：割れは 0 から
  const update = (rdt) => {
    if (OFF) return; rdt = rdt || 1 / 60;
    const S = R.combat && R.combat.sim ? R.combat.sim() : null, rs = R.state || {};
    if (S0.done < 0 && Number.isFinite(rs.set)) st.done = rs.set | 0; S0.done = 0;
    if (Number.isFinite(rs.sets) && rs.sets > 0) st.of = rs.sets;
    const p = clamp(st.done / Math.max(1, st.of), 0, 1);
    // (2) 短冊：倒した数へなじむ（風の強さの 2.5 秒と同じくらい）
    st.tanz += (st.done - st.tanz) * (1 - Math.exp(-rdt / 0.9)); if (Math.abs(st.done - st.tanz) < 0.002) st.tanz = st.done; U.uTanz.value = st.tanz;
    st.prog = st.fest;
    // (1) 向かう先：道の先（主人公の前）に。近づく・灯が増える・道の灯の先頭が来るのは、倒した後の間になじむ
    if (fest) { st.fest += (p - st.fest) * (1 - Math.exp(-rdt / 1.4)); let D = lerp(DEF.D0, DEF.D1, st.fest);
      if (SN === 5 && R.s5 && Number.isFinite(R.s5.dist)) D = Math.max(20, R.s5.dist - 16);   // 灯台（stage5.js）の距離に合わせる
      hero.root.getWorldPosition(_p); const fz = _p.z - D; fest.position.set(DEF.x, 0, fz); fest.updateMatrixWorld();
      const u = fest.material.uniforms; u.uFest.value = 0.08 + 0.92 * st.fest;   // はじめから足元の灯だけは見える（何かが先にある）
      u.uFestK.value = lerp(0.62, 0.32, sm(st.fest)); st.festD = D; u.uHeroD.value = D;
      // 道の灯：世界に止まって見えるよう、向かう先の z を間隔で割った余りだけずらす。灯の先頭（向かう先からの距離）は、はじめは向かう先の足元、5 組で主人公の 30m 先、7 組で主人公を越える
      u.uScroll.value = ((fz % DEF.SP) + DEF.SP) % DEF.SP; u.uPathA.value = DEF.pathA; u.uPathB.value = (R.gfx && R.gfx.camera ? R.gfx.camera.getWorldPosition(_b).z - fz : D + 6) - 9;   // カメラの 9m 先より手前の灯は描かない（綱がカメラの前を横切って画を塞いだ）
      st.reach = Math.min(D + 30, lerp(SN === 5 ? 20 : 50, 150, sm(st.fest / 0.5)) + 40 * sm((st.fest - 0.5) / 0.5)); u.uReach.value = st.reach; }
    // (3) 今の相手の割れ
    const e = getEnemy && getEnemy(), en = rs.enemy;
    if (e && (e !== S0.e || S0.reset)) { S0.e = e; S0.reset = false; const c = st.crack.get(e); if (c) { c.v = 0; c.g = 0; c.want = 0; c.last = 0; c.vmax = 0; c.snap = false; } }
    if (st.force && e) crack(e, st.force[0], st.force[1]);   // 確かめ用（tools/signs_shot.js の CRACK=）
    else if (e && S && en && !['arrive', 'title'].includes(en.st)) crack(e, en.posture, en.st === 'broken');
    else if (e && S && en && en.st === 'arrive') crack(e, 0, false);
    if (e && S && (S.mode === 'falling' || S.mode === 'victory')) { const c = st.crack.get(e);   // とどめが入った：割れた得物が砕ける（破片を一度に多く）、裂け目の光は 0.4 秒で消える
      if (c && !c.shattered && c.v > 0.3) { c.shattered = true; shards(e, c, 18); } if (c) { c.want = 0; c.ready = false; c.fade = true; } }
    else { const c = e && st.crack.get(e); if (c) { c.shattered = false; c.fade = false; } }
    tickCrack(rdt);
    // (4) 板の灯：hp 1＝灯る（0.55）、傷ほど暗く。深手（35% 未満）は拍で明滅（ui.js の視界の藍と同じ値）
    if (hero && hero.own && hero.own.uBoard) { const v = R.ui && R.ui.vital, hp = v ? v.hp : 1, on = v ? v.on : false, pulse = v ? v.pulse : 0, k = v ? v.kick : 0;
      const glow = st.forceHp != null ? 0.12 + 0.5 * sm((st.forceHp - 0.2) / 0.8) : on ? 0.12 + 0.5 * sm((hp - 0.2) / 0.8) + 1.6 * pulse : 0.45, dim = on ? sm((0.8 - hp) / 0.6) * 0.85 * (1 - 1.3 * pulse) + 0.5 * k : 0;
      hero.own.uBoard.value.set(Math.max(0, glow), clamp(dim, 0, 1)); }
  };
  // 見晴らす画（カメラの担当へ、docs/78 §59.4）：向かう先の足元の世界の位置・高さ（m）・主人公からの距離。カメラはここへ向けると向かう先が画の上の三分の一に入る
  const view = () => { if (!fest) return null; const w = fest.getWorldPosition(new THREE.Vector3()); return { x: w.x, y: w.y, z: w.z, h: DEF.vh || 24, D: st.festD, stage: SN }; };
  const api = { update, crack, st, mesh: fest, view }; R.signs = api; return api;   // R.signs.crack(人物, 崩れ 0〜1, とどめが入るか)：多対一の側から相手ごとに呼べる。R.signs.st.prog＝向かう先への進み（なじませた 0〜1。音が読む）
}
