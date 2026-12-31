"""石負い：船の重りの石を運んだ者。背負子に積んだ石の下で首が前へ落ち、頭は、目の切れ込みだけの鉄の兜で覆われている。"""
from sew import *
from diver import surfpts, nearw, skin_parts
ST=dict(pad=.012,roll=.003,etch=[],lames=3,seed=901)
from scipy.interpolate import PchipInterpolator
def body():
    b=rigged(dict(neck=(0,1.535,.075),head=(0,1.590,.145),clavL=(.070,1.500,.010),armL=(.290,1.480,.005),foreL=(.500,1.130,.0),handL=(.640,.795,.040),thighL=(.125,.952,.004),shinL=(.150,.512,.012),footL=(.160,.09,-.016),toeL=(.174,.026,.112)),lv=2,grip=(.026,.026))
    A=dict(chest=.060,clavL=.052,clavR=.052,spine=.075,hips=.050,neck=.034,armL=.036,armR=.036,foreL=.026,foreR=.026,thighL=.040,thighR=.040,shinL=.024,shinR=.024,handL=.012,handR=.012,footL=.014,footR=.014,toeL=.010,toeR=.010); 
    for n in 'LR':
        for f in FN+('thumb',):
            for i in range(3): A[f'{f}{i}{n}']=.0075
    b=bulk(b,lambda n:A.get(n,0)); v=b['v']; W=region(b,'chest','clavL','clavR','neck'); y=v[:,1]; hump=np.exp(-((v[:,0]/.24)**2+((y-1.50)/.16)**2))*ss(.04,-.10,v[:,2]); belly=np.exp(-((v[:,0]/.19)**2+((y-1.10)/.13)**2))*ss(-.02,.08,v[:,2]); n=vnorm(v,flesh.tris(b['q'])); v=v+n*(.085*hump+.055*belly)[:,None]; L_=lap(len(v),b['q']); m=np.clip(region(b,'chest','neck','clavL','clavR','spine')*1.2,0,1)[:,None]
    for _ in range(34): v=v+(L_@v-v)*.6*m
    b['v']=v; return b
def load_(K,b):
    """背負子（丸太の枠）と、縄で締めた重り石"""
    c=V(0,1.62,-.42); w={'chest':1.}; up=nz(V(0,1,-.10)); bk=nz(np.cross(V(1,0,0),up)); I_=[]
    for s in(-1,1): tube(K,f'rail{s}','wood',np.stack([c+V(s*.235,0,.055)-up*.52,c+V(s*.225,0,.05),c+V(s*.200,0,.05)+up*.62]),lambda x:.028*(1-.15*x),w,nl=5,nc=8,hc=20,disp=lambda s_,f,u:.0030*noise(np.stack([s_*5,np.cos(f)*1.5,np.sin(f)*1.5],-1),1.4,3)+.0010*np.sin(f*11+s_*20))
    for i,h in enumerate((-.42,-.16,.12,.42)): tube(K,f'rung{i}','wood',np.stack([c+V(-.28,0,.05)+up*h,c+V(0,.008,.052)+up*h,c+V(.28,0,.05)+up*(h+.01)]),.020,w,nl=4,nc=7,hc=16,disp=lambda s_,f,u,i=i:.0022*noise(np.stack([s_*7+i,np.cos(f)*1.5,np.sin(f)*1.5],-1),1.4,5))
    # 石：切り出した四角い重り石。丸い石を積むと、首の束に見えた。角は欠け、縄の溝が付く
    import bpy, pv
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6,radius=1.); o=bpy.context.object; me=o.data; me.calc_loop_triangles(); co=np.array([x.co[:] for x in me.vertices]); tr=np.array([t.vertices[:] for t in me.loop_triangles]); bpy.data.objects.remove(o); q=np.c_[tr,tr[:,2]]
    for i,(x,h,z,rx,ry,rz) in enumerate(((-.115,-.30,-.10,.17,.145,.135),(.135,-.27,-.09,.145,.165,.130),(.01,.00,-.12,.215,.150,.165),(-.135,.27,-.08,.130,.150,.120),(.120,.275,-.10,.150,.135,.140),(.0,.52,-.06,.145,.115,.115))):
        rg=np.random.default_rng(i+3); d=co/np.linalg.norm(co,axis=1,keepdims=True); R=.90/((np.abs(d)**9).sum(1))**(1/9)
        for _ in range(7): n=nz(np.sign(rg.normal(size=3))*rg.uniform(.35,1.,3)); k=rg.uniform(1.02,1.24); a=d@n; R=np.where(a*R>k,k/np.maximum(a,1e-3),R)
        R=R*(1+.05*fbm(d*1.0,1.6,4,i)+.012*fbm(d,9.,3,i+9)); v=d*R[:,None]*V(rx,ry,rz); ce=c+V(x,0,z)+up*h; v=ce+v[:,:1]*V(1,0,0)+v[:,1:2]*up+v[:,2:]*bk*(1 if bk[2]>0 else -1); organic(K,f'stone{i}','stone',v,q,520,w,angle=1.2,dens=1.1); I_.append((ce,max(rx,ry)))
    from mathutils.bvhtree import BVHTree
    vs=[];fs=[];o_=0
    for d_ in K.p:
        if d_['name'].startswith(('stone','rail')): vs+=[tuple(p) for p in d_['lv']]; fs+=[tuple(p[:3]) if p[2]==p[3] else tuple(p) for p in (d_['lq']+o_).tolist()]; o_+=len(d_['lv'])
    bv=BVHTree.FromPolygons(vs,fs)
    for j,(h,tl) in enumerate(((-.30,.10),(-.05,-.16),(.10,.14),(.34,-.10),(.50,.06))):
        P_=[]; cc=c+up*h+V(0,0,-.09)
        for a in np.linspace(0,2*np.pi,48,endpoint=False): d=V(np.cos(a),tl*np.cos(a),np.sin(a)); h_=bv.ray_cast(tuple(cc+d*.7),tuple(-nz(d)),.7); P_.append(np.array(h_[0])+nz(d)*.010 if h_[0] is not None else cc+d*.12)
        P_=gaussian_filter1d(np.array(P_),1.3,axis=0,mode='wrap'); tube(K,f'bind{j}','rope',P_,.0125,w,nl=39,nc=6,closed=True,hl=760,hc=16,disp=lambda s_,f,u:.0027*np.sin(s_/.019*2*np.pi+f*3))
    return c,up
