"""土地の量の地図：build/world.npz ＋ game/assets/world/index.json ＋ 部品の形 → game/assets/world/eco.bin・perch.bin（docs/28 §3）。約20秒。
草木（game/js/flora.js）は、この量と種類ごとの住みかの条件だけで生える。置き場所の表は無い。
  4m 格子 1281²、8bit：水・塩・土・人・日・風（日と風は 8m の目）
  perch.bin 上がり目：部品ごとの、土の溜まる段と、物が垂れる縁（部品の中の位置）
塩は「まだ誰も葬っていない時」の量。遊んでいる間に、葬った人ごとの輪がこれを下げる（flora.js）。
使い方：python tools/eco.py [--root 読む世界（既定は、この道具の一つ上）] [--out フォルダ（既定は、その世界の game/assets/world）] [--view 画の置き場]。地形・拠点・部品の形が変わったら回し直す"""
import numpy as np,json,os,sys,zlib,ctypes,subprocess,time,tempfile
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,distance_transform_edt,zoom,maximum_filter,minimum_filter,map_coordinates,uniform_filter,binary_erosion
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=next((b for a,b in zip(sys.argv,sys.argv[1:]) if a=='--root'),HERE+'/..'); ARG=lambda n,d=None:next((b for a,b in zip(sys.argv,sys.argv[1:]) if a==n),d); OUT=ARG('--out',ROOT+'/game/assets/world'); T0=time.time(); sys.path.insert(0,ROOT+'/tools')
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
WIND=np.array([.8,.5]); WIND/=np.hypot(*WIND); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN)
Z=np.load(ROOT+'/build/world.npz'); 
b_=np.frombuffer(zlib.decompress(open(ROOT+'/game/assets/world/height.bin','rb').read(),-15),np.uint8); n2_=2561*2561; z_=b_[:n2_].astype(np.int64)|(b_[n2_:2*n2_].astype(np.int64)<<8); d_=((z_>>1)^-(z_&1)).reshape(2561,2561); h2=((np.cumsum(np.cumsum(d_,0),1)&65535)/65535*640-64).astype(np.float32)   # 配っている高さ（村の段や石垣も入っている）
path=Z['path'].astype(np.float32); reg=Z['reg'][::2,::2].astype(np.float32); low=zoom(Z['low'],2,order=0)[:1281,:1281]; high=zoom(Z['high'],2,order=0)[:1281,:1281]
low=np.pad(low,((0,1281-low.shape[0]),(0,1281-low.shape[1])),'edge'); high=np.pad(high,((0,1281-high.shape[0]),(0,1281-high.shape[1])),'edge')
I=json.load(open(ROOT+'/game/assets/world/index.json')); N=1281; H=2560
h=gaussian_filter(h2,.8)[::2,::2]; X,Zz=np.meshgrid(np.arange(N)*4.-H,np.arange(N)*4.-H); rg=reg.argmax(-1)
def noise(f,seed):
    g=np.random.default_rng(seed).random((96,96)).astype(np.float32); return map_coordinates(g,[(Zz+H)*f%94,(X+H)*f%94],order=1)
