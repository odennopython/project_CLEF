#!/usr/bin/env python3
"""焼いた世界を、遊ぶカメラと同じ所から、番号（地面・部品・敵）の画に写す。画面（ブラウザ）は使わない。画と計算の答え合わせに使う。
  import utsusu; R=utsusu.Sekai(根); g=R.view(x,z,向き,上下) → g['foes']＝敵ごとの見える画素・画の高さ・背の明るさ、g['kata']＝形ごとの見える画素
写す物：焼けた地面（2m と 0.5m）、inst.bin の全部の部品（形そのまま）、敵（立つ体の大きさの棒）、主人公。写さない物：草、霧、布の穴、扉の動き。"""
import sys,os,json,zlib,math,ctypes,subprocess,tempfile; import numpy as np
from scipy.spatial import cKDTree; from scipy.spatial.transform import Rotation
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.dirname(HERE)]
FOV=54.; TY=math.tan(math.radians(FOV/2)); SUN=np.array([.62,.60,-.50],np.float32); SUN/=np.linalg.norm(SUN)
TALL=dict(ashi_kawauso=0.8,backpullers=1.85,bonegull=1,cagebird=1.4,chainworm=4,cindergoat=1.2,cliffeater=2.4,cormorant=1.45,crabhelm=0.55,drifter=1.7,eelbell=1.3,emberbird=0.8,fogtoad=1,frostflea=0.5,frostwolf=1.1,funamushi=0.35,giant=4.6,handcrawler=1.15,headsman=1.72,heron=2.6,holeseal=0.7,hound=1,iciclebat=0.8,kani=0.7,lanternhound=1,leechrope=3,panfrog=1,rimeweaver=1.4,rootman=3.6,saltcrab=1.15,sandfin=1,slagcrab=1,slug=0.75,tickroller=0.75,tiderider=2.35)      # 体の高さ。game/js/creatures*.js の spawn の h から写した（2026-12-24）
KAWARI=dict(anemone=1.69,ashi_sao=1.99,bearer=1.85,beggar=1.64,bellback=1.96,bellowsman=4.23,bogboar=0.92,bogmother=4.83,boneflower=1.96,bonesnake=4.4,boss_ashi_amembo=2.52,boss_ashi_daki=5.4,boss_ashi_doro=3.38,boss_ashi_fue=5.98,boss_ashi_fukurou=2.31,boss_ashi_futakubi=2.75,boss_ashi_futamimi=2.31,boss_ashi_gama=1.9,boss_ashi_hiuchi=2.23,boss_ashi_kabashira=3.38,boss_ashi_kakashi=2.31,boss_ashi_kama=2.49,boss_ashi_kame=1.42,boss_ashi_kawa=3.06,boss_ashi_kiri=3.23,boss_ashi_kuchi=2.4,boss_ashi_manegoe=2.4,boss_ashi_moe=1.52,boss_ashi_moguri=3.03,boss_ashi_mukade=7.2,boss_ashi_nakigo=3.38,boss_ashi_nure=1.98,boss_ashi_orusu=6.9,boss_ashi_sagi=4.42,boss_ashi_shizumi=2.58,boss_ashi_tenbin=2.49,boss_ashi_tsuna=2.15,boss_ashi_tsunoshika=2.28,boss_ashi_ukihitsugi=1.84,boss_ashi_unagi=2.08,boss_ashi_yaso=2.49,boss_kuro_dora=3.2,boss_kuro_futakuchi=2.41,boss_kuro_hachinosu=3.38,boss_kuro_haizakura=5.04,boss_kuro_hakari=2.49,boss_kuro_hatanushi=2.75,boss_kuro_hien=3.17,boss_kuro_hinowa=2.4,boss_kuro_homura=1.9,boss_kuro_kagura=5.75,boss_kuro_kamegame=1.42,boss_kuro_kanatoko=1.84,boss_kuro_kataware=2.49,boss_kuro_kyokaku=1.33,boss_kuro_nozoki=2.4,boss_kuro_okamado=1.9,boss_kuro_omohiki=7.6,boss_kuro_omoto=2.28,boss_kuro_rokkaku=3.12,boss_kuro_sakai=6.44,boss_kuro_saku=2.31,boss_kuro_shiranui=3.03,boss_kuro_sunabashiri=1.9,boss_kuro_susutobi=1.52,boss_kuro_tozuna=2.67,boss_kuro_tsurara=2.4,boss_kuro_yadori=2.07,boss_kuro_yamawari=2.24,boss_kuro_yashiro=2.4,boss_kuro_yuge=2.4,boss_oto_dokumi=2.49,boss_oto_funadaiku=2.85,boss_oto_hakarite=2.4,boss_oto_hanjite=2.49,boss_oto_hikoku=2.58,boss_oto_honeban=1.42,boss_oto_hyoro=1.9,boss_oto_igatamori=3.03,boss_oto_ishikudaki=2.85,boss_oto_kamaban=2.76,boss_oto_kokumori=5.75,boss_oto_kuroko=2.31,boss_oto_menzoroe=2.4,boss_oto_migakare=3.2,boss_oto_minamo=2.38,boss_oto_mizukagami=2.31,boss_oto_mizukatsugi=6.21,boss_oto_mizuyari=4.5,boss_oto_narisokone=1.95,boss_oto_nayose=7.2,boss_oto_netsugyou=3.2,boss_oto_rouban=2.85,boss_oto_sakasa=2.85,boss_oto_senshu=3.06,boss_oto_shironuno=2.49,boss_oto_shitahime=2.52,boss_oto_shujin=2.5,boss_oto_sokosarai=1.95,boss_oto_tsuchimori=2.49,boss_sake_agito=2.31,boss_sake_chochin=3.38,boss_sake_hige=2.4,boss_sake_horiko=1.12,boss_sake_ikari=2.23,boss_sake_kagetsuru=2.75,boss_sake_karaoi=1.35,boss_sake_katahou=2.4,boss_sake_kudaki=1.05,boss_sake_kurageko=2.49,boss_sake_machi=1.61,boss_sake_matagi=7.36,boss_sake_mizuban=2.15,boss_sake_mokuzu=2.31,boss_sake_muna=1.76,boss_sake_nagoriou=2.49,boss_sake_namazu=1.9,boss_sake_naori=2.31,boss_sake_sekimori=5.75,boss_sake_sencho=2.58,boss_sake_sentou=2.31,boss_sake_surechigai=2.23,boss_sake_tachio=6.8,boss_sake_teru=2.4,boss_sake_uke=2.4,boss_sake_umibotoke=3.38,boss_sake_uro=2.67,boss_sake_usuhiki=2.59,boss_sake_uzunomi=2.67,boss_shimo_fukuro=3.9,boss_shimo_gakutai=2.58,boss_shimo_hashiramori=2.38,boss_shimo_honui=1.72,boss_shimo_hoshi=2.4,boss_shimo_kadomori=2.4,boss_shimo_kagee=2.49,boss_shimo_kibasagashi=2.09,boss_shimo_kizuchi=2.67,boss_shimo_kurobi=4.5,boss_shimo_kurotama=1.27,boss_shimo_kyuninme=2.4,boss_shimo_motozuna=7.2,boss_shimo_mukaibi=1.9,boss_shimo_nemurigi=3.38,boss_shimo_nokiba=5.75,boss_shimo_nuite=6.4,boss_shimo_nukumori=1.8,boss_shimo_okurizutsu=2.31,boss_shimo_ooana=1.33,boss_shimo_oshite=6.44,boss_shimo_shigure=2.67,boss_shimo_takiura=2.67,boss_shimo_toketa=3.03,boss_shimo_tomori=2.75,boss_shimo_udegi=3.38,boss_shimo_yomi=3.2,boss_shimo_yukizumi=7.36,boss_shimo_zou=2.41,boss_shio_anchorite=2.15,boss_shio_bellgiant=6.9,boss_shio_captain=3.2,boss_shio_choir=2.49,boss_shio_coffinlord=2.78,boss_shio_cragcrab=2.18,boss_shio_ferryman=2.58,boss_shio_gatekeeper=2.85,boss_shio_gullking=1.9,boss_shio_heron=4.68,boss_shio_houndmaster=1.7,boss_shio_kilnmaster=2.49,boss_shio_lampbearer=2.85,boss_shio_lancer=3.53,boss_shio_melt=1.42,boss_shio_mirage=3.2,boss_shio_netmother=2.85,boss_shio_raker=2.58,boss_shio_ribwarden=1.72,boss_shio_saltbull=2.28,boss_shio_salteater=1.42,boss_shio_sandray=1.6,boss_shio_scribe=2.58,boss_shio_spoonman=2.49,boss_shio_stiltpair=3.64,boss_shio_toller=2.49,boss_shio_twins=2.58,boss_shio_whalecaller=2.67,brinefly=0.39,captain=1.87,chandelier=1.61,chestcrab=0.63,choirtriad=1.69,coralknight=1.71,crabrider=0.8,cranespider=1.82,divingman=1.99,drummer=1.64,dryman=1.64,dugout=1.87,echoray=1.56,flatray=0.92,founder=1.92,glasswing=1.78,gulper=4.2,harpooner=1.92,hunter=1.71,icewyrm=1.25,inkpool=0.79,ironbull=1.56,kilnwalker=1.3,kneeler=5.52,krill=1.64,kuro_futamochi=1.78,kuro_hachi=1.96,kuro_hinawa=1.67,kuro_katawaku=1.99,kuro_rokkaku=2.05,kuro_tako=1.52,kuro_warekane=1.26,kusari=1.69,lamphermit=1.05,lovers=1.99,marshmare=2.35,mosquito=1.96,noble=1.71,oarchain=1.78,obsidian=1.64,owl=2.55,pikewall=1.96,pillarmonk=2.05,rakeman=1.85,ratflood=0.4,ribwalker=1.82,rigger=1.64,rimetree=3.31,ropepair=1.81,royalivy=2.05,salteater=0.86,saltlick=1.1,saltworm=1.05,same=0.95,shroud=2.05,slagblob=1.78,sledger=2.23,smelterarms=1.87,smithpair=1.96,snowdrift=1.15,sporecap=1.69,stilt=2.81,taxman=1.67,tsuribi=1.78,tusker=0.98,vane=1.1,waterrunner=1.33,wheelrider=2.54,widow=1.78)      # 代わりの体で立つ者（主も含む）の高さ。game/js/stand.js の k と sc から写した
FP=np.ctypeslib.ndpointer(np.float32,flags='C'); IP=np.ctypeslib.ndpointer(np.uint16,flags='C'); NP=np.ctypeslib.ndpointer(np.int32,flags='C')
def lib():
    o=os.path.join(tempfile.gettempdir(),'choso_utsusu_%d.so'%int(os.path.getmtime(HERE+'/utsusu.c')))
    if not os.path.exists(o): subprocess.run(['gcc','-O3','-march=native','-shared','-fPIC','-o',o+'.t%d'%os.getpid(),HERE+'/utsusu.c','-lm'],check=True); os.replace(o+'.t%d'%os.getpid(),o)
    L=ctypes.CDLL(o); L.begin.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,FP,NP,FP]; L.mesh.argtypes=[FP,IP,ctypes.c_int,FP,FP,FP,ctypes.c_int]; L.grid.argtypes=[FP,ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,ctypes.c_float,FP,FP,ctypes.c_int]; return L
