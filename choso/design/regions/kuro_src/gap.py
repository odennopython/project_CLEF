# 「見る物の無い方角」を埋める：その場に立って一番広い空きの真ん中へ、土地に合う物を一つ置く。海の側は岩礁と難破船
import json,math,numpy as np,os,sys
import hor
from hor import *
rg=np.random.default_rng(7); g=np.hypot(*np.gradient(h,2)); P=cKDTree(np.array([[s['x'],s['z']] for s in S])); Rr=np.array([s['r']*(.8 if s['kind'] not in('legacy','dungeon') else .95) for s in S]); B=cKDTree(np.array([[s['x']+b['x'],s['z']+b['z']] for s in S for b in s['build']])); clear=ndimage.distance_transform_edt(path_m<.05)*2
st=16; q=slice(4,None,st//2); J,I=jj[q,q].ravel(),ii[q,q].ravel(); J=np.r_[J,hor.J];I=np.r_[I,hor.I]; k=(reg[J,I]==3)&(h[J,I]>-.9)&(g[J,I]<=1.25); J,I=J[k],I[k]; X,Y=I*2.+ox,J*2.+oz
def pick(x,z,y,sl,d):
    r=math.hypot(x-1960,z+300)
    if y<-2.2: return [('stack_a',(.35,.75),.8),('basalt',(1.2,2.),1.0),('stack_a',(.5,1.),1),('wreck',(1.,1.4),.5)]
    if y<2.0: return [('basalt',(.8,1.5),.8),('shorerock_a',(1.2,2.),.4),('hulk',(.8,1.1),.5),('shorerock_a',(1.,1.7),.4),('boulder_b',(1.6,2.8),.6),('basalt',(.9,1.6),.8)]
    if sl>.75: return [('boulder_a',(1.6,3.),.8),('basalt',(.8,1.5),1.),('boulder_c',(1.8,3.),.8)]
    if r<470: return [('basalt',(.8,1.7),.7),('slag',(1.2,2.),.3),('boulder_d',(1.8,3.),.7),('basalt',(.9,1.8),.7),('pine_dead',(.4,.7),.3)]
    if z<-380 or x<1420 and z<240: return [('pine_dead',(.5,1.),.3),('basalt',(.6,1.4),.7),('tree',(.8,1.4),.2),('stump_a',(1.4,2.2),.15),('slag',(1.2,2.),.3)]
    if x>2040 and 380<z<1000: return [('basalt',(.6,1.4),.7),('salt_pillar',(.3,.6),.4),('slag',(1.2,2.),.3),('stub',(.8,1.3),.5)]
    return [('basalt',(.6,1.4),.7),('slag',(1.2,2.),.3),('tree',(.8,1.4),.2),('column_fallen',(.7,1.),.6),('whale_rib',(.4,.7),1.3),('boulder_a',(1.6,2.8),.6)]
big=np.array([[v[1],v[2]] for v in R['scatter'] if v[0] in('basalt','slag','stack_a')]); n0=len(R['scatter']); RX=os.environ.get('RX'); BB=np.array([s['kind'] in('boss','dungeon') for s in S]); Rr=np.where(BB,Rr*.98,Rr*.5) if RX else Rr
for it in range(int(os.environ.get('N',9))):
    HIT.clear(); arc=seen_arcs(X,Y,h[J,I]); F=np.where(arc>=25)[0]; print(it,'点',len(X),'25度以上',len(F),'30度以上 %.1f%%'%(100*(arc>=30).mean()),'最大',arc.max(),'追加',len(R['scatter'])-n0,flush=True)
    if len(F)==0: break
    T=[tuple(v) for v in big]; new=[]; TB=cKDTree(big)
    for i in F[np.argsort(-arc[F]+rg.uniform(0,20,len(F)))]:
        if new and min(math.hypot(X[i]-a,Y[i]-b) for a,b in new[-400:])<32: continue
        v=HIT[i]; nb=len(v); w=np.r_[v,v]; best=(0,0); c=0
        for t in range(2*nb):
            c=0 if w[t] else c+1
            if c>best[0]: best=(c,t)
        mid=(best[1]-best[0]/2+.5)*5
        for tr in range(26):
            dd=rg.choice([9,12,18,26,34,44,54]) if tr<18 else rg.choice([80,120,170]); a=math.radians(mid+rg.uniform(-.18,.18)*best[0]*5); x,z=X[i]+math.sin(a)*dd,Y[i]+math.cos(a)*dd; ju,iu=int(round((z-oz)/2)),int(round((x-ox)/2))
            if not(2<ju<h.shape[0]-3 and 2<iu<h.shape[1]-3): continue
            y=h[ju,iu]
            if y<-12 or y>0 and g[ju,iu]>1.2: continue
            if y>-1 and clear[ju,iu]<5.5: continue
            e,n_=P.query([x,z],k=3)
            if any(u<Rr[m] for u,m in zip(e,n_)) or B.query([x,z])[0]<(4.5 if RX else 6.5) or TB.query([x,z])[0]<9 or new and min(math.hypot(x-a_,z-b_) for a_,b_ in new)<9: continue
            L=pick(x,z,y,g[ju,iu],dd) if not RX or y<0 else [('boulder_a',(1.,2.),.5),('boulder_d',(1.1,2.),.5),('slag',(.9,1.4),.25),('basalt',(.5,.8),.5),('stub',(.8,1.2),.4)]; m,sr,sink=L[int(rg.integers(len(L)))]; s=float(rg.uniform(*sr)); R['scatter'].append([m,round(x,1),round(z,1),round(float(rg.uniform(0,6.28)),2),round(s,2),round(sink*s,2),round(float(rg.uniform(-.07,.07)),2),round(float(rg.uniform(-.09,.09)),2)]); new.append((x,z)); break
    if not new: break
    big=np.vstack([big,np.array(new)])
json.dump(R,open(C+'/design/regions/kuro.json','w'),ensure_ascii=False,separators=(',',':'))