# ---- 水：雨の集まり（窪みを埋めて、低い方へ分けて流す）
C=r'''
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct{float z;int i;}Q; static Q*q;static int n;
static void push(float z,int i){int k=n++;while(k){int p=(k-1)/2;if(q[p].z<=z)break;q[k]=q[p];k=p;}q[k].z=z;q[k].i=i;}
static Q pop(){Q r=q[0],l=q[--n];int k=0;for(;;){int c=2*k+1;if(c>=n)break;if(c+1<n&&q[c+1].z<q[c].z)c++;if(q[c].z>=l.z)break;q[k]=q[c];k=c;}q[k]=l;return r;}
static float*KZ;static int cmp(const void*a,const void*b){float x=KZ[*(int*)a],y=KZ[*(int*)b];return x<y?1:x>y?-1:0;}
void flow(float*h,float*f,float*A,int W,float sea){int M=W*W;char*d=calloc(M,1);q=malloc(sizeof(Q)*(M+9));n=0;int D[8]={-1,1,-W,W,-W-1,-W+1,W-1,W+1};
 for(int i=0;i<M;i++){f[i]=h[i];int x=i%W,y=i/W;if(x==0||y==0||x==W-1||y==W-1||h[i]<sea){d[i]=1;push(h[i],i);}}
 while(n){Q a=pop();int x=a.i%W,y=a.i/W;for(int k=0;k<8;k++){int j=a.i+D[k];if(j<0||j>=M||abs(j%W-x)>1||d[j])continue;d[j]=1;if(f[j]<=f[a.i])f[j]=f[a.i]+1e-4f;push(f[j],j);}}
 int*o=malloc(4*M);for(int i=0;i<M;i++){o[i]=i;A[i]=1;}KZ=f;qsort(o,M,4,cmp);
 for(int u=0;u<M;u++){int i=o[u],x=i%W;if(h[i]<sea)continue;float w[8],s=0;for(int k=0;k<8;k++){int j=i+D[k];w[k]=0;if(j<0||j>=M||abs(j%W-x)>1)continue;float g=(f[i]-f[j])/(k<4?1.f:1.4142f);if(g>0){w[k]=powf(g,1.3f)*(k<4?1.f:.7f);s+=w[k];}}if(s>0)for(int k=0;k<8;k++)if(w[k]>0)A[i+D[k]]+=A[i]*w[k]/s;}
 free(d);free(q);free(o);}
/* 風：風上へ辿り、海からの距離と、間の高まりで弱まるしぶき／さえぎり */
void wind(float*h,float*sp,float*ex,int W,float wx,float wz,float sea){for(int y=0;y<W;y++)for(int x=0;x<W;x++){int i=y*W+x;float hh=h[i],up=-1e9f,m=0;int hit=0;for(int k=1;k<130;k++){float X=x-wx*k,Y=y-wz*k;if(X<0||Y<0||X>W-1||Y>W-1){if(!hit)m=fmaxf(m,expf(-k*4/150.f));break;}int j=(int)(Y+.5f)*W+(int)(X+.5f);float a=(h[j]-hh-1.2f)/(k*4.f);if(k<60&&a>up)up=a;if(!hit&&h[j]<sea){float r=fmaxf(0,hh-6)/34.f;m=expf(-k*4/150.f)*expf(-r*r)*expf(-fmaxf(0,up)*3.f);hit=1;break;}}sp[i]=m;ex[i]=up;}}
'''
d_=tempfile.mkdtemp(); open(d_+'/e.c','w').write(C); subprocess.run(['gcc','-O2','-shared','-fPIC','-o',d_+'/e.so',d_+'/e.c','-lm'],check=True); L=ctypes.CDLL(d_+'/e.so'); P=lambda a:a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); F=ctypes.c_float
hc=np.ascontiguousarray(h,np.float32); fill=np.zeros_like(hc); A=np.zeros_like(hc); L.flow(P(hc),P(fill),P(A),N,F(-.6)); sp=np.zeros_like(hc); ex=np.zeros_like(hc); L.wind(P(hc),P(sp),P(ex),N,F(WIND[0]),F(WIND[1]),F(.2)); log('流れと風')
gz,gx=np.gradient(h,4.); sl=np.hypot(gx,gz); s2=np.hypot(*np.gradient(h2,2.)); s2=minimum_filter(s2,3)[::2,::2]; sl=np.where(s2<.12,np.minimum(sl,s2*1.6+.05),sl)   # 段々の踏み面は平ら：隣の石垣の傾きを、土と水に持ち込まない
ny=1/np.sqrt(1+sl*sl); twi=np.log(A*4/(sl+.03)); conc=(gaussian_filter(h,2.)-h)+(gaussian_filter(h,6.)-h)*.35; hy=np.maximum(0,h-high)
wet0=np.array([.30,.58,.36,.16,.60,.34])[rg]                                                # 地方の雨と霧
W=wet0+.42*S(4.6,9.5,twi)-.10+.16*np.clip(conc/1.2,-1,1)+.16*S(.0,.5,fill-h)-.22*S(.25,.9,sl)+.22*np.exp(-hy/1.8)*S(-.4,.3,h-low); W+=.10*(noise(1/46,3)-.5); W=np.clip(gaussian_filter(W,.6),0,1)
# ---- 塩：潮のかかる高さ・しぶき・世界を覆う塩・葬られていない人。湧き水と、誰も死ななかった窪みだけ薄い
face0=np.clip((-gx*SUN[0]+SUN[1]-gz*SUN[2])*ny/.62,0,1); S1=1/(1+np.exp(np.clip((h-high-1.5)/1.4,-40,40))); rw=reg[...,:6]/np.maximum(reg[...,:6].sum(-1,keepdims=True),1e-6)
#      白塩 葦 王都 炉浜 裂け目 霜。地面の白い殻は .42〜.74 で広がる（terrain.js）：白塩だけが、丘の上まで一面に白い。ほかの土地の殻は、潮と、葬られていない人のまわりだけ
B0=(rw*np.array([.79,.28,.35,.44,.35,.33],np.float32)).sum(-1); wh=np.clip((B0-.42)/.37,0,1)*(rg==0)   # wh＝白塩らしさ
base=B0*np.exp(-hy/np.where(rg==0,900,420))-wh*(.11*S(.5,1.5,conc)+.24*S(.66,.90,W)+.10*S(.25,.05,face0))+.10*(noise(1/120,5)-.5)+.08*(noise(1/34,6)-.5); salt=np.maximum(base,S1)+np.where(rg==0,.10,.34)*sp*(1-S1)
if '--salt' in sys.argv and sys.argv[sys.argv.index('--salt')+1]=='mae':   # 逃げ道：便1の時の数（docs/28 §8）
    base=np.array([.50,.34,.40,.44,.40,.34])[rg]*np.exp(-hy/420)+.10*(noise(1/120,5)-.5)+.08*(noise(1/34,6)-.5); salt=np.maximum(base,S1)+.34*sp*(1-S1); OLD=1
