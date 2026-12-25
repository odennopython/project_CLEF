"""5 沈み三堂：二つ目の堂の抜けた屋根から立つ、六段の継ぎ塔。沈むたびに、息の口を水の上へ継ぎ足した。一段ごとに造った人の代と材が違い、傾く向きも違う。 python dou.py → kitc/   原点＝堂の床の下（y=0 が堂の部品の足もと）"""
import os,sys,json,math;H=os.path.dirname(os.path.abspath(__file__));ARG0=sys.argv[1:];sys.argv=['x'];sys.path[:0]=[H,H+'/../shiomon/kit']
import ibara as I;from ibara import *
from dougu import *
I.PART.clear();I.HERE=H;I.MAT.clear();I.MAT.update({'v_shio_kabe':dict(tex='salt',scale=.24,bump=.9,tint=[1.08,1.06,1.02],soil=0,note='壁と縄に噴いた塩'),'v_kawa':dict(tex='bark',scale=1.1,bump=.8,tint=[.62,.50,.38],soil=0,note='継ぎ当ての革')});B.MATS.update(I.MAT)
# 段：下の幅、上の幅、高さ、傾き（x の向き, z の向き、度）、軒の出、材
DAN=[(5.7,5.3,4.1,(4.5,-2.),.95,'ishi'),(4.7,4.3,4.0,(-10.,3.),.90,'hashira'),(4.2,3.7,3.5,(9.,-6.),.85,'ita'),(3.1,2.8,3.9,(-12.5,2.),.70,'yoshi'),(2.45,2.1,2.9,(11.,7.),.60,'fune'),(1.25,1.05,3.3,(-5.,-7.),.0,'kuda')]
Y0=9.3;FR=[];o=A([0.,Y0,0.])
for w0,w1,h,(tx,tz),e,_ in DAN:
    T=Tr(*o)@Rz(math.radians(-tx))@Rx(math.radians(tz));FR.append(T);o=(T@A([.12*np.sign(tx)*w1*.2,h,0,1.]))[:3]
