// eb_tell.js（docs/140、担当 EB）：arms_tell.js の写し。FORCE=1 で、撮りたい技だけを相手の技の表に入れる（句の頭が技、続く fixed の技は PH=技,技 で）。
// 得物の種類の予兆の撮り（docs/78 §62）：遊びの画（全画面 390×844）で、予兆の頭から刃（矢）が届くまでを 0.1 秒ごとに 16 コマ撮り、1 枚に並べる。人の判定ではない＝目で見る用。
//   node tools/arms_tell.js <名前> <stage> <set> [foe=1] [技=（空＝その相手の何でも）] [held=any|1|0]
//   開発者モードの途中開始（?stage=&set=&foe=）から human bot で進め、最初の該当の技（大太刀は held＝止めのある物を選べる）を撮る。撮る間は相手の体幹を 40 までに止める。
//   環境変数 ARR=remount：その来かた（段へ戻る等）の頭から撮る（技の予兆の頭でなく）。ZOOM=1：相手の周り（170×220 の画素、画素比 2）を切り出した 16 コマも t_<名前>_zoom.jpg に並べる（docs/78 §63）
//   出力：shots/arms/t_<名前>.jpg と t_<名前>.json（コマごとの時刻・模擬の段・技・音の記録・描画・三角形・console error）。音は聞いていない（鳴らした記録だけ）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st, set, foe = '1', mvWant = '', held = 'any'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=${process.env.SEED || 7}&q=${process.env.QL || 'high'}&fresh&noteach&mob=${process.env.MOB || '0'}&stage=${st}&set=${set}&foe=${foe}${process.env.Q ? '&' + process.env.Q : ''}`);
  const OUT = path.join(SLICE2, 'shots', 'arms'); fs.mkdirSync(OUT, { recursive: true });
  let t = null; for (let chunk = 0; chunk < 240 && !t; chunk++) { if (chunk) await p.waitForTimeout(100); t = await p.evaluate(([mvWant, held, force, nocap, arr]) => { const L = window.__slice;   // 1 秒ずつ区切って待つ（次の相手の体の用意＝非同期が進む。来かたの入りを撮るため）
    for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 6 === 5);   /* 6 コマに 1 回は描く（カメラが進まないと S.camYaw がとどめの画の後ろ向きのまま残り、模擬の「画の内」の判定が狂った） */ const S = L.R.combat.sim(); if (!S) continue; const a = S.action;
      if (force && S.E && !S.E.__f && S.E.id !== 'teiso' + 'x') { const ph = force.split(','); S.E.__f = 1; for (const b of ['close', 'near', 'mid']) S.E[b] = [ph.slice()]; S.E.far = [['approach']]; S.E.big = ph.slice(); }
      if (!nocap && S.e && !S.fightOver) S.e.B = Math.min(S.e.B, 40);   /* NOCAP=1：来かたの入りを撮る時は前の戦いを終わらせる */
      const e = L.enemyNow ? L.enemyNow() : L.R.enemy;
      if (arr && S.mode === 'arrive' && S.e.path && S.e.path.kind === arr && S.gt - S.modeStart < 0.03 && e && e.root.visible) return { name: 'arrive:' + arr, wpn: S.E.wpn || '', T: 0, rel: 0, S: 0, held: false, ohold: 0, d3: 0, gt0: S.gt, role: e.role };   // ARR＝来かたの種類（例 remount＝段へ戻る）の頭から撮る
      if (!arr && S.mode === 'attack' && a && !a.resolved && S.gt - a.t0 < 0.03 && !a.move.fixed && (!mvWant || a.name === mvWant) && (held === 'any' || (held === '1') === !!a.held) && e && e.root.visible)
        return { name: a.name, wpn: S.E.wpn || '', T: +(a.T - a.t0).toFixed(3), rel: +(a.T - a.S - a.t0).toFixed(3), S: +a.S.toFixed(3), held: !!a.held, ohold: a.ohold || 0, d3: a.d3 || 0, gt0: S.gt, role: e.role }; }
    return null; }, [mvWant, held, process.env.FORCE ? (process.env.PH || mvWant) : '', !!process.env.NOCAP, process.env.ARR || '']); }
  if (!t) { console.log(JSON.stringify({ name, err: 'no attack found', errs })); await b.close(); return; }
  const files = [], rows = []; const n = +(process.env.N || 16);
  for (let k = 0; k < n; k++) {
    if (k > 0) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, false); });
    const r = await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); const S = L.R.combat.sim(), a = S.action, e = L.enemyNow ? L.enemyNow() : L.R.enemy, A = L.R.audio;
      return { gt: +S.gt.toFixed(3), mode: S.mode, act: a ? a.name : '', res: a && a.resolved ? a.res : '', anim: e && e.animRaw, edge: e && e.edgeT !== undefined ? +(+e.edgeT).toFixed(2) : null, info: L.info ? [L.info.calls, L.info.tris] : null, dz: S.e && S.p ? +(S.e.z - S.p.z).toFixed(2) : null, ex: S.e ? +S.e.x.toFixed(2) : null, px: S.p ? +S.p.x.toFixed(2) : null, hy: S.e && S.e.hy !== undefined ? +S.e.hy.toFixed(2) : null, ln: L.cam && L.cam.stat ? L.cam.stat.laneLn : null, cy: +(S.camYaw || 0).toFixed(2), ls: S.ledgeS, ei: S.ei, ebox: (() => { try { if (!e || !e.root) return null; const TH = L.THREE, bb = new TH.Box3().setFromObject(e.root); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) { const v = new TH.Vector3(X, Y, Z).project(L.camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return [+x0.toFixed(2), +x1.toFixed(2), +y0.toFixed(2), +y1.toFixed(2)]; } catch (er) { return null; } })(), cine: L.cam ? !!L.cam.cine : null, hsx: (() => { try { const o = L.hero && (L.hero.root || L.hero.group || L.hero.obj || L.hero); if (!o || !o.getWorldPosition) return null; const v = o.getWorldPosition(new L.THREE.Vector3()); v.y += 0.9; v.project(L.camera); return +v.x.toFixed(2); } catch (e) { return null; } })(),
        sfx: A && A.log ? A.log.slice(-4).map((x) => x.name).join(',') : '', arms: L.present && L.present.arms ? L.present.arms.stat.sfx : null }; });
    rows.push(r); const f = path.join(OUT, `_t_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f);
    if (process.env.ZOOM) { const c = await p.evaluate(() => { const L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.R.enemy; const q = e.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.9, 0)).project(L.camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; });
      const W = 170, H = 220, x = Math.max(0, Math.min(390 - W, c[0] - W / 2)), y = Math.max(0, Math.min(844 - H, c[1] - H / 2)), fz = path.join(OUT, `_z_${name}_${k}.png`); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } }); (files.z = files.z || []).push(fz); }
  }
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}.jpg`), ...files], { env: Object.assign({}, process.env, { COLS: '8', H: '560' }) });
  if (files.z) { execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}_zoom.jpg`), ...files.z], { env: Object.assign({}, process.env, { COLS: '8', H: '440' }) }); for (const f of files.z) fs.unlinkSync(f); }
  for (const f of files) fs.unlinkSync(f);
  const out = { name, stage: st, set, foe, t, rows, errs };
  fs.writeFileSync(path.join(OUT, `t_${name}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ name, t, last: rows[rows.length - 1], maxInfo: rows.reduce((m, r) => (r.info ? [Math.max(m[0], r.info[0]), Math.max(m[1], r.info[1])] : m), [0, 0]), errs: errs.length, err0: errs[0] }));
  await b.close();
})();
