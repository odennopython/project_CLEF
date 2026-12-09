// 1 か所の例外で画が固まるか（docs/102）：遊びの途中で、持ち場の 1 つ（present.update・fx.update・R.ui.update）を毎コマ投げるように差し替え、
//   本物の rAF のまま 4 秒待って、描いたコマ（L.frames）と模擬の時計（S.gt）が進むかを見る。node tools/stab_guard.js [present|fx|ui]
//   直す前は、投げた所から後ろ（描画も）が毎コマ飛ぶ＝画が凍る（L.frames が増えない）。直した後は、その持ち場だけが止まり、描画と模擬は続く
const { open, launch } = require('./harness');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const which = process.argv[2] || 'present';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&bot=human&q=low&seed=7', { live: true });
  await sleep(4000);
  const st = () => p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(); return { frames: L.frames, gt: S ? +S.gt.toFixed(2) : -1, tickErr: L.tickErr || 0, subErr: L.subErr || 0 }; });
  const a = await st();
  await p.evaluate((w) => { const L = window.__slice; const o = w === 'present' ? L.present : w === 'fx' ? L.fx : L.R.ui; o.update = () => { throw new Error('stab_guard: ' + w + ' を壊した'); }; }, which);
  await sleep(4000); const z = await st();
  console.log(JSON.stringify({ which, before: a, after: z, drew: z.frames - a.frames, simAdvanced: +(z.gt - a.gt).toFixed(2), frozen: z.frames - a.frames < 2, errN: errs.length, err0: errs[0] && errs[0].slice(0, 160) }));
  await b.close();
})();
