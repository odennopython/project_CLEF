"""fill.py の場面を、並ばずに下見する（本番の絵ではない：形と並びと地面だけ。赤い柱＝敵、黄＝品、灰＝煙、橙＝火、旗＝赤い布）。左 遠く70m、右 近く17m"""
import os,math,ctypes,subprocess,sys; import numpy as np; from PIL import Image,ImageDraw,ImageFont
H_=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(H_)); SO='/tmp/fill_rast.so'
if not os.path.exists(SO): subprocess.run(['gcc','-O3','-shared','-fPIC','-ffast-math','-o',SO,ROOT+'/design/regions/shima_src/iwa/rast.c','-lm'],check=True)
lib=ctypes.CDLL(SO); F=ctypes.c_float; fp=lambda a:a.ctypes.data_as(ctypes.POINTER(F)); SUN=np.array([.656,.375,-.656]); SUN/=np.linalg.norm(SUN); G=None
COL=dict(timber=(.46,.34,.22),timber_grey=(.45,.41,.35),timber_tar=(.17,.14,.12),timber_red=(.45,.16,.12),thatch=(.55,.47,.30),slate=(.30,.31,.34),stone=(.52,.49,.44),masonry=(.49,.46,.41),rock=(.42,.38,.33),bark=(.30,.25,.20),iron=(.17,.16,.16),bronze=(.36,.30,.17),salt=(.86,.84,.80),bone=(.74,.70,.60),linen=(.70,.66,.57),burlap=(.48,.40,.28),dyed=(.50,.14,.11),weed=(.25,.34,.15),wax=(.95,.75,.35),peat=(.2,.17,.12),clay=(.5,.33,.24),reed=(.52,.48,.26),leaf=(.28,.36,.16))
def shade(t,c): n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; return np.asarray(c)*(.4+.75*np.clip(n@SUN,0,1)+.12*n[:,1])[:,None]
def box(x,y,z,w,h,c): P=np.array([[x+a*w,y+b*h,z+d*w] for a in(-.5,.5) for b in(0,1) for d in(-.5,.5)]); I=np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]]); t=P[I]; return t,shade(t,np.tile(c,(12,1)))
def part(b,x,y,z):
    global G
    if G is None: sys.path.insert(0,ROOT+'/tools'); import bake_gi; G=bake_gi.geo()
    if b['m'] not in G: return box(x,y,z,1,2,(.8,.2,.8))
    P,I,e=G[b['m']]; a,rx,rz=b.get('a',0),b.get('rx',0),b.get('rz',0); ca,sa=math.cos(a),math.sin(a); M=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])@np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); t=((P*b.get('s',1))@M.T+np.array([x,y,z]))[I]; c=np.zeros((len(I),3))
    for mt,o,k in e.get('g') or [[e.get('mat','stone'),0,e['i']]]: c[o//3:(o+k)//3]=COL.get(str(mt).split(':')[0],(.45,.42,.37))
    return t,shade(t,c)
def land(W,x,z,R=150):
    j,i=W.ij(x,z); n=R//2; a,b,c,d=max(0,j-n),min(2560,j+n),max(0,i-n),min(2560,i+n); H=W.h[a:b+1,c:d+1]; X,Z=np.meshgrid(np.arange(c,d+1)*2.-2560,np.arange(a,b+1)*2.-2560); V=np.stack([X,H,Z],-1); A,B,C,D=V[:-1,:-1],V[:-1,1:],V[1:,:-1],V[1:,1:]; T=np.concatenate([np.stack([A,C,B],2).reshape(-1,3,3),np.stack([B,C,D],2).reshape(-1,3,3)]); s=W.sl[a:b,c:d].ravel(); p=W.path[a:b,c:d].ravel(); k=np.where((p>.4)[:,None],(.50,.43,.32),np.where((s>42)[:,None],(.40,.37,.33),(.36,.38,.23))); k=np.concatenate([k,k]); wl=float(W.high[j,i]); q=np.array([[x-R,wl,z-R],[x+R,wl,z-R],[x-R,wl,z+R],[x+R,wl,z+R]]); t=q[[[0,2,1],[1,2,3]]]; return np.concatenate([T,t]),np.concatenate([shade(T,k),np.tile((.24,.36,.40),(2,1))])
def mesh(W,s,R=150):
    T=[];C=[]; add=lambda q:(T.append(q[0]),C.append(q[1])); add(land(W,s.x,s.z,R))
    for b in s.B: add(part(b,s.x+b['x'],b['Y'],s.z+b['z']))
    for f in s.F_: x,z=s.x+f['x'],s.z+f['z']; y=f.get('Y',W.H(x,z)); add(box(x,y,z,.5,1.75,(.85,.12,.08))); add(box(x+math.sin(f['a'])*.5,y+1.3,z+math.cos(f['a'])*.5,.25,.25,(1,.5,.4)))
    for f in s.I: x,z=s.x+f['x'],s.z+f['z']; add(box(x,f.get('Y',W.H(x,z))+.2,z,.4,.4,(1,.85,.1)))
    for f in s.L:
        x,z=s.x+f['x'],s.z+f['z']; y=W.H(x,z)+f.get('y',0)
        if f['k']=='smoke': [add(box(x+k*.35,y+1+k*1.6,z+k*.2,.5+k*.16,1.5,(.6,.6,.62))) for k in range(int(f.get('h',12)/1.6))]
        if f['k']=='fire': add(box(x,y,z,.6*f.get('s',1),.9,(1.3,.6,.1)))
        if f['k']=='flag': add(box(x+.6,y-f.get('h',1),z,1.1,.9,(.7,.12,.1)))
        if f['k']=='gull' and f.get('fly'): [add(box(x+math.sin(k)*f.get('R',9),y+f.get('up',14)+k%3,z+math.cos(k)*f.get('R',9),.7,.2,(.95,.95,.9))) for k in range(f.get('n',5))]
    for q in s.Lt: add(box(s.x+q['x'],W.H(s.x+q['x'],s.z+q['z'])+q['y'],s.z+q['z'],.3,.3,(1.4,.9,.3)))
    return np.ascontiguousarray(np.concatenate(T).reshape(-1,9).astype('f4')),np.ascontiguousarray(np.concatenate(C).astype('f4'))
def shot(W,m,s,a,dist,w=420,h=236,up=3.4):
    T,C=m; ex,ez=s.x+math.sin(a)*dist,s.z+math.cos(a)*dist; e=np.array([ex,max(W.H(ex,ez),float(W.high[W.ij(ex,ez)]))+up,ez]); t=np.array([s.x,W.H(s.x,s.z)+1.6,s.z]); d=t-e; yaw=math.atan2(d[0],d[2]); pit=math.atan2(d[1],math.hypot(d[0],d[2])); zb=np.zeros((h,w),'f4'); o=np.zeros((h,w,3),'f4'); q=np.arange(h)/h; o[:]=np.stack([.44+.36*q,.55+.24*q,.66+.12*q],-1)[:,None]; lib.rast(fp(T),fp(C),len(T),fp(e.astype('f4')),F(yaw),F(pit),F(1.0),w,h,F(.0016),F(1e9),fp(zb),fp(o)); return Image.fromarray((np.clip(o,0,1)**.85*255).astype('u1'))
def sheet(W,S,out,pick=None):
    if not pick:
        seen={}; [seen.setdefault((s.k['name']),q) for q,s in enumerate(S)]; pick=list(seen.values())
    N=2; im=Image.new('RGB',(N*850,-(-len(pick)//N)*258),(18,18,20)); d=ImageDraw.Draw(im); ft=ImageFont.truetype(next(p for p in('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf','/usr/share/fonts/truetype/fonts-japanese-gothic.ttf','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc') if os.path.exists(p)),14)
    for q,k in enumerate(pick):
        s=S[k]; m=mesh(W,s)
        def see(a,D): ex,ez=s.x+math.sin(a)*D,s.z+math.cos(a)*D; y0=W.H(ex,ez)+3.4; y1=W.H(s.x,s.z)+2; return min(y0+(y1-y0)*t-W.H(ex+(s.x-ex)*t,ez+(s.z-ez)*t) for t in np.linspace(0,.95,20))
        A=[s.a+PI_ for PI_ in np.linspace(0,2*math.pi,16,endpoint=False)]; f=lambda D:max(A,key=lambda a:min(2,see(a,D))-abs(math.remainder(a-s.a-math.pi*.85,2*math.pi))*.25*(D<40)); x,y=q%N*850,q//N*258; im.paste(shot(W,m,s,f(70),70),(x,y)); im.paste(shot(W,m,s,f(17),17),(x+424,y)); d.text((x+4,y+238),f'{k} {s.k["name"]}  傾{s.slope:.0f} 物{len(s.B)} 敵{" ".join(f["k"] for f in s.F_)}',font=ft,fill=(255,255,255))
    im.save(out,quality=86); print(out,len(pick))
