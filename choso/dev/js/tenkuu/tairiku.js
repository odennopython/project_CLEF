// 空に浮く大陸：都の北へ広がる陸（およそ 3.6km × 2.2km）と、都の下の岩盤。上の面 ue・下の面 sita を同じ式から起こす（置き場のファイルは持たない）
// 座標は都の中。kishi＝縁からの距離（＋が陸）。遊びの高さ・描く形・地上から見た影・地図が、すべて同じ式を見る
import { THREE, G, TEX, layerOf } from '../engine.js';
import { O } from './kazu.js';
const H = Math.hypot, F = Math.floor, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hs = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = F(x), j = F(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return mix(mix(hs(i, j), hs(i + 1, j), u), mix(hs(i, j + 1), hs(i + 1, j + 1), u), v); }, fb = (x, y, n = 4) => { let s = 0, a = .5; for (let k = 0; k < n; k++) { s += vn(x, y) * a; a *= .5; const t = x * 1.6 + y * 1.2 + 7.1; y = y * 1.6 - x * 1.2 + 3.7; x = t; } return s / (1 - a * 2); };
export const HANI = [-1960, 1960, -2060, 480], IKE = [430, -860, 170, 37.4];
const TOU = [[560, 210], [330, 260], [150, 390], [-90, 440], [-420, 400], [-640, 250], [-740, 60], [-240, 480], [470, -190], [640, -330], [300, -470], [400, -330]];
const hako = (x, z, a, b, c, d) => { const X = Math.max(a - x, x - b), Z = Math.max(c - z, z - d); return X > 0 && Z > 0 ? -H(X, Z) : -Math.max(X, Z); };
/** 北の陸の縁からの距離 */
export function kita(x, z) { const a = Math.atan2(x / 1800, (z + 760) / 1120), r = H(x / 1800, (z + 760) / 1120), e = (1.0 + .16 * (fb(Math.sin(a) * 2.6 + 5, Math.cos(a) * 2.6 + 9) - .5) * 2 - r) * 1120, b = Math.max(-690 - x, x - 740, -272 - z), n = (fb(x / 90 + 31, z / 90 + 17, 3) - .5) * 70; return Math.min(e + n, b + n * ss(330, 520, Math.abs(x + 30)) * .8); }
/** 都の下の岩盤 */
export function ban(x, z) { let m = Math.max(hako(x, z, -640, 372, -340, 346), hako(x, z, 340, 662, -26, 26)); for (const [a, b] of TOU) m = Math.max(m, 24 - H(x - a, z - b)); return m + (fb(x / 46 + 3, z / 46 + 8, 3) - .5) * 26 + 6; }
export const kishi = (x, z) => Math.max(kita(x, z), ban(x, z));
function oka(x, z) {
  const to = ss(-306, -470, z) , yc = mix(39.86, 33.86, ss(-122, -70, x)), n = fb(x / 430 + 2, z / 430 + 4), q = fb(x / 120 + 9, z / 120 + 1, 3), y = ss(-820, -1500, z), r = 1 - Math.abs(fb(x / 330 + 40, z / 330 + 12) * 2 - 1); let h = 40 + (n - .5) * 96 + (q - .5) * 16 + y * (r * r * 250 + 26); h = Math.max(h, 8 + (n - .5) * 10);
  h = mix(yc, h, Math.max(to, ss(420, 640, Math.abs(x + 30)))); const d = H(x - IKE[0], (z - IKE[1]) * 1.35) + (q - .5) * 60; h = mix(Math.min(h, IKE[3] - .55), h, ss(IKE[2] - 8, IKE[2] + 90, d)); return h; }
