"""砂の切り通しの壁：地層・割れ・染み・根・埋まった船と棺を、壁の形に沿って一続きの網で作る（繰り返しの部品は使わない）。
python suna.py <根>   <根>/game/assets/kit/hama_suna.bin と、二つの kit.json へ hama_ の部品を書く。置き場所は suna.json（世界座標）へ
読める事：下ほど古い。潮で締まった灰色の砂 → 貝の層 → 揃って並ぶ古い棺 → 草の生えた昔の地面（黒い筋） → 乱れて小さい新しい棺 → いまの砂。海がこの砂丘を割って、墓が壁になった"""
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hama import *
# 棺と根は、焼いた地面（角を均した後）に合わせる。元の地面のままだと、稜線の物が宙に浮く
KF='hama_suna.bin'; h5=H[::2,::2].astype(float); _FN=ROOT+'/design/fine/shima_hama.npz'; _z=np.load(_FN); h5=_z['h'].astype(float) if 'kubo' in _z and _z['h'].shape==h5.shape else h5;C0=dict(wall='suna_kawaki')
MATS=dict(suna_kawaki=dict(tex='blacksand',scale=.30,bump=1.0,tint=[6.7,6.0,4.9],soil=.9,note='乾いた砂'),suna_shimeri=dict(tex='blacksand',scale=.30,bump=1.1,tint=[3.5,3.0,2.35],soil=.9,note='潮で締まった、湿った砂'),suna_kata=dict(tex='blacksand',scale=.62,bump=1.5,tint=[5.7,5.05,4.05],soil=.9,note='固まって張り出した砂の層。色は壁の砂とほぼ同じで、形と影だけで段に見せる'),suna_kai=dict(tex='blacksand',scale=1.1,bump=1.9,tint=[5.3,4.6,3.6],soil=.9,note='貝殻の層'),suna_kuro=dict(tex='blacksand',scale=.42,bump=1.2,tint=[3.3,2.75,2.05],soil=.7,note='昔の地面。根の残った、湿って暗い砂。色は壁の影と同じくらい'))
def G(x,z):
    x=np.asarray(x,float); z=np.asarray(z,float); a=np.clip((x-X0)/.5,0,h5.shape[1]-1.001); b=np.clip((z-Z0)/.5,0,h5.shape[0]-1.001); i=a.astype(int); j=b.astype(int); a=a-i; b=b-j; A,B,C,D=h5[j,i],h5[j,i+1],h5[j+1,i],h5[j+1,i+1]; return np.where(a+b<1,A+(B-A)*a+(C-A)*b,D+(C-D)*(1-a)+(B-D)*(1-b))
# 地層：世界の高さで水平に近い（ゆるく波打ち、北へ 1.5% 沈む）。(下端の高さ, 材質, 張り出し, 割れの荒さ)
LAY=[(-2,'suna_shimeri',.05,.05),(2.35,'suna_kai',.13,.05),(2.55,'suna_shimeri',.05,.06),(3.55,'suna_kata',.24,.16),(3.80,'suna_shimeri',.04,.05),(4.75,'suna_kata',.17,.13),(4.90,'suna_shimeri',.05,.06),(6.0,'suna_kuro',.07,.05),(6.20,'suna_kawaki',.03,.06),(7.0,'suna_kata',.26,.18),(7.26,'suna_kawaki',.04,.06),(8.15,'suna_kai',.12,.05),(8.32,'suna_kawaki',.04,.07),(9.2,'suna_kata',.20,.15),(9.40,'suna_kawaki',.04,.07),(10.45,'suna_kuro',.07,.05),(10.62,'suna_kawaki',.04,.07),(11.6,'suna_kata',.22,.16),(11.84,'suna_kawaki',.04,.07),(13.0,'suna_kata',.18,.14),(13.2,'suna_kawaki',.04,.08),(20,'',0,0)]
_n=[noise(s_,70+i_) for i_,s_ in enumerate((5.,.9,.32))]; N2=lambda k,x,z:(lambda a,b:map_coordinates(_n[k],[(np.atleast_1d(b)-Z0)/ST,(np.atleast_1d(a)-X0)/ST],order=1,mode='nearest').reshape(a.shape))(*np.broadcast_arrays(np.asarray(x,float),np.asarray(z,float)))
dip=lambda x,z:(z-215)*.015+.28*N2(0,x,z)
rg=np.random.default_rng(7); H3=rg.random((4096,)); hs=lambda a,b:H3[(np.asarray(a,int)*73+np.asarray(b,int)*179)&4095]
class Mod:
    def __init__(s): s.U=[];s.P=[];s.N=[];s.A=[];s.I={};s.n=0
    def add(s,m,P,N,A,I,U=None): s.U.append(np.zeros((len(P),2)) if U is None else np.asarray(U,float));s.P.append(np.asarray(P,float));s.N.append(np.asarray(N,float));s.A.append(np.broadcast_to(np.asarray(A,float),(len(P),)));s.I.setdefault(m,[]).append(np.asarray(I,int).reshape(-1,3)+s.n);s.n+=len(P)
    def flat(s,m,T,A=1.,U=None):   # 角ばった三角の束 [n,3,3]
        T=np.asarray(T,float); n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; s.add(m,T.reshape(-1,3),np.repeat(n,3,0),A,np.arange(len(T)*3),U)