else: OLD=0
dead=np.zeros_like(h); homes=[]
for s in I['sites']:
    for f in s.get('foes',[]): homes.append((s['x']+f.get('x',0),s['z']+f.get('z',0),1.6 if str(f.get('k','')).startswith('boss') else 1.))
for x,z,k in homes:
    R=7*k; i,j=int((x+H)/4),int((z+H)/4); r=int(3*R/4)+1; a,b,c,d=max(0,j-r),min(N,j+r+1),max(0,i-r),min(N,i+r+1); dead[a:b,c:d]=np.maximum(dead[a:b,c:d],k*np.exp(-((X[a:b,c:d]-x)**2+(Zz[a:b,c:d]-z)**2)/(2*R*R)))
salt+=np.where((rg==0)&(OLD==0),.06,.17)*dead; salt=np.where((rg==0)&(h>high+1.5)&(OLD==0),np.minimum(salt,.82),salt)   # 白塩の陸は .82 で止める。それより上では、枯れた草の株も立たない
land=h>high+.6; dd=distance_transform_edt(~(dead>.25))*4; q=S(.5,.95,W)*(ny>.86)*land*(dd>26)*(salt<.75)*(.6+.4*noise(1/80,9)); pick=[]; Q_=q.copy()    # 窪み：水が集まり、近くに誰も居ない所を、互いに離して選ぶ
for _ in range(260):
    k=int(Q_.argmax()); 
    if Q_.flat[k]<.10: break
    j,i=divmod(k,N); pick.append((i*4.-H,j*4.-H,float(Q_[j,i]))); r=24; Q_[max(0,j-r):j+r+1,max(0,i-r):i+r+1]=0
fresh=np.zeros_like(h); G=np.random.default_rng(4)
for x,z,_ in pick:
    R=G.uniform(7,17); i,j=int((x+H)/4),int((z+H)/4); r=int(3*R/4)+1; a,b,c,d=max(0,j-r),min(N,j+r+1),max(0,i-r),min(N,i+r+1); fresh[a:b,c:d]=np.maximum(fresh[a:b,c:d],np.exp(-((X[a:b,c:d]-x)**2+(Zz[a:b,c:d]-z)**2)/(2*R*R)))
near=np.zeros_like(h)
for s in I['sites']:
    if s.get('kind') in('secret','nature'): continue
    R=min(70,s.get('r',40))*.75; i,j=int((s['x']+H)/4),int((s['z']+H)/4); r=int(R/4)+2; a,b,c,d=max(0,j-r),min(N,j+r+1),max(0,i-r),min(N,i+r+1); near[a:b,c:d]=np.maximum(near[a:b,c:d],S(1.1,.4,np.hypot(X[a:b,c:d]-s['x'],Zz[a:b,c:d]-s['z'])/R))
