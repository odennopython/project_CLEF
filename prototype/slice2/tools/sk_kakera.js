// 得物の破片（欠片）の撮影（docs/121 B-11）：signs.js が破片を出したコマ（st.stat.shards が増えた）から毎コマ描いて残す。
//   node tools/sk_kakera.js <出力> <足す引数> [回数=2] [コマ=45]   出力：<出力>/k<回>_<コマ>.png と rows.json（相手の握りの画面の位置、粒の数）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const [OUT, q0, NS = '2', NF = '45'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&fresh&q=high&noteach&mob=0${q0 ? '&' + q0 : ''}`);
  await p.evaluate(() => { const L = window.__slice, f0 = L.fx.shards; L._sh = 0; L._shC = ''; L.fx.shards = (...a) => { L._sh++; L._shC = a[5] ? 'wpn' : 'ya'; return f0(...a); }; });   // 破片が呼ばれたコマを数える（得物の割れ＝signs.js、弾かれた矢＝arms.js のどちらも）
  const WANT = process.env.KIND || '';   // KIND=ya で矢だけ、KIND=wpn で得物だけ
  const rows = []; let f = 0, got = 0, left = 0;
  while (f < 9000 && (got < +NS || left > 0)) { while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, draw, want]) => { const L = window.__slice, R = L.R, T = L.THREE, out = []; for (let i = 0; i < n; i++) { if (Object.keys(L.building || {}).length > 0) break; const s0 = L._sh; L.tick(1 / 60, draw);
      const e = L.enemy, v = e ? e.grip(new T.Vector3()).project(L.camera) : null, o = { hit: L._sh > s0 && (!want || L._shC === want), eid: (R.combat.FIGHTS && R.combat.sim() && (R.combat.FIGHTS[R.combat.sim().ei] || {}).b) || '', grip: v ? [Math.round((v.x * .5 + .5) * 390), Math.round((.5 - v.y * .5) * 844)] : [195, 422], calls: (L.info && L.info.calls) || 0 };
      if (draw) o.img = document.querySelector('canvas').toDataURL('image/png'); out.push(o); if (o.hit && !draw) break; } return out; }, [left > 0 ? Math.min(left, 8) : 30, left > 0, WANT]);
    for (const o of r) { f++; if (o.hit && left <= 0 && got < +NS) { left = +NF; got++; continue; } if (left > 0 && o.img) { const k = +NF - left; fs.writeFileSync(path.join(OUT, `k${got}_${String(k).padStart(2, '0')}.png`), Buffer.from(o.img.split(',')[1], 'base64')); delete o.img; o.n = got; o.k = k; rows.push(o); left--; } } }
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify({ rows, errs })); console.log(JSON.stringify({ shots: got, frames: rows.length, errs: errs.slice(0, 3) })); await b.close(); })();
