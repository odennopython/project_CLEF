import json; from stations2 import ST
V=[]
for s in ST:
    e,to,pit=s[3],s[4],s[5]; import math; d=math.hypot(to[0]-e[0],to[1]-e[2]); V.append([s[0]+' '+s[1]+'　'+s[6],*[round(q,2) for q in e],round(to[0],2),round(e[1]+d*math.tan(pit),2),round(to[1],2),s[2],60,0])
json.dump(V,open('views_a.json','w'),ensure_ascii=False,indent=0)
T=json.load(open('climb.json')); g=lambda k:T[k]['top']
def top(k,to,ty,nm,mist,dx=0,dz=0): t=g(k); from stations2 import grd; a,b=t[0]+dx,t[2]+dz; return [nm,a,round(grd(a,b)+1.75,2),b,*[to[0],ty,to[1]],2.75 if mist else -.55,62,mist]
from land import P
M=[top('田守岩',(-1450,1100),18,'靄1 田守岩の頂：靄から塔の頭だけ',1,0,5),top('南の屏風',(-1440,1010),26,'靄2 南の屏風の頂から',1,5,-4),['靄3 土手の東の端（満ち潮の朝）',-1263,5.4,1189.3,-1420,34,1060,2.75,60,1],top('猪首岩',(-1430,1040),14,'頂1 猪首岩：村と吊り橋と北の塔',0,2,-6),['登1 番所岩の根もとから見上げる（割れ目の底）',-1394.4,6.8,1131.2,-1404,40,1128,-.55,72,0],['空1（確認）空から 南東',-1290,120,1290,-1450,0,1060,-.55,50,0],['空2（確認）空から 南西',-1700,130,1290,-1520,0,1010,-.55,50,0]]
json.dump(M,open('views_m.json','w'),ensure_ascii=False,indent=0); print(len(V),len(M))
