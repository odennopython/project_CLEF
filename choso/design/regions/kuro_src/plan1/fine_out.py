"""0.5m の土地を design/fine/kuro_naritachi.npz へ書く（番号は tools/fine.py の頭）"""
from land import *
sl=np.degrees(np.arctan(np.hypot(*np.gradient(h,ST)))); K=np.zeros(X.shape,np.uint8); wet=np.zeros(X.shape,np.uint8)
K[(sl>48)&((dK<4)|(dg<28)&(db<3)|(dA<5)&(dA>-3)|(dB<4)&(dB>-3))]=6
for q in ISL: K[(np.hypot((X-q[0])/q[2],(Z-q[1])/q[3])<1.25)&(sl>38)]=6
for k,t in T.items():
    e_=nd.binary_dilation(t['m'],iterations=3)&~nd.binary_erosion(t['m'],iterations=2); K[e_&(sl>45)&(K!=6)]=5
    if k[0]=='H': K[t['m']]=8
    elif k[0]!='Q': K[t['m']&(K==0)]=2
for k,(p,w_,n) in RD.items(): K[(seg(curve(p))[0]<w_/2)&(K!=5)]=10 if k=='minami' else 1
K[T['T4']['m']&(h<11.)]=12; D,V,_=seg(curve(GU)); m=D<1.5; K[m]=3; wet[D<1.]=235
for P_ in RILL: K[seg(P_)[0]<.8]=3
m=T['W1']['m']; K[m]=3; wet[m]=255
w=sm(0,6,edge); np.savez_compressed(C+'/design/fine/kuro_naritachi.npz' if len(__import__('sys').argv)<2 else __import__('sys').argv[1],h=h.astype('f4'),w=w.astype('f4'),kind=K,wet=wet,x0=np.float32(X0),z0=np.float32(Z0),step=np.float32(.5)); print('書いた',np.bincount(K.ravel()),h.shape)
