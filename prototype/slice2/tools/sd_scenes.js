// sd_scenes.js（音の担当 SD、docs/170 §30）：場面を 1 周して、曲・効果音・出口の大きさが場面ごとに飛ばないか、切れ目に「ぶつっ」が無いかを測る。
//   実時間で遊び（bot）を走らせる：走り（S1）→ ボス戦（前置き → ループ）→ とどめ・勝ち（stage:clear）→ もう一度ボス戦 → 負け（gameover）→ 題。
//   出口（master）の音を ScriptProcessor でそのまま録り、場面ごとの大きさ（1 秒の RMS の中央）と、各切れ目の前後 1 秒の「段差」を数える。
//     段差＝隣り合う 5ms の窓の大きさの差の最大（dB）と、1 標本の跳び（その所の 50ms の RMS に対する比）。曲が無音から鳴る・止まる所は、前置きのフェードで 20dB 以内に収まっていれば良い
//   node tools/sd_scenes.js [stage=1]   BGM_OGG＝曲の Opus の置き場（headless の Chromium は AAC を鳴らせない）。KZ_SHELL=1 で殻を通す。QA_OUT がある時は「scenes {"ok":…}」の行も出す
const { open } = require('./harness'), fs = require('fs'), path = require('path');
const stage = process.argv[2] || '1';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const OGG = process.env.BGM_OGG, pre = OGG ? (pg) => pg.route('**/assets/audio/bgm/*.m4a', (r) => { const f = path.join(OGG, path.basename(new URL(r.request().url()).pathname, '.m4a') + '.ogg'); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'audio/ogg' } : { status: 404, body: '' }); }) : null;
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=low&stage=${stage}`, { live: true, pre });
  await p.mouse.click(195, 600).catch(() => {});
  await p.waitForFunction(() => { const A = window.RIDE && window.RIDE.audio; return A && A.ctx && A.ctx.state === 'running' && A.master; }, null, { timeout: 120000 }).catch(() => {});
  // 録り：master の出口を 1 ch にまとめて 0.1 秒ごとに送る
  await p.evaluate(async () => {
    const A = window.RIDE.audio, c = A.ctx;
    const n = c.createScriptProcessor(4096, 2, 1); A.master.connect(n); const z = c.createGain(); z.gain.value = 0; n.connect(z); z.connect(c.destination);   // 録り（出力は 0 倍で捨てる。worklet はこの頁では使えない）
    const mk = (x) => { const a = c.createAnalyser(); a.fftSize = 4096; x.connect(a); return a; };
    window.__rec = { sr: c.sampleRate, ch: [], t0: c.currentTime, marks: [], mus: mk(A.musicBus), sfx: mk(A.sfxBus), lv: [] };
    n.onaudioprocess = (e) => { const L = e.inputBuffer.getChannelData(0), Rr = e.inputBuffer.getChannelData(1), m = new Float32Array(L.length); for (let k = 0; k < L.length; k++) m[k] = (L[k] + Rr[k]) * 0.5; window.__rec.ch.push(m); };
    const db = (a) => { const v = new Float32Array(a.fftSize); a.getFloatTimeDomainData(v); let s = 0; for (const x of v) s += x * x; return 10 * Math.log10(s / v.length + 1e-12); };
    window.__lvT = setInterval(() => { const d = A._debug(); window.__rec.lv.push({ t: c.currentTime - window.__rec.t0, mus: db(window.__rec.mus), sfx: db(window.__rec.sfx), mood: d.mood, track: d.track }); }, 100);
    window.__mark = (k) => window.__rec.marks.push({ k, t: c.currentTime - window.__rec.t0 });
    window.RIDE.bus.on('stage:clear', () => window.__mark('clear')); window.RIDE.bus.on('finisher', () => window.__mark('finisher')); window.RIDE.bus.on('gameover', () => window.__mark('gameover'));
  });
  const mark = (k) => p.evaluate((k) => window.__mark(k), k), wait = (ms) => p.waitForTimeout(ms);
  await mark('run'); await wait(9000);
  // ボス戦：最後の戦いへ跳ぶ → 前置き → ループ
  await p.evaluate(() => { const C = window.RIDE.combat; C.gotoDuel(C.FIGHTS.length - 1); }); await mark('boss'); await wait(16000);
  // とどめ・勝ち：相手を倒す（devKill）→ stage:clear まで
  for (let i = 0; i < 60; i++) { const done = await p.evaluate(() => window.__rec.marks.some((m) => m.k === 'clear')); if (done) break; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive|clear/.test(S.mode)) S.devKill(); }); await wait(500); }
  await wait(13000);
  // 負け：もう一度ボス戦へ入り、こちらの受ける痛手を大きくして倒される → gameover
  await p.evaluate(() => { const C = window.RIDE.combat; try { C.gotoDuel(C.FIGHTS.length - 1); } catch (e) { /* */ } }); await mark('boss2'); await wait(7000);
  await p.evaluate(() => { const C = window.RIDE.combat; C.CFG.K.dmg = 60; C.bot(false); });
  for (let i = 0; i < 90; i++) { if (await p.evaluate(() => window.__rec.marks.some((m) => m.k === 'gameover'))) break; await wait(500); }
  await wait(16000);
  const R = await p.evaluate(() => { clearInterval(window.__lvT); const r = window.__rec; let n = 0; for (const m of r.ch) n += m.length; const all = new Float32Array(n); let o = 0; for (const m of r.ch) { all.set(m, o); o += m.length; } return { sr: r.sr, marks: r.marks, lv: r.lv, pcm: Array.from(all.filter((_, i) => i % 1 === 0)) }; });
  const deck = await p.evaluate(() => window.RIDE.audio._deck && window.RIDE.audio._deck());
  await b.close();
  // ── 数える ──
  const x = Float32Array.from(R.pcm), sr = R.sr, win = Math.round(sr * 0.005);
  const env = []; for (let i = 0; i + win <= x.length; i += win) { let s = 0; for (let k = i; k < i + win; k++) s += x[k] * x[k]; env.push(10 * Math.log10(s / win + 1e-12)); }
  const at = (t) => Math.max(0, Math.min(env.length - 1, Math.round(t / 0.005)));
  const rmsDb = (t0, t1) => { const a = Math.max(0, Math.round(t0 * sr)), z = Math.min(x.length, Math.round(t1 * sr)); let s = 0; for (let k = a; k < z; k++) s += x[k] * x[k]; return +(10 * Math.log10(s / Math.max(1, z - a) + 1e-12)).toFixed(1); };
  const med = (v) => { const s = v.slice().sort((a, b) => a - b); return s.length ? +s[s.length >> 1].toFixed(1) : null; };
  // 場面の区切り（moods の並び）と、その場面の中央の大きさ
  const segs = []; let cur = null;
  for (const r of R.lv) { const key = r.mood + ':' + r.track; if (!cur || cur.key !== key) { cur = { key, mood: r.mood, track: r.track, t0: r.t, t1: r.t, mus: [], sfx: [] }; segs.push(cur); } cur.t1 = r.t; if (r.mus > -100) cur.mus.push(r.mus); if (r.sfx > -100) cur.sfx.push(r.sfx); }
  const scenes = segs.map((s) => ({ mood: s.mood, track: s.track, t0: +s.t0.toFixed(1), sec: +(s.t1 - s.t0).toFixed(1), out: rmsDb(s.t0 + 0.5, s.t1), mus: med(s.mus), sfx: med(s.sfx) }));
  // 切れ目：曲が替わった所と印の所の前後 1 秒。段差＝5ms 窓の隣どうしの差の最大（どちらかが −50dB より大きい所だけ）
  const cuts = []; const seen = new Set();
  for (const t of segs.slice(1).map((s) => s.t0).concat(R.marks.map((m) => m.t))) {
    const k = Math.round(t * 10); if (seen.has(k)) continue; seen.add(k);
    let step = 0, where = t, jump = 0;
    for (let i = at(t - 1); i < at(t + 1); i++) { const d = Math.abs(env[i + 1] - env[i]); if (Math.max(env[i], env[i + 1]) > -50 && d > step) { step = d; where = i * 0.005; } }
    const a = Math.max(1, Math.round((t - 1) * sr)), z = Math.min(x.length - 1, Math.round((t + 1) * sr));
    for (let i = a; i < z; i++) { const dj = Math.abs(x[i] - x[i - 1]); if (dj > jump) jump = dj; }
    const label = (R.marks.find((m) => Math.abs(m.t - t) < 0.06) || {}).k || (segs.find((s) => Math.abs(s.t0 - t) < 0.06) || {}).key;
    cuts.push({ at: +t.toFixed(2), label, stepDb: +step.toFixed(1), stepAt: +where.toFixed(2), maxJump: +jump.toFixed(3), before: rmsDb(t - 1, t), after: rmsDb(t, t + 1) });
  }
  const tracks = [...new Set(R.lv.map((r) => r.track))];
  const tl = []; for (let k = 0; k < R.lv.length; k += 10) { const r = R.lv[k]; tl.push([+r.t.toFixed(0), r.mood, r.track, +r.mus.toFixed(0), +r.sfx.toFixed(0)]); }
  const out = { timeline: process.env.SC_TL ? tl : undefined, scenes, cuts, marks: R.marks.map((m) => ({ k: m.k, t: +m.t.toFixed(2) })), tracks, deck, errs: errs.slice(0, 5) };
  console.log(JSON.stringify(out, null, 1));
  const ok = errs.filter((e) => !/deprecated/.test(e)).length === 0 && cuts.every((c) => c.stepDb < 30) && tracks.includes(process.env.SC_BOSS || 'battle');
  if (process.env.QA_OUT) console.log('scenes ' + JSON.stringify({ ok, maxStep: Math.max(...cuts.map((c) => c.stepDb)), tracks }));
})();
