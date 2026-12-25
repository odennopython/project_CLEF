# 伽藍の石の床の絵が、段の縦の面でも上から貼られ、下へ流れた染みに見えていた（terrain.js の ar。ほかの石畳は急な面で消えるが、ここだけ傾きを見ていなかった）。縦の面では、横から貼る。python3 ishidan.py <js> [T]
import sys,pathlib
D=pathlib.Path(sys.argv[1]); T=len(sys.argv)>2; p=D/'terrain.js'; s=p.read_text()
a="if(pv>.004){ gX=dX.xz; gY=dY.xz; gK=(vn(vW.xz*.16+17.)*.8+vn(vW.xz*.05)*.2)*.42; lay(vW.xz*rs,rs,rl,.46,cc,nn);"
if s.count(a)!=1: sys.exit('入れる所が無い')
b="if(pv>.004){ bool ta=ar>.5&&wn.y<.72%s; /* 段の縦の面は、横から貼る */ gX=ta?(px?dX.zy:dX.xy):dX.xz; gY=ta?(px?dY.zy:dY.xy):dY.xz; gK=(vn(vW.xz*.16+17.)*.8+vn(vW.xz*.05)*.2)*.42; lay((ta?(px?vW.zy:vW.xy):vW.xz)*rs,rs,rl,.46,cc,nn);"%('&&uIs>.5' if T else '')
s=s.replace(a,b)
if T:
    s=s.replace("void lay(vec2 uv,float s,float l,float cut","uniform float uIs; void lay(vec2 uv,float s,float l,float cut",1); f=D/'engine.js'; t=f.read_text().replace('export const G = { ','export const G = { uIs: { value: 1 }, ',1); f.write_text(t)
p.write_text(s); print('できた 石段')
