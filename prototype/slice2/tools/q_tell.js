// 問いの見分け（docs/98 I、docs/92 §10）：普通の予兆と、溜め（held）・大振り（big）の予兆を、予兆の頭から 0.6 秒の 5 コマ（0・0.15・0.3・0.45・0.6 秒）で並べる。
//   node tools/q_tell.js <名前> <stage> <set> [foe=1] [比べる型=held|big] [技=（空＝何でも）]
//   開発者モードの途中開始（?stage=&set=&foe=）から human bot で進め、最初の「比べる型の予兆」（技の名前が指定ならその技だけ）と、その後の同じ技の「普通の予兆」を撮る。
//   撮る位置は予兆の頭のコマの相手の輪郭（足〜頭）から決め、5 コマとも同じ切り出し（動きが見える）。上の段＝普通、下の段＝比べる型。右端＝0.3 秒の全画面（遊びの大きさ）。
//   撮る間は相手の体幹を 40 までに止めて倒させない（短い戦いでも溜めの番まで続く）。大振りを撮る時だけ、起の後に体幹を 56 に保って結の大技を呼ぶ。
//   出力：shots/mod/q_<名前>.jpg と q_<名前>.json（コマごとの頭の高さ・刃先の位置・描画・三角形・console error）。人の判定ではない＝自分の目で見る用。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st, set, foe = '1', want = 'held', mvWant = '', plainSet = ''] = process.argv.slice(2);   // plainSet：普通の予兆を別の組で撮る（二段 nidan は重い技が全部溜めになるので、同じ技の普通は別の組にしか無い）
  const b = await launch();
  let { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}&foe=${foe}${process.env.Q ? '&' + process.env.Q : ''}`);
  const OUT = path.join(SLICE2, 'shots', 'mod'); fs.mkdirSync(OUT, { recursive: true });
  const seek = (need, mvWant) => p.evaluate(([need, mvWant]) => { const L = window.__slice; L._qSeen = L._qSeen || 0;
    for (let i = 0; i < 60 * 300; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (!S) continue; const a = S.action;
      if (S.e && !S.fightOver) { if (need.includes('big') && S.arcK > 2 && !S.bigDone) S.e.B = 56; else S.e.B = Math.min(S.e.B, 40); }   // 撮る間は倒させない（体幹を 40 で止める）。大振りは起の後に体幹を 56 に保つ＝結の大技を呼ぶ。撮る予兆の形・長さは変えない
      if (S.mode === 'attack' && a && a.id !== L._qSeen && !a.resolved && S.gt - a.t0 < 0.03) { L._qSeen = a.id; const cls = a.big ? 'big' : a.held ? 'held' : 'plain';
        const e = L.enemyNow ? L.enemyNow() : L.R.enemy; if (need.includes(cls) && (!mvWant || a.name === mvWant) && !a.move.fixed && e && e.root.visible) return { cls, name: a.name, dur: +(a.T - a.t0).toFixed(3), held: !!a.held, big: !!a.big, ei: S.ei, q: S.Q && S.Q.name }; } }
    return null; }, [need, mvWant]);
  const probe = () => p.evaluate(() => { const L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.R.enemy, cam = L.camera, [w, h] = L.css, pr = (v) => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; };
    const f = e.root.getWorldPosition(new T.Vector3()), hd = e.head(new T.Vector3()), S = L.R.combat.sim(); let tip = null; try { tip = e.tip ? pr(e.tip(new T.Vector3())) : null; } catch (x) { /* */ }
    return { feet: pr(f), head: pr(hd), headY: +hd.y.toFixed(3), tip, anim: e.animRaw, mode: S.mode, info: L.info ? [L.info.calls, L.info.tris] : null }; });
  const shots = async (tag) => { const files = [], rows = []; let box = null;
    for (let k = 0; k < 5; k++) {
      if (k > 0) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 9; i++) L.tick(1 / 60, false); });
      await p.evaluate(() => window.__slice.tick(1 / 60, true)); const r = await probe(); rows.push(r);
      if (!box) { const hh = Math.max(150, (r.feet[1] - r.head[1]) * 2.6), cx = (r.feet[0] + r.head[0]) / 2, cy = (r.feet[1] + r.head[1]) / 2 - hh * 0.06, ww = Math.min(390, hh * 0.85);
        box = { x: Math.max(0, Math.min(390 - ww, cx - ww / 2)), y: Math.max(0, Math.min(844 - hh, cy - hh / 2)), width: ww, height: Math.min(844, hh) }; }
      const f = path.join(OUT, `_q_${tag}_${k}.png`); await p.screenshot({ path: f, clip: box }); files.push(f);
      if (k === 2) { const g = path.join(OUT, `_q_${tag}_full.png`); await p.screenshot({ path: g }); files.push(g); }
    }
    const full = files.splice(3, 1)[0]; files.push(full); return { files, rows, box }; };
  const res = {};
  let pp = p; if (plainSet) { const o2 = await open(b, 390, 844, 2, `autostart&bot=human&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${plainSet}&foe=1`); errs.push(...o2.errs); pp = o2.p; }
  for (const cls of [want, 'plain']) { if (cls === 'plain' && pp !== p) { p = pp; } let t = await seek([cls], cls === 'plain' ? (res[want] && res[want].name) || mvWant : mvWant); if (!t && cls === 'plain') t = await seek([cls], '');   /* 同じ技が来なければ何の技でも */ if (!t) { res[cls] = { error: 'not seen' }; continue; } res[cls] = Object.assign(t, await shots(cls)); }   // 比べる型を先に撮り、普通は同じ技を待つ
  const ok = res.plain && res.plain.files && res[want] && res[want].files;
  if (ok) execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `q_${name}.jpg`), ...res.plain.files, ...res[want].files], { env: Object.assign({}, process.env, { COLS: '6', H: '520' }) });
  for (const c of Object.values(res)) if (c.files) { for (const f of c.files) fs.unlinkSync(f); delete c.files; }
  const out = { name, stage: st, set, foe, want, res, errs };
  fs.writeFileSync(path.join(OUT, `q_${name}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ name, plain: res.plain && [res.plain.name, res.plain.dur], [want]: res[want] && [res[want].name, res[want].dur, res[want].q], heads: ok ? [res.plain.rows.map((r) => r.headY), res[want].rows.map((r) => r.headY)] : null, maxInfo: ok ? [...res.plain.rows, ...res[want].rows].map((r) => r.info) : null, errs: errs.slice(0, 5) }));
  await b.close();
})();
