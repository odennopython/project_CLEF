"""四足（馬・猟犬）を造形し、軽いメッシュへ焼く。
 python bake_quad.py horse|hound [--look] [--draft] [--shot] [--only=color,orm,normal]
 --look は造形だけを粗く見る（焼かない）。形は .npz に一時保存し、質感ごとに分けて焼ける。"""
import sys, os, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdfkit import *
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../game/assets/chars')
TMP = os.environ.get('CHOSO_SHOT', '/tmp')
DRAFT = '--draft' in sys.argv; LOOK = '--look' in sys.argv
HIDE, HOOF, EYE, METAL, LEATHER, CLOTH, CRUST, HAIR, FLESH = range(9)

_ell = ell
def ell(p, c, r): return np.where(sum(((p[i]-c[i])/r[i])**2 for i in range(3)) < .02, -.8*min(r), _ell(p, c, r))   # 中心の特異点を避ける
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def gau(x, w): return np.exp(-(x/w)**2)
def bb(*ps, r=.1): a = np.array(ps, float); return a.min(0)-r, a.max(0)+r
def sym(lo, hi): m = max(abs(lo[0]), abs(hi[0])); return (-m, lo[1], lo[2]), (m, hi[1], hi[2])
def lerp(a, b, t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))

def loft(p, N):
    """正中面の曲線に沿った楕円断面。N=[(y,z,横半径,縦半径),...]"""
    r = None
    for (y0, z0, x0, u0), (y1, z1, x1, u1) in zip(N, N[1:]):
        dy, dz = y1-y0, z1-z0; l2 = dy*dy+dz*dz; l = l2**.5
        a = ((p[1]-y0)*dy+(p[2]-z0)*dz)/l2; t = np.clip(a, 0, 1); e = (a-t)*l
        u = ((p[1]-y0)*dz-(p[2]-z0)*dy)/l; X = x0+(x1-x0)*t; U = u0+(u1-u0)*t
        k0 = np.sqrt((p[0]/X)**2+(u/U)**2+(e/np.minimum(X, U))**2); k1 = np.sqrt((p[0]/X**2)**2+(u/U**2)**2+(e/np.minimum(X, U)**2)**2)
        d = k0*(k0-1)/np.maximum(k1, 1e-6); r = d if r is None else smin(r, d, .02)
    return r

def headframe(O, deg):
    an = np.radians(deg); F = lambda p: [p[0], (p[1]-O[0])*np.cos(an)+(p[2]-O[1])*np.sin(an), -(p[1]-O[0])*np.sin(an)+(p[2]-O[1])*np.cos(an)]
    return F, (lambda x, h_, s: (x, O[0]+h_*np.cos(an)-s*np.sin(an), O[1]+h_*np.sin(an)+s*np.cos(an)))
def frame(name):
    """造形をやり直さずに、升目と頭の座標系だけ用意する"""
    global J
    J = dict(horse=joints_horse, hound=joints_hound)[name](); g = Sculpt(*BOX[name]); g.F, g.W = headframe(*HEAD[name]); return g
HEAD = dict(horse=((1.985,1.070),50), hound=((.865,.545),17))
BOX = dict(horse=((-.42,-.012,-1.10),(.42,2.24,1.66),.0085 if LOOK else .0050), hound=((-.20,-.01,-.66),(.20,1.02,.93),.0045 if LOOK else .0029))
def EX_HORSE(): W = headframe(*HEAD['horse'])[1]; return dict(bit=[.072,*W(0,-.098,.492)[1:]], stirY=.855, seat=[0,1.60,.03], poll=[0,1.985,1.07], neckTop=[[0,1.60,.46],[0,1.755,.645],[0,1.985,.975],[0,2.01,1.06]])
def EX_HOUND(): W = headframe(*HEAD['hound'])[1]; return dict(bit=list(W(0,-.06,.24)), stirY=0, seat=[0,.76,.05], poll=[0,.89,.53], neckTop=[[0,.76,.24],[0,.81,.42],[0,.88,.53]])

class Sculpt(Grid):
    def sadd(s, pid, f, lo, hi, k=0):
        """左右対称に足す（x の絶対値で計算）"""
        lo, hi = sym(lo, hi); s.add(pid, lambda p: f([np.abs(p[0]), p[1], p[2]]), lo, hi, k)
    def carve(s, f, lo, hi, k=.01):
        lo, hi = sym(lo, hi); sl, p = s._sub(lo, hi); d = f([np.abs(p[0]), p[1], p[2]]).astype(np.float32); s.d[sl] = -smin(-s.d[sl], d, k)
    def wear(s, pid, base, t0, t1, region, lo, hi, relief=None):
        """体の表面から t0..t1 の厚みで着せる（鎧・布・革帯）"""
        sl, p = s._sub(lo, hi); b = base[sl]
        r = 0 if relief is None else relief(p); d = np.maximum(b-t1-r, region(p)).astype(np.float32); o = s.d[sl]
        s.id[sl] = np.where(d < o, pid, s.id[sl]); s.d[sl] = np.minimum(o, d)

def veins(g, pid, paths, r, k):
    for pa in paths:
        q = [np.array(project(g.d, g, np.array([c]), -r*.25)[0][0]) for c in pa]
        for a, b in zip(q, q[1:]): g.sadd(pid, lambda p: cap(p, a, b, r, r*.92), *bb(a, b, r=r+k+.012), k=k)

def project(d, g, P, off, it=14):
    """点 P を、距離場 d の「表面から off」の所へ寄せる。戻り値は位置と法線"""
    from scipy.ndimage import map_coordinates
    P = np.array(P, float); S = lambda q: map_coordinates(d, ((q-g.lo)/g.h).T, order=1, mode='nearest'); e = g.h*1.2
    def G(q): n = np.stack([S(q+np.eye(3)[i]*e)-S(q-np.eye(3)[i]*e) for i in range(3)],1); return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    for _ in range(it): P = P-(np.clip(S(P)-off,-.04,.04)*.8)[:,None]*G(P)
    return P, G(P)

def barnacle(g, n, seed, region, lo=.006, hi=.022):
    r = np.random.default_rng(seed); u = g.part('crust', CRUST, ['NEAREST']); k = tries = 0
    while k < n and tries < n*80:
        tries += 1; c = region(r); i = np.round((c-g.lo)/g.h).astype(int)
        if (i < 2).any() or (i >= g.n-2).any() or abs(g.d[tuple(i)]) > .012: continue
        k += 1; R = r.uniform(lo, hi) if r.random() < .8 else hi*1.35
        gr = np.array([g.d[i[0]+1,i[1],i[2]]-g.d[i[0]-1,i[1],i[2]], g.d[i[0],i[1]+1,i[2]]-g.d[i[0],i[1]-1,i[2]], g.d[i[0],i[1],i[2]+1]-g.d[i[0],i[1],i[2]-1]]); nl = np.linalg.norm(gr)
        if not nl > g.h*.6: continue
        gr /= nl
        e = c+gr*R*1.1
        g.add(u, lambda p: np.maximum(cap(p, c-gr*R*.3, e, R*1.1, R*.6), -(cap(p, c+gr*R*.8, e+gr*R, R*.33, R*.4))), *bb(c, e, r=R*2+.01), k=.004)

# ============================================================ 馬
def joints_horse():
    J = dict(thorax=(0,1.30,.30), loin=(0,1.42,-.05), pelvis=(0,1.42,-.30), neck1=(0,1.36,.60), neck2=(0,1.60,.82), neck3=(0,1.78,.97), head=(0,1.92,1.08), jaw=(0,1.80,1.13),
             tail1=(0,1.45,-.80), tail2=(0,1.36,-.91), tail3=(0,1.24,-.965))
    for s, n in ((1,'L'), (-1,'R')):
        J.update({'scap'+n:(s*.09,1.50,.43), 'arm'+n:(s*.155,1.07,.69), 'fore'+n:(s*.150,.93,.44), 'can'+n:(s*.142,.51,.485), 'pas'+n:(s*.138,.205,.480), 'hoof'+n:(s*.138,.092,.562), 'toe'+n:(s*.138,0,.640),
                  'thigh'+n:(s*.115,1.23,-.58), 'shin'+n:(s*.175,.95,-.315), 'hcan'+n:(s*.135,.575,-.640), 'hpas'+n:(s*.130,.215,-.618), 'hhoof'+n:(s*.130,.095,-.533), 'htoe'+n:(s*.130,0,-.456), 'stir'+n:(s*.262,1.38,.12)})
    return J

def hoof(p, c, toe, r0=.047, r1=.064, h=.088):
    """蹄：蹄冠から地面へ前へ広がる円錐台"""
    t = np.clip(1-p[1]/h, 0, 1.1); z = c[2]+(toe[2]-c[2]-r1)*t; R = r0+(r1-r0)*t
    q = np.where(p[2]-z < 0, (p[2]-z)*1.05, p[2]-z); d = L(p[0]-c[0], q)-R+.0016*np.sin(p[1]*420)
    return np.maximum(np.maximum(d*.9, .001-p[1]), p[1]-h)

