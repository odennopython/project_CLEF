"""大きい拠点を一つずつ歩く。python big.py 拠点… （引数なしで全部）"""
import build as Bd,sim,sys,time,math
from lib import Site
Bd.absY();h=Bd.h;ID={s.d['id'][5:]:s for s in Site.all}
CFG={'toll':((-46,-3),(-64,62,-54,54)),'whale':((-14,-56),(-52,88,-74,92)),'pit':((-26,-62),(-72,76,-70,150)),'saltworks':((-20,54),(-58,62,-160,66)),'pans':((10,54),(-46,84,-46,62)),'stair':((-32,0),(-46,24,-24,34)),
 'viaduct':((-80,2),(-96,100,-50,56)),'hulks':((-54,-20),(-66,66,-66,66)),'moat':((-4,-60),(-70,70,-78,70)),'halls':((-50,-30),(-66,66,-66,58)),'maze':((-52,0),(-66,82,-44,44)),'beacon':((-98,14),(-116,140,-60,60)),'lighthouse':((-94,-124),(-200,140,-170,190))}
STK={}
import numpy as np
from scipy.ndimage import label
def clusters(S,L,ox,oz):
    if not L:return []
    g=np.zeros((S.nz,S.nx),bool)
    for x,z,y in L:g[round((z-S.z0)/S.c),round((x-S.x0)/S.c)]=1
    l,n=label(g,np.ones((3,3)));r=[]
    for q in range(1,n+1):
        a,b=np.nonzero(l==q)
        if len(a)>=5:r.append((len(a),round(S.x0+b.mean()*S.c-ox),round(S.z0+a.mean()*S.c-oz),(round(S.x0+b.min()*S.c-ox),round(S.x0+b.max()*S.c-ox),round(S.z0+a.min()*S.c-oz),round(S.z0+a.max()*S.c-oz))))
    return sorted(r,reverse=True)[:9]
def run(k,draw=True):
    s=ID[k];ox,oz=s.d['x'],s.d['z'];(ex,ez),b=CFG[k];near=[q for q in Site.all if q is s or (abs(q.d['x']-ox)<b[1]-10 and abs(q.d['z']-oz)<b[3]-10 and q.d['id'] in('shio_bell_keeper',))]
    S=sim.Sim(h,near,(ox+b[0],ox+b[1],oz+b[2],oz+b[3]));al={g['id'] for q in near for g in q.d['gates'] if g['open']!='tide:high'};c=float(Bd.T.raw(h,ox,oz));res={};out=[]
    HB={'hulks','halls','viaduct'}
    for tag,tide in(('low',sim.LOW),('high',sim.HIGH)):
        ST=[(ox+ex,oz+ez)]+([(ox+s.d['bell']['x']+1.5,oz+s.d['bell']['z']+1.5)] if tag=='high' and k in HB else [])
        for op in(0,1):
            S.build(tide,al if op else set());o=S.walk(ST,trap=bool(op));STK[tag]=S.stuck if op else STK.get(tag);res[tag,op]=(dict(S.out),dict(S.dist))
            if not op and draw:S.draw(f'{k}_{tag}.png',[(o,(.2,.9,.3) if tag=='low' else (.9,.3,.9))],max(3.4,min(7,900/(b[1]-b[0]))))
            if not op:
                for f in s.d['foes']:
                    if f.get('tide',tag)==tag:
                        v=S.at(ox+f['x'],oz+f['z'],rad=.5)
                        if v is None:
                            S2=S.out;out.append((tag,'敵',f['k'],f['x'],f['z']))
    def at(key,x,z,y=None,rad=1.5): S.out,S.dist=res[key];return S.at(ox+x,oz+z,y,rad)
    print('==',k,s.d['name'],'部品',len(s.d['build']),'地面',round(c,2))
    for q in s.d.get('spaces',[]):
        v={kk:at(kk,q['x'],q['z'],q['y'],2.) for kk in res};want=q['tide'];v={a:(1 if b==0 else b) for a,b in v.items()};lo=v['low',0] or v['low',1];hi=v['high',0] or v['high',1]
        ok=dict(both=bool(lo and hi),low=bool(lo and not hi),high=bool(hi and not lo),after=not v['low',0] and not v['high',0] and bool(lo))[want]
        print('  ','○' if ok else '×',q['name'],want,'引閉/引開/満閉/満開',[None if x is None else round(x) for x in(v['low',0],v['low',1],v['high',0],v['high',1])])
    for f in s.d['foes']:
        ks=[(t,1) for t in('low','high') if f.get('tide',t)==t]
        if not any(at(kk,f['x'],f['z'],None,1.) is not None for kk in ks):print('   × 敵に届かない',f['k'],f['x'],f['z'])
    for tg in STK:
        c_=clusters(S,STK[tg],ox,oz)
        if c_:print('   × 出られない',tg,c_)
    for i in s.d['items']:
        r=[t for t in('low','high') if at((t,1),i['x'],i['z'],i.get('_y'),2.2) is not None];
        print('   品',i['id'][len(s.d['id'])+1:],i['kind'],r or '×届かない')
    return S,res
if __name__=='__main__':
    for k in(sys.argv[1:] or CFG):t=time.time();run(k);print('   %.0fs'%(time.time()-t),flush=True)
