"""塔を登る筋：full0.npz の塔へ、足が休まる棚（幅2m前後）を 15〜18m ごとに刻み、棚から棚へ岩を回り込む細い縁を通す → full.npz, climb.json
一区切りの登りは 20m 未満。賭けの区切りだけ 19〜21m（満タンで届くかどうか）で、道は必ずもう一本ある"""
import numpy as np,json; from land import TW,TREE; import outer as OU
X,Z=OU.X,OU.Z; q=np.load('full0.npz'); H0=q['H'].astype(float); H=H0.copy(); K=q['K'].copy(); D=.5; ALL=[t for t in TW+OU.TO if t[6]>=19]
from scipy.ndimage import map_coordinates as mc
at=lambda G,a,b:float(mc(G,[[(b-830)/D],[(a+1760)/D]],order=1,mode='nearest')[0])
# 塔 → 登り口の向き(度 0=南 90=東) と、棚ごとに回り込む角、賭けの向き
RT={'耳立て岩':(262,[-35,-30,40],100),'向かい岩':(250,[-40,-35],20),'番所岩':(330,[70],200),'猪首岩':(40,[45,40,-60],140),'舫い岩':(300,[60],120),'波食い岩':(300,[-50],70),'屏風岩':(100,[25],280),'石の子6':(60,[],0),'田守岩':(180,[60],330),'影踏みの岩':(200,[],0),'沖の一つ岩':(210,[60,50],20),'蓋岩':(140,[50],0),'馬つなぎの岩':(10,[70],190),'南の屏風':(20,[25,30],200),'井戸岩':(320,[40],150)}
out={}
for t in ALL:
    nm,cx,cz,rx,rz,a0,Ht,sd=t; th0,turns,gam=RT[nm]; R=np.hypot(X-cx,Z-cz); EL=np.hypot(((X-cx)*np.cos(a0)+(Z-cz)*np.sin(a0))/rx,(-(X-cx)*np.sin(a0)+(Z-cz)*np.cos(a0))/rz); near=EL<1.5; top=H[near&(EL<.85)].max(); 
    def ray(deg,G=H):
        a=np.radians(deg); r=np.arange(0,min(max(rx,rz)*1.9,1.75/np.hypot((np.sin(a)*np.cos(a0)+np.cos(a)*np.sin(a0))/rx,(-np.sin(a)*np.sin(a0)+np.cos(a)*np.cos(a0))/rz)+3),.25); xs,zs=cx+r*np.sin(a),cz+r*np.cos(a); return r,xs,zs,mc(G,[(zs-830)/D,(xs+1760)/D],order=1)
    def rad(deg,y,G=None):   # その向きで、高さ y の面がある中心からの距離
        r,xs,zs,h=ray(deg,H0 if G is None else G); k=np.nonzero((h<y)&(r>1))[0]; return float(r[k[0]]) if len(k) else float(r[-1])
    r,xs,zs,h=ray(th0,H0); foot_r=rad(th0,1e9 if 0 else min(h[len(h)//2:].min()+4.,top*.5)); fy=float(np.interp(foot_r+2.5,r,h)); fy=max(fy,.3); N=max(1,int(np.ceil((top-fy)/(11.5 if nm=='舫い岩' else 17.6)))); gp=(top-fy)/N; ths=[th0]; 
    for k in range(N-1): ths.append(ths[-1]+(turns[k] if k<len(turns) else 35))
    legs=[]; ys=[fy+gp*(k+1) for k in range(N-1)]
    for k,y in enumerate(ys):
        A,B=ths[k],ths[k+1]; n=max(3,int(abs(B-A)/3))
        for j,d in enumerate(np.linspace(A,B,n)):   # 棚と、つなぐ縁
            rr=rad(d,y+.3); a=np.radians(d); hw=1.5 if j in(0,n-1) else .85; dep=min(2.3 if j in(0,n-1) else 1.15,rr*.42); u=(X-cx)*np.sin(a)+(Z-cz)*np.cos(a); v=(X-cx)*np.cos(a)-(Z-cz)*np.sin(a); wl=max(hw,abs(np.radians(B-A))/n*rr*.75) if j not in(0,n-1) else hw
            m=(np.abs(v)<wl)&(u>rr-dep)&(u<rr+1.0)&near; H[m]=np.where(H[m]>y-.05,y,np.where((u[m]<rr+.55),y,H[m])); K[m&(np.abs(H-y)<.02)]=6
        if k==0 and nm in('屏風岩','蓋岩'):   # 途中に、立てない傾きの縁があって手が外れる所。一枚の面に削る
            a=np.radians(A); rr=rad(A,y+.3); u=(X-cx)*np.sin(a)+(Z-cz)*np.cos(a); v=(X-cx)*np.cos(a)-(Z-cz)*np.sin(a); ch=(np.abs(v)<1.3)&(u>=rr+.5)&(u<rr+11)&(H>fy+.3)&(EL<1.7); H[ch]=fy+.3*np.clip(2.5-(u[ch]-rr),0,2.5); K[ch]=6
        legs.append(dict(y=round(y,1),arrive=[round(cx+(rad(A,y+.3)-.6)*np.sin(np.radians(A)),1),round(cz+(rad(A,y+.3)-.6)*np.cos(np.radians(A)),1)],leave=[round(cx+(rad(B,y+.3)-.6)*np.sin(np.radians(B)),1),round(cz+(rad(B,y+.3)-.6)*np.cos(np.radians(B)),1)]))
    f=[round(cx+(foot_r+2)*np.sin(np.radians(th0)),1),round(cz+(foot_r+2)*np.cos(np.radians(th0)),1)]
    m=near&(H>top-1.2)&(EL<.95); print(nm,round(top,1),int(m.sum())) if m.sum()<9 else 0; m=m if m.any() else near&(H>=H[near].max()-.6); tx,tz=float(X[m].mean()),float(Z[m].mean()); i_=int(np.argmin(np.hypot(X[m]-tx,Z[m]-tz))); tx,tz=float(X[m][i_]),float(Z[m][i_]); c_=np.hypot(X-tx,Z-tz)<1.9; H[c_]=np.clip(H[c_],top-.45,top-.1); out[nm]=dict(foot=f,foot_y=round(fy,1),legs=legs,top=[round(tx,1),round(top,1),round(tz,1)],leg_m=round(gp,1))
# 棚道が岩の角を抜ける所を、人の背だけ削る
from land import G1,G2,G3,G4
for G in(G1,G2,G3,G4):
    G=np.array(G)
    for a_,b_ in zip(G,G[1:]):
        l=np.hypot(*(b_-a_)[:2]); u=(b_-a_)[:2]/l; tt=np.clip(((X-a_[0])*u[0]+(Z-a_[1])*u[1])/l,0,1); dd=np.hypot(X-a_[0]-tt*l*u[0],Z-a_[1]-tt*l*u[1]); y=a_[2]+(b_[2]-a_[2])*tt; m=(dd<1.25)&(H>y+.05); H[m]=(y-.12)[m]; K[m]=6
# 賭け：満タン（約20m）でぎりぎりの丈 19.6m に、小さい棚を一つ。元の筋の棚を一つ飛ばせる
for t in ALL:
    nm,cx,cz,rx,rz=t[:5]; g=RT[nm][2]; o=out[nm]; R=np.hypot(X-cx,Z-cz); a=np.radians(g); a0=t[5]; r=np.arange(0,min(max(rx,rz)*1.9,1.75/np.hypot((np.sin(a)*np.cos(a0)+np.cos(a)*np.sin(a0))/rx,(-np.sin(a)*np.sin(a0)+np.cos(a)*np.cos(a0))/rz)+3),.25); h=mc(H,[(cz+r*np.cos(a)-830)/D,(cx+r*np.sin(a)+1760)/D],order=1); top=o['top'][1]; k=np.nonzero(h>=min(top*.6,16))[0]
    if not len(k): continue
    gy=max(float(h[min(k[-1]+10,len(h)-1)]),-.4); y=gy+19.6
    if y>top-3: o['gamble']=dict(kind='言葉だけ',foot_y=round(gy,1)); continue
    rr=float(r[np.nonzero(h>=y)[0][-1]]); u=(X-cx)*np.sin(a)+(Z-cz)*np.cos(a); v=(X-cx)*np.cos(a)-(Z-cz)*np.sin(a); m=(np.abs(v)<1.1)&(u>rr-1.7)&(u<rr+.6)&(np.hypot(((X-cx)*np.cos(a0)+(Z-cz)*np.sin(a0))/rx,(-(X-cx)*np.sin(a0)+(Z-cz)*np.cos(a0))/rz)<1.6); ch=(np.abs(v)<1.25+.18*OU.nC)&(u>=rr+.5)&(H>gy+.4)&(u<rr+14)&(np.hypot(((X-cx)*np.cos(a0)+(Z-cz)*np.sin(a0))/rx,(-(X-cx)*np.sin(a0)+(Z-cz)*np.cos(a0))/rz)<1.6); H[ch]=gy+.35*np.clip(2.5-(u[ch]-rr),0,2.5); K[ch]=6   # 賭けの面は、途中に休む所の無い縦の溝
    H[m]=y; K[m]=6; p=[round(cx+(rr-.6)*np.sin(a),1),round(cz+(rr-.6)*np.cos(a),1)]; o['gamble']=dict(kind='棚',at=p,y=round(y,1),foot_y=round(gy,1),climb=19.6,foot=[round(cx+(rr+2.6)*np.sin(a),1),round(cz+(rr+2.6)*np.cos(a),1)],to_next=round(min([q-y for q in [l['y'] for l in o['legs']]+[top] if q>y+.5]),1))
for nm,o in out.items():
    ys=[o['foot_y']]+[l['y'] for l in o['legs']]+[o['top'][1]]; o['max_leg']=round(max(np.diff(ys)),1)
# 頂から見える、次に行きたい所：地形の上を光線で確かめる
TG={'根守の大樹の冠':(-1551,48,1038),'墓の棚の灯':(-1463,13,1006),'会い潮の大鐘':(-1438,2,1106),'田の頭の分け石':(-1555,14,880),'三日月の淵':(-1590,3,1070),'村の屋根':(-1449,11,1100),'吊り橋':(-1419,24,993),'鐘の丘':(-1602,18,884),'東の葦原の番屋':(-1360,7,1062),'割れ目の口':(-1424,8,1140),'南の捨て田':(-1640,12,1240),'湧き淵':(-1541,1,990),'馬の水場':(-1652,6,1048),'束ね場':(-1420,10,1066),'干し場':(-1408,10,1092)}
for t in ALL: 
    if t[6]>=35: TG[t[0]+'の頂']=(out[t[0]]['top'][0],out[t[0]]['top'][1]+1,out[t[0]]['top'][2])
def see(e,p):
    d=np.hypot(p[0]-e[0],p[2]-e[2]); s=np.linspace(0,1,max(8,int(d/.8)))[2:-4]; x_,z_=e[0]+(p[0]-e[0])*s,e[2]+(p[2]-e[2])*s; y=e[1]+(p[1]-e[1])*s; g=mc(H,[(z_-830)/D,(x_+1760)/D],order=1); return bool((g<y+.05).all()) and d>25
for nm,o in out.items():
    rim=[]; 
    for a in np.arange(0,2*np.pi,.4):   # 頂の縁を歩いて見る
        for r in(0,2,4,6,9): 
            ex,ez=o['top'][0]+r*np.sin(a),o['top'][2]+r*np.cos(a); y=at(H,ex,ez)
            if y>o['top'][1]-3: rim.append((ex,y+1.6,ez))
    o['sees']=[k for k,p in TG.items() if k!=nm+'の頂' and any(see(e,p) for e in rim)]
from towers import T as TT
for nm,o in out.items(): w=TT[nm]; o.update(shelf_finds=[q[1] for q in w[0]],top_find=w[1][1],goals=list(w[2]),goals_seen=[bool(g in o['sees']) for g in w[2]],gamble_story=w[3],foe=w[4]); print('  ' if all(o['goals_seen']) else '★見えない',nm,[g for g,s_ in zip(w[2],o['goals_seen']) if not s_])
json.dump(out,open('climb.json','w'),ensure_ascii=False,indent=1); np.savez_compressed('full.npz',H=H.astype('f4'),K=K,wet=q['wet'])
for nm,o in out.items(): print(nm,'足もと',o['foot'],o['foot_y'],'棚',[l['y'] for l in o['legs']],'頂',o['top'][1],'一登り最大',o['max_leg'],'賭け',o.get('gamble'),'見える',len(o['sees']),o['sees'][:12])
