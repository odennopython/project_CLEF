"""物と土の間（docs/29 作法3）：壁・塀・石段の根もとへ、土地の決まりで置く。部品班の v_kiwa_*（z=0 が壁の外の面、+z が外、y=0 が地面）。まだ無い名は飛ばす。
決まり：砂＝海からの風（南西→北東）が当たって落ちる、風下と入隅／雨垂れ＝軒の下だけ／崩れ＝塩のかかる海側の壁／藁＝草屋根の軒と納屋／段＝一段おきでなく、人の通らない端"""
import math,numpy as np
from land import *
WIND=(.62,-.78)   # 風の行く先（南西の海から北東へ）
GRASS={'父の家','漁師の夫婦','五人の家族','荷を預かる女','棺屋','縫い物の老女'}
def main(V,sx,sz,y0,K):
    M=K['modules']; g=np.random.default_rng(17); has=lambda n:n in M; V['build']=[q for q in V['build'] if not q.get('kiwa')]; out=[]
    def put(n,x,z,a,s=1.,y=None):
        if not has(n): return
        i,j=int(round((z-Z0)/ST)),int(round((x-X0)/ST))
        if not(0<=i<nz and 0<=j<nx) or WATER[i,j]: return
        out.append(dict(m=n,x=round(x-sx,3),z=round(z-sz,3),a=round(a,3),s=round(s,2),kiwa=1,**({} if y is None else {'y':round(y-y0,3)})))
    walls=[]   # 面の真ん中 x,z、外向き、長さ、軒か、家の名
    for k,b in HOUSES.items():
        for bi,q in enumerate(b['blocks']):
            cx,cz,a,w,d=blk(b,q)
            for u,v,L_,eave in((w/2,0,d,1),(-w/2,0,d,1),(0,d/2,w,0),(0,-d/2,w,0)):
                c,s=math.cos(a),math.sin(a); x,z=cx+u*c+v*s,cz-u*s+v*c; an=a+math.atan2(u,v); walls.append((x,z,an,L_,eave,k,door(b,0) if bi==0 else None))
    for nm,a_,b_,c_,e_,t,kk in WALLS:
        L_=math.hypot(c_-a_,e_-b_); an=math.atan2(c_-a_,e_-b_)+math.pi/2; mx,mz=(a_+c_)/2,(b_+e_)/2
        for sg in(1,-1): walls.append((mx+math.sin(an)*sg*kk/2,mz+math.cos(an)*sg*kk/2,an+(0 if sg>0 else math.pi),L_,0,nm,None))
    for x,z,an,L_,eave,k,dr in walls:
        nx_,nz_=math.sin(an),math.cos(an); gl=float(at(H,x+nx_*.5,z+nz_*.5)); lee=nx_*WIND[0]+nz_*WIND[1]; sea=nz_*.8-nx_*.6; u=-L_/2+.6+g.random()*.8
        base=HOUSES[k]['y'] if k in HOUSES else gl
        if abs(gl-base)>.6 and k in HOUSES: continue   # 土台が見えている崖側は、根もとが無い
        while u<L_/2-.5:
            px,pz=x+nz_*u,z-nx_*u; ox,oz=px+nx_*.35,pz+nz_*.35; near_d=dr is not None and math.hypot(px-dr[0],pz-dr[1])<1.0
            i,j=int(round((oz-Z0)/ST)),int(round((ox-X0)/ST)); free=0<=i<nz and 0<=j<nx and not HOUSE[i,j] and abs(float(H[i,j])-gl)<.35; t=g.random()
            if free and not near_d:
                if lee>.25 and t<.55: put('v_kiwa_suna_'+'abc'[int(g.integers(3))],px,pz,an,g.uniform(.85,1.2)); u+=1.4
                elif eave and t<.6: put('v_kiwa_ama_'+'abc'[int(g.integers(3))],px,pz,an,g.uniform(.9,1.15)); u+=1.2
                elif sea>.35 and t<.65: put('v_kiwa_ishi_'+'abc'[int(g.integers(3))],px,pz,an,g.uniform(.8,1.2)); u+=1.
                elif k in GRASS and eave and t<.85: put('v_kiwa_wara_'+'ab'[int(g.integers(2))],px,pz,an,g.uniform(.8,1.1)); u+=.7
            u+=.9+g.random()*1.3
    for ln in('狭い口','くぐり路地','沢の石段','大石段・一','大石段・二','下の石段','中から下へ'):   # 石段：両端の入隅に土、欠けた角
        q=along(LANES[ln],.05); last=q[0,2]; c0=0
        for i in range(2,len(q)-2):
            if abs(q[i,2]-last)<.2: continue
            up=q[i,2]>last; last=q[i,2]; c0+=1; t=q[i+1,:2]-q[i-1,:2]; t/=np.hypot(*t)+1e-9; t=t if up else -t; r=g.random(); sd=1 if g.random()<.5 else -1; e=q[i,3]/2-.22
            if r<.42: put('v_kiwa_dan_'+'abc'[int(g.integers(3))],q[i,0]-t[1]*sd*e,q[i,1]+t[0]*sd*e,math.atan2(-t[0],-t[1]),g.uniform(.8,1.1),float(min(q[i-1,2],q[i+1,2])))
            elif r<.52: put('v_kiwa_kado_'+'abc'[int(g.integers(3))],q[i,0]-t[1]*sd*e*.6,q[i,1]+t[0]*sd*e*.6,math.atan2(-t[0],-t[1]),1.,float(max(q[i-1,2],q[i+1,2])))
    V['build']+=out; print('根もと',len(out),'置き場の候補の壁',len(walls))
