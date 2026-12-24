"""道の絵（build/world.npz の path）を 10m ごとに写す：python3 tools/yaku_michi1b.py <yaku_michi1 が出した道の頭>"""
import os,sys,numpy as np
P=np.asarray(np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../build/world.npz'))['path'],np.float32); P=P/max(1,P.max()); o=np.zeros((512,512),np.uint8)
for j in range(512):
    for i in range(512): a=round((i*10+5)/2); b=round((j*10+5)/2); o[j,i]=int(255*P[max(0,b-2):b+3,max(0,a-2):a+3].max())
o.tofile(sys.argv[1]+'.p'); print('道のある升',int((o>60).sum()))
