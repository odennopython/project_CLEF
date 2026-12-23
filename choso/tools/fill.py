#!/usr/bin/env python3
"""空いた野を「場面」で埋める道具（docs/29 第四部）。手で作った拠点には触らない。いつでも消して作り直せる。

  python tools/fill.py ashi shio            空きを探し、tools/fill/<地方>.py の場面を置き、design/regions/<地方>_ume.json を書く（便へ渡す形）
    --all          六つの地方を順に、一つの世界の上で置く（地方の境で重ならない。便に渡す前の最後は、必ずこれ）
    --max 0.5      置く数を半分で止める      --seed 7     種      --gap 46    空きとみなす距離(m)    --out 名   書く名前（既定 <地方>_ume）
    --try 名       その場面だけを一つ置いて、中身を表示する（書かない）
    --view 出力.jpg [番号…]                  置いた場面を下見の絵にする（並ばずに見られる）
  python tools/fill.py --tsugi              全部の *_ume.json の整地を当てた地面 build/world_tsugi.npz を書く（焼く班が読む。始まりの島は動かさない）
  python tools/fill.py --measure            check_empty と同じ数え方で、*_ume.json を足した後の数を出す（焼く前に分かる。体の無い敵は数えない）

場面の書き方（tools/fill/<地方>.py）：
  from fill import scene
  @scene('塩掻きの櫓', slope=(0,14), h=(1,30), r=16,
         lure='傾いた櫓と、上がる煙', story='掻き手の一家が、最後の山を燃やして舟を呼んだ', do='戦う・登る', gain='櫓の上の銀')
  def yagura(S):
      S.face(S.sea)                       # +v の向き（世界の角度。0=+z 南、π/2=+x 東）。S.up 上り S.down 下り S.road 道 S.water 水 S.wind 風下 S.next 次の目当て S.sea 海
      S.shelf(6)                          # 傾きがあれば、半径6mの棚を切る（2m格子の地面が本当に変わる）
      S.put('butt_tower',0,0,must=1)      # 部品, u(右), v(前), a=, s=, y=(地面からの高さ), sink=, rx=, rz=, must=1（置けなければ場面ごとやめる）, pile=1（重ねて積む：ほかの物と重なってよい）
      S.foe('archer',0,.5,y=8,role='櫓の上から射る')   # 種類, u, v, a=(+v からの角), role=, y=, wet=1（水の中でよい）
      S.item('echo','焦げた銀',1,0,240)    # 品：echo は値、lore は文、charm/flask/weapon は (種,名,u,v,文)
      S.life('smoke',2,1,h=16,s=1.2)      # smoke fire steam flag(w=布の幅,h=竿の高さ,c=色。竿も立つ) cloth gull(n,r / fly=1,R,up) crow crab drip fly ash…（game/js/life.js の頭）
      S.light(2,1,1.2,r=9)                # 灯
      S.ground('mound',4,-3,5,1.4)        # 'flat' 平らに・'mound' 盛る(＋)／掘る(−)・半径・高さ
      S.mech('snare',3,2,r=1.2)           # 仕掛け（game/js/mech.js の TYPES）
  S.H(u,v) 高さ  S.steep(u,v) 傾き(度)  S.depth(u,v) 水の深さ(満ち潮)  S.rng 乱数  S.R(a,b) 一様乱数  S.pick(列)  S.turn(列)＝置かれた順に一つずつ使う（文や敵の組を変える時はこれ）  S.ring(n,r) 円の上の点  S.line(n,長さ) v の向きの並び
  S.ledge(u,v,r)＝斜面のその場所に棚　S.need(条件)＝合わなければ場面をやめる　S.gift(u,v,lore=[(名,文)…],echo=(名…),val=)＝残響＋一度きりの書き物　S.pour('boulder',[(u,v)…上から下へ],lever=(u,v))＝転がす・流す（rock cart water も。本当に当たる）　S.foe_on('watch_wood','archer',0,role=)・S.gift_on(部品,面の番号,…)＝置いた部品の立てる面の上に置く（高い所の敵・品は必ずこれで）　S.windhole(u,v,r=4,h=25)／S.updraft＝風穴（帆で昇れる。windhole は目当てと見返りに数える）　S.hill(u,v,r,h)＝いびつな丘　S.mesa(u,v,r,h)＝切り立った台（h は 8・16・24）　S.mech('drop',u,v,r=1.5,y=7,wake='step'|'lever'|'fight')＝落ちる石
  世界の座標で書きたい時：S.x S.z、S.w(u,v)→(x,z)。S.slope 傾き、S.droad・S.dwater 道・水までの距離、S.n 場面の番号
道具が守る事：同じ種類は500m以内に置かない／256m区画に物900・32m区画に120／300m以内の大きい部品25種／120m以内の敵の体3種・75m以内に8人・大きな体は120mに2人（敵を書いた場面で全員が枠に入らない時は置かない）／浮き・埋まり・道ふさぎ・水没（近くへずらす。だめなら外す。must=1 は場面ごとやめる）／体の無い敵は置かない。
場面が守る事：五つの決まり（lure story do gain を必ず書く）。小さい物60・大きい物8まで。五つ目「次への目線」は道具が数える。"""
import json,sys,os,zlib,math,collections,importlib,glob; import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path[:0]=[HERE,HERE+'/fill']
if __name__=='__main__': sys.modules['fill']=sys.modules['__main__']
PI=math.pi; NAMES=['shio','ashi','oto','kuro','sake','shimo']; KIND={}; REG=None; N=2561
def scene(name,r=16,slope=(0,16),h=(1.0,600),water=None,road=None,steep=None,relief=None,lure='',story='',do='',gain='',weight=1,deep=0,mid=0):
    """slope 足もとの傾き(度) h 高さ water 水ぎわまでの距離 road 道までの距離 steep 周り40mに崖がある割合 relief 周り40mの高低差 mid=半径m 「中」の場面：眺めを塞ぐ丘・廃墟・岩・林（高さ12〜25m、幅40〜80m）。120m以内に眺めを塞ぐ物が無い所へ最初に置く　deep=1 水の中・潮の満ちる所でもよい（中の物は全部 wet になる）"""
    def w(f):
        assert lure and story and do and gain,(name,'五つの決まり（lure story do gain）が書かれていない'); KIND[name]=dict(f=f,name=name,r=r,slope=slope,h=h,water=water,road=road,steep=steep,relief=relief,lure=lure,story=story,do=do,gain=gain,weight=weight,deep=deep,mid=mid,reg=REG); return f
    return w
def unpack(p): return np.frombuffer(zlib.decompress(open(p,'rb').read(),-15),np.uint8)
def base(): f=ROOT+'/build/world_yama.npz'; return f if os.path.exists(f) else ROOT+'/build/world.npz'   # 山の班が道や棚を切った地面があれば、それを元にする。world_tsugi.npz は整地を当てた後なので元にしない
def ume(): return sorted(glob.glob(ROOT+'/design/regions/*_ume.json'))
def bodies():
    try: sys.path.insert(0,ROOT+'/design/regions/oto_src'); import real_foes; return set(real_foes.kinds())
    except Exception as e: print('real_foes が読めない',e); return None
