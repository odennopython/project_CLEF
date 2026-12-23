"""並ばずに見る下見：村の地面（mura/land.py）＋岩の直し（bin/iwa.npz）＋拠点の置き物＋bin/iwa.json を、手元で描く。
python miru.py 出力 [番号…]   MAE=1 で直す前。目は遊ぶカメラ（足もとから上 2.0m・後ろ 4.2m）"""
import sys,os,json,math,ctypes,subprocess; import numpy as np; from PIL import Image,ImageDraw,ImageFont
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../../..'); sys.path.insert(0,ROOT+'/tools'); TMP=os.environ.get('IWA_TMP','/tmp/claude-0/s/678062605581/scratchpad/iwa'); SO=TMP+'/rast.so'
if not os.path.exists(SO): subprocess.run(['gcc','-O3','-shared','-fPIC','-ffast-math','-o',SO,HERE+'/rast.c','-lm'],check=True)
lib=ctypes.CDLL(SO); F_=ctypes.c_float; fp=lambda a:a.ctypes.data_as(ctypes.POINTER(F_)); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN); MAE=bool(os.environ.get('MAE'))
COL=dict(timber=(.46,.34,.22),timber_grey=(.45,.41,.35),timber_tar=(.17,.14,.12),timber_red=(.45,.16,.12),thatch=(.55,.47,.30),slate=(.30,.31,.34),slate_one=(.32,.33,.36),stone=(.52,.49,.44),masonry=(.49,.46,.41),v_cut=(.50,.47,.41),v_rubble=(.44,.41,.36),v_flag=(.48,.45,.40),v_plaster=(.62,.58,.50),v_plaster2=(.58,.53,.45),rock=(.42,.38,.33),bark=(.30,.25,.20),iron=(.17,.16,.16),bronze=(.36,.30,.17),salt=(.86,.84,.80),bone=(.74,.70,.60),linen=(.70,.66,.57),burlap=(.48,.40,.28),dyed=(.50,.14,.11),weed=(.25,.34,.15),wax=(.95,.75,.35),peat=(.2,.17,.12),clay=(.5,.33,.24))
m=np.load(TMP+'/mura_h.npz'); X0,Z0=-43.,-80.; H=m['H'].astype(float).copy(); K=m['K'].copy(); E=m['E'].astype(float)
def load():
    global H,K
    f=os.environ.get('NPZ',TMP+'/iwa.npz')
    if MAE or not os.path.exists(f): return
    z=np.load(f); i0=round((float(z['x0'])+1150-X0)*2); j0=round((float(z['z0'])-1960-Z0)*2); h,w=z['h'],np.clip(z['w'],0,1); J,I=np.mgrid[0:h.shape[0],0:h.shape[1]]; ok=(I+i0>=0)&(I+i0<H.shape[1])&(J+j0>=0)&(J+j0<H.shape[0])&(w>0); a,b=(J+j0)[ok],(I+i0)[ok]; H[a,b]=H[a,b]*(1-w[ok])+h[ok]*w[ok]; k=z['kind'][ok]; s=(k!=255)&(w[ok]>.5); K[a[s],b[s]]=k[s]
