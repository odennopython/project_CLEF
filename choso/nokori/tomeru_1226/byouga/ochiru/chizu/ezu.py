# 手描きの古地図を焼く（docs/62）：羊皮紙・墨の毛羽（けば）・岸の波線・道・町の形・木立
#  使い方：ezu.py <段 0|1> <縦の塊> <横の塊> …  段0＝全体 4096²（引いた時）、段1＝8192²（寄った時）
import numpy as np, json, sys, zlib, os
from scipy import ndimage as nd
from PIL import Image, ImageDraw
Q=os.path.dirname(os.path.abspath(__file__)); G=Q+'/../ot/assets/world/'; N=2561
raw=lambda f: np.frombuffer(zlib.decompress(open(G+f,'rb').read(),-15),np.uint8)
def kousa():
    p=Q+'/h.npy'
    if os.path.exists(p): return
    b=raw('height.bin'); n=N*N; z=b[:n].astype(np.int32)|(b[n:2*n].astype(np.int32)<<8); d=(z>>1)^-(z&1); d=d.reshape(N,N); H=np.cumsum(np.cumsum(d,0),1)&65535
    # H[j,i]=d+H[j,i-1]+H[j-1,i]-H[j-1,i-1] なので、二方向の足し上げと同じ
    h=H.astype(np.float32)*640/65535-64; np.save(p,h); np.save(Q+'/michi.npy',raw('ground.bin')[:n].reshape(N,N).astype(np.float32)/255)
kousa(); H=np.load(Q+'/h.npy',mmap_mode='r'); MI=np.load(Q+'/michi.npy',mmap_mode='r')
MZ=np.fromfile(Q+'/zai.json.mizu',np.float32).reshape(1281,1281); TO=np.fromfile(Q+'/zai.json.tochi',np.uint8).reshape(641,641); Z=None
rng=np.random.default_rng(7); NO=rng.random((2048,2048)).astype(np.float32)
#        白塩 葦 王都 炉浜 裂け目 霜 島
TI=np.array([[214,200,170],[176,180,140],[208,186,146],[162,146,132],[170,164,150],[214,216,212],[206,192,158]],np.float32)
def noise(x,y,s,o=0): # なめらかな揺らぎ（世界の座標）
    u=(x/s+o*37.7)%2048; v=(y/s+o*91.3)%2048; return nd.map_coordinates(NO,[v,u],order=1,mode='wrap')
