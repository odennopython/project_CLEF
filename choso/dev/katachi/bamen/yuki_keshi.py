#!/usr/bin/env python3
"""雪の材の絵（tex/snow_c・snow_n）から、実物の雪に写り込んでいた靴跡を消す（docs/111）。オーナー 2026-12-26「足跡みたいなの不自然だからいらない」。
yuki_keshi.py <project_soul の写し> → shisan/assets/tex/{,h/}snow_{c,n}.webp
 跡の在る所を凹凸と暗さから見つけ、ゆるい起伏は周りから均し、細かい肌は、跡の無い所から写す。絵の端は繋がったまま、平均の色・凹凸・ざらつきは元に揃える"""
import sys,os,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter as G,binary_dilation,label
T=os.path.abspath(sys.argv[1])+'/assets/tex/'; O=os.path.dirname(os.path.abspath(__file__))+'/../../shisan/assets/tex/'; W='wrap'; q=np.random.default_rng(7)
c,n=[np.asarray(Image.open(T+f'snow_{k}.webp').convert('RGB')).astype(float) for k in 'cn']; S=c.shape[0]; X=np.dstack([c,n]); mu=X.mean((0,1)); g=lambda a,s: G(a,(s,s,0),mode=W)
# 跡：細かい粒を均した後に残る、傾きの強い所と、周りより暗い所
f=g(X,3); ka=np.hypot(*(np.moveaxis(f[:,:,3:5]-mu[3:5],2,0))); ku=np.abs(f[:,:,:3].mean(2)-g(X,40)[:,:,:3].mean(2)); M=(ka>np.percentile(ka,68))|(ku>np.percentile(ku,86)); M=G(M.astype(float),5,mode=W)>.30
P=lambda a: np.pad(a,64,mode='wrap'); M=binary_dilation(P(M),iterations=10)[64:-64,64:-64]; print('跡と見た所',round(M.mean(),3))
# ゆるい起伏：跡を除いた重みつきの均し。傾き（凹凸の絵）の大きなうねりは半分残す
w=(~M).astype(float)[:,:,None]; m0=(X*w).sum((0,1))/w.sum(); lo=(g(X*w,26)+m0*.02)/(g(w,26)+.02); # 跡ばかりの所は、全体の平均へ寄る
hi=X-g(X,9)
# 細かい肌：64 点の升ごとに、跡の無い所から写し、縁は重ねて馴染ませる
out=np.zeros_like(X); ws=np.zeros((S,S,1)); B=96; st=48; r=np.hanning(B+2)[1:-1]; ha=np.sqrt(np.outer(r,r))[:,:,None]+1e-4; ok=[]
Mi=np.pad(M,((0,B),(0,B)),mode='wrap').astype(float).cumsum(0).cumsum(1); Mi=np.pad(Mi,((1,0),(1,0)))
for y in range(0,S,4):
    for x in range(0,S,4): ok.append((Mi[y+B,x+B]-Mi[y,x+B]-Mi[y+B,x]+Mi[y,x],y,x))
ok.sort(); ok=[t for t in ok if t[0]<=max(ok[60][0],B*B*.01)]; print('写す元の升',len(ok),'跡の混じり',ok[-1][0]/B/B)
for y in range(0,S,st):
    for x in range(0,S,st):
        _,a,b=ok[q.integers(len(ok))]; iy=(y+np.arange(B))%S; ix=(x+np.arange(B))%S; out[np.ix_(iy,ix)]+=hi[np.ix_((a+np.arange(B))%S,(b+np.arange(B))%S)]*ha; ws[np.ix_(iy,ix)]+=ha**2
ga=out/np.sqrt(ws); a=G(M.astype(float),6,mode=W)[:,:,None]; a=np.clip(a*1.6-.1,0,1)
de=hi*(1-a)+ga*np.sqrt(np.clip(1-(1-a)**2,0,1)); lo[:,:,:3]=m0[:3]+(lo[:,:,:3]-m0[:3]).mean(2,keepdims=True)*.6; Y=lo+de   # 跡に付いていた青みは残さない
# 風のゆるい起伏：跡と一緒に無くなった、指から掌ほどの大きさのうねり。端で繋がる雑音を高さと見て、傾きと、くぼみの暗さへ
fy=np.fft.fftfreq(S)[:,None]*S; fx=np.fft.fftfreq(S)[None]*S; u=fx*.94+fy*.34; v=-fx*.34+fy*.94; Hh=np.fft.ifft2(np.fft.fft2(q.normal(size=(S,S)))*np.exp(-((u/9)**2+(v/22)**2)/2)*(1-np.exp(-(fx**2+fy**2)/18))).real; Hh/=Hh.std()
d=[np.roll(Hh,-1,i)-np.roll(Hh,1,i) for i in(1,0)]; k_=7.5/np.std(d); Y[:,:,3]-=d[0]*k_; Y[:,:,4]+=d[1]*k_; Y[:,:,:3]+=Hh[:,:,None]*1.9; Y+=mu-Y.mean((0,1))

for d,s in(('',S),('h/',S//2)):
    os.makedirs(O+d,exist_ok=True)
    for i,k in enumerate('cn'):
        im=Image.fromarray(np.clip(Y[:,:,i*3:i*3+3],0,255).round().astype(np.uint8)); im=im if s==S else im.resize((s,s),Image.BOX); moto=os.path.getsize(T+d+f'snow_{k}.webp')
        for Q in range(95,20,-3):   # 配る量は元を超えない
            im.save(O+d+f'snow_{k}.webp',quality=Q,method=6)
            if os.path.getsize(O+d+f'snow_{k}.webp')<=max(moto,20000): break
        print(d+k,Q,os.path.getsize(O+d+f'snow_{k}.webp'),'元',moto)
