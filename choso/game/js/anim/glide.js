// 滑空の姿。帆の下の横棒（../glide.js の show() と同じ置き方）を両手で握ってぶら下がり、体は風で後ろへ流れ、傾けた側へ腰を振って曲がる。
//  pose(P, g) → 体の芯・手・足の置き場（体から見た m とラジアン）。描くのは climb.js の glide()。g：{ t 広げてからの秒, bank −1〜1, pitch −1〜1, open 0〜1 }
const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const BAR = { y: 2.12, x: .30, ly: -.12, lz: .06 }; // 横棒
export function pose(P, g, sw = { x: 0, z: 0 }, near = 0) { // near：地面が近い（0〜1）。体を起こし、脚を前へ出して着く
  const t = g.t, b = g.bank, p = g.pitch, o = ss(0, 1, g.open), rx = -.16 + p * .16, rz = b * -.42, c = Math.cos(rx), s = Math.sin(rx), ky = .5 + .5 * o;
  const bar = sd => { const x = sd * BAR.x * (.12 + .88 * o), y = BAR.ly * ky, z = BAR.lz, X = x * Math.cos(rz) - y * Math.sin(rz), Y = x * Math.sin(rz) + y * Math.cos(rz); return [X, BAR.y + Y * c - z * s, Y * s + z * c]; }; // 帆の傾きと一緒に動く
  const L = bar(1), R = bar(-1), my = (L[1] + R[1]) / 2, mz = (L[2] + R[2]) / 2;
  // 体の倒れ：速いほど前へ寝る。広げた瞬間は脚が前へ振れ、風を受けて後ろへ流れる
  const cat = Math.exp(-t * 3.2) * Math.sin(t * 7.5), th = (p > 0 ? lerp(.50, .98, p) : lerp(.50, .06, -p)) * ss(.05, .6, t) - cat * .55 + sw.z - near * ((p > 0 ? lerp(.50, .98, p) : lerp(.50, .06, -p)) + .12), gust = Math.sin(t * 1.7) * .03 + Math.sin(t * 3.9 + 1) * .016;
  const reach = .545 - .05 * Math.max(0, p) - .03 * Math.abs(b), a = .10 + .16 * Math.max(0, p), sx = b * .10, sy = my - .075 - reach * Math.cos(a), sz = mz - reach * Math.sin(a); // 肩
  const pit = th * .92 + gust, hy = sy - .455 * Math.cos(pit), hz = sz - .455 * Math.sin(pit) + .01, hx = sx - b * .20 + sw.x * .5; // 腰は曲がる側へ振り出す（左が＋、bank は左が＋）
  const leg = i => { const g0 = i ? -1 : 1, fl = Math.sin(t * 5.3 + i * 2.1) * .045 + Math.sin(t * 8.7 + i) * .018, q = th * 1.22 + (.16 + (i ? .20 : -.02) + fl) * (1 - near) - near * (i ? .02 : .34) - cat * .5, l = i ? .74 : .83; return { x: hx + g0 * (.10 + .03 * o) - b * .16 + sw.x * 1.4, y: hy - .05 - l * Math.cos(q), z: hz - l * Math.sin(q), pt: lerp(q + .75, .12, near) }; };
  return { L, R, x: hx, y: hy, z: hz, hp: pit, hy: b * .16, hr: b * -.30, cp: pit * .86 - .06, cy: b * .24, cr: b * -.36, lp: .14 + .10 * p, ly: b * .55, kL: .50, kR: .50, legs: [leg(0), leg(1)] };
}
