# 空の大陸の地図の絵（docs/90）：地上の絵（ezu3.py）と同じ紙・顔料・墨・光（左上）・細かさ。紙の目と海の雑音は、地上と同じ式を北へ続けて引くので、境で切れない
#  使い方：sora.py <材料の所> <出す所> <段 0|1|2|k> <縦,横> …　段0＝0.8点/m（縦 -1〜-3 × 横 0〜3）、段1＝1.6点/m（縦 -1〜-5 × 横 0〜7）、段2＝全体一枚、k＝地上の絵の上へ重ねる影と雲（透ける）
#  座標：X＝世界x+2560、Y＝世界z+2560（空は負）。都の中の z ＝ Y−2560+3120 ＝ Y+560
import numpy as np, json, sys, os, ctypes, subprocess
from scipy import ndimage as nd
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__)); Q=sys.argv[1]; OUT=sys.argv[2]; f32=np.float32; GW,GN=2561,1441; YT=-2880 # 材料の上の端の Y
so=Q+'/sora_e.so'
if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(HERE+'/sora_e.c'): subprocess.check_call(['gcc','-O3','-ffast-math','-shared','-fPIC',HERE+'/sora_e.c','-o',so+str(os.getpid()),'-lm']); os.replace(so+str(os.getpid()),so)
CE=ctypes.CDLL(so)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
A3=lambda *v: np.array(v,f32)
NO=np.random.default_rng(7).random((1024,1024)).astype(f32); NO2=nd.gaussian_filter(NO,1,mode='wrap'); NO2=(NO2-NO2.min())/(NO2.max()-NO2.min())
def noise(x,y,s,o=0): return nd.map_coordinates(NO,[(y/s+o*91.3)%1024,(x/s+o*37.7)%1024],order=1,mode='wrap')
def fbm(x,y,s,o=0): return noise(x,y,s,o)*.5+noise(x,y,s*.47,o+1)*.27+noise(x,y,s*.21,o+2)*.15+noise(x,y,s*.09,o+3)*.08
rd=lambda n,t,*s: np.fromfile(Q+'/'+n,t).reshape(*s)
G=nd.gaussian_filter
# ---- 広い所の下ごしらえ（一度だけ）
def shita():
    p=Q+'/hiro.npz'
    if os.path.exists(p): return np.load(p)
    h=rd('h.f32',f32,GN,GW); ki=rd('kishi.f32',f32,GN,GW); ok=(h>-900)&(ki>0); ix=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); hf=h[ix[0],ix[1]]; ku=rd('ku.u8',np.uint8,GN,GW,6)[ix[0],ix[1]]; hi=rd('hi.u8',np.uint8,GN,GW)[ix[0],ix[1]] # 陸の外は、いちばん近い陸の値（にじませる時に、外の 0 を拾うと黒い筋が出る）
    Z=json.load(open(Q+'/zai.json')); xx,zz=np.meshgrid(np.arange(0,GW,2)*2.-2560,np.arange(0,GN,2)*2.-2320); H4=hf[::2,::2].astype(f32)
    # 都の床：無い所は、いちばん近い床
    yu=np.full(H4.shape,-999.,f32)
    for x,z,w,l,a,y0,y1 in Z['plat']:
        c,s=np.cos(a),np.sin(a); X=xx-x; ZZ=zz-z; lx=X*c-ZZ*s; lz=X*s+ZZ*c; i=(abs(lx)<=w+2)&(abs(lz)<=l+2); v=y0+(y1-y0)*np.clip(lz/l*.5+.5,0,1); yu[i]=np.maximum(yu[i],v[i])
    # 床の上に地面が出ている所は地面
    ari=yu>-900; iy=nd.distance_transform_edt(~ari,return_distances=False,return_indices=True); d=nd.distance_transform_edt(~ari)*4; ft=yu[iy[0],iy[1]]; m=((zz>-345)&(H4<-30))|(d<30); ft=np.where(ari|m,ft,H4); w=G((ari|m).astype(f32),6); ba=G(ft,12)*w+G(ft,2)*(1-w)
    # 大陸の下へ落ちる影・雲
    ke=ok[::2,::2]; de=nd.distance_transform_edt(~ke)*4; pk=np.pad(ke,((0,140),(0,0))); kt=nd.binary_closing(np.pad(pk,60),nd.generate_binary_structure(2,1),iterations=34)[60:-60,60:-60]; kage=G(kt.astype(f32),13); sukima=G((kt&~pk).astype(f32),5)[:ke.shape[0]]
    L=np.fromfile(Q+'/chijou.f32',f32).reshape(400,2561)>-.55; g=np.zeros((GN+399,GW),bool); g[GN-1:]=L; umi=nd.distance_transform_edt(~g)[:GN+60]*2
    kei=G(np.hypot(*np.gradient(G(H4,3.2),4)),1.5); np.savez(p,kei=kei,kage=kage,sukima=sukima,ku=ku,hi=hi,hf=hf,ld=ok,ki=ki,H4=H4,a=G(H4,3.2),b=G(H4,8),c=G(H4,22),ba=ba.astype(f32),yu=yu,de=de.astype(f32),umi=umi.astype(f32)); return np.load(p)
B={k:v for k,v in shita().items()}; ZA=json.load(open(Q+'/zai.json'))
KU6=B['ku']; HI=B['hi']; MI=rd('michi.f32',f32,GN,GW); TRI=np.memmap(Q+'/tri.f32',f32,mode='r').reshape(-1,11)
#        焼け野        日除けの里     影の境         影の谷         峰             縁             都の石
TI=np.array([[206,182,142],[182,172,128],[178,164,108],[122,127,122],[206,203,196],[176,164,132],[208,191,152]],f32)
KC=np.array([[136,102,72],[128,104,74],[118,94,60],[72,74,78],[112,110,110],[118,98,74],[128,104,80]],f32)
KS=np.array([[132,120,80],[106,108,68],[122,118,66],[74,88,78],[136,140,130],[118,116,72],[110,112,70]],f32)
KSA=np.array([.30,.85,1.,.75,.25,.6,.35],f32)
YRO=A3(96,82,72); KAGO=(240,430) # 影の落ちる先（m）：高い所に浮く分だけ、岸から離す
def taiyou(X,Y,S):
    "岩・雲・影の濃さ。広い所から引く"
    g=lambda A,x,y,o=1: nd.map_coordinates(A,[np.clip((y-YT)/4,0,A.shape[0]-1.01),np.clip(x/4,0,A.shape[1]-1.01)],order=o)
    de=g(B['de'],X,Y); kg=sm(.12,.80,g(B['kage'],X-KAGO[0]+(fbm(X,Y,240,81)-.5)*150,Y-KAGO[1]+(fbm(X,Y,200,82)-.5)*120))*(.80+.30*fbm(X*.4,Y*1.4,70,80))
    # 雲：大陸のまわりを回り込む、寝かせた筆。塊（mo）と筆の筋（su）
    wx=(fbm(X,Y,520,83)-.5)*520; wy=(fbm(X,Y,430,84)-.5)*220; mo=fbm(X*.42+wx*.42,Y*1.35+wy,210,85); hen=np.exp(-((de-170)/230)**2)*.95+np.exp(-((de-620)/420)**2)*.30; ku=sm(.58-.18*hen,.86-.18*hen,mo)*np.clip(hen*1.25,0,1)
    su=fbm(X*.34+wx*.30,Y*1.15+wy*1.0,62,86)*.62+noise(X*.10+wx*.16,Y*1.1+wy*.9,13,87)*.38
    su_=g(B['sukima'],X,Y); return de,kg,np.maximum(ku*(1-sm(-330,-90,Y)),sm(.20,.7,su_)*.92*(1-sm(-200,-60,Y))),su
