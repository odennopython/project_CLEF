// 予兆の読み（範囲を表示しない形、docs/78 §13）：技を決め打ちで出させ、遊びのカメラの連続コマを撮る。node tools/tells.js [duel=1] [技=kesa,thrust,sweep,rush]
//  技ごとに 予兆の 25%／60%／着弾の 150ms 前（きらり）／40ms 前 の 4 コマ。相手のまわりを切り出して並べる（輪郭で読めるかを目で見る用）。
//  最後に 弾き → 差（相手の彩度が落ちる）、欲張る相手（duel=3）なら 立ち直りの予兆（色が戻り、得物が明滅）も撮る。
//  出力：shots/tells_d<duel>.jpg（横に並べた 1 枚）、shots/tells_d<duel>.json（コマごとの効果の数・彩度）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), moves = (process.argv[3] || 'kesa,thrust,sweep,rush').split(',');
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&duel=${duel}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const files = [], rows = []; let n = 0;
  const snap = async (label) => { const r = await p.evaluate(() => { const L = window.__slice, T = L.THREE; L.tick(1 / 60, true); const e = L.enemyNow ? L.enemyNow() : L.R.enemy, cam = L.camera, [w, h] = L.css, pr = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
      const f = e.root.getWorldPosition(new T.Vector3()), hd = e.head(new T.Vector3()), S = L.R.combat.sim(), own = e.own; return { feet: pr(f), head: pr(hd), cnt: L.fx.count(), desat: own && own.uDesat ? +own.uDesat.value.toFixed(3) : null, mode: S.mode, k: L.R.state.tell ? +L.R.state.tell.k.toFixed(2) : null, glint: !!L.R.state.tellGlint, left: S.action ? +(S.action.T - S.gt).toFixed(3) : null }; });
    const f = path.join(SLICE2, 'shots', `_tl_${n++}.png`), cy = (r.feet[1] + r.head[1]) / 2, hh = Math.max(120, (r.feet[1] - r.head[1]) * 1.9), cx = (r.feet[0] + r.head[0]) / 2;
    await p.screenshot({ path: f, clip: { x: Math.max(0, Math.min(390 - hh * 0.8, cx - hh * 0.4)), y: Math.max(0, Math.min(844 - hh, cy - hh * 0.5)), width: Math.min(390, hh * 0.8), height: Math.min(844, hh) } });
    files.push(f); rows.push(Object.assign({ label }, r)); };
  await until("S.mode === 'stalk'", 1200);
  for (const mv of moves) {
    await until("S.mode === 'stalk' || S.mode === 'approach'", 1500);
    await act(`S.action = null; S.mode = 'approach'; S.modeStart = S.gt; S.modeUntil = S.gt + 1.6; S.queue = ['${mv}'];`);
    if (!(await until(`S.action && S.action.name === '${mv}'`, 400))) { rows.push({ label: mv, error: 'not started' }); continue; }
    for (const [u, tag] of [[0.25, '25%'], [0.6, '60%']]) { await until(`S.gt >= S.action.t0 + (S.action.T - S.action.t0) * ${u} - 1 / 60`, 300); await snap(`${mv} ${tag}`); }
    await until('S.gt >= S.action.T - 0.15 - 1 / 60', 300); await snap(`${mv} -150ms`);
    await until('S.gt >= S.action.T - 0.04 - 1 / 60', 300); await snap(`${mv} -40ms`);
    if (/rush|sweep|pierce/.test(mv)) await act("S.flick('R')");   // 赤い技は横へ避ける（負けない）
    else await act("S.flick('D')");
    await until("S.mode !== 'attack'", 400);
  }
  // 差：届く直前に弾く → よろけ（相手の彩度が落ちる）。欲張る相手なら差の終わり際（立ち直りの予兆）も
  await until("S.action && !S.action.resolved && !S.action.peril && S.gt >= S.action.T - 0.05", 3000); await act("S.flick('D')");
  await until("S.mode === 'staggered'", 120); await p.evaluate(() => { for (let i = 0; i < 12; i++) window.__slice.tick(1 / 60, false); }); await snap('差 0.2s');
  const greed = await act('return !!S.E.greed');
  if (greed) { await until('S.mode !== "staggered" || S.gapLeft() < S.C.rally * 0.6', 300); await snap('立ち直りの予兆'); }
  const out = path.join(SLICE2, 'shots', `tells_d${duel}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 4, H: process.env.H || 360 }) }); for (const f of files) fs.unlinkSync(f);
  fs.writeFileSync(path.join(SLICE2, 'shots', `tells_d${duel}.json`), JSON.stringify({ rows, errs }, null, 1));
  console.log(JSON.stringify({ out, rows: rows.map((r) => [r.label, r.mode, r.k, r.glint, r.left, r.desat, r.cnt && r.cnt.lines, r.cnt && r.cnt.flares]), errs })); await b.close(); })();
