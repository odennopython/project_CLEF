import numpy as np, json
R='/home/user/project_CLEF/choso'
w=np.load(R+'/build/world.npz'); H=2560
h=w['h'];reg=w['reg'].argmax(-1).astype('i1');path=w['path'];hi=w['high'];lo=w['low']
# crop x 800..2560 z -1500..1900
x0,x1,z0,z1=800,2560,-1500,1900
s=np.s_[(z0+H)//2:(z1+H)//2+1,(x0+H)//2:(x1+H)//2+1]
np.savez('crop.npz',h=h[s],reg=reg[s],path=path[s].astype('f4'),o=np.array([x0,z0]))
g=np.hypot(*np.gradient(h,2)); m=(reg==3)
hs=h[m]; print('kuro cells km2',m.sum()*4e-6,'land low',(m&(h>-.55)).sum()*4e-6,'high',(m&(h>2.75)).sum()*4e-6,'walk',(m&(h>-1.15)&(g<1)).sum()*4e-6)
for a,b in((-1.85,1.45),(1.45,2.4),(2.4,6),(6,15),(15,40),(40,90),(90,200)): print(a,b,(m&(h>a)&(h<=b)&(g<1)).sum()*4e-6)
j,i=np.where(m.T&(h.T>-.9)); print('x',j.min()*2-H,j.max()*2-H,'z',i.min()*2-H,i.max()*2-H)
