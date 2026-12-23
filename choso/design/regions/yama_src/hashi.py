"""吊り橋を掛ける。刻んだ山から、両側に立てる棚があり、間が深く切れた所を探し、<出力>/<地方>_hashi_ume.json（fill.py と同じ形、整地つき）を書く。
python hashi.py <地面 world_yama.npz> <出力の場所> [数]"""
import sys,os,json,math,numpy as np
from scipy.ndimage import map_coordinates,distance_transform_edt
from scipy.spatial import cKDTree
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); PI=math.pi
w=np.load(sys.argv[1]); h=w['h'].astype(float); path=w['path']; sys.path[:0]=[ROOT+'/tools',ROOT+'/tools/fill']; import fill as FL; h=FL.World(ROOT+'/game',regs=FL.NAMES+[n+k for n in FL.NAMES for k in('_hashi','_itadaki','_saki','_yuku')]).h.astype(float)      # 焼く時と同じ、うねりの後の地面
reg=w['reg'].argmax(-1); OUT=sys.argv[2]; NUM=int(sys.argv[3]) if len(sys.argv)>3 else 14; R=['shio','ashi','oto','kuro','sake','shimo']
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
PL={}
def ita(L,v):
    """板の高さ（部品の足場 plat から。v＝手前の張りの端からの距離）"""
    if L not in PL:
        P=sorted(KIT['sus_bridge_%d'%L]['plat'],key=lambda p:p['z']); a=[(p['z']+L/2+o*p['l'],p['y0'] if o<0 else p['y1']) for p in P for o in(-1,1)]; PL[L]=np.array(sorted(a))
    return np.interp(v,PL[L][:,0],PL[L][:,1])
def kishi(x,z,a,L,y,o=0.,d=.22):
    """両岸の切り方：板の端（張りの端から 1m 外まで足場がある）より d m 低い平らを、張りの端の 0.9m 内側（o でずらす）から始める。地面が板より上へ出て足を止めないように"""
    return [dict(k='flat',x=round(x+math.sin(a)*v,1),z=round(z+math.cos(a)*v,1),r=3.,h=round(y-d,2),e=2.6) for v in(-2.1-o,L+2.1+o)]
why=__import__('collections').Counter()
def tamesu(x,z,a,L,y):
    """整地を当てた格子の上で、岸から岸まで歩けるか：岸の段・坂、板より上へ出る地面。切り方を少しずつ変えて試し、歩ける切り方を返す"""
    X,Z=x+math.sin(a)*L/2,z+math.cos(a)*L/2; i0,j0=int((X+2560)/2)-15,int((Z+2560)/2)-15
    if min(i0,j0)<0 or max(i0,j0)>2528: return None
    v=np.arange(-6.,L+6.01,.2); dk=y+ita(L,v); i=(v>1.8)&(v<L-1.8); e=((v>=-1)&(v<=1.8))|((v>=L-1.8)&(v<=L+1)); r=''
    for o,d in((0,.22),(.4,.22),(-.4,.22),(.8,.22),(.4,.32),(0,.32),(.8,.32),(1.2,.3)):
        G=kishi(x,z,a,L,y,o,d); p=h[j0:j0+31,i0:i0+31].copy()
        for q in G: p=FL.earth(p,q,j0,i0,path[j0:j0+31,i0:i0+31])
        ok_=1
        for u in(-.45,0,.45):
            g_=map_coordinates(p,[(z+math.cos(a)*v-math.sin(a)*u+2560)/2-j0,(x+math.sin(a)*v+math.cos(a)*u+2560)/2-i0],order=1,mode='nearest')
            if (g_[i]>dk[i]-.05).any(): r='途中で地面が出る'; ok_=0; break
            if (g_[e]>dk[e]+.03).any(): r='端で地面が出る'; ok_=0; break
            for m_,c in((v<=-1,-1),(v>=L+1,0)):
                b_=g_[m_]
                if not -.42<b_[c]-y<.05: r='岸の段'; ok_=0; break
                if np.abs(np.diff(b_[-14:] if c else b_[:14])).max()/.2>1.05: r='岸の坂'; ok_=0; break
            if not ok_: break
        if ok_: return G
    why[r]+=1; return None
