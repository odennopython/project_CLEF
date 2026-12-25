// やりやすさの検査（画面なし・本編。docs/41）：押した物が、動ける時に出るか。左右の親指のずれを、意図のとおりに直すか。HONPEN=<game> で写しを指す
const { boot } = await import((process.env.TOOLS ?? '.') + '/honpen_rig.mjs'); let sd = 7; Math.random = () => (sd = sd * 16807 % 2147483647) / 2147483647; const DT = 1 / 60, wait = () => new Promise(r => setTimeout(r, 4));
const g = await boot({ sites: [{ id: 't', x: 0, z: 0, foes: [{ k: 'axe', x: 0, z: 6, a: 0 }], items: [] }] }), { P, IN, M } = g; let bad = 0; const ok = (n, k, s = '') => { console.log(k ? '○' : '×', n, s); if (!k) bad++; };
let f; for (let i = 0; i < 500 && !(f = g.foes.find(q => q.key === 't#0' && !q.dead)); i++) { if (i % 120 === 0) g.renew(); P.pos.set(0, 0, 0); g.step(DT); await wait(); } if (!f) throw Error('居ない');
const reset = (fx = 0, fz = 14) => { f = g.foes.find(q => q.key === 't#0' && !q.dead) ?? f; IN.mx = IN.my = IN.atk = 0; IN.rh = 0; g.lock = null; P.pos.set(0, 0, 0); P.face = 0; g.cam.yaw = 0; P.c = null; P.cn = ''; P.q = null; P.hs = 0; P.safe = 0; P.ukT = -9; P.hp = P.stm = 100; f.pos.set(fx, 0, fz); f.hp = f.max = 1000; f.open = 0; f.bare = 0; f.c = null; f.cn = ''; f.cd = 99; f.aggro = fz < 9 ? 1 : 0; for (let i = 0; i < 40; i++) go(); P.pos.set(0, 0, 0); P.face = 0; P.stm = 100; };
const go = () => { f.cd = 99; const fp = f.pos.clone(); g.step(DT); f.pos.copy(fp); }, run = (sec, fn) => { for (let t = 0; t < sec; t += DT) { fn?.(t); go(); } }, stick = (a, m = 1) => { IN.mx = -Math.sin(a) * m; IN.my = Math.cos(a) * m; }, off = () => { IN.mx = IN.my = 0; };
// 押した物が出るまで：前の動きの途中で押し、その動きが終わった後に出たか
const matsu = (first, at, k, sec = 1.6) => { reset(); P.rd = 0; P.play(first); if (first === 'crit') P.crit = null; run(at); g.want(k); let got = '', t = 0; for (; t < sec && !got; t += DT) { const c0 = P.c; go(); if (P.c && P.c !== c0) got = P.cn; } return [got, t.toFixed(2)]; };
for (const [n, first, at, k, re] of [['受けの途中（0.10秒）に押した一太刀', 'uke', .10, 'atk', /^l1/], ['前転の途中（0.06秒）に押した一太刀', 'roll', .06, 'atk', /^rl/], ['前転の途中（0.06秒）に押した前転', 'roll', .06, 'roll', /^(uke|roll)/], ['三太刀目の途中（0.10秒）に押した杯', 'l3', .10, 'drink', /^drink/], ['打たれて怯む間に押した一太刀', 'hurt', .02, 'atk', /^l1/]]) { const r = matsu(first, at, k); ok(n + 'が出る', re.test(r[0]), r.join(' ')); }
{ const r = matsu('down', .1, 'atk', 2); ok('倒れてすぐ（起きるまで1.2秒）の一太刀は、古いので捨てる', !r[0], r.join(' ')); }
{ reset(); stick(1); g.want('roll'); run(.05); off(); run(.2); g.want('atk'); run(.1); g.want('roll'); run(.2); stick(2.5); const c = []; run(.4, () => { if (P.cn && c.at(-1) !== P.cn) c.push(P.cn); }); ok('待ってから出た受けは、その後に歩き出しても受けのまま', c.at(-1) === 'uke' || c[0] === 'uke' && c[1] !== 'roll', c.join('→')); }
{ reset(); P.play('uke'); run(.1); g.want('atk'); run(.1); off(); stick(1); g.want('roll'); let c = []; run(1, () => { if (P.cn && c.at(-1) !== P.cn) c.push(P.cn); }); ok('待っている一太刀より、後から押した回避を先にする', c.find(n => n !== 'uke') === 'roll', c.join('→')); }
// 左右の親指のずれ
const zure = (mae, rel, a0, a1, sec = .5) => { reset(); if (mae) { stick(a0); run(mae); } P.stm = 100; g.want('roll'); const c = []; let rd; run(sec, t => { if (t >= rel) a1 === null ? off() : stick(a1); if (P.cn && c.at(-1) !== P.cn) c.push(P.cn); rd = P.rd; }); return { c: c.join('→'), last: c.at(-1), rd, stm: P.stm }; }, deg = a => Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 57.3);
let r = zure(0, .05, 0, 2); ok('棒が0.05秒遅れて倒れた → その向きの前転', /roll$/.test(r.c) && Math.abs(deg(r.rd - 2)) < 12, r.c + ' ' + deg(r.rd) + '度');
r = zure(0, .15, 0, 2, .3); ok('棒が0.15秒後に倒れた → 受けのまま', r.c === 'uke', r.c);
r = zure(.6, .05, 0, null); ok('歩いていて、0.05秒遅れて離した → 受け', /uke$/.test(r.c), r.c);
r = zure(.6, .15, 0, null); ok('歩いていて、0.15秒後に離した → 前転のまま', r.c === 'roll', r.c);
r = zure(.1, .05, 1, null); ok('弾くように倒して、すぐ離した → 前転のまま', r.c === 'roll' && Math.abs(deg(r.rd - 1)) < 12, r.c);
r = zure(.6, .05, 0, 2.2); ok('0.05秒遅れて向きを変えた → 新しい向きの前転', r.c === 'roll' && Math.abs(deg(r.rd - 2.2)) < 12, r.c + ' ' + deg(r.rd) + '度');
{ reset(); stick(0); run(.6); P.stm = 100; g.want('roll'); run(.02); const a = P.stm; reset(); g.want('roll'); run(.05); stick(2); run(.05); ok('直しても、息は一度分しか減らない', Math.abs(P.stm - a) < 4, `${a.toFixed(0)} ${P.stm.toFixed(0)}`); }
// 注視なしの一太刀の向き
const kiru = (deg0, d) => { reset(); f.pos.set(Math.sin(0) * d, 0, d); f.aggro = 1; f.hp = 1000; stick(deg0 / 57.3, .5); run(.05); P.pos.set(0, 0, 0); g.want('atk'); run(.45); return deg(P.face); };
for (const [a, d, want] of [[0, 1.3, 1], [60, 1.3, 1], [80, 1.3, 1], [140, 1.3, 0], [80, 2.9, 0]]) { const h = kiru(a, d); ok(`棒が相手から${a}度・${d}m：${want ? '相手へ振る' : '棒の向きへ振る'}`, want ? Math.abs(h) < 15 : Math.abs(h - a) < 15, `体の向き${h}度`); }
console.log(bad ? '不合格 ' + bad : 'すべて合格'); process.exit(bad ? 1 : 0);
