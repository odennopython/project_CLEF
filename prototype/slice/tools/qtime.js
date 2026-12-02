// 画質の段ごとの1コマの時間を、同じページ・同じコマで交互に測る（swiftshader。機械の混み具合のずれを打ち消すため、段を順に回して 3 巡し中央値）。
// node tools/qtime.js [frames] [levels] [WxH]   例：node tools/qtime.js 648,1184 0,1,2,3,4,5,6 960x540
// 人物のアトラス・影の地図の大きさ（起動時に決める物）は変えない＝高のまま。描いた後に画面の1画素を読み戻して GPU を待つ（frametime.js と同じ）
const { open, launch } = require('./harness');
const F = (process.argv[2] || '648,1184').split(',').map(Number), LV = (process.argv[3] || '0,1,2,3,4,5,6').split(',').map(Number), size = (process.argv[4] || '960x540').split('x').map(Number);
(async () => {
  const b = await launch(); const { p, errs } = await open(b, size[0], size[1], 1, 'autostart&q=high&noauto&bot=human&seed=7'); const out = [];
  for (const f of F) {
    const r = await p.evaluate(([f, LV]) => { const L = window.__slice, gl = L.renderer.getContext(), px = new Uint8Array(4);
      while ((L.f || 0) < f) { L.f = (L.f || 0) + 1; L.tick(1 / 60, false); }
      const ms = {}; for (const lv of LV) ms[lv] = [];
      for (const lv of LV) { L.setQ(lv); L.cityLod(); L.post.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }   // 先に一度ずつ描く（シェーダーと描画先を作る）
      for (let k = 0; k < 3; k++) for (const lv of LV) { L.setQ(lv); L.cityLod(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t0 = performance.now(); L.post.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms[lv].push(performance.now() - t0); }
      const med = {}; for (const lv of LV) { const a = ms[lv].sort((x, y) => x - y); med[L.LADDER[lv].name] = +a[1].toFixed(0); }
      L.setQ(0); return { f, med }; }, [f, LV]);
    out.push(r); console.error(JSON.stringify(r));
  }
  console.log(JSON.stringify({ size: size.join('x'), out, errs })); await b.close();
})();
