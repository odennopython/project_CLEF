"""塩の立像：逃げる形のまま白く固まった人。風に煽られた外套と頭布ごと塩になり、胸の割れ目から元の骨が見える。"""
from sew import *
OVER=1
import mats as _m
from mats import common,mix,sm,f3,lum,tri
def _shio(p):
    """塩をかぶった人：左の肩から上へ白く積もり、右の腰から下は濡れた暗い布のまま。境は一本。白黒の細かい斑にすると、ぶち犬の着ぐるみに見えた"""
    common(p); g_=1+.07*p.fin+.05*p.gr; th=sm(-.22,.30,.95*(p.p[:,1]-1.16)+1.1*p.p[:,0]+.16*p.n[:,1]+.05*p.str+.05*p.fin); nu=f3(.088,.082,.078)*g_[:,None]; si=f3(.50,.485,.46)*g_[:,None]; col=mix(nu,si,th); sp=sm(.22,.44,p.c2)*(.25+.75*th); col=mix(col,f3(.62,.61,.58),sp*.4); col=mix(col,f3(.12,.108,.096),p.cav*.45); return col,np.clip(.48+.28*th+.08*p.gr-.20*sp,.2,.95),0*p.mid,.00035*p.gr+.00030*p.fin*th,1-.45*p.cav
_m.MAT['salt']=_shio
def body():
    b=starve(rigged({},lv=2,grip=(.016,.016)),.35); v=b['v']; h=region(b,'head'); J=b['J']['head']; r=v-J; s=smooth(v,b['q'],9); f=h*ss(.02,.07,r[:,2]); v+= (s-v)*(f*.80)[:,None]; return b   # 目鼻は溶けて、起伏だけが残る
