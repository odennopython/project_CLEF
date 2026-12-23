import json,math,sys,random,time
import numpy as np
import terrain as T,lib
from lib import *
import legacy,dungeons,fields,micro,micro2,big2,bosses
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree
OUT=T.ROOT+'/design/regions/shio.json'
fields.make();dungeons.make();big2.make();bosses.make();legacy.make();MAIN=list(Site.all)
reg=dict(id='shio',name='白塩の原',thesis='塩は引けば固まり、満ちれば溶ける。歩いて渡るか、船と畔を渡るかを、鐘のたびに遊び手が決める原',
 rules=['塩の栓は満ちると溶け、引くと固まり直す','引き潮で座っていた平底船が、満ち潮で橋になる','太陽が動かないので影の先が場所を指す'],paths=fields.PATHS,sites=[s.d for s in MAIN])
h,path,prof=T.apply(reg)
W0=np.load('base_world.npz');regw=W0['reg'].argmax(-1)
gz,gx=np.gradient(h,2);sl=np.hypot(gx,gz);flat=maximum_filter(sl,7)<.62
roadd=T.distance_transform_edt(path<.3)*2
def extent(s):
    """部品と整地の広がり（中心からの最大距離）"""
    a=max([6]+[math.hypot(o['x'],o['z'])+max(DIM[o['m']][0],DIM[o['m']][2])*o.get('s',1)*.42 for o in s.d['build'] if o['m'] in DIM])
    b=max([0]+[math.hypot(q['x'],q['z'])+(math.hypot(*q['rect']) if 'rect' in q else q['r'])+min(q.get('e',8),5) for q in s.d['ground']])
    return max(a,b)
ISL=(-1150,1960)
wk=(regw==0)&(h>-.55-.6)&(sl<1.0);wk=wk[::4,::4];zz,xx=np.nonzero(wk);WP=np.c_[xx*8-2560.,zz*8-2560.];onisl=np.hypot(WP[:,0]-ISL[0],WP[:,1]-ISL[1])<262
cand=(regw==0)&flat&(h>-.5)&(h<16)&(roadd>14);cand=cand[::4,::4];cz,cx=np.nonzero(cand);C=np.c_[cx*8-2560.,cz*8-2560.];C=C[np.hypot(C[:,0]-ISL[0],C[:,1]-ISL[1])>268];CH=T.raw(h,C[:,0],C[:,1]);CR=roadd[np.round((C[:,1]+2560)/2).astype(int),np.round((C[:,0]+2560)/2).astype(int)]
FX=[]
for s in MAIN:s.E=extent(s);FX.append((s.d['x'],s.d['z'],s.E))
def mk(m,x,z,ty=None):
    s=Site('shio_m_'+m['id'],m['nm'],m['kind'],x,z,12,m['hook'],m['idea'],m['story'],m.get('lp',['LP-12','LP-21']),m.get('ap',['AP-35']),low=m.get('low') or None,high=m.get('high') or None,est=.7,size='small')
    if ty=='F':s.pad(0,0,.6,r=8,e=8)
    if ty=='D':y=float(T.raw(h,x,z));s.pad(0,0,round(max(3.6,y),1),r=9,e=9)
    if 'frame' in m:m['fn'](s,*[(q[0]-x,q[1]-z) for q in m['frame']])
    else:m['fn'](s)
    s.E=extent(s);return s
def near(x,z,kind,E):
    d=np.hypot(C[:,0]-x,C[:,1]-z)+np.where((CH<2.4) if kind in('flat','F') else (CH>=2.5),0,1e6)+np.where(CR>min(E,24)+3,0,1e5)
    for p in FX:d=d+np.where(np.hypot(C[:,0]-p[0],C[:,1]-p[1])<p[2]+E+2,1e5,0)
    i=int(np.argmin(d));return (float(C[i,0]),float(C[i,1])) if d[i]<9e4 else None
def trial(m,ty=None): # 広がりを測るために原点で一度組む
    n=len(Site.all);s=mk(m,0,1400,ty);del Site.all[n:];return s.E
LOST=[]
for m in sorted(micro.M,key=lambda m:('fix','line','flat','dry').index(m['at'][0])):
    k=m['at'];E=trial(m)
    if k[0]=='fix':x,z=k[1:]
    else:
        q=near(k[2][0]+(k[1][0]-k[2][0])*k[3],k[2][1]+(k[1][1]-k[2][1])*k[3],k[4],E) if k[0]=='line' else near(k[1],k[2],k[0],E)
        if q is None:LOST.append(m['id']);continue
        x,z=q
    x,z=int(x)//2*2,int(z)//2*2;s=mk(m,x,z);FX.append((x,z,s.E))