def horse():
    global J
    J = joints_horse(); g = Sculpt((-.42,-.012,-1.10), (.42,2.24,1.66), .0085 if LOOK else .0050)
    S = {k[:-1]: J[k] for k in J if k[-1] == 'L' and k[:-1]+'R' in J}
    t = g.part('torso', HIDE, ['TORSO'])
    # 胴：胸郭・腹・腰・骨盤。痩せて腹が巻き上がる
    def trunk(p):
        d = smin(ell(p,(0,1.190,.20),(.216,.355,.49)), ell(p,(0,1.245,-.17),(.172,.255,.37)), .10)
        d = smin(d, ell(p,(0,1.335,-.50),(.168,.225,.35)), .09)
        d = smin(d, ell(p,(0,1.10,.57),(.150,.205,.225)), .08)                      # 胸前
        d = smin(d, cap(p,(0,1.555,.40),(0,1.475,.14),.034,.030), .075)              # 鬐甲
        d = smin(d, cap(p,(0,1.485,.12),(0,1.545,-.36),.020,.022), .05)              # 背骨の稜線
        d = smin(d, cap(p,(0,1.555,-.40),(0,1.43,-.80),.040,.040), .07)              # 仙骨から尾根
        return d
    g.sadd(t, trunk, (-.36,.78,-1.0), (.36,1.72,.90))
    # 首
    n = g.part('neck', HIDE, ['NECK'])
    g.sadd(n, lambda p: loft(p, [(1.285,.46,.130,.285),(1.435,.645,.104,.245),(1.590,.785,.084,.200),(1.750,.915,.071,.158),(1.880,1.040,.062,.122)]), (-.3,.95,.2), (.3,2.12,1.25), k=.07)
    g.sadd(n, lambda p: cap(p,(0,1.575,.47),(0,1.735,.655),.024,.022), (-.1,1.5,.35), (.1,2.1,1.1), k=.05)   # たてがみの付け根
    g.sadd(n, lambda p: cap(p,(0,1.735,.655),(0,1.965,.985),.022,.022), (-.1,1.55,.5), (.1,2.1,1.15), k=.05)
    g.sadd(n, lambda p: cap(p,(.062,1.70,1.02),(.095,1.20,.72),.020,.034), (0,1.1,.6), (.2,1.85,1.15), k=.035)      # 胸骨頭筋
    g.carve(lambda p: cap(p,(.105,1.62,.945),(.144,1.27,.735),.006,.008), (0,1.2,.65), (.22,1.72,1.05), k=.04)    # 頸静脈の溝
    # 肩甲・上腕・三頭筋
    sc = g.part('scap', HIDE, ['SCAP']); sh, el = S['arm'], S['fore']
    g.sadd(sc, lambda p: cap(p,(.105,1.46,.41),(.150,1.13,.655),.050,.062), *bb((.1,1.5,.4),sh,r=.16), k=.055)
    g.sadd(sc, lambda p: ell(p,(.160,1.085,.675),(.060,.075,.068)), *bb(sh,r=.14), k=.05)
    g.carve(lambda p: cap(p,(.180,1.42,.445),(.232,1.17,.60),.014,.012), (0,1.1,.35), (.3,1.5,.7), k=.03)  # 肩甲棘の脇のくぼみ
    ar = g.part('arm', HIDE, ['ARM'])
    g.sadd(ar, lambda p: cap(p,sh,el,.082,.072), *bb(sh,el,r=.17), k=.05)
    g.sadd(ar, lambda p: cap(p,(.150,1.29,.345),(.158,1.00,.41),.070,.060), *bb((.15,1.3,.35),el,r=.16), k=.06)   # 三頭筋
    g.sadd(ar, lambda p: ell(p,(.160,.955,.385),(.034,.040,.036)), *bb(el,r=.13), k=.03)                          # 肘頭
    g.sadd(ar, lambda p: ell(p,(.068,1.04,.72),(.070,.10,.080)), (0,.85,.55), (.2,1.25,.9), k=.045)               # 胸筋
    # 前脚
    kn, ft, co, toe = S['can'], S['pas'], S['hoof'], S['toe']
    f = g.part('fore', HIDE, ['FORE'])
    g.sadd(f, lambda p: smin(cap(p,(el[0],.95,.44),(kn[0],.56,.482),.071,.036), cap(p,(el[0]+.012,.90,.475),(kn[0]+.006,.66,.505),.043,.024), .03), *bb(el,kn,r=.15), k=.04)
    g.sadd(f, lambda p: smin(box(p,(kn[0],kn[1]+.012,kn[2]+.008),(.034,.046,.033),.022), cap(p,(kn[0],kn[1]+.012,kn[2]-.034),(kn[0],kn[1]+.03,kn[2]-.036),.015), .02), *bb(kn,r=.14), k=.045)
    c = g.part('can', HIDE, ['CAN'])
    g.sadd(c, lambda p: smin(cap(p,(kn[0],kn[1]-.03,kn[2]+.008),(ft[0],ft[1]+.02,ft[2]+.004),.0235,.0225), cap(p,(kn[0],kn[1]-.03,kn[2]-.030),(ft[0],ft[1]+.03,ft[2]-.028),.0145,.0150), .012), *bb(kn,ft,r=.10), k=.030)
    g.sadd(c, lambda p: smin(ell(p,(ft[0],ft[1]+.002,ft[2]),(.034,.040,.035)), ell(p,(ft[0],ft[1]-.006,ft[2]-.034),(.024,.026,.018)), .015), *bb(ft,r=.10), k=.018)
    q = g.part('pas', HIDE, ['PAS']); g.sadd(q, lambda p: cap(p,ft,(co[0],co[1]+.004,co[2]-.006),.030,.036), *bb(ft,co,r=.09), k=.014)
    h = g.part('hoof', HOOF, ['HOOF']); g.sadd(h, lambda p: hoof(p,co,toe), *bb(co,toe,r=.10), k=.004)
    # 後躯
    hp, st, hk, hf, hc, ht = S['thigh'], S['shin'], S['hcan'], S['hpas'], S['hhoof'], S['htoe']
    th = g.part('thigh', HIDE, ['THIGH'])
    g.sadd(th, lambda p: smin(ell(p,(.112,1.385,-.42),(.088,.125,.215)), ell(p,(.110,1.33,-.63),(.088,.140,.165)), .06), (0,1.1,-.95), (.35,1.65,-.1), k=.05)     # 臀筋
    g.sadd(th, lambda p: cap(p,(.125,1.21,-.53),(.158,.985,-.355),.112,.076), *bb(hp,st,r=.22), k=.06)                                   # 大腿
    g.sadd(th, lambda p: smin(cap(p,(.096,1.29,-.735),(.136,.90,-.555),.080,.058), cap(p,(.105,1.18,-.64),(.142,.96,-.47),.085,.070), .05), *bb((.1,1.3,-.75),(.13,.8,-.5),r=.18), k=.05)             # 腿裏
    g.sadd(th, lambda p: ell(p,(.176,.972,-.312),(.040,.055,.042)), *bb(st,r=.13), k=.045)                                                 # 膝蓋
    g.sadd(th, lambda p: ell(p,(.165,1.452,-.262),(.026,.030,.040)), (0,1.3,-.4), (.3,1.6,-.12), k=.05)                                    # 腰角
    g.carve(lambda p: ell(p,(.215,1.28,-.215),(.045,.12,.075)), (0,1.1,-.4), (.32,1.5,-.05), k=.06)                                        # ひばら
    g.carve(lambda p: cap(p,(.195,1.27,-.66),(.196,1.02,-.585),.013,.010), (0,.9,-.8), (.3,1.4,-.45), k=.035)                             # 腿の筋の溝
    s_ = g.part('shin', HIDE, ['SHIN'])
    g.sadd(s_, lambda p: smin(cap(p,(st[0]-.004,.93,-.355),(hk[0],.62,-.622),.088,.034), cap(p,(st[0]-.02,.90,-.425),(hk[0],.70,-.60),.064,.028), .03), *bb(st,hk,r=.16), k=.045)
    g.sadd(s_, lambda p: cap(p,(.137,.80,-.595),(hk[0],.645,-.713),.019,.016), (0,.55,-.85), (.25,.95,-.45), k=.05)
    g.sadd(s_, lambda p: np.maximum(ell(p,(.137,.735,-.628),(.0135,.120,.060)), -9), (0,.55,-.85), (.25,.95,-.45), k=.028)                          # 飛節の腱
    g.sadd(s_, lambda p: smin(box(p,(hk[0],hk[1]+.012,hk[2]+.008),(.030,.055,.036),.024), cap(p,(hk[0],hk[1]+.010,hk[2]-.022),(hk[0],hk[1]+.072,hk[2]-.070),.022,.0185), .025), *bb(hk,r=.15), k=.025)
    c = g.part('hcan', HIDE, ['HCAN'])
    g.sadd(c, lambda p: smin(cap(p,(hk[0],hk[1]-.03,hk[2]+.006),(hf[0],hf[1]+.02,hf[2]+.004),.026,.0235), cap(p,(hk[0],hk[1]-.03,hk[2]-.036),(hf[0],hf[1]+.03,hf[2]-.030),.0155,.0150), .012), *bb(hk,hf,r=.10), k=.030)
    g.sadd(c, lambda p: smin(ell(p,(hf[0],hf[1]+.002,hf[2]),(.034,.040,.035)), ell(p,(hf[0],hf[1]-.006,hf[2]-.034),(.024,.026,.018)), .015), *bb(hf,r=.10), k=.018)
    q = g.part('hpas', HIDE, ['HPAS']); g.sadd(q, lambda p: cap(p,hf,(hc[0],hc[1]+.004,hc[2]-.006),.030,.035), *bb(hf,hc,r=.09), k=.014)
    h = g.part('hhoof', HOOF, ['HHOOF']); g.sadd(h, lambda p: hoof(p,hc,ht,.046,.060), *bb(hc,ht,r=.10), k=.004)
    # 尾の芯
    ta = g.part('tail', HAIR, ['TAIL']); 
    for a, b, r0, r1 in ((J['tail1'],J['tail2'],.034,.026),(J['tail2'],J['tail3'],.026,.014)): g.add(ta, lambda p: cap(p,a,b,r0,r1), *bb(a,b,r=.09), k=.02)
    # 肋・皮膚の皺
    def ribs(p):
        z = p[2]+.34*(p[1]-1.2)+.10*(p[1]-1.2)**2; m = ss(.02,.08,np.abs(p[0]))*ss(-.30,-.16,p[2])*ss(.42,.30,p[2])*ss(.84,.95,p[1])*ss(1.50,1.38,p[1])
        return -.0115*m*np.sin(z*2*np.pi/.070)-.003*fbm(p,12,3)*ss(.7,1.0,p[1])
    # 頭（項を原点に、鼻先へ s、額側へ h）
    O = np.array([1.985,1.070]); an = np.radians(50); F = lambda p: [p[0], (p[1]-O[0])*np.cos(an)+(p[2]-O[1])*np.sin(an), -(p[1]-O[0])*np.sin(an)+(p[2]-O[1])*np.cos(an)]
    W = lambda x, h_, s: (x, O[0]+h_*np.cos(an)-s*np.sin(an), O[1]+h_*np.sin(an)+s*np.cos(an)); g.W = W; g.F = F
    hd = g.part('head', HIDE, ['HEAD']); lo, hi = (-.17,1.38,.93), (.17,2.12,1.64)
    def head(p):
        x, h_, s = p = F(p)
        d = loft(p, [(-.060,-.015,.050,.072),(-.080,.075,.066,.112),(-.092,.165,.070,.128),(-.080,.27,.062,.106),(-.060,.385,.047,.077),(-.053,.49,.040,.060),(-.058,.565,.043,.057)])
        d = smin(d, ell(p,(.052,-.122,.135),(.030,.080,.088)), .025)                 # 咬筋
        d = smin(d, cap(p,(.066,-.048,.245),(.050,-.046,.375),.0085,.006), .018)       # 顔面稜
        d = smin(d, cap(p,(.040,.014,.10),(.070,.004,.185),.018,.015), .025)            # 眉弓
        d = smin(d, cap(p,(.022,.018,.25),(.018,.004,.47),.012,.009), .02)              # 鼻骨
        d = smin(d, ell(p,(.024,-.052,.600),(.032,.036,.036)), .025)                    # 上唇
        d = smin(d, ell(p,(0,-.104,.560),(.030,.024,.046)), .022)                       # 顎先
        d = smin(d, ell(p,(.041,-.030,.560),(.020,.031,.028)), .016)                    # 鼻翼
        d = -smin(-d, ell(p,(.078,-.002,.105),(.018,.022,.030)), .028)                  # 眼窩上のくぼみ
        d = -smin(-d, ell(p,(.070,-.018,.335),(.018,.024,.085)), .03)                   # 鼻骨と頬骨の間
        d = -smin(-d, ell(p,(.052,-.105,.330),(.012,.022,.065)), .03)                   # 頬のこけ
        d = -smin(-d, ell(p,(.056,-.026,.572),(.014,.020,.0135)), .006)                  # 鼻孔
        d = np.maximum(d, -np.maximum(np.abs(h_+.083-.05*np.clip(.56-s,0,1))-.0022, .475-s))   # 口
        return d
    g.sadd(hd, head, lo, hi, k=.035)
    ex, eh, es = .070, -.022, .186
    g.sadd(hd, lambda p: (lambda q: smin(cap(q,(ex-.004,eh+.020,es-.022),(ex+.001,eh+.016,es+.026),.0085,.007), cap(q,(ex-.004,eh-.019,es-.018),(ex-.004,eh-.014,es+.028),.006,.005), .008))(F(p)), *bb(W(ex,eh,es),r=.09), k=.014)
    g.carve(lambda p: ell(F(p),(ex+.010,eh,es),(.014,.0125,.021)), *bb(W(ex,eh,es),r=.06), k=.006)
    ey = g.part('eye', EYE, ['HEAD']); g.sadd(ey, lambda p: ell(F(p),(ex-.007,eh,es),(.0170,.0170,.0185)), *bb(W(ex,eh,es),r=.05))
    e = g.part('ear', HIDE, ['HEAD'])
    def ear(p):
        x, h_, s = F(p); a = np.clip((h_-.015)/.122, 0, 1); wd = .031*np.minimum(1,.62+a*1.3)*(1-a)**.55+.0015; cx = .048+.020*a; cs = -.012-.030*a+.024*a*a
        q = L((x-cx)/1.0, (s-cs)/.80); d = np.maximum(q-wd, np.maximum(h_-.137,-h_-.0))
        return np.maximum(d, -(L((x-cx-.004),(s-cs-.020)/1.05)-wd*.80))*.7
    g.sadd(e, ear, *bb(W(.05,.1,0),r=.17), k=.012)
    g.body = g.d.copy()
    g.d = g.d+ribs(g._sub(g.lo, g.lo+g.h*(g.n-1))[1]).astype(np.float32); base = g.d.copy()
    veins(g, hd, [[W(.055,-.075,.20),W(.052,-.060,.27),W(.044,-.040,.34),W(.034,-.022,.40),W(.030,-.030,.47)],[W(.046,-.060,.335),W(.040,-.080,.40),W(.034,-.078,.46)],[W(.055,-.11,.24),W(.046,-.112,.32),W(.036,-.10,.40)]], .0042, .003)
    veins(g, n, [[(.13,1.42,.80),(.12,1.36,.74),(.13,1.28,.70)],[(.1,1.63,.90),(.105,1.56,.86),(.11,1.50,.83),(.115,1.44,.80)]], .0062, .004)
    veins(g, f, [[(.20,.88,.50),(.18,.80,.50),(.165,.70,.49),(.16,.60,.47)],[(.10,.90,.46),(.11,.78,.45),(.12,.66,.46)]], .0044, .003)
    veins(g, s_, [[(.22,.88,-.42),(.19,.78,-.48),(.165,.70,-.54),(.155,.60,-.60)],[(.12,.86,-.40),(.115,.76,-.49),(.12,.66,-.56),(.11,.56,-.62)]], .0044, .003)
    veins(g, t, [[(.22,1.06,.34),(.23,1.02,.20),(.21,.98,.06),(.18,.985,-.10),(.15,1.02,-.22)],[(.23,1.00,.12),(.22,.94,.20),(.2,.90,.27)]], .0042, .0045)
    # 肘と腋の皮膚の皺
    P = g._sub(g.lo, g.lo+g.h*(g.n-1))[1]; ax_ = np.abs(P[0]); wr = lambda c, r: gau(np.sqrt((P[1]-c[0])**2+(P[2]-c[1])**2), r)
    g.d = g.d+(-.0035*wr((1.00,.36),.075)*ss(.10,.16,ax_)*np.sin((P[1]*.8+P[2]*1.1+.012*noise(P,14))*330)-.0025*wr((1.70,1.02),.06)*np.sin((P[1]*.75-P[2]*.66+.01*noise(P,12))*300)).astype(np.float32); del P, ax_
    return g, dict(tris=10000, tex=2048, extra=EX_HORSE())

def paint_horse(P, pid, g):
    """頂点ごとの下地色と、塩・濡れの量"""
    x, y, z = P.T; p = [x, y, z]; f = fbm(p, 9, 4)
    q = g.F(p); s, h_ = q[2], q[1]; onhead = ss(-.05,.05,s)*(y > 1.4)
    grey = np.array([.185,.183,.176]); dark = np.array([.046,.043,.041]); pale = np.array([.33,.325,.305]); pink = np.array([.17,.095,.080])
    dap = ss(.05,.45,noise(p,11)+.35*noise(p,23))*ss(.75,1.0,y)*ss(1.0,.55,z)
    c = grey[None]*(1+.35*f[:,None]); c = c+(pale-grey)*(dap*.55)[:,None]; fk = ss(.62,.72,noise(p,60)*.5+noise(p,33)*.4+.35); c = c*(1-.45*fk*ss(1.1,1.5,y))[:,None]        # 蚤斑
    leg = ss(.95,.45,y)*(z < .75); c = c+(dark-c)*(leg*.86)[:,None]
    mz = onhead*ss(.40,.56,s+.03*noise(p,20)); c = c+(dark*.75-c)*(mz*.92)[:,None]; pk = mz*ss(.15,.5,noise(p,17)); c = c+(pink-c)*(pk*.45)[:,None]
    er = onhead*gau(np.sqrt((s-.186)**2+(h_+.022)**2), .036); c = c+(dark*.6-c)*(er*.9)[:,None]
    fl = ss(1.12,.95,y)*ss(.45,.2,np.abs(z)); c = c+(dark*1.4-c)*(np.clip(fl,0,1)*.45)[:,None]
    # 鞍・腹帯・頭絡の擦れ：毛が抜けた黒い皮膚
    gall = np.maximum(gau(z-.44,.03)*ss(1.42,1.5,y)*.9, gau(z-.20,.05)*ss(1.02,.92,y))*ss(-.2,.5,noise(p,18)); c = c+(np.array([.055,.040,.036])-c)*(gall*.8)[:,None]
    salt = np.clip(ss(1.25,1.55,y+.10*f)*.55+.55*ss(.25,.6,noise(p,6)+.4*noise(p,27)), 0, 1)*ss(.55,.9,y)*(1-mz)
    wet = np.clip(ss(1.02,.55,y+.12*noise(p,7)), 0, 1)
    fur = np.clip(1-mz*.92-gall*.8-er*.8,0,1)*(1-.35*ss(.30,.10,y))
    return c, salt, wet, fur

