// 辻風を部品の世界（AR6 の口、?tworld=1）で通し、辻ごとに並び・地形・影が替わる所を 0.1 秒ごとに撮る（docs/150 §18.8）。node tools/tsuji_world.js [出力] [辻の数=2]
//   bot human・無敵（流れと画を見るため）。辻の札は 1 枚目を取る（?endpick=0）。各辻の前 2 秒と後 4 秒を 0.1 秒ごとに撮る。記録：R.tsuji の並び（辻の前後）・rebuild の ms・R.endWorld.log（戦いごとに引いた区間の部品と型）
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots', 'tsuji')), N = +(process.argv[3] || 2);
fs.mkdirSync(OUT, { recursive: true });
const sheet = (files, out, label) => { const py = `import sys,json\nfrom PIL import Image,ImageDraw\nfs=json.loads(sys.argv[1]);cols=10;w=160;ims=[Image.open(f).convert('RGB') for f in fs]\nh=int(ims[0].height*w/ims[0].width);rows=(len(ims)+cols-1)//cols\nS=Image.new('RGB',(w*cols,h*rows+26),(20,22,30));d=ImageDraw.Draw(S);d.text((8,6),${JSON.stringify(label)},fill=(255,255,255))\nfor i,im in enumerate(ims):\n  S.paste(im.resize((w,h)),((i%cols)*w,26+(i//cols)*h));d.text(((i%cols)*w+4,28+(i//cols)*h),open(fs[i]+'.t').read(),fill=(255,255,80))\nS.save(sys.argv[2],quality=80)`;
  cp.execFileSync('python3', ['-c', py, JSON.stringify(files), out]); files.forEach((f) => { fs.unlinkSync(f); fs.unlinkSync(f + '.t'); }); };
(async () => { const b = await launch(), log = { tsuji: [] };
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&tsuji=1&tworld=1&autostart&bot=human&seed=7&q=high&god=1&es=42&endpick=0&endpickms=1500&tsujitypes=beat,wind');
  const st = () => p.evaluate(() => { const R = window.RIDE, S = R.combat.sim(), T = R.tsuji, z = R.roll ? R.roll.z : 0, pz = T && T.partAtZ ? T.partAtZ(z) : {}; return { ei: S ? S.ei : -1, set: S && R.combat.FIGHTS[S.ei] ? R.combat.FIGHTS[S.ei].set : -1, mode: S && S.mode, ui: R.end.ui ? R.end.ui.kind : '', tsuji: R.end.run.tsuji, z: +z.toFixed(0), sec: pz.k, part: pz.part, manual: T && T.manual }; });
  const seqNow = () => p.evaluate(() => { const T = window.RIDE.tsuji; return T && T.partAt ? Array.from({ length: 20 }, (_, k) => T.partAt(k)).join(' ') : ''; });
  const tick = (n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
  const snap = async (key, i, s) => { const f = path.join(OUT, `_${key}_${String(i).padStart(3, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 76 }); fs.writeFileSync(f + '.t', `${s.part || '?'} k${s.sec} g${s.set}`); return f; };
  log.seq0 = await seqNow();
  for (let t = 1; t <= N; t++) { let s, guard = 0;
    while (guard++ < 4000) { await tick(30, guard % 4 === 0); s = await st(); if (s.set >= 5 * t - 1 && (s.mode === 'broken' || s.mode === 'falling' || s.mode === 'victory')) break; }
    const fl = []; for (let i = 0; i < 400; i++) { await tick(6, i % 1 === 0); s = await st(); if (s.ui === 'tsuji') break; if (i >= 0) { fl.push(await snap('b' + t, i, s)); if (fl.length > 20) { const x = fl.shift(); fs.unlinkSync(x); fs.unlinkSync(x + '.t'); } } }   // 札が出るまで進め、札の前の 2 秒（20 コマ）を残す
    await p.waitForTimeout(500);
    const card = await snap('c' + t, 0, await st()); fl.push(card);
    await p.waitForTimeout(900); const seqAfter = await seqNow();
    for (let i = 0; i < 40; i++) { await tick(6, true); s = await st(); fl.push(await snap('a' + t, i, s)); }
    const w = await p.evaluate(() => ({ calls: window.RIDE.endWorld.calls, ms: (window.RIDE.tsuji.rebuildMs || []).slice(), plan: window.RIDE.endWorld.PLAN.parts.join(''), log: (window.RIDE.endWorld.log || []).slice(-8) }));
    log.tsuji.push({ t, seqAfter, calls: w.calls, rebuildMs: w.ms, plan: w.plan, fights: w.log });
    sheet(fl, path.join(OUT, `tw_tsuji${t}.jpg`), `tsuji ${t}: before (0.1s) -> card -> after 4s. label = part@hero, section k, set g`); }
  log.errs = errs.slice(0, 10); fs.writeFileSync(path.join(OUT, 'tw_log.json'), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1).slice(0, 4000)); await b.close(); })();
