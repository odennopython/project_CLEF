#!/usr/bin/env python3
"""目で見て初めて分かった種類の壊れを、奥行きを使って拾う。koware.py han が一緒に呼ぶ。不合格にはせず「目で見る所」として切り抜きを出す
  切れ目：なめらかに続く面の上で、色だけがまっすぐな線で跳ねる所（面の継ぎ目・区画の境）。影の線は、影を消した画でも残る物だけにして除く
  宙　　：空だけに囲まれた、続きの無い塊（支えより先に出た鐘）
  遅れ　：同じ向きの30秒の画には在って、早い画には無い物（遅れて現れた物）
使い方：python tools/review/kireme.py <撮った置き場…>   撮るのは jikki.cjs --shu 壊（.oku と _影無し.jpg が要る）"""
import sys,os,json
import numpy as np,cv2
from scipy import ndimage as N
cv2.setNumThreads(1)
NAGA,HABA=55,3.2    # 切れ目の長さ（横1704の画で画素）と、色の差（Lab）
def oku(d,m):
    f=f"{d}/{m['画'].replace('.jpg','.oku')}"
    if not os.path.exists(f): return None
    w,h=m['奥の大きさ']; return np.exp2(np.fromfile(f,np.uint16).reshape(h,w)/4900.)-1
def lab(f):
    im=cv2.imread(f); h,w=im.shape[:2]
    if w!=1704: im=cv2.resize(im,(1704,round(h*1704/w)),interpolation=cv2.INTER_AREA)
    return cv2.cvtColor(im.astype(np.float32)/255,cv2.COLOR_BGR2LAB)
def toru(L,px,py,nx,ny,o): return np.stack([cv2.remap(L,(px+nx*k).astype(np.float32)[None],(py+ny*k).astype(np.float32)[None],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)[0] for k in o])
def sa(L,P):
    """線の両側の色の差（向き付き）と、差が線の全長で続く割合、線の無い側の中での変わり方"""
    A=toru(L,*P,[-13,-11,-9,-7,-5,-4]); B=toru(L,*P,[4,5,7,9,11,13]); D=A.mean(0)-B.mean(0); m=D.mean(0); s=float(np.linalg.norm(m)); u=m/max(s,1e-6); K=cv2.blur(D,(1,9))@u
    return m,s,float((K>.3*s).mean()),max(float(np.linalg.norm(A[:3].mean((0,1))-A[3:].mean((0,1)))),float(np.linalg.norm(B[:3].mean((0,1))-B[3:].mean((0,1)))))
def men(iz,X,Y,nx,ny,k):
    """その点の両側で、面がなめらかに続くか：逆数の奥行きが一つの平らな面に乗る。折れ目・段・重なりは外れる"""
    h,w=iz.shape[:2]; q=toru(iz,(X+.5)*k-.5,(Y+.5)*k-.5,nx,ny,OF); e=np.abs(q-FT@q).max(0)/np.maximum(q.mean(0),1e-9); return (e<.022)&(q.mean(0)>1/300)
OF=[-4,-3,-2,-1,1,2,3,4]; _f=np.stack([np.array(OF,float),np.ones(8)],1); FT=_f@np.linalg.pinv(_f)
def kireme(L,Z,U=None):
    """L 色、Z 奥行き、U 影を消した色。[長さ, 色の差, (x0,y0,x1,y1)]。短い線を種にして、両側の色の差が続く限り伸ばす"""
    V=U if U is not None else L; H,W=L.shape[:2]; k=Z.shape[1]/W; iz=(1/(Z+.05)).astype(np.float32); G=cv2.blur(V,(3,3)); R=[]; used=np.zeros((H,W),bool)
    g=np.clip(cv2.GaussianBlur(V[...,0],(0,0),1.8)*2.55,0,255).astype(np.uint8); S=cv2.createLineSegmentDetector(0).detect(g)[0]
    if S is None: return R
    S=S.reshape(-1,4); S=S[np.argsort(-np.hypot(S[:,2]-S[:,0],S[:,3]-S[:,1]))]
    for x0,y0,x1,y1 in S:
        l=float(np.hypot(x1-x0,y1-y0))
        if l<22: break
        cx,cy=(x0+x1)/2,(y0+y1)/2
        if used[int(np.clip(cy,0,H-1)),int(np.clip(cx,0,W-1))]: continue
        n=max(6,int(l/3)); t=np.linspace(.08,.92,n); nx,ny=-(y1-y0)/l,(x1-x0)/l; px,py=x0+(x1-x0)*t,y0+(y1-y0)*t
        if men(iz,px,py,nx,ny,k).mean()<.8: continue
        m,s0,k1,uchi=sa(G,(px,py,nx,ny))
        if s0<HABA or k1<.8 or uchi>.6*s0: continue
        u=m/s0; T=[[],[]]
        for e,sg in((0,-1),(1,1)):
            x,y=(x0,y0) if e==0 else (x1,y1); a=np.arctan2(y1-y0,x1-x0)+(0 if e else np.pi); miss=0; a0=a
            while miss<5:
                x+=4*np.cos(a); y+=4*np.sin(a)
                if not(8<x<W-8 and 8<y<H-8): break
                nn=(-np.sin(a)*sg,np.cos(a)*sg); o=np.arange(-2,3.); D=toru(G,x+nn[0]*o,y+nn[1]*o,*nn,[-9,-7,-5])-toru(G,x+nn[0]*o,y+nn[1]*o,*nn,[5,7,9]); D=(D.mean(0)@u); b=int((D-.15*np.abs(o)*s0/6).argmax())
                if D[b]>.35*s0 and men(iz,np.array([x]),np.array([y]),*nn,k)[0]:
                    x+=nn[0]*o[b]; y+=nn[1]*o[b]; a+=np.clip(o[b]*sg*.06,-.1,.1); T[e].append((x,y)); miss=0
                    if abs(a-a0)>.35: break
                else: miss+=1
        Q=np.array(T[0][::-1]+[(x0,y0),(x1,y1)]+T[1]); 
        for a,b in zip(Q[:-1],Q[1:]): cv2.line(M:=used.astype(np.uint8),tuple(int(v) for v in a),tuple(int(v) for v in b),1,9); used|=M>0
        a,b=Q[0],Q[-1]; l=float(np.hypot(*(b-a))); 
        if l<NAGA: continue
        v=(b-a)/l; mg=np.abs(v[0]*(Q[:,1]-a[1])-v[1]*(Q[:,0]-a[0])).max()
        if mg>max(4,.05*l): continue                       # まっすぐでない線は、絵柄や本物の境
        R.append([round(l),round(s0,1),[int(v) for v in (*a,*b)]])
    return sorted(R,key=lambda r:-r[0])
