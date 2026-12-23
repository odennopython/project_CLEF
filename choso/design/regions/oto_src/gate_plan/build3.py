"""段5：王都の入口の箱を、本番の世界に入れる形へ書き出す
python build3.py 置き場   → 置き場/game/assets/kit・design/kit.json へ og_* の部品を足し、design/fine/oto_gate.npz と、oto.json の拠点 oto_gate を書く"""
import sys,re
ROOT=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/678062605581/scratchpad/oto/gr'
from works import *
P_('水担ぎ・兄').update(fl=2,rf='平'); P_('水担ぎ・弟').update(fl=3,rf='平')
GAP+=[(-74.2,603.8,.9),(-65,604,.9),(-56.2,604.2,.9),(-44.6,604.5,.9),(-90.6,655.9,1.),(-143.3,599.2,.9)]
GAP+=[(-98.2,646.3,.9)]
order=json.load(open(ROOT+'/design/kit.json')); MO=list(order['materials']); NEW={'og_plaster':dict(tex='stone',scale=.32,bump=.75,tint=[1.42,1.30,1.08],note='王都の漆喰。塩で白茶ける'),'og_brick':dict(tex='masonry',scale=.42,bump=1.1,tint=[1.22,.86,.68],note='王都の焼き煉瓦')}
for k in NEW: MO.append(k) if k not in MO else None
mods=[gate(),seat(),terrace(),street(),paths(),aqueduct()]+talls3()
B={}
for p in P:
    c=np.mean(p['poly'],0); k=(int((c[0]+150)//38),int((c[1]-540)//38)); S=B.setdefault(k,Solid(f'og_ie_{k[0]}{k[1]}',(-150+38*k[0]+19,0,540+38*k[1]+19),'王都の入口の町並み（'+'・'.join([])+'）')); S.o[1]=min(S.o[1],p['y']) if S.o[1] else p['y']; house(S,p)
mods+=list(B.values())
json.dump([[s.name,list(map(float,s.o)),s.desc] for s in mods],open(OUT+'/mods.json','w'),ensure_ascii=False)
# ---- 部品の書き出し
A=ROOT+'/game/assets'; K=json.load(open(A+'/kit.json')); K={k:v for k,v in K.items() if not k.startswith('og_')}; M={k:v for k,v in order['modules'].items() if not k.startswith('og_')}; blob=bytearray(); tot=0
if '--dry' in sys.argv:
    for s in mods: print(s.name,sum(b[4] for b in s.P.values()),'頂点',sum(len(b[3]) for b in s.P.values()),'三角',len(s.col),'当',len(s.plat),'床')
    sys.exit()
FB={}
def putk(name,o,desc,Pp,Nn,U,I,g,col,plat,extra=None):
    global tot
    n8=np.c_[np.round(Nn*127),np.full(len(Nn),127)].astype('i1'); b=Pp.tobytes()+n8.tobytes()+np.round(np.clip(U,0,8)/8*65535).astype('<u2').tobytes()+I.astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); f=f'kit/{name}.bin'; FB[f]=b
    e=dict(f=f,mat=g[0][0],v=len(Pp),i=len(I),o=0,r=round(float(np.linalg.norm(Pp,axis=1).max()),2),uv=1); 
    if len(g)>1: e['g']=g
    K[name]=e; lo,hi=Pp.min(0),Pp.max(0); sz=[round(float(v),1) for v in hi-lo]; M[name]=dict(size=sz,origin='区画の決めた点。回さず s=1 で置く',material=g[0][0],tris=len(I)//3,desc=desc,col=col,plat=plat,built=True,file=f,materials=[q[0] for q in g],bbox=sz,ready=False); tot+=len(I)//3
places=[]
for s in mods:
    Pp,Nn,U,I,g=s.data(MO); col,plat=s.meta()
    if len(Pp)<65000: putk(s.name,s.o,s.desc,Pp,Nn,U,I,g,col,plat); places.append((s.name,s.o)); print(s.name,len(Pp),len(I)//3,len(col),len(plat)); continue
    # 頂点が多い物は材の組をまたいで三角を分ける
    k=int(np.ceil(len(Pp)/60000)); mt=np.concatenate([[i]*(q[2]//3) for i,q in enumerate(g)]); T=I.reshape(-1,3); xx=Pp[T[:,0],0]; cut=np.quantile(xx,np.linspace(0,1,k+1)); cut[-1]+=1
    for j in range(k):
        m=(xx>=cut[j])&(xx<cut[j+1]); t=T[m]; u,iv=np.unique(t,return_inverse=True); iv=iv.reshape(-1,3); gg=[];st=0
        for i,q in enumerate(g):
            c=int((mt[m]==i).sum())*3
            if c: gg.append([q[0],st,c]); st+=c
        nm=f'{s.name}{"abc"[j]}'; putk(nm,s.o,s.desc,Pp[u],Nn[u],U[u],iv.ravel(),gg,col if j==0 else [],plat if j==0 else []); places.append((nm,s.o)); print(nm,len(u),len(t))
for f,b in FB.items(): open(f'{A}/{f}','wb').write(b)
for f in os.listdir(A+'/kit'):
    if f.startswith('og_') and 'kit/'+f not in FB: os.remove(f'{A}/kit/{f}')
json.dump(K,open(A+'/kit.json','w')); order['modules']=M; order['materials'].update(NEW); json.dump(order,open(ROOT+'/design/kit.json','w'),ensure_ascii=False); print('部品',len(places),'三角',tot,'材',len(order['materials']))
# ---- 細かい地面 0.5m
st=.5; nx=nz=int(150/st)+1; gx=X0+np.arange(nx)*st; gz=Z0+np.arange(nz)*st; HH=H.copy()
for i,p in enumerate(P):   # 岩倉は岩の中。掘り下げない
    if p['row']=='岩倉': m=own==i; HH[m]=np.maximum(BASEH[m],p['y']) if 'BASEH' in globals() else HH[m]
ix=np.clip(((gx-X0)/G).astype(int),0,N-1); iz=np.clip(((gz-Z0)/G).astype(int),0,N-1); h=HH[np.ix_(iz,ix)].astype('f4')
kd=np.full((N,N),9,np.uint8); kd[ZZ<665]=2; kd[own>=0]=4; k_={'通り':10,'路地':10,'段':10}
kd[RD|XD]=10; b=np.zeros((N,N),bool)
for n_,q in GARD: kd[mask(q)&(own<0)&~RD]=8
gy,gx_=np.gradient(HH,G); steep=np.hypot(gx_,gy)>1.6; kd[steep]=5; nat=steep&((dw<16)&(XX<-60)&(ZZ<604)|(de<10)&(XX>-52)&(ZZ<575)); kd[nat]=6; kd[CM]=3; kd[(ZZ>=672)&~RD&~steep]=2
wet=np.zeros((N,N),np.uint8); wet[CM]=235
for _,_,q,tide in WAT:
    dd,_,_=seg_d(XX,ZZ,q); wet=np.maximum(wet,(170*np.clip(1-dd/.9,0,1)).astype(np.uint8))
np.savez_compressed(ROOT+'/design/fine/oto_gate.npz',h=h,x0=X0,z0=Z0,step=st,kind=kd[np.ix_(iz,ix)],wet=wet[np.ix_(iz,ix)]); print('細かい地面',h.shape,float(h.min()),float(h.max()))
# ---- 拠点
sx,sz=-60.,656.; y0=float(h[int((sz-Z0)/st),int((sx-X0)/st)]); J=json.load(open(ROOT+'/design/regions/oto.json')); J['sites']=[s for s in J['sites'] if s['id']!='oto_gate']; out=0; BX=(-149.5,540.5,-.5,689.5); KEEP={'citywall','butt_tower'}
for s in J['sites']:
    b=[b for b in s.get('build',[]) if BX[0]<s['x']+b['x']<BX[2] and BX[1]<s['z']+b['z']<BX[3]]; out+=len(b); s['build']=[q for q in s.get('build',[]) if q not in b]
    for f in s.get('build',[]):
        if f['m']=='belfry': f['s']=1.347
walls=[(-98.2,'citywall'),(-86.3,'citywall'),(-74.3,'citywall'),(-33.8,'citywall'),(-22.,'citywall')]
bl=[dict(m=n,x=round(float(o[0])-sx,3),z=round(float(o[2])-sz,3),y=round(float(o[1])-y0,3),a=0) for n,o in places]+[dict(m=m,x=round(x-sx,2),z=round(667.8-sz,2),y=round(42-y0,2),a=0) for x,m in walls]+[dict(m='butt_tower',x=-104-sx,z=672-sz,y=round(42-y0,2),a=0),dict(m='butt_tower',x=-13.4-sx,z=671.5-sz,y=round(42-y0,2),a=0)]
L_=lambda x,z,y,r=9,c=None: dict(x=round(x-sx,2),z=round(z-sz,2),y=round(y-gh(x,z),2),r=r,**({'c':c} if c else {}))
site=dict(id='oto_gate',name='王都の入口',kind='camp',x=sx,z=sz,r=110,level=3,build=bl,foes=[],items=[],gates=[],mech=[],lights=[L_(-60.2,618,49.2,12),L_(-146,634,86,16),L_(-99.3,664.9,46.4,7),L_(-99.6,628.6,64.6,8),L_(-60.6,611.5,46.6,8),L_(-49.1,668.8,60.5,6),L_(-55.5,670.9,44.6,5)],life=[dict(k='flow',pts=[[round(x-sx,2),round(z-sz,2)] for x,z in reversed(CANAL)],w=1.7,deep=.4)],spaces=[],ground=[])
J['sites'].append(site); json.dump(J,open(ROOT+'/design/regions/oto.json','w'),ensure_ascii=False); print('外した旧い部品',out,'置いた物',len(bl),'y0',y0)
