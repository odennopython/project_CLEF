// stage6.js：ステージ 6「影追いの石段」（docs/137 §3）。山の手の尾根から、石段・擁壁・水路を通って旧町へ下る。夕の入り。
//   (1) 繰り返す街（B.p。world.js の区間の繰り返しに乗る）：道の左（山側）は間知石の擁壁と、その上の段に建つ家。右（谷側）は低い塀と、道より低い段に建つ家（屋根が道の高さに来る）。
//       家・電柱は据える z（Batch.anchored）でまるごと上下する＝坂で斜めに歪まない。擁壁・塀・段の地面は頂点ごとに道の高さに沿う（2m ごとに割る）。
//   (2) 据え物（繰り返さない。attach が root に 1 つ足す＝描く回数 +1）：石段（落ちる段 1m 以上）、擁壁の面（低い段）、水路の壁（組 6 の帯）、遠くの海。
//       道のりの位置（terrain の steps・bands）で置く。負けて 1 戦目へ戻る時は terrain が付け直すので、その分だけ群を動かす（T.onAnchor）。
//   座標：world.js は最後に道幅を広げる（wideX）。繰り返す街は「広げた後の座標」で決めて x を逆に写す（stage3.js と同じ）。据え物は広げないので、そのままの座標。
import * as THREE from 'three';
import { U } from './mat.js';

const R = window.RIDE = window.RIDE || {};

