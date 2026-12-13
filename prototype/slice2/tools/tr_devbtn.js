// TR（docs/156 §13・§14）：ホームの開発者モードの釦（右上の錠）と、設定の画面の「開発者モード」の確かめ。node tools/tr_devbtn.js   （KZ_SHELL=1 で殻を通す）
//   §14：錠で切った後、設定の画面で入れる → 錠が入の見た目・ホームの「次」が S6 → 設定で切る → 錠が切・「次」と殻の上の窓の URL が作りかけ（6・7）を指さない。画：shots/tr/devmenu_<殻>.jpg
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
  const segOf = () => [...document.querySelectorAll('.kz-set .kz-seg')].find((d) => /開発者モード/.test(d.parentElement.textContent));
  const openSet = async () => { await p.evaluate(() => { const c = document.querySelector('.kz-home .cfg'); if (c) c.click(); }); await pg.waitForTimeout(2000);
    return p.evaluate((f) => { const d = eval(f)(); if (!d) return null; d.scrollIntoView({ block: 'center' }); return [...d.querySelectorAll('button')].map((x) => x.textContent + (x.classList.contains('on') ? '＊' : '')).join(' '); }, `(${'() => [...document.querySelectorAll(\'.kz-set .kz-seg\')].find((d) => /開発者モード/.test(d.parentElement.textContent))'})`); };
  const pickSet = (lb) => p.evaluate((lb) => { const d = [...document.querySelectorAll('.kz-set .kz-seg')].find((x) => /開発者モード/.test(x.parentElement.textContent)); const b = d && [...d.querySelectorAll('button')].find((x) => x.textContent === lb); if (!b) return false; b.click(); return true; }, lb);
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
  await hold(1100);
  await pg.waitForTimeout(4000); await waitHome(); await pg.waitForTimeout(2500); log.off1 = await st(); log.mapOff1 = await map();
  // §14：設定の画面
  const f2 = []; const shot2 = async () => { const f = path.join(OUT, `_dm_${f2.length}.png`); await pg.screenshot({ path: f }); f2.push(f); };
  log.setOff = await openSet(); await pg.waitForTimeout(800); await shot2();
  log.pickOn = await pickSet('オン'); await pg.waitForTimeout(4000); await waitHome(); await pg.waitForTimeout(2500); log.sOn = await st(); await shot2();
  log.setOn = await openSet(); await pg.waitForTimeout(800); await shot2();
  log.pickOff = await pickSet('オフ'); await pg.waitForTimeout(4000); await waitHome(); await pg.waitForTimeout(2500); log.sOff = await st(); await shot2(); log.mapSOff = await map();
  { const sh2 = path.join(OUT, `devmenu_${SH ? 'shell' : 'direct'}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sh2 + '.png', ...f2], { env: Object.assign({}, process.env, { COLS: '4', H: '640' }) });
    execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${sh2}.png').convert('RGB')\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.save('${sh2}',quality=84)`]); fs.unlinkSync(sh2 + '.png'); for (const f of f2) fs.unlinkSync(f); log.out2 = sh2; }
  const sheet = path.join(OUT, `devbtn_${SH ? 'shell' : 'direct'}.jpg`);
  const big = [files[0], files[2], files[3], files[5]], small = [files[1], files[4]];   // 大＝ホーム切・選択切・ホーム入・選択入、小＝右上の寄り（切・入）
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.a.png', ...big.slice(0, 4)], { env: Object.assign({}, process.env, { COLS: '4', H: '640' }) });
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.b.png', ...small], { env: Object.assign({}, process.env, { COLS: '2', H: '160' }) });
  execFileSync('python3', ['-c', `from PIL import Image\na=Image.open('${sheet}.a.png');b=Image.open('${sheet}.b.png')\nim=Image.new('RGB',(max(a.width,b.width),a.height+b.height+6),(20,16,40));im.paste(a,(0,0));im.paste(b,(0,a.height+6))\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.convert('RGB').save('${sheet}',quality=84)`]);
  for (const f of [...files, sheet + '.a.png', sheet + '.b.png']) fs.unlinkSync(f);
  const progSame = log.off0.prog === log.on.prog && log.on.prog === log.off1.prog;
  const ok = log.off0.btn && !log.off0.on && log.short.key == null && log.on.on && log.on.key === '1' && /6o/.test(log.mapOn) && /7o/.test(log.mapOn) && !log.off1.on && log.off1.key == null && log.mapOff1 === log.mapOff && progSame && !errs.length
    && /オフ＊/.test(log.setOff || '') && log.sOn.on && log.sOn.key === '1' && /オン＊/.test(log.setOn || '') && !log.sOff.on && log.sOff.key == null && log.mapSOff === log.mapOff
    && !/ステージ ?[67]/.test(log.sOff.over) && !/stage=[67]/.test(log.sOff.top) && log.sOff.prog === log.off0.prog;
  for (const k of ['off0', 'short', 'on', 'off1', 'sOn', 'sOff']) delete log[k].prog;
    console.log(JSON.stringify({ shell: SH, ok, progSame, log, out: sheet, errs: errs.slice(0, 4) })); await b.close(); })();
