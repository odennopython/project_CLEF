// 体験の質感（docs/121 の C）の基準の瞬間を、固定の時間刻み（1/60 秒）で進めて撮り、1 枚に並べる。
//   node tools/sk_shots.js <名前> <場面> [stage=1] [足す query]
//   場面：phase＝ボスの第一形を倒す → 第二形が立つ（C-8）／bossin＝最後の組の相手を倒す → ボスが構えるまで（9 秒）／clear＝ボスを倒す → クリア → 結果（11 秒）／lose＝負ける → 記録 →「もう一度」（8 秒）
//   出力：shots/sk/<名前>_<場面>.jpg（0.5 秒ごとのコマ。左上にとどめ・負けからの秒）と shots/sk/<名前>_<場面>.json（コマごとの 曲の気分・曲の音量の倍・風・暗転・時間の倍・描く回数・三角形）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const name = process.argv[2] || 'x', scene = process.argv[3] || 'clear', stage = process.argv[4] || '1', extra = process.argv[5] || '';
const OUT = path.join(SLICE2, 'shots', 'sk'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  const N = { 1: 13, 2: 0, 3: 0, 4: 0, 5: 0 }; void N;
  // 戦いの数を先に読む（ステージごとに違う）
  const probe = await open(b, 390, 844, 1, `autostart&seed=7&q=low&noteach&fresh&stage=${stage}`); const nF = await probe.p.evaluate(() => window.__slice.R.combat.FIGHTS.length); await probe.p.close();
  const duel = process.env.DUEL ? +process.env.DUEL : scene === 'bossin' ? nF - 1 : scene === 'clear' || scene === 'phase' ? nF : Math.max(1, nF - 3), SEC = (scene === 'clear' ? 11 : scene === 'lose' ? 8 : scene === 'inset' ? 7 : 9) && (+process.env.SEC || (scene === 'clear' ? 11 : scene === 'lose' ? 8 : scene === 'inset' ? 7 : 9));   // inset＝組の途中のとどめ（DUEL＝何戦目かを環境変数で）
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=7&q=high&noteach&fresh&stage=${stage}&duel=${duel}${extra ? '&' + extra : ''}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 1500; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S && S.mode === 'stalk') break; } for (let i = 0; i < 20; i++) L.tick(1 / 60, false); });
  if (scene === 'lose') await p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(); S.p.P = 99.9; for (let i = 0; i < 1200 && S.mode !== 'defeat'; i++) L.tick(1 / 60, false); });   // 触れずに斬られる
  else if (scene === 'phase') await p.evaluate(() => { window.__skPhase = 1; const L = window.__slice, S = L.R.combat.sim(); S.devKill(); });   // ボスの第一形だけを倒す＝形態の切り替わり（C-8）
  else if (scene === 'watch') { /* 倒さずに見る（bot を query で付ける：bot=human）。DUEL と SEC を環境変数で */ }
  else await p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(); if (S.E && S.E.phases && !window.__skPhase) S.phase = S.E.phases; S.devKill(); });   // 形態のある相手（ボス）は最後の形態へ
  const tmp = path.join(OUT, `_sk_${process.pid}`); fs.mkdirSync(tmp, { recursive: true }); const rows = []; let calls = 0, tris = 0, k = 0;
  const STEP = +(process.env.STEP || 30), T0 = +(process.env.T0 || 0), T1 = +(process.env.T1 || SEC);   // 細かく見る時：T0〜T1 秒を STEP コマごとに（既定は 0.5 秒ごとに全部）
  for (let n = Math.round(T0 * 60); n > 0; n -= 30) await p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, Math.min(30, n));   // 既定の撮り方と同じ束（30 コマ）で進める：1 回の呼び出しの中では非同期の用意（次の相手の絵）が進まないので、まとめて進めると時刻がずれる
  for (let f = Math.round(T0 * 60); f <= T1 * 60; f += STEP) { const r = await p.evaluate(([n, scene, mash]) => { const L = window.__slice, R = L.R, A = R.audio || {};
      for (let i = 0; i < n; i++) { L.tick(1 / 60, i === n - 1); if (scene === 'lose' && R.home && R.home.kind && R.home.kind() === 'lose' && R.home.loseState && R.home.loseState().t > mash) R.home.go(); }
      const S = R.combat.sim(); return { mood: A.mood || '', flow: A.flowK != null ? +A.flowK.toFixed(2) : null, wind: +(R.windLevel || 0).toFixed(2), wipe: L.WIPE.st, scale: +R.time.scale.toFixed(2), phase: R.state.phase, mode: S ? S.mode : '', info: L.info, sk: R.skFlow && R.skFlow.state ? R.skFlow.state() : null }; }, [f === Math.round(T0 * 60) ? 1 : STEP, scene, process.env.MASH ? 0 : 5.2]);
    calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); rows.push(Object.assign({ t: +(f / 60).toFixed(2) }, r, { info: undefined, calls: r.info.calls, tris: r.info.tris }));
    await p.screenshot({ path: path.join(tmp, `f${String(k++).padStart(3, '0')}.png`) }); }
  fs.writeFileSync(path.join(OUT, `${name}_${scene}${process.env.T0 ? '_fine' : ''}.json`), JSON.stringify({ name, scene, stage, extra, calls, tris, errs, rows }, null, 0));
  const py = `import sys,glob\nfrom PIL import Image,ImageDraw\nfs=sorted(glob.glob(sys.argv[1]+'/f*.png'));cols=min(len(fs),12);rows=(len(fs)+cols-1)//cols;w,h=195,422\nS=Image.new('RGB',(cols*(w+3),rows*(h+3)),'white')\nfor i,f in enumerate(fs):\n im=Image.open(f).convert('RGB').resize((w,h));d=ImageDraw.Draw(im);d.rectangle([0,0,50,15],fill=(0,0,0));d.text((3,2),'%.2fs'%(float(sys.argv[3])+i*float(sys.argv[4])),fill=(255,255,255));S.paste(im,((i%cols)*(w+3),(i//cols)*(h+3)))\nS.save(sys.argv[2],quality=82)`;
  const sfx = process.env.T0 ? '_fine' : ''; execFileSync('python3', ['-c', py, tmp, path.join(OUT, `${name}_${scene}${sfx}.jpg`), String(T0), String(STEP / 60)]); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(JSON.stringify({ name, scene, stage, calls, tris, errs, rows: rows.map((r) => `${r.t}:${r.mood}${r.flow != null ? '×' + r.flow : ''}/${r.mode}/${r.phase}${r.wipe !== 'off' ? '/wipe' : ''}`).join(' ') })); await b.close(); })();
