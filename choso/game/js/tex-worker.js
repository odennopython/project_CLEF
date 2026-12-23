// 画像を受け取り、縮小版を作り、端末の GPU がそのまま読める圧縮形式（ASTC 4x4 / EAC RG11）へ変える。二度目からは保存した結果を使う
importScripts('./net.js');
let X, mem; const VER = 4;
const ready = fetch('../assets/texpack.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b)).then(m => { X = m.instance.exports; mem = X.memory; }).catch(() => { });
const stamp = fetch('../assets/tex.ver').then(r => r.ok ? r.text() : '').then(t => t.trim()).catch(() => '');   // 公開の時に付ける、絵ぜんぶの札（tools/release.sh）。無ければ一枚ずつ確かめる
let memo = null; // 法線と粗さは同じ画像から作るので、直前の一枚を覚えておく
const pixels = async (u, W) => { const k = u + '|' + W; if (memo?.k === k) return { ...memo.v, d: memo.v.d.slice() }; const v = await pixels0(u, W); memo = { k, v: { ...v, d: v.d.slice() } }; return v; };
const pixels0 = async (u, W) => { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const b = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = W || b.width, h = W || b.height, c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); c.drawImage(b, 0, 0, w, h); b.close(); return { d: c.getImageData(0, 0, w, h).data, w, h }; };
const grow = n => { const need = n - mem.buffer.byteLength; if (need > 0) mem.grow(Math.ceil(need / 65536)); return new Uint8Array(mem.buffer); };
// kind: c=色 n=法線xy r=粗さ(と覆い)。src から成分 a,b を取り出す
function levels(d, w, h, kind, a, b, comp, lin) {
  const p = X ? X.heap() : 0, out = []; if (!X) return null; const n = w * h * 4, o = p + n, q = o + n; let m = grow(q + n + 64); m.set(d, p); let s = p, t = q;
  for (let W = w, H = h; ; W = Math.max(1, W >> 1), H = Math.max(1, H >> 1)) { const bw = (W + 3) >> 2, bh = (H + 3) >> 2, B = bw * bh * (kind === 'r' ? 8 : 16); m = new Uint8Array(mem.buffer); if (comp) { kind === 'c' ? X.astc(s, W, H, o) : kind === 'r' ? X.eacr(s, W, H, a, o) : X.eac(s, W, H, a, b, o); out.push(m.slice(o, o + B)); } else if (kind === 'c') out.push(m.slice(s, s + W * H * 4)); else if (kind === 'r') { const v = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) v[i] = m[s + i * 4 + a]; out.push(v); } else { const v = new Uint8Array(W * H * 2); for (let i = 0; i < W * H; i++) { v[i * 2] = m[s + i * 4 + a]; v[i * 2 + 1] = m[s + i * 4 + b]; } out.push(v); } if (W < 2 || H < 2) break; X.half(s, W, H, t, kind === 'c' && !lin ? 1 : 0); [s, t] = [t, s]; }
  return out;
}
onmessage = async ({ data: { id, jobs, comp, size } }) => {
  await ready; const res = []; let err;
  try {
    let store; try { store = await caches.open('choso-tex-' + VER); } catch { }
    for (const j of jobs) { const key = new URL(`/__tex/${VER}/${comp ? 1 : 0}/${j.kind}/${j.a ?? 0}${j.b ?? 0}${j.gray ?? ''}${j.lin ? 'l' : ''}/${size || 0}/${encodeURIComponent(j.src.join('|'))}`, location.href).href; let L = null; const hit = store && await store.match(key).catch(() => null), tag = await stamp || await Promise.all(j.src.filter(Boolean).map(u => fetch(u, { method: 'HEAD' }).then(r => (r.headers.get('etag') ?? '') + (r.headers.get('last-modified') ?? '') + (r.headers.get('content-length') ?? '')).catch(() => ''))).then(a => a.join()); let w, h;
      if (hit && hit.headers.get('x-tag') === tag && tag) { const b = await hit.arrayBuffer(), n = JSON.parse(hit.headers.get('x-lens')); [w, h] = JSON.parse(hit.headers.get('x-wh')); let o = 0; L = n.map(k => new Uint8Array(b, o, (o += k, k)).slice()); }
      else { const P = await pixels(j.src[0], size); w = P.w; h = P.h; if (j.src[1]) { const Q = await pixels(j.src[1], w).catch(() => null); if (Q) for (let i = 0; i < w * h; i++) P.d[i * 4 + 3] = Q.d[i * 4 + (j.sb ?? 1)]; else for (let i = 0; i < w * h; i++) P.d[i * 4 + 3] = 255; } else if (j.kind === 'r') for (let i = 0; i < w * h; i++) P.d[i * 4 + 3] = 255; if (j.gray !== undefined) for (let i = 0; i < w * h * 4; i += 4) P.d[i] = P.d[i + 1] = P.d[i + 2] = P.d[i + j.gray]; L = levels(P.d, w, h, j.kind, j.a ?? 0, j.b ?? 1, comp, j.gray !== undefined || j.lin); if (store && tag) { const all = new Blob(L); store.put(key, new Response(all, { headers: { 'x-tag': tag, 'x-lens': JSON.stringify(L.map(x => x.length)), 'x-wh': JSON.stringify([w, h]) } })).catch(() => { }); } }
      res.push({ kind: j.kind, L, w, h }); }
  } catch (e) { err = String(e.message ?? e); }
  postMessage({ id, res, err }, res.flatMap(r => r.L.map(l => l.buffer)));
};