# ============================================================ 猟犬（溺れた猟犬）
def joints_hound():
    J = dict(thorax=(0,.60,.18), loin=(0,.655,-.04), pelvis=(0,.655,-.20), neck1=(0,.665,.335), neck2=(0,.735,.43), neck3=(0,.79,.50), head=(0,.835,.56), jaw=(0,.80,.60), tail1=(0,.635,-.405), tail2=(0,.56,-.505), tail3=(0,.455,-.575))
    for s, n in ((1,'L'), (-1,'R')):
        J.update({'scap'+n:(s*.045,.73,.235), 'arm'+n:(s*.080,.525,.355), 'fore'+n:(s*.078,.405,.225), 'can'+n:(s*.074,.170,.235), 'pas'+n:(s*.074,.075,.250), 'hoof'+n:(s*.074,.028,.275), 'toe'+n:(s*.074,0,.335),
                  'thigh'+n:(s*.055,.575,-.315), 'shin'+n:(s*.080,.395,-.205), 'hcan'+n:(s*.068,.190,-.405), 'hpas'+n:(s*.068,.070,-.395), 'hhoof'+n:(s*.068,.028,-.368), 'htoe'+n:(s*.068,0,-.310)})
    return J

def hound():
    global J
    J = joints_hound(); g = Sculpt((-.20,-.01,-.66), (.20,1.02,.93), .0045 if LOOK else .0029); S = {k[:-1]: J[k] for k in J if k[-1] == 'L' and k[:-1]+'R' in J}
    t = g.part('torso', FLESH, ['TORSO'])
    def trunk(p):
        d = smin(ell(p,(0,.565,.165),(.098,.165,.215)), ell(p,(0,.635,-.085),(.056,.070,.19)), .05)     # 深い胸と巻き上がった腹
        d = smin(d, ell(p,(0,.615,-.27),(.064,.075,.135)), .04); d = smin(d, ell(p,(0,.535,.31),(.066,.095,.085)), .04)
        d = smin(d, cap(p,(0,.745,.22),(0,.705,-.02),.010,.009), .035); d = smin(d, cap(p,(0,.705,-.02),(0,.700,-.24),.0095,.010), .03); return smin(d, cap(p,(0,.695,-.24),(0,.64,-.40),.016,.017), .035)
    g.sadd(t, trunk, (-.18,.35,-.5), (.18,.82,.47))
    for i in range(13): z = .20-.036*i; y = float(np.interp(z,[-.24,-.02,.20],[.708,.713,.752])); g.add(t, lambda p: ell(p,(0,y,z),(.006,.013,.0085)), *bb((0,y,z),r=.035), k=.012)   # 棘突起
    n = g.part('neck', FLESH, ['NECK']); g.sadd(n, lambda p: loft(p, [(.635,.27,.062,.110),(.705,.385,.046,.076),(.765,.465,.038,.058),(.825,.545,.036,.050)]), (-.15,.45,.1), (.15,.95,.7), k=.035)
    g.sadd(n, lambda p: cap(p,(.030,.79,.56),(.030,.60,.39),.009,.012), (0,.5,.3), (.1,.88,.65), k=.015)
    sh, el, kn, ft, co, toe = [S[k] for k in ('arm','fore','can','pas','hoof','toe')]
    sc = g.part('scap', FLESH, ['SCAP']); g.sadd(sc, lambda p: smin(cap(p,(.052,.715,.24),(.078,.55,.335),.020,.026), ell(p,sh,(.025,.030,.026)), .02), *bb((.05,.72,.24),sh,r=.09), k=.022)
    g.carve(lambda p: cap(p,(.098,.66,.285),(.112,.57,.33),.003,.003), (0,.5,.2), (.16,.72,.4), k=.014)
    a = g.part('arm', FLESH, ['ARM']); g.sadd(a, lambda p: smin(cap(p,sh,el,.032,.024), cap(p,(.074,.62,.185),(.080,.43,.212),.030,.021), .02), *bb(sh,el,(.07,.62,.18),r=.08), k=.022)
    g.sadd(a, lambda p: ell(p,(.080,.418,.200),(.014,.018,.016)), *bb(el,r=.06), k=.012)
    f = g.part('fore', FLESH, ['FORE']); g.sadd(f, lambda p: smin(cap(p,el,kn,.024,.0135), cap(p,(el[0]+.004,.38,.235),(kn[0],.26,.24),.016,.010), .012), *bb(el,kn,r=.06), k=.014); g.sadd(f, lambda p: ell(p,(kn[0],kn[1],kn[2]+.002),(.017,.021,.018)), *bb(kn,r=.05), k=.010)
    def paw(c, w, toe):
        def q(p):
            d = ell(p,(c[0],.026,c[2]+.012),(.026,.022,.036))
            for i,(dx,dz) in enumerate(((-.021,.028),(-.0075,.041),(.0075,.041),(.021,.028))): d = smin(d, smin(ell(p,(c[0]+dx,.019,c[2]+dz),(.0100,.016,.0185)), ell(p,(c[0]+dx*1.05,.030,c[2]+dz-.014),(.0085,.010,.011)), .008), .005)
            return np.maximum(d, .001-p[1])
        return q
    def claws(c):
        def q(p):
            r = 9.
            for dx,dz in ((-.021,.043),(-.0075,.057),(.0075,.057),(.021,.043)): r = np.minimum(r, cap(p,(c[0]+dx,.021,c[2]+dz),(c[0]+dx*1.1,.005,c[2]+dz+.017),.0052,.0018))
            return r
        return q
    c = g.part('can', FLESH, ['CAN']); g.sadd(c, lambda p: cap(p,kn,ft,.0155,.016), *bb(kn,ft,r=.05), k=.008)
    q = g.part('pas', FLESH, ['PAS']); g.sadd(q, lambda p: cap(p,ft,(co[0],.032,co[2]),.0155,.018), *bb(ft,co,r=.05), k=.008)
    h = g.part('hoof', FLESH, ['HOOF']); g.sadd(h, paw(co,.03,toe), *bb(co,r=.08), k=.010); h = g.part('claw', HOOF, ['HOOF']); g.sadd(h, claws(co), *bb(co,r=.10))
    hp, st, hk, hf, hc, ht = [S[k] for k in ('thigh','shin','hcan','hpas','hhoof','htoe')]
    th = g.part('thigh', FLESH, ['THIGH']); g.sadd(th, lambda p: smin(smin(smin(cap(p,(.056,.60,-.31),(.076,.425,-.222),.046,.028), cap(p,(.050,.60,-.385),(.066,.38,-.30),.029,.020), .03), cap(p,(.053,.61,-.345),(.071,.405,-.258),.036,.022), .03), ell(p,(.052,.645,-.275),(.028,.040,.080)), .025), *bb((.05,.66,-.38),st,r=.10), k=.025)
    g.sadd(th, lambda p: ell(p,(.050,.700,-.185),(.011,.012,.018)), *bb((.05,.7,-.185),r=.06), k=.016); g.sadd(th, lambda p: ell(p,(.080,.402,-.203),(.016,.021,.017)), *bb(st,r=.06), k=.014); g.sadd(th, lambda p: ell(p,(.030,.63,-.42),(.013,.014,.014)), *bb((.03,.63,-.42),r=.05), k=.016)
    s_ = g.part('shin', FLESH, ['SHIN']); g.sadd(s_, lambda p: smin(cap(p,st,hk,.025,.0125), cap(p,(.072,.37,-.255),(.068,.27,-.350),.021,.009), .012), *bb(st,hk,r=.07), k=.018)
    g.sadd(s_, lambda p: cap(p,(.068,.29,-.345),(.068,.222,-.440),.0065,.0072), *bb(hk,(.068,.29,-.34),r=.06), k=.022); g.sadd(s_, lambda p: ell(p,(.068,.258,-.385),(.0060,.050,.026)), *bb((.068,.26,-.38),r=.08), k=.012); g.sadd(s_, lambda p: smin(ell(p,hk,(.0150,.022,.0175)), cap(p,(hk[0],hk[1]+.004,hk[2]-.012),(hk[0],hk[1]+.032,hk[2]-.036),.009,.0078), .012), *bb(hk,r=.07), k=.010)
    c = g.part('hcan', FLESH, ['HCAN']); g.sadd(c, lambda p: cap(p,hk,hf,.0150,.0155), *bb(hk,hf,r=.05), k=.008); q = g.part('hpas', FLESH, ['HPAS']); g.sadd(q, lambda p: cap(p,hf,(hc[0],.032,hc[2]),.015,.017), *bb(hf,hc,r=.05), k=.008)
    h = g.part('hhoof', FLESH, ['HHOOF']); g.sadd(h, paw(hc,.03,ht), *bb(hc,r=.08), k=.010); h = g.part('claw', HOOF, ['HHOOF']); g.sadd(h, claws(hc), *bb(hc,r=.10))
    ta = g.part('tail', FLESH, ['TAIL']); 
    for a_, b_, r0, r1 in ((J['tail1'],J['tail2'],.017,.011),(J['tail2'],J['tail3'],.011,.008),(J['tail3'],(0,.33,-.60),.008,.004)): g.add(ta, lambda p: cap(p,a_,b_,r0,r1)+.0015*np.sin((p[1]+p[2])*260), *bb(a_,b_,r=.05), k=.012)
    # 頭：長い吻、裂けた口、白濁した眼
    O = np.array([.865,.545]); an = np.radians(17); F = lambda p: [p[0], (p[1]-O[0])*np.cos(an)+(p[2]-O[1])*np.sin(an), -(p[1]-O[0])*np.sin(an)+(p[2]-O[1])*np.cos(an)]
    W = lambda x, h_, s: (x, O[0]+h_*np.cos(an)-s*np.sin(an), O[1]+h_*np.sin(an)+s*np.cos(an)); g.W = W; g.F = F
    hd = g.part('head', FLESH, ['HEAD']); lo, hi = (-.11,.66,.44), (.11,1.0,.92)
    def head(p):
        x, h_, s = p = F(p)
        d = loft(p, [(-.022,-.01,.036,.040),(-.018,.045,.048,.045),(-.024,.095,.043,.038),(-.030,.150,.027,.025),(-.032,.215,.0215,.0215),(-.032,.262,.0195,.0200)])
        d = smin(d, cap(p,(.036,-.020,.07),(.042,-.030,.115),.010,.007), .014); d = smin(d, cap(p,(.022,.012,.085),(.034,.004,.115),.008,.006), .012); d = smin(d, cap(p,(0,.020,-.005),(0,.024,.06),.006,.005), .014)
        d = smin(d, ell(p,(0,-.022,.276),(.0120,.0100,.011)), .008)
        d = -smin(-d, ell(p,(.038,-.004,.112),(.010,.010,.014)), .010); d = -smin(-d, ell(p,(.046,-.006,.05),(.012,.017,.026)), .02); d = -smin(-d, ell(p,(.030,-.022,.165),(.008,.011,.035)), .015)
        return -smin(-d, ell(p,(.007,-.022,.287),(.0035,.0035,.005)), .002)
    g.sadd(hd, head, lo, hi, k=.018)
    g.cut(lambda p: (lambda q: np.maximum(q[1]+.047, .105-q[2]))(F(p)), lo, hi)    # 上顎の下を落とす
    jw = g.part('jaw', FLESH, ['JAW'])
    g.sadd(jw, lambda p: (lambda q: smin(cap(q,(.036,-.045,.055),(.013,-.076,.225),.0125,.0075), np.maximum(np.maximum(cap(q,(0,-.072,.09),(0,-.082,.235),.024,.0135), q[1]+.066), -.2-q[1]), .010))(F(p)), lo, hi, k=.006)
    g.sadd(hd, lambda p: (lambda q: smin(cap(q,(.0375,.0085,.098),(.0330,.0080,.124),.0042,.0036),cap(q,(.0385,-.0135,.099),(.0335,-.0125,.123),.0036,.0030),.004))(F(p)), *bb(W(.036,0,.11),r=.05), k=.007)
    mo = g.part('mouth', FLESH, ['HEAD']); g.sadd(mo, lambda p: ell(F(p),(0,-.052,.17),(.0135,.0075,.085)), lo, hi, k=.004); tg = g.part('tongue', FLESH, ['JAW']); g.sadd(tg, lambda p: (lambda q: ell(q,(0,-.064-.05*(q[2]-.17),.165),(.0135,.0060,.062)))(F(p)), lo, hi)
    e = g.part('ear', FLESH, ['HEAD'])
    g.sadd(e, lambda p: (lambda q: np.maximum(ell(q,(.052,-.008-.35*np.clip(q[0]-.05,0,1),-.006),(.034,.052,.026))*1., np.abs(L((q[0]-.030)/1.,(q[2]+.018)/1.5,(q[1]+.045)*.7)-.036)-.0036)*.8+.002*noise(q,40))(F(p)), *bb(W(.05,0,0),r=.09), k=.006)
    base = g.d.copy()
    P = g._sub(g.lo, g.lo+g.h*(g.n-1))[1]
    zz = P[2]+.42*(P[1]-.56); m = ss(.02,.05,np.abs(P[0]))*ss(-.09,-.03,P[2])*ss(.29,.24,P[2])*ss(.40,.46,P[1])*ss(.735,.68,P[1]); g.d = g.d+(-.0042*m*np.sin(zz*2*np.pi/.033)-.0012*fbm(P,34,2)).astype(np.float32); base = g.d.copy()
    veins(g, hd, [[W(.034,-.018,.115),W(.030,-.012,.15),W(.022,-.018,.19)]], .0022, .002); veins(g, f, [[(.095,.37,.24),(.090,.30,.245),(.085,.23,.245)]], .0025, .002); veins(g, s_, [[(.09,.36,-.25),(.082,.30,-.32),(.078,.24,-.37)]], .0025, .002)
    return g, dict(tris=6000, tex=1024, extra=EX_HOUND())

