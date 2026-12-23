"""堰から上る坂に、人の手を足す：落ちる側の柴垣と低い石塀、登りのきつい所の丸太の段、道の曲がりの積み石。→ ../bin/mura_te.json（世界座標）"""
import json,math,os,numpy as np
from land import *
P=np.array(LANES['堰から上る道'],float); s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))]
def at_(t): q=[np.interp(t,s,P[:,i]) for i in range(4)]; r=[np.interp(t+.3,s,P[:,i])-np.interp(t-.3,s,P[:,i]) for i in(0,1)]; return q,math.atan2(r[0],r[1])
out=[]
def put(m,t,off,da=0,y=None,s_=1,sink=0,**k):   # off：進む向きの右＋。
    q,a=at_(t); x=q[0]-math.cos(a)*off; z=q[1]+math.sin(a)*off; out.append(dict(m=m,x=round(x-1150,3),z=round(z+1960,3),y=round(float(at(H,x,z))-sink,3),a=round((a+da)%(2*math.pi),3),s=s_,**k)); return x,z
R=math.pi/2
for t,w in((2.6,0),(4.9,.06),(7.3,-.10),(11.6,.05)): put('fence_wattle',t,at_(t)[0][3]/2+.95,R+w,sink=.06)
put('fence_wattle',9.4,2.9,R+.5,sink=.18,rz=.5)          # 一枚は倒れて、谷へずり落ちかけている
for t in(14.,16.05): put('v_low_2',t,at_(t)[0][3]/2+.85,R,sink=.10)
g=np.random.default_rng(5)                                # 踏み石の段：割れた平石を、坂の筋に沿って埋める。所々は抜けて土のまま（+z が下る側）
for k,t in enumerate(np.arange(1.6,14.2,.62)):
    if g.random()<.22: continue
    o=.35*math.sin(t*.9)+.12*g.normal(); m='iwa_dan_kake_%d'%(3 if g.random()<.6 else 2); put(m,t,o,math.pi+.12*g.normal(),sink=-.05-.03*g.random())
    if g.random()<.45: put('iwa_dan_kake_%d'%(1+int(g.random()<.5)),t+.05*g.normal(),o+(.85 if g.random()<.5 else -.85),math.pi+.3*g.normal(),sink=-.02)
put('cairn',12.6,-2.3,.4,s_=.7); put('rope_coil',6.1,-1.75,.3); put('basket',6.6,-1.95,1.1)
TW=[]   # 潮待ちの太鼓：聖堂の塔を28%に縮めた物が、水に浮いた箱に見えた。崩れた石積みと、裾に積もった岩へ替える
def tw(m,x,z,a,s_,sink=.3,**k): TW.append(dict(m=m,x=x-1150,z=z+1960,a=a,s=s_,sink=sink,**k))
tw('stub',-112,122,.4,1.15,.5,rz=.05); tw('rubble_wall',-109.2,120.2,1.3,1.,.2); tw('boulder_c',-114.6,120.3,.8,1.1,.35); tw('boulder_a',-113.4,124.7,2.2,1.0,.35); tw('boulder_d',-109.8,124.2,3.9,.9,.3); tw('boulder_b',-115.6,123.4,5.1,.7,.3); tw('greyrock_3',-111.3,118.2,.3,1.1,.1); tw('greyrock_5',-108.0,122.7,1.9,1.2,.1)
# 始まりの船の艫：目を覚ました所の後ろ。灯が一つ、開いた棺、その中に残響。口から戻ると、奥に灯が見える
FU=[dict(m='lantern_ground',x=-24.3-1150,z=236.6+1960,a=1.2),dict(m='rope_coil',x=-23.4-1150,z=238.9+1960,a=.4,s=.8),dict(m='basket',x=-26.4-1150,z=236.4+1960,a=2.1)]
FI=[dict(id='shima_fune_tomo',kind='echo',name='漕ぎ手の釘袋',x=-24.6-1150,z=237.6+1960,text='残響 120',value=120)]
json.dump({'out':[{'site':'shima_shiomachi','m':'butt_tower','x':-1262,'z':2082,'r':2}],'add':{'shima_mura':{'build':out},'shima_shiomachi':{'build':TW},'shima_beach':{'build':FU,'items':FI}}},open(os.path.dirname(os.path.abspath(__file__))+'/../bin/mura_te.json','w'),ensure_ascii=False,indent=0)
for q in out: print(q['m'],round(q['x']+1150,1),round(q['z']-1960,1),q['y'],q['a'])
