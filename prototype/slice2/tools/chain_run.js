// 結線の通し検査（docs/78 §38）：タイトル → ステージ → クリア → 次のステージ（ページの読み直し）→ … → 終幕 → タイトル を、bot が実際のブラウザで流す。
//   node tools/chain_run.js [from=1] [to=5] [seed=7]      環境変数：CLEARED=1,2（保存を先にその状態にする）、LIMIT（全体の実時間の上限・秒、既定 2400）、BOT（既定 human）
//   ・保存は最初に消す（?fresh は付けない＝次のステージへ読み直した後も保存を読む）。bot・seed・manual は読み直しの度に足す（initScript）。
//   ・タイトルは R.ui.go()（触れる）、クリア画面は #ui .res の _go（触れる）、倒れた時は R.ui.go()。毎コマ draw・三角形・テクスチャを測る。
//   出力：ステージごとの（開始時刻・負け数・戦いの数・最大 draw/tris/tex・クリア時の解放）、読み直しの回数、終幕の有無、最後のタイトル、console error/warning。
const { launch, SLICE2 } = require('./harness'), fs = require('fs'), path = require('path');
(async () => {
  const from = +(process.argv[2] || 1), to = +(process.argv[3] || 5), seed = process.argv[4] || '7', bot = process.env.BOT || 'human', LIMIT = +(process.env.LIMIT || 2400);
  const cleared = (process.env.CLEARED || '').split(',').filter(Boolean).map(Number);
  const b = await launch(); const { open } = require('./harness');
  const seedSave = JSON.stringify({ cleared, skills: { mawari: cleared.includes(1) ? 1 : 0, kazenori: cleared.includes(2) ? 1 : 0 }, raw: process.env.RAW || '' });
  const init = `(() => { try { if (!sessionStorage.getItem('__chain')) { sessionStorage.setItem('__chain', '1'); const s = ${seedSave}; localStorage.clear();
      if (s.raw) localStorage.setItem('kazekiri.progress.v1', s.raw === 'none' ? '' : s.raw);
      else if (s.cleared.length) { const c = {}, st = {}; s.cleared.forEach((n) => { c[n] = 1; st[n] = { tries: 1, clears: 1, deaths: 0, maxSet: 11, bestSec: 200 }; }); const sk = {}; if (s.skills.mawari) sk.mawari = 1; if (s.skills.kazenori) sk.kazenori = 1; localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: c, st, skills: sk, shown: { mawari: 1, kaze: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } } } catch (e) {}
    const u = new URL(location.href); let ch = false; for (const [k, v] of [['manual', ''], ['bot', '${bot}'], ['seed', '${seed}'], ['q', 'high']]) if (!u.searchParams.has(k)) { u.searchParams.set(k, v); ch = true; } if (ch) history.replaceState(null, '', u.pathname + u.search); })();`;
  const { p, errs } = await open(b, 390, 844, 1, `stage=${from}` + (process.env.QX ? "&" + process.env.QX : ""), { init });
  const T0 = Date.now(), log = [], per = {}, nav = []; let curN = -1, started = false, endingSeen = false, finalTitle = null, reloads = 0, lastPhase = '', clearedHit = {};
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) { nav.push(f.url().replace(/^.*index\.html/, '')); } });
  const safe = async (fn) => { try { return await p.evaluate(fn); } catch (e) { if (/context|navigat|destroyed|Target/i.test(e.message)) return undefined; throw e; } };
  const say = (m) => { log.push(m); console.log(m); };
  const sec = () => +((Date.now() - T0) / 1000).toFixed(0);
  const step = () => p.evaluate(() => { const L = window.__slice, R = L.R, C = R.combat; const out = {}; if (!window.__skHook) { window.__skHook = 1; window.__sk = {}; R.bus.on('skill', (d) => { window.__sk[d.name] = (window.__sk[d.name] || 0) + 1; }); }
    for (let i = 0; i < 8; i++) { L.tick(1 / 60, i === 7); const S = C.sim(); if (S) { out.seen = (out.seen || 0); } }
    const S = C.sim(), m = L.mem(), res = document.querySelector('#ui .res'), cv = [...document.querySelectorAll('canvas')].some((c) => c.style.zIndex === '30');
    return { n: R.stages.n, phase: R.state.phase, ei: S ? S.ei : -1, losses: S ? S.losses : 0, mode: S && S.mode, wait: R.ui.waiting && R.ui.waiting(), res: !!res && !!res._go, info: L.info, tex: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * (m.corpseAtlasMB ? 3 : 2)).toFixed(1), ending: cv, wind: +(R.windLevel || 0).toFixed(2), skills: R.stages.skills(), unl: R.stages.lastUnlock, rt: S ? +S.rt.toFixed(0) : 0, saved: R.stages.saved(), prog: JSON.stringify(R.stages.progress.cleared), wipe: L.WIPE && L.WIPE.st, sk: window.__sk }; });
  let r, noAdv = 0, lastKey = '';
  while (sec() < LIMIT) {
    try { r = await step(); } catch (e) { if (/context|navigat|destroyed|Target|undefined/i.test(e.message)) { reloads++; await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 120000, polling: 500 }).catch(() => errs.push('timeout after reload')); say(`${sec()}s 読み直し → ${nav[nav.length - 1]}`); started = false; continue; } throw e; }
    const P = per[r.n] = per[r.n] || { t0: sec(), calls: 0, tris: 0, tex: 0, losses: 0, phases: new Set() }; P.calls = Math.max(P.calls, r.info ? r.info.calls : 0); P.tris = Math.max(P.tris, r.info ? r.info.tris : 0); P.tex = Math.max(P.tex, r.tex); P.losses = Math.max(P.losses, r.losses); P.phases.add(r.phase); if (r.sk) { P.sk = P.sk || {}; for (const k in r.sk) P.sk[k] = Math.max(P.sk[k] || 0, r.sk[k]); } P.ei = Math.max(P.ei || 0, r.ei); P.wind = Math.max(P.wind || 0, r.wind);
    if (r.ending) endingSeen = true;
    const key = r.n + ':' + r.phase; if (key !== lastKey) { say(`${sec()}s stage ${r.n} phase ${r.phase} ei ${r.ei} wind ${r.wind} skills ${JSON.stringify(r.skills)} cleared ${r.prog}`); lastKey = key; }
    if (r.phase === 'title' && r.n > to) { say(`${sec()}s 次のステージ ${r.n} のタイトルに着いた（読み直し後）。ここで終わり`); finalTitle = finalTitle || { n: r.n, sec: sec(), cleared: r.prog }; break; }
    if (r.phase === 'title') { if (endingSeen && !finalTitle) { finalTitle = { n: r.n, sec: sec(), cleared: r.prog }; say(`${sec()}s 終幕のあとのタイトル stage ${r.n}`); if (to === 5 || process.env.STOP_AT_TITLE) break; }
      if (!started) { started = true; await safe(() => window.__slice.R.ui.go()); } }
    else if (r.phase === 'over' || r.phase === 'clear') { if (r.phase === 'clear' && r.unl) clearedHit[r.n] = r.unl;
      if (r.res) { const ok = await safe(() => { const el = document.querySelector('#ui .res'); return el && el._go ? el._go() : false; }); if (ok) { say(`${sec()}s クリア画面に触れた stage ${r.n} unlock ${r.unl}`); /* 次のステージへ読み直す所まで流す（r.n > to のタイトルで終わる） */ } } else { await safe(() => window.__slice.R.ui.go()); } }
    else if (r.wait === 'defeat') await safe(() => window.__slice.R.ui.go());
    await p.waitForTimeout(0);
  }
  const out = { wallSec: sec(), reloads, nav, endingSeen, finalTitle, per: Object.fromEntries(Object.entries(per).map(([k, v]) => [k, Object.assign({}, v, { phases: [...v.phases] })])), unlock: clearedHit, errs };
  console.log(log.join('\n')); console.log(JSON.stringify(out, null, 1)); fs.writeFileSync(path.join(SLICE2, 'shots', `chain_${from}_${to}.json`), JSON.stringify(out, null, 1)); await b.close();
})();
