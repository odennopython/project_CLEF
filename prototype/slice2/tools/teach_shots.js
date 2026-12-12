// 修練の教え方の画（docs/149 §15）：技ごとに 見本＝止めた瞬間・できた瞬間、試す＝手助けの止め・次の機会（ゆっくりと動く印）を撮って 1 行に並べる。
//   node tools/teach_shots.js [技,…] [出す所] [印]   見本の止めは実時間で進む（performance.now）ので、コマを進める間に少し待つ
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const IDS = (process.argv[2] || 'hajiki,ippaku,kiri,issen,mawari,kazenori,kuzushi,iaigiri').split(','), OUT = process.argv[3] || path.join(SLICE2, 'shots', 'teach'), TAG = process.argv[4] || 'now'; fs.mkdirSync(OUT, { recursive: true });
const st = (p) => p.evaluate(() => { const S = window.RIDE.combat.sim(); return { cue: !!document.querySelector('#kzDojo .dj-cue.on'), go: !!document.querySelector('#kzDojo .dj-cue.go'), ok: !!document.querySelector('#kzDojo .dj-ok.on'), hold: S && S.hold ? S.hold.kind : '', slow: S ? +S.scale.toFixed(2) : 1, mode: S && S.mode }; });
const step = (p, n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
async function until(p, f, max = 1500) { for (let i = 0; i < max; i++) { await step(p, 2, false); await p.waitForTimeout(8); const s = await st(p); if (f(s)) { await step(p, 1, true); return s; } } return null; }
(async () => { const b = await launch(); const rows = [];
  for (const id of IDS) { const cells = [];
    // 画は実時間で現れて消える（0.16〜1 秒）。headless は 1 コマが遅く撮る瞬間と合わないので、撮る時だけ動きを止め、途中の形（指は置いた所・輪は締まった所・できた輪は広がる途中）で固定する
    const FREEZE = `#kzDojo .dj-cue,#kzDojo .dj-cue b,#kzDojo .dj-wr,#kzDojo .dj-wr::before{transition:none!important;animation:none!important}#kzDojo .dj-cue.on{opacity:1!important}#kzDojo .dj-ok.on::before{animation:none!important;opacity:1!important;transform:scale(1.3)!important}`;
    const freeze = (p) => p.evaluate((c) => { if (document.getElementById('tsF')) return; const s = document.createElement('style'); s.id = 'tsF'; s.textContent = c; document.head.appendChild(s); }, FREEZE);
    { const { p } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=watch&autostart=1&seed=7&q=high&skills=all`); await freeze(p);
      const a = await until(p, (s) => s.cue && !s.go); if (a) await step(p, 1, true); const f1 = path.join(OUT, `_${id}_w1.png`); await p.screenshot({ path: f1 }); cells.push(f1);
      const c = await until(p, (s) => s.ok, 2500); const f2 = path.join(OUT, `_${id}_w2.png`); if (c) await step(p, 2, true); await p.screenshot({ path: f2 }); cells.push(f2); await p.context().close(); }
    { const { p } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=try&autostart=1&seed=7&q=high&skills=all`); await freeze(p);
      const ans = async () => p.evaluate(() => { const S = window.RIDE.combat.sim(); if (!S.hold) return; const k = S.hold.kind; if (k === 'kuzushi' || k === 'iaigiri') S.iaiHold(); S.flick(k === 'parry' || k === 'kuzushi' ? 'D' : k === 'mawari' ? 'R' : 'U'); });
      const a = await until(p, (s) => !!s.hold && s.cue); await p.waitForTimeout(500); await step(p, 1, true); const f3 = path.join(OUT, `_${id}_t1.png`); await p.screenshot({ path: f3 }); cells.push(f3);
      for (let k = 0; k < 4 && (await st(p)).hold; k++) { await ans(); await step(p, 30, false); await until(p, (s) => !!s.hold && s.cue, 400); }   // 先に弾く段の手助けも答える
      const b2 = await until(p, (s) => s.cue && !s.hold, 2500); const f4 = path.join(OUT, `_${id}_t2.png`); if (b2) { await p.waitForTimeout(300); await step(p, 1, true); } await p.screenshot({ path: f4 }); cells.push(f4); await p.context().close(); }
    const row = path.join(OUT, `teach_${id}_${TAG}.png`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), row, ...cells], { env: Object.assign({}, process.env, { COLS: '4', H: '560' }) }); for (const c of cells) fs.unlinkSync(c); rows.push(row); console.log(id, 'ok'); }
  await b.close(); })();