def pole():      # 立つ体：足もと細く、肩で広く、頭（高さ1、幅は .17）
    r=[(0,.10),(.45,.15),(.78,.20),(.84,.09),(.93,.09),(1.,.02)]; P=[(q*math.cos(a),y,q*math.sin(a)*.7) for y,q in r for a in np.arange(8)*math.pi/4]; J=[]
    for k in range(5):
        for i in range(8): a,b=k*8+i,k*8+(i+1)%8; J+=[(a,b,a+8),(b,b+8,a+8)]
    return np.array(P,np.float32),np.array(J,np.uint16)
class Sekai:
    def __init__(s,R,sekkei=None):
        """sekkei に設計の根を渡すと、埋め草の部品（*_ume.json）と整地を、焼いた時の物から、その設計の物へ差し替える（焼かずに見られる）"""
        W=R+'/game/assets/world/'; s.R=R; s.L=lib(); s.I=I=json.load(open(W+'index.json')); inf=lambda n:zlib.decompress(open(W+n,'rb').read(),-15); und=lambda P:((np.cumsum(np.cumsum(((P>>1)^-(P&1)),-2),-1))&65535)
        b=np.frombuffer(inf('height.bin'),np.uint8).astype(np.int64); N=2561; s.HM=(und((b[:N*N]|(b[N*N:2*N*N]<<8)).reshape(N,N))/65535*640-64).astype(np.float32); f=inf('fine.bin'); n=int(np.frombuffer(f,'<u4',1)[0]); t=np.frombuffer(f,np.uint8,n*2,4).reshape(-1,2); q=np.frombuffer(f,np.uint8,n*4225*2,4+n*2).astype(np.int64)
        s.FH=(und((q[:n*4225]|(q[n*4225:]<<8)).reshape(n,65,65))/65535*640-64).astype(np.float32); s.FI={(int(a),int(c)):k for k,(a,c) in enumerate(t)}
        d=inf('inst.bin'); off=np.frombuffer(d,'<u4',401); D=np.dtype([('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); r=np.frombuffer(d,D,int(off[-1]),1604); T=np.repeat(np.arange(400),np.diff(off)); s.kn=I['kinds']; s.k=r['k'].astype(int); s.C=np.stack([T%20*256-2560+r['x']/65535*256,r['y']/65535*I['yr']+I['yb'],T//20*256-2560+r['z']/65535*256],-1); s.M=(Rotation.from_quat(r['q']/32767.).as_matrix()*(r['s']/8192)[:,None,None]).astype(np.float32); s.sc=r['s']/8192
        s.G={}; B={}
        for fn in('env','kit'):
            for k,e in json.load(open(f'{R}/game/assets/{fn}.json')).items():
                sz=20 if e.get('uv') else 16; m=e.get('f',fn+'.bin'); p=f'{R}/game/assets/{m}'
                if m not in B: B[m]=open(p,'rb').read() if os.path.exists(p) else b''
                if e['o']+e['v']*sz+e['i']*2<=len(B[m]): s.G[k]=(np.frombuffer(B[m],'<f4',e['v']*3,e['o']).reshape(-1,3).astype(np.float32),np.frombuffer(B[m],'<u2',e['i'],e['o']+e['v']*sz).reshape(-1,3).astype(np.uint16))
        if sekkei: s.kaeru(R,sekkei)
        s.rad=np.array([np.linalg.norm(s.G[k][0],axis=1).max() if k in s.G else 0 for k in s.kn]); s.hi=np.array([s.G[k][0][:,1].max() if k in s.G else 0 for k in s.kn]); s.rr=s.rad[s.k]*s.sc; s.hh=s.hi[s.k]*s.sc; s.tr=cKDTree(s.C[:,[0,2]]); s.big=np.nonzero(s.rr>14)[0]; s.P=pole()
        s.F=[]; 
        for q in I['sites']:
            for e in q['foes'] if isinstance(q.get('foes'),list) else []:
                x,z=q['x']+e.get('x',0),q['z']+e.get('z',0); s.F.append((x,q['y']+e['y'] if e.get('y') is not None else None,z,5. if e['k'].startswith('boss') else TALL.get(e['k'],1.78),e['k'],q['id']))
        s.kF=cKDTree(np.array([(a[0],a[2]) for a in s.F])) if s.F else None
    def kaeru(s,R,D):
        import glob
        rd=lambda r:[q for f in sorted(glob.glob(r+'/design/regions/*_ume.json')) for q in json.load(open(f)).get('sites',[])]; old=[(q['x']+b['x'],q['z']+b['z'],b['m']) for q in rd(R) for b in q.get('build') or []]; P=lambda r:next((p for p in(r+'/build/world_tsugi.npz',r+'/build/world.npz') if os.path.exists(p)),None); a,b=np.load(P(R))['h'].astype(np.float32),np.load(P(D))['h'].astype(np.float32); d=b-a; d[np.abs(d)<.02]=0
        ki={k:n for n,k in enumerate(s.kn)}; T=cKDTree(s.C[:,[0,2]]); dead=np.zeros(len(s.C),bool)
        for x,z,m in old:
            c=[i for i in T.query_ball_point((x,z),.12) if s.kn[s.k[i]]==m and not dead[i]]
            if c: dead[c[0]]=1
        s.HM=s.HM+d
        for (i,j),k in s.FI.items():
            q=d[j*16:j*16+17,i*16:i*16+17]
            if q.shape==(17,17) and np.any(q): g=np.arange(65)/4.; u=np.minimum(g.astype(int),15); f=(g-u).astype(np.float32); q=q[u]*(1-f)[:,None]+q[u+1]*f[:,None]; q=q[:,u]*(1-f)+q[:,u+1]*f; s.FH[k]=s.FH[k]+q
        C=[];E=[];S=[];Kk=[]
        for q in rd(D):
            y0=s.H(q['x'],q['z'])
            for b in q.get('build') or []:
                if b['m'] not in s.G: continue
                if b['m'] not in ki: ki[b['m']]=len(s.kn); s.kn=list(s.kn)+[b['m']]
                x,z=q['x']+b['x'],q['z']+b['z']; C.append((x,y0+b['y'] if b.get('y') is not None else s.H(x,z)-b.get('sink',0),z)); E.append((b.get('a',0),b.get('rx',0),b.get('rz',0))); S.append(b.get('s',1)); Kk.append(ki[b['m']])
        S=np.array(S); v=~dead; s.C=np.r_[s.C[v],np.array(C)]; s.M=np.r_[s.M[v],(Rotation.from_euler('YXZ',np.array(E)).as_matrix()*S[:,None,None]).astype(np.float32)]; s.sc=np.r_[s.sc[v],S]; s.k=np.r_[s.k[v],np.array(Kk)]; print('設計に差し替え　外した部品',int(dead.sum()),'／',len(old),'足した',len(C),'地面の動いた所',int((d!=0).sum())*4,'m2',flush=True)
    def H(s,x,z):
        i,j=int((x+2560)//32),int((z+2560)//32); k=s.FI.get((i,j)); h,u,v=(s.HM,(x+2560)/2,(z+2560)/2) if k is None else (s.FH[k],((x+2560)%32)*2,((z+2560)%32)*2); a,c=min(int(u),h.shape[1]-2),min(int(v),h.shape[0]-2); f,g=u-a,v-c; A,B,C,D=h[c,a],h[c,a+1],h[c+1,a],h[c+1,a+1]; return float(A+(B-A)*f+(C-A)*g if f+g<1 else D+(C-D)*(1-f)+(B-D)*(1-g))
    def view(s,x,z,yaw,pitch=.05,w=422,h=195,dist=5.2,hero=1,foes=None,y=None):
        """foes を渡せば、焼いた敵の代わりにその列 [(x,y|None,z,背,種類,拠点)] を写す"""
        gy=s.H(x,z) if y is None else y; cp=math.cos(pitch); dr=np.array([math.sin(yaw)*cp,-math.sin(pitch),math.cos(yaw)*cp]); rt=np.array([-math.cos(yaw),0,math.sin(yaw)]); at=np.array([x,gy+1.52,z])+rt*.5; D=dist
        while D>1. and any((at-dr*D*u)[1]<s.H(*(at-dr*D*u)[[0,2]])+.25 for u in(1.,.8,.6)): D-=.3
        e=at-dr*D; up=np.cross(rt,dr); Rm=np.stack([rt,up,dr]).astype(np.float32); Cm=np.c_[Rm,-Rm@e].astype(np.float32).copy(); TX=TY*w/h; Zb=np.zeros(w*h,np.float32); ID=np.zeros(w*h,np.int32); SH=np.zeros(w*h,np.float32); L=s.L; L.begin(w,h,TX,TY,Zb,ID,SH); SU=np.ascontiguousarray(SUN)
        # 地面：遠い所は16m、近い所は2m、足もとは0.5m
        i0,j0=int((e[0]+2560)/2),int((e[2]+2560)/2); n=84; a0,a1,b0,b1=[int(np.clip(v,0,2560)) for v in(i0-n,i0+n,j0-n,j0+n)]
        far=s.HM[::8,::8].copy(); far[b0//8+1:max(b1//8,b0//8+1),a0//8+1:max(a1//8,a0//8+1)]=np.nan; L.grid(np.ascontiguousarray(far),far.shape[1],far.shape[0],-2560.,-2560.,16.,Cm,SU,-2)
        g=s.HM[b0:b1+1,a0:a1+1].copy(); X0,Z0=a0*2-2560,b0*2-2560
        for (ti,tj),k in s.near(e,70):
            u,v=ti*16-a0,tj*16-b0; 
            if u<0 or v<0 or u+16>=g.shape[1] or v+16>=g.shape[0]: continue
            L.grid(np.ascontiguousarray(s.FH[k]),65,65,ti*32.-2560,tj*32.-2560,.5,Cm,SU,-2); g[v+1:v+16,u+1:u+16]=np.nan
        L.grid(np.ascontiguousarray(g),g.shape[1],g.shape[0],float(X0),float(Z0),2.,Cm,SU,-2)
        ii=np.array(s.tr.query_ball_point(e[[0,2]],240.),int); ii=np.union1d(ii,s.big) if len(s.big) else ii; V=(s.C[ii]-e)@Rm.T; d=np.linalg.norm(V,axis=1); r=s.rr[ii]; c=math.hypot(TX,TY); ok=(V[:,2]>-r)&(r/np.maximum(d,.1)>.010)&(np.hypot(V[:,0],V[:,1])<np.maximum(V[:,2],0)*c*1.02+r*2.2)&(d<900+r); ii=ii[ok]
        for j in ii:
            m=s.G.get(s.kn[s.k[j]])
            if m is None: continue
            A=Cm[:,:3]@s.M[j]; L.mesh(m[0],m[1],len(m[1]),np.c_[A,Cm[:,:3]@s.C[j].astype(np.float32)+Cm[:,3]].astype(np.float32).copy(),s.M[j].copy(),SU,int(j))
        FL=s.F if foes is None else foes; fi=[i for i in(s.kF.query_ball_point((x,z),130.) if foes is None else range(len(FL))) if foes is not None or FL[i][3]>=2.2 or math.hypot(FL[i][0]-x,FL[i][2]-z)<75]; base=10**7
        occ=ID.copy()
        for i in fi:
            a=FL[i]; ya=a[1] if a[1] is not None else s.H(a[0],a[2]); S_=np.diag([a[3]*(1. if a[3]>1.3 else 1.6),a[3],a[3]*(1. if a[3]>1.3 else 1.6)]).astype(np.float32); A=Cm[:,:3]@S_; L.mesh(s.P[0],s.P[1],len(s.P[1]),np.c_[A,Cm[:,:3]@np.array([a[0],ya,a[2]],np.float32)+Cm[:,3]].astype(np.float32).copy(),S_,SU,base+i)
        if hero: S_=np.diag([2.3,1.82,2.3]).astype(np.float32); A=Cm[:,:3]@S_; L.mesh(s.P[0],s.P[1],len(s.P[1]),np.c_[A,Cm[:,:3]@np.array([x,gy,z],np.float32)+Cm[:,3]].astype(np.float32).copy(),S_,SU,2*base)
        ID=ID.reshape(h,w); SH=SH.reshape(h,w); occ=occ.reshape(h,w); Zb=Zb.reshape(h,w); o=[]
        for i in fi:
            a=FL[i]; ya=a[1] if a[1] is not None else s.H(a[0],a[2]); p=np.array([a[0],ya+a[3]*.5,a[2]])-e; q=Rm@p
            if q[2]<.5: continue
            ph=a[3]/(q[2]*2*TY)*h; m=ID==base+i; px=int(m.sum()); full=max(1.,ph*ph*.28*(1 if a[3]>1.3 else 1.6)); u=(q[0]/(q[2]*TX)*.5+.5)*w
            if abs(u-w/2)>w/2 and px==0: continue
            bg=occ[m]; o.append(dict(i=int(i),k=a[4],s=a[5],d=round(float(math.hypot(a[0]-x,a[2]-z)),1),u=round(float(u)),高=round(ph/h*100,1),px=px,見える=round(min(1.,px/full),2),空=round(float((bg==-1).mean()),2) if px else 0,遠=round(float(((bg==-1)|((bg==-2)&(1/np.maximum(Zb[m],1e-6)>0)&False)).mean()),2) if px else 0))
        return dict(ID=ID,SH=SH,Z=Zb,Rm=Rm,foes=sorted(o,key=lambda f:-f['px']),e=e,D=D,base=base)
    def near(s,e,R):
        i,j=int((e[0]+2560)//32),int((e[2]+2560)//32); n=int(R//32)+1; return [((a,b),s.FI[a,b]) for a in range(i-n,i+n+1) for b in range(j-n,j+n+1) if (a,b) in s.FI]
    def pic(s,g):
        ID,SH=g['ID'],g['SH']; h,w=ID.shape; im=np.zeros((h,w,3)); im[ID==-1]=(150,180,210); im[ID==-2]=(150,140,100); m=(ID>=0)&(ID<g['base']); im[m]=(150,130,115); im[ID==2*g['base']]=(120,40,40); f=(ID>=g['base'])&(ID<2*g['base']); im[f]=(255,30,30); k=ID!=-1; im[k]*=np.clip(SH[k],.2,1)[:,None]; im[f]=(255,40,40); return im.astype(np.uint8)
