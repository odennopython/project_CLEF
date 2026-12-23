"""場面と場面の間に居る者の仕事。miseru.py が、敵の見えない道と野へ一つずつ置く。一つの土地に8種類以上、同じ種類は200m以内に二つまで。
どれも敵。遠くから「何をしているか」が、手の動きと脇の物で分かる事。a＝道か等高線の向き。歩く仕事は path（場面の中心からの相対）を受け取る。"""
import math
PI=math.pi; J={}
class Kagami:
    """Scene の左右を裏返して見せる覆い。物の置き場は一つずつ少しずらす"""
    def __init__(s,S): s.S=S; s.sg=-1 if S.i%2 else 1
    def __getattr__(s,k): return getattr(s.S,k)
    def w(s,u,v): return s.S.w(u*s.sg,v)
    def steep(s,u,v): return s.S.steep(u*s.sg,v)
    def put(s,/,m,u=0,v=0,a=0.,**k): j=0 if abs(u)<.3 else .28; return s.S.put(m,u*s.sg+s.S.R(-j,j),v+s.S.R(-j,j),a=a*s.sg+s.S.R(-.18,.18),**k)
    def foe(s,/,k,u=0,v=0,a=None,**q): return s.S.foe(k,u*s.sg,v,a=None if a is None else a*s.sg,**q)
    def life(s,/,k,u=0,v=0,**q): return s.S.life(k,u*s.sg,v,**q)
    def light(s,u,v,*a,**q): return s.S.light(u*s.sg,v,*a,**q)
    def item(s,/,k,n,u=0,v=0,*a,**q): return s.S.item(k,n,u*s.sg,v,*a,**q)
# 添える物：その仕事をしている者が、誰で、なぜかを言う小さな物
SOE={k:v.split() for k,v in {
 '墓を掘る':'kutsu_2 clothes_small flower_dry shovel_k plank_stack_k fuda_bundle bell_hand obi urns_wall mokushi_board coffin_lid_broken lamp_hand',
 '荷を運ぶ':'tenbin brine_yoke tally_desk wheel pack sack_salt_torn trunk rope_coil tansu oke_3 tally_post basket',
 '灯の巡り':'lamp_broken oil_jar sign_post torch v_akari_2 bell_gate candles tally_post',
 '獣道':'fish_bone sakana_hone bones pack cage_bird arrows_ground basket shoe_one',
 '獣を追う':'helm_spear cage_bird oke_te rope_coil heron_decoy pot shield_broken',
 '祈る':'flower_shell prayer_strips bell_hand tsue crutch clothes_small shell_row kutsu_2 paper fuda_bundle wan_fuse',
 '道の見張り':'bedroll pot helm_spear rope_coil_2 arrows_ground lamp_hand moufu tally_post oke firepan',
 '亡骸を漁る':'trunk pack paper helm_spear shield_broken glove_pair tansu obi',
 '石を割る':'wedge nomi stone_carry stone_row kanaduchi oke_2 grindstone plank_single',
 '木を割る':'sawhorse wedge plank_stack_k moufu_2 oke tools_carp stick wheel_k',
 '網を繕う':'uki kai_small basket tub stool_pair oke_3 rope_ring sakana_hone oars_lean',
 '石を積む':'stone_carry tsue pack sign_post stone_row plank_single flower_dry',
 '火を囲む':'pot bedroll wan_fuse fish_bone moufu_2 crutch firewood kutsu_big cradle',
 '争う':'sack_salt_torn trunk oke_broken basket clothes tansu',
 '倒れたふり':'basket oke_broken pack paper crutch wheel tenbin seed_bag',
 '棺を引く':'candles bell_hand flower_dry torch coffin_lid prayer_strips tsue lamp_broken',
 '一人の強い者':'shield_broken helm_spear arrows_ground bones grave_ringstone'}.items()}
def job(name,walk=0,soft=0):
    def g(f):
        def h(S,P,R):      # 左右を入れ替え、物を少しずらし、誰の仕事かが分かる物を二つ添える。同じ並びを二度見せない
            T=Kagami(S); f(T,P,R); L=SOE.get(name,[]); n=0; k=S.i*3+len(S.reg)
            for j in range(len(L)):
                if n>=2: break
                m=L[(k+j*(1+S.i%3))%len(L)]
                if m not in S.W.size or any(q['m']==m for q in S.B): continue
                a=S.R(-PI,PI); r=S.R(2.3,3.4); u,v=(S.pick([-1,1])*S.R(1.7,2.6),S.R(-5,5)) if walk else (math.sin(a)*r,math.cos(a)*r); n+=bool(S.put(m,u,v,a=S.R(-PI,PI),tol=.6))
        J[name]=dict(f=h,name=name,walk=walk,soft=soft); return f
    return g
