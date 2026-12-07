// 色調（grade.js、docs/96）の前後を同じコマで撮る。node tools/color_shot.js <ステージ> [画質=high]
//  場面：duel（決闘中）／perfect（一拍の版ずれの最大のコマ）／perfect3（3 コマ後＝戻りかけ）／kill（とどめの刃が抜けた瞬間）
//  前＝grade を切って描く（uGOn 0・uPole 0・版ずれ 0）、後＝そのまま。同じ状態のコマを 2 回描く＝差は色調だけ
//  出力：shots/color/s<N>_<場面>_{before,after}.jpg と並べた s<N>_<場面>.jpg、計測は JSON
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(), st = process.argv[2] || '1', q = process.argv[3] || 'high', OUT = path.join(SLICE2, 'shots', 'color'); fs.mkdirSync(OUT, { recursive: true });
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=${q}&noteach&fresh&god=1&stage=${st}${process.env.X || ''}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, i % 10 === 0); if (f(L.R.combat.sim())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => new Function('S', 'L', c)(window.__slice.R.combat.sim(), window.__slice), code);
  const shoot = async (name) => { const r = await p.evaluate(() => { const L = window.__slice, P = L.post, G = P.grade;
      const draw = () => { L.post.render(L.scene, L.camera); return L.renderer.domElement.toDataURL('image/jpeg', 0.9); };
      const sp = P.fx.uSplit.value.z, pole = window.__pole.value.clone(), on = G.on, tk = G.tick; const info0 = Object.assign({}, L.info);
      // 前：grade を止めて描く（tick を一時的に空に）
      G.on = false; G.tick = (dt) => { tk(0); P.fx.uSplit.value.z = 0; }; G.tick(0); L.renderer.info.reset(); const a = draw(); const calls = L.renderer.info.render.calls;
      G.on = on; G.tick = (dt) => { tk(0); P.fx.uSplit.value.z = sp; }; G.tick(0); const bb = draw(); G.tick = tk; P.fx.uSplit.value.z = sp;
      return { a, b: bb, split: sp, calls, log: G.log.slice(-3) }; });
    for (const [k, u] of [['before', r.a], ['after', r.b]]) fs.writeFileSync(path.join(OUT, `s${st}_${name}_${k}.jpg`), Buffer.from(u.split(',')[1], 'base64'));
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `s${st}_${name}.jpg`), path.join(OUT, `s${st}_${name}_before.jpg`), path.join(OUT, `s${st}_${name}_after.jpg`)], { env: Object.assign({}, process.env, { COLS: 2, H: 760 }) });
    delete r.a; delete r.b; return r; };
  await p.evaluate(async () => { const m = await import('/slice2/js/shade.js'); window.__pole = m.SHARED.uPole; });
  const res = { stage: st };
  await until("S.mode === 'stalk'", 1200); await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 40; i++) L.tick(1 / 60, false); });
  if (process.env.SKIP) await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i % 30 === 0); }, +process.env.SKIP);
  await until("S.mode === 'stalk'", 1200); await p.evaluate(() => window.__slice.tick(1 / 60, true));
  res.duel = await shoot('duel');
  // 一拍
  for (let tr = 0; tr < 6; tr++) { const ok = await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - 0.02`, 3000); if (!ok) continue; await act("S.flick('D')"); await p.evaluate(() => { for (let i = 0; i < 3; i++) window.__slice.tick(1 / 60, false); }); if (await p.evaluate(() => window.__slice.post.grade.log.some((e) => e.kind === 'perfect'))) break; }
  await p.evaluate(() => { const L = window.__slice, G = L.post.grade; G.fire('perfect'); L.tick(1 / 60, true); });   // 一拍の後の 1 コマ目（最大）を撮るため、量を最大に戻して 1 コマ描く
  res.perfect = await shoot('perfect'); await p.evaluate(() => { for (let i = 0; i < 3; i++) window.__slice.tick(1 / 60, true); }); res.perfect3 = await shoot('perfect3');
  // とどめ：崩してから斬る
  await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.e.B = 97; S.phase = S.E.phases; S.flick('U')"); await until("S.mode === 'broken'", 400);
  for (let i = 0; i < 12; i++) await p.evaluate(() => window.__slice.tick(1 / 60, false)); await act("S.flick('U')");
  for (let i = 0; i < 90; i++) { await p.evaluate(() => window.__slice.tick(1 / 60, true)); if (await p.evaluate(() => window.__slice.post.grade.log.some((e) => e.kind === 'kill' || e.kind === 'issen'))) break; }
  res.kill = await shoot('kill');
  res.errs = errs; res.info = await p.evaluate(() => window.__slice.info);
  console.log(JSON.stringify(res)); await b.close(); })();
