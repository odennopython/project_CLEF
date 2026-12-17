// eb_ukk.js（docs/161 §18.3・§18.8、担当 EB）：受けの構えの止め絵。遊ぶ画（390×844、画素比 1）の同じ相手で「受けの構え・ふだんの構え・予兆」を、近い（2〜2.8m）と遠い（4m 以上。予兆は 3.4m 以上：打ちは届く所で始まるので 4m の外ではほぼ出ない）の 2 段に並べる。
//   node tools/eb_ukk.js [stage=7] [set=2] [出力=shots/arms/ukk_<stage>_<set>.jpg]   相手のまわりを 2 倍にした帯は <出力>_z.jpg
//   構え：近い・遠いとも、構えていない時に模擬の状態へ構えを入れて撮る（自然に入るのは 1 ステージに 1〜2 回で、待つと撮りが時間切れになる）。構えに入るのは 4.6m の内。遠くで構えている所を撮るために、4m の外で構えていない時に模擬の状態に構えを入れる（見出しに「入れた」と出す）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [st = '7', set = '2', outArg] = process.argv.slice(2), out = outArg || path.join(SLICE2, 'shots', 'arms', `ukk_${st}_${set}.jpg`);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'still'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}${process.env.Q ? '&' + process.env.Q : ''}`);
  const KINDS = [['ukk', 'near', '受けの構え'], ['ready', 'near', 'ふだんの構え'], ['tell', 'near', '予兆'], ['ukk', 'far', '受けの構え'], ['ready', 'far', 'ふだんの構え'], ['tell', 'far', '予兆']].filter(([k, r]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k + '|' + r)), got = {};
  const shots = [];
  const T0 = Date.now(), CAP = +(process.env.CAP || 420) * 1000;
  for (let round = 0; round < 12 && Object.keys(got).length < KINDS.length && Date.now() - T0 < CAP; round++) {
    const need = KINDS.filter(([k, r]) => !got[k + r]).map(([k, r]) => k + '|' + r);
    const res = await p.evaluate((need) => { const L = window.__slice, C = L.R.combat, T = L.THREE;
      for (let i = 0; i < 60 * 25; i++) { L.tick(1 / 60, i % 10 === 9); const S = C.sim(); if (!S || !S.e || !L.R.enemy) continue; const a = S.action, d = Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z);
        window.__ukG = (window.__ukG || 0) + 1 / 60;
        for (const nk of need) { const [kind, rg] = nk.split('|'), inR = rg === 'near' ? d >= 1.8 && d <= 3.2 : d >= (kind === 'tell' ? 3.4 : 4.0); if (!inR) continue;
          let forced = false;
          if (kind === 'ukk' && !S.uk && !need.includes('ready|far') && !need.includes('ready|near') && (rg === 'near' || S.gt > 3) && (S.mode === 'stalk' || S.mode === 'approach') && !a) { S.uk = { t0: S.gt, on: S.gt + 0.25, until: S.gt + 1.4 }; S.queue = []; S.modeUntil = S.gt + 1.4; forced = true; window.__ukF = true; }
          const ok = kind === 'ukk' ? S.uk && S.gt >= S.uk.on + 0.25 && (S.mode === 'stalk' || S.mode === 'approach') : kind === 'ready' ? !S.uk && S.mode === 'stalk' && !a && S.gt - (S.ukEnd || -9) > 0.8 : a && !a.resolved && S.gt >= a.t0 + (a.O + a.W) * 0.6 && S.gt < a.t0 + a.O + a.W && !/^hangeki/.test(a.name);
          if (forced) { for (let j = 0; j < 18; j++) L.tick(1 / 60, j === 17); if (!S.uk) { window.__ukF = false; continue; } }   /* 入れた構えは 0.3 秒待ってから撮る（形が入り切る） */
          if (ok || forced) { const e = L.R.enemy, bb = new T.Box3().setFromObject(e.root), c = new T.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).project(L.camera); if (!e.root.visible || Math.abs(c.x) > 0.85 || Math.abs(c.y) > 0.85 || c.z > 1) { if (forced) { S.uk = null; window.__ukF = false; } continue; }   /* 相手が画の内に居る時だけ撮る */
            L.tick(1 / 60, true); L.tick(1 / 60, true); c.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).project(L.camera);
            return { nk, gt: +S.gt.toFixed(2), d: +d.toFixed(1), act: a ? a.name : '', forced: !!(kind === 'ukk' && window.__ukF), sx: (c.x * 0.5 + 0.5) * innerWidth, sy: (0.5 - c.y * 0.5) * innerHeight }; } } }
      return null; }, need);
    if (!res) continue;
    const [kind, rg] = res.nk.split('|'); got[kind + rg] = res;
    const f = path.join(SLICE2, 'shots', 'arms', `_ukk${st}_${kind}_${rg}.png`), fz = path.join(SLICE2, 'shots', 'arms', `_ukk${st}_${kind}_${rg}_z.png`);
    await p.screenshot({ path: f }); const W = 170, H = 230, x = Math.max(0, Math.min(390 - W, res.sx - W / 2)), y = Math.max(0, Math.min(844 - H, res.sy - H / 2)); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } });
    res.f = f; res.fz = fz; console.log(JSON.stringify(Object.assign({}, res, { f: undefined, fz: undefined })));
  }
  for (const [k, r, lab] of KINDS) { const g = got[k + r]; shots.push(!process.env.ONLY || g ? g ? { f: g.f, fz: g.fz, lab: `${lab} ${g.d}m ${g.gt}s ${g.act}${g.forced ? '（入れた）' : ''}` } : { f: '', fz: '', lab: `${lab}（${r === 'far' ? '遠い' : '近い'}：撮れず）` } : null); } for (let i = shots.length - 1; i >= 0; i--) if (!shots[i]) shots.splice(i, 1);
  const lj = path.join(SLICE2, 'shots', 'arms', `_ukk${st}.json`); fs.writeFileSync(lj, JSON.stringify(shots));
  execFileSync('python3', ['-c', `
import json,sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 15)
d = json.load(open(sys.argv[1]))
sh = Image.new('RGB', (394 * 3 - 4, 2 * (26 + 844) + 4), (40, 40, 40)); zz = Image.new('RGB', (344 * 3 - 4, 2 * (26 + 460) + 4), (40, 40, 40))
for i, c in enumerate(d):
    col, row = i % 3, i // 3
    D = ImageDraw.Draw(sh); D.text((394 * col + 4, row * 874 + 4), c['lab'], font=F, fill=(255, 230, 140))
    Z = ImageDraw.Draw(zz); Z.text((344 * col + 4, row * 490 + 4), c['lab'], font=F, fill=(255, 230, 140))
    if c['f']:
        sh.paste(Image.open(c['f']).convert('RGB'), (394 * col, row * 874 + 26)); zz.paste(Image.open(c['fz']).convert('RGB').resize((340, 460), Image.LANCZOS), (344 * col, row * 490 + 26))
sh.thumbnail((1600, 1600)); sh.save(sys.argv[2], quality=88); zz.thumbnail((1600, 1600)); zz.save(sys.argv[3], quality=88); print(sh.size, zz.size)
`, lj, out, out.replace(/\.jpg$/, '_z.jpg')], { stdio: 'inherit' });
  for (const c of shots) { if (c.f) { fs.unlinkSync(c.f); fs.unlinkSync(c.fz); } } fs.unlinkSync(lj);
  console.log(JSON.stringify({ errs: errs.length, err0: errs[0] })); await b.close();
})();
