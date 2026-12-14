// PF（docs/127 §8.30）：頁を開いてから題（または章の札）の画が出るまでの GL の組み立て（compileShader・linkProgram・getProgramParameter）を、
//   ①ready の前（起動の中の焼き・先の描き）②ready から最初の描きのコマ（題の初めての描き）③その後、札／題が出るまで、に分けて数と ms を出す。
//   node tools/pf_titlegl.js [query 既定 stage=1&card=1] [印]   環境変数 VIEW（既定 195x422）・KZ_SHELL は使わない（殻なし）
//   ・live（rAF で回す）。getProgramParameter の ms は、link の終わりを待つ時間（KHR_parallel_shader_compile が無いと同期で待つ）。
//   ・KHR_parallel_shader_compile の有る無し：この機械（swiftshader）には無い。HIDE=1 は拡張を隠すだけ（有る機械で無い時を真似る）。
const { open } = require('./harness'), path = require('path'), fs = require('fs');
const Q = process.argv[2] || 'stage=1&card=1', TAG = process.argv[3] || 'run';
const INIT = `(() => {
  const G = window.__tg = { ev: [], frames: [], readyAt: null };
  ${process.env.HIDE === '1' ? "for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const ge = C.prototype.getExtension, gs = C.prototype.getSupportedExtensions; C.prototype.getExtension = function (n) { return /parallel_shader_compile/i.test(n) ? null : ge.call(this, n); }; C.prototype.getSupportedExtensions = function () { return (gs.call(this) || []).filter((n) => !/parallel_shader_compile/i.test(n)); }; }" : ''}
  const wrap = (P, k) => { const f = P && P[k]; if (!f) return; P[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - t; if (k !== 'getProgramParameter' || d > 0.05) G.ev.push([k, t, d]); } }; };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype; for (const k of ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter']) wrap(P, k); }
  const raf = (t) => { const L = window.__slice; if (L && L.ready && G.readyAt == null) G.readyAt = performance.now(); if (G.readyAt != null && G.frames.length < 400) G.frames.push(performance.now()); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
})();`;
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [VW, VH] = (process.env.VIEW || '195x422').split('x').map(Number);
  const { p, errs } = await open(b, VW, VH, 1, `${Q}&bot=human&seed=7&q=low`, { live: true, init: INIT });
  const sel = /card=1/.test(Q) ? '.kz-card.in' : '.kz-title.in, .kz-home.in, .kz-card.in';
  await p.waitForFunction((s) => !!document.querySelector(s), sel, { timeout: 120000, polling: 50 }).catch(() => errs.push('no title/card'));
  const r = await p.evaluate(() => { const G = window.__tg, L = window.__slice, now = performance.now();
    const f1 = G.frames.find((t) => t > G.readyAt) || G.readyAt;   // ready の後の最初の rAF（その前の rAF の中で最初の描き）
    const f2 = G.frames.find((t) => t > f1 + 1) || f1;               // 最初の描きのコマが終わった後
    const seg = (a, z) => { const o = { compile: 0, compileMs: 0, link: 0, linkMs: 0, wait: 0, waitMs: 0 }; for (const [k, t, d] of G.ev) { if (t < a || t >= z) continue; if (k === 'compileShader') { o.compile++; o.compileMs += d; } else if (k === 'linkProgram') { o.link++; o.linkMs += d; } else if (k === 'getProgramParameter' || k === 'getShaderParameter') { o.wait++; o.waitMs += d; } } for (const k of ['compileMs', 'linkMs', 'waitMs']) o[k] = Math.round(o[k]); return o; };
    return { ext: L.renderer.extensions.has('KHR_parallel_shader_compile'), precompile: L.precompile || null, warm: L.warm ? { n: L.warm.n, done: L.warm.done } : null, readyS: +(G.readyAt / 1000).toFixed(2), firstFrameEndS: +(f2 / 1000).toFixed(2), shownS: +(now / 1000).toFixed(2),
      beforeReady: seg(0, G.readyAt), firstDraw: seg(G.readyAt, f2), afterToShown: seg(f2, now), programs: L.renderer.info.programs.length }; });
  const out = Object.assign({ q: Q, hide: process.env.HIDE === '1' }, r, { errs: errs.slice(0, 5) });
  fs.writeFileSync(path.join(__dirname, '..', 'shots', 'perf', `pf_titlegl_${TAG}.json`), JSON.stringify(out));
  console.log(JSON.stringify(out));
  await b.close();
})();