def build(b):
    J=b['J']; K=Kit(J); T=tubes(b); w=nearw(b); H0=J['head']; B=BONES.index; tt=T['tor']
    skin_parts(K,b,lambda v,G:~((v[:,1]>.78)&(v[:,1]<.98)&(np.abs(v[:,0])<.14))&(G[:,B('head')]<.55),5000); c,up=load_(K,b)
    # 縄で背負う：胸を斜めに渡る二本と、胴の一巻き
    from mathutils.bvhtree import BVHTree; G0=merge_w(b['W'],b['names']); noarm=G0[:,[B(x+s) for x in('arm','fore','hand') for s in 'LR']].sum(1)<.45; bv=BVHTree.FromPolygons([tuple(x) for x in b['v']],[tuple(x) if x[2]!=x[3] else tuple(x[:3]) for x in b['q'][noarm[b['q']].all(1)].tolist()])
    # 肩の負い縄：枠の上から肩を越え、脇の下を通って枠の下へ戻る
    for s_ in(1,-1):
        G2=G0; key=[c+V(s_*.205,0,.05)+up*.18]; 
        for (x,y,z) in((.215,1.80,-.18),(.200,1.80,-.02),(.190,1.74,.12),(.185,1.60,.26),(.190,1.45,.32),(.215,1.30,.30),(.250,1.18,.18),(.265,1.12,.0),(.250,1.12,-.18)):
            tgt=V(s_*x*.55,min(y,1.55),0); o=V(s_*x,y,z); d=nz(tgt-o); h_=bv.ray_cast(tuple(o),tuple(d),.8); key.append(np.array(h_[0])-d*.018 if h_[0] is not None else o)
        key.append(c+V(s_*.230,0,.05)-up*.44)
        for k_ in range(2): tube(K,f'load{s_}{k_}','rope',np.array(key)+V(s_*.032*k_,0,0),.0150,{'chest':1.},nl=25,nc=6,hl=620,hc=16,disp=lambda s__,f,u:.0032*np.sin(s__/.022*2*np.pi+f*3))
    # 頭：帆布で包んで縛ると、鼻面が出て猿の顔に、袋にすると処刑の袋に見えた。船の鍋を叩き直した、目の切れ込みだけの鉄の兜に。首に縄は掛けない
    fc=H0+V(0,.080,.022); H9=lambda v:np.interp(v,[0,.05,.14,.30,.50,.68,.82,.93,1],[-.172,-.160,-.128,-.070,.010,.080,.128,.154,.162]); R9=lambda v:PchipInterpolator([0,.05,.14,.30,.50,.68,.82,.93,1],[.164,.152,.131,.129,.134,.127,.098,.056,.002])(v)
    def nabe(u,v):
        a=(u*2-1)*np.pi; hibi=np.exp(-((v-.30)/.018)**2)+np.exp(-((v-.70)/.016)**2); r=R9(v)+.0050*hibi+.0040*np.exp(-(np.sin(a/2)/.06)**2)*ss(.25,.35,v)*ss(.98,.80,v); r=r*(1-.050*np.exp(-(((a-1.25)/.42)**2+((v-.60)/.13)**2))-.035*np.exp(-(((a+2.3)/.5)**2+((v-.45)/.16)**2)))
        return np.stack([fc[0]+np.sin(a)*r*.97,fc[1]+H9(v)-.016*np.clip(np.cos(a),0,1)*ss(.2,.0,v),fc[2]+np.cos(a)*r*1.06-.010*np.sin(v*3)],-1)
    sheet(K,'sack','steel',nabe,32,14,{'head':1.},closed=True,rims=('v0',),roll=dict(v0=.0040),t=.0040,lip=.012,disp=lambda u,v,S,T_,X:.0011*fbm(X,60,3,9),dens=.86)
    # 目の切れ込み：額の下に一本、黒い溝。鋲を帯に打つ
    q9=np.linspace(-.62,.62,13); f9=lambda a,v,o:np.stack([fc[0]+np.sin(a)*(R9(v)*.97+o),fc[1]+H9(v)+0*a,fc[2]+np.cos(a)*(R9(v)*1.06+o)-.010*np.sin(v*3)],-1); tube(K,'hrope0','dark',f9(q9,.545,.0002),lambda s:.0082*np.clip(np.sin(np.pi*s)*3.2,.15,1),{'head':1.},nl=13,nc=5,hc=10,asp=.42)
    for k9,v9 in enumerate((.30,.70)):
        for a9 in np.linspace(-np.pi,np.pi,9)[:-1]+.2: p9=f9(np.array([a9]),v9,.0045)[0]; tube(K,f'byou{k9}{a9:.1f}','steel',np.stack([p9,p9+nz(np.array([[np.sin(a9),0,np.cos(a9)]]))[0]*.007]),lambda s:.0065*(1-.7*s),{'head':1.},nl=2,nc=5,hc=6)
    for s in 'LR':
        t=T['leg'+s]; kn=t.at(J['shin'+s])[0][0]; bandage(K,'wrap'+s,t,kn+.07,.92,7.5,.062,.007,{'shin'+s:1.},seed=ord(s),nl=48); a=T['arm'+s]; e=a.at(J['fore'+s])[0][0]; bandage(K,'awrap'+s,a,e+.13,.955,6.,.050,.007,{'fore'+s:1.},seed=ord(s)+5,nl=42)
    P={d['name']:d for d in K.p}; r=np.random.default_rng(4)
    for i_ in range(6): d=P[f'stone{i_}']; n_=normals(d['hv'],d['hq']); id_=r.permutation(len(n_))[:400]; id_=[k for k in id_ if n_[k][1]>-.2 and n_[k][2]<.3]; t2=[]; [t2.append(k) for k in id_ if len(t2)<3 and all(np.linalg.norm(d['hv'][k]-d['hv'][m_])>.018 for m_ in t2)]; barnacles(K,f'barS{i_}',[(d['hv'][k],n_[k]) for k in t2],{'chest':1.},seed=5+i_,R=(.009,.020)); k=id_[0]; kelp(K,f'kelp{i_}',d['hv'][k],V(r.normal(0,.5),0,-1),r.uniform(.26,.55),r.uniform(.026,.044),{'chest':1.},seed=i_+200,nv=8)
    return K,T
