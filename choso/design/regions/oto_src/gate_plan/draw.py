from plan import *
print(len(P),'軒',len(R),'道')
FONT='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'; ff=lambda s:ImageFont.truetype(FONT,s)
# ---- 地面へ重ねる：区画の床 → 道
own=np.full((N,N),-1); over=[]; BASEH=H.copy()
def ypath(P_,x,z): b,s,_=seg_d(np.array([x]),np.array([z]),P_); return float(along(P_,s)[0,2]),float(b[0])
for i,p in enumerate(P):
    f=np.array(p['front']).mean(0)
    if p['y'] is None:
        c=[(ypath(q[1],*f)[1]-q[2]/2,ypath(q[1],*f)[0]) for q in R]+[(0 if mask(a[1])[int((f[1]-Z0)/G),int(np.clip((f[0]-X0)/G,0,N-1))] else 1e9 if min(np.hypot(*(np.array(a[1])-f).T))>9 else .4,a[2]) for a in A]; p['y']=min(c)[1]+.15
    m=mask(p['poly']); m0=m&(own>=0)
    if m0.sum()*G*G>1.: over.append((p['name'],[P[k]['name'] for k in set(own[m0])],round(m0.sum()*G*G,1)))
    own[m&(own<0)]=i; p['a']=m.sum()*G*G; H[m]=p['y']
road=np.full((N,N),-1); ry=np.zeros((N,N))
for i,(n,q,w,k) in enumerate(R):
    b,s,_=seg_d(XX,ZZ,q); m=(b<=w/2)&(road<0); road[m]=i; ry[m]=along(q,s[m])[:,2]
sq=np.full((N,N),-1)
for i,(n,q,y) in enumerate(A): m=mask(q); sq[m]=i; ry[m]=y
RD=(road>=0)|(sq>=0); bl=RD&(own>=0); ro=[]
for i in set(own[bl]):
    a=(bl&(own==i)).sum()*G*G
    if a>1.2: ro.append((P[i]['name'],[R[k][0] for k in set(road[bl&(own==i)]) if k>=0],round(a,1)))
own[RD]=-1; H[RD]=ry[RD]
XD=np.zeros((N,N),bool)       # 広場・段々・段（人の歩く所）
def flat(q,y,cut=True):
    m=mask(q); H[m]=y; XD[m]=1
    if cut: own[m]=-1
m=mask(WALK); b,s_,_=seg_d(XX,ZZ,[(-56.55,651.85),(-58.5,640.25)]); L_=length([(-56.55,651.85),(-58.5,640.25)]); st=np.interp(XX*0+ZZ,[628,640,652],[42.95,42.75,42.4]); H[m]=(st+1.6*np.clip(np.minimum(s_,L_-s_)/2.6,0,1))[m]; own[m]=-1; XD[m]=1
cx,cz,Rb,nb_,rs,tr=BOWL; d_=np.hypot(XX-cx,ZZ-cz); m=d_<Rb; H[m]=42.95-rs*np.minimum(np.floor((Rb-d_[m])/tr)+1,nb_); XD[m]=1; own[m]=-1
for n,q,y in DAN: flat(q,y)
for n,a,b_,w,st in RAMP:
    b,s_,_=seg_d(XX,ZZ,[a,b_]); e=np.hypot(XX-a[0],ZZ-a[1]); t=((XX-a[0])*(b_[0]-a[0])+(ZZ-a[1])*(b_[1]-a[1]))/math.dist(a[:2],b_[:2])**2; m=(b<w/2)&(t>=0)&(t<=1); H[m]=a[2]+(b_[2]-a[2])*t[m]; XD[m]=1; own[m]=-1