C.sort(key=lambda q:-q[0]); print('候補',len(C)); S=[]
for c in C:
    dep,x,z,a,L,y1,y2=c; mx,mz=x+math.sin(a)*L/2,z+math.cos(a)*L/2
    if any(math.hypot(mx-s[0],mz-s[1])<330 for s in S): continue
    G_=tamesu(x,z,a,L,(y1+y2)/2)
    if not G_: continue
    if min(bt.query([x+math.sin(a)*L*t,z+math.cos(a)*L*t])[0] for t in np.linspace(-.1,1.1,7))<5: continue
    S.append((mx,mz)+c+(G_,))
    if len(S)>=NUM: break
LORE=[('橋番の数え','「行き、四十。帰り、四十一」'),('結び目の作法','縄は、渡る側から結ぶ。こちらの端だけ、逆に結んである'),('板の裏の名','一枚に一人。抜けた板の数だけ、墓がある'),('渡り賃の札','「半分まで来た者からは取らない」'),('橋を架けた兄弟','両岸の杭の太さが違う。会えたのは、最後の一枚の上だった'),('切りかけの縄','刃は途中で止まっている。向こう岸を見たのだ')]
ARM=dict(shimo=['風の印'],sake=[]); by={}
for n,(mx,mz,dep,x,z,a,L,y1,y2,G) in enumerate(S):
    y1=y2=(y1+y2)/2      # 部品の傾き（rx）は足場に効かない（stream.js）。両岸を同じ高さに切り、橋は水平に掛ける
    r=R[int(reg[int((mz+2560)/2),int((mx+2560)/2)])]; y=(y1+y2)/2; y0=g1(mx,mz)
    loc=lambda v,u:(round(math.sin(a)*v+math.cos(a)*u,2),round(math.cos(a)*v-math.sin(a)*u,2))
    p=lambda m,v,u,aa=0.,**k:dict(m=m,x=loc(v,u)[0],z=loc(v,u)[1],a=round((a+aa)%(2*PI),3),**k); e=L/2; k=['elite','knight','elite','spear','headsman'][n%5]
    b=[dict(m='sus_bridge_%d'%L,x=0,z=0,a=round(a,3),y=round(y-y0,2)),p('cairn',-e-3.2,2.2,s=.9),p('wind_mark',e+3.4,-2.4,.55-a),p('rope_coil_2',e+2.4,1.6),p('bones',-e-2.6,-1.4,.8)]
    f=[dict(k=k,x=loc(e+2.6,.4)[0],z=loc(e+2.6,.4)[1],a=round((a+PI)%(2*PI),2),role='橋の番。渡って来る者を、板の半ばで迎える'),dict(k='archer' if n%2 else 'axe',x=loc(e+4.4,-1.6)[0],z=loc(e+4.4,-1.6)[1],a=round((a+PI)%(2*PI),2),role='橋の番の後ろから射る' if n%2 else '橋の縄を結び直している')]
    it=[dict(id=f'hashi_{r}_{n}_0',kind='echo',name=['橋番の貯え','渡り賃の袋','架け橋の寄進'][n%3],x=loc(e+3.6,1.8)[0],z=loc(e+3.6,1.8)[1],value=360,text='残響 360')]+([dict(id=f'hashi_{r}_{n}_1',kind='lore',name=LORE[n][0],text=LORE[n][1],x=loc(-e-2.4,1.)[0],z=loc(-e-2.4,1.)[1])] if n<len(LORE) else [])
    s=dict(id=f'hashi_{r}_{n}',kind='fill',sc='吊り橋',x=round(mx,1),z=round(mz,1),r=24,level=3 if r!='shimo' else 4,build=b,foes=f,items=it,life=[dict(k='flag',x=loc(e+3.4,-2.4)[0],z=loc(e+3.4,-2.4)[1],y=4.8,w=1.8,h=.8,c=[.55,.16,.12]),dict(k='crow',x=0,z=0,n=4,fly=1,R=12,up=round(y-y0+7,1))]); by.setdefault(r,[[],[]]); by[r][0].append(s); by[r][1]+=G; print(r,'(%.0f,%.0f) 長さ%d 深さ%.0f'%(mx,mz,L,dep))
for r,(s,G) in by.items(): json.dump(dict(id=r,fill=1,note='yama_src/hashi.py が書く。手で直さない',ground=G,sites=s),open(f'{OUT}/{r}_hashi_ume.json','w'),ensure_ascii=False,separators=(',',':'))
print('橋',len(S),'　岸で足が止まるので外した候補',dict(why))
