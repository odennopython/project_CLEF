// K3（docs/125 §15）：新しい保存で初めて遊ぶ人の最初の 60 秒を、コマで追う。node tools/k3_first.js <印> [秒=60]
//   人の型：ホームでは 2 秒見てから主のボタンを押す。遊びの中は、教えの止め（指の形）が出たら 1.2 秒見てから答える（下へ＝触れる、上へ＝はじく）。それ以外は何もしない（初めての人は待つ）。
//   出す物：shots/k3/<印>_sheet.jpg（4 秒ごとと出来事の時のコマ）、<印>_log.json（時刻・場面・画面の字・出来事）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'before', SEC = +(process.argv[3] || 60), OUT = path.join(SLICE2, 'shots', 'k3'); fs.mkdirSync(OUT, { recursive: true });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
(async () => { const b = await launch();
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init });
  await p.evaluate(() => { window.__ev = []; const B = window.RIDE.bus, e0 = B.emit; B.emit = (k, d) => { if (/^(teach|duel:start|duel:clear|set:clear|title|k)$/.test(k)) { const t = d && d.type; if (k !== 'k' || /parry|perfect|hit|cut|finish|defeat|fightStart/.test(t)) window.__ev.push([+(window.RIDE.time.real || 0).toFixed(2), k, t || (d && d.kind) || '']); } return e0.call(B, k, d); }; });
  const look = () => p.evaluate(() => { const R = window.RIDE, txt = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd;
    while ((nd = w.nextNode())) { const t = nd.nodeValue.trim(); const el = nd.parentElement; if (!t || !el || /^(SCRIPT|STYLE|TITLE)$/.test(el.tagName) || el.closest('#err,#dev,.dev')) continue; let op = 1, vis = true; for (let q = el; q && q !== document.documentElement; q = q.parentElement) { const c = getComputedStyle(q); if (c.display === 'none' || c.visibility === 'hidden') { vis = false; break; } op *= parseFloat(c.opacity); } if (vis && op > 0.05) txt.push(t); }
    const S = R.combat.sim && R.combat.sim(); return { t: +(R.time.real || 0).toFixed(1), phase: R.state.phase, kind: R.home.kind(), hold: R.state.hold || '', set: R.state.set | 0, ei: S ? S.ei : -1, hp: R.state.hero && R.state.hero.maxHp ? +(R.state.hero.hp / R.state.hero.maxHp).toFixed(2) : null, txt: txt.join('／').slice(0, 160) }; });
  const frames = [], log = []; let k = 0;
  const snap = async (why) => { const f = path.join(OUT, `${TAG}_f${String(k++).padStart(2, '0')}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 70 }); const s = await look(); s.why = why; frames.push([f, s]); log.push(s); };
  await tick(p, 8); await p.waitForTimeout(900); await tick(p, 1); await snap('起動の後 1 秒');
  await p.waitForTimeout(1100); await tick(p, 120); await snap('2 秒見た');
  // 進める：ホームなら主のボタン、章の札なら札に触れる
  await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); if (b) { b.click(); return; } const c = document.querySelector('.kz-card'); if (c) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  const t0 = await p.evaluate(() => window.RIDE.time.real); let lastShot = -9, holdSeen = null, nTeach = 0;
  for (let f = 0; f < SEC * 60; f += 6) { await tick(p, 6); const s = await p.evaluate(() => ({ t: window.RIDE.time.real, hold: window.RIDE.state.hold || '', phase: window.RIDE.state.phase, wait: window.RIDE.ui.waiting() }));
    const tt = s.t - t0;
    if (s.hold && holdSeen === null) { holdSeen = tt; nTeach++; await tick(p, 18); await snap('教えの止め：' + s.hold); }
    if (s.hold && holdSeen !== null && tt - holdSeen > 1.2) { await p.evaluate((h) => { const C = window.RIDE.combat; if (h === 'parry') C.input('touch'); else C.input('flick', h === 'mawari' ? 'L' : 'U'); }, s.hold); holdSeen = null; await tick(p, 12); await snap('答えた後'); }
    if (!s.hold) holdSeen = null;
    if (s.phase === 'over' || s.wait === 'defeat') { await snap('負け'); break; }
    if (tt - lastShot >= 4) { lastShot = tt; await snap('+' + tt.toFixed(0) + '秒'); } }
  const ev = await p.evaluate(() => window.__ev);
  fs.writeFileSync(path.join(OUT, `${TAG}_log.json`), JSON.stringify({ log, ev, errs }, null, 1));
  // 一覧の画（横 6 枚・1 枚 195px）
  const py = `from PIL import Image, ImageDraw, ImageFont\nimport json,sys\nfs=json.load(open(sys.argv[1]))\nf=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)\nn=len(fs);C=6;R=(n+C-1)//C\no=Image.new('RGB',(C*200-5,R*427),'white')\nfor i,(p,lab) in enumerate(fs):\n  im=Image.open(p).resize((195,422));d=ImageDraw.Draw(im);d.rectangle([0,0,195,18],fill=(0,0,0));d.text((4,2),lab,fill=(255,255,255),font=f);o.paste(im,((i%C)*200,(i//C)*427))\no.save(sys.argv[2],quality=80)`;
  fs.writeFileSync('/tmp/k3sheet.py', py); fs.writeFileSync('/tmp/k3sheet.json', JSON.stringify(frames.map(([f, s]) => [f, `${s.t}s ${s.phase}${s.hold ? ' HOLD:' + s.hold : ''} ${s.kind}`])));
  require('child_process').execSync(`python3 /tmp/k3sheet.py /tmp/k3sheet.json ${path.join(OUT, TAG + '_sheet.jpg')}`);
  console.log(JSON.stringify({ frames: frames.length, teach: nTeach, errs: errs.length })); for (const s of log) console.log(s.t, s.why, s.phase, s.kind, s.hold, 'set' + s.set, 'hp' + s.hp, '|', s.txt); console.log(JSON.stringify(ev).slice(0, 1500));
  await b.close(); })();