MO={}; N1S=[gaussian_filter(np.random.default_rng(90+s_).normal(size=400),1.5) for s_ in(0,1)]; N1S=[a/a.std() for a in N1S]
def _sm(sd,sc): a=gaussian_filter(np.random.default_rng(sd).normal(size=(len(LAY),420)),(0,sc)); return a/a.std()
THK=[_sm(120+s_,5.) for s_ in(0,1)]; THJ=[_sm(130+s_,1.6) for s_ in(0,1)]
VV=np.arange(-1.0,uc-ub-1.0,.22)   # 列の間隔 22cm
def cols(s):
    """列ごとに、壁の水平距離 e を高さの関数にする"""
    out=[]; es=np.arange(-.3,8.2,.04)
    for v in VV:
        k=int(np.searchsorted(u,ub+v)); c=q[k,:2]; n=NR[k]*(1 if s else -1); r=RE[1 if s else 0,k]+es; hh=G(c[0]+n[0]*r,c[1]+n[1]*r); mx=np.maximum.accumulate(hh); t=int(np.argmax(hh)); out.append((c,n,r[:t+1],mx[:t+1]+np.arange(t+1)*1e-6,hh))
    return out
TAI=('suna_kata','suna_kai','suna_kuro'); PT_,PV_=(0.,.3,.72,1.),(.82,1.,.90,.12)   # 帯の断面：下の角が張り出して影を落とし、上の面は寝て砂へ潜る
def wall(s,M):
    C=cols(s); nc=len(C)
    # 行：層の境目を二重に（下の層の上端と、上の層の下端）。間は 17cm ごと
    R=[]
    for li in range(len(LAY)-1):
        a,b=LAY[li][0],LAY[li+1][0]; k=max(1,int(round((b-a)/.17))); T_=PT_ if LAY[li][1] in TAI else [t/k for t in range(k+1)]; R+=[(a+(b-a)*t,li,t) for t in T_]
    R=[r for r in R if 1.0<r[0]<19]; nr=len(R); P=np.zeros((nr,nc,3)); ok=np.zeros((nr,nc),bool); ao=np.ones((nr,nc))
    base=np.array([C[j][3][0] for j in range(nc)])
    for j,(c,n,r,y,_) in enumerate(C):
        p0=c+n*(r[0]+1.2); dp=float(dip(*p0)); Bd=np.array([l_[0] for l_ in LAY],float); th=np.clip(.80+.62*THK[s][:,j],.10,1.7); jg=.07*THJ[s][:,j]
        for l_ in range(len(LAY)-1):
            if LAY[l_+1][0]-LAY[l_][0]<.5: Bd[l_]=Bd[l_+1]-(Bd[l_+1]-Bd[l_])*th[l_]   # 薄い層は、太い所と消えかける所がある
        Bd=Bd+dp+jg; yy=np.array([Bd[w[1]]+(Bd[w[1]+1]-Bd[w[1]])*w[2] for w in R]); ylo,yhi=y[0]+.05,y[-1]-.04; yc=np.clip(yy,ylo,yhi); e=np.interp(yc,y,r); x_=c[0]+n[0]*e; z_=c[1]+n[1]*e
        sl=(np.interp(np.clip(yc+.16,ylo,yhi),y,r)-np.interp(np.clip(yc-.16,ylo,yhi),y,r))/.32; st=1-np.clip((sl-.55)/.55,0,1); st=st*np.clip((yc-ylo)/.35,0,1)*np.clip((yhi-yc)/.22,0,1)   # 立っている所だけ張り出す。緩い所では土の下へ潜る
        hb=np.array([LAY[w[1]][2] for w in R]); ro=np.array([LAY[w[1]][3] for w in R]); li=np.array([w[1] for w in R]); f=np.array([w[2] for w in R])
        col=j*.22; bk=hs(np.floor(col/(.55+.5*hs(li,s*7+3))+hs(li,s)*9),li+s*31); hard=hb>.15   # 固い層は、幅30〜90cm の塊で欠け落ちる
        rel=hb*np.where(hard,np.where(bk<.30,.12,.75+.5*bk),1.)+ro*(.75*N2(1,x_+yy*.7,z_+li*3.1)+.75*N2(2,x_+yy*1.3,z_-yy))+np.where(hard,0,.045*np.sin(yy*21+3*THJ[s][3,j]))*np.clip(THK[s][5,j]+.6,0,1); tai=np.array([LAY[w[1]][1] in TAI for w in R]); rel-=np.where(tai,0,.035*np.sin(f*np.pi)); rel=np.where(tai,rel*np.interp(f,PT_,PV_)*np.clip(th[li]*1.15,.25,1.25),rel)
        o_=np.clip(rel,.035,.5)*st-.16*(1-st); P[:,j,0]=x_-n[0]*o_; P[:,j,2]=z_-n[1]*o_; P[:,j,1]=yc+np.where(hard,.03*N2(2,x_*1.7,z_*1.7),0); ok[:,j]=(yy>ylo-.2)&(yy<yhi+.2)&(st>.02)
        ab=np.r_[hb[1:]*0,0]; up1=np.array([max([LAY[min(l+1,len(LAY)-2)][2]-LAY[l][2],0]) for l in li]); ao[:,j]=np.clip(1-up1*2.6*np.clip((f-.55)/.45,0,1)**1.5-.30*np.clip(1-(yc-ylo)/.8,0,1)-(rel<.06)*.10,.30,1)
        # 染み：固い層と貝の層の下から、水が垂れて黒ずんだ筋（1.4m で消える）
        top=np.array([LAY[w[1]+1][0] for w in R]); wetb=np.array([LAY[min(w[1]+1,len(LAY)-2)][1] in('suna_kata','suna_kai','suna_kuro') for w in R]); sk=np.clip((N1S[s][j]-.35)/.5,0,1)*np.where(wetb,np.clip(1-(top-np.array([w[0] for w in R]))/(1.1+.6*hs(j//3,s+9)),0,1)**.7,0); ao[:,j]*=1-.52*sk
    # 帯の切れ目：短い切れ端は出さず、端は 1m かけて細くなって砂へ埋まる
    RL=np.array([w[1] for w in R]); RF=np.array([w[2] for w in R])
    for li in range(len(LAY)-1):
        if LAY[li][1] not in TAI: continue
        rr=np.nonzero(RL==li)[0]
        if not len(rr): continue
        g_=ok[rr].all(0); e_=np.diff(np.r_[0,g_.astype(int),0]); A_,B_=np.nonzero(e_==1)[0],np.nonzero(e_==-1)[0]; ok[np.ix_(rr,np.nonzero(~g_)[0])]=False
        for a_,b_ in zip(A_,B_):
            if b_-a_<9: ok[np.ix_(rr,np.arange(a_,b_))]=False; continue
            for j in range(a_,b_):
                t_=min(1.,(min(j-a_ if a_>0 else 99,b_-1-j if b_<nc else 99)+.0)/5.); t_=t_*t_*(3-2*t_)
                if t_<1: n=C[j][1]; y0_=P[rr[0],j,1]; P[rr,j,1]=y0_+(P[rr,j,1]-y0_)*(.25+.75*t_); P[rr,j,0]+=n[0]*.30*(1-t_); P[rr,j,2]+=n[1]*.30*(1-t_)
    # 面。列の間が開き過ぎる・裏返る所は張らない
    Nn=np.zeros_like(P); F=[[] for _ in LAY]
    for a in range(nr-1):
        same=R[a][1]==R[a+1][1]
        for j in range(nc-1):
            if ok[a,j] and ok[a,j+1] and ok[a+1,j] and ok[a+1,j+1]:
                k=[a*nc+j,a*nc+j+1,(a+1)*nc+j,(a+1)*nc+j+1]; F[R[a][1]].append((k,same,j))
    return P,ao,F,R,C
OBI=False
def emit():
    for s in(0,1):
        P,ao,F,R,C=wall(s,None); Q_=P.reshape(-1,3); A_=ao.ravel(); nc=P.shape[1]
        if not OBI: WALLS[s]=(P,C); continue   # 地層の貼り物は出さない（縁が破れた紙に見えた）。棺と根の置き場を決める計算だけに使う
        # 向き：左の壁と右の壁で、面の表が逆
        def tris(k): a,b,c,d_=k; return [(a,c,b),(b,c,d_)] if s==1 else [(a,b,c),(b,d_,c)]
        for seg in range(NSEG):
            lo,hi=seg*SEGC,(seg+1)*SEGC; byl={}
            for li,L_ in enumerate(F):
                for k,same,j in L_:
                    if lo<=j<hi: byl.setdefault((li,same),[]).extend(tris(k))
            for (li,same),T in byl.items():
                T=np.array(T); mt=LAY[li][1]
                p=Q_[T]; ar=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1); T=T[ar>1e-5]
                if not len(T): continue
                M=MO.setdefault(seg,Mod())
                if same:
                    ids,inv=np.unique(T,return_inverse=True); T2=inv.reshape(-1,3); p=Q_[ids]; fn=np.cross(p[T2[:,1]]-p[T2[:,0]],p[T2[:,2]]-p[T2[:,0]]); n=np.zeros_like(p); [np.add.at(n,T2[:,i_],fn) for i_ in range(3)]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; M.add(mt,p,n,A_[ids],T2)
                else: M.flat(mt,Q_[T],np.repeat(.62,len(T)*3))
        WALLS[s]=(P,C)
WALLS={}; SEGC=40; NSEG=int(np.ceil((len(VV)-1)/SEGC))
if __name__=='__main__' or True: emit()
seg_of=lambda v:int(np.clip((v-VV[0])/.22//SEGC,0,NSEG-1))
def surf(v,s,y):
    """壁の面の位置（折れた口からの距離 v、側 s、世界の高さ y）と、外（道）へ向く水平の向き、道に沿う向き"""
    j=int(np.clip(round((v-VV[0])/.22),0,len(VV)-1)); c,n,r,yy,_=WALLS[s][1][j]; e=float(np.interp(y,yy,r)); k=int(np.searchsorted(u,ub+v)); return np.array([c[0]+n[0]*e,y,c[1]+n[1]*e]),np.array([-n[0],0,-n[1]]),np.array([TG[k,0],0,TG[k,1]])
def box(M,m,c,ax,h,A=1.,taper=1.):
    ax=[np.asarray(a,float)/np.linalg.norm(a) for a in ax]; V=[]
    for x in(-1,1):
        for y in(-1,1):
            for z in(-1,1): t=taper if z>0 else 1.; V.append(np.asarray(c)+ax[0]*x*h[0]*t+ax[1]*y*h[1]*t+ax[2]*z*h[2])
    V=np.array(V); T=[]
    for a,b,c_,d_ in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): T+=[(a,b,c_),(a,c_,d_)]
    T=V[np.array(T)]; lg=int(np.argmax(h)); d3=T-np.asarray(c); pr=np.stack([d3@a for a in ax],-1); o1,o2=[i_ for i_ in range(3) if i_!=lg]; off=np.random.default_rng(int(abs(c[0]*917+c[1]*331+c[2]*77)*10)%99991).random(2)*3+2; U=np.empty((len(T),3,2))   # 木の目は長手に通す
    for i_ in range(len(T)): a_=i_//4; b_=o1 if (a_==lg) else (o2 if a_==o1 else o1); U[i_]=np.stack([pr[i_][:,b_]*.8,pr[i_][:,lg if a_!=lg else o2]*.8],-1)+off
    if np.dot(np.cross(ax[0],ax[1]),ax[2])<0: T=T[:,::-1]; U=U[:,::-1]
    M.flat(m,T,A,U.reshape(-1,2))
def tube(M,m,pts,rad,k=4,A=.9):
    pts=np.asarray(pts,float); n=len(pts); t=np.gradient(pts,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; ref=np.array([.31,.2,.93]); a=np.cross(t,ref); a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9; b=np.cross(t,a); th=np.arange(k)*2*np.pi/k; R_=(a[:,None]*np.cos(th)[None,:,None]+b[:,None]*np.sin(th)[None,:,None]); P=pts[:,None]+R_*np.asarray(rad)[:,None,None]; I=[]
    for i_ in range(n-1):
        for j in range(k): p,q_,r,s=i_*k+j,i_*k+(j+1)%k,(i_+1)*k+j,(i_+1)*k+(j+1)%k; I+=[(p,q_,r),(q_,s,r)]
    Lc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]; U=np.stack(np.broadcast_arrays(np.arange(k)[None,:]*.12+2,Lc[:,None]*.8+2),-1); M.add(m,P.reshape(-1,3),R_.reshape(-1,3),A,I,U.reshape(-1,2))
UP=np.array([0,1.,0]); rot=lambda v,ax,a:v*math.cos(a)+np.cross(ax,v)*math.sin(a)+ax*np.dot(ax,v)*(1-math.cos(a))
g5=np.random.default_rng(21)
def roots():
    # 縁から垂れる根。昔の地面（黒い筋）からも細い根が出る。日の当たる縁に多い
    for s in(0,1):
        P,C=WALLS[s]
        for v in np.arange(1.,uc-ub-6,.30):
            if N2(1,q[int(np.searchsorted(u,ub+v)),0],s*9+200)<-.1: continue
            v+=g5.uniform(-.14,.14); j=int(np.clip(round((v-VV[0])/.22),0,len(VV)-1)); c,n,r,yy,_=C[j]; ytop=yy[-1]; e2=np.interp(ytop-.25,yy,r)
            # 縁＝上から数えて最初に急になる所
            dy=np.diff(yy)/np.diff(r); st=np.where(dy>1.3)[0]
            if not len(st): continue
            y0=yy[st[-1]]+.03; p,o,t=surf(v,s,y0); L_=g5.uniform(.35,1.5)*(1.3 if s else 1); m=7; pts=[p-o*.25+UP*.02,p+o*.12]; d_=o*.5-UP*.6+t*g5.normal(0,.4)
            for i_ in range(m): d_=d_*.72+(-UP*.9+t*g5.normal(0,.55)+o*g5.normal(-.05,.25))*.4; d_/=np.linalg.norm(d_); pts.append(pts[-1]+d_*L_/m)
            for i_ in range(2,len(pts)):   # 壁へめり込ませない
                try: w,_o,_t=surf(v,s,pts[i_][1]); ex=np.dot(pts[i_]-w,o); pts[i_]=pts[i_]+o*max(0,.10-ex)
                except Exception: pass
            r0=g5.uniform(.008,.026); tube(MO.setdefault(seg_of(v),Mod()),'bark',pts,np.linspace(r0,.003,len(pts)),3,.8)
def hull():
    # 折れた舳先の続き：砂に呑まれた舷側。始まりの船と同じ板。右の壁の中を、船の向きのまま通っている
    for v0,s,y0,nn,sg in((4.2,1,3.5,6,1),(9.8,0,5.4,4,-1)):
        M=MO[seg_of(v0)]; p,o,t=surf(v0,s,y0+.5); t=rot(t,UP,.10*sg)
        for i_ in range(nn):
            L_=g5.uniform(1.5,2.7); ce=p+UP*(i_*.27-.5)+t*g5.uniform(-.35,.35)+o*(.05+.11*math.sin(i_*.9+.5)); a=.05*math.sin(i_*2.1); ax=(o*math.cos(.18)+UP*math.sin(.18),UP*math.cos(.18)-o*math.sin(.18),rot(t,o,a+.09*sg)); box(M,'timber_tar' if i_%3 else 'timber_grey',ce,(ax[0],ax[1],ax[2]),(.035,.125,L_),.85); 
            for e_ in(-1,1): box(M,'iron',ce+ax[2]*e_*(L_-.18)+ax[0]*.04,ax,(.012,.03,.03),.9)
        for x_ in(-1.1,.15,1.25): pts=[p+t*x_+UP*yy+o*(.16-.10*yy*yy) for yy in np.linspace(-.9,1.5,6)]; tube(M,'timber_tar',pts,np.linspace(.085,.055,6),5,.8)
def coffin(v,s,y,w,h_,out,roll,yaw,kind=0,m='timber_grey'):
    if s!=2 and KUBO(v): return
    M=MO.setdefault(seg_of(v) if s!=2 else 7+int((v+pi_)/(2*pi_)*3.999),Mod()); p,o,t=surf(v,s,y) if s!=2 else surf2(v,y); o2=rot(o,UP,yaw); t2=np.cross(UP,o2); t2=rot(t2,o2,roll); up=np.cross(o2,t2); ce=p+o2*(out-.8)
    if kind==0: box(M,m,ce,(t2,up,o2),(w/2,h_/2,.8),.9); box(M,m,ce+up*(h_/2+.018)+o2*.03,(t2,up,o2),(w/2+.03,.022,.82),.95); [box(M,'iron',ce+o2*(.8-.10)+t2*x*(w/2+.004)+up*yy*h_*.3,(t2,up,o2),(.008,.014,.014)) for x in(-1,1) for yy in(-1,1)]
    else:   # 開いてしまった棺：小口の板が落ち、中は暗い
        T_=.03
        for a,b,c_,d_ in((0,-h_/2,w/2,T_),(0,h_/2,w/2,T_)): box(M,m,ce+up*b,(t2,up,o2),(c_,d_,.8),.8)
        for x in(-1,1): box(M,m,ce+t2*x*w/2,(t2,up,o2),(T_,h_/2,.8),.8)
        box(M,'blackcut' if 'blackcut' in KM else 'timber_tar',ce+o2*.35,(t2,up,o2),(w/2-T_,h_/2-T_,.02),.25)
        pp,oo,tt=surf(v,s,max(y-1.0,q[int(np.searchsorted(u,ub+v)),2]+.35)) if s!=2 else surf2(v,max(y-1.0,FLOOR+.35)); c3=pp+oo*.35+tt*.2; a3=(tt,rot(UP,tt,.9),rot(oo,tt,.9))
        kado=lambda c_:[c_+a3[0]*x*w/2+a3[2]*z_*h_/2 for x in(-1,1) for z_ in(-1,1)]
        while min(e[1]-float(G(e[0],e[2])) for e in kado(c3))>-.03: c3=c3-oo*.02-UP*.02   # 落ちた蓋は、角を砂に刺す（宙に残さない）
        box(M,m,c3,a3,(w/2,.02,h_/2),.9)
KUBO=lambda v:math.hypot(*(q[int(np.searchsorted(u,ub+v)),:2]-np.array(KC)))<KR+.9
def graves():
    # 古い段：高さの揃った棺が、同じ間合いで、頭をそろえて並ぶ（丁寧に葬った時代）。高さは「貝の層」と「黒い筋」の間
    for i_,v in enumerate(np.arange(25.2,45,1.55)):
        k=int(np.searchsorted(u,ub+v)); 
        for s,yy in((0,7.75),(1,7.65)):
            if (i_+s)%7==5: continue
            p,o,t=surf(v,s,yy); y=yy+float(dip(p[0],p[2]))
            if y<q[k,2]+1.15: continue
            coffin(v,s,y,.56,.38,.22+.10*g5.random(),g5.normal(0,.03),g5.normal(0,.04),1 if (i_*3+s*5)%8==2 else 0)
    # 新しい段：上の砂の中。小さく、傾き、重なり、数が多い（急いで埋めた時代。子の棺が混じる）
    for i_,v in enumerate(np.arange(33.5,53.5,.86)):
        for s in(0,1):
            if g5.random()<.42: continue
            k=int(np.searchsorted(u,ub+v)); y=q[k,2]+g5.uniform(3.6,5.4); y=y+0*v
            if y>WALLS[s][1][int(round((v-VV[0])/.22))][3][-1]-.6: continue
            sc=g5.choice([.55,.7,1.]); coffin(v,s,y,.50*sc,.34*sc,g5.uniform(.10,.55),g5.normal(0,.35),g5.normal(0,.35),1 if g5.random()<.22 else 0,'timber' if g5.random()<.5 else 'timber_grey')
KM=json.load(open(ROOT+'/design/kit.json'))['modules'] and {**json.load(open(ROOT+'/design/kit.json')).get('materials',{})}
pi_=math.pi; FLOOR=float(G(*KC))
def surf2(th,y):
    """窪地の壁：中心から th の向きに出て、地面が y になる所"""
    n=np.array([math.sin(th),math.cos(th)]); r=np.arange(KR-1.2,KR+8,.04); hh=np.maximum.accumulate(G(KC[0]+n[0]*r,KC[1]+n[1]*r)); j=int(np.searchsorted(hh,y)); j=min(j,len(r)-1); return np.array([KC[0]+n[0]*r[j],y,KC[1]+n[1]*r[j]]),np.array([-n[0],0,-n[1]]),np.array([n[1],0,-n[0]])
def takasa(th): n=np.array([math.sin(th),math.cos(th)]); r=np.arange(KR-.5,KR+7,.1); return float(G(KC[0]+n[0]*r,KC[1]+n[1]*r).max())
def kakomi():
    # 窪地を囲む棺。下の段は、頭をそろえ、間合いをそろえ、みな輪の真ん中を向く。上の段は、急いで埋めた小さい物。二つの口と、墓掘りが一つ引き出した所だけが空く
    gr=np.random.default_rng(77); n=27; out=[]
    for i_ in range(n):
        th=-pi_+(i_+.5)*2*pi_/n; p,o,t=surf2(th,FLOOR+2.35); y=FLOOR+2.30+.10*math.sin(th*2+1)
        if takasa(th)<y+.75 or math.hypot(p[0]-KC[0],p[2]-KC[1])>KR+3.2: out.append('口'); continue
        if abs(((th-ANA+pi_)%(2*pi_))-pi_)<pi_/n: coffin_ana(th,y); out.append('穴'); continue
        coffin(th,2,y,.56,.38,.20+.09*gr.random(),gr.normal(0,.025),gr.normal(0,.03),1 if i_ in(4,17) else 0); out.append('棺')
    for i_ in range(34):
        th=-pi_+(i_+gr.uniform(.2,.8))*2*pi_/34; y=FLOOR+gr.uniform(3.65,5.5)
        if gr.random()<.24 or takasa(th)<y+.6: continue
        p,o,t=surf2(th,y)
        if math.hypot(p[0]-KC[0],p[2]-KC[1])>KR+4.6: continue
        sc=gr.choice([.55,.7,1.]); coffin(th,2,y,.50*sc,.34*sc,gr.uniform(.10,.50),gr.normal(0,.33),gr.normal(0,.30),1 if gr.random()<.2 else 0,'timber' if gr.random()<.5 else 'timber_grey')
    print('輪',' '.join(out))
ANA=float(os.environ.get('ANA','.23'))
def coffin_ana(th,y):
    # 引き出された跡：暗い四角い穴と、上だけ残った枠の板
    M=MO.setdefault(7+int((th+pi_)/(2*pi_)*3.999),Mod()); p,o,t=surf2(th,y); ce=p-o*.02; box(M,'blackcut' if 'blackcut' in KM else 'timber_tar',ce+o*.03,(t,UP,o),(.30,.21,.02),.12); box(M,'timber_grey',ce+UP*.24+o*.05,(t,UP,o),(.36,.022,.09),.8); box(M,'timber_grey',ce-t*.33+o*.04,(t,UP,o),(.022,.22,.07),.7)
def hori_ato():
    # 墓掘りの手もと：掘り上げた湿った砂の山が二つと、棺の端の脇の、掘りかけの黒い窪み（低い縁で囲む）
    M=MO.setdefault(11,Mod()); gr=np.random.default_rng(91)
    def yama(cx,cz,rx,rz,h,m,ph,ana=0.,n=30,k=10):
        f=lambda a,b:float(N2(1,np.array([a*3.1+ph]),np.array([b*3.1+210]))[0]); W=[]
        for i_ in range(k+1):
            t=i_/k; row=[]
            for j in range(n):
                q_=2*math.pi*j/n; c_,s_=math.cos(q_),math.sin(q_); e=1+.12*f(c_*.8,s_*.8)+.06*f(c_*2.2+5,s_*2.2); x=cx+c_*rx*t*e; z=cz+s_*rz*t*e; g=float(G(x,z))
                y=h*((1-t)**1.25+.05*f(x*2,z*2)*(1-t)) if not ana else h*math.exp(-((t-.72)/.17)**2)+.012-.03*(t>.97)
                row.append((x,g+y-.03*(t>.99),z))
            W.append(row)
        W=np.array(W); P=W.reshape(-1,3); T=[]
        for i_ in range(k):
            for j in range(n): a,b,c,d=i_*n+j,i_*n+(j+1)%n,(i_+1)*n+j,(i_+1)*n+(j+1)%n; T+=[(a,b,d),(a,d,c)]
        T=np.array(T); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); sg=np.sign(fn[:,1].sum()); T=T if sg>0 else T[:,[0,2,1]]; nn=np.zeros_like(P); [np.add.at(nn,T[:,i_],fn*sg) for i_ in range(3)]; nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        if ana: ri=np.repeat(np.arange(k+1),n)[T].max(1); M.add('suna_kuro',P,nn,np.repeat(np.linspace(.35,1,k+1),n),T[ri<=int(k*.62)]); M.add(m,P,nn,.95,T[(ri>int(k*.62))&(ri<=k-2)]); M.add('suna_kawaki',P,nn,.92,T[ri>k-2])
        else: ri=np.repeat(np.arange(k+1),n)[T].max(1); u_=.45+.20*np.sin(np.arange(len(T))%(2*n)/(2*n)*2*math.pi*3+ph); M.add(m,P,nn,1.,T[ri<=k*u_]); M.add('suna_kawaki',P,nn,np.repeat(np.linspace(1,.88,k+1),n),T[ri>k*u_])      # 頂は掘ったばかりで湿り、裾は乾いて周りの砂へ馴染む
    X_,Z_=KC; yama(X_-.15,Z_-1.75,.98,.80,.55,'suna_shimeri',1.); yama(X_+.95,Z_-1.45,.52,.44,.24,'suna_shimeri',7.); yama(X_+.42,Z_+.86,.74,.52,.13,'suna_shimeri',4.,ana=1.)
    for _ in range(9):      # 崩れた塊
        a=gr.uniform(0,6.28); r_=gr.uniform(.9,1.5); x=X_-.1+math.cos(a)*r_; z=Z_-1.7+math.sin(a)*r_*.8; s_=gr.uniform(.035,.085); v=np.array([(x+gr.normal(0,s_*.8),float(G(x,z))+s_*.5+gr.normal(0,s_*.6),z+gr.normal(0,s_*.8)) for _ in range(4)]); T=v[np.array([(0,1,2),(0,2,3),(0,3,1),(1,3,2)])]; M.flat('suna_shimeri',np.concatenate([T,T[:,::-1]]),.9)
roots(); graves(); kakomi(); hori_ato()   # hull()：砂に呑まれた舷側の板は、薄い板が宙に浮いて見えたので外した
def pack(M,o,org):
    P=np.concatenate(M.P)-org; N=np.concatenate(M.N); A=np.concatenate(M.A); U=np.clip(np.round(np.concatenate(M.U)/8*65535),0,65535).astype('<u2'); assert len(P)<65535,len(P); I=[]; gg=[]
    for m,L_ in M.I.items(): t=np.concatenate(L_).ravel(); gg.append([m,len(I),len(t)]); I+=t.tolist()
    N=np.clip(np.round(np.c_[N,A]*127),-127,127).astype('i1'); b=P.astype('<f4').tobytes()+N.tobytes()+U.tobytes()+np.array(I,'<u2').tobytes(); b+=b'\0'*((-len(b))%4); return b,dict(f=KF,mat=gg[0][0],v=len(P),i=len(I),o=o,r=round(float(np.linalg.norm(P,axis=1).max()),2),uv=1,g=gg),[round(float(v),2) for v in 2*np.abs(P).max(0)]
def parts():
    b=b'';J={};D={};PUT=[]
    for k,M in MO.items():
        P=np.concatenate(M.P); org=np.array([(P[:,0].min()+P[:,0].max())/2,P[:,1].min(),(P[:,2].min()+P[:,2].max())/2]); d_,e_,bb=pack(M,len(b),org); b+=d_; n='hama_suna_%d'%k; J[n]=e_; D[n]=dict(size=bb,origin='',material=e_['mat'],tris=e_['i']//3,col=[],plat=[],built=True,file=KF,bbox=bb); PUT.append(dict(m=n,x=round(org[0]+CX,3),y=round(org[1],3),z=round(org[2]+CZ,3),a=0))
    return b,J,D,PUT
def swap(p,d): open(p+'.tmp','wb' if isinstance(d,bytes) else 'w').write(d); os.replace(p+'.tmp',p)
def main():
    """便へ渡す：../bin/hama_kit.json と ../bin/hama_suna.bin（部品表へは村の班の焼きが足す）"""
    b,J,D,PUT=parts(); B_=os.path.dirname(os.path.abspath(__file__))+'/../bin/'; swap(B_+KF,b); swap(B_+'hama_kit.json',json.dumps(dict(kit=J,modules=D,materials=MATS,files={KF:'game/assets/'+KF}),ensure_ascii=False,separators=(',',':')))
    json.dump(PUT,open(os.path.dirname(os.path.abspath(__file__))+'/suna.json','w'),ensure_ascii=False,indent=0); print(len(J),'部品',sum(e['i']//3 for e in J.values()),'三角',len(b)//1024,'KB',{k:e['v'] for k,e in J.items()})
if __name__=='__main__': main()
