// 流速と音の連なりを録って数える（docs/121）。**合成の風（層 wind）は外した**（docs/121 §4.1：音はコードで合成しない）。音の実装の担当が録音の素材で風を入れた後に、段ごとの差を測る用に残す。node tools/sk_audio.js [stage=1] → 標準出力
//   曲を 0 にして、段 0（7 m/秒）・段 2（9.2）・段 4（12.25）を各 5 秒、実時間で回し（bot＝human、相手は崩させない）、出口の音を取り込む。
//   ?sk=wind（切）と既定（入）で、全体の RMS と帯域ごとの RMS（200〜800Hz・800〜3kHz・3k〜8kHz）を出す。速さとの連なり＝段ごとの差（dB）。
//   音の中身（聞いた感じ）は人が聞いていない＝未確認。数は「速さに連れて上がっているか」だけを見る物。
const { open } = require('./harness');
const STAGE = process.argv[2] || '1';
(async () => {
  const out = {};
  for (const sk of ['wind', '']) {
    const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${STAGE}${sk ? '&sk=' + sk : ''}`);
    await p.evaluate(() => { const A = window.RIDE.audio; A.unlock(); const ctx = A.ctx, sp = ctx.createScriptProcessor(4096, 2, 1), z = ctx.createGain(); z.gain.value = 0; A.master.connect(sp); sp.connect(z); z.connect(ctx.destination);
      window.cap = { on: false, ch: [] }; sp.onaudioprocess = (e) => { if (cap.on) cap.ch.push(new Float32Array(e.inputBuffer.getChannelData(0))); }; });
    const run = (tier, sec, rec) => p.evaluate(([tier, sec, rec]) => new Promise((res) => { const L = window.__slice, A = window.RIDE.audio, R = L.R, M = R.combat.live.M; A.setVolume(0, 0.9); cap.ch = []; cap.on = !!rec; let n = 0; const gs = [], vs = [];
      const iv = setInterval(() => { for (let k = 0; k < 2; k++) { M.tier = tier; R.state.tier = tier; const S = R.combat.sim(); if (S && S.e) S.e.B = Math.min(S.e.B, 40); if (S) S.p.P = Math.min(S.p.P || 0, 50); L.tick(1 / 60, false); }
        const ws = R.sk && R.sk.windStat ? R.sk.windStat() : null; if (ws) gs.push(ws.g); if (R.roll) vs.push(R.roll.v);
        if (++n >= sec * 30) { clearInterval(iv); cap.on = false; if (!rec) return res(null); const sr = A.ctx.sampleRate, all = []; for (const c of cap.ch) for (const v of c) all.push(v);
          // 帯域：2048 点の窓で DFT の代わりに、2 次の帯域通過を 2 回掛けて RMS（十分な目安）
          const band = (f0, f1) => { const fc = Math.sqrt(f0 * f1), Q = fc / (f1 - f0), w0 = 2 * Math.PI * fc / sr, al = Math.sin(w0) / (2 * Q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w0) / a0, a2 = (1 - al) / a0; let s = 0;
            let x1 = 0, x2 = 0, y1 = 0, y2 = 0, u1 = 0, u2 = 0, z1 = 0, z2 = 0; for (let i = 0; i < all.length; i++) { const x = all[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; const z = b0 * y + b2 * u2 - a1 * z1 - a2 * z2; u2 = u1; u1 = y; z2 = z1; z1 = z; s += z * z; }
            return +(10 * Math.log10(s / Math.max(1, all.length) + 1e-12)).toFixed(1); };
          let s = 0; for (const v of all) s += v * v; const med = (a) => { const q = a.slice().sort((x, y) => x - y); return q.length ? q[q.length >> 1] : 0; };
          res({ tier, v: +med(vs).toFixed(2), sec: +(all.length / sr).toFixed(1), rmsDb: +(10 * Math.log10(s / Math.max(1, all.length) + 1e-12)).toFixed(1), lo: band(200, 800), mid: band(800, 3000), hi: band(3000, 8000), earGain: +med(gs).toFixed(3), clip: all.filter((v) => Math.abs(v) > 0.99).length }); } }, 1000 / 30); }), [tier, sec, rec]);
    await run(0, 3, false); const rows = [];
    for (const t of [0, 2, 4]) { await run(t, 1.5, false); rows.push(await run(t, 5, true)); }
    out[sk ? '切（?sk=wind）' : '入（既定）'] = rows; console.log(sk ? '切' : '入', JSON.stringify(rows), 'errs', errs.length, errs.slice(0, 2)); await b.close();
  }
  const a = out['切（?sk=wind）'], c = out['入（既定）'];
  console.log('段 0→4 の差（dB）：切 全体', (a[2].rmsDb - a[0].rmsDb).toFixed(1), '中域', (a[2].mid - a[0].mid).toFixed(1), '／入 全体', (c[2].rmsDb - c[0].rmsDb).toFixed(1), '中域', (c[2].mid - c[0].mid).toFixed(1));
})();
