import json,math
W=lambda b:'slain:'+b
def ship(x,z,a,s=1):
    c,n=math.cos(a),math.sin(a); R=lambda lx,lz:(round(x+(lx*c+lz*n)*s,1),round(z+(-lx*n+lz*c)*s,1)); L=[]
    L.append([*R(0,3.6),round(20.3*s,1),70]); L.append([*R(0,-6),round(16.3*s,1),40])
    for lx,lz in((3.5,9),(-3.5,9),(3.5,1),(-3.5,1),(3.5,-7),(-3.5,-7),(0,14.5)): L.append([*R(lx,lz),round((7.0 if lz==14.5 else 6.4)*s,1),12])
    return L
b='boss_shimo_shigure'; shimo=[dict(when=W(b),k='hi',do='on',y=1,c=[1,.60,.28],add=sum([ship(*q) for q in((-54,20,3.14),(4,-58,1.57),(49,-54,1.57),(61,14,0),(-8,-84,1.67,1.45),(-62,-66,.7))],[])),
 dict(when=W(b),k='hikari',c=[1.9,1.15,.55],add=[dict(x=0,z=-20,y0=0,y1=150,w=74,tooi=1),dict(x=-54,z=20,y0=10,y1=95,w=26,tooi=1),dict(x=61,z=14,y0=10,y1=95,w=26,tooi=1)]),
 dict(when=W(b),k='hito',do='fuseru',R=130),
 dict(when=W(b),k='kiri',R=260,v=.35),
 dict(when=W(b),k='oto',add=[dict(x=x,z=z,y=9,play=[['foley/cape',.42],['work/boards',.6]],every=[5,12],when='wind',r=70,dB=2) for x,z in((-54,20),(4,-58),(61,14))])]
b='boss_salt'; shio=[dict(when=W(b),k='hi',do='iro',at=[87,141],R=8,low=40,c=[1.15,1.25,1.35],r=110),
 dict(when=W(b),k='hito',do='saru',R=200,only=['netter']),
 dict(when=W(b),k='hi',do='on',c=[1,.62,.30],add=[[66,-1,1.5,16],[64,18,1.5,16],[112,27,1.5,16]]),
 dict(when=W(b),k='to',g=['shio_lighthouse_after_a','shio_lighthouse_after_b']),
 dict(when=W(b),k='hikari',c=[.70,.86,1],add=[dict(x=87,z=141,y0=44,y1=250,w=7)]),
 dict(when=W(b),k='inochi',add=[dict(k='gull',x=87,z=141,n=9,fly=1,R=26,up=44),dict(k='gull',x=30,z=60,n=7,fly=1,R=20,up=18)])]
b='boss_kuro_kagura'; r='rung:kuro_ookane'; kuro=[dict(when=W(b),k='hi',do='off',at=[97.4,11.7],R=30,low=30),dict(when=W(b),k='hi',do='off',at=[109.3,-83.5],R=20,low=60),
 dict(when=W(b),k='kemuri',R=135,only=['spark','ash','smoke']),
 dict(when=W(b),k='tomaru',R=150,type=['pour']),
 dict(when=W(b),k='mono',add=[dict(m='ookane',x=11,z=95,h=0,a=.4,w=2.6,H=5)]),
 dict(when=W(b),k='hi',do='on',c=[1,.70,.42],add=[[11,95,6.2,22]]),
 dict(when=W(b),k='utsu',id='kuro_ookane',x=11,z=95,r=5.2,s='鐘を打つ'),
 dict(when=r,k='kemuri',region=3,only=['smoke','steam','spark','ash'],vent=1),
 dict(when=r,k='kiri',region=3,v=.25)]
