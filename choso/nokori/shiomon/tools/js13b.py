"""棺の竿の布の作り直し（便13Aの直し）。 python3 js13b.py <game/js>   mech/acts.js の shiraNuno だけを入れ替える。二度回しても同じ"""
import sys,os
f=sys.argv[1]+'/mech/acts.js';s=open(f).read();a=s.index('/** 棺の頭に立てた竿と');b=s.index('/** 音のする棺。中から')
NEW=r"""/** 棺の頭に立てた竿と、生成りの布。遠くからは布しか見えないので、叩く音と一緒に、綱でつながった布が跳ねる。蓋が開くと、もう跳ねず、垂れる */
let NUNO = null; const nunoMat = () => { // 潮と塩で汚れた生成り。織り目・染み・裂けた端を一枚の絵に（横 u＝竿から先へ 3.3m、縦 v＝上から下へ 0.78m）
  if (NUNO) return NUNO; const w = 768, h = 192, a = new Uint8Array(w * h * 4), N = (x, y) => vn(x, y), fb = (x, y) => N(x, y) * .55 + N(x * 2.1 + 7, y * 2.1) * .3 + N(x * 4.3, y * 4.3 + 3) * .15, ss = (a, b, x) => sm((x - a) / (b - a)), enc = c => Math.round(255 * clamp(c, 0, 1) ** (1 / 2.2));
  const rip = [[.16, .13, .05], [.33, .40, .075], [.47, .10, .03], [.61, .23, .10], [.86, .31, .05]]; /* 高さ・長さ・開き */
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, k = (j * w + i) * 4, X = u * 3.3, Y = v * .78;
    const warp = .5 + .5 * Math.sin(i * 1.75 + N(i * .05, j * .02) * 5), weft = .5 + .5 * Math.sin(j * 1.9 + N(i * .02, j * .06) * 5), slub = N(X * 3, Y * 70) * .5 + N(X * 60, Y * 4) * .5; let L = .80 + .10 * warp + .12 * weft + .34 * (slub - .5);
    const dirt0 = ss(.42, .78, fb(X * 1.3 + 4, Y * 3.2)) * .80 + ss(.55, 1, u) * .42 + ss(.66, 1, v) * .45, ed = fb(X * 1.1 + 20, Y * 2.4 + 5) + (N(X * 31, Y * 44) - .5) * .05 - .52, salt = (ed > 0 ? Math.exp(-ed / .035) : Math.exp(-((ed / .010) ** 2))) * (.12 + .75 * ss(.35, .8, N(X * 7 + 3, Y * 11))) * .8 + ss(.60, .85, fb(X * 2.2 + 40, Y * 5) + (N(X * 50, Y * 60) - .5) * .12) * .30, seam = v < .07 || u < .012 ? .80 : 1, sew = Math.abs(v - .075) < .008 && Math.sin(i * .55) > 0 ? .6 : 1;
    const dirt = dirt0 + (ed > 0 ? .20 + .42 * ss(0, .12, ed) : 0); /* 潮をかぶった側は濃い */
    const c = [.60, .555, .465], d = [.235, .20, .15], e = [.80, .78, .735]; for (let q = 0; q < 3; q++) { let r = c[q] + (d[q] - c[q]) * clamp(dirt, 0, 1); r += (e[q] - r) * clamp(salt, 0, 1); a[k + q] = enc(r * L * seam * sew); }
    // 裂け：先の端は長さの違う房、下の縁は浅く欠ける。穴が二つ
    let al = 1; const nx = N(Y * 26, 3) * .045 + N(Y * 90, 8) * .022; for (const [y, l, o] of rip) { const t = (u - 1 + l) / l; if (t > 0 && Math.abs(v - y - (N(X * 4.3, y * 40) - .5) * .13 * t - (N(X * 23, y * 9) - .5) * .018) < o * t ** .8 * (.55 + .7 * N(X * 9, y * 21 + 4))) al = 0; } for (const [a0, l, o] of [[.36, .34, .020], [.71, .20, .034]]) { const t = (v - 1 + l) / l; if (t > 0 && Math.abs(u - a0 - (N(Y * 9, a0 * 30) - .5) * .05 * t) < o * t * (.6 + .6 * N(Y * 40, a0 * 50))) al = 0; } if (u > .955 - nx - .10 * N(Y * 9, 1)) al = 0; if (v > .985 - .075 * ss(.45, .8, N(X * 3.1, 11)) - .02 * N(X * 34, 2)) al = 0;
    for (const [hx, hy, r] of [[1.62, .33, .045]]) if (Math.hypot(X - hx, (Y - hy) * 1.5) < r * (.7 + .7 * N(Math.atan2(Y - hy, X - hx) * 1.6 + 5, r * 90))) al = 0; a[k + 3] = al * 255; }
  const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  NUNO = Object.assign(new THREE.MeshStandardMaterial({ map: t, alphaTest: .45, roughness: .95, metalness: 0, side: THREE.DoubleSide }), { world: 1 });
  NUNO.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (.03 + .36 * pow(max(0., -dot(normal, directionalLights[0].direction)), 1.6));\n#endif'); }; /* 日を透かす薄い布：裏から照らされた面が暗く沈まない */
  return NUNO; };
const shiraNuno = (M, h) => {
  // 竿：根もとは石で押さえる。遠くでは、画の上の太さが 1.6 画素を下らないように太らせる（布だけが宙に浮いて見えないため）
  const sao = mesh(M, new Shape().tube([[0, -.5, 0], [.02, 1.5, .01], [-.015, 3.4, 0], [.01, 5.72, 0]], .085, 8, 0, .052).done(), 'bark', { x: .03, z: -1.62 }), ude = mesh(M, new Shape().tube([[0, 0, .26], [0, .02, -.30]], .032, 6).done(), 'bark', { x: .03, y: 5.5, z: -1.62 }); mesh(M, new Shape().rock(.17, .16, .04, -1.5, 1, .7).rock(.15, -.12, .03, -1.74, 1, .7).rock(.13, .05, .02, -1.86, 1, .7).done(), 'stone');
  mesh(M, new Shape().tube(catenary([.06, 2.9, -1.56], [0, h + .58, -.98], .16), .014, 5, 40).tube([[.03, 2.84, -1.52], [.13, 2.9, -1.62], [.03, 2.96, -1.72], [-.07, 2.9, -1.62], [.03, 2.84, -1.52]], .017, 5).tube([[.03, 5.36, -1.53], [.12, 5.38, -1.62], [.03, 5.40, -1.71], [-.06, 5.38, -1.62], [.03, 5.36, -1.53]], .015, 5).tube([[.03, 4.72, -1.53], [.12, 4.70, -1.62], [.03, 4.68, -1.71], [-.06, 4.70, -1.62], [.03, 4.72, -1.53]], .015, 5).done(), 'rope');
  const N = 22, H = 6, g = new THREE.BufferGeometry(), A9 = new THREE.BufferAttribute(new Float32Array((N + 1) * (H + 1) * 3), 3), uv = new Float32Array((N + 1) * (H + 1) * 2), I = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= H; j++) { const o = i * (H + 1) + j; uv[o * 2] = i / N; uv[o * 2 + 1] = j / H; if (i < N && j < H) I.push(o, o + 1, o + H + 2, o, o + H + 2, o + H + 1); }
  g.setAttribute('position', A9); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(A9.count * 3).fill(.577), 3)); g.setIndex(I); const q = mesh(M, g, nunoMat()); q.frustumCulled = false;
  const dx = Math.cos(.55), dz = -Math.sin(.55), wx = dx * M.c - dz * M.s, wz = dx * M.s + dz * M.c, L = 3.3 / N; let k = 0, kz = 1, bat = 3; /* 風は、世界の風の印と同じ向き */
  return { piku: () => { k = 1; }, u: (dt, ake, D) => { if (D > 160) return; const T = X.T, th = Math.max(1, D * .0185); sao.scale.set(th, 1, th); ude.scale.set(th, th, 1); k = Math.max(0, k - dt * 2.6); kz += ((ake ? .16 : 1) - kz) * Math.min(1, dt * .8); const w = kz * (.70 + .15 * Math.sin(T * .7) + .09 * Math.sin(T * 1.9)); let x = .03 + .05 * th, y = 5.40, z = -1.62;
    for (let i = 0; i <= N; i++) { const u = i / N, dr = 1.32 - 1.12 * w - k * .5 + (.10 + .13 * u) * Math.sin(T * 4.6 - i * .43) * w + k * Math.sin(k * 9 - i * .55) * .8 * u, sw = (.24 * Math.sin(T * 3.1 - i * .36) + .12 * Math.sin(T * 6.7 - i * .66)) * w * Math.sqrt(u), c = Math.cos(dr), s = Math.sin(dr), hx = wx * Math.cos(sw) - wz * Math.sin(sw), hz = wx * Math.sin(sw) + wz * Math.cos(sw); if (i) { x += hx * c * L; y -= s * L; z += hz * c * L; }
      for (let j = 0; j <= H; j++) { const v = j / H, b = v * (.72 - .06 * u), fold = (Math.sin(v * 9.4 - u * 5.5 + T * .9) * .080 * (1 - .4 * u) + Math.sin(u * 23 - v * 4.2 - T * 3.4) * .044 * (.35 + u) + Math.sin(v * 3.14) * .11 * Math.sin(u * 7 - T * 2.2)) * Math.min(1, u * 7), sag = .10 * Math.sin(v * 3.14) * Math.min(1, u * 5); A9.setXYZ(i * (H + 1) + j, x - hx * s * b - hz * fold + hx * sag, y - c * b, z - hz * s * b + hx * fold + hz * sag); } }
    A9.needsUpdate = true; g.computeVertexNormals();
    if ((bat -= dt) < 0) { bat = 5 + rn(0, 6); if (D < 34 && !ake) snd('foley/cloth_big', { x: M.x, y: M.y + 5, z: M.z }, { dB: -9, r: .8, ref: 6, max: 34 }); } } };
};
"""
s=s[:a]+NEW+s[b:]
if 'vn,' not in s.split('\n')[1]:
    i="rn, along,";assert s.count(i)==1;s=s.replace(i,"rn, vn, along,")
