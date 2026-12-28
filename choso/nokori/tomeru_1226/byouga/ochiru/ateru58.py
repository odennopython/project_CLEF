import sys, shutil
B=sys.argv[1]+'/'
exec(open('/tmp/claude-0/s/678062605581/scratchpad/omoi/ateru52.py',encoding='utf8').read().split('# ---- 描く細かさ')[0].split("B=sys.argv[1]+'/'")[1])
# ---- 主題曲：初めての土地で一節
R('game.js',[("K9.tick({ mode, P, foes, boss, near,","K9.tick({ S, reg: W.region?.(P.pos.x, P.pos.z), mode, P, foes, boss, near,")])
# ---- 地図：古い紙と墨。未踏の土地は、形だけの白い紙
m=open(B+'map.js',encoding='utf8').read(); a=m.index("const BAN = ['shio'"); b=m.index("// o：{ W, P, S, all すべての鐘を選べる"); m=m[:a]+"""const BAN = ['shio', 'ashi', 'oto', 'kuro', 'sake', 'shimo'], MN = 384; let SJ = null;
const h2 = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
function shiroji(W, have, aku, u) {
  const n = MN; if (!SJ) { SJ = { c: document.createElement('canvas'), r: new Uint8Array(n * n), p: new Uint8Array(n * n) }; SJ.c.width = SJ.c.height = n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i + .5) / n * 5120 - 2560, b = (j + .5) / n * 5120 - 2560, wx = (vn2(i / 9, j / 9) - .5) * 190 + (vn2(i / 3.1 + 50, j / 3.1) - .5) * 80, wz = (vn2(i / 9 + 90, j / 9) - .5) * 190 + (vn2(i / 3.1, j / 3.1 + 70) - .5) * 80, r = W.region(a + wx, b + wz), h = W.raw(a, b) > -1.2; SJ.r[j * n + i] = h ? r === 6 ? 0 : r : 9; SJ.p[j * n + i] = 90 * vn2(i / 21, j / 21) + 60 * vn2(i / 6, j / 6) + 40 * h2(i, j); } }
  const key = BAN.filter(k => have[k]).join() + (aku ? '|' + aku + u.toFixed(2) : ''); if (SJ.k !== key) { SJ.k = key; const g = SJ.c.getContext('2d'), d = g.createImageData(n, n), A = BAN.map(k => k === aku ? -1 : have[k] ? 0 : 1); for (let q = 0; q < n * n; q++) { const r = SJ.r[q]; if (r === 9) continue; const p = SJ.p[q]; let v = A[r]; if (v < 0) v = Math.max(0, Math.min(1, (1 - u) * 1.5 - .5 + (p / 190 - .5) * .9 * (u > 0 ? 1 : 0) + (u === 0 ? .5 : 0))); if (!v) continue; const s = .84 + p / 190 * .24, y = q / n | 0, x = q % n, f = [1, -1, n, -n].some(o => SJ.r[q + o] === 9) ? .55 : 1; d.data[q * 4] = 186 * s * f; d.data[q * 4 + 1] = 168 * s * f; d.data[q * 4 + 2] = 132 * s * f; d.data[q * 4 + 3] = 255 * v; } g.putImageData(d, 0, 0); }
  return SJ.c; }
"""+m[b:]; m=m.replace('#1b3f58','#515f5a'); open(B+'map.js','w',encoding='utf8').write(m)
R('map.js',[
("box-shadow:inset 0 0 44px 8px #0a1a26a0;background:linear-gradient(#0b1c28d8,#0b1c2800 58px)}","box-shadow:inset 0 0 90px 12px #1c120ab8,inset 0 0 14px 3px #120b06;background:linear-gradient(#140d07ea,#140d0700 64px)}"),
("color:#33241a;text-shadow:none;border:1.4px solid #33241a;border-radius:50%;background:#cdb98fe8;box-shadow:0 0 0 3px #cdb98f55,0 2px 8px #0008}","color:#e9dcbb;text-shadow:none;border:1px solid #d8c08a90;border-radius:50%;background:#1c140dd0;box-shadow:0 0 0 3px #1c140d60,0 2px 8px #0008}"),
("#map #mapz button:active{background:#e6d6b0}","#map #mapz button:active{background:#4a3822}"),
("ks = Math.max(20, Math.min(58, 15 + z * 62));","ks = Math.max(19, Math.min(50, 12 + z * 54));"),
("if (sm) for (const e of E) {","if (sm) for (const e of E) { if (z < .24 && YUU[e.k] > 1) continue; /* 引いた時は、大きな目印だけ */"),
("x.globalAlpha = t ? .38 : .96; x.drawImage(sm,","x.globalAlpha = t ? .34 : .86; x.drawImage(sm,"),
("x.strokeStyle = '#fbf3dccc'; x.stroke(); if (fill)","x.strokeStyle = '#ead9b0b8'; x.stroke(); if (fill)"),
("x.strokeStyle = '#f7ecd0c8'; x.strokeText(nm, u, v);","x.strokeStyle = '#e8d8b2b0'; x.strokeText(nm, u, v);"),
("x.lineWidth = 3.8; x.strokeStyle = '#fbf4e0f0';","x.lineWidth = 3.6; x.strokeStyle = '#ecdcb6e0';"),
("on ? '#ffd15c' : '#f0b83c', SUMI, 1.4)","on ? '#ffd873' : '#dcae4e', SUMI, 1.4)"),
("const u = X(q[0]) + f * .2, v = Y(q[1]), n = x.measureText(nm).width / 2;","const u = X(q[0]) + f * .2, n = x.measureText(nm).width / 2; let v = Y(q[1]); for (const g of o.goals ?? []) if (Math.abs(X(g.x) - u) < n + 12 && Math.abs(Y(g.z) - v) < f * .6 + 14) v = Y(g.z) - f * .6 - 22;")])