gap=(XX>-44)&(XX<-36.5)&(ZZ>576)&(ZZ<605)&~XD&(H<50); gap&=~RD; H[gap]=np.where(ZZ[gap]>602.9,50.1,62.3)
b,s_,_=seg_d(XX,ZZ,CANAL); CM=(b<CANW/2)&(ZZ<609.6)&(ZZ>583.6)
own[CM]=-1; H[CM]=H[CM]*0+np.interp(ZZ[CM],[584,609.4],[43.65,42.95])-CAND; XD[CM]=0
if __name__=='__main__': print('区画の重なり',over); print('道に食い込む',ro)
S=12; SS=2; ML,MT=60,96   # 1m=12px、二倍で描いて縮める
def canvas(w=None,h=None): return Image.new('RGB',((w or int(150*S)+ML+430)*SS,(h or int(150*S)+MT+70)*SS),(250,247,240))
def px(x,z): return ((ML+(x-X0)*S)*SS,(MT+(z-Z0)*S)*SS)
def newer(D):
    for n,q,y in DAN: D.polygon([px(*v) for v in q],fill=tuple(int(v) for v in tint(np.array(float(y)))),outline=(60,40,30)); c=np.array(q).mean(0); text(D,*px(*c),f'{n} {y:.1f}',10,(20,60,120),'mm') if '踊り場' not in n else None
    D.polygon([px(*v) for v in WALK],fill=(226,204,160),outline=(60,40,30)); text(D,*px(-57.5,646),'高い歩道 +1.6',9,(20,60,120),'mm')
    for n,a,b_,w,st in RAMP:
        a2,b2=np.array(a[:2]),np.array(b_[:2]); L_=math.dist(a2,b2); t=(b2-a2)/L_; nn=np.array([-t[1],t[0]])*w/2; D.polygon([px(*(a2+nn)),px(*(b2+nn)),px(*(b2-nn)),px(*(a2-nn))],fill=(236,224,200),outline=(60,40,30))
        if st: [D.line([px(*(a2+t*k-nn)),px(*(a2+t*k+nn))],fill=(120,100,80),width=SS) for k in np.arange(.4,L_,.6)]
        else: arrow(D,px(*b2),px(*a2),(150,60,30),2)
    cx,cz,Rb,nb_,rs,tr=BOWL
    for k in range(nb_): r=Rb-k*tr; D.ellipse([px(cx-r,cz-r),px(cx+r,cz+r)],fill=(214-10*k,206-10*k,184-10*k),outline=(60,40,30))
    D.ellipse([px(cx-1.1,cz-1.1),px(cx+1.1,cz+1.1)],fill=(70,110,150),outline=(20,20,20)); text(D,*px(cx,cz-3.2),'沈む座 -1.2m',11,(20,60,120),'mm')
    D.line([px(*v) for v in CANAL],fill=(110,160,190),width=int(CANW*S*SS)); T=TOW; D.rectangle([px(T['x0'],T['z0']),px(T['x1'],T['z1'])],fill=(120,110,104),outline=(20,20,20)); D.rectangle([px(T['x0']+1.2,T['z0']+1.2),px(T['x1']-1.2,T['z1']-1.2)],fill=(236,224,200)); c=((T['x0']+T['x1'])/2,(T['z0']+T['z1'])/2); D.rectangle([px(c[0]-1.15,c[1]-1.15),px(c[0]+1.15,c[1]+1.15)],fill=(120,110,104)); text(D,*px(*c),'回り段',10,(255,255,255),'mm')
    for a,b_,w in(SA,SB): D.line([px(*a[:2]),px(*b_[:2])],fill=(236,224,200),width=int(w*S*SS)); [D.line([px(x,a[1]-w/2),px(x,a[1]+w/2)],fill=(120,100,80),width=SS) for x in np.arange(min(a[0],b_[0]),max(a[0],b_[0]),.6)]
def bridges(D,lab=True):
    for n,a,b,y,w,u in BR:
        a,b=np.array(a),np.array(b); t=(b-a)/math.dist(a,b); nn=np.array([-t[1],t[0]])*w/2; q=[px(*(a+nn)),px(*(b+nn)),px(*(b-nn)),px(*(a-nn))]; ov=Image.new('RGBA',D._image.size,(0,0,0,0)); ImageDraw.Draw(ov).polygon(q,fill=(40,110,120,120)); D._image.paste(Image.alpha_composite(D._image.convert('RGBA'),ov).convert('RGB')); D.line(q+[q[0]],fill=(10,80,90),width=3*SS)
        if lab: c=(a+b)/2; text(D,*px(*c),f'{n} {y:.0f}m',12,(0,70,80),'mm',(235,250,250))
