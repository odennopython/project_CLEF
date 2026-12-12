// 修練（docs/118・docs/147）の見回り：技を 1 つ、見る／試すで開き、決めた秒だけ進めて、出来事・場の形・主人公の向きを記録し、コマを撮る。
//   node tools/dj_probe.js <技> [watch|try] [秒=16] [撮る間隔の秒=0.5] [出す所]   環境変数 Q＝足す query
//   主人公の向き：腰の骨の前（+z）と、木人・カメラへの向きの内積（xz）。toFoe が 1 に近い＝木人を向く。toCam が正＝カメラ側（前）を向く
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const [id = 'issen', dm = 'watch', SEC0 = '16', EVERY0 = '0.5', OUT0] = process.argv.slice(2), SEC = +SEC0, EVERY = +EVERY0;
const OUT = OUT0 || path.join(process.env.SC || '/tmp', 'dj'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=${dm}&autostart=1&seed=7&q=high&skills=all` + (process.env.Q ? '&' + process.env.Q : ''));
  const rows = [], files = []; let lastEv = 0, t = 0, nextShot = 0;
  const N = Math.round(EVERY * 60);
  while (t < SEC) {
    const r = await p.evaluate(([lastEv, N]) => { const L = window.__slice, T = L.THREE, C = L.R.combat, o = [];
      for (let i = 0; i < N; i++) { L.tick(1 / 60, i === N - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; o.push(e.type + (e.why ? ':' + e.why : '')); } } }
      const S = C.sim(), h = L.hero, hips = h.vrm && h.vrm.humanoid ? h.vrm.humanoid.getNormalizedBoneNode('hips') : null, src = hips || h.root;
      const q = src.getWorldQuaternion(new T.Quaternion()), f = new T.Vector3(0, 0, 1).applyQuaternion(q); f.y = 0; f.normalize();
      const hp = h.root.getWorldPosition(new T.Vector3()), ep = L.enemy && L.enemy.root ? L.enemy.root.getWorldPosition(new T.Vector3()) : hp.clone(), cp = L.camera.getWorldPosition(new T.Vector3());
      const te = ep.clone().sub(hp); te.y = 0; te.normalize(); const tc = cp.clone().sub(hp); tc.y = 0; tc.normalize();
      return { o, lastEv, mode: S && S.mode, B: S && Math.round(S.e.B), d: S && +S.dirPE().d.toFixed(2), toFoe: +f.dot(te).toFixed(2), toCam: +f.dot(tc).toFixed(2), phase: L.R.state.phase, say: (document.querySelector('#kzDojo .dj-say.on') || {}).textContent || '', fg: !!document.querySelector('#kzDojo .dj-fg.on'), pe: S && [+S.p.x.toFixed(1), +S.p.z.toFixed(1), +S.e.x.toFixed(1), +S.e.z.toFixed(1)], marks: document.querySelectorAll('#kzDojo .dj-marks i.on').length, cue: !!document.querySelector('#kzDojo .dj-cue.on'), hold: S && S.hold ? S.hold.kind : '' }; }, [lastEv, N]);
    lastEv = r.lastEv; t += EVERY; r.t = +t.toFixed(2); rows.push(r); console.log(JSON.stringify(r));
    if (t >= nextShot) { const f = path.join(OUT, `_p_${id}_${dm}_${files.length}.png`); await p.screenshot({ path: f }); files.push([f, r]); nextShot = t + (+process.env.SHOT || EVERY); }
  }
  fs.writeFileSync(path.join(OUT, `probe_${id}_${dm}.json`), JSON.stringify({ rows, errs }, null, 0));
  if (files.length) { const sheet = path.join(OUT, `probe_${id}_${dm}.png`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet, ...files.map((x) => x[0])], { env: Object.assign({}, process.env, { COLS: String(Math.min(8, files.length)), H: '420' }) }); if (!process.env.KEEP) for (const [f] of files) fs.unlinkSync(f); }
  console.log('errs', JSON.stringify(errs.slice(0, 6))); await b.close(); })();
