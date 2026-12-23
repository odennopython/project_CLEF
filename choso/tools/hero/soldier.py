"""雑兵：溺れた徴募兵。実物の頭骨に貼り付いた肌、鍋兜、綿入れの胴衣、切れた舫い綱、藤壺と海藻。"""
from armor import *
from forms import *
from player import cols, skirt_grid, skirt_w2 as skirt_w, with_skirt, cloth_disp, base_layer, sph, C0, head_r
import player
ST=dict(pad=.012,roll=.0028,etch=[.008],lames=4,seed=57,big=.92,flute=0)
CFG=dict(rust=.86,tarn=1.,salt=.25,saltk=.45,wet=.9,water=.55,wool=np.array([.046,.055,.048],np.float32),woolf=np.array([.088,.092,.078],np.float32),linen=np.array([.105,.096,.070],np.float32),linenf=np.array([.165,.155,.125],np.float32),quilt=np.array([.085,.076,.056],np.float32))
def skull_xf(p,b):
    """同梱の頭骨を、体の頭の眼窩・頭頂・眉間に合わせて置く（元の体の座標→ゲームの姿勢）"""
    q=np.stack([p[:,0]*.93,1.5737+(p[:,1]-.342)*np.where(p[:,1]>.342,1.0,.93),.95*(p[:,2]-.0455)+.049],1); M_,t=b['T']['head']; return q@M_.T+t
def jaw_open(v,q,fs,a):
    """顎の関節を軸に下顎と下の歯を開く"""
    if a==0: return v
    k=np.zeros(len(v),bool); k[q[np.isin(fs,[33,35])].ravel()]=1; p=np.array([0,.312,.018]); R=rotv([1,0,0],a); r=v.copy(); r[k]=(v[k]-p)@R.T+p; return r
def husk_head(b,h=.00095,flesh=.37,seed=3,jaw=0.,side=0.,hole=1.):
    """頭骨と生身の頭の距離場を混ぜ、頬・こめかみ・眼窩を落とし、唇を引き、耳と鼻を縮める"""
    f=C+f'husk5_{h}_{flesh}_{seed}_{jaw}_{side}_{hole}.npz'
    if os.path.exists(f): z=np.load(f); return z['v'],z['q']
    sk=np.load(C+'skull2.npz'); sv=sk['v'].astype(float); sv[:,0]-=(sv[:,0].min()+sv[:,0].max())/2; sv=skull_xf(jaw_open(sv,sk['q'],sk['fs'],jaw),b); bv,bq=b['v'],b['q']; k=(bv[:,1]>1.36)&(np.abs(bv[:,0])<.17); hv,hq,_=sub(bv,bq,k)
    F=Field((-.118,1.452,-.135),(.118,1.835,.165),h); P=F.grid(); ds=F.solid(sv,sk['q'],2)
    # 首は切り口を平らに塞ぐ
    h2=max(h,.0017); E_=Field(F.lo-np.array([0,.03,0]),F.lo+F.n*F.h+h2,h2); i=np.round((qsample(hv,hq,h2*.6)-E_.lo)/h2).astype(int); k=((i>=0)&(i<E_.n)).all(1); sh=np.zeros(E_.n,bool); sh[tuple(i[k].T)]=1; sh=binary_dilation(sh,iterations=1); sh[:,0]=1; l,_=label(~sh); out=l==l[0,-1,0]; dd=gaussian_filter(E_.dist(binary_erosion(~out,iterations=1)),.7); dh=map_coordinates(dd,((P-E_.lo)/h2).reshape(-1,3).T,order=1,mode='nearest').reshape(P.shape[:3])
    X,Y,Z=P[...,0],P[...,1],P[...,2]
    # 皮膜：頭骨を膨らませてから戻す（くぼみに皮が張る）
    ri,ro=.0115,.0096; cl=np.minimum(F.dist(ds<ri)+ro,.030)
    ear=g_(np.abs(X)-.083,.020)*g_(Y-1.675,.040)*g_(Z-.005,.034); nose=g_(X,.017)*g_(Y-1.652,.026)*ss(.105,.135,Z); neck=ss(1.590,1.530,Y+(Z-.03)*.55)
    fl=flesh*(1-side*ss(-.004,.022,X)*ss(1.575,1.60,Y)); w=np.clip(fl+.72*ear*(1-side*(X>0))+.30*nose*(1-.8*side*(X>0))+.62*neck,0,.93); d=cl*(1-w)+(dh+.0022+.0030*neck)*w; d=smin(d,ds-.0011,.006)
    # 首：痩せて筋が立つ。頭の付け根まで通す
    nk=dh+.0075+.0032*np.cos(np.arctan2(X,Z+.012)*7.)*ss(1.60,1.55,Y); nk=smax(nk,(Y+(Z*-.35)-1.628),.012); d=smin(d,nk,.012)
    # 目：眼窩を開け、奥に縮んだ瞼
    ey=b['T']['head'][0]@V(.0329,1.5737,.108)+b['T']['head'][1]
    for s in(1,-1):
        q=np.sqrt(((X-s*ey[0]*1.0)/1.18)**2+((Y-ey[1]+.0015)/.86)**2+((Z-ey[2]-.012)/1.35)**2)-.0150; d=smax(d,-q,.0045)
    # 口：唇が引けて歯が見える
    my=1.5737-.342*.93; ty=lambda y:(b['T']['head'][0]@V(0,my+y*.93,0)+b['T']['head'][1])[1]; y0=ty(.2745); jo=.095*np.sin(jaw); mo=np.sqrt((X/.0300)**2+((Y-y0+jo*.5+.0060*(np.abs(X)/.03)**2)/(.0150+jo*.5))**2); r=np.where(Z>.085,(mo-1)*.013,9); d=smax(d,-r,.0035)
    n=noise(P[::2,::2,::2],38,seed); from scipy.ndimage import zoom; n=zoom(n,[a/c for a,c in zip(d.shape,n.shape)],order=1); d=d+.0011*n
    ho=np.sqrt((X-.045)**2+(Y-1.592)**2+((Z-.075)*.8)**2)-.0085-.004*n; d=smax(d,-np.where((X>0)&(hole>0),ho,9),.003) # 頬の朽ちた穴
    d=gaussian_filter(d,1.0); v,q=F.mesh(d); np.savez(f,v=v,q=q); print('頭',len(v)); return v,q
