#!/usr/bin/env python3
"""行ってする事：でたらめな点に立ち、30m 以内に「もう在る事」を数え、立ったまま見回して見えるかを、遊ぶカメラの画（utsusu.py）で確かめる。
  python tools/fill/surukoto.py <焼いた根> [地方…] [--n 20] [--seed 77] [--json 出力] [--sekkei design/regions の道]     --sekkei は、品・仕掛け・煙だけを焼く前の設計から取る
事の種類：
  拾う（品・武器・護符・杯・鍵）　読む（書き置き）　動かす（レバー・栓・台・秤・大砲・綱・釣瓶など、手や足で動く仕掛け）　鳴らす（鈴）　罠（敵も掛かる物：吹き出し・網・泥）
  壊す（薄い壁・導火線）　鐘（潮を動かす）　飛ぶ（昇れる煙・風の柱）　泳ぐ（引き潮でも深さ1.15m 以上）　登る（高さ4m 以上の、手の掛かる形か崖。登った先に品・敵・煙がある時は「登って着く」）
見える＝4方向（これで一周）の画のどれかで、地面にも物にも隠れず、在る所が写る。品は光（足もとから0.6m）、仕掛けは高さ0.4〜1.6m の点の半分以上、煙は高さ1〜15m の八つの点のうち二つ以上（近くでは上が画の外へ出るため）、形は600画素以上（844×390 の画で）、水は水面が200画素以上。
数えない事：敵（別の表）、霧・草で隠れる分（写していないので、見え過ぎに出る）"""
import sys,os,json,math,collections; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[HERE,os.path.dirname(HERE)]; import numpy as np, utsusu
from scipy.spatial import cKDTree
UGOKU={'pour','drop','act','sluice','lift','plate','turn','ferry','scale','cannon','rope','zip','spin','tilt','sink','ride','oneway','fogdam','bolt','float','floatship'}; WANA={'vent','snare','mire','gust','fire','jaw','gas','swarm','breath','beam'}; KOWASU={'skin','fuse'}; KINDS=['拾う','読む','動かす','鳴らす','罠','壊す','鐘','飛ぶ','泳ぐ','登る','登って着く']
def mono(R,sek=None):
    I=R.I; L=[]; Q={}
    if sek:
        import glob; Q={q['id']:q for f in glob.glob(sek+'/*.json') for q in (lambda j:j.get('sites',[]) if isinstance(j,dict) else [])(json.load(open(f)))}
    for s in I['sites']:
        if s['id'] in Q: s=dict(s,**{k:Q[s['id']].get(k) for k in('items','mech','wind','life')})
        y0=s['y']; H=lambda q:(y0+q['y'] if q.get('y') is not None and not q.get('abs') else None)
        for q in s.get('items') or []: L.append(('読む' if q.get('kind')=='lore' else '拾う',s['x']+q['x'],H(q),s['z']+q['z'],q.get('name') or q.get('kind'),s['id']))
        for q in s.get('mech') or []:
            if not isinstance(q,dict): continue
            t=q.get('type'); k='動かす' if t in UGOKU else '罠' if t in WANA else '壊す' if t in KOWASU else '鳴らす' if t=='chime' else None
            if k: a=q.get('lever'); L.append((k,s['x']+(a[0] if a else q.get('x',0)),None,s['z']+(a[1] if a else q.get('z',0)),t,s['id']))
        for q in s.get('wind') or []: L.append(('飛ぶ',s['x']+q['x'],None,s['z']+q['z'],'風の柱',s['id']))
        for q in s.get('life') or []:
            if q.get('k')=='smoke' and 'x' in q: L.append(('飛ぶ',s['x']+q['x'],None,s['z']+q['z'],'煙',s['id']))
    for b in I['bells']: L.append(('鐘',b['x'],b['y'],b['z'],'鐘',b.get('site','')))
    return L
