"""道の絵（build/world.npz の path）を 10m ごとに写す：python3 tools/yaku_michi1b.py <yaku_michi1 が出した道の頭>"""
import os,sys,numpy as np
# build/world.npz の無い機械では、遊びの頁の W.path（2561×2561 の1バイト）を書き出した紙を YAKU_PATH で渡す
P=np.asarray(np.fromfile(os.environ['YAKU_PATH'],np.uint8).reshape(2561,2561) if os.environ.get('YAKU_PATH') else np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../build/world.npz'))['path'],np.float32); P=P/max(1,P.max()); o=np.zeros((512,512),np.uint8)
for j in range(512):
    for i in range(512): a=round((i*10+5)/2); b=round((j*10+5)/2); o[j,i]=int(255*P[max(0,b-2):b+3,max(0,a-2):a+3].max())
# 細かい地面が道の線を持っていれば（design/fine/*.npz の michi・michi_kesu）、その四角の前の道の絵を消して、線を道に数える
import glob; q=lambda v:round((float(v)+2555)/10)
FD=os.environ.get('FINE_DIR') or (os.path.join(os.environ['HONPEN'],'../design/fine') if os.environ.get('HONPEN') else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../design/fine'))
for f in sorted(glob.glob(FD+'/*.npz')):
    Z=np.load(f)
    if 'michi' not in Z.files: continue
    x0,z0,x1,z1=Z['michi_kesu']; o[q(z0):q(z1)+1,q(x0):q(x1)+1]=0
    for x,z in Z['michi']: o[q(z),q(x)]=255
    print('道の線',os.path.basename(f),len(Z['michi']))
o.tofile(sys.argv[1]+'.p'); print('道のある升',int((o>60).sum()))
