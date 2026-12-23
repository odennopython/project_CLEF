from route import *
w=w0; f=lambda x,z:nd.map_coordinates(w,[(np.asarray(z,float)+2560)/2,(np.asarray(x,float)+2560)/2],order=1)
for nm,(x,z,e) in {'頂':(1607,888,61+1.7),'北の出口':(*at_(400),float(hh([at_(400)[0]],[at_(400)[1]],G1)[0])+1.7),'開け':(*at_(152),float(hh([at_(152)[0]],[at_(152)[1]],G1)[0])+1.7)}.items():
    for t,tx,tz,ty in(('火口の縁',1815,-300,176),('火口の釣り竿（案）',1815,-300,225),('大鋳所の地面',1788,92,60),('大鋳所の釣り台（案）',1788,92,130),('煤の鐘',1618,650,32),('三つ辻',1554,354,34),('灰捨て倉の重ね倉（案・移した所）',1970,995,135),('王都の大鐘楼',0,0,330),('逆さ船（案）',1122,482,60),('霜の嶺',400,-1700,420)):
        u=np.linspace(.004,.985,1500); X_,Z_=x+(tx-x)*u,z+(tz-z)*u; y=f(X_,Z_); m=(np.abs(X_-cx)<RR-2)&(np.abs(Z_-cz)<RR-2); y[m]=hh(X_[m],Z_[m]); ok=(y<e+(ty-e)*u).all(); 
        if ok: print(nm,'→',t,'見える',round(float(np.hypot(tx-x,tz-z))),'m')
