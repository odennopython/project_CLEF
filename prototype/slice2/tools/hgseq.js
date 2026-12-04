// 弾かれ → 相手の弾き返し → こちらの応じ、の連続コマ（docs/78 §19）。node tools/hgseq.js [応じ=parry|none|mikiri|evade] [視点=game|side] [duel=1] [コマ間隔=4] [枚数=15]
//  parry：弾き返しの刃が届く 0.1 秒前（ゲーム内）に下へはじく／none：何もしない（斬られる）／mikiri：0.1 秒前に右へはじく（見切り）／evade：かわされた後の斬り返し（相手に必ずかわさせ、0.1 秒前に弾く）
//  出力：shots/hg19_<応じ>_<視点>[_d2].jpg と、コマごとの時刻・倍率・状態（JSON）。コマ間隔は実時間（1/60 秒 × 間隔）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const resp = process.argv[2] || 'parry', view = process.argv[3] || 'game', duel = +(process.argv[4] || 1), step = +(process.argv[5] || 4), count = +(process.argv[6] || 15);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${duel}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const files = [], log = []; let n = 0, done = false;
  const frame = async (ticks) => { const r = await p.evaluate(([ticks, view, resp, done]) => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); let fired = done;
      for (let i = 0; i < ticks; i++) { const a = S.action; if (!fired && a && !a.resolved && /^(hangeki|kirikaeshi)/.test(a.name) && S.gt >= a.T - 0.1) { fired = true; if (resp === 'parry' || resp === 'evade') S.touch(); else if (resp === 'mikiri') S.flick('R'); }
        L.tick(1 / 60, view === 'game' && i === ticks - 1); }
      if (view !== 'game') { const h = L.hero.root.getWorldPosition(new T.Vector3()), e = (L.enemyNow ? L.enemyNow() : L.enemy).root.getWorldPosition(new T.Vector3()); const ax = e.clone().sub(h).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x);
        const c = h.clone().lerp(e, 0.5), cam = L.camera; cam.position.copy(c).addScaledVector(sd, 6.2); cam.position.y = 1.25; cam.fov = 36; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(c.x, 0.95, c.z); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }
      const a = S.action, en = L.enemyNow ? L.enemyNow() : L.enemy;
      // 相手が主人公に隠れる割合：相手の頭・胸・握り・得物の 5 点・足元を、カメラから見て主人公の体（メッシュ）が先に遮るか
      let occE = 0; { const cam = L.camera, rc = new T.Raycaster(), pts = [en.head(new T.Vector3()), en.chest(new T.Vector3()), en.grip(new T.Vector3()), en.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.5, 0))]; const g = en.grip(new T.Vector3()), tp = en.tip(new T.Vector3()); for (let k = 1; k <= 5; k++) pts.push(g.clone().lerp(tp, k / 5));
        const hm = []; L.hero.root.traverse((o) => { if (o.isMesh && o.visible) hm.push(o); }); for (const q of pts) { const d = q.clone().sub(cam.position), l = d.length(); rc.set(cam.position, d.normalize()); rc.far = l - 0.05; if (rc.intersectObjects(hm, false).length) occE++; } occE = +(occE / pts.length).toFixed(2); }
      return { occE, fired, rt: +S.rt.toFixed(3), gt: +S.gt.toFixed(3), sc: +S.scale.toFixed(2), mode: S.mode, act: a ? a.name + (a.resolved ? ':' + a.res : ':' + (S.gt < a.t0 + a.O ? 'O' : S.gt < a.T - a.S ? 'W' : S.gt < a.T ? 'S' : 'F')) : '', pa: S.pa ? S.pa.kind : '', ea: en.animRaw || en.anim, ha: L.hero.anim, glint: L.R.state.tellGlint };
    }, [ticks, view, resp, done]); done = r.fired; log.push(r);
    const f = path.join(SLICE2, 'shots', `_hg_${resp}_${view}${process.pid}_${String(n++).padStart(2, '0')}.png`); await p.screenshot({ path: f, clip: view === 'game' ? { x: 0, y: 190, width: 390, height: 600 } : { x: 0, y: 122, width: 390, height: 600 } }); files.push(f); };
  await until("S.mode === 'stalk'", 600);
  if (resp === 'evade') await act("S.E.read = 1; S.habit.attack = 9"); else await act("S.E.read = 0; S.habit.attack = -9");   // evade 以外は相手に避けさせない（かわされた＝別の結果を混ぜない）
  await until("S.mode === 'stalk' && !S.action", 900);
  await act("const f = S.dirPE(), D = S.C.reach + 0.6; S.p.x = S.e.x - f.x * D; S.p.z = S.e.z - f.z * D; S.p.tw = null; S.e.tw = null;"); await p.evaluate(() => window.__slice.tick(1 / 60, false));
  if (resp === 'evade') { for (let k = 0; k < 40; k++) { await act("S.flick('U')"); const ok = await until("!!S.stats.evaded || !S.pa", 60); if (await act('return !!S.stats.evaded')) break; await until("!S.pa && !S.action && S.mode === 'stalk'", 600); } }
  else await act("S.flick('U')");
  await frame(1); for (let i = 1; i < count; i++) await frame(step);
  const out = path.join(SLICE2, 'shots', `hg19_${resp}_${view}${duel > 1 ? '_d' + duel : ''}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 5, H: process.env.H || 560 }) }); for (const f of files) require('fs').unlinkSync(f);
  console.log(JSON.stringify({ out, stats: await act('return S.stats'), err: await p.evaluate(() => document.getElementById('err').textContent), errs }));
  for (const r of log) console.log(JSON.stringify(r));
  await b.close(); })();
