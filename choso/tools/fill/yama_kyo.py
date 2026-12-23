"""山のどの地方にもある場面（共通）。地方の書き物から `import yama_kyo; yama_kyo.kyo()` と呼ぶと、その地方の場面に加わる。
下の helper（deai の敵の組・飛び立つ先・上の棚を探す）は、霜と裂け目の書き物も使う。居る者は全て敵"""
import fill as _F
from fill import Fail
import math, sys, os
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import deai as Dea
PI=math.pi; import json
ITADAKI=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/yama_itadaki.json'))   # 山道の付かなかった頂（yama_src/yama.py が決める）
def scene(name,**k):
    """fill.scene に、敵が一人も置けない場面は捨てる決まりを足した物"""
    def w(f):
        def run(S):
            f(S)
            if not S.F_: raise Fail('敵が置けない')
        return _F.scene(name,**k)(run)
    return w
def fixjob(S):
    """仕事の場所を、その人が立てた所に合わせる（role='眠る' には眠る仕事を付ける）"""
    for q in S.F_:
        j=q.get('job')
        if q.get('role')=='眠る' and not j: q['job']=dict(k='sleep',at=[q['x'],q['z'],q['a']])
        elif j and (j.get('at') or [1])[:2]==[0,0]: j['at']=[q['x'],q['z'],q['a']]+j['at'][3:]
def fire(S,u,v,h=15,s=1.,big=0): S.put('campfire',u,v,a=S.R(0,6),s=1.3 if big else 1.); S.life('fire',u,v,s=(1.2 if big else .7)*s); S.life('smoke',u,v,h=h,s=s*(1.5 if big else 1)); S.light(u,v,1,r=14 if big else 10)
def pole(S,u,v,h=5.2,w=2.2,hh=1.1,c=(.55,.16,.12)):
    """風の印：太い柱の上の旗。80m から読める。部品班の旗竿が出来たら、それを使う"""
    if 'wind_mark' in S.W.size: S.put('wind_mark',u,v,a=.55-S.a,tol=1.2); S.life('flag',u,v,y=max(h,5.6)-.9,w=w*.8,h=hh*.8,c=list(c))   # 布の部品は止まっているので、動く布を一枚重ねる。a は世界の風下
    else: S.put('banner',u,v,a=S.R(-.2,.2)); S.life('flag',u,v,y=h,w=w,h=hh,c=list(c))
def grp(S,name,u=0,v=0,a=0.,n=9,reg=None):
    """敵の班の出会い（tools/deai.py）を、場面の (u,v) に置く。歩けない所へ出る者と道は外す"""
    x,z=S.w(u,v); x-=S.x; z-=S.z; W=S.W; k=0
    if name not in Dea.D: raise Fail('出会いが無い '+name)
    L=Dea.deai(name,reg or S.reg,x,z,S.a+a,S.i*7+S.n); H=lambda X,Z:W.H(S.x+X,S.z+Z)
    st=lambda X,Z:max(abs(H(X+1.5,Z)-H(X-1.5,Z)),abs(H(X,Z+1.5)-H(X,Z-1.5)))/3
    def okp(P):
        P=[p for p in P if st(p[0],p[1])<.62 and H(p[0],p[1])>.4]; o=P[:1]
        for p in P[1:]:
            d=math.hypot(p[0]-o[-1][0],p[1]-o[-1][1])
            if d>.5 and abs(H(p[0],p[1])-H(o[-1][0],o[-1][1]))/d<.6: o.append(p)
        return o
    for q in L[:n]:
        if W.real is not None and q['k'] not in W.real: S.k.setdefault('nobody',set()).add(q['k']); continue
        J=q.get('job') or {}; P=q.get('path') or J.get('path')
        if P:
            P=okp(P)
            if len(P)<2: continue
            q['x'],q['z']=P[0][0],P[0][1]
            if 'path' in q: q['path']=[p[:2] for p in P]
            if J.get('path'): q['job']=dict(J,path=P)
        if st(q['x'],q['z'])>.65: continue
        if any(math.hypot(p-S.x-q['x'],w-S.z-q['z'])<r_+.35 for p,w,r_ in S.foot) and not P: continue
        S.F_.append(q); k+=1
    return k
def flat(S,u=0,v=0,r=7.):
    """根の張りの大きい主役が、浮かずに立てる平らさか（縁の高さの差が 1m まで）"""
    H=[S.H(u+math.sin(k*.785)*r*q,v+math.cos(k*.785)*r*q) for k in range(8) for q in(.5,1)]+[S.H(u,v)]
    return max(H)-min(H)<1.
def land(S,lo=48,hi=88,arc=1.3):
    """ここから滑空して届く、平らな降り口を探す。満ちた息で 80m 飛び 15m 下がる（傾き .19）。戻り値：(u,v,落差) か None"""
    h0=S.W.H(S.x,S.z)+.5; best=None
    for i in range(-9,10):
        a=i/9*arc
        for d in range(lo,hi,4):
            u,v=math.sin(a)*d,math.cos(a)*d; h=S.H(u,v); dr=h0-h
            if dr<.21*d+1.5 or S.depth(u,v)>-.4 or S.steep(u,v)>13: continue
            if any(S.H(u*t,v*t)>h0-.2*d*t-1.2 for t in(.12,.2,.3,.45,.6,.75,.88)): continue
            q=d+dr*.4-abs(a)*14
            if best is None or q>best[0]: best=(q,u,v,dr)
    return best and best[1:]
