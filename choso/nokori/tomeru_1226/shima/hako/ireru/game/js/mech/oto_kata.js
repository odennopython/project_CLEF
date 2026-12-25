// 砂の大戸：形。砂に半ば埋もれた塩蔵の、斜めに寝た二枚の大戸・石の枠・奥の丸天井の部屋・鎖と重し石
//  +z が表（人の来る側）。戸は表の敷居から奥へ、23度で上がっていく
import { THREE, Shape, mesh, rn, reseed, lerp, PI, vn, sm, clamp } from './base.js';
import { triMat } from '../engine.js';
import { ita9 } from './kani_kata.js';
export const HW = 2.5, NG = 6.4, HY = [.42, 3.10], TH = Math.atan2(HY[1] - HY[0], NG), NAN = Math.hypot(NG, HY[1] - HY[0]), OKU = 4.4, KABE = .85; // 戸の幅の半分・戸の奥行き・表と奥の高さ・傾き・斜めの長さ・奥の部屋・壁の厚み
/** 戸の面の高さ（z は表の敷居 0 から奥へ −NG） */
export const men = z => lerp(HY[0], HY[1], clamp(-z / NG));
const TOP = HY[1] + .42, kata = z => z > -NG ? men(z) + .20 : TOP; // 壁の頭
/** 石一つ：面取りの角は小さな穴になり、向こうの日が三角に漏れる。中へ一回り小さい箱を詰めて塞ぐ */
const ishi = (S, w, h, l, x, y, z, rx = 0, ry = 0, rz = 0, jit = .012, one = 1) => { S.board(w, h, l, x, y, z, rx, ry, rz, jit, one); const e = Math.min(w, h, l) * .045 + jit * .5, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z), q = new THREE.Vector3(), W = w / 2 - e, H = h / 2 - e, L = l / 2 - e; for (const [n, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) { const R = [W, H, L], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = [0, 0, 0]; p[n] = s * R[n]; p[u] = a * R[u] * s; p[v] = b * R[v]; q.set(...p).applyMatrix4(m); return S.v(q.x, q.y, q.z, .6); }); S.quad(k[0], k[1], k[2], k[3]); } };
/** 石積み：不揃いの切石。頭の高さは kata(z)。x は内の面、s は外への向き */
function kabe(S, s, x, za, zb, head, th = KABE) { let y = 0, r = 0; const H = Math.max(head(za), head(zb)); while (y < H - .06) { const h = Math.min(rn(.36, .52), H - y); for (let z = za - (r % 2 ? rn(.3, .6) : 0); z > zb + .02;) { let l = rn(.75, 1.45); if (z - l < zb + .4) l = z - zb; const c = z - l / 2, t = head(c + .15), yy = Math.min(h, t - y); if (yy > .07) ishi(S, th + rn(-.05, .07), yy - .012, Math.min(l, za - zb) - .016, s * (x + th / 2 + rn(-.015, .03)), y + yy / 2, Math.min(c, za - .01), rn(-.012, .012), rn(-.012, .012), rn(-.014, .014), .012, 1); z -= l; } y += h; r++; } }
/** 吹き寄せた砂の高さ（棺のように掘らない。砂浜の上に積もった形）。歩ける面もこれから作る */
export function suna(x, z) {
  const ax = Math.abs(x), zb = -NG - OKU - .15, W0 = HW + KABE, dx = Math.max(0, ax - W0), dz = Math.max(0, zb - z, (z - .7) * 3.4), d = Math.hypot(dx, dz * .95), yane = z < -NG - .3 ? 1 : 0, n = vn(x * .9 + 3, z * .9) - .5, n2 = vn(x * 2.6, z * 2.6 + 5) - .5;
  let b = z > -NG ? kata(z) - .16 : TOP + .40; b = lerp(kata(Math.max(z, -NG + .01)) - .16, TOP + .40, sm((-NG + 1.2 - z) / 1.8)); if (dx === 0 && dz === 0) return yane ? TOP + .03 + (.42 + .30 * (1 - (ax / W0) ** 2)) * sm((-NG - .45 - z) / 1.7) + .12 * n * sm((-NG - .45 - z) / 1.7) : kata(z) - .2;
  const r = 4.7 + 1.3 * n, u = clamp(d / r); let h = b * (1 - u) ** 2 * (1 + .75 * u) + (.26 * n + .08 * n2) * (1 - u) * Math.min(1, u * 3 + .4) + .20 * (vn(x * 1.15 + 11, z * 1.15) - .5) * sm((u - .35) / .3) - .30 * sm((u - .82) / .18); /* 裾は地面へ、なだらかに消える */ { const g = Math.max(0, 1 - Math.abs(x - 1.45) / 1.75), q = z < zb + .4 ? sm(g * 2.1) : 0; h = lerp(h, -.25, q); } return h; }
