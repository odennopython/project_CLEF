import heapq,numpy as np,land as L
def saddles(g,a,b,n=1):
    """a から b へ水が越える一番低い所（高さ, x, z）"""
    ix=lambda x,zz:(int(round((zz-L.BX[1])/L.C)),int(round((x-L.BX[0])/L.C)));s,t=ix(*a),ix(*b);best={s:g[s]};Q=[(g[s],s,s)]
    while Q:
        lv,u,m=heapq.heappop(Q)
        if u==t:return round(float(lv),2),L.BX[0]+m[1]*L.C,L.BX[1]+m[0]*L.C
        for d in((1,0),(-1,0),(0,1),(0,-1)):
            v=(u[0]+d[0],u[1]+d[1])
            if 0<=v[0]<g.shape[0] and 0<=v[1]<g.shape[1]:
                nl=max(lv,g[v])
                if v not in best or nl<best[v]:best[v]=nl;heapq.heappush(Q,(nl,v,v if g[v]>=lv else m))
if __name__=='__main__':
    z=np.load(L.HERE+'/land.npz');h=z['h'].astype(float);g=h.copy()
    for P,w in(([(-1099,1645.5),(-1090,1658.5)],3),([(-894.2,1533),(-895.6,1547)],2)):d,l,_=L.seg(P);g=np.where(d<w,np.maximum(g,4.2),g)
    for k in range(6):
        s=saddles(g,(-1045,1700),(-1060,1520));print('越える所',s)
        if s[0]>=3.4:break
        g=np.where(np.hypot(L.X-s[1],L.Z-s[2])<4,np.maximum(g,4.2),g)
    for nm,p in(('本溝西',(-1070,1501.5)),('本溝東',(-905,1501)),('悪水',(-940,1448.5)),('樋の下',(-893,1530)),('押堀',(-936,1590)),('細澪',(-1040,1548)),('塩浜溝5',(-981.3,1475))):print(nm,saddles(h,(-1118,1560),p))
    print('押堀→外',saddles(h,(-936,1590),(-1045,1705)),'外の澪→古澪',saddles(h,(-1045,1705),(-1112,1604)),'外→南',saddles(h,(-1045,1705),(-1028,1719)))
