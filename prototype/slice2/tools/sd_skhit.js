// sd_skhit.js（音の担当 SD、docs/170 §15）：板の一瞬の音（着地・大きい着地・跳び・曲がり・身かわし）と刀の当たり（弾き・完璧）を、曲の上で決まった並びで鳴らして、群れごとに録る。
//   node tools/sd_skhit.js <名> [足す問い]   出力：<OUT>/<名>.json（各音の後 0.4 秒の 50ms 窓の山 dB。move＋combat の和に sfxBus の倍を掛けた値、と曲の同じ所の RMS）
const fs = require('fs'), path = require('path');
const { open } = require('./harness');
const [name = 'skhit', extra = ''] = process.argv.slice(2);
const OUT = process.env.OUT || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'sound', 'raw'); fs.mkdirSync(OUT, { recursive: true });
const SEQ = ['land', 'landBig', 'ollie', 'turn', 'dodge', 'parry', 'perfect', 'land', 'landBig', 'ollie', 'turn', 'dodge', 'parry', 'perfect'];
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const OGG = process.env.BGM_OGG, pre = OGG ? (pg) => pg.route('**/assets/audio/bgm/*.m4a', (r) => { const f = path.join(OGG, path.basename(new URL(r.request().url()).pathname, '.m4a') + '.ogg'); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'audio/ogg' } : { status: 404 }); }) : null;
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&q=low' + extra, { live: true, pre });
  await p.evaluate(() => window.RIDE.audio.unlock()); await p.waitForTimeout(7000);
  const res = await p.evaluate(async (SEQ) => {
    const A = window.RIDE.audio, T = A._taps(), ctx = A.ctx, w = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
    const rec = { on: true, d: { mv: [], mu: [] } }, z = ctx.createGain(); z.gain.value = 0; z.connect(ctx.destination);
    const sum = ctx.createGain(); T.move.connect(sum); T.combat.connect(sum);
    for (const [k, node] of [['mv', sum], ['mu', T.music]]) { const sp = ctx.createScriptProcessor(1024, 2, 2); node.connect(sp); sp.connect(z); sp.onaudioprocess = (e) => { if (!rec.on) return; let s = 0; const L = e.inputBuffer.getChannelData(0), R = e.inputBuffer.getChannelData(1); for (let i = 0; i < L.length; i++) s += (L[i] * L[i] + R[i] * R[i]) / 2; rec.d[k].push([e.playbackTime, s / L.length]); }; }
    for (const k of SEQ) { const t = ctx.currentTime;
      if (k === 'land') A.clash('land', { big: false }); else if (k === 'landBig') A.clash('land', { big: true }); else if (k === 'turn') A.clash('turn', { k: 1 }); else if (k === 'dodge') A.sfx('dodge'); else if (k === 'ollie') A.sfx('ollie'); else { A.sfx(k); A.clash(k, { heft: 1 }); }
      out.push([k, t]); await w(1600); }
    rec.on = false; return { out, d: rec.d, g: +T.sfxBus.gain.value.toFixed(4), mix: A.mix, sk: A.skVol }; }, SEQ);
  const db = (x) => 10 * Math.log10(x + 1e-12), o = { name, mix: res.mix, skVol: res.sk, rows: [] };
  for (const [k, t] of res.out) {   // 1024 標本ごとの力で、出来事の後 0.4 秒の 2 ブロック（約 46ms）平均の山
    const mv = res.d.mv.filter(([pt]) => pt >= t - 0.05 && pt < t + 0.45).map((x) => x[1] * res.g * res.g); let pk = 0; for (let i = 0; i + 1 < mv.length; i++) pk = Math.max(pk, (mv[i] + mv[i + 1]) / 2);
    const mu = res.d.mu.filter(([pt]) => pt >= t - 0.6 && pt < t + 0.6).map((x) => x[1]); const mm = mu.reduce((a, b) => a + b, 0) / Math.max(1, mu.length);
    o.rows.push({ k, peak: +db(pk).toFixed(1), music: +db(mm).toFixed(1) }); }
  const by = {}; for (const r of o.rows) (by[r.k] = by[r.k] || []).push(r); o.med = {}; for (const k in by) { const a = by[k].map((r) => r.peak).sort((x, y) => x - y); o.med[k] = { peak: a[Math.floor(a.length / 2)], minusMusic: +(a[Math.floor(a.length / 2)] - by[k][0].music).toFixed(1) }; }
  o.errs = errs.filter((e) => !/ScriptProcessor/.test(e)); fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(o)); console.log(name, JSON.stringify(o.med), 'errs', o.errs.length);
  await b.close(); })();
