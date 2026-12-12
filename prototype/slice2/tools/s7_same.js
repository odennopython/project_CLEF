// AR7（docs/148 §6）：S7 の作り直しで他のステージの画が変わっていないかを、決まったコマの画素で比べる（統括の条件「S1〜S6 の画素差 0」）。
//   node tools/s7_same.js <出力.json> [ステージ=1,2,3,4,5,6] [コマ=120]
//   bot なし・seed 7・q=high で開き、決まった数のコマを進め（最後の 1 コマだけ描く）、最終の画の RGBA を読んで、ステージごとに画素の列を保存する。
//   前と後の 2 つの出力を node tools/s7_same.js --cmp a.json b.json で比べる（違う画素の数と最大の差）
const { open, launch } = require('./harness'), fs = require('fs'), zlib = require('zlib');
(async () => {
  if (process.argv[2] === '--cmp') { const A = JSON.parse(fs.readFileSync(process.argv[3])), B = JSON.parse(fs.readFileSync(process.argv[4]));
    for (const k of Object.keys(A)) { const a = zlib.gunzipSync(Buffer.from(A[k], 'base64')), b = B[k] ? zlib.gunzipSync(Buffer.from(B[k], 'base64')) : null; if (!b) { console.log(k, 'missing'); continue; }
      let n = 0, mx = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) { n++; if (d > mx) mx = d; } } console.log(JSON.stringify({ stage: k, bytes: a.length, diffBytes: n, maxDiff: mx })); }
    return; }
  // 乱数と時計を決まった物にする（粒・火花・時計で動く物が走らせるたびに違い、前と前どうしでも画素が揃わなかったため）
  const INIT = `(() => { let x = 123456789; Math.random = () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 1e9) / 1e9; };
    let t = 1000; const pn = () => (t += 0.5); performance.now = pn; const d0 = 1797000000000; Date.now = () => d0 + Math.floor(t); })();`;
  const out = process.argv[2], sts = (process.argv[3] || '1,2,3,4,5,6').split(','), F = +(process.argv[4] || 120), res = {};
  const b = await launch();
  for (const st of sts) { const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=7&q=high&stage=${st}`, { init: INIT });
    const px = await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, i === F - 1);
      const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, a = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a);
      let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); }, F);
    res[st] = zlib.gzipSync(Buffer.from(px, 'base64')).toString('base64'); console.log(st, 'errs', errs.slice(0, 2)); await p.close(); }
  fs.writeFileSync(out, JSON.stringify(res)); await b.close(); })();