def hakaru(R,L,kL,X,Z,low):
    pt=R.H; out=[]; TYH=utsusu.TY; fo=np.array([(a[0],a[2]) for a in R.F]) if len(R.F) else np.zeros((0,2)); kF=cKDTree(fo)
    for x,z in zip(X,Z):
        y=pt(x,z); V=[R.view(x,z,k*math.pi/2,.05,w=422,h=195) for k in range(4)]; aru=collections.defaultdict(list)
        def mieru(P,need=.5):      # 世界の点の列のうち、どれか一枚の画で need 以上が隠れずに写るか
            P=np.asarray(P,float)
            for g in V:
                h,w=g['ID'].shape; TX=TYH*w/h; q=(P-g['e'])@np.asarray(g['Rm']).T; f=q[:,2]>.8
                if not f.any(): continue
                u=((q[:,0]/(np.maximum(q[:,2],.1)*TX)*.5+.5)*w).astype(int); v=((.5-q[:,1]/(np.maximum(q[:,2],.1)*TYH)*.5)*h).astype(int); f&=(u>=0)&(v>=0)&(u<w)&(v<h)
                if f.sum()<need*len(P): continue
                iz=np.zeros(len(P)); iz[f]=g['Z'][v[f],u[f]]; me=g['ID'][np.clip(v,0,h-1),np.clip(u,0,w-1)]>=2*10**7      # Z は 1/奥行き
                if (f&((iz<1/np.maximum(q[:,2]-.7,.2))|me)).sum()>=need*len(P): return True
            return False
        for i in kL.query_ball_point((x,z),30):
            k,a,b,c,n,s=L[i]; g=b if b is not None else pt(a,c); d=round(math.hypot(a-x,c-z),1)
            if k in('拾う','読む'): m=mieru([(a,g+.6,c)],1)
            elif k=='飛ぶ': m=mieru([(a,g+t,c) for t in(1,2,3,4.5,6,9,12,15)],.25)
            else: m=mieru([(a+u,g+t,c) for u in(-.3,.3) for t in(.4,1.,1.6)])
            aru[k].append((n,d,m,s))
        # 形と崖
        for g in V:
            ID=g['ID']; u,c=np.unique(ID[(ID>=0)&(ID<g['base'])],return_counts=True)
            for j,n in zip(u,c):
                d=math.hypot(R.C[j,0]-x,R.C[j,2]-z)
                if n*4>=600 and R.hh[j]>=4 and d-min(R.rr[j],12)<30 and R.k[j] in R.nobo:
                    aru['登る'].append((R.kn[R.k[j]],round(d,1),True,'')); T=(R.C[j,0],R.C[j,2]); ty=R.C[j,1]+R.hh[j]*.6; on=[L[i] for i in kL.query_ball_point(T,min(R.rr[j]+4,14)) if L[i][0] in('拾う','読む','飛ぶ') and (L[i][2] if L[i][2] is not None else pt(L[i][1],L[i][3]))>y+3]
                    if on: aru['登って着く'].append((on[0][4],round(d,1),mieru([(on[0][1],(on[0][2] if on[0][2] is not None else pt(on[0][1],on[0][3]))+.6,on[0][3])],1),on[0][5]))
        A=np.arange(24)*math.pi/12; t=np.arange(3,31,2.); gx=x+np.outer(np.sin(A),t); gz=z+np.outer(np.cos(A),t); hh=np.array([[pt(p,q) for p,q in zip(a,b)] for a,b in zip(gx,gz)]); dd=np.diff(hh,axis=1); cl=np.argwhere((dd[:,:-1]+dd[:,1:])>4.2)
        if len(cl): i,j=cl[0]; aru['登る'].append(('崖',float(t[j]),any(mieru([(gx[a,b+1],(hh[a,b]+hh[a,b+2])/2,gz[a,b+1])],1) for a,b in cl[:6]),''))
        dep=np.maximum(low-hh,0)>1.15
        if dep.any(): a,b=np.argwhere(dep)[0]; aru['泳ぐ'].append(('水',float(t[b]),mieru([(gx[a,b],low,gz[a,b]) for a,b in np.argwhere(dep)[:12]],.4),''))
        out.append(dict(x=float(x),z=float(z),aru={k:v for k,v in aru.items()},teki=len(kF.query_ball_point((x,z),30))))
    return out
if __name__=='__main__':
    A=sys.argv[1:]; g_=lambda k,d:next((b for a,b in zip(A,A[1:]) if a==k),d); import kotae
    root=A[0]; NA=['shio','ashi','oto','kuro','sake','shimo']; regs=[a for a in A[1:] if a in NA] or NA; n=int(g_('--n',20)); P=kotae.points(regs,n,int(g_('--seed',77))); R=utsusu.Sekai(root); L=mono(R,g_('--sekkei',None)); kL=cKDTree(np.array([(a[1],a[3]) for a in L])); low=R.I['tide']['low']; kit=R.I['kit']; R.nobo={i for i,k in enumerate(R.kn) if (kit.get(k) or {}).get('col') or (kit.get(k) or {}).get('plat')}; D={}
    print('土地　在る種類/見える種類（点の平均）　見えて二つ以上　見えて一つだけ　見えて無し　在るのに見えない種類がある点｜登る・泳ぐを除いた：在る/見える　二つ以上　一つ　無し')
    for r in regs:
        o=D[r]=hakaru(R,L,kL,*P[r],low); f=lambda q,no=():({k for k in q['aru'] if k not in no},{k for k,v in q['aru'].items() if k not in no and any(t[2] for t in v)}); a=[f(q) for q in o]; b=[f(q,('登る','泳ぐ','登って着く')) for q in o]; m=lambda L_,c:sum(c(len(v)) for _,v in L_)
        print('%-5s %4.1f / %4.1f %8d %8d %8d %10d ｜ %4.1f / %4.1f %6d %5d %5d'%(r,np.mean([len(u) for u,_ in a]),np.mean([len(v) for _,v in a]),m(a,lambda t:t>=2),m(a,lambda t:t==1),m(a,lambda t:t==0),sum(bool(u-v) for u,v in a),np.mean([len(u) for u,_ in b]),np.mean([len(v) for _,v in b]),m(b,lambda t:t>=2),m(b,lambda t:t==1),m(b,lambda t:t==0)),flush=True)
    print('種類ごと：在る点 → 見える点（全部の点 %d）'%sum(map(len,D.values())))
    for k in KINDS: print('  %-6s'%k,' '.join('%s %d→%d'%(r,sum(k in q['aru'] for q in D[r]),sum(any(t[2] for t in q['aru'].get(k,[])) for q in D[r])) for r in regs))
    if g_('--json',None): json.dump(D,open(g_('--json',None),'w'),ensure_ascii=False)
