// rivals.js（縦切りの写し：lab_char/rivals.js。足したのは得物の先と握りの静止位置 info.tip・grip・tipBack＝chars.js が手の骨からの相対で覚える）：2戦目「猫足」と3戦目「無風」（ボス）。nagi.js と同じ道具（静止姿勢の位置を UV へ焼く）に、見本ごとの塗り・部品の外し方・小物を渡す（docs/72 §11）。
// 土台：猫足＝AvatarSample_A（定速会と同じ見本。猫耳のフードと口元の覆面で顔と髪の大半を隠し、細身のまま使う）、無風＝AvatarSample_C（男性の見本。背が高い 1.69m＝ナギの 1.18 倍）。
// どちらもリポジトリに置かず外の写しから読む（利用条件は VRoid 公式の見本の条件。docs/72 §4・§7.1）。部品名は A・C の並びに合わせてある。
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const URL0 = 'assets/vrm/AvatarSample_';   // 自前配信（docs/78 §47）
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lumOf = (D, i) => (D[i] * 0.3 + D[i + 1] * 0.55 + D[i + 2] * 0.15) / 255;
const tri = (p, i, f) => { for (let k = 0; k < 3; k++) { const v = p.idx[i + k]; if (!f(p.mpos[v * 3], p.mpos[v * 3 + 1], p.mpos[v * 3 + 2])) return false; } return true; };
const keepIf = (p, hide, info) => { const keep = []; for (let i = 0; i < p.idx.length; i += 3) { if (tri(p, i, hide)) info.rivalCut = (info.rivalCut || 0) + 1; else keep.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); } p.idx = keep; };
// 頭の座標（nagi.js の顔影マップと同じ取り方）：中心 HC、大きさ HS
const headFrame = (R, s) => ({ HC: R.head.clone().add(V(0, 0.075 * s, 0.012 * s)), HS: 0.108 * s });
// 服の下に隠れて見えない肌を捨てる（線の三角形も一緒に減る）。sleeve：袖が手首まで、legs：脚が裾まで隠れる
function hideSkin(parts, R, s, info, o) {
  const shX = Math.abs(R.leftUpperArm.x), wrX = Math.abs(R.leftHand.x), armY = R.leftUpperArm.y, neckY = R.neck.y, hipY = R.hips.y, ankY = R.leftFoot.y;
  for (const p of parts) { if (p.kind !== 1 || p.face) continue;
    keepIf(p, (x, y) => { const ax = Math.abs(x);
      if (ax < shX * 1.02 && y > hipY - (o.torsoLow || 0.02) * s && y < neckY - (o.neck || 0.045) * s) return true;                 // 胴
      if (o.sleeve && ax >= shX * 0.9 && ax < wrX - o.sleeve * s && y > armY - 0.12 * s) return true;                              // 腕（袖の中）
      if (o.legs && ax < 0.22 * s && y < hipY && y > ankY + o.legs * s) return true;                                                // 脚（裾の中）
      return false; }, info); }
}
function recolorTiles(c, texs, parts, sel, fn) {   // 部品 sel の載ったテクスチャを画素ごとに塗り替える（UV の配置を知らなくてよい）
  for (const t of texs) { if (!t.img || !parts.some((p) => p.tile === t && sel(p))) continue; const im = c.getImageData(t.x, t.y, t.w, t.h), D = im.data; for (let i = 0; i < D.length; i += 4) fn(D, i); c.putImageData(im, t.x, t.y); }
}
const mix3 = (D, i, a, b, k) => { for (let c = 0; c < 3; c++) D[i + c] = a[c] + (b[c] - a[c]) * k; };
// 刃（loft の輪）：+y が刃先。L：刃の長さ、w：幅、cv：反り、y0：刃の根元
function bladeRings(s, L, w0, cv, y0, n = 12, hook = 0) {
  const rings = []; for (let i = 0; i <= n; i++) { const u = i / n, yy = y0 + u * L, c = -u * u * cv - hook * Math.pow(u, 3), w = (w0 - w0 * 0.25 * u) * (u > 0.9 ? (1 - u) / 0.1 * 0.9 + 0.1 : 1);
    rings.push([V(c + w, yy, 0), V(c, yy, 0.0032 * s), V(c - w * 0.9, yy, 0), V(c, yy, -0.0032 * s)]); }
  return rings;
}

