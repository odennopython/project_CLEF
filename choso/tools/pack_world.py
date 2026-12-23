"""世界を配布の形へ詰める（--out フォルダ で、本物に触らず形だけ試し焼き）：build/world.npz ＋ design/regions/*.json ＋ design/kit.json → game/assets/world/
地方のファイルや部品は、あとから増えても無くても動く。形式は docs/13-streaming.md。"""
import numpy as np, json, os, glob, zlib, time, sys, zipfile
from scipy.ndimage import gaussian_filter
from scipy.spatial.transform import Rotation
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=HERE+'/..'; OUT=next((b for a,b in zip(sys.argv,sys.argv[1:]) if a=='--out'),ROOT+'/game/assets/world'); TRY='--out' in sys.argv; os.makedirs(OUT,exist_ok=True); T0=time.time()
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
def load(p,d=None):
    try: return json.load(open(p))
    except FileNotFoundError: return d
W=load(ROOT+'/design/world.json'); H0=2560; N=2561; YB,YR=-64.,640.; SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN)
z_=np.load(ROOT+'/build/world.npz'); h=z_['h'].astype(np.float32); path=z_['path'].astype(np.float32); reg=z_['reg'].astype(np.float32); low=z_['low']; high=z_['high']; assert h.shape==(N,N),h.shape
isl=W['start_island']; _=np.fromfile(ROOT+'/game/assets/terrain.bin',np.uint8)[513*513*2:513*513*3].reshape(513,513)[::2,::2]/255.   # 最初の島の道は build_world が消すので、ここで戻す
j0,i0=(isl['z']-256+H0)//2,(isl['x']-256+H0)//2; path[j0:j0+257,i0:i0+257]=np.maximum(path[j0:j0+257,i0:i0+257],_)
q=np.clip(np.round((h-YB)/YR*65535),1,65535).astype(np.uint16); hq=q.astype(np.float32)/65535*YR+YB   # 実行時と同じ、丸めた後の高さで置く
# 区画だけの焼き直し：--site 拠点id[,id…] か --rect x0,z0,x1,z1。照り返しと遠景（全体の8割の時間）をその周りだけ計算する
RECT=None
for a_,v_ in zip(sys.argv,sys.argv[1:]):
    if a_=='--rect': RECT=[float(q) for q in v_.split(',')]
    if a_=='--site':
        S_=[(s['x'],s['z'],s.get('r',40)) for f_ in glob.glob(ROOT+'/design/regions/*.json') for s in load(f_,{}).get('sites',[]) if s['id'] in v_.split(',')]; assert S_,('その拠点が無い',v_); RECT=[min(x-r for x,z,r in S_)-15,min(z-r for x,z,r in S_)-15,max(x+r for x,z,r in S_)+15,max(z+r for x,z,r in S_)+15]
DONE={}   # 全部そろってから一度に差し替える（途中の組み合わせを遊びに読ませない）
def put(name,b): z=zlib.compressobj(7 if len(b)>2e7 else 9,zlib.DEFLATED,-15); d=z.compress(b)+z.flush(); DONE[name]=d; log(name,len(b),'→',len(d)); return len(d)
def raw0(x,z):
    x=np.clip((np.asarray(x,np.float64)+H0)*.5,0,N-1.001); z=np.clip((np.asarray(z,np.float64)+H0)*.5,0,N-1.001); i=x.astype(int); j=z.astype(int); a=x-i; b=z-j; A=hq[j,i]; B=hq[j,i+1]; C=hq[j+1,i]; D=hq[j+1,i+1]
    return np.where(a+b<1,A+(B-A)*a+(C-A)*b,D+(C-D)*(1-a)+(B-D)*(1-b))
