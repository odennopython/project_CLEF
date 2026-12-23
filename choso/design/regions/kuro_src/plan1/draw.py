from land import *
from PIL import ImageFont
F=lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf',s)
K=5.6; BX0,BZ0,BX1,BZ1=1334,754,1646,1066; PW,PH=int((BX1-BX0)*K),int((BZ1-BZ0)*K); LEG=560
def base(H,mode='shade',tint=None,inter=1.):
    u=BX0+(np.arange(PW)+.5)/K; v=BZ0+(np.arange(PH)+.5)/K; U_,V_=np.meshgrid(u,v); s=lambda G,o=1:nd.map_coordinates(G.astype(float),[(V_-Z0)/ST,(U_-X0)/ST],order=o)
    y=s(H); gz,gx=np.gradient(y,1/K); nx,ny,nz=-gx,np.ones_like(y),-gz; l=np.sqrt(nx*nx+1+nz*nz); sun=np.array([.55,.62,-.56]); L=np.clip((nx*sun[0]+sun[1]+nz*sun[2])/l,0,1); L=.35+.75*L
    t=(y-7)/21; c0=np.array([214,208,192]); c1=np.array([238,232,218]); col=c0+(c1-c0)*np.clip(t,0,1)[...,None]
    if tint is not None:
        for m,cc,a in tint: q=s(m,1)[...,None]*a; col=col*(1-q)+np.array(cc)*q
    img=col*np.clip(L,0,1.12)[...,None]; sl=np.hypot(gx,gz)
    for iv,al in((inter,.72),(5,.45)):
        f=np.abs((y/iv+.5)%1-.5)*iv/np.maximum(sl,.02)*K; e=np.clip(1.1-f,0,1)*(sl<2.2)*(sl>.015); img*=(1-e*(1-al))[...,None]
    im=Image.new('RGB',(PW+LEG,PH),(250,248,243)); im.paste(Image.fromarray(np.clip(img,0,255).astype('u1')),(0,0)); return im,ImageDraw.Draw(im)
P=lambda x,z:((x-BX0)*K,(z-BZ0)*K)
def text(D,x,z,t,s=20,c=(20,20,20),a='mm',bg=(255,255,255),px=False):
    p=(x,z) if px else P(x,z); D.text(p,t,font=F(s),fill=c,anchor=a,stroke_width=3 if bg else 0,stroke_fill=bg)
def line(D,L,c,w,dash=None):
    q=[P(*p[:2]) for p in L]
    if not dash: D.line(q,fill=c,width=int(w),joint='curve'); return
    on=True; left=dash[0]
    for a,b in zip(q,q[1:]):
        l=np.hypot(b[0]-a[0],b[1]-a[1]); t=0
        while t<l:
            s=min(left,l-t); 
            if on: D.line([(a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l),(a[0]+(b[0]-a[0])*(t+s)/l,a[1]+(b[1]-a[1])*(t+s)/l)],fill=c,width=int(w))
            t+=s; left-=s
            if left<=1e-6: on=not on; left=dash[0] if on else dash[1]
def arrow(D,L,c,w,h=16):
    line(D,L,c,w); (ax,ay),(bx,by)=P(*L[-2][:2]),P(*L[-1][:2]); t=np.arctan2(by-ay,bx-ax); D.polygon([(bx+np.cos(t)*h*.5,by+np.sin(t)*h*.5)]+[(bx-np.cos(t+s)*h,by-np.sin(t+s)*h) for s in(.45,-.45)],fill=c)
def frame(D,title,sub):
    D.rectangle([*P(BOX[0],BOX[1]),*P(BOX[2],BOX[3])],outline=(120,30,30),width=3)
    for v in range(1340,1641,20): D.text((P(v,0)[0],2),str(v),font=F(13),fill=(90,90,90),anchor='ma')
    for v in range(760,1061,20): D.text((2,P(0,v)[1]),str(v),font=F(13),fill=(90,90,90),anchor='lm')
    D.text((PW+20,18),title,font=F(31),fill=(20,20,20)); 
    for i,l in enumerate(sub): D.text((PW+20,66+i*26),l,font=F(19),fill=(50,50,50))
    x=PW+24; y=PH-46; D.line([(x,y),(x+50*K,y)],fill=(0,0,0),width=4); [D.line([(x+k*K,y-7),(x+k*K,y+7)],fill=(0,0,0),width=2) for k in(0,10,20,30,40,50)]; D.text((x,y+10),'0',font=F(16),fill=(0,0,0)); D.text((x+50*K,y+10),'50 m',font=F(16),fill=(0,0,0),anchor='ma')
    D.line([(PW+LEG-60,PH-30),(PW+LEG-60,PH-90)],fill=(0,0,0),width=3); D.polygon([(PW+LEG-60,PH-104),(PW+LEG-70,PH-82),(PW+LEG-50,PH-82)],fill=(0,0,0)); D.text((PW+LEG-60,PH-110),'北',font=F(20),fill=(0,0,0),anchor='mb')
