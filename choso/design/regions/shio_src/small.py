"""小・中の拠点を全部、四方の縁から歩いて調べる：敵と品が立てる所に在るか、入ったら出られるか、潮で消えるか"""
import build as Bd,sim,sys,math
from lib import Site
import numpy as np
Bd.absY();h=Bd.h;T=Bd.T
def groups(F):
    G=[];
    for f in F:
        c=[g for g in G if any(math.hypot(f['x']-q['x'],f['z']-q['z'])<=7 for q in g)];n=[f]+[q for g in c for q in g];G=[g for g in G if g not in c]+[n]
    return G
PT=dict(saltstatue=1.5,saltcrab=2,netter=1.5,rakeman=1.5,funamushi=.5,flatray=1.5,ribwalker=3,bonegull=.5,bearer=3,potocto=1,sledger=2.5,ringer=2,brinefly=1,axe=1,spear=1.5,archer=2,diver=1.5,hound=1,elite=4,giant=5,backpullers=3,salteater=3,saltworm=1.5,panfrog=1,slug=.5,saltlick=.3,vane=1.5,pillarmonk=2,widow=1.5,lamphermit=2,crabhelm=.5,dryman=1.5)
if __name__=='__main__':
    only=sys.argv[1:];bad=0
    for s in Site.all:
        d=s.d;id=d['id'][5:]
        if only and id not in only and not(only==['m'] and id[:2]=='m_'):continue
        if d['kind'] in('legacy','dungeon'):continue
        ox,oz=d['x'],d['z'];E=max([14]+[max(abs(o['x']),abs(o['z'])) for k in('build','foes','items') for o in d[k]])+9
        S=sim.Sim(h,[q for q in Site.all if q is s],(ox-E,ox+E,oz-E,oz+E));P=[];n=int(2*E/3)
        for i in range(n+1):
            v=-E+1+i*(2*E-2)/n;P+=[(ox+v,oz-E+1),(ox+v,oz+E-1),(ox-E+1,oz+v),(ox+E-1,oz+v)]
        msg=[];R={}
        for tag,tide in(('low',sim.LOW),('high',sim.HIGH)):
            S.build(tide,set());o=S.walk(P,trap=True);R[tag]=(o,S.dist)
            if len(S.stuck)>6:
                a=np.array(S.stuck);msg.append(f'{tag} 出られない {len(a)}格子 中心({a[:,0].mean()-ox:.0f},{a[:,1].mean()-oz:.0f}) y{a[:,2].mean():.1f}')
            for f in d['foes']:
                if f.get('tide',tag)!=tag:continue
                y=float(T.raw(h,ox+f['x'],oz+f['z']));k=round((oz+f['z']-S.z0)/.5)*S.nx+round((ox+f['x']-S.x0)/.5)
                if any(y<=t-.05 and y+1.7>=b for t,b in S.bl.get(k,())) :msg.append(f"{tag} {f['k']} が部品の中 ({f['x']},{f['z']})")
                if tide-y>.7 and f['k'] not in('diver','potocto','bonegull','slug','crabhelm','vane') and tag=='high':msg.append(f"{tag} {f['k']} 水深{tide-y:.1f}")
                if S.at(ox+f['x'],oz+f['z'],rad=1.) is None and tag=='low':msg.append(f"{tag} {f['k']} へ歩けない")
        it=[]
        for i in d['items']:
            r=[]
            for tag in R:
                S.out,S.dist=R[tag]
                if S.at(ox+i['x'],oz+i['z'],i.get('_y'),1.6) is not None:r.append(tag)
            it.append((i['id'].split('_')[-1],r))
            if not r:msg.append('品 届かない '+i['id'])
        for t in('low','high'):
            for g in groups([f for f in d['foes'] if f.get('tide',t)==t]):
                p=sum(PT.get(f['k'],0) for f in g)
                if len(g)>4 or p>5:msg.append(f'{t} 群れ {len(g)}体 {p}点')
        g=float(T.raw(h,ox,oz));bad+=bool(msg)
        if msg or only:print(id,'地面%.1f'%g,it,'｜',' ／ '.join(msg))
        if only:
            S.build(sim.LOW,set());S.out,S.dist=R['low'];S.draw(f's_{id}.png',[(R['low'][0],(.2,.9,.3))],max(6,min(12,700/(2*E))))
    print('指摘のある拠点',bad)
