import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from hama import *
F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',s); PX=14; M=60; W,Q=int(SX*PX),int(SZ*PX); P=lambda x,z:(M+(x-X0)*PX,M+(z-Z0)*PX)
up=lambda A,o=1: map_coordinates(A.astype('f4'),np.meshgrid(np.linspace(0,nz-1,Q),np.linspace(0,nx-1,W),indexing='ij'),order=o)
h=up(H); g_=np.gradient(h,1/PX); sh=np.clip(.75+(-g_[1]-g_[0])*.3,.4,1.15)[...,None]; col=np.where((h<2.75)[...,None],np.array([176,184,170.]),np.array([214,198,158.])); col=np.where((h<-.55)[...,None],np.array([112,150,168.]),col)*sh
for l in range(-4,18): e_=h>l; k=np.zeros_like(e_); k[1:,1:]=(e_[1:,1:]!=e_[:-1,1:])|(e_[1:,1:]!=e_[1:,:-1]); col[k]*=.82
im=Image.new('RGB',(W+2*M+330,Q+2*M),(244,240,230)); im.paste(Image.fromarray(np.clip(col,0,255).astype('u1')),(M,M)); D=ImageDraw.Draw(im)
def R(t,v): u_=v; l=t*SHIP['L']/2; return P(SHIP['x']+u_*c_+l*s_,SHIP['z']-u_*s_+l*c_)
ts=np.linspace(-1,1,40); D.line([R(t,hullw(t)) for t in ts]+[R(t,-hullw(t)) for t in ts[::-1]]+[R(-1,hullw(-1))],fill=(70,48,34),width=6)
for t in np.linspace(-.9,.95,14): D.line([R(t,-hullw(t)*.98),R(t,hullw(t)*.98)],fill=(130,96,70),width=2)
D.line([P(a,b) for a,b in q[:,:2]],fill=(190,40,30),width=3)
def lab(x,z,t,c=(30,25,20)): p=P(x,z); b=D.textbbox(p,t,font=F(15)); D.rectangle([b[0]-3,b[1]-2,b[2]+3,b[3]+2],fill=(250,247,238)); D.text(p,t,font=F(15),fill=c)
for n_,(x,z,t) in enumerate([(-27,239.4,'1 目覚め：艫の腹。膝の水'),(-16,230,'2 肋材の間。板の隙間の光'),(-1,238,'3 折れた口'),(15,228,'4 曲がり一（右は砂）'),(9,219,'5 曲がり二：上に鳥'),(-16,214,'6 曲がり三：鐘が近い'),(-20,199.6,'7 稜線 11m：全部が見える'),(9.6,196.6,'漂着の鐘'),(4,186,'干潟へ下りる')]): lab(x,z,t,(140,30,20) if t[0].isdigit() else (30,25,20))
p=P(*BELL); D.ellipse([p[0]-7,p[1]-7,p[0]+7,p[1]+7],fill=(230,190,90),outline=(0,0,0),width=2)
for v in range(-40,38,10): a=P(v,Z0); D.text((a[0]-10,a[1]-24),str(v),font=F(14),fill=(0,0,0))
for v in range(180,256,10): a=P(X0,v); D.text((a[0]-40,a[1]-8),str(v),font=F(14),fill=(0,0,0))
D.text((M,8),'目覚めの場所　平面図（L座標、上が北、等高線1m）　赤い線＝歩く筋',font=F(20),fill=(0,0,0))
x=W+2*M; y=M
for t in['歩く長さ（計算）',f'　船の中 {ub:.0f}m',f'　砂の壁の間 {uc-ub:.0f}m',f'　合わせて {uc:.0f}m','　歩き(1.6m/s) %.0f秒'%(uc/1.6),'　小走り(4.25m/s) %.0f秒'%(uc/4.25),'','砂の壁：足もとから6〜8m','稜線：海面から11m','船：長さ27m 幅7.6m','　左（北）へ11度かしぐ']: D.text((x,y),t,font=F(17),fill=(0,0,0)); y+=27
im.save(OUT+'/plan.png')
# 歩く筋の断面
P2=9; L_=u[-1]; im=Image.new('RGB',(int(L_*P2)+120,420),(244,240,230)); D=ImageDraw.Draw(im); y0=lambda v:330-v*14; tt=np.arange(0,L_,.25); qi=[int(np.searchsorted(u,t_)) for t_ in tt]; L1=[];
for k in qi:
    k=min(k,len(q)-2); a,b=q[k,:2],q[k+1,:2]; n_=np.array([-(b-a)[1],(b-a)[0]]); n_/=np.linalg.norm(n_)+1e-9; L1.append([max(at(HB,*(a+n_*s*r)) for r in np.arange(q[k,3]/2+.3,7,.5)) for s in(1,-1)])
