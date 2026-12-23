"""世界の骨格を彫る：design/world.json → 2m 間隔の高さ・地方の重み・道・水位。--map で確認用の地図を書く。"""
import numpy as np, json, os, sys, time
from scipy.ndimage import gaussian_filter, map_coordinates, zoom, distance_transform_edt, maximum_filter
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=HERE+'/..'; T0=time.time()
W=json.load(open(ROOT+'/design/world.json')); SZ=W['size']; ST=4 if '--draft' in sys.argv else W['step']; H=SZ//2; N=SZ//ST+1
z,x=np.meshgrid(np.arange(N)*ST-H,np.arange(N)*ST-H,indexing='ij'); x=x.astype(np.float32); z=z.astype(np.float32)
def nz(f,seed,X=None,Z=None):
    n=int(SZ*f)+6; g=np.random.default_rng(seed).random((n,n)).astype(np.float32); X=x if X is None else X; Z=z if Z is None else Z
    return map_coordinates(g,[((Z+H)*f+2)%(n-2),((X+H)*f+2)%(n-2)],order=2,mode='nearest',prefilter=False)*2-1
def fbm(f,o,s,rid=0,X=None,Z=None):
    a=.5;t=0
    for i in range(o):
        v=nz(f,s+i,X,Z); t=t+a*((1-2*np.abs(v)) if rid else v); f*=2.03; a*=.5
    return t
S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)).astype(np.float32)
def log(*a): print(f'{time.time()-T0:5.1f}s',*a,flush=True)
R={r['id']:r for r in W['regions']}
import hashlib
key=hashlib.md5((json.dumps(W['regions'])+str(ST)+open(__file__).read().split('\n    # <<'+'自然\n')[1].split('\n    # 自然'+'>>\n')[0]).encode()).hexdigest()[:12]; os.makedirs(ROOT+'/build',exist_ok=True); BASE=f'{ROOT}/build/base_{key}.npz'
KEEP='h fine rr rd D_arr'.split()
if os.path.exists(BASE):
    z_=np.load(BASE); h,fine,rr,rd=[z_[k] for k in KEEP[:4]]; D={i:z_['D_arr'][n] for n,i in enumerate(R)}; log('自然地形（保存済み）')
