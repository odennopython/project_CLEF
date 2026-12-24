import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
# 網点に近いと出た所を探し、前の版(r26)と並べる
import jikki as J,numpy as np
from PIL import Image
S='/tmp/claude-0/s/678062605581/scratchpad/shinsa/'
for d in('r26_2','r29_2'):
    y=J.Y(J.rd(S+f'ko/{d}/壊2_010.jpg')); n=48*4; M=[[J.amime(y[j:j+n,i:i+n],1.) for i in range(0,y.shape[1]-n+1,n)] for j in range(0,y.shape[0]-n+1,n)]; print(d,'全体',round(J.amime(y,1.),2)); print(np.round(M).astype(int))
I=Image.new('RGB',(1430,480))
for k,d in enumerate(('r26_2','r29_2')): I.paste(Image.open(S+f'ko/{d}/壊2_010.jpg').crop((1100,250,1340,410)).resize((710,473),0),(k*718,0))
I.save(S+'ami2.png')
