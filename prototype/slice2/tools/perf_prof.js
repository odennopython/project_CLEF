// ふだんのコマの JS を関数ごとに分ける（docs/127 §8）：CPU を遅くせず、manual で N コマ回す間の CPU の標本（0.25ms おき）を、関数ごとの自分の時間にまとめる。
//   node tools/perf_prof.js [stage=1] [コマ=600] [問い] [出力 json]   環境変数 VIEW=195x422
//   ・コマごとに tick（描きを含む）→ readPixels（GPU を待つ）。標本は tick の中だけを数える（readPixels・idle は除く）。
const { open } = require('./harness'), fs = require('fs');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), XQ = process.argv[4] || '', OUTF = process.argv[5];
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [W, H] = (process.env.VIEW || '195x422').split('x').map(Number);
  const { p, errs } = await open(b, W, H, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${XQ ? '&' + XQ : ''}`);
  const cdp = await p.context().newCDPSession(p.shellPage || p);
  await p.evaluate(async () => { const L = window.__slice; for (let i = 0; i < 120; i++) { L.tick(1 / 60, true); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)); } });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
  const r = await p.evaluate(async (N) => { const L = window.__slice, gl = L.renderer.getContext(), px = new Uint8Array(4); let js = 0; const modes = {};
    for (let i = 0; i < N; i++) { const a = performance.now(); L.tick(1 / 60, true); js += performance.now() - a; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const S = L.R.combat.sim(), m = (S && S.mode) || L.R.state.phase; modes[m] = (modes[m] || 0) + 1; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    return { jsMs: +(js / N).toFixed(2), modes, calls: L.info.calls, tris: L.info.tris }; }, N);
  const { profile } = await cdp.send('Profiler.stop');
  const nodes = new Map(); for (const n of profile.nodes) nodes.set(n.id, n);
  const parent = new Map(); for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const self = {}, incl = {}, callers = {}; let tot = 0; const dt = []; let tt = profile.startTime; for (let i = 0; i < profile.samples.length; i++) { const d = profile.timeDeltas[i]; dt.push(d); }
  for (let i = 0; i < profile.samples.length; i++) { const n = nodes.get(profile.samples[i]); const cf = n.callFrame; if (/^(\(idle\)|\(program\)|readPixels)$/.test(cf.functionName)) continue;
    // tick の下の物だけ
    let id = n.id, under = false, chain = []; while (id) { const f = nodes.get(id).callFrame; if (f.functionName === 'L.tick' || (/main\.js$/.test(f.url) && /tick/.test(f.functionName))) under = true; chain.push(f); id = parent.get(id); }
    if (!under) continue; const us = profile.timeDeltas[i + 1] || 250; tot += us;
    const key = (cf.functionName || '(anon)') + '@' + (cf.url || '').split('/').pop() + ':' + (cf.lineNumber + 1); self[key] = (self[key] || 0) + us;
    if (/^(updateMatrixWorld|multiplyMatrices|updateWorldMatrix|upload|applyMatrix4|copy)$/.test(cf.functionName)) { const c1 = chain.find((f) => /slice2\/js\//.test(f.url)); const kk = cf.functionName + ' ← ' + (c1 ? (c1.functionName || 'anon') + '@' + c1.url.split('/').pop() + ':' + (c1.lineNumber + 1) : '?'); callers[kk] = (callers[kk] || 0) + us; }
    const seen = new Set(); for (const f of chain) { if (!/slice2\/js\//.test(f.url)) continue; const k = (f.functionName || '(anon)') + '@' + f.url.split('/').pop() + ':' + (f.lineNumber + 1); if (seen.has(k)) continue; seen.add(k); incl[k] = (incl[k] || 0) + us; } }
  const fmt = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [+(v / 1000 / N).toFixed(3), k]);
  const out = Object.assign(r, { profMsPerFrame: +(tot / 1000 / N).toFixed(2), self: fmt(self), incl: fmt(incl), callers: fmt(callers), errs: errs.slice(0, 5) });
  if (OUTF) fs.writeFileSync(OUTF, JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