def eyes(K,b,which=(1,-1),nm='eye'):
    ey=b['T']['head'][0]@V(.0329,1.5737,.108)+b['T']['head'][1]
    for s in which:
        c=ey*V(s,1,1)+V(0,-.002,-.009); f=lambda u,v,c=c:c+.0108*np.stack([np.sin(u*2*np.pi)*np.sin((1-v)*np.pi*.62)*1.05,np.cos(u*2*np.pi)*np.sin((1-v)*np.pi*.62)*.85,np.cos((1-v)*np.pi*.62)*.85],-1)
        d=sheet(K,f'{nm}{s}','eye',f,8,4,{'head':1.},closed=True,rims=(),disp=lambda u,v,S,T_,X:.0006*np.cos(u*np.pi*2*7+3*v)*(1-v)-.0016*g_(v-1,.22),res=.0004,flip=True); d['drop']=2
def teeth_part(K,b,tris=720,jaw=0.,name='teeth'):
    sk=np.load(C+'skull0.npz'); v=sk['v'].astype(float); v[:,0]-=(v[:,0].min()+v[:,0].max())/2; q=sk['q']; fs=sk['fs']; v0=v; v=jaw_open(v,q,fs,jaw); k=np.isin(fs,[34,35]); k|=np.isin(fs,[4,14,33])&(np.abs(v0[q].mean(1)[:,1]-.2745)<.030)&(v0[q].mean(1)[:,2]>.075); q=q[k]; u,i=np.unique(q,return_inverse=True); q=i.reshape(q.shape); W=np.zeros((len(u),len(BONES))); W[:,4]=1; vv=skull_xf(v[u],b); mt=np.where(np.isin(fs[k],[34,35]),M['teeth'],M['bone']); organic(K,name,'teeth',vv,q,tris,W,himat=mt)
def wither(b,keep=.84,sharp=1.1,bones=('arm','fore')):
    """腕と手を痩せさせ、筋と骨の起伏を強める"""
    v,q=b['v'],b['q']; W=b['W']; nm=b['names']; J=b['J']; K_=b['K']; s1=smooth(v,q,10,.6); d=v+(v-s1)*sharp; out=d.copy(); G=merge_w(W,nm)
    for n in 'LR':
        for a,bb,x in((J['arm'+n],J['fore'+n],'arm'+n),(J['fore'+n],K_['wrist'+n],'fore'+n)):
            w=G[:,BONES.index(x)]; k=w>.01; ax=nz(bb-a); p=v[k]-a; t=np.clip(p@ax/np.linalg.norm(bb-a),0,1); r=p-np.outer(p@ax,ax); f=keep-.10*np.sin(np.pi*t); out[k]+=((f-1)[:,None]*r)*w[k][:,None]
        fi=[i for i,x in enumerate(nm) if x[-1]==n and x[:-2] in FN+('thumb',)]
        for i in fi:
            x=nm[i]; f_n,j=x[:-2],int(x[-2]); a,bb=K_[f_n+n][j],K_[f_n+n][j+1]; w=W[:,i]; k=w>.01; ax=nz(bb-a); p=v[k]-a; t=np.clip(p@ax/np.linalg.norm(bb-a),0,1); r=p-np.outer(p@ax,ax); out[k]+=((.86+.14*np.abs(2*t-1)**2-1)[:,None]*r)*w[k][:,None]
        h=BONES.index('hand'+n); 
    r=dict(b); r['v']=out; return r
