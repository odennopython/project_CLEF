// sd_clangrec.js（音の担当 SD、docs/170 §13.5）：刀の当たりを、曲が鳴っている遊びの中で決まった並びで鳴らし、バスごとに録る。
//   node tools/sd_clangrec.js <名> [足す問い]   例：node tools/sd_clangrec.js cl0 "&clang=0"
//   並び（録りの頭から秒）：弾き 1 回ずつ 0・2・4・6 → 続けての弾き 8.0 から 0.4 秒おきに 6 回 → 完璧 11.5・14.0 → 弾き 16.5・16.9 と完璧 17.3 → 20 秒で終わり
//   出力：<OUT>/<名>_{out,music,sfx}.f32（48kHz の 2ch を交互に並べた float32）と <名>.json（リミッタと曲の圧縮の減り＝reduction を 50ms ごと、各バスの後ろの倍、出来事の時刻）
//   bot は使わない（自分の戦いの音を混ぜない）。曲は録りの時だけ Opus に替える（BGM_OGG、sd_mixrec.js と同じ）。
const fs = require('fs'), path = require('path');
const { open } = require('./harness');
const [name = 'clang', extra = ''] = process.argv.slice(2);
const OUT = process.env.OUT || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'sound', 'raw'); fs.mkdirSync(OUT, { recursive: true });
const SEQ = [[0, 'parry'], [2, 'parry'], [4, 'parry'], [6, 'parry'], ...[0, 1, 2, 3, 4, 5].map((k) => [8 + 0.4 * k, 'parry']), [11.5, 'perfect'], [14, 'perfect'], [16.5, 'parry'], [16.9, 'parry'], [17.3, 'perfect']];
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const OGG = process.env.BGM_OGG, pre = OGG ? (pg) => pg.route('**/assets/audio/bgm/*.m4a', (r) => { const f = path.join(OGG, path.basename(new URL(r.request().url()).pathname, '.m4a') + '.ogg'); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'audio/ogg' } : { status: 404 }); }) : null;
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&q=low' + extra, { live: true, pre });
  await p.evaluate(() => { const A = window.RIDE.audio; A.unlock(); });
  await p.waitForTimeout(6000);   // 曲が鳴り出すまで
  await p.evaluate((SEQ) => {
    const A = window.RIDE.audio, T = A._taps(), ctx = A.ctx; window.__c = { d: {}, red: [], on: true };
    const z = ctx.createGain(); z.gain.value = 0; z.connect(ctx.destination);
    for (const k of ['out', 'music', 'sfx']) { const sp = ctx.createScriptProcessor(4096, 2, 2); T[k].connect(sp); sp.connect(z); __c.d[k] = [[], []];
      sp.onaudioprocess = (e) => { if (!__c.on) return; for (let c = 0; c < 2; c++) __c.d[k][c].push(new Float32Array(e.inputBuffer.getChannelData(c))); }; }
    const t0 = ctx.currentTime + 0.3; __c.t0 = t0;
    __c.iv = setInterval(() => __c.red.push([+(ctx.currentTime - t0).toFixed(3), +A._lim.reduction.toFixed(2), +A._comp.reduction.toFixed(2)]), 50);
    for (const [t, k] of SEQ) setTimeout(() => { A.sfx(k); A.clash(k, { heft: 1 }); }, (t0 - ctx.currentTime + t) * 1000);
  }, SEQ);
  await p.waitForTimeout(21000);
  const res = await p.evaluate(() => { __c.on = false; clearInterval(__c.iv); const A = window.RIDE.audio, T = A._taps(), o = { sr: A.ctx.sampleRate, red: __c.red, sfxBus: +T.sfxBus.gain.value.toFixed(4), log: A.log.slice(-80), choked: A.choked || 0, clang: A.clang, t0: __c.t0 };
    o.pcm = {}; for (const k in __c.d) { const ch = __c.d[k].map((a) => { let n = 0; for (const x of a) n += x.length; const f = new Float32Array(n); let i = 0; for (const x of a) { f.set(x, i); i += x.length; } return f; });
      const f = new Float32Array(ch[0].length * 2); for (let i = 0; i < ch[0].length; i++) { f[2 * i] = ch[0][i]; f[2 * i + 1] = ch[1][i]; }
      let s = ''; const u8 = new Uint8Array(f.buffer); for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); o.pcm[k] = btoa(s); }
    return o; });
  for (const k in res.pcm) fs.writeFileSync(path.join(OUT, name + '_' + k + '.f32'), Buffer.from(res.pcm[k], 'base64'));
  delete res.pcm; res.errs = errs.filter((e) => !/ScriptProcessorNode/.test(e)); res.seq = SEQ;
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(res));
  console.log(name, 'errs', res.errs.length, 'clang', res.clang, 'choked', res.choked, 'red', res.red.length);
  await b.close();
})();
