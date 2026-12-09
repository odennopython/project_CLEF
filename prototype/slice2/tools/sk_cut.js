// 斬りの手応えの撮影（docs/121 B-13）：斬りの出来事（k:cut）を、種類で選んで、当たったコマから毎コマ描いて残す。
//   node tools/sk_cut.js <出力> <足す引数> <種類> [回数=2] [コマ=24]   種類：ward＝構えの硬い相手への浅い斬り／plain＝ふつうの斬り（浅くも大きくもない）／big＝大きい斬り／back＝回り斬り
//   出力：<出力>/c<回>_<コマ>.png と rows.json（相手の胸の画面の位置、揺れ・明るさの値、相手の根の位置、崩れの量）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const [OUT, q0, KIND = 'ward', NS = '2', NF = '24'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&fresh&q=high&noteach&mob=0${q0 ? '&' + q0 : ''}`);
  await p.evaluate((kind) => { const L = window.__slice; L._ct = 0; L._cd = null; L.R.bus.on('k', (d) => { if (!d || d.type !== 'cut') return; const k = d.label === 'back' ? 'back' : d.ward && !d.big ? 'ward' : d.big ? 'big' : 'plain'; if (k === kind) { L._ct++; L._cd = { label: d.label, big: !!d.big, ward: !!d.ward, amount: +(+d.amount || 0).toFixed(2) }; } }); }, KIND);
  const rows = [], evs = []; let f = 0, got = 0, left = 0;
  while (f < 9000 && (got < +NS || left > 0)) { while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, draw]) => { const L = window.__slice, R = L.R, T = L.THREE, out = []; for (let i = 0; i < n; i++) { if (Object.keys(L.building || {}).length > 0) break; const s0 = L._ct; L.tick(1 / 60, draw);
      const e = L.enemy, v = e ? e.chest(new T.Vector3()).project(L.camera) : null, pc = L.post.comp, S = R.combat.sim(), o = { hit: L._ct > s0, ev: L._ct > s0 ? L._cd : null, chest: v ? [Math.round((v.x * .5 + .5) * 390), Math.round((.5 - v.y * .5) * 844)] : [195, 422], kick: +pc.uKick.value.toFixed(3), fov: +L.camera.fov.toFixed(2), ex: e ? +e.root.position.x.toFixed(3) : 0, ez: e ? +e.root.position.z.toFixed(3) : 0, B: S && S.En ? +S.En.B.toFixed(1) : null, sc: +R.time.scale.toFixed(2), calls: (L.info && L.info.calls) || 0 };
      if (draw) o.img = document.querySelector('canvas').toDataURL('image/png'); out.push(o); if (o.hit && !draw) break; } return out; }, [left > 0 ? Math.min(left, 8) : 30, left > 0]);
    for (const o of r) { f++; if (o.hit && left <= 0 && got < +NS) { left = +NF; got++; evs.push(o.ev); continue; } if (left > 0 && o.img) { const k = +NF - left; fs.writeFileSync(path.join(OUT, `c${got}_${String(k).padStart(2, '0')}.png`), Buffer.from(o.img.split(',')[1], 'base64')); delete o.img; o.n = got; o.k = k; rows.push(o); left--; } } }
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify({ rows, evs, errs })); console.log(JSON.stringify({ shots: got, frames: rows.length, evs, errs: errs.slice(0, 3) })); await b.close(); })();
