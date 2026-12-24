import json
f='/tmp/claude-0/s/678062605581/scratchpad/w2/ch/design/regions/shima.json'; r=json.load(open(f))
for s in r['sites']:
    if s['id']=='shima_village':
        s['life']=[dict(k='smoke',x=-4,z=-8,y=4,h=10),dict(k='smoke',x=8,z=4,y=3),dict(k='fire',x=2,z=14,s=.7),dict(k='cloth',x=-3,z=16,y=2.1,w=1.1,h=1.3,n=4,a=.4,c=[.42,.36,.28]),dict(k='rope',x=-5.6,z=17.2,y=2.15,x2=-.4,z2=14.9,sag=.12),dict(k='net',x=5,z=17,y=2,w=3,h=1.6,a=-.3),dict(k='flag',x=3,z=8,y=4.2,w=1.8,h=.8,c=[.35,.07,.05]),dict(k='flow',pts=[[3,20],[3.4,12],[2.5,6],[1,0]],w=.7),dict(k='drip',x=0,z=15,h=2.2),dict(k='ash',x=0,z=8,box=[24,6,24]),dict(k='gull',x=1,z=18,n=6,r=4),dict(k='gull',x=10,z=0,n=8,fly=1),dict(k='crow',x=-6,z=6,n=4),dict(k='crab',x=0,z=17,n=6,r=3),dict(k='roach',x=1,z=16,n=20,r=1.6),dict(k='rat',x=-2,z=14,n=3),dict(k='fly',x=1.5,z=16.5)]
json.dump(r,open(f,'w'),ensure_ascii=False)
import os; d='/tmp/claude-0/s/678062605581/scratchpad/w2/ch/design/regions/shio_src/irihama'; os.makedirs(d,exist_ok=True)
json.dump({'pools':[dict(id='t_dry',poly=[[-470,1370],[-440,1360],[-425,1395],[-460,1405]]),dict(id='t_wet',y=2.35,poly=[[-424,1360],[-395,1365],[-390,1392],[-420,1394]]),dict(id='t_tide',y=[1.0,2.2],poly=[[-1160,2050],[-1140,2050],[-1138,2066],[-1158,2068]])]},open(d+'/pools.json','w'))
