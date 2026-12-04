// 場面の連続コマを撮る（動きを目で見て直す用。docs/78 §10）。node tools/seq.js <場面> [視点=game|side|front|q|back] [duel=1] [コマ間隔=3] [枚数=10]
//  場面：guard（構え）／parry（弾き→弾かれた相手）／counter（弾き→反撃）／slash（差の中の3連）／kill（崩し→とどめ→倒れ）／mikiri（見切り→反撃）／hit（斬られる）／dash（中距離の跳び斬り）／deflected（弾かれた）／whiff（空振り）
//  視点：game＝遊びのカメラ。side／front／q／back＝調べるカメラ（主人公と相手の軸に対して 横／正面／斜め前／後ろ。SUBJ=e で相手を中心に）。
//  出力：shots/seq_<場面>_<視点>.jpg（横に並べた 1 枚）。途中の値は JSON で出す。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const scene = process.argv[2] || 'guard', view = process.argv[3] || 'game', duel = +(process.argv[4] || 1), step = +(process.argv[5] || 3), count = +(process.argv[6] || 10), subj = process.env.SUBJ || 'h';
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${duel}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const files = []; let n = 0;
  // 1 コマ進めて撮る。調べるカメラは、描く直前に置き直す
  const frame = async (ticks) => { await p.evaluate(([ticks, view, subj]) => { const L = window.__slice, T = L.THREE; for (let i = 0; i < ticks; i++) L.tick(1 / 60, view === 'game' && i === ticks - 1);
      if (view !== 'game') { const h = L.hero.root.getWorldPosition(new T.Vector3()), e = (L.enemyNow ? L.enemyNow() : L.enemy).root.getWorldPosition(new T.Vector3()); const ax = e.clone().sub(h).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x);
        const c = (subj === 'e' ? e : subj === 'm' ? h.clone().lerp(e, 0.5) : h).clone(), cam = L.camera, az = { side: [0, 1], front: [1, 0.12], q: [0.75, 0.66], back: [-1, 0.25] }[view] || [0, 1], dist = subj === 'm' ? 6.2 : 4.6;
        cam.position.copy(c).addScaledVector(ax, az[0] * dist * (subj === 'e' ? -1 : 1)).addScaledVector(sd, az[1] * dist); cam.position.y = 1.25; cam.fov = 36; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(c.x, 0.95, c.z); cam.updateMatrixWorld(true); const en = (L.enemyNow ? L.enemyNow() : L.enemy), hide = (view === 'front' && subj === 'h') ? en : (view === 'front' && subj === 'e') ? L.hero : null, hv = hide && hide.root.visible; if (hide) hide.root.visible = false; L.post.render(L.scene, cam); if (hide) hide.root.visible = hv; }
    }, [ticks, view, subj]);
    const f = path.join(SLICE2, 'shots', `_seq_${scene}_${view}_${subj}${process.pid}_${String(n++).padStart(2, '0')}.png`); await p.screenshot({ path: f, clip: view === 'game' ? { x: 0, y: 190, width: 390, height: 600 } : { x: 0, y: 122, width: 390, height: 600 } }); files.push(f); };
  const info = () => p.evaluate(() => { const S = window.__slice.R.combat.sim(); return { mode: S.mode, pa: S.pa && S.pa.kind, d: +S.dirPE().d.toFixed(2), B: +S.e.B.toFixed(0), stats: S.stats, mom: S.mom, tier: S.tier, move: S.action ? S.action.move.name : null, down: window.__slice.present && window.__slice.present.stat ? window.__slice.present.stat.down : null }; });
  const parry = async (pre = 0.12) => { await until("S.mode === 'stalk'", 900); await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); await act("S.flick('D')"); };
  await until("S.mode === 'stalk'", 600);
  if (scene === 'guard') { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 20; i++) L.tick(1 / 60, false); }); await frame(1); await act("S.flick('D')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'parry') { await parry(); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'perfect') { await parry(+(process.env.PRE || 0.02)); for (let i = 0; i < count; i++) await frame(step); }   // 一拍（完璧 ±50ms の内で押す）
  else if (scene === 'counter') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await until("S.rt >= S.slowUntil - 0.1", 200); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'slash') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.flick('U')"); await until("S.stats.cut > 0", 200); await until("!S.pa", 200); await act("S.flick('U')"); for (let i = 0; i < count; i++) { if (i === Math.round(18 / step) || i === Math.round(36 / step)) await act("S.flick('U')"); await frame(step); } }
  else if (scene === 'kill') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.e.B = 97; S.phase = S.E.phases; S.flick('U')"); await until("S.mode === 'broken'", 300); for (let i = 0; i < 12; i++) await p.evaluate(() => window.__slice.tick(1 / 60, false)); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'mikiri') { await until("S.mode === 'stalk'", 900); await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.1", 6000); await act("S.flick('R')"); for (let i = 0; i < count; i++) { if (i === Math.round(40 / step)) await act("S.flick('U')"); await frame(step); } }
  else if (scene === 'hit') { await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.05", 6000); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'defeat' || scene === 'hitk') { const mv = process.env.MOVE || '.';   // 斬られて倒れる（defeat）／斬られて耐える（hitk）。MOVE＝技の名前の正規表現（袈裟・薙ぎ・突き・足払い など）
    await until(`S.action && !S.action.resolved && /${mv}/.test(S.action.move.name) && S.gt >= S.action.T - 0.035`, 20000); if (scene === 'defeat') await act('S.p.P = 99'); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'deflected' || scene === 'whiff' || scene === 'eblock' || scene === 'cutopen') {   // 同じ間合い（踏み込めば届く 3.2m）から斬り、相手の状態だけを変える（docs/78 §22 の三つ）：
    //   cutopen＝通った（相手を技の後の隙 open に置く）／eblock＝受けられた（構えている相手。読みの弾きを 0 に）／deflected＝弾かれた（相手が構え直した瞬間＝guardUntil に斬る）／whiff＝届かない 5.9m から跳び斬り
    await act("S.E.read = 0; S.habit.attack = -9; S.E.parry = 0");   // 相手に避けさせない・読みで弾かせない（別の結果を混ぜない）
    await until("S.mode === 'stalk' && !S.action", 900); const D = scene === 'whiff' ? '5.9' : 'S.C.reach + 0.6';
    await act(`const f = S.dirPE(), D = ${D}; S.p.x = S.e.x - f.x * D; S.p.z = S.e.z - f.z * D; S.p.tw = null; S.e.tw = null;`); await p.evaluate(() => window.__slice.tick(1 / 60, false));
    if (scene === 'cutopen') await act("S.mode = 'open'; S.modeStart = S.gt; S.modeUntil = S.gt + 1.2"); if (scene === 'deflected') await act('S.guardUntil = S.gt + 0.6');
    console.log('d0', await act('return S.dirPE().d.toFixed(2)')); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'dash') { await until("S.mode === 'stalk' && S.dirPE().d > 3.6 && !S.action", 3000); await act("S.flick('U')"); for (let i = 0; i < count; i++) await frame(step); }
  else if (scene === 'idle') { for (let i = 0; i < count; i++) await frame(step); }
  const out = path.join(SLICE2, 'shots', `seq_${scene}_${view}${subj === 'h' ? '' : '_' + subj}${duel > 1 ? '_d' + duel : ''}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 5, H: process.env.H || 560 }) }); for (const f of files) require('fs').unlinkSync(f);
  console.log(JSON.stringify({ out, info: await info(), err: await p.evaluate(() => document.getElementById('err').textContent), errs })); await b.close(); })();
