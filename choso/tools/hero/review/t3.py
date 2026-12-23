# python t3.py <player|soldier|boss> views out [hi]  作り置きの部品箱(pkl)を下書き描画
import sys,pickle; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/hero')
from geo import *
K=pickle.load(open(H+f'/c/kit_{sys.argv[1]}.pkl','rb')); J=K.J; h=J['handR']; hl=J['handL']
V_={'a':[((0,.95,0),20,4,3.9),((0,.95,0),-70,4,3.9),((0,.95,0),180,6,3.9),((0,.95,0),130,6,3.9)],'b':[((0,1.62,0),30,4,1.2),((-.25,1.35,0),-60,8,1.1),(h,-70,5,.6),((.12,.12,.03),50,12,.8)],'c':[((0,1.2,0),0,2,1.5),((0,1.4,0),180,10,1.5),((.1,.5,0),30,4,1.3),(h,-20,-20,.6)],'f':[((0,1.66,0),0,0,.8),((0,1.66,0),45,5,.8),((0,1.66,0),90,0,.8),((0,1.72,0),200,20,.9)]}
only=[a[2:].split(',') for a in sys.argv if a.startswith('o=')]
shot(K,H+f'/t/{sys.argv[3]}.png',sum([V_[x] for x in sys.argv[2]],[]),hi='hi' in sys.argv,only=only[0] if only else None); r=tris(K); print(sum(r.values()))
