# 地図の絵（二度目、docs/71）：土地の色・段の等高線・面で塗った崖・青緑の海。毛羽（細い線の重なり）は使わない
#  使い方：ezu2.py <段 0|1|2> <縦,横> …  段0＝全体 4096²、段1＝8192²、段2＝全体 1024² 一枚（all）
import numpy as np, json, sys, os
from scipy import ndimage as nd
from PIL import Image, ImageDraw
Q=os.path.dirname(os.path.abspath(__file__)); N=2561
H=np.load(Q+'/h.npy',mmap_mode='r'); MI=np.load(Q+'/michi.npy',mmap_mode='r')
MZ=np.fromfile(Q+'/zai.json.mizu',np.float32).reshape(1281,1281); TO=np.fromfile(Q+'/zai.json.tochi',np.uint8).reshape(641,641); Z=None
NO=np.random.default_rng(7).random((1024,1024)).astype(np.float32)
#        海の骸 森 都 火葬 喉 嶺 島
TI=np.array([[214,194,146],[112,146,88],[200,160,90],[160,88,70],[112,118,152],[196,212,224],[172,176,108]],np.float32)
KU=np.array([[176,140,104],[84,108,74],[164,112,66],[104,52,50],[74,74,108],[124,150,180],[138,126,82]],np.float32) # 崖の面
f32=np.float32; sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(x,y,s,o=0):
    return nd.map_coordinates(NO,[(y/s+o*91.3)%1024,(x/s+o*37.7)%1024],order=1,mode='wrap')
