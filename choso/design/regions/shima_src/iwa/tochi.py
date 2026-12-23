"""区間⑧⑨の土地の直し → ../bin/iwa.npz（h,w,kind）。L座標（島の中心 -1150,1960 から）。村（④〜⑦）の高さは動かさない。
芯：頂の扉の前から、谷の切れ目ごしに、父の庭が一筋で見える。裂け目の曲がりからは、逆に、扉が頭の上に見える"""
import os,sys,math,json; import numpy as np; from scipy.ndimage import gaussian_filter as gf,map_coordinates as mc,distance_transform_edt as edt
HERE=os.path.dirname(os.path.abspath(__file__)); TMP=os.environ.get('IWA_TMP','/tmp/claude-0/s/678062605581/scratchpad/iwa'); m=np.load(TMP+'/mura_h.npz'); X0,Z0=-43.,-80.; B=m['H'].astype(float); H=B.copy(); K=np.full(H.shape,255,np.uint8); LANE=m['LANE']; X,Z=np.meshgrid(X0+np.arange(H.shape[1])*.5,Z0+np.arange(H.shape[0])*.5); S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def nz(sc,seed): r=np.random.default_rng(seed).normal(size=H.shape); q=gf(r,sc*2,mode='reflect'); return q/q.std()
n8,n3,n1=nz(5,1),nz(1.8,2),nz(.7,3)
def bx(cx,cz,hx,hz,a=0.,e=.35):   # 縁のやわらかい箱の印
    u=(X-cx)*math.cos(a)-(Z-cz)*math.sin(a); v=(X-cx)*math.sin(a)+(Z-cz)*math.cos(a); d=np.maximum(np.abs(u)-hx,np.abs(v)-hz)+.18*n3; return S(e,-e,d)
def pline(P):   # 折れ線までの距離と、途中の値
    P=np.array(P,float); best=np.full(X.shape,1e9); val=np.zeros(X.shape+(P.shape[1]-2,)); c=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]; s=np.zeros(X.shape)
    for a,b,c0 in zip(P,P[1:],c):
        d=b-a; l=np.hypot(*d[:2]); t=np.clip(((X-a[0])*d[0]+(Z-a[1])*d[1])/l/l,0,1); r=np.hypot(X-a[0]-t*d[0],Z-a[1]-t*d[1]); k=r<best; best[k]=r[k]; s[k]=(c0+t*l)[k]
        for q in range(P.shape[1]-2): val[...,q][k]=(a[2+q]+t*d[2+q])[k]
    return best,val,s
