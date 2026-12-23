#!/usr/bin/env python3
"""画と同じ数え方（utsusu.py で写して数える）。便3の本編の画20枚・敵51体と突き合わせて決めた線を使う。
  python tools/fill/kotae.py <焼いた根> [地方…] [--n 120] [--seed 21] [--sekkei 設計の根]     便の後の答え合わせ
  python tools/fill/kotae.py <焼いた根> --ten 点.json     決まった点の答え合わせ（審査の係が回す。座標は出さない）。--sekkei を付けると、埋め草（*_ume.json）の部品・整地・敵・灯を、焼く前の設計に差し替えて数える
読める敵：遊ぶ画（844×390）で70画素以上。空を背にするか、灯・旗が6m以内なら38画素から。黒砂の暗い地面では160画素から（灯があれば70）。座る・眠る・掘る者は背を低くして写す。
読める形：高さ4m以上の部品が、画の高さの8%以上・600画素以上で写り、上の端が空か150m先に抜ける。
組：読める形から14m以内に、読める敵が2体以上、同じ画の中に居る。"""
import sys,os,json,math,collections; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.dirname(HERE)]; import numpy as np, utsusu
from scipy.spatial import cKDTree
LOW=dict(sit=.62,sleep=.28,dig=.8,loot=.6,net=.62,cairn=.7,watch=1.,chop=.95); LITP={'banner','banner_c','torch','campfire','firepan','lantern_post','lantern_post_b','lantern_string','signal_fire','wind_mark','wind_mark_b','wind_mark_c'}
def prep(R,sekkei=None):
    """敵の背（仕事の姿勢）と、灯・旗の場所。sekkei に設計の根を渡すと、敵と灯だけを、焼く前の設計（*_ume.json と手置き）から取る"""
    import glob
    F=[];G=[];KN=[]; Y={q['id']:q['y'] for q in R.I['sites']}
    S=R.I['sites'] if sekkei is None else [q for f in sorted(glob.glob(sekkei+'/design/regions/*.json')) for q in (lambda J:J.get('sites',[]) if isinstance(J,dict) else [])(json.load(open(f)))]
    for q in S:
        y0=(None if q.get('kind')=='fill' else Y.get(q['id'])) if sekkei is not None else q['y']
        for e in q['foes'] if isinstance(q.get('foes'),list) else []:
            if e['k'].startswith('boss') and e['k'] not in utsusu.KAWARI or e.get('room'): continue      # 代わりの体で立つ主は、野に居て見える
            if y0 is None: y0=R.H(q['x'],q['z'])
            KN.append((e.get('kaname'),q['id']) if e.get('kaname') in('hata','akari') else None); j=e.get('job'); j=j.get('k') if isinstance(j,dict) else j; h=(utsusu.TALL.get(e['k']) or utsusu.KAWARI.get(e['k'],1.78))*LOW.get(j,1.); F.append((q['x']+e.get('x',0),y0+e['y'] if e.get('y') is not None else None,q['z']+e.get('z',0),h,e['k'],q['id']))
        G+=[(q['x']+l['x'],q['z']+l['z']) for l in q.get('life') or [] if l.get('k') in('flag',) and 'x' in l]
        if sekkei is not None: G+=[(q['x']+b['x'],q['z']+b['z']) for b in q.get('build') or [] if b['m'] in LITP]
    R.kn_=KN; R.F=F; R.kF=cKDTree(np.array([(a[0],a[2]) for a in F])); i=np.nonzero(np.isin(R.k,[k for k,n in enumerate(R.kn) if n in LITP]))[0]; G+=[tuple(p) for p in R.C[i][:,[0,2]]]; R.kG=cKDTree(np.array(G)); R.lit=np.array([bool(q) for q in R.kG.query_ball_point(np.array([(a[0],a[2]) for a in F]),6)])
def look(R,x,z,yaw,dark):
    g=R.view(x,z,yaw,.05,w=422,h=195); fo=[]
    for f in g['foes']:
        px=f['px']*4; lit=R.lit[f['i']]; need=(70 if lit else 160) if dark else (38 if lit or f['空']>.4 else 70)
        if px>=need: fo.append(f)
    ID=g['ID']; h,w=ID.shape; u,c=np.unique(ID[(ID>=0)&(ID<g['base'])],return_counts=True); fm=[]
    for j,n in zip(u,c):
        if n*4<600 or R.hh[j]<4 or R.rr[j]>30: continue
        d=math.hypot(R.C[j,0]-x,R.C[j,2]-z)
        if not 8<d<75: continue
        m=ID==j; ys,xs=np.nonzero(m)
        if (ys.max()-ys.min())<.08*h: continue
        top=ys.min(); xt=xs[ys<=top+2]; up=ID[max(0,top-2),xt]; zz=g['Z'][max(0,top-2),xt]
        if top>2 and not ((up==-1)|((zz>0)&(zz<1/150.))).mean()>.4: continue
        fm.append((int(j),d))
    ku=None
    for j,d in fm:
        near=[f for f in fo if math.hypot(R.F[f['i']][0]-R.C[j,0],R.F[f['i']][2]-R.C[j,2])<14+R.rr[j]*.5]
        if len(near)>=2 and (ku is None or len(near)>ku[2]): ku=(R.kn[R.k[j]],round(d),len(near))
    return g,fo,fm,ku