W=np.clip(W+.12*near*(sl<.3),0,1)   # 屋根の雨だれ・溝・井戸
salt=np.clip(salt*(1-.85*fresh)-.10*S(.75,.98,W)*(h>high+2),0,1); W=np.clip(W+.25*fresh,0,1); log('窪み',len(pick),'人',len(homes))
# ---- 土：緩い所と窪みに溜まり、尾根と急な所で剥げる。砂と溶岩は薄い
D=np.array([.50,.88,.70,.34,.55,.50])[rg]*S(.95,.28,sl)+.25*np.clip(conc/1.0,-1,.8)-.25*S(.5,2.2,-conc); D=np.clip(D+.12*(noise(1/28,11)-.5)+.18*near*(sl<.3),0,1)
# ---- 日：日の当たる向き。焼いた影（この格子で掃く）の中は暗い
dr=4*np.sqrt(2)*SUN[1]/np.hypot(SUN[0],SUN[2]); sh=np.full((N,N),-60.,np.float32)
for j in range(1,N): sh[j,:-1]=np.maximum(np.maximum(h[j-1,1:],sh[j-1,1:])-dr,-60)
face=np.clip((-gx*SUN[0]+SUN[1]-gz*SUN[2])*ny/.62,0,1); sun=np.clip(face*S(3.,-1.,sh-h)*.8+.2-.25*np.clip(gaussian_filter(h,3)-h,0,2)/2,0,1)
wind=np.clip(.25+.55*S(.22,-.08,ex)+.25*S(-.2,1.4,-conc)+.15*S(20,160,h),0,1)
# ---- 人：道のまん中 1、きわは半分。拠点は、毎日歩いた分だけ
p4=np.maximum(path[::2,::2],gaussian_filter(path,1.)[::2,::2]); hum=np.clip(p4*1.15,0,1)
hum=np.clip(np.maximum(hum,.34*near*(.6+.8*noise(1/14,13))),0,1); log('土・日・風・人')
# ---- 人が決めた細かい量：design/regions/**/niwa.json（湧き水・沢・しぶき・畑・踏まれる所）。塩だけは 4m の目へ重ね、ほかは細かいまま perch.bin の頭に付けて、草木が直に読む
import glob
OVER=[]
for f_ in sorted(glob.glob(ROOT+'/design/regions/**/niwa.json',recursive=True)):
    n_=json.load(open(f_))
    for kd_ in('springs','streams','spray','fields','trodden','trodden_spots','never'):
        for p_ in n_.get(kd_,[]):
            if not isinstance(p_,dict): continue
            pts=p_.get('pts') or [[p_['x'],p_['z'],p_.get('y',0)]]; w_=p_.get('w',0)/2+.8 if p_.get('pts') else p_.get('r',2); OVER.append(dict(p=[[round(float(v),2) for v in (list(q)+[0,0])[:3]] for q in pts],r=round(float(w_),2),**{k:p_[k] for k in 'WDHLF' if k in p_},**({'n':1} if kd_=='never' else {})))
            if 'S' in p_:
                Q=np.array([q[:2] for q in pts],float); i0,i1=int((Q[:,0].min()+H)/4)-6,int((Q[:,0].max()+H)/4)+7; j0,j1=int((Q[:,1].min()+H)/4)-6,int((Q[:,1].max()+H)/4)+7; gx_,gz_=X[j0:j1,i0:i1],Zz[j0:j1,i0:i1]; d_=np.full(gx_.shape,1e9)
                for a_,b_ in zip(Q,Q[1:] if len(Q)>1 else Q): e_=b_-a_; t_=np.clip(((gx_-a_[0])*e_[0]+(gz_-a_[1])*e_[1])/max(1e-6,e_@e_),0,1); d_=np.minimum(d_,np.hypot(gx_-a_[0]-e_[0]*t_,gz_-a_[1]-e_[1]*t_))
                salt[j0:j1,i0:i1]=np.clip(salt[j0:j1,i0:i1]+p_['S']*S(1.5,.4,d_/max(2.6,w_)),0,1)
