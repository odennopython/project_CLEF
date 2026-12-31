# 二組の画を比べる：python3 naraberu.py 前の名 後の名 [差を並べた画の出力先]　（naraberu.cjs の出力。平均の差、10/40 段より違う画素の割合、一番違う 64 画素四方の場所）
import sys,glob,os
import numpy as np
from PIL import Image
a,b=sys.argv[1:3]; o=sys.argv[3] if len(sys.argv)>3 else None
for f in sorted(glob.glob(a+'_*.png')):
    g=b+f[len(a):]
    if not os.path.exists(g): print('無い',g); continue
    A,B=[np.asarray(Image.open(q).convert('RGB')).astype(int) for q in (f,g)]
    if A.shape!=B.shape: print('大きさが違う',f); continue
    d=np.abs(A-B).max(2); h,w=d.shape; k=64; q=d[:h//k*k,:w//k*k].reshape(h//k,k,w//k,k).mean((1,3)); i=np.unravel_index(q.argmax(),q.shape)
    print(f'{os.path.basename(f)[:-4]:>18}  平均 {d.mean():.2f}  >10 {100*(d>10).mean():.2f}%  >40 {100*(d>40).mean():.3f}%  一番違う所 x{i[1]*k} y{i[0]*k} 平均{q.max():.1f}')
    if o: os.makedirs(o,exist_ok=True); Image.fromarray(np.concatenate([A,B,np.repeat(np.clip(d*4,0,255)[...,None],3,2)],0).astype('uint8')).save(f'{o}/{os.path.basename(f)}')
