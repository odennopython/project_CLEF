// 夜の区画の描画回数・三角形の内訳（映り込みあり／なし、人物あり／なし）。node tools/probe_night.js [q]
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const { p, errs } = await open(b, 960, 540, 1, 'bot=human&seed=7&duel=3&' + (process.argv[2] || ''));
  const r = await p.evaluate(async () => { const L = window.__slice; for (let i = 0; i < 400; i++) L.tick(1 / 60, false); const m = (k) => { L.tick(0, true); return [k, L.info.calls, L.info.tris]; }; const o = [m('all')];
    L.noMirror = true; o.push(m('noMirror')); L.hero.root.visible = false; L.enemy.root.visible = false; o.push(m('noMirror_noChars')); L.noMirror = false; o.push(m('mirror_noChars')); L.hero.root.visible = true; L.enemy.root.visible = true;
    L.night.rain.visible = false; o.push(m('noRain')); L.night.rain.visible = true; return { o, mem: L.mem(), lights: L.night.lightsAll }; });
  console.log(JSON.stringify(r), errs); await b.close(); })();
