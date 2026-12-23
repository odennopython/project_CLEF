"""一望（道から40m）で同じ部品が7つ以上並ぶ所を減らす差し替えを選び、swap.json に書く"""
import json,math,re,collections,sys,os,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
if os.path.exists(HERE+'/swap.json'):os.remove(HERE+'/swap.json')
import compile as C
from scipy.spatial import cKDTree
S=C.load();R=json.load(open(C.R+'build/roads.json'))['roads'];BX=(-1210,1420,-850,1720);Y=[]
for q in R.values():
    X=np.array(q,float)[:,:2];c=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))];u=np.arange(0,c[-1]+1e-6,10.);Z=np.c_[np.interp(u,c,X[:,0]),np.interp(u,c,X[:,1])];Y+=[z for z in Z if BX[0]<=z[0]<=BX[2] and BX[1]<=z[1]<=BX[3]]
Y=np.array(Y);ROW={'pew','torch','grave','chain_post','lantern_post','stub','pier','boardwalk','jetty','stairs','net_rack','barricade','wall','wallb'}
G=collections.defaultdict(list)
for s in S:
    for b in s['build']:
        i=np.nonzero(np.hypot(Y[:,0]-b['wx'],Y[:,1]-b['wz'])<40)[0]
        G[b['v'],b['c']].append((b['m'],i))
N=collections.defaultdict(lambda:np.zeros(len(Y)));st={k:0 for k in G}
def mod(k,w,m):
    return m if w==0 else C.AB[C.ALT[k[1]][w-1][0].rstrip('!')]
for k,L in G.items():
    for m,i in L:N[m][i]+=1
f=lambda ms:sum((np.maximum(N[m]-6,0)+(N[m]>6)*1.5).sum() for m in ms if m not in ROW)
import random
random.seed(5);KEY=[k for k in G if C.ALT.get(k[1])]
def setw(k,w):
    for m,i in G[k]:N[mod(k,st[k],m)][i]-=1
    st[k]=w
    for m,i in G[k]:N[mod(k,w,m)][i]+=1
def score():
    b=np.zeros(len(Y));
    for m in list(N):
        if m not in ROW:b=np.maximum(b,np.minimum(np.maximum(N[m]-6,0),4))
    return (b>0).sum()+.15*b.sum()+.004*sum(v!=0 for v in st.values())
cur=score();best=(cur,dict(st));T=1.
for it in range(160000):
    k=random.choice(KEY);o=st[k];w=random.randrange(len(C.ALT[k[1]])+1)
    if w==o:continue
    setw(k,w);v=score()
    if v<=cur or random.random()<math.exp((cur-v)/T):
        cur=v
        if v<best[0]:best=(v,dict(st))
    else:setw(k,o)
    T=max(.03,T*.99996)
for k in KEY:setw(k,best[1][k])
bad=np.zeros(len(Y),bool)
for m in list(N):
    if m not in ROW:bad|=N[m]>6
print('超える地点',int(bad.sum()),'/',len(Y),{m:int((N[m]>6).sum()) for m in N if m not in ROW and (N[m]>6).any()},[tuple(Y[i].round()) for i in np.nonzero(bad)[0]])
o=collections.defaultdict(dict)
for k,w in st.items():
    if w:o[k[0]][k[1]]=w
json.dump(o,open(HERE+'/swap.json','w'));print('差し替え',len(o))
