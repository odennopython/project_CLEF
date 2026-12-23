"""歩く線の上に、壁の当たりが無いか・足もとがあるかを、撮る前に調べる（主人公の太さ0.35m、段差0.55mまで）"""
import numpy as np,boxes as B,miru as R,land as L,math
C=[(c,m.n) for m in B.MODS for c in m.col if 'w' in c]; F=[(p,m.n) for m in B.MODS for p in m.plat]
def loc(c,x,z): dx,dz=x-c['x'],z-c['z']; a=c['a']; return dx*math.cos(a)-dz*math.sin(a),dx*math.sin(a)+dz*math.cos(a)
def hit(x,y,z): return sorted({n for c,n in C if abs((q:=loc(c,x,z))[0])<c['w']+.35 and abs(q[1])<c['l']+.35 and y+.5<c['h'] and y+1.6>c['b']})
def floor(x,y,z):
    g=[float(R.at(R.G,x,z)[0]) if not(L.X0+1<x<L.X1-1 and L.Z0+1<z<L.Z1-1) else float(L.HT(x,z)[0])]
    for p,n in F:
        u,v=loc(p,x,z)
        if abs(u)<p['w'] and abs(v)<p['l']: g.append(p['y0']+(p['y1']-p['y0'])*(v/p['l']*.5+.5))
    g=[q for q in g if q<y+.6]; return max(g) if g else -99
bad=0
for nm,P in(('上の道',R.P1),('下の道',R.P2)):
    o,_=R.walk(P,.6); last=None; y=o[0,1]
    for x,yy,z,t in o:
        h=hit(x,y,z); g=floor(x,y,z); s=h or (['段差%.1f'%(g-y)] if g<y-1.2 else ['足もとが無い'] if g==-99 else [])
        if s and s!=last: print(nm,round(t),'秒',(round(x,1),round(y,1),round(z,1)),s); bad+=1
        last=s; y=g if g>-99 else yy
print('引っ掛かる所',bad)