def lay(M,y): global H; H=H*(1-M)+y*M
# ======== 一　見返しの筋：目(1.8,-64) から父の庭(6.2,25.3,18.6) まで
EYE=(1.8,-64.,106.8); TGT=(6.2,25.3,18.6); L_=lambda z:EYE[1+1]+(TGT[2]-EYE[2])*(z-EYE[1])/(TGT[1]-EYE[1]); xl=EYE[0]+(TGT[0]-EYE[0])*(Z-EYE[1])/(TGT[1]-EYE[1])
# 谷の底：三つの滝。どれも一息（20m）で登れる丈で、間に棚
bed=np.interp(Z,[-61.4,-60.2,-59.6,-50.6,-50.,-37.2,-36.6,-27,-22,-19.4,-13],[102.6,101.6,91.4,90.6,78.6,77.4,65.0,61.6,57.4,54.6,54.2])+.18*n3+.10*n1
hw=np.interp(Z,[-61.4,-58,-50,-44,-37,-30,-22,-13],[2.2,3.2,3.6,3.1,3.0,2.8,2.4,2.2])*(1+.10*n3); d=np.abs(X-xl-.35*np.sin(Z*.23)); wall=np.maximum(d-hw,0); 
up_=np.maximum(wall*3.0*(1+.10*n8)+np.where(wall>0,.9*n3+.4*n1,0),0); q_=(bed+up_+1.6*np.sin(X*.09+Z*.05))/4.6; f_=q_-np.floor(q_); cut=np.where(wall>.4,(np.floor(q_)+np.where(f_<.30,f_*.30,.09+(f_-.30)*1.30))*4.6-1.6*np.sin(X*.09+Z*.05),bed+up_); cut=np.maximum(cut,bed); top=(Z<-12.4)&(Z>-61.6)&(d<hw+13); H=np.where(top,np.minimum(H,cut),H); GORGE=top&(d<hw)
# 壁に層の棚（高さ 5〜7m ごとに 0.5〜1.4m 引っこむ）：登る手掛かりと、影
ZONE=np.zeros(X.shape)
# 裂け目の東の壁は、頭だけ低くする（46m の段に対して 20m の壁は残る）。扉の前から、その上に村の沖が開く
sp=(X>5.4)&(X<9.2)&(Z>-12.6)&(Z<1.2); H=np.where(sp,np.minimum(H,65.5-.55*np.abs(Z+7)+1.6*n3+.8*n1),H)
sh=(X>=5.5)&(X<6.9+.25*n3)&(Z>-12.4)&(Z<1.6); H=np.where(sh,np.minimum(H,39.1+np.clip((4.2-Z)*.6,0,11)+.9+.15*n3),H); K[sh&(H<60)]=9   # 段の東に、腰の高さの棚。筋が 2m から 3m に広がり、庭と戸口が入る
# ======== 二　前庭：風に削られた岩の畝が囲む、低く静かな庭。石畳は谷の頭を回って扉へ
PATH=[(26.4,-65.4,103.5,2.6),(23,-61.0,103.1,2.8),(18.4,-55.4,102.6,3.0),(13.2,-51.6,102.3,3.2),(9.6,-53.4,102.4,3.0),(8.8,-57.6,102.9,3.2),(8.6,-61.4,103.6,3.4)]
rP,vP,sP=pline(PATH); fore=S(22,14,np.hypot((X-11)/1.25,Z+56))*S(-70.5,-67,Z)*S(-44,-49,Z+.6*n3); court=102.5+.05*np.maximum(rP-2,0)+.16*n8+.05*n3; notg=S(0,2.5,np.maximum(d-hw,0)+(Z<-61.5)*9); lay(fore*notg*(X>-2)*S(27.5,25,X),np.minimum(H,court))
# 畝（風の向き 32度。風上は切り立ち、風下へ尾を引く）
for cx,cz,l,w,h,a in((23.5,-49.5,9,2.6,3.6,.5),(16.5,-45.2,8,2.2,2.9,.62),(30.5,-55.5,7,2.4,3.9,.45),(8.4,-46.4,6,1.9,2.4,.55),(33.5,-46,9,2.8,3.2,.5),(-7.4,-49.4,8,2.4,3.3,.7),(-10.6,-57.6,7,2.2,2.7,.55),(-13.5,-42,10,2.9,3.6,.5),(20.5,-36.5,11,3.1,3.4,.55),(34,-33,10,2.9,3.7,.45),(-14,-31,10,3,3.4,.6),(27,-24,9,2.8,2.9,.5),(12.5,-37.5,6,2,2.2,.6),(41,-52,7,2.4,3.0,.5)):
    u=(X-cx)*math.cos(a)+(Z-cz)*math.sin(a); v=-(X-cx)*math.sin(a)+(Z-cz)*math.cos(a); p=np.where(u<0,1-(-u/(l*.35))**2,1-(u/(l*.9))**1.4*1.) if 0 else np.clip(np.where(u<0,1-(np.abs(u)/(l*.30))**3,1-np.abs(u)/(l*.95)),0,1); q=np.clip(1-(np.abs(v)/(w*(.55+.45*p)+1e-3))**2.2,0,1); r=h*(p**.8)*(q**.75)*(1+.20*n3+.12*n1); st=.62; k_=np.floor(r/st); fr=r/st-k_; r=np.where(r>.3,st*(k_+S(.0,.42,fr)*.86+.14*fr),r)+.06*n1; r=r*(d>hw+1.2)*S(1.2,3.0,rP-vP[...,1]/2)*(B>98); H=np.maximum(H,np.where(r>.12,B*0+np.minimum(H,103.8)+r,-99)); 
# 石畳の道
M=S(.45,-.05,rP-vP[...,1]/2+.12*n3); lay(M,vP[...,0]+.02*n1); K[(rP<vP[...,1]/2+.1)]=10
# 扉の壇：幅21、三方に低く広い段。上は 105.2
def dan(hx,z1,y): M=bx(0,(z1-74)/2,hx,(z1+74)/2,0,.12); return M,y
for hx,z1,y in((12.4,-61.6,103.75),(11.6,-62.3,104.1),(10.8,-63.0,104.45),(10.0,-63.7,104.8),(9.2,-64.3,105.2)):
    u=np.maximum(np.abs(X)-hx,np.maximum(Z-z1,-74-Z)); M=S(.22,-.22,u+.05*n1)*(Z>-75.5); ravine=(Z>-61.6)&(d<hw+.3); H=np.where((M>0)&~ravine,np.maximum(H,H*(1-M)+y*M) if y>103.8 else H*(1-M)+y*M,H); K[(u<.1)&(Z>-75.5)]=10
