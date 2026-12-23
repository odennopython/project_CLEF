"""登りの机上の試験：山の面の根もとから、いちばん急な向きへ登り、立てる所（傾き45度より緩い、本編の climb.js が立つ所に近い）までの高さを測る。息100で登れるのは約20m"""
from yama import *; import sys
def run(h,M,name):
    rng=np.random.default_rng(4); g=lambda x,z:float(map_coordinates(h,[[(z+H0)/ST],[(x+H0)/ST]],order=1,mode='nearest')[0]); J,I=np.nonzero(M>.6); R_=[]
    k=rng.permutation(len(J))[:9000]
    for n in k:
        x,z=I[n]*ST-H0,J[n]*ST-H0; gx,gz=(g(x+1,z)-g(x-1,z))/2,(g(x,z+1)-g(x,z-1))/2; s=math.hypot(gx,gz)
        if s>.8: continue
        # 上りの向きへ 4m 以内に壁があるか
        dx,dz=gx/(s+1e-6),gz/(s+1e-6); a=[g(x+dx*t,z+dz*t) for t in(1.5,3,4.5)]
        if max((a[1]-a[0])/1.5,(a[2]-a[1])/1.5)<1.25: continue
        y0=g(x,z); px,pz=x,z; rest=0
        for t in range(120):
            px+=dx*.75; pz+=dz*.75; q=(g(px+.75*dx,pz+.75*dz)-g(px,pz))/.75
            if t>4 and q<.9:
                rest+=1
                if rest>=2: break
            else: rest=0
        R_.append(g(px,pz)-y0)
    R_=np.array(R_); print(name,'面',len(R_),'立てる所までの高さ 中央 %.0fm、9割 %.0fm、20m以内 %.0f%%、24m超え %.0f%%'%(np.median(R_),np.percentile(R_,90),(R_<=20).mean()*100,(R_>24).mean()*100)); return R_
D=np.load('/tmp/claude-0/s/678062605581/scratchpad/outer/yama.npz'); run(D['h0'],D['M'],'前'); run(D['h'],D['M'],'後')
