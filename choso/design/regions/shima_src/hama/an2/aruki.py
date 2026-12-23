"""歩きの机上の試験：本編の W.move と同じ決まり（傾き1.25 を超える登りは止まる）を、0.5m の地面の上で回す。目印へ真っすぐ倒し続ける五通り＋斜めに壁へ押す人"""
import suna as Sn, sys; from hama import *
def G(x,z): return float(Sn.G(x,z))
def move(p,dx,dz,slide):
    def step(ax,az):
        d=math.hypot(ax,az); up=G(p[0]+ax,p[1]+az)-G(*p)
        if up>d*1.25+.02: return False
        p[0]+=ax; p[1]+=az; return True
    if step(dx,dz): return
    if slide:
        d=math.hypot(dx,dz) or 1; X_,Z_=p[0]+dx/d*.2,p[1]+dz/d*.2; gx=G(X_+.3,Z_)-G(X_-.3,Z_); gz=G(X_,Z_+.3)-G(X_,Z_-.3); l=math.hypot(gx,gz); k=(dz*gx-dx*gz)/l if l>.1 else 0
        if abs(k)>d*.12:
            for o in(0,-.25):
                if step(-gz/l*k+gx/l*o*d,gx/l*k+gz/l*o*d): return
    step(dx,0); step(0,dz)
W0=[[-2.1,235.2],[5.5,234.4],[13,231],[17,224.6],[14.4,217.4],[7,214.4],[-.6,212.4],[-4.4,206.8],[-2.6,201.8],[1.2,197.4],[1.6,190],[2.4,183],[3,176]]
for name,WP in(('村の目印',W0),('新しい筋',[list(q[int(np.searchsorted(u,ub+v)),:2]) for v in np.arange(0,uc-ub+18,5)])):
    for slide in(0,1):
        for off in(-1.4,-.7,-.35,0,.35,.7,1.4):
            r=[]
            for v in(1.6,4.25):
                Q=[]
                for i_ in range(len(WP)): a,b=WP[max(0,i_-1)],WP[min(len(WP)-1,i_+1)]; l=math.hypot(b[0]-a[0],b[1]-a[1]); Q.append((WP[i_][0]-(b[1]-a[1])/l*off,WP[i_][1]+(b[0]-a[0])/l*off))
                p=list(Q[0]); t=stop=0; n=1; wh_={}
                while n<len(Q) and t<120:
                    dx,dz=Q[n][0]-p[0],Q[n][1]-p[1]; D_=math.hypot(dx,dz)
                    if D_<.7: n+=1; continue
                    o=tuple(p); move(p,dx/D_*v/60,dz/D_*v/60,slide); t+=1/60
                    if math.hypot(p[0]-o[0],p[1]-o[1])<v/60*.35: stop+=1/60; k_=(round(p[0]),round(p[1])); wh_[k_]=wh_.get(k_,0)+1
                r.append(f"{'○' if n>=len(Q) else '×'}{t:.0f}秒 止{stop:.1f} {sorted(wh_.items(),key=lambda a:-a[1])[:2] if stop>.2 else ''}")
            print(name,'滑り' if slide else '今の','ずれ',off,*r)
# 前へ倒し続けるだけの人：道の向きから±25〜50度ずれて壁に当たり、そのまま押す。3秒で何m進むか（道に沿って）
for slide in(0,1):
    R_=[]
    for v in np.arange(3,uc-ub-3,1.):
        k=int(np.searchsorted(u,ub+v)); 
        for da in(-50,-35,-25,25,35,50):
            a=math.atan2(TG[k,0],TG[k,1])+math.radians(da); p=list(q[k,:2]); 
            for _ in range(180): move(p,math.sin(a)*3/60,math.cos(a)*3/60,slide)
            k2=int(np.argmin(np.hypot(q[:,0]-p[0],q[:,1]-p[1]))); R_.append((u[k2]-u[k],v,da))
    R_.sort(); print('斜め押し','滑り' if slide else '今の','2m未満しか進めない割合',round(np.mean([r[0]<2 for r in R_]),2),'最小',[tuple(np.round(r,1).tolist()) for r in R_[:4]])
