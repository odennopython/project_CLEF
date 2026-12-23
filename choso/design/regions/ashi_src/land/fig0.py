import numpy as np,json; from land import *; from view import shade; from PIL import Image,ImageDraw,ImageFont
q=np.load('land.npz'); N,H=q['N'].astype(float),q['H'].astype(float); FP='/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf'; F=lambda s:ImageFont.truetype(FP,s)
OUT='/home/user/project_CLEF/choso/docs/regions/ashi_block1/'; import os; os.makedirs(OUT,exist_ok=True)
hs=lambda G,a,b:mc(G,[(np.atleast_1d(b)-Z0)/D,(np.atleast_1d(a)-X0)/D],order=1,mode='nearest')
class Sheet:
    def __init__(q,title,sub,box=(X0,Z0,X1,Z1),k=6,G=None,side=560,water=None,pale=0.,cont=1.):
        q.tt=(title,sub); q.b=box; q.k=k; W=int((box[2]-box[0])*k); Hh=int((box[3]-box[1])*k); q.W,q.Hh=W,Hh; q.oy=96
        q.im=Image.new('RGB',(W+side,Hh+q.oy+20),(250,248,242)); q.d=ImageDraw.Draw(q.im)
        if G is not None:
            X,Z=np.meshgrid(box[0]+(np.arange(W)+.5)/k,box[1]+(np.arange(Hh)+.5)/k); g=hs(G,X.ravel(),Z.ravel()).reshape(X.shape); C=shade_(G,X,Z,g,k).astype(float)
            if water is not None: w=np.clip((water-g)/2.2,0,1)[...,None]; C=np.where(g[...,None]<water,(np.array([150,196,214])*(1-w)+np.array([52,104,140])*w)*.85+C*.15,C)
            C=C*(1-pale)+250*pale
            if cont:
                for st,al in((cont,.30),(10.,.5)):
                    f=np.floor((np.minimum(g,12) if st<9 else g)/st+.001); e=(f!=np.roll(f,1,0))|(f!=np.roll(f,1,1)); e[0]=e[:,0]=0; C[e]*=1-al
            q.im.paste(Image.fromarray(np.clip(C,0,255).astype('u1')),(0,q.oy))
        q.d.text((16,12),title,font=F(38),fill=(30,28,24)); q.d.text((18,60),sub,font=F(21),fill=(90,84,74)); q.ly=q.oy+6
        # 方位と物差し
        x,y=W-60,q.oy+22; q.d.polygon([(x,y),(x-10,y+30),(x+10,y+30)],fill=(30,28,24)); q.txt(x,y+44,'北',22,px=1)
        L=20 if k<8 else 10; q.d.rectangle([W-40-L*k,q.oy+Hh-26,W-40,q.oy+Hh-18],fill=(30,28,24)); q.txt(W-40-L*k/2,q.oy+Hh-42,f'{L}m',20,px=1)
    def T(q,x,z): return ((x-q.b[0])*q.k,(z-q.b[1])*q.k+q.oy)
    def line(q,P,c,w=3,dash=0,arrow=0):
        P=[q.T(*p[:2]) for p in P]
        if dash:
            c_=np.r_[0,np.cumsum([np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(P,P[1:])])]; A=np.array(P)
            for u in np.arange(0,c_[-1],dash*2): v=np.linspace(u,min(u+dash,c_[-1]),4); q.d.line([(np.interp(t,c_,A[:,0]),np.interp(t,c_,A[:,1])) for t in v],fill=c,width=w)
        else: q.d.line(P,fill=c,width=w,joint='curve')
        if arrow: a,b=np.array(P[-2 if len(P)<4 else -3]),np.array(P[-1]); u=(b-a)/(np.hypot(*(b-a))+1e-6); m=np.array([-u[1],u[0]]); e=b; q.d.polygon([tuple(e+u*arrow*.6),tuple(e-u*arrow+m*arrow*.7),tuple(e-u*arrow-m*arrow*.7)],fill=c)
    def poly(q,P,fill=None,out=(40,30,20),w=2): P=[q.T(*p) for p in P]; q.d.polygon(P,fill=fill); q.d.line(P+[P[0]],fill=out,width=w)
    def txt(q,x,z,t,s=20,c=(25,22,18),px=0,bg=(255,253,246),an='mm'):
        p=(x,z) if px else q.T(x,z); f=F(s); b=q.d.multiline_textbbox(p,t,font=f,anchor=an if '\n' not in t else 'ma',align='center',spacing=2)
        if bg: q.d.rectangle([b[0]-4,b[1]-2,b[2]+4,b[3]+2],fill=bg)
        q.d.multiline_text(p,t,font=f,fill=c,anchor=an if '\n' not in t else 'ma',align='center',spacing=2)
    def num(q,x,z,t,c=(170,40,30),r=15): p=q.T(x,z); q.d.ellipse([p[0]-r,p[1]-r,p[0]+r,p[1]+r],fill=c,outline=(255,255,255),width=2); q.d.text(p,str(t),font=F(int(r*1.25)),fill=(255,255,255),anchor='mm')
    def leg(q,t,s=20,c=(40,36,30),sw=None,num=None):
        x=q.W+18
        if num is not None: q.d.ellipse([x,q.ly,x+28,q.ly+28],fill=(170,40,30)); q.d.text((x+14,q.ly+14),str(num),font=F(18),fill=(255,255,255),anchor='mm'); x+=38
        if sw: q.d.line([(x,q.ly+13),(x+34,q.ly+13)],fill=sw[0],width=sw[1]); x+=44
        cur='';w=q.im.width-x-14
        for ch in t:
            if ch=='\n' or q.d.textlength(cur+ch,font=F(s))>w: q.d.text((x,q.ly),cur,font=F(s),fill=c); q.ly+=int(s*1.35); cur='' if ch=='\n' else ch
            else: cur+=ch
        q.d.text((x,q.ly),cur,font=F(s),fill=c); q.ly+=int(s*1.35)+7
    def clip(q):
        q.d.rectangle([q.W,0,q.im.width,q.im.height],fill=(250,248,242)); q.d.rectangle([0,0,q.im.width,q.oy-1],fill=(250,248,242)); q.d.rectangle([0,q.oy+q.Hh,q.im.width,q.im.height],fill=(250,248,242)); q.d.text((16,12),q.tt[0],font=F(38),fill=(30,28,24)); q.d.text((18,60),q.tt[1],font=F(21),fill=(90,84,74))
    def save(q,n): q.im.save(OUT+n,quality=88); print(n,q.im.size)