def kettle(K,b,st):
    """鍋兜：鉢・つば・縁の巻き・裏当ての帯・顎紐"""
    R=head_r(b,.012,4.); hd={'head':1.}; tl=rotv([1,0,0],-.10)@rotv([0,0,1],.06); c=V(.002,1.733,.016); 
    pr=np.array([(.052*0+.003,.128),(.030,.124),(.060,.108),(.085,.076),(.0985,.038),(.1035,.006),(.108,-.004),(.128,-.014),(.152,-.031),(.176,-.050)])
    from scipy.interpolate import PchipInterpolator as PC
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pr,axis=0),axis=1))]; f=PC(s/s[-1],pr)
    def P(u,v):
        q=f(1-v); a=u*2*np.pi; r=q[...,0]; y=q[...,1]; bw=ss(.105,.176,r); wob=bw*(.010*np.cos(2*a+.6)+.007*np.sin(3*a+1)-.016*g(np.mod(a-2.2+np.pi,2*np.pi)-np.pi,.35)); y=y+.007*g(np.sin(a)*r,.010)*ss(.03,.11,y)+wob; p=np.stack([np.sin(a)*r*.97,y,np.cos(a)*r*1.17],-1); return p@tl.T+c
    V_=1-np.array([0,.13,.27,.42,.53,.60,.645,.70,.84,1.])[::-1]
    V_=np.sort(np.r_[0,.16,.30,.365,.41,.47,.58,.72,.86,1.]); d=sheet(K,'hat','steel',P,25,10,hd,closed=True,V=V_,roll=dict(v0=st['roll']),rims=('v0',),disp=dents(601,.0010,12,seedn=16),lip=.012,t=.0022); rivets(d,[((i+.5)/14,.425) for i in range(14)],.0042,.0028)
    def P2(u,v): a=u*2*np.pi; q=np.stack([np.sin(a)*.0965*.97,.004-.030*(1-v)+0*a,np.cos(a)*.0965*1.17],-1); return q@tl.T+c
    sheet(K,'liner','leather',P2,17,2,hd,closed=True,rims=('v0',),disp=lambda u,v,S,T_,X:.0004*fbm(X,90,2,3)+.0008*g(np.mod(S,.012)-.006,.0009))
    # 顎紐：両こめかみから顎の下へ
    L=V(.086,1.700,.012); Rr=V(-.086,1.700,.012); pts=[L,V(.080,1.655,.030),V(.062,1.600,.052),V(.032,1.561,.074),V(0,1.552,.080),V(-.030,1.560,.075),V(-.060,1.598,.053),V(-.080,1.655,.030),Rr]; pts=np.array(pts); strap(K,'chin',pts,nz(pts-V(0,1.66,.0)),.013,hd,nv=15,t=.0022,stitch=False); return c
def collar(K,T,n,st):
    """短靴の履き口：二枚重ねの革と紐"""
    from armor import ankle_w
    ring(K,'colr'+n,T,.905,1.005,lambda u,v,t,f:.0145-.0030*v+.0035*g(v,.16)-.002*g(f/D2,22),lambda P:ankle_w(P,n),15,4,mat='boot',rims=('v0',),roll=dict(v0=.0020),lip=.012,disp=lambda u,v,S,T_,X:.0011*fbm(X*V(1,2,1),50,3,4)-.0012*g(((u*360-180)),3.5))
    for i,t in enumerate((.925,.958)): f=np.linspace(-150,150,16)*D2; p=T.P(np.full(16,t+.004*np.sin(i)),f+np.pi*0,.0158-.0025*i); nr=nz(p-T._i(T.A,np.full(16,t*399))); strap(K,f'lace{n}{i}',p,nr,.009,{'shin'+n:.6,'foot'+n:.4},nv=12,t=.0022,stitch=False)