def yaku(lv,J,I):
    S=[.8,1.6][lv]; P=1024; M=72; n=P+2*M; T=[4,8][lv]; k=1/S
    xs=(I*P-M+np.arange(n)+.5)*k; ys=(J*P-M+np.arange(n)+.5)*k; X,Y=np.meshgrid(xs,ys)  # 0..5120
    def smp(A,st,o=1): return nd.map_coordinates(A,[np.clip(Y/st,0,A.shape[0]-1.001),np.clip(X/st,0,A.shape[1]-1.001)],order=o,mode='nearest')
    y0,y1=int(max(0,ys[0]/2-8)),int(min(N,ys[-1]/2+9)); x0,x1=int(max(0,xs[0]/2-8)),int(min(N,xs[-1]/2+9)); Hb=np.array(H[y0:y1,x0:x1]); Hb=nd.gaussian_filter(Hb,[1.5,.75][lv]); h=nd.map_coordinates(Hb,[np.clip(Y/2-y0,0,Hb.shape[0]-1),np.clip(X/2-x0,0,Hb.shape[1]-1)],order=3,mode='nearest')
    hs=nd.gaussian_filter(h,[2.2,3.2][lv]); hb=nd.gaussian_filter(h,[9,16][lv]); gy,gx=np.gradient(hs,k); sl=np.hypot(gx,gy); by,bx=np.gradient(hb,k)
    w=smp(MZ,4,1); sea=1/(1+np.exp(np.clip((h-w)*[5,7][lv],-30,30))); umi=sea>.5
    # 紙と土地の色
    f1=noise(X,Y,210,1)*.5+noise(X,Y,90,2)*.3+noise(X,Y,31,3)*.2; f2=noise(X,Y,2.6,4)*.6+noise(X,Y,1.1,5)*.4
    tj=np.clip((Y+(noise(X,Y,60,8)-.5)*70)/8,0,640).astype(int); ti=np.clip((X+(noise(X,Y,60,9)-.5)*70)/8,0,640).astype(int); T3=TI[TO[tj,ti]]
    T3=np.stack([nd.gaussian_filter(T3[...,c],[10,18][lv]) for c in range(3)],-1); C=T3*(.88+.20*(f1-.5)*1.2+.07*(f2-.5))[...,None]
    # 陰：左上からの光。大きな形と小さな形
    lt=lambda a,b,q: np.clip((a+b)*q,-1,1); sh=lt(bx,by,1.5)*.55+lt(gx,gy,.75)*.45; ld=~umi
    C=C*(1-np.where(sh<0,sh*.10,sh*.0)[...,None])*(1-np.clip(sh,0,1)[...,None]*np.array([.30,.33,.36])); C=C+np.clip(-sh,0,1)[...,None]*np.array([16,14,8])
    hi=np.clip((h-60)/300,0,1); C=C*(1-hi[...,None]*np.array([.02,.03,.05]))
    # けば：斜面を下る向きに引いた細い線。急なほど濃く、つながる
    gn=np.hypot(gx,gy)+1e-4; ux,uy=gx/gn,gy/gn; nx=NO[(np.arange(n)+J*P)%2048][:,(np.arange(n)+I*P)%2048]; nx=np.where(nd.gaussian_filter(nx,.6)>.5,1.,0.).astype(np.float32)
    jj,ii=np.mgrid[0:n,0:n].astype(np.float32); acc=np.zeros((n,n),np.float32); L=[7,9][lv]
    for s in (1,-1):
        px,py=ii.copy(),jj.copy()
        for q in range(L):
            a=np.clip(px,0,n-1.01); b=np.clip(py,0,n-1.01); ia=a.astype(int); ib=b.astype(int); acc+=nd.map_coordinates(nx,[b,a],order=1); px+=s*ux[ib,ia]; py+=s*uy[ib,ia]
    acc/=2*L; acc=(acc-acc.mean())/(acc.std()+1e-6); dk=np.clip((sl-[.42,.50][lv])/1.5,0,1)**.8; th=1.55-2.3*dk-.55*np.clip(sh,-.6,1); keba=np.clip((acc-th)*1.6,0,1)*np.clip((sl-[.38,.45][lv])*5,0,1)*ld
    INK=np.array([58,42,30],np.float32); mix=lambda C,a,c: C*(1-a[...,None])+c*a[...,None]; C=mix(C,keba*(.34+.42*dk),INK)
    # 崖の上の縁
    lap=nd.gaussian_laplace(h,[2.4,3.6][lv])/k/k; eg=np.clip((-lap-[.10,.10][lv])*[7,8][lv],0,1)*np.clip((nd.maximum_filter(sl,5)-1.1)*1.6,0,1)*ld; C=mix(C,nd.gaussian_filter(eg,.6)*.72,INK)
    # 等高線：ごく薄く、緩い所だけ
    for iv,a in (([50,20][lv],.20),):
        m=hs/iv; d=np.abs(m-np.round(m))*iv/np.maximum(sl,.02)/k; C=mix(C,np.clip(1.1-d,0,1)*a*ld*np.clip(1.2-sl,0,1),INK)
    # 海：岸に沿った波線
    de=nd.distance_transform_edt(umi)*k; dl=nd.distance_transform_edt(ld)*k; wa=np.array([132,146,140],np.float32)*(.90+.22*(f1-.5)+.06*(f2-.5))[...,None]; dp=np.clip(de/60,0,1); wa=wa*(1.10-.34*dp)[...,None]; wv=(noise(X,Y,22,11)-.5)*3
    for q,a in ((5,.55),(12,.42),(21,.30),(33,.20),(48,.12)): q=q*[1.5,1][lv]; t=np.abs(de+wv*q/14-q)/k; wa=mix(wa,np.clip([1.15,1.35][lv]-t,0,1)*a,np.array([52,58,56],np.float32))
    C=mix(C,np.clip((de/k)+.5,0,1)*(sea>.5),0*C)+0 if False else np.where((sea>.5)[...,None],wa,C); C=mix(C,np.clip(1.5-np.minimum(np.where(umi,de,99),np.where(ld,dl,99))/k,0,1)*.85,INK)
    # 道
    m=nd.map_coordinates(nd.gaussian_filter(np.array(MI[y0:y1,x0:x1]),.7),[np.clip(Y/2-y0,0,Hb.shape[0]-1),np.clip(X/2-x0,0,Hb.shape[1]-1)],order=3,mode='nearest'); wr=(noise(X,Y,9,21)-.5)*.10; m=(m+wr)*ld; a=np.clip((m-.26)*[4,7][lv],0,1); b=np.clip((m-.44)*[5,9][lv],0,1); C=mix(C,a*.70,np.array([80,58,38],np.float32)); C=mix(C,b*.88,np.array([226,206,164],np.float32)*(.94+.12*f2)[...,None] if False else np.array([212,190,148],np.float32))
    # 建物・木・岩
    global Z
    if Z is None: Z=json.load(open(Q+'/zai.json'))
    q=2; im=Image.new('L',(n*q,n*q),0); fi=Image.new('L',(n*q,n*q),0); D=ImageDraw.Draw(im); E=ImageDraw.Draw(fi); ox,oy=I*P-M,J*P-M; tr=lambda a,b:(((a+2560)*S-ox)*q,((b+2560)*S-oy)*q); lim=n*q
    lw=[2,3][lv]
    for s in Z['B']:
        if len(s)==3:
            u,v=tr(s[0],s[1]); r=max(s[2]*S*q,1.2)
            if -20<u<lim+20 and -20<v<lim+20: D.ellipse((u-r,v-r,u+r,v+r),fill=255)
        else:
            c=[tr(s[e],s[e+1]) for e in (0,2,4,6)]
            if all(-60<u<lim+60 and -60<v<lim+60 for u,v in c):
                W=max(abs(c[0][0]-c[2][0]),abs(c[0][1]-c[2][1]),abs(c[1][0]-c[3][0]),abs(c[1][1]-c[3][1]))
                if W<[3,3][lv]: continue
                E.polygon(c,fill=255); D.line(c+[c[0]],fill=255,width=lw)
    for x,z,r in Z['R']:
        u,v=tr(x,z); r=r*S*q*.8
        if r<3*q*.8 or not(-40<u<lim+40 and -40<v<lim+40): continue
        if r<5.5*q*.8: continue
        g=(int(x*7+z*13)&7)/7; D.line([(u-r,v+r*.35),(u-r*.72,v-r*(.25+.2*g)),(u-r*.15,v-r*(.70+.15*g)),(u+r*.45,v-r*(.55-.2*g)),(u+r*.95,v+r*.35)],fill=205,width=lw,joint='curve')
        for o in (.05,.32,.6): D.line([(u+r*o,v-r*(.42-o*.35)),(u+r*(o+.10),v+r*.28)],fill=165,width=max(1,lw-1))
    big=[1.7,1.0][lv]
    for x,z,r,p in sorted(Z['K'],key=lambda t:t[1]):
        u,v=tr(x,z)
        if not(-40<u<lim+40 and -40<v<lim+40): continue
        if lv==0 and (int(x*3)+int(z*5))%2: continue
        e=min(max(r*S*q*.55,4.5),13)*big; D.line([(u,v),(u,v-e*1.1)],fill=230,width=lw)
        if p: 
            for o in (.45,.8,1.15): D.line([(u-e*(1.25-o)*.8,v-e*o+e*.3),(u,v-e*o-e*.1),(u+e*(1.25-o)*.8,v-e*o+e*.3)],fill=230,width=lw)
        else: E.ellipse((u-e*.62,v-e*2.1,u+e*.62,v-e*.85),fill=90); D.arc((u-e*.62,v-e*2.1,u+e*.62,v-e*.85),-60,250,fill=230,width=lw)
    ln=np.asarray(im.resize((n,n),Image.BOX),np.float32)/255; fl=np.asarray(fi.resize((n,n),Image.BOX),np.float32)/255; C=mix(C,fl*.55,np.array([120,74,52],np.float32)); C=mix(C,ln*.85,INK)
    g=C@np.array([.3,.59,.11],np.float32); C=(g[...,None]+(C-g[...,None])*.86)*np.array([.93,.905,.865],np.float32)
    # 紙の目
    C=C*(1+.035*(NO[(np.arange(n)*2+J*P)%2048][:,(np.arange(n)*2+I*P)%2048]-.5))[...,None]
    o=np.clip(C[M:-M,M:-M],0,255).astype(np.uint8); os.makedirs(Q+f'/out/{lv}',exist_ok=True); Image.fromarray(o).save(Q+f'/out/{lv}/{J}_{I}.webp',quality=[80,76][lv],method=5); return o
if __name__=='__main__':
    lv=int(sys.argv[1])
    for a in sys.argv[2:]: j,i=map(int,a.split(',')); yaku(lv,j,i)
