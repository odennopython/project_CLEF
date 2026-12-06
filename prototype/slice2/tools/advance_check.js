// 次のステージへの接続の検査（docs/78 §38）：各ステージのタイトルで R.stages.advance({ stage: n }) を呼び、どこへ読み直すかを見る（ステージ 4 が無い場合も、defs[4] を消して確かめる）。
//   node tools/advance_check.js   ・環（?ring）の途中で advance を呼ぶとタイトルへ（読み直さない）。
const { open, launch } = require('./harness');
(async () => {
  const b = await launch(); const rows = [];
  const cases = [[1, false], [2, false], [3, false], [3, true], [4, false], [5, false], ['ring', false]];
  for (const [n, drop4] of cases) {
    const isRing = n === 'ring';
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&' + (isRing ? 'ring' : 'stage=' + n), { init: `try { localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, st: {}, skills: { mawari: 1, kazenori: 1 }, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } catch (e) {}` });
    const before = await p.evaluate(([n2, drop]) => { const S = window.RIDE.stages; if (drop) delete S.defs[4]; const has4 = !!S.defs[4]; window.__navTo = null; try { S.advance({ stage: n2 === 'ring' ? 1 : n2 }); } catch (e) { return { err: e.message }; } return { has4, phase: window.RIDE.state.phase }; }, [n, drop4]).catch((e) => ({ err: e.message }));
    await p.waitForTimeout(1500);
    const url = p.url().replace(/^.*index\.html/, '');
    rows.push({ from: isRing ? 'ring' : n + (drop4 ? '（defs[4] なし）' : ''), to: url || '(動かず)', ring: isRing, before, errs: errs.slice(0, 2) }); console.log(JSON.stringify(rows[rows.length - 1]));
    await p.context().close();
  }
  await b.close();
})();
