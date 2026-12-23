"""進む先に見える『中くらいの形』。見て何も無い向きを一番多く減らす所を、計算で選んで置く（道の先・鞍部・曲がり角の外）。
python saki.py <地方> [数=60]   →  design/regions/<地方>_saki_ume.json。fill.py --all の後に回す（置いた物を全部数えてから、残りの空いた向きへ置く）
測り方は tools/fill/mieru.py（遊ぶカメラで8方向。敵が見える向き3つ以上・目当てが見える向き4つ以上の点を増やす）。選ぶ時の点（種 77）は、測る時の点（種 21）と別にする。
もう目当てが5向き以上見える点には足しても点を付けず、7向き以上になる点は減点する（一度に見せるのは一つか二つ）。"""
import sys,os,json,math,collections
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); sys.path[:0]=[ROOT+'/tools',ROOT+'/tools/fill']
import numpy as np, fill as F, yama_kyo as Y
from yama_kyo import fire,pole,flat
from fill import Fail
PI=math.pi; K=[]
def kata(name,r=8,only=None):
    def w(f): K.append(dict(name=name,f=f,r=r,only=only)); return f
    return w
E_=lambda S:S.foe(S.turn(['icehusk','frostflea','iciclebat']) if S.reg=='shimo' else S.turn(['cormorant','axe','ama']),S.R(2.6,3.4)*(1 if S.i%2 else -1),S.R(2.4,3.6),role='物陰で、足音のする方へ顔を向ける')
@kata('雪小屋の煙',only='shimo',r=8)
def _(S): S.put('yuki_goya',0,-1,a=S.R(-.2,.2),s=1.25,must=1,tol=1.8); S.life('smoke',.5,-1.4,y=5.,h=22,s=1.3); S.light(0,.6,1.4,r=9); S.foe(S.turn(['axe','spear','elite']),1.6,4.2,a=PI,role='戸口の雪を掻く'); E_(S); S.put('woodpile',4.4,-.6,a=PI/2); S.gift(-1.8,4.4,[],('戸口の包み','雪の下の銭'),190)
@kata('倒れかけの帆橇',only='shimo',r=7)
def _(S): S.put('ho_zori',0,0,a=S.R(-.3,.3),s=1.25,must=1,tol=1.8); S.life('flag',.4,.2,y=9.2,w=2.2,h=1.,c=[.55,.50,.42]); S.foe(S.turn(['axe','elite','axe']),-.6,6.4,a=PI,role='綱を肩に掛け、動かない橇を引く'); E_(S); S.put('crates',3.2,-1.4); S.put('moufu',-2.6,1.8); S.gift(2.8,1.6,[],('橇の荷','帆の下の銀'),200)
@kata('狼煙の石台',6)
def _(S): S.put('signal_fire',0,0,a=S.R(0,6),s=1.45,must=1,tol=1.6); S.life('fire',0,0,y=3.9,s=1.3); S.life('smoke',0,0,y=4.8,h=40,s=2.2); S.light(0,0,3.6,r=16); S.foe(S.turn(['spear','axe','archer']),2.6,1.8,a=-2.,role='煙の色を見て、薪を足す'); E_(S); S.put('woodpile',-3.2,-1.4); S.gift(-2.4,2.6,[],('灰の下の銀','煙番の賃'),180)
@kata('梯子の物見',6)
def _(S): S.put('watch_wood',0,0,a=PI+S.R(-.2,.2),s=1.3,must=1,tol=1.7); S.foe('archer',.2,.5,a=0,role='床の端に立ち、道を見下ろす',y=7.96); S.life('flag',-.8,.2,y=11.2,w=1.8,h=.8,c=[.55,.16,.12]); S.foe(S.turn(['spear','axe']),2.4,3.,a=-.6,role='台の下で焚き火に当たる'); fire(S,3.4,3.8,h=14); S.item('echo','床の上の包み',-.6,-.5,240,y=8.06)
@kata('立ち枯れの三本',8)
def _(S): [S.put('pine_dead',u,v,a=S.R(0,6),s=s,must=k==0,tol=2) for k,(u,v,s) in enumerate(((0,-1,1.25),(-4.4,1.6,.85),(4.2,.8,.7)))]; S.life('flag',.7,-.6,y=4.6,w=1.4,h=.5,c=[.62,.60,.56]); S.life('crow',0,0,n=5,fly=1,R=9,up=12); S.foe('rootman' if S.reg!='sake' else 'axe',.4,3.2,a=0,role='幹と同じ傾きで立つ。横を過ぎると動く'); E_(S); S.put('branch_1',-1.6,3.6); S.gift(1.6,.6,[],('根もとの銭','枝に掛かった袋'),180)
@kata('氷に閉じた塔',only='shimo',r=8)
def _(S): S.put('ice_spire',0,-1,a=S.R(0,6),s=S.R(1.05,1.25),must=1,tol=2.8); S.put('ladder_lean',.6,2.,a=PI); S.foe(S.turn(['axe','spear']),1.4,3.,a=PI,role='氷を割る。中の影と、同じ形に腕を上げる'); S.put('torch',-2.4,3.); S.light(-2.4,3.,2.3,r=12); S.life('smoke',-2.4,3.,y=2.3,h=14); E_(S); S.put('tools_dig',2.8,2.2); S.gift(-1.4,4.2,[],('割り手の賃','氷の欠片の銀'),190)
@kata('顔を覆う石の女',6)
def _(S): S.put('statue',0,-.8,a=0,s=2.,must=1,tol=1.8); S.life('flag',1.5,-.6,y=7.6,w=1.8,h=.6,c=[.58,.50,.40]); S.foe(S.turn(['mourner','monk','mourner']),0,2.6,a=PI,role='像の足もとに膝をつく'); E_(S); S.put('candles',.9,1.2); S.put('offering_grave',-1.2,1.4); S.light(.9,1.2,.7,r=9); S.gift(1.8,1.8,[],('供えの銀','蝋の下の銭'),190)
@kata('崩れた見張り塔',7)
def _(S): S.put('watch_ruin',0,-.6,a=S.R(-.2,.2),must=1,tol=1.8); S.life('flag',.4,-.8,y=11.,w=1.8,h=.8,c=[.40,.18,.14]); S.foe('ringer',.6,3.6,a=PI,role='塔の口で、鳴らなくなった鐘の時刻を数える'); E_(S); S.put('rubble_small',3.,2.); S.put('rope_coil_2',-2.8,2.8); S.gift(-1.8,3.8,[],('塔の口の銀','番の遺した銭'),200)
@kata('鯨の肋の門',7)
def _(S): S.put('whale_rib',0,-.4,a=S.R(-.2,.2),s=1.15,must=1,tol=2.2); S.put('whale_rib',.3,-3.2,a=S.R(-.2,.2),s=.95,tol=2.6); S.life('flag',2.2,-.3,y=7.2,w=1.8,h=.7,c=[.20,.27,.36]); S.life('gull',0,0,n=4,fly=1,R=8,up=11); S.foe(S.turn(['diver','netter','axe']),-1.4,2.8,a=.4,role='肋の間に網を張る'); E_(S); S.put('net_heap',2.8,1.8); S.gift(1.2,1.4,[],('骨の根の銭','網の間の銀'),180)
@kata('二張りの幕舎と旗竿',8)
def _(S): S.put('tent',-2.,-1.6,a=.35,s=1.2,must=1,tol=1.4); S.put('tent',2.8,-1.2,a=-.5,s=1.1,tol=1.6); fire(S,.2,1.8,h=24,big=1); S.foe(S.turn(['elite','spear','axe']),-1.8,2.6,a=1.4,role='火に当たる'); S.foe(S.turn(['spear','axe']),2.1,2.4,a=-1.4,role='火に当たる'); Y.fixfire(S,.2,1.8); S.put('banner',0.,-3.4,a=.2,s=1.3); S.put('barrels',-4.4,.8); S.gift(.4,-2.2,[],('隊の銭箱','寝袋の下の銀'),220)
@kata('竪穴の巻き上げ',6)
def _(S): S.put('shaft_head',0,-.4,a=S.R(-.3,.3),s=1.7,must=1,tol=1.7); S.life('smoke',0,-.2,y=.6,h=26,s=1.4); S.foe(S.turn(['hammerer','axe','axe']),1.8,1.8,a=-2.4,role='巻き胴を回す。上がって来る物を待つ'); E_(S); S.put('lantern_ground',-1.4,1.4); S.light(-1.4,1.4,.8,r=10); S.put('rubble_small',2.6,-1.6); S.gift(-2.2,2.2,[],('巻き手の賃','桶の底の銀'),190)

