// 脱いだ革靴の形（docs/105 の 10）。水平の輪を下から積んで、踵・甲・履き口・中の暗がりまで作る。
// 種類も泥も紐も違う靴を、ぜんぶ一つの形へ溶かし込む：描く命令は、何足でも一つ
import { THREE } from '../engine.js';
const { sin: S, cos: C, PI, min, max, abs, hypot: H } = Math;
/** 種類：輪の表 [高さ, 踵の z, つま先の z, 半幅, 部位]。部位 0 底 1 革 2 縁 3 中。寸法は m、つま先が +z */
const KATA = [
  /* 短靴 */ [[0, -.135, .150, .047, 0], [.018, -.140, .158, .053, 0], [.020, -.134, .152, .049, 1], [.048, -.136, .150, .050, 1], [.070, -.133, .108, .045, 1], [.088, -.130, .052, .040, 1], [.096, -.130, .036, .040, 2], [.093, -.121, .026, .032, 3], [.030, -.118, .070, .034, 3]],
  /* 長靴 */ [[0, -.140, .160, .050, 0], [.022, -.146, .168, .056, 0], [.024, -.140, .162, .052, 1], [.056, -.142, .158, .054, 1], [.088, -.134, .096, .047, 1], [.118, -.124, .032, .040, 1], [.150, -.130, .020, .045, 1], [.178, -.124, .020, .042, 1], [.222, -.132, .024, .050, 1], [.228, -.133, .025, .051, 2], [.222, -.124, .016, .042, 3], [.120, -.112, .006, .032, 3]],
];
/** 遠い列は輪を間引く。影絵（底・甲・履き口・中の暗がり）は残す */
const USUI = [[0, 2, 4, 5, 6, 8], [0, 2, 4, 5, 7, 8, 9, 10]];
const IRO = [[.074, .047, .031], [.098, .064, .041], [.044, .035, .030], [.128, .096, .068], [.060, .050, .043]], AKA = [.128, .034, .028], DORO = [.128, .108, .080], HIMO = [.46, .40, .29];
/** 一覧 [{x,y,z,a, s 大きさ, k 種類, i 色, ko 子供, doro 0〜1, himo 1 ほどけた紐, taore 横倒し, nx,nz 地面の傾き, hidari -1|1}] を一つの網へ */
export function kutsuAmi(L) {
  const P = [], K = [], I = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3();
  const add = (x, y, z, c) => { v.set(x, y, z).applyMatrix4(m); P.push(v.x, v.y, v.z); K.push(...c.map(u => min(1, max(0, u)))); return P.length / 3 - 1; };
  L.forEach((o, j) => {
    const N = o.N ?? 14, T = o.N ? USUI[o.k].map(i => KATA[o.k][i]) : KATA[o.k], g = o.hidari, base = o.ko ? AKA : IRO[o.i % IRO.length], w = .5 + .5 * S(j * 4.7), sag = o.k ? .012 + .05 * w : .004;
    n.set(-(o.nx ?? 0), 1, -(o.nz ?? 0)).normalize(); q.setFromUnitVectors(up, n); q.multiply(q2.setFromEuler(e.set(0, o.a, o.taore ? g * 1.42 : 0, 'YXZ')));
    m.compose(new THREE.Vector3(o.x, o.y + (o.taore ? .045 * o.s : 0), o.z), q, new THREE.Vector3(o.s, o.s, o.s));
    const iro = (t, y, u) => { const d = o.doro * max(0, 1 - y / (.05 + .05 * (.5 + .5 * S(u * 3 + j)))), b = t === 0 ? base.map(c => c * .38) : t === 2 ? base.map(c => c * 1.7) : t === 3 ? [.012, .009, .007] 
      : base.map((c, i) => { const h = .16 + .30 * (y > .04 && y < .1 ? max(0, C(u)) : 0) + .10 * S(u * 3 + y * 40 + j); return c * (.85 + .4 * w) * (1 - h) + DORO[i] * h; }); return t === 3 ? b : b.map((c, i) => c + (DORO[i] - c) * d); };
    let pre = -1;
    for (const [y, z0, z1, hw, t] of T) { const zc = (z0 + z1) / 2, hz = (z1 - z0) / 2, st = P.length / 3; for (let i = 0; i < N; i++) { const u = i / N * 2 * PI, s = S(u), c = C(u), f = (c + 1) / 2 /* 0 踵 1 つま先 */, taper = y < .1 ? 1 + .10 * S(f * PI * 1.25 - .5) - (f > .8 ? (f - .8) * .7 : 0) : 1, asi = y < .08 ? g * .012 * f * f : 0, oku = o.k && y > .1 ? sag * (y - .1) / .16 : 0; add(s * hw * taper + asi + oku * g * 1.2, y - oku * .5 * (c > 0 ? c : 0) - (t === 2 || (t === 1 && y > .085 && !o.k) ? .012 * max(0, S(u) ** 2) : 0), zc + c * hz + oku * -1.1, iro(t, y, u)); } if (pre >= 0) for (let i = 0; i < N; i++) { const a = pre + i, b = pre + (i + 1) % N, c = st + i, d = st + (i + 1) % N; I.push(a, b, d, a, d, c); } pre = st; }
    { const z = T.at(-1), k = add(0, z[0], (z[1] + z[2]) / 2, [.012, .009, .007]); for (let i = 0; i < N; i++) I.push(pre + i, pre + (i + 1) % N, k); }
    // 紐：甲を渡る三本。ほどけた物は、端が地面まで垂れて這う
    const obi = (A, B, t = .0055, cc = HIMO) => { const dx = B[0] - A[0], dz = B[2] - A[2], l = H(dx, dz) || 1, ux = -dz / l * t, uz = dx / l * t, a = add(A[0] + ux, A[1], A[2] + uz, cc), b = add(A[0] - ux, A[1], A[2] - uz, cc), c = add(B[0] + ux, B[1], B[2] + uz, cc), d = add(B[0] - ux, B[1], B[2] - uz, cc), M = add((A[0] + B[0]) / 2, max(A[1], B[1]) + t * 1.1, (A[2] + B[2]) / 2, cc); I.push(a, M, b, a, c, M, c, d, M, d, b, M, a, b, M, a, M, c, c, M, d, b, d, M); };
    if (o.himo !== undefined) { for (let i = 0; i < 3; i++) { const z = .052 + i * .022, y = (o.k ? .108 : .083) - i * (o.k ? .013 : .008) + .004; obi([-.026, y - .006, z], [.026, y - .006, z + (i % 2 ? .008 : -.008)]); } if (o.himo) for (const s of [1, -1]) { let A = [s * .024, o.k ? .11 : .084, .05]; for (const B of [[s * .058, .05, .07], [s * .075, .006, .10], [s * .105, .005, .15 + .03 * s], [s * .10, .005, .21]]) { obi(A, B, .0048); A = B; } } }
  });
  const g = new THREE.BufferGeometry(); g.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals(); const nn = g.attributes.normal.array; g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(nn, u => Math.round(u * 127)), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(K, u => Math.round(Math.sqrt(u) * 255)), 3, true)); g.computeBoundingSphere(); return g;
}
/** 色は √ で詰めてある（暗い革の色が 8bit で段にならない）。材の側で二乗して戻す */
export const kutsuZai = () => { const m = new THREE.MeshStandardMaterial({ roughness: .72, vertexColors: true }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=vColor.rgb;'); }; m.customProgramCacheKey = () => 'kutsu9'; return m; };
