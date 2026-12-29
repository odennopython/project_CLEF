#!/usr/bin/env python3
"""本体への当て布（tsunagi.md と同じ中身）。ateru.py <js の置き場>　決まった文字列が一つだけ見つからなければ止まる"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); KAE = [
 ('game.js', "import { tame } from './tame.js';", "import { tame } from './tame.js'; import { eiga } from './movie/movie.js';"),
 ('game.js', "let KT = null; /* 強敵 */", "let EG = null; /* ムービー */ let KT = null; /* 強敵 */"),
 ('game.js', "AT = new ATO.Ato({", "EG = eiga({ get P() { return P; }, get W() { return W; }, get R() { return R; }, get T() { return T; }, get foes() { return foes; }, A, S, cam, ctx, save, setMode: v => mode = v, oriru: () => mount?.riding && mount.toggle(), nuku: () => IN.drop(), oshieru: (s, d) => tip(s, d), yobu: (k, x, z, a, o) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; if (E9.ready && !E9.ready()) { Promise.resolve(E9.load?.()).catch(() => { }); return null; } if (x === undefined) return null; const f = E9.make(ctx, { k, x, z, a, ...o }); f.ext = E9; f.kind ??= k; f.bid = k; foes.push(f); return f; }, kesu: f => unmake(f) }); AT = new ATO.Ato({"),
 ('game.js', "() => AR?.teki(f) ? kawari(f, d8)", "() => EG?.kakaru(f) ? 0 : AR?.teki(f) ? kawari(f, d8)"),
 ('game.js', "  FX.on ||= mode === 'play';", "  if (mode === 'eiga') { EG.step(rd); ringStep(dt); mamo('飛び道具', () => EXT.update?.(dt, ctx)); } FX.on ||= mode === 'play';"),
 ('game.js', "camera(Math.max(d9, .004)); W.update(", "camera(Math.max(d9, .004)); EG?.ato(d9); W.update("),
 ('game.js', "R.aim = lock && !lock.dead ? lock.body?.root : null;", "R.aim = lock && !lock.dead ? lock.body?.root : EG?.aim ?? null;"),
 ('game.js', "shoreStart(); P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; jobun(); IN.hint = T; KO.t0 = T; KO.n = 0;",
  "shoreStart(); const okiru = nuke => { P.play('wake'); P.c = M.wake; P.kiri = 1; evalClip(M.wake, 0, M.wake.ks[0].p, P.buf); P.from.set(P.buf); cam.pitch = .34; cam.intro = 6.2; if (nuke) jobun(); IN.hint = T; KO.t0 = T; KO.n = 0; }; if (!EG?.hajime(okiru)) okiru(1);"),
 ('game.js', "yomu9: K =>", "get EG() { return EG; }, yomu9: K =>"),
]
for f, a, b in KAE:
    p = D / f; s = p.read_text(); n = s.count(a)
    if n != 1: sys.exit(f'当てる所が {n} 個：{f} … {a[:60]}')
    p.write_text(s.replace(a, b))
print('当てた', len(KAE), '所')
