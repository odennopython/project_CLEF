// 死んでから操作が戻るまで・休んでから立つまで・持ち替えなどの実時間。node tools/ux/death.js
const { open } = require('./lib.js');
(async () => { const o = await open(852, 393); const r = await o.p.evaluate(async () => {
  const g = window.__g, out = {}, F = 1 / 60; g.go(); g.cam.intro = 0; const P = g.P; P.c = null; P.cn = ''; let hook = () => { }; let last = performance.now(), go = 1; // 実時間に合わせて step を回す
  (function loop() { const n = performance.now(); let d = Math.min(.05, (n - last) / 1000); last = n; g.step(d); hook(n); if (go) setTimeout(loop, 12); })();
  const wait = f => new Promise(r => { const t0 = performance.now(); hook = n => { if (f() || n - t0 > 15000) { hook = () => { }; r(n - t0); } }; }), zz = ms => new Promise(r => setTimeout(r, ms));
  await zz(300); g.P.pos.set(OX, g.W.ground(OX, OZ + 172), OZ + 172); await zz(200);
  // 深みへ落として死なせる（本物の die() を通す）
  P.hp = .01; const w0 = g.W.tide; g.W.tide = g.W.tideTo = P.pos.y + 2; const td = performance.now(); await wait(() => P.dead); const a = performance.now(); g.W.tide = g.W.tideTo = w0; let fade = 0, bigT = 0; const f = document.getElementById('fade'), b = document.getElementById('big'); const W = wait(() => { if (!fade && f.style.opacity === '1') fade = performance.now() - a; return !P.dead; }); const back = await W; out.死 = { '暗転が始まるms': Math.round(fade), '操作が戻るms': Math.round(back), '画面が明るく戻るms（+0.8秒）': Math.round(back + 800), 触れずに待った場合: true };
  await zz(1200); await wait(() => g.near1()?.s === '跪く'); const nb = g.near1(); if (!nb) { go = 0; return out; } out.復帰位置で使える行動 = nb && [nb.s, nb.s2]; const s = performance.now(); nb.f(); const m = document.getElementById('menu'); await wait(() => m.className === 'on'); out.休む = { '一覧が出るms': Math.round(performance.now() - s), 出る文字数: m.innerText.replace(/\s/g, '').length, 項目: [...m.querySelectorAll('button')].map(b => b.innerText.replace(/\n/g, ' / ')) }; go = 0; return out;
}).catch(e => ({ ERR: e.stack })); console.log(JSON.stringify(r, null, 1), o.er.slice(0, 4)); await o.close(); process.exit(0); })();
