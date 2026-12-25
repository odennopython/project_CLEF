# 支えの並びに空きが無いか：段ごと・側ごとに、支えの在る石の区間を並べる
s=open('soba.py').read();i=s.index("sys.path.insert(0,H0+'/../shiomon/kit')");s=s[:i]
import sys;sys.argv=['x','/home/user/project_CLEF/choso/game'];__file__='/tmp/claude-0/s/678062605581/scratchpad/tomo/saka/soba.py'
exec(s)
import numpy as np
for na,n,BL,o,q in ZEN:
    if n not in('v_dan_11_0','v_dan_12_0','v_dan_01_0'): continue
    print(na,len(BL))
    for ce,Lo,D,e,lb,bot,gy in sorted(BL,key=lambda b:b[0][1]): print('  中',ce.round(2),'外',Lo.round(2),'伸',round(e,2),'幅',round(lb[1]-lb[0],2),'底',round(bot,2),'地',round(gy,2),'端',(ce[[0,2]]+Lo*e).round(2))
