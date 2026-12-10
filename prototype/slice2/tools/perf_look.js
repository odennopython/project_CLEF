// 直しの前（?perf=0）と後で、見た目が同じかを確かめる（docs/127）。
//   node tools/perf_look.js [stage=1] [戦いの数=3]   出力：shots/perf/look_s<stage>.png（上が前・中が後・下が差×8）と look_s<stage>.json
//   ・合羽の絵（主人公と、各戦いの duel:start の後の相手）の画素を比べる（指紋＝全画素の FNV、違う画素の数）。
//   ・画：各戦いを ?duel=N から始めて 90 コマ後を撮り、画素の差を数える（Math.random も種をそろえる）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '1', NF = +(process.argv[3] || 3), OUT = path.join(SLICE2, 'shots', 'perf'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG ? '_' + process.env.TAG : '';   // 出力名の添え字（例 TAG=skiptex → look_s1_skiptex.json）
// 各戦いを ?duel=N から始める（暗転の中で相手を用意し切る＝前と後で同じ場面になる）。始まりから 90 コマ後を撮る。
//   （遊びの通しで撮ると、直した後は相手の用意が早いので登場の時刻がずれ、別の場面になる＝見た目の比べにならない）
async function grab(b, q, side) {
  const out = { fights: [], shots: [], errs: [] };
  for (let n = 1; n <= NF; n++) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}&duel=${n}&${q}`);
    await p.evaluate(() => { window.__pc = (C) => { const pc = C && C.poncho; if (!pc) return null; const d = pc.cv.getContext('2d').getImageData(0, 0, pc.cv.width, pc.cv.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 1) h = Math.imul(h ^ d[i], 16777619); return { h: h >>> 0, d: Array.from(d.filter((_, i) => i % 97 === 0)) }; }; });
    await p.evaluate(() => { Math.random = (() => { let t = 12345; return () => { t = (t * 16807) % 2147483647; return (t - 1) / 2147483646; }; })(); });   // 舞う埃などの乱数を前と後でそろえる
    for (let k = 0; k < 90; k++) await p.evaluate((d) => window.__slice.tick(1 / 60, d), k % 8 === 0 || k > 86);
    const f = path.join(OUT, `_look_s${ST}${side}_${q.replace(/\W/g, '')}_${n}.png`); await p.screenshot({ path: f }); out.shots.push(f);
    if (process.env.CLOSE) for (const who of ['hero', 'enemy']) {   // 寄りの画（CLOSE=1）：人物の胸の高さ、2.4m 先から撮る（カメラだけ置き直して 1 回描く。遊びの時間は進めない）
      await p.evaluate((who) => { const L = window.__slice, C = who === 'hero' ? L.hero : L.enemy, cam = L.camera, T = L.THREE, c = C.root.getWorldPosition(new T.Vector3()); c.y += 1.15;
        const sv = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov }; cam.position.set(c.x + 1.2, c.y + 0.2, c.z + (who === 'hero' ? 2.1 : -2.1)); cam.lookAt(c); cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        L.post.render(L.scene, cam); window.__sv = sv; }, who);
      const g = path.join(OUT, `_look_s${ST}${side}_${q.replace(/\W/g, '')}_${n}_${who}.png`); await p.screenshot({ path: g }); out.shots.push(g);
      await p.evaluate(() => { const L = window.__slice, cam = L.camera, sv = window.__sv; cam.position.copy(sv.p); cam.quaternion.copy(sv.q); cam.fov = sv.f; cam.updateProjectionMatrix(); }); }
    if (n === 1) out.hero = await p.evaluate(() => window.__pc(window.__slice.hero));
    out.fights.push({ ei: n - 1, poncho: await p.evaluate(() => window.__pc(window.__slice.enemy)) }); out.errs.push(...errs); await p.close();
  }
  return out;
}
(async () => {
  const b = await launch(); const A = await grab(b, process.env.QA || 'perf=0', 'a'), B = await grab(b, process.env.QB || 'perf=1', 'b');   // QA/QB で比べる二つを替えられる（例 QA=skiptex=0 QB=skiptex=1）
  const cmpP = (a, c) => (!a || !c ? null : { same: a.h === c.h, diffSample: a.d.reduce((n, v, i) => n + (v !== c.d[i] ? 1 : 0), 0) });
  const res = { stage: ST, hero: cmpP(A.hero, B.hero), fights: A.fights.map((f, i) => ({ ei: f.ei, poncho: cmpP(f.poncho, B.fights[i] && B.fights[i].poncho) })), errs: [A.errs, B.errs] };
  // 画の差（Python の PIL で：平均の差・差が 30 を越える画素の数・3 段の並べ画）
  const { execFileSync } = require('child_process');
  const py = `import sys,json\nfrom PIL import Image, ImageChops\nA=sys.argv[1].split(',');B=sys.argv[2].split(',');o=[]\nims=[]\nfor a,b in zip(A,B):\n  x=Image.open(a).convert('RGB');y=Image.open(b).convert('RGB');d=ImageChops.difference(x,y);g=d.convert('L');h=g.histogram();n=sum(h[31:]);m=sum(i*c for i,c in enumerate(h))/(x.size[0]*x.size[1]);o.append({'mean':round(m,3),'px30':n});ims.append((x,y,d.point(lambda v:min(255,v*8))))\nW,H=ims[0][0].size;s=min(1.0,1600/(W*len(ims)));out=Image.new('RGB',(int(W*len(ims)*s),int(H*3*s)))\nfor i,(x,y,d) in enumerate(ims):\n  for j,im in enumerate((x,y,d)): out.paste(im.resize((int(W*s),int(H*s))),(int(i*W*s),int(j*H*s)))\nout.save(sys.argv[3],quality=88)\nprint(json.dumps(o))`;
  const n = Math.min(A.shots.length, B.shots.length);
  if (n) res.frames = JSON.parse(execFileSync('python3', ['-c', py, A.shots.slice(0, n).join(','), B.shots.slice(0, n).join(','), path.join(OUT, `look_s${ST}${TAG}.jpg`)]).toString());
  for (const f of [...A.shots, ...B.shots]) fs.unlinkSync(f);
  fs.writeFileSync(path.join(OUT, `look_s${ST}${TAG}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
