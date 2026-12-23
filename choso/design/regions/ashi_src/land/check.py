"""段1〜4 の検算（家は図4の箱の寸法だけ）"""
import numpy as np,json,collections; from land import *; from ways import *; from matplotlib_free import inside; from scipy.ndimage import label
q=np.load('land.npz'); N,H=q['N'].astype(float),q['H'].astype(float)
ix=lambda a,b:(min(max(int(round((b-Z0)/D)),0),n-1),min(max(int(round((a-X0)/D)),0),n-1))
pit={}
for lv in np.arange(-.4,3.3,.1):
    lb,k=label(H<=lv); sea={lb[ix(-1375,1105)],lb[ix(-1350,1215)],lb[ix(-1262,1150)],lb[ix(-1262,1215)]}; a=np.bincount(lb.ravel())
    for i in range(1,k+1):
        if i in sea or a[i]<160: continue
        j=np.argwhere(lb==i).mean(0); pit[(int(j[1]*D//14),int(j[0]*D//14))]=(round(float(lv),1),round(a[i]*D*D),round(X0+j[1]*D),round(Z0+j[0]*D))
print('海へ落ちない窪み（40㎡以上）：水面,㎡,x,z',sorted(pit.values(),key=lambda q:-q[1])[:14])
S_=lambda m:(np.maximum(N-H,0)[m].sum()*D*D,np.maximum(H-N,0)[m].sum()*D*D); man=(C.s>108)&(C.r<14)&(x>-1375)
print('土手の継ぎ足し 切%.0f 盛%.0f'%S_(man))
for nm,m in(('堀と裏堀',((np.abs(Ko)<6.2)&(Ks<125)&(Ks>.5)|(BDL.r<2)|((Ko>6)&(Ko<40)&(((Ks>31.8)&(Ks<34.2))|((Ks>79)&(Ks<81.4)))))),('屋敷と荷揚げ場',(Ko>-18.5)&(Ko<37.3)&(Ks>9)&(Ks<107)&(np.abs(Ko)>6.2)),('干し場と倉裏の壁',(Ko<-18.5)&(Ko>-36)&(Ks>9)&(Ks<100)),('墓の棚',(np.abs(x+1463)<14)&(np.abs(z-1006)<8)),('石切り場',(np.abs(x+1438)<10)&(np.abs(z-1010)<8))): print('  ',nm,'切%.0f 盛%.0f'%S_(m))
W=[(w[0],L(w[3],False)) for w in WAY]; bad=[]
for b in BL:
    s=sum(b['s'])/2; door=P(s,b['o'][0] if b['kind']=='作業小屋' else b['o'][1]); d,n_=min((l.r[ix(*door)],k) for k,l in W); d>3.6 and bad.append((b['id'],round(float(d),1),n_))
print('道から3.6mより離れた戸口',bad,'／建物',len(BL)); g=collections.defaultdict(set)
for k,l in W:
    for k2,l2 in W:
        if k<k2 and min(min(l2.r[ix(*p[:2])] for p in l.P),min(l.r[ix(*p[:2])] for p in l2.P))<4.5: g[k].add(k2); g[k2].add(k)
seen={W[0][0]}; st=list(seen)
while st:
    for k in g[st.pop()]:
        if k not in seen: seen.add(k); st.append(k)
print('街道からつながらない道',[k for k,_ in W if k not in seen]); from scene import T_ as top
def eye(p):
    y=H[ix(*p)]; n_=0; sk=0
    for a in np.arange(72)*np.pi/36:
        r=np.arange(1,121,.5); X=p[0]+r*np.sin(a); Z=p[1]+r*np.cos(a); k=(X>X0)&(X<X1)&(Z>Z0)&(Z<Z1); r=r[k]; q_=top[((Z[k]-Z0)/D).astype(int),((X[k]-X0)/D).astype(int)]; n_+=(q_[r<=15]>y+.5).any(); e=np.degrees(np.arctan2(q_-(y+1.6),r)).max(initial=-5); sk+=np.clip((25-max(e,0))/50,0,1)
    return n_/72,sk/72
for nm,pts in(('土手の街道',[tuple(C.at(s)[0]) for s in np.arange(60,215,8)]),('倉裏の切り通し',[P(s,-17.65) for s in range(77,102,3)]),('荷揚げ場の通り',K_(100,15,-6)),('裏の路地',K_(14,102,11.7)),('大堀の底（引き潮）',K_(12,108,0)),('入り堀の底',[P(33,o) for o in range(4,38,3)]),('葦道',[tuple(DIKE.at(s)[0]) for s in np.arange(4,125,6)])): a=np.array([eye(p) for p in pts]); print(nm,'囲まれ %.0f%% 空 %.0f%%'%tuple(np.median(a,0)*100))
g2=np.maximum(H[::4,::4],LO); r=[np.ptp(g2[i:i+50,j:j+50]) for i in range(0,101,10) for j in range(0,101,10)]; gz,gx=np.gradient(H[::4,::4],2.); sl=np.degrees(np.arctan(np.hypot(gx,gz))); Lm=H[::4,::4]>LO; print('100m四方の高低差 中央%.0f 最小%.0f'%(np.median(r),min(r)),'傾き5度未満（2m格子）%.0f%%'%(((sl<5)&Lm).sum()/Lm.sum()*100))
