"""区間⑧⑨の部品（扉・門構え・見返し台・段の直し跡・昇降籠）。造形班の物が同じ名で来たら、そちらが正。
python buhin.py <根>   根/game/assets/kit/iwa.bin と kit.json、根/design/kit.json に書く。既に造形班の物（file が iwa.bin でない）がある名は飛ばす"""
import sys,os,json,math,subprocess; import numpy as np
class M:
    def __init__(s): s.P={}; s.col=[]; s.plat=[]; s.grow=[]
    def tri(s,m,a,b,c):
        a,b,c=[np.array(q,float) for q in(a,b,c)]; n=np.cross(b-a,c-a); l=np.linalg.norm(n)
        if l>1e-9: s.P.setdefault(m,[]).append((a,b,c,n/l))
    def quad(s,m,a,b,c,d): s.tri(m,a,b,c); s.tri(m,a,c,d)
    def box(s,m,c,h,a=0.,rx=0.,rz=0.,j=0.,seed=0,cut=0.):   # j＝角の不ぞろい、cut＝上の角を落とす
        ca,sa=math.cos(a),math.sin(a); R=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]])@np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])@np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]]); r=np.random.default_rng(seed+int(abs(c[0]*131+c[1]*17+c[2]*733)*10)%99991); V=[]
        for x in(-1,1):
            for y in(-1,1):
                for z in(-1,1): V.append(np.array(c)+R@(np.array([x*h[0],y*h[1],z*h[2]])*(1-(cut if y>0 else 0)*np.array([1,0,1]))+r.normal(size=3)*j))
        for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)): s.quad(m,*[V[i] for i in f])
    def beam(s,m,p,q,w,h=None):
        p,q=np.array(p,float),np.array(q,float); d=q-p; l=np.linalg.norm(d); s.box(m,(p+q)/2,(w,h or w,l/2),math.atan2(d[0],d[2]),rx=-math.asin(d[1]/l))
    def pack(s,o):
        P=[];N=[];I=[];g=[]
        for m,T in s.P.items():
            a=len(I)
            for A,B,C,n in T: k=len(P); P+=[A,B,C]; N+=[np.r_[n,1.]]*3; I+=[k,k+1,k+2]
            g.append([m,a,len(I)-a])
        P=np.array(P,'f4'); assert len(P)<65535,len(P); N=np.round(np.array(N)*127).astype('i1'); b=P.tobytes()+N.tobytes()+np.array(I,'u2').tobytes(); b+=b'\0'*((-len(b))%4); lo,hi=P.min(0),P.max(0)
        return b,dict(f='kit/iwa.bin',mat=g[0][0],v=len(P),i=len(I),o=o,r=round(float(np.linalg.norm(P,axis=1).max()),2),g=g),[round(float(v),2) for v in 2*np.maximum(abs(lo),abs(hi))]
MODS={}; R=np.random.default_rng(29)
# ---- 扉：片方 4.4×12.5×.5。原点は蝶番の足もと
ARCH=lambda u:12.5-3.9*(np.clip(u,0,1)**1.7)   # u＝合わせ目(0)から蝶番(1)へ。上は尖りアーチの半分
def leaf(sg):
    m=M(); x=0.
    while x<4.38:
        w=min(R.uniform(.34,.62),4.4-x); xm=x+w/2; top=float(ARCH(xm/4.4 if 0 else 1-xm/4.4)) if 0 else float(ARCH(1-(4.4-xm)/4.4 if 0 else (4.4-xm)/4.4 if 0 else 1-xm/4.4)); th=.17+R.uniform(-.02,.03)
        m.box('timber_grey',(sg*xm,1.7+(top-1.7)/2,0),(w/2-.012,(top-1.7)/2,th),0,rz=0,j=.006,seed=int(x*100)); m.box('timber_tar',(sg*xm,.87,.012),(w/2-.012,.85,th),0,j=.004,seed=int(x*77))   # 下 1.7m は手で磨かれて黒い
        for y in np.arange(2.4,top-.3,R.uniform(.9,1.3)): m.box('iron',(sg*(xm+R.uniform(-.06,.06)),y+R.uniform(-.1,.1),th+.03),(.035,.035,.04),.7)
        x+=w
    for y in(1.95,4.3,6.6,8.7): 
        m.box('bronze',(sg*2.2,y,.21),(2.18,.15,.035),0,j=.004); m.box('bronze',(sg*2.2,y,-.21),(2.18,.12,.03)); [m.box('bronze',(sg*(.25+k*.42),y+.02*math.sin(k*3),.27),(.06,.06,.05),.78) for k in range(10)]
    m.box('bronze',(sg*4.2,1.15,.24),(.12,.55,.05)); m.beam('bronze',(sg*4.05,1.55,.3),(sg*4.05,.8,.42),.05); m.beam('bronze',(sg*4.05,.8,.42),(sg*4.2,.75,.3),.05)
    for k in range(26): u=R.random(); m.box('salt',(sg*(.1+4.2*R.random()),2.9*u**2.2+.04,.19+.05*R.random()),(R.uniform(.07,.34)*(1-u*.6),R.uniform(.05,.22)*(1-u*.5),.07),R.uniform(-.2,.2),rz=R.uniform(-.5,.5),j=.03,seed=k)
    m.col.append(dict(x=sg*2.2,z=0,a=0,w=2.2,l=.24,h=11.0,b=-1)); return m
