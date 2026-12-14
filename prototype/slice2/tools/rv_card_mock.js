// 勝ちの結果の札の見た目の案（RV、docs/175 §9）：node tools/rv_card_mock.js [stage=1]。devKill で通して、勝った後 0.5 秒の画（UI を隠す）を背に、札を 2D の canvas で組む（案の画。本番の作りは js/share.js に移す予定）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const [stg = '1'] = process.argv.slice(2), OUT = path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'rv');
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&autostart&bot=human&seed=7&q=high&noteach`, { init: Q.seed(Q.PROG({ cleared: { 1: 1 } }), Q.META()) }); const p = r.p; await Q.wait(p, 1000);
  await p.evaluate(() => { const R = window.RIDE; window.__c = { clr: null, t0: null, k: 0, pf: 0, p: 0 }; R.bus.on('duel:start', () => { if (window.__c.t0 == null) window.__c.t0 = R.time.real; }); R.bus.on('stage:clear', () => { window.__c.clr = R.time.real; }); R.combat.bot(true, 'human');
    R.bus.on('k', (e) => { if (!e) return; if (e.type === 'kill' || e.type === 'enemyDown') window.__c.k++; if (e.type === 'parry') { window.__c.p++; if (e.perfect) window.__c.pf++; } }); });
  for (let i = 0; i < 4000; i++) { if (await p.evaluate(() => window.__c.clr != null)) break; if (i % 30 === 0) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive|clear/.test(S.mode)) S.devKill(); }); await Q.tick(p, 3, i % 4 === 3); }
  for (let j = 0; j < 300; j++) { if (await p.evaluate(() => window.RIDE.time.real - window.__c.clr >= 0.55)) break; await Q.tick(p, 1, false); }
  await p.evaluate(() => { const u = document.getElementById('ui'); if (u) u.style.visibility = 'hidden'; for (const e of document.querySelectorAll('.kz-exit,.kz-dots')) e.style.visibility = 'hidden'; }); await Q.tick(p, 1, true);
  const bg = (await (p.shellPage || p).screenshot({ type: 'png' })).toString('base64');
  const info = await p.evaluate(() => { const R = window.RIDE, S = R.stages, W = R.swords, eq = W && W.equipped ? W.equipped() : null, h = R.home;
    return { n: S && S.n, name: (h && h.stageName ? h.stageName(S.n) : 'ステージ ' + (S && S.n)) + '　' + ({ 1: '凪の坂', 2: '西日の通り', 3: '河川敷と鉄橋', 4: '灯の消える街' }[S && S.n] || ''), sets: (R.state && R.state.sets) || 11, blade: eq ? (eq.name || eq.id) : '', tier: eq && W.TIERS ? (W.TIERS[eq.tier] || {}).name || '' : '', c: window.__c, t: window.__c.clr - window.__c.t0 }; });
  console.log(JSON.stringify(info));
  fs.writeFileSync(path.join(require('os').tmpdir(), 'rvcard_bg.png'), Buffer.from(bg, 'base64'));
  // 札を組む（1080×1920。字は遊びの明朝・ゴシック）
  const out = await p.evaluate(async ({ bg, info }) => { await document.fonts.ready; const im = new Image(); im.src = 'data:image/png;base64,' + bg; await im.decode();
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const MIN = getComputedStyle(document.body).getPropertyValue('--f-min') || 'serif', GOT = getComputedStyle(document.body).getPropertyValue('--f-got') || 'sans-serif';
    g.fillStyle = '#121019'; g.fillRect(0, 0, W, H);
    const ih = 1400, s = Math.max(W / im.width, ih / im.height), dw = im.width * s, dh = im.height * s; g.save(); g.beginPath(); g.rect(0, 0, W, ih); g.clip(); g.drawImage(im, (W - dw) / 2, (ih - dh) / 2 - 60, dw, dh); g.restore();
    const gr = g.createLinearGradient(0, ih - 520, 0, ih); gr.addColorStop(0, 'rgba(18,16,25,0)'); gr.addColorStop(1, 'rgba(18,16,25,1)'); g.fillStyle = gr; g.fillRect(0, ih - 520, W, 520);
    g.fillStyle = 'rgba(250,246,238,.92)'; g.font = `500 44px ${MIN}`; g.textBaseline = 'top'; g.fillText('風切', 64, 64); g.font = `500 22px ${GOT}`; g.fillStyle = 'rgba(250,246,238,.7)'; g.fillText('KAZEKIRI', 66, 122);
    const L = 72; let y = ih - 250; g.fillStyle = 'rgba(250,246,238,.75)'; g.font = `500 34px ${GOT}`; g.fillText(info.name, L, y);
    y += 56; g.fillStyle = '#faf6ee'; g.font = `500 120px ${MIN}`; g.fillText(`${info.sets}`, L, y); const w1 = g.measureText(`${info.sets}`).width; g.font = `500 40px ${GOT}`; g.fillStyle = 'rgba(250,246,238,.75)'; g.fillText(`人に勝って、クリア`, L + w1 + 20, y + 66);
    const mm = Math.floor(info.t / 60), ss = Math.floor(info.t % 60);
    const cells = [['時間', `${mm}:${String(ss).padStart(2, '0')}`], ['一拍', `${info.c.pf || 0}`], ['弾き', `${info.c.p || 0}`]];
    y = ih + 40; g.strokeStyle = 'rgba(250,246,238,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(L, y); g.lineTo(W - L, y); g.stroke();
    cells.forEach(([lb, v], i) => { const x = L + i * ((W - 2 * L) / 3); g.fillStyle = 'rgba(250,246,238,.6)'; g.font = `500 30px ${GOT}`; g.fillText(lb, x, y + 40); g.fillStyle = '#faf6ee'; g.font = `500 76px ${MIN}`; g.fillText(v, x, y + 86); });
    y += 230; g.beginPath(); g.moveTo(L, y); g.lineTo(W - L, y); g.stroke();
    g.fillStyle = 'rgba(250,246,238,.6)'; g.font = `500 30px ${GOT}`; g.fillText('刀', L, y + 44); g.fillStyle = '#faf6ee'; g.font = `500 52px ${MIN}`; g.fillText(info.blade || '—', L + 70, y + 34); if (info.tier) { g.fillStyle = '#ffd36a'; g.font = `500 28px ${GOT}`; g.fillText(info.tier, L + 80 + g.measureText(info.blade).width * 52 / 28, y + 48); }
    g.fillStyle = 'rgba(250,246,238,.45)'; g.font = `500 26px ${GOT}`; const d = new Date(); g.fillText(`${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, L, H - 96); g.textAlign = 'right'; g.fillText('#KAZEKIRI', W - L, H - 96);
    return c.toDataURL('image/png'); }, { bg, info });
  fs.writeFileSync(path.join(OUT, 'card_mock.png'), Buffer.from(out.split(',')[1], 'base64')); console.log(r.errs.length ? r.errs.slice(0, 3) : 'ok'); await b.close(); })();
