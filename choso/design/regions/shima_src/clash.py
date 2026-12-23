"""①道の上に当たりのある物 ②物どうしの食い込み（同じ種類の列・小さい物・建物の中の家具は除く） ③急斜面で浮く・刺さる大きな物"""
import json,math,os,numpy as np
from terr import *
R=json.load(open(HERE+'/../shima.json')) if 'HERE' in globals() else json.load(open(os.path.dirname(os.path.abspath(__file__))+'/../shima.json'))
K=json.load(open(ROOT+'/design/kit.json'))['modules']; E=json.load(open(ROOT+'/game/assets/env.json')); eb=open(ROOT+'/game/assets/env.bin','rb').read(); SZ={}
for k,e in E.items(): q=np.frombuffer(eb,'<f4',e['v']*3,e['o']).reshape(-1,3); SZ[k]=(q.max(0)-q.min(0))
for k,v in K.items(): SZ.setdefault(k,np.array(v.get('bbox') or v['size'],float))
B=[(q['m'],s['x']+q['x']+1150,s['z']+q['z']-1960,q.get('a',0),q.get('s',1),q['v'],q) for s in R['sites'] for q in s['build'] if q['m'] in SZ]
OPEN='arch archb root_arch gate whale_rib boardwalk jetty bridge stairs ledge_stairs log_a log_b branch_1 branch_2 branch_3 bones slab_a tent roof_ruin reedhut house cliff_b cliff_a cityhouse_c lighthouse sunken_hall slag'.split()
sg=[(p['id'],a[0]+1150,a[1]-1960,b[0]+1150,b[1]-1960) for p in R['paths'] for a,b in zip(p['p'],p['p'][1:])]
def dseg(x,z,a,b,c,d): t=max(0,min(1,((x-a)*(c-a)+(z-b)*(d-b))/max(1e-9,(c-a)**2+(d-b)**2))); return math.hypot(x-a-t*(c-a),z-b-t*(d-b))
print('道の上')
for m,x,z,a,s,v,q in B:
    if m in OPEN: continue
    r=float(min(SZ[m][0],SZ[m][2]))*s/2*.8; w=[(round(dseg(x,z,*g[1:]),1),g[0][8:]) for g in sg]; d=min(w)
    if d[0]<r+.45: print('  ',m,v,round(x,1),round(z,1),'道から',d)
print('食い込み')
ROOM='tent roof_ruin reedhut house cityhouse_c lighthouse arch archb root_arch whale_rib sunken_hall wreck ship_broken cliff_a cliff_b hulk shrine gate wall wallb'.split()
def rect(b): c,s=math.cos(b[3]),math.sin(b[3]); w,l=SZ[b[0]][0]*b[4]/2*.72,SZ[b[0]][2]*b[4]/2*.72; return [(b[1]+u*c+v*s,b[2]-u*s+v*c) for u,v in((-w,-l),(w,-l),(w,l),(-w,l))]
def hit(P,Q):
    for A in(P,Q):
        for i in range(4):
            nx,nz=A[i][1]-A[(i+1)%4][1],A[(i+1)%4][0]-A[i][0]; p=[x*nx+z*nz for x,z in P]; q=[x*nx+z*nz for x,z in Q]
            if max(p)<=min(q) or max(q)<=min(p): return False
    return True
n=0
RB_=[rect(b) for b in B]
for i in range(len(B)):
    for j in range(i+1,len(B)):
        a,b=B[i],B[j]
        if a[0]==b[0] or a[0] in ROOM or b[0] in ROOM or math.hypot(a[1]-b[1],a[2]-b[2])>12: continue
        if hit(RB_[i],RB_[j]): n+=1; print('  ',a[0],b[0],a[5],b[5],(round(a[1],1),round(a[2],1)),(round(b[1],1),round(b[2],1)))
print(n)
print('斜面の大きい物')
for m,x,z,a,s,v,q in B:
    w=float(max(SZ[m][0],SZ[m][2]))*s
    if w<3 or m in('cliff_a','cliff_b','wall','wallb','log_a','coast_b'): continue
    c,k=math.cos(a),math.sin(a); W_,D_=SZ[m][0]*s/2*.8,SZ[m][2]*s/2*.8; H_=[float(h(CX+x+u*c+t*k,CZ+z-u*k+t*c)) for u,t in((-W_,-D_),(W_,-D_),(W_,D_),(-W_,D_),(0,0))]; g=H_[4]-(q.get('sink') or 0); f=g-min(H_)
    if f>.9 and q.get('y') is None: print('  ',m,v,(round(x),round(z)),'端が浮く',round(f,1),'埋まる',round(max(H_)-g,1))
