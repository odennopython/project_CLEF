// 装い（docs/116）の画：主人公と各組の全身を、寄り（390×844、deviceScaleFactor 2）で正面・横・後ろから撮って並べる。
//   node tools/wear_shot.js <出力.jpg> <誰,誰,…> [視点=front,side,back]
//   誰：hero ／ 見た目の名（chars.js の LOOKS。土台は名前で決まる：neko 系＝ranger1、kage・mufu＝boss0、ほかは grunt1）／ role:neko のように役だけ
//   環境変数：X（足す問い。例 &wear=0 で前の服）、STAGE（既定 1）、ANIM（既定 ride）、N（1 より大きいと、同じ視点で 1/60 秒 × STEP ずつ進めた N コマ＝はためきのシート）、STEP（既定 4）、LV（主人公の Lv＝縁の色）、STAND（囲みの待ち手の代役で撮る）、FORM（2＝主の第二形）、H（1 コマの高さ。既定 844）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const BASE = { k_kakeya: 'odachi1', k_hashigo: 'nito1', k_ogi: 'tessen1', k_kusari: 'kusari1', k_yane: 'kunai1', k_renjaku: 'kodachi1', k_tsubame: 'kodachi1', k_mino: 'yari1', k_kai: 'naginata1', k_sendatsu: 'yari1', k_ogi: 'ranger1', k_kusari: 'ranger1', k_deshi: 'ranger1', k_yane: 'kodachi1', k_kasa: 'kodachi1', k_musha: 'grunt1', k_a: 'boss0', k_un: 'boss0', k_odachi: 'odachi1', k_iai: 'iai1', k_yumi: 'yumi1', kawara: 'grunt1', k_koneko: 'ranger1', k_nukegara: 'boss0', k_narabi: 'nito1', k_boss7: 'ranger1', k_nagayari: 'yari1', k_tare: 'kusari1', k_ogaito: 'boss0', k_kagegashira: 'boss0', nekoS: 'ranger1', nekoB: 'ranger1', nekoG: 'ranger1', nekoM: 'ranger1', deshi: 'ranger1', maneki: 'ranger1', muku: 'ranger1', tsubame: 'ranger1', kage: 'boss0', kageB: 'boss0', mufu5: 'boss0', 'role:neko': 'ranger1', 'role:mufu': 'boss0' };
(async () => {
  const out = path.resolve(process.argv[2]), who = (process.argv[3] || 'hero').split(','), views = (process.argv[4] || 'front,side,back').split(','), N = +(process.env.N || 1), STEP = +(process.env.STEP || 4);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, `autostart&seed=11&q=high&noteach&duel=1&nocache&stage=${process.env.STAGE || 1}${process.env.X || ''}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 200; i++) { L.tick(1 / 60, false); if (L.R.combat.sim() && L.R.combat.sim().mode === 'stalk') break; } });
  const files = [], stats = {};
  for (const w of who) {
    const st = await p.evaluate(async ([w, base, anim, lv, stand, form]) => { const L = window.__slice; let c;
      if (w === 'hero') { c = L.hero; if (lv && c.setTrim) c.setTrim(+lv); }
      else { const old = window.__we || L.enemy; c = await L.ensureEnemy(base || 'grunt1'); c.root.position.copy(old.root.position); c.root.quaternion.copy(old.root.quaternion); if (old !== c) old.root.visible = false; if (!/^role:/.test(w)) c.setLook(w); else c.setLook('plain'); if (c.setFacing) c.setFacing(-1); window.__we = c; }
      window.__wc = c; for (const o of [L.hero, L.enemy, window.__we]) if (o && o !== c) o.root.visible = false; c.root.visible = true; if (c.stand) c.stand(false);
      const X = c.ext; X.by = X.jy = X.ry = X.bf = X.bspin = X.bjy = X.flip = 0; X.leanX = X.leanZ = 0;
      c.play(anim, { snap: true, loop: true }); if (c.reset) c.reset(); for (let i = 0; i < 90; i++) c.update(1 / 60); if (stand && c.stand) { c.stand(true); c.update(1 / 60); }
      if (form && c.kumiForm) { c.kumiForm(form); c.update(1 / 60); }   // FORM＝2：主の第二形（羽織を脱ぐ。chars.js の C.kumiForm）
      return c.stats ? c.stats() : null; }, [w, BASE[w], process.env.ANIM || (w === 'hero' ? 'ride' : 'ready'), process.env.LV || '', !!process.env.STAND, +(process.env.FORM || 0)]);
    stats[w] = st;
    for (const v of views) for (let n = 0; n < N; n++) {
      await p.evaluate(([v, adv, ZM]) => { const L = window.__slice, T = L.THREE, cam = L.camera, c = window.__wc; for (let i = 0; i < adv; i++) c.update(1 / 60);
        const em = c.vrm && c.vrm.expressionManager; if (em) { em.setValue('blink', 0); em.update(); }
        c.root.updateMatrixWorld(true); const fw = new T.Vector3(1, 0, 0).transformDirection(c.mir.matrixWorld), up = new T.Vector3(0, 1, 0), sd = new T.Vector3().crossVectors(up, fw).normalize(), ft = c.root.getWorldPosition(new T.Vector3());
        const A = { front: 0, q: 0.6, side: Math.PI / 2, bq: Math.PI - 0.6, back: Math.PI, side2: -Math.PI / 2, bq2: -(Math.PI - 0.6) }[v] || 0, D = fw.clone().multiplyScalar(Math.cos(A)).addScaledVector(sd, Math.sin(A));
        const s = c.s || 1, tgt = ft.clone().addScaledVector(up, 0.82 * s);
        cam.fov = 24; tgt.addScaledVector(up, (ZM - 1) * 0.6 * s); cam.position.copy(tgt).addScaledVector(D, 4.9 * s * ZM).addScaledVector(up, 0.25);   /* ZOOM：引き（頭上の番傘・纏などが入る） */ cam.up.set(0, 1, 0); cam.lookAt(tgt); cam.updateProjectionMatrix(); cam.clearViewOffset(); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }, [v, n ? STEP : 0, +(process.env.ZOOM || 1)]);
      const f = out.replace(/\.jpg$/, `_${process.pid}_${files.length}.png`); await p.screenshot({ path: f }); files.push(f); }
  }
  execFileSync('python3', [path.join(SLICE2, 'tools', 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: String(process.env.COLS || (N > 1 ? N : views.length)), H: process.env.H || 844 }) });
  files.forEach((f) => fs.unlinkSync(f));
  console.log(JSON.stringify({ out, stats, errs }, null, 1)); await b.close(); })();
