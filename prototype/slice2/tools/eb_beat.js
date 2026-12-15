// eb_beat.js（docs/161 §16、担当 EB）：ボス戦の拍の区間（type 'beat'）で、予兆（構え）と打ちが拍に乗る所を 0.1 秒ごとに撮る。遊ぶ画（390×844）。
//   node tools/eb_beat.js <名前> [stage=1] [phase=1]   主の戦いで S.runPhase(phase) で形を進め、拍に合わせた打ちが 2 つ続けて出た句を探し（1 回目）、同じ種で開き直して、その句の最初の技の予兆の頭の FROM 秒前（既定 0.2）からゲームの時計で 0.1 秒ごとに撮る（2 回目）。SKIP＝何句目か
//   BOT（既定 human）・N（コマ数、既定 24）・Q（足す問い）。出力：shots/arms/beat_<名前>.jpg・.json（コマごとの gt・次の拍までの秒・技・段（構え／溜め／打ち）・その間に鳴った拍）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st = '1', ph = '1'] = process.argv.slice(2);
  const b = await launch();
  const URL = `autostart&bot=${process.env.BOT || 'human'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&mob=0&stage=${st}&set=boss${process.env.Q ? '&' + process.env.Q : ''}`;
  let { p, errs } = await open(b, 390, 844, 1, URL);
  const OUT = path.join(SLICE2, 'shots', 'arms'); fs.mkdirSync(OUT, { recursive: true });
  let ok = false; for (let chunk = 0; chunk < 200 && !ok; chunk++) {
    ok = await p.evaluate(([ph]) => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = C.sim(); if (!S || !S.e) continue;
      const bi = C.FIGHTS ? C.FIGHTS.findIndex((f) => f.boss) : -1;
      if (S.ei === bi && S.mode === 'stalk' && !S.fightOver) { if (S.phase < ph) S.runPhase(ph); return true; } } return false; }, [+ph]); }
  if (!ok) { console.log(JSON.stringify({ name, err: 'no boss', errs })); await b.close(); return; }
  const from = +(process.env.FROM || 0.2), skip = +(process.env.SKIP || 0);
  /* 1 回目：拍に合わせた打ち（a.beat）が 2 つ続けて本当に出た句を探し、最初の打ちの時刻 s0 を覚える。2 回目：同じ種で開き直して s0−FROM まで進めて撮る（手で 1/60 ずつ進めるので同じ道筋になる） */
  const find = (skip) => p.evaluate((skip) => { const L = window.__slice; let seen = [], n = 0;
    for (let i = 0; i < 60 * 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = L.R.combat.sim(), M = S.M, a = S.action; if (!M || M.type !== 'beat') continue;
      if (a && a.beat != null && !seen.some((x) => Math.abs(x - a.beat) < 1e-6)) { seen.push(a.beat); (window.__t0 = window.__t0 || [])[seen.length - 1] = a.t0; if (seen.length >= 2 && seen[seen.length - 1] - seen[seen.length - 2] < 4 * M.bt) { if (n++ >= skip) return { s0: seen[seen.length - 2], s1: seen[seen.length - 1], t0: window.__t0[seen.length - 2], bpm: M.bpm, bt: M.bt }; } } } return null; }, skip);
  const got = await find(skip);
  if (!got) { console.log(JSON.stringify({ name, err: 'no phrase', errs })); await b.close(); return; }
  if (got) { await p.close(); ({ p } = await open(b, 390, 844, 1, URL));
    for (let chunk = 0; chunk < 200; chunk++) { const ok = await p.evaluate(([ph]) => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = C.sim(); if (!S || !S.e) continue;
      const bi = C.FIGHTS ? C.FIGHTS.findIndex((f) => f.boss) : -1; if (S.ei === bi && S.mode === 'stalk' && !S.fightOver) { if (S.phase < ph) S.runPhase(ph); return true; } } return false; }, [+ph]); if (ok) break; }
    got.at = await p.evaluate(([t]) => { const L = window.__slice; for (let i = 0; i < 60 * 60; i++) { const S = L.R.combat.sim(); if (S.gt >= t) return S.gt; L.tick(1 / 60, i % 6 === 5); } return -1; }, [got.t0 - from]); }
  const files = [], rows = [], n = +(process.env.N || 30);
  await p.evaluate(() => { window.__evN = window.__slice.R.combat.sim().events.length; });
  for (let k = 0; k < n; k++) {
    if (k > 0) await p.evaluate(([t]) => { const L = window.__slice; for (let i = 0; i < 600; i++) { if (L.R.combat.sim().gt >= t - 1 / 120) break; L.tick(1 / 60, false); } }, [got.at + k * 0.1 - 1 / 60]);   /* ゲームの時計で 0.1 秒ごと（弾きのスローの間も拍の時計と同じ物差し） */
    const r = await p.evaluate((s0) => { const L = window.__slice; L.tick(1 / 60, true); const S = L.R.combat.sim(), M = S.M, a = S.action;
      const ev = S.events.slice(window.__evN); window.__evN = S.events.length; const beats = ev.filter((e) => e.type === 'modBeat');
      let stage = ''; if (a && !a.resolved) { const g = S.gt; stage = g < a.t0 + a.O + (a.W || 0) ? '予兆' : g < a.T ? '振り' : '打ち'; } else if (a && a.resolved) stage = a.res || '済';
      const hit = ev.find((e) => e.type === 'hit' || e.type === 'parry' || e.type === 'perfect' || e.type === 'block');
      return { gt: +S.gt.toFixed(3), rel: +(S.gt - s0).toFixed(2), toBeat: M && M.type === 'beat' ? +(M.next - S.gt).toFixed(3) : null, bt: M && M.bt, act: a ? a.name : '', stage, T: a && a.T != null ? +(a.T - S.gt).toFixed(2) : null, onBeat: a && a.beat != null, beats: beats.map((e) => (e.strike ? '打' : '') + (e.cue ? '鳴' : '')), ev: hit ? hit.type : '', mode: S.mode, info: L.info ? [L.info.calls, L.info.tris] : null }; }, got.s0);
    rows.push(r); const f = path.join(OUT, `_b_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f);
  }
  const lab = rows.map((r) => `打ち${r.rel >= 0 ? '+' : ''}${r.rel.toFixed(1)}s ${r.beats.length ? '●拍' + r.beats.join('') : ''}|${r.act} ${r.stage}${r.T != null && r.stage !== '' && /予兆|振り/.test(r.stage) ? ' 打ちまで' + r.T.toFixed(1) : ''}`);
  fs.writeFileSync(path.join(OUT, `_b_${name}.lab`), JSON.stringify({ files, lab }));
  execFileSync('python3', ['-c', `
import json,sys
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 12)
d = json.load(open(sys.argv[1])); ims = []
for f, l in zip(d['files'], d['lab']):
    im = Image.open(f).convert('RGB').resize((156, 338), Image.LANCZOS); o = Image.new('RGB', (156, 372), (20, 16, 40)); o.paste(im, (0, 34))
    a, b2 = l.split('|'); D = ImageDraw.Draw(o); D.text((3, 1), a, font=F, fill=(255, 220, 90) if '拍' in a else (200, 220, 255)); D.text((3, 17), b2, font=F, fill=(255, 140, 120) if '振り' in b2 else (220, 220, 220)); ims.append(o)
cols = 10; rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
sh = Image.new('RGB', (160 * cols - 4, 376 * len(rows) - 4), (60, 60, 60))
for j, r in enumerate(rows):
    for i, im in enumerate(r): sh.paste(im, (160 * i, 376 * j))
sh.save(sys.argv[2], quality=86); print(sh.size)
`, path.join(OUT, `_b_${name}.lab`), path.join(OUT, `beat_${name}.jpg`)], { stdio: 'inherit' });
  for (const f of files) fs.unlinkSync(f); fs.unlinkSync(path.join(OUT, `_b_${name}.lab`));
  fs.writeFileSync(path.join(OUT, `beat_${name}.json`), JSON.stringify({ name, got, rows, errs }, null, 1));
  console.log(JSON.stringify({ name, got, errs: errs.length, err0: errs[0], maxInfo: rows.reduce((m, r) => (r.info ? [Math.max(m[0], r.info[0]), Math.max(m[1], r.info[1])] : m), [0, 0]) }));
  await b.close();
})();