def build():
    b=pose_body(grip=(.0165,.0175),lv=2); K=Kit(b['J']); J=b['J']; T=tubes(b); st=ST; w=wither(b); G=merge_w(b['W'],b['names']); B=BONES.index; v,q=w['v'],w['q']
    # 頭
    HD=dict(a=dict(flesh=.37,seed=3),b=dict(flesh=.22,seed=11,jaw=.17,hole=0.),c=dict(flesh=.62,seed=23,hole=0.),d=dict(flesh=.44,seed=31,side=1.,hole=0.))
    for vr,o in HD.items():
        if ONLY and vr!=ONLY: continue
        K.var=vr; hv,hq=husk_head(b,**o); W=np.zeros((len(hv),len(BONES))); h=ss(1.535,1.625,hv[:,1]+hv[:,2]*.35); W[:,B('head')]=h; lo=ss(1.52,1.47,hv[:,1]); W[:,B('neck')]=(1-h)*(1-lo); W[:,B('chest')]=(1-h)*lo; organic(K,'face'+vr,'skin',hv,hq,2500,W,dens=1.7,angle=1.25); teeth_part(K,b,600,o.get('jaw',0.),'teeth'+vr); eyes(K,b,(1,-1) if vr!='d' else (-1,),'eye'+vr)
    K.var=None
    # 腕と手（右は袖、左はむき出し）
    nm=b['names']
    for n in 'LR':
        t,f=T['arm'+n].at(v); arm=G[:,B('arm'+n)]+G[:,B('fore'+n)]+G[:,B('hand'+n)]; hd_=np.dot(v-b['K']['wrist'+n],b['K']['hd'+n]); k=(arm>.5)&(t>(.12 if n=='L' else .52)); x,qq,i=sub(v,q,k); cr=.0004*fbm(x*V(1,1,1),120,3,5); x=x+normals(x,qq)*cr[:,None]; GG=G[i]
        ishand=(b['W'][i][:,[a for a,z in enumerate(nm) if z[-1]==n and (z[:-1]=='hand' or z[:-2] in FN+('thumb',))]].sum(1)>.5)
        kh=ishand[qq].any(1)
        for nam,kk,tr,dn in((f'hand{n}',kh,1000,1.7),(f'armskin{n}',~kh,700 if n=='L' else 330,1.15)):
            qk=qq[kk]; u,j=np.unique(qk,return_inverse=True); K.var='acd' if nam=='handL' else None; organic(K,nam,'skin',x[u],j.reshape(qk.shape),tr,GG[u],dens=dn,angle=1.3); K.var=None
    # 胴衣（綿入れ）：縦の刺し縫い
    vb,qb=b['v'],b['q']; sv=smooth(vb,qb,30); nr=nz(smooth(normals(sv,qb),qb,8)); tt,tf=T['tor'].at(sv); arm=G[:,[B('armL'),B('foreL'),B('armR'),B('foreR')]].sum(1); aR=G[:,B('armR')]+G[:,B('foreR')]; aL=G[:,B('armL')]+G[:,B('foreL')]; tR,fR=T['armR'].at(sv); tL,fL=T['armL'].at(sv)
    edL=.235+.03*noise(np.stack([fL*2,0*fL,0*fL],1),1.,4)+.012*noise(np.stack([fL*9,0*fL,0*fL],1),1.,5); edR=.80+.02*noise(np.stack([fR*3,0*fR,0*fR],1),1.,6); neck=np.hypot(sv[:,0],(sv[:,2]+.01))
    fc=np.minimum(sv[:,1]-.985,1.528-.020*np.cos(tf)-.10*g(neck,.02)-sv[:,1]); fc=np.where(aL>.15,np.minimum(fc,(edL-tL)*T['armL'].L),fc); fc=np.where(aR>.15,np.minimum(fc,(edR-tR)*T['armR'].L),fc); fc=np.where((G[:,B('head')]>.35)|(G[:,B('handL')]+G[:,B('handR')]>.25),-.01,fc)
    onR=ss(.35,.65,aR); q1=np.abs(np.sin(tf*13)); q2=np.abs(np.sin(fR*5)); puff=(1-onR)*q1**.45+onR*q2**.45; th=.0085+.0048*puff+.0022*fbm(sv,16,3,8)+.003*np.sin(sv[:,1]*55+3*noise(sv,8,3))*g(sv[:,1]-1.13,.06); x,qq,_,GG=cut_iso(sv+nr*th[:,None],qb,fc,G); x,qq,GG=hemmed(x,qq,GG); organic(K,'jack','linen',x,qq,1650,GG,angle=1.25,dens=1.05)
    K.var='a'; kettle(K,b,st); K.var=None
    # 右肩だけ残った肩甲
    K.var='ad'; spaulder(K,T['armR'],'R',st); K.var=None; [K.p.pop(i) for i in range(len(K.p)-1,-1,-1) if K.p[i]['name'] in('rereR','lamR2','lamR3')]
    for n in 'LR': boot(K,b,None,n,st,plates=False,seed=7+(n=='L')); collar(K,T['leg'+n],n,st)
    # 脚：脚衣と巻き布
    hz=[]
    leg=G[:,[B(x+s) for x in('thigh','shin','foot','toe') for s in 'LR']].sum(1); th=np.full(len(sv),.0065)
    for n in 'LR':
        t,f=T['leg'+n].at(sv); s=(sv[:,0]>0)==(n=='L'); kn=T['leg'+n].at(J['shin'+n])[0][0]; band=((t*T['leg'+n].L/.046+f/(2*np.pi)*(1 if n=='L' else -1))%1); th=np.where(s&(t>kn+.05),.0052+.0055*(1-band)+.0008*fbm(sv,60,2,9),np.where(s,.0062+.0045*np.sin(sv[:,1]*62+3*np.cos(f)+2*noise(sv,11,2))*g(t-kn,.10)+.0022*fbm(sv,18,3,4),th))
    k=(sv[:,1]<1.01)&(sv[:,1]>.078)&~((sv[:,2]>.035)&(sv[:,1]<.13))&(arm<.3)&(leg+G[:,B('hips')]>.5)&(G[:,[B('toeL'),B('toeR')]].sum(1)<.3); x,qq,i=sub(sv+nr*th[:,None],qb,k); organic(K,'hose','quilt',x,qq,1300,with_skirt(x,G[i]),angle=1.25,dens=.95); K.last()['hm'][:]=np.where(x[qq].mean(1)[:,1]<.48,M['linen'],M['quilt'])
    return b,K,T
