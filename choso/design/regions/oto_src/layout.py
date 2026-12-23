import numpy as np, math
from terr import *
PI=math.pi
# 部屋: id: 地区, 名, x,z,y, 半幅,半奥行, a
ROOM={}
def rm(i,D,n,x,z,y,hw,hl,a=0.): ROOM[i]=dict(id=i,D=D,name=n,x=x,z=z,y=y,hw=hw,hl=hl,a=a)
# 1 汐汲み坂（南）
rm('s0','shio','南門前の石畳',-60,704,30,17,11)
rm('s1','shio','門内の井戸底',-60,609,30,16,49)
rm('s2','shio','汲み場の広場',-142,636,38,17,14,.12)
rm('s3','shio','桶屋小路',-214,612,39.4,8,11,-.25)
rm('s4','shio','溝の底道',-208,668,34,25,3.6,.06)
rm('s5','shio','洗い場',-292,604,39,13,10,.3)
rm('s6','shio','傾いた水塔の辻',-272,662,38,11,11,.2)
rm('s7','shio','桶樽の坂上',22,606,37,13,9,-.2)
rm('s8','shio','水番の丘',112,562,38,12,11,.5)
rm('s9','shio','崖中の踊り場',-347,520,51,9,8,.6)
# 2 染め場の棚（西）
rm('w0','some','西門外の車溜まり',-664,110,33,14,13)
rm('w1','some','門内の紺屋町',-596,110,34.5,13,13)
rm('w2','some','煮釜場',-598,196,38,15,13,.1)
rm('w3','some','布干しの棚',-586,300,39.5,12,18,.1)
rm('w4','some','藍甕の段',-531,268,52,8,12,.12)
rm('w5','some','染め桶の階',-515,162,65,31,14,0)
rm('w6','some','紺の水路',-488,72,65,6.5,24,0)
rm('w7','some','裏の物干し',-527,12,49.5,8,9,0)
# 3 潮槌の坑（東）
rm('e0','tsuchi','東の船着き',752,150,3.4,14,14)
rm('e1','tsuchi','潮門の前庭',709,150,.2,14,14)
rm('e1h','tsuchi','船橋の胸壁',710,186,3.4,33,3.2)
rm('e2','tsuchi','荷揚げ庭',648,150,6.5,21,15)
rm('e3','tsuchi','沈みの坑',634,226,.2,15,13,.08)
rm('e4','tsuchi','潮槌の間',572,232,1.8,18,15,0)
rm('e5','tsuchi','坑の縁の歯車路',583,177,14.5,17,6,0)
rm('e6','tsuchi','籠の底',531,196,6.5,12,10,0)
rm('e7','tsuchi','上げ籠町',487,192,38,30,11,0)
rm('e8','tsuchi','歯止めの辻',452,110,39.6,36,12,0)
rm('e9','tsuchi','巻き上げの踊り場',352,34,52,8,10,0)
rm('e10','tsuchi','東の段',292,112,67,12,12,0)
rm('e11','tsuchi','通夜の並木',258,236,67,9,20,-.3)
# 4 供養の段（南の三段目）
rm('c0','kuyo','線香町',-264,484,65,12,10,.35)
rm('c1','kuyo','骨壺の段',-202,560,65,14,25,.06)
rm('c2','kuyo','葬列通り',-132,500,66,24,6.5,.1)
rm('c3','kuyo','沈み礼拝堂',-62,492,65.5,13,18,0)
rm('c4','kuyo','籠見の張り出し',-60,536,64.5,12,22,0)
rm('c5','kuyo','水道橋の足もと',18,436,67,13,32,0)
rm('c6','kuyo','逆さ墓地',98,412,68,14,12,.35)
rm('c7','kuyo','灯籠の折れ角',194,350,68,10,10,.6)
# 5 市場の庇（西南の三段目）
rm('m1','ichi','魚市の土間',-446,232,67,14,16,.1)
rm('m2','ichi','秤の広場',-418,318,67,14,13,.35)
rm('m3','ichi','縄屋根の路地',-374,366,66,8,13,.7)
rm('m4','ichi','塩蔵',-330,410,65.5,13,10,.5)
rm('m5','ichi','屋根の上の市',-306,322,79,10,9,.7)
rm('m7','ichi','天秤の下',-325.5,338.5,66,12.5,9,.7)
rm('m6','ichi','市の水溜め',-438,146,67,10,12,0)
# 6 刻の段（四段目）
rm('k1','toki','写字生の坂上',-300,232,98.5,11,10,.6)
rm('k2','toki','割れた書庫',-236,296,99,13,10,.4)
rm('k3','toki','日時計の庭',-150,334,100,15,12,.1)
rm('k4','toki','刻守りの庭',-62,336,100,18,16,0)
rm('k5','toki','水時計の双塔',28,330,100,13,12,-.2)
rm('k6','toki','籠の刻み場',18,390,99,9,12,0)
rm('kr','toki','水落としの底',104,294,91,6,13,.72)
rm('k7','toki','星見台',116,256,100,12,11,.6)
rm('k8','toki','歯車職人の路地',164,166,100.5,8,17,-.1)
rm('k9','toki','鳴らずの鐘つき堂',164,64,101,12,13,0)
rm('kl','toki','籠番の小屋',132,80,101,16,9,0)
rm('kn','toki','東の落とし口',200,60,101,18,9,0)
rm('ex','tsuchi','崩れ籠の広場',242,66,67,22,9,0)
rm('k0','toki','折れ階段の茶屋跡',188,276,84,8,9,.6)
rm('kx','toki','大階段の踊り場',-196,420,83,9,7,.5)
# 7 王妃の内苑と鐘楼
rm('q0','naien','番兵の棚',-206,224,116,9,7,.5)
rm('q1','naien','水盤の前庭',-148,184,133,13,12,.2)
rm('q2','naien','王妃の水鏡',-58,194,136,21,12,0)
rm('q3','naien','剪定の庭',26,178,136,13,12,-.2)
rm('q4','naien','侍女の廊',72,92,135,7.5,17,0)
rm('q5','naien','骨の温室',-196,104,135,11,14,0)
rm('q6','naien','鐘の水溜め',-196,28,131.5,10,13,0)
rm('q7','naien','北の物見',-60,-110,135,14,38,0)
rm('qn','naien','舌抜きの口',-60,-55,158.7,10,15,0)
rm('ql','naien','王妃の籠口',99,84,134.5,15,9,0)
rm('qb','naien','刻守りの裏階段',12,272,116.5,8,7,.4)
rm('qm','naien','冠の踊り場',-142,122,146,8,8,.3)
rm('q8','naien','鐘楼の前庭',-60,106,158.7,18,10,0)
rm('q9','naien','鐘の真下',-60,65,158.7,27,20,0)
# 街路: a,b,経由,幅,オプション(side: 家を並べる側 L/R/LR/'' )
E=[]
def st(a,b,via=(),w=5.2,side='',**k): E.append(dict(a=a,b=b,via=[tuple(v) for v in via],w=w,side=side,**k))
st('s0','s1',w=6)
st('s1','s2',[(-82,628)],side='LR')
st('s2','s3',side='R'); st('s3','s5',[(-250,598)]); st('s3','s6',[(-240,640)],w=4.4)
st('s4','s2',[(-172,668)],w=4.2); st('s4','s6',[(-246,672)],w=4.2)
st('s5','s6',w=4.6,side=''); st('s1','s7',[(-34,630)],side='R'); st('s7','s8',[(66,592)],side='LR')
st('s5','s9',[(-322,590),(-352,552)],w=5.6,side='')
st('s9','c0',[(-318,500)],w=5.6)
st('s1','s4',[(-82,654),(-116,657),(-166,670)],w=4.2,drain=1)
st('w0','w1',w=6); st('w1','w2',[(-600,150)],side='L'); st('w2','w3',[(-598,246)],side='LR'); st('w3','w4',[(-572,328),(-546,318),(-536,292)],w=5)
st('w4','w5',[(-524,236),(-506,190)],w=5); st('w5','w6',w=6); st('w1','w7',[(-588,74),(-552,24)],w=4.6); st('w7','w6',[(-512,-6),(-494,16)],w=4.6)
st('w5','m1',[(-478,196)],side=''); st('w6','m6',[(-470,104)],w=4.6); st('m6','m1',[(-440,186)],side='R'); st('m1','m2',[(-440,276)],side='LR'); st('m2','m3',[(-398,346)],side='L'); st('m3','m4',[(-356,392)],side='L'); st('m4','c0',[(-300,446)],side='LR')
st('m4','m5',[(-292,392),(-284,352)],w=5); st('m5','k1',[(-330,290),(-322,254)],w=5)
st('c0','c1',[(-232,512)],side='L'); st('c1','c2',side='L'); st('c2','c3',side=''); st('c3','c4',w=6); st('c3','c5',[(-30,470)],side='L'); st('c5','c6',[(58,436)],side='LR'); st('c6','c7',[(156,386)],side='LR',bridge=0); st('c7','k0',[(206,318)],w=5); st('k0','k8',[(196,238),(178,204)],w=5)
st('c2','kx',[(-166,474),(-214,452)],w=5); st('kx','k3',[(-176,392),(-158,362)],w=5)
st('e0','e1',w=6); st('e1','e2',w=6); st('e2','e3',w=5); st('e3','e4',w=6); st('e4','e6',[(540,226)],w=4.4); st('e2','e5',w=4.6); st('e6','e5',[(556,190)],w=4.4)
st('e7','e8',[(446,148)],side='LR'); st('e8','e9',[(392,82),(362,64)],w=5); st('e9','e10',[(340,4),(312,16),(294,60)],w=5); st('e10','e11',[(282,176)],side='L'); st('e11','c7',[(238,296)],side='L',bridge=0); st('s8','e7',[(180,524),(262,470),(332,400),(400,330),(452,250)],w=4.6,road=1)
st('k1','k2',[(-268,262)],side='R'); st('k2','k3',[(-196,320)],side='LR'); st('k3','k4',w=6); st('k4','k5',w=6); st('k5','k6',[(24,360)]); st('k5','k7',[(66,300)],w=5,bridge=1); st('k5','kr',[(58,346),(98,332)],w=4.4); st('k7','k8',[(146,212)],side='R'); st('k8','k9',[(166,116)],side='LR')
st('k2','q0',[(-206,274),(-192,250)],w=5); st('q0','q1',[(-222,206),(-206,184),(-176,182)],w=5); st('k4','qb',[(-30,312)],w=5); st('qb','q2',[(28,252),(0,236),(-28,214)],w=5)
st('q1','q2',[(-104,188)],w=6); st('q2','q3',w=6); st('q3','q4',[(56,146)],w=5); st('q1','q5',[(-184,174),(-196,150)],w=5); st('q5','q6',w=5); st('q6','q7',[(-190,-30),(-140,-86)],w=5); st('q4','q7',[(76,20),(40,-60),(-10,-98)],w=5)
st('q1','qm',[(-168,160),(-164,136)],w=5); st('qm','q8',[(-112,104)],w=5); st('q8','q9',w=8); st('qn','q9',[(-60,20)],w=8,road=1); st('q3','q8',[(18,144),(-8,112)],w=5); st('q4','ql',w=5); st('kl','k9',w=5); st('k9','kn',w=5); st('e10','ex',[(274,82)],w=5); st('m3','m7',[(-352,360)],w=5); st('e1h','e2',[(658,184)],w=5)
st('s0','e2',[(60,740),(330,600),(610,270)],w=2.4,road=1); st('s0','w0',[(-330,720),(-660,400)],w=2.4,road=1); st('s6','w3',[(-430,535),(-505,455)],w=2.4,road=1)
def rect(r,X,Z,g=0): 
    c,s=math.cos(r['a']),math.sin(r['a']); dx=np.asarray(X)-r['x']; dz=np.asarray(Z)-r['z']; return np.maximum(np.abs(dx*c-dz*s)-r['hw'],np.abs(dx*s+dz*c)-r['hl'])<=g
