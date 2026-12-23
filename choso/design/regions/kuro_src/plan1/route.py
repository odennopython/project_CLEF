"""街道を南から歩いた時、何が見えて何が隠れるか。5m ごとに計算する（建物・煙突は箱）。"""
from land import *
sys_=__import__('sys'); sys_.path.insert(0,C+'/tools'); import massif
w0=np.load(C+'/build/world.npz')['h']; cx,cz,RR=1490.,910.,700.; g_=np.arange(-RR,RR+.5,1.); GX,GZ=np.meshgrid(g_+cx,g_+cz); H1=nd.map_coordinates(w0,[(GZ+2560)/2,(GX+2560)/2],order=1).astype('f4'); G1=H1.copy(); S_=solid(True); m=(GX>=X0)&(GX<=X1)&(GZ>=Z0)&(GZ<=Z1); H1[m]=nd.map_coordinates(S_,[(GZ[m]-Z0)/ST,(GX[m]-X0)/ST],order=0); G1[m]=nd.map_coordinates(h,[(GZ[m]-Z0)/ST,(GX[m]-X0)/ST],order=1)
hh=lambda x,z,G=H1: nd.map_coordinates(G,[np.asarray(z,float)-cz+RR,np.asarray(x,float)-cx+RR],order=1,mode='nearest')
W=np.array(curve([(1318,1082,22.)]+R2,1.)); L=np.r_[0,np.cumsum(np.hypot(*np.diff(W[:,:2],axis=0).T))]; at_=lambda v:(np.interp(v,L,W[:,0]),np.interp(v,L,W[:,1])); yaw=lambda v:(lambda a,b:np.arctan2(b[0]-a[0],b[1]-a[1]))(at_(v-2),at_(v+4))
TG=[('湯取りの帆',1606,894,86,99),('煙突の列',1571,858,60,83),('索道の籠と柱',1494,904,38,46),('砂の五段',1444,974,17,31),('宿の棚の灯',1592,868,45,50),('炉の大屋',1554,878,20,31),('滓の滝',1552,830,15,26),('街道の橋',1449,896,10.6,11.6),('砂の岩塔',1450,812,16,30),('祭り場の火',1612,984,10.5,14)]
def vis(x,z,t):
    n,tx,tz,a,b=t; e=float(hh([x],[z],G1)[0])+1.7; d=np.hypot(tx-x,tz-z); u=np.linspace(.004,max(.02,1-7/max(d,8)),int(max(40,d))); q=hh(x+(tx-x)*u,z+(tz-z)*u); s=0
    for y in np.linspace(a,b,7): s+=bool((q<e+(y-e)*u).all())
    return s/7,np.degrees(np.arctan2(b-e,d)),d