def cloths(b,K,T):
    J=b['J']; K.var='ab'; ropes(b,K,T); K.var=None
    # 裾：裂けた布
    hem=lambda u:.10*np.sin(u*11+.5)+.09*np.sin(u*29+2)+.07*np.sin(u*71)-.05
    G,u,v=skirt_grid(T['tor'],1.035,.56,.0165,.150,2,9,120,56,hem,waves=12,amp=.022,seed=5); cuts=((28,.62),(58,.74),(83,.58),(103,.70))
    for i,vt in cuts: G[:,i+1]=G[:,i]
    m=np.arange(G.shape[0]*G.shape[1]).reshape(G.shape[:2]); sew=[(m[j,i],m[j,i+1]) for i,vt in cuts for j in range(len(v)) if v[j]<vt]
    for i,vt in cuts:
        for j in range(len(v)):
            if v[j]>=vt: e=.0015*nz(G[j,min(i+3,119)]-G[j,i-3]); G[j,i]-=e; G[j,i+1]+=e
    pin=np.zeros(G.shape[:2]); pin[0]=1; pin[1]=.7; S_=drape(G,cols(K,b,('hose','boot'),False)+[] if 0 else cols(K,b,('hose',),False)+[ball(J['shin'+n]+V(0,.02,.0),.080) for n in 'LR'],pin,sew=sew,bend=1.0,gap=.0110,tag='ss2')
    ed=[0,29,59,84,104,120]
    for k in range(5): g_2=S_[:,ed[k]:ed[k+1]]; n=max(6,round((ed[k+1]-ed[k])/4.2)); sheet(K,f'rag{k}','linen',None,n,10,skirt_w,G=g_2,rims=('u0','u1','v1'),roll=dict(u0=.0014,u1=.0014,v1=.0016),t=.0022,lip=.010,disp=cloth_disp(30+k,1e-4))
    # 肩掛け：破れた外套の残り（a だけ）
    K.var='a'
    nu,nv=84,40; u=np.linspace(0,1,nu); v=np.linspace(0,1,nv); a=(28+(342-28)*u)*D2; G=np.zeros((nv,nu,3)); hm=.10+.05*np.sin(u*13)+.035*np.sin(u*41+1)+.10*np.exp(-((u-.52)/.16)**2)
    for j,t in enumerate(v):
        r=.094+(.262-.094)*ss(0,.62,t)+.05*t; y=1.555-.055*t-.26*np.clip(t-.42,0,1)**1.1*(1+hm*3); r=r+.012*np.sin(a*7+1)*ss(.2,.8,t); G[j]=np.stack([np.sin(a)*r*1.08,y+.012*np.cos(a)*0,np.cos(a)*r*.86-.012],-1)
    pin=np.zeros((nv,nu)); pin[0]=1; pin[1]=.6; S2=drape(G,cols(K,b,('jack','copR','lamR','armskinL','rope0','rope1'),False),pin,bend=1.7,gap=.0120,tag='sm2'); 
    c=pose_body(grip=(.0165,.0175),lv=0); Gb=merge_w(c['W'],c['names']); kb=Gb[:,[BONES.index(x) for x in('handL','handR','foreL','foreR','head')]].sum(1)<.2; tb=cKDTree(c['v'][kb]); Gb=Gb[kb]
    def mw(P): # 下の体と同じだけ動き、垂れた裾ほど胸に従う
        D,I=tb.query(P,k=10); x=1/(D+.02); x/=x.sum(1,keepdims=True); W=(Gb[I]*x[...,None]).sum(1); f=1-.85*ss(1.44,1.30,P[:,1]); C_=W[:,BONES.index('chest')].copy()
        for n in 'LR': a=BONES.index('arm'+n); C_+=W[:,a]*(1-f); W[:,a]*=f
        W[:,BONES.index('chest')]=C_; return W
    B=BONES.index; sheet(K,'cloak','wool',None,24,12,mw,G=S2,roll=dict(v0=.003,u0=.002,u1=.002,v1=.0018),t=.0028,lip=.012,disp=cloth_disp(41))