load()
def g(x,z): u,v=(x-X0)*2,(z-Z0)*2; i,j=int(min(max(u,0),H.shape[1]-2)),int(min(max(v,0),H.shape[0]-2)); f,q=u-i,v-j; return float((H[j,i]*(1-f)+H[j,i+1]*f)*(1-q)+(H[j+1,i]*(1-f)+H[j+1,i+1]*f)*q)
KC={0:(.33,.33,.22),1:(.42,.38,.31),2:(.46,.43,.37),3:(.18,.26,.30),4:(.4,.36,.3),5:(.46,.42,.36),6:(.40,.36,.31),7:(.24,.21,.18),8:(.3,.25,.18),9:(.35,.34,.24),10:(.48,.45,.40),11:(.7,.67,.6),12:(.3,.29,.28),13:(.60,.53,.42)}
def ground():
    h,w=H.shape; X,Z=np.meshgrid(X0+np.arange(w)*.5,Z0+np.arange(h)*.5); V=np.stack([X,H,Z],-1); A,B,C,D=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; T=np.concatenate([np.stack([A,C,B],2).reshape(-1,3,3),np.stack([B,C,D],2).reshape(-1,3,3)]); kk=np.concatenate([K[:-1,:-1].ravel()]*2); n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; c=np.array([KC[i] for i in range(14)])[kk]; st=(n[:,1]<.62)[:,None]; y=T[:,:,1].mean(1); c=np.where(st&(kk[:,None]!=5),np.array([.43,.38,.32])*(.88+.12*np.sin(y*1.7+T[:,0,0]*.2))[:,None],c); c=np.where((~st)&((kk[:,None]==0)|(kk[:,None]==9)),c*.75+np.array([.8,.78,.74])*.25,c); s=.34+.8*np.clip(n@SUN,0,1)+.12*n[:,1]; T1=T.reshape(-1,9); C1=c*s[:,None]
    W=np.load(ROOT+'/build/world.npz')['h']; i0,j0=int((-1750+2560)/2),int((1450+2560)/2); G=W[j0:j0+560:2,i0:i0+620:2].astype(float); X,Z=np.meshgrid(-1750+1150+np.arange(G.shape[1])*4,1450-1960+np.arange(G.shape[0])*4); V=np.stack([X,G-.3,Z],-1); A,B,C,D=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; T=np.concatenate([np.stack([A,C,B],2).reshape(-1,3,3),np.stack([B,C,D],2).reshape(-1,3,3)]); ce=T.mean(1); T=T[~((ce[:,0]>X0)&(ce[:,0]<X0+139)&(ce[:,2]>Z0)&(ce[:,2]<Z0+140))]; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; c=np.where((n[:,1]>.7)[:,None],np.array([.36,.36,.26]),np.array([.42,.38,.33])); s=.34+.8*np.clip(n@SUN,0,1)+.12*n[:,1]
    return np.vstack([T1,T.reshape(-1,9)]),np.vstack([C1,c*s[:,None]])