function build({ B, WH, mulberry, WIDE, Batch, period, terrain: T }) {
  const r = mulberry(6060606), stat = { houses: 0, poles: 0, stairs: 0, ledges: 0, tris0: B.p.i.length / 3 };
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  // MX：左右を返す（−1＝谷を左に置く）。戦いのカメラは主人公の右後ろから左を向くので、谷（下の町と海の見晴らし）を左に置くと戦いの奥に見える
  const MX = -1, fx = (x) => inv(MX * x);
  const box = (b, x0, y0, z0, x1, y1, z1, col, em = 0) => { const a = fx(x0), c = fx(x1); b.box(Math.min(a, c), y0, Math.min(z0, z1), Math.max(a, c), y1, Math.max(z0, z1), { all: WH }, col, em); };
  const quad = (b, p0, p1, p2, p3, col, em = 0) => { const P = [p0, p1, p2, p3].map((p) => [fx(p[0]), p[1], p[2]]); if (MX < 0) P.reverse(); b.quad(P[0], P[1], P[2], P[3], WH, col, em); };   // 返すと面の向きが逆になるので頂点の順も返す
  const jit = (c, a = 0.1) => { const k = 1 + (r() - 0.5) * a * 2; return [c[0] * k, c[1] * (1 + (r() - 0.5) * a), c[2] * k]; };
  const ZT = 27, ZB = 26 - period - 1;
  const STONE = [0.50, 0.48, 0.45], STONE_D = [0.36, 0.35, 0.34], BLOCK = [0.62, 0.60, 0.56], EARTH = [0.30, 0.29, 0.25], MOSS = [0.26, 0.31, 0.20];
  const WALLS = [[0.78, 0.74, 0.66], [0.70, 0.62, 0.52], [0.46, 0.36, 0.28], [0.82, 0.80, 0.75], [0.40, 0.32, 0.26]], ROOF = [[0.22, 0.23, 0.27], [0.28, 0.27, 0.30], [0.36, 0.22, 0.18]];
  // ── 頂点ごとに沿う物（2m ごとに割る）：山側の擁壁と段の上の地面、谷側の塀と低い段の地面 ──
  const ROWS = 6, RS = 11, RD = 4.5;   // 谷側の段の数・幅・一段の落ち
  const SEG = 2; let hL = 3.0, hR = -6.4;   // 谷側の段は道より 6.4m 低い＝家の屋根が道の高さに来て、その上に下の町と海が見える
  for (let z = ZT; z > ZB; z -= SEG) { const z1 = Math.max(ZB, z - SEG);
    if (Math.floor(z / 12) !== Math.floor((z + SEG) / 12)) { hL = 2.2 + r() * 1.8; }   // 12m ごとに擁壁の高さを変える（段々の町）
    const wc = jit(STONE, 0.06);
    for (let k = 0; k < 3; k++) { const y0 = hL * k / 3, y1 = hL * (k + 1) / 3; quad(B.p, [-5.75, y0, z], [-5.75, y0, z1], [-5.75, y1, z1], [-5.75, y1, z], jit(wc.map((v) => v * (0.92 + 0.05 * k)), 0.05)); }   // 擁壁の面（3 段の石の積みで色をずらす）
    quad(B.p, [-5.75, hL, z1], [-5.75, hL, z], [-6.2, hL + 0.05, z], [-6.2, hL + 0.05, z1], STONE_D);                // 天端
    quad(B.p, [-6.2, hL + 0.05, z1], [-6.2, hL + 0.05, z], [-40, hL + 0.05, z], [-40, hL + 0.05, z1], jit(EARTH, 0.08)); // 上の段の地面
    quad(B.p, [5.75, 0, z1], [5.75, 0, z], [5.75, 0.95, z], [5.75, 0.95, z1], jit(BLOCK, 0.05));                       // 谷側のブロック塀
    quad(B.p, [5.75, 0.95, z], [5.75, 0.95, z1], [5.95, 0.95, z1], [5.95, 0.95, z], STONE_D);
    quad(B.p, [5.95, 0.95, z], [5.95, 0.95, z1], [5.95, hR, z1], [5.95, hR, z], jit(STONE, 0.06));                     // 塀の外の落ち（低い段へ）
    for (let k = 0; k < ROWS; k++) { const xa = 5.95 + k * RS, xb = xa + RS, y = hR - k * RD;   // 谷側の段々（横へ下る）：段の地面と、次の段への石垣
      quad(B.p, [xa, y, z], [xa, y, z1], [xb, y, z1], [xb, y, z], jit(k % 2 ? EARTH : MOSS, 0.1));
      quad(B.p, [xb, y, z], [xb, y, z1], [xb, y - RD, z1], [xb, y - RD, z], jit(STONE_D, 0.06)); }
  }
  // ── 家（据える z でまるごと上下）：切妻の屋根、灯った窓 ──
  const house = (side, z, base, xs) => { const w = 5 + r() * 4, d = 6 + r() * 3, h = 4.6 + r() * 2.2, x0 = xs != null ? xs : side < 0 ? -6.8 - r() * 1.5 : 6.6 + r() * 1.5, x1 = x0 + side * d;
    const zc = z - w / 2, col = WALLS[(r() * WALLS.length) | 0], rf = ROOF[(r() * ROOF.length) | 0];
    B.p.anchored(zc, () => {
      box(B.p, x0, base, z - w, x1, base + h, z, col);
      const xm = (x0 + x1) / 2, rh = 1.6 + r() * 0.6, ov = 0.5;   // 切妻：棟は道に平行（z の向き）
      quad(B.p, [x0 - side * ov, base + h, z + ov], [x0 - side * ov, base + h, z - w - ov], [xm, base + h + rh, z - w - ov], [xm, base + h + rh, z + ov], rf);
      quad(B.p, [x1 + side * ov, base + h, z - w - ov], [x1 + side * ov, base + h, z + ov], [xm, base + h + rh, z + ov], [xm, base + h + rh, z - w - ov], rf.map((v) => v * 0.8));
      quad(B.p, [x0, base + h, z], [x1, base + h, z], [xm, base + h + rh, z], [xm, base + h + rh, z], col.map((v) => v * 0.9));
      quad(B.p, [x1, base + h, z - w], [x0, base + h, z - w], [xm, base + h + rh, z - w], [xm, base + h + rh, z - w], col.map((v) => v * 0.9));
      const xf = x0 - side * 0.02;   // 道に向いた窓（夕方の灯り。半分ほど）
      for (let k = 0; k < 2; k++) if (r() < 0.8) { const zz = z - w * (0.25 + 0.5 * k), y = base + 1.4 + (r() < 0.5 ? 0 : 2.2); quad(B.p, [xf, y, zz + 0.6], [xf, y, zz - 0.6], [xf, y + 1.0, zz - 0.6], [xf, y + 1.0, zz + 0.6], [1.0, 0.72, 0.42], 1); }
    }); stat.houses++; };
  let hz = ZT - 2; while (hz > ZB + 10) { house(-1, hz, 2.6 + r() * 1.2); hz -= 8 + r() * 5; }
  for (let k = 0; k < ROWS; k++) { hz = ZT - 6 - r() * 6; while (hz > ZB + 10) { if (r() < (k ? 0.85 : 0.7)) house(1, hz, hR - k * RD + 0.05, 6.6 + k * RS + r() * 1.5); hz -= 8 + r() * 6; } }   // 谷側：段ごとに 1 列（手前の列はところどころ空ける＝見晴らし）
  // 電柱（谷側の塀の内、30m ごと）
  for (let z = ZT - 10; z > ZB + 2; z -= 30) { B.p.anchored(z, () => { box(B.p, 5.25, 0, z - 0.14, 5.53, 9.5, z + 0.14, [0.55, 0.54, 0.52]); box(B.p, 4.4, 8.6, z - 0.08, 6.4, 8.75, z + 0.08, [0.32, 0.3, 0.3]); }); stat.poles++; }

  // ── 据え物（繰り返さない）──
  const A = new Batch(), P = T ? T.steps || [] : [], zs0 = T ? T.zs0 : -120, zOf = (s) => zs0 - s;
  const RW = 5.6;   // 道の半幅（広げた後）
  for (const st of P) { const z0 = zOf(st.s);
    if (st.stairs) {   // 石段：蹴上げ 0.3m・踏み面 0.36m。両脇に石の袖壁
      const n = Math.max(1, Math.round(-st.dh / 0.3)), rise = -st.dh / n, t = st.run / n;
      A.anchored(z0, (b) => { for (let i = 0; i < n; i++) { const za = z0 - i * t, zb = za - t, y = -(i + 1) * rise, c = jit(STONE, 0.05);
          b.box(-RW, y - 0.9, zb, RW, y, za, { all: WH }, c);
          b.box(-RW - 0.6, y - 0.9, zb, -RW, y + 0.85, za, { all: WH }, STONE_D); b.box(RW, y - 0.9, zb, RW + 0.6, y + 0.85, za, { all: WH }, STONE_D); }
      }); stat.stairs++; }
    else if (st.dh < 0) {   // 擁壁の面：段の縁から下まで
      A.anchored(z0, (b) => { b.box(-RW - 0.6, st.dh - 0.3, z0 - st.run - 0.05, RW + 0.6, 0.02, z0 - st.run + 0.25, { all: WH }, jit(STONE, 0.05)); b.box(-RW - 0.6, 0.02, z0 - 0.3, RW + 0.6, 0.12, z0, { all: WH }, STONE_D); }); stat.ledges++; }
  }
  // 水路（組 6 の帯＝fight 5）：両側にコンクリートの壁。空が細い帯になる
  { const bd = T && T.bands && T.bands[5]; if (bd) { const za = zOf(bd.a - 6), zb = zOf(bd.b + 10);
    for (let z = za; z > zb; z -= SEG) { const z1 = Math.max(zb, z - SEG);
      for (const sx of [-1, 1]) A.box(sx < 0 ? -RW - 0.4 : RW, 0, z1, sx < 0 ? -RW : RW + 0.4, 3.2, z, { all: WH }, jit([0.58, 0.57, 0.55], 0.04)); } } }
  // 遠くの海：道の終わりの高さより 6m 下、道の先 2km
  { const end = T ? T.total : 2000, ze = zOf(end); A.anchored(ze, (b) => b.quad([-2400, -6, ze + 300], [2400, -6, ze + 300], [2400, -6, ze - 3000], [-2400, -6, ze - 3000], WH, [0.55, 0.46, 0.40], 0.3)); }
  stat.trisSet = A.i.length / 3; stat.tris = B.p.i.length / 3 - stat.tris0 + stat.trisSet;
  return { stat, attach(root, mats) { const m = A.mesh(mats.p); m.userData.s6 = 'set'; root.add(m); if (T) T.onAnchor.push((dz) => { m.position.z = dz; }); } };
}
export const STAGE6X = { replaceCity: true, build };

