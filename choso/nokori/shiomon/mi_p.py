# 細かい地面に描いた主の道を、道しるべの「道」に数える（10m の升）
import numpy as np;from tochi import MICHI,FUNA,along
p=np.fromfile('/tmp/claude-0/s/678062605581/scratchpad/r32/m1.p','u1').reshape(512,512).copy()
ii=lambda v:round((v+2555)/10)
p[ii(1555):ii(1685)+1,ii(-905):ii(-785)+1]=0      # 前の道の絵は、この区画では消える
for P in(FUNA,MICHI):
    for x,z,_ in along(P,dz=1.): p[round((z+2555)/10),round((x+2555)/10)]=255
p.tofile('mi/m.p')
for n in range(4):      # 列の八人は人（敵）になるので、塞ぐ物に数えない
    w=np.fromfile(f'mi/m.w{n}','u1').reshape(512,512).copy();w[ii(1645):ii(1665)+1,ii(-885):ii(-865)+1]=0;w.tofile(f'mi/m.w{n}')
