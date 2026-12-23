"""見通しの計算：①区画の主の道で、何がいつ見え、いつ隠れるか ②見上げる物が、地方のどの道から見えるか"""
import json,math,ctypes,numpy as np,land as L,view as V
f=ctypes.c_float;P=V.P;V.G.sees.restype=ctypes.c_int
B=V.h.copy()                                                     # 家を壁として足した高さ
for q in L.H:
    if q[0] not in('O1','G1'):k=L.box(q[1],q[2],q[3],q[4],math.radians(q[5]))<0;B[k]=np.maximum(B[k],q[6]+(q[7]-q[6])*.7)
for nm,Q,H_ in L.FENCE:k=L.seg(Q)[0]<.45;B[k]=np.maximum(B[k],L.LEDGE+H_)
def sees(a,b):
    if not V.G.sees(P(B),B.shape[0],B.shape[1],f(L.BX[0]),f(L.BX[1]),f(.5),*(f(v) for v in(*a,*b))):return False
    return bool(V.G.sees(P(V.W2),2561,2561,f(-2560),f(-2560),f(2),*(f(v) for v in(*a,*b))))
AQP=[(-1000,28.3,1622),(-982,27.6,1570),(-972,27.2,1541),(-962,27,1513)]
T=dict(潮見の大櫓=[(-901,60,1470),(-901,70,1470)],煙の背骨=[(-959.5,38,1458.5),(-959,51,1458.5)],天水橋=AQP[1:],橋の切れ端=[(-1002,29,1624),(-1036,29.5,1636)],塩門の鐘=[(-982.5,9,1531)],中腹の村=[(-938,14,1508),(-918,14,1512),(-900,14,1510)],塩浜=[(-1081,1.7,1465),(-1081,1.7,1508),(-1050,1.7,1510)],巻き上げ機=[(-972.8,14,1478.5),(-970,27,1478.5)],王都の山=[(0,150,0),(0,220,0)],島の聖堂=[(-1150,75,1960),(-1150,95,1960)])
if __name__=='__main__':
    s,a,yw=V.path(L.MAINW,8);R=[]
    for d,p,y in zip(s,a,yw):
        e=(p[0],V.gy(*p)+1.6,p[1]);row={}
        for n,Q in T.items():
            v=0
            for q in Q:
                if sees(e,q):
                    b=(math.atan2(q[0]-e[0],q[2]-e[2])-y+math.pi)%(2*math.pi)-math.pi;v=max(v,2 if abs(b)<.72 else 1)
            row[n]=v
        _,dp=V.shot(*p,y,pit=.05,wh=(192,108));q=T['天水橋'][0];row.update(d=float(d),x=float(p[0]),z=float(p[1]),空=round(float((dp>1e8).mean()),2),yaw=float(y));R.append(row)
    names=list(T);print('m    '+' '.join(n[:4] for n in names)+'  空')
    for r in R:print(f"{r['d']:4.0f} "+'    '.join('・○●'[r[n]] for n in names),r['空'])
    # ② 地方の道から
    W=json.load(open(L.HERE+'/../../../world.json'));pts=[]
    for r in W['roads']:
        if r['id'] in('r0','r1','r2','r3'):
            _,q,_=V.path(r['p'],40);pts+=[tuple(p) for p in q if p[1]>950 and -1700<p[0]<1750]
    LMK={'天水橋':AQP,'潮見の大櫓':[(-901,58,1470),(-901,71,1470)],'煙の背骨':[(-959.5,38,1458.5),(-959,52,1458.5)],'塩の竪帆':[(x,V.gy(x,z)+h*k,z) for x,z,h in((-700,1248,46),(-584,1229,48),(-522,1216,56)) for k in(.6,.95)],'茨の壁':[(x,V.gy(x,z)+27,z) for x,z in((-600,1077),(-540,1085),(-380,1105))],'船秤':[(1000,V.gy(1000,1404)+68,1404),(1000,V.gy(1000,1404)+45,1404)],'溶ける白倉':[(-180,V.gy(-240,1560)+76,1560),(-180,V.gy(-240,1560)+50,1560)],'倒れ灯台':[(786,V.gy(760,1950)+104,1950),(773,V.gy(760,1950)+75,1950)],'崖に掛かった舟':[(-1190,42,1596),(-1190,40,1560),(-1190,40,1632)]};O={}
    for n,Q in LMK.items():
        vis=[(math.hypot(p[0]-Q[0][0],p[1]-Q[0][2]),p) for p in pts if any(sees((p[0],max(V.gy(*p),0)+1.6,p[1]),q) for q in Q)];far=max(vis,default=(0,None));O[n]=dict(割合=round(len(vis)/len(pts),3),いちばん遠い=round(far[0]),そこ=[round(v) for v in far[1]] if far[1] else None);print(n,O[n])
    cnt=[sum(any(sees((p[0],max(V.gy(*p),0)+1.6,p[1]),q) for q in Q) for Q in LMK.values()) for p in pts];O['道の一点から見える数']=dict(中央=float(np.median(cnt)),三つ以上の割合=round(float(np.mean(np.array(cnt)>=3)),2),一つも見えない割合=round(float(np.mean(np.array(cnt)==0)),2));print(O['道の一点から見える数'],len(pts))
    json.dump(dict(道=R,見上げる物=O),open(L.HERE+'/sight.json','w'),ensure_ascii=False)