def above(S,lo=8,hi=19,far=26):
    """すぐ上の棚（登って届く高さ）。戻り値：(u,v,高さの差) か None"""
    c,q=math.cos(S.a),math.sin(S.a); h0=S.W.H(S.x,S.z)
    for d in range(6,far,2):
        for k in(0,1,-1,2,-2):
            X,Z=math.sin(S.up+k*.35)*d,math.cos(S.up+k*.35)*d; H=lambda a,b:S.W.H(S.x+a,S.z+b); dh=H(X,Z)-h0
            if lo<=dh<=hi and abs(H(X+1.5,Z)-H(X-1.5,Z))<1.3 and abs(H(X,Z+1.5)-H(X,Z-1.5))<1.3: return -X*c+Z*q,X*q+Z*c,dh
    return None
def spill(S,parts,n,u0,v0,du,dv,j=1.6,s=(.8,1.15)):
    """斜面を転げ落ちた物の筋。上から下へ、先へ行くほど散る"""
    for k in range(n): t=(k+.5)/n; S.put(parts[k%len(parts)],u0+du*t+S.R(-j,j)*(.3+t),v0+dv*t+S.R(-j,j)*(.3+t),a=S.R(0,6.28),s=S.R(*s),rx=S.R(-.25,.25),rz=S.R(-.25,.25))
