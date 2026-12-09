// 裏から戻った時の音（docs/102）：iOS で戻った時に AudioContext.resume() が拒まれる（'interrupted' のまま）場合を真似て、主音量と曲が戻るかを見る。
//   node tools/stab_audio.js   1) 触れて音を開く 2) 裏へ（document.hidden を偽る＋visibilitychange）3) resume を 1 回だけ拒ませて表へ 4) 3 秒待つ（その間に文脈は別の resume で動き出す）
//   出す物：各段の ctx.state・主音量（R.audio._debug().masterGain）・曲の <audio> が鳴っているか。直す前は 4) で主音量 0 のまま（以後ずっと無音）だった
const { open, launch } = require('./harness');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&q=low&seed=7', { live: true, touch: true, init: "window.__auds = new Set(); { const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__auds.add(this); return o.apply(this, arguments); }; }" });
  await p.touchscreen.tap(195, 600); await sleep(2500);
  const st = (tag) => p.evaluate((tag) => { const A = window.RIDE.audio, d = A._debug(); return { tag, state: A.ctx && A.ctx.state, master: d.masterGain, track: d.track, playing: [...window.__auds].filter((e) => !e.paused && !/^blob:/.test(e.src)).length }; }, tag);
  await sleep(1500); const r = [await st('open')];
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(1500); r.push(await st('hidden'));
  await p.evaluate(() => { const C = window.RIDE.audio.ctx, o = C.resume.bind(C); let n = 0; C.resume = () => (n++ === 0 ? Promise.reject(new DOMException('interrupted', 'InvalidStateError')) : o()); delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
  await sleep(400); r.push(await st('visible+0.4s'));
  await sleep(3000); r.push(await st('visible+3.4s'));
  console.log(JSON.stringify({ r, ok: r[3].master > 0.5, errs })); await b.close();
})();