JS=os.environ.get('JSN',TMP+'/iwa.json'); _G=None
def parts():
    global _G
    import bake_gi; bake_gi.ROOT=os.environ.get('KITROOT',TMP+'/w'); _G=_G or bake_gi.geo(); T=[];C=[]; L=[]
    R=json.load(open(ROOT+'/design/regions/shima.json')); J={} if MAE or not os.path.exists(JS) else json.load(open(JS)); out=J.get('out',[])
    for s in R['sites']:
        sx,sz=s['x']+1150,s['z']-1960; y0=g(sx,sz) if -43<sx<96 and -80<sz<60 else 103.6 if s['id']=='shima_cathedral' else 0
        for b in s.get('build',[]):
            if b.get('bn')=='iwa': continue
            x,z=s['x']+b['x'],s['z']+b['z']
            if any(o['site']==s['id'] and math.hypot(x-o['x'],z-o['z'])<=o.get('r',1) and o.get('m',b['m'])==b['m'] for o in out): continue
            if -75<x+1150<75 and -140<z-1960<62: L.append((b['m'],x+1150,y0+b['y'] if b.get('y') is not None else None,z-1960,b))
    for i,gp in J.get('add',{}).items():
        for b in gp.get('build',[]): L.append((b['m'],b['x']+1150,b.get('y'),b['z']-1960,b))
    miss=set()
    for m_,x,y,z,b in L:
        if m_ not in _G: miss.add(m_); continue
        if y is None: y=(g(x,z) if -43<x<96 and -80<z<60 else 103.5)-b.get('sink',0)
        P,I,e=_G[m_]; sc=b.get('s',1); a,rx,rz=b.get('a',0),b.get('rx',0),b.get('rz',0); ca,sa=math.cos(a),math.sin(a); M=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])@np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); V=(P*sc)@M.T+np.array([x,y,z]); t=V[I]; n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; c=np.zeros((len(I),3)); gs=e.get('g') or [[e.get('mat','stone'),0,e['i']]]
        for mt,o_,k in gs: c[o_//3:(o_+k)//3]=COL.get(str(mt).split(':')[0],(.45,.42,.37))
        T.append(t.reshape(-1,9)); C.append(c*(.36+.78*np.clip(n@SUN,0,1)+.14*n[:,1])[:,None])
    if miss: print('形が無い',sorted(miss)[:20])
    return np.vstack(T),np.vstack(C)
def scene():
    a,b=ground(); c,d=parts(); return np.ascontiguousarray(np.vstack([c,a]).astype('f4')),np.ascontiguousarray(np.vstack([d,b]).astype('f4'))
def shot(TT,CC,e,to,fov=1.0,w=844,h=390,fog=.0016):
    e=np.array(e,float); d=np.array(to,float)-e; yaw=math.atan2(d[0],d[2]); pit=math.atan2(d[1],math.hypot(d[0],d[2])); zb=np.zeros((h,w),'f4'); o=np.zeros((h,w,3),'f4'); t=np.arange(h)/h; o[:]=np.stack([.44+.36*t,.55+.24*t,.66+.12*t],-1)[:,None]; lib.rast(fp(TT),fp(CC),len(TT),fp(e.astype('f4')),F_(yaw),F_(pit),F_(fov),w,h,F_(fog),F_(30.),fp(zb),fp(o)); W4=np.array([[-900,-.55,-900,900,-.55,-900,-900,-.55,1200],[900,-.55,-900,900,-.55,1200,-900,-.55,1200]],'f4'); wc=np.ascontiguousarray(np.array([[.17,.24,.29]]*2,'f4')); lib.rast(fp(W4),fp(wc),2,fp(e.astype('f4')),F_(yaw),F_(pit),F_(fov),w,h,F_(fog*.5),F_(30.),fp(zb),fp(o)); return Image.fromarray((np.clip(o,0,1)**.85*255).astype('u1'))
def cam(v):   # 遊ぶカメラ：[名,x,z,向き先x,z,上下,足もと]
    x,z,tx,tz=v[1:5]; p=v[5] if len(v)>5 else .1; y=v[6] if len(v)>6 and v[6] is not None else g(x,z); a=math.atan2(tx-x,tz-z); D=4.2; hx,hz=x-math.cos(a)*.35,z+math.sin(a)*.35; e=[hx-math.sin(a)*D*math.cos(p),y+1.75+D*math.sin(p),hz-math.cos(a)*D*math.cos(p)]
    for k in range(20):   # 壁に当たれば寄る
        t=(k+1)/20
        if g(hx+(e[0]-hx)*t,hz+(e[2]-hz)*t)>y+1.75+(e[1]-y-1.75)*t-.2: t=max(.12,k/20); e=[hx+(e[0]-hx)*t,y+1.75+(e[1]-y-1.75)*t,hz+(e[2]-hz)*t]; break
    return e,[x+math.sin(a)*6,y+1.75-6*math.tan(p)*.9,z+math.cos(a)*6]
if __name__=='__main__':
    VF=os.environ.get('V',TMP+'/route.json'); V=json.load(open(VF)); pick=[int(q) for q in sys.argv[2:]] or range(len(V)); TT,CC=scene(); print(len(TT),'三角'); N=3; w,h=640,296; im=Image.new('RGB',(N*(w+6),-(-len(pick)//N)*(h+26)),(18,18,20)); d=ImageDraw.Draw(im); F=ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf',18)
    for q,i in enumerate(pick): v=V[i]; e,t=cam(v) if not isinstance(v[1],list) else (v[1],v[2]); a=shot(TT,CC,e,t,fov=v[3] if isinstance(v[1],list) and len(v)>3 else 1.0); im.paste(a.resize((w,h)),(q%N*(w+6),q//N*(h+26))); d.text((q%N*(w+6)+4,q//N*(h+26)+h+3),f'{i} {v[0]}',font=F,fill=(255,255,255))
    im.save(sys.argv[1],quality=86)
