// eb_moko.js（docs/161 §18.2・§18.10、担当 EB）：猛攻の帯。遊ぶ画（390×844、画素比 1）で、遊びの時間（gt）0.1 秒ごとに撮って並べる。
//   node tools/eb_moko.js [stage=4] [set=5] [出力=shots/arms/moko_<stage>_<set>.jpg]
//   段 1（入り）：息を吸う構えの頭から 0.1 秒ごと、1 打目の予兆まで。
//   段 2（条件 1）：最後から 2 打目の当たりの 0.1 秒前から、最後の打ち（間 0.18 秒）の当たりまで。弾いている最中に次の予兆が見えるか。
//   段 3（条件 3）：猛攻の打ちの予兆の最中に斬る（模擬の入力 S.flick('U') を入れる）→ 受け止めの火花・音・押し。斬った瞬間から 0.1 秒ごと。
//   BOT（既定 expertv）が弾く。SEED（既定 7）。CAP 秒（既定 400）で打ち切る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [st = '4', set = '5', outArg] = process.argv.slice(2), out = outArg || path.join(SLICE2, 'shots', 'arms', `moko_${st}_${set}.jpg`);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'expertv'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}${process.env.Q ? '&' + process.env.Q : ''}`);
  const T0 = Date.now(), CAP = +(process.env.CAP || 400) * 1000, rows = [[], [], []], tmp = [];
  let n = 0;
  const snap = async (row, lab, o) => { const f = path.join(SLICE2, 'shots', 'arms', `_mk${st}_${row}_${n++}.png`); await p.screenshot({ path: f }); tmp.push(f); const W = 210, H = 260, x = Math.max(0, Math.min(390 - W, ((o && o.sx) || 195) - W / 2)), y = Math.max(0, Math.min(844 - H, ((o && o.sy) || 422) - H / 2)), fz = f.replace(/\.png$/, '_z.png'); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } }); tmp.push(fz); rows[row].push({ f, fz, lab }); };
  // 進める：遊びの時間が to になるまで（描画は最後の 1 コマだけ）。条件 stop が真になったら止める
  const until = (js) => p.evaluate((js) => { const L = window.__slice, C = L.R.combat; const fn = new Function('S', 'C', 'return (' + js + ');'); for (let i = 0; i < 60 * 30; i++) { const S = C.sim(); if (S && fn(S, C)) { L.tick(1 / 60, true); return { gt: +S.gt.toFixed(3) }; } L.tick(1 / 60, false); } return null; }, js);
  const stepTo = (gt) => p.evaluate((gt) => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 600; i++) { const S = C.sim(); if (!S || S.gt >= gt - 1e-4) break; L.tick(1 / 120, false); } L.tick(1 / 600, true); const S = C.sim(), a = S.action, K = S.M && S.M.mk; return { gt: +S.gt.toFixed(3), mode: S.mode, act: a ? a.name : '', T: a ? +a.T.toFixed(3) : 0, t0: a ? +a.t0.toFixed(3) : 0, res: a && a.resolved ? a.res : '', st: K ? K.st : '', i: K ? K.i : -1, of: S.M ? S.M.count : 0, d: +Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z).toFixed(1), lr: S.lastResult || '', ...(() => { const T = L.THREE, e = L.R.enemy; if (!e) return { sx: 195, sy: 422 }; const bb = new T.Box3().setFromObject(e.root), h = L.R.hero && L.R.hero.root ? new T.Box3().setFromObject(L.R.hero.root) : bb, c = new T.Vector3((bb.min.x + bb.max.x + h.min.x + h.max.x) / 4, (bb.min.y + bb.max.y + h.min.y + h.max.y) / 4, (bb.min.z + bb.max.z + h.min.z + h.max.z) / 4).project(L.camera); return { sx: (c.x * 0.5 + 0.5) * innerWidth, sy: (0.5 - c.y * 0.5) * innerHeight }; })() }; }, gt);
  const info = () => p.evaluate(() => { const S = window.__slice.R.combat.sim(), a = S.action, K = S.M && S.M.mk; return { gt: S.gt, st: K ? K.st : '', i: K ? K.i : -1, of: S.M ? S.M.count : 0, at: K ? K.at : 0, act: a ? a.name : '', T: a ? a.T : 0, t0: a ? a.t0 : 0, mode: S.mode }; });
  const lab = (o, base) => `${(o.gt - base >= 0 ? '+' : '') + (o.gt - base).toFixed(1)}s ${o.mode}${o.act ? ' ' + o.act : ''}${o.act && o.t0 ? ' 予兆+' + (o.gt - o.t0).toFixed(2) : ''}${o.res ? ' ' + o.res : ''} ${o.d}m`;
  // 段 1：入り
  let r = await until("S.M && S.M.mk && S.M.mk.st === 'in'"); if (!r) { console.log('入りが来ない'); }
  else { let o = await info(); const g0 = o.gt; for (let k = 0; k < 8; k++) { const s = await stepTo(g0 + 0.1 * k); await snap(0, lab(s, g0) + (s.st === 'in' ? ' 入り' : ''), s); }
    // 段 2：最後から 2 打目の当たりを待つ（同じ猛攻の中で）
    r = await until("S.M && S.M.mk && S.M.mk.st === 'run' && S.action && !S.action.resolved && S.M.mk.i === S.M.count - 2");
    if (r) { o = await info(); const Tp = o.T; for (let k = 0; k < 12; k++) { const s = await stepTo(Tp - 0.1 + 0.1 * k); await snap(1, lab(s, Tp) + (s.i === s.of - 1 && s.act ? ' 最後の打ち' : ''), s); if (s.res && s.gt > Tp + 0.3) break; } }
  }
  // 段 3：次の猛攻の打ちの予兆の最中に斬る
  while (Date.now() - T0 < CAP && !rows[2].length) {
    r = await until("S.M && S.M.mk && S.M.mk.st === 'run' && S.action && !S.action.resolved && S.gt >= S.action.t0 + 0.05 && S.action.T - S.gt > 0.3 && Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z) < 2.6"); if (!r) break;
    const c = await p.evaluate(() => { const S = window.__slice.R.combat.sim(); window.__mkB = S.mokoBlk || 0; S.flick('U'); return { gt: S.gt }; });
    for (let k = 0; k < 6; k++) { const s = await stepTo(c.gt + 0.1 * k); const bl = await p.evaluate(() => (window.__slice.R.combat.sim().mokoBlk || 0) - window.__mkB); await snap(2, lab(s, c.gt) + (k === 0 ? ' 斬る' : '') + (bl ? ' 受け止め' : ''), s); }
  }
  const lj = path.join(SLICE2, 'shots', 'arms', `_mk${st}.json`); fs.writeFileSync(lj, JSON.stringify(rows));
  execFileSync('python3', ['-c', `
import json,sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 13)
rows = json.load(open(sys.argv[1])); W, H, TOP = 195, 422, 34
N = max(len(r) for r in rows) or 1
im = Image.new('RGB', (W * N, len(rows) * (H + TOP)), (40, 40, 40)); D = ImageDraw.Draw(im)
NAMES = ['入り（息を吸う構え）', '条件1：最後の間 0.18 秒（前の打ちの当たり＝0）', '条件3：予兆の最中に斬る→受け止め']
for ri, r in enumerate(rows):
    y = ri * (H + TOP)
    for ci, c in enumerate(r):
        x = ci * W; D.text((x + 2, y + 2), (NAMES[ri] + ' ' if ci == 0 else ''), font=F, fill=(140, 220, 255)); D.text((x + 2, y + 17), c['lab'][:30], font=F, fill=(255, 230, 140))
        im.paste(Image.open(c['f']).convert('RGB').resize((W, H), Image.LANCZOS), (x, y + TOP))
im.thumbnail((1600, 4000)); im.save(sys.argv[2], quality=88); print(im.size)
W2, H2 = 210, 260
zz = Image.new('RGB', (W2 * N, len(rows) * (H2 + TOP)), (40, 40, 40)); Z = ImageDraw.Draw(zz)
for ri, r in enumerate(rows):
    y = ri * (H2 + TOP)
    for ci, c in enumerate(r):
        x = ci * W2; Z.text((x + 2, y + 2), (NAMES[ri] if ci == 0 else ''), font=F, fill=(140, 220, 255)); Z.text((x + 2, y + 17), c['lab'][:32], font=F, fill=(255, 230, 140))
        zz.paste(Image.open(c['fz']).convert('RGB'), (x, y + TOP))
zz.thumbnail((1600, 4000)); zz.save(sys.argv[2].replace('.jpg', '_z.jpg'), quality=88); print(zz.size)
`, lj, out], { stdio: 'inherit' });
  if (process.env.KEEP) { for (const f of tmp) fs.renameSync(f, path.join(process.env.KEEP, path.basename(f))); } else for (const f of tmp) fs.unlinkSync(f); fs.unlinkSync(lj);
  console.log(JSON.stringify({ rows: rows.map((r) => r.map((c) => c.lab)), errs: errs.length, err0: errs[0] })); await b.close();
})();
