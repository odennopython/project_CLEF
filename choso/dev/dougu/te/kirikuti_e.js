// 画
// 岩の切り口から空が抜ける所（docs/117 T-2、docs/115 M-20）：出力先 'x,z;…' [番号=画も出す]　8 方へ目を回し、画の下半分で「空の色の消し」の点を数える
async ([, L, E = '']) => { const { g, P, W, nap } = TE, o = [], C = g.cam, R = g.R; TE.nashi(); const gl = R.r.getContext(); let n = 0;
  for (const s of L.split(';')) { const [x, z] = s.split(',').map(Number); await TE.go(x, z); const y = W.ground(x, z, W.raw(x, z) + 2); const v = [];
    for (let k = 0; k < 8; k++) { P.pos.set(x, y, z); P.inAir = 0; P.fy = undefined; C.yaw = k * Math.PI / 4; C.pitch = .12; C.f = null; P.face = C.yaw; for (let i = 0; i < 45; i++) { P.hp = 99; g.foes.length = 0; P.pos.x = x; P.pos.z = z; g.step(1 / 30); if (i % 8 === 0) await nap(1); }
      KARA = 0; R.eyeK = 1; for (let i = 0; i < 3; i++) { R.render(P.pos, 1 / 30); await nap(50); } const c = C.ck9 ? 'k' : C.cf ? 'f' : C.un ? 'u' : '-'; v.push(k * 45 + c); if (E !== '') await utsusu('k' + String(n).padStart(2, '0') + '_' + k); KARA = 1; }
    o.push(`${s} ${v.join(' ')}`); n++; } return o; }
