// AR7（docs/148 §6）：予兆の最中に「予兆の光が画面で一番明るいか」（docs/68 §5 T10 の代理）を測る。統括の条件（13° と 21° の両方、主の戦いも）。
//   node tools/s7_tell.js "<足す query>" [秒=40]
//   bot human・seed 7 で走らせ、R.state.tell の間のコマ（4 コマに 1 回描く）で、相手のまわり（相手の腰の画面位置から半径 100px）の最大輝度と、
//   その外の最大輝度（画面の上 8% の UI の帯は除く）を比べる。出力：予兆のコマ数、内が外以上のコマの割合、外の最大輝度の 95% 点、内の最大の中央値
const { open, launch } = require('./harness');
(async () => { const q0 = process.argv[2] || '', sec = +(process.argv[3] || 40);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high${/stage=/.test(q0) ? "" : "&stage=7"}${q0 ? "&" + q0 : ""}`);
  const out = []; let t = 0;
  while (t < sec) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R; for (let i = 0; i < 4; i++) L.tick(1 / 60, i === 3);
      const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go();
      if (!R.state.tell || !L.enemy || !L.enemy.root.visible) return null;
      const THREE = L.THREE || null; const e = L.enemy.root, cam = L.camera; const v = e.getWorldPosition(e.position.clone()); v.y += 1.0; v.project(cam);
      const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const ex = (v.x * 0.5 + 0.5) * W, ey = (v.y * 0.5 + 0.5) * H, R2 = 100 * 100; let inM = 0, outM = 0;
      for (let y = 0; y < H * 0.92; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; const d2 = (x - ex) ** 2 + (y - ey) ** 2; if (d2 < R2) { if (l > inM) inM = l; } else if (l > outM) outM = l; }
      return { inM, outM, ex: Math.round(ex), ey: Math.round(ey) }; });
    if (r) out.push(r); t += 4 / 60;
  }
  const n = out.length, ok = out.filter((o) => o.inM >= o.outM - 2).length, so = out.map((o) => o.outM).sort((a, c) => a - c), si = out.map((o) => o.inM).sort((a, c) => a - c);
  console.log(JSON.stringify({ q: q0, tellFrames: n, insideBrightest: n ? +(ok / n).toFixed(3) : null, outMaxP95: so[Math.floor(n * 0.95)] || null, inMaxMed: si[Math.floor(n / 2)] || null, errs: errs.slice(0, 3) }));
  await b.close(); })();
