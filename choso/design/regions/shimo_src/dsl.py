from sim import *
import re
pi=math.pi
ARM={w['id']:w for w in json.load(open(P+'/design/arsenal/weapons.json'))['items']}
KIND={}   # 地方の固有種：id -> (基の種, 名, 体, 問い)
BOSS={}
def base(k): return KIND[k][0] if k in KIND else k
class Lazy(dict):
    pass
def crack(s,parts,y=-6,skin=0,lo=-30,e=1.3):
    for x,z,hw,hd in parts: s.pad(x,z,hw,hd,y,e)
    for x,z,hw,hd in parts: s.basin(x,z,lo,skin-.3,rect=[hw+1.6,hd+1.6]); s.skin(x,z,skin,'high','ice',rect=[hw+1.8,hd+1.8],breaks='heavy|giant')
def P_(s,txt):
    for q in txt.split(';'):
        q=q.split()
        if not q: continue
        m=q[0]; v=[float(c) for c in q[1:]]; x,z=v[0],v[1]; a=v[2] if len(v)>2 else s.u(0,6.28); sc=v[3] if len(v)>3 else s.u(.93,1.08); k=v[4] if len(v)>4 else .3
        s.put(m,x,z,a,1 if m in('stairs','bridge','gantry','jetty','ledge_stairs') else sc,sink=k,rz=s.u(-.04,.04) if m in('banner','lantern_post','cairn','grave','torch') else 0)
def ring(s,ms,n,r,j=.6,a0=0,face=0,s0=.9,s1=1.1,gap=None,x=0,z=0,k=.3):
    ms=ms.split()
    for i in range(n):
        t=a0+i*2*pi/n+s.u(-.08,.08)
        if gap and min(abs((t-g+pi)%(2*pi)-pi) for g in gap)<.38: continue
        q=r+s.u(-j,j); s.put(ms[i%len(ms)],x+q*math.sin(t),z+q*math.cos(t),t+face+s.u(-.15,.15),s.u(s0,s1),sink=k)