else:
    # <<自然
    wx=x+560*fbm(.00085,3,1)+170*fbm(.0034,3,5)+34*fbm(.013,3,8); wz=z+560*fbm(.00085,3,11)+170*fbm(.0034,3,15)+34*fbm(.013,3,18)
    def dd(i,k=1.,p=2.): r=R[i]; return (np.abs((wx-r['c'][0])/(r['r'][0]*k))**p+np.abs((wz-r['c'][1])/(r['r'][1]*k))**p)**(1/p)
    D={i:dd(i,1.06) for i in R}
    big=fbm(.0022,5,31); rid=fbm(.0026,6,41,1); fine=fbm(.02,4,61); mid=fbm(.007,4,65)
    # 大陸棚：地方と地方の間は、引き潮で一部だけ現れる浅い海
    hull=np.minimum.reduce([D[i] for i in D]); h=-16+13.6*S(1.75,1.0,hull)+2.7*S(.02,.34,fbm(.0030,4,25))*S(1.55,1.05,hull)
    def add(v,m):
        global h; h=h*(1-m)+v*m
    def reg_mask(i,a,b): return S(a,b,D[i]+.10*mid+.05*rid)
    # 白塩の原：0〜2.4m の平原（満ち潮で沈む）と、沈まない丘・塩の台
    knoll=S(.12,.42,fbm(.0042,3,71)); mesa=S(.27,.33,fbm(.0050,3,77)+.05*mid)*S(.05,.3,fbm(.0016,2,79)+.22)
    creek=S(.055,.0,np.abs(fbm(.0036,4,81)))
    salt=1.15+.75*fbm(.004,4,85)+.12*fine+knoll*(7+7*big+2*mid)+mesa*(14+4*mid)-creek*2.6
    add(salt,reg_mask('shio',1.08,.92))
    # 葦の沈み森：水面すれすれの森と、黒い水路、低い丘
    ch=S(.075,.0,np.abs(fbm(.0045,4,91)))+S(.05,0,np.abs(fbm(.0075,3,95)))*.7
    marsh=3.4+3.2*fbm(.0035,4,99)+.4*fine+S(.14,.55,fbm(.0024,3,103))*(26+16*rid+5*mid)-np.clip(ch,0,1)*4.6
    add(marsh,reg_mask('ashi',1.07,.92))
    # 黒砂の炉浜：砂丘・溶岩台・火口
    dx=wx*.8+wz*.6; dune=np.abs(((dx/85+.9*fbm(.003,3,111))%1)*2-1); dune=(1-dune)**1.5
    cr=np.hypot(x-1960,z+300)*(1+.16*fbm(.004,4,113))+18*mid; cone=np.interp(cr,[0,95,150,175,260,420,680],[150,158,318,330,226,96,0]); an=np.arctan2(z+300,x-1960); gul=np.abs(np.sin(an*9+3*fbm(.003,3,117)))**.6
    sand=5+7*dune*S(-.2,.5,big+.2)+16*S(.02,.10,fbm(.0024,4,115)+.02*mid)+np.maximum(rid,0)*7
    add(np.maximum(sand,sand*.4+cone*(.86+.16*gul)+5*mid*S(680,200,cr)),reg_mask('kuro',1.07,.90))
    # 霜鳴きの嶺：東西に走る背骨と、海へ落ちる支脈
    spine=z+2010+150*np.sin(x*.0021+1)+130*fbm(.0014,3,119); mt=fbm(.0017,7,121,1,wx,wz); spur=np.abs(((x+190*fbm(.0016,3,123))/430)%1*2-1)
    peakx=.62+.38*np.cos((x-430)/520)*np.exp(-((x-430)/1100)**2)+.25*np.exp(-((x+900)/330)**2)
    val=np.exp(-((x-120)/380)**2-((z+1790)/150)**2)
    frost=58+40*big+300*peakx*np.exp(-(spine/330)**2)*(.74+.55*mt)+95*np.maximum(mt+.2,0)+70*np.clip(spur-.35,0,1)*np.exp(-(spine/620)**2)-val*60
    add(np.maximum(frost,6+4*mid),reg_mask('shimo',1.10,.74))
    # 段々の王都：崩れた段丘が螺旋にずれて積み上がる独立峰
    dc=np.hypot(x-R['oto']['c'][0],z-R['oto']['c'][1]); ang=np.arctan2(z-R['oto']['c'][1],x-R['oto']['c'][0])
    rr=dc*(1+.10*np.sin(ang*2+.7)+.05*np.sin(ang*5+2))+70*fbm(.0032,3,131)*S(60,260,dc)+16*mid*S(120,300,dc)
    lay=lambda sh:np.interp(rr+sh,[0,85,96,215,232,345,366,480,505,620,650,760,860],[168,166,140,132,104,96,70,62,40,34,16,9,1.5])
    sec=S(-.15,.15,np.sin(ang*3+.8+rr*.004)); city=lay(0)*(1-sec)+lay(38)*sec+1.6*fine+9*np.maximum(rid,0)*S(420,700,rr)
    add(city,S(900,770,rr+40*mid))
    # 大裂け目：峡谷。縁は高く、底は海面下。東西の端は狭まって閉じる
    rz=(z+880-120*np.sin(x*.0029+.6)-150*fbm(.0017,4,141)); rd=np.abs(rz)*(1+.35*fbm(.003,3,143))+22*mid; en=np.abs(x-60)+160*fbm(.003,3,147); ends=S(1520,1130,en); rd=rd+300*S(1000,1420,en)
    rim=S(640,260,rd)*S(1650,1250,en); h=np.where(rim>0,np.maximum(h,h*(1-rim)+(27+22*big+14*np.maximum(rid,0)+5*mid)*rim),h)
    step=np.interp(rd+20*fbm(.009,3,145),[0,70,112,122,168,180,235,262],[-46,-42,-34,-15,-11,8,14,40]); w=S(285,235,rd); h=h*(1-w)+np.minimum(h,step+1.6*fine)*w
    log('形')
    # 水の浸食（4m 格子の簡易な流水モデル）
    def erode(h,n=130):
        q=zoom(h,.5,order=1); b=q.copy(); wa=np.zeros_like(q); sd=np.zeros_like(q); r=np.random.default_rng(3)
        for k in range(n):
            wa+=.035*(1+.5*(k%7==0)); s=b+wa; o=[]; tot=0
            for ax,d in((0,1),(0,-1),(1,1),(1,-1)):
                f=np.maximum(s-np.roll(s,-d,ax),0); o.append((ax,d,f)); tot=tot+f
            out=np.minimum(wa,tot*.24); fr=out/np.maximum(tot,1e-5); cs=sd/np.maximum(wa,1e-4); nw=wa-out; ns=sd-cs*out
            for ax,d,f in o: g=f*fr; nw+=np.roll(g,d,ax); ns+=np.roll(g*cs,d,ax)
            v=np.clip(tot,0,9)*np.minimum(out*6,1.); cap=.055*v; e=np.clip(.30*(cap-ns),-.35*ns-1e-3,.28); e=np.where(e<0,np.maximum(e,-ns),e); b-=e; ns=np.maximum(ns+e,0); wa,sd=nw*.965,ns
            if k%6==5: # 安息角
                for ax in(0,1):
                    g=b-np.roll(b,-1,ax); t=np.sign(g)*np.maximum(np.abs(g)-4.6,0)*.22; b-=t; b+=np.roll(t,1,ax)
        return b-q
    dl=erode(h); dl=np.clip(dl,-9,6); dl=map_coordinates(dl,[np.linspace(0,dl.shape[0]-1,N)[:,None].repeat(N,1),np.linspace(0,dl.shape[1]-1,N)[None].repeat(N,0)],order=1)
    h=h+dl*S(-3,3,h)*(1+.6*S(60,200,h)); log('浸食',float(dl.min()),float(dl.max()))
    # 自然>>
    np.savez(BASE,h=h.astype(np.float32),fine=fine.astype(np.float32),rr=rr.astype(np.float32),rd=rd.astype(np.float32),D_arr=np.stack([D[i] for i in R]).astype(np.float32))
