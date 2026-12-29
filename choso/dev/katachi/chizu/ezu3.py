# 地図の絵（三度目、docs/71 §7）：古い紙に、顔料と墨で描いた地図。色は抑え、濃淡は広く。土地の中の違い（草・湿り・塩・岩）を本物の世界の値から塗る
#  使い方：ezu3.py <段 0|1|2> <縦,横> …  段0＝全体 4096²、段1＝8192²、段2＝全体 1024² 一枚
import numpy as np, json, sys, os, zlib
from scipy import ndimage as nd
from PIL import Image, ImageDraw
Q=os.path.dirname(os.path.abspath(__file__)); N=2561; f32=np.float32
H=np.load(Q+'/h.npy',mmap_mode='r'); MI=np.load(Q+'/michi.npy',mmap_mode='r')
MZ=np.fromfile(Q+'/zai.json.mizu',f32).reshape(1281,1281); TO=np.fromfile(Q+'/zai.json.tochi',np.uint8).reshape(641,641); Z=None
p=Q+'/hiro.npz'
if not os.path.exists(p):
    e=np.frombuffer(zlib.decompress(open(Q+'/../ot/assets/world/eco.bin','rb').read(),-15),np.uint8); n=1281*1281; E=[nd.gaussian_filter(e[k*n:(k+1)*n].reshape(1281,1281).astype(f32)/255,1.2) for k in (0,1,2,3)]
    H4=np.array(H[::2,::2],f32); np.savez(p,W=E[0],S=E[1],D=E[2],J=E[3],a=nd.gaussian_filter(H4,3.2),b=nd.gaussian_filter(H4,8),c=nd.gaussian_filter(H4,22))
