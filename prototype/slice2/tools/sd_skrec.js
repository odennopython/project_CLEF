// sd_skrec.js（音の担当 SD、docs/170 §15。sd_mixrec.js の写しで、板の音の口 sk・move・combat を足した）：遊びの音をバスごとに録って、ラウドネスと出来事の時刻を書き出す。
//   node tools/sd_skrec.js <stage> <秒> <出力の名> [足す問い]   例：node tools/sd_skrec.js 1 180 s1_mix1 "&mix=1"
//   出力：<OUT>/<名>_{out,music,sfx,amb,verb}.wav（48kHz・2ch・float→16bit）と <名>.json（0.25 秒ごとの様子：曲・床・車輪の音量・鳴らした効果音）
//   バス：out＝出口（リミッタと天井の後＝耳に届く物）、music＝曲（musicBus の後・圧縮の前）、sfx＝効果音の群れ（sfxIn）、amb＝床・車輪・耳元の風・小さな出来事（ambLP）、verb＝残響の戻り。
//   sfx・amb・verb は sfxBus の音量（設定 0.9 → 0.85 倍）と出口の前の倍が後ろに掛かる。割合は「出口に届く前の同じ点」で比べるため、json に各バスの後ろの倍を書く。
//   bot（human、seed 7）で遊ぶ。headless の Chromium では遊びの時計が実時間より遅れる事がある（docs/122 §9.10）。
const fs = require('fs'), path = require('path');
const { open } = require('./harness');
const [stage = '1', secS = '60', name = 'rec', extra = ''] = process.argv.slice(2);
const SEC = +secS, OUT = process.env.OUT || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'sound', 'raw');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const q = (stage === 'home' ? '' : stage === 'ring' ? 'ring&autostart&bot=human&seed=7' : 'stage=' + stage + '&autostart&bot=human&seed=7') + '&q=low' + extra;
  // headless の Chromium は AAC（.m4a）を鳴らせない（公開版の Chromium に AAC の復号が無い）。曲は録りの時だけ同じ中身の Opus に替える（BGM_OGG に ffmpeg で作っておく。音の中身・長さ・大きさは同じ）
  const OGG = process.env.BGM_OGG, pre = OGG ? (pg) => pg.route('**/assets/audio/bgm/*.m4a', (r) => { const f = path.join(OGG, path.basename(new URL(r.request().url()).pathname, '.m4a') + '.ogg'); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'audio/ogg' } : { status: 404, body: '' }); }) : null;
  const { p, errs } = await open(b, 390, 844, 1, q, { live: true, pre });
  await p.evaluate(() => {
    const A = window.RIDE.audio; A.unlock(); const T = A._taps(), ctx = A.ctx; window.__cap = { on: false, d: {}, st: [] };
    const z = ctx.createGain(); z.gain.value = 0; z.connect(ctx.destination);
    for (const k of ['out', 'music', 'sfx', 'amb', 'sk', 'move', 'combat']) { const sp = ctx.createScriptProcessor(4096, 2, 2); T[k].connect(sp); sp.connect(z); __cap.d[k] = [[], []];
      sp.onaudioprocess = (e) => { if (!__cap.on) return; for (let c = 0; c < 2; c++) __cap.d[k][c].push(new Float32Array(e.inputBuffer.getChannelData(c))); }; }
  });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { __cap.on = true; __cap.t0 = performance.now(); __cap.ctx0 = window.RIDE.audio.ctx.currentTime; const A = window.RIDE.audio, R = window.RIDE; __cap.log0 = A.log.length;
    __cap.iv = setInterval(() => { const d = A._debug(), ro = R.roll; __cap.st.push({ t: +((performance.now() - __cap.t0) / 1000).toFixed(2), ph: R.state && R.state.phase, mood: d.mood, track: d.track, beds: d.beds, roll: ro ? +(+ro.v || 0).toFixed(2) : null, air: ro ? !!ro.air : null, voices: d.voices, ctx: d.state, foe: R.state && R.state.foe, mb: +A.musicBus.gain.value.toFixed(3), deck: A._deck ? A._deck() : null, fk: A.flowK, lp: d.lp }); }, 250); });
  // 効果音の記録（A.log は 400 で切れるので、ここで取り続ける）
  const sfxLog = []; let lastN = 0;
  for (let s = 0; s < SEC; s += 5) { await p.waitForTimeout(5000); const r = await p.evaluate((ln) => { const A = window.RIDE.audio, L = A.log; return { items: L.slice(-120).map((x) => [x.t, x.name, x.file]), now: A.ctx.currentTime, t0: __cap.t0 }; }, lastN).catch(() => null); if (r) for (const it of r.items) if (!sfxLog.length || it[0] > sfxLog[sfxLog.length - 1][0] || (it[0] === sfxLog[sfxLog.length - 1][0] && it[1] !== sfxLog[sfxLog.length - 1][1])) sfxLog.push(it); }
  const res = await p.evaluate(() => { __cap.on = false; clearInterval(__cap.iv); const A = window.RIDE.audio, T = A._taps(), sr = A.ctx.sampleRate, o = { sr, st: __cap.st, counts: A.counts, mem: A.mem(), notReady: A.notReady, sfxBus: +T.sfxBus.gain.value.toFixed(4), ctxT: A.ctx.currentTime, ctx0: __cap.ctx0 };
    o.pcm = {}; for (const k in __cap.d) { const ch = __cap.d[k].map((a) => { let n = 0; for (const x of a) n += x.length; const f = new Float32Array(n); let i = 0; for (const x of a) { f.set(x, i); i += x.length; } return f; });
      const n = ch[0].length, i16 = new Int16Array(n * 2); for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) i16[i * 2 + c] = Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767)));
      let s = ''; const u8 = new Uint8Array(i16.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); o.pcm[k] = btoa(s); }
    return o; });
  for (const k in res.pcm) { const raw = Buffer.from(res.pcm[k], 'base64'), h = Buffer.alloc(44), sr = res.sr; h.write('RIFF', 0); h.writeUInt32LE(36 + raw.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(sr, 24); h.writeUInt32LE(sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(raw.length, 40);
    fs.writeFileSync(path.join(OUT, name + '_' + k + '.wav'), Buffer.concat([h, raw])); }
  delete res.pcm; res.sfxLog = sfxLog; res.errs = errs; res.q = q;
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(res));
  console.log(name, 'errs', errs.length, 'counts', JSON.stringify(res.counts).slice(0, 300));
  await b.close();
})();
