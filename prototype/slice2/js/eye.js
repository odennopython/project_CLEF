// eye.js：飆の専用の世界・案 A「眼の中の浮き街」の 1 版目（白い昼の辻、docs/150 §19、docs/173）。?tworld=1&eye=1（stage=1）の時だけ働く。
//   区間＝宙に浮いた 1 枚の長い欠片（約 184m）。欠片と欠片の間は 6m の割れ目で、組の間に跳んで渡る（地形の段の型 jump。落ちない）。
//   部品（P1〜P5）は欠片の上の面と縁の物の違い：P1 舗装、P2 線路が埋まった道、P3 板張り、P4 庭と石畳、P5 屋根の上。
//   土台（舗装・縁の割れ・裏の土・縁の剥がれ物）は B.p、部品の重ねは B.t2〜t5（辻風の部品の枠・影・口をそのまま使う。docs/160）。
//   絵は前もって焼いた assets/eye/atlas.webp（tools/eye_bake.js）。空は眼の shader（絵を持たない）。光は uniform だけで切り替える（defines を変えない）。
import * as THREE from 'three';
import { TSUJI } from './tsuji.js';
import { eyeUV, EYE_CELLS as C } from './eyepaint.js';

const R = window.RIDE = window.RIDE || {}, Q = R.query || new URLSearchParams(location.search);
export const EYE = TSUJI && Q.get('eye') === '1';
export const EYE_GAP = 6;   // 欠片の間の割れ目（m）

// 絵の地図：読み込みは import の時に始める（世界を組む時には読み終わっていない事がある。三の絵は読み終わった時に GPU へ送る）
export const EYE_TEX = EYE ? new THREE.TextureLoader().load('assets/eye/atlas.webp') : null;
if (EYE_TEX) { EYE_TEX.colorSpace = THREE.SRGBColorSpace; EYE_TEX.anisotropy = 8; EYE_TEX.userData.bytes = 2048 * 1024 * 4 * 1.33; }

// ── 光（白い昼）：日は真上寄り（眼の穴から）。雲の海の照り返しで陰は明るい青灰 ──
export const EYE_LOOK = {
  noon: { sunDir: [0.3, 0.86, -0.42], sun: [2.5, 2.45, 2.3], sky: [0.34, 0.42, 0.58], gnd: [0.36, 0.4, 0.47], warm: [0.1, 0.1, 0.12], fog: 0.0016,
    top: '#2f73c8', mid: '#86b6ea', hor: '#e8f1f8', seaL: '#ffffff', seaS: '#b8c9df', wallL: '#ffffff', wallS: '#9db3d2', wallK: 0.15 },
};

// ── 欠片の形 ──
const mul = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 回した箱：中心 c、半長 h、向き（y・x・z の順）。上の面 uvT、横の面 uvS
function obox(b, c, h, ry, rx, rz, uvT, uvS, col) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
  const T = (x, y, z) => { x *= h[0]; y *= h[1]; z *= h[2]; let x1 = x * cz - y * sz, y1 = x * sz + y * cz; let y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx; return [c[0] + x1 * cy + z2 * sy, c[1] + y2, c[2] - x1 * sy + z2 * cy]; };
  const F = [[[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1], uvS, 0.82], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1], uvS, 0.7], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], uvS, 0.92],
    [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1], uvS, 0.66], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], uvT, 1.06], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], uvS, 0.45]];
  for (const [a, bb, cc, d, uv, k] of F) b.quad(T(...a), T(...bb), T(...cc), T(...d), uv, col.map((v) => v * k));
}

