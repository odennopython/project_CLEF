// 中断の再開の並べ画（RV、docs/159 §2.2）：一時停止 →「ホーム」→「つづきから」を押した後、遊びを 1 コマずつ進めて再開の瞬間（run.js の applied）を捉え、
//   そこから 2 秒を 0.1 秒ごとに撮って並べる（QA の qa_sweep の resume は待ちの道具が遊びを進めるので、最初の画が再開から約 2.4 秒後になる）。
//   node tools/rv_resume_strip.js [stage] [場面 road|fight|boss2] [out]   → 並べ画と、0.1 秒ごとの相手の段・体力・最初に打たれた秒
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
const [stg = '1', sc = 'road', out0] = process.argv.slice(2), OUT = out0 || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv'), TMP = process.env.RVTMP || path.join(require('os').tmpdir(), 'rvstrip');
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&autostart&bot=human&seed=7&q=low&noteach&ready=all`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
  const st = () => p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? { ei: S.ei, mode: S.mode, gt: +S.gt.toFixed(2), P: +S.p.P.toFixed(0), B: +S.e.B.toFixed(0), phase: S.phase, d: +S.dirPE().d.toFixed(1), hold: +((S.atkHold || 0) - S.gt).toFixed(2), tier: window.RIDE.state.tier, ap: window.RIDE.run.stat.applied || null } : null; });
  const kill = () => p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive/.test(S.mode)) S.devKill(); });
  const F = await p.evaluate(() => window.RIDE.combat.FIGHTS.map((f) => ({ boss: !!f.boss, ph: (f.E && f.E.phases) || 1 })));
  if (sc === 'boss2') { const bi = F.findIndex((f) => f.boss); for (let i = 0; i < 700; i++) { const s = await st(); if (s.ei >= bi && s.phase >= 2 && /stalk|approach|attack/.test(s.mode)) break; if (s.ei < bi || (s.phase < 2 && /stalk|approach|attack/.test(s.mode))) await kill(); await Q.tick(p, 15, false); }
    await p.evaluate(() => { const S = window.RIDE.combat.sim(); S.e.B = 40; S.p.P = 20; S.p.lastHit = S.gt + 999; }); }
  else { for (let i = 0; i < 500; i++) { const s = await st(); if (s && s.ei >= (sc === 'road' ? 2 : 3) && /stalk|approach|attack/.test(s.mode)) break; await kill(); await Q.tick(p, 15, false); }
    if (sc === 'road') { await kill(); for (let i = 0; i < 60; i++) { const s = await st(); if (/falling|victory/.test(s.mode)) break; await Q.tick(p, 3, false); } }
    else await p.evaluate(() => { const S = window.RIDE.combat.sim(); S.p.P = 40; S.p.lastHit = S.gt + 999; S.e.B = 50; window.RIDE.combat.live.M.setTier(3, 40); }); }
  await p.evaluate(() => window.RIDE.combat.bot(false)); const pre = await st();
  await Q.tapSel(r, '[aria-label="一時停止"]', null); await Q.wait(p, 700); await Q.tapSel(r, '.kz-pause button', ['ホーム', 'ホームへ']); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 1200);
  await Q.tapSel(r, '.kz-home .primary', null);
  let s0 = null; for (let i = 0; i < 1200; i++) { s0 = await st().catch(() => null); if (s0 && s0.ap) break; const c2 = await p.evaluate(() => !!document.querySelector('.kz-card')).catch(() => false); if (c2) await Q.tap(r, 195, 520); await Q.tick(p, 1, false).catch(() => {}); if (i % 20 === 19) await (p.shellPage || p).waitForTimeout(100); }
  const fr = [], tl = []; for (let k = 0; k < 21; k++) { await Q.tick(p, 1, true); const f = path.join(TMP, `s${stg}_${sc}_${String(k).padStart(2, '0')}.png`); await (p.shellPage || p).screenshot({ path: f }); fr.push(f);
    const s = await st(); tl.push(`${(s.gt - s0.ap.gt).toFixed(1)}s ${s.mode} d${s.d} P${s.P} B${s.B} ph${s.phase} t${s.tier}${s.hold > 0 ? ' hold' + s.hold : ''}`); await Q.tick(p, 5, false); }
  const last = await st(); const o = path.join(OUT, `resume_s${stg}_${sc}.jpg`), png = o.replace(/\.jpg$/, '.png');
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), png, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: '7' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGB'); s=min(1,1600/im.width); im.resize((round(im.width*s),round(im.height*s))).save('${o}', quality=84)`]); fs.unlinkSync(png);
  console.log(JSON.stringify({ stage: stg, sc, pre: { ei: pre.ei, mode: pre.mode, P: pre.P, B: pre.B, phase: pre.phase, tier: pre.tier }, applied: last.ap, out: o, errs: r.errs.length ? r.errs.slice(0, 3) : 0 }));
  console.log(tl.join('\n')); await b.close(); })();