def yaku(lv,J,I,Hpx=1024):
    S=[.8,1.6,.2][lv]; P=1024; M=[56,72,20][lv]; W=P+2*M; n=(Hpx+2*M,W); k=1/S
    oy=J*P+P-Hpx if lv!=2 else -Hpx; xs=(I*P-M+np.arange(n[1])+.5)*k; ys=(oy-M+np.arange(n[0])+.5)*k; X,Y=np.meshgrid(xs.astype(f32),ys.astype(f32))
    pt=[(Y-YT)/2,X/2]
    def U(A,s,o=1):
        y0,y1=int(np.clip((ys[0]-YT)//2-12,0,GN-2)),int(np.clip((ys[-1]-YT)//2+13,2,GN)); x0,x1=int(np.clip(xs[0]//2-12,0,GW-2)),int(np.clip(xs[-1]//2+13,2,GW)); R=np.asarray(A[y0:y1,x0:x1],f32); return nd.map_coordinates(G(R,s) if s else R,[np.clip(pt[0]-y0,0,R.shape[0]-1.01),np.clip(pt[1]-x0,0,R.shape[1]-1.01)],order=o)
    g4=lambda A: nd.map_coordinates(A,[np.clip((Y-YT)/4,0,A.shape[0]-1.01),np.clip(X/4,0,A.shape[1]-1.01)],order=1)
    gr=lambda A:(lambda g:(g[1],g[0]))(np.gradient(A,k)); mix=lambda C,a,c: C*(1-a[...,None])+c*a[...,None]
    f1=fbm(X,Y,330,1); f2=fbm(X,Y,96,5); f3=fbm(X,Y,26,9); q=2 if lv!=2 else 3
    # ==== 海：地上と同じ式。岸は地上の北の岸だけ
    um=nd.map_coordinates(B['umi'],[np.clip((Y-YT)/2,0,B['umi'].shape[0]-1.01),np.clip(X/2,0,GW-1.01)],order=1); dp=np.clip(um/[230,150,300][lv],0,1)**.7; C=A3(142,152,138)*(1-dp[...,None])+A3(74,92,94)*dp[...,None]; C=C*(.80+.40*f1)[...,None]*(.95+.10*f3)[...,None]; wv=(fbm(X,Y,60,11)-.5)
    for r,a in ((7,.46),(15,.34),(26,.24),(40,.16),(58,.10)): r=r*[1.5,1,3][lv]; C=mix(C,np.clip([1.15,1.5,1][lv]-np.abs(um+wv*r*.5-r)/k,0,1)*a*(.5+f3),A3(40,52,54))
    nami=noise(X*.35,Y*2.2,16,40); C=mix(C,sm(.80,.93,nami)*.16*dp,A3(176,186,172))
    de,kg,ku,su=taiyou(X,Y,S); C=mix(C,kg*.50,A3(26,36,40))
    kumo=lambda C,a: mix(mix(C,a*(.30+.46*sm(.34,.66,su)),A3(190,191,174)),a*sm(.47,.30,su)*.15,A3(84,96,94)); C=kumo(C,ku)
    has=(de.min()<230)
    if has:
        # ==== 岩の下側：南から見た崖。下るほど霞む
        def ras(tri,ue,ma,sg,kage,qq=q):
            w,hh=n[1]*qq,n[0]*qq; Yb=np.full((hh,w),-2000,f32); D=np.zeros((hh,w),f32); N=np.zeros((hh,w,3),np.int8); Mt=np.full((hh,w),255,np.uint8); K=np.zeros((hh,w),np.uint16); p=lambda A:A.ctypes.data_as(ctypes.c_void_p); t=np.ascontiguousarray(tri,f32); ba=B['ba']; c=ctypes.c_float
            CE.nuru(p(t),ctypes.c_long(len(t)),p(ba),ba.shape[1],ba.shape[0],c(-2560),c(-2320),c(S*qq),c((I*P-M)*qq),c((oy-M-YT*S)*qq),w,hh,c(ue),c(ma),c(sg),kage,p(Yb),p(D),p(N),p(Mt),p(K)); return Yb,D,N,Mt,K
        ds=lambda A: A.reshape(n[0],q,n[1],q).mean((1,3)).astype(f32)
        s=rd('sita.f32',f32,361,641); eb=B['ba'][::2,::2][:361,:641]; dr=np.where(s<900,(eb-s)*1.12,0); seki=np.maximum(-30-(np.arange(361)[:,None]*8.-2880),4); x1=np.arange(641)*8.; e1=lambda s_,o: noise(x1,x1*0+7.3,s_,o); gi=np.clip(.34+.85*(1-np.abs(2*e1(62,41)-1))**1.6*(.55+.45*e1(150,42))+.34*e1(21,43),0,1.12)[None]; dr=seki*(1-np.exp(-dr/seki*1.3))*gi; # 裾：柱ごとに長さを変え、ぎざぎざに終わらせる
        s=np.where((s<900)|nd.binary_dilation(s<900,np.ones((3,3))),eb-dr/1.12,999.); jj,ii=np.mgrid[0:360,0:640]; v=lambda a,b:(np.stack([(ii+b)*8.-2560,s[jj+a,ii+b],(jj+a)*8.-2320],-1)); use=(s[jj,ii]<900)&(s[jj+1,ii]<900)&(s[jj,ii+1]<900)&(s[jj+1,ii+1]<900); a,b,c,d=[v(*o)[use] for o in ((0,0),(1,0),(0,1),(1,1))]; zz=np.zeros((len(a),2)); T=np.concatenate([np.concatenate([a,b,c,zz],1),np.concatenate([c,b,d,zz],1)]).astype(f32)
        Yb,D,N,_,_=ras(T,1,1,1.12,0,1); yu9,yu8=(noise(X,Y,13,71)-.5)*9*S*sm(6,40,-D),(noise(X,Y,17,72)-.5)*7*S*sm(6,40,-D); jy,ix9=np.mgrid[0:n[0],0:n[1]]; at9=(np.clip(np.rint(jy+yu9),0,n[0]-1).astype(int),np.clip(np.rint(ix9+yu8),0,n[1]-1).astype(int)); Yb,D,N=Yb[at9],D[at9],N[at9]; iw=(Yb>-1900); fu=-D; jr,ir=np.mgrid[0:n[0],0:n[1]]; ldm=U(B['ki'],.6)>0; riku9=lambda d: nd.map_coordinates(B['ki'],[np.clip((Y-np.maximum(fu,0)*1.12-d-YT)/2,0,GN-1.01),pt[1].clip(0,GW-1.01)],order=1)>0; iw&=riku9(1)|riku9(9); # 元の陸は全体の図で見る（升の中だけで見ると、升の境で岩が切れる）
        nx=N[...,0]/127.
        # 岸との間の細かい欠けを、近くの岩で埋める
        e=int(18*S)|1; pad=np.pad(iw|ldm,e); fill=(nd.minimum_filter(nd.maximum_filter(pad.astype(np.uint8),e),e)>0)[e:-e,e:-e]&~iw&~ldm; far_=nd.distance_transform_edt(~iw,return_indices=True)[1] if iw.any() else None
        if far_ is not None: nx=np.where(fill,nx[far_[0],far_[1]],nx); fu=np.where(fill,np.minimum(fu[far_[0],far_[1]],20),fu); D=np.where(fill,-fu,D); iw=iw|fill
        dep=np.clip(fu/420,0,1); tex=noise(X*1.7+f3*30,Y*.35,7,88); tex2=noise(X*.6,Y*.12,9,89)
        nx=G(np.where(iw,nx,0),[5,9,2][lv]); su9=noise(X*1.15+(f3-.5)*9,Y*.20+wv*4,5.5,88); su8=noise(X*.45+wv*8,Y*.10,8,89); Cr=A3(130,108,86)*(.74+.42*sm(.45,-.45,nx))[...,None]*(.84+.32*su8)[...,None]; Cr=mix(Cr,sm(.52,.82,su9)*.42,A3(50,38,31)); Cr=mix(Cr,sm(.40,.18,su9)*.24,A3(226,206,168)); Cr=mix(Cr,sm(.10,.85,dep*1.4)*.34,A3(44,38,36)); Cr=mix(Cr,dep*.55,A3(80,90,88)); Ed=np.clip(np.hypot(*[nd.sobel(np.where(iw,D,-420),a) for a in (0,1)])/900,0,1); Cr=mix(Cr,sm(.45,1.0,Ed)*.45*(.5+f3),A3(40,31,27)); C=np.where(iw[...,None],Cr,C); fr=np.clip(nd.binary_dilation(iw,iterations=1).astype(f32)-iw,0,1); C=mix(C,fr*.6*(1-dep),A3(40,31,27))
        C=kumo(C,ku*iw*.9*sm(.12,.4,dep)+0) # 裾に雲がかかる
        # ==== 陸。ここから下は ezu3.py と同じ手
        # 岩の棚：地上の山は段（dan）で刻まれている。空の山は滑らかな斜面なので、絵の上でだけ高さへ棚を刻み、地上と同じ筆・同じ墨がそのまま乗るようにする（棚の位置は飾り。大きな形は本物のまま）
        h=U(B['hf'],[.9,1.0,2.2][lv],3); mc_=U((B['hf']<-55).astype(f32),4); P9=[27,24,64][lv]; hiro=sm(.16,.55,g4(B['kei'])); h9=h+(fbm(X,Y,150,73)-.5)*34+(f3-.5)*5; k9=np.floor(h9/P9); r9=h9/P9-k9; h=h+(P9*(k9+sm(.36,.66,r9))-h9)*hiro*(1-mc_)*(.45+.55*sm(.36,.56,fbm(X,Y,90,74))); ya=sm(.30,.70,mc_)*(1-(g4(B['yu'])>-900)); i9=fbm(X,Y*1.25,150,78)*88; k9=np.floor(i9/11); r9=i9/11-k9; h=h+ya*(11*(k9+sm(.30,.62,r9))-20)*sm(.34,.50,fbm(X,Y,110,79)); gx,gy=gr(h); sf=np.hypot(gx,gy); ha,hb,hc=[g4(B[o]) for o in 'abc']; ld=U(B['ki'],.6)>0
        wa_,wb_=(fbm(X,Y,210,20)-.5)*170,(fbm(X,Y,210,30)-.5)*120; w6=np.stack([G(nd.map_coordinates(KU6[...,e].astype(f32),[np.clip(pt[0]+wb_/2,0,GN-1),np.clip(pt[1]+wa_/2,0,GW-1)],order=1),[9,14,3][lv])/255 for e in range(6)],-1); mach=U((B['hf']<-55).astype(f32),6); w7=np.concatenate([w6*(1-mach[...,None]),mach[...,None]],-1); w7=np.clip(w7+(noise(X,Y,150,90)-.5)[...,None]*.25*(w7>.02),0,None); w7/=w7.sum(-1,keepdims=True)+1e-4
        L=w7@TI; Kc=w7@KC; Ks=w7@KS; ka=w7@KSA; L=L*(.80+.40*f1)[...,None]*(.93+.14*f2)[...,None]; yk,sa,skk,tn,mn=[w7[...,e] for e in range(5)]; hi=nd.map_coordinates(HI.astype(f32),[np.clip(pt[0]+(noise(X,Y,34,77)-.5)*8,0,GN-1),np.clip(pt[1]+(noise(X,Y,34,76)-.5)*8,0,GW-1)],order=1)/255
        veg=sm(.30,.72,f2*.7+f1*.45+skk*.35+tn*.16)*ka*sm(1.0,.45,sf); L=mix(L,veg*.74,Ks*(.86+.28*f3)[...,None])
        # 焼け野：硝子になった砂の白い帯と、焦げ
        L=mix(L,yk*sm(.56,.74,fbm((X+Y)*.7071*1.0,(X-Y)*.7071*.35,150,91))*.42,A3(240,228,196)); L=mix(L,yk*sm(.60,.78,fbm((X-Y)*.5,(X+Y)*1.2,120,92))*.30,A3(134,92,64)); yuki=mn*sm(80,200,h+(f2-.5)*90)*sm(1.35,.55,sf); L=mix(L,yuki*.62,A3(238,236,226)); L=mix(L,tn*sm(.55,.8,f2)*.30,A3(170,184,180))
        iwa=sm(.32,.85,sf+(f3-.5)*.35); L=mix(L,iwa*.55,Kc*1.22)
        for f,a in ((f1,.10),(f2,.07)): L=L*(1-a*np.exp(-((f-.52)/.012)**2))[...,None]
        li=lambda A,c:(lambda g: np.tanh((g[0]+g[1])*c))(gr(A)); Lt=li(hc,2.6)*.46+li(hb,1.7)*.44+li(ha,1.2)*.42+np.tanh((gx+gy)*.7)*.30
        tani=np.clip((hc-hb)/26,-.5,1); s_=np.clip(-Lt,0,1.2)+np.clip(tani,0,1)*.35; l=np.clip(Lt,0,1.2); take=sm(20,330,hb); L=mix(L,np.clip(s_*.60,0,.80),A3(62,46,36)); L=mix(L,np.clip(l*.40+take*.10,0,.52),A3(246,232,198))
        L=mix(L,mach*.62,A3(66,62,56)*(.72+.56*fbm(X*.8,Y*1.5,60,93))[...,None]); L=mix(L,mach*sm(.50,.62,fbm(X*.7,Y*2.0,46,94))*.40,A3(44,38,34)); L=mix(L,mach*sm(.52,.72,fbm(X*.5+wa_*.5,Y*1.3,150,95))*.50,A3(168,170,156))
        # 永久の影：冷たい薄墨。縁は筆でにじむ
        hie=np.clip(tn+mn,0,1); L=mix(L,(1-hi)*(1-mach)*(.20+.16*hie+.10*f2),A3(62,50,40)*(1-hie)[...,None]+A3(50,54,60)*hie[...,None]); L=mix(L,np.exp(-((hi-.5)/.22)**2)*.10*skk,A3(60,44,30))
        ck=sm([.95,1.0,.62][lv],[1.5,1.6,1.05][lv],sf); gn=sf+1e-4; ux,uy=gx/gn,gy/gn; nx_=nd.map_coordinates(NO2,[(np.arange(n[0])[:,None]*.62+oy*.62)%1024+np.zeros((1,n[1])),(np.arange(n[1])[None]*.62+I*P*.62)%1024+np.zeros((n[0],1))],order=1,mode='wrap'); jj,ii=np.mgrid[0:n[0],0:n[1]].astype(f32); acc=np.zeros(n,f32); R=[8,12,5][lv]
        for sg in (1,-1):
            px,py=ii.copy(),jj.copy()
            for _ in range(R): a=np.clip(px,0,n[1]-1.01); b=np.clip(py,0,n[0]-1.01); acc+=nd.map_coordinates(nx_,[b,a],order=1); ia,ib=a.astype(int),b.astype(int); px+=sg*ux[ib,ia]; py+=sg*uy[ib,ia]
        acc=(acc-acc.mean())/(acc.std()+1e-6); fude=sm(-.4,1.5,acc); L=mix(L,ck*.58,Kc*(.92+.30*np.clip(Lt,-1,1))[...,None]); L=mix(L,ck*fude*.42,A3(48,34,28)); L=mix(L,ck*sm(-.3,-1.5,acc)*.26*(Lt>-.2),A3(236,216,176)); L=mix(L,sm(.42,.95,sf)*(1-ck)*fude*.20,A3(66,50,38))
        lap=-nd.gaussian_laplace(h,[1.7,2.4,1.2][lv]); hut=np.clip(nd.maximum_filter(ck,3)-ck,0,1); L=mix(L,np.clip(G(np.where(lap>.02,hut,0).astype(f32),.55)*1.25*(.55+.6*f3),0,.74),A3(38,27,22))
        lo=ld.astype(f32); C=np.where(ld[...,None],L,C); dl=nd.distance_transform_edt(ld)*k; du=nd.distance_transform_edt(~ld)*k
        C=mix(C,np.where(ld,np.exp(-dl/[10,7,22][lv])*.42,0)*(1-mach),A3(236,222,184)); C=mix(C,np.clip([1.35,1.9,1.05][lv]-np.minimum(np.where(ld,99,du),np.where(ld,dl,99))/k,0,1)*.88,A3(36,28,24))
        # 水
        new=lambda: Image.new('L',(n[1]*q,n[0]*q),0); X0,Y0=I*P-M,oy-M; tr=lambda x,z:(((x+2560)*S-X0)*q,((z-560)*S-Y0)*q); arr=lambda v: np.asarray(v.resize((n[1],n[0]),Image.BOX),f32)/255; lw=[2,3,1][lv]
        mi=new(); D_=ImageDraw.Draw(mi)
        hw=np.zeros(n,bool); XX,ZZ=X-2560,Y+560
        for x,z,y,r,e in [(*t,1.) for t in ZA['tama']]+[(ZA['ike'][0],ZA['ike'][1],ZA['ike'][3],ZA['ike'][2]+27,.745)]: hw|=(np.hypot(XX-x,(ZZ-z)/e)<r*(1.12+.5*(fbm(X,Y,34,96)-.5)))&(h<y+.15)
        for Lw in ZA['nagare']:
            for i9,(a,b) in enumerate(zip(Lw,Lw[1:])): e=max((a[3]+b[3])*S*q*1.05,[2.6,2.6,1.2][lv]*q)*min(1,.25+.15*min(i9,len(Lw)-2-i9)); p0,p1=tr(*a[:2]),tr(*b[:2]); D_.line([p0,p1],fill=255,width=int(e+.5)); [D_.ellipse((u-e/2,v_-e/2,u+e/2,v_+e/2),fill=255) for u,v_ in (p0,p1)]
        mz=np.maximum(arr(mi),G(hw.astype(f32),.8))*lo; mb=mz>.5; dm=nd.distance_transform_edt(mb)*k; WA=A3(132,146,136)*(1-np.clip(dm/60,0,1)[...,None]**.7)+A3(84,104,106)*np.clip(dm/60,0,1)[...,None]**.7; WA=WA*(.86+.28*f1)[...,None]
        for r,a in ((7,.46),(15,.34),(26,.24)): WA=mix(WA,np.clip([1.15,1.5,1][lv]-np.abs(dm+wv*r*.5-r)/k,0,1)*a*(.5+f3),A3(40,52,54))
        C=mix(C,sm(.25,.75,mz),WA); C=mix(C,np.clip([1.2,1.6,.9][lv]-np.abs(np.where(mb,dm,nd.distance_transform_edt(~mb)*k))/k,0,1)*.70*(mb.any()),A3(44,40,36))
        # 道
        md=nd.map_coordinates(MI,[np.clip(pt[0]+(fbm(X,Y,110,22)-.5)*16,0,GN-1),np.clip(pt[1]+(fbm(X,Y,110,23)-.5)*16,0,GW-1)],order=1)+(noise(X,Y,9,21)-.5)*1.5-.8; wd=[3.4,3.0,5.][lv]; m=ld&(mz<.3); C=mix(C,np.clip((wd+1.2*k-md)/k,0,1)*m*[.44,.55,.22][lv],A3(70,50,34)); C=mix(C,np.clip((wd-md)/k+.3,0,1)*m*[.90,.94,.62][lv],A3(232,214,172)); mn_=(md<wd+3)
        # 草木
        kl,ki,kh,kn,kc=new(),new(),new(),new(),new(); KL,KI,KH,KN,KP=[ImageDraw.Draw(v) for v in (kl,ki,kh,kn,kc)]; st=[11,6.6,34][lv]; L9=[]; mori=veg*(.35+1.25*sm(.30,.70,fbm(X,Y,58,70)))*(.6+.8*noise(X,Y,15,71)); yu=g4(B['yu'])>-900
        for gj in range(int(ys[0]//st),int(ys[-1]//st)+1):
            for gi in range(int(xs[0]//st),int(xs[-1]//st)+1):
                r1,r2,r3=NO[gj%1024,gi%1024],NO[(gj+313)%1024,(gi+97)%1024],NO[(gj+71)%1024,(gi+611)%1024]; x=(gi+r1*1.3-.15)*st; y=(gj+r2*1.3-.15)*st; a=int(x*S-X0); b=int(y*S-Y0)
                if 2<a<n[1]-2 and 2<b<n[0]-2 and ld[b,a] and not mn_[b,a] and ck[b,a]<.3 and mz[b,a]<.1 and not yu[b,a] and dl[b,a]>6 and mori[b,a]>.44+.30*r3: L9.append((y,x,(.42+.95*((r1*7.3+r3*3.1)%1)**1.6+.35*max(0,mori[b,a]-.6))*[4.7,3.5,15][lv]*S*q,0))
        TK=[]
        if lv!=2:
            lim=lambda r: min(max(r*S*q*.55,[4.6,8][lv]),[9,19][lv])
            for kd,(r,ty) in dict(momi=(3.4,2),kasa=(4.2,1),minoki=(3.8,1),yabu=(1.5,0),shida=(1.3,0),kinoko=(1.6,4),kareki=(3,3)).items():
                for x,z,s9,_,a in ZA['S'].get(kd,[]):
                    if ty==0: L9.append((z-560,x+2560,r*s9*S*q*[1.1,.9][lv],0))
                    elif ty==3: TK.append((x,z,s9))
                    else: L9.append((z-560,x+2560,lim(r*s9) if ty!=4 else max(1.4,r*s9)*S*q*.8,ty))
        for y,x,e,t in sorted(L9):
            u,v_=(x*S-X0)*q,(y*S-Y0)*q
            if not(-30<u<n[1]*q+30 and -30<v_<n[0]*q+30): continue
            KL.ellipse((u-e*.7,v_-e*.2,u+e*1.5,v_+e*.75),fill=255); c=(u-e,v_-e*1.25,u+e,v_+e*.45)
            if t==2: c=(u-e*.72,v_-e*1.7,u+e*.72,v_+e*.35); p=[(u-e*.8,v_+e*.2),(u,v_-e*1.9),(u+e*.8,v_+e*.2)]; KI.polygon(p,fill=255); KH.polygon(p,fill=0); KH.polygon([p[0],p[1],(u-e*.1,v_+e*.2)],fill=150); KN.line(p+[p[0]],fill=[150,190,60][lv],width=1); continue
            if t==4: KP.ellipse((u-e,v_-e*.9,u+e,v_+e*.3),fill=255); KN.ellipse((u-e,v_-e*.9,u+e,v_+e*.3),outline=170); continue
            KI.ellipse(c,fill=255); KH.ellipse(c,fill=0); KH.ellipse((u-e*.84,v_-e*1.14,u+e*.22,v_-e*.26),fill=120+int((x*13+y*7)%1*135) if t==0 else 235); KN.arc(c,-30,200,fill=[130,170,60][lv],width=1)
        for x,z,s9 in TK: # 枯れ木：日に背を向けて傾いだ墨の枝と、長い影
            u,v_=tr(x,z); e=s9*[5.5,5][lv]*S*q; KN.line([(u,v_),(u-e*.35,v_-e)],fill=225,width=max(1,lw-1)); KN.line([(u-e*.15,v_-e*.45),(u-e*.75,v_-e*.75)],fill=205,width=1); KN.line([(u-e*.22,v_-e*.6),(u+e*.25,v_-e*.95)],fill=205,width=1); KL.line([(u,v_),(u-e*.9,v_+e*.55)],fill=150,width=max(1,lw-1))
        C=mix(C,arr(kl)*.34*lo,A3(48,38,30)); kk=arr(ki); C=mix(C,kk*.80*lo,Ks*.62); C=mix(C,arr(kh)*.46*lo,Ks*1.22+18); C=mix(C,arr(kc)*.85*lo,A3(206,200,178)*(.8+.3*f3)[...,None]); C=mix(C,arr(kn)*.62*lo,A3(38,32,24))
        # ==== 建物：本当の形を、南から斜めに見下ろした小さな絵に。壁は暗い石、屋根は赤土、日の当たる側を明るく、墨の縁
        if True:
            tri=TRI; Yk,Dk,_,_,_=ras(tri,0,1,0,1); Yb,D,N,Mt,K=ras(tri,.52,44.,.34,0); ari=Yb>-1900; ny=N[...,1]/127.; nx=N[...,0]/127.; f=np.repeat(np.repeat(f3,q,0),q,1)[...,None]
            # 床か：斜めに起こした分だけ下の、本当の床の高さと比べる（ならした足もとの高さだけで見ると、広い庭に丸い継ぎ目が出る）
            yu0=np.where(B['yu']>-900,B['yu'],-300); yuka0=np.zeros(Yb.shape,bool)
            for A_ in (yu0,nd.maximum_filter(yu0,3),nd.minimum_filter(yu0,3)): yuka0|=np.abs(np.repeat(np.repeat(nd.map_coordinates(A_,[np.clip((Y-YT)/4,0,A_.shape[0]-1),np.clip(X/4,0,A_.shape[1]-1)],order=0),q,0),q,1)-Yb)<1.6
            yane=(np.isin(Mt,[5])|((ny>.35)&(ny<.94)&(D>5)&~np.isin(Mt,[15,2])))&(ny>.2); kin=np.isin(Mt,[3,21])&(D>3); ha=np.isin(Mt,[13,24,25]); yuka=(ny>=.6)&~yane; miz=np.isin(Mt,[12,23]); kabe=~yuka&~yane; ter=np.isin(Mt,[20])
            kb=np.where(nx<-.25,175/255,np.where(nx>.25,250/255,225/255))[...,None]; CB=np.where(yuka[...,None],A3(222,204,162)*(.90+.18*f),A3(196,180,148)*(1.22-.72*kb)); CB=np.where((yuka&(D<-12))[...,None],A3(150,130,104),CB); lit=(nx*.8+N[...,2]/127.*.45)<0; ko=(((K.astype(np.int64)//10)*2654435761+(K%10)*97)%1000/1000.)[...,None]; huru=np.where(K%10==1,sm(.52,.60,ko[...,0]),.35*(K==0))[...,None]; CR=(A3(142,96,68)*(1-huru*.8)+A3(134,116,92)*huru*.8)*(.86+.28*f)*(.86+.26*((ko*7.3)%1)); CR=np.where(lit[...,None],CR*.54+A3(206,158,112)*.46,CR); CB=np.where(yane[...,None],CR,CB); CB=np.where((kin&(ny>.1))[...,None],np.where(lit[...,None],A3(222,182,104),A3(166,124,66)),CB); CB=np.where((ha&yuka)[...,None],np.where(((K%10==2)&(D>12))[...,None],A3(160,146,106),A3(136,134,86))*(.82+.40*f),CB); CB=np.where(miz[...,None],A3(104,122,120),CB); CB=np.where((kabe&(D<0))[...,None],CB*(1-.35*np.clip(-D/90,0,1))[...,None],CB)
            kg_=(Dk>D+2.5)&(D<3)&yuka; CB=np.where(kg_[...,None],CB*.56+A3(40,30,24)*.44,CB)
            big=(D>5)&ari; far=nd.distance_transform_edt(~big)/(S*q); toori=sm(5,15,far)[...,None]; up=lambda A: np.repeat(np.repeat(A,q,0),q,1); up3=up; mo=up((.74+.34*f1+.30*(f2-.35)+.22*(f3-.45)+.07*(noise(X*.8,Y*.8,9,97)-.5)))[...,None]; yk_=(yuka&~ha&~miz&(yuka0|((D<3)&(D>-12))))[...,None]; CB=np.where(yk_,(A3(190,168,130)*(1-toori)+A3(212,192,151)*toori)*mo,CB)
            CB=np.where((yuka&~yk_[...,0]&(D>=3)&~ha&~miz)[...,None],A3(196,180,146)*(.80+.34*f),CB)
            huchi=g4(G((B['yu']>-900).astype(f32),6)); tsuchi=up(sm(1.0,.62,huchi)*sm(.34,.58,fbm(X,Y,60,62)+.10*(f3-.5)))[...,None]; CB=np.where(yk_,CB*(1-.40*tsuchi)+up3(Ks*.55+L*.45)*.40*tsuchi,CB); CB=np.where(yk_,CB*(1-.10*up(sm(.50,.66,fbm(X,Y,85,63)))[...,None]),CB)
            # 墨の縁：高さの段差と、面の折れ目
            YY=np.where(ari,Yb,-150); d1=np.maximum(np.abs(np.diff(YY,axis=0,prepend=YY[:1])),np.abs(np.diff(YY,axis=1,prepend=YY[:,:1]))); cl=yane*1+kabe*2+yuka*4+(kin*8); d2=(np.diff(cl,axis=0,prepend=cl[:1])!=0)|(np.diff(cl,axis=1,prepend=cl[:,:1])!=0); nn=N.astype(np.int16); d3=np.maximum(np.abs(np.diff(nn,axis=0,prepend=nn[:1])).max(-1),np.abs(np.diff(nn,axis=1,prepend=nn[:,:1])).max(-1)); ed=np.clip((d1-[2.6,1.7,6][lv])/3,0,1)*.95; ed=np.maximum(ed,d2*(D>2)*.55); ed=np.maximum(ed,(d3>70)*(D>3)*.40); ed=nd.maximum_filter(ed,2) if lv==1 else ed
            CB=CB*(1-(ed*[.62,.84,.40][lv])[...,None])+A3(38,27,22)*(ed*[.62,.84,.40][lv])[...,None]; wy9,wx9=[((noise(X,Y,o1,o2)-.5)*2.2+(noise(X,Y,7,o2+1)-.5)*1.0)*S*q*[1.0,.8,.5][lv] for o1,o2 in ((22,75),(24,77))]; up9=lambda A: np.repeat(np.repeat(A,q,0),q,1); jy,ix9=np.mgrid[0:Yb.shape[0],0:Yb.shape[1]]; at9=(np.clip(np.rint(jy+up9(wy9)),0,Yb.shape[0]-1).astype(int),np.clip(np.rint(ix9+up9(wx9)),0,Yb.shape[1]-1).astype(int)); CB=CB[at9]; ari=ari[at9]; aa=ds(ari); pre=np.stack([ds(CB[...,c]*ari) for c in range(3)],-1); C=C*(1-aa[...,None])+pre
            gk=np.maximum(ds(((Dk>3)&~ari).astype(f32)),.55*np.clip(G(ds(ari),[6,11,1.5][lv])*1.6-aa,0,1)*(1-aa)); C=mix(C,gk*.42*np.maximum(lo,0),A3(40,30,24))
        # 野の跡・岩・柱：ezu3 と同じ小さな絵
        if lv!=2:
            ka_,kb_,ya,yh,im=[new() for _ in range(5)]; KA,KB,YA,YH,DD=[ImageDraw.Draw(v) for v in (ka_,kb_,ya,yh,im)]; so=[3,5][lv]; BB=[]
            for kd in ('iwa0','iwa1','iwa2'):
                for x,z,s9,_,_ in ZA['S'].get(kd,[]):
                    r=s9*2.3*S*q*1.05
                    BB.append((z,x,'i',max(r,[3.6,5.0][lv]),0,0))
            for kd in ('hashira0','hashira1','hashira2'):
                for x,z,s9,_,_ in ZA['S'].get(kd,[]): BB.append((z,x,'h',max(s9*3.6*S*q,2),s9*22,0))
            for kd,x,z,a,r,h9 in ZA['ie']:
                if r*S*q<3.4: continue
                BB.append((z,x,'ich' if kd[:4]=='ichi' else 'b' if kd in('ie','koya','nunoya','honegumi','katayane','hora','hiyoke') else 't',r,a,h9))
            for z,x,ty,r,a,h9 in sorted(BB,key=lambda t:t[0]):
                u,v_=tr(x,z)
                if not(-60<u<n[1]*q+60 and -60<v_<n[0]*q+60): continue
                if ty=='i':
                    j=(int(u*7+v_*13)&7)/7; pt_=[(u-r,v_+r*.35),(u-r*.72,v_-r*(.28+.2*j)),(u-r*.12,v_-r*.74),(u+r*.52,v_-r*(.5-.2*j)),(u+r*.95,v_+r*.38),(u+r*.1,v_+r*.56)]; KA.ellipse((u-r*.6,v_-r*.1,u+r*1.5,v_+r*.75),fill=170); KB.polygon(pt_,fill=150); [o.polygon(pt_,fill=0) for o in (YA,YH,DD)]; KB.polygon([pt_[2],pt_[3],pt_[4],pt_[5]],fill=235); DD.line(pt_+[pt_[0]],fill=215,width=max(1,lw-1)); DD.line([pt_[2],pt_[5]],fill=120,width=1); continue
                if ty=='h':
                    t=min(a*.5*S*q,[14,26][lv]); KA.ellipse((u-r+so,v_-r*.6+so,u+r+so*2.2,v_+r+so),fill=230); KB.rectangle((u-r,v_-t,u,v_),fill=160); KB.rectangle((u,v_-t,u+r,v_),fill=235); [o.rectangle((u-r,v_-t,u+r,v_),fill=0) for o in (YA,YH,DD)]; KB.ellipse((u-r,v_-t-r*.5,u+r,v_-t+r*.5),fill=120); DD.rectangle((u-r,v_-t,u+r,v_),outline=210); DD.line([(u-r,v_-t*.5),(u+r,v_-t*.5)],fill=120); continue
                e=r*S*q*(.60 if ty=='b' else .5); cs,sn=np.cos(-a),np.sin(-a); c=[(u+(p_*cs-o_*sn)*e,v_+(p_*sn+o_*cs)*e*.9) for p_,o_ in ((-1,-.72),(1,-.72),(1,.72),(-1,.72))]; wd=max(max(p[0] for p in c)-min(p[0] for p in c),max(p[1] for p in c)-min(p[1] for p in c))
                if wd<3: continue
                t=min(wd*.55,[8,15][lv]); tp=[(p[0],p[1]-t) for p in c]; KA.polygon([(p[0]+so*1.6,p[1]+so*.7) for p in c],fill=230)
                for o in range(4): p0,p1=c[o],c[(o+1)%4]; wl=[p0,p1,(p1[0],p1[1]-t),(p0[0],p0[1]-t)]; KB.polygon(wl,fill=175 if (p0[0]+p1[0])/2<sum(p[0] for p in c)/4 else 235); [z9.polygon(wl,fill=0) for z9 in (YA,YH,DD)]; DD.line(wl+[wl[0]],fill=190,width=max(1,lw-1))
                m0,m1=((tp[0][0]+tp[3][0])/2,(tp[0][1]+tp[3][1])/2),((tp[1][0]+tp[2][0])/2,(tp[1][1]+tp[2][1])/2)
                if ty!='b': KB.polygon(tp,fill=120); DD.line(tp+[tp[0]],fill=230,width=max(1,lw-1)); continue
                YA.polygon(tp,fill=255); YH.polygon([tp[0],tp[1],m1,m0] if tp[0][1]+tp[1][1]<tp[2][1]+tp[3][1] else [tp[3],tp[2],m1,m0],fill=255); DD.line(tp+[tp[0]],fill=245,width=max(1,lw-1)); DD.line([m0,m1],fill=170,width=1)
            for X9,Y9,Z9,s9,x,y,z in ZA['kusari']: # 鎖：たるんだ破線
                (u0,v0),(u1,v1)=tr(x,z),tr(X9,Z9); l9=np.hypot(u1-u0,v1-v0); m9=max(2,int(l9/(2.2*q))); P9=[(u0+(u1-u0)*t,v0+(v1-v0)*t+np.sin(t*np.pi)*l9*.16) for t in np.linspace(0,1,m9*2)]; [DD.line(P9[i:i+2],fill=200,width=max(1,lw-1)) for i in range(0,len(P9)-1,2)]
            for x,z,r,h9,ue9 in [(x,z,max(s9*1.25,3)*S*q,0,0) for x,z,s9,_,_ in ZA['S'].get('kakera',[])]+[(o[0],o[2],o[4]*8.6*S*q,1,min(o[1]-float(h[int(np.clip((o[2]-560)*S-Y0,0,n[0]-1)),int(np.clip((o[0]+2560)*S-X0,0,n[1]-1))]),70)) for o in ZA['uki']]:
                u,v_=tr(x,z)
                if not(-200<u<n[1]*q+200 and -200<v_<n[0]*q+200): continue
                g9=np.random.default_rng(int(abs(x)*13+abs(z)*7)); N9=13; an=np.linspace(0,2*np.pi,N9,endpoint=False); R9=r*g9.uniform(.76,1.10,N9)
                if h9: KA.polygon([(u+ue9*.32*S*q+np.cos(t)*e*1.05,v_+ue9*.25*S*q+np.sin(t)*e*.62) for t,e in zip(an,R9)],fill=150); v_-=ue9*.18*S*q
                up=[(u+np.cos(t)*e,v_+np.sin(t)*e*.50) for t,e in zip(an,R9)]; ku9=g9.uniform(.75,1.35); sue=[(u+r*(.86-.172*i)*g9.uniform(.8,1.05),v_+r*ku9*(.30+.95*(1-abs(i-5)/5.5)**1.1*g9.uniform(.72,1.12))) for i in range(11)]; dn=[up[0]]+sue+[up[N9//2]]+up[N9//2+1:]
                [o.polygon(p,fill=0) for o in (YA,YH,DD) for p in (dn,)]; KB.polygon(dn,fill=215); KB.polygon([p for p in dn if p[0]<=u-r*.1]+[(u-r*.1,v_+r*ku9*1.0),(u-r*.1,v_)],fill=165) if r>4 else None; KB.polygon(up,fill=118)
                [DD.line([(a9:=u+r*g9.uniform(-.75,.8),v_+r*g9.uniform(.35,.5)),(a9*.9+u*.1+r*.05,v_+r*ku9*g9.uniform(.6,.95))],fill=110,width=1) for _ in range(int(min(9,r/2.2)))]
                DD.line(dn+[dn[0]],fill=205,width=max(1,lw-1),joint='curve'); DD.line(up[:N9//2+1],fill=130,width=1)
                if h9 and lv==1: [KI.ellipse((a9-3,b9-4,a9+3,b9+2),fill=0) for a9,b9 in up[:0]]
            for x,z,a,r in ZA['ko']: # 人の跡の小さな物：短い墨
                u,v_=tr(x,z); e=np.clip(r*S*q,1.6*q,4*q)*.75; o9,p9=np.cos(a)*e,-np.sin(a)*e*.8
                if -9<u<n[1]*q+9 and -9<v_<n[0]*q+9: KA.line([(u-o9+q,v_-p9+q),(u+o9+q,v_+p9+q)],fill=170,width=lw+1); DD.line([(u-o9,v_-p9),(u+o9,v_+p9)],fill=205,width=lw)
            C=mix(C,arr(ka_)*.44*lo,A3(40,30,24)); kb=arr(kb_); C=mix(C,np.minimum(kb*1.5,1)*.90,A3(196,180,148)*(1.16-.72*kb)[...,None]); C=mix(C,arr(ya)*.90,A3(142,96,68)*(.86+.28*f3)[...,None]); C=mix(C,arr(yh)*.46,A3(206,158,112)); C=mix(C,arr(im)*.84,A3(38,27,22))
    # 紙：繊維・染み・折り目（地上と同じ式の続き）
    fi=NO[(np.arange(n[0])*2+oy*(1 if lv!=2 else 1))%1024][:,(np.arange(n[1])*2+I*P)%1024]-.5; C=C*(1+.045*fi+.05*(noise(X*3,Y*.5,14,50)-.5))[...,None]; C=C*(1-.13*sm(.60,.80,fbm(X,Y,420,60)))[...,None]
    for A_ in (X,Y): d=np.abs((A_+640)%1280-640)/k; C=C*(1-np.exp(-(d/1.6)**2)*.13-np.exp(-(d/9)**2)*.05)[...,None]
    g=C@A3(.3,.59,.11); C=g[...,None]+(C-g[...,None])*.88; C=C*A3(1.0,.985,.945)
    o=np.clip(C[M:-M,M:-M],0,255).astype(np.uint8); os.makedirs(OUT+f'/{lv}',exist_ok=True); fn=OUT+(f'/{lv}/{-J}_{I}' if lv!=2 else '/all'); Image.fromarray(o).save(fn+'.png'); print(fn,flush=True)
def kasane():
    "地上の絵の上へ重ねる影（0.4点/m、Y 0〜480）と、まだ道の開かない都を包む雲（0.2点/m、大陸の絵と同じ広さ）"
    X,Y=np.meshgrid(((np.arange(2048)+.5)*2.5).astype(f32),((np.arange(192)+.5)*2.5).astype(f32)); g=lambda A,x,y: nd.map_coordinates(A,[np.clip((y-YT)/4,0,720),np.clip(x/4,0,1279.9)],order=1)
    x9,y9=X-KAGO[0]+(fbm(X,Y,240,81)-.5)*150,Y-KAGO[1]+(fbm(X,Y,200,82)-.5)*120; a=np.clip(sm(.12,.80,nd.map_coordinates(B['kage'],[np.clip((y9-YT)/4,0,B['kage'].shape[0]-1),np.clip(x9/4,0,1279.9)],order=1))*(.80+.30*fbm(X*.4,Y*1.4,70,80)),0,1)*.50*sm(478,400,Y)
    o=np.zeros((192,2048,4),np.uint8); o[...,:3]=(26,35,38); o[...,3]=np.clip(a*255,0,255); Image.fromarray(o).save(OUT+'/kage.png'); print('影',a.max(),a[-1].max())
    X,Y=np.meshgrid(((np.arange(1024)+.5)*5).astype(f32),((np.arange(576)+.5)*5-2880).astype(f32)); de,_,_,_=taiyou(X,Y,.2); wx=(fbm(X,Y,520,83)-.5)*520; wy=(fbm(X,Y,430,84)-.5)*220; mo=fbm(X*.5+wx*.4,Y*1.3+wy,230,98); su=fbm(X*.34+wx*.3,Y*1.15+wy,62,86); a=sm(260,20,de)*(.52+.40*sm(.36,.60,mo)); c=A3(150,154,142)*(1-sm(.32,.66,su))[...,None]+A3(200,198,180)*sm(.32,.66,su)[...,None]; c=c*(.86+.24*mo)[...,None]
    Image.fromarray(np.clip(np.concatenate([c,a[...,None]*255],-1),0,255).astype(np.uint8)).save(OUT+'/kiri.png')
def umi():
    "地上と空の絵の外側の海（0.1点/m、x ±9600、z −5840〜2960）。引いた時、絵の端に縦の境を出さない。岸からの離れは地上の全部の岸から"
    H=np.fromfile(Q+'/chijou9.f32',f32).reshape(641,641); L=np.pad(H>-.55,((1460//2,60),(890,890))); de=nd.distance_transform_edt(~L)*8; n=(880,1920); X,Y=np.meshgrid(((np.arange(1920)+.5)*10-7040).astype(f32),((np.arange(880)+.5)*10-3280).astype(f32)); um=nd.map_coordinates(de,[np.clip(Y/8+730,0,de.shape[0]-1.01),np.clip(X/8+890,0,de.shape[1]-1.01)],order=1); k=5
    f1=fbm(X,Y,330,1); f3=fbm(X,Y,26,9); dp=np.clip(um/300,0,1)**.7; C=A3(142,152,138)*(1-dp[...,None])+A3(74,92,94)*dp[...,None]; C=C*(.80+.40*f1)[...,None]*(.95+.10*f3)[...,None]; mix=lambda C,a,c: C*(1-a[...,None])+c*a[...,None]
    C=mix(C,sm(.80,.93,noise(X*.35,Y*2.2,16,40))*.16*dp,A3(176,186,172)); de_,kg,ku,su=taiyou(np.clip(X,0,5119),Y,.2); soto=np.maximum(np.maximum(-X,X-5120),0); ku=ku*sm(900,0,soto); C=mix(C,ku*(.30+.46*sm(.34,.66,su)),A3(190,191,174)); C=mix(C,ku*sm(.47,.30,su)*.15,A3(84,96,94))
    C=C*(1+.05*(noise(X*3,Y*.5,14,50)-.5))[...,None]*(1-.13*sm(.60,.80,fbm(X,Y,420,60)))[...,None]
    for A_ in (X,Y): d=np.abs((A_+640)%1280-640)/k; C=C*(1-np.exp(-(d/1.6)**2)*.13-np.exp(-(d/9)**2)*.05)[...,None]
    g=C@A3(.3,.59,.11); C=(g[...,None]+(C-g[...,None])*(.88+.04*sm(-200,200,Y))[...,None])*A3(1.0,.985,.945); Image.fromarray(np.clip(C,0,255).astype(np.uint8)).save(OUT+'/umi.png'); print('海')
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    if sys.argv[3]=='2': yaku(2,0,0,576)
    elif sys.argv[3]=='k': kasane(); umi()
    else:
        lv=int(sys.argv[3]); top=[(3,256),(5,512)][lv]
        for a in sys.argv[4:]: j,i=map(int,a.split(',')); yaku(lv,-j,i,top[1] if j==top[0] else 1024)