// ─────────────── 猫足（AvatarSample_A）：青緑、細身、猫耳のフード、逆手の短い二刀 ───────────────
const TEAL = [23, 187, 169], TEAL_D = [18, 51, 58], AQUA = [127, 240, 220], INK = [16, 30, 36];
const NEKO = {
  label: '猫足', url: URL0 + 'A.vrm', vrm: 'A', board: { deck: 0x12333a, stripe: 0x7ff0dc }, anims: 'neko_',
  opt: {
    prep({ parts, R, s, info }) {
      hideSkin(parts, R, s, info, { sleeve: 0.035, torsoLow: 0.0 });
      // フードの中に隠れる髪（後ろと上）を捨てる。前髪と横の髪の先は残す（フードの形は gearFn が髪の外側に合わせて作る）
      const { HC, HS } = headFrame(R, s), hood = NEKO._hood = hoodShape(parts, HC, HS, s); NEKO._hc = HC;
      for (const p of parts) { if (p.kind !== 3) continue; keepIf(p, (x, y, z) => hood.inside(x, y, z, -0.01 * s), info); }
    },
    paint({ bake, cx, texs, parts, lum, set, R, s }) {
      const hipY = R.hips.y;
      bake(cx, 1, (p) => /Tops/i.test(p.name), (D, i) => { const l = lum(D, i); if (l > 0.16) set(D, i, TEAL, 0.5 + l * 0.55); else set(D, i, TEAL_D, 0.8 + l * 1.5); });   // 白いカーディガン→青緑（リボンや刺繍も青緑の濃淡に）、ごく暗い所だけ深い青緑
      bake(cx, 1, (p) => /Bottoms/i.test(p.name), (D, i) => set(D, i, TEAL_D, 0.6 + lum(D, i) * 1.1));
      bake(cx, 1, (p) => /Shoes/i.test(p.name), (D, i, p) => { const l = lum(D, i); if (p.y < 0.03 * s && l > 0.3) set(D, i, AQUA, 0.6 + l * 0.4); else set(D, i, TEAL_D, 0.7 + l * 0.8); });
      bake(cx, 1, (p) => p.kind === 1 && !p.face, (D, i, p) => { if (p.y < hipY && lum(D, i) < 0.45) set(D, i, INK, 0.9 + lum(D, i) * 1.4); });   // タイツ→墨の青緑
      recolorTiles(cx, texs, parts, (p) => p.kind === 3, (D, i) => mix3(D, i, [14, 24, 30], [52, 92, 98], sm(0.05, 0.9, lumOf(D, i)) * 0.7));   // 髪：黒に近い青緑
      recolorTiles(cx, texs, parts, (p) => /EyeIris/i.test(p.name), (D, i) => { const l = lumOf(D, i); mix3(D, i, [6, 40, 40], [150, 255, 230], sm(0.0, 0.95, l)); });   // 瞳：青緑
    },
    shells({ geoOf, parts, R, s, lin }) {   // 口元の覆面（顔の肌の下半分と首を法線の向きへ押し出した殻。頭と首の骨の重みのまま＝口が動いても覆面は動かない）
      const { HC, HS } = headFrame(R, s), out = [], col = lin(0x12333a);
      for (const p of parts) { if (p.kind !== 1 && p.kind !== 2) continue; const I = [];
        for (let i = 0; i < p.idx.length; i += 3) if (tri(p, i, (x, y, z) => { const hy = (y - HC.y) / HS, hz = (z - HC.z) / HS; return p.face ? hy < -0.3 && hz > -0.35 : (y > R.neck.y - 0.05 * s && y < R.head.y + 0.03 * s); })) I.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]);
        if (I.length) out.push(geoOf(p, { idx: I, off: () => (p.face ? 0.0045 : 0.008) * s, color: col, white: true, kind: 0, line: 1, noMorph: true })); }
      return out;
    },
    nativeShells({ parts, add, R, s, THREE }) {   // 素の見た目（native.js）の口元の覆面：shells と同じ三角形を、法線の向きへ押し出した固い殻にして頭（顔）・首の骨に付ける（口が動いても覆面は動かない＝shells と同じ考え）
      const { HC, HS } = headFrame(R, s);
      for (const p of parts) { if (p.kind !== 1 && p.kind !== 2) continue; const I = [];
        for (let i = 0; i < p.idx.length; i += 3) if (tri(p, i, (x, y, z) => { const hy = (y - HC.y) / HS, hz = (z - HC.z) / HS; return p.face ? hy < -0.3 && hz > -0.35 : (y > R.neck.y - 0.05 * s && y < R.head.y + 0.03 * s); })) I.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]);
        if (!I.length) continue;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p.mpos.slice(), 3)); g.setIndex(I); g.computeVertexNormals();
        const P = g.attributes.position, N = g.attributes.normal, off = (p.face ? 0.0045 : 0.008) * s; for (const v of new Set(I)) P.setXYZ(v, P.getX(v) + N.getX(v) * off, P.getY(v) + N.getY(v) * off, P.getZ(v) + N.getZ(v) * off);
        add(g, 0x12333a, p.face ? 'head' : 'neck', 1, 0); }
    },
    gearFn({ add, place, qTo, loft, R, s, info, V, THREE }) {
      const hood = NEKO._hood; add(hood.geo([0x0e6a66, 0x15a99a]), 0x15a99a, 'head', 1, 0);   // 本体と、窓の縁の折り返し（一段濃い）
      for (const sx of [-1, 1]) { const base = hood.at(sx * 0.78, 0.78, 0.97), up = base.clone().sub(NEKO._hc).normalize();   // 猫の耳：根元の広い薄い三角（角に見えないよう低く・外へ寝かせる）＋内側の明るい三角
        const earTri = (w, h, t, z) => { const g = new THREE.BufferGeometry(), P = [-w, 0, z, w, 0, z, 0, h, z, -w, 0, z - t, w, 0, z - t, 0, h, z - t]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 4, 3, 5, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0]); g.computeVertexNormals(); return g; };
        const q = qTo(V(0, 1, 0), up.clone().add(V(sx * 0.35, 0.25, -0.05))).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -sx * 0.35));
        add(place(earTri(0.042 * s, 0.07 * s, 0.014 * s, 0.007 * s), base, q), 0x17bba9, 'head', 1, 0);
        add(place(earTri(0.024 * s, 0.045 * s, 0.002 * s, 0.0085 * s), base.clone().addScaledVector(up, 0.006 * s), q), 0x7ff0dc, 'head', 0, 0); }
      // 逆手の短い二刀（刃 0.36m、先が少し内へ曲がる＝鉤爪の名残）。刃は小指の側から出て、肘の側へ寝る。静止姿勢の手：指は外（±x）、親指は +z
      for (const [bone, sg] of [['rightHand', -1], ['leftHand', 1]]) { const hp = R[bone].clone().add(V(sg * 0.072 * s, -0.03 * s, 0.012 * s)), dir = V(-sg * 0.3, -0.06, -1).normalize(), q = qTo(V(0, 1, 0), dir);
        add(place(loft(bladeRings(s, 0.36 * s, 0.017 * s, 0.03 * s, 0.075 * s, 18, 0.025 * s)), hp, q), 0xd8fff6, bone, 1, 5);
        const grip = new THREE.CylinderGeometry(0.014 * s, 0.015 * s, 0.13 * s, 8); grip.translate(0, 0.0, 0); add(place(grip, hp, q), 0x12333a, bone);
        const gd = new THREE.CylinderGeometry(0.026 * s, 0.026 * s, 0.007 * s, 10); gd.translate(0, 0.07 * s, 0); add(place(gd, hp, q), 0x7ff0dc, bone);
        const pm = new THREE.SphereGeometry(0.017 * s, 8, 6); pm.translate(0, -0.07 * s, 0); add(place(pm, hp, q), 0x7ff0dc, bone);
        if (bone === 'rightHand') { info.tip = hp.clone().addScaledVector(dir, 0.43 * s); info.grip = hp.clone(); info.tipBack = hp.clone().addScaledVector(dir, -0.07 * s); } }
    },
  },
  // 尻尾のような帯（フードの紐の延長。腰の後ろから。描画は本体1回＋線1回）
  streamers: [{ bone: 'hips', off: [0, -0.02, -0.11], o: { len: 0.62, w0: 0.035, w1: 0.03, th: 0.022, n: 12, sides: 6, round: true, taper: 0.5, phase: 1.3, grav: 4, wind: 30, flutter: 0.35, lw: 0.0016, color: 0x12333a, follow: 0.6 } }],
};
// フードの形：頭の座標で、方向ごとに「髪のいちばん外側＋余白」を半径にした殻。顔の前（楕円の窓）は開ける。下は後ろほど長く、首へ落ちる
function hoodShape(parts, HC, HS, s) {
  const NA = 36, NE = 20, rad = new Float32Array(NA * NE).fill(1.0), azOf = (x, z) => Math.atan2(x, z), bin = (az, el) => { const a = Math.round(((az + Math.PI) / (2 * Math.PI)) * NA) % NA, e = Math.max(0, Math.min(NE - 1, Math.round((el + 1.35) / 2.9 * (NE - 1)))); return a * NE + e; };
  for (const p of parts) { if (p.kind !== 3) continue; for (const v of p.idx) { const x = (p.mpos[v * 3] - HC.x) / HS, y = (p.mpos[v * 3 + 1] - HC.y) / HS, z = (p.mpos[v * 3 + 2] - HC.z) / HS, r = Math.hypot(x, y, z); if (r > 1.9) continue; const k = bin(azOf(x, z), Math.asin(y / r)); if (r > rad[k]) rad[k] = r; } }
  // なめらかに（隣り合う方向の最大へ寄せる＝房の飛び出しも覆う）
  for (let it = 0; it < 3; it++) { const r2 = rad.slice(); for (let a = 0; a < NA; a++) for (let e = 0; e < NE; e++) { let m = 0, w = 0; for (const [da, de] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const ee = Math.max(0, Math.min(NE - 1, e + de)); m = Math.max(m, r2[((a + da + NA) % NA) * NE + ee] * (da || de ? 0.985 : 1)); w++; } rad[a * NE + e] = m; } }
  for (let it = 0; it < 4; it++) { const r2 = rad.slice(); for (let a = 0; a < NA; a++) for (let e = 0; e < NE; e++) { let m = 0; for (const [da, de] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) m += r2[((a + da + NA) % NA) * NE + Math.max(0, Math.min(NE - 1, e + de))]; rad[a * NE + e] = Math.max(r2[a * NE + e], m / 5); } }   // 平均でならす（陰がまだらにならない）
  const R0 = (az, el) => { const fa = ((az + Math.PI) / (2 * Math.PI)) * NA, fe = Math.max(0, Math.min(NE - 1, (el + 1.35) / 2.9 * (NE - 1))), a0 = Math.floor(fa), e0 = Math.min(NE - 2, Math.floor(fe)), ta = fa - a0, te = fe - e0, g = (a, e) => rad[((a % NA) + NA) % NA * NE + e];
    return (g(a0, e0) * (1 - ta) + g(a0 + 1, e0) * ta) * (1 - te) + (g(a0, e0 + 1) * (1 - ta) + g(a0 + 1, e0 + 1) * ta) * te; };
  const radius = (az, el) => { const back = sm(1.2, 2.6, Math.abs(az)); return Math.max(R0(az, el) + 0.07, 1.08 + 0.06 * back) * (1 + 0.18 * back * sm(-0.3, -1.1, el)) * (1 + 0.05 * sm(0.4, 1.3, el)); };
  const open = (az, el) => Math.pow(az / 0.98, 2) + Math.pow((el + 0.22) / 0.6, 2);   // <1 で顔の窓（上の縁は額の生え際より下＝額の肌を見せない）
  const lowEl = (az) => -0.62 - 0.6 * sm(0.9, 2.6, Math.abs(az));
  const at = (az, el, k = 1) => { const r = radius(az, el) * k * HS; return V(HC.x + Math.cos(el) * Math.sin(az) * r, HC.y + Math.sin(el) * r, HC.z + Math.cos(el) * Math.cos(az) * r); };
  return {
    at,
    inside(x, y, z, eps) { x -= HC.x; y -= HC.y; z -= HC.z; const r = Math.hypot(x, y, z) / HS, az = azOf(x, z), el = Math.asin((y / HS) / Math.max(r, 1e-6)); if (open(az, el) < 1.5 || el < lowEl(az) + 0.05) return false; return r * HS < radius(az, el) * HS + eps; },
    geo(part) {   // 方位 NA2×仰角 NE2 の格子。窓と裾の外の頂点のうち、内の頂点と隣り合う物は境の線の上へ寄せる（前は四角を丸ごと捨て、窓の縁が階段にぎざついた。docs/98 F）。
      //   窓の縁は少し前へ折り返す（フードの厚み）。part：[縁の色, 本体の色]（頂点の色。native.js の小物が読む）
      const NA2 = 48, NE2 = 22, W = NA2 + 1, pos = [], idx = [], AZ = [], EL = [], G = [];
      const gOf = (az, el) => Math.min(open(az, el) - 1, (el - lowEl(az)) * 3), rimOf = (az, el) => { const o = open(az, el); return o < 1.6 ? 1 + 0.05 * sm(1.6, 1.0, o) : 1; };
      for (let j = 0; j <= NE2; j++) { const el = Math.PI / 2 - 0.02 - j / NE2 * (Math.PI / 2 + 1.25); for (let i = 0; i <= NA2; i++) { const az = -Math.PI + i / NA2 * 2 * Math.PI; AZ.push(az); EL.push(el); G.push(gOf(az, el)); } }
      const ok = new Uint8Array(AZ.length);
      for (let v = 0; v < AZ.length; v++) { let az = AZ[v], el = EL[v]; ok[v] = G[v] >= 0 ? 1 : 0;
        if (!ok[v]) { const i = v % W, j = (v / W) | 0; let best = -1;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || ii > NA2 || jj < 0 || jj > NE2) continue; const n = jj * W + ii; if (G[n] >= 0 && (best < 0 || G[n] > G[best])) best = n; }
          if (best >= 0) { let lo = 0, hi = 1; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (gOf(AZ[best] + (AZ[v] - AZ[best]) * m, EL[best] + (EL[v] - EL[best]) * m) >= 0) lo = m; else hi = m; }
            az = AZ[best] + (AZ[v] - AZ[best]) * lo; el = EL[best] + (EL[v] - EL[best]) * lo; ok[v] = 2; } }
        const p = at(az, el, rimOf(az, el)); pos.push(p.x, p.y, p.z); AZ[v] = az; EL[v] = el; }
      for (let j = 0; j < NE2; j++) for (let i = 0; i < NA2; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (!(ok[a] && ok[b] && ok[c] && ok[d])) continue; if (ok[a] + ok[b] + ok[c] + ok[d] === 8) continue;
        idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (part) { const A = new THREE.Color(part[0]), B = new THREE.Color(part[1]), cl = new Float32Array(AZ.length * 3), t = new THREE.Color();   // 頂点の色：窓の縁（折り返しの裏地）＝A から本体＝B へなめらかに
        for (let v = 0; v < AZ.length; v++) { t.copy(A).lerp(B, sm(1.0, 1.45, open(AZ[v], EL[v]))); cl[v * 3] = t.r; cl[v * 3 + 1] = t.g; cl[v * 3 + 2] = t.b; } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); }
      return g; },
  };
}