@kata('埋もれた大錨',7,only='sake')
def _(S): S.put('giant_anchor',0,-.6,a=S.R(-.5,.5),s=.9,must=1,tol=3.2); S.life('flag',1.1,-.4,y=7.8,w=1.6,h=.6,c=[.40,.18,.14]); S.foe(S.turn(['diver','axe','elite']),.6,3.2,a=PI,role='錨の鎖を、谷の底から手繰る'); E_(S); S.put('chain_line',2.2,2.,a=.6); S.put('chain_line',3.6,4.4,a=.5); S.gift(-2.2,2.2,[],('錨の陰の銀','引き手の銭'),200)
@kata('白い枝珊瑚の株',7,only='sake')
def _(S): S.put('coral_a',0,-.6,a=S.R(0,6),s=2.1,must=1,tol=2.); S.put('coral_b',3.8,1.2,a=S.R(0,6),s=.9); S.put('coral_a',-4.2,.6,a=S.R(0,6),s=.8); S.foe(S.turn(['ama','cormorant','ama']),1.2,3.2,a=PI,role='枯れた珊瑚から、まだ息のある枝を折る'); E_(S); S.light(0,.4,.8,r=9,c=(.4,.8,.9)); S.gift(-1.8,2.6,[],('珊瑚の根の銀','海女の銭'),190)
@kata('船腹の肋',8,only='sake')
def _(S): S.put('hull_side',0,-.8,a=S.R(-.2,.2),s=1.5,must=1,tol=2.8); S.life('flag',3.4,-.6,y=5.,w=1.6,h=.7,c=[.20,.27,.36]); S.foe(S.turn(['axe','netter','spear']),-.8,2.8,a=.6,role='肋の間に、寝床の布を張る'); E_(S); S.put('net_heap',2.8,1.6); S.put('oar_broken',-3.6,1.8); S.gift(1.2,1.6,[],('船底の銭','板の裏の銀'),190)