def shirushi(R,x,z,g):
    """旗持ち・灯持ち（敵の行の kaname）の印が、画で読めるか。本編の画（60・40・20m）で見た線：灯は玉（高さ3.2m）が隠れなければ70mまで。旗は布（1.0×1.9m）が70画素以上で、42mまで。空を背にすれば60mまで（空の方は、まだ画で見ていない）"""
    o=[]; e=g['e']; ID=g['ID']; h,w=ID.shape; TX=utsusu.TY*w/h; Rm=g['Rm']
    for i in R.kF.query_ball_point((x,z),70):
        if not R.kn_[i]: continue
        a=R.F[i]; y=a[1] if a[1] is not None else R.H(a[0],a[2]); d=math.hypot(a[0]-x,a[2]-z); k=R.kn_[i][0]; q=Rm@(np.array([a[0],y+(3.2 if k=='akari' else 3.45),a[2]])-e)
        if q[2]<1: continue
        u,v=(q[0]/(q[2]*TX)*.5+.5)*w,(.5-q[1]/(q[2]*utsusu.TY)*.5)*h; rw,rh=(.35,.35) if k=='akari' else (.5,.95); hw,hh=max(.5,rw/(q[2]*TX)*w*.5),max(.5,rh/(q[2]*utsusu.TY)*h*.5); i0,i1,j0,j1=int(round(u-hw)),int(round(u+hw)),int(round(v-hh)),int(round(v+hh))
        if i0<0 or j0<0 or i1>w or j1>h: continue
        i1,j1=max(i1,i0+1),max(j1,j0+1); b=g['Z'][j0:j1,i0:i1]<1/q[2]; s=(ID[j0:j1,i0:i1]==-1)
        if b.size==0 or b.mean()<.5: continue
        if k=='akari' or b.sum()*4>=70 and d<=(60 if s.mean()>.5 else 42): o.append((k,round(d),len(R.kF.query_ball_point((a[0],a[2]),14))-1))
    return o
def points(regs,n,seed):
    import mieru,fill; W=fill.World(fill.ROOT+'/game',False); return {r:mieru.points(W,r,n,seed) for r in regs}
def run(root,regs,n,seed,sekkei=None):
    P=points(regs,n,seed); R=utsusu.Sekai(root,sekkei); prep(R,sekkei); out={}
    for r in regs:
        X,Z=P[r]; rng=np.random.default_rng(seed); A=[]
        for x,z in zip(X,Z):
            y0=rng.uniform(0,math.pi/2); v=[look(R,x,z,y0+k*math.pi/2,r=='kuro') for k in range(4)]; sh=[shirushi(R,x,z,q[0]) for q in v]; A.append((sum(bool(q[1]) for q in v),sum(bool(q[2]) for q in v),sum(bool(q[3]) for q in v),max((len(q[2]) for q in v),default=0),sum(any(f['d']<30 for f in q[1]) for q in v),sum(bool(m) for m in sh),sum(bool(q[2]) and any(t[2]>=1 for t in m) or bool(q[3]) for q,m in zip(v,sh))))
        A=np.array(A); h=len(A)//2; p=lambda m:f'{m.mean()*100:.0f}%（道{m[:h].mean()*100:.0f} 野{m[h:].mean()*100:.0f}）'; out[r]=[float((A[:,2]>0).mean()),float((A[:,0]>0).mean()),float((A[:,1]>0).mean())]
        print(f'{r:5s} 組が読める点 {p(A[:,2]>0)}　敵が一体でも読める点 {p(A[:,0]>0)}　4方向のうち敵が読める向き {A[:,0].mean():.1f}　大きな形が読める点 {p(A[:,1]>0)}　30m以内に読める敵が居る点 {p(A[:,4]>0)}　旗・灯の印が読める点 {p(A[:,5]>0)}　組（形と印の組も入れて）が読める点 {p(A[:,6]>0)}　何も読めない点 {((A[:,0]==0)&(A[:,1]==0)).mean()*100:.0f}%　一画面に形4つ以上 {(A[:,3]>=4).mean()*100:.0f}%',flush=True)
    return out
def ten(root,f,dark=()):
    """決まった点の答え合わせ。座標は出さず、点の名前と、読めるはずの物だけを出す（審査の点を班に見せないため）。f は [{id,w:[x,z],a,pitch}]"""
    R=utsusu.Sekai(root); prep(R)
    for q in json.load(open(f)):
        x,z=q['w']; dk='kuro' in q['id']; g,fo,fm,ku=look(R,x,z,q['a'],dk); print(q['id'],'　読める敵',len(fo),[(e['k'],'画の左右 %d%%'%(e['u']/422*100),'%d画素'%(e['px']*4)) for e in fo],'　読める形',sorted({R.kn[R.k[j]] for j,_ in fm}),'　組',(ku[0],ku[2]) if ku else 'なし',flush=True)
        if '--zenbu' in sys.argv: print('      線に届かない物も全部：',[(e['k'],'%.0fm'%e['d'],'左右 %d%%'%(e['u']/422*100),'高さ %.1f%%'%e['高'],'%d画素'%(e['px']*4),'見える割合 %.2f'%e['見える']) for e in g['foes']])
if __name__=='__main__':
    a=sys.argv[1:]; g=lambda k,d:next((b for q,b in zip(a,a[1:]) if q==k),d)
    if '--ten' in a: ten(a[0],g('--ten','')); sys.exit()
    regs=[r for r in a if r in('shio','ashi','oto','kuro','sake','shimo')] or ['shio','ashi','oto','kuro','sake','shimo']; run(a[0],regs,int(g('--n',120)),int(g('--seed',21)),g('--sekkei',None))