TORI=dict(shimo='iciclebat',sake='cormorant',oto='cagebird',ashi='heron',kuro='emberbird',shio='cormorant')
def kyo():
    @scene('風の印と降り口', r=12, slope=(0,30), h=(14,600), relief=(16,400), weight=1.6,
           lure='縁に立つ旗が、風で鳴りながらはためく', story='荷を背負って飛んだ者たちが、風の読み方を旗で残した。最後に飛んだ者は、降りた所で待たれていた', do='飛ぶ・降りた所で戦う', gain='降り口の荷')
    def kaze(S):
        S.face(S.down); q=land(S); S.need(q,'飛んで届く降り口が無い'); u,v,dr=q; a=math.atan2(u,v)
        pole(S,1.6,-.6); S.put('cairn',-1.8,-1.2,a=S.R(0,6),s=S.R(.8,1.05)); S.put('rope_coil_2',.4,-2.2,a=S.R(0,6)); S.put(S.turn(['canvas_folded','canvas_heap','nuno_maki']),-.9,-2.8,a=S.R(0,6)); S.put('plank_path',0,1.2,a=a)
        S.put(S.turn(['crate_open','barrel_burst','handcart_tipped','sledge']),u+1.2,v,a=S.R(0,6),must=1); S.put(S.turn(['canvas_heap','net_half','rope_tangle']),u-1.4,v+.8,a=S.R(0,6)); S.put('torch',u-2.4,v-1.2); S.light(u-2.4,v-1.2,2.2,r=10); S.life('smoke',u-2.4,v-1.2,y=2,h=11,s=.8)
        grp(S,S.turn(['漁る者たち','見張り','一人の強い者','獣と亡骸']),u,v+1,a+PI)
        S.gift(u+.4,v+1.8,[('風の数え方','「旗が三度続けて真横になったら、飛べ。四度目を待った者は、帰って来なかった」'),('飛び手の帯','帯の内に、降りた所の名が十七。最後の一つは書きかけ'),('荷札','「軽い物から先に。人は最後に」')],('降り口の荷','飛び手の路銀','落とした袋'),240)
    @scene('崖の祠', r=9, slope=(28,74), h=(8,600), weight=1.3,
           lure='崖の途中に、灯が一つだけともる', story='登れない者のために、登れた者が代わりに祈った。祈り手は、いまも代わりの名を呼び続けている', do='登る・狭い棚で戦う', gain='祠の供え')
    def hokora(S):
        S.face(S.down); S.shelf(4.2); S.put(S.turn(['cliff_shrine','cliff_shrine','shrine_small']),0,-3.,a=S.R(-.06,.06),s=S.turn([1.,1.12,2.2]),must=1,tol=4); S.put('lantern_ground',1.5,-1.2); S.put('torch',-1.8,-.6); S.light(-1.8,-.6,2.3,r=12); S.life('smoke',-1.8,-.6,y=2.2,h=10,s=.7)
        S.put('candles',.5,-.9); S.put('offering_grave',-.6,-.8); S.put('prayer_strips',2.6,-1.4,a=-.5); S.life('flag',2.8,-.2,y=3.2,w=1.8,h=.8,c=[.60,.55,.42])
        S.foe(S.turn(['monk','mourner','ringer','monk']),.3,.8,a=PI,role='祠へ向いて名を読み上げる。背が空いている')
        S.gift(1.2,-2.4,[('代参の札','「足の悪い母の代わりに」の札が、同じ字で四十枚'),('祠の床板','裏に、登れなかった者の爪の跡'),('読み上げの束','名の列の一番下に、祈り手自身の名。まだ線が引かれていない')],('祠の供え','代参の銀','灯の皿の銭'),260)
    @scene('風よけの野営', r=12, slope=(0,26), h=(20,600), relief=(8,400),
           lure='石を積んだ風よけの陰から、煙が横へ流れる', story='頂を目指した組が、風の止むのを待った。待つ間に、下りる理由を一人ずつ失くした', do='眠る者を起こさずに斬るか、火を囲む全員と戦うか', gain='隊長の荷')
    def yaei(S):
        S.face(S.wind+PI); S.shelf(6.5)
        S.put('windbreak_camp',0,-1.6,a=S.R(-.12,.12),must=1,tol=1.4); S.put('rubble_wall',-5.2,-1.2,a=1.2,s=S.R(.95,1.15))
        fire(S,.2,1.2,h=13); S.put(S.turn(['tent','boat_covered','canvas_heap']),5.2,.2,a=-PI/2+S.R(-.2,.2),s=.9,tol=1.1); S.put('bedroll',-2.6,1.4,a=1.2); S.put('pack',1.9,1.3); S.put('hearth_pot',.9,-1.4); S.put('firewood',-1.4,-2.4); S.put('helm_spear',5.2,2.6)
        grp(S,S.turn(['眠る群れ','見張り','眠る群れ']),.2,1.2,S.R(-1,1))
        S.gift(2.2,-2.6,[('登り手の日誌','「七日目。風、止まず。昨日より一人多い」'),('凍えた手形','岩に、手の形だけ霜が付いていない所がある'),('分けた飯','椀が五つ。四つは空、一つは手つかずで冷えている')],('隊長の荷','隊の路銀','割り前の袋'),240)
    @scene('落ちた荷車', r=14, slope=(0,34), h=(4,500), steep=(.10,1),
           lure='崖の下に割れた荷車と、その上を回る鳥', story='上の棚で車輪が外れた。荷は下へ、引き手は上へ残った。上の者は、まだ荷を下ろせと叫んでいる', do='下で荷を漁る者と戦い、上の棚へ登って引き手を斬る', gain='下に銭、上に積み荷の本命')
    def niguruma(S):
        S.face(S.up); q=above(S,7,19); S.shelf(5.5); S.put('cart',0,1.2,a=S.R(-.6,.6),rx=S.R(-.15,.1),rz=S.R(.25,.5),must=1,tol=1.6); spill(S,['crate_smashed','barrel_burst','sack_salt_torn','jar_broken','crate_open'],5,.6,2.4,S.R(-1,1),-6.5); S.put('wheel',2.8,-1.6); S.put('bones',-2.2,.4)
        S.life('crow',0,1,n=5,fly=1,R=8,up=14); grp(S,S.turn(['漁る者たち','獣と亡骸']),.4,-1.6,PI)
        if q: u,v,dh=q; S.put('wheel',u+.6,v); S.put('rope_tangle',u-1,v+.4); S.put('stakes_row',u+1.6,v+1,a=S.R(-.2,.2)); S.foe('axe',u-.4,v+.6,a=PI,role='棚の上の引き手。下へ石を投げる',perch=1); S.item('echo',S.turn(['積み荷の本命','引き手の給金','綱の先の箱']),u+1.1,v+1.4,420); S.life('flag',u+1.6,v+1,y=2.6,w=1.8,h=.9,c=[.42,.36,.24])
        S.gift(-1.6,-3.2,[('荷主の書付','「荷が先、人が後。順を違えるな」'),('外れた車輪の楔','楔は折れていない。誰かが抜いた')],('こぼれた銭','樽の底の銀','荷主の封印'),200)
    @scene('頂の巣', r=11, slope=(0,28), h=(35,600), relief=(22,400),
           lure='頂を回る大きな鳥の輪', story='光る物を集める鳥が、葬られた者の指輪を順に運び上げた', do='登る・巣の主と戦う・滑空で逃げる', gain='巣の中の指輪')
    def su(S):
        S.face(S.down)
        if 'nest_big' in S.W.size: S.shelf(3.2); S.put('nest_big',0,0,a=S.R(0,6),must=1,tol=1.2)
        else:
          for k,(u,v) in enumerate(S.ring(7,2.3,j=.12)): S.put(['driftwood_a','branch_1','roots_a','driftwood_b'][k%4],u,v,a=math.atan2(u,v)+PI/2,s=S.R(.7,.95) if k%4!=2 else .5,rx=S.R(-.2,.2))
          S.need(len(S.B)>4,'巣が組めない'); S.put('wara',0,0,a=S.R(0,6))
        S.put('bones',3.,-1.6,s=.7); S.put('sakana_hone',-2.9,1.7); S.put('helmet',1.2,3.1); S.life(S.turn(['gull','crow','gull']),0,0,n=6,fly=1,R=13,up=9)
        [S.foe(TORI[S.reg],u,v,role='巣の縁に止まり、近づく者へ降りる') for u,v in((2.8,1.6),(-3,-1.2),(1.2,-3.4))[:2+S.i%2]]
        S.gift_on('nest_big',0,(.1,-.2),lore=[('巣の指輪','十一の指輪。どれも内側に、同じ日付'),('羽根の軸','軸に細い字。「ここまで来た者へ。返しに来たのでなければ、帰れ」')],echo=('巣の銀','光り物の山','墓からの指輪'),val=340)
    @scene('山城の切れ端', r=16, slope=(0,24), h=(16,500), weight=.9,
           lure='斜面に一枚だけ残る、崩れた城壁の影', story='壁の外から来る物に備えた。来たのは内からで、壁は両側へ崩れた', do='壁を登って上から行くか、崩れ口から入るか', gain='壁番の武器箱')
    def yamajiro(S):
        S.face(S.down); S.shelf(8); m=S.turn(['watch_ruin','citywall_ruin','watch_ruin']); S.put(m,0,-1,a=S.R(-.2,.2)+(PI if m=='citywall_ruin' else 0),s=S.R(.62,.75) if m=='citywall_ruin' else 1.,must=1,tol=3); S.put('barricade',-5,4,a=S.R(-.3,.3)); S.put('rubble_wall',4.8,3.4,a=S.R(-.4,.4)); S.put('rubble_small',2,4.4); S.put('arrows_ground',-1.4,5.2); S.put('shield_broken',.8,5.8); fire(S,-3.2,-5.2,h=17)
        (S.foe('archer',1.9,-2.9,a=0,role='塔の壁の上から下の道を射る',y=8.7) if m=='watch_ruin' else S.foe('archer',.6,5.2,a=0,role='崩れ口の内から下の道を射る')); S.foe(S.turn(['spear','knight','elite']),-2,6.8,a=0,role='崩れ口の外を行き来する見張り'); grp(S,'見張り',-3.2,-5.2,PI,n=2)
        S.gift(1.8,-4.8,[('壁番の交代表','同じ名が二十日続く。二十一日目から、字が変わる'),('矢の数え','「外へ三百、内へ四百」')],('壁番の給金','武器箱の底','崩れ口の銭'),260)
    @scene('嘘の道しるべ', r=15, slope=(0,22), h=(6,500), steep=(.05,.8), road=(4,70),
           lure='等しい間で並ぶ積み石の列', story='積み石をたどれば村へ着く、と皆が信じていた。一つだけ、後から動かした者がいる', do='上から石を落とす者の下を抜けるか、先に登って斬る', gain='動かされた石の下の包み')
    def dohyo(S):
        S.face(S.up); q=above(S,6,19); S.need(q,'上の棚が無い')
        for k in range(4): S.put('cairn',(-6+k*4)+S.R(-.4,.4),-3+k*.9+S.R(-.4,.4),a=S.R(0,6),s=S.R(.85,1.15),must=k==1)
        S.put('bones',3.2,1.4); S.put('pack',2.4,.6); S.put('boulder_c',4.4,2.4,a=S.R(0,6)); S.put('rubble_small',1.6,2.6); u,v,dh=q; S.put('cairn',u+1.4,v+.8,s=.8); S.life('flag',u+1.4,v+.8,y=3,w=1.6,h=.8,c=[.5,.45,.36])
        S.foe('axe',u,v-.4,a=PI,role='棚の上から石を投げる',perch=1); S.foe('spear',u-2.6,v,a=PI,role='棚の上から石を落とす',perch=1); grp(S,'獣の追い',0,0,0,n=2)
        S.gift(3.6,.4,[('石の裏の印','「右」の字を削って「左」と彫り直してある'),('迷い手の地図','同じ谷を三度回った線')],('石の下の包み','道に迷った者の財布','案内人の取り分'),230)
    @scene('倒れた大像', r=14, slope=(0,26), h=(10,500), weight=.9,
           lure='横倒しの石像と、松明の煙', story='像の顔を削れば、像に見られずに済む。削る者たちは、顔の無い像の下で、初めて眠れた', do='槌の音に紛れて背から近づく', gain='像の胸の空洞')
    def ozo(S):
        S.face(S.down); S.shelf(7.5); S.put('colossus_fallen',0,-.6,a=PI/2+S.R(-.2,.2),s=S.R(.72,.86),must=1,tol=2.6); S.put('head_statue',-2.4,5.4,a=S.R(0,6),s=1.2); S.put('rubble_small',.8,3.4); S.put('rubble_small',-3.6,3.6); S.put('tools_dig',2.8,3.6); S.put('ladder_fallen',3.4,-1.6,a=.6); S.put('torch',-4.2,1.4); S.light(-4.2,1.4,2.2,r=11); S.life('smoke',-4.2,1.4,y=2.2,h=12)
        grp(S,'割る者たち',.6,4.2,PI); S.foe(S.turn(['monk','mourner','ringer']),-4.6,5.4,a=0,role='削られた顔を拾い集める')
        S.gift(2.2,3.4,[('削り屑の袋','「目の所だけは、別にしておくこと」'),('像の台座の銘','名の所が、三度書き直されている')],('像の胸の銀','石工の賃','奉納の古銭'),250)
    @scene('段々の墓', r=14, slope=(12,40), h=(6,400),
           lure='斜面に段で並ぶ墓標と、鳥の輪', story='上の段ほど新しい。最後の段は、掘る者の数より墓の数が多い', do='墓を掘る者を背から・起き上がる者に備える', gain='最上段の埋め残し')
    def danbaka(S):
        S.face(S.up)
        for r in range(3): S.ledge(0,-4+r*5,3.6,0.)   # 段は先に全部切る（置いた後に切ると、墓が浮く）
        for r in range(3):
            P=S.turn([['grave','grave_plank','grave'],['grave_plank','grave_ringstone','grave_slab_broken']])
            for k in range(3+r%2): S.put(P[k%3],-3.6+k*2.3+S.R(-.3,.3),-3.4+r*5+S.R(-.3,.3),a=PI+S.R(-.15,.15),s=S.R(.9,1.15))
        S.put('soil_mound',2.8,6); S.put('coffin_open',1.2,6.4,a=PI/2+S.R(-.2,.2)); S.put('lantern_post',-4.4,5.4); S.light(-4.4,5.4,3,r=11); S.life('crow',0,4,n=6,fly=1,R=9,up=12)
        grp(S,'墓を掘る',1.4,4.6,0); S.foe(S.turn(['mourner','headsman','monk']),-2.4,.6,a=0,role='墓標の名を一つずつなでて登る')
        S.gift(-1.2,7,[('墓守の割り付け','「一段に七つ。八つ目が要る時は、上へ」。段は十二まで書かれている'),('空の墓標','名は彫ってある。日付だけが無い'),('子の墓の鈴','振ると、下の段から同じ音が返る')],('埋め残しの供え','墓守の賃','棺の底の銭'),240)
    @scene('綱の途中の寝床', r=9, slope=(30,76), h=(10,600), weight=1.2,
           lure='崖の途中に張り出した板と、そこから出る煙', story='一日では登り切れない崖に、寝るだけの板を掛けた。先に起きた者が、後の者の綱を解いて行った', do='上から降りて、寝ている者の頭上を取る', gain='寝袋の下の路銀')
    def nedoko(S):
        S.face(S.down); S.shelf(3.8); S.put('deck_slab',.2,.8,a=S.R(-.2,.2),s=.9,tol=1.4); S.put('plank_stack',-1.8,-.6,a=.4); S.put('bedroll',.6,-.4,a=1.3); S.put('bed_straw',-.8,.6,a=.2); S.put('mooring_post',2.2,-1.4,s=1.4); S.put('rope_coil_2',1.6,-.8); S.put('hearth_pot',-1.9,1.2); S.life('smoke',-1.9,1.2,h=11,s=.8); S.life('fire',-1.9,1.2,s=.4); S.light(-1.9,1.2,.8,r=9)
        S.foe(S.turn(['axe','spear']),.4,.2,a=PI,role='眠る'); fixjob(S); S.foe(S.turn(['spear','archer','axe']),1.8,1.2,a=0,role='板の端で下を見張る')
        S.gift(.9,-1.8,[('寝る順の札','「下の者が先に起きること」。破った者の名が削られている'),('解かれた綱','切られていない。きちんと解いて、巻いてある')],('寝袋の下の路銀','板番の賃','岩の隙間の銭'),260)
    @scene('岩陰の隠れ家', r=10, slope=(22,70), h=(6,600), weight=1.1,
           lure='岩と岩の間に張った布の屋根と、薄い煙', story='追われて隠れ、見つからないまま年を取った。追う者は、とうに死んでいる', do='正面か、屋根の布の上から落ちて入る', gain='隠した荷')
    def kakurega(S):
        S.face(S.down); S.shelf(4.4); S.put(S.turn(['boulder_b','basalt','boulder_a']),-3.2,-1.4,a=S.R(0,6),s=S.turn([1.7,.5,1.7]),must=1,tol=2); S.put(S.turn(['boulder_a','boulder_b','boulder_c']),3.1,-1.2,a=S.R(0,6),s=1.7,tol=2); S.life('cloth',0,-1.2,y=2.9,w=4.6,h=1.6,a=0,c=[.40,.36,.28]); S.put('bed_plank',.4,-1.8); S.put('oke',-1.2,-.4); S.put('jars_row',1.2,-2.4); S.put('lamp_hand',-.4,-.8); S.light(-.4,-.8,.6,r=8); S.life('smoke',.8,.6,h=9,s=.7); S.life('fire',.8,.6,s=.4); S.put('rubble_wall',-1.6,2.2,a=.1); S.put('barricade',2.4,2.6,a=-.2,s=.8)
        S.foe(S.turn(['elite','axe','spear']),.2,-.2,a=0,role='入口から目を離さない'); S.foe(S.turn(['spear','axe']),-2.2,3.4,a=PI,role='水を汲んで戻った所。背が空いている')
        S.gift(1.6,-1.6,[('隠れ人の暦','「まだ来る」が毎日。ある日から「まだ来ない」'),('追手の回状','似顔の目の所に、指で擦った穴')],('隠した荷','逃げた夜の銭','床の下の包み'),270)
    @scene('石落としの台', r=11, slope=(26,72), h=(12,600), steep=(.10,1), weight=1.1,
           lure='崖の縁に積んだ石の山と、はためく布', story='下を通る者は敵だと決めた。最初に落とした石が、誰に当たったかは話さない', do='落ちて来る石の合間に登る・自分で梃子を引く', gain='台の下の武具')
    def ishiotoshi(S):
        S.face(S.down); S.shelf(4.2); S.put('boulder_e',-1.2,.8,a=S.R(0,6)); S.put('boulder_d',.6,-.2,a=S.R(0,6),s=.8); S.put('rubble_small',1.8,-1.4); S.put('stakes_row',-.2,1.8,a=S.R(-.1,.1),must=1,tol=1.5); S.put('rope_coil',-2.2,-1); S.life('flag',2.4,1,y=3,w=1.7,h=.8,c=[.34,.30,.26]); S.put('cairn',-2.6,-2,s=1.05)
        P=[(0,2.8),(S.R(-1,1),7),(S.R(-2,2),12),(S.R(-3,3),18)]
        if S.H(0,2.8)-S.H(P[3][0],18)>5: S.pour('boulder',P,(-.8,-.4))
        S.foe('axe',.2,.8,a=0,role='台の上から石を投げる',perch=1); S.foe(S.turn(['spear','axe']),1.8,-.6,a=0,role='台の上から石を落とす',perch=1); q=land(S,30,70,1.)
        if q: S.put('bones',q[0],q[1]); S.put('shield_broken',q[0]+1.2,q[1]+.6); S.item('echo','下を通った者の荷',q[0]-.8,q[1],210)
        S.gift(-1.8,-1.8,[('落とした数','正の字が三十。横に小さく「馬、一」「子、」で止まる'),('台の決まり','「灯を持つ者には落とすな」。その行に線が引いてある')],('石番の武具代','台の下の銭','落ちた者の兜'),260)
    @scene('登り切れなかった者', r=9, slope=(34,78), h=(14,600), weight=1.1,
           lure='岩に打った杭に結ばれ、風に鳴る赤い布', story='あと二手で上の棚だった。先に登った者は、覗き込み、手を出さなかった', do='布をたどって登り、上で待つ者と戦う', gain='あと二手の荷')
    def noborikire(S):
        S.face(S.down); q=above(S,6,20,22); S.need(q,'上の棚が無い'); S.shelf(3.4); S.put('bones',.4,.2,must=1); S.put('pack',1.2,-.4); S.put('rope_tangle',-.8,.6); S.put('helmet',-.2,1.4); S.put('mooring_post',-1.6,-1.6,s=1.2,tol=1.4); S.life('flag',-1.6,-1.6,y=2.2,w=1.9,h=.7,c=[.58,.12,.09])
        u,v,dh=q; S.life('flag',u*.5-.8,v*.5,y=1.6,w=1.5,h=.6,c=[.58,.12,.09]); S.foe(S.turn(['elite','axe','knight']),u,v,a=0,role='棚の上で、下を覗き込んでいる'); S.put('cairn',u-1.4,v,s=.8); S.item('echo',S.turn(['あと二手の荷','先に登った者の荷','半分に分ける筈の銭']),u+1.1,v+.3,440); S.life('smoke',u+.4,v-1,h=9,s=.6)
        S.gift(.9,.9,[('登り手の手帳','「あいつは手を出す。絶対に出す。先に」'),('結び綱の端','上の端に、結んだ跡が無い')],('落ちた者の財布','腰袋の銭'),180)
    @scene('断崖の書庫', r=10, slope=(24,72), h=(20,600), weight=.8,
           lure='棚に並ぶ壺と、書見台を照らす灯', story='沈む国の名簿を、高い所へ高い所へと移した。写す者は、もう誰の名か知らない', do='写す手が止まる前に背から', gain='名簿の束')
    def shoko(S):
        S.face(S.down); S.shelf(4.4); S.put('book_stand',0,-.4,a=PI,must=1); S.put('jars_row',-1.8,-2,a=.1); S.put('jars_row',1.6,-2.1,a=-.1); S.put('crate_coffer',2.6,-.6,a=-.6); S.put('candles',.5,-.7); S.put('lantern_post',-2.6,-.2,a=.5,must=1,tol=1.2); S.light(-2.6,-.2,3,r=12); S.put('tsukue',1.2,.8,a=2.8); S.put('paper',.4,1.2); S.put('fuda_bundle',-.9,.7); S.life('cloth',0,-2.4,y=2.6,w=4.2,h=1.5,a=0,c=[.46,.42,.34])
        S.foe(S.turn(['monk','mourner']),0,.6,a=PI,role='書見台へ向かい、名を写し続ける'); S.foe(S.turn(['knight','elite','spear']),2.,2,a=0,role='書庫の番')
        S.gift(-1.4,-1.4,[('名簿の最後の巻','途中から、同じ名が繰り返される。写す者が、行を見失っている'),('写し手の心得','「読むな。写せ」'),('空の壺の札','「この年は、書く者がいなかった」')],('写し手の筆代','名簿の封銀','壺の底の銭'),280)
    @scene('逆さの鐘楼', r=11, slope=(20,70), h=(16,600), weight=.8,
           lure='崖の縁の門に吊られた大きな鐘と、はためく布', story='下の谷へ音を落とすために、崖に鐘を吊った。谷の村が沈んでも、音だけは落とし続けた', do='鐘を鳴らして下の敵を誘い、上から選んで降りる', gain='門の根の寄進箱')
    def sakasa(S):
        S.face(S.down); S.shelf(4.4); S.put('bell_gate',0,1.4,a=S.R(-.08,.08),s=2.3,must=1,tol=2); S.mech('chime',0,1.4,r=1.8); S.put('mooring_post',-2.2,-.6,s=1.5); S.put('stone_carry',1.8,-.8); S.put('rope_coil',.8,-1.6); S.put('candles',-1.2,.2); S.life('flag',-2.2,-.6,y=2.6,w=1.7,h=.8,c=[.42,.38,.30]); S.light(-1.2,.2,.7,r=9)
        S.foe('ringer',-.6,-.4,a=0,role='刻を数え、撞く前に必ず一度、谷を覗く'); S.foe(S.turn(['spear','monk','axe']),2.2,-1.8,a=PI,role='綱を継ぐ')
        S.gift(1.4,-2.2,[('刻の帳','「谷より返事あり」。返事の刻は、毎日少しずつ早い'),('鐘の内の傷','外から打った跡ではない。内から叩いた跡')],('寄進箱の銀','鐘番の賃','谷の村の銭'),270)
    @scene('風穴の番', r=11, slope=(0,24), h=(6,500), steep=(.10,1), weight=2.2,
           lure='岩の割れ目から布と葉が高く舞い上がる', story='山が息をする所。昇った者は帰りにここへ落ちて来るので、番は下で待てばよかった', do='番を斬って、風に乗って上の棚へ昇る', gain='上の棚の荷')
    def kazaana(S):
        S.face(S.up); q=above(S,13,36,30); S.need(q,'上に昇る先が無い'); S.need(hasattr(S,'windhole'),'風穴の口が無い'); u,v,dh=q; a,b=u*.42,v*.42; S.windhole(a,b,r=S.R(3.4,4.6),h=min(40,round(dh+6)))
        for k,(m,du,dv) in enumerate([('boulder_b',-3.4,.4),('boulder_c',3.3,-.6),('boulder_e',2.4,2.6),('rubble_small',-2.6,-2.2)]): S.put(m,a+du,b+dv,a=S.R(0,6),s=S.R(.9,1.3),tol=1.8)
        S.life('flag',a-3,b+.4,y=2.8,w=2.,h=.7,c=[.60,.56,.46]); S.life('flag',a+3,b-.6,y=2.4,w=1.7,h=.6,c=[.50,.16,.12]); S.put('canvas_heap',a+1,b-3.6); S.put('rope_coil_2',a-1.4,b-3.4); S.put('bones',a+2.2,b-3)
        S.foe(S.turn(['spear','elite','axe']),a-.8,b-5,a=0,role='落ちて来る者を待ち、上だけを見ている'); S.foe(S.turn(['axe','spear']),a+3.4,b-5.4,a=.4,role='落ちた者の荷を分ける')
        pole(S,u+1.6,v+.6); S.item('echo',S.turn(['昇った者の荷','上の棚の銀','風番の隠し銭']),u,v+.4,380); S.put('cairn',u-1.4,v+.4,s=.8)
        S.gift(a+1.6,b-4.4,[('風の刻','「息は、吐く方が長い。急がずに乗れ」'),('落ちて来た物の覚え','帽子、笛、片方の靴。人、の所は数字だけ')],('風番の取り分','落ちた者の銭'),220)
    @scene('道の無い頂', r=11, slope=(0,62), h=(25,600), weight=40,
           lure='道の通じない頂で、一本だけはためく白い布', story='登る者と飛ぶ者だけが着ける。先に着いた者は、帰り方を考えずに来た', do='壁を登るか、風に乗って着き、狭い頂で一人の強い者と戦う', gain='この土地で一番の武具')
    def michinashi(S):
        S.need(any(q[3]==S.reg and math.hypot(q[0]-S.x,q[1]-S.z)<17 for q in ITADAKI),'道の無い頂ではない'); S.face(S.down); S.shelf(5.); pole(S,0,-2.6,h=5.6,w=3.2,hh=1.5,c=(.80,.79,.74)); S.put(S.turn(['throne','helm_spear','giant_anchor','bell_gate','column_fallen']),0,-.8,s=S.turn([1.,1.6,.5,1.8,.45]),must=1,tol=2.5); S.put('bones',1.8,1.2); S.put('cairn',-2.4,.8,s=.9); S.put('canvas_heap',2.4,-1.4); S.put('rope_coil_2',-1.4,2.2); S.put('candles',.8,-1.4)
        S.foe(dict(shimo='elite',sake='chamberknight',oto='headsman',kuro='hammerer',ashi='reedknight',shio='knight')[S.reg],.2,1.8,a=0,role='道の無い頂の主。来た者の帰り道になる'); S.life('gull',0,0,n=4,fly=1,R=12,up=8)
        S.gift(-.8,-2.,[('頂の覚え書き','「降り方は、降りてから考える」'),('白い布の端','名が一つ。その下に、同じ字で「次の人へ」')],('頂の主の持ち物','登り切った者の銭'),420)
    @scene('焼かれた隊商', r=17, slope=(0,14), h=(4,560), road=(3,90), weight=1.1,
           lure='荷車の列と、まだ上がる煙', story='追われて止まったのではない。前の車が止まり、後ろの車が火を付けた', do='列の両側から来る者を、車を盾に受ける', gain='縛られたままの荷')
    def taisho(S):
        S.face(S.road); S.put('caravan_wreck',0,0,a=S.R(-.2,.2)+PI/2,must=1,tol=2.2); S.life('smoke',.4,0,h=18,s=1.2); S.life('fire',.4,.4,s=.6); S.light(.4,.4,1.,r=11); S.put('bones',-3.4,2.6); S.put('arrows_ground',2.8,3.2); S.put('sack_salt_torn',4.8,2.6); S.put('kutsu_small',-1.4,3.6); S.put('pack',-5.6,-2.8); S.life('crow',0,0,n=5,fly=1,R=9,up=12)
        grp(S,S.turn(['漁る者たち','列','獣と亡骸']),1.2,4.2,PI); S.foe(S.turn(['elite','spear','axe']),-4.6,-3.4,a=0,role='車の陰で、来た道を見ている')
        S.gift(-6.2,1.8,[('隊の約束','「何があっても止まるな」。前の車の者の字'),('焦げた荷札','宛先は、火を付けた車の家')],('縛られた荷','隊商の銀','焼け残りの箱'),270)
    @scene('木の物見台', r=11, slope=(0,20), h=(10,560), relief=(12,400), weight=1.3,
           lure='縁に立つ、傾いた木の物見台', story='来る者を見張る台。見張りは、来る者より、降りられなくなった自分を見ている', do='梯子を登って射手を斬り、床から飛ぶ', gain='床の上の見張り箱')
    def monomidai(S):
        S.face(S.down); S.shelf(5); S.put('watch_wood',0,0,a=PI+S.R(-.12,.12),must=1,tol=1.6); S.foe('archer',.2,.5,a=0,role='台の床から射る',y=6.12); S.item('echo',S.turn(['見張り箱の銀','射手の矢代','台の床の包み']),-.6,-.5,360,y=6.2); S.put('barrels',3.4,-1.8); S.put('arrows_ground',2.4,3.4); S.put('firewood',-3.4,-1.6); fire(S,-3.6,2.2,h=12); S.put('stool_pair',-2.4,3.4)
        S.foe(S.turn(['spear','axe','spear']),-2.6,1.2,a=1.8,role='火に当たる'); fixfire(S,-3.6,2.2); q=land(S)
        if q: S.put('crate_open',q[0],q[1]); S.put('torch',q[0]+1.6,q[1]-.6); S.light(q[0]+1.6,q[1]-.6,2.2,r=9); S.item('echo','物見から見えていた荷',q[0]-.8,q[1]+.6,260)
        S.gift(3.2,1.2,[('見張りの交代','「下りる者は、次の者が登ってから」。次の者の欄は空'),('床板の刻み','遠くの煙の数。日ごとに減り、最後は自分の所の一本')],('台の下の銭','矢束の代'),200)
    @scene('狼煙の継ぎ所', r=12, slope=(0,24), h=(30,600), relief=(20,500), weight=2.,
           lure='峰から真っ直ぐ上がる、太い狼煙', story='見えた煙と同じ煙を上げるのが決まり。初めの一本を誰が上げたのか、もう辿れない', do='狼煙に乗って高く昇り、次の峰へ飛ぶ', gain='次の峰へ渡す筈の物')
    def noroshi(S):
        S.face(S.down); S.shelf(5); m='signal_fire' if 'signal_fire' in S.W.size else 'firepan'; S.put(m,0,0,a=S.R(-.2,.2),s=1. if m=='signal_fire' else 2.,must=1,tol=1.6); S.life('fire',0,0,y=S.W.size[m][1]*(1. if m=='signal_fire' else 2.)*.8,s=1.5); S.life('smoke',0,0,y=3.4,h=46,s=2.4); S.light(0,0,4.,r=18); S.put('woodpile',3.2,-1.6); S.put('firewood',2.2,1.8); S.put('barrels',-3.2,-1.8); S.put('rubble_wall',-3.4,2.2,a=1.2); S.put('oil_jar',-2.,.8); S.put('stool_pair',1.8,-2.8)
        S.foe(S.turn(['axe','elite','axe']),2.4,.6,a=-PI/2,role='薪をくべる'); S.foe(S.turn(['spear','archer','spear']),-1.4,3.4,a=0,role='次の峰の煙を見張る'); grp(S,'見張り',-.6,-3.2,PI,n=1)
        S.gift(-2.6,-3.,[('煙の読み','「一本は、見えた。二本は、見えない。三本は、来るな」'),('継ぎ番の帳','「南より一本。北へ一本」。同じ行が、三年ぶん'),('濡れた薪','わざと濡らしてある。煙だけを、できるだけ長く')],('次の峰への荷','狼煙番の賃','灰の下の銀'),260)
def fixfire(S,u,v):
    """role='火に当たる' の者へ、火の場所を付ける"""
    x,z=S.w(u,v)
    for q in S.F_:
        if q.get('role')=='火に当たる' and not q.get('job'): q['job']=dict(k='sit',at=[q['x'],q['z'],q['a']],fire=[round(x-S.x,2),round(z-S.z,2),.2])