/** 壁から外へ出た距離（この分だけ、砂は本当の地面の起伏に合わせる） */
export const soto = (x, z) => Math.hypot(Math.max(0, Math.abs(x) - HW - KABE), Math.max(0, -NG - OKU - .15 - z, z - .7));
const SU = { m: null, get mat() { return this.m ??= triMat('salt', .32, { tint: [.98, .85, .71], bump: 1.1 }); } };
export function katachi(M, to, off = () => 0) {
  reseed(58.2); const put = (s, m, p = to, o = {}) => mesh(M, s.done ? s.done() : s, m, { to: p, ...o }), R = {};
  // 石：両脇の壁・敷居・奥の部屋の壁
  const S = new Shape(); for (const s of [-1, 1]) kabe(S, s, HW, .55, -NG - OKU, kata); for (let i = 0; i < 4; i++) ishi(S, 1.36, HY[0] - .05, .72, (i - 1.5) * 1.37, (HY[0] - .05) / 2 - .02, .34, rn(-.02, .02), 0, 0, .012, 1); for (let i = 0; i < 4; i++) ishi(S, 1.34, .16, .62, (i - 1.5) * 1.36, .06, 1.02 + rn(-.05, .05), rn(-.03, .03), rn(-.04, .04), 0, .02, 1); // 敷居と、踏み石
  // 奥の壁：低い抜け口（右寄り）を残す
  { let y = 0; while (y < TOP - .05) { const h = Math.min(rn(.36, .50), TOP - y); for (let x = -HW - KABE; x < HW + KABE - .02;) { let l = rn(.7, 1.3); if (x + l > HW + KABE - .3) l = HW + KABE - x; const ana = x + l > .75 && x < 2.15 && y < 1.80; if (!ana) ishi(S, l - .016, h - .012, KABE, x + l / 2, y + h / 2, -NG - OKU + .32, 0, rn(-.01, .01), 0, .012, 1); else { if (x < .75) ishi(S, .75 - x, h - .012, KABE, (x + .75) / 2, y + h / 2, -NG - OKU + .32, 0, 0, 0, .01, 1); if (x + l > 2.15) ishi(S, x + l - 2.15, h - .012, KABE, (x + l + 2.15) / 2, y + h / 2, -NG - OKU + .32, 0, 0, 0, .01, 1); } x += l; } y += h; } }
  // 戸の奥の縁の大きなまぐさと、部屋の屋根（平たい大石。一枚は割れて、砂がこぼれる）
  ishi(S, HW * 2 + 2 * KABE + .2, .52, .74, 0, HY[1] + .20, -NG - .32, 0, .01, 0, .03, 4); for (let i = 0; i < 4; i++) ishi(S, HW * 2 + KABE * 1.7, .34, OKU / 4 - .03, rn(-.05, .05), TOP + .12 + rn(-.03, .04), -NG - .62 - (i + .5) * (OKU - .5) / 4, rn(-.02, .02), rn(-.02, .02), rn(-.012, .012), .02, 3);
  put(S, 'stone');
  // 吹き寄せた砂：両脇の壁へ寄りかかり、奥の屋根を埋める。戸と、奥の低い抜け口だけが空いている
  { const D = new Shape(), G0 = .46, X0 = -9.66, Z0 = 2.3, nx = 43, nz = 42, id = new Map(), at = (i, j) => { const k = i * 99 + j; if (id.has(k)) return id.get(k); let x = X0 + i * G0, z = Z0 - j * G0; const q = D.v(x + .12 * (vn(i * 1.7, j * 2.3) - .5), suna(x, z) + off(x, z), z + .12 * (vn(i * 2.1 + 7, j) - .5), .92); id.set(k, q); return q; }, ue = (x, z) => Math.abs(x) < HW + KABE - .1 && z > -NG - .50; for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nz - 1; j++) { const x = X0 + (i + .5) * G0, z = Z0 - (j + .5) * G0; if (ue(x, z) || suna(x, z) < -.22) continue; D.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } put(D, SU.mat); }
  // 斜めの戸
  const K = R.naname = new THREE.Group(); K.position.set(0, HY[0], 0); K.rotation.x = TH; to.add(K); R.to = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * HW, 0, 0); K.add(g); const B = new Shape(), n = 5, w = HW - .03; for (let i = 0; i < n; i++) { const l0 = rn(-.03, .02); B.board(w / n - .014, .13, NAN - .10, -s * (w * (i + .5) / n + .015), -.065 + rn(-.006, .006), -NAN / 2 + l0, 0, 0, rn(-.006, .006), .006, 5); } for (const z of [-.7, -2.6, -4.5, -6.3]) B.board(w - .12, .12, .22, -s * (w / 2 + .02), -.19, z, 0, 0, 0, .008, 2); put(B, ita9(.46, .47, .51), g);
    const F = new Shape(); for (const z of [-.42, -1.75, -3.45, -5.15, -6.52]) { F.board(w + .03, .032, .19, -s * (w / 2 + .01), .014, z, 0, rn(-.008, .008), 0, .003, 3); for (let i = 0; i < 5; i++) F.rock(.042, -s * (w * (i + .5) / 5 + .015), .034, z + rn(-.02, .02), 0, .55, .8); F.tube([[0, .0, z - .11], [0, .0, z + .11]], .062, 8); } F.board(.07, .15, NAN - .2, -s * (w - .02), -.06, -NAN / 2, 0, 0, 0, .004, 5); /* 合わせ目の鉄の縁 */ F.board(.30, .03, .30, -s * (w - .42), .02, -2.62, 0, 0, 0, .004, 1); put(F, 'iron', g);
    const W0 = new THREE.Group(); W0.position.set(-s * (w - .42), .045, -2.62); g.add(W0); const N = new Shape(); N.tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * PI * 2; return [Math.cos(a) * .21, .015, .21 + Math.sin(a) * .21]; }), .028, 7); put(N, 'iron', W0); return { g, s, wa: W0, k: 0, v: 0 }; });
  // 奥の部屋：塩の山と、塩に埋もれた壺・棚
  const E = new Shape(); E.crust(t => [Math.cos(t) * 2.4, Math.sin(t) * 1.5], 34, 6, .2, .16, { dome: .62, rag: .14 }); put(E, 'stone', to, { y: .06, z: -NG - 3.2, x: -.5 });
  return R;
}
/** 鎖の輪一つ（長手が x） */
export const wa = () => { const S = new Shape(); S.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 2; return [Math.cos(a) * .155, 0, Math.sin(a) * .085]; }), .030, 5); return S.done(); };
export const omoshi = i => { reseed(12.3 + i * 7); return new Shape().rock(rn(.30, .37), 0, 0, 0, 2, .72, .85).done(); };
