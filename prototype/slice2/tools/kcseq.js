// とどめの画の連続コマ（統括 docs/98 P の見方）：最初の 'finish'（無ければ 'issen'）から、4 ティックごと（1/15 秒）に DUR 秒（既定 1.6）を撮って 1 枚に並べる。
//   各コマで、二人の形（頭〜足、幅は身長の 0.3 倍）の重なり（小さい方に対する割合）と、カメラの寄せの画の番号を測る。
//   NAME=kc_before node tools/kcseq.js → shots/kcseq/<NAME>/sheet.jpg・log.json。AFTER=秒 でその後の最初のとどめ。Q で別の始まり（既定 autostart&bot=human&seed=7&fresh&q=high）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const NAME = process.env.NAME || 'now', DUR = +(process.env.DUR || 1.6), AFTER = +(process.env.AFTER || 0), OUT = path.join(SLICE2, 'shots', 'kcseq', NAME); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); let found = null, t = 0;
  while (!found && t < 200) { found = await p.evaluate((late) => { const L = window.__slice, S0 = L.R.combat.sim(); window.__le = window.__le || 0; for (let i = 0; i < 4; i++) { L.tick(1 / 60, i === 3); const S = L.R.combat.sim(); if (!S) continue; if (S.events.length < window.__le) window.__le = 0; while (window.__le < S.events.length) { const e = S.events[window.__le++]; if (late && (e.type === 'finish' || e.type === 'issen')) return e.type; } } return null; }, t >= AFTER); t += 4 / 60; }
  const files = [], log = [];
  for (let k = 0; k <= Math.round(DUR * 15); k++) {
    const m = await p.evaluate((first) => { const L = window.__slice; if (!first) for (let i = 0; i < 4; i++) L.tick(1 / 60, i === 3); else L.tick(0, true);
      const cam = L.camera, V = (x, y, z) => new (cam.position.constructor)(x, y, z), pr = (v) => { const q = v.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5]; };
      const box = (r) => { const p0 = r.getWorldPosition(V()), h = pr(p0.clone().setY(p0.y + 1.6)), f = pr(p0), hs = f[1] - h[1], hw = hs * 0.3 * 0.5 / cam.aspect, cx = (h[0] + f[0]) / 2; return [cx - hw, cx + hw, h[1], f[1]]; };
      const a = box(L.hero.root), e = box(L.enemy.root), ow = Math.max(0, Math.min(a[1], e[1]) - Math.max(a[0], e[0])), oh = Math.max(0, Math.min(a[3], e[3]) - Math.max(a[2], e[2])), ar = (q) => (q[1] - q[0]) * (q[3] - q[2]);
      const cn = L.cam.cine; return { ov: +(ow * oh / Math.max(1e-6, Math.min(ar(a), ar(e)))).toFixed(2), idx: cn ? cn.idx : null, hx: +((a[0] + a[1]) / 2).toFixed(2), ex: +((e[0] + e[1]) / 2).toFixed(2), slow: +(L.R.combat.sim().slowScale || 1).toFixed(2), occ: (() => { const o = L.occ && L.occ(); return o && o.charPx > 300 ? +o.ratioD.toFixed(3) : null; })() }; }, k === 0);
    const fn = path.join(OUT, `f${String(k).padStart(2, '0')}.jpg`); await p.screenshot({ path: fn, type: 'jpeg', quality: 80 }); files.push(fn); m.t = +(k * 4 / 60).toFixed(2); log.push(m); }
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ NAME, found, errs, log }, null, 1));
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'sheet.jpg'), ...files], { env: { ...process.env, COLS: '13', H: '320' } });
  console.log(JSON.stringify({ NAME, found, at: +t.toFixed(2), log: log.map((m) => `${m.t}:${m.idx}:${m.ov}:${m.hx}/${m.ex}:${m.occ}`).join(' '), errs: errs.length })); await b.close(); })();
