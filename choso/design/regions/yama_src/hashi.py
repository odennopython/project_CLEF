"""吊り橋を掛ける。刻んだ山から、両側に立てる棚があり、間が深く切れた所を探し、<出力>/<地方>_hashi_ume.json（fill.py と同じ形、整地つき）を書く。
python hashi.py <地面 world_yama.npz> <出力の場所> [数]"""
import sys,os,json,math,numpy as np
from scipy.ndimage import map_coordinates,distance_transform_edt
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); PI=math.pi
w=np.load(sys.argv[1]); h=w['h'].astype(float); path=w['path']; reg=w['reg'].argmax(-1); OUT=sys.argv[2]; NUM=int(sys.argv[3]) if len(sys.argv)>3 else 14; R=['shio','ashi','oto','kuro','sake','shimo']
KIT=json.load(open(ROOT+'/design/kit.json'))['modules']; LS=[L for L in(18,20,23,25,27) if 'sus_bridge_%d'%L in KIT]; print('使える長さ',LS)
g=lambda x,z:(lambda a,b:map_coordinates(h,[(b.ravel()+2560)/2,(a.ravel()+2560)/2],order=1,mode='nearest').reshape(a.shape))(*np.broadcast_arrays(np.asarray(x,float),np.asarray(z,float)))
g1=lambda x,z:float(g([x],[z])[0])
sl=np.hypot(*np.gradient(h,2.)); dp=distance_transform_edt(path<.35)*2; hi=np.kron(w['high'],np.ones((4,4)))[:2561,:2561]; hi=np.pad(hi,((0,2561-hi.shape[0]),(0,2561-hi.shape[1])),'edge'); ok=(sl<.62)&(dp<34)&(h>hi+3)
J,I=np.nonzero(ok); X=I*2.-2560; Z=J*2.-2560; far=(np.hypot(X+1150,Z-1980)>420)&(np.hypot(X,Z-80)>900); X,Z=X[far],Z[far]; H=g(X,Z); C=[]
D=[]; 
for f in sorted(os.listdir(ROOT+'/design/regions')):
    if f.endswith('.json') and not f.endswith('_ume.json'):
        for s in json.load(open(ROOT+'/design/regions/'+f)).get('sites',[]):
            for q in s.get('build') or []: D.append((s['x']+q.get('x',0),s['z']+q.get('z',0)))
bt=cKDTree(np.array(D))
for L in LS:
    for k in range(16):
        a=k*PI/16; dx,dz=math.sin(a),math.cos(a); X2,Z2=X+dx*L,Z+dz*L; H2=g(X2,Z2); j=np.clip(np.round((Z2+2560)/2).astype(int),0,2560); i=np.clip(np.round((X2+2560)/2).astype(int),0,2560); m=ok[j,i]&(np.abs(H2-H)<1.8)
        if not m.any(): continue
        x,z,y1,y2=X[m],Z[m],H[m],H2[m]; T=np.linspace(.12,.88,11); M=np.stack([g(x+dx*L*t,z+dz*L*t)-(y1+(y2-y1)*t-1.4*4*t*(1-t)) for t in T]); dep=-M[3:8].max(0); clr=-M.max(0); q=(dep>7)&(clr>.6); out=np.minimum(y1-g(x-dx*3,z-dz*3),y2-g(x+dx*(L+3),z+dz*(L+3))); q&=np.abs(out)<1.4
        for u in np.nonzero(q)[0]: C.append((float(-M[3:8].mean(0)[u]),float(x[u]),float(z[u]),a,L,float(y1[u]),float(y2[u])))
C.sort(key=lambda q:-q[0]); print('候補',len(C)); S=[]
for c in C:
    dep,x,z,a,L,y1,y2=c; mx,mz=x+math.sin(a)*L/2,z+math.cos(a)*L/2
    if any(math.hypot(mx-s[0],mz-s[1])<330 for s in S): continue
    if min(bt.query([x+math.sin(a)*L*t,z+math.cos(a)*L*t])[0] for t in np.linspace(-.1,1.1,7))<5: continue
    S.append((mx,mz)+c)
    if len(S)>=NUM: break
