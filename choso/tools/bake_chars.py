"""人物を造形し、高密度メッシュの凹凸・色・質感を軽いメッシュへ焼く。 python bake_chars.py [player soldier boss]"""
import sys, os, json, time
import numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdfkit import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/assets/chars'); os.makedirs(OUT, exist_ok=True)

J = dict(hips=(0,1.0,0), spine=(0,1.14,0), chest=(0,1.32,0), neck=(0,1.55,0), head=(0,1.63,.01))
for s, n in ((1,'L'), (-1,'R')):
    J.update({'clav'+n:(s*.05,1.49,0), 'arm'+n:(s*.195,1.475,-.01), 'fore'+n:(s*.383,1.25,-.015), 'hand'+n:(s*.553,1.045,.01),
              'thigh'+n:(s*.1,.95,0), 'shin'+n:(s*.12,.52,.012), 'foot'+n:(s*.13,.09,-.015), 'toe'+n:(s*.14,.03,.13)})
BONES = list(J)
METAL, CLOTH, LEATHER, FLESH, MAIL, GOLD, CRUST = range(7)

def lerp(a, b, t): return tuple(a[i] + (b[i]-a[i])*t for i in range(3))
def bb(*ps, r=.1):
    a = np.array(ps); return a.min(0)-r, a.max(0)+r
def nmir(s): return 'L' if s > 0 else 'R'

def body(g, mat, fat=1.0, legs=None):
    legs = mat if legs is None else legs
    """鎧の下の体"""
    t = g.part('torso', mat, ['spine','chest','hips'])
    g.add(t, lambda p: smin(smin(ell(p,(0,1.36,-.005),(.175*fat,.2,.115*fat)), ell(p,(0,1.14,0),(.145*fat,.17,.1*fat)),.06), ell(p,(0,.98,-.01),(.165*fat,.12,.115*fat)),.06),(-.3,.8,-.25),(.3,1.65,.25))
    n = g.part('neck', mat, ['neck']); g.add(n, lambda p: cap(p,(0,1.46,-.01),(0,1.66,.01),.062), (-.12,1.4,-.12),(.12,1.7,.12), .03)
    for s in (1,-1):
        m = nmir(s); a,f,h = J['arm'+m],J['fore'+m],J['hand'+m]; th,sh,ft,to = J['thigh'+m],J['shin'+m],J['foot'+m],J['toe'+m]
        u = g.part('arm'+m, mat, ['arm'+m]); g.add(u, lambda p: smin(ell(p,a,(.07*fat,.075*fat,.07*fat)),cap(p,a,f,.054*fat,.043*fat),.03), *bb(a,f,r=.12), k=.02)
        u = g.part('fore'+m, mat, ['fore'+m]); g.add(u, lambda p: smin(cap(p,f,h,.043*fat,.031),cap(p,lerp(f,h,.1),lerp(f,h,.5),.047*fat,.036),.02), *bb(f,h,r=.1), k=.01)
        u = g.part('thigh'+m, legs, ['thigh'+m]); g.add(u, lambda p: cap(p,th,sh,.088*fat,.056*fat), *bb(th,sh,r=.14), k=.03)
        u = g.part('shin'+m, legs, ['shin'+m]); g.add(u, lambda p: smin(cap(p,sh,ft,.052*fat,.037),cap(p,lerp((sh[0],sh[1],sh[2]-.02),ft,.12),lerp((sh[0],sh[1],sh[2]-.015),ft,.45),.05*fat,.04),.03), *bb(sh,ft,r=.12), k=.015)

def hands(g, mat, sc=1.0):
    """柄を握った手"""
    for s in (1,-1):
        m = nmir(s); f,h = np.array(J['fore'+m]),np.array(J['hand'+m]); d = (h-f)/np.linalg.norm(h-f); u = g.part('hand'+m, mat, ['hand'+m])
        c = h + d*.055*sc
        side = np.array([0,0,1.]); nrm = np.cross(d, side)*s
        g.add(u, lambda p: cap(p,h,c,.03*sc,.036*sc), *bb(h,c,r=.09), k=.01)
        for i in range(4):
            z = (i-1.5)*.021*sc; k = c + d*.028*sc + side*z; e = k + d*.012*sc - nrm*.042*sc; q = e - d*.036*sc - nrm*.004
            g.add(u, lambda p: np.minimum(cap(p,k,e,.0125*sc,.0115*sc),cap(p,e,q,.0115*sc,.0105*sc)), *bb(k,e,q,r=.03), k=.004)
        k = h + d*.02 + side*.032*sc; e = k + d*.045*sc - nrm*.035*sc
        g.add(u, lambda p: cap(p,k,e,.0135*sc,.011*sc), *bb(k,e,r=.03), k=.006)

def boots(g, mat, plate=None):
    for s in (1,-1):
        m = nmir(s); sh,ft,to = J['shin'+m],J['foot'+m],J['toe'+m]; u = g.part('foot'+m, mat, ['foot'+m]); v = g.part('toe'+m, mat, ['toe'+m,'foot'+m])
        cutf = lambda p,d: np.maximum(d, .004-p[1])
        g.add(u, lambda p: cutf(p, smin(cap(p,(ft[0],.045,-.05),(to[0],.035,.09),.042,.044),cap(p,(ft[0],.17,-.015),(ft[0],.06,-.02),.05,.047),.04)), (ft[0]-.12,-.01,-.15),(ft[0]+.12,.26,.2), k=.01)
        g.add(v, lambda p: cutf(p, cap(p,(to[0],.03,.08),(to[0]+.004*s,.022,.175),.045,.03)), (to[0]-.1,-.01,.02),(to[0]+.1,.1,.24), k=.015)
        if plate is not None:
            for i in range(5):
                z = .02+i*.034; y = .098-i*.012; w = .054-i*.002; pid = v if i>2 else u
                q = g.part('sab%d%s'%(i,m), plate, ['toe'+m] if i>2 else ['foot'+m])
                g.add(q, lambda p: cutf(p, np.maximum(np.abs(ell(p,(ft[0]+.01*s*i/4,.02,z),(w,y-.012,.034)))-.0035, .012-p[1])), (ft[0]-.1,0,z-.05),(ft[0]+.1,.12,z+.05))