def ropes(b,K,T):
    tt=T['tor']
    # 舫い綱：胸を斜めに二巻き、端がほどけて垂れる
    f=np.linspace(0,2*np.pi,40,endpoint=False); 
    for i,(y0,tl,o) in enumerate(((1.29,.13,.0225),(1.255,.105,.0235))): y=y0+tl*np.sin(f+.5); p=tt.P(ty(y),f,o); strand_rope(K,f'rope{i}',p,.0078,{'chest':1.},nl=25,closed=True)
    p=tt.P(ty(1.27),.35,.036); e=[p+V(0,.02,-.004),p,p+V(.012,-.055,.010),p+V(.018,-.13,.006),p+V(.010,-.20,.012),p+V(.014,-.245,.010)]; strand_rope(K,'ropeE',e,.0076,{'chest':.8,'spine':.2},nl=9); 
    rg=np.random.default_rng(4)
    for j in range(5): q=e[-1]+V(0,.004,0); tube(K,f'fray{j}','rope',[q,q+V(*rg.normal(0,.006,2),0)[[0,2,1]]+V(0,-.018,0),q+V(rg.normal(0,.016),-.040,rg.normal(0,.012))],lambda s:.0022*(1-.7*s),{'chest':.8,'spine':.2},nl=3,nc=3,hc=6); K.last()['drop']=1
    kn=p+V(0,.006,.002); tube(K,'knot','rope',[kn+V(np.cos(x)*.013,np.sin(x)*.011,.004+.006*np.sin(2*x)) for x in np.linspace(0,2*np.pi,12,endpoint=False)],.0072,{'chest':1.},nl=10,nc=6,closed=True,disp=lambda s,f,u:.0016*(np.abs(np.cos((f*3+s/.026*2*np.pi)/2))-.6))
def dress(b,K,T):
    tt=T['tor']; J=b['J']; hp={'hips':1.}
    a=np.linspace(-180,180,33); pts=tt.P(ty(1.055+.012*np.sin(a*D2)),a*D2,.0215); nr=nz(pts*V(1,0,1)); strap(K,'belt',pts,nr,.034,hp,nv=20,t=.0034); buckle(K,'bk',pts[18]+nr[18]*.003,nr[18],pts[19]-pts[17],hp,(.044,.038),.003,nl=10,mat='steel')
    people(b,K,T)