# 大地の骨：道と拠点のあいだに山・断崖・岩塔を起こす（tools/massif.py）
import glob
sys.path.insert(0,HERE); import massif
GJ=[json.load(open(f)) for f in sorted(glob.glob(ROOT+'/design/regions/*.json'))]
k0={i:np.exp(-np.clip(D[i],0,3)**2*5) for i in R}; k0['oto']=np.exp(-(rr/620)**4)*2.5; k0['sake']=S(420,235,rd)*3; reg0=np.stack([k0[i] for i in R],-1).astype(np.float32)
# 王都の丘は、上の段ほど高くする（docs/regions/oto_gate.md §3）。地面も、整地の絶対値も、同じ表で写す
KN=np.array(W['oto_lift'],float); lift=lambda v:np.interp(v,KN[:,0],KN[:,1],left=None); om=S(900,760,rr); h=(h*(1-om)+np.where(h<6,h,lift(h))*om).astype(np.float32)
if '--flat' not in sys.argv: h,rock=massif.raise_land(h,reg0,W,GJ,fbm,x,z,ST,H,log)
if '--view' in sys.argv:
    massif.shots(h,[(-300,1400,1.2,1.8,.04),(400,1300,3.1,1.8,.04),(-1600,700,3.1,1.8,.04),(-60,700,3.1,1.8,.06),(1600,600,3.1,1.8,.04),(300,-560,3.1,1.8,.02),(-700,1700,2.4,60,-.10),(-1900,1100,2.6,70,-.10)],ROOT+'/build/view.jpg',ST,H); log('下見'); sys.exit()
