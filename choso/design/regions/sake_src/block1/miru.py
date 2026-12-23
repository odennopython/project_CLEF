"""20秒ごとに、遠く・中ほど・足もとの何が見えているか。道に沿って進み、土地と箱（頂の高さ）で遮りを測る。 miru.py → miru.json と docs の表"""
import json,math,numpy as np,land as L,boxes as B
from scipy.ndimage import map_coordinates
OX,OZ,N=-1500,-1260,880; gx,gz=OX+np.arange(N),OZ+np.arange(840); GX,GZ=np.meshgrid(gx,gz); G=map_coordinates(L.WIDE,[(GZ-L.AZ)/2,(GX-L.AX)/2],order=1); a,b=slice(L.Z0-OZ+1,L.Z1-OZ),slice(L.X0-OX+1,L.X1-OX); G[a,b]=L.h[2:-2:2,2:-2:2]; T=B.raster(G,OX,OZ); FAR=np.load('/home/user/project_CLEF/choso/build/world.npz')['h']
at=lambda A,x,z:map_coordinates(A,[np.atleast_1d(z)-OZ,np.atleast_1d(x)-OX],order=1,mode='nearest')
def los(p,e):
    d=math.hypot(p[0]-e[0],p[2]-e[2]); u=np.linspace(0,1,max(4,int(d/1.2)))[1:-1]; xs=e[0]+(p[0]-e[0])*u; zs=e[2]+(p[2]-e[2])*u; ins=(xs>OX)&(xs<OX+N-1)&(zs>OZ)&(zs<OZ+839); q=np.where(ins,at(T,xs,zs),map_coordinates(FAR,[(zs+2560)/2,(xs+2560)/2],order=1)); r=e[1]+(p[1]-e[1])*u; k=(u*d>1.6)&(u*d<d-6); return not (q[k]>r[k]).any()
H=lambda x,z,u:(x,float(at(G,x,z)[0])+u,z)
OBJ=[('迎え灯',(-1127,76,-724.6)),('霜の嶺',(-816,505,-1844)),('宙の船',(-1016,14,-842)),('宙の船の二叉の腕',(-1000,34,-834)),('底の大船',(-975,-36,-958)),('尾根の鐘',(-1175,16,-995)),('大巻きの腕',(-1040,106,-732)),('足場の街',(-1066,66,-738)),('東の柱の頂',(-930,46,-820)),('西の柱の頂',(-1097,41,-828)),('頭の家',(-1036,24,-800)),('子ども宿',(-1067,13,-823)),('二の巻きの籠',(-1002,28,-805)),('札場',(-1122,7,-912)),('揚げ坂の台船',(-990,-12,-868)),('風の干し場',(-975,84,-692)),('墓の上の岩',(-1190,58,-812)),('窪の池',(-1180,-13,-940)),('荷場の納屋',(-1080,29,-797)),('岩頭',(-1070,112,-706))]+[('休み棚：'+n,(x,y+1,z)) for n,x,z,y in L.NICHES]+[(h['who'],(h['x'],h['y']+1.4,h['z'])) for h in json.load(open('hito.json'))['hito']]
NEAR=[('灯',(x,y,z)) for x,y,z,_ in B.LIGHTS]+[('溝の水',H((p[0]+q[0])/2,(p[1]+q[1])/2,.1)) for P in list(L.DITCH.values())+L.OUTLET for p,q in zip(P,P[1:])]+[('踊り場の手鐘',(a+1,y+1.8,b+.6)) for a,b,y in L.LAND]+[('巻き荷・選り荷',(float(p[0]),float(p[1]),float(p[2]))) for p in (B.SP(30,4,B.YK(30)+8),B.SP(14,0,B.YK(14)+6))]
sc=L.SCAF; leg=lambda P:[(p[0],p[1],p[2] if len(p)>2 else None) for p in P]
P1=[(-1373,-505,None),(-1300,-560,None),(-1240,-594,None),(-1185,-636,None),(-1171,-660,None),(-1162,-684,None)]+[(p[0],p[1],None) for p in L.RIMR+L.CLEFT[1:]+L.LOOK[1:]]+[(-1057.5,-724.4,None)]+sc['四の足場'][::-1]+[(-1055,-731.2,None),(-1060,-730.9,None),(-1064,-730.9,None)]+sc['三の足場'][::-1]+[(-1072,-735.8,None),(-1080,-734.4,None)]+sc['二の足場'][::-1]+[(-1080,-740.6,None),(-1074,-741,None)]+sc['一の足場'][::-1]+[(-1066,-756,None),(-1056,-768,None),(-1056.5,-775,None)]+leg(L.STAIR['上坂'])+leg(L.STAIR['一二の段'])+[(-1066,-801.5,None)]+leg(L.STAIR['二三の段'])+[(x,z,None) for x,z in L.WAYS['三の段の道'][1:7]]+[(-1008,-816,3.85)]+[(p[0],p[1],p[2]) for p in sc['船の中']+sc['船尾の梯子'][1:]]+leg(L.STAIR['潮の段'])+leg(L.STAIR['潮の段下'])+[(x,z,None) for x,z in L.WAYS['底の道'][1:]]+[(-1000,-975,None),(-984,-990,None)]
P2=[(-1185,-636,None),(-1171,-660,None)]+[(x,z,None) for x,z,_ in L.R6[1:15]]+[(-1126,-903,None)]+leg(L.STAIR['降り段'])+[(-1090,-863,None),(-1076,-862,None),(-1064,-864,None),(-1056.5,-868,None),(-1046,-868,None)]
def walk(P,st=1.5):
    o=[];t=0
    for p,q in zip(P,P[1:]):
        d=math.hypot(q[0]-p[0],q[1]-p[1]); m=max(1,int(d/st)); 
        for i in range(m): x,z=p[0]+(q[0]-p[0])*i/m,p[1]+(q[1]-p[1])*i/m; y=(p[2]+(q[2]-p[2])*i/m) if p[2] is not None and q[2] is not None else float(at(G,x,z)[0]); o.append([x,y,z,t]); t+=d/m/(3.2 if o and len(o)>1 and abs(o[-1][1]-o[-2][1])/st>.28 else 4.25)
    o=np.array(o); k=np.ones(5)/5; X=np.convolve(np.pad(o[:,0],2,'edge'),k,'valid'); Z=np.convolve(np.pad(o[:,2],2,'edge'),k,'valid'); return o,np.arctan2(np.gradient(X),np.gradient(Z))