def others(b,K,T,rg):
    J=b['J']; hd={'head':1.}; ch={'chest':1.}; tt=T['tor']
    # b：毛糸の帽子、浮き玉の綱、濡れた長い髭、左手は手首から先が無い
    K.var='b'; R=head_r(b,.0085,2.5)
    def Pk(u,v): a=(u*2-1)*np.pi; el=(8+7*np.cos(a)-3*np.cos(2*a)+(82-7*np.cos(a))*v)*D2; el=np.minimum(el,89.5*D2); r=R(a,el)+.004+.010*g(v,.09)+.020*ss(.75,1,v)*np.sin(np.clip(el,0,1.57))-.004*np.cos(a*3+1)*ss(.3,.9,v)+.012*g(v-.93,.10)*(np.cos(a)<0); q=sph(a,el,r); return q+np.stack([0*q[...,0],0*q[...,0],-.018*ss(.7,1,v)],-1)
    sheet(K,'cap','wool',Pk,19,8,hd,closed=True,rims=('v0',),roll=dict(v0=.0045),t=.004,lip=.012,disp=lambda u,v,S,T_,X:.0011*np.abs(np.sin(u*np.pi*46))**.7+.0006*fbm(X,60,3,4)+.0016*g(v-.17,.012))
    ey=J['head']; 
    for i,(x,l,w) in enumerate(((-.030,.15,.020),(-.016,.20,.022),(0.,.235,.024),(.015,.21,.022),(.029,.16,.020),(-.046,.12,.017),(.045,.125,.017),(-.007,.17,.020),(.009,.19,.018))): weed(K,f'beard{i}',['faceb'],V(x,1.545+.35*abs(x)-.012*(i>6),.135-1.1*abs(x)-.010*(i>6)),l,w,seed=40+i,out=(x*5,-.1,1),n=16,nl=6,twist=.25,mat='hair',stiff=False)
    wr=b['K']['wristL']; ax=nz(wr-J['foreL']); sd=nz(np.cross(ax,V(0,0,1)))
    for i,o in enumerate((.010,-.010)): p=wr-ax*.045+V(0,0,o); tube(K,f'boneL{i}','bone',[p,p+ax*.030,p+ax*(.052+.010*i)],lambda q:.0068*(1-.18*np.sin(np.pi*q)+.25*ss(.8,1,q)),{'foreL':1.},nl=5,nc=6,hc=20,disp=lambda s_,f_,u:.0012*fbm(np.stack([np.cos(f_)*.007,np.sin(f_)*.007,s_],-1),220,3,7)*(1+2*ss(.75,1,u)))
    def Ps(u,v): a=u*2*np.pi; t=v; c=wr-ax*(.075-.062*t)[...,None]; r=.0335-.004*t+.0022*np.sin(t*24+2*np.sin(a))-.012*ss(.82,1,t); return c+(np.cos(a)*r*1.02)[...,None]*V(0,0,1)+(np.sin(a)*r*.86)[...,None]*sd
    e=1e-2; h_=np.array(.3); fl=np.dot(np.cross(Ps(h_+e,h_)-Ps(h_-e,h_),Ps(h_,h_+e)-Ps(h_,h_-e)),Ps(h_,h_)-(wr-ax*(.075-.062*.3)))<0
    sheet(K,'wrapL','linen',Ps,13,5,{'foreL':1.},closed=True,rims=('v1',),flip=fl,roll=dict(v1=.0018),lip=.012,disp=lambda u,v,S,T_,X:.0018*(1-np.mod(v*5+u,1))+.0006*fbm(X,90,2,3))
    f=np.linspace(-.35,1.25,6)*1.0
    for i,a in enumerate(f): # 舫い綱に通した木の浮き
        y=1.29+.13*np.sin(a+.5); c=tt.P(ty(y),a,.0400); d=nz(tt.P(ty(1.29+.13*np.sin(a+.6)),a+.1,.04)-c); o=nz(c*V(1,0,1)); w=np.cross(d,o); L_,r0=.052*(1+.12*np.sin(i*2.)),.0205
        def Pf(u,v,c=c,d=d,o=o,w=w,L_=L_): b_=(v-.5)*np.pi*.97; r=r0*np.cos(b_)**.55; x=np.sin(b_)*L_/2; q=u*2*np.pi; return c+x[...,None]*d+(r*np.cos(q))[...,None]*o+(r*np.sin(q))[...,None]*w
        fl=np.dot(np.cross(Pf(h_+e,h_)-Pf(h_-e,h_),Pf(h_,h_+e)-Pf(h_,h_-e)),Pf(h_,h_)-c)<0; sheet(K,f'float{i}','wood',Pf,9,6,ch,closed=True,rims=(),flip=fl,disp=lambda u,v,S,T_,X,i=i:.0011*fbm(X*V(1,1,1),70,3,i)-.0016*g(v-.5,.05))
    colony(K,'barnb1',['jack'],V(.16,1.46,-.03),(.10,.09,.10),46,(.0055,.0240),seed=21,big=.0150)
    # c：濡れて貼り付いた髪、木札、腰の縄束。貝はまだ少ない
    K.var='c'
    for i in range(34):
        a=rg.uniform(-2.75,2.75); e0=rg.uniform(48,80)*D2; p=C0+V(np.sin(a)*np.cos(e0),np.sin(e0),np.cos(a)*np.cos(e0))*.12; back=abs(a)>1.5; weed(K,f'hair{i}',['facec'],p,rg.uniform(.13,.17) if back else rg.uniform(.075,.105),rg.uniform(.017,.027),seed=60+i,out=(np.sin(a),.2,np.cos(a)),n=16,nl=5,twist=.12,mat='hair',stiff=True)
    f=np.linspace(-2.6,2.6,24); cp=np.stack([np.sin(f)*(.072+.030*np.cos(f/2)),1.505-.075*np.cos(f)*(np.abs(f)<1.6)-.0*f,np.cos(f)*(.070+.052*(np.cos(f)>0)*np.cos(f))-.012],-1); 
    for i in range(len(cp)): t_,f_=tt.at(cp[i]); cp[i]=cp[i] if cp[i,1]>1.49 else tt.P(ty(cp[i,1]),np.arctan2(cp[i,0],cp[i,2]+.012),.0165)
    tube(K,'cord','rope',cp,.0024,ch,nl=16,nc=4,hc=10); c=tt.P(ty(1.405),0.,.0185); n_=nz(V(0,.25,1)); y_=nz(np.cross(n_,V(1,0,0)))*-1
    def Pt(u,v): a=u*2*np.pi; k=np.minimum(v*3,1); rx=.019*np.sign(np.cos(a))*np.abs(np.cos(a))**.5; ry=.030*np.sign(np.sin(a))*np.abs(np.sin(a))**.5; z=.0045*np.cos(np.clip((v-.55)/.45,0,1)*np.pi/2); s_=np.sqrt(np.clip(1-np.clip((v-.62)/.38,0,1)**2,0,1)); return c+V(1,0,0)*(rx*s_)[...,None]-V(0,1,0)*(ry*s_+.022)[...,None]+n_*(z*np.where(v>.0,1,0))[...,None]
    fl=np.dot(np.cross(Pt(h_+e,np.array(.8))-Pt(h_-e,np.array(.8)),Pt(h_,np.array(.8)+e)-Pt(h_,np.array(.8)-e)),n_)<0; sheet(K,'tag','wood',Pt,13,5,ch,closed=True,rims=(),flip=fl,disp=lambda u,v,S,T_,X:.0006*fbm(X*V(1,.25,1),190,3,8)-.0008*(np.abs(np.sin((X[...,0]-c[0])*520))>.86)*(np.abs(X[...,1]-c[1]+.022)<.018)*(v>.6))
    for i in range(4): c2=tt.P(ty(1.00-.004*i),-1.25,.050+.006*i); n2=nz(c2*V(1,0,1)); x2=np.cross(V(0,1,0),n2); q=np.linspace(0,2*np.pi,22,endpoint=False); strand_rope(K,f'coil{i}',c2+np.stack([np.cos(q)*.052*(1+.05*i)]*3,-1)*x2+np.stack([np.sin(q)*.075]*3,-1)*V(0,1,0)+np.stack([np.sin(q*2+i)*.005]*3,-1)*n2,.0062,{'hips':1.},nl=15,closed=True)
    # d：左の目と頬を藤壺が覆う。目の粗い麻の頭巾
    K.var='d'; colony(K,'barnd1',['faced'],V(.050,1.672,.085),(.055,.060,.060),58,(.0040,.0190),seed=31,big=.0125,normal=(.6,0,.8)); colony(K,'barnd2',['copR','lamR0'],V(-.225,1.47,-.01),(.075,.055,.075),40,(.0055,.0240),seed=4,big=.0150)
    from player import hood_grid, hood_w
    G,sew,v,u=hood_grid(b,hem=1.43,sh=.215,hemf=lambda u:.020*np.sin(u*31)+.016*np.sin(u*77+1)-.03*np.exp(-((u-.5)/.2)**2)); G=(G-V(0,1.70,0))*np.where(G[...,1:2]>1.62,.93,1.)+V(0,1.70,0); pin=np.zeros(G.shape[:2]); e_=np.minimum(u,1-u); pin[:]=np.maximum((ss(.80,.97,v)[:,None]*ss(.12,0,e_)[None])*.5,.35*(ss(.28,.36,v)*ss(.60,.50,v))[:,None]*(.45+.55*ss(.16,.03,e_))[None]); G=drape(G,cols(K,b,('faced','jack','copR','lamR'),False),pin,sew=sew,bend=1.2,gap=.0085,fin=(.55,10),tag='hd'); sheet(K,'hoodD','linen',None,34,25,hood_w,G=G,roll=dict(u0=.002,u1=.002),rims=('v0','u0','u1'),t=.0022,lip=.016,disp=cloth_disp(91))
