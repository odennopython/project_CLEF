// 板と足の関係を毎コマ測る（docs/81・docs/78 §23）。node tools/boardseq.js <場面> [視点=side|game|back|none] [コマ間隔=2] [枚数=12] [名前]
//  場面：idle／parry／perfect／counter／dash／mikiri／slash（seq.js と同じ入り方）。PARRY_N＝弾きを何回続けるか（技の出し分けを見る。既定 1）
//  測る物（模型の座標、身長 1.6m 換算。コマごと）：
//   gapL／gapR＝足裏から板の面までの距離（板の面の法線に沿って。板が裏返っている間は測らない）、offL／offR＝足が板の面の外へ出た量（横・縦）、
//   low＝板の一番低い所の高さ（車輪の下と板の両端の下。路面＝0。負＝路面に埋まる）。off は板が 37° 以上傾いている間は測らない、spin・flip・pitch＝板の向き（度）、bodyJ＝体の跳びの高さ
//  出力：標準出力に JSON（コマの列と、場面ごとの最大・最小）。視点が none でなければ shots/bs_<場面>_<視点>[_名前].jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const scene = process.argv[2] || 'parry', view = process.argv[3] || 'side', step = +(process.argv[4] || 2), count = +(process.argv[5] || 12), tag = process.argv[6] || '';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${process.env.DUEL || 1}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const rows = [], files = []; let n = 0;
  const measure = () => p.evaluate(() => { const L = window.__slice, T = L.THREE, h = L.hero, rig = h.rig, s = rig.s, bd = h.board;
    bd.updateMatrix(); const inv = new T.Matrix4().copy(bd.matrix).invert(), out = { anim: h.anim };
    const up = new T.Vector3(0, 1, 0).applyQuaternion(bd.quaternion);
    for (const sd of ['left', 'right']) { const a = rig.wp[sd + 'Foot'].clone(), lb = a.clone().applyMatrix4(inv);   // 足首（rr の座標）→ 板の局所
      const sole = lb.y - rig.ankle, deck = 0.113 * s; out['gap' + sd[0].toUpperCase()] = up.y > 0.5 ? +((sole - deck) / s).toFixed(3) : null;
      out['off' + sd[0].toUpperCase()] = up.y < 0.8 ? null : +((Math.max(0, Math.abs(lb.x) - 0.42 * s) + Math.max(0, Math.abs(lb.z) - 0.11 * s)) / s).toFixed(3); }
    // 板の一番低い所（乗り物の座標の y。路面＝0）
    bd.updateMatrixWorld(true); const par = h.root.parent; par.updateMatrixWorld(true); const pinv = new T.Matrix4().copy(par.matrixWorld).invert(); let low = 9;
    for (const [x, y] of [[-0.27, 0], [0.27, 0], [-0.42, 0.1], [0.42, 0.1], [0, 0.1]]) for (const z of [-0.1, 0.1]) { const v = new T.Vector3(x * s, y * s, z * s).applyMatrix4(bd.matrixWorld).applyMatrix4(pinv); low = Math.min(low, v.y); }
    out.low = +(low / s).toFixed(3); const e = new T.Euler().setFromQuaternion(bd.quaternion, 'YXZ'); out.spin = +(e.y * 57.3).toFixed(0); out.flip = +(e.x * 57.3).toFixed(0); out.pitch = +(e.z * 57.3).toFixed(0);
    out.bodyJ = +(h.mv.position.y / s).toFixed(3); out.B = { p: +rig.board.pitch.toFixed(2), lift: +rig.board.lift.toFixed(3), gp: +rig.board.gp.toFixed(2), g: +rig.board.g.toFixed(2), raw: h.animRaw }; out.ext = { bspin: +h.ext.bspin.toFixed(2), bf: +h.ext.bf.toFixed(2), bjy: +h.ext.bjy.toFixed(2), trick: h.trickName || null }; return out; });
  const frame = async (ticks) => { for (let i = 0; i < ticks; i++) { await p.evaluate(([last, view]) => window.__slice.tick(1 / 60, view === 'game' && last), [i === ticks - 1, view]); rows.push(Object.assign({ f: rows.length }, await measure())); }
    if (view === 'none') return;
    if (view !== 'game') await p.evaluate(([view]) => { const L = window.__slice, T = L.THREE, h = L.hero.root.getWorldPosition(new T.Vector3()), e = (L.enemyNow ? L.enemyNow() : L.enemy).root.getWorldPosition(new T.Vector3()); const ax = e.clone().sub(h).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x);
      const by = L.hero.mv.position.y * 0.6, c = h.clone(), cam = L.camera, az = { side: [0, 1], back: [-1, 0.25], front: [1, 0.15] }[view] || [0, 1];
      cam.position.copy(c).addScaledVector(ax, az[0] * 3.6).addScaledVector(sd, az[1] * 3.6); cam.position.y = 0.9 + by; cam.fov = 36; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(c.x, 0.7 + by, c.z); cam.updateMatrixWorld(true);
      const en = L.enemyNow ? L.enemyNow() : L.enemy, hv = en.root.visible; if (view === 'front') en.root.visible = false; L.post.render(L.scene, cam); en.root.visible = hv; }, [view]);
    const f = path.join(SLICE2, 'shots', `_bs_${process.pid}_${String(n++).padStart(2, '0')}.png`); await p.screenshot({ path: f, clip: view === 'game' ? { x: 0, y: 190, width: 390, height: 600 } : { x: 20, y: 160, width: 350, height: 560 } }); files.push(f); };
  const parry = async (pre = 0.12) => { await until("S.mode === 'stalk' || S.mode === 'attack'", 900); await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); await act("S.flick('D')"); };
  await until("S.mode === 'stalk'", 600);
  const PN = +(process.env.PARRY_N || 1);
  if (scene === 'idle') { for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'parry' || scene === 'perfect') { for (let k = 0; k < PN - 1; k++) { await parry(scene === 'perfect' ? 0.02 : 0.12); await until("S.pa && S.pa.snap", 60); for (let i = 0; i < 30; i++) await p.evaluate(() => window.__slice.tick(1 / 60, false)); await act('S.e.B = 0'); }
    await parry(scene === 'perfect' ? +(process.env.PRE || 0.02) : 0.12); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'counter') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await until("S.rt >= S.slowUntil - 0.1", 200); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'dash') { await until("S.mode === 'stalk' && S.dirPE().d > 3.6 && !S.action", 3000); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'mikiri') { await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.1", 6000); await act("S.flick('R')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'slash') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  const num = (k) => rows.map((r) => r[k]).filter((v) => v !== null && v !== undefined);
  const sum = { scene, frames: rows.length, gapMax: Math.max(...num('gapL'), ...num('gapR')), gapMin: Math.min(...num('gapL'), ...num('gapR')), offMax: Math.max(...num('offL'), ...num('offR')), lowMin: Math.min(...num('low')),
    anims: [...new Set(rows.map((r) => r.anim))], tricks: [...new Set(rows.map((r) => r.ext.trick).filter(Boolean))] };
  if (files.length) { const out = path.join(SLICE2, 'shots', `bs_${scene}_${view}${tag ? '_' + tag : ''}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 6, H: process.env.H || 440 }) }); for (const f of files) fs.unlinkSync(f); sum.out = out; }
  if (process.env.ROWS) for (const r of rows) console.log(JSON.stringify(r));
  console.log(JSON.stringify(sum)); console.log('errs', JSON.stringify(errs.slice(0, 5)), await p.evaluate(() => document.getElementById('err').textContent)); await b.close(); })();