# 道：地形に沿わせ、勾配を抑える
path=np.zeros_like(h); prof_out={}
def spline(P,ds=4.):
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(Q)-2):
        a,b,c,d=Q[i-1:i+3]; n=max(2,int(np.hypot(*(c-b))/ds)); t=np.linspace(0,1,n,endpoint=False)[:,None]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.vstack(out+[P[-1:]])
def at(f,p): return map_coordinates(f,[(p[:,1]+H)/ST,(p[:,0]+H)/ST],order=1,mode='nearest')
def carve(P,w,floor=False,maxs=.17,tidal=None,sway=1.):
    global h,path
    p=spline(P); n=len(p); t=np.arange(n)/max(1,n-1)
    an=sway*np.clip(np.sin(np.pi*t)*6,0,1); p[:,0]+=an*(16*np.sin(np.arange(n)*.071)+9*np.sin(np.arange(n)*.19+1)); p[:,1]+=an*(16*np.cos(np.arange(n)*.063+.5)+9*np.sin(np.arange(n)*.17))
    y=gaussian_filter(at(gaussian_filter(h,3),p),6,mode='nearest'); 
    if tidal is not None: y=np.full(n,float(tidal))
    elif not floor: y=np.maximum(y,3.4)
    d=np.r_[0,np.hypot(*np.diff(p,axis=0).T)]
    for _ in range(60):
        for i in range(1,n): y[i]=min(max(y[i],y[i-1]-maxs*d[i]),y[i-1]+maxs*d[i])
        for i in range(n-2,-1,-1): y[i]=min(max(y[i],y[i+1]-maxs*d[i+1]),y[i+1]+maxs*d[i+1])
        break
    y=gaussian_filter(y,3,mode='nearest'); near=np.full(h.shape,-1,np.int32); m=np.ones(h.shape,bool); j=np.clip(np.round((p+H)/ST).astype(int),0,N-1); idx=np.full(h.shape,-1,np.int32); idx[j[:,1],j[:,0]]=np.arange(n); x0,x1,z0,z1=j[:,0].min(),j[:,0].max(),j[:,1].min(),j[:,1].max(); q=40; sl=(slice(max(0,z0-q),z1+q),slice(max(0,x0-q),x1+q)); e,(ia,ib)=distance_transform_edt(idx[sl]<0,return_indices=True); k=idx[sl][ia,ib]; e=e*ST; yy=gaussian_filter(y[k],2.5); cut=np.abs(yy-h[sl]); wd=w*1.4+np.minimum(cut*1.5,44); b=S(1,0,np.clip((e-w)/wd,0,1)); h[sl]=h[sl]*(1-b)+yy*b; path[sl]=np.maximum(path[sl],S(w*1.35,w*.5,e+1.6*fine[sl])); return p,y
for r in W['roads']:
    if 'tidal' in r: continue
    p,y=carve(r['p'],r['w'],r.get('floor',False)); prof_out[r['id']]=np.c_[p,y].round(1)[::4].tolist()
