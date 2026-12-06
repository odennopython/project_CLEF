// 人物の本体の簡略版（docs/78 §42）と元の形を、同じコマ・同じ姿勢で描き比べる。
//   node tools/lod_cmp.js [stage=1] [game秒=6]   → shots/lod_cmp_s<stage>.jpg（左：元の形、右：簡略版）と、差の統計（平均の差・60 超の画素数）
// 描くだけで tick しないので、二つの絵は同じ状態（時刻・姿勢・雲）。人物は距離で自動に切り替わるので、ここでは視認のために両方の形を手で切り替える。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(), st = process.argv[2] || '1', T = +(process.argv[3] || 6);
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=7&q=high&fresh&stage=${st}&nocache`);
  const r = await p.evaluate(async (T) => { const L = window.__slice; for (let i = 0; i < 60 * T; i++) L.tick(1 / 60, i % 30 === 0);
    const cs = [L.R.hero, L.enemy].filter((c) => c && c.root.visible && c.meshes.lo), grab = () => { L.post.render(L.scene, L.camera); return L.renderer.domElement.toDataURL('image/png'); };
    const set = (lo) => { for (const c of cs) { c.meshes[0].visible = !lo; c.meshes.lo.visible = lo; } };
    set(false); const A = grab(); set(true); const B = grab();
    const img = (u) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = u; }), [a, b2] = await Promise.all([img(A), img(B)]);
    const cv = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
    const da = cv(a), db = cv(b2); let sum = 0, big = 0; for (let i = 0; i < da.length; i += 4) { const d = Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); sum += d; if (d > 60) big++; }
    return { A, B, w: a.width, h: a.height, mean: +(sum / (da.length / 4)).toFixed(3), big, chars: cs.map((c) => ({ role: c.role, full: c.meshes[0].geometry.index.count / 3, lo: c.meshes.lo.geometry.index.count / 3, d: c.camDist && +c.camDist.toFixed(2) })) }; }, T);
  await p.setContent(`<body style="margin:0;background:#000"><img id=a src="${r.A}" style="width:${r.w / 2}px"><img id=b src="${r.B}" style="width:${r.w / 2}px"></body>`);
  await p.setViewportSize({ width: r.w, height: Math.round(r.h / 2) }); await p.screenshot({ path: path.join(SLICE2, 'shots', `lod_cmp_s${st}.jpg`), type: 'jpeg', quality: 88 });
  console.log(JSON.stringify({ stage: st, mean: r.mean, big: r.big, chars: r.chars, errs })); await b.close(); })();
