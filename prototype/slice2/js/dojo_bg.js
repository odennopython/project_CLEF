// dojo_bg.js：修練の場の景色（docs/118 §7、K5）。?stage=1&dojo=<技> の時だけ、街の区間の代わりに「高架の下の空き地」を組む。?dojobg=0 で前（ステージ1の街）。
//   主人公は修練の間も毎秒約 8m で進み、区間（period）が繰り返して流れる。閉じた広場ではなく「長く続く高架の下」にして、流れても不自然にならない形にした。
//   頭の上に高架の床と縦の桁（道の先へ集まる線）。両脇に橋脚が一定の間隔で並び（柱と横の梁が門のように頭の上を過ぎる）、その外を金網で閉じる。
//   脇の空きには稽古の道具：巻藁の台・古タイヤの山・三角コーン。全部箱と筒（新しい絵 0）、街の部品と同じバッチ（B.p・B.fol）＝描く回数は増えない。
//   座標は stage4.js と同じく「広げた後」で決め、x を逆に写して入れる（world.js が最後に wideX で広げる）。
export const DOJOBG = (() => { try { const q = location.search; return /[?&]stage=1\b/.test(q) && /[?&]dojo=/.test(q) && !/[?&]ring\b/.test(q) && !/[?&]dojobg=0\b/.test(q); } catch (e) { return false; } })();