def pj(S,p,**k): return dict(k='march',path=p,**k)
def man(S,k,u,v,a,role,job=None,**kw): return S.foe(k,u,v,a=a,role=role,**({'job':job} if job else {}),**kw)
def at(S,u,v,a,k,**kw):      # 仕事の相手の場所：場面の中心からの相対と向き
    x,z=S.w(u,v); return dict(k=k,at=[round(x-S.x,2),round(z-S.z,2),round((S.a+a*getattr(S,'sg',1))%(2*PI),2)],**kw)
# ── 歩く ──
@job('灯の巡り',1)
def _(S,P,R): i=S.id; man(S,'axe',0,0,0,'灯を提げて、場面と場面の間を巡る',pj(S,P,id=i,prop='lantern')); man(S,S.pick(['spear','axe','resident']),0,-2,0,'連れ',{'k':'march','path':P,'with':i,'back':2.1})
@job('荷を運ぶ',1)
def _(S,P,R): man(S,'resident',0,0,0,'背の荷を、置いては担ぎ直して運ぶ',dict(k='haul',path=[[p[0],p[1],0.] for p in(P[0],P[-1])])); x,z=P[-1][:2]; c,s=math.cos(S.a),math.sin(S.a); u,v=(-x*c+z*s)*S.sg,x*s+z*c; S.put(R['荷'],u+1.6,v+.4,a=S.R(0,6)); S.put(R['荷'],u+1.9,v-1.6,a=S.R(0,6),s=.85)
@job('獣道',1)
def _(S,P,R): k=S.pick(R['獣']); [S.foe(k,0,-1.9*i,a=0,role='獣道を行き来する群れ',path=[p[:2] for p in P]) for i in range(2)]
@job('獣を追う',1)
def _(S,P,R): k=S.pick(R['獣']); S.foe(k,0,3.4,a=0,role='追われて逃げ回る',path=[p[:2] for p in P]); man(S,'spear',0,-2.4,0,'獣を追う狩人',pj(S,P,sp=1.25)); S.put('arrows_ground',1.6,1)
@job('一人の強い者',1)
def _(S,P,R): S.need(S.slope<14 and all(S.steep(u,v)<20 for u,v in((9,0),(-9,0),(7,7),(-7,-7))),'脇を抜けられない'); k=S.pick(R['強']); S.foe(k,0,0,a=0,role='一人で道を行き来する強い者。遠くから見え、脇を抜けられる',path=[p[:2] for p in P]); S.put('banner',1.8,.6,a=0,s=1.)
@job('棺を引く',1)
def _(S,P,R): i=S.id; man(S,'mourner' if 'mourner' in S.W.real else 'axe',0,0,0,'棺の列の先を行く',pj(S,P,id=i,sp=.7) if 0 else None,path=[p[:2] for p in P]); man(S,'axe',0,-2.6,0,'棺を引く者',pj(S,P,sp=.7)); S.put('coffin',1.7,-1,a=.2); S.put('bier',2.1,2.4,a=.5)
# ── その場の仕事 ──
@job('墓を掘る')
def _(S,P,R): man(S,'axe',0,0,PI/2,'墓を掘る',at(S,0,0,PI/2,'dig')); S.put('soil_mound',-1.4,1.,a=.3); S.put('grave_plank',1.7,1.6,a=0); S.put('grave_plank',1.9,-1.4,a=.1); man(S,'spear',-2.2,-1.4,1.,'墓のできるのを、座って待つ',at(S,-2.2,-1.4,1.,'sit')); S.put('coffin',2.6,.2,a=0)
@job('祈る')
def _(S,P,R): S.put(R['神'],0,1.7,a=PI,s=1.25); S.put('candles',.8,1.2); S.put('offering_grave',-.8,1.2); S.foe(S.pick([k for k in('monk','mourner') if k in S.W.real] or ['axe']),0,0,a=0,role='道端の神へ祈る。背を向けている'); S.light(.8,1.2,.5,r=6)
@job('道の見張り')
def _(S,P,R): S.put('cairn',1.2,.4,a=S.R(0,6)); S.put('banner',-1.3,.2,a=.1,s=.95); man(S,'spear',0,0,0,'高みから道を見張る',at(S,0,0,0,'watch')); S.put('stool_pair',.3,-1.8)
@job('亡骸を漁る')
def _(S,P,R): S.put('bone_beast' if S.i%2 else 'bones',.2,1.2,a=S.R(0,6),s=1.2); S.put('crate_open',1.7,.4,a=.5); man(S,'axe',0,0,0,'亡骸を漁る',at(S,0,0,0,'loot')); S.foe(S.pick(R['獣']),-3.6,3,a=2.2,role='漁る者の背へ寄る獣'); S.life('crow',.5,2,n=3,r=2.5)
@job('石を割る')
def _(S,P,R): S.put(R['石'],0,1.25,a=.2,s=1.1); S.put('rubble_small',1.4,.6); man(S,'axe',0,0,0,'石を割る。槌の音の間は耳が鈍い',at(S,0,0,0,'chop')); S.put('sledge',-1.9,.2,a=.2); man(S,'spear',2.4,-1.2,-1.,'割った石を積む',at(S,2.4,-1.2,-1.,'cairn'))
@job('木を割る')
def _(S,P,R): S.put('chopping_block',0,1.1,a=.2); S.put('woodpile',1.9,.3,a=PI/2); S.put('log_b',-1.8,2.4,a=.5,s=.8); man(S,'axe',0,0,0,'木を割る',at(S,0,0,0,'chop',mat='wood')); S.put('firewood',.9,1.3)
@job('網を繕う')
def _(S,P,R): S.put('net_rack',0,1.3,a=0,s=.95); S.put('creels',2.2,.2); S.put('net_mend',-1.6,.2); man(S,'resident',0,0,0,'破れた網を繕う',at(S,0,0,0,'net'))
@job('石を積む')
def _(S,P,R): S.put('cairn',0,1.3,a=0,s=.7); S.put('greyrock_3',1.2,.5); S.put('greyrock_4',-1.1,.7); man(S,'resident',0,0,0,'道しるべの石を積む',at(S,0,0,0,'cairn'))
@job('火を囲む')
def _(S,P,R): S.put('campfire',0,1.4,a=0); S.life('fire',0,1.4,s=.7); S.light(0,1.4,1,r=9); man(S,'axe',-.4,0,0,'火に当たって座る',at(S,-.4,0,0,'sit')); man(S,'spear',1.6,2.4,-2.2,'火に当たって座る',at(S,1.6,2.4,-2.2,'sit')); S.put('pot_bowls',.9,.3)
@job('争う')
def _(S,P,R): S.put('shield_broken',1.2,.4); S.put('bones',-1.4,1.8); S.put('spear',.9,2.2,rz=.3); man(S,'axe',0,0,0,'荷を奪い合う一人。相手しか見ていない',at(S,0,0,0,'watch')); S.foe(S.pick(R['奇']),0,3.,a=PI,role='荷を奪い合うもう一方'); S.put('crate_smashed',1.5,1.8)
@job('倒れたふり')
def _(S,P,R): S.put('trunk',.9,.9,a=.4); S.put('shoe_one',-.8,1.2); man(S,'axe',0,0,PI/2,'荷の脇で伏せる。寄ると起きる',at(S,0,0,PI/2,'sleep')); S.item('echo','道に落ちた荷',1.,1.7,160)
# ── 土地ごとの物と顔ぶれ ──
R=dict(
 shio=dict(荷='sack_stack',神='saltman_b',石='salt_blocks',獣=['hound','saltcrab','funamushi'],強=['knight','reedknight'],奇=['saltcrab','saltstatue'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','網を繕う','石を割る','亡骸を漁る','道の見張り','獣道','棺を引く','倒れたふり','一人の強い者']),
 ashi=dict(荷='reed_sheaves',神='reed_doll',石='slab_a',獣=['ashi_kawauso','hound'],強=['reedknight','headsman'],奇=['fogtoad','ashi_doro','reedhands'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','網を繕う','木を割る','獣を追う','道の見張り','獣道','棺を引く','争う','火を囲む','一人の強い者']),
 oto=dict(荷='crates',神='statue_small',石='slab_a',獣=['lanternhound','hound','gutterbeast'],強=['knight','headsman'],奇=['cagebird','mourner'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','石を割る','亡骸を漁る','道の見張り','獣を追う','棺を引く','争う','倒れたふり','火を囲む','一人の強い者']),
 kuro=dict(荷='sack_stack',神='shrine_small',石='slag' ,獣=['cindergoat','slagcrab','hound'],強=['hammerer','knight'],奇=['ashghoul','slagcrab'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','石を割る','亡骸を漁る','道の見張り','獣道','石を積む','争う','倒れたふり','一人の強い者']),
 sake=dict(荷='crates',神='shrine_small',石='slab_a',獣=['hound','kani'],強=['chamberknight','knight'],奇=['iciclebat','kani'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','網を繕う','石を積む','亡骸を漁る','道の見張り','獣道','棺を引く','倒れたふり','火を囲む','一人の強い者']),
 shimo=dict(荷='firewood',神='statue_small',石='slab_a',獣=['frostwolf'],強=['knight','reedknight'],奇=['iciclebat','icehusk'],仕=['灯の巡り','荷を運ぶ','墓を掘る','祈る','木を割る','石を積む','亡骸を漁る','道の見張り','獣を追う','獣道','棺を引く','火を囲む','一人の強い者']))
R['kuro']['石']='slab_a'