def _dens(a, b):
    def f(v, pid, g): q = np.array([p[2][0] for p in g.parts])[pid]; return np.where(np.isin(q,['HEAD','JAW']),a,np.where(np.isin(q,['HOOF','HHOOF','PAS','HPAS','CAN','HCAN','FORE','SHIN']),b,.0))
    return f
dens_horse, dens_hound = _dens(.8,.45), _dens(.8,.45)

def paint_hound(P, pid, g):
    x, y, z = P.T; p = [x, y, z]; f = fbm(p, 20, 4); q = g.F(p); s = q[2]
    base = np.array([.155,.140,.125]); dark = np.array([.040,.036,.034]); raw = np.array([.098,.047,.039]); pale = np.array([.27,.255,.22])
    c = base[None]*(1+.5*f[:,None]); c = c+(pale-c)*(ss(.1,.5,noise(p,14))*.5)[:,None]; c = c+(dark-c)*(ss(.42,.08,y)*.7)[:,None]
    c = c+(dark-c)*(ss(.60,.72,y+.05*f)*ss(.5,.3,z)*.75)[:,None]                                                       # 背の濡れ毛
    so = ss(.50,.80,noise(p,8)+.45*noise(p,30)+.40*noise(p,75)); sc = ss(.30,.52,noise(p,8)+.45*noise(p,30)+.40*noise(p,75))*(1-so); c = c*(1-.55*sc)[:,None]; c = c+(raw-c)*(so*.75)[:,None]; mo = gau(q[0],.016)*ss(-.040,-.047,q[1])*ss(-.082,-.075,q[1])*ss(.08,.11,s)*(z > .55); c = c+(np.array([.075,.022,.020])-c)*(np.clip(mo,0,1)*.9)[:,None]                                           # 皮の剥けた所
    mz = ss(.13,.27,s)*(z > .6); c = c+(dark*.8-c)*(mz*.7)[:,None]; er = gau(np.sqrt((s-.110)**2+(q[1]+.004)**2),.020)*(z > .55)*(np.abs(x) > .015); c = c+(dark*.6-c)*(er*.85)[:,None]; lip = gau(q[1]+.052,.010)*ss(.08,.14,s)*(z > .6); c = c+(raw*.8-c)*(lip*.8)[:,None]
    fur = (1-so)*(1-.8*mz)*ss(-.55,.15,noise(p,10)+.4*noise(p,26)+.6*ss(.55,.70,y))*(1-np.clip(mo,0,1)); return c, ss(.3,.6,noise(p,12))*.35, np.clip(ss(.55,.1,y)+.35, 0, 1), fur

# ============================================================ 馬具・眼・歯・貝・毛束（形そのものを作る）
BAND = dict(strap=(0,128,.030,.400), panel=(128,448,.125,.800), plate=(448,704,.100,.800), cloth=(704,896,.075,.800))
def crom(P, step):
    """通る点を滑らかに結び、step ごとに取り直す"""
    P = np.array(P, float); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); o = []
    for i in range(1, len(Q)-2):
        for t in np.linspace(0, 1, 12, endpoint=False): a, b, c, d = Q[i-1:i+3]; o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o = np.array(o+[P[-1]]); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))]; n = max(2, int(round(L_[-1]/step)))+1; q = np.linspace(0, L_[-1], n); return np.stack([np.interp(q, L_, o[:,i]) for i in range(3)], 1)
