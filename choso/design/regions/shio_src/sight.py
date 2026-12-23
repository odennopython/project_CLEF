"""出だし（道側の起点）から拠点の目印が見えるか、見通しの約束（門・額縁・鏡・影）が地形に遮られないか。h.npy と shio.json を読む"""
import json,math,numpy as np
from lib import DIM
R='/home/user/project_CLEF/choso/';h=np.load('h.npy');path=np.load('path.npy');D=json.load(open(R+'design/regions/shio.json'))
def H(x,z):
    u=(np.asarray(x)+2560)/2;v=(np.asarray(z)+2560)/2;i=np.clip(u.astype(int),0,h.shape[1]-2);j=np.clip(v.astype(int),0,h.shape[0]-2);f=u-i;g=v-j
    return (h[j,i]*(1-f)+h[j,i+1]*f)*(1-g)+(h[j+1,i]*(1-f)+h[j+1,i+1]*f)*g
def los(ax,az,ay,bx,bz,by):
    n=max(4,int(math.hypot(bx-ax,bz-az)/2));t=np.linspace(0,1,n+1)[1:-1];return float((ay+(by-ay)*t-H(ax+(bx-ax)*t,az+(bz-az)*t)).min())
j,i=np.nonzero(path>.3);PX=i*2-2560.;PZ=j*2-2560.
bad=[]
for s in D['sites']:
    ox,oz=s['x'],s['z'];g=s['ground_y'];T=[]
    for b in s['build']:
        d=DIM.get(b['m']);
        if not d:continue
        x,z=ox+b['x'],oz+b['z'];y=(g+b['y']) if 'y' in b else float(H(x,z))-b.get('sink',0);T.append((y+d[1]*b.get('s',1)*(.85 if abs(b.get('rx',0))+abs(b.get('rz',0))<.4 else .4),x,z,b['m']))
    for f in s['foes']:T.append((float(H(ox+f['x'],oz+f['z']))+1.6,ox+f['x'],oz+f['z'],f['k']))
    if not T:continue
    E0=max(12,s['r']);q=np.hypot(PX-ox,PZ-oz);k=int(np.argmin(np.abs(q-max(60,q.min()))));a=math.atan2(PZ[k]-oz,PX[k]-ox);far=max(float(q[k]),E0+30);res=[]
    for dd in(far,far-51,E0+14):
        ax,az=ox+math.cos(a)*dd,oz+math.sin(a)*dd;ay=float(H(ax,az))+1.6;v=sum(1 for t in T if los(ax,az,ay,t[1],t[2],t[0])>0);res.append((round(dd),v,round(v/len(T),2)))
    if res[0][1]<max(1,min(3,len(T)*.3)):bad.append((s['id'][5:],res))
print('起点から見えない',len(bad),'/',len(D['sites']))
for b in bad:print(b)
LH=(760+87,1950+141);BF=(-60,20);by=lambda p,hh:float(H(*p))+hh
for i,ts in(('ribgate',(LH,BF)),('archframe',(LH,BF)),('mirror',(BF,LH)),('first_look',(LH,BF)),('h_heads',()),('w_figure',(LH,BF)),('p_salve',(LH,BF))):
    s=[q for q in D['sites'] if q['id'].endswith(i)]
    if not s:print('無い',i);continue
    s=s[0]
    for t in ts:
        c=los(s['x'],s['z'],s['ground_y']+1.6,t[0],t[1],by(t,(38*1.5*.7) if t is LH else 110));print(i,'→','灯台' if t is LH else '大鐘楼','余り %.1fm'%c)
