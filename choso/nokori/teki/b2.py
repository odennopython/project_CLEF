import sys,time; sys.path.insert(0,'/home/user/project_CLEF/choso/tools/foes'); from flesh import *; import pv
t=time.time(); b=rigged(lv=2); s=starve(b,1.); np.savez('starved.npz',v=s['v']); print('s',time.time()-t); pv.reset(); import bpy; bpy.context.scene.cycles.samples=10; pv.add('b',s['v'],s['q'],'skin')
pv.shots('/tmp/claude-0/s/678062605581/scratchpad/foes/t/b2.png',[((0,1.25,0),20,5,2.0),((0,1.25,0),160,5,2.0),((0,1.7,.05),25,0,.7),((.1,.5,0),30,0,1.8)],W=400,HH=520)
