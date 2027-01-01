// 滑空の姿。外套が背で三角の翼になる（../glide.js）。体は翼の下に伏せ、両腕を前の縁に沿って広げて骨を握り、脚はそろえて後ろへ流す。傾けた側へ体ごと倒れて曲がる
//  pose(P, g) → 体の芯・手・足の置き場（体から見た m とラジアン）。描くのは climb.js の glide()。g：{ t 広げてからの秒, bank −1〜1, pitch −1〜1, open 0〜1 }
const lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// 翼の置き方（show() と同じ数）：背の付け根（体から見た m）と、手の握る所 G（翼から見た m）
export const KATA = { y: 1.52, z: .16, G: [.676, -.035, -.24] };
export const katamuki = (bank, pitch, near = 0) => ({ rx: .17 + pitch * .20 - near * .55, rz: bank * -.62 });
export function pose(P, g, sw = { x: 0, z: 0 }, near = 0) { // near：地面が近い（0〜1）。体を起こし、脚を前へ出して着く
  const u9 = g.ut && !g.ut.tome, sz9 = (g.ut?.sz ?? 0) * .30 /* 打ち上げの溜め：膝を折って沈む */, t = u9 ? 0 : g.t - (g.t9 ?? 0), tt = g.t, b = g.bank, p = g.pitch, o = ss(0, 1, g.open), { rx, rz } = katamuki(b, p, near), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  const te = sd => { const x = sd * KATA.G[0] * (.30 + .70 * o), y = KATA.G[1], z = KATA.G[2] * (.5 + .5 * o), X = x * cz - y * sz, Y = x * sz + y * cz; return [X, KATA.y - sz9 + Y * cx - z * sx, KATA.z + Y * sx + z * cx]; }, L = te(1), R = te(-1);
  // 体の倒れ：広げた瞬間は立っていて、風を受けて前へ伏せる。引けば起き、押せばさらに伏せる
  const lie = ss(.04, .55, t), cat = Math.exp(-t * 3.4) * Math.sin(t * 7), hold = p > 0 ? lerp(1.20, 1.42, p) : lerp(1.20, .72, -p), pit = lerp(.25, hold, lie) * (1 - near * .86) - cat * .22 + sw.z * .5 + Math.sin(t * 1.7) * .02;
  const nx = sz * .15, ny = KATA.y - sz9 - .16 * cz, nz = KATA.z + .02; // 肩の真ん中は、翼の付け根のすぐ下
  const hx = nx - b * .05 + sw.x * .4, hy = ny - .455 * Math.cos(pit), hz = nz - .455 * Math.sin(pit);
  const leg = i => { const g0 = i ? -1 : 1, fl = Math.sin(tt * 4.6 + i * 2.1) * .03 + Math.sin(tt * 7.3 + i) * .012, q = pit * 1.04 + .10 + (i ? .07 : 0) + fl - near * (i ? .05 : .42) - cat * .3, l = lerp(i ? .82 : .85, .80, near) - sz9; return { x: hx + g0 * (.052 + .058 * near) + sw.x * 1.1 - b * .06, y: hy - .04 - l * Math.cos(q), z: hz - l * Math.sin(q), pt: lerp(q + .95, .10, near) }; };
  return { L, R, x: hx, y: hy, z: hz, hp: pit, hy: b * .10, hr: rz * .85, cp: pit * .90 - .04, cy: b * .10, cr: rz * .95, lp: lerp(.10, .34, lie) + .16 * p, ly: b * .42, kL: .20, kR: .20, legs: [leg(0), leg(1)] };
}
