"""獣と馬具の質感：馬具の帯（革・鉄・布・縫い目・鋲）、毛束、被毛のタイル。
 python bake_quad_tex.py [tack] [hair] [coat]
 革・布・錆の下地は Poly Haven の実写素材（CC0）: brown_leather, fabric_leather_02, hessian_230, rusty_metal_02"""
import sys, os, json, subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt as edt
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../game/assets/chars'); SRC = os.environ.get('CHOSO_SRC', '/tmp/choso_quad_src'); os.makedirs(SRC, exist_ok=True)
rng = np.random.default_rng(5)
def scan(a, k):
    f = os.path.join(SRC, f'{a}_{k}.jpg')
    if not os.path.exists(f):
        d = json.loads(subprocess.check_output(['curl','-sS','-m','30',f'https://api.polyhaven.com/files/{a}'])); subprocess.check_call(['curl','-sS','-m','55','-o',f,d[k]['1k']['jpg']['url']])
    return np.asarray(Image.open(f).convert('RGB'), np.float32)/255
lin = lambda c: np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4); srgb = lambda c: np.where(c <= .0031308, c*12.92, 1.055*np.clip(c,1e-6,None)**(1/2.4)-.055)
def ss(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def tile(img, h, w, sv, su, ov=0, ou=0):
    """実写のタイルを、縦 sv・横 su（タイル数）で h×w に貼る。横は必ず継ぎ目なし（su は整数）"""
    H, W = img.shape[:2]; y = (np.arange(h)/h*sv+ov)%1*H; x = (np.arange(w)/w*su+ou)%1*W; Y, X = np.meshgrid(y, x, indexing='ij'); return np.stack([map_coordinates(img[...,c], [Y,X], order=1, mode='grid-wrap') for c in range(img.shape[2])], 2)
def noise(h, w, s, sd):
    n = np.random.default_rng(sd).standard_normal((h,w)).astype(np.float32); n = gaussian_filter(n, s, mode='wrap'); return (n-n.mean())/n.std()
def nrm(H, mv, mu, base=None, k=1.):
    """高さ(m)から法線。mv,mu = 1画素の長さ(m)"""
    gy, gx = np.gradient(H); gx = (np.roll(H,-1,1)-np.roll(H,1,1))/2; n = np.stack([-gx/mu*k, gy/mv*k, np.ones_like(H)], 2)
    if base is not None: n[...,:2] += (base[...,:2]*2-1)/np.maximum(base[...,2:3]*2-1,.3)
    return n/np.linalg.norm(n, axis=2, keepdims=True)
def stitch(h, w, mv, mu, rows, per, ln, r, sl=.12, sunk=.0006):
    """縫い目：沈んだ溝の上に、斜めの糸が一針ずつ"""
    y = (np.arange(h)+.5)*mv; x = (np.arange(w)+.5)*mu; Y, X = np.meshgrid(y, x, indexing='ij'); H = np.zeros((h,w),np.float32); M = np.zeros((h,w),np.float32); tot = w*mu; n = max(1, round(tot/per)); per = tot/n
    for y0 in rows:
        q = (X/per)%1; i = np.floor(X/per); jt = (np.sin(i*12.9+y0*900)*.5)*.0003; cx = (q-.5)*per; cy = Y-y0-jt-cx*sl; d = np.hypot(np.maximum(np.abs(cx)-(ln/2-r),0), cy); th = np.sqrt(np.clip(r*r-d*d,0,None)); H -= sunk*np.exp(-((Y-y0)/(r*1.8))**2); hole = np.exp(-((np.abs(cx)-per/2)**2+(Y-y0)**2)/(r*.9)**2); H -= hole*.0007; H += np.where(d < r, th*1.0*(1+.12*np.sin((X*1.2+Y)*2*np.pi/.0011)), 0); M = np.maximum(M, ss(r, r*.75, d))
    return H, M

def tack():
    W, Ht = 2048, 1024; C = np.zeros((Ht,W,3),np.float32); R = np.zeros((Ht,W),np.float32); Mt = np.zeros((Ht,W),np.float32); A = np.ones((Ht,W),np.float32); N = np.zeros((Ht,W,3),np.float32); N[...,2] = 1
    l1, l1n, l1r = lin(scan('brown_leather','Diffuse')), scan('brown_leather','nor_gl'), scan('brown_leather','Rough'); l2, l2n = lin(scan('fabric_leather_02','Diffuse')), scan('fabric_leather_02','nor_gl')
    lum = lambda c: c.mean(2, keepdims=True)
    # 1) 革帯 30mm × 400mm
    h = 128; mv, mu = .030/h, .400/W; y = (np.arange(h)+.5)*mv; Y = np.repeat(y[:,None],W,1); e = np.minimum(Y,.030-Y); g = tile(l1,h,W,.075,1); gn = tile(l1n,h,W,.075,1); g2 = tile(l2,h,W,.06,1,.3); g2n = tile(l2n,h,W,.06,1,.3)
    n1, n2 = noise(h,W,14,1), noise(h,W,3,2); H = -.0011*(1-ss(0,.0022,e))**2+.00012*n1; sh, sm = stitch(h,W,mv,mu,(.0042,.0258),.0062,.0046,.00062); cr = np.clip(noise(h,W,(18,1.4),3)-1.3,0,1)*ss(0,.004,e); H += sh-cr*.0003
    c = lum(g)/lum(g).mean()*np.array([.042,.0245,.0150]); c = c*(1+.30*n1[...,None]*.6+.12*n2[...,None]); rub = ss(.4,1.8,n1+.5*n2)*ss(.004,.010,e); c = c*(1-rub[...,None]*.6)+np.array([.098,.062,.039])*rub[...,None]*.6; c = c*(1-.65*(1-ss(0,.0018,e))[...,None])*(1-.7*cr[...,None]); th = np.array([.235,.195,.135])*(1+.25*n2[...,None]); c = c*(1-sm[...,None])+th*sm[...,None]
    s = slice(0,h); C[s] = c; N[s] = nrm(H,mv,mu,gn*.6+g2n*.4); R[s] = np.clip(.50+.10*n1*.4+.16*cr-.10*rub+.25*sm,.25,1); A[s] = np.clip(1-.5*np.exp(-((e-.0042)/.0012)**2)*(1-sm)-.4*cr,0,1)
    # 2) 革の面 125mm × 800mm。上端に二列の縫い目
    h = 320; s = slice(128,128+h); mv = mu = .800/W; Y = np.repeat(((np.arange(h)+.5)*mv)[:,None],W,1); g = tile(l1,h,W,.3125,2); gn = tile(l1n,h,W,.3125,2); g2 = tile(l2,h,W,.25,2,.35,.1); g2n = tile(l2n,h,W,.25,2,.35,.1); n1, n2, n3 = noise(h,W,40,4), noise(h,W,9,5), noise(h,W,2,6)
    H = -.0014*(1-ss(0,.0028,Y))**2+.0004*n1; sh, sm = stitch(h,W,mv,mu,(.0058,.0098),.0066,.0050,.0008); cr = np.clip(noise(h,W,(1.6,16),7)*.6+noise(h,W,(9,2),8)*.6-1.25,0,1); H += sh-cr*.0005; c = (lum(g)/lum(g).mean()*.55+lum(g2)/lum(g2).mean()*.45)*np.array([.037,.0212,.0132])*(1+.10*n1[...,None]*.6+.14*n2[...,None]); rub = ss(.8,2.4,n2+n3*.4)*.6; c = c*(1-.6*rub[...,None])+np.array([.090,.056,.035])*.6*rub[...,None]; salt = 0*n2; c = c*(1-.35*salt[...,None]*.5)+np.array([.30,.28,.25])*.175*salt[...,None]; c = c*(1-.7*cr[...,None])*(1-.6*(1-ss(0,.0022,Y))[...,None]); th = np.array([.25,.205,.14])*(1+.2*n3[...,None]); c = c*(1-sm[...,None])+th*sm[...,None]
    C[s] = c; N[s] = nrm(H,mv,mu,gn*.55+g2n*.45); R[s] = np.clip(.52+.07*n2+.2*cr-.12*rub+.22*salt+.22*sm,.25,1); A[s] = np.clip(1-.45*np.exp(-((Y-.0078)/.0035)**2)*(1-sm)-.4*cr,0,1)
    # 3) 鉄板 100mm × 800mm。端は巻き、鋲が並ぶ
    h = 256; s = slice(448,448+h); Y = np.repeat(((np.arange(h)+.5)*mv)[:,None],W,1); X = np.repeat(((np.arange(W)+.5)*mu)[None],h,0); rm = tile(scan('rusty_metal_02','Diffuse'),h,W,.25,2,.1); rn = tile(scan('rusty_metal_02','nor_gl'),h,W,.25,2,.1); sat = (rm.max(2)-rm.min(2))/np.maximum(rm.max(2),.05); n1, n2, n3 = noise(h,W,34,9), noise(h,W,8,10), noise(h,W,1.6,11)
    roll = np.sqrt(np.clip(1-((Y-.0045)/.0045)**2,0,None)); H = .0030*roll*(Y < .009)+.0006*n1+.00016*noise(h,W,12,12); per = .800/16; cx = (X/per%1-.5)*per; r = np.hypot(cx, Y-.0165); rv = np.sqrt(np.clip(1-(r/.0050)**2,0,None)); H = np.where(r < .0050, .0028*rv+.0002, H-.0007*np.exp(-((r-.0060)/.0011)**2)); eng = np.exp(-((Y-.0265)/.0008)**2)+np.exp(-((Y-.0295)/.0008)**2)+np.exp(-((Y-.0905)/.0010)**2); wv = np.exp(-((np.abs(Y-.0280-0*X))/.0001)**2)*0; H -= .0007*eng
    pit = np.clip(noise(h,W,1.3,13)+.6*n2-1.5,0,1); scr = np.clip(noise(h,W,(.6,26),14)-2.1,0,1); rust = np.clip(ss(.25,.85,sat)*.42+ss(.6,2.6,n2+n3*.35)*.45+.12+np.exp(-((r-.0066)/.0022)**2)*.6+ss(.0125,.0085,Y)*ss(.0085,.0095,Y)*.6+eng*.5+pit*.6,0,1); H += rust*.00010*n3-.0004*pit; edge = np.clip(roll*(Y<.0075)*ss(.55,.95,roll)+ss(.45,.95,rv)*(r<.005),0,1)*(1-.45*ss(.3,1.4,n2)); st = np.array([.150,.147,.142])*(1+.10*n2[...,None]*.6+.08*n3[...,None]); rc = np.stack([.066+.022*n2+.018*n3,.030+.010*n2+.008*n3,.0165+.005*n2+.004*n3],2).clip(.008,.5); vg = ss(1.4,2.8,n1-.4*n2)*.5
    c = st*(1-rust[...,None])+rc*rust[...,None]; c = c*(1-.45*vg[...,None])+np.array([.075,.115,.090])*.45*vg[...,None]; c = c*(1-edge[...,None]*.8)+np.array([.40,.385,.36])*edge[...,None]*.8; c = c*(1-scr[...,None]*.6)+np.array([.42,.41,.39])*scr[...,None]*.6; ru = rust*(1-edge*.8); C[s] = c; rn = rn*[.45,.45,1]+[.275,.275,0]; N[s] = nrm(H,mv,mu,rn,1.); R[s] = np.clip(.34+.10*n3*.3+.46*ru-.10*edge+.12*vg,.16,1); Mt[s] = np.clip(1-ru*.95-vg*.4,0,1); A[s] = np.clip(1-.6*np.exp(-((r-.0060)/.0018)**2)-.5*np.exp(-((Y-.0095)/.0018)**2)-.5*eng-.35*pit,0,1)
    # 4) 粗い布 75mm × 800mm。上端は折り返して縫う
    h = 192; s = slice(704,704+h); Y = np.repeat(((np.arange(h)+.5)*mv)[:,None],W,1); g = tile(lin(scan('hessian_230','Diffuse')),h,W,.28,3); gn = tile(scan('hessian_230','nor_gl'),h,W,.28,3); hd = tile(scan('hessian_230','Displacement'),h,W,.28,3)[...,0]; n1, n2, n3 = noise(h,W,46,15), noise(h,W,10,16), noise(h,W,2,17); H = .0011*ss(.0135,.0115,Y)-.0010*(1-ss(0,.0025,Y))**2+.0006*hd+.0003*n2; sh, sm = stitch(h,W,mv,mu,(.0100,),.0100,.0062,.0009,.05,.0009); H += sh; dye = np.array([.030,.046,.043])*(1+.08*n1[...,None]*.5+.12*n2[...,None]); w = lum(g)/lum(g).mean(); c = dye*w**1.4; fade = 0*n1; c = c*(1-.4*fade[...,None])+np.array([.115,.115,.088])*w*.4*fade[...,None]; mud = 0*n1; c = c*(1-.5*mud[...,None])+np.array([.075,.054,.034])*w*.5*mud[...,None]; salt = 0*n1; c = c*(1-.4*salt[...,None])+np.array([.36,.35,.32])*.4*salt[...,None]; c = c*(1-sm[...,None])+np.array([.20,.17,.12])*sm[...,None]
    C[s] = c; N[s] = nrm(H,mv,mu,gn,1.); R[s] = np.clip(.88+.05*n2-.15*mud,.5,1); A[s] = np.clip(.45+.6*hd-.4*np.exp(-((Y-.0140)/.0018)**2),0,1)
    # 5) 一つずつの部品（128px のます）
    q = 128; yy, xx = np.meshgrid(np.linspace(-1,1,q), np.linspace(-1,1,q), indexing='ij'); rr, an = np.hypot(xx,yy), np.arctan2(yy,xx)
    def cell(i, c, r, m, H, a=1., k=1., w=1): s = (slice(896,1024), slice(i*q,(i+w)*q)); C[s] = c; R[s] = r; Mt[s] = m; N[s] = nrm(H.astype(np.float32),1/64,1/64,None,k); A[s] = a
    f = noise(q,q,1.2,20); ray = np.random.default_rng(3).standard_normal(180); ray = gaussian_filter(np.repeat(ray,4),1.4,mode='wrap'); iris = np.interp((an+np.pi)/(2*np.pi)*719, np.arange(720), ray); lid = ss(.84,.98,rr); col = (np.array([.026,.013,.006])*(1+.55*iris[...,None]+.2*f[...,None])); col = col*(1-.75*ss(.66,.86,rr)[...,None]); pu = 1-ss(.86,1.06,np.hypot(xx/.46,yy/.21)); col = col*(1-pu[...,None])+.0015*pu[...,None]; scl = ss(.86,.95,rr); col = col*(1-scl[...,None])+np.array([.060,.040,.032])*scl[...,None]; col = col*(1-lid[...,None])+.008*lid[...,None]; cell(0,np.clip(col,.001,1),.05,0,np.zeros((q,q)))
    ve = np.clip(noise(q,q,(1.6,5),21)*.5+noise(q,q,(5,1.6),22)*.5-.8,0,1); col = np.array([.40,.42,.38])*(1+.06*f[...,None]); col = col*(1-.42*(1-ss(.25,.60,rr))[...,None]*np.array([.8,.75,.65])); sc = ss(.62,.80,rr); col = col*(1-sc[...,None])+(np.array([.33,.24,.19])*(1-ve[...,None]*.6)+np.array([.20,.02,.015])*ve[...,None]*.5)*sc[...,None]; col *= (1-.8*ss(.86,1.,rr))[...,None]; cell(1,col,.10,0,np.zeros((q,q)))
    for j in range(3): # 蔓脚類：放射の稜、口の板
        z = 30+j; rib = np.sin(an*(13+j*3)+noise(q,q,14,z)*.8); sh_ = ss(.30,.36,rr)*(1-ss(.92,1.,rr)); H = .22*sh_*(1-.55*rr)+.035*rib*sh_+.01*noise(q,q,2,z+5); pl = (1-ss(.24,.30,rr)); H += pl*(.03*np.abs(np.sin(an*2+.4))-.05); c = np.array([.36,.335,.29])*(1+.10*noise(q,q,2,z+8)[...,None]+.12*rib[...,None]*sh_[...,None])*(1-.55*(1-ss(.36,.60,rr))*ss(.28,.32,rr))[...,None]; c = c*(1-pl[...,None])+np.array([.12,.105,.095])*(1-.7*np.exp(-(np.sin(an*2+.4)/.12)**2))[...,None]*pl[...,None]; gr = ss(.4,1.6,noise(q,q,7,z+11)); c = c*(1-.4*gr[...,None])+np.array([.055,.075,.045])*.4*gr[...,None]; cell(2+j,np.clip(c,.004,1),np.clip(.80-.25*pl,0,1),0,H,np.clip(.55+.45*ss(.26,.4,rr),0,1),6)
    f1, f2, f3 = noise(q,2*q,1,50), noise(q,2*q,9,51), noise(q,2*q,(1,14),52); ru = ss(-.2,1.3,f2+.3*f1); c = np.array([.19,.185,.175])*(1+.08*f1[...,None]+.15*np.clip(f3,0,3)[...,None])*(1-ru[...,None])+np.stack([.11+.03*f1,.047+.013*f1,.021+.005*f1],2)*ru[...,None]; cell(5,np.clip(c,.005,1),np.clip(.32+.4*ru+.05*f1,.15,1),1-ru*.9,.02*f2+.008*f1*ru,1.,4,2)   # 5-6 素の鉄
    f1, f2 = noise(q,q,1.2,60), noise(q,q,(3,18),61); v = (yy+1)/2; c = np.array([.44,.385,.27])*(1+.10*f2[...,None])*(1-.72*ss(.55,1.,v)[...,None]*np.array([.75,.9,1.])); ck = np.clip(noise(q,q,(14,.8),62)-1.8,0,1); c *= (1-.7*ck[...,None]); cell(7,np.clip(c,.01,1),.28+.2*v,0,.02*f1-.1*ck,1.,3)          # 7 歯（根元は茶色い）
    c = np.array([.040,.034,.029])*(1+.35*f2[...,None]); c = c+np.array([.10,.085,.065])*ss(.5,0,v)[...,None]*.6; cell(8,np.clip(c,.004,1),.36,0,.03*f2,1.,4)                                                                                                                    # 8 爪
    tw = np.sin((xx*3+yy*1.0)*np.pi*2); c = np.array([.17,.135,.085])*(.62+.38*tw[...,None])*(1+.18*noise(q,q,(1,3),63)[...,None]); cell(9,np.clip(c,.004,1),.9,0,.10*tw+.02*noise(q,q,(.8,2.5),64),np.clip(.6+.4*tw,0,1),5)                                                      # 9 縄
    c = np.array([.30,.215,.095])*(1+.15*f1[...,None]+.2*f2[...,None]); gn_ = ss(.0,1.5,noise(q,q,10,65)); c = c*(1-.6*gn_[...,None])+np.array([.070,.135,.110])*.6*gn_[...,None]; cell(10,np.clip(c,.005,1),.36+.35*gn_,np.clip(1-gn_*.8,0,1),.02*f1,1.,3)                          # 10 緑青の真鍮
    f3 = noise(q,q,3,66); c = np.array([.055,.030,.028])*(1+.25*f3[...,None]+.1*f1[...,None]); cell(11,np.clip(c,.004,1),np.clip(.30+.1*f3,.12,1),0,.05*f3+.02*f1,1.,5)                                                                                                       # 11 口の中
    sv = lambda n, a, ql: Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/tack_{n}.webp', quality=ql, method=6)
    sv('color',srgb(C),90); sv('orm',np.stack([A,R,Mt],2),88); sv('normal',N*.5+.5,92); print('tack', [os.path.getsize(f'{OUT}/tack_{n}.webp') for n in ('color','orm','normal')])

def hair():
    """毛束 3 種と海藻の葉 2 種。上が根元。毛束の RGB は明るさ（色は頂点で付ける）"""
    S = 2; W, H = 1024*S, 1024*S; col = np.zeros((H,W,3),np.uint8); a = np.zeros((H,W),np.uint8); ci, ai = Image.fromarray(col), Image.fromarray(a); dc, da = ImageDraw.Draw(ci), ImageDraw.Draw(ai); r = rng
    def strand(x0, wd, n, clump, spread, wave, lens, lw):
        cl = r.uniform(.12,.88,clump); T = np.linspace(0,1,34)
        for i in range(n):
            u = r.uniform(.04,.96); k = cl[np.argmin(np.abs(cl-u)+r.uniform(0,.10,clump))]; L = np.clip(r.normal(*lens),.25,.985); p, q, s = r.uniform(0,6.28), r.uniform(.6,1.8), r.uniform(-1,1); t = T*L
            x = u+(k-u)*(ss(.15,1.,t)*.72)+wave*(np.sin(t*q*6.28+p)*t+.35*np.sin(t*9+p*2)*t*t)+spread*s*t**2.2*.12; x = np.clip(x,.012,.988); b = (i/n)*.55+.35+r.uniform(-.12,.12)
            for j in range(len(T)-1):
                w = lw*S*(1-.72*(j/len(T))**1.6)*r.uniform(.9,1.1); g = int(np.clip(b*(.50+.50*ss(0,.25,t[j])+.12*np.sin(t[j]*14+p)),0,1)*250); W_ = max(1,round(w)); m_ = W_//3; da.line([(x0+x[j]*wd,t[j]*H),(x0+x[j+1]*wd,t[j+1]*H+1)],fill=255,width=W_)
                for q_, gx in ((-m_-.5,45),(m_+.5,210),(0,128)): dc.line([(x0+x[j]*wd+q_,t[j]*H),(x0+x[j+1]*wd+q_,t[j+1]*H+1)],fill=(g if q_ == 0 else int(g*.72),gx,int(255*t[j])),width=max(1,m_+1))
    strand(0,256*S,560,7,.6,.032,(.74,.17),1.6); strand(256*S,256*S,190,5,1.5,.045,(.58,.24),2.2); strand(512*S,256*S,64,7,1.6,.050,(.70,.20),2.2)
    c, al = np.asarray(ci,np.float32)/255, np.asarray(ai,np.float32)/255
    c = np.stack([c[::1,::1].reshape(1024,S,1024,S,3).mean((1,3))[...,i] for i in range(3)],2); al = al.reshape(1024,S,1024,S).mean((1,3))
    c = c/np.maximum(al,.15)[...,None]*np.minimum(1,al/.15)[...,None]
    for j in range(2):
        w = 128; v = np.linspace(0,1,1024)[:,None]; x = np.linspace(-1,1,w)[None]; ph = j*2.1; ctr = .10*np.sin(v*5+ph); ruf = .10*np.sin(v*(46+j*9)+2.5*np.sin(v*7))+.06*np.sin(v*97+j); sg = np.sign(x-ctr); wd = (.62-.10*j)*np.sin(np.pi*np.clip(v*.90+.09,0,1))**.55*(1-.55*v**3)+ruf*(.6+.4*sg)*ss(.02,.12,v); d = np.abs(x-ctr); tear = noise(1024,w,(16,5),70+j); m = ss(0,.05,wd-d)*(1-ss(1.45,1.6,tear)*ss(.25,.6,v)); rib = np.exp(-(d/.05)**2); wr = np.sin(v*150+d*9+4*np.sin(v*11+ph))*ss(.08,.4,d)*.5; n = noise(1024,w,5,72+j); base = np.array([.085,.066,.020])*(1-j)+np.array([.060,.070,.024])*j; k = base[None,None]*(1+.35*wr+.22*n+.6*rib)[...,None]; k = k*(1+.9*np.exp(-((wd-d)/.07)**2))[...,None]; bl = ss(1.,2.,noise(1024,w,9,76+j)); k = k*(1-.5*bl[...,None])+np.array([.16,.135,.085])*.5*bl[...,None]; x0 = 768+j*128; c[:,x0:x0+w] = srgb(np.clip(k,.002,1)); al[:,x0:x0+w] = m
    miss = al < .02; ii = edt(miss, return_distances=False, return_indices=True); c = c[ii[0],ii[1]]        # 縁に黒がにじまないように外側へ色を広げる
    Image.fromarray((np.clip(np.dstack([c,al]),0,1)*255+.5).astype(np.uint8),'RGBA').save(f'{OUT}/quad_hair.webp',lossless=True,quality=90,method=6,exact=True); print('hair',os.path.getsize(f'{OUT}/quad_hair.webp'))

def coat():
    """被毛 100mm 角。RG=法線, B=明るさ。毛は下(+v の逆)へ流れる"""
    S = 2; q = 512; n = q*S; Hh = np.zeros((n,n),np.float32); B = np.full((n,n),.35,np.float32); r = rng; big = noise(n,n,70,80); N_ = 15000; xs, ys = r.uniform(0,n,N_), r.uniform(0,n,N_); K = 26
    for i in range(N_):
        L = r.uniform(70,150); th = .22*big[int(ys[i]),int(xs[i])]+r.normal(0,.13); cv = r.normal(0,.0022); t = np.linspace(0,1,int(L)); a = th+cv*t*L; x = xs[i]+np.cumsum(np.sin(a)); y = ys[i]+np.cumsum(np.cos(a)); z0 = i/N_*.55+r.uniform(0,.12); w = 1.55*(1-.65*t**2); b = r.uniform(.45,1.)
        for o in (-2,-1,0,1,2):
            xi = np.round(x+o).astype(int)%n; yi = np.round(y).astype(int)%n; h = (z0+.40*t)+.30*np.sqrt(np.clip(1-(o/np.maximum(w,.5)/1.05)**2,0,None))*(np.abs(o) <= w); ok = (np.abs(o) <= w)&(h > Hh[yi,xi]); Hh[yi[ok],xi[ok]] = h[ok]; B[yi[ok],xi[ok]] = (b*(.55+.45*t))[ok]
    Hh = gaussian_filter(Hh,.8,mode='wrap'); H = Hh.reshape(q,S,q,S).mean((1,3)); b = B.reshape(q,S,q,S).mean((1,3)); nn = nrm(H*.00055,.1/q,.1/q); print('coat slope',np.abs(nn[...,0]).mean()); Image.fromarray((np.clip(np.dstack([nn[...,0]*.5+.5,nn[...,1]*.5+.5,b/b.mean()*.5]),0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/quad_coat.webp',quality=90,method=6); print('coat',os.path.getsize(f'{OUT}/quad_coat.webp'))
if __name__ == '__main__':
    for f in (sys.argv[1:] or ['tack','hair','coat']): globals()[f]()