def shell(d, t): return np.abs(d)-t
def solid(d, t): return d-t
DRAFT='--draft' in sys.argv
def robe(g, top, bot, r0, r1, mat, folds=13, seed=0, hem=.16, zs=.78, split=True, name='skirt', thick=.007):
    """襞と破れのある裾布"""
    u = g.part(name, mat, ['SKIRT'])
    def f(p):
        t = np.clip((top-p[1])/(top-bot),0,1.2); a = np.arctan2(p[0],p[2]/zs); r = L(p[0],p[2]/zs)
        am = .004+.028*t**1.3
        fold = am*(np.sin(a*folds+2.4*noise([p[0]*0+seed+a*1.1,p[1]*1.2,p[1]*0],1.0))*.65+.5*np.sin(a*(folds*1.7)+seed+3*t))
        R = r0+(r1-r0)*t**.85+fold+.008*fbm([c+seed for c in p],9)
        d = shell(r-R, thick)*.7
        edge = bot+hem*(.5+.5*noise([a*2.2+seed,a*0,a*0],1.7))+.05*noise([a*9+seed,p[1]*3,a*0],2)
        d = np.maximum(np.maximum(d, edge-p[1]), p[1]-top)
        if split: d = np.maximum(d, .018+.10*t-np.where(p[2]>0,np.abs(p[0]+.01),9))
        holes = noise([c*1.+seed for c in p],22)*.5+noise([c+seed for c in p],9)*.6
        return np.maximum(d, (holes-(.98-.33*t))*.03)
    g.add(u, f, (-r1-.1,bot-.05,-r1-.1),(r1+.1,top+.02,r1+.1))

def plate_legs(g, mat, heavy=1.0):
    for s in (1,-1):
        m = nmir(s); th,sh,ft = J['thigh'+m],J['shin'+m],J['foot'+m]
        u = g.part('greave'+m, mat, ['shin'+m]); a=lerp(sh,ft,.12); b=lerp(sh,ft,.93)
        g.add(u, lambda p: np.maximum(np.maximum(solid(cap(p,a,b,.068*heavy,.05*heavy)-.012*np.exp(-((p[0]-sh[0])/.014)**2)*(p[2]>0),.004), p[1]-a[1]),b[1]-p[1]), *bb(a,b,r=.13))
        for y in (a[1]-.01,b[1]+.012): g.add(u, lambda p: L(L((p[0]-lerp(a,b,(a[1]-y)/(a[1]-b[1]))[0]),p[2]-.004)-(.069 if y>.3 else .052)*heavy,p[1]-y)-.006, (sh[0]-.14,y-.03,-.14),(sh[0]+.14,y+.03,.14))
        u = g.part('poleyn'+m, mat, ['shin'+m,'thigh'+m]); g.add(u, lambda p: np.maximum(solid(ell(p,(sh[0],sh[1]+.005,sh[2]+.012),(.075*heavy,.078,.078*heavy)),.0045),-.03-p[2]), *bb(sh,r=.13))
        g.add(u, lambda p: ell(p,(sh[0]+s*.078*heavy,sh[1],sh[2]),(.012,.042,.042)), *bb((sh[0]+s*.07,sh[1],sh[2]),r=.07))
        for i in (1,2): g.add(u, lambda p: np.maximum(solid(ell(p,(sh[0],sh[1]+.035*i,sh[2]+.008),(.08*heavy,.06,.078*heavy)),.004),np.maximum(-.01-p[2],np.abs(p[1]-sh[1]-.05*i)-.022)), *bb(sh,r=.18))
        u = g.part('cuisse'+m, mat, ['thigh'+m]); a=lerp(th,sh,.18); b=lerp(th,sh,.82)
        g.add(u, lambda p: np.maximum(np.maximum(np.maximum(solid(cap(p,a,b,.102*heavy,.075*heavy),.0045), p[1]-a[1]),b[1]-p[1]),-.035-p[2]), *bb(a,b,r=.16))