# 扉の下から出る水の筋：壇の真ん中を浅く掘り、谷の頭へ
wr=np.abs(X-.35*np.sin(Z*1.3)-np.interp(Z,[-70,-61],[0,1.9])); M=(Z>-70.2)&(Z<-60.8); H=np.where(M&(wr<.75),H-.13*S(.75,.35,wr),H); K[M&(wr<.45)]=3
# ======== 三　折り返しの見返し台：岩を少し足して、張り出す台の根もとを作る
M=bx(8.7,5.2,2.3,1.25,0,.3)*(X>5.6)*(Z<6.5); lay(M,38.75+.02*n1); K[(M>.6)]=9
# ======== 四　棚の番の居る棚と、裏の道
def tana(cx,cz,hx,hz,y,a=0.,k=9): M=bx(cx,cz,hx,hz,a,.28); lay(M,y+.05*n3); K[M>.6]=k
tana(19.3,-.6,1.5,2.3,35.0); tana(21.0,-1.0,.9,1.3,35.3); 
tana(43.7,-26.6,1.7,1.9,71.2); rT,vT,_=pline([(48.9,-33.4,73.0),(46.6,-31.6,72.4),(44.6,-28.2,71.5)]); M=S(.35,-.1,rT-.75+.08*n3)*(H>vT[...,0]-3); lay(M,vT[...,0]); K[(M>.6)]=9
# ======== 五　見つけて嬉しい棚
tana(11.9,4.9,.95,1.25,35.2); tana(30.6,-11.2,1.1,1.2,63.4); tana(52.7,-41.2,1.15,1.7,69.4); tana(37.2,-13.8,1.2,1.1,72.0); tana(13.6,-1.4,.0,.0,30.) if 0 else None
# 裂け目の途中の、手を突いて休む窪み
for cx,cz,y in((3.2,-3.4,43.9),(26.2,-15.2,61.9)): M=bx(cx,cz,.8,.9,0,.25)*(H>y+1); lay(M,y); K[M>.6]=9
# ======== 六　段に積もった物：崩れた石くれと、風で寄った砂。段の片側だけを埋める
DR=[(13.3,3.6,.8,1.9,.30),(11.6,-1.6,.7,1.5,.24),(13.4,-4.2,.7,1.2,.26),(8.1,-3.0,.8,1.7,.28),(9.7,1.2,.65,1.4,.22),(5.5,-7.2,.7,1.8,.24),(3.9,-1.4,.6,1.5,.22),(6.9,-18.8,.9,1.2,.26),(11.9,-15.6,.7,1.4,.24),(26.4,-12.4,1.2,.7,.22),(33.4,-16.6,1.3,.7,.24),(51.9,-55.2,.8,1.8,.28),(50.3,-60.0,.8,1.5,.26),(45.6,-66.4,1.4,.8,.26),(38.4,-67.2,1.3,.8,.28),(31.6,-61.4,1.3,.9,.30),(26.8,-58.2,1.2,.8,.26)]
path0=np.where(LANE,B,np.nan)
for cx,cz,rx,rz,h in DR: q=np.hypot((X-cx)/rx,(Z-cz)/rz)+.18*n3; M=S(1.,.2,q)*LANE; H=H+h*M; K[(M>.35)]=13
# ======== 混ぜる重み：触った所だけ 1、まわり 3m で 0。村には触らない
ch=np.abs(H-B)>.004; dt=edt(~ch)*.5; W=S(3.2,.3,dt); mura=((Z>6.5)&(Z<61)&(X>-30)&(X<37))|((Z>-12)&(Z<=6.5)&(X>-28)&(X<5.5)); lk=(edt(~mura)*.5)
W=np.where(mura,0,W); H=np.where(mura,B,H)
if __name__=='__main__':
    lv=np.array([ (z,L_(z),float(mc(H,[[(z-Z0)*2],[(EYE[0]+(TGT[0]-EYE[0])*(z-EYE[1])/(TGT[1]-EYE[1])-X0)*2]],order=1)[0])) for z in np.arange(-63.5,26,1.)]); bad=lv[lv[:,1]<lv[:,2]+.05]; print('見返しの筋をさえぎる所',[(round(float(z),1),round(float(b-a),1)) for z,a,b in bad][:30])
    np.savez_compressed(HERE+'/../bin/iwa.npz' if '--bin' in sys.argv else TMP+'/iwa.npz',h=H.astype('f4'),w=W.astype('f4'),kind=np.where(W>.5,K,255).astype('u1'),x0=np.float32(-1150+X0),z0=np.float32(1960+Z0),step=np.float32(.5)); print('動いた所 %.0f㎡　最大 %.1f'%((ch&~mura).sum()*.25,np.abs(H-B).max()))
