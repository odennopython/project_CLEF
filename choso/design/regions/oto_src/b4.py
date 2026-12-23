from belltest import *
from layout import ROOM
s=next(s for s in J['sites'] if s['id']=='oto_r_q1'); q=ROOM['q1']; c_,s_=math.cos(q['a']),math.sin(q['a'])
for lz in(-11,-8,-5,-2,1,4,6,8.4,11):
    for lx in(8,10,12,14,16,18,20):
        x=q['x']+lx*c_+lz*s_; z=q['z']-lx*s_+lz*c_; f,w=fan(s,x,z)
        if w: print((lx,lz),round(math.hypot(x+58,z-194),1),[a[4:] for a,_ in f])
