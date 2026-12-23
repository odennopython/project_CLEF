"""図を描く。北が上。すべて land.py の高さから（手で描いた線は無い）"""
import math,numpy as np,sys
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import map_coordinates
import land as L
F='/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf';_f={}
def font(s):
    if s not in _f:_f[s]=ImageFont.truetype(F,s)
    return _f[s]
RAMP=[(-3,(28,52,78)),(-1.6,(44,80,108)),(-.56,(80,122,142)),(-.55,(150,162,150)),(.4,(176,176,152)),(1.0,(206,198,170)),(1.5,(198,196,150)),(2.4,(170,180,120)),(3.4,(150,160,104)),(4.4,(186,160,112)),(6,(168,136,98)),(8,(150,122,96)),(11,(196,184,168))]
class Map:
    def __init__(s,h,box,sc,tint=1.,water=None,cont=(.5,1),pad=(0,0,0,0),shade=1.):
        s.h=h;s.b=box;s.sc=sc;s.pd=pad;x0,z0,x1,z1=box;W,Hh=int((x1-x0)*sc),int((z1-z0)*sc);u=x0+(np.arange(W)+.5)/sc;v=z0+(np.arange(Hh)+.5)/sc;U,V=np.meshgrid(u,v);G=map_coordinates(h,[(V-L.BX[1])/L.C,(U-L.BX[0])/L.C],order=1,mode='nearest');s.G=G
        xs=[a for a,_ in RAMP];C=np.stack([np.interp(G,xs,[c[k] for _,c in RAMP]) for k in range(3)],-1);C=C*tint+(1-tint)*np.array([246,243,234])
        if water is not None:
            wl=water(U,V,G);m=wl>G+.02;d=np.clip((wl-G)/2.2,0,1)[...,None];C=np.where(m[...,None],np.array([120,176,196])*(1-d)+np.array([30,72,108])*d,C)
        gz,gx=np.gradient(G,1/sc);sh=np.clip(1-(gx*.45+gz*.45)*shade*.8,.45,1.35)[...,None];C=C*(sh*.75+.25)
        for st,w in((cont[0],.86),(cont[1],.62)):
            if st:q=np.floor(G/st);e=(q!=np.roll(q,1,0))|(q!=np.roll(q,1,1));C[e]*=w
        im=Image.new('RGB',(W+pad[0]+pad[2],Hh+pad[1]+pad[3]),(250,248,242));im.paste(Image.fromarray(np.clip(C,0,255).astype(np.uint8)),(pad[0],pad[1]));s.im=im;s.d=ImageDraw.Draw(im,'RGBA')
    def p(s,x,z):return((x-s.b[0])*s.sc+s.pd[0],(z-s.b[1])*s.sc+s.pd[1])
    def line(s,P,c,w=2,dash=0,arrow=0):
        Q=[s.p(*q[:2]) for q in P]
        if dash:
            acc=0
            for a,b in zip(Q,Q[1:]):
                l=math.dist(a,b);n=max(1,int(l/2))
                for i in range(n):
                    if int((acc+l*i/n)/dash)%2==0:s.d.line([(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),(a[0]+(b[0]-a[0])*(i+1)/n,a[1]+(b[1]-a[1])*(i+1)/n)],fill=c,width=w)
                acc+=l
        else:s.d.line(Q,fill=c,width=w,joint='curve')
        if arrow:
            tot=sum(math.dist(a,b) for a,b in zip(Q,Q[1:]));acc=0;nx=arrow*.6
            for a,b in zip(Q,Q[1:]):
                l=math.dist(a,b)
                while l>0 and nx<=acc+l:
                    t=(nx-acc)/l;x,y=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t;g=math.atan2(b[1]-a[1],b[0]-a[0]);k=5+w*1.3;s.d.polygon([(x+k*math.cos(g),y+k*math.sin(g)),(x+k*math.cos(g+2.5),y+k*math.sin(g+2.5)),(x+k*math.cos(g-2.5),y+k*math.sin(g-2.5))],fill=c);nx+=arrow
                acc+=l
    def text(s,x,z,t,sz=18,c=(30,26,22),bg=(255,252,244,215),an='lt',raw=False,lead=None):
        X,Y=(x,z) if raw else s.p(x,z);ls=t.split('\n');w=max(font(sz).getlength(l) for l in ls);h=len(ls)*sz*1.22
        if 'm' in an[0]:X-=w/2
        if 'r'==an[0]:X-=w
        if 'm'==an[1]:Y-=h/2
        if 'b'==an[1]:Y-=h
        if lead:q=s.p(*lead);s.d.line([(X+w/2,Y+h/2),q],fill=(40,30,20,220),width=2);s.d.ellipse([q[0]-4,q[1]-4,q[0]+4,q[1]+4],fill=(40,30,20,255))
        if bg:s.d.rectangle([X-4,Y-2,X+w+4,Y+h+1],fill=bg)
        for i,l in enumerate(ls):s.d.text((X,Y+i*sz*1.22),l,font=font(sz),fill=c)
    def rect(s,cx,cz,w,l,a,fill,out=(30,20,15,255),wd=2):
        c,n=math.cos(a),math.sin(a);P=[s.p(cx+u*c+v*n,cz-u*n+v*c) for u,v in((-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2))];s.d.polygon(P,fill=fill);s.d.line(P+[P[0]],fill=out,width=wd);return P
    def grid(s,st=20):
        x0,z0,x1,z1=s.b
        for x in range(int(math.ceil(x0/st)*st),int(x1)+1,st):q=s.p(x,z0);s.d.line([q,(q[0],q[1]-6)],fill=(60,60,60,255),width=2);s.d.text((q[0]-14,q[1]-22),str(x),font=font(13),fill=(60,60,60))
        for z in range(int(math.ceil(z0/st)*st),int(z1)+1,st):q=s.p(x0,z);s.d.line([q,(q[0]-6,q[1])],fill=(60,60,60,255),width=2);s.d.text((q[0]-36,q[1]-7),str(z),font=font(13),fill=(60,60,60))
    def scale(s,X,Y,m=20):
        w=m*s.sc;s.d.rectangle([X,Y,X+w/2,Y+7],fill=(30,30,30));s.d.rectangle([X+w/2,Y,X+w,Y+7],fill=(250,250,250),outline=(30,30,30));s.d.text((X+w+8,Y-6),f'{m}m',font=font(16),fill=(30,30,30));s.d.polygon([(X+w+70,Y+10),(X+w+80,Y-20),(X+w+90,Y+10)],fill=(30,30,30));s.d.text((X+w+74,Y-40),'北',font=font(16),fill=(30,30,30))
if __name__=='__main__':
    z=np.load(L.HERE+'/land.npz');m=Map(z['h'].astype(float),L.BX,5,pad=(44,30,0,0));m.grid();out=sys.argv[1]
    for q in L.H:m.rect(q[1],q[2],q[3],q[4],math.radians(q[5]),(180,60,40,90))
    m.im.save(out)
