import sys,glob,numpy as np
from PIL import Image
# 雨の在る画と無い画の差：空と遠景（画の上 60%）で、一番濃い幅 60 画素の列の、明るさの比
for f in sorted(glob.glob(sys.argv[1]+'/*/*_0.png')):
    import os
    if not os.path.exists(f.replace('_0.png','_0n.png')): continue
    a,b=[np.asarray(Image.open(x).convert('L'),float)[40:300,:700] for x in (f,f.replace('_0.png','_0n.png'))]
    d=(b-a)/np.maximum(b,8); D=np.array([[d[y:y+40,x:x+60].mean() for x in range(0,640,20)] for y in range(0,220,20)]); i=np.unravel_index(D.argmax(),D.shape)
    print(f[-14:],'一番濃い所 %.0f%%'%(D.max()*100),'x',i[1]*20+30,'y',i[0]*20+60,'10%%を越える広さ %.1f%%'%((d>.10).mean()*100),'元の明るさ',int(b[i[0]*20:i[0]*20+40,i[1]*20:i[1]*20+60].mean()))