class World:
    def __init__(s,game,hashi=True,regs=()):
        from scipy.ndimage import distance_transform_edt as edt,maximum_filter as mx,minimum_filter as mn,uniform_filter as uf
        W=game+'/assets/world/'; s.I=json.load(open(W+'index.json')); b=unpack(W+'height.bin'); n2=N*N; z=b[:n2].astype(np.int64)|(b[n2:2*n2].astype(np.int64)<<8); d=(z>>1)^-(z&1); H=(np.cumsum(np.cumsum(d.reshape(N,N),0),1)&65535)*640/65535-64
        w=np.load(base()); s.h=w['h'].astype(np.float64).copy(); s.path=w['path'].astype(np.float32); s.h[2050:2420,560:820]=H[2050:2420,560:820]   # 始まりの島だけは、細かい地面まで入った焼き上がりから
        for f in glob.glob(ROOT+'/design/fine/*.npz'): q=np.load(f); j,i=int((q['z0']+2560)/2),int((q['x0']+2560)/2); a,b_=q['h'].shape; s.h[j:j+a//4+1,i:i+b_//4+1]=H[j:j+a//4+1,i:i+b_//4+1]
        s.reg=unpack(W+'region.bin').reshape(8,641,641)[:6].argmax(0); s.high=np.kron(w['high'],np.ones((4,4)))[:N,:N]; s.high=np.pad(s.high,((0,N-s.high.shape[0]),(0,N-s.high.shape[1])),'edge')
        import uneri; low=np.kron(w['low'],np.ones((4,4))); low=np.pad(low,((0,max(0,N-low.shape[0])),(0,max(0,N-low.shape[1]))),'edge')[:N,:N]; s.reg8=np.kron(s.reg,np.ones((4,4),np.uint8))[2:N+2,2:N+2]; s.h0=s.h; s.h=uneri.apply(s.h,s.path,s.reg8,low,ROOT)
        s.derive()
        kit=json.load(open(ROOT+'/design/kit.json'))['modules']; env={'arch':[12,14,2],'archb':[12,11,2],'wall':[6,11,1.2],'wallb':[6,4.2,1.3],'tower':[10,30,10],'gate':[14,13,4],'house':[7,6,6],'stub':[1.7,3,1.7],'pier':[1.8,9,1.8],'shrine':[2,2.6,1.2],'stack':[9,12,9],'wreck':[5,4,24],'hulk':[3.6,1.4,10],'grave':[.7,1.2,.3],'sword':[.3,1.2,.3],'spear':[.1,2.2,.1],'axe':[.4,1.1,.2],'bell':[1,1.2,1]}
        s.size={k:m.get('size') or [2,2,2] for k,m in kit.items()}; s.size.update(env); s.plat={k:m['plat'] for k,m in kit.items() if m.get('plat')}; s.col={k for k,m in kit.items() if m.get('col')}|set(env)-{'grave','sword','spear','axe'}; s.lit={k for k,m in kit.items() if m.get('light')}; s.big=lambda m,q=1:max(s.size[m][0],s.size[m][2])*q*.5>=2.6
        s.real=bodies(); s.tall=[]; s.E=[]; S=[q for q in s.I['sites'] if q.get('kind')!='fill']; P=lambda k:[(q['x']+f.get('x',0),q['z']+f.get('z',0),f.get('k')) for q in S for f in(q.get(k) or []) if k!='foes' or s.real is None or f['k'] in s.real or f['k'].startswith('boss')]; s.named={i['name'] for q in S for i in(q.get('items') or [])}; s.F,s.P,s.C=P('foes'),[p[:2] for p in P('items')],[(q['x'],q['z']) for q in S]; s.sites=S; s.cell=collections.Counter(); s.c32=collections.Counter(); s.bigs=[]
        for f in glob.glob(ROOT+'/design/regions/*.json'):
            if f.endswith('_ume.json'): continue
            for q in json.load(open(f)).get('sites',[]):
                for b_ in q.get('build',[]):
                    s.mark(b_['m'],q['x']+b_.get('x',0),q['z']+b_.get('z',0),b_.get('s',1)); z_=s.size.get(b_['m'],[0,0,0]); k_=b_.get('s',1)
                    if max(z_[0],z_[2])*k_>=3: s.E.append((q['x']+b_.get('x',0),q['z']+b_.get('z',0),b_.get('a',0),z_[0]*k_/2,z_[2]*k_/2))
        from scipy.spatial import cKDTree; s.ET=cKDTree(np.array([e[:2] for e in s.E]))
        if hashi: s.bridges(regs)
    def bridges(s,regs):
        """先に置いてある埋め（吊り橋 <地方>_hashi_ume.json と、いま回していない隣の地方の <地方>_ume.json）は、手で作った拠点と同じに扱う"""
        for f in ume():
            if os.path.basename(f)[:-9] in regs or '_michi_' in f or '_saki_' in f or any(r in NAMES for r in regs) and ('_yuku_' in f or '_kata_' in f): continue      # 道しるべの杭（_michi_）と、--all の後に回し直す saki.py の物（_saki_）は、避ける相手にしない
            J=json.load(open(f))
            for q in J.get('ground',[]):
                R=q['r']+q['e']; (j0,i0),(j1,i1)=s.ij(q['x']-R,q['z']-R),s.ij(q['x']+R,q['z']+R); sl=np.s_[j0:j1+1,i0:i1+1]; s.h[sl]=earth(s.h[sl],q,j0,i0,s.path[sl])
            for q in J['sites']: s.C.append((q['x'],q['z'])); s.F+=[(q['x']+f_['x'],q['z']+f_['z'],f_['k']) for f_ in q.get('foes',[])]; s.P+=[(q['x']+i['x'],q['z']+i['z']) for i in q.get('items',[])]; [(s.mark(b['m'],q['x']+b['x'],q['z']+b['z'],b.get('s',1)),s.C.append((q['x']+b['x'],q['z']+b['z'])) if b['m'].startswith('sus_') else 0) for b in q.get('build',[])]
        s.derive()
    def derive(s):
        from scipy.ndimage import distance_transform_edt as edt,maximum_filter as mx,minimum_filter as mn,uniform_filter as uf
        s.dw,s.iw=edt(s.h>s.high+.1,return_indices=True); s.dp,s.ip=edt(s.path<.35,return_indices=True); gz,gx=np.gradient(s.h,2.); s.sl=np.degrees(np.arctan(np.hypot(gx,gz))); s.cl=uf((s.sl>45).astype(np.float32),41); s.rel=mx(s.h[::2,::2],21)-mn(s.h[::2,::2],21); s.dsea,s.isea=edt(s.h[::4,::4]>-.5,return_indices=True); s.sl0=uf(s.sl.astype(np.float32),5)
    def hit(s,x,z,h):
        """手で作った拠点の大きな物と重なるか（h＝置く物の半径）"""
        for i in s.ET.query_ball_point((x,z),26):
            e=s.E[i]; dx,dz=x-e[0],z-e[1]; c,q=math.cos(e[2]),math.sin(e[2])
            if abs(dx*c-dz*q)<e[3]+h and abs(dx*q+dz*c)<e[4]+h: return True
        return False
    def mark(s,m,x,z,q=1):
        s.cell[int((x+2560)//256),int((z+2560)//256)]+=1; s.c32[int((x+2560)//32),int((z+2560)//32)]+=1
        if m in s.size and s.big(m,q): s.bigs.append((x,z,m)); s.size[m][1]*q>=9 and s.tall.append((x,z,s.size[m][1]*q,max(s.size[m][0],s.size[m][2])*q*.5))
    def H(s,x,z,A=None):
        A=s.h if A is None else A; u=min(max((x+2560)/2,0),N-1.001); v=min(max((z+2560)/2,0),N-1.001); i,j=int(u),int(v); a,b=u-i,v-j; p,q,r,t=A[j,i],A[j,i+1],A[j+1,i],A[j+1,i+1]; return float(p+(q-p)*a+(r-p)*b if a+b<1 else t+(r-t)*(1-a)+(q-t)*(1-b))
    def ij(s,x,z): return min(max(int(round((z+2560)/2)),0),N-1),min(max(int(round((x+2560)/2)),0),N-1)
KIN=[('axe','spear','elite','knight','reedknight','monk','resident','hammerer','netter','mourner','ringer','headsman','ama','ashghoul','diver','laundress','chamberknight','saltstatue','icehusk','sumi'),('archer','resident','potocto'),('hound','frostwolf','ashi_kawauso','lanternhound','holeseal','funamushi','backpullers'),
     ('cagebird','cormorant','heron','bonegull','emberbird','iciclebat'),('fogtoad','panfrog','slug','ashi_doro','ashi_tsubo','belljelly','drifter'),('reedhands','rootman','handcrawler','lurelight','gutterbeast','cliffeater','cindergoat'),('leechrope','eelbell','chainworm','tubeworm','sandfin','sumi'),('crabhelm','kani','saltcrab','slagcrab','tiderider','tickroller')]
KIWA={'longhouse':[('wara_a',.3,.86,0),('suna_b',-.3,-.86,PI)],'reedhut':[('wara_a',.55,.62,.7)],'smokehut':[('suna_b',0,-.86,PI),('ishi_a',.86,.1,PI/2)],'stub':[('ishi_a',.2,.8,0)],'watch_ruin':[('ishi_b',-.4,.86,0),('suna_c',.1,-.86,PI)],'hull_side':[('suna_c',.1,.7,0),('suna_b',-.4,-.7,PI)],
  'viaduct_arch':[('ishi_b',.75,.7,0),('suna_b',-.75,.7,0)],'citywall_ruin':[('ishi_b',.1,.8,0),('suna_c',-.55,.75,0),('suna_c',.55,-.75,PI)],'statue':[('iwa_a',0,.9,0),('iwa_c',.9,0,PI/2)],'stack_c':[('iwa_b',.2,.86,0),('iwa_b',-.86,.1,-PI/2)],'stack_b':[('iwa_b',0,.8,0)],'salt_pillar':[('iwa_c',.1,.7,0)],'shaft_head':[('kui_b',-.8,.7,0)],
  'lantern_post':[('kui_a',0,0,0)],'beacon_mark':[('kui_a',0,0,0)],'ferry_post':[('kui_a',0,0,0)],'banner':[('kui_a',0,0,0)],'well_sweet':[('suna_b',0,.75,0)],'tent':[('suna_b',-.7,0,-PI/2)],'boat_covered':[('suna_b',.8,.1,PI/2)],'slab_a':[('iwa_c',0,.8,0)]}   # 部品 → (形, 横, 奥 −1〜1, 向き)
FAR={'giant'}
UPRIGHT={'net_rack','fence_drift','fence_wattle','clothes_line','clothesline','stakes_row','prayer_strips','toll_bar','weir','barricade','lantern_string','rope_rack','net_wall','monohoshi','fish_rack','straw_rope_big','wind_chimes_shell','boardwalk','slipway','jetty','reed_wall','wall_dry','wall_dry_end','sluice_board','rope_line_k'}   # 立っている長い物は傾けない
TREE=dict(willow=1.,mangrove=1.6,pine_dead=.7,tree_a=.9,tree_b=1.,tree_c=.6,tree=1.)
SWIM={'diver','eelbell','leechrope','holeseal','tiderider','sandfin','potocto','handcrawler','ama','belljelly','kani','crabhelm','saltcrab'}
body=lambda k:'soldier' if k in('axe','spear','elite','resident') else k   # この四つは同じ体（描く命令も一つ）
ARMED=set(); ARS={q['id']:dict(q,kind=k) for f,k in(('weapons','weapon'),('charms','charm')) for q in json.load(open(ROOT+f'/design/arsenal/{f}.json'))['items']}
SHIMA=lambda x,z:-1375<x<-965 and 1665<z<2295   # 始まりの島は村の班が一つずつ手で作る
class Fail(Exception): pass
class Scene:
    def __init__(s,W,k,x,z,seed,reg,n,i_=0):
        s.W,s.k,s.x,s.z,s.n=W,k,x,z,n; s.reg=reg; s.i=i_; s.rng=np.random.default_rng(seed); j,i=W.ij(x,z); s.h0=W.H(x,z); s.B=[];s.F_=[];s.I=[];s.L=[];s.Lt=[];s.Me=[];s.Gr=[];s.foot=[];s.a=0.; s.und=[]; s.lure=0; s.Wi=[]; s.arms=[]; s.at=(0,0,None); s.id=f'ume_{reg}_{n}'
        gx,gz=W.H(x+5,z)-W.H(x-5,z),W.H(x,z+5)-W.H(x,z-5); s.slope=math.degrees(math.atan(math.hypot(gx,gz)/10)); s.up=math.atan2(gx,gz) if math.hypot(gx,gz)>.15 else float(s.rng.uniform(-PI,PI)); s.down=s.up+PI
        t=W.iw[:,j,i]; s.water=math.atan2(t[1]*2-2560-x,t[0]*2-2560-z); s.dwater=float(W.dw[j,i]*2); t=W.ip[:,j,i]; s.road=math.atan2(t[1]*2-2560-x,t[0]*2-2560-z); s.droad=float(W.dp[j,i]*2); s.wind=math.atan2(.85,.52); t=W.isea[:,min(j//4,640),min(i//4,640)]; s.sea=math.atan2(t[1]*8-2560-x,t[0]*8-2560-z)
        q=[(math.hypot(a-x,b-z),a,b) for a,b in W.C if 55<math.hypot(a-x,b-z)<320]; q=min(q) if q else (0,x,z+99); s.next=math.atan2(q[1]-x,q[2]-z); s.a=s.next
    def face(s,a): s.a=float(a); return s
    def turn(s,L): return L[s.i%len(L)]   # その場面が置かれた順に、列の中身を一つずつ使う（同じ文・同じ組が続かない）
    def R(s,a,b): return float(s.rng.uniform(a,b))
    def pick(s,L): return L[int(s.rng.integers(len(L)))]
    def ring(s,n,r,a0=None,j=.25): a0=s.R(0,6.28) if a0 is None else a0; return [(math.sin(a0+k*2*PI/n+s.R(-j,j))*r*s.R(1-j*.5,1+j*.5),math.cos(a0+k*2*PI/n+s.R(-j,j))*r*s.R(1-j*.5,1+j*.5)) for k in range(n)]
    def line(s,n,l,j=.3): return [(s.R(-j,j),-l/2+l*k/max(1,n-1)+s.R(-j,j)) for k in range(n)]
    def w(s,u,v): c,q=math.cos(s.a),math.sin(s.a); return s.x-u*c+v*q,s.z+u*q+v*c      # +v 前、+u 右（前を向いた時）
    def H(s,u,v): return s.W.H(*s.w(u,v))
    def steep(s,u,v): x,z=s.w(u,v); return math.degrees(math.atan(math.hypot(s.W.H(x+1.5,z)-s.W.H(x-1.5,z),s.W.H(x,z+1.5)-s.W.H(x,z-1.5))/3))
    def depth(s,u,v): x,z=s.w(u,v); j,i=s.W.ij(x,z); return float(s.W.high[j,i])-s.W.H(x,z)
    def ground(s,kind,u,v,r,h=0.,e=None):
        x,z=s.w(u,v); W=s.W; e=e or max(3.,r*.6); y=W.H(x,z)+h; q=dict(k=kind,x=round(x,1),z=round(z,1),r=round(r,1),h=round(y if kind=='flat' else h,2),e=round(e,1)); (j0,i0),(j1,i1)=W.ij(x-r-e,z-r-e),W.ij(x+r+e,z+r+e); sl=np.s_[j0:j1+1,i0:i1+1]; s.und.append((sl,W.h[sl].copy())); W.h[sl]=earth(W.h[sl],q,j0,i0,W.path[sl]); s.Gr.append(q)
    def hill(s,u,v,r,h,lobes=3):
        """いびつな丘：高さ h・半径 r の盛り土に、小さなこぶを足す"""
        s.ground('mound',u,v,r*.75,h); s.ground('mound',u,v+r*.62,r*.7,h*.42)   # 前（+v）は緩い坂、背は急。登るか回るかを選べる
        for k in range(lobes): a=s.R(0,6.28); s.ground('mound',u+math.sin(a)*r*.62,v+math.cos(a)*r*.62,r*s.R(.32,.5),h*s.R(.18,.4))
    def mesa(s,u,v,r,h,e=3.2): s.ground('flat',u,v,r,h,e)   # 切り立った台。上は平ら。h は 8・16・24 に寄せる（登る息：ひと息・賭け・途中に棚）
    def stair(s,R,u=0,v=0):
        """台の縁（中心 u,v・半径 R）へ上る石段を一つ。下の端が地面に着き、途中が埋まらない向きと大きさを探す。無ければ掛けない（登れる壁なので道は残る）"""
        top=s.H(u,v)
        for q in(1.,1.25,.85,1.5,1.75):
            for k in s.rng.permutation(16):
                b=k*PI/8; L=14.6*q; f=lambda r:(u+math.sin(b)*r,v+math.cos(b)*r); lo=s.H(*f(R+L*.94))
                if abs(lo-(top-6*q))<.7 and all(s.H(*f(R+L*z))<top-6*q*z+.6 for z in(.15,.35,.55,.75)): c=f(R-.4+L*.5); return s.put('ledge_stairs',c[0],c[1],a=b+PI,s=q,y=top-6*q-s.H(*c))
    def windhole(s,u,v,r=4.,h=25.): s.updraft(u,v,r,h); s.lure=1
    def updraft(s,u,v,r=3.,h=25.):
        """風穴：帆を広げると昇れる風の柱。埃と、なびく布で分かる"""
        x,z=s.w(u,v); s.Wi.append(dict(x=round(x-s.x,2),z=round(z-s.z,2),r=r,h=h)); s.life('dust',u,v,y=1.5); s.life('leaf' if 0 else 'ash',u,v,y=3); s.ground('flat',u+r+.6,v,2.2,0,2.4); s.put('wind_mark',u+r+.6,v,a=.55-s.a,tol=.7); s.put('rubble_small',u-r*.6,v+.4)
    def shelf(s,r,h=0.):
        if s.slope>3.5: s.ground('flat',0,0,r,h,e=max(3.,r*.45+s.slope*.09))
    def ledge(s,u,v,r,h=0.): s.ground('flat',u,v,r,h,e=max(2.4,r*.4+s.steep(u,v)*.07))   # 斜面のその場所だけに棚を切る
    def need(s,ok,why='場に合わない'):
        if not ok: raise Fail(why)
    def gift(s,u,v,lore=(),echo=('落とし物',),val=220,y=None):
        """見返り：残響は必ず。書き物は地方で一度ずつしか出さない（同じ文が二度出ない）"""
        s.at=(u,v,y); s.item('echo',echo[s.i%len(echo)],u,v,int(val*(1+.12*(s.i%4))),y=y)
        if s.k['mid'] or s.i%4==3 or (s.k['slope'][0]>=20 and s.i%2):      # 使える見返り：中の三角の頂は鍛え石二つ、崖は息の貝、ほかは四度に一度
            sh=s.k['slope'][0]>=20 and not s.k['mid']; s.item('charm' if sh else 'weapon','貝' if sh else '鍛え石',*((u-.9,v-.7) if y is None else (u-.3,v-.25)),'息か命が、少し伸びる' if sh else '武具を鍛える石',y=y); s.I[-1]['gear']=[s.pick(['st','st','hp']),1] if sh else ['stone',2 if s.k['mid'] else 1]
        if s.i<len(lore): s.item('lore',lore[s.i][0],*((u+.8,v+.5) if y is None else (u+.3,v+.25)),lore[s.i][1],y=y)
    def arm(s,ids):
        """武具・護符：この地方の、まだどこにも置かれていない物を一つだけ。地方の ARM={場面の名:[arsenal の id…]} から道具が呼ぶ"""
        for i in ids:
            w=ARS.get(i)
            if w and i not in ARMED and w['name'] not in s.W.named:
                u,v,y=s.at; s.item(w['kind'],w['name'],*((u-1.,v+.6) if y is None else (u-.3,v+.3)),w['text'],y=y); s.I[-1]['arm']=i; s.arms.append(i); return
    def gift_on(s,m,i=0,back=(0,0),**kw):
        q=s.seat(m,i); s.gift(*(q[:2] if q else back),**kw,**({'y':q[2]+.05} if q else {}))
    def pour(s,payload,P,lever,sec=1.5,shots=1,**kw):
        """転がす・流す仕掛け。payload boulder rock cart water。P=(u,v) の列（上から下へ）、lever=(u,v) に梃子"""
        q=[]; y0=s.W.H(s.x,s.z)
        for u,v in P: x,z=s.w(u,v); q.append([round(x-s.x,2),round(z-s.z,2),round(s.W.H(x,z)-y0+.2,2)])
        x,z=s.w(*lever); s.Me.append(dict(type='pour',x=q[0][0],z=q[0][1],p=q,payload=payload,lever=[round(x-s.x,2),round(z-s.z,2)],sec=sec,shots=shots,**kw))
    def ok(s,m,x,z,a,sc,y,tol,wet,pile=0):
        W=s.W; S_=W.size[m]; hx,hz=max(.15,S_[0]*sc*.42),max(.15,S_[2]*sc*.42); c,q=math.cos(a),math.sin(a); P=[(x+u*hx*c+v*hz*q,z-u*hx*q+v*hz*c) for u,v in((0,0),(-1,-1),(1,-1),(-1,1),(1,1),(0,-1),(0,1),(-1,0),(1,0))]; H=[W.H(*p) for p in P]; lo,hi=min(H),max(H)
        if max(abs(x),abs(z))>2500: return None
        if y is None and hi-lo>tol+.10*S_[1]*sc: return None
        j,i=W.ij(x,z)
        if not wet and y is None and H[0]<float(W.high[j,i])-.05: return None
        big=m in W.col and max(hx,hz)>.45
        if y is None and W.hit(x,z,min(hx,hz)+.2): return None
        if big:      # 道ふさぎ：大きな物は、足もとの全体を1.5mごとに見る
            u_,v_=np.meshgrid(np.linspace(-1,1,max(3,int(hx*2/1.5)+1)),np.linspace(-1,1,max(3,int(hz*2/1.5)+1))); X_,Z_=x+u_*hx*c+v_*hz*q,z-u_*hx*q+v_*hz*c
            if W.path[np.clip(((Z_+2560)/2+.5).astype(int),0,N-1),np.clip(((X_+2560)/2+.5).astype(int),0,N-1)].max()>.30: return None
        if big and y is None and not pile and any(math.hypot(u-x,v-z)<r+min(hx,hz)*.8 for u,v,r in s.foot): return None
        return lo if hi-lo>.12 else H[0]
    def put(s,/,m,u=0,v=0,a=None,s_=None,y=None,sink=0.,rx=0.,rz=0.,must=0,tol=None,wet=0,**kw):
        if y is None: sink+={'log_b':.32,'branch_1':.12}.get(m,0)*(kw.get('s') or s_ or 1.)      # 枝だけで立つ倒木は、少し土へ沈める
        lay=kw.pop('lay',0); pile=kw.pop('pile',0); sc=kw.pop('s',None) or s_ or 1.; wet=wet or s.k['deep']
        if m not in s.W.size:
            if must: raise Fail('部品が無い '+m)
            s.k.setdefault('miss',set()).add(m); return None
        S_=s.W.size[m]; tol=99 if lay else tol if tol is not None else .35+.10*max(S_[0],S_[2])*sc; a=0. if a is None else a
        for t in range(9):
            uu,vv=(u,v) if not t else (u+s.R(-.6,.6)*t*.6,v+s.R(-.6,.6)*t*.6); x,z=s.w(uu,vv); g=s.ok(m,x,z,s.a+a,sc,y,tol,wet,pile)
            if g is not None: break
        else:
            if must: raise Fail('置けない '+m)
            return None
        L_,W_=max(S_[0],S_[2])*sc,min(S_[0],S_[2])*sc
        if lay and y is None:      # 斜面に寝かせる：地面の傾きに、縦も横も合わせる（丘の肌に置く舟・板）
            b_=s.a+a; h_=lambda u_,v_: s.W.H(x+u_*math.cos(b_)+v_*math.sin(b_),z-u_*math.sin(b_)+v_*math.cos(b_)); hx_,hz_=S_[0]*sc*.4,S_[2]*sc*.4; gx_,gz_=(h_(hx_,0)-h_(-hx_,0))/(2*hx_),(h_(0,hz_)-h_(0,-hz_))/(2*hz_); rx=-math.atan(gz_)+rx; rz=math.atan(gx_)+rz; g=(h_(0,0)*2+h_(hx_,0)+h_(-hx_,0)+h_(0,hz_)+h_(0,-hz_))/6
        elif y is None and not rx and not rz and S_[1]<=2.6 and L_>=2 and L_>W_*2.1 and m not in UPRIGHT:      # 横たわる長い物は、地面の傾きに寝かせる（片端を浮かせない）
            f=lambda t: s.W.H(x+math.sin(s.a+a+(PI/2 if S_[0]>S_[2] else 0))*t,z+math.cos(s.a+a+(PI/2 if S_[0]>S_[2] else 0))*t); h1,h0=f(L_*.42),f(-L_*.42); k_=math.atan((h1-h0)/(L_*.84))
            if abs(k_)<.7: g=min(f(t)-math.tan(k_)*t for t in(-L_*.42,-L_*.2,0,L_*.2,L_*.42)); rx,rz=(0.,k_) if S_[0]>S_[2] else (-k_,0.)
        q=dict(m=m,x=round(x-s.x,2),z=round(z-s.z,2),a=round((s.a+a)%(2*PI),3)); q.update({'s':round(sc,2)} if sc!=1 else {}); q['Y']=(g if y is None else s.W.H(x,z)+y)-sink; q.update({'rx':round(rx,3)} if rx else {}); q.update({'rz':round(rz,3)} if rz else {}); q.update(kw); s.B.append(q); must and s.__dict__.setdefault('nu',[]).append(m); r=max(S_[0],S_[2])*sc*.5
        if m in s.W.col and y is None:
            if m in TREE: s.foot.append((x,z,TREE[m]*sc))      # 木は幹だけ。枝の下には物も敵も置ける
            elif r<4.5: s.foot.append((x,z,r*.8))
            else: L=max(S_[0],S_[2])*sc; w=min(S_[0],S_[2])*sc*.5; b=s.a+a+(0 if S_[2]>=S_[0] else PI/2); s.foot+=[(x+math.sin(b)*t,z+math.cos(b)*t,w) for t in np.arange(-L/2+1,L/2,2.5)]
        for f,du,dv,da in KIWA.get(m,()) if y is None and s.reg in('shio','ashi') else ():      # 物と土の間：根もとに吹き寄せた砂・落ちた藁や石・盛り土
            c_,q_=math.cos(a),math.sin(a); u2,v2=uu+(du*S_[0]*c_-dv*S_[2]*q_*-1)*sc*.5,vv+(-du*S_[0]*q_+dv*S_[2]*c_)*sc*.5; x2,z2=s.w(u2,v2); n_=f'kiwa_{f}_{s.reg}'
            if n_ in s.W.size: g2=[s.W.H(x2+i_,z2+j_) for i_ in(-.6,.6) for j_ in(-.6,.6)]; max(g2)-min(g2)<.7 and s.B.append(dict(m=n_,x=round(x2-s.x,2),z=round(z2-s.z,2),a=round((s.a+a+da)%(2*PI),3),Y=s.W.H(x2,z2)-.03))
        if S_[1]*sc>=3.9 and r>=.9 or m in s.W.lit and m not in('lantern_ground','candles','lamp_hand'): s.lure=1
        return (uu,vv)
    def foe(s,/,k,u=0,v=0,a=None,role='',y=None,tide=None,wet=0,**kw):
        if s.W.real is not None and k not in s.W.real: s.k.setdefault('nobody',set()).add(k); return None
        if k=='resident' and not kw.get('job') and not kw.get('perch'): k=s.pick(['axe','spear'])   # 仕事の無い resident は棒立ちになる。axe spear は role の言葉から仕事を選ぶ（座る・掘る・割る・漁る・眠る・見張る）
        wet=wet or s.k['deep']; d0=s.depth(u,v)
        if wet and y is None and d0>1. and k not in SWIM: k='diver' if any(k in g for g in KIN[:2]) else s.pick(['holeseal','tiderider','diver'])   # 満ち潮で頭まで沈む所には、泳ぐ体だけ
        for t in range(18):
            uu,vv=(u,v) if not t else (u+s.R(-1,1)*t*.6,v+s.R(-1,1)*t*.6); x,z=s.w(uu,vv); d=s.depth(uu,vv)
            if y is not None or (s.steep(uu,vv)<36 and (d<(6 if k in SWIM else 1.2) if wet else d<-.05) and all(math.hypot(p-x,q-z)>r+.45 for p,q,r in s.foot) and not s.W.hit(x,z,.6)): break
        else: return None
        q=dict(k=k,x=round(x-s.x,2),z=round(z-s.z,2),a=round((s.a+(a if a is not None else s.R(-PI,PI)))%(2*PI),2),role=role); q.update({'Y':s.W.H(x,z)+y} if y is not None else {}); q.update({'tide':tide} if tide else {}); q.update(kw)
        if q.get('perch') and not q.get('job'): q['job']=dict(k='cairn',at=[q['x'],q['z'],q['a']])   # 棚の番は石を積む仕事をしながら、下へ投げる
        s.F_.append(q); return (uu,vv)
    def item(s,kind,name,u=0,v=0,text='',y=None):
        x,z=s.w(u,v)
        for t in range(12):
            if y is not None or all(math.hypot(p-x,q-z)>r*.75 for p,q,r in s.foot): break
            x,z=s.w(u+s.R(-1,1)*t*.4,v+s.R(-1,1)*t*.4)
        q=dict(id=f'{s.id}_i{len(s.I)}',kind=kind,name=name,x=round(x-s.x,2),z=round(z-s.z,2)); q.update(dict(value=int(text or 200),text=f'残響 {int(text or 200)}') if kind=='echo' else dict(text=text)); q.update({'Y':s.W.H(x,z)+y} if y is not None else {}); s.I.append(q)
    def seat(s,m,i=0):
        """置いた部品 m の、立てる面 i の真ん中 (u,v,地面からの高さ)。置けていない・面が無い時は None"""
        q=next((q for q in reversed(s.B) if q['m']==m),None); P=s.W.plat.get(m) or []
        if not q or i>=len(P): return None
        p,k,a=P[i],q.get('s',1),q['a']; x=q['x']+(p['x']*math.cos(a)+p['z']*math.sin(a))*k; z=q['z']+(-p['x']*math.sin(a)+p['z']*math.cos(a))*k; c,n=math.cos(s.a),math.sin(s.a); return -x*c+z*n,x*n+z*c,q['Y']+(p['y0']+p['y1'])/2*k-s.W.H(s.x+x,s.z+z)
    def foe_on(s,m,k,i=0,**kw):
        """部品 m の立てる面 i の上に置く。面が無ければ、部品の前の地面に置く"""
        q=s.seat(m,i)
        if q: return s.foe(k,q[0],q[1],y=q[2]+.03,**kw)
        b=next((b for b in reversed(s.B) if b['m']==m),None); c,n=math.cos(s.a),math.sin(s.a); return s.foe(k,*((-b['x']*c+b['z']*n,b['x']*n+b['z']*c+2.) if b else (0,2)),**kw)
    def life(s,/,k,u=0,v=0,**kw):
        if k in('smoke','fire','steam','spark') and s.depth(u,v)+(-kw.get('y',0))>.45: return      # 満ち潮で沈む所に火は焚けない
        if k=='smoke': kw['s']=round(max(kw.get('s',.7),kw.get('h',9)/9),2)      # 煙は玉16個。高さの1/9より細いと玉が離れて、画では見えない
        if k=='flag' and 'y' not in kw and kw.get('h',0)>2.4:      # S.life('flag',u,v,w=幅,h=竿の高さ)：life.js の h は布の丈なので、竿の高さは y に移し、竿を立てる
            top=kw['h']; kw['h']=round(kw.get('w',1.2)*.72,2); pole,b0=min(top,6.5),0.
            if top>6.6:      # 建物の上の旗：いちばん近い高い床から竿を立てる。床が無ければ地面から6.5m
                L=[(math.hypot(q_[0]-u,q_[1]-v)-.35*q_[2],q_) for m_ in {q['m'] for q in s.B} for i_ in range(len(s.W.plat.get(m_) or [])) for q_ in [s.seat(m_,i_)] if q_ and q_[2]>3 and math.hypot(q_[0]-u,q_[1]-v)<6]
                if L: _,(u,v,b0)=min(L); pole=3.4
            kw['y']=round(b0+pole-.1,2); s.put('height_post',u,v,s=pole/2.05,y=b0-.05)
        x,z=s.w(u,v); kw.update({'a':round(s.a+kw['a'],3)} if 'a' in kw else {}); s.L.append(dict(k=k,x=round(x-s.x,2),z=round(z-s.z,2),**kw)); s.lure=s.lure or k in('smoke','fire','flag') or bool(k in('gull','crow') and kw.get('fly'))
    def light(s,u,v,y=1.2,r=8,c=(1,.52,.2)): x,z=s.w(u,v); s.Lt.append(dict(x=round(x-s.x,2),z=round(z-s.z,2),y=y,r=r,c=list(c)))
    def mech(s,/,type,u=0,v=0,**kw): x,z=s.w(u,v); kw['a']=round(s.a+kw.get('a',0),3); s.Me.append(dict(type=type,x=round(x-s.x,2),z=round(z-s.z,2),**kw))
    def spy(s):
        """外から見えるか：八方の22m（中の三角は34m）先に立って、敵が一人でも見える向きの数。少なければ、最後の一人を、見える所へ動かす（オーナーの決まり：見える物は全て敵）"""
        R=34 if s.k['mid'] else 22; P=[(math.sin(b)*R,math.cos(b)*R) for b in np.arange(8)*PI/4]; big=[(q['x']+s.x,q['z']+s.z,max(s.W.size[q['m']][0],s.W.size[q['m']][2])*q.get('s',1)*.36,q['Y']+s.W.size[q['m']][1]*q.get('s',1)*.85) for q in s.B if q['m'] in s.W.size and q['m'] not in TREE and min(s.W.size[q['m']][0],s.W.size[q['m']][2])*q.get('s',1)>1.8 and s.W.size[q['m']][1]*q.get('s',1)>1.8]
        E=[(s.x+a,s.W.H(s.x+a,s.z+b)+2.6,s.z+b) for a,b in P]
        def sees(e,x,y,z):
            d=math.hypot(x-e[0],z-e[2]); u=np.linspace(.04,.96,14); xx,zz,yy=e[0]+(x-e[0])*u,e[2]+(z-e[2])*u,e[1]+(y-e[1])*u; h=s.W.h[np.clip(((zz+2560)/2+.5).astype(int),0,N-1),np.clip(((xx+2560)/2+.5).astype(int),0,N-1)]
            return bool((h<yy).all()) and not any((np.hypot(xx-a,zz-b)<r)[(yy<t)].any() for a,b,r,t in big)
        pos=lambda q:(s.x+q['x'],q.get('Y',s.W.H(s.x+q['x'],s.z+q['z']))+1.3,s.z+q['z'])
        V=[{k for k,e in enumerate(E) if sees(e,*pos(q))} for q in s.F_]; s.seen8=len(set().union(*V)) if V else 0
        if s.seen8>=5 or not s.F_: return
        best=(s.seen8,None); mv=next((q for q in reversed(s.F_) if 'Y' not in q and not q.get('perch') and not q.get('job') and not q.get('path')),None)
        if mv is None: return
        o=dict(mv); rest=set().union(*[v for v,q in zip(V,s.F_) if q is not mv]) if len(V)>1 else set()
        for rr in((8,12) if not s.k['mid'] else (9,18)):
            for b in np.arange(8)*PI/4+.2:
                x,z=s.x+math.sin(b)*rr,s.z+math.cos(b)*rr; j,i=s.W.ij(x,z)
                if math.hypot(s.W.H(x+1.5,z)-s.W.H(x-1.5,z),s.W.H(x,z+1.5)-s.W.H(x,z-1.5))/3>.68 or float(s.W.high[j,i])>s.W.H(x,z)+.4 or any(math.hypot(p-x,q-z)>.01 and math.hypot(p-x,q-z)<r+.6 for p,q,r in s.foot) or s.W.hit(x,z,.6): continue
                mv.update(x=round(x-s.x,2),z=round(z-s.z,2),a=round(b%(2*PI),2)); k=len(rest|{k for k,e in enumerate(E) if sees(e,*pos(mv))})
                if k>best[0]: best=(k,dict(mv))
        mv.update(best[1] or o); s.seen8=best[0]
        if best[1]: mv['role']='外を見張る' if body(mv['k'])=='soldier' else mv['role']
    def undo(s):
        for sl,h in reversed(s.und): s.W.h[sl]=h
    def fair(s):   # 枠：区画の数、300m の大きい種類、120m の体
        W=s.W; c=collections.Counter((int((s.x+q['x']+2560)//32),int((s.z+q['z']+2560)//32)) for q in s.B)
        if any(W.c32[k]+v>120 for k,v in c.items()): raise Fail('32m区画が120を超える')
        if W.cell[int((s.x+2560)//256),int((s.z+2560)//256)]+len(s.B)>900: raise Fail('256m区画が900を超える')
        b={q['m'] for q in s.B if W.big(q['m'],q.get('s',1))}; near={m for x,z,m in W.bigs if abs(x-s.x)<300 and abs(z-s.z)<300}
        if b-near and len(b|near)>max(25,len(near)): raise Fail('大きい部品が25種を超える')
        near=[body(k) for x,z,k in W.F if math.hypot(x-s.x,z-s.z)<120]; have=set(near); free=max(0,3-len(have))   # 近くの体の種類に合わせる：似た体が近くに居れば、その体で同じ役をやる。人数が枠を超えたら後ろから減らす
        deepq=lambda q:'Y' not in q and float(W.high[W.ij(s.x+q['x'],s.z+q['z'])])-W.H(s.x+q['x'],s.z+q['z'])>1. and not s.k.get('roam')
        for q in list(s.F_):
            if body(q['k']) in have: continue
            if deepq(q) and len(have)>=3:      # 満ち潮で頭まで沈む所は、泳ぐ体だけ。合う体が枠に無ければ置かない
                c=[k for k in have if k in SWIM]
                if c: q['k']=c[int(s.rng.integers(len(c)))]
                else: s.F_.remove(q)
                continue
            if free and len(have)<3: have.add(body(q['k'])); continue
            if q.get('job'): continue
            g=next((g for g in KIN if q['k'] in g),()); wt=s.depth(*(0,0))>.2; c=[k for k in g if body(k) in have and (wt or k not in('diver','ama','holeseal','sumi'))]   # 乾いた所の役を、水の者に替えない
            if c: q['k']=c[int(s.rng.integers(len(c)))]
        want=len(s.F_); n75=sum(math.hypot(x-s.x,z-s.z)<75 for x,z,k in W.F); big=sum(k in FAR or k.startswith('boss') for x,z,k in W.F if math.hypot(x-s.x,z-s.z)<120)   # 動く体は75m以内で8人（兵は60〜64mより先で描かれない）、遠くでも描かれる大きな体は120m以内で2人（描画の班 2026-12-23）
        F=[]
        for q in s.F_:
            if q['k'] in FAR: big+=1
            if len(F)+n75<8 and not (q['k'] in FAR and big>2): F.append(q)
        s.F_=F
        if want and not F: raise Fail('敵の枠が無い')
        k=set(near)|{body(q['k']) for q in s.F_}
        if s.F_ and (len(k)>max(3,len(set(near))) ): raise Fail('敵の体が枠を超える')
    def out(s):
        y0=s.W.H(s.x,s.z); Y=lambda L:[dict({k:v for k,v in q.items() if k!='Y'},**({'y':round(q['Y']-y0,2)} if 'Y' in q else {})) for q in L]; R=max([math.hypot(q['x'],q['z']) for q in s.B+s.F_] or [10]); o=dict(id=s.id,kind='fill',sc=s.k['name'],x=round(s.x,1),z=round(s.z,1),r=int(min(30,max(10,R+2))) if s.B else 4,level=s.lv,build=Y(s.B),foes=Y(s.F_),items=Y(s.I)); o.update({'nushi':sorted(set(s.__dict__['nu']))} if s.__dict__.get('nu') else {}); o.update({k:v for k,v in(('life',s.L),('lights',s.Lt),('mech',s.Me),('wind',s.Wi)) if v}); return o
def earth(h,q,j0,i0,path=None):
    """整地を一つ当てる。pack_world も同じ式を使う（道は動かさない）"""
    J,I=np.mgrid[j0:j0+h.shape[0],i0:i0+h.shape[1]]; d=np.hypot(I*2-2560-q['x'],J*2-2560-q['z']); t=np.clip((d-q['r'])/q['e'],0,1) if q['k']=='flat' else np.clip(d/(q['r']+q['e']*.5),0,1); w=1-t*t*(3-2*t)
    if path is not None: w=w*np.clip(1-path*2.2,0,1)
    return h+np.clip((q['h']-h)*w,-10,10) if q['k']=='flat' else h+q['h']*w      # 崖で棚を切る時も、切る・盛るは10mまで
def tsugi():
    """build/world_tsugi.npz を書く：元の地面（world.npz か、山の班の world_yama.npz）に、全部の *_ume.json の整地を当てた物。始まりの島は1cmも動かさない"""
    w=dict(np.load(base())); import uneri; reg=unpack(ROOT+'/game/assets/world/region.bin').reshape(8,641,641)[:6].argmax(0); low=np.kron(w['low'],np.ones((4,4))); low=np.pad(low,((0,max(0,N-low.shape[0])),(0,max(0,N-low.shape[1]))),'edge')[:N,:N]; h=uneri.apply(w['h'].astype(np.float64),w['path'].astype(np.float32),np.kron(reg,np.ones((4,4),np.uint8))[2:N+2,2:N+2],low,ROOT); n=ground_all(h,w['path'].astype(np.float32)); sl=np.s_[(1700+2560)//2:(2260+2560)//2+1,(-1340+2560)//2:(-1000+2560)//2+1]; h[sl]=w['h'][sl]; w['h']=h.astype(w['h'].dtype); f=ROOT+'/build/world_tsugi'; np.savez_compressed(f+'_t.npz',**w); os.replace(f+'_t.npz',f+'.npz'); print('整地',n,'か所　動いた所',int((np.abs(h-np.load(base())['h'])>.05).sum())*4,'m2 →',f+'.npz'); import teire; teire.uki(np.asarray(w['h'],float))      # 浮いた部品は、ここで地面へ下ろす
def nushi(root=ROOT):
    """主役の検査：場面の芯の部品（must=1 で置いた物。nushi に書いてある）が、書き出した場面に残っているか。一つでも欠ければ止める（--all の最後と --tsugi の頭で必ず通る）"""
    bad=[]; n=0
    for f in sorted(glob.glob(root+'/design/regions/*_ume.json')):
        for q in json.load(open(f)).get('sites',[]):
            if not q.get('nushi'): continue
            n+=1; m=[k for k in q['nushi'] if k not in {b['m'] for b in q.get('build') or []}]
            if m: bad.append((q['id'],q.get('sc'),m))
    print(f'主役の検査　調べた場面 {n}　主役の無い場面 {len(bad)}')
    if bad: print('止めた：主役の無い場面がある',bad[:20]); sys.exit(4)
def ground_all(h,path,root=ROOT):
    """*_ume.json の整地を、2m の地面へ全部当てる"""
    n=0
    for f in sorted(glob.glob(root+'/design/regions/*_ume.json')):
        for q in json.load(open(f)).get('ground',[]):
            R=q['r']+q['e']; i0,i1,j0,j1=[min(max(int(round((v+2560)/2)),0),N-1) for v in(q['x']-R,q['x']+R,q['z']-R,q['z']+R)]; sl=np.s_[j0:j1+1,i0:i1+1]; h[sl]=earth(h[sl],q,j0,i0,path[sl]); n+=1
    return n
GAP=dict(shimo=38)      # 空きとみなす距離(m)。書いていない地方は46
ROAM=['列','獣の追い','一人の強い者','大きな者','地方の者','渡しの者','獣と亡骸']   # 物の要らない、歩く出会い（tools/deai.py 敵の班）
def roam(W,reg,X_,Z_,rng,n,lv,gap=42):
    """場面と場面の間を歩く者たち。場面を置き終えた後、敵の居ない所へ、道か等高線に沿って歩かせる"""
    from scipy.spatial import cKDTree
    from deai import deai,NAMES as DN
    D=cKDTree(np.array([p[:2] for p in W.F],float)).query(np.c_[X_,Z_])[0]; used=collections.defaultdict(list); out=[]; K=dict(name='',deep=1,roam=1); L=[q for q in ROAM if q in DN[reg]]
    for t in rng.permutation(len(X_)):
        x,z=float(X_[t]),float(Z_[t])
        if D[t]<gap or SHIMA(x,z): continue
        j,i=W.ij(x,z)
        if W.sl0[j,i]>27 or W.high[j,i]-W.h[j,i]>.8: continue
        s=Scene(W,dict(K),x,z,int(rng.integers(1<<31)),reg,f'r{n}'); s.lv=lv
        for nm in sorted((q for q in L if all(math.hypot(x-a,z-b)>=500 for a,b in used[q]) and (q!='渡しの者' or s.dwater<14)),key=lambda q:(len(used[q]),rng.random()))[:4]:
            best=None
            for u in range(10):   # 歩ける道（傾き30度まで・水に入らない）が取れる向きを探す
                a=s.road+rng.uniform(-.3,.3) if u<2 and s.droad<25 else s.water if nm=='渡しの者' else s.up+PI/2*(1 if u%2 else -1)+rng.uniform(-.5,.5) if u<7 else rng.uniform(-PI,PI); F=deai(nm,reg,0.,0.,float(a),int(rng.integers(9999))); P=[q[:2] for f in F for q in (f.get('path') or (f.get('job') or {}).get('path') or [[f['x'],f['z']]])]+[[f['x'],f['z']] for f in F]
                bad=sum(W.sl0[W.ij(x+a_,z+b_)]>31 or (W.high[W.ij(x+a_,z+b_)]-W.h[W.ij(x+a_,z+b_)]>.7 and nm!='渡しの者') for a_,b_ in P)/len(P)
                if bad<=.06: best=F; break
            if not best or any(W.real is not None and f['k'] not in W.real for f in best): continue
            s.F_=[dict(f) for f in best]; k0=[f['k'] for f in best]
            try: s.fair()
            except Fail: continue
            if len(s.F_)<min(2,len(best)): continue
            s.k['name']='歩：'+nm; s.und=[]; used[nm].append((x,z)); n+=1; out.append(s); W.F+=[(x+f['x'],z+f['z'],f['k']) for f in s.F_]; q_=np.array([(x+f['x'],z+f['z']) for f in s.F_]); D=np.minimum(D,np.hypot(X_[:,None]-q_[None,:,0],Z_[:,None]-q_[None,:,1]).min(1)); break
    print('  歩く出会い',len(out),dict(collections.Counter(s.k['name'][2:] for s in out)),'敵',sum(len(s.F_) for s in out)); return out
def fits(k,W,j,i):
    b=lambda v,r:r is None or r[0]<=v<=r[1]
    return b(W.sl0[j,i],k['slope']) and b(W.h[j,i],k['h']) and b(W.dw[j,i]*2,k['water']) and b(W.dp[j,i]*2,k['road'] or (min(10,k['r']*.65),1e9)) and b(W.cl[j,i],k['steep']) and b(W.rel[min(j//2,1280),min(i//2,1280)],k['relief']) and (k['deep'] or W.h[j,i]>W.high[j,i]+.25)
def seen_from(W,x,z,a=None,far=130.):
    """その点（目の高さ2.6m）から見える目当て。a を渡すと、その向きの視野84度だけ"""
    if len(W.C)!=getattr(W,'_n',0): W._n=len(W.C); W._T=np.array(W.C,float); W._y=np.array([W.H(*p)+4.5 for p in W.C])
    d=np.hypot(W._T[:,0]-x,W._T[:,1]-z); o=[]; e=W.H(x,z)+2.6
    for q in np.nonzero((d>14)&(d<far))[0]:
        if a is not None and abs(math.remainder(math.atan2(W._T[q,0]-x,W._T[q,1]-z)-a,2*PI))>.733: continue
        u=np.linspace(3/d[q],1-3/d[q],int(d[q]/4)+3); xx,zz=x+(W._T[q,0]-x)*u,z+(W._T[q,1]-z)*u
        if (W.h[np.clip(((zz+2560)/2+.5).astype(int),0,N-1),np.clip(((xx+2560)/2+.5).astype(int),0,N-1)]<=e+(W._y[q]-e)*u+.2).all(): o.append(q)
    return o
def run(regs,opt):
    global REG
    from scipy.spatial import cKDTree
    W=World(opt['game'],regs=regs); out={}; lv={r['id']:r.get('level',2) for r in json.load(open(ROOT+'/design/world.json'))['regions']}
    for reg in regs:
        REG=reg; KIND.clear(); mod=importlib.reload(sys.modules[reg]) if reg in sys.modules else importlib.import_module(reg); [KIND.pop(n) for n in [n for n,k in KIND.items() if k['f'].__module__ in NAMES and k['f'].__module__!=reg]];   # 別の地方の書き物から道具だけ借りた時に、その場面まで混ざらないように
        ARM=getattr(mod,'ARM',{}); ARMED.clear(); K={n:k for n,k in KIND.items() if not k['mid']}; MID=[k for k in KIND.values() if k['mid']]; rng=np.random.default_rng(opt['seed']+sum(map(ord,reg))); gap0=opt['gap'] or GAP.get(reg,46); used=collections.defaultdict(list); S_=[]; why=collections.Counter(); n=0
        jj,ii=np.nonzero((W.reg==NAMES.index(reg))&(W.h[::4,::4]>.3)); o=rng.permutation(len(jj)); X_=ii*8.-2560; Z_=jj*8.-2560; D=cKDTree(np.array([p[:2] for p in W.F]+W.P+W.C,float)).query(np.c_[X_,Z_])[0]
        def place(k,x,z):
            nonlocal n,D
            s=Scene(W,k,x,z,int(rng.integers(1<<31)),reg,n,len(used[k['name']])); s.lv=lv.get(reg,2)
            try:
                k['f'](s)
                if len(s.B)<3: raise Fail('物が三つ置けない')
                if not s.lure: raise Fail('遠くからの誘いが無い（高さ4m以上で太さのある物・煙・火・旗・灯・飛ぶ鳥のどれか）')
                if not s.I and not s.Wi and not any(m['type'] in('zip','ride') for m in s.Me): raise Fail('見返り（品）が無い')
                s.fair(); s.spy(); s.arm(ARM.get(k['name'],[])); ARMED.update(s.arms)
            except Fail as e: s.undo(); why[k['name']+'：'+str(e)]+=1; return None
            n+=1; used[k['name']].append((x,z)); S_.append(s); W.C.append((x,z)); q_=np.array([(x+q['x'],z+q['z']) for q in s.F_+s.I]+[(x,z)]); D=np.minimum(D,np.hypot(X_[:,None]-q_[None,:,0],Z_[:,None]-q_[None,:,1]).min(1)); [W.mark(q['m'],x+q['x'],z+q['z'],q.get('s',1)) for q in s.B]; W.F+=[(x+q['x'],z+q['z'],q['k']) for q in s.F_]; return s
        # 中の三角：120m以内に、目の高さを越えて眺めを塞ぐ物（地面で11m以上、または高さ9m以上の大きな物）が無い、平らな所から先に埋める
        if MID:
            from scipy.ndimage import maximum_filter; g=W.h[::4,::4]; op=(maximum_filter(g,29)-g<11)|(maximum_filter(g,17)-g<6.5)   # 112m 以内に11m、かつ 64m 以内に6.5m の盛り上がりが無ければ「塞がっていない」
           
            for a,b,_,_ in W.tall: q=np.hypot(X_-a,Z_-b)<85; op[jj[q],ii[q]]=0
            CS=np.array(W.C); O=[t for t in o if op[jj[t],ii[t]]]; no=len(O)
            for t in O:
                x,z=float(X_[t]),float(Z_[t]); j,i=W.ij(x,z)
                if not op[jj[t],ii[t]] or SHIMA(x,z) or max(abs(x),abs(z))>2420 or opt['only'] and S_: continue
                near=np.hypot(CS[:,0]-x,CS[:,1]-z).min(); c=[k for k in MID if near>k['mid']+13 and W.dp[j,i]*2>k['mid']*.75 and (not opt['only'] or k['name']==opt['only']) and fits(k,W,j,i) and all(math.hypot(x-a,z-b)>=500 for a,b in used[k['name']])]; c.sort(key=lambda k:(len(used[k['name']]),rng.random()))
                if any(place(k,x,z) for k in c[:4]): op[jj,ii]&=np.hypot(X_-x,Z_-z)>=108
            print(f'== {reg}　中の三角 {len(S_)}　眺めの塞がらない所 {no*64/1e6:.2f}km2 → {op[jj,ii].sum()*64/1e6:.2f}km2',{k:len(v) for k,v in used.items() if v}); W.derive()
        nm=len(S_)
        for gap in(gap0+14,gap0,gap0-8):
            for t in o:
                if opt['only'] and S_: break
                x,z=float(X_[t]+rng.uniform(-3,3)),float(Z_[t]+rng.uniform(-3,3))
                if D[t]<gap or max(abs(x),abs(z))>2460 or SHIMA(x,z): continue
                if gap>gap0-8 and len(seen_from(W,x,z))>2: why['もう三つ見えている']+=1; continue      # 一度に見せるのは一つか二つ。最後の段だけは、空きを埋める方を取る
                j,i=W.ij(x,z); c=[k for k in K.values() if (not opt['only'] or k['name']==opt['only']) and fits(k,W,j,i) and all(math.hypot(x-a,z-b)>=500 for a,b in used[k['name']])]
                if not c: why['合う場面が無い']+=1; continue
                c.sort(key=lambda k:(len(used[k['name']])/k['weight'],rng.random()))
                for k in c[:8]:
                    if place(k,x,z): break
        if opt['max']<1: keep=set(range(nm))|set(nm+int(q) for q in rng.permutation(len(S_)-nm)[:int((len(S_)-nm)*opt['max'])]); [s.undo() for q,s in reversed(list(enumerate(S_))) if q not in keep]; S_=[s for q,s in enumerate(S_) if q in keep]
        if not opt['only']: S_+=roam(W,reg,X_,Z_,rng,n,lv.get(reg,2))
        T=np.array([(s.x,W.H(s.x,s.z)+4.5,s.z) for s in S_ if s.B]+[(q['x'],q['y']+5,q['z']) for q in W.sites]); see=0   # 次への目線：そこに立って 45〜300m の間に見えている目当て
        for s in S_:
            e=(s.x,W.H(s.x,s.z)+1.7,s.z); d=np.hypot(T[:,0]-e[0],T[:,2]-e[2]); s.sees=0
            for q in np.argsort(d):
                if d[q]<45: continue
                if d[q]>300 or s.sees>2: break
                u=np.linspace(.04,.97,int(d[q]/4)+2); xx,zz,yy=[e[c]+(T[q,c]-e[c])*u for c in(0,2,1)]; s.sees+=bool((W.h[np.clip(((zz+2560)/2).astype(int),0,N-1),np.clip(((xx+2560)/2).astype(int),0,N-1)]<yy+.3).all())
            see+=s.sees>0
        q8=[getattr(s,'seen8',0) for s in S_ if s.B]; print('  外から敵が見える向き（8つのうち）　平均 %.1f　5つ以上 %.0f%%　0 が %.0f%%'%(np.mean(q8),np.mean(np.array(q8)>=5)*100,np.mean(np.array(q8)==0)*100)) if q8 else None
        J=dict(id=reg,fill=1,note='tools/fill.py が書く。手で直さない（場面は tools/fill/%s.py）'%reg,ground=[q for s in S_ for q in s.Gr],sites=[s.out() for s in S_]); c=collections.Counter(s.k['name'] for s in S_ if s.B)
        print(f'== {reg}　場面 {sum(c.values())}（種類 {len(c)}/{len(K)}）　物 {sum(len(s.B) for s in S_)}　敵 {sum(len(s.F_) for s in S_)}　品 {sum(len(s.I) for s in S_)}　整地 {len(J["ground"])}　次が見える {see}/{len(S_)}'); print('  ','　'.join(f'{k} {v}' for k,v in c.most_common()),'\n   置けなかった',why.most_common(16)); [print('  ',t,sorted(m)) for t,q in(('無い部品','miss'),('体の無い敵','nobody')) for m in[{m for k in K.values() for m in k.get(q,())}] if m]
        out[reg]=S_
        if opt['only']: print(json.dumps(J['sites'][:1],ensure_ascii=False)[:3000]); continue
        f=ROOT+f'/design/regions/{opt["out"] or reg+"_ume"}.json'; json.dump(J,open(f+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(f+'.t',f)
    return W,[s for q in out.values() for s in q]
def look(W,n=2400):
    """どこに立っても退屈しないか。平ら：半径15mの高低差4m未満で、高さ1.5m以上の物も15m以内に無い所。一目：でたらめな向きの視野84度・130m以内に見える目当ての数（一つか二つが良い）。現れる：前へ60m動くと、今は見えない目当てが新しく見える割合"""
    import uneri
    G=[];O=[]
    for f in ume():
        J=json.load(open(f)); G+=J.get('ground',[])
        for s in J['sites']:
            if s.get('build'): W.C.append((s['x'],s['z'])); O+=[(s['x']+b['x'],s['z']+b['z']) for b in s['build'] if W.size.get(b['m'],[0,0,0])[1]*b.get('s',1)>=1.5]
    for f in glob.glob(ROOT+'/design/regions/*.json'):
        if not f.endswith('_ume.json'): O+=[(s['x']+b.get('x',0),s['z']+b.get('z',0)) for s in json.load(open(f)).get('sites',[]) for b in s.get('build',[]) if W.size.get(b['m'],[0,0,0])[1]*b.get('s',1)>=1.5]
    ground_all(W.h,W.path); from scipy.spatial import cKDTree; T=cKDTree(np.array(O)); fl=uneri.flat(W.h); rng=np.random.default_rng(5); Z=collections.defaultdict(list); R=collections.defaultdict(list); k=0
    for s in [s for f in ume() for s in json.load(open(f))['sites']]: [W.mark(b['m'],s['x']+b['x'],s['z']+b['z'],b.get('s',1)) for b in s.get('build',[])]
    pk=W.h[::8,::8]; from scipy.ndimage import maximum_filter; P_=np.argwhere((maximum_filter(pk,25)==pk)&(pk>45)); TL=np.array([(a,b,c) for a,b,c,_ in W.tall]+[(q[1]*16.-2560,q[0]*16.-2560,30.) for q in P_]); TY=np.array([W.H(a,b)+c*.8 for a,b,c,_ in W.tall]+[pk[q[0],q[1]]-1 for q in P_])
    while k<n:
        x,z=rng.uniform(-2450,2450,2); j,i=W.ij(x,z)
        if W.h[j,i]<.8 or W.sl[j,i]>38: continue
        k+=1; a=float(rng.uniform(-PI,PI)); A=set(seen_from(W,x,z,a)); x2,z2=x+math.sin(a)*60,z+math.cos(a)*60; B=set(seen_from(W,x2,z2,a)) if abs(x2)<2500 and abs(z2)<2500 else A; f=fl[j,i]<4; v=(f,f and T.query((x,z))[0]>15,len(A)==0,1<=len(A)<=2,len(A)>2,len(A),bool(B-A)); q=NAMES[int(W.reg[int((z+2560)/8),int((x+2560)/8)])]; R[q].append(v); R['全部'].append(v)
        if not A:      # 一目に何も無い時：遠くに高い物が見える（遠望）／前が塞がり60m進むと現れる（曲がり角）／現れる／振り向けばある／どれでもない（ただの空き）
            e=W.H(x,z)+2.6; tt=np.arange(6,70,4.); wall=(np.array([W.H(x+math.sin(a)*d,z+math.cos(a)*d) for d in tt])>e+tt*.06).any(); D=np.hypot(TL[:,0]-x,TL[:,1]-z); an=np.abs((np.arctan2(TL[:,0]-x,TL[:,1]-z)-a+PI)%(2*PI)-PI); far=False
            for m_ in np.nonzero((D>130)&(D<1400)&(an<.733)&(TL[:,2]>=14))[0][:60]:
                u=np.linspace(.01,.985,int(D[m_]/7)); xx,zz=x+(TL[m_,0]-x)*u,z+(TL[m_,1]-z)*u; far=(W.h[np.clip(((zz+2560)/2+.5).astype(int),0,N-1),np.clip(((xx+2560)/2+.5).astype(int),0,N-1)]<=e+(TY[m_]-e)*u+.3).all()
                if far: break
            Z[q].append('遠望' if far else '曲がり角' if wall and B else '進めば現れる' if B else '振り向けばある' if seen_from(W,x,z) else 'ただの空き')
    print('一目に何も無い所の中身（全体に対する割合）'); [print('%-5s '%q,'　'.join(f'{k} {100*v/len(R[q]):.0f}%' for k,v in collections.Counter(Z[q]).most_common())) for q in NAMES if Z[q]]
    print('所　地面が平ら　平らで物も無い　一目に 0 / 1〜2 / 3つ以上　平均　60m進むと新しく現れる'); [print('%-5s %5.0f%% %9.0f%% %10.0f%% %4.0f%% %4.0f%% %9.1f %11.0f%%'%(q,*(m:=np.array(R[q],float).mean(0))[:5]*100,m[5],m[6]*100)) for q in NAMES+['全部'] if R[q]]
def measure(game):
    W=World(game,False); F,P,C=[p[:2] for p in W.F],list(W.P),list(W.C)
    for f in ume():
        if '_michi_' in f: continue
        for s in json.load(open(f))['sites']: C.append((s['x'],s['z'])); F+=[(s['x']+q['x'],s['z']+q['z']) for q in s.get('foes',[])]; P+=[(s['x']+q['x'],s['z']+q['z']) for q in s.get('items',[])]
    look(W)
    F,A=np.array(F),np.array(F+P+C); rng=np.random.default_rng(3); T=collections.defaultdict(list); k=0
    while k<6000:
        x,q=rng.uniform(-2450,2450,2); j,i=int((q+2560)/2),int((x+2560)/2)
        if W.h[j,i]<.8: continue
        k+=1; r=NAMES[int(W.reg[int((q+2560)/8),int((x+2560)/8)])]; mt=(W.sl[max(0,j-30):j+31,max(0,i-30):i+31]>30).mean()>.3; a=rng.uniform(0,6.283); t=np.linspace(0,120,25)[:,None]; L=np.hstack([x+np.sin(a)*t,q+np.cos(a)*t]); m=lambda B:(np.hypot(L[:,None,0]-B[None,:,0],L[:,None,1]-B[None,:,1]).min(0)<25).sum() if len(B) else 0; v=(m(A[np.hypot(A[:,0]-x,A[:,1]-q)<150]),m(F[np.hypot(F[:,0]-x,F[:,1]-q)<150])); T[r].append(v); T['全部'].append(v); mt and T['山'].append(v)
    print('所　走って何も無い　走って敵なし　出会う数'); [print('%-5s %4.0f%% %4.0f%% %5.1f'%(n,(np.array(T[n])[:,0]==0).mean()*100,(np.array(T[n])[:,1]==0).mean()*100,np.array(T[n])[:,0].mean())) for n in NAMES+['山','全部'] if T[n]]
if __name__=='__main__':
    A=sys.argv[1:]; g=lambda n,d=None:next((b for a,b in zip(A,A[1:]) if a==n),d); opt=dict(game=g('--game',ROOT+'/game'),max=float(g('--max',1)),seed=int(g('--seed',7)),gap=float(g('--gap',0)),only=g('--try'),out=g('--out'))
    if '--nushi' in A: nushi(); sys.exit()
    if '--tsugi' in A: nushi(); tsugi(); sys.exit()
    if '--measure' in A: measure(opt['game']); sys.exit()
    W,S=run(['kuro','oto','sake','shimo','ashi','shio'] if '--all' in A else [a for a in A if a in NAMES],opt)   # --all は六つの地方を一つの世界の上で順に置くので、境で重ならない
    if '--all' in A: nushi()
    if g('--view'): import fill_view; fill_view.sheet(W,S,g('--view'),[int(q) for q in A[A.index('--view')+2:] if q.isdigit()])
