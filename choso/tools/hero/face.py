"""生きた人の顔：下地（Human Base Meshes の実写寄りの頭, CC0）を、年齢・痩せ・表情・皺で一人ずつ彫り直す。
座標は下地のまま（頭頂 y=1.684、目 y=1.571、口 y=1.503、顎先 y=1.455、顔は +z）。左右は x の符号。"""
from geo import *
g=lambda x,s:np.exp(-(x/s)**2)
g2=lambda x,y,a,b,rx,ry:np.exp(-((x-a)/rx)**2-((y-b)/ry)**2)
def seg_d(P,L):
    """点(x,y)から折れ線までの距離と、線に沿った 0..1"""
    d=np.full(len(P),9.); s=np.zeros(len(P)); L=np.asarray(L,float); n=len(L)-1
    for i in range(n):
        a,b=L[i],L[i+1]; e=b-a; t=np.clip(((P-a)@e)/(e@e),0,1); x=np.linalg.norm(P-(a+t[:,None]*e),axis=1); k=x<d; d[k]=x[k]; s[k]=((i+t)/n)[k]
    return d,s
def split1(v,q,*att):
    """四角を四つに割る（面を滑らかに保つため、辺の中点は両隣の法線の丸みで持ち上げる）"""
    N=normals(v,q); E=np.concatenate([np.sort(q[:,[i,(i+1)%4]],1) for i in range(4)]); u,inv=np.unique(E,axis=0,return_inverse=True); inv=inv.ravel(); n=len(v); m=len(q); a,b=u[:,0],u[:,1]
    lift=lambda i,j:(((v[j]-v[i])*N[i]).sum(1)-((v[j]-v[i])*N[j]).sum(1))[:,None]*(N[i]+N[j])*.0625
    mid=(v[a]+v[b])/2-lift(a,b)*1.; e=[n+inv[i*m:(i+1)*m] for i in range(4)]; c=n+len(u)+np.arange(m); ce=sum(mid[x-n] for x in e)/4*2-(v[q].mean(1))*1.; ce=(ce+sum(mid[x-n] for x in e)/4)/2
    V_=np.concatenate([v,mid,ce]); Q=np.concatenate([np.stack([q[:,i],e[i],c,e[(i+3)%4]],1) for i in range(4)]); A=[np.concatenate([x,(x[a]+x[b])/2,x[q].mean(1)]) for x in att]; return (V_,Q,*A)