// ─────────────── 無風（AvatarSample_C）：灰白、背が高い、片袖が白（ナギと同じ布）、長い刀。主人公の鏡＝左右反転で並ぶ。風が無い ───────────────
const MU_JK = [138, 141, 162], MU_IN = [86, 89, 112], MU_PT = [61, 63, 82], MU_W = [246, 246, 250], MU_CUFF = [222, 225, 240];
const MUFU = {
  label: '無風', url: URL0 + 'C.vrm', vrm: 'C', board: { deck: 0x55586e, stripe: 0xe9e9f2 }, anims: 'mufu_', mirror: true, still: true, drain: 0.6, eyelid: 0.42,
  opt: {
    prep({ parts, R, s, info }) { hideSkin(parts, R, s, info, { sleeve: 0.03, legs: 0.06, torsoLow: 0.12, neck: 0.03 }); },
    paint({ bake, cx, texs, parts, lum, set, R, s, shX, wrX }) {
      bake(cx, 1, (p) => /Tops/i.test(p.name), (D, i, p) => { const l = lum(D, i), left = p.x > shX * 0.92;   // 左袖＝白（鏡に映すと右袖。ナギの白い袖と同じ布）
        if (left) { set(D, i, p.x > wrX - 0.04 * s ? MU_CUFF : MU_W, 0.8 + l * 0.35); return; }
        if (D[i] > D[i + 1] + 40) { set(D, i, MU_IN, 1); return; }   // 赤い紐→灰
        if (l < 0.3) set(D, i, MU_JK, 0.78 + l * 0.9); else set(D, i, MU_IN, 0.6 + l * 0.6); });
      bake(cx, 1, (p) => /Bottoms/i.test(p.name), (D, i) => set(D, i, MU_PT, 0.7 + lum(D, i) * 1.2));
      bake(cx, 1, (p) => /Shoes/i.test(p.name), (D, i, p) => { const l = lum(D, i); if (p.y < 0.03 * s && l > 0.3) set(D, i, [233, 233, 242], 0.8 + l * 0.2); else set(D, i, MU_IN, 0.7 + l * 0.9); });
      bake(cx, 1, (p) => p.kind === 1 || p.kind === 2, (D, i) => { if (D[i] > D[i + 2] + 12 && D[i] > 100) { const g = D[i] * 0.3 + D[i + 1] * 0.55 + D[i + 2] * 0.15; D[i] = Math.min(255, g * 0.62 + 236 * 0.4); D[i + 1] = Math.min(255, g * 0.6 + 226 * 0.4); D[i + 2] = Math.min(255, g * 0.6 + 222 * 0.42); } });   // 肌：血の気の薄い白
      recolorTiles(cx, texs, parts, (p) => p.kind === 3, (D, i) => mix3(D, i, [128, 128, 146], [236, 236, 246], sm(0.0, 0.7, lumOf(D, i))));   // 髪：灰白
      recolorTiles(cx, texs, parts, (p) => /EyeIris/i.test(p.name), (D, i) => { const l = lumOf(D, i); mix3(D, i, [40, 42, 60], [214, 216, 232], sm(0.0, 0.8, l)); });   // 瞳：赤→灰
    },
    gearFn({ add, place, qTo, loft, R, s, info, V, THREE }) {   // 長い刀（刃 0.98m＝ナギの 1.32 倍、反り強め）。右手（鏡に映すと左手）
      const hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1));
      add(place(loft(bladeRings(s, 0.98 * s, 0.017 * s, 0.075 * s, 0.13 * s, 30)), hp, q), 0xf2f2f8, 'rightHand', 1, 5); info.tip = hp.clone().add(V(0, 0, 1.11 * s)); info.grip = hp.clone(); info.tipBack = hp.clone();
      const grip = new THREE.CylinderGeometry(0.016 * s, 0.017 * s, 0.32 * s, 8); grip.translate(0, -0.03 * s, 0); add(place(grip, hp, q), 0x3d3f52, 'rightHand');
      const ts = new THREE.CylinderGeometry(0.04 * s, 0.04 * s, 0.009 * s, 14); ts.translate(0, 0.128 * s, 0); add(place(ts, hp, q), 0xe9e9f2, 'rightHand');
    },
  },
  // うなじで結んだ髪：風が無いので真下へ垂れる（ナギの高いポニーテールが流れるのと対）。頭の後ろの高い所に付けると、伏せた時に顔の前へ垂れて牙に見えた
  streamers: [{ bone: 'head', off: [0, -0.05, -0.085], o: { len: 0.42, w0: 0.065, w1: 0.04, th: 0.04, n: 12, sides: 8, taper: 0.5, phase: 0, grav: 30, wind: 0, flutter: 0, lw: 0.0016, color: 0xd9d9e6, follow: 0.9 } }],
};
// 定速会（1戦目）：見本 A を珊瑚赤の上着・暗い紺の下衣・焦げ茶の髪に塗り、棒（1.7m、握りは後ろから 0.45m、珊瑚色の巻き3か所）を持たせる。cull（服の下の肌を捨てる）で 3 万三角形以下（docs/72 §12.6）
const TEISOKU = {
  label: '定速会', url: URL0 + 'A.vrm', vrm: 'A', board: { deck: 0x3a2226, stripe: 0xf0604f }, anims: '',
  opt: {
    paint({ bake, cx, texs, parts, lum, set }) { const CORAL = [236, 92, 74], CORAL_D = [150, 44, 46], DARK = [36, 34, 52];
      bake(cx, 1, (p) => /Tops/i.test(p.name), (D, i) => { const l = lum(D, i); if (l > 0.3) set(D, i, CORAL, 0.5 + l * 0.6); else set(D, i, CORAL_D, 0.6 + l * 1.5); });
      bake(cx, 1, (p) => /Bottoms/i.test(p.name), (D, i) => set(D, i, DARK, 0.6 + lum(D, i) * 1.1));
      recolorTiles(cx, texs, parts, (p) => p.kind === 3, (D, i) => { D[i] *= 0.5; D[i + 1] *= 0.42; D[i + 2] *= 0.45; }); },
    gearFn({ add, place, qTo, R, s, info, V, THREE }) { const hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1)), Ls = 1.7 * s, g0 = 0.45 * s;
      // 棒と珊瑚色の巻き 3 か所を一つの形にして渡す（色は頂点の色）：裂けて開く時、巻きも棒の割れと一緒に割れる（巻きだけ宙に残らない。native.js の weaponUV は形の主軸＝棒の長さで割れ方を決める）
      const parts = [[new THREE.CylinderGeometry(0.017 * s, 0.019 * s, Ls, 10, 30).translate(0, Ls / 2 - g0, 0), 0x5a3a2a]];   // 長さを 30 に区切る＝裂けて開く・縁が欠ける形を頂点で作れる（shade.js の USE_CRK）
      for (const yy of [-g0 + 0.03 * s, 0.0, Ls - g0 - 0.06 * s]) parts.push([new THREE.CylinderGeometry(0.021 * s, 0.021 * s, 0.07 * s, 10, 2).translate(0, yy, 0), 0xf0604f]);
      const P = [], N = [], Cl = []; for (const [g0_, hex] of parts) { const g = g0_.toNonIndexed(), c = new THREE.Color(hex), pa = g.attributes.position, na = g.attributes.normal; for (let i = 0; i < pa.count; i++) { P.push(pa.getX(i), pa.getY(i), pa.getZ(i)); N.push(na.getX(i), na.getY(i), na.getZ(i)); Cl.push(c.r, c.g, c.b); } }
      const rod = new THREE.BufferGeometry(); rod.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); rod.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); rod.setAttribute('color', new THREE.Float32BufferAttribute(Cl, 3));
      add(place(rod, hp, q), 0x5a3a2a, 'rightHand', 1, 7);   // kind 7＝崩れの入る得物（棒。shade.js）
      info.tip = hp.clone().add(V(0, 0, Ls - g0)); info.tipBack = hp.clone().add(V(0, 0, -g0)); info.grip = hp.clone(); },
  },
};
// ─────────────── 得物の種類（docs/100 §3、docs/78 §62）：体は定速会と同じ見本 A・同じ塗り（見た目の差は chars.js の look）。得物だけを替える ───────────────
// 得物は全部、崩れの割れ（kind 5 刃・7 棒）を持つ＝崩れの深さが得物の裂けで見える（native.js の weaponUV が形の主軸から決める）。描画回数は増えない（得物は一つの形にまとめられる）
const asTeisoku = (label, gearFn, x) => Object.assign({}, TEISOKU, { label, opt: Object.assign({}, TEISOKU.opt, { gearFn }) }, x || {});
const katanaAt = ({ add, place, loft, s, info, V, THREE }, hp, q, Lb, w0, cv, col, kind = 5) => {   // 刀（刃は +z。hp＝握り、q＝右手の向き）
  add(place(loft(bladeRings(s, Lb, w0, cv, 0.13 * s, 30)), hp, q), col, 'rightHand', 1, kind); info.tip = hp.clone().add(V(0, 0, (0.13 + Lb / s) * s)); info.grip = hp.clone(); info.tipBack = hp.clone(); };