def dan(m,k,r):
    w0,w1,h,_,e,mt=DAN[k];m.push(FR[k]);W=lambda y:(w0+(w1-w0)*y/h)/2
    for s in(-1,1):                                                              # 土台と桁の井桁。隅で組んで、端が飛び出す
        for y,R in((.08,.17),(h-.62,.13)): q=W(y);x=r.uniform(.12,.40);m.beam((-q-x,y,s*q),(q+x*.7,y+r.normal(0,.02),s*q),R*1.7,R*1.9,'timber',j=.012,ch=.012);m.beam((s*q,y+.05,-q-x*.8),(s*q,y+.05,q+x),R*1.7,R*1.8,'timber_grey',j=.012,ch=.012)
    for sx in(-1,1):
        for sz in(-1,1): m.beam((sx*W(0),0,sz*W(0)),(sx*W(h-.5),h-.45,sz*W(h-.5)),.24,.24,'timber' if r.random()<.5 else 'timber_grey',j=.01,ch=.015)
    if mt=='ishi':                                                               # 一段目：堂の石と、落ちた屋根の梁。上半分は板の鎧戸
        for a in range(4):
            m.push(Ry(a*pi/2));q=W(.2)
            y=.22
            while y<1.55:
                hh=r.uniform(.30,.44);x=-q+.12
                while x<q-.1: l=min(r.uniform(.45,.95),q-.05-x);m.box((x+l/2,y+hh/2,q-.05+r.normal(0,.015)),(l/2-.010,hh/2-.008,.16),'v_cut' if r.random()<.5 else 'stone',rx=r.normal(0,.01),j=.012);x+=l
                y+=hh
            for x in np.linspace(-q+.45,q-.45,5): m.beam((x,1.5,q-.06),(x*.97,h-.55,W(h-.5)-.04),.13,.13,'timber_grey',j=.01)
            for i in range(9):
                if (a,i) in((0,3),(0,4),(2,7),(3,1)): continue
                y=1.72+i*.205;qq=W(y)-.02;ita(m,(-qq+.1,y,qq+.02),(qq-.1,y+r.normal(0,.02),qq+.02),.19,r,'timber_grey' if r.random()<.7 else 'timber',.035)
            m.S.pop()
    elif mt=='hashira':                                                          # 二段目：堂の細い石柱を抜いて来て立てた、吹き抜け
        for a in range(4):
            m.push(Ry(a*pi/2));q=W(1)-.05
            for i,x in enumerate(np.linspace(-q+.28,q-.28,5)):
                if (a,i)==(1,2): m.beam((x,.2,q),(x+.1,h-.6,q-.05),.15,.15,'timber_grey',j=.02);continue
                x+=r.normal(0,.03);m.push(Tr(x,.16,q-.05),Rz(r.normal(0,.02)));m.lathe([(.20,0),(.20,.16),(.13,.24),(.125,h-1.35),(.14,h-1.22),(.21,h-1.05),(.21,h-.88)],8,'v_cut' if i%2 else 'stone',wob=.02,seed=a*5+i);m.S.pop()
            m.beam((-q,.95,q-.02),(q,.98,q-.02),.09,.10,'timber',j=.01)
            m.S.pop()
        nuno(m,(-W(2)+.2,h-.75,W(2)+.02),(W(2)-1.6,h-.78,W(2)+.02),2.2,r,'linen',9,10,.2);nuno(m,(W(2)+.02,h-.75,-.6),(W(2)+.02,h-.78,1.5),1.5,r,'burlap',7,8,.2)
    elif mt in('ita','fune'):                                                    # 三段目：縦の板。五段目：舟の板を横に張り、樽の輪で締めた
        for a in range(4):
            m.push(Ry(a*pi/2))
            if mt=='ita':
                n=13
                for i in range(n):
                    if (a,i) in((0,9),(3,4),(3,5)): continue
                    f0=-1+2*(i+.5)/n;f=f0;t=r.uniform(-.12,.10);ita(m,(f*W(0),.12+r.uniform(0,.06),W(0)+.05),(f*W(h-.6),h-.55+t*.3,W(h-.6)+.05),2*W(1)/n*1.05,r,'timber_grey' if r.random()<.6 else 'timber',.04)
                if a in(0,2): m.box((.2,h*.52,W(1.6)+.09),(.36,.44,.03),'blackstone');[m.beam((.2-.5,h*.52+y,W(1.6)+.13),(.2+.5,h*.52+y+.02,W(1.6)+.13),.10,.06,'timber',j=.01) for y in(-.48,.48)];[m.beam((.2+s*.42,h*.52-.5,W(1.6)+.13),(.2+s*.42,h*.52+.5,W(1.6)+.13),.09,.06,'timber',j=.01) for s in(-1,1)]
            else:
                for i in range(9): y=.18+i*.245;q=W(y)+.05+.05*math.sin(i*1.7);(a,i)!=(2,5) and ita(m,(-q,y,q),(q,y+r.normal(0,.03),q),.25,r,'timber_tar' if (i+a)%4==0 else 'timber_grey' if i%2 else 'timber',.045)
            m.S.pop()
        if mt=='fune':
            for y in(.6,1.7): q=W(y)+.13;m.tube([(math.copysign(abs(math.cos(t))**.35,math.cos(t))*q,y+.03*math.sin(3*t),math.copysign(abs(math.sin(t))**.35,math.sin(t))*q) for t in np.linspace(0,2*pi,29)[:-1]],.035,4,'iron',closed=True)
    elif mt=='yoshi':                                                            # 四段目：葦の束を並べて縄で押さえた壁
        for a in range(4):
            m.push(Ry(a*pi/2));n=9
            for i in range(n):
                f=-1+2*(i+.5)/n;q0=W(0)+.04;q1=W(h-.6)+.04;l=r.uniform(-.05,.12)
                if (a,i)==(1,6): continue
                m.tube([(f*q0,.05-l,q0+.02),(f*W(1.6)+r.normal(0,.02),1.6,W(1.6)+.09),(f*q1,h-.62,q1+.02)],[W(1)/n*1.02,W(1)/n*1.13,W(1)/n*.98],6,'thatch' if i%3 else 'thatch_sea',rough=.13,seed=a*9+i)
            for y in(.55,1.45,2.4): q=W(y)+.23;nawa(m,(-q-.05,y,q-.03),(q+.05,y+r.normal(0,.05),q-.03),-.01,.035,7,seed=a);nawa(m,(-q,y+.10,q-.03),(q,y+.09,q-.03),.02,.03,7,seed=a+9)
            m.S.pop()
    else:                                                                        # 六段目：革と鉄で継いだ管と、開いた口
        pr=[(.60,-.1),(.56,.5),(.50,1.2),(.47,1.9),(.50,2.45),(.66,2.9),(1.02,3.35),(1.10,3.38),(1.05,3.30),(.62,2.8),(.42,2.3),(.40,1.2)];m.push(Tr(0,0,0));m.lathe(pr,16,'v_kawa',wob=.03,seed=5)
        for y,R in((.12,.60),(.86,.535),(1.55,.49),(2.2,.49),(2.86,.67)): m.tube([(math.cos(a)*R,y+.02*math.sin(a*3),math.sin(a)*R) for a in np.linspace(0,2*pi,17)[:-1]],.038,5,'iron',closed=True)
        for i in range(7): a=i*.9+.2;y=.3+i*.31;R=.55-.03*y;p=A([math.cos(a)*R,y,math.sin(a)*R]);m.push(Tr(*(p*A([1.04,1,1.04]))),Ry(pi/2-a),Rz(r.normal(0,.2)));m.box((0,0,0),(.17,.13,.018),'v_kawa',j=.015);m.S.pop()
        for i in range(4): a=i*pi/2+.5;m.tube([(math.cos(a)*1.0,-.05,math.sin(a)*1.0),(math.cos(a)*.62,1.5,math.sin(a)*.62),(math.cos(a)*.75,2.95,math.sin(a)*.75)],[.055,.05,.04],5,'timber_grey',rough=.1)
        for i in range(14): a=r.uniform(0,6.3);tsurara(m,(math.cos(a)*1.02,3.30,math.sin(a)*1.02),r.uniform(.2,.9),.05,r,'v_shio_kabe',5)
        m.S.pop()
    if e>0:                                                                      # 軒：四方へ流れる屋根。段ごとに葺き方が違う
        yb=h-.62;yt=h+.06;qi=W(h)*.80;qo=W(h)+e
        for a in range(4):
            m.push(Ry(a*pi/2));nr={'ishi':4,'hashira':3,'ita':4,'yoshi':1,'fune':3}[mt]
            for j in range(nr):
                t0=j/nr;t1=(j+1.35)/nr;q0=qo+(qi-qo)*t0;q1=qo+(qi-qo)*min(1.05,t1);z0=yb+(yt-yb)*t0+.05*(j%2);z1=yb+(yt-yb)*min(1.05,t1)+.02
                if mt=='yoshi':
                    for i in range(15): f=-1+2*(i+.5)/15;m.tube([(f*q0*1.02,z0-.05-r.uniform(0,.13),q0+r.uniform(0,.12)),(f*(q0+q1)/2,(z0+z1)/2+.09,(q0+q1)/2),(f*q1,z1+.05,q1)],[.12,.14,.10],5,'thatch',rough=.2,seed=i+a*20)
                    continue
                n=max(5,int(2*q0/(.42 if mt!='hashira' else .30)))
                for i in range(n):
                    if r.random()<.055: continue
                    f=-1+2*(i+.5)/n;m.beam((f*q0,z0+r.normal(0,.012),q0+r.normal(0,.03)),(f*q1,z1+r.normal(0,.008),q1),2*q0/n*.95,.035,('slate' if mt=='ishi' else 'timber_grey' if mt!='fune' else ('timber_tar','timber','timber_grey')[i%3]),roll=r.normal(0,.05),j=.012)
            m.beam((qo*1.02,yb+.02,qo*1.02),(qi,yt+.12,qi),.16,.12,'timber',j=.015);m.S.pop()
        for i in range(16): a=int(r.integers(4));m.push(Ry(a*pi/2));tsurara(m,(r.uniform(-qo,qo),yb-.05,qo-.02),r.uniform(.2,1.1),.055,r,'v_shio_kabe',5);m.S.pop()
        for i in range(4): a=int(r.integers(4));m.push(Ry(a*pi/2));q=(qo+qi)/2;mori(m,'v_shio_kabe',r.uniform(-q,q)*.8,(yb+yt)/2+.02,q,r.uniform(.25,.6),.12,r,(1.4,.8),n=10,k=3,rough=.25);m.S.pop()
    m.S.pop()
