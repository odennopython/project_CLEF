// qa_bar.js：頭上のバー（docs/102 §6、js/hpbar.js）の通しの確かめ（docs/115）。見た目の判定は統括。ここでは数字だけ。
//   相手の構えのバーが、崩れ切り（S.mode が 'broken' に入る瞬間）の前 1.5 秒に「紅（hot ≥ 0.9）で描かれた」コマがあるか。
//   描いた 2D canvas の帯の中央の画素も読み、紅（236,91,69 付近）かを確かめる。崩れ切りの前の残りが 20% より上から一度に 0 へ飛んだ時（一撃の崩し）は「飛び」と数える（紅の出番が無いのは仕様）。
//   例外・[hpbar] のエラー・描く回数と三角形の上限越えも数える。
//   node tools/qa_bar.js [stage=1] [seed=7] [LIMIT 秒=600]   環境 QA_OUT（結果 JSON の置き場）
const fs = require('fs'), path = require('path');
const { open, launch } = require('./harness');
(async () => {
  const stage = process.argv[2] || '1', seed = process.argv[3] || '7', LIMIT = +(process.argv[4] || 600), OUT = process.env.QA_OUT || path.join(__dirname, '..', 'shots');
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&autostart&bot=human&seed=${seed}&fresh&q=high&noteach&skills=all`);
  const res = await p.evaluate(async (LIMIT) => {
    const L = window.__slice, R = window.RIDE, HB = R.hpbar, cv = () => document.getElementById('hpbar');
    const o = { t: 0, frames: 0, barFrames: 0, foeBarFrames: 0, hotFrames: 0, redPx: 0, redPxMiss: 0, breaks: 0, redBefore: 0, jumped: 0, noBar: 0, misses: [], calls: 0, tris: 0, over: 0, end: null, hb: null, sample: null };
    let hist = [], prevMode = '', i = 0;
    const px = (bar) => { const c = cv(); if (!c) return null; const d = Math.min(2, window.devicePixelRatio || 1); const g = c.getContext('2d'); const a = g.getImageData(Math.round(bar.x * d), Math.round(bar.y * d), 1, 1).data; return [a[0], a[1], a[2], a[3]]; };
    while (o.t < LIMIT) {
      const draw = (i++ % 4) === 0; L.tick(1 / 60, draw); o.t += 1 / 60; o.frames++;
      const S = R.combat.sim(), ph = R.state.phase, md = S ? S.mode : '';
      if (draw) { const inf = L.info; if (inf) { o.calls = Math.max(o.calls, inf.calls); o.tris = Math.max(o.tris, inf.tris); if (inf.calls > 145 || inf.tris > 130000) o.over++; } }
      const foes = draw ? HB.list.filter((x) => x.kind === 'foe' && x.a > 0.5) : [];
      if (draw && HB.list.length) o.barFrames++;
      if (foes.length) o.foeBarFrames++;
      let red = false;   // 紅の帯を読むのは、残りが 2px 以上で画面の内に収まる帯だけ（2px 未満は中央に紅が無いのが描き方どおり）
      for (const f of foes) if (f.hot >= 0.9 && f.d > 0 && Math.round(Math.max(18, f.w) * f.d / 2) >= 2 && f.x - f.w / 2 >= 0 && f.x + f.w / 2 <= innerWidth) { red = true; o.hotFrames++; const c = px(f); if (c && c[0] > 200 && c[1] < 140 && c[2] < 120) { o.redPx++; if (!o.sample) o.sample = { t: +o.t.toFixed(2), bar: f, px: c }; } else { o.redPxMiss++; if ((o.pxMiss = o.pxMiss || []).length < 8) o.pxMiss.push({ t: +o.t.toFixed(2), bar: f, px: c, n: HB.list.length, md }); } }
      hist = hist.filter((h) => o.t - h.t <= 1.5);
      if (md === 'broken' && prevMode !== 'broken') {   // 崩れ切りのコマ自身（帯は空＝0）は前に入れない（入れると一撃の崩しを「飛び」と見分けられない）
        o.breaks++; const any = hist.some((h) => h.red), ds = hist.filter((h) => h.d != null).map((h) => h.d);
        if (any) o.redBefore++; else if (!ds.length) o.noBar++; else if (Math.min(...ds) > 0.2) o.jumped++; else if (o.misses.length < 10) o.misses.push({ t: +o.t.toFixed(2), ei: S.ei, ds: ds.slice(-8) });
      }
      if (draw) hist.push({ t: o.t, red, d: foes.length ? foes[0].d : null });
      prevMode = md;
      if (ph === 'clear') { o.end = ph; break; }
      if (ph === 'over') { const el = document.querySelector('#ui .res'); if (el && el._go && R.time.real - R.ui._resAt > 1.0) { el._go(); o.restarts = (o.restarts || 0) + 1; } }
      if (i % 8 === 0) await new Promise((ok) => setTimeout(ok, 0));
    }
    o.t = +o.t.toFixed(1); o.hb = HB.stat; o.unexplained = o.breaks - o.redBefore - o.jumped - o.noBar; return o;
  }, LIMIT);
  errs.splice(0, errs.length, ...errs.filter((e) => !/willReadFrequently/.test(e)));   // 道具が画素を読む時の注意書きは数えない
  const hbErr = errs.filter((e) => /hpbar/.test(e)).length;
  const out = { stage, seed, ...res, errs: errs.slice(0, 5), hbErr, pass: !errs.length && res.over === 0 && res.unexplained === 0 && res.redPxMiss === 0 && !!res.end };
  fs.writeFileSync(path.join(OUT, `qa_bar_${stage}_${seed}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out)); await b.close();
})();