B=np.load(p); G4={k:B[k] for k in B.files}
NO=np.random.default_rng(7).random((1024,1024)).astype(f32); NO2=nd.gaussian_filter(NO,1,mode='wrap'); NO2=(NO2-NO2.min())/(NO2.max()-NO2.min())
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(x,y,s,o=0): return nd.map_coordinates(NO,[(y/s+o*91.3)%1024,(x/s+o*37.7)%1024],order=1,mode='wrap')
def fbm(x,y,s,o=0): return noise(x,y,s,o)*.5+noise(x,y,s*.47,o+1)*.27+noise(x,y,s*.21,o+2)*.15+noise(x,y,s*.09,o+3)*.08
A3=lambda *v: np.array(v,f32)
#        海の骸       森            都            火葬          喉            嶺            島
TI=np.array([[213,197,160],[164,159,118],[198,170,118],[158,122,99],[138,136,132],[211,210,200],[188,180,132]],f32)
KU=np.array([[142,116,84],[92,84,58],[140,104,66],[92,62,50],[80,74,74],[120,124,130],[116,104,72]],f32)
KUSA=np.array([[142,134,86],[98,100,64],[136,122,70],[112,88,60],[96,100,88],[164,168,160],[126,128,72]],f32)
KSA=np.array([.45,1,.6,.35,.4,.25,.85],f32) # 草の効き
def yaku(lv,J,I):
    S=[.8,1.6,.2][lv]; P=1024; M=[56,72,20][lv]; n=P+2*M; k=1/S
    xs=(I*P-M+np.arange(n)+.5)*k; ys=(J*P-M+np.arange(n)+.5)*k; X,Y=np.meshgrid(xs.astype(f32),ys.astype(f32))
    y0,y1=int(max(0,ys[0]//2-10)),int(min(N,ys[-1]//2+11)); x0,x1=int(max(0,xs[0]//2-10)),int(min(N,xs[-1]//2+11))
    def U(A,s): R=np.array(A[y0:y1,x0:x1],f32); return nd.map_coordinates(nd.gaussian_filter(R,s) if s else R,[np.clip(Y/2-y0,0,y1-y0-1.01),np.clip(X/2-x0,0,x1-x0-1.01)],order=1)
    g4=lambda A: nd.map_coordinates(A,[np.clip(Y/4,0,1279.9),np.clip(X/4,0,1279.9)],order=1)
    gr=lambda A:(lambda g:(g[1],g[0]))(np.gradient(A,k)); mix=lambda C,a,c: C*(1-a[...,None])+c*a[...,None]
    h=U(H,[.9,.7,2.2][lv]); gx,gy=gr(h); sf=np.hypot(gx,gy); ha,hb,hc=[g4(G4[q]) for q in 'abc']
    w=g4(MZ); umi=nd.binary_opening(h<w,iterations=[1,2,1][lv]); ld=~umi
    W,So,D,Ji=[g4(G4[q]) for q in 'WSDJ']; f1=fbm(X,Y,330,1); f2=fbm(X,Y,96,5); f3=fbm(X,Y,26,9)
    # 土地の色：境は水彩のにじみで溶ける
    wx=(fbm(X,Y,260,20)-.5)*420; wy=(fbm(X,Y,260,30)-.5)*420; T=TO[np.clip((Y+wy)/8,0,640).astype(int),np.clip((X+wx)/8,0,640).astype(int)]; bl=lambda A: np.stack([nd.gaussian_filter(A[T][...,c],22*S) for c in range(3)],-1)
    C=bl(TI); Kc=bl(KU); Ks=bl(KUSA); ka=nd.gaussian_filter(KSA[T],22*S)
    C=C*(.80+.40*f1)[...,None]*(.93+.14*f2)[...,None]
    veg=sm(.10,.62,np.sqrt(np.clip(W*D,0,1))*1.05+(f2-.5)*.55); veg*=ka*sm(1.0,.45,sf); C=mix(C,veg*.78,Ks*(.86+.28*f3)[...,None])
    shi=sm(.55,.9,W+(f3-.5)*.4)*sm(14,2,h-w); C=mix(C,shi*.40,A3(112,120,104)); C=mix(C,sm(.62,.95,So+(f2-.5)*.5)*.34*(1-ka*.6),A3(230,220,192))
    iwa=sm(.32,.85,sf+(f3-.5)*.35); C=mix(C,iwa*.55,Kc*1.22)
    for f,a in ((f1,.10),(f2,.07)): C=C*(1-a*np.exp(-((f-.52)/.012)**2)*ld)[...,None] # 顔料の乾いた縁
    # 陰影：光は左上。大・中・小の三つを重ねる。明るい所は紙の色、陰は焦げ茶
    li=lambda A,c:(lambda g: np.tanh((g[0]+g[1])*c))(gr(A)); L=li(hc,2.6)*.46+li(hb,1.7)*.44+li(ha,1.2)*.42+np.tanh((gx+gy)*.7)*.30
    tani=np.clip((hc-hb)/26,-.5,1); s=np.clip(-L,0,1.2)+np.clip(tani,0,1)*.35; l=np.clip(L,0,1.2); take=sm(20,330,hb)
    C=mix(C,np.clip(s*.60,0,.80),A3(62,46,36)); C=mix(C,np.clip(l*.40+take*.10,0,.52),A3(246,232,198))
    # 崖：斜面を下る太い筆の跡。面はにじませ、上の縁にだけ墨
    ck=sm([.95,1.0,.62][lv],[1.5,1.6,1.05][lv],sf); gn=sf+1e-4; ux,uy=gx/gn,gy/gn; nx=nd.map_coordinates(NO2,[(np.arange(n)[:,None]*.62+J*P*.62)%1024+np.zeros((1,n)),(np.arange(n)[None]*.62+I*P*.62)%1024+np.zeros((n,1))],order=1,mode='wrap'); jj,ii=np.mgrid[0:n,0:n].astype(f32); acc=np.zeros((n,n),f32); px,py=ii.copy(),jj.copy(); R=[8,12,5][lv]
    for sg in (1,-1):
        px,py=ii.copy(),jj.copy()
        for q in range(R): a=np.clip(px,0,n-1.01); b=np.clip(py,0,n-1.01); acc+=nd.map_coordinates(nx,[b,a],order=1); ia,ib=a.astype(int),b.astype(int); px+=sg*ux[ib,ia]; py+=sg*uy[ib,ia]
    acc=(acc-acc.mean())/(acc.std()+1e-6); fude=sm(-.4,1.5,acc); C=mix(C,ck*.58,Kc*(.92+.30*np.clip(L,-1,1))[...,None]); C=mix(C,ck*fude*.42,A3(48,34,28)); C=mix(C,ck*sm(-.3,-1.5,acc)*.26*(L>-.2),A3(236,216,176)); C=mix(C,sm(.42,.95,sf)*(1-ck)*fude*.20,A3(66,50,38))
    lap=-nd.gaussian_laplace(h,[1.7,2.4,1.2][lv]); hut=np.clip(nd.maximum_filter(ck,3)-ck,0,1); C=mix(C,nd.gaussian_filter(np.where(lap>.02,hut,0).astype(f32),.55)*1.25*ld*(.55+.6*f3),A3(38,27,22))
    # 海：くすんだ青緑。岸に沿う彫りの線と、紙の目
    de=nd.distance_transform_edt(umi)*k; dl=nd.distance_transform_edt(ld)*k; dp=np.clip(de/[230,150,300][lv],0,1)**.7; wa=A3(142,152,138)*(1-dp[...,None])+A3(74,92,94)*dp[...,None]; wa=wa*(.80+.40*f1)[...,None]*(.95+.10*f3)[...,None]; wv=(fbm(X,Y,60,11)-.5)
    for r,a in ((7,.46),(15,.34),(26,.24),(40,.16),(58,.10)): r=r*[1.5,1,3][lv]; wa=mix(wa,np.clip([1.15,1.5,1][lv]-np.abs(de+wv*r*.5-r)/k,0,1)*a*(.5+f3),A3(40,52,54))
    nami=noise(X*.35,Y*2.2,16,40); wa=mix(wa,sm(.80,.93,nami)*.16*dp,A3(176,186,172)); C=np.where(umi[...,None],wa,C)
    C=mix(C,np.where(ld,np.exp(-dl/[10,7,22][lv])*.42,0),A3(236,222,184)); C=mix(C,np.clip([1.35,1.9,1.05][lv]-np.minimum(np.where(umi,de,99),np.where(ld,dl,99))/k,0,1)*.88,A3(36,28,24))
    # 道
    m=(U(MI,.8)+(noise(X,Y,9,21)-.5)*.07)*ld; C=mix(C,np.clip((m-[.30,.32,.26][lv])*[5,7,5][lv],0,1)*[.44,.55,.22][lv],A3(70,50,34)); C=mix(C,np.clip((m-[.46,.50,.40][lv])*[7,10,5][lv],0,1)*[.90,.94,.62][lv],A3(236,218,176)*(.92+.14*f3)[...,None] if False else A3(232,214,172))
    global Z
    if Z is None: Z=json.load(open(Q+'/zai.json'))
    q=2 if lv!=2 else 3; new=lambda: Image.new('L',(n*q,n*q),0); ox,oy=I*P-M,J*P-M; tr=lambda a,b:(((a+2560)*S-ox)*q,((b+2560)*S-oy)*q); lim=n*q; lw=[2,3,1][lv]; A=lambda v: np.asarray(v.resize((n,n),Image.BOX),f32)/255
    # 草木：草の濃い所に、小さな梢を散らす。本物の木は大きく
    kl,ki,kh,kn=new(),new(),new(),new(); KL,KI,KH,KN=[ImageDraw.Draw(v) for v in (kl,ki,kh,kn)]; st=[11,6.6,34][lv]; L9=[]; mori=veg*(.35+1.25*sm(.30,.70,fbm(X,Y,58,70)))*(.6+.8*noise(X,Y,15,71))
    for gj in range(int(ys[0]//st),int(ys[-1]//st)+1):
        for gi in range(int(xs[0]//st),int(xs[-1]//st)+1):
            r1,r2,r3=NO[gj%1024,gi%1024],NO[(gj+313)%1024,(gi+97)%1024],NO[(gj+71)%1024,(gi+611)%1024]; x=(gi+r1*1.3-.15)*st; y=(gj+r2*1.3-.15)*st; a=int(x*S-ox); b=int(y*S-oy)
            if 2<a<n-2 and 2<b<n-2 and ld[b,a] and m[b,a]<.2 and ck[b,a]<.3:
                if mori[b,a]>.44+.30*r3: L9.append((y,x,(.42+.95*((r1*7.3+r3*3.1)%1)**1.6+.35*max(0,mori[b,a]-.6))*[4.7,3.5,15][lv]*S*q,0))
                elif lv!=2 and shi[b,a]>.6 and r3>.88: u,v=a*q,b*q; c=[5,7][lv]; [KN.line([(u-c*(1-o*.3),v+o*4),(u+c*(1-o*.3),v+o*4)],fill=120,width=1) for o in (0,1,2)]
                elif lv==1 and r3>.94 and veg[b,a]<.15: KN.point([(a*q,b*q),(a*q+1,b*q)],fill=170)
    if lv!=2: L9+= [(z+2560,x+2560,min(max(r*S*q*.55,[4.6,8][lv]),[9,19][lv]),1) for x,z,r,_ in Z['K']]
    for y,x,e,t in sorted(L9):
        u,v=(x*S-ox)*q,(y*S-oy)*q
        if not(-30<u<lim+30 and -30<v<lim+30): continue
        KL.ellipse((u-e*.7,v-e*.2,u+e*1.5,v+e*.75),fill=255); c=(u-e,v-e*1.25,u+e,v+e*.45); KI.ellipse(c,fill=255); KH.ellipse(c,fill=0); KH.ellipse((u-e*.84,v-e*1.14,u+e*.22,v-e*.26),fill=120+int((x*13+y*7)%1*135) if t==0 else 235); KN.arc(c,-30,200,fill=[130,170,60][lv],width=1)
    lo=ld.astype(f32); C=mix(C,A(kl)*.34*lo,A3(48,38,30)); kk=A(ki); C=mix(C,kk*.80*lo,Ks*.62); C=mix(C,A(kh)*.46*lo,Ks*1.22+18); C=mix(C,A(kn)*.62*lo,A3(38,32,24))
    # 建物：斜め上から見た小さな絵。壁と屋根。岩は面を二つ
    if lv!=2:
        ka_,kb,ya,yh,im=[new() for _ in range(5)]; KA,KB,YA,YH,D=[ImageDraw.Draw(v) for v in (ka_,kb,ya,yh,im)]; so=[3,5][lv]; BB=[]
        for g in Z['B']:
            c=[tr(g[0],g[1])] if len(g)==3 else [tr(g[a],g[a+1]) for a in (0,2,4,6)]
            if not all(-60<u<lim+60 and -60<v<lim+60 for u,v in c): continue
            BB.append((max(v for _,v in c),c,g))
        for x,z,r in Z['R']:
            u,v=tr(x,z); r=r*S*q*.7
            if r>=5.5 and -40<u<lim+40 and -40<v<lim+40: BB.append((v+r*.4,(u,v,r),None))
        for _,c,g in sorted(BB,key=lambda t:t[0]):
            if g is None:
                u,v,r=c; j=(int(u*7+v*13)&7)/7; pt=[(u-r,v+r*.35),(u-r*.72,v-r*(.28+.2*j)),(u-r*.12,v-r*.74),(u+r*.52,v-r*(.5-.2*j)),(u+r*.95,v+r*.38),(u+r*.1,v+r*.56)]; KA.ellipse((u-r*.6,v-r*.1,u+r*1.5,v+r*.75),fill=170); KB.polygon(pt,fill=150); YA.polygon(pt,fill=0); YH.polygon(pt,fill=0); D.polygon(pt,fill=0); KB.polygon([pt[2],pt[3],pt[4],pt[5]],fill=235); D.line(pt+[pt[0]],fill=215,width=max(1,lw-1)); D.line([pt[2],pt[5]],fill=120,width=1); continue
            if len(g)==3:
                u,v=c[0]; r=max(g[2]*S*q,1.5); t=min(r*1.6,[7,13][lv]); KA.ellipse((u-r+so,v-r*.6+so,u+r+so*2.2,v+r+so),fill=230); KB.rectangle((u-r,v-t,u+r,v),fill=205); KB.ellipse((u-r,v-r*.6,u+r,v+r*.6),fill=205); YA.ellipse((u-r,v-t-r*.6,u+r,v-t+r*.6),fill=255); D.ellipse((u-r,v-t-r*.6,u+r,v-t+r*.6),outline=235,width=1); D.line([(u-r,v-t),(u-r,v)],fill=200,width=1); D.line([(u+r,v-t),(u+r,v)],fill=200,width=1); continue
            wd=max(max(u for u,_ in c)-min(u for u,_ in c),max(v for _,v in c)-min(v for _,v in c))
            if wd<3: continue
            t=min(wd*.55,[8,15][lv]); tp=[(u,v-t) for u,v in c]; KA.polygon([(u+so*1.6,v+so*.7) for u,v in c],fill=230)
            for a in range(4):
                p0,p1=c[a],c[(a+1)%4]; wl=[p0,p1,(p1[0],p1[1]-t),(p0[0],p0[1]-t)]; KB.polygon(wl,fill=175 if (p0[0]+p1[0])/2<sum(u for u,_ in c)/4 else 235); YA.polygon(wl,fill=0); YH.polygon(wl,fill=0); D.polygon(wl,fill=0); D.line(wl+[wl[0]],fill=190,width=max(1,lw-1))
            YA.polygon(tp,fill=255); m0,m1=((tp[0][0]+tp[3][0])/2,(tp[0][1]+tp[3][1])/2),((tp[1][0]+tp[2][0])/2,(tp[1][1]+tp[2][1])/2); YH.polygon([tp[0],tp[1],m1,m0] if tp[0][1]+tp[1][1]<tp[2][1]+tp[3][1] else [tp[3],tp[2],m1,m0],fill=255); D.line(tp+[tp[0]],fill=245,width=max(1,lw-1)); D.line([m0,m1],fill=170,width=1)
        C=mix(C,A(ka_)*.44,A3(40,30,24)); kb=A(kb); C=mix(C,np.minimum(kb*1.5,1)*.90,A3(196,180,148)*(1.16-.72*kb)[...,None]); C=mix(C,A(ya)*.90,A3(142,96,68)*(.86+.28*f3)[...,None]); C=mix(C,A(yh)*.46,A3(206,158,112)); C=mix(C,A(im)*.84,A3(38,27,22))
    # 紙：繊維・染み・折り目
    fi=NO[(np.arange(n)*2+J*P)%1024][:,(np.arange(n)*2+I*P)%1024]-.5; C=C*(1+.045*fi+.05*(noise(X*3,Y*.5,14,50)-.5))[...,None]; C=C*(1-.13*sm(.60,.80,fbm(X,Y,420,60)))[...,None]
    for A_ in (X,Y): d=np.abs((A_+640)%1280-640)/k; C=C*(1-np.exp(-(d/1.6)**2)*.13-np.exp(-(d/9)**2)*.05)[...,None]
    g=C@A3(.3,.59,.11); C=g[...,None]+(C-g[...,None])*.92; C=C*A3(1.0,.985,.945)
    o=np.clip(C[M:-M,M:-M],0,255).astype(np.uint8); os.makedirs(Q+f'/out3/{lv}',exist_ok=True); Image.fromarray(o).save(Q+f'/out3/{lv}/{J}_{I}.webp',quality=[82,78,88][lv],method=5)
if __name__=='__main__':
    lv=int(sys.argv[1])
    for a in sys.argv[2:]: j,i=map(int,a.split(',')); yaku(lv,j,i)
