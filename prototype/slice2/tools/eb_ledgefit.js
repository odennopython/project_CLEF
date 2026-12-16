// eb_ledgefit.js（docs/161 §17、担当 EB）：S7 の越屋根・帯の上に立つ敵の足元を、前（?ledgefit=0）と後（既定）で 0.1 秒ごとに並べる（QA Q25）。
//   node tools/eb_ledgefit.js <ledge|lane|fall> [出力=shots/arms/lf_<種>.jpg]   fall：組 5 の高い帯の上で倒れた所から（§17.8）   ledge：組 7（越屋根の降り打ち）で、段の上で構え合いになった所から。lane：組 5（並走の屋根）で、帯の伸びが 15m を超えた所から
//   コマは遊ぶ画（390×844、画素比 1）の敵のまわり 190×260 を切り出す。上の段＝前、下の段＝後。見出し：ゲームの時計・敵の足（板の底）の高さ・描かれた面（足の下へ打った光線＋地形の上下）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const kind = process.argv[2] || 'ledge', out = process.argv[3] || path.join(SLICE2, 'shots', 'arms', `lf_${kind}.jpg`), N = +(process.env.N || 8), set = kind === 'lane' || kind === 'fall' ? 6 : 8;
  const b = await launch(); const rows = [];
  for (const q of ['ledgefit=0', '']) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${process.env.SEED || 3}&q=high&fresh&noteach&stage=7&set=${set}${q ? '&' + q : ''}`);
    const ok = await p.evaluate((kind) => { const L = window.__slice, C = L.R.combat, TR = L.R.terrain;
      for (let i = 0; i < 60 * 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = C.sim(); if (!S || !S.e) continue;
        if (kind === 'ledge' && S.onLedge && (S.e.hy || 0) > 1.5 && (S.mode === 'stalk' || S.mode === 'intro')) return true;
        if (kind === 'lane' && S.lane && TR.stretch.E > 15 && S.mode === 'stalk') return true;
        if (kind === 'fall' && S.lane && S.lane.dy > 0 && (S.mode === 'falling' || S.mode === 'victory')) return true; } return false; }, kind);
    const fr = [];
    for (let k = 0; k < N && ok; k++) {
      if (k) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) L.tick(1 / 60, false); });
      const r = await p.evaluate(() => { const L = window.__slice, R = L.R, T = L.THREE, S = R.combat.sim(), e = R.enemy, TR = R.terrain; L.tick(1 / 60, true);
        const bb = new T.Box3().setFromObject(e.board || e.root), c = new T.Vector3((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2), sc = c.clone().project(L.camera);
        const list = []; L.scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh) return; let sk = false; for (let x = o; x; x = x.parent) if (x === e.root || (L.hero && x === L.hero.root) || x.visible === false) sk = true; const m = o.material; if (sk || !m || Array.isArray(m) || m.transparent || m.depthWrite === false) return; list.push(o); });
        const rc = new T.Raycaster(); rc.set(new T.Vector3(c.x, c.y + 0.6, c.z), new T.Vector3(0, -1, 0)); rc.far = 8; const h = rc.intersectObjects(list, false)[0], g = h ? h.point.y + TR.rel(h.point.z) : null;
        return { gt: +S.gt.toFixed(1), foot: +bb.min.y.toFixed(2), g: g == null ? null : +g.toFixed(2), sx: (sc.x * 0.5 + 0.5) * innerWidth, sy: (0.5 - sc.y * 0.5) * innerHeight, E: +TR.stretch.E.toFixed(0) }; });
      const f = path.join(SLICE2, 'shots', 'arms', `_lf_${kind}_${q ? 0 : 1}_${k}.png`), W = 190, H = 260, x = Math.max(0, Math.min(390 - W, r.sx - W / 2)), y = Math.max(0, Math.min(844 - H, r.sy - H * 0.6));
      await p.screenshot({ path: f, clip: { x, y, width: W, height: H } }); fr.push({ f, lab: `${q ? '前' : '後'} ${r.gt}s 足${r.foot} 面${r.g == null ? '無' : r.g}` });
    }
    rows.push(fr); console.log(JSON.stringify({ q, ok, errs: errs.length, n: fr.length })); await p.close();
  }
  const lab = path.join(SLICE2, 'shots', 'arms', `_lf_${kind}.json`); fs.writeFileSync(lab, JSON.stringify(rows));
  execFileSync('python3', ['-c', `
import json,sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 13)
rows = json.load(open(sys.argv[1])); n = max(len(r) for r in rows)
sh = Image.new('RGB', (194 * n - 4, 284 * len(rows) - 4), (40, 40, 40))
for j, r in enumerate(rows):
    for i, c in enumerate(r):
        o = Image.new('RGB', (190, 280), (20, 16, 40)); o.paste(Image.open(c['f']).convert('RGB'), (0, 20)); ImageDraw.Draw(o).text((3, 2), c['lab'], font=F, fill=(255, 220, 120) if c['lab'].startswith('前') else (160, 230, 255)); sh.paste(o, (194 * i, 284 * j))
sh.save(sys.argv[2], quality=88); print(sh.size)
`, lab, out], { stdio: 'inherit' });
  for (const r of rows) for (const c of r) fs.unlinkSync(c.f); fs.unlinkSync(lab);
  await b.close();
})();
