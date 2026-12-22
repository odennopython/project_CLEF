"""継ぎ目のない地面・石・木の質感を作る。色(webp) と 法線XY+粗さ(webp)。"""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from multiprocessing import Pool
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../game/assets/tex'); os.makedirs(OUT,exist_ok=True); T=1024
Y,X=np.mgrid[0:T,0:T]/T
def fft(seed,beta,lo=1,hi=9999,an=1.):
    r=np.random.default_rng(seed); fx=np.fft.fftfreq(T,1/T)*an; fy=np.fft.fftfreq(T,1/T)/an; k=np.hypot(*np.meshgrid(fx,fy)); k0=np.maximum(k,1e-3); a=k0**(-beta/2)*(k>=lo)*(k<=hi); a[0,0]=0
    z=np.fft.ifft2(a*np.exp(2j*np.pi*r.random((T,T)))).real; return (z-z.mean())/z.std()
def vor(seed,n,jx=None,jy=None):
    """繰り返すボロノイ。F1, F2-F1, id"""
    r=np.random.default_rng(seed); g=int(n**.5); gx,gy=np.meshgrid(np.arange(g),np.arange(g)); P=(np.stack([gx,gy],-1)+r.random((g,g,2))*.95)/g; ids=r.random((g,g)); u=(X+(0 if jx is None else jx))%1; v=(Y+(0 if jy is None else jy))%1; cx=(u*g).astype(int); cy=(v*g).astype(int); d1=np.full((T,T),9.);d2=d1.copy();ii=np.zeros((T,T))
    for a in(-2,-1,0,1,2):
        for b in(-2,-1,0,1,2):
            q=P[(cy+b)%g,(cx+a)%g]; ox=(cx+a)//g; oy=(cy+b)//g; d=np.hypot(u-q[...,0]-ox,v-q[...,1]-oy); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); ii=np.where(m,ids[(cy+b)%g,(cx+a)%g],ii); d1=np.where(m,d,d1)
    return d1*g,(d2-d1)*g,ii
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ramp(t,*cs):
    t=np.clip(t,0,1)*(len(cs)-1); i=np.minimum(t.astype(int),len(cs)-2); c=np.array(cs); f=(t-i)[...,None]; return c[i]*(1-f)+c[i+1]*f
def save(n,h,col,rough,st):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*T/2*st; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*T/2*st; l=np.sqrt(gx*gx+gy*gy+1); occ=np.clip(1-3.2*(np.stack([np.clip(gaussian_filter(h,s,mode='wrap')-h,0,1)for s in(3,9,24)]).sum(0)),.25,1)
    c=np.clip(col*occ[...,None]**.8,0,1)**(1/2.2); Image.fromarray((c*255).astype(np.uint8)).save(f'{OUT}/{n}_c.webp',quality=84,method=6)
    Image.fromarray((np.clip(np.stack([-gx/l*.5+.5,gy/l*.5+.5,np.clip(rough,0,1)],-1),0,1)*255).astype(np.uint8)).save(f'{OUT}/{n}_n.webp',quality=86,method=6); return n
def masonry():
    r=np.random.default_rng(2); w1=fft(1,3.2,2)*.0035; w2=fft(2,3.2,2)*.0035; rows=8; u=(X+w1)%1; v=(Y+w2)%1; row=(v*rows).astype(int); fv=(v*rows)%1; d=np.full((T,T),9.); idn=np.zeros((T,T)); 
    for k in range(rows):
        n=r.integers(3,5); e=np.sort((np.arange(n)+r.uniform(-.22,.22,n))/n+r.random()*.3)%1; e=np.sort(e); m=row==k; uu=u[m]; i=np.searchsorted(e,uu); a=e[(i-1)%n]; b=e[i%n]; dx=np.minimum((uu-a)%1,(b-uu)%1); d[m]=np.minimum(dx,np.minimum(fv[m],1-fv[m])/rows); idn[m]=r.random(n)[i%n]
    n1=fft(3,2.4,3); n2=fft(4,1.7,20); d=d+n1*.0022+n2*.0009; b=S(.002,.0125,d); pits=S(1.3,2.4,fft(5,1.2,30,220)); chip=S(.9,1.7,fft(6,2.2,8,120))
    h=b*(.055+.02*idn)+n1*.0065*b+n2*.0034-pits*.012-chip*.010*b
    t=.5+.16*n1+.10*n2+(idn-.5)*.5; c=ramp(t,(.075,.072,.066),(.17,.165,.15),(.27,.262,.24),(.36,.35,.32)); c=c*(.42+.58*b[...,None]); li=S(.9,1.8,fft(8,2.3,5)+.4*n2); c=c*(1-li[...,None]*.6)+np.array([.30,.29,.21])*li[...,None]*.6; dk=S(.2,1.9,fft(9,2.8,2,an=.4)); c*=(1-.5*dk)[...,None]
    return save('masonry',h,c,.86-.2*dk+.05*n2,.85)