def plate_arms(g, mat, big=1.0, only=None):
    for s in ((1,-1) if only is None else (only,)):
        m = nmir(s); a,f,h = J['arm'+m],J['fore'+m],J['hand'+m]
        u = g.part('paul'+m, mat, ['arm'+m,'PAUL'+m])
        for i in range(5):
            c = lerp((a[0]-.005*s,a[1]+.022,a[2]),f,.015+.13*i); R = (.108-.0065*i)*big
            g.add(u, lambda p: np.maximum(np.maximum(solid(ell(p,c,(R,R*.93,R*1.02)),.0045), -(p[1]-c[1]+(p[0]-c[0])*s*.75)-.022-.006*i), (-(p[0]-c[0])*s-R*.72)), *bb(c,r=.16*big))
            g.add(u, lambda p: np.maximum(solid(ell(p,c,(R,R*.93,R*1.02)),.0085), np.abs(p[1]-c[1]+(p[0]-c[0])*s*.75+.016+.006*i)-.006), *bb(c,r=.16*big))
        u = g.part('rere'+m, mat, ['arm'+m]); q=lerp(a,f,.45); w=lerp(a,f,.86)
        g.add(u, lambda p: np.maximum(solid(cap(p,q,w,.062,.056),.004),(cap(p,q,w,.001)-.066)), *bb(q,w,r=.1))
        u = g.part('elb'+m, mat, ['fore'+m,'arm'+m]); g.add(u, lambda p: np.maximum(solid(ell(p,f,(.066,.066,.066)),.0045),p[2]-.03), *bb(f,r=.1))
        g.add(u, lambda p: ell(p,(f[0]+.045*s,f[1]-.01,f[2]-.05),(.03,.045,.012)), *bb(f,r=.13), k=.01)
        u = g.part('vamb'+m, mat, ['fore'+m]); q=lerp(f,h,.2); w=lerp(f,h,.97); d=np.array(h)-f; d=d/np.linalg.norm(d)
        ax = lambda p: sum((p[i]-f[i])*d[i] for i in range(3))
        g.add(u, lambda p: np.maximum(np.maximum(solid(cap(p,q,w,.056,.043),.0045),.05-ax(p)),ax(p)-.255), *bb(q,w,r=.1))
        cu = g.part('cuff'+m, mat, ['hand'+m]); g.add(cu, lambda p: np.maximum(solid(L(*[p[i]-f[i]-d[i]*ax(p) for i in range(3)])-(.044+.12*np.maximum(.265-ax(p),0)),.004),np.maximum(.175-ax(p),ax(p)-.29)), *bb(q,w,r=.12))
        for t in (.055,.25): g.add(u, lambda p: L(L(*[p[i]-f[i]-d[i]*ax(p) for i in range(3)])-(.058 if t<.1 else .045),ax(p)-t)-.005, *bb(q,w,r=.1))

def cuirass(g, mat, trim, w=1.0):
    u = g.part('cuirass', mat, ['chest'])
    top = lambda p: np.maximum(p[1]-1.53, 1.15-p[1])
    neckhole = lambda p: .083-L(p[0],(p[2])/1.05)-np.maximum(1.47-p[1],0)*2
    arm = lambda p: .075-L(np.minimum(np.abs(p[0])-.225*w,0),p[1]-1.42)
    f0 = lambda p: smin(ell(p,(0,1.37,.006),(.198*w,.235,.152)), ell(p,(0,1.2,.002),(.158*w,.14,.122)),.05)-.014*np.exp(-(p[0]/.02)**2)*(p[2]>0)
    g.add(u, lambda p: np.maximum(np.maximum(solid(f0(p),.005),top(p)),np.maximum(neckhole(p),arm(p))), (-.3,1.1,-.25),(.3,1.6,.25))
    e = g.part('trim', trim, ['chest'])
    g.add(e, lambda p: np.maximum(solid(f0(p),.0095),np.minimum(np.maximum(np.abs(neckhole(p)+.007)-.007,1.44-p[1]),np.abs(p[1]-1.158)-.008)), (-.3,1.1,-.25),(.3,1.6,.25))
    g.add(u, lambda p: np.maximum(solid(f0(p),.0085),np.abs(p[1]-1.29-.35*np.abs(p[0]))-.004), (-.3,1.1,-.25),(.3,1.6,.25))
    for i in range(4):
        q = g.part('fauld%d'%i, mat, ['hips'] if i>1 else ['spine','hips']); y=1.145-i*.042; r=.152*w+i*.013
        g.add(q, lambda p: np.maximum(solid(L(p[0],p[2]/.78)-r-(y-p[1])*.35,.0045),np.abs(p[1]-y+.02)-.03), (-.3,y-.08,-.25),(.3,y+.04,.25))
        g.add(q, lambda p: L((L(p[0],p[2]/.78)-r-.0175),p[1]-y+.048)-.0055, (-.3,y-.08,-.25),(.3,y+.04,.25))

def belt(g, y, r, mat=LEATHER):
    u = g.part('belt', mat, ['hips']); tilt = lambda p: p[1]-y-.12*p[0]
    g.add(u, lambda p: np.maximum(shell(L(p[0],p[2]/.78)-r,.007),np.abs(tilt(p))-.02), (-.35,y-.1,-.3),(.35,y+.1,.3))
    b = g.part('buckle', GOLD, ['hips']); g.add(b, lambda p: shell(box(p,(.02,y,r*.78+.008),(.026,.026,.02),.006),.004), (-.05,y-.06,r*.78-.02),(.09,y+.06,r*.78+.03))
    for x,z,sz in ((-.13,.09,.04),(.17,-.02,.035),(-.16,-.05,.045)):
        g.add(u, lambda p: box(p,(x*1.12,y-.055,z*1.05),(sz*.8,sz,sz*.6),.012)+.003*fbm(p,30,2), *bb((x*1.12,y-.05,z*1.05),r=.09), k=.006)

def hood(g, mat, open_=.075, big=1.0):
    u = g.part('hood', mat, ['head']); c=(0,1.735,-.012)
    w = lambda p: .006*np.sin(p[1]*70+5*noise(p,7)+p[0]*20)+.01*fbm(p,11,3)
    def f(p):
        d = smin(ell(p,c,(.128*big,.165*big,.15*big)), ell(p,(0,1.80,-.09),(.075,.09,.1)),.07)+w(p)
        d = shell(d,.007)
        o = L(p[0]/.82,(p[1]-1.725)/1.45)-open_
        return np.maximum(np.maximum(d,np.where(p[2]>.0,-o,-9)),1.62-p[1])
    g.add(u,f,(-.25,1.5,-.28),(.25,2.0,.22))
    g.add(u,lambda p: np.where(p[2]>0,L(L(p[0]/.82,(p[1]-1.725)/1.45)-open_-.006,shell(smin(ell(p,c,(.128*big,.165*big,.15*big)),ell(p,(0,1.80,-.09),(.075,.09,.1)),.07)+w(p),0))-.0095,9),(-.25,1.55,-.0),(.25,2.,.22),k=.008)
    cowl(g, mat)
