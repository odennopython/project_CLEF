import sys;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import jikki as J,numpy as np
S='/tmp/claude-0/s/678062605581/scratchpad/shinsa/';v=sys.argv[1];A=J.rd(f'{S}j69/{v}_理想.png');B=J.rd(f'{S}j15b/{v}_理想.png')
print('理想どうしの差',np.abs(J.Y(A)-J.Y(B)).mean().round(2),'相関',np.corrcoef(J.G(J.Y(A),8).ravel(),J.G(J.Y(B),8).ravel())[0,1].round(3))
R=J.Y(B)
for d,n in(('j69','理想'),('j69','ふだん'),('j69','60枚の底'),('j69','軽い設定の底'),('j15b','理想'),('j15b','ふだん'),('j15b','30枚の底'),('j15b','軽い設定の底')):
    y=J.Y(J.rd(f'{S}{d}/{v}_{n}.png')); print(d,n,[round(float(np.sqrt((J.band(y,k)**2).mean())),2) for k in range(4)],'r15の理想に対する忠実さ',round(J.saika(y,R)[1][2],3))