def sculpt(v,q,o):
    """o: gaunt 痩せ / age 皺 / worry 眉の内側を上げる / droop 目尻・口角を下げる / bag 目袋 / open 唇のすき間(m) / nose 鼻の太さ / jowl / neck 首の細さ / brow 眉骨"""
    G=lambda k,d=0.:o.get(k,d); p=v.copy(); 
    if o.get('scale'): # 頭の作りの違い：顎・頬骨・額の幅と、鼻の長さ
        w=G('scale'); x,y=p[:,0],p[:,1]; f=1+w.get('jaw',0)*np.exp(-((y-1.475)/.035)**2)+w.get('cheek',0)*np.exp(-((y-1.545)/.028)**2)+w.get('brow',0)*np.exp(-((y-1.615)/.05)**2); f=1+(f-1)*ss(1.40,1.45,y); p[:,0]=x*f
    # 口の中の袋（外を向いていない面）は、彫りで頬を突き破らないよう縮めて別に扱う
    N=normals(p,q); c=V(0,1.505,.035); r=p-c; b=((N*r).sum(1)<0)&(np.abs(p[:,0])<.055)&(p[:,1]>1.462)&(p[:,1]<1.527)&(p[:,2]>.02)
    sh=b.astype(float)[:,None]; sh=np.clip(smooth(np.repeat(sh,3,1),q,3)[:,:1]*1.6-.3,0,1)*b[:,None]; p=p+(V(0,1.503,.088)-p)*sh*V(.45,.35,.45); inn=1-sh[:,0]
    x,y,z=p.T; N=normals(p,q); s=np.sign(x); ax=np.abs(x); fr=ss(.02,.07,z); D=np.zeros_like(p); push=lambda w:D.__iadd__(N*(w*inn)[:,None])
    k=G('gaunt'); hd=ss(1.43,1.46,y)
    push(-k*fr*.0095*g2(ax,y,.050,1.512,.017,.022)); push(-k*.0060*g2(ax,y,.066,1.600,.016,.026)*ss(.0,.05,z)); push(k*.0022*fr*g2(ax,y,.056,1.546,.018,.009)); push(-k*fr*.0045*g2(ax,y,.034,1.590,.017,.007)); push(-k*fr*.0035*g2(ax,y,.034,1.553,.020,.007)); push(k*.0014*fr*g2(ax,y,.045,1.462,.02,.012))
    k=G('jowl'); push(k*fr*.0040*g2(ax,y,.044,1.468,.013,.013)); D[:,1]-=k*fr*.004*g2(ax,y,.046,1.474,.018,.02)
    k=G('brow'); push(k*fr*.0035*g2(ax,y,.030,1.592,.022,.006))
    k=G('nose'); push(k*fr*(.0030*g2(ax,y,.012,1.536,.008,.009)+.0026*g2(x,y,0,1.560,.007,.010)+.0018*g2(x,y,0,1.538,.010,.008))); D[:,1]-=k*fr*.0025*g2(x,y,0,1.533,.012,.010)
    k=G('ear'); e=ss(.071,.080,ax)*g2(z,y,.0,1.565,.05,.05); D[:,0]+=s*k*.003*e; D[:,1]+=k*.10*(y-1.562)*e
    # 表情：眉の内側が上がり、外が下がる。まぶたの外側が落ち、口の端が下がる
    k=G('worry'); D[:,1]+=k*fr*(.0068*g2(ax,y,.013,1.594,.011,.010)-.0042*g2(ax,y,.046,1.590,.014,.011)+.0022*g2(ax,y,.020,1.5795,.010,.004)); push(k*fr*.0024*g2(ax,y,.0085,1.5975,.0055,.008)); D[:,0]-=s*k*fr*.0022*g2(ax,y,.014,1.594,.010,.009)
    k=G('droop'); D[:,1]-=k*fr*(.0030*g2(ax,y,.044,1.5755,.009,.005)+.0026*g2(ax,y,.026,1.5015,.008,.008)); 
    k=G('bag'); push(k*fr*(.0032*g2(ax,y,.034,1.5575,.0135,.0042)-.0020*g2(ax,y,.036,1.5505,.016,.0028)))
    k=G('open'); lo=ss(1.5032,1.5018,y); up=1-lo; jw=ss(1.400,1.450,y)*ss(.066,.045,ax)*ss(.03,.08,z); D[:,1]-=k*lo*jw*(.62+.38*ss(1.470,1.492,y)*ss(.030,.008,ax))*np.where(y>1.488,ss(.036,.018,ax)*.75+.25,1); D[:,1]+=k*.25*up*fr*g2(x,y,0,1.507,.018,.006)
    p=p+D*np.maximum(inn,.5)[:,None]
    # 首：痩せて筋と喉仏が立つ
    k=G('neck'); x,y,z=p.T; w=ss(1.475,1.435,y-(z-.02)*.25)*ss(1.355,1.395,y); c=np.stack([0*x,0*y,-.012+0*z],1); r=(p-c)*V(1,0,1); p=p-r*(w*k*.17)[:,None]; an=np.arctan2(np.abs(x),z+.012); N=normals(p,q); p=p+N*(k*w*(.0042*np.exp(-((an-.52-(1.44-y)*-3.2)/.13)**2)-.0032*np.exp(-((an-.22)/.12)**2)+.0034*np.exp(-(an/.13)**2)*g(y-1.425,.012)-.0030*g(y-1.372,.014)*np.exp(-(an/.25)**2)))[:,None]
    # 皺：線に沿った溝と、両側の盛り上がり
    k=G('age')
    if k:
        x,y,z=p.T; N=normals(p,q); ax=np.abs(x); H=np.zeros(len(p)); rg=np.random.default_rng(o.get('seed',1)); wb=.0011*fbm(p,60,2,o.get('seed',1)); Pm=np.stack([ax+wb,y+wb],1)
        def line(L,d,w,side=0,xs=None): # side: 0 両側、±1 片側だけ
            r,t=seg_d(Pm if xs is None else np.stack([x+wb,y+wb],1),L); m=(np.sin(np.pi*np.clip(t,.0,1))**.55)*ss(.015,.045,z)*inn; 
            if side: m=m*(np.sign(x)==side)
            H.__iadd__(k*m*d*(-np.exp(-(r/w)**2)+.42*np.exp(-((r-w*2.1)/(w*1.1))**2)))
        W=G('worry')
        for i,h in enumerate((1.6085,1.6185,1.6285,1.6385)): # 額：眉を寄せ上げると、真ん中が上へ弓なり
            xx=np.linspace(-.048,.048,13)*(1-.10*i); line(np.stack([xx,h+.0050*W*np.exp(-(xx/.018)**2)-.0040*(xx/.048)**2+rg.normal(0,.0006,13)],1),.0015*(1-.13*i),.0014,xs=1)
        line([(.0065,1.590),(.0055,1.598),(.0070,1.607)],.0016,.0012); line([(.004,1.5775),(.0095,1.580)],.0008,.001)
        line([(.0165,1.5385),(.0235,1.529),(.0305,1.515),(.0345,1.500),(.0350,1.490)],.0028,.0019); line([(.0285,1.4990),(.0310,1.4890),(.0315,1.4770)],.0017,.0015); line([(.012,1.4860),(0,1.4885),(-.012,1.4860)],.0014,.0018,xs=1)
        line([(.018,1.5605),(.026,1.5535),(.038,1.5515),(.048,1.5570)],.0015,.0011); line([(.021,1.5555),(.030,1.5480),(.041,1.5455)],.0010,.0012)
        for a,b in((.0,.0),(.0040,.0035),(-.0038,-.0045),(-.007,-.0105)): line([(.0475,1.5705+a*.4),(.0545,1.5700+a+b*.2),(.0625,1.5690+a+b)],.0006,.0010)
        for i in range(3): line([(.040+.006*i,1.538-.004*i),(.043+.006*i,1.515),(.041+.005*i,1.492)],.0006,.0013)
        for i in range(5): line([(-.012+.006*i,1.5145),(-.0115+.0058*i,1.5095)],.0003,.0007,xs=1)
        for h in(1.436,1.417,1.396): line([(-.05,h+.008),(-.02,h),(.02,h-.001),(.05,h+.007)],(.0006 if h<1.42 else .0009),.0016,xs=1)
        H+=k*(.00016+.00018*ss(.03,.07,z))*fbm(p*V(1,1.6,1),150,3,o.get('seed',1)+3)*ss(1.40,1.44,y); p=p+N*H[:,None]
    return p