def yaku(lv,J,I):
    S=[.8,1.6,.2][lv]; P=1024; M=[48,64,16][lv]; n=P+2*M; k=1/S; G=lambda A,m: nd.gaussian_filter(A,m*S) # ぼかしは m で
    xs=(I*P-M+np.arange(n)+.5)*k; ys=(J*P-M+np.arange(n)+.5)*k; X,Y=np.meshgrid(xs.astype(f32),ys.astype(f32))
    y0,y1=int(max(0,ys[0]//2-8)),int(min(N,ys[-1]//2+9)); x0,x1=int(max(0,xs[0]//2-8)),int(min(N,xs[-1]//2+9))
    U=lambda A,s: nd.map_coordinates(nd.gaussian_filter(np.array(A[y0:y1,x0:x1],f32),s) if s else np.array(A[y0:y1,x0:x1],f32),[np.clip(Y/2-y0,0,y1-y0-1.01),np.clip(X/2-x0,0,x1-x0-1.01)],order=1)
    h=U(H,[.8,.6,2][lv]); hs=U(H,[5,2.6,9][lv]); hb=U(H,[16,9,22][lv])
    gr=lambda A: (lambda g:(g[1],g[0]))(np.gradient(A,k)); gx,gy=gr(h); sx,sy=gr(hs); bx,by=gr(hb); sl=np.hypot(sx,sy); sf=np.hypot(gx,gy)
    w=nd.map_coordinates(MZ,[np.clip(Y/4,0,1279.9),np.clip(X/4,0,1279.9)],order=1); umi=h<w; umi=nd.binary_opening(umi,iterations=[1,2,1][lv]); ld=~umi
    # 土地の色（境は揺らいで溶け合う）
    wx=(noise(X,Y,120,8)-.5)*210+(noise(X,Y,48,18)-.5)*90+(noise(X,Y,22,3)-.5)*30; wy=(noise(X,Y,120,9)-.5)*210+(noise(X,Y,48,19)-.5)*90+(noise(X,Y,22,4)-.5)*30
    tj=np.clip((Y+wy)/8,0,640).astype(int); ti=np.clip((X+wx)/8,0,640).astype(int); T=TO[tj,ti]; bl=lambda A: np.stack([G(A[T][...,c],30) for c in range(3)],-1)
    C=bl(TI); K=bl(KU); f=(noise(X,Y,240,1)-.5)*.6+(noise(X,Y,80,2)-.5)*.4
    # 高さで色を変える：低い所は濃く、高い所は明るく。20m（寄ると10m）ごとの段
    st=[20,10,40][lv]; q=hs/st; e=np.floor(q)*st; t=np.clip((e+6)/150,0,1); C=C*(.90+.20*t)[...,None]*(1+f*.12)[...,None]; C=C+(t**1.5*20)[...,None]
    # 光は左上から。影は青へ、日向は黄へ。大きな形だけで付ける
    lt=np.clip((bx+by)*1.0,-1,1)*.55+np.clip((sx+sy)*.75,-1,1)*.45; s=np.clip(lt,0,1); l=np.clip(-lt,0,1)
    shade=lambda C,a: C*(1-s[...,None]*np.array([.46,.40,.24])*a)+l[...,None]*np.array([30,24,6])*a
    C=shade(C,1.)
    mix=lambda C,a,c: C*(1-a[...,None])+c*a[...,None]
    # 等高線
    d=np.abs(q-np.round(q))*st/np.maximum(sl,.03)/k; five=(np.round(q)%5==0); ink=np.clip(C*.52,0,255); C=mix(C,np.clip(1.15-d,0,1)*np.where(five,.55,.30)*sm(1.15,.55,sl)*sm(.02,.06,sl),ink)
    # 崖：面で塗る。日の当たる側と陰の側だけで立体に見せ、上の縁に一本の線
    ck=G(sm([.95,1.0,.75][lv],[1.35,1.4,1.1][lv],sf if lv!=2 else sl).astype(f32),[1.5,.8,3][lv]); ck=sm(.35,.62,ck); K2=K*(1-s[...,None]*np.array([.42,.40,.26]))*(1+l*.42)[...,None]
    rib=noise(X*1.0+Y*.2,Y*.35+X*.1,[7,4,20][lv],6); K2=K2*(.94+.12*(rib>.5))[...,None]; C=mix(C,ck,K2)
    up=nd.shift(h,(0,0)); rim=np.clip(nd.maximum_filter(ck,3)-nd.minimum_filter(ck,3),0,1); lap=-nd.gaussian_laplace(h,[2.2,3.2,1.6][lv]); C=mix(C,rim*np.where(lap>0,.80,.34),K*.42)
    # 落ち影
    o=[4,6,2][lv]; sh=np.clip((nd.shift(hs,(o,o),order=0,mode='nearest')-hs-[7,5,12][lv])*.10,0,1); C=mix(C,G(sh,2)*.34*(1-ck),np.array([44,46,86],f32))
    # 海：浅瀬の明るい青緑から、沖の藍へ
    de=nd.distance_transform_edt(umi)*k+(noise(X,Y,60,12)-.5)*24*0; dp=np.clip(de/[260,170,320][lv],0,1)**.62; dep=np.clip((w-h)/14,0,1); a=np.clip(dp*.75+dep*.35,0,1)[...,None]
    wa=np.array([104,178,172],f32)*(1-a)+np.array([26,62,88],f32)*a; wa=wa*(1+.05*f[...,None]); 
    for r,g in ((9,.55),(22,.28)): r=r*[1.4,1,3.2][lv]; wa=mix(wa,np.clip([1.2,1.8,1][lv]-np.abs(de+(noise(X,Y,30,11)-.5)*r*.35-r)/k,0,1)*g,np.array([226,246,238],f32))
    C=np.where(umi[...,None],wa,C); dl=nd.distance_transform_edt(ld)*k; C=mix(C,np.where(ld,np.clip(1-dl/[7,5,14][lv],0,1)*.55,0),np.array([250,238,196],f32)); C=mix(C,np.clip([1.4,2.0,1.1][lv]-np.minimum(np.where(umi,de,99),np.where(ld,dl,99))/k,0,1)*.80,np.array([38,58,72],f32))
    # 道
    m=(U(MI,.8)+(noise(X,Y,9,21)-.5)*.05)*ld; C=mix(C,np.clip((m-[.24,.26,.2][lv])*[6,9,6][lv],0,1)*[.62,.75,.4][lv],np.array([92,58,36],f32)); C=mix(C,np.clip((m-[.40,.42,.32][lv])*[7,11,6][lv],0,1)*.95,np.array([255,240,204],f32))
    if lv!=2:
        global Z
        if Z is None: Z=json.load(open(Q+'/zai.json'))
        q=2; new=lambda: Image.new('L',(n*q,n*q),0); im,fi,ka,ki,kl=new(),new(),new(),new(),new(); D,E,KA,KI,KL=[ImageDraw.Draw(v) for v in (im,fi,ka,ki,kl)]; ox,oy=I*P-M,J*P-M; tr=lambda a,b:(((a+2560)*S-ox)*q,((b+2560)*S-oy)*q); lim=n*q; lw=[2,3][lv]; so=[3,5][lv]
        for x,z,r,p in sorted(Z['K'],key=lambda t:t[1]): # 木立：丸い梢と、その影
            u,v=tr(x,z)
            if not(-40<u<lim+40 and -40<v<lim+40) or lv==0 and (int(x*3)+int(z*5))%2: continue
            e=min(max(r*S*q*.62,[3.6,5.5][lv]),[7,14][lv]); KL.ellipse((u-e+so*.7,v-e+so,u+e+so*.7,v+e+so),fill=255); KI.ellipse((u-e,v-e,u+e,v+e),fill=150); KI.ellipse((u-e*.78,v-e*.86,u+e*.42,v+e*.34),fill=255)
        for g in Z['B']:
            if len(g)==3:
                u,v=tr(g[0],g[1]); r=max(g[2]*S*q,1.6)
                if -20<u<lim+20 and -20<v<lim+20: KA.ellipse((u-r+so,v-r+so,u+r+so,v+r+so),fill=255); E.ellipse((u-r,v-r,u+r,v+r),fill=255); D.ellipse((u-r,v-r,u+r,v+r),outline=255,width=lw)
            else:
                c=[tr(g[a],g[a+1]) for a in (0,2,4,6)]
                if all(-60<u<lim+60 and -60<v<lim+60 for u,v in c):
                    if max(abs(c[0][0]-c[2][0]),abs(c[0][1]-c[2][1]),abs(c[1][0]-c[3][0]),abs(c[1][1]-c[3][1]))<3: continue
                    KA.polygon([(u+so,v+so) for u,v in c],fill=255); E.polygon(c,fill=255); D.line(c+[c[0]],fill=255,width=lw)
        for x,z,r in Z['R']: # 岩：面を二つ
            u,v=tr(x,z); r=r*S*q*.7
            if r<[5.5,5.5][lv] or not(-40<u<lim+40 and -40<v<lim+40): continue
            KA.ellipse((u-r*.7+so,v-r*.5+so,u+r*.9+so,v+r*.6+so),fill=200); g=(int(x*7+z*13)&7)/7; B=[(u-r,v+r*.35),(u-r*.7,v-r*(.3+.2*g)),(u-r*.1,v-r*.7),(u+r*.55,v-r*(.5-.2*g)),(u+r*.95,v+r*.4),(u,v+r*.55)]; E.polygon(B,fill=130); D.line(B+[B[0]],fill=200,width=max(1,lw-1))
        A=lambda v: np.asarray(v.resize((n,n),Image.BOX),f32)/255
        kr=A(ki); C=mix(C,A(kl)*.30*ld,np.array([30,40,60],f32)); tree=C*np.array([.50,.66,.50]); C=np.where((kr>.02)[...,None],mix(C,np.minimum(kr*1.7,1)*.92,tree*(.80+.62*np.clip(kr-.55,0,1)*2)[...,None]),C)
        fl=A(fi); C=mix(C,A(ka)*.42,np.array([36,36,62],f32)); roof=np.array([186,92,66],f32)*(1+.10*f)[...,None]; C=mix(C,np.clip(fl*1.6-.6,0,1)*.92,roof); C=mix(C,np.where(fl<.62,fl*1.2,0)*.6,np.array([176,168,170],f32)); C=mix(C,A(im)*.86,np.array([58,34,40],f32))
    C=C*(1+.022*(NO[(np.arange(n)*2+J*P)%1024][:,(np.arange(n)*2+I*P)%1024]-.5))[...,None]
    g=C@np.array([.3,.59,.11],f32); C=g[...,None]+(C-g[...,None])*1.0
    o=np.clip(C[M:-M,M:-M],0,255).astype(np.uint8); os.makedirs(Q+f'/out2/{lv}',exist_ok=True); Image.fromarray(o).save(Q+f'/out2/{lv}/{J}_{I}.webp',quality=[84,80,88][lv],method=5)
if __name__=='__main__':
    lv=int(sys.argv[1])
    for a in sys.argv[2:]: j,i=map(int,a.split(',')); yaku(lv,j,i)
