// 直しの前（?perf=0）と後で、見た目が同じかを確かめる（docs/127）。
//   node tools/perf_look.js [stage=1] [戦いの数=3]   出力：shots/perf/look_s<stage>.png（上が前・中が後・下が差×8）と look_s<stage>.json
//   ・合羽の絵（主人公と、各戦いの duel:start の後の相手）の画素を比べる（指紋＝全画素の FNV、違う画素の数）。
//   ・画：各戦いの fightStart から 90 コマ後（出来事に合わせるので、用意の待ちで始まりがずれても同じ場面になる）を撮り、画素の差を数える。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '1', NF = +(process.argv[3] || 3), OUT = path.join(SLICE2, 'shots', 'perf'); fs.mkdirSync(OUT, { recursive: true });
async function grab(b, q) {
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}&${q}`);
  await p.evaluate(() => { window.__pc = (C) => { const pc = C && C.poncho; if (!pc) return null; const d = pc.cv.getContext('2d').getImageData(0, 0, pc.cv.width, pc.cv.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 1) h = Math.imul(h ^ d[i], 16777619); return { h: h >>> 0, d: Array.from(d.filter((_, i) => i % 97 === 0)) }; }; });
  const out = { hero: await p.evaluate(() => window.__pc(window.__slice.hero)), fights: [] }; let lastEv = 0, seen = 0, wait = -1, shots = [];
  for (let k = 0; k < 40000 && seen <= NF; k++) {
    const r = await p.evaluate(([lastEv, draw]) => { const L = window.__slice, S = L.R.combat.sim(); L.tick(1 / 60, draw);   /* 描くのは 8 コマに 1 回と撮る前（前と後で同じ） */ let fs = false; if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { if (S.events[lastEv++].type === 'fightStart') fs = true; } }
      { const el = document.querySelector('#ui .res'); if (L.R.state.phase === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }
      return { lastEv, fs, ei: S ? S.ei : -1 }; }, [lastEv, k % 8 === 0 || (wait > 0 && wait < 4)]);
    lastEv = r.lastEv; if (r.fs) { seen++; wait = 90; }
    if (wait > 0 && --wait === 0) { const f = path.join(OUT, `_look_${q.replace(/\W/g, '')}_${shots.length}.png`); await p.screenshot({ path: f }); shots.push(f);
      out.fights.push({ ei: r.ei, poncho: await p.evaluate(() => window.__pc(window.__slice.enemy)) }); }
  }
  out.shots = shots; out.errs = errs; await p.close(); return out;
}
(async () => {
  const b = await launch(); const A = await grab(b, 'perf=0'), B = await grab(b, 'perf=1');
  const cmpP = (a, c) => (!a || !c ? null : { same: a.h === c.h, diffSample: a.d.reduce((n, v, i) => n + (v !== c.d[i] ? 1 : 0), 0) });
  const res = { stage: ST, hero: cmpP(A.hero, B.hero), fights: A.fights.map((f, i) => ({ ei: f.ei, eiAfter: B.fights[i] && B.fights[i].ei, poncho: cmpP(f.poncho, B.fights[i] && B.fights[i].poncho) })), errs: [A.errs, B.errs] };
  // 画の差（Python の PIL で：平均の差・差が 30 を越える画素の数・3 段の並べ画）
  const { execFileSync } = require('child_process');
  const py = `import sys,json\nfrom PIL import Image, ImageChops\nA=sys.argv[1].split(',');B=sys.argv[2].split(',');o=[]\nims=[]\nfor a,b in zip(A,B):\n  x=Image.open(a).convert('RGB');y=Image.open(b).convert('RGB');d=ImageChops.difference(x,y);g=d.convert('L');h=g.histogram();n=sum(h[31:]);m=sum(i*c for i,c in enumerate(h))/(x.size[0]*x.size[1]);o.append({'mean':round(m,3),'px30':n});ims.append((x,y,d.point(lambda v:min(255,v*8))))\nW,H=ims[0][0].size;s=min(1.0,1600/(W*len(ims)));out=Image.new('RGB',(int(W*len(ims)*s),int(H*3*s)))\nfor i,(x,y,d) in enumerate(ims):\n  for j,im in enumerate((x,y,d)): out.paste(im.resize((int(W*s),int(H*s))),(int(i*W*s),int(j*H*s)))\nout.save(sys.argv[3],quality=88)\nprint(json.dumps(o))`;
  const n = Math.min(A.shots.length, B.shots.length);
  if (n) res.frames = JSON.parse(execFileSync('python3', ['-c', py, A.shots.slice(0, n).join(','), B.shots.slice(0, n).join(','), path.join(OUT, `look_s${ST}.jpg`)]).toString());
  for (const f of [...A.shots, ...B.shots]) fs.unlinkSync(f);
  fs.writeFileSync(path.join(OUT, `look_s${ST}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
