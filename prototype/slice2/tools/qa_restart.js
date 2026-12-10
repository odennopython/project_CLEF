// qa_restart.js（docs/134）：負けたらステージの 1 戦目から／続きの品で負けた戦いから、の通し。
//   1. ステージ 1 の 7 戦目（組 6）から始め、続きの品 1 つを持って負ける → 負けの画面に「続ける」が出る（撮る）
//   2. 「続ける」→ 負けた組の 1 人目から、体力は満ちて（S.p.P＝0）、品は 0 に
//   3. もう一度負ける → 「続ける」は出ない（この挑戦で使った。撮る）→「もう一度」→ 1 戦目（ei 0）から（撮る）
//   4. ?rl=0：前の区切り（組 6 へ戻る）・品は出ない
//   node tools/qa_restart.js  → shots/rl/qa_restart.json と画
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.join(SLICE2, 'shots', 'rl'); fs.mkdirSync(OUT, { recursive: true });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const st = (p) => p.evaluate(() => { const R = window.RIDE, S = R.combat.sim(); return { phase: R.state.phase, ei: S ? S.ei : -1, set: S && R.combat.FIGHTS[S.ei] ? R.combat.FIGHTS[S.ei].set : -1, hp: S ? +S.p.P.toFixed(1) : -1, contUsed: !!(S && S.contUsed), conts: S ? S.conts || 0 : 0, restarts: S ? S.restarts || 0 : 0, items: R.cont ? R.cont.n() : null, can: R.combat.canCont ? R.combat.canCont() : null }; });
const btns = (p) => p.evaluate(() => [...document.querySelectorAll('.kz-lose .acts button')].map((b) => b.className + ':' + b.textContent.trim()));
const out = []; const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
async function loseNow(p) { let t = 0, ph = ''; while (t < 150) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; }
  if (ph !== 'over') throw new Error('負けに届かない（phase ' + ph + '）'); for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(40); } return +t.toFixed(1); }
async function waitPlay(p) { let s; for (let i = 0; i < 60; i++) { await tick(p, 10); await p.waitForTimeout(40); s = await st(p); if (s.phase === 'duel' || s.phase === 'intro') break; } return s; }
const press = (p, re) => p.evaluate((src) => { const b = [...document.querySelectorAll('.kz-lose .acts button')].find((x) => new RegExp(src).test(x.textContent)); if (!b) return false; b.click(); return true; }, re.source);
(async () => {
  const b = await launch(); let errsAll = [];
  { const { p, errs } = await open(b, 390, 844, 1, 'stage=1&set=7&cpnorm=1&bot=runner&seed=3&q=low&noteach&cont=1');
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; });
    const s0 = await st(p); const t1 = await loseNow(p); const b1 = await btns(p); const lose1 = await st(p);
    await p.screenshot({ path: path.join(OUT, 'lose_cont.png') });
    const pc = await press(p, /続ける/); const s1 = await waitPlay(p);
    await p.screenshot({ path: path.join(OUT, 'cont_play.png') });
    log('cont', { start: s0, t1, buttons: b1, atLose: lose1, pressed: pc, after: s1, ok: b1.some((x) => /^cont\b/.test(x)) && pc && s1.set === s0.set && s1.items === 0 && s1.contUsed && s1.hp === 0 });
    const t2 = await loseNow(p); const b2 = await btns(p); await p.screenshot({ path: path.join(OUT, 'lose_nocont.png') });
    const pa = await press(p, /もう一度/); const s2 = await waitPlay(p); for (let i = 0; i < 20; i++) { await tick(p, 10); await p.waitForTimeout(30); }
    await p.screenshot({ path: path.join(OUT, 'restart_1.png') });
    log('restart', { t2, buttons: b2, pressed: pa, after: s2, ok: !b2.some((x) => /^cont\b/.test(x)) && pa && s2.ei === 0 && s2.set === 0 && !s2.contUsed });
    log('errs', { errs: errs.slice(0, 8) }); errsAll = errsAll.concat(errs); await p.context().close(); }
  { const { p, errs } = await open(b, 390, 844, 1, 'stage=1&set=7&cpnorm=1&bot=runner&seed=3&q=low&noteach&cont=1&rl=0');
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; });
    const s0 = await st(p); await loseNow(p); const b1 = await btns(p); const pa = await press(p, /もう一度/); const s1 = await waitPlay(p);
    log('rl0', { start: s0, buttons: b1, after: s1, ok: !b1.some((x) => /^cont\b/.test(x)) && s1.set === 5 });
    errsAll = errsAll.concat(errs); await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'qa_restart.json'), JSON.stringify(out, null, 1)); console.log('errs', errsAll.length); await b.close(); })();
