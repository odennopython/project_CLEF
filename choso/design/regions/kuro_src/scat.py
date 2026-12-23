# 自然の置き物。土地の成り立ちで種類と密さを変え、拠点と道は避ける。どこに立っても、見る物の無い方角を残さない
import numpy as np, math, fix
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
def add(R,sim):
    rg=np.random.default_rng(20261223); h=sim.h; gz,gx=np.gradient(h,2); g=np.hypot(gx,gz); out=[]; ox,oz=sim.ox,sim.oz; S=R['sites']
    P=cKDTree(np.array([[s['x'],s['z']] for s in S])); Rr=np.array([s['r']*(.8 if s['kind'] not in('legacy','dungeon') else .95) for s in S]); B=np.array([[s['x']+b['x'],s['z']+b['z']] for s in S for b in s['build']]); BT=cKDTree(B); clear=distance_transform_edt(sim.path<.05)*2; sea=distance_transform_edt(h>2.75)*2
    H0=lambda x,z:h[int(round((z-oz)/2)),int(round((x-ox)/2))]
    def zone(x,z,y,s,d):
        r=math.hypot(x-1960,z+300)
        if r<470 and z>-760 or x>2220 and z<220: return 'yama'
        if d<45: return 'iso'
        if z<-420: return 'kita'
        if x<1420 and z<240: return 'hai'
        if x>1640 and 300<z<860 and x<2060 or x<1640 and 480<z<940: return 'suna'
        if x>=2040 and 420<z<1000: return 'garasu'
        return 'dai'
    # 種類, 1haの数, 倍率, 沈み, 傾き, 傾斜の上限, 間
    PAL=dict(yama=[('basalt',2.6,(.6,1.9),.6,.06,1.2,14),('slag',2.8,(.8,2.1),.25,.08,.9,12),('boulder_a|boulder_b|boulder_c|boulder_d|boulder_e',4.5,(.8,2.8),.3,.25,1.1,7),('greyrock_1|greyrock_3|greyrock_5|slab_a',7,(.6,1.7),.25,.3,1.1,4),('stump_a|stump_b|log_a',.7,(.8,1.5),.12,.1,.6,14)],
     iso=[('basalt',2.4,(.5,1.5),.6,.05,1.1,13),('shorerock_a',1.2,(.7,1.5),.3,.08,.8,16),('boulder_a|boulder_c|boulder_e',4,(.7,2.3),.35,.25,1,7),('greyrock_2|greyrock_4|greyrock_6',9,(.5,1.7),.25,.3,1,4),('log_b|branch_1|branch_3',3,(.8,1.9),.08,.12,.6,8),('coral_b',.7,(.5,1.1),.1,.1,.5,18),('slag',1.6,(.7,1.6),.2,.06,.8,14)],
     kita=[('stump_a|stump_b',3,(.8,1.7),.12,.08,.7,9),('pine_dead',2.2,(.45,1.05),.15,.06,.7,13),('tree',1.2,(.7,1.3),.15,.06,.6,16),('basalt',1.8,(.5,1.4),.6,.05,1.1,15),('boulder_a|boulder_b|boulder_d',3.6,(.7,2.4),.3,.25,1,8),('greyrock_1|greyrock_2|greyrock_6',8,(.5,1.6),.25,.3,1,4),('log_a|log_b|branch_2',4,(.8,1.7),.08,.1,.7,7),('slag',1.4,(.8,1.8),.2,.06,.8,15)],
     hai=[('stump_a|stump_b',4,(.8,1.8),.18,.1,.7,8),('pine_dead',1.7,(.4,.95),.2,.08,.7,14),('stub',1.0,(.6,1.1),.6,.14,.6,17),('slag',2.6,(.7,1.9),.25,.06,.8,12),('boulder_b|boulder_e|slab_a',3.4,(.7,2),.35,.25,.9,8),('greyrock_3|greyrock_4',7,(.5,1.5),.28,.3,1,4),('log_a|branch_1|branch_2',4,(.8,1.7),.1,.1,.7,7),('basalt',1.2,(.5,1.2),.6,.05,1,17)],
     suna=[('whale_rib',.5,(.4,.75),1.6,.1,.5,30),('barricade',.9,(.6,.9),.5,.2,.6,18),('stub',.9,(.6,1.1),.7,.18,.6,18),('column_fallen',.8,(.5,.9),.7,.12,.6,20),('slag',3,(.6,1.6),.3,.06,.8,11),('basalt',1.4,(.45,1.1),.7,.05,1,16),('boulder_c|boulder_d|slab_a',3.4,(.6,1.7),.4,.25,.9,8),('greyrock_1|greyrock_5|greyrock_6',7,(.5,1.5),.3,.3,1,4),('log_b|branch_3|log_a',3.4,(.8,1.7),.14,.14,.7,8)],
     garasu=[('salt_pillar',2.0,(.2,.5),.3,.06,.6,12),('slag',3.2,(.6,1.7),.25,.06,.8,11),('basalt',1.6,(.45,1.2),.6,.05,1,16),('boulder_a|boulder_e',3.2,(.6,1.9),.3,.25,.9,8),('greyrock_2|greyrock_3',7,(.5,1.5),.25,.3,1,4),('stub',.7,(.6,1.1),.6,.12,.6,18),('branch_1|log_a',3,(.8,1.6),.08,.1,.7,8)],
     dai=[('stump_a|stump_b',2.6,(.8,1.6),.14,.08,.7,10),('tree',.9,(.7,1.2),.15,.06,.6,18),('slag',2.8,(.7,1.9),.25,.06,.8,12),('basalt',2,(.5,1.4),.6,.05,1.1,14),('boulder_a|boulder_b|boulder_c',3.6,(.7,2.2),.3,.25,1,8),('greyrock_4|greyrock_5|slab_a',8,(.5,1.6),.25,.3,1,4),('log_a|branch_2|branch_3',3.4,(.8,1.7),.08,.1,.7,8)])
    J,I=np.where((sim.reg==3)&(h>-1.)&(g<1.15)&(clear>4)); n=len(J)
    Z=np.array([zone(I[k]*2+ox,J[k]*2+oz,0,0,sea[J[k],I[k]]) for k in range(n)])
    placed=[]; grid={}
    def far(x,z,d):
        c=(int(x//10),int(z//10)); m=int(d//10)+1
        for a in range(-m,m+1):
            for b in range(-m,m+1):
                for q in grid.get((c[0]+a,c[1]+b),()):
                    if (q[0]-x)**2+(q[1]-z)**2<max(d*(.5 if q[2]!=0 else 1),1.6)**2: return False
        return True
    for zn,L in PAL.items():
        idx=np.where(Z==zn)[0]; ha=len(idx)*4/1e4
        for m,den,sr,sink,tilt,smax,gap in L:
            ms=m.split('|'); want=int(ha*den); got=0; tag={}
            for k in rg.permutation(idx)[:want*14]:
                if got>=want: break
                x=I[k]*2+ox+rg.uniform(-1,1); z=J[k]*2+oz+rg.uniform(-1,1)
                if g[J[k],I[k]]>smax: continue
                y=h[J[k],I[k]]
                if y<2.4 and ms[0] in('stump_a','pine_dead','tree','stub','barricade'): continue
                sc=float(rg.uniform(*sr)); q=P.query([x,z],k=3); 
                if any(d<Rr[i] for d,i in zip(*q)): continue
                if clear[J[k],I[k]]<4+2.2*sc or BT.query([x,z])[0]<3+2*sc: continue
                c=(int(x//gap),int(z//gap))
                if any(math.hypot(x-a,z-b)<gap for u in(-1,0,1) for v in(-1,0,1) for a,b in tag.get((c[0]+u,c[1]+v),())): continue
                if not far(x,z,3): continue
                near=[w for u in(-1,0,1) for v in(-1,0,1) for a,b in tag.get((c[0]+u,c[1]+v),()) for w in()]
                mm=ms[int(rg.integers(len(ms)))]; tag.setdefault(c,[]).append((x,z)); grid.setdefault((int(x//10),int(z//10)),[]).append((x,z,0)); out.append([mm,round(x,1),round(z,1),round(float(rg.uniform(0,6.28)),2),round(sc,2),round(sink*sc,2),round(float(rg.uniform(-tilt,tilt)),2),round(float(rg.uniform(-tilt,tilt)),2)]); got+=1
    R['scatter']=out; import collections; print('散らし',len(out),collections.Counter(o[0] for o in out).most_common(8))
