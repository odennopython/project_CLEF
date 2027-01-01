// 打ち上げ（オーナー 2027-01-01「気流はぐわっと一気に自動で上に行く方が爽快感がある。乗り続けるのが難しい」、docs/94-sousa-soubi §42）
//  風の柱へ体が入った瞬間に始まる：溜め .25 秒 → 一気に → 床より高く飛び出してふわりと止まる → 帆がひとりでに開く。前は、柱の中を帆で回り続けないと上がれなかった
//  高さは「始まってからの秒」から直に求める。毎コマ足していく式にすると、端末が遅い時に高さが変わる
const { min, max, hypot: H, sin, cos, PI } = Math, cl = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** tame 溜め（地面から）、sora 溜め（滑空や跳びから）、ramp 一番速くなるまで、yowa 頂の手前で弱まる、tome 頂で止まる（秒）。deru 着く床より上へ飛び出す m */
export const U = { tame: .25, sora: .12, ramp: .30, yowa: .85, tome: .40, deru: 10 };
/** 高さ h m を上るのに掛ける秒（溜めを除く）：30m 1.8、60m 2.3、132m 3.15 */
export const kakaru = h => cl(1.3 + h / 62, 1.3, 3.15);
const S = (t, T, h) => { const a = U.ramp, b = min(U.yowa, T - a - .2), V = h / (T - a / 2 - b / 2); return t <= 0 ? [0, 0] : t >= T ? [h, 0] : t < a ? [V * t * t / (2 * a), V * t / a] : t > T - b ? [h - V * (T - t) ** 2 / (2 * b), V * (T - t) / b] : [V * (t - a / 2), V]; };
/** 始まり。k：柱 {x, y, z, r, h, tuku?}。返り：状態（上る高さが足りなければ null） */
export function hajime(W, p, k, sora) {
  const V = p.constructor; let yt = k.tuku ? k.tuku[1] + U.deru : k.y + k.h + 2, cx = k.x, cz = k.z; const y0 = max(k.y, p.y) + 2, f = (x, z) => W.ray ? W.ray(new V(x, y0, z), new V(x, yt + 2.5, z), .45) : 1;
  if (k.aku9 ??= f(cx, cz) < 1 ? 2 : 1, k.aku9 > 1) { /* 真ん中の線に岩や残骸が在る柱：体の居る側から、何にも当たらない線を探す。無ければ、当たる手前まで */ let b = null; for (const r of [1, 2, 3, 3.5]) for (let i = 0; i < 12; i++) { const x = k.x + sin(i * PI / 6) * r, z = k.z + cos(i * PI / 6) * r, d = H(x - p.x, z - p.z); if (b && d > b[2] - .3 || f(x, z) < 1 || W.ray(new V(p.x, p.y + 1.1, p.z), new V(x, max(p.y, W.ground(x, z, p.y + 3)) + 1.1, z), .3) < .97) continue; b = [x, z, d]; } if (b) [cx, cz] = b; else { const a = f(p.x, p.z); if (a >= 1) { cx = p.x; cz = p.z; } else yt = y0 + (yt + 2.5 - y0) * f(cx, cz) - 2.4; } }
  const h = yt - p.y; if (h < 5) return null; return { k, t: 0, m: sora ? U.sora : U.tame, T: kakaru(h), h, cx, cz, x0: p.x, y0: p.y, z0: p.z, sora, v: 0, tome: 0 };
}
/** 一コマ。p を動かし、終わったら 1 を返す。u.v：いまの速さ、u.sz：沈み 0〜1、u.tome：頂に居る */
export function susumu(W, p, u, dt) {
  u.t += dt; const t = u.t - u.m, e = ss(0, u.m + .30, u.t), [y, v] = S(t, u.T, u.h); p.x = u.x0 + (u.cx - u.x0) * e; p.z = u.z0 + (u.cz - u.z0) * e; u.v = v; u.sz = u.sora ? 0 : t < 0 ? ss(0, u.m * .8, u.t) : max(0, 1 - t / .14); u.tome = t >= u.T ? 1 : 0;
  p.y = u.y0 + y; if (t < .3) p.y = max(p.y, W.ground(p.x, p.z, p.y + 1)); /* 寄る間に、地面の盛り上がりへ入らない */ return t >= u.T + U.tome;
}
/** 頂から、手を離したままで降りる所：着く床が決まっていない柱で、柱の外の、平らで乾いた地面。高い所ほど、近いほど良い（風穴は、そばの高台へ上がるために在る） */
export function oriba(W, p, k, kaze) { /* kaze(点)：そこを包む風の柱。ほかの風の中へは降ろさない（着いた途端に、また打ち上がる） */
  let b = null; for (const r of [k.r + 3, k.r + 7, k.r + 12, k.r + 17, k.r + 23]) for (let i = 0; i < 16; i++) { const a = i * PI / 8, x = k.x + sin(a) * r, z = k.z + cos(a) * r, y = W.ground(x, z, p.y); if (!(y > -900) || y > p.y - .5 || b && p.y - y + r * .5 >= b[3]) continue; if ((W.waterLevel?.(x, z) ?? -99) > y - .2) continue; let ok = 1; for (const [i2, j] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (Math.abs(W.ground(x + i2, z + j, y + 2) - y) > 1.1) ok = 0; if (!ok) continue; if (W.ray && W.ray(p, new p.constructor(x, y + 1.2, z), .4) < .98) continue; const s = p.y - y + r * .5; if (kaze) { const q = kaze({ x, y: y + .1, z }); if (q && !q.kemuri) continue; } if (!b || s < b[3]) b = [x, y, z, s]; }
  return b;
}
/** 体のまわりの風：溜めで足もとへ吸い寄せ、上りで上へ流す。いま在る粒だけを使う */
export function kona(FX, p, u, dt) {
  if (!FX?.ok) return; u.kn = (u.kn ?? 0) + dt * (u.t < u.m ? 90 : u.tome ? 0 : 55); const suna = [.62, .55, .42, .55], kaze = [.72, .70, .62, .10], ha = [.34, .30, .14, .9]; for (; u.kn >= 1; u.kn--) { const a = Math.random() * 2 * PI, s = sin(a), c = cos(a);
    if (u.t < u.m) { const r = 1.6 + Math.random() * 1.8; FX.add({ x: p.x + s * r, y: p.y + .1 + Math.random() * .25, z: p.z + c * r }, { x: -s * r * 4.2, y: .5, z: -c * r * 4.2 }, Math.random() < .3 ? ha : suna, .05 + Math.random() * .05, .24, 0, 0, .2); }
    else { const r = .7 + Math.random() * 1.6, q = Math.random() < .55, up = u.v * (.55 + Math.random() * .75); FX.add({ x: p.x + s * r, y: p.y + .2 + Math.random() * 2, z: p.z + c * r }, { x: -c * 2.5, y: up, z: s * 2.5 }, q ? ha : kaze, q ? .06 : .09, q ? .9 : .4, 0, .6, q ? 0 : .5); } }
}
