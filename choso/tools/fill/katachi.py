#!/usr/bin/env python3
"""葦・白塩・黒砂の道と野に、空へ抜ける『形』を置く。煙に頼らない目当て（煙は数えずに選ぶ）。miseru.py の後、--tsugi の前に回す。
  python tools/fill/katachi.py [shio ashi kuro] [--num 60]    →  design/regions/<地方>_kata_ume.json
置く所の選び方は design/regions/yama_src/saki.py（山の班）の計算をそのまま使う：見て何も無い向きを一番多く減らす所から順に。同じ形は 260m 以内に二つ置かない。
一つの形に、一つの訳（誰が、何のために立てたか）と、そばの小さな証拠を付ける。形は10種以上で回す。"""
import sys,os; HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../..'); sys.argv+=['--kemurinashi']      # mieru.See は、この印があると煙を目当てに数えない
sys.path[:0]=[ROOT+'/design/regions/yama_src',HERE,ROOT+'/tools']
import saki as A, math; PI=math.pi; K=A.K; K.clear(); kata=A.kata
def lone(S,*L,u=2.2,v=2.8,**k): S.foe(S.turn(L),u*(1 if S.i%2 else -1),v,**k)
def cue(S,*L,u=3.,v=1.2): m=S.turn(L); S.put(m,-u*(1 if S.i%2 else -1),v,a=S.R(0,6))
# ── 白塩・葦・黒砂で共に使う形（顔ぶれと証拠は土地と順で変わる）──
@kata('三本束ねの風の印',6)
def _(S): S.put('wind_mark_b',0,0,a=S.R(-.2,.2),s=S.R(1.25,1.45),must=1,tol=1.6); lone(S,'spear','archer','axe',a=PI,role='布の向きで風を読み、下の者へ手で知らせる'); cue(S,'stool_pair','pack','rope_coil','tally_post'); S.life('crow' if S.reg!='shio' else 'gull',0,0,n=5,fly=1,R=8,up=11)
@kata('骨の風車の塚',6)
def _(S): S.put('wind_mark_c',0,0,a=S.R(-.2,.2),s=S.R(1.25,1.45),must=1,tol=1.6); lone(S,'mourner','monk','axe',a=PI,role='塚へ骨を一本足し、風車が回るのを待つ'); cue(S,'bones','flower_dry','candles','bell_hand'); S.put('cairn',2.6,-1.8,s=.8)
@kata('傾いた物見',7)
def _(S): S.put('watch_wood_b',0,0,a=S.R(0,6),s=S.R(1.2,1.4),must=1,tol=1.7); lone(S,'axe','spear','resident',a=-2.4,role='落ちた梯子を立て直そうとしている'); S.put('ladder_fallen',2.4,2.6,a=S.R(0,6)); cue(S,'bedroll','lamp_broken','arrows_ground','oke_broken')
@kata('崩れた見張り塔',8)
def _(S): S.put('watch_ruin_b',0,-.6,a=S.R(-.3,.3),s=S.R(.95,1.1),must=1,tol=1.9); lone(S,'elite','archer','spear',v=4.,a=0,role='塔の口に立ち、来る者を数える'); cue(S,'rubble_small','helm_spear','firewood','grave_ringstone',v=2.4); S.life('crow',0,0,n=6,fly=1,R=9,up=13)
@kata('陣の幟の列',7)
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
@kata('三基の澪標',7,only='shio')
def _(S): [S.put('beacon_mark',u,v,a=S.R(0,6),s=s,must=k==0,tol=1.6) for k,(u,v,s) in enumerate(((0,0,2.1),(3.,1.8,1.5),(-2.8,2.4,1.2)))]; lone(S,'netter','spear','diver',v=4.,a=PI,role='乾いた海の標に、今日の水の高さを結ぶ'); cue(S,'kai','oar_broken','uki','salt_line',v=-1.8)
@kata('鯨の肋ひと組',8,only='shio')
def _(S): S.put('whale_rib',0,0,a=S.R(-.2,.2),s=S.R(1.05,1.2),must=1,tol=2.2); S.put('whale_rib',.3,-2.9,a=S.R(-.2,.2),s=.85,tol=2.4); lone(S,'axe','saltcrab','laundress',v=3.4,a=PI,role='肋の下に、乾かす布を掛ける'); cue(S,'clothes_line','whale_vert','fish_bone','nuno_2',v=3.)
# ── 葦 ──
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
@kata('沼へ来た鯨の肋',8,only='ashi')
def _(S): S.put('whale_rib',0,0,a=S.R(-.2,.2),s=S.R(1.05,1.2),must=1,tol=2.2); lone(S,'axe','ashi_kawauso','reedhands',v=3.4,a=PI,role='骨に巻いた葦を編み、小屋にしようとしている'); cue(S,'reed_sheaves','hay','kuwa','rope_coil',v=3.)
@kata('壁一枚の沈み寺',8,only='ashi')
def _(S): S.put('wall_c',0,-.6,a=S.R(-.15,.15),s=S.R(.95,1.1),must=1,tol=2.); lone(S,'monk','mourner','axe',v=3.,a=PI,role='壁の像の、布の下の顔を覗こうとしている'); cue(S,'pew','book_stand','candles','rubble_small',v=2.6); S.life('crow',0,0,n=4,fly=1,R=7,up=13)
# ── 黒砂 ──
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
@kata('灰を被った肋',8,only='kuro')
def _(S): S.put('whale_rib',0,0,a=S.R(-.2,.2),s=S.R(1.1,1.25),must=1,tol=2.2); S.put('whale_rib',.2,-3.,a=S.R(-.2,.2),s=.9,tol=2.4); lone(S,'slagcrab','cindergoat','axe',v=3.4,a=PI,role='骨の灰を掻き、下の脂を探す'); cue(S,'pot_big','bones','sack_stack','whale_vert',v=3.)
@kata('巻き上げの櫓',7,only='kuro')
def _(S): S.put('shaft_head',0,-.4,a=S.R(-.3,.3),s=S.R(2.,2.3),must=1,tol=1.8); lone(S,'hammerer','axe','resident',v=3.4,a=PI,role='巻き胴を回す。上がって来る物を待つ'); cue(S,'brine_yoke','stone_carry','lamp_hand','wheel_k')
if __name__=='__main__':
    a=[r for r in sys.argv[1:] if r in A.F.NAMES] or ['shio','ashi','kuro']; num=int(sys.argv[sys.argv.index('--num')+1]) if '--num' in sys.argv else 60
    if len(a)==1:
        o=f'{ROOT}/design/regions/{a[0]}_kata_ume.json'; os.path.exists(o) and os.remove(o); os.environ['SAKI_OUT']=o; A.run(a[0],num)
    else:
        import subprocess; P=[subprocess.Popen([sys.executable,__file__,r,'--num',str(num)]) for r in a]; sys.exit(max(p.wait() for p in P))
