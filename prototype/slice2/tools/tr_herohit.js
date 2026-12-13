// TR（docs/156 §15、QA Q20）：ホームの「つづきから」の真ん中・左・右に触れて、遊びが始まるか（主人公の画面が開いてしまわないか）を S1〜S7 で数える。
//   node tools/tr_herohit.js [印]   （KZ_SHELL=1 で殻を通す。STAGES=1,6 で絞る）
//   道：boot＝そのステージのホームで起動、pause＝遊んで一時停止 → ホーム（読み直さずに戻るホーム。QA の再現の道）
//   出力：表（JSON）と、ホームの画に主人公の当たり（.hero-hit）を赤い枠、「つづきから」を水色の枠で描き入れて並べた shots/tr/herohit_<印>.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'after', SH = process.env.KZ_SHELL === '1', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const STAGES = (process.env.STAGES || '1,2,3,4,5,6,7').split(',').map(Number), WAYS = (process.env.WAYS || 'boot,pause').split(',');
const SAVE = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, st: {}, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const init = `if (!sessionStorage.getItem('hh.init')) { sessionStorage.setItem('hh.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.devall', '1'); localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) {} }`;
(async () => { const b = await launch(); const rows = [], shots = [];
  for (const way of WAYS) for (const n of STAGES) for (const where of ['center', 'left', 'right']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const b2 = { newPage: () => ctx.newPage() };   // 画面の大きさは文脈で決める（newPage は大きさを受け取らない）
    const q = way === 'boot' ? `stage=${n}&q=low&seed=7&noteach` : `stage=${n}&autostart&bot=human&q=low&seed=7&noteach`;
    const { p, errs } = await open(b2, 390, 844, 1, q, { live: true, init, shell: SH }); const pg = p.shellPage || p;
    const homeIn = async () => { for (let i = 0; i < 120; i++) { if (await p.evaluate(() => !!(window.RIDE && window.RIDE.home && window.RIDE.home.kind() === 'home' && document.querySelector('.kz-home.in .primary'))).catch(() => false)) return true; await pg.waitForTimeout(500); } return false; };
    if (way === 'pause') { await pg.waitForTimeout(4000); await p.evaluate(() => window.RIDE.ui.doPause && window.RIDE.ui.doPause()); await pg.waitForTimeout(1500);
      await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-pause button')].find((x) => /ホーム/.test(x.textContent)); if (b) b.click(); }); }
    const ok = await homeIn(); await pg.waitForTimeout(3500);   // ホームの入りの動きと、当たりの位置が落ち着くまで
    const geo = await p.evaluate(() => { const rr = (e) => { if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
      return { btn: rr(document.querySelector('.kz-home .primary')), hit: rr(document.querySelector('.kz-home .hero-hit')), over: (document.querySelector('.kz-home .kz-over .n') || {}).textContent || '' }; });
    const B = geo.btn; let res = 'no-home';
    if (ok && B) { const x = where === 'center' ? B.x + B.w / 2 : where === 'left' ? B.x + B.w * 0.1 : B.x + B.w * 0.9, y = B.y + B.h / 2;
      geo.top = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.closest('.hero-hit') ? 'hero-hit' : e.closest('.primary') ? 'primary' : e.className || e.tagName) : null; }, [x, y]);
      if (where === 'center') { await p.evaluate(([B, H]) => { const add = (r, c) => { if (!r) return; const d = document.createElement('div'); d.className = 'hh-mark'; d.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;border:2px solid ${c};box-sizing:border-box;z-index:99;pointer-events:none`; document.body.appendChild(d); }; add(H, '#ff3b3b'); add(B, '#3bd6ff'); }, [B, geo.hit]);
        const f = path.join(OUT, `_hh_${way}_${n}.png`); await pg.screenshot({ path: f }); shots.push(f); await p.evaluate(() => document.querySelectorAll('.hh-mark').forEach((d) => d.remove())); }
      await pg.mouse.click(x, y); await pg.waitForTimeout(2500);
      res = await p.evaluate(() => { const R = window.RIDE; if (document.querySelector('.kz-hero:not(.out)')) return 'hero-screen'; if (R.state.phase !== 'title' || !(R.home.kind() === 'home')) return 'start'; return 'nothing'; }).catch(() => 'nav'); }
    const ov = geo.hit && B ? !(geo.hit.x + geo.hit.w <= B.x || B.x + B.w <= geo.hit.x || geo.hit.y + geo.hit.h <= B.y || B.y + B.h <= geo.hit.y) : false;
    rows.push({ way, n, where, res, hitOverBtn: ov, top: geo.top, hit: geo.hit, label: geo.over, errs: errs.length }); console.error(way, n, where, res, ov ? '重なり' : '', geo.over);
    await ctx.close(); }
  const sheet = path.join(OUT, `herohit_${TAG}.jpg`);
  if (shots.length) { execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...shots], { env: Object.assign({}, process.env, { COLS: String(Math.min(7, shots.length)), H: '420' }) });
    execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${sheet}.png').convert('RGB')\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.save('${sheet}',quality=82)`]); fs.unlinkSync(sheet + '.png'); for (const f of shots) fs.unlinkSync(f); }
  const bad = rows.filter((r) => r.res !== 'start' || r.hitOverBtn || r.errs);
  fs.writeFileSync(path.join(OUT, `herohit_${TAG}.json`), JSON.stringify(rows));
  console.log(JSON.stringify({ tag: TAG, shell: SH, ok: !bad.length, bad: bad.map((r) => `${r.way} S${r.n} ${r.where}:${r.res}${r.hitOverBtn ? '（当たりが釦に重なる）' : ''}`), out: sheet })); await b.close(); })();
