"""まわりの世界を切り抜く。 around.py <作り直した世界の根>（この区画の旧い拠点と design/land を外して build_world.py を回したもの）→ around.npz（h, 歩く網までの距離）"""
import sys,json,glob,numpy as np,os
R=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,R+'/tools'); import massif
W=json.load(open(R+'/design/world.json')); G=[json.load(open(f)) for f in sorted(glob.glob(R+'/design/regions/*.json'))]
for g in G: g['sites']=[s for s in g.get('sites',[]) if s['id'] not in('sake_kudari',)]
N=2561; net=massif.net(W,G,N,2,2560); h=np.load(R+'/build/world.npz')['h']; x0,x1,z0,z1=-1500,-620,-1260,-420
s=(slice((z0+2560)//2,(z1+2560)//2+1),slice((x0+2560)//2,(x1+2560)//2+1)); np.savez_compressed(HERE+'/around.npz',h=h[s].astype('f4'),net=net[s].astype('f4'),x0=x0,z0=z0); print(h[s].shape)
