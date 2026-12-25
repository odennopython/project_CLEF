"""溶けて流れた塩の質感：一辺2.4m・継ぎ目無し。上から下へ流れた筋・しずくの止まった瘤・潮ごとの線・筋の谷の汚れ。写真は使わない。 python toke_tex.py <出す dir>"""
import sys,numpy as np;from PIL import Image;from scipy.ndimage import gaussian_filter as G,map_coordinates as MC
N=2048;M=2.4;px=N/M
def tn(seed,beta,lo=1,ax=(1,1),n=N):
    f=np.fft.fftfreq(n)*n;k=np.hypot(f[:,None]*ax[0],f[None]*ax[1]);k[k<lo]=1e9;r=np.real(np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).normal(size=(n,n)))*k**-beta));return r/r.std()
y,x=np.mgrid[0:N,0:N].astype('f4')
wx=G(tn(1,2.0,1,(1.6,1)),4,mode='wrap')*40+tn(2,2.0,3,(1.4,1))*6             # 流れの曲がり
S=lambda a:MC(a,[y,(x+wx)%N],order=1,mode='wrap')
nag=lambda s,b,lo,k:S(tn(s,b,lo,(k,1)))
a=nag(11,1.35,3,14);b=nag(12,1.2,12,16);c=nag(13,1.0,40,10)                    # 太い溝・中の筋・細い筋（縦に長い）
rd=lambda v,k:1-np.minimum(np.abs(v)*k,1)**.8                                   # 筋の頂きを立てる
h=.55*np.tanh(a*.8)+.30*rd(b,.8)+.06*rd(c,.8)
# しずく：筋の先で止まった瘤
r=np.random.default_rng(5);kb=np.zeros((N,N),'f4')
for _ in range(150):
    X,Y=r.integers(0,N,2);w=r.uniform(7,24);l=w*r.uniform(5,16);yy,xx=np.mgrid[-int(l):int(w*1.6),-int(w*1.6):int(w*1.6)+1].astype('f4');t=np.clip((yy+l)/l,0,1);R=w*(.34+.66*t**2.2);d=np.where(yy<0,np.abs(xx)/R,np.hypot(xx,yy)/w);v=np.sqrt(np.clip(1-d*d,0,1))*(.35+.65*t)*w/24
    ix=np.ix_((yy[:,0].astype(int)+Y)%N,(xx[0].astype(int)+X)%N);kb[ix]=np.maximum(kb[ix],v)
kb=S(kb);h=h+.62*kb
yo=y+tn(21,2.0,1,(1,1.8))*16;L=0                                                # 潮ごとの横の線：間も深さも違い、途中で切れる
for q,(p,d) in enumerate(zip(np.sort(r.uniform(0,N,9)),r.uniform(.05,.20,9))): e=np.abs((yo-p+N/2)%N-N/2);L=L+d*np.exp(-(e/r.uniform(3,8))**2)*np.clip(.5+.7*tn(30+q,1.6,2),0,1.2)
h=h-L*1.3;gr=tn(41,.55,90);cr=tn(42,.9,30);h=h+.014*gr+.035*cr*(1-.7*np.clip(kb*2,0,1))
ana=np.clip(tn(43,1.0,26)-1.9,0,1);h=h-.35*ana                                 # 溶けた小穴
bl=lambda s:G(h,s,mode='wrap');v1=np.clip((bl(9)-h)*2.4,0,1);v2=np.clip((bl(40)-h)*1.1,0,1);ao=(1-.45*v1)*(1-.42*v2);big=G(tn(51,2.,1),10,mode='wrap')
C=np.array([.70,.675,.62])*(1+.05*cr[...,None]);D=np.array([.33,.285,.225]);B_=np.array([.50,.53,.515]);O=np.array([.52,.40,.245])
mix=lambda c,t,k:c*(1-k[...,None])+t*k[...,None]
C=mix(C,B_,np.clip(.35*np.tanh(big)+.18+.3*np.clip(kb,0,1),0,.6));C=mix(C,D,np.clip(v1*.62+v2*.55-.08+.10*S(tn(52,1.1,20,(12,1))),0,.82));ob=S(tn(60,1.7,2,(7,1)));C=mix(C,np.array([.40,.355,.29]),np.clip(.42*ob-.05+.12*b,0,.62));C=mix(C,O,np.clip(S(tn(53,1.3,9,(20,1)))-1.25,0,1)*.55*np.clip(.5+big,0,1));C=mix(C,D*.9,np.clip(L*2.2,0,.5));C=C*ao[...,None]*(1+.022*gr[...,None])
H2=G(h,.9,mode='wrap');k=.0165*px*.5;vx=-(np.roll(H2,-1,1)-np.roll(H2,1,1))*k;vy=(np.roll(H2,-1,0)-np.roll(H2,1,0))*k;l=np.sqrt(vx*vx+vy*vy+1);ro=np.clip(.62-.20*np.clip(kb*1.6,0,1)+.18*v1+.05*cr,.3,1)
half=lambda a:a.reshape(N//2,2,N//2,2,-1).mean((1,3));enc=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
C8=half(np.clip(C,0,1));print('平均の色（線形）',C8.mean((0,1)).round(3),'法線の傾き',float(np.hypot(vx,vy).mean().round(3)));d=sys.argv[1]
c8=Image.fromarray((np.clip(enc(C8),0,1)*255).round().astype('u1'));n8=Image.fromarray((np.clip(np.dstack([half(.5+.5*vx/l),half(.5+.5*vy/l),half(ro)]),0,1)*255).round().astype('u1'));c8.save(d+'/v_tokeshio_c.webp',quality=88,method=6);n8.save(d+'/v_tokeshio_n.webp',quality=90,method=6)
W=Image.new('RGB',(1536,768));W.paste(c8.resize((768,768)),(0,0));W.paste(n8.resize((768,768)),(768,0));W.save(d+'/z_toke.png')

for k,q in(('c',80),('n',84)): Image.open(d+f'/v_tokeshio_{k}.webp').resize((512,512),Image.LANCZOS).save(d+f'/h_v_tokeshio_{k}.webp',quality=q,method=6)