# 拠点の平場、地方の追加の整地（regions/*.json の ground）
def pad(cx,cz,r,y=None,e=None,rect=None,a=0.):
    e=e or max(8,r*.6); i0,i1=[int(np.clip((cz+s*(r*1.6+e)+H)/ST,0,N-1)) for s in(-1,1)]; j0,j1=[int(np.clip((cx+s*(r*1.6+e)+H)/ST,0,N-1)) for s in(-1,1)]; sl=(slice(i0,i1+1),slice(j0,j1+1)); X=x[sl]-cx; Z=z[sl]-cz
    if rect: c,s=np.cos(a),np.sin(a); u=np.abs(X*c-Z*s)-rect[0]; v=np.abs(X*s+Z*c)-rect[1]; q=np.maximum(np.maximum(u,v),0)
    else: q=np.maximum(np.hypot(X,Z)-r,0)
    if y is None: y=float(np.median(h[sl][q<=0]))
    w=S(e,0,q); h[sl]=h[sl]*(1-w)+y*w; return y
for p in W['pads']: p['y']=pad(p['x'],p['z'],p['r'])
sites=[]; import glob
for f in sorted(glob.glob(ROOT+'/design/regions/*.json')):
    g=json.load(open(f))
    REL=json.load(open(ROOT+'/design/regions/kuro_src/plan1/crater_rel.json'))['sites'] if g['id']=='kuro' else {}   # 火口まわりは、自然の高さからの差で整地する
    def gy(s,q,b):
        y=q.get('y')
        if y is None: return None
        if not q.get('abs'): return float(at(h,np.array([[s['x'],s['z']]]))[0])+y
        return b+y-REL[s['id']]['natural'] if s['id'] in REL else float(lift(y)) if g['id']=='oto' and y>=6 else y
    for r in g.get('paths',[]): 
        p,y=carve(r['p'],r.get('w',2.2),r.get('floor',False),r.get('slope',.34 if g['id']=='oto' else .22),sway=float(r.get('sway',1))); prof_out[r['id']]=np.c_[p,y].round(1)[::4].tolist()
    for s in g.get('sites',[]):
        b=float(at(h,np.array([[s['x'],s['z']]]))[0])
        for q in s.get('ground',[]): pad(s['x']+q.get('x',0),s['z']+q.get('z',0),q.get('r',12),gy(s,q,b),q.get('e'),q.get('rect'),q.get('a',0.))
        sites.append((s['x'],s['z'],s.get('kind',''),g['id']))
# 試作の島を埋め込む
i=W['start_island']; t=np.fromfile(ROOT+'/game/assets/terrain.bin','<u2',513*513).reshape(513,513)/65535*48-12; t=massif.isle(t,i) if '--flat' not in sys.argv else t; a0=(i['z']-256+H)//ST; b0=(i['x']-256+H)//ST; M=512//ST+1; yy,xx=np.mgrid[-256:257:ST,-256:257:ST]; e=np.maximum(np.abs(xx),np.abs(yy)); w=S(256,205,np.hypot(xx,yy-20)+0*e); sl=(slice(a0,a0+M),slice(b0,b0+M)); h[sl]=np.where(w>0,h[sl]*(1-w)+t[::ST,::ST]*w,h[sl]); path[sl]*=(1-w)
for r in W['roads']:
    if 'tidal' in r: p,y=carve(r['p'],r['w'],tidal=r['tidal']); prof_out[r['id']]=np.c_[p,y].round(1)[::4].tolist()
# 設計者が描いた広めの土地（design/land/<id>.npz、2m 格子：h, x0, z0, w=混ぜる重み0〜1。x0,z0 は偶数）。区画の外の山や縁を、区画に合わせるため
for f in sorted(glob.glob(ROOT+'/design/land/*.npz')):
    q=np.load(f); hh=q['h'].astype(np.float32); a0,b0=int(round((float(q['z0'])+H)/ST)),int(round((float(q['x0'])+H)/ST)); assert (float(q['x0'])/ST)%1==0 and (float(q['z0'])/ST)%1==0,(f,'x0,z0 は 2 の倍数')
    i0,j0=max(0,-a0),max(0,-b0); i1,j1=min(hh.shape[0],N-a0),min(hh.shape[1],N-b0); ww=np.where(np.isfinite(hh),q['w'],0).astype(np.float32)[i0:i1,j0:j1]; sl=(slice(a0+i0,a0+i1),slice(b0+j0,b0+j1)); h[sl]=h[sl]*(1-ww)+np.nan_to_num(hh)[i0:i1,j0:j1]*ww; log('描いた土地',os.path.basename(f))