@kata('針の岩',7)
def _(S): q=S.R(.5,.72); S.put('stack_b',0,-1,a=S.R(0,6),s=q,must=1,tol=3.); S.life('gull',0,0,n=6,fly=1,R=11,up=20*q+4); S.put('ladder_lean',.4,8*q*.42+.2,a=PI); S.foe(S.turn(['cliffeater','axe','spear']),1.8,4.2,a=PI,role='岩に手掛かりを刻む。上を見ない'); E_(S); S.put('bones',-1.8,3.8,s=.8); S.put('rope_coil_2',2.8,2.8); S.gift(-2.8,2.8,[],('岩の根の銀','落ちた者の銭'),210)
@kata('折れ橋の橋脚',7)
def _(S): S.put('pier_broken',0,-1.2,a=S.R(-.2,.2),s=1.5,must=1,tol=2.); S.put('pier_broken',.6,6.6,a=S.R(-.2,.2),s=.95,tol=2.4); S.foe(S.turn(['knight','spear','elite']),-1.,2.8,a=0,role='もう無い橋の通行料を取る'); E_(S); S.put('rubble_small',2.6,1.4); S.put('slab_a',-3.2,2.6,s=.6); S.life('flag',.9,-1.,y=8.6,w=1.6,h=.6,c=[.55,.14,.11]); S.gift(2.2,3.4,[],('通行料の袋','橋脚の銭'),200)
@kata('根の門',8)
def _(S): S.put('root_arch',0,-.4,a=S.R(-.2,.2),must=1,tol=2.6); S.life('flag',2.6,-.2,y=5.6,w=1.4,h=.5,c=[.58,.50,.40]); S.foe(S.turn(['rootman','reedhands','rootman']) if S.reg=='sake' else S.turn(['icehusk','monk','icehusk']),0,2.6,a=0,role='門の下に立つ。くぐる者の数を数える'); E_(S); S.put('candles',1.6,1.8); S.put('offering_grave',-1.8,1.9); S.light(1.6,1.8,.7,r=9); S.gift(-.4,-2.6,[],('根の間の供え','門の裏の銀'),190)
@kata('太縄の門',7)
def _(S): S.put('straw_rope_big',0,0,a=S.R(-.15,.15),s=1.9,must=1,tol=1.8); S.foe(S.turn(['monk','mourner','monk']),.8,2.4,a=PI,role='縄に、新しい布を一枚結ぶ'); E_(S); S.put('cairn',-3.8,1.4,s=1.1); S.put('cairn',3.8,1.,s=.8); S.put('lantern_ground',-1.,1.6); S.light(-1.,1.6,.8,r=10); S.life('smoke',3.8,1.,y=1.2,h=12,s=.6); S.gift(1.8,-1.8,[],('縄の下の寄進','布に包んだ銭'),190)
@kata('大鎖の係留柱',6)
def _(S): S.put('chain_post',0,-.4,a=S.R(-.3,.3),s=2.,must=1,tol=1.8); S.put('chain_line',.8,3.,a=.1); S.put('chain_line',1.4,6.2,a=.2); S.foe(S.turn(['hammerer','elite','axe']),-1.4,3.,a=.8,role='鎖の輪を一つずつ叩き、鳴らない輪を探す'); E_(S); S.life('flag',.4,-.4,y=8.,w=1.7,h=.7,c=[.20,.27,.36]); S.put('barrels',-3.2,-1.); S.gift(2.4,1.6,[],('柱の根の銀','叩き手の賃'),190)
@kata('落ちた大屋根',8)
def _(S): S.put('roof_ruin',0,-1.2,a=S.R(-.2,.2),s=1.15,must=1,tol=2.6); fire(S,.4,3.6,h=20); S.foe(S.turn(['axe','spear','elite']),-1.4,4.4,a=1.6,role='火に当たる'); Y.fixfire(S,.4,3.6); E_(S); S.put('jars_row',3.4,2.4); S.put('stool_pair',2.,4.6); S.gift(-.4,-.8,[],('梁の下の銭','屋根裏の箱'),200)
@kata('高い澪標',6)
def _(S): S.put('beacon_mark',0,-.4,a=S.R(0,6),s=2.1,must=1,tol=1.5); S.put('boat_ribs',2.8,1.6,a=S.R(-.4,.4),s=.9); S.foe(S.turn(['spear','netter','diver']),-1.2,2.4,a=.3,role='標に、今日の水の高さを結ぶ'); E_(S); S.life('gull',0,0,n=3,fly=1,R=7,up=11); S.put('oar_broken',-2.8,1.); S.gift(.8,2.6,[],('標の下の銭','渡し守の銀'),180)
def run(reg,num,npt=1600,ncand=5200):
    import mieru as Mi; os.path.exists(o_:=ROOT+f'/design/regions/{reg}_saki_ume.json')
    old=[f for f in F.ume() if f.endswith(f'{reg}_saki_ume.json')]; keep=F.ume; F.ume=lambda:[f for f in keep() if f not in old]      # 前に置いた saki は、無い物として選び直す
    W=F.World(ROOT+'/game',regs=[reg+'_saki']); g0=Mi.glob.glob; Mi.glob.glob=lambda p,*a,**k:[f for f in g0(p,*a,**k) if f not in old]
    S=Mi.See(W,extra=False); Mi.glob.glob=g0; F.ume=keep; N=F.N; HF=Mi.HF; VF=Mi.VF; lv={r['id']:r.get('level',2) for r in json.load(open(ROOT+'/design/world.json'))['regions']}
    PX,PZ=Mi.points(W,reg,npt,77); q=np.load(HERE+'/sando.npz')['p'].astype(float); M=W.reg8==F.NAMES.index(reg); R=np.random.default_rng(41); q=q[M[np.clip(((q[:,1]+2560)/2).astype(int),0,N-1),np.clip(((q[:,0]+2560)/2).astype(int),0,N-1)]]; q=q[R.choice(len(q),min(len(q),npt//3),replace=False)]; PX,PZ=np.r_[PX,q[:,0]],np.r_[PZ,q[:,1]]      # 山道の上の点も足す
    bit=1<<np.arange(8); O=np.array([S.point(x,z) for x,z in zip(PX,PZ)]); fo=(O[:,:,0]*bit).sum(1); ta=(O[:,:,1]*bit).sum(1); PC=np.array([bin(v).count('1') for v in range(256)]); PG=np.array([W.H(x,z) for x,z in zip(PX,PZ)]); big=[S.B[S.kB.query_ball_point((x,z),60)] for x,z in zip(PX,PZ)]
    def pr(t): a,b=PC[fo],PC[ta]; print('%s 敵 %.1f 目当て %.1f ｜敵3+ %.0f%% 目当て4+ %.0f%% 両方 %.0f%% ｜敵が無い点 %.0f%%'%(t,a.mean(),b.mean(),(a>=3).mean()*100,(b>=4).mean()*100,((a>=3)&(b>=4)).mean()*100,(a==0).mean()*100),flush=True)
    pr('前'); ang=np.arange(8)*PI/4; mask=lambda a:int((bit*(np.abs((a-ang+PI)%(2*PI)-PI)<HF)).sum())
    from scipy.spatial import cKDTree; tp=cKDTree(np.c_[PX,PZ]); jj,ii=np.nonzero(M&(W.h>W.high+.3)&(W.sl0<20)&(W.dp*2>7)); C=np.array(W.C); c=R.choice(len(jj),min(len(jj),ncand*3),replace=False); X=ii[c]*2.-2560; Z=jj[c]*2.-2560; TR=cKDTree(np.load(HERE+'/sando.npz')['p']); ok=(cKDTree(C).query(np.c_[X,Z])[0]>19)&(TR.query(np.c_[X,Z])[0]>6.5)&(np.maximum(abs(X),abs(Z))<2440)&~np.array([F.SHIMA(x,z) for x,z in zip(X,Z)]); X,Z=X[ok][:ncand],Z[ok][:ncand]
    def vis(i,x,y,z,h,foe):
        """点 i から、高さ h の物が見える向き（敵か目当て）。mieru.point と同じ条件"""
        d=math.hypot(x-PX[i],z-PZ[i]); e=(PX[i],PG[i]+2.2,PZ[i])
        if foe: return mask(math.atan2(x-PX[i],z-PZ[i])) if d>1 and h/((d+4.6)*VF)>=.04 and S.clear(e,x,y+h*.62,z,big[i]) else 0
        if d<6 or h/((d+4.6)*VF)<.08: return 0
        need=.08*(d+4.6)*VF; return mask(math.atan2(x-PX[i],z-PZ[i])) if S.clear(e,x,y+h-need,z,big[i]) and S.sky(e,x,y+h-need*.45,z) else 0
    HT=11.; A=[]
    for k,(x,z) in enumerate(zip(X,Z)):
        y=W.H(x,z)
        for i in tp.query_ball_point((x,z),130):
            f=vis(i,x,y,z,1.75,1) if math.hypot(x-PX[i],z-PZ[i])<38 else 0; t=vis(i,x,y,z,HT,0)
            if f or t: A.append((k,i,f,t))
    A=np.array(A); print('置ける候補',len(X),'見える組',len(A),flush=True); S_=[]; used=collections.defaultdict(list); dead=np.zeros(len(X),bool); why=collections.Counter(); n=0; val=lambda f,t:np.minimum(PC[f],3)*1.15+np.minimum(PC[t],4)*.8+(PC[f]>0)*.6
    while len(S_)<num:
        f0,t0=fo[A[:,1]],ta[A[:,1]]; f1=f0|A[:,2]; t1=np.where(PC[t0]>=5,t0,t0|A[:,3]); t1=np.where(PC[t0|A[:,3]]>=7,t0,t1); w_=np.where(A[:,1]>=npt//2*2,1.3,np.where(A[:,1]<npt//2,1.35,1.)); G=np.bincount(A[:,0],(val(f1,t1)-val(f0,t0))*w_-(PC[t0|A[:,3]]>=7)*.8,len(X)); G[dead]=0; k0=int(G.argmax())
        if G[k0]<2.2: break
        x,z=float(X[k0]),float(Z[k0]); m=A[A[:,0]==k0,1]; face=math.atan2(np.mean(PX[m])-x,np.mean(PZ[m])-z); done=0
        for k in sorted(K,key=lambda k:(len(used[k['name']]),R.random())):
            if k['only'] and k['only']!=reg: continue
            if any(math.hypot(x-a,z-c_)<(330 if reg=='shimo' else 260) for a,c_ in used[k['name']]): continue
            s=F.Scene(W,dict(name=k['name'],slope=(0,20),mid=0,deep=0,r=k['r'],lure='進む先に見える形',story='',do='',gain=''),x,z,int(R.integers(1<<31)),reg,n,len(used[k['name']])); s.id=f'saki_{reg}_{n}'; s.lv=lv.get(reg,2); s.face(face)
            try:
                s.shelf(k['r']*.75); k['f'](s)
                try: s.fair()
                except Fail as e:
                    if '敵' not in str(e): raise
                    s.F_=s.F_[:1]
                    try: s.fair()
                    except Fail as e2:
                        if '敵' not in str(e2): raise
                        s.F_=[]; s.fair()
            except Fail as e: s.undo(); why[k['name']+'：'+str(e)]+=1; continue
            done=1; n+=1; used[k['name']].append((x,z)); S_.append(s); W.C.append((x,z)); [W.mark(q_['m'],x+q_['x'],z+q_['z'],q_.get('s',1)) for q_ in s.B]; W.F+=[(x+f['x'],z+f['z'],f['k']) for f in s.F_]
            [b.update(s=max(b.get('s',1),round(b['h']/9,2))) for b in s.L if b['k']=='smoke' and b.get('h')]      # 細い煙は画に出ない
            y0=W.H(x,z); TT=[(x+b['x'],b.get('Y',y0),z+b['z'],W.size[b['m']][1]*b.get('s',1)) for b in s.B if W.size[b['m']][1]*b.get('s',1)>=4 and max(W.size[b['m']][0],W.size[b['m']][2])*b.get('s',1)>=1]+[(x+b['x'],W.H(x+b['x'],z+b['z'])+b.get('y',0),z+b['z'],b['h']*.8) for b in s.L if b['k']=='smoke' and b.get('h',0)>=9]; FF=[(x+f['x'],f.get('Y',W.H(x+f['x'],z+f['z'])),z+f['z'],Mi.TALL.get(f['k'],1.75)) for f in s.F_]
            for i in tp.query_ball_point((x,z),330 if any(t[3]>12 for t in TT) else 150):
                for t in TT: ta[i]|=vis(i,*t,0)
                if math.hypot(x-PX[i],z-PZ[i])<60:
                    for f in FF: fo[i]|=vis(i,*f,1)
            dead|=np.hypot(X-x,Z-z)<30; break
        if not done: dead[k0]=1
    pr('後'); dd=PC[ta]; print('目当て7向き以上の点 %.0f%%　道だけの目当て4+ %.0f%%'%((dd>=7).mean()*100,(dd[:npt//2]>=4).mean()*100)); print(reg,'中くらいの形',len(S_),{k:len(v) for k,v in used.items() if v},'敵',sum(len(s.F_) for s in S_),'敵の居ない場面',sum(not s.F_ for s in S_),why.most_common(6)); out=os.environ.get('SAKI_OUT',o_); json.dump(dict(id=reg,fill=1,note='yama_src/saki.py が書く。手で直さない',ground=[g_ for s in S_ for g_ in s.Gr],sites=[s.out() for s in S_]),open(out+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(out+'.t',out)
if __name__=='__main__': run(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 60)
