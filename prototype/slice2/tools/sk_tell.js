// 予兆の読みやすさの診断（docs/121 B-9）：相手の打ちの出来事（k:strike）から毎コマ描き、得物の画面の枠の中の明るさと、まわりの路面の明るさを比べる材料を残す。
//   node tools/sk_tell.js <出力> <足す引数> <割れの値（-1＝入れない）> [打ちの数=5] [コマ=14]   EV=tell で、予兆の始まり（振りかぶり）から撮る
//   出力：<出力>/t<打ちの番号>_<コマ>.png と rows.json（各コマ：得物の握りと先の画面の位置、得物の光・きらりが出ているか、予兆の印、割れの値）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const [OUT, q0, CR = '-1', NS = '5', NF = '14'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&fresh&q=high&noteach&mob=0&sk=hibi${q0 ? '&' + q0 : ''}`);
  await p.evaluate(([cr, ev]) => { const L = window.__slice, R = L.R; L._st = 0; L._cr = +cr; R.bus.on('k', (d) => { if (d && d.type === ev) L._st++; }); }, [CR, process.env.EV || 'strike']);
  const rows = []; let f = 0, got = 0, left = 0, cur = -1;
  while (f < 6000 && got < +NS) { while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, draw]) => { const L = window.__slice, R = L.R, T = L.THREE, out = []; for (let i = 0; i < n; i++) { if (Object.keys(L.building || {}).length > 0) break; const s0 = L._st; if (L._cr >= 0) R.signs.st.force = [L._cr, false]; L.tick(1 / 60, draw);
      const e = L.enemy, pr = (v) => { v.project(L.camera); return [Math.round((v.x * .5 + .5) * 390), Math.round((.5 - v.y * .5) * 844)]; }, P = L.fx.parts(), S = R.combat.sim(), a = S && S.action;
      out.push({ st: L._st, hit: L._st > s0, grip: pr(e.grip(new T.Vector3())), tip: pr(e.tip(new T.Vector3())), line: !!(P['得物の光'].visible || (P['予兆の閃き'] && P['予兆の閃き'].visible)), star: !!P['きらり'].visible, tell: !!R.state.tell, tg: !!R.state.tellGlint, toHit: a && !a.resolved ? +(a.T - S.gt).toFixed(3) : null, sc: +R.time.scale.toFixed(2), u: e.own && e.own.uCrack ? [+e.own.uCrack.value.x.toFixed(3), +e.own.uCrack.value.y.toFixed(3)] : null, img: draw ? L.renderer.domElement.toDataURL('image/png') : null }); if (!draw && L._st > s0) break; } return out; }, [left > 0 ? 1 : 60, left > 0]);
    for (const o of r) { f++; if (o.hit && left <= 0) { left = +NF; cur = o.st; got++; continue; } if (left > 0 && o.img) { const k = +NF - left; fs.writeFileSync(path.join(OUT, `t${cur}_${String(k).padStart(2, '0')}.png`), Buffer.from(o.img.split(',')[1], 'base64')); delete o.img; o.n = cur; o.k = k; rows.push(o); left--; } } }
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify({ rows, errs })); console.log(JSON.stringify({ strikes: got, frames: rows.length, errs: errs.slice(0, 3) })); await b.close(); })();