edge=S(2560,2380,np.maximum(np.abs(x),np.abs(z))); h=h*edge-24*(1-edge)
if '--shots' in sys.argv:
    V=[(-1150,2185,3.14,2,.10),(-1150,2060,3.14,2,.16),(-1330,2080,2.0,40,-.03),(-1060,2230,3.3,55,-.06),(-700,1500,2.9,2,.10),(-60,1150,3.14,2,.08),(-1650,900,3.1,2,.10),(-1500,300,1.6,3,.10),(1500,900,2.7,2,.12),(1250,-250,1.4,3,.12),(300,-700,3.6,3,.0),(60,-1050,.2,40,-.12)]
    massif.shots(h,V,ROOT+'/build/view2.jpg',ST,H); log('下見2')
log('道と平場')
# 地方の重み（質感の混ぜ具合に使う）と水位
k={i:np.exp(-np.clip(D[i],0,3)**2*5) for i in R}; k['oto']=np.exp(-(rr/620)**4)*2.5; k['sake']=S(340,215,rd)*3; tot=sum(k.values())+1e-6; reg=np.stack([k[i]/tot for i in R],-1).astype(np.float32)
low=np.full_like(h,W['tide']['low']); high=np.full_like(h,W['tide']['high']); inr=(rd<262)&(h<20); low[inr]=-48; high[inr]=-14
os.makedirs(ROOT+'/build',exist_ok=True); np.savez_compressed(ROOT+'/build/world.npz',h=h.astype(np.float32),path=path.astype(np.float32),reg=reg.astype(np.float16),low=low[::4,::4],high=high[::4,::4]); json.dump(dict(roads=prof_out,pads=W['pads']),open(ROOT+'/build/roads.json','w'))
sl=np.hypot(*np.gradient(h,ST)); a=ST*ST/1e6; log('陸地 引き潮 %.1f km2 / 満ち潮 %.1f km2 / 歩ける斜面 %.1f km2'%((h>low).sum()*a,(h>high).sum()*a,((h>low-.6)&(sl<1.1)).sum()*a),'最高 %.0fm'%h.max())
for n,i in enumerate(R): m=(reg.argmax(-1)==n)&(h>low); print('  ',R[i]['name'],'%.2f km2'%(m.sum()*a))
if '--map' in sys.argv:
    from PIL import Image, ImageDraw
    gz,gx=np.gradient(h,ST); sh=np.clip(.62-gx*.55+gz*.35,.12,1.25); C=np.array([[.80,.77,.70],[.33,.39,.25],[.66,.63,.56],[.27,.24,.23],[.30,.42,.42],[.80,.86,.92]]); c=(reg.astype(np.float32)@C)*sh[...,None]; c=c*(1-.55*path[...,None])+np.array([.62,.45,.25])*.55*path[...,None]
    sea=h<low; c=np.where(sea[...,None],np.array([.10,.17,.22])*(1+.02*np.clip(h,-20,0))[...,None],c); ti=(h<high)&~sea; c=np.where(ti[...,None],c*.72+np.array([.12,.26,.32])*.28,c)
    im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).resize((1280,1280),Image.LANCZOS); d=ImageDraw.Draw(im); P=lambda X,Z:((X+H)/SZ*1280,(Z+H)/SZ*1280)
    for X,Z,kd,_ in sites: u,v=P(X,Z); d.ellipse([u-4,v-4,u+4,v+4],fill={'legacy':(255,80,60),'boss':(255,80,60),'bell':(255,220,90)}.get(kd,(255,255,255)),outline=(0,0,0))
    im.save(ROOT+'/build/map.png'); log('地図')
