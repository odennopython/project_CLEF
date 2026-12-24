# 釦の印を作る：全部、一筆の塗りの影絵（線画にしない）。先が細り、刃で彫った切れ目が入る。viewBox 0 0 48 48、fill-rule evenodd
import numpy as np, json, sys
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def poly(P): return 'M'+'L'.join(f(x)+' '+f(y) for x,y in P)+'Z'
def smooth(P):   # 閉じた点の列を、なめらかな曲線に
    P=np.array(P); n=len(P); s='M'+f(P[0][0])+' '+f(P[0][1])
    for i in range(n):
        a,b,c,d=P[i-1],P[i],P[(i+1)%n],P[(i+2)%n]; u,v=b+(c-a)/6,c-(d-b)/6; s+='C'+' '.join(f(q) for q in (*u,*v,*c))
    return s+'Z'
def fude(C,w,n=14):   # 筆：中心の線 C(t) と太さ w(t) から、先の細る一筆
    t=np.linspace(0,1,n); P=np.array([C(q) for q in t]); D=np.gradient(P,axis=0); D/=np.linalg.norm(D,axis=1)[:,None]; N=np.stack([-D[:,1],D[:,0]],1); W=np.array([w(q) for q in t])[:,None]/2
    L=P+N*W; R=(P-N*W)[::-1]; s='M'+f(L[0][0])+' '+f(L[0][1])
    for S in (L,R):
        for i in range(len(S)-1):
            a,b,c,d=S[max(i-1,0)],S[i],S[i+1],S[min(i+2,len(S)-1)]; u,v=b+(c-a)/6,c-(d-b)/6; s+='C'+' '.join(f(q) for q in (*u,*v,*c))
        if S is L: s+='L'+f(R[0][0])+' '+f(R[0][1])
    return s+'Z'
arc=lambda cx,cy,r0,r1,a0,a1:(lambda t:(cx+(r0+(r1-r0)*t)*np.cos(np.radians(a0+(a1-a0)*t)),cy+(r0+(r1-r0)*t)*np.sin(np.radians(a0+(a1-a0)*t))))
hara=lambda m,p=.5,e=.25:(lambda t:e+(m-e)*(np.sin(np.pi*t**(np.log(.5)/np.log(p)))**.9 if 0<t<1 else 0))
def rot(P,a,c=(24,24)): a=np.radians(a); P=np.array(P)-c; return P@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])+c
def disc(x,y,r): k=r*.5523; return f'M{f(x-r)} {f(y)}C{f(x-r)} {f(y-k)} {f(x-k)} {f(y-r)} {f(x)} {f(y-r)}C{f(x+k)} {f(y-r)} {f(x+r)} {f(y-k)} {f(x+r)} {f(y)}C{f(x+r)} {f(y+k)} {f(x+k)} {f(y+r)} {f(x)} {f(y+r)}C{f(x-k)} {f(y+r)} {f(x-r)} {f(y+k)} {f(x-r)} {f(y)}Z'
I={}
a=42
I['at']=poly(rot([(24,-3),(27.3,4),(27.9,30.5),(20.1,30.5),(20.7,4)],a))+poly(rot([(24,4.5),(24.75,28),(23.25,28)],a))+poly(rot([(14.6,31.2),(19,32),(29,32),(33.4,31.2),(32.6,34.6),(28,35.3),(20,35.3),(15.4,34.6)],a))+poly(rot([(22.3,36.2),(25.7,36.2),(25.3,44.6),(22.7,44.6)],a))+poly(rot([(24,45.3),(26.7,47.6),(24,50.4),(21.3,47.6)],a))
I['ro']=fude(arc(24.5,24,19,7.5,155,505),hara(6.4,.36))+fude(arc(24.5,24,20.5,21.5,62,128),hara(2.2,.6))+disc(24.6,23.2,2.3)
I['lo']=fude(lambda t:(4+40*t,24.5-15.5*np.sin(np.pi*t)**.86),hara(3.8,.5))+fude(lambda t:(9+30*t,27-0+9.5*np.sin(np.pi*t)),hara(2,.5))+disc(24,23.6,6.6)+disc(24,23.6,2.5)
I['ho']=smooth([(20.5,44),(21,37.5),(23.6,31.4),(24.4,26),(19,27.6),(13.6,31.4),(9.4,32.6),(6.6,29.8),(7.4,25.8),(13,18.4),(18,11.8),(20.4,8.6),(20.8,3),(24,7),(26.6,4.4),(27.6,9),(33.6,13.6),(38,21.4),(40.6,31),(43,44),(37,41.4),(31,42.4),(25.6,41.4)])+smooth([(17.4,17.4),(19.6,15.8),(20.8,17.2),(18.8,18.4)])+fude(lambda t:(29+8.4*t,13.4+27*t),hara(1.7,.5))+fude(lambda t:(26+6*t,17+22*t),hara(1.2,.5))
def fut(x,y0,y1,w,b,seed):   # 筆の一画：斜めに入り、太いまま下りて、尻は筋に割れて抜ける
    r=np.random.default_rng(seed); q=np.linspace(0,1,9); n=lambda a:r.normal(size=9)*a; L=[(x-w/2+b*np.sin(np.pi*t)+e,y0+2.2+(y1-y0-5)*t) for t,e in zip(q,n(.22))]; R=[(x+w/2+b*np.sin(np.pi*t)*.7+e-.5*t,y0-.6+(y1-y0-4)*t) for t,e in zip(q,n(.22))]
    y=y1; tail=[(x+w*.42,y-3),(x+w*.30,y+.6),(x+w*.17,y-4.6),(x+w*.02,y+1.8),(x-w*.13,y-2.6),(x-w*.27,y+.2),(x-w*.36,y-4.4)]
    return poly([L[0],(x-w*.30,y0+.3),(x+w*.2,y0-1.2),*R,*tail,*L[:0:-1]])+fude(lambda t:(x+w*.12+b*np.sin(np.pi*(.45+.4*t)),y0+(y1-y0)*(.45+.4*t)),lambda t:.2+.75*np.sin(np.pi*t),6)
