// 命 ＋N の流れを数で追う（RV、docs/183）：node tools/rv_life_trace.js [刀=kunikuzushi] [stage=1] [duel=6] [名]
//   倒れる（傷 60 倍）→ 起き上がる／負け → 「もう一度」（区切りから）→ また倒れる → 負け → 続きの品（復活の札）→ また倒れる、を通して、
//   各所で lifeLeft・lifeUsed（回数）・ei・出来事（revive・defeat）を記録する。直す前と後で同じ道具を回して比べる
const Q = require('./qa_lib');
const [sw = 'kunikuzushi', stg = '1', duel = '6', name = sw] = process.argv.slice(2);
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, `stage=${stg}&duel=${duel}&autostart&bot=masher&seed=3&q=low&noteach&sword=${sw}&cont=1` + (process.env.RVQ || ''), { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1 } }), Q.META()) }); const p = r.p; await Q.wait(p, 800);
  await p.evaluate(() => { const R = window.RIDE; R.combat.CFG.K.dmg = 60; window.__ev = []; R.bus.on('k', (e) => { if (e && (e.type === 'revive' || e.type === 'defeat' || e.type === 'fightStart')) { const S = R.combat.sim(); window.__ev.push({ t: e.type, ei: S.ei, left: R.combat.lifeLeft(), used: S.lifeUsed }); } }); });
  const st = (tag) => p.evaluate((tag) => { const R = window.RIDE, S = R.combat.sim(), F = R.combat.FIGHTS; return { tag, phase: R.state.phase, ei: S.ei, boss: !!(F[S.ei] && F[S.ei].boss), left: R.combat.lifeLeft(), used: S.lifeUsed, life: (R.swords.mods() || {}).life, revives: S.revives || 0, conts: S.conts || 0, restarts: S.restarts || 0 }; }, tag);
  const log = []; log.push(await st('start')); log.push({ cps: await p.evaluate(() => window.RIDE.combat.FIGHTS.checkpoints) });
  const die = async () => { let t = 0, ph = ''; while (t < 150) { await Q.tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.rv && S.rv.wait && window.RIDE.combat.rvTouch) window.RIDE.combat.rvTouch(); }); } for (let i = 0; i < 30; i++) { await Q.tick(p, 10); await p.waitForTimeout(30); } return ph; };
  const back = async () => { for (let i = 0; i < 60; i++) { await Q.tick(p, 10); await p.waitForTimeout(30); const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'duel' || ph === 'intro') { await Q.tick(p, 30); return ph; } } return null; };
  log.push({ die1: await die() }); log.push(await st('lose1'));
  log.push({ retry: await p.evaluate(() => { const L = document.querySelector('.kz-lose'); return !!(L && L._go && L._go()); }) }); /* 「もう一度」（記録が出た後の進む口＝loseGo） */ log.push({ back: await back() }); log.push(await st('after_retry'));
  log.push({ die2: await die() }); log.push(await st('lose2'));
  log.push({ cont: await p.evaluate(() => window.RIDE.home.loseCont()) }); log.push({ back: await back() }); log.push(await st('after_cont'));
  log.push({ die3: await die() }); log.push(await st('lose3'));
  const ev = await p.evaluate(() => window.__ev);
  console.log(JSON.stringify({ sword: sw, stage: stg, duel, log, ev: ev.filter((e) => e.t !== 'fightStart' || true).map((e) => `${e.t}@${e.ei}:L${e.left}:U${e.used}`).join(' '), errs: r.errs.slice(0, 3) }, null, 0));
  await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
