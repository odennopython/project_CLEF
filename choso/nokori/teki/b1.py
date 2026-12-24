import sys; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/hero'); from base import *; import pv
B=pose_body(lv=1); pv.reset(); pv.add('b',B['v'],B['q'],'skin'); pv.shots('/tmp/claude-0/s/678062605581/scratchpad/foes/t/b1.png',[((0,1.0,0),20,5,3.4),((0,1.0,0),160,5,3.4),((0,1.7,.05),25,0,.8),((-.6,.98,0),40,0,.6)],W=420,HH=560)
