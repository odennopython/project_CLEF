// カメラの高さの通し（CM、docs/149）：ステージを autostart から bot で通し、毎コマ（1/60 秒）主人公の画面上の足と頭の y・カメラの高さ・見下ろしの角と、
//   その時の出来事（模擬の mode・技 pa・寄せの画・滑り・迎えの画・地形の宙と着地・段/坂・速さの段・風乗り・とどめ・負けからの戻り）を書き出す。
//   node tools/cam_band.js [stage=1] [seed=7] [out.json]   環境変数 LIMIT（ゲーム秒の上限、既定 900）、KZ_SHELL=1 で殻を通す、Q で問いを足す
//   SHOTS＝撮る実時間の秒の並び（カンマ）、SHOTDIR＝置き場、SHOTONLY＝撮り終えたら止める。
//   描画は DRAW コマに 1 回（既定 30。カメラは描かないコマでも毎コマ動く）。予算の門は qa_stage.js（8 コマに 1 回）で別に測る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const stage = process.argv[2] || '1', seed = process.argv[3] || '7', LIMIT = +(process.env.LIMIT || 900), DRAW = +(process.env.DRAW || 30);
  const out = process.argv[4] || path.join(process.env.CB_OUT || '/tmp', `cb_s${stage}${process.env.KZ_SHELL === '1' ? '_shell' : ''}.json`);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&fresh&stage=${stage}${process.env.Q ? '&' + process.env.Q : ''}`);
  p.on('crash', () => errs.push('CRASH'));
  await p.evaluate(() => { const L = window.__slice, R = L.R; const W = window.__cb = { ev: [], set: -1, boss: 0 };
    const em = R.bus.emit.bind(R.bus); R.bus.emit = (k, d) => { if (!/^(load|wind|kakera|meta:|sword:|sk:|player:timing)/.test(k)) W.ev.push([+(R.time.real || 0).toFixed(3), k, d && typeof d === 'object' ? Object.keys(d).filter((q) => ['number', 'string', 'boolean'].includes(typeof d[q])).slice(0, 8).map((q) => q + '=' + d[q]).join(' ').slice(0, 120) : d]); if (k === 'duel:start' && d) { W.set = d.set; } return em(k, d); }; });
  const shots = (process.env.SHOTS || '').split(',').filter(Boolean).map(Number).sort((a, b) => a - b), SHOTDIR = process.env.SHOTDIR || '/tmp'; let t = 0, end = null, calls = 0, tris = 0; const rows = [], evs = [];
  while (t < LIMIT) {
    const r = await p.evaluate(([DR, NS]) => { const L = window.__slice, R = L.R, C = R.combat, W = window.__cb, cam = L.camera, CM = L.cam, TR = R.terrain, V = cam.position.constructor, rows = [];
      let shot = false, nt = 0; for (let i = 0; i < DR && !shot; i++) { nt++; const want = NS != null && (R.time.real || 0) + 1 / 60 >= NS; L.tick(1 / 60, want || i === DR - 1); if (want) shot = true; const S = C.sim(), h = L.hero;
        if (!h || !h.root) continue; const pr = (v) => { const q = v.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5, q.z]; };
        const rp = h.root.getWorldPosition(new V()), hp = h.head(new V()).add(new V(0, 0.15, 0)), f = pr(rp), hd = pr(hp), fw = new V(); cam.getWorldDirection(fw);
        let tr = null; if (TR && TR.on && TR.body) { const B = TR.body; tr = [+TR.ref.toFixed(2), B.air ? 1 : 0, +B.land.toFixed(2), +(TR.rel(rp.z - 22) || 0).toFixed(2), CM.trn ? +(CM.trn.lag - TR.ref).toFixed(2) : 0, +(TR.slope(-rp.z) || 0).toFixed(3)]; }
        const st = R.state || {};
        rows.push([+(R.time.real || 0).toFixed(3), W.set, S ? S.mode : '', st.phase || '', +f[1].toFixed(4), +hd[1].toFixed(4), +f[0].toFixed(3), +(cam.position.y - rp.y).toFixed(3), +(Math.asin(-fw.y) * 57.2958).toFixed(2), +cam.fov.toFixed(1),
          CM.cine ? (CM.cine.close ? 'close' : CM.cine.ride ? 'ride' : 'cine') : '', CM.gl ? (CM.gl.orbit ? 'orbit' : 'gl') : '', CM.arr ? 1 : 0, S && S.pa ? S.pa.kind : '', tr, +(st.tierSpd || 1).toFixed(2), +(CM.spdT || 0).toFixed(2), +(CM.fz || 0).toFixed(2), CM.md && CM.md.rest ? 1 : 0, S && S.E && S.E.yumi ? 1 : 0, +rp.y.toFixed(2), S && S.e ? +(S.e.hy || 0).toFixed(2) : 0, +(CM.win || 0).toFixed(2), +(CM.swing || 0).toFixed(2), +(CM.slowIn || 0).toFixed(2), +(CM.ten || 0).toFixed(2), S && S.G ? 1 : 0, [CM.px, CM.py, CM.pz, CM.lx, CM.ly, CM.lz].map((x) => +(+x).toPrecision(5)), [cam.position.x, cam.position.y, cam.position.z].map((x) => +(+x).toPrecision(5)), S ? [S.p.x, S.p.z, S.e.x, S.e.z].map((x) => +(+x).toPrecision(4)) : null, [CM.kx, CM.kz, CM.sh.dx, CM.sh.dy, CM.sh.dz, CM.ext, CM.armK, CM.armX, CM.yawFix].map((x) => +(+x).toPrecision(3))]); }
      const ui = R.state.phase, el = document.querySelector('#ui .res'); if (ui === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go();
      const ev = W.ev.splice(0); if (CM.stat.divAt && CM.stat.divAt.length > (W.dv || 0)) { for (const x of CM.stat.divAt.slice(W.dv || 0)) ev.push([x.t, 'cam:diverge', JSON.stringify(x)]); W.dv = CM.stat.divAt.length; } return { rows, ev, shot, nt, segBig: window.__segBig || 0, camMax: Math.max(Math.abs(cam.position.x), Math.abs(cam.position.y), Math.abs(cam.position.z)), rt: R.time.real, info: L.info, phase: ui, err: (document.getElementById('err') || {}).textContent || '' }; }, [DRAW, shots[0] != null ? shots[0] : null]);
    t += r.nt / 60;
    if (r.shot) { const at = shots.shift(); await p.screenshot({ path: path.join(SHOTDIR, `s${stage}${process.env.KZ_SHELL === '1' ? 'k' : ''}_${at.toFixed(2)}.png`) }).catch((e) => console.error('shot', e.message.split('\n')[0])); if (!shots.length && process.env.SHOTONLY) break; } rows.push(...r.rows); evs.push(...r.ev);
    if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); }
    if (r.err && !errs.includes('ERRBOX ' + r.err.slice(0, 200))) errs.push('ERRBOX ' + r.err.slice(0, 200));
    if (r.phase === 'clear') { end = +t.toFixed(1); break; }
    if (process.env.PROG && Math.floor(t / 60) !== Math.floor((t - r.nt / 60) / 60)) console.error('t', Math.round(t), 'rt', r.rt && r.rt.toFixed(1), 'set', r.rows.length ? r.rows[r.rows.length - 1][1] : '-', 'segBig', r.segBig, 'camMax', r.camMax);
  }
  const K = ['t', 'set', 'mode', 'phase', 'fy', 'hy', 'fx', 'camY', 'pitch', 'fov', 'cine', 'gl', 'arr', 'pa', 'tr', 'tier', 'spdT', 'fz', 'rest', 'yumi', 'heroY', 'eHy', 'win', 'swing', 'slowIn', 'ten', 'G', 'C', 'camW', 'sp', 'misc'];
  fs.writeFileSync(out, JSON.stringify({ stage, seed, shell: process.env.KZ_SHELL === '1', q: process.env.Q || '', end, calls, tris, errs, K, rows, evs }));
  console.log(JSON.stringify({ stage, shell: process.env.KZ_SHELL === '1', end, frames: rows.length, calls, tris, errs: errs.slice(0, 6), out })); await b.close(); })();
