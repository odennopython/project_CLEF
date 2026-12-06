// ステージ4の床の音（docs/78 §36）を録って数える。node tools/stage4audio.js → 標準出力
//  風の強さ（0.6〜1）・停電の進み（R.s4.out）の組で各 20 秒、実時間で回し（bot＝human、?stage=4&windauto=0&fresh）、master の出力を取り込む。
//  数える物：全体の RMS、高い帯の RMS、軋み・金属の当たり・シートのはためき・遠雷の数（audio.js の A.s4）。最後に効果音の音量 0 で床が消えるか。
//  音の中身（聞いた感じ）は人が聞いていない＝未検証
const { open } = require('./harness');
(async () => { const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=low&stage=4&windauto=0&fresh');
  await p.evaluate(() => { const A = window.RIDE.audio; A.unlock(); const ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 1), z = ctx.createGain(); z.gain.value = 0; A.master.connect(sp); sp.connect(z); z.connect(ctx.destination);
    window.cap = { on: false, ch: [] }; sp.onaudioprocess = (e) => { if (cap.on) cap.ch.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; });
  const run = (w, sec, sfx, out, flash) => p.evaluate(([w, sec, sfx, out, flash]) => new Promise((res) => { const L = window.__slice, A = window.RIDE.audio; A.setVolume(0, sfx); L.R.wind.set(w, { instant: true }); if (L.R.s4) L.R.s4.target = L.R.s4.out = out;
    const s0 = Object.assign({}, A.s4); cap.ch = []; cap.on = true; let n = 0; if (flash) window.RIDE.bus.emit('s4:flash', { a: 0.8, delay: 1.0 });
    const iv = setInterval(() => { for (let k = 0; k < 2; k++) L.tick(1 / 60, false);
      if (++n >= sec * 30) { clearInterval(iv); cap.on = false; const all = []; for (const c of cap.ch) for (const v of c) all.push(v);
        let s = 0, h = 0, pv = 0, clip = 0; for (const v of all) { s += v * v; const d = v - pv; h += d * d; pv = v; if (Math.abs(v) > 0.99) clip++; }
        const db = (x) => +(10 * Math.log10(x / Math.max(1, all.length) + 1e-12)).toFixed(1);
        res({ wind: w, out, sfx, flash: !!flash, sec: +(all.length / A.ctx.sampleRate).toFixed(1), rmsDb: db(s), hiDb: db(h), clip, creak: A.s4.nCreak - s0.nCreak, clank: A.s4.nClank - s0.nClank, flap: A.s4.nFlap - s0.nFlap, thunder: A.s4.nThunder - s0.nThunder, level: +L.R.windLevel.toFixed(2) }); } }, 33); }), [w, sec, sfx, out, flash]);
  await run(0.6, 2, 0.9, 0, false);
  for (const [w, out, fl, s] of [[0.6, 0, 0, 0.9], [0.8, 0.3, 0, 0.9], [1, 0.9, 0, 0.9], [0.8, 0.5, 1, 0.9], [0.8, 0.5, 0, 0]]) console.log(JSON.stringify(await run(w, 20, s, out, fl)));
  console.log('errs', errs.length, errs.slice(0, 2)); await b.close(); })();
