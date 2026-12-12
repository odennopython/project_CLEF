// 0.1 秒刻みの画の帯（CM、docs/155 §11）：きっかけ（kill＝とどめの寄せの始め、spin:<技>＝その技の始め）から 0.1 秒ごとに 24 枚撮り、6×4 に並べて 1 枚にする。
//   node tools/cam_strip.js <stage|dojo> <きっかけ> <出力.jpg> [種=7] [何回目=1]   環境変数 Q（問いの足し。例 Q=killrot=old&off=face で前）
//   開き方は qa_regress F1 と同じ（技の解放あり・無敵・bot human）。dojo:<技> は ?dojo=<技>&dm=watch（修練の見る、既定 issen）。
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
(async () => { const [stg, trig, out, seed = '7', nth = '1'] = process.argv.slice(2); const b = await Q.launch();
  const q = (stg.startsWith('dojo') ? `stage=1&skills=all&dojo=${stg.split(':')[1] || 'issen'}&dm=watch&autostart=1&seed=${seed}&q=high` : `stage=${stg}&autostart&seed=${seed}&q=high&ready=all&god=1`) + (process.env.Q ? '&' + process.env.Q : '');
  const r = await Q.openQA(b, q, stg.startsWith('dojo') ? {} : { init: Q.seed(ALL, Q.META()) }), p = r.p; await Q.wait(p, 600); if (!stg.startsWith('dojo')) await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
  await p.evaluate(() => { window.__st = { n: 0, prevKill: false, prevPa: null }; });
  let hit = false; for (let it = 0; it < 1800 && !hit; it++) hit = await p.evaluate(([trig, nth]) => { const L = window.__slice, C = L.cam, W = window.__st; for (let i = 0; i < 3; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (!S) continue;
      const kill = !!(C.cine && C.cine.f0), spin = trig.startsWith('spin:') && S.pa && S.pa.kind === trig.slice(5) && S.pa !== W.prevPa; if (trig.startsWith('spin:') && S.pa) W.prevPa = S.pa;
      if ((trig === 'kill' && kill && !W.prevKill) || spin) { W.n++; if (W.n >= nth) return true; } W.prevKill = kill; } return false; }, [trig, +nth]);
  if (!hit) { console.log(JSON.stringify({ ok: false })); await b.close(); return; }
  const dir = fs.mkdtempSync('/tmp/strip_'), files = [];
  for (let k = 0; k < 24; k++) { if (k) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i === 5); } }); else await p.evaluate(() => window.__slice.tick(0, true));
    const f = path.join(dir, `f${String(k).padStart(2, '0')}.png`); await (p.shellPage || p).screenshot({ path: f }); files.push(f);
    if (process.env.INFO) console.log(k, JSON.stringify(await p.evaluate(() => { const L = window.__slice, C = L.cam, S = L.R.combat.sim(); return { mode: S && S.mode, cine: C.cine ? { idx: C.cine.idx, t: +C.cine.t.toFixed(2), f0: !!C.cine.f0, hold: C.cine.hold || 0, durs: C.cine.shots.map((x) => +x.dur.toFixed(2)), free: !!C.cine.free } : null, gl: C.gl ? (C.gl.orbit ? 'orbit' : 'gl') : '', cp: [+L.camera.position.x.toFixed(1), +L.camera.position.y.toFixed(1), +L.camera.position.z.toFixed(1)], hp: S ? [+S.p.x.toFixed(1), +S.p.z.toFixed(1)] : null, ne: S ? S.foes ? S.foes.length : 0 : 0, cut: C.stat.killCut || 0, face: !!C.faceOn, yaw: S ? +(S.camYaw * 57.3).toFixed(0) : 0, fw: +(C.fw || 0).toFixed(2), sw: +(C.sideW || 0).toFixed(2), ls: [+C.lx.toFixed(1), +C.ly.toFixed(1), +C.lz.toFixed(1)] }; }))); }
  execFileSync('python3', ['-c', `import sys\nfrom PIL import Image, ImageDraw\nfs=sys.argv[2:];w,h=195,422;W=Image.new('RGB',(6*w,4*h))\nfor i,f in enumerate(fs):\n  im=Image.open(f).convert('RGB').resize((w,h));d=ImageDraw.Draw(im);d.rectangle([0,0,40,16],fill=(0,0,0));d.text((3,2),'%.1f'%(i*0.1),fill=(255,255,255));W.paste(im,((i%6)*w,(i//6)*h))\nW.save(sys.argv[1],quality=82)`, out, ...files]);
  console.log(JSON.stringify({ ok: true, out })); await b.close(); })();
