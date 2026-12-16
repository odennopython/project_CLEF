// sd_pause.js（音の担当 SD、docs/170 §26）：一時停止 → 再開で音が戻るかを測る。実時間で遊び（bot）を走らせ、
//   止める前・止めている間・再開後 3 秒の 3 点で、audio の様子（A._debug・A._deck）と、曲・効果音（床を含む）・出口の大きさ（dB）を記録する。
//   node tools/sd_pause.js [場面 run|duel|boss|all] [止める秒の並び 1,5,30] [道 menu|settings|hidden|missed|stuck|all（,で並べられる）]
//     menu＝一時停止の画面から「つづける」、settings＝一時停止の画面から設定を開いて閉じてから、hidden＝止めている間に裏へ回して戻す、
//     missed＝裏から戻った知らせ（visibilitychange）が来ない（document.hidden だけ戻る）、stuck＝document.hidden が真のまま残り、人が画面に触れて「つづける」
//   QA_OUT がある時（qa_regress の子）は「名 {"ok":…}」の行も出す。曲の大きさは BGM_OGG がある時だけ見る
//   KZ_SHELL=1 で殻を通す。BGM_OGG＝曲の Opus の置き場（headless の Chromium は AAC を鳴らせない。tools/sd_mixrec.js と同じ差し替え）
const { open } = require('./harness'), fs = require('fs'), path = require('path');
const scene = process.argv[2] || 'all', secs = (process.argv[3] || '1,5,30').split(',').map(Number), ways = (process.argv[4] || 'all');
const SCENES = scene === 'all' ? ['run', 'duel', 'boss'] : scene.split(','), WAYS = ways === 'all' ? ['menu', 'settings', 'hidden', 'missed', 'stuck'] : ways.split(',');
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const OGG = process.env.BGM_OGG, pre = OGG ? (pg) => pg.route('**/assets/audio/bgm/*.m4a', (r) => { const f = path.join(OGG, path.basename(new URL(r.request().url()).pathname, '.m4a') + '.ogg'); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'audio/ogg' } : { status: 404, body: '' }); }) : null;
  const rows = [], fails = [];
  for (const sc of SCENES) for (const way of WAYS) for (const sec of (way === 'menu' ? secs : [Math.min(...secs.filter((s) => s >= 5).concat([5]))])) {
    const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=low&stage=1', { live: true, pre });
    await p.mouse.click(195, 600).catch(() => {});   // 触れ（文脈の祝福）
    // 測りの口：曲の道（musicBus）・効果音の道（sfxBus、床を含む）・出口（master）の RMS
    await p.waitForFunction(() => { const A = window.RIDE && window.RIDE.audio; return A && A.ctx && A.ctx.state === 'running' && A.musicBus && A.sfxBus; }, null, { timeout: 120000 }).catch(() => {});
    await p.evaluate(() => { const A = window.RIDE.audio, c = A.ctx, mk = (n) => { const a = c.createAnalyser(); a.fftSize = 4096; n.connect(a); return a; };
      window.__an = { mus: mk(A.musicBus), sfx: mk(A.sfxBus), out: mk(A.master) };
      window.__lv = () => { const o = {}; for (const k in window.__an) { const a = window.__an[k], d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; o[k] = +(10 * Math.log10(s / d.length + 1e-12)).toFixed(1); } return o; }; }).catch(() => {});
    const R = () => p.evaluate(() => window.RIDE);
    // 場面へ：run＝走り（intro）、duel＝手下の戦い、boss＝ボス戦（最後の組へ飛ぶ）
    if (sc === 'boss') await p.evaluate(() => { const C = window.RIDE.combat, F = C.FIGHTS; C.gotoDuel(F.length - 1); }).catch((e) => errs.push('goto ' + e.message));
    const want = sc === 'run' ? 'intro' : 'duel';
    await p.waitForFunction((w) => { const R = window.RIDE; return R.state && R.state.phase === w && !R.state.paused; }, want, { timeout: 120000 }).catch(() => errs.push('phase timeout ' + want));
    await p.waitForTimeout(3000);
    const snap = async (tag) => p.evaluate(async (tag) => { const A = window.RIDE.audio, d = A._debug(), L = [];   // 大きさは 1 秒（0.1 秒ごと 10 回）の平均
      for (let i = 0; i < 10; i++) { if (window.__lv) L.push(window.__lv()); await new Promise((r) => setTimeout(r, 100)); }
      const lv = L.length ? Object.fromEntries(Object.keys(L[0]).map((k) => [k, +(10 * Math.log10(L.reduce((s, o) => s + Math.pow(10, o[k] / 10), 0) / L.length)).toFixed(1)])) : null;
      return { tag, phase: window.RIDE.state.phase, slowOn: d.slowOn, stSlow: !!window.RIDE.state.slowOn, scale: window.RIDE.time && window.RIDE.time.scale, mood: d.mood, track: d.track, paused: d.paused, masterGain: d.masterGain, musicBusGain: A.musicBus ? +A.musicBus.gain.value.toFixed(3) : null, lp: d.lp, needBack: d.needBack, hidden: d.hidden, state: d.state, beds: d.beds, deck: A._deck(), lv }; }, tag).catch((e) => ({ tag, err: e.message }));
    const s0 = await snap('前');
    // 止める
    if (way === 'hidden' || way === 'missed' || way === 'stuck') {
      await p.evaluate(() => { window.RIDE.ui.doPause && window.RIDE.ui.doPause(); });
      await p.waitForTimeout(500);
      await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    } else await p.evaluate(() => { const U = window.RIDE.ui; if (U.doPause) U.doPause(); });
    await p.waitForTimeout(Math.min(sec, 3) * 1000 / 2);
    const s1 = await snap('間');
    if (way === 'settings') {   // 一時停止の画面から設定を開いて閉じる
      await p.evaluate(() => { const L = document.querySelector('.kz-pause'); const bt = [...(L ? L.querySelectorAll('button,[role=button],.btn') : [])].find((x) => /設定/.test(x.textContent)); if (bt) bt.click(); });
      await p.waitForTimeout(1200);
      await p.evaluate(() => { const L = [...document.querySelectorAll('[class*=kz-]')].reverse().find((x) => /設定/.test(x.textContent) && !x.classList.contains('kz-pause')); const bt = L && [...L.querySelectorAll('button,[role=button],.btn')].find((x) => /戻る|閉じる|もどる|とじる/.test(x.textContent)); if (bt) bt.click(); else history.back(); });
    }
    await p.waitForTimeout(Math.max(0, sec * 1000 - Math.min(sec, 3) * 500));
    if (way === 'hidden' || way === 'missed') { await p.evaluate((ev) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); if (ev) document.dispatchEvent(new Event('visibilitychange')); }, way === 'hidden'); await p.waitForTimeout(600); }
    if (way === 'stuck') { await p.mouse.click(195, 420).catch(() => {}); await p.waitForTimeout(300); }   // document.hidden は真のまま。人の触れ（つづけるの釦の辺り）
    // 再開：一時停止の画面の「つづける」（_go）
    const how = await p.evaluate(() => { const L = document.querySelector('.kz-pause'); if (L && L._go) { L._go(); return 'go'; } const C = window.RIDE.combat; if (C && window.RIDE.state.paused) { C.setPaused(false); return 'setPaused'; } return 'none'; });
    await p.waitForTimeout(3000);
    const s2 = await snap('後 3 秒');
    await p.waitForTimeout(7000); const s3 = await snap('後 10 秒');
    const why = []; if (!s2.lv) why.push('測れない'); else { if (s2.lv.sfx <= -70) why.push('効果音・床が無音 ' + s2.lv.sfx); if (OGG && s2.lv.mus <= -70) why.push('曲が無音 ' + s2.lv.mus); }
    if (s2.paused) why.push('paused のまま'); if (s2.hidden) why.push('hidden のまま'); if (s2.state !== 'running') why.push('文脈 ' + s2.state); if (!(s2.masterGain > 0.5)) why.push('主音量 ' + s2.masterGain);
    if (!(s2.musicBusGain >= 0.8 * s0.musicBusGain)) why.push('曲の道の音量 ' + s2.musicBusGain + '（前 ' + s0.musicBusGain + '）'); if (OGG && s2.deck && s2.deck.paused) why.push('曲の要素が止まったまま'); if (!(s3.lp > 1600)) why.push('10 秒後も曲がこもったまま ' + s3.lp);
    const ok = !why.length;
    if (process.env.QA_OUT) console.log(sc + '_' + way + '_' + sec + ' ' + JSON.stringify({ ok, why: why.join('・') || undefined }));
    const row = { scene: sc, way, sec, shell: process.env.KZ_SHELL === '1', how, ok, why, s0, s1, s2, s3, errs: errs.filter((e) => !/ScriptProcessor|WebGL|GPU/.test(e)).slice(0, 4) };
    rows.push(row); if (!ok) fails.push(sc + '/' + way + '/' + sec);
    console.log(JSON.stringify({ scene: sc, way, sec, how, ok, why: why.join('・'), 前: [s0.mood, s0.track, s0.musicBusGain, s0.lp, s0.lv && s0.lv.mus, s0.lv && s0.lv.sfx], 間: [s1.mood, s1.paused, s1.lv && s1.lv.mus, s1.deck && s1.deck.paused], 後: [s2.mood, s2.track, s2.paused, s2.masterGain, s2.musicBusGain, s2.lp, s2.state, s2.lv && s2.lv.mus, s2.lv && s2.lv.sfx, s2.deck && s2.deck.paused, s2.deck && s2.deck.rs, s2.beds && s2.beds.length], 後10: [s3.lp, s3.slowOn, s3.stSlow, s3.scale, s3.lv && s3.lv.mus, s3.lv && s3.lv.sfx] }));
    await p.close();
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(rows, null, 1));
  console.log(JSON.stringify({ n: rows.length, fails }));
  await b.close();
})();
