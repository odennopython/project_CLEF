import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools')
import numpy as np, bake_gi as B
G=B.geo(); print(len(G)); bad=[k for k,(P,I,e) in G.items() if I.max()>=len(P) or not np.isfinite(P).all() or abs(np.linalg.norm(P,axis=1).max()-e['r'] if 'r' in e else 0)>.1]; print('bad',bad)
for n in ['cliff_a','face_a','face_b','cliff_b']:
    P,I,e=G[n]; print(n,P.min(0).round(1),P.max(0).round(1), np.percentile(P[:,2],[5,25,50,75,95]).round(1))