def text(D,x,y,s,z=13,c=(30,30,30),an='la',box=None): 
    if box: b=D.textbbox((x,y),s,font=ff(z*SS),anchor=an); D.rectangle([b[0]-4,b[1]-3,b[2]+4,b[3]+3],fill=box)
    D.text((x,y),s,font=ff(z*SS),fill=c,anchor=an)
def up(a,order=0): 
    from scipy.ndimage import zoom
    return np.asarray(Image.fromarray(a.astype('f4')).resize((150*S*SS,150*S*SS),Image.BILINEAR if order else Image.NEAREST))
STOP=[(26,(188,200,186)),(43,(206,214,192)),(52,(222,221,190)),(62,(236,224,184)),(66,(236,208,164)),(74,(228,188,144)),(82,(214,166,126)),(88,(196,146,112)),(110,(182,134,108))]
def tint(h): 
    k=[q[0] for q in STOP]; return np.stack([np.interp(h,k,[q[1][i] for q in STOP]) for i in range(3)],-1)
def terrain(h,cont=2.,dark=True):
    hh=up(h,1); im=tint(hh); gz,gx=np.gradient(h,G); st=np.hypot(gx,gz); s2=up(st,1); im=im*np.where(s2>1.3,.52,1)[...,None]
    if dark: sh=up(np.clip(1-.10*(gx-gz),.75,1.18),1); im=im*sh[...,None]
    a=np.floor(hh/cont); e=(a!=np.roll(a,1,0))|(a!=np.roll(a,1,1)); im[e&(s2<=1.3)]*=.72; b=np.floor(hh/10); e=(b!=np.roll(b,1,0))|(b!=np.roll(b,1,1)); im[e]*=.55
    return Image.fromarray(im.clip(0,255).astype('u1'))
def frame(I,title,sub):
    D=ImageDraw.Draw(I); text(D,ML*SS,14*SS,title,26); text(D,ML*SS,54*SS,sub,14,(90,80,70))
    for x in range(-150,1,10):
        a=px(x,Z0); D.line([a,(a[0],a[1]-8*SS)],fill=(80,80,80),width=SS); 
        if x%30==0: text(D,a[0],a[1]-9*SS,f'x {x}',10,(80,80,80),'mb')
    for z in range(540,691,10):
        a=px(X0,z); D.line([a,(a[0]-8*SS,a[1])],fill=(80,80,80),width=SS)
        if z%30==0: text(D,a[0]-10*SS,a[1],f'{z}',10,(80,80,80),'rm')
    D.rectangle([px(X0,Z0),px(X1,Z1)],outline=(60,60,60),width=2*SS)
    x,y=px(-148,688); D.line([(x,y),(x+20*S*SS,y)],fill=(20,20,20),width=4*SS); text(D,x+20*S*SS+8*SS,y,'20m',13,an='lm')
    x,y=ML*SS+150*S*SS+30*SS,(MT+40)*SS; D.polygon([(x,y-26*SS),(x-9*SS,y),(x+9*SS,y)],fill=(20,20,20)); text(D,x,y+4*SS,'北（丘の上）',12,an='ma'); return D
def dash(D,pts,c,w,on=10,offp=7):
    for a,b in zip(pts[:-1],pts[1:]):
        L=math.dist(a,b); n=max(1,int(L/((on+offp)*SS)))
        for i in range(n): t0=i/n; t1=t0+on/(on+offp)/n; D.line([(a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0),(a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1)],fill=c,width=int(w*SS))
def arrow(D,a,b,c,w=2,h=9):
    D.line([a,b],fill=c,width=int(w*SS)); t=math.atan2(b[1]-a[1],b[0]-a[0]); 
    D.polygon([b]+[(b[0]-h*SS*math.cos(t+k),b[1]-h*SS*math.sin(t+k)) for k in(.42,-.42)],fill=c)
