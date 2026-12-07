// nagi.js（縦切りの写し：lab_char/nagi.js のまま。足したのは刀の info.tip だけ。相手の塗りと得物は rivals.js）：VRoid 系の VRM（見本 AvatarSample_B を想定）を、読み込んだ後にコードで「ナギ」へ作り替える。モデルのファイルは書き換えない（リポジトリにも置かない）。
// (1) 全部の部品を2つのメッシュ（体＋髪＋小物／顔＝モーフあり）へ結合し、テクスチャを1枚（アトラス）へ。描画回数を減らす。
// (2) アトラスの上で描き替え：右袖を紺（片袖だけ白）、腹を覆う紺のインナー、スカートを紺、靴底を黄。静止姿勢の位置を UV へ焼く方式なので、UV の配置を知らなくてよい。
// (3) 服のしわの線（肘・脇・腰）と、顔影のしきい値マップを、同じ「位置を UV へ焼く」道具で描く。
// (4) 小物（刀・首のマフラーの輪・背負いと黒猫ヨル・絆創膏）を、骨に 100% の重みで同じメッシュへ入れる。
// (5) opt.shape：ナギの設定（docs/60・旧 char.js）へ形を寄せる。長い髪と髪飾り（星・ピン・リボン）とスカートを外し、上着を腰の上で切り、肌を押し出した殻で短パンを作り、髪を暗い藍の一色にする。
//     高いポニーテールの根元（玉と髪ゴム）はここ、尾は lab.js の揺れ物。部品の名前（HAIR_03 など）は AvatarSample_B の並びに合わせてあり、別のモデルでは合わない（docs/72 §10）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lineHull } from './lod.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const kindOf = (n) => /EYE/i.test(n) ? 4 : /Face_\d|Face_00/i.test(n) && /SKIN/i.test(n) ? 2 : /HAIR/i.test(n) ? 3 : /SKIN/i.test(n) ? 1 : /FACE/i.test(n) ? 4 : 0;
const lin = (hex) => new THREE.Color(hex);   // three が sRGB→リニアへ直す
const NAVY = [43, 53, 102], NAVY_D = [32, 35, 63], YEL = [244, 194, 30], CREAM = [243, 226, 196], TEE = [246, 240, 226], SHORTS = [31, 33, 80];
const HAIR_D = [26, 27, 52], HAIR_L = [70, 74, 124];   // 髪：暗い藍の一色（インナーカラーを消す）
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function buildNagi(vrm, root, rig, opt) {
  const info = {}, s = rig.s, H = vrm.humanoid;
  root.updateMatrixWorld(true);
  const prims = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh) prims.push(o); });
  const skel = prims[0].skeleton, bindM = prims[0].bindMatrix, parent = prims[0].parent;
  const toModel = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(prims[0].matrixWorld), fromModel = toModel.clone().invert();   // メッシュの座標 ⇄ 模型の座標（+x 進行方向、+z 正面）
  const boneIdx = (n) => skel.bones.indexOf(H.getRawBoneNode(n));

  // ── アトラス：棚詰め ──
  const items = prims.map((m) => { const mat = Array.isArray(m.material) ? m.material[0] : m.material; return { m, mat, name: mat.name || '', kind: kindOf(mat.name || ''), tex: mat.map || null, img: mat.map ? mat.map.image : null }; });
  // アトラスは最初から opt.atlas（既定 2048²）で作る。部品のテクスチャは辺の AS/4 まで（4096² で作って縮めていた時と同じ画素の密度。docs/72 §12）
  const AS = opt.atlas || 2048, G = Math.max(2, AS / 512);
  const texs = [...new Set(items.map((i) => i.tex))].map((t) => { const img = t && t.image, w0 = img ? img.width : 8, h0 = img ? img.height : 8, k = Math.min(1, AS / 4 / Math.max(w0, h0)); return { t, img, w: Math.max(4, Math.round(w0 * k)), h: Math.max(4, Math.round(h0 * k)) }; }); texs.sort((a, b) => b.h - a.h); let x = 0, y = 0, rowH = 0;
  for (const t of texs) { if (x + t.w + 2 * G > AS) { x = 0; y += rowH; rowH = 0; } t.x = x + G; t.y = y + G; x += t.w + 2 * G; rowH = Math.max(rowH, t.h + 2 * G); }
  if (y + rowH > AS) console.warn('[nagi] atlas overflow');
  const cv = document.createElement('canvas'); cv.width = cv.height = AS; const cx = cv.getContext('2d', { willReadFrequently: true });
  for (const t of texs) { if (t.img) { cx.drawImage(t.img, t.x - G, t.y - G, t.w + 2 * G, t.h + 2 * G); cx.clearRect(t.x, t.y, t.w, t.h); cx.drawImage(t.img, t.x, t.y, t.w, t.h); } else { cx.fillStyle = '#fff'; cx.fillRect(t.x - G, t.y - G, t.w + 2 * G, t.h + 2 * G); } }
  const white = texs.find((t) => !t.img) || (() => { cx.fillStyle = '#fff'; cx.fillRect(AS - 24, AS - 24, 24, 24); return { x: AS - 16, y: AS - 16, w: 8, h: 8 }; })();
  const tileOf = new Map(texs.map((t) => [t.t, t]));
  info.atlas = AS; info.textures = texs.length;

  // ── 部品ごとに形を取り出す（UV はアトラスへ）──
  let parts = items.map((it) => {
    const g = it.m.geometry, P = g.attributes.position, n = P.count, tile = tileOf.get(it.tex), UV = g.attributes.uv;
    const uv = new Float32Array(n * 2), pos = new Float32Array(n * 3), tp = V();
    for (let i = 0; i < n; i++) { const u = Math.min(1, Math.max(0, UV.getX(i))), v = Math.min(1, Math.max(0, UV.getY(i))); uv[i * 2] = (tile.x + u * tile.w) / AS; uv[i * 2 + 1] = (tile.y + v * tile.h) / AS; tp.fromBufferAttribute(P, i).applyMatrix4(toModel); pos[i * 3] = tp.x; pos[i * 3 + 1] = tp.y; pos[i * 3 + 2] = tp.z; }
    let idx = Array.from(g.index.array); if (g.groups.length > 1) idx = idx.slice(g.groups[0].start, g.groups[0].start + g.groups[0].count);
    return Object.assign(it, { tile, uv, mpos: pos, idx, n, line: /SKIN|CLOTH/i.test(it.name) ? 1 : 0, face: !!(g.morphAttributes.position && g.morphAttributes.position.length) });
  });
  // ── ナギの形へ（opt.shape）：長い髪・髪飾り（星・ピン・リボン）・スカートを外し、上着を腰の上で切る ──
  const RR = rig.rest, cutY = RR.spine.y + 0.035 * s, teeY = cutY - 0.045 * s, hemY = RR.leftUpperLeg.y - 0.125 * s;   // 上着の裾／中のTシャツの裾／短パンの裾（模型の座標の高さ）
  info.shape = { cutY: +cutY.toFixed(3), hemY: +hemY.toFixed(3), dropped: 0, droppedTris: 0 };
  if (opt.prep) { opt.prep({ parts, R: RR, s, info }); parts = parts.filter((p) => p.idx.length); }   // 相手（rivals.js）：部品を外す・隠れた肌を捨てる
  if (opt.shape) {
    const minY = (p) => { let m = 9; for (const v of p.idx) m = Math.min(m, p.mpos[v * 3 + 1]); return m; };
    for (const p of parts) {
      const drop = (p.kind === 3 && (/HAIR_0[346]/i.test(p.name) || minY(p) < RR.neck.y - 0.03 * s)) || /Bottoms/i.test(p.name);
      if (drop) { info.shape.dropped++; info.shape.droppedTris += p.idx.length / 3; p.idx = []; continue; }
      if (/Tops/i.test(p.name)) { const keep = []; for (let i = 0; i < p.idx.length; i += 3) { const yc = (p.mpos[p.idx[i] * 3 + 1] + p.mpos[p.idx[i + 1] * 3 + 1] + p.mpos[p.idx[i + 2] * 3 + 1]) / 3; if (yc >= cutY) keep.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); else info.shape.droppedTris++; } p.idx = keep; } }
    parts = parts.filter((p) => p.idx.length); }
  // 服の下に隠れて見えない肌の三角形（テクスチャが透明）を捨てる
  const alphaAt = (() => { const cache = new Map(); return (tile, u, v) => { let d = cache.get(tile); if (!d) { d = cx.getImageData(tile.x, tile.y, tile.w, tile.h); cache.set(tile, d); } const px = Math.min(tile.w - 1, Math.max(0, Math.floor(u * AS - tile.x))), py = Math.min(tile.h - 1, Math.max(0, Math.floor(v * AS - tile.y))); return d.data[(py * tile.w + px) * 4 + 3]; }; })();
  let culled = 0;
  for (const p of parts) { if (!p.img || p.kind !== 1 || p.face) continue; const keep = [];
    for (let i = 0; i < p.idx.length; i += 3) { const a = p.idx[i], b = p.idx[i + 1], c = p.idx[i + 2]; let vis = 0;
      for (const [wa, wb, wc] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) { if (alphaAt(p.tile, p.uv[a * 2] * wa + p.uv[b * 2] * wb + p.uv[c * 2] * wc, p.uv[a * 2 + 1] * wa + p.uv[b * 2 + 1] * wb + p.uv[c * 2 + 1] * wc) > 100) { vis = 1; break; } }
      if (vis) keep.push(a, b, c); else culled++; }
    p.idx = keep; }
  if (opt.repaint || opt.cull) for (const p of parts) { if (p.kind !== 1 || p.face) continue; let topsX = 0; parts.forEach((q) => { if (/Tops/i.test(q.name)) for (let i = 0; i < q.n; i++) topsX = Math.max(topsX, Math.abs(q.mpos[i * 3])); });   // 袖がどこまであるか（半袖のモデルで腕を消さない）
    const keep = [], M = p.mpos, sx = Math.abs(rig.rest.leftUpperArm.x), wx = Math.min(Math.abs(rig.rest.leftHand.x), topsX), ay = rig.rest.leftUpperArm.y, hy = rig.rest.hips.y, ny = rig.rest.neck.y;
    for (let i = 0; i < p.idx.length; i += 3) { let hid = 1; for (let k = 0; k < 3; k++) { const v = p.idx[i + k], x = Math.abs(M[v * 3]), y = M[v * 3 + 1], z = M[v * 3 + 2];
        const inSleeve = x > sx + 0.035 * s && x < wx - 0.05 * s && y > ay - 0.08 * s, back = x < sx * 0.8 && y > (opt.shape ? cutY + 0.03 * s : hy + 0.05 * s) && y < ny - 0.07 * s && z < -0.03 * s; if (!inSleeve && !back) { hid = 0; break; } }
      if (hid) culled++; else keep.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
    p.idx = keep; }
  info.culledTris = culled;

  // ── 位置を UV へ焼く道具：tile の画素ごとに、その画素に写る表面の「静止姿勢での位置（模型の座標）」を fn に渡す ──
  const _bp = V();
  function bake(ctx, scale, sel, fn, org = [0, 0]) {   // org：ctx の原点（アトラスの画素）。顔影の絵は顔のタイルだけを覆う
    for (const t of texs) { const ps = parts.filter((p) => p.tile === t && sel(p)); if (!ps.length) continue;
      const x0 = Math.floor((t.x - 2 - org[0]) * scale), y0 = Math.floor((t.y - 2 - org[1]) * scale), w = Math.ceil((t.w + 4) * scale), h = Math.ceil((t.h + 4) * scale), im = ctx.getImageData(x0, y0, w, h), D = im.data, done = new Uint8Array(w * h), K = AS * scale, X0 = x0 + org[0] * scale, Y0 = y0 + org[1] * scale;
      for (const p of ps) for (let i = 0; i < p.idx.length; i += 3) { const a = p.idx[i], b = p.idx[i + 1], c = p.idx[i + 2];
        const ax = p.uv[a * 2] * K - X0, ay = p.uv[a * 2 + 1] * K - Y0, bx = p.uv[b * 2] * K - X0, by = p.uv[b * 2 + 1] * K - Y0, cx2 = p.uv[c * 2] * K - X0, cy2 = p.uv[c * 2 + 1] * K - Y0;
        const den = (by - cy2) * (ax - cx2) + (cx2 - bx) * (ay - cy2); if (Math.abs(den) < 1e-9) continue;
        const mnx = Math.max(0, Math.floor(Math.min(ax, bx, cx2) - 1)), mxx = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx2) + 1)), mny = Math.max(0, Math.floor(Math.min(ay, by, cy2) - 1)), mxy = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy2) + 1));
        for (let py = mny; py <= mxy; py++) for (let px = mnx; px <= mxx; px++) { const fx = px + 0.5, fy = py + 0.5; const wa = ((by - cy2) * (fx - cx2) + (cx2 - bx) * (fy - cy2)) / den, wb = ((cy2 - ay) * (fx - cx2) + (ax - cx2) * (fy - cy2)) / den, wc = 1 - wa - wb;
          const e = -0.6 / Math.sqrt(Math.abs(den)); if (wa < e || wb < e || wc < e) continue; const k = py * w + px; if (done[k]) continue; done[k] = 1;
          _bp.set(p.mpos[a * 3] * wa + p.mpos[b * 3] * wb + p.mpos[c * 3] * wc, p.mpos[a * 3 + 1] * wa + p.mpos[b * 3 + 1] * wb + p.mpos[c * 3 + 1] * wc, p.mpos[a * 3 + 2] * wa + p.mpos[b * 3 + 2] * wb + p.mpos[c * 3 + 2] * wc);
          fn(D, k * 4, _bp, p); } }
      ctx.putImageData(im, x0, y0); }
  }
  const R = rig.rest, DECK = 0, lum = (D, i) => (D[i] * 0.3 + D[i + 1] * 0.55 + D[i + 2] * 0.15) / 255, set = (D, i, c, k) => { D[i] = Math.min(255, c[0] * k); D[i + 1] = Math.min(255, c[1] * k); D[i + 2] = Math.min(255, c[2] * k); };
  const shX = Math.abs(R.leftUpperArm.x), elX = Math.abs(R.leftLowerArm.x), wrX = Math.abs(R.leftHand.x), armY = R.leftUpperArm.y, hipY = R.hips.y, chestY = (R.upperChest || R.chest).y, neckY = R.neck.y;
  if (opt.repaint) {
    // 上着：胴は紺へ。右袖（刀の腕）は白→紺、袖口に黄。左袖は白のまま＝片袖だけ白（師匠の袖）
    bake(cx, 1, (p) => /Tops/i.test(p.name), (D, i, p) => { const l = lum(D, i), right = p.x < -shX * 0.92;
      if (right && l > 0.32) { set(D, i, NAVY, 0.55 + l * 0.75); if (-p.x > wrX - 0.035 * s) set(D, i, YEL, 0.6 + l * 0.5); }
      else if (l < 0.32) set(D, i, NAVY, 0.42 + l * 3.4);
      else if (!right && Math.abs(p.x) > wrX - 0.035 * s) set(D, i, NAVY, 0.5 + l * 0.6);
      if (opt.shape && Math.abs(p.x) < shX * 0.95 && p.y < cutY + 0.045 * s) { const d = p.y - cutY; set(D, i, (d > 0.012 * s && d < 0.018 * s) || (d > 0.028 * s && d < 0.033 * s) ? CREAM : NAVY_D, 1); } });   // 切った裾にゴム編みの帯（紺＋白の2本線）
    if (opt.shape) {   // 髪：明るさだけ残して暗い藍の一色へ（インナーカラーと見本の紫を消す）。幅を狭めて、房の描き込みを弱める
      for (const t of texs) { if (!t.img || !parts.some((p) => p.tile === t && p.kind === 3)) continue; const im = cx.getImageData(t.x, t.y, t.w, t.h), D = im.data;
        for (let i = 0; i < D.length; i += 4) { const k = sm(0.06, 0.9, lum(D, i)) * 0.62; for (let c = 0; c < 3; c++) D[i + c] = HAIR_D[c] + (HAIR_L[c] - HAIR_D[c]) * k; }
        cx.putImageData(im, t.x, t.y); } }
    // 体：腹と胸の肌を紺のインナーで覆う
    if (!opt.shape) bake(cx, 1, (p) => p.kind === 1 && !p.face, (D, i, p) => { if (p.y > hipY - 0.02 * s && p.y < neckY - 0.03 * s && Math.abs(p.x) < shX * 0.95) set(D, i, NAVY_D, 0.8 + lum(D, i) * 0.45); });
    else bake(cx, 1, (p) => p.kind === 1 && !p.face, (D, i, p) => { const ax = Math.abs(p.x); if (ax > shX * 0.95 || p.y > neckY - 0.03 * s) return;   // 中は紺のインナー、上着の裾の下に白いTシャツの裾だけのぞかせる（胸まで白くすると、胸の凹凸でセルの陰がまだらになった）、その下は紺の短パン
      if (p.y > cutY + 0.012 * s) set(D, i, NAVY_D, 0.8 + lum(D, i) * 0.45); else if (p.y > teeY) set(D, i, TEE, 0.86 + 0.14 * sm(teeY, teeY + 0.02 * s, p.y)); else if (p.y > hemY - 0.01 * s) set(D, i, SHORTS, 1); });
    if (opt.shape) bake(cx, 1, (p) => p.kind === 1 && !p.face, (D, i, p) => { if (p.y < hemY && p.y > RR.leftLowerLeg.y + 0.03 * s && (lum(D, i) < 0.42 || Math.abs(D[i] - D[i + 2]) < 25)) { D[i] = 205; D[i + 1] = 158; D[i + 2] = 137; } });   // 太腿のベルトを消して肌に
    // 肌を明るく（見本は日焼けした肌。ナギは白めの肌）
    bake(cx, 1, (p) => p.kind === 1 || p.kind === 2, (D, i) => { if (D[i] > D[i + 2] + 14 && D[i] > 110) { D[i] = Math.min(255, D[i] * 0.72 + 250 * 0.3); D[i + 1] = Math.min(255, D[i + 1] * 0.72 + 222 * 0.3); D[i + 2] = Math.min(255, D[i + 2] * 0.72 + 204 * 0.3); } });
    // スカート→紺、靴底→黄、靴の水色の帯→黄
    bake(cx, 1, (p) => /Bottoms/i.test(p.name), (D, i) => { set(D, i, NAVY_D, 0.45 + lum(D, i) * 1.25); });
    bake(cx, 1, (p) => /Shoes/i.test(p.name), (D, i, p) => { const l = lum(D, i); if (p.y < 0.03 * s && l > 0.35) set(D, i, YEL, 0.55 + l * 0.5); else if (D[i + 2] > D[i] + 50) set(D, i, YEL, 0.5 + l * 0.7); });
  }
  if (opt.paint) opt.paint({ bake, cx, texs, parts, lum, set, sm, R, s, shX, elX, wrX, armY, hipY, chestY, neckY });   // 相手の塗り（rivals.js）
  if (opt.wrinkles) {
    // 服のしわ：腕は（腕に沿った距離 a、腕まわりの角度 th）、胴は（高さ y、胴まわりの角度 th）の面で、短い弧の線＋片側に陰を置く
    const arcs = [];   // {arm:±1|0, c: 中心（a か y）, th0, dth, bow, w}
    for (const sg of [1, -1]) { for (const [da, th0, dth, bow] of [[-0.012, 1.2, 0.9, 0.012], [0.01, 1.5, 1.1, -0.01], [0.03, 1.0, 0.7, 0.014], [-0.03, 1.9, 0.6, -0.012]]) arcs.push({ arm: sg, c: elX + da * s, th0, dth, bow: bow * s });
      for (const [da, th0, dth, bow] of [[0.035, -1.4, 0.8, 0.02], [0.06, -1.1, 0.6, 0.026], [0.02, 2.4, 0.6, -0.016]]) arcs.push({ arm: sg, c: shX + da * s, th0, dth, bow: bow * s }); }
    for (const [dy, th0, dth, bow] of [[0.03, 1.0, 0.55, 0.018], [0.0, 1.15, 0.7, -0.014], [0.05, -1.05, 0.5, 0.016], [-0.01, -1.2, 0.65, -0.014], [0.09, 2.6, 0.5, 0.012], [0.07, -2.5, 0.5, 0.012]]) arcs.push({ arm: 0, c: hipY + 0.1 * s + dy * s, th0, dth, bow: bow * s });
    const W = 0.0032 * s;
    bake(cx, 1, (p) => p.kind === 0, (D, i, p, part) => { if (/Shoes/i.test(part.name)) return; let a, th, arm = 0;
      if (Math.abs(p.x) > shX * 0.95 && p.y > armY - 0.09 * s) { arm = Math.sign(p.x); a = Math.abs(p.x); th = Math.atan2(p.z, p.y - armY); } else { a = p.y; th = Math.atan2(p.x, p.z); }
      let line = 0, shade = 0;
      for (const A of arcs) { if (A.arm !== arm) continue; let dt = th - A.th0; if (dt > Math.PI) dt -= 2 * Math.PI; if (dt < -Math.PI) dt += 2 * Math.PI; const u = dt / A.dth; if (Math.abs(u) > 1) continue;
        const d = a - (A.c + A.bow * (1 - u * u)), tp = 1 - u * u; if (Math.abs(d) < W * tp) line = 1; else if (d * Math.sign(A.bow) < 0 && Math.abs(d) < W * 4.5 * tp * tp) shade = 1; }
      if (line) { const l = lum(D, i); if (l > 0.4) { D[i] *= 0.5; D[i + 1] *= 0.46; D[i + 2] *= 0.66; } else { D[i] *= 0.45; D[i + 1] *= 0.45; D[i + 2] *= 0.55; } }
      else if (shade) { D[i] *= 0.8; D[i + 1] *= 0.78; D[i + 2] *= 0.9; } });
  }
  // 顔影のしきい値マップ（R＝右から、G＝左から）。顔の肌のタイルだけを覆う絵（前はアトラス全体を覆う 1024² で、使うのは顔の所だけだった）。顔のタイルの 1 辺を 256 画素（前と同じ密度）
  const HC = R.head.clone().add(V(0, 0.075 * s, 0.012 * s)), HS = 0.108 * s;
  const fts = texs.filter((t) => parts.some((p) => p.tile === t && p.kind === 2)), fx0 = fts.length ? Math.min(...fts.map((t) => t.x)) - G : 0, fy0 = fts.length ? Math.min(...fts.map((t) => t.y)) - G : 0, fx1 = fts.length ? Math.max(...fts.map((t) => t.x + t.w)) + G : 8, fy1 = fts.length ? Math.max(...fts.map((t) => t.y + t.h)) + G : 8;
  const ths = Math.min(1, 1024 / AS), tc = document.createElement('canvas'); tc.width = Math.max(4, Math.ceil((fx1 - fx0) * ths)); tc.height = Math.max(4, Math.ceil((fy1 - fy0) * ths));
  const thRect = [fx0 / AS, fy0 / AS, AS / (tc.width / ths), AS / (tc.height / ths)];   // シェーダー：uv' = (uv − xy)·zw
  const tx = tc.getContext('2d', { willReadFrequently: true }); tx.fillStyle = 'rgb(128,128,0)'; tx.fillRect(0, 0, tc.width, tc.height);
  const thr = (x, y, z) => { const th = Math.atan2(x, z); let m = (1 - Math.cos(Math.min(Math.PI, Math.max(0, th + Math.PI / 2 + 0.3)))) / 2;
    m += 0.2 * Math.exp(-(((x + 0.44) / 0.2) ** 2 + ((y + 0.14) / 0.2) ** 2));      // 光と反対の頬に三角の明かりを残す
    m -= 0.1 * Math.exp(-(((x + 0.13) / 0.07) ** 2 + ((y + 0.1) / 0.16) ** 2));     // 鼻の脇の陰
    m -= 0.25 * Math.max(0, Math.min(1, (-y - 0.72) / 0.25));                        // あごの下は早く陰へ
    return Math.max(0.02, Math.min(0.98, m)); };
  bake(tx, ths, (p) => p.kind === 2, (D, i, p) => { const x = (p.x - HC.x) / HS, y = (p.y - HC.y) / HS, z = (p.z - HC.z) / HS; D[i] = thr(x, y, z) * 255; D[i + 1] = thr(-x, y, z) * 255; D[i + 2] = 0; D[i + 3] = 255; }, [fx0, fy0]);

  // ── 小物：模型の座標（静止姿勢）で作り、骨に 100% で付ける ──
  const gear = [];   // {geo（模型の座標）, color, bone, line, kind}
  const add = (geo, color, bone, line = 1, kind = 0) => gear.push({ geo: geo.index ? geo.toNonIndexed() : geo, color: lin(color), bone, line, kind });
  const place = (geo, pos, q) => { const m = new THREE.Matrix4().compose(pos, q || new THREE.Quaternion(), V(1, 1, 1)); geo.applyMatrix4(m); return geo; };
  const qTo = (from, to) => new THREE.Quaternion().setFromUnitVectors(from, to.clone().normalize());
  if (!opt.noKatana) { // 刀：右手。静止姿勢では刃先が +z（motion.js の約束）
    const hp = R.rightHand.clone().add(V(-0.072 * s, -0.03 * s, 0.012 * s)), q = qTo(V(0, 1, 0), V(0, 0, 1)), rings = [], N = 14, Lb = 0.74 * s;
    for (let i = 0; i <= N; i++) { const u = i / N, yy = 0.11 * s + u * Lb, cvv = -u * u * 0.05 * s, w = (0.016 - 0.004 * u) * s * (u > 0.93 ? (1 - u) / 0.07 * 0.9 + 0.1 : 1); rings.push([V(cvv + w, yy, 0), V(cvv, yy, 0.0035 * s), V(cvv - w * 0.9, yy, 0), V(cvv, yy, -0.0035 * s)]); }
    add(place(loft(rings), hp, q), 0xe8eef8, 'rightHand', 1, 5);
    info.tip = hp.clone().add(V(0, 0, 0.11 * s + Lb)); info.grip = hp.clone(); info.tipBack = hp.clone();   // 縦切り：刃先と握りの静止位置（chars.js が手の骨からの相対で覚える）
    const grip = new THREE.CylinderGeometry(0.015 * s, 0.016 * s, 0.24 * s, 8); grip.translate(0, -0.02 * s, 0); add(place(grip, hp, q), 0x2a2440, 'rightHand');
    const tsuba = new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.008 * s, 12); tsuba.translate(0, 0.105 * s, 0); add(place(tsuba, hp, q), 0xd9a520, 'rightHand'); }
  if (opt.gear || opt.muffler) {   // opt.muffler：首の輪だけ（?orig=1 の凪。docs/95 §9）
    { // マフラーの首の輪（ひだのある太い輪）
      const rings = [], R0 = 0.066 * s; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, r = []; for (let k = 0; k < 8; k++) { const b = k / 8 * Math.PI * 2, rr = R0 + Math.cos(b) * 0.022 * s * (1 + 0.3 * Math.sin(a * 3 + 1)); r.push(V(Math.sin(a) * rr * 1.1, Math.sin(b) * 0.036 * s * (1 + 0.2 * Math.sin(a * 2)) + 0.014 * s * Math.sin(a * 2 + 1), Math.cos(a) * rr - 0.006 * s)); } rings.push(r); }
      add(place(loft(rings, false), R.neck.clone().add(V(0, 0.024 * s, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.26, 0, 0))), 0xa58842, 'neck'); }
    if (opt.gear) { // 背負い（運び屋の箱）と、そこから顔を出す黒猫ヨル。猫は追走カメラの側（体の右＝-x）を向く
      const top = R.upperChest ? 'upperChest' : 'chest', bp = R[top].clone().add(V(0, -0.045 * s, -0.135 * s));
      const box = new THREE.BoxGeometry(0.25 * s, 0.3 * s, 0.13 * s, 3, 3, 2); { const P = box.attributes.position, t = V(); for (let i = 0; i < P.count; i++) { t.fromBufferAttribute(P, i); const k = 1 - 0.1 * (Math.abs(t.y) / (0.15 * s)) ** 2 - 0.12 * (Math.abs(t.x) / (0.125 * s)) ** 2; P.setXYZ(i, t.x * (0.92 + 0.08 * k), t.y, t.z * k); } box.computeVertexNormals(); }
      add(place(box, bp), 0x30345e, top);
      const flap = new THREE.BoxGeometry(0.255 * s, 0.07 * s, 0.14 * s); add(place(flap, bp.clone().add(V(0, 0.125 * s, 0))), 0xf1ece4, top);
      for (const sx of [-1, 1]) { const st = new THREE.BoxGeometry(0.03 * s, 0.3 * s, 0.012 * s); add(place(st, R[top].clone().add(V(sx * 0.075 * s, -0.02 * s, 0.075 * s)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0))), 0x30345e, top, 0); }
      const cp = bp.clone().add(V(-0.045 * s, 0.215 * s, 0.0)), cq = qTo(V(0, 0, 1), V(-1, 0.05, 0.25));   // 猫の顔は cq の +z
      const head = new THREE.SphereGeometry(0.062 * s, 14, 10); head.scale(1.12, 0.92, 1); add(place(head, cp, cq), 0x17151f, top);
      for (const sx of [-1, 1]) { const ear = new THREE.ConeGeometry(0.026 * s, 0.05 * s, 4); ear.rotateY(Math.PI / 4); ear.translate(sx * 0.04 * s, 0.062 * s, -0.004 * s); add(place(ear, cp, cq), 0x17151f, top);
        const eye = new THREE.SphereGeometry(0.016 * s, 8, 6); eye.scale(1, 1.15, 0.35); eye.translate(sx * 0.026 * s, 0.006 * s, 0.056 * s); add(place(eye, cp, cq), 0xffd53a, top, 0, 4);
        const pup = new THREE.SphereGeometry(0.006 * s, 6, 5); pup.scale(0.7, 2.1, 0.35); pup.translate(sx * 0.026 * s, 0.006 * s, 0.061 * s); add(place(pup, cp, cq), 0x0b0a10, top, 0, 4);
        const paw = new THREE.SphereGeometry(0.02 * s, 8, 6); paw.scale(1, 0.7, 1.2); paw.translate(sx * 0.035 * s, -0.052 * s, 0.045 * s); add(place(paw, cp, cq), 0x17151f, top); }
      const nose = new THREE.SphereGeometry(0.006 * s, 6, 4); nose.translate(0, -0.012 * s, 0.062 * s); add(place(nose, cp, cq), 0xe58a8a, top, 0, 4); }
    if (opt.gear && opt.shape) { // 高いポニーテールの根元：髪の玉（結び目のふくらみ）と黄の髪ゴム。尾は lab.js の揺れ物（info.pony の位置から）
      const root = R.head.clone().add(V(0, 0.172 * s, -0.112 * s)), ax = V(0, 0.42, -1).normalize(), q = qTo(V(0, 0, 1), ax);
      const puff = new THREE.SphereGeometry(0.036 * s, 12, 8); puff.scale(1.05, 0.9, 1.15); add(place(puff, root.clone().addScaledVector(ax, -0.012 * s), q), 0x2b2c55, 'head', 1, 0);
      const tie = new THREE.TorusGeometry(0.024 * s, 0.0085 * s, 6, 14); add(place(tie, root.clone().addScaledVector(ax, 0.018 * s), q), 0xf4c21e, 'head', 1, 0);
      info.pony = { bone: 'head', off: root.clone().addScaledVector(ax, 0.026 * s).sub(R.head), dir: ax }; }
    if (opt.gear) { // 絆創膏：左の頬（顔の肌の頂点から、狙った位置にいちばん近い所を探して貼る）
      const fp = parts.find((p) => p.kind === 2); if (fp) { const tgt = HC.clone().add(V(-0.36 * HS, -0.36 * HS, 0.6 * HS)); let best = -1, bd = 1e9; const t = V(); for (let i = 0; i < fp.n; i++) { t.set(fp.mpos[i * 3], fp.mpos[i * 3 + 1], fp.mpos[i * 3 + 2]); if (t.z < HC.z) continue; const d = Math.hypot(t.x - tgt.x, t.y - tgt.y); if (d < bd) { bd = d; best = i; } }
        const N = fp.m.geometry.attributes.normal, nn = V().fromBufferAttribute(N, best).transformDirection(toModel), pp = V(fp.mpos[best * 3], fp.mpos[best * 3 + 1], fp.mpos[best * 3 + 2]).addScaledVector(nn, 0.003 * s);
        const band = new THREE.PlaneGeometry(0.036 * s, 0.014 * s, 3, 1); { const P = band.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -((P.getX(i) / (0.018 * s)) ** 2) * 0.003 * s); }
        const q = qTo(V(0, 0, 1), nn).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.35)); add(place(band, pp, q), 0xf3e2c4, 'head', 0, 4);
        const pad = new THREE.PlaneGeometry(0.013 * s, 0.0125 * s); add(place(pad, pp.clone().addScaledVector(nn, 0.0005 * s), q), 0xe6cfa8, 'head', 0, 4); } }
  }
  if (opt.gearFn) opt.gearFn({ add, place, qTo, loft, R, s, info, V, THREE });   // 相手の得物と小物（rivals.js）

  // ── 結合 ──
  const wu = (white.x + white.w / 2) / AS, wv = (white.y + white.h / 2) / AS;
  // 線の太さの手描き係数 aLd（docs/78 §46、docs/88 案3）：太さ＝1＋aLd。(1) 谷（隣の頂点が接平面の手前にある凹み＝指の股・脇・襟の折れ）は線が詰まるので 0 へ（隙間を閉じる）。(2) 指・つま先・髪先は細く、胴・腰・腿の大きな塊は太く（骨の種類×重み）。部品ごとに元の頂点で一度だけ作る
  const boneW = (() => { const w = skel.bones.map((b) => { const n = b.name || ''; return /index|middle|ring|little|thumb|toe/i.test(n) ? -0.45 : /hair|J_Sec|Sec_/i.test(n) ? -0.32 : /hips|spine|chest|upperleg|upper_leg|thigh/i.test(n) ? 0.2 : 0; }); return w; })();
  const lwOf = (p) => { if (p.lw) return p.lw; const g = p.m.geometry, P = g.attributes.position, Nn = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = p.n, acc = new Float32Array(n), cnt = new Float32Array(n), I = g.index.array;
    const edge = (a, b) => { const dx = P.getX(b) - P.getX(a), dy = P.getY(b) - P.getY(a), dz = P.getZ(b) - P.getZ(a), l = Math.hypot(dx, dy, dz); if (l < 1e-7) return;
      acc[a] += (Nn.getX(a) * dx + Nn.getY(a) * dy + Nn.getZ(a) * dz) / l; cnt[a]++; acc[b] -= (Nn.getX(b) * dx + Nn.getY(b) * dy + Nn.getZ(b) * dz) / l; cnt[b]++; };
    for (let i = 0; i < p.idx.length; i += 3) { const a = p.idx[i], b = p.idx[i + 1], c = p.idx[i + 2]; edge(a, b); edge(b, c); edge(c, a); }
    const lw = new Float32Array(n);
    for (let i = 0; i < n; i++) { const cav = cnt[i] ? Math.min(1, Math.max(0, (acc[i] / cnt[i] - 0.03) / 0.14)) : 0; let bw = 0; for (let k = 0; k < 4; k++) bw += SW.getComponent(i, k) * (boneW[SI.getComponent(i, k)] || 0);
      lw[i] = Math.max(-1, bw - cav); }
    return (p.lw = lw); };
  // 部品の形：使う頂点だけに詰める（見本は部品どうしで頂点の列を共有しているので、そのまま写すと全部品が全頂点を持つ）。o：{idx, off(静止の高さ→法線方向へ押し出す量), color, white, kind, line}
  const geoOf = (p, o = {}) => { const src = p.m.geometry, I = o.idx || p.idx, map = new Int32Array(src.attributes.position.count).fill(-1), used = [];
    for (const v of I) if (map[v] < 0) { map[v] = used.length; used.push(v); }
    const n = used.length, g = new THREE.BufferGeometry(), f32 = (a, sz) => { const out = new Float32Array(n * sz); for (let i = 0; i < n; i++) for (let k = 0; k < sz; k++) out[i * sz + k] = a.getComponent(used[i], k); return out; };
    const pos = f32(src.attributes.position, 3), nor = f32(src.attributes.normal, 3);
    if (o.off) for (let i = 0; i < n; i++) { const d = o.off(p.mpos[used[i] * 3 + 1]); for (let k = 0; k < 3; k++) pos[i * 3 + k] += nor[i * 3 + k] * d; }
    const uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = o.white ? wu : p.uv[used[i] * 2]; uv[i * 2 + 1] = o.white ? wv : p.uv[used[i] * 2 + 1]; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const si = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) si[i * 4 + k] = src.attributes.skinIndex.getComponent(used[i], k);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(f32(src.attributes.skinWeight, 4), 4));
    const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = o.color ? o.color.r : 1; col[i * 3 + 1] = o.color ? o.color.g : 1; col[i * 3 + 2] = o.color ? o.color.b : 1; } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(o.kind !== undefined ? o.kind : p.kind), 1)); g.setAttribute('aLine', new THREE.BufferAttribute(new Float32Array(n).fill(o.line !== undefined ? o.line : p.line), 1));
    { const lw = lwOf(p), ld = new Float32Array(n); for (let i = 0; i < n; i++) ld[i] = lw[used[i]]; g.setAttribute('aLd', new THREE.BufferAttribute(ld, 1)); }
    if (p.face && !o.noMorph) { g.morphAttributes.position = src.morphAttributes.position.map((a) => new THREE.BufferAttribute(f32(a, 3), 3)); if (src.morphAttributes.normal) g.morphAttributes.normal = src.morphAttributes.normal.map((a) => new THREE.BufferAttribute(f32(a, 3), 3)); g.morphTargetsRelative = src.morphTargetsRelative; }
    g.setIndex(Array.from(I, (v) => map[v])); return g; };
  // 短パン：脚の付け根〜太腿の肌を、法線の向きへ少し押し出した殻（肌と同じ骨の重み＝脚と一緒に曲がる）。裾は少し広げる
  const shells = [];
  if (opt.shape) for (const p of parts) { if (p.kind !== 1 || p.face) continue; const I = [];
    for (let i = 0; i < p.idx.length; i += 3) { let ok = 1; for (let k = 0; k < 3; k++) { const v = p.idx[i + k], y = p.mpos[v * 3 + 1], x = Math.abs(p.mpos[v * 3]); if (y < hemY || y > teeY + 0.012 * s || x > 0.2 * s) { ok = 0; break; } } if (ok) I.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
    if (I.length) shells.push(geoOf(p, { idx: I, off: (y) => (0.007 + 0.012 * sm(hemY + 0.07 * s, hemY, y)) * s, color: lin(0x1f2150), white: true, kind: 0, line: 1 })); }
  if (opt.shells) shells.push(...opt.shells({ geoOf, parts, R, s, sm, lin }));   // 相手の殻（覆面など。rivals.js）
  info.shellTris = shells.reduce((a, g) => a + g.index.count / 3, 0);
  // 線（背面法）の形：服の下に隠れた肌（上着の中の胴、短パンの殻の中）には線を作らない。線の三角形はそのまま描画の負担なので
  const lineGeo = (p) => { if (p.kind !== 1 || p.face || !opt.shape) return geoOf(p); const I = [];
    for (let i = 0; i < p.idx.length; i += 3) { let hid = 1; for (let k = 0; k < 3; k++) { const v = p.idx[i + k], y = p.mpos[v * 3 + 1], x = Math.abs(p.mpos[v * 3]);
        if (!(x < shX * 0.95 && ((y > cutY + 0.01 * s && y < neckY - 0.03 * s) || (y > hemY + 0.012 * s && y < teeY)))) { hid = 0; break; } }
      if (!hid) I.push(p.idx[i], p.idx[i + 1], p.idx[i + 2]); }
    return I.length ? geoOf(p, { idx: I }) : null; };
  const gearGeo = (o) => { const g = o.geo.clone().applyMatrix4(fromModel), n = g.attributes.position.count, bi = boneIdx(o.bone), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { si[i * 4] = bi; sw[i * 4] = 1; col[i * 3] = o.color.r; col[i * 3 + 1] = o.color.g; col[i * 3 + 2] = o.color.b; uv[i * 2] = wu; uv[i * 2 + 1] = wv; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', g.attributes.position); out.setAttribute('normal', g.attributes.normal); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('aKind', new THREE.BufferAttribute(new Float32Array(n).fill(o.kind), 1)); out.setAttribute('aLine', new THREE.BufferAttribute(new Float32Array(n).fill(o.line), 1)); out.setAttribute('aLd', new THREE.BufferAttribute(new Float32Array(n), 1)); out.setIndex([...Array(n).keys()]); return out; };
  const bodyParts = parts.filter((p) => !p.face), faceParts = parts.filter((p) => p.face);
  const hairLine = opt.hairLine ? 1 : 0; bodyParts.forEach((p) => { if (p.kind === 3) p.line = hairLine; });
  const gBody = mergeGeometries([...bodyParts.map((p) => geoOf(p)), ...shells, ...gear.map(gearGeo)], false), gFace = faceParts.length ? mergeGeometries(faceParts.map((p) => geoOf(p)), false) : null;
  // 線（背面法）用：線を付ける部品だけ
  const gearL = gear.filter((o) => o.line).map(gearGeo);   // 小物（刀・フード・背負い等）の線は、もともと粗い形なので簡略化しない（フードの窓の縁で線が面から突き出た）
  let gBodyL = mergeGeometries([...bodyParts.filter((p) => p.line).map((p) => lineGeo(p)).filter(Boolean), ...shells, ...(opt.lineLod === false ? gearL : [])], false), faceL = faceParts.filter((p) => p.line), gFaceL = faceL.length ? mergeGeometries(faceL.map((p) => geoOf(p)), false) : null;
  info.tris = { body: gBody.index.count / 3, bodyLine0: gBodyL.index.count / 3 + (opt.lineLod === false ? 0 : gearL.reduce((a, g) => a + g.index.count / 3, 0)), face: gFace ? gFace.index.count / 3 : 0, faceLine0: gFaceL ? gFaceL.index.count / 3 : 0 };
  // 線の殻を簡略化（lod.js）：本体はそのまま、線の三角形だけを減らす。?lineLod=0 で前の（本体と同じ形の）線
  // 本体の簡略版（遠い・小さい時に代わりに描く。docs/78 §42）：UV・骨の重み・色は元のまま、継ぎ目と透明の抜ける面（髪の板）は崩さない。?bodyLod=0 で作らない
  let sample = null; const getSample = () => { if (sample) return sample; const img = cx.getImageData(0, 0, AS, AS).data; sample = (u, v) => { const k = (Math.min(AS - 1, Math.max(0, Math.floor(v * AS))) * AS + Math.min(AS - 1, Math.max(0, Math.floor(u * AS)))) * 4; return [img[k], img[k + 1], img[k + 2], img[k + 3]]; }; return sample; };
  let gBodyLo = null; if (opt.bodyLod !== false) { gBodyLo = lineHull(gBody, { body: true, sample: getSample(), white: [wu, wv], keep: opt.bodyLodKeep || 0.4, maxErr: 0.006 * s, pad: 0, flip: 0.9, wPen: 3e-6 * s * s, cPen: 6e-6 * s * s, uvPen: 1e-3 * s * s }); info.tris.bodyLo = gBodyLo.index.count / 3; }
  if (opt.lineLod !== false) { const sample = getSample();
    const lo = Object.assign({ sample, white: [wu, wv], keep: 0.24, maxErr: 0.0035 * s, pad: 0, flip: 0.92, wPen: 3e-6 * s * s, cPen: 6e-6 * s * s }, opt.lineLodOpt || {});
    gBodyL = lineHull(gBodyL, lo); if (gearL.length) { const gl = mergeGeometries(gearL, false); for (const k of Object.keys(gl.attributes)) if (!gBodyL.attributes[k]) gl.deleteAttribute(k); gBodyL = mergeGeometries([gBodyL, gl], false); }
    if (gFaceL) gFaceL = lineHull(gFaceL, Object.assign({}, lo, { keep: 0.4, maxErr: 0.0025 * s, pad: 0.0006 * s, cPen: 0.3e-6 * s * s, wPen: 0.5e-6 * s * s, flip: 0.85 }, opt.faceLodOpt || {})); }
  info.lod = [gBodyL.userData.lod, gFaceL && gFaceL.userData.lod]; info.tris.bodyLine = gBodyL.index.count / 3; info.tris.faceLine = gFaceL ? gFaceL.index.count / 3 : 0;
  return assemble(vrm, { geos: { body: gBody, bodyLo: gBodyLo, bodyL: gBodyL, face: gFace, faceL: gFaceL }, cv, tc, thRect, faceSrc: faceParts.length ? prims.indexOf(faceParts[0].m) : -1, info });
}
// 作り替えの結果（形・アトラス・顔影の絵）から描くメッシュを組む。IndexedDB のキャッシュ（cache.js）から戻す時もここを通る
export function assemble(vrm, res) {
  const prims = []; vrm.scene.traverse((o) => { if (o.isSkinnedMesh) prims.push(o); });
  const skel = prims[0].skeleton, bindM = prims[0].bindMatrix, parent = prims[0].parent, G = res.geos, src = res.faceSrc >= 0 ? prims[res.faceSrc] : null;
  const atlas = new THREE.CanvasTexture(res.cv); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter;
  const thMap = new THREE.CanvasTexture(res.tc); thMap.flipY = false; thMap.colorSpace = THREE.NoColorSpace; thMap.generateMipmaps = false; thMap.minFilter = THREE.LinearFilter;
  for (const p of prims) p.visible = false;
  const mk = (geo, mat, srcM) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(skel, bindM); m.frustumCulled = false; if (srcM) { m.morphTargetInfluences = srcM.morphTargetInfluences; m.morphTargetDictionary = srcM.morphTargetDictionary; } parent.add(m); return m; };
  return { atlas, thMap, thRect: res.thRect, info: res.info, res, make(celMat) {
    const mat = celMat({ map: atlas, alphaTest: 0.5, vertexColors: true, attr: true, side: THREE.DoubleSide, name: 'nagi' });
    const line = mat.clone(); line.uniforms = Object.assign({}, mat.uniforms, { uOutline: { value: 1 }, uWidth: { value: 0.0015 } }); line.side = THREE.BackSide; line.vertexColors = true; line.defines = Object.assign({}, line.defines, { USE_LD: 1 });   // aLd（線の太さ係数。geoOf が焼く）を読む
    const meshes = [mk(G.body, mat), mk(G.bodyL, line)]; meshes[1].userData.isLine = true;
    if (G.face) { meshes.push(mk(G.face, mat, src)); if (G.faceL) { const l = mk(G.faceL, line, src); l.userData.isLine = true; meshes.push(l); } }
    if (G.bodyLo) { const lo = mk(G.bodyLo, mat); lo.visible = false; lo.userData.isLod = true; meshes.lo = lo; }   // 本体の簡略版：meshes の外に持つ（映り込み・出し入れで一緒に触らない。chars.js が距離で切り替える）
    return meshes; } };
}
export function loft(rings, closed = true) {
  const n = rings[0].length, pos = [], idx = []; rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  if (closed) { const c0 = pos.length / 3; let m = V(0, 0, 0); rings[0].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c0, j, (j + 1) % n);
    const c1 = c0 + 1, L = rings.length - 1; m = V(0, 0, 0); rings[L].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c1, L * n + (j + 1) % n, L * n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
