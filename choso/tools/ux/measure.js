// 操作と視点の計測。node tools/ux/measure.js  （描画はせず step(1/60) を決定的に回す）
const { open } = require('./lib.js');
(async () => {
  const o = await open(852, 393); const r = await o.p.evaluate(async () => {
    const g = window.__g, F = 1 / 60, out = {}; g.go(); g.cam.intro = 0; const P = g.P; P.c = null; P.cn = ''; g.step(F);
    const run = n => { for (let i = 0; i < n; i++) g.step(F); };
    const ev = (id, t, x = 0, y = 0, pid = 9) => document.getElementById(id).dispatchEvent(new PointerEvent(t, { pointerId: pid, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const home = P.pos.clone(); const reset = () => { ev('c', 'pointerup', 0, 0, 1); ev('bAt', 'pointerup'); ev('bRo', 'pointerup'); g.foes.forEach(f => { f.hid = 1; f.pos.x = 9999; f.home.x = 9999; }); g.lock = null; P.c = null; P.cn = ''; P.q = null; P.hold = 0; P.hp = 100; P.stm = 100; P.sp = 0; P.flask = 4; P.pos.set(OX, g.W.ground(OX, OZ + 172), OZ + 172); P.face = g.cam.yaw = Math.PI; g.IN.rh = g.IN.run = 0; run(40); };
    // 1 触れてから姿勢が変わるまで
    const lat = (id) => { reset(); const b0 = P.buf.slice(), t0 = P.body.tip.clone(), s0 = P.pos.clone(); let first = 0, vis = 0, hit = 0; ev(id, 'pointerdown', 700, 300); for (let i = 1; i < 90; i++) { if (i === 6) ev(id, 'pointerup'); g.step(F); let d = 0; for (let k = 0; k < P.buf.length; k++) d = Math.max(d, Math.abs(P.buf[k] - b0[k])); if (!first && d > .03) first = i; if (!vis && (P.body.tip.distanceTo(t0) > .15 || P.pos.distanceTo(s0) > .15)) vis = i; if (!hit && P.c?.hit && P.t >= P.c.hit[0]) hit = i; } ev(id, 'pointerup'); return { 姿勢が動く: first, 刃か体が15cm動く: vis, 当たり開始: hit || '-' }; };
    out['遅れ（コマ,1/60秒）'] = { 攻撃: lat('bAt'), 回避: lat('bRo'), 回復: lat('bFl') };
    // 2 スティック：倒した量と速さ
    const stick = (d, a = 0) => { ev('c', 'pointerdown', 150, 250, 1); ev('c', 'pointermove', 150 + Math.sin(a) * d, 250 - Math.cos(a) * d, 1); };
    out['スティック 倒し量pt→速さm/s'] = {}; for (const d of [3, 5, 6, 7, 10, 15, 20, 25, 30, 35, 40, 42, 43, 45, 52, 70]) { reset(); stick(d); run(90); out['スティック 倒し量pt→速さm/s'][d] = +P.sp.toFixed(2) * (g.IN.mx || g.IN.my ? 1 : 0); }
    // 3 走り出し・止まり・反転
    reset(); let x0 = P.pos.clone(); stick(52); let t90 = 0, move = 0; for (let i = 1; i < 90; i++) { g.step(F); if (!move && P.pos.distanceTo(x0) > .02) move = i; if (!t90 && P.sp > 4.25 * .9) t90 = i; } out.走り出し = { 体が2cm動く: move, 速さ9割: t90 };
    x0 = P.pos.clone(); ev('c', 'pointerup', 0, 0, 1); run(30); out.止まるまでの滑りm = +P.pos.distanceTo(x0).toFixed(3);
    reset(); stick(52); run(60); ev('c', 'pointerup', 0, 0, 1); stick(52, Math.PI); let rv = 0; for (let i = 1; i < 90; i++) { g.step(F); if (!rv && Math.abs(Math.atan2(Math.sin(P.face), Math.cos(P.face))) < .2) rv = i; } out['180度反転（コマ）'] = rv;
    // 4 走り（長押し）に入るまで
    reset(); stick(52); run(30); ev('bRo', 'pointerdown', 700, 300); let st0 = P.stm, ru = 0; for (let i = 1; i < 120; i++) { g.IN.run = g.IN.rh && !P.c ? 1 : g.IN.run && g.IN.rh ? 1 : 0; g.step(F); if (!ru && g.IN.run && P.sp > 5.8) ru = i; } out.走りに入る = { 'コマ（描画ループの判定0.28秒は下限）': ru, 使った持久: '前転ぶん ' + g.M.roll.cost }; ev('bRo', 'pointerup');
    // 5 視点：引きずった長さと角度、遅れ
    const look = (pt, n) => { reset(); const y0 = g.cam.yaw; let s = 0, px = 600; ev('c', 'pointerdown', px, 100, 2); for (let i = 0; i < n; i++) { ev('c', 'pointermove', px += pt / n, 100, 2); g.step(F); s += 0; } ev('c', 'pointerup', px, 100, 2); let d = g.cam.yaw - y0; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 57.2958; };
    const slow = look(60, 60), fast = look(60, 4); out.視点 = { '60ptをゆっくり': +slow.toFixed(1), '60ptを払う': +fast.toFixed(1), '180度に要るpt': +(180 / slow * 60).toFixed(0) };
    reset(); stick(52); run(120); out.視点['小走りの遅れm'] = +Math.hypot(g.cam.f.x - P.pos.x, g.cam.f.z - P.pos.z).toFixed(3);
    g.lock = null; reset(); { const fo = g.foes[0]; if (fo) { fo.hid = 0; fo.dead = 0; fo.pos.set(P.pos.x + 4, P.pos.y, P.pos.z); g.lock = fo; const y0 = g.cam.yaw; let n = 0; const tgt = Math.PI / 2; for (let i = 1; i < 200; i++) { fo.pos.set(P.pos.x + 4, P.pos.y, P.pos.z); g.step(F); const d = Math.abs(Math.atan2(Math.sin(g.cam.yaw - tgt), Math.cos(g.cam.yaw - tgt))); if (!n && d < 9 / 57.3) n = i; } out.視点['注視で90度回る（残り9度まで）コマ'] = n; const y1 = g.cam.yaw; ev('c', 'pointerdown', 600, 100, 2); for (let i = 0; i < 10; i++) { ev('c', 'pointermove', 600 + i * 12, 100, 2); g.step(F); } ev('c', 'pointerup', 720, 100, 2); out.視点['注視中に120pt払ったときの反応度'] = +((g.cam.yaw - y1) * 57.3).toFixed(2); g.lock = null; } }
    // 6 先行入力の地図：動作の各時刻に押して、いつ出るか／捨てられるか
    const map = (cn, k, id) => { const L = [], len = Math.min(g.M[cn].len, 1.7); for (let t = 0; t < len; t += .1) { reset(); P.kb = 1; P.play(cn); if (cn === 'roll') P.rd = P.face; for (let z = 0; P.t < t && z < 200; z++) g.step(F); const want = k === 'roll' ? ['roll', 'back'] : k === 'atk' ? ['l1', 'l2', 'l3'] : ['drink']; ev(id, 'pointerdown', 700, 300); const was = P.c; let n = -1; for (let i = 1; i < 100; i++) { if (i === 6) ev(id, 'pointerup'); g.step(F); if (P.c !== was && want.includes(P.cn) || (P.c === was && want.includes(P.cn) && P.t < .02 && i > 1)) { n = i; break; } } ev(id, 'pointerup'); L.push(n < 0 ? '捨' : Math.round(n / 60 * 1000)); } return L.join(' '); };
    out['先行入力の地図（0.1秒ごとに押す→出るまでms、捨=消える）'] = {}; for (const cn of ['l1', 'l3', 'hs', 'roll', 'hurt', 'drink', 'down']) for (const [k, id] of [['roll', 'bRo'], ['atk', 'bAt']]) out['先行入力の地図（0.1秒ごとに押す→出るまでms、捨=消える）'][cn + '→' + k] = map(cn, k, id);
    reset(); P.hp = 30; ev('bFl', 'pointerdown', 700, 300); ev('bFl', 'pointerup'); run(100); out['回復で増えたHP'] = +(P.hp - 30).toFixed(1); out['回復後の杯'] = P.flask; reset(); P.stm = 0; P.stW = 9; const h0 = document.body.innerText; ev('bAt', 'pointerdown', 700, 300); run(20); out['持久0で攻撃'] = { 出た動作: P.cn || 'なし', 画面の変化: document.body.innerText !== h0 }; ev('bAt', 'pointerup'); reset(); P.flask = 0; ev('bFl', 'pointerdown', 700, 300); run(20); out['杯0で回復'] = P.cn || '何も起きない'; ev('bFl', 'pointerup');
    // 7 小さな段差での描画なしのコスト：休むと敵を作り直す
    let t = performance.now(); g.step(F); out['1コマの計算ms（描画抜き、この機械）'] = +(performance.now() - t).toFixed(1);
    return out;
  }).catch(e => ({ ERR: e.message })); console.log(JSON.stringify(r, null, 1)); console.log('errors', o.er.slice(0, 5)); await o.close(); process.exit(0);
})();
