// 風乗りの合図（js/kazecue.js、docs/149 §8）の止め絵と連続のコマ。node tools/kc_shots.js [ステージ=1,2,3,4,5,6,7] [出す所]
//   各ステージを bot（human、seed 7、技は全部）で進め、合図が出て 0.15 秒たったコマで止め絵（同じコマを ?kazecue=0 でも撮る＝合図だけの差）、
//   その前後 0.1 秒ごとに 6 枚。合図の画素の明るさ（差の画の最大の輝度）と、人物の画素を合図が覆う割合（main.js L.occ と同じ考え：人物の深さの前に描けた合図の画素）を出す。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ST = (process.argv[2] || '1,2,3,4,5,6,7').split(','), OUT = process.argv[3] || path.join(SLICE2, 'shots', 'kc'); fs.mkdirSync(OUT, { recursive: true });
const MAXF = +(process.env.MAXF || 60 * 160);
(async () => { const b = await launch(); const res = {};
  for (const st of ST) { const q = `stage=${st}&autostart&bot=human&seed=7&q=high&skills=all&noteach`;
    const { p, errs } = await open(b, 390, 844, 1, q);
    // 合図が出て k が 1 に近い所まで進める（8 コマずつ）
    //   headless の手で進める遊びは 1 戦目の後に次へ進まない（勝ちのまま）。場面を作る：最初に弾いた後、bot を外し（主人公は待つ）、のけぞりの間に相手を 6.5m 先へ置く（修練の風乗りと同じ手。決まりは変えない。結果に forced）
    const r = await p.evaluate((MAXF) => { const L = window.__slice, C = L.R.combat; let f = 0, on = 0, forced = false; while (f < MAXF) { L.tick(1 / 60, false); f++;
        if (f > 60 * (+window.__kcWait || 0)) { const S = C.sim(); if (S && S.mode === 'staggered' && S.counterUntil > S.gt) { if (C.live) C.live.bot = null; forced = true; const d = S.dirPE(); if (d.d < 6.0 && !S.pa) { S.e.x = S.p.x + d.x * 6.5; S.e.z = S.p.z + d.z * 6.5; } S.counterUntil = Math.max(S.counterUntil, S.gt + 0.2); S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2); } }
        const K = L.kazeCue; if (K && K.stat.on) { on++; if (on >= 9) break; } else on = 0; } return { f, found: f < MAXF, forced, shown: L.kazeCue ? +L.kazeCue.stat.shownSec.toFixed(2) : -1 }; }, MAXF);
    if (!r.found) { res[st] = { found: false, errs: errs.length }; console.log(st, JSON.stringify(res[st])); await p.context().close(); continue; }
    const frames = []; const shot = async (lb) => { await p.evaluate(() => window.__slice.tick(1 / 60, true)); const f = path.join(OUT, `_k${st}_${frames.length}.png`); await p.screenshot({ path: f }); frames.push(f); };
    await shot('on');   // 止め絵（合図あり）
    const occ = await p.evaluate(() => { const L = window.__slice, T = L.THREE, R0 = L.renderer, sc = L.scene, cam = L.camera, m = sc.getObjectByName('kazeCue'); if (!m || !m.visible) return null;
      const rt = new T.WebGLRenderTarget(270, 480, { depthBuffer: true }), vis = []; sc.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) vis.push([o, o.visible]); });
      const isChar = (o) => { for (let q = o; q; q = q.parent) if (q === L.hero.root || (L.R.enemy && q === L.R.enemy.root)) return true; return false; };
      const read = () => { const a = new Uint8Array(270 * 480 * 4); R0.readRenderTargetPixels(rt, 0, 0, 270, 480, a); return a; };
      R0.setClearColor(0x000000, 1); for (const [o, v] of vis) o.visible = isChar(o) && v; sc.overrideMaterial = new T.MeshBasicMaterial({ color: 0xffffff }); R0.setRenderTarget(rt); R0.clear(); R0.render(sc, cam); sc.overrideMaterial = null; const A = read();
      sc.overrideMaterial = new T.MeshBasicMaterial({ colorWrite: false }); R0.clear(); R0.render(sc, cam); sc.overrideMaterial = null; for (const [o, v] of vis) o.visible = o === m && v; const ac = R0.autoClear; R0.autoClear = false; R0.render(sc, cam); R0.autoClear = ac; const B = read();
      for (const [o, v] of vis) o.visible = v; R0.setRenderTarget(null); rt.dispose(); let ch = 0, cov = 0; for (let i = 0; i < 270 * 480; i++) if (A[i * 4] > 128) { ch++; if (B[i * 4] + B[i * 4 + 1] > 40) cov++; } return { charPx: ch, coverPx: cov, cover: ch ? +(cov / ch).toFixed(4) : 0 }; });
    const tickAt = await p.evaluate(() => window.__slice.frames);
    for (let i = 0; i < 5; i++) { await p.evaluate(() => { for (let k = 0; k < 6; k++) window.__slice.tick(1 / 60, false); }); await shot('seq'); }
    await p.context().close();
    // 同じコマを合図なしで（決まりは同じなので、同じ seed・同じコマ数で同じ形）
    const { p: p2 } = await open(b, 390, 844, 1, q + '&kazecue=0'); await p2.evaluate((n) => { const L = window.__slice, C = L.R.combat; for (let f = 1; f <= n; f++) { L.tick(1 / 60, false); if (f > 60 * (+window.__kcWait || 0)) { const S = C.sim(); if (S && S.mode === 'staggered' && S.counterUntil > S.gt) { if (C.live) C.live.bot = null; const d = S.dirPE(); if (d.d < 6.0 && !S.pa) { S.e.x = S.p.x + d.x * 6.5; S.e.z = S.p.z + d.z * 6.5; } S.counterUntil = Math.max(S.counterUntil, S.gt + 0.2); S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2); } } } L.tick(1 / 60, true); }, r.f);
    const off = path.join(OUT, `_k${st}_off.png`); await p2.screenshot({ path: off }); await p2.context().close();
    const lum = JSON.parse(execFileSync('python3', ['-c', `
import json; from PIL import Image, ImageChops
a=Image.open('${frames[0]}').convert('RGB'); b=Image.open('${off}').convert('RGB'); d=ImageChops.difference(a,b).convert('L'); px=list(d.getdata()); n=sum(1 for v in px if v>12)
L=a.convert('L'); m=[L.getpixel((i%a.width,i//a.width)) for i,v in enumerate(px) if v>12]; print(json.dumps({'cuePx':n,'cueLumMax':max(m) if m else 0,'cueLumMean':round(sum(m)/len(m),1) if m else 0,'frameLumMax':max(L.getdata())}))`]).toString());
    res[st] = Object.assign({ found: true, frame: r.f, forced: r.forced, tickAt }, lum, { occ }, { errs: errs.length ? errs.slice(0, 4) : 0 }); console.log(st, JSON.stringify(res[st]));
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `kc_s${st}.png`), off, ...frames], { env: Object.assign({}, process.env, { COLS: '7', H: '560' }) });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${path.join(OUT, `kc_s${st}.png`)}').convert('RGB').save('${path.join(OUT, `kc_s${st}.jpg`)}', quality=82)`]); fs.unlinkSync(path.join(OUT, `kc_s${st}.png`));
    for (const f of [off, ...frames]) fs.unlinkSync(f); }
  fs.writeFileSync(path.join(OUT, 'kc.json'), JSON.stringify(res, null, 1)); await b.close(); })();
