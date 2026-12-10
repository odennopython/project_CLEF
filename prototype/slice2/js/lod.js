// lod.js：線（背面法）の殻を、簡略化した形で作る（docs/72 §12）。
// 線は「法線の向きへ少し膨らませた裏面」を描くだけなので、本体と同じ細かさは要らない。本体の三角形はそのままにして、線の殻だけを減らす。
// (1) 同じ位置で法線もほぼ同じ頂点を溶接（UV の継ぎ目で殻が割れないように。法線は平均。角は分けたまま）。(2) 線の色はテクスチャから頂点色へ焼き、UV はアトラスの白い所へ（継ぎ目の UV を気にしなくてよい）。
// (3) 二次誤差（Garland–Heckbert）で辺を潰す。残す頂点は元の頂点のどれか（位置・骨の重み・モーフは元のまま＝スキンとモーフがそのまま効く）。
//     骨の重みが違う頂点どうし・色が違う頂点どうしは潰しにくくし、縁（開いた辺）は形を保つ。面の裏返りと非多様体になる潰しは捨てる。
// (4) 潰した誤差の半分だけ、残した頂点を法線の向きへ出す（弦が面の内側へ入って線が痩せるのを埋める）。
import * as THREE from 'three';

const s2l = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };

// geo：索引つきの BufferGeometry（position・normal・uv・color・skinIndex・skinWeight・aKind・aLine、モーフ可）
// o：{ sample(u, v) → [r, g, b, a]（0〜255、sRGB）, white: [u, v], keep: 残す三角形の割合, maxErr: 潰す誤差の上限（形の単位＝m の RMS）, pad: 押し出しの上限 }
// ── 焼いた殻（docs/121 A-17）：lineHull の結果は、入力（全部の属性・索引・設定の数）が同じなら毎回同じ。素材を作る時に焼いて（tools/hull_bake.js）同梱し、起動では作らずに組み立て直す。
//   焼いた物は「残した元の頂点の番号（src）・位置・法線（・線の色・UV）・三角形の索引・統計」。ほかの属性（骨の重み・UV・色・モーフ）は入力から src で取り直す＝作った物と同じ配列になる。
//   入力の指紋（FNV-1a、2 本）が合わなければ今までどおり作る（服や見た目が変わっても正しい）。?nohullbake で焼いた物を使わない
export const HULL = { map: new Map(), rec: (typeof window !== 'undefined' && window.__hullRec) ? [] : null, hit: 0, miss: 0, ms: 0 };   // rec：焼きの道具（tools/hull_bake.js）が起動の前に window.__hullRec を立てると、作った殻を全部ためる
const fnv = (h1, h2, u8) => { for (let i = 0; i < u8.length; i++) { const c = u8[i]; h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519); } return [h1 >>> 0, h2 >>> 0]; };
function hullKey(geo, o) {
  let h = [2166136261, 3735928559]; const te = new TextEncoder(), bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const opt = {}; for (const k of Object.keys(o).sort()) if (typeof o[k] !== 'function' && k !== 'bake') opt[k] = o[k];
  h = fnv(h[0], h[1], te.encode(JSON.stringify(opt)));
  for (const name of Object.keys(geo.attributes).sort()) { const a = geo.attributes[name]; h = fnv(h[0], h[1], te.encode(name + ':' + a.itemSize + ':' + a.count + ':' + a.array.constructor.name)); h = fnv(h[0], h[1], bytes(a.array)); }
  h = fnv(h[0], h[1], bytes(geo.index.array));
  return h[0].toString(16).padStart(8, '0') + h[1].toString(16).padStart(8, '0');
}
// 焼いた束（assets/vrm/hull/<A|B|C>.bin）を読む：[u32 JSON の長さ][JSON][4 の倍数へ詰め][中身]。JSON＝[{ k, m, n, body, st, o: { src, pos, nor, col?, uv?, idx } }]（o は中身の先頭からのバイト位置）
const HULLP = {};
export function loadHullBake(key, base = 'assets/vrm/hull/') {
  if (HULLP[key]) return HULLP[key];
  if (typeof location !== 'undefined' && /[?&]nohullbake\b/.test(location.search)) return (HULLP[key] = Promise.resolve(0));
  return (HULLP[key] = fetch(base + key + '.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => { if (!ab) return 0;
    const jl = new DataView(ab).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, jl))), d0 = (4 + jl + 3) & ~3;
    for (const e of J) { const v = (T, off, len) => new T(ab, d0 + off, len); HULL.map.set(e.k, { m: e.m, n: e.n, st: e.st, src: v(Int32Array, e.o.src, e.m), pos: v(Float32Array, e.o.pos, e.m * 3), nor: v(Float32Array, e.o.nor, e.m * 3),
      col: e.o.col != null ? v(Float32Array, e.o.col, e.m * 3) : null, uv: e.o.uv != null ? v(Float32Array, e.o.uv, e.m * 2) : null, idx: e.big ? v(Uint32Array, e.o.idx, e.n) : v(Uint16Array, e.o.idx, e.n) }); }
    return J.length; }).catch(() => 0));
}
function fromBake(geo, B) {
  const out = new THREE.BufferGeometry(), m = B.m, src = B.src;
  for (const name in geo.attributes) { const a = geo.attributes[name], sz = a.itemSize, arr = new a.array.constructor(m * sz); for (let i = 0; i < m; i++) for (let k = 0; k < sz; k++) arr[i * sz + k] = a.getComponent(src[i], k); out.setAttribute(name, new THREE.BufferAttribute(arr, sz, a.normalized)); }
  out.attributes.position.array.set(B.pos); out.attributes.normal.array.set(B.nor); if (B.col && out.attributes.color) out.attributes.color.array.set(B.col); if (B.uv && out.attributes.uv) out.attributes.uv.array.set(B.uv);
  if (geo.morphAttributes.position) { for (const name in geo.morphAttributes) out.morphAttributes[name] = geo.morphAttributes[name].map((a) => { const arr = new Float32Array(m * 3); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) arr[i * 3 + k] = a.getComponent(src[i], k); return new THREE.BufferAttribute(arr, 3); }); out.morphTargetsRelative = geo.morphTargetsRelative; }
  out.setIndex(new THREE.BufferAttribute(B.idx.slice(), 1)); out.userData.lod = Object.assign({}, B.st, { baked: true }); return out;
}
const MEMO = !(typeof location !== 'undefined' && /[?&]perf=0\b/.test(location.search));
export function lineHull(geo, o) {
  const t0 = performance.now(), hk = (HULL.map.size || HULL.rec || MEMO) ? hullKey(geo, o) : null, B = hk && !HULL.rec ? HULL.map.get(hk) : null;
  if (B) { HULL.hit++; const r = fromBake(geo, B); HULL.ms += performance.now() - t0;
    if (typeof window !== 'undefined' && window.__hullCheck) { const c = lineHullMake(geo, o), d = { k: hk, attr: {}, idx: 0, verts: r.attributes.position.count, tris: r.index.count / 3 };   // 確かめ：作った物と焼いた物の、全部の属性の最大の差と、索引の違う数
      for (const nm in c.attributes) { const a = c.attributes[nm].array, b2 = r.attributes[nm] ? r.attributes[nm].array : null; let mx = b2 && b2.length === a.length ? 0 : Infinity; if (b2 && b2.length === a.length) for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i] - b2[i])); d.attr[nm] = mx; }
      const ia = c.index.array, ib = r.index.array; d.idx = ia.length === ib.length ? ia.reduce((s, v, i) => s + (v !== ib[i] ? 1 : 0), 0) : -1; d.idxType = ia.constructor.name === ib.constructor.name; (HULL.check = HULL.check || []).push(d); }
    return r; }
  HULL.miss++; const r = lineHullMake(geo, o); HULL.ms += performance.now() - t0;
  // docs/127 P1：焼いた物に無かった殻は、作った結果を焼いた物と同じ形で覚えておく（同じ入力の人物を作り直す時は作らずに組み立て直す。fromBake は作った物と差 0＝docs/121 A-17）。?perf=0 で前
  if (MEMO && hk && !HULL.rec && r.userData.src) { const c = (a) => (a ? a.slice() : null), A = r.attributes;
    HULL.map.set(hk, { m: A.position.count, n: r.index.count, st: r.userData.lod, src: Int32Array.from(r.userData.src), pos: c(A.position.array), nor: c(A.normal.array), col: !o.body && A.color ? new Float32Array(A.color.array) : null, uv: !o.body && A.uv ? c(A.uv.array) : null, idx: c(r.index.array) }); HULL.memo = (HULL.memo || 0) + 1; }
  if (HULL.rec && hk) HULL.rec.push({ k: hk, key: o.bake || '?', body: !!o.body, out: r });
  return r;
}
function lineHullMake(geo, o) {
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, COL = geo.attributes.color, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, KD = geo.attributes.aKind;
  const I0 = geo.index.array, n0 = P.count;
  // ── 頂点ごとの線の色（テクスチャ×頂点色、リニア）と、三角形ごとの透明の判定（元の線は alphaTest で抜けていた所） ──
  // o.body（本体の簡略版）：見えている面なので、色・UV・骨の重みは元のまま残し（色は頂点色をそのまま、UV の継ぎ目は溶接しない）、透明の抜けを持つ面（髪の板など）の頂点は潰さない
  const col = new Float32Array(n0 * 3);
  for (let i = 0; i < n0; i++) { if (o.body) { col[i * 3] = COL ? COL.getX(i) : 1; col[i * 3 + 1] = COL ? COL.getY(i) : 1; col[i * 3 + 2] = COL ? COL.getZ(i) : 1; continue; }
    const t = o.sample(UV.getX(i), UV.getY(i)), c = COL ? [COL.getX(i), COL.getY(i), COL.getZ(i)] : [1, 1, 1]; col[i * 3] = s2l(t[0]) * c[0]; col[i * 3 + 1] = s2l(t[1]) * c[1]; col[i * 3 + 2] = s2l(t[2]) * c[2]; }
  // ── 溶接：位置（0.05mm に丸める）と材質の種類が同じ頂点を1つに ──
  const key = new Map(), wid = new Int32Array(n0), rep = [];
  // 同じ位置でも法線が大きく違う頂点（襟の折り返しなどの角）は溶接しない：平均すると法線が狂い、線の殻が面の外へ突き出た
  for (let i = 0; i < n0; i++) { const k = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4) + ',' + (KD ? KD.getX(i) : 0) + (o.body ? ',' + Math.round(UV.getX(i) * 1e4) + ',' + Math.round(UV.getY(i) * 1e4) : ''); let L = key.get(k); if (!L) key.set(k, L = []);
    let w = -1; for (const c of L) { const r = rep[c]; if (N.getX(r) * N.getX(i) + N.getY(r) * N.getY(i) + N.getZ(r) * N.getZ(i) > 0.8) { w = c; break; } }
    if (w < 0) { w = rep.length; L.push(w); rep.push(i); } wid[i] = w; }
  const nv = rep.length, pos = new Float64Array(nv * 3), nor = new Float64Array(nv * 3), wc = new Float64Array(nv * 3), cnt = new Float64Array(nv);
  for (let i = 0; i < n0; i++) { const w = wid[i]; nor[w * 3] += N.getX(i); nor[w * 3 + 1] += N.getY(i); nor[w * 3 + 2] += N.getZ(i); wc[w * 3] += col[i * 3]; wc[w * 3 + 1] += col[i * 3 + 1]; wc[w * 3 + 2] += col[i * 3 + 2]; cnt[w]++; }
  for (let w = 0; w < nv; w++) { const r = rep[w]; pos[w * 3] = P.getX(r); pos[w * 3 + 1] = P.getY(r); pos[w * 3 + 2] = P.getZ(r); const l = Math.hypot(nor[w * 3], nor[w * 3 + 1], nor[w * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { nor[w * 3 + k] /= l; wc[w * 3 + k] /= cnt[w]; } }
  // 骨の重み（頂点ごとに 4 組）
  const bi = new Int32Array(nv * 4), bw = new Float32Array(nv * 4);
  for (let w = 0; w < nv; w++) for (let k = 0; k < 4; k++) { bi[w * 4 + k] = SI.getComponent(rep[w], k); bw[w * 4 + k] = SW.getComponent(rep[w], k); }
  const wDiff = (a, b) => { let d = 0; for (let k = 0; k < 4; k++) { const ia = bi[a * 4 + k], wa = bw[a * 4 + k]; let wb = 0; for (let j = 0; j < 4; j++) if (bi[b * 4 + j] === ia) wb += bw[b * 4 + j]; d += Math.abs(wa - wb); }
    for (let k = 0; k < 4; k++) { const ib = bi[b * 4 + k]; let found = 0; for (let j = 0; j < 4; j++) if (bi[a * 4 + j] === ib) found = 1; if (!found) d += bw[b * 4 + k]; } return d; };
  const cDiff = (a, b) => Math.abs(wc[a * 3] - wc[b * 3]) + Math.abs(wc[a * 3 + 1] - wc[b * 3 + 1]) + Math.abs(wc[a * 3 + 2] - wc[b * 3 + 2]);
  // ── 面（透明な面と潰れた面は捨てる） ──
  const F = [], lock = new Uint8Array(nv);
  for (let i = 0; i < I0.length; i += 3) { const a = I0[i], b = I0[i + 1], c = I0[i + 2];
    let tr = 0; if (o.sample) { for (const [wa, wb] of [[1 / 3, 1 / 3], [1, 0], [0, 1], [0, 0]]) { const wc = 1 - wa - wb; if (o.sample(UV.getX(a) * wa + UV.getX(b) * wb + UV.getX(c) * wc, UV.getY(a) * wa + UV.getY(b) * wb + UV.getY(c) * wc)[3] < (o.body ? 255 : 128)) tr++; } if (tr && !o.body) continue; }
    if (tr && o.body) { lock[wid[a]] = lock[wid[b]] = lock[wid[c]] = 1; }   // 一部でも抜ける面は線を作らない（元は alphaTest で画素ごとに抜けていた）
    const A = wid[a], B = wid[b], Cc = wid[c]; if (A === B || B === Cc || A === Cc) continue; F.push(A, B, Cc); }
  let nf = F.length / 3; const f = Int32Array.from(F), alive = new Uint8Array(nf).fill(1);
  const vf = Array.from({ length: nv }, () => []); for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) vf[f[i * 3 + k]].push(i);
  // ── 二次誤差（10 成分＋平面の数） ──
  const Q = new Float64Array(nv * 11), err = new Float64Array(nv);
  const addQ = (v, a, b, c, d, wt) => { const q = v * 11; Q[q] += a * a * wt; Q[q + 1] += a * b * wt; Q[q + 2] += a * c * wt; Q[q + 3] += a * d * wt; Q[q + 4] += b * b * wt; Q[q + 5] += b * c * wt; Q[q + 6] += b * d * wt; Q[q + 7] += c * c * wt; Q[q + 8] += c * d * wt; Q[q + 9] += d * d * wt; Q[q + 10] += wt; };
  const fn = (i, out) => { const a = f[i * 3] * 3, b = f[i * 3 + 1] * 3, c = f[i * 3 + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    out[0] = uy * vz - uz * vy; out[1] = uz * vx - ux * vz; out[2] = ux * vy - uy * vx; const l = Math.hypot(out[0], out[1], out[2]); out[3] = l; if (l > 0) { out[0] /= l; out[1] /= l; out[2] /= l; } return out; };
  const tn = [0, 0, 0, 0];
  for (let i = 0; i < nf; i++) { fn(i, tn); if (!(tn[3] > 0)) continue; const a = f[i * 3], d = -(tn[0] * pos[a * 3] + tn[1] * pos[a * 3 + 1] + tn[2] * pos[a * 3 + 2]); for (let k = 0; k < 3; k++) addQ(f[i * 3 + k], tn[0], tn[1], tn[2], d, 1); }
  // 縁（面が1つだけの辺）：辺を通り面に垂直な平面を重く足す＝裾や袖口の形を保つ
  { const ec = new Map(); for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) { const a = f[i * 3 + k], b = f[i * 3 + (k + 1) % 3], kk = a < b ? a * nv + b : b * nv + a; const e = ec.get(kk); if (e) e.n++; else ec.set(kk, { n: 1, a, b, fi: i }); }
    for (const e of ec.values()) { if (e.n !== 1) continue; fn(e.fi, tn); const ex = pos[e.b * 3] - pos[e.a * 3], ey = pos[e.b * 3 + 1] - pos[e.a * 3 + 1], ez = pos[e.b * 3 + 2] - pos[e.a * 3 + 2]; let px = ey * tn[2] - ez * tn[1], py = ez * tn[0] - ex * tn[2], pz = ex * tn[1] - ey * tn[0]; const l = Math.hypot(px, py, pz); if (!l) continue; px /= l; py /= l; pz /= l;
      const d = -(px * pos[e.a * 3] + py * pos[e.a * 3 + 1] + pz * pos[e.a * 3 + 2]); addQ(e.a, px, py, pz, d, 8); addQ(e.b, px, py, pz, d, 8); } }
  const SUMQ = new Float64Array(11);   // u を v へ潰す費用：二つの二次誤差の和の v での値（平面の数で割った平均の二乗距離）＋重みと色の違いの罰
  const qsum = (v) => { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], q = SUMQ; return q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9]; };
  const uvOf = (w) => { const r = rep[w]; return [UV.getX(r), UV.getY(r)]; };
  const uvDiff = (a, b) => { const A = uvOf(a), B = uvOf(b); return Math.abs(A[0] - B[0]) + Math.abs(A[1] - B[1]); };
  const costOf = (u, v) => { if (lock[u]) return Infinity; for (let k = 0; k < 11; k++) SUMQ[k] = Q[u * 11 + k] + Q[v * 11 + k]; return Math.max(0, qsum(v)) / Math.max(1, SUMQ[10]) + o.wPen * wDiff(u, v) + o.cPen * cDiff(u, v) + (o.body ? o.uvPen * uvDiff(u, v) : 0); };
  // ── 二分ヒープ（古い候補は版の番号で見分けて捨てる） ──
  const hc = [], hu = [], hv = [], hs = [], stamp = new Int32Array(nv);
  const push = (c, u, v) => { if (!(c < Infinity)) return; let i = hc.length; hc.push(c); hu.push(u); hv.push(v); hs.push(stamp[u] * 65536 + (stamp[v] & 65535)); while (i > 0) { const p = (i - 1) >> 1; if (hc[p] <= hc[i]) break; [hc[p], hc[i]] = [hc[i], hc[p]]; [hu[p], hu[i]] = [hu[i], hu[p]]; [hv[p], hv[i]] = [hv[i], hv[p]]; [hs[p], hs[i]] = [hs[i], hs[p]]; i = p; } };
  const pop = () => { const r = [hc[0], hu[0], hv[0], hs[0]], L = hc.length - 1; hc[0] = hc[L]; hu[0] = hu[L]; hv[0] = hv[L]; hs[0] = hs[L]; hc.pop(); hu.pop(); hv.pop(); hs.pop();
    let i = 0; for (;;) { const l = 2 * i + 1, rr = l + 1; let m = i; if (l < hc.length && hc[l] < hc[m]) m = l; if (rr < hc.length && hc[rr] < hc[m]) m = rr; if (m === i) break; [hc[m], hc[i]] = [hc[i], hc[m]]; [hu[m], hu[i]] = [hu[i], hu[m]]; [hv[m], hv[i]] = [hv[i], hv[m]]; [hs[m], hs[i]] = [hs[i], hs[m]]; i = m; } return r; };
  const nbrs = (v, out) => { out.clear(); for (const fi of vf[v]) if (alive[fi]) for (let k = 0; k < 3; k++) { const w = f[fi * 3 + k]; if (w !== v) out.add(w); } return out; };
  const pushEdges = (v) => { const S = nbrs(v, new Set()); for (const w of S) { const a = costOf(v, w), b = costOf(w, v); if (a <= b) push(a, v, w); else push(b, w, v); } };
  for (let v = 0; v < nv; v++) { const S = nbrs(v, new Set()); for (const w of S) if (w > v) { const a = costOf(v, w), b = costOf(w, v); if (a <= b) push(a, v, w); else push(b, w, v); } }
  const target = Math.max(4, Math.floor(nf * o.keep)), maxC = o.maxErr * o.maxErr, gone = new Uint8Array(nv), Su = new Set(), Sv = new Set(), n1 = [0, 0, 0, 0], n2 = [0, 0, 0, 0];
  let live = nf; const st = { nv, nf, target, nm: 0, flip: 0, stop: 0 };
  while (live > target && hc.length) {
    const [c, u, v, s] = pop(); if (c > maxC) { st.stop = c; break; } if (gone[u] || gone[v] || s !== stamp[u] * 65536 + (stamp[v] & 65535)) continue;
    // 辺 uv を共有する面と、反対の頂点
    const shared = [], opp = new Set(); for (const fi of vf[u]) if (alive[fi]) { const a = f[fi * 3], b = f[fi * 3 + 1], cc = f[fi * 3 + 2]; if (a === v || b === v || cc === v) { shared.push(fi); for (const w of [a, b, cc]) if (w !== u && w !== v) opp.add(w); } }
    if (!shared.length) continue;
    nbrs(u, Su); nbrs(v, Sv); let common = 0; for (const w of Su) if (Sv.has(w)) common++; if (common !== opp.size) { st.nm++; continue; }   // 非多様体になる
    // 面の裏返り：u を含み v を含まない面の法線が大きく変わらないか
    let bad = false; for (const fi of vf[u]) { if (!alive[fi] || shared.includes(fi)) continue; fn(fi, n1); const k = f[fi * 3] === u ? 0 : f[fi * 3 + 1] === u ? 1 : 2; f[fi * 3 + k] = v; fn(fi, n2); f[fi * 3 + k] = u; if (!(n2[3] > 1e-12) || n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2] < (o.flip || 0.5)) { bad = true; break; } }
    if (bad) { st.flip++; continue; }
    for (const fi of shared) { alive[fi] = 0; live--; }
    for (const fi of vf[u]) if (alive[fi]) { for (let k = 0; k < 3; k++) if (f[fi * 3 + k] === u) f[fi * 3 + k] = v; vf[v].push(fi); }
    vf[u] = []; gone[u] = 1; for (let k = 0; k < 11; k++) Q[v * 11 + k] += Q[u * 11 + k]; err[v] = Math.max(err[v], err[u], Math.sqrt(Math.max(0, c - o.wPen * wDiff(u, v) - o.cPen * cDiff(u, v))));
    stamp[v]++; vf[v] = vf[v].filter((fi) => alive[fi]); pushEdges(v); for (const w of Sv) { stamp[w]++; pushEdges(w); }
  }
  // ── 書き出し：残った頂点を詰める。属性は元の頂点（rep）から、法線は溶接の平均、色は焼いた線の色、UV は白、位置は誤差の半分だけ外へ ──
  const map = new Int32Array(nv).fill(-1), used = [], idx = [];
  for (let i = 0; i < nf; i++) if (alive[i]) for (let k = 0; k < 3; k++) { const w = f[i * 3 + k]; if (map[w] < 0) { map[w] = used.length; used.push(w); } idx.push(map[w]); }
  const out = new THREE.BufferGeometry(), m = used.length;
  for (const name in geo.attributes) { const a = geo.attributes[name], sz = a.itemSize, arr = new a.array.constructor(m * sz); for (let i = 0; i < m; i++) for (let k = 0; k < sz; k++) arr[i * sz + k] = a.getComponent(rep[used[i]], k); out.setAttribute(name, new THREE.BufferAttribute(arr, sz, a.normalized)); }
  const OP = out.attributes.position, ON = out.attributes.normal, OC = out.attributes.color, OU = out.attributes.uv;
  for (let i = 0; i < m; i++) { const w = used[i], pd = o.body ? 0 : Math.min(o.pad, err[w] * 0.5); OP.setXYZ(i, pos[w * 3] + nor[w * 3] * pd, pos[w * 3 + 1] + nor[w * 3 + 1] * pd, pos[w * 3 + 2] + nor[w * 3 + 2] * pd); ON.setXYZ(i, nor[w * 3], nor[w * 3 + 1], nor[w * 3 + 2]); if (o.body) continue; OC.setXYZ(i, wc[w * 3], wc[w * 3 + 1], wc[w * 3 + 2]); OU.setXY(i, o.white[0], o.white[1]); }
  if (geo.morphAttributes.position) { for (const name in geo.morphAttributes) out.morphAttributes[name] = geo.morphAttributes[name].map((a) => { const arr = new Float32Array(m * 3); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) arr[i * 3 + k] = a.getComponent(rep[used[i]], k); return new THREE.BufferAttribute(arr, 3); }); out.morphTargetsRelative = geo.morphTargetsRelative; }
  out.setIndex(idx); st.out = idx.length / 3; out.userData.lod = st; out.userData.src = Int32Array.from(used, (w) => rep[w]);   // 焼き（docs/121 A-17）：残した元の頂点の番号
  return out;
}