def solve(e,verbose=1):
    A,B=ROOM[e['a']],ROOM[e['b']]; P=[(A['x'],A['z'])]+list(e['via'])+[(B['x'],B['z'])]
    if A['y']>B['y']: A,B=B,A; P=P[::-1]
    P=np.array(P,float); e['lo'],e['hi']=A['id'],B['id']; seg=np.hypot(*np.diff(P,axis=0).T); cum=np.r_[0,np.cumsum(seg)]
    s=np.arange(0,cum[-1],.25); X=np.interp(s,cum,P[:,0]); Z=np.interp(s,cum,P[:,1])
    ia=rect(A,X,Z); ib=rect(B,X,Z); s0=s[np.where(ia)[0].max()] if ia.any() else 0; s1=s[np.where(ib)[0].min()] if ib.any() else cum[-1]
    if s1<=s0: s1=s0+.5; print('!! 部屋が重なる',e['a'],e['b'])
    L=s1-s0; dy=B['y']-A['y']; segs=[]
    for i in range(len(seg)):
        u0,u1=max(cum[i],s0),min(cum[i+1],s1)
        if u1-u0<9.5: continue
        m0=.4 if cum[i]<=s0 else 1.2; m1=1. if cum[i+1]>=s1 else 1.2; cap=int((u1-u0-m0-m1+2.2)//11.2)
        if cap>0: segs.append([u0+m0,u1-m1,cap])
    capt=sum(c for *_,c in segs); best=None
    for sm in(.14,.17,.215,.25):
        for n in range(0,int(abs(dy)//4)+1):
            if n<=capt and (dy-4*n)<=sm*(L-9*n): best=(n,sm);break
        if best:break
    if not best: print('!! 勾配が足りない',e['a'],e['b'],'L%.0f dy%.1f 容量%d'%(L,dy,capt)); n=min(capt,int(dy//4)); best=(n,.3)
    n=best[0]; al=[0]*len(segs)
    for _ in range(n):
        k=max(range(len(segs)),key=lambda i:(segs[i][1]-segs[i][0])/(al[i]+1) if al[i]<segs[i][2] else -1); al[k]+=1
    fl=[]
    for (u0,u1,_),k in zip(segs,al):
        gap=(u1-u0-9*k)/(k+1) if k else 0
        if k and gap<1.1: gap=(u1-u0-9*k)/max(1,k-1) if k>1 else gap; fl+= [u0+i*(9+gap) for i in range(k)]
        else: fl+=[u0+gap+i*(9+gap) for i in range(k)]
    fl.sort(); g=(dy-4*n)/max(1e-6,L-9*n); prof=[(s0,A['y'])]; y=A['y']; c=s0
    for f in fl: y+=g*(f-c); prof.append((f,y)); y+=4; prof.append((f+9,y)); c=f+9
    y+=g*(s1-c); prof.append((s1,y)); e.update(P=P,cum=cum,s0=s0,s1=s1,L=L,dy=dy,n=n,g=g,fl=fl,prof=np.array(prof)); return e
def pos(e,s):
    P,c=e['P'],e['cum']; i=min(len(P)-2,max(0,int(np.searchsorted(c,s,side='right')-1))); d=(P[i+1]-P[i])/(c[i+1]-c[i]); q=P[i]+d*(s-c[i]); return q[0],q[1],math.atan2(d[0],d[1])
def yy(e,s): return float(np.interp(s,e['prof'][:,0],e['prof'][:,1]))
for e in E: solve(e)
def bridge(e):
    if 'bridge' not in e: return None
    i=e['bridge']; P,c=e['P'],e['cum']; i=i if e['lo']==e['a'] else len(P)-2-i; u0,u1=max(c[i],e['s0']),min(c[i+1],e['s1']); return (u0+u1)/2
def ravine(e):
    s=bridge(e)
    if s is None: return []
    X,Z,a=pos(e,s); y=yy(e,s); n=np.array([math.cos(a),-math.sin(a)]); out=1 if np.hypot(X+n[0]*20+60,Z+n[1]*20-60)>np.hypot(X+60,Z-60) else -1
    d={'k5':9}.get(e['a'],6); L=14 if e['a']=='k5' else 34
    if e['a']!='k5':
        while L<70 and BASE.at(X+n[0]*out*(2*L-12),Z+n[1]*out*(2*L-12))[0]>y-d-4: L+=2
    k=L-12; return [dict(x=X+n[0]*out*k,z=Z+n[1]*out*k,a=a,rect=[L,6.2],y=y-d,e=2.6)]
BASE=T()
def pads_edge(e):
    out=ravine(e); hw=e['w']/2+.7; bs=bridge(e)
    if e.get('road'): return out
    marks=[]; s=e['s0']+1.2; inst=lambda s: any(f-.2<s<f+9.4 for f in e['fl'])
    flat=e['g']<.03; brk=[e['s0'],*[c for c in e['cum'][1:-1] if e['s0']<c<e['s1']],e['s1']]
    if flat and not e['fl']:
        for a_,b_ in zip(brk[:-1],brk[1:]):
            if bs is not None and a_<bs<b_: rng=[(a_,bs-9.4),(bs+9.4,b_)]
            else: rng=[(a_,b_)]
            for p_,q_ in rng:
                m=max(1,int((q_-p_)//26)+1)
                for i in range(m):
                    u,v=p_+(q_-p_)*i/m,p_+(q_-p_)*(i+1)/m
                    if v-u>.5: X,Z,a=pos(e,(u+v)/2); out.append(dict(x=X,z=Z,a=a,rect=[hw,(v-u)/2+.8],y=yy(e,(u+v)/2),e=2.6))
        return out
    while s<e['s1']-.4:
        if not inst(s) and not(bs is not None and abs(s-bs)<11.6): marks.append((s,0))
        s+=3.6
    for f in e['fl']: marks.append((f,1)); marks.append((f+9.2,2))
    if bs is not None: marks+=[(bs-11.5,0),(bs+11.5,0)]
    for s,k in sorted(marks):
        if k==0: X,Z,a=pos(e,s); out.append(dict(x=X,z=Z,a=a,rect=[hw,2.1],y=yy(e,s),e=3.2))
        elif k==1: X,Z,a=pos(e,s+4); out.append(dict(x=X,z=Z,a=a,rect=[max(3.4,hw),5.2],y=yy(e,s),e=2.2))
        else: X,Z,a=pos(e,s-.2+1.7); out.append(dict(x=X,z=Z,a=a,rect=[max(3.4,hw),2.0],y=yy(e,s+.01),e=6.6))
    return out
if __name__=='__main__':
    print(len(ROOM),'部屋',len(E),'街路  階段',sum(e['n'] for e in E))
    for e in E: print(e['a'],e['b'],'L%.0f dy%.1f n%d g%.3f'%(e['L'],e['dy'],e['n'],e['g']))