def cowl(g, mat):
    v = g.part('cowl', mat, ['chest','COWL'])
    def k(p):
        t = np.clip((1.66-p[1])/.26,0,1.2); a=np.arctan2(p[0],p[2]); R=.092+.125*t**.75
        d = L(p[0]*(1-.22*t),p[2]*(1+.12*t))-R-(.004+.014*t)*np.sin(a*9+3*noise(p,3))-.012*fbm(p,8,3)-.012*np.sin(t*15+2*np.sin(a*2))*(1-t)
        return np.maximum(np.maximum(shell(d,.008)*.75,p[1]-1.67),1.41+.035*noise([a*3,a*0,a*0],1.5)-p[1])
    g.add(v,k,(-.33,1.32,-.33),(.33,1.7,.33),k=.012)

def helm(g, mat, trim=None):
    u = g.part('helm', mat, ['head'])
    base = lambda p: smin(ell(p,(0,1.755,.0),(.098,.122,.122)),cap(p,(0,1.62,.012),(0,1.74,.008),.083,.092,1.2),.03)-.022*np.exp(-(p[0]/.022)**2)*np.clip((p[2])/.08,0,1)*np.clip(1-np.abs(p[1]-1.7)/.1,0,1)
    g.add(u,lambda p: np.maximum(solid(base(p),.0055),1.595-p[1]),(-.2,1.55,-.2),(.2,1.95,.22))
    g.add(u,lambda p: np.maximum(solid(base(p),.0105),np.minimum(np.minimum(np.abs(p[1]-1.785)-.007,np.abs(p[1]-1.603)-.007),np.maximum(np.abs(p[0])-.006,1.79-p[1]))),(-.2,1.55,-.2),(.2,1.95,.22))
    g.cut(lambda p: np.maximum(np.maximum(np.abs(p[1]-1.757+.18*np.abs(p[0]))-.0075,np.abs(np.abs(p[0])-.043)-.034),.03-p[2]),(-.12,1.7,.02),(.12,1.8,.2))
    for i in range(3):
        for j in range(4):
            for s in (1,-1): 
                x=s*(.03+.014*j); y=1.695-.018*i
                g.cut(lambda p: np.maximum(L(p[0]-x,p[1]-y)-.0038,.03-p[2]),(x-.02,y-.02,.02),(x+.02,y+.02,.2))
    k = g.part('dark', LEATHER, ['head']); g.add(k,lambda p: ell(p,(0,1.745,.0),(.08,.1,.095)),(-.15,1.6,-.15),(.15,1.9,.15))

def wraps(g):
    """脛の巻き布と、たるんだ股引"""
    for s in (1,-1):
        m = nmir(s); th,sh,ft = J['thigh'+m],J['shin'+m],J['foot'+m]
        u = g.part('shin'+m, CLOTH, ['shin'+m]); g.add(u, lambda p: cap(p,lerp(sh,ft,.1),lerp(sh,ft,.9),.062,.05)-.006*np.abs(np.sin((p[1]+.25*p[0]*s+.12*p[2])*62))-.004*fbm(p,25), *bb(sh,ft,r=.12), k=.01)
        u = g.part('thigh'+m, CLOTH, ['thigh'+m]); g.add(u, lambda p: cap(p,th,sh,.098,.074)+.013*np.sin(p[1]*48+4*noise(p,6)+p[0]*20)*np.clip((.75-p[1])*4,0.2,1)+.012*fbm(p,12), *bb(th,sh,r=.16), k=.02)
def skull(g):
    """干からびた顔"""
    u = g.part('head', FLESH, ['head'])
    def f(p):
        d = smin(ell(p,(0,1.775,-.012),(.078,.098,.098)),ell(p,(0,1.69,.03),(.055,.075,.062)),.035)
        d = smin(d,cap(p,(-.05,1.735,.055),(.05,1.735,.055),.014),.022)
        d = smin(d,cap(p,(-.045,1.776,.072),(.045,1.776,.072),.011),.018)
        d = smin(d,cap(p,(0,1.765,.085),(0,1.722,.106),.007,.011),.012)
        for s in (1,-1):
            d = -smin(-d,ell(p,(s*.031,1.752,.092),(.018,.014,.022)),.012)
            d = -smin(-d,ell(p,(s*.047,1.70,.064),(.016,.028,.016)),.016)
        d = -smin(-d,ell(p,(0,1.682,.098),(.026,.009,.02)),.008)
        return d+.0025*fbm(p,40,3)+.0015*np.sin(p[1]*260+6*noise(p,14))
    g.add(u,f,(-.14,1.58,-.16),(.14,1.92,.17),k=.02)

def barnacle(g, n, seed, region):
    r = np.random.default_rng(seed); u = g.part('crust', CRUST, ['NEAREST']); k=0; tries=0
    while k<n and tries<n*60:
        tries+=1; c = region(r); i = np.round((c-g.lo)/g.h).astype(int)
        if (i<2).any() or (i>=g.n-2).any() or abs(g.d[tuple(i)])>.012: continue
        k+=1; R = r.uniform(.008,.026)
        gr = np.array([g.d[i[0]+1,i[1],i[2]]-g.d[i[0]-1,i[1],i[2]],g.d[i[0],i[1]+1,i[2]]-g.d[i[0],i[1]-1,i[2]],g.d[i[0],i[1],i[2]+1]-g.d[i[0],i[1],i[2]-1]]); gr/=np.linalg.norm(gr)+1e-6
        e = c+gr*R*1.1
        g.add(u,lambda p: np.maximum(cap(p,c-gr*R*.3,e,R*1.1,R*.6),-(cap(p,c+gr*R*.8,e+gr*R,R*.33,R*.4))),*bb(c,e,r=R*2+.01),k=.004)

