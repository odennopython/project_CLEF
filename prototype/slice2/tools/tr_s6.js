// TR（docs/156 §16）：S6 を普通の遊ぶ順に入れた確かめ。node tools/tr_s6.js   （KZ_SHELL=1 で殻を通す）
//   保存＝S1〜S5 クリア済み（S6 を入れる前の古い保存）、開発者モードは切。
//   ホーム（次＝S6、呼び名「ステージ 2」。ホームの景は S6）→ ステージ選択（帯の並び・開き方・呼び名）→「はじめる」＝その場で S6 が始まる。
//   別に、S5 のクリアから次へ移った時と同じ ?stage=6&card=1 で開き、S6 の章の札（呼び名）→ 触れて遊びが始まる。
//   画：shots/tr/s6_<殻>.jpg（ホーム・ステージ選択・その場で始まった遊び・章の札・札から始まった遊び）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const SH = process.env.KZ_SHELL === '1', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const SAVE = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, st: {}, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const init = `if (!sessionStorage.getItem('s6.init')) { sessionStorage.setItem('s6.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) {} }`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7&noteach', { live: true, init, shell: SH }); const pg = p.shellPage || p;
  const files = []; const shot = async () => { const f = path.join(OUT, `_s6_${files.length}.png`); await pg.screenshot({ path: f }); files.push(f); };
  const waitFor = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn).catch(() => false)) return true; await pg.waitForTimeout(500); } return false; };
  const log = {};
  log.home = await waitFor(() => !!document.querySelector('.kz-home.in'), 120000); await pg.waitForTimeout(2500);
  log.homeSt = await p.evaluate(() => ({ page: window.RIDE.stages.n, next: window.RIDE.stages.next(), order: window.RIDE.stages.order().join(','), over: (document.querySelector('.kz-home .kz-over') || {}).textContent, devall: localStorage.getItem('kazekiri.devall') })); await shot();
  await p.evaluate(() => { const e = [...document.querySelectorAll('.kz-home .ent')].find((x) => /ステージ/.test(x.textContent)); if (e) e.click(); }); await pg.waitForTimeout(3000);
  log.map = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.kz-map .bd')].map((r) => r.dataset.k + (r.classList.contains('lock') ? 'x' : 'o') + (r.classList.contains('on') ? '＊' : '')).join(' '), names: [...document.querySelectorAll('.kz-map .bd')].map((r) => r.dataset.k + ':' + (r.getAttribute('aria-label') || '')).join(' / '), info: (document.querySelector('.kz-map .info') || {}).textContent })); await shot();
  await p.evaluate(() => { const g = document.querySelector('.kz-map .kz-bar .go'); if (g) g.click(); });   // ホームの景が S6＝その場で始まる（札は出ない）
  log.start = await waitFor(() => /^(ride|intro|duel)$/.test(window.RIDE.state.phase) && !window.RIDE.home.kind() && window.RIDE.stages.n === 6, 60000); await pg.waitForTimeout(3000); await shot();
  // 札：S5 のクリアから次のステージへ移った時と同じ URL（?stage=6&card=1）で開く
  const o2 = await open(b, 390, 844, 1, 'stage=6&card=1&q=low&seed=7&noteach', { live: true, init, shell: SH }); const p2 = o2.p, pg2 = p2.shellPage || p2;
  const w2 = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p2.evaluate(fn).catch(() => false)) return true; await pg2.waitForTimeout(500); } return false; };
  log.card = await w2(() => !!(window.RIDE && window.RIDE.home && window.RIDE.home.kind() === 'card' && document.querySelector('.kz-card.in')), 120000); await pg2.waitForTimeout(2500);
  log.cardSt = await p2.evaluate(() => ({ page: window.RIDE.stages.n, label: (document.querySelector('.kz-card .ttl') || {}).textContent })); { const f = path.join(OUT, `_s6_${files.length}.png`); await pg2.screenshot({ path: f }); files.push(f); }
  await p2.evaluate(() => { const c = document.querySelector('.kz-card'); if (c && c._go) c._go(); });
  log.play = await w2(() => /^(ride|intro|duel)$/.test(window.RIDE.state.phase) && !window.RIDE.home.kind(), 60000); await pg2.waitForTimeout(5000);
  log.playSt = await p2.evaluate(() => ({ phase: window.RIDE.state.phase, stage: window.RIDE.stages.n })); { const f = path.join(OUT, `_s6_${files.length}.png`); await pg2.screenshot({ path: f }); files.push(f); }
  for (const e of o2.errs) errs.push(e);
  const sheet = path.join(OUT, `s6_${SH ? 'shell' : 'direct'}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...files], { env: Object.assign({}, process.env, { COLS: '5', H: '640' }) });
  execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${sheet}.png').convert('RGB')\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.save('${sheet}',quality=84)`]); fs.unlinkSync(sheet + '.png'); for (const f of files) fs.unlinkSync(f);
  const ok = log.homeSt.next === 6 && /ステージ 2/.test(log.homeSt.over || '') && !/7/.test(log.homeSt.order) && /6o＊/.test(log.map.rows) && !/7/.test(log.map.rows) && log.start && log.card && log.cardSt.page === 6 && /ステージ\s*2/.test(log.cardSt.label || '') && log.play && log.playSt.stage === 6 && !errs.length;
  console.log(JSON.stringify({ shell: SH, ok, log, out: sheet, errs: errs.slice(0, 4) })); await b.close(); })();
