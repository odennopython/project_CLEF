# 境の続き：自然の地面と砂の境を広く。砂の山の三角の面。sakai.py が入った terrain.js に当てる。python3 sakai_b.py <js>
import sys
p=sys.argv[1]+'/terrain.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b)
r("if(cd==6||cd==7||cB==6||cB==7) g=.25+.6*g;","g=mix(g,.25+.6*g,smoothstep(0.,.12,wB));")
r("if(cB==7) k=mix(k,k7,wB); else if(cd==7) k=mix(k,cB==0?k0b:0.,wB);","k=mix(k,cB==7?k7:cB==0?k0b:cB==1||cB==11?0.:smoothstep(.62,.50,wn.y),wB);")
r("float sl=smoothstep(.93,.80,wg.y)*","float sl=cw*smoothstep(.93,.80,wg.y)*")
# 実際の三角の向きを使うのは、切り立った面だけ。砂の山のゆるい面では、三角が面のまま見えていた
r("float ga=max(smoothstep(.06,.18,wn.y-gn.y),","float ga=smoothstep(.80,.68,gn.y)*max(smoothstep(.06,.18,wn.y-gn.y),")
open(p,'w').write(s)
