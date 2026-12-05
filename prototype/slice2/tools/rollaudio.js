// 車輪の音（docs/78 §24）を録って数える。node tools/rollaudio.js → 標準出力
//  段 0 と段 4 を各 6 秒、実時間で回し（bot＝human）、master の出力を取り込む。継ぎ目の「コトン」の数（短い山）と、乗り手が実際に越えた継ぎ目の数（R.roll と路面の式）を比べる。
//  効果音の音量 0（設定）で床（風・車輪）が消えるかも見る。音の中身（聞いた感じ）は人が聞いていない＝未検証
const { open } = require('./harness');
(async () => { const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=low' + (process.argv[2] || ''));
  await p.evaluate(() => { const A = window.RIDE.audio; A.unlock(); const ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 1), z = ctx.createGain(); z.gain.value = 0; A.master.connect(sp); sp.connect(z); z.connect(ctx.destination);
    window.cap = { on: false, ch: [] }; sp.onaudioprocess = (e) => { if (cap.on) cap.ch.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; });
  const run = (tier, sec, sfx) => p.evaluate(([tier, sec, sfx]) => new Promise((res) => { const L = window.__slice, A = window.RIDE.audio, M = L.R.combat.live.M; A.setVolume(0, sfx); cap.ch = []; cap.on = true; let n = 0, seams = 0, lastZ = null;
    const iv = setInterval(() => { for (let k = 0; k < 2; k++) { M.tier = tier; L.R.state.tier = tier; const S = L.R.combat.sim(); if (S && S.e) S.e.B = Math.min(S.e.B, 40); if (S) S.p.P = Math.min(S.p.P || 0, 50); L.tick(1 / 60, false); }
      const ro = L.R.roll; if (ro && lastZ !== null && !ro.air && L.R.roadSeams) for (const s of L.R.roadSeams(ro.z, lastZ)) if (s.z < lastZ && s.z >= ro.z && ro.x >= s.x0 && ro.x <= s.x1) seams++; if (ro) lastZ = ro.z;
      if (++n >= sec * 30) { clearInterval(iv); cap.on = false; const sr = A.ctx.sampleRate, all = []; for (const c of cap.ch) for (const v of c) all.push(v);
        // 5ms ごとの RMS、山＝前の 30ms の平均の 2.2 倍を超えて立ち上がった所（40ms 以内は 1 つ）
        const w = Math.round(sr * 0.005), r = []; for (let i = 0; i + w <= all.length; i += w) { let s = 0; for (let j = 0; j < w; j++) s += all[i + j] * all[i + j]; r.push(Math.sqrt(s / w)); }
        let peaks = 0, last = -99; for (let i = 6; i < r.length; i++) { const bg = (r[i - 6] + r[i - 5] + r[i - 4] + r[i - 3]) / 4; if (r[i] > bg * 2.2 && r[i] > 0.004 && i - last > 8) { peaks++; last = i; } }
        const tot = Math.sqrt(r.reduce((a, v) => a + v * v, 0) / Math.max(1, r.length)); res({ tier, sfx, sec: +(all.length / sr).toFixed(2), seamsCrossed: seams, peaks, rmsDb: +(20 * Math.log10(tot + 1e-9)).toFixed(1), v: +(ro ? ro.v : 0).toFixed(2), clip: all.filter((v) => Math.abs(v) > 0.99).length }); } }, 1000 / 30); }), [tier, sec, sfx]);
  await run(0, 2, 0.9);
  for (const [t, s] of [[0, 0.9], [4, 0.9], [4, 0]]) console.log(JSON.stringify(await run(t, 6, s)));
  console.log('errs', errs.length, errs.slice(0, 2)); await b.close(); })();
