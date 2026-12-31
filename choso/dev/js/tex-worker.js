// 画像を受け取り、縮小版を作り、端末の GPU がそのまま読める圧縮形式（ASTC 4x4 / EAC RG11）へ変える。二度目からは保存した結果を使う
importScripts('./net.js');
let X, mem; const VER = 4;
const ready = fetch('../assets/texpack.wasm', { pri: 0 }).then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b)).then(m => { X = m.instance.exports; mem = X.memory; }).catch(() => { });
const stamp = fetch('../assets/tex.ver', { pri: 0 }).then(r => r.ok ? r.text() : '').then(t => t.trim()).catch(() => '');   // 公開の時に付ける、絵ぜんぶの札（tools/release.sh）。無ければ一枚ずつ確かめる
// 公開の表（files.json）があれば、一枚ごとの中身の札で見分ける。前は絵ぜんぶで一つの札だったので、一枚でも変わると端末の圧縮済みを全部作り直していた
const files = fetch('../files.json', { pri: 0 }).then(r => r.ok ? r.json() : null).then(j => j?.f ?? null).catch(() => null), root = new URL('../', self.location).href;
const own = async L => { const F = await files; if (!F) return ''; const t = L.filter(Boolean).map(u => F[new URL(u, location.href).href.slice(root.length).split('?')[0]]); return t.every(Boolean) ? t.join('.') : ''; };
// 開いた絵は一枚だけ覚えておく（法線と粗さは同じ画像から作る）。画素は 256 行の帯ごとに変換器の置き場へ直に書く。
// 前は 絵・画用紙・画素・写し2つ・置き場3枚ぶん で、2048² 一枚に 130MB 使っていた。いまは 40MB ほど
let held = null; const BAND = 256; let cv = null;
const open = async (u, raw) => { if (held?.u === u) return held.b; held?.b.close(); held = null; const b = await createImageBitmap(await blobOf(u), { imageOrientation: raw ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); held = { u, b }; return b; };
let pre = new Map(); const blobOf = async u => { const q = pre.get(u); if (q) { const x = await q; if (x.err) throw x.err; return x.b; } const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.blob(); };
const each = (b, w, h, f) => { if (!cv || cv.canvas.width !== w) cv = new OffscreenCanvas(w, BAND).getContext('2d', { willReadFrequently: true }); cv.globalCompositeOperation = 'copy'; for (let y = 0; y < h; y += BAND) { cv.setTransform(1, 0, 0, 1, 0, 0); cv.drawImage(b, 0, -y, w, h); const d = cv.getImageData(0, 0, w, Math.min(BAND, h - y)).data; f(d, y * w * 4); d.buffer.transfer?.(0); /* 溜めずに今すぐ手放す */ } };
const grow = n => { const need = n - mem.buffer.byteLength; if (need > 0) mem.grow(Math.ceil(need / 65536)); return new Uint8Array(mem.buffer); };
// kind: c=色 n=法線xy r=粗さ(と覆い)。src から成分 a,b を取り出す。fill(m, p)：置き場 p へ元の画素を書く
function levels(fill, w, h, kind, a, b, comp, lin) {
  const p = X ? X.heap() : 0, out = []; if (!X) return null; const n = w * h * 4, o = p + n, q = o + (comp ? (((w + 3) >> 2) * ((h + 3) >> 2)) * 16 : 0); let m = grow(q + (n >> 2) + 64); fill(m, p); let s = p, t = q;
  for (let W = w, H = h; ; W = Math.max(1, W >> 1), H = Math.max(1, H >> 1)) { const bw = (W + 3) >> 2, bh = (H + 3) >> 2, B = bw * bh * (kind === 'r' ? 8 : 16); m = new Uint8Array(mem.buffer); if (comp) { kind === 'c' ? X.astc(s, W, H, o) : kind === 'r' ? X.eacr(s, W, H, a, o) : X.eac(s, W, H, a, b, o); out.push(m.slice(o, o + B)); } else if (kind === 'c') out.push(m.slice(s, s + W * H * 4)); else if (kind === 'r') { const v = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) v[i] = m[s + i * 4 + a]; out.push(v); } else { const v = new Uint8Array(W * H * 2); for (let i = 0; i < W * H; i++) { v[i * 2] = m[s + i * 4 + a]; v[i * 2 + 1] = m[s + i * 4 + b]; } out.push(v); } if (W < 2 || H < 2) break; X.half(s, W, H, t, kind === 'c' && !lin ? 1 : 0); [s, t] = [t, s]; }
  return out;
}
// 半分の写しから、いちばん細かい段（2倍）を作る。圧縮の升の、端の色はそのまま、4×4 の重みだけを四つに分けて2倍に延ばす（圧縮し直さないので、1枚 数ミリ秒）。これで、読み終えた層には、どの段にも必ず中身が在る。空の段が画に出る（紫になる）事が無い
const TB = [0, 1].map(q => { const t = new Uint16Array(4096); for (let i = 0; i < 4096; i++) { const a = i >> (q ? 3 : 9) & 7, b = i >> (q ? 0 : 6) & 7; t[i] = a << 9 | a << 6 | b << 3 | b; } return t; });
function nobasu(S, w, h, kind, comp) {
  if (!comp) { const c = kind === 'c' ? 4 : kind === 'r' ? 1 : 2, D = new Uint8Array(w * h * 4 * c); for (let y = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++) for (let k = 0; k < c; k++) D[(y * w * 2 + x) * c + k] = S[((y >> 1) * w + (x >> 1)) * c + k]; return D; }
  const bw = w >> 2, bh = h >> 2, B = kind === 'r' ? 8 : 16, D = new Uint8Array(S.length * 4), W = bw * 2; A = kind === 'c', E = A ? 16 : 8;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) for (let e = 0; e < B; e += E) { const s = (y * bw + x) * B + e, f = A ? s + 15 : s + 2, n = A ? -1 : 1, h0 = S[f], h1 = S[f + n], h2 = S[f + 2 * n], h3 = S[f + 3 * n], h4 = S[f + 4 * n], h5 = S[f + 5 * n], c0 = h0 << 4 | h1 >> 4, c1 = (h1 & 15) << 8 | h2, c2 = h3 << 4 | h4 >> 4, c3 = (h4 & 15) << 8 | h5;
    for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const o = ((y * 2 + v) * W + x * 2 + u) * B + e, r = A ? v : u, t = TB[A ? u : v], a = t[r ? c2 : c0], b = t[r ? c3 : c1], g = A ? o + 15 : o + 2; for (let i = A ? 9 : 1; i >= 0; i--) D[o + i] = S[s + i]; D[g] = a >> 4; D[g + n] = (a & 15) << 4 | a >> 8; D[g + 2 * n] = a & 255; D[g + 3 * n] = b >> 4; D[g + 4 * n] = (b & 15) << 4 | b >> 8; D[g + 5 * n] = b & 255; } }
  return D;
}
let line = Promise.resolve();
onmessage = ({ data: d }) => { d.P = new Map(); const has = d.fresh ? Promise.resolve(false) : (async () => { try { const c = await caches.open('choso-tex-' + VER); for (const j of d.jobs) { const t = await own(j.src) || await stamp; if (!t || (await c.match(keyOf(j, d.comp, d.size)))?.headers.get('x-tag') !== t) return false; } return true; } catch { return false; } })(); // 保存した結果が全部あれば、絵は読まない
  for (const u of new Set(d.jobs.map(j => j.src[0]))) d.P.set(u, has.then(h => h ? null : (b => b ? Promise.resolve(new Response(b)) : fetch(u, { pri: d.pri }))(d.by?.find(q => q[0] === u)?.[1]).then(async r => { if (!r.ok) throw Error(u + ' ' + r.status); return { b: await r.blob() }; })).catch(err => ({ err })));
  Promise.all(d.P.values()).then(() => { line = line.then(() => work(d)); }); }; // 絵が届いた物から並べる（止められている裏の絵が、急ぎの絵の前をふさがないように）
