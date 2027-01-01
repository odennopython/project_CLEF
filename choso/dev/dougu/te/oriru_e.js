// 画
// oriru_me で鳴った降り方を画で：出力先 'x,z,高さ,向きの番号(0-15);…'　着いてから .3・1・2 秒
async ([, L]) => { const { g, P, W, nap } = TE, o = [], C = g.cam; TE.nashi(); g.S.flew = 1; let n = 0;
  for (const s of L.split(';')) { const [x, z, y, k] = s.split(',').map(Number), a = k * Math.PI / 8; await TE.go(x, z); for (let i = 0; i < 9 && P.gl; i++) { P.gl.ut = null; g.want('jump'); g.step(1 / 60); }
    P.pos.set(x, Math.max(y, W.ground(x, z, 999)) + 9, z); P.inAir = 1; P.fy = P.pos.y; P.face = C.yaw = a; C.pitch = .15; P.c = null; P.stm = 100; C.f = null; g.step(1 / 30); g.want('jump'); let t = 0, td = -1, q = [.3, 1, 2];
    while (t < 30 && q.length) { P.hp = 99; P.safe = 9; g.foes.length = 0; g.step(1 / 30); t += 1 / 30; if ((t * 30 | 0) % 12 === 0) await nap(1); if (P.dead) { o.push(s + ' 落ちた'); break; } if (td < 0 && !P.gl && !P.inAir) td = t; if (td >= 0 && t - td >= q[0]) { KARA = 0; g.R.eyeK = 1; for (let i = 0; i < 3; i++) { g.R.render(P.pos, 1 / 30); await nap(60); } await utsusu('o' + String(n).padStart(2, '0') + '_' + q[0]); KARA = 1; q.shift(); } }
    o.push(`${s} 着いた所 ${P.pos.toArray().map(v => v.toFixed(1))} cf ${C.cf} ck ${C.ck9} d ${C.ed.toFixed(2)}`); n++; } return o; }
