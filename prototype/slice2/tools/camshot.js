// 弾けた瞬間の寄せの画と、弾かれ → 斬り返しの溜めの見え方を、連続コマと数値で確かめる（docs/78 §21）。
//   node tools/camshot.js <場面=parry|perfect|deflected> <名前> [コマ間隔=2] [枚数=20] [duel=1]
//   parry／perfect：相手の技を弾く（一拍は届く 0.02 秒前）。deflected：構えた相手を斬って弾かれ、斬り返しの刃が届く 0.1 秒前に弾く（hgseq.js と同じ置き方）
//   毎コマ：occE＝相手の頭・胸・握り・足元・得物 5 点のうち、カメラから見て主人公の体が先に遮る割合（hgseq.js と同じ）。
//           hH／eH＝主人公・相手の画面の高さ（頭の上 0.15m〜足元、画面の高さ比）、gap＝二人の頭の画面の横の離れ、fov、寄せの包絡 e、ロール（度）
//   出力：shots/cf21_<場面>_<名前>.jpg と、要約（JSON）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const scen = process.argv[2] || 'parry', name = process.argv[3] || 'x', step = +(process.argv[4] || 2), count = +(process.argv[5] || 20), duel = +(process.argv[6] || 1);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${duel}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const files = [], log = []; let n = 0, done = false;
  const frame = async (ticks) => { const r = await p.evaluate(([ticks, scen, done]) => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); let fired = done;
      if (window.__lab) { for (let i = 0; i < ticks; i++) L.fx.update(1 / 60, { hero: L.hero, enemy: L.enemyNow ? L.enemyNow() : L.enemy, st: L.R.state, scale: 1, sim: S }); } else for (let i = 0; i < ticks; i++) { const a = S.action; if (scen === 'deflected' && !fired && a && !a.resolved && /^(hangeki|kirikaeshi)/.test(a.name) && S.gt >= a.T - 0.1) { fired = true; S.touch(); } L.tick(1 / 60, i === ticks - 1); }
      if (window.__lab) { const c = window.__lab, cam = L.camera; cam.position.copy(c.p).addScaledVector(c.back, 3.2).add(new T.Vector3(0, 0.35, 0)); cam.fov = 50; cam.updateProjectionMatrix(); cam.lookAt(c.p); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }   // 火花の見本：接点の 2.6m 後ろ（遊びのカメラと同じ側）から近くで見る
      const en = L.enemyNow ? L.enemyNow() : L.enemy, cam = L.camera, rc = new T.Raycaster();
      const pts = [en.head(new T.Vector3()), en.chest(new T.Vector3()), en.grip(new T.Vector3()), en.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.5, 0))]; const g = en.grip(new T.Vector3()), tp = en.tip(new T.Vector3()); for (let k = 1; k <= 5; k++) pts.push(g.clone().lerp(tp, k / 5));
      const hm = []; L.hero.root.traverse((o) => { if (o.isMesh && o.visible) hm.push(o); }); let occ = 0; for (const q of pts) { const d = q.clone().sub(cam.position), l = d.length(); rc.set(cam.position, d.normalize()); rc.far = l - 0.05; if (rc.intersectObjects(hm, false).length) occ++; }
      const pr = (v) => { const q = v.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5]; };
      const hh = pr(L.hero.head(new T.Vector3()).add(new T.Vector3(0, 0.15, 0))), hf = pr(L.hero.root.getWorldPosition(new T.Vector3())), eh = pr(en.head(new T.Vector3()).add(new T.Vector3(0, 0.15, 0))), ef = pr(en.root.getWorldPosition(new T.Vector3()));
      const fw = new T.Vector3(); cam.getWorldDirection(fw); const up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), rl = Math.atan2(new T.Vector3().crossVectors(fw, new T.Vector3(0, 1, 0)).normalize().dot(up) * -1, up.y) * 57.3;
      const a = S.action, sh = L.cam.sh || {};
      return { occE: +(occ / pts.length).toFixed(2), fired, rt: +S.rt.toFixed(3), sc: +S.scale.toFixed(2), act: a ? a.name + (a.resolved ? ':' + a.res : '') : '', hH: +(hf[1] - hh[1]).toFixed(3), eH: +(ef[1] - eh[1]).toFixed(3), gap: +(eh[0] - hh[0]).toFixed(3), hX: +hh[0].toFixed(2), hFX: +hf[0].toFixed(2), eX: +eh[0].toFixed(2), eY: +eh[1].toFixed(2), fov: +cam.fov.toFixed(1), e: +(sh.e || 0).toFixed(2), roll: +rl.toFixed(1), shot: sh.k || '' };
    }, [ticks, scen, done]); done = r.fired; log.push(r);
    const f = path.join(SLICE2, 'shots', `_cs_${scen.replace(':', '_')}${process.pid}_${String(n++).padStart(2, '0')}.png`); await p.screenshot({ path: f, clip: { x: 0, y: 190, width: 390, height: 600 } }); files.push(f); };
  await until("S.mode === 'stalk'", 600);
  if (scen === 'deflected') { await act("S.E.read = 0; S.habit.attack = -9"); await until("S.mode === 'stalk' && !S.action", 900);
    await act("const f = S.dirPE(), D = S.C.reach + 0.6; S.p.x = S.e.x - f.x * D; S.p.z = S.e.z - f.z * D; S.p.tw = null; S.e.tw = null;"); await p.evaluate(() => window.__slice.tick(1 / 60, false)); await act("S.guardUntil = S.gt + 2; S.flick('U')"); }   // 相手に必ず弾かせる（構え直しの窓。combat.js の enemyGuard の 'set'）
  else if (/^lab/.test(scen)) {   // 火花だけを見る：lab:<種類>（parry/perfect/ice/dull/clang/bruise）。構えのまま止め、主人公の胸の 0.9m 前・高さ 1.25m に 1 回出す。本数と力は present.js の呼び方と同じ
    await until("S.mode === 'stalk' && !S.action", 900); const kind = scen.split(':')[1] || 'parry';
    await p.evaluate((kind) => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); S.action = null; S.queue = []; S.mode = 'stalk'; S.nextAt = 1e9; const h = L.hero, e = L.enemyNow ? L.enemyNow() : L.enemy, hc = h.chest(new T.Vector3()), ec = e.chest(new T.Vector3()), ax = ec.clone().sub(hc), p = hc.clone().addScaledVector(ax.clone().setY(0).normalize(), 0.9); p.y = 1.25;
      const N = { parry: [80, 4.2], perfect: [120, 5.2], ice: [40, 2.8], dull: [14, 1.4], clang: [12, 1.4], bruise: [16, 2.2] }[kind] || [80, 4.2];
      window.__lab = { p: p.clone(), back: L.camera.position.clone().sub(p).setY(0).normalize().lerp(new T.Vector3(-ax.z, 0, ax.x).normalize(), 0.75).normalize() }; if (kind === 'clang') L.fx.clang(p); else L.fx.burst(p, { n: N[0], power: N[1], ramp: kind, axis: ax }); }, kind); }
  else { const pre = scen === 'perfect' ? 0.02 : 0.12; await until("S.mode === 'stalk'", 900); await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); await act("S.flick('D')"); }
  for (let i = 0; i < count; i++) await frame(i ? step : 1);
  const out = path.join(SLICE2, 'shots', `cf21_${scen.replace(':', '_')}_${name}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 5, H: process.env.H || 460 }) }); for (const f of files) require('fs').unlinkSync(f);
  const occ = log.map((r) => r.occE), q = (a, k) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];
  const win = scen === 'deflected' ? log.filter((r) => /hangeki|kirikaeshi/.test(r.act) && !/:/.test(r.act)) : log;   // 弾かれ：斬り返しの予兆〜打ちのコマ
  console.log(JSON.stringify({ out, stats: await act('return S.stats'), occE中央: q(win.map((r) => r.occE), 0.5), occE最大: Math.max(...win.map((r) => r.occE)), 窓のコマ: win.length, fov最小: Math.min(...log.map((r) => r.fov)), 主人公の高さ最大: Math.max(...log.map((r) => r.hH)), 相手の高さ最大: Math.max(...log.map((r) => r.eH)), 向きの変化最大: await act('return L.cam.stats().maxDegS'), err: await p.evaluate(() => document.getElementById('err').textContent), errs }));
  if (process.env.V) for (const r of log) console.log(JSON.stringify(r));
  await b.close(); })();