L1=np.array(L1); D.polygon([(60+t_*P2,y0(v)) for t_,v in zip(tt,L1.max(1))]+[(60+L_*P2,y0(-3)),(60,y0(-3))],fill=(222,208,170)); D.polygon([(60+t_*P2,y0(v)) for t_,v in zip(tt,L1.min(1))]+[(60+L_*P2,y0(-3)),(60,y0(-3))],fill=(204,186,146)); D.polygon([(60+t_*P2,y0(q[min(k,len(q)-1),2])) for t_,k in zip(tt,qi)]+[(60+L_*P2,y0(-3)),(60,y0(-3))],fill=(150,136,110))
for v,t_ in((1.95,'目覚めた時の海 1.95'),(-.55,'引き潮 -0.55')): D.line([(60,y0(v)),(60+L_*P2,y0(v))],fill=(40,90,170),width=2); D.text((66,y0(v)-20),t_,font=F(14),fill=(40,90,170))
for v in range(0,17,5): D.text((22,y0(v)-8),f'{v}m',font=F(14),fill=(0,0,0))
for t_,s_t in((3,'船の腹'),(ub+2,'砂の壁の間（空は細い）'),(uc-4,'稜線'),(uc+12,'開け')): D.text((60+t_*P2,30),s_t,font=F(16),fill=(140,30,20)); D.line([(60+t_*P2,52),(60+t_*P2,y0(0))],fill=(200,150,140))
D.text((60,4),'歩く筋の断面（濃い＝足もと、薄い＝左右の壁の高さ）',font=F(17),fill=(0,0,0)); im.save(OUT+'/section.png')
# 見え方：区画の中は細かい高さ、外は全域の高さ
gh=np.arange(-420,421,1.)
def cam(x,z,y,tx,tz,ty,fov=66,W=900,Hh=520,far=900,flat=0,skyc=None):
    yaw=math.atan2(tx-x,tz-z); f=W/2/math.tan(math.radians(fov/2)); hor=Hh/2+f*(ty-y)/math.hypot(tx-x,tz-z); im=np.zeros((Hh,W,3)); sk=np.linspace(0,1,Hh)[:,None]; im[:]=(np.array([150,176,200.])*(1-sk)+np.array([232,214,184.])*sk)[:,None]; buf=np.full(W,float(Hh)); sx=(np.arange(W)+.5-W/2)/f; d=.4; fx_,fz_=math.sin(yaw),math.cos(yaw); rx,rz=-math.cos(yaw),math.sin(yaw)
    while d<far:
        X_=x+fx_*d+rx*sx*d; Z_=z+fz_*d+rz*sx*d; inn=(X_>X0+.3)&(X_<X0+SX-.3)&(Z_>Z0+.3)&(Z_<Z0+SZ-.3); hh=wh(X_,Z_).astype(float); hh2=map_coordinates(HB,[(Z_-Z0)/ST,(X_-X0)/ST],order=0,mode='nearest'); hh=np.where(inn,hh2,hh); sl=np.clip((wh(X_+1.5,Z_)-wh(X_-1.5,Z_))/3,-2,2); sea=hh<-.55; hv=np.maximum(hh,-.55)
        c=np.where((abs(sl)>.7)[:,None],np.array([132,118,102.]),np.where((hv<11)[:,None],np.array([198,182,144.]),np.array([128,130,90.]))); c=c*np.clip(.85-.3*sl,.4,1.2)[:,None]; c=np.where(sea[:,None],np.array([110,146,164.]),c); ship=inn&(hh2>map_coordinates(H,[(Z_-Z0)/ST,(X_-X0)/ST],order=0,mode='nearest')+.3); c=np.where(ship[:,None],np.array([84,62,46.]),c); fg=1-math.exp(-d/430); c=c*(1-fg)+np.array([210,206,194.])*fg
        yy=np.clip(hor-(hv-y)/d*f,0,Hh)
        for k in np.where(yy<buf-.01)[0]: im[int(yy[k]):int(math.ceil(buf[k])),k]=c[k]; buf[k]=yy[k]
        d*=1.006; d+=.03
    return Image.fromarray(np.clip(im,0,255).astype('u1')),float((buf/Hh).mean())
E_=lambda t_:(lambda k:(q[k,0],q[k,1],q[k,2]+1.6))(int(np.searchsorted(u,t_))); cells=[]
for nm,t_,a_,ty in[('折れた口を出る',ub+2,9,.4),('曲がり一',ub+17,8,.8),('曲がり二',ub+30,8,1.),('曲がり三',uc-16,8,1.4),('稜線の三歩手前',uc-4.5,None,2.),('稜線を越えた一歩',uc+.4,None,11)]:
    x,z,y=E_(t_); tg=E_(t_+a_) if a_ else (0,-60,0); im,sky=cam(x,z,y,tg[0],tg[1],y+(ty*3 if a_ else ty*4 if ty>5 else ty*4),66 if a_ else 60); D=ImageDraw.Draw(im); D.rectangle([0,0,330,28],fill=(20,18,16)); D.text((8,4),f'{nm}　空 {sky:.0%}',font=F(17),fill=(255,250,240)); cells.append(im); print(nm,f'空{sky:.0%}')
im,_=cam(30,262,30,-4,216,3,60); D=ImageDraw.Draw(im); D.rectangle([0,0,230,28],fill=(20,18,16)); D.text((8,4),'空から（南東の沖）',font=F(17),fill=(255,250,240)); cells.append(im)
im,_=cam(1.2,196.8,11.8,0,-60,46,60,W=520,Hh=1080); cells2=im
s=Image.new('RGB',(900*2+10+530,530*4),(20,18,16)); [s.paste(c,((k%2)*910,(k//2)*530)) for k,c in enumerate(cells)]; s.paste(cells2,(1820,0)); s.save(OUT+'/views.jpg',quality=88); print(uc,ub)
