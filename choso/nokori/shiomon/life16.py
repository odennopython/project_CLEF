"""塩門の、滴・煙・湯気（life の行）。座標は拠点（-845,1605）から"""
import math,numpy as np
CX,CZ=-845.,1605.
def life(HF):
    from tochi import at;r=np.random.default_rng(16);o=[];wa=-math.atan(.089);c,s=math.cos(wa),math.sin(wa);GX=-828.;gz=1560+(GX+825)*.089
    def W(lx,lz): return GX+lx*c+lz*s,gz-lx*s+lz*c
    def drip(lx,lz,top): x,z=W(lx,lz);o.append(dict(k='drip',x=round(x-CX,2),z=round(z-CZ,2),h=round(9.55+top-at(x,z,HF),2),v=round(float(r.uniform(.5,.95)),2)))
    for i in range(46):       # 壁の面を伝って、横木の下から落ちる
        lx=float(r.uniform(-12,26));sd=1 if r.random()<.6 else -1
        if abs(lx)<3.7: continue
        y=float(r.choice([3.1,5.4,7.7,10.0]));drip(lx,sd*(2.42-.03*y+.38),y)
    for _ in range(9): drip(float(r.uniform(-1.8,1.8)),float(r.uniform(-2.4,2.4)),5.0)   # 門の天井
    o.append(dict(k='smoke',x=round(-820.6-CX,2),z=round(1602.4-CZ,2),y=37.4,h=26,s=2.6))     # 煙出し
    o.append(dict(k='steam',x=round(-829.2-CX,2),z=round(1595.-CZ,2),y=1.3,s=2.2,h=5))
    ka,kx,kz=-.38,-829.,1595.6;K=lambda lx,lz:(kx+lx*math.cos(ka)+lz*math.sin(ka)-CX,kz-lx*math.sin(ka)+lz*math.cos(ka)-CZ)
    for lx,sz in((-1.15,.34),(1.15,.40)): x,z=K(lx,.86);o.append(dict(k='fire',x=round(x,2),z=round(z,2),y=.14,s=sz))      # 焚き口の火
    for lz,v in((1.85,.62),(2.95,.8),(4.05,.55)): x,z=K(5.9,lz);o.append(dict(k='drip',x=round(x,2),z=round(z,2),h=.95,v=v))      # 籠から樋へ落ちる苦汁
    return o

def inside():
    """草と落とし物を出さない床：人の通う道（砂粒だけは出る）と、家の中"""
    from tochi import along,MICHI,MISE,KAMA,HAK,KURA,IE;o=[]
    def seg(P,w,k):
        q=along(P,dz=.5)
        for i in range(0,len(q)-1,8):
            a,b=q[i],q[min(i+8,len(q)-1)];d=math.hypot(b[0]-a[0],b[1]-a[1])
            if d<.3: continue
            o.append(dict(x=round((a[0]+b[0])/2-CX,2),z=round((a[1]+b[1])/2-CZ,2),w=w,d=round(d+1.0,2),a=round(math.atan2(b[0]-a[0],b[1]-a[1]),3),k=k))
    seg(MICHI,3.3,'dirt');seg(MISE,2.4,'dirt')
    o.append(dict(x=round(-829-CX,2),z=round(1595.6-CZ,2),w=15,d=12,a=-.38));o.append(dict(x=round(-867-CX,2),z=round(1612.6-CZ,2),w=9.4,d=7.4,a=-.32));o.append(dict(x=round(-885.4-CX,2),z=round(1605.2-CZ,2),w=10,d=8.4,a=.42))
    for x,z,y in IE: o.append(dict(x=round(x-CX,2),z=round(z-CZ,2),w=5.4,d=6.8,a=1.571))
    return o

def tomoshi():
    """焚き口の火の灯：[x,y,z, 赤,緑,青, 届く長さ, 向き]"""
    a,x0,z0=-.38,-829.,1595.6
    return [[round(x0+lx*math.cos(a)+1.75*math.sin(a),2),10.4+.75,round(z0-lx*math.sin(a)+1.75*math.cos(a),2),*c] for lx,c in((0.,(1.0,.46,.17,11)),)]
