import json,math,numpy as np
from scipy.spatial import cKDTree
KIT=json.load(open('/home/user/project_CLEF/choso/design/kit.json'))['modules']
R0=dict(wall=3.05,wallb=3.05,gate=7,archb=6,arch=6,house=3.8,tower=5,pier=.9,stub=.9,rock1=1.3,rock2=1.8,rock3=.8,shrine=1.3,grave=.5,hulk=5,wreck=8,tree=1,cliff=9,stack=5,bell=.9)
def rad(b):
    m=b['m']; s=b.get('s',1)
    if m in('bones','campfire','banner','torch','sword','spear','axe'): return .3
    if m in('mangrove','willow','pine_dead'): return 1.3*s
    if m in KIT:
        c=KIT[m]['col']; return s*max([math.hypot(abs(q.get('x',0))+q.get('w',q.get('r',0)),abs(q.get('z',0))+q.get('l',q.get('r',0))) for q in c] or [.3])
    return s*R0.get(m,1.5)
def fix(S,lib,h):
    prof=json.load(open('prof.json')); P=[];W=[]
    ws={p['id']:p['w'] for p in json.load(open('paths.json'))}; ws.update(r3=3.5,r4=4,r6=3.5)
    for k,v in prof.items():
        if not(k.startswith('ashi') or k in('r3','r4','r6')): continue
        a=np.array(v)[:,:2]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]; t=np.arange(0,d[-1],1.); q=np.c_[np.interp(t,d,a[:,0]),np.interp(t,d,a[:,1])]; P.append(q); W+= [ws[k]]*len(q)
    P=np.vstack(P); W=np.array(W); T=cKDTree(P); nmv=0
    for s in S:
        if s['kind'] in('legacy','dungeon') : continue
        for b in s['build']:
            if b['m'] in('jetty','boardwalk','bridge','gantry','archb','root_arch','whale_rib') and s['id'] in('ashi_kuchi','ashi_hone_fue','ashi_sekisho'): continue
            r=rad(b)
            for _ in range(6):
                x,z=s['x']+b['x'],s['z']+b['z']; d,i=T.query([x,z]); need=W[i]/2+r+.7
                if d>=need: break
                u=np.array([x,z])-P[i]; n=np.hypot(*u)
                if n<.2: j=min(i+1,len(P)-1); t=P[j]-P[i]; u=np.array([t[1],-t[0]]); n=np.hypot(*u) or 1
                g=need-d+.25; b['x']=round(float(b['x']+u[0]/n*g),2); b['z']=round(float(b['z']+u[1]/n*g),2); nmv+=1
    print('道から寄せた部品',nmv)
    G=lambda i:next(s for s in S if s['id']=='ashi_'+i)
    G('uki')['r']=70; m=G('miya'); o=next(q for q in m['spaces'] if q['id']=='o'); m['arena']=dict(x=o['x'],z=o['z'],w=17,l=21); m.pop('boss',None)
    G('oka')['landmark']=dict(h=12,**{'from':440})
    for k,v in dict(kyuu_shi_dai=(8,270),mihari=None).items():
        if v: G(k)['landmark']=dict(h=v[0],**{'from':v[1]})
    # 街道の根門：開口を道の中心と向きに合わせる
    q=G('sekisho'); b=min((b for b in q['build'] if b['m']=='root_arch'),key=lambda b:math.hypot(b['x'],b['z'])); d,i=T.query([q['x']+b['x'],q['z']+b['z']]); t=P[min(i+3,len(P)-1)]-P[max(i-3,0)]; b['x']=round(float(P[i][0]-q['x']),2); b['z']=round(float(P[i][1]-q['z']),2); b['a']=round(math.atan2(t[0],t[1])%(2*math.pi),3)
    q=G('seki'); n=len(q['build']); q['build']=[b for b in q['build'] if not(b['m'] in('wall','wallb','stub') and T.query([q['x']+b['x'],q['z']+b['z']])[0]<3.4)]; print('堰の道から外した壁',n-len(q['build']))
