// 戦いの間の移り（docs/78 §28）を毎コマ描いて測る：とどめ → 落車の画 → 次の相手の登場 → 構え。
//   node tools/trans.js [duel=1] [秒=10] [名前] [撮る間隔=2]
//   arrive.js と違い、毎コマ描き、1 コマの時間に描く時間（gl.finish まで）を含める＝区画の切り替え・絵の送り・シェーダーの組みが表に出るコマを数える。
//   出力：shots/trans_<名前>.json（毎コマ：時刻・模擬の状態・区画・露出・1 コマの時間・2 人同時・カメラの画）と、shots/trans_<名前>.jpg（0.25 秒ごと）、
//         shots/trans_<名前>_jump.jpg（明るさ・色の跳びが最大のコマの前後 ±6 コマ）。明るさ（画面の平均輝度）と色（平均の RGB）の、コマからコマへの差の最大を出す（カメラを切ったコマは別に数える）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), secs = +(process.argv[3] || 10), name = process.argv[4] || `d${duel}`, every = +(process.argv[5] || 2);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=7&q=high&noteach&duel=${duel}${process.env.QX || ''}`, process.env.SHAKE ? { init: `try { localStorage.setItem('slice.motion', JSON.stringify({ shake: '${process.env.SHAKE}' })); } catch (e) {}` } : {});   // SHAKE=low で設定「揺れ」を弱く
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 900; i++) { L.tick(1 / 60, false); if (L.R.combat.sim().mode === 'stalk') break; } });
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.phase = S.E.phases; S.queue = []; S.action = null; S.mode = 'broken'; S.modeStart = S.gt; S.modeUntil = S.gt + 2.3; S.e.B = 100; S.touch(); });
  const tmp = path.join(SLICE2, 'shots', `_tr_${process.pid}`); fs.mkdirSync(tmp, { recursive: true });
  const rows = [], files = []; const total = Math.round(secs * 60);
  for (let i = 0; i < total; i++) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R, S = R.combat.sim(), gl = L.renderer.getContext(); const t0 = performance.now(); L.tick(1 / 60, true); gl.finish(); const ms = performance.now() - t0;
      const en = L.enemy, cp = L.corpse && !L.corpse.disposed ? L.corpse : null, ks = L.present.stat.kill;
      return { rt: +R.time.real.toFixed(3), ms: +ms.toFixed(1), mode: S.mode, ei: S.ei, theme: L.THEME.name, eve: +L.EVE.v.toFixed(3), expo: +L.post.shotGrade.expo.toFixed(3), cine: !!L.cam.cine, cuts: L.cam.stat.cuts, eVis: en.root.visible, cVis: !!(cp && cp !== en && cp.root.visible), two: !!(cp && cp !== en && cp.root.visible && en.root.visible), calls: L.info && L.info.calls, tris: L.info && L.info.tris, kill: ks ? { st: ks.st, gone: ks.gone } : null, xf: L.SEAM && L.SEAM.xf ? +L.SEAM.xf.toFixed(2) : 0 }; });
    rows.push(r);
    if (i % every === 0) { const f = path.join(tmp, String(i).padStart(4, '0') + '.png'); await p.screenshot({ path: f }); files.push([i, f]); }
  }
  const lum = JSON.parse(execFileSync('python3', ['-c', `import sys,json\nfrom PIL import Image, ImageStat\nout=[]\nfor f in sys.argv[1:]:\n  s=ImageStat.Stat(Image.open(f).convert('RGB').resize((97,211)))\n  out.append([round(v,2) for v in s.mean])\nprint(json.dumps(out))`, ...files.map((x) => x[1])]).toString());
  files.forEach(([i], k) => { const c = lum[k]; rows[i].rgb = c; rows[i].lum = +(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]).toFixed(2); });
  // 跳び：撮ったコマどうしの差（輝度と色の距離）。カメラを切ったコマを挟む差は別に
  const jumps = []; for (let k = 1; k < files.length; k++) { const a = rows[files[k - 1][0]], c = rows[files[k][0]], d = Math.hypot(c.rgb[0] - a.rgb[0], c.rgb[1] - a.rgb[1], c.rgb[2] - a.rgb[2]); jumps.push({ i: files[k][0], k, dL: +(c.lum - a.lum).toFixed(2), dC: +d.toFixed(2), cut: c.cuts !== a.cuts || c.cine !== a.cine, theme: a.theme !== c.theme }); }
  const nc = jumps.filter((j) => !j.cut), big = nc.slice().sort((x, y) => y.dC - x.dC)[0] || jumps[0], bigCut = jumps.filter((j) => j.cut).sort((x, y) => y.dC - x.dC)[0];
  const sheet = (out, pick, cols, h) => { execFileSync('python3', [path.join(__dirname, 'sheet.py'), out + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: String(cols), H: String(h) }) }); execFileSync('python3', ['-c', `from PIL import Image; Image.open('${out}.png').save('${out}', quality=80)`]); fs.unlinkSync(out + '.png'); };
  const step = Math.max(1, Math.round(15 / every)); sheet(path.join(SLICE2, 'shots', `trans_${name}.jpg`), files.filter((_, k) => k % step === 0).map((x) => x[1]), 10, 330);
  if (process.env.DETAIL) { const [a, z, st] = process.env.DETAIL.split(',').map(Number); sheet(path.join(SLICE2, 'shots', `trans_${name}_detail.jpg`), files.filter(([i]) => i >= a && i <= z && (i - a) % st === 0).map((x) => x[1]), 10, 420); }   // DETAIL=始め,終わり,間隔（コマ）
  if (big) sheet(path.join(SLICE2, 'shots', `trans_${name}_jump.jpg`), files.slice(Math.max(0, big.k - 6), big.k + 7).map((x) => x[1]), 13, 330);
  const fin = await p.evaluate(() => { const L = window.__slice; return { glideDegS: L.cam.stat.glideDegS, maxDegS: L.cam.stat.maxDegS, seam: L.SEAM && L.SEAM.log, switchLog: L.switchLog, err: document.getElementById('err').textContent }; });
  const ms = rows.map((r) => r.ms).sort((a, c) => a - c), q = (u) => ms[Math.min(ms.length - 1, Math.floor(ms.length * u))];
  const at = (f) => { const r = rows.find(f); return r ? r.rt : null; }, t0 = rows[0].rt;
  const sum = { name, frames: rows.length, msMed: q(0.5), ms99: q(0.99), msMax: ms[ms.length - 1], heavy: rows.filter((r) => r.ms > 2.5 * q(0.5)).map((r) => [r.rt, r.ms, r.mode, r.theme]).slice(0, 20), twoFrames: rows.filter((r) => r.two).length,
    maxCalls: Math.max(...rows.map((r) => r.calls || 0)), maxTris: Math.max(...rows.map((r) => r.tris || 0)), jumpMax: big, jumpCut: bigCut,
    timeline: { victory: at((r) => r.mode === 'victory'), arrive: at((r) => r.mode === 'arrive'), cineEnd: at((r, k) => k > 5 && !r.cine), corpseGone: at((r) => r.kill && r.kill.gone), eVisible: at((r) => r.mode === 'arrive' && r.eVis), intro: at((r) => r.mode === 'intro'), stalk: at((r) => r.mode === 'stalk'), t0 }, fin, errs };
  fs.writeFileSync(path.join(SLICE2, 'shots', `trans_${name}.json`), JSON.stringify({ sum, rows }, null, 0));
  files.forEach(([, f]) => fs.unlinkSync(f)); fs.rmdirSync(tmp);
  console.log(JSON.stringify(sum)); await b.close(); })();
