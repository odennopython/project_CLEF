#!/usr/bin/env python3
"""便13：浜の鐘を出てすぐの稜線の下り。人が下りて低くなった切り通しを一本通し、道を横切る古い砂止めの柵（流木と舟板。道の所だけ破れている）を埋もれ残りにする。左は砂の土手になり、崩れた段が入る。右の柵の影が、土手と道へ落ちる（日は北東、高さ22度）。
今までは、道の後ろの稜線がカメラより高く、カメラが砂の上0.3mを擦って、面だけが画の四割を占めていた。
使い方: suna13.py <前の shima_hama.npz> <出す npz> <design/regions>   hama.py と、角を均す直しの後に回す。npz に印が在れば止まる"""
import sys,json,math,numpy as np
from scipy.ndimage import gaussian_filter
from scipy.interpolate import PchipInterpolator
d=dict(np.load(sys.argv[1]));assert 'suna13' not in d,'もう入っている'
h=d['h'].astype(float);x0,z0=float(d['x0']),float(d['z0']);nz,nx=h.shape;X,Z=np.meshgrid(x0+np.arange(nx)*.5,z0+np.arange(nz)*.5);S=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(sc,seed): g=gaussian_filter(np.random.default_rng(seed).normal(size=(nz,nx)),sc*2,mode='reflect');return g/g.std()
def at(F,x,z): i=(x-x0)*2;j=(z-z0)*2;a,b=int(i),int(j);f,g=i-a,j-b;return float((F[b,a]*(1-f)+F[b,a+1]*f)*(1-g)+(F[b+1,a]*(1-f)+F[b+1,a+1]*f)*g)
h0=h.copy();BELL=(-1141.8,2158.6)
P=np.array([(-1142.6,2157.0,10.0),(-1143.6,2155.4,9.35),(-1144.9,2153.6,8.65),(-1146.1,2151.4,7.8),(-1146.8,2148.8,6.75),(-1147.0,2146.0,5.45),(-1147.0,2143.4,4.2)])   # 道の底
s=np.r_[0,np.cumsum(np.hypot(*np.diff(P[:,:2],axis=0).T))];u=np.linspace(0,s[-1],260);q=np.stack([PchipInterpolator(s,P[:,k])(u) for k in range(3)],1);D=np.hypot(X[...,None]-q[:,0],Z[...,None]-q[:,1]);i=D.argmin(-1);dd=D.min(-1);y=q[i,2]
t=np.gradient(q[:,:2],axis=0);t/=np.hypot(*t.T)[:,None];side=(X-q[i,0])*t[i,1]-(Z-q[i,1])*t[i,0]                 # 下りる向き（北）に対して、左（西）が正
left=side>0;KUI=((2.3,.62,1.05),(4.7,.5,.7),(7.4,.75,1.25));kui=sum(d_*np.exp(-((u[i]-uc)/wd)**2) for uc,wd,d_ in KUI)*left;hw=1.25+.18*noise(1.4,3)+kui;run=np.where(left,.95+.3*noise(1.,4),2.6);k=1-S(hw,hw+run,dd);ends=S(0,1.3,u[i]-.0)*(1-S(s[-1]-3.2,s[-1]-.4,u[i]));k=k*ends*S(1.7,3.0,np.hypot(X-BELL[0],Z-BELL[1]))
h=h*(1-k)+np.minimum(h,y+.10*(dd/hw)**2)*k                                                                          # 掘るだけ。盛らない
# 左の土手：縁に寄った砂の高まりと、崩れた段が二つ
bank=left*S(hw+.2,hw+1.2,dd)*(1-S(4.6,7.5,dd))*ends;h+=bank*(.42*np.exp(-((dd-hw-1.9)/1.0)**2)+.09*noise(.9,7))
for uc,wd,d_ in KUI: h+=left*ends*.34*d_*np.exp(-((u[i]-uc)/(wd*1.05))**2-((dd-1.35)/.62)**2)          # えぐれから落ちた砂の裾
for n,(uc,wd,dc,dr) in enumerate(((2.2,1.5,2.5,.62),(4.9,1.2,3.2,.5),(7.6,1.8,2.6,.6))): lat=np.exp(-((u[i]-uc)/wd)**4);edge=dc+.22*noise(.8,20+n);h-=left*lat*dr*S(edge+.28,edge-.12,dd)*(1-S(hw+.1,hw-.5,dd))*ends*.8;h+=left*lat*.20*np.exp(-((dd-hw-.05)/.45)**2)*ends
h+=k*(.035*noise(.7,9))
# 柵：道を横切る一本の線（東西）。道の所の3.4m は破れて無い
B=[];rn=np.random.default_rng(13)
for x,z,a,sk,rx,rz in((-1141.4,2151.2,.10,.34,-.10,.05),(-1138.7,2151.7,.28,.62,-.16,-.08),(-1149.6,2151.9,-.12,.40,-.14,.07),(-1152.2,2152.2,-.10,.66,-.20,-.05),(-1154.7,2152.9,-.42,.88,-.12,.04)):
    B.append(dict(m='fence_drift',x=x,z=z,a=a,s=round(float(rn.uniform(.96,1.1)),2),sink=sk,rx=rx,rz=rz));du=(X-x)*math.sin(a)+(Z-z)*math.cos(a);dv=(X-x)*math.cos(a)-(Z-z)*math.sin(a);h+=(.55*sk*np.exp(-((du-.75)/.75)**2-(dv/1.4)**2)-.14*np.exp(-((du+.6)/.5)**2-(dv/1.1)**2))*(1-k)   # 南（風の陰）に砂が溜まる