// 1 区間ぶんの欠片（区間の頭 z0＝26 から長さ P−GAP）。土台は B.p、部品の重ねは B.t2〜t5
export function buildEyeWorld({ B, period }) {
  const P = period, Z0 = 26, ZB = Z0 - P + EYE_GAP, r = mul(9147), rr = (a, b) => a + (b - a) * r(), stat = { tris0: B.p.i.length / 3, debris: 0 };
  const DZ = 4, nz = Math.ceil((Z0 - ZB) / DZ); const zs = []; for (let i = 0; i <= nz; i++) zs.push(Math.max(ZB, Z0 - i * DZ));
  // 縁の半分の幅（左右別）：ゆっくりのうねり＋割れのぎざぎざ。主人公の道（|x|＜4）から縁まで 3m 以上（docs/150 §19.8 の 2）
  const wave = (z, ph) => Math.sin(z * 0.031 + ph) * 1.4 + Math.sin(z * 0.083 + ph * 2.3) * 0.7;
  const WL = zs.map((z, i) => 8.6 + wave(z, 1.3) + (i % 2 ? rr(-0.7, 0.2) : rr(-0.2, 0.7))), WR = zs.map((z, i) => 8.6 + wave(z, 4.1) + (i % 2 ? rr(-0.7, 0.2) : rr(-0.2, 0.7)));
  const KEEL = zs.map((z) => 14 + Math.sin(z * 0.05) * 3 + rr(-1.5, 1.5));
  // 上の面：4m の升ごとに 1 枚（絵の升と同じ大きさ）。x の升の境は 4 の倍数、両端は縁
  const top = (b, cell, z0i, z1i, xl, xr, y, colF) => { for (let i = z0i; i < z1i; i++) { const za = zs[i], zb = zs[i + 1], aL = -WL[i], aR = WR[i], bL = -WL[i + 1], bR = WR[i + 1];
      const lo = Math.max(xl, Math.min(aL, bL)), hi = Math.min(xr, Math.max(aR, bR)); for (let x0 = Math.floor(lo / 4) * 4; x0 < hi; x0 += 4) { const x1 = x0 + 4;
        const ca = Math.max(x0, xl, aL), cb = Math.min(x1, xr, aR), da = Math.max(x0, xl, bL), db = Math.min(x1, xr, bR); if (cb - ca < 0.05 && db - da < 0.05) continue;
        const u0 = (Math.min(ca, da) - x0) / 4, u1 = (Math.max(cb, db) - x0) / 4, v0 = ((Z0 - za) % 4) / 4, v1 = v0 + (za - zb) / 4, col = colF ? colF(x0, za) : [1, 1, 1];
        let su = [Math.max(0, u0), Math.max(0, Math.min(0.999, 1 - v1)), Math.min(1, u1), Math.min(1, 1 - v0)]; const h = ((x0 * 73856093) ^ (i * 19349663)) >>> 0; if (h & 1) su = [1 - su[2], su[1], 1 - su[0], su[3]]; if (h & 2) su = [su[0], 1 - su[3], su[2], 1 - su[1]];   /* 升ごとに絵を裏返す（同じ升の模様の格子を崩す） */
        const uv = eyeUV(cell, su); if (h & 1) { const t = uv[0]; uv[0] = uv[2]; uv[2] = t; } if (h & 2) { const t = uv[1]; uv[1] = uv[3]; uv[3] = t; }
        b.quad([ca, y, za], [cb, y, za], [db, y, zb], [da, y, zb], uv, col, 0, [0, 1, 0]); } } };
  // 土台の舗装（全面）。石と継ぎの色を升ごとに少し振る
  top(B.p, C.asphalt, 0, nz, -99, 99, 0, () => { const k = rr(0.9, 1.06); return [k, k, k * 1.01]; });
  // 剥げた白線：道の真ん中に 3m の破線（8m ごと、3 割は剥げて無い・短い）
  for (let z = Z0 - 2; z > ZB + 3; z -= 8) { if (r() < 0.3) continue; const L = rr(1.2, 3), w = 0.09; B.p.quad([-w, 0.008, z], [w, 0.008, z], [w, 0.008, z - L], [-w, 0.008, z - L], eyeUV(C.wall, [0.06, 0.12, 0.14, 0.3]), [1.05, 1.05, 1.02], 0, [0, 1, 0]); }
  // 縁の割れ（縁から 0.4m の内に、暗い割れの縁取り）と、裏の土の側面・下へ細る腹（断面の輪を z ごとに繋ぐ）
  const soil = (sub) => eyeUV(C.soil, sub);
  const ring = (i) => { const L = -WL[i], Rr = WR[i], K = KEEL[i]; return [[L, 0], [L + 0.25, -2.4], [L * 0.72, -6], [L * 0.38, -K * 0.7], [0, -K], [Rr * 0.38, -K * 0.7], [Rr * 0.72, -6], [Rr - 0.25, -2.4], [Rr, 0]]; };
  for (let i = 0; i < nz; i++) { const a = ring(i), b = ring(i + 1), za = zs[i], zb = zs[i + 1];
    for (let j = 0; j < a.length - 1; j++) { const side = j === 0 || j === a.length - 2, sub = side ? [0, 0, 1, 0.42] : [0, 0.4 + (j % 3) * 0.18, 1, 0.58 + (j % 3) * 0.18], k = side ? 1 : 0.62 - Math.abs(j - 3.5) * 0.04;
      B.p.quad([b[j][0], b[j][1], zb], [b[j + 1][0], b[j + 1][1], zb], [a[j + 1][0], a[j + 1][1], za], [a[j][0], a[j][1], za], soil(sub), [k, k, k]); } }   // 外向き（z が減る向きの帯を、外から見て反時計回り）
  // 両端（割れ目に面する所）：断面を扇で閉じる＋土の側面
  for (const [i, zz, s] of [[0, Z0, 1], [nz, ZB, -1]]) { const a = ring(i); for (let j = 0; j < a.length - 1; j++) { const p0 = [a[j][0], a[j][1], zz], p1 = [a[j + 1][0], a[j + 1][1], zz], c0 = [0, -2.4, zz]; if (s > 0) B.p.quad(p1, p0, c0, c0, soil([0, 0.1, 1, 0.5]), [0.85, 0.85, 0.85]); else B.p.quad(p0, p1, c0, c0, soil([0, 0.1, 1, 0.5]), [0.85, 0.85, 0.85]); } }
  // 縁の剥がれ物（土台）：壁の欠け・電柱・ガードレールの切れ端・看板の面・屋根の欠け。主人公の道の外（|x|＞縁−3.2）に、10〜24m おき
  const WALL = eyeUV(C.wall), WALLS = eyeUV(C.wall, [0, 0, 0.12, 1]), ROOF = eyeUV(C.roof), RAIL = eyeUV(C.wall, [0, 0.94, 1, 1]);
  for (let z = Z0 - 8; z > ZB + 6; z -= rr(10, 24)) for (const s of [-1, 1]) { if (r() < 0.25) continue; const i = Math.min(nz, Math.max(0, Math.round((Z0 - z) / DZ))), edge = s < 0 ? -WL[i] : WR[i], x = edge - s * rr(1.0, 2.6), k = r();
    if (k < 0.3) { obox(B.p, [x, rr(0.6, 1.4), z], [rr(1.6, 3.2), rr(1.2, 2.2), 0.12], rr(-0.5, 0.5) + (s > 0 ? 1.57 : -1.57), rr(-0.3, 0.3), s * rr(0.15, 0.5), WALLS, WALL, [1, 1, 1]); }   // 壁の欠け（斜め）
    else if (k < 0.5) { obox(B.p, [x, 3.2, z], [0.14, 4.4, 0.14], 0, rr(-0.25, 0.25), s * rr(0.2, 0.7), RAIL, RAIL, [0.55, 0.55, 0.58]); obox(B.p, [x - s * 0.6, 6.4, z], [1.1, 0.06, 0.06], 0, 0, s * rr(0.2, 0.6), RAIL, RAIL, [0.4, 0.4, 0.42]); }   // 電柱（傾く）と腕木
    else if (k < 0.7) { for (let q = 0; q < 3; q++) obox(B.p, [x, 0.55, z - q * 1.9], [0.04, 0.16, 0.95], rr(-0.2, 0.2), 0, s * rr(0, 0.3), RAIL, RAIL, [0.9, 0.9, 0.92]); obox(B.p, [x, 0.3, z - 1.9], [0.05, 0.3, 0.05], 0, 0, 0, RAIL, RAIL, [0.7, 0.7, 0.72]); }   // ガードレールの切れ端
    else if (k < 0.85) { obox(B.p, [x, rr(1.0, 2.0), z], [rr(1.8, 3.0), 0.12, rr(1.6, 2.6)], rr(0, 3), rr(-0.5, 0.5), s * rr(0.3, 0.8), ROOF, eyeUV(C.wall, [0, 0, 1, 0.05]), [1, 1, 1]); }   // 屋根の欠け（瓦の面）
    else { obox(B.p, [x, 0.9, z], [0.5, 0.9, 0.4], rr(0, 3), 0, s * rr(0, 0.25), eyeUV(C.wall, [0.62, 0.3, 0.85, 0.48]), eyeUV(C.wall, [0.62, 0.3, 0.85, 0.48]), [0.62, 0.8, 0.95]); }   // 自販機ほどの箱
    stat.debris++; }
  // ── 部品の重ね（区間の中ほど 12〜150m に、別の面を 1.5cm 上に貼る）──
  const zi = (z) => Math.min(nz, Math.max(0, Math.round((Z0 - z) / DZ))), mid0 = zi(Z0 - 12), mid1 = zi(Z0 - 150);
  // P2 線路：道の真ん中に 1 本（枕木と砂利）＋縁に転がる車両の欠け
  top(B.t2, C.rail, mid0, mid1, -2, 2, 0.015);
  for (const z of [Z0 - 40, Z0 - 110]) { const s = z > Z0 - 70 ? 1 : -1, i = zi(z), x = s * ((s > 0 ? WR[i] : WL[i]) - 2.4); obox(B.t2, [x, 1.4, z], [1.35, 1.4, 6.5], rr(-0.2, 0.2), 0, s * 0.35, eyeUV(C.wall, [0, 0, 1, 0.1]), eyeUV(C.wall, [0.55, 0.25, 0.95, 0.5]), [0.62, 0.74, 0.86]); }
  // P3 板張り：全面の板張り＋板の山
  top(B.t3, C.deck, mid0, mid1, -99, 99, 0.015);
  for (let z = Z0 - 30; z > Z0 - 140; z -= 36) for (const s of [-1, 1]) { const i = zi(z), x = s * ((s > 0 ? WR[i] : WL[i]) - 1.8); for (let q = 0; q < 4; q++) obox(B.t3, [x + rr(-0.3, 0.3), 0.12 + q * 0.16, z + rr(-0.4, 0.4)], [0.5, 0.07, 1.8], rr(-0.3, 0.3), 0, 0, eyeUV(C.deck), eyeUV(C.deck), [1, 1, 1]); }
  // P4 庭：全面の土と苔、道の真ん中は石畳の小径
  top(B.t4, C.garden, mid0, mid1, -99, -2.5, 0.015); top(B.t4, C.garden, mid0, mid1, 2.5, 99, 0.015); top(B.t4, C.stone, mid0, mid1, -2.5, 2.5, 0.015);
  for (let z = Z0 - 24; z > Z0 - 146; z -= 22) for (const s of [-1, 1]) { const i = zi(z), x = s * ((s > 0 ? WR[i] : WL[i]) - 1.6); obox(B.t4, [x, 0.45, z], [0.7, 0.45, 0.7], rr(0, 3), 0, 0, eyeUV(C.stone), eyeUV(C.stone), [0.95, 0.95, 0.95]); }   // 石灯籠の台ほどの石
  // P5 屋根の上：全面の瓦＋棟（道の両脇に低い棟）
  top(B.t5, C.roof, mid0, mid1, -99, 99, 0.015);
  for (const s of [-1, 1]) for (let i = mid0; i < mid1; i++) { const za = zs[i], zb = zs[i + 1], x = s * 5.4; obox(B.t5, [x, 0.18, (za + zb) / 2], [0.25, 0.18, (za - zb) / 2], 0, 0, 0, eyeUV(C.roof, [0, 0, 1, 0.2]), eyeUV(C.roof, [0, 0, 1, 0.2]), [0.8, 0.82, 0.86]); }
  stat.tris = (B.p.i.length / 3) - stat.tris0;
  return stat;
}