LORE=[('橋番の数え','「行き、四十。帰り、四十一」'),('結び目の作法','縄は、渡る側から結ぶ。こちらの端だけ、逆に結んである'),('板の裏の名','一枚に一人。抜けた板の数だけ、墓がある'),('渡り賃の札','「半分まで来た者からは取らない」'),('橋を架けた兄弟','両岸の杭の太さが違う。会えたのは、最後の一枚の上だった'),('切りかけの縄','刃は途中で止まっている。向こう岸を見たのだ')]
ARM=dict(shimo=['風の印'],sake=[]); by={}
for n,(mx,mz,dep,x,z,a,L,y1,y2) in enumerate(S):
    r=R[int(reg[int((mz+2560)/2),int((mx+2560)/2)])]; y=(y1+y2)/2; y0=g1(mx,mz); G=[dict(k='flat',x=round(q[0],1),z=round(q[1],1),r=2.8,h=round(q[2]-.04,2),e=2.6) for q in((x-math.sin(a)*1.2,z-math.cos(a)*1.2,y1),(x+math.sin(a)*(L+1.2),z+math.cos(a)*(L+1.2),y2))]
    loc=lambda v,u:(round(math.sin(a)*v+math.cos(a)*u,2),round(math.cos(a)*v-math.sin(a)*u,2))
    p=lambda m,v,u,aa=0.,**k:dict(m=m,x=loc(v,u)[0],z=loc(v,u)[1],a=round((a+aa)%(2*PI),3),**k); e=L/2; k=['elite','knight','elite','spear','headsman'][n%5]
    b=[dict(m='sus_bridge_%d'%L,x=0,z=0,a=round(a,3),y=round(y-y0,2),**({'rx':round(-math.atan2(y2-y1,L),4)} if abs(y2-y1)>.15 else {})),p('cairn',-e-3.2,2.2,s=.9),p('wind_mark',e+3.4,-2.4,.55-a),p('rope_coil_2',e+2.4,1.6),p('bones',-e-2.6,-1.4,.8)]
    f=[dict(k=k,x=loc(e+2.6,.4)[0],z=loc(e+2.6,.4)[1],a=round((a+PI)%(2*PI),2),role='橋の番。渡って来る者を、板の半ばで迎える'),dict(k='archer' if n%2 else 'axe',x=loc(e+4.4,-1.6)[0],z=loc(e+4.4,-1.6)[1],a=round((a+PI)%(2*PI),2),role='橋の番の後ろから射る' if n%2 else '橋の縄を結び直している')]
    it=[dict(id=f'hashi_{r}_{n}_0',kind='echo',name=['橋番の貯え','渡り賃の袋','架け橋の寄進'][n%3],x=loc(e+3.6,1.8)[0],z=loc(e+3.6,1.8)[1],value=360,text='残響 360')]+([dict(id=f'hashi_{r}_{n}_1',kind='lore',name=LORE[n][0],text=LORE[n][1],x=loc(-e-2.4,1.)[0],z=loc(-e-2.4,1.)[1])] if n<len(LORE) else [])
    s=dict(id=f'hashi_{r}_{n}',kind='fill',sc='吊り橋',x=round(mx,1),z=round(mz,1),r=24,level=3 if r!='shimo' else 4,build=b,foes=f,items=it,life=[dict(k='flag',x=loc(e+3.4,-2.4)[0],z=loc(e+3.4,-2.4)[1],y=4.8,w=1.8,h=.8,c=[.55,.16,.12]),dict(k='crow',x=0,z=0,n=4,fly=1,R=12,up=round(y-y0+7,1))]); by.setdefault(r,[[],[]]); by[r][0].append(s); by[r][1]+=G; print(r,'(%.0f,%.0f) 長さ%d 差%.1f 深さ%.0f'%(mx,mz,L,y2-y1,dep))
for r,(s,G) in by.items(): json.dump(dict(id=r,fill=1,note='yama_src/hashi.py が書く。手で直さない',ground=G,sites=s),open(f'{OUT}/{r}_hashi_ume.json','w'),ensure_ascii=False,separators=(',',':'))
print('橋',len(S))