# 人の住む区画の細かい地面（design/fine/*.npz）。2m の格子点にも写すので、下の影・照り返し・遠景も同じ形を見る
import fine,cliff; CF=cliff.Cliff(ROOT,hq,path,W,load(ROOT+'/design/kit.json',{'modules':{}}),log); FN=fine.Fine(ROOT,raw0,log,CF); raw=lambda x,z:FN.raw(x,z,raw0(x,z)); hq=FN.nodes(hq); h=FN.nodes(h) if FN.t else h; q=np.clip(np.round((hq-YB)/YR*65535),1,65535).astype(np.uint16); put('fine.bin',FN.blob())
# 高さ：平面予測の差 → zigzag → 下位と上位を分ける
P=q.astype(np.int32); d=P.copy(); d[:,1:]-=P[:,:-1]; d[1:]-=P[:-1]; d[1:,1:]+=P[:-1,:-1]; d=((d+32768)&65535)-32768; zz=(((d<<1)^(d>>31))&65535).astype(np.uint16); put('height.bin',(zz&255).astype(np.uint8).tobytes()+(zz>>8).astype(np.uint8).tobytes())
# ---- 部品の当たり（env は手で書いた表、kit は design/kit.json）
wc=[dict(w=3.05,l=.62,h=11),dict(x=-3,w=.45,l=1.6,h=7),dict(x=3,w=.45,l=1.6,h=7)]; pc=[dict(x=-5,r=.8),dict(x=5,r=.8)]
ENV={'arch':pc,'archb':pc,'wall':wc,'wallb':[dict(w=3.05,l=.65,h=4.2)],'tower':[dict(w=5,l=5,h=30)],'gate':[dict(x=-4.9,r=2,h=11),dict(x=4.9,r=2,h=11),dict(x=-3.1,w=1.45,l=1.5,h=9),dict(x=3.1,w=1.45,l=1.5,h=9)],
 'house':[dict(x=-3.15,w=.3,l=2.7,h=5),dict(x=3.15,w=.3,l=2.7,h=3),dict(z=-2.5,w=3.4,l=.3,h=3.5),dict(x=-1.75,z=2.5,w=1.6,l=.3,h=3.5),dict(x=2.3,z=2.5,w=1.1,l=.3,h=3)],'stub':[dict(r=.85,h=3)],'pier':[dict(r=.9,h=9)],'shrine':[dict(x=-.95,r=.4),dict(x=.95,r=.4)],
 'stack':[dict(r=4.6,h=9)],'wreck':[dict(w=2.6,l=12,h=4)],'hulk':[dict(w=1.8,l=5,h=1)],'grave':[dict(w=.36,l=.12,h=1.2,thin=1)],'tree':[dict(r=.3,h=5,thin=1)],'rock1':[dict(r=1.02,h=.7,b=-9,min=.75)],'rock2':[dict(r=1.45,h=1.2,b=-9,min=.75)],'rock3':[],'cliff':[],'anchor':[]}
for k_ in('sword','axe','spear','bell'): ENV.setdefault(k_,[])   # 地面に刺した武器や落ちた鐘も、置き物として使える
KIT=load(ROOT+'/design/kit.json',{'modules':{},'materials':{}}); MOD={k:dict(col=[dict(c,h=c.get('h',9),b=c.get('b',-3)) for c in v],plat=[]) for k,v in ENV.items()}
for k,v in KIT.get('env_col',{}).items():   # env の部品の天端に立つ面（部品班 tenba.py が測る）
    if k in MOD and k not in KIT['modules']: MOD[k]=dict(col=v['col'],plat=v['plat'])
for k,m in KIT['modules'].items():
    e=dict(col=m.get('col',[]),plat=m.get('plat',[])); 
    if m.get('light'): e['light']=m['light']
    if m.get('size'): e['size']=m['size']
    MOD[k]=e
# ---- 拠点
order={r['id']:n for n,r in enumerate(W['regions'])}; files=[]
for f in sorted(glob.glob(ROOT+'/design/regions/*.json')):
    try: files.append(json.load(open(f)))
    except Exception as e: log('読めない',f,e)