def rooms(s,txt,links,wk=('wall','wallb'),wsc=1.4,tall=.7,pits=None,cw=2.8,lo=-60,wet=2.6,miss=.08,ext=''):
    """部屋と通路から、整地・階段・壁・戸口・水位を起こす。各部屋は座標で決めるので、間取りは迷宮ごとに違う"""
    A={}
    for q in txt.strip().split(';'):
        c=[v.strip() for v in q.split(',')]; 
        if len(c)<8: continue
        A[c[0]]=dict(id=c[0],name=c[1],x=float(c[2]),z=float(c[3]),hw=float(c[4]),hd=float(c[5]),y=float(c[6]),at=c[7].rstrip('o~'),open='o' in c[7],wetroom='~' in c[7],low=c[8] if len(c)>8 else '',high=c[9] if len(c)>9 else '',d=[])
    for r in sorted(A.values(),key=lambda r:r['y']): s.pad(r['x'],r['z'],r['hw'],r['hd'],r['y'],1.4)
    todo=[]
    for q in links.split(';'):
        q=q.split(); 
        if not q: continue
        a,b=q[0].split('-'); t=q[1] if len(q)>1 else 'door'; at=q[2] if len(q)>2 else 'LH'; a_,b_=A[a],A[b]; s.link(a,b,t,at)
        if t in('float','drop','vent','free'): continue
        dx,dz=b_['x']-a_['x'],b_['z']-a_['z']; gx=abs(dx)-a_['hw']-b_['hw']; gz=abs(dz)-a_['hd']-b_['hd']
        if gx>=gz: # x 方向
            l=max(a_['z']-a_['hd'],b_['z']-b_['hd']); h_=min(a_['z']+a_['hd'],b_['z']+b_['hd']); 
            if h_-l<3.4: raise Exception(f'{s.id} {a}-{b} 並びが合わない')
            c=(l+h_)/2; sg=1 if dx>0 else -1; p=(a_['x']+sg*a_['hw'],c); r=(b_['x']-sg*b_['hw'],c); a_['d'].append(('E' if sg>0 else 'W',c-a_['z'])); b_['d'].append(('W' if sg>0 else 'E',c-b_['z'])); gap=gx
        else:
            l=max(a_['x']-a_['hw'],b_['x']-b_['hw']); h_=min(a_['x']+a_['hw'],b_['x']+b_['hw'])
            if h_-l<3.4: raise Exception(f'{s.id} {a}-{b} 並びが合わない')
            c=(l+h_)/2; sg=1 if dz>0 else -1; p=(c,a_['z']+sg*a_['hd']); r=(c,b_['z']-sg*b_['hd']); a_['d'].append(('S' if sg>0 else 'N',c-a_['x'])); b_['d'].append(('N' if sg>0 else 'S',c-b_['x'])); gap=gz
        todo.append((a_,b_,t,at,p,r,gap))
    for q in ext.split(';'):
        if q: a,b,c=q.split(':'); A[a]['d'].append((b,float(c)))
    for a_,b_,t,at,p,r,gap in todo:
        ya,yb=a_['y'],b_['y']; w=cw
        if t.startswith('skin'): # 満ちた時だけ渡れる
            mx,mz=(p[0]+r[0])/2,(p[1]+r[1])/2; a=math.atan2(r[0]-p[0],r[1]-p[1]); s.skin(mx,mz,(ya+yb)/2,'high',s.R.id=='shimo' and 'ice' or 'salt',rect=[w,gap/2+1.6],a=a); continue
        if abs(ya-yb)<.05:
            if gap>.5: s.way(p,r,w,ya,1.4)
        else:
            up,dn=(r,p) if yb>ya else (p,r); yh,yl=max(ya,yb),min(ya,yb); a=math.atan2(up[0]-dn[0],up[1]-dn[1]); run=(yh-yl)*9/4
            if run-.4>gap+4.5: raise Exception(f'{s.id} {a_["id"]}-{b_["id"]} 段が入らない gap{gap:.1f} 要{run:.1f}')
            if gap>1.2: s.way(dn,(up[0]-math.sin(a)*.9,up[1]-math.cos(a)*.9),w,yl,1.3)
            s.stairs(up[0]+math.sin(a)*.3,up[1]+math.cos(a)*.3,a,yl,yh)
        if ':' in t: 
            k=t.split(':',1)[1]; mx,mz=(p[0]*.8+r[0]*.2,p[1]*.8+r[1]*.2); a=math.atan2(r[0]-p[0],r[1]-p[1]); s.gate(mx,mz,a,3.2,k,jamb=.7,**({'y':round(s.Y+ya,2)}))
    for r in A.values():
        if not r['open']:
            s.enclose(r['x'],r['z'],r['hw']+.6,r['hd']+.6,r['d'],kinds=wk,sc=wsc,tall=tall,gw=1.9+wsc,miss=miss)
        if r['wetroom']: s.basin(r['x'],r['z'],lo,r['y']+wet,rect=[r['hw']+1.4,r['hd']+1.4])
        s.space(r['id'],r['name'],r['x'],r['z'],r['at'],r['low'],r['high'],r['y'])
    s.A=A; return A
def foes(s,txt):
    for q in txt.split(';'):
        q=q.strip()
        if not q: continue
        h,_,role=q.partition(':'); ks,_,pos=h.partition('@'); tide=None
        if '*' in pos: pos,tide=pos.split('*'); tide={'L':'low','H':'high'}[tide.strip()]
        n=len(s.foes); pose=None
        if role.endswith('zz'): role=role[:-2]; pose='sleep'
        if role.endswith('kk'): role=role[:-2]; pose='kneel'
        nm=None
        if '!' in ks: ks,nm=ks.split('!')
        s.foe(*[float(v) for v in pos.split(',')],ks,role,tide=tide,pose=pose)
        for f in s.foes[n:]:
            b=base(f['k'])
            if b!=f['k']: f['as']=b
            if nm: f['named']=nm.strip()
