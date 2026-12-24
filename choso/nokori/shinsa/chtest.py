import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import jikki as J,numpy as np
from scipy import ndimage as N
B='/tmp/claude-0/s/678062605581/scratchpad/ga/'
for f in ('ato/mura_ato.png','mae/ishi_risou.png'):
    a=J.Y(J.rd(B+f))[200:1000,400:1800]; a=J.G(a,.6)
    for d in(3.,3.3,41.3):
        R=[N.shift(a,(0,d*i),order=1,mode='nearest')[:,150:] for i in range(3)]; o=[]
        for n,fr,aa in(('理想',1,1),('.667縁あり',2/3,1),('.667縁なし',2/3,0),('.467あり',.467,1),('.467なし',.467,0),('.25あり',.25,1),('.25なし',.25,0)):
            T=[J.Y(J.arasu(np.repeat(r[...,None],3,2),fr,aa)) for r in R] if fr<1 else R; c=J.chira(T,R); o.append(f'{n} {c[0]:.2f}')
        print(f,d,'追えた %.2f'%c[2],o,flush=True)
