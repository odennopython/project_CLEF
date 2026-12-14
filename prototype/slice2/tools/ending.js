// 勝ち抜いた後と、始めからのやり直し（言葉なし、docs/78 §14.4）。node tools/ending.js [bot=expert] [seed=5]
//  3 戦目から始め、勝ち抜く → 題名だけが戻る → 触れる → 暗転 → 1 戦目（夕方）。毎コマ、見えている文字を数える（題名とそれ以外）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const bot = process.argv[2] || 'expert', seed = process.argv[3] || '5';
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=${seed}&q=high&noteach&duel=3`);
  const step = (n) => p.evaluate((n) => { const L = window.__slice, C = L.R.combat; const TITLE = /^(風切|KAZAKIRI|KAZEKIRI)$/; let title = 0, other = 0, oF = 0, tOut = 0;
    for (let i = 0; i < n; i++) { L.tick(1 / 60, i === n - 1); if (L.R.ui.waiting() === 'defeat') L.R.ui.go(); let t1 = 0, o1 = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd;
      while ((nd = w.nextNode())) { const t = nd.nodeValue.replace(/\s+/g, ''); if (!t) continue; const el = nd.parentElement; if (!el || /^(SCRIPT|STYLE|TITLE)$/.test(el.tagName)) continue; if (parseFloat(getComputedStyle(el).fontSize) < 1) continue;
        let op = 1, vis = true; for (let q = el; q && q !== document.documentElement; q = q.parentElement) { const c = getComputedStyle(q); if (c.display === 'none' || c.visibility === 'hidden') { vis = false; break; } op *= parseFloat(c.opacity); } if (!vis || op < 0.02) continue;
        if (TITLE.test(t)) t1 += t.length; else o1 += t.length; }
      title = Math.max(title, t1); other = Math.max(other, o1); if (o1) oF++; if (t1 && L.R.state.phase !== 'clear' && L.R.state.phase !== 'title') tOut++; }
    const S = C.sim(); return { title, other, oF, tOut, phase: L.R.state.phase, mode: S && S.mode, ei: S ? S.ei : -1, wait: L.R.ui.waiting(), theme: L.mem().theme, wipe: L.WIPE.st, losses: S ? S.losses : 0 }; }, n);
  const out = { frames: 0, otherFrames: 0, titleOutside: 0 }; let r, t = 0; const adv = async (sec, cond) => { for (let k = 0; k < sec * 6; k++) { r = await step(10); t += 1 / 6; out.frames += 10; out.otherFrames += r.oF; out.titleOutside += r.tOut; if (cond && cond(r)) return true; } return false; };
  out.cleared = await adv(240, (r) => r.phase === 'clear'); out.clearAt = +t.toFixed(1); out.losses = r.losses;
  await adv(1.0); await p.screenshot({ path: path.join(SLICE2, 'shots', 'nt_20_win_a.png') }); out.at1s = { title: r.title, wait: r.wait };
  await adv(2.5); await p.waitForTimeout(600); await p.screenshot({ path: path.join(SLICE2, 'shots', 'nt_20_win_b.png') }); out.at3s = { title: r.title, other: r.other, wait: r.wait };
  await p.mouse.click(195, 640); out.restart = await adv(8, (r) => r.ei === 0 && r.wipe === 'off' && (r.mode === 'stalk' || r.mode === 'approach' || r.mode === 'attack')); out.after = { phase: r.phase, ei: r.ei, theme: r.theme, title: r.title }; await p.screenshot({ path: path.join(SLICE2, 'shots', 'nt_20_win_c_restart.png') });
  out.errs = errs; out.err = await p.evaluate(() => document.getElementById('err').textContent); console.log(JSON.stringify(out)); await b.close(); })();
