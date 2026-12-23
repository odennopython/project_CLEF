"""山道の道しるべ。遠くから、折り返しが一本の筋として読めるように、道の谷側へ印を置く：杭に巻いた布（約55mごと）、折り返しに積み石、頂の手前に灯。
どの地方の布の色も一つ。登る人が、下から色を数えて道をたどれる。 python michi.py <地面> <道の控え yama_T.pkl> <出力の場所>"""
import sys,json,math,pickle,numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
import os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..')
w=np.load(sys.argv[1]); h=w['h'].astype(float); pa=w['path']; T=[t for t in pickle.load(open(sys.argv[2],'rb')) if t['p'] is not None]; OUT=sys.argv[3]; R=['shio','ashi','oto','kuro','sake','shimo']; reg=w['reg'].argmax(-1)
g=lambda x,z:float(map_coordinates(h,[[(z+2560)/2],[(x+2560)/2]],order=1,mode='nearest')[0]); COL=dict(shimo=[.60,.14,.10],sake=[.16,.30,.40],kuro=[.62,.48,.16],ashi=[.58,.56,.44],shio=[.14,.24,.34],oto=[.40,.12,.26]); by={r:[] for r in R}; P=[]; r=np.random.default_rng(6); near=lambda x,z,d:any(abs(a-x)<d and abs(b-z)<d and math.hypot(a-x,b-z)<d for a,b in P)
B=[(s['x']+b.get('x',0),s['z']+b.get('z',0)) for f in os.listdir(ROOT+'/design/regions') if f.endswith('.json') and not f.endswith('_ume.json') for s in json.load(open(ROOT+'/design/regions/'+f)).get('sites',[]) for b in s.get('build') or []]; BT=cKDTree(np.array(B)); n=0
for t in T:
    q=t['q']; d=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
    if d[-1]<70 or abs(t['yq'][-1]-t['yq'][0])<9: continue
    v=np.gradient(q,axis=0); v/=np.hypot(*v.T)[:,None]+1e-9; k=6; turn=np.zeros(len(q)); turn[k:-k]=(v[:-2*k]*v[2*k:]).sum(1); turn[:k]=turn[-k:]=1; L=[]; last=-99
    for i in range(4,len(q)-3):
        apex=turn[i]<-.2 and turn[i]<=turn[max(0,i-6):i+7].min()+1e-9
        if not apex and d[i]-last<55: continue
        if apex and d[i]-last<14: continue
        side=np.array([-v[i,1],v[i,0]]); a,b=q[i]+side*3.1,q[i]-side*3.1; e=a if g(*a)<g(*b) else b          # 谷側の縁
        if abs(g(*e)-t['yq'][i])>1.3: e=q[i]+(e-q[i])*.8
        x,z=float(e[0]),float(e[1])
        if abs(g(x,z)-t['yq'][i])>1.6 or near(x,z,16) or BT.query([x,z])[0]<4: continue
        L.append((x,z,apex,i)); P.append((x,z)); last=d[i]
    if not L: continue
    cx,cz=L[len(L)//2][:2]; rg=R[int(reg[int((cz+2560)/2),int((cx+2560)/2)])]; s=dict(id=f'michi_{rg}_{n}',kind='fill',sc='道しるべ',x=round(cx,1),z=round(cz,1),r=10,level=3,build=[],foes=[],items=[],life=[]); c=COL[rg]
    for j,(x,z,apex,i) in enumerate(L):
        if math.hypot(x-cx,z-cz)>380: continue
        o=dict(x=round(x-cx,2),z=round(z-cz,2),a=round(float(r.uniform(0,6.28)),2)); end=j==len(L)-1 and len(L)>2
        if end: s['build'].append(dict(m='lantern_post',**o)); s.setdefault('lights',[]).append(dict(x=o['x'],z=o['z'],y=3.,r=11,c=[1,.55,.25]))
        else:
            if apex: s['build'].append(dict(m='cairn',s=round(float(r.uniform(.75,1.)),2),**o))
            s['build'].append(dict(m='mooring_post',s=round(float(r.uniform(2.1,2.6)),2),x=round(o['x']+(.9 if apex else 0),2),z=o['z'],a=o['a'])); s['life'].append(dict(k='flag',x=round(o['x']+(.9 if apex else 0),2),z=o['z'],y=2.5,w=1.7 if apex else 1.3,h=.75 if apex else .55,c=[round(float(np.clip(q_*r.uniform(.8,1.2),0,1)),3) for q_ in c]))
    by[rg].append(s); n+=1
for rg,S in by.items():
    if S: json.dump(dict(id=rg,fill=1,note='yama_src/michi.py が書く。手で直さない',ground=[],sites=S),open(f'{OUT}/{rg}_michi_ume.json','w'),ensure_ascii=False,separators=(',',':')); print(rg,'道',len(S),'印',sum(len(s['life'])+len(s.get('lights',[])) for s in S))
