"""8 脚長シロサギ：曲がった石の煙突の上に、親が積み続けた皿の巣。石になった雛の嘴が四つ、開いたまま。 python sagi.py [名…] → kitc/   原点＝煙突の足もと。+z＝街道の側（西南西）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT.update({'v_fun':dict(tex='salt',scale=.55,bump=.5,tint=[1.30,1.28,1.22],soil=0,note='白い糞と塩の流れ'),'v_hina':dict(tex='stone',scale=.42,bump=1.0,tint=[1.18,1.12,1.02],soil=.2,note='石になった雛'),'v_eda':dict(tex='bark',scale=.9,bump=1.1,tint=[2.3,2.2,2.05],soil=.2,note='塩と糞で白けた枝')});B.MATS.update(I.MAT)
CP=bez([(0,-1.2,0),(.10,3.,.05),(.35,7.5,.10),(-.15,12.,.05),(-.95,15.6,-.10),(-.55,19.2,-.05),(.25,22.4,.0)],120)
ctr=lambda y:A([np.interp(y,CP[:,1],CP[:,0]),y,np.interp(y,CP[:,1],CP[:,2])]);Rk=lambda y:float(np.interp(y,(-1.2,0,1.1,1.5,9,15.6,22.4),(2.35,2.25,2.10,1.72,1.52,1.36,1.24)))
f1=B.vn2(61,1.);f2=B.vn2(72,1.);N1=lambda a,b:float(f1(A([a]),A([b]))[0]);N2=lambda a,b:float(f2(A([a]),A([b]))[0])
hyou=lambda t,y:Rk(y)*(1+.030*N1(math.cos(t)*2,y*.7)+.018*N2(math.cos(t)*5+y*2,math.sin(t)*5))+(.045 if int((y+9)/.93)%4==0 else 0)-(.34*max(0,1-((y-15.4)/1.1)**2)*max(0,math.cos(t-2.9))**6)       # 折れた所は、石が抜けている
def entotsu(m):
    r=rng(301);n=26;ys=np.arange(-1.2,22.5,.46)
    grid(m,'masonry',[[(lambda c,q:(c[0]+math.cos(t)*q,y,c[2]+math.sin(t)*q))(ctr(y),hyou(t,y)) for t in np.linspace(0,2*pi,n+1)] for y in ys],np.zeros((len(ys),n+1,2)),flip=0)
    for y,h,o in((1.32,.34,.16),(8.7,.26,.12),(21.4,.40,.20)):      # 帯の石。欠けて並ぶ
        k=15;c=ctr(y);q=Rk(y)
        for i in range(k):
            if r.random()<.13: continue
            a0,a1=[(i+e)/k*2*pi for e in(.02,.98)];V=[(c[0]+math.cos(a)*R,y+s*h/2+r.normal(0,.012),c[2]+math.sin(a)*R) for a in(a0,a1) for R in(q-.1,q+o+r.uniform(-.02,.03)) for s in(-1,1)];m.hull(A(V),'v_cut' if i%3 else 'stone')
    # 焚き口：足もとの暗い口と、噛み合わせの石
    m.box((.0,.62,2.14),(.46,.62,.10),'blackstone');[m.box((s*.62,.62,2.20),(.17,.66,.16),'v_cut',ch=.03,j=.02,seed=s+4) for s in(-1,1)];m.box((.02,1.40,2.12),(.86,.17,.24),'v_cut',ch=.04,j=.02);mori(m,'v_fun',.1,-.05,2.6,.8,.22,r,(1.3,.8),n=11,k=4)
    for i in range(38):                                             # 上まで打ち込まれた鉄の足がかり。曲がり、抜けている
        y=1.9+i*.52;t=1.15+.10*math.sin(i*1.7);c=ctr(y);q=hyou(t,y)
        if i in(9,20,21,30): continue
        p=lambda a,R,dy=0:(c[0]+math.cos(a)*R,y+dy,c[2]+math.sin(a)*R);d=r.normal(0,.03);m.tube([p(t-.17,q-.05),p(t-.16,q+.17,d),p(t+.16,q+.17,-d*.5),p(t+.17,q-.05)],.022,4,'iron')
    # 曲がった所の突っ張りと、鉄の箍
    for (x,z,y,R) in((3.6,-1.2,14.2,.22),(3.0,2.2,12.8,.19)): c=ctr(y);maruta(m,(x,-.5,z),(c[0]+.9,y,c[2]+(.5 if z>0 else -.4)),R,R*.72,r,'bark',7,.35,3)
    for y in(11.4,14.5,16.4): c=ctr(y);m.tube([(c[0]+math.cos(a)*(hyou(a,y)+.04),y+.05*math.sin(a*2+y),c[2]+math.sin(a)*(hyou(a,y)+.04)) for a in np.linspace(0,2*pi,25)[:-1]],.07,5,'iron',closed=True)
    for i in range(21):                                             # 巣から流れ落ちた白い筋。太さも長さもばらばら
        t=i*2.4+r.normal(0,.2);y1=22.;L=r.uniform(3.,15.)*(1 if i%3 else 1.3);y0=max(1.6,y1-L);w=r.uniform(.05,.15);nn=max(6,int((y1-y0)/.7));P=[]
        for k in range(nn+1):
            y=y1-(y1-y0)*k/nn;c=ctr(y);tt=t+.10*N1(y*.4,i);q=hyou(tt,y);ww=w*(1.15-.9*(k/nn)**2)*(1+.35*N2(y,i));P.append([(c[0]+math.cos(tt+e*ww/q*1.)*(q+(.045 if e==0 else -.03)),y,c[2]+math.sin(tt+e*ww/q)*(q+(.045 if e==0 else -.03))) for e in(-1,0,1)])
        P=A(P);nv=np.cross(P[1,0]-P[0,0],P[0,1]-P[0,0]);grid(m,'v_fun',P,np.zeros((nn+1,3,2)),flip=int(nv@A([math.cos(t),0,math.sin(t)])<0))
    for i in range(12): a=r.uniform(0,2*pi);q=r.uniform(2.4,4.8);mori(m,'v_fun',math.cos(a)*q,-.06,math.sin(a)*q,r.uniform(.4,1.2),r.uniform(.06,.2),r,(1.3,.9),n=11,k=3,rough=.2)
    for i in range(16): a=r.uniform(0,2*pi);q=r.uniform(2.6,6.5);p=A([math.cos(a)*q,.02,math.sin(a)*q]);d=r.uniform(0,6.3);L=r.uniform(.8,2.6);m.tube([p+A([math.cos(d)*L*s,.05+.05*r.random(),math.sin(d)*L*s]) for s in(-.5,.1,.5)],[.05,.045,.03],5,'v_eda',rough=.12,seed=i)
    return m,dict(aod=1.6,rays=26)
# ---- 巣
C0=A([.25,0,0]);YB=21.3;SR=[(1.5,21.3),(3.6,21.9),(5.8,23.0),(7.6,24.5),(8.7,26.0),(9.0,26.7)];ro=lambda y:float(np.interp(y,[p[1] for p in SR],[p[0] for p in SR]));NR=lambda t:1+.07*math.sin(2*t+.6)+.05*math.sin(3*t)+.05*N1(math.cos(t)*2,math.sin(t)*2)
def su(m):
    r=rng(302);n=40
    out=[(1.2,21.25)]+[(a-.35,b) for a,b in SR]+[(8.2,26.75),(7.2,26.1),(5.6,25.35),(3.2,24.9),(.2,24.8)];P=[[(C0[0]+math.cos(t)*R*NR(t)*(1+.03*N2(t*6,y)),y+.22*N1(t*4,R),math.sin(t)*R*NR(t)*(1+.03*N2(t*6,y))) for t in np.linspace(0,2*pi,n+1)] for R,y in out]
    for w in P: w[-1]=w[0]
    grid(m,'thatch',P,np.zeros((len(P),n+1,2)),flip=0)
    def eda(p,d,L,R,mt,k=4):
        d=A(d,float);d/=np.linalg.norm(d);b=np.cross(d,[.3,1,.2]);b/=np.linalg.norm(b);c=r.normal(0,.05)*L;p=A(p,float);m.tube([p-d*L*.5,p-d*L*.12+b*c,p+d*L*.22+b*c*.8,p+d*L*.5+A([0,-.03*L,0])],[R,R*.95,R*.8,R*.45],k,mt,rough=.10,seed=int(r.integers(9999)))
        if L>3.4 and r.random()<.55: q=p+d*L*r.uniform(.05,.3);e=d*.7+r.normal(0,.6,3);e/=np.linalg.norm(e);m.tube([q,q+e*L*.16,q+e*L*.30+A([0,.05,0])],[R*.55,R*.4,R*.15],4,mt,rough=.1)
    MT=['v_eda','v_eda','v_eda','bark','timber_grey']
    for i in range(330):                                            # 外の編み：皿の面に沿って斜めに差す。下ほど太い古い枝、上ほど新しい
        u=r.random()**.8;y=21.5+5.1*u;t=r.uniform(0,2*pi);R=ro(y)*NR(t)+r.uniform(-.25,.30);p=(C0[0]+math.cos(t)*R,y,math.sin(t)*R);sl=r.normal(0,.35);tn=A([-math.sin(t),0,math.cos(t)]);up=A([math.cos(t)*.75,.62,math.sin(t)*.75]);eda(p,tn*math.cos(sl)+up*math.sin(sl)*(1.1),r.uniform(2.2,6.2)*(1.15-.35*u),r.uniform(.055,.15)*(1.25-.45*u),MT[int(r.integers(5))])
    for i in range(120):                                            # 縁：外へ跳ね出す枝
        t=i/120*2*pi+r.normal(0,.05);R=8.6*NR(t);y=26.2+r.uniform(-.3,.65);tn=A([-math.sin(t),0,math.cos(t)]);o=A([math.cos(t),0,math.sin(t)]);s=r.normal(0,.9);d=tn*math.cos(s)+o*abs(math.sin(s))+A([0,r.normal(.02,.16),0]);eda((C0[0]+math.cos(t)*R,y,math.sin(t)*R),d,r.uniform(2.6,5.6),r.uniform(.05,.12),MT[int(r.integers(5))])
    for i in range(150):                                             # 内側の敷き
        t=r.uniform(0,2*pi);q=7.4*math.sqrt(r.random());y=np.interp(q,(0,3.2,5.6,7.2),(24.86,24.95,25.4,26.1));eda((C0[0]+math.cos(t)*q,y+.10,math.sin(t)*q),(r.normal(),r.normal(0,.05),r.normal()),r.uniform(1.4,3.6),r.uniform(.04,.08),MT[int(r.integers(5))])
    # 拾って来た物：櫂、梯子、桟橋の板、骨、編み込まれた小舟
    for t,y,s in((.5,25.4,.2),(2.4,24.2,-.3),(3.7,25.9,.5),(5.2,23.6,.15)):
        R=ro(y)*NR(t)+.35;p=A([C0[0]+math.cos(t)*R,y,math.sin(t)*R]);d=A([-math.sin(t),s,math.cos(t)]);d/=np.linalg.norm(d);m.tube([p-d*1.9,p+d*1.2],[.045,.05],6,'timber',rough=.05);m.beam(p+d*1.15,p+d*2.1,.22,.045,'timber',j=.01)
    t=4.45;y=24.6;R=ro(y)*NR(t)+.30;p=A([C0[0]+math.cos(t)*R,y,math.sin(t)*R]);d=A([-math.sin(t),.32,math.cos(t)]);d/=np.linalg.norm(d);o=np.cross(d,[math.cos(t),0,math.sin(t)]);[m.tube([p-d*2.1+o*s*.24,p+d*2.1+o*s*.22],[.05,.045],5,'timber_grey') for s in(-1,1)];[m.tube([p+d*q-o*.3,p+d*q+o*.3],.028,4,'timber_grey') for q in np.arange(-1.9,2.,.42) if abs(q-.2)>.2]
    t=1.25;y=24.9;R=ro(y)*NR(t)+.15;m.push(Tr(C0[0]+math.cos(t)*R,y,math.sin(t)*R),Ry(-t+pi/2+.0),Rz(.30),Rx(-1.05))      # 小舟：底を外へ向けて編み込まれている
    pr=[[(x,-.62*(1-(abs(x)/2.3)**2.6)*math.cos(a)**.6 if abs(a)<pi/2-.01 else 0,.72*(1-(abs(x)/2.3)**2.2)**.6*math.sin(a)) for a in np.linspace(-pi/2+.02,pi/2-.02,9)] for x in np.linspace(-2.25,2.25,13)];grid(m,'timber_grey',pr,np.zeros((13,9,2)),flip=0);grid(m,'timber_grey',pr,np.zeros((13,9,2)),flip=1);[m.tube([(x,-.03,.72*s*(1-(abs(x)/2.3)**2.2)**.6) for x in np.linspace(-2.2,2.2,9)],.045,5,'timber') for s in(-1,1)];m.tube([(x,-.66*(1-(abs(x)/2.35)**2.6),0) for x in np.linspace(-2.3,2.3,9)],.06,5,'timber');m.S.pop()
    for i in range(9): t=i*.7+.2;y=r.uniform(22.6,25.6);R=ro(y)*NR(t)+.1;p=A([C0[0]+math.cos(t)*R,y,math.sin(t)*R]);l=r.uniform(1.2,3.6);nawa(m,p,p+A([r.normal(0,.2),-l,r.normal(0,.2)]),.0,.03,6,seed=i);(i%3==0) and nuno(m,p+A([0,-.3,-.3]),p+A([.1,-.35,.4]),l*.7,r,'linen' if i%2 else 'burlap',5,8,.2)
    for i in range(110): t=r.uniform(0,2*pi);y=r.uniform(22.6,26.6);R=ro(y)*NR(t);tsurara(m,(C0[0]+math.cos(t)*R,y-.1,math.sin(t)*R),r.uniform(.3,1.9),r.uniform(.05,.12),r,'v_fun',5)
    for i in range(80): t=r.uniform(0,2*pi);q=r.uniform(6.6,8.5)*NR(t);y=float(np.interp(q,(6.6,7.2,8.2,8.7),(25.8,26.1,26.75,26.7)));mori(m,'v_fun',C0[0]+math.cos(t)*q,y+.04,math.sin(t)*q,r.uniform(.18,.5),r.uniform(.05,.13),r,(1.2,.9),n=8,k=3,rough=.3)
    # 魚：石の嘴の前に、今朝の魚が一尾ずつ
    for t,q in((.62,3.6),(2.10,3.3),(3.75,3.5),(5.25,3.4)):
        c=A([C0[0]+math.cos(t)*q,25.20,math.sin(t)*q]);m.push(Tr(*c),Ry(-t+.6));m.tube([(-.42,.0,0),(-.28,.02,0),(0,.05,0),(.26,.03,0),(.40,.02,0)],[.03,.10,.13,.07,.03],7,'fish',flat=.55,up=(0,1,0));m.add(A([(.38,.02,0),(.60,.12,.02),(.60,-.03,.02)]),[(0,1,2),(0,2,1)],'fish');m.S.pop()
    return m,dict(aod=1.6,rays=22)
# ---- 雛：石の頭と、開いた嘴
def hina(m):
    r=rng(303)
    for k,(t,q,S,op,lean) in enumerate(((.62,6.0,1.10,.80,.34),(2.10,5.2,.86,.62,.12),(3.75,6.2,1.28,.92,.42),(5.25,5.7,1.0,.70,.26))):
        def f(p,k=k,op=op):
            x,y,z=p;ax=abs(x);w=noise([c+k*7 for c in p],1.6)
            d=cap(p,(0,.42,-.08),(0,1.05,.0),.66,.52);d=smin(d,ell(p,(0,1.62,.02),(.66,.62,.72)),.25)                            # 首と頭
            co,so=math.cos(op),math.sin(op)
            for s,L,T,yy in((1,2.35,.34,1.86),(-1,2.05,.27,1.44)):      # 上と下の嘴：先の細い楔。上下に割れる
                a=1.02+s*op*.5;ey,ez=math.sin(a),math.cos(a);u=(y-yy)*ey+(z-.35)*ez;v=(-(y-yy)*ez+(z-.35)*ey)*-1.;t_=np.clip(u/L,0,1);ww=.52*(1-t_)**.85+.03;hh=T*(1-t_)**.8+.025
                bk=np.maximum(np.maximum((ax/ww+np.abs(v)/hh-1)*np.minimum(ww,hh)*.75,-u-.1),u-L);d=smin(d,bk,.10)
            d=np.maximum(d,-ell(p,(0,1.72,.78),(.30,.26,.62)));d=np.maximum(d,-(np.sqrt((ax-.60)**2+(y-1.78)**2+(z-.18)**2)-.16))
            if k==1: d=np.maximum(d,-(np.maximum(1.2-y+0*x,0*x)*0+np.maximum(y*.6+z*.8-2.9,-9)*-1)) if 0 else d
            return d+.05*w+.02*noise(p,6)
        m.push(Tr(C0[0]+math.cos(t)*q,24.7,math.sin(t)*q),Ry(pi/2-t),Rx(lean-.20),Sc(S*1.95));m.sdf(f,(-1.3,-1.5,-1.3),(1.3,4.6,2.6),.062,2000,'v_hina')
        for i in range(5): a=r.uniform(0,6.3);mori(m,'v_fun',math.cos(a)*.4,2.05+r.uniform(-.1,.05),math.sin(a)*.35,r.uniform(.15,.3),.08,r,n=8,k=3)
        for i in range(8): a=r.uniform(0,6.3);tsurara(m,(math.cos(a)*.55,r.uniform(.6,1.3),math.sin(a)*.55),r.uniform(.2,.6),.05,r,'v_fun',5)
        m.S.pop()
    return m,dict(aod=1.5,rays=28)
_r=lambda v:round(float(v),3)
COL={'shio_sagi_entotsu':[],'shio_sagi_su':[],'shio_sagi_hina':[]};PLT={k:[] for k in COL}
for y in np.arange(-1.2,21,2.2): c=ctr(y+1.1);COL['shio_sagi_entotsu'].append(dict(x=_r(c[0]),z=_r(c[2]),r=_r(Rk(y+1.1)+.03),h=_r(y+2.2),b=_r(y)))
for z in np.arange(-7.5,8,1.5):
    w=math.sqrt(max(0,8.0**2-z*z));COL['shio_sagi_su'].append(dict(x=.25,z=_r(z),w=_r(w*.93),l=.76,h=24.75,b=23.2));PLT['shio_sagi_su'].append(dict(x=.25,z=_r(z),a=0,w=_r(w),l=.76,y0=_r(np.interp(abs(z),(0,3.2,5.6,7.2),(24.95,25.0,25.45,26.1))),y1=_r(np.interp(abs(z),(0,3.2,5.6,7.2),(24.95,25.0,25.45,26.1)))))
for t,q,S in((.62,6.0,1.10),(2.10,5.2,.86),(3.75,6.2,1.28),(5.25,5.7,1.0)): COL['shio_sagi_hina'].append(dict(x=_r(.25+math.cos(t)*q),z=_r(math.sin(t)*q),r=_r(1.15*S),h=_r(25+3.9*S),b=24.5))
F=dict(shio_sagi_entotsu=('曲がった石の煙突。巣の重みで折れかけ、鉄の箍と突っ張りで立っている',entotsu),shio_sagi_su=('脚長の巣。枝と、海で拾った櫂や梯子や小舟を編んだ、幅18mの皿',su),shio_sagi_hina=('石になった四羽の雛。嘴は開いたまま',hina))
for n,(d,f) in F.items(): I.PART[n]=dict(f=f,size=(1,1,1),desc=d,col=COL[n],plat=PLT[n])
if __name__=='__main__': I.meta();[I.bake(n) for n in ARG0 or I.PART]