def player():
    g = Grid((-.75,-.01,-.42),(.75,2.02,.42),.0055)
    body(g,MAIL); hands(g,LEATHER); boots(g,LEATHER,METAL); plate_legs(g,METAL); plate_arms(g,METAL); cuirass(g,METAL,GOLD)
    robe(g,1.06,.42,.19,.31,CLOTH,seed=2); belt(g,1.03,.207); helm(g,METAL); hood(g,CLOTH)
    return g,dict(tris=15000,tex=2048,cloth=(.07,.021,.018),cloth2=(.026,.012,.011),metal=(.24,.235,.23),rust=.78,wet=.3)

def soldier():
    g = Grid((-.75,-.01,-.45),(.75,2.02,.45),.0065)
    body(g,FLESH,.86,CLOTH); skull(g); cowl(g,CLOTH); wraps(g); hands(g,FLESH,.95); boots(g,LEATHER)
    plate_arms(g,METAL,.92,only=-1)
    robe(g,1.52,.98,.13,.19,CLOTH,seed=8,hem=.2,zs=.72,folds=9,split=False,name='tunic'); robe(g,1.07,.38,.165,.27,CLOTH,seed=5,hem=.34,folds=11); belt(g,1.03,.183)
    u = g.part('kettle', METAL, ['head']); 
    g.add(u,lambda p: np.maximum(shell(ell(p,(0,1.79,-.005),(.098,.115,.12)),.005),1.80-p[1]+.1*p[2]),(-.2,1.6,-.2),(.2,1.95,.2))
    g.add(u,lambda p: np.maximum(shell(p[1]-1.805-.1*p[2]+.45*(L(p[0],p[2]/1.15)-.1)+.006*fbm(p,14),.004),np.maximum(L(p[0],p[2]/1.15)-.165+.012*noise(p,18),.095-L(p[0],p[2]/1.15))),(-.22,1.7,-.24),(.22,1.9,.24))
    barnacle(g,46,3,lambda r: np.array([r.uniform(-.32,.32),r.uniform(1.1,1.9),r.uniform(-.2,.2)]))
    return g,dict(tris=8000,tex=1024,cloth=(.075,.07,.055),cloth2=(.03,.036,.03),metal=(.25,.21,.18),rust=.75,wet=.5)

def boss():
    g = Grid((-.85,-.01,-.55),(.85,2.35,.55),.0065)
    body(g,MAIL,1.18); hands(g,LEATHER,1.25); boots(g,LEATHER,METAL); plate_legs(g,METAL,1.16); plate_arms(g,METAL,1.42); cuirass(g,METAL,GOLD,1.2)
    robe(g,1.09,.1,.225,.40,CLOTH,seed=11,hem=.3,folds=15); belt(g,1.05,.25)
    # ストラ（司教の帯）
    u = g.part('stole',CLOTH,['chest','SKIRT'])
    for s in (1,-1):
        g.add(u,lambda p: np.maximum(np.maximum(shell(p[2]-.165-.09*np.clip((1.2-p[1])/.7,0,1)-.01*np.sin(p[1]*17+s),.007),np.abs(p[0]-s*(.075+.02*np.clip((1.4-p[1]),0,1)))-.038-.004*noise(p,20)),np.maximum(p[1]-1.42,.42+.08*noise(p,12)-p[1])),(-.2,.3,.1),(.2,1.45,.32))
    helm(g,METAL); hood(g,CLOTH,.088,1.1)
    # 珊瑚の冠
    r = np.random.default_rng(4); c = g.part('crown',CRUST,['head'])
    def branch(p0,d,l,rad,n):
        d=d/np.linalg.norm(d); p1=p0+d*l
        g.add(c,lambda p: cap(p,p0,p1,rad,rad*.72)+.005*noise(p,38),*bb(p0,p1,r=rad+.02),k=.012)
        if n==0: return
        for _ in range(2 if r.random()<.75 else 1): branch(p1,d+r.normal(0,.5,3)+[0,.32,0],l*r.uniform(.62,.88),rad*.72,n-1)
    for i in range(11):
        a=(i+.5)/11*2*np.pi; branch(np.array([np.sin(a)*.115,1.845,np.cos(a)*.125-.02]),np.array([np.sin(a)*.6,1.,np.cos(a)*.5]),r.uniform(.085,.125),.019,3)
    barnacle(g,170,9,lambda r: np.array([r.uniform(-.45,.45),r.uniform(.3,1.75),r.uniform(-.3,.35)]))
    return g,dict(tris=22000,tex=2048,cloth=(.085,.088,.082),cloth2=(.022,.036,.036),metal=(.2,.2,.18),rust=.72,wet=.7)