MODS['iwa_tobira_l'],MODS['iwa_tobira_r']=leaf(1),leaf(-1)
# ---- 門構え：口 8.8×12.5、五重に奥へ。左の肩は崩れ、右は残る。真ん中の三角の壁に、鐘の形の抜け穴
m=M()
def arch_pts(w,h0,h,n=9): return [(-w*math.cos(t*math.pi/2) if 0 else -w*(1-(k/n))**.62,h0+(h-h0)*(k/n)**.78) for k,t in((k,k/n) for k in range(n+1))]
for r in range(5):
    w=4.55+.46*r; z=.1+.5*r; h0=8.2; h=12.7+.62*r
    for sd in(-1,1):
        y=0.; k=0
        while y<h0:
            hh=min(R.uniform(.55,.95),h0-y); 
            if not(sd<0 and r>=3 and y>6.6): m.box('masonry',(sd*(w+.21),y+hh/2,z),(.25,hh/2-.008,.27),0,j=.012,seed=r*100+k)
            y+=hh; k+=1
        m.box('stone',(sd*(w+.2),h0+.12,z+.02),(.33,.16,.33),0,j=.01) if not(sd<0 and r>=3) else None
        Q=[(w+.2)*(1-(q/8))**.60 for q in range(9)]; Y=[h0+.25+(h-h0)*(q/8)**.80 for q in range(9)]
        for q in range(8):
            if sd<0 and (r>=3 and q<6 or r==2 and q in(1,2) and 0): continue
            a_=(sd*Q[q],Y[q],z); b_=(sd*Q[q+1],Y[q+1],z); c=((a_[0]+b_[0])/2,(a_[1]+b_[1])/2,z); l=math.hypot(b_[0]-a_[0],b_[1]-a_[1]); m.box('masonry',c,(.24,l/2+.02,.27),0,rz=-math.atan2(b_[0]-a_[0],b_[1]-a_[1]),j=.012,seed=r*31+q)
# 両脇の太い柱と、上の壁
for sd in(-1,1):
    y=0.; k=0; top=17.2 if sd>0 else 10.4
    while y<top:
        hh=R.uniform(.6,1.0); br=1. if sd>0 or y<8 else max(.25,1-(y-8)/3.2); m.box('masonry',(sd*(7.7-.02*y-(1-br)*.5*-1*0),y+hh/2,1.1-.02*y),(.95*br,hh/2-.01,1.25-.03*y),0,j=.02,seed=k+500*sd); y+=hh; k+=1
    if sd>0: m.box('stone',(7.4,17.5,.8),(1.05,.25,1.1),0,j=.03); m.box('stone',(7.4,18.4,.8),(.5,.8,.5),.3,j=.05,cut=.5)
for k in range(9):   # 頭の壁：右へ高く残る
    y=15.6+.62*k; x0=-1.6+.62*k*.55+.35*math.sin(k*2.1); x1=6.6-.62*k*.72; 
    if x1-x0<.5: break
    for x in np.arange(x0,x1,.98): 
        if (x+.5)**2/.8**2+(y-17.1)**2/1.0**2<1: continue
        m.box('masonry',(x+.45,y+.31,1.4),(.47,.30,.42),0,j=.018,seed=int(k*50+x*7))
