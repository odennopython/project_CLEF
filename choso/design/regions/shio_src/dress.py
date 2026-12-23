"""出来事の跡で場を埋める。dress.txt を読み、当たりと道すじを避けて置く。置けない物は LOST に残す"""
import math,random
from lib import DIM,PI
AL=dict(branch=['branch_1','branch_2','branch_3'],boulder=['boulder_a','boulder_b','boulder_c','boulder_d','boulder_e'],slab=['slab_a','boulder_d'],log=['log_a','log_b'],stump=['stump_a','stump_b'],shorerock=['shorerock_a'],slag=['slag'])
LOW={'branch_1','branch_2','branch_3','bones','slab_a'}
SC=dict(crates=.85,cart=.9,boat=.9,net_rack=.9,coral_a=.8,coral_b=.8,whale_rib=.8,whale_skull=.8,column_fallen=.8,shorerock_a=.8,coffin=1,stub=.9)
LOST=[]
def rad(m,s=1): d=DIM[m];return max(d[0],d[2])*.42*s
def spec(f='dress.txt'):
    o={}
    for l in open(f):
        l=l.strip()
        if l and l[0]!='#':i,c=l.split('|',1);o.setdefault(i,[]).extend(c.split(';'))
    return o
def dress(s,cmds):
    R=random.Random('dress'+s.d['id']);A=s.d.get('arena');A=(A[0] if isinstance(A,list) else A)
    def free(x,z,r):
        for b in s.d['build']:
            if math.hypot(b['x']-x,b['z']-z)<rad(b['m'],b.get('s',1))*.85+r:return False
        for k in('foes','items'):
            for f in s.d[k]:
                if math.hypot(f['x']-x,f['z']-z)<r+1.3:return False
                for p in f.get('path') or []:
                    if math.hypot(p[0]-x,p[1]-z)<r+1.2:return False
        for g in s.d['gates']:
            if math.hypot(g['x']-x,g['z']-z)<r+3:return False
        for b in([s.d['bell']] if isinstance(s.d.get('bell'),dict) else s.d.get('bell') or []):
            if math.hypot(b['x']-x,b['z']-z)<r+2.6:return False
        if A and abs(x-A['x'])<A['w']-1+r*.4 and abs(z-A['z'])<A['l']-1+r*.4 and r>.9:return False
        return True
    def one(m,x,z,a,sc=None,tilt=.06):
        m=R.choice(AL[m]) if m in AL else m;sc=(sc or 1)*SC.get(m,1)*R.uniform(.9,1.1);r=rad(m,sc)*(.6 if m in LOW else 1)
        for t in range(90):
            q=t*.22;u,v=x+q*math.cos(t*2.4),z+q*math.sin(t*2.4)
            if free(u,v,r):
                s.put(m,u,v,a+R.uniform(-.25,.25),sc,sink=.12*sc+(.25 if m in('cart','boat','coffin','crates') and R.random()<.4 else 0),rx=R.uniform(-tilt,tilt),rz=R.uniform(-tilt,tilt)*(2 if m in('boat','cart') else 1));return
        LOST.append((s.d['id'],m,x,z))
    for c in cmds:
        p=c.split();k=p[0]
        if k in('T','W'):
            M=p[1].split(',');x0,z0,x1,z1=map(float,p[2:6]);n=int(p[6]);miss={int(v) for v in p[7:]};a=math.atan2(-(z1-z0),x1-x0)
            for i in range(n):
                if i in miss:continue
                t=i/max(1,n-1);j=0 if k=='W' else 1.6
                one(M[i%len(M)],x0+(x1-x0)*t+R.uniform(-j,j),z0+(z1-z0)*t+R.uniform(-j,j),a if k=='W' else R.uniform(0,2*PI),None if k=='W' else 1.12-.3*t,.04 if k=='W' else .14)
        elif k=='H':
            M=p[1].split(',');x,z=float(p[2]),float(p[3]);n=int(p[4]);r=float(p[5])
            for i in range(n):q=i*2.4+R.random();one(M[i%len(M)],x+r*.7*math.cos(q),z+r*.7*math.sin(q),q,1.05-.1*i,.12)
        elif k in('O','I'):
            M=p[1].split(',');x,z,r,a0,a1=map(float,p[2:7]);n=int(p[7])
            for i in range(n):
                q=math.radians(a0+(a1-a0)*i/max(1,n-1)+R.uniform(-5,5));one(M[i%len(M)],x+(r+R.uniform(-1,1))*math.cos(q),z+(r+R.uniform(-1,1))*math.sin(q),math.atan2(math.cos(q),math.sin(q))+(PI if k=='I' else 0))
        else:one(k,float(p[1]),float(p[2]),math.radians(float(p[3])),float(p[4]))
