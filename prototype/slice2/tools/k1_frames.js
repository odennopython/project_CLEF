// 確定の一打（docs/123 §11）を固定の刻み（60fps）で撮る。node tools/k1_frames.js <印> [段 3|4] [クエリ]
//   演出の時計を seek(t) で止めて 1 コマずつ撮る（どのコマも t から決まる＝毎回同じ画）。
//   出す物：shots/forge123/<印>_sure_f<コマ>.png（390×844、倍率 1）と、帯 <印>_sure_strip.png（選んだコマを横に並べる）
//   コマは 60fps の番号。既定は 0.95・1.55・1.80・1.88・1.92・1.97・2.10・2.60・3.10・4.0 秒（溜め → 振りかぶり → 打つ → 止め → 冷め → 開封）
const { open, launch, SLICE2 } = require('./harness');
const fs = require('fs'), path = require('path');
const TAG = process.argv[2] || 'k1', TIER = +(process.argv[3] || 3), Q = process.argv[4] || '';
const OUT = path.join(SLICE2, 'shots', 'forge123'); fs.mkdirSync(OUT, { recursive: true });
const TIMES = (process.env.T || '0.95,1.55,1.80,1.88,1.92,1.97,2.10,2.60,3.10,4.0').split(',').map(Number);
(async () => {
  const b = await launch();
  const init = `(() => { try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', '{"v":1,"cleared":{"1":1,"2":1,"3":1,"4":1,"5":1},"st":{},"skills":{},"shown":{"cut":1},"ring":{"best":0,"fights":0,"tries":0,"deaths":0}}'); } catch (e) {} })();`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low' + (Q ? '&' + Q : ''), { init });
  await p.waitForTimeout(800);
  const info = await p.evaluate((tier) => { const R = window.RIDE, S = R.swords, id = (tier === 4 ? S.TABLE.find((s) => s.id === 'murakumo') : S.TABLE.find((s) => s.id === 'yamadachi')).id; const st = R.forge.demoSure(tier, id); st.clock = 0; window.__st = st; return { ts: st.pl.strikes[0].t, tr: st.pl.tr, tEnd: st.pl.tEnd }; }, TIER);
  const files = [];
  for (const t of TIMES) { await p.evaluate((t) => { window.RIDE.forge.seek(t); }, t); await p.waitForTimeout(120);
    const f = path.join(OUT, `${TAG}_sure_f${Math.round(t * 60)}.png`); await p.screenshot({ path: f }); files.push([t, f]); }
  console.log(JSON.stringify(info), 'errs=' + errs.length, errs.slice(0, 3).join(' / '));
  // 帯：縮めて横に並べる（1 コマ 260×562）
  const strip = await b.newPage({ viewport: { width: 100, height: 100 } });
  const imgs = files.map(([t, f]) => ({ t, src: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') }));
  const cw = 260, ch = 562, W = imgs.length * (cw + 6) - 6;
  await strip.setViewportSize({ width: W, height: ch + 26 });
  await strip.setContent(`<body style="margin:0;background:#fff;font:13px sans-serif">${imgs.map((m) => `<div style="display:inline-block;width:${cw}px;margin-right:6px;vertical-align:top"><img src="${m.src}" style="width:${cw}px;height:${ch}px;display:block"><div style="text-align:center;height:24px;line-height:24px">${m.t.toFixed(2)} 秒（${Math.round(m.t * 60)}）</div></div>`).join('')}</body>`);
  await strip.screenshot({ path: path.join(OUT, `${TAG}_sure_strip.png`) });
  await b.close();
})();
