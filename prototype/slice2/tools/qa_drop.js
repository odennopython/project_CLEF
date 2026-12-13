// S6 の主の第二形（drop2）と見下ろし（cam.dropLook）を 0.05 秒おきに撮る（docs/154 §14）。node tools/qa_drop.js
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/drop'), ALL = [1,2,3,4,5,6,7];
fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch(); const extra = process.env.Q || '';
  const r = await Q.openQA(b, 'stage=6&set=boss&seed=' + (process.env.SEED || 7) + '&q=low&ready=all&god=1' + extra, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 800);
  await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); });
  const st = () => p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(), M = S && S.M, T = L.R.terrain, G = T && T.gateZ ? T.gateZ('boss2') : null, cam = L.camera, Tz = L.THREE;
    const q = L.hero.root.getWorldPosition(new Tz.Vector3()).project(cam);
    return { gt: S && +S.gt.toFixed(2), ph: S && S.phase, mode: S && S.mode, M: M ? M.type + ':' + (M.st || '-') : null, cine: !!L.cam.cine, terr: !!(T && T.on), G: G && { z: +G.z.toFixed(1), run: G.run }, rideZ: T && T.rideZ != null ? +T.rideZ.toFixed(1) : null, pz: +S.p.z.toFixed(1), air: !!(T && T.body && T.body.air), hx: +(q.x*.5+.5).toFixed(2), hy: +(.5-q.y*.5).toFixed(2), B: S.e && +(S.e.B||0).toFixed(2) }; });
  let last = '', log = [], fr = [], g = 0, shooting = 0;
  while (g < 150) { await Q.tick(p, 3, shooting > 0); g += 0.05; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
    const s = await st(); const key = s.ph + '|' + s.M + '|' + s.cine + '|' + s.mode; if (key !== last) { last = key; log.push(g.toFixed(2) + ' ' + JSON.stringify(s)); console.log(g.toFixed(2), JSON.stringify(s)); }
    if (s.M && /leap|wait|land/.test(s.M) && !shooting && fr.length === 0) shooting = 1;
    if (shooting && fr.length < 72) { const f = path.join(OUT, 'f' + String(fr.length).padStart(2, '0') + '.png'); await (p.shellPage || p).screenshot({ path: f }); fr.push(f); }
    if (s.M && /done/.test(s.M) && shooting) shooting = 0;
    if (/victory|defeat/.test(s.mode)) break; }
  if (fr.length) require('child_process').execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'strip_drop' + (process.env.TAG || '') + '_' + (process.env.SEED || 7) + '.jpg'), ...fr.slice(0, 48)], { env: Object.assign({}, process.env, { H: '300', COLS: '12' }) });
  console.log('frames', fr.length, 'errs', r.errs.slice(0, 3)); await b.close(); })();
