// 辻風（end.js、?tsuji=1・開発者モード）を人の遊び方で 3 辻まで（docs/154 §19）：戦いは bot human（斬られても倒れない）、辻の画面は指で札に触れる（1 辻目＝1 枚目、2 辻目＝2 枚目、3 辻目＝3 枚目）。
//   辻の画面ごとに：出るまでの秒・字どうしの重なり・画の外・小さな字（12px 未満）・札の数と文字。選んだ後に戦いが動き出すか。遊びの中：左上の印（.kz-endhud）と他の HUD の重なり、知らせ（.kz-toast）。
//   3 辻の後は手を離し（bot を外し、倒れないのもやめる）、負けの画面（.kz-lose）まで。詰まり（戦いの番号が 90 秒進まない）も記録。
//   ES=7 node tools/qa_tsuji.js → shots/qa/tsuji/*.png・strip_*.jpg・tsuji.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(__dirname, '..', 'shots/qa/tsuji', 'es' + (process.env.ES || 7)); fs.mkdirSync(OUT, { recursive: true });
const sheet = (f, fr, cols = 10) => fr.length && cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), f, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: String(cols) }) });
(async () => { const b = await Q.launch(), o = { tsuji: [], hudOv: {}, toasts: [], errs: [] };
  const r = await Q.openQA(b, `stage=1&dev&tsuji=1&es=${process.env.ES || 7}&autostart&seed=7&q=low`, { init: Q.seed(Q.PROG(), Q.META()) }); const p = r.p; await Q.wait(p, 1500);
  if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
  o.boot = await p.evaluate(() => ({ on: !!(window.RIDE.end && window.RIDE.end.on !== undefined), title: window.RIDE.stages && window.RIDE.stages.current && window.RIDE.stages.current.title, hud: !!document.querySelector('.kz-endhud') }));
  let god = true; await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); });
  const textProbe = (sel) => p.evaluate((sel) => { const root = document.querySelector(sel); if (!root) return null;
    const els = [...root.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    const bx = els.map((e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); let op = 1; for (let x = e; x && x !== document.body; x = x.parentElement) op *= +getComputedStyle(x).opacity; return { e, t: e.textContent.trim().slice(0, 18), x0: b.left, y0: b.top, x1: b.right, y1: b.bottom, fs: parseFloat(s.fontSize), op: +op.toFixed(2), col: s.color }; });
    const ov = []; for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], c = bx[j]; if (a.e.contains(c.e) || c.e.contains(a.e)) continue; if (a.x0 < c.x1 - 1 && a.x1 > c.x0 + 1 && a.y0 < c.y1 - 1 && a.y1 > c.y0 + 1) ov.push(a.t + '×' + c.t); }
    const rb = root.getBoundingClientRect();
    return { n: bx.length, ov, outside: bx.filter((a) => a.x0 < -1 || a.x1 > innerWidth + 1 || a.y0 < -1 || a.y1 > innerHeight + 1).map((a) => a.t), small: bx.filter((a) => a.fs < 12).map((a) => a.t + ' ' + a.fs + 'px'), faint: bx.filter((a) => a.op < 0.75).map((a) => a.t + ' 不透明' + a.op),
      cards: [...root.querySelectorAll('.card, .bc')].map((c) => { const b = c.getBoundingClientRect(); return { t: c.textContent.trim().slice(0, 30), x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), h: Math.round(b.height), vow: c.classList.contains('vow') }; }),
      texts: bx.map((a) => a.t), box: [Math.round(rb.top), Math.round(rb.bottom)], scrollH: root.scrollHeight, clientH: root.clientHeight }; }, sel);
  const hudProbe = () => p.evaluate(() => { const H = document.querySelector('.kz-endhud'); if (!H) return null; const hb = H.getBoundingClientRect(); if (!hb.width) return { empty: true };
    const ov = [...document.querySelectorAll('body *')].filter((e) => { if (H.contains(e) || e.contains(H)) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < 0.2 || e.tagName === 'CANVAS' && e.width > 300) return false; if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.tagName !== 'BUTTON') return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.left < hb.right && b.right > hb.left && b.top < hb.bottom && b.bottom > hb.top; }).map((e) => (e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 10));
    return { rect: [Math.round(hb.left), Math.round(hb.top), Math.round(hb.width), Math.round(hb.height)], n: H.children.length, ov }; });
  const st = () => p.evaluate(() => { const S = window.RIDE.combat.sim(), L = window.__slice; return { ei: S ? S.ei : -1, mode: S && S.mode, ph: L.R.state.phase, paused: !!(L.R.state.paused || (window.RIDE.combat.paused && window.RIDE.combat.paused())), end: !!document.querySelector('.kz-end'), lose: !!document.querySelector('.kz-lose, .kz-tsuji-lose'), toast: document.querySelector('.kz-toast') ? document.querySelector('.kz-toast').textContent.trim() : '', P: S && S.p ? S.p.P : null }; });
  let g = 0, lastEi = -2, lastMove = 0, lastToast = '', hudShots = [], k = 0; const playFr = [];
  while (g < +(process.env.MAXS || 900)) {
    await Q.tick(p, 30, false); g += 0.5; if (god) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
    const s = await st(); if (s.ei !== lastEi) { lastEi = s.ei; lastMove = g; }
    if (s.toast && s.toast !== lastToast) { lastToast = s.toast; o.toasts.push({ g, t: s.toast, probe: await textProbe('.kz-toast') }); await Q.shot(p, OUT, `toast_${o.toasts.length}`); }
    if (Math.round(g * 2) % 20 === 0) { const h = await hudProbe(); if (h && h.ov) for (const x of h.ov) o.hudOv[x] = (o.hudOv[x] || 0) + 1; if (h) o.hudLast = h; const f = await Q.shot(p, OUT, `play_${String(playFr.length).padStart(3, '0')}`); playFr.push(f); }
    if (s.end) { k++; const t = { k, g, ei: s.ei }; await p.waitForTimeout(900); await Q.tick(p, 1, true);   // 札が並び終わる（transition 0.08 秒ずつ）まで実時間で待つ
      t.probe = await textProbe('.kz-end'); t.shot = path.basename(await Q.shot(p, OUT, `tsuji${k}_a`));
      const c = t.probe && t.probe.cards[(k - 1) % Math.max(1, t.probe.cards.length)]; if (c) { await Q.tap(r, c.x, c.y, 60); t.tapped = c.t; } else { await Q.tapSel(r, '.kz-end .skip', null, { must: false }); t.tapped = '取らない'; }
      await p.waitForTimeout(150); t.shotSel = path.basename(await Q.shot(p, OUT, `tsuji${k}_b`)); await p.waitForTimeout(700);
      const s2 = await st(); t.closed = !s2.end; const e0 = s2.ei, m0 = s2.mode; await Q.tick(p, 120, false); const s3 = await st(); t.resumed = { closed: !s3.end, paused: s3.paused, ei: [e0, s3.ei], mode: [m0, s3.mode] };
      t.boons = await p.evaluate(() => { const H = document.querySelector('.kz-endhud'); return H ? H.children.length : null; }); t.hud = await hudProbe(); await Q.shot(p, OUT, `tsuji${k}_c`);
      o.tsuji.push(t); console.log('辻', JSON.stringify({ k: t.k, g: t.g, ei: t.ei, ov: t.probe && t.probe.ov, outside: t.probe && t.probe.outside, small: t.probe && t.probe.small, faint: t.probe && t.probe.faint, cards: t.probe && t.probe.cards.map((c) => c.t.slice(0, 14) + (c.vow ? '(誓)' : '')), tapped: t.tapped, closed: t.closed, resumed: t.resumed, hud: t.hud }));
      lastMove = g;
      if (k >= 3) { o.handsOff = g; god = false; await p.evaluate(() => { window.RIDE.combat.bot(false); }); } }
    if (s.lose) { for (let i = 0; i < 10; i++) { await Q.tick(p, 30, i === 9); await p.waitForTimeout(300); }   // ふつうの負けの画面が出揃うまで（遊びの時計で動く）
      o.lose = { g, probe: await textProbe('.kz-lose'), tprobe: await textProbe('.kz-tsuji-lose'), shot: path.basename(await Q.shot(p, OUT, 'lose')) };
      o.lose.layout = await p.evaluate(() => { const n = document.querySelector('.kz-lose'), t = document.querySelector('.kz-tsuji-lose'); const R = (e) => { if (!e) return null; const b = e.getBoundingClientRect(), s = getComputedStyle(e); return { rect: [b.left, b.top, b.width, b.height].map(Math.round), pos: s.position, disp: s.display, op: s.opacity }; };
        const covered = []; if (n) for (const e of n.querySelectorAll('*')) { if (![...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) continue; const b = e.getBoundingClientRect(); if (!b.width) continue; const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (h && !n.contains(h)) covered.push(e.textContent.trim().slice(0, 12) + '←' + (h.className || h.tagName)); }
        const btn = n ? [...n.querySelectorAll('button')].map((x) => { const b = x.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return x.textContent.trim().slice(0, 8) + (h && (h === x || x.contains(h)) ? ':触れる' : ':塞がる') }) : [];
        return { normal: R(n), tsuji: R(t), nKzLose: document.querySelectorAll('.kz-lose').length, covered, btn }; });
      await p.waitForTimeout(1200); await Q.shot(p, OUT, 'lose_b'); break; }
    if (g - lastMove > 90) { o.stuck = { g, s }; await Q.shot(p, OUT, 'stuck'); break; } }
  o.gameSec = g; o.errs = r.errs.slice(0, 8); for (let i = 0; i < playFr.length; i += 40) sheet(path.join(OUT, `strip_play_${i / 40}.jpg`), playFr.slice(i, i + 40));
  console.log('end', JSON.stringify({ g, stuck: o.stuck, lose: o.lose && { layout: o.lose.layout, ov: o.lose.probe && o.lose.probe.ov, tsujiTexts: o.lose.tprobe && o.lose.tprobe.texts, tsmall: o.lose.tprobe && o.lose.tprobe.small }, toasts: o.toasts.map((x) => x.t), hudOv: o.hudOv, hudLast: o.hudLast, errs: o.errs }));
  fs.writeFileSync(path.join(OUT, 'tsuji.json'), JSON.stringify(o, null, 1)); await b.close(); })();