# ---- 残りは、空いている所を最も埋める場所へ
D2=sorted([(trial(m,m['ty']),i) for i,m in enumerate(micro2.M2)],reverse=True)
tgt=WP[~onisl]
for ty in('D','F'):
    for E,i in [q for q in D2 if micro2.M2[q[1]]['ty']==ty]:
        P=np.array([(p[0],p[1]) for p in FX]);d=cKDTree(P).query(tgt)[0]
        ok=(CR>min(E,24)+3)&((CH<2.4) if ty=='F' else (CH>=2.5));dd,ii=cKDTree(P).query(C,k=min(14,len(P)));Er=np.array([p[2] for p in FX]);ok&=(dd>=Er[ii]+E+2).all(1)
        if not ok.any():
            if ty=='D':ok=(CR>min(E,24)+3)&(dd>=Er[ii]+E+2).all(1)
        if not ok.any():LOST.append(micro2.M2[i]['id']);continue
        K=np.nonzero(ok)[0]
        # 半径 130m の中で、いま遠い歩ける点をどれだけ近づけるか
        tr=cKDTree(tgt);best=None;pre=K[np.argsort(-dd[K,0])[:260]]
        for c in pre:
            q=tr.query_ball_point(C[c],150);u=np.hypot(tgt[q,0]-C[c,0],tgt[q,1]-C[c,1]);g=np.maximum(np.minimum(d[q],230)**2-u**2,0).sum()
            if best is None or g>best[0]:best=(g,c)
        x,z=(int(v)//2*2 for v in C[best[1]]);s=mk(micro2.M2[i],x,z,ty);FX.append((x,z,s.E))
reg['sites']=[s.d for s in Site.all];h,path,prof=T.apply(reg)
def dens():
    P=np.array([(s.d['x'],s.d['z']) for s in Site.all]);a=len(tgt)*64/1e6;d=cKDTree(P).query(tgt)[0];F=sum(1 for s in Site.all for f in s.d['foes'] if not f['k'].startswith('boss'));kinds={f['k'] for s in Site.all for f in s.d['foes'] if not f['k'].startswith('boss')};B={f['k'] for s in Site.all for f in s.d['foes'] if f['k'].startswith('boss')}
    print(f'歩ける {a:.2f}km2（島を除く） 拠点 {len(P)}＝{len(P)/a:.1f}/km2 最寄り 中央{np.median(d):.0f} 95%{np.percentile(d,95):.0f} 最大{d.max():.0f}｜敵 {F}＝{F/a:.0f}/km2 {len(kinds)}種 主 {len(B)} 強敵 {sum(1 for s in Site.all for f in s.d["foes"] if f.get("named"))} 鐘 {sum(1 for s in Site.all if "bell" in s.d)} 部品 {sum(len(s.d["build"]) for s in Site.all)}')
    return tgt[np.argsort(-d)[:6]].tolist()
def beats():
    B={}
    for f in('beats1.txt','beats2.txt','beats3.txt','beats4.txt'):
        for l in open(f):
            l=l.strip()
            if l and l[0]!='#':i,t,q=l.split(';');B.setdefault(i,[]).append((t,q.split('|')))
    return B
DIRN=['東','南東','南','南西','西','北西','北','北東']
def approach(s):
    """いちばん近い道の向きと距離"""
    j,i=np.nonzero((path>.3));x=i*2-2560.;z=j*2-2560.;q=np.hypot(x-s['x'],z-s['z']);k=int(np.argmin(np.abs(q-max(60,q.min()))));return x[k],z[k],float(q[k])
def putbeats(r):
    B=beats()
    for s in r['sites']:
        i=s['id'][5:].replace('m_','',1) if s['id'].startswith('shio_m_') else s['id'][5:]
        ax,az,D=approach(s);a=math.atan2(az-s['z'],ax-s['x']);E0=max(12,s['r']);far=max(D,E0+30);O=[]
        for t,(see,hear,feel,dec) in B[i]:
            if t=='頂':O.append(dict(at='山場',see=see,hear=hear,feel=feel,decide=dec));continue
            k=int(t);d=max(E0*.6,far-k*4.25);O.append(dict(sec=k,at=f"{DIRN[round(a/(math.pi/4))%8]}の道側から {round(d)}m",see=see,hear=hear,feel=feel,decide=dec))
        s['beats']=O
def final(reg):
    """絶対の高さを、拠点中心の地面からの差へ"""
    r=json.loads(json.dumps(reg,ensure_ascii=False))
    for s in r['sites']:
        c=float(T.raw(h,s['x'],s['z']));s['ground_y']=round(c,2)
        for o in s['build']+s['items']:
            if '_y' in o:o['y']=round(o.pop('_y')-c,2)
        if 'spaces' in s:
            for q in s['spaces']:q['y']=round(q['y']-c,2)
        s['r']=round(max(s['r'],max([0]+[math.hypot(o['x'],o['z'])+2 for k in('gates','foes','items') for o in s[k]])),0)
    putbeats(r);return r
def absY():pass
if __name__=='__main__':
    import collections;CN=collections.Counter(f['k'] for s in Site.all for f in s.d['foes']);print(dict(CN.most_common()));print('置けなかった',LOST);print('遠い所',dens())
    for i,a in enumerate(Site.all):
        for b in Site.all[i+1:]:
            q=math.hypot(a.d['x']-b.d['x'],a.d['z']-b.d['z']);o=a.E+b.E-q
            if o>4 and {a.d['id'],b.d['id']}!={'shio_lighthouse','shio_bell_keeper'}:print('重なり %.0f'%o,a.d['id'],b.d['id'],'間',round(q))
    np.save('h.npy',h);np.save('path.npy',path.astype(np.float32))
    from view import draw
    draw(h,path,-1500,1960,680,2140,'region.png',1.0,[(s.d['x'],s.d['z'],s.d['id'][5:].replace('m_',''),s.E) for s in Site.all])
    import bossdata;bossdata.export(T.ROOT+'/design/bosses/shio.json',[s.d for s in Site.all])
    json.dump(final(reg),open(OUT,'w'),ensure_ascii=False,indent=1)