export function buildDojoBg({ B, WH, GL, WIDE, card, lights, period, zTop = 26 }) {
  const inv = (x) => (Math.abs(x) <= WIDE.band + WIDE.add ? x * WIDE.band / (WIDE.band + WIDE.add) : x - Math.sign(x) * WIDE.add);
  const box = (x0, y0, z0, x1, y1, z1, col, em = 0) => B.p.box(inv(Math.min(x0, x1)), y0, z0, inv(Math.max(x0, x1)), y1, z1, { all: WH }, col, em);
  const cyl = (x, y0, z, r0, r1, h, seg, col) => B.p.cyl(inv(x), y0, z, r0, r1, h, seg, WH, col);
  const flat = (x0, z0, x1, z1, y, col) => B.p.quad([inv(x0), y, z1], [inv(x1), y, z1], [inv(x1), y, z0], [inv(x0), y, z0], WH, col);
  const stat = { seg: 0, piers: 0, makiwara: 0, tires: 0, cones: 0, tris0: B.p.i.length / 3 };
  // 色：夕方の高架の打ち放し（床の裏は暗く、柱は少し明るく）。根巻きの注意色・巻藁・タイヤ
  const DECK = [0.40, 0.40, 0.43], GIRD = [0.46, 0.46, 0.49], PIER = [0.56, 0.55, 0.56], CAP = [0.50, 0.50, 0.52], APRON = [0.25, 0.25, 0.26], LINE = [0.62, 0.61, 0.58];
  const CAUT = [0.66, 0.54, 0.16], DARK = [0.14, 0.14, 0.16], WOOD = [0.42, 0.30, 0.19], STRAW = [0.70, 0.60, 0.36], ROPE = [0.32, 0.24, 0.16], TIRE = [0.11, 0.11, 0.12], CONE = [0.80, 0.30, 0.12], CONEW = [0.88, 0.88, 0.86];
  const N = Math.max(6, Math.round(period / 16)), SEG = period / N;   // 区間を割り切る間隔（継ぎ目で柱の並びがずれない）
  const Y0 = 8.8, Y1 = 9.9, XD = 12.2, XP = 7.6, XF = 12.6;   // 床の下・上、床の半幅、橋脚の x、金網の x
  const r = ((s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646)(51907);
  for (let i = 0; i < N; i++) {
    const za = zTop - i * SEG, zb = za - SEG, zc = (za + zb) / 2;
    // 床と欄干：区間を SEG ごとの箱に分ける（main.js の塊分けで、後ろと遠くの塊を落とせるように）
    box(-XD, Y0, zb, XD, Y1, za, DECK);
    for (const s of [-1, 1]) box(s * XD - 0.3, Y1, zb, s * XD, Y1 + 1.0, za, CAP);
    // 床下の縦の桁（道の先へ集まる 4 本の線）
    for (const x of [-9.6, -3.4, 3.4, 9.6]) box(x - 0.36, Y0 - 1.05, zb, x + 0.36, Y0, za, GIRD);
    // 橋脚：柱 2 本と頭の上を横切る梁（門のように過ぎる）。根巻きの注意色、梁の下に灯（ナトリウムの橙）
    for (const s of [-1, 1]) {
      box(s * XP - 0.65, 0, zc - 0.8, s * XP + 0.65, Y0 - 1.05, zc + 0.8, PIER);
      box(s * XP - 0.72, 0, zc - 0.87, s * XP + 0.72, 0.55, zc + 0.87, CAUT);
      box(s * XP - 0.73, 0.55, zc - 0.88, s * XP + 0.73, 0.68, zc + 0.88, DARK);
      stat.piers++;
    }
    box(-XD + 0.4, Y0 - 1.75, zc - 0.85, XD - 0.4, Y0 - 1.05, zc + 0.85, CAP);
    for (const x of [-4.6, 4.6]) { box(x - 0.32, Y0 - 1.9, zc - 0.13, x + 0.32, Y0 - 1.75, zc + 0.13, [1.0, 0.80, 0.52], 1.8); lights.push({ kind: 'lamp', p: [inv(x), Y0 - 2.0, zc] }); }
    // 脇の地面：道の外から金網まで、打ち放しの床（白線で区切る＝もとは駐車場）
    for (const s of [-1, 1]) { flat(s * 5.6, zb, s * XF, za, 0.004, APRON); for (const dz of [0.25, 0.5, 0.75]) { const z = za - SEG * dz; if (Math.abs(z - zc) < 1.4) continue; flat(s * 6.6, z - 0.06, s * 11.4, z + 0.06, 0.008, LINE); } }
    // 金網（脇を閉じる。既存の金網の絵）
    for (const s of [-1, 1]) for (let z = za; z > zb + 0.05; z -= 4) { const w = Math.min(4, z - zb); card('fence', inv(s * XF), 0, z - w / 2, w, 2.2, 'z', [0.82, 0.84, 0.88], [0, 0, w / 4, 1]); }
    // 稽古の道具：巻藁の台（橋脚の間に 1〜2 本）・古タイヤの山・三角コーン
    for (const s of [-1, 1]) {
      const nm = 1 + (r() < 0.5 ? 1 : 0);
      for (let k = 0; k < nm; k++) { const x = s * (6.15 + r() * 0.5), z = zc - SEG * (0.28 + 0.36 * k) - (r() - 0.5) * 1.2;
        box(x - 0.28, 0, z - 0.28, x + 0.28, 0.16, z + 0.28, WOOD); cyl(x, 0.16, z, 0.045, 0.045, 0.62, 6, WOOD);   // 台と芯
        cyl(x, 0.62, z, 0.13, 0.12, 0.66, 9, STRAW); cyl(x, 0.76, z, 0.137, 0.137, 0.04, 9, ROPE); cyl(x, 1.06, z, 0.134, 0.134, 0.04, 9, ROPE);   // 藁と縄
        cyl(x, 1.28, z, 0.07, 0.03, 0.12, 7, STRAW); stat.makiwara++; }
      if (r() < 0.7) { const x = s * (9.6 + r() * 1.2), z = zc + SEG * (0.22 + r() * 0.15), n = 2 + ((r() * 3) | 0);
        for (let k = 0; k < n; k++) { cyl(x + (r() - 0.5) * 0.12, k * 0.22, z + (r() - 0.5) * 0.12, 0.36, 0.36, 0.22, 12, TIRE); } stat.tires++; }
      if (r() < 0.8) { const x = s * (6.0 + r() * 0.3), z = zc + 1.4 + r() * 0.6;
        box(x - 0.2, 0, z - 0.2, x + 0.2, 0.05, z + 0.2, DARK); cyl(x, 0.05, z, 0.15, 0.03, 0.62, 8, CONE); cyl(x, 0.3, z, 0.1, 0.085, 0.1, 8, CONEW); stat.cones++; }
    }
    stat.seg++;
  }
  stat.tris = B.p.i.length / 3 - stat.tris0; delete stat.tris0; stat.N = N; stat.SEG = +SEG.toFixed(2);
  return { stat };
}
