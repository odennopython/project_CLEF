import legacy,terrain as T,sim,time
from lib import Site
legacy.make()
reg={'paths':[{'id':'shio_p1','w':3,'p':[[650,1412],[610,1530],[600,1640],[640,1750],[664,1826]]}],'sites':[s.d for s in Site.all]}
h,p,pr=T.apply(reg);L=Site.all[0]
S=sim.Sim(h,Site.all,(560,890,1780,2150));t=time.time();ox,oz=760,1950;st=(ox-94,oz-124)
def rep(tag,tide,op,start=st,y=None):
    S.build(tide,op);o=S.walk(start,y);print(f'{tag} {time.time()-t:.0f}s cells {len(o)}');r=[]
    for q in L.d['spaces']:
        v=S.at(ox+q['x'],oz+q['z'],q['y']);r.append(f"{q['name']}:{'-' if v is None else round(v)}")
    print('  ',' '.join(r));return o
A=rep('引・扉閉',sim.LOW,set());B=rep('満・扉閉',sim.HIGH,set())
S.draw('leg_low.png',[(A,(.2,.9,.3))],3.6);S.build(sim.HIGH,set());S.draw('leg_high.png',[(B,(.9,.3,.9))],3.6)
al={g['id'] for g in L.d['gates']}
rep('引・全開',sim.LOW,al);rep('満・全開',sim.HIGH,al)
S.build(sim.LOW,set());S.walk(st)
for q in((-100,-14),(-134,-32)):print(S.trace(ox+q[0],oz+q[1],ox,oz,step=8))
