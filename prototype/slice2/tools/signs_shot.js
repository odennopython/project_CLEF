// 道しるべ（docs/100 §6、js/signs.js）の確かめ：seed 7・human・q=high・390×844。T=秒,秒,… の時刻で撮る。DONE=k で「k 組倒した」へ寄せてから撮る（祭りと短冊の見え方）
//   NAME=x T=10,20 node tools/signs_shot.js → shots/signs/<NAME>_<秒>.png・<NAME>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const NAME = process.env.NAME || 'probe', OUT = path.join(SLICE2, 'shots', 'signs'); fs.mkdirSync(OUT, { recursive: true });
  const TS = (process.env.T || '12').split(',').map(Number), DONE = process.env.DONE, DPR = +(process.env.DPR || 1);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, DPR, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); let t = 0; const log = [];
  for (const T of TS) {
    while (t < T - 1e-6) { const n = Math.min(60, Math.round((T - t) * 60));
      await p.evaluate(([n, d, hp]) => { const L = window.__slice; if (d !== null) L.R.bus.emit('set:clear', { set: d - 1, of: 11 }); for (let i = 0; i < n; i++) { if (hp !== null && L.R.combat.sim()) L.R.combat.sim().p.P = 100 - hp; L.tick(1 / 60, i === n - 1); } }, [n, DONE != null ? +DONE : null, process.env.HP != null ? +process.env.HP : null]); t += n / 60; }
    const m = await p.evaluate(() => { const L = window.__slice, s = L.present.signs, S = L.R.combat.sim(), e = L.R.state.enemy;
      return { done: s.st.done, tanz: +s.st.tanz.toFixed(2), festD: Math.round(s.st.festD), mode: S && S.mode, posture: e ? +e.posture.toFixed(2) : null, info: L.info, wind: +L.R.windLevel.toFixed(2), vital: L.R.ui.vital,
        hs: (() => { const cam = L.cam.camera || L.camera, v = L.hero.board.getWorldPosition(new (cam.position.constructor)()).project(cam); return [Math.round((v.x * 0.5 + 0.5) * innerWidth), Math.round((0.5 - v.y * 0.5) * innerHeight)]; })(),
        es: (() => { const cam = L.cam.camera || L.camera, v = L.enemy.chest(new (cam.position.constructor)()).project(cam); return [Math.round((v.x * 0.5 + 0.5) * innerWidth), Math.round((0.5 - v.y * 0.5) * innerHeight)]; })(),
        crack: L.enemy && L.enemy.own.uCrack ? L.enemy.own.uCrack.value.toArray().map((v) => +v.toFixed(2)) : null, board: L.hero.own.uBoard.value.toArray().map((v) => +v.toFixed(2)) }; });
    m.t = T; log.push(m); await p.screenshot({ path: path.join(OUT, `${NAME}_${T}.png`) }); }
  fs.writeFileSync(path.join(OUT, NAME + '.json'), JSON.stringify({ errs, log }, null, 1)); console.log(JSON.stringify({ errs, log })); await b.close(); })();
