"""主役の見え方：道に沿って4秒ごとに、画の何%を宙の船が占めるか（家・帆布・足場の遮りも入れて、深さで判定）"""
import math,ctypes,numpy as np,mini as M,boxes as B,miru as R
T,C=M.scene(); n=0; off=len(T)-sum(len(v) for m in B.MODS for v in m.P.values()); K=np.zeros_like(C); hero={'soko_fune_minami':0,'soko_fune_kita':0,'soko_fune_naka':0,'soko_fune_kanpan':0}
for m in B.MODS:
    for v in m.P.values():
        if m.n in hero: K[off:off+len(v)]=1.
        off+=len(v)
def share(e,yaw,pit,W=256,H=144,fov=62):
    cam=np.array([*e,yaw,pit,math.radians(fov),0],'f4'); zb=np.zeros((H,W),'f4'); im=np.zeros((H,W,3),'f4'); M.LIB.tris(M.PF(T),M.PF(K),ctypes.c_long(len(T)),ctypes.c_long(M.CULL),M.PF(cam),W,H,M.PF(zb),M.PF(im)); return float((im[...,0]>.5).mean()),float((zb<=0).mean())
if __name__=='__main__':
    import json; out={}
    for nm,P in(('上の道',R.P1),('下の道',R.P2)):
        o,y=R.walk(P); r=[]
        for t in np.arange(0,o[-1,3],4): i=int(np.argmin(abs(o[:,3]-t))); s,k=share((o[i,0],o[i,1]+1.65,o[i,2]),y[i],-.06); r.append((int(t),round(o[i,1]),round(s*100,1),round(k*100)))
        out[nm]=r; print(nm,'（秒,高さ,船%,空%）',r)
    json.dump(out,open('mieru.json','w'),ensure_ascii=False)
