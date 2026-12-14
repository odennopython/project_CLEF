// i18n_tour.js（LC、docs/174 §6 の門）：英語の画面を一通り開き、画面ごとに ①見えている和文 ②字のはみ出し を数え、並べの画を作る。
//   node tools/i18n_tour.js [出力のフォルダ=shots/i18n] [画面,…] [lang=en]
//   ①：見えている文字のノード・aria-label・title・alt・placeholder の和文と和文の約物（data-i18n="keep" の中は除く）と、訳の無い字 R.i18n.miss（DOM と canvas。街の看板は js/i18n.js が除く）。
//   ②：見えている字の要素で、画面の左右の外へ出た物／overflow:hidden・ellipsis で切れた物／縦組みで下へ出た物、字が親の枠を越えた物（ボタン・札の中）。
//   出力：<出力>/<画面>.png（390×844、倍率 1）、<出力>/sheet.jpg（並べ）、<出力>/tour.json。和文・はみ出しが 1 つでもあれば終了の値 1。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const OUT = path.resolve(process.argv[2] || path.join(SLICE2, 'shots', 'i18n')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[3] ? process.argv[3].split(',') : null, LANG = process.argv[4] || 'en';
const PROG = (o) => JSON.stringify(Object.assign({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 1, deaths: 2, maxSet: 11, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 }, shown: { cut: 1, mawari: 1, kaze: 1 }, ring: { best: 7, fights: 12, tries: 3, deaths: 3 } }, o));
const MID = PROG({ cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 } });
const META = (o) => JSON.stringify(Object.assign({ v: 1, lv: 12, xp: 230, total: 4200, tama: 12400, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 }, o));
const ALLSW = ['mumei', 'kikoku', 'murakumo', 'yata', 'yasakani'];
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const wait = (p, ms) => p.waitForTimeout(ms);
const settle = async (p, n = 30) => { for (let i = 0; i < n; i++) { await tick(p, 2); await wait(p, 30); } };
const clickTxt = (p, sel, re) => p.evaluate(([sel, re]) => { const b = [...document.querySelectorAll(sel)].find((x) => new RegExp(re).test(x.textContent.trim())); if (b) b.click(); return !!b; }, [sel, re]);
const killNext = async (p, n) => { for (let i = 0; i < n; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); } };
const home = async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); };
const SCREENS = {
  home: { q: 'q=low', p: MID, run: home },
  home_fresh: { q: 'q=low', p: null, m: null, run: home },
  settings: { q: 'q=low', p: MID, run: async (p) => { await home(p); await p.evaluate(() => document.querySelector('.kz-home .cfg').click()); await settle(p); } },
  credits: { q: 'q=low', p: MID, run: async (p) => { await home(p); await p.evaluate(() => document.querySelector('.kz-home .cfg').click()); await settle(p, 10); await clickTxt(p, '.kz-set button', '^(Credits|クレジット)|View|表示'); await settle(p); } },
  stages: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await clickTxt(p, '.kz-home .subs button', 'Stage|ステージ'); await settle(p); } },
  hero: { q: 'q=low&sword=kikoku', p: MID, run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.heroScreen && window.RIDE.heroScreen.open('home')); await settle(p); } },
  swords: { q: 'q=low&sword=' + ALLSW.join(','), p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openSwords()); await settle(p); } },
  sword_common: { q: 'q=low', p: MID, run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openDetail('mumei')); await settle(p); } },
  sword_legend: { q: 'q=low&sword=kikoku', p: MID, run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openDetail('kikoku')); await settle(p); } },
  sword_divine: { q: 'q=low&sword=yata', p: MID, run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openDetail('yata')); await settle(p); } },
  forge: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openForge()); await settle(p); } },
  forge_poor: { q: 'q=low', p: MID, m: META({ tama: 30 }), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openForge()); await settle(p); } },
  rates: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.openRates ? window.RIDE.forge.openRates('forge') : window.RIDE.forge.openForge()); await settle(p); await p.evaluate(() => document.querySelectorAll('.kz-rates details').forEach((d) => (d.open = true))); await settle(p, 5); } },
  gacha1: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.demo([3])); for (let i = 0; i < 60; i++) { await tick(p, 6); await wait(p, 60); await p.evaluate(() => { const s = document.querySelector('.kz-show .skip, .kz-gs .skip'); if (s) s.click(); }); if (await p.evaluate(() => !!document.querySelector('.kz-show .res'))) break; } await settle(p, 40); } },
  gacha10: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.forge.demo([0, 0, 1, 0, 2, 0, 0, 1, 0, 4])); for (let i = 0; i < 80; i++) { await tick(p, 6); await wait(p, 60); await p.evaluate(() => { const s = document.querySelector('.kz-show .skip, .kz-gs .skip'); if (s) s.click(); }); if (await p.evaluate(() => !!document.querySelector('.kz-show .res'))) break; } await settle(p, 40); } },
  shop: { q: 'q=low', p: MID, run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.home.openShop('home')); await settle(p); } },
  dojo: { q: 'q=low', p: PROG({}), run: async (p) => { await home(p); await p.evaluate(() => window.RIDE.dojo.open('home')); await settle(p); } },
  dojo_try: { q: 'q=low&stage=1&dojo=kuzushi&dm=try&autostart', p: PROG({}), run: async (p) => { await tick(p, 8); await settle(p, 60); } },
  pause: { q: 'q=low&stage=1&autostart&seed=7&noteach', p: MID, run: async (p) => { await tick(p, 8); await tick(p, 200); await p.evaluate(() => window.RIDE.home.pause()); await settle(p); } },
  lose: { q: 'q=low&stage=1&autostart&seed=7&noteach', p: MID, m: META({ lv: 7, xp: 30, total: 300, tama: 420, ms: { 5: 1 } }), run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); await p.evaluate(() => { window.RIDE.combat.setPaused(true); window.RIDE.ui.defeat({ onRetry() {} }); }); for (let i = 0; i < 30; i++) { await tick(p, 20); await wait(p, 250); } await wait(p, 900); await tick(p, 1); } },
  clear: { q: 'q=low&stage=1&set=boss&autostart&seed=7&noteach', p: PROG({ cleared: {}, skills: {}, st: { 1: { tries: 1, clears: 0, deaths: 0, maxSet: 11, bestSec: 0 } } }), m: META({ lv: 4, xp: 20, total: 120, tama: 160, first: {}, ms: {} }),
    run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); for (let i = 0; i < 40; i++) { const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break; await tick(p, 30); } await tick(p, 60); await wait(p, 400); for (let i = 0; i < 14; i++) { await tick(p, 30); await wait(p, 120); } await wait(p, 900); await tick(p, 1); } },
  hud: { q: 'q=low&stage=2&autostart&seed=7', p: MID, run: async (p) => { await tick(p, 8); await tick(p, 300); await tick(p, 240); } },
  ring_home: { q: 'q=low&ring', p: PROG({}), run: home },
  tsuji: { q: 'stage=1&end=1&es=42&q=low', p: PROG({}), run: async (p) => { await tick(p, 8); await settle(p, 10); await p.evaluate(() => window.RIDE.end.showTsuji && window.RIDE.end.showTsuji(3)); await settle(p, 30); } },
  tsuji_all: { q: 'stage=1&end=1&es=42&q=low', p: PROG({}), run: async (p) => { await tick(p, 8); await settle(p, 10); await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; window.RIDE.end.showAll().style.visibility = 'visible'; }); await settle(p, 20); } },
};
const probe = (p) => p.evaluate(() => {
  const JA = /[぀-ヿ㐀-鿿！-｠]/, vw = innerWidth, vh = innerHeight;
  const vis = (e) => { if (!e || !e.isConnected) return false; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && b.bottom > 0 && b.top < vh && b.right > 0 && b.left < vw; };
  const keep = (e) => !!(e && e.closest && e.closest('[data-i18n="keep"]')); const KEEPW = new Set(window.KZ_EN_KEEP || []);
  const ja = new Set(); const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { const t = n.nodeValue.trim(); if (!t || !JA.test(t) || KEEPW.has(t)) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE)$/.test(e.nodeName) || keep(e) || !vis(e)) continue; ja.add(t.slice(0, 60)); }
  for (const e of document.querySelectorAll('[aria-label],[title],[alt],[placeholder]')) { if (keep(e) || !vis(e)) continue; for (const a of ['aria-label', 'title', 'alt', 'placeholder']) { const v = e.getAttribute(a); if (v && JA.test(v)) ja.add('@' + a + ':' + v.slice(0, 60)); } }
  const I = window.RIDE && window.RIDE.i18n, cv = I ? Object.keys(I.miss) : [];   // 訳の無い字（DOM と canvas の両方。街の看板は数えない）
  const over = []; const seen = new Set();
  for (const e of document.querySelectorAll('body *')) { if (over.length > 20) break; if (!e.childNodes.length || ![...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) continue; if (!vis(e) || e.closest('#devp, #stats, #err')) continue;
    const b = e.getBoundingClientRect(), cs = getComputedStyle(e), t = e.textContent.trim().slice(0, 24); if (seen.has(t)) continue;
    const scrollP = (x) => { for (let q = x.parentElement; q; q = q.parentElement) { const s = getComputedStyle(q); if (/scroll|auto/.test(s.overflowX + s.overflowY)) return true; } return false; };
    if ((b.right > vw + 1 || b.left < -1) && !scrollP(e)) { over.push(['off-x', t, Math.round(b.left), Math.round(b.right)]); seen.add(t); continue; }
    if (/vertical/.test(cs.writingMode) && b.bottom > vh + 1 && !scrollP(e)) { over.push(['off-y', t, Math.round(b.top), Math.round(b.bottom)]); seen.add(t); continue; }
    if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis') && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) { over.push(['clip', t, e.scrollWidth + 'x' + e.scrollHeight, e.clientWidth + 'x' + e.clientHeight]); seen.add(t); continue; }
    { const row = e.parentElement && e.parentElement.parentElement && e.parentElement.parentElement.parentElement; let hit = null;   // 隣の釦に字が重なる（店の包みの名と「購入する」など）
      const ink = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); return [...rg.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5); };   // 字の形の箱（釦の触れる広さ・余白ではなく、字そのもの）
      const top = (r) => { const x = Math.min(innerWidth - 1, Math.max(0, (r.left + r.right) / 2)), y = Math.min(innerHeight - 1, Math.max(0, (r.top + r.bottom) / 2)), h = document.elementFromPoint(x, y); return h; };
      if (row) { const mine = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => { const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()]; });
        for (const q of row.querySelectorAll('button, a.act, .buy')) { if (q.contains(e) || e.contains(q) || !vis(q)) continue; const qs = ink(q); if (!qs.length) continue;
          if (!qs.some((r) => { const h = top(r); return h && (q === h || q.contains(h)); })) continue;   // 幕の下に隠れた釦は数えない
          { let sc = null; for (let z = e.parentElement; z; z = z.parentElement) { const st = getComputedStyle(z); if (/scroll|auto/.test(st.overflowY) && z.scrollHeight > z.clientHeight + 2) { sc = z; break; } } if (sc && !sc.contains(q)) continue; }   // 流れる欄の字が、固定の帯（閉じる）の下を通るのは重なりではない
          if (mine.some((a) => qs.some((r) => a.left < r.right - 1 && a.right > r.left + 1 && a.top < r.bottom - 1 && a.bottom > r.top + 1))) { hit = q; break; } } }
      if (hit) { over.push(['hit', t, (hit.textContent || '').trim().slice(0, 16)]); seen.add(t); continue; } }
    const pb = e.closest('button, .pk, .tile, .rw, .pnl, .r, .kz-item'); if (pb && pb !== e && !/vertical/.test(cs.writingMode)) { const q = pb.getBoundingClientRect(); if (b.right > q.right + 2 || b.left < q.left - 2) { over.push(['box', t, Math.round(b.right - q.right)]); seen.add(t); } }
  }
  const texts = []; { const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x; while ((x = w2.nextNode())) { const t = x.nodeValue.trim(); if (t && x.parentElement && !/^(SCRIPT|STYLE)$/.test(x.parentElement.nodeName) && vis(x.parentElement) && !x.parentElement.closest('#devp, #stats, #err')) texts.push(t); } }   // 見えている字の全部（ja の前後の比べ用）
  return { ja: [...ja], miss: cv, over, lang: I ? I.lang : '?', texts };
});
(async () => {
  const b = await launch(), rep = {}, shots = [];
  for (const [name, sc] of Object.entries(SCREENS)) { if (ONLY && !ONLY.includes(name)) continue;
    const store = { 'kazekiri.progress.v1': sc.p, 'kazekiri.meta.v1': sc.m === undefined ? META({}) : sc.m };
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); const o = ${JSON.stringify(store)}; for (const k in o) if (o[k]) localStorage.setItem(k, o[k]); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
    const t0 = Date.now(); const { p, errs } = await open(b, 390, 844, 1, sc.q + '&lang=' + LANG, { init });
    try { await sc.run(p); } catch (e) { errs.push('RUN ' + String(e.message).split('\n')[0]); }
    const f = path.join(OUT, name + '.png'); await p.screenshot({ path: f }).catch(() => {}); shots.push(f);
    const r = await probe(p).catch((e) => ({ err: String(e) })); r.errs = errs.slice(0, 4); r.sec = Math.round((Date.now() - t0) / 1000); rep[name] = r;
    console.log(name.padEnd(13), 'ja', (r.ja || []).length, 'miss', (r.miss || []).length, 'over', (r.over || []).length, r.errs.length ? 'errs ' + r.errs.length : '', (r.ja || []).slice(0, 4).join(' | '), JSON.stringify((r.over || []).slice(0, 3)));
    await p.context().close().catch(() => p.close()); }
  await b.close();
  fs.writeFileSync(path.join(OUT, 'tour.json'), JSON.stringify(rep, null, 1));
  try { execFileSync('python3', [path.join(__dirname, 'i18n_sheet.py'), OUT, ...shots]); } catch (e) { console.log('sheet', e.message.split('\n')[0]); }
  const bad = Object.values(rep).reduce((a, r) => a + (r.ja || []).length + (r.miss || []).length + (r.over || []).length, 0);
  console.log('合計（和文＋訳の無い字＋はみ出し）', bad); process.exitCode = bad ? 1 : 0;
})();
