import os,sys,json,numpy as np
G=sys.argv[1];H0='.';sys.argv=['x',G];sys.path.insert(0,'.');src=open('uki.py').read();exec(src[:src.index("if __name__=='__main__':")]);E=src[src.index("    bf={};MS={}"):src.index("    m=np.flatnonzero")];exec('\n'.join(l[4:] for l in E.split('\n')))
def comp(q,yaw=0,dx=0,dz=0,only=None):
    n=kn[r['k'][q]];Q,C,k,ar=mesh(n);qq=r['q'][q].astype(float);Rm=Ro.from_euler('y',yaw).as_matrix()@Ro.from_quat(qq/np.linalg.norm(qq)).as_matrix();s=r['s'][q]/8192;y1=gr(np.array([x[q]+dx]),np.array([z[q]+dz]))[0]+y[q]-gr(x[q:q+1],z[q:q+1])[0];P=Q@Rm.T*s+[x[q]+dx,y1,z[q]+dz];return P,C,k,ar
K_=K['v_kaji_ento'];print(K_);print(mesh('v_kaji_ento')[0][mesh('v_kaji_ento')[1]==0].min(0),r['q'][125438],r['q'][125036])
MV=[]
for q in(124874,125035,125036,125027):
    best=None
    P,C,k,ar=comp(q);g=P[:,1]-gr(P[:,0],P[:,2]);lo=np.full(k,9.);np.minimum.at(lo,C,g);hi=np.full(k,-9.);np.maximum.at(hi,C,g);print(q,'いま 浮き',round(lo.max(),3),'埋まり',round((hi<0).mean(),2))
    for dx in np.arange(-.6,.61,.15):
        for dz in np.arange(-.6,.61,.15):
            for yaw in np.arange(0,6.28,.52):
                P,C,k,ar=comp(q,yaw,dx,dz);g=P[:,1]-gr(P[:,0],P[:,2]);lo=np.full(k,9.);np.minimum.at(lo,C,g);hi=np.full(k,-9.);np.maximum.at(hi,C,g);sh=lo.max()-.0;bur=(hi-max(0,sh)<.0).mean()   # 一番浮く石が着くまで下げた時、埋まり切る石の割合
                sc=max(0,sh)+bur*.5+(abs(dx)+abs(dz)+min(yaw,6.28-yaw)*.1)*.05
                if best is None or sc<best[0]: best=(sc,dx,dz,yaw,sh,bur)
    MV.append((q,)+tuple(round(float(v),3) for v in best[1:4])+(round(max(0,float(best[4])),3),));print(q,kn[r['k'][q]],x[q].round(2),z[q].round(2),[round(float(v),3) for v in best])

json.dump(MV,open('ugoki.json','w'))