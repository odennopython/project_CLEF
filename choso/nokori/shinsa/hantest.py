import sys,json;sys.path.insert(0,'/home/user/project_CLEF/choso/tools/review');sys.dont_write_bytecode=True
import jikki as J,numpy as np
from PIL import Image
D='/tmp/claude-0/s/678062605581/scratchpad/shinsa/hantest/';a=J.rd('/tmp/claude-0/s/678062605581/scratchpad/ga/ato/mura_ato.png')[300:700,900:1500]
sv=lambda n,x:Image.fromarray(np.clip(x,0,255).astype('uint8')).save(D+n) or n
r=[sv(f'r{i}.png',np.roll(a,3*i,1)) for i in range(4)];e=a.copy();e[100:200,100:250]+=60
q=lambda f,x:J.arasu(x,f,1);R=[]
for n,f in(('ふだん',2/3),('30枚の底',.467),('軽い設定・30枚の底',.25),('ふだん2',1)):
    b=dict(場面='試し',状態=n.replace('2',''),描く倍率=3*f,画面倍率=3)
    R.append(dict(b,id='x'+n,種='止',画=[sv(f'{n}.png',q(f,a))],理想=[r[0]],文字の小ささ=9))
    R.append(dict(b,id='m'+n,種='動',画=[sv(f'{n}{i}.png',q(f,np.roll(a,3*i,1))) for i in range(4)],理想=r))
R.append(dict(b,id='火',種='効',画=[sv('e.png',e)],理想=['e.png'],effect番=0,effectなし=r[0]))
json.dump(R,open(D+'撮った記録.json','w'));J.han(D)