// ── 空：眼の穴（真上の青）、円く立つ雲の壁、地平の下の雲の海（その場で描く。絵を持たない）。docs/150 §19 の A、ED の試しの画（tools/eye_mock.js）の塗りを元にした ──
export function makeEyeSky(look = EYE_LOOK.noon) {
  const col = (c) => new THREE.Color(c), sd = new THREE.Vector3(...look.sunDir).normalize();
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { top: { value: col(look.top) }, mid: { value: col(look.mid) }, hor: { value: col(look.hor) }, lit: { value: col(look.wallL) }, sh: { value: col(look.wallS) }, sea: { value: col(look.seaL) }, seaSh: { value: col(look.seaS) }, sd: { value: sd }, k: { value: look.wallK }, uT: { value: 0 } },
    vertexShader: 'varying vec3 vd; void main(){ vd = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, mid, hor, lit, sh, sea, seaSh, sd; uniform float k, uT; varying vec3 vd;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0., w = 0.5; for (int i = 0; i < 5; i++){ a += w * n2(p); p *= 2.03; w *= 0.5; } return a; }
      void main(){ vec3 d = normalize(vd); float y = d.y, a = atan(d.z, d.x) + uT * 0.004;
        vec3 c = mix(hor, mid, smoothstep(0.02, 0.32, y)); c = mix(c, top, smoothstep(0.3, 0.85, y));
        // 眼の壁：地平の上の帯（上の縁は積雲の盛り上がり）。画の上 3 割に壁の縁が入るように高めに立てる
        float edge = 0.30 + 0.12 * k + 0.17 * (fbm(vec2(a * 3.0, 1.7)) - 0.5) + 0.07 * (fbm(vec2(a * 11.0, 4.1)) - 0.5);
        float inWall = smoothstep(edge + 0.014, edge - 0.014, y) * smoothstep(-0.22, -0.03, y);
        vec2 q = vec2(a * 6.0, y * 11.0); float f0 = fbm(q) * 0.65 + fbm(q * 2.7) * 0.35, f1 = fbm(q + vec2(0.0, 0.18)) * 0.65 + fbm((q + vec2(0.0, 0.18)) * 2.7) * 0.35;
        float l = clamp(0.55 + (f0 - f1) * 5.0 + (y - edge + 0.1) * 2.0, 0., 1.);
        vec3 wc = l > 0.55 ? lit : (l > 0.3 ? mix(sh, lit, 0.62) : mix(sh, lit, 0.25)); wc = mix(wc, wc * 0.62, k * smoothstep(0.1, -0.1, y));
        c = mix(c, wc, inWall);
        c += vec3(1.0, 0.98, 0.92) * 0.22 * smoothstep(0.014, 0.0, abs(y - edge)) * (0.5 + 0.5 * dot(normalize(vec2(d.x, d.z) + 1e-4), normalize(vec2(sd.x, sd.z) + 1e-4)));
        // 雲の海（地平の下）：明るい地と、うねりの影の塊
        if (y < 0.0) { float g = fbm(vec2(d.x, d.z) / (-y + 0.04) * 1.4 + vec2(0.0, uT * 0.002)); vec3 s = g > 0.56 ? sea : (g > 0.45 ? mix(seaSh, sea, 0.6) : seaSh); c = mix(mix(hor, s, smoothstep(0.0, -0.07, y)), c, inWall * smoothstep(-0.03, 0.0, y)); }
        float s2 = max(dot(d, sd), 0.); c += vec3(1.0, 0.97, 0.9) * (pow(s2, 900.) * 3. + pow(s2, 30.) * 0.22);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.userData.eyeSky = true; return { mesh, mat: m };
}

// ── 宙の欠片：近い（20〜60m）・遠い群れ。インスタンスの箱（3 つの大きさ）。カメラの z に合わせて巡らせる（視差で速さが出る） ──
export function makeEyeDebris(look = EYE_LOOK.noon) {
  const sd = new THREE.Vector3(...look.sunDir).normalize(), r = mul(4242), rr = (a, b) => a + (b - a) * r(), grp = new THREE.Group(), sets = [];
  const mat = new THREE.ShaderMaterial({ uniforms: { sd: { value: sd }, fogC: { value: new THREE.Color(look.hor) }, map: { value: EYE_TEX } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec2 vU; attribute vec4 aUV; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vP = w.xyz; vU = aUV.xy + uv * aUV.zw; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sd, fogC; uniform sampler2D map; varying vec3 vN; varying vec3 vP; varying vec2 vU; void main(){ vec3 a = texture2D(map, vU).rgb; float l = 0.55 + 0.6 * max(dot(vN, sd), 0.0) + 0.15 * max(-vN.y, 0.0); vec3 c = a * l; float f = 1.0 - exp(-length(vP - cameraPosition) * 0.0045); gl_FragColor = vec4(mix(c, fogC, clamp(f, 0.0, 0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  const cells = [eyeUV(C.wall), eyeUV(C.roof), eyeUV(C.soil), eyeUV(C.asphalt), eyeUV(C.deck)];
  for (const [n, s0, s1, rad0, rad1, y0, y1, spin] of [[26, 2, 6, 22, 70, -18, 30, 0.25], [40, 4, 12, 80, 220, -60, 70, 0.08], [14, 12, 26, 240, 420, -120, 140, 0.03]]) {
    const g = new THREE.BoxGeometry(1, 1, 1), uvA = new Float32Array(n * 4), im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false;
    const items = []; for (let i = 0; i < n; i++) { const side = r() < 0.5 ? -1 : 1, c = cells[Math.floor(r() * cells.length)]; uvA.set([c[0], c[1], c[2] - c[0], c[3] - c[1]], i * 4);
      items.push({ x: side * rr(rad0, rad1), y: rr(y0, y1), z: rr(0, 900), s: [rr(s0, s1), rr(s0, s1) * rr(0.25, 0.8), rr(s0, s1)], rot: new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6)), w: rr(-spin, spin) }); }
    g.setAttribute('aUV', new THREE.InstancedBufferAttribute(uvA, 4)); grp.add(im); sets.push({ im, items }); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const update = (camZ, t) => { for (const { im, items } of sets) { items.forEach((it, i) => { const z = camZ + 150 - ((((camZ + 150 - it.z) % 900) + 900) % 900);   /* 世界に据えた z（900m ごとに巡る）。カメラの前 750m〜後ろ 150m */ v.set(it.x, it.y + Math.sin(t * 0.3 + i) * 0.6, z); q.setFromEuler(new THREE.Euler(it.rot.x + t * it.w, it.rot.y + t * it.w * 0.7, it.rot.z)); sc.set(...it.s); im.setMatrixAt(i, m4.compose(v, q, sc)); }); im.instanceMatrix.needsUpdate = true; } };
  return { group: grp, update, mat };
}