def items(s,txt):
    for q in txt.split(';;'):
        q=q.strip()
        if not q: continue
        h,_,text=q.partition('|'); a,_,pos=h.partition('@'); kind,_,name=a.partition(' '); tide=None; val=None; arm=None; id=None
        if '*' in pos: pos,t=pos.split('*'); tide={'L':'low','H':'high'}[t.strip()]
        if kind.startswith('echo'): val=int(kind[4:] or 300); kind='echo'
        if '#' in name: name,id=name.split('#')
        if '%' in name: name,arm=name.split('%')
        s.item(*[float(v) for v in pos.split(',')],kind,name.strip(),text.strip(),value=val,tide=tide,id=id)
        if arm:
            arm=arm.strip(); s.items[-1]['arm']=arm; s.items[-1]['text']=text.strip() or ARM[arm]['text']
def addboss(R,s,txt,clear=False):
    b=[v.strip() for v in txt.split('|')]; kid=f'boss_{R.id}_{b[0]}'; wl=[float(v) for v in b[1].split(',')] # x,z,w,l
    s.k['boss']=dict(k=kid,name=b[2]); s.arena=dict(x=wl[0],z=wl[1],w=wl[2],l=wl[3]); (clear and s.foes.__setitem__(slice(None),[f for f in s.foes if math.hypot(f['x']-wl[0],f['z']-wl[1])>7])); s.foe(wl[0],wl[1],kid,'主',tide={'L':'low','H':'high','low':'low','high':'high'}.get(b[11]) if len(b)>11 else None); 
    BOSS.setdefault(R.id,[]).append(dict(id=kid,name=b[2],site=s.id,body=b[3],silhouette=b[4],asks=b[5],moves=[m.strip() for m in b[6].split('・')],arena=dict(site=s.id,w=wl[2]*2,l=wl[3]*2,note=b[7]),tide=b[8],reward=b[9],story=b[10],height=float(b[12]) if len(b)>12 else 2.4))

def load(R,path,level,nat):
    out=[]; cur=None
    for ln in open(path):
        ln=ln.rstrip('\n')
        if not ln or ln.startswith('#'): continue
        if ln[0]=='@': cur=dict(head=ln[1:].split('|'),x=[]); out.append(cur); continue
        k,_,v=ln.partition('|')
        if k=='x': cur['x'].append(v)
        else: cur[k]=cur.get(k,'')+v
    for c in out:
        h_=[v.strip() for v in c['head']]+['']*7; id,x,z,r,kind,name,at=h_[:7]; kind=kind or 'add'; x,z,r=x or 0,z or 0,r or 0; x,z,r=float(x),float(z),float(r); ab='A' in at; at=at.replace('A','')
        if kind=='add':
            s=[s for s in R.sites if s.id==f'{R.id}_{id}'][0]; F=s.F; s.F=(0,0,0)
            if 'b' in c: s.k['beats']=c['b']
            if 'after' in c: s.k['after']=c['after']
            X=' ;'.join(c['x'])
            if X: exec(X,dict(s=s,P=lambda t:P_(s,t),chime=s.chime,setbell=s.setbell,put=s.put,disc=s.disc,pad=s.pad,pi=pi,fire=s.fire))
            if 'B' in c: addboss(R,s,c['B'],True)
            if 'f' in c: foes(s,c['f'])
            if 't' in c: items(s,c['t'])
            s.F=F; continue
        k=dict(hook=c['h'],idea=c['i'],story=c['s'],tide=(c['L'],c['H']) if 'L' in c else None,lp=c.get('lp',''),ap=c.get('ap',''),beats=c.get('b',''))
        if 'm' in c: k['mark']=[float(v) for v in c['m'].split(',')]
        for f_ in('after','layer'): 
            if f_ in c: k[f_]=c[f_]
        if 'w' in c: k['warn']=1
        if 'warp' in c: k['warp']=1
        if 'e' in c: k['est_min']=int(c['e'])
        if ab: k['abs']=1
        s=R.site(id,name,kind,x,z,r,level,**k); X=' ;'.join(c['x']); N={n:getattr(s,n) for n in 'disc pad way put wall enclose row stairs board gantry keep scatter light fire basin skin chime flt gate reroad frame ent space link m setbell'.split()}
        N.update(s=s,P=lambda t:P_(s,t),ring=lambda *a,**kw:ring(s,*a,**kw),crack=lambda p,**kw:crack(s,p,**kw),rooms=lambda *a,**kw:rooms(s,*a,**kw),pi=pi,math=math,u=s.u)
        if 'nodisc' not in X: s.disc(0,0,round(max(7,r*.42),1),None if ab else 0,7)
        X=X.replace('nodisc','pass'); 
        try: exec(X,N)
        except Exception as ex: print('組み立て失敗',id,ex)
        if not any(q['id']=='a' for q in s.spaces): s.space('a','中',0,0,at if at else 'LH')
        if 'B' in c:
            addboss(R,s,c['B'])
        if 'f' in c: foes(s,c['f'])
        if 't' in c: items(s,c['t'])
        if kind=='bell' and not s.bell: s.put('shrine',0,-3,0); s.setbell(0,-3,0,name)
        if nat: s.scatter(nat,5 if r<30 else 7,0,0,r*.4,r*.95,.5,1.15,clear=3)
        if not s.entry: s.k['auto_ent']=1
    return out