g=sys.argv[1]+'/mech/base.js';t=open(g).read();o='const h2 = (x, z) =>';assert t.count(o)==1 or 'export const h2' in t
if 'export const h2' not in t: open(g+'.t','w').write(t.replace(o,'export '+o));os.replace(g+'.t',g)      # 滑らかな雑音 vn を、ほかの仕掛けからも使えるように
open(f+'.t','w').write(s);os.replace(f+'.t',f);print('入れ替えた')
# ── 張り糸：木の横木に見えていたのを、細くたるんだ綱と、下がる小さな鐘に
h=sys.argv[1]+'/mech/sound.js';t=open(h).read()
A="{ const T0 = new Shape(); for (const y of fu > 1 ? [.55, 1.0, 1.5, 2.05] : [.62, 1.12]) T0.tube(catenary([A[0], ga + y, A[2]], [B[0], gb + y, B[2]], .02), .012 * fu, 6, 40 / fu); mesh(M, T0.done(), 'rope', { to: b }); } M.ax = Math.cos(a); M.az = Math.sin(a); }"
B="M.suzu = suzuito(M, b, A, B, ga, gb, fu); M.ax = Math.cos(a); M.az = Math.sin(a); }"
F=r"""// 鳴子の綱：両端の高さが違う細い綱が、それぞれの重さでたるみ、小さな鐘が不揃いに下がる。綱ごとに、両端を結ぶ線を軸に揺れる
const SUZU = [[0, 0], [.004, .014], [.045, .027], [.13, .035], [.40, .039], [.68, .043], [.85, .049], [.95, .058], [1, .061]]; // 鐘の外の線（上から下へ：深さの割合・半径）
function suzuito(M, to, A, B, ga, gb, fu) {
  const L = fu > 1 ? [[1.92, 1.62, .27, 4], [1.22, 1.44, .20, 3], [.66, .50, .12, 3]] : [[1.16, 1.02, .13, 3], [.58, .66, .08, 2]], out = [], span = Math.hypot(A[0] - B[0], A[2] - B[2]), sd = (M.ph * 977 | 0) + 1, r = k => { const v = Math.sin(sd * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  L.forEach(([ya, yb, sag, n], li) => {
    const p = [A[0], ga + ya, A[2]], q = [B[0], gb + yb, B[2]], g = new THREE.Group(); g.position.set(...p); g.rotation.set(0, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), 0); const inn = new THREE.Group(); inn.rotation.z = Math.atan2(q[1] - p[1], span); g.add(inn); to.add(g); const len = Math.hypot(span, q[1] - p[1]);
    // 重りの下がる所で少し折れる綱
    const at = Array.from({ length: n }, (_, i) => (i + .5 + (r(li * 9 + i) - .5) * .62) / n), yo = u => { let y = -sag * 4 * u * (1 - u); for (const c of at) y -= .022 * Math.max(0, 1 - Math.abs(u - c) * len / .42); return y; }, pts = []; for (let i = 0; i <= 26; i++) pts.push([i / 26 * len, yo(i / 26), 0]);
    const S = new Shape().tube(pts, .0095, 5, 60), K = new Shape(); // 杭への巻き付けと、余った端
    for (const [x, s] of [[0, 1], [len, -1]]) { for (let k = 0; k < 3; k++) { const c = []; for (let i = 0; i <= 8; i++) { const w = i / 8 * PI * 2; c.push([x + Math.cos(w) * .115, (k - 1) * .021 + Math.sin(w * .5) * .008, Math.sin(w) * .115]); } S.tube(c, .0095, 4, 60); } S.tube([[x + s * .02, 0, .115], [x + s * .05, -.10, .135], [x + s * .03, -.17 - r(li + x) * .16, .125]], .008, 4, 50, .004); }
    at.forEach((u, i) => { const e = r(li * 31 + i * 7), sc = .95 + e * .75, H = .135 * sc, x = u * len, y = yo(u), dr = .05 + r(li * 5 + i * 3) * .13, tl = (r(i * 13 + li) - .5) * .2; S.tube([[x, y + .014, .012], [x + .004, y - .01, -.012], [x, y - dr * .5, 0], [x + tl * .04, y - dr, 0]], .0055, 4, 60);
      const N = 12, oy = y - dr, ring = []; for (const side of [1, .86]) for (const [d, R] of side === 1 ? SUZU : [...SUZU].reverse()) { const row = []; for (let k = 0; k <= N; k++) { const w = k / N * PI * 2, R0 = R * sc * side * 1.12, yy = -d * H; row.push(K.v(x + Math.cos(w) * R0 + tl * (d * H), oy + yy, Math.sin(w) * R0, side === 1 ? 1 : .35)); } ring.push(row); } for (let j = 1; j < ring.length; j++) for (let k = 0; k < N; k++) K.quad(ring[j - 1][k], ring[j - 1][k + 1], ring[j][k + 1], ring[j][k]);
      K.tube([[x, oy - .004, 0], [x + .012 * sc, oy + .012 * sc, 0], [x, oy + .026 * sc, 0], [x - .012 * sc, oy + .012 * sc, 0], [x, oy - .004, 0]], .0045 * sc, 5); K.tube([[x + tl * H * .3, oy - H * .3, 0], [x + tl * H * 1.05, oy - H * 1.02, .004]], .004, 4, 0, .012 * sc); });
    mesh(M, S.done(), 'rope', { to: inn }); mesh(M, K.done(), 'bronze', { to: inn }); out.push({ g: inn, w: 3.1 + li * .9 + r(li) * .6, p: li * 2.1 });
  }); return out;
}
"""
if 'function suzuito' not in t:
    assert t.count(A)==1,'張り糸の所が変わっている'
    t=t.replace(A,B); k='export function sound(M, d) {'; assert t.count(k)==1; t=t.replace(k,F+k)
    o="else b.position.y = Math.sin(X.T * 70) * sw * .02;"; assert t.count(o)==1
    t=t.replace(o,"else for (const s of M.suzu) s.g.rotation.x = Math.sin(X.T * s.w + s.p) * .035 + Math.sin(X.T * (s.w + 4.4) + s.p) * sw * .75;")
    o="cd = .8; sw = 1; note(M, f0,"; assert t.count(o)==1
    t=t.replace(o,"cd = .8; sw = 1; if (m === 'string') for (const k of [1, 1.34, 1.79]) note(M, 1180 * k + f0, .9, .035, R * 1.4); note(M, f0,")
    open(h+'.t','w').write(t);os.replace(h+'.t',h);print('張り糸に鐘を下げた')
