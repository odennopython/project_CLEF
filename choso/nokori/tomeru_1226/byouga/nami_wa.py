# 水面の照りの中の、等高線のような細い輪。映した空のむらを、地平に寄るほど目が詰まる座標（1/(高さ+.13)）で読んでいたため、波の少しの傾きで何周もしていた。python3 nami_wa.py <js> [T]
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'world.js'; s=p.read_text(); T=len(sys.argv)>2
a='vec2 q=r.xz/(r.y+.13); sk*=.72+.5*vn(q*1.6+t*.006);'
b='vec2 q=r.xz/(r.y+.45); sk*=mix(.97,.72+.5*vn(q*1.6+t*.006),smoothstep(.02,.35,r.y));'
if s.count(a)!=1: sys.exit('入れる所が無い')
s=s.replace(a,'vec2 q=r.xz/(r.y+.45); sk*=mix(.97,.72+.5*vn(q*1.6+t*.006),smoothstep(.02,.35,r.y)); if(uWa<.5){ sk=atmos(r); q=r.xz/(r.y+.13); sk*=.72+.5*vn(q*1.6+t*.006); }' if T else b)
if T:
    s=s.replace("vec2 uCb[2];","vec2 uCb[2]; uniform float uWa;",1).replace("uAir: G.uAir };","uAir: G.uAir, uWa: G.uWa };",1)
    f=pathlib.Path(sys.argv[1])/'engine.js'; t=f.read_text().replace('export const G = { ','export const G = { uWa: { value: 1 }, ',1); f.write_text(t)
p.write_text(s); print('できた 輪')