def people(b,K,T):
    """四人の違い：a 徴募兵　b 片手を失った老いた漁師　c 若い兵　d 顔の半分を貝に食われた者"""
    J=b['J']; hd={'head':1.}; ch={'chest':1.}; tt=T['tor']; rg=np.random.default_rng(9)
    # a
    K.var='a'; colony(K,'barn1',['cloak'],V(.13,1.44,-.075),(.13,.12,.10),66,(.0060,.0290),seed=1,big=.0150); colony(K,'barn2',['hat'],V(-.075,1.775,-.055),(.085,.075,.09),52,(.0055,.0250),seed=2,big=.0150)
    for i,(s,l,wd,o,h) in enumerate(((V(-.10,1.725,.085),.30,.024,(-.6,0,.8),['hat']),(V(-.128,1.722,.040),.36,.020,(-1,0,.3),['hat']),(V(.10,1.50,.055),.42,.030,(.3,0,1),['cloak','jack']),(V(.155,1.475,.03),.33,.022,(.8,0,.6),['cloak','jack']))): weed(K,f'weedA{i}',h,s,l,wd,seed=i+3,out=o,stiff=(i<2))
    if ONLY!='a': others(b,K,T,rg)
    # みな
    K.var=None; colony(K,'barn3',['armskinL'],V(.42,1.17,-.02),(.10,.11,.06),40,(.0045,.0190),seed=3,big=.0150); colony(K,'barn5',['jack'],V(-.06,1.17,.14),(.09,.10,.10),32,(.0050,.0200),seed=5,big=.0150); colony(K,'barn6',['bootR','hose'],V(-.13,.16,-.02),(.08,.14,.10),26,(.0045,.0170),seed=6,big=.0150)
    for i,(s,l,wd,o,h) in enumerate(((V(.05,1.055,.135),.36,.026,(.2,0,1),['belt','rag*']),(V(-.13,1.05,-.05),.30,.022,(-1,0,-.3),['belt','rag*']))): weed(K,f'weed{i+4}',h,s,l,wd,seed=i+7,out=o)
VAR=dict(a='soldier',b='soldier_b',c='soldier_c',d='soldier_d')
ONLY=os.environ.get('CHOSO_VAR'); VAR=None if ONLY else VAR # 例 a：その人だけを組む（ほかの頭を作らず、画像も一人で使う）
def make():
    b,K,T=build(); print('体',flush=True); cloths(b,K,T); print('布',flush=True); dress(b,K,T); K.p=[d for d in K.p if not ONLY or not d.get('var') or ONLY in d['var']]; [d.update(var=None) for d in K.p if ONLY]; return K
