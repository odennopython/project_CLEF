// TR（docs/156 §13・§14）：ホームの開発者モードの釦の確かめ。§14：殻では、切る前に上の窓の URL を stage=6 にしておき（S6 を遊んだ後と同じ）、切った後に作りかけを指していない事も見る。node tools/tr_devbtn.js   （KZ_SHELL=1 で殻を通す）
//   保存＝ステージ 1 クリア。ホーム → 短く触れる（変わらない）→ 長押し（入る：読み直して、ステージ選択の帯が全部開く・6・7 も選べる）→ 長押し（切る：元の開き方）。
//   進みの保存（kazekiri.progress.v1）が変わらない事も見る。画：shots/tr/devbtn_<殻>.jpg（ホームの切・入、右上の寄り、ステージ選択の切・入）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const SH = process.env.KZ_SHELL === '1', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const SAVE = JSON.stringify({ v: 1, cleared: { 1: 1 }, st: { 1: { tries: 1, maxSet: 11 } }, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const init = `if (!sessionStorage.getItem('db.init')) { sessionStorage.setItem('db.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); } catch (e) {} }`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { live: true, init, shell: SH }); const pg = p.shellPage || p;
  const files = []; const shot = async (clip) => { const f = path.join(OUT, `_db_${files.length}.png`); await pg.screenshot(clip ? { path: f, clip } : { path: f }); files.push(f); };
  const waitHome = async () => { for (let i = 0; i < 300; i++) { const ok = await p.evaluate(() => !!(window.RIDE && window.RIDE.home && window.RIDE.home.kind && window.RIDE.home.kind() === 'home' && document.querySelector('.kz-home.in'))).catch(() => false); if (ok) return true; await pg.waitForTimeout(500); } return false; };
  const st = () => p.evaluate(() => { const b = document.querySelector('.kz-devb'), o = document.querySelector('.kz-home .kz-over'); return { btn: !!b, on: !!(b && b.classList.contains('on')), key: localStorage.getItem('kazekiri.devall'), over: o ? o.textContent : '', top: (() => { try { return window.top.location.search; } catch (e) { return '?'; } })(), prog: localStorage.getItem('kazekiri.progress.v1') }; });
  const rect = () => p.evaluate(() => { const r = document.querySelector('.kz-devb').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const map = async () => { await p.evaluate(() => { const e = [...document.querySelectorAll('.kz-home .ent')].find((x) => /ステージ/.test(x.textContent)); if (e) e.click(); }); await pg.waitForTimeout(2500);
    const rows = await p.evaluate(() => [...document.querySelectorAll('.kz-map .bd')].map((r) => r.dataset.k + (r.classList.contains('lock') ? 'x' : 'o')).join(' ')); await shot();
    await p.evaluate(() => { const b = document.querySelector('.kz-map .kz-bar .back'); if (b) b.click(); }); await pg.waitForTimeout(1200); return rows; };
  const hold = async (ms) => { const r = await rect(); await pg.mouse.move(r.x, r.y); await pg.mouse.down(); await pg.waitForTimeout(ms); await pg.mouse.up(); };
  const log = {}; await waitHome(); await pg.waitForTimeout(1500);
  log.off0 = await st(); await shot(); { const r = await rect(); await shot({ x: r.x - 120, y: r.y - 40, width: 160, height: 80 }); }
  log.mapOff = await map();
  await hold(150); await pg.waitForTimeout(1500); log.short = await st();   // 短く触れる：変わらない
  await hold(1100); await pg.waitForTimeout(4000); await waitHome(); await pg.waitForTimeout(2500); log.on = await st(); await shot(); { const r = await rect(); await shot({ x: r.x - 120, y: r.y - 40, width: 160, height: 80 }); }
  log.mapOn = await map();
  if (SH) await pg.evaluate(() => history.replaceState(null, '', 'shell.html?stage=6&card=1'));   // S6 を遊んだ後の殻の上の窓（§14）
  log.topBefore = SH ? await pg.evaluate(() => location.search) : null;
  await hold(1100);
  await pg.waitForTimeout(4000); await waitHome(); await pg.waitForTimeout(2500); log.off1 = await st(); log.mapOff1 = await map();
  const sheet = path.join(OUT, `devbtn_${SH ? 'shell' : 'direct'}.jpg`);
  const big = [files[0], files[2], files[3], files[5]], small = [files[1], files[4]];   // 大＝ホーム切・選択切・ホーム入・選択入、小＝右上の寄り（切・入）
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.a.png', ...big.slice(0, 4)], { env: Object.assign({}, process.env, { COLS: '4', H: '640' }) });
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.b.png', ...small], { env: Object.assign({}, process.env, { COLS: '2', H: '160' }) });
  execFileSync('python3', ['-c', `from PIL import Image\na=Image.open('${sheet}.a.png');b=Image.open('${sheet}.b.png')\nim=Image.new('RGB',(max(a.width,b.width),a.height+b.height+6),(20,16,40));im.paste(a,(0,0));im.paste(b,(0,a.height+6))\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.convert('RGB').save('${sheet}',quality=84)`]);
  for (const f of [...files, sheet + '.a.png', sheet + '.b.png']) fs.unlinkSync(f);
  const progSame = log.off0.prog === log.on.prog && log.on.prog === log.off1.prog;
  const ok = log.off0.btn && !log.off0.on && log.short.key == null && log.on.on && log.on.key === '1' && /6o/.test(log.mapOn) && /7o/.test(log.mapOn) && !log.off1.on && log.off1.key == null && log.mapOff1 === log.mapOff && progSame && !errs.length && !/stage=[67]/.test(log.off1.top) && !/ステージ ?[67]/.test(log.off1.over);
  for (const k of ['off0', 'short', 'on', 'off1']) delete log[k].prog;
    console.log(JSON.stringify({ shell: SH, ok, progSame, log, out: sheet, errs: errs.slice(0, 4) })); await b.close(); })();
