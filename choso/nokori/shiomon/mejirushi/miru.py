"""部品の下見：本物の質感の絵・陰・日の向きで、852×393 に描く（本番の画の前の確かめ）。 python miru.py out.png 'json の場面'
場面: {"put":[[名,x,y,z,a],…],"eye":[..],"look":[..],"fov":62}  複数なら list"""
import sys,json,math,os,numpy as np;from PIL import Image
H0='/tmp/claude-0/s/678062605581/scratchpad/tomo/mejirushi';R='/home/user/project_CLEF/choso/game/assets/';MA=json.load(open(R+'world/index.json'))['materials'];MA['v_shiba']=dict(uvtex='v_shiba',bump=1.1);MA['v_shiba_nure']=dict(uvtex='v_shiba',bump=1.25,tint=[.52,.46,.42]);MA['v_shiba_shio']=dict(uvtex='v_shiba',bump=1.,tint=[1.36,1.40,1.46]);MA.setdefault('iron',{});MA['v_kansui']=dict(tex='ice',scale=.16,bump=.12,tint=[.085,.092,.085])
MA.update(json.load(open(H0+'/kitc/meta.json'))['mat'])
TX={}
def tex(n,s):
    if (n,s) not in TX:
        p=H0+f'/{n}_{s}.webp';p=p if os.path.exists(p) else R+f'tex/{n}_{s}.webp';a=np.asarray(Image.open(p).convert('RGB')).astype('f4')/255;L=[a**2.2 if s=='c' else a]
        while L[-1].shape[0]>8: q=L[-1];L.append(q.reshape(q.shape[0]//2,2,q.shape[1]//2,2,3).mean((1,3)))
        TX[n,s]=L
    return TX[n,s]
SUN=np.array([.656,.375,-.656]);SUN/=np.linalg.norm(SUN)
def scene(sc,W=852,H=393,SS=2):
    W*=SS;H*=SS;eye=np.array(sc['eye'],float);f=np.array(sc['look'],float)-eye;f/=np.linalg.norm(f);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);u=np.cross(r,f);F=W/2/math.tan(math.radians(sc.get('fov',75)/2));Z=np.full((H,W),1e9,'f4');C=np.zeros((H,W,3),'f4');sun=np.array(sc.get('sun',SUN),float);sun/=np.linalg.norm(sun)
    yy=np.linspace(0,1,H)[:,None,None];C[:]=np.array([.42,.52,.62])*(1-yy)+np.array([.75,.70,.62])*yy;A=[]
    for n,x,y,z,a in sc['put']:
        d=np.load(f'{H0}/kitc/{n}.npz');c,s=math.cos(a),math.sin(a);M=np.array([[c,0,s],[0,1,0],[-s,0,c]]);P=d['P']@M.T+[x,y,z];N=d['N'][:,:3]/127@M.T;ao=d['N'][:,3]/127;U=d['U']/65535*8 if 'U' in d else np.zeros((len(P),2));I=d['I'].reshape(-1,3);o=0
        for g,a0,c0 in json.loads(str(d['g'])): A.append((g,P,N,ao,U,I[a0//3:(a0+c0)//3],d['P']))
    G=40.;gy=sc.get('ground');
    if gy is not None: q=np.array([[-G,gy,-G],[G,gy,-G],[G,gy,G],[-G,gy,G]],float);n=24;xs=np.linspace(-G,G,n+1);V=np.array([[a,gy,b] for b in xs for a in xs]);I=np.array([t for j in range(n) for i in range(n) for t in((j*(n+1)+i,(j+1)*(n+1)+i,(j+1)*(n+1)+i+1),(j*(n+1)+i,(j+1)*(n+1)+i+1,j*(n+1)+i+1))]);A.append(('salt',V,np.tile([0,1.,0],(len(V),1)),np.ones(len(V)),np.zeros((len(V),2)),I,V))
    # 影：日から見た深さ
    allT=np.concatenate([P[I] for _,P,_,_,_,I,_ in A[:len(A)-(gy is not None)]]);sr=np.cross(sun,[0,1,0]);sr/=np.linalg.norm(sr);su=np.cross(sr,sun);Q=np.stack([allT@sr,allT@su,allT@sun],-1);lo=Q[...,:2].min((0,1));hi=Q[...,:2].max((0,1));K=1400/max(hi-lo);D=np.full((1402,1402),-1e9,'f4');S=(Q[...,:2]-lo)*K
    for t,dz in zip(S,Q[...,2]):
        x0,y0=np.floor(t.min(0)).astype(int);x1,y1=np.ceil(t.max(0)).astype(int)+1;X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);d=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
        if abs(d)<1e-6: continue
        a=((t[1,1]-t[2,1])*(X-t[2,0])+(t[2,0]-t[1,0])*(Y-t[2,1]))/d;b=((t[2,1]-t[0,1])*(X-t[2,0])+(t[0,0]-t[2,0])*(Y-t[2,1]))/d;w=(a>=-.02)&(b>=-.02)&(a+b<=1.02)
        if w.any(): v=D[y0:y1,x0:x1];z=a*dz[0]+b*dz[1]+(1-a-b)*dz[2];v[w]=np.maximum(v[w],z[w])
    for g,P,N,ao,U,I,PL in A:
        m=MA.get(g,{});uvt='uvtex' in m;tn=m.get('uvtex') or m.get('tex','rock');tc,tm=tex(tn,'c'),tex(tn,'n');tint=np.array(m.get('tint',[1,1,1]));sc_=m.get('scale',.5);V=P-eye;z=V@f;sx=W/2+V@r/np.maximum(z,1e-3)*F;sy=H/2-V@u/np.maximum(z,1e-3)*F
        for t in I:
            if z[t].min()<.12: continue
            X0,X1=max(0,int(sx[t].min())),min(W,int(sx[t].max())+2);Y0,Y1=max(0,int(sy[t].min())),min(H,int(sy[t].max())+2)
            if X0>=X1 or Y0>=Y1: continue
            ax,ay,bx,by,cx,cy=sx[t[0]],sy[t[0]],sx[t[1]],sy[t[1]],sx[t[2]],sy[t[2]];d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
            if d>=-1e-6: continue        # 裏
            X,Y=np.meshgrid(np.arange(X0,X1)+.5,np.arange(Y0,Y1)+.5);a=((by-cy)*(X-cx)+(cx-bx)*(Y-cy))/d;b=((cy-ay)*(X-cx)+(ax-cx)*(Y-cy))/d;c=1-a-b;w=(a>=0)&(b>=0)&(c>=0)
            if not w.any(): continue
            iz=np.array([a[w],b[w],c[w]])/z[t][:,None];zz=1/iz.sum(0);k=zz<Z[Y0:Y1,X0:X1][w]
            if not k.any(): continue
            iz=(iz*zz)[:,k];zz=zz[k];yi,xi=np.nonzero(w);yi=yi[k]+Y0;xi=xi[k]+X0;pw=iz.T@P[t];n=iz.T@N[t];n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;ax_=np.abs(N[t].mean(0)).argmax();pl=iz.T@PL[t]
            uv=iz.T@U[t] if uvt else pl[:,[2,1] if ax_==0 else [0,2] if ax_==1 else [0,1]]*sc_
            sz=tc[0].shape[0];ar=abs((U[t[1],0]-U[t[0],0])*(U[t[2],1]-U[t[0],1])-(U[t[1],1]-U[t[0],1])*(U[t[2],0]-U[t[0],0])) if uvt else np.linalg.norm(np.cross(P[t[1]]-P[t[0]],P[t[2]]-P[t[0]]))*sc_**2;lv=min(len(tc)-1,max(0,int(round(.5*math.log2(max(ar*sz*sz/max(-d,1e-3),1e-6)))-0)));a_=tc[lv];s_=a_.shape[0];ij=(np.floor(uv*s_).astype(int)%s_);cc=a_[ij[:,1],ij[:,0]]*tint;nm=tm[lv][ij[:,1],ij[:,0]]
            tg=np.array([1.,0,0]) if ax_!=0 else np.array([0,0,1.]);tg=tg-n*(n@tg)[:,None];tg/=np.linalg.norm(tg,axis=1)[:,None]+1e-9;bt=np.cross(n,tg);n=n+tg*((nm[:,:1]*2-1)*m.get('bump',1))+bt*((nm[:,1:2]*2-1)*m.get('bump',1))*(-1 if 0 else 1);n/=np.linalg.norm(n,axis=1)[:,None]
            pp=pw+n*.03;q=np.stack([pp@sr-lo[0],pp@su-lo[1]],-1)*K;qi=np.clip(q.astype(int),0,1401);sh=(D[qi[:,1],qi[:,0]]<pp@sun+.05)|(q<0).any(1)|(q>1401).any(1);l=np.maximum(n@sun,0)*sh;o=iz.T@ao[t];v=(eye-pw);v/=np.linalg.norm(v,axis=1)[:,None];h=v+sun;h/=np.linalg.norm(h,axis=1)[:,None];ro=nm[:,2] if g!='v_kansui' else np.full(len(zz),.1);sp=np.maximum((n*h).sum(1),0)**(2/np.maximum(ro**3,.01))*(1-ro)*1.6*sh
            col=cc*(np.array([3.6,3.1,2.5])*l[:,None]+(np.array([.62,.72,.86])*(.55+.45*n[:,1:2])+np.array([.30,.25,.2])*(.5-.5*n[:,1:2]))*o[:,None]**1.3)+sp[:,None]*np.array([1.,.9,.75]);fg=1-np.exp(-zz/260)[:,None];Z[yi,xi]=zz;C[yi,xi]=col*(1-fg)+np.array([.66,.64,.60])*fg
    C=C.reshape(H//SS,SS,W//SS,SS,3).mean((1,3));C=C*.62;C=C*(2.51*C+.03)/(C*(2.43*C+.59)+.14);return Image.fromarray((np.clip(C,0,1)**(1/2.2)*255).astype('u1'))
if __name__=='__main__':
    S=json.loads(sys.argv[2]);S=S if isinstance(S,list) else [S];im=[scene(s) for s in S];o=Image.new('RGB',(852,397*len(im)))
    for i,q in enumerate(im): o.paste(q,(0,397*i))
    o.save(sys.argv[1])