def chuu(Z):
    """空だけに囲まれた塊。鳥は小さいので、奥行きの画で 12画素以上だけ"""
    l,n=N.label(Z<6000,np.ones((3,3))); o=[]
    for i,s in enumerate(N.find_objects(l)):
        a=int((l[s]==i+1).sum()); y,x=s
        if 12<=a<Z.size*.03 and y.start>0 and x.start>0 and y.stop<Z.shape[0] and x.stop<Z.shape[1]: o.append([a,round(float(np.median(Z[s][l[s]==i+1])),1),[x.start,y.start,x.stop,y.stop]])
    return sorted(o,reverse=True)
def okure(Z,E):
    """早い画 Z に無くて、30秒の画 E に在る近い物。目が動いた時は比べない"""
    if np.median(np.abs(np.log(E+.1)-np.log(Z+.1)))>.02: return None
    l,n=N.label(N.binary_opening((E<Z*.88)&(E<300))); 
    if not n: return []
    a=np.bincount(l.ravel()); return sorted([[round(100*int(a[i+1])/Z.size,2),round(float(np.median(E[l==i+1])),1),[s[1].start,s[0].start,s[1].stop,s[0].stop]] for i,s in enumerate(N.find_objects(l)) if a[i+1]>Z.size*.0006],reverse=True)[:4]
def miru(d):
    K=json.load(open(d+'/壊れの記録.json')); A=[]; nai=0
    for m in K:
        Z=oku(d,m)
        if Z is None: nai+=1; continue
        E=[q for q in K if q['場面']==m['場面'] and q['向き']==m['向き'] and q['秒']==30]; na=f"{m['場面']} {m['秒']}秒 {m['向き']}"; f=f"{d}/{m['画']}"; fu=f.replace('.jpg','_影無し.jpg'); L=None; H=Z.shape
        for a,z,b in chuu(Z): A.append((f,[v*1704/H[1] for v in b],f'宙 {na}：空に浮く塊 {a}画素 {z}m'))
        if E and E[0] is not m:
            for a,z,b in okure(Z,oku(d,E[0])) or []: A.append((f,[v*1704/H[1] for v in b],f'遅れ {na}：30秒には在る物が無い 画面の{a}% {z}m'))
        if os.path.exists(fu):
            for l,s,b in kireme(lab(f),Z,lab(fu))[:8]: A.append((f,[min(b[0],b[2]),min(b[1],b[3]),max(b[0],b[2]),max(b[1],b[3])],f'切れ目 {na}：長さ{l} 色の差{s}'))
    if nai: print(f'奥行きの無い画 {nai}枚は、切れ目・宙・遅れを調べていない（前の道具で撮った物）')
    for i in range(0,len(A),20):
        I=np.zeros((5*300,4*426,3),np.uint8)
        for j,(f,b,t) in enumerate(A[i:i+20]):
            im=cv2.imread(f); im=cv2.resize(im,(1704,round(im.shape[0]*1704/im.shape[1]))); cx,cy=(b[0]+b[2])/2,(b[1]+b[3])/2; w=max(300,(b[2]-b[0])*1.5,(b[3]-b[1])*1.5*1.45); h=w/1.45; x=int(np.clip(cx-w/2,0,max(0,1704-w))); y=int(np.clip(cy-h/2,0,max(0,im.shape[0]-h))); c=cv2.resize(im[y:y+int(h),x:x+int(w)],(422,292)); X,Y=(j%4)*426,(j//4)*300; k=422/int(w)
            cv2.rectangle(c,(int((b[0]-x)*k)-5,int((b[1]-y)*k)-5),(int((b[2]-x)*k)+5,int((b[3]-y)*k)+5),(0,0,255),1); cv2.putText(c,str(i+j+1),(5,24),0,.8,(0,255,255),2); I[Y:Y+292,X:X+422]=c
        cv2.imwrite(f'{d}/見る所_{i//20}.jpg',I,[cv2.IMWRITE_JPEG_QUALITY,90])
    for i,(f,b,t) in enumerate(A): print(f'  見る所 {i+1}　{t}　{os.path.basename(f)}')
    return A
if __name__=='__main__':
    for d in sys.argv[1:]: print(d); miru(d)
