# 鍛冶の煙突の、壁から20cm離れて浮いていた梁を壁へ寄せる（nk の mura_15.bin へ書く）。二度回しても同じ：元は本物から読み、動かした塊の位置を絶対値で決める
import sys,json,numpy as np
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
K=json.load(open('/home/user/project_CLEF/choso/game/assets/kit.json'));e=K['v_kaji_ento'];p='nk/'+e['f'];b=bytearray(open(p,'rb').read());P=np.frombuffer(bytes(b[e['o']:e['o']+e['v']*12]),'<f4').reshape(-1,3).copy()
T=np.frombuffer(bytes(b),'<u2',e['i'],e['o']+e['v']*20).reshape(-1,3).astype(int);_,w=np.unique(np.round(P/.004).astype(np.int64),axis=0,return_inverse=True);w=w.ravel();W=w[T];m=w.max()+1;L=cc(coo_matrix((np.ones(len(W)*2),(np.r_[W[:,0],W[:,1]],np.r_[W[:,1],W[:,2]])),shape=(m,m)),directed=False)[1][w]
c=[l for l in np.unique(L) if np.ptp(P[L==l][:,0])>2.5 and np.ptp(P[L==l][:,1])<.2 and P[L==l][:,1].min()>7.4];print(len(c),[P[L==l].min(0) for l in c],[P[L==l].max(0) for l in c]);assert len(c)==1
s=L==c[0];P[s,2]+=.742-P[s,2].min();b[e['o']:e['o']+e['v']*12]=P.astype('<f4').tobytes();open(p,'wb').write(b)
