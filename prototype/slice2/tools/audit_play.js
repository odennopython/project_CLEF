// 監査（docs/89）：人の代わりの「指」で遊び、決めた刻みで画を撮る。入力は CDP のタッチ（本物の pointer の経路＝combat.js の bindInput を通る）。
//   NAME=s1_good Q='stage=1&set=1' P=good DUR=60 EVERY=0.5 node tools/audit_play.js
//   P（人）：good＝予兆を見て届く 0.07 秒前に下へはじき、差の中で上へ（上手い人）／bad＝反応が遅く散る・向きを間違える・構えている相手へ斬りかかる（下手な人）
//            mash＝0.12 秒ごとにでたらめな向き（ボタン連打）／idle＝何もしない／bot＝?bot= に任せる（Q に bot=… を入れる）
//   EVERY：何秒ごとに撮るか（ゲームの実時間）。EV=1 で出来事（予兆・弾き・被弾・一閃・倒れ・クリア）の 0.05 秒後も撮る。
//   HIDE=t0,t1：t0 秒で画面を隠し（visibilitychange hidden＋blur）、t1 秒で戻す。RETRY=0 で倒れた後に触れない。
//   出力：shots/audit/<NAME>/f_<秒>.jpg、log.json（出来事の時刻・状態の列）、sheet.jpg（COLS=8 で並べた 1 枚）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const NAME = process.env.NAME || 'play', Q = process.env.Q || 'stage=1', P = process.env.P || 'good', DUR = +(process.env.DUR || 30), EVERY = +(process.env.EVERY || 0.5), EV = process.env.EV === '1';
const HIDE = (process.env.HIDE || '').split(',').filter(Boolean).map(Number), RETRY = process.env.RETRY !== '0', TITLE = process.env.TITLE === '1';
const OUT = path.join(SLICE2, 'shots', 'audit', NAME); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs, loadMs } = await open(b, 390, 844, 1, `q=${process.env.QQ || 'high'}&seed=${process.env.SEED || 7}&${TITLE ? '' : 'autostart&'}${Q}`, { touch: true });
  const cdp = await p.context().newCDPSession(p); const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const flick = async (d) => { const v = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[d]; await tp('touchStart', 195, 640); await tp('touchMove', 195 + v[0] * 14, 640 + v[1] * 14); await tp('touchMove', 195 + v[0] * 40, 640 + v[1] * 40); await tp('touchEnd'); };
  const tap = async () => { await tp('touchStart', 195, 600); await tp('touchEnd'); };
  const st = () => p.evaluate(() => { const L = window.__slice, R = L.R, S = R.combat.sim(), a = S && S.action; return { rt: R.time.real, phase: R.state.phase, wait: R.ui.waiting && R.ui.waiting(), mode: S && S.mode, gt: S ? S.gt : 0, ei: S ? S.ei : -1, P: S ? +S.p.P.toFixed(0) : 0, B: S ? +S.e.B.toFixed(0) : 0,
    act: a && !a.resolved ? { id: a.id, T: a.T, t0: a.t0 } : null, cw: S ? S.counterUntil - S.gt : 0, cut: S ? !!(S.cuttable && S.cuttable()) : false, d: S ? +S.dirPE().d.toFixed(2) : 0, hold: S && S.hold && S.hold.kind, wind: +(R.windLevel || 0).toFixed(2), paused: !!R.state.paused, losses: S ? S.losses : 0 }; });
  const tick = (n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice, out = []; for (let i = 0; i < n; i++) { L.tick(1 / 60, draw && i === n - 1); } return out; }, [n, draw]);
  const evlog = []; let lastEv = 0; const grab = () => p.evaluate((le) => { const S = window.__slice.R.combat.sim(); if (!S) return { le, ev: [] }; while (S.events.length < le) le -= 100; if (le < 0) le = 0; const ev = S.events.slice(le).map((e) => ({ t: e.type, rt: +(e.rt || 0).toFixed(2), ei: e.ei, n: e.name, sh: e.shape, k: e.kind })); return { le: S.events.length, ev }; }, lastEv);
  let t = 0, nextShot = 0, plan = null, mashT = 0, upT = 0, seen = -1, defT = -1, hidden = false, shots = [], states = [], evShot = 0, lastFlickAt = -9;
  const rnd = (() => { let s = +(process.env.SEED || 7) * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); })();
  const shoot = async (tag) => { const f = `f_${t.toFixed(2).padStart(6, '0')}${tag ? '_' + tag : ''}.jpg`; await tick(1, true); await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 72 }); shots.push(f); };
  if (TITLE) { await tick(30, true); await shoot('title'); await tap(); }
  while (t < DUR) {
    const s = await st();
    if (HIDE.length && !hidden && t >= HIDE[0] && t < HIDE[1]) { hidden = true; await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); }); await shoot('hidden'); }
    if (hidden && t >= HIDE[1]) { hidden = false; await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); }); await shoot('shown'); }
    if (!hidden) {
      if (s.wait === 'defeat') { if (defT < 0) defT = t; if (RETRY && P !== 'idle' && t - defT > 1.6) { await tap(); defT = -1; } } else defT = -1;
      if (s.wait === 'win' && RETRY && P !== 'idle') { /* クリア画面：2.5 秒見てから触れる */ if (!s._w) { } }
      if (s.phase === 'duel' || s.phase === 'intro') {
        if (P === 'mash') { if (t >= mashT) { mashT = t + 0.12; await flick('DULR'[Math.floor(rnd() * 4)]); } }
        else if (P === 'good' || P === 'bad') {
          const good = P === 'good';
          if (s.hold) { if (t - lastFlickAt > (good ? 0.4 : 0.9)) { lastFlickAt = t; await flick(s.hold === 'parry' ? 'D' : s.hold === 'mawari' ? 'R' : 'U'); } }
          else if (s.mode === 'broken') { if (t - upT > (good ? 0.25 : 0.7)) { upT = t; await flick('U'); } }
          else if (s.act && s.act.id !== seen) { seen = s.act.id; const lead = good ? 0.07 + (rnd() - 0.5) * 0.04 : 0.07 + (rnd() - 0.35) * 0.55; const wrong = !good && rnd() < 0.22; const lapse = !good && rnd() < 0.1; plan = { at: s.act.T - lead, dir: lapse ? null : wrong ? 'ULR'[Math.floor(rnd() * 3)] : 'D', id: s.act.id }; }
          if (plan && s.act && plan.id === s.act.id && s.gt >= plan.at) { const d = plan.dir; plan = null; if (d) { lastFlickAt = t; await flick(d); } }
          else if (!s.act && (s.cw > 0.05 || s.cut) && t - upT > (good ? 0.3 : 0.6) && (good || rnd() < 0.5)) { upT = t; await flick('U'); }
          else if (!good && !s.act && !s.cut && s.d < 3.6 && (s.mode === 'stalk' || s.mode === 'approach') && t - upT > 0.8 && rnd() < 0.05) { upT = t; await flick('U'); }   // 構えている相手へ斬りかかる
        }
      }
    }
    await tick(2, false); t += 2 / 60;
    const g = await grab(); lastEv = g.le; for (const e of g.ev) { evlog.push(Object.assign({ at: +t.toFixed(2) }, e)); if (EV && ['tell', 'parry', 'perfect', 'hit', 'issen', 'defeat', 'victory', 'block', 'cut', 'mikiri', 'deflected'].includes(e.t) && t - evShot > 0.15) { evShot = t; await tick(3, false); t += 3 / 60; await shoot(e.t); } }
    if (t >= nextShot) { nextShot += EVERY; await shoot(s.phase === 'clear' ? 'clear' : s.wait === 'defeat' ? 'def' : ''); states.push(Object.assign({ at: +t.toFixed(2) }, s)); }
    if (s.phase === 'clear' && process.env.STOPCLEAR === '1' && !s._c) { for (let k = 0; k < 6; k++) { await tick(30, false); t += 0.5; await shoot('clear'); } break; }
  }
  const fin = await p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(); return { phase: L.R.state.phase, ei: S && S.ei, losses: S && S.losses, stats: S && S.stats, tickErr: L.tickErr || 0, err: document.getElementById('err').textContent.slice(0, 500), info: L.info }; });
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ NAME, Q, P, DUR, loadMs, fin, errs, states, ev: evlog }, null, 1));
  try { const pick = shots.length > 48 ? shots.filter((_, i) => i % Math.ceil(shots.length / 48) === 0) : shots; execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'sheet.jpg'), ...pick.map((f) => path.join(OUT, f))], { env: Object.assign({}, process.env, { COLS: process.env.COLS || '8', H: process.env.H || '420' }) }); } catch (e) { console.error('sheet', e.message); }
  console.log(JSON.stringify({ NAME, loadMs, fin: { phase: fin.phase, ei: fin.ei, losses: fin.losses, stats: fin.stats, tickErr: fin.tickErr, err: fin.err }, errs: errs.slice(0, 8), shots: shots.length, ev: evlog.length }));
  await b.close();
})();