sites=[];bells=[];gates=[];lights=[];I=[];warn={}
def add(m,x,y,z,a=0.,s=1.,rx=0.,rz=0.,flag=0,seed=None): I.append((m,x,y,z,a,s,rx,rz,flag,seed if seed is not None else (len(I)*97)%251))
def loc(s,o): return s['x']+o.get('x',0),s['z']+o.get('z',0)
DROP={'hook','idea','patterns','avoids','story','ground','build','landmark','bell','gates','lights','note','rooms','spaces','clues','required','est_min','warn','size','ground_y'}
WARM=[1.,.52,.2]
for g in files:
    for s in g.get('sites',[]):
        y0=float(raw(s['x'],s['z'])); e={k:v for k,v in s.items() if k not in DROP}; e.update(region=g['id'],y=round(y0,2)); e['mech']=list(s.get('mech',[])); sites.append(e)
        if s.get('landmark'): e['landmark']=s['landmark']
        for b in s.get('build',[]):
            m=m0=b['m']; KW_=[m0]+[q for q in (KIT.get('kawari',{}) if os.environ.get('KAWARI') else {}).get(m0,[]) if q in MOD]
            if len(KW_)>2: q_=int(s['x']//320*7+s['z']//320*13); KW_=[KW_[(q_+k_)%len(KW_)] for k_ in(0,1)]   # 320m 四方で見える姿は二つまで（描画の命令を増やさない）
            if len(KW_)>1 and not b.get('keep') and not b.get('float'): m=KW_[int(abs(s['x']*1.7+b.get('x',0)*3.1+s['z']*2.3+b.get('z',0)*5.3)*10)%len(KW_)]   # 同じ姿を並べない（部品班。元のままにしたい時は keep:1）
            if m not in MOD: warn[m]=warn.get(m,0)+1; continue
            if b.get('float'): c=b.get('s',1); e['mech'].append(dict(type='floatship',m=m,x=b['x'],z=b['z'],a=b.get('a',0),s=c,w=round(1.95*c,2),l=round(6.17*c,2),y=b.get('y',.55),deck=round(.17*c,2),draft=-.1)); continue
            x,zz_=loc(s,b); y=y0+b['y'] if b.get('y') is not None else float(raw(x,zz_))-b.get('sink',0); sc=b.get('s',1); add(m,x,y,zz_,b.get('a',0),sc,b.get('rx',0),b.get('rz',0),{'low':4,'high':8}.get(b.get('tide'),0))
            L=MOD[m].get('light'); FI={'campfire':.6,'torch':.24,'crucible':.5}.get(m0)
            if FI and L and not b.get('dark'): c,si=np.cos(b.get('a',0)),np.sin(b.get('a',0)); e.setdefault('life',[]).append(dict(k='fire',x=round(x-s['x']+(L[0]*c+L[2]*si)*sc,2),z=round(zz_-s['z']+(-L[0]*si+L[2]*c)*sc,2),y=round(y+L[1]*sc-float(raw(x,zz_))-FI*sc*.35,2),s=round(FI*sc,2)))
            if L and not b.get('dark'):
                c,si=np.cos(b.get('a',0)),np.sin(b.get('a',0)); lights.append([round(v,2) for v in(x+(L[0]*c+L[2]*si)*sc,y+L[1]*sc,zz_+(-L[0]*si+L[2]*c)*sc,*WARM,{'belfry':60,'lighthouse':40,'chimney':50,'crucible':16,'foundry':22}.get(m0,11))])
        for L in s.get('lights',[]): x,zz_=loc(s,L); lights.append([round(v,2) for v in(x,float(raw(x,zz_))+L.get('y',2),zz_,*L.get('c',WARM),L.get('r',9),*([L['a']] if L.get('a') is not None else []))])
        for b in([s['bell']] if isinstance(s.get('bell'),dict) else s.get('bell') or []):
            x,zz_=loc(s,b); y=y0+b['y'] if b.get('y') is not None else float(raw(x,zz_)); bells.append(dict(id=b.get('id',s['id']),x=x,y=round(y,2),z=zz_,a=b.get('a',0),name=b.get('name',s['name']),region=g.get('name',g['id']),site=s['id'])); add('shrine',x,y,zz_,b.get('a',0))
        for k in s.get('gates',[]): x,zz_=loc(s,k); gates.append(dict(id=k['id'],x=x,z=zz_,y=round(y0+k['y'] if k.get('y') is not None else float(raw(x,zz_)),2),a=k.get('a',0),w=k.get('w',3),open=k.get('open','inside'),site=s['id'],**{q:k[q] for q in('leaf','hinge','swing','bar','h','t') if q in k}))
    for n_,v in enumerate(g.get('scatter',[])):
        m,x,zz_,a,s,sink,rx,rz=v[:8]; sw={'rock1':(['boulder_a','boulder_b','boulder_e'],.8),'rock2':(['boulder_c','boulder_d','boulder_a'],1.05),'rock3':(['greyrock_%d'%k for k in range(1,8)],.75),'tree':(['tree_a','tree_b','tree_c'],.95),'stack':(['stack_a'],.8)}.get(m)
        if sw and all(k in MOD for k in sw[0]): m=sw[0][n_%len(sw[0])]; s*=sw[1]
        add(m,x,v[8] if len(v)>8 else float(raw(x,zz_))-sink,zz_,a,s,rx,rz)
if warn: log('知らない部品',warn)
if not bells: bells=[dict(id='start',x=-60,y=round(float(raw(-60,700)),2),z=700,a=0,name='南の門の鐘',region='',site='')]; add('shrine',-60,bells[0]['y'],700)
sys.path.insert(0,ROOT+'/design/regions/yama_src'); import yokeru,bake_gi as _y; YO=yokeru.Yokeru(); I=YO.sift(I,_y.geo(),raw,log)   # 山道の上の岩を捨てる（決まりは yama_src/yokeru.py）
nb=len(I); log('拠点',len(sites),'鐘',len(bells),'門',len(gates),'灯',len(lights),'部品',nb)
# ---- 自然の散らし（地方ごと。道と拠点は避ける）
gz,gx=np.gradient(hq,2.); ny=1/np.sqrt(1+gx*gx+gz*gz); rg=reg.argmax(-1); busy=np.zeros((N,N),bool)
for s in sites+[dict(x=p['x'],z=p['z'],r=p['r']) for p in W['pads']]:
    r=s.get('r',40)*.8; j0,j1,i0,i1=[int(np.clip((v+H0)/2,0,N-1)) for v in(s['z']-r,s['z']+r,s['x']-r,s['x']+r)]; jj,ii=np.mgrid[j0:j1+1,i0:i1+1]; busy[j0:j1+1,i0:i1+1]|=np.hypot(ii*2-H0-s['x'],jj*2-H0-s['z'])<r
jj,ii=np.mgrid[0:N,0:N]; busy|=np.hypot(ii*2-H0-isl['x'],jj*2-H0-isl['z']-20)<232; del jj,ii; busy|=FN.mask(N)
R=np.random.default_rng(77)
def noise(f,seed):
    g=np.random.default_rng(seed).random((64,64)).astype(np.float32); u=(np.arange(N)*2*f)%63; k=u.astype(int); t=u-k; t=t*t*(3-2*t); a=g[:,k]*(1-t)+g[:,k+1]*t; return a[k]*(1-t[:,None])+a[k+1]*t[:,None]
n1=noise(1/70,5); n2=noise(1/190,6)
#   地方, 部品, 1haあたり, 高さの下限と上限, 傾き(ny)の下限と上限, 倍率, 埋め込み, 群れ(0一様〜1), 傾ける
BO=['boulder_a','boulder_b','boulder_c','boulder_d','boulder_e','slab_a']; GR=['greyrock_%d'%k for k in range(1,8)]; MO=['mossrock_%d'%k for k in range(1,7)]; TR=['tree_a','tree_b','tree_c']; BR=['branch_1','branch_2','branch_3']; LG=['log_a','log_b','stump_a','stump_b']
SC=[('shio','salt_pillar',.9,1.2,9,.93,1,(.5,1.35),.3,1,.05),('shio',GR,16,-.3,60,.8,1,(.3,1.3),.25,.6,.25),('shio',BO,2.4,1.2,60,.0,.96,(.5,2.),.35,.4,.25),('shio',TR,1.2,4,60,.9,1,(.7,1.2),.15,.7,.05),('shio',BR,5,-.3,30,.85,1,(.7,1.8),.05,.7,.1),
 ('ashi','mangrove',13,-1.2,3.2,.86,1,(.7,1.25),.1,.7,.04),('ashi','willow',11,2.6,14,.86,1,(.75,1.3),.15,.8,.05),('ashi',TR,13,5,70,.82,1,(.75,1.5),.15,.7,.07),('ashi',MO,16,0,90,.6,1,(.5,2.2),.25,.45,.25),('ashi',LG,5,.6,70,.85,1,(.8,1.6),.1,.6,.05),('ashi','roots_a',3,1,70,.7,.95,(.8,1.7),.2,.6,.1),('ashi',BR,14,.2,70,.8,1,(.8,2.),.05,.5,.1),
 ('oto',GR,14,2,200,.75,1,(.4,1.6),.25,.6,.25),('oto',BO,3.5,2,200,.0,.92,(.6,2.1),.35,.3,.25),('oto','stub',.5,3,200,.93,1,(.7,1.),.5,.8,.12),('oto',TR,1.6,3,200,.93,1,(.7,1.2),.15,.8,.05),('oto',MO,4,2,60,.8,1,(.5,1.6),.25,.7,.2),
 ('kuro','basalt',2.2,1,220,.55,.96,(.6,1.7),.6,.8,.05),('kuro','slag',2.2,3,220,.8,1,(.7,1.9),.2,.7,.05),('kuro',GR,12,0,220,.7,1,(.4,1.6),.25,.5,.25),
 ('sake','coral_a',7,-60,-6,.85,1,(.6,1.7),.1,.9,.06),('sake','coral_b',9,-60,-6,.8,1,(.6,1.8),.1,.8,.06),('sake',BO,5,-60,60,.0,.93,(.7,2.4),.35,.3,.3),('sake',GR,14,-60,60,.7,1,(.4,1.7),.25,.4,.25),
 ('shimo',BO,6,3,600,.0,.93,(.7,3.),.4,.35,.3),('shimo',GR,8,3,600,.6,1,(.5,1.8),.3,.4,.25),('shimo','ice_spire',.6,3,600,.8,1,(.5,1.3),.5,.95,.1),('shimo','pine_dead',7,8,190,.8,1,(.7,1.3),.2,.85,.04)]
# 新しい走査の形が無いあいだは元の形で代える
def pickm(m): return [k for k in (m if isinstance(m,list) else [m]) if k in MOD]
cnt={}
for rid,m,den,y0,y1,n0,n1_,sr,sink,cl,tilt in SC:
    ms=pickm(m)
    if rid not in order or not ms: continue
    m=ms[0]
    M=(rg==order[rid])&(hq>y0)&(hq<y1)&(ny>=n0)&(ny<=n1_)&(path<.04)&~busy; hs=int.from_bytes(m.encode(),'little')%97; f=np.clip((np.roll(n1,hs*13,0)*.6+np.roll(n2,hs*7,1)*.4-.5*cl)/(1-.5*cl),0,1)**(1+2*cl)*M; tot=M.sum()*4/1e4*den; s=f.sum()
    if s<=0 or tot<1: continue
    k=np.nonzero(R.random((N,N),np.float32)<f*(tot/s))
    for j,i in zip(*k):
        x=i*2-H0+R.uniform(-1,1); zz_=j*2-H0+R.uniform(-1,1); sc=R.uniform(*sr)
        if max(abs(x),abs(zz_))>2540: continue
        add(ms[int(R.integers(len(ms)))],x,float(raw(x,zz_))-sink*sc,zz_,R.uniform(0,6.283),sc,R.uniform(-tilt,tilt),R.uniform(-tilt,tilt))
    cnt[m]=cnt.get(m,0)+len(k[0])
# 崖：急な斜面に、走査した岩肌を斜面の向きへ立てて埋める
CL=[k for k in('cliff_a','face_a','face_b','cliff_b') if k in MOD]
if CL:
    import pickle; RC=np.random.default_rng(78); KC=(OUT if TRY else ROOT+'/build')+'/cliff_last.pkl'; old=pickle.load(open(KC,'rb')) if RECT and os.path.exists(KC) else None; BX=lambda x,z:(x>RECT[0]-24)&(x<RECT[2]+24)&(z>RECT[1]-24)&(z<RECT[3]+24)   # 区画だけの時は、その外の崖は前回の置き方を使う
    foot=np.zeros((N,N),bool)   # 建物の足もとには立てない
    for v in I[:nb]:
        c=MOD[v[0]].get('size') or [6,0,6]; k=int(max(c[0],c[2])*v[5]/4)+2; j,i=int((v[3]+H0)/2),int((v[1]+H0)/2); foot[max(0,j-k):j+k+1,max(0,i-k):i+k+1]=1
    st=(ny<.66)&(hq>-50)&(path<.02)&~foot&~FN.mask(N)&~CF.zone(); f=np.clip((.70-ny)/.25,0,1)*st; cell=np.zeros((N//4+1,N//4+1),bool); jj,ii=np.nonzero(RC.random((N,N),np.float32)<f*.5); o=RC.permutation(len(jj)); keep=[]   # 12m に1つ
    for t in o:
        if not cell[jj[t]//6,ii[t]//6]: cell[jj[t]//6,ii[t]//6]=1; keep.append(t)
    if old is not None: keep=[t for t in keep if BX(ii[t]*2.-H0,jj[t]*2.-H0)] or keep[:1]
    from scipy.spatial.transform import Rotation as Ro; import bake_gi as _b; GE=_b.geo(); j,i=jj[keep],ii[keep]; n_=len(j); th=np.arctan(np.hypot(gx[j,i],gz[j,i])); a0=np.arctan2(-gx[j,i],-gz[j,i]); nr=np.stack([np.sin(a0)*np.sin(th),np.cos(th),np.cos(a0)*np.sin(th)],-1); X0=np.stack([i*2.-H0,raw(i*2.-H0,j*2.-H0),j*2.-H0],-1); from scipy.ndimage import maximum_filter,minimum_filter; TOP=maximum_filter(hq,7); relief=(maximum_filter(hq[::4,::4],9)-minimum_filter(hq[::4,::4],9))[j//4,i//4]; best=np.full(n_,-1e9);   # 高い崖ほど大きな岩を貼る
    sel=[None]*n_; res=np.zeros((n_,7)); FL=np.hypot(gx,gz)<.62   # FL：歩ける面（傾き32度まで）
    # 斜面に沿わせ、表の面の7割が地面から出て、縁が宙に浮かない置き方だけを採る（表の点と地面の差を数えて決める）
    for m in CL:
        P_,I_,_=GE[m]; P_=P_.astype(np.float64); fn=np.cross(P_[I_[:,1]]-P_[I_[:,0]],P_[I_[:,2]]-P_[I_[:,0]]); w=np.maximum(0,fn[:,2]); q=P_[I_[RC.choice(len(w),110,p=w/w.sum())]].mean(1); top=q[:,1]>np.percentile(q[:,1],85); bot=q[:,1]<np.percentile(q[:,1],18); edge=top|(np.abs(q[:,0])>np.percentile(np.abs(q[:,0]),82));    mid=np.array([0,P_[:,1].max()/2,0]); BK=cliff.rim(P_,I_)*[.84,.84,1]-[0,0,cliff.BACK]; BK=BK[RC.permutation(len(BK))[:60]]
        for _k in range(9):      # 三度目からは小さく：棚と棚の間の低い壁にも貼れるように。上下と横の縁を斜面に埋める（縁が浮くと、貼り物に見える）
            sc=RC.uniform(.9,1.9,n_)*(1+.7*np.clip((relief-25)/60,0,1)) if _k<2 else RC.uniform([.9,.7,.7,.5,.35,.9,.5][_k-2],[1.6,1.1,1.1,.8,.55,1.4,.9][_k-2],n_); a=a0+RC.uniform(-.25,.25,n_); lean=-(np.pi/2-th)*.92; rz=RC.uniform(-.12,.12,n_)+(m=='cliff_b')*RC.choice([-1,1],n_)*RC.uniform(0,.55,n_); M=Ro.from_euler('YXZ',np.stack([a,lean,rz],-1)).as_matrix(); L_=np.einsum('nij,kj->nki',M,q-mid)*sc[:,None,None]; off_=np.zeros(n_)
            for _i in range(4):
                C=X0+nr*off_[:,None]; W_=C[:,None]+L_; d=(W_[...,1]-raw(W_[...,0],W_[...,2]))*np.cos(th)[:,None]; off_-=np.clip(np.percentile(d,[44,54,62,48,62,48,42,70,70][_k],axis=1),-3,3)
            C=X0+nr*off_[:,None]; W_=C[:,None]+L_; d=(W_[...,1]-raw(W_[...,0],W_[...,2]))*np.cos(th)[:,None]; out=(d>.05).mean(1); ed=np.percentile(d[:,edge],85,axis=1); eb=np.percentile(d[:,bot],85,axis=1); hi=d.max(1); ov=(W_[...,1]-TOP[np.clip(((W_[...,2]+H0)/2).round().astype(int),0,N-1),np.clip(((W_[...,0]+H0)/2).round().astype(int),0,N-1)]).max(1); y_=W_[...,1]-raw(W_[...,0],W_[...,2]); yoke=((FL[np.clip(((W_[...,2]+H0)/2).round().astype(int),0,N-1),np.clip(((W_[...,0]+H0)/2).round().astype(int),0,N-1)]&(y_>.45)&(y_<7)).mean(1)<.03)&YO.ok(W_,y_); s=RC.uniform(-.35,.35,n_)+out*2-np.maximum(0,ed-.1)*1.6-np.maximum(0,eb-.05)*2.-np.maximum(0,hi-2.6)*.8+sc*.15; W_=C[:,None]+np.einsum('nij,kj->nki',M,BK-mid)*sc[:,None,None]; ok=(out>.22)&(ov<.8)&(ed<.75*np.maximum(.5,sc))&(eb<.42)&(hi<3.4)&yoke&(s>best)&(np.percentile(W_[...,1]-raw(W_[...,0],W_[...,2]),92,axis=1)<-.3); base=C-np.einsum('nij,j->ni',M,mid)*sc[:,None]
            best[ok]=s[ok]; res[ok]=np.concatenate([base,a[:,None],sc[:,None],lean[:,None],rz[:,None]],1)[ok]
            for u in np.nonzero(ok)[0]: sel[u]=m
    nc=0; new=[]
    for u in range(n_):
        if sel[u]: x,y,zz_,a,sc,lean,rz=res[u]; new.append((sel[u],x,y,zz_,a,sc,lean,rz)); nc+=1
    new=YO.cap2(YO.uku(new,GE,raw)); nc=len(new)
    if old is not None: new=[c for c in old if not BX(c[1],c[3])]+[c for c in new if BX(c[1],c[3])]; nc=len(new)
    for c in new: add(*c,2)
    for c in CF.plates(raw,GE,MOD): add(*c,2)
    for c in CF.talus(raw,MOD): add(*c)
    pickle.dump(new,open(KC+'.tmp','wb')); os.replace(KC+'.tmp',KC)
    log('崖の候補',n_,'採用',nc)
    cnt['崖']=nc
    # 崖下の崩れ石：すぐ上（12m 以内）に急な面があり、足もとが緩い所。崖に近いほど大きく、離れるほど細かい
    BG=[k for k in('boulder_a','boulder_b','boulder_c','boulder_d','boulder_e') if k in MOD]; SM=[k for k in ['greyrock_%d'%q for q in range(1,8)] if k in MOD]
    if BG:
        from scipy.ndimage import distance_transform_edt; steep=(ny<.62)&(hq>-50); d_,(aj,ai)=distance_transform_edt(~steep,return_indices=True); up=hq[aj,ai]-hq; tm=(d_<7)&(d_>0)&(ny>.66)&(up>.4)&(path<.05)&~foot&~FN.mask(N)&~busy&(hq>-50); jj,ii=np.nonzero(R.random((N,N),np.float32)<tm*.16*np.exp(-d_/3.2)*np.clip(n1*1.7-.25,0,1)); nt=0
        for j_,i_ in zip(jj,ii):
            x=i_*2.-H0+R.uniform(-1,1); zz_=j_*2.-H0+R.uniform(-1,1); near=np.exp(-d_[j_,i_]/3); big=R.random()<.45*near+.08; sc=R.uniform(.5,1.1+1.5*near)*(1 if big else .9); m=(BG if big or not SM else SM); m=m[int(R.integers(len(m)))]; add(m,x,float(raw(x,zz_))-.28*sc,zz_,R.uniform(0,6.283),sc,R.uniform(-.35,.35),R.uniform(-.35,.35)); nt+=1
        cnt['崩れ石']=nt
I=I[:nb]+YO.sift(I[nb:],_y.geo(),raw,log); log('散らし',len(I)-nb,cnt)
# ---- 置き物を 256m タイル → 32m セル → 種類 の順に
kinds=sorted({v[0] for v in I}); ki={k:n for n,k in enumerate(kinds)}; A=np.array([v[1:10] for v in I],np.float64); K=np.array([ki[v[0]] for v in I]); tx=np.clip((A[:,0]+H0)//256,0,19).astype(int); tz=np.clip((A[:,2]+H0)//256,0,19).astype(int); cx=np.clip((A[:,0]+H0-tx*256)//32,0,7).astype(int); cz=np.clip((A[:,2]+H0-tz*256)//32,0,7).astype(int); tile=tz*20+tx
o=np.lexsort((K,cz*8+cx,tile)); rec=np.zeros(len(I),dtype=[('x','<u2'),('z','<u2'),('y','<u2'),('s','<u2'),('q','<i2',4),('k','<u2'),('t','u1'),('f','u1')]); assert rec.dtype.itemsize==20
rec['x']=np.clip(np.round((A[:,0]+H0-tx*256)/256*65535),0,65535)[o]; rec['z']=np.clip(np.round((A[:,2]+H0-tz*256)/256*65535),0,65535)[o]; rec['y']=np.clip(np.round((A[:,1]-YB)/YR*65535),0,65535)[o]; rec['s']=np.clip(np.round(A[:,4]*8192),1,65535)[o]
rec['q']=np.round(Rotation.from_euler('YXZ',A[:,[3,5,6]]).as_quat()*32767)[o]; rec['k']=K[o]; rec['f']=A[o,7]; rec['t']=A[o,8]; off=np.searchsorted(tile[o],np.arange(401)).astype('<u4')
put('inst.bin',off.tobytes()+rec.tobytes())
# ---- 焼いた影：太陽側から斜めに掃く。0=地形だけ 1=大きな建物も
top=h.copy()
for v in I[:nb]:
    m,x,y,zz_,a,s=v[:6]; c,si=np.cos(a),np.sin(a)
    for b in MOD[m]['col']:
        w,l=(b['r'],b['r']) if 'r' in b else (b['w'],b['l'])
        if b.get('thin') or min(w,l)*s<.55 or b['h']*s<3 or b.get('b',-3)>4: continue
        u,t=np.meshgrid(np.arange(-w*s,w*s+.7,1.2),np.arange(-l*s,l*s+.7,1.2)); X=x+b.get('x',0)*s*c+b.get('z',0)*s*si+u*c+t*si; Z=zz_-b.get('x',0)*s*si+b.get('z',0)*s*c-u*si+t*c; ii=np.clip(np.round((X+H0)/2).astype(int),0,N-1); jj=np.clip(np.round((Z+H0)/2).astype(int),0,N-1); np.maximum.at(top,(jj,ii),y+b['h']*s)
dr=2*np.sqrt(2)*SUN[1]/np.hypot(SUN[0],SUN[2]); assert abs(SUN[0]+SUN[2])<1e-6,'影の掃き方は北東45度専用'
import bake_gi
def sweep(T):
    S=np.full((N,N),-60.,np.float32)
    for j in range(1,N): S[j,:-1]=np.maximum(np.maximum(T[j-1,1:],S[j-1,1:])-dr,-60)
    return S
E=[np.clip(np.round((gaussian_filter(sweep(T),.7)[::2,::2]-YB)/YR*65535),0,65535).astype(np.uint16) for T in(h,top)]; d0=E[0].astype(np.int32); d1=np.minimum(E[1].astype(np.int32)-d0,65535).clip(0); dd=np.diff(d0,axis=1,prepend=0)&65535
put('shade.bin',b''.join(v.astype(np.uint8).tobytes() for v in(dd&255,dd>>8,d1&255,d1>>8)))
if not TRY:   # --out は形だけの試し焼き：照り返しと遠景は前のまま
    g0=bake_gi.run(h,E[1].astype(np.float32)/65535*YR+YB,reg,[v for v in I[:nb] if v[0] not in('rock3','grave','bones') and not v[0].startswith(('greyrock','mossrock','branch','boulder'))],KIT.get('materials',{}),log,RECT); g=bake_gi.pack(g0); import bake_hlod; put('hlod.bin',bake_hlod.run(I,tile,KIT.get('materials',{}),h,E[1].astype(np.float32)/65535*YR+YB,g0,YB,YR,log,rect=RECT,root=ROOT))
    # 照り返しはなめらかなので、成分を4枚ずつ並べた濃淡の画像にする（差は最大7/255、6.5MB→1.5MB）
    from PIL import Image; import io
    _=[(l,c) for l in(0,1,3,4) for c in range(4)]+[(l,c) for l in(2,5) for c in range(2)]
    for i in range(5):
        A_=np.zeros((2592,2592),np.uint8)
        for k in range(4): l,c=_[i*4+k]; A_[(k//2)*1296:(k//2+1)*1296,(k%2)*1296:(k%2+1)*1296]=np.pad(g[l,:,:,c],((0,15),(0,15)),'edge')
        b=io.BytesIO(); Image.fromarray(A_).convert('RGB').save(b,'WEBP',quality=95,method=4); DONE[f'gi{i}.webp']=b.getvalue()
    log('gi*.webp',sum(len(DONE[f'gi{i}.webp']) for i in range(5)))
    sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from split_gi import split; S_=split([g[l,:,:,c] for l,c in _]); DONE.update(S_); log('gi_lo と gi/ の区画',sum(map(len,S_.values())))   # 遊びが読むのはこちら。gi0〜4 は、圧縮できない端末だけ
land=h>W['tide']['low']; log('日陰の陸 %.0f%%'%(100*(land[::2,::2]&(E[0]/65535.*YR+YB>h[::2,::2]+.8)).sum()/land[::2,::2].sum()))
# ---- 道と遮蔽
_=np.maximum((gaussian_filter(h,2.5)-h)*.16+(gaussian_filter(h,7)-h)*.06,0); occ=(1-.62*_/(_+.85))[::2,::2]; put('ground.bin',(np.clip(path,0,1)*255).round().astype(np.uint8).tobytes()+(occ*255).round().astype(np.uint8).tobytes())
# ---- 地方の重みと水域
b8=reg[::4,::4]; w8=np.round(b8/np.maximum(b8.sum(-1,keepdims=True),1e-6)*255).astype(np.uint8); rift=(low<-30).astype(np.uint8)*255; assert rift.shape==(641,641); r8=[w8[...,n] if n<w8.shape[-1] else np.zeros((641,641),np.uint8) for n in range(6)]; put('region.bin',b''.join(v.tobytes() for v in r8+[rift,rift*0]))
rl=float(low[low<-30].max()) if (low<-30).any() else -60; rh=float(high[low<-30].max()) if (low<-30).any() else -14
used={k:dict(MOD[k]) for k in MOD}
for k,(P,J,e) in bake_gi.geo().items():
    if k in used: c=(P.min(0)+P.max(0))/2; used[k].update(r=round(float(np.linalg.norm(P-c,axis=1).max()),2),cl=round(float(np.linalg.norm(c)),2))
idx=dict(v=2,yb=YB,yr=YR,tide=W['tide'],basins=[dict(low=W['tide']['low'],high=W['tide']['high'],rate=.62),dict(low=rl,high=rh,time=14)],origin=[isl['x'],isl['z']],regions=[dict(id=r['id'],name=r['name'],level=r['level'],c=r['c'],r=r['r']) for r in W['regions']],sites=sites,bells=bells,gates=gates,lights=lights,kinds=kinds,kit=used,materials=KIT.get('materials',{}))
for m_ in idx['materials'].values():   # 走査の質感が枠に入りきらない時の代わり：土台の質感（detail）に掛ける色
    if m_.get('uvtex'): m_['ft']=[round(float(v),3) for v in np.clip(bake_gi.tex(m_['uvtex'])/np.maximum(bake_gi.tex(m_.get('detail','rock')),.004),.2,4)]
# 区画ごとの別の水面：design/regions/**/pools.json
pools=[]
for f_ in sorted(glob.glob(ROOT+'/design/regions/**/pools.json',recursive=True)):
    d_=load(f_,[]); d_=d_.get('pools',d_) if isinstance(d_,dict) else d_; by={s['id']:s for s in sites}
    for i_,p_ in enumerate(d_ if isinstance(d_,list) else [dict(v,id=k) for k,v in d_.items() if isinstance(v,dict)]):
        P_=p_.get('poly') or p_.get('pts') or p_.get('points') or p_.get('polygon'); o_=by.get(p_.get('site')) if p_.get('rel') else None
        if not P_ or len(P_)<3: log('池の形が無い',f_,p_.get('id',i_)); continue
        P_=[[round(float(a[0])+(o_['x'] if o_ else 0),2),round(float(a[1])+(o_['z'] if o_ else 0),2)] for a in P_]; e_=dict(id=p_.get('id',f'pool{len(pools)}'),poly=P_)
        if p_.get('y') is not None: e_['y']=p_['y']   # 数、または [引き潮の高さ, 満ち潮の高さ]
        pools.append(e_)
idx['pools']=pools
if pools: log('別の水面',len(pools),'うち乾いた所',sum('y' not in p for p in pools))
s=json.dumps(idx,ensure_ascii=False,separators=(',',':')); DONE['index.json']=s.encode()
tmp=lambda k: os.path.join(OUT,os.path.dirname(k),'.'+os.path.basename(k))
for k,d in DONE.items(): os.makedirs(os.path.dirname(tmp(k)),exist_ok=True); open(tmp(k),'wb').write(d)
for k in DONE: os.replace(tmp(k),f'{OUT}/{k}')
log('置き物',len(I),'合計 %.1f MB'%(sum(map(len,DONE.values()))/1e6))
