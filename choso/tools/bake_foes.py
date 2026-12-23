"""敵の人物と武器を造形して焼く。bake_chars.py の道具を読み込んで使う（あちらは変更しない）。
 python bake_foes.py [knight archer monk diver giant boss_salt] [--draft] [--shot]   人物
 python bake_foes.py arms [名前…]                                                     武器（arms.bin / arms.json、env.bin と同じ並び）
 --draft は CHOSO_DRAFT（既定 /tmp/choso_foes）へ書き、製品の素材を上書きしない"""
import sys, os, json, time
import numpy as np, bpy
from scipy.ndimage import map_coordinates
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bake_chars as bc
from bake_chars import *
from sdfkit import *
HERE=os.path.dirname(os.path.abspath(__file__))
if bc.DRAFT: bc.OUT=os.environ.get('CHOSO_DRAFT','/tmp/choso_foes'); os.makedirs(bc.OUT,exist_ok=True)
J0=dict(J); A=np.array
def joints(**k):
    """この人物だけの関節位置。左右は L 側だけ書く"""
    J.clear(); J.update(J0)
    for n,p in k.items():
        J[n]=p
        if n[-1]=='L' and n!='L': J[n[:-1]+'R']=(-p[0],p[1],p[2])
_mat=bc.material
def material(cfg):
    """bake_chars の質感を使い、決め打ちの色だけ差し替える（塩の白さ、藻の色など）"""
    m,mode=_mat(cfg)
    for old,new in cfg.get('swap',{}).items():
        for n in m.node_tree.nodes:
            if n.type!='MIX': continue
            for i in (6,7):
                if not n.inputs[i].is_linked and np.allclose(n.inputs[i].default_value[:3],old,atol=1e-4): n.inputs[i].default_value=(*new,1)
    return m,mode
bc.material=material
CR0,CR1=(.2,.19,.16),(.52,.48,.40); LE0,LE1,LE2=(.022,.014,.009),(.09,.052,.03),(.2,.135,.085); FL0,FL1=(.12,.115,.095),(.25,.235,.19)

# ---------- 共通の部品 ----------
def onsurf(g,c,tol=.014):
    i=np.round((np.array(c)-g.lo)/g.h).astype(int)
    return not((i<2).any() or (i>=g.n-2).any()) and abs(g.d[tuple(i)])<tol
def weed(g,n,seed,region,ln=(.18,.5),r=.011,mat=CLOTH,out=.012):
    """体から垂れる藻。表面の点から重力に沿って下がる"""
    R=np.random.default_rng(seed); u=g.part('weed',mat,['NEAREST']); k=t=0
    while k<n and t<n*80:
        t+=1; c=region(R)
        if not onsurf(g,c): continue
        k+=1; l=R.uniform(*ln); N=max(3,int(l/.055)); o=A([c[0],0,c[2]]); o=o/(np.linalg.norm(o)+1e-6); p=A(c)+o*out*.4; w=R.uniform(.7,1.5)*r
        for i in range(N):
            q=p+A([R.normal(0,.010),-l/N,R.normal(0,.010)])+o*(out*(.9 if i<2 else .12)); ra=max(w*(1+.4*np.sin(i*1.9+k))*(1-.35*i/N),g.h*1.25)
            g.add(u,lambda P:cap(P,p,q,ra,ra*.92),*bb(p,q,r=ra+.02),k=.006); p=q
def rope(g,name,mat,bones,field,plane,lo,hi,r=.014,tw=62):
    """面 field に沿って plane=0 を通る縄"""
    u=g.part(name,mat,bones)
    def f(p):
        a=field(p)-r*.6; b=plane(p); an=np.arctan2(a,b); s=p[0]+p[1]*.7+p[2]*.6
        return (L(a,b)-r-.0028*np.sin(an*3+s*tw*3))*.8
    g.add(u,f,lo,hi,k=.004)
def bells(g,name,bones,cs,mat=GOLD):
    u=g.part(name,mat,bones)
    for c,s in cs:
        def f(p):
            y=(p[1]-c[1])/s; t=np.clip(-y,0,1); r=(.30+.22*t+.32*t**5)*s
            d=np.maximum(shell(L(p[0]-c[0],p[2]-c[2])-r,.07*s+.0015),np.maximum(p[1]-c[1],c[1]-s-p[1]))
            d=np.minimum(d,np.maximum(L(p[0]-c[0],p[2]-c[2])-.34*s,np.abs(p[1]-c[1])-.05*s-.002)); d=np.minimum(d,L(p[0]-c[0],p[1]-c[1]+s*.98,p[2]-c[2])-.15*s)
            return np.minimum(d,L(L(p[0]-c[0],p[1]-c[1]-.16*s)-.15*s,p[2]-c[2])-.045*s-.002)
        g.add(u,f,*bb((c[0],c[1]-s*.5,c[2]),r=s*1.1+.02))
def tabard(g,top,bot,w0,w1,seed,off=0.,zf=1.):
    """胸から膝まで垂れる前後の布"""
    u=g.part('stole',CLOTH,['chest','SKIRT'])
    def f(p):
        t=np.clip((top-p[1])/(top-bot),0,1.1); y=p[1]
        R=np.interp(y,[bot,.75,1.02,1.16,1.38,1.52],[.30,.265,.232,.182,.176,.12]).astype(np.float32)+off
        a=L(p[0]*.72,p[2]*zf)-R-.010*np.sin(p[0]*46+3*noise([p[0]*0+seed,y*2,p[2]*0],1.)+np.sign(p[2]))*np.clip(t*1.6-.2,0,1)-.006*fbm(p,9)
        d=shell(a,.007)*.75; w=w0+(w1-w0)*t+.012*noise([p[0]*0+seed,y*9,np.sign(p[2])*3],1.); d=np.maximum(d,np.abs(p[0])-w)
        d=np.maximum(d,np.maximum(y-top,bot+.16*(.5+.5*noise([p[0]*9+seed,y*0,np.sign(p[2])*7.],1.))-y)); h=noise([c+seed for c in p],20)*.5+noise([c+seed for c in p],8)*.6
        return np.maximum(d,(h-(1.06-.36*t))*.03)
    g.add(u,f,(-.34,bot-.03,-.42),(.34,top+.02,.42))
def crystals(g,n,seed,region,size=(.02,.06),name='salt',bones=('NEAREST',),up=.25):
    """塩の結晶。岩塩らしく立方体、ときどき柱"""
    R=np.random.default_rng(seed); u=g.part(name,CRUST,list(bones)); k=t=0
    while k<n and t<n*80:
        t+=1; c=region(R)
        if not onsurf(g,c,.016): continue
        k+=1; i=np.round((A(c)-g.lo)/g.h).astype(int)
        gr=A([g.d[i[0]+2,i[1],i[2]]-g.d[i[0]-2,i[1],i[2]],g.d[i[0],i[1]+2,i[2]]-g.d[i[0],i[1]-2,i[2]],g.d[i[0],i[1],i[2]+2]-g.d[i[0],i[1],i[2]-2]]); gr=gr/(np.linalg.norm(gr)+1e-6)+R.normal(0,.32,3)+A([0,up,0]); gr/=np.linalg.norm(gr)
        s=R.uniform(*size)*(1 if R.random()<.8 else 1.5); l=s*(R.uniform(.55,1.05) if R.random()<.82 else R.uniform(1.4,2.1)); x=np.cross(gr,R.normal(size=3)); x/=np.linalg.norm(x); y=np.cross(gr,x); o=A(c)+gr*l*.5
        def f(p):
            q=[p[j]-o[j] for j in range(3)]; a,b,e=[sum(q[j]*v[j] for j in range(3)) for v in (x,y,gr)]
            d=np.maximum(np.maximum(np.abs(a),np.abs(b)*1.12)-s*.55,np.abs(e)-l*.75); return np.maximum(d,(np.abs(a)+np.abs(b))*.7071-s*.70)+.06*s*noise([c*1. for c in p],40)
        g.add(u,f,*bb(o,r=l+s))

