#!/usr/bin/env python3
"""遊ぶ人の目で数える（統括の決め 2026-12-24）。道と開けた地面のでたらめな点に立ち、遊ぶカメラ（後ろ5.2m・縦54度・横長）で8方向を見る。
  python tools/fill/mieru.py [地方…] [--n 250] [--seed 21] [--json 出力]
・敵：画の高さの4%以上で見える敵が居る向き（人なら、カメラから43mまで。地形と大きな物に隠れる分は除く）
・目当て：画の高さの8%以上で、空か、ずっと遠く（150m以上先）の明るい地面に抜ける形（高さ4m以上・幅1m以上の物、煙）が見える向き
・一手：30m以内に、登る（45度以上・3m以上の崖か、立てる面のある物）・斬る・拾う・落とす（動く仕掛け）が有る向き
数の単位は「点」。目標：敵3向き以上・目当て4向き以上の点が8割、三つとも無い点が0。"""
import sys,os,json,glob,math,collections; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(HERE),HERE]
import fill; from fill import N,ROOT,NAMES
VF=math.tan(math.radians(27))*2; HF=math.atan(math.tan(math.radians(27))*852/393)   # 画の高さ＝距離×VF、横の半分の角
TALL=dict(giant=4.6,rootman=2.6,heron=2.6,backpullers=2.6,tiderider=3.,crabhelm=2.2,cliffeater=2.4,hound=1.,frostwolf=1.1,ashi_kawauso=.8,funamushi=.5,saltcrab=.7,slagcrab=.8,kani=.7,slug=.7,fogtoad=1.,panfrog=1.,leechrope=.7,cagebird=1.4,bonegull=1.,cormorant=1.,iciclebat=.8,emberbird=.8,lanternhound=1.,cindergoat=1.2,sandfin=.8,chainworm=1.2,eelbell=1.,frostflea=.5)
class See:
    def __init__(s,W=None,extra=True):
        s.W=W=W or fill.World(ROOT+'/game',False); s.F=[];s.K=[];s.T=[];s.I=[];s.Mv=[];s.B=[]
        if extra: fill.ground_all(W.h,W.path)
        for f in sorted(glob.glob(ROOT+'/design/regions/*.json')):
            for q in json.load(open(f)).get('sites',[]):
                y0=W.H(q['x'],q['z'])
                for b in q.get('foes') or []:
                    if W.real is None or b['k'] in W.real or b['k'].startswith('boss'): x,z=q['x']+b.get('x',0),q['z']+b.get('z',0); s.K.append(b['k']); s.F.append((x,y0+b['y'] if b.get('y') is not None else W.H(x,z),z,5. if b['k'].startswith('boss') else TALL.get(b['k'],1.75)))
                for b in q.get('build') or []:
                    S=W.size.get(b['m']); k=b.get('s',1)
                    if not S or max(S)*k<2: continue
                    x,z=q['x']+b.get('x',0),q['z']+b.get('z',0); y=y0+b['y'] if b.get('y') is not None else W.H(x,z)-b.get('sink',0); w,h=max(S[0],S[2])*k,S[1]*k
                    if h>=4 and w>=1: s.T.append((x,y,z,h,w))
                    if h>1.8 and min(S[0],S[2])*k>1.8 and b['m'] not in fill.TREE: s.B.append((x,z,(S[0]+S[2])*k*.21,y+h*.85))
                    if b['m'] in W.plat and h>1.2: s.Mv.append((x,z))
                for b in q.get('life') or []:
                    if b['k']=='smoke' and b.get('h',0)>=9 and b.get('s',.7)>=b['h']/9.6 and '--kemurinashi' not in sys.argv: x,z=q['x']+b['x'],q['z']+b['z']; s.T.append((x,W.H(x,z)+(b.get('y') or 0),z,b['h']*.8,2.5))
                s.I+=[(q['x']+b.get('x',0),q['z']+b.get('z',0)) for b in q.get('items') or []]; s.Mv+=[(q['x']+b.get('x',0),q['z']+b.get('z',0)) for b in q.get('mech') or [] if isinstance(b,dict) and b.get('type') in('pour','drop','snare','zip','lift','float','rope','oneway')]
        s.F,s.T=np.array(s.F),np.array(s.T); s.B=np.array(s.B); from scipy.spatial import cKDTree; s.kF,s.kT,s.kB=cKDTree(s.F[:,[0,2]]),cKDTree(s.T[:,[0,2]]),cKDTree(s.B[:,:2]); s.kI=cKDTree(np.array(s.I)); s.kM=cKDTree(np.array(s.Mv))
    def at(s,x,z): return s.W.h[np.clip(((z+2560)/2+.5).astype(int),0,N-1),np.clip(((x+2560)/2+.5).astype(int),0,N-1)]
    def clear(s,e,x,y,z,big=()):
        d=math.hypot(x-e[0],z-e[2]); u=np.linspace(min(.5,1.5/d),.97,max(8,int(d/3))); xx,zz,yy=e[0]+(x-e[0])*u,e[2]+(z-e[2])*u,e[1]+(y-e[1])*u
        if (s.at(xx,zz)>yy).any(): return False
        return not any(((xx-a)**2+(zz-b)**2<r*r)[yy<t].any() and (x-a)**2+(z-b)**2>r*r*1.3 for a,b,r,t in big)
    def sky(s,e,x,y,z):      # その先に、空か、150m以上先の地面しか無いか
        d=math.hypot(x-e[0],z-e[2]); t=np.r_[np.arange(4,60,4.),np.arange(60,150,8.)]; u=(d+t)/d; return not (s.at(e[0]+(x-e[0])*u,e[2]+(z-e[2])*u)>e[1]+(y-e[1])*u).any()
    def point(s,x,z):
        """その点の8方向：(敵が見える, 目当てが見える, 一手が有る) の 8×3"""
        W=s.W; g=W.H(x,z); O=np.zeros((8,3),bool); big=s.B[s.kB.query_ball_point((x,z),60)] if len(s.B) else []; head=(x,g+2.2,z); vis=lambda q,a: abs(math.remainder(q-a,2*math.pi))<HF
        A=np.arange(8)*math.pi/4; fo=[]
        for i in s.kF.query_ball_point((x,z),75):
            fx,fy,fz,fh=s.F[i]; d=math.hypot(fx-x,fz-z)
            if d>1 and fh/((d+4.6)*VF)>=.04 and s.clear(head,fx,fy+fh*.62,fz,big): fo.append(math.atan2(fx-x,fz-z))
        ta=[]
        for i in s.kT.query_ball_point((x,z),330):
            tx,ty,tz,th,tw=s.T[i]; d=math.hypot(tx-x,tz-z)
            if d<6 or th/((d+4.6)*VF)<.08: continue
            need=.08*(d+4.6)*VF; y=ty+th-need      # 上から8%ぶんが見えて、その形が空か遠い地面に抜けているか
            if s.clear(head,tx,y,tz) and s.sky(head,tx,ty+th-need*.45,tz): ta.append(math.atan2(tx-x,tz-z))
        mv=[math.atan2(p[0]-x,p[1]-z) for K,L in((s.kI,s.I),(s.kM,s.Mv)) for i in K.query_ball_point((x,z),30) for p in[L[i]]]+[math.atan2(s.F[i][0]-x,s.F[i][2]-z) for i in s.kF.query_ball_point((x,z),30)]
        for a in np.arange(24)*math.pi/12:      # 登る崖
            t=np.arange(3,31,2.); h=s.at(x+np.sin(a)*t,z+np.cos(a)*t); j=np.diff(h)
            if ((j[:-1]+j[1:])>4.2).any(): mv.append(a)
        for k,a in enumerate(A): O[k]=any(vis(q,a) for q in fo),any(vis(q,a) for q in ta),any(vis(q,a) for q in mv)
        return O
