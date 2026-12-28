# 土地ごとに、置く物の意味を揃える（docs/60 §7）。鐘の名に使った物（99）は動かさない。残りを、その土地の物へ替える
import json,random,math,zlib,re
import numpy as np
random.seed(11); O='/tmp/claude-0/s/678062605581/scratchpad/omoi/'; s=open(O+'kib/kib_oku_r44.js',encoding='utf8').read(); L=json.loads(re.search(r'OKU2 = (\[.*?\]);\n',s,re.S)[1]); M=json.loads(re.search(r'MID = (\[.*\]);',s,re.S)[1]); NB=json.load(open(O+'kib/oku.json'))['nb']
b=open(O+'hm/assets/world/ground.bin','rb').read(); P=np.frombuffer(zlib.decompress(b,-15)[:2561*2561],np.uint8).reshape(2561,2561); H=np.load(O+'chizu/h.npy',mmap_mode='r'); MZ=np.fromfile(O+'chizu/zai.json.mizu',np.float32).reshape(1281,1281)
hh=lambda x,z: float(H[min(2560,max(0,round((z+2560)/2))),min(2560,max(0,round((x+2560)/2)))]); wl=lambda x,z: float(MZ[min(1280,max(0,round((z+2560)/4))),min(1280,max(0,round((x+2560)/4)))])
fix=set()
for n in NB:
    i=min(range(len(L)),key=lambda i:math.hypot(L[i][1]-n['x'],L[i][2]-n['z'])); fix.add(i)
print('動かさない',len(fix))
# 要る広さと、許す起伏（10m の輪）
R={'te':5,'dokuro':9,'abara':14,'wa':8,'maki':9,'men':8,'sharin':9,'okan':12,'hebi':16,'me':4,'ken':8,'ukishima':3,'ikari':8,'tobira':4}
U={'te':4.5,'dokuro':3.5,'abara':4.5,'wa':3.5,'maki':3.5,'men':4,'sharin':3.5,'okan':3,'hebi':4.5,'me':4,'ken':8,'ukishima':99,'ikari':5,'tobira':2.2}
W={'shio':{'ikari':5,'abara':4,'hebi':3,'dokuro':1,'tobira':1.2,'sharin':.6},'ashi':{'te':5,'men':4,'me':3,'hebi':2,'tobira':1.2,'ikari':.8},'oto':{'okan':4,'maki':4,'men':2.5,'me':2,'wa':2.5,'tobira':1.4},'kuro':{'ken':5,'sharin':4,'dokuro':3.5,'te':1.2,'tobira':1},'sake':{'abara':3,'ikari':4,'wa':3,'me':1.5,'ukishima':3,'tobira':1},'shimo':{'ken':4,'ikari':3,'dokuro':2,'wa':2.5,'okan':1.5,'tobira':1.3},'shima':{'ikari':1}}
SC={'te':1,'dokuro':1.05,'abara':1.05,'wa':1.15,'maki':1.1,'men':1.35,'sharin':1,'okan':1,'hebi':1.05,'me':1,'ken':1.25,'ukishima':1,'ikari':1.05,'tobira':1.1}
def un(x,z,r): v=[hh(x+math.sin(a*.628)*q,z+math.cos(a*.628)*q) for a in range(10) for q in (r*.5,r)]; return max(v)-min(v)
def nmpath(x,z):
    i=round((x+2560)/2); j=round((z+2560)/2); r=110; j0=max(0,j-r); i0=max(0,i-r); w=P[j0:j+r,i0:i+r]>127; ys,xs=np.nonzero(w)
    if not len(ys): return None
    dx=(xs+i0)*2-2560-x; dz=(ys+j0)*2-2560-z; d=np.hypot(dx,dz); d=np.where(d<16,1e9,d); m=int(d.argmin()); return math.atan2(dx[m],dz[m]) if d[m]<1e8 else None
n=0; cnt={}
base=lambda k: 'ken' if k.startswith('ken') else k
for i,q in enumerate(L):
    if i in fix or q[0]=='ukishima' and random.random()<.7: cnt.setdefault(q[5],[]).append(base(q[0])); continue
    x,z,r=q[1],q[2],q[5]; old=base(q[0]); c=[]
    for k,w in W[r].items():
        if R[k]>R[old]+2: continue
        if un(x,z,max(5,R[k]))>U[k]+1: continue
        if k in('tobira','okan','maki') and hh(x,z)<wl(x,z)+.3: continue
        same=min([math.hypot(p[1]-x,p[2]-z) for j,p in enumerate(L) if j<i and base(p[0])==k] or [9e9]);
        if same<(300 if k!='tobira' else 520): w*=.12
        c.append((k,w))
    if not c: cnt.setdefault(r,[]).append(old); continue
    k=random.choices([a for a,_ in c],[b for _,b in c])[0]; q[0]=k; q[3]=round(SC[k]*random.uniform(.92,1.12),2); a=nmpath(x,z)
    if a is not None: q[4]=round(a+random.uniform(-.35,.35)+(math.pi/2 if k=='hebi' else 0),2)
    cnt.setdefault(r,[]).append(k); n+=1
# 空の船：浮島のうち、遠くから見える所を五つ
uk=[i for i,q in enumerate(L) if q[0]=='ukishima' and i not in fix]; pick=[]
for want in ('shio','shimo','ashi','kuro','sake','shio'):
    c=[i for i in uk if i not in pick] ; c.sort(key=lambda i:(L[i][5]!=want,-min([math.hypot(L[i][1]-L[j][1],L[i][2]-L[j][2]) for j in pick] or [9e9])));
    if c: pick.append(c[0])
for i in pick: L[i][0]='fune'; L[i][3]=1.15
# 扉は二つで一組：遠い所どうし。余りは輪にする
T=[i for i,q in enumerate(L) if q[0]=='tobira']; random.shuffle(T)
if len(T)%2: i=T.pop(); L[i][0]='me' if L[i][5]!='shimo' else 'ken'
while T:
    a=T.pop(); b=max(T,key=lambda j:(L[j][5]!=L[a][5])*1500+min(2200,math.hypot(L[j][1]-L[a][1],L[j][2]-L[a][2]))+random.random()*500); T.remove(b); L[a]=L[a][:7]+[b]; L[b]=L[b][:7]+[a]
k=0
for q in L:
    if base(q[0])=='ken': q[0]='ken%d'%(k%3); k+=1
import collections; print('替えた',n); 
for r in W: print(r,dict(collections.Counter(base(q[0]) for q in L if q[5]==r)))
d=lambda v:json.dumps(v,separators=(',',':'),ensure_ascii=False)
open(O+'kib/kib_oku.js','w',encoding='utf8').write('// 奇物の置き場。tools の kib_oku.mjs が、道に立つ人の見え方から決め、kib_wake.py が土地ごとに意味を揃えた（手で直さない）。[種, x, z, 倍, 向き, 土地, 段, 行き先（扉は相手の番号）]\nexport const OKU2 = '+d(L)+';\nexport const MID = '+d(M)+';\n')
