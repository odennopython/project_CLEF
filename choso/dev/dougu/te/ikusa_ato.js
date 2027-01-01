// 戦いで途切れた登り水が、静まってから出し直されるか（guide.js の _itsu）。引数なし
async () => { const { g, P, W } = TE, o = []; g.S.slain = ['boss_oldrek']; g.S.bells = W.bells.map(b => b.id); await TE.go(-1157, 2025, 5); const G = g.GDo, p = P.pos;
  const t = (calm, s) => { for (let i = 0; i < s * 30; i++) G.tick(p, 1 / 30, false, calm); o.push(`${calm ? '静か' : '戦い'} ${s} 秒 → 残り ${(G.nokori ?? 0).toFixed(1)} 約束 ${(G.yo ?? 0).toFixed(1)} 先頭 ${G.mizu.hd.toFixed(1)} ${G.mizu.o.visible ? '出ている' : '無い'}`); };
  t(true, 3); G.yobu(); t(true, 1); t(false, 20); t(true, 1); t(true, 2); t(true, 12); t(false, 5); t(true, 6); o.push('― 戦いの中で地図'); t(false, 3); G.yobu(); t(false, 3); t(true, 3); return o.join('\n'); }