/** 上の面。陸でなければ null */
export function ue(x, z) { if (x < HANI[0] || x > HANI[1] || z < HANI[2] || z > HANI[3]) return null; const a = kita(x, z); if (a > 0) { const h = oka(x, z), m2 = a < 60 ? ban(x, z) : 0, k = ss(0, 24, a); return m2 > 0 ? mix(-72, h, k) : h - 9 * Math.exp(-a / 3.2); } return ban(x, z) > 0 ? -72 + (fb(x / 30, z / 30, 2) - .5) * 5 : null; }
/** 下の面：縁で上とつながり、内へ向かって垂れる */
export function sita(x, z, m, t0) { const n = fb(x / 150 + 60, z / 150 + 21), g = fb(x / 48 + 6, z / 48 + 2, 3); return Math.min(t0, 40) - (1 - Math.exp(-m / 210)) * (260 + 330 * n) - Math.min(m, 40) * 1.1 * g - (g - .5) * Math.min(60, m); }
/** 都の床の下では、上の面を見せない（床より必ず低い） */
const kata = (x0, z0, s, n, shita) => { // 一枚。縁を跨ぐ升は、縁の上へ点を寄せる
  const w = n + 1, P = [], N = [], K = [], I = [], T = new Float32Array(w * w), M = new Float32Array(w * w), X = new Float32Array(w * w), Z = new Float32Array(w * w), st = s / n;
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = j * w + i; X[o] = x0 + i * st; Z[o] = z0 + j * st; M[o] = kishi(X[o], Z[o]); }
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = j * w + i; if (M[o] > 0) continue; let ok = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const p = i + a, q = j + b; if (p >= 0 && q >= 0 && p < w && q < w && M[q * w + p] > 0) { ok = 1; break; } } if (!ok) { M[o] = -1e9; continue; } const e = 2; for (let k = 0; k < 4; k++) { const m = kishi(X[o], Z[o]), gx = (kishi(X[o] + e, Z[o]) - m) / e, gz = (kishi(X[o], Z[o] + e) - m) / e, l = gx * gx + gz * gz; if (l < .02) break; const d = clamp((.3 - m) / l, -st, st); X[o] += gx * d; Z[o] += gz * d; } M[o] = -1; }
  for (let o = 0; o < w * w; o++) { if (M[o] === -1e9) { T[o] = -1e9; continue; } const m = Math.max(M[o], .01), t = ue(X[o], Z[o]) ?? ue(X[o] * .999, Z[o]) ?? -72; T[o] = shita ? (M[o] < 0 ? t : sita(X[o], Z[o], m, t)) : t; }
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = j * w + i; P.push(X[o], T[o] === -1e9 ? 0 : T[o], Z[o]); const l = i ? o - 1 : o, r = i < n ? o + 1 : o, u = j ? o - w : o, d = j < n ? o + w : o, ok = v => T[v] > -1e8 ? v : o, a = ok(l), b = ok(r), c = ok(u), e = ok(d); let nx = -(T[b] - T[a]) / ((X[b] - X[a]) || 1), nz = -(T[e] - T[c]) / ((Z[e] - Z[c]) || 1), ny = 1; if (shita) { nx = -nx; nz = -nz; ny = -1; } const q = H(nx, ny, nz); N.push(nx / q, ny / q, nz / q); K.push(shita ? 0 : 1); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; for (const t of [[a, c, b], [b, c, d]]) if (t.every(v => T[v] > -1e8)) I.push(...(shita ? [t[0], t[2], t[1]] : t)); }
  if (!I.length) return null; if (!shita) { const e = st * .5, S = (a, b) => { const o = P.length / 3; for (const v of [a, b]) { P.push(P[v * 3], P[v * 3 + 1] - e * 2, P[v * 3 + 2]); N.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); K.push(1); } I.push(a, o, b, b, o, o + 1, a, b, o, b, o + 1, o); }; for (let i = 0; i < n; i++) for (const [a, b] of [[i, i + 1], [n * w + i, n * w + i + 1], [i * w, i * w + w], [i * w + n, i * w + n + w]]) if (T[a] > -1e8 && T[b] > -1e8) S(a, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('ue', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g; };
export { kata };
function shitsu() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), u = { tC: TEX.tC, tN: TEX.tN, lt: { value: 0 }, lr: { value: 0 } }; m.world = 1; m.kawaru = () => { u.lt.value = layerOf('turf').value; u.lr.value = layerOf('rock').value; };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ue; varying float vE; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vE=ue; vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tC,tN; uniform float lt,lr; varying float vE; varying vec3 vWN;')
      .replace('#include <map_fragment>', `vec3 wN=normalize(vWN), wp=vFogW-vec3(0.,900.,-3120.); float ud=distance(vFogW,cameraPosition); gTk=vE>.5?vec2(.97,.52):vec2(.42,.62);
        vec2 ru=abs(wN.x)>abs(wN.z)?wp.zy:wp.xy; if(abs(wN.y)>.75) ru=wp.xz; vec3 rk=texture(tC,vec3(ru/9.,lr)).rgb*texture(tC,vec3(ru/47.+.3,lr)).rgb*3.6; float so=vn(vec2(wp.y*.34+vn(wp.xz*.05)*5.,3.)); rk*=vec3(.96,.90,.82)*(.72+.5*so);
        vec3 gr=mix(texture(tC,vec3(wp.xz/2.6,lt)).rgb,texture(tC,vec3(wp.xz/31.,lt)).rgb,smoothstep(14.,90.,ud)*.75); float a1=vn(wp.xz*.013), a2=vn(wp.xz*.06+4.), a3=vn(wp.xz*.5); gr*=mix(vec3(.60,.86,.34),vec3(1.10,.98,.38),smoothstep(.35,.75,a1*.7+a2*.3))*(.82+.36*a3);
        float k=smoothstep(.70,.84,wN.y+(a3-.5)*.12+(a2-.5)*.10)*step(.5,vE); if(vE>.5) k=max(k,smoothstep(.45,.75,wN.y)*smoothstep(.55,.75,a2)*.7); else rk=mix(rk,rk*vec3(.52,.68,.40),smoothstep(-150.,10.,wp.y)*smoothstep(.45,.7,a2)); diffuseColor.rgb=mix(rk,gr,k);`)
      .replace('#include <normal_fragment_maps>', 'if(k<.95){ vec3 q=vFogW*.55; vec3 b=vec3(vn(q.zy)-.5,(vn(q.xz+9.)-.5)*.6,vn(q.xy+4.)-.5); normal=normalize(normal+mat3(viewMatrix)*b*.75*(1.-k)*smoothstep(260.,20.,ud)); }'); }; m.customProgramCacheKey = () => 'tktairiku'; return m;
}
const S = 256, NAMI = [[210, 64], [760, 16], [1e9, 5]];
export class Tairiku {
  constructor(R) { this.R = R; this.root = new THREE.Group(); this.root.position.set(O.x, O.y, O.z); this.m = shitsu(); this.T = []; for (let x = -2048; x < 2048; x += S) for (let z = -2048; z < 512; z += S) { let on = 0; for (let i = 0; i <= 8 && !on; i++) for (let j = 0; j <= 8; j++) if (kishi(x + i * 32, z + j * 32) > -20) { on = 1; break; } if (on) this.T.push({ x, z, g: [], m: null, L: -1 }); }
    this.w = new THREE.Mesh(new THREE.CircleGeometry(IKE[2] + 60, 48).rotateX(-Math.PI / 2).scale(1, 1, .8), new THREE.MeshStandardMaterial({ color: 0x3a5a66, roughness: .06, metalness: .55 })); this.w.position.set(IKE[0], IKE[3], IKE[1]); this.root.add(this.w); }
  /** 近い升は細かく。一コマに一枚だけ作る（待つ時は全部） */
  tick(p, zenbu) { this.m.kawaru(); const x = p.x - O.x, z = p.z - O.z; let n = zenbu ? 1e9 : 1, left = 0; const D = this.T.map(t => [H(Math.max(Math.abs(x - t.x - S / 2) - S / 2, 0), Math.max(Math.abs(z - t.z - S / 2) - S / 2, 0)), t]).sort((a, b) => a[0] - b[0]);
    for (const [d, t] of D) { let L = NAMI.findIndex(q => d < q[0]); if (t.L >= 0 && t.L < L && d < NAMI[t.L][0] * 1.15) L = t.L; if (L === t.L) continue; if (!t.g[L]) { if (n-- <= 0) { left++; continue; } const N = NAMI[L][1]; t.g[L] = [kata(t.x, t.z, S, N, 0), t.b ??= kata(t.x, t.z, S, 12, 1)]; } if (t.m) for (const m of t.m) m.removeFromParent(); if (t.L === 0) { t.g[0][0]?.dispose(); t.g[0] = null; } t.L = L; t.m = t.g[L].map((g, i) => { if (!g) return null; const m = new THREE.Mesh(g, this.m); m.receiveShadow = true; m.matrixAutoUpdate = false; this.root.add(m); return m; }).filter(Boolean); this.root.updateMatrixWorld(true); }
    return left; }
}
/** 大陸に置く物（部品の名 → [x,y,z,向き,大きさ,幅,空,返り]）と、その当たり。森・崩れた遺跡 */
export function oku() {
  const o = {}, c = [], put = (k, x, z, a, s, r = 0, h = 6, dy = 0) => { const y = ue(x, z); if (y === null) return; (o[k] ??= []).push([x, +(y + dy).toFixed(2), z, a, s, 1, .92, .5]); if (r) c.push([x, z, r, y - 2, y + h, 0]); }, tai = (x, z) => H(ue(x + 3, z) - ue(x - 3, z), ue(x, z + 3) - ue(x, z - 3)) / 6;
  for (let i = -74; i < 74; i++) for (let j = -80; j < 16; j++) { const u = hs(i + 500, j + 900), v = hs(i + 77, j + 31), x = +(i * 25 + (u - .5) * 22).toFixed(1), z = +(j * 25 + (v - .5) * 22).toFixed(1), m = kita(x, z); if (m < 16 || z > -350 && Math.abs(x) < 700) continue; const mori = fb(x / 210 + 70, z / 210 + 33, 3), w = hs(i + 9, j + 5); if (mori < .52 || w > (mori - .5) * 7 || H(x - IKE[0], (z - IKE[1]) * 1.35) < IKE[2] + 34 || Math.abs(x + 5) < 15) continue; if (tai(x, z) > .55) continue; put(w < .06 || mori < .56 ? 'itosugi' : 'ki', x, z, u * 6.28, 1.7 + v * 1.7, .7, 6, -.15); }
  // 遺跡の輪：丘ごとに、立つ柱・折れた並びが違う
  for (const [i, [x, z, r, n, k]] of [[0, -470, 26, 10, 'hashira'], [-620, -640, 34, 14, 'sekichuu'], [840, -560, 30, 12, 'hashira'], [-980, -240, 22, 8, 'zou_tsurugi'], [120, -1150, 40, 16, 'hashira'], [980, -60, 26, 9, 'sekichuu'], [-260, -1040, 24, 9, 'zou_inori'], [-1180, -900, 30, 12, 'hashira'], [1210, -1000, 34, 13, 'zou_tsurugi']].entries()) for (let q = 0; q < n; q++) { if (hs(i * 40 + q, 3) < .3) continue; const a = q / n * 6.283; put(k, +(x + Math.sin(a) * r).toFixed(1), +(z + Math.cos(a) * r).toFixed(1), a + Math.PI, 1 + hs(q, i) * .5, k === 'hashira' ? .9 : 1.5, 9, -.25); }
  return { o, c };
}
