// 通し試験（docs/115）：保存が再読み込みで消えないか（進行 kazekiri.progress.v1・成長 kazekiri.meta.v1・刀 swords.js の鍵・設定）。node tools/qa_save.js   環境変数 QA_OUT
//   1 回目：ステージ 1 クリア済みの保存で開き、遊びの口で 経験値・玉鋼を足す → 一振り打つ（演出は閉じる）→ 打った刀を装備 → 設定の画質を「低」に。
//   読み直し（同じページを reload。localStorage はそのまま）→ Lv・経験値・玉鋼・持ち物・装備・研ぎ・天井の数え・進行（クリア・技）・設定が同じか。
//   2 回目：さらに「進行を消す」相当（R.stages の保存を空にする）をしても、成長と刀は残るか（設定の文言「Lv・玉鋼・刀は残ります」）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const out = []; const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
const init = `(() => { if (sessionStorage.getItem('kz-qa-init')) return; try { localStorage.clear(); sessionStorage.setItem('kz-qa-init', '1'); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, st: { 3: { tries: 1, clears: 0, deaths: 1, maxSet: 4, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } catch (e) {} })();`;
const snap = (p) => p.evaluate(() => { const R = window.RIDE, W = R.swords, F = R.forge, M = R.meta, S = R.stages, sw = W.state();
  let settings = null; try { settings = JSON.parse(localStorage.getItem('kazekiri.settings.v1')); } catch (e) { /* */ }
  return { lv: M.lv(), xp: M.xp(), tama: M.tama(), own: W.owned().map((s) => s.id + '+' + s.togi + 'x' + s.n).sort().join(','), eq: W.equipped().id, ceil: { cK: sw.cK, cJ: sw.cJ, tK: sw.tK, tJ: sw.tJ },
    cleared: Object.keys(S.progress.cleared).filter((k) => S.progress.cleared[k]).join(','), skills: Object.keys(S.progress.skills).filter((k) => S.progress.skills[k]).join(','), st3: S.progress.st[3] ? S.progress.st[3].maxSet : null, q: settings && settings.q,
    keys: Object.keys(localStorage).sort().join(',') }; });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const diff = (a, b, skip = []) => Object.keys(a).filter((k) => !skip.includes(k) && JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => k + ': ' + JSON.stringify(a[k]) + ' → ' + JSON.stringify(b[k]));
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, 'seed=7', { init }); await tick(p, 8); await p.waitForTimeout(800);
  const s0 = await snap(p);
  await p.evaluate(() => { const R = window.RIDE; R.meta.add('xp', 400, 'kill'); R.meta.add('tama', 1500, 'kill'); });
  const bought = await p.evaluate(() => { const r = window.RIDE.forge.buy(1); const sh = window.RIDE.forge.cur && window.RIDE.forge.cur(); if (sh) sh.end(true); return r && r.ok ? r.res.map((x) => x.id) : r; });
  // 装備は、引いた刀に左右されない形（引いたのが無銘のかぶりだと装備が変わらず落ちていた）：まだ持っていない刀を直接足して装備する
  const eq = await p.evaluate(() => { const W = window.RIDE.swords, s = W.TABLE.find((x) => x.id !== 'mumei' && !W.has(x.id)); if (!s) return false; W.add(s.id); return W.equip(s.id) ? s.id : false; });
  await p.evaluate(() => { try { const k = 'kazekiri.settings.v1', o = JSON.parse(localStorage.getItem(k) || '{}'); o.q = 'low'; localStorage.setItem(k, JSON.stringify(o)); } catch (e) { /* */ } });
  await p.waitForTimeout(300); const s1 = await snap(p);
  await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); await tick(p, 8); await p.waitForTimeout(800);
  const s2 = await snap(p); const d12 = diff(s1, s2);
  log('reload', { before: s0, set: s1, bought, equip: eq, after: s2, lost: d12, ok: !d12.length && s1.lv > s0.lv && s1.tama !== s0.tama && s1.eq !== 'mumei' && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 });
  // 進行だけ消す（設定の「進行を消す」と同じ鍵を消す）→ 成長と刀は残る
  await p.evaluate(() => localStorage.removeItem('kazekiri.progress.v1'));
  await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); await tick(p, 8); await p.waitForTimeout(800);
  const s3 = await snap(p); const d23 = diff(s2, s3, ['cleared', 'skills', 'st3', 'keys']);
  log('erase_progress', { after: s3, lostOther: d23, progressGone: !s3.cleared || s3.cleared === '', ok: !d23.length && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_save.json'), JSON.stringify(out, null, 1)); await b.close();
})();
