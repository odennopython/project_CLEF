// eb_wfit.js（docs/140 §18、担当 EB）：待ち手がカメラの直前を塞ぐコマの割合。遊びの画（390×844）で頭から通し、0.1 秒ごとに待ち手の体の箱（得物込み、今の姿の Box3）を画へ映して数える。
//   決まり（統括 2026-12-11）：箱がカメラから 4.5m 以上・画の外・画の内（左右の縁の内、下の端から 15% より上）のどれかなら可。待ち手が主人公と番を結ぶ線から 1.0m 内（線の間）も不可と数える。
//   node tools/eb_wfit.js <stage> <組,組,…（URL の set）> [組ごとの秒=40] [Q 追加（例 wfit=0）] [名前]   組の頭から始め、組を出たら次の組へ   出力：shots/wfit/<名前>.json と最悪のコマ <名前>.png
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const st = +process.argv[2], SETS = String(process.argv[3]).split(',').map(Number), T = +(process.argv[4] || 40), q = process.argv[5] || '', name = process.argv[6] || `s${st}${q ? '_' + q.replace(/[=&]/g, '') : ''}`;
  const OUT = path.join(__dirname, '..', 'shots', 'wfit'); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(); let n = 0, nG = 0, errN = 0, pw = 0, pbad = 0, pbtw = 0, cw = 0, cbad = 0, pworst = { s: -1 }, nw = 0, bad = 0, badBetween = 0, worst = { s: -1 }, minD = 99;
  for (const set of SETS) { const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${process.env.SEED || 7}&q=low&fresh&noteach&stage=${st}&set=${set}&ready=all${q ? '&' + q : ''}`); let set0 = null;
  for (let k = 0; k < T * 10; k++) {
    const r = await p.evaluate(() => { const L = window.__slice, TH = L.THREE; for (let i = 0; i < 6; i++) L.tick(1 / 60, i === 5); const S = L.R.combat.sim(); if (S.done) return { done: 1 }; const setNow = (L.R.combat.FT || L.R.combat.FIGHTS || [])[S.ei]; const sN = setNow ? setNow.set : S.ei;
      const ws = S.waiters ? S.waiters() : [], cam = L.camera, cp = cam.getWorldPosition(new TH.Vector3()); cam.updateMatrixWorld();
      const P = S.p, E = S.e, out = [];
      for (const w of ws) { const c = L.R.char && L.R.char.charOf ? L.R.char.charOf(w.ei) : null; if (!c || !c.root || !c.root.visible) continue; c.root.updateMatrixWorld(true);
        const bx = new TH.Box3().setFromObject(c.root); if (!isFinite(bx.min.x)) continue; const d = Math.sqrt(bx.distanceToPoint(cp) ** 2);
        let front = 0, behind = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9, vis = false; const lerp = (a, b, t) => a + (b - a) * t;   // 箱の中の 5×5×5 の点：前に有る点を画へ映す。どれか 1 点でも画に入れば「見える」
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) for (let l = 0; l < 5; l++) { const v = new TH.Vector3(lerp(bx.min.x, bx.max.x, i / 4), lerp(bx.min.y, bx.max.y, j / 4), lerp(bx.min.z, bx.max.z, l / 4)).applyMatrix4(cam.matrixWorldInverse); if (v.z > -0.05) { behind++; continue; } front++; v.applyMatrix4(cam.projectionMatrix); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); if (Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1) vis = true; }
        const out_ = !vis, inside = !behind && front && x0 >= -1 && x1 <= 1 && y0 >= -0.7 && y1 <= 1;
        let btw = false; { const ax = E.x - P.x, az = E.z - P.z, L2 = ax * ax + az * az; if (L2 > 0.01) { const t = ((w.x - P.x) * ax + (w.z - P.z) * az) / L2; btw = t > 0 && t < 1 && Math.hypot(P.x + ax * t - w.x, P.z + az * t - w.z) < 1.0; } }
        const cov = vis && front ? Math.max(0, Math.min(1, x1) - Math.max(-1, x0)) * Math.max(0, Math.min(1, y1) - Math.max(-1, y0)) / 4 : (behind && front ? 1 : 0);
        out.push({ ph: w.ph, tw: !!w.tw, arr: !!(S.G && S.G.arr), fit: S.fitOK ? S.fitOK(w, w.x, w.z) : null, ei: w.ei, d: +d.toFixed(2), ok: d >= 4.5 || out_ || inside, btw, cov: +cov.toFixed(3), vis }); }
      return { gt: S.gt, mode: S.mode, ws: out, set: sN, G: !!S.G, cine: !!(L.cam && (L.cam.cine || (L.cam.sh && L.cam.sh.k))) }; });
    if (r.done) break; if (set0 === null) set0 = r.set; if (r.set !== set0 && !r.G) break; n++; if (r.G) nG++; if (!r.ws.length) continue; nw++;
    const bw = r.ws.filter((w) => !w.ok), bb = r.ws.filter((w) => w.btw); if (process.env.DBG && bb.length) console.log("BTW", r.gt.toFixed(2), r.mode, r.cine ? "C" : "P", JSON.stringify(bb.map((w) => [w.ph, w.tw ? "tw" : "", w.arr ? "arr" : "", "fit" + w.fit]))); if (process.env.DBG && bw.length) console.log(r.gt.toFixed(2), r.mode, r.cine ? 'C' : 'P', JSON.stringify(bw.map((w) => [w.ph, w.tw ? 'tw' : '', w.arr ? 'arr' : '', 'fit' + w.fit, w.d, w.cov, w.btw ? 'btw' : '']))); if (bw.length) bad++; if (bb.length) badBetween++; if (r.cine) { cw++; if (bw.length) cbad++; } else { pw++; if (bw.length) pbad++; if (bb.length) pbtw++; }
    for (const w of r.ws) if (w.vis) minD = Math.min(minD, w.d);
    const s = Math.max(0, ...bw.map((w) => w.cov)); if (!r.cine && bw.length && s > pworst.s) { pworst = { s, set, gt: r.gt, mode: r.mode, w: bw }; await p.screenshot({ path: path.join(OUT, name + '_play.png') }); } if (bw.length && s > worst.s) { worst = { s, set, gt: r.gt, mode: r.mode, w: bw }; await p.screenshot({ path: path.join(OUT, name + '.png') }); } }
  errN += errs.length; await p.close(); }
  const res = { stage: st, q, sets: SETS, frames: n, group: nG, withW: nw, bad, badPct: +(100 * bad / Math.max(1, nw)).toFixed(1), between: badBetween, betweenPct: +(100 * badBetween / Math.max(1, nw)).toFixed(1), minDvis: +minD.toFixed(2), play: { frames: pw, badPct: +(100 * pbad / Math.max(1, pw)).toFixed(1), betweenPct: +(100 * pbtw / Math.max(1, pw)).toFixed(1), worst: pworst }, close: { frames: cw, badPct: +(100 * cbad / Math.max(1, cw)).toFixed(1) }, worst, errs: errN };
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close(); })();