class Kit:
    """低ポリゴンの部品を溜める。grp: 1=馬具の質感 2=毛束。bone は骨の名前か 'body'（近い体の重みをもらう）"""
    def __init__(s, g, f, fs): s.g, s.f, s.fs, s.parts = g, f, fs, []
    def add(s, P, UV, F, bone='body', ao=1., wear=.5, tint=1., grp=1, N=None):
        P = np.asarray(P,float); F = np.asarray(F,int).reshape(-1,3); n = len(P)
        if N is None:
            N = np.zeros((n,3)); key = np.round(P*2e4).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); fn = np.cross(P[F[:,1]]-P[F[:,0]], P[F[:,2]]-P[F[:,0]]); M = np.zeros((inv.max()+1,3))
            for i in range(3): np.add.at(M, inv[F[:,i]], fn)
            N = M[inv]; N /= np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        tk = np.stack([np.broadcast_to(np.asarray(v,float),(n,)) for v in (ao,wear,tint,np.ones(n))],1); s.parts.append(dict(P=P,UV=np.asarray(UV,float),F=F,N=N,tk=np.clip(tk,0,1),bone=bone,grp=grp)); return s.parts[-1]
    def uv(s, band, u, d):
        y0, y1, H, T = BAND[band]; return np.stack([u/T, 1-(y0+1.5+np.clip(d/H,0,1)*(y1-y0-3))/1024], 1)
    def cell(s, i, x, y): return np.stack([(i*128+64+np.clip(x,-1,1)*61)/2048, 1-(960+np.clip(y,-1,1)*61)/1024], 1)
    def strap(s, pts, w=.024, off=.0015, th=.0042, step=.042, bone='body', smooth=False, proj=True, field=None, wear=.5, tint=1., closed=False, hang=False):
        C = crom(pts, step); C0 = C.copy(); f = field if field is not None else (s.fs if smooth else s.f)
        if proj:
            C, n = project(f, s.g, C, off)
            for _ in range(2): C[1:-1] = C[1:-1]*.5+(C[:-2]+C[2:])*.25
            C, n = project(f, s.g, C, off)
            if hang:                                            # 体から離れて垂れる所は、描いた線のまま
                _q, gn = project(f, s.g, C0, off, 1); fr = ((C0-_q)*gn).sum(1) > .0004; C = np.where(fr[:,None],C0,C); n = np.where(fr[:,None],gn,n)
        else: n = np.array(proj_n(pts, C))
        t = np.gradient(C, axis=0)
        if closed: t[0] = t[-1] = C[1]-C[-2]
        t /= np.linalg.norm(t,axis=1,keepdims=True); n = n-(n*t).sum(1,keepdims=True)*t; n /= np.linalg.norm(n,axis=1,keepdims=True); sd = np.cross(n, t); m = len(C); L_ = np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; R = []; V = []
        X = np.array([-.5,-.46,0,.46,.5]); Hh = np.array([-.35,.92,1.08,.92,-.35]); D = np.array([0,.05,.5,.95,1])
        for x, h, d in zip(X, Hh, D):
            q = C+sd*(x*w)
            if proj and not hang: q2, _ = project(f, s.g, q, off, 5); q = q+n*((q2-q)*n).sum(1,keepdims=True)*.85
            R.append(q+n*(h*th)); V.append(np.full(m,d))
        P = np.stack(R,1).reshape(-1,3); k = .030/w; UV = s.uv('strap', np.repeat(L_*k,5)+.37*len(s.parts), np.tile(D,m)*.030); F = []
        for i in range(m-1):
            for j in range(4): a = i*5+j; F += [(a,a+5,a+1),(a+1,a+5,a+6)]
        for e in ((0,1) if not closed else ()): b = 0 if e == 0 else (m-1)*5; F += [((b,b+1+j,b+2+j) if e == 0 else (b,b+2+j,b+1+j)) for j in range(3)]
        p = s.add(P,UV,F,bone,wear=wear,tint=tint); return dict(C=C+n*th,n=n,t=t,s=sd,L=L_)
    def patch(s, fn, nu, L_v, band, off=.01, th=.004, bone='body', nv=6, field=None, proj=True, hem=0, wear=.5, tint=1., relief=None, bind=None):
        """fn(u,v)→点。u,v は 0..1。v=0 の側に帯の縁（鋲・縫い目）が来る"""
        H = BAND[band][2]; dv = np.linspace(0, L_v, nv+1); q = H
        while q < L_v-.012: i = np.argmin(np.abs(dv[1:-1]-q))+1; dv[i] = q; q += H*.70
        def tri(d): d = np.where(d <= H, d, d); p = .70*H; e = np.maximum(d-H,0)%(2*p); return np.where(d <= H, d, np.where(e < p, H-e, H-2*p+e))
        u = np.linspace(0,1,nu+1); U, V = np.meshgrid(u, dv/L_v, indexing='ij'); P0 = np.array(fn(U.ravel(),V.ravel())).T; O = off+(relief(U.ravel(),V.ravel()) if relief else 0); f = field if field is not None else s.fs
        if proj:
            P, n = project(f, s.g, P0, O)
            for _ in range(3): q_, _n = project(s.f, s.g, P, O+.001, 1); P = P+n*np.maximum(0,((q_-P)*n).sum(1,keepdims=True))      # 筋や肋が突き抜けないように外へ押す
        else: P = P0; n = None
        nv1 = len(dv); G = P.reshape(nu+1,nv1,3)
        if n is None: a = np.gradient(G,axis=0); b = np.gradient(G,axis=1); n = np.cross(a,b).reshape(-1,3); n /= np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); n = n*(1 if (n*(P-P.mean(0)-[0,-.2,0])).sum() > 0 else -1)
        lu = np.linalg.norm(np.diff(G,axis=0),axis=2).mean(1); Lu = np.r_[0,np.cumsum(lu)]; uu = np.repeat(Lu,nv1)+.29*len(s.parts); d = tri(np.tile(dv,nu+1)); T = P+n*th; UV = s.uv(band,uu,d); ids = np.arange((nu+1)*nv1).reshape(nu+1,nv1); F = []
        fa = (np.cross(G[1:,:-1]-G[:-1,:-1],G[:-1,1:]-G[:-1,:-1]).reshape(-1,3)*n.reshape(nu+1,nv1,3)[:-1,:-1].reshape(-1,3)).sum(); fl = fa < 0
        for i in range(nu):
            for j in range(nv1-1): a,b,c,e = ids[i,j],ids[i+1,j],ids[i+1,j+1],ids[i,j+1]; F += ([(a,b,c),(a,c,e)] if not fl else [(a,c,b),(a,e,c)])
        ring = np.r_[ids[:,0],ids[-1,1:],ids[::-1,-1][1:],ids[0,::-1][1:]]; N0 = len(T); B = T[ring]-n[ring]*(th+.004); P2 = np.vstack([T,B]); UV2 = np.vstack([UV,UV[ring]+[0,0]]); m = len(ring)
        for i in range(m-1): a,b,c,e = ring[i],ring[i+1],N0+i+1,N0+i; F += ([(a,e,c),(a,c,b)] if not fl else [(a,c,e),(a,b,c)])
        s.add(P2,UV2,F,bone,wear=wear,tint=tint); return dict(G=T.reshape(nu+1,nv1,3),n=n.reshape(nu+1,nv1,3))
    def tube(s, C, r, cell, bone, sides=6, closed=False, w=1, up=None, flat=1.):
        C = np.array(C,float); m = len(C); t = np.gradient(C,axis=0); 
        if closed: t = np.roll(C,-1,0)-np.roll(C,1,0)
        t /= np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-9); up = np.array(up if up is not None else [.3,.2,.9],float); a = np.cross(t,up); a /= np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9); b = np.cross(t,a); r = np.broadcast_to(np.asarray(r,float),(m,)); an = np.linspace(0,2*np.pi,sides+1); mm = m+1 if closed else m; P = []; UV = []; L_ = 0
        for i in range(mm):
            k = i%m; P.append(C[k]+(a[k]*np.cos(an)[:,None]+b[k]*np.sin(an)[:,None]*flat)*r[k]); x = (i/(mm-1)*2-1); UV.append(np.stack([(cell*128+4+(x+1)/2*(128*w-8))/2048+0*an, 1-(900+an/(2*np.pi)*120)/1024],1))
        P = np.vstack(P); UV = np.vstack(UV); F = []
        for i in range(mm-1):
            for j in range(sides): q = i*(sides+1)+j; F += [(q,q+sides+1,q+1),(q+1,q+sides+1,q+sides+2)]
        if not closed:
            for e, st in ((0,0),(1,(mm-1)*(sides+1))): F += [((st,st+j+1,st+j) if e == 0 else (st,st+j,st+j+1)) for j in range(1,sides-1)]
        nn = P[F[0][0]]; fc = np.cross(P[F[0][1]]-nn,P[F[0][2]]-nn); 
        if fc@(nn-C[0]) < 0: F = [(a_,c_,b_) for a_,b_,c_ in F]
        return s.add(P,UV,F,bone,wear=.6)
    def buckle(s, st, at, w, bone='body', cell=10):
        """枠・舌・遊革。st は strap の戻り値、at は長さの割合"""
        i = int(np.clip(round(at*(len(st['C'])-1)),1,len(st['C'])-2)); c, n, t, d = st['C'][i], st['n'][i], st['t'][i], st['s'][i]; a = np.linspace(0,2*np.pi,10,endpoint=False); q = lambda x, p: np.sign(x)*np.abs(x)**p; hw, hl = w*.66, w*.52; r = w*.085
        s.tube([c+n*(r*.9+.0012*np.cos(2*k))+t*(q(np.cos(k),.6)*hl)+d*(q(np.sin(k),.6)*hw) for k in a], r, cell, bone, 4, True, up=n); s.tube([c+n*(r*1.6)-t*hl, c+n*(r*2.3), c+n*(r*2.0)+t*hl*1.12], [r*.75,r*.62,r*.45], cell, bone, 4, up=d)
        k = c+t*(hl*1.75); m = 4; x = np.linspace(-.58,.58,m)*w; P = []; UV = []
        for e in (-1,1):
            for j in range(m): P.append(k+t*(e*w*.13)+d*x[j]+n*(.0046-.0050*(abs(x[j])/w/.58)**4)); UV.append([(x[j]+.1)/.4*1.2, 1-(20+(e+1)*22)/1024])
        s.add(P,UV,[f for j in range(m-1) for f in ((j,j+1,m+j),(j+1,m+j+1,m+j))] if np.cross(P[1]-P[0],P[m]-P[0])@n > 0 else [f for j in range(m-1) for f in ((j,m+j,j+1),(j+1,m+j,m+j+1))],bone,wear=.7)
    def dome(s, c, n, r, h, cell, bone, sides=8):
        n = np.array(n)/np.linalg.norm(n); a = np.cross(n,[.3,.8,.5]); a /= np.linalg.norm(a); b = np.cross(n,a); an = np.linspace(0,2*np.pi,sides,endpoint=False); ring = lambda q, z: [c+(a*np.cos(k)+b*np.sin(k))*r*q+n*h*z for k in an]; P = np.array(ring(1,-.1)+ring(.72,.70)+[c+n*h]); x = np.r_[np.cos(an),np.cos(an)*.7,0]; y = np.r_[np.sin(an),np.sin(an)*.7,0]; F = [f for j in range(sides) for k in [(j+1)%sides] for f in ((j,k,sides+j),(k,sides+k,sides+j),(sides+j,sides+k,2*sides))]; s.add(P,s.cell(cell,x*.9,y*.9),F,bone,wear=.8)
    def barnacles(s, n, seed, bones=None, src=None, r0=.005, r1=.015, P=None, N=None, clump=5):
        """既に置いた部品の表面に、かたまって付く"""
        r = np.random.default_rng(seed); 
        if P is None: P = np.vstack([s.parts[i]['P'] for i in src]); N = np.vstack([s.parts[i]['N'] for i in src])
        ce = r.integers(0,len(P),max(1,n//clump)); used = []
        for k in range(n):
            i0 = ce[k%len(ce)]; cand = np.where(np.linalg.norm(P-P[i0],axis=1) < .06)[0]; i = i0 if k < len(ce) else r.choice(cand); nn = N[i]; R = r.uniform(r0,r1)*(1.25 if k < len(ce) else .8); a = np.cross(nn,[.31,.77,.55]); a /= np.linalg.norm(a); b = np.cross(nn,a); c = P[i]+(a*r.normal(0,.010)+b*r.normal(0,.010))*(k >= len(ce))
            if any(np.linalg.norm(c-u) < (R+v)*.72 for u,v in used): continue
            used.append((c,R)); lean = (a*r.normal(0,.25)+b*r.normal(0,.25)); hh = R*r.uniform(.75,1.15); an = np.linspace(0,2*np.pi,6,endpoint=False)+r.uniform(0,1); e = 1+r.normal(0,.09,6); ring = lambda q, z: [c+(a*np.cos(k_)+b*np.sin(k_))*R*q*ee+(nn*z+lean*z*.8)*hh for k_,ee in zip(an,e)]; cl_ = r.integers(2,5); V = np.array(ring(1.02,-.12)+ring(.52,1.)+[c+nn*hh*.62+lean*hh*.5]); x = np.r_[np.cos(an)*.97,np.cos(an)*.34,0]; y = np.r_[np.sin(an)*.97,np.sin(an)*.34,0]; F = [f for j in range(6) for q in [(j+1)%6] for f in ((j,q,6+j),(q,6+q,6+j),(6+j,6+q,12))]; s.add(V,s.cell(cl_,x,y),F,'body',ao=np.r_[np.full(6,.45),np.ones(6),.5],tint=r.uniform(.75,1.))
    def cards(s, roots, nor, flow, ln, wd, col, seed, lift=.35, shade=1., seg=2, curl=.35, rgb=None):
        """毛束の板。根元を体に埋め、流れに沿って寝かせる"""
        r = np.random.default_rng(seed); X0 = {0:(4,252),1:(260,508),2:(516,764)}[col]
        for p, n, f in zip(roots,nor,flow):
            f = f-n*(f@n); f /= np.linalg.norm(f)+1e-9; L_ = ln*r.uniform(.7,1.2); w = wd*r.uniform(.8,1.25); sd = np.cross(n,f)+n*r.normal(0,.35); sd /= np.linalg.norm(sd); V = []; UV = []; q = p-n*.004; d = f*(1-lift)+n*lift
            for i in range(seg+1):
                t = i/seg; V += [q-sd*w*.5*(1-.25*t), q+sd*w*.5*(1-.25*t)]; UV += [[X0[0]/1024,1-t*.985],[X0[1]/1024,1-t*.985]]; d = d+np.array([0,-1.,0])*curl*.5-n*.10; d /= np.linalg.norm(d); q = q+d*L_/seg
            c = np.sqrt(np.clip((s.col(p) if rgb is None else np.array(rgb))*shade*r.uniform(.8,1.25),0,1)); s.add(V,UV,[f_ for i in range(seg) for a in [2*i] for f_ in ((a,a+1,a+2),(a+1,a+3,a+2))],'body',grp=2,ao=c[0],wear=c[1],tint=c[2],N=np.repeat([n],len(V),0))
    def finish(s, bodyP, W, BN):
        from scipy.spatial import cKDTree; tr = cKDTree(bodyP); out = []
        for p in s.parts:
            if p['bone'] == 'body': d, i = tr.query(p['P'],k=6); w = 1/(d+.004)**2; w /= w.sum(1,keepdims=True); p['W'] = (W[i]*w[...,None]).sum(1)
            elif isinstance(p['bone'],str): p['W'] = np.zeros((len(p['P']),len(BN)),np.float32); p['W'][:,BN.index(p['bone'])] = 1
            else: p['W'] = np.zeros((len(p['P']),len(BN)),np.float32); [p['W'].__setitem__((slice(None),BN.index(b)),v) for b, v in p['bone'].items()]
        return s.parts
def proj_n(pts, C): d = np.gradient(C,axis=0); s_ = np.sign(C[:,:1]); return np.concatenate([s_,0*s_,0*s_],1)

def eyeball(k, c, out, ax, r, cell, bone='head'):
    """眼：外へ向いた半球。瞳の模様は平面で貼る"""
    out = np.array(out)/np.linalg.norm(out); ax = np.array(ax)-out*np.dot(ax,out); ax /= np.linalg.norm(ax); up = np.cross(out,ax); up *= np.sign(up[1]) or 1; P = [c+out*r]; X = [0]; Y = [0]; m = 12
    for i, a in enumerate((.42,.80,1.15,1.55)):
        for j in range(m): b = j/m*2*np.pi; P.append(c+(out*np.cos(a)+(ax*np.cos(b)+up*np.sin(b))*np.sin(a))*r); X.append(np.cos(b)*np.sin(a)); Y.append(-np.sin(b)*np.sin(a))
    F = [(0,1+j,1+(j+1)%m) for j in range(m)]+[f for i in range(3) for j in range(m) for a,b in [(1+i*m+j,1+i*m+(j+1)%m)] for f in ((a,a+m,b),(b,a+m,b+m))]; P = np.array(P); q = F[0]
    if np.cross(P[q[1]]-P[q[0]],P[q[2]]-P[q[0]])@out < 0: F = [(a,c_,b) for a,b,c_ in F]
    k.add(P,k.cell(cell,np.array(X)*.98,np.array(Y)*.98),F,bone,wear=0)

def tack_horse(k, g):
    W = g.W; mir = lambda L_, s: [(s*x,y,z) for x,y,z in L_]; f, fs = k.f, k.fs; across = lambda L_: [(-x,y,z) for x,y,z in L_[::-1] if x > 1e-6]+[(x,y,z) for x,y,z in L_]        # 左右をまたぐ帯（L は正中から左へ）
    for s in (1,-1): eyeball(k, np.array(W(s*.0598,-.0225,.186)), np.array(W(s*1,.10,.02+.186))-np.array(W(0,0,.186)), np.array(W(0,0,1))-np.array(W(0,0,0)), .0212, 0)
    # ---- 頭絡 ----
    ck = across([W(0,.055,-.012),W(.040,.040,-.012),W(.068,-.005,.005),W(.082,-.055,.055),W(.082,-.085,.130),W(.076,-.092,.22),W(.070,-.090,.31),W(.062,-.088,.40),W(.060,-.092,.470)]); q = k.strap(ck,.019,step=.036,bone='head'); k.buckle(q,.12,.019,'head'); k.buckle(q,.88,.019,'head')
    k.strap(across([W(0,.060,.060),W(.035,.046,.058),W(.066,.010,.058),W(.082,-.040,.066)]),.017,step=.034,bone='head'); a = np.linspace(0,2*np.pi,15); nb = k.strap([W(np.sin(t)*.075,-.060+np.cos(t)*.10,.375+.010*np.cos(t)) for t in a],.021,step=.030,bone='head',closed=True); k.buckle(nb,.36,.021,'head')
    th = k.strap(across([W(0,.056,-.022),W(.046,.030,-.018),W(.076,-.030,.012),(.090,1.850,1.050),(.086,1.785,1.075),(.070,1.725,1.100),(.044,1.688,1.118),(.012,1.672,1.124)]),.014,.0025,step=.028,bone={'head':.6,'neck3':.4},hang=True); k.buckle(th,.76,.014,{'head':.6,'neck3':.4})
    for s in (1,-1): c = np.array(W(s*.072,-.098,.492)); e1 = np.array(W(0,1,0))-np.array(W(0,0,0)); e2 = np.array(W(0,0,1))-np.array(W(0,0,0)); k.tube([c+(e1*np.sin(t)+e2*np.cos(t))*.030 for t in np.linspace(0,2*np.pi,14,endpoint=False)],.0042,5,'head',6,True,2,up=[1,0,0])
    k.tube([W(-.074,-.098,.489),W(-.03,-.096,.497),W(.03,-.096,.497),W(.074,-.098,.489)],.0065,5,'head',6,w=2)
    # ---- 面甲 ----
    wd = lambda s: np.interp(s,[.085,.13,.186,.25,.33,.42,.485],[.044,.046,.044,.050,.045,.036,.024]); rel = lambda u,v: .006*gau(u-.5,.07)*ss(0,.1,v)+.0022*np.sin(v*9+u*5)
    i0 = len(k.parts); k.patch(lambda u,v: W((u*2-1)*wd(.485-.40*v), .045, .485-.40*v), 12, .40, 'plate', .0045, .0045, 'head', 10, field=f, relief=rel); mask = [i0]
    # ---- 胸甲 ----
    pl = []
    for i in range(3):
        y0 = 1.150-.088*i; ph = 1.22-.05*i; pl.append(len(k.parts)); k.patch(lambda u,v: ((np.sin((u*2-1)*ph)*.36), y0+v*.112+.30*(1-np.cos((u*2-1)*ph))*.62, .46+np.cos((u*2-1)*ph)*.42), 22, .112, 'plate', .010+.0062*(2-i), .0048, {'thorax':1.}, 3, relief=lambda u,v: .0035*np.sin(u*17+i*2)*np.sin(v*3)+.004*gau(u-.62+.2*i,.03))
    for s in (1,-1):
        q = k.strap(mir([(.205,1.31,.62),(.225,1.355,.50),(.228,1.375,.38),(.225,1.38,.27)],s),.028,.012,smooth=True); k.buckle(q,.45,.028)
        q = k.strap(mir([(.215,1.215,.74),(.185,1.32,.70),(.150,1.45,.62),(.105,1.60,.555),(.045,1.70,.50),(0,1.72,.485)],s),.024,.006)
    k.strap([(0,.985,.80),(0,.90,.66),(0,.86,.50),(0,.835,.32),(0,.83,.22)],.030,.006); a = np.linspace(-2.15,2.15,23); q = k.strap([(np.sin(t)*.26,1.19-np.cos(t)*.42,.205) for t in a],.058,.006,.006,step=.05); k.buckle(q,.27,.040); k.buckle(q,.73,.040)
    # ---- 敷布・あおり・鞍 ----
    for s in (1,-1):
        sd = 3 if s > 0 else 11; hem = lambda u: 1.98-.10*np.abs(np.sin(u*7.3+sd))-.16*gau(u-(.30 if s > 0 else .72),.07)-.05*np.sin(u*31+sd); fold = lambda u,v: (.007*(1+np.sin(u*21+sd+2*v))+.004*(1+np.sin(u*43+1)))*(.30+.70*ss(.15,.27,np.abs(u-.64)))*(1-v)**1.3+.002
        k.patch(lambda u,v: (s*np.sin(hem(u)*(1-v))*.33, 1.24+np.cos(hem(u)*(1-v))*.38, -.305+.625*u+.02*np.sin(v*5+sd)), 20, .56, 'cloth', .0065, .0045, 'body', 9, relief=fold)
        zc = lambda v: .115-.05*v; wv = lambda v: .235*np.minimum(1,.62+2.6*v-0*v)**.5; fp = k.patch(lambda u,v: (s*np.sin(1.86-1.30*v)*.33, 1.24+np.cos(1.86-1.30*v)*.38, zc(v)+(u-.5)*wv(v)), 10, .42, 'panel', .0310, .0050, 'body', 9, relief=lambda u,v: .003*np.sin(v*6+u*3)); G = fp['G']; ed = np.vstack([G[0,::-1][2:],G[1:-1,0],G[-1,:-2]]); k.strap(ed[::1],.013,-.0005,.0040,step=.040,proj=False) if False else None
        k.tube(np.vstack([G[0,::-1][1::2],G[2:-1:2,0],G[-1,1::2]]), .0036, 0, 'body', 4) if False else None
    pr = np.array([(-.290,1.51,.185,.085),(-.283,1.575,.188,.100),(-.268,1.632,.184,.100),(-.246,1.655,.178,.094),(-.222,1.645,.172,.086),(-.185,1.605,.164,.072),(-.120,1.578,.156,.064),(-.030,1.565,.146,.062),(.070,1.567,.132,.064),(.145,1.588,.112,.076),(.195,1.632,.092,.104),(.224,1.682,.074,.130),(.250,1.700,.066,.142),(.276,1.678,.072,.142),(.292,1.610,.094,.120),(.302,1.545,.114,.090)]); Lp = np.r_[0,np.cumsum(np.hypot(*np.diff(pr[:,:2],axis=0).T))]; Lp /= Lp[-1]; it = lambda v,c: np.interp(v,Lp,pr[:,c])
    def seat(u,v): x = (u*2-1); w = it(v,2); return (np.sin(x*1.25)/np.sin(1.25)*w, it(v,1)-it(v,3)*np.abs(x)**2.3*1.25, it(v,0)+0*x)
    i1 = len(k.parts); sp = k.patch(seat, 10, .80, 'panel', 0, .003, {'thorax':1.}, 24, proj=False, tint=.85); 
    rb = lambda v0, r: k.tube([np.array(seat(np.array([u]),np.array([v0]))).ravel()+[0,.003,0] for u in np.linspace(.02,.98,12)], r, 9, {'thorax':1.}, 6)
    rb(Lp[3],.0085); rb(Lp[12],.0090)
    for s in (1,-1): k.dome(np.array(seat(np.array([.5+s*.33]),np.array([Lp[11]]))).ravel(),(s*.8,.4,.45),.013,.008,10,{'thorax':1.})
    # ---- 鐙 ----
    for s in (1,-1):
        b = 'stirL' if s > 0 else 'stirR'; x0 = s*.262; q = k.strap([(x0+s*.004,1.40,.120),(x0+s*.006,1.25,.120),(x0+s*.007,1.10,.120),(x0+s*.008,.972,.120)],.027,step=.075,bone=b,proj=False); k.buckle(q,.30,.027,b); y = .860; k.tube([(x0+s*.008+.062*np.cos(t)*(1 if abs(np.cos(t)) < .999 else 1),y+.115*np.sin(t),.120) for t in np.linspace(0,np.pi,13)],.0062,5,b,6,w=2,up=[0,0,1]); k.tube([(x0+s*.008-.064,y-.002,.120),(x0+s*.008,y-.006,.120),(x0+s*.008+.064,y-.002,.120)],.0330,5,b,8,w=2,up=[0,1,0],flat=.22); k.tube([(x0+s*.008+.010*np.cos(t),.980+.012*np.sin(t),.120) for t in np.linspace(0,2*np.pi,8,endpoint=False)],.0045,5,b,5,True,2,up=[0,0,1])
    # ---- 尻繋・尻甲 ----
    k.strap([(0,1.53,-.29),(0,1.60,-.42),(0,1.58,-.56),(0,1.53,-.70),(0,1.48,-.785)],.026,.002); k.tube([(.052*np.sin(t),1.445+.036*np.cos(t),-.822-.030*np.cos(t)) for t in np.linspace(0,2*np.pi,14,endpoint=False)],.0095,9,{'pelvis':.4,'tail1':.6},6,True)
    for s in (1,-1): q = k.strap(mir([(.03,1.47,-.79),(.10,1.41,-.76),(.165,1.375,-.66),(.195,1.355,-.50),(.205,1.355,-.33),(.195,1.36,-.23)],s),.024,.003); k.buckle(q,.62,.024); k.strap(mir([(0,1.60,-.46),(.08,1.575,-.47),(.15,1.50,-.495),(.185,1.40,-.52),(.195,1.35,-.53)],s),.020,.002)
    for i in range(3): zc_ = -.355-.105*i; th_ = 1.12-.14*i; pl.append(len(k.parts)); k.patch(lambda u,v: (np.sin(-.24+.05*np.sin(v*7+i)+(th_+.24)*u)*.28, 1.28+np.cos(-.24+(th_+.24)*u)*.36, zc_-.075+.125*v-.10*np.maximum(0,(th_+.24)*u-.3)*.6), 12, .125, 'plate', .0165+.0065*(2-i), .0046, {'pelvis':1.}, 3, relief=lambda u,v: .0035*np.sin(u*11+i*3)*np.sin(v*3)-.006*gau(u-.7+.15*i,.05))
    # ---- 貝 ----
    k.barnacles(60,5,src=pl[:3],r1=.013,clump=7); k.barnacles(40,6,src=pl[3:],r1=.012,clump=7); k.barnacles(16,8,src=mask,r0=.0035,r1=.007); k.barnacles(12,9,src=[i1],r0=.004,r1=.009)

def fringe_horse(k, g, P, N):
    r = np.random.default_rng(4); vec = lambda a: np.array(g.W(*a))-np.array(g.W(0,0,0)); x, y, z = P.T; q = np.array(g.F([x,y,z])); hs = q[2]; F3 = k.F3; ar = np.linalg.norm(np.cross(P[F3[:,1]]-P[F3[:,0]],P[F3[:,2]]-P[F3[:,0]]),axis=1)
    def put(m, n, flow, *a, **kw):
        """条件に合う面の上へ、面積に比例してばらまく"""
        f = np.where(m[F3].all(1))[0]
        if not len(f): return
        i = r.choice(f, n, p=ar[f]/ar[f].sum()); w = r.dirichlet((1,1,1), n); p = (P[F3[i]]*w[...,None]).sum(1); nn = (N[F3[i]]*w[...,None]).sum(1); nn /= np.linalg.norm(nn,axis=1,keepdims=True); k.cards(p, nn, np.tile(np.array(flow,float),(n,1))+r.normal(0,.13,(n,3)), *a, **kw)
    for j_ in ('pasL','hpasL'):
        fy, fz = J[j_][1], J[j_][2]; put((np.abs(y-fy-.012) < .062)&(np.abs(z-fz) < .10)&(N[:,2] < .15), 110, (0,-1,-.40), .072,.020,1,int(fy*999),.26,.60,3)
    put((np.abs(y-J['hoofL'][1]-.006) < .020)&(y < .14), 110, (0,-1,.05), .024,.012,1,3,.22,.8,2)
    jw = N@vec((0,-1,0)); put((y > 1.4)&(hs > .05)&(hs < .42)&(jw > .45), 60, (0,-1,-.45), .034,.016,1,5,.28,.85,2); put((y > 1.4)&(hs > .50)&(q[1] < -.055), 16, (0,-1,.5), .042,.007,2,6,.80,.5,2,.12)
    put((y < .96)&(y > .80)&(z > -.35)&(z < .75)&(np.abs(x) < .16)&(N[:,1] < -.5), 90, (0,-.5,-.9), .034,.018,1,7,.28,.8,2); put((np.abs(y-.94) < .10)&(z > .26)&(z < .42)&(N[:,2] < -.3), 40, (0,-1,-.4), .034,.016,1,8,.28,.8,2); put((y > .82)&(y < 1.22)&(z < -.60)&(N[:,2] < -.5), 60, (0,-1,-.1), .036,.016,1,9,.16,.85,2)
    put((q[1] > .030)&(q[1] < .10)&(np.abs(hs) < .06)&(np.abs(x) > .025)&(N@vec((0,0,1)) > .45), 30, vec((0,1,.30)), .026,.008,1,10,.35,.7,2,.03)
    T = np.array([[0,1.590,.47],[0,1.750,.648],[0,1.905,.86],[0,1.985,.985],[0,2.012,1.055]]); c = np.repeat(crom(T[1:],.0085),2,0); c, n = project(k.f,g,c,-.002); side = r.choice([1,1,-1],len(c)); k.cards(c+np.stack([side*r.uniform(0,.012,len(c)),0*side,0*side],1), n*.6+np.stack([side*.8,0*side,0*side],1), np.stack([side*1.,-.25+0*side,-.25+r.normal(0,.2,len(c))],1), .105,.026,1,12,.66,1.,3,1.05,(.13,.122,.104))     # たてがみの根元
    for s in (1,-1):
        L_ = [np.array(g.W(s*(.0790-.004*abs(t)),-.001-.004*t*t,.186+.019*t)) for t in np.linspace(-1,1,7)]; n = np.tile([s*1.,.15,.0],(7,1)); k.cards(L_,n,np.tile(vec((0,-.75,.25)),(7,1)),.020,.0065,2,11,.72,.10,2,.25)

def tack_hound(k, g):
    W = g.W; e = lambda a: np.array(W(*a))-np.array(W(0,0,0)); f = k.f
    for s in (1,-1): eyeball(k, np.array(W(s*.0325,-.004,.110)), e((s*1,.12,.45)), e((0,0,1)), .0104, 1)
    for up, bn in ((1,'head'),(0,'jaw')):
        for i in range(10):
            t = i/9; s_ = .118+.152*t if up else .112+.148*t; wd = np.interp(s_,[.11,.27],[.0275,.0125]); big = (i == 8 if up else i == 9); ln = (.029 if big else .0115+.004*np.sin(i*2.3)) if up else (.025 if big else .0095+.003*np.sin(i*1.7)); r = .0050 if big else .0036
            for sd in (1,-1):
                b = np.array(W(sd*wd*(1 if up else .84),-.040 if up else -.072,s_)); d = e((sd*.12,-1 if up else 1,-.10)); k.tube([b,b+d*ln*.55,b+d*ln*.55+(d+e((0,0,-.45)))*ln*.45],[r,r*.72,r*.10],7,bn,5)
                k.parts[-1]['UV'][:,1] = 1-(900+np.repeat([.95,.45,.05],6)*120)/1024
    for up, bn in ((1,'head'),(0,'jaw')):
        for x in (-.0075,-.0025,.0025,.0075): b = np.array(W(x,-.036 if up else -.072,.262 if up else .238)); d = e((0,-1 if up else 1,.12)); k.tube([b,b+d*.0075],[.0022,.0009],7,bn,4)
    a = np.linspace(0,2*np.pi,15); n1 = np.array([0,.60,.80]); c = np.array([0,.735,.43]); q = k.strap([c+np.array([np.sin(t)*.075,np.cos(t)*.075*.80,-np.cos(t)*.075*.60]) for t in a],.026,.001,.0040,step=.024,closed=True); k.buckle(q,.30,.022)
    for t in (.06,.14,.22,.42,.50,.58,.66,.74,.82,.90,.97): i = int(t*(len(q['C'])-1)); k.dome(q['C'][i],q['n'][i],.0062,.0075,5,'body',7)
    k.tube([q['C'][int(.5*(len(q['C'])-1))]+np.array([.013*np.sin(t),-.013+.013*np.cos(t),.002]) for t in np.linspace(0,2*np.pi,10,endpoint=False)],.0030,5,{'neck1':1.},5,True,2)
    h = k.strap([(np.sin(t)*.13,.575-np.cos(t)*.20,.120-.03*np.cos(t)) for t in a],.022,.0012,.0036,step=.034,closed=True); k.buckle(h,.28,.019); k.strap([(-.105,.60,.13),(-.10,.575,.24),(-.075,.555,.34),(-.03,.545,.40),(.03,.545,.40),(.075,.555,.34),(.10,.575,.24),(.105,.60,.13)],.020,.0012,.0036,step=.034); k.strap([(0,.80,.12),(0,.79,.22),(0,.80,.32),(0,.815,.40)],.018,.0012,.0034,step=.034)

def fringe_hound(k, g, P, N):
    r = np.random.default_rng(4); x, y, z = P.T; q = np.array(g.F([x,y,z])); F3 = k.F3; ar = np.linalg.norm(np.cross(P[F3[:,1]]-P[F3[:,0]],P[F3[:,2]]-P[F3[:,0]]),axis=1)
    def put(m, n, flow, *a, **kw):
        f = np.where(m[F3].all(1))[0]
        if not len(f): return
        i = r.choice(f, n, p=ar[f]/ar[f].sum()); w = r.dirichlet((1,1,1), n); p = (P[F3[i]]*w[...,None]).sum(1); nn = (N[F3[i]]*w[...,None]).sum(1); nn /= np.linalg.norm(nn,axis=1,keepdims=True); k.cards(p, nn, np.tile(np.array(flow,float),(n,1))+r.normal(0,.15,(n,3)), *a, **kw)
    put((y > .66)&(z < .42)&(z > -.40)&(N[:,1] > .45), 170, (0,-.05,-1), .036,.013,1,3,.24,.65,2); put((z < -.28)&(y > .32)&(y < .62)&(N[:,2] < -.35), 90, (0,-1,-.3), .032,.012,1,4,.20,.8,2); put((y < .50)&(y > .37)&(z > -.1)&(z < .34)&(N[:,1] < -.4), 60, (0,-.5,-.9), .026,.012,1,5,.25,.8,2)
    put((z < -.42)&(y < .62), 80, (0,-1,-.45), .034,.011,1,6,.22,.75,2); put((y > .6)&(q[2] > -.03)&(q[2] < .09)&(q[1] < -.01)&(np.abs(x) > .02), 50, (0,-.7,-.7), .022,.010,1,7,.20,.85,2); put((q[2] > .20)&(q[1] > -.05)&(y > .7), 14, (0,-.4,.2), .034,.005,2,8,.85,.35,2,.1); put((np.abs(y-.40) < .05)&(z > .14)&(z < .22)&(N[:,2] < -.2), 30, (0,-1,-.4), .024,.010,1,9,.25,.8,2)

def flow_field(P, N, g, horse):
    """毛の流れる向き。鼻梁から後ろ、背から下と後ろ、脚は下へ"""
    x, y, z = P.T; q = np.array(g.F([x,y,z])); W = g.W; A = np.array(W(0,0,1))-np.array(W(0,0,0)); B = np.array(W(0,-1,0))-np.array(W(0,0,0)); k = 1 if horse else .5
    f = np.stack([0*x,-.55-.35*ss(1.2*k,.9*k,y),-.75+.55*ss(1.15*k,.85*k,y)],1); hd = (ss(-.02*k,.06*k,q[2])*(y > (1.4 if horse else .7)))[:,None]; f = f*(1-hd)+(A*.85+B*.45)*hd; f[:,2] += .5*ss(.55*k,.72*k,z)*ss(1.4*k,1.2*k,y); leg = (ss(.95*k,.75*k,y)*(np.abs(x) > .03*k))[:,None]; f = f*(1-leg)+np.array([0,-1.,-.08])*leg
    f = f-N*(f*N).sum(1,keepdims=True); return f/np.maximum(np.linalg.norm(f,axis=1,keepdims=True),1e-6)

# ============================================================ 重み
def bones(): return [k for k in J if k[:-1] not in ('toe','htoe')]
CH = {'SCAP':'scap','ARM':'arm','FORE':'fore','CAN':'can','PAS':'pas','HOOF':'hoof','THIGH':'thigh','SHIN':'shin','HCAN':'hcan','HPAS':'hpas','HHOOF':'hhoof'}
def weights(P, pid, parts, k):
    BN = bones(); B = BN.index; N = len(P); W = np.zeros((N, len(BN)), np.float32); x, y, z = P.T; L_ = x >= 0
    def jt(n): return np.array(J[n+'L'])*[1,1,1]
    PA = np.stack([np.abs(x), y, z], 1)
    def put(M, n, w):
        for s, f in (('L', L_), ('R', ~L_)):
            m = M & f; W[m, B(n+s)] += (w if np.isscalar(w) else w[m])
    def cross(child, nxt, wd):
        """関節の二等分面で、子の側にどれだけ入ったか"""
        c = jt(child); a = jt(PAR[child]); b = jt(nxt); d = (c-a)/np.linalg.norm(c-a)+(b-c)/np.linalg.norm(b-c); d /= np.linalg.norm(d); return ss(-wd*k, wd*k, (PA-c)@d)
    PAR = dict(fore='arm', can='fore', pas='can', hoof='pas', shin='thigh', hcan='shin', hpas='hcan', hhoof='hpas', arm='scap')
    zp, zl = J['pelvis'][2], J['loin'][2]
    ax = np.array([J['neck1'],J['neck2'],J['neck3'],J['head']])
    def torso(M):
        a = ss(zp-.09*k, zp+.09*k, z); b = ss(zl-.11*k, zl+.11*k, z); W[M,B('pelvis')] = (1-a)[M]; W[M,B('loin')] = (a*(1-b))[M]; W[M,B('thorax')] = (a*b)[M]
    def neck(M):
        t = np.zeros(N)
        for i in range(3):
            d = ax[i+1]-ax[i]; u = np.clip(((P-ax[i])@d)/(d@d), 0, 1); t = np.where(u > 0, i+u, t)
        d0 = ax[1]-ax[0]; u0 = ((P-ax[0])@d0)/np.linalg.norm(d0); a = ss(-.13*k, .13*k, u0); b = ss(.7, 1.3, t); c = ss(1.7, 2.3, t); h = ss(2.72, 3.05, t)
        W[M,B('thorax')] = (1-a)[M]; W[M,B('neck1')] = (a*(1-b))[M]; W[M,B('neck2')] = (a*b*(1-c))[M]; W[M,B('neck3')] = (a*b*c*(1-h))[M]; W[M,B('head')] = (a*b*c*h)[M]
    for i, (name, mat, bs) in enumerate(parts):
        M = pid == i
        if not M.any(): continue
        b = bs[0]
        if b == 'NEAREST': continue
        if b == 'TORSO': torso(M)
        elif b == 'PELV': W[M,B('pelvis')] = 1
        elif b == 'NECK': neck(M)
        elif b in ('HEAD','JAW'): W[M,B(b.lower())] = 1
        elif b == 'STIR': put(M, 'stir', 1)
        elif b == 'TAIL':
            t = ss(J['tail2'][1]+.05*k, J['tail2'][1]-.05*k, y); u = ss(J['tail3'][1]+.05*k, J['tail3'][1]-.05*k, y); W[M,B('tail1')] = (1-t)[M]; W[M,B('tail2')] = (t*(1-u))[M]; W[M,B('tail3')] = (t*u)[M]
        elif b == 'SCAP':
            t = cross('arm','fore',.07); W[M,B('thorax')] = .45*(1-t)[M]; put(M, 'scap', .55*(1-t)); put(M, 'arm', t)
        elif b == 'ARM':
            t = cross('arm','fore',.08); e = ss(.10*k,-.05*k,(y-J['foreL'][1])-.0); W[M,B('thorax')] = .30*(1-t)[M]*(1-e)[M]; put(M, 'scap', .35*(1-t)*(1-e)); r = 1-.65*(1-t); put(M, 'arm', r*(1-e)); put(M, 'fore', r*e+.65*(1-t)*e)
        elif b == 'THIGH':
            t = ss(.12*k, -.16*k, y-J['thighL'][1]); e = cross('shin','hcan',.07); W[M,B('pelvis')] = (1-t)[M]; put(M, 'thigh', t*(1-e)); put(M, 'shin', t*e)
        else:
            n = CH[b]; ch = ['arm','fore','can','pas','hoof'] if n in ('fore','can','pas','hoof') else ['thigh','shin','hcan','hpas','hhoof']; nx = dict(zip(ch, ch[1:]+[('toe' if ch[0]=='arm' else 'htoe')])); j = ch.index(n)
            wd = dict(fore=.05,can=.045,pas=.03,hoof=.02,shin=.06,hcan=.045,hpas=.03,hhoof=.02)
            lo = cross(n, nx[n], wd[n]); up = cross(ch[j+1], nx[ch[j+1]], wd[ch[j+1]]) if j < 4 else 0*x
            put(M, ch[j-1], 1-lo); put(M, n, lo*(1-up)); 
            if j < 4: put(M, ch[j+1], lo*up)
    un = W.sum(1) < .01; return W/np.maximum(W.sum(1, keepdims=True), 1e-6), un, BN

def smooth_weights(W, un, P, f, soft, it=10):
    """部位の境目で割れないように、面の隣どうしで重みをならす"""
    from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix, diags
    if un.any(): ok = np.where(~un)[0]; W[un] = W[ok[cKDTree(P[ok]).query(P[un])[1]]]
    e = np.concatenate([f[:,[0,1]], f[:,[1,2]], f[:,[2,0]]]); e = np.concatenate([e, e[:,::-1]]); A = coo_matrix((np.ones(len(e)), (e[:,0], e[:,1])), (len(P),)*2).tocsr(); A = diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    a = soft[:,None]
    for _ in range(it): W = W*(1-a*.6)+(A@W)*a*.6
    return W

# ============================================================ Blender
def Y2B(v): return np.stack([v[:,0],-v[:,2],v[:,1]],1)
def mkmesh(bpy, name, v, f, check=True):
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co',Y2B(v).astype(np.float32).ravel()); me.loops.add(len(f)*3); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,len(f)*3,3,dtype=np.int32)); me.update(); check and me.validate()
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); ob = bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob
def attrs(ob, mats, col, salt, wet, fur):
    me = ob.data
    for k, v in (('mat',mats),('salt',salt),('wet',wet),('fur',fur)): a = me.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',v.astype(np.float32))
    a = me.attributes.new('base','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(col,0,1),np.ones((len(col),1))],1).astype(np.float32).ravel())

def material(bpy, fine_scale):
    m = bpy.data.materials.new('hi'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; K = nt.links; N.clear()
    def n(t, **k):
        o = N.new(t)
        for a, b in k.items(): setattr(o, a, b)
        return o
    def math(op, a, b=None, c=None, clamp=False):
        o = n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): o.inputs[i].default_value = v
            else: K.new(v, o.inputs[i])
        return o.outputs[0]
    ad = lambda a, b: math('ADD',a,b); mu = lambda a, b: math('MULTIPLY',a,b); sb = lambda a, b: math('SUBTRACT',a,b)
    def mix(f, a, b):
        o = n('ShaderNodeMix', data_type='RGBA')
        for s, v in ((o.inputs[0],f),(o.inputs[6],a),(o.inputs[7],b)):
            if isinstance(v,tuple): s.default_value = (*v,1)
            elif isinstance(v,(int,float)): s.default_value = v
            else: K.new(v,s)
        return o.outputs[2]
    tc = n('ShaderNodeTexCoord').outputs['Object']; q = fine_scale
    def nz(sc, det=6, ro=.6, stretch=None):
        o = n('ShaderNodeTexNoise'); o.inputs['Scale'].default_value = sc*q; o.inputs['Detail'].default_value = det; o.inputs['Roughness'].default_value = ro
        if stretch: mp = n('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; K.new(tc,mp.inputs[0]); K.new(mp.outputs[0],o.inputs['Vector'])
        else: K.new(tc,o.inputs['Vector'])
        return o.outputs[0]
    at = lambda k: n('ShaderNodeAttribute', attribute_name=k); mt_ = at('mat').outputs['Fac']; isM = lambda i: math('COMPARE',mt_,float(i),.4); base = at('base').outputs['Color']; salt = at('salt').outputs['Fac']; wet = at('wet').outputs['Fac']
    pt = n('ShaderNodeNewGeometry').outputs['Pointiness']; ao = n('ShaderNodeAmbientOcclusion', samples=10); ao.inputs['Distance'].default_value = .05/q; occ = ao.outputs['AO']
    edge = math('MULTIPLY',sb(pt,.515),14.,clamp=True); cav = math('SUBTRACT',1.,mu(sb(occ,.25),1.5),clamp=True)
    mid = nz(22.); fine = nz(120.,8,.7); hair = nz(95.,5,.65,(1.,.28,.20)); streak = nz(13.,6,.7,(3.,3.,.35)); vein = nz(7.,3,.5)
    rust = math('MULTIPLY',sb(ad(ad(mu(streak,.8),mu(mid,.6)),mu(cav,.35)),.70),5.,clamp=True)
    # 毛並み・塩・濡れ
    hc = mix(math('MULTIPLY',sb(hair,.30),2.0,clamp=True), mix(.5,base,(.02,.019,.018)), base); hc = mix(mu(edge,.30),hc,(.42,.41,.38)); hc = mix(mu(cav,.72),hc,(.030,.024,.020))
    sl = math('MULTIPLY',mu(math('MULTIPLY',sb(ad(mu(nz(9.,5,.62),.9),mu(mid,.35)),.66),3.2,clamp=True),salt),.62,clamp=True); hc = mix(sl,hc,(.60,.59,.555))
    hc = mix(mu(wet,.55),hc,mix(.65,hc,(.012,.012,.011)))
    fl = mix(mu(cav,.8),mix(math('MULTIPLY',sb(mid,.45),4.,clamp=True),base,mix(.4,base,(.02,.018,.016))),(.022,.012,.010)); fl = mix(mu(edge,.4),fl,(.33,.30,.25)); fl = mix(mu(sl,.6),fl,(.45,.44,.40))
    steel = mix(fine,(.11,.105,.10),(.23,.222,.21)); steel = mix(mu(edge,.6),steel,(.60,.58,.55)); rc = mix(fine,(.045,.02,.011),(.17,.075,.032)); me = mix(rust,steel,rc); me = mix(math('MULTIPLY',sb(streak,.56),5.,clamp=True),me,(.10,.15,.125))
    le = mix(mid,(.020,.013,.009),(.080,.047,.028)); le = mix(mu(edge,.6),le,(.20,.135,.085)); le = mix(mu(sl,.35),le,(.4,.38,.34))
    cl = mix(math('MULTIPLY',sb(mid,.35),2.4,clamp=True),(.020,.030,.032),(.060,.070,.066)); cl = mix(mu(edge,.4),cl,(.17,.17,.15)); cl = mix(math('MULTIPLY',sb(streak,.55),4.,clamp=True),cl,(.10,.078,.050))
    ho = mix(streak,(.030,.026,.022),(.13,.115,.095)); cr = mix(mid,(.2,.19,.16),(.52,.48,.40)); cr = mix(cav,cr,(.045,.05,.042)); ha = mix(hair,(.012,.014,.011),(.05,.055,.042))
    col = hc
    for i, v in ((HOOF,ho),(EYE,(.012,.010,.009) if q == 1 else (.42,.43,.38)),(METAL,me),(LEATHER,le),(CLOTH,cl),(CRUST,cr),(HAIR,ha),(FLESH,fl)): col = mix(isM(i),col,v)
    def pick(vals, b):
        for i, v in vals.items(): b = ad(mu(b,sb(1.,isM(i))),mu(v,isM(i)))
        return b
    ro = sb(ad(.62,mu(hair,.22)),mu(wet,.32)); ro = ad(ro,mu(sl,.3)); rm = ad(ad(.2,ad(mu(fine,.3),mu(mid,.25))),mu(rust,.4))
    ro = pick({HOOF:ad(.34,mu(mid,.3)),EYE:.06,METAL:rm,LEATHER:ad(.40,mu(mid,.35)),CLOTH:sb(.95,mu(mid,.2)),CRUST:.85,HAIR:.45,FLESH:sb(ad(.40,mu(mid,.42)),mu(wet,.16))},ro); ro = math('ADD',ro,0.,clamp=True)
    mt = math('MULTIPLY',isM(METAL),sb(1.,mu(rust,.9)),clamp=True)
    wv = n('ShaderNodeTexWave', bands_direction='Z'); wv.inputs['Scale'].default_value = 120*q; wv.inputs['Distortion'].default_value = 1.2; K.new(tc,wv.inputs[0]); wx = n('ShaderNodeTexWave', bands_direction='Y'); wx.inputs['Scale'].default_value = 120*q; wx.inputs['Distortion'].default_value = 1.2; K.new(tc,wx.inputs[0])
    vb = mu(math('MULTIPLY',sb(.045,math('ABSOLUTE',sb(vein,.5))),22.,clamp=True),.55)
    h = ad(ad(mu(hair,.55),mu(fine,.15)),ad(vb,mu(sl,.9)))
    h = pick({HOOF:mu(streak,1.),EYE:0.,METAL:ad(ad(mu(fine,.45),mu(nz(16.,2,.4),1.6)),mu(rust,mu(fine,1.4))),LEATHER:ad(mu(mid,1.6),fine),CLOTH:ad(ad(mu(wv.outputs[1],.25),mu(wx.outputs[1],.25)),mu(fine,.8)),CRUST:ad(mu(fine,2.),mu(mid,2.)),FLESH:ad(ad(mu(mid,1.7),mu(fine,1.2)),vb)},h)
    bu = n('ShaderNodeBump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .0024/q; K.new(h,bu.inputs['Height'])
    bs = n('ShaderNodeBsdfPrincipled'); K.new(bu.outputs[0],bs.inputs['Normal']); em = n('ShaderNodeEmission'); out = n('ShaderNodeOutputMaterial'); cb = n('ShaderNodeCombineColor')
    ao2 = n('ShaderNodeAmbientOcclusion', samples=20); ao2.inputs['Distance'].default_value = .22/q; K.new(ao2.outputs['AO'],cb.inputs[0]); K.new(ro,cb.inputs[1]); K.new(math('MULTIPLY',at('fur').outputs['Fac'],ad(isM(HIDE),isM(FLESH))),cb.inputs[2])
    def mode(k):
        for l in list(out.inputs[0].links): K.remove(l)
        if k in ('normal','look'):
            if k == 'look': K.new(col,bs.inputs['Base Color']); K.new(ro,bs.inputs['Roughness']); K.new(mt,bs.inputs['Metallic'])
            K.new(bs.outputs[0],out.inputs[0]); return
        for l in list(em.inputs[0].links): K.remove(l)
        K.new(col if k == 'color' else cb.outputs[0],em.inputs[0]); K.new(em.outputs[0],out.inputs[0])
    return m, mode

VIEWS = {'horse': [((-4.9,-.15,1.25),(0,-.22,1.06),62), ((-2.6,-3.6,1.7),(0,-.25,1.07),62), ((-2.4,3.7,1.8),(0,.0,1.02),62), ((0,-5.4,1.3),(0,0,1.06),72), ((-1.6,-2.3,1.75),(0,-1.2,1.70),72)], 'hound': [((-2.6,.3,.7),(0,-.12,.48),52), ((-1.5,-2.0,.85),(0,-.15,.5),52), ((-1.4,2.0,1.0),(0,0,.48),52), ((0,-2.8,.6),(0,0,.5),56), ((-.75,-1.25,.98),(0,-.68,.80),75)]}
def render(bpy, name, tag, views=None, res=(560,520), spp=6):
    import mathutils
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = True; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42,.46,.52,1); w.node_tree.nodes['Background'].inputs[1].default_value = .75; k = .45 if name == 'hound' else 1
    for loc, e, c in (((-2.5,-2.2,4.0),330,(1,.88,.72)),((2.5,3,2.8),160,(.65,.78,1))):
        l = bpy.data.lights.new('l','AREA'); l.energy = e*k*k; l.color = c; l.size = 1.2*k; o = bpy.data.objects.new('l',l); o.location = [a*k for a in loc]; o.rotation_euler = (mathutils.Vector((0,0,1.1*k))-o.location).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    cam = bpy.data.objects.new('c',bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; s.render.resolution_x, s.render.resolution_y = res; s.view_settings.view_transform = 'AgX'
    from PIL import Image
    ims = []
    for i, (loc, at, lens) in enumerate(views or VIEWS[name]):
        cam.location = loc; cam.data.lens = lens; cam.rotation_euler = (mathutils.Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler(); s.render.filepath = f'{TMP}/_{name}{i}.png'; bpy.ops.render.render(write_still=True); ims.append(Image.open(s.render.filepath).convert('RGB'))
    c = 3 if len(ims) > 2 else len(ims); sh = Image.new('RGB',(res[0]*c,res[1]*-(-len(ims)//c)))
    for i, m in enumerate(ims): sh.paste(m,(i%c*res[0],i//c*res[1]))
    sh.save(f'{TMP}/{name}_{tag}.png'); print('sheet',f'{TMP}/{name}_{tag}.png')

def assemble(name, cfg, g, P, F3, uv, NN, W, BN, v, col, kk, t0):
    from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter; vi = F3.ravel()
    key = np.concatenate([vi[:,None],np.round(uv*8192).astype(np.int32)],1); u, first, inv = np.unique(key,axis=0,return_index=True,return_inverse=True); idx = inv.ravel(); q = vi[first]
    # 馬具・毛束
    body = np.clip(g.d,-.2,.2); k = Kit(g, gaussian_filter(body, .004*(1/kk)/g.h), gaussian_filter(body, .015*(1/kk)/g.h)); ct = cKDTree(v[::3]); cc = col[::3]; k.col = lambda p: cc[ct.query(p,k=12)[1]].mean(0); k.F3 = F3; globals()['tack_'+name](k, g); globals()['fringe_'+name](k, g, P, NN); parts = k.finish(P, W, BN); print(' 部品', len(parts), '三角形', [sum(len(p['F']) for p in parts if p['grp'] == i) for i in (1,2)])
    FL = flow_field(P, NN, g, name == 'horse'); A = [dict(P=P[q],UV=uv[first],N=NN[q],W=W[q],F=idx.reshape(-1,3),tk=np.concatenate([FL[q]*.5+.5,np.ones((len(q),1))],1))]
    for gi in (1,2): L_ = [p for p in parts if p['grp'] == gi]; o = np.cumsum([0]+[len(p['P']) for p in L_]); A.append({**{c: np.concatenate([p[c] for p in L_]) for c in ('P','UV','N','W','tk')}, 'F': np.concatenate([p['F']+o[i] for i, p in enumerate(L_)])})
    off = np.cumsum([0]+[len(a['P']) for a in A]); cat = lambda c: np.concatenate([a[c] for a in A]); Wt = cat('W'); o = np.argsort(-Wt,1)[:,:4]; sw = np.take_along_axis(Wt,o,1); sw /= sw.sum(1,keepdims=True); w8 = np.round(sw*255).astype(np.int32); w8[:,0] += 255-w8.sum(1); n8 = np.zeros((len(Wt),4),np.int8); n8[:,:3] = np.round(np.clip(cat('N'),-1,1)*127); I = [a['F']+off[i] for i, a in enumerate(A)]; nv = len(Wt)
    open(f'{OUT}/{name}.bin','wb').write(b''.join([cat('P').astype('<f4').tobytes(),cat('UV').astype('<f4').tobytes(),n8.tobytes(),o.astype(np.uint8).tobytes(),w8.astype(np.uint8).tobytes(),(np.clip(cat('tk'),0,1)*255+.5).astype(np.uint8).tobytes(),np.concatenate(I).astype('<u4').tobytes()]))
    json.dump(dict(verts=nv,index=sum(len(i)*3 for i in I),groups=[len(i)*3 for i in I],bones=BN,joints={k:[round(float(a),4) for a in x] for k,x in J.items()},**{a:(b if not isinstance(b,(list,tuple)) else json.loads(json.dumps(b,default=float))) for a,b in cfg['extra'].items()}),open(f'{OUT}/{name}.json','w')); print(name,'verts',nv,'tris',[len(i) for i in I],round(time.time()-t0,1))

def build(name):
    import bpy
    from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), None); cache = f'{TMP}/_{name}.npz'; hc = f'{TMP}/_{name}_hi.npz'; kk = 1 if name == 'horse' else 2.2; cfgs = dict(horse=dict(tris=10000,tex=2048,extra=EX_HORSE()),hound=dict(tris=6000,tex=1024,extra=EX_HOUND()))
    KIT = '--kit' in sys.argv; dc = f'{TMP}/_{name}_d.npy'
    if (only or KIT) and '--fresh' not in sys.argv and os.path.exists(hc): z = np.load(hc); v, f, mats, col, salt, wet, fur = [z[k] for k in ('v','f','mats','col','salt','wet','fur')]; cfg = cfgs[name]
    else:
        g, cfg = globals()[name](); v, f, pid = g.mesh(); mats = np.array([p[1] for p in g.parts])[pid]; col, salt, wet, fur = globals()['paint_'+name](v, pid, g); print(name,'hi',len(v),len(f),round(time.time()-t0,1)); v = v.astype(np.float32); f = f.astype(np.int32); np.savez(hc,v=v,f=f,mats=mats.astype(np.int8),col=col.astype(np.float32),salt=salt.astype(np.float32),wet=wet.astype(np.float32),fur=fur.astype(np.float32)); np.save(dc,g.d)
    if KIT:                                                  # 体はそのまま、馬具と毛束だけ作り直す
        z = np.load(f'{TMP}/_{name}_w.npz'); g = frame(name); g.d = np.load(dc); assemble(name, cfg, g, z['P'], z['F3'], z['uv'], z['NN'], z['W'], bones(), v, col, kk, t0); return
    hi = mkmesh(bpy,'hi',v,f); attrs(hi,mats,col,salt,wet,fur); m, mode = material(bpy, kk); hi.data.materials.append(m)
    if LOOK: mode('look'); render(bpy,name,'look'); print(round(time.time()-t0,1)); return
    if only and '--fresh' not in sys.argv and os.path.exists(cache): z = np.load(cache); lo = mkmesh(bpy,'lo',z['v'],z['f'],False); lo.data.uv_layers.new(name='uv').data.foreach_set('uv',z['uv'].astype(np.float32).ravel())
    else:
        lo = hi.copy(); lo.data = hi.data.copy(); lo.name = 'lo'; bpy.context.collection.objects.link(lo); lo.data.materials.clear(); bpy.context.view_layer.objects.active = lo; bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True)
        vg = lo.vertex_groups.new(name='d'); dens = globals()['dens_'+name](v, pid, g)
        for lv in range(1,10): i = np.where(np.round(dens*9) == lv)[0]; vg.add(i.tolist(), lv/9, 'REPLACE')
        for tg in (cfg['tris']*4, cfg['tris']):
            md = lo.modifiers.new('d','DECIMATE'); md.ratio = min(1, tg/len(lo.data.polygons)); md.use_symmetry = False
            if tg == cfg['tris']: md.vertex_group = 'd'; md.invert_vertex_group = True; md.vertex_group_factor = .22
            bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.22,island_margin=.002,area_weight=.4); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.0018,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
        me = lo.data; co = np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co = co.reshape(-1,3); P = np.stack([co[:,0],co[:,2],-co[:,1]],1); nl = len(me.loops); vi = np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',vi); uv = np.empty(nl*2,np.float32); me.uv_layers.active.data.foreach_get('uv',uv); uv = uv.reshape(-1,2)
        assert nl % 3 == 0; F3 = vi.reshape(-1,3); np.savez(cache, v=P, f=F3, uv=uv)
        # 高密度の面の向きを使う（粗い面でも丸く見える）
        tr = cKDTree(v); _, near = tr.query(P); fn = np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); vn = np.zeros_like(v)
        for i in range(3): np.add.at(vn,f[:,i],fn)
        vn /= np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-12); no = np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('normal',no); no = no.reshape(-1,3); NL = np.stack([no[:,0],no[:,2],-no[:,1]],1); NN = vn[tr.query(P,k=8)[1]].mean(1); NN = NN*np.sign((NN*NL).sum(1,keepdims=True)+1e-9); NN = NL*.5+NN*.5; NN /= np.linalg.norm(NN,axis=1,keepdims=True)
        W, un, BN = weights(P, pid[near], g.parts, 1/kk if kk > 1 else 1); rigid = np.isin(np.array([p[2][0] for p in g.parts])[pid[near]], ['HEAD','JAW','HOOF','HHOOF']); W = smooth_weights(W, un, P, F3, np.where(rigid,0.,1.), 14)
        cfg0 = cfg; np.savez(f'{TMP}/_{name}_w.npz',P=P,F3=F3,uv=uv,NN=NN,W=W); assemble(name, cfg, g, P, F3, uv, NN, W, BN, v, col, kk, t0)
    if only == ['none']: return
    lm = bpy.data.materials.new('lo'); lm.use_nodes = True; lo.data.materials.append(lm); tn = lm.node_tree.nodes.new('ShaderNodeTexImage'); lm.node_tree.nodes.active = tn
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.use_denoising = False; b = s.render.bake; b.use_selected_to_active = True; b.cage_extrusion = .014/kk; b.max_ray_distance = .05/kk; b.margin = 8; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
    from PIL import Image
    T = 1024 if DRAFT and name == 'horse' else 512 if DRAFT else cfg['tex']
    # 書き出す法線は、実際に使う頂点法線を基準にする
    if os.path.exists(f'{OUT}/{name}.bin'):
        js = json.load(open(f'{OUT}/{name}.json')); nb = js['verts']; raw = open(f'{OUT}/{name}.bin','rb').read(); BP = np.frombuffer(raw,'<f4',nb*3).reshape(-1,3); BNn = np.frombuffer(raw,np.int8,nb*4,offset=nb*20).reshape(-1,4)[:,:3]/127.; me = lo.data; co = np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co = co.reshape(-1,3); P = np.stack([co[:,0],co[:,2],-co[:,1]],1); nbody = js['groups'][0]; ix = np.unique(np.frombuffer(raw,'<u4',js['index'],offset=nb*36)[:nbody]); ii = ix[cKDTree(BP[ix]).query(P)[1]]; me.normals_split_custom_set_from_vertices(Y2B(BNn[ii]).tolist())
    for k, sm in (('color',2 if DRAFT else 5),('orm',2 if DRAFT else 5),('normal',1 if DRAFT else 4)):
        if only and k not in only: continue
        img = bpy.data.images.new(k,T,T,float_buffer=True); img.colorspace_settings.name = 'Non-Color'; tn.image = img; mode(k); s.cycles.samples = sm; bpy.ops.object.bake(type='NORMAL' if k == 'normal' else 'EMIT')
        px = np.empty(T*T*4,np.float32); img.pixels.foreach_get(px); px = px.reshape(T,T,4)[::-1,:,:3]
        miss = px.sum(2) < 1e-5                                # 光線が外れた画素は、近くの色で埋める
        if miss.any() and not miss.all(): from scipy.ndimage import distance_transform_edt as edt; ii = edt(miss, return_distances=False, return_indices=True); px = px[ii[0],ii[1]]
        if k == 'color': px = np.where(px <= .0031308,px*12.92,1.055*np.clip(px,1e-6,None)**(1/2.4)-.055)
        Image.fromarray((np.clip(px,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{name}_{k}.webp',quality=90 if k == 'normal' else 86,method=6); print(' baked',k,round(time.time()-t0,1))
if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if a[0] != '-']: build(n)
