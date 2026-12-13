// 道中の窓（docs/154 §15）：S1〜S5 を ?dev・bot human・無敵で通し、戦いの間ではない走りの窓を各 3 つ（出だし・段差や坂のある所・後半）、0.1 秒おき 30 コマで撮る。
// コマごとに：型・カメラの跳び（主人公の動きを引いた 0.1 秒の動きが 1.5m 超）・向きの急な変わり（前のコマとの内積 0.8 未満）・主人公が画の外・宙（板が宙）を記録。
// STAGES=1,2,3,4,5 node tools/qa_roadwin.js → shots/qa/roadwin/strip_s{N}_{窓}.jpg と roadwin.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(__dirname, '..', 'shots/qa/roadwin'), ALL = [1, 2, 3, 4, 5, 6, 7]; fs.mkdirSync(OUT, { recursive: true });
const FIGHT = /stalk|approach|attack|staggered|retreat|open|broken|falling|turn|swap|arrive|intro/;
(async () => { const b = await Q.launch(), out = {};
  for (const n of (process.env.STAGES || '1,2,3,4,5').split(',')) { const o = { wins: {}, flags: [], modes: {} };
    const r = await Q.openQA(b, `stage=${n}&dev&autostart&seed=${process.env.SEED || 7}&q=low&god=1`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
    if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
    await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
    const st = () => p.evaluate(() => { const L = window.__slice, Tz = L.THREE, S = L.R.combat.sim(), cam = L.camera, T = L.R.terrain; cam.updateMatrixWorld(true);
      const hw = L.hero.root.getWorldPosition(new Tz.Vector3()), q = hw.clone().project(cam), c = cam.getWorldPosition(new Tz.Vector3()), d = cam.getWorldDirection(new Tz.Vector3());
      const z = T && T.on && T.rideZ != null ? T.rideZ : null;
      return { mode: S ? S.mode || '-' : '-', ph: L.R.state.phase, cine: !!(L.cam && L.cam.cine), h: [hw.x, hw.y, hw.z], c: [c.x, c.y, c.z], d: [d.x, d.y, d.z], sx: +(q.x * .5 + .5).toFixed(2), sy: +(.5 - q.y * .5).toFixed(2),
        air: !!(T && T.body && T.body.air), slope: z != null && T.slope ? +T.slope(z).toFixed(3) : 0 }; });
    const win = async (tag) => { const fr = [], meta = []; let prev = null;
      for (let k = 0; k < 30; k++) { await Q.tick(p, 6, true); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
        const s = await st(), f = path.join(OUT, `s${n}_${tag}_${String(k).padStart(2, '0')}.png`); await (p.shellPage || p).screenshot({ path: f }); fr.push(f); const fl = [];
        if (s.sx < 0 || s.sx > 1 || s.sy > 1.02 || s.sy < 0) fl.push('画の外');
        if (prev) { const dc = Math.hypot(...[0, 1, 2].map((i) => (s.c[i] - prev.c[i]) - (s.h[i] - prev.h[i]))), dot = s.d[0] * prev.d[0] + s.d[1] * prev.d[1] + s.d[2] * prev.d[2];
          if (dc > 1.5) fl.push('跳び ' + dc.toFixed(1) + 'm'); if (dot < 0.8) fl.push('向き ' + dot.toFixed(2)); }
        if (s.d[2] > 0) fl.push('逆向き');
        meta.push(`${k}:${s.mode}${s.cine ? '/寄' : ''}${s.air ? '/宙' : ''} sl${s.slope} x${s.sx} y${s.sy}${fl.length ? ' ' + fl.join(',') : ''}`); if (fl.length) o.flags.push(`${tag}#${k} ${s.mode} ${fl.join(',')}`); prev = s; }
      o.wins[tag] = meta; cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `strip_s${n}_${tag}.jpg`), ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: '10' }) }); };
    await win('start');
    let g = 0, done = false, vAt = -1, nv = 0, got = { terr: false, late: false }, lastS = null; const total = +(process.env.MAXS || 600);
    while (g < total && !done) { await Q.tick(p, 30, false); g += 0.5; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
      const s = await st(); o.modes[s.mode] = (o.modes[s.mode] || 0) + 1; if (s.ph === 'clear') { done = true; break; }
      const road = !FIGHT.test(s.mode) && !s.cine; if (s.mode === 'victory' && (!lastS || lastS.mode !== 'victory')) { vAt = g; nv++; }
      const terr = s.air || Math.abs(s.slope) > 0.06 || (lastS && Math.abs(s.slope - lastS.slope) > 0.03);
      if (road && !got.terr && terr && g > 8) { got.terr = true; await win('terr' + Math.round(g)); g += 3; }
      else if (road && !got.late && nv >= 4 && vAt > 0 && g - vAt >= 1 && g > total * 0 + 60) { got.late = true; await win('late' + Math.round(g)); g += 3; }
      lastS = s; }
    if (!got.terr) o.noTerr = true;
    o.gameSec = g; o.cleared = done; o.errs = r.errs.slice(0, 5); out['S' + n] = o; console.log('S' + n, JSON.stringify({ g, done, wins: Object.keys(o.wins), flags: o.flags.slice(0, 30), modes: o.modes, errs: o.errs }));
    await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'roadwin_' + (process.env.STAGES || 'all').replace(/,/g, '') + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
