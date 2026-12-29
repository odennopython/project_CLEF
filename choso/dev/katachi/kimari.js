// 歩きの検査が共に使う、遊びの足の決まり（yaru.cjs が「//@ 道」の行に読み込む）。game.js の滑りと fumi.js の kyuu・fukasa を写した物。遊びの方を変えたら、ここも変える
//  勾配 1.35（53度）を超える土には立てない。登りは滑り落ちる。下りは、次に立てる所まで 5.5m 未満なら滑って降り、それより深いと踏みとどまる（跳ぶか「伝って下りる」が要る。検査では着けないと数える）。床板の上と、0.9m より深い水の中は別
//  KIMARI(W, ka)：ka を渡すと、立てる限りを厳しくする。fumeru(p, y0)：p へ一歩動いた後（前の高さ y0、一歩の長さ p.d9）、そこに居られるか。tatsu(p)：立てるか
globalThis.KIMARI = (W, ka) => {
  const ita = (x, y, z) => { W.ground(x, z, y + .1); return !!W._p; }, mizu = (x, y, z) => W.waterLevel(x, z) - y >= .9;
  const kyuu = (x, z) => { const e = .5, h = W.raw0(x, z), sx = W.raw0(x + e, z) - W.raw0(x - e, z), sz = W.raw0(x, z + e) - W.raw0(x, z - e), m = Math.hypot(sx, sz) / (2 * e); if (!(m > (ka ?? 1.35))) return null; if (ka) return [-sx / m, -sz / m]; const a = sx / m / 2, b = sz / m / 2; return W.raw0(x + a, z + b) - h > .4 && h - W.raw0(x - a, z - b) > .4 ? [-sx / m, -sz / m] : null; };
  const fukasa = (p, ux, uz) => { let y = p.y, y0 = p.y, n = 0; for (let q = .5; q < 16; q += .5) { const g = W.ground(p.x + ux * q, p.z + uz * q, y + .3); if (y - g < .6 && p.y - g > 1) { if (++n > 2) break; } else n = 0; y = g; y0 = Math.min(y0, g); } return p.y - y0; };
  /* p.ty：最後に立っていた高さ。下りの深さは、滑り出した途中からでなく、ここから測る（途中から測ると、6.7m の崖を 5.4m と読んで通していた） */
  const fumeru = (p, y0) => { const y = p.y, tt = () => { p.ty = y; return 1; }; if (Math.abs(y - y0) < .10 && Math.abs(y - y0) < p.d9 * (ka ? .5 : .9)) return tt(); if (ita(p.x, y, p.z)) return tt(); const k = kyuu(p.x, p.z); if (!k || mizu(p.x, y, p.z)) return tt(); if (y > y0 || ka) return 0; const l = Math.hypot(...k); return Math.max(p.ty ?? y0, y0) - y + fukasa(p, k[0] / l, k[1] / l) < 5.5 ? 1 : 0; };
  return { kyuu, fukasa, fumeru, tatsu: p => ita(p.x, p.y, p.z) || mizu(p.x, p.y, p.z) || !kyuu(p.x, p.z) };
};