const keyOf = (j, comp, size) => new URL(`/__tex/${VER}/${comp ? 1 : 0}/${j.kind}/${j.a ?? 0}${j.b ?? 0}${j.gray ?? ''}${j.lin ? 'l' : ''}${j.raw ? 'w' : ''}/${size || 0}/${encodeURIComponent(j.src.join('|'))}`, location.href).href;
async function work({ id, jobs, comp, size, P }) {
  await ready; pre = new Map(); for (const [u, q] of P) { const x = await q; if (x) pre.set(u, q); } const res = []; let err;
  try {
    let store; try { store = await caches.open('choso-tex-' + VER); } catch { }
    for (const j of jobs) { const key = keyOf(j, comp, size); let L = null; const hit = store && await store.match(key).catch(() => null), tag = await own(j.src) || await stamp || await Promise.all(j.src.filter(Boolean).map(u => fetch(u, { method: 'HEAD' }).then(r => (r.headers.get('etag') ?? '') + (r.headers.get('last-modified') ?? '') + (r.headers.get('content-length') ?? '')).catch(() => ''))).then(a => a.join()); let w, h;
      if (hit && hit.headers.get('x-tag') === tag && tag) { const b = await hit.arrayBuffer(), n = JSON.parse(hit.headers.get('x-lens')); [w, h] = JSON.parse(hit.headers.get('x-wh')); let o = 0; L = n.map(k => new Uint8Array(b, o, (o += k, k)).slice()); }
      else { const B = await open(j.src[0], j.raw); w = size || B.width; h = size || B.height; let A2 = null; if (j.src[1]) try { const r = await fetch(j.src[1]); if (r.ok) A2 = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { }
        L = levels((m, p) => { each(B, w, h, (d, o) => m.set(d, p + o)); const n = w * h * 4; if (A2) { const sb = j.sb ?? 1; each(A2, w, h, (d, o) => { for (let i = 0; i < d.length; i += 4) m[p + o + i + 3] = d[i + sb]; }); A2.close(); } else if (j.src[1] || j.kind === 'r' && j.a !== 3 /* 抜きそのものを取り出す時は、塗りつぶさない */) for (let i = 3; i < n; i += 4) m[p + i] = 255; if (j.gray !== undefined) for (let i = 0; i < n; i += 4) m[p + i] = m[p + i + 1] = m[p + i + 2] = m[p + i + j.gray]; }, w, h, j.kind, j.a ?? 0, j.b ?? 1, comp, j.gray !== undefined || j.lin); if (store && tag) { const all = new Blob(L); store.put(key, new Response(all, { headers: { 'x-tag': tag, 'x-lens': JSON.stringify(L.map(x => x.length)), 'x-wh': JSON.stringify([w, h]) } })).catch(() => { }); } }
      if (j.up) { L = [nobasu(L[0], w, h, j.kind, comp), ...L]; w *= 2; h *= 2; } res.push({ kind: j.kind, L, w, h }); }
  } catch (e) { err = String(e.message ?? e); } held?.b.close(); held = null;
  postMessage({ id, res, err }, res.flatMap(r => r.L.map(l => l.buffer)));
}