def points(W,reg,n,seed):
    """道の上から半分、開けた地面（傾き25度まで・水の外）から半分"""
    rng=np.random.default_rng(seed); R=W.reg8==NAMES.index(reg); dry=(W.h>W.high+.1)&(W.h>.6); a=np.argwhere(R&dry&(W.path>.5)); b=np.argwhere(R&dry&(W.sl0<25)&(W.path<.3)); P=np.r_[a[rng.integers(0,len(a),n//2)],b[rng.integers(0,len(b),n-n//2)]]; return P[:,1]*2.-2560,P[:,0]*2.-2560
def table(s,regs,n,seed):
    out={}
    print('所　　敵が見える向き(平均/8) 目当て 一手｜敵3+の点 目当て4+の点 両方｜三つとも無い点　敵が一向きも無い点')
    for r in regs:
        O=np.array([s.point(x,z) for x,z in zip(*points(s.W,r,n,seed))]); c=O.sum(1); out[r]=c.tolist(); f=lambda c,n_:print('%-5s %6.1f %14.1f %6.1f ｜%5.0f%% %8.0f%% %8.0f%% ｜%6.0f%% %14.0f%%'%(n_,*c.mean(0),(c[:,0]>=3).mean()*100,(c[:,1]>=4).mean()*100,((c[:,0]>=3)&(c[:,1]>=4)).mean()*100,(c.sum(1)==0).mean()*100,(c[:,0]==0).mean()*100)); f(c,r); h=n//2; f(c[:h],' 道'); f(c[h:],' 野')
    return out
if __name__=='__main__':
    A=sys.argv[1:]; g=lambda k,d:next((b for a,b in zip(A,A[1:]) if a==k),d); regs=[a for a in A if a in NAMES] or NAMES; o=table(See(),regs,int(g('--n',250)),int(g('--seed',21)))
    if g('--json',None): json.dump(o,open(g('--json',None),'w'))