def c_loin(K,b,T):
    hem=lambda u:.08*np.sin(u*13+1)+.05*np.sin(u*31)+.03*np.sin(u*67+2); G,u,v=skirt_grid(T['tor'],1.02,.50,.036,.105,5,16,80,44,hem,seed=8,amp=.018); pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.8; S_=drape(G,[(b['v'],b['q'])],pin,frames=46,mass=.6,tension=22,bend=2.4,gap=.006,self_=False,q=4,tag='gl'); sheet(K,'loin','linen',None,31,14,lambda P:skirt_w(P),G=S_,roll=dict(u0=.002,u1=.002,v1=.002),rims=('u0','u1','v1'),t=.003,lip=.014,disp=cloth_disp(61))
    a=np.linspace(-np.pi,np.pi,37)[:-1]; [tube(K,f'girt{k}','rope',T['tor'].P(ty(1.005+.030*k+.012*np.sin(a+k*2)),a,.026),.0130,{'hips':1.},nl=29,nc=6,closed=True,hl=640,hc=16,disp=lambda s,f,u:.0028*np.sin(s/.020*2*np.pi+f*3)) for k in range(2)]
CFG=dict(rust=.95,water=.35,wet=.8,salt=.05,saltk=.4,linen=np.array([.170,.145,.100],np.float32))
V_=[([((0,1.2,0),22,4,4.6),((0,1.2,0),160,6,4.6)],dict(W=440,HH=520)),([((0,1.62,.15),25,2,1.2),((-.62,.78,.05),-40,5,.8)],dict(W=440,HH=440))]
if __name__=='__main__': stage('giant',body,build,[c_loin],lambda K,b,T:None,V_)