log('人が決めた量',len(OVER))
sea=h<low-2; Q6=lambda v:np.where(sea,0,np.round(np.round(np.clip(v,0,1)*31)*255/31)).astype(np.uint8); ch=[Q6(W),np.where(sea,255,Q6(salt)).astype(np.uint8),Q6(D),Q6(hum)]; c8=[np.repeat(np.repeat(np.round(np.clip(v[::2,::2],0,1)*15)*17,2,0),2,1)[:N,:N].astype(np.uint8)*(~sea) for v in(sun,wind)]
# ---- 部品の上がり目。上から見た高さの図で、土の溜まる平らな所（隣に高い壁があれば優先）と、落ちる縁を拾う
import bake_gi; GE=bake_gi.geo();  SKIP=('tree','branch','greyrock','pine','willow','mangrove','roots','net','rope','grave','bones'); PC=[]; names=[]; R=np.random.default_rng(3); GROW={k:v['grow'] for k,v in json.load(open(ROOT+'/design/kit.json'))['modules'].items() if v.get('grow')}; used=list(dict.fromkeys(I['kinds']+list(GROW)))   # 造形班が付けた「生えてよい点」があれば、棚・屋根・軒はそれに従う
for k in used:
    if k not in GE or k.startswith(SKIP): continue
    V,J,_=GE[k]; J=np.asarray(J).reshape(-1,3); T=V[J].astype(np.float64); ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)
    lo,hi=V.min(0),V.max(0)
    # 頭の上：地面から浮いた台・棚・網・綱の、いちばん低い所。下の草は、それより高く伸びない（種類6。25cm の目）
    LOWP=[]; wx,wz=hi[0]-lo[0],hi[2]-lo[2]
    if .25<max(wx,wz)<40 and hi[1]>.12 and not k.startswith(('cliff','face','coast','stack','boulder','rock','slab','mossrock','greyrock','log','stump','grave','bones')):
        n6=int(min(90000,max(6000,ar.sum()*260))); t6=R.choice(len(T),n6,p=ar/ar.sum()); u,v=R.random((2,n6)); w=u+v>1; u[w],v[w]=1-u[w],1-v[w]; q6=T[t6,0]*(1-u-v)[:,None]+T[t6,1]*u[:,None]+T[t6,2]*v[:,None]; q6=q6[(q6[:,1]>-.3)&(q6[:,1]<2.4)]
        if len(q6): 
            g6=np.floor(q6[:,[0,2]]/.25).astype(int); key=g6[:,0]*100000+g6[:,1]; o6=np.lexsort((q6[:,1],key)); _,f6=np.unique(key[o6],return_index=True); 
            for i6 in o6[f6]:
                if q6[i6,1]>=.10: LOWP.append(((g6[i6,0]+.5)*.25,max(0,q6[i6,1]),(g6[i6,1]+.5)*.25,6,0,0,0))
    if hi[1]<.7 or max(hi[0]-lo[0],hi[2]-lo[2])<.9 or max(hi[0]-lo[0],hi[2]-lo[2])>90:
        if LOWP: names.append(k); PC.append(np.array(LOWP,float))
        continue
    c=.16 if max(hi[0]-lo[0],hi[2]-lo[2])<14 else .3; n=int(min(220000,max(30000,ar.sum()/c/c*14,ar.sum()*320 if k in GROW else 0))); t=R.choice(len(T),n,p=ar/ar.sum()); u,v=R.random((2,n)); w=u+v>1; u[w],v[w]=1-u[w],1-v[w]; q=T[t,0]*(1-u-v)[:,None]+T[t,1]*u[:,None]+T[t,2]*v[:,None]
    g=((q[:,[0,2]]-lo[[0,2]])/c).astype(int)+2; sh_=tuple(g.max(0)+3); M=np.full(sh_,-1e3); np.maximum.at(M,(g[:,0],g[:,1]),q[:,1]); ok=M>-900
    mx5=maximum_filter(M,5); near_=sum((np.abs(np.roll(M,(a,b),(0,1))-M)<c*1.5).astype(int) for a in(-1,0,1) for b in(-1,0,1)); flat=ok&(near_>=6)&(M>max(.35,lo[1]+.35))
    big=uniform_filter(flat.astype(float),5)>.5; cre=flat&(mx5-M>.35); sna='suna' in k; edge=ok&(M-minimum_filter(M,3)>(.5 if sna else .9))&(M>(.6 if sna else 1.3))&(uniform_filter(flat.astype(float),3)>.3)
    out=[]; area=flat.sum()*c*c; cliffy=k.startswith(('cliff','face','coast','stack'))
    def take(mask,m,ty):
        a=np.argwhere(mask)
        if not len(a): return
        for i in R.permutation(len(a))[:m]:
            x,z=a[i]; n_=(0,1,0)
            if ty==2:   # 落ちる向き
                w_=M[x-1:x+2,z-1:z+2]; dx,dz=np.mgrid[-1:2,-1:2]; f=(w_<M[x,z]-(.35 if sna else .7))
                if not f.any(): continue
                a_,b_=(dx*f).sum(),(dz*f).sum(); l_=np.hypot(a_,b_)
                if l_<.1: continue
                n_=(a_/l_,0,b_/l_)
            out.append((lo[0]+(x-2+.5)*c,M[x,z],lo[2]+(z-2+.5)*c,ty,*n_))
    if k in GROW:
        for g_ in GROW[k]:
            ty={'foot':3,'crack':1,'ledge':1,'roof':0,'eave':2}.get(g_[7],0); ty=4 if g_[7]=='crack' and abs(g_[4])<.6 else ty; out.append((*g_[:3],ty,*g_[3:6]))
    else: take(cre,int(min(26,4+cre.sum()*c*c*3)),1); take(flat&big&~cre,int(min(30,area*1.2)),0); take(edge,int(min(70 if sna else 22,edge.sum()*c*.9)),2)
    # 石段：踏み面と蹴上げの隅（種類7）。土と水が溜まり、苔と小さな花が付く
    if 'dan_' in k or 'stairs' in k or 'kaidan' in k:
        c7=.10; g7=((q[:,[0,2]]-lo[[0,2]])/c7).astype(int)+2; M7=np.full(tuple(g7.max(0)+3),-1e3); np.maximum.at(M7,(g7[:,0],g7[:,1]),q[:,1]); up7=maximum_filter(M7,5)-M7; f7=(M7>-900)&(up7>.09)&(up7<.6)&(sum((np.abs(np.roll(M7,(a,b),(0,1))-M7)<.05).astype(int) for a in(-1,0,1) for b in(-1,0,1))>=4); a7=np.argwhere(f7)
        for i in R.permutation(len(a7))[:min(170,int(len(a7)*.3))]:
            x,z=a7[i]; w_=M7[x-1:x+2,z-1:z+2]; dx,dz=np.mgrid[-1:2,-1:2]; e7=(w_>M7[x,z]+.06); v7=np.array([-(dx*e7).sum(),0,-(dz*e7).sum()],float); v7/=np.linalg.norm(v7)+1e-6; out.append((lo[0]+(x-2+.5)*c7,M7[x,z],lo[2]+(z-2+.5)*c7,7,*v7))
    # 壁の面：根と蔦が貼り付く所。約50cm 四方の全部が、本当に面から離れていない所だけ。家や塀は、造形班の点（割れ目・足もと・棚）から 1.7m まで。崖の走査は、目が粗いので 5cm まで許す
    if hi[1]>1.5 and (k in GROW or cliffy):
        nn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9; nq=nn[t]; kd=cKDTree(q); tol=.05 if cliffy else .03; rad=.12 if not cliffy else .22; hm=.44 if not cliffy else .9; gp=np.array([g_[:3] for g_ in GROW.get(k,[]) if g_[7]!='roof']); near_g=cKDTree(gp) if len(gp) else None
        ok_=(np.abs(nq[:,1])<.5)&(q[:,1]>.12)&(q[:,1]<14)
        if cliffy: ok_&=nq[:,2]>.2
        elif near_g is None: ok_&=False
        else: ok_&=near_g.query(q)[0]<1.7
        i_=np.nonzero(ok_)[0]; cell=set(); m_=0; gu,gv=np.meshgrid(np.linspace(-.24,.24,4),np.linspace(-.24,.24,4)); gu=gu.ravel(); gv=gv.ravel(); tries=0
        for i in i_:
            u_=tuple(np.floor(q[i]/hm).astype(int))
            if u_ in cell: continue
            tries+=1
            if tries>4000: break
            n_=nq[i]; tv=np.array([-n_[2],0,n_[0]])/(np.hypot(n_[0],n_[2])+1e-9); up_=np.cross(n_,tv); G_=q[i]+gu[:,None]*tv+gv[:,None]*up_; d_2,j_=kd.query(G_)
            if d_2.max()>rad or np.abs((q[j_]-q[i])@n_).max()>tol or (nq[j_]@n_>.6).mean()<.85: continue
            if not cliffy and kd.query(q[i]+n_*np.arange(.8,6,.12)[:,None])[0].min()<.10: continue   # 向かいに壁がある＝家の中
            cell.add(u_); out.append((*(q[i]+n_*max(0,((q[j_]-q[i])@n_).max())),5,*n_)); m_+=1
            if m_>=(260 if not cliffy else 120): break
    out+=LOWP
    if len(out)>2: names.append(k); PC.append(np.array(out,float))