I['pa']=fut(16.4,7,40,8.2,-.8,4)+fut(31.2,8.6,38.4,7.4,.7,9)
I['ma']=smooth([(9.4,9.6),(16,10.6),(24,9.4),(32,10.8),(38.6,9.6),(38,17),(39.2,24),(38.2,31),(38.8,38.2),(31,37.2),(24,38.8),(16,37.4),(9.2,38.4),(10,31),(8.8,24),(10,17)])+fude(lambda t:(14.6+13*t+3.4*np.sin(5.2*t),33.4-15*t),hara(2.6,.4,.9))+poly([(31.6,12.6),(34.6,16.6),(31.6,20.6),(28.6,16.6)])+fude(lambda t:(3.9+.8*np.sin(3.1*t),7+34*t),hara(3.2,.5,1.4))+fude(lambda t:(44.1-.8*np.sin(3.1*t),7+34*t),hara(3.2,.5,1.4))
I['ge']=smooth([(24,4),(33,7.4),(38,15.6),(38.4,27),(36.6,34.6),(30.4,43),(26,44.4),(24,44.6),(22,44.4),(17.6,43),(11.4,34.6),(9.6,27),(10,15.6),(15,7.4)])+poly([(13.4,20.6),(22.6,22.6),(23,26.6),(14,24.2)])+poly([(34.6,20.6),(25.4,22.6),(25,26.6),(34,24.2)])+poly([(23.2,29),(24.8,29),(25.4,41),(22.6,41)])+fude(lambda t:(24,6.5+13*t),hara(1.5,.4))
I['sk']=fude(lambda t:(7+33*t,39-33*t-7*np.sin(np.pi*t)),hara(5.4,.55))+fude(lambda t:(12+30*t,43-21*t-6*np.sin(np.pi*t)),hara(3.6,.55))+fude(lambda t:(4+19*t,32-26*t-5*np.sin(np.pi*t)),hara(3.2,.55))
# 杯：器の影と、中の潮（別の道。満ち方で動く）
I['fl']='M10.500 6.500H37.500C37.800 18 33.500 26.400 26 28.300V36.200C26.600 38.200 32 38.700 34.600 41.800L34 43.500H14L13.400 41.800C16 38.700 21.400 38.200 22 36.200V28.300C14.500 26.400 10.200 18 10.500 6.500ZM12.900 8.800C13.200 17.700 16.800 25.200 24 26.300 31.200 25.200 34.800 17.700 35.100 8.800Z'.replace('.500','.5').replace('.800','.8').replace('.400','.4').replace('.200','.2').replace('.300','.3').replace('.700','.7').replace('.600','.6').replace('.900','.9').replace('.100','.1')
def kai():
    P=[]; A=np.radians(np.linspace(200,340,15)); 
    for n,a in enumerate(A):
        r=17.6+(1.1 if n%2 else -.5); r=r if n not in(10,11,12) else (12.4,10.6,13.4)[n-10]; P.append((24+r*1.12*np.cos(a),33+r*1.30*np.sin(a)))
    P+= [(31.5,33.4),(28.6,37.4),(19.4,37.4),(16.5,33.4)]; s_='M'+'L'.join(f(x)+' '+f(y) for x,y in P)+'Z'
    for a,l in ((222,.80),(243,.84),(262,.86),(281,.84),(299,.50),(323,.72)): a=np.radians(a); s_+=fude(lambda t,a=a,l=l:(24+(5+17.6*l*t)*1.02*np.cos(a),33.4+(5+17.6*l*t)*1.16*np.sin(a)),hara(1.5,.7,.5),6)
    return s_
I['ec']=kai()
json.dump(I,open(sys.argv[1],'w')); print({k:len(v) for k,v in I.items()},sum(map(len,I.values())))
