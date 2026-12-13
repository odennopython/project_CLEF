// 相手の見た目が入れ替わっていないか（docs/154 §18、PF の既定化：imgc＝埋めた絵の使い回し、vw）：同じステージを 既定 と ?imgc=0&vw=0（前）で通し、
// 相手が入るたび（型 intro の 0.3 秒後）に画を撮り、場に居る相手ごとに「材質の名 → 絵の指紋（8×8 に縮めた画素の和）」を集める。既定と前で、同じ相手の同じ材質の指紋が違えば入れ替わり。
// STAGES=1,..7 MAXS=180 node tools/qa_foelook.js → shots/qa/foelook/s{N}_{def|old}_{k}.png・foelook_{STAGES}.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/foelook'); fs.mkdirSync(OUT, { recursive: true });
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } }), MAXS = +(process.env.MAXS || 180), MAXI = +(process.env.MAXI || 12);
(async () => { const b = await Q.launch(), out = {};
  for (const n of (process.env.STAGES || '1').split(',')) { out['S' + n] = {};
    for (const [tag, extra] of [['def', ''], ['old', '&imgc=0&vw=0']]) { const o = { intros: [], errs: [] };
      const r = await Q.openQA(b, `stage=${n}&dev&autostart&seed=7&q=low&god=1${extra}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
      if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
      await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
      const looks = () => p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(), cv = document.createElement('canvas'); cv.width = cv.height = 8; const cx = cv.getContext('2d', { willReadFrequently: true });
        const fp = (img) => { try { if (!img) return 'none'; cx.clearRect(0, 0, 8, 8); cx.drawImage(img, 0, 0, 8, 8); const d = cx.getImageData(0, 0, 8, 8).data; let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0; return (img.width || 0) + 'x' + (img.height || 0) + ':' + h.toString(16); } catch (e) { return 'err'; } };
        const seen = new Set(), res = [];
        for (const [k, c] of [['enemy', L.enemy], ...Object.entries(L.enemies || {})]) { if (!c || !c.root || seen.has(c)) continue; seen.add(c); let vis = false; const m = {};
          c.root.traverse((x) => { if (!x.isMesh) return; if (x.visible) vis = true; for (const mt of [].concat(x.material || [])) { if (!mt) continue; for (const slot of ['map', 'emissiveMap', 'shadeMultiplyTexture']) { const t = mt[slot] || (mt.uniforms && mt.uniforms[slot] && mt.uniforms[slot].value); if (t && t.image) m[(mt.name || '?') + '.' + slot] = fp(t.image); } } });
          if (!vis || !c.root.visible) continue; res.push({ k, name: c.name || c.id || (c.vrm && c.vrm.meta && (c.vrm.meta.name || c.vrm.meta.title)) || '', role: c.role || c.kind || '', m }); }
        return { ei: S ? S.ei : -1, mode: S && S.mode, ph: L.R.state.phase, foes: res, img: window.__kzImg ? { hit: window.__kzImg.hit, miss: window.__kzImg.miss } : null }; });
      let g = 0, lastEi = null, introAt = -1;
      while (g < MAXS && o.intros.length < MAXI) { await Q.tick(p, 6, false); g += 0.1; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
        if (Math.round(g * 10) % 5 !== 0 && introAt < 0) continue;
        const s = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { ei: S ? S.ei : -1, mode: S && S.mode, ph: window.__slice.R.state.phase }; });
        if (s.ph === 'clear' || s.ph === 'over') break;
        if (s.mode === 'intro' && s.ei !== lastEi && introAt < 0) { introAt = g; lastEi = s.ei; }
        if (introAt >= 0 && g - introAt >= 0.3) { introAt = -1; await Q.tick(p, 1, true); const L0 = await looks(), k = o.intros.length, f = path.join(OUT, `s${n}_${tag}_${String(k).padStart(2, '0')}.png`); await p.screenshot({ path: f }); o.intros.push(Object.assign({ g: +g.toFixed(1), shot: path.basename(f) }, L0)); } }
      o.gameSec = +g.toFixed(1); o.errs = r.errs.slice(0, 5); out['S' + n][tag] = o; await p.context().close(); }
    // 突き合わせ：同じ番目の入りで、同じ相手（name）の同じ材質の指紋
    const A = out['S' + n].def.intros, B = out['S' + n].old.intros, diff = [];
    for (let i = 0; i < Math.min(A.length, B.length); i++) { const fa = A[i].foes, fb = B[i].foes;
      for (const x of fa) { const y = fb.find((z) => z.name === x.name && z.k === x.k) || fb.find((z) => z.name === x.name); if (!y) { diff.push(`#${i} ${x.k}:${x.name} 前に居ない`); continue; }
        for (const [mk, v] of Object.entries(x.m)) if (y.m[mk] && y.m[mk] !== v) diff.push(`#${i} ${x.k}:${x.name} ${mk} ${y.m[mk]}→${v}`); } }
    out['S' + n].diff = diff; out['S' + n].nIntro = [A.length, B.length]; out['S' + n].sameOrder = A.map((x) => x.ei).join(',') === B.map((x) => x.ei).join(',');
    console.log('S' + n, JSON.stringify({ nIntro: out['S' + n].nIntro, sameOrder: out['S' + n].sameOrder, diff: diff.slice(0, 10), nDiff: diff.length, foes: A.map((x) => x.foes.map((f) => f.name).join('+')).slice(0, 8), img: A.length ? A[A.length - 1].img : null, errs: [out['S' + n].def.errs, out['S' + n].old.errs] })); }
  fs.writeFileSync(path.join(OUT, 'foelook_' + (process.env.STAGES || '1').replace(/,/g, '') + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
