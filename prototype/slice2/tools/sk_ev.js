// 質感の比べ用（docs/121）：R.bus の出来事から出来事までを毎コマ描いて残す。戦いの継ぎ目（次の相手の読み込み）をまたぐ瞬間は、コマ番号では揃わないので出来事で揃える。
//   node tools/sk_ev.js <出力> <足す引数> <始めの出来事> <合わせる出来事> [後のコマ=60] [最大コマ=6000]
//   出来事の書き方：'juice:bossentry'（R.bus の名:kind）、'k:arrived'（模擬の出来事は k:種類）。出力：<出力>/e_<合わせる出来事からの差＋1000>.jpg と rows.json（at＝合わせたコマの番号）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const [OUT, q0, EV0, EV1, POST = '60', MAX = '6000'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'human'}&seed=7&fresh&q=high&noteach${q0 ? '&' + q0 : ''}`);
  await p.evaluate(([a, c]) => { const L = window.__slice, B = L.R.bus; L._hit = {}; for (const s of [...new Set([a, c])]) { const i = s.lastIndexOf(':'), nm = s.slice(0, i), kind = s.slice(i + 1); B.on(nm, (d) => { if (d && (d.kind === kind || d.type === kind)) L._hit[s] = (L._hit[s] || 0) + 1; }); } }, [EV0, EV1]);
  const N0 = +(process.env.N0 || 1), N1 = +(process.env.N1 || 1);   // 何回目の出来事で始める・合わせるか（N0・N1。既定は 1 回目）
  let f = 0, on = false, at = -1, imgs = [], rows = [];
  while (f < +MAX) { while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, draw, a, n0]) => { const L = window.__slice, out = []; for (let i = 0; i < n; i++) { if (Object.keys(L.building || {}).length > 0) break; L.tick(1 / 60, draw); const pc = L.post.comp, e = L.enemy, h = L.hero;
      out.push({ hit: Object.assign({}, L._hit), fov: +L.camera.fov.toFixed(2), shade: +pc.uShade.value.toFixed(3), kick: +pc.uKick.value.toFixed(3), ex: e ? +e.root.position.x.toFixed(3) : 0, ez: e ? +e.root.position.z.toFixed(3) : 0, hx: +h.root.position.x.toFixed(3), hz: +h.root.position.z.toFixed(3), es: (() => { if (!e || !e.chest) return null; const v = e.chest(new L.THREE.Vector3()).project(L.camera); return [Math.round((v.x * 0.5 + 0.5) * 390), Math.round((0.5 - v.y * 0.5) * 844)]; })(), eA: e ? (e.animRaw || e.anim || '') : '', occ: (() => { if (!draw) return null; try { const o = L.occ(); return o && o.charPx > 300 ? o.ratioD : null; } catch (er) { return null; } })(), low: L.heavy && L.heavy.stat ? L.heavy.stat.low || 0 : 0, tell: !!L.R.state.tell, calls: draw && L.info ? L.info.calls : 0, tris: draw && L.info ? L.info.tris : 0, img: draw ? L.renderer.domElement.toDataURL('image/jpeg', 0.9) : null }); if (!draw && (L._hit[a] || 0) >= n0) break; } return out; }, [on ? 1 : 60, on, EV0, N0]);
    for (const o of r) { f++; if (!on && (o.hit[EV0] || 0) >= N0) on = true; if (o.img) { imgs.push([f, o.img]); delete o.img; o.f = f; rows.push(o); } if (at < 0 && on && (o.hit[EV1] || 0) >= N1) at = f; }
    if (at >= 0 && f >= at + +POST) break; }
  for (const [fr, img] of imgs) fs.writeFileSync(path.join(OUT, `e_${String(fr - at + 1000).padStart(5, '0')}.jpg`), Buffer.from(img.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify({ at, rows, errs }));
  console.log(JSON.stringify({ at, n: imgs.length, calls: Math.max(0, ...rows.map((x) => x.calls)), tris: Math.max(0, ...rows.map((x) => x.tris)), errs: errs.slice(0, 3) })); await b.close(); })();