m.box('stone',(0,.02,.9),(4.6,.16,1.5),0,j=0)   # 敷居。真ん中は水が削った
[m.box('stone',(sd*(5.0+.3*0),1.35+0*sd,2.75),(.52,1.35,.42),0,j=.03,seed=9) for sd in(-1,1)]
for sd in(-1,1):   # 脇の像。顔は手で擦れて平ら
    x=sd*6.55; m.box('stone',(x,.45,2.75),(.62,.45,.55),0,j=.02); m.box('stone',(x,2.1,2.7),(.44,1.25,.36),.05*sd,j=.04,cut=.22); m.box('stone',(x,3.65,2.7),(.24,.30,.22),0,j=.02); m.box('v_cut',(x,3.62,2.93),(.17,.21,.02)); m.beam('stone',(x-.4,2.9,2.8),(x-.1,2.2,3.12),.12); m.beam('stone',(x+.4,2.9,2.8),(x+.1,2.2,3.12),.12)
for k in range(9): m.box('masonry',(-7.2-1.9*R.random(),.25+.2*R.random(),3.0+2.6*R.random()),(R.uniform(.3,.6),R.uniform(.22,.38),R.uniform(.3,.5)),R.uniform(0,3),rx=R.uniform(-.4,.4),rz=R.uniform(-.4,.4),j=.03,seed=k+90)
m.col+=[dict(x=sd*5.9,z=1.1,a=0,w=1.35,l=1.3,h=8.4 if sd<0 else 13.,b=-1) for sd in(-1,1)]+[dict(x=sd*7.7,z=1.1,a=0,w=.95,l=1.25,h=9.4 if sd<0 else 17.,b=-1) for sd in(-1,1)]+[dict(x=sd*6.55,z=2.75,a=0,w=.6,l=.5,h=3.9,b=-1) for sd in(-1,1)]+[dict(x=2.,z=1.3,a=0,w=6.6,l=.5,h=18.,b=12.6)]
MODS['iwa_waku']=m
# ---- 見返し台：岩から張り出す一枚石。先の真ん中は欠けて落ちた
m=M(); 
for x0,x1,z1 in((-1.8,-1.05,3.4),(-1.05,-.45,3.05),(-.45,.25,2.15),(.25,.7,2.5),(.7,1.15,3.25),(1.15,1.8,3.4)): m.box('stone',((x0+x1)/2,-.25,z1/2-.4),((x1-x0)/2+.005,.25,z1/2+.4),0,j=.008,seed=int(x0*9))
for sd in(-1,1): m.box('v_cut',(sd*1.62,.24,1.5),(.17,.26,1.35),0,j=.02,seed=sd); m.box('v_cut',(sd*1.6,.30,3.1),(.2,.34,.24),.1,j=.03); m.beam('stone',(sd*1.1,-1.9,-.3),(sd*1.1,-.55,2.2),.28,.3); m.box('stone',(sd*1.1,-1.0,-.2),(.3,.9,.5),0,j=.03)
m.box('iron',(1.55,.75,3.05),(.03,.35,.03)); m.box('iron',(-1.55,.6,3.05),(.03,.2,.03),0,rz=.5)
m.plat+=[dict(x=-1.22,z=1.5,a=0,w=.58,l=1.9,y0=0,y1=0),dict(x=1.25,z=1.5,a=0,w=.55,l=1.9,y0=0,y1=0),dict(x=0,z=.75,a=0,w=.9,l=1.3,y0=0,y1=0)]; m.col+=[dict(x=sd*1.62,z=1.5,a=0,w=.17,l=1.6,h=.5,b=-.5) for sd in(-1,1)]
MODS['iwa_dai']=m
# ---- 段の直し跡
for n,(w,d,seed) in dict(a=(.55,.32,1),b=(.34,.26,2),c=(.24,.2,3)).items():
    m=M(); r=np.random.default_rng(seed); m.box('v_cut',(0,.09,0),(w,.10,d),0,rz=.10*(1 if n!='b' else -1.6),rx=.05,j=.045,seed=seed); [m.box('v_cut',(r.uniform(-w,w)*1.3,.04,d+r.uniform(-.1,.35)),(r.uniform(.04,.11),.05,r.uniform(.04,.1)),r.uniform(0,3),rz=r.uniform(-.4,.4),j=.02,seed=k) for k in range(6)]; MODS['iwa_dan_kake_'+n]=m