def wall_gate(D):
    for x in(-98.2,-86.3,-74.3,-45.7,-33.8): D.rectangle([px(x-6,666.4),px(x+6,669.2)],fill=(92,84,80),outline=(40,36,34))
    for x in(-65.4,-54.6): a,b=px(x-3.1,665.5),px(x+3.1,672); D.ellipse([a,b],fill=(80,72,70),outline=(30,30,30))
    for x,z,r in((-104,672,4.2),(-14,674,3.8)): a,b=px(x-r,z-r),px(x+r,z+r); D.rectangle([a,b],fill=(80,72,70),outline=(30,30,30))
    text(D,*px(-60,676),'最初の門',14,(140,30,20),'ma',(250,247,240))
def seps(line): return [px(q[0],q[1]) for q in line]
def note(D,rows,x=None,y=MT+110,z=13,w=390):
    x=(x or ML+150*S+22); 
    for r in rows:
        if r is None: y+=10; continue
        c=(30,30,30); 
        if isinstance(r,tuple): sw,r=r; D.rectangle([x*SS,(y+2)*SS,(x+18)*SS,(y+15)*SS],fill=sw,outline=(60,60,60)); tx=x+25
        else: tx=x
        # 折り返し
        ln=''; 
        for ch in r:
            if ff(z).getlength(ln+ch)>w-(tx-x): text(D,tx*SS,y*SS,ln,z,c); y+=z+6; ln=''
            ln+=ch
        text(D,tx*SS,y*SS,ln,z,c); y+=z+7
    return y
OUT=os.path.dirname(os.path.abspath(__file__))+'/out'; os.makedirs(OUT,exist_ok=True)
def save(I,n): I=I.resize((I.width//SS,I.height//SS),Image.LANCZOS); I.save(f'{OUT}/{n}.png'); print(n,I.size)
def roads(D,labels=True,col=(247,240,222)):
    pass
FLC={0:(225,225,215),1:(246,232,198),2:(244,220,176),3:(238,204,154),4:(230,184,132),5:(216,156,112),6:(196,124,92),7:(170,92,70)}
def lots(D,lab=True,z=11):
    for i,p in enumerate(P):
        q=[px(*a) for a in p['poly']]; D.polygon(q,fill=FLC[p['fl']]); D.line(q+[q[0]],fill=(70,40,30),width=3*SS)
    for i,p in enumerate(P):
        f=np.array(p['front']); c=f.mean(0); t=(f[1]-f[0])/np.hypot(*(f[1]-f[0])); a,b=c-t*.6,c+t*.6; D.line([px(*a),px(*b)],fill=(190,30,20),width=6*SS)
        if lab: m=np.array(p['poly']).mean(0); m=(np.array(p['poly'][0])+p['poly'][len(p['poly'])//2 if len(p['poly'])<5 else 2]+p['poly'][-1]+p['poly'][-2])/4; text(D,*px(*m),p['name'],z,(40,20,10),'mm'); text(D,px(*m)[0],px(*m)[1]+(z+3)*SS,f"{p['fl']}階 {p['y']:.0f}→{topy(p):.0f}m",9,(110,60,40),'mm')

def yards():
    """残った地面を、いちばん近い家の裏庭にする（高さが2m以内、9m以内）"""
    from scipy.ndimage import distance_transform_edt
    free=(own<0)&~RD&(ZZ<661)&(XX>-150); lab=np.full((N,N),-1); g=mask([(-150,555),(0,540),(0,661),(-150,661)])
    for i,p in enumerate(P):
        if p['row'] in('門外','塀下','岩倉'): continue
    d,(a,b)=distance_transform_edt(own<0,return_indices=True); o=own[a,b]; y=np.array([p['y'] for p in P])[np.clip(o,0,None)]; ok=free&(d*G<9)&(abs(H-y)<2.1)&(o>=0); lab[ok]=o[ok]; return lab
