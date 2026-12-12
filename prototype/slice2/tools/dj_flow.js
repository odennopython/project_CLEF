// 修練（docs/147 §4）の行き来を殻（shell.html）の中で通し、移りの秒を測って、コマを撮る。node tools/dj_flow.js [印=after] [出す所]
//   ホーム →「技」→ 弾きの「試す」（殻が iframe を入れ替える）→ 戻る（一覧）→ 風乗りの「見本」→ 戻る → 一覧の戻る（ホームへ）
//   秒：押してから、次の画面が触れる形で出るまで（一覧＝.kz-sheet、修練の場＝#kzDojo、ホーム＝.kz-home）。読み直し＝その間に遊びの文書が替わったか（window.__djMark が消える）
//   headless（swiftshader）の秒は端末の秒ではない。前後を同じ道具で比べるための数
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'after', OUT = process.argv[3] || path.join(SLICE2, 'shots', 'dj'); fs.mkdirSync(OUT, { recursive: true });
const KEY = 'kazekiri.progress.v1', SAVE = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, st: { 1: { tries: 1, clears: 1, maxSet: 11 }, 2: { tries: 1, clears: 1, maxSet: 11 }, 3: { tries: 1, clears: 1, maxSet: 11 }, 4: { tries: 1, clears: 1, maxSet: 11 } }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 }, shown: { cut: 1, djmawari: 1, djkazenori: 1, djkuzushi: 1, djiaigiri: 1 } });
const INIT = `(() => { try { if (!sessionStorage.getItem('dj.init')) { sessionStorage.setItem('dj.init', '1'); localStorage.clear(); localStorage.setItem('${KEY}', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); } } catch (e) {} })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { shell: true, live: true, init: INIT });
  const pg = p.shellPage, files = [], rows = [];
  const shot = async (lb) => { const f = path.join(OUT, `_f_${TAG}_${files.length}.png`); await pg.screenshot({ path: f }); files.push([f, lb]); };
  const inGame = (fn, arg) => p.gameFrame().evaluate(fn, arg).catch(() => null);
  const click = (sel, txt) => inGame(([sel, txt]) => { const b = [...document.querySelectorAll(sel)].find((x) => !txt || x.textContent.trim().includes(txt)); if (!b) return false; for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { bubbles: true })); b.click(); return true; }, [sel, txt]);
  const mark = () => inGame(() => { window.__djMark = 1; });
  const waitFor = async (lb, test, every = 500, max = 90) => { const t0 = Date.now(); let n = 0; for (;;) { const ok = await inGame(test); if (ok) break; if (Date.now() - t0 > max * 1000) { rows.push({ lb, timeout: true }); return -1; } if (Date.now() - t0 > n * every) { n++; await shot(lb + '…'); } await pg.waitForTimeout(80); } const s = +((Date.now() - t0) / 1000).toFixed(2), reload = !(await inGame(() => window.__djMark === 1)); rows.push({ lb, sec: s, reload }); console.log(lb, s, 's', reload ? '（読み直し）' : ''); await shot(lb); return s; };
  await pg.waitForTimeout(3000); await waitFor('home', () => !!document.querySelector('.kz-home') && window.RIDE.home.kind() === 'home');
  await mark(); await click('.kz-home button', '技') || await click('.kz-home button', '修練'); await waitFor('list', () => !!document.querySelector('.kz-sheet.kz-dojo:not(.out)'));
  await click('.kz-sheet .tile.t-hajiki'); await mark(); await click('.kz-sheet .kz-bar button', '試す');
  await waitFor('dojo(try)', () => !!document.getElementById('kzDojo') && !window.parent.KZShell.busy, 700);
  await pg.waitForTimeout(2500); await shot('dojo');
  await mark(); await click('#kzDojo .dj-back'); await waitFor('back→list', () => !!document.querySelector('.kz-sheet.kz-dojo:not(.out)'), 400);
  await click('.kz-sheet .tile.t-kazenori'); await mark(); await click('.kz-sheet .kz-bar button', '見本');
  await waitFor('swap(kazenori)', () => !!document.getElementById('kzDojo') && !document.querySelector('.kz-sheet.kz-dojo:not(.out)') && /風乗り/.test(document.querySelector('#kzDojo .dj-nm').textContent) && !window.parent.KZShell.busy, 400);
  await pg.waitForTimeout(2500); await shot('dojo2');
  await mark(); await click('#kzDojo .dj-back'); await waitFor('back→list2', () => !!document.querySelector('.kz-sheet.kz-dojo:not(.out)'), 400);
  await mark(); await click('.kz-sheet .kz-bar button.back') || await click('.kz-sheet .kz-bar button', '戻る');
  await waitFor('list→home', () => !!document.querySelector('.kz-home') && window.RIDE.home.kind() === 'home' && !window.parent.KZShell.busy, 700);
  const shellLog = await pg.evaluate(() => window.KZShell.log).catch(() => null);
  const pick = files.length <= 16 ? files : files.filter((_, i) => i % Math.ceil(files.length / 16) === 0 || i === files.length - 1);
  const sheet = path.join(OUT, `flow_${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick.map((x) => x[0])], { env: Object.assign({}, process.env, { COLS: '8', H: '400' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').convert('RGB').save('${sheet}', quality=80)`]); fs.unlinkSync(sheet + '.png'); for (const [f] of files) fs.unlinkSync(f);
  const res = { tag: TAG, rows, shellLog, labels: pick.map((x) => x[1]), errs: errs.slice(0, 8) }; fs.writeFileSync(path.join(OUT, `flow_${TAG}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); await b.close(); })();