m=M(); [m.box('timber_grey' if k!=1 else 'timber',(.03*math.sin(k*4),.05+.012*k,-.32+.31*k),(1.0+.08*math.sin(k*2),.035,.14),.03*math.sin(k*3),rz=.012*(-1)**k,j=.006,seed=k) for k in range(3)]; [m.box('timber_tar',(sd*.78,.0,0),(.05,.05,.5)) for sd in(-1,1)]; [m.box('iron',(sd*.78,.1,-.32+.31*k),(.02,.02,.02),.7) for sd in(-1,1) for k in range(3)]; [m.beam('thatch',(sd*.93,.02,-.4+.2*k),(sd*.93,.13,-.3+.2*k),.02) for sd in(-1,1) for k in range(4)]; m.plat.append(dict(x=0,z=0,a=0,w=1.0,l=.47,y0=.09,y1=.09)); MODS['iwa_dan_ita']=m
# ---- 昇降籠の跡：巻き上げの柱を崖の縁に、腕を海へ。籠は半分落ちたまま揺れない（綱は塩で固まった）。道はふさがない
m=M(); m.box('timber_tar',(0,2.3,0),(.17,2.8,.17),.05); m.box('timber_tar',(-.0,2.3,.9),(.13,2.6,.13),-.04,rx=.12); m.beam('timber_tar',(-.9,4.7,.1),(3.9,5.0,.1),.13); m.beam('timber_tar',(0,3.0,.1),(1.9,4.8,.1),.09); m.box('iron',(3.6,4.72,.1),(.24,.24,.07)); m.beam('thatch',(3.6,4.6,.1),(3.62,-8.4,.12),.035)
[m.box('timber_grey',(3.6+.8*sx,-9.4,.12+.8*sz),(.05,1.05,.05)) for sx in(-1,1) for sz in(-1,1)]; m.box('timber_grey',(3.6,-10.4,.12),(.88,.05,.88)); [m.beam('timber_grey',(3.6-.8,-9.9+.45*k,.12+sz*.8),(3.6+.8,-9.9+.45*k,.12+sz*.8),.03) for k in range(3) for sz in(-1,1)]; [m.beam('thatch',(3.6+.8*sx,-8.4,.12+.8*sz),(3.62,-7.4,.12),.025) for sx in(-1,1) for sz in(-1,1)]; m.box('linen',(3.4,-10.2,.0),(.45,.12,.3),.4,j=.04); [m.box('thatch',(.0,1.1+.055*k,0),(.23,.025,.23),k*.4) for k in range(12)]; m.col.append(dict(x=0,z=0,a=0,w=.18,l=.18,h=5.,b=-2)); MODS['iwa_kago']=m
def main(W):
    subprocess.run(['/home/user/project_CLEF/choso/tools/guard.sh','cp',W],check=True) if '--honban' not in sys.argv else None
    J=json.load(open(W+'/game/assets/kit.json')); K=json.load(open(W+'/design/kit.json')); b=b''; n=0
    for k,m in MODS.items():
        if k in K['modules'] and K['modules'][k].get('file')!='kit/iwa.bin': print('造形班の物を使う',k); continue
        d,e,bb=m.pack(len(b)); b+=d; J[k]=e; K['modules'][k]=dict(size=bb,origin='岩の班の仮の形',material=e['mat'],tris=e['i']//3,col=m.col,plat=m.plat,built=True,file='kit/iwa.bin'); n+=1; print(k,e['i']//3,bb)
    for p,o in((W+'/game/assets/kit/iwa.bin',b),): open(p+'.t','wb').write(o); os.replace(p+'.t',p)
    json.dump(J,open(W+'/game/assets/.kit.t','w')); os.replace(W+'/game/assets/.kit.t',W+'/game/assets/kit.json'); json.dump(K,open(W+'/design/.kit.t','w'),ensure_ascii=False,indent=1 if open(W+'/design/kit.json').read(3)[1:2]=='\n' else None); os.replace(W+'/design/.kit.t',W+'/design/kit.json'); print(n,'部品',len(b)//1024,'KB')
if __name__=='__main__': main(sys.argv[1].rstrip('/'))
