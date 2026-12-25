import json,numpy as np
from collections import Counter
L=json.load(open('l.json'));P=np.fromfile('p.f4','<f4').reshape(-1,4);ng=np.load('ng.npy');M=json.load(open('m.json'))
# 下に別の岩が在るか：自分の下の点のすぐ下に、他の岩の上の面
off=np.r_[0,np.cumsum([m[6] for m in M])]
from collections import defaultdict
C=defaultdict(list);own=np.repeat(np.arange(len(M)),np.diff(off));key=np.floor(P[:,0]/1.).astype(int)*100000+np.floor(P[:,2]/1.).astype(int);o=np.argsort(key);ks=key[o];st=np.r_[0,np.flatnonzero(np.diff(ks))+1];D={int(ks[a]):(a,b) for a,b in zip(st,np.r_[st[1:],len(ks)])}
sup=np.zeros(len(M),bool)
for i in np.flatnonzero(ng):
    n=0
    for j in range(off[i],off[i+1]):
        kx=int(np.floor(P[j,0]))*100000+int(np.floor(P[j,2]))
        a,b=D[kx];q=o[a:b];q=q[own[q]!=i]
        if len(q) and ((P[q,3]>P[j,1]-.25)&(P[q,1]<P[j,1])).any(): n+=1
    sup[i]=n>=3
sl0=np.array([l[8] for l in L]);f=ng&~(sup&(sl0<1.));np.save('f.npy',f);k=np.array([l[1] for l in L]);sl=np.array([l[8] for l in L]);fl=np.array([l[11] for l in L]);bu=np.array([l[12] for l in L]);w=np.array([l[7] for l in L]);x=np.array([l[2] for l in L]);z=np.array([l[4] for l in L])
print('浮き',ng.sum(),'別の岩に載る',(ng&sup).sum(),'本当に支え無し',f.sum(),'急',(f&(sl>1)).sum(),'中',(f&(sl<=1)&(sl>.36)).sum(),'平',(f&(sl<=.36)).sum())
maru=np.array([s.startswith(('boulder','greyrock','mossrock','slag','shorerock')) for s in k])
hari=maru&(sl>1.2)&(fl>.30)&(bu<.6)&(w>1.)&~f&~ng;print('丸い岩が50度より急な壁に貼り付いて、下の面が見える（浮いてはいない）',hari.sum());np.save('hari.npy',hari)
IX=json.load(open('/home/user/project_CLEF/choso/game/assets/world/index.json'));print(IX.keys())

# 崖の部品がほとんど壁に埋まり、出ている所が切れ切れの塊に見える物
from scipy.ndimage import label
G=np.fromfile('g.f4','<f4');kak=np.zeros(len(M),bool);isl=np.zeros(len(M),int)
for i,m in enumerate(M):
    if not m[1].startswith(('cliff','face','coast')) or sl[i]<1.2: continue
    p=P[off[i]:off[i+1]];g=G[off[i]:off[i+1]];lo=p[:,[0,2]].min(0);hi=p[:,[0,2]].max(0);c=np.clip(((p[:,[0,2]]-lo)/(hi-lo)*6.999).astype(int),0,6);A=np.zeros((7,7));A[c[:,0],c[:,1]]=p[:,3]-g>.35;isl[i]=label(A,np.ones((3,3)))[1];v=A.mean();kak[i]=(isl[i]>=2 or v<.22) and v>0
kak&=~f;np.save('kak.npy',kak);print('崖の部品のうち、埋まって切れ切れに出ている物',kak.sum(),'／',sum(m[1].startswith(('cliff','face','coast')) for m in M))
json.dump([[*l[:6],int(a),int(b),int(c)] for l,a,b,c in zip(L,f,hari,kak) if a or b or c],open('naosu.json','w'))