def rock():
    j=fft(1,3.,2)*.02; _,e,i=vor(3,36,j,fft(2,3.,2)*.02); _,e2,_=vor(4,400,j*1.5,j); n1=fft(3,2.6,2); n2=fft(4,1.8,14); st=np.sin((Y*14+n1*.35)*2*np.pi)
    cr=1-S(0,.09,e+.03*n2); cr2=1-S(0,.11,e2+.05*n2); h=n1*.022+n2*.0065+st*.004-cr*.028-cr2*.007*S(-.3,1,n1)+i*.018
    c=ramp(.48+.17*n1+.11*n2+.05*st+(i-.5)*.18,(.045,.045,.046),(.12,.118,.115),(.215,.21,.2),(.33,.32,.30)); li=S(1.,1.9,fft(7,2.2,6)+.35*n2)[...,None]; c=c*(1-.6*li)+np.array([.32,.30,.2])*.6*li; c*=(1-.5*np.maximum(cr,cr2*.5))[...,None]
    return save('rock',h,c,.82+.06*n2,.85)
def mud():
    n1=fft(1,3.0,2); n2=fft(2,2.,16); rip=np.sin((Y*22+n1*.55+.35*fft(3,3.4,2))*2*np.pi); rip=np.sign(rip)*np.abs(rip)**.8; pe,pf,pi=vor(5,1600); m=(pi>.80)*S(.42,.24,pe); peb=np.sqrt(np.clip(1-(pe/.42)**2,0,1))*m
    h=n1*.012+rip*.0062*S(-1.2,.6,n1)+n2*.0016+peb*.018; low=S(.4,-1.,n1+.45*rip)
    c=ramp(.5+.14*n1+.08*n2+.09*rip,(.055,.047,.038),(.115,.099,.08),(.185,.163,.133)); c=c*(1-m[...,None])+ramp(pi*5-4,(.05,.05,.05),(.12,.112,.1),(.2,.19,.17))*m[...,None]; sh=S(1.7,2.3,fft(8,1.1,60,300))[...,None]; c=c*(1-sh*.6)+np.array([.42,.40,.35])*sh*.6
    return save('mud',h,c,.72-.5*low+.05*n2,.75)
def turf():
    n1=fft(1,2.8,2); n2=fft(2,1.5,24); f=np.zeros((T,T))
    for k,a in enumerate((.18,5.,1.)): f=np.maximum(f,fft(20+k,1.3,24,400,an=a)*.5+.15*k)
    h=n1*.012+f*.0085; c=ramp(.42+.16*n1+.17*f,(.022,.021,.012),(.062,.062,.03),(.135,.125,.06),(.24,.21,.115)); so=S(.7,1.7,fft(9,2.7,3))[...,None]; c=c*(1-so*.75)+ramp(.5+.2*n2,(.045,.035,.025),(.115,.092,.068))*so*.75
    return save('turf',h,c,.9+.04*n2,.85)
def wood():
    n1=fft(1,2.6,2,an=.22); n2=fft(2,1.6,12,an=.12); g=fft(3,1.2,20,an=.06); cr=S(1.35,2.2,g); h=n1*.008+n2*.004+g*.0022-cr*.018
    c=ramp(.45+.16*n1+.13*n2+.05*g,(.028,.024,.02),(.085,.073,.058),(.165,.148,.122),(.26,.24,.205)); c*=(1-.65*cr)[...,None]; gr=S(.6,1.8,fft(7,2.7,3))[...,None]; c=c*(1-.55*gr)+np.array([.045,.052,.03])*.55*gr
    return save('wood',h,c,.8+.05*n2,.8)
def iron():
    n1=fft(1,2.4,3); n2=fft(2,1.6,18); ru=S(-.7,1.3,n1+.5*n2); h=n1*.004+n2*.0035*ru
    c=ramp(.5+.2*n2,(.10,.098,.095),(.2,.195,.19))*(1-ru[...,None])+ramp(.45+.2*n2+.12*n1,(.028,.014,.009),(.095,.043,.021),(.19,.088,.04))*ru[...,None]
    return save('iron',h,c,.36+.5*ru+.05*n2,.8)
if __name__=='__main__':
    fs=[masonry,rock,mud,turf,wood,iron]
    with Pool(4) as p:
        for r in [p.apply_async(f) for f in fs]: print(r.get())
