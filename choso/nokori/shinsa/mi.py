import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import koware as K,jikki as J,numpy as np
from PIL import Image
D='/tmp/claude-0/s/678062605581/scratchpad/shinsa/ko/6f1eb07_1/';L=[]
for n in('001','014'):
    a=K.rd(D+f'壊1_{n}.jpg');k,_=K.beta(a);y=(a*np.array([.299,.587,.114])).sum(2);l,c=K.N.label(k);A=np.bincount(l.ravel())[1:];i=A.argmax()+1;q=l==i;print(n,'黒の明るさ',y[q].mean().round(1),y[q].std().round(2),'値',a[q].mean(0).round(1));b=a.copy();b[q]=(255,0,0);L.append(Image.fromarray(b.astype('uint8')).resize((852,393)))
for n in('008','016'): L.append(Image.open(D+f'壊1_{n}.jpg').crop((850,300,1276,496)).resize((852,392),0))
I=Image.new('RGB',(1710,792))
for i,m in enumerate(L): I.paste(m,((i%2)*858,(i//2)*398))
I.save('/tmp/claude-0/s/678062605581/scratchpad/shinsa/mi.png')