# 切り通しの面から、前の代の柵と流木が出ている
for x,z,a,sk,rx,rz,sc in((-1147.7,2153.2,1.15,.74,.42,-.10,1.),(-1146.5,2156.1,.86,.86,.36,.12,.95)): B.append(dict(m='fence_drift',x=x,z=z,a=a,s=sc,sink=sk,rx=rx,rz=rz))
B.append(dict(m='driftwood_a',x=-1147.3,z=2154.6,a=2.5,s=.95,sink=.12,rz=.45))
B.append(dict(m='fence_drift',x=-1144.9,z=2147.6,a=1.2,s=.95,sink=.12,rx=-1.35,rz=.1))                                     # 破れて、道の先へ倒れた一枚
B.append(dict(m='driftwood_a',x=-1149.4,z=2148.2,a=.7,s=1.1,sink=.18))
K=d['kind'];K[(abs(h-h0)>.04)&(h>2.)]=13;d['kind']=K;d['h']=h.astype('f4');d['suna13']=np.uint8(1);np.savez_compressed(sys.argv[2],**d)
f=sys.argv[3]+'/shima.json';raw=open(f).read();j=json.loads(raw);s_=next(s for s in j['sites'] if s['id']=='shima_beach')
s_['build']=[b for b in s_['build'] if b.get('v')!='suna13']+[{**b,'x':round(b['x']-s_['x'],2),'z':round(b['z']-s_['z'],2),'v':'suna13'} for b in B]
# 砂の角を均した時に、拠点の真ん中の地面が 15.19→12.94 に下がったのに、船の部品の高さ（拠点の地面から）が前のままだった。次に全部を焼くと船が2.25m 沈むので、ここで合わせる
dy=round(15.192-at(h,-1147.,2165.),3);assert next(b for b in s_['build'] if b['m']=='v_fune_hada')['y']==-15.192
for b in s_['build']+s_.get('sprouts',[]):
    if 'y' in b: b['y']=round(b['y']+dy,3)
print('船の高さの基準',dy)
sty=[k for k in(dict(separators=(',',':')),{},dict(indent=1)) if json.dumps(json.loads(raw),ensure_ascii=False,**k)==raw.strip()];assert sty;open(f,'w').write(json.dumps(j,ensure_ascii=False,**sty[0])+('\n' if raw.endswith('\n') else ''))
g=[at(h,a,b) for a,b,_ in q];print('変えた面㎡',int((abs(h-h0)>.03).sum()/4),'下げ',round(float((h-h0).min()),2),'盛り',round(float((h-h0).max()),2),'道のいちばん急',round(max(abs(np.diff(g))/np.maximum(np.hypot(*np.diff(q[:,:2],axis=0).T),1e-6)),2),'道',[round(v,1) for v in g[::26]],'前',[round(at(h0,a,b),1) for a,b,_ in q[::26]])