def sky(o,yaw,i):   # 空の割合（土地と箱の頂だけ。横90度・上下60度）
    x,y,z=o[i,:3]; y+=1.65; n=0; tot=0; R=np.r_[np.arange(1,30,.8),np.arange(30,400,5.)]
    for u in np.linspace(-1.05,1.05,25):
        a=yaw[i]-math.atan(u); xs=x+R*math.sin(a); zs=z+R*math.cos(a); e=np.max(np.arctan2(at(T,xs,zs)-y,R*math.cos(math.atan(u)))); n+=np.clip((.577-math.tan(min(max(e,-.52),.52)))/1.154,0,1); tot+=1
    return n/tot
if __name__=='__main__':
    R={}
    for nm,P in(('上の道',P1),('下の道',P2)):
        o,yaw=walk(P); rows=[]; S=[sky(o,yaw,i) for i in range(len(o))]; run=None; low=[]
        for i in range(len(o)+1):
            if i<len(o) and S[i]<=.15: run=o[i,3] if run is None else run
            elif run is not None: low.append((round(run),round(o[min(i,len(o)-1),3]),round(o[min(i,len(o)-1),3]-run,1))); run=None
        print(nm,'全体',round(o[-1,3]),'秒','空15%以下',[q for q in low if q[2]>4])
        for t in np.arange(0,o[-1,3],20):
            f={'遠':{}, '中':{}, '近':{}}
            for i in np.nonzero((o[:,3]>=t)&(o[:,3]<t+20))[0][::2]:
                e=(o[i,0],o[i,1]+1.65,o[i,2])
                for n,p in OBJ+NEAR:
                    d=math.dist(p,e); da=abs((math.atan2(p[0]-e[0],p[2]-e[2])-yaw[i]+math.pi)%(2*math.pi)-math.pi); el=abs(math.atan2(p[1]-e[1],math.hypot(p[0]-e[0],p[2]-e[2])))
                    if da>.95 or el>.62 or (n,p) in NEAR and d>30: continue
                    k='近' if d<30 else '中' if d<130 else '遠'
                    if n not in f[k] and los(p,e): f[k][n]=round(d)
            i=int(np.argmin(abs(o[:,3]-t))); rows.append(dict(t=int(t),x=round(o[i,0]),z=round(o[i,2]),y=round(o[i,1]),sky=round(float(np.mean([S[j] for j in np.nonzero((o[:,3]>=t)&(o[:,3]<t+20))[0]])),2),**{k:sorted(v,key=v.get)[:5] for k,v in f.items()})); r=rows[-1]; print(r['t'],(r['x'],r['z'],r['y']),r['sky'],'遠',r['遠'],'中',r['中'],'近',r['近'])
        R[nm]=dict(rows=rows,low=low,total=round(float(o[-1,3])))
    json.dump(R,open('miru.json','w'),ensure_ascii=False,indent=0)