const ODACHI = asTeisoku('大太刀', (G) => {   // 大太刀：刃 1.3m（ナギの 1.75 倍）、反り強め、柄 0.42m（両手で握る）。背に長い鞘（斜めに背負う）
  const { add, place, qTo, R, s, V, THREE } = G, hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1));
  katanaAt(G, hp, q, 1.3 * s, 0.024 * s, 0.11 * s, 0xeef0f6);
  const grip = new THREE.CylinderGeometry(0.019 * s, 0.021 * s, 0.42 * s, 8); grip.translate(0, -0.09 * s, 0); add(place(grip, hp, q), 0x2a2026, 'rightHand');
  const ts = new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.012 * s, 14); ts.translate(0, 0.125 * s, 0); add(place(ts, hp, q), 0x9a7a3a, 'rightHand');
  const sp = R.spine ? R.spine.clone() : R.hips.clone().add(V(0, 0.12 * s, 0)), dir = V(0.55, 0.8, -0.1).normalize(), saya = new THREE.CylinderGeometry(0.028 * s, 0.03 * s, 1.36 * s, 8); saya.scale(1, 1, 0.6);
  add(place(saya, sp.clone().add(V(0, 0.12 * s, -0.16 * s)), qTo(V(0, 1, 0), dir)), 0x3a2a30, 'spine'); });