def crust(seed,k=1.):
    """塩の肌：縦に流れた溶け筋、角の立った粒、欠けた段"""
    return lambda X:.0045*k*fbm(X,11,4,seed)+.0030*k*np.maximum(0,noise(X*V(1,.22,1),34,seed+1))-.0050*k*ss(.045,.0,np.abs(noise(X,7.,seed+2)))+.0016*k*np.sign(noise(X,70,seed+3))
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); arm=lambda G:G[:,[B_(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1); H0=V(.030,1.335)
    n=nz(smooth(normals(b['v'],b['q']),b['q'],3)); b['v']=b['v']+n*(.004+crust(11)(b['v']))[:,None]; b.pop('_lap',None); hole=lambda v:((v[:,0]-H0[0])/.082)**2+((v[:,1]-H0[1])/.100)**2+.35*noise(v,22,5)
    skinpart(K,b,'salt_skin',lambda v,G:(hn(G,'hand','fore')>.25)|(v[:,1]>1.45)&(np.abs(v[:,0])<.15)|(v[:,1]<.20),4200,mat='salt')
    shellpart(K,b,'coat','salt',lambda v,G:(v[:,1]>.99)&(v[:,1]<1.55)&(hn(G,'hand')<.4)&((hole(v)>1.)|(v[:,2]<0)),lambda v:.014+.006*ss(1.35,1.1,v[:,1]),3300,.016,8,sm_=90,hem=0,disp=crust(21,.9))
    shellpart(K,b,'hose','salt',lambda v,G:(v[:,1]<1.03)&(v[:,1]>.13)&(arm(G)<.2),lambda v:.012+.008*ss(.75,.35,v[:,1]),2600,.012,12,f=26.,hem=0,disp=crust(25,.8)); T=over(b); tt=T['tor']
    # 胸の割れ目：奥の闇と、塩に透ける元の肋
    z0=tubes(b)['tor'].P(ty(np.array(H0[1])),np.array(.05),0.)[2]; v,q=dome(V(H0[0],H0[1],z0-.075),V(0,0,-1),.115,.05,seg=20,rings=6); K.add('kage','dark',v,q,v[:,:2][q],v,q,{'chest':1.},dens=.3)
    for i in range(5):
        for s in(1,-1): y=H0[1]+.078-.038*i; a=np.linspace(.08,1.35,9); R=.108+.006*i; p=np.stack([s*np.sin(a)*R*1.05+.0,y-.030*a+.006*np.cos(a*3),np.cos(a)*R*.95+z0-.125],1); tube(K,f'rib{i}{s}','bone',p,lambda u:.0098*(1-.25*u),{'chest':1.},nl=7,nc=6,hc=14,asp=.62,disp=lambda s_,f,u,i=i:.0010*np.sin(s_*90+i)+.0006*np.sin(f*4+s_*300))
    tube(K,'mune','bone',np.array([[.0,H0[1]+.10,z0-.022],[.002,H0[1]+.02,z0-.014],[.0,H0[1]-.075,z0-.022]]),lambda u:.016*(1-.3*u),{'chest':1.},nl=5,nc=6,hc=14,asp=.5)
    # 塩の棘：向かい風に育った霧氷のように、肩・頭・腕から後ろへ伸びる
    r=np.random.default_rng(8); nn=nz(smooth(normals(b['v'],b['q']),b['q'],4)); G=gw(b); ok=lambda m,k,L,w:[(i,L,w) for i in r.choice(np.nonzero(m&(nn[:,2]<.35))[0],k,replace=False)]; v=b['v']; y=v[:,1]; ax=np.abs(v[:,0])
    S=ok((y>1.68)&(ax<.11)&(nn[:,1]>-.1),9,.15,.017)+ok((y>1.40)&(ax>.08)&(ax<.24)&(nn[:,1]>.1),15,.19,.021)+ok((G[:,B_('armL')]+G[:,B_('armR')]>.6)&(nn[:,2]<-.1),8,.12,.015)+ok((G[:,B_('foreL')]+G[:,B_('foreR')]>.6)&(nn[:,2]<-.1),8,.10,.013)+ok((y>1.1)&(y<1.4)&(nn[:,2]<-.5)&(ax<.16),7,.10,.015)
    for j,(i,L,wd) in enumerate(S):
        L=L*r.uniform(.55,1.75); d=nz(V(r.normal(0,.13),.20+r.normal(0,.12),-1.)+nn[i]*.45); t=np.linspace(0,1,4)[:,None]; e=r.normal(0,.10,3)*L; P=v[i]-nn[i]*.006+d*L*t+e*t*t; tube(K,f'toge{j}','salt',P,lambda s_,wd=wd:wd*np.clip(1-s_/max(s_.max(),1e-6)*.93,.05,1),{BONES[int(G[i].argmax())]:1.},nl=4,nc=5,hc=8,hl=24,asp=.7)
    # 左の肩と頭の片側に噛んだ、大きな岩塩の塊
    W9={}; 
    for (x,yy,z,n_,sz) in ((.17,1.50,-.02,9,(.055,.120)),(.10,1.56,-.06,5,(.045,.085)),(.27,1.36,-.03,6,(.045,.090)),(.075,1.74,.01,6,(.035,.070)),(.13,1.38,.10,5,(.035,.070))):
        k=np.argsort(np.linalg.norm(v-V(x,yy,z),axis=1))[:260]; c=r.choice(k,n_,replace=False)
        for i in c: W9.setdefault((BONES[int(G[i].argmax())],sz),[]).append((v[i]+nn[i]*.012,nn[i]))
    for m,((bn,sz),s_) in enumerate(W9.items()): halite(K,f'katamari{m}',s_,{bn:1.},seed=40+m,size=sz,up=.25)
    return K,T
def hn(G,*k): return G[:,[B_(x+s) for x in k for s in 'LR']].sum(1)
def c_tail(K,b,T):
    """煽られたまま固まった外套の裾：後ろへ流れ、縁が欠ける"""
    nu,nv=70,34; u=np.linspace(0,1,nu); a=(48+264*u)*D2; G=np.zeros((nv,nu,3)); tt=T['tor']
    for j,t in enumerate(np.linspace(0,1,nv)):
        ed=1+.10*np.sin(u*19)+.08*np.sin(u*47+1)+.05*np.sin(u*101); y=1.06-.52*t*ed; p=tt.P(ty(np.full(nu,1.06)),a,.004); d=nz((p-V(0,1.06,0))*V(1,0,1)); bk=np.maximum(0,-np.cos(a)); w=.040*t*np.sin(a*8+t*3); p=p+d*(.05*t+w)[:,None]; p[:,1]=y+.16*bk*t**1.6; p[:,2]-=.42*bk**.7*t**1.35+.05*bk*np.sin(t*7+a*2)*t; G[j]=p
    sheet(K,'tail','salt',None,31,13,skirt_w,G=G,roll=dict(u0=.004,u1=.004,v1=.005),rims=ALL,t=.013,lip=.03,disp=lambda u,v,S,T_,X:crust(31,.9)(X))
def c_scarf(K,b,T):
    """頭布：額から後ろへ、首の後ろへ垂れて固まった（長く横へ伸ばすと、ちょんまげに見えた）"""
    h0=b['J']['head']
    nu,nv=48,40; u=np.linspace(0,1,nu); G=np.zeros((nv,nu,3))
    for j,t in enumerate(np.linspace(0,1,nv)):
        x=(u*2-1); w=.125*(1-.35*t); a=x*1.9; r=.112+.0*t; hd=np.stack([np.sin(a)*r,.085+.075*np.cos(x*1.5)-.20*np.abs(x)**3,.075-np.cos(a)*0+np.cos(a)*.055-.055],1); fl=np.stack([x*w*(1-.3*t),.060+.05*np.cos(x*1.5)-.20*ss(.30,1,t)*(1+.20*np.sin(x*7+1))-.05*np.abs(x),np.full(nu,-.085-.17*ss(.30,1,t)*(1+.16*np.sin(x*9)+.10*np.sin(x*23)))],1); k=ss(.12,.42,t); cap=np.stack([np.sin(a)*.118*(1-.1*t),.150-.10*np.abs(x)**2-.06*t,.06-.20*ss(0,.42,t)+np.cos(a)*.03],1); G[j]=h0+cap*(1-k)+fl*k
    sheet(K,'nuno','salt',None,21,17,{'head':1.},G=G,roll=dict(u0=.003,u1=.003,v1=.004),rims=ALL,t=.010,lip=.03,disp=lambda u,v,S,T_,X:crust(41,.7)(X))
def dress(K,b,T):
    d={x['name']:x for x in K.p}; r=np.random.default_rng(5); v=b['_out']; n=nz(smooth(normals(v,b['q']),b['q'],4)); G=gw(b); up=n[:,1]+.35*np.sin(v[:,0]*31+v[:,1]*17); k=np.nonzero((v[:,1]>1.0)&(up>.35)&(hn(G,'hand')<.2)&~((v[:,1]>1.56)&(v[:,2]>.03)&(v[:,1]<1.70)))[0]; pick=[]
    cen=r.choice(k,9,replace=False)
    for c in cen:
        q=np.nonzero(np.linalg.norm(v-v[c],axis=1)<.060)[0]
        for i in r.choice(q,min(14,len(q)),replace=False):
            if all(np.linalg.norm(v[i]-v[j])>.0085 for j in pick): pick.append(i)
    by={}
    for i in pick: by.setdefault(BONES[int(G[i].argmax())],[]).append((v[i],n[i]))
    for m,(bn,s) in enumerate(by.items()): halite(K,f'hal{m}',s,{bn:1.},seed=m,size=(.007,.022),up=.3)
CFG=dict(water=.30,wet=.2,salt=.9,saltk=1.)
V_=[([((0,.95,-.05),32,4,3.8),((0,.95,-.05),150,6,3.8)],dict(W=360,HH=520)),([((0,1.62,.02),25,2,1.0),((.05,1.30,.1),10,4,.62)],dict(W=440,HH=440))]
if __name__=='__main__': stage('saltstatue',body,build,[c_tail,c_scarf],dress,V_)
