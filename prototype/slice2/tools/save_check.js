// 保存と再開の検査（docs/78 §38）：いろいろな保存（無し・クリア済み・全クリア・壊れた物・読み書き不可）で開き、始まるステージ・解放済みの技・環の入口の点灯・?fresh の初期化を確かめる。
//   node tools/save_check.js   → shots/save_check_*.png（タイトル）と、1 行ずつの結果。落ちたら（pageerror・console error）errs に出る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const KEY = 'kazekiri.progress.v1';
const sv = (o) => JSON.stringify(o);
const full = (cleared, extra) => sv(Object.assign({ v: 1, cleared, st: {}, skills: { mawari: cleared[1] ? 1 : 0, kazenori: cleared[2] ? 1 : 0 }, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, extra || {}));
const CASES = [
  { id: 'none', q: '', store: null },
  { id: 'cleared12', q: '', store: full({ 1: 1, 2: 1 }) },
  { id: 'cleared1_ring7', q: '', store: full({ 1: 1 }, { ring: { best: 7, fights: 38, tries: 4, deaths: 3 } }) },
  { id: 'all5', q: '', store: full({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }) },
  { id: 'fresh_over_saved', q: 'fresh', store: full({ 1: 1, 2: 1 }) },
  { id: 'explicit_stage', q: 'stage=2', store: full({ 1: 1 }) },
  { id: 'garbage', q: '', store: 'garbage{' },
  { id: 'wrongtypes', q: '', store: '{"v":1,"cleared":"x","st":5}' },
  { id: 'half_wrong', q: '', store: '{"v":1,"cleared":{"1":1},"st":{"1":5,"2":null},"skills":"x","shown":3,"ring":7}' },
  { id: 'old_v0', q: '', store: '{"v":0,"cleared":{"1":1},"st":{}}' },
  { id: 'storage_throws', q: '', store: null, throws: true },
];
(async () => {
  const b = await launch(); const out = [];
  for (const c of CASES.filter((x) => !process.env.ONLY || x.id === process.env.ONLY)) {
    const init = `(() => { try { ${c.store === null ? '' : `localStorage.setItem('${KEY}', ${JSON.stringify(c.store)});`} } catch (e) {} ${c.throws ? "const f = () => { throw new Error('blocked'); }; Storage.prototype.getItem = f; Storage.prototype.setItem = f;" : ''} })();`;
    const { p, errs } = await open(b, 390, 844, 1, 'q=low' + (c.q ? '&' + c.q : ''), { init });
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) L.tick(1 / 60, i === 59); });
    const r = await p.evaluate(() => { const R = window.RIDE, S = R.stages, lit = [...document.querySelectorAll('#ui .ring circle')].filter((e) => e.getAttribute('r') === '2.4').length;
      return { stage: S.n, phase: R.state.phase, skills: S.skills(), cleared: Object.keys(S.progress.cleared).join(','), ringBtn: !!document.querySelector('#ui .ring'), lit, saved: S.saved(), next: S.next() }; });
    await p.screenshot({ path: path.join(SLICE2, 'shots', `save_check_${c.id}.png`) });
    out.push(Object.assign({ id: c.id, errs: errs.length ? errs.slice(0, 2) : 0 }, r)); console.log(JSON.stringify(out[out.length - 1])); await p.context().close();
  }
  // 遊んだ結果が保存される：始めから 25 秒遊ぶ（bot）→ 保存を読む → 読み直して（?fresh なし）残っている
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&autostart&bot=human&seed=7&fresh');
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60 * 40; i++) L.tick(1 / 60, i % 8 === 7); });
  const s1 = await p.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  await p.goto(p.url().replace(/&fresh/, '').replace('&autostart', '').replace('&bot=human', ''));
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 120000, polling: 500 });
  const s2 = await p.evaluate((k) => ({ ls: JSON.parse(localStorage.getItem(k) || 'null'), stage: window.RIDE.stages.n, tries: (window.RIDE.stages.progress.st[1] || {}).tries }), KEY);
  console.log(JSON.stringify({ id: 'play_persist', after40s: s1 && s1.st, reload: s2.ls && s2.ls.st, tries: s2.tries, errs: errs.slice(0, 3) }));
  fs.writeFileSync(path.join(SLICE2, 'shots', 'save_check.json'), JSON.stringify(out, null, 1)); await b.close();
})();