const IAI = asTeisoku('居合', (G) => {   // 居合：刀（刃 0.8m）と左腰の鞘。鞘も刃と同じ kind 5＝予兆（静止）の間、鞘と刃が光る（chars.js の edgeT を arms.js が上げる）。崩れでは鞘も裂ける
  const { add, place, qTo, R, s, V, THREE, info } = G, hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1));
  katanaAt(G, hp, q, 0.8 * s, 0.017 * s, 0.06 * s, 0xf2f2f8);
  const grip = new THREE.CylinderGeometry(0.016 * s, 0.017 * s, 0.28 * s, 8); grip.translate(0, -0.03 * s, 0); add(place(grip, hp, q), 0x1e1a2a, 'rightHand');
  const ts = new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.009 * s, 14); ts.translate(0, 0.125 * s, 0); add(place(ts, hp, q), 0xd9c27a, 'rightHand');
  const hip = R.hips.clone().add(V(0.15 * s, -0.04 * s, 0.1 * s)), dir = V(0.12, -0.42, -0.9).normalize(), saya = new THREE.CylinderGeometry(0.022 * s, 0.019 * s, 0.84 * s, 8, 12); saya.scale(1, 1, 0.62); saya.translate(0, -0.42 * s, 0);
  add(place(saya, hip, qTo(V(0, -1, 0), dir)), 0x24202e, 'hips', 1, 5);
  const koi = new THREE.CylinderGeometry(0.026 * s, 0.026 * s, 0.03 * s, 12); add(place(koi, hip, qTo(V(0, -1, 0), dir)), 0xe8d090, 'hips', 1, 5); info.koi = hip.clone(); });
