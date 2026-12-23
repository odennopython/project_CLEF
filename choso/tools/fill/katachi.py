#!/usr/bin/env python3
"""葦・白塩・黒砂の道と野に、空へ抜ける『形』を置く。煙に頼らない目当て（煙は数えずに選ぶ）。miseru.py の後、--tsugi の前に回す。
  python tools/fill/katachi.py [shio ashi kuro] [--num 60]    →  design/regions/<地方>_kata_ume.json
置く所は、道と野の点から30〜60m先に、形と敵の一組が見える所を一番多く増やす順（組は kumi.py）。場面の作り方は design/regions/yama_src/saki.py（山の班）に倣う。同じ形は 260m 以内に二つ置かない。
一つの形に、一つの訳（誰が、何のために立てたか）と、そばの小さな証拠を付ける。形は10種以上で回す。"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..'); sys.argv+=['--kemurinashi']      # mieru.See は、この印があると煙を目当てに数えない
sys.path[:0]=[ROOT+'/design/regions/yama_src',HERE,ROOT+'/tools']
import saki as A, math; PI=math.pi; K=A.K; K.clear(); kata=A.kata
def lone(S,*L,u=2.2,v=2.8,**k): S.foe(S.turn(L),u*(1 if S.i%2 else -1),v,**k)
def cue(S,*L,u=3.,v=1.2): m=S.turn(L); S.put(m,-u*(1 if S.i%2 else -1),v,a=S.R(0,6))
# ── 白塩・葦・黒砂で共に使う形（顔ぶれと証拠は土地と順で変わる）──
@kata('三本束ねの風の印',6,only='shio')
def _(S): S.put('wind_mark_b',0,0,a=S.R(-.2,.2),s=S.R(1.25,1.45),must=1,tol=1.6); lone(S,'spear','archer','axe',a=PI,role='布の向きで風を読み、下の者へ手で知らせる'); cue(S,'stool_pair','pack','rope_coil','tally_post'); S.life('crow' if S.reg!='shio' else 'gull',0,0,n=5,fly=1,R=8,up=11)
@kata('骨の風車の塚',6,only='kuro')
def _(S): S.put('wind_mark_c',0,0,a=S.R(-.2,.2),s=S.R(1.25,1.45),must=1,tol=1.6); lone(S,'mourner','monk','axe',a=PI,role='塚へ骨を一本足し、風車が回るのを待つ'); cue(S,'bones','flower_dry','candles','bell_hand'); S.put('cairn',2.6,-1.8,s=.8)
@kata('傾いた物見',7,only='ashi')
def _(S): S.put('watch_wood_b',0,0,a=S.R(0,6),s=S.R(1.2,1.4),must=1,tol=1.7); lone(S,'axe','spear','resident',a=-2.4,role='落ちた梯子を立て直そうとしている'); S.put('ladder_fallen',2.4,2.6,a=S.R(0,6)); cue(S,'bedroll','lamp_broken','arrows_ground','oke_broken')
@kata('崩れた見張り塔',8,only='kuro')
def _(S): S.put('watch_ruin_b',0,-.6,a=S.R(-.3,.3),s=S.R(.95,1.1),must=1,tol=1.9); lone(S,'elite','archer','spear',v=4.,a=0,role='塔の口に立ち、来る者を数える'); cue(S,'rubble_small','helm_spear','firewood','grave_ringstone',v=2.4); S.life('crow',0,0,n=6,fly=1,R=9,up=13)
@kata('陣の幟の列',7,only='kuro')
def _(S): [S.put('banner_c',(k-1)*2.6,(k%2)*.8,a=S.R(-.12,.12),s=(1.9,2.2,1.6)[(k+S.i)%3],must=k==1,tol=1.5) for k in range(3)]; lone(S,'spear','elite','axe',a=0,role='倒れた幟の跡に立ち、列の穴を埋めている'); cue(S,'shield_broken','arrows_ground','helm_spear','flag_folded')
# ── 白塩 ──
@kata('立てた顎の骨',8,only='shio')
def _(S): S.put('whale_jaw_gate',0,0,a=S.R(-.2,.2),s=S.R(1.4,1.6),must=1,tol=2.2); lone(S,'monk','mourner','saltstatue',v=3.4,a=PI,role='骨の門の下で、海の名を呼ぶ'); cue(S,'flower_shell','shell_row','candles','whale_vert'); S.life('gull',0,0,n=5,fly=1,R=9,up=12)
@kata('細い塩の双柱',7,only='shio')
def _(S): S.put('salt_pillar_c',0,0,a=S.R(0,6),s=S.R(1.5,1.7),must=1,tol=2.4); S.put('salt_pillar_c',3.6,2.2,a=S.R(0,6),s=S.R(.8,1.),tol=2.); lone(S,'saltstatue','saltcrab','axe',v=3.8,a=PI,role='柱の陰に、柱と同じ姿で立つ'); cue(S,'sack_salt_torn','salt_rakes','wedge','nomi')
@kata('溝の途切れた水道橋',9,only='shio')
def _(S): S.put('viaduct_arch',0,-.4,a=S.R(-.2,.2),s=S.R(1.05,1.2),must=1,tol=2.4); lone(S,'resident','axe','spear',v=3.6,a=PI,role='上から落ちる雫を、桶に受けている'); cue(S,'oke','tarai','oke_broken','tub',v=2.8)
@kata('砂に立つ大錨',8,only='shio')
def _(S): S.put('giant_anchor',0,-.6,a=S.R(-.5,.5),s=S.R(.85,1.),must=1,tol=2.8); lone(S,'diver','axe','netter',v=3.8,a=PI,role='錨の環に縄を通し、船を呼び戻そうとしている'); S.put('rope_coil',1.8,3.); cue(S,'mooring_post','uki','boat_ribs','musubi',v=3.)
@kata('折れ残った橋脚',7,only='shio')
def _(S): S.put('pier_broken',0,-.6,a=S.R(-.2,.2),s=S.R(1.5,1.75),must=1,tol=2.); lone(S,'spear','knight','elite',v=3.2,a=0,role='橋の無い橋で、通行の札を求める'); cue(S,'rubble_small','fuda_bundle','sign_post','tally_desk')
@kata('鯨の肋ひと組',8,only='shio')
def _(S): S.put('whale_rib',0,0,a=S.R(-.2,.2),s=S.R(1.05,1.2),must=1,tol=2.2); S.put('whale_rib',.3,-2.9,a=S.R(-.2,.2),s=.85,tol=2.4); lone(S,'axe','saltcrab','laundress',v=3.4,a=PI,role='肋の下に、乾かす布を掛ける'); cue(S,'clothes_line','whale_vert','fish_bone','nuno_2',v=3.)
@kata('鹹水を汲む櫓',9,only='shio')
def _(S): S.put('shio_yagura',0,0,a=S.R(-.3,.3),s=S.R(1.,1.1),must=1,tol=2.4); lone(S,'resident','axe','spear',u=3.4,v=4.8,a=PI,role='乾いた井戸から、まだ水を汲み上げようとしている'); cue(S,'brine_yoke','tarai','salt_rakes','pan_gate',u=4.,v=3.)
@kata('綱と布の柱',10,only='shio')
def _(S): S.put('hata_bashira',0,0,a=S.R(0,6),s=S.R(.85,1.),must=1,tol=3.); lone(S,'monk','mourner','spear',u=3.,v=4.,a=PI,role='裂けた布の端を、綱に結び直す'); cue(S,'nuno_maki','prayer_strips','flag_folded','rope_ring',u=4.)
# ── 葦 ──
@kata('傾いて落ちた大鐘',9,only='ashi')
def _(S): S.put('ookane',0,0,a=S.R(0,6),s=S.R(1.15,1.3),must=1,tol=2.4); lone(S,'monk','reedknight','axe',u=3.4,v=5.4,a=PI,role='鳴らない鐘に耳を当てている'); cue(S,'bell_rope','bell_hand','candles','slab_a',u=5.,v=3.)
@kata('一つ残った煙突の家',9,only='ashi')
def _(S): S.put('yake_ato',0,0,a=S.R(-.3,.3),s=S.R(1.2,1.35),must=1,tol=2.2); lone(S,'resident','axe','mourner',u=2.6,v=5.4,a=PI,role='焼けた家の灰から、鍋を掘り出す'); cue(S,'pot_big','cloth_burnt','table_supper','cradle',u=4.8,v=3.6)
@kata('枯れ松の番い',8,only='ashi')
def _(S): S.put('pine_dead',0,0,a=S.R(0,6),s=S.R(.85,1.),must=1,tol=2.2); S.put('bell_tree',3.2,1.6,a=S.R(0,6),s=1.3); lone(S,'rootman','axe','spear',v=3.4,a=PI,role='枝に、死んだ者の名の札を吊る'); cue(S,'fuda_bundle','prayer_strips','crutch','tsue')
@kata('空を向いた舟の墓',9,only='ashi')
def _(S): S.put('fune_haka',0,0,a=S.R(0,6),s=S.R(1.1,1.25),must=1,tol=2.4); lone(S,'mourner','netter','monk',u=3.,v=6.2,a=PI,role='新しい舟を立てる穴を測っている'); cue(S,'kai_small','flower_dry','oar_broken','candles',u=5.6,v=3.)
@kata('上げたままの四手網',9,only='ashi')
def _(S): S.put('yotsude',0,0,a=S.R(-.3,.3),s=S.R(1.05,1.2),must=1,tol=2.6); lone(S,'netter','axe','fogtoad',u=3.4,v=4.6,a=PI,role='掛かった物を、下から突いて落とそうとしている'); cue(S,'creels','oke_3','basket','sakana_hone',u=4.4,v=2.)
@kata('沼の澪標',6,only='ashi')
def _(S): S.put('beacon_mark',0,0,a=S.R(0,6),s=S.R(1.9,2.3),must=1,tol=1.6); S.put('boat_ribs',2.8,1.6,a=S.R(-.4,.4),s=.9); lone(S,'spear','diver','axe',v=3.2,a=.3,role='標の籠へ、灯の代わりに骨を入れる'); cue(S,'lamp_broken','oil_jar','ferry_post','rope_ring')
@kata('太縄の門',7,only='ashi')
def _(S): S.put('straw_rope_big',0,0,a=S.R(-.15,.15),s=S.R(2.,2.3),must=1,tol=1.8); lone(S,'monk','mourner','reedknight',v=3.,a=PI,role='縄に、新しい布を一枚結ぶ'); cue(S,'reed_doll','warataba','hay','prayer_strips',u=4.4)
@kata('壁一枚の沈み寺',8,only='ashi')
def _(S): S.put('wall_c',0,-.6,a=S.R(-.15,.15),s=S.R(.95,1.1),must=1,tol=2.); lone(S,'monk','mourner','axe',v=3.,a=PI,role='壁の像の、布の下の顔を覗こうとしている'); cue(S,'pew','book_stand','candles','rubble_small',v=2.6); S.life('crow',0,0,n=4,fly=1,R=7,up=13)
# ── 黒砂 ──
@kata('途中で切れた渡り',9,only='kuro')
def _(S): S.put('gantry',0,-1.,a=S.R(-.3,.3),s=S.R(1.05,1.2),must=1,tol=2.4); lone(S,'hammerer','axe','spear',u=2.6,v=6.6,a=PI,role='渡りの端から落ちた荷を、下で待っている'); cue(S,'stone_carry','sack_stack','plank_stack','rope_coil_2',u=3.6,v=3.)
@kata('吊り檻の柱',8,only='kuro')
def _(S): S.put('ori_bashira',0,-.4,a=S.R(-.2,.2),s=S.R(1.05,1.2),must=1,tol=2.2); lone(S,'axe','spear','hammerer',v=3.4,a=PI,role='檻の中の者に、同じ事を何度も尋ねる'); cue(S,'cage_bird','glove_pair','oke_te','stool_pair',v=3.)
@kata('外れた石投げ',9,only='kuro')
def _(S): S.put('nageishi',0,0,a=S.R(-.3,.3),s=S.R(1.05,1.2),must=1,tol=2.6); lone(S,'axe','elite','hammerer',u=3.2,v=4.6,a=PI,role='切れた綱を継ぎ、もう一度だけ投げようとしている'); cue(S,'stone_carry','wedge','rope_coil_2','tools_carp',u=4.,v=2.)
@kata('乗り捨てた攻め櫓',8,only='kuro')
def _(S): S.put('seme_yagura',0,-.4,a=S.R(-.3,.3),s=S.R(1.,1.1),must=1,tol=2.2); lone(S,'spear','archer','elite',v=4.6,a=PI,role='車輪の砂を掘る。敵の城はもう無い'); cue(S,'wheel','shovel_k','plank_stack_k','shield_broken',u=3.8,v=2.6)
@kata('窓だけの高い壁',8,only='kuro')
def _(S): S.put('wall_b',0,-.6,a=S.R(-.15,.15),s=S.R(1.,1.15),must=1,tol=2.); lone(S,'ashghoul','axe','monk',v=3.2,a=PI,role='窓の向こうの火を見ている。火はもう無い'); cue(S,'rubble_small','cloth_burnt','chair_broken','candles',v=2.8)
@kata('大鎖の係留柱',7,only='kuro')
def _(S): S.put('chain_post',0,-.4,a=S.R(-.3,.3),s=S.R(2.1,2.5),must=1,tol=1.9); S.put('chain_line',.8,3.,a=.1); lone(S,'hammerer','elite','axe',v=3.6,a=.8,role='鎖の輪を一つずつ叩き、鳴らない輪を探す'); cue(S,'sledge','kanaduchi','nomi','grindstone')
@kata('巻き上げの櫓',7,only='kuro')
def _(S): S.put('shaft_head',0,-.4,a=S.R(-.3,.3),s=S.R(2.,2.3),must=1,tol=1.8); lone(S,'hammerer','axe','resident',v=3.4,a=PI,role='巻き胴を回す。上がって来る物を待つ'); cue(S,'brine_yoke','stone_carry','lamp_hand','wheel_k')
def run_kumi(reg,num,ncand=5200):
    """道と野の点から30〜60m先に、形と敵の一組が見える所を増やすように置く（saki.py の選び方の代わり）。敵の組は、この後 kumi.py が今居る敵を動かして作る"""
    import kumi,mieru,numpy as np,json,collections; from scipy.spatial import cKDTree; F=A.F
    o=f'{ROOT}/design/regions/{reg}_kata_ume.json'; os.path.exists(o) and os.remove(o)
    W=F.World(ROOT+'/game',regs=[reg+'_saki']); M=kumi.Mi(); N=F.N; lv={r['id']:r.get('level',2) for r in json.load(open(ROOT+'/design/world.json'))['regions']}
    X,Z=mieru.points(M.W,reg,7000,818); E=np.c_[X,[M.H(x,z)+2.2 for x,z in zip(X,Z)],Z]; kE=cKDTree(E[:,[0,2]]); got=M.seen(X,Z)>0; w=np.r_[np.full(3500,1.25),np.full(3500,1.)]; R=np.random.default_rng(43)
    jj,ii=np.nonzero((W.reg8==F.NAMES.index(reg))&(W.h>W.high+.3)&(W.sl0<18)&(W.dp*2>7)); c=R.choice(len(jj),min(len(jj),ncand*3),replace=False); cx,cz=ii[c]*2.-2560,jj[c]*2.-2560
    ok=(cKDTree(np.array(W.C)).query(np.c_[cx,cz])[0]>19)&(np.maximum(abs(cx),abs(cz))<2440)&~np.array([F.SHIMA(x,z) for x,z in zip(cx,cz)]); cx,cz=cx[ok][:ncand],cz[ok][:ncand]; V=[]
    for x,z in zip(cx,cz):
        i=np.array(kE.query_ball_point((x,z),kumi.D1),int); g=M.H(x,z)
        if len(i): i=i[M.tall(E[i],x,g,z,9.5)]
        if len(i): i=i[M.rays(E[i],x,g+1.1,z)]
        V.append(i)
    dead=np.zeros(len(cx),bool); S_=[]; used=collections.defaultdict(list); n=0; why=collections.Counter()
    while len(S_)<num:
        G=np.array([(w[i]*~got[i]).sum() if len(i) and not d else 0 for i,d in zip(V,dead)]); k0=int(G.argmax())
        if G[k0]<5: break
        x,z=float(cx[k0]),float(cz[k0]); i=V[k0]; face=math.atan2(X[i].mean()-x,Z[i].mean()-z); done=0
        for k in sorted(K,key=lambda k:(len(used[k['name']]),R.random())):
            if k['only'] and k['only']!=reg or any(math.hypot(x-a,z-b)<400 for a,b in used[k['name']]): continue
            s=F.Scene(W,dict(name=k['name'],slope=(0,20),mid=0,deep=0,r=k['r'],lure='進む先に見える形',story='',do='',gain=''),x,z,int(R.integers(1<<31)),reg,n,len(used[k['name']])); s.id=f'kata_{reg}_{n}'; s.lv=lv.get(reg,2); s.face(face)
            try:
                s.shelf(k['r']*.75); k['f'](s)
                hd=max(s.B,key=lambda b:W.size[b['m']][1]*b.get('s',1))['m']      # 手置きや場面に同じ大きな部品が近くにあれば、別の種にする
                if any(m==hd and math.hypot(a-x,b-z)<300 for a,b,m in W.bigs): raise A.Fail('同じ大きな部品が300m以内')
                try: s.fair()
                except A.Fail as e:
                    if '敵' not in str(e): raise
                    s.F_=[]; s.fair()
            except A.Fail as e: s.undo(); why[str(e)]+=1; continue
            done=1; n+=1; used[k['name']].append((x,z)); S_.append(s); W.C.append((x,z)); [W.mark(q['m'],x+q['x'],z+q['z'],q.get('s',1)) for q in s.B]; W.F+=[(x+f['x'],z+f['z'],f['k']) for f in s.F_]; got[i]=True; dead|=np.hypot(cx-x,cz-z)<34; break
        if not done: dead[k0]=1
    json.dump(dict(id=reg,fill=1,note='tools/fill/katachi.py が書く。手で直さない',ground=[g for s in S_ for g in s.Gr],sites=[s.out() for s in S_]),open(o+'.t','w'),ensure_ascii=False,separators=(',',':')); os.replace(o+'.t',o)
    print(reg,'形',len(S_),{k:len(v) for k,v in used.items() if v},'敵',sum(len(s.F_) for s in S_),'組の見込み %.0f%%'%(got.mean()*100),why.most_common(3),flush=True)
if __name__=='__main__':
    a=[r for r in sys.argv[1:] if r in A.F.NAMES] or ['shio','ashi','kuro']; num=int(sys.argv[sys.argv.index('--num')+1]) if '--num' in sys.argv else 60
    if len(a)==1: run_kumi(a[0],num)
    else:
        import subprocess; P=[subprocess.Popen([sys.executable,__file__,r,'--num',str(num)]) for r in a]; sys.exit(max(p.wait() for p in P))
