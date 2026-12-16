// eb_ukk.js（docs/161 §18.3、担当 EB）：受けの構えの止め絵。遊ぶ画（390×844、画素比 1）の同じ相手で「受けの構え・ふだんの構え・予兆」を並べる。
//   受けの構え（遠い）＝相手まで 3.0m 以上（構えに入るのは 4.6m の内）
//   node tools/eb_ukk.js [stage=7] [set=2] [出力=shots/arms/ukk_<stage>_<set>.jpg]   上の段＝画面全体（見え方の大きさ）、下の段＝相手のまわりを 2 倍
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [st = '7', set = '2', outArg] = process.argv.slice(2), out = outArg || path.join(SLICE2, 'shots', 'arms', `ukk_${st}_${set}.jpg`);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'still'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}${process.env.Q ? '&' + process.env.Q : ''}`);
  const shots = [];
  for (const [kind, lab] of [['ukk', '受けの構え'], ['far', '受けの構え（遠い）'], ['ready', 'ふだんの構え'], ['tell', '予兆']]) {
    const r = await p.evaluate((kind) => { const L = window.__slice, C = L.R.combat, T = L.THREE;
      for (let i = 0; i < 60 * 70; i++) { L.tick(1 / 60, i % 10 === 9); const S = C.sim(); if (!S || !S.e || !L.R.enemy) continue; const a = S.action;
        const d = Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z), ok = kind === 'ukk' ? S.uk && S.gt >= S.uk.on + 0.25 : kind === 'far' ? S.uk && S.gt >= S.uk.on + 0.1 && d >= 3.0 : kind === 'ready' ? !S.uk && S.mode === 'stalk' && !a && S.gt - (S.ukEnd || -9) > 0.8 : a && !a.resolved && S.gt >= a.t0 + (a.O + a.W) * 0.6 && S.gt < a.t0 + a.O + a.W && !/^hangeki/.test(a.name);
        if (ok) { L.tick(1 / 60, true); const e = L.R.enemy, bb = new T.Box3().setFromObject(e.root), c = new T.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).project(L.camera);
          return { gt: +S.gt.toFixed(2), d: +Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z).toFixed(1), act: a ? a.name : '', sx: (c.x * 0.5 + 0.5) * innerWidth, sy: (0.5 - c.y * 0.5) * innerHeight }; } }
      return null; }, kind);
    if (!r) { console.log(JSON.stringify({ kind, err: 'not found' })); continue; }
    const f = path.join(SLICE2, 'shots', 'arms', `_ukk_${kind}.png`), fz = path.join(SLICE2, 'shots', 'arms', `_ukk_${kind}_z.png`);
    await p.screenshot({ path: f }); const W = 170, H = 230, x = Math.max(0, Math.min(390 - W, r.sx - W / 2)), y = Math.max(0, Math.min(844 - H, r.sy - H / 2)); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } });
    shots.push({ f, fz, lab: `${lab} ${r.gt}s 距離${r.d}m ${r.act}` }); console.log(JSON.stringify(Object.assign({ kind }, r)));
  }
  const lj = path.join(SLICE2, 'shots', 'arms', '_ukk.json'); fs.writeFileSync(lj, JSON.stringify(shots));
  execFileSync('python3', ['-c', `
import json,sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 15)
d = json.load(open(sys.argv[1])); n = len(d)
sh = Image.new('RGB', (394 * n - 4, 26 + 844 + 4 + 460), (40, 40, 40))
for i, c in enumerate(d):
    D = ImageDraw.Draw(sh); D.text((394 * i + 4, 4), c['lab'], font=F, fill=(255, 230, 140))
    sh.paste(Image.open(c['f']).convert('RGB'), (394 * i, 26)); z = Image.open(c['fz']).convert('RGB').resize((340, 460), Image.LANCZOS); sh.paste(z, (394 * i + 25, 26 + 844 + 4))
sh.thumbnail((1600, 1600)); sh.save(sys.argv[2], quality=88); print(sh.size)
`, lj, out], { stdio: 'inherit' });
  for (const c of shots) { fs.unlinkSync(c.f); fs.unlinkSync(c.fz); } fs.unlinkSync(lj);
  console.log(JSON.stringify({ errs: errs.length, err0: errs[0] })); await b.close();
})();