// ───────── 光：日の残る高さ（docs/137 §3.4）─────────
// 日が沈むにつれて、山の影の上の縁（uShadeH）が町の下から上がってくる。主人公は坂を下りながら、日向から影へ入っていく（組 7 あたりで影の縁を越える）。
//   高い所（越えてきた尾根）は最後まで日が残る。人物の光（ENV の日と縁の光）も同じ高さの決まりで落とす。
const SS = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
if (R.query && R.query.get('stage') === '6' && R.terrain && R.terrain.on && R.bus) {
  const T = R.terrain, hk = (k) => { const b = T.bands[Math.max(0, Math.min(10, k))]; return b ? T.hS((b.a + b.b) / 2) : 0; };
  const FOGK = R.query.has('s6fog') ? +R.query.get('s6fog') : 0.45;
  const shadeOf = (k) => hk(k) - 9 + 12.5 * SS(4, 8, k);   // 組 0〜4 は主人公の 9m 下、組 8 で 3.5m 上
  let tgt = shadeOf(0), cur = tgt;
  R.bus.on('duel:start', (d) => { if (!d) return; tgt = shadeOf(d.set | 0); if (d.restart || d.set === 0) cur = tgt; });
  R.bus.on('set:clear', (d) => { if (d && d.boss) tgt = hk(10) + 40; });   // ボスの後：影が尾根まで上がる（坂の下の商店街は西日に残る＝S2 へ）
  T.shadeSet = (k) => { tgt = cur = shadeOf(k); };   // 測りの道具だけが使う
  T.light = (ENV, dt) => { cur += (tgt - cur) * (1 - Math.exp(-dt / 8)); T.uniforms.uShadeH.value = cur;
    U.uFogDen.value *= FOGK;   // 山の手からの見晴らし：靄を薄く（下の町と海が読めるように）
    const lit = SS(cur - 0.35, cur + 0.35, T.ref + 1.0); ENV.sunCol.multiplyScalar(0.22 + 0.78 * lit); ENV.rimCol.multiplyScalar(0.55 + 0.45 * lit); };
}
