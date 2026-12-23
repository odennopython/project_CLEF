"""始まりの島の「大きな物を縮めた代用」を、もとの大きさで合う部品へ替える（窓・石・段の大きさが人の体と合う）。→ ../bin/mura_dai.json"""
import json,math,os
out=[]; add={}
def ch(site,old,x,z,*new):   # x,z は世界座標。new=(部品, 前後, 左右, 向き, その他)
    out.append(dict(site=site,m=old,x=x,z=z,r=1.6))
    for m,dx,dz,a,k in new: add.setdefault(site,{}).setdefault('build',[]).append(dict(m=m,x=round(x+dx,2),z=round(z+dz,2),a=round(a,3),**k))
ch('shima_cathedral','stairs',-1142,1814.6,('v_step_24',0,.85,0,dict(sink=.05)),('v_step_24',0,-.85,0,dict(sink=-.95)))
s,c=math.sin(-.9),math.cos(-.9)
ch('shima_hondo','bridge',-992,1975,('pier_broken',s*5.2,c*5.2,-.9,dict(sink=.9,rz=.06)),('pier_broken',-s*5.6,-c*5.6,-.9+math.pi,dict(sink=1.3,rz=-.09)),('column_fallen',c*1.2,-s*1.2,.5,dict(sink=.5,s=.8)),('rubble_wall',s*2.2,c*2.2,.7,dict(sink=.25)))
ch('shima_hondo','cityhouse_c',-972,1988,('yake_ato',0,0,2.4,dict(sink=.35,rz=.03)))
ch('shima_watari','ledge_stairs',-1058,1826,*[('v_step_24_b',-t,-.03*t,1.54,dict(sink=.5)) for t in(-2.5,0,2.5)])
ch('shima_watari','lighthouse',-1012,1838,('watch_ruin',0,0,-.6,dict(sink=.3,rz=.03)))
ch('shima_okimi','roof_ruin',-1250,2010.6,('v_hari_4_fall',0,0,.4,dict(sink=.15,rz=.05)))
ch('shima_shiohama','chimney',-1300,1966,('v_kaji_ento',0,0,.4,dict(sink=.2)))
json.dump(dict(out=out,add=add),open(os.path.dirname(os.path.abspath(__file__))+'/../bin/mura_dai.json','w'),ensure_ascii=False,indent=0); print('替えた',len(out))