const YUMI = asTeisoku('弓', (G) => {   // 弓：和弓のように握りが下寄りの長い弓（1.55m）を右手に立てて持つ（右手の z＝弓の軸）。背に箙（矢筒）と矢羽。弦と番えた矢は arms.js（動く線）
  const { add, place, qTo, loft, R, s, V, THREE, info } = G, hp = R.rightHand.clone().add(V(-0.05 * s, -0.02 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1)), L = 1.55 * s, g = 0.36;   // g＝握りの位置（下から）
  const n = 28, ring = [];
  for (let i = 0; i <= n; i++) { const u = i / n, y = (u - g) * L, bow = Math.sin(Math.PI * u) * 0.11 * s + Math.pow(Math.abs(u - g) / (1 - g), 3) * -0.05 * s * (u > g ? 1 : 0.6), w = 0.014 * s * (1 - 0.5 * Math.abs(u - g));
    ring.push([V(-bow + w, y, 0), V(-bow, y, w * 0.8), V(-bow - w, y, 0), V(-bow, y, -w * 0.8)]); }
  const limb = loft(ring); add(place(limb, hp, q), 0x3a2418, 'rightHand', 1, 7);
  const tw = new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.11 * s, 8); add(place(tw, hp, q), 0xd8c9a0, 'rightHand');   // 握りの革
  info.tip = hp.clone().add(V(0, 0, (1 - g) * L)); info.tipBack = hp.clone().add(V(0, 0, -g * L)); info.grip = hp.clone(); info.bowL = L; info.bowG = g;
  const sp = R.spine ? R.spine.clone() : R.hips.clone().add(V(0, 0.12 * s, 0)), qd = V(-0.35, 0.9, -0.25).normalize(), qq = qTo(V(0, 1, 0), qd), qp = sp.clone().add(V(0.05 * s, 0.05 * s, -0.17 * s));
  const quiver = new THREE.CylinderGeometry(0.06 * s, 0.045 * s, 0.62 * s, 10); add(place(quiver, qp, qq), 0x2c2a3a, 'spine');
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, o = V(Math.cos(a) * 0.03 * s, 0.36 * s, Math.sin(a) * 0.03 * s), sh = new THREE.CylinderGeometry(0.005 * s, 0.005 * s, 0.22 * s, 4); sh.translate(o.x, o.y, o.z); add(place(sh, qp, qq), 0xc8b896, 'spine');
    const fl = new THREE.BoxGeometry(0.03 * s, 0.09 * s, 0.003 * s); fl.translate(o.x, o.y + 0.08 * s, o.z); add(place(fl, qp, qq), 0xf0ece4, 'spine', 0); }
});
export const RIVALS = { neko: NEKO, mufu: MUFU, teisoku: TEISOKU, odachi: ODACHI, iai: IAI, yumi: YUMI };