log('上がり目のある部品',len(names),'点',sum(map(len,PC)))
pk=b''
for a in PC: s_=max(.001,float(np.abs(a[:,:3]).max())); r_=np.zeros(len(a),[('p','<i2',3),('t','i1'),('n','i1',3)]); r_['p']=np.round(a[:,:3]/s_*32767); r_['t']=a[:,3]; r_['n']=np.round(np.clip(a[:,4:7],-1,1)*127); pk+=np.float32(s_).tobytes()+r_.tobytes()
# ---- 書き出す：eco.bin＝1281² を 水・塩・土・人・日・風 の順に6枚（各 0〜255＝0〜1、deflate-raw。32段に丸めて小さくする）。perch.bin＝部品の上がり目
def put(n,b): z=zlib.compressobj(9,zlib.DEFLATED,-15); d=z.compress(b)+z.flush(); open(f'{OUT}/.{n}','wb').write(d); os.replace(f'{OUT}/.{n}',f'{OUT}/{n}'); log(n,len(b),'→',len(d))
put('eco.bin',b''.join(v.tobytes() for v in ch+c8)); pk+=b'\0'*(-len(pk)%4); head=json.dumps(dict(v=3,over=OVER,perch=[[k,len(a)] for k,a in zip(names,PC)]),separators=(',',':')).encode(); head+=b' '*(-len(head)%4); put('perch.bin',np.uint32(len(head)).tobytes()+head+pk)
on=(h>high+.3); hi_=h>high+4; log('土地ごとの塩（高い所の中央値・白い殻の割合）','　'.join(f'{n} {np.median(salt[(rg==i)&hi_]):.2f} {100*np.clip((salt[(rg==i)&hi_]-.42)/.32,0,1).mean():.0f}%' for i,n in enumerate(('白塩','葦','王都','炉浜','裂け目','霜')) if ((rg==i)&hi_).any())); log('陸の中央値','　'.join(f'{n} {np.median(v[on]):.2f}' for n,v in(('水',W),('塩',salt),('土',D),('日',sun),('風',wind),('人',hum))),'塩<.3 の割合 %.3f'%(salt[on]<.3).mean())
if ARG('--view'):
    from PIL import Image,ImageDraw; f=np.clip((-gx*.7-gz*.7)*.6+.62,.25,1.); t=[]
    for n,v,c in(('水 W',W,(40,120,255)),('塩 S',salt,(255,250,240)),('土 D',D,(150,95,40)),('日 L',sun,(255,190,60)),('風 F',wind,(120,230,220)),('人 H',hum,(255,80,60))):
        v=np.clip(v,0,1)[...,None]; im=(np.array([38,38,44])*(1-v)+np.array(c)*v)*f[...,None]; im[h<low]=(12,18,28); im=Image.fromarray(im.astype(np.uint8)[::2,::2]); ImageDraw.Draw(im).text((8,8),n.split()[1],fill=(255,255,255)); t.append(np.array(im))
    Image.fromarray(np.vstack([np.hstack(t[:3]),np.hstack(t[3:])])).save(ARG('--view'),quality=88)