def ue(m):
    r=rng(502);[dan(m,k,r) for k in(3,4,5)];return m,dict(aod=1.4,rays=20)
def tou(m):
    r=rng(501)
    # 堂の床から立つ四本の脚と、息の筒。脚は太さも向きも違い、石を噛ませてある
    P0=(FR[0]@A([0,0,0,1.]))[:3];FT=[(-2.7,-2.3),(2.5,-2.7),(2.8,2.4),(-2.4,2.8)]
    for i,(x,z) in enumerate(FT): t=(FR[0]@A([(-1 if x<0 else 1)*2.5,.1,(-1 if z<0 else 1)*2.5,1.]))[:3];maruta(m,(x*1.12,.35,z*1.12),t,(.40,.33,.36,.44)[i],(.31,.27,.30,.33)[i],r,'bark' if i%2 else 'timber_grey',9,.22,3);[m.rubble((x*1.12+r.normal(0,.45),.66,z*1.12+r.normal(0,.45)),r.uniform(.2,.42),12,'v_cut' if k%2 else 'stone',seed=i*7+k) for k in range(5)]
    for i,j,y0,y1 in((0,1,3.4,6.8),(1,2,6.2,3.1),(2,3,2.9,6.6),(3,0,6.4,3.2),(0,1,7.8,8.),(2,3,8.,7.7)):
        a=A([FT[i][0]*1.05,y0,FT[i][1]*1.05]);b=A([FT[j][0]*1.05,y1,FT[j][1]*1.05]);d=(b-a)*.06;maruta(m,a-d,b+d,.15,.12,r,'timber_grey',7,.08,1);[shime(m,p,(0,1,.02),r,.045,'thatch',4,.09,.85) for p in(a,b)]
    for a in range(4):                                                           # 息の筒：床の祭壇から塔の中へ。板は所々抜けて、中が見える
        m.push(Ry(a*pi/2))
        for i in range(4):
            for y0,y1 in((.9,4.2),(4.0,7.2),(7.0,Y0+.3)):
                if (a,i,y0) in((0,1,.9),(0,2,.9),(0,1,4.0),(2,3,7.0),(1,0,4.0)): continue
                f=-.75+.5*i;ita(m,(f*.86,y0,.84+r.normal(0,.01)),(f*.86,y1+r.uniform(-.1,.1),.84),.42,r,'timber_grey' if r.random()<.6 else 'timber',.04)
        for y in(1.3,3.6,5.8,8.2): m.beam((-.98,y,.92),(.98,y+r.normal(0,.03),.92),.12,.10,'timber',j=.01)
        m.S.pop()
    m.lathe([(1.9,.55),(1.85,.80),(1.45,.86),(1.42,1.05),(1.0,1.08),(.98,.9)],10,'v_cut',wob=.01)
    for k in range(3): dan(m,k,r)
    W=lambda k,x,y,z:(FR[k]@A([x,y,z,1.]))[:3]
    for k,(x,z),(x2,z2) in((1,(2.6,-1.2),(2.0,-.9)),(2,(-2.7,.8),(-1.9,.6)),(3,(2.3,1.3),(1.5,.9)),(4,(-1.9,-1.1),(-1.2,-.7))): p=W(k-1,x,DAN[k-1][2]-.35,z);q=W(k,x2,DAN[k][2]*.62,z2);maruta(m,p,q,.10,.08,r,'timber_grey',6,.05,1);maki(m,q,q-p,.15,4,r,.04)       # 傾きを支える突っ張り
    for k in range(1,6):                                                         # 継ぎ目に噛ませた楔と石
        for _ in range(5): a=r.uniform(0,6.3);R=DAN[k][0]*.46;p=W(k,math.cos(a)*R,-.02,math.sin(a)*R);m.box(p,(r.uniform(.12,.25),r.uniform(.05,.12),r.uniform(.10,.2)),'v_cut' if r.random()<.5 else 'timber',ry=r.uniform(0,3),j=.03)
    T=W(5,0,1.6,0)
    for a,l in((.5,8.6),(2.5,8.9),(4.3,8.2)): b=A([math.cos(a)*l*.92,9.4 if a!=2.5 else 8.6,math.sin(a)*l*.6]);nawa(m,T,b,.7,.045,18,seed=int(a*9));maki(m,T,(0,1,0),.52,3,r,.04);[nuno(m,T+(b-T)*t-A([0,2.8*t*(1-t),0]),T+(b-T)*(t+.035)-A([0,2.8*(t+.035)*(.965-t),0]),r.uniform(.6,1.4),r,'linen' if t<.5 else 'burlap',4,7,.15) for t in r.uniform(.12,.85,5)]
    for k,x,z in((0,3.1,1.2),(1,-2.4,1.6),(2,1.6,2.3),(3,-1.7,-1.2)): p=W(k,x,DAN[k][2]-.65,z);l=r.uniform(1.,2.2);nawa(m,p,p-A([0,l,0]),0,.03,5);nuno(m,p+A([-.2,-.1,0]),p+A([.2,-.12,.1]),l*.8,r,'linen',4,8,.2)
    # 登る梯子：段から段へ、外側を互い違いに
    for k,a in((0,0),(1,1),(2,3),(3,0),(4,2)):
        h=DAN[k][2];w=DAN[k][0]/2+DAN[k][4]+.12;m.push(FR[k],Ry(a*pi/2));x=.9 if k<3 else .4;[maruta(m,(x+s*.24,-.9 if k else -6.,w-.35),(x+s*.22,h+.35,w-.42),.05,.042,r,'timber_grey',5,.03,0) for s in(-1,1)]
        for y in np.arange(-.7 if k else -5.7,h+.2,.36):
            if r.random()<.12: continue
            m.tube([(x-.31,y,w-.36),(x+.31,y+r.normal(0,.02),w-.36)],.028,4,'timber_grey',rough=.1)
        m.S.pop()
    return m,dict(aod=1.4,rays=20)