# ---------- 人物 ----------
def knight():
    """沈んだ家の護り手。頭は伏せた鐘の兜"""
    joints(armL=(.215,1.475,-.01),foreL=(.41,1.25,-.015),handL=(.585,1.045,.01))
    g=Grid((-.8,-.01,-.45),(.8,2.1,.45),.0062)
    body(g,MAIL,1.1); hands(g,LEATHER,1.12); boots(g,LEATHER,METAL); plate_legs(g,METAL,1.12); plate_arms(g,METAL,1.24); cuirass(g,METAL,GOLD,1.12)
    robe(g,1.07,.55,.212,.30,CLOTH,seed=21,hem=.2,folds=12); tabard(g,1.47,.40,.150,.185,17,.012); belt(g,1.035,.232)
    u=g.part('helm',METAL,['head']); zs=1.12
    def prof(y): return np.interp(y,[1.585,1.605,1.64,1.70,1.80,1.87,1.915,1.935],[.172,.166,.140,.124,.117,.098,.058,.0]).astype(np.float32)
    base=lambda p: (L(p[0],p[2]/zs)-prof(p[1]))*.82-.012*np.exp(-(p[0]/.018)**2)*(p[2]>0)
    g.add(u,lambda p:np.maximum(np.maximum(solid(base(p),.0045),1.588-p[1]),p[1]-1.93),(-.23,1.55,-.24),(.23,1.96,.26))
    for y,t in((1.598,.010),(1.655,.006),(1.835,.006)): g.add(u,lambda p:np.maximum(solid(base(p),.0045+t*.8),np.abs(p[1]-y)-t),(-.24,y-.04,-.25),(.24,y+.04,.27))
    g.add(u,lambda p:np.maximum(solid(base(p),.012),np.maximum(np.abs(np.abs(p[1]-1.765-.05*np.abs(p[0]))-.017)-.006,np.maximum(.02-p[2],np.abs(p[0])-.1))),(-.2,1.7,0),(.2,1.83,.27))
    g.cut(lambda p:np.maximum(np.maximum(np.abs(p[1]-1.765-.05*np.abs(p[0]))-.0095,np.abs(p[0])-.09),.03-p[2]),(-.13,1.72,.02),(.13,1.82,.24))
    for i in range(5):
        for s in(1,-1):
            x=s*(.028+.016*(i%3)); y=1.70-.017*(i//3)-.006*(i%3); g.cut(lambda p:np.maximum(L(p[0]-x,p[1]-y)-.0045,.03-p[2]),(x-.02,y-.02,.02),(x+.02,y+.02,.24))
    k=g.part('dark',LEATHER,['head']); g.add(k,lambda p:ell(p,(0,1.755,0),(.088,.115,.095)),(-.15,1.6,-.15),(.15,1.9,.15))
    v=g.part('loop',GOLD,['head']); g.add(v,lambda p:L(L(p[0],p[1]-1.955)-.03,p[2])-.010,(-.07,1.9,-.04),(.07,2.02,.04))
    # 片肩だけ高い喉当て
    q=g.part('haute',METAL,['clavL']); g.add(q,lambda p:np.maximum(np.maximum(shell(L((p[0]-.17)/1.15,(p[2]-.02))-.115,.005),np.abs(p[1]-1.60-.35*(p[0]-.17))-.055),.13-p[0]),(.05,1.5,-.2),(.36,1.72,.22))
    barnacle(g,70,31,lambda r:A([r.uniform(-.4,.4),r.uniform(.5,1.9),r.uniform(-.3,.32)]))
    weed(g,16,6,lambda r:A([r.uniform(-.38,.38),r.uniform(1.2,1.68),r.uniform(-.25,.28)]),(.14,.34),.008)
    return g,dict(tris=9800,tex=1024,cloth=(.052,.075,.085),cloth2=(.018,.028,.032),metal=(.23,.215,.19),rust=.92,wet=.6)

def archer():
    """痩せた射手。尖った頭巾、背の矢筒"""
    joints()
    g=Grid((-.75,-.01,-.5),(.75,2.2,.45),.0062)
    body(g,FLESH,.8,CLOTH); skull(g); wraps(g); hands(g,FLESH,.92); boots(g,LEATHER)
    robe(g,1.5,1.0,.125,.175,CLOTH,seed=33,hem=.12,zs=.74,folds=9,split=False,name='tunic'); robe(g,1.06,.62,.155,.235,CLOTH,seed=35,hem=.26,folds=10); belt(g,1.03,.172)
    hood(g,CLOTH,.07,.98)
    u=g.part('peak',CLOTH,['head']); w=lambda p:.006*fbm(p,14,3)                       # 後ろへ垂れる長い頭巾の先
    g.add(u,lambda p:np.minimum(cap(p,(0,1.86,-.06),(0,1.93,-.2),.075,.045),cap(p,(0,1.93,-.2),(.02,1.74,-.32),.045,.018))+w(p),(-.15,1.65,-.42),(.15,2.05,.05),k=.03)
    m=g.part('mask',CLOTH,['head']); g.add(m,lambda p:np.maximum(shell(ell(p,(0,1.70,.028),(.072,.085,.088)),.006)+.004*np.sin(p[1]*90+p[0]*30),np.maximum(p[1]-1.725,-.0-p[2])),(-.12,1.58,-.05),(.12,1.76,.16))
    # 矢筒
    ax0,ax1=A([-.10,1.02,-.17]),A([.13,1.52,-.21]); d=(ax1-ax0)/np.linalg.norm(ax1-ax0)
    q=g.part('quiver',LEATHER,['chest']); T=lambda p:sum((p[i]-ax0[i])*d[i] for i in range(3)); Rq=lambda p:L(*[p[i]-ax0[i]-d[i]*T(p) for i in range(3)]); ln=np.linalg.norm(ax1-ax0)
    g.add(q,lambda p:np.minimum(np.maximum(np.maximum(shell(Rq(p)-.052-.012*T(p)/ln,.006)+.002*fbm(p,30),T(p)-ln),-T(p)),np.maximum(Rq(p)-.05,np.abs(T(p)-.01)-.012)),*bb(ax0,ax1,r=.1))
    for t in(.05,ln*.55,ln-.015): g.add(q,lambda p:L(Rq(p)-.061-.012*t/ln,(T(p)-t)*.6)-.0065,*bb(ax0,ax1,r=.1))
    r=np.random.default_rng(5); sh=g.part('shafts',LEATHER,['chest']); fe=g.part('fletch',CRUST,['chest'])
    for i in range(7):
        a=i*2.4; o=(np.cross(d,[0,0,1.])*np.cos(a)+A([0,0,1.])*np.sin(a))*.031*(i>0); b=ax1+o+d*r.uniform(.10,.17); g.add(sh,lambda p:cap(p,ax0+o+d*.2,b,.0062),*bb(ax1,b,ax0,r=.05))
        for c in(0,1): n=[np.cross(d,[0,0,1.]),A([0,0,1.])][c]; g.add(fe,lambda p:np.maximum(np.maximum(np.abs(sum((p[j]-b[j])*np.cross(d,n)[j] for j in range(3)))-.0032,np.abs(sum((p[j]-b[j])*n[j] for j in range(3)))-.016),np.abs(sum((p[j]-b[j])*d[j] for j in range(3))+.03)-.034),*bb(b,r=.08))
    rope(g,'strap',LEATHER,['chest'],lambda p:smin(ell(p,(0,1.37,0),(.185,.24,.155)),ell(p,(0,1.15,0),(.165,.2,.14)),.05),lambda p:(p[1]-1.30)-.95*p[0],(-.25,1.05,-.2),(.25,1.58,.2),.012)
    b=g.part('foreL',LEATHER,['foreL']); f,h=J['foreL'],J['handL']; g.add(b,lambda p:cap(p,lerp(f,h,.25),lerp(f,h,.9),.052,.043)-.004*np.abs(np.sin(p[1]*70)),*bb(f,h,r=.08))
    weed(g,12,8,lambda r:A([r.uniform(-.3,.3),r.uniform(1.0,1.6),r.uniform(-.25,.2)]),(.10,.26),.006)
    return g,dict(tris=8600,tex=1024,cloth=(.062,.066,.052),cloth2=(.022,.028,.022),metal=(.2,.18,.16),rust=.8,wet=.5)

def monk():
    """鐘を吊った衣の僧。顔は長い垂れ布で見えない"""
    joints(handL=(.56,1.03,.01))
    g=Grid((-.8,-.01,-.55),(.8,2.42,.55),.0066)
    body(g,CLOTH,.82); hands(g,FLESH,1.02); boots(g,LEATHER)
    robe(g,1.53,.95,.125,.215,CLOTH,seed=41,hem=.05,zs=.8,folds=10,split=False,name='tunic'); robe(g,1.10,.02,.175,.40,CLOTH,seed=43,hem=.14,folds=17,split=False); 
    for s in(1,-1):   # 大きく開いた袖
        m=nmir(s); a,f,h=J['arm'+m],J['fore'+m],J['hand'+m]; u=g.part('fore'+m,CLOTH,['fore'+m]); d=A(h)-A(f); L0=np.linalg.norm(d); d=d/L0; t=lambda p:sum((p[i]-f[i])*d[i] for i in range(3))
        def sl(p):
            k=np.clip((t(p)+.05)/(L0+.05),0,1.1); q=[p[i]-f[i]-d[i]*t(p) for i in range(3)]; dn=np.clip(-(q[1]-.2*q[0]*s),0,1); an=np.arctan2(q[2],q[0]*s+q[1])
            r=.062+.075*k**1.6+.010*np.sin(an*6+k*3+s)*k+.006*noise(p,11); return np.maximum(np.maximum(shell(L(*q)-r-dn*k*.75,.007)*.7,t(p)-L0+.02+.02*noise([an,an*0+s,an*0],1.5)),-.05-t(p))
        g.add(u,sl,*bb(f,h,r=.26)); u=g.part('arm'+m,CLOTH,['arm'+m]); g.add(u,lambda p:cap(p,a,f,.082,.064)+.007*np.sin(p[1]*55+4*noise(p,6)),*bb(a,f,r=.13),k=.02)
    cowl(g,CLOTH)
    # 高い冠と、顔の前を胸まで落ちる布
    h=g.part('mitre',CLOTH,['head']); g.add(h,lambda p:np.maximum(shell(L(p[0]/(1-.25*np.clip((p[1]-1.8)/.35,0,1)),p[2]/1.12)-(.112+.018*np.clip((p[1]-1.75)/.4,0,1)-.02*np.clip((1.75-p[1])/.1,0,1)),.008)+.004*fbm(p,12),np.maximum(p[1]-2.13+1.0*np.abs(p[0])+.03*noise(p,7),1.60-p[1])),(-.2,1.55,-.22),(.2,2.36,.22))
    c=g.part('crownband',GOLD,['head']); 
    for y in(1.80,1.865): g.add(c,lambda p:L((L(p[0],p[2]/1.12)-.126)*1.,p[1]-y+.02*np.cos(np.arctan2(p[0],p[2])*2))-.0075,(-.2,y-.05,-.22),(.2,y+.05,.22))
    v=g.part('veil',FLESH,['head']); 
    def ve(p):
        k=np.clip((1.80-p[1])/.62,0,1); R=.137+.055*k**.8; a=np.arctan2(p[0],p[2]); d=shell(L(p[0]*(1+.12*k),p[2]/1.08-.028*k)-R-.007*np.sin(a*13+2*noise(p,4))*(k*.9+.1)-.004*fbm(p,10),.0065)*.75
        return np.maximum(np.maximum(d,np.maximum(p[1]-1.815,1.24+.05*noise([a*5,a*0,a*0],1.)+.05*np.abs(a)-p[1])),np.abs(a)-1.25)
    g.add(v,ve,(-.3,1.12,-.05),(.3,1.86,.34))
    k=g.part('dark',LEATHER,['head']); g.add(k,lambda p:ell(p,(0,1.75,0),(.085,.14,.095)),(-.15,1.55,-.15),(.15,1.95,.15))
    rope(g,'cord',LEATHER,['hips'],lambda p:L(p[0],p[2]/.8)-.226,lambda p:p[1]-1.05-.10*p[0],(-.3,.95,-.25),(.3,1.15,.25),.015); rope(g,'cord2',LEATHER,['hips'],lambda p:L(p[0],p[2]/.8)-.228,lambda p:p[1]-1.015+.14*p[0],(-.3,.9,-.25),(.3,1.12,.25),.012)
    bells(g,'bells',['hips'],[((-.19,.93,.10),.085),((-.10,.90,.175),.07),((.03,.93,.195),.10),((.16,.91,.135),.075),((.215,.94,.02),.06),((-.215,.90,-.04),.065),((.10,.92,-.185),.08)])
    bells(g,'bellsc',['chest'],[((-.13,1.345,.165),.055),((.0,1.12,.20),.07),((.14,1.335,.165),.05)])
    rope(g,'cord3',LEATHER,['chest'],lambda p:L(p[0],p[2]*1.12)-.21,lambda p:p[1]-1.18-.0*p[0]-1.05*np.abs(p[0]),(-.28,1.1,-.24),(.28,1.5,.24),.009)
    return g,dict(tris=9600,tex=1024,cloth=(.115,.122,.112),cloth2=(.03,.046,.046),metal=(.2,.18,.14),rust=.6,wet=.8,swap={FL0:(.17,.155,.125),FL1:(.36,.335,.28)})

def diver():
    """泥に潜む者。長い腕、顔は一つの大きな富士壺"""
    joints(armL=(.20,1.47,-.01),foreL=(.44,1.13,-.03),handL=(.66,.80,.02))
    g=Grid((-.86,-.01,-.5),(.86,2.0,.45),.0064)
    body(g,FLESH,.84); hands(g,FLESH,1.12); boots(g,FLESH)
    t=g.part('torso',FLESH,['spine','chest','hips'])
    g.add(t,lambda p:ell(p,(0,1.40,-.055),(.17,.19,.125))+.007*np.sin(p[1]*92-np.abs(p[0])*26+p[2]*8)*np.clip((p[1]-1.18)*8,0,1),(-.25,1.15,-.25),(.25,1.65,.2),k=.03)
    for i in range(9):
        y=1.08+i*.056; z=-.095-.075*np.sin(np.clip((y-1.02)/.55,0,1)*2.6); g.add(t,lambda p:ell(p,(0,y,z),(.019,.022,.026)),*bb((0,y,z),r=.06),k=.012)
    for s in(1,-1):
        m=nmir(s); a,f,h=J['arm'+m],J['fore'+m],J['hand'+m]; u=g.part('fore'+m,FLESH,['fore'+m]); g.add(u,lambda p:cap(p,lerp(f,h,.05),lerp(f,h,.45),.05,.03)+.003*np.sin(p[1]*150),*bb(f,h,r=.09),k=.012)
        g.add(u,lambda p:cap(p,A(f)+[0,0,-.02],A(f)+[s*.02,.02,-.10],.022,.004),*bb(f,r=.16),k=.015)            # 肘の骨
        th,sh,ft=J['thigh'+m],J['shin'+m],J['foot'+m]; u=g.part('thigh'+m,FLESH,['thigh'+m]); g.add(u,lambda p:cap(p,lerp(th,sh,.12),lerp(th,sh,.62),.086,.058)+.006*np.sin(np.arctan2(p[0]-th[0],p[2])*5+p[1]*7)+.004*fbm(p,16),*bb(th,sh,r=.12),k=.02)
        u=g.part('shin'+m,FLESH,['shin'+m]); g.add(u,lambda p:np.minimum(ell(p,(sh[0],sh[1]+.01,sh[2]+.022),(.050,.056,.050)),cap(p,lerp(sh,ft,.12)+A([0,0,-.030]),lerp(sh,ft,.42)+A([0,0,-.024]),.047,.030))+.004*fbm(p,18),*bb(sh,ft,r=.12),k=.02); g.add(u,lambda p:cap(p,A(sh)+[0,-.05,.030],A(ft)+[0,.08,.028],.017,.012),*bb(sh,ft,r=.1),k=.02)
        for i in range(6): y=1.44-i*.045; g.add(t,lambda p:cap(p,(s*.015,y-.02,.105-.012*i),(s*.135,y+.015-.01*i,.035),.012,.011),(-.2,y-.08,-.05),(.2,y+.08,.18),k=.012)   # 肋
        g.add(t,lambda p:ell(p,(s*.105,1.02,.055),(.028,.055,.035)),*bb((s*.105,1.02,.055),r=.1),k=.02)
    # 頭：後ろへ長い頭骨、顔に大きな殻口
    H=g.part('head',FLESH,['head']); g.add(H,lambda p:smin(ell(p,(0,1.745,-.035),(.078,.09,.13)),cap(p,(0,1.58,-.0),(0,1.70,.02),.056,.06),.04)+.003*fbm(p,34),(-.16,1.5,-.24),(.16,1.9,.2),k=.02)
    c=g.part('maw',CRUST,['head']); c0,c1=A([0,1.72,.03]),A([0,1.705,.165])
    an=lambda p:np.arctan2(p[0],p[1]-1.71)
    g.add(c,lambda p:np.maximum(cap(p,c0,c1,.094,.050)-.009*np.abs(np.sin(an(p)*5.5))-.003*np.sin(p[2]*220),-(cap(p,lerp(c0,c1,.55),lerp(c0,c1,1.6),.026,.043)+.004*np.sin(an(p)*8))),(-.17,1.55,-.08),(.17,1.87,.26),k=.006)
    for s in(1,-1): g.add(c,lambda p:cap(p,(s*.012,1.712,.10),(s*.004,1.708,.185),.017,.004),(-.05,1.65,.05),(.05,1.76,.22))   # 殻の蓋
    barnacle(g,150,51,lambda r:A([r.uniform(-.3,.3),r.uniform(1.15,1.86),r.uniform(-.28,.18)])); barnacle(g,60,52,lambda r:A([r.choice([-1,1])*r.uniform(.2,.68),r.uniform(.8,1.5),r.uniform(-.1,.1)]))
    robe(g,1.05,.50,.165,.23,CLOTH,seed=55,hem=.3,folds=9)
    weed(g,30,56,lambda r:A([r.uniform(-.24,.24),r.uniform(.60,1.05),r.uniform(-.2,.2)]),(.18,.42),.010)
    weed(g,60,53,lambda r:A([r.uniform(-.3,.3),r.uniform(1.3,1.86),r.uniform(-.28,.05)]),(.25,.70),.012,out=.02); weed(g,34,54,lambda r:A([r.choice([-1,1])*r.uniform(.22,.62),r.uniform(.85,1.5),r.uniform(-.08,.08)]),(.12,.34),.009)
    return g,dict(tris=9400,tex=1024,cloth=(.040,.055,.022),cloth2=(.014,.022,.010),metal=(.2,.18,.14),rust=.8,wet=1.,swap={FL0:(.075,.085,.068),FL1:(.165,.175,.135)})

def giant():
    """船材を負わされた大男。首は胸より前へ落ちている"""
    joints(neck=(0,1.52,.12),head=(0,1.58,.20),clavL=(.08,1.50,.02),armL=(.33,1.49,.02),foreL=(.52,1.13,0),handL=(.64,.76,.05),thighL=(.14,.95,0),shinL=(.165,.52,.015),footL=(.175,.09,-.015),toeL=(.185,.03,.14))
    g=Grid((-1.0,-.01,-.72),(1.0,2.5,.56),.0085)
    body(g,FLESH,1.42,CLOTH); hands(g,FLESH,1.9)
    t=g.part('torso',FLESH,['spine','chest','hips'])
    g.add(t,lambda p:smin(smin(ell(p,(0,1.50,-.09),(.36,.25,.255)),ell(p,(0,1.40,.07),(.27,.20,.19)),.08),ell(p,(0,1.12,.05),(.245,.22,.215)),.1)+.010*fbm(p,7)+.004*np.sin(p[1]*60+6*noise(p,5)),(-.5,.85,-.42),(.5,1.85,.4),k=.05)
    for s in(1,-1):
        m=nmir(s); a,f,h=J['arm'+m],J['fore'+m],J['hand'+m]
        u=g.part('arm'+m,FLESH,['arm'+m]); g.add(u,lambda p:smin(ell(p,A(a)+[0,.0,0],(.145,.15,.145)),cap(p,lerp(a,f,.1),lerp(a,f,.95),.115,.085),.05)+.006*fbm(p,12),*bb(a,f,r=.2),k=.05)
        u=g.part('fore'+m,FLESH,['fore'+m]); g.add(u,lambda p:smin(cap(p,f,h,.088,.06),cap(p,lerp(f,h,.12),lerp(f,h,.5),.108,.075),.04)+.005*fbm(p,14),*bb(f,h,r=.18),k=.03)
        w=g.part('wrapA'+m,CLOTH,['fore'+m]); g.add(w,lambda p:cap(p,lerp(f,h,.55),lerp(f,h,.98),.094,.080)-.008*np.abs(np.sin((p[1]+.2*p[0])*52)),*bb(f,h,r=.12))
        w=g.part('shin'+m,CLOTH,['shin'+m]); sh,ft=J['shin'+m],J['foot'+m]; g.add(w,lambda p:cap(p,lerp(sh,ft,.1),lerp(sh,ft,.95),.098,.082)-.008*np.abs(np.sin((p[1]+.25*p[0]*s)*44)),*bb(sh,ft,r=.14),k=.02)
        u=g.part('foot'+m,LEATHER,['foot'+m]); v=g.part('toe'+m,FLESH,['toe'+m,'foot'+m]); to=J['toe'+m]
        g.add(u,lambda p:np.maximum(smin(cap(p,(ft[0],.055,-.07),(to[0],.05,.10),.062,.066),cap(p,(ft[0],.19,-.015),(ft[0],.08,-.02),.075,.07),.05),.004-p[1]),(ft[0]-.16,-.01,-.2),(ft[0]+.16,.3,.26),k=.015)
        for i in range(4): x=to[0]+(i-1.5)*.034; g.add(v,lambda p:np.maximum(cap(p,(x,.03,.12),(x+.006*(i-1.5),.022,.20),.024,.02),.004-p[1]),(x-.05,-.01,.05),(x+.05,.09,.27),k=.008)
    # 帆布でくるまれ縄で縛られた頭
    H=g.part('sack',CLOTH,['head']); g.add(H,lambda p:smin(ell(p,(0,1.70,.235),(.108,.135,.125)),cap(p,(0,1.54,.17),(0,1.62,.2),.10,.09),.04)+.008*np.sin(p[1]*46+7*noise(p,5))+.010*fbm(p,10),(-.22,1.42,0),(.22,1.9,.42),k=.02)
    g.cut(lambda p:ell(p,(.040,1.715,.36),(.021,.014,.05)),(-.02,1.66,.25),(.1,1.77,.42)); d=g.part('dark',LEATHER,['head']); g.add(d,lambda p:ell(p,(0,1.70,.225),(.088,.11,.10)),(-.15,1.55,.08),(.15,1.85,.36))
    for y,tl in((1.655,.25),(1.775,-.2)): rope(g,'hrope%d'%(y*1000),LEATHER,['head'],lambda p:smin(ell(p,(0,1.70,.235),(.108,.135,.125)),cap(p,(0,1.54,.17),(0,1.62,.2),.10,.09),.04),lambda p:p[1]-y-tl*p[0],(-.2,1.5,.02),(.2,1.9,.42),.011)
    robe(g,1.02,.40,.255,.33,CLOTH,seed=61,hem=.26,folds=11,zs=.95); 
    # 背の船材
    c=A([.02,1.66,-.40]); an=33; tb=g.part('timber',LEATHER,['chest'])
    def beam(p):
        q=rot(p,c,2,an); x=q[0]-c[0]; end=np.abs(x-.02)-.86-.10*noise([q[1]*3,q[2]*3,q[0]*0],7.)-.05*np.sin(q[1]*60); gr=.006*noise([x*2,q[1]*26,q[2]*26],1.)
        d=np.maximum(np.maximum(np.abs(q[1]-c[1]-.05*np.cos(x*1.6))-.105,np.abs(q[2]-c[2])-.085)+gr-.004,end); 
        for k,xx in enumerate((-.62,-.25,.22,.60)): d=np.minimum(d,np.maximum(box(q,(c[0]+xx,c[1]+(.19 if k%2 else .15),c[2]+.0),(.045,.20 if k%2 else .15,.05),.008)+gr,(q[1]-c[1]-.30-.12*noise([q[0]*9,q[0]*0+k,q[2]*9],1.))*.6))
        return d*.85
    g.add(tb,beam,(-.98,.95,-.62),(.98,2.45,-.22))
    ir=g.part('bands',METAL,['chest'])
    for xx in(-.42,.44): g.add(ir,lambda p:(lambda q:np.maximum(np.maximum(np.abs(q[1]-c[1]-.04)-.118,np.abs(q[2]-c[2])-.098),np.abs(q[0]-c[0]-xx)-.026))(rot(p,c,2,an)),(-.7,1.1,-.6),(.7,2.2,-.2))
    hump=lambda p:smin(smin(ell(p,(0,1.50,-.09),(.36,.25,.255)),ell(p,(0,1.40,.07),(.27,.20,.19)),.08),ell(p,(0,1.66,-.40),(.18,.16,.12)),.12)
    for i,(k0,sl) in enumerate(((1.42,.75),(1.40,-.8),(1.30,.12))): rope(g,'lash%d'%i,CRUST,['chest'],hump,lambda p:(p[1]-k0-sl*p[0]-.28*np.clip(-p[2],0,.5))*.78,(-.5,1.0,-.6),(.5,1.95,.36),.021,40)
    barnacle(g,80,63,lambda r:A([r.uniform(-.6,.6),r.uniform(1.2,2.2),r.uniform(-.55,.1)])); weed(g,26,64,lambda r:A([r.uniform(-.75,.75),r.uniform(1.4,2.1),r.uniform(-.55,-.1)]),(.2,.5),.012)
    return g,dict(tris=10000,tex=1024,cloth=(.135,.12,.09),cloth2=(.045,.045,.036),metal=(.2,.18,.16),rust=1.,wet=.6,swap={LE0:(.028,.021,.015),LE1:(.115,.082,.052),LE2:(.23,.18,.125),CR0:(.075,.06,.04),CR1:(.26,.215,.15)})

def boss_salt():
    """灯台守のなれの果て。頭は灯籠、肩に見張り廻廊、左半身は塩"""
    joints(neck=(0,1.56,0),head=(0,1.66,.02),clavL=(.06,1.50,0),armL=(.265,1.49,-.01),foreL=(.48,1.20,-.015),handL=(.665,.93,.01),thighL=(.125,.95,0),shinL=(.14,.52,.012),footL=(.15,.09,-.015),toeL=(.16,.03,.13))
    g=Grid((-.95,-.01,-.62),(.95,2.52,.62),.0072)
    body(g,CLOTH,1.3); hands(g,LEATHER,1.45); boots(g,LEATHER,METAL)
    coat=lambda p:smin(smin(ell(p,(0,1.38,0),(.262,.25,.185)),ell(p,(0,1.16,.0),(.215,.2,.165)),.07),ell(p,(0,1.0,0),(.235,.14,.18)),.06)
    u=g.part('coat',CLOTH,['chest','spine']); g.add(u,lambda p:np.maximum(solid(coat(p),.012)+.007*np.sin(p[1]*26+5*noise(p,3)+p[0]*9)+.008*fbm(p,8)-.012*(np.abs(p[0]-.05-.16*(p[1]-1.1))<.012)*(p[2]>0),np.maximum(p[1]-1.56,1.02-p[1])),(-.4,.95,-.32),(.4,1.62,.32),k=.02)
    robe(g,1.09,.10,.232,.42,CLOTH,seed=71,hem=.30,folds=15,thick=.009)
    for s in(1,-1):
        m=nmir(s); a,f,h=J['arm'+m],J['fore'+m],J['hand'+m]
        u=g.part('arm'+m,CLOTH,['arm'+m]); g.add(u,lambda p:smin(ell(p,a,(.115,.11,.12)),cap(p,a,f,.098,.080),.04)+.010*np.sin(p[1]*44+5*noise(p,5))+.007*fbm(p,10),*bb(a,f,r=.18),k=.03)
        u=g.part('fore'+m,CLOTH,['fore'+m]); g.add(u,lambda p:cap(p,f,lerp(f,h,.92),.080,.088)+.009*np.sin(p[1]*50+5*noise(p,6)),*bb(f,h,r=.16),k=.02)
        c=g.part('cuffg'+m,LEATHER,['hand'+m]); g.add(c,lambda p:cap(p,lerp(f,h,.78),lerp(f,h,1.02),.075,.058)-.004,*bb(f,h,r=.12))
    # 二列の釦
    b=g.part('button',GOLD,['chest'])
    for i in range(4):
        for s in(-1,1):
            x=.045+.16*(1.18+i*.085-1.1)*.6+s*.07; y=1.17+i*.085; z=np.sqrt(max(0,1-(x/.262)**2-((y-1.38)/.25)**2))*.185+.014; g.add(b,lambda p:ell(p,(x,y,z),(.016,.016,.010)),*bb((x,y,z),r=.04))
    # 綱の腹巻きと鍵束
    for i in range(4): rope(g,'coil%d'%i,LEATHER,['hips','spine'],lambda p:L(p[0],p[2]/.80)-.238,lambda p:p[1]-1.035-.034*i-.05*(1-2*(i%2))*p[0],(-.34,.93,-.3),(.34,1.25,.3),.018,40)
    k=g.part('keys',GOLD,['hips']); g.add(k,lambda p:L(L(p[0]+.21,p[1]-.90)-.055,p[2]-.12)-.008,(-.31,.8,.05),(-.1,1.0,.2))
    for i,x in enumerate((-.245,-.215,-.18)): g.add(k,lambda p:np.minimum(cap(p,(x,.85,.125),(x+.01*(i-1),.70,.13),.0085),box(p,(x+.018,.725,.13),(.018,.018,.005))),(-.3,.65,.08),(-.12,.9,.18))
    # 肩の廻廊（右前が崩れている）
    G=g.part('gallery',METAL,['chest']); ga=lambda p:np.arctan2(p[0],p[2]-.0); tl=lambda p:p[1]-1.625-.10*p[2]+.06*p[0]
    gone=lambda p:np.maximum(.0,1)*(.62-np.abs(((ga(p)+1.25+np.pi)%(2*np.pi))-np.pi)-.12*noise(p,9))*.3
    RR=lambda p:L(p[0],p[2]*1.12)
    g.add(G,lambda p:np.maximum(np.maximum(np.maximum(RR(p)-.40,.20-RR(p)),np.abs(tl(p))-.014),gone(p)),(-.5,1.5,-.45),(.5,1.75,.45))
    g.add(G,lambda p:np.maximum(L(RR(p)-.40,tl(p))-.022,gone(p)),(-.5,1.5,-.45),(.5,1.75,.45)); g.add(G,lambda p:np.maximum(L(RR(p)-.395,tl(p)-.155)-.013,gone(p)),(-.5,1.6,-.45),(.5,1.92,.45)); g.add(G,lambda p:np.maximum(L(RR(p)-.395,tl(p)-.08)-.007,gone(p)),(-.5,1.6,-.45),(.5,1.92,.45))
    for i in range(18):
        a=i/18*2*np.pi-np.pi+.1; 
        if abs(((a+1.25+np.pi)%(2*np.pi))-np.pi)<.60: continue
        x,z=np.sin(a)*.395,np.cos(a)*.395/1.12; y=1.625+.10*z-.06*x; g.add(G,lambda p:cap(p,(x,y,z),(x*1.0,y+.155,z),.0085),*bb((x,y,z),(x,y+.16,z),r=.03))
    for a in(.5,-.5,2.6,-2.6): x,z=np.sin(a),np.cos(a); g.add(G,lambda p:cap(p,(x*.36,1.61+.09*z*.36,z*.33),(x*.17,1.47,z*.13),.016,.022),(-.5,1.4,-.45),(.5,1.7,.45))
    # 灯籠の頭
    Q=lambda p:np.maximum(np.maximum(np.abs(p[0]),np.abs(p[2]-.02)),(np.abs(p[0])+np.abs(p[2]-.02))*.7071)   # 八角
    H=g.part('lantern',METAL,['head']); g.add(H,lambda p:cap(p,(0,1.56,.0),(0,1.74,.02),.085,.075),(-.15,1.5,-.15),(.15,1.8,.17))
    for y,r,t in((1.735,.115,.018),(1.768,.165,.014),(1.795,.182,.013),(2.115,.182,.012),(2.14,.215,.012)): g.add(H,lambda p:np.maximum(Q(p)-r,np.abs(p[1]-y)-t)-.002,(-.27,y-.05,-.25),(.27,y+.05,.29))
    g.add(H,lambda p:np.maximum((Q(p)-.205*np.clip((2.325-p[1])/.18,0,1)**.75-.012)*.65,np.abs(p[1]-2.24)-.095),(-.27,2.1,-.25),(.27,2.38,.29))
    g.add(H,lambda p:np.maximum(L(p[0],p[2]-.02)-.040-.008*np.sin(p[1]*150),np.abs(p[1]-2.355)-.04),(-.1,2.28,-.08),(.1,2.42,.12)); g.add(H,lambda p:np.minimum(L(p[0],p[1]-2.415,p[2]-.02)-.028,cap(p,(0,2.4,.02),(.03,2.51,.01),.007,.003)),(-.06,2.36,-.05),(.09,2.52,.09))
    for i in range(8):
        a=(i+.5)*np.pi/4; x,z=np.sin(a)*.182,np.cos(a)*.182+.02; g.add(H,lambda p:cap(p,(x,1.79,z),(x,2.12,z),.0125),*bb((x,1.79,z),(x,2.12,z),r=.03))
    g.add(H,lambda p:np.maximum(np.maximum(Q(p)-.176,.160-Q(p)),np.minimum(np.abs(p[1]-1.90),np.abs(p[1]-2.01))-.0075),(-.22,1.86,-.2),(.22,2.05,.24))
    le=g.part('lens',GOLD,['head'])                                                      # 灯心を囲むレンズの輪
    for y,r in((1.835,.085),(1.872,.100),(2.045,.100),(2.08,.085)): g.add(le,lambda p:L(L(p[0],p[2]-.02)-r,(p[1]-y)*.8)-.011,(-.14,y-.03,-.12),(.14,y+.03,.16))
    for a in(.4,2.5,4.6): g.add(le,lambda p:cap(p,(np.sin(a)*.092,1.8,np.cos(a)*.092+.02),(np.sin(a)*.092,2.1,np.cos(a)*.092+.02),.008),(-.13,1.78,-.1),(.13,2.12,.15))
    # 左半身を食う塩
    sa=g.part('saltmass',CRUST,['clavL','armL']); g.add(sa,lambda p:ell(p,(.315,1.555,-.045),(.135,.125,.155))+.03*fbm(p,9)+.012*np.abs(noise(p,24)),(.1,1.35,-.3),(.55,1.78,.2),k=.03)
    sb=g.part('foreL',CRUST,['foreL']); f,h=J['foreL'],J['handL']; g.add(sb,lambda p:cap(p,lerp(f,h,.0),lerp(f,h,.7),.108,.094)+.028*fbm(p,11),*bb(f,h,r=.18),k=.02)
    crystals(g,74,72,lambda r:A([r.uniform(.18,.46),r.uniform(1.42,1.72),r.uniform(-.24,.14)]),(.035,.085),'saltc',('clavL','armL'),.5); crystals(g,58,73,lambda r:A([r.uniform(.40,.78),r.uniform(.95,1.3),r.uniform(-.16,.16)]),(.025,.055),'foreL',('foreL',),.1)
    crystals(g,70,74,lambda r:A([r.uniform(-.1,.3),r.uniform(1.05,1.6),r.uniform(-.3,-.1)]),(.025,.065)); crystals(g,30,75,lambda r:A([r.uniform(-.3,.45),r.uniform(.12,.6),r.uniform(-.45,.45)]),(.02,.045))
    crystals(g,14,76,lambda r:A([r.uniform(-.2,.2),r.uniform(2.1,2.34),r.uniform(-.2,.24)]),(.015,.035),'salth',('head',),.0)
    return g,dict(tris=19500,tex=2048,cloth=(.128,.098,.058),cloth2=(.042,.036,.026),metal=(.22,.21,.19),rust=.95,wet=.35,swap={CR0:(.38,.38,.37),CR1:(.80,.79,.76)})

# ---------- 武器：握りが原点、先は +Y（盾は中心が原点、表が +Z） ----------
def mod(lo,hi,h,f): g=Grid(lo,hi,h); i=g.part('a',0,['a']); g.add(i,f,lo,hi); return g
def a_shield():
    def f(p):
        x=np.abs(p[0]); y=p[1]; R=.66; z=p[2]+.55*p[0]**2+.10*y**2; o=np.maximum(np.where(y<.06,L(x+(R-.285),np.minimum(y-.06,0))-R,x-.285),y-.34-.10*np.cos(p[0]*5)*.35); o=o+.012*np.clip(noise([p[0]*9,p[1]*9,p[2]*0],1.)-.35,0,1)*6*(o>-.05)
        d=np.maximum(o,np.abs(z)-.011); d=np.minimum(d,np.maximum(np.maximum(o-.004,-.026-o),np.abs(z-.004)-.018)); d=np.minimum(d,np.maximum(np.maximum(o,np.abs(p[0])-.012),np.abs(z-.012)-.012))
        t=np.clip((.16-y)/.27,0,1); r=.045+.045*t+.05*t**5; d=np.minimum(d,np.maximum(np.maximum(np.abs(x-r)-.008,np.abs(z-.013)-.011),np.abs(y-.025)-.135)); d=np.minimum(d,np.maximum(np.maximum(x-.105,np.abs(y+.105)-.009),np.abs(z-.013)-.012)) # 伏せた鐘の紋
        for i in range(9):
            for s in(-1,1): yy=.27-i*.075; xx=(np.sqrt(max(0,R*R-min(yy-.06,0)**2))-(R-.285) if yy<.06 else .285)-.013; d=np.minimum(d,L(p[0]-s*xx,y-yy,z-.02)-.0075)
        for yy in(-.06,.12): d=np.minimum(d,np.maximum(np.maximum(np.abs(L((p[0])*1.,(z+.012)*1.5)-.07)-.008,np.abs(y-yy)-.02),z+.005))
        return d*.85+.0015*fbm(p,40,2)
    return mod((-.34,-.62,-.17),(.34,.42,.06),.0065,f),1500,'metal'
def a_longsword():
    def f(p):
        t=np.clip((p[1]-.14)/1.0,0,1); w=.031*(1-.30*t)*np.where(t>.93,np.sqrt(np.maximum((1-t)/.07,0)),1)+.0015*np.clip(noise(p,26)-.4,0,1)*-6; b=np.maximum(np.abs(p[0])/np.maximum(w,.002)*.0075+np.abs(p[2])-.0075,np.maximum(.12-p[1],p[1]-1.14))*.6; b=np.maximum(b,-(L(p[0],(np.abs(p[2])-.0095)*1.2)-.005)*(p[1]<.8))
        d=np.minimum(b,np.maximum(box(p,(0,.125+0,0),(.125,.05,.013),.004),np.abs(p[1]-.125-.9*p[0]**2-.0)-.014)); d=np.minimum(d,cap(p,(0,-.16,0),(0,.12,0),.0155,.018)+.0018*np.sin(p[1]*380+np.arctan2(p[0],p[2]))); return np.minimum(d,np.minimum(ell(p,(0,-.185,0),(.026,.034,.022)),L(L(p[0],p[1]+.225)-.014,p[2])-.005))
    return mod((-.16,-.26,-.05),(.16,1.17,.05),.0047,f),1100,'steel'
def a_bow():
    def f(p):
        y=np.abs(p[1]); t=np.clip(y/.80,0,1); z=-.02-.22*t**2+.07*np.clip((t-.86)/.14,0,1)**1.5; r=.019*(1-.55*t); q=L(p[0]/1.15,(p[2]-z)*.92)-r-.002*np.sin(y*120)*(y<.62)*(y>.12)
        d=np.maximum(q,y-.80)*.8; d=np.minimum(d,np.maximum(L(p[0],p[2]+.024)-.024-.0015*np.sin(p[1]*340),y-.075)); return np.minimum(d,L(p[0],y-.78,p[2]+.21)-.013)
    return mod((-.05,-.85,-.32),(.05,.85,.05),.006,f),800,'wood'
def a_arrow():
    def f(p):
        d=cap(p,(0,-.40,0),(0,.36,0),.0085); t=np.clip((p[1]-.34)/.11,0,1); d=np.minimum(d,np.maximum(np.abs(p[0])/np.maximum(.027*(1-t),.001)*.008+np.abs(p[2])-.008,np.maximum(.34-p[1],p[1]-.45))*.6)
        for k in(0,1): a=[p[0],p[2]]; d=np.minimum(d,np.maximum(np.maximum(np.abs(a[k])-.0032,np.abs(a[1-k])-.030),np.abs(p[1]+.31)-.07-.6*np.abs(a[1-k])))
        return d
    return mod((-.04,-.43,-.04),(.04,.47,.04),.0045,f),220,'wood'
def a_bell_staff():
    def f(p):
        d=cap(p,(0,-.95,0),(0,1.12,0),.017,.015)+.003*noise(p,16)+.0015*np.sin(p[1]*90)
        for i in range(12): a0,a1=np.pi*(-.0+i/12*1.5),np.pi*((i+1)/12*1.5); c=(.17,1.12); r0,r1=.17-.005*i,.17-.005*(i+1); d=np.minimum(d,cap(p,(c[0]-np.cos(a0)*r0,c[1]+np.sin(a0)*r0,0),(c[0]-np.cos(a1)*r1,c[1]+np.sin(a1)*r1,0),.0155-.0006*i))
        return d
    return mod((-.05,-1.0,-.05),(.40,1.36,.05),.0065,f),900,'wood'
def a_bell_staff_i():
    def f(p):
        d=9.
        for cx,cy,s in((.17,1.235,.20),(.335,1.10,.09),(.02,.92,.075)):
            y=(p[1]-cy)/s; t=np.clip(-y,0,1); r=(.27+.20*t+.30*t**5)*s; e=np.maximum(shell(L(p[0]-cx,p[2])-r,.0055),np.maximum(p[1]-cy,cy-s-p[1])); e=np.minimum(e,np.maximum(L(p[0]-cx,p[2])-.3*s,np.abs(p[1]-cy)-.008)); e=np.minimum(e,L(p[0]-cx,p[1]-cy+s*.95,p[2])-.13*s); e=np.minimum(e,cap(p,(cx,cy,0),(cx,cy+.05,0),.006)); d=np.minimum(d,e)
        for y in(-.9,.0,.18,1.0): d=np.minimum(d,np.maximum(L(p[0],p[2])-.022,np.abs(p[1]-y)-.012))
        return np.minimum(d,cap(p,(0,-.93,0),(0,-1.04,0),.019,.003))
    return mod((-.06,-1.06,-.15),(.42,1.32,.15),.0062,f),1500,'brass'
def a_claw():
    def f(p):
        d=box(p,(0,.05,0),(.052,.018,.022),.008); d=np.minimum(d,cap(p,(-.05,0,0),(.05,0,0),.014))
        for i in range(3):
            x=(i-1)*.04; u=np.clip((p[1]-.05)/.42,0,1); zc=.015+.10*u**2-.02*u; w=.021*(1-u)**.7+.0015; q=np.maximum(np.abs(p[2]-zc)-w,np.maximum(.04-p[1],p[1]-.47)); d=np.minimum(d,np.maximum(q,np.abs(p[0]-x*(1+.6*u))-.006*(1-.5*u))*.75)
        return d+.0015*noise(p,40)
    return mod((-.09,-.04,-.05),(.09,.5,.14),.0048,f),700,'steel'
def a_mast_spear():
    def f(p):
        r=.050-.010*np.clip((p[1]+1.0)/3.0,0,1); d=L(p[0],p[2])-r+.004*noise([p[0]*30,p[1]*2.4,p[2]*30],1.)+.003*fbm(p,9); d=np.maximum(d,np.maximum(p[1]-2.02,-1.02-p[1]-.10*noise([p[0]*28,p[1]*0,p[2]*28],1.)))
        for y0,y1 in((-.16,.20),(1.10,1.24),(1.62,1.70)): d=np.minimum(d,np.maximum(L(p[0],p[2])-r-.010-.006*np.abs(np.sin(p[1]*105+.5*np.arctan2(p[0],p[2]))),np.maximum(p[1]-y1,y0-p[1])))
        d=np.minimum(d,np.maximum(cap(p,(-.23,1.34,0),(.30,1.42,0),.024,.019)+.004*noise(p,20),p[0]-.24-.05*noise([p[1]*40,p[1]*0,p[2]*40],1.)));  return np.minimum(d,cap(p,(.18,1.41,0),(.012,1.62,0),.007))
    return mod((-.30,-1.16,-.10),(.34,2.05,.10),.0105,f),1700,'wood'
def a_mast_spear_i():
    def f(p):
        t=np.clip((p[1]-2.0)/.55,0,1); w=.090*np.where(t<.16,t/.16,((1-t)/.84)**.85); d=np.maximum(np.abs(p[0])/np.maximum(w,.003)*.022+np.abs(p[2])-.022,np.maximum(1.98-p[1],p[1]-2.55))*.6; d=np.minimum(d,np.maximum(L(p[0],p[2])-.054+.02*np.clip((p[1]-1.86)/.22,0,1),np.abs(p[1]-1.96)-.12))
        for s in(-1,1): d=np.minimum(d,cap(p,(s*.05,2.10,0),(s*.15,1.90,0),.018,.004))
        for y in(-1.0,.86,1.5): d=np.minimum(d,np.maximum(L(p[0],p[2])-.060,np.abs(p[1]-y)-.022))
        return np.minimum(d,L(L(p[0]-.075,p[1]-.86)-.035,p[2])-.009)+.002*fbm(p,22,3)
    return mod((-.20,-1.06,-.09),(.20,2.6,.09),.0082,f),1500,'metal'
def a_club_timber():
    def f(p):
        t=np.clip((p[1]+.25)/1.6,0,1); w=.034+.075*np.clip(t*1.5-.28,0,1); g_=.006*noise([p[0]*26,p[1]*1.8,p[2]*26],1.); q=[p[0]-.05*np.sin(t*2.2),p[1],p[2]]; d=np.maximum(np.abs(q[0])-w,np.abs(q[2])-w*.86); d=np.maximum(d,(np.abs(q[0])+np.abs(q[2]))*.7071-w*1.12)
        d=np.maximum(d+g_,np.maximum(-.34-p[1],p[1]-1.30-.13*noise([q[0]*13,p[1]*0,q[2]*13],1.))); 
        d=np.minimum(d,np.maximum(box(rot(p,(.10,.92,0),2,-38),(.10,1.02,0),(.034,.17,.04),.006)+g_,-9)); return np.minimum(d,np.maximum(L(q[0],q[2])-.047-.006*np.abs(np.sin(p[1]*95)),np.abs(p[1])-.15))
    return mod((-.22,-.38,-.16),(.34,1.48,.16),.0095,f),1300,'wood'
def a_club_timber_i():
    def f(p):
        d=9.; r=np.random.default_rng(3)
        for y in(.62,1.14): x0=.05*np.sin(np.clip((y+.25)/1.6,0,1)*2.2); d=np.minimum(d,np.maximum(np.maximum(np.maximum(np.abs(p[0]-x0)-.117,np.abs(p[2])-.103),(np.abs(p[0]-x0)+np.abs(p[2]))*.7071-.128),np.abs(p[1]-y)-.028))
        for i in range(9): a=i*2.4; y=.72+.045*i; c=A([.04+np.sin(a)*.08,y,np.cos(a)*.075]); e=c+A([np.sin(a),.2*r.normal(),np.cos(a)])*r.uniform(.07,.12); d=np.minimum(d,cap(p,c,e,.011,.004))
        return d+.002*fbm(p,20,2)
    return mod((-.22,.5,-.22),(.30,1.35,.22),.0085,f),900,'metal'
ARMS=[k[2:] for k in list(globals()) if k.startswith('a_')]
def ao(g,P,N,h):
    """細い物でも黒く潰れない陰。箱の外は距離を足して外挿する"""
    r=np.ones(len(P)); hi=np.array(g.n)-1
    for s,w in((2.5,.5),(6,.45),(12,.35)):
        q=((P+N*h*s)-g.lo)/h; c=np.clip(q,0,hi); v=map_coordinates(np.minimum(g.d,3),c.T,order=1)*1.35+np.linalg.norm(q-c,axis=1)*h; r*=1-w*np.clip(1-v/(h*s),0,1)
    return np.clip(r*1.12,0,1)
def arms(names):
    C=os.environ.get('CHOSO_CACHE','/tmp/choso_arms'); os.makedirs(C,exist_ok=True)
    for n in names or ARMS:
        bpy.ops.wm.read_factory_settings(use_empty=True); t=time.time(); g,tris,mat=globals()['a_'+n](); v,f,_=g.mesh(); o=mkmesh('m',v,f); bpy.context.view_layer.objects.active=o; o.select_set(True); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/len(f)); bpy.ops.object.modifier_apply(modifier='d')
        me=o.data; me.calc_loop_triangles(); k=len(me.vertices); c=np.empty(k*3,np.float32); me.vertices.foreach_get('co',c); c=c.reshape(-1,3); nn=np.empty(k*3,np.float32); me.vertices.foreach_get('normal',nn); nn=nn.reshape(-1,3); P=np.stack([c[:,0],c[:,2],-c[:,1]],1); N=np.stack([nn[:,0],nn[:,2],-nn[:,1]],1)
        ix=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',ix); a=ao(g,P,N,g.h); np.savez(f'{C}/{n}.npz',P=P.astype('<f4'),N=np.concatenate([np.round(N*127),np.round(a[:,None]*127)],1).astype(np.int8),I=ix.astype('<u2'),mat=mat); print(f'{n}: hi {len(f)} -> {len(ix)//3} tris {time.time()-t:.1f}s',flush=True)
    if not all(os.path.exists(f'{C}/{n}.npz') for n in ARMS): return
    blob=b'';idx={}
    for n in ARMS:
        z=np.load(f'{C}/{n}.npz'); idx[n]=dict(mat=str(z['mat']),v=len(z['P']),i=len(z['I']),o=len(blob)); b=z['P'].tobytes()+z['N'].tobytes()+z['I'].tobytes(); blob+=b+b'\0'*(-len(b)%4)
    out=os.path.join(HERE,'../game/assets'); open(out+'/arms.bin','wb').write(blob); json.dump(idx,open(out+'/arms.json','w')); print('arms.bin',len(blob))

ROSTER=['knight','archer','monk','diver','giant','boss_salt']
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if x[0]!='-']
    if a[:1]==['arms']: arms(a[1:])
    else:
        for n in a or ROSTER: setattr(bc,n,globals()[n]); bc.build(n)
