// ステージ1の床の音（docs/78 §26）を録って数える。node tools/stage1audio.js → 標準出力
//  風の強さ 0・0.3・0.6・1 で各 12 秒、実時間で回し（bot＝human、?stage=1&windauto=0）、master の出力を取り込む。
//  数える物：全体の RMS、高い帯（差分＝おおよそ 3kHz より上を強める）の RMS、風鈴の房の数（audio.js の A.s1）、ミンミンの節・工事の音の数。最後に効果音の音量 0 で床が消えるか。
//  音の中身（聞いた感じ・蝉らしさ）は人が聞いていない＝未検証
const { open } = require('./harness');
(async () => { const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=low&stage=1&windauto=0');
  await p.evaluate(() => { const A = window.RIDE.audio; A.unlock(); const ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 1), z = ctx.createGain(); z.gain.value = 0; A.master.connect(sp); sp.connect(z); z.connect(ctx.destination);
    window.cap = { on: false, ch: [] }; sp.onaudioprocess = (e) => { if (cap.on) cap.ch.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; });
  const run = (w, sec, sfx) => p.evaluate(([w, sec, sfx]) => new Promise((res) => { const L = window.__slice, A = window.RIDE.audio; A.setVolume(0, sfx); L.R.wind.set(w, { instant: true }); const s0 = Object.assign({}, A.s1); cap.ch = []; cap.on = true; let n = 0;
    const iv = setInterval(() => { for (let k = 0; k < 2; k++) L.tick(1 / 60, false);
      if (++n >= sec * 30) { clearInterval(iv); cap.on = false; const all = []; for (const c of cap.ch) for (const v of c) all.push(v);
        let s = 0, h = 0, pv = 0, clip = 0; for (const v of all) { s += v * v; const d = v - pv; h += d * d; pv = v; if (Math.abs(v) > 0.99) clip++; }
        const db = (x) => +(10 * Math.log10(x / Math.max(1, all.length) + 1e-12)).toFixed(1);
        res({ wind: w, sfx, sec: +(all.length / A.ctx.sampleRate).toFixed(1), rmsDb: db(s), hiDb: db(h), furin: A.s1.nFurin - s0.nFurin, minmin: A.s1.nMin - s0.nMin, clank: A.s1.nClank - s0.nClank, level: +L.R.windLevel.toFixed(2), phase: L.R.state.phase, clip }); } }, 1000 / 30); }), [w, sec, sfx]);
  await run(0, 2, 0.9);
  for (const [w, s] of [[0, 0.9], [0.3, 0.9], [0.6, 0.9], [1, 0.9], [1, 0]]) console.log(JSON.stringify(await run(w, 12, s)));
  console.log('errs', errs.length, errs.slice(0, 2)); await b.close(); })();