def autoent(s):
    m=Sim(s); Y0,f0,w0,_=m.tide[0]; Y1,f1,w1,_=m.tide[1]; L=[]
    for i in range(12):
        t=i*pi/6; q=s.r*.9; x,z=q*math.sin(t),q*math.cos(t); a,b=int(round(z+m.R)),int(round(x+m.R))
        if 0<=a<m.n and 0<=b<m.n and w0[0,a,b]: L.append((round(x,1),round(z,1)))
    s.entry=L

def readboss(f):
    D={}; c=None
    for ln in open(f):
        ln=ln.strip()
        if not ln or ln[0]=='#': continue
        if ln.startswith('boss_'):
            v=ln.split('|'); c=D[v[0]]=dict(zip('id body size verb sn sd sa phase2 window prelude'.split(),v)); c['attacks']=[]
        else: c['attacks'].append(ln.split('/'))
    return D
AIM=dict(strike=.24,sweep=.22,thrust=.22,grab=.28,shot=.25,area=.26,ring=.24,bite=.23,call=.30); ACT=dict(strike=.17,sweep=.18,thrust=.14,grab=.20,shot=.12,area=.24,ring=.26,bite=.15,call=.12)
def bossjson(rid,natives):
    D=readboss(HERE+f'/boss_{rid}.txt'); out=[]
    for b in BOSS[rid]:
        d=D[b['id']]; A=[]
        for i,(n,t,w,g,tell,ans,*q) in enumerate(d['attacks']):
            w=float(w); g=int(g); A.append(dict(name=n,type=t,wind=w,aim=AIM[t],act=ACT[t],rec=round(max(1.45,1.2+w*.35,2.1+(g-36)*.03 if g>=36 else 0),2),dmg=g,tell=tell,answer=ans)); (q and A[-1].__setitem__('rec',float(q[0])))
        rw=b['reward'].split('%'); o=dict(id=b['id'],name=b['name'],site=b['site'],unique=True,body=d['body'],size=float(d['size']),look=b['body'],silhouette=b['silhouette'],asks=b['asks'],signature=dict(name=d['sn'],verb=d['verb'],desc=d['sd'],answer=d['sa']),attacks=A,phase2=d['phase2'],arena=b['arena']['note'],arena_size=[b['arena']['w'],b['arena']['l']],tide=b['tide'],window=d['window'],prelude=d['prelude'],story=b['story'],drops=[rw[0].strip()])
        if len(rw)>1: o['arm']=rw[1].strip(); o['drops']=[ARM[o['arm']]['name']]
        out.append(o)
    return dict(region=rid,note='地方班が書いた主の設計。すべて紙の上。数値は人の試遊で直す前提の初期値',bosses=out,native_foes=natives)
