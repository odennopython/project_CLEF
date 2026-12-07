// 決めの画の撮影（docs/78 §49、docs/89 C-1）：とどめ（一閃・段替わり・落車）の寄せの画を 0.1 秒刻みで撮り、人物が画面に居るか・カメラが世界の当たりに入っていないかを数える。
//   STAGE=3 SEED=7 N=12 NAME=kc_s3 node tools/killcam.js          … 組を bot（expert）に戦わせ、戦いが始まって 1.5〜6 秒の所で S.devKill() で倒す（場所と向きをばらす）。N 回の一閃で終わる
//   STAGE=1 BOSS=1 NAME=kc_b1 node tools/killcam.js               … ボス（set=boss）を段替わりごとに倒す（最後の落車まで）
//   出力：shots/kc/<NAME>/k<番号>_<一閃からの秒>.jpg、sheet.jpg（一閃ごとに 1 行）、log.json（コマごとの数値）
//   数値：hero／foe＝頭と足が画面の内（0〜1）に入っているか、hit＝カメラから二人への線が世界の当たり表（cam.js の occ）に当たったか、inBox＝カメラの位置が当たりの中か
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const STAGE = process.env.STAGE || '1', SEED = +(process.env.SEED || 7), N = +(process.env.N || 10), BOSS = process.env.BOSS === '1', NAME = process.env.NAME || `kc_s${STAGE}${BOSS ? 'b' : ''}`;
const EVERY = +(process.env.EVERY || 0.1), DUR = +(process.env.DUR || 400), Q = process.env.Q || '';
const OUT = path.join(SLICE2, 'shots', 'kc', NAME); fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/\.jpg$/.test(f)) fs.unlinkSync(path.join(OUT, f));
(async () => {
  const b = await launch();
  const { p, errs, loadMs } = await open(b, 390, 844, 1, `q=${process.env.QQ || 'high'}&seed=${SEED}&autostart&bot=expert&stage=${STAGE}${BOSS ? '&set=boss' : ''}${Q ? '&' + Q : ''}`);
  const tick = (n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, draw && i === n - 1); }, [n, draw]);
  const st = () => p.evaluate(() => { const L = window.__slice, R = L.R, S = R.combat.sim(); if (!L.cam) return { phase: 'load', mode: null, cine: false, close: false }; return { phase: R.state.phase, mode: S && S.mode, gt: S ? S.gt : 0, ei: S ? S.ei : -1, cine: !!L.cam.cine && !L.cam.cine.close, close: !!(L.cam.cine && L.cam.cine.close), cineEnd: L.cam.stat.cineEnd || 0, wait: R.ui && R.ui.waiting && R.ui.waiting() }; });
  const kill = () => p.evaluate(() => { const S = window.__slice.R.combat.sim(); return !!(S && S.devKill && S.devKill()); });
  // コマの数値：二人の頭・足を写した位置（0〜1）と、当たり表の結果（cam.js が置く C.stat.kc）
  const probe = () => p.evaluate(() => { const L = window.__slice, T = L.THREE, cam = L.camera, h = L.hero, k = L.present.kill, e = (k && k.e) || L.enemy; cam.updateMatrixWorld(true);
    const pr = (v) => { v.project(cam); return [+(v.x * 0.5 + 0.5).toFixed(3), +(0.5 - v.y * 0.5).toFixed(3), v.z < 1]; };
    const box = (w) => { if (!w || !w.root.visible) return null; const a = pr(w.head(new T.Vector3())), f = pr(w.root.getWorldPosition(new T.Vector3())); const inn = (q) => q[2] && q[0] > 0 && q[0] < 1 && q[1] > 0 && q[1] < 1; return { head: a, feet: f, inF: inn(a) && inn(f) ? 1 : inn(a) || inn(f) ? 0.5 : 0 }; };
    const c = L.cam.stat.kc || null; const C = L.cam; return { info: L.info ? [L.info.calls, L.info.tris] : null, hero: box(h), foe: box(e), kc: c, cam: cam.position.toArray().map((x) => +x.toFixed(2)), dbg: { cine: C.cine ? (C.cine.close ? 'close' : C.cine.idx) : null, yf: +(C.yawFix || 0).toFixed(3), ext: +(C.ext || 0).toFixed(2), armX: +(C.armX || 0).toFixed(2), armK: +(C.armK || 0).toFixed(2), look: [C.lx, C.ly, C.lz].map((x) => +x.toFixed(2)), win: +(C.win || 0).toFixed(2), fw: +(C.fw || 0).toFixed(2), camYaw: +(L.R.combat.sim().camYaw || 0).toFixed(2), p: [L.R.combat.sim().p.x, L.R.combat.sim().p.z].map((x) => +x.toFixed(2)), e: [L.R.combat.sim().e.x, L.R.combat.sim().e.z].map((x) => +x.toFixed(2)) } }; });
  let t = 0, nIssen = 0, lastCineEnd = 0, fightT0 = -1, killAt = 0, lastEi = -2, shooting = 0, k0 = 0, tailT = 0; const rows = [], log = [], seq = []; let rnd = SEED * 7919 % 233280;
  const R01 = () => ((rnd = (rnd * 9301 + 49297) % 233280) / 233280);
  while (t < DUR && nIssen < N + (BOSS ? 6 : 0)) {
    const s = await st();
    if ((s.phase === 'clear' || s.wait === 'win' || s.close) && !shooting) {   // クリアの後：締めの画（§49）を 0.25 秒ごとに 7 秒
      const row = []; for (let q = 0; q < 28; q++) { await tick(14, false); await tick(1, true); const fr = `clear_${(q * 0.25).toFixed(2).padStart(5, '0')}.jpg`; await p.screenshot({ path: path.join(OUT, fr), type: 'jpeg', quality: 70 }); const m = await probe(); m.k = 'clear'; m.at = q * 0.25; m.f = fr; log.push(m); row.push(fr); }
      rows.push(row); break; }
    if (s.ei !== lastEi) { lastEi = s.ei; fightT0 = -1; }
    if (['stalk', 'approach', 'attack', 'staggered', 'open', 'broken'].includes(s.mode)) { if (fightT0 < 0) { fightT0 = t; killAt = t + 1.5 + R01() * 4.5; } if (t >= killAt && !shooting) { const ok = await kill(); if (ok) { killAt = 1e9; if (process.env.GRADE) await p.evaluate((g) => window.__slice.R.bus.emit('finish', { grade: g }), process.env.GRADE); } } }
    if (s.cine && !shooting) { shooting = 1; nIssen++; k0 = t; seq.length = 0; }
    if (shooting) {
      await tick(1, true); const fr = `k${String(nIssen).padStart(2, '0')}_${(t - k0).toFixed(1).padStart(4, '0')}.jpg`; await p.screenshot({ path: path.join(OUT, fr), type: 'jpeg', quality: 70 });
      const m = await probe(); m.k = nIssen; m.at = +(t - k0).toFixed(2); m.mode = s.mode; m.ei = s.ei; m.f = fr; log.push(m); seq.push(fr); await tick(Math.round(EVERY * 60) - 1, false);
      if (!s.cine) { tailT += EVERY; if (tailT > 0.35) { shooting = 0; tailT = 0; rows.push(seq.slice()); } } else tailT = 0;
    } else await tick(6, false);
    t += EVERY;
    if (s.wait === 'defeat') { await p.evaluate(() => { const R = window.__slice.R; if (R.combat.retry) R.combat.retry(); }); }
  }
  const fin = await p.evaluate(() => { const L = window.__slice; return { tickErr: L.tickErr || 0, err: (document.getElementById('err') || {}).textContent || '', stats: L.cam.stats(), kcAll: L.cam.stat.kcSum || null }; });
  // まとめ：人物の居ないコマ・当たりに入ったコマ
  const bad = log.filter((m) => !m.hero || m.hero.inF < 1 || (m.foe && m.foe.inF === 0 && m.at < 1.4)), hits = log.filter((m) => m.kc && (m.kc.hit || m.kc.inBox));
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ NAME, STAGE, SEED, loadMs, nIssen, frames: log.length, noHero: log.filter((m) => !m.hero || m.hero.inF < 1).length, hitFrames: hits.length, fin, errs, log }, null, 1));
  try { rows.forEach((r, i) => execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `sheet_k${String(i + 1).padStart(2, '0')}.jpg`), ...r.map((f) => path.join(OUT, f))], { env: Object.assign({}, process.env, { COLS: String(Math.min(12, r.length)), H: '300' }) })); } catch (er) { console.error('sheet', er.message); }
  console.log(JSON.stringify({ NAME, loadMs, nIssen, frames: log.length, noHero: log.filter((m) => !m.hero || m.hero.inF < 1).length, hitFrames: hits.length, badFrames: bad.length, maxCalls: Math.max(0, ...log.map((m) => (m.info ? m.info[0] : 0))), maxTris: Math.max(0, ...log.map((m) => (m.info ? m.info[1] : 0))), errs: errs.slice(0, 6), tickErr: fin.tickErr, err: fin.err.slice(0, 200) }));
  await b.close();
})();
