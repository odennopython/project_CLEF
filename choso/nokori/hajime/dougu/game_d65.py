"""game.js へ当てる行（D65）：python3 game_d65.py <game.js>　game_b65.py・game_b66.py の後に当てる"""
import sys,os
f=sys.argv[1]; s=open(f).read()
def r(a,b):
    global s
    if s.count(a)!=1: raise SystemExit(f'当たらない {s.count(a)}か所：{a[:120]}')
    s=s.replace(a,b)
r("import * as ATO from './ato.js';\n","import * as ATO from './ato.js';\nimport { Owari } from './owari.js';\n")
r("let AT = null; // 葬った後の変化","let OW = null; // 終わり（owari.js）\nlet AT = null; // 葬った後の変化")
r("function toll(b) { if (T - (toll.t ?? -9) < 6) return; toll.t = T;","function toll(b) { if (T - (toll.t ?? -9) < 6) return; toll.t = T; if (OW?.lock) { b.sw = .3; A.bell(.5); tip('潮は、もう戻らない'); return; } /* 最後の鐘の後、海は引いたまま */")
r("get foes() { return foes; } }); O = W.origin","get foes() { return foes; } }); OW = new Owari({ S, save, vib, ctx, A, big, after, fuse: f => AT.fuse(f), calm: () => calmNow(), setMode: v => mode = v, get W() { return W; }, get P() { return P; }, get T() { return T; }, get GD() { return GD; }, get FOES() { return EXT.foes; } }); O = W.origin")
r("AT?.tick(dt); ","AT?.tick(dt); OW?.tick(dt); ")
r("window.__g = { get AT() { return AT; }, ","window.__g = { get AT() { return AT; }, get OW() { return OW; }, ")
open(f+'.t','w').write(s); os.replace(f+'.t',f); print('当てた',f)