b='boss_ashi_orusu'; naru=[(-20.5,-16.4),(6,-64),(-8,-40),(-10,-53),(38,-15),(61,-73),(-97.6,-9.7),(-140.8,-1.4),(-77,4.7),(-114,22)]
rope=lambda x,z,g,x2,z2,g2,n:dict(k='line',x=x,z=z,gy=g,x2=x2,z2=z2,gy2=g2,sag=1.4,w=.02,c=[[round((i+.5)/n,3),.22,.34+.1*(i%3),[.30-.03*(i%2),.22,.13],0] for i in range(n)])
ashi=[dict(when=W(b),k='hito',do='fuseru',R=160),
 dict(when=W(b),k='oto',add=[dict(x=x,z=z,y=6,play=[['impact/wood_hammer',1.75],['impact/wood_hammer',1.55]],every=[1.6,5.5],when='wind',r=85,dB=-9,ref=6,n=5,gap=.13,gap2=.06) for x,z in naru]),
 dict(when=W(b),k='inochi',add=[rope(-20.5,-16.4,14,6,-64.3,14,16),rope(-20.5,-16.4,17,37.8,-15.4,10,18),rope(-97.6,-9.7,14,-140.8,-1.4,14,15),rope(-97.6,-9.7,12,-20.5,-16.4,16,22),rope(6,-64.3,16,61.3,-72.9,16,18)]),
 dict(when=W(b),k='hi',do='on',c=[.98,.72,.40],add=[[x,z,1.4,13] for x,z in((78.3,15.5),(63.8,19.3),(49,22.1),(34.7,26.9),(23.7,30.7),(18.8,-50.5),(34,-53.4),(45.9,-55.4))]+[[-20.5,-16.4,31,60],[-140.8,-1.4,31,50],[61.3,-72.9,31,50]]),
 dict(when=W(b),k='tomaru',R=160,type=['float'])]
b='boss_oto_mizukagami'; Z=[(-18,-9,.78,1),(18,-9,.78,1),(-18,9.5,.78,1),(19,7.8,.78,1),(18,16.4,.26,.8),(-37.8,-9.2,-2.11,.8),(-38.9,-.8,-2.03,.8),(47.4,-13.3,-.17,.8),(49,-5.1,.26,.8),(-76.9,-80.6,22.91,.8),(-73.1,-74.2,23.2,.8),(50.9,-75,35.59,.8),(56.6,-79.7,35.4,.8)]
oto=[dict(when=W(b),k='hi',do='on',y=1,c=[.60,.80,1.0],add=[[x,z,round(y+4.1*s,2),42 if i<4 else 16] for i,(x,z,y,s) in enumerate(Z)]),
 dict(when=W(b),k='mono',add=[dict(m='statue',mat='mizu',x=x,z=z,y=.3,a=a,s=1.7) for x,z,a in((-11.5,0,1.571),(11.5,0,-1.571))]),
 dict(when=W(b),k='hito',do='fuseru',R=70),
 dict(when=W(b),k='hikari',c=[.62,.82,1],add=[dict(x=0,z=0,y0=0,y1=120,w=34,tooi=1)]),
 dict(when=W(b),k='oto',add=[dict(x=x,z=0,y=2,play=[['water/drip',.7]],every=[1.5,5],r=40,dB=0) for x in(-11,11)])]
b='boss_sake_uro'; sake=[dict(when=W(b),k='hikari',add=[dict(x=20,z=-9,y0=-12,y1=95,w=19,hi=1),dict(x=4,z=3.5,y0=-26,y1=70,w=7,hi=1),dict(x=38,z=4,y0=-22,y1=80,w=9,hi=1)]),
 dict(when=W(b),k='hi',do='on',y=1,c=[1,.86,.62],add=[[20,-9,6,60],[4,3.5,-6,30],[38,4,-4,30]]),
 dict(when=W(b),k='tomaru',R=130,type=['float'],m=['great_deck']),
 dict(when=W(b),k='hito',do='fuseru',R=125),
 dict(when=W(b),k='kiri',R=170,v=.4)]
b='boss_oldrek'; shima=[dict(when=W(b),k='kiri',R=420,v=.12),dict(when=W(b),k='hito',do='fuseru',R=60),
 dict(when=W(b),k='inochi',add=[dict(k='gull',x=0,z=-4,n=11,fly=1,R=24,up=30)]),
 dict(when=W(b),k='hi',do='on',c=[1,.80,.52],add=[[0,-20,8,26],[0,10,8,26],[-31.4,36.6,4,20],[11.4,-43.4,4,20]])]
json.dump(dict(note='葬った後の変化。形は docs/27-core.md §13、読む所は game/js/ato.js、入れる道具は tools/ato_ireru.py',sites=dict(shio_lighthouse=shio,ashi_miya=ashi,oto_naien=oto,kuro_tatara=kuro,sake_tei=sake,shimo_fleet=shimo,shima_cathedral=shima)),open('/tmp/claude-0/s/678062605581/scratchpad/ato/design/ato.json','w'),ensure_ascii=False,indent=1)
