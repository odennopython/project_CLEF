// TR（docs/156 §17、QA 第 22 巡 docs/154 §25.1）：S5 のクリアの画に触れてから、終幕の最初の画が出るまでを割る。node tools/tr_ending.js [回数=3] [印]
//   KZ_SHELL=1 で殻を通す。保存＝S5 の他は全部クリア（S5 が最後で初めてのクリア＝結果に釦が無く、触れると終幕へ）。live（rAF で回す）。
//   押した後の毎コマ：実の秒・遊びの秒・暗転の板（main.js の wipeLog）・終幕に入った（S5.ending）・終幕の画が始まった（S5.end3d.t0）・覆い（.kz-end3d）の濃さ・#ui の見え
//   出力：回ごとの区切りの秒（実・遊び）と、暗い画（暗転の板か覆いが半分より濃い）の長さ。SHOTS=1 で、手で 1 コマずつ進めて遊びの 0.1 秒ごとに撮る（shots/tr/ending_<印>.jpg）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const N = +(process.argv[2] || 3), TAG = process.argv[3] || 'after', SH = process.env.KZ_SHELL === '1', SHOTS = !!process.env.SHOTS, OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const SAVE = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 6: 1, 7: 1 }, st: {}, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const init = `if (!sessionStorage.getItem('en.init')) { sessionStorage.setItem('en.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) {} }`;
(async () => { const b = await launch(); const runs = [];
  for (let k = 0; k < (SHOTS ? 1 : N); k++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const b2 = { newPage: () => ctx.newPage() };
    const { p, errs } = await open(b2, 390, 844, 1, 'stage=5&set=boss&autostart&bot=human&seed=7&q=low&noteach', { live: !SHOTS, init, shell: SH }); const pg = p.shellPage || p;
    const ff = (n, d) => p.evaluate(([n, d]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, d && i === n - 1); return window.RIDE.state.phase; }, [n, !!d]).catch(() => '');
    for (let i = 0; i < 3 && (await ff(1)) !== 'clear'; i++) { for (let j = 0; j < 40; j++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }).catch(() => false); if (ok) break; await ff(30); } for (let j = 0; j < 14 && (await ff(60)) !== 'clear'; j++); }
    await ff(300, true); await p.evaluate(() => window.RIDE.meta && window.RIDE.meta.resultSkip && window.RIDE.meta.resultSkip()); await ff(120, true); if (!SHOTS) await pg.waitForTimeout(2500);
    const phase = await p.evaluate(() => window.RIDE.state.phase);
    // 押す：クリアの画（.stclear）は pointerdown で進む
    await p.evaluate(() => { const L = window.__slice, R = window.RIDE, t0 = performance.now(), g0 = R.time.real, log = window.__en = [];
      const rec = () => { const v = document.querySelector('.kz-end3d'), E = R.s5 && R.s5.end3d, ui = document.getElementById('ui'); log.push([Math.round(performance.now() - t0), +(R.time.real - g0).toFixed(3), (L.wipeLog || []).length, !!(R.s5 && R.s5.ending), !!(E && E.t0), v ? +getComputedStyle(v).opacity : -1, ui ? getComputedStyle(ui).visibility + '/' + (+getComputedStyle(ui).opacity).toFixed(2) : '', L.WIPE ? L.WIPE.st : '']); };
      window.__enRec = rec; window.__enW0 = (L.wipeLog || []).length; if (!L.manual) { const f = () => { rec(); if (log.length < 2000 && !(R.s5 && R.s5.end3d && R.s5.end3d.t0 && log.length > 5 && log[log.length - 6][4])) requestAnimationFrame(f); }; requestAnimationFrame(f); } });
    const files = [];
    if (SHOTS) { const el = await p.evaluate(() => { const e = document.querySelector('#ui .stclear'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; }); await pg.mouse.click(el.x, el.y);
      for (let i = 0; i < 90; i++) { await ff(6, true); await p.evaluate(() => window.__enRec()); const f = path.join(OUT, `_en_${i}.png`); await pg.screenshot({ path: f }); files.push(f); const st = await p.evaluate(() => window.__en[window.__en.length - 1]); if (st[4] && i > 3 && files.length >= 12 && (await p.evaluate(() => (performance.now() - window.RIDE.s5.end3d.t0) / 1000 > 1.2))) break; } }
    else { const el = await p.evaluate(() => { const e = document.querySelector('#ui .stclear'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; }); await pg.mouse.click(el.x, el.y);
      for (let i = 0; i < 240; i++) { await pg.waitForTimeout(250); const d = await p.evaluate(() => { const l = window.__en; return l.length > 5 && l[l.length - 6][4]; }).catch(() => false); if (d) break; } }
    const log = await p.evaluate(() => window.__en);
    const first = (f) => { const r = log.find(f); return r ? { real: +(r[0] / 1000).toFixed(2), game: r[1] } : null; };
    const w0 = await p.evaluate(() => window.__enW0);
    const darkN = log.filter((r) => r[2] > w0 && !r[4] || r[5] > 0.5).length;
    const res = { phaseAtTap: phase, wipe: first((r) => r[2] > w0), ending: first((r) => r[3]), start: first((r) => r[4]), veilDark: first((r) => r[5] > 0.5), uiHidden: first((r) => /hidden/.test(r[6]) || /\/0\.0/.test(r[6])), frames: log.length, errs: errs.slice(0, 3) };
    // 暗い画の長さ：暗転の板が出ている（wipe から終幕の始めまで）か、覆いが半分より濃いコマの、実と遊びの秒
    { let a = null, z = null; for (const r of log) { const dk = (r[2] > w0 && !r[4]) || r[5] > 0.5; if (dk && a == null) a = r; if (dk) z = r; } res.dark = a ? { real: +((z[0] - a[0]) / 1000).toFixed(2), game: +(z[1] - a[1]).toFixed(2) } : { real: 0, game: 0 }; }
    runs.push(res); console.error(JSON.stringify(res));
    if (files.length) { const sheet = path.join(OUT, `ending_${TAG}_${SH ? 'shell' : 'direct'}.jpg`); const pick = files;
      execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: '10', H: '300' }) });
      execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${sheet}.png').convert('RGB')\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.save('${sheet}',quality=80)`]); fs.unlinkSync(sheet + '.png'); for (const f of files) fs.unlinkSync(f);
      fs.writeFileSync(sheet.replace(/\.jpg$/, '.json'), JSON.stringify(log)); res.sheet = sheet; }
    await ctx.close(); }
  console.log(JSON.stringify({ tag: TAG, shell: SH, runs })); await b.close(); })();
