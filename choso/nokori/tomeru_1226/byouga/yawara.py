# 拡げる式を、少しだけ柔らかく（B=.1 C=.45）。揺れが 3〜4% 下がる。deguchi.py の後に当てる。python3 yawara.py <js>
import sys
p=sys.argv[1]+'/engine.js';s=open(p).read()
a="float kc(float x){ x=abs(x); return x<1.?(1.5*x-2.5)*x*x+1.:x<2.?((-.5*x+2.5)*x-4.)*x+2.:0.; } // Catmull–Rom"
assert s.count(a)==1
s=s.replace(a,"float kc(float x){ x=abs(x); return x<1.?(1.4*x-2.35)*x*x+.96667:x<2.?((-.46667*x+2.35)*x-3.8)*x+1.93333:0.; } // Mitchell–Netravali の B=.1 C=.45（ぼけない式より、ほんの少し柔らかい。揺れが減る）")
open(p,'w').write(s)