_r=lambda v:round(float(v),3);C_=[];P_=[]
for x,z in((-2.7,-2.3),(2.5,-2.7),(2.8,2.4),(-2.4,2.8)): C_.append(dict(x=_r(x*1.08),z=_r(z*1.08),r=.42,h=Y0,b=-1.))
C_.append(dict(x=0,z=0,w=.95,l=.95,h=Y0,b=.4));C_.append(dict(x=0,z=0,r=1.8,h=1.0,b=-1.))
for k,(w0,w1,h,t,e,_) in enumerate(DAN):
    a=(FR[k]@A([0,h*.28,0,1.]))[:3];b=(FR[k]@A([0,h*.78,0,1.]))[:3];y0=(FR[k]@A([0,0,0,1.]))[1];y1=(FR[k]@A([0,h,0,1.]))[1];ym=(y0+y1)/2
    C_.append(dict(x=_r(a[0]),z=_r(a[2]),w=_r(w0/2),l=_r(w0/2),h=_r(ym),b=_r(y0-.05)));C_.append(dict(x=_r(b[0]),z=_r(b[2]),w=_r(w1/2),l=_r(w1/2),h=_r(y1-.25),b=_r(ym)))
    if e>0: c=(FR[k]@A([0,h-.3,0,1.]))[:3];q=w1/2+e;C_.append(dict(x=_r(c[0]),z=_r(c[2]),w=_r(q-.1),l=_r(q-.1),h=_r(c[1]-.05),b=_r(c[1]-.35)));P_.append(dict(x=_r(c[0]),z=_r(c[2]),a=0,w=_r(q),l=_r(q),y0=_r(c[1]+.02),y1=_r(c[1]+.02)))
I.PART['shio_tsugi_tou']=dict(f=tou,size=(1,1,1),desc='沈んだ堂から水の上へ継ぎ足した息の塔。下の三段と脚と息の筒',col=[c for c in C_ if c['b']<FR[3][1,3]-.2],plat=P_[:3]);I.PART['shio_tsugi_tou_ue']=dict(f=ue,size=(1,1,1),desc='息の塔の上の三段。天辺は開いた口',col=[c for c in C_ if c['b']>=FR[3][1,3]-.2],plat=P_[3:])
if __name__=='__main__': print('頂',(FR[5]@A([0,3.38,0,1.]))[:3].round(2));I.meta();[I.bake(n) for n in ARG0 or I.PART]