# ---------- 重み ----------
def seg(P,a,b):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-a-t[:,None]*d,axis=1),t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def weights(P,pid,parts):
    W=np.zeros((len(P),len(BONES)),np.float32); B=BONES.index; x,y,z=P.T
    def auto(M,name):
        """体の線に沿って関節で滑らかに混ぜる"""
        p=P[M]; w=np.zeros((len(p),len(BONES)),np.float32); s='L' if name.endswith('L') else 'R'
        def bl(child,parent,wd):
            j=np.array(J[child]); e={'arm':'fore','fore':'hand','hand':None,'thigh':'shin','shin':'foot','foot':'toe'}[child[:-1]]
            d=np.array(J[e+s])-j if e else j-np.array(J['fore'+s]); d/=np.linalg.norm(d)
            return ss(-wd,wd,(p-j)@d)
        n=name[:-1]
        if n=='arm':
            t=bl('arm'+s,None,.06); f=bl('fore'+s,None,.045); w[:,B('arm'+s)]=t*(1-f); w[:,B('fore'+s)]=f; w[:,B('clav'+s)]=1-t
        elif n=='fore':
            f=bl('fore'+s,None,.045); h=bl('hand'+s,None,.03); w[:,B('arm'+s)]=1-f; w[:,B('fore'+s)]=f*(1-h); w[:,B('hand'+s)]=f*h
        elif n=='thigh':
            t=ss(.05,-.08,p[:,1]-.95); f=bl('shin'+s,None,.06); w[:,B('hips')]=1-t; w[:,B('thigh'+s)]=t*(1-f); w[:,B('shin'+s)]=t*f
        elif n=='shin':
            f=bl('shin'+s,None,.06); h=ss(.14,.07,p[:,1]); w[:,B('thigh'+s)]=1-f; w[:,B('shin'+s)]=f*(1-h); w[:,B('foot'+s)]=f*h
        return w
    for i,(name,mat,bones) in enumerate(parts):
        M=pid==i
        if not M.any(): continue
        X,Y,Z=x[M],y[M],z[M]; k=bones[0]
        if k=='SKIRT' or 'SKIRT' in bones:
            t=ss(1.02,.55,Y); l=ss(-.09,.09,X)
            if name in('tunic','stole'): c=ss(1.05,1.25,Y); W[M,B('chest')]=c
            else: c=0
            W[M,B('hips')]=(1-c)*(1-t*.8); W[M,B('thighL')]=(1-c)*t*l*.8; W[M,B('thighR')]=(1-c)*t*(1-l)*.8
        elif k=='NEAREST': pass
        elif name=='torso':
            a=ss(1.02,1.14,Y); b=ss(1.2,1.34,Y); W[M,B('hips')]=1-a; W[M,B('spine')]=a*(1-b); W[M,B('chest')]=a*b
        elif name.startswith('paul'):
            s=name[-1]; W[M,B('arm'+s)]=.55; W[M,B('clav'+s)]=.45
        elif 'COWL' in bones:
            h=ss(1.56,1.68,Y); W[M,B('head')]=h; W[M,B('chest')]=1-h
        elif name=='neck':
            h=ss(1.52,1.66,Y); W[M,B('head')]=h*.5; W[M,B('neck')]=.5; W[M,B('chest')]=(1-h)*.5
        elif name[:-1] in('arm','fore','thigh','shin'): W[M]=auto(M,name)
        else:
            for b in bones: W[M,B(b)]=1/len(bones)
    un=W.sum(1)<.01
    if un.any():
        from scipy.spatial import cKDTree
        ok=np.where(~un)[0]; W[un]=W[ok[cKDTree(P[ok]).query(P[un])[1]]]
    o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True); return o.astype(np.uint8),w

# ---------- Blender ----------
def Y2B(v): return np.stack([v[:,0],-v[:,2],v[:,1]],1)
def mkmesh(name,v,f):
    me=bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',Y2B(v).astype(np.float32).ravel())
    me.loops.add(len(f)*3); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,len(f)*3,3,dtype=np.int32)); me.update(); me.validate()
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob

def material(cfg):
    m=bpy.data.materials.new('hi'); m.use_nodes=True; nt=m.node_tree; N=nt.nodes; K=nt.links; N.clear()
    def n(t,**k):
        o=N.new(t)
        for a,b in k.items(): setattr(o,a,b)
        return o
    def math(op,a,b=None,c=None,clamp=False):
        o=n('ShaderNodeMath',operation=op,use_clamp=clamp)
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): o.inputs[i].default_value=v
            else: K.new(v,o.inputs[i])
        return o.outputs[0]
    def mix(f,a,b):
        o=n('ShaderNodeMix',data_type='RGBA')
        for s,v in ((o.inputs[0],f),(o.inputs[6],a),(o.inputs[7],b)):
            if isinstance(v,tuple): s.default_value=(*v,1)
            elif isinstance(v,(int,float)): s.default_value=v
            else: K.new(v,s)
        return o.outputs[2]
    tc=n('ShaderNodeTexCoord').outputs['Object']
    def nz(sc,det=6,ro=.6,stretch=None):
        o=n('ShaderNodeTexNoise'); o.inputs['Scale'].default_value=sc; o.inputs['Detail'].default_value=det; o.inputs['Roughness'].default_value=ro
        if stretch:
            mp=n('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; K.new(tc,mp.inputs[0]); K.new(mp.outputs[0],o.inputs['Vector'])
        else: K.new(tc,o.inputs['Vector'])
        return o.outputs[0]
    at=n('ShaderNodeAttribute',attribute_name='mat').outputs['Fac']
    def isM(i): return math('COMPARE',at,float(i),.4)
    pt=n('ShaderNodeNewGeometry').outputs['Pointiness']
    ao=n('ShaderNodeAmbientOcclusion',samples=12); ao.inputs['Distance'].default_value=.06; occ=ao.outputs['AO']
    edge=math('SMOOTH_MIN',math('MULTIPLY',math('SUBTRACT',pt,.515),14.),1.,.1,clamp=True); cav=math('SUBTRACT',1.,math('MULTIPLY',math('SUBTRACT',occ,.25),1.5),clamp=True)
    big=nz(5.); mid=nz(22.); fine=nz(110.,8,.7); streak=nz(14.,6,.7,(3.,3.,.35))
    met=math('ADD',isM(METAL),isM(GOLD)); 
    rust=math('MULTIPLY',math('SUBTRACT',math('ADD',math('ADD',math('MULTIPLY',streak,.8),math('MULTIPLY',mid,.6)),math('MULTIPLY',cav,.35)),1.12-.55*cfg['rust']),5.,clamp=True)
    steel=mix(fine,tuple(c*.55 for c in cfg['metal']),cfg['metal']); steel=mix(math('MULTIPLY',edge,.6),steel,(.62,.6,.57))
    gold=mix(mid,(.16,.10,.045),(.42,.29,.13)); steel=mix(isM(GOLD),steel,gold)
    rc=mix(fine,(.045,.02,.011),(.17,.075,.032)); col=mix(rust,steel,rc)
    cl=mix(math('MULTIPLY',math('SUBTRACT',big,.3),2.,clamp=True),cfg['cloth2'],cfg['cloth']); cl=mix(math('MULTIPLY',edge,.35),cl,tuple(min(1,c*2.2+.02) for c in cfg['cloth'])); cl=mix(math('MULTIPLY',math('SUBTRACT',mid,.52),4.,clamp=True),cl,tuple(c*.5+.012 for c in cfg['cloth2']))
    sep=n('ShaderNodeSeparateXYZ'); K.new(tc,sep.inputs[0]); mud=math('MULTIPLY',math('SUBTRACT',math('ADD',.42,math('MULTIPLY',mid,.45)),sep.outputs[2]),3.,clamp=True)
    le=mix(mid,(.022,.014,.009),(.09,.052,.03)); le=mix(math('MULTIPLY',edge,.5),le,(.2,.135,.085))
    fl=mix(mid,(.12,.115,.095),(.25,.235,.19)); fl=mix(cav,fl,(.05,.03,.026)); fl=mix(math('MULTIPLY',math('SUBTRACT',streak,.5),3.,clamp=True),fl,(.09,.10,.075))
    ma=mix(edge,(.055,.052,.05),(.2,.19,.18)); cr=mix(mid,(.2,.19,.16),(.52,.48,.40)); cr=mix(cav,cr,(.045,.05,.042))
    col=mix(isM(CLOTH),col,cl); col=mix(isM(LEATHER),col,le); col=mix(isM(FLESH),col,fl); col=mix(isM(MAIL),col,ma); col=mix(isM(CRUST),col,cr)
    col=mix(math('MULTIPLY',mud,.8),col,(.075,.062,.046)); col=mix(math('MULTIPLY',cav,.65),col,(.012,.011,.010))
    def pick(vals,base):
        r=base
        for i,v in vals.items():
            r=math('ADD',math('MULTIPLY',r,math('SUBTRACT',1.,isM(i))),math('MULTIPLY',v,isM(i)))
        return r
    ro=math('ADD',math('ADD',.2,math('ADD',math('MULTIPLY',fine,.3),math('MULTIPLY',mid,.25))),math('MULTIPLY',rust,.4)); ro=pick({CLOTH:math('SUBTRACT',.95,math('MULTIPLY',big,.2*cfg['wet'])),LEATHER:math('ADD',.42,math('MULTIPLY',mid,.35)),FLESH:math('ADD',.35,math('MULTIPLY',mid,.4)),MAIL:.5,CRUST:.85},ro)
    ro=math('ADD',ro,math('MULTIPLY',mud,.3),clamp=True)
    mt=math('MULTIPLY',math('ADD',met,math('MULTIPLY',isM(MAIL),.8)),math('SUBTRACT',1.,math('MULTIPLY',math('MAXIMUM',rust,mud),.9)),clamp=True)
    # 細かな凹凸
    def wave(sc,axis):
        o=n('ShaderNodeTexWave',bands_direction=axis); o.inputs['Scale'].default_value=sc; o.inputs['Distortion'].default_value=1.2; o.inputs['Detail Scale'].default_value=3; K.new(tc,o.inputs[0]); return o.outputs[1]
    weave=math('ADD',math('MULTIPLY',wave(150,'Z'),.22),math('MULTIPLY',wave(150,'X'),.22)); 
    vo=n('ShaderNodeTexVoronoi',feature='F1'); vo.inputs['Scale'].default_value=105; K.new(tc,vo.inputs['Vector']); ring=math('ABSOLUTE',math('SUBTRACT',vo.outputs[0],.42))
    dent=math('MULTIPLY',nz(16.,2,.4),1.6)
    h=math('ADD',math('MULTIPLY',fine,.45),math('ADD',dent,math('MULTIPLY',rust,math('MULTIPLY',fine,1.4))))
    h=pick({CLOTH:math('ADD',weave,math('MULTIPLY',fine,.8)),LEATHER:math('ADD',math('MULTIPLY',mid,1.6),fine),FLESH:math('ADD',math('MULTIPLY',mid,2.),math('MULTIPLY',fine,1.2)),MAIL:math('MULTIPLY',ring,7.),CRUST:math('ADD',math('MULTIPLY',fine,2.),math('MULTIPLY',mid,2.))},h)
    bu=n('ShaderNodeBump'); bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=.0022; K.new(h,bu.inputs['Height'])
    bs=n('ShaderNodeBsdfPrincipled'); K.new(bu.outputs[0],bs.inputs['Normal'])
    em=n('ShaderNodeEmission'); out=n('ShaderNodeOutputMaterial'); cb=n('ShaderNodeCombineColor'); 
    ao2=n('ShaderNodeAmbientOcclusion',samples=24); ao2.inputs['Distance'].default_value=.22
    K.new(ao2.outputs['AO'],cb.inputs[0]); K.new(ro,cb.inputs[1]); K.new(mt,cb.inputs[2])
    def mode(k):
        for l in list(out.inputs[0].links): K.remove(l)
        if k=='normal': K.new(bs.outputs[0],out.inputs[0]); return
        for l in list(em.inputs[0].links): K.remove(l)
        K.new(col if k=='color' else cb.outputs[0],em.inputs[0]); K.new(em.outputs[0],out.inputs[0])
    return m,mode

def build(name):
    t0=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    g,cfg=globals()[name](); v,f,pid=g.mesh(); print(name,'hi',len(v),len(f),round(time.time()-t0,1))
    hi=mkmesh('hi',v,f); mats=np.array([p[1] for p in g.parts]); a=hi.data.attributes.new('mat','FLOAT','POINT'); a.data.foreach_set('value',mats[pid].astype(np.float32))
    m,mode=material(cfg); hi.data.materials.append(m)
    lo=hi.copy(); lo.data=hi.data.copy(); lo.name='lo'; bpy.context.collection.objects.link(lo); lo.data.materials.clear()
    bpy.context.view_layer.objects.active=lo; bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True)
    md=lo.modifiers.new('d','DECIMATE'); md.ratio=cfg['tris']/len(f); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.002,area_weight=.3); bpy.ops.uv.pack_islands(margin=.002,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    lm=bpy.data.materials.new('lo'); lm.use_nodes=True; lo.data.materials.append(lm); tn=lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active=tn
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.use_denoising=False; s.render.bake.use_selected_to_active=True; s.render.bake.cage_extrusion=.016; s.render.bake.max_ray_distance=.07; s.render.bake.margin=8; hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active=lo
    from PIL import Image
    T=512 if DRAFT else cfg['tex']
    for k,sm in (('color',2 if DRAFT else 5),('orm',2 if DRAFT else 5),('normal',1 if DRAFT else 4)):
        img=bpy.data.images.new(k,T,T,float_buffer=True); img.colorspace_settings.name='Non-Color'; tn.image=img; mode(k); s.cycles.samples=sm
        bpy.ops.object.bake(type='NORMAL' if k=='normal' else 'EMIT')
        px=np.empty(T*T*4,np.float32); img.pixels.foreach_get(px); px=px.reshape(T,T,4)[::-1,:,:3]
        if k=='color': px=np.where(px<=.0031308,px*12.92,1.055*np.clip(px,1e-6,None)**(1/2.4)-.055)
        Image.fromarray((np.clip(px,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{name}_{k}.webp',quality=90 if k=='normal' else 86,method=6)
        print(' baked',k,round(time.time()-t0,1))
    # 書き出し
    me=lo.data; me.calc_loop_triangles(); nl=len(me.loops); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); P=np.stack([co[:,0],co[:,2],-co[:,1]],1)
    no=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('normal',no); no=no.reshape(-1,3); NN=np.stack([no[:,0],no[:,2],-no[:,1]],1)
    vi=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',vi); uv=np.empty(nl*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    from scipy.spatial import cKDTree
    lp=pid[cKDTree(v).query(P)[1]]; si,sw=weights(P,lp,g.parts)
    key=np.concatenate([vi[:,None],np.round(uv*8192).astype(np.int32)],1); u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); q=vi[first]
    tri=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',tri); idx=inv[tri]
    w8=np.round(sw[q]*255).astype(np.int32); w8[:,0]+=255-w8.sum(1)
    n8=np.zeros((len(q),4),np.int8); n8[:,:3]=np.round(NN[q]*127)
    blob=b''.join([P[q].astype('<f4').tobytes(),uv[first].astype('<f4').tobytes(),n8.tobytes(),si[q].tobytes(),w8.astype(np.uint8).tobytes(),idx.astype('<u4').tobytes()])
    open(f'{OUT}/{name}.bin','wb').write(blob); json.dump(dict(verts=len(q),index=len(idx),bones=BONES,joints={k:list(map(float,x)) for k,x in J.items()}),open(f'{OUT}/{name}.json','w'))
    print(name,'verts',len(q),'tris',len(idx)//3,'done',round(time.time()-t0,1))
    if '--shot' in sys.argv: shot(name,lo)

def shot(name,lo):
    s=bpy.context.scene; bpy.data.objects['hi'].hide_render=True; m=lo.data.materials[0]; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    def t(k,cs):
        n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(f'{OUT}/{name}_{k}.webp'); n.image.colorspace_settings.name=cs; return n.outputs[0]
    nt.links.new(t('color','sRGB'),b.inputs['Base Color']); sp=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t('orm','Non-Color'),sp.inputs[0]); nt.links.new(sp.outputs[1],b.inputs['Roughness']); nt.links.new(sp.outputs[2],b.inputs['Metallic'])
    nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t('normal','Non-Color'),nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.45,1); w.node_tree.nodes['Background'].inputs[1].default_value=.6
    import mathutils
    for loc,e,c in (((2.5,-3,3.5),260,(1,.85,.65)),((-3,2.5,2.5),200,(.6,.75,1))):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.color=c; l.size=1.2; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(mathutils.Vector((0,0,1.1))-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera=cam; cam.data.lens=70; s.cycles.samples=24; s.cycles.use_denoising=True; s.render.resolution_x=620; s.render.resolution_y=900; s.view_settings.view_transform='AgX'
    for i,loc in enumerate(((1.6,-4.6,1.5),(-1.9,4.5,1.7))):
        cam.location=loc; cam.rotation_euler=(mathutils.Vector((0,0,1.02))-cam.location).to_track_quat('-Z','Y').to_euler(); s.render.filepath=os.path.join(os.environ.get('CHOSO_SHOT','/tmp'),f'{name}{i}.png'); bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for n in ([a for a in sys.argv[1:] if a[0]!='-'] or ['player','soldier','boss']): build(n)