def shade_(G,X,Z,g,k):
    e=.5; gx=(hs(G,(X+e).ravel(),Z.ravel())-hs(G,(X-e).ravel(),Z.ravel())).reshape(X.shape)/(2*e); gz=(hs(G,X.ravel(),(Z+e).ravel())-hs(G,X.ravel(),(Z-e).ravel())).reshape(X.shape)/(2*e); s=np.clip(.78-.8*np.tanh(gx/2)-.8*np.tanh(gz/2),.35,1.25); C=np.zeros(X.shape+(3,))
    for a,b,c0,c1 in[(-9,-.55,(96,132,146),(124,142,140)),(-.55,1.2,(146,142,122),(162,156,130)),(1.2,2.75,(150,166,118),(170,180,124)),(2.75,4.6,(206,194,142),(222,208,164)),(4.6,14,(206,190,166),(226,214,196)),(14,95,(212,202,188),(250,247,242))]:
        m=(g>=a)&(g<b); t=np.clip((g-max(a,-2.5))/(min(b,75)-max(a,-2.5)),0,1)[...,None]; C[m]=(np.array(c0)*(1-t)+np.array(c1)*t)[m]
    return C*s[...,None]
def rect(b,g=0): (a0,a1),(o0,o1)=b['s'],b['o']; n_=5; return [P(a0+(a1-a0)*t/n_,o0) for t in range(n_+1)]+[P(a1-(a1-a0)*t/n_,o1) for t in range(n_+1)]
AL=[(-1558,1118),P(70,44),P(70,-122)]; AM=[P(45,60),P(45,-60)]; BB=[(-1470,960.5),(-1457.7,1259.5)]
def seclines(S):
    for Q,n_ in((AL,'A'),(BB,'B')):
        S.line(Q,(150,30,30),3,dash=14); a,b=Q[0],Q[-1]
        for p,t in((a,n_),(b,n_+"'")): S.txt(min(max(p[0],X0+4),X1-5),min(max(p[1],Z0+4),Z1-5),t,28,(150,30,30))
# ---------------- 図1 土地
