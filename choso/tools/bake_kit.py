"""各地方の部品（kit）を造形し、game/assets/kit.bin・kit.json と design/kit.json を書き出す。
python bake_kit.py --meta        寸法表だけを書き出す
python bake_kit.py 名前…          その部品だけを作り直す（終わったものは CACHE に残る）
python bake_kit.py               まだ無い部品だけを作り、全部をまとめる
建築と木組みは「輪郭の押し出し・筒・板」で組み（エッジが立ち、三角形が少ない）、岩・氷・骨・珊瑚は距離場(sdfkit)から起こす。
形式は env.bin と同じ（position f32x3, [normal,ao] int8x4, index u16）。材が2つ以上の部品は index を材ごとに並べ、json の g:[[材,開始,個数]…] で示す。g を読まなければ全体が mat の1材で描ける。"""
import sys, os, json, time, math
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
ROOT=os.path.join(HERE,'..'); OUT=os.path.join(ROOT,'game/assets'); CACHE=os.environ.get('CHOSO_KIT','/tmp/choso_kit'); os.makedirs(CACHE,exist_ok=True)
A=np.array; pi=math.pi
# ───────── 寸法表（地方班との約束。大きさは変えない）─────────
def B(x,z,w,l,h,b=-3): return dict(x=round(x,2),z=round(z,2),w=round(w,2),l=round(l,2),h=round(h,2),b=round(b,2))
def C(x,z,r,h,b=-3): return dict(x=round(x,2),z=round(z,2),r=round(r,2),h=round(h,2),b=round(b,2))
def P(x,z,w,l,y0,y1=None,a=0): return dict(x=x,z=z,a=round(a,4),w=w,l=l,y0=y0,y1=y0 if y1 is None else y1)
def ramp(x,z,w,l,y0,y1,n,up=None,b=-3):
    """斜路の下を塞ぐ箱の列。上面は路面より少し低い（歩く人が引っ掛からない）。up を渡すと路面より up 高い手すり"""
    r=[];s=(y1-y0)/(2*l)
    for i in range(n):
        z0=-l+2*l*i/n; z1=-l+2*l*(i+1)/n; lo=y0+(z0+l)*s; hi=y0+(z1+l)*s; t=(max(lo,hi)+up) if up is not None else min(lo,hi)-.5*abs(s)-.1
        if t>.15 or up is not None: r.append(B(x,z+(z0+z1)/2,w,l/n,t,b))
    return r
def ring(R,r,n,h,gaps=(),b=-3,x=0,z=0):
    """円い壁。gaps=(角度,半幅rad)。角度は +z が 0、+x が π/2"""
    o=[]
    for i in range(n):
        a=2*pi*i/n
        if any(abs((a-g+pi)%(2*pi)-pi)<w for g,w in gaps): continue
        o.append(C(x+math.sin(a)*R,z+math.cos(a)*R,r,h,b))
    return o
MATS={
 'masonry':dict(tex='masonry',scale=.34,bump=1.15),'rock':dict(tex='rock',scale=.26,bump=1.2,tint=[.92,.9,.86]),'bark':dict(tex='bark',scale=.8,bump=1.2),
 'iron':dict(tex='iron',scale=1.1,metal=.75,bump=.5),'cobble':dict(tex='cobble',scale=.4,bump=1.1),
 'stone':dict(tex='stone',scale=.45,bump=1.,note='目地の無い切石：窓枠・蛇腹・柱・笠石'),'blackstone':dict(tex='masonry',scale=.34,bump=1.15,tint=[.40,.38,.39],note='黒砂の炉浜の石積み（煤けた玄武岩）'),'blackcut':dict(tex='stone',scale=.45,bump=1.,tint=[.40,.38,.39],note='その切石'),'slate':dict(tex='slate',scale=.2,bump=1.2,note='屋根の石板'),'basalt':dict(tex='basalt',scale=.3,bump=1.1,note='玄武岩・鉱滓。黒い岩場にも'),'ice':dict(tex='ice',scale=.22,bump=.8,tint=[.92,.98,1.14],note='青い氷'),
 'snow':dict(tex='snow',scale=.3,bump=.7,note='地面用'),'salt':dict(tex='salt',scale=.35,bump=1.,note='塩の皮。白塩の原の地面にも'),'bone':dict(tex='bone',scale=.5,bump=.9,note='骨・珊瑚'),
 'blacksand':dict(tex='blacksand',scale=.3,bump=1.,note='地面用'),'peat':dict(tex='peat',scale=.35,bump=1.,note='落ち葉と泥炭。地面用'),'thatch':dict(tex='thatch',scale=.5,bump=1.1,note='葦葺き・縄・網'),'cloth':dict(tex='cloth',scale=.8,bump=.7,tint=[.33,.285,.22],note='帆布・旗')}
# 実物スキャンの質感（docs/13「部品の材質」2 の形）。detail は近くで重ねてほしい継ぎ目の無い質感。小物は4つで1枚を分け合う
SCANMAT={'rock':'boulder_a boulder_b boulder_c boulder_d boulder_e slab_a mossrock greyrock cliff_a cliff_b face_a face_b coast_a coast_b shorerock_a','bark':'trunk_a trunk_b stump_a stump_b roots_a tree_a tree_b tree_c','stone':'queen','wood':'doorleaf props1','rock ':'props2'}
ATLAS={'props1':('barrel','crate_a','crate_b','bucket'),'props2':('lambis','firepit','drybranch')}
SLOT={n:(k,i) for k,v in ATLAS.items() for i,n in enumerate(v)}
for t,v in SCANMAT.items():
    for k in v.split(): MATS['scan:'+k]=dict(uvtex='scan_'+k,bump=1.,detail=t.strip(),detailScale=round((MATS[t.strip()]['scale'] if t.strip()!='wood' else .55)*2.6,2))
# 木は部材ごとに目の向きを持つ UV を使う（板の長手に目が通る）
TIM={'red':'timber_red','timber_red':'timber_red','timber':'timber','timber_grey':'timber_grey','timber_tar':'timber_tar','wood':'timber','plank':'timber','greywood':'timber_grey','tarwood':'timber_tar'}
MATS.update({'timber':dict(uvtex='wood',bump=.95,detail='rock',detailScale=1.3,soil=.55,note='木。目は部材の長手に通る'),'timber_grey':dict(uvtex='wood',bump=1.05,detail='rock',detailScale=1.3,soil=.55,tint=[1.75,1.72,1.66],note='潮と日で白茶けた木'),'timber_tar':dict(uvtex='wood',bump=.8,detail='rock',detailScale=1.3,soil=.5,tint=[.34,.31,.29],note='瀝青を塗った木'),
 'v_rubble':dict(uvtex='v_rubble',bump=1.05,detail='rock',detailScale=1.1,soil=.8,note='荒石積み。村の壁と石垣'),'v_plaster':dict(uvtex='v_plaster',bump=.95,detail='rock',detailScale=1.4,soil=.85,note='石灰の漆喰'),'v_plaster2':dict(uvtex='v_plaster',bump=.95,detail='rock',detailScale=1.4,soil=.85,tint=[.82,.73,.62],note='古い漆喰・土の混じる塗り直し'),'thatch_sea':dict(tex='thatch',scale=.5,bump=1.1,tint=[1.42,1.44,1.46],note='潮と日で白茶けた藁'),'nail_new':dict(tex='stone',scale=1.6,metal=1.,bump=.06,tint=[.80,.82,.86],note='打ったばかりの釘。錆びていない鉄'),'v_cut':dict(uvtex='v_plaster',bump=1.1,detail='rock',detailScale=1.6,soil=.8,tint=[.64,.59,.53],note='村の切石。角・戸口・窓の縁'),'v_flag':dict(uvtex='v_flag',bump=1.05,detail='rock',detailScale=1.1,soil=.8,note='路地の敷石'),'slate_one':dict(tex='stone',scale=.7,bump=1.3,tint=[.47,.50,.53],note='一枚ずつ葺いた石の瓦'),'timber_red':dict(uvtex='wood',bump=.95,detail='rock',detailScale=1.3,soil=.45,tint=[.86,.37,.29],note='褪せた赤い塗りの木'),'clay':dict(tex='stone',scale=.9,bump=.55,tint=[1.12,.60,.38],note='素焼き'),'clay_dark':dict(tex='stone',scale=.9,bump=.35,tint=[.36,.29,.24],note='黒ずんだ釉の焼き物'),'leather':dict(tex='bark',scale=1.6,bump=.35,tint=[.9,.62,.42],note='革'),'weed':dict(tex='thatch',scale=1.1,bump=.8,tint=[.38,.55,.30],note='海藻・苔'),'shell':dict(tex='salt',scale=1.4,bump=.5,tint=[.95,.88,.78],note='貝'),
 'bronze':dict(tex='iron',scale=1.2,metal=.8,bump=.35,tint=[.95,1.25,.95],note='緑青の出た青銅'),'burlap':dict(tex='cloth',scale=1.2,bump=1.2,tint=[.42,.34,.23],note='麻袋'),'linen':dict(tex='cloth',scale=1.1,bump=.8,tint=[.72,.68,.60],note='生成りの布'),'dyed':dict(tex='cloth',scale=1.,bump=.7,tint=[.26,.085,.07],note='褪せた赤の布'),'fish':dict(tex='bone',scale=1.6,bump=.8,tint=[.62,.50,.36],note='干した魚・肉'),'wax':dict(tex='stone',scale=1.,bump=.2,tint=[2.6,2.35,1.7],note='蝋'),'ash':dict(tex='blacksand',scale=.8,bump=.8,tint=[2.4,2.35,2.3],note='灰')})
ALIAS={'cloth':'burlap','shell':'salt','blackcut':'slate_one','blacksand':'peat','ash':'salt'}   # 材の数を抑えるため、ほとんど同じ色の材を一つにする
for k_ in ALIAS: MATS.pop(k_)
K={}
def D(n,size,mat,desc,origin='底面の中心。y=0 が地面',col=(),plat=(),tris=None,**k): K[n]=dict(size=list(size),origin=origin,mat=mat,desc=desc,col=list(col),plat=list(plat),tris=tris,far=size[1]>6,**k)
# 白塩の原
D('whale_rib',(10,8.5,1.8),'bone','鯨の肋骨ひと組。z方向に 2.5〜3m 間隔で並べると骨の回廊になる。間は幅6mで馬でも通れる','二本の根元の中間。根元は 0.8m 埋まる',[C(-3.9,0,.55,5),C(3.9,0,.55,5)],tris=1500)
D('whale_skull',(5.2,3.8,9.5),'bone','鯨の頭骨。吻先が +z。顎の骨の下に潜れる（幅2.2m・高さ2m）。目印や小さな隠れ場に','底面の中心。頭の後ろが -z',[C(-1.9,-3.1,.8,3.4),C(1.9,-3.1,.8,3.4)]+[B(s*2.35,-.6,.36,2.0,.95) for s in(-1,1)]+[B(s*1.95,2.3,.36,1.0,.62) for s in(-1,1)],tris=2200)
D('salt_pillar',(3,6,3),'salt','風に削られた塩の柱。くびれがあり、群れで置くと視線を切れる',col=[C(0,0,1.05,5.6)],tris=900)
D('lighthouse',(13,38,13),'masonry','折れた灯台。戸口は +z 側（幅2m）で一階に入れる（内径6.4m）。海側の上半分が欠けた影が遠くから目印になる',col=ring(4.35,.85,18,34,[(0,.42)])+[B(-1.75,5.1,.6,.7,4.2),B(1.75,5.1,.6,.7,4.2)],tris=6500,light=[0,31,0])
D('jetty',(3.4,3,10),'wood','桟橋。床は y=1.6、z方向に10mで継ぎ足せる。床板が抜けた所があるが判定は平ら','海底側。床が y=1.6、杭は y=-3 まで伸びる',[C(x,z,.18,2.6) for x in(-1.6,1.6) for z in(-4.4,0,4.4)],[P(0,0,1.45,5,1.6)],tris=1900)
D('boat',(2,1.3,5.6),'wood','手漕ぎの小舟。伏せる(rz=π, y+1.1)と隠れ場の目隠しにもなる',col=[B(0,0,.8,2.4,.75)],tris=1400)
D('net_rack',(4.6,2.7,1.4),'wood','網干し。破れた網と浮きが垂れる。細く向こうが透ける',col=[C(-2.05,0,.2,2.5),C(2.05,0,.2,2.5)],tris=1200)
# 葦の沈み森
D('mangrove',(8,8.5,8),'bark','支柱根で立つ沈み木。根の間は通れない。苔が垂れる','水面下の泥。根は y=-0.6 まで',[C(0,0,1.25,3.2),C(0,0,.5,7)],tris=3200)
D('willow',(9.5,9.5,9.5),'bark','枯れ柳。細い枝が地面近くまで垂れ、人影を半分隠す',col=[C(0,0,.6,6)],tris=3600)
D('reedhut',(6.4,5.2,6.4),'thatch','葦葺きの円い小屋。戸口は +z（幅1.8m）で中に入れる（内径4.6m）',col=ring(2.6,.33,22,2.4,[(0,.42)]),tris=2600)
D('boardwalk',(2.6,1.4,8),'wood','沼の板道。床は y=0.7、z方向に8mで継ぎ足せる。板が歪み、手すりは片側だけ残る','泥の面。床が y=0.7、脚は y=-3 まで',[C(1.2,z,.12,1.6) for z in(-3.6,0,3.6)],[P(0,0,1.05,4,.7)],tris=1700)
D('root_arch',(11,7.5,4.5),'bark','巨木の根がつくる門。くぐれる幅5m・高さ4.6m。地方の入口や分かれ道の印に',col=[C(-4.2,0,1.2,6),C(4.2,0,1.2,6),C(-5.5,.4,.9,1.6),C(5.5,.4,.9,1.6)],tris=3400)
D('lantern_post',(1.3,3.5,.5),'wood','傾いた灯り柱。灯は light の位置',col=[C(-.35,0,.16,3.3)],tris=520,light=[.42,2.42,0])
# 段々の王都
D('cityhouse_a',(10,19,9.4),'masonry','四階建ての切妻の町家（段破風）。一階を +z の戸口（x=-1.5・幅2m）から裏の -z の戸口（x=2.5・幅1.9m）へ通り抜けられる。天井高4m',col=[B(-3.75,4.2,1.25,.32,15),B(2.25,4.2,2.75,.32,15),B(-1.725,-4.2,3.275,.32,15),B(4.225,-4.2,.775,.32,15),B(-4.7,0,.32,4.5,15),B(4.7,0,.32,4.5,15)]+[B(sx*5.42,z,0.45,0.33,8) for sx in(-1,1) for z in (-3.3,0,3.3)],tris=5200)
D('cityhouse_b',(13.5,17.5,10),'masonry','角に丸い張り出し塔を持つ三階建ての広い町家。中には入れない。街路の角（+x,+z）に向ける',col=[B(0,0,6,4.5,12),C(5.6,4.1,1.75,15)]+[B(x,4.95,.32,.5,8) for x in(-5.75,-2.95,-.15,2.75)],tris=5200)
D('cityhouse_c',(10,16.5,9.4),'masonry','正面が崩れ落ちた町家。+z 側が開き、一階と、残った二階の床（y=4.2、奥半分）に立てる。二階へは隣の屋根や階段を置いて繋ぐ',col=[B(-4.7,0,.32,4.5,13),B(4.7,0,.32,4.5,9),B(0,-4.2,5,.32,14),B(-4,4.2,1,.32,7),B(4.3,4.2,.7,.32,3.4)]+[B(-5.42,z,.45,.33,8) for z in(-3.4,-.2)]+[B(5.42,z,.45,.33,4.5) for z in(-3.4,-.6)]+[B(x,-4.95,.33,.48,8) for x in(-4.65,4.65)],plat=[P(0,-1.95,4.4,1.95,4.2)],tris=4600)
D('stairs',(6,4.9,9.6),'masonry','大階段。手前(-z)の y=0 から奥(+z)の y=4 へ、長さ9m・歩ける幅5m。両脇に欠けた袖壁','下端の中心ではなく階段全体の中心。y=0 は下の地面',ramp(0,0,2.5,4.5,0,4,5)+ramp(-2.75,0,.25,4.5,0,4,5,.35)+ramp(2.75,0,.25,4.5,0,4,5,.35),[P(0,0,2.5,4.5,0,4)],tris=1500)
D('bridge',(6.4,11,20),'masonry','石のアーチ橋。z方向に渡る。路面は端が y=0、中央が y=0.9、歩ける幅4.6m、支間18m','路面の端の高さが y=0（両岸の地面に合わせる）。橋脚は y=-10 まで',[B(-2.65,0,.35,10,1.7,-.6),B(2.65,0,.35,10,1.7,-.6),B(0,-9.6,2.9,.4,-.4,-10),B(0,9.6,2.9,.4,-.4,-10)],[P(0,-5.75,2.35,4.25,0,.9),P(0,0,2.35,1.55,.9),P(0,5.75,2.35,4.25,.9,0)],tris=3200)
D('citywall',(12,14,4),'masonry','城壁ひと区切り（x方向に12mで連なる）。+z が外側。歩廊は y=12.4、幅2.1m','底面の中心。+z が外。裾は y=-3 まで',[B(0,0,6,1.7,12.25),B(0,1.6,6,.4,14,11)]+[B(x,-2.15,.46,.5,9) for x in(-4,4)],[P(0,-.27,6,1.45,12.4)],tris=2600)
D('citywall_ruin',(12,14,9),'masonry','崩れた城壁。citywall と同じ端を持ち、間に挟める。中央が高さ約3.5mまで落ち、両側に瓦礫の山。攻め口・抜け道に','底面の中心。+z が外。裾は y=-3 まで',[B(-4.9,0,1.1,1.7,12.25),B(4.9,0,1.1,1.7,12.25),B(-2.9,0,.9,1.7,7.2),B(2.9,0,.9,1.7,8),B(0,0,2,1.7,3),B(-5.3,1.6,.7,.4,14,11),B(5.3,1.6,.7,.4,14,11)],[P(-5.1,-.27,.85,1.45,12.4),P(5.1,-.27,.85,1.45,12.4)],tris=9000)
D('citygate',(17,21,8),'masonry','双塔の城門。通り道は幅4.6m・高さ7m、奥行き6.4m。落とし格子が途中で止まっている。両脇に citywall が x=±14.3 で繋がる','底面の中心。+z が外',[C(-5.4,1,3.1,20),C(5.4,1,3.1,20),B(-4.6,-1,2.25,2.3,14),B(4.6,-1,2.25,2.3,14)]+[B(s*2.75,3.35,.40,.3,5) for s in(-1,1)]+[B(s*5.6,-3.8,.52,.52,9) for s in(-1,1)],tris=6800)
D('butt_tower',(10,27,10),'masonry','控え壁つきの塔。入れない。壁の折れ目や坂の終わりを締める',col=[B(0,0,3.45,3.45,25)]+[B(sx*2.85,sz*4.15,.52,.8,20) for sx in(-1,1) for sz in(-1,1)]+[B(sx*4.15,sz*2.85,.8,.52,20) for sx in(-1,1) for sz in(-1,1)],tris=4600)
D('belfry',(34,150,34),'masonry','大鐘楼。世界の中心の目印。四方の大アーチ（幅10m・高さ17m）で下を通り抜けられ、一階は 21m 四方の吹き抜けの広間（戦える）。高さ52mに潮を示す大きな環。冠の飛び梁が一本欠け、尖塔がわずかに傾く。欠けた側は +x+z',col=[B(sx*9.2,sz*11.9,4,1.5,60) for sx in(-1,1) for sz in(-1,1)]+[B(sx*11.9,sz*9.2,1.5,4,60) for sx in(-1,1) for sz in(-1,1)]+[B(sx*11.4,sz*14.9,1.35,1.85,40) for sx in(-1,1) for sz in(-1,1)]+[B(sx*14.9,sz*11.4,1.85,1.35,40) for sx in(-1,1) for sz in(-1,1)]+[B(sx*13.6,sz*13.6,1.5,1.5,34) for sx in(-1,1) for sz in(-1,1)]+[B(sx*6.45,sz*13.75,.95,.8,12) for sx in(-1,1) for sz in(-1,1)]+[B(sx*13.75,sz*6.45,.8,.95,12) for sx in(-1,1) for sz in(-1,1)],tris=13500,light=[0,82,0])
D('statue',(2.4,5.4,2.4),'masonry','冠を戴き、布で顔を覆い、書を捧げる女の石像。台座つき。+z が正面',col=[B(0,0,1.05,1.05,5)],tris=1800)
D('fountain',(6.4,4.4,6.4),'masonry','涸れた八角の噴水。縁の高さ0.85m。広場の中心や輪を描く戦いの軸に',col=[C(0,0,3.05,.85),C(0,0,.75,4.2)],tris=2400)
D('roof_ruin',(9.5,6.2,8.5),'slate','落ちた大屋根。小屋組みがむき出しで、片側の瓦が残る。下をくぐれる（高さ2.4m）','底面の中心。地面に置いても壁の上に載せてもよい',[B(-4.3,0,.35,4,1.6)]+[C(4.25,z,.28,1.8) for z in(-3.3,0,3.2)],tris=2600)
# 黒砂の炉浜
D('foundry',(24,18,16),'blackstone','鋳造所の大屋。x方向に長い。+z の大戸口（x=0・幅5m）と -x 端の戸口（幅4m）から入れる。屋根は半分落ち、奥に炉。小さな拠点の本体になる',col=[B(-7.15,7.4,4.65,.5,11),B(7.15,7.4,4.65,.5,11),B(0,-7.4,11.8,.5,11),B(11.4,0,.5,7.5,11),B(-11.4,4.7,.5,2.7,11),B(-11.4,-4.7,.5,2.7,11),B(8,-3,2.4,2.6,9)]+[B(x,sz*8.55,.5,.7,6) for x in(-11.2,-8.25,-5.55,-3.35,3.35,5.55,8.25,11.2) for sz in(-1,1)]+[B(-12.45,z,.62,.5,9) for z in(-6.6,-2.9,2.9,6.6)]+[B(12.45,z,.62,.5,7) for z in(-6.6,6.6)]+[C(x,z,.55,9) for x in(-6,0) for z in(-3.4,3.4)],tris=6800,light=[5.4,1.4,-3])
D('chimney',(8,45,8),'masonry','大煙突。口が欠け、鉄の帯が巻く。炉浜のどこからでも見える縦の目印',col=[B(0,0,3.5,3.5,5),C(0,0,2.7,44)],tris=2600,light=[0,44,0])
D('crucible',(4.4,3.8,3.4),'iron','傾いた大坩堝。支え台つき。注ぎ口は +z',col=[C(0,0,1.4,3.6,.45),B(-1.9,0,.24,1.05,2.5),B(1.9,0,.24,1.05,2.5),B(0,-1.15,1.8,.1,.22)],tris=1500,light=[0,3,.6])
D('slag',(5.4,1.7,4.6),'basalt','流れて固まった鉱滓の盛り上がり',col=[C(0,0,1.7,1.2)],tris=800)
D('basalt',(8,7,7),'basalt','柱状節理の群れ。六角の柱が段々に並ぶ。並べて崖の足元や海辺の壁に',col=[C(-1.2,-.8,2.3,6),C(1.8,.6,1.9,3.6),C(-.6,2,1.5,2.2)],tris=1700)
D('chain_post',(2.2,4.2,2.2),'iron','大鎖を巻いた係留柱。鎖の端が +z へ垂れる',col=[C(0,0,.75,4)],tris=1500)
D('gantry',(3.6,7.2,12),'wood','鋳造所の高い渡り。床は y=5、z方向に12mで継ぎ足せる。歩ける幅2.4m。はしごは無いので地形か階段で上がる','底面の中心。脚は y=-3 まで',[C(x,z,.25,4.8) for x in(-1.45,1.45) for z in(-5.2,0,5.2)]+[B(-1.35,0,.08,6,6.1,4.6),B(1.35,0,.08,6,6.1,4.6)],[P(0,0,1.25,6,5)],tris=2600)
# 大裂け目
D('coral_a',(4.4,4,4.4),'bone','枝珊瑚の大株。骨のように白く枯れている',col=[C(0,0,.6,2.6)],tris=2200)
D('coral_b',(4.6,2.4,4.2),'bone','卓状と筒状の珊瑚の塊。低い遮蔽に',col=[C(0,0,1.4,1.7)],tris=1600)
D('sunken_hall',(18,14,26),'masonry','沈んだ広間。床は y=0.6、歩ける 13×23m。±z の戸口（幅4.4m）を通り抜けられる。列柱と落ちた屋根。戦いの場にできる','底面の中心。土台は y=-3 まで',[B(-7.4,0,.7,12.2,9),B(7.4,0,.7,12.2,9)]+[B(sx*4.75,sz*12,2.55,.6,11) for sx in(-1,1) for sz in(-1,1)]+[C(sx*4.4,z,.6,7) for sx in(-1,1) for z in(-7.5,-2.5,2.5,7.5) if not(sx==1 and z==2.5)]+[B(0,0,8,12.4,.4),C(3.6,3.4,.95,1.6),C(1.4,5.6,.95,1.6)]+[B(sx*8.65,z,.55,.46,8 if not(sx>0 and z==2.5) else 5) for sx in(-1,1) for z in(-12,-7.4,-2.5,2.5,7.4,12)],[P(0,0,6.65,12.4,.6),P(0,13.4,2.3,1,.6,0),P(0,-13.4,2.3,1,0,.6)],tris=9000)
D('giant_anchor',(9.5,12,4),'iron','巨船の錨。片腕が地に埋まり傾く',col=[C(0,0,.8,9),C(-2.4,0,1.2,2),C(2.4,0,1.2,3)],tris=1700)
D('ship_broken',(10,16,22),'wood','真ん中で折れた大船の前半分。舳先が +z で持ち上がる。折れ口（-z）から船底に入れる（幅4m）。中は傾いた床','底面の中心。折れ口が -z',[B(s*2.6,-5.4,.8,3.95,7) for s in(-1,1)]+[B(s*2.15,-.1,.95,1.4,8) for s in(-1,1)]+[B(s*2.4,2.6,1.1,1.4,9,.9) for s in(-1,1)]+[B(-2,6.4,.9,2.4,9,1),B(2,6.4,.9,2.4,9,1),B(0,8.6,1.6,1,10,1),C(0,6.4,1.9,2.6),C(2.6,3.6,1.1,1.6),C(-2.5,8.6,1.2,1.8)],[P(0,-5.4,1.6,3.9,.68,2.02),P(0,-.15,1.1,1.35,2.02,2.49)],tris=8200)
D('ledge_stairs',(5,7,13),'rock','崖に刻まれた石段。手前(-z)の y=0 から奥(+z)の y=6 へ、長さ12m・歩ける幅3m。+x 側は崖の壁、-x 側は落ちる','全体の中心。y=0 は下の地面。+x 側を崖に埋める',ramp(0,0,1.5,6,0,6,6)+[B(2,-3,.5,3,4.6),B(2,3,.5,3,7.6)],[P(0,0,1.5,6,0,6)],tris=2400)
# 霜鳴きの嶺
D('ice_spire',(5.5,13,5.5),'ice','氷の尖塔。押し上げられた海氷の割れ柱',col=[C(0,0,1.9,9)],tris=1500)
D('frozen_ship',(16,28,36),'wood','氷に閉じた大船。舳先が +z。甲板は y=6（幅5.6m・長さ22m）。+x 側の雪の斜面から甲板へ登れる','氷の面。船底は氷の下',[B(-3.3,0,.4,11.5,7.2),B(3.3,-7.6,.4,4.4,7.2),B(3.3,6.4,.4,5.6,7.2),B(0,0,3.3,12,5.6),C(0,14,2,6.5),B(0,-13.6,3.2,1.8,9.5),C(0,3.6,.5,20),C(0,-6,.45,16),B(0,-.4,1.2,1.5,6.8,5.7),C(0,11.4,.38,18)],[P(0,0,3.2,11.6,6),P(7.1,-1.3,1.7,4.2,6,0,pi/2)],tris=12000)
D('ice_wall',(13,9.5,4.5),'ice','氷の壁。x方向に12mで連なる。つららが下がる',col=[B(0,0,6.2,1.5,8.5)],tris=2000)
D('pine_dead',(6,14,6),'bark','立ち枯れの松。折れた枝が段々に残る',col=[C(0,0,.4,11)],tris=1700)
D('cairn',(1.9,2.2,1.9),'rock','積み石。道しるべ。上に獣の角',col=[C(0,0,.65,1.6)],tris=800)
D('tent',(4.6,2.9,5),'cloth','裂けた幕舎。+z から入れる（幅2m）',col=[B(s*1.72,0,.26,2.3,.9) for s in(-1,1)]+[B(s*1.22,0,.26,2.3,1.9,.9) for s in(-1,1)]+[B(0,-2.35,1.9,.12,2)],tris=900)
# どこでも
D('barricade',(4.2,2.1,1.8),'wood','尖らせた杭の柵',col=[B(0,0,1.95,.45,1.5)],tris=620)
D('cart',(2.3,2.2,4.6),'wood','片輪の外れた荷車',col=[B(0,-.3,.95,1.6,1.3)],tris=900)
D('banner',(1.7,5.2,.6),'cloth','ぼろぼろの長旗。布は +z 向き',col=[C(0,-.12,.12,5)],tris=420)
D('campfire',(1.8,.7,1.8),'rock','石で囲った焚き火跡',col=[],tris=700,light=[0,.6,0])
D('torch',(.4,2.2,.4),'wood','地に刺した松明',col=[C(0,0,.1,1.9)],tris=180,light=[0,2.15,0])
D('bones',(2.4,.6,2.1),'bone','散らばった人と獣の骨',col=[],tris=850)
D('coffin',(1.1,1,2.4),'plank','蓋のずれた棺。頭が -z',col=[B(0,0,.42,1.1,.65)],tris=420)
D('pew',(2.7,1.25,.9),'plank','長椅子。+z を向いて座る',col=[B(0,.05,1.3,.28,.55),B(0,-.29,1.3,.08,1.25)],tris=260)
D('door',(3,4.3,.4),'plank','両開きの大扉（幅3m・高さ4.2m）。閉じた一枚。開くには door_leaf を二枚使う','底面の中心。+z が表',[B(0,0,1.5,.2,4.2)],tris=900)
D('door_leaf',(1.5,4.3,.4),'plank','大扉の片側。蝶番が原点、板は +x へ 1.5m。反対側は x=+3 に a=π で置く','蝶番の足元',[B(.75,0,.75,.15,4.2)],tris=460)
D('well',(2.8,3.4,2.5),'masonry','石積みの井戸。屋根と釣瓶つき',col=[C(0,0,1.1,1)],tris=1300)
D('column_fallen',(2.6,2.4,9.5),'masonry','倒れて三つに割れた大柱。z方向に横たわる',col=[B(0,-2.8,.85,1.7,1.7),B(.15,.7,.85,1.4,1.7),B(-.3,3.6,.85,.95,1.6)],tris=1300)
N_='スキャン。'
def DN(n,size,desc,col,rep=None,tris=4000,**k): D(n,size,'rock',N_+desc,col=col,tris=tris,**k); K[n]['rep']=rep
DN('boulder_a',(2.6,1.9,2.6),'丸みのある立ち石。s 0.5〜3',[C(0,0,1.1,1.6)],'rock2'); DN('boulder_b',(2.5,1.5,3.1),'角ばった四角い岩。上に乗れる',[B(0,0,1.0,1.25,1.25)],'rock1',plat=[P(-.1,-.05,.6,.7,1.2,1.33)]); DN('boulder_c',(1.9,1.4,2.7),'割れ目の多い尖り岩',[C(0,0,.8,1.1)],'rock1'); DN('boulder_d',(2.6,.95,1.3),'割れた石の寄り集まり',[B(0,0,1.1,.5,.7)],'rock3'); DN('boulder_e',(1.1,1.05,1.7),'傾いた塊',[C(0,0,.6,.85)],'rock1'); DN('slab_a',(1.9,.75,1),'平たい岩',[B(0,0,.75,.35,.5)],'rock3')
for i,z in enumerate(((1.5,1.05,1.5),(1.5,1.1,1.4),(1.9,.95,1.6),(1.1,1.3,1.0),(1.9,1.2,1.7),(1.5,1.0,1.4))): DN(f'mossrock_{i+1}',z,'苔の付いた岩。葦の沈み森と王都の裾に',[C(0,0,min(z[0],z[2])*.42,z[1]*.8)],'rock3',tris=900)
for i,z in enumerate(((1.6,.9,1.3),)*7): DN(f'greyrock_{i+1}',z,'灰色の岩。どの地方でも',[C(0,0,.5,.6)],'rock3',tris=800)
DN('cliff_a',(12,7.4,6.6),'丸い岩の重なる崖。背は開いているので斜面に埋める。+z が表',[B(0,-.6,5,1.6,5.5)],'cliff',tris=6000); DN('cliff_b',(20.5,8,7),'板状に割れた崖。背は開いている。+z が表',[B(0,-.4,9,1.6,6)],'cliff',tris=8000); DN('face_a',(9,8.6,6),'層の見える切り立った岩肌。背は開いている。+z が表',[B(0,-.6,3.8,1.4,7)],'cliff',tris=5000); DN('face_b',(7,9,6),'縦に長い岩肌。背は開いている。+z が表',[B(0,-.6,3,1.4,7.5)],'cliff',tris=5000)
DN('coast_a',(92,10.5,11),'長さ92mの海食崖。背は開いている。+z が海',[B(x,-1.5,11.5,2.5,8) for x in(-34.5,-11.5,11.5,34.5)],'cliff',tris=9000); DN('coast_b',(41,10.2,9),'長さ41mの海食崖。上に草の縁。+z が海',[B(x,-1.2,10,2.2,8) for x in(-10,10)],'cliff',tris=9000); DN('shorerock_a',(4.2,1.4,3.9),'砂に埋まる磯岩',[C(-.2,.2,1.2,1)],'rock1',tris=6000)
DN('stack_a',(13,23,12),'海に立つ岩の塔',[C(0,0,5,19)],'stack',tris=12000)
DN('tree_a',(6.6,7,6.6),'葉の落ちた古木。幹が太くねじれる',[C(0,0,.45,4)],'tree',tris=10500); DN('tree_b',(7.4,6.2,7.2),'低く広がる枯れ木。幹が二股',[C(0,0,.45,3)],'tree',tris=10500); DN('tree_c',(5,7.6,7),'細く高い枯れ木',[C(0,0,.25,5)],'tree',tris=10500)
DN('log_a',(4.6,.5,.5),'横たわる朽木。長さ x方向',[B(0,0,2.2,.18,.32)],tris=3200); DN('log_b',(6,1.6,1.7),'枝の残る倒木。長さ x方向',[B(0,0,2.6,.35,.7)],tris=5200); DN('stump_a',(2.2,.9,2.4),'苔むした切り株',[C(0,0,.6,.7)],tris=4200); DN('stump_b',(2.4,.85,2.2),'崩れた切り株',[C(0,0,.6,.6)],tris=4200); DN('roots_a',(4.1,1.5,2.7),'土から出た根の塊。斜面に寝かせる',[],tris=6000)
for i in(1,2,3): DN(f'branch_{i}',(1.6,.35,.6),'落ち枝・流木',[],tris=1100)
def write_meta(real=None,bb=None):
    m={}; plan=[]
    for n,e in K.items():
        if real and n not in real: plan.append(n); continue   # まだ形の無い物は名前だけ
        q=dict(size=e['size'],origin=e['origin'],material=ALIAS.get(e['mat'],TIM.get(e['mat'],e['mat'])),tris=e['tris'],desc=e['desc'],col=e['col'],plat=e['plat'])
        if 'light' in e: q['light']=e['light']
        if e.get('far_only'): q['far_only']=1
        if e.get('rep'): q['replaces']=e['rep']
        if real and n in real:
            r=real[n]; q['tris']=r['i']//3; q['built']=True; q['file']=r['f']
            if e['desc'].startswith(N_): b=bb[n]; q['size']=[round(b[3]-b[0],1),round(b[4],1),round(b[5]-b[2],1)]
            if 'g' in r: q['materials']=[g[0] for g in r['g']]
            q['bbox']=[round(b[3]-b[0],1),round(b[4],1),round(b[5]-b[2],1)] if (b:=bb[n]) else None
            if n+'@far' in real: q['farTris']=real[n+'@far']['i']//3
        gp=f'{CACHE}/gr_{n}.json'
        if os.path.exists(gp) and (gl:=json.load(open(gp))): q['grow']=[gl[i] for i in np.random.default_rng(len(gl)).permutation(len(gl))[:60]]   # 草木の生えてよい所：[x,y,z, 外向き x,y,z, 広さ, 種類]
        q['ready']=e.get('ready',False)   # 審査役が関門(docs/17)を通すまで false
        m[n]=q
    head=dict(mura_kumi=globals().get('KUMI',{}),mura_kae=globals().get('KAE',{}),mura=['村の部品(v_)の約束。壁の芯が0.5mの格子に乗る。壁厚0.54m・一階2.5m。原点は長さの真ん中・地面の高さ、+z が外。壁は地下へ1m伸びる','角と丁字には必ず v_post。15度・30度に曲がる所は v_post_15/30。隣の家と壁を1枚で共有できる','屋根は棟が z 方向・2mごと。原点は壁の上端・家の中央。45度の草(kaya)・板(ita)・石板(ishiban)、25度の片流れ(kata、低い側が +x)、寄せ棟の端(yose、+z 側)。端は _end','二階は y+2.5 に v_up_*・v_post_up。床は v_floor_*。張り出しは v_jut_4（妻、屋根を0.75m前へ延ばす）と v_jut_box_2（横の壁）','石垣の高さは1・2・3.5m、上端が段の地面。石段は一つで1m上がる。試しに組んだ例は build/review/kit/village*.jpg'],note=['寸法 m。size=[幅x,高さy,奥行z]。+z が正面、y=0 が基準面（origin を参照）。col・plat は局所座標で、World.put と同じ回し方','col: 円柱 {x,z,r,h,b} か箱 {x,z,w,l,h,b}（w,l は半分の幅）。h は上端、b は下端。人は足が h より上か、頭が b より下なら通れる','plat: 歩ける面 {x,z,a,w,l,y0,y1}。w,l は半分の幅。局所の z が -l で y0、+l で y1。a は部品の中での回転','light: 灯や火を置く位置','size は約束の寸法（柱・壁の芯）。bbox は控え壁や張り出し、枝先まで含む実際の大きさ','配信：assets/kit.json の f が部品の入ったファイル（assets/ からの相対）。o はそのファイルの中の位置。重い部品は単独、軽い部品は地方ごと（kit/shio.bin など）。uv:1 と uvtex の約束は docs/13 のとおり。r は原点からの半径','材 timber・timber_grey・timber_tar は uvtex で、目が部材の長手に通る。色は tint で変わる','replaces: 旧い部品（env）の代わり。同じ形が視界に並ばないよう、同じ replaces の部品を混ぜて使う','ready は審査役が docs/17 の関門を通した時だけ true。built は形があること','s で拡大すると col・plat も同じ倍率。階段と橋は s=1 のまま使うこと'],materials=MATS)
    s=json.dumps(head,ensure_ascii=False,indent=1)[:-2]+',\n "modules":{\n'+',\n'.join(f'  {json.dumps(n)}:{json.dumps(q,ensure_ascii=False,separators=(",",":"))}' for n,q in m.items())+'\n },\n "planned":'+json.dumps(plan,ensure_ascii=False)+'\n}\n'
    json.loads(s); p=os.path.join(ROOT,'design/kit.json'); open(p+'.tmp','w').write(s); os.replace(p+'.tmp',p); print('design/kit.json',len(m))
if __name__=='__main__' and '--meta' in sys.argv: write_meta(); sys.exit()
# ───────── 組み立て道具 ─────────
import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree
from scipy.spatial import ConvexHull
from sdfkit import *
LO=False   # 遠景用の粗い形を作る間だけ True
FINE=0     # 手に取る距離で見る部品だけ、筒の角を増やす
FINES=dict(barricade=5,cart=4,boat=4,net_rack=4,lantern_post=5,torch=6,banner=5,bones=5,well=5,coffin=5,jetty=5,boardwalk=5,reedhut=4,door_leaf=3,tent=3,giant_anchor=2)
ARC=9      # 弧の分割の上限。巨大な部品では下げる
def Tr(x=0,y=0,z=0): t=np.eye(4); t[:3,3]=x,y,z; return t
def Ry(a): c,s=math.cos(a),math.sin(a); return A([[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1.]])
def Rx(a): c,s=math.cos(a),math.sin(a); return A([[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1.]])
def Rz(a): c,s=math.cos(a),math.sin(a); return A([[c,-s,0,0],[s,c,0,0],[0,0,1,0],[0,0,0,1.]])
def Sc(a,b=None,c=None): return np.diag([a,a if b is None else b,a if c is None else c,1.])
def frame(o,ex,ey):
    """原点 o、横 ex、縦 ey の面に立てた座標"""
    ex=A(ex,float); ex/=np.linalg.norm(ex); ey=A(ey,float); ey=ey-ex*(ex@ey); ey/=np.linalg.norm(ey); t=np.eye(4); t[:3,0]=ex; t[:3,1]=ey; t[:3,2]=np.cross(ex,ey); t[:3,3]=o; return t
def area2(c): x,y=c[:,0],c[:,1]; return .5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1))
def inside(q,cs):
    r=np.zeros(len(q),bool)
    for c in cs:
        a=c; b=np.roll(c,-1,0)
        for (x0,y0),(x1,y1) in zip(a,b):
            if y0==y1: continue
            r^=((y0>q[:,1])!=(y1>q[:,1]))&(q[:,0]<(x1-x0)*(q[:,1]-y0)/(y1-y0)+x0)
    return r
def edist(q,cs):
    d=np.full(len(q),1e9)
    for c in cs:
        for a,b in zip(c,np.roll(c,-1,0)): e=b-a; t=np.clip(((q-a)@e)/max(e@e,1e-9),0,1); d=np.minimum(d,np.hypot(*(q-a-t[:,None]*e).T))
    return d
def offs(c,b):
    e=np.roll(c,-1,0)-c; e/=np.maximum(np.linalg.norm(e,axis=1),1e-9)[:,None]; n=np.stack([-e[:,1],e[:,0]],1); p=np.roll(n,1,0); k=np.maximum(1+(n*p).sum(1),.5); return c+b*(n+p)/k[:,None]
def split(c,g):
    r=[]
    for a,b in zip(c,np.roll(c,-1,0)):
        n=max(1,int(np.linalg.norm(b-a)/g+.3)); r+=[a+(b-a)*i/n for i in range(n)]
    return A(r)
SCAN={}
def relod(name,z,key,t,drop=0):
    """展開を保ったまま、近い形からもう一段粗い形を作る"""
    P_,U_=z['P0'],z['U0']
    keep=[]
    if drop:   # 木：幹だけを減らし、小枝は数を間引いて形のまま残す
        from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        _,w=np.unique(np.round(P_,5),axis=0,return_inverse=True); f=w.reshape(-1,3); _,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(f.max()+1,)*2),False); l=l[f[:,0]]; c=np.bincount(l); big=np.argmax(c); from scipy.spatial import cKDTree; dt=cKDTree(P_[np.repeat(l==big,3)]).query(P_)[0].reshape(-1,3).min(1); near_=np.full(len(c),9.); np.minimum.at(near_,l,dt); rk=np.maximum(near_,.02)*np.random.default_rng(2).uniform(.8,1.25,len(c)); tw=[k for k in np.argsort(rk) if k!=big and c[k]]; q=np.zeros(len(c),bool); n=0
        for k in tw:
            if n>t*drop: break
            q[k]=1; n+=c[k]
        k=np.repeat(q[l],3); keep=[z[a+'0'][k] for a in 'PNTU']; k=np.repeat(l==big,3); P_,U_=P_[k],U_[k]; t=t*(1-drop)
    V,w=np.unique(np.round(P_,5),axis=0,return_inverse=True); f=w.reshape(-1,3); ok=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]); f=f[ok]; U_=U_.reshape(-1,3,2)[ok].reshape(-1,2); me=bpy.data.meshes.new('m'); me.from_pydata(V.tolist(),[],f.tolist()); uv=me.uv_layers.new(name='u'); uv.data.foreach_set('uv',U_.astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); o=bpy.data.objects.new('m',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; d=o.modifiers.new('d','DECIMATE'); d.ratio=t if t<1 else min(1,t/len(f)); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; me.calc_tangents(); n=len(me.loops)
    G=lambda a,c,q: (lambda b:(a.foreach_get(q,b),b.reshape(-1,c))[1])(np.empty(len(a)*c,np.float32)); vi=np.empty(n,np.int32); me.loops.foreach_get('vertex_index',vi); bs=np.empty(n,np.float32); me.loops.foreach_get('bitangent_sign',bs); z['P'+key]=G(me.vertices,3,'co')[vi]; z['N'+key]=G(me.loops,3,'normal'); z['T'+key]=np.c_[G(me.loops,3,'tangent'),bs]; z['U'+key]=G(me.uv_layers.active.data,2,'uv'); bpy.data.objects.remove(o)
    if drop:
        for a,b in zip('PNTU',keep): z[a+key]=np.concatenate([z[a+key],b])
    np.savez(f'{CACHE}/scan_{name}.npz',**z)
def unflip(z):
    """小枝の中に裏返しの筒が混じるので、まとまりごとに体積の符号を見て表に直す"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P_=z['P0'].astype(float); _,w=np.unique(np.round(P_,5),axis=0,return_inverse=True); f=w.reshape(-1,3); _,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(f.max()+1,)*2),False); l=l[f[:,0]]; t=P_.reshape(-1,3,3); n=np.bincount(l); c=np.stack([np.bincount(l,t.mean(1)[:,i]) for i in range(3)],1)/np.maximum(n,1)[:,None]; t=t-c[l][:,None]; vol=np.bincount(l,(t[:,0]*np.cross(t[:,1],t[:,2])).sum(1)); bad=(vol<0)[l]
    ix=np.arange(len(P_)).reshape(-1,3); ix[bad]=ix[bad][:,::-1]; ix=ix.reshape(-1); fl=np.repeat(bad,3)
    for a in 'PNTU': z[a+'0']=z[a+'0'][ix]
    z['N0']=np.where(fl[:,None],-z['N0'],z['N0']); z['T0'][fl,3]*=-1; print('  裏返しの小枝を直した',int(bad.sum()),'/',len(bad))
def scanlod(name,k):
    if name not in SCAN: SCAN[name]=dict(np.load(f'{CACHE}/scan_{name}.npz'))
    z=SCAN[name]
    if name.startswith('tree') and 'flip' not in z:
        unflip(z); z['flip']=1; z.pop('far2',None); z.pop('Pm',None); np.savez(f'{CACHE}/scan_{name}.npz',**z)
    if k=='m' and 'Pm' not in z: relod(name,z,'m',.22)   # 中くらいの粗さ（近い形の2割強）。大きな組み物に使う
    if k==1 and name.startswith('tree') and 'far2' not in z: relod(name,z,'1',1900,drop=.62); z['far2']=1; np.savez(f'{CACHE}/scan_{name}.npz',**z)   # 遠い木は小枝を間引いてから減らす
    return z[f'P{k}'],z[f'N{k}'],z[f'T{k}'],z[f'U{k}']
class Mesh:
    def __init__(s,mat): s.X=[]; s.V=[];s.F=[];s.I=[];s.U=[];s.nu=0;s.gs=.55;s.n=0;s.S=[np.eye(4)];s.mat=mat;s.mats=[mat]
    def push(s,*t):
        q=s.S[-1]
        for u in t: q=q@u
        s.S.append(q); return s
    def __enter__(s): return s
    def __exit__(s,*a): s.S.pop()
    def add(s,v,f,mat=None,uv=None,g=None):
        """uv は面の角ごとの (m,3,2)。木で uv が無ければ、いちばん長い向き(g で指定も可)に目を通す"""
        mat=mat or s.mat; v=np.asarray(v,float); f=np.asarray(f,int).reshape(-1,3); s.nu+=1
        if mat in TIM and len(f):
            mat=TIM[mat]; o=np.random.default_rng(s.nu).random(2)*3
            if uv is None:
                g=int(np.argmax(np.ptp(v,axis=0))) if g is None else g; q=v[f]; nn=np.abs(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0])); a=np.argmax(nn*A([1.15 if k==g else 1 for k in range(3)]),1); uv=np.empty((len(f),3,2))
                for k in range(3):
                    w=a==k; b=[c for c in range(3) if c!=k]
                    if k!=g: b=[c for c in b if c!=g]+[g]
                    uv[w]=q[w][:,:,b]
            uv=np.asarray(uv,float)*s.gs+o; uv=uv-np.floor(uv.min(1))[:,None]
        else: uv=np.zeros((len(f),3,2))
        if mat not in s.mats: s.mats.append(mat)
        t=s.S[-1]; v=v@t[:3,:3].T+t[:3,3]
        if np.linalg.det(t[:3,:3])<0: f=f[:,::-1]
        s.V.append(v); s.F.append(f+s.n); s.U.append(uv if np.linalg.det(t[:3,:3])>=0 else uv[:,::-1]); s.I.append(np.full(len(f),s.mats.index(mat))); s.n+=len(v)
    def scan(s,name,size=None,far=None,near=0,sel=None,sink=0,mat=None):
        """実物スキャンの部品を今の座標に置く。size は (幅,高さ,奥行) か高さ。底が y=0・中心が原点に揃う。sel(中心)->bool で、ばらの石から選ぶ。mat を渡すと形だけを使い、その材で塗る"""
        P_,N_,T_,U_=(a.astype(float) for a in scanlod(name,1 if LO and far is None else (far or 0) if LO else near))
        if sel is not None:
            _,w=np.unique(np.round(P_*4e3).astype(np.int64),axis=0,return_inverse=True); w=w.reshape(-1); f=w.reshape(-1,3)
            from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
            _,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(w.max()+1,)*2),False); l=l[f[:,0]]; c=np.bincount(l,minlength=l.max()+1); big=[k for k in np.argsort(-c) if c[k]>max(8,.02*len(f))]; big.sort(key=lambda k:(P_[np.repeat(l==k,3)].mean(0)@A([1,0,.37]))); k=big[sel%len(big)]; q=np.repeat(l==k,3); P_,N_,T_,U_=P_[q],N_[q],T_[q],U_[q]
        lo,hi=P_.min(0),P_.max(0); d=hi-lo; tr=P_[P_[:,1]<lo[1]+.10*d[1]].mean(0) if name.startswith('tree') else (lo+hi)/2; k=np.ones(3) if size is None else np.full(3,size/d[1]) if np.isscalar(size) else A(size,float)/d; P_=(P_-A([tr[0],lo[1]+sink*d[1],tr[2]]))*k; N_=N_/k; T_=T_.copy(); T_[:,:3]*=k
        t=s.S[-1]; M3=t[:3,:3]; P_=P_@M3.T+t[:3,3]; N_=N_@np.linalg.inv(M3); T3=T_[:,:3]@M3.T
        if np.linalg.det(M3)<0: r=np.arange(len(P_)).reshape(-1,3)[:,::-1].reshape(-1); P_,N_,T3,U_,T_=P_[r],N_[r],T3[r],U_[r],T_[r]; T_[:,3]*=-1
        n=lambda a: a/np.maximum(np.linalg.norm(a,axis=1),1e-9)[:,None]
        if mat: s.S.append(np.eye(4)); s.add(P_,np.arange(len(P_)).reshape(-1,3),mat); s.S.pop(); return s
        s.X.append(('scan:'+name,P_,n(N_),np.c_[n(T3),T_[:,3]],U_)); return s
    def bend(s,fn,last=0):
        """置いたスキャンを曲げる。法線と接線も、曲げた面から取り直す"""
        n=lambda a: a/np.maximum(np.linalg.norm(a,axis=1),1e-9)[:,None]; e=1e-3; X=[]
        for nm,P_,N_,T_,U_ in s.X[-last:]: B_=np.cross(N_,T_[:,:3]); p=fn(P_); t=(fn(P_+e*T_[:,:3])-p)/e; b=(fn(P_+e*B_)-p)/e; N2=n(np.cross(t,b)); X.append((nm,p,N2,np.c_[n(t),T_[:,3]],U_))
        s.X=s.X[:len(s.X)-len(X)]+X
    def box(s,c,h,mat=None,rx=0,ry=0,rz=0,ch=0,j=0,seed=0):
        """箱。ch で面取り、j で角をずらす"""
        if mat is None and max(h)<2.3: mat=CUT.get(s.mat)
        r=np.random.default_rng(abs(int(seed))+int(abs(c[0]*7+c[1]*131+c[2]*17)*10)%99991); h=A(h,float); sg=A([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float); J=r.uniform(-j,j,(8,3)) if j else np.zeros((8,3))
        if ch and not LO:
            v=[];ix={}
            for i,g in enumerate(sg):
                for a in range(3): q=g*(h-ch); q[a]=g[a]*h[a]; ix[i,a]=len(v); v.append(q+J[i])
            f=[]
            def quad(a,b,c_,d,n): 
                p=[v[k] for k in(a,b,c_,d)]; w=np.cross(p[1]-p[0],p[2]-p[0]); f.extend([(a,b,c_),(a,c_,d)] if w@n>0 else [(a,c_,b),(a,d,c_)])
            for a in range(3):
                b,c2=(a+1)%3,(a+2)%3
                for g in(-1,1):
                    K4=[i for i in range(8) if sg[i][a]==g]; K4=[min(K4,key=lambda i:abs(sg[i][b]-u)+abs(sg[i][c2]-w)) for u,w in((-1,-1),(1,-1),(1,1),(-1,1))]; n=np.zeros(3); n[a]=g; quad(*[ix[i,a] for i in K4],n)
                    for w in(-1,1):
                        E=[i for i in range(8) if sg[i][b]==g and sg[i][c2]==w]; n=np.zeros(3); n[b]=g; n[c2]=w; quad(ix[E[0],b],ix[E[1],b],ix[E[1],c2],ix[E[0],c2],n)
            for i,g in enumerate(sg):
                a,b,c2=ix[i,0],ix[i,1],ix[i,2]; f.append((a,b,c2) if np.cross(v[b]-v[a],v[c2]-v[a])@g>0 else (a,c2,b))
            v=A(v)
        else:
            v=sg*h+J; f=[(0,1,3),(0,3,2),(4,6,7),(4,7,5),(0,4,5),(0,5,1),(2,3,7),(2,7,6),(0,2,6),(0,6,4),(1,5,7),(1,7,3)]
        with s.push(Tr(*c),Ry(ry),Rx(rx),Rz(rz)): s.add(v,f,mat)
    def beam(s,a,b,w,t,mat=None,roll=0,j=0,ch=0,up=(0,1,0)):
        """a から b へ渡す角材。w は横、t は縦（どちらも全幅）"""
        a=A(a,float); b=A(b,float); d=b-a; L_=np.linalg.norm(d); d/=L_; up=A(up,float)
        if abs(d@up)>.95: up=A([0,0,1.]) if abs(d[2])<.9 else A([1.,0,0])
        x=np.cross(up,d); x/=np.linalg.norm(x); y=np.cross(d,x); t4=np.eye(4); t4[:3,0]=x; t4[:3,1]=y; t4[:3,2]=d; t4[:3,3]=(a+b)/2
        with s.push(t4,Rz(roll)): s.box((0,0,0),(w/2,t/2,L_/2),mat,j=j,ch=ch,seed=int(abs(a.sum()*97+b.sum()*31)*10))
    def tube(s,P_,R,n=6,mat=None,flat=1,rough=0,closed=False,cap=True,seed=0,twist=0,up=None):
        P_=A(P_,float); k=len(P_); R=np.broadcast_to(A(R,float),(k,)) if np.ndim(R)<2 else A(R)
        n=max(3,n//2) if LO else n+FINE if np.max(R)>.02 else n+FINE//2
        if LO and k>5: ii=np.unique(np.round(np.linspace(0,k-1,max(5,k//2))).astype(int)); P_=P_[ii]; R=R[ii]; k=len(P_)
        T=np.gradient(P_,axis=0) if not closed else np.roll(P_,-1,0)-np.roll(P_,1,0); T/=np.maximum(np.linalg.norm(T,axis=1),1e-9)[:,None]
        u=A(up,float) if up is not None else A([0,0,1.]) if abs(T[0][2])<.8 else A([1.,0,0]); v=[]; r=np.random.default_rng(abs(int(seed)))
        for i in range(k):
            u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); w=np.cross(T[i],u); a=np.arange(n)/n*2*pi+twist*i; q=R[i]*(1+(r.uniform(-rough,rough,n) if rough else 0)); v.append(P_[i]+np.outer(np.cos(a)*q*flat,u)+np.outer(np.sin(a)*q,w))
        v=np.concatenate(v); f=[]
        for i in range(k if closed else k-1):
            for j in range(n): a,b=i*n+j,i*n+(j+1)%n; c,d=(a+n)%(k*n),(b+n)%(k*n); f+=[(a,b,d),(a,d,c)]
        uv=None; m_=mat or s.mat
        if m_ in TIM:
            Lc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P_,axis=0),axis=1))]; Rm=float(np.mean(R)); uv=[]
            for i in range(k if closed else k-1):
                y0=Lc[i]; y1=Lc[i+1] if i+1<k else y0+np.linalg.norm(P_[0]-P_[-1])
                for j in range(n): x0,x1=j/n*2*pi*Rm,(j+1)/n*2*pi*Rm; uv+=[((x0,y0),(x1,y0),(x1,y1)),((x0,y0),(x1,y1),(x0,y1))]
        nf0=len(f)
        if cap and not closed:
            for i,g in((0,1),(k-1,0)):
                if R[i]<.004: continue
                b=i*n; f+=[(b,b+j+1,b+j) if g else (b,b+j,b+j+1) for j in range(1,n-1)]
        if uv is not None:   # 木口
            for t in f[nf0:]: uv.append([(R[q//n]*math.cos((q%n)/n*2*pi),R[q//n]*math.sin((q%n)/n*2*pi)) for q in t])
        s.add(v,f,mat,uv)
    def lathe(s,prof,n,mat=None,a0=0,a1=2*pi,wob=0,seed=0,sq=None):
        """(半径,高さ) の輪郭を回す。下から上へ書くと外側が表"""
        prof=A(prof,float); k=len(prof); full=abs(a1-a0-2*pi)<1e-6; n=max(5,n//2) if LO else n+(FINE*2 if n>8 or n in(5,7) else 0); m=n if full else n+1; a=a0+(a1-a0)*np.arange(m)/n; r=np.random.default_rng(abs(int(seed))).uniform(1-wob,1+wob,(k,m)) if wob else np.ones((k,m)); v=np.stack([np.sin(a)[None]*prof[:,:1]*r,np.repeat(prof[:,1:],m,1),np.cos(a)[None]*prof[:,:1]*r],-1).reshape(-1,3); f=[]
        for i in range(k-1):
            for j in range(n): p,q=i*m+j,i*m+(j+1)%m; f+=[(p,q,q+m),(p,q+m,p+m)]
        uv=None
        if (mat or s.mat) in TIM:
            Lc=np.r_[0,np.cumsum(np.hypot(*np.diff(prof,axis=0).T))]; Rm=prof[:,0].max(); uv=[]
            for i in range(k-1):
                for j in range(n): x0,x1=j/n*(a1-a0)*Rm,(j+1)/n*(a1-a0)*Rm; uv+=[((x0,Lc[i]),(x1,Lc[i]),(x1,Lc[i+1])),((x0,Lc[i]),(x1,Lc[i+1]),(x0,Lc[i+1]))]
        s.add(v,f,mat,uv)
    def ext(s,out,holes=(),z0=-.1,z1=.1,mat=None,bev=0,splay=0,sd=.2,grid=0,back=True,zseg=1,bb=None,rim=True):
        """輪郭(x,y)を z0→z1 に押し出す。bev は表の角の面取り、splay は開口の表側の広がり（隅切り）"""
        O=[A(out,float)]+[A(h,float) for h in holes]; O=[c if (area2(c)>0)==(i==0) else c[::-1] for i,c in enumerate(O)]
        if LO: bev=0; bb=0; grid=0; splay=0; zseg=1
        if grid: O=[split(c,grid) for c in O]
        wr=[None]*len(O)
        if bev>=.04 and (mat or s.mat) in('masonry','stone','blackstone','blackcut') and not LO:   # 手の届く高さの稜を細かく割り、摩耗と欠けで面取りの幅を変える
            rw=np.random.default_rng(int(abs(area2(O[0]))*97)%9973)
            for i,c in enumerate(O):
                q=[]
                for a,b in zip(c,np.roll(c,-1,0)): n=max(1,int(np.linalg.norm(b-a)/(.42 if s.mat!='blackstone' else .8))) if min(a[1],b[1])<4.6 and max(a[1],b[1])>-.4 else 1; q+=[a+(b-a)*k/n for k in range(n)]
                O[i]=np.array(q); u=rw.uniform(.55,1.5,len(q)); u[rw.random(len(q))<.10]*=2.3; wr[i]=u
        bb=bev if bb is None else bb; f1=[];b1=[]
        for i,c in enumerate(O):
            if i==0 and not rim and wr[i] is None: f1.append(offs(c,bev) if bev else c); b1.append(c); continue
            w=splay if i and splay else bev; d=sd if i and splay else w; v_=wr[i][:,None] if wr[i] is not None else 1.; F1=offs(c,(1 if i and splay else v_)*w) if w else c; B1=offs(c,bb*v_) if bb else c; f1.append(F1); b1.append(B1)
            z=[z0+(z1-d-z0-bb)*k/zseg+bb for k in range(zseg+1)]; R=([(B1,z0)] if bb else [])+[(c,q) for q in z]+([(F1,z1)] if w else []); n=len(c); v=np.concatenate([np.c_[q,np.full(n,zz)] for q,zz in R]); f=[]
            for a in range(len(R)-1):
                for j in range(n): p,q=a*n+j,a*n+(j+1)%n; f+=[(p,q,q+n),(p,q+n,p+n)]
            s.add(v,f,mat)
        for C_,z,sgn in((f1,z1,1),(b1,z0,-1)):
            if sgn<0 and not back: continue
            pts=np.concatenate(C_); E=[];o=0
            for c in C_: n=len(c); E+=[(o+j,o+(j+1)%n) for j in range(n)]; o+=n
            if grid:
                lo,hi=pts.min(0),pts.max(0); g=np.stack(np.meshgrid(np.arange(lo[0]+grid*.5,hi[0],grid),np.arange(lo[1]+grid*.5,hi[1],grid)),-1).reshape(-1,2); g=g[inside(g,C_)&(edist(g,C_)>grid*.45)] if len(g) else g; pts=np.concatenate([pts,g])
            r=delaunay_2d_cdt([Vector(p) for p in pts],E,[],0,1e-5); q=A([tuple(p) for p in r[0]]); f=A(r[2]); f=f[inside(q[f].mean(1),C_)]; e0,e1=q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]; cr=e0[:,0]*e1[:,1]-e0[:,1]*e1[:,0]; f=np.where((cr*sgn>0)[:,None],f,f[:,::-1]); f=f[np.abs(cr)>1e-7]; s.add(np.c_[q,np.full(len(q),z)],f,mat)
    def hull(s,pts,mat=None):
        h=ConvexHull(A(pts,float),qhull_options='QJ'); f=h.simplices.copy(); p=h.points; n=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]); w=(n*h.equations[:,:3]).sum(1)<0; f[w]=f[w][:,::-1]; s.add(p,f,mat)
    def rubble(s,c,r,n=10,mat=None,seed=0,sq=(1,.7,1)):
        """瓦礫。実物の石のスキャンから形を取り、材だけ塗り替える"""
        seed=abs(int(seed)); g=np.random.default_rng(seed); nm=('greyrock','mossrock')[seed%2]
        with s.push(Tr(c[0],c[1]-r*sq[1]*.8,c[2]),Ry(g.uniform(0,6.28)),Rx(g.uniform(-.25,.25))): s.scan(nm,(2*r*sq[0]*g.uniform(.85,1.1),1.6*r*sq[1],2*r*sq[2]*g.uniform(.8,1.05)),sel=int(g.integers(13)),near=1 if r<1.2 else 0,far=1,mat=mat or CUT.get(s.mat,s.mat))
    def sheet(s,fn,nu,nv,mat=None,th=.02,keep=None,tear=.38):
        """両面の布・板。fn(u,v)->点。keep(u,v)->残すか"""
        if LO: nu=max(2,nu//3); nv=max(2,nv//3)
        if keep and tear:   # 破れ目の縁を不揃いにする
            g0=np.random.default_rng(nu*31+nv); kk=lambda i,j: 0<=i<nu and 0<=j<nv and keep((i+.5)/nu,(j+.5)/nv); D0={(i,j):g0.uniform(-tear,tear,2) for i in range(nu+1) for j in range(nv+1) if len({kk(a,b) for a in(i-1,i) for b in(j-1,j) if 0<=a<nu and 0<=b<nv})>1}; fn0=fn; fn=lambda u,v: fn0(u+D0.get((round(u*nu),round(v*nv)),(0,0))[0]/nu,v+D0.get((round(u*nu),round(v*nv)),(0,0))[1]/nv)
        P3=A([[fn(i/nu,j/nv) for j in range(nv+1)] for i in range(nu+1)],float); du=np.gradient(P3,axis=0); dv=np.gradient(P3,axis=1); N=np.cross(du,dv); N/=np.maximum(np.linalg.norm(N,axis=-1),1e-9)[...,None]; a=(P3+N*th/2).reshape(-1,3); b=(P3-N*th/2).reshape(-1,3); o=len(a); f=[];K_=np.ones((nu+2,nv+2),bool); K_[0]=K_[-1]=False; K_[:,0]=K_[:,-1]=False; W=nv+1
        if keep:
            for i in range(nu):
                for j in range(nv): K_[i+1,j+1]=keep((i+.5)/nu,(j+.5)/nv)
        for i in range(nu):
            for j in range(nv):
                if not K_[i+1,j+1]: continue
                p,q,r,t=i*W+j,(i+1)*W+j,(i+1)*W+j+1,i*W+j+1; f+=[(p,q,r),(p,r,t),(o+p,o+r,o+q),(o+p,o+t,o+r)]
                if not K_[i,j+1]: f+=[(p,t,o+t),(p,o+t,o+p)]
                if not K_[i+2,j+1]: f+=[(q,o+r,r),(q,o+q,o+r)]
                if not K_[i+1,j]: f+=[(p,o+q,q),(p,o+p,o+q)]
                if not K_[i+1,j+2]: f+=[(t,r,o+r),(t,o+r,o+t)]
        s.add(np.concatenate([a,b]),f,mat)
    def sdf(s,f,lo,hi,h,tris,mat=None,wrapd=None):
        g=f if isinstance(f,Grid) else None
        if g is None: g=Grid(lo,hi,h*(1.5 if LO else 1)); g.add(g.part('a',0,['a']),f,lo,hi)
        v,t,_=g.mesh(); v,t,_=deci(v,t,None,max(40,tris//(8 if LO else 1))); s.add(v,t,mat)
    def warp(s,a,f,ay=None):
        """全体を同じ雑音でわずかに歪ませる（切れ目は開かない）"""
        for i,v in enumerate(s.V):
            q=[v[:,k] for k in range(3)]; d=np.stack([noise([c+k*17.3 for c in q],f) for k in range(3)],1); d[:,1]*=(1 if ay is None else ay); s.V[i]=v+a*d
    def apply(s,fn):
        for i,v in enumerate(s.V): s.V[i]=fn(v)
        s.X=[(n,fn(p),*r) for n,p,*r in s.X]
def deci(v,f,m,tris):
    if len(f)<=tris: return v,f,m
    me=bpy.data.meshes.new('d'); me.from_pydata(v.tolist(),[],f.tolist()) if len(f)<60000 else None
    if len(f)>=60000: me.vertices.add(len(v)); me.vertices.foreach_set('co',v.astype(np.float32).ravel()); me.loops.add(len(f)*3); me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,len(f)*3,3,dtype=np.int32)); me.update()
    if m is not None:   # validate が重複面を消す前に材を付ける
        for _ in range(int(m.max())+1): me.materials.append(bpy.data.materials.new('x'))
        me.polygons.foreach_set('material_index',m.astype(np.int32))
    me.validate()
    o=bpy.data.objects.new('d',me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; d=o.modifiers.new('d','DECIMATE'); d.ratio=tris/len(f); bpy.ops.object.modifier_apply(modifier='d'); me=o.data; me.calc_loop_triangles(); k=len(me.vertices); c=np.empty(k*3,np.float32); me.vertices.foreach_get('co',c); ix=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',ix); mi=np.empty(len(me.loop_triangles),np.int32); me.loop_triangles.foreach_get('material_index',mi); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return c.reshape(-1,3).astype(float),ix.reshape(-1,3),(mi if m is not None else None)
def polys(s,ang,tris):
    V=np.concatenate(s.V); F=np.concatenate(s.F); I=np.concatenate(s.I); UC=np.concatenate(s.U); _,a,b=np.unique(np.round(V/2e-4).astype(np.int64),axis=0,return_index=True,return_inverse=True); V=V[a]; F=b.reshape(-1)[F]; k=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); F=F[k]; I=I[k]; UC=UC[k]
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); ar=np.linalg.norm(n,axis=1); k=ar>1e-9; F,I,n,ar,UC=F[k],I[k],n[k],ar[k],UC[k]; u=n/ar[:,None]
    e=[V[F[:,(j+1)%3]]-V[F[:,j]] for j in range(3)]; e=[q/np.maximum(np.linalg.norm(q,axis=1),1e-9)[:,None] for q in e]; W=np.stack([np.arccos(np.clip(-(e[j]*e[j-1]).sum(1),-1,1)) for j in range(3)],1)*np.sqrt(ar)[:,None]
    inc=[[] for _ in V]; cs=math.cos(math.radians(ang)); CN=np.zeros((len(F),3,3))
    for i,t in enumerate(F):
        for j in range(3): inc[t[j]].append((i,j))
    for L_ in inc:
        if not L_: continue
        q=A(L_); un=u[q[:,0]]; m=(un@un.T>cs)*W[q[:,0],q[:,1]][None]; r=m@un; CN[q[:,0],q[:,1]]=r/np.maximum(np.linalg.norm(r,axis=1),1e-9)[:,None]
    order=np.argsort(I,kind='stable'); F=F[order]; I=I[order]; CN=CN[order]; UC=UC[order]; key=np.c_[F.reshape(-1),np.round(CN.reshape(-1,3)*127).astype(int),np.repeat(I,3),np.round(UC.reshape(-1,2)*2048).astype(int)]; uq,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); rank=np.argsort(np.argsort(fi)); iv=rank[iv.reshape(-1)]; uq=uq[np.argsort(fi)]; fi=np.sort(fi); P_=V[uq[:,0]]; N=CN.reshape(-1,3)[fi]; cen=V[F].mean(1)[fi//3]; Uv=UC.reshape(-1,2)[fi]
    return P_,N,iv,I,F,V,cen,Uv
def finish(s,ang=38,aod=None,ground=0.,tris=None,rays=36,tone=None):
    if s.V: P_,N,iv,I,F,V,cen,Uv=polys(s,ang,tris)
    else: Uv=np.zeros((0,2)); P_=N=cen=np.zeros((0,3)); iv=np.zeros(0,int); I=np.zeros(0,int); F=np.zeros((0,3),int); V=np.zeros((0,3))
    names=list(s.mats); Tn=np.zeros((len(P_),4))
    for nm,p,n_,t_,u_ in s.X:   # 溶接しない。同じ頂点（位置・法線・展開が等しい）だけまとめる
        key=np.c_[np.round(p*4e3),np.round(n_*100),np.round(u_*8191),t_[:,3:]].astype(np.int64); _,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); o=len(P_); inv=inv.reshape(-1); P_=np.vstack([P_,p[fi]]); N=np.vstack([N,n_[fi]]); Uv=np.vstack([Uv,u_[fi]]); Tn=np.vstack([Tn,t_[fi]]); cen=np.vstack([cen,np.repeat(p.reshape(-1,3,3).mean(1),3,0)[fi]]); 
        if nm not in names: names.append(nm)
        F=np.vstack([F,len(V)+np.arange(len(p)).reshape(-1,3)]); V=np.vstack([V,p]); iv=np.r_[iv,o+inv]; I=np.r_[I,np.full(len(p)//3,names.index(nm))]
    order=np.argsort(I,kind='stable'); iv=iv.reshape(-1,3)[order].reshape(-1); I=I[order]
    first=np.full(len(P_),-1); seq=np.unique(iv,return_index=True); rk=np.argsort(seq[1]); new=np.empty(len(P_),int); new[seq[0][rk]]=np.arange(len(rk)); keep=seq[0][rk]; iv=new[iv]; P_,N,cen,Uv,Tn=P_[keep],N[keep],cen[keep],Uv[keep],Tn[keep]
    z0=np.linalg.norm(N,axis=1)<.5; N[z0]=(0,1,0); Tn[np.isnan(Tn).any(1)]=(1,0,0,1)
    H=V[:,1].max()-V[:,1].min(); D_=aod or float(np.clip(.3*H,.5,6)); T_=[tuple(x) for x in F]; vv=[tuple(x) for x in V]; g=len(vv); R=200; vv+=[(-R,ground-.02,-R),(R,ground-.02,-R),(R,ground-.02,R),(-R,ground-.02,R)]; T_+=[(g,g+2,g+1),(g,g+3,g+2)]; bv=BVHTree.FromPolygons(vv,T_)
    i_=np.arange(rays)+.5; ph=i_*2.399963; rr=np.sqrt(i_/rays); dl=np.stack([rr*np.cos(ph),rr*np.sin(ph),np.sqrt(1-rr**2)],1); O=P_+N*.012+(cen-P_)*.04; t=np.where(np.abs(N[:,:1])<.9,A([[1.,0,0]]),A([[0,1.,0]])); X=np.cross(t,N); X/=np.linalg.norm(X,axis=1)[:,None]; Y=np.cross(N,X); ao=np.empty(len(P_))
    for i in range(len(P_)):
        d=dl[:,:1]*X[i]+dl[:,1:2]*Y[i]+dl[:,2:]*N[i]; o=Vector(O[i]); c=0.
        for q in d:
            h=bv.ray_cast(o,Vector(q),D_)
            if h[0] is not None: c+=(1-h[3]/D_)**.8
        h=bv.ray_cast(o,Vector(N[i]),D_); ao[i]=.5 if h[0] is not None and h[1].dot(Vector(N[i]))>.05 else 1-c/rays   # ほかの部材に埋まった頂点は中間の明るさ
    ao=np.clip(.12+.98*ao,.16,1); ao=ao if tone is None else np.clip(ao*tone(P_,N,I,iv,names),.12,1); cnt=[int((I==j).sum())*3 for j in range(len(names))]; gs=[];o=0
    for j,c in enumerate(cnt):
        if c: gs.append([names[j],o,c])
        o+=c
    return dict(P=P_.astype('<f4'),N=np.concatenate([np.round(N*127),np.round(ao[:,None]*127)],1).astype(np.int8),I=iv.astype('<u4'),g=json.dumps(gs),**(dict(U=np.round(np.clip(Uv/8,0,1)*65535).astype('<u2')) if s.X or any(n in TIM.values() for n in names) else {}))
# ───────── 建築の語彙 ─────────
def lay(a,b,roll=0):
    """x方向に長い部品を a→b に渡す座標"""
    a=A(a,float); b=A(b,float); d=b-a; L_=np.linalg.norm(d); up=A([0,0,1.]) if abs(d[2]/L_)<.8 else A([0,1.,0]); f=frame((a+b)/2,d,np.cross(up,d)); return f@Rx(roll),L_
CUT={'masonry':'stone','blackstone':'blackcut'}
def cut_(m,mat): return mat or CUT.get(m.mat)   # 切石
def rng(s): return np.random.default_rng(abs(int(s)))
def lan(x,y0,y1,w,n=4,k=2.):
    """尖頭アーチの開口。y1 は起拱点、w は半幅、k は鋭さ"""
    n=2 if LO else min(n,ARC); R=w*k; c=x+w-R; am=math.acos((R-w)/R); a=[am*i/n for i in range(n+1)]; r=[(c+R*math.cos(t),y1+R*math.sin(t)) for t in a]; l=[(2*x-p,q) for p,q in r[:-1]][::-1]; return A([(x-w,y0),(x+w,y0)]+r+l)
def bot(x0,x1,b,doors=()):
    """下辺 x0→x1。doors=(x,起拱点,半幅[,k]) の所は戸口として切り欠く"""
    r=[(x0,b)]
    for d in sorted(doors): c=lan(d[0],b,d[1],d[2],5,*d[3:]); r+=[tuple(c[0])]+[tuple(q) for q in c[2:][::-1]]+[tuple(c[1])]
    return r+[(x1,b)]
def apex(y1,w,k=2.): R=w*k; return y1+math.sqrt(R*R-(R-w)**2)
def circ(x,y,r,n=10): n=6 if LO else min(n,ARC*3); return A([(x+r*math.cos(2*pi*i/n),y+r*math.sin(2*pi*i/n)) for i in range(n)])
def rect(x0,y0,x1,y1): return A([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],float)
def jag(x0,x1,f,r,step=.55,course=.42):
    """x1 から x0 へ戻る、石の段で欠けた上端"""
    if LO: step*=2.4; course*=1.6
    n=max(2,int(abs(x1-x0)/step)); xs=np.linspace(x1,x0,n+1); xs[1:-1]+=r.uniform(-.25,.25,n-1)*step; o=[];p=None
    for i in range(n):
        y=round((f((xs[i]+xs[i+1])/2)+r.uniform(-.5,.5)*course)/course)*course; o+=[(xs[i]+(0 if i==0 else r.uniform(-.06,.06)),y+r.uniform(-.05,.05)),(xs[i+1]+(0 if i==n-1 else .02),y+r.uniform(-.08,.05))] if y!=p else [(xs[i+1],y+r.uniform(-.06,.06))]; p=y
    return o
def tracery(m,x,y0,y1,w,z,t=.11,mat=None,lights=2,back=False):
    """窓の中の石の桟：小尖頭二つと上の円"""
    if LO: return
    mat=cut_(m,mat); o=lan(x,y0,y1,w+.03,3); b=t*.9; iw=(2*w-b*(lights+1))/lights/2; hs=[]; yb=y1-.15*w
    for i in range(lights): hs.append(lan(x-w+b+iw+i*(2*iw+b),y0+b*.6,yb,iw,3))
    if lights==2: hs.append(circ(x,yb+w*1.12,w*.36,7))
    m.ext(o,hs,z-t/2,z+t/2,mat,back=back,rim=False)
def hood(m,x,y0,y1,w,z,t=.14,d=.12,mat=None):
    """窓の上の水切り"""
    if LO: return
    mat=cut_(m,mat); i=lan(x,y1-.25*w,y1,w+.02,4); o=lan(x,y1-.25*w,y1,w+t,4); n=len(i); a=list(i[1:])+[i[0]]; b=list(o[1:])+[o[0]]; m.ext(A(b+a[::-1]),(),z,z+d,mat,back=False)
def portal(m,x,y1,w,t,z0,z1,k=2.,sz=.42,base=-.6,mat=None,bev=.022):
    """戸口の額縁。脚の切石と迫石を一つずつ置く"""
    mat=cut_(m,mat)
    if LO: o=[tuple(q) for q in lan(x,0,y1,w+t,4,k)[2:]]; m.ext(A(bot(x-w-t,x+w+t,base,[(x,y1,w,k)])+o),(),z0,z1,mat); return
    r=np.random.default_rng(int(abs(w*100+t*1000+z1*10))); R=w*k; c=x+w-R; R2=R+t
    def st(q): g=.006; q=offs(A(q) if area2(A(q))>0 else A(q)[::-1],g); m.ext(q,(),z0,z1+r.uniform(-.012,.014),mat,bev=bev,bb=0,back=False)
    for s in(-1,1):
        y=base; f=lambda X: X if s>0 else 2*x-X
        while y<y1-.02:
            h=sz*r.uniform(.8,1.35); h=y1-y if y+h>y1-.15 else h; o=t*r.uniform(.94,1.06); st([(f(x+w),y),(f(x+w+o),y),(f(x+w+o),y+h),(f(x+w),y+h)]); y+=h
        am=math.acos((R-w)/R); am2=math.acos((R-w)/R2); n=max(2,int(R*am/sz+.5))
        for i in range(n):
            a,b=am*i/n,am*(i+1)/n; a2,b2=am2*i/n,am2*(i+1)/n; mi=(a+b)/2; m2=(a2+b2)/2; o=r.uniform(-.02,.02) if i<n-1 else 0; P=lambda q,z: (f(c+z*math.cos(q)),y1+z*math.sin(q)); st([P(a,R),P(a2,R2+o),P(m2,R2+o),P(b2,R2+o),P(b,R),P(mi,R)])
def course(m,x0,x1,y,z,h=.22,d=.16,mat=None,seg=0):
    """水平の蛇腹。上面は水を切る傾き"""
    mat=cut_(m,mat); n=1 if LO or not seg else max(1,int((x1-x0)/seg))
    for i in range(n): a,b=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n; v=[(q,y+dy,z+dz) for q in(a,b) for dy,dz in((-h/2,-.05),(-h/2,d*.75),(h*.1,d),(h/2,-.02))]; m.add(v,[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3)],mat)
def butt(m,h,w,d,steps=3,top=.3,mat=None,base=-1.5):
    """控え壁。原点の壁面から +z に張り出す。段ごとに斜めに退く"""
    p=[(-.2,base),(d,base)]; y=0
    for i in range(steps):
        y=h*((i+1)/steps)**.9; dd=d*(1-i/steps)+top*(i/steps); nd=d*(1-(i+1)/steps)+top*((i+1)/steps) if i<steps-1 else -.05; p+=[(dd,y-(dd-nd)*1.5),(nd,y)]
    p+=[(-.2,y)] if p[-1][0]>-.2 else []
    bv=min(.05,w*.08) if w>.8 else 0
    with m.push(Ry(-pi/2)): m.ext(A(p),(),-w/2,w/2,mat,bev=bv)
def pinn(m,p,w,h,mat=None,brk=0,rot=0):
    """小尖塔：角柱・破風・四角錐"""
    mat=cut_(m,mat)
    with m.push(Tr(*p),Ry(rot)):
        a=h*.42; m.box((0,a/2,0),(w/2,a/2,w/2),mat); 
        if not LO: 
            for i in range(4):
                with m.push(Ry(i*pi/2)): m.ext(A([(-w*.62,a-.1*w),(w*.62,a-.1*w),(0,a+w*1.1)]),(),w*.42,w*.62,mat)
        t=h*(1-brk); k=1-(t-a)/(h-a) if brk else 0; m.lathe([(w*.62,a),(max(w*.62*k,.02),t)]+([(0,t+.05)] if brk else []),4,mat,a0=pi/4,a1=pi/4+2*pi)
        if not brk and not LO: m.box((0,t-.25*w,0),(w*.17,w*.1,w*.17),mat,ry=pi/4)
def slates(m,o,ex,ey,W,H,mat='slate',th=.16,holes=(),jagr=None,edge=None,grid=0,battens=True):
    """屋根の片面。o は軒の左端、W×H。holes は破れ（輪郭）。破れからは垂木が見える"""
    f=frame(o,ex,ey); out=edge if edge is not None else rect(0,0,W,H)
    with m.push(f):
        m.ext(out,holes,0,th,mat,grid=grid)
        if battens and not LO:
            for x in np.arange(.35,W,1.05): m.box((x,H/2,-.09),(.07,H/2,.09),'wood')
def blob(x,y,r,rr,n=9): return A([(x+r*rr.uniform(.6,1.25)*math.cos(2*pi*i/n),y+r*rr.uniform(.6,1.25)*math.sin(2*pi*i/n)) for i in range(n)])
def spire4(m,c,w,y0,y1,mat): m.lathe([(w*1.414,y0),(.03,y1)],4,mat,a0=pi/4,a1=pi/4+2*pi)
def wall4(m,hx,hz,fn):
    """四面に同じ関数で壁を立てる。fn(m,i,半幅,面の距離)"""
    for i in range(4):
        with m.push(Ry(i*pi/2)): fn(m,i,(hx,hz)[i%2],(hz,hx)[i%2])
def chain(m,P_,r=.09,w=.03,mat='iron',n=4,sg=8):
    """P_ に沿って輪を交互に並べる"""
    P_=A(P_,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P_,axis=0),axis=1))]; L_=r*2.9; k=max(1,int(d[-1]/L_))
    for i in range(k):
        c=A([np.interp((i+.5)*L_,d,P_[:,a]) for a in range(3)]); e=A([np.interp(min((i+.6)*L_,d[-1]),d,P_[:,a]) for a in range(3)])-c; q=A([0,0,1.]) if abs(e[2])<.7*np.linalg.norm(e) else A([1.,0,0]); f=frame(c,e,q if i%2 else np.cross(e,q))
        with m.push(f): m.tube([(1.75*r*math.cos(a),r*math.sin(a),0) for a in np.arange(sg)/sg*2*pi],w,n,mat,closed=True)
def cloth_noise(u,v,s): return math.sin(u*9+s)*.5+math.sin(v*7+u*5+s*2)*.5
def body(m,parts,mat,h=.02,tris=2400,k=.05,nz=((.012,14.),),cuts=(),lo=None,hi=None):
    """筒を滑らかに溶け合わせた形。parts=(a,b,ra,rb[,扁平])。nz=(振幅,細かさ) を重ねて肌を荒らす"""
    P_=np.concatenate([A([p[0],p[1]],float) for p in parts]); R=max(max(p[2],p[3]) for p in parts)+.05+sum(a for a,_ in nz); lo=P_.min(0)-R if lo is None else A(lo); hi=P_.max(0)+R if hi is None else A(hi)
    def f(p):
        d=None
        for q in parts: e=cap(p,q[0],q[1],q[2],q[3],q[4] if len(q)>4 else 1.); d=e if d is None else smin(d,e,q[5] if len(q)>5 else k)
        for c in cuts: d=np.maximum(d,-cap(p,*c))
        for a,w in nz: d=d+a*fbm(p,w,3)
        return d
    m.sdf(f,tuple(lo),tuple(hi),h,tris,mat)
# ───────── 部品 ─────────
def bez(P_,n):
    """制御点を通る滑らかな線"""
    P_=A(P_,float); q=np.vstack([2*P_[0]-P_[1],P_,2*P_[-1]-P_[-2]]); r=[]; k=len(P_)-1
    for t in np.linspace(0,k-1e-6,n): i=int(t); u=t-i; a,b,c,d=q[i:i+4]; r.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    return A(r)
# 白塩の原
def m_whale_rib(m):
    for s,top in((-1,1.),(1,.86)):
        p=bez([(s*3.8,-.8,0),(s*4.45,1.2,.05),(s*4.75,3.4,.12),(s*4.2,5.7,.1),(s*2.7,7.5,-.05),(s*1.0,8.35,-.2)],24); k=max(6,int(24*top)); p=p[:k]; t=np.linspace(0,1,24)[:k]; R=.36*(1-.45*t)+.1*np.exp(-((t-.03)/.08)**2)
        if top<1: R[-1]*=.55; R[-2]*=.85
        else: R[-1]=.12
        R=R*(1+.07*A([noise([A([q*3.1]),A([s*2.]),A([0.])],1.)[0] for q in np.arange(k)])); m.tube(p,R,10,flat=.62,rough=.06,seed=s+3,up=(0,0,1))
    m.warp(.05,.9)
    for i,(x,z,r) in enumerate(((-3.4,.8,.28),(4.3,-.7,.22),(3.2,.6,.16))): m.rubble((x,.02,z),r,12,seed=i)
    return m,dict(aod=1.6,far=170)
def m_whale_skull(m):
    def chain_(p,P_,R,fl=1.,k=.12):
        d=9.
        for a,b,ra,rb in zip(P_[:-1],P_[1:],R[:-1],R[1:]): d=smin(d,cap(p,a,b,ra,rb,1.),k)
        return d
    def f(p):
        x,y,z=p; ax=np.abs(x); q=[ax,y,z]; t=[ax,y*1.25,z]; ty=lambda c:(c[0],c[1]*1.25,c[2])
        d=ell(p,(0,2.55,-3.1),(1.75,1.05,1.35))                                             # 脳頭骨
        d=smin(d,chain_(t,[ty(c) for c in((.62,3.05,-2.3),(.66,3.32,-.6),(.52,3.2,1.2),(.33,2.55,3.),(.13,1.45,4.6))],(.56,.52,.42,.31,.15)),.16) # 上顎骨
        d=smin(d,chain_(t,[ty(c) for c in((.17,3.35,-1.0),(.17,3.6,.6),(.14,3.0,2.7),(.05,1.6,4.75))],(.2,.21,.18,.12)),.05)                  # 前上顎骨
        d=smin(d,chain_(q,[(1.15,3.0,-2.6),(2.0,2.75,-2.1),(2.35,2.1,-2.5),(2.15,1.35,-3.2)],(.5,.42,.4,.42)),.28)                              # 頬の張り出し
        d=smin(d,chain_(q,[(1.0,3.05,-1.2),(1.75,2.75,-1.0),(2.3,2.35,-1.25)],(.34,.27,.22)),.15)
        d=np.maximum(d,-ell(p,(0,3.75,-1.35),(.34,.55,.75))); d=np.maximum(d,-ell(p,(0,2.55,-4.4),(.38,.36,.7)))                                # 鼻孔・大後頭孔
        d=smin(d,ell(q,(.55,2.2,-4.35),(.3,.42,.32)),.1); d=np.maximum(d,-np.maximum(ax-1.1,np.maximum(y-2.0,-9-z)))
        d=smin(d,chain_(q,[(1.95,1.7,-3.2),(1.9,.7,-3.3),(1.95,-.4,-3.2)],(.46,.4,.5)),.25)
        J=bez([(2.05,.95,-3.2),(2.45,.62,-1.6),(2.5,.42,.4),(2.05,.3,2.4),(1.0,.2,4.5)],9); d=np.minimum(d,chain_([ax,y,z],J,np.interp(np.arange(9),(0,2,5,8),(.42,.33,.29,.17)),1,.04))
        return d+.045*fbm(p,1.1,4)+.012*noise(p,6)
    m.sdf(f,(-3.1,-.3,-4.95),(3.1,4.3,5),.062,2500); return m,dict(aod=1.6,ang=50)
def m_lighthouse(m):
    r=rng(4)
    def rad(y): return 3.35+1.55*(1-min(max(y,0),36)/36)**1.6
    # 筒：欠けた側（+x+z）は上へ行くほど消える。縁は石一つぶんずつ段になる
    def top(a): return min(20.5+15.2*(.5-.5*math.cos(a-pi*.25))**.6+1.5*math.sin(a*5+1)+.9*math.sin(a*13),35.2)
    M_=14 if LO else 32; ys=[-1.5,0,1.2,3.6,5.2,9,13,17,19.5,22,24.5,27,29.5,32,34,36] if not LO else [-1.5,3.6,5.2,12,19,24,29,33,36]; tp=[top(2*pi*j/M_)+(r.uniform(-.7,.7)) for j in range(M_)]; V=[];F=[]
    def pt(j,y,inn): a=2*pi*j/M_; R=rad(y)-(1.05 if y<5.25 else .62)*inn; V.append((math.sin(a)*R,y,math.cos(a)*R)); return len(V)-1
    for j in range(M_):
        j1=(j+1)%M_; am=2*pi*(j+.5)/M_; st=r.uniform(.25,.95) if j%3 else 0; ta,tb=tp[j],tp[j1]
        for i in range(len(ys)-1):
            y0,y1=ys[i],ys[i+1]
            if abs((am+pi)%(2*pi)-pi)<(.3 if LO else .24) and y0<3.6: continue
            a0,b0=min(y0,ta),min(y0,tb); a1,b1=min(y1,ta),min(y1,tb)
            if a1<=a0 and b1<=b0: continue
            a,b,c,d=pt(j,a0,0),pt(j1,b0,0),pt(j1,b1,0),pt(j,a1,0); e,f,g,h=pt(j,a0,1),pt(j1,b0,1),pt(j1,b1,1),pt(j,a1,1); F+=[(a,b,c),(a,c,d),(e,g,f),(e,h,g)]
            if a1==ta or b1==tb or i==len(ys)-2: F+=[(d,c,g),(d,g,h)]
            if y0<3.6: F+=[(b,f,g),(b,g,c),(a,h,e),(a,d,h)]
            if y0==3.6: F+=[(a,f,b),(a,e,f)]
        if not LO and max(ta,tb)<34 and j%2==0:   # 縁に残る石
            y=(ta+tb)/2; R=rad(y)-.31
            with m.push(Ry(am),Tr(0,y+.1,R)): m.box((r.uniform(-.1,.1),.12,0),(.3,.3,.29),j=.07,ch=.04,seed=j)
    m.add(V,F)
    m.lathe([(rad(0)+.75,-1.5),(rad(0)+.7,.35),(rad(0)+.12,.8)],M_,a0=.27,a1=2*pi-.27)
    for y in(5.3,13.1,20.2): m.lathe([(rad(y)-.05,y-.3),(rad(y)+.2,y-.1),(rad(y)+.22,y+.1),(rad(y)-.05,y+.3)],M_,wob=.004,seed=int(y))
    # 戸口の枠と踏み石
    with m.push(Tr(0,0,4.1)): portal(m,0,2.5,1.02,.40,-.1,1.0,base=-.8); m.box((0,-.1,1.35),(1.7,.22,.8),ch=.05,j=.03); m.box((0,.05,1.0),(1.4,.2,.5),ch=.05,j=.03)
    if not LO:
        for a,y in((1.9,9),(3.6,14.5),(5.2,19),(2.9,25),(4.4,29.5)):   # 覆いのある小窓
            with m.push(Ry(a),Tr(0,y,rad(y)-.12)): m.ext(lan(0,-1.15,.55,.62,3),[lan(0,-.8,.5,.3,3)],-.1,.28,bev=.04); m.box((0,-1.2,.18),(.8,.12,.3),ch=.03); m.box((0,-.1,-.05),(.3,.8,.02),'iron')
        for i in range(26):   # 内壁を巻く石段
            a=.9+i*.21; y=.3+i*.36; R=rad(y)-1.45
            with m.push(Ry(a)): m.box((0,y,R),(.42,.1,.62),j=.02)
        # 残った歩廊の持ち送りと鉄の手すり
        for a in np.arange(pi*.72,pi*1.80,.24):
            with m.push(Ry(a),Tr(0,31.6,rad(31)-.1)): m.box((0,-.25,.42),(.16,.3,.5),rx=-.5)
        for a in np.arange(pi*.74,pi*1.70,.24): R=4.42; m.tube([(math.sin(a)*R,31.7,math.cos(a)*R),(math.sin(a)*R,32.85,math.cos(a)*R)],.045,4,'iron')
        m.tube([(math.sin(a)*4.42,32.8+.05*math.sin(a*9),math.cos(a)*4.42) for a in np.linspace(pi*.74,pi*1.72,15)],.05,4,'iron')
    m.lathe([(3.3,31.4),(4.55,31.45),(4.6,31.75),(3.2,31.8)],16,a0=pi*.70,a1=pi*1.80)
    # 灯室：曲がった鉄の骨組みだけが片側に残る
    for i,a in enumerate(np.linspace(pi*.75,pi*1.7,7)):
        R=2.5; h=2.3+(i%3)*.25; p=[(math.sin(a)*R,34.6,math.cos(a)*R),(math.sin(a)*R*1.0,34.6+h*.6,math.cos(a)*R),(math.sin(a)*R*.8,37.1,math.cos(a)*R*.8)]+([(math.sin(a)*R*.25,38.1,math.cos(a)*R*.25-.3)] if i in(2,3,5) else []); m.tube(p,[.1,.08,.07,.05][:len(p)],4,'iron')
    m.tube([(math.sin(a)*2.5,36.1+.12*math.sin(a*5),math.cos(a)*2.5) for a in np.linspace(pi*.75,pi*1.7,12)],.07,4,'iron')
    for i in range(3 if LO else 16):   # 崩れ落ちた石
        a=pi*.25+r.uniform(-.9,.9); R=r.uniform(5.2,6.6); s=r.uniform(.25,.8); m.rubble((math.sin(a)*R*.95,s*.2,math.cos(a)*R*.95),s,10,seed=i)
    return m,dict(aod=3,far=1200)
def deck(m,L_,W,y,r,step=.29,mat='wood',miss=.06,th=.07,skew=.03):
    """横板を並べた床"""
    z=-L_/2+step/2
    while z<L_/2:
        if r.random()>miss or LO: x=r.uniform(-.08,.08); m.box((x,y-th/2+r.uniform(-.02,.012),z),(W/2+r.uniform(-.07,.09),th/2,step*(.46 if not LO else 1.45)),mat,ry=r.uniform(-skew,skew),rz=r.uniform(-.014,.014),rx=r.uniform(-.03,.03),j=.008)
        z+=step*(3 if LO else 1)
def pile(m,x,z,y0,y1,R,r,mat='bark',n=7): m.tube([(x+r.uniform(-.09,.09),y0,z+r.uniform(-.09,.09)),(x,(y0+y1)/2,z),(x+r.uniform(-.05,.05),y1,z+r.uniform(-.05,.05))],[R*1.12,R,R*.92],n,mat,rough=.08,seed=int(x*10+z*7)+99)
def rope(a,b,sag,n=7): a=A(a,float); b=A(b,float); t=np.linspace(0,1,n)[:,None]; q=a+(b-a)*t; q[:,1]-=sag*4*(t*(1-t))[:,0]; return q
def m_jetty(m):
    r=rng(2); deck(m,10,2.9,1.6,r,.3,miss=0)
    for x in(-1.15,0,1.15): m.beam((x,1.43,-5),(x,1.43,5),.16,.2,j=.01)
    for z in(-4.4,0,4.4):
        m.beam((-1.75,1.24,z+.2),(1.75,1.24,z+.2),.2,.2,j=.02)
        for x in(-1.6,1.6): h={(-1.6,-4.4):2.7,(1.6,0):2.95,(1.6,4.4):2.6}.get((x,z),2.3); pile(m,x,z,-3,h,.17,r); m.tube([(x+.19*math.cos(a),1.95+.09*k+.03*math.sin(a),z+.19*math.sin(a)) for k in range(2) for a in np.arange(7)/7*2*pi],.035,3,'thatch') if h>2.5 else None
        m.beam((-1.6,-1.2,z),(1.6,1.0,z),.1,.16,j=.02)
    m.tube(rope((1.6,2.7,0),(1.6,2.35,4.4),.7,9),.035,4,'thatch'); m.tube(rope((-1.6,2.45,-4.4),(-1.75,1.0,-2.6),.2,6),.035,4,'thatch')
    return m,dict(aod=1.3,ground=-3)
def hullf(L_,W,H,sheer,rake,k=2.4,sq=.55,fine=1.):
    """船体の断面。u 0..1 船尾→船首、v 0(竜骨)..1(舷)、s ±1"""
    def f(u,v,s=1,o=0):
        z=(u-.5)*L_; e=abs(2*u-1); w=W*(1-e**k)**fine*(.25+.75*v**sq) if v>0 else 0; w*=np.clip(1-(1-v)*e**2*.8,0,1); y=H*(v**1.25)*(1)+sheer*e**2.4*v+ (1-v)*rake*e**4
        return A([s*(w+o),y,z+(rake*.5*np.sign(2*u-1)*e**4*v)])
    return f
def strakes(m,f,nu,nk,s,th=.05,lap=.03,keep=None,mat='wood',u0=0.,u1=1.,v1=1.,inner=True):
    """一枚ずつ重ねた外板"""
    if LO: nu=max(6,nu//3); nk=max(3,nk//3)
    us=np.linspace(u0,u1,nu+1); V=[];F=[]
    for k in range(nk):
        a,b=v1*(k/nk)**.8,v1*min(1,((k+1.1)/nk)**.8)
        for i in range(nu):
            if keep and not keep((us[i]+us[i+1])/2,(k+.5)/nk): continue
            o=len(V); p=[f(us[i+x],q,s,t) for x in(0,1) for q,t in((a,lap),(b,0),(a,lap-th),(b,-th))]; V+=p   # 0:下外 1:上外 2:下内 3:上内 / 4..7 は次の u
            q=[(0,4,5,1),(0,2,6,4),(1,5,7,3)]+([(2,3,7,6)] if inner else [])
            if keep:   # 隣が抜けている縁だけ、板の小口を見せる
                K_=lambda i,k: 0<=i<nu and 0<=k<nk and keep((us[i]+us[i+1])/2,(k+.5)/nk)
                q+=([] if K_(i-1,k) else [(0,1,3,2)])+([] if K_(i+1,k) else [(4,6,7,5)])
            for g in q: g=g if s>0 else g[::-1]; F+=[(o+g[0],o+g[2],o+g[1]),(o+g[0],o+g[3],o+g[2])]
    V=A(V); F=A(F); m.add(V,F,mat,g=2)
def m_boat(m):
    r=rng(1); f=hullf(5.3,.92,.62,.42,.16,2.5,.42)
    with m.push(Tr(.03,.13,0),Rz(.07)):
        for s in(-1,1):
            strakes(m,f,12,5,s,.035,.022); m.tube([f(u,1,s,.0)+A([0,.02,0]) for u in np.linspace(0.01,.99,13)],.036,4,flat=1.2)
            for u in(.2,.32,.44,.56,.68,.8): m.tube([f(u,v,s,-.05) for v in(.0,.25,.55,.98)],.026,4)
        m.tube([(0,-.03,z) for z in np.linspace(-2.35,2.35,5)],.05,4); m.tube([f(.975,v,1)*A([0,1,1]) for v in(0,.4,.8,1.12)],[.07,.075,.08,.06],6); m.tube([f(.025,v,1)*A([0,1,1]) for v in(0,.4,.8,1.05)],[.07,.075,.08,.06],6)
        for z,w in((-1.45,.72),(-.1,.88),(1.25,.76)): m.box((0,.46,z),(w,.022,.13),rx=.02,j=.006)
        for x in(-.22,.02,.26): m.box((x,.11,-.1),(.1,.014,1.55),j=.006)
        m.beam((-.35,.55,-1.9),(.28,.52,1.6),.05,.04); m.box((.33,.52,1.95),(.085,.014,.4),ry=.18)
        m.tube([(.2+.24*math.cos(a)*(1-.012*a),.12+.012*a,1.3+.24*math.sin(a)) for a in np.linspace(0,15,26)],.022,3,'thatch')
    return m,dict(aod=.8)
def m_net_rack(m):
    r=rng(6)
    for x in(-2.05,2.05):
        for s in(-1,1): m.tube([(x+r.uniform(-.08,.08),-.4,s*.6),(x,2.35,-s*.05),(x+.03,2.68,-s*.13)],[.065,.05,.045],5,'bark',rough=.1,seed=int(x+s*3)+9)
    m.tube([(-2.35,2.42,0),(0,2.33,.02),(2.3,2.4,0)],[.05,.045,.05],5,'bark',rough=.1); m.tube([(-2.1,1.15,.3),(0,1.02,.33),(2.1,1.2,.3)],.035,4,'bark')
    # 網：菱目の細い縄。破れ目は抜く
    def q(u,v): return A([-1.9+3.8*u,2.36-1.95*v*(1-.28*math.sin(u*pi*1.6+.4))-.12*math.sin(u*pi),.05+.32*v+.1*math.sin(u*14+v*3)*v])
    n,k=12,6
    for i in range(n+1):
        for d in(1,-1):
            for j in range(k):
                a=(i+(j%2)*.5)/n; b=(i+(j%2)*.5+d*.5)/n
                if not(0<=a<=1 and 0<=b<=1) or L(a-.64,(j+.5)/k-.62)<.17 or (j==k-1 and r.random()<.35): continue
                p0,p1=q(a,j/k),q(b,(j+1)/k); x=np.cross(p1-p0,(0,0,1.)); x*=.011/np.linalg.norm(x); m.add([p0-x,p0+x,p1+x,p1-x],[(0,1,2),(0,2,3),(0,2,1),(0,3,2)],'thatch')
    for u in(.08,.3,.5,.83,.97): p=q(u,1); m.rubble(p,.085,8,'wood',seed=int(u*50))
    return m,dict(aod=.6)
# どこでも
def m_barricade(m):
    r=rng(3)
    for y,z in((.55,.08),(1.12,-.1)): m.tube([(-2.05,y,z),(0,y+.05,z),(2.05,y-.04,z)],[.085,.09,.075],6,'bark',rough=.09,seed=int(y*9))
    for i,x in enumerate(np.linspace(-1.8,1.8,9)):
        s=1 if i%2 else -1; h=r.uniform(1.75,2.15); zt=s*.62; brk=i==5; a=A([x+r.uniform(-.1,.1),-.3,-zt*1.15]); b=A([x+r.uniform(-.14,.14),h if not brk else 1.25,zt*.95]); R=r.uniform(.065,.09); m.tube([a,a+(b-a)*.5+r.uniform(-.03,.03,3),a+(b-a)*.86,b],[R,R*.97,R*.9,.012 if not brk else R*.8],6,'bark',rough=.09,seed=i)
        for y,z in((.55,.08),(1.12,-.1)):
            if (i+int(y*3))%2: m.tube([(x+.02+.13*math.cos(t),y+.03*math.sin(t*2)+.012*t,z+.125*math.sin(t)) for t in np.linspace(0,9,9)],.018,3,'thatch')
    return m,dict(aod=.8)
def wheel(m,R,r,brk=0):
    n=12 if not LO else 6
    for i in range(10):
        if brk and i in(3,4): continue
        a=[(R*math.cos(t),R*math.sin(t),0) for t in(2*pi*i/10,2*pi*(i+.5)/10,2*pi*(i+1)/10)]; m.tube(a,.055,4,flat=1.0,up=(0,0,1)); m.tube([A(q)*1.075 for q in a],.02,4,'iron',flat=2.4,up=(0,0,1),cap=False)
        if i not in(3,8): m.tube([(0,0,0),A(a[1])*.98],[.042,.03],4)
    m.tube([(0,0,-.17),(0,0,0),(0,0,.17)],[.085,.13,.08],8)
def m_cart(m):
    r=rng(5)
    with m.push(Tr(0,.62,-.35),Rz(-.17),Rx(.05)):
        for x in(-.52,.52): m.beam((x,-.03,-1.55),(x*.8,.1,2.75),.1,.13,j=.015)
        for i,z in enumerate(np.arange(-1.5,1.42,.2)):
            if i not in(4,11): m.box((r.uniform(-.03,.03),.07,z),(.8,.025,.092),ry=r.uniform(-.03,.03),j=.008)
        for s in(-1,1):
            for z in(-1.4,-.45,.5,1.35): m.beam((s*.78,.02,z),(s*.94,.78 if (s,z)!=(1,.5) else .45,z),.06,.07)
            for k in range(3):
                if (s,k)!=(1,2): m.box((s*(.84+.045*k),.24+.21*k,-.03),(.018,.095,1.5),rz=-s*.2,j=.01)
        for k in range(2): m.box((0,.24+.21*k,-1.5),(.82,.09,.018),j=.01)
        m.beam((-1.02,-.1,-.15),(1.05,-.1,-.15),.1,.1)
        with m.push(Tr(-1.0,-.1,-.15),Ry(pi/2)): wheel(m,.66,.05)
    with m.push(Tr(1.13,.3,.75),Rx(-pi/2+.32),Rz(.4)): wheel(m,.66,.05,1)
    m.tube([(-.42,.98,2.3),(.42,.86,2.35)],.035,5,'bark')
    for i in range(5): m.hull(A([.25+r.uniform(-.5,.4),.86,-.6+r.uniform(-.7,.7)])+rng(i).normal(size=(9,3))*A([.13,.11,.17]),'cloth')
    return m,dict(aod=.9)
def m_banner(m):
    m.mats=['cloth']; r=rng(4); m.tube([(0,-.5,-.12),(.02,2.4,-.14),(-.03,5.0,-.1)],[.055,.05,.04],6,'wood'); m.tube([(-.82,4.62,-.05),(0,4.68,-.05),(.8,4.58,-.05)],.034,5,'wood'); m.lathe([(.05,4.98),(.075,5.02),(.03,5.1),(.045,5.16),(.0,5.36)],5,'iron')
    m.tube([(-.75,4.6,-.04),(0,5.0,-.08),(.74,4.57,-.04)],.012,3,'thatch',up=(0,0,1))
    cut=[.93,.80,.97,.72,.86,1.0,.78,.90]
    def f(u,v): v2=v*cut[min(7,int(u*8))] if v>.99 else v; return A([-.7+1.4*u*(1-.10*v)+.05*v,4.58-3.35*v+.06*math.sin(u*7)*v,.03+.10*math.sin(u*8+v*2)*(.25+v)+.12*v*v+.05*math.sin(v*11+u*3)*v])
    m.sheet(f,8,11,'cloth',.012,lambda u,v: v<cut[int(u*8)] and not(L(u-.70,(v-.50)*1.7)<.13) and not(u<.14 and .42<v<.56))
    return m,dict(aod=.7,ang=70)
def m_torch(m):
    m.tube([(0,-.3,0),(.02,.9,.01),(-.01,1.85,.02)],[.034,.032,.038],6,rough=.06); m.lathe([(.035,1.74),(.075,1.8),(.085,1.95),(.06,2.1),(0,2.13)],7,'thatch',wob=.12)
    for k in range(4): a=k*pi/2+.4; m.tube([(.05*math.cos(a),1.68,.05*math.sin(a)),(.115*math.cos(a),1.9,.115*math.sin(a)),(.10*math.cos(a),2.12,.10*math.sin(a))],.011,3,'iron')
    m.lathe([(.045,1.66),(.055,1.68),(.055,1.72),(.045,1.74)],7,'iron'); return m,dict(aod=.4)
def bone(m,a,b,R,sd=0):
    a=A(a,float); b=A(b,float); d=b-a; m.tube([a,a+d*.08,a+d*.2,a+d*.5+A([0,R*.4,0]),a+d*.8,a+d*.93,b],[R*1.3,R*1.55,R*.85,R*.7,R*.85,R*1.6,R*1.2],6,rough=.08,seed=sd)
def skull(m,s=1.,tri=230):
    def f(p):
        x,y,z=p; ax=np.abs(x); d=ell(p,(0,.13,-.02),(.075,.075,.098)); d=smin(d,ell(p,(0,.075,.055),(.052,.05,.045)),.03); d=np.maximum(d,-ell([ax,y,z],(.031,.09,.098),(.02,.018,.03))); d=np.maximum(d,-ell(p,(0,.062,.105),(.009,.016,.02))); return smin(d,ell([ax,y,z],(.06,.08,.045),(.012,.012,.035)),.012)
    with m.push(Sc(s)): m.sdf(f,(-.1,.0,-.14),(.1,.23,.13),.008,tri)
def m_bones(m):
    r=rng(9)
    with m.push(Tr(.35,.02,.55),Ry(.5),Rx(.35)): skull(m,1.25)
    with m.push(Tr(-.75,.06,.35),Ry(-1.2),Rz(1.2)): skull(m,1.2,180)
    # 獣の胸郭
    m.tube(bez([(-.55,.17,-.75),(0,.24,-.55),(.62,.12,-.42)],9),[.05,.055,.05,.055,.05,.055,.05,.05,.04],6,rough=.25,seed=3)
    for i in range(6):
        t=i/5; c=A([-.45+.95*t,.21+.05*math.sin(t*3),-.7+.25*t]); k=1-.35*t
        for s in(-1,1):
            if (i,s) in((1,1),(4,-1)): continue
            m.tube(bez([c,c+A([.05,.2*k,.22*s*k]),c+A([.1,.06,.42*s*k]),c+A([.12,-.2,.40*s*k])],6),[.02,.019,.017,.015,.013,.007],4,flat=.7)
    for a,b,R in(((-.2,.05,.7),(.25,.05,.95),.026),((.75,.04,.1),(1.05,.05,.5),.024),((-1.0,.05,-.2),(-.75,.04,-.62),.024),((.8,.04,-.9),(1.1,.09,-.55),.03),((-.1,.03,.2),(.2,.04,.35),.018),((-1.05,.04,.75),(-.8,.04,.95),.016)): bone(m,a,b,R,int(a[0]*10)+20)
    return m,dict(aod=.45,ang=55)
def m_coffin(m):
    O=A([(-.24,-1.1),(.24,-1.1),(.42,-.45),(.27,1.12),(-.27,1.12),(-.42,-.45)]); I=A([(x*.88,z*.955) for x,z in O])
    with m.push(Tr(0,0,0),Rx(pi/2),Sc(1,1,1)):
        m.ext(O,(),-.07,0); m.ext(O,[I],-.56,-.05,bev=.012)
    with m.push(Tr(.23,.62,.1),Ry(.16),Rz(-.36),Rx(pi/2)): m.ext(O*A([1.07,1.03]),(),-.05,0,bev=.015); m.ext(O*A([.5,.9]),(),-.10,-.05,bev=.02)
    with m.push(Tr(.23,.74,.1),Ry(.16),Rz(-.36)): m.box((0,0,-.25),(.03,.02,.5),'iron'); m.box((0,0,-.42),(.17,.02,.03),'iron')
    for s in(-1,1):
        for z in(-.5,.5): m.tube([(s*.40,.36,z-.1),(s*.47,.30,z-.06),(s*.47,.30,z+.06),(s*.38,.36,z+.1)],.012,4,'iron')
    return m,dict(aod=.6)
def m_pew(m):
    e=A([(-.38,0),(.36,0),(.33,.12),(.24,.2),(.27,.42),(.34,.47),(.3,.53),(-.12,.5),(-.18,.72),(-.27,1.12),(-.2,1.2),(-.3,1.25),(-.38,1.16),(-.33,.7),(-.3,.4)])
    for x in(-1.28,0,1.28):
        with m.push(Tr(x,0,0),Ry(-pi/2)): m.ext(e if x else e*A([.9,.86]),(),-.04,.04,bev=.012)
    m.box((0,.485,.07),(1.27,.025,.21),'wood',j=.008); m.box((0,.80,-.235),(1.27,.13,.02),rx=-.16,j=.006); m.box((0,1.08,-.285),(1.27,.08,.02),rx=-.16,j=.006); m.box((0,1.2,-.31),(1.3,.03,.045),ch=.01,j=.006); m.box((0,.2,-.26),(1.27,.06,.02)); return m,dict(aod=.6)
def m_well(m):
    r=rng(3)
    for k in range(4):
        n=11
        for i in range(n):
            if k==3 and i in(2,3): continue
            a=2*pi*(i+k*.5)/n
            with m.push(Ry(a)): m.box((0,.1+.235*k,1.0+r.uniform(-.02,.02)),(.29,.118,.17),j=.022,ch=.03 if k==3 else 0,seed=i+k*20)
    m.lathe([(.86,-1.5),(.86,.76),(1.0,.74)][::-1],14,'stone'); m.lathe([(0,.02),(.88,.02)][::-1],14,'blacksand')
    for x in(-1.16,1.16): m.beam((x,-.2,0),(x*.97,2.55,0),.15,.15,'wood',j=.015); m.beam((x,1.9,0),(x*.98,2.5,.55),.09,.09,'wood'); m.beam((x,1.9,0),(x*.98,2.5,-.55),.09,.09,'wood')
    m.beam((-1.35,3.2,0),(1.35,3.14,0),.13,.13,'wood')
    for s in(-1,1):
        m.beam((-1.2,2.52,s*.72),(1.2,2.52,s*.72),.1,.1,'wood')
        for i in range(8):
            if (s,i) in((1,5),(1,6),(-1,2)): continue
            x=-1.2+i*.343; m.beam((x,3.27,s*.02),(x+r.uniform(-.03,.03),2.42+r.uniform(-.06,.04),s*.95),.32,.035,'wood',j=.012,up=(0,1,0))
    m.tube([(-1.2,1.62,0),(1.45,1.62,0)],.075,7,'bark'); m.tube([(1.45,1.62,0),(1.47,1.3,0),(1.65,1.3,0)],.022,4,'iron')
    m.tube([(.1,1.6,.07),(.12,1.1,.08),(.1,.92,.06)],.016,4,'thatch')
    with m.push(Tr(.1,.55,.06),Rz(.05)): m.lathe([(0,.0),(.13,.0),(.165,.32),(.145,.32),(.115,.03),(0,.03)],9,'wood'); m.lathe([(.15,.21),(.163,.22),(.168,.26),(.155,.27)],9,'iron')
    return m,dict(aod=.9)
def m_column_fallen(m):
    r=rng(12)
    def drum(R,L_,n,b0,b1,sd):
        """束ね柱の一節。割れ口は斜めで粗い"""
        q=rng(sd); ks=1 if LO else 3; n_=32; V=[];F=[]; A0=q.uniform(-.5,.5,2); A1=q.uniform(-.5,.5,2)
        f=lambda a: R*max(.88,*[.60*math.cos(d)+math.sqrt(max(.42**2-(.60*math.sin(d))**2,0)) if math.cos(d)>0 and abs(.60*math.sin(d))<.42 else 0 for d in((a-k*pi/2) for k in range(4))])
        for k in range(ks+1):
            for j in range(n_):
                a=2*pi*j/n_; t=k/ks; c,s=math.cos(a),math.sin(a); e=b0*(A0@(c,s)+q.uniform(-.22,.22)) if k==0 else b1*(A1@(c,s)+q.uniform(-.22,.22)) if k==ks else 0; V.append((f(a)*c,f(a)*s,-L_/2+L_*t+e))
        for k in range(ks):
            for j in range(n_): p,s=k*n_+j,k*n_+(j+1)%n_; F+=[(p,s,s+n_),(p,s+n_,p+n_)]
        for k,sg in((0,-1),(ks,1)):   # 割れ口：中ほどにもう一つ輪を置いて凹凸を出す
            o=len(V); B0=(b0 if k==0 else b1); H=A0 if k==0 else A1
            for j in range(0,n_,4): a=2*pi*j/n_; V.append((R*.5*math.cos(a),R*.5*math.sin(a),sg*L_/2+B0*(H@(math.cos(a),math.sin(a))*.5+q.uniform(-.25,.25))))
            V.append((0,0,sg*L_/2+B0*q.uniform(-.2,.2))); m_=n_//4
            for i in range(m_):
                i1=(i+1)%m_; t=[(o+m_,o+i,o+i1)]+[(o+i,k*n_+i*4+x,k*n_+(i*4+x+1)%n_) for x in range(4)]+[(o+i,k*n_+(i*4+4)%n_,o+i1)]; F+=t if sg>0 else [g[::-1] for g in t]
        m.add(V,F,'stone')
    with m.push(Tr(0,.72,-2.85),Rz(.2)): drum(.8,3.3,0,.5,.45,1)
    with m.push(Tr(.18,.66,.65),Ry(.13),Rx(.05),Rz(.9)): drum(.78,2.7,0,.5,.55,2)
    with m.push(Tr(-.32,.62,3.55),Ry(-.22),Rx(-.09)):
        drum(.76,1.2,0,.4,.1,3)
        with m.push(Tr(0,0,.62),Rx(pi/2)): m.lathe([(.7,0),(.98,.08),(.98,.2),(.8,.3),(.86,.42),(1.18,.72),(1.22,.92),(0,.92)],22,'stone')
    for i in range(14): s=r.uniform(.12,.34); m.rubble((r.uniform(-1.2,1.3),s*.25,r.uniform(-4.2,4.3)),s,16,seed=i)
    return m,dict(aod=1.1,ang=45)
# 葦の沈み森
def limb(m,p,d,L_,R,n,r,mat='bark',sides=7,droop=0,spread=.6,kids=(2,4),bend=.13,out=None,seg=4,tip=.006):
    """枝分かれする枝。out に枝先を集める"""
    d=A(d,float); d/=np.linalg.norm(d); P_=[A(p,float)]; 
    for k in range(seg): P_.append(P_[-1]+d*L_/seg); d=d+r.normal(0,bend,3)+A([0,-droop*(k+1)/seg,0]); d/=np.linalg.norm(d)
    R1=R*(.62 if n else .12); s=max(3,sides); m.tube(P_,np.linspace(R,max(R1,tip),seg+1),s,mat,rough=.09,seed=int(r.integers(1e6)),cap=n==0 and R1>.02)
    if out is not None: out.append((P_,R,n))
    if not n: return
    if LO and n==1: return
    for i in range(int(r.integers(*kids))):
        t=r.uniform(.55,1.) if i else 1.; j=min(int(t*seg),seg-1); b=P_[j]+(P_[j+1]-P_[j])*(t*seg-j); q=r.normal(0,1,3); q-=d*(q@d); q/=np.linalg.norm(q); limb(m,b,d+q*spread*r.uniform(.7,1.4)*(1 if i else .5),L_*r.uniform(.6,.85),R*r.uniform(.5,.66),n-1,r,mat,sides-1,droop,spread,kids,bend,out,seg if n>1 else max(2,seg-1),tip)
def moss(m,p,L_,w,r,mat='thatch'):
    """垂れた苔・藻の房。上は細く、中ほどで膨らみ、先で切れる布を二枚交差"""
    if LO: return
    a=r.uniform(0,pi); x,y,z=p; k=r.uniform(.16,.3); g=r.uniform(.5,.72)
    for b,q in((a,1.),(a+1.4,.75)):
        c,s=math.cos(b)*w*q,math.sin(b)*w*q; j=r.uniform(-.05,.05,4)*L_; L2=L_*(1 if q==1. else r.uniform(.6,.95)); V=[(x,y+.02,z),(x-c*.8,y-L2*k,z-s*.8),(x+c,y-L2*k*1.2,z+s),(x-c*.7+j[0],y-L2*g,z-s*.7+j[1]),(x+c*.55+j[0],y-L2*g*1.1,z+s*.55+j[1]),(x+j[2],y-L2,z+j[3])]; F=[(0,1,2),(1,3,2),(2,3,4),(3,5,4)]; m.add(V,F+[f[::-1] for f in F],mat)
def m_reedhut(m):
    r=rng(7); N=22; R=2.62
    for i in range(N):   # 葦束の壁
        a=2*pi*(i+.0)/N
        if abs((a+pi)%(2*pi)-pi)<.38: continue
        x,z=math.sin(a)*R,math.cos(a)*R; m.tube([(x*1.02,-.3,z*1.02),(x*1.04,.9,z*1.04),(x*.99,2.0,z*.99),(x*.95,2.75,z*.95)],[.40,.43,.38,.36],7,rough=.10,seed=i,flat=.62,up=(x/R,0,z/R))
    for y,q in((.7,1.13),(1.75,1.10)): m.tube([(math.sin(a)*R*q,y+.03*math.sin(a*7),math.cos(a)*R*q) for a in np.linspace(.42,2*pi-.42,24)],.045,4,cap=True)
    for s in(-1,1): m.tube([(s*.98,-.3,2.55),(s*.95,1.2,2.6),(s*.9,2.35,2.5)],.085,6,'bark',rough=.1)
    m.tube([(-1.15,2.28,2.55),(1.15,2.33,2.55)],.08,6,'bark',rough=.1)
    # 屋根：段に葺いた厚い葦。軒は不揃いに垂れる
    n=26 if not LO else 12; prof=[(2.2,2.5),(3.25,1.98),(3.3,2.18),(2.62,2.95),(2.68,3.06),(1.75,3.95),(1.8,4.05),(.75,4.78),(.8,4.9),(.28,5.2)]; q=rng(3); V=[];F=[]
    for k,(a,y) in enumerate(prof):
        for j in range(n): t=2*pi*j/n; w=q.uniform(-1,1); sag=.18*math.cos(t*2+1)*(a/3.3); V.append((math.sin(t)*a*(1+.035*w),y+(.16*w-.04 if k in(1,) else .05*w)+sag*.5+(.32*max(0,math.cos(t))**8 if k in(1,2,0) else 0),math.cos(t)*a*(1+.035*w)))
    for k in range(len(prof)-1):
        for j in range(n): p,s=k*n+j,k*n+(j+1)%n; F+=[(p,s,s+n),(p,s+n,p+n)]
    m.add(V,F); m.lathe([(2.3,2.45),(.1,4.6)][::-1],n)   # 内側
    m.tube([(0,4.9,0),(.04,5.25,.02),(-.05,5.62,.03)],[.33,.2,.32],8,rough=.22,seed=5); m.lathe([(.21,5.14),(.24,5.17),(.24,5.24),(.21,5.27)],8,'bark')
    for i in range(6): a=i*pi/3+.2; m.tube([(math.sin(a)*2.4,2.3,math.cos(a)*2.4),(math.sin(a)*.15,4.5,math.cos(a)*.15)],.05,4,'bark') if not LO else None
    for i in range(46):   # 軒と壁のほつれ
        if LO: break
        t=r.uniform(0,6.28); a=3.22+r.uniform(-.08,.08); m.tube([(math.sin(t)*a,2.12,math.cos(t)*a),(math.sin(t)*(a+.12),1.92,math.cos(t)*(a+.12)),(math.sin(t+.03)*(a+.13),1.92-r.uniform(.12,.42),math.cos(t+.03)*(a+.13))],[.05,.035,.005],3)
    return m,dict(aod=1.3,ang=55)
def m_boardwalk(m):
    r=rng(14); z=-4+.13
    while z<4:
        w=r.uniform(.129,.137); m.box((r.uniform(-.1,.1),.665+r.uniform(-.025,.015),z),(1.08+r.uniform(-.12,.12),.035,w),ry=r.uniform(-.07,.07),rz=r.uniform(-.03,.03),rx=r.uniform(-.05,.05),j=.014)
        z+=.275
    for x in(-.72,.74): m.beam((x,.56,-4),(x+r.uniform(-.05,.05),.55,4),.13,.14,'bark',j=.02)
    for z0 in(-3.6,-1.2,1.2,3.6):
        for x in(-1.12,1.12): h=1.62 if x>0 and z0!=-1.2 else .78+r.uniform(-.08,.25); pile(m,x,z0+r.uniform(-.1,.1),-3,h,.085,r,n=6)
        m.beam((-1.25,.44,z0),(1.25,.46,z0),.12,.12,'bark',j=.02)
    m.tube(bez([(1.12,1.5,-3.6),(1.2,1.38,-1.4),(1.12,1.46,1.2),(1.12,1.52,3.6)],9),[.05,.055,.05,.045,.05,.055,.05,.045,.04],5,'bark',rough=.1); m.tube(rope((-1.12,.86,-1.2),(-1.12,.84,1.2),.22,6),.02,3,'thatch')
    for i in range(9): z=r.uniform(-3.9,3.9); s=r.choice([-1,1]); moss(m,(s*1.05,.62,z),r.uniform(.25,.6),.07,r)
    return m,dict(aod=1.,ground=-1.)
def m_lantern_post(m):
    m.tube(bez([(-.42,-.5,0),(-.36,.8,.02),(-.22,2.0,-.02),(-.2,3.3,0)],7),[.12,.105,.095,.09,.085,.08,.07],7,'bark',rough=.09); m.beam((-.32,2.92,0),(.62,3.12,0),.075,.085,'wood',j=.008); m.beam((-.24,2.45,0),(.18,2.98,0),.055,.06,'wood'); m.tube(rope((-.2,3.28,0),(.6,3.14,0),.05,4),.012,3,'thatch')
    c=.45; m.tube([(c,3.05,0),(c,2.78,0)],.012,3,'iron'); chain(m,[(c+.02,3.08,0),(c+.02,2.76,0)],.028,.009)
    m.lathe([(.0,2.78),(.03,2.76),(.05,2.7),(.15,2.62),(.155,2.60),(.10,2.6)][::-1],6,'iron'); m.lathe([(0,2.22),(.12,2.22),(.13,2.25),(.10,2.27),(0,2.28)],6,'iron')
    for i in range(6): a=i*pi/3; m.tube([(c*0+.115*math.sin(a),2.25,.115*math.cos(a)),(.125*math.sin(a),2.44,.125*math.cos(a)),(.115*math.sin(a),2.62,.115*math.cos(a))],.010,3,'iron')
    # 灯籠は支柱の先へ移す
    for i in range(len(m.V)):
        v=m.V[i]
        if v[:,1].min()>2.2 and v[:,1].max()<2.8 and np.abs(v[:,0]).max()<.17: m.V[i]=v+A([c,0,0])
    for i in range(5): m.rubble((-.42+.28*math.cos(i*1.3),.02,.28*math.sin(i*1.3)),.15,18,'rock',seed=i)
    return m,dict(aod=.7,ang=48)
# 段々の王都
def quoin(m,x,z,y0,y1,s=.34,step=.95,mat=None):
    """角石。長短を交互に積む"""
    if LO: return
    y=y0;i=0
    while y<y1: a,b=(s*1.5,s*.8) if i%2 else (s*.8,s*1.5); m.box((x-np.sign(x)*(a-.05),y+.2,z-np.sign(z)*(b-.05)),(a,.2,b),mat,j=.012); y+=step*.5; i+=1
def plainwin(m,x,y0,y1,w,z,d=.5,mat=None,tr=True,back=False):
    if tr: tracery(m,x,y0,y1,w,z-d*.55,.1,mat,back=back)
    hood(m,x,y0,y1,w+.06,z-.02,.15,.13,mat)
    if not LO: m.box((x,y0-.09,z+.06),(w+.22,.09,.14),mat,j=.012)
def lath(m,x,y0,y1,w,z,r):
    """板を打ち付けた窓"""
    if LO: return
    for i in range(3): m.box((x,y0+.35+i*(y1-y0)*.42,z),(w+.12,.10,.025),'plank',rz=r.uniform(-.25,.25))
def gable_steps(w,y0,y1,n):
    """段破風の右上から左へ。w は半幅"""
    p=[]
    for i in range(n): x=w*(1-i/n); y=y0+(y1-y0)*(i+1)/n; p+=[(x,y0+(y1-y0)*i/n+(.0 if i else 0)),(x,y)]
    p=[q for q in p]; q=[(-x,y) for x,y in p[::-1]]; return p+q
def stack(m,x,z,y0,y1,w=.45,d=.7,mat=None):
    m.box((x,(y0+y1)/2,z),(w,(y1-y0)/2,d),mat,j=.02); m.box((x,y1-.35,z),(w+.09,.1,d+.09),mat); m.box((x,y1+.04,z),(w+.12,.09,d+.12),mat,ch=.03)
    with m.push(Tr(x,0,z)):
        for s in(-1,1):
            with m.push(Tr(0,0,s*d*.5)): m.lathe([(.2,y1+.1),(.16,y1+(.8 if s>0 else .45)),(.10,y1+(.8 if s>0 else .4))],7,mat,wob=.05)
def dormer(m,x,y,z,w,h,face,mat=None):
    """屋根窓。face=±1 で ±z を向く"""
    with m.push(Tr(x,y,z),Ry(0 if face>0 else pi)):
        m.ext(A([(-w,-.6),(w,-.6),(w,h),(0,h+w*1.35),(-w,h)]),[rect(-w*.55,.1,w*.55,h*.92)],-1.6,0,mat,bev=.03); m.box((0,h*.5,-.25),(.04,h*.5,.04),'plank')
        for s in(-1,1):
            with m.push(frame((0,h+w*1.35+.12,.15),(0,0,-1) if s>0 else (0,0,1),(-s*1.,1.35,0))): m.ext(rect(0 if s>0 else -2.3,-w*1.9,2.3 if s>0 else 0,0),(),-.02,.09,'slate')
def tower_roof(m,c,R,y0,y1,n,mat='slate',sd=0):
    with m.push(Tr(c[0],0,c[1])): m.lathe([(R*.98,y0-.08),(R*1.16,y0-.12),(R*.92,y0+(y1-y0)*.16),(R*.5,y0+(y1-y0)*.56),(.05,y1-.3)],n,mat,wob=.012,seed=sd); m.lathe([(.09,y1-.6),(.12,y1-.45),(.04,y1-.3),(.09,y1-.1),(.02,y1+.5)],6,'iron')
def m_cityhouse_a(m):
    r=rng(5); zf=4.5; T=.62
    # 正面
    st=gable_steps(4.55,12.1,18.1,7); out=bot(-5,5,-1.5,[(-1.5,2.6,1.02)])+[(5,12.1)]+st+[(-5,12.1)]
    H=[lan(x,1.5,2.75,.52) for x in(1.55,2.95)]+[lan(x,5.3,7.0,.55) for x in(-3.5,-1.75)]+[lan(x,8.9,10.4,.5) for x in(-3.5,-1.2,1.2,3.5)]+[lan(x,12.5,13.9,.46) for x in(-1.25,1.25)]+[circ(0,16.0,.55)]+[rect(1.05,5.0,3.95,7.4)]
    m.ext(A(out),H,zf-T,zf,bev=.05,splay=.09,sd=.16,grid=1.9)
    with m.push(Tr(-1.5,0,zf-.12)):   # 戸口の深い額縁
        portal(m,0,2.6,1.02,.25,0,.20,sz=.34); portal(m,0,2.6,1.27,.22,0,.32,sz=.5,k=1.8)
        m.box((0,-.06,.5),(1.7,.14,.55),ch=.05,j=.02)
    for x in(1.55,2.95): plainwin(m,x,1.5,2.75,.52,zf,back=True)
    for x in(-3.5,-1.75): plainwin(m,x,5.3,7.0,.55,zf)
    for x in(-3.5,-1.2,1.2,3.5): plainwin(m,x,8.9,10.4,.5,zf,tr=x!=1.2)
    for x in(-1.25,1.25): plainwin(m,x,12.5,13.9,.46,zf,tr=False)
    lath(m,1.2,8.9,10.4,.5,zf+.05,r); lath(m,-1.25,12.5,13.9,.46,zf+.04,r)
    for y in(4.35,8.1,11.75): course(m,-5.06,5.06,y,zf,.3,.2,seg=3)
    if not LO:   # 円窓の桟と段破風の笠石
        m.ext(circ(0,16.0,.58),[circ(.24*math.cos(a),16+.24*math.sin(a),.2,6) for a in(pi/2,pi*7/6,pi*11/6)],zf-.42,zf-.3)
        for i in range(7):
            for s in(-1,1): m.box((s*(4.55*(1-(i+.5)/7)),12.1+6*(i+1)/7+.05,zf-T/2),(.40,.07,T/2+.1),j=.012,ch=.025) if not(i==4 and s>0) else None
    pinn(m,(0,18.1,zf-T/2),.46,2.1); pinn(m,(-4.75,12.1,zf-T/2),.44,1.9); pinn(m,(4.75,12.1,zf-T/2),.44,1.9,brk=.45)
    # 二階の出窓
    with m.push(Tr(2.5,0,zf)):
        m.ext(A([(-1.55,4.75),(1.55,4.75),(1.55,7.7),(-1.55,7.7)]),[lan(x,5.35,6.7,.36) for x in(-.95,0,.95)],.72,.95,bev=.05,splay=.05)
        for s in(-1,1):
            with m.push(Tr(s*1.55,0,.4),Ry(s*pi/2)): m.ext(rect(-.5,4.75,.42,7.7),[lan(0,5.35,6.7,.24)],-.2,0)
        for s in(-1,0,1):
            with m.push(Tr(s*1.2,0,0),Ry(-pi/2)): m.ext(A([(-.1,3.5),(.12,3.5),(.4,3.8),(.85,4.4),(.95,4.8),(-.1,4.8)]),(),-.17,.17,bev=.03)
        m.box((0,4.82,.48),(1.72,.12,.56),ch=.05); m.add([(-1.8,7.65,1.15),(1.8,7.65,1.15),(1.8,7.65,-.05),(-1.8,7.65,-.05),(-1.1,8.75,-.05),(1.1,8.75,-.05)],[(0,1,5),(0,5,4),(1,2,5),(3,0,4),(0,2,1),(0,3,2)],'slate')
    # 背面
    with m.push(Ry(pi)):
        m.ext(A(bot(-5,5,-1.5,[(-2.5,2.5,.97)])+[(5,12.1),(4.4,12.5),(0,17.6),(-4.4,12.5),(-5,12.1)]),[rect(1.2,1.5,2.4,2.7),rect(-3.3,5.4,-2.3,7.0),rect(1.3,5.4,2.3,7.0),rect(-.6,9.0,.6,10.6),lan(0,13,14.2,.4)],zf-T,zf,bev=.05,grid=2.2)
        portal(m,-2.5,2.5,.97,.27,zf-.05,zf+.16); course(m,-5.06,5.06,8.1,zf,.26,.14); lath(m,1.8,5.4,7,.5,zf+.04,r); lath(m,0,9,10.6,.6,zf+.04,r)
    # 側面
    for s in(-1,1):
        with m.push(Ry(s*pi/2)):
            m.ext(rect(-3.9,-1.5,3.9,12.1),[rect(-2.4,9.0,-1.5,10.5),rect(1.5,9.0,2.4,10.5),rect(-.5,5.4,.5,6.9)],5-T,5,grid=2.2); course(m,-4.4,4.4,11.85,5,.34,.26); course(m,-4.4,4.4,8.1,5,.24,.12)
            for z in(-3.3,0,3.3):
                with m.push(Tr(z,0,5)): butt(m,8.0,.62,.85 if z else .7,2,.3)
    for sx in(-1,1):
        quoin(m,sx*5,zf,.2,11.6,step=1.15)
    # 床と梁、屋根
    m.box((0,4.18,0),(4.42,.1,3.92),'wood'); m.box((0,7.95,0),(4.42,.08,3.92),'wood'); m.box((0,11.7,0),(4.42,.08,3.92),'wood')
    if not LO:
        for z in np.arange(-3.2,3.4,1.28): m.beam((-4.4,3.96,z),(4.4,3.93,z),.2,.26,'plank',j=.01)
        for x in(-4.25,4.25): m.beam((x,3.72,-3.9),(x,3.72,3.9),.16,.2,'wood')
    rr=rng(3)
    for s in(-1,1):   # 棟は z 方向。両面
        o=(s*5.45,11.62,(zf-T) if s>0 else (-zf-.12)); slates(m,o,(0,0,-s),(-s*5.45,6.1,0),2*zf-T+.12,8.17,holes=[blob(5.6 if s<0 else 2.6,5.6 if s<0 else 2.2,.85,rr,9)],grid=2.3)
    m.tube([(0,17.78,z+.0) for z in np.linspace(-zf-.1,zf-T,5)],.17,5,'slate')
    for z in(-2.2,1.2): 
        with m.push(Ry(pi/2)): dormer(m,-z,12.9,4.75,.62,1.15,1)
    stack(m,3.2,-zf+.5,12.5,18.7)
    if not LO:   # 吊り看板
        m.tube([(-4.4,4.0,zf),(-4.4,4.05,zf+1.5)],.035,4,'iron'); m.tube([(-4.4,3.3,zf),(-4.4,4.0,zf+1.0)],.025,4,'iron'); m.box((-4.4,3.5,zf+1.0),(.04,.36,.42),'plank',rx=.08)
    m.warp(.05,.35); return m,dict(aod=2.4,far=2600)
def m_cityhouse_b(m):
    r=rng(9); hx,hz=6.0,4.5; T=.6
    def front(m,back):
        G=[(-4.35,2.4,1.05),(-1.55,2.4,1.05),(1.25,2.4,1.05)]
        H=[lan(x,.9 if x!=-1.55 or back else -.2,1.9+.5,w-.15) for x,_,w in G]+[lan(x,5.2,7.0,.58) for x in(-4.35,-2.45,-.55,1.35)]+[lan(x,8.8,10.0,.48) for x in(-4.35,-2.45,-.55,1.35)]
        if back: H=[rect(x-.5,5.2,x+.5,6.9) for x in(-4,-1.2,1.6,4.2)]+[rect(x-.45,8.6,x+.45,10.1) for x in(-4,-1.2,1.6,4.2)]
        m.ext(rect(-hx,-1.5,hx,11),H,hz-T,hz,bev=.05,splay=.1,sd=.18,grid=2.1)
        if not back:
            for x,_,w in G:
                if x!=-1.55: tracery(m,x,.9,2.4,w-.15,hz-.32,.13,lights=2); m.box((x,.8,hz+.08),(w+.15,.1,.16),ch=.03)
                hood(m,x,.9,2.4,w-.05,hz-.02,.18,.16)
            for x in(-4.35,-2.45,-.55,1.35): plainwin(m,x,5.2,7.0,.58,hz); plainwin(m,x,8.8,10.0,.48,hz,tr=x>-1)
            lath(m,-4.35,8.8,10,.48,hz+.05,r); lath(m,-2.45,8.8,10,.48,hz+.05,r)
            portal(m,-1.55,2.4,.9,.26,hz-.05,hz+.18)
            with m.push(Tr(-1.55,0,hz-.42)): m.ext(lan(0,-.15,2.4,.86,5),(),-.08,0,'plank'); [m.box((0,y,.03),(.7,.06,.02),'iron') for y in(.7,2.2)] if not LO else None
            m.box((-1.55,-.05,hz+.4),(1.4,.16,.55),ch=.05,j=.02)
            for x in(-5.75,-2.95,-.15,2.75):
                with m.push(Tr(x,0,hz)): butt(m,8.2,.6,1.0,3,.28)
                pinn(m,(x,8.0,hz+.18),.42,2.0,brk=.4 if x==-2.95 else 0)
        for y in(4.2,8.05): course(m,-hx-.05,hx+.05,y,hz,.3,.2,seg=4)
        course(m,-hx-.1,hx+.1,10.95,hz,.42,.36,seg=4)
        if not LO:
            for x in np.arange(-5.6,5.7,.8): m.box((x,10.62,hz+.12),(.12,.2,.16))   # 持ち送り
    front(m,False)
    with m.push(Ry(pi)): front(m,True)
    for s in(-1,1):
        with m.push(Ry(s*pi/2)): m.ext(A([(-hz+T,-1.5),(hz-T,-1.5),(hz-T,11),(0,16.0),(-hz+T,11)]) if s<0 else A([(-hz+T,-1.5),(hz-T,-1.5),(hz-T,11),(1.6,14.2),(-1.6,14.2),(-hz+T,11)]),[lan(z,5.2,7,.5) for z in(-1.6,1.6)]+[lan(z,8.8,10,.45) for z in(-1.6,1.6)]+[circ(0,12.7,.6)],hx-T,hx,bev=.04,splay=.08,sd=.16,grid=2.2); [plainwin(m,z,5.2,7,.5,hx) for z in(-1.6,1.6)] if s<0 else None; course(m,-hz,hz,4.2,hx,.3,.18); course(m,-hz,hz,8.05,hx,.3,.18)
        if s<0: quoin(m,s*hx,hz,.2,10.4,step=1.15)
    for y in(4.1,8.0,10.9): m.box((0,y,0),(hx-T,.08,hz-T),'wood')
    # 屋根：片側だけ寄棟
    for s in(1,-1):
        W=2*hx+.5; a=(-hx-.25,10.85,s*(hz+.42)); a=a if s>0 else (hx+.25,10.85,-(hz+.42)); L_=math.hypot(hz+.42,5.3); e=A([(0,0),(W,0),(W-2.6,L_),(0,L_)]) if s>0 else A([(0,0),(W,0),(W,L_),(2.6,L_)]); slates(m,a,(s,0,0),(0,5.3,-s*(hz+.42)),W,L_,edge=e,holes=[blob(2.2,3.4,.9,r)] if s>0 else [blob(8.2,2.4,1.2,r)],grid=2.4,battens=True)
    hb=math.hypot(2.6,5.3); m.add([(hx+.3,10.85,hz+.42),(hx+.3,10.85,-hz-.42),(hx+.25-2.6,16.25,0),(hx+.1,10.7,hz+.3),(hx+.1,10.7,-hz-.3),(hx-2.5,15.9,0)],[(0,1,2),(3,5,4)],'slate')
    m.tube([(-hx-.3,16.2,0),(-2,16.13,0),(hx-2.3,16.25,0)],.17,5,'slate')
    for x in(-3.6,-.2): dormer(m,x,12.1,hz-.25,.68,1.2,1)
    stack(m,-hx+.6,-1.4,12.5,17.2,.55,.8); stack(m,.6,-2.2,12.6,17.0,.5,.7)
    # 角の張り出し塔
    c=(5.6,4.1); n=12
    with m.push(Tr(c[0],0,c[1])):
        m.lathe([(1.5,-1.5),(1.5,.5),(1.35,.7),(1.35,3.4),(1.5,3.7),(1.72,4.3),(1.72,4.6)],n)
        for y0,y1 in((4.6,8.0),(8.2,11.8)):
            for i in range(n):
                a=2*pi*(i+.5)/n; w=1.72*math.sin(pi/n); R=1.72*math.cos(pi/n)
                fr=-.6<((a-pi/4+pi)%(2*pi)-pi)<2.2 or True
                with m.push(Ry(a)): m.ext(rect(-w,y0,w,y1),[lan(0,y0+.9,y1-1.15,.24,3)] if i%2==0 and i in(0,2,4,10) else [],R-.25,R,back=False)
        for y in(4.6,8.1,11.8): m.lathe([(1.68,y-.2),(1.92,y-.02),(1.94,y+.1),(1.7,y+.22)],n)
        m.lathe([(1.4,4.5),(1.4,11.7)][::-1],n)
        if not LO:
            for i in range(n): 
                with m.push(Ry(2*pi*i/n)): m.box((0,11.5,1.82),(.13,.24,.17))
    tower_roof(m,c,1.8,12.0,17.9,n)
    m.warp(.05,.33); return m,dict(aod=2.4,far=2800)
def m_cityhouse_c(m):
    r=rng(12); zf=4.5; T=.62
    jt=lambda x0,x1,f: jag(x0,x1,f,r,.6,.45)
    # 正面は左右の脚だけ残る
    m.ext(A([(-5,-1.5),(-3.0,-1.5)]+jt(-5,-3.0,lambda x: 7.4-1.9*(x+5))),[],zf-T,zf,bev=.05,grid=1.6); m.ext(A([(3.6,-1.5),(5,-1.5)]+jt(3.6,5,lambda x: 1.6+1.3*(x-3.6))),(),zf-T,zf,bev=.05)
    if not LO: m.ext(A([(-3.05,2.4),(-2.6,3.4),(-1.9,4.1),(-1.75,4.6),(-2.4,4.75),(-3.05,4.6)]),(),zf-T+.05,zf+.05,bev=.04)   # 折れたアーチの起こり
    # 側壁
    with m.push(Ry(-pi/2)): m.ext(A([(-3.9,-1.5),(3.9,-1.5)]+jt(-3.9,3.9,lambda u: 12.6-.0*u if u<-.5 else 12.2-1.35*(u+.5))),[lan(-1.8,5.3,7.0,.55),lan(1.4,5.3,7.0,.55),lan(-1.8,8.9,10.4,.5),rect(-.4,1.6,.5,2.8)],5-T,5,bev=.04,splay=.08,sd=.16,grid=1.8); [plainwin(m,z,5.3,7,.55,5,back=True) for z in(-1.8,1.4)]; course(m,-3.9,3.9,4.35,5,.28,.18); [m.push(Tr(z,0,5)) and (butt(m,8.,.62,.85,2,.3),m.S.pop()) for z in(-3.4,-.2)]
    with m.push(Ry(pi/2)): m.ext(A([(-3.9,-1.5),(3.9,-1.5)]+jt(-3.9,3.9,lambda u: 3.1+1.15*(u+3.9))),[lan(1.8,5.3,6.5,.5),lan(-.6,1.6,2.6,.5)],5-T,5,bev=.04,splay=.08,sd=.16,grid=1.8); course(m,-1.5,3.9,4.35,5,.28,.18); [m.push(Tr(z,0,5)) and (butt(m,h,.62,.8,2,.3),m.S.pop()) for z,h in((3.4,7.),(0.6,4.2))]
    # 奥の壁と破風
    with m.push(Ry(pi)):
        m.ext(A([(-5,-1.5),(5,-1.5),(5,11.2)]+jt(-1.2,5,lambda x: 16.3-1.05*max(x-.2,0)-.9*max(-x,0))+jt(-5,-1.2,lambda x: 9.5+1.4*(x+5))),[lan(-2.6,5.3,7,.55),lan(0,5.3,7,.55),lan(2.6,5.3,7,.55),lan(-1.6,8.9,10.4,.5),lan(1.6,8.9,10.4,.5),circ(.3,13.4,.7)],zf-T,zf,bev=.05,splay=.08,sd=.16,grid=1.9)
        for x in(-2.6,0,2.6): plainwin(m,x,5.3,7,.55,zf,back=True)
        plainwin(m,1.6,8.9,10.4,.5,zf,back=True); course(m,-5,5,4.35,zf,.28,.18); course(m,-4,5,8.1,zf,.28,.18)
        for x in(-5+.35,4.65):
            with m.push(Tr(x,0,zf)): butt(m,8.5,.62,.9,2,.3)
    for z,h in((-zf,10.6),(zf,6.2)): quoin(m,-5,z,.2,h)
    quoin(m,5,-zf,.2,7)
    # 残った二階の床：奥半分。縁は折れた根太
    n=13 if not LO else 5
    for i in range(n): z=-3.85+i*(3.95/n)+.15; m.box((r.uniform(-.05,.05),4.17,z),(4.4,.035,3.95/n/2-.012),'wood',rz=r.uniform(-.004,.004),j=.008)
    for i in range(3): z=.15+i*.3; w=r.uniform(.5,1.6); m.box(((-1)**i*(4.4-w),4.17,z),(w,.035,.14),'wood',ry=r.uniform(-.05,.05),j=.02)
    for x in np.arange(-4,4.1,1.0): e=r.uniform(.2,1.5); m.beam((x,4.0,-3.9),(x+r.uniform(-.05,.05),4.0-(.2 if e>1 else 0),e),.16,.24,'wood',j=.02)
    # 崩れた三階の梁と小屋組み
    for x,e in((-3.6,2.2),(-1.6,-.6),(.6,-1.8),(2.6,-2.6)): m.beam((x,7.9,-3.9),(x,7.9-(.35 if e>0 else 0),e),.18,.26,'wood',j=.03)
    for z,q in((-3.4,1.),(-2.3,1.),(-1.2,.75),(0,.45)):
        a=A([-4.8,12.2,z]); b=A([.2,16.1,z]); m.beam(a,a+(b-a)*q,.14,.2,'wood',j=.02)
        if z<-2: a=A([4.8,11.4,z]); b=A([.4,16.,z]); m.beam(a,b,.14,.2,'wood',j=.02)
    slates(m,(-5.35,11.8,-zf-.2),(0,0,1),(5.4,4.35,0),2.9,5.2,edge=A([(0,0),(2.9,.1),(2.5,.9),(2.75,1.6),(1.9,2.4),(2.1,3.3),(1.2,4.2),(1.35,5.3),(0,5.6)]),battens=False)
    # 瓦礫と落ちた梁
    for i in range(6 if LO else 30): x=r.uniform(-2.8,4.2); z=3.4+r.normal(0,1.0); s=r.uniform(.16,.52)*(1.3 if abs(z-3.8)<.9 else .8); m.rubble((x,s*.3,z),s,11,seed=i,sq=(1,.7,.9))
    m.beam((3.2,.2,2.6),(4.3,3.9,-.4),.2,.26,'wood',j=.03)
    m.warp(.05,.35); return m,dict(aod=2.4,far=2600)
def m_stairs(m):
    r=rng(2); n=24; L_=9.0; H=4.0
    if LO: n=6
    for i in range(n):
        z=-4.5+L_*(i+.5)/n; y=H*(i+1)/n; 
        for k in range(1 if LO else 3):   # 段ごとに三枚の石。摩耗して中央が低い
            w=[(-2.5,-.9),(-.9,.8),(.8,2.5)][k] if not LO else (-2.5,2.5); e=r.uniform(-.15,.15) if not LO else 0; a,b=w[0]+(e if k else 0),w[1]; m.box(((a+b)/2,y-.32+r.uniform(-.018,.006),z+.05),((b-a)/2-.004,.32,L_/n/2+.05),ch=.022,j=.008)
    for s in(-1,1):
        with m.push(Ry(-pi/2)):   # 袖壁（段々の笠石、所々欠ける）
            p=[(-4.75,-2.5),(4.75,-2.5),(4.75,4.75)]; k=6
            for i in range(k)[::-1]: z0=-4.75+9.5*i/k; y=.95+3.9*i/k+(.0 if (i,s) not in((3,1),(4,1),(1,-1)) else -.45); p+=[(z0+9.5/k-.0,y),(z0,y+r.uniform(-.05,.05))]
            m.ext(A(p)[[0,1]+list(range(3,len(p)))],(),-(s*2.75)-.25,-(s*2.75)+.25,bev=.04,grid=1.6)
            for i in range(k):
                if (i,s) in((3,1),(4,1),(1,-1)) or LO: continue
                z0=-4.75+9.5*(i+.5)/k; m.box((z0,1.0+3.9*i/k,-(s*2.75)),(9.5/k/2+.03,.075,.33),ch=.03,j=.012)
        m.box((s*2.75,.75,-4.85),(.42,1.6,.42),ch=.05,j=.015); m.box((s*2.75,2.4,-4.85),(.5,.1,.5),ch=.04)
    m.rubble((2.75,2.7,-4.85),.36,30,seed=4,sq=(1,1,1))
    for i in range(7): s=r.uniform(.1,.25); z=r.uniform(-4,3); m.rubble((r.choice([-1,1])*r.uniform(1.9,2.35),(z+4.5)/9*4+.12,z),s,14,seed=i)
    return m,dict(aod=1.6,ground=-2.)
def m_bridge(m):
    r=rng(6); n=8 if LO else 18; R0=8.6; ys=-1.15
    def road(z): a=abs(z); return .9 if a<1.55 else .9*(1-(a-1.55)/8.45)
    # 側面：路面の形と下のアーチ
    t=np.linspace(0,pi,n+1); arc=[(-R0*math.cos(q),-9.0+ (8.35)*math.sin(q)**.86) for q in t]; top=[(z,road(z)-.12) for z in(10,7,4,1.55,0,-1.55,-4,-7,-10)]
    out=[(-10,-10),(-R0,-10)]+arc+[(R0,-10),(10,-10)]+top
    with m.push(Ry(-pi/2)):
        m.ext(A(out),(),-2.75,2.75,grid=2.2 if not LO else 0,zseg=3)
        for s in(-1,1):   # 迫石の環
            if LO: continue
            for i in range(n):
                a,b=arc[i],arc[i+1]; c=((a[0]+b[0])/2,(a[1]+b[1])/2); d=math.atan2(b[1]-a[1],b[0]-a[0]); L_=math.hypot(b[0]-a[0],b[1]-a[1])
                with m.push(Tr(c[0],c[1],s*2.72),Rz(d)): m.box((0,.30,0),(L_/2-.006,.36+(.06 if i%2 else 0),.13+(.05 if i%2 else 0)),j=.012,seed=i)
        if not LO:
            for s in(-1,1): m.tube([(z,road(z)-.28,s*2.8) for z in(-10,-7,-4,-1.55,1.55,4,7,10)],.11,4)
    # 橋脚の水切り
    for s in(-1,1):
        for e in(-1,1): m.hull([(s*3.9,y,e*9.4) for y in(-10,-3.6)]+[(s*2.7,y,e*9.4+d) for y in(-10,-3.2) for d in(-.75,.75)]+[(s*2.7,-2.2,e*9.4)])
    # 敷石
    k=26 if not LO else 5
    for i in range(k):
        z=-10+20*(i+.5)/k; q=(road(z+.05)-road(z-.05))/.1
        for j in range(3 if not LO else 1):
            x,w=((-1.6,.78),(0,.80),(1.6,.78))[j] if not LO else (0,2.4); m.box((x+r.uniform(-.03,.03),road(z)-.11+r.uniform(-.02,.0),z),(w,.11,10/k-.008),'cobble',rx=-math.atan(q),j=.012)
    # 高欄：小アーチの透かし。片側の中ほどが落ちている
    for s in(-1,1):
        for i in range(5):
            z0=-10+4*i; z1=z0+4
            if s>0 and i==3: 
                m.hull([(s*2.65+dx,road(z0)+dy,z0+dz) for dx in(-.2,.2) for dy,dz in((-.1,0),(.7,0),(.35,.8),(-.1,1.2))]); continue
            y0,y1=road(z0),road(z1); a=math.atan((y1-y0)/4)
            with m.push(Tr(s*2.65,(y0+y1)/2,(z0+z1)/2),Rx(-a),Ry(pi/2)): m.ext(rect(-2.02,-.15,2.02,.92),[lan(x,.12,.42,.24,3) for x in(-1.4,-.47,.47,1.4)] if not LO else [],-.15,.15,bev=.02); m.box((0,.99,0),(2.02,.09,.24),ch=.04,j=.01)
        for z in(-10,-2,6,10): y=road(z); m.box((s*2.65,y+.5,z*.985),(.3,.75,.3),ch=.04); pinn(m,(s*2.65,y+1.2,z*.985),.4,.75 if z!=-2 else .6,brk=.5 if (s,z)==(-1,6) else 0)
    m.warp(.03,.4); return m,dict(aod=2.2,ground=-10,far=1600)
def crenel(m,x0,x1,y,z0,z1,h,w,g,r,miss=(),mat=None):
    x=x0;i=0
    while x+w<=x1+.05:
        if i not in miss: k=r.uniform(.75,1) if r.random()<.35 else 1; m.box((x+w/2,y+h*k/2,(z0+z1)/2),(w/2,h*k/2,(z1-z0)/2),mat,ch=.035,j=.02,seed=i); m.box((x+w/2,y+h*k+.05,(z0+z1)/2),(w/2+.05,.07,(z1-z0)/2+.07),mat,j=.015) if k==1 and not LO else None
        x+=w+g; i+=1
def m_citywall(m):
    r=rng(8)
    with m.push(Ry(-pi/2)): m.ext(A([(-1.75,-3),(2.6,-3),(1.8,2.2),(1.72,10.6),(1.72,12.4),(-1.75,12.4),(-1.75,-3)][:-1]),(),-6,6,grid=0 if LO else 2.6,zseg=1 if LO else 5)
    m.ext(rect(-6,11.6,6,12.95),[rect(x-.09,11.75,x+.09,12.6) for x in(-3.1,3.1)] if not LO else [],1.2,2.05,bev=.03,grid=0 if LO else 2.4)   # 外へ張り出す胸壁
    crenel(m,-5.9,6,12.95,1.25,2.0,1.05,1.15,.86,r,miss=(3,))
    if not LO:
        for x in np.arange(-5.6,5.8,.8):
            with m.push(Tr(x,0,1.7),Ry(-pi/2)): m.ext(A([(-.1,10.7),(.06,10.75),(.2,11.05),(.36,11.6),(-.1,11.6)]),(),-.14,.14)
        for x in(-4,0,4): m.ext(A([(x-.32,5.2),(x+.32,5.2),(x+.32,7.9),(x-.32,7.9)]),[rect(x-.06,5.5,x+.06,7.6)],1.70,1.86,bev=.04); m.box((x,6.55,1.755),(.07,1.05,.01),'iron')
        for i in range(12): z=1 if i%3 else -1; m.box((r.uniform(-5.4,5.4),r.uniform(1,10),1.72 if z>0 else -1.72),(r.uniform(.3,.5),.17,.07),ch=.03,j=.02)   # 出っ張った石
    course(m,-6,6,2.35,1.78,.34,.2,seg=4); course(m,-6,6,9.6,1.72,.24,.14,seg=4)
    m.box((0,12.45,-1.66),(6,.10,.10),'stone',ch=.0 if LO else .025)
    with m.push(Ry(pi)): course(m,-6,6,12.2,1.72,.3,.2,seg=4); [m.push(Tr(x,0,1.7)) and (butt(m,9.5,.9,.95,2,.4,base=-3),m.S.pop()) for x in(-4,4)]
    if not LO:
        for i in range(10):
            for k in range(2): m.box((-5.4+1.2*i,12.38+r.uniform(-.015,.01),-.95+1.35*k),(.59,.05,.66),'cobble',ch=.015,j=.01)
    return m,dict(aod=2.2,far=420)
def m_citywall_ruin(m):
    r=rng(18)
    def h(x): a=abs(x+.15); return 12.4 if a>4.1 else 3.1+(a/4.1)**1.7*8.2+.5*math.sin(x*3)
    top=[(6,12.4),(4.15,12.4)]+jag(-4.1,4.1,h,r,.62,.40)+[(-4.15,12.4),(-6,12.4)]
    m.ext(A([(-6,-3),(6,-3)]+top),(),-1.75,1.72,bev=.05,grid=0 if LO else 1.9,zseg=1 if LO else 3)
    with m.push(Ry(-pi/2)):   # 裾の広がり
        m.ext(A([(1.6,-3),(2.6,-3),(1.8,2.2),(1.6,2.4)]),(),-6,6,grid=0 if LO else 2.6,zseg=1 if LO else 5)
    course(m,-6,6,2.35,1.78,.34,.2,seg=4)
    for s in(-1,1):
        x0,x1=(-6,-4.4) if s<0 else (4.4,6); m.ext(rect(x0,11.6,x1,12.95),(),1.2,2.05,bev=.03); course(m,x0,x1,9.6,1.72,.24,.14); m.box((s*5.25,13.5,1.62),(.55,.55,.37),ch=.035,j=.03); m.box((s*5.25,14.1,1.62),(.6,.07,.44),j=.015)
        m.box((s*5.2,12.45,-1.66),(.8,.10,.10),'stone',ch=.025)
        for x in(4.9,5.6):
            with m.push(Tr(s*x,0,1.7),Ry(-pi/2)): m.ext(A([(-.1,10.7),(.06,10.75),(.2,11.05),(.36,11.6),(-.1,11.6)]),(),-.14,.14,'stone')
    if LO: return m,dict(aod=2.2,far=1500)
    # 割れ口に残る芯の石と、内外へ流れた瓦礫
    for i in range(30):
        x=r.uniform(-4,4); y=h(x); m.rubble((x,y+r.uniform(-.15,.12),r.uniform(-1.5,1.5)),r.uniform(.18,.42),12,seed=i)
    for s in(-1,1):
        with m.push(Tr(.2,-.5,s*2.6)): m.scan('stump_b' if s>0 else 'stump_a',(8.4,2.4,5.6),near='m',mat='rock')
        for i in range(30):
            x=r.normal(0,1.9); d=abs(r.normal(0,1.15)); z=s*(1.9+d); m.rubble((x,max(.05,1.5-.42*d-.09*x*x)+r.uniform(-.1,.12),z),r.uniform(.18,.62),12,seed=i+90)
        for i in range(7): x=r.uniform(-3.2,3.2); z=s*r.uniform(2.4,4.4); m.box((x,.3+r.uniform(0,.35),z),(r.uniform(.3,.55),r.uniform(.15,.22),r.uniform(.2,.34)),ch=.03,j=.03,rx=r.uniform(-.4,.4),rz=r.uniform(-.4,.4),ry=r.uniform(0,3),seed=i)
    m.warp(.03,.3); return m,dict(aod=2.2,far=1500)
def drumtower(m,x,z,R,H,r,n=16,top=1):
    with m.push(Tr(x,0,z)):
        m.lathe([(R+.75,-3),(R+.35,1.4),(R+.02,3.2),(R,H-3.2),(R+.55,H-2.2)],n,wob=.006,seed=int(x)+9)
        m.lathe([(R+.55,H-2.2),(R+.62,H-2.0),(R+.62,H-1.0),(R+.05,H-1.0),(R+.05,H-1.9),(0,H-1.9)],n)
        for y in(3.2,8.4,H-3.3): m.lathe([(R-.05,y-.18),(R+.17,y-.02),(R+.18,y+.1),(R-.05,y+.22)],n)
        for i in range(n):
            a=2*pi*(i+.5)/n
            with m.push(Ry(a)):
                if i%2==0 and not(i in(4,)): m.box((0,H-.45,R+.33),((R+.6)*math.sin(pi/n)*1.02,.62*r.uniform(.8,1),.3),ch=.03,j=.02,seed=i)
                if not LO:
                    m.box((0,H-2.75,R+.24),(.15,.36,.3),rx=-.35)
                    if i in(1,2,14,15): 
                        for y in(5.4,10.6,14.2): m.ext(rect(-.28,y-.95,.28,y+.95),[rect(-.07,y-.75,.07,y+.75)],R-.05,R+.14,bev=.03); m.box((0,y,R+.0),(.08,.76,.03),'iron')
def m_citygate(m):
    r=rng(3); H=17.2
    # 中央の門体
    w=2.32
    for z0,z1,b in((2.5,3.25,.06),(-3.2,2.5,0)): m.ext(A(bot(-3.8,3.8,-3,[(0,4.0,w if b else w+.22,2.1)])+[(3.8,13.6),(-3.8,13.6)]),[lan(x,9.3,11.0,.55) for x in(-1.5,1.5)] if b else [],z0,z1,bev=b,splay=.1,sd=.2,grid=2.4)
    portal(m,0,4.0,w,.42,3.2,3.46,k=2.1,sz=.5); portal(m,0,4.0,w+.42,.34,3.2,3.62,k=2.,sz=.62)
    for x in(-1.5,1.5): plainwin(m,x,9.3,11.0,.55,3.25)
    with m.push(Tr(0,0,3.25)):   # 門の上の龕と割れた紋
        m.ext(A([(-.75,8.6),(.75,8.6),(.75,11.2),(0,12.7),(-.75,11.2)]),[lan(0,8.85,10.6,.45)],-.02,.3,bev=.05) if not LO else None
        if not LO: m.lathe([(.33,8.85),(.36,9.2),(.24,10.0),(.27,10.45),(.12,10.62),(.17,10.85),(.05,11.05)],8,wob=.05)
    course(m,-3.6,3.6,8.2,3.25,.34,.24); m.ext(rect(-3.0,13.0,3.0,14.6),[],3.1,3.95,bev=.04); crenel(m,-2.75,2.9,14.6,3.15,3.9,1.1,1.05,.7,r,miss=(2,)); m.ext(rect(-3.4,13.0,3.4,14.4),(),-3.2,-2.7,bev=.03); m.box((0,13.4,0),(3.4,.2,3.0),'cobble')
    if not LO:
        for x in np.arange(-2.6,2.7,.75):
            with m.push(Tr(x,0,3.2),Ry(-pi/2)): m.ext(A([(-.1,12.0),(.1,12.05),(.45,12.5),(.7,13.02),(-.1,13.02)]),(),-.16,.16)
        for x in np.arange(-2.1,2.2,.42): m.beam((x,4.55,2.0),(x,8.0,2.0),.075,.075,'iron'); m.add([(x-.05,4.56,1.95),(x+.05,4.56,1.95),(x+.05,4.56,2.05),(x-.05,4.56,2.05),(x,4.25,2.0)],[(0,4,1),(1,4,2),(2,4,3),(3,4,0)],'iron')
        for y in(4.8,5.5,6.2,6.9): m.beam((-2.3,y,2.03),(2.3,y,2.03),.05,.09,'iron')
        for z in(-1.8,.4): m.ext(A(bot(-w-.5,w+.5,3.6,[(0,4.0,w-.02,2.1)])+[(w+.5,7.6),(-w-.5,7.6)]),(),z-.22,z+.22,bev=.05)   # 通路の肋
    # 双塔。右の塔は頭が崩れる
    drumtower(m,-5.4,1,3.0,20.2,r)
    N=16; top=[13.5+3.4*math.cos(2*pi*j/N-3.9)+r.uniform(-.7,.7) for j in range(N)]
    with m.push(Tr(5.4,0,1)):
        R=3.0; m.lathe([(R+.75,-3),(R+.35,1.4),(R+.02,3.2),(R,8.4)],N,wob=.006); V=[];F=[]
        for j in range(N):
            a=2*pi*j/N
            for y,q in((8.4,R),(max(9,top[j]*.8),R),(top[j],R),(top[j]-.1,R-.75),(9.2,R-.8)): V.append((math.sin(a)*q,y,math.cos(a)*q))
        for j in range(N):
            for k in range(4): p,s=j*5+k,((j+1)%N)*5+k; F+=[(p,s,s+1),(p,s+1,p+1)]
        V.append((0,9.2,0)); F+=[(j*5+4,((j+1)%N)*5+4,len(V)-1) for j in range(N)]; m.add(V,F)
        for y in(3.2,8.4): m.lathe([(R-.05,y-.18),(R+.17,y-.02),(R+.18,y+.1),(R-.05,y+.22)],N)
        if not LO:
            for j in range(N):
                a=2*pi*(j+.5)/N
                with m.push(Ry(a),Tr(0,(top[j]+top[(j+1)%N])/2,R-.36)): m.box((0,.0,0),(.42,.3,.36),j=.08,ch=.05,seed=j) if j%2 else None
                if j in(1,2,14,15):
                    with m.push(Ry(a)): m.ext(rect(-.28,4.45,.28,6.35),[rect(-.07,4.65,.07,6.15)],R-.05,R+.14,bev=.03); m.box((0,5.4,R),(.08,.76,.03),'iron')
    # 裏側の控え
    for s in(-1,1):
        m.ext(rect(s*3.4 if s>0 else -6.85,-3,6.85 if s>0 else -3.4,12.4 if s<0 else 11.2),(),-3.3,0,bev=.05,grid=2.6)
        with m.push(Tr(s*5.6,0,-3.3),Ry(pi)): butt(m,10,1.0,1.0,3,.4,base=-3)
    for i in range(0 if LO else 16): a=r.uniform(-1,1.8); R=r.uniform(3.7,5.0); s=r.uniform(.2,.6); m.rubble((5.4+math.sin(a)*R,s*.25,1+math.cos(a)*R),s,12,seed=i)
    m.warp(.05,.3); return m,dict(aod=3,far=3000)
def m_butt_tower(m):
    r=rng(13); h=3.4
    def f(m,i,w,d):
        H=[lan(0,3.5,6.5,.75),lan(-1.2,11.2,14.6,.72),lan(1.2,11.2,14.6,.72),lan(-1.2,17.6,21.6,.78),lan(1.2,17.6,21.6,.78)]
        tp=jag(-w,w,(lambda x: 25.2) if i in(0,3) else (lambda x: 25.0-(x+3.4)*.75) if i==1 else (lambda x: 20.5+(x+3.4)*.7),r,.7,.5)
        if i in(1,2): H=[q for q in H if q[:,1].max()<(19 if i==2 else 21.5)] if i==2 else H[:4]
        m.ext(A([(-w,-3),(w,-3)]+tp),H,d-.75,d,bev=.05,splay=.14,sd=.25,grid=2.4)
        for x in(-1.2,1.2): plainwin(m,x,11.2,14.6,.72,d,.75)
        plainwin(m,0,3.5,6.5,.75,d,.75)
        for x in((-1.2,1.2) if i in(0,3) else (-1.2,) if i==1 else ()): tracery(m,x,17.6,21.6,.78,d-.35,.14); hood(m,x,17.6,21.6,.84,d-.02,.2,.18)
        for y in(2.4,9.8,16.4): course(m,-w,w,y,d,.4,.26,seg=3.5)
        if not LO:
            for x in np.arange(-2.6,2.7,.65): m.box((x,9.45,d+.12),(.13,.18,.15))
    wall4(m,h,h,f)
    for i in range(4):
        with m.push(Ry(i*pi/2)):
            for s in(-1,1):
                hh=23.5 if i in(0,3) or s*(1 if i==1 else -1)<0 else 17.5
                with m.push(Tr(s*2.85,0,h)): butt(m,hh,1.0,1.55,4,.35,base=-3)
    for sx,sz,k in((-1,1,0),(-1,-1,.35),(1,1,.5)): pinn(m,(sx*3.1,24.6 if k<.5 else 23.6,sz*3.1),1.15,4.6 if k==0 else 3.6,brk=k)
    m.box((0,9.9,0),(2.7,.2,2.7)); m.box((0,16.5,0),(2.7,.2,2.7))
    for i in range(0 if LO else 9): a=r.uniform(.2,1.6); s=r.uniform(.25,.6); m.rubble((math.sin(a)*5.2,s*.25,-math.cos(a)*5.0),s,12,seed=i)
    m.warp(.06,.28); return m,dict(aod=3,far=2400)
def m_belfry(m):
    global ARC; r=rng(77)
    # 一段目：四方の大アーチ
    def s1(m,i,w,d):
        global ARC; ARC=4; W=5.05; m.ext(A(bot(-13.1,13.1,-4,[(0,8.6,W,1.9)])+[(13.1,34),(-13.1,34)]),[lan(x,24.5,28.6,1.05) for x in(-6.9,-3.5,3.5,6.9)]+[lan(0,25,29.0,1.25)],d-2.6,d,splay=.3,sd=.7,grid=8)
        ARC=6
        portal(m,0,8.6,W,.9,d-.1,d+.8,k=1.9,sz=1.0,base=-2,bev=.05); portal(m,0,8.6,W+.9,.9,d-.1,d+1.45,k=1.9,sz=1.25,base=-2,bev=.05)
        ARC=4
        # 急な破風
        a=apex(8.6,W+1.5,1.9); m.ext(A([(-7.3,13.6),(-6.6,13.0),(0,a+7.2),(6.6,13.0),(7.3,13.6),(0,a+8.9)]),(),d-.1,d+1.35,back=False)
        if not LO:
            m.ext(circ(0,a+3.3,1.7,12),[circ(.85*math.cos(t),a+3.3+.85*math.sin(t),.55,6) for t in np.arange(4)*pi/2],d-.05,d+.55,back=False)
            for k in range(1,6):
                for s in(-1,1): t=k/6; m.box((s*7.0*(1-t),13.7+(a+8.9-13.6)*t+.2,d+.75),(.24,.3,.24),rz=s*.8,j=.05)   # 拳花
            for x in(-6.9,-3.5,3.5,6.9): tracery(m,x,24.5,28.6,1.05,d-1.0,.24); hood(m,x,24.5,28.6,1.2,d-.05,.3,.3)
            tracery(m,0,25,29,1.25,d-1.0,.26); hood(m,0,25,29,1.4,d-.05,.3,.3)
        pinn(m,(0,a+8.6,d+.7),1.0,3.2)
        course(m,-13,13,22.8,d,.7,.55,seg=9); course(m,-13,13,33.6,d,1.0,.85,seg=9)
    wall4(m,13.1,13.1,s1)
    # 二段目：細長い盲窓と潮の環
    def s2(m,i,w,d):
        m.ext(rect(-11.2,33,11.2,67),[lan(x,37.5,(44 if abs(x)<3 else 56),1.15) for x in(-7.2,7.2)]+[lan(x,37.5,43,1.0) for x in(-2.6,2.6)],d-1.8,d,splay=.3,sd=.6,grid=8.5)
        if not LO:
            for x in(-7.2,7.2): tracery(m,x,37.5,56,1.15,d-.9,.26); hood(m,x,37.5,56,1.3,d-.05,.3,.3); m.box((x,46.5,d-.9),(1.15,.2,.16))
            for x in(-2.6,2.6): tracery(m,x,37.5,43,1.0,d-.9,.24); hood(m,x,37.5,43,1.15,d-.05,.3,.3)
            for x in np.arange(-9.9,10,1.42): m.box((x,62.3,d+.14),(.16,1.9,.2))
            m.box((0,64.6,d+.2),(10.3,.5,.32))
        c=(0,53.2); n=20 if not LO else 12   # 潮の環：外輪に月の満ち欠け、針は止まっている
        m.ext(A([(4.7*math.cos(2*pi*k/n),53.2+4.7*math.sin(2*pi*k/n)) for k in range(n)]),[A([(3.75*math.cos(2*pi*k/n),53.2+3.75*math.sin(2*pi*k/n)) for k in range(n)])],d-.1,d+.75,back=False)
        if not LO:
            for k in range(12):
                a=k*pi/6; s=.42+.18*abs(math.cos(a)); m.box((4.22*math.cos(a),53.2+4.22*math.sin(a),d+.8),(s*.5,.17,.12),'iron',rz=a)
                m.beam((1.0*math.cos(a),53.2+1.0*math.sin(a),d+.15),(3.8*math.cos(a),53.2+3.8*math.sin(a),d+.15),.2,.3)
            q=[1.9,2.3,.7,1.1][i]; m.beam((-.9*math.cos(q),53.2-.9*math.sin(q),d+.7),(3.7*math.cos(q),53.2+3.7*math.sin(q),d+.7),.5,.12,'iron'); m.ext(circ(0,53.2,.95,10),(),d,d+.8,back=False)
        course(m,-11.2,11.2,58.6,d,.6,.4,seg=8); course(m,-11.2,11.2,66.6,d,1.0,.85,seg=8)
    wall4(m,11.2,11.2,s2)
    # 三段目：吹き抜けの鐘室
    def s3(m,i,w,d):
        m.ext(rect(-9.7,66,9.7,99),[lan(x,70.5,88.5,2.35,4,2.2) for x in(-4.35,4.35)],d-1.9,d,splay=.35,sd=.7,grid=8)
        if not LO:
            for x in(-4.35,4.35):
                hood(m,x,70.5,88.5,2.55,d-.05,.5,.5); m.beam((x,70.5,d-1.),(x,90.5,d-1.),.42,.5); m.ext(A(lan(x,80,88.5,2.4,4,2.2)),[lan(x-1.12,80.4,87.0,.92,3),lan(x+1.12,80.4,87.0,.92,3),circ(x,90.1,.62,8)],d-1.2,d-.8)
                for y in(73,75.2,77.4): m.box((x,y,d-1.0),(2.3,.14,.75),'plank',rx=.7) if not(i==0 and y>75) else None
                m.ext(A([(x-3.1,90.2),(x-2.6,89.8),(x,96.8),(x+2.6,89.8),(x+3.1,90.2),(x,98.6)]),(),d-.05,d+.6,back=False)
        course(m,-9.7,9.7,70,d,.7,.45,seg=7); course(m,-9.7,9.7,98.8,d,1.1,.95,seg=7)
        m.ext(rect(-10.3,99,10.3,102),[lan(x,99.7,100.8,.85,2) for x in np.linspace(-7.8,7.8,7)] if not LO else [],d+.15,d+.75); m.box((0,102.15,d+.45),(10.4,.2,.5))
    wall4(m,9.7,9.7,s3)
    m.box((0,99,0),(9.4,.5,9.4)); m.box((0,69,0),(9.2,.4,9.2),'plank'); m.box((0,33.5,0),(12.,.5,12.))
    if not LO:   # 一階の天井を支える肋
        for i in range(4):
            with m.push(Ry(i*pi/2+pi/4)): m.tube(bez([(0,17.5,14.4),(0,25,11.6),(0,30.5,6.4),(0,33,0)],6),.62,6,flat=.7)
        for i in range(4):
            with m.push(Ry(i*pi/2)): m.tube(bez([(-10.4,18,10.4),(-7,27,10.4),(0,32.4,10.4),(7,27,10.4),(10.4,18,10.4)],9),.45,5)
    # 大鐘
    m.beam((-8,92.5,0),(8,92.5,0),1.1,1.3,'plank'); m.lathe([(4.1,77.2),(4.25,77.6),(3.3,79.6),(2.55,83),(2.35,86.5),(1.6,88.4),(.6,89.2),(.5,92)],18 if not LO else 8,'iron'); m.lathe([(4.1,77.2),(3.6,77.3),(2.2,83),(1.9,86.5)][::-1],12,'iron') if not LO else None
    # 隅の控え壁：下から鐘室まで三段に退く
    for i in range(4):
        with m.push(Ry(i*pi/2)):
            for s in(-1,1):
                for h0,y0,y1,w,d,x in((13.1,-4,37,2.6,3.6,11.4),(11.2,31,70,2.1,3.3,10.0),(9.7,64,101,1.7,3.0,8.7)):
                    with m.push(Tr(s*x,0,h0)):
                        p=[(-.4,y0),(d,y0)]; H=y1-y0; D_=d
                        for k in range(3): y=y0+H*(.42+.25*k); nd=D_*(1-.27*(k+1)); p+=[(D_*(1-.27*k),y-1.6),(nd,y)]
                        p+=[(D_*.19,y1),(-.4,y1)]
                        with m.push(Ry(-pi/2)): m.ext(A(p),(),-w/2,w/2)
    for sx in(-1,1):
        for sz in(-1,1):
            brk=(sx,sz)==(1,1)
            pinn(m,(sx*13.9,33.5,sz*13.9),2.3,10.5,brk=.35 if (sx,sz)==(-1,1) else 0); m.box((sx*13.6,14,sz*13.6),(1.5,20,1.5),j=.05) if not LO else None
            pinn(m,(sx*11.9,66,sz*11.9),2.0,9.5,brk=.4 if (sx,sz)==(1,-1) else 0); m.box((sx*11.6,50,sz*11.6),(1.2,17,1.2),j=.05) if not LO else None
            pinn(m,(sx*10.3,99,sz*10.3),2.7,17 if not brk else 9.5,brk=.45 if brk else 0)
            # 冠の飛び梁
            t=np.linspace(0,1,4 if LO else 9); e=1. if not brk else .36; pr=[]
            f=lambda t: (9.7*(1-t)**1.0+2.0*t, 104.5+17.5*math.sin(t*pi/2)**.8)
            up=[f(q*e) for q in t]; lo=[(a-.35,b-1.5-1.3*q*(1-q)*2) for (a,b),q in zip(up,t)]
            with m.push(Ry(math.atan2(sx,sz)),Ry(-pi/2)):
                k=math.sqrt(2); m.ext(A([(a*k*.98,b) for a,b in lo]+[(a*k*.98,b) for a,b in up[::-1]]),(),-.55,.55)
                if not LO:
                    for q in t[1:-1:2]: a,b=f(q*e); m.box((a*k*.98,b+.4,0),(.28,.5,.28),rz=.5,j=.05)
    for i in range(4):   # 面の中央からも細い梁。+x と +z は落ちた
        if i in(1,): continue
        with m.push(Ry(i*pi/2),Ry(-pi/2)):
            t=np.linspace(0,.4 if i==0 else 1,4 if LO else 8); up=[(9.9*(1-q)+1.8*q,102.2+19*math.sin(q*pi/2)**.85) for q in t]; m.ext(A([(a-.25,b-1.1) for a,b in up]+[tuple(p) for p in up[::-1]]),(),-.38,.38)
    # 灯室と、わずかに傾いた尖塔
    with m.push(Tr(0,119.5,0),Rz(-.035),Rx(.022)):
        n=8; m.lathe([(2.5,0),(3.0,.5),(3.0,1.3),(2.6,1.7)],n)
        for i in range(n):
            a=2*pi*(i+.5)/n; w=2.55*math.tan(pi/n)
            with m.push(Ry(a)): m.ext(rect(-w,1.5,w,9.2),[lan(0,2.3,6.6,w*.68,3)],2.1,2.6); m.ext(A([(-w,8.8),(w,8.8),(0,11.6)]),(),2.35,2.75,back=False) if not LO else None
            with m.push(Ry(2*pi*i/n)): pinn(m,(0,8.6,2.75),.55,3.4,brk=.4 if i==2 else 0) if not LO else None
        m.lathe([(2.85,9.1),(2.9,9.6),(2.2,10.4),(1.35,17.5),(.55,25.),(.18,28.6)],n); m.lathe([(.2,28.2),(.5,28.7),(.15,29.1)],6,'iron')
        if not LO:
            for i in range(n):
                with m.push(Ry(2*pi*i/n)):
                    for k in range(6): y=11.5+k*2.7; R=np.interp(y,(10.4,17.5,25,28.6),(2.2,1.35,.55,.18)); m.box((0,y,R+.08),(.09,.2,.2),rx=-.5)
        m.tube([(0,28.6,0),(.05,30.9,0)],[.11,.03],4,'iron'); m.tube([(-.75,30.0,0),(.8,30.0,0)],.06,4,'iron')
    m.warp(.12,.12); return m,dict(aod=7,far=6000,max=30000,rays=32)
def m_fountain(m):
    r=rng(4); n=8
    m.lathe([(3.35,-.8),(3.35,.12),(3.12,.2)],n,a0=pi/8,a1=pi/8+2*pi)
    for i in range(n):
        a=2*pi*i/n; w=3.05*math.tan(pi/8)
        with m.push(Ry(a)):
            if i==1: m.ext(A([(-w,-.3),(w,-.3),(w,.78),(w*.45,.72),(w*.2,.38),(-w*.25,.30),(-w*.5,.62),(-w,.80)]),(),2.68,3.02,bev=.03); continue
            m.ext(rect(-w,-.3,w,.72),[],2.68,3.0,bev=.02); m.ext(rect(-w*.78,.22,w*.78,.6),[lan(x*w*.52,.27,.4,w*.2,2) for x in(-1,0,1)],2.98,3.05); m.box((0,.79,2.87),(w+.06,.075,.27),ch=.03,j=.01)
    m.lathe([(0,.06),(2.75,.05)][::-1],n,'blacksand',a0=pi/8,a1=pi/8+2*pi)
    m.lathe([(1.0,0),(1.0,.35),(.75,.5),(.55,.62),(.5,1.5),(.62,1.62),(.5,1.75),(.62,1.95),(1.25,2.15),(1.42,2.35),(1.42,2.45),(1.25,2.4),(.4,2.2)],22,'stone',wob=.006); m.lathe([(.42,2.1),(.36,2.9),(.45,3.0),(.36,3.1),(.42,3.2),(.75,3.32),(.8,3.42),(.68,3.4),(.2,3.3)],18,'stone',wob=.01)
    for i in range(4):   # 口を開けた魚の樋
        with m.push(Ry(i*pi/2+pi/4)): m.tube(bez([(0,1.5,.45),(0,1.72,.72),(0,1.62,1.0),(0,1.45,1.12)],6),[.1,.15,.17,.13,.12,.10],12,'stone',flat=.85); m.box((0,1.85,.68),(.02,.12,.14)); [m.box((s*.13,1.62,.72),(.09,.02,.07),rz=s*.5) for s in(-1,1)]
    m.lathe([(.26,3.3),(.2,3.7),(.24,3.75),(.14,3.95)],14,'stone',wob=.05); m.rubble((.03,4.02,0),.2,24,seed=2,sq=(1,1.2,1))
    for i in range(12): a=pi/4+r.uniform(-.5,.5); R=r.uniform(1.9,3.9); s=r.uniform(.1,.26); m.rubble((math.sin(a)*R,s*.3+(.05 if R<2.7 else 0),math.cos(a)*R),s,14,seed=i)
    return m,dict(aod=1.2)
def shingles(m,o,ex,ey,edge,holes,r,ex_=.36,w0=.40):
    """野地板を一枚ずつ張り、その上に石の瓦を一枚ずつ葺いた屋根。割れた縁では板と瓦が別々に折れ残る"""
    f=frame(o,ex,ey); C_=[A(edge)]+list(holes); H=edge[:,1].max(); X=edge[:,0].max()
    ins=lambda p: bool(inside(A([p]),C_)[0])
    with m.push(f):
        y=.02
        while y<H-.05:   # 野地板。長手は棟と平行
            h=r.uniform(.17,.24); xs=np.arange(-.05,X+.7,.12); on=[ins((x,y+h/2)) for x in xs]; a=None
            for k,x in enumerate(list(xs)+[99]):
                o_=k<len(on) and on[k]
                if o_ and a is None: a=x-r.uniform(.0,.28)
                if not o_ and a is not None: b=xs[k-1]+r.uniform(.02,.42); m.box(((a+b)/2,y+h/2,.0),((b-a)/2,h/2-.006,.012),'wood',j=.006,rx=r.uniform(-.015,.015)); a=None
            y+=h
        n=int(H/ex_)+1
        for i in range(n):   # 瓦。上の段が下の段に重なる
            y=i*ex_-.05; x=-.10-(.5*w0 if i%2 else 0)
            while x<X+.1:
                w=w0*r.uniform(.8,1.15); c=(x+w/2,y+.22); d=edist(A([c]),C_)[0] if ins(c) else -1
                if d>0 and r.random()<(.42+d*1.5 if d<.38 else .985):
                    L_=ex_+.17; t=.013; lo=r.uniform(-.018,.018); k=.012 if d<.5 else 0; z0=.052+r.uniform(0,.006); a=r.uniform(-.02,.02) if d>.3 else r.uniform(-.16,.16)
                    V=A([(x+.004,y+lo,z0),(x+w-.004,y+lo+r.uniform(-.012,.012),z0),(x+w-.004,y+L_,.020),(x+.004,y+L_,.020),(x+.004,y+lo,z0-t),(x+w-.004,y+lo,z0-t),(x+w-.004,y+L_,.020-t),(x+.004,y+L_,.020-t)]); q=V[:,:2]-[x+w/2,y+L_]; V[:,:2]=[x+w/2,y+L_]+np.stack([q[:,0]*math.cos(a)-q[:,1]*math.sin(a),q[:,0]*math.sin(a)+q[:,1]*math.cos(a)],1)
                    F=[(0,1,2),(0,2,3),(4,5,1),(4,1,0),(5,6,2),(5,2,1),(7,4,0),(7,0,3)]+([(4,6,5),(4,7,6)] if d<.5 or i==0 else []); m.add(V,F,'slate_one')
                x+=w
def m_roof_ruin(m):
    r=rng(19)
    # 小屋組み：合掌三組、一組は折れる
    def truss(z,k):
        with m.push(Tr(0,0,z),Rz([.0,.03,-.05][k]),Rx([.05,-.04,.1][k])):
            for s in(-1,1):
                a=A([s*4.5,-.2,0]); b=A([0,5.95,0]); t=1 if not(k==2 and s>0) else .55; m.beam(a,a+(b-a)*t,.22,.3,'wood',j=.03)
            m.beam((-3.2,2.55,0) if k!=2 else (-3.0,2.6,0),(3.2,2.5,0) if k!=2 else (1.2,2.0,.3),.2,.26,'wood',j=.03)
            if k!=2: m.beam((0,2.5,0),(0,5.8,0),.2,.2,'wood',j=.02); [m.beam((s*.1,3.0,0),(s*1.75,3.75,0),.13,.15,'wood') for s in(-1,1)]
    for k,z in enumerate((-3.3,0,3.2)): truss(z,k)
    for s in(-1,1):
        for h,(z0,z1) in zip((.8,2.5,4.2),((-4.1,3.9),(-4.2,1.5 if s>0 else 4.0),(-4.0,3.4))): x=s*(4.5*(1-(h+.2)/6.15)+.08); m.beam((x,h+.12,z0),(x,h+.02,z1),.14,.16,'wood',j=.02)
    m.beam((0,6.0,-4.2),(.08,5.78,3.7),.2,.24,'wood',j=.03)
    q=rng(2); e1=A([(0,-.05),(8.1,0),(8.2,1.8),(7.6,2.6),(7.9,3.8),(6.9,4.6),(7.1,5.8),(5.9,6.6),(5.7,7.45),(0,7.5)]); e2=A([(.2,-.05),(3.0,.1),(3.4,1.1),(2.8,1.9),(3.5,2.9),(2.6,3.7),(2.9,4.6),(2.0,5.3),(2.1,6.4),(1.2,7.5),(0,7.5)])
    shingles(m,(-4.75,-.2,-4.15),(0,0,1),(4.72,6.2,0),e1,[blob(3.1,4.1,.85,q),blob(5.3,2.0,.5,q)],r)
    with m.push(Sc(-1,1,1)): shingles(m,(-4.75,-.2,-4.15),(0,0,1),(4.72,6.2,0),e2,[],r)
    for i in range(30): s=r.uniform(.12,.2); m.box((r.uniform(.6,4.6),.03+r.uniform(0,.05),r.uniform(-2,4.2)),(s,.011,s*1.4),'slate_one',ry=r.uniform(0,3),rx=r.uniform(-.2,.2),rz=r.uniform(-.2,.2),j=.02)
    for i in range(6): x,z,a=r.uniform(1.,4.4),r.uniform(-1.5,4.),r.uniform(0,3); m.box((x,.05+.02*i,z),(r.uniform(.4,1.1),.012,.10),'wood',ry=a,rz=r.uniform(-.06,.06),j=.01)
    m.warp(.07,.4); return m,dict(aod=1.8,far=800)
# 黒砂の炉浜
def m_crucible(m):
    r=rng(3)
    with m.push(Tr(0,2.35,0),Rx(.42)):
        m.lathe([(.55,-1.75),(.95,-1.62),(1.22,-1.1),(1.38,0),(1.45,1.05),(1.56,1.12),(1.58,1.32),(1.36,1.34),(1.28,1.05),(1.15,-.2),(.9,-1.1),(0,-1.25)],32,wob=.008)
        for y in(-1.0,.05): R=np.interp(y,(-1.1,0),(1.22,1.38)); m.lathe([(R-.02,y-.13),(R+.07,y-.11),(R+.08,y+.11),(R,y+.13)],32); [m.box((math.sin(a)*(R+.09),y,math.cos(a)*(R+.09)),(.035,.035,.03),ry=a) for a in np.arange(16)*pi/8]
        m.add([(-.42,1.05,1.42),(.42,1.05,1.42),(.2,1.22,1.98),(-.2,1.22,1.98),(-.42,1.36,1.5),(.42,1.36,1.5),(.26,1.34,2.02),(-.26,1.34,2.02),(0,.82,1.42),(0,1.12,1.96)],[(0,8,9),(0,9,3),(8,1,2),(8,2,9),(0,3,7),(0,7,4),(1,6,2),(1,5,6),(3,9,7),(9,2,6),(9,6,7),(4,7,9),(4,9,8),(5,9,6),(5,8,9)])
        m.lathe([(0,.62),(.5,.66),(.9,.58),(1.26,.6)][::-1],18,'basalt',wob=.06)   # 固まった湯
        for s in(-1,1):
            with m.push(Rz(-s*pi/2)): m.lathe([(.2,1.3),(.2,2.05),(.27,2.08),(.27,2.2),(0,2.2)],12)
    for s in(-1,1):   # 支え台
        for z in(-.95,.95): m.beam((s*1.9,-.3,z),(s*1.88,2.25,z*.16),.22,.2,j=.01,ch=.025)
        m.beam((s*1.9,.55,-.8),(s*1.9,.55,.8),.14,.14,ch=.02); m.box((s*1.88,2.28,0),(.2,.22,.32),ch=.04); m.box((s*1.9,.06,0),(.26,.09,1.35),ch=.03)
        for z in(-.75,.75): m.box((s*1.9,.17,z),(.05,.04,.05),ry=.5)
    m.beam((-1.9,.12,-1.15),(1.9,.12,-1.15),.16,.18,ch=.02)
    for i in range(8): a=r.uniform(0,6.28); R=r.uniform(.6,1.9); m.rubble((math.sin(a)*R,.06,math.cos(a)*R+.3),r.uniform(.12,.3),22,'basalt',seed=i)
    return m,dict(aod=1.3,ang=42)
def m_chimney(m):
    r=rng(8); n=32 if not LO else 14
    m.box((0,1.2,0),(3.75,2.9,3.75),ch=.1,j=.02); m.box((0,4.25,0),(3.95,.22,3.95),ch=.08); m.box((0,4.7,0),(3.4,.4,3.4),ch=.06)
    if not LO:
        for i in range(4):
            with m.push(Ry(i*pi/2)):
                portal(m,0,1.7,1.15,.5,3.6,4.0); m.box((0,1.2,3.72),(1.15,1.4,.02),'iron' if i==0 else None)
                for x in(-3.1,3.1): m.box((x,1.6,3.75),(.42,2.5,.24),ch=.05)
    def R_(y): return 2.75-(y-5)/40*1.0
    ys=[5,8,11,15,19,23,27,31,35,38.6,41,42.8] if not LO else [5,16,29,38.6,42.8]; V=[];F=[]; dx=lambda y: .0005*(y-5)**2
    tp=[42.6+1.6*math.cos(2*pi*j/n-1.)+r.uniform(-.7,.7)-(3.6*max(0,1-abs(j/n-.13)/.09)) for j in range(n)]
    for k,y in enumerate(ys):
        for j in range(n): a=2*pi*j/n; Y=tp[j] if k==len(ys)-1 else min(y,tp[j]-.2); R=R_(Y)*(1+(0 if LO else r.uniform(-.006,.006))); V.append((math.sin(a)*R+dx(Y),Y,math.cos(a)*R))
    for y0,q in((None,.55),(33,.9)):
        for j in range(n): a=2*pi*j/n; Y=tp[j]-.05 if y0 is None else y0; R=R_(Y)-q; V.append((math.sin(a)*R+dx(Y),Y,math.cos(a)*R))
    K_=len(ys)+2
    for k in range(K_-1):
        for j in range(n): p,q=k*n+j,k*n+(j+1)%n; F+=[(p,q,q+n),(p,q+n,p+n)]
    V.append((dx(33),33,0)); F+=[((K_-1)*n+j,(K_-1)*n+(j+1)%n,len(V)-1) for j in range(n)]; m.add(V,F)
    for y,w in((5.2,.34),(37.6,.26),(39.4,.42)):
        with m.push(Tr(dx(y),0,0)): m.lathe([(R_(y)-.05,y-.3),(R_(y)+w*.7,y-.12),(R_(y)+w,y+.12),(R_(y)-.05,y+.28)],n)
    if not LO:   # 欠けた口の石、鉄の帯と継ぎ手、途切れた梯子
        for j in range(0,n,2):
            a=2*pi*(j+.5)/n; Y=(tp[j]+tp[(j+1)%n])/2
            with m.push(Tr(dx(Y),0,0),Ry(a)): m.box((0,Y+.02,R_(Y)-.28),(.2,.2,.27),j=.05,ch=.03,seed=j)
        for y in(10,14,18.4,22.6,27,31,34.8):
            with m.push(Tr(dx(y),0,0)): m.lathe([(R_(y)-.02,y-.11),(R_(y)+.07,y-.11),(R_(y)+.07,y+.11),(R_(y)-.02,y+.11)],n,'iron'); m.box((math.sin(.6)*(R_(y)+.08),y,math.cos(.6)*(R_(y)+.08)),(.14,.17,.07),'iron',ry=.6,ch=.02)
        for s in(-.24,.24):
            for y0,y1 in((6,17.5),(21,33)): m.tube([(s+dx(y),y,-R_(y)-.2) for y in np.linspace(y0,y1,5)],.035,5,'iron')
        for y in list(np.arange(6.4,17.5,.4))+list(np.arange(21.3,33,.4)): m.beam((-.24+dx(y),y,-R_(y)-.2),(.24+dx(y),y,-R_(y)-.2),.035,.035,'iron')
        for i in range(20): a=r.uniform(-.2,1.6); s=r.uniform(.25,.65); m.rubble((math.sin(a)*4.9,s*.25,math.cos(a)*4.8),s,20,seed=i)
    return m,dict(aod=2.4,far=1500)
def m_chain_post(m):
    m.lathe([(.98,-.5),(.98,.22),(.78,.36),(.7,.42)],18,'basalt',wob=.02); m.lathe([(.56,.3),(.5,.7),(.44,2.4),(.42,3.1),(.62,3.35),(.68,3.6),(.6,3.85),(.3,4.02),(0,4.06)],22,wob=.012)
    for y in(.8,2.7): m.lathe([(.47,y-.12),(.55,y-.1),(.55,y+.1),(.46,y+.12)],22)
    m.beam((-.95,3.3,0),(.95,3.3,0),.2,.22,ch=.03)
    th=np.linspace(0,2*pi*2.35,40); w=[(.66*math.sin(t+.4),1.15+t*.092,.66*math.cos(t+.4)) for t in th]; chain(m,w,.155,.046,n=5,sg=8); chain(m,[w[0],(.42,.75,.86),(.55,.30,1.02),(.3,.09,1.4),(-.35,.09,1.75)],.155,.046,n=5,sg=8)
    return m,dict(aod=.9)
def m_gantry(m):
    r=rng(9)
    for z in(-5.2,0,5.2):
        for s in(-1,1): m.beam((s*1.72,-3,z),(s*1.32,4.62,z),.27,.27,'plank',j=.015,ch=.025); m.beam((s*1.62,.2,z+s*.1),(-s*1.36,4.1,z+s*.1),.12,.17,j=.01,ch=.015)
        m.beam((-1.75,4.5,z),(1.75,4.5,z),.26,.28,j=.015,ch=.025); m.beam((-1.68,.9,z),(1.68,.9,z),.16,.2,ch=.02)
        if not LO:
            for s in(-1,1):
                for q in(-.16,.16): m.box((s*1.34,4.5,z+q),(.24,.2,.02),'iron'); [m.box((s*1.34+a,4.5+b,z+q*1.18),(.025,.025,.02),'iron',rz=.4) for a in(-.16,.16) for b in(-.1,.1)]
    for s in(-1,1):
        m.beam((s*1.22,4.77,-6),(s*1.22,4.77,6),.2,.26,j=.012,ch=.02)
        for z0,z1 in((-5.2,0),(5.2,0)): m.beam((s*1.6,1.2,z0),(s*1.4,4.2,z0+(z1-z0)*.62),.12,.16,j=.01,ch=.015)
        if LO: continue
        for z in(-5.8,-3.9,-1.95,0,1.95,3.9,5.8): m.beam((s*1.36,4.6,z),(s*1.38+r.uniform(-.04,.04),6.1,z),.10,.10,'plank',j=.01,ch=.012)
        m.beam((s*1.38,6.08,-6),(s*1.38,6.08,1.95 if s>0 else 6),.09,.12,j=.02,ch=.015); m.beam((s*1.38,5.52,-6 if s<0 else -3.9),(s*1.38,5.52,6),.07,.1,j=.02)
    z=-6+.15
    while z<6:
        m.box((r.uniform(-.04,.04),4.955+r.uniform(-.012,.01),z),(1.36+r.uniform(-.05,.07),.045,.138*(4 if LO else 1)),ry=r.uniform(-.02,.02),rz=r.uniform(-.008,.008),j=.008,ch=.012)
        z+=.29*(4 if LO else 1)
    if not LO:   # 台車の軌条と釘、切れた綱
        for s in(-.55,.55): m.beam((s,5.03,-6),(s,5.03,6),.06,.07,'iron'); [m.box((s+q,5.015,z),(.03,.012,.03),'iron') for z in np.arange(-5.7,6,1.16) for q in(-.055,.055)]
        m.beam((1.38,6.08,1.95),(1.55,5.1,3.8),.09,.12); m.tube([(1.75,4.45,-1.),(1.78,3.4,-1.),(1.76,2.6,-1.)],.02,5,'thatch')
    return m,dict(aod=1.8,ground=-1.5,far=1500)
def m_foundry(m):
    r=rng(31); hx,hz=11.9,7.9; T=1.0
    def side(m,front):
        W=[(-9.6,1.05),(-6.9,1.05),(-4.2,1.05),(4.2,1.05),(6.9,1.05),(9.6,1.05)]
        out=bot(-hx,hx,-2,[(0,3.6,2.5)]) if front else [(-hx,-2),(hx,-2)]
        top=jag(-hx,hx,lambda x: 11.2 if x<3.4 else 11.2-1.5*min(1,(x-3.4)/2)-.7*max(x-6,0),r,.95,.55) if front else [(hx,11.2),(-hx,11.2)]
        W=[q for q in W if not(front and q[0]>8)]
        m.ext(A(out+top),[lan(x,4.6,7.4,w) for x,w in W]+([] if front else [lan(0,4.6,7.4,1.05)]),hz-T,hz,bev=.06,splay=.18,sd=.35,grid=3.2)
        for x,w in W:
            if LO: break
            for o in(-.5,0,.5): m.beam((x+o,4.6,hz-.5),(x+o,8.6 if o==0 else 8.0,hz-.5),.06,.06,'iron')
            for y in(5.3,6.1,6.9): m.box((x,y,hz-.5),(w,.035,.04),'iron')
            m.box((x,4.45,hz+.06),(w+.3,.14,.2),j=.02,ch=.04); hood(m,x,4.6,7.4,w+.08,hz-.03,.22,.2)
        for x in(-11.2,-8.25,-5.55,-3.35 if front else -2.9,3.35 if front else 2.9,5.55,8.25,11.2):
            with m.push(Tr(x,0,hz)): butt(m,6.2 if front and x>8 else 9.6,1.0,1.5,2,.5,base=-2)
        course(m,-hx,hx if not front else 5,9.9,hz,.4,.25,seg=6); course(m,-hx,-2.9 if front else hx,3.9,hz,.3,.18,seg=6)
        if front:
            course(m,2.9,hx,3.9,hz,.3,.18,seg=6)
            portal(m,0,3.6,2.5,.42,hz-.05,hz+.3,sz=.5,base=-1); portal(m,0,3.6,2.92,.4,hz-.05,hz+.5,sz=.65,base=-1)
    side(m,True)
    with m.push(Ry(pi)): side(m,False)
    for s in(-1,1):
        with m.push(Ry(s*pi/2)):
            o=bot(-hz+T,hz-T,-2,[(0,3.2,2.0)]) if s<0 else [(-hz+T,-2),(hz-T,-2)]
            tp=[(hz-T,11.2),(0,17.6),(-hz+T,11.2)] if s<0 else jag(-hz+T,hz-T,lambda u: 8.2 if u<-1 else 9.2+1.0*(u+1),r,.95,.55)
            m.ext(A(o+tp),[lan(u,7.4,9.6,.8) for u in((-3.6,3.6) if s>0 else (-4.2,0,4.2))]+([circ(0,13.6,1.15,12)] if s<0 else []),hx-T,hx,bev=.06,splay=.15,sd=.3,grid=3.2)
            for u in(-6.6,6.6) if s>0 else (-6.6,-2.9,2.9,6.6):
                with m.push(Tr(u,0,hx)): butt(m,9.4 if s<0 else 7,1.0,1.3,2,.45,base=-2)
            if s<0:
                m.ext(A([(-7.4,11.5),(-7.1,10.9),(0,17.7),(7.1,10.9),(7.4,11.5),(0,18.4)]),(),hx-T-.05,hx+.25,bev=.05); [tracery(m,u,7.4,9.6,.8,hx-.5,.14,back=True) for u in(-4.2,0,4.2)]
                portal(m,0,3.2,2.0,.6,hx-.05,hx+.4,sz=.5,base=-1)
    for x in(-6,0):   # 内の柱と桁
        for z in(-3.4,3.4):
            with m.push(Tr(x,0,z)): m.lathe([(.72,-.2),(.72,.5),(.5,.75),(.46,8.2),(.7,8.7),(.74,9.0)],8,a0=pi/8,a1=pi/8+2*pi)
    for z in(-3.4,3.4): m.beam((-11,9.2,z),(1.2 if z<0 else 3.2,9.2,z),.42,.5,'wood',j=.03,ch=.04)
    for i,x in enumerate((-9.4,-6,-2.8,.2,3.4)):   # 小屋組み：西は残り、東は落ちる
        for s in(-1,1): a=A([x,11.1,s*7.3]); b=A([x,17.4,0]); t=1 if i<4 or s<0 else .5; m.beam(a,a+(b-a)*t,.26,.34,'wood',j=.03,ch=.03)
        if i<4:
            m.beam((x,11.2,-7.2),(x,11.2,7.2),.28,.36,'wood',j=.03,ch=.03); m.beam((x,11.3,0),(x,17.1,0),.22,.22,'plank',j=.02)
            for s in(-1,1): m.beam((x,11.4,s*.2),(x,14.4,s*3.1),.18,.2,'wood')
    m.beam((4.6,.5,2.8),(8.6,7.6,6.6),.28,.36,'wood',j=.04,ch=.03)
    q=rng(6); S_=math.hypot(8.35,7.0)
    slates(m,(-hx-.3,10.75,hz+.4),(1,0,0),(0,7.0,-8.35),0,S_,edge=A([(0,0),(3,-.08),(7,.05),(11.6,0),(11.1,1.7),(9.6,2.6),(10.2,4.2),(9.0,5.5),(9.6,7.2),(8.1,8.6),(8.3,S_),(0,S_)]),holes=[blob(3.2,5.2,1.1,q)],grid=3,battens=False,th=.2)
    slates(m,(5.4,10.75,-hz-.4),(-1,0,0),(0,7.0,8.35),0,S_,edge=A([(1.3,.3),(5,0),(9,.05),(5.4+hx+.3,0),(5.4+hx+.3,S_),(4.6,S_),(4.9,9.1),(3.5,7.7),(3.9,6),(2.2,4.6),(2.5,2.6),(1.0,1.6)]),holes=[blob(8.2,6.8,1.3,q),blob(12.4,3.0,.8,q)],grid=3,battens=False,th=.2)
    with m.push(Tr(8,0,-3),Ry(-pi/2)):   # 炉：太い塔。口は -x を向く
        m.ext(A(bot(-2.6,2.6,-1,[(0,1.3,1.15)])+[(2.35,4.2),(1.7,7.6),(-1.7,7.6),(-2.35,4.2)]),(),1.4,2.4,bev=.08,grid=2.4)
        for s in(-1,1):
            with m.push(Ry(s*pi/2)): m.ext(A([(-1.45,-1),(2.4,-1),(2.2,4.2),(1.8,7.6),(-1.45,7.6)]) if s>0 else A([(-2.4,-1),(1.45,-1),(1.45,7.6),(-1.8,7.6),(-2.2,4.2)]),(),1.7,2.5,bev=.05,grid=2.6)
        with m.push(Ry(pi)): m.ext(A([(-2.5,-1),(2.5,-1),(2.3,4.2),(1.7,7.6),(-1.7,7.6),(-2.3,4.2)]),(),1.7,2.3)
        m.box((0,7.7,.1),(2.0,.2,2.2),ch=.06); m.lathe([(1.35,7.8),(1.1,9.6),(1.0,11.5),(1.2,12.0),(.85,12.0),(.8,9)],18,wob=.02); m.box((0,.35,.9),(1.3,.3,1.2),j=.05,ch=.05); m.box((0,2.9,2.45),(1.75,.16,.16),'iron',ch=.02)
        for x in(-1.9,1.9): m.beam((x,.0,2.5),(x,6.5,2.15),.14,.12,'iron')
        for x in(-.42,.42): m.box((x,.16,4.3),(.05,.12,1.7),'iron')   # 湯道
        m.box((0,.07,4.3),(.42,.04,1.7),'basalt',j=.02)
    m.beam((-1.2,8.8,-3.4),(-1.2,8.8,3.4),.3,.36,'iron',ch=.03)
    if not LO:
        chain(m,[(-1.2,8.6,.6),(-1.2,3.4,.7)],.17,.05,n=5,sg=8)
        with m.push(Tr(-1.2,0,.7)): m.tube([(.0,3.4,0),(.02,3.1,0),(.26,2.86,0),(.05,2.62,0),(-.2,2.82,0)],[.05,.06,.06,.05,.015],8,'iron')
        for i in range(34): x=r.uniform(3.6,10.8); z=r.uniform(1.0,7.4); s=r.uniform(.2,.7); m.rubble((x,s*.25,z),s,18,seed=i)
        for i in range(10): m.box((r.uniform(4,10),.15+r.uniform(0,.2),r.uniform(1.5,6)),(r.uniform(.4,.9),.04,r.uniform(.3,.7)),'slate',ry=r.uniform(0,3),rx=r.uniform(-.3,.3),rz=r.uniform(-.3,.3))
        for k in range(3): m.beam((-9.8,.12+.24*k,-5.2+.3*k),(-6.6,.12+.24*k,-5.3+.3*k),.24,.22,'iron',j=.02,ch=.03)
    m.warp(.06,.28); return m,dict(aod=3.2,far=3000)
# 大裂け目
def m_sunken_hall(m):
    r=rng(52); hx,hz=8.1,12.6; T=1.35
    m.ext(rect(-8.4,-3,8.4,.5),(),-12.8,12.8,grid=0 if LO else 4,zseg=1 if LO else 5)
    nx,nz=(9,14) if not LO else (2,3)
    for i in range(nx):   # 敷石：ところどころ浮き、抜ける
        for j in range(nz):
            if r.random()<.05 and not LO: continue
            w=13.2/nx/2; l=23.4/nz/2; m.box((-6.6+w*(2*i+1),.52+r.uniform(-.02,.012),-11.7+l*(2*j+1)),(w-.012,.075,l-.012),'stone',rx=r.uniform(-.006,.006),rz=r.uniform(-.008,.008),j=.004,ch=.014)
    def aisle(m,s):
        zs=(-9.6,-5,0,5,9.6); tp=jag(-hz,hz,(lambda u: 9.0+1.2*math.sin(u*.5+1)-(3.4 if 2<u<6 else 0)) if s>0 else (lambda u: 9.6-.33*max(u,0)),r,.9,.5)
        m.ext(A([(-hz,-3),(hz,-3)]+tp),[lan(u,2.8,5.6,1.0) for u in zs],hx-T,hx,bev=.06,splay=.25,sd=.5,grid=2.8)
        for u in zs:
            if not(s>0 and u==5): tracery(m,u,2.8,5.6,1.0,hx-.75,.14,back=True)
            hood(m,u,2.8,5.6,1.1,hx-.03,.2,.18)
        for u in(-12,-7.4,-2.5,2.5,7.4,12):
            with m.push(Tr(u,0,hx)): butt(m,5 if s>0 and 2<u<6 else 8.4,.9,1.15,2,.4,base=-3)
            if abs(u)<12:
                with m.push(Tr(u,0,hx-T),Ry(pi)): m.lathe([(.3,.4),(.24,.7),(.24,6.3),(.4,6.8)],8,'stone',a0=-pi/2,a1=pi/2)
        course(m,-hz,hz,2.3,hx,.3,.2,seg=6)
    for s in(-1,1):
        with m.push(Ry(s*pi/2)): aisle(m,s)
        with m.push(Ry(0 if s>0 else pi)):   # 妻壁と戸口
            g=[(hx-T,9.4),(3.6,11.4),(0,14.0),(-3.6,11.4),(-hx+T,9.4)] if s<0 else jag(-hx+T,hx-T,lambda u: 11.6-1.0*abs(u+3.2) if u<1.5 else 7.4,r,.8,.5)
            m.ext(A(bot(-hx+T,hx-T,-3,[(0,3.9,2.2)])+g),[circ(0,10.2,1.15,14)] if s<0 else [],hz-1.2,hz,bev=.06,splay=.2,sd=.4,grid=2.8)
            portal(m,0,3.9,2.2,.42,hz-.05,hz+.25,sz=.5,base=-1); portal(m,0,3.9,2.62,.4,hz-.05,hz+.45,sz=.62,base=-1)
            if s<0 and not LO: m.ext(circ(0,10.2,1.2,14),[circ(.62*math.cos(t),10.2+.62*math.sin(t),.30,7) for t in np.arange(6)*pi/3]+[circ(0,10.2,.26,7)],hz-.7,hz-.5,'stone',bev=.02)
            m.add([(-2.5,.6,hz-.1),(2.5,.6,hz-.1),(2.6,-.05,hz+1.9),(-2.6,-.05,hz+1.9),(-2.6,-1,hz+1.9),(2.6,-1,hz+1.9),(2.5,-1,hz-.1),(-2.5,-1,hz-.1)],[(0,3,2),(0,2,1),(3,4,5),(3,5,2),(1,2,5),(1,5,6),(0,7,4),(0,4,3)])
    def colm(x,z,h,brk):
        with m.push(Tr(x,.5,z)):
            m.lathe([(.86,0),(.86,.22),(.72,.36),(.66,.5)],8,'stone',a0=pi/8,a1=pi/8+2*pi); m.lathe([(.5,.4),(.47,h if brk else h-.9)],16,'stone')
            for k in range(0 if LO else 4):
                with m.push(Ry(k*pi/2+pi/4),Tr(0,0,.46)): m.lathe([(.17,.4),(.17,h if brk else h-.9)],8,'stone')
            if brk: m.rubble((0,h+.02,0),.56,34,'stone',seed=int(z+x),sq=(1,.5,1))
            else: m.lathe([(.6,h-.95),(.66,h-.8),(.58,h-.7),(.9,h-.12),(.95,h)],8,'stone',a0=pi/8,a1=pi/8+2*pi)
    zs=(-7.5,-2.5,2.5,7.5)
    for z in zs:
        for s in(-1,1):
            if (s,z)!=(1,2.5): b=(s,z)==(-1,7.5); colm(s*4.4,z,3.6 if b else 6.4,b)
    for z in zs[:3]:   # 横断アーチ。三本目は片側だけ
        o=lan(0,-9,6.9,4.95,7,1.7)[2:]; i=lan(0,-9,6.9,4.1,7,1.7)[2:]
        if z==2.5: o,i=o[len(o)//2+1:],i[len(i)//2+1:]
        m.ext(A(list(o)+list(i[::-1])),(),z-.4,z+.4,'stone',bev=.07)
    for s in(-1,1):   # 列柱をつなぐアーケード
        for z0,z1 in((-7.5,-2.5),(-2.5,2.5),(2.5,7.5)):
            if (s>0 and z1>=2.5) or (s<0 and z1==7.5): continue
            with m.push(Tr(s*4.4,0,(z0+z1)/2),Ry(-pi/2)): m.ext(A(bot(-2.5,2.5,6.9,[(0,6.95,1.95,1.6)])+[(2.5,10.6),(-2.5,10.6)]),(),-.42,.42,bev=.04)
    q=rng(3); e=A([(0,0),(8.9,.05),(9.6,1.3),(8.2,2.2),(8.7,3.4),(7.2,4.4),(7.5,5.6),(0,5.75)])
    slates(m,(-5.0,10.55,-12.7),(0,0,1),(5.0,3.0,0),0,5.7,edge=e,holes=[blob(4.6,2.6,.9,q)],battens=False,th=.22)
    with m.push(Sc(-1,1,1)): slates(m,(-5.0,10.55,-12.7),(0,0,1),(5.0,3.0,0),0,5.7,edge=e*A([.62,1]),battens=False,th=.22)
    for i,z in enumerate((3.4,5.6)):
        with m.push(Tr(3.6-i*2.2,1.05,z),Ry(1.0+.5*i),Rx(pi/2),Rz(.4)): m.lathe([(0,-1.2),(.5,-1.15),(.5,1.1),(0,1.2)],16,'stone',wob=.03)
    if not LO:
        for i in range(34): x=r.uniform(1.0,6.4) if i%3 else r.uniform(-6.4,6.4); z=r.uniform(1,10.5) if i%3 else r.uniform(-11,11); s=r.uniform(.15,.55); m.rubble((x,.6+s*.22,z),s,18,'stone',seed=i)
    m.warp(.06,.25); return m,dict(aod=3.,far=3000,ground=-1.5)
def m_giant_anchor(m):
    with m.push(Tr(0,1.1,0),Rz(.30),Rx(-.10)):
        m.tube([(0,-2.6,0),(0,0,0),(0,2,0),(0,4,0),(0,6,0),(0,8.0,0),(0,9.0,0)],[.72,.62,.56,.52,.48,.44,.46],14,flat=.72,rough=.02,up=(1,0,0)); R=4.3
        for s in(-1,1):
            m.tube([(s*R*math.sin(a),1.75-R*math.cos(a),0) for a in np.linspace(0,1.52,16)],np.linspace(.76,.42,16),14,flat=.8,rough=.022,up=(0,0,1),seed=s+2); a=1.38
            c=A([s*R*math.sin(a),1.75-R*math.cos(a),0]); d=A([math.cos(a)*s,math.sin(a),0]); n=A([-s*math.sin(a),math.cos(a),0]); t=c+d*1.7   # 爪
            m.hull([c-d*1.35+A([0,0,z*.35]) for z in(-1,1)]+[c-d*.6+A([0,0,z*1.3]) for z in(-1,1)]+[t]+[c+d*.6+n*.42+A([0,0,z*.4]) for z in(-1,1)]+[c-d*1.1+n*.55]+[c-d*.6-n*.16+A([0,0,z*1.25]) for z in(-1,1)])
        with m.push(Tr(0,8.1,0)):   # 木の横木と鉄の箍
            m.beam((0,0,-1.9),(0,0,1.9),.5,.55,'wood',ch=.07,j=.04)
            for z in(-1.3,-.5,.5,1.3): m.box((0,0,z),(.29,.32,.09),ch=.02)
        m.tube([(.9*math.cos(a),10.1+.95*math.sin(a),0) for a in np.arange(24)/24*2*pi],.17,10,closed=True,rough=.04); m.lathe([(.5,8.6),(.55,8.75),(.55,9.1),(.4,9.25),(0,9.3)],14)
    w=[(-1.0,9.7,0),(-.9,8.2,.7),(-.3,6.6,.95),(.35,5.2,.55),(-.1,3.7,-.8),(-1.3,2.1,-.6),(-2.6,.7,.5),(-3.8,.22,1.5)]
    if LO: m.tube(w,.2,3)
    else: chain(m,bez(w,24),.30,.095,n=8,sg=12)
    r=rng(5)
    for i in range(0 if LO else 12): a=r.uniform(0,6.28); m.rubble((math.cos(a)*1.6-.5,.02,math.sin(a)*1.2),r.uniform(.25,.6),24,'rock',seed=i)
    return m,dict(aod=2.,far=1500,ang=50)
def shiphull(m,f,nu,nk,s,ribs,keep=None,u0=0.,u1=1.,th=.1,lap=.05,inn=.3):
    strakes(m,f,nu,nk,s,th,lap,keep,'wood',u0,u1)
    for u in ribs: m.tube([f(u,v,s,-inn*.55) for v in((0,.09,.18,.29,.4,.52,.65,.75,.85,1.0) if not LO else (0,.4,1.))],.15,6 if not LO else 4,'plank',rough=.04,seed=int(u*99))
def m_ship_broken(m):
    """全長38mの船の舳先側だけ。折れ口を -z に置き、舳先を持ち上げる"""
    r=rng(23); L_=38; f=hullf(L_,4.0,8.2,2.0,2.4,2.6,.5); one=lambda a,b,c: noise([A([a]),A([b]),A([c])],1.)[0]
    with m.push(Tr(0,-.45,-9.6),Rx(-.17),Rz(.05)):
        for s in(-1,1):
            kp=lambda u,v: u>.50+.10*(one(v*4.+s*3,1.3,.2)*.5+.5)*(1 if v>.12 else .2) and not(one(u*21.,v*4.+s*5,3.3)>.52 and u<.86) and not(s>0 and .62<u<.70 and .25<v<.58)
            shiphull(m,f,30,17,s,[.505,.53,.558,.586,.615,.645,.675,.71,.745,.78,.82,.86,.9,.94],kp,.5,.995)
            for v,q in((1.005,.17),(.70,.12)): m.tube([f(u,v,s,.03) for u in np.linspace(.53 if s<0 else .565,.992,16)],q,8,'wood',rough=.03)
            if not LO:
                m.tube([f(u,1.0,s,-.05)+A([0,.95,0]) for u in np.linspace(.70 if s>0 else .62,.985,12)],.09,6,'wood')
                for u in np.linspace(.63 if s<0 else .71,.98,11): m.beam(f(u,1.,s,-.05),f(u,1.,s,-.02)+A([0,.95,0]),.12,.12,'plank',ch=.015)
        yz=A([0,1,1]); m.tube([f(u,0,1)*yz+A([0,-.2,0]) for u in np.linspace(.495,.99,12)],.26,6,'wood'); m.tube([f(.965,0,1)*yz+A([0,-.25,0]),f(.985,0,1)*yz+A([0,-.2,.05])]+[f(.997,v,1)*yz+A([0,0,.05]) for v in np.linspace(.02,1.12,9)]+[f(.997,1.12,1)*yz+A([0,1.5,1.0])],[.2,.28,.3,.3,.3,.3,.29,.28,.28,.27,.26,.2],8,'wood')
        N=30 if not LO else 5
        for i in range(N):   # 船底の床板
            u=.512+.40*(i+.5)/N; w=max(.35,f(u,.13,1)[0]-.2); y=1.02+max(0,u-.8)*4
            m.box((r.uniform(-.06,.06),y+r.uniform(-.015,.015),(u-.5)*L_),(min(w,3.0),.05,.24*(30/N)),'wood',j=.012,ch=.012)
        for i,u in enumerate((.56,.62,.68,.74,.80,.86,.92)):   # 梁。一本は折れて下がる
            w=f(u,.70,1)[0]; y=f(u,.70,1)[1]; z=(u-.5)*L_; m.beam((-w,y,z),(w,y,z) if i!=1 else (w*.2,y-1.5,z+.3),.24,.28,'wood',j=.02,ch=.025)
        N=32 if not LO else 4
        for i in range(N): u=.735+.235*(i+.5)/N; w,y=f(u,.70,1)[:2]; e=0 if u>.80 else r.uniform(0,.8); m.box((e*w*.5,y+.2,(u-.5)*L_),(w*(1-e*.5),.05,.13*(32/N)),'wood',j=.012,rz=r.uniform(-.01,.01),ch=.012)
        z=.22*L_; m.tube([(0,1,z),(.01,5,z-.05),(.02,8.8,z-.1),(.12,11.0,z-.25)],[.44,.42,.4,.36],12,'bark',rough=.04); m.tube([(.12,11.0,z-.25),(1.9,8.4,z-4.2),(3.6,7.9,z-8.0)],[.3,.26,.17],10,'bark',rough=.04); b=f(.985,1.,1)*yz
        m.tube([b+A([0,.4,0]),b+A([0,2.9,5.2])],[.27,.16],10,'bark')
        if not LO: m.tube(rope((.05,8.2,z),tuple(b+A([0,2.2,3.6])),1.2,10),.035,4,'thatch'); p=f(.93,.86,-1,.3); chain(m,[f(.93,.86,-1,.25),p+A([0,-3.,.2]),p+A([-.2,-5.6,.6])],.19,.055,n=5,sg=8)
    for x,y,z,sz in((0,-.6,6.4,(4.6,4.0,4.2)),(2.3,-.5,2.6,(2.7,2.7,2.9)),(-2.3,-.5,8.6,(3.0,3.3,2.8)),(-1.9,-.5,1.8,(2.4,2.2,2.6))):   # 持ち上がった舳先を受ける岩
        with m.push(Tr(x,y,z),Ry(x+z)): m.scan('boulder_a' if x>-1 else 'boulder_c',sz,near='m')
    for i in range(0 if LO else 18): m.box((r.uniform(-4.2,4.2),.08+r.uniform(0,.12),-9.2+r.uniform(-1.4,1.2)),(r.uniform(.5,1.4),.045,.15),'wood',ry=r.uniform(0,3),rz=r.uniform(-.12,.12),j=.02,ch=.01)
    return m,dict(aod=2.4,far=3000,ang=42)
# 霜鳴きの嶺
def shard(m,p,d,L_,R,r,n=6,mat='ice'):
    """押し上げられた氷の塊。石のスキャンを引き伸ばして使う"""
    f,_=lay(A(p),A(p)+A(d,float)/np.linalg.norm(d)*L_,r.uniform(0,6))
    with m.push(f,Rz(-pi/2),Tr(0,-L_*.5,0)): m.scan(('greyrock','mossrock')[int(r.integers(2))],(R*2.1,L_,R*1.8),sel=int(r.integers(13)),near=1,far=1,mat=mat)
def m_tent(m):
    H=2.55; W=2.15; D_=2.35
    for z in(-D_+.05,D_-.05): m.tube([(0,-.3,z),(.03,H+.28,z)],.05,8,'wood')
    m.tube([(0,H+.02,-D_-.2),(0,H-.05,0),(0,H,D_+.25)],.04,8,'wood')
    def side(s):
        def f(u,v): sag=.24*math.sin(v*pi)*(.6+.4*math.sin(u*pi)); w=.035*math.sin(u*31+v*4)*math.sin(v*pi)+.02*math.sin(u*57+v*9)*v; return A([s*(W*v+.02)-s*sag*.75+s*w,max((H+.03)*(1-v)-sag*.62-.10*math.sin(u*pi)*(1-v),.02+.05*v),-D_+2*D_*u+.06*math.sin(v*5+u*4)])
        return f
    m.sheet(side(-1),26,14,None,.015,lambda u,v: not(L(u-.72,(v-.45)*.8)<.10)); m.sheet(side(1),26,14,None,.015,lambda u,v: not(L(u-.32,(v-.6)*.7)<.17) and not(u>.85 and v>.7))
    m.sheet(lambda u,v: A([(-W+2*W*u)*(v*.98+.02),H*(1-v)+.02,-D_+.08*math.sin(u*9)*v+.03*math.sin(u*23)*v]),14,10,None,.015)
    m.sheet(lambda u,v: A([-W*v*(1-.42*u),(H-.02)*(1-v)+.03,D_-.35*u*v+.05*math.sin(u*8+v*5)]),6,12,None,.015); m.sheet(lambda u,v: A([W*v*(1-.36*u),(H-.02)*(1-v)+.03,D_+.28*u*v+.05*math.sin(u*7+v*4)]),6,12,None,.015,lambda u,v: not(v>.8 and u>.5))
    for z in(-2.1,-.7,.75,2.1):
        for s in(-1,1): m.tube([(s*W*.98,.06,z),(s*(W+.12),-.12,z*1.03)],.02,5,'thatch'); m.tube([(s*(W+.05),.16,z*1.02),(s*(W-.02),-.2,z*1.02)],.025,5,'wood')
    m.sheet(lambda u,v: A([-1.05+.8*u,.10+.04*math.sin(u*7+v*5),-1.6+2.0*v]),8,10,None,.05); m.box((.95,.2,-1.55),(.4,.2,.28),'plank',j=.01,ch=.02)
    return m,dict(aod=1.,ang=65)
def m_frozen_ship(m):
    r=rng(61); L_=33.; f0=hullf(L_,4.05,8.1,2.2,1.9,2.9,.46); yz=A([0,1,1])
    def f(u,v,s=1,o=0): return f0(u,v,s,o)+A([0,-1.05,0])
    for s in(-1,1):
        kp=lambda u,v: not(s>0 and .42<u<.545 and v>.80) and not(s<0 and .30<u<.36 and .5<v<.68)
        strakes(m,f,30,15,s,.11,.055,kp,'wood',.012,.988)
        for v,q in((1.004,.18),(.80,.13),(.62,.11)):
            for a,b in((.02,.42),(.545,.985)) if s>0 and v>.79 else ((.02,.985),): m.tube([f(u,v,s,.05) for u in np.linspace(a,b,14 if b-a>.5 else 8)],q,8,'wood',rough=.03)
        for u in np.linspace(.06,.95,21):
            if not(s>0 and .41<u<.55) and not LO: m.beam(f(u,.99,s,-.06),f(u,.99,s,-.02)+A([0,.82,0]),.13,.13,'plank',ch=.02)
        for a,b in((.05,.42),(.545,.96)) if s>0 else ((.05,.96),): m.tube([f(u,1.,s,-.03)+A([0,.88,0]) for u in np.linspace(a,b,14)],.085,6,'wood')
    m.tube([f(.992,v,1)*yz+A([0,0,.02]) for v in np.linspace(.1,1.1,7)]+[f(.992,1.1,1)*yz+A([0,1.3,.9])],[.32,.32,.31,.3,.29,.28,.27,.2],8,'wood')
    n=84 if not LO else 9
    for i in range(n):   # 甲板 y=6
        u=.10+.80*(i+.5)/n; w=min(f(u,.875,1)[0]-.05,4.)
        if r.random()>.03 or LO: m.box((0,5.95+r.uniform(-.012,.008),(u-.5)*L_),(w,.05,.4*L_/n-.008),'wood',j=.006,ch=.01)
    m.box((0,5.7,0),(3.3,.16,12.6),'wood')
    # 船尾楼
    m.ext(A([(-3.25,5.9),(3.25,5.9),(3.45,8.6),(-3.45,8.6)]),[rect(-.6,6.0,.6,7.9)]+[rect(x-.35,6.9,x+.35,7.7) for x in(-2.1,2.1)],-12.12,-11.88,'plank',bev=.02)
    with m.push(Tr(0,0,-15.2)): m.ext(A([(-2.0,3.5),(2.0,3.5),(3.0,6.4),(3.25,10.2),(1.6,11.0),(0,11.3),(-1.6,11.0),(-3.25,10.2),(-3.0,6.4)]),[rect(x-.42,6.6,x+.42,7.9) for x in(-1.6,0,1.6)],-.14,.14,'plank',bev=.03); [m.box((x+d,7.25,0),(.03,.65,.05),'plank') for x in(-1.6,0,1.6) for d in(-.14,.14)] if not LO else None
    for s in(-1,1): m.add([(s*3.3,5.9,-12),(s*2.95,6.0,-15.2),(s*3.2,9.5,-15.2),(s*3.45,8.75,-12),(s*3.18,5.9,-12),(s*2.83,6.0,-15.2),(s*3.08,9.5,-15.2),(s*3.33,8.75,-12)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(3,2,6),(3,6,7)] if s>0 else [(0,2,1),(0,3,2),(4,5,6),(4,6,7),(3,6,2),(3,7,6)],'wood')
    N=14 if not LO else 3
    for i in range(N): t=(i+.5)/N; m.box((0,8.66+.6*t,-12-3.2*t),(3.42-.2*t,.05,1.6/N-.006),'wood',rx=.18,j=.006,ch=.012)
    def ice_on(a,b,k,l):
        for i in range(0 if LO else k): t=(i+r.uniform(.1,.9))/k; p=A(a)+(A(b)-A(a))*t; q=l*r.uniform(.4,1.2); m.tube([p,p+A([0,-q*.5,0]),p+A([.01,-q,0])],[.055,.032,.003],5,'ice',cap=False,rough=.1)
    # 帆柱と帆桁。中央は折れて舷に掛かる
    m.tube([(0,1,3.6),(.05,12,3.55),(-.05,20,3.3),(-.1,26.6,3.1)],[.5,.44,.32,.16],14,'bark',rough=.03); m.tube([(0,1,-6),(.0,13.6,-6.2),(.1,17.0,-6.4)],[.44,.38,.33],14,'bark',rough=.04); m.tube([(.1,16.8,-6.4),(1.6,13.5,-7.6),(4.6,6.8,-9.6)],[.28,.24,.14],10,'bark',rough=.04); m.tube([(0,6,11.4),(0,13,11.7),(0,18.6,12.1)],[.34,.27,.13],12,'bark',rough=.04)
    for z,y,w,a in((3.4,14.5,5.4,.10),(3.2,20.8,3.8,-.12),(11.75,13.5,3.5,.16)):
        with m.push(Tr(0,y,z+.42),Rz(a),Ry(.22)):
            m.tube([(-w,0,0),(-w*.5,.03,0),(0,.05,0),(w*.5,.03,0),(w,0,0)],[.10,.16,.20,.16,.10],10,'bark',rough=.04); ice_on((-w,0,0),(w,0,0),18,1.1)
            m.sheet(lambda u,v: A([-w*.86+1.72*w*u,-.12-(2.6 if y>18 else 3.6)*v*(1-.35*math.sin(u*pi)),-.10+.55*math.sin(v*pi)*(.5+.5*math.sin(u*pi))+.12*math.sin(u*13+v*3)*v+.05*math.sin(u*31)*v]),17,9,'cloth',.03,lambda u,v: v<.42+.55*abs(math.sin(u*5.1+y)) and not(L(u-.55,v-.35)<.12))
    b=f(.985,1.,1)*yz; m.tube([b+A([0,.2,-.6]),b+A([0,3.1,6.6])],[.3,.14],12,'bark',rough=.03)
    if not LO:
        with m.push(Tr(-.02,0,3.35)): m.lathe([(.8,17.6),(1.05,17.8),(1.2,18.7),(1.08,18.7),(.95,17.9),(0,17.85)],14,'plank')
        for s in(-1,1):   # 索具
            for z in(1.4,2.6,3.8): m.tube([(s*3.75,7.0,z),(s*.35,17.4,3.3)],.032,4,'thatch',cap=False)
            for k in range(20): y=7.6+k*.45; t=(y-7)/10.4; xs=3.75-3.4*t; m.tube([(s*xs,y,1.4+1.9*t),(s*xs,y-.03,2.6+.7*t),(s*xs,y,3.8-.5*t)],.018,3,'thatch',cap=False)
            for z in(10.4,12.2): m.tube([(s*2.9,7.6,z),(s*.25,15.4,11.9)],.03,4,'thatch',cap=False)
        for a,c in(((-.08,25.5,3.1),(0,18.2,12.1)),((0,18.3,12.1),tuple(b+A([0,3.0,6.3]))),((0,20.5,3.3),(.1,16.7,-6.4)),((.1,16.6,-6.4),(0,11.2,-15.2))): m.tube(rope(a,c,.35,9),.032,4,'thatch',cap=False); ice_on(a,c,14,.6)
        for s in(-1,1):
            for i,u in enumerate(np.linspace(.08,.94,38)):
                if s>0 and .40<u<.56: continue
                p=f(u,1.,s,.1); q=r.uniform(.35,1.6); m.tube([p,p+A([s*.02,-q*.5,0]),p+A([s*.02,-q,0])],[.10,.055,.004],6,'ice',cap=False,rough=.1,seed=i)
        for i in range(16): t=i/15; p=b+A([0,.2+2.9*t,-.6+7.2*t]); q=r.uniform(.5,1.7)*(1.2-.5*t); m.tube([p+A([0,-.1,0]),p+A([0,-q*.5,0]),p+A([0,-q,0])],[.10,.05,.004],6,'ice',cap=False,rough=.1,seed=i)
        m.box((0,6.35,-.4),(1.1,.35,1.4),'plank',ch=.04); m.box((0,6.73,-.4),(1.2,.05,1.5),'plank',j=.02,ch=.02)
    # 船を噛む氷と、甲板へ登れる雪の斜面
    N=32 if not LO else 12
    for i in range(N):
        a=2*pi*i/N+r.uniform(-.06,.06); x=math.sin(a)*4.6; z=math.cos(a)*17.0
        if x>0 and -4.6<z<2.4: continue
        w=f(np.clip(z/L_+.5,.02,.98),.45,1)[0]; x=math.copysign(max(w,.6)+.75,x) if abs(z)<16 else x; s=r.uniform(.8,2.1); shard(m,(x,-.6,z),(math.copysign(r.uniform(.1,.9),x),1,r.uniform(-.5,.5)),s*2.0,s*.62,r)
    def drift(p):
        x,y,z=p; ax=np.abs(x); w=3.2*np.clip(1-(np.abs(z)/17.5)**3,0,1); d=y-.2-1.5*np.exp(-np.maximum(ax-w,0)/1.1)*(np.abs(z)<18)+3.6*np.maximum(L(np.maximum(ax-w,0)/4.6,np.maximum(np.abs(z)-14,0)/4.)-.82,0)
        t=np.clip((11.3-x)/8.4,0,1.0); rm=np.maximum(np.maximum(y-6.0*t,(np.abs(z+1.3)-2.25-.42*(6*t-np.clip(y,-1,7)))*.75),2.9-x); return smin(d,rm,.35)*.75+.09*fbm(p,.45,3)*np.clip(np.abs(z+1.3)-1.4,0,1)+.03*fbm(p,1.1,2)
    m.sdf(drift,(-8.2,-.35,-18.4),(11.9,6.6,18.4),.17,2400,'snow')
    for x,z,s,a in((8.6,2.3,(5.6,2.0,3.0),.0),(6.0,2.8,(4.6,3.9,2.6),.1),(9.2,-5.0,(5.2,1.7,3.0),3.1),(6.3,-5.5,(4.8,3.6,2.8),3.2),(4.6,3.0,(3.6,4.6,2.4),4.),(4.7,-5.7,(3.6,4.4,2.4),5.),(-5.2,6,(5,1.6,7),1.),(-5.4,-6,(5,1.5,8),2.)):   # 吹きだまり
        with m.push(Tr(x,-.4,z),Ry(a if s[2]<5 else 0)): m.scan('stump_b' if a%2<1 else 'stump_a',s,near=1 if s[2]>5 else 'm',mat='snow')
    return m,dict(aod=3.,far=4500,ang=42,rays=28)
# ───────── 実物スキャンの自然物 ─────────
def single(name,k=1.,sel=None,a=0,sink=0,aod=1.4,near=0):
    """スキャン一つをそのまま部品にする。k は倍率"""
    def f(m):
        with m.push(Ry(a),Sc(k)): m.scan(name,None,sel=sel,sink=sink,near=near)
        return m,dict(aod=aod*max(1,k*.6),rays=28)
    return f
m_boulder_a=single('boulder_a'); m_boulder_b=single('boulder_b'); m_boulder_c=single('boulder_c',1.45); m_boulder_d=single('boulder_d'); m_boulder_e=single('boulder_e',1.5); m_slab_a=single('slab_a',1.4)
for i in range(6): globals()[f'm_mossrock_{i+1}']=single('mossrock',.75,sel=i,sink=.12)
for i in range(7): globals()[f'm_greyrock_{i+1}']=single('greyrock',.7,sel=i,sink=.12)
m_cliff_a=single('cliff_a',1.5,aod=3); m_cliff_b=single('cliff_b',aod=3); m_face_a=single('face_a',2.0,aod=3); m_face_b=single('face_b',2.6,aod=3); m_coast_a=single('coast_a',aod=4); m_coast_b=single('coast_b',aod=4); m_shorerock_a=single('shorerock_a')
m_tree_a=single('tree_a',1.35,aod=2); m_tree_b=single('tree_b',1.75,aod=2); m_tree_c=single('tree_c',1.65,aod=2)
m_log_a=single('trunk_a',1.5); m_log_b=single('trunk_b',1.45); m_stump_a=single('stump_a',1.5,sink=.05); m_stump_b=single('stump_b',1.55,sink=.05); m_roots_a=single('roots_a')
for i in range(3): globals()[f'm_branch_{i+1}']=single('drybranch',1.6,sel=i)
def m_stack_a(m):
    """海の岩塔。長い海食崖のスキャンを筒に巻き、上を岩で塞ぐ"""
    for y0,h,W,R0,R1,a0 in((-1,11.2,38.,5.9,4.9,0),(8.6,9.8,30.,4.5,3.5,2.3)):   # 二段。地層の向きと実寸の割合を保つ
        with m.push(Tr(0,y0,0)): m.scan('coast_b',(W,h,6.6))
        def wrap(p):
            t=np.clip((p[:,1]-y0)/h,0,1); a=a0+p[:,0]/W*2*pi*1.04; R=R0+(R1-R0)*t+(p[:,2]-1.)*.72; return np.stack([np.sin(a)*R*1.06,p[:,1],np.cos(a)*R*.94],1)
        m.bend(wrap,last=1)
    for x,y,z,s,nm in((.2,14.6,0,6.6,'boulder_b'),(1.4,15.9,.8,4.4,'boulder_c'),(-1.5,15.6,-1.0,4.6,'boulder_a'),(-.3,15.8,1.8,3.6,'boulder_d'),(.9,16.0,-1.6,3.8,'boulder_e'),(0,6.2,0,8.6,'boulder_b')):
        with m.push(Tr(x,y,z),Ry(x*3+y)): m.scan(nm,(s*1.25,s*.62,s*1.15),near='m')
    r=rng(5)
    for i in range(11):
        a=i*.6+.2; s=r.uniform(.8,1.3)
        with m.push(Tr(math.sin(a)*6.1,-1.2,math.cos(a)*5.4),Ry(a*2.3)): m.scan(('boulder_c','boulder_a','boulder_d','boulder_e')[i%4],(3.2*s,2.3*s,2.7*s),near='m')
    return m,dict(aod=4,rays=28)
def m_salt_pillar(m):
    with m.push(Tr(0,-.35,0),Ry(.4)): m.scan('boulder_c',(2.9,1.7,2.8),near='m',mat='salt')
    with m.push(Tr(.05,.5,.02),Rz(.05)): m.scan('boulder_a',(1.75,3.9,1.6),mat='salt')
    with m.push(Tr(-.1,3.6,0),Ry(2.),Rz(-.12)): m.scan('boulder_e',(2.1,1.9,2.3),near='m',mat='salt')
    with m.push(Tr(.55,.0,.75),Ry(1.)): m.scan('boulder_d',(1.5,.8,1.),near='m',mat='salt')
    return m,dict(aod=1.5,ang=42)
def m_slag(m):
    for x,z,s,a,h in((0,0,(4.0,1.9,3.4),.3,-.3),(1.4,.8,(2.6,1.3,2.3),2.,-.25),(-1.5,.7,(2.4,1.1,2.4),4.1,-.25),(-.4,-1.2,(2.8,1.2,1.9),5.2,-.3)):
        with m.push(Tr(x,h,z),Ry(a)): m.scan('stump_b' if s[0]>3 else 'mossrock',s,sel=None if s[0]>3 else int(a),mat='basalt')
    return m,dict(aod=1.,ang=45)
def hexcol(m,x,z,R,y0,y1,r,mat='basalt',tilt=(0,0),rot=.2):
    """柱状節理の一本。横の割れ目でわずかにずれ、角が欠ける"""
    n=6 if r.random()<.75 else 5; a=np.arange(n)/n*2*pi+rot+r.uniform(-.06,.06); q=r.uniform(.9,1.08,n); P2=np.stack([np.cos(a)*R*q,np.sin(a)*R*q],1); ys=[y0]
    while ys[-1]<y1-.9 and not LO: ys.append(ys[-1]+r.uniform(.7,1.6))
    if len(ys)>1 and y1-ys[-1]<.35: ys.pop()
    ys.append(y1); sl=r.uniform(-.09,.09,2); off=np.zeros(2)
    for i in range(len(ys)-1):
        off=off+(r.normal(0,.02,2) if i else 0); top=i==len(ys)-2; c=.03 if not LO else 0; k=r.uniform(.97,1.02); V=[]; R3=[(ys[i],1-c*1.3/R),(ys[i]+c,1),(ys[i+1]-c*(1+top),1),(ys[i+1],1-c*(1.3+top)/R)] if c else [(ys[i],1),(ys[i+1],1)]
        for y,g in R3: V+=[(x+p[0]*k*g+off[0]+tilt[0]*y,y+(sl@p if top and y>ys[i]+c*1.5 else 0)+(r.uniform(-.05,.02) if top and y==R3[-1][0] else 0),z+p[1]*k*g+off[1]+tilt[1]*y) for p in P2]
        F=[]; K_=len(R3)
        for b in range(K_-1): F+=[(b*n+j,b*n+n+(j+1)%n,b*n+(j+1)%n) for j in range(n)]+[(b*n+j,b*n+n+j,b*n+n+(j+1)%n) for j in range(n)]
        t=(K_-1)*n; F+=[(t,t+j+1,t+j) for j in range(1,n-1)]; m.add(V,F,mat)
def m_basalt(m):
    r=rng(5); R=.33 if not LO else .6; H={}
    for i in range(-13,14):
        for j in range(-13,14):
            x=(i+j*.5)*R*1.72; z=j*R*1.49; q=math.hypot(x*.93,z*1.05); w=noise([A([x*.55+7]),A([z*.55]),A([0.])],1.)[0]
            if q>3.5+.7*w+r.uniform(-.2,.2): continue
            h=min(8.5*math.exp(-((x+1.1)**2+(z+.8)**2)/4.6),5.7+.5*w)+min(3.6*math.exp(-((x-1.8)**2+(z-.6)**2)/2.2),2.3)+.35+.8*w+(r.uniform(-1.1,-.3) if r.random()<.10 else r.uniform(-.09,.09))
            if h>.3: H[i,j]=(x,z,min(h,6.7))
    for (i,j),(x,z,h) in H.items():   # 隣に隠れる下の部分は作らない
        nb=[H.get((i+a,j+b),(0,0,-.5))[2] for a,b in((1,0),(-1,0),(0,1),(0,-1),(1,-1),(-1,1))]; y0=max(-.6,min(min(nb)-.35,h-.5)); hexcol(m,x,z,R,y0,h,r,tilt=(.035,.02))
    for i in range(0 if LO else 7):
        a=r.uniform(-.6,2.6)
        with m.push(Tr(math.cos(a)*3.6,.26,math.sin(a)*3.4),Ry(r.uniform(0,6)),Rx(pi/2+r.uniform(-.15,.15))): hexcol(m,0,0,.4,-.8,r.uniform(.2,.9),r)
    return m,dict(aod=1.8,far=1500,ang=30,rays=28)
def m_pine_dead(m):
    with m.push(Ry(.7)): m.scan('tree_c',(5.6,14,5.8),sink=.02)
    with m.push(Tr(.1,-.15,0)): m.scan('stump_a',(2.6,.75,2.6))
    return m,dict(aod=1.8,rays=28)
def upward(m,frac,n,r,nm='scan:'):
    """枝の外側の点を拾う。垂れ物を付ける所"""
    P_=np.vstack([p for k,p,*_ in m.X if 'tree' in k]); c=P_[:,1]>np.quantile(P_[:,1],frac); q=P_[c]; return q[r.integers(0,len(q),n)]
def m_mangrove(m):
    r=rng(21)
    with m.push(Tr(0,1.75,0)): m.scan('tree_a',(6.4,6.9,6.2),sink=.12)
    N=14
    for i in range(N):   # 支柱根：実物の枝を弧に寝かせて泥へ刺す
        a=2*pi*i/N+r.uniform(-.12,.12); h=r.uniform(1.9,3.0); R=r.uniform(1.5,3.0)
        c,q=math.cos(a),math.sin(a); p=bez([(c*.10,h+.2,q*.10),(c*R*.38,h*.95,q*R*.38),(c*R*.8,h*.45,q*R*.8),(c*R*.97,-.7,q*R*.97)],12); w=r.uniform(.08,.15); m.tube(p,np.linspace(w*1.25,w*.75,12)*(1+.12*np.sin(np.arange(12)*1.9+i)),8,rough=.14,seed=i)
        if i%2==0: k=p[5]; e=a+r.uniform(.5,1.0); m.tube(bez([k,k+A([math.cos(e)*.5,-.25,math.sin(e)*.5]),(k[0]+math.cos(e)*.85,-.6,k[2]+math.sin(e)*.85)],7),[w*.65,w*.6,w*.55,w*.5,w*.5,w*.5,w*.45],7,rough=.12,seed=i+40)
    for q in upward(m,.45,0 if LO else 150,r): moss(m,q,r.uniform(.4,1.7),r.uniform(.05,.14),r)
    if not LO:
        for i in range(30): a=r.uniform(0,6.28); R=r.uniform(1,3.6); x,z=math.cos(a)*R,math.sin(a)*R; m.tube([(x,-.2,z),(x+r.uniform(-.05,.05),r.uniform(.15,.4),z)],[.035,.008],5)   # 気根
    return m,dict(aod=1.8,ang=60,rays=28)
def m_willow(m):
    r=rng(33); m.scan('tree_b',(8.0,8.6,7.8),sink=.02)
    for q in upward(m,.42,90 if LO else 640,r):   # 垂れ枝の幕
        o=A([q[0],0,q[2]]); o=o/max(np.linalg.norm(o),.1); L_=min(q[1]-r.uniform(.3,1.8),r.uniform(2.2,5.2))
        if L_<.8: continue
        s=r.uniform(.12,.4); u=r.uniform(0,pi); w=A([math.cos(u),0,math.sin(u)])*r.uniform(.010,.027)*(5 if LO else 1); b=q+o*s+A([0,-L_*.3,0]); c=q+o*s*1.25+A([r.uniform(-.12,.12),-L_*.68,r.uniform(-.12,.12)]); e=q+o*s*1.3+A([r.uniform(-.2,.2),-L_,r.uniform(-.2,.2)])
        if LO: m.add([q-w*.3,q+w*.3,b+w,b-w,e],[(0,1,2),(0,2,3),(3,2,4),(0,2,1),(0,3,2),(3,4,2)],'thatch')
        else: m.add([q-w*.25,q+w*.25,b+w*.9,b-w,c+w*.7,c-w*.55,e],[(0,1,2),(0,2,3),(3,2,4),(3,4,5),(5,4,6),(0,2,1),(0,3,2),(3,4,2),(3,5,4),(5,6,4)],'thatch')
    return m,dict(aod=1.8,ang=70,rays=28)
def m_root_arch(m):
    r=rng(17)
    for s in(-1,1):   # 倒木のスキャンを束ねて左右から寄せ、頂で組む
        for k,(x0,z0,x1,y1,z1,w) in enumerate(((4.3,.1,-.5,6.9,.1,1.9),(4.75,-1.0,.3,6.5,-.6,1.5),(4.0,1.1,.2,6.2,.7,1.6),(5.0,.6,1.2,7.0,1.0,1.2),(3.75,-.4,.5,5.7,-.9,1.1))):
            mid=A([s*(x0*.93),3.4,(z0+z1)/2*1.1]); a=A([s*x0,-.9,z0]); b=A([s*x1,y1,z1])
            for p,q in((a,mid+(mid-a)*.12),(mid-(b-mid)*.16,b)):
                f,L_=lay(p,q,k*1.3+s)
                with m.push(f,Tr(0,-w*.5,0)): m.scan('trunk_b' if (k+s)%2 else 'trunk_a',(L_*1.05,w,w),near='m')
        with m.push(Tr(s*4.4,-.35,0),Ry(s*1.2)): m.scan('stump_a',(3.6,1.7,4.2),near='m')
        with m.push(Tr(s*4.9,-.3,1.4),Ry(s*2.2)): m.scan('stump_b',(2.8,1.2,2.6),near='m')
    X=np.vstack([p for _,p,*_ in m.X]); q=X[(X[:,1]>3.2)&(np.abs(X[:,0])<4.4)]
    for p in q[r.integers(0,len(q),0 if LO else 150)]: moss(m,p,r.uniform(.4,1.6),r.uniform(.05,.14),r)
    return m,dict(aod=2.,ang=60,rays=28)
def m_cairn(m):
    r=rng(3); y=-.06; i=0
    for R,n in((.62,5),(.52,4),(.42,4),(.34,3),(.0,1),(.0,1),(0,1),(0,1)):
        h=.34 if n>1 else (.34,.27,.22,.17)[i-4]
        for k in range(n):
            a=2*pi*(k+.5*(i%2))/n+r.uniform(-.15,.15); w=(.74 if n>1 else (.86,.66,.5,.36)[i-4])*r.uniform(.9,1.1)
            with m.push(Tr(math.cos(a)*R,y,math.sin(a)*R),Ry(r.uniform(0,6)),Rx(r.uniform(-.07,.07))): m.scan('greyrock' if (i+k)%2 else 'mossrock',(w,h*1.12,w*.82),sel=i*3+k,near='m')
        y+=h*.88; i+=1
    for s in(-1,1): m.tube(bez([(s*.03,y-.04,0),(s*.22,y+.10,.02),(s*.42,y+.26,.0),(s*.40,y+.44,-.05)],12),np.linspace(.055,.008,12),10,'bone',rough=.05,up=(0,0,1))
    m.beam((.55,-.2,.6),(.72,1.75,.66),.05,.05,'plank',j=.01,ch=.008); m.sheet(lambda u,v: A([.70-.42*u+.03*math.sin(v*6),1.62-.5*v-.18*u*u,.66+.10*math.sin(u*7+v*2)]),8,8,'cloth',.01,lambda u,v: not(u>.7 and v>.6))
    return m,dict(aod=.7,ang=50)
def m_campfire(m):
    r=rng(8); m.scan('firepit',(1.75,.42,1.75),sink=.08)
    for i in range(7):
        a=i*.9+.3; f,L_=lay((math.cos(a)*.55,.06,math.sin(a)*.55),(-math.cos(a)*.16,.56+.05*(i%3),-math.sin(a)*.16),i)
        with m.push(f,Tr(0,-.05,0)): m.scan('trunk_a',(L_,.10,.10),near=1)
    return m,dict(aod=.6,ang=50)
def m_door_leaf(m):
    m.push(Tr(.755,0,0)); m.scan('doorleaf',(1.49,4.25,.26)); m.S.pop()
    for y in(.5,1.9,3.1): m.tube([(0,y-.12,0),(0,y+.12,0)],.04,10,'iron')
    return m,dict(aod=.5)
def m_door(m):
    m.push(Tr(-.75,0,0)); m.scan('doorleaf',(1.49,4.25,.26)); m.S.pop(); m.push(Tr(.75,0,0),Sc(-1,1,1)); m.scan('doorleaf',(1.49,4.25,.26)); m.S.pop(); return m,dict(aod=.5)
def m_statue(m):
    m.box((0,.18,0),(1.16,.34,1.16),'stone',ch=.06,j=.01); m.box((0,1.42,0),(.90,1.0,.90),'stone',ch=.025,j=.006); m.box((0,2.5,0),(1.06,.12,1.06),'stone',ch=.05,j=.008); m.box((0,.62,0),(1.02,.12,1.02),'stone',ch=.05)
    for i in range(0 if LO else 4):
        with m.push(Ry(i*pi/2)): m.ext(rect(-.70,.86,.70,2.26),[lan(x,.94,1.72,.17,5) for x in(-.44,0,.44)],.89,.97,'stone',bev=.018,splay=.02,sd=.03)
    with m.push(Tr(0,2.58,0)): m.scan('queen',(2.3,2.86,2.3))
    return m,dict(aod=1.1,ang=45)
def m_ledge_stairs(m):
    r=rng(15); n=32 if not LO else 6
    for z,y,s,a in((-3.6,-.6,(8.2,5.2,3.6),0),(2.4,1.2,(9.0,7.2,3.6),0)):   # 右の岩壁
        with m.push(Tr(3.1,y,z),Ry(-pi/2)): m.scan('face_a' if z<0 else 'cliff_a',s,near=0 if z<0 else 'm')
    for k,(z,h) in enumerate(((-4.6,1.35),(-2.3,2.6),(.0,3.8),(2.3,4.9),(4.6,5.9))):   # 段の下、左の落ち口の岩肌
        with m.push(Tr(-1.05,-.8,z),Ry(-pi/2)): m.scan(('face_b','face_a')[k%2],(3.6,h,1.9),near='m')
    with m.push(Tr(.1,0,0),Ry(-pi/2)): m.ext(A([(-6,-.9),(6,-.9),(6,5.72),(-6,-.2)]),(),-1.62,.95,'rock',grid=0 if LO else 1.3)
    for i in range(n):
        z=-6+12*(i+.5)/n; y=6*(i+1)/n; x=-1.6
        while x<1.55:
            w=r.uniform(.45,.95) if not LO else 1.6; w=1.7-x if x+2*w>1.2 else w*2
            m.box((x+w/2,y-.15+r.uniform(-.018,.004),z+.03),(w/2-.008,.15,12/n/2+.05),'stone',ch=.03,j=.02,ry=r.uniform(-.025,.025),rz=r.uniform(-.01,.01)); x+=w
    for i in range(0 if LO else 5):
        z=-5+i*2.3; y=(z+6)*.5+1.05; m.tube([(1.75,y,z),(1.50,y+.05,z)],.035,6,'iron')
        if i<4: m.tube(rope((1.50,y+.05,z),(1.50,y+1.2,z+2.3),.22,9),.024,5,'thatch')
    return m,dict(aod=1.8,ang=42,rays=28)
def m_ice_spire(m):
    r=rng(6)
    with m.push(Tr(0,-.4,0),Rz(.06)): m.scan('boulder_a',(3.3,13.2,2.9),mat='ice')
    with m.push(Tr(-1.2,-.4,.7),Rz(.16),Ry(2)): m.scan('boulder_e',(2.1,7.0,2.2),near='m',mat='ice')
    with m.push(Tr(1.4,-.4,-.7),Rz(-.18),Ry(4)): m.scan('boulder_b',(2.0,5.0,1.8),near='m',mat='ice')
    with m.push(Tr(.5,-.4,1.4),Rx(.25),Ry(1)): m.scan('boulder_c',(1.8,3.2,1.7),near='m',mat='ice')
    for i in range(0 if LO else 12): a=r.uniform(0,6.28); R=r.uniform(1.7,2.5); s=r.uniform(.4,1.1); shard(m,(math.cos(a)*R,-.2,math.sin(a)*R),(math.cos(a)*r.uniform(.2,.9),1,math.sin(a)*r.uniform(.2,.9)),s*1.7,s*.42,r)
    with m.push(Tr(0,-.25,0)): m.scan('stump_b',(5.5,1.15,5.4),near='m',mat='snow')
    return m,dict(aod=2.,ang=40,rays=28)
def m_ice_wall(m):
    r=rng(9)
    with m.push(Tr(0,-.4,-.2)): m.scan('cliff_b',(12.6,9.6,3.4),near='m',mat='ice')
    with m.push(Tr(-3.2,-.4,.6)): m.scan('face_a',(6.6,8.2,2.4),mat='ice')
    with m.push(Tr(3.4,-.4,.4)): m.scan('face_b',(6.0,9.0,2.6),near='m',mat='ice')
    for nm,x,s in(('face_b',-3.1,(6.9,8.6,2.2)),('face_a',3.0,(7.0,9.0,2.2))):   # 裏からも見える
        with m.push(Tr(x,-.4,-.9),Ry(pi)): m.scan(nm,s,near='m',mat='ice')
    if not LO:   # つららは、実際に張り出した面の下からだけ下げる
        Q=np.concatenate([v[f-o] for v,f,o in zip(m.V,m.F,np.cumsum([0]+[len(v) for v in m.V[:-1]]))]).reshape(-1,3,3); c=Q.mean(1); n=np.cross(Q[:,1]-Q[:,0],Q[:,2]-Q[:,0]); n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; ok=np.where((n[:,1]<-.12)&(c[:,1]>2.6)&(c[:,1]<9.2)&(n[:,2]>.05)&(np.abs(c[:,0])<6))[0]
        for i,k in enumerate(r.permutation(ok)[:52]):
            x,y0,z=c[k]; L_=min(r.uniform(.35,1.7)*(1.6 if r.random()<.25 else 1),y0-1.2); z+=.02; m.tube([(x,y0+.10,z-.06),(x,y0-L_*.3,z+.02),(x+r.uniform(-.02,.02),y0-L_*.7,z+.03),(x+r.uniform(-.03,.03),y0-L_,z+.03)],[.13,.085,.04,.005],7,'ice',rough=.12,seed=i)
    for x,w in((-3.6,6.2),(3.0,6.8)):
        with m.push(Tr(x,-.3,1.7),Ry(x)): m.scan('stump_b' if x<0 else 'stump_a',(w,1.5,3.4),near='m',mat='snow')
    return m,dict(aod=2.,ang=42,rays=28)
def m_coral_a(m):
    """枝珊瑚：太い二股の枝のスキャンを継ぎ、骨の材で塗る"""
    r=rng(41)
    def br(p,d,L_,w,n):
        d=A(d,float); d/=np.linalg.norm(d); f,_=lay(p,p+d*L_,r.uniform(0,6))
        with m.push(f,Rz(-pi/2),Tr(0,-L_*.5,0)): m.scan('fork_b',(w*1.35,L_*1.08,w),near='m' if n>1 else 1,mat='bone')
        if n:
            e=p+d*L_*.93; a=r.uniform(0,6.28)
            for i in range(2 if n<3 or r.random()<.5 else 3): b=a+pi*i*(1 if n<3 else .67)+r.uniform(-.4,.4); br(e+A([math.cos(b),0,math.sin(b)])*w*.28,d+A([math.cos(b),.25,math.sin(b)])*r.uniform(.45,.75),L_*r.uniform(.72,.9),w*r.uniform(.66,.78),n-1)
    for a,t in((.3,.5),(1.5,.8),(2.7,.55),(3.9,.75),(5.1,.6),(0,.05)): br(A([math.cos(a)*.2,-.1,math.sin(a)*.2]),(math.cos(a)*t,1,math.sin(a)*t),1.05,.44,(3 if t<.7 else 2) if not LO else 1)
    with m.push(Tr(0,-.25,0)): m.scan('boulder_c',(2.2,.7,2.0),near='m')
    return m,dict(aod=1.2,ang=60,rays=24)
def m_coral_b(m):
    r=rng(12)
    with m.push(Tr(0,-.35,0)): m.scan('boulder_d',(4.2,1.15,3.4),near='m')
    for x,z,y,R in((.2,-.4,1.35,1.75),(-.85,.5,.85,1.25),(1.2,.7,1.0,1.05),(-1.1,-.8,1.75,.95),(.9,-1.1,1.95,.7)):   # 卓状
        with m.push(Tr(x,y,z),Ry(x*3),Rx(r.uniform(-.1,.1))): m.scan('slab_a',(R*2,.30,R*1.8),near='m',mat='bone')
        with m.push(Tr(x,0,z)): m.lathe([(.26*R,-.3),(.17*R,y*.35),(.20*R,y*.62),(.42*R,y*.86),(.80*R,y+.06)],16,'bone',wob=.06,seed=int(y*50))
    for i in range(16):   # 筒状
        a=r.uniform(1.7,3.4); R=r.uniform(1.0,2.0); x,z=math.cos(a)*R*.95-.1,math.sin(a)*R*.55+1.1; h=r.uniform(.5,1.3); q=r.uniform(.09,.16)
        with m.push(Tr(x,-.1,z),Rz(r.uniform(-.2,.2)),Rx(r.uniform(-.2,.2))): m.lathe([(q*.75,0),(q*.95,h*.3),(q*.9,h*.6),(q*1.12,h*.95),(q*1.05,h),(q*.72,h*1.01),(q*.5,h*.6),(0,h*.55)],12,'bone',wob=.05,seed=i)
    for x,z in((1.7,-.2),(-1.6,1.1)):
        with m.push(Tr(x,.55,z),Ry(x)): m.scan('lambis',(.42,.16,.24),near='m')
    return m,dict(aod=1.,ang=50,rays=28)
# ───────── 人の跡：小物 ─────────
def DS(n,size,mat,desc,col=(),**k):
    def w(f): D(n,size,mat,desc,col=list(col),**k); K[n]['small']=1; globals()['m_'+n]=f; return f
    return w
def nails(m,P_,s=.011,mat='iron',ax=2):
    """打った釘の頭。ax の軸の外向きに尖る四面だけ"""
    for p in P_:
        p=A(p,float); g=1 if ax==1 else (1 if p[ax]>=0 else -1); a,b=[k for k in range(3) if k!=ax]; V=[]
        for u,w in((-1,-1),(1,-1),(1,1),(-1,1)): q=p.copy(); q[a]+=u*s; q[b]+=w*s; V.append(q)
        t=p.copy(); t[ax]+=g*s*.7; V=A(V+[t]); F=A([(k,(k+1)%4,4) for k in range(4)]); c=np.cross(V[1]-V[0],V[4]-V[0]); mid=(V[0]+V[1])/2-p; F=F if c@mid>0 else F[:,::-1]; m.add(V,F,mat)
def plk(m,h,ch=.005,back=True,mat='plank',j=0,r=None):
    """板一枚。+z が表。表の四辺だけを面取りする"""
    x,y,z=h; q=[(-1,-1),(1,-1),(1,1),(-1,1)]; J=(lambda: 0) if not j else (lambda: r.uniform(-j,j)); V=[(a*x,b*y,-z) for a,b in q]+[(a*x+J(),b*y+J(),z-ch) for a,b in q]+[(a*(x-ch),b*(y-ch),z+J()*.5) for a,b in q]; F=[f for o in(0,4) for k in range(4) for f in((o+k,o+(k+1)%4,o+4+(k+1)%4),(o+k,o+4+(k+1)%4,o+4+k))]+[(8,9,10),(8,10,11)]+([(0,2,1),(0,3,2)] if back else []); m.add(V,F,mat)
def kiko(m,w,h,d,r,lid='shut',n=3,gap=.006,th=.014,miss=(),mat='plank',bat=True):
    """板を打った木箱。w,h,d は外寸。miss=(面,板) は抜けた板。面 0:+z 1:+x 2:-z 3:-x。lid: shut / off(無し)"""
    t=th
    for s in range(4):
        L_,D2=(w,d) if s%2==0 else (d-2*t-.002,w)
        with m.push(Ry(s*pi/2)):
            for i in range(n):
                if (s,i) in miss: continue
                q=(h-t*2)/n; m.S.append(m.S[-1]@Tr(r.uniform(-.004,.004),t*2+q*(i+.5),D2/2-t/2)@Rz(r.uniform(-.008,.008))); plk(m,(L_/2+r.uniform(-.006,.004),q/2-gap/2,t/2),.0045,True,mat,.0015,r); m.S.pop()
    nb=max(3,int(d/.13))
    for i in range(nb): m.box((0,t*1.5,-d/2+d*(i+.5)/nb),(w/2-t,t/2,d/nb/2-gap/2),mat,j=.001)
    if bat:   # 隅の桟と釘
        for sx in(-1,1):
            for sz in(-1,1): m.box((sx*(w/2-t-.018),h/2,sz*(d/2-t-.014)),(.018,h/2-t*.6,.014),mat,j=.001); nails(m,[(sx*(w/2-t-.02),t*2+(h-2*t)/n*(i+.5)+q_,sz*(d/2+.001)) for i in range(n) for q_ in(-.02,.02)],.0055)
        for sz in(-1,1):
            for sx in(-1,1): m.box((sx*(w/2-.10),t*.5,0),(.03,t/2,d/2-.004),mat) if sz>0 else None
    if lid=='shut': lidp(m,w,d,r,h+t/2,t,mat)
def lidp(m,w,d,r,y,t=.014,mat='plank',miss=()):
    n=max(3,int(d/.13))
    for i in range(n):
        if i not in miss: m.S.append(m.S[-1]@Tr(r.uniform(-.004,.004),y,-d/2+d*(i+.5)/n)@Ry(r.uniform(-.006,.006))@Rx(-pi/2)); plk(m,(w/2+.012,d/n/2-.003,t/2),.0045,True,mat,.0012,r); m.S.pop()
    for sx in(-1,1): m.S.append(m.S[-1]@Tr(sx*(w/2-.09),y+t*.95,0)@Rx(-pi/2)); plk(m,(.028,d/2-.01,t*.45),.0045,False,mat); m.S.pop(); nails(m,[(sx*(w/2-.09)+a,y+t*1.45,-d/2+d*(i+.5)/n) for i in range(n) if i not in miss for a in(-.012,.012)],.0055,ax=1)
def straw(m,c,rx,rz,n,r,L_=.22,h=.05,mat='thatch'):
    for i in range(n):
        a=r.uniform(0,2*pi); q=math.sqrt(r.random()); x,z=c[0]+math.cos(a)*rx*q,c[2]+math.sin(a)*rz*q; b=r.uniform(0,pi); l=L_*r.uniform(.5,1.1); y=c[1]+r.uniform(0,h); dx,dz=math.cos(b)*l/2,math.sin(b)*l/2; w=.006; V=A([(x-dx-dz*.03,y,z-dz),(x+dx,y+r.uniform(-.02,.05),z+dz),(x-dz/l*w,y+w*1.4,z+dx/l*w),(x+dz/l*w,y+w*1.4,z-dx/l*w)]); F=A([(0,2,1),(0,1,3),(0,3,2),(1,2,3)]); m.add(V,F if np.cross(V[2]-V[0],V[1]-V[0])@(V[3]-V[0])<0 else F[:,::-1],mat)
def mound(m,rx,rz,h,mat,seed=0,n=22,k=5):
    """粉や土の山。安息角でふもとが広がる"""
    r=rng(seed); w=[1+.16*math.sin(3*i/n*2*pi+seed)+r.uniform(-.06,.06) for i in range(n)]; V=[(0,h,0)]
    for a in range(1,k+1): t=a/k; V+=[(math.cos(2*pi*j/n)*rx*t*w[j],h*(1-t)**1.25*(1+r.uniform(-.06,.06))-(.02 if a==k else 0),math.sin(2*pi*j/n)*rz*t*w[j]) for j in range(n)]
    F=[(0,1+(j+1)%n,1+j) for j in range(n)]+[f for a in range(k-1) for j in range(n) for p,q in [(1+a*n+j,1+a*n+(j+1)%n)] for f in((p,q,q+n),(p,q+n,p+n))]; m.add(V,F,mat)
def sack(m,L_,W,H,seed,mat='burlap',neck=.14,open_=False,sag=.35,n=20,k=9):
    """中身の重みで底が広がった袋。立てて口を縛る / 口を開ける。原点は底の中心"""
    r=rng(seed); ph=r.uniform(0,6.28,4); V=[];F=[]; rows=[]
    prof=[(0,.0),(.78,.012),(.97,.10),(1.03,.26),(1.0,.45),(.93,.62),(.80,.77),(.55,.88),(neck/ W*2,.945)]+([(neck/W*2.6,1.0),(neck/W*3.3,1.05),(neck/W*2.4,1.03),(neck/W*1.1,.965),(.01,.955)] if not open_ else [])
    if open_: prof=prof[:6]+[(.93,.655),(1.05,.625),(1.07,.70),(1.03,.79),(.96,.815),(.89,.79),(.85,.70),(.82,.58)]
    for i,(a,y) in enumerate(prof):
        for j in range(n):
            t=2*pi*j/n; f=1+(.045*math.sin(5*t+ph[0]+y*4)+.03*math.sin(11*t+ph[1]))*min(1,y*3)*(1.8 if .75<y<.96 and not open_ and a>.1 else 1)+.05*math.sin(2*t+ph[2]); sq=(abs(math.cos(t))**3.2+abs(math.sin(t))**3.2)**(-1/3.2) if y<.7 else 1; V.append((math.cos(t)*a*L_/2*f*sq+.03*math.sin(ph[3])*y*L_,y*H+(.012*math.sin(3*t+ph[1]) if y>.6 else 0),math.sin(t)*a*W/2*f*sq))
    for i in range(len(prof)-1):
        for j in range(n): p,q=i*n+j,i*n+(j+1)%n; F+=[(p,q+n,q),(p,p+n,q+n)]
    m.add(V,F,mat)
    if not open_: m.tube([(.03*math.sin(ph[3])*.945*L_+math.cos(t)*neck*.56*L_/W,.945*H,math.sin(t)*neck*.56) for t in np.arange(8)/8*2*pi],.009,5,'thatch',closed=True)
    m.tube([(L_*.0,H*.02,W*.49),(L_*.02,H*.3,W*.525),(L_*.0,H*.6,W*.475)],.004,3,'thatch') if not open_ else None
def pot(m,prof,n=22,mat='clay',th=.012,cut=None,seed=0,a0=0,a1=2*pi):
    """ろくろ物。cut(角度)->残る高さ で割れる"""
    P_=A(prof,float); inn=P_[::-1].copy(); inn[:,0]=np.maximum(inn[:,0]-th,.004); inn[-1,1]+=th
    if cut is None and P_[:,0].max()>1.18*P_[-1,0]: inn=np.vstack([inn[inn[:,1]>P_[-1,1]*.72],[(.004,P_[-1,1]*.70)]])
    if cut is None: m.lathe(np.vstack([P_,inn]),n,mat,a0=a0,a1=a1); return
    H=P_[:,1]; V=[];F=[]; k=len(P_); r=rng(seed); C_=[cut(2*pi*j/n)+r.uniform(-.03,.03)*H.max() for j in range(n)]
    for side in(0,1):
        for i in range(k):
            for j in range(n): y=min(H[i],C_[j]); R=np.interp(y,H,P_[:,0])-(th if side else 0); a=2*pi*j/n; V.append((math.sin(a)*max(R,.004),y+(th if side and i==0 else 0),math.cos(a)*max(R,.004)))
    N=k*n
    for i in range(k-1):
        for j in range(n): p,q=i*n+j,i*n+(j+1)%n; F+=[(p,q,q+n),(p,q+n,p+n),(N+p,N+q+n,N+q),(N+p,N+p+n,N+q+n)]
    t=(k-1)*n; F+=[f for j in range(n) for f in((t+j,t+(j+1)%n,N+t+(j+1)%n),(t+j,N+t+(j+1)%n,N+t+j))]; m.add(V,F,mat)
def sherd(m,R,w,h,mat='clay',th=.012,seed=0):
    """反りのある破片。地面に伏せて置く。原点は中心の下"""
    r=rng(seed); a=w/R/2; n=4; o=[(-a,-h/2*r.uniform(.4,1)),(0,-h/2*r.uniform(.7,1.1)),(a,-h/2*r.uniform(.2,1)),(a*r.uniform(.6,1),h/2*r.uniform(.3,1)),(a*r.uniform(-.3,.3),h/2),(-a*r.uniform(.5,1),h/2*r.uniform(.2,.9))]; O=[(R*math.sin(t),R*math.cos(t)-R*math.cos(a)+th*.5,z) for t,z in o]; I=[((R-th)*math.sin(t),(R-th)*math.cos(t)-R*math.cos(a)+th*.5,z) for t,z in o]; k=len(o); V=O+I+[(0,R-R*math.cos(a)+th*.5,0),(0,R-th-R*math.cos(a)+th*.5,0)]; F=[(2*k,i,(i+1)%k) for i in range(k)]+[(2*k+1,k+(i+1)%k,k+i) for i in range(k)]+[f for i in range(k) for f in((i,k+i,k+(i+1)%k),(i,k+(i+1)%k,(i+1)%k))]
    q=np.cross(A(V[0])-A(V[2*k]),A(V[1])-A(V[2*k])); F=F if q[1]>0 else [f[::-1] for f in F]; m.add(V,F,mat)
def coil(m,R,r0,turns,lay_=1,mat='thatch',seed=0,n=7,seg=14,tail=None,step=.92):
    """平たく巻いた綱。lay_ は段"""
    r=rng(seed); P_=[]
    for l in range(lay_):
        K_=int(turns*seg)
        for i in range(K_+1): t=i/seg; q=R-(t if l%2==0 else turns-t)*r0*2*step; a=(t+l*turns)*2*pi; P_.append((math.cos(a)*q*(1+.03*math.sin(a*2+seed)),r0+l*r0*1.75+r.uniform(-.1,.1)*r0,math.sin(a)*q))
    if tail: P_+=list(tail)
    m.tube(P_,r0,n,mat,rough=.05,seed=seed)
def lashing(m,c,ax,R,w,n=3,r0=.008,mat='thatch'):
    """巻き締めた縄。c 中心、ax 0/1/2 の向きの棒を巻く"""
    P_=[]
    for i in range(n*8+1): a=i/8*2*pi; q=[math.cos(a)*R,math.sin(a)*R]; q.insert(ax,-w/2+w*i/(n*8)); P_.append(A(c)+A(q))
    m.tube(P_,r0,5,mat)
def cockle(m,s,mat='shell',n=9):
    """二枚貝の片方。膨らんだ側が上。縁は表裏で共有する"""
    k=3 if n>7 else 2; V=[(0,.02*s,-.42*s)]
    for a in range(1,k+1):
        t=a/k
        for j in range(n): b=(-1.15+2.3*j/(n-1)); q=s*.95*t*(1-.10*abs(b)**2)*(1+(.035 if j%2 else 0)); V.append((math.sin(b)*q*.92,s*.34*math.sin(min(1,(1-t)*1.25)*pi/2)*(1-.25*b*b)+(.012*s if j%2 else 0),-.42*s+math.cos(b)*q))
    F=[(0,1+j,2+j) for j in range(n-1)]+[f for a in range(k-1) for j in range(n-1) for p in(1+a*n+j,) for f in((p,p+n,p+n+1),(p,p+n+1,p+1))]; V=A(V); m.add(V,F,mat); W=V.copy()
    for a in range(k-1): W[1+a*n+1:1+a*n+n-1,1]*=.72
    m.add(W,[f[::-1] for f in F],mat)
def fishd(m,L_,seed=0,open_=False,mat='fish'):
    """干した魚。頭が +x。open_ は開き"""
    r=rng(seed); n=7; V=[];F=[]; xs=A([-.5,-.38,-.16,.10,.32,.44,.5]); hs=[.17,.055,.17,.22,.20,.13,.03]; ws=[.012,.022,.07,.085,.08,.06,.02]
    if open_: ws=[.10,.06,.24,.30,.24,.15,.05]; hs=[.01,.014,.03,.03,.035,.03,.01]
    for i,x in enumerate(xs):
        c=.05*math.sin(x*5+seed)
        for j in range(n-1): a=2*pi*j/(n-1); V.append((x*L_,(math.sin(a)*hs[i]*.5+(.02 if open_ else 0))*L_,(math.cos(a)*ws[i]*.5+c)*L_))
    k=n-1
    for i in range(6):
        for j in range(k): p,q=i*k+j,i*k+(j+1)%k; F+=[(p,p+k,q+k),(p,q+k,q)]
    F+=[(0,j,j+1) for j in range(1,k-1)]+[(6*k,6*k+j+1,6*k+j) for j in range(1,k-1)]; m.add(V,F,mat)
def flat(m,p,h,mat,ch=.004,**k): m.box(p,h,mat,ch=ch,**k)
def drape(m,x0,x1,z0,z1,top,mat,nu=12,nv=12,seed=0,fold=.02,th=.008,keep=None):
    """物の上に掛けた布。top(x,z)->支える高さ"""
    r=rng(seed); ph=r.uniform(0,6.28,4)
    def f(u,v): x=x0+(x1-x0)*u; z=z0+(z1-z0)*v; return A([x+fold*math.sin(v*17+ph[0]),top(x,z)+fold*(math.sin(u*15+v*6+ph[1])*.5+math.sin(v*19+ph[2])*.4+1),z+fold*math.sin(u*14+ph[3])])
    m.sheet(f,nu,nv,mat,th,keep)
def handle(m,p,w,h,r0=.012,mat='thatch',ax=0,n=7):
    t=np.linspace(0,pi,n); m.tube([(p[0]+(w*math.cos(a) if ax==0 else 0),p[1]+h*math.sin(a),p[2]+(w*math.cos(a) if ax else 0)) for a in t],r0,6,mat)
def bucketw(m,R0,R1,h,mat='plank',hoop='iron',water=None):
    m.lathe([(0,.0),(R0,.0),(R1,h),(R1-.016,h),(R0-.012,.03),(0,.03)],20,mat)
    for y in(.18,.78): q=R0+(R1-R0)*y; m.lathe([(q-.002,h*y-.014),(q+.006,h*y-.013),(q+.006,h*y+.013),(q-.002,h*y+.014)],20,hoop)
    for i in range(10): a=2*pi*i/10; q=(R0+R1)/2+.0012; m.beam((math.sin(a)*(R0+.001),.01,math.cos(a)*(R0+.001)),(math.sin(a)*(R1+.001),h*.99,math.cos(a)*(R1+.001)),.004,.002,mat)
def oar(m,L_,brk=None,mat='greywood'):
    """櫂。+z が水かき。brk は残る長さの割合"""
    e=L_*(brk or 1); m.tube([(0,0,z) for z in np.linspace(0,min(e,L_*.70),5)],[.021,.024,.026,.025,.024],8,mat)
    if e>L_*.72:
        with m.push(Rx(pi/2)): m.ext(A([(-.022,L_*.66),(.022,L_*.66),(.075,L_*.78),(.082,L_*.97),(.05,L_),(-.05,L_),(-.082,L_*.97),(-.075,L_*.78)]),(),-.009,.009,mat,bev=.006)
    if brk:   # ささくれ
        r=rng(int(brk*97))
        for i in range(5): a=i*1.3; m.tube([(math.cos(a)*.012,math.sin(a)*.012,e-.05),(math.cos(a)*.014,math.sin(a)*.014,e+r.uniform(.03,.16))],[.010,.001],4,mat)
def candle(m,p,h,r0=.022,seed=0):
    r=rng(seed+3); x,y,z=p; 
    with m.push(Tr(x,y,z)): m.lathe([(r0*1.9,0),(r0*1.3,.012),(r0,.03),(r0*.95,h),(r0*.7,h+.006),(0,h-.006)],8,'wax',wob=.07,seed=seed); m.tube([(0,h-.01,0),(.003,h+.018,.002)],.0018,3,'iron')
    for i in range(2): a=r.uniform(0,6.28); q=h*r.uniform(.4,.9); m.tube([(x+math.cos(a)*r0,y+h*.98,z+math.sin(a)*r0),(x+math.cos(a)*r0*1.08,y+h-q*.6,z+math.sin(a)*r0*1.08),(x+math.cos(a)*r0*1.1,y+h-q,z+math.sin(a)*r0*1.1)],[.004,.005,.0065],3,'wax')
# 木箱と樽（作り直し。形・中身・壊れ方がすべて違う）
@DS('crates',(1.9,1.35,1.5),'timber','きちんと積んだ板の荷箱三つと縄で縛った一つ。釘・桟・蓋あり',[B(-.35,-.1,.62,.42,1.3),B(.62,.12,.33,.36,.62)])
def _(m):
    r=rng(1); m.gs=.9
    with m.push(Tr(-.36,0,-.08),Ry(.06)): kiko(m,1.12,.62,.72,r)
    with m.push(Tr(-.46,.652,-.10),Ry(-.09)): kiko(m,.78,.50,.60,r,n=2)
    with m.push(Tr(.62,0,.14),Ry(.34)):
        kiko(m,.58,.56,.58,r)
        for a in(0,1):
            with m.push(Ry(a*pi/2)): m.tube([(-.305,.0,0),(-.31,.3,.004),(-.30,.592,0),(0,.600,0),(.30,.592,0),(.31,.3,-.004),(.305,.0,0)],.010,6,'thatch')
        m.rubble((0,.615,0),.028,10,'thatch',seed=2)
    return m,dict(aod=.5)
@DS('crate_open',(1.6,.75,1.3),'timber','蓋を外して立て掛けた空箱。藁の緩衝材だけが残り、外へこぼれている',[B(-.2,0,.48,.36,.55)])
def _(m):
    r=rng(2); m.gs=.9
    with m.push(Tr(-.2,0,0),Ry(.12)): kiko(m,.92,.54,.68,r,lid='off'); straw(m,(0,.10,0),.38,.27,46,r,.26,.12)
    with m.push(Tr(.44,.30,.30),Ry(1.02),Rx(-1.10)): lidp(m,.92,.68,r,0)
    straw(m,(-.1,.01,.5),.42,.22,30,r); m.tube([(.0,.012,.62),(.12,.03,.55)],.004,4,'iron'); return m,dict(aod=.45)
@DS('crate_smashed',(1.7,.45,1.5),'timber','踏み抜かれて開いた箱。二面が外へ倒れ、板と曲がった釘が散る',[B(-.1,0,.42,.3,.35)])
def _(m):
    r=rng(3); m.gs=.9
    with m.push(Tr(-.1,0,0),Ry(-.2),Rz(.05)): kiko(m,.95,.56,.66,r,lid='off',miss=((0,0),(0,1),(0,2),(1,1),(1,2),(2,2)))
    for x,z,a,l in((.15,.62,.1,.46),(.22,.80,.35,.44),(-.35,.66,-.25,.47),(.70,.05,1.2,.32),(.78,.3,1.7,.30),(-.75,-.3,.8,.3)): m.box((x,.02+r.uniform(0,.03),z),(l,.008,.075),'plank',ch=.004,ry=a,rz=r.uniform(-.06,.06),rx=r.uniform(-.08,.08),j=.004)
    for i in range(6): a=r.uniform(0,6.28); x,z=r.uniform(-.7,.8),r.uniform(.3,.9); m.tube([(x,.03,z),(x+math.cos(a)*.03,.05,z+math.sin(a)*.03),(x+math.cos(a)*.05,.035,z+math.sin(a)*.06)],.0035,4,'iron')
    for x,z,a in((.5,.55,.7),(-.55,.4,2.)): m.beam((x,.02,z),(x+math.cos(a)*.3,.10,z+math.sin(a)*.12),.036,.028,'plank')
    return m,dict(aod=.4)
@DS('crate_trays',(1.15,.72,.8),'timber','浅い魚箱を互い違いに積んだもの。上の二段に干した魚が残る',[B(0,0,.5,.34,.6)])
def _(m):
    r=rng(4); m.gs=.9
    for i in range(5):
        with m.push(Tr(r.uniform(-.04,.04),i*.135,r.uniform(-.03,.03)),Ry(r.uniform(-.10,.10)+(.0 if i<4 else .28))):
            kiko(m,.96,.128,.62,r,lid='off',n=1,bat=False,th=.012,mat='greywood')
            for sx in(-1,1): m.box((sx*.35,.10,.318),(.05,.012,.004),'iron')
            if i>=3:
                for k in range(7 if i==3 else 5):
                    with m.push(Tr(-.32+.11*k+r.uniform(-.02,.02),.045,r.uniform(-.05,.05)),Ry(pi/2+r.uniform(-.25,.25)),Rx(1.35)): fishd(m,.42,seed=k+i*9)
    return m,dict(aod=.4)
@DS('crate_coffer',(1.25,.62,.7),'timber','鉄の帯を巻いた長櫃。閉じて、錠が下りている',[B(0,0,.56,.28,.52)])
def _(m):
    r=rng(5); m.gs=.9; kiko(m,1.10,.42,.54,r,lid='x',n=2,bat=False,mat='tarwood')
    V=[(math.sin(a)*.27,math.cos(a)*.13) for a in np.linspace(-pi/2,pi/2,9)]
    for a,b in zip(V[:-1],V[1:]): m.beam((-.555,.425+(a[1]+b[1])/2,(a[0]+b[0])/2),(.555,.425+(a[1]+b[1])/2,(a[0]+b[0])/2),math.hypot(a[0]-b[0],a[1]-b[1])-.004,.018,'tarwood',up=(0,math.cos((a[0]+b[0])*2.4),math.sin((a[0]+b[0])*2.9)),ch=.003)
    for x in(-.55,.55): m.push(Tr(x,0,0),Ry(pi/2)) and (m.ext(A([(-.268,.42),(.268,.42)]+[(p,.42+q) for p,q in V[::-1][1:-1]]),(),-.012,.012,'tarwood'),m.S.pop())
    for x in(-.40,0,.40):
        m.tube([(x,.02,.274),(x,.42,.276)]+[(x,.425+q*1.06,p*1.03) for p,q in V[::-1]]+[(x,.42,-.276),(x,.02,-.274)],.017,4,'iron',flat=.30,up=(0,0,1),twist=0); nails(m,[(x,y,.283) for y in(.08,.2,.34)],.007)
    m.box((0,.38,.288),(.055,.07,.012),'iron',ch=.004); m.tube([(-.028,.36,.31),(-.028,.40,.312),(0,.425,.312),(.028,.40,.312),(.028,.36,.31)],.007,6,'iron'); m.box((0,.325,.31),(.042,.038,.014),'iron',ch=.006)
    for s in(-1,1): m.tube([(s*.565,.30,-.07),(s*.60,.24,-.06),(s*.60,.24,.06),(s*.565,.30,.07)],.009,6,'iron')
    return m,dict(aod=.4)
@DS('barrels',(1.7,.95,1.1),'timber','樽が二つ。一つは立ち、一つは転がって栓が抜けている',[C(-.4,-.1,.33,.9),B(.45,.15,.42,.3,.6)])
def _(m):
    m.push(Tr(-.42,0,-.12),Ry(.4)); m.scan('barrel',(.66,.88,.66)); m.S.pop(); m.push(Tr(.42,.30,.18),Ry(1.1),Rx(pi/2),Tr(0,-.43,0)); m.scan('barrel',(.62,.86,.62),near='m'); m.S.pop()
    m.push(Tr(.5,.01,.72),Rz(1.4)) and (m.lathe([(0,0),(.022,0),(.028,.05),(0,.052)],8,'plank'),m.S.pop()); return m,dict(aod=.5)
@DS('barrel_burst',(1.6,.5,1.5),'timber','箍が外れて開いた樽。側板が花のように倒れ、鉄の輪が二つ',[C(0,0,.35,.3)])
def _(m):
    r=rng(7); m.gs=1.
    for i in range(16):
        a=2*pi*i/16+r.uniform(-.06,.06); t=r.uniform(1.15,1.5) if i not in(3,4,5,11) else r.uniform(.25,.5); R=.24
        with m.push(Ry(a),Tr(0,.02,R),Rx(t)):
            L_=.84; P_=[(-.045,0),(.045,0),(.062,L_*.3),(.066,L_*.5),(.062,L_*.7),(.045,L_),(-.045,L_),(-.062,L_*.7),(-.066,L_*.5),(-.062,L_*.3)]; V=[];F=[]
            for z in(-.010,.010): V+=[(x,y,z+.07*math.sin(y/L_*pi)) for x,y in P_]
            k=10; F+=[(0+k,1+k,2+k),(0+k,2+k,9+k),(9+k,2+k,3+k),(9+k,3+k,8+k),(8+k,3+k,4+k),(8+k,4+k,7+k),(7+k,4+k,5+k),(7+k,5+k,6+k)]; F+=[(a_-k,c-k,b-k) for a_,b,c in F[:8]]; F+=[f for j in range(k) for f in((j,(j+1)%k,(j+1)%k+k),(j,(j+1)%k+k,j+k))]; m.add(V,F,'plank',g=1)
    m.lathe([(0,.0),(.235,.0),(.235,.024),(0,.024)],18,'plank')
    for x,z,R,t in((.45,.3,.33,.15),(-.3,.5,.29,.1)): m.push(Tr(x,.03,z),Rx(t)); m.lathe([(R-.002,-.018),(R+.003,-.018),(R+.003,.018),(R-.002,.018),(R-.002,-.018)],24,'iron'); m.S.pop()
    return m,dict(aod=.4)
@DS('bucket_over',(.75,.4,.6),'timber','伏せた桶と、その上に置いた柄杓。底に水の輪が残る',[C(-.1,0,.2,.33)])
def _(m):
    m.gs=1.1
    with m.push(Tr(-.10,.33,0),Rx(pi)): bucketw(m,.155,.195,.33)
    with m.push(Tr(-.06,.352,.02),Ry(.5)): pot(m,[(.03,0),(.052,.012),(.062,.045),(.062,.06)],14,'plank',.006); m.tube([(.05,.05,0),(.22,.062,0),(.40,.05,0)],[.009,.008,.010],7,'plank')
    m.tube([(.10,.02,.16),(.2,.012,.2),(.28,.012,.05),(.18,.012,-.08)],.006,5,'thatch'); return m,dict(aod=.3)
@DS('bucket_split',(.8,.32,.7),'timber','横倒しで割れた桶。側板が三枚抜け、つるが外れている',[C(0,0,.2,.28)])
def _(m):
    r=rng(9); m.gs=1.1
    with m.push(Tr(0,.17,0),Ry(.6),Rx(pi/2+.12)):
        n=13
        for i in range(n):
            if i in(3,4,8): continue
            a=2*pi*i/n; m.push(Ry(a)); m.add([(-.036,0,.15),(.036,0,.15),(.045,.32,.19),(-.045,.32,.19),(-.034,0,.137),(.034,0,.137),(.043,.32,.176),(-.043,.32,.176)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'plank',g=1); m.S.pop()
        m.lathe([(0,.02),(.142,.02),(.142,.036),(0,.036)],16,'plank'); m.lathe([(.157,.05),(.163,.05),(.166,.075),(.160,.075),(.157,.05)],22,'iron')
    for x,z,a in((.28,.14,.4),(.34,-.05,1.3),(-.25,.28,2.2)): m.box((x,.012,z),(.16,.006,.036),'plank',ry=a,ch=.003,rz=.05)
    m.tube([(-.3,.01,-.1),(-.34,.02,-.24),(-.22,.012,-.30),(-.08,.01,-.26)],.007,6,'iron'); return m,dict(aod=.3)
# 甕と器
JAR=[(.0,.0),(.13,.0),(.155,.02),(.23,.18),(.268,.36),(.262,.50),(.205,.63),(.135,.70),(.118,.735),(.150,.775),(.152,.79)]
@DS('jar_tall',(.75,.85,.65),'clay','胸の高さの甕。布で蓋をし、縄で縛ってある',[C(-.05,0,.27,.8)])
def _(m):
    with m.push(Tr(-.05,0,0)):
        pot(m,JAR,20); m.lathe([(.0,.835),(.08,.832),(.158,.80),(.170,.765),(.182,.70),(.20,.655)][::-1],22,'linen',wob=.035,seed=2); m.tube([(math.cos(a)*.176,.725+.004*math.sin(a*3),math.sin(a)*.176) for a in np.arange(14)/14*2*pi],.008,6,'thatch',closed=True)
    for s in(-1,1): m.tube([(-.05+s*.235,.55,0),(-.05+s*.30,.58,0),(-.05+s*.29,.66,0),(-.05+s*.17,.665,0)],.018,8,'clay')
    m.rubble((.27,.03,.12),.05,9,'rock',seed=3); return m,dict(aod=.4,ang=50)
@DS('jar_broken',(1.2,.5,1.1),'clay','肩から上が割れ落ちた甕。破片が転がった向きに散り、中の塩が固まっている',[C(-.12,0,.27,.4)])
def _(m):
    r=rng(3)
    with m.push(Tr(-.15,0,0),Rz(-.05)): pot(m,JAR,20,cut=lambda a: .42+.13*math.sin(a+.8)+.05*math.sin(a*3)); m.push(Tr(0,.27,0)); mound(m,.205,.205,.07,'salt',2,16,3); m.S.pop()
    for i in range(11): a=r.normal(.3,.55); d=.30+i*.045; m.push(Tr(-.15+math.cos(a)*d,.0,math.sin(a)*d),Ry(r.uniform(0,6.28)),Rx(r.uniform(-.2,.2)+(pi if i%4==0 else 0)),Tr(0,-.03 if i%4==0 else 0,0)); sherd(m,.24,r.uniform(.07,.2),r.uniform(.07,.19),seed=i); m.S.pop()
    with m.push(Tr(.42,.075,.30),Ry(.7),Rz(pi/2+.1)): m.lathe([(.118,-.03),(.15,.02),(.152,.035),(.138,.035),(.106,-.03),(.118,-.03)],20,'clay')
    return m,dict(aod=.4,ang=50)
@DS('jars_row',(1.35,.62,.6),'clay','背の違う三つの壺。油の垂れた跡、木の栓、伏せた椀の蓋',[B(0,0,.55,.2,.5)])
def _(m):
    with m.push(Tr(-.42,0,.02)): pot(m,[(0,0),(.10,0),(.12,.02),(.165,.15),(.17,.26),(.12,.37),(.06,.41),(.055,.47),(.075,.49)],22,'clay_dark'); m.lathe([(.05,.46),(.055,.505),(.03,.53),(0,.53)],10,'plank'); m.tube([(-.058,.47,0),(-.13,.46,0),(-.165,.38,0),(-.145,.30,0)],.013,8,'clay_dark')
    with m.push(Tr(.03,0,-.04)): pot(m,[(0,0),(.14,0),(.16,.02),(.195,.12),(.19,.24),(.15,.31),(.155,.335)],24,'clay'); m.lathe([(.175,.33),(.16,.375),(.09,.41),(.05,.415),(.05,.43),(0,.43)],22,'clay_dark')
    with m.push(Tr(.45,0,.05),Rz(.04)): pot(m,[(0,0),(.07,0),(.085,.015),(.13,.12),(.135,.33),(.10,.45),(.045,.50),(.042,.56),(.06,.575)],20,'clay'); [m.tube([(s*.12,.38,0),(s*.17,.42,0),(s*.15,.51,0),(s*.04,.535,0)],.011,7,'clay') for s in(-1,1)]
    return m,dict(aod=.35,ang=50)
@DS('pot_bowls',(.95,.3,.75),'clay','地べたの食事の跡。鍋、伏せた椀、割れた皿、匙、魚の骨',[C(-.22,0,.17,.22)])
def _(m):
    r=rng(5)
    with m.push(Tr(-.22,0,-.02)): pot(m,[(0,.01),(.09,0),(.14,.04),(.165,.11),(.16,.18),(.175,.205),(.18,.205)],22,'iron',.008); m.lathe([(0,.10),(.15,.105)][::-1],18,'ash'); [m.tube([(s*.165,.17,-.03),(s*.205,.19,-.02),(s*.205,.19,.02),(s*.165,.17,.03)],.008,6,'iron') for s in(-1,1)]; m.tube([(.02,.10,.02),(.10,.20,.07),(.20,.31,.13)],[.006,.006,.008],6,'plank')
    for x,z,up in((.16,.17,1),(.30,-.12,0),(.02,.29,1)):
        with m.push(Tr(x,0 if up else .062,z),Rx(0 if up else pi)): pot(m,[(0,0),(.028,0),(.032,.01),(.062,.035),(.075,.062)],16,'plank' if x>.1 else 'clay',.006)
    with m.push(Tr(.36,.004,.16)): pot(m,[(0,0),(.05,0),(.095,.016),(.10,.02)],18,'clay',.006,cut=None,a0=.3,a1=4.6)
    for i in range(3): m.push(Tr(.40+.05*i,0,.05-.04*i),Ry(i*1.7)); sherd(m,.15,.05,.05,'clay',.006,i); m.S.pop()
    m.tube([(.12,.01,-.2),(.24,.012,-.24),(.33,.014,-.27)],[.004,.004,.009],6,'plank'); m.tube([(.40,.008,-.02),(.46,.012,.0),(.53,.008,.0)],.0035,5,'bone')
    for k in range(6): m.tube([(.42+k*.016,.01,-.008-.02),(.42+k*.016,.010,.0),(.415+k*.016,.008,.022)],.0014,3,'bone')
    return m,dict(aod=.3,ang=50)
@DS('hearth_pot',(1.0,.95,.95),'rock','三本の杖で吊った鍋と、下の石三つと灰。鍋は傾き、煤で黒い',[C(0,0,.3,.6)],light=[0,.2,0])
def _(m):
    r=rng(6)
    for i in range(3): a=2*pi*i/3+.4; m.tube([(math.cos(a)*.46,-.05,math.sin(a)*.46),(math.cos(a)*.22,.45,math.sin(a)*.22),(-math.cos(a)*.035,1.0+.02*i,-math.sin(a)*.035)],[.017,.016,.012],7,'bark',rough=.1,seed=i)
    lashing(m,(0,.93,0),1,.034,.05,4,.006); chain(m,[(0,.92,0),(0,.58,0)],.018,.005,n=5,sg=7)
    with m.push(Tr(0,.27,0),Rz(.10)): pot(m,[(0,.0),(.07,.0),(.125,.05),(.14,.12),(.125,.18),(.135,.20)],22,'iron',.007); handle(m,(0,.19,0),.132,.125,.006,'iron')
    for i in range(5): a=2*pi*i/5; m.rubble((math.cos(a)*.27,.02,math.sin(a)*.27),r.uniform(.055,.08),18,'rock',seed=i+4)
    m.push(Tr(0,.0,0)); mound(m,.24,.24,.045,'ash',3,18,3); m.S.pop()
    for i in range(5): a=i*1.3; f,L_=lay((math.cos(a)*.05,.05,math.sin(a)*.05),(math.cos(a)*.30,.03,math.sin(a)*.30),i); m.tube([(math.cos(a)*.03,.055,math.sin(a)*.03),(math.cos(a)*r.uniform(.2,.32),.035,math.sin(a)*.27)],[.016,.02],7,'tarwood',rough=.15,seed=i)
    return m,dict(aod=.4,ang=48)
# 網・帆・綱・櫂
@DS('net_half',(1.7,1.0,.8),'timber','編みかけの網。枠に掛かった半分と、膝の高さから垂れた糸、編み針と糸玉、低い腰掛け',[B(0,-.1,.75,.1,.95),C(.25,.42,.16,.3)])
def _(m):
    r=rng(7); m.gs=1.
    for x in(-.75,.75): m.tube([(x,-.12,-.1),(x*.99,.98,-.12)],[.026,.022],8,'plank',rough=.05); m.tube([(x,.02,-.42),(x*.99,.55,-.11)],.016,7,'plank')
    m.tube([(-.82,.93,-.12),(0,.915,-.12),(.82,.93,-.12)],.018,8,'plank')
    n=17; w=1.42
    for i in range(n+1):
        for d in(1,-1):
            for j in range(9):
                a=(i+(j%2)*.5)/n; b=a+d*.5/n
                if not(0<=a<=1 and 0<=b<=1) or j*.062>.50-.30*a+.05*math.sin(a*9): continue
                q=lambda u,k: A([-w/2+w*u,.905-k*.062,-.12+.05*math.sin(k*.35)+.006*math.sin(u*40)]); m.tube([q(a,j),q(b,j+1)],.0026,3,'thatch',cap=False)
    for i in range(5): x=.1+.12*i; m.tube([(x,.60+.04*i,-.08),(x+.03,.35,-.03),(x+r.uniform(-.05,.1),.05,.05+.03*i)],.0024,3,'thatch',cap=False)
    m.push(Tr(-.30,.045,.30)); m.rubble((0,0,0),.055,12,'thatch',seed=4,sq=(1,1,1)); m.S.pop(); m.box((-.12,.012,.34),(.095,.003,.012),'plank',ry=.5,ch=.002); m.tube([(-.28,.03,.30),(-.2,.008,.38),(-.1,.012,.35)],.0024,3,'thatch',cap=False)
    m.push(Tr(.25,0,.42),Ry(.2)); m.box((0,.285,0),(.19,.016,.12),'plank',ch=.006); [m.beam((sx*.15,0,sz*.10),(sx*.12,.28,sz*.075),.03,.03,'plank') for sx in(-1,1) for sz in(-1,1)]; m.S.pop()
    return m,dict(aod=.4)
@DS('canvas_folded',(1.1,.35,.85),'linen','畳んだ帆布。縄で十字に縛り、鳩目の列が見える',[B(0,0,.48,.34,.27)])
def _(m):
    r=rng(8); q=[]; n=7
    for i in range(n):
        y=.018+i*.037; w=.455-.006*i+r.uniform(-.014,.014); g=1 if i%2==0 else -1; q+=[(-g*w,y),(-g*w*.4,y+r.uniform(-.004,.006)),(g*w*.4,y+r.uniform(-.004,.006)),(g*w,y)]+([(g*(w+.018),y+.0185)] if i<n-1 else [])
    q=A(q); f=lambda u,v: (lambda k: A([q[k][0]+.010*math.sin(v*9+k),q[k][1]+.004*math.sin(v*11+k*1.7),(v-.5)*.66*(1-.03*(k//5))+.008*math.sin(k*2.1)]))(int(round(u*(len(q)-1)))); m.sheet(f,len(q)-1,5,'linen',.030)
    for a,l in((0,.50),(1,.35)):
        with m.push(Ry(a*pi/2)): m.tube([(-l,.012,0),(-l*1.01,.12,0),(-l*.97,.262,0),(0,.270,0),(l*.97,.262,0),(l*1.01,.12,0),(l,.012,0)],.010,7,'thatch')
    m.tube([(0,.28,0),(.05,.30,.03),(.09,.285,.0),(.02,.29,-.03),(-.06,.30,.02),(-.11,.275,.06)],.009,6,'thatch')
    for i in range(6): m.push(Tr(-.40+.16*i,.244,.330)); m.tube([(math.cos(a)*.012,math.sin(a)*.012,0) for a in np.arange(7)/7*2*pi],.0035,5,'bronze',closed=True); m.S.pop()
    return m,dict(aod=.3)
@DS('canvas_heap',(1.9,.5,1.6),'linen','下ろしたまま積もった帆。帆桁の折れ端が下に覗く',[C(0,0,.6,.3)])
def _(m):
    top=lambda x,z: max(0,.36*math.exp(-((x+.1)**2/.28+(z)**2/.16))+.20*math.exp(-((x-.45)**2/.12+(z-.2)**2/.10)))+.012
    drape(m,-.9,.9,-.7,.7,top,'linen',20,18,3,.035,.01,lambda u,v: L((u-.5)*1.02,(v-.5)*1.02)<.52+.05*math.sin(u*21)+.05*math.sin(v*17)); m.tube([(-.95,.06,-.45),(0,.10,-.1),(.85,.075,.42)],[.045,.05,.042],9,'greywood',rough=.05); m.tube(rope((.7,.03,-.3),(-.4,.03,.75),-.0,7)+A([0,.02,0]),.010,6,'thatch'); return m,dict(aod=.4,ang=70)
@DS('rope_coil',(.8,.25,.75),'thatch','船乗りの手で巻いた太綱。端がほどけている',[C(0,0,.33,.2)])
def _(m): [m.tube([(math.cos(a)*.316,.024+.042*l,math.sin(a)*.316) for a in np.arange(15)/15*2*pi],.024,7,'thatch',closed=True,rough=.05,seed=l) for l in(0,1)]; m.push(Tr(0,.084,0)); coil(m,.34,.024,4,1,seed=1,tail=[(.10,.03,-.05),(.0,.055,-.12),(-.14,.06,-.20),(-.31,.05,-.30),(-.40,-.02,-.33),(-.46,-.062,-.22)]); m.S.pop(); [m.tube([(-.46,.022,-.22),(-.48+.02*i,.012,-.13+.01*i)],[.008,.002],4,'thatch') for i in range(-1,3)]; return m,dict(aod=.25,ang=60)
@DS('rope_tangle',(1.3,.18,1.1),'thatch','ほどけて絡まった細綱。途中に割れた木の滑車',[])
def _(m):
    r=rng(10); t=np.linspace(0,1,110); P_=np.stack([.50*np.sin(t*23+1)*(.5+.5*np.sin(t*5))+.12*np.sin(t*61),.018+.05*np.abs(np.sin(t*37))*np.sin(t*pi),.42*np.cos(t*17)*(.55+.45*np.cos(t*7))],1); m.tube(P_,.012,6,'thatch',rough=.05)
    with m.push(Tr(.28,.05,.12),Ry(.6),Rx(1.35)): m.ext(A([(-.045,-.08),(.045,-.08),(.06,0),(.045,.085),(-.045,.085),(-.06,0)]),[circ(0,0,.018,10)],-.03,-.012,'plank',bev=.008); m.ext(A([(-.045,-.08),(.045,-.08),(.06,0),(.045,.085),(-.045,.085),(-.06,0)]),[circ(0,0,.018,10)],.012,.03,'plank',bev=.008); m.push(Rx(pi/2)); m.lathe([(0,-.010),(.05,-.010),(.042,0),(.05,.010),(0,.010)],16,'iron'); m.S.pop()
    return m,dict(aod=.2,ang=60)
@DS('oar_broken',(2.0,.15,.5),'timber_grey','水かきの手前で折れた櫂。二つの切れ端が離れて落ちている',[])
def _(m):
    with m.push(Tr(-.95,.03,.10),Ry(pi/2-.08)): oar(m,2.4,.42)
    with m.push(Tr(1.05,.03,-.12),Ry(-pi/2+.22),Rz(.3)): m.push(Tr(0,0,-1.3)); m.tube([(0,0,1.42),(0,0,1.65)],.024,8,'greywood'); m.push(Rx(pi/2)); m.ext(A([(-.022,1.58),(.022,1.58),(.075,1.87),(.082,2.33),(.05,2.4),(-.05,2.4),(-.082,2.33),(-.075,1.87)]),(),-.009,.009,'greywood',bev=.006); m.S.pop(); m.S.pop(); [m.tube([(.01*math.cos(i*1.4),.01*math.sin(i*1.4),.14),(.012*math.cos(i*1.4),.012*math.sin(i*1.4),.14-.04-.02*i)],[.01,.001],4,'greywood') for i in range(5)]
    return m,dict(aod=.2)
@DS('oars_lean',(1.1,2.3,.7),'timber_grey','杭に縛って立てた三本の櫂。一本だけ新しい木',[C(0,0,.14,2.)])
def _(m):
    m.tube([(0,-.3,0),(.02,1.35,.01)],[.06,.052],9,'bark',rough=.09)
    for i,(x,t,k) in enumerate(((-.10,.08,1.),(.09,-.10,1.05),(.01,.015,.96))): m.push(Tr(x*2.6,0,.09+.03*i),Rz(t*1.35),Rx(-pi/2+.02*i)); oar(m,2.25*k,None,'greywood' if i!=1 else 'plank'); m.S.pop()
    lashing(m,(0,1.12,.06),1,.10,.07,4,.009); return m,dict(aod=.4)
# 寝床
@DS('bed_straw',(2.1,.35,1.1),'thatch','藁の寝床。毛布が片側へめくられ、枕の丸太に頭の跡',[])
def _(m):
    r=rng(12); m.push(Tr(0,-.02,0)); mound(m,1.0,.5,.16,'thatch',5,26,4); m.S.pop(); straw(m,(0,.08,0),.95,.48,90,r,.34,.05)
    top=lambda x,z: .15*max(0,1-(x/1.05)**2-(z/.55)**2)+.03; drape(m,-.85,.35,-.42,.62,top,'dyed',14,12,4,.022,.012,lambda u,v: not(u>.75 and v<.45)); m.tube([(.62,.14,-.32),(.66,.15,0),(.63,.14,.33)],[.075,.07,.077],10,'bark',rough=.06); return m,dict(aod=.35,ang=60)
@DS('bed_plank',(2.0,.55,.9),'timber','板の寝台。敷き藁はなく、中央の板だけ擦れて低い。下に包みが一つ',[B(0,0,.95,.4,.42)])
def _(m):
    r=rng(13); m.gs=.8
    for i in range(6): m.box((0,.40-(.012 if i in(2,3) else 0),-.36+.145*i),(.94,.014,.068),'plank',ch=.005,rz=r.uniform(-.004,.004),j=.003)
    for x in(-.86,.86):
        m.beam((x,.365,-.42),(x,.365,.42),.05,.055,'plank')
        for z in(-.38,.38): m.beam((x,0,z),(x,.40,z),.058,.058,'plank',ch=.006)
    m.box((-.93,.52,0),(.016,.11,.40),'plank',ch=.006); m.push(Tr(.35,0,.05)); sack(m,.42,.30,.26,5,'linen',.07); m.S.pop(); return m,dict(aod=.4)
@DS('bedroll',(.75,.28,.35),'burlap','丸めて革紐で留めた寝具',[B(0,0,.3,.12,.22)])
def _(m):
    n=46
    t=np.linspace(0,1,n); R=.03+.085*t; a=t*2*pi*4.2; Y=.118+np.sin(a)*R; Z=np.cos(a)*R; V=[(x+.012*math.sin(i*.7)*(1 if x>0 else -1),Y[i],Z[i]) for x in(-.30,.30) for i in range(n)]+[(x+.012*math.sin(i*.7)*(1 if x>0 else -1),.118+math.sin(a[i])*(R[i]-.011),math.cos(a[i])*(R[i]-.011)) for x in(-.30,.30) for i in range(n)]
    F=[f for i in range(n-1) for f in((i,i+1,n+i+1),(i,n+i+1,n+i),(2*n+i,3*n+i+1,2*n+i+1),(2*n+i,3*n+i,3*n+i+1),(i,2*n+i+1,i+1),(i,2*n+i,2*n+i+1),(n+i,n+i+1,3*n+i+1),(n+i,3*n+i+1,3*n+i))]; m.add(V,[q[::-1] for q in F],'burlap')
    for x in(-.17,.17): m.tube([(x,.118+math.sin(b)*.122,math.cos(b)*.122) for b in np.arange(16)/16*2*pi],.011,5,'leather',closed=True,flat=.35,up=(1,0,0)); m.box((x,.20,.095),(.014,.012,.010),'bronze',ch=.003)
    return m,dict(aod=.25,ang=45)
@DS('shoe_one',(.34,.16,.16),'leather','片方だけの靴。踵が踏まれ、紐がほどけている',[])
def _(m):
    V=[];F=[]; xs=[-.135,-.12,-.07,-.01,.05,.10,.135,.15]; hw=[.020,.034,.036,.036,.044,.043,.030,.008]; top=[.055,.075,.09,.085,.058,.045,.036,.020]; n=9
    for i,x in enumerate(xs):
        for j in range(n): t=pi*j/(n-1); V.append((x,.012+math.sin(t)*(top[i]-.012),math.cos(t)*hw[i]*(1.1 if 0<j<n-1 else 1)+.004*x/.1))
    for i in range(len(xs)-1):
        for j in range(n-1):
            if i in(1,2) and j in(3,4): continue
            p=i*n+j; F+=[(p,p+n,p+n+1),(p,p+n+1,p+1)]
    m.add(V,F,'leather'); W=A(V)*A([.97,.985,.93]); m.add(W,[f[::-1] for f in F],'leather'); O=A([(x,z) for x,z in zip(xs,[-h*1.12 for h in hw])]+[(x,z) for x,z in zip(xs[::-1],[h*1.12 for h in hw[::-1]])]); m.push(Rx(-pi/2)); m.ext(O,(),0,.013,'leather',bev=.003); m.S.pop()
    for i in range(3): x=.0+.022*i; m.tube([(x,.082-.012*i,-.020),(x+.01,.090-.012*i,0),(x,.082-.012*i,.020)],.0024,4,'thatch')
    m.tube([(0,.082,.02),(-.02,.07,.055),(.03,.006,.075),(.09,.004,.07)],.0024,4,'thatch'); return m,dict(aod=.12,ang=55)
@DS('clothes_line',(2.4,1.7,.5),'timber_grey','二本の杭に張った縄。乾いて強張った上着と、片腕の無い肌着',[C(-1.1,0,.06,1.6),C(1.1,0,.06,1.6)])
def _(m):
    for x in(-1.1,1.1): m.tube([(x,-.3,0),(x*1.01,1.65,.02)],[.036,.028],8,'greywood',rough=.08,seed=int(x*9)+20)
    m.tube(rope((-1.11,1.58,0),(1.11,1.58,0),.07,11),.006,5,'thatch')
    def coat(x0,w,h,mat,arms,seed):
        def f(u,v): x=(u-.5)*w*(1+.18*v); return A([x0+x+.012*math.sin(v*11+seed),1.55-h*v-.02*math.sin(u*pi),.018*math.sin(u*17+v*3+seed)*(.4+v)])
        m.sheet(f,9,9,mat,.008,lambda u,v: not(v<.10 and .38<u<.62) and v<.93+.07*math.sin(u*13+seed))
        for s in arms: m.tube([(x0+s*w*.46,1.50,0),(x0+s*w*.72,1.22,.02),(x0+s*w*.80,.98,.01)],[.062,.05,.045],9,mat,flat=.35,up=(0,0,1),cap=False)
    coat(-.45,.50,.80,'dyed',(-1,1),1); coat(.50,.42,.62,'linen',(-1,),4)
    for x in(-.62,-.28,.36,.66): m.box((x,1.55,.0),(.008,.03,.012),'plank',ch=.002)
    return m,dict(aod=.4,ang=65)
# 祈りと墓
@DS('shrine_small',(.8,1.1,.6),'timber','手で組んだ小さな祭壇。青銅の鐘、水の皿、溶けきった蝋燭、貝を一つ',[B(0,0,.32,.2,.95)],light=[-.18,.72,.08])
def _(m):
    r=rng(15); m.gs=1.
    for x in(-.28,.28): m.beam((x,0,-.12),(x,1.0,-.12),.045,.045,'greywood',ch=.005); m.beam((x,0,.13),(x,.60,.13),.04,.04,'greywood')
    for y,z,d in((.62,0,.17),(.30,.02,.15)): m.box((0,y,z),(.33,.012,d),'greywood',ch=.004,j=.003)
    for s in(-1,1): m.box((s*.19,1.055,-.10),(.225,.011,.15),'greywood',ch=.004,rz=-s*.42)
    m.beam((-.30,.93,-.12),(.30,.93,-.12),.032,.032,'greywood'); m.tube([(0,.92,-.12),(0,.87,-.12)],.004,4,'thatch'); m.push(Tr(0,.74,-.12)); m.lathe([(.062,0),(.064,.008),(.050,.035),(.042,.085),(.028,.115),(0,.125)],18,'bronze'); m.lathe([(.055,0),(.036,.08),(0,.10)][::-1],14,'bronze'); m.S.pop()
    m.push(Tr(.12,.634,.05)); pot(m,[(0,0),(.035,0),(.07,.020),(.078,.034)],18,'clay_dark',.005); m.S.pop()
    for x,z,h in((-.20,.06,.05),(-.14,.10,.03),(-.24,.0,.09)): candle(m,(x,.632,z),h,.017,int(h*100))
    m.push(Tr(.0,.634,.10),Sc(.05)); cockle(m,1.); m.S.pop(); m.box((.02,.325,.04),(.10,.012,.07),'linen',ch=.01,j=.004); return m,dict(aod=.35,ang=48)
@DS('offering_grave',(1.0,.4,.8),'rock','墓の供え物。平石の上に椀と魚と紐を通した貝、倒れた手向けの花の茎',[])
def _(m):
    r=rng(16); m.push(Tr(0,-.04,0),Ry(.2)); m.scan('slab_a',(.86,.17,.56),near='m'); m.S.pop()
    m.push(Tr(-.16,.115,.02)); pot(m,[(0,0),(.03,0),(.06,.03),(.07,.055)],16,'clay',.006); m.S.pop(); m.push(Tr(.10,.12,.05),Ry(.5),Rx(1.4)); fishd(m,.26,3); m.S.pop()
    P_=[(.02+.035*i,.13+.004*math.sin(i*2),-.13+.03*math.sin(i*.8)) for i in range(9)]; m.tube(P_,.0022,4,'thatch')
    for i,p in enumerate(P_[1:-1]): m.push(Tr(p[0],p[1]-.008,p[2]),Ry(i*1.1),Sc(.024)); cockle(m,1.); m.S.pop()
    for i in range(6): a=.8+i*.07; m.tube([(.30,.02,.24),(.30-.16*math.cos(a),.06+.01*i,.24-.12*math.sin(a)),(.30-.34*math.cos(a),.05,.24-.2*math.sin(a)-.01*i)],[.003,.0025,.001],4,'weed')
    lashing(m,(.28,.03,.22),0,.016,.02,2,.003); return m,dict(aod=.25,ang=50)
@DS('candles',(.55,.22,.5),'wax','石の上に寄せた蝋燭。長さがみな違い、溶けた蝋が一つにつながっている',[],light=[0,.2,0])
def _(m):
    r=rng(17); m.push(Tr(0,-.02,0)); mound(m,.17,.14,.035,'wax',4,20,3); m.S.pop()
    for i in range(10): a=i*2.4; q=.04+.012*i; candle(m,(math.cos(a)*q,.006,math.sin(a)*q),r.uniform(.03,.16),r.uniform(.013,.021),i)
    return m,dict(aod=.15,ang=50)
@DS('prayer_strips',(1.3,1.5,.4),'timber_grey','祈りの布を結んだ低い縄。風で一方へなびき、古い布は色が無い',[C(-.55,0,.05,1.3),C(.55,0,.05,1.3)])
def _(m):
    r=rng(18)
    for x in(-.55,.55): m.tube([(x,-.3,0),(x*1.02,1.35,.02)],[.028,.022],8,'greywood',rough=.09,seed=int(x*9)+40)
    m.tube(rope((-.56,1.25,0),(.56,1.27,0),.09,9),.006,5,'thatch')
    for i in range(13):
        u=(i+.5)/13; x=-.56+1.12*u; y=1.25-.09*4*u*(1-u); L_=r.uniform(.16,.42); w=.024; mt=('linen','dyed','burlap','linen')[i%4]; a=r.uniform(.5,1.0)
        m.sheet(lambda p,q,x=x,y=y,L_=L_,a=a,i=i: A([x+(p-.5)*w*2+.02*math.sin(q*6+i),y-L_*q*math.cos(a*q),.02+L_*q*math.sin(a*q)+.02*math.sin(q*9+i)]),2,6,mt,.004,lambda p,q,i=i: not(q>.8 and p>.5 and i%3==0))
    return m,dict(aod=.3,ang=70)
# 工具
@DS('tools_carp',(1.5,.8,.8),'timber','作業馬に載ったままの板。手斧、槌、鋸、削り屑',[B(0,0,.6,.28,.7)])
def _(m):
    r=rng(19); m.gs=.9
    for x in(-.42,.42):
        m.beam((x,.60,-.26),(x,.60,.26),.07,.07,'plank',ch=.006)
        for s in(-1,1): m.beam((x-.05,0,s*.30),(x+.01,.60,s*.16),.045,.04,'plank'); m.beam((x+.07,0,s*.30),(x+.01,.60,s*.16),.045,.04,'plank')
    m.box((.02,.655,-.02),(.70,.018,.13),'plank',ch=.005,ry=.02); m.box((-.05,.685,.10),(.30,.008,.05),'plank',ry=-.1)
    m.push(Tr(.20,.70,-.04),Ry(.7)); m.tube([(-.20,0,0),(.0,.008,0),(.16,.0,0)],[.013,.014,.012],8,'plank'); m.box((.17,.0,0),(.028,.034,.075),'plank',ch=.008); m.S.pop()
    m.push(Tr(-.40,.69,.0),Ry(-.5)); m.tube([(0,0,-.16),(0,.012,.05),(0,.0,.17)],[.012,.012,.013],8,'plank'); m.hull([(sx*.012,.005+y,.17+z) for sx in(-1,1) for y,z in((.02,-.02),(.02,.02),(-.03,.02),(-.03,-.02))]+[(sx*.045,-.07,.19) for sx in(-1,1)]+[(sx*.045,-.074,.186) for sx in(-1,1)],'iron'); m.S.pop()
    with m.push(Tr(.30,.36,.31),Rx(-1.18),Ry(0)): m.ext(A([(-.28,.045),(-.28,-.02)]+[(-.28+.02*i,-.02-(.010 if i%2 else 0)) for i in range(1,25)]+[(.22,-.02),(.22,.02)]),(),-.0016,.0016,'iron'); m.ext(A([(-.40,-.03),(-.27,-.03),(-.27,.05),(-.39,.06)]),[A([(-.365,-.005),(-.31,-.005),(-.31,.028),(-.365,.03)])],-.010,.010,'plank',bev=.004)
    for i in range(26): x,z=r.uniform(-.6,.6),r.uniform(-.4,.4); a=r.uniform(0,6); R=r.uniform(.008,.016); m.tube([(x+R*math.cos(t),.01+R*(1+math.sin(t))*.8,z+.012*t*math.cos(a)) for t in np.linspace(0,4.5,6)],.005,3,'plank',flat=.18)
    return m,dict(aod=.4)
@DS('tools_dig',(1.0,1.25,.7),'timber','土の山に刺した木の鋤と、横倒しのつるはし。掘りかけの穴の縁',[C(-.1,0,.3,.3)])
def _(m):
    r=rng(20); m.push(Tr(-.05,-.03,0)); mound(m,.55,.42,.26,'peat',3,24,5); m.S.pop()
    for i in range(6): a=r.uniform(0,6.28); m.rubble((math.cos(a)*r.uniform(.2,.5),.08,math.sin(a)*.3),r.uniform(.03,.07),9,'rock',seed=i)
    with m.push(Tr(-.12,.12,.02),Rz(.20),Rx(.1)): m.tube([(0,.0,0),(0,.62,0),(0,1.08,0)],[.019,.017,.017],9,'greywood'); m.tube([(-.07,1.10,0),(.07,1.10,0)],.016,8,'greywood'); m.ext(A([(-.085,-.16),(.085,-.16),(.095,.16),(.03,.22),(-.03,.22),(-.095,.16)]),(),-.010,.010,'greywood',bev=.005); m.box((0,-.165,0),(.09,.03,.012),'iron',ch=.004)
    with m.push(Tr(.40,.035,.20),Ry(.5)): m.tube([(-.32,0,0),(.05,.01,0),(.30,.0,0)],[.016,.015,.018],8,'plank'); m.tube([(.27,.0,-.25),(.30,.03,-.10),(.305,.036,0),(.30,.03,.10),(.27,.0,.25)],[.005,.018,.026,.018,.008],7,'iron')
    return m,dict(aod=.35,ang=50)
@DS('trestle_fishtable',(1.7,.95,.9),'timber_grey','魚をさばく台。傷だらけの天板に包丁が立ち、鱗と頭が残り、下に桶',[B(0,0,.72,.34,.85)])
def _(m):
    r=rng(21); m.gs=.8
    for i in range(4): m.box((r.uniform(-.02,.02),.80,-.26+.175*i),(.78,.02,.084),'greywood',ch=.006,j=.004,rx=r.uniform(-.02,.02))
    for x in(-.62,.62):
        for z in(-.26,.26): m.beam((x*1.05,0,z*1.1),(x,.79,z),.055,.055,'greywood',ch=.006)
        m.beam((x,.30,-.28),(x,.30,.28),.04,.04,'greywood')
    m.push(Tr(.22,.82,.05),Rz(.12)); m.ext(A([(-.022,0),(.020,0),(.022,.17),(-.018,.17)]),(),-.0018,.0018,'iron'); m.box((.0,.225,0),(.015,.055,.010),'plank',ch=.004); m.S.pop()
    for i,(x,z,a) in enumerate(((-.35,-.05,.2),(-.30,.10,.5),(.45,-.12,1.9))): m.push(Tr(x,.838,z),Ry(a),Rx(1.45)); fishd(m,.34,i+5); m.S.pop()
    for x,z in((.02,.2),(.08,.13),(-.04,.12)): m.push(Tr(x,.835,z),Ry(x*30)); m.tube([(-.035,0,0),(0,.008,0),(.03,0,0)],[.026,.022,.004],8,'fish',flat=.55); m.S.pop()
    m.push(Tr(-.15,0,.05)); bucketw(m,.15,.18,.28,'greywood'); m.lathe([(0,.20),(.165,.19)][::-1],16,'fish'); m.S.pop(); return m,dict(aod=.4,ang=48)
@DS('fish_rack',(2.0,1.7,.8),'timber_grey','魚の干し棚。二段の竿に開いた魚が下がり、三尾だけ落ちている',[C(-.9,0,.08,1.6),C(.9,0,.08,1.6)])
def _(m):
    r=rng(22)
    for x in(-.9,.9):
        for s in(-1,1): m.tube([(x,-.15,s*.34),(x*1.0,1.62,-s*.05)],[.028,.022],8,'greywood',rough=.08,seed=int(x*7+s*3)+30)
        lashing(m,(x,1.48,0),0,.04,.05,3,.007)
    for y,z in((1.50,0),(1.02,.13),(1.02,-.13)): m.tube([(-1.0,y,z),(0,y-.015,z),(1.0,y,z)],.016,7,'greywood',rough=.06)
    k=0
    for y,z in((1.50,0),(1.02,.13),(1.02,-.13)):
        x=-.78
        while x<.8:
            if r.random()>.16:
                L_=r.uniform(.28,.40); m.push(Tr(x,y-.03,z),Ry(r.uniform(-.25,.25)+(pi/2 if k%3 else .3)),Rz(-pi/2),Tr(L_*.5,0,0)); fishd(m,L_,k,k%2==0); m.S.pop(); m.tube([(x,y-.05,z),(x,y+.018,z)],.003,3,'thatch')
            x+=r.uniform(.12,.20); k+=1
    for x,z,a in((.3,.25,.4),(-.5,-.1,2.),(.05,-.3,1.1)): m.push(Tr(x,.02,z),Ry(a),Rx(1.4)); fishd(m,.32,int(x*9)+20); m.S.pop()
    return m,dict(aod=.4,ang=50)
# 塩の袋
@DS('sack_salt_open',(.8,.55,.7),'burlap','口を折り返して開いた塩の袋。木の柄杓が刺さっている',[C(0,0,.26,.5)])
def _(m):
    m.push(Ry(.3)); sack(m,.52,.46,.62,1,open_=True); m.push(Tr(0,.40,0)); mound(m,.20,.17,.09,'salt',6,18,4); m.S.pop(); m.S.pop()
    m.push(Tr(.04,.46,.02),Rz(-.7)); m.tube([(0,0,0),(0,.30,0)],[.011,.013],8,'plank'); m.push(Tr(0,-.05,0),Rz(pi)); pot(m,[(.02,-.04),(.05,-.02),(.055,.03)],12,'plank',.006); m.S.pop(); m.S.pop(); m.push(Tr(.27,-.01,.22)); mound(m,.12,.09,.025,'salt',8,14,3); m.S.pop(); return m,dict(aod=.3,ang=60)
@DS('sack_salt_torn',(1.5,.4,1.1),'burlap','脇が裂けて倒れた塩の袋。こぼれた塩に足跡のへこみ',[C(-.2,0,.28,.3)])
def _(m):
    m.push(Tr(-.40,.20,-.08),Ry(.35),Rz(-pi/2+.08),Tr(0,-.02,0)); sack(m,.40,.46,.72,4); m.S.pop(); m.push(Tr(.32,-.012,.12)); mound(m,.52,.36,.13,'salt',9,28,6); m.S.pop()
    for i in range(5): a=i*1.4; m.rubble((.32+math.cos(a)*.42,.03,.12+math.sin(a)*.3),.035+.008*i,8,'salt',seed=i)
    m.sheet(lambda u,v: A([.02+.20*v+.02*math.sin(u*9),.24-.20*v+.02*math.sin(u*11),-.14+.34*u]),7,5,'burlap',.008,lambda u,v: v<.75+.25*math.sin(u*17)); return m,dict(aod=.35,ang=60)
@DS('sack_stack',(1.7,.85,1.0),'burlap','寝かせて互い違いに積んだ塩の袋、六つ。下の二つは重みで潰れ、角が白い',[B(0,0,.72,.42,.75)])
def _(m):
    for i,(x,y,z,a,h) in enumerate(((-.40,0,.0,.05,.26),(.38,0,.02,-.08,.26),(-.02,0,-.02,.02,.24),(-.22,.24,.0,.12,.27),(.26,.24,-.02,-.1,.27),(.03,.49,.0,.3,.28))):
        if i==2: continue
        m.push(Tr(x,y,z),Ry(a)); n,k=20,9; r=rng(i+3); V=[];F=[]
        for b in range(k):
            t=-1+2*b/(k-1); w=(1-abs(t)**4.5)**.42 if abs(t)<1 else 0; w=max(w,.10)
            for j in range(n): c=2*pi*j/n; e=1+.03*math.sin(4*c+i+b)+.03*math.sin(9*c+b*2); V.append((t*.37+.012*math.sin(c*3+b),h*.5+math.sin(c)*h*.5*w*e*(1 if math.sin(c)>0 else .98),math.cos(c)*.40*w*e))
        for b in range(k-1):
            for j in range(n): p,q=b*n+j,b*n+(j+1)%n; F+=[(p,p+n,q+n),(p,q+n,q)]
        F+=[(0,j,j+1) for j in range(1,n-1)]+[((k-1)*n,(k-1)*n+j+1,(k-1)*n+j) for j in range(1,n-1)]; m.add(V,F,'burlap')
        for s in(-1,1): m.tube([(s*.372,h*.5+u*h*.05,v*.05) for u,v in((-1,0),(0,1),(1,0),(0,-1))],.006,4,'thatch',closed=True)
        m.S.pop()
    for x,z in((-.8,.2),(.72,-.25)): m.push(Tr(x,-.01,z)); mound(m,.13,.10,.03,'salt',int(x*9)+20,14,3); m.S.pop()
    return m,dict(aod=.4,ang=60)
# 骨・貝・浜の物
@DS('bone_beast',(2.4,.75,1.2),'bone','倒れたまま骨になった荷運びの獣。肋は半分砂に埋もれ、首に縄が残る',[B(0,0,.75,.3,.4)])
def _(m):
    r=rng(25); S_=bez([(-1.05,.10,.10),(-.75,.24,.02),(-.2,.30,0),(.35,.30,0),(.72,.26,-.05),(.95,.12,-.18)],24)
    for i,p in enumerate(S_): m.tube([p+A([-.022,0,0]),p+A([.022,0,0])],[.030,.026],7,'bone'); m.box(tuple(p+A([0,.045,0])),(.008,.035,.006),'bone')
    for i in range(10):
        p=S_[7+i]; q=math.sin((i+1)/11*pi)*.35+.65
        for s in(-1,1):
            if (i,s) in((2,1),(7,1),(8,-1)): continue
            m.tube(bez([p,p+A([.02,-.02,s*.18*q]),p+A([.03,-.18,s*.30*q]),p+A([.02,-.38,s*.24*q])],8),[.013,.013,.012,.012,.011,.010,.009,.006],6,'bone',flat=.6)
    for x,z,a in((-.72,.30,.3),(.62,.28,-.2)): bone(m,(x,.05,z),(x+.34*math.cos(a),.04,z+.34*math.sin(a)),.022,int(x*9)+30); bone(m,(x+.36*math.cos(a),.04,z+.34*math.sin(a)),(x+.42*math.cos(a)+.1,.03,z+.62*math.sin(a)+.2),.016,int(x*9)+31)
    with m.push(Tr(1.02,.02,-.30),Ry(.5),Rx(.15)):   # 長い頭
        m.tube([(-.16,.11,0),(-.05,.13,0),(.08,.105,0),(.22,.07,0),(.33,.045,0)],[.055,.078,.062,.045,.028],10,'bone',flat=.82,up=(0,1,0)); [m.tube([(-.06,.16,s*.05),(-.10,.20,s*.10),(-.08,.27,s*.13)],[.017,.013,.003],7,'bone') for s in(-1,1)]; [m.tube([(-.10,.05,s*.045),(.1,.028,s*.04),(.29,.02,s*.018)],[.016,.013,.008],6,'bone') for s in(-1,1)]
    m.tube([(.86,.20,-.17),(.88,.12,-.05),(.95,.03,.05),(1.1,.012,.18),(1.02,.012,.34)],.009,6,'thatch'); return m,dict(aod=.4,ang=55)
@DS('shell_heap',(1.1,.3,.9),'shell','食べて捨てた貝の山。大きな巻貝が一つ混じる',[])
def _(m):
    r=rng(26); m.push(Tr(0,-.03,0)); mound(m,.46,.36,.16,'shell',7,22,4); m.S.pop()
    for i in range(38): a=r.uniform(0,6.28); q=math.sqrt(r.random())*.52; y=.13*max(0,(1-q/.48))**1.2; s=r.uniform(.028,.058); m.push(Tr(math.cos(a)*q,y,math.sin(a)*q*.8),Ry(r.uniform(0,6.28)),Rx(r.uniform(-.5,.5)+(pi if i%3==0 else 0)),Sc(s)); cockle(m,1.,n=7); m.S.pop()
    m.push(Tr(.30,.05,.22),Ry(.8)); m.scan('lambis',(.19,.075,.11),near='m'); m.S.pop(); return m,dict(aod=.25,ang=50)
@DS('driftwood_a',(2.2,.6,1.0),'bark','打ち上げられた流木。根が片側へねじれ、海藻が絡む',[B(0,0,.9,.18,.3)])
def _(m):
    m.push(Tr(-.1,-.04,0),Ry(.1)); m.scan('trunk_b',(1.95,.52,.55),near='m'); m.S.pop(); r=rng(27)
    for i in range(9): x=r.uniform(-.6,.6); m.tube([(x,.30+r.uniform(-.03,.03),r.uniform(-.05,.05)),(x+.05,.18,.20),(x+r.uniform(-.1,.2),.02,.32+r.uniform(0,.14))],[.007,.012,.003],4,'weed',flat=.35)
    return m,dict(aod=.4,ang=60)
@DS('driftwood_b',(1.7,.4,1.1),'bark','寄せ集まった流木と海藻と縄の切れ端。水際の筋',[])
def _(m):
    r=rng(28)
    for i,(x,z,a,s) in enumerate(((-.3,0,.2,1.1),(.35,.12,-.5,.9),(.0,-.22,.9,.8),(.1,.3,.05,.7))): m.push(Tr(x,-.01,z),Ry(a+pi/2)); m.scan('drybranch',.16*s+.05,sel=i,near='m'); m.S.pop()
    for i in range(24): x,z=r.normal(0,.42),r.normal(0,.22); a=r.uniform(0,6.28); L_=r.uniform(.15,.4); m.tube([(x,.01,z),(x+math.cos(a)*L_*.5,.03+r.uniform(0,.03),z+math.sin(a)*L_*.5),(x+math.cos(a+.6)*L_,.008,z+math.sin(a+.6)*L_)],[.010,.014,.003],4,'weed',flat=.3)
    m.tube([(-.6,.012,.2),(-.4,.02,.32),(-.2,.012,.25),(-.05,.03,.4)],.010,6,'thatch'); return m,dict(aod=.25,ang=60)
@DS('stakes_row',(2.4,1.2,.5),'timber_grey','潮で痩せた杭の列。高さの違う五本、一本は根元から折れ、貝の帯が同じ高さに付く',[C(-1,0,.1,1.),C(-.5,.05,.1,.8),C(0,0,.1,1.1),C(1,.03,.1,.7)])
def _(m):
    r=rng(29)
    for i,(x,h) in enumerate(((-1,1.0),(-.5,.82),(0,1.15),(.5,.18),(1.,.7))):
        a=r.uniform(-.07,.07); z=r.uniform(-.06,.06); m.tube([(x,-.5,z),(x+a*.3,h*.3,z),(x+a*.6,h*.62,z),(x+a,h,z)],[.085,.080,.066,.050 if h>.5 else .07],9,'greywood',rough=.12,seed=i)
        if h>.5:
            for k in range(11): b=k/11*2*pi+r.uniform(-.2,.2); crust(m,[(x+a*.4+math.cos(b)*.074,.42+r.uniform(-.05,.05),z+math.sin(b)*.074)],[(math.cos(b),.2,math.sin(b))],.030,r,1)
    m.push(Tr(.75,.04,.28),Ry(.4)); m.tube([(-.4,0,0),(0,.01,0),(.42,.0,0)],[.07,.062,.045],9,'greywood',rough=.12,seed=9); m.S.pop(); m.tube(rope((-1,.86,0),(-.5,.70,.04),.10,7),.009,5,'thatch'); m.tube([(-.5,.70,.04),(-.35,.35,.10),(-.30,.02,.16),(-.1,.012,.24)],.009,5,'thatch'); return m,dict(aod=.35,ang=55)
@DS('sluice_board',(1.5,1.25,.5),'timber_tar','水路の堰板。二本の溝柱に板が三枚、上の一枚だけ抜かれて脇に寄せてある',[B(0,0,.62,.08,.75),C(-.62,0,.1,1.2),C(.62,0,.1,1.2)])
def _(m):
    m.gs=.8
    for x in(-.62,.62): m.beam((x,-.4,0),(x,1.2,0),.12,.14,'tarwood',ch=.012,j=.006); m.box((x-np.sign(x)*.055,.5,.0),(.012,.62,.028),'greywood')
    for i in range(2): m.box((0,.17+.335*i,0),(.565,.163,.020),'greywood',ch=.007,j=.004)
    m.push(Tr(.42,.17,.17),Rx(-.28),Rz(.09)); m.box((0,0,0),(.55,.163,.020),'greywood',ch=.007); [m.tube([(s*.16,.10,.02),(s*.16,.13,.05),(s*.16,.16,.02)],.007,6,'iron') for s in(-1,1)]; m.S.pop()
    m.beam((-.72,1.13,0),(.72,1.13,0),.09,.09,'tarwood',ch=.008); [m.tube([(x+.08*math.sin(i),.36,.03),(x,.2,.04),(x+.03,.03,.05)],[.004,.010,.002],4,'weed',flat=.3) for i,x in enumerate(np.linspace(-.5,.5,9))]; return m,dict(aod=.35)
@DS('rubble_small',(1.6,.35,1.3),'stone','崩れた切石の欠片。大きいのが二つ、細かいのが風下に流れる',[])
def _(m):
    r=rng(31)
    for i in range(17): t=(i/17)**.7; x=-.35+t*1.0+r.normal(0,.12); z=r.normal(0,.16+.2*t); s=.20*(1-t)**1.2+.035; m.rubble((x,s*.35,z),s*r.uniform(.8,1.2),14,'stone',seed=i*2+1)
    m.box((-.52,.10,.05),(.20,.11,.14),'stone',ch=.02,j=.012,ry=.3,rz=.12); return m,dict(aod=.3,ang=48)
@DS('rubble_wall',(2.2,.75,1.1),'stone','膝の高さで崩れ残った空積みの石垣。中の割り栗が見える',[B(0,0,1.0,.3,.55)])
def _(m):
    r=rng(32)
    for k in range(4):
        x=-1.02+.12*(k%2)
        while x<1.02:
            w=r.uniform(.15,.34); h=.165; top=.70-.10*abs(x+.2)-.35*max(0,x-.2)
            if k*h<top:
                for z in(-.17,.17): m.box((x+w/2,k*h+h/2,z+r.uniform(-.02,.02)),(w/2-.006,h/2-.004,r.uniform(.10,.14)),'stone',ch=.016,j=.014,ry=r.uniform(-.05,.05),seed=int(x*50)+k*9+200)
            x+=w
    for i in range(14): x=r.uniform(-.8,1.3); m.rubble((x,.05 if x>.5 or i%2 else .3,r.uniform(-.5,.5) if i%2 else 0),r.uniform(.05,.13),12,'stone',seed=i)
    return m,dict(aod=.4)
@DS('basket_shell',(.75,.4,.65),'thatch','貝を半分まで入れた編み籠。底が抜け、三つこぼれている',[C(0,0,.24,.32)])
def _(m):
    r=rng(33); m.push(Rz(-.10)); m.lathe([(.16,0),(.20,.02),(.235,.16),(.25,.30),(.262,.315),(.248,.325),(.235,.30),(.215,.12),(0,.10)],24,'thatch',wob=.014)
    for y in np.linspace(.03,.29,8): q=np.interp(y,(0,.02,.16,.30),(.16,.20,.235,.25)); m.tube([(math.cos(a)*(q+.004+.006*(i%2)),y,math.sin(a)*(q+.004+.006*(i%2))) for i,a in enumerate(np.arange(16)/16*2*pi)],.008,4,'thatch',closed=True)
    [m.tube([(s*.24,.29,-.06),(s*.27,.37,-.04),(s*.27,.37,.04),(s*.24,.29,.06)],.010,6,'thatch') for s in(-1,1)]
    for i in range(16): a=r.uniform(0,6.28); q=math.sqrt(r.random())*.17; m.push(Tr(math.cos(a)*q,.13+.04*(1-q/.17),math.sin(a)*q),Ry(a*3),Rx(r.uniform(-.6,.6)),Sc(r.uniform(.035,.055))); cockle(m,1.,n=7); m.S.pop()
    m.S.pop()
    for x,z in((.32,.1),(.36,-.05),(.28,.22)): m.push(Tr(x,0,z),Ry(x*20),Sc(.045)); cockle(m,1.,n=7); m.S.pop()
    return m,dict(aod=.25,ang=50)
@DS('handcart_tipped',(2.0,1.0,1.2),'timber','前へつんのめった一輪の手押し車。積み荷の石が前にこぼれている',[B(0,0,.6,.36,.55)])
def _(m):
    r=rng(34); m.gs=.8
    with m.push(Tr(.1,.24,0),Rz(-.26)):
        for s in(-1,1): m.beam((-1.05,.32,s*.30),(.55,.02,s*.13),.05,.055,'plank',ch=.006); m.beam((-.25,.17,s*.24),(-.38,-.28,s*.28),.04,.045,'plank')
        for i in range(5): m.box((-.42+.17*i,.215-.031*i*1.05,0),(.082,.011,.27-.02*i),'plank',ch=.004,rz=-.18)
        for s in(-1,1): m.box((-.08,.245,s*.283),(.42,.10,.010),'plank',ch=.004,rz=-.18,rx=s*.2)
        with m.push(Tr(.56,-.02,0)):
            m.push(Rx(pi/2)) and (m.lathe([(.165,-.022),(.215,-.022),(.215,.022),(.165,.022),(.165,-.022)],16,'plank'),m.lathe([(.214,-.024),(.222,-.024),(.222,.024),(.214,.024)],16,'iron'),m.lathe([(0,-.10),(.028,-.10),(.045,-.03),(.045,.03),(.028,.10),(0,.10)],10,'plank'),m.S.pop())
            for k in range(4): a=k*pi/4+.2; m.beam((math.cos(a)*.17,math.sin(a)*.17,0),(-math.cos(a)*.17,-math.sin(a)*.17,0),.03,.024,'plank')
    for i in range(12): m.rubble((.75+r.normal(0,.2),.06,r.normal(0,.22)),r.uniform(.06,.14),14,'stone',seed=i)
    return m,dict(aod=.4)
@DS('float_glass',(1.3,.3,.9),'clay_dark','縄網に入った焼き物の浮き玉、四つ。一つは割れている',[C(-.2,0,.2,.25)])
def _(m):
    r=rng(35)
    for i,(x,z,R) in enumerate(((-.36,.02,.14),(-.08,-.10,.12),(.10,.16,.13))):
        m.push(Tr(x,R*.96,z),Rx(i*.6)); m.lathe([(math.sin(a)*R,-math.cos(a)*R) for a in np.linspace(0.02,pi-.02,8)],14,'clay_dark')
        for k in range(6): m.tube([(math.sin(a)*math.cos(k*pi/3+.5*math.sin(a*2))*(R+.004),-math.cos(a)*(R+.004),math.sin(a)*math.sin(k*pi/3+.5*math.sin(a*2))*(R+.004)) for a in np.linspace(.1,pi-.1,7)],.0045,3,'thatch',cap=False)
        m.S.pop()
    m.push(Tr(.44,.13,-.02),Rx(.5)); pot(m,[(.02,-.13),(.09,-.095),(.13,0),(.12,.05)],18,'clay_dark',.008,cut=lambda a: .02+.03*math.sin(a*2)); m.S.pop()
    for i in range(5): m.push(Tr(.5+.05*i*math.cos(i),0,.12+.03*i),Ry(i)); sherd(m,.13,.07,.06,'clay_dark',.008,i); m.S.pop()
    m.tube([(-.36,.29,.02),(-.2,.2,.1),(-.05,.03,.28),(.2,.012,.36),(.45,.012,.3)],.008,5,'thatch'); return m,dict(aod=.25,ang=50)
# ───────── 始まりの島と白潟の入口 ─────────
def DR(reg,n,size,mat,desc,col=(),small=0,**k):
    def w(f):
        D(n,size,mat,desc,col=list(col),**k); globals()['m_'+n]=f; REGX[n]=reg
        if small: K[n]['small']=1
        return f
    return w
REGX={}
def crust(m,pts,nor,s,r,k,mat='shell',n=5,jit=.0):
    """面に貝を付ける。pts から k 個選び、法線の向きに殻の背を向ける"""
    pts=A(pts); nor=A(nor); d=r.choice(len(pts),min(k,len(pts)),replace=False)
    for i in d:
        N=nor[i]/np.linalg.norm(nor[i]); q=r.uniform(-1,1,3); f=np.eye(4); X=np.cross(q,N); X/=np.linalg.norm(X); f[:3,0]=X; f[:3,1]=N; f[:3,2]=np.cross(X,N); f[:3,3]=pts[i]
        with m.push(f,Sc(r.uniform(.6,1.25)*s)): cockle(m,1.,mat,n)
def barna(m,p,N,s,r,mat='shell'):
    """富士壺。口の開いた小さな錐"""
    N=A(N,float)/np.linalg.norm(N); X=np.cross(N,(.3,.9,.2)); X/=np.linalg.norm(X); f=np.eye(4); f[:3,0]=X; f[:3,1]=N; f[:3,2]=np.cross(X,N); f[:3,3]=p
    with m.push(f): m.lathe([(s,-.2*s),(s*.62,s*.75),(s*.40,s*.70),(s*.30,s*.15)],6,mat,wob=.12,seed=int(r.integers(99)))
def surf(m,nm,size,y0,y1,k,r,sel=None):
    """スキャンの形から、高さ y0〜y1 の面の点と法線を取る"""
    t=m.S[-1]; n0=len(m.X); m.scan(nm,size,near='m',sel=sel); _,P_,N_,*_r=m.X[-1]; it=np.linalg.inv(t); p=P_@it[:3,:3].T+it[:3,3]; q=N_@t[:3,:3]; w=np.where((p[:,1]>y0)&(p[:,1]<y1)&(q[:,1]>-.2))[0]; w=r.choice(w,min(k,len(w)),replace=False); return p[w],q[w]
@DR('shio','shell_rock',(1.9,1.2,1.6),'rock','潮の線まで貝と富士壺に覆われた岩。線の高さが揃う',[C(0,0,.75,1.0)])
def _(m):
    r=rng(1); p,q=surf(m,'boulder_a',(1.8,1.25,1.5),.05,.72,420,r); crust(m,p[:150],q[:150],.062,r,150,n=5)
    for a,b in zip(p[150:],q[150:]): barna(m,a,b,r.uniform(.016,.040),r)
    return m,dict(aod=.5,ang=55)
@DR('shio','shell_rock_low',(2.3,.6,1.5),'rock','低い貝の岩。平たく、隙間に海藻が残る',[B(0,0,.9,.5,.42)])
def _(m):
    r=rng(2); p,q=surf(m,'boulder_d',(2.2,.62,1.4),.02,.40,360,r); crust(m,p[:130],q[:130],.056,r,130,n=5)
    for a,b in zip(p[130:330],q[130:330]): barna(m,a,b,r.uniform(.014,.03),r)
    for a,b in zip(p[330:],q[330:]): L_=r.uniform(.15,.35); m.tube([a+b*.01,a+b*.05-A([0,L_*.4,0]),a+b*.06+A([r.uniform(-.08,.08),-min(L_,a[1]),0])],[.008,.014,.003],4,'weed',flat=.3)
    return m,dict(aod=.4,ang=55)
@DR('shio','shell_band',(1.35,.75,1.35),'shell','柱に巻く貝の帯。中は半径0.5mの空洞。柱の太さに合わせて縮める',[])
def _(m):
    r=rng(3)
    for i in range(240):
        a=r.uniform(0,2*pi); y=.36+r.normal(0,.13); s=.066*max(.35,1-abs(y-.36)*1.9); N=(math.cos(a),.25,math.sin(a)); p=(math.cos(a)*.505,y,math.sin(a)*.505)
        if i%3: crust(m,[p],[N],s,r,1)
        else: barna(m,p,N,s*.6,r)
    for i in range(22): a=2*pi*i/22+r.uniform(-.1,.1); L_=r.uniform(.12,.32); c,s=math.cos(a),math.sin(a); m.tube([(c*.51,.30,s*.51),(c*.56,.30-L_*.5,s*.56),(c*.53,max(.0,.30-L_),s*.53)],[.008,.015,.003],4,'weed',flat=.3)
    return m,dict(aod=.2,ang=55)
@DR('shio','weed_band',(1.5,.8,1.5),'weed','岩や柱の裾に下がる海藻の帯。半径0.6m',[])
def _(m):
    r=rng(4)
    for i in range(64):
        a=2*pi*i/64+r.uniform(-.06,.06); R=.60*r.uniform(.96,1.04); y=r.uniform(.45,.75); L_=y*r.uniform(.55,1.); c,s=math.cos(a),math.sin(a); t=r.uniform(-.12,.12); q=[A([c*R-s*t*u,y-L_*u,s*R+c*t*u])+A([c,0,s])*(.05*math.sin(u*pi)+.10*max(0,u-.8)*(L_/y>.9)) for u in(0,.35,.7,1)]; m.tube(q,[.008,.022*r.uniform(.6,1.2),.018,.004],4,'weed',flat=.25,up=(-s,0,c))
    return m,dict(aod=.2,ang=60)
@DR('shio','weed_line',(3.4,.14,.8),'weed','満ち潮が残した線。海藻・小枝・貝・木片が一筋に並ぶ',[])
def _(m):
    r=rng(5)
    for i in range(70):
        x=r.uniform(-1.6,1.6); z=.16*math.sin(x*2.1)+r.normal(0,.07); a=r.normal(0,.5); L_=r.uniform(.12,.42); m.tube([(x-L_/2*math.cos(a),.006,z-L_/2*math.sin(a)),(x,.02+r.uniform(0,.05),z),(x+L_/2*math.cos(a+.5),.006,z+L_/2*math.sin(a+.5))],[.004,.014,.003],4,'weed',flat=.35)
    for i in range(9): x=r.uniform(-1.5,1.5); m.push(Tr(x,.01,.16*math.sin(x*2.1)+r.uniform(-.15,.15)),Ry(i),Sc(r.uniform(.03,.05))); cockle(m,1.,n=7); m.S.pop()
    for i in range(7): x=r.uniform(-1.4,1.4); a=r.uniform(-.7,.7); m.beam((x,.02,.16*math.sin(x*2.1)),(x+.25*math.cos(a),.03,.16*math.sin(x*2.1)+.25*math.sin(a)),r.uniform(.02,.06),.012,'greywood')
    return m,dict(aod=.15,ang=60)
@DR('shio','salt_line',(2.6,.12,2.6),'salt','引いた水が岩の周りに残した塩の輪。真ん中に岩（幅1.5mまで）を置く',[])
def _(m):
    r=rng(6)
    for R,w,h in((1.18,.075,.045),(1.02,.045,.03),(.88,.03,.02)):
        n=44; V=[];F=[]; o=[1+.05*math.sin(3*2*pi*i/n)+.03*math.sin(7*2*pi*i/n+R*9)+r.uniform(-.012,.012) for i in range(n)]; ww=[w*max(.15,1+.7*math.sin(i*.9+R*20)*math.sin(i*.37)) for i in range(n)]
        for i in range(n):
            a=2*pi*i/n; c,s=math.cos(a),math.sin(a)
            for dr,y in((-1,-.01),(-.35,h*r.uniform(.6,1.1)),(.3,h*r.uniform(.5,1.)),(1,-.01)): q=R*o[i]+dr*ww[i]; V.append((c*q,y,s*q))
        for i in range(n):
            for k in range(3): p,q=i*4+k,(i+1)%n*4+k; F+=[(p,q+1,p+1),(p,q,q+1)]
        m.add(V,F,'salt')
    return m,dict(aod=.1,ang=60)
@DR('shio','rope_span',(4.3,1.6,.4),'timber_tar','二本の杭に渡した太綱。x方向に4m。続けて置ける',[C(-2,0,.15,1.4),C(2,0,.15,1.4)])
def _(m):
    for x in(-2,2): m.tube([(x,-.6,0),(x+.02,.7,.01),(x*1.005,1.45,.0)],[.12,.11,.095],11,'tarwood',rough=.06,seed=int(x)+4); lashing(m,(x,1.17,0),1,.118,.13,3,.026)
    m.tube(rope((-1.9,1.17,.05),(1.9,1.17,.05),.38,17),.030,8,'thatch',rough=.04); m.tube([(1.9,1.10,.09),(1.96,.75,.16),(1.9,.42,.15)],[.03,.028,.036],8,'thatch',rough=.05); return m,dict(aod=.4,ang=48)
@DR('shio','chain_span',(6.4,1.9,.5),'stone','石柱の輪に掛けた太い鎖。x方向に6m、真ん中は地面を這う',[C(-3,0,.24,1.6),C(3,0,.24,1.6)])
def _(m):
    for x in(-3,3): m.lathe([(.30,-.6),(.27,.0),(.22,.25),(.20,1.35),(.25,1.42),(.26,1.55),(.20,1.68),(0,1.74)],14,'stone',wob=.02,seed=int(x)+4); m.push(Tr(x-np.sign(x)*.24,1.20,0),Ry(pi/2)); m.tube([(math.cos(a)*.10,math.sin(a)*.10-.08,0) for a in np.arange(12)/12*2*pi],.02,7,'iron',closed=True); m.S.pop(); m.box((x-np.sign(x)*.20,1.20,0),(.05,.05,.05),'iron',ch=.01)
    t=np.linspace(-1,1,41); chain(m,[(2.72*u,max(.05,1.05*u*u*abs(u)**.6+.0),.05*math.sin(u*5)) for u in t],.052,.017,n=6,sg=9); return m,dict(aod=.5,ang=48)
CO=A([(-.24,-1.1),(.24,-1.1),(.42,-.45),(.27,1.12),(-.27,1.12),(-.42,-.45)]); CI=A([(x*.88,z*.955) for x,z in CO])
def cofbox(m,mat='tarwood'):
    """六角の棺。側板は二枚継ぎ、角に鉄の帯、底板"""
    m.push(Tr(0,.03,0),Rx(pi/2)); m.ext(CO,(),-.03,.0,mat); m.S.pop()
    for i in range(6):
        a,b=CO[i],CO[(i+1)%6]; d=b-a; L_=np.linalg.norm(d); n_=A([d[1],-d[0]])/L_; n_=n_ if n_@((a+b)/2)>0 else -n_; q=(a+b)/2-n_*.014
        for k in range(2): m.beam((a[0]-n_[0]*.014,.17+.25*k,a[1]-n_[1]*.014),(b[0]-n_[0]*.014,.17+.25*k,b[1]-n_[1]*.014),.028,.244,mat,j=.002,ch=.004)
        m.box((a[0],.28,a[1]),(.018,.255,.018),'iron',ch=.004)
def coflid(m,mat='tarwood',miss=()):
    for k,(z0,z1) in enumerate(((-1.13,-.40),(-.395,.38),(.385,1.15))):
        if k in miss: continue
        w=lambda z: np.interp(z,(-1.13,-.45,1.15),(.255,.445,.285)); m.push(Rx(pi/2)); m.ext(A([(-w(z0),z0),(w(z0),z0)]+([(w(-.45),-.45)] if k==0 else [])+[(w(z1),z1),(-w(z1),z1)]+([(-w(-.45),-.45)] if k==0 else [])),(),-.03,0,mat,bev=.006); m.S.pop()
    m.box((0,.014,.0),(.045,.014,1.05),mat,ch=.006); m.box((0,.034,-.42),(.030,.007,.40),'iron',ch=.003); m.box((0,.034,-.52),(.16,.007,.028),'iron',ch=.003); nails(m,[(x,.022,z) for z in(-1.0,-.45,0,.45,1.0) for x in(-.2,.2)],.009,ax=1)
@DR('shio','coffin_open',(1.05,.62,2.4),'timber_tar','蓋の無い棺。藁と白布の寝床に、人の形のへこみが残る。頭が -z',[B(-.38,0,.07,1.1,.5),B(.38,0,.07,1.1,.5),B(0,-1.08,.3,.06,.5),B(0,1.1,.3,.06,.5)])
def _(m):
    r=rng(9); m.gs=.8; cofbox(m); f=lambda x,z: .16+.05*min(1,(x/.30)**2)-.05*math.exp(-((z+.78)**2/.03+x*x/.02)); w=lambda z: np.interp(z,(-1.1,-.45,1.12),(.20,.375,.235))
    m.sheet(lambda u,v: A([(u*2-1)*w(-1.02+2.06*v),f((u*2-1)*w(-1.02+2.06*v),-1.02+2.06*v)+.012*math.sin(u*13+v*9)+.012*math.sin(v*23),-1.02+2.06*v]),10,16,'linen',.01); straw(m,(0,.13,0),.30,.95,40,r,.24,.03)
    m.sheet(lambda u,v: A([.36+.10*math.sin(v*2.8)+.02*math.sin(u*9),.20+.36*math.sin(min(1,v*1.25)*pi*.62)-.50*max(0,v-.5)**1.2*1.5,.05+.62*u+.05*math.sin(v*4)]),7,9,'linen',.008,lambda u,v: v<.92+.08*math.sin(u*15)); return m,dict(aod=.4)
@DR('shio','coffin_lid',(1.0,.2,2.4),'timber_tar','外れて落ちた棺の蓋。内側に爪で引いた跡がある',[])
def _(m):
    m.gs=.8; m.push(Tr(0,.115,0),Rz(pi-.11)); coflid(m); r=rng(10)
    for i in range(9): x=(-1 if i%2 else 1)*(.09+.018*(i//2)); z=-.55+.012*i; m.box((x,-.0315,z),(.0028,.0025,r.uniform(.05,.13)),'plank',ry=r.uniform(-.15,.15))
    m.S.pop(); return m,dict(aod=.25)
@DR('shio','coffin_lid_broken',(1.5,.6,2.2),'timber_tar','内側から割られた蓋。三枚に折れ、一枚は斜めに立つ',[])
def _(m):
    m.gs=.8; m.push(Tr(-.25,.04,.35),Ry(.2)); coflid(m,miss=(0,)); m.S.pop(); m.push(Tr(.35,.30,-.75),Ry(-.5),Rx(-.75)); m.push(Tr(0,0,.75)); coflid(m,miss=(1,2)); m.S.pop(); m.S.pop(); r=rng(11)
    for i in range(9): a=r.uniform(0,6.28); x,z=r.uniform(-.5,.6),r.uniform(-.7,.3); m.beam((x,.015,z),(x+.16*math.cos(a),.03,z+.16*math.sin(a)),.025,.010,'tarwood')
    return m,dict(aod=.3)
@DR('shio','coffin_trestle',(1.5,.75,1.9),'timber','棺を載せる台。手前の脚に、担ぐための穴。上に棺（y=0.7）が載る',[B(0,-.7,.62,.1,.7),B(0,.7,.62,.1,.7)])
def _(m):
    m.gs=.9
    for z in(-.7,.7):
        m.beam((-.70,.65,z),(.70,.65,z),.11,.10,'plank',ch=.010,j=.004)
        for s in(-1,1): m.beam((s*.66,0,z-.22),(s*.45,.62,z-.02),.07,.07,'plank',ch=.008); m.beam((s*.66,0,z+.22),(s*.45,.62,z+.02),.07,.07,'plank',ch=.008); m.beam((s*.60,.22,z-.17),(s*.60,.22,z+.17),.04,.05,'plank')
    for s in(-1,1): m.beam((s*.42,.55,-.7),(s*.42,.55,.7),.06,.08,'plank',ch=.008)
    for s in(-1,1): lashing(m,(s*.42,.60,.7),2,.085,.05,3,.008)
    return m,dict(aod=.4)
@DR('shio','slipway',(2.2,1.0,6.4),'timber_tar','送りの坂の枠。二本の滑り木に横木、油の壺。棺をここから海へ送る。-z が高い',[],plat=[P(0,0,.95,3.0,.92,.10)])
def _(m):
    r=rng(13); y=lambda z: .50-.135*z
    for s in(-1,1): m.beam((s*.52,y(-3.1),-3.1),(s*.52,y(3.1),3.1),.16,.15,'tarwood',ch=.014,j=.006); m.beam((s*.52,y(-3.1)+.085,-3.0),(s*.52,y(3.1)+.085,3.0),.07,.03,'plank',ch=.006)
    for i in range(9): z=-2.9+.72*i; m.tube([(-1.0+r.uniform(-.05,.05),y(z)-.13,z),(1.0+r.uniform(-.05,.05),y(z)-.13,z+r.uniform(-.05,.05))],[.075,.07],9,'bark',rough=.06,seed=i)
    for i in range(3): z=-2.8+1.0*i; [m.tube([(s*.8,-.3,z),(s*.8,y(z)-.06,z)],.07,8,'bark',rough=.06,seed=i+20) for s in(-1,1)]
    m.push(Tr(-1.0,0,-2.3)); pot(m,[(0,0),(.09,0),(.13,.06),(.14,.20),(.10,.28),(.11,.31)],18,'clay_dark'); m.S.pop(); m.tube([(.52,y(-2.9)+.12,-2.95),(.62,y(-2.4)+.1,-2.4),(.80,.45,-1.9),(.85,.06,-1.6),(.95,.03,-1.1)],.018,7,'thatch'); return m,dict(aod=.5)
@DR('shio','door_nailed',(1.3,2.3,.35),'timber_grey','内側から釘を打った戸と枠。こちらへ曲がった釘の先が並び、下の隅だけ破られている',[B(0,0,.62,.1,2.2)])
def _(m):
    r=rng(14); m.gs=.8
    for s in(-1,1): m.beam((s*.56,0,0),(s*.56,2.18,0),.13,.17,'greywood',ch=.010,j=.005)
    m.beam((-.66,2.2,0),(.66,2.2,0),.18,.15,'greywood',ch=.012,j=.006)
    for i in range(5):
        x=-.40+.20*i; y0=(.02,.02,.02,.30,.44)[i]; m.box((x,(y0+2.10)/2,0),(.096,(2.10-y0)/2,.02),'greywood',ch=.004,j=.004)
        if y0>.1: [m.tube([(x-.07+.035*k,y0+.03,0),(x-.07+.035*k,y0-r.uniform(.03,.13),r.uniform(-.01,.03))],[.012,.002],4,'greywood') for k in range(5)]
    for y,a in((.62,.10),(1.05,-.07),(1.50,.12),(1.86,-.03)):
        for i in range(8): x=-.46+.13*i+r.uniform(-.02,.02); h=y+a*x+r.uniform(-.03,.03); m.tube([(x,h,.018),(x,h,.055),(x+r.uniform(-.02,.02),h-r.uniform(.01,.03),.07)],[.0045,.004,.0015],4,'iron')
    m.tube([(.33,1.08,.02),(.33,1.08,.07),(.33,1.17,.08),(.33,1.24,.07),(.33,1.24,.02)],.010,6,'iron'); return m,dict(aod=.35)
@DR('shio','window_nailed',(1.2,1.2,.3),'timber_grey','板を打ち付けた窓。板は向きも幅も違い、一枚だけ片端が外れて垂れる',[])
def _(m):
    r=rng(15); m.gs=.8
    for s in(-1,1): m.beam((s*.48,0,0),(s*.48,1.1,0),.10,.12,'greywood',ch=.008); 
    for y in(.02,1.08): m.beam((-.58,y,0),(.58,y,0),.14,.10,'greywood',ch=.008)
    m.box((0,.55,-.05),(.42,.48,.006),'tarwood')
    for y,a,w,l in((.24,.06,.09,.54),(.47,-.11,.075,.56),(.86,.04,.10,.55)): m.box((r.uniform(-.03,.03),y,.075),(l,w,.013),'greywood' if w>.08 else 'plank',ch=.004,rz=a,j=.004); nails(m,[(s*.47,y+s*a*.47+q,.09) for s in(-1,1) for q in(-.03,.03)],.007)
    m.push(Tr(-.46,.66,.085),Rz(-1.05)); m.box((.48,0,0),(.52,.07,.013),'plank',ch=.004,j=.004); m.S.pop(); return m,dict(aod=.3)
def seastack(m,rows,cap,feet,seed,sx=1.,sz=1.):
    """長い海食崖のスキャンを筒に巻く。rows=(y0,h,一周の長さ,下半径,上半径,向き,どの崖,芯のずれ)"""
    for y0,h,W,R0,R1,a0,nm,off in rows:
        with m.push(Tr(0,y0,0)): m.scan(nm,(W,h,W*(.17 if nm=='coast_b' else .10)))
        dep=W*(.17 if nm=='coast_b' else .10)
        def wrap(p,y0=y0,h=h,W=W,R0=R0,R1=R1,a0=a0,off=off,dep=dep): t=np.clip((p[:,1]-y0)/h,0,1); a=a0+p[:,0]/W*2*pi*1.04; R=R0+(R1-R0)*t+(p[:,2]-dep*.15)*.72; return np.stack([np.sin(a)*R*sx+off[0]+(off[2]-off[0])*t,p[:,1],np.cos(a)*R*sz+off[1]+(off[3]-off[1])*t],1)
        m.bend(wrap,last=1)
    for k,(y0,h,W,R0,R1,a0,nm,off) in enumerate(rows):   # 段の継ぎ目と天辺を、かぶさる岩で塞ぐ
        T=y0+h; q=rng(seed+k); m.push(Tr(off[2],T-R1*1.05,off[3]),Ry(q.uniform(0,6)),Sc(sx,1,sz)); m.scan(('boulder_b','boulder_a')[k%2],(R1*2.55,R1*1.25,R1*2.45),near='m'); m.S.pop()
        for i in range(6): a=i*1.047+q.uniform(-.2,.2); s=R1*q.uniform(.55,.85); m.push(Tr(off[2]+math.sin(a)*R1*.80*sx,T-s*.75-.2,off[3]+math.cos(a)*R1*.80*sz),Ry(a*2.7+k)); m.scan(('boulder_c','boulder_e','boulder_a')[i%3],(s*1.3,s*q.uniform(.8,1.15),s*1.2),near='m'); m.S.pop()
    for x,y,z,s,nm in cap:
        with m.push(Tr(x,y,z),Ry(x*3+y+seed)): m.scan(nm,(s*1.25,s*.62,s*1.15),near='m')
    r=rng(seed)
    for i in range(feet[0]):
        a=i*2*pi/feet[0]+.2; s=r.uniform(.7,1.4)
        with m.push(Tr(math.sin(a)*feet[1]*sx,-1.2,math.cos(a)*feet[1]*sz),Ry(a*2.3+seed)): m.scan(('boulder_c','boulder_a','boulder_d','boulder_e')[(i+seed)%4],(3.*s,2.2*s,2.6*s),near='m')
@DR('shio','stack_b',(8,31,8),'rock','針のように細い岩塔。途中で一度くびれ、頂が東へ傾ぐ',[C(0,0,3.6,14),C(.3,.2,2.4,28)])
def _(m): seastack(m,((-1,9.5,25.,3.9,2.9,0,'coast_b',(0,0,.1,.1)),(7.6,8.8,19.,2.7,2.5,2.6,'coast_b',(.1,.1,.4,.2)),(15.4,8.,16.,2.5,1.7,4.4,'coast_b',(.4,.2,1.2,.4))),((.1,7.4,.1,4.6,'boulder_b'),(1.2,21.6,.4,3.8,'boulder_c'),(1.7,23.0,.6,2.3,'boulder_e'),(.4,21.6,.1,2.6,'boulder_a')),(8,3.9),3); return m,dict(aod=3.5,rays=24)
@DR('shio','stack_c',(23,13,15),'rock','低く長い岩塔。上が平らで鳥の糞で白い。船の影に見える',[C(-5,0,5,10),C(1,0,5,10),C(6,.5,4,9)])
def _(m): seastack(m,((-1,10.5,52.,6.6,5.9,.6,'coast_b',(0,0,.3,0)),),[(x,8.0+.35*math.sin(x),z,s,nm) for x,z,s,nm in((-5.5,0,8.,'boulder_b'),(0,.5,9.,'boulder_a'),(5.6,-.3,8.,'boulder_b'),(2.6,2.2,5.,'boulder_d'),(-2.8,-2.,5.5,'boulder_e'),(8.6,.4,5.,'boulder_c'),(-8.7,.2,4.6,'boulder_c'))],(12,6.9),5,1.62,.86); return m,dict(aod=3.5,rays=24)
@DR('shio','stack_arch',(21,17,8),'rock','二本足の海の門。右の足が細く、上の渡りに割れ目。舟で潜れる（幅6m・高さ8m）',[C(-6.4,0,3.4,14),C(6.4,.2,2.3,12)])
def _(m):
    for off,R0,R1,h,W,a in(((-6.4,0,-4.6,0),3.5,3.2,12.5,23.,0),((6.4,.2,4.4,0),2.4,2.6,11.5,17.,2.)): seastack(m,((-1,h,W,R0,R1,a,'coast_b',off),),(),(0,1),1)
    for x,y,z,a,s in((-3.6,9.4,0,.1,(7.8,5.6,5.8)),(.6,9.9,.1,1.9,(6.2,4.4,5.2)),(4.2,9.2,-.1,.4,(6.6,5.0,5.2)),(-6.,11.6,0,2.4,(4.6,3.6,4.2)),(1.6,12.6,.2,.9,(4.6,2.8,3.8))): m.push(Tr(x,y,z),Ry(a)); m.scan(('boulder_b','boulder_a','boulder_c')[int(abs(x)*2)%3],s,near='m'); m.S.pop()
    r=rng(4)
    for i in range(9): a=i*.7; c=-6.4 if i%2 else 6.4; m.push(Tr(c+math.sin(a)*3.4,-1.1,math.cos(a)*3.2),Ry(a*2)); m.scan(('boulder_c','boulder_d','boulder_e')[i%3],(2.8,2.*r.uniform(.8,1.3),2.4),near='m'); m.S.pop()
    return m,dict(aod=3.5,rays=24)
def drywall(m,path,h,r,th=.36,mat='scan',top=None):
    """空積みの石垣。path(t)->(x,z)、t は 0..1。野石をひとつずつ積む"""
    P_=A([path(t) for t in np.linspace(0,1,60)]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P_,axis=0),axis=1))]; L_=d[-1]; y=-.08; k=0
    while y<h:
        hh=.27-.07*y/h; x=-.1+.15*(k%2)
        while x<L_:
            w=r.uniform(.30,.55)*(1-.2*y/h); u=min(1,max(0,(x+w/2)/L_)); hm=h if top is None else top(u)
            if y+hh*.6<hm:
                q=min(x+w/2,L_); X=np.interp(q,d,P_[:,0]); Z=np.interp(q,d,P_[:,1]); q2=min(q+.05,L_); a=math.atan2(np.interp(q2,d,P_[:,1])-np.interp(q2-.1,d,P_[:,1]),np.interp(q2,d,P_[:,0])-np.interp(q2-.1,d,P_[:,0]))
                m.push(Tr(X,y,Z),Ry(-a+r.choice([0,pi])+r.uniform(-.15,.15)),Rx(r.uniform(-.1,.1))); m.scan('greyrock' if r.random()<.6 else 'mossrock',(w*1.18,hh*1.32,th*2*r.uniform(.85,1.1)*(1-.25*y/h)),sel=int(r.integers(13)),near=1); m.S.pop()
            x+=w
        y+=hh*.86; k+=1
@DR('shio','weir_arc',(4.4,.75,1.6),'rock','石干見の弧。3度まわして続けると、魚を囲う半円になる。水切りの溝が一つ',[B(-1.4,.18,.75,.42,.55),B(0,-.12,.75,.42,.55),B(1.4,.18,.75,.42,.55)])
def _(m): drywall(m,lambda t: (-2.05+4.1*t,-.25+.5*(2*t-1)**2),.62,rng(20),.34,top=lambda u: .62-.30*math.exp(-((u-.66)/.05)**2)); return m,dict(aod=.4)
@DR('shio','wall_dry',(3.2,1.15,.95),'rock','腰の高さの空積み。x方向に3mで続く',[B(0,0,1.55,.36,1.05)])
def _(m): drywall(m,lambda t: (-1.5+3*t,.04*math.sin(t*5)),1.05,rng(21),.33); return m,dict(aod=.45)
@DR('shio','wall_dry_end',(2.6,1.15,1.3),'rock','崩れた端。石が前へ流れる',[B(-.6,0,.75,.36,.9)])
def _(m):
    r=rng(22); drywall(m,lambda t: (-1.3+2.2*t,.03*math.sin(t*5)),1.05,r,.33,top=lambda u: 1.05*(1-u**1.6)+.1)
    for i in range(13): m.push(Tr(.3+r.uniform(-.3,1.0),-.05,r.normal(.25,.35)),Ry(i*2.)); s=r.uniform(.18,.38); m.scan('greyrock' if i%2 else 'mossrock',(s*1.3,s*.8,s),sel=i,near=1); m.S.pop()
    return m,dict(aod=.45)
@DR('shio','boat_ribs',(2.4,1.3,5.4),'timber_grey','骨だけになった舟。竜骨と肋、船首の柱が立つ。砂に半分埋まる',[B(0,0,.3,2.4,.35)])
def _(m):
    r=rng(23); f=hullf(5.0,1.02,.75,.42,.16,2.5,.42); m.push(Tr(0,-.12,0),Rz(.14)); m.beam((0,.02,-2.4),(0,.02,2.4),.10,.13,'greywood',ch=.01)
    for i,u in enumerate(np.linspace(.13,.87,11)):
        for s in(-1,1):
            if (i,s) in((3,1),(7,-1),(8,-1)): continue
            t=r.uniform(.55,1.05); m.tube([f(u,v*t,s,-.02) for v in(0,.2,.45,.75,1.)],[.045,.042,.038,.034,.026],7,'greywood',rough=.08,seed=i)
    strakes(m,f,10,5,-1,.03,.02,lambda u,v: v<.55 and u<.62 or v<.3,'greywood'); strakes(m,f,10,5,1,.03,.02,lambda u,v: v<.35 and u>.25,'greywood')
    m.tube([f(.975,v,1)*A([0,1,1]) for v in(0,.4,.8,1.3)],[.075,.08,.085,.05],8,'greywood',rough=.05); m.S.pop(); return m,dict(aod=.6)
@DR('shio','boat_half',(2.2,1.5,3.2),'timber_tar','真っ二つに折れた舟の舳先。上を向いて刺さる',[B(0,.3,.6,.9,.9)])
def _(m):
    f=hullf(5.3,.92,.62,.42,.16,2.5,.42); m.push(Tr(0,-.28,-1.3),Rx(-.42),Rz(.16)); j=lambda u,v: u>.52+.05*math.sin(v*19)+.03*math.sin(v*47)
    for s in(-1,1):
        strakes(m,f,16,5,s,.035,.022,j,'tarwood'); m.tube([f(u,1,s,.0)+A([0,.02,0]) for u in np.linspace(.60,.99,8)],.036,6,'tarwood')
        for u in(.60,.70,.80,.90): m.tube([f(u,v,s,-.05) for v in(.0,.25,.55,.98)],.026,6,'plank')
    m.tube([(0,-.03,z) for z in np.linspace(.1,2.35,4)],.05,6,'tarwood'); m.tube([f(.975,v,1)*A([0,1,1]) for v in(0,.4,.8,1.12)],[.07,.075,.08,.06],8,'tarwood'); m.box((0,.46,1.15),(.72,.022,.13),'plank',j=.006); m.S.pop(); return m,dict(aod=.6)
@DR('shio','boat_covered',(2.3,1.2,5.4),'timber_tar','伏せて帆布を掛け、綱で押さえた舟。片側の布が風でめくれる',[B(0,0,.85,2.4,.95)])
def _(m):
    f=hullf(5.0,.92,.62,.42,.16,2.5,.42); m.push(Tr(0,.98,0),Rx(pi),Tr(0,.0,0)); [strakes(m,f,12,5,s,.035,.022,None,'tarwood') for s in(-1,1)]; m.S.pop()
    def top(u,v): z=-1.75+3.3*u; q=v*2-1; p=f(.5-z/5.0,min(1,abs(q)*1.05),1 if q>0 else -1,.05); lift=.30*max(0,q-.55)*max(0,math.sin(u*pi*1.2-.3)); return A([p[0]*1.03+(lift if q>0 else 0),.985-p[1]+.015*math.sin(u*23)+lift*1.2,z])
    m.sheet(top,20,16,'linen',.01)
    for z in(-1.3,-.2,1.0): m.tube([(-1.12,.03,z+.05)]+[A([1.03*f(.5-z/5.,abs(q),1 if q>0 else -1,.07)[0],1.0-f(.5-z/5.,abs(q),1,.07)[1],z]) for q in np.linspace(-.95,.95,11)]+[(1.12,.03,z-.05)],.013,6,'thatch'); [m.rubble((s*1.14,.07,z),.12,14,'rock',seed=int(z*9)+s) for s in(-1,1)]
    return m,dict(aod=.5)
# ───────── 人の跡 二巡目：住まい・仕事場・弔い ─────────
@DS('table_supper',(1.7,.95,1.0),'timber','食べかけのまま残った卓。椀が二つ、片方は倒れ、パンの代わりの干し魚と蝋燭',[B(0,0,.78,.40,.78)],light=[.1,.98,0])
def _(m):
    r=rng(1); m.gs=.8
    for i in range(4): m.box((r.uniform(-.015,.015),.765,-.29+.195*i),(.80,.018,.094),'plank',ch=.005,j=.003)
    for x in(-.60,.60): m.beam((x,.72,-.36),(x,.72,.36),.07,.06,'plank'); [m.beam((x*1.03,0,z*1.08),(x,.72,z*.8),.065,.065,'plank',ch=.006) for z in(-.36,.36)]
    m.beam((-.6,.18,0),(.6,.18,0),.05,.06,'plank')
    m.push(Tr(-.42,.785,.16)); pot(m,[(0,0),(.035,0),(.075,.03),(.088,.06)],16,'clay',.006); m.S.pop(); m.push(Tr(.40,.855,-.12),Ry(.7),Rz(pi/2-.25)); pot(m,[(0,-.03),(.035,-.03),(.075,0),(.088,.03)],16,'clay',.006); m.S.pop()
    m.push(Tr(-.08,.785,-.06)); pot(m,[(0,0),(.07,0),(.125,.012),(.13,.018)],16,'plank',.006); m.S.pop(); m.push(Tr(-.08,.815,-.06),Ry(.5),Rx(1.45)); fishd(m,.22,2); m.S.pop(); candle(m,(.12,.785,.04),.10,.018,1); m.tube([(-.24,.79,.24),(-.12,.79,.27)],[.004,.008],6,'plank'); return m,dict(aod=.4)
@DS('stool_pair',(1.1,.5,.7),'timber','三本脚の腰掛け。一つは倒れている',[C(-.28,0,.18,.45)])
def _(m):
    def st(): 
        m.lathe([(0,.40),(.165,.40),(.175,.415),(.165,.445),(0,.44)],14,'plank'); [m.tube([(math.sin(a)*.17,0,math.cos(a)*.17),(math.sin(a)*.09,.41,math.cos(a)*.09)],[.017,.021],7,'plank') for a in(0,2.1,4.2)]
    m.push(Tr(-.28,0,0)); st(); m.S.pop(); m.push(Tr(.18,.165,.05),Ry(.6),Rx(pi/2+.10)); st(); m.S.pop(); return m,dict(aod=.3)
@DS('chair_broken',(.75,1.05,.75),'timber_tar','背もたれのある椅子。前脚が一本折れて前へ傾く',[C(0,0,.28,.5)])
def _(m):
    m.push(Tr(0,-.02,0),Rx(.14),Rz(-.10)); m.box((0,.44,0),(.22,.016,.20),'tarwood',ch=.005)
    for x in(-.19,.19): m.beam((x,0,-.18),(x*.96,1.02,-.24),.042,.042,'tarwood',ch=.005)
    m.beam((-.18,0,.16),(-.18,.43,.16),.042,.042,'tarwood'); m.beam((.18,.27,.16),(.18,.43,.16),.042,.042,'tarwood'); [m.box((0,y,-.215-.02*(y-.5)),(.18,.032,.010),'tarwood',ch=.004) for y in(.64,.80,.95)]; m.beam((-.18,.2,-.18),(-.18,.2,.16),.025,.025,'tarwood'); m.S.pop(); m.beam((.24,.02,.32),(.38,.03,.12),.042,.042,'tarwood'); return m,dict(aod=.3)
@DS('cradle',(.8,.6,.55),'timber','揺り籠。中は空で、布だけが畳んである',[B(0,0,.36,.22,.5)])
def _(m):
    m.gs=1.
    for x in(-.34,.34): m.push(Tr(x,0,0),Ry(pi/2)); m.ext(A([(-.24,.035),(-.12,.008),(0,0),(.12,.008),(.24,.035),(.21,.10),(.23,.40 if x>0 else .55),(.10,.44 if x>0 else .62),(-.10,.44 if x>0 else .62),(-.23,.40 if x>0 else .55),(-.21,.10)]),(),-.012,.012,'plank',bev=.004); m.S.pop()
    for s in(-1,1): m.box((0,.24,s*.205),(.33,.14,.010),'plank',ch=.004,rx=s*.08)
    m.box((0,.11,0),(.33,.008,.19),'plank'); m.box((-.04,.16,0),(.24,.035,.14),'linen',ch=.03,j=.01); m.box((-.24,.19,0),(.07,.028,.11),'linen',ch=.025,j=.006); return m,dict(aod=.3)
@DS('loom_warp',(1.5,1.7,.7),'timber','立て機。織りかけの布が途中で止まり、石の錘が下がる',[B(0,0,.72,.22,1.6)])
def _(m):
    r=rng(5); m.gs=.9
    for x in(-.66,.66): m.beam((x,-.03,.20),(x*.98,1.62,-.10),.065,.075,'plank',ch=.007); m.beam((x,-.03,-.28),(x,1.15,-.02),.05,.05,'plank')
    m.tube([(-.76,1.56,-.09),(.76,1.56,-.09)],.036,9,'plank'); m.beam((-.66,.55,.10),(.66,.55,.10),.05,.05,'plank')
    q=lambda x,y: A([x,y,-.09+.17*(1.5-y)/1.3]); m.sheet(lambda u,v: q(-.46+.92*u,1.53-.62*v)+A([0,0,.006*math.sin(u*14)]),8,5,'dyed',.008,lambda u,v: v<.93+.09*math.sin(u*9))
    for i in range(23): x=-.45+.9*i/22; b=r.random()<.14; m.tube([q(x,.95),q(x+(.03 if b else 0),.70 if b else .26)],.0025,3,'thatch',cap=False)
    for i in range(7): x=-.39+.13*i; m.push(Tr(*q(x,.19)),Rx(pi/2)); m.lathe([(.013,-.016),(.05,-.018),(.055,0),(.05,.018),(.013,.016),(.013,-.016)],10,'clay'); m.S.pop()
    return m,dict(aod=.4)
@DS('grindstone',(.95,.85,.55),'timber','手回しの砥石。水受けは乾き、刃こぼれした鉈が脇に',[B(0,0,.42,.22,.75)])
def _(m):
    for x in(-.36,.36): [m.beam((x,0,s*.22),(x*.9,.55,s*.10),.05,.05,'plank') for s in(-1,1)]
    for s in(-1,1): m.beam((-.42,.56,s*.11),(.42,.56,s*.11),.05,.07,'plank',ch=.006)
    m.push(Tr(0,.60,0),Rx(pi/2)); m.lathe([(0,-.05),(.24,-.05),(.25,-.04),(.247,.04),(.24,.05),(0,.05)],22,'stone',wob=.008); m.tube([(0,-.2,0),(0,.20,0)],.014,7,'iron'); m.S.pop(); m.tube([(0,.60,.19),(.12,.50,.20),(.12,.50,.29)],[.012,.012,.017],7,'iron')
    m.push(Tr(.34,.03,.30),Ry(.5)); (m.push(Rx(pi/2)),m.ext(A([(-.02,-.03),(.22,-.045),(.24,.0),(.20,.045),(-.02,.03)]),(),-.004,.004,'iron'),m.S.pop()); m.tube([(-.16,0,0),(0,0,0)],.014,7,'plank'); m.S.pop(); return m,dict(aod=.35)
@DS('chopping_block',(.95,.75,.75),'bark','薪割り台に食い込んだ斧。割った薪と皮の屑',[C(0,0,.28,.45)])
def _(m):
    r=rng(7); m.tube([(0,-.05,0),(.01,.22,0),(0,.44,.01)],[.30,.26,.255],13,'bark',rough=.05); m.push(Tr(0,.441,.01)); m.lathe([(.252,0),(0,.004)],13,'plank'); m.S.pop()
    m.push(Tr(-.02,.50,0),Ry(.4),Rz(-.75)); m.tube([(0,-.0,0),(.0,.30,0),(-.02,.60,0)],[.016,.014,.018],8,'plank'); m.hull([(sx*.014,y,.0) for sx in(-1,1) for y in(-.03,.03)]+[(sx*.016-.0,y,0) for sx in(-1,1) for y in(-.028,.028)]+[(-.02,y,z) for y,z in((-.03,-.012),(-.03,.012),(.03,-.012),(.03,.012))]+[(.13,y,0) for y in(-.075,.06)],'iron'); m.S.pop()
    for i in range(7): a=r.uniform(0,6.28); d=r.uniform(.33,.45); m.push(Tr(math.cos(a)*d,.05,math.sin(a)*d),Ry(r.uniform(0,6))); m.ext(A([(-.05,-.035),(.05,-.035),(.03,.03),(-.02,.045)]),(),-.17,.17,'plank'); m.S.pop()
    return m,dict(aod=.35)
@DS('woodpile',(1.9,1.0,.75),'bark','杭の間に積んだ薪。片側から抜かれて低くなっている',[B(0,0,.88,.28,.75)])
def _(m):
    r=rng(8)
    for x in(-.88,.88): m.tube([(x,-.2,0),(x*1.02,1.0 if x<0 else .62,0)],.036,8,'bark',rough=.08,seed=int(x*3)+5)
    y=.075; k=0
    while y<.86:
        top=lambda x: .86-.42*max(0,(x+.2)/1.)
        for x in np.arange(-.78+.065*(k%2),.80,.135):
            if y<top(x):
                R=r.uniform(.058,.075); z=r.uniform(-.03,.03)
                if r.random()<.5: m.tube([(x,y,-.27+z),(x,y,.27+z)],R,7,'bark',rough=.09,seed=k*20+int(x*30))
                else: m.push(Tr(x,y,z),Rz(r.uniform(0,6.28))); m.ext(A([(-.075,-.045),(.075,-.045),(.05,.03),(0,.055),(-.05,.03)]),(),-.27,.27,'plank'); m.S.pop()
        y+=.118; k+=1
    return m,dict(aod=.35)
@DS('peat_stack',(1.3,.85,1.1),'peat','泥炭の煉瓦を風が通るように組んだ山。頂の数枚は崩れ、手前に切り出し刃',[C(0,0,.48,.6)])
def _(m):
    r=rng(9)
    for k in range(6):
        R=.44-.065*k; n=max(3,int(R*2*pi/.30))
        for i in range(n): a=2*pi*i/n+k*.45; m.box((math.cos(a)*R,.055+.105*k,math.sin(a)*R),(.045,.05,.125),'peat',ch=.014,j=.010,ry=-a+r.uniform(-.25,.25),seed=i+k*9)
    for i in range(6): a=r.uniform(-.5,1.2); m.box((math.cos(a)*.62,.045,math.sin(a)*.5),(.06,.04,.125),'peat',ch=.014,j=.014,ry=r.uniform(0,3),seed=i+90)
    return m,dict(aod=.35)
@DS('creels',(1.2,.75,.9),'timber','蟹籠の山。三つ重ね、一つの口縄が垂れて浮き木へ続く',[B(-.1,0,.45,.32,.6)])
def _(m):
    r=rng(10)
    def pot_(): 
        L_=.30; [m.beam((-L_,.012,z),(L_,.012,z),.03,.015,'greywood') for z in(-.19,-.06,.06,.19)]; [m.beam((x,.02,-.20),(x,.02,.20),.025,.015,'greywood') for x in(-L_,L_)]
        for x in(-L_,0,L_): m.tube([(x,.02+.27*math.sin(a),-.20*math.cos(a)) for a in np.linspace(0,pi,9)],.008,5,'bark')
        for z,y in((-.17,.15),(0,.29),(.17,.15)): m.tube([(-L_,y,z),(L_,y,z)],.007,4,'bark')
        for i in range(9):
            for d in(-1,1): x=-L_+2*L_*i/8; m.tube([(min(L_,max(-L_,x+d*.075*2*(a/pi))),.02+.265*math.sin(a),-.197*math.cos(a)) for a in np.linspace(0,pi,6)],.0025,3,'thatch',cap=False)
    for x,y,z,a in((-.36,0,.0,.15),(.28,0,.05,-.2),(-.05,.285,.02,.6)): m.push(Tr(x,y,z),Ry(a)); pot_(); m.S.pop()
    m.tube([(.26,.42,.12),(.45,.2,.30),(.35,.012,.42),(.1,.012,.36),(.2,.012,.5)],.009,6,'thatch'); (m.push(Tr(.22,.05,.5),Rz(pi/2)),m.lathe([(0,0),(.04,.01),(.052,.07),(.04,.13),(0,.14)],10,'plank'),m.S.pop()); return m,dict(aod=.35)
@DS('eel_trap',(1.3,.4,.45),'thatch','柳で編んだ鰻の筒。口が漏斗になり、二本が括ってある',[])
def _(m):
    for x,z,t in((0,-.11,.0),(.06,.13,.12)):
        m.push(Tr(x,.12,z),Ry(t),Rz(-pi/2)); L_=1.05; R=lambda y: .115-.055*(max(0,y)/L_)**2+.03*max(0,1-y/.12)
        for k in range(12): a=2*pi*k/12; m.tube([(math.cos(a+.15*math.sin(y*8))*R(y),y-.5,math.sin(a+.15*math.sin(y*8))*R(y)) for y in np.linspace(0,L_,6)],.005,4,'bark',cap=False)
        for y in np.linspace(0,L_,8): m.tube([(math.cos(a)*R(y),y-.5,math.sin(a)*R(y)) for a in np.arange(12)/12*2*pi],.006,4,'thatch',closed=True)
        m.lathe([(.14,-.5),(.108,-.42),(.042,-.25)],12,'thatch'); m.lathe([(.034,-.25),(.098,-.42),(.132,-.5),(.14,-.5)],12,'thatch'); m.S.pop()
    m.tube([(.1,.02,.3),(.12,.2,.2),(.1,.25,.02),(.1,.2,-.2),(.08,.02,-.25)],.009,5,'thatch'); return m,dict(aod=.3)
@DS('ladder_lean',(.65,2.9,.9),'timber_grey','立て掛けた梯子。段が一つ抜けている。-z に壁',[])
def _(m):
    m.push(Rx(-.26)); [m.tube([(s*.23,-.05,0),(s*.20,2.95,0)],[.030,.025],8,'greywood',rough=.05,seed=s+3) for s in(-1,1)]
    for i in range(9):
        if i==5: m.tube([(-.23,.25+.30*i,0),(-.12,.22+.30*i,.02)],[.015,.005],6,'greywood'); continue
        m.tube([(-.25,.25+.30*i,0),(.25,.25+.30*i+.01*(i%3-1),0)],.015,6,'plank' if i==2 else 'greywood')
    m.S.pop(); return m,dict(aod=.4)
@DS('ladder_fallen',(3.1,.25,.8),'timber_grey','倒れて折れた梯子。片側の柱が裂ける',[])
def _(m):
    m.push(Tr(-.2,.05,0),Ry(.08)); m.tube([(-1.4,0,-.22),(1.5,.02,-.20)],.027,8,'greywood',rough=.05); m.tube([(-1.4,0,.22),(-.1,.02,.22)],[.027,.02],8,'greywood',rough=.05); m.tube([(.02,.02,.30),(1.45,.03,.48)],[.012,.026],8,'greywood',rough=.05); [m.tube([(-.1,.02+.008*k,.215+.01*k),(-.02+.05*k,.03+.01*k,.22+.012*k)],[.007,.001],4,'greywood') for k in range(4)]
    for i in range(9): x=-1.2+.3*i; m.tube([(x,.01,-.23),(x+(.03 if i>4 else 0),.02,.23 if i<4 else .02 if i==5 else .24+.15*(x-.0)/1.4)],.015,6,'greywood')
    m.S.pop(); return m,dict(aod=.25)
@DS('shutter_fallen',(1.0,.15,1.3),'timber_grey','外れて落ちた鎧戸。蝶番が片方だけ残る',[])
def _(m):
    m.push(Tr(0,.05,0),Rx(.04),Ry(.2)); [m.box((-.36+.18*i,0,.02*(i%2)),(.085,.013,.55),'greywood',ch=.004,j=.004) for i in range(5)]; [m.box((0,.025,z),(.43,.012,.045),'greywood',ch=.004,ry=.02) for z in(-.36,.36)]; m.box((0,.024,0),(.52,.010,.04),'greywood',ry=.95); m.box((-.40,.045,.36),(.14,.005,.022),'iron',ch=.002); m.tube([(-.55,.04,.33),(-.55,.04,.39)],.014,7,'iron'); m.S.pop(); return m,dict(aod=.2)
@DS('sign_post',(1.2,2.2,.35),'timber_grey','道しるべ。三枚の板の一枚が落ち、字は削り取られている',[C(0,0,.1,2.)])
def _(m):
    r=rng(15); m.tube([(0,-.4,0),(.03,1.,0),(.02,2.15,.02)],[.065,.058,.05],9,'greywood',rough=.08)
    def pl(y,a,s,l): m.push(Tr(.02,y,.06),Rz(a)); m.ext(A([(-.10*s,-.085),(l*s-.12*s,-.085),(l*s,0),(l*s-.12*s,.085),(-.10*s,.085)]),(),-.012,.012,'greywood',bev=.004); [m.box((s*(.12+.075*k),r.uniform(-.02,.02),.0125),(.018,.045,.002),'plank',rz=r.uniform(-.3,.3)) for k in range(int((l-.3)/.075))]; nails(m,[(0,q,.014) for q in(-.04,.04)],.007); m.S.pop()
    pl(1.90,.04,1,.72); pl(1.62,-.10,-1,.62); m.push(Tr(.3,.02,.10),Rx(-pi/2),Rz(.5)); m.ext(A([(-.3,-.085),(.22,-.085),(.34,0),(.22,.085),(-.3,.085)]),(),-.012,.012,'greywood',bev=.004); m.S.pop(); [m.rubble((math.cos(a)*.16,.03,math.sin(a)*.16),.08,12,'rock',seed=int(a*9)) for a in(0,1.5,3,4.6)]; return m,dict(aod=.35)
@DS('grave_plank',(.9,1.35,1.9),'timber_grey','舟板を立てた墓標。土盛りと、縁に並べた石',[C(0,-.78,.2,1.2)])
def _(m):
    r=rng(16); m.push(Tr(0,-.04,.12)); mound(m,.42,.86,.24,'peat',4,24,5); m.S.pop(); m.push(Tr(0,-.3,-.78),Rx(-.10),Rz(.05)); m.ext(A([(-.15,0),(.14,0),(.17,1.0),(.16,1.42),(.05,1.60),(-.09,1.56),(-.17,1.35),(-.18,.9)]),[circ(.0,1.30,.035,10)],-.018,.018,'greywood',bev=.006); m.box((0,.95,.022),(.20,.03,.008),'greywood',ch=.003); m.S.pop()
    for i in range(14): a=2*pi*i/14; m.rubble((math.sin(a)*.44,.02,.12+math.cos(a)*.90),r.uniform(.07,.11),12,'rock',seed=i)
    m.tube([(.0,.98,-.80),(.10,.85,-.72),(.02,.72,-.74),(-.10,.85,-.72),(.0,.98,-.80)],.006,5,'thatch'); [(m.push(Tr(-.08+.04*k,.76+.03*abs(k-2),-.71),Rx(pi/2),Sc(.022)),cockle(m,1.,n=5),m.S.pop()) for k in range(5)]; return m,dict(aod=.4,ang=50)
@DS('grave_ringstone',(1.0,1.2,.6),'stone','輪を彫った低い墓石。傾き、下半分に潮の跡',[B(0,0,.30,.12,1.05)])
def _(m):
    m.push(Tr(0,-.25,0),Rz(-.12),Rx(-.09)); o=[(-.27,0),(.27,0),(.25,.92)]+[(.25*math.cos(a)+0,.98+.30*math.sin(a)) for a in np.linspace(.0,pi,9)]+[(-.25,.92)]; m.ext(A(o),(),-.075,.06,'stone',bev=.018); m.push(Tr(0,.95,.055),Rx(pi/2)); m.lathe([(.17,0),(.165,.018),(.135,.018),(.13,0)],22,'stone'); m.S.pop(); m.ext(A([(-.025,.30),(.025,.30),(.02,.80),(-.02,.80)]),(),.05,.078,'stone',bev=.008,back=False); m.S.pop()
    [m.tube([(x,.42,.09),(x+.02,.25,.11),(x+.04,.03,.14)],[.005,.010,.003],4,'weed',flat=.3) for x in(-.2,-.13,-.02,.1,.18)]; [m.rubble((math.cos(a)*.34,.02,math.sin(a)*.18),.09,12,'rock',seed=int(a*7)) for a in(.3,1.4,2.6,4.,5.4)]; return m,dict(aod=.4,ang=48)
@DS('grave_slab_broken',(1.3,.35,2.2),'stone','割れて沈んだ墓の蓋石。割れ目から草の根と骨の指',[])
def _(m):
    r=rng(18)
    for o,p,a in((A([(-.48,-1.),(.48,-1.),(.48,-.12),(.15,.05),(-.10,-.08),(-.48,.10)]),(0,.10,0),(.05,-.04)),(A([(-.48,.16),(-.10,-.02),(.16,.11),(.48,-.05),(.48,1.),(-.48,1.)]),(.03,.05,.04),(-.09,.06))): m.push(Tr(*p),Rx(a[0]),Rz(a[1]),Rx(pi/2)); m.ext(o,(),-.02,.10,'stone',bb=.018,bev=0); m.S.pop()
    for k in range(4): x=-.06+.035*k; m.tube([(x,.0,.02),(x+.01,.12,.03+.01*k),(x+.015,.155,.08),(x+.018,.135,.13)],[.008,.0075,.006,.004],6,'bone')
    for i in range(8): x=r.uniform(-.4,.4); m.tube([(x,.02,.0),(x+r.uniform(-.1,.1),.14,.05),(x+r.uniform(-.15,.15),.10,.18)],[.004,.006,.001],4,'weed',flat=.3)
    return m,dict(aod=.35,ang=45)
@DS('bier',(1.0,.55,2.6),'timber','担ぎ棺台。布が掛かり、上は空。持ち手の一本が折れている',[B(0,0,.35,.95,.4)])
def _(m):
    m.gs=.9
    for s in(-1,1): m.tube([(s*.30,.40,-1.25 if s<0 else -.92),(s*.30,.40,1.25)],.026,8,'plank',rough=.04)
    m.tube([(.36,.02,-.95),(.30,.03,-1.28)],[.02,.026],8,'plank'); [m.beam((-.31,.39,z),(.31,.39,z),.05,.03,'plank') for z in np.linspace(-.8,.8,7)]; [m.beam((s*.28,0,z),(s*.28,.39,z),.045,.045,'plank') for s in(-1,1) for z in(-.72,.72)]
    drape(m,-.52,.50,-.55,.62,lambda x,z: .425-max(0,abs(x)-.33)*1.75,'linen',14,12,3,.012,.008,lambda u,v: v<.93+.06*math.sin(u*19)); return m,dict(aod=.4,ang=60)
@DS('urns_wall',(1.3,.75,.5),'clay','納骨の壺の棚。四つのうち一つは口が開き、灰がこぼれる',[B(0,0,.6,.2,.6)])
def _(m):
    m.box((0,.10,0),(.62,.10,.21),'stone',ch=.02,j=.008); m.box((0,.225,0),(.65,.025,.23),'stone',ch=.012)
    for i,x in enumerate((-.45,-.16,.14)): m.push(Tr(x,.25,.02*(i%2))); s=(1,.86,1.08)[i]; pot(m,[(0,0),(.06*s,0),(.115*s,.10*s),(.11*s,.20*s),(.06*s,.26*s),(.07*s,.28*s)],18,('clay','clay_dark','clay')[i]); m.lathe([(.085*s,.275*s),(.07*s,.31*s),(.02,.33*s),(.022,.36*s),(0,.37*s)],14,'clay_dark') if i!=1 else m.lathe([(.082*s,.27*s),(.085*s,.31*s),(0,.32*s)],14,'linen',wob=.05); m.S.pop()
    m.push(Tr(.43,.335,.02),Ry(-.5),Rz(pi/2-.12)); pot(m,[(0,-.13),(.06,-.13),(.09,-.03),(.085,.07),(.055,.12),(.06,.14)],18,'clay'); m.S.pop(); m.push(Tr(.30,.245,.12)); mound(m,.12,.08,.03,'ash',3,14,3); m.S.pop(); m.push(Tr(.33,-.01,.28)); mound(m,.13,.10,.04,'ash',5,14,3); m.S.pop(); return m,dict(aod=.3,ang=50)
@DS('bell_hand',(.35,.35,.3),'bronze','置き忘れた手鐘。横倒しで舌が覗く',[])
def _(m): m.push(Tr(0,.085,0),Ry(.5),Rz(pi/2-.2)); m.lathe([(.09,-.10),(.092,-.085),(.070,-.04),(.060,.03),(.040,.065),(0,.075)],20,'bronze'); m.lathe([(0,.055),(.05,.02),(.080,-.10),(.09,-.10)],20,'bronze'); m.tube([(0,.07,0),(0,.10,0),(0,.19,0)],[.010,.015,.017],9,'plank'); m.tube([(0,.05,0),(.02,-.05,0),(.03,-.10,0)],[.005,.006,.014],7,'iron'); m.S.pop(); return m,dict(aod=.12,ang=45)
@DS('bell_gate',(1.3,1.7,.6),'timber_tar','道の小さな鐘。門形の枠に、縄つき',[C(-.5,0,.09,1.5),C(.5,0,.09,1.5)])
def _(m):
    m.gs=.8; [m.beam((s*.5,-.3,0),(s*.46,1.52,0),.10,.10,'tarwood',ch=.010) for s in(-1,1)]; [m.beam((s*.5,.02,z),(s*.485,.5,0),.06,.06,'tarwood') for s in(-1,1) for z in(-.28,.28)]; m.beam((-.64,1.55,0),(.64,1.55,0),.12,.11,'tarwood',ch=.012); [m.box((s*.27,1.66,0),(.36,.012,.20),'greywood',ch=.004,rz=-s*.20) for s in(-1,1)]
    m.tube([(0,1.50,0),(0,1.40,0)],.016,7,'iron'); m.push(Tr(0,1.08,0)); m.lathe([(.165,0),(.17,.012),(.155,.04),(.125,.10),(.112,.20),(.085,.27),(.03,.31),(0,.312)],24,'bronze'); m.lathe([(0,.28),(.08,.24),(.10,.10),(.15,0),(.165,0)],24,'bronze'); m.lathe([(.119,.135),(.126,.142),(.118,.15)],24,'bronze'); m.S.pop(); m.tube([(0,1.33,0),(0,1.12,0),(.01,1.05,0)],[.008,.012,.022],8,'iron'); m.tube([(.01,1.04,0),(.04,.8,.02),(.0,.62,.03),(.01,.58,.03)],[.008,.008,.009,.014],6,'thatch'); return m,dict(aod=.4)
@DS('lantern_ground',(.4,.45,.35),'iron','地面に置かれた角灯。硝子が一枚割れている',[],light=[0,.2,0])
def _(m):
    m.box((0,.02,0),(.10,.02,.10),'iron',ch=.006); [m.beam((sx*.085,.03,sz*.085),(sx*.085,.27,sz*.085),.014,.014,'iron') for sx in(-1,1) for sz in(-1,1)]; m.box((0,.275,0),(.105,.010,.105),'iron',ch=.004); m.lathe([(.13,.283),(.055,.35),(.05,.38),(0,.385)],4,'iron',a0=pi/4,a1=pi/4+2*pi); [m.beam((sx*.085,.15,-.085),(sx*.085,.15,.085),.008,.008,'iron') for sx in(-1,1)]; [m.beam((-.085,.15,sz*.085),(.085,.15,sz*.085),.008,.008,'iron') for sz in(-1,1)]
    handle(m,(0,.38,0),.06,.055,.006,'iron'); candle(m,(0,.04,0),.09,.02,3); return m,dict(aod=.15)
@DS('net_heap',(1.6,.45,1.3),'thatch','丸めた網の山。木の浮きが覗き、魚が一尾絡んだまま',[C(0,0,.5,.3)])
def _(m):
    r=rng(25); top=lambda x,z: max(0,.30*math.exp(-(x*x/.20+z*z/.13))+.12*math.exp(-((x-.35)**2/.06+(z+.12)**2/.06)))
    m.push(Tr(0,-.03,0)); mound(m,.60,.46,.30,'thatch',5,24,5); m.S.pop()
    for i in range(34):
        a=r.uniform(0,pi); c,s=math.cos(a),math.sin(a); o=r.normal(0,.20); t=np.linspace(-.62,.62,8); m.tube([(c*q-s*(o+.05*math.sin(q*9+i)),.018+top(c*q-s*o,s*q+c*o)+.02*math.sin(q*11+i),s*q+c*(o+.05*math.sin(q*9+i))) for q in t],.0045,3,'thatch',cap=False)
    for i in range(7): x,z=r.uniform(-.5,.5),r.uniform(-.35,.35); m.push(Tr(x,top(x,z)+.03,z),Ry(i),Rz(1.3)); m.lathe([(.008,-.05),(.034,-.045),(.04,0),(.034,.045),(.008,.05)],9,'plank'); m.S.pop()
    m.push(Tr(.12,.26,.18),Ry(.7),Rx(.9)); fishd(m,.28,7); m.S.pop(); return m,dict(aod=.3,ang=60)
@DS('trough',(1.7,.5,.7),'timber_grey','丸太を刳った水桶。底に濁った水、縁が舐められて凹む',[B(0,0,.8,.27,.45)])
def _(m):
    m.push(Tr(0,.24,0)); xs=np.linspace(-.78,.78,9); V=[];F=[]; n=9
    for x in xs:
        e=1-.10*(abs(x)/.78)**6
        for k in range(n): a=pi+pi*k/(n-1); V.append((x,math.sin(a)*.24*e+(.02*math.cos(x*4) if k in(0,n-1) else 0)+.18,math.cos(a)*.27*e))
        for k in range(n): a=2*pi-pi*k/(n-1); w=1 if abs(x)<.66 else .0; V.append((x,(math.sin(a)*.18 if abs(x)<.7 else 0)*e+.18+(.02*math.cos(x*4) if k in(0,n-1) else 0),math.cos(a)*.215*e))
    N=2*n
    for i in range(8):
        for k in range(N): p,q=i*N+k,i*N+(k+1)%N; F+=[(p,q,q+N),(p,q+N,p+N)]
    for b,g in((0,0),(8*N,1)):
        for k in range(n-1): f=[(b+k,b+k+1,b+N-1-k-1),(b+k,b+N-1-k-1,b+N-1-k)]; F+=[t[::-1] if g==0 else t for t in f]
    m.add(V,[f[::-1] for f in F],'greywood',g=0); m.S.pop(); m.box((0,.33,0),(.68,.004,.17),'clay_dark'); [m.beam((x,.05,-.30),(x,.05,.30),.10,.10,'greywood',ch=.01) for x in(-.5,.5)]; return m,dict(aod=.35,ang=48)
@DS('scythe_hooks',(1.0,1.6,.4),'timber','壁の掛け板に下がる道具。鉤・小鎌・縄・空いた釘。-z に壁',[])
def _(m):
    m.gs=1.1; m.box((0,1.45,-.02),(.48,.055,.014),'plank',ch=.004); [m.tube([(x,1.46,-.01),(x,1.47,.06),(x,1.49,.07)],.007,5,'iron') for x in(-.4,-.2,0,.2,.4)]
    m.tube([(-.4,1.48,.045),(-.40,.95,.04)],[.014,.016],7,'plank'); m.tube([(-.40,.96,.04),(-.40,.86,.05),(-.34,.78,.06),(-.27,.82,.07),(-.28,.88,.07)],[.010,.009,.008,.006,.002],6,'iron')
    m.tube([(-.2,1.48,.045),(-.20,1.33,.04)],.014,7,'plank'); m.tube([(-.20,1.33,.04),(-.21,1.24,.04),(-.13,1.12,.04),(-.02,1.10,.04),(.05,1.17,.04)],[.010,.020,.024,.018,.003],5,'iron',flat=.2,up=(0,0,1)); m.push(Tr(.2,1.24,.05),Rx(pi/2)); coil(m,.13,.010,2,3,seed=2,n=5,seg=12); m.S.pop(); m.tube([(.2,1.48,.06),(.21,1.38,.07)],.010,5,'thatch'); m.push(Tr(.4,1.48,.05)); m.tube([(0,0,0),(0,-.25,0)],.012,6,'plank'); m.box((0,-.33,0),(.05,.09,.008),'iron',ch=.003); m.S.pop(); return m,dict(aod=.2)
@DS('steps_wood',(1.5,1.0,1.7),'timber_grey','短い木の階段。四段、一段は割れている。-z が高い（y=0.8）',[B(0,-.65,.6,.16,.55)],plat=[P(0,0,.6,.8,.82,.06)])
def _(m):
    m.gs=.8
    for s in(-1,1): m.push(Tr(s*.60,0,0),Ry(-pi/2)); m.ext(A([(.82,-.05),(.82,.08),(-.62,.86),(-.84,.86),(-.84,.62),(.55,-.05)]),(),-.025,.025,'greywood',bev=.004); m.S.pop()
    for i in range(4): y=.20*(i+1); z=.60-.38*i; m.box((0,y,z),(.68,.02,.17),'greywood',ch=.006,j=.005,rz=.01*(i%3-1)) if i!=2 else (m.box((-.36,y,z),(.31,.02,.17),'greywood',ch=.006,j=.01),m.box((.32,y-.05,z),(.34,.02,.17),'greywood',ch=.006,j=.01,rz=-.14))
    for s in(-1,1): m.beam((s*.58,-.05,-.74),(s*.58,.80,-.74),.09,.09,'greywood')
    return m,dict(aod=.4)
@DS('plank_path',(1.3,.12,3.2),'timber_grey','泥に敷いた渡り板。踏まれて沈み、向きが揃わない',[])
def _(m):
    r=rng(30); m.gs=.8; [m.beam((s*.36,.01,-1.55),(s*.36+r.uniform(-.05,.05),.01,1.55),.09,.05,'greywood') for s in(-1,1)]
    for i in range(13): m.box((r.uniform(-.06,.06),.052-(.03 if i in(4,9) else 0),-1.45+.24*i),(r.uniform(.46,.62),.016,r.uniform(.085,.112)),'greywood',ch=.005,j=.006,ry=r.normal(0,.05),rz=r.normal(0,.03),seed=i)
    return m,dict(aod=.2)
@DS('fence_wattle',(2.3,1.05,.3),'bark','柴を編んだ垣。片端がほどけている',[B(0,0,1.05,.08,.9)])
def _(m):
    r=rng(31); xs=np.linspace(-1.05,1.05,8); [m.tube([(x,-.25,0),(x+r.uniform(-.02,.02),r.uniform(.88,1.05),0)],[.028,.018],7,'bark',rough=.1,seed=i) for i,x in enumerate(xs)]
    for k in range(17):
        y=.05+.048*k; e=1.12 if k<9 else 1.12-.05*(k-8)**1.35; t=np.linspace(-1.12,e,19); m.tube([(x,y+.008*math.sin(x*7+k)+(.03*(x-e+.35)/.35 if x>e-.35 and k>8 else 0),(.034 if k%2 else -.034)*math.cos((x+1.05)/.3*pi)) for x in t],r.uniform(.011,.017),5,'bark',rough=.1,seed=k)
    return m,dict(aod=.3)
@DS('fence_drift',(2.6,1.3,.4),'timber_grey','流木と舟板を寄せ集めた柵。高さがばらばら',[B(0,0,1.2,.1,1.0)])
def _(m):
    r=rng(32); x=-1.2; i=0
    while x<1.22:
        h=r.uniform(.75,1.3); w=r.uniform(.05,.10); a=r.normal(0,.05)
        if i%3==1: m.tube([(x,-.2,0),(x+a,h*.5,.02),(x+a*2,h,0)],[w*.6,w*.52,w*.35],7,'greywood',rough=.12,seed=i)
        else: m.push(Tr(x,0,0),Rz(-a)); m.ext(A([(-w,-.2),(w,-.2),(w*.98,h-.05),(w*.3,h+r.uniform(-.02,.05)),(-w*.95,h-r.uniform(0,.12))]),(),-.014,.014,'greywood' if i%4 else 'tarwood',bev=.004); m.S.pop()
        x+=w*2+r.uniform(.03,.10); i+=1
    for y,s in((.30,.045),(.78,.045)): m.tube([(-1.27,y,s),(0,y+.03,s+.01),(1.27,y-.02,s)],[.026,.03,.024],7,'greywood',rough=.09,seed=int(y*9))
    return m,dict(aod=.35)
@DS('scarecrow_net',(1.3,1.9,.45),'timber_grey','鳥よけの人形。古着と網、頭は浮き玉。遠目には人に見える',[C(0,0,.1,1.8)])
def _(m):
    r=rng(33); m.tube([(0,-.3,0),(.02,1.55,0)],[.035,.028],8,'greywood',rough=.08); m.tube([(-.62,1.30,0),(0,1.36,.0),(.60,1.26,.0)],.022,7,'greywood',rough=.08)
    m.push(Tr(.02,1.68,.0)); m.lathe([(math.sin(a)*.125,-math.cos(a)*.14) for a in np.linspace(.05,pi-.05,9)],14,'burlap',wob=.04); m.tube([(math.cos(a)*.075,-.13,math.sin(a)*.075) for a in np.arange(9)/9*2*pi],.010,5,'thatch',closed=True); m.S.pop()
    m.sheet(lambda u,v: A([.02+(u-.5)*(1.12-.55*min(1,v*2.2))+.02*math.sin(v*13),1.40-.05*abs(u-.5)*2-.80*v,.055+.02*math.sin(u*19+v*3)+.03*v]),12,10,'dyed',.008,lambda u,v: v<.85+.13*math.sin(u*23)); m.sheet(lambda u,v: A([.02+(u-.5)*(1.12-.55*min(1,v*2.2)),1.40-.05*abs(u-.5)*2-.72*v,-.055+.02*math.sin(u*17+v*4)-.03*v]),10,8,'dyed',.008,lambda u,v: v<.85+.13*math.sin(u*19))
    for s in(-1,1): m.sheet(lambda u,v,s=s: A([s*(.40+.20*u),1.33-.04*u-.34*v-.05*math.sin(u*5),.04*math.sin(u*6+v*3)]),4,5,'burlap',.007,lambda u,v: v<.8+.2*math.sin(u*20)); [m.tube([(s*(.60+.012*i),1.27,0),(s*(.63+.02*i),1.16,.02*i-.03)],[.004,.002],4,'thatch') for i in range(4)]
    return m,dict(aod=.35,ang=60)
@DS('gate_garden',(1.3,1.15,.3),'timber_grey','低い木戸。片方の革の蝶番が切れ、開いたまま傾ぐ',[C(-.55,0,.08,1.),C(.55,0,.08,1.)])
def _(m):
    [m.tube([(s*.56,-.3,0),(s*.57,1.12,0)],[.06,.05],9,'greywood',rough=.08,seed=s+3) for s in(-1,1)]; m.push(Tr(-.50,.03,.04),Ry(-.45),Rz(-.08)); [m.box((.10+.16*i,.50,0),(.055,.42,.010),'greywood',ch=.004,j=.005) for i in range(6)]; [m.box((.50,y,.02),(.47,.04,.012),'greywood',ch=.004) for y in(.26,.74)]; m.box((.5,.5,.038),(.50,.032,.010),'greywood',rz=.52); m.S.pop(); m.box((-.52,.80,.05),(.06,.03,.006),'leather',ch=.002); return m,dict(aod=.3)
@DS('statue_small',(.7,1.0,.6),'stone','路傍の小さな像。跪いて手を伏せる。顔は潮で消えた',[C(0,0,.26,.85)])
def _(m):
    m.box((0,.07,0),(.28,.09,.24),'stone',ch=.03,j=.01); q=[((0,.17,-.03),(0,.30,-.04),.17,.135,.85),((0,.30,-.04),(0,.52,-.01),.13,.125,.75),((0,.55,.0),(0,.62,.02),.055,.05),((0,.70,.035),(0,.76,.02),.078,.082)]
    for s in(-1,1): q+=[((s*.10,.20,-.02),(s*.12,.19,.15),.085,.068),((s*.13,.52,-.01),(s*.18,.37,.05),.052,.044),((s*.18,.37,.05),(s*.04,.33,.17),.042,.034),((s*.04,.33,.17),(s*.01,.40,.18),.032,.026)]
    q+=[((0,.80,-.02),(0,.52,-.10),.085,.115,.8),((-.06,.74,.0),(-.09,.55,-.02),.035,.045),((.06,.74,.0),(.09,.55,-.02),.035,.045)]
    body(m,q,'stone',.014,2000,.045,((.007,18.),),(((-.028,.735,.115),(-.026,.733,.10),.013,.012),((.028,.735,.115),(.026,.733,.10),.013,.012))); m.tube([(-.10,.53,.07),(0,.46,.14),(.10,.53,.07)],.008,5,'thatch'); [(m.push(Tr(x,.46+abs(x)*.6,.155-abs(x)*.6),Rx(1.2),Sc(.025)),cockle(m,1.,n=5),m.S.pop()) for x in(-.05,0,.05)]; return m,dict(aod=.3,ang=60)
@DS('head_statue',(1.0,.85,1.0),'stone','首だけになって埋もれた大きな石像の頭',[C(0,0,.4,.6)])
def _(m):
    r=rng(36); m.push(Tr(0,.24,-.05),Ry(.25),Rz(.42),Rx(-.62)); q=[((0,.10,-.05),(0,.22,-.08),.32,.31),((0,-.12,.06),(0,-.20,.10),.23,.17),((0,.14,.24),(0,-.02,.315),.030,.055),((-.06,-.035,.265),(.06,-.035,.265),.030,.030),((-.075,-.125,.265),(.075,-.125,.265),.026,.026),((-.065,-.165,.255),(.065,-.165,.255),.028,.028),((0,-.26,.22),(0,-.27,.20),.065,.05),((-.20,.155,.18),(-.05,.135,.255),.030,.034),((.05,.135,.255),(.20,.155,.18),.034,.030),((-.10,.065,.225),(-.13,.065,.215),.050,.045),((.10,.065,.225),(.13,.065,.215),.050,.045),((-.13,-.05,.19),(-.17,-.02,.12),.09,.09),((.13,-.05,.19),(.17,-.02,.12),.09,.09),((0,-.25,-.02),(0,-.45,-.05),.16,.17),((-.30,.05,.0),(-.30,-.04,.0),.040,.03),((.30,.05,.0),(.30,-.04,.0),.040,.03)]
    body(m,q,'stone',.016,5200,.035,((.010,16.),),[((-.07,.066,.283),(-.15,.062,.26),.007,.006),((.07,.066,.283),(.15,.062,.26),.007,.006),((-.07,-.145,.30),(.07,-.145,.30),.007,.007),((.12,.34,.22),(.36,.10,.24),.09,.05)])
    for k in range(5): m.tube([(math.cos(a)*(.335-.012*abs(k-1.5)),.13+.075*k+.05*math.cos(a)*0,-.06+math.sin(a)*(.335-.03*max(0,k-1))) for a in np.linspace(-.55-pi/2-1.4,-.55-pi/2+2.5,14)],.028,6,'stone')
    m.S.pop(); [m.rubble((math.cos(a)*.5,.03,math.sin(a)*.45),r.uniform(.05,.12),12,'stone',seed=int(a*9)) for a in(.2,1.1,2.4,3.3,4.6,5.5)]; return m,dict(aod=.4,ang=60)
@DS('anchor_small',(1.0,.9,1.5),'iron','舟の錨。砂に爪を立て、縄が切れている',[])
def _(m):
    m.push(Tr(0,.10,0),Ry(.4),Rz(.55),Rx(pi/2-.18)); m.tube([(0,-.55,0),(0,.0,0),(0,.62,0)],[.036,.030,.024],9,'iron'); m.tube([(-.40,-.28,0),(-.30,-.44,0),(-.14,-.54,0),(0,-.57,0),(.14,-.54,0),(.30,-.44,0),(.40,-.28,0)],[.014,.026,.034,.040,.034,.026,.014],8,'iron'); [m.hull([(s*.40+a,-.28+b,z) for a,b,z in((0,.08,0),(-s*.10,.0,.06),(-s*.10,.0,-.06),(-s*.02,-.10,.0),(-s*.12,-.01,0))],'iron') for s in(-1,1)]; m.tube([(0,.50,-.34),(0,.50,.34)],[.024,.024],8,'plank'); m.tube([(math.cos(a)*.065,.68+math.sin(a)*.065,0) for a in np.arange(12)/12*2*pi],.011,6,'iron',closed=True); m.S.pop()
    m.tube([(.05,.32,.62),(.12,.12,.72),(.22,.015,.66),(.35,.012,.5),(.30,.012,.3)],.014,6,'thatch'); return m,dict(aod=.3)
@DS('helm_spear',(.8,1.5,.6),'iron','兜を掛けて突き立てた槍。守り手の墓',[])
def _(m):
    r=rng(38); m.tube([(0,-.2,0),(.03,.7,.01),(.07,1.42,.0)],[.018,.017,.016],8,'plank'); m.push(Tr(.072,1.30,0),Rz(-.12),Ry(.4)); m.lathe([(.118,-.06),(.122,.0),(.112,.07),(.075,.125),(0,.145)],18,'iron'); m.lathe([(0,.135),(.07,.115),(.105,.07),(.115,0),(.112,-.06),(.118,-.06)],18,'iron'); m.lathe([(.118,-.062),(.165,-.085),(.168,-.078),(.120,-.045)],18,'iron'); m.box((0,.0,.125),(.010,.075,.008),'iron',ch=.003); m.S.pop()
    for i in range(9): a=2*pi*i/9; m.rubble((math.cos(a)*r.uniform(.12,.24),.04,math.sin(a)*r.uniform(.12,.24)),r.uniform(.08,.12),13,'rock',seed=i)
    m.sheet(lambda u,v: A([.03+.16*u+.02*math.sin(v*8),.95-.38*v-.05*u,.02+.05*math.sin(u*8+v*4)]),4,6,'dyed',.006,lambda u,v: v<.75+.25*math.sin(u*15)); return m,dict(aod=.3)
@DS('shield_broken',(.95,.35,.85),'timber','踏み割られた丸盾。縁の鉄がめくれている',[])
def _(m):
    m.push(Tr(-.08,.08,0),Rx(.18),Rz(-.12)); w=[-.36,-.24,-.12,0,.12,.24,.36]
    for i,x in enumerate(w):
        if i==5: continue
        h=math.sqrt(max(.01,.41**2-x*x)); m.box((x,.02*math.cos(x*4),0),(.056,.008,h-.01),'plank',ch=.003,j=.003)
    m.lathe([(0,.075),(.05,.07),(.085,.035),(.115,.022)][::-1],16,'iron'); m.tube([(math.cos(a)*.415,.012+.05*max(0,a-4.6),math.sin(a)*.415) for a in np.linspace(.4,5.6,22)],.012,5,'iron',flat=1.6,up=(0,1,0)); m.S.pop(); m.box((.42,.012,.12),(.05,.007,.30),'plank',ry=.6,ch=.003); m.box((.36,.012,-.30),(.05,.007,.13),'plank',ry=-.5,ch=.003); return m,dict(aod=.2)
@DS('arrows_ground',(1.3,.6,1.1),'timber','外れた矢。地面に七本、向きが揃い、折れた一本が横たわる',[])
def _(m):
    r=rng(40)
    for i in range(8):
        x,z=r.uniform(-.5,.5),r.uniform(-.4,.4)
        if i==7: m.push(Tr(x,.012,z),Ry(1.),Rx(pi/2))
        else: m.push(Tr(x,-.10,z),Ry(.2+r.normal(0,.08)),Rx(-.62+r.normal(0,.07)))
        m.tube([(0,0,0),(0,.68 if i!=7 else .33,0)],.0055,5,'plank'); 
        if i!=7: [m.add([(math.cos(a)*.005,.52,math.sin(a)*.005),(math.cos(a)*.034,.54,math.sin(a)*.034),(math.cos(a)*.034,.63,math.sin(a)*.034),(math.cos(a)*.005,.655,math.sin(a)*.005)],[(0,1,2),(0,2,3),(0,2,1),(0,3,2)],'linen') for a in(0,2.1,4.2)]
        m.S.pop()
    return m,dict(aod=.2)
@DS('cage_bird',(.55,.7,.55),'timber','戸の開いた鳥籠。床に羽根',[])
def _(m):
    m.push(Tr(0,.03,0),Rz(.10)); m.lathe([(0,0),(.20,0),(.21,.012),(.20,.026),(0,.024)],18,'plank'); [m.tube([(math.sin(a)*.195,.02,math.cos(a)*.195),(math.sin(a)*.195,.34,math.cos(a)*.195),(math.sin(a)*.13,.46,math.cos(a)*.13),(0,.52,0)],.0035,4,'iron',cap=False) for k,a in enumerate(np.arange(20)/20*2*pi) if k not in(1,2,3)]; [m.tube([(math.sin(a)*.197,y,math.cos(a)*.197) for a in np.arange(20)/20*2*pi],.005,4,'iron',closed=True) for y in(.12,.34)]; m.tube([(math.cos(a)*.03,.55+math.sin(a)*.03,0) for a in np.arange(9)/9*2*pi],.005,5,'iron',closed=True); m.tube([(-.19,.17,0),(.19,.17,0)],.006,5,'plank'); m.S.pop()
    m.push(Tr(.13,.05,.17),Ry(.9)); [m.tube([(x,0,0),(x,.26,0)],.0035,4,'iron') for x in(0,.04,.08,.12)]; [m.tube([(0,y,0),(.12,y,0)],.0035,4,'iron') for y in(0,.26)]; m.S.pop(); [m.add([(x,.008,z),(x+.07*math.cos(a)-.012*math.sin(a),.014,z+.07*math.sin(a)+.012*math.cos(a)),(x+.09*math.cos(a),.010,z+.09*math.sin(a)),(x+.07*math.cos(a)+.012*math.sin(a),.014,z+.07*math.sin(a)-.012*math.cos(a))],[(0,1,2),(0,2,3),(0,2,1),(0,3,2)],'linen') for x,z,a in((.2,.05,.4),(-.15,.24,2.),(.22,-.15,4.))]; return m,dict(aod=.2)
@DS('mortar_pestle',(.6,.65,.5),'stone','石の臼と木の杵。中に砕きかけの貝、床に白い粉',[C(-.05,0,.2,.4)])
def _(m): m.push(Tr(-.05,0,0)); m.lathe([(.15,0),(.17,.03),(.15,.12),(.19,.26),(.215,.38),(.20,.40),(.165,.39),(.12,.24),(0,.20)],20,'stone',wob=.02); m.push(Tr(0,.24,0)); mound(m,.13,.13,.03,'shell',3,14,3); m.S.pop(); m.tube([(.02,.26,.0),(.16,.45,.05),(.27,.66,.09)],[.045,.028,.026],9,'plank'); m.S.pop(); m.push(Tr(.18,-.01,.14)); mound(m,.18,.14,.02,'shell',4,16,3); m.S.pop(); return m,dict(aod=.25,ang=48)
@DS('book_stand',(.65,1.15,.55),'timber_tar','傾いた書見台。頁の貼り付いた本が開いている',[C(0,0,.18,1.)])
def _(m):
    m.push(Rz(.06)); m.lathe([(.20,0),(.20,.04),(.09,.08),(.045,.14),(.04,.45),(.06,.52),(.04,.60),(.038,.92),(.07,.97)],12,'tarwood'); m.push(Tr(0,1.0,0),Rx(.55)); m.box((0,0,0),(.27,.012,.20),'tarwood',ch=.005); m.box((0,.028,.195),(.27,.022,.010),'tarwood',ch=.004); m.box((0,.020,.0),(.215,.006,.155),'leather',ch=.003)
    for s in(-1,1): m.sheet(lambda u,v,s=s: A([s*.205*u,.030+.035*math.sin(min(1,u*1.3)*pi)*.8+.004*math.sin(v*9),-.145+.29*v]),6,3,'linen',.022)
    m.S.pop(); m.S.pop(); return m,dict(aod=.25,ang=50)
# ───────── 白潟：塩田・市・関・沈み船 ─────────
def splint(m,p,d,R,L_,r,k=6,mat='wood'):
    """折れ口のささくれ。p から d の向きに尖った木片"""
    d=A(d,float)/np.linalg.norm(d); a=np.cross(d,(.3,.8,.5)); a/=np.linalg.norm(a); b=np.cross(d,a); p=A(p,float)
    for i in range(k): t=2*pi*i/k; o=(a*math.cos(t)+b*math.sin(t))*R*.55; l=L_*r.uniform(.35,1.); m.tube([p-d*R+o,p+o+d*l*.4,p+o*1.1+d*l],[R*.42,R*.34,.002],4,mat)
def pole(m,a,b,R0,R1,mat='greywood',n=8,seed=0,sagx=0):
    a=A(a,float); b=A(b,float); m.tube([a,(a+b)/2+[sagx,0,sagx*.5],b],[R0,(R0+R1)/2,R1],n,mat,rough=.08,seed=seed)
def saltman(m,seed,pose):
    """塩に固められた人。肉ではなく塩の塊として見せる"""
    r=rng(seed); lean,armL,armR,knee=pose
    with m.push(Rz(lean)):
        q=[((0,.10,0),(0,.70,0),.27,.17,.8),((0,.72,0),(0,.98,-.01),.165,.15,.75),((0,1.02,0),(0,1.33,-.01),.155,.17,.68),((-.12,1.36,-.01),(.12,1.36,-.01),.085,.085),((0,1.42,.0),(0,1.52,.02),.06,.055),((0,1.60,.035),(0,1.69,.02),.082,.09),((0,1.70,-.02),(0,1.45,-.06),.095,.12)]
        for s,P_ in((-1,armL),(1,armR)): a=[(s*.19,1.35,0)]+[(s*x,y,z) for x,y,z in P_]; q+=[(a[i],a[i+1],R0,R1) for i,(R0,R1) in zip(range(len(a)-1),((.072,.058),(.056,.045),(.045,.045)))]
        body(m,q,'salt',.024,2600,.07,((.030,7.),(.014,22.)))
    crys(m,r,14,.36)
def crys(m,r,n,R,y1=.10):
    """足元に育った塩の結晶。四角い結晶が寄り合う"""
    for i in range(n): a=r.uniform(0,6.28); d=R*r.uniform(.5,1.1); s=r.uniform(.025,.075); m.box((math.cos(a)*d,s*.6,math.sin(a)*d*.85),(s,s*r.uniform(.7,1.3),s),'salt',ch=s*.12,ry=r.uniform(0,3),rx=r.uniform(-.5,.5),rz=r.uniform(-.5,.5),j=s*.08)
@DR('shio','saltman_a',(1.0,1.8,.8),'salt','塩に固まった番兵。槍を握ったまま。立ち姿',[C(0,0,.3,1.75)])
def _(m): saltman(m,1,(.03,((.30,1.12,.10),(.30,.98,.30),(.28,1.0,.36)),((.32,1.10,.02),(.34,.86,.08)),0)); m.tube([(-.28,.0,.38),(-.285,1.0,.38),(-.30,2.25,.34)],.017,8,'greywood'); m.hull([(-.30+a,2.25+b,.34+c) for a,b,c in((-.04,0,0),(.04,0,0),(0,0,.015),(0,0,-.015),(0,.24,0),(-.03,.06,0),(.03,.06,0))],'iron'); return m,dict(aod=.4,ang=55)
@DR('shio','saltman_b',(1.1,1.3,1.1),'salt','膝をつき、顔を覆ったまま固まった人',[C(0,0,.4,1.2)])
def _(m):
    r=rng(4); q=[((0,.12,-.18),(0,.40,-.10),.22,.17,.9),((0,.42,-.09),(0,.80,.02),.16,.17,.72),((-.11,.86,.04),(.11,.86,.04),.08,.08),((0,.92,.08),(0,1.0,.14),.06,.06),((0,1.05,.19),(0,1.13,.18),.085,.09),((0,1.12,.12),(0,.90,-.02),.09,.12)]
    for s in(-1,1): q+=[((s*.12,.30,-.10),(s*.17,.27,.22),.11,.085),((s*.17,.27,.22),(s*.16,.07,-.12),.08,.065),((s*.18,.86,.04),(s*.26,.66,.20),.068,.055),((s*.26,.66,.20),(s*.07,.98,.30),.052,.042),((s*.07,.98,.30),(s*.03,1.12,.285),.045,.035)]
    body(m,q,'salt',.022,2600,.06,((.026,7.),(.013,22.))); crys(m,r,16,.42); return m,dict(aod=.4,ang=60)
@DR('shio','saltman_c',(1.0,1.1,1.0),'salt','腰から上が折れ落ちた塩の人。胴の中は空',[C(0,0,.3,.9)])
def _(m):
    r=rng(5); body(m,[((0,.10,0),(0,.70,0),.27,.17,.8),((0,.72,0),(0,1.02,-.01),.165,.17,.78)],'salt',.022,1800,.07,((.030,7.),(.014,22.)),(((0,.60,0),(0,1.4,0),.085,.17),),(-.4,-.12,-.4),(.4,.98,.4))
    m.push(Tr(.45,.16,.30),Ry(.6),Rz(1.5)); body(m,[((0,-.18,0),(0,.13,-.01),.15,.17,.68),((-.12,.16,-.01),(.12,.16,-.01),.085,.085),((0,.22,.0),(0,.32,.02),.06,.055),((0,.40,.035),(0,.49,.02),.082,.09),((-.19,.15,0),(-.27,-.10,.06),.07,.05)],'salt',.022,1600,.06,((.024,7.),(.012,22.))); m.S.pop(); crys(m,r,16,.42); return m,dict(aod=.4,ang=60)
@DR('shio','pan_dike',(4.2,.35,.9),'peat','塩田の畦。踏み固めた泥に杭と板の土留め。x方向に4mで続く',[])
def _(m):
    r=rng(6); n=15; V=[];F=[]; Z=[-.42,-.30,-.16,.0,.15,.28,.42]; Y=[-.05,.12,.20,.21,.19,.12,-.05]
    for i in range(n): x=-2.05+4.1*i/(n-1); V+=[(x,y+r.uniform(-.015,.015)*(y>0),z+r.uniform(-.02,.02)*(0<i<n-1)) for z,y in zip(Z,Y)]
    for i in range(n-1):
        for k in range(6): p=i*7+k; F+=[(p,p+1,p+8),(p,p+8,p+7)]
    for b,g in((0,0),((n-1)*7,1)): F+=[(b,b+k,b+k+1)[::1 if g else -1] for k in range(1,6)]
    m.add(V,F,'peat'); [m.box((-1.55+1.03*i,.10,.36),(.505,.09,.012),'greywood',rz=r.uniform(-.03,.03),rx=-.1,j=.005,ch=.004) for i in range(4)]; [m.tube([(x,-.2,.39),(x+r.uniform(-.02,.02),r.uniform(.20,.32),.40)],.024,7,'greywood',rough=.1,seed=i) for i,x in enumerate(np.linspace(-1.9,1.9,7))]
    [m.rubble((r.uniform(-1.9,1.9),.0,-.42),r.uniform(.04,.09),9,'salt',seed=i) for i in range(9)]; return m,dict(aod=.3,ang=55)
@DR('shio','pan_gate',(1.2,.75,.5),'timber_grey','塩田の水口。小さな落とし板と、塩で固まった溝',[B(0,0,.5,.12,.5)])
def _(m): [m.beam((s*.40,-.2,0),(s*.40,.68,0),.09,.10,'greywood',ch=.008) for s in(-1,1)]; m.beam((-.50,.70,0),(.50,.70,0),.07,.06,'greywood',ch=.006); m.box((0,.32,0),(.355,.17,.014),'plank',ch=.005); m.box((0,.56,.0),(.03,.18,.012),'plank',ch=.004); [m.box((s*.44,.10,z),(.012,.12,.24),'greywood',ch=.004) for s in(-1,1) for z in(-.20,.20)]; m.push(Tr(0,-.01,.2)); mound(m,.33,.22,.05,'salt',4,16,3); m.S.pop(); return m,dict(aod=.3)
@DR('shio','salt_cones',(3.4,.75,1.3),'salt','掻き寄せた塩の山が三つ。一つは崩され、板で掬った跡',[C(-1.1,0,.4,.5),C(0,.05,.42,.5)])
def _(m):
    m.push(Tr(-1.1,-.02,0)); mound(m,.52,.50,.62,'salt',11,24,6); m.S.pop(); m.push(Tr(.02,-.02,.05)); mound(m,.56,.52,.70,'salt',12,24,6); m.S.pop(); m.push(Tr(1.15,-.02,-.05)); mound(m,.60,.46,.26,'salt',15,24,6); m.S.pop(); r=rng(7); [m.rubble((1.15+r.normal(0,.35),.03,r.normal(0,.28)),r.uniform(.03,.07),9,'salt',seed=i) for i in range(9)]; m.push(Tr(1.2,.20,.1),Ry(.5),Rz(.35)); m.box((.0,0,0),(.13,.012,.10),'plank',ch=.004); m.tube([(.12,0,0),(.45,.01,0)],.013,7,'plank'); m.S.pop(); return m,dict(aod=.4,ang=60)
@DR('shio','salt_rakes',(1.6,1.75,.6),'timber_grey','塩を掻く長い道具。三本が三脚に組んで立ててある',[C(0,0,.25,1.5)])
def _(m):
    for a,k in((.3,0),(2.4,1),(4.5,2)):
        c,s=math.cos(a),math.sin(a); p=A([c*.46,.0,s*.30]); q=A([-c*.10,1.75,-s*.07]); m.tube([p,(p+q)/2,q],.015,7,'greywood',rough=.05,seed=k); m.push(Tr(*q),Ry(-a),Rz(-.3)); m.box((0,.02,0),(.018,.055,.30),'greywood',ch=.005); [m.box((.05,.0,-.24+.08*i),(.04,.010,.012),'plank',ch=.003) for i in range(7)] if k==1 else None; m.S.pop()
    lashing(m,(0,1.42,0),1,.055,.06,4,.007); return m,dict(aod=.3)
@DR('shio','brine_yoke',(1.5,.5,.6),'timber','天秤棒と桶二つ。一つは倒れ、塩が扇形に乾いた',[C(-.5,0,.18,.3)])
def _(m):
    m.push(Tr(-.5,0,0)); bucketw(m,.13,.165,.29); m.lathe([(.145,.2),(0,.21)],14,'salt'); handle(m,(0,.28,0),.16,.14,.008,'thatch'); m.S.pop(); m.push(Tr(.42,.15,.06),Ry(-.3),Rz(-pi/2)); bucketw(m,.13,.165,.29); m.S.pop(); m.push(Tr(.74,-.01,.10)); mound(m,.30,.24,.03,'salt',4,18,3); m.S.pop(); m.tube([(-.62,.02,.28),(.0,.05,.32),(.66,.02,.26)],[.018,.026,.018],9,'plank',flat=.7); return m,dict(aod=.3)
@DR('shio','boil_oven',(4.2,1.5,2.6),'masonry','煮塩の竈。長い鉄の平鍋が三つの焚き口に載り、縁に塩の白い滴り',[B(0,0,1.9,1.05,1.0)],light=[0,.35,1.1])
def _(m):
    r=rng(8); O=A(bot(-1.85,1.85,-.3,[(-1.15,.38,.26),(0,.38,.26),(1.15,.38,.26)])+[(1.85,.86),(-1.85,.86)]); m.ext(O,(),.65,1.0,'masonry',bev=.03); m.box((0,.28,-.92),(1.85,.58,.12),'masonry',ch=.02); [m.box((s*1.72,.28,-.14),(.13,.58,.70),'masonry',ch=.02) for s in(-1,1)]
    for x in(-1.15,0,1.15): m.box((x,.02,.15),(.30,.03,.5),'ash',ch=.02,j=.02); m.push(Tr(x+r.uniform(-.1,.1),.0,1.15)); mound(m,.26,.20,.07,'ash',int(x*9)+20,14,3); m.S.pop()
    q=[(-1.72,-.90),(1.72,-.90),(1.72,.88),(-1.72,.88)]; m.push(Tr(0,.86,0),Rx(-pi/2)); m.ext(A(q),(),0,.02,'iron'); m.S.pop()
    for a,b in zip(q,q[1:]+q[:1]): m.beam((a[0],.96,-a[1]),(b[0],.96,-b[1]),.022,.20,'iron'); m.tube([(a[0],1.06,-a[1]),(b[0],1.06,-b[1])],.022,6,'iron')
    n=16; V=[];F=[]
    for i in range(n+1):
        for k in range(8): x=-1.69+3.38*i/n; z=-.86+1.72*k/7; V.append((x,.93+.05*math.sin(x*3+z*2)+.05*math.exp(-((x-.6)**2+(z)**2)*4)*2+r.uniform(-.01,.01),z))
    for i in range(n):
        for k in range(7): p=i*8+k; F+=[(p,p+1,p+9),(p,p+9,p+8)]
    m.add(V,F,'salt'); [m.tube([(x,1.05,.92),(x+.01,.9,.93),(x-.01,.9-r.uniform(.1,.4),1.02)],[.03,.03,.012],5,'salt') for x in r.uniform(-1.6,1.6,14)]
    m.tube([(1.1,1.02,-.2),(1.9,1.35,.4),(2.3,1.5,.75)],.018,7,'plank'); m.push(Tr(1.05,.99,-.23),Ry(.6)); m.box((0,0,0),(.10,.012,.14),'plank'); m.S.pop(); return m,dict(aod=.6)
@DR('shio','salt_loaves',(1.7,.85,.9),'timber_grey','棚に並ぶ円錐の塩型。三つ欠けている。印の焼き跡',[B(0,0,.78,.3,.7)])
def _(m):
    r=rng(9); [m.box((0,y,0),(.80,.016,.30),'greywood',ch=.005,j=.004) for y in(.30,.62)]; [m.beam((x,0,z),(x,.66,z),.05,.05,'greywood') for x in(-.74,.74) for z in(-.26,.26)]
    for y in(.316,.636):
        for i in range(6):
            for z in(-.13,.13):
                if r.random()<.2: continue
                m.push(Tr(-.62+.25*i,y,z+r.uniform(-.02,.02))); m.lathe([(.085,0),(.088,.02),(.055,.15),(.028,.22),(0,.235)],10,'salt',wob=.04,seed=i); m.S.pop()
    m.push(Tr(.55,.06,.42),Rz(1.35)); m.lathe([(0,0),(.085,0),(.088,.02),(.055,.15),(.028,.22),(0,.235)],10,'salt',wob=.04); m.S.pop(); return m,dict(aod=.35,ang=50)
@DR('shio','salt_blocks',(1.6,.9,1.1),'salt','切り出した塩の塊。鋸の跡があり、縄を掛けたまま積まれている',[B(0,0,.72,.45,.75)])
def _(m):
    r=rng(10)
    for x,y,z,w,h,d,a in((-.38,.17,.05,.32,.17,.38,.04),(.36,.17,-.02,.34,.17,.36,-.06),(-.05,.52,.0,.33,.17,.36,.15),(.62,.12,.42,.18,.12,.2,.6)): m.box((x,y,z),(w,h,d),'salt',ch=.025,j=.018,ry=a)
    for a,l,q in((0,.35,.40),(1,.40,.35)): m.push(Tr(-.05,.35,0),Ry(.15+a*pi/2)); m.tube([(-l,0,0),(-l*1.02,.17,0),(-l*.96,.35,0),(0,.365,0),(l*.96,.35,0),(l*1.02,.17,0),(l,0,0)],.014,6,'thatch'); m.S.pop()
    [m.rubble((r.uniform(-.7,.8),.02,r.uniform(-.5,.55)),r.uniform(.03,.07),9,'salt',seed=i) for i in range(9)]; return m,dict(aod=.35)
@DR('shio','stall_a',(3.2,2.7,2.2),'timber_grey','市の売り台。布の日除けが片側へ垂れ、台に秤と塩の椀',[B(0,.35,1.3,.38,.85)]+[C(x,z,.07,2.4) for x in(-1.4,1.4) for z in(-.85,.85)])
def _(m):
    r=rng(11); [pole(m,(x,-.25,z),(x*.99,2.5 if z<0 else 2.15,z),.05,.042,seed=int(x*3+z*5)+9) for x in(-1.4,1.4) for z in(-.85,.85)]; [m.tube([(-1.55,y,z),(0,y-.04,z),(1.55,y,z)],.034,8,'greywood',rough=.06) for y,z in((2.48,-.85),(2.13,.85))]
    m.sheet(lambda u,v: A([-1.5+3.0*u,2.52-.37*v+(-.55*max(0,v-.86)/.14 if u>.12 else 0)-.16*math.sin(v*pi)*(.6+.4*math.sin(u*9))+.02*math.sin(u*31),-.90+1.80*min(v,.88)/.88+.05*math.sin(u*11)*max(0,v-.8)*4]),18,12,'burlap',.012,lambda u,v: not((u-.72)**2/.006+(v-.45)**2/.03<1) and v<.96+.04*math.sin(u*29))
    [m.box((r.uniform(-.02,.02),.80,.10+.17*i),(1.32,.018,.082),'greywood',ch=.005,j=.004) for i in range(4)]; [m.beam((x,0,z),(x,.79,z),.06,.06,'greywood') for x in(-1.2,1.2) for z in(.08,.62)]; m.box((0,.45,.66),(1.22,.30,.012),'burlap',j=.02)
    m.push(Tr(.55,.82,.35)); m.lathe([(.07,0),(.075,.015),(.018,.03),(.013,.33),(0,.34)],10,'bronze'); m.beam((-.20,.33,0),(.20,.30,0),.012,.014,'bronze'); [(m.push(Tr(s*.20,y,0)),m.lathe([(0,0),(.05,.006),(.066,.022)],12,'bronze'),m.lathe([(.066,.022),(.05,.010),(0,.004)],12,'bronze'),[m.tube([(.06*math.cos(a),.022,.06*math.sin(a)),(0,.17,0)],.0015,3,'iron') for a in(0,2.1,4.2)],m.S.pop()) for s,y in((-1,.16),(1,.13))]; m.S.pop()
    for x in(-.9,-.6,-.3): m.push(Tr(x,.82,.34)); pot(m,[(0,0),(.05,0),(.10,.04),(.115,.08)],14,'clay',.008); m.push(Tr(0,.045,0)); mound(m,.10,.10,.07,'salt',int(x*9)+20,12,3); m.S.pop(); m.S.pop()
    return m,dict(aod=.6,ang=50)
@DR('shio','stall_b',(2.8,1.5,2.4),'timber_grey','潰れた売り台。柱が前へ倒れ、日除けの布が品物に覆い被さる',[B(0,0,1.0,.6,.55)])
def _(m):
    r=rng(12); pole(m,(-1.2,-.2,-.7),(-1.1,1.45,-.6),.05,.045,seed=1); splint(m,(-1.1,1.45,-.6),(0,1,.1),.045,.18,r,5,'greywood'); pole(m,(1.1,.05,-.8),(1.0,.35,1.2),.05,.042,seed=2); pole(m,(-1.3,.62,.7),(1.35,.12,.95),.045,.036,seed=3); pole(m,(-1.15,1.15,-.6),(1.2,.10,-.4),.04,.034,seed=4)
    m.box((.05,.42,.0),(1.05,.018,.35),'greywood',rz=-.16,ch=.005,j=.01); m.beam((-.9,0,.2),(-.9,.56,.2),.06,.06,'greywood'); m.beam((-.9,0,-.2),(-.9,.56,-.2),.06,.06,'greywood')
    top=lambda x,z: max(.02,.60-.20*(x+.3)-.6*max(0,abs(z-.1)-.5)-.5*max(0,abs(x)-.95))+.06*math.sin(x*5)*math.sin(z*4); drape(m,-1.35,1.3,-.8,1.05,top,'burlap',20,16,5,.025,.012,lambda u,v: not((u-.35)**2/.01+(v-.3)**2/.02<1) and L((u-.5)*.98,(v-.5)*.98)<.62); m.push(Tr(1.1,0,.6)); mound(m,.35,.30,.08,'salt',5,18,3); m.S.pop(); m.push(Tr(-1.15,.0,1.0),Rz(.1)); pot(m,[(0,0),(.09,0),(.14,.10),(.11,.20),(.12,.23)],16,'clay'); m.S.pop(); return m,dict(aod=.6,ang=55)
@DR('shio','stall_c',(2.6,2.3,1.4),'timber_tar','吊るし売りの棚。鉤に空の縄と干物が二つ、下に血の抜け桶',[C(-1.1,0,.09,2.2),C(1.1,0,.09,2.2)])
def _(m):
    r=rng(13); [m.beam((s*1.1,-.3,0),(s*1.1,2.15,0),.11,.11,'tarwood',ch=.012,j=.006) for s in(-1,1)]; [m.beam((s*1.1,.05,z),(s*1.1,.9,0),.07,.07,'tarwood') for s in(-1,1) for z in(-.5,.5)]; m.beam((-1.3,2.12,0),(1.3,2.12,0),.12,.12,'tarwood',ch=.012); m.beam((-1.1,1.35,0),(1.1,1.35,0),.06,.07,'tarwood')
    for i,x in enumerate(np.linspace(-.85,.85,7)):
        l=r.uniform(.12,.5); m.tube([(x,2.05,0),(x+.01,2.05-l,0)],.006,4,'thatch'); m.tube([(x+.01,2.05-l,0),(x+.01,1.98-l,0),(x+.045,1.95-l,0),(x+.06,1.99-l,0)],[.007,.007,.006,.002],5,'iron')
        if i in(1,4): m.push(Tr(x+.03,1.97-l,0),Ry(1.),Rz(-pi/2),Tr(.32,0,0)); fishd(m,.62,i,i==4); m.S.pop()
    m.push(Tr(-.3,0,.15)); bucketw(m,.17,.21,.30,'tarwood'); m.S.pop(); m.sheet(lambda u,v: A([-1.25+.9*u,2.17-.0*v-.85*v*v+.02*math.sin(u*9),.07+.10*v+.03*math.sin(u*13)*v]),8,8,'dyed',.01,lambda u,v: v<.8+.2*math.sin(u*17)); return m,dict(aod=.5,ang=50)
@DR('shio','parasol',(2.3,2.3,2.3),'linen','塩原に刺した日傘。骨が二本折れ、影だけが涼しい',[C(0,0,.06,2.)])
def _(m):
    m.push(Rz(.10)); m.tube([(0,-.3,0),(0,1.1,0),(0,2.2,0)],[.024,.022,.018],8,'plank'); n=8; T=A([0,2.12,0]); P_=[]
    for i in range(n): a=2*pi*i/n; k=i in(2,3); P_.append(A([math.cos(a)*1.08,1.70 if not k else 1.35,math.sin(a)*1.08])*([1,1,1] if not k else [.86,1,.86])); m.tube([T,(T+P_[-1])/2+[0,.09,0],P_[-1]],[.010,.009,.006],5,'plank'); m.tube([(0,1.55,0),(T+P_[-1])/2+[0,.06,0]],.006,4,'plank')
    for i in range(n):
        a,b=P_[i],P_[(i+1)%n]
        if i==5: continue
        m.sheet(lambda u,v: T+(a*(1-v)+b*v-T)*u+A([0,.36*u*(1-u)-.13*u*math.sin(v*pi),0]),6,4,'linen',.006,lambda u,v: not(i==2 and u>.7 and v>.4))
    m.S.pop(); return m,dict(aod=.5,ang=60)
@DR('shio','market_scale',(1.8,2.3,.8),'timber_tar','人の背より高い秤。片皿に塩の塊、片皿は空で上がったまま',[C(0,0,.18,2.2)])
def _(m):
    m.beam((0,-.3,0),(0,2.2,0),.14,.14,'tarwood',ch=.016); [m.beam((s*.45,.02,0),(0,.7,0),.08,.08,'tarwood') for s in(-1,1)]; m.beam((0,.02,-.38),(0,.6,0),.08,.08,'tarwood'); m.beam((0,.02,.38),(0,.6,0),.08,.08,'tarwood'); m.push(Tr(0,2.12,.10),Rz(-.16)); m.beam((-.85,0,0),(.85,0,0),.05,.08,'plank',ch=.008); m.push(Rx(pi/2)); m.lathe([(0,-.08),(.05,-.08),(.05,.05),(0,.05)],12,'iron'); m.S.pop(); m.S.pop()
    for s,y in((-1,2.25),(1,1.98)):
        x=s*.84; c=y-1.35; [chain(m,[(x,y,.10),(x+.24*math.cos(a),c+.03,.10+.24*math.sin(a))],.014,.004,n=3,sg=5) for a in(.5,2.6,4.7)]; m.push(Tr(x,c,.10)); m.lathe([(0,0),(.20,.012),(.265,.045),(.27,.055),(.255,.05),(.19,.022),(0,.012)],18,'bronze'); m.S.pop()
    m.box((.84,.72,.10),(.13,.09,.12),'salt',ch=.02,j=.015,ry=.4); return m,dict(aod=.5)
@DR('shio','umiuri_mats',(2.4,.3,1.6),'thatch','地べたの店。莚に貝と干物と椀、主の座布団だけが残る',[])
def _(m):
    r=rng(14); m.sheet(lambda u,v: A([-1.1+2.2*u,.018+.012*math.sin(u*17+v*5)+.10*max(0,u-.92)/.08*(v<.4),-.65+1.2*v+.02*math.sin(u*9)]),14,8,'thatch',.014,lambda u,v: not(u<.1 and v>.85)); 
    for i in range(5): m.push(Tr(-.8+.24*i,.045,-.25+r.uniform(-.03,.03)),Ry(r.uniform(-.2,.2)+pi/2),Rx(1.4)); fishd(m,.34,i,True); m.S.pop()
    for i in range(12): m.push(Tr(.55+.13*(i%4)+r.uniform(-.02,.02),.035,-.35+.14*(i//4)),Ry(r.uniform(0,6)),Sc(.05)); cockle(m,1.,n=7); m.S.pop()
    for i in range(4): m.push(Tr(-.75+.22*i,.03,.20)); pot(m,[(0,0),(.03,0),(.065,.03),(.075,.055)],12,('clay','clay_dark')[i%2],.006); m.S.pop()
    m.box((.35,.05,.72),(.22,.035,.20),'dyed',ch=.03,j=.01,ry=.1); m.box((.95,.05,.3),(.12,.035,.16),'timber',ch=.006); m.tube([(.86,.10,.22),(1.05,.10,.38)],.008,5,'plank'); return m,dict(aod=.2,ang=55)
@DR('shio','toll_bar',(4.6,1.3,.8),'timber_tar','関の跳ね棒。端に石の重りが括られ、斜めに止まっている',[C(-1.9,0,.16,1.2),B(.4,0,1.9,.08,1.05,.7)])
def _(m):
    [m.beam((-1.9,-.4,z),(-1.9,1.25,z),.12,.12,'tarwood',ch=.012) for z in(-.16,.16)]; m.tube([(-1.9,1.05,-.25),(-1.9,1.05,.25)],.03,8,'iron'); m.tube([(-2.5,.98,0),(0,1.12,0),(2.35,1.24,0)],[.085,.07,.05],9,'bark',rough=.06); m.rubble((-2.35,.78,0),.20,30,'rock',seed=3); [m.tube([(-2.35+.20*math.cos(a)*(k==0),.80+.24*math.sin(a),.20*math.cos(a)*(k==1)) for a in np.arange(12)/12*2*pi],.014,5,'thatch',closed=True) for k in(0,1)]
    m.beam((2.15,-.3,0),(2.15,1.10,0),.10,.10,'tarwood',ch=.01); m.push(Tr(.8,1.02,0)); m.sheet(lambda u,v: A([(u-.5)*.5,-.38*v,.02*math.sin(u*9+v*3)]),5,5,'dyed',.008,lambda u,v: v<.8+.2*math.sin(u*14)); m.S.pop(); return m,dict(aod=.5)
@DR('shio','tally_desk',(1.5,1.2,.9),'timber_tar','帳面方の机。割り符の束、墨壺、塩で貼り付いた帳面',[B(0,0,.65,.36,.85)])
def _(m):
    r=rng(15); m.gs=.8; m.box((0,.80,.0),(.70,.02,.38),'tarwood',ch=.006); [m.box((s*.62,.40,0),(.02,.38,.34),'tarwood',ch=.005) for s in(-1,1)]; m.box((0,.52,-.32),(.60,.25,.012),'tarwood'); m.box((0,.93,-.33),(.70,.11,.012),'tarwood',ch=.005); m.box((0,1.04,-.27),(.70,.012,.08),'tarwood',ch=.004)
    for s in(-1,1): m.sheet(lambda u,v,s=s: A([-.12+s*.17*u,.825+.028*math.sin(min(1,u*1.3)*pi)*.8+.004*math.sin(v*9),-.12+.25*v]),5,3,'linen',.016)
    m.box((-.12,.822,.005),(.185,.004,.135),'leather'); m.push(Tr(.25,.82,-.10)); pot(m,[(0,0),(.04,0),(.045,.03),(.025,.045),(.028,.055)],12,'clay_dark',.006); m.S.pop()
    for i in range(12): m.beam((.40+.018*(i%4),.83+.012*(i//4),-.02+r.uniform(-.02,.02)),(.42+.018*(i%4),.83+.012*(i//4),.20+r.uniform(-.02,.03)),.015,.010,'plank')
    for i in range(6): m.box((-.55+.09*i,1.085,-.27),(.033,.033,.05),'linen' if i%2 else 'leather',ch=.006,ry=r.uniform(-.1,.1)); 
    m.push(Tr(.25,0,.62),Ry(.4)); m.box((0,.42,0),(.18,.015,.17),'plank',ch=.005); [m.beam((sx*.15,0,sz*.14),(sx*.14,.42,sz*.13),.035,.035,'plank') for sx in(-1,1) for sz in(-1,1)]; m.S.pop(); return m,dict(aod=.35)
@DR('shio','beacon_mark',(1.0,4.6,1.0),'timber_grey','澪標。高い杭に籠の目印、横木に縄の輪。先は海鳥の糞で白い',[C(0,0,.14,4.4)])
def _(m): m.tube([(0,-1,0),(.03,1.5,0),(-.02,3.2,.02),(.02,4.5,0)],[.12,.11,.09,.07],9,'greywood',rough=.09); m.tube([(-.5,3.3,0),(.5,3.36,0)],.035,8,'greywood'); lashing(m,(0,3.33,0),1,.10,.12,4,.010); m.push(Tr(.02,3.75,0)); [m.tube([(math.cos(a)*R,y,math.sin(a)*R) for a in np.arange(12)/12*2*pi],.012,5,'bark',closed=True) for y,R in((0,.12),(.18,.24),(.4,.27),(.6,.17))]; [m.tube([(math.cos(a)*.12,0,math.sin(a)*.12),(math.cos(a)*.26,.25,math.sin(a)*.26),(math.cos(a)*.17,.6,math.sin(a)*.17)],.009,4,'bark') for a in np.arange(8)/8*2*pi]; m.S.pop(); m.lathe([(.075,4.47),(.06,4.56),(0,4.6)],9,'salt'); m.tube([(.42,3.33,.04),(.5,2.9,.06),(.40,2.5,.06),(.33,2.9,.05),(.40,3.34,.04)],.012,6,'thatch'); [barna(m,(math.cos(a)*.115,y,math.sin(a)*.115),(math.cos(a),.1,math.sin(a)),.026,rng(int(a*9+y*7))) for a,y in zip(rng(3).uniform(0,6.28,26),rng(4).uniform(.05,.75,26))]; return m,dict(aod=.5)
@DR('shio','beacon_fallen',(4.2,.7,1.2),'timber_grey','倒れた澪標。籠が潰れ、折れた根元がまだ立つ',[C(-1.9,0,.13,.6),B(.2,.1,1.7,.12,.3)])
def _(m): r=rng(16); m.tube([(-1.9,-.6,0),(-1.88,.55,.01)],[.12,.11],9,'greywood',rough=.09); splint(m,(-1.88,.55,.01),(0,1,0),.10,.24,r,6,'greywood'); m.tube([(-1.5,.14,.03),(.2,.13,.10),(1.6,.09,.22)],[.105,.09,.07],9,'greywood',rough=.09); m.push(Tr(1.25,.18,.2),Rz(-1.45),Sc(1,1,.6)); [m.tube([(math.cos(a)*R,y,math.sin(a)*R) for a in np.arange(10)/10*2*pi],.012,5,'bark',closed=True) for y,R in((0,.12),(.18,.24),(.4,.27),(.6,.17))]; [m.tube([(math.cos(a)*.12,0,math.sin(a)*.12),(math.cos(a)*.26,.25,math.sin(a)*.26),(math.cos(a)*.17,.6,math.sin(a)*.17)],.009,4,'bark') for a in np.arange(7)/7*2*pi]; m.S.pop(); return m,dict(aod=.4)
@DR('shio','firepan',(1.4,1.9,1.4),'iron','三本脚の高い火籠。灰と燃えさしが固まっている',[C(0,0,.4,1.4)],light=[0,1.75,0])
def _(m):
    [m.tube([(math.cos(a)*.55,-.05,math.sin(a)*.55),(math.cos(a)*.30,.75,math.sin(a)*.30),(math.cos(a)*.34,1.42,math.sin(a)*.34)],[.03,.028,.024],7,'iron') for a in(0,2.1,4.2)]; [m.tube([(math.cos(a)*R,y,math.sin(a)*R) for a in np.arange(16)/16*2*pi],.018,5,'iron',closed=True) for y,R in((.55,.36),(1.40,.34),(1.62,.44),(1.80,.50))]; [m.tube([(math.cos(a)*.10,1.32,math.sin(a)*.10),(math.cos(a)*.34,1.42,math.sin(a)*.34),(math.cos(a)*.50,1.82,math.sin(a)*.50)],.013,5,'iron') for a in np.arange(12)/12*2*pi]; m.push(Tr(0,1.38,0)); mound(m,.33,.33,.16,'ash',4,16,3); m.S.pop(); [m.tube([(math.cos(i)*.25,1.50,math.sin(i)*.25),(-math.cos(i)*.10,1.60+.03*i,-math.sin(i)*.10)],.035,7,'tarwood',rough=.12,seed=i) for i in range(5)]; return m,dict(aod=.4)
@DR('shio','hull_side',(9.0,5.2,2.6),'timber_tar','沈み船の船腹。外板が抜けて肋が並び、向こうが透ける。x方向に9m',[B(0,-.4,4.3,.5,3.2)])
def _(m):
    r=rng(17); prof=lambda t: (-1.05*(1-t)**2.2+.05*t, -.6+5.6*t)   # 肋の曲がり（z,y）
    xs=np.linspace(-4.2,4.2,13)
    for i,x in enumerate(xs):
        t1=min(1.,.62+.38*math.sin(i*1.7+1)**2) if 0<i<12 else .55; m.tube([(x+.05*math.sin(i),prof(t)[1],prof(t)[0]) for t in np.linspace(0,t1,7)],np.linspace(.13,.095,7),8,'tarwood',rough=.08,seed=i); splint(m,(x+.05*math.sin(i),prof(t1)[1],prof(t1)[0]),(0,1,.05),.09,.3,r,4,'tarwood') if t1<.95 else None
    for k in range(17):
        t=(k+.5)/17; z,y=prof(t); z1,y1=prof(min(1,t+.055)); a=math.atan2(z1-z,y1-y); x=-4.4
        while x<4.4:
            L_=r.uniform(1.3,2.9); keep=r.random()<.92-.55*max(0,t-.35) and not(-1.6<x+L_/2<.6 and .25<t<.62)
            if keep: m.push(Tr(min(4.5,x+L_/2),y,z+.15),Rx(a)); m.box((0,0,0),(min(L_/2,4.5-x)-.012,.152,.035),'tarwood',ch=.010,j=.012,rz=r.uniform(-.012,.012)*(1+3*(t>.5))); m.S.pop()
            x+=L_
    [m.beam((-4.4,prof(t)[1],prof(t)[0]-.16),(4.3,prof(t)[1]+.05,prof(t)[0]-.16),.12,.20,'tarwood',j=.02) for t in(.42,.78)]; [barna(m,(x,y,prof((y+.6)/5.6)[0]+.19),(0,.0,1),r.uniform(.03,.06),r) for x,y in zip(r.uniform(-4.2,4.2,50),r.uniform(.0,1.1,50))]; return m,dict(aod=1.2)
@DR('shio','mast_fallen',(8.4,1.7,2.6),'timber_tar','倒れた帆柱。帆桁が十字に折れ重なり、縄梯子が垂れる',[B(-1.,0,3.1,.24,.75),B(2.8,0,1.3,.22,1.2,.5)])
def _(m):
    r=rng(18); m.tube([(-4.1,.25,0),(0,.75,.1),(4.0,1.25,.2)],[.24,.21,.15],12,'tarwood',rough=.03); splint(m,(-4.1,.25,0),(-1,-.1,0),.2,.7,r,8,'tarwood')
    for x in(-2.6,-.4,2.): y=.25+(x+4.1)/8.1; m.push(Tr(x,y-.02,.05),Rz(pi/2-.12)); R=np.interp(x,(-4.1,0,4),(.245,.215,.155)); m.lathe([(R,-.06),(R+.012,-.055),(R+.012,.055),(R,.06)],14,'iron'); m.S.pop()
    m.tube([(1.2,1.2,-1.25),(1.35,1.13,.1),(1.5,.10,1.25)],[.07,.10,.07],9,'tarwood',rough=.05); lashing(m,(1.35,1.05,.12),0,.24,.3,4,.018)
    for k in(0,1): m.tube([(2.2+.35*k,1.1,.2),(2.25+.36*k,.6,.55),(2.4+.4*k,.05,.9),(2.7+.4*k,.02,1.3)],.012,5,'thatch')
    [m.tube([(2.2+.05*i,1.1-.23*i,.2+.17*i),(2.55+.06*i,1.1-.23*i,.2+.17*i)],.009,4,'thatch') for i in range(1,5)]
    m.sheet(lambda u,v: A([1.35-1.5*v+.1*math.sin(u*5),max(.03,1.10-1.0*u-.55*v)+.05*math.sin(v*11+u*4),.1+1.1*u+.08*math.sin(v*9)]),10,12,'linen',.012,lambda u,v: v<.75+.25*math.sin(u*13) and not((u-.5)**2+(v-.35)**2<.012)); return m,dict(aod=.8,ang=50)
@DR('shio','capstan',(2.0,1.35,2.0),'timber_tar','巻き上げ機。棒が三本残り、太綱が半周だけ掛かる',[C(0,0,.42,1.2)])
def _(m):
    m.lathe([(0,-.1),(.52,-.1),(.52,.08),(.42,.10),(.30,.16),(.24,.45),(.25,.70),(.36,.80),(.38,.84),(.38,1.08),(.34,1.12),(0,1.14)],20,'tarwood'); [m.beam((math.cos(a)*.24,.16,math.sin(a)*.24),(math.cos(a)*.27,.78,math.sin(a)*.27),.07,.10,'plank',up=(math.cos(a),0,math.sin(a))) for a in np.arange(6)/6*2*pi]; [m.tube([(math.cos(a)*.30,.95,math.sin(a)*.30),(math.cos(a)*l,.96+d,math.sin(a)*l)],[.045,.035],8,'plank') for a,l,d in((.4,1.05,0),(1.7,1.0,.02),(3.9,.62,0))]; splint(m,(math.cos(3.9)*.62,.95,math.sin(3.9)*.62),(math.cos(3.9),0,math.sin(3.9)),.035,.15,rng(2),5); m.lathe([(.385,.86),(.392,.87),(.392,.90),(.385,.91)],20,'iron'); m.lathe([(.385,1.02),(.392,1.03),(.392,1.06),(.385,1.07)],20,'iron')
    m.tube([(math.cos(a)*.305,.42+.035*a/3,math.sin(a)*.305) for a in np.linspace(0,8,22)]+[(.35,.45,1.0),(.42,.05,1.35),(.7,.03,1.5)],.030,7,'thatch',rough=.04); return m,dict(aod=.4)
@DR('shio','rudder',(1.6,3.1,.6),'timber_tar','外れた舵。鉄の蝶番ごと砂に立つ',[B(0,0,.55,.14,2.4)])
def _(m):
    m.push(Tr(0,-.4,0),Rz(.17),Rx(-.08)); [m.ext(A(q),(),-.06,.06,'tarwood',bev=.012) for q in([(-.62,0),(-.21,-.05),(-.20,2.2),(-.50,1.55),(-.66,.8)],[(-.20,-.05),(.19,0),(.19,3.0),(-.19,2.55)],[(.20,0),(.52,.05),(.44,3.35),(.20,3.3)])]; [m.box((-.05,y,0),(.55-.10*i,.045,.075),'iron',ch=.006) for i,y in enumerate((.55,1.5,2.4))]; [m.tube([(.50-.03*i,y-.12,0),(.60-.03*i,y-.12,0),(.60-.03*i,y+.14,0)],.035,8,'iron') for i,y in enumerate((.55,1.5,2.4))]; r=rng(5); [barna(m,(r.uniform(-.5,.45),r.uniform(.3,1.2),.065),(0,0,1),r.uniform(.02,.045),r) for i in range(40)]; m.S.pop(); return m,dict(aod=.5)
@DR('shio','deck_slab',(3.6,.9,2.8),'timber_tar','剥がれた甲板。斜めに乗り上げ、格子の昇降口が口を開ける',[B(0,.5,1.6,.7,.45)])
def _(m):
    r=rng(19); m.push(Tr(0,.42,0),Rx(.24),Rz(.06)); [m.beam((-1.6,-.09,z),(1.6,-.09,z),.14,.13,'tarwood',j=.01) for z in(-1.0,0,1.0)]
    for i in range(16):
        x=-1.6+.213*i; z0,z1=-1.3+r.uniform(-.3,.1),1.3+r.uniform(-.5,.2)
        for a,b in(((z0,-.40),(.40,z1)) if 5<=i<=9 else ((z0,z1),)): m.box((x,0,(a+b)/2),(.100,.022,(b-a)/2),'greywood' if i%5 else 'tarwood',ch=.006,j=.006)
    [m.beam((-.60,.06,z),(.40,.06,z),.07,.12,'tarwood',ch=.008) for z in(-.38,.38)]; [m.beam((x,.06,-.42),(x,.06,.42),.07,.12,'tarwood',ch=.008) for x in(-.60,.40)]; [m.beam((-.6+.19*k,.07,-.38),(-.6+.19*k,.07,.38),.035,.035,'greywood') for k in(1,2,4)]; [m.beam((-.58,.075,z),(.0,.075,z),.035,.035,'greywood') for z in(-.18,.0,.19)]; m.tube([(1.3,.03,-.9),(1.3,.12,-.8),(1.3,.12,-.65),(1.3,.03,-.55)],.018,6,'iron'); m.S.pop(); return m,dict(aod=.5)
@DR('shio','figurehead',(1.2,2.3,1.6),'timber_grey','船首の像。鳥の頭をした漕ぎ手が、砂から空を向く',[C(0,0,.35,1.9)])
def _(m):
    m.push(Tr(0,-.35,-.2),Rx(.30)); q=[((0,0,0),(0,.9,.08),.25,.24,.85),((0,.9,.08),(0,1.45,.14),.22,.235,.8),((-.14,1.55,.13),(.14,1.55,.13),.11,.11),((0,1.66,.18),(0,2.10,.26),.13,.105),((0,2.24,.30),(0,2.34,.34),.13,.13),((0,2.30,.42),(0,2.27,.56),.080,.055),((0,2.27,.56),(0,2.12,.76),.050,.014)]
    for s in(-1,1): q+=[((s*.22,1.52,.12),(s*.36,1.20,.08),.09,.075),((s*.36,1.20,.08),(s*.10,.95,.38),.07,.055),((s*.10,.95,.38),(s*.02,1.02,.42),.055,.05)]
    body(m,q,'greywood',.022,4200,.04,((.006,20.),),[((s*.115,2.35,.40),(s*.150,2.35,.40),.022,.026) for s in(-1,1)])
    for s in(-1,1):
        for k in range(5):
            for i in range(3): m.push(Tr(s*(.10+.055*i+.012*k),1.45-.19*k,-.10-.012*k+.03*i),Ry(s*.35*i),Rx(.14)); m.ext(A([(-.045,.10),(-.05,-.08),(0,-.15),(.05,-.08),(.045,.10)]),(),-.012,.012,'greywood',bev=.005); m.S.pop()
    m.ext(A([(-.10,.45),(.10,.45),(.08,1.6),(-.08,1.6)]),(),-.34,-.16,'greywood',bev=.01); m.S.pop(); r=rng(6); [m.rubble((math.cos(a)*.4,.03,math.sin(a)*.4-.1),r.uniform(.08,.14),14,'rock',seed=int(a*9)) for a in np.linspace(0,5.5,7)]; return m,dict(aod=.5,ang=60)
@DR('shio','door_frame',(1.7,2.7,.6),'stone','壁の無い戸口だけが立つ。敷居は擦り減り、片側に蝶番が残る',[C(-.68,0,.2,2.4),C(.68,0,.2,2.4)])
def _(m):
    r=rng(20)
    for s in(-1,1):
        y=-.3
        while y<2.05: h=r.uniform(.26,.46); h=2.1-y if y+h>1.98 else h; m.box((s*.68+r.uniform(-.015,.015),y+h/2,r.uniform(-.015,.015)),(.17+r.uniform(0,.03),h/2-.005,.20),'stone',ch=.018,j=.010,ry=r.uniform(-.02,.02)); y+=h
    m.box((.02,2.27,0),(.95,.165,.22),'stone',ch=.022,j=.012,rz=.015); m.box((0,.05,.02),(.60,.09,.26),'stone',ch=.03,j=.01); [m.tube([(-.53,y,.10),(-.47,y,.13),(-.47,y+.08,.13)],.016,7,'iron') for y in(.5,1.6)]; [m.rubble((s*r.uniform(.8,1.),.04,r.uniform(-.4,.4)),r.uniform(.08,.18),16,'stone',seed=i) for i,s in enumerate((-1,1,1,-1,1))]; return m,dict(aod=.5)
@DR('shio','throne',(1.3,2.1,1.2),'stone','塩原に据えた石の椅子。座面だけが磨り減り、背に波の彫り',[B(0,-.05,.5,.45,1.9)])
def _(m):
    m.box((0,.10,.05),(.62,.14,.58),'stone',ch=.03,j=.01); m.box((0,.40,.04),(.42,.18,.40),'stone',ch=.025,j=.008); [m.box((s*.45,.58,.02),(.09,.36,.42),'stone',ch=.022,j=.008) for s in(-1,1)];
    m.ext(A([(-.52,.2),(.52,.2),(.50,1.55),(.36,1.85),(.14,1.80),(.0,2.05),(-.16,1.82),(-.38,1.90),(-.50,1.5)]),(),-.46,-.26,'stone',bev=.025)
    for k in range(4): m.tube([(x,.85+.22*k+.05*math.sin(x*14+k*1.3),-.255) for x in np.linspace(-.38,.38,11)],[.012]*11,5,'stone')
    m.push(Tr(.1,-.02,.75)); mound(m,.5,.25,.06,'salt',5,18,3); m.S.pop(); return m,dict(aod=.5)
@DR('shio','couple_stones',(3.8,1.5,1.0),'rock','綱で結ばれた二つの立石。小さい方が引かれて傾く',[C(-1.4,0,.42,1.4),C(1.5,0,.32,1.0)])
def _(m):
    m.push(Tr(-1.4,-.2,0),Rz(.04)); m.scan('boulder_c',(.95,1.75,.85),near='m'); m.S.pop(); m.push(Tr(1.5,-.2,0),Rz(.22),Ry(1.2)); m.scan('boulder_e',(.80,1.30,.70),near='m'); m.S.pop()
    for y in(.95,1.0,1.05): m.tube([(-1.4+math.cos(a)*.43,y+.02*math.sin(a*3),math.sin(a)*.40) for a in np.arange(14)/14*2*pi],.028,6,'thatch',closed=True)
    [m.tube([(1.42+math.cos(a)*.35,y+.09*math.cos(a),math.sin(a)*.34) for a in np.arange(12)/12*2*pi],.026,6,'thatch',closed=True) for y in(.70,.75)]; m.tube(rope((-1.0,1.0,.05),(1.12,.74,.03),.22,11),.034,7,'thatch',rough=.05)
    for i in range(6): t=(i+.5)/6; p=A([-1.0+2.12*t,1.0-.26*t-.22*4*t*(1-t),.04]); m.sheet(lambda u,v: p+A([(u-.5)*.07+.02*math.sin(v*5),-.26*v,.02+.03*math.sin(v*4+i)]),2,4,'linen',.004)
    return m,dict(aod=.5,ang=50)
@DR('shio','sledge',(1.5,.8,3.2),'timber','塩を運ぶ橇。引き縄は切れ、塩袋が一つ括ったまま',[B(0,0,.55,1.4,.5)])
def _(m):
    m.gs=.9; [m.tube([(s*.45,.35,1.65),(s*.45,.16,1.45),(s*.45,.05,1.0),(s*.45,.04,-1.4)],[.04,.045,.05,.05],8,'plank',flat=.8) for s in(-1,1)]; [m.beam((s*.45,.06,z),(s*.45,.28,z),.05,.06,'plank') for s in(-1,1) for z in(-1.2,-.3,.6)]; [m.beam((-.52,.27,z),(.52,.27,z),.07,.05,'plank',ch=.006) for z in(-1.2,-.3,.6)]; [m.box((-.40+.2*i,.31,-.3),(.085,.012,1.15),'plank',ch=.004,j=.004) for i in range(5)]; m.beam((-.45,.34,1.62),(.45,.34,1.62),.05,.05,'plank')
    m.push(Tr(.05,.32,-.55),Ry(.2),Rx(-pi/2+.05),Tr(0,-.35,.15)); sack(m,.50,.34,.72,7); m.S.pop(); m.tube([(-.40,.32,-.75),(-.2,.62,-.6),(.25,.62,-.55),(.45,.32,-.45)],.012,5,'thatch'); m.tube([(-.40,.34,1.65),(-.2,.10,2.0),(.1,.02,2.15),(.3,.02,1.95)],.016,6,'thatch'); return m,dict(aod=.4,ang=55)
@DR('shio','stilts',(1.3,2.6,.5),'timber','浅瀬を渡る竹馬の対。岩に立て掛けてある。-z に支え',[])
def _(m):
    m.push(Rx(-.20))
    for s in(-1,1): m.push(Tr(s*.24,0,0),Rz(s*.07)); m.tube([(0,-.05,0),(.01,1.3,0),(0,2.6,0)],[.028,.026,.022],9,'plank',rough=.03); m.box((0,.95,.09),(.055,.022,.10),'plank',ch=.006); m.beam((0,.76,.02),(0,.93,.16),.04,.03,'plank'); lashing(m,(0,.96,0),1,.036,.09,4,.006); m.lathe([(0,-.07),(.045,-.06),(.045,.02),(.03,.05)],9,'iron'); m.S.pop()
    m.S.pop(); return m,dict(aod=.3)
@DR('shio','raft',(2.6,.45,3.8),'timber_grey','渡し守の筏。太い丸太を縄で編み、棹が一本載る',[],plat=[P(0,0,1.15,1.8,.30)])
def _(m):
    r=rng(21); [m.tube([(-1.1+.31*i,.15,-1.75+r.uniform(-.15,.1)),(-1.1+.31*i+r.uniform(-.02,.02),.155,0),(-1.1+.31*i,.15,1.75+r.uniform(-.1,.15))],[.15,.155,.14],10,'bark' if i%3 else 'greywood',rough=.05,seed=i) for i in range(8)]; [m.tube([(-1.25,.32,z),(1.25,.32,z)],.05,8,'greywood',rough=.05) for z in(-1.3,1.3)]
    for z in(-1.3,1.3): m.tube([(-1.2+2.4*i/32,.24+.13*math.cos(i*pi/2),z+.075*math.sin(i*pi/2)) for i in range(33)],.013,4,'thatch')
    m.tube([(.6,.36,-1.9),(.45,.35,0),(.35,.36,1.95)],[.024,.026,.022],8,'plank'); m.push(Tr(-.6,.30,-.7)); coil(m,.24,.018,3,1,seed=2); m.S.pop(); return m,dict(aod=.4)
@DR('shio','shaft_head',(3.6,3.9,3.0),'timber_tar','塩坑の巻き上げ櫓。滑車から縄が竪穴へ落ちる（穴は別に掘る。幅1.6m）',[C(x,z,.13,3.) for x in(-1.4,1.4) for z in(-1.1,1.1)])
def _(m):
    for s in(-1,1):
        for z in(-1.1,1.1): m.beam((s*1.4,-.4,z),(s*.30,3.6,z*.35),.15,.15,'tarwood',ch=.014,j=.008)
        m.beam((s*1.05,.9,-.85),(s*1.05,.9,.85),.10,.12,'tarwood'); m.beam((s*.75,2.0,-.65),(s*.75,2.0,.65),.10,.10,'tarwood')
    [m.beam((-1.15,.75,z),(1.15,.75,z),.10,.12,'tarwood') for z in(-.95,.95)]; m.beam((0,3.62,-.7),(0,3.62,.7),.20,.18,'tarwood',ch=.014); m.push(Tr(0,3.20,0),Rx(pi/2)); m.lathe([(.05,-.05),(.28,-.05),(.31,-.055),(.27,-.015),(.27,.015),(.31,.055),(.28,.05),(.05,.05)],22,'plank'); m.lathe([(0,-.16),(.045,-.16),(.045,.16),(0,.16)],9,'iron'); m.S.pop(); [m.beam((0,3.2,z),(0,3.6,z),.07,.03,'iron') for z in(-.13,.13)]
    m.tube([(.27,3.20,0),(.275,1.,0),(.27,-.6,0)],.022,7,'thatch'); m.tube([(-.27,3.2,0),(-.9,1.6,.5),(-1.25,.55,1.0)],.022,7,'thatch'); m.push(Tr(-1.45,.45,1.15),Rz(pi/2)); m.lathe([(0,-.45),(.14,-.45),(.14,.45),(0,.45)],14,'plank'); m.tube([(math.cos(a)*.155,-.2+.05*a/6.28,math.sin(a)*.155) for a in np.linspace(0,25,40)],.020,5,'thatch'); m.S.pop(); return m,dict(aod=.6)
@DR('shio','pier_broken',(3.2,6.4,3.4),'masonry','折れ橋の橋脚。迫りの付け根だけが両側に残る',[B(0,0,1.15,1.35,5.6)])
def _(m):
    r=rng(22); m.box((0,.35,0),(1.45,.85,1.65),'masonry',ch=.05,j=.02); m.box((0,1.28,0),(1.36,.10,1.56),'stone',ch=.03)
    m.ext(A([(-1.2,1.3),(1.2,1.3),(1.2,3.9),(1.45,4.4),(1.9,4.95),(1.75,5.5)]+jag(-1.1,1.3,lambda x: 5.7+.35*math.sin(x*3),r,.5,.32)+[(-1.5,5.2),(-1.62,4.7),(-1.38,4.3),(-1.2,3.9)]),(),-1.4,1.4,'masonry',bev=.045,zseg=1); m.box((0,3.85,0),(1.32,.11,1.52),'stone',ch=.03,j=.01)
    for s in(-1,1): m.push(Tr(0,0,s*1.38),Ry(0 if s>0 else pi)); m.ext(A([(-.42,1.3),(.42,1.3),(.42,3.0),(0,3.5),(-.42,3.0)]),(),0,.38,'masonry',bev=.03); m.S.pop()
    for i in range(12): a=r.uniform(0,6.28); m.rubble((math.cos(a)*r.uniform(1.6,2.1),.08,math.sin(a)*r.uniform(1.7,2.2)),r.uniform(.12,.34),24,'stone',seed=i)
    return m,dict(aod=1.2)
@DR('shio','measure_pillar',(1.3,3.4,1.3),'stone','潮見の柱。段ごとに年の刻みがあり、上へ行くほど新しい',[C(0,0,.42,3.2)])
def _(m):
    r=rng(23); m.box((0,.10,0),(.60,.22,.60),'stone',ch=.03,j=.01); y=.32
    for k in range(5): h=(.62,.58,.60,.55,.5)[k]; m.box((r.uniform(-.015,.015),y+h/2,r.uniform(-.015,.015)),(.33-.012*k,h/2-.004,.33-.012*k),'stone',ch=.022,j=.006,ry=r.uniform(-.03,.03)); y+=h
    m.lathe([(.42,y),(.40,y+.08),(.10,y+.30),(0,y+.34)],4,'stone',a0=pi/4,a1=pi/4+2*pi)
    for i in range(24): Y=.45+.105*i; w=.05 if i%5 else .13; m.box((-.12+w/2,Y,.33-.012*int((Y-.32)/.58)+.001),(w,.006,.006),'iron'); 
    [barna(m,(x,yy,.335),(0,0,1),r.uniform(.015,.03),r) for x,yy in zip(r.uniform(-.3,.3,30),r.uniform(.4,1.1,30))]; return m,dict(aod=.5)
@DR('shio','net_wall',(4.2,2.5,.4),'timber_grey','網の小路の壁。二重の網が張られ、影だけが向こうを動く',[C(-2,0,.08,2.4),C(0,0,.08,2.4),C(2,0,.08,2.4),B(0,0,2,.05,2.2)])
def _(m):
    r=rng(24); [pole(m,(x,-.4,0),(x+r.uniform(-.05,.05),2.45,0),.055,.045,seed=int(x)+5) for x in(-2,0,2)]; m.tube(rope((-2,2.36,0),(0,2.38,0),.06,7),.012,5,'thatch'); m.tube(rope((0,2.38,0),(2,2.34,0),.06,7),.012,5,'thatch'); n=26; H=2.15
    for i in range(-10,n):
        for d in(-1,1):
            q=[]
            for k in range(12):
                v=k/11; u=(i+(v*11.*.9 if d>0 else 9.9-v*11*.9))/n
                if 0<=u<=1 and not((u-.68)**2/.006+(v-.62)**2/.03<1): x=-2+4*u; q.append((x,2.33-.06*math.sin(abs(x)*pi/2)-H*v-.03*math.sin(u*17),.05*math.sin(u*9+v*4)+.10*v*math.sin(u*5)))
                elif len(q)>1: m.tube(q,.0035,3,'thatch',cap=False); q=[]
                else: q=[]
            if len(q)>1: m.tube(q,.0035,3,'thatch',cap=False)
    [m.tube([(-1.8+.4*i,.16,.04),(-1.7+.4*i,.15,.05)],[.03,.03],7,'clay') for i in range(10)]; return m,dict(aod=.4)
@DR('shio','coffin_sunk',(2.6,.7,1.2),'timber_tar','沈む葬列の棺。担ぎ棒ごと泥に傾き、片端だけが見える',[B(0,0,.5,.4,.45)])
def _(m): m.push(Tr(0,-.10,0),Ry(pi/2),Rx(-.20),Rz(.10)); m.gs=.8; cofbox(m); m.push(Tr(0,.55,0)); coflid(m); m.S.pop(); [m.tube([(s*.47,.36,-1.7),(s*.47,.36,1.5)],.032,8,'plank') for s in(-1,1)]; [m.tube([(s*.42,.2,z),(s*.49,.34,z),(s*.42,.5,z)],.016,5,'thatch') for s in(-1,1) for z in(-.7,.7)]; m.S.pop(); m.push(Tr(.55,-.05,0)); mound(m,1.0,.8,.22,'peat',3,24,5); m.S.pop(); return m,dict(aod=.4)
@DR('shio','whale_vert',(1.9,.9,1.2),'bone','鯨の背骨の一節。腰掛けになる大きさ。翼のような突起',[C(0,0,.45,.6)])
def _(m): m.push(Tr(0,.36,0),Ry(.3),Rz(.12)); m.push(Rx(pi/2)); m.lathe([(0,-.29),(.30,-.30),(.36,-.27),(.31,-.05),(.31,.05),(.36,.27),(.30,.30),(0,.29)],18,'bone',wob=.03); m.S.pop(); [m.tube([(s*.25,.02,0),(s*.55,.04,0),(s*.85,.0,.03),(s*.98,-.05,.05)],[.15,.11,.13,.05],10,'bone',flat=.42,up=(0,1,0)) for s in(-1,1)]; m.tube([(0,.28,0),(0,.48,-.04),(0,.70,-.12),(0,.80,-.16)],[.15,.10,.11,.04],10,'bone',flat=.45,up=(1,0,0)); m.S.pop(); return m,dict(aod=.4,ang=60)
@DR('shio','whale_jaw_gate',(5.6,6.6,1.4),'bone','二本の顎の骨を立てた門。頂で交わり、縄と鈴で括られる',[C(-2.3,0,.35,4),C(2.3,0,.35,4)])
def _(m):
    for s in(-1,1): m.tube(bez([(s*2.3,-.9,0),(s*2.75,1.5,.05),(s*2.5,3.6,0),(s*1.3,5.4,-s*.08),(-s*.15,6.3,-s*.16)],22),np.r_[np.linspace(.33,.30,8),np.linspace(.29,.14,14)],13,'bone',flat=.72,rough=.02,up=(0,0,1),seed=s+2)
    lashing(m,(0,6.05,0),0,.27,.35,5,.026); [m.tube([(x,5.7+.2*(1-abs(x)),.1),(x+.02,5.0-.2*i%2,.12)],.008,4,'thatch') for i,x in enumerate((-.4,-.1,.2,.5))]; [(m.push(Tr(x,4.86-.2*(i%2),.12)),m.lathe([(.055,0),(.05,.05),(.02,.10),(0,.105)],10,'bronze'),m.S.pop()) for i,x in enumerate((-.38,-.08,.22,.52))]; r=rng(5); [m.rubble((s*2.3+math.cos(a)*.6,.05,math.sin(a)*.6),r.uniform(.14,.26),18,'rock',seed=int(a*9+s)) for s in(-1,1) for a in np.linspace(0,5.4,6)]; return m,dict(aod=1.)
@DR('shio','smokehut',(3.2,3.0,3.0),'timber_tar','燻し小屋。板の隙間が黒く、屋根の煙出しが開く。戸は外れて脇に',[B(0,-1.2,1.35,.1,2.),B(-1.3,0,.1,1.2,2.),B(1.3,0,.1,1.2,2.),B(-.95,1.2,.4,.1,2.),B(.95,1.2,.4,.1,2.)])
def _(m):
    r=rng(25); H=1.95
    def wl(L_,door):
        n=int(L_*2/.21)
        for i in range(n):
            x=-L_+(i+.5)*2*L_/n; b=.0 if not(door and abs(x)<.52) else 1.72
            if r.random()<.05 and not door: continue
            m.box((x,(H+b)/2-.03,r.uniform(-.008,.008)),(L_/n-.008,(H-b)/2+.05,.013),'tarwood',ch=.004,j=.006)
    for a,L_,o,d in((0,1.35,1.2,1),(pi,1.35,1.2,0),(pi/2,1.2,1.35,0),(-pi/2,1.2,1.35,0)): m.push(Ry(a),Tr(0,0,o)); wl(L_,d); m.S.pop()
    [m.beam((sx*1.33,-.2,sz*1.18),(sx*1.33,H,sz*1.18),.13,.13,'tarwood',ch=.01) for sx in(-1,1) for sz in(-1,1)]; [m.beam((sx*.55,0,1.22),(sx*.55,1.78,1.22),.09,.09,'tarwood') for sx in(-1,1)]; [m.beam((-1.4,H,sz*1.2),(1.4,H,sz*1.2),.13,.13,'tarwood') for sz in(-1,1)]
    for sz in(-1,1):
        (m.push(Ry(sz*pi/2),Tr(0,0,1.34)),m.ext(A([(-1.2,1.9),(1.2,1.9),(.22,2.72),(-.22,2.72)]),(),-.01,.012,'tarwood'),m.S.pop())
        for k in range(8):
            t=(k+.5)/9; y=H+.03+.98*t; z=sz*1.42*(1-t); m.push(Tr(0,y+.03,z),Rx(sz*.62)); x=-1.62
            while x<1.55: w=r.uniform(.55,1.1); w=min(w,1.62-x); m.box((x+w/2,0,0),(w/2-.008,.011,.115),'greywood' if r.random()<.4 else 'tarwood',ch=.004,j=.006,rx=r.uniform(-.02,.05)); x+=w
            m.S.pop()
    m.push(Tr(-1.75,.95,1.0),Ry(1.35),Rx(-.14)); [m.box((-.4+.2*i,0,0),(.095,.86,.012),'tarwood',ch=.004,j=.005) for i in range(5)]; [m.box((0,y,.02),(.48,.05,.012),'tarwood',ch=.004) for y in(-.5,.5)]; m.S.pop(); [m.tube([(-1.3,1.6,z),(1.3,1.6,z)],.02,6,'greywood') for z in(-.5,.2)]; return m,dict(aod=.8)
@DR('shio','viaduct_arch',(9.5,8.8,3.2),'masonry','崩れ残った水道橋の一連。上の溝が見え、片側の手すりが落ちた',[B(-4.0,0,.75,1.35,8),B(4.0,0,.75,1.35,8)])
def _(m):
    r=rng(26); o=lan(0,-.6,3.6,3.2,8,1.05); top=[(4.75,7.2),(4.7,7.75)]+jag(-4.7,4.6,lambda x: 7.72-.75*math.exp(-((x+1.2)/.9)**2),r,.7,.24)+[(-4.75,7.2)]; m.ext(A([(-4.75,-.6)]+[tuple(q) for q in[o[0]]]+[tuple(q) for q in o[2:][::-1]]+[tuple(o[1])]+[(4.75,-.6)]+top),(),-1.2,1.2,'masonry',bev=.05)
    for s in(-1,1): portal(m,0,3.6,3.2,.42,1.2,1.30,1.05,.55,-.6) if s>0 else (m.push(Ry(pi)),portal(m,0,3.6,3.2,.42,1.2,1.30,1.05,.55,-.6),m.S.pop()); m.push(Ry(0 if s>0 else pi)); course(m,-4.8,4.8,7.05,1.2,.22,.16,seg=1.2); [m.box((s*x,8.05+r.uniform(-.02,.02),1.02),(.46,.32,.16),'stone',ch=.025,j=.015) for x in(-4.2,-3.25,-2.3,3.1,4.1)[:5 if s>0 else 3]]; [m.ext(rect(q-.55,-.6,q+.55,3.3),(),1.2,1.45,'masonry',bev=.03) for q in(-4.0,4.0)]; m.S.pop()
    for i in range(14): m.rubble((r.normal(.5,1.6),.05,r.normal(0,1.1)),r.uniform(.14,.42),24,'stone',seed=i)
    return m,dict(aod=1.6)
@DR('shio','well_sweet',(2.4,2.2,1.6),'rock','真水の井戸。塩原の真ん中に石を丸く積み、撥ね釣瓶が立つ',[C(0,0,.65,.7),C(-1.0,0,.12,2.)])
def _(m):
    r=rng(27)
    for k in range(4):
        for i in range(10): a=2*pi*(i+.5*(k%2))/10; m.push(Tr(math.cos(a)*.58,-.05+.17*k,math.sin(a)*.58),Ry(-a+pi/2)); m.scan('greyrock' if (i+k)%2 else 'mossrock',(.44,.24,.30),sel=i+k*3,near=1); m.S.pop()
    m.lathe([(0,.18),(.45,.18)][::-1],16,'clay_dark'); m.tube([(-1.05,-.3,0),(-1.0,1.7,0)],[.09,.075],9,'bark',rough=.08); m.tube([(-1.1,1.95,.1),(-1.02,1.62,.0),(-1.1,1.95,-.1)],[.05,.07,.05],7,'bark'); m.tube([(-2.0,1.3,0),(-1.05,1.78,0),(.55,2.55,0)],[.06,.05,.03],8,'bark',rough=.06); m.rubble((-2.0,1.12,0),.17,20,'rock',seed=3); m.tube([(.52,2.52,0),(.50,1.6,.02),(.45,.95,.05)],.010,5,'thatch'); m.push(Tr(.45,.62,.05)); bucketw(m,.10,.13,.22); handle(m,(0,.21,0),.125,.12,.006,'iron'); m.S.pop(); return m,dict(aod=.5)
# ───────── 葦の沈み森 ─────────
def blade(m,p,d,L_,w,droop,mat):
    """葉一枚。両面。付け根 p から水平の向き d へ伸びて垂れる"""
    d=A(d,float); s=A([-d[2],0,d[0]])*w; p=A(p,float); q=p+d*L_*.45+[0,L_*.42,0]; t=p+d*L_*.95+[0,L_*(.42-droop),0]; V=[p-s*.5,p+s*.5,q-s,q+s,t]; F=[(0,1,3),(0,3,2),(2,3,4)]; m.add(V,F+[f[::-1] for f in F],mat)
def reeds(m,pts,H,r,mat='thatch',plume=.4,lean=(0,0),leaf=3,lm=None):
    for x,z in pts:
        h=H*r.uniform(.72,1.08); a=r.uniform(0,6.28); k=r.uniform(.02,.10)*h; dx,dz=math.cos(a)*k+lean[0]*h,math.sin(a)*k+lean[1]*h; P_=[(x,-.15,z),(x+dx*.25,h*.5,z+dz*.25),(x+dx,h,z+dz)]; m.tube(P_,[.011,.009,.004],3,mat,cap=False)
        for i in range(leaf): t=r.uniform(.25,.85); b=r.uniform(0,6.28); blade(m,(x+dx*t*t,h*t,z+dz*t*t),(math.cos(b),0,math.sin(b)),r.uniform(.35,.75),r.uniform(.012,.02),r.uniform(.2,.7),lm or mat)
        if r.random()<plume: m.tube([(x+dx,h-.02,z+dz),(x+dx*1.06+.02,h+.13,z+dz*1.06),(x+dx*1.2+.08,h+.26,z+dz*1.2)],[.006,.028,.003],5,'fish',flat=.6)
@DR('ashi','reed_wall',(2.6,3.4,1.1),'thatch','葦の壁。背丈の倍。x方向に2.4mで続き、向こうは影しか見えない',[])
def _(m): r=rng(1); reeds(m,[(r.uniform(-1.25,1.25),r.normal(0,.22)) for i in range(150)],3.1,r); return m,dict(aod=.8,ang=60)
@DR('ashi','reed_wall_bent',(2.9,2.9,1.5),'thatch','何かが押し分けて通った葦の壁。真ん中が左右に倒れている',[])
def _(m):
    r=rng(2)
    for s in(-1,1): reeds(m,[(s*r.uniform(.45,1.3),r.normal(0,.22)) for i in range(48)],3.0,r,lean=(s*.05,0)); reeds(m,[(s*r.uniform(.25,.7),r.normal(0,.25)) for i in range(16)],2.4,r,lean=(s*.45,.12),plume=.2)
    return m,dict(aod=.8,ang=60)
@DR('ashi','reed_clump',(1.5,2.6,1.4),'thatch','葦の株。水際に',[])
def _(m): r=rng(3); reeds(m,[(math.cos(a)*q,math.sin(a)*q) for a,q in zip(r.uniform(0,6.28,46),r.uniform(0,.45,46))],2.3,r); return m,dict(aod=.6,ang=60)
@DR('ashi','reed_green',(1.4,1.7,1.3),'weed','若い葦と蒲の穂。緑が残る',[])
def _(m):
    r=rng(4); reeds(m,[(math.cos(a)*q,math.sin(a)*q) for a,q in zip(r.uniform(0,6.28,36),r.uniform(0,.42,36))],1.4,r,'weed',0,leaf=3)
    for i in range(7): a=r.uniform(0,6.28); q=r.uniform(0,.35); x,z=math.cos(a)*q,math.sin(a)*q; h=r.uniform(1.2,1.6); m.tube([(x,0,z),(x+.03,h,z)],.007,4,'weed'); m.tube([(x+.03,h,z),(x+.032,h+.02,z),(x+.035,h+.17,z),(x+.036,h+.19,z)],[.008,.021,.021,.006],7,'peat'); m.tube([(x+.036,h+.18,z),(x+.04,h+.27,z)],[.004,.001],3,'thatch')
    return m,dict(aod=.5,ang=60)
@DR('ashi','reed_stubble',(2.4,.35,2.0),'thatch','刈り跡。斜めに切られた株が列に並び、一束だけ忘れられている',[])
def _(m):
    r=rng(5)
    for i in range(7):
        for j in range(6):
            x,z=-1.0+.33*i+r.uniform(-.06,.06),-.85+.33*j+r.uniform(-.06,.06)
            for k in range(5): a=r.uniform(0,6.28); q=r.uniform(0,.06); h=r.uniform(.10,.24); m.tube([(x+math.cos(a)*q,-.05,z+math.sin(a)*q),(x+math.cos(a)*q*1.5,h,z+math.sin(a)*q*1.5)],[.009,.007],4,'thatch')
    straw(m,(0,.02,0),1.1,.9,60,r,.4,.04); return m,dict(aod=.2,ang=55)
def sheaf(m,H,R,r,n=34,mat='thatch'):
    for i in range(n): a=r.uniform(0,6.28); q=math.sqrt(r.random()); c,s=math.cos(a)*q,math.sin(a)*q; m.tube([(c*R*.9,0,s*R*.9),(c*R*.55,H*.45,s*R*.55),(c*R*(1.2+.3*r.random()),H*r.uniform(.88,1.08),s*R*1.3)],[.013,.012,.004],4,mat)
    m.lathe([(R*.85,.03),(R*.60,H*.42),(R*.60,H*.50),(R*1.05,H*.86),(0,H*.88)],11,mat,wob=.09); m.tube([(math.cos(a)*R*.64,H*.45+.01*math.sin(a*2),math.sin(a)*R*.64) for a in np.arange(10)/10*2*pi],.016,5,mat,closed=True)
@DR('ashi','reed_sheaves',(1.9,1.8,1.4),'thatch','刈った葦の束を四つ、互いに寄せて立てたもの',[C(0,0,.6,1.5)])
def _(m):
    r=rng(6)
    for x,z,a,b in((-.36,-.12,-.20,.08),(.30,-.22,.17,.12),(.05,.33,-.03,-.20)): m.push(Tr(x*1.25,0,z*1.3),Rz(a*.9),Rx(-b)); sheaf(m,1.65*r.uniform(.92,1.05),.21,r); m.S.pop()
    m.push(Tr(.75,.14,.35),Ry(.4),Rz(pi/2)); m.push(Tr(0,-.8,0)); sheaf(m,1.5,.17,r,24); m.S.pop(); m.S.pop(); return m,dict(aod=.5,ang=60)
@DR('ashi','reed_doll',(1.3,2.0,.7),'thatch','葦人形。人の背で、顔の所だけ編まずに空けてある',[C(0,0,.25,1.8)])
def _(m):
    r=rng(7); m.tube([(0,-.1,0),(0,.5,0),(0,.95,0),(0,1.30,0),(0,1.48,0)],[.26,.17,.12,.17,.08],12,'thatch',rough=.09,flat=.8); [m.tube([(s*.12,1.36,0),(s*.38,1.12,.05),(s*.52,.86,.14)],[.075,.06,.055],8,'thatch',rough=.09) for s in(-1,1)]; [m.tube([(s*.52,.86,.14),(s*(.55+.03*i),.72,.10+.035*i)],[.012,.004],3,'thatch') for s in(-1,1) for i in range(5)]
    m.tube([(math.cos(a)*.13,1.68+math.sin(a)*.17,.02) for a in np.arange(14)/14*2*pi],.042,7,'thatch',closed=True,rough=.12); m.tube([(math.cos(a)*.115,1.68+math.sin(a)*.15,-.05) for a in np.arange(12)/12*2*pi],.05,6,'thatch',closed=True,rough=.12); m.box((0,1.68,-.09),(.11,.14,.02),'thatch',ch=.015)
    for y,R in((.95,.135),(1.0,.135),(1.45,.10)): m.tube([(math.cos(a)*R,y,math.sin(a)*R*.85) for a in np.arange(10)/10*2*pi],.013,5,'dyed',closed=True)
    straw(m,(0,.02,0),.45,.4,30,r,.3,.03); m.sheet(lambda u,v: A([.02+.14*u+.03*math.sin(v*7),.97-.5*v,.13+.03*math.sin(u*7+v*5)]),3,6,'dyed',.006); return m,dict(aod=.4,ang=60)
@DR('ashi','reed_doll_fallen',(1.9,.5,.9),'thatch','倒れて解けた葦人形。中から人の手鏡と櫛',[])
def _(m):
    r=rng(8); m.push(Tr(-.75,.17,0),Ry(.12),Rz(-pi/2+.05)); m.tube([(0,0,0),(0,.4,0),(0,.8,0),(0,1.1,0)],[.27,.19,.13,.16],12,'thatch',rough=.1,flat=.75); m.tube([(math.cos(a)*.13,1.48+math.sin(a)*.17,.02) for a in np.arange(12)/12*2*pi],.045,7,'thatch',closed=True,rough=.12); m.S.pop(); straw(m,(-.5,.02,.1),.65,.45,70,r,.4,.06); m.push(Tr(.05,.03,.38),Rx(.2)); m.lathe([(0,-.006),(.06,-.006),(.065,0),(.06,.006),(0,.006)],16,'bronze'); m.box((0,0,.10),(.010,.006,.045),'bronze'); m.S.pop(); m.box((.28,.012,.42),(.05,.004,.022),'plank',ry=.5); return m,dict(aod=.3,ang=60)
@DR('ashi','lily_pads',(2.8,.18,2.6),'weed','蓮の葉の群れ。縁が反り、二枚は虫が食い、蕾が一つ',[])
def _(m):
    r=rng(9)
    for i in range(16):
        x,z=r.uniform(-1.15,1.15),r.uniform(-1.05,1.05); R=r.uniform(.17,.36); n=15; a0=r.uniform(0,6.28); V=[(x,.02,z)]; 
        for q,y in((.6,.022),(1.,.035)): V+=[(x+math.cos(a0+.16+t*5.96)*R*q*(1+.04*math.sin(t*19)*(q==1)),y+(.035*max(0,math.sin(t*9+i)) if q==1 else 0),z+math.sin(a0+.16+t*5.96)*R*q) for t in np.linspace(0,1,n)]
        F=[(0,2+j,1+j) for j in range(n-1)]+[f for j in range(n-1) for f in((1+j,2+j,1+n+j+1),(1+j,1+n+j+1,1+n+j))]; V=A(V); m.add(V,F,'weed'); W=V.copy(); W[:,1]-=.006; m.add(W,[f[::-1] for f in F],'weed')
    for x,z,h in((.2,.1,.30),(-.5,.4,.22)): m.tube([(x,-.1,z),(x+.03,h,z)],.009,5,'weed'); m.push(Tr(x+.03,h,z)); [m.push(Ry(k*1.05+j*.5),Rx(.35+.35*j)) and (m.add([(0,0,0),(-.028,.05,.012),(.028,.05,.012),(0,.125,0),(0,.05,.028)],[(0,2,4),(0,4,1),(1,4,3),(4,2,3),(0,1,3),(0,3,2)],'linen'),m.S.pop()) for j in(0,1) for k in range(6)]; m.S.pop()
    return m,dict(aod=.15,ang=60)
@DR('ashi','float_bog',(3.6,.5,3.2),'weed','苔の浮き床。踏むと沈む厚い苔に草の株と小さな木',[],plat=[P(0,0,1.4,1.2,.22)])
def _(m):
    r=rng(10); n=26; V=[(0,.26,0)]; w=[1+.10*math.sin(3*t)+.07*math.sin(5*t+1) for t in np.arange(n)/n*2*pi]
    for q,y in((.3,.27),(.6,.25),(.85,.19),(1.,.04),(.96,-.18)): V+=[(math.cos(2*pi*j/n)*1.75*q*w[j],y+r.uniform(-.03,.03)*(q<1),math.sin(2*pi*j/n)*1.5*q*w[j]) for j in range(n)]
    F=[(0,1+(j+1)%n,1+j) for j in range(n)]+[f for a in range(4) for j in range(n) for p,q in [(1+a*n+j,1+a*n+(j+1)%n)] for f in((p,q,q+n),(p,q+n,p+n))]; m.add(V,F,'weed')
    for c in((-.8,.4),(.7,-.5),(.2,.7),(-.4,-.7)): reeds(m,[(c[0]+r.normal(0,.10),c[1]+r.normal(0,.10)) for i in range(9)],.75,r,'thatch',.1,leaf=1)
    for i in range(40): a=2*pi*i/40; q=1.62*w[int(i/40*n)%n]; x,z=math.cos(a)*q,math.sin(a)*q*.86; m.tube([(x,.08,z),(x*1.03,-.08,z*1.03),(x*1.0,-.3,z)],[.012,.02,.004],4,'weed',flat=.35)
    m.tube(bez([(-.1,.2,.1),(-.05,.6,.1),(.08,.9,.05),(.05,1.2,.0)],7),np.linspace(.045,.012,7),7,'bark',rough=.1); [m.tube([(.0+.03*i,.62+.12*i,.08),(math.cos(i*2.2)*.28,.85+.13*i,.08+math.sin(i*2.2)*.25)],[.014,.004],4,'bark') for i in range(5)]; return m,dict(aod=.4,ang=65)
@DR('ashi','waterwheel',(1.5,4.4,4.4),'timber_tar','止まった水車。羽根板が三枚抜け、苔と葦が絡む。軸は x方向（高さ2.1m）',[B(0,0,.45,2.0,4.1)])
def _(m):
    m.push(Tr(0,2.1,0),Ry(pi/2)); R=1.95; n=16
    for z in(-.36,.36):
        for i in range(n): a,b=2*pi*i/n,2*pi*(i+1)/n; m.add([(math.cos(t)*q,math.sin(t)*q,z+e) for t in(a+.006,b-.006) for q in(R-.24,R) for e in(-.04,.04)],[t[::-1] for t in((0,1,3),(0,3,2),(4,6,7),(4,7,5),(0,4,5),(0,5,1),(2,3,7),(2,7,6),(0,2,6),(0,6,4),(1,5,7),(1,7,3))],'tarwood')
        for i in range(8): a=2*pi*i/8+.1; m.beam((math.cos(a)*.12,math.sin(a)*.12,z),(math.cos(a)*(R-.2),math.sin(a)*(R-.2),z),.10,.07,'tarwood',up=(0,0,1),ch=.008)
    for i in range(n*2):
        if i in(5,6,19): continue
        a=2*pi*i/(n*2); c,s=math.cos(a),math.sin(a); m.push(Rz(a),Tr(R-.10,0,0),Rz(.35)); m.box((0,0,0),(.21,.014,.355 if i!=11 else .20),'tarwood',ch=.005,j=.008); m.S.pop()
    m.push(Rx(pi/2)); m.lathe([(0,-.95),(.12,-.95),(.12,-.45),(.20,-.42),(.20,.42),(.12,.45),(.12,.95),(0,.95)],14,'tarwood'); [m.lathe([(.122,y-.03),(.130,y-.03),(.130,y+.03),(.122,y+.03)],14,'iron') for y in(-.85,.85,-.5,.5)]; m.S.pop()
    r=rng(11); [m.tube([(math.cos(a)*R,math.sin(a)*R,z),(math.cos(a)*(R+.04),math.sin(a)*R-.25,z+.03),(math.cos(a)*(R-.02),math.sin(a)*R-r.uniform(.4,.8),z)],[.01,.02,.004],4,'weed',flat=.35) for a,z in zip(r.uniform(0,6.28,34),r.uniform(-.4,.4,34))]; m.S.pop()
    for s in(-1,1): m.push(Tr(s*.82,0,0)); [m.beam((0,-.4,z),(0,2.05,z*.18),.16,.18,'tarwood',ch=.014) for z in(-.75,.75)]; m.beam((0,.75,-.55),(0,.75,.55),.12,.14,'tarwood'); m.box((0,1.93,0),(.10,.09,.30),'tarwood',ch=.012); m.S.pop()
    return m,dict(aod=1.)
@DR('ashi','mill_gears',(2.2,2.4,1.6),'timber','粉挽き場の歯車。縦の輪と横の輪が噛んだまま傾く',[C(0,0,.6,2.)])
def _(m):
    def gear(R,n,t):
        m.lathe([(R-.17,-t),(R,-t),(R,t),(R-.17,t),(R-.17,-t)],24,'plank'); [m.beam((math.cos(a)*.07,0,math.sin(a)*.07),(math.cos(a)*(R-.14),0,math.sin(a)*(R-.14)),.09,.07,'plank') for a in np.arange(6)/6*2*pi]; m.lathe([(0,-t*1.6),(.13,-t*1.6),(.13,t*1.6),(0,t*1.6)],12,'plank')
    m.push(Tr(.1,1.15,0),Rz(.05)); gear(.62,18,.05); [m.box((math.cos(a)*.55,.12,math.sin(a)*.55),(.03,.075,.03),'greywood',ch=.006) for a in np.arange(18)/18*2*pi if int(a*9)%7!=3]; m.tube([(0,-1.6,0),(0,0,0),(0,1.25,0)],.075,10,'plank',rough=.03); m.S.pop()
    m.push(Tr(-.62,1.62,0),Rz(pi/2+.06)); gear(.48,14,.05); [m.box((math.cos(a)*.52,0,math.sin(a)*.52),(.055,.035,.03),'greywood',ch=.006) for a in np.arange(14)/14*2*pi if int(a*9)%8!=5]; m.tube([(0,-.45,0),(0,.75,0)],.065,10,'plank',rough=.03); m.S.pop(); [m.beam((-1.2,-.2,z),(-1.2,1.75,z*.5),.13,.13,'tarwood',ch=.012) for z in(-.35,.35)]; m.beam((-1.2,1.6,-.3),(-1.2,1.6,.3),.14,.12,'tarwood'); m.box((.1,.03,0),(.35,.08,.35),'stone',ch=.03); return m,dict(aod=.6)
@DR('ashi','millstones',(2.0,.75,1.5),'stone','石臼。下臼に上臼が半分ずれて載り、もう一枚が立て掛けてある',[C(-.25,0,.6,.55)])
def _(m):
    m.push(Tr(-.25,0,0)); m.lathe([(0,0),(.60,0),(.62,.04),(.62,.22),(.60,.25),(0,.25)],26,'stone',wob=.008); [m.push(Ry(a),Tr(0,.252,.35)) and (m.box((0,0,0),(.007,.004,.23),'blackcut'),m.S.pop()) for a in np.arange(12)/12*2*pi]; m.S.pop()
    m.push(Tr(-.02,.36,.10),Rz(-.05),Rx(.03)); m.lathe([(.07,-.10),(.57,-.10),(.59,-.07),(.58,.08),(.52,.11),(.12,.13),(.07,.10),(.07,-.10)],26,'stone',wob=.008); m.tube([(.45,.08,0),(.46,.34,0)],[.025,.02],8,'plank'); m.S.pop(); m.push(Tr(.85,.50,-.15),Rz(1.25)); m.lathe([(.07,-.09),(.53,-.09),(.55,-.06),(.55,.06),(.53,.09),(.07,.09),(.07,-.09)],26,'stone',wob=.01); m.S.pop(); m.push(Tr(-.3,-.01,.75)); mound(m,.35,.2,.03,'linen',4,16,3); m.S.pop(); return m,dict(aod=.4,ang=48)
@DR('ashi','bell_swamp',(2.0,2.1,1.9),'bronze','泥に傾いて沈む大鐘。肩に苔、縁に欠け。中は暗い',[C(0,0,.8,1.6)])
def _(m):
    m.push(Tr(0,-.25,0),Rz(.42),Rx(.16)); n=34; prof=[(.92,0),(.96,.04),(.93,.12),(.82,.30),(.72,.62),(.68,1.0),(.64,1.32),(.50,1.56),(.26,1.66),(0,1.68)]
    m.lathe(prof,n,'bronze',wob=.004); m.lathe([(0,1.60),(.44,1.48),(.57,1.28),(.62,.95),(.66,.60),(.77,.28),(.88,.05),(.92,0)],n,'bronze'); [m.lathe([(R,y-.02),(R+.022,y-.012),(R+.022,y+.012),(R,y+.02)],n,'bronze') for R,y in((.712,.72),(.690,.92),(.655,1.25))]
    [m.tube([(s*.13,1.64,0),(s*.14,1.80,0),(0,1.90,0)],[.05,.05,.055],9,'bronze') for s in(-1,1)]; m.S.pop(); r=rng(14); [m.tube([(-.55+.09*i,1.45-.05*i,.35),(-.6+.1*i,1.2-.05*i,.62),(-.6+.1*i,.9-.05*i-r.uniform(0,.3),.72)],[.012,.022,.004],4,'weed',flat=.35) for i in range(9)]; m.push(Tr(.1,-.04,.0)); mound(m,1.25,1.15,.20,'peat',6,26,4); m.S.pop(); return m,dict(aod=.7,ang=50)
@DR('ashi','bell_split',(2.1,1.4,1.4),'bronze','真っ二つに割れて横たわる鐘。内側の鋳肌が見える',[B(0,0,.9,.55,.9)])
def _(m):
    prof=[(.80,0),(.84,.04),(.80,.12),(.70,.30),(.62,.62),(.58,1.0),(.54,1.25),(.42,1.45),(.20,1.55)]; m.push(Tr(-.75,.16,0),Rz(-pi/2+.06),Ry(pi/2)); m.lathe(prof,17,'bronze',a0=-1.45,a1=1.62); inn=[(max(.02,a-.07),min(b,1.48)) for a,b in prof][::-1]; m.lathe(inn,17,'bronze',a0=-1.45,a1=1.62)
    for a in(-1.45,1.62): 
        c,s=math.cos(a),math.sin(a); V=[(s*p[0],p[1],c*p[0]) for p in prof]+[(s*p[0],p[1],c*p[0]) for p in inn[::-1]]; k=len(prof); F=[f for i in range(k-1) for f in((i,i+1,k+i+1),(i,k+i+1,k+i))]; m.add(V,F if a>0 else [f[::-1] for f in F],'bronze')
    m.S.pop(); r=rng(15); m.push(Tr(.95,.03,.55),Ry(.7),Rx(-.1)); sherd(m,.8,.55,.5,'bronze',.06,2); m.S.pop(); m.push(Tr(-.9,.03,.75),Ry(2.1)); sherd(m,.8,.35,.3,'bronze',.06,5); m.S.pop(); return m,dict(aod=.6,ang=48)
@DR('ashi','bell_tree',(1.6,2.8,1.4),'bark','二股の幹に吊った小鐘。縄が食い込み、幹が縄を呑んでいる',[C(0,0,.3,2.2)])
def _(m):
    m.tube(bez([(0,-.3,0),(.05,.5,.02),(-.05,.9,.0),(0,1.2,0)],7),[.27,.23,.20,.19,.18,.18,.19],12,'bark',rough=.09); [m.tube(bez([(0,1.1,0),(s*.25,1.5,.05),(s*.55,2.1,.0),(s*.62,2.8,-.1)],8),np.linspace(.15,.06,8),10,'bark',rough=.09,seed=s+3) for s in(-1,1)]; [m.tube([(math.sin(a)*.25,-.05,math.cos(a)*.25),(math.sin(a)*.5,-.02,math.cos(a)*.5),(math.sin(a+.2)*.85,-.12,math.cos(a+.2)*.85)],[.10,.07,.02],7,'bark',rough=.1) for a in(.3,1.6,2.9,4.2,5.4)]
    m.tube([(-.47,1.95,0),(0,1.90,0),(.47,1.97,0)],.022,7,'thatch'); [m.tube([(s*.47+math.cos(a)*.10,1.95,math.sin(a)*.10) for a in np.arange(9)/9*2*pi],.024,6,'thatch',closed=True) for s in(-1,1)]; m.push(Tr(0,1.56,0),Rz(.06)); m.lathe([(.15,0),(.155,.012),(.135,.05),(.11,.13),(.095,.22),(.05,.28),(0,.29)],20,'bronze'); m.lathe([(0,.26),(.07,.2),(.10,.08),(.15,0)],20,'bronze'); m.tube([(0,.28,0),(0,.35,0)],.012,6,'iron'); m.tube([(0,.2,0),(0,-.03,0)],[.008,.02],7,'iron'); m.S.pop(); return m,dict(aod=.5,ang=60)
@DR('ashi','voice_jars',(1.9,1.35,1.3),'clay','声の壺。人が抱える大きさが四つ、口を布と縄で封じ、一つだけ開いている',[C(-.45,0,.38,1.),C(.40,.10,.38,1.)])
def _(m):
    P_=[(0,0),(.17,0),(.21,.03),(.34,.28),(.37,.52),(.33,.76),(.20,.92),(.165,.97),(.20,1.03),(.205,1.05)]
    for x,z,s,k in((-.48,.0,1.,0),(.38,.12,1.08,1),(-.02,-.42,.85,0),(.05,.50,.62,2)):
        m.push(Tr(x,0,z),Sc(s),Ry(x*5)); pot(m,P_,20,'clay' if k<2 else 'clay_dark')
        if k!=1: m.lathe([(.215,.97),(.212,1.03),(.19,1.075),(.10,1.085),(0,1.08)],16,'linen',wob=.03); m.tube([(math.cos(a)*.205,.975,math.sin(a)*.205) for a in np.arange(12)/12*2*pi],.012,5,'thatch',closed=True); m.tube([(.2,.975,.03),(.26,.85,.06),(.31,.70,.05)],[.009,.009,.012],5,'thatch')
        m.tube([(math.sin(a)*.372,.52+.02*math.sin(a*6),math.cos(a)*.372) for a in np.linspace(-.9,.9,13)],.010,4,'clay_dark'); m.S.pop()
    return m,dict(aod=.5,ang=52)
@DR('ashi','voice_jar_broken',(1.5,.8,1.3),'clay','割れた声の壺。中は葦の綿毛だけ',[C(0,0,.36,.5)])
def _(m):
    P_=[(0,0),(.18,0),(.22,.03),(.36,.30),(.40,.55),(.35,.82),(.21,.98)]; r=rng(17); m.push(Rz(.10)); pot(m,P_,22,'clay',.016,cut=lambda a: .55+.16*math.sin(a+1)+.07*math.sin(a*3)); m.S.pop(); m.push(Tr(0,.24,0)); mound(m,.26,.26,.20,'fish',5,18,4); m.S.pop()
    for i in range(10): a=r.normal(.2,.7); d=.46+.05*i; m.push(Tr(math.cos(a)*d,0,math.sin(a)*d),Ry(r.uniform(0,6.28)),Rx(r.uniform(-.2,.2))); sherd(m,.36,r.uniform(.10,.3),r.uniform(.10,.26),'clay',.016,i); m.S.pop()
    straw(m,(.5,.02,.15),.4,.3,30,r,.16,.05,'fish'); return m,dict(aod=.4,ang=50)
@DR('ashi','straw_rope_big',(5.2,3.4,.9),'thatch','締め綱。人の胴ほどの縄を二本の柱に渡し、紙垂の代わりに貝と布。下を潜る（高さ2m）',[C(-2.3,0,.18,3.2),C(2.3,0,.18,3.2)])
def _(m):
    r=rng(18); [m.tube([(s*2.3,-.5,0),(s*2.28,3.3,0)],[.17,.14],12,'bark',rough=.05,seed=s+3) for s in(-1,1)]; t=np.linspace(-1,1,40); ctr=lambda u: A([2.35*u,2.95-.45*(1-u*u),0]); R=lambda u: .05+.12*(1-abs(u)**1.6)
    for k in range(3): m.tube([ctr(u)+A([0,math.cos(u*13+k*2.094)*R(u)*.62,math.sin(u*13+k*2.094)*R(u)*.62]) for u in t],[R(u)*.72 for u in t],8,'thatch',rough=.05,seed=k)
    for i,u in enumerate((-.6,-.2,.2,.6)): p=ctr(u); [m.tube([p+A([.03*j,-.1,.02]),p+A([.05*j+r.uniform(-.03,.03),-.4-.05*r.random(),.03])],[.02,.008],5,'thatch') for j in range(-2,3)]
    for i,u in enumerate((-.4,0,.4)): p=ctr(u); m.sheet(lambda a,b: p+A([(a-.5)*.14+.05*(int(b*4)%2),-.12-.50*b,.10+.02*math.sin(b*8)]),2,8,'linen',.004); m.tube([p+A([.12,-.1,.08]),p+A([.12,-.45,.10])],.004,3,'thatch'); [(m.push(Tr(*(p+A([.12,-.18-.09*j,.10]))),Rx(pi/2),Sc(.035)),cockle(m,1.,n=5),m.S.pop()) for j in range(3)]
    for s in(-1,1): lashing(m,(s*2.29,2.95,0),1,.165,.22,4,.030)
    return m,dict(aod=.6,ang=60)
@DR('ashi','rope_reel',(1.9,1.8,1.4),'timber','綱場の大きな糸巻き。太綱が半分巻かれ、端が地面を這う',[B(0,0,.75,.6,1.6)])
def _(m):
    m.push(Tr(0,.80,0),Rz(pi/2)); [m.lathe([(0,y-.035),(.70,y-.035),(.72,y-.02),(.72,y+.02),(.70,y+.035),(0,y+.035)],22,'plank') for y in(-.50,.50)]; m.lathe([(.22,-.47),(.22,.47)],14,'plank'); m.tube([(0,-.85,0),(0,.85,0)],.05,9,'plank')
    P_=[]; [P_.append((math.cos(a)*(.27+.0*a),-.42+a/6.283*.082,math.sin(a)*.27)) for a in np.linspace(0,6.283*10,130)]; m.tube(P_,.040,6,'thatch',rough=.05); P2=[(math.cos(a)*.345,.38-a/6.283*.082,math.sin(a)*.345) for a in np.linspace(0,6.283*6,80)]; m.tube(P2,.040,6,'thatch',rough=.05); m.S.pop()
    [(m.beam((s*.78,-.02,-.55),(s*.78,.78,-.02),.09,.10,'plank'),m.beam((s*.78,-.02,.55),(s*.78,.78,.02),.09,.10,'plank'),m.beam((s*.78,.03,-.6),(s*.78,.03,.6),.10,.08,'plank')) for s in(-1,1)]; m.tube([(.0,.95,.33),(.05,.5,.62),(.1,.05,.85),(.4,.04,1.05),(.75,.04,.9)],.040,7,'thatch',rough=.05); return m,dict(aod=.5)
@DR('ashi','tile_roof_sunk',(8.4,3.4,6.6),'clay_dark','沈んだ寺の瓦屋根。棟と鬼の飾りが残り、軒の一角が抜ける。上を歩ける',[B(0,0,3.9,.4,2.6)],plat=[P(0,1.55,3.6,1.6,2.55,1.1),P(0,-1.55,3.6,1.6,2.55,1.1,3.1416)])
def _(m):
    r=rng(20)
    for s in(-1,1):
        m.push(Ry(0 if s>0 else pi)); f=lambda q: (2.75-1.9*(q/3.1)+.42*(q/3.1)**2,q)   # 高さ, z
        for i in range(22):
            x=-4.0+.38*i; seg=8
            e=8-(3 if s>0 and i>17 else 1 if (i*7+s)%9==0 else 0)
            for k in range(e):
                y0,z0=f(3.1*k/seg); y1,z1=f(3.1*(k+1.12)/seg); o=r.uniform(-.012,.012); m.tube([(x+o,y0+.045,z0),(x+o,y1+.075,z1)],[.083,.095],7,'clay_dark',flat=1.0,cap=k==e-1)
        V=[];
        for q in np.linspace(0,3.15,9): y,z=f(q); V+=[(-4.1,y,z),(4.1 if not(s>0 and q>2.) else 2.95,y,z)]
        F=[g for k in range(8) for g in((2*k,2*k+2,2*k+3),(2*k,2*k+3,2*k+1))]; m.add(V,F,'clay_dark'); m.add(A(V)-[0,.05,0],[g[::-1] for g in F],'tarwood',g=0)
        for x in np.arange(-3.9,4.,.65): y0,z0=f(.0); y1,z1=f(3.15); m.tube([(x,f(q)[0]-.12,f(q)[1]) for q in(0,1.,2.1,3.2)],.05,6,'tarwood')
        m.S.pop()
    for k in range(3): m.box((0,2.80+.085*k,0),(4.15,.040,.17-.03*k),'clay_dark',ch=.015,j=.01)
    m.tube([(-4.2,3.08,0),(0,3.05,0),(4.2,3.10,0)],.09,9,'clay_dark'); [(m.push(Tr(s*4.22,2.95,0),Ry(s*pi/2)),m.ext(A([(-.28,-.25),(.28,-.25),(.34,.10),(.20,.18),(.26,.42),(.08,.30),(0,.48),(-.08,.30),(-.26,.42),(-.20,.18),(-.34,.10)]),(),-.06,.06,'clay_dark',bev=.02),m.S.pop()) for s in(-1,1)]
    for s in(-1,1): m.push(Tr(s*3.85,0,0),Ry(s*pi/2)); m.ext(A([(-2.7,-.5),(2.7,-.5),(2.7,1.15),(1.4,1.85),(0,2.72),(-1.4,1.85),(-2.7,1.15)]),(),-.04,.04,'tarwood'); m.S.pop()
    for i in range(16): m.push(Tr(r.uniform(1.8,4.),.05,r.uniform(2.6,3.4)),Ry(r.uniform(0,3)),Rx(r.uniform(-.3,.3))); m.tube([(0,0,-.2),(0,0,.2)],[.085,.09],7,'clay_dark'); m.S.pop()
    return m,dict(aod=1.2,ang=50)
@DR('ashi','longhouse',(6.4,4.2,4.2),'thatch','葦葺きの長屋。軒が低く、片側の屋根が落ちて梁が見える。戸口に編みかけの幕',[B(-2.9,0,.12,1.6,2.),B(2.9,0,.12,1.6,2.),B(0,-1.6,2.9,.12,1.6),B(-1.9,1.6,1.0,.12,1.6),B(1.9,1.6,1.0,.12,1.6)])
def _(m):
    r=rng(21); H=1.75; [m.tube([(x,-.4,z),(x,H,z)],.085,9,'bark',rough=.06,seed=int(x*3+z)) for x in(-2.9,-.95,.95,2.9) for z in(-1.6,1.6)]; [m.tube([(x,-.4,0),(x,3.75,0)],.095,9,'bark',rough=.06,seed=int(x)+9) for x in(-2.9,2.9)]; [m.tube([(-3.2,H,z),(3.2,H,z)],.075,8,'bark',rough=.05) for z in(-1.6,1.6)]; m.tube([(-3.3,3.75,0),(3.3,3.75,0)],.085,9,'bark',rough=.05)
    for x in np.linspace(-3.1,3.1,9): [m.tube([(x,3.78,0),(x,1.45,s*2.05)],.045,7,'bark',rough=.06) for s in(-1,1)]
    def panel(x0,x1,z): 
        for i in range(int((x1-x0)/.075)): x=x0+.075*i+r.uniform(-.01,.01); m.tube([(x,-.05,z+r.uniform(-.02,.02)),(x+r.uniform(-.02,.02),H+r.uniform(-.12,.03),z+r.uniform(-.02,.02))],.030,5,'thatch',rough=.1,seed=i)
        [m.tube([(x0,y,z+s*.045),(x1,y,z+s*.045)],.018,5,'bark') for y in(.5,1.2) for s in(-1,1)]
    panel(-2.85,2.85,-1.6); panel(-2.85,-.9,1.6); panel(.95,2.85,1.6)
    for s in(-1,1): m.push(Ry(pi/2),Tr(0,0,s*2.9)); panel(-1.55,1.55,0); m.S.pop()
    def roof(s,x0,x1,fn):
        for k in range(7):   # 葺いた段。軒が厚い
            t0,t1=k/7,(k+1.25)/7; n=max(3,int((x1-x0)/.42)); 
            for i in range(n):
                a,b=x0+(x1-x0)*i/n,x0+(x1-x0)*(i+1)/n
                if not fn((a+b)/2,k/7): continue
                y=lambda t: 3.92-2.62*t; z=lambda t: s*(.02+2.38*t); th=.20; j=r.uniform(-.05,.05); jj=r.uniform(-.03,.03); q=[(a-.01,y(t0)+.02,z(t0)),(b+.01,y(t0)+.02,z(t0)),(b+.01,y(t1)+th+jj,z(t1)+s*(.05+j)),(a-.01,y(t1)+th+jj,z(t1)+s*(.05+j)),(a-.01,y(t0)-.08,z(t0)),(b+.01,y(t0)-.08,z(t0)),(b+.01,y(t1)-.06+jj,z(t1)+s*j),(a-.01,y(t1)-.06+jj,z(t1)+s*j)]; F=[(0,3,2),(0,2,1),(4,5,6),(4,6,7),(3,7,6),(3,6,2),(0,4,7),(0,7,3),(1,2,6),(1,6,5)]; m.add(q,F if s>0 else [f[::-1] for f in F],'thatch')
    roof(-1,-3.45,3.45,lambda x,t: True); roof(1,-3.45,3.45,lambda x,t: not(x>.6+1.3*t and x<3.0-1.0*t*0 and t<.75)); m.tube([(-3.5,3.98,0),(0,3.96,0),(3.5,4.0,0)],.17,8,'thatch',rough=.08); [m.push(Tr(x,3.95,0)) and ([m.tube([(0,.25,s*.12),(0,-.05,-s*.35)],.03,6,'bark') for s in(-1,1)],m.S.pop()) for x in np.linspace(-3.,3.,7)]
    m.sheet(lambda u,v: A([-.85+1.7*u,1.70-1.15*v,1.62+.03*math.sin(u*17+v*3)]),12,8,'burlap',.012,lambda u,v: v<.9+.1*math.sin(u*23) and not(.45<u<.55)); return m,dict(aod=.9,ang=58)
@DR('ashi','stilt_hut',(3.4,4.2,3.2),'timber_grey','杭の上の番小屋。床は高さ1.7m。梯子の下二段が無い',[C(x,z,.12,1.7) for x in(-1.2,1.2) for z in(-1.1,1.1)]+[B(0,-1.05,1.25,.08,3.3,1.7),B(-1.2,0,.08,1.1,3.3,1.7)],plat=[P(0,.15,1.45,1.35,1.72)])
def _(m):
    r=rng(22); [m.tube([(x*1.1,-.5,z*1.1),(x,1.6,z),(x,3.4 if z<0 else 3.0,z)],[.10,.09,.07],9,'greywood',rough=.08,seed=int(x*3+z*5)+9) for x in(-1.2,1.2) for z in(-1.1,1.1)]; [m.tube([(-1.5,1.58,z),(1.5,1.58,z)],.07,8,'greywood',rough=.05) for z in(-1.1,1.1)]; deck_=[m.box((-1.42+.205*i,1.69,.15+r.uniform(-.06,.06)),(.094,.022,1.35),'greywood',ch=.006,j=.006) for i in range(15)]
    for i in range(12): m.box((-1.1+.2*i,2.45,-1.06),(.092,.75+r.uniform(-.05,.05),.012),'greywood',ch=.004,j=.008); 
    for i in range(9): m.box((-1.22,2.35,-.95+.2*i),(.012,.62+r.uniform(-.08,.05),.092),'greywood',ch=.004,j=.008) if i<7 else None
    for k in range(6): t=k/6; m.push(Tr(0,3.52-.10*k,-1.55+.56*k),Rx(.18)); [m.box((-1.5+.32*i+r.uniform(-.02,.02),0,0),(.17,.045,.36),'thatch',ch=.02,j=.02) for i in range(10) if not(k==4 and i in(6,7))]; m.S.pop()
    [m.tube([(s*.24+.9,.55 if s<0 else .0,1.85),(s*.22+.9,1.9,1.45)],.032,8,'greywood',rough=.05) for s in(-1,1)]; [m.tube([(.64,.85+.3*i,1.77-.065*i),(1.16,.85+.3*i,1.77-.065*i)],.02,7,'greywood') for i in range(4)]; m.tube([(-1.25,2.5,1.12),(0,2.47,1.14),(1.25,2.5,1.12)],.03,7,'greywood',rough=.06); return m,dict(aod=.8)
@DR('ashi','reed_boat',(1.3,1.1,4.6),'thatch','葦舟。両端が反り上がり、腹に水が溜まる',[B(0,0,.5,1.7,.5)])
def _(m):
    f=lambda t: (1.05*abs(t)**3.2, 2.15*t)
    for s,R,x,y in((-1,.24,.27,.22),(1,.24,.27,.22),(0,.22,0,.12)):
        t=np.linspace(-1,1,15); m.tube([(s*x*(1-abs(u)**2.4),y+f(u)[0],f(u)[1]) for u in t],[R*(1-.80*abs(u)**2.6)+.02 for u in t],11,'thatch',rough=.05,seed=s+4)
    for u in np.linspace(-.85,.85,9): w=(1-abs(u)**2.4); m.tube([((.27*w+.24*w+.03)*math.cos(a),.20+f(u)[0]+(.25*w+.05)*math.sin(a),f(u)[1]) for a in np.arange(14)/14*2*pi],.016,5,'thatch',closed=True)
    m.box((0,.36,0),(.17,.006,1.0),'clay_dark'); m.push(Tr(.05,.42,.3),Ry(.1)); m.push(Tr(0,0,-1.0)); oar(m,1.9); m.S.pop(); m.S.pop(); return m,dict(aod=.4,ang=60)
@DR('ashi','heron_decoy',(.8,1.5,1.0),'timber','囮の鷺。木の胴に本物の羽根、一本脚',[C(0,0,.1,1.3)])
def _(m): m.tube([(0,-.2,0),(0,.75,0)],[.016,.013],7,'iron'); m.push(Tr(0,.82,0)); m.tube([(0,.0,-.38),(0,.04,-.15),(0,.05,.08),(0,.10,.24)],[.03,.115,.125,.06],12,'linen',flat=.8); m.tube(bez([(0,.10,.22),(0,.28,.36),(0,.40,.16),(0,.60,.24)],9),np.linspace(.055,.034,9),9,'linen'); m.tube([(0,.60,.20),(0,.62,.28),(0,.60,.36)],[.034,.046,.022],10,'linen'); m.tube([(0,.60,.34),(0,.575,.60)],[.017,.002],6,'plank'); [m.tube([(s*.09,.06+.02*k,.05-.05*k),(s*.11,.0+.01*k,-.25-.05*k),(s*.05,-.03,-.50-.03*k)],[.05,.045,.006],6,'cloth',flat=.3,up=(1,0,0)) for s in(-1,1) for k in range(3)]; m.tube([(0,.64,.22),(0,.62,.08),(0,.55,-.02)],[.008,.006,.001],4,'tarwood'); m.S.pop(); return m,dict(aod=.3,ang=60)
@DR('ashi','ear_mound',(2.6,1.6,2.4),'peat','耳塚。土を盛り、素焼きの耳を何十も埋めてある',[C(0,0,.9,1.0)])
def _(m):
    r=rng(24); m.push(Tr(0,-.05,0)); mound(m,1.25,1.12,1.25,'peat',8,28,7); m.S.pop()
    for i in range(46):
        a=r.uniform(0,6.28); q=r.uniform(.12,.92); y=1.25*(1-q)**1.25-.05; s=r.uniform(.05,.085); m.push(Tr(math.cos(a)*q*1.18,y+.02,math.sin(a)*q*1.06),Ry(-a+pi/2),Rx(-.7)); m.tube([(-.35*s,-.7*s,0),(-.55*s,.0,.1*s),(-.35*s,.65*s,.15*s),(.15*s,.8*s,.15*s),(.5*s,.4*s,.1*s),(.3*s,.0,.0),(.1*s,-.5*s,.0)],[.22*s,.2*s,.2*s,.2*s,.2*s,.17*s,.2*s],5,'clay'); m.S.pop()
    m.push(Tr(0,1.12,0)); m.box((0,.12,0),(.10,.22,.06),'stone',ch=.02,j=.01); m.S.pop(); return m,dict(aod=.5,ang=55)
@DR('ashi','weir',(4.6,1.5,1.3),'timber_tar','堰。杭の列に横板、真ん中が切れて水が落ちた跡。上を渡れる',[B(-1.45,0,.85,.12,1.1),B(1.45,0,.85,.12,1.1)],plat=[P(0,.2,2.2,.18,1.25)])
def _(m):
    r=rng(25)
    for i in range(9):
        x=-2.2+.55*i; m.tube([(x,-.6,0),(x+r.uniform(-.03,.03),1.25+r.uniform(-.1,.25)*(i%2),0)],[.11,.09],9,'tarwood',rough=.07,seed=i)
        if i<8:
            for k in range(5):
                if i in(3,4) and k>1: continue
                m.box((x+.275,.02+.22*k,-.11),(.29,.105,.025),'tarwood' if (i+k)%3 else 'greywood',ch=.006,j=.008,rz=r.uniform(-.02,.02))
    m.box((-.0,1.22,.20),(2.25,.03,.13),'greywood',ch=.008,j=.01); [m.beam((x,.2,.75),(x,1.12,.08),.08,.08,'tarwood') for x in(-1.65,-.55,.55,1.65)]
    [m.tube([(x,.28 if abs(x)<.5 else 1.0,.0),(x+.02,.1 if abs(x)<.5 else .7,.05),(x+.03,-.1 if abs(x)<.5 else .4,.05)],[.012,.024,.004],4,'weed',flat=.35) for x in r.uniform(-2.2,2.2,30)]; return m,dict(aod=.6)
@DR('ashi','foot_bridge_rope',(1.5,1.4,6.4),'timber_grey','縄の吊り橋の一間。踏み板が不揃いに抜ける。z方向に6m',[C(s*.6,z,.09,1.2) for s in(-1,1) for z in(-3,3)],plat=[P(0,-1.5,.5,1.5,.34,.06),P(0,1.5,.5,1.5,.06,.34)])
def _(m):
    r=rng(26); y=lambda z: .06+.031*z*z; [m.tube([(s*.6,-.6,z),(s*.62,1.32,z*1.01)],[.085,.07],9,'greywood',rough=.08,seed=int(z+s*2)+9) for s in(-1,1) for z in(-3,3)]; t=np.linspace(-3,3,13); [m.tube([(s*.52,y(z)-.02,z) for z in t],.022,6,'thatch') for s in(-1,1)]; [m.tube([(s*.60,y(z)+.92,z) for z in t],.018,6,'thatch') for s in(-1,1)]; [m.tube([(s*.52,y(z),z),(s*.60,y(z)+.92,z)],.008,4,'thatch') for s in(-1,1) for z in np.linspace(-2.5,2.5,8)]
    for i in range(23):
        if i in(6,14,15): continue
        z=-2.86+.26*i; m.box((r.uniform(-.03,.03),y(z)+.02,z),(.60+r.uniform(-.05,.05),.016,r.uniform(.085,.11)),'greywood',ch=.005,j=.008,ry=r.normal(0,.04),rz=r.normal(0,.02),rx=-math.atan(.062*z))
    m.push(Tr(.3,y(.95)-.28,.95),Rz(1.2)); m.box((0,0,0),(.34,.014,.09),'greywood',ch=.005); m.S.pop(); return m,dict(aod=.4)
@DR('ashi','lantern_string',(4.4,2.6,.6),'timber_grey','迷わせ灯。撓んだ縄に五つの灯籠。一つは低く落ちている',[C(-2.1,0,.08,2.4),C(2.1,0,.08,2.4)],light=[0,1.9,0])
def _(m):
    [pole(m,(s*2.1,-.5,0),(s*2.0,2.55,0),.075,.05,seed=s+6) for s in(-1,1)]; q=lambda u: A([-2.0+4.0*u,2.45-.38*4*u*(1-u),0]); m.tube([q(u) for u in np.linspace(0,1,15)],.010,5,'thatch')
    for i,u in enumerate((.1,.3,.5,.7,.9)): p=q(u); d=.08 if i!=3 else .75; m.tube([p,p-[0,d,0]],.006,4,'thatch'); m.push(Tr(*(p-[0,d+.30,0]))); m.lathe([(.05,0),(.10,.04),(.125,.13),(.10,.23),(.05,.28)],12,'linen',wob=.012); m.lathe([(.055,-.012),(.06,0),(.055,.012)],12,'plank'); m.lathe([(.055,.27),(.06,.285),(.03,.30),(0,.30)],12,'plank'); [m.tube([(math.cos(a)*(R+.003),y,math.sin(a)*(R+.003)) for a in np.arange(12)/12*2*pi],.0035,3,'plank',closed=True) for R,y in((.10,.04),(.125,.13),(.10,.23))]; m.S.pop()
    return m,dict(aod=.4,ang=60)
@DR('ashi','palanquin',(1.6,1.9,3.6),'timber_tar','担ぎ手を待つ輿。簾が半分上がり、中の座布団に鈴',[B(0,0,.55,.7,1.7)])
def _(m):
    m.gs=.8; [m.beam((s*.60,.42,-1.75),(s*.60,.42,1.75),.07,.09,'plank',ch=.01) for s in(-1,1)]; m.box((0,.38,0),(.55,.03,.66),'tarwood',ch=.008); [m.beam((sx*.50,.0,sz*.60),(sx*.50,1.52,sz*.60),.06,.06,'tarwood',ch=.006) for sx in(-1,1) for sz in(-1,1)]; [m.box((0,y,-.61),(.47,.045,.012),'tarwood') for y in(.6,1.42)]; m.box((0,1.0,-.61),(.47,.40,.008),'greywood')
    for s in(-1,1): m.box((s*.52,.66,0),(.010,.22,.56),'greywood'); m.box((s*.52,1.45,0),(.02,.05,.60),'tarwood')
    m.lathe([(.98,1.50),(1.0,1.54),(.60,1.72),(.18,1.90),(0,1.94)],4,'tarwood',a0=pi/4,a1=pi/4+2*pi); m.lathe([(.05,1.92),(.09,1.98),(.04,2.08),(0,2.10)],10,'bronze')
    for i in range(11): m.beam((-.45,1.42-.055*i,.62+.012*i),(.45,1.42-.055*i+.01*(i>8),.62+.012*i),.012,.045,'thatch'); 
    m.box((0,.46,-.05),(.32,.05,.32),'dyed',ch=.04,j=.01); m.push(Tr(.08,.55,.05)); m.lathe([(0,-.03),(.03,-.02),(.036,.0),(.03,.02),(0,.032)],10,'bronze'); m.S.pop(); m.tube([(.6,.45,1.6),(.63,.2,1.62),(.6,.02,1.7)],.012,5,'dyed'); return m,dict(aod=.5)
@DR('ashi','wind_chimes_shell',(3.2,2.4,.4),'shell','貝すだれ。糸に通した貝が門の幅いっぱいに下がる。人が通ると鳴る',[C(-1.5,0,.09,2.3),C(1.5,0,.09,2.3)])
def _(m):
    r=rng(27); [pole(m,(s*1.5,-.5,0),(s*1.48,2.35,0),.08,.06,seed=s+8) for s in(-1,1)]; m.tube([(-1.7,2.28,0),(0,2.22,0),(1.7,2.30,0)],.045,8,'greywood',rough=.05)
    for i in range(24):
        x=-1.32+.115*i; L_=r.uniform(.9,1.75); 
        if i in(10,11): L_=.3
        m.tube([(x,2.22,0),(x+.01,2.22-L_,.02)],.003,3,'thatch',cap=False)
        for k in range(int(L_/.17)): m.push(Tr(x+.004*k,2.10-.17*k+r.uniform(-.02,.02),.012),Ry(r.uniform(-1.2,1.2)),Rx(pi/2),Sc(r.uniform(.034,.05))); cockle(m,1.,n=5); m.S.pop()
    return m,dict(aod=.3,ang=55)
@DR('ashi','root_chair',(1.1,1.5,1.1),'bark','生きた根を編んで育てた椅子。背から芽が出ている',[C(0,0,.4,.6)])
def _(m):
    r=rng(28)
    for i in range(8): a=2*pi*i/8; c,s=math.cos(a),math.sin(a); m.tube(bez([(c*.62,-.1,s*.62),(c*.40,.12,s*.40),(c*.22,.30,s*.22),(c*.34,.48,s*.30)],7),np.linspace(.055,.038,7),8,'bark',rough=.09,seed=i)
    for i in range(6): t=-.30+.12*i; m.tube([(-.36,.47+.02*math.sin(i),t),(0,.445,t+.03*math.sin(i*2)),(.36,.47,t)],.036,7,'bark',rough=.09,seed=i+20); m.tube([(t,.465,-.34),(t+.02,.46,0),(t,.47,.33)],.030,7,'bark',rough=.09,seed=i+30)
    for i in range(6): x=-.33+.13*i; m.tube(bez([(x,.45,-.33),(x*1.1,.8,-.42),(x*.6+.1*math.sin(i*2),1.15,-.40),(x*.4,1.42-.05*abs(x)*9*.3,-.38)],8),np.linspace(.040,.018,8),7,'bark',rough=.09,seed=i+40)
    [m.tube(bez([(-.36*g,.47,.28),(-.46*g,.70,.22),(-.45*g,.76,-.10),(-.35*g,.80,-.36)],8),.032,7,'bark',rough=.09,seed=g+50) for g in(-1,1)]; [blade(m,(.05*math.sin(i*3),1.36+.02*i,-.38),(math.cos(i*1.3),0,math.sin(i*1.3)),.14,.022,.2,'weed') for i in range(9)]; return m,dict(aod=.4,ang=60)
@DR('ashi','gabion',(1.5,.95,1.2),'rock','蛇籠。竹で編んだ筒に石。二本の上に一本',[B(0,0,.72,.5,.85)])
def _(m):
    r=rng(29)
    for x,y,z in((0,.24,-.27),(0,.24,.27),(.05,.66,.0)):
        for i in range(16): a=r.uniform(0,6.28); q=r.uniform(.05,.13); m.rubble((x-.62+.083*i,y+math.sin(a)*q,z+math.cos(a)*q),r.uniform(.09,.13),14,'rock',seed=i+int(z*9)+3)
        for k in range(8): m.tube([(x-.70+.2*k,y+math.sin(a)*.235,z+math.cos(a)*.235) for a in np.arange(12)/12*2*pi],.010,4,'bark',closed=True)
        for k in range(8): m.tube([(x-.72+.24*i,y+math.sin(k*.785+i*.5)*.238,z+math.cos(k*.785+i*.5)*.238) for i in range(7)],.009,4,'bark')
    return m,dict(aod=.4,ang=50)
@DR('ashi','coffin_raft',(1.6,.95,3.2),'timber_tar','葬列の筏。棺を載せ、四隅に灯の皿、舳先に束ねた花の茎',[B(0,0,.75,1.5,.7)],light=[.55,.45,1.2])
def _(m):
    r=rng(30); [m.tube([(-.66+.22*i,.08,-1.5+r.uniform(-.08,.08)),(-.66+.22*i,.08,1.5+r.uniform(-.08,.08))],.10,9,'bark',rough=.05,seed=i) for i in range(7)]; [m.tube([(-.8,.19,z),(.8,.19,z)],.035,7,'greywood') for z in(-1.1,1.1)]; m.gs=.8; m.push(Tr(0,.20,0)); cofbox(m); m.push(Tr(0,.55,0)); coflid(m); m.S.pop(); m.S.pop()
    for sx in(-1,1):
        for sz in(-1,1): m.push(Tr(sx*.60,.17,sz*1.2)); pot(m,[(0,0),(.04,0),(.08,.03),(.085,.045)],12,'clay',.006); candle(m,(0,.01,0),.05+.02*sx,.02,sx+sz+3); m.S.pop()
    for i in range(12): a=r.uniform(-.5,.5); m.tube([(0,.80,-.55),(.05*a,.86,-.3),(.35*a,.82,.05+r.uniform(0,.15))],[.005,.004,.003],4,'weed'); (m.push(Tr(.35*a,.83,.10+r.uniform(0,.1))),m.lathe([(0,0),(.02,.012),(.028,.03)],6,'linen'),m.S.pop())
    lashing(m,(0,.83,-.40),2,.03,.03,3,.005); return m,dict(aod=.4)
@DR('ashi','crane_frame',(2.2,2.9,1.3),'timber','目方の関の釣り秤。横木の端に人の座る板、もう端に石の籠',[C(0,0,.2,2.6)])
def _(m):
    [m.beam((s*.42,-.3,z),(0,2.55,0),.10,.10,'plank',ch=.01) for s in(-1,1) for z in(-.45,.45)]; m.push(Tr(0,2.50,0),Rz(.18)); m.tube([(-1.35,0,0),(0,.02,0),(1.35,0,0)],[.045,.065,.045],9,'plank',rough=.04); m.S.pop(); m.tube([(0,2.72,0),(0,2.45,0)],.03,7,'iron'); lashing(m,(0,2.5,0),2,.085,.12,4,.014)
    x,y=-1.32,2.26; [m.tube([(x,y,0),(x+s*.02,y-1.35,s*.26)],.012,5,'thatch') for s in(-1,1)]; m.box((x,y-1.37,0),(.14,.018,.32),'plank',ch=.005); x,y=1.32,2.74; [m.tube([(x,y,0),(x+math.cos(a)*.24,y-1.0,math.sin(a)*.24)],.010,5,'thatch') for a in(.5,2.6,4.7)]; m.push(Tr(x,y-1.32,0)); m.lathe([(0,0),(.19,.0),(.25,.16),(.27,.34)],14,'thatch',wob=.02); m.lathe([(.26,.34),(.23,.14),(0,.05)],14,'thatch',wob=.02); [m.rubble((math.cos(a)*.11,.24,math.sin(a)*.11),.10,14,'rock',seed=int(a*9)) for a in(0,1.6,3.1,4.6)]; m.S.pop(); return m,dict(aod=.5)
@DR('ashi','thread_loom_web',(2.8,2.2,.5),'thatch','目に見えぬ糸。二本の若木の間に張った何十本もの糸と、一つの鈴',[C(-1.3,0,.08,2.),C(1.3,0,.08,2.)])
def _(m):
    r=rng(31); [m.tube(bez([(s*1.3,-.3,0),(s*1.25,.8,.03),(s*1.38,1.5,0),(s*1.2,2.3,.0)],8),np.linspace(.065,.02,8),8,'bark',rough=.09,seed=s+5) for s in(-1,1)]; [m.tube([(s*1.33,1.3+.2*i,0),(s*1.33+.35*math.cos(i*2.),1.6+.25*i,.3*math.sin(i*2.))],[.016,.004],4,'bark') for s in(-1,1) for i in range(4)]
    for i in range(20): a,b=r.uniform(.2,1.9),r.uniform(.2,1.9); m.tube([(-1.27,a,0),(0,(a+b)/2-r.uniform(.0,.06),r.uniform(-.06,.06)),(1.27,b,0)],.0022,3,'linen',cap=False)
    m.push(Tr(.1,.92,0)); m.lathe([(.035,0),(.033,.03),(.015,.06),(0,.062)],10,'bronze'); m.S.pop(); return m,dict(aod=.3,ang=60)
@DR('ashi','snail_stone',(1.2,.9,1.0),'rock','田螺のびっしり付いた石。殻の口がみな同じ方を向く',[C(0,0,.5,.7)])
def _(m):
    r=rng(32); p,q=surf(m,'boulder_a',(1.1,.85,.95),.10,.8,34,r)
    for a,b in zip(p,q): s=r.uniform(.03,.05); m.push(Tr(*(a+b*s*.5)),Ry(.4+r.normal(0,.15)),Rz(1.1)); t=np.linspace(0,1,13); m.tube([(math.cos(u*15)*s*.62*(1-u*.9),u*s*1.5,math.sin(u*15)*s*.62*(1-u*.9)) for u in t],[s*.60*(1-u*.88) for u in t],5,'clay_dark'); m.S.pop()
    return m,dict(aod=.3,ang=60)
@DR('ashi','ferry_post',(1.2,2.6,.6),'timber_grey','竿だけの渡し場。呼び板と木槌、舫い縄、料金の椀',[C(0,0,.13,2.4)])
def _(m):
    m.tube([(0,-.6,0),(.03,1.3,0),(.0,2.55,.02)],[.13,.115,.09],10,'greywood',rough=.08); m.beam((-.05,2.2,.02),(.75,2.28,.02),.08,.08,'greywood',ch=.008); [m.tube([(x,2.22,.02),(x,1.95,.02)],.006,4,'thatch') for x in(.32,.62)]; m.box((.47,1.80,.02),(.24,.15,.016),'plank',ch=.01,j=.004); m.push(Tr(-.16,1.35,.05),Rz(.15)); m.tube([(0,-.22,0),(0,.12,0)],.011,7,'plank'); m.push(Tr(0,-.24,0),Rz(pi/2)); m.lathe([(0,-.075),(.038,-.07),(.042,0),(.038,.07),(0,.075)],10,'plank'); m.S.pop(); m.S.pop(); m.tube([(-.15,1.50,.05),(-.08,1.56,.07)],.006,4,'thatch')
    for y in(.62,.68,.74): m.tube([(math.cos(a)*.145,y+.01*math.sin(a*2),math.sin(a)*.145) for a in np.arange(12)/12*2*pi],.028,6,'thatch',closed=True)
    m.tube([(.14,.62,.05),(.3,.2,.2),(.45,.03,.3),(.8,.03,.25)],.026,6,'thatch'); m.box((.03,1.06,.17),(.11,.012,.09),'plank',ch=.004); m.push(Tr(.03,1.07,.18)); pot(m,[(0,0),(.03,0),(.06,.03),(.068,.05)],12,'plank',.006); m.S.pop(); return m,dict(aod=.4)
@DR('ashi','pagoda_stub',(3.4,4.6,3.4),'timber_tar','潜り寺の相輪と最上の屋根だけが水から出たもの',[C(0,0,1.2,1.6)])
def _(m):
    m.push(Rz(.10)); m.box((0,.15,0),(.95,.75,.95),'tarwood',ch=.02); [m.beam((sx*.95,-.6,sz*.95),(sx*.95,.95,sz*.95),.16,.16,'tarwood',ch=.012) for sx in(-1,1) for sz in(-1,1)]
    for k in range(4):
        m.push(Ry(k*pi/2)); [m.box((x,.35,.965),(.03,.40,.012),'greywood') for x in np.linspace(-.7,.7,9)]
        for i in range(11):
            x=-1.75+.35*i; L_=1-abs(x)/1.95
            if L_>.05: y=lambda t: 2.30-1.25*t+.28*t*t; t0=1-L_; q=[(x,y(t)+.03+.10*max(0,abs(x)/1.75-.6)*t,1.75*t+.02) for t in np.linspace(max(.10,abs(x)/1.75),1.05,5)]; m.tube(q,.055,6,'clay_dark') if not(k==1 and i in(8,9)) else None
        V=[(-.18,2.18,.18),(.18,2.18,.18)]
        for t in(.35,.7,1.05): V+=[(-1.75*t,2.30-1.25*t+.28*t*t+.02*t,1.75*t),(1.75*t,2.30-1.25*t+.28*t*t+.02*t,1.75*t)]
        F=[g for j in range(3) for g in((2*j,2*j+2,2*j+3),(2*j,2*j+3,2*j+1))]; m.add(V,F,'clay_dark'); m.add(A(V)-[0,.09,0],[g[::-1] for g in F],'tarwood'); m.S.pop()
    m.lathe([(.26,2.12),(.28,2.22),(.12,2.34),(.05,2.40),(.05,4.3),(.09,4.36),(.06,4.48),(0,4.6)],12,'bronze'); [m.lathe([(.05,y),(R,y),(R+.02,y+.03),(R,y+.06),(.05,y+.06)],18,'bronze') for y,R in((2.6,.27),(2.85,.25),(3.1,.23),(3.35,.20),(3.6,.17))]; m.S.pop(); return m,dict(aod=.9,ang=50)
# ───────── 注文の小物（design/kit_requests。名前は注文のまま）─────────
def sandal(m,x,z,a,s=1.,crush=0,strap=1,mat='thatch',y=0):
    """草鞋。底は編んだ縁、緒は二本。z が爪先"""
    with m.push(Tr(x,y,z),Ry(a),Sc(s)):
        o=A([(math.sin(t)*(.047+.007*math.cos(t)),math.cos(t)*.132) for t in np.arange(14)/14*2*pi]); m.push(Rx(pi/2)); m.ext(o[::-1],(),-.022,0,mat,bev=.006); m.S.pop(); m.tube([(p[0]*.93,.022,p[1]*.96) for p in o],.008,4,mat,closed=True)
        if crush: m.tube([(-.035,.022,-.10),(0,.034,-.085),(.036,.022,-.10)],[.012,.016,.012],5,mat,flat=.5)
        else: m.tube([(-.040,.02,-.06),(-.036,.062,-.112),(0,.074,-.132),(.036,.062,-.112),(.040,.02,-.06)],.009,5,mat)
        if strap: m.tube([(-.042,.022,-.02),(-.024,.058,.030),(0,.040,.080),(.024,.058,.030),(.042,.022,-.02)],.008,5,mat if strap==1 else 'dyed')
        else: m.tube([(-.042,.022,-.02),(-.05,.012,.05),(-.09,.006,.09)],.007,4,mat)
def folded(m,w,h,d,n,mat,seed=0,y0=0,fold=.02):
    """一枚の布を n 層に折り返した束。端に折り目が見える"""
    r=rng(seed); q=[]; t=h/n
    for i in range(n):
        y=y0+t*(i+.5); W=w/2*(1-.02*i)+r.uniform(-.015,.015)*w; g=1 if i%2==0 else -1; q+=[(-g*W,y),(-g*W*.35,y+r.uniform(-.1,.15)*t),(g*W*.35,y+r.uniform(-.1,.15)*t),(g*W,y)]+([(g*(W+t*.45),y+t*.5)] if i<n-1 else [])
    q=A(q); K_=len(q)-1; m.sheet(lambda u,v: (lambda k: A([q[k][0]+.02*w*math.sin(v*9+k),q[k][1]+.12*t*math.sin(v*11+k*1.7),(v-.5)*d*(1-.012*k)+.012*d*math.sin(k*2.1)]))(int(round(u*K_))),K_,4,mat,t*.72)
def shoe(m,s=1.,slump=0,seed=0,mat='leather'):
    """革の靴。+z が爪先"""
    with m.push(Sc(s),Ry(-pi/2)):
        V=[];F=[]; xs=[-.135,-.12,-.07,-.01,.05,.10,.135,.15]; hw=[.020,.034,.036,.036,.044,.043,.030,.008]; top=A([.055,.075,.09,.085,.058,.045,.036,.020]); n=9
        if slump: top[:3]=[.026,.032,.05]
        for i,x in enumerate(xs):
            for j in range(n): t=pi*j/(n-1); V.append((x,.012+math.sin(t)*(top[i]-.012),math.cos(t)*hw[i]*(1.1 if 0<j<n-1 else 1)+.004*x/.1))
        for i in range(len(xs)-1):
            for j in range(n-1):
                if i in(1,2) and j in(3,4): continue
                p=i*n+j; F+=[(p,p+n,p+n+1),(p,p+n+1,p+1)]
        m.add(V,F,mat); m.add(A(V)*A([.985,.99,.95])-[0,.001,0],[f[::-1] for f in F],mat); O=A([(x,z) for x,z in zip(xs,[-h*1.12 for h in hw])]+[(x,z) for x,z in zip(xs[::-1],[h*1.12 for h in hw[::-1]])]); m.push(Rx(-pi/2)); m.ext(O,(),0,.013,mat,bev=.003); m.S.pop()
        for i in range(2): x=.0+.03*i; m.tube([(x,.082-.016*i,-.020),(x+.01,.090-.016*i,0),(x,.082-.016*i,.020)],.0026,4,'thatch')
def haft(m,a,b,R=.016,wear=.35,mat='plank',n=8,seed=0):
    """手の当たる所だけ細った柄"""
    a=A(a,float); b=A(b,float); m.tube([a+(b-a)*t for t in(0,.12,.35,.6,.85,1)],[R*1.08,R,R*(1-.10*wear),R*(1-.35*wear),R*(1-.15*wear),R*1.05],n,mat,rough=.03,seed=seed)
def bask(m,prof,n=16,rows=6,mat='thatch',r0=.007,th=.012,floor=True):
    """編んだ籠。縦の芯と横の編み"""
    P_=A(prof,float); y=np.linspace(P_[0,1]+.01,P_[-1,1],rows); m.lathe(np.vstack([P_,(P_-[th,0])[::-1]]) if floor else P_,n,mat)
    for k,q in enumerate(y): R=np.interp(q,P_[:,1],P_[:,0]); m.tube([(math.cos(a)*(R+(.35 if (i+k)%2 else .9)*r0),q,math.sin(a)*(R+(.35 if (i+k)%2 else .9)*r0)) for i,a in enumerate(np.arange(n)/n*2*pi)],r0*(1.5 if k==rows-1 else 1),4,mat,closed=True)
def fuda(m,p,w=.05,h=.12,t=.006,rz=0,ry=0,mat='plank',mk=1):
    with m.push(Tr(*p),Ry(ry),Rz(rz)): m.box((0,-h/2,0),(w/2,h/2,t/2),mat,ch=.0015); [m.box((0,-h*(.35+.16*k),t/2),(w*(.32-.07*k),.0022,.0010),'tarwood') for k in range(mk)]
def knot(m,p,s=.03,mat='thatch',seed=0): t=np.linspace(0,2*pi,17)[:-1]; m.tube([(p[0]+s*(math.sin(a)+2*math.sin(2*a))*.33,p[1]+s*(math.cos(a)-2*math.cos(2*a))*.33,p[2]-s*math.sin(3*a)*.33) for a in t],s*.30,5,mat,closed=True)
def egg(m,p,rx,ry,rz,mat,n=10,k=6,cut=0): m.push(Tr(*p),Sc(rx,ry,rz)); m.lathe([(math.sin(a),-math.cos(a)) for a in np.linspace(.05,pi*(1-cut)-.05,k)],n,mat); m.S.pop()
def pebble(m,p,s,seed,mat='rock',sq=(1,.6,1)): m.rubble(p,s,10,mat,seed=seed,sq=sq)
def bowl(m,p,s=1.,up=1,mat='plank',cut=None,seed=0):
    m.push(Tr(p[0],p[1]+(0 if up else .078*s),p[2]),Rx(0 if up else pi),Sc(s)); pot(m,[(0,.004),(.034,.0),(.036,.012),(.058,.028),(.074,.052),(.078,.078)],14,mat,.006,cut=cut,seed=seed); m.S.pop()
def quilt(m,w,l,h,mat,seed,dent=((0,0),),z0=0,over=.0,nu=10,nv=16):
    """掛け布。人の寝た窪みが残る"""
    r=rng(seed); ph=r.uniform(0,6,3)
    def f(u,v):
        x=(u-.5)*w; z=(v-.5)*l; y=h
        for dx,dd in dent: y-=(.075+dd)*math.exp(-((x-dx)/.17)**2)*(.35+.65*math.exp(-((z+.05)/(.36*l))**4))
        e=max(0,abs(u-.5)*2-.86)/.14; y=y*(1-e*.75)+.012*math.sin(u*17+v*9+ph[0])+.010*math.sin(v*31+ph[1]+u*4); return A([x+.012*math.sin(v*19+ph[2]),max(.012,y),z+z0+.012*math.sin(u*13)])
    m.sheet(f,nu,nv,mat,.012,(lambda u,v: v>over) if over else None)
def bench(m,w,h,d,mat='plank',t=.02,n=3,leg=.05,rail=True,short=None,seed=0):
    """天板と四本脚"""
    r=rng(seed+5); [m.box((r.uniform(-.004,.004),h-t,-d/2+d*(i+.5)/n),(w/2,t,d/n/2-.003),mat,ch=.005,j=.002) for i in range(n)]
    for i,(sx,sz) in enumerate(((-1,-1),(1,-1),(1,1),(-1,1))):
        x,z=sx*(w/2-leg),sz*(d/2-leg); m.beam((x*1.03,0,z*1.05),(x,h-2*t,z),leg,leg,mat,ch=.004)
        if short==i: m.beam((x*1.03,.0,z*1.05+.02*sz),(x,h*.42,z+.02*sz),leg*.9,leg*.7,'greywood',ch=.004); [m.tube([(x+math.cos(a)*leg*.85,h*.30,z+.01*sz+math.sin(a)*leg*.95) for a in np.arange(8)/8*2*pi],.006,4,'thatch',closed=True)]
    if rail: [m.box((0,h-2*t-.03,sz*(d/2-leg)),(w/2-leg,.026,.010),mat) for sz in(-1,1)]
W1=lambda n,size,mat,desc,**k: DS(n,size,mat,desc,**k)
@W1('kutsu',(.3,.12,.32),'thatch','片方だけ踵の潰れた草鞋。一足を少しずらして揃える')
def _(m): sandal(m,-.075,0,.06); sandal(m,.075,.03,-.05,1.,1); return m,dict(aod=.1,ang=60)
@W1('kutsu_2',(.4,.13,.4),'thatch','脱ぎ捨てた草鞋。片方は裏返り、緒が切れている')
def _(m): sandal(m,-.09,.02,.5,1.,0,0); m.push(Tr(.11,.03,-.04),Ry(-.7),Rx(pi-.12)); sandal(m,0,0,0,1.); m.S.pop(); return m,dict(aod=.1,ang=60)
@W1('kutsu_k',(.3,.14,.34),'leather','革の靴、一足。片方の踵が潰れている')
def _(m): m.push(Tr(-.07,0,0),Ry(.05)); shoe(m); m.S.pop(); m.push(Tr(.075,0,.02),Ry(-.12)); shoe(m,1.,1); m.S.pop(); return m,dict(aod=.12,ang=55)
@W1('kutsu_small',(.22,.09,.24),'thatch','子供の草鞋。緒が一本だけ別の布で直してある')
def _(m): sandal(m,-.05,0,.04,.68); sandal(m,.052,.012,-.08,.68,0,2); return m,dict(aod=.1,ang=60)
@W1('kutsu_big',(.42,.15,.46),'thatch','底の抜けかけた大きな草鞋')
def _(m): sandal(m,-.10,0,.05,1.42); sandal(m,.11,-.02,-.12,1.42,1,0); straw(m,(.1,.02,.12),.05,.05,9,rng(2),.10,.02); return m,dict(aod=.12,ang=60)
@W1('shoe_row',(1.6,.12,.32),'thatch','履物六足、踵を揃えた列。一足だけ向きが逆')
def _(m):
    r=rng(3)
    for i in range(6): x=-.66+.265*i; a=pi if i==3 else 0; s=(1,.9,1.05,1,.72,1.1)[i]; [sandal(m,x+g*.062*s,r.uniform(-.008,.008),a+r.uniform(-.05,.05),s,0,1 if i!=4 else 2) for g in(-1,1)]
    return m,dict(aod=.1,ang=60)
def oke(m,h=.36,R0=.15,R1=.19,slip=0,hoops=(.18,.78),n=18,hd=1,mat='plank'):
    m.lathe([(0,0),(R0,0),(R1,h),(R1-.014,h),(R0-.012,.025),(0,.025)],n,mat)
    for k,y in enumerate(hoops): q=R0+(R1-R0)*y; m.push(Tr(0,h*y,0),Rz(slip if k else 0)); m.lathe([(q-.001,-.012),(q+.007,-.011),(q+.007,.011),(q-.001,.012)],n,'thatch'); m.S.pop()
    if hd: [m.box((s*(R1-.006),h+.035,0),(.010,.06,.028),mat,ch=.004) for s in(-1,1)]; m.tube([(-R1+.004,h+.07,0),(0,h+.085,0),(R1-.004,h+.07,0)],.013,8,mat)
@W1('oke',(.5,.45,.5),'timber','箍が一本ずれた手桶',col=[C(0,0,.18,.4)])
def _(m): oke(m,slip=.10); return m,dict(aod=.2)
@W1('oke_2',(.5,.42,.5),'timber','提げ綱の手桶。底に水が指一本ぶん残る',col=[C(0,0,.18,.36)])
def _(m): oke(m,.32,.165,.185,0,(.12,.55,.88),18,0); m.tube([(-.18,.29,0),(-.13,.33,.15),(.02,.325,.20),(.14,.33,.13),(.18,.29,0)],.009,5,'thatch'); m.lathe([(.165,.05),(0,.05)],18,'clay_dark'); return m,dict(aod=.2)
@W1('oke_3',(.62,.42,.5),'timber_grey','横倒しの手桶。口から乾いた塩の筋')
def _(m): m.push(Tr(-.05,.175,-.1),Ry(.5),Rx(pi/2+.10)); oke(m,.34,.145,.175); m.S.pop(); m.push(Tr(.20,-.008,.2)); mound(m,.16,.12,.018,'salt',4,14,3); m.S.pop(); return m,dict(aod=.2)
@W1('oke_te',(.42,.5,.42),'timber','手桶。提げ綱つき。乾いて箍が緩み、板の間が開く',col=[C(0,0,.17,.38)])
def _(m):
    n=14; h=.36
    for i in range(n): a=2*pi*i/n; m.push(Ry(a)); m.add([(-.029,0,.145),(.029,0,.145),(.036,h+(.0 if i%5 else -.02),.178),(-.036,h,.178),(-.028,0,.133),(.028,0,.133),(.035,h+(.0 if i%5 else -.02),.166),(-.035,h,.166)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'plank',g=1); m.S.pop()
    m.lathe([(0,.02),(.142,.02),(.142,.036),(0,.036)],14,'plank'); [(m.push(Tr(0,y,0),Rz(t)),m.lathe([(R,-.010),(R+.008,-.009),(R+.008,.009),(R,.010)],16,'thatch'),m.S.pop()) for y,R,t in((.05,.152,0),(.20,.174,.13))]; m.tube([(-.17,.33,0),(-.14,.44,.02),(0,.50,.03),(.14,.44,.02),(.17,.33,0)],.009,5,'thatch'); return m,dict(aod=.2)
@W1('oke_small',(.26,.24,.26),'timber','子どもの丈の水桶')
def _(m): m.push(Sc(.62)); oke(m,.31,.155,.19); m.S.pop(); return m,dict(aod=.15)
@W1('oke_fuse',(.42,.4,.42),'timber','伏せた桶。底に焼き印',col=[C(0,0,.19,.36)])
def _(m): m.push(Tr(0,.36,0),Rx(pi)); oke(m,.36,hd=0); m.S.pop(); m.push(Tr(0,.361,0)); m.tube([(math.cos(a)*.045,.001,math.sin(a)*.045) for a in np.arange(12)/12*2*pi],.006,4,'tarwood',closed=True,flat=.3); [m.box((0,.001,0),(.05,.002,.005),'tarwood',ry=a) for a in(.5,2.)]; m.S.pop(); return m,dict(aod=.2)
def split_tub(m,R0,R1,h,out,r,mat='plank',n=14):
    """側板が何枚か外へ開いた桶"""
    m.lathe([(0,.0),(R0-.01,.0),(R0-.01,.018),(0,.018)],n,mat); w0,w1=pi*R0/n*.96,pi*R1/n*.96
    for i in range(n):
        a=2*pi*i/n; t=out.get(i,0); m.push(Ry(a),Tr(0,.004,R0-.004),Rx(t+(R1-R0)/h)); L_=h; m.add([(-w0,0,0),(w0,0,0),(w1,L_,0),(-w1,L_,0),(-w0,0,-.012),(w0,0,-.012),(w1,L_,-.012),(-w1,L_,-.012)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],mat,g=1); m.S.pop()
@W1('oke_broken',(.7,.35,.6),'timber','側板が三枚外れて開いた桶')
def _(m): split_tub(m,.15,.185,.32,{2:1.45,3:1.2,4:1.52,9:.25},rng(1)); m.push(Tr(-.2,.012,.16),Rx(.08)); m.lathe([(.185,-.01),(.193,-.01),(.193,.01),(.185,.01),(.185,-.01)],20,'thatch'); m.S.pop(); return m,dict(aod=.2)
@W1('oke_ware',(.5,.3,.5),'timber_grey','割れて板の開いた桶。底が抜け落ちている')
def _(m): split_tub(m,.14,.17,.28,{i:1.25+.12*(i%4) for i in range(0,14,1) if i not in(5,6,7)}|{5:.4,6:.25,7:.45},rng(2),'greywood'); return m,dict(aod=.2)
@W1('tarai',(.8,.26,.8),'timber','盥。底に黒い砂が薄く残る',col=[C(0,0,.37,.24)])
def _(m): m.lathe([(0,0),(.34,0),(.385,.24),(.365,.24),(.325,.03),(0,.03)],24,'plank'); [m.lathe([(q-.001,y-.013),(q+.008,y-.011),(q+.008,y+.011),(q-.001,y+.013)],24,'thatch') for q,y in((.35,.05),(.378,.20))]; m.push(Tr(.06,.028,.03)); mound(m,.24,.2,.02,'blacksand',3,18,3); m.S.pop(); return m,dict(aod=.25)
@W1('tub',(1.0,.5,1.0),'timber','洗い桶。洗濯板が立て掛けてある',col=[C(0,0,.42,.34)])
def _(m):
    m.lathe([(0,0),(.38,0),(.44,.32),(.42,.32),(.365,.03),(0,.03)],24,'plank'); [m.lathe([(q-.001,y-.014),(q+.007,y-.012),(q+.007,y+.012),(q-.001,y+.014)],24,'iron') for q,y in((.393,.07),(.43,.26))]; m.lathe([(.39,.12),(0,.12)],20,'clay_dark'); m.push(Tr(.05,.30,-.16),Rx(-.42)); m.box((0,0,0),(.15,.27,.012),'greywood',ch=.004); [m.box((0,-.20+.034*i,.013),(.12,.007,.005),'greywood') for i in range(12)]; m.S.pop(); m.sheet(lambda u,v: A([-.44+.10*math.sin(v*2.)-.09*u+.03*math.sin(v*9),.335-.30*abs(u-.35)*1.2+.01*math.sin(v*17),-.05+.30*v]),6,6,'linen',.008); return m,dict(aod=.3)
@W1('nuno',(.9,.18,.7),'linen','角を揃えて四つに畳んだ布')
def _(m): folded(m,.84,.13,.62,4,'linen',1); return m,dict(aod=.2,ang=70)
@W1('nuno_2',(.8,.22,.75),'burlap','畳みかけて崩れた布。上の一折りがめくれる')
def _(m): folded(m,.66,.10,.58,3,'burlap',2); m.sheet(lambda u,v: A([-.30+.62*u+.02*math.sin(v*9),.115+.10*math.sin(min(1,u*1.2)*pi)*(.4+.6*v)+.012*math.sin(v*19+u*7),-.27+.60*v+.08*u]),8,7,'burlap',.012); return m,dict(aod=.2,ang=70)
@W1('nuno_tatami',(.5,.14,.4),'linen','畳んだ白布。四隅が揃う')
def _(m): folded(m,.47,.13,.38,5,'linen',3); return m,dict(aod=.2,ang=70)
@W1('nuno_long',(.9,.15,5.),'linen','砂に長く流れた布。皺が波の向きに固まる。z方向')
def _(m): m.sheet(lambda u,v: A([(u-.5)*(.78+.10*math.sin(v*11))+.13*math.sin(v*6.),.022+.05*max(0,math.sin(v*34+2*u))*(.3+.7*math.sin(u*pi))+.02*math.sin(u*9+v*13)*.5+.01,-2.45+4.9*v]),7,38,'linen',.010,lambda u,v: not(v>.95 and u>.5+.3*math.sin(v*200)) and not(v<.03 and u<.3)); return m,dict(aod=.2,ang=70)
@W1('nuno_maki',(.35,.35,1.2),'burlap','荷に掛ける布の巻き。紐二本')
def _(m): roll(m,.16,1.12,'burlap',5,(.32,-.32)); return m,dict(aod=.25,ang=50)
def roll(m,R,L_,mat,turns,ties,tm='thatch',w=.0):
    """巻いた布。z 方向に寝る。端に渦が見える"""
    n=turns*9; t=np.linspace(0,1,n); q=[(math.sin(a)*(R*(.12+.88*u)),R+math.cos(a)*(R*(.12+.88*u))) for u in t for a in(u*2*pi*turns,)]; z=lambda i,s: s*L_/2+.012*math.sin(i*.6)*s; V=[(x,y,z(i,s)) for s in(-1,1) for i,(x,y) in enumerate(q)]+[(x*(1-.07/(.12+.88*t[i])*.6),R+(y-R)*(1-.07/(.12+.88*t[i])*.6),z(i,s)) for s in(-1,1) for i,(x,y) in enumerate(q)]; F=[]
    for i in range(n-1): F+=[(i,n+i,n+i+1),(i,n+i+1,i+1),(2*n+i,3*n+i+1,3*n+i),(2*n+i,2*n+i+1,3*n+i+1),(i,i+1,2*n+i+1),(i,2*n+i+1,2*n+i),(n+i,3*n+i+1,n+i+1),(n+i,3*n+i,3*n+i+1)]
    m.add(V,F,mat); [m.tube([(math.sin(a)*(R+.006),R+math.cos(a)*(R+.006),z_) for a in np.arange(14)/14*2*pi],.009,5,tm,closed=True) for z_ in ties]; [knot(m,(.03,2*R+.012,z_),.022,tm) for z_ in ties]
@W1('moufu',(.8,.2,.6),'burlap','粗い毛布の丸めたもの。端がほつれる')
def _(m): m.push(Ry(pi/2)); roll(m,.105,.72,'burlap',4,()); m.S.pop(); m.sheet(lambda u,v: A([-.35+.70*u,.012+.012*math.sin(u*19)+.05*(1-v)**3,.06+.24*v+.015*math.sin(u*11)]),9,4,'burlap',.012); [m.tube([(x,.014,.29),(x+.01*math.sin(x*90),.006,.35)],[.004,.002],3,'burlap') for x in np.linspace(-.33,.33,15)]; return m,dict(aod=.2,ang=55)
@W1('moufu_2',(1.1,.16,.8),'dyed','畳んだ毛布。端が焦げている')
def _(m): folded(m,1.0,.12,.72,3,'dyed',5); m.sheet(lambda u,v: A([-.48+.5*u,.135-.10*max(0,v-.6)*2.5+.008*math.sin(u*17),.12+.34*v]),7,5,'dyed',.012,lambda u,v: v<.75+.25*math.sin(u*19)); return m,dict(aod=.2,ang=70)
@W1('moufu_small',(.5,.14,.4),'linen','赤子の包み布。結び目が残る')
def _(m): m.sheet(lambda u,v: A([(u-.5)*.46,.02+.09*math.sin(u*pi)*math.sin(v*pi)+.012*math.sin(u*19+v*7),(v-.5)*.36]),9,8,'linen',.010,lambda u,v: L(u-.5,v-.5)<.60); knot(m,(.02,.115,.0),.038,'linen'); [m.sheet(lambda u,v,s=s: A([.02+s*(.03+.10*u),.125-.05*u*u+.01*math.sin(v*7),-.02+.05*v+s*.03*u]),4,2,'linen',.005) for s in(-1,1)]; return m,dict(aod=.15,ang=70)
@W1('clothes',(.7,.14,.5),'dyed','畳んだ上衣。袖が内側')
def _(m): folded(m,.58,.07,.42,3,'dyed',7); [m.sheet(lambda u,v,s=s: A([s*(.27-.24*u),.080+.018*math.sin(u*pi)+.006*math.sin(v*9),-.12+.13*v+.16*u]),5,3,'dyed',.012) for s in(-1,1)]; m.tube([(-.06,.082,-.19),(0,.092,-.15),(.06,.082,-.19)],.014,6,'dyed'); [m.push(Tr(0,.088,.02+.07*i)) and (m.lathe([(.009,0),(.007,.004),(0,.005)],8,'shell'),m.S.pop()) for i in range(3)]; return m,dict(aod=.2,ang=70)
@W1('clothes_small',(.42,.1,.3),'linen','子の服。袖が無い。広げて置いてある')
def _(m): m.sheet(lambda u,v: A([(u-.5)*(.24+.10*v),.016+.022*math.sin(u*pi)+.008*math.sin(u*23+v*9),-.13+.27*v]),10,8,'linen',.014,lambda u,v: not(v<.14 and .36<u<.64) and not(v<.38 and (u<.10 or u>.90))); return m,dict(aod=.12,ang=70)
@W1('cloth_burnt',(.7,.08,.6),'dyed','焦げた衣の切れ')
def _(m): m.sheet(lambda u,v: A([(u-.5)*.64,.018+.030*max(0,math.sin(u*9+v*6))+.012*math.sin(v*17),(v-.5)*.54]),12,11,'dyed',.007,lambda u,v: L(u-.5,v-.5)<.40+.09*math.sin(math.atan2(v-.5,u-.5)*7) and L(u-.62,v-.40)>.09); r=rng(2); [m.rubble((r.uniform(-.3,.3),.008,r.uniform(-.25,.25)),.014,6,'tarwood',seed=i) for i in range(7)]; return m,dict(aod=.1,ang=70)
@W1('flag_folded',(.5,.1,.35),'dyed','畳んだ旗。外の一折りだけ色が褪せる')
def _(m): folded(m,.46,.06,.32,4,'dyed',9); m.sheet(lambda u,v: A([-.225+.45*u,.070+.004*math.sin(u*15+v*5),-.155+.31*v]),5,4,'burlap',.008); m.tube([(-.23,.03,.10),(-.25,.05,.17),(-.18,.01,.22)],.005,4,'thatch'); return m,dict(aod=.12,ang=70)
@W1('obi',(.2,.12,1.4),'dyed','輪にした帯。結び癖が残る')
def _(m): m.sheet(lambda u,v: A([.05*math.sin(u*9)+(v-.5)*.07*math.cos(u*7),.045+.040*math.sin(u*21)+(v-.5)*.05*math.sin(u*7),-.66+1.32*u]),34,2,'dyed',.005); return m,dict(aod=.1,ang=70)
@W1('ribbon',(.3,.04,.12),'dyed','三つ編みの紐。一房だけ白い')
def _(m):
    t=np.linspace(0,1,24)
    for k in range(3): m.tube([(-.13+.26*u,.012+.007*math.sin(u*30+k*2.094),.03*math.sin(u*4)+.011*math.sin(u*15+k*2.094*2)) for u in t],.0065,5,'linen' if k==0 else 'dyed')
    [m.tube([(.13,.012,.03*math.sin(4)),(.15,.006,-.02+.012*i-.02)],[.005,.002],3,'dyed') for i in range(4)]; return m,dict(aod=.06)
@W1('stick',(.08,.1,1.5),'timber','握りだけ艶の出た杖。先は削れて短い')
def _(m): m.tube([(0,.03,-.72),(.01,.035,-.5),(-.008,.03,0),(.006,.026,.5),(0,.02,.72)],[.026,.018,.019,.017,.009],8,'plank',rough=.04); return m,dict(aod=.1)
@W1('stick_2',(.3,.1,1.4),'bark','二股の枝の杖。握りに革')
def _(m): m.tube([(0,.03,-.45),(.012,.035,0),(0,.02,.68)],[.020,.018,.011],8,'bark',rough=.09); [m.tube([(0,.03,-.45),(s*.06,.045,-.56),(s*.09,.05,-.68)],[.017,.014,.010],7,'bark',rough=.09) for s in(-1,1)]; [m.tube([(math.cos(a)*.0225,.032+math.sin(a)*.0225,-.36+.02*k) for a in np.arange(8)/8*2*pi],.010,4,'leather',closed=True) for k in range(5)]; return m,dict(aod=.1)
@W1('tsue',(.1,1.15,.1),'timber','杖。先が斜めに減る。立て掛けて使う')
def _(m): m.tube([(0,0,.004),(.0,.02,0),(.01,.55,.008),(0,1.05,0),(.0,1.14,.0)],[.006,.014,.017,.018,.026],8,'plank',rough=.04); return m,dict(aod=.15)
@W1('crutch',(.2,.1,1.3),'timber','松葉杖。脇当てに布')
def _(m): [m.tube([(s*.075,.03,-.58),(s*.05,.03,-.1),(s*.012,.03,.30)],[.014,.013,.012],7,'plank') for s in(-1,1)]; m.tube([(0,.03,.26),(0,.026,.64)],[.017,.012],8,'plank'); m.tube([(-.06,.03,-.18),(.06,.03,-.18)],.012,7,'plank'); m.tube([(-.10,.035,-.60),(0,.042,-.585),(.10,.035,-.60)],[.026,.032,.026],9,'burlap',rough=.08); return m,dict(aod=.1)
@W1('rope_line',(.3,.35,4.),'thatch','両端が地面へ着き、真ん中が弛む綱。z方向に4m')
def _(m): m.tube([(.07*math.sin(z*2.3),.025+.014*math.sin(z*5)**2,z) for z in np.linspace(-1.95,1.95,22)],.021,6,'thatch',rough=.05); [m.tube([(.07*math.sin(4.5)*s,.025,1.95*s),(.07*math.sin(4.5)*s+.04*(i-1),.008,(1.95+.09)*s)],[.012,.003],4,'thatch') for s in(-1,1) for i in range(3)]; knot(m,(.07*math.sin(-.8),.04,-.35),.055); return m,dict(aod=.12)
@W1('rope_line_k',(3.,1.1,.1),'timber_grey','杭二本に張った縄、3m。真ん中がたるみ、手垢で黒い')
def _(m): [m.tube([(s*1.42,-.25,0),(s*1.44,1.08,0)],[.036,.028],8,'greywood',rough=.08,seed=s+3) for s in(-1,1)]; m.tube(rope((-1.43,.98,0),(1.43,.98,0),.16,13),.013,6,'thatch',rough=.06); [lashing(m,(s*1.435,.98,0),1,.034,.05,3,.010) for s in(-1,1)]; return m,dict(aod=.2)
@W1('rope_ring',(.35,.08,.35),'thatch','内側へほどけた綱の輪')
def _(m): coil(m,.155,.016,2.2,1,seed=3,tail=[(.05,.03,.05),(-.04,.016,.02),(-.07,.014,-.05)]); return m,dict(aod=.08,ang=60)
@W1('rope_coil_2',(.75,.16,.7),'thatch','崩れて片寄った綱の巻き。輪が二つずれている')
def _(m): [m.tube([(math.cos(a)*(.27-.03*k)+x,.022+.036*k+.012*math.sin(a+k),math.sin(a)*(.24-.02*k)+z) for a in np.arange(18)/18*2*pi],.021,6,'thatch',closed=True,rough=.05,seed=k) for k,(x,z) in enumerate(((0,0),(.05,.03),(-.03,.05),(.09,-.05)))]; m.tube([(.30,.06,-.1),(.36,.025,.1),(.30,.022,.28),(.12,.022,.33)],.021,6,'thatch',rough=.05); return m,dict(aod=.15,ang=60)
@W1('musubi',(.4,.35,.35),'thatch','杭に巻く大きな結び目。中は半径7cmの空き')
def _(m): m.tube([(math.cos(a)*.095,.06+.045*a/6.28,math.sin(a)*.095) for a in np.linspace(0,6.28*3.2,40)],.026,7,'thatch',rough=.05); knot(m,(.0,.17,.13),.085); m.tube([(.03,.12,.15),(.10,.05,.18),(.14,.02,.15)],[.026,.026,.028],7,'thatch',rough=.06); return m,dict(aod=.12)
@W1('chain_line',(.25,.3,4.),'iron','張った鎖。z方向に4m。継ぎ目が一つだけ細い')
def _(m): f=lambda z: (.05*math.sin(z*1.7),.05,z); chain(m,[f(z) for z in np.linspace(-2,.5,12)],.050,.015,n=5,sg=8); chain(m,[f(z) for z in np.linspace(.5,.70,3)],.050,.007,n=5,sg=8); chain(m,[f(z) for z in np.linspace(.66,2,8)],.050,.015,n=5,sg=8); return m,dict(aod=.12)
@W1('kai',(.22,.12,2.6),'timber_grey','水かきの片側が欠けた櫂')
def _(m): m.push(Tr(0,.03,-1.28)); L_=2.56; m.tube([(0,0,z) for z in(0,.5,1.,1.4,1.8)],[.024,.021,.026,.025,.024],8,'greywood'); m.push(Rx(pi/2)); m.ext(A([(-.022,L_*.66),(.022,L_*.66),(.085,L_*.78),(.092,L_*.95),(.06,L_),(.012,L_-.005),(-.012,L_-.10),(-.045,L_-.13),(-.05,L_-.24),(-.080,L_*.86),(-.080,L_*.78)]),(),-.010,.010,'greywood',bev=.006); m.S.pop(); m.S.pop(); return m,dict(aod=.12)
@W1('kai_small',(.14,.08,1.3),'timber','子供の丈に切り直した櫂。切り口が新しい')
def _(m): m.push(Tr(0,.025,-.64)); m.tube([(0,0,0),(0,0,.45),(0,0,.85)],[.022,.020,.019],8,'greywood'); m.push(Rx(pi/2)); m.ext(A([(-.018,.80),(.018,.80),(.058,.92),(.064,1.22),(.04,1.28),(-.04,1.28),(-.064,1.22),(-.058,.92)]),(),-.008,.008,'greywood',bev=.005); m.S.pop(); m.tube([(0,0,-.003),(0,0,.004)],.0222,8,'plank'); m.S.pop(); return m,dict(aod=.1)
@W1('wan',(.16,.09,.16),'timber_tar','椀。縁が一か所欠ける')
def _(m): bowl(m,(0,0,0),1.,1,'tarwood',lambda a: .078-.026*math.exp(-((a-1.2)/.22)**2),1); return m,dict(aod=.08,ang=50)
@W1('wan_2',(.17,.1,.17),'timber','木地の椀。傾いて、中に塩が乾く')
def _(m): m.push(Rz(.22),Tr(0,.012,0)); bowl(m,(0,0,0),1.05,1,'plank'); m.push(Tr(0,.022,0)); mound(m,.050,.050,.008,'salt',2,12,3); m.S.pop(); m.S.pop(); return m,dict(aod=.08,ang=50)
@W1('wan_small',(.12,.07,.12),'timber','子供の椀。縁に歯の跡')
def _(m): bowl(m,(0,0,0),.72,1,'plank',lambda a: .078-.012*max(0,math.sin(a*14))*(abs(a-2.)<.5)); return m,dict(aod=.06,ang=50)
@W1('wan_fuse',(.36,.1,.2),'timber_tar','伏せた椀二つ。間は指一本ぶん')
def _(m): bowl(m,(-.088,0,0),1.,0,'tarwood'); bowl(m,(.088,0,.01),1.,0,'tarwood'); return m,dict(aod=.08,ang=50)
@W1('wan_shiro',(.13,.07,.13),'shell','白い椀。乾いた水の輪')
def _(m): bowl(m,(0,0,0),.84,1,'shell'); return m,dict(aod=.08,ang=50)
@W1('sara',(.24,.04,.24),'clay','欠けた皿')
def _(m): pot(m,[(0,.004),(.055,0),(.058,.008),(.10,.018),(.118,.032)],18,'clay',.006,cut=lambda a: .032-.020*math.exp(-((a-4.)/.25)**2)); return m,dict(aod=.06,ang=50)
def lampf(m,crush=0,glass=(1,),base=.0,lid=0):
    b=.085; m.box((0,.018,0),(.10,.018,.10),'iron',ch=.006); [m.beam((sx*b,.03,sz*b),(sx*b+crush*.05*(sx>0),.25,sz*b),.012,.012,'iron') for sx in(-1,1) for sz in(-1,1)]; m.box((crush*.02,.262,0),(.104,.012,.104),'iron',ch=.004); m.push(Tr(crush*.02,.274,0),Rz(-crush*.18)); m.lathe([(.135,0),(.06,.062),(.05,.09),(0,.094)],4,'iron',a0=pi/4,a1=pi/4+2*pi); handle(m,(0,.075,0),.06,.055,.005,'iron',n=7); m.S.pop()
    for k in glass: m.push(Ry(k*pi/2),Tr(0,.14,b)); m.box((0,0,0),(.074,.105,.0015),'ice'); m.S.pop()
    m.lathe([(.03,.036),(.032,.056),(0,.058)],10,'iron'); m.tube([(0,.055,0),(.004,.078,0)],.003,4,'tarwood')
@W1('lamp_hand',(.26,.42,.26),'iron','手提げ灯。硝子は一面だけ残る。灯は消えている',light=[0,.12,0])
def _(m): lampf(m); return m,dict(aod=.15)
@W1('lamp_broken',(.5,.25,.4),'iron','枠が潰れ、硝子が前へ散った灯')
def _(m): m.push(Tr(-.1,.10,-.04),Ry(.4),Rz(pi/2-.10),Tr(0,-.14,0)); lampf(m,1,()); m.S.pop(); r=rng(4); [m.push(Tr(r.uniform(-.0,.22),.004,r.uniform(.02,.18)),Ry(r.uniform(0,6))) and (m.push(Rx(pi/2)),m.ext(A([(-.02,-.015),(.025*r.uniform(.6,1.4),-.012),(.0,.03*r.uniform(.6,1.4))]),(),-.0015,.0015,'ice'),m.S.pop(),m.S.pop()) for i in range(11)]; return m,dict(aod=.12)
@W1('nomi',(.35,.05,.3),'iron','柄の頭の潰れた鑿二本と木槌')
def _(m):
    for x,a,l in((-.10,.10,.24),(-.03,-.06,.21)): m.push(Tr(x,.016,0),Ry(a)); m.tube([(0,0,-l*.5),(0,0,-l*.48),(0,0,-.02)],[.016,.013,.010],8,'plank'); m.tube([(0,0,-.02),(0,0,.05),(0,-.004,l*.5)],[.007,.008,.010],5,'iron',flat=.5,up=(0,1,0)); m.S.pop()
    m.push(Tr(.09,.028,.0),Ry(.3)); haft(m,(0,0,-.13),(0,0,.10),.011); m.box((0,0,.10),(.052,.027,.027),'plank',ch=.006); m.S.pop(); return m,dict(aod=.08)
@W1('nomi_2',(.3,.06,.3),'iron','石に立て掛けた鑿一本と、欠けた石片')
def _(m): pebble(m,(-.03,.03,0),.055,3,'stone'); m.push(Tr(.05,.035,.02),Ry(.7),Rz(.42)); m.tube([(-.13,0,0),(-.01,0,0)],[.015,.010],8,'plank'); m.tube([(-.01,0,0),(.12,0,0)],[.007,.009],5,'iron'); m.S.pop(); r=rng(2); [pebble(m,(r.uniform(-.12,.13),.008,r.uniform(-.12,.12)),r.uniform(.010,.02),i,'stone') for i in range(8)]; return m,dict(aod=.08)
@W1('stone_row',(2.4,.14,.35),'rock','拳ほどの石を九つ、間を揃えて並べる。端の一つだけ離れる')
def _(m): r=rng(5); [pebble(m,(-1.12+.235*i+(.24 if i==8 else 0),.045,r.uniform(-.015,.015)+(.08 if i==8 else 0)),r.uniform(.062,.078),i+3) for i in range(9)]; return m,dict(aod=.12,ang=55)
@W1('bed',(.95,.35,1.9),'burlap','藁の敷物と掛け布。人の形に窪み、片側だけ擦れる')
def _(m): r=rng(6); quilt(m,.88,1.82,.15,'thatch',1,((-.06,0),)); m.sheet(lambda u,v: A([-.47+.92*u+.02*math.sin(v*9),.165-.055*math.exp(-((-.47+.92*u+.06)/.19)**2)+.014*math.sin(u*17+v*8)+.012*math.sin(v*21)-.12*max(0,abs(u-.5)*2-.88)*5,-.32+1.22*v+.05*math.sin(u*3)]),12,12,'burlap',.014,lambda u,v: not(u>.8 and v<.18)); m.push(Tr(-.04,.16,-.72)); m.box((0,.03,0),(.22,.045,.12),'linen',ch=.04,j=.01); m.S.pop(); straw(m,(0,.05,0),.5,.95,36,r,.24,.05); return m,dict(aod=.25,ang=70)
@W1('bed_small',(.7,.3,1.2),'linen','子供の寝床。掛け布が半分めくれる')
def _(m): quilt(m,.62,1.14,.13,'thatch',2,((0,-.03),)); m.sheet(lambda u,v: A([-.31+.60*u*(1-.35*v*(v>.0)),.15+.012*math.sin(u*15+v*9)+.09*math.sin(min(1,(1-v)*2.5)*pi)*(v>.6)*.6-.03*math.exp(-((u-.5)/.25)**2),-.05+.60*v-.0]),9,9,'dyed',.014); m.box((0,.15,-.46),(.15,.035,.085),'linen',ch=.03,j=.008); return m,dict(aod=.25,ang=70)
@W1('bed_double',(1.5,.35,1.9),'burlap','二人ぶんの窪みのある寝床。片方が深い')
def _(m): r=rng(8); quilt(m,1.42,1.84,.17,'burlap',3,((-.33,.0),(.34,.05)),nu=14); [m.box((x,.17,-.74),(.23,.045,.12),'linen',ch=.04,j=.012,ry=a) for x,a in((-.33,.05),(.34,-.12))]; straw(m,(0,.03,0),.76,.95,36,r,.24,.04); return m,dict(aod=.25,ang=70)
@W1('wara',(1.,.18,1.7),'thatch','人の形に窪んだ藁')
def _(m): r=rng(9); quilt(m,.86,1.55,.13,'thatch',4,((0,.0),)); straw(m,(0,.05,0),.5,.85,130,r,.28,.05); return m,dict(aod=.2,ang=70)
@W1('hay',(.9,.5,.7),'thatch','草の束。真ん中を縄で括る')
def _(m): r=rng(10); m.push(Tr(0,.21,0),Rz(pi/2),Tr(0,-.42,0)); sheaf(m,.86,.17,r,34); m.S.pop(); return m,dict(aod=.25,ang=60)
@W1('warataba',(.6,.35,1.),'thatch','藁束。二か所で括り、端が広がる')
def _(m): r=rng(11); m.push(Tr(0,.16,-.5),Rx(pi/2)); sheaf(m,.98,.15,r,30); m.S.pop(); m.push(Tr(.18,.09,.5),Ry(pi+.15),Rx(pi/2)); sheaf(m,.95,.085,r,18); m.S.pop(); return m,dict(aod=.25,ang=60)
@W1('kago',(.55,.5,.55),'thatch','背負い籠。片紐が切れて結び直してある',col=[C(0,0,.22,.45)])
def _(m): bask(m,[(.17,0),(.19,.02),(.215,.2),(.24,.44)],16,9); m.tube([(-.10,.40,.235),(-.13,.28,.33),(-.12,.12,.27),(-.10,.06,.205)],.011,5,'leather',flat=.5); m.tube([(.10,.40,.235),(.14,.30,.33),(.15,.24,.32)],.011,5,'leather',flat=.5); knot(m,(.15,.225,.315),.026,'thatch'); m.tube([(.15,.21,.31),(.13,.12,.27),(.10,.06,.205)],.008,5,'thatch'); return m,dict(aod=.2,ang=50)
@W1('uo_kago',(.5,.6,.5),'thatch','口の狭い魚籠。底に編み字の模様',col=[C(0,0,.2,.5)])
def _(m): bask(m,[(.17,0),(.21,.05),(.225,.18),(.19,.34),(.11,.44),(.10,.50),(.125,.55)],16,10); m.tube([(-.11,.50,0),(-.20,.54,.10),(-.22,.38,.20),(-.16,.20,.20)],.008,5,'thatch'); return m,dict(aod=.2,ang=50)
@W1('basket',(.6,.3,.45),'thatch','浅い笊。縁が一か所抜ける')
def _(m): m.push(Tr(0,.0,0),Sc(1.25,1,.95)); m.lathe([(0,.0),(.12,.004),(.19,.05),(.225,.14)],18,'thatch'); m.lathe([(.215,.14),(.18,.058),(.11,.014),(0,.01)],18,'thatch'); [m.tube([(math.cos(a)*(R+.004),y,math.sin(a)*(R+.004)) for a in np.arange(18)/18*2*pi],.006,4,'thatch',closed=True) for R,y in((.15,.024),(.19,.055),(.21,.10))]; m.tube([(math.cos(a)*.226,.145,math.sin(a)*.226) for a in np.linspace(.5,5.9,18)],.013,5,'thatch',rough=.08); m.S.pop(); [m.tube([(math.cos(a)*.28,.14,math.sin(a)*.21),(math.cos(a)*(.30+.02*i),.17+.02*i,math.sin(a)*(.22+.01*i))],[.005,.002],3,'thatch') for i,a in enumerate((-.3,-.1,.1,.3))]; return m,dict(aod=.15,ang=55)
@W1('flower_shell',(.35,.1,.35),'shell','貝を花の形に置いた手向け。中心は小さな巻貝')
def _(m): [m.push(Ry(k*pi/4),Tr(0,.006,.085),Rx(-.10),Sc(.062)) and (cockle(m,1.),m.S.pop()) for k in range(8)]; m.push(Tr(0,.02,0),Rz(.4)); m.scan('lambis',(.085,.040,.05),near=1); m.S.pop(); return m,dict(aod=.06,ang=50)
@W1('shell_row',(1.1,.07,.3),'shell','大きさの順に並べた貝。途中で一つ抜ける')
def _(m): r=rng(3); [ (m.push(Tr(-.50+.098*k,.004,r.uniform(-.008,.008)),Ry(r.uniform(-.1,.1)),Sc(.030+.0045*k)),cockle(m,1.,n=9),m.S.pop()) for k in range(11) if k!=6]; return m,dict(aod=.05,ang=50)
@W1('fuda_bundle',(.4,.12,.3),'timber','紐を通した名札の束。表と裏が混じる')
def _(m): r=rng(13); [(m.push(Tr(-.15+.026*i,.018+.007*(i%3),r.uniform(-.02,.02)),Ry(r.uniform(-.35,.35)),Rz(.30)),m.box((0,0,0),(.030,.0035,.075),'plank' if i%3 else 'greywood',ch=.0015),m.S.pop()) for i in range(12)]; m.tube([(-.19,.02,-.06),(-.05,.055,-.062),(.10,.055,-.055),(.17,.01,-.02),(.18,.006,.09),(.12,.006,.13)],.0035,4,'thatch'); return m,dict(aod=.08)
@W1('oil_jar',(.3,.42,.3),'clay_dark','口の欠けた油壺。片側へ垂れた筋',col=[C(0,0,.13,.38)])
def _(m): pot(m,[(0,0),(.075,0),(.09,.015),(.135,.13),(.135,.21),(.09,.30),(.045,.335),(.042,.375),(.062,.395)],18,'clay_dark'); m.tube([(.045,.392,.03),(.052,.34,.03),(.105,.28,.05),(.135,.19,.055),(.128,.10,.05)],[.012,.010,.011,.010,.013],5,'tarwood',flat=.5); return m,dict(aod=.15,ang=52)
@W1('tsubo',(.45,.6,.45),'clay','割れていない壺',col=[C(0,0,.2,.55)])
def _(m): pot(m,[(0,0),(.11,0),(.13,.02),(.20,.20),(.21,.33),(.16,.45),(.085,.51),(.08,.55),(.105,.585)],20,'clay'); [m.tube([(math.cos(a)*(R+.003),y,math.sin(a)*(R+.003)) for a in np.arange(20)/20*2*pi],.0045,4,'clay_dark',closed=True) for R,y in((.21,.34),(.205,.37))]; return m,dict(aod=.2,ang=52)
@W1('ningyo',(.18,.3,.12),'linen','布の人形。片目が貝の釦。座らせてある')
def _(m): m.push(Tr(0,.0,-.02),Rx(-.10)); m.tube([(0,.0,0),(0,.05,0),(0,.12,0),(0,.16,0)],[.045,.050,.038,.018],9,'dyed',flat=.8); egg(m,(0,.205,.004),.047,.052,.042,'linen'); [m.tube([(s*.035,.135,0),(s*.075,.09,.02),(s*.080,.05,.035)],[.014,.015,.016],6,'linen') for s in(-1,1)]; [m.tube([(s*.022,.02,.01),(s*.032,.018,.07),(s*.034,.02,.115)],[.019,.019,.018],7,'linen') for s in(-1,1)]; m.push(Tr(.017,.212,.045),Rx(pi/2)); m.lathe([(.008,0),(.007,.003),(0,.0035)],8,'shell'); m.S.pop(); m.push(Tr(-.017,.212,.045)); [m.box((0,0,0),(.007,.0012,.001),'tarwood',rz=a) for a in(.8,-.8)]; m.S.pop(); [m.tube([(.02*math.cos(i*1.),.252-.004*i,-.01),(.042*math.cos(i),.235,-.02+.03*math.sin(i)),(.05*math.cos(i),.19,.01+.03*math.sin(i))],.005,4,'thatch') for i in range(7)]; m.S.pop(); return m,dict(aod=.08,ang=65)
def blade_(m,o,t,mat='iron',b=.0): m.ext(A(o),(),-t/2,t/2,mat,bev=b)
@W1('shovel',(.3,.14,1.4),'iron','刃の角が丸い鋤。寝かせてある')
def _(m): m.push(Tr(0,.03,0),Rx(pi/2)); haft(m,(0,-.68,0),(0,.30,0),.017); m.tube([(-.055,-.68,0),(.055,-.68,0)],.015,7,'plank'); m.ext(A([(-.09,.28),(.09,.28),(.105,.55),(.07,.66),(0,.69),(-.07,.66),(-.105,.55)]),(),-.006,.008,'iron',bev=.004); m.tube([(0,.20,0),(0,.34,-.008)],[.023,.020],8,'iron'); m.S.pop(); return m,dict(aod=.1)
@W1('shovel_k',(.24,1.25,.16),'iron','立てた円匙。先が片減り')
def _(m): haft(m,(0,1.20,0),(0,.30,0),.017); m.tube([(-.055,1.22,0),(.055,1.22,0)],.015,7,'plank'); m.ext(A([(-.10,.32),(-.105,.12),(-.06,.02),(.0,-.02),(.05,.05),(.095,.13),(.10,.32)]),(),-.006,.008,'iron',bev=.004); m.tube([(0,.24,-.006),(0,.42,0)],[.020,.023],8,'iron'); return m,dict(aod=.15)
def hoe(m,mat='iron',wear=1): haft(m,(0,0,-.66),(0,0,.60),.016); m.push(Tr(0,.0,.60)); m.tube([(0,0,-.035),(0,0,.035)],.026,8,'iron'); m.push(Rx(-.35)); m.ext(A([(-.075,-.02),(.075,-.02),(.085,-.18+.06*wear),(.01,-.21+.05*wear),(-.08,-.21)][::-1]),(),-.004,.006,'iron',bev=.003); m.S.pop(); m.S.pop()
@W1('kuwa',(.35,.14,1.4),'iron','刃が半分に減った鍬。寝かせてある')
def _(m): m.push(Tr(0,.045,0),Rz(1.35)); hoe(m); m.S.pop(); return m,dict(aod=.1)
@W1('kuwa_k',(.26,1.35,.2),'iron','立てた鍬。刃が片減り、柄は手の所だけ細る')
def _(m): m.push(Tr(0,.66,0),Rx(pi/2)); hoe(m); m.S.pop(); return m,dict(aod=.15)
@W1('omocha_kuwa',(.12,.4,.1),'timber','子どもの丈の木の鍬')
def _(m): haft(m,(0,.40,0),(0,.02,0),.010); m.push(Tr(0,.035,0),Rx(.35)); m.box((0,-.0,.04),(.05,.006,.05),'plank',ch=.002); m.S.pop(); return m,dict(aod=.1)
def hammer(m,L_=.38,h=(.05,.021,.021),mat='iron',mush=1): haft(m,(0,0,-L_/2),(0,0,L_/2-.02),.012); m.push(Tr(0,0,L_/2-.03),Rz(pi/2)); m.lathe([(0,-h[0]),(h[1]*1.2,-h[0]),(h[1]*1.28,-h[0]*.86),(h[1],-h[0]*.6),(h[1],h[0]*.5),(h[1]*.8,h[0]),(0,h[0])],8,mat); m.S.pop()
@W1('kanaduchi',(.3,.1,.42),'iron','片面だけ潰れた鎚。釘が一本添う')
def _(m): m.push(Tr(0,.028,0),Ry(.15)); hammer(m); m.S.pop(); m.tube([(.09,.008,-.08),(.10,.008,.0)],.003,5,'iron'); m.push(Tr(.09,.008,-.08)); egg(m,(0,0,0),.007,.007,.002,'iron',7,4); m.S.pop(); return m,dict(aod=.08)
@W1('kizuchi',(.34,.12,.14),'timber','木槌。打つ面だけ潰れて広い')
def _(m): m.push(Tr(0,.055,0),Ry(pi/2)); haft(m,(0,0,-.17),(0,0,.10),.013); m.push(Tr(0,0,.11),Rz(pi/2)); m.lathe([(0,-.075),(.056,-.075),(.058,-.062),(.046,-.04),(.046,.05),(.052,.072),(0,.075)],11,'plank',wob=.03); m.S.pop(); m.S.pop(); return m,dict(aod=.08)
@W1('soil_mound',(1.6,.5,1.2),'peat','掘り上げた土の山。鋤の面が残る')
def _(m): r=rng(14); m.push(Tr(0,-.03,0)); mound(m,.74,.55,.46,'peat',9,24,6); m.S.pop(); [m.box((r.uniform(-.45,.45),.10+.12*r.random(),r.uniform(-.3,.35)),(r.uniform(.06,.12),r.uniform(.04,.07),r.uniform(.05,.10)),'peat',ch=.02,j=.02,ry=r.uniform(0,3),rx=r.uniform(-.5,.5),seed=i) for i in range(9)]; [pebble(m,(r.uniform(-.7,.7),.02,r.uniform(-.55,.55)),r.uniform(.02,.05),i) for i in range(8)]; return m,dict(aod=.3,ang=48)
def boat_toy_(m):
    m.push(Tr(0,.004,0),Rx(.12)); V=[];F=[]; xs=[-.15,-.12,-.05,.05,.12,.155]; w=[.02,.040,.046,.044,.028,.003]; n=7
    for x,q in zip(xs,w):
        up=.012*(abs(x)/.15)**2
        for j in range(n): a=pi+pi*j/(n-1); V.append((x,.040+up+math.sin(a)*.036,math.cos(a)*q))
        for j in range(n): a=2*pi-pi*j/(n-1); V.append((x,.040+up+math.sin(a)*.022,math.cos(a)*q*.72))
    N=2*n
    for i in range(5):
        for k in range(N): p,q=i*N+k,i*N+(k+1)%N; F+=[(p,q,q+N),(p,q+N,p+N)]
    for b,g in((0,0),(5*N,1)):
        for k in range(n-1): f=[(b+k,b+k+1,b+N-1-k-1),(b+k,b+N-1-k-1,b+N-1-k)]; F+=[t[::-1] if g==0 else t for t in f]
    m.add(V,F,'plank',g=0); m.tube([(.02,.02,0),(.02,.155,0)],.0035,5,'plank'); m.sheet(lambda u,v: A([.02-.075*u*(1-.3*v),.15-.09*v-.01*u,.012*math.sin(u*3+v)]),4,4,'dyed',.0025,lambda u,v: u+.2*v<1.05); m.S.pop()
@W1('boat_toy',(.32,.16,.12),'timber','手彫りの玩具の舟。帆は布の端')
def _(m): boat_toy_(m); return m,dict(aod=.06)
@W1('tansu',(1.2,.6,.55),'timber_tar','長持。蓋に布の擦れ、担ぎ棒の金具',col=[B(0,0,.58,.26,.55)])
def _(m): r=rng(15); m.gs=.9; kiko(m,1.12,.50,.48,r,'x',3,mat='tarwood',bat=False); lidp(m,1.12,.48,r,.515,.022,'tarwood'); [m.box((sx*.565,.26,sz*.225),(.012,.25,.030),'iron',ch=.003) for sx in(-1,1) for sz in(-1,1)]; [(m.box((x,.26,.246),(.028,.235,.005),'iron',ch=.002),nails(m,[(x,y,.251) for y in(.06,.2,.34,.46)],.007)) for x in(-.36,.36)]; [m.tube([(s*.575,.36,-.07),(s*.60,.30,-.06),(s*.60,.30,.06),(s*.575,.36,.07)],.009,6,'iron') for s in(-1,1)]; m.box((0,.47,.252),(.045,.045,.007),'iron',ch=.003); return m,dict(aod=.25)
@W1('plank_stack',(2.2,.5,.8),'timber','棺の長さに揃えた板の山。切り口が海側へ揃う',col=[B(0,0,1.05,.38,.4)])
def _(m): r=rng(16); [m.beam((x,.03,-.36),(x,.03,.36),.07,.06,'greywood') for x in(-.75,.75)]; [m.box((1.05-1.05+r.uniform(-.008,.008)-(.10 if (k,i)==(5,1) else 0),.078+.045*k,-.26+.26*i+r.uniform(-.012,.012)),(1.05,.0205,.122),'plank' if (i+k)%4 else 'greywood',ch=.004,j=.004,ry=r.uniform(-.006,.006)+(.05 if k==8 else 0),seed=i+k*3) for k in range(9) for i in range(3 if k<7 else 2)]; return m,dict(aod=.3)
@W1('plank_stack_k',(1.,.4,2.4),'timber_grey','積んだ板。間に桟を挟んで乾かす。z方向',col=[B(0,0,.48,1.15,.36)])
def _(m):
    r=rng(17); y=.03
    for k in range(4): [m.beam((-.46,y,z),(.46,y,z),.04,.03,'plank') for z in(-.9,0,.9)]; y+=.032; [m.box((-.34+.225*i+r.uniform(-.01,.01),y,r.uniform(-.05,.05)),(.10,.017,1.12),'greywood',ch=.004,j=.004,seed=k*4+i,ry=r.uniform(-.006,.006)) for i in range(4 if k<3 else 2)]; y+=.032
    return m,dict(aod=.3)
@W1('plank_single',(.35,.1,2.2),'timber_grey','一枚の渡り板。割れ目が斜めに走る')
def _(m): m.push(Rx(pi/2)); [m.ext(A(o),(),-.045+dz,-.010+dz,'greywood',bev=.005) for o,dz in(([(-.16,-1.08),(.16,-1.08),(.155,.35),(.02,-.10),(-.05,-.22),(-.16,-.40)],0),([(-.16,-.38),(-.055,-.20),(.01,-.08),(.155,.38),(.16,1.08),(-.15,1.08)],-.008))]; m.S.pop(); return m,dict(aod=.12)
@W1('pot',(.4,.4,.4),'iron','煤の付いた小鍋。吊り手が倒れる',col=[C(0,0,.17,.26)])
def _(m): pot(m,[(0,.02),(.09,.0),(.14,.04),(.165,.11),(.155,.18),(.17,.205)],20,'iron',.007); [m.tube([(math.cos(a)*.10,.0,math.sin(a)*.10),(math.cos(a)*.11,.04,math.sin(a)*.11)],.013,6,'iron') for a in(.5,2.6,4.7)]; m.tube([(-.165,.185,0),(-.16,.225,.09),(-.08,.235,.17),(.08,.235,.17),(.16,.225,.09),(.165,.185,0)],.006,6,'iron'); return m,dict(aod=.15,ang=50)
@W1('pot_big',(1.1,.8,1.1),'iron','大鍋。底に指ほどの穴。石に載せて傾く',col=[C(0,0,.48,.65)])
def _(m): r=rng(18); m.push(Tr(0,.13,0),Rz(.12)); pot(m,[(.02,.0),(.16,.012),(.32,.08),(.43,.24),(.46,.42),(.44,.52),(.48,.56)],26,'iron',.014); [m.tube([(s*.45,.44,-.07),(s*.52,.46,-.05),(s*.52,.46,.05),(s*.45,.44,.07)],.015,7,'iron') for s in(-1,1)]; m.S.pop(); [pebble(m,(math.cos(a)*.30,.05,math.sin(a)*.30),.10,int(a*9),'rock',(1,.9,1)) for a in(.3,1.9,3.4,4.9)]; return m,dict(aod=.3,ang=50)
def tnail(m,p,a,b,l=.07): x,z=p; m.tube([(x,.004,z),(x+l*.5*math.cos(a),.005+b,z+l*.5*math.sin(a)),(x+l*math.cos(a+b*30),.004,z+l*math.sin(a+b*30))],[.0035,.003,.001],4,'iron'); egg(m,(x,.005,z),.007,.004,.007,'iron',6,4)
@W1('kugi',(.4,.05,.3),'iron','打ち損じて曲がった釘七本')
def _(m): r=rng(19); [tnail(m,(r.uniform(-.16,.14),r.uniform(-.12,.12)),r.uniform(0,6.28),r.uniform(.004,.03),r.uniform(.07,.10)) for i in range(7)]; return m,dict(aod=.04)
@W1('kugi_bag',(.22,.2,.16),'leather','釘袋。口から三本のぞく')
def _(m): sack(m,.18,.13,.17,3,'leather',.05,True); [m.tube([(x,.10,0),(x*1.5,.205,z)],.0032,4,'iron') or egg(m,(x*1.5,.206,z),.007,.003,.007,'iron',6,4) for x,z in((-.02,.01),(.01,-.01),(.03,.015))]; return m,dict(aod=.08,ang=60)
@W1('kugi_bako',(.36,.16,.24),'timber','釘の箱。三つに仕切り、一つは空')
def _(m): r=rng(20); kiko(m,.34,.12,.22,r,'off',1,th=.010,bat=False); [m.box((x,.06,0),(.004,.045,.10),'plank') for x in(-.055,.055)]; [m.tube([(x+r.uniform(-.04,.04),.03+.010*(i%4),r.uniform(-.06,.06)),(x+r.uniform(-.04,.04),.035+.012*(i%4),r.uniform(-.06,.06))],.003,4,'iron') for x in(-.11,0) for i in range(12)]; return m,dict(aod=.08)
@W1('fumidai',(.5,.35,.35),'timber','踏み台。片側の縁だけ減る',col=[B(0,0,.22,.15,.3)])
def _(m): m.box((0,.30,0),(.24,.020,.16),'plank',ch=.007,j=.006); [m.push(Tr(s*.18,0,0),Ry(pi/2)) and (m.ext(A([(-.15,0),(-.06,0),(0,.07),(.06,0),(.15,0),(.125,.28),(-.125,.28)]),(),-.013,.013,'plank',bev=.004),m.S.pop()) for s in(-1,1)]; m.box((0,.16,0),(.18,.03,.010),'plank'); return m,dict(aod=.2)
@W1('shavings',(1.1,.06,.9),'timber','鉋屑。丸まった物だけ')
def _(m):
    r=rng(21)
    for i in range(34): x,z=r.normal(0,.22),r.normal(0,.18); a=r.uniform(0,6); R=r.uniform(.010,.022); W=r.uniform(.012,.02); t=np.linspace(0,r.uniform(4,8),9); m.sheet(lambda u,v: (lambda q: A([x+math.cos(a)*(R*(1+.06*q)*math.cos(q)+.004*q)-math.sin(a)*(v-.5)*2*W,.004+R*(1+math.sin(q)),z+math.sin(a)*(R*(1+.06*q)*math.cos(q)+.004*q)+math.cos(a)*(v-.5)*2*W]))(t[-1]*u),8,1,'plank',.0015)
    return m,dict(aod=.06,ang=80)
@W1('sawhorse',(1.2,.7,.6),'timber_grey','作業馬。上の面に鋸の筋',col=[B(0,0,.55,.2,.62)])
def _(m): m.beam((-.56,.62,0),(.56,.62,0),.10,.09,'greywood',ch=.008,j=.004); [m.beam((sx*.50,0,sz*.25),(sx*.38,.60,sz*.045),.055,.045,'greywood',ch=.004) for sx in(-1,1) for sz in(-1,1)]; [m.beam((sx*.455,.25,-.16),(sx*.455,.25,.16),.04,.025,'greywood') for sx in(-1,1)]; r=rng(3); [m.box((r.uniform(-.4,.4),.666,0),(.0022,.002,.048),'tarwood',ry=r.uniform(-.2,.2)) for i in range(9)]; return m,dict(aod=.3)
@W1('mooring_post',(.3,1.1,.3),'timber_grey','綱で溝の付いた杭。縁に藤壺',col=[C(0,0,.14,1.05)])
def _(m): m.lathe([(.125,-.5),(.125,.0),(.122,.60),(.115,.66),(.095,.70),(.094,.80),(.112,.85),(.115,.95),(.095,1.06),(0,1.08)],12,'greywood',wob=.05,seed=3); r=rng(22); [barna(m,(math.cos(a)*.122,y,math.sin(a)*.122),(math.cos(a),.1,math.sin(a)),r.uniform(.010,.022),r) for a,y in zip(r.uniform(0,6.28,26),r.uniform(.05,.42,26))]; return m,dict(aod=.3)
def shirt(m,x0,y0,w,h,mat,seed,arms=(-1,1),L_=1.):
    r=rng(seed); m.sheet(lambda u,v: A([x0+(u-.5)*w*(1+.16*v)+.010*math.sin(v*11+seed),y0-h*v-.018*math.sin(u*pi),.016*math.sin(u*15+v*3+seed)*(.4+v)]),8,8,mat,.008,lambda u,v: not(v<.10 and .38<u<.62) and v<.94+.06*math.sin(u*13+seed))
    for s in arms: m.sheet(lambda u,v: A([x0+s*(w*.46+.16*w*u+(v-.5)*w*.26*(1-.2*u)),y0-.02-h*.50*u*L_-.02*math.sin(v*pi)*0-(v-.5)*s*0,.02*math.sin(u*8+seed)+.018*math.sin(v*pi)]),6,3,mat,.010)
@W1('clothesline',(2.4,1.7,.3),'timber_grey','紐に掛けた服三枚。背の順',col=[C(-1.12,0,.06,1.6),C(1.12,0,.06,1.6)])
def _(m): [m.tube([(s*1.14,-.3,0),(s*1.12,1.66,.02)],[.034,.027],8,'greywood',rough=.08,seed=s+22) for s in(-1,1)]; m.tube(rope((-1.12,1.60,0),(1.12,1.60,0),.08,11),.006,5,'thatch'); shirt(m,-.66,1.56,.48,.78,'burlap',1); shirt(m,.02,1.525,.42,.62,'dyed',2); shirt(m,.62,1.55,.30,.42,'linen',3); [m.box((x,1.55,0),(.008,.03,.012),'plank',ch=.002) for x in(-.84,-.48,-.14,.18,.51,.73)]; return m,dict(aod=.35,ang=65)
@W1('monohoshi',(4.,2.,.3),'bark','物干し竿。同じ背丈の服が六枚と小さい一枚',col=[C(-1.9,0,.06,1.9),C(1.9,0,.06,1.9)])
def _(m): [m.tube([(s*1.9,-.3,0),(s*1.88,1.85,0),(s*1.9,2.0,.05)],[.036,.028,.02],8,'bark',rough=.08,seed=s+12) for s in(-1,1)]; m.tube([(-2.0,1.86,0),(0,1.83,0),(2.0,1.86,0)],.018,8,'bark',rough=.05); [shirt(m,-1.55+.52*i,1.83,.36,.70,('linen','burlap','linen','dyed','linen','burlap')[i],i+3) for i in range(6)]; shirt(m,1.56,1.84,.24,.34,'dyed',11); return m,dict(aod=.4,ang=65)
@W1('net_mend',(1.2,.5,.8),'thatch','膝に載せる形の網。針が刺さったまま')
def _(m):
    top=lambda x,z: .02+.36*max(0,1-(x/.55)**2)*max(0,1-(z/.42)**2)**.5*(.7+.3*math.sin(x*6)); n=15
    for d in(-1,1):
        for i in range(-n,n): 
            q=[(x,top(x,z),z) for t in np.linspace(0,1,14) for x in(-.56+1.12*t,) for z in(.085*i+d*x*.7,) if abs(z)<.36-.05*math.sin(x*9)]
            if len(q)>2: m.tube(q,.0032,3,'thatch',cap=False)
    m.box((.10,top(.10,.12)+.012,.12),(.075,.003,.011),'plank',ry=.5,rz=.2,ch=.002); m.tube([(.17,top(.17,.08),.08),(.28,.12,.2),(.42,.02,.34)],.003,3,'thatch'); [m.push(Tr(x,top(x,-.3)+.02,-.3),Rz(1.4)) and (m.lathe([(.007,-.04),(.028,-.036),(.032,0),(.028,.036),(.007,.04)],8,'plank'),m.S.pop()) for x in(-.3,0,.3)]; return m,dict(aod=.2,ang=60)
@W1('height_post',(.2,1.8,.2),'timber_grey','背の印が二列。小さい方は五本で止まる',col=[C(0,0,.1,1.75)])
def _(m): m.beam((0,-.3,0),(0,1.78,0),.14,.14,'greywood',ch=.012); r=rng(3); [m.box((-.03,y,.071),(.026,.0035,.003),'tarwood',rz=r.uniform(-.08,.08)) for y in np.cumsum([.62]+[.09,.085,.08,.07,.07,.06,.05,.05,.04,.03])]; [m.box((.035,y,.071),(.022,.0035,.003),'tarwood',rz=r.uniform(-.08,.08)) for y in(.52,.60,.67,.75,.82)]; return m,dict(aod=.25)
@W1('tally_post',(.25,1.7,.25),'timber','数の刻みを重ねた柱。一つ削り取ってある',col=[C(0,0,.11,1.65)])
def _(m): m.tube([(0,-.3,0),(.01,.8,0),(0,1.66,0)],[.10,.092,.085],10,'plank',rough=.04); [m.box((-.045+.030*(i%4),.72+.075*(i//4),.088),(.004,.026,.006),'tarwood',rz=.12*(1 if i%2 else -.4)) for i in range(39) if i not in(17,)]; m.box((-.015,1.02,.085),(.022,.036,.010),'greywood',ch=.006); return m,dict(aod=.25)
@W1('rope_rack',(2.2,1.7,.3),'timber_grey','十三本の釘に十二本の綱',col=[B(0,0,1.05,.08,1.6)])
def _(m):
    r=rng(24); [m.beam((s*1.0,-.3,0),(s*1.0,1.65,0),.09,.09,'greywood',ch=.008) for s in(-1,1)]; m.box((0,1.50,.02),(1.08,.07,.018),'greywood',ch=.006,j=.004)
    for i in range(13):
        x=-.96+.16*i; m.tube([(x,1.50,.03),(x,1.515,.09),(x,1.535,.10)],.006,5,'iron')
        if i==8: continue
        L_=r.uniform(.34,.55); m.tube([(x+.040*math.sin(t)*(1+.1*math.sin(t*3)),1.52-L_/2+L_/2*math.cos(t),.075+.022*math.sin(t*.5+i)) for t in np.linspace(0,2*pi*2,22)],.010+.004*(i%3),5,'thatch',rough=.05,seed=i)
    return m,dict(aod=.3)
@W1('bell_rope',(.12,2.2,.12),'thatch','二つの高さで擦れた鐘の綱。上から下がる')
def _(m): m.tube([(0,2.2,0),(0,1.52,0),(.004,1.40,0),(.006,1.28,0),(0,1.15,0),(0,.92,0),(.003,.82,0),(0,.72,0),(0,.35,0)],[.020,.020,.014,.014,.020,.020,.0145,.020,.020],8,'thatch',rough=.04); knot(m,(0,.32,0),.055); [m.tube([(0,.28,0),(.02*math.cos(i),.20,.02*math.sin(i)),(.03*math.cos(i),.12,.03*math.sin(i))],[.008,.006,.002],4,'thatch') for i in range(6)]; return m,dict(aod=.15)
def cwheel(m,R=.55,miss=(),brk=()):
    """荷車の車輪。xz 面に寝る"""
    n=12
    for i in range(6): a0,a1=2*pi*i/6+.008,2*pi*(i+1)/6-.008; q=[(math.cos(a)*r_,math.sin(a)*r_) for r_,s in((R-.075,1),(R,-1)) for a in(np.linspace(a0,a1,5) if s>0 else np.linspace(a1,a0,5))]; m.push(Rx(pi/2)); m.ext(A(q),(),-.035,.035,'plank',bev=.005); m.S.pop()
    m.lathe([(R,-.030),(R+.009,-.030),(R+.009,.030),(R,.030)],24,'iron'); m.lathe([(0,-.11),(.06,-.11),(.075,-.05),(.085,0),(.075,.05),(.06,.11),(0,.11)],14,'plank'); [m.lathe([(q,y-.012),(q+.006,y-.012),(q+.006,y+.012),(q,y+.012)],14,'iron') for q,y in((.066,-.085),(.066,.085))]
    for i in range(n):
        if i in miss: continue
        a=2*pi*(i+.5)/n; e=.5 if i in brk else 1; m.beam((math.cos(a)*.07,0,math.sin(a)*.07),(math.cos(a)*(.07+(R-.14)*e),0,math.sin(a)*(.07+(R-.14)*e)),.034,.042,'plank',ch=.005)
@W1('wheel',(1.2,.25,1.2),'timber','外れて倒れた車輪。輻が一本折れる',col=[C(0,0,.5,.16)])
def _(m): m.push(Tr(0,.10,0),Rz(.06)); cwheel(m,.58,(),(3,)); m.S.pop(); m.beam((.3,.02,.62),(.52,.03,.50),.034,.03,'plank'); return m,dict(aod=.25)
@W1('wheel_k',(1.1,1.1,.3),'timber','立て掛けた荷車の車輪。輻が一本無い。-z に支え')
def _(m): m.push(Tr(0,.53,0),Rx(pi/2-.16)); cwheel(m,.53,(7,)); m.S.pop(); return m,dict(aod=.25)
@W1('flower_dry',(.3,.12,.35),'weed','茎を紐で括った枯れ花。頭が一方へ倒れる')
def _(m): r=rng(25); [ (m.tube([(r.uniform(-.018,.018),.02+.006*(i%4),.15),(0,.025+.006*(i%4),.05),(r.uniform(-.09,.09),.05+r.uniform(0,.04),-.08-r.uniform(0,.05))],[.004,.0035,.0025],4,'weed')) for i in range(12)]; r=rng(25); [(r.uniform(-.018,.018),(lambda x,y,z: egg(m,(x,y,z),.014,.018,.016,('fish','burlap','dyed')[i%3],7,4))(r.uniform(-.09,.09),.05+r.uniform(0,.04),-.085-r.uniform(0,.05))) for i in range(12)]; [m.tube([(math.cos(a)*.022,.03+math.sin(a)*.022,.06+.008*k) for a in np.arange(8)/8*2*pi],.004,4,'thatch',closed=True) for k in range(3)]; return m,dict(aod=.06,ang=60)
@W1('hana_kuki',(.2,.24,.2),'weed','枯れた花の茎、三本。土から立つ')
def _(m): [ (m.tube([(.02*i-.02,-.03,0),(.04*i-.04,.13,.02),(.07*i-.07+.02,.20,.04),(.09*i-.08+.03,.17,.07)],[.005,.004,.003,.003],4,'weed'),egg(m,(.09*i-.08+.032,.158,.075),.012,.015,.012,'burlap',7,4)) for i in range(3)]; [blade(m,(.0,.02,0),(math.cos(a),0,math.sin(a)),.09,.012,.4,'weed') for a in(.4,2.2,4.)]; return m,dict(aod=.06,ang=60)
def sallet(m): m.lathe([(.112,-.05),(.118,.0),(.110,.07),(.075,.125),(0,.145)],18,'iron'); m.lathe([(0,.137),(.07,.117),(.103,.068),(.111,0),(.106,-.05)],18,'leather'); m.lathe([(.112,-.052),(.155,-.072),(.158,-.065),(.114,-.036)],18,'iron'); m.push(Rx(0)); m.tube([(0,-.02,.119),(0,.05,.116),(0,.115,.082),(0,.148,.0),(0,.115,-.082),(0,.04,-.117)],.007,5,'iron'); m.S.pop()
@W1('helmet',(.3,.28,.34),'iron','額の凹んだ兜。内側の布がはみ出る')
def _(m): m.push(Tr(0,.115,0),Ry(.3),Rx(1.25)); sallet(m); m.sheet(lambda u,v: A([.09*math.sin(u*2*pi)*(1+.3*v),-.045-.06*v+.012*math.sin(u*31),.085*math.cos(u*2*pi)*(1+.3*v)]),14,2,'linen',.005,lambda u,v: v<.4+.6*math.sin(u*14)); m.S.pop(); return m,dict(aod=.12,ang=50)
def glove(m,s=1,mat='leather',curl=.5):
    """手袋。+z が指先、手のひらが下"""
    m.tube([(0,.030,-.13),(0,.028,-.07),(0,.030,-.02),(0,.028,.03),(0,.026,.055)],[.052,.040,.044,.048,.036],10,mat,flat=.52,up=(0,1,0),rough=.05)
    for i in range(4): x=-.034+.023*i; m.tube([(x,.028,.045),(x*1.1,.040,.085),(x*1.12,.032-.010*curl,.115),(x*1.08,.014,.115+.012*(1-curl))],[.0125,.012,.011,.008],6,mat)
    m.tube([(s*.040,.024,-.01),(s*.068,.020,.03),(s*.066,.016,.062)],[.014,.013,.009],6,mat)
@W1('tebukuro',(.3,.07,.28),'leather','手袋一つ。指が曲がったまま固まる')
def _(m): m.push(Ry(.3)); glove(m,1,'leather',1.); m.S.pop(); return m,dict(aod=.06,ang=65)
@W1('glove_pair',(.4,.07,.3),'leather','紐で繋いだ手袋一組')
def _(m): m.push(Tr(-.10,0,0),Ry(.15)); glove(m,1); m.S.pop(); m.push(Tr(.10,0,.01),Ry(-.2)); glove(m,-1); m.S.pop(); m.tube([(-.12,.02,-.13),(-.08,.01,-.19),(0,.012,-.16),(.06,.01,-.20),(.13,.02,-.12)],.004,4,'thatch'); return m,dict(aod=.06,ang=65)
def wedgelog(m,L_,s,r): m.ext(A([(-.05*s,-.03*s),(.05*s,-.034*s),(.035*s,.025*s),(0,.045*s),(-.035*s,.025*s)]),(),-L_/2,L_/2,'plank'); 
@W1('firewood',(.9,.4,.5),'bark','割り薪の束。切り口に刻み。縄で二か所括る')
def _(m):
    r=rng(26); m.push(Tr(0,.17,0),Ry(pi/2))
    for i in range(17): a=i*2.4; q=.034*math.sqrt(i)*1.0; m.push(Tr(math.cos(a)*q,math.sin(a)*q,r.uniform(-.03,.03)),Rz(r.uniform(0,6))); (wedgelog(m,.80,1.05,r) if i%3 else m.tube([(0,0,-.40),(0,0,.40)],.040,7,'bark',rough=.08,seed=i)); m.S.pop()
    [m.tube([(math.cos(a)*.182,math.sin(a)*.182,z) for a in np.arange(14)/14*2*pi],.011,5,'thatch',closed=True) for z in(-.2,.2)]; m.S.pop(); return m,dict(aod=.25)
@W1('letter',(.24,.05,.3),'linen','折った手紙。石で押さえてある')
def _(m): m.sheet(lambda u,v: A([(u-.5)*.17,.006+.012*abs(math.sin(v*3*pi/1.))*(.6+.4*u),(v-.5)*.24]),4,9,'linen',.002); [m.box((0,.017,-.08+.03*k),(.05-.01*(k%2),.0008,.0022),'tarwood',rx=.0) for k in()]; pebble(m,(.03,.035,.02),.036,4); return m,dict(aod=.05,ang=40)
@W1('paper',(.6,.04,.4),'linen','散った紙。途中から白い')
def _(m): r=rng(27); [m.push(Tr(r.uniform(-.22,.22),.003+.003*i,r.uniform(-.13,.13)),Ry(r.uniform(0,3))) and (m.sheet(lambda u,v,i=i: A([(u-.5)*.13,.010*math.sin(u*pi+i)*(i%2)+.006*max(0,v-.7)*8*(i%3==0),(v-.5)*.18]),4,4,'linen',.0015),[m.box((0,.004+.010*(i%2),-.065+.022*k),(.045,.0006,.002),'tarwood') for k in range(6 if i<4 else 0)],m.S.pop()) for i in range(8)]; return m,dict(aod=.04,ang=60)
@W1('candle',(.22,.16,.22),'wax','溶けて重なった蝋燭三本。流れは一方',light=[0,.15,0])
def _(m): m.push(Tr(.02,-.01,.02)); mound(m,.10,.08,.022,'wax',5,16,3); m.S.pop(); [candle(m,(x,.004,z),h,.021,i) for i,(x,z,h) in enumerate(((-.02,-.02,.13),(.03,.0,.08),(-.005,.035,.045)))]; return m,dict(aod=.06,ang=50)
@W1('ito',(.3,.28,.3),'linen','糸巻き。糸の端が一本垂れる')
def _(m): [m.lathe([(0,y),(.12,y),(.125,y+.012),(.12,y+.024),(0,y+.024)],16,'plank') for y in(0,.235)]; m.lathe([(.05,.024),(.095,.06),(.102,.13),(.095,.20),(.05,.235)],16,'dyed'); [m.tube([(math.cos(a)*(.100+.003*math.sin(k)),.055+.024*k+.004*a,math.sin(a)*(.100+.003*math.sin(k))) for a in np.arange(14)/14*2*pi],.004,3,'dyed',closed=True) for k in range(6)]; m.tube([(.10,.13,.02),(.115,.05,.05),(.12,.005,.10),(.05,.004,.14)],.003,3,'dyed'); return m,dict(aod=.1)
@W1('desk',(1.1,.75,.6),'timber','脚を一本継いだ書き物机',col=[B(0,0,.52,.27,.74)])
def _(m): bench(m,1.06,.74,.56,'plank',.016,3,.05,True,1); m.box((.22,.64,.262),(.20,.045,.012),'greywood',ch=.004); egg(m,(.22,.64,.285),.014,.014,.012,'iron',7,4); return m,dict(aod=.3)
@W1('tsukue',(1.,.7,.6),'timber_tar','小さな書き机。引き出しが半分開く',col=[B(0,0,.48,.27,.69)])
def _(m): bench(m,.96,.69,.56,'tarwood',.014,2,.045); m.push(Tr(-.18,.60,.14)); m.box((0,0,.17),(.18,.045,.010),'tarwood',ch=.003); [m.box((s*.17,0,.02),(.006,.038,.15),'plank') for s in(-1,1)]; m.box((0,-.034,.02),(.17,.004,.15),'plank'); egg(m,(0,0,.19),.013,.013,.012,'iron',7,4); m.S.pop(); return m,dict(aod=.3)
@W1('table',(1.3,.7,.8),'timber','低い食卓。縁に子の歯形',col=[B(0,0,.62,.37,.68)])
def _(m): bench(m,1.24,.68,.74,'plank',.020,4,.065); [m.box((.30+.017*i,.697,.368),(.005,.006,.006),'tarwood') for i in range(6)]; return m,dict(aod=.3)
def chair(m,s=1.,mat='plank',mend=0,shortf=None):
    m.push(Sc(s)); w=.20; m.box((0,.43,0),(w+.02,.016,.20),mat,ch=.006); [m.beam((sx*w,0,-.18),(sx*w*.95,.92,-.23),.038,.038,mat,ch=.004) for sx in(-1,1)]; [m.beam((sx*w,0 if shortf!=sx else .02,.17),(sx*w,.42,.17),.038,.038,mat,ch=.004) for sx in(-1,1)]; [m.box((0,y,-.205-.05*(y-.43)*2),(w*.95,.030,.009),mat,ch=.004) for y in(.60,.74,.88)]; [m.beam((sx*w,.18,-.18),(sx*w,.18,.17),.022,.022,mat) for sx in(-1,1)]; m.beam((-w,.24,.17),(w,.24,.17),.022,.022,mat)
    if mend: m.beam((w+.03,.02,.19),(w+.03,.26,.19),.030,.026,'greywood'); [m.tube([(w+.012+.040*math.cos(a),y,.18+.036*math.sin(a)) for a in np.arange(8)/8*2*pi],.005,4,'thatch',closed=True) for y in(.10,.12,.21)]
    m.S.pop()
@W1('isu',(.5,.95,.5),'timber','椅子。脚に継ぎ',col=[C(0,0,.24,.45)])
def _(m): chair(m,1.,'plank',1); return m,dict(aod=.25)
@W1('isu_small',(.32,.5,.32),'timber','子の椅子。戸口の方の脚だけ減る',col=[C(0,0,.15,.25)])
def _(m): m.push(Rz(-.03)); chair(m,.54,'plank',0,1); m.S.pop(); return m,dict(aod=.2)
@W1('pack',(.45,.4,.3),'leather','背嚢。口が開き、紐が解けている',col=[C(0,0,.18,.35)])
def _(m): sack(m,.40,.25,.36,5,'leather',.1,True); m.sheet(lambda u,v: A([(u-.5)*.30,.365+.05*math.sin(v*2.6)-.18*v*v,-.09-.12*v]),6,6,'leather',.010); [m.box((s*.10,.14,.128),(.055,.06,.022),'leather',ch=.012) for s in(-1,1)]; [m.tube([(s*.10,.34,-.11),(s*.14,.22,-.19),(s*.12,.05,-.12)],.013,5,'leather',flat=.35) for s in(-1,1)]; m.tube([(.05,.30,.13),(.08,.12,.17),(.16,.008,.20),(.20,.006,.10)],.004,4,'thatch'); return m,dict(aod=.15,ang=60)
@W1('trunk',(.9,.5,.5),'leather','旅の鞄。留め金の片方が開く',col=[B(0,0,.43,.23,.45)])
def _(m): m.box((0,.17,0),(.42,.16,.22),'leather',ch=.018,j=.004); m.push(Tr(0,.335,-.22),Rx(-.07),Tr(0,.002,.22)); m.box((0,.05,0),(.425,.045,.225),'leather',ch=.02,j=.004); m.S.pop(); [m.box((x,.19,0),(.022,.186,.227),'plank',ch=.004) for x in(-.26,.26)]; m.box((-.26,.33,.236),(.02,.04,.006),'bronze',ch=.002); m.push(Tr(.26,.36,.24),Rx(-1.1)); m.box((0,.03,0),(.02,.035,.005),'bronze',ch=.002); m.S.pop(); [m.box((sx*.405,.03,sz*.205),(.03,.03,.03),'bronze',ch=.008) for sx in(-1,1) for sz in(-1,1)]; m.tube([(-.07,.18,.225),(-.06,.20,.26),(.06,.20,.26),(.07,.18,.225)],.011,6,'leather'); return m,dict(aod=.2)
@W1('mokushi_board',(.35,.9,.06),'timber','絵を彫った木札。立てて使う')
def _(m): m.ext(A([(-.155,0),(.155,0),(.16,.78),(.0,.88),(-.16,.78)]),[circ(0,.80,.014,8)],-.014,.014,'plank',bev=.006); Z=.016; m.tube([(-.07,.58,Z),(-.05,.50,Z),(0,.47,Z),(.05,.50,Z),(.07,.58,Z),(-.07,.58,Z)],.005,4,'tarwood'); [m.box((-.05+.02*i,.32,Z),(.004,.035,.003),'tarwood') for i in range(6)]; m.box((0,.36,Z),(.06,.010,.003),'tarwood'); m.tube([(0,.10,Z),(0,.22,Z)],.005,4,'tarwood'); m.box((0,.085,Z),(.02,.03,.003),'tarwood',ch=.002); return m,dict(aod=.1)
@W1('salt_bag',(.5,.45,.35),'burlap','口を縛った塩袋。底に白い滲み',col=[C(0,0,.2,.35)])
def _(m): sack(m,.44,.32,.44,6); m.push(Tr(.05,-.008,.05)); mound(m,.24,.18,.014,'salt',3,16,3); m.S.pop(); return m,dict(aod=.2,ang=60)
@W1('seed_bag',(.35,.35,.25),'linen','口を縛った種袋。種が数粒こぼれる')
def _(m): sack(m,.30,.23,.34,8,'linen',.10); r=rng(4); [egg(m,(.10+r.uniform(0,.10),.005,.05+r.uniform(-.04,.08)),.007,.004,.004,'fish',6,4) for i in range(9)]; return m,dict(aod=.12,ang=60)
@W1('kobukuro',(.24,.26,.2),'dyed','口を縛った小袋')
def _(m): sack(m,.21,.17,.26,9,'dyed',.07); return m,dict(aod=.12,ang=60)
@W1('tenbin',(1.7,.12,.12),'timber','天秤棒。真ん中が肩の形に減る')
def _(m): m.tube([(-.83,.025,0),(-.5,.035,0),(-.12,.045,0),(0,.040,0),(.12,.045,0),(.5,.035,0),(.83,.025,0)],[.017,.024,.028,.021,.028,.024,.017],9,'plank',flat=.8,up=(0,1,0)); [m.box((s*.79,.050,0),(.008,.012,.016),'plank') for s in(-1,1)]; return m,dict(aod=.1)
@W1('uki',(.6,.18,.35),'timber','焼き印のある浮き三つを紐で')
def _(m): [ (m.push(Tr(x,.07,z),Ry(a),Rz(pi/2)),m.lathe([(.010,-.085),(.05,-.075),(.068,-.02),(.068,.02),(.05,.075),(.010,.085)],11,'plank' if x>-.1 else 'greywood'),m.S.pop(),m.push(Tr(x,.139,z),Ry(a)),m.tube([(math.cos(t)*.016,0,math.sin(t)*.016) for t in np.arange(8)/8*2*pi],.003,3,'tarwood',closed=True),m.S.pop()) for x,z,a in((-.18,0,.2),(.03,.05,-.4),(.20,-.05,.9))]; m.tube([(-.28,.04,-.02),(-.09,.08,.03),(.12,.06,.02),(.27,.05,-.12),(.24,.008,-.17),(.05,.006,-.14)],.005,4,'thatch'); return m,dict(aod=.1)
@W1('stone_carry',(1.,.45,.9),'timber_grey','石を載せた運び板。縄が掛かったまま',col=[B(0,0,.42,.35,.35)])
def _(m): [m.box((-.36+.24*i,.05,0),(.115,.016,.42),'greywood',ch=.004,j=.003) for i in range(4)]; [m.beam((-.48,.02,z),(.48,.02,z),.05,.035,'greywood') for z in(-.3,.3)]; pebble(m,(-.08,.18,.02),.26,5,'rock',(1.1,.85,1)); pebble(m,(.28,.13,-.12),.13,8); m.tube([(-.42,.06,.1),(-.30,.32,.05),(-.05,.42,.0),(.18,.30,.05),(.42,.06,.12)],.014,5,'thatch'); m.tube([(-.05,.06,-.40),(-.06,.33,-.2),(-.05,.42,.0),(-.04,.33,.2),(-.03,.06,.40)],.014,5,'thatch'); return m,dict(aod=.25,ang=50)
@W1('salt_crust',(1.8,.07,1.5),'salt','乾いた塩の皮。割れて縁が反る')
def _(m):
    r=rng(29); P_=[(x+r.uniform(-.10,.10),z+r.uniform(-.10,.10)) for x in np.arange(-.75,.8,.3) for z in np.arange(-.6,.7,.3)]
    from scipy.spatial import Voronoi; big=P_+[(9,0),(-9,0),(0,9),(0,-9)]; v=Voronoi(A(big))
    for i in range(len(P_)):
        q=v.regions[v.point_region[i]]
        if -1 in q: continue
        c=A(P_[i]); 
        if (c[0]/.85)**2+(c[1]/.70)**2>1: continue
        o=v.vertices[q]; o=c+(o-c)*np.minimum(1,.26/np.maximum(np.linalg.norm(o-c,axis=1),1e-6))[:,None]*.95; n=len(o); a=np.argsort(np.arctan2(o[:,1]-c[1],o[:,0]-c[0])); o=o[a]; e=r.uniform(.010,.038,n); V=[(c[0],.010,c[1])]+[(c[0]+(p[0]-c[0])*.6,.012,c[1]+(p[1]-c[1])*.6) for p in o]+[(p[0],.012+h,p[1]) for p,h in zip(o,e)]+[(p[0],h-.004,p[1]) for p,h in zip(o,e)]; F=[(0,1+(j+1)%n,1+j) for j in range(n)]+[f for b in(0,1) for j in range(n) for p,q_ in[(1+b*n+j,1+b*n+(j+1)%n)] for f in((p,q_,q_+n),(p,q_+n,p+n))]; m.add(V,F,'salt')
    return m,dict(aod=.06,ang=35)
@W1('bell_small',(.12,.16,.12),'iron','家畜の鈴。舌が無い')
def _(m): m.push(Tr(0,.0,0),Rx(.0),Sc(1,1,.72)); m.lathe([(.052,0),(.050,.02),(.040,.085),(.028,.105),(0,.108)],12,'iron'); m.lathe([(0,.10),(.024,.098),(.036,.08),(.047,.0),(.052,0)],12,'iron'); m.S.pop(); m.tube([(-.022,.10,0),(-.022,.135,0),(.022,.135,0),(.022,.10,0)],.004,5,'iron'); m.tube([(-.03,.13,0),(-.06,.07,.03),(-.07,.004,.06)],.006,4,'leather',flat=.4); return m,dict(aod=.05)
def fbone(m,L_,seed=0): m.tube([(-.38*L_,.010,0),(0,.012,.01*L_),(.40*L_,.010,0)],[.0035*L_/.2,.005*L_/.2,.002*L_/.2],4,'bone'); [m.tube([(x*L_,.012,0),(x*L_+.05*L_,.008,s*(.11-.16*abs(x))*L_)],[.0022*L_/.2,.0008],3,'bone') for x in np.linspace(-.26,.28,9) for s in(-1,1)]; m.tube([(-.38*L_,.012,0),(-.44*L_,.016,0),(-.52*L_,.010,0)],[.05*L_,.075*L_,.012*L_],7,'bone',flat=.45,up=(0,1,0)); [m.tube([(.40*L_,.010,0),(.50*L_,.008,s*.09*L_)],[.012*L_,.002],4,'bone',flat=.4,up=(0,1,0)) for s in(-1,1)]
@W1('fish_bone',(.4,.04,.16),'bone','きれいに食べた魚の骨。二尾、頭が揃う')
def _(m): fbone(m,.34); m.push(Tr(.01,0,.075),Ry(.05)); fbone(m,.28,1); m.S.pop(); return m,dict(aod=.04)
@W1('sakana_hone',(.75,.16,.24),'bone','大魚の骨。頭と背骨')
def _(m): m.push(Tr(.02,.02,0),Rx(.5)); fbone(m,.70,2); m.S.pop(); return m,dict(aod=.1)
@W1('sakana_mure',(1.4,.1,1.1),'bone','頭をそろえた小魚の骨の群れ')
def _(m): r=rng(30); [m.push(Tr(r.uniform(-.55,.55),.0,r.uniform(-.45,.45)),Ry(.2+r.normal(0,.10))) and (fbone(m,r.uniform(.13,.2),i),m.S.pop()) for i in range(17)]; return m,dict(aod=.05)
@W1('wedge',(.35,.15,.2),'timber','木の楔三本。頭が潰れる')
def _(m): r=rng(31); [m.push(Tr(x,.03,z),Ry(a)) and (m.add([(-.10,-.025,-.022),(-.10,-.025,.022),(-.10,.030,.025),(-.10,.030,-.025),(.11,-.026,-.018),(.11,-.026,.018),(.11,-.020,.018),(.11,-.020,-.018)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'plank',g=0),m.box((-.105,.002,0),(.010,.033,.029),'plank',ch=.006,j=.004),m.S.pop()) for x,z,a in((-.03,-.05,.2),(.03,.04,2.7),(.05,-.01,-.9))]; return m,dict(aod=.07)
@W1('kusabi',(.3,.12,.2),'iron','鉄の矢（石割り）四本。穴の間で並ぶ')
def _(m): [ (m.tube([(-.11+.073*i,.0,0),(-.11+.073*i,.05+.012*(i%2),0),(-.11+.073*i+.004*i,.095+.012*(i%2),.003)],[.007,.013,.014],6,'iron'),m.push(Tr(-.11+.073*i+.004*i,.095+.012*(i%2),.003)),m.lathe([(.014,0),(.021,.004),(.019,.012),(0,.013)],9,'iron',wob=.08,seed=i),m.S.pop()) for i in range(4)]; r=rng(5); [pebble(m,(r.uniform(-.13,.13),.006,r.uniform(-.08,.08)),.013,i,'stone') for i in range(8)]; return m,dict(aod=.06)
# ───────── 注文の続き：始まりの島の脇道、白潟の入口 ─────────
def arrow(m,L_=.72,mat='linen'):
    """+y が矢筈"""
    m.tube([(0,0,0),(0,L_,0)],.0050,5,'plank'); m.hull([(s*.009,.0,0) for s in(-1,1)]+[(0,.0,s*.004) for s in(-1,1)]+[(0,-.045,0)],'iron')
    for a in(0,2.1,4.2): c,s=math.cos(a),math.sin(a); V=[(c*.004,L_*.80,s*.004),(c*.026,L_*.83,s*.026),(c*.026,L_*.94,s*.026),(c*.004,L_*.97,s*.004)]; m.add(V,[(0,1,2),(0,2,3),(0,2,1),(0,3,2)],mat)
@W1('coffin_stand',(1.1,.45,2.2),'timber','棺の台。空。角に縄の擦れ',col=[B(-.4,0,.08,1.05,.42),B(.4,0,.08,1.05,.42)])
def _(m): m.gs=.9; [m.beam((s*.40,.37,-1.06),(s*.40,.37,1.06),.09,.10,'plank',ch=.010,j=.003) for s in(-1,1)]; [m.beam((-.48,.29,z),(.48,.29,z),.08,.07,'plank',ch=.007) for z in(-.78,0,.78)]; [m.beam((s*.44,0,z),(s*.38,.32,z),.07,.07,'plank',ch=.007) for s in(-1,1) for z in(-.78,.78)]; [m.tube([(s*.40+.056*math.cos(a),.37+.058*math.sin(a),.93+.03*k) for a in np.arange(8)/8*2*pi],.009,4,'thatch',closed=True) for s in(-1,) for k in range(3)]; return m,dict(aod=.3)
@W1('sail_shed',(3.4,1.9,2.6),'linen','柱に掛けた帆布。下をくぐれる',col=[C(-1.5,-1.0,.07,1.8),C(1.5,-1.0,.07,1.8)])
def _(m):
    [m.tube([(s*1.5,-.3,-1.0),(s*1.48,1.85,-1.0)],[.05,.04],8,'greywood',rough=.08,seed=s+2) for s in(-1,1)]; m.tube([(-1.62,1.80,-1.0),(0,1.74,-1.0),(1.62,1.82,-1.0)],.036,8,'greywood',rough=.05)
    m.sheet(lambda u,v: A([-1.6+3.2*u+.04*math.sin(v*13),(1.86-.05*math.sin(u*pi) if v<.14 else 1.86-1.80*((v-.14)/.86)**.85-.16*math.sin((v-.14)/.86*pi)*(.6+.4*math.sin(u*7)))+.025*math.sin(u*27+v*5),-1.16+(.16*v/.14 if v<.14 else .16+2.25*(v-.14)/.86)]) if v>=.14 else A([-1.6+3.2*u,1.42+.44*v/.14-.05*math.sin(u*pi),-1.08+.08*v/.14]),18,16,'linen',.012,lambda u,v: not((u-.7)**2/.004+(v-.5)**2/.02<1)); [pebble(m,(x,.08,1.24),.13,int(x*9)+9) for x in(-1.4,-.4,.6,1.45)]; [m.tube([(s*1.5,1.78,-1.0),(s*1.75,.02,-1.6)],.009,5,'thatch') for s in(-1,1)]; return m,dict(aod=.6,ang=70)
@W1('shoi_frame',(.6,1.2,.45),'timber','背負い子。背の当たる所に布')
def _(m): m.push(Tr(0,0,-.12),Rx(.12)); [m.beam((s*.20,.0,0),(s*.13,1.16,0),.032,.036,'plank',ch=.004) for s in(-1,1)]; [m.box((0,y,0),(.20-.06*y,.018,.010),'plank',ch=.003) for y in(.12,.42,.75,1.05)]; [m.beam((s*.185,.14,.0),(s*.185,.14,.30),.028,.028,'plank') for s in(-1,1)]; m.box((0,.14,.28),(.20,.014,.014),'plank'); m.box((0,.60,-.025),(.15,.16,.016),'burlap',ch=.013,j=.008); [m.tube([(s*.09,1.0,-.02),(s*.13,.75,-.16),(s*.14,.45,-.14),(s*.18,.2,-.01)],.013,5,'thatch',flat=.6) for s in(-1,1)]; m.S.pop(); return m,dict(aod=.2)
@W1('seoiko',(.5,.9,.4),'bark','背負い子。肩縄が短い。枝の又をそのまま使う')
def _(m): m.push(Tr(0,0,-.08),Rx(.10)); [m.tube([(s*.17,0,0),(s*.14,.45,.0),(s*.11,.88,0)],.017,7,'bark',rough=.09,seed=s+2) for s in(-1,1)]; [m.tube([(s*.165,.13,0),(s*.17,.16,.14),(s*.17,.25,.27)],[.017,.015,.010],7,'bark',rough=.09,seed=s+5) for s in(-1,1)]; [m.tube([(-.19+.05*y,y,0),(.19-.05*y,y+.01,0)],.013,6,'bark',rough=.06) for y in(.14,.42,.72)]; [lashing(m,(s*(.17-.06*y),y,0),1,.022,.04,3,.005) for s in(-1,1) for y in(.42,.72)]; [m.tube([(s*.08,.72,-.015),(s*.11,.55,-.11),(s*.14,.36,-.02)],.011,5,'thatch') for s in(-1,1)]; m.S.pop(); return m,dict(aod=.2)
@W1('shoiko',(.5,1.,.35),'timber_tar','背負子。肩当ての布が厚い')
def _(m): m.push(Tr(0,0,-.05),Rx(.08)); [m.beam((s*.19,0,0),(s*.15,.98,0),.030,.030,'tarwood') for s in(-1,1)]; [m.box((0,y,0),(.18,.014,.009),'tarwood') for y in(.08,.30,.52,.74,.93)]; m.push(Tr(0,.06,.01),Rx(1.35)); [m.box((-.13+.13*i,.12,0),(.055,.13,.007),'tarwood',ch=.003) for i in range(3)]; m.S.pop(); [m.tube([(s*.08,.88,-.02),(s*.10,.72,-.12),(s*.12,.45,-.11),(s*.16,.22,-.02)],[.02,.034,.030,.012],7,'burlap',flat=.45) for s in(-1,1)]; m.S.pop(); return m,dict(aod=.2)
@W1('medicine_box',(.45,.25,.3),'timber','仕切りのある薬箱。空の仕切りが目立つ')
def _(m):
    r=rng(1); kiko(m,.42,.12,.27,r,'off',1,th=.010,bat=False); [m.box((x,.065,0),(.003,.045,.125),'plank') for x in(-.10,0,.10)]; m.box((0,.065,0),(.198,.045,.003),'plank'); m.push(Tr(0,.125,-.135),Rx(-1.85),Tr(0,.0,.135)); m.box((0,.006,0),(.21,.006,.135),'plank',ch=.003); m.S.pop()
    for i,(x,z) in enumerate(((-.15,.065),(-.05,-.065),(.15,-.065))): m.push(Tr(x,.022,z)); (m.lathe([(0,0),(.028,0),(.03,.05),(.014,.07),(.014,.085),(.018,.09),(0,.092)],10,'clay_dark') if i<2 else m.box((0,.03,0),(.035,.03,.04),'linen',ch=.015,j=.006)); m.S.pop()
    return m,dict(aod=.1)
@W1('tally_board',(.6,.9,.08),'timber','刻みを並べた板。最後の刻みだけ深い')
def _(m): m.box((0,.44,0),(.28,.44,.014),'plank',ch=.006,j=.006); [m.box((-.22+.045*(i%10)+(.012 if i%5==4 else 0),.76-.14*(i//10),.0145),(.0035 if i!=43 else .008,.042 if i!=43 else .055,.003 if i!=43 else .006),'tarwood',rz=.7 if i%5==4 else 0) for i in range(44)]; return m,dict(aod=.12)
@W1('tally_board_k',(.4,.05,.3),'timber_tar','数え板。穴と石の駒')
def _(m): m.box((0,.018,0),(.19,.016,.14),'tarwood',ch=.005); r=rng(2); [m.push(Tr(-.15+.05*i,.0335,-.10+.05*j)) and (m.lathe([(.009,0),(0,.001)],7,'clay_dark') if (i*3+j*5)%7>2 else egg(m,(0,.006,0),.011,.007,.011,'shell' if j%2 else 'rock',7,4),m.S.pop()) for i in range(7) for j in range(5)]; return m,dict(aod=.06)
@W1('pole_flag',(.3,2.8,.6),'timber_grey','竿の先に色布。布は海の側（+z）へ',col=[C(0,0,.05,2.6)])
def _(m): m.tube([(0,-.3,0),(.02,1.3,0),(0,2.78,.02)],[.032,.026,.014],8,'greywood',rough=.05); m.sheet(lambda u,v: A([.03*math.sin(u*9+v*2)*u,2.70-.42*v-.16*u*u+.02*math.sin(u*13),.02+.52*u]),9,6,'dyed',.006,lambda u,v: u<.82+.18*math.sin(v*15)); [m.tube([(math.cos(a)*.022,y,math.sin(a)*.022) for a in np.arange(7)/7*2*pi],.005,4,'thatch',closed=True) for y in(2.68,2.30)]; return m,dict(aod=.3,ang=70)
@W1('spear_leaning',(.3,1.9,.8),'iron','石へ立て掛けた槍。刃に布',col=[C(0,-.12,.2,.4)])
def _(m): m.push(Tr(0,0,-.14)); m.scan('boulder_c',(.46,.62,.40),near=1); m.S.pop(); m.push(Tr(.02,.0,.40),Rx(-.40)); m.tube([(0,0,0),(0,.8,0),(0,1.62,0)],[.016,.015,.014],8,'plank'); m.tube([(0,1.58,0),(0,1.68,0)],[.019,.014],8,'iron'); m.hull([(s*.030,1.75,0) for s in(-1,1)]+[(0,1.75,s*.007) for s in(-1,1)]+[(0,1.96,0),(0,1.67,0)],'iron'); m.tube([(math.cos(a)*(.020+.002*k),1.70+.016*k,math.sin(a)*(.020+.002*k)) for k in range(4) for a in np.arange(7)/7*2*pi],.007,4,'linen'); m.sheet(lambda u,v: A([.02+.05*u+.01*math.sin(v*9),1.72-.24*v,.015+.02*math.sin(v*6)]),2,5,'linen',.004); m.S.pop(); return m,dict(aod=.25)
@W1('hishaku',(.12,.1,.55),'timber','柄の割れた柄杓')
def _(m): m.push(Tr(0,0,-.20)); m.lathe([(0,.0),(.042,.0),(.046,.075),(.040,.075),(.037,.008),(0,.008)],12,'plank'); m.S.pop(); m.tube([(0,.052,-.165),(0,.056,.0),(.004,.05,.16)],[.008,.009,.008],7,'plank'); [m.tube([(s*.004,.05,.14),(s*.010,.047+.006*s,.27+.03*s)],[.006,.003],5,'plank') for s in(-1,1)]; return m,dict(aod=.08)
@W1('horn',(.3,.24,.6),'fish','凹んだ角笛。口金だけ光る')
def _(m): t=np.linspace(0,1,12); P_=[(.10*math.sin(u*2.2)-.05,.055+.10*u*u*.8,-.26+.50*u) for u in t]; R=[.012+.050*u**1.5*(1-.18*math.exp(-((u-.7)/.08)**2)) for u in t]; m.tube(P_,R,12,'fish',cap=False); m.tube([A(P_[-1])+(A(P_[-1])-A(P_[-2]))*.02,A(P_[-3])],[R[-1]*.93,.004],12,'tarwood',cap=False); m.tube([A(P_[0])-[0,0,.03],P_[0],P_[1]],[.013,.010,.016],9,'bronze'); m.tube([P_[2],(.14,.02,-.05),(.13,.010,.10),P_[8]],.005,5,'leather'); return m,dict(aod=.1,ang=60)
@W1('ink',(.22,.12,.16),'clay_dark','空の墨壺と筆')
def _(m): m.push(Tr(-.04,0,0)); pot(m,[(0,0),(.034,0),(.040,.02),(.034,.045),(.018,.055),(.024,.066)],14,'clay_dark',.005); m.S.pop(); m.push(Tr(.045,.010,.01),Ry(.5)); m.tube([(-.085,0,0),(.045,.0,0)],[.0045,.0055],7,'plank'); m.tube([(.045,0,0),(.062,0,0),(.088,-.004,.004)],[.0065,.0075,.001],7,'tarwood'); m.S.pop(); return m,dict(aod=.06)
@W1('hifude',(.3,.1,.22),'basalt','硯と筆の一組。墨が乾いて割れている')
def _(m): m.box((-.05,.014,0),(.058,.014,.085),'basalt',ch=.005); m.box((-.05,.029,.015),(.044,.0015,.060),'clay_dark'); m.box((-.05,.030,.0),(.030,.0012,.030),'tarwood',ry=.4); [m.push(Tr(.05+.028*i,.007,.005*i),Ry(pi/2+.1-.2*i)) and (m.tube([(-.10,0,0),(.05,0,0)],[.004,.005],6,'plank'),m.tube([(.05,0,0),(.066,0,0),(.09,0,0)],[.006,.007,.001],6,'tarwood'),m.S.pop()) for i in range(2)]; m.box((.11,.014,-.04),(.012,.012,.03),'tarwood',ch=.002,ry=.3); return m,dict(aod=.06)
@W1('bin_row',(.5,.24,.12),'ice','薬瓶五本。二本は伏せ、一本は栓あり')
def _(m):
    for i in range(5):
        s=(1,.85,1.1,.9,1.)[i]; m.push(Tr(-.18+.09*i,0 if i not in(1,3) else .165*s,.005*(i%2)),Rx(0 if i not in(1,3) else pi),Sc(s)); m.lathe([(0,0),(.028,0),(.031,.008),(.031,.09),(.014,.12),(.012,.155),(.017,.160),(.017,.166),(.010,.166)],12,'ice'); m.lathe([(.011,.158),(.012,.185),(0,.187)],8,'plank') if i==2 else None; m.S.pop()
    return m,dict(aod=.08,ang=50)
def drum_(m,R,h,tear=0):
    m.lathe([(R*.86,0),(R*.96,h*.2),(R,h*.5),(R*.96,h*.8),(R*.86,h)],20,'plank')
    for y,s in((0,-1),(h,1)): m.lathe([(R*.90,y-s*.05),(R*.89,y+s*.004),(R*.80,y+s*.010)][::s],20,'leather'); [m.push(Ry(a),Tr(0,y-s*.03,R*.905),Rx(pi/2)) and (m.lathe([(.013,0),(.009,.007),(0,.009)],7,'iron'),m.S.pop()) for a in np.arange(16)/16*2*pi]
    if not tear: m.lathe([(R*.80,h+.010),(R*.3,h+.006),(0,h+.004)],20,'leather'); m.push(Tr(0,h+.0075,0)); m.lathe([(R*.34,0),(0,.0)],14,'tarwood'); m.S.pop()
    else:
        for a0,a1,d in((.0,2.6,.0),(3.0,5.9,.09)): m.lathe([(R*.80,h+.010),(R*.42,h+.002-d*.5),(.03,h-.02-d*2)],14,'leather',a0=a0,a1=a1); m.lathe([(.03,h-.023-d*2),(R*.42,h-.001-d*.5),(R*.80,h+.007)],14,'leather',a0=a0,a1=a1)
        m.lathe([(R*.84,h),(R*.9,h*.6),(R*.8,.02),(0,.02)],20,'tarwood')
@W1('drum',(.55,.6,.55),'timber','太鼓。皮の片側が破れる',col=[C(0,0,.26,.55)])
def _(m): drum_(m,.265,.56,1); return m,dict(aod=.25,ang=48)
@W1('taiko',(.6,.62,.6),'timber_tar','据え太鼓。皮の真ん中が黒い。脚に縄',col=[C(0,0,.28,.6)])
def _(m): m.push(Tr(0,.10,0)); drum_(m,.27,.50); m.S.pop(); [m.beam((math.cos(a)*.27,0,math.sin(a)*.27),(math.cos(a)*.24,.20,math.sin(a)*.24),.05,.05,'tarwood',ch=.005) for a in np.arange(4)/4*2*pi+.78]; [m.tube([(math.cos(a)*.276,.35+.13*(1 if i%2 else -1),math.sin(a)*.276) for i,a in enumerate(np.arange(16)/16*2*pi)],.006,4,'thatch',closed=True)]; return m,dict(aod=.25,ang=48)
@W1('pulley',(.5,.55,.3),'timber','滑車。綱の溝が片減り')
def _(m): m.push(Tr(0,.06,0),Rx(-pi/2+.0),Rz(.2)); [m.ext(A([(-.10,-.19),(.10,-.19),(.145,-.05),(.145,.06),(.10,.20),(-.10,.20),(-.145,.06),(-.145,-.05)]),(),z0,z1,'plank',bev=.012) for z0,z1 in((-.075,-.035),(.035,.075))]; m.push(Rx(pi/2)); m.lathe([(0,-.030),(.135,-.030),(.105,0),(.13,.030),(0,.030)],20,'iron',wob=.012); m.lathe([(0,-.09),(.022,-.09),(.022,.09),(0,.09)],9,'iron'); m.S.pop(); m.tube([(0,.17,0),(0,.26,0),(.05,.31,0),(0,.36,0),(-.05,.31,0),(0,.26,0)],.015,7,'iron'); m.S.pop(); return m,dict(aod=.12)
@W1('kassha',(.4,.5,.2),'timber_tar','吊って使う滑車。縄溝が光る。原点は下端')
def _(m): m.push(Tr(0,.20,0)); [m.ext(A([(-.09,-.17),(.09,-.17),(.12,0),(.07,.17),(-.07,.17),(-.12,0)]),(),z0,z1,'tarwood',bev=.008) for z0,z1 in((-.06,-.03),(.03,.06))]; m.push(Rx(pi/2)); m.lathe([(0,-.026),(.125,-.026),(.095,0),(.125,.026),(0,.026)],18,'bronze'); m.S.pop(); m.tube([(0,.13,0),(0,.21,0),(.045,.25,0),(0,.295,0),(-.04,.255,0)],[.014,.014,.013,.010,.005],7,'iron'); m.tube([(-.10,-.45+.25,0),(-.10,.0,0),(-.07,.075,0),(0,.10,0),(.07,.075,0),(.10,.0,0),(.10,-.12,0)],.014,6,'thatch'); m.S.pop(); return m,dict(aod=.12)
@W1('quiver',(.2,.75,.2),'leather','倒れかけた矢筒。残り一本')
def _(m): m.push(Rz(-.18)); m.lathe([(0,0),(.055,0),(.060,.02),(.068,.30),(.080,.56),(.074,.56),(.058,.30),(.02,.10),(0,.10)],14,'leather',wob=.02); [m.lathe([(R,y-.012),(R+.004,y-.01),(R+.004,y+.01),(R,y+.012)],14,'bronze') for R,y in((.061,.06),(.0765,.50))]; m.push(Tr(.03,.02,.02),Rz(-.03)); m.push(Tr(0,.0,0)); arrow(m,.72); m.S.pop(); m.S.pop(); m.tube([(-.07,.50,0),(-.13,.35,.05),(-.12,.14,.06),(-.062,.08,.0)],.010,5,'leather',flat=.45); m.S.pop(); return m,dict(aod=.12)
@W1('kushi',(.14,.02,.06),'bone','歯の二本欠けた櫛')
def _(m): m.push(Tr(0,.006,0),Rx(-pi/2)); m.ext(A([(-.062,.004),(.062,.004),(.058,.026),(.03,.034),(-.03,.034),(-.058,.026)]),(),-.003,.003,'bone',bev=.0012); [m.box((-.058+.0075*i,-.010,0),(.0022,.015,.0022),'bone') for i in range(16) if i not in(5,6)]; m.S.pop(); return m,dict(aod=.03)
@W1('kushi_kami',(.12,.02,.07),'timber','木の櫛。波の彫り')
def _(m): m.push(Tr(0,.006,0),Rx(-pi/2)); m.ext(A([(math.cos(a)*.056,.002+math.sin(a)*.036) for a in np.linspace(0,pi,11)]),(),-.0035,.0035,'plank',bev=.0012); [m.box((-.050+.0063*i,-.012,0),(.0019,.015,.0022),'plank') for i in range(17)]; m.tube([(x,.013+.004*math.sin(x*190),.0035) for x in np.linspace(-.034,.034,14)],.0012,3,'tarwood'); m.S.pop(); return m,dict(aod=.03)
@W1('ladle',(.1,.06,.5),'timber','柄の焦げた杓子')
def _(m): m.push(Tr(0,0,-.20)); m.push(Sc(1,1,1.25)); m.lathe([(0,.0),(.025,.004),(.042,.022),(.046,.034),(.041,.034),(.022,.012),(0,.009)],12,'plank'); m.S.pop(); m.S.pop(); m.tube([(0,.032,-.145),(0,.040,.0),(0,.034,.14)],[.009,.008,.009],7,'plank'); m.tube([(0,.034,.135),(0,.030,.25)],[.0095,.007],7,'tarwood'); return m,dict(aod=.06)
@W1('hocho',(.05,.03,.35),'iron','研ぎ減った包丁')
def _(m): m.push(Tr(0,.008,0),Rx(pi/2),Rz(0)); m.ext(A([(-.018,-.17),(.010,-.16),(.004,-.07),(.016,.02),(-.018,.02)]),(),-.0014,.0014,'iron',bev=.0005); m.S.pop(); m.box((-.002,.010,.085),(.013,.009,.062),'plank',ch=.004); nails(m,[(-.002,.019,z) for z in(.05,.11)],.004,'bronze',ax=1); return m,dict(aod=.04)
@W1('herb',(.4,.35,.4),'weed','石の間に一株だけ残る薬草')
def _(m):
    r=rng(3); [pebble(m,(math.cos(a)*.13,.03,math.sin(a)*.12),r.uniform(.06,.09),int(a*9)) for a in(.2,1.5,2.8,4.1,5.3)]
    for i in range(15): a=i*2.4; h=.10+.016*i; m.tube([(0,0,0),(math.cos(a)*.03,h*.6,math.sin(a)*.03),(math.cos(a)*.08,h,math.sin(a)*.08)],[.004,.003,.002],3,'weed'); [blade(m,(math.cos(a)*.04*k,h*(.4+.2*k),math.sin(a)*.04*k),(math.cos(a+b),0,math.sin(a+b)),.10,.018,.35,'weed') for k,b in((1,.6),(1.6,-.7),(2,.1))]
    [egg(m,(math.cos(a)*.07,.30+.01*k,math.sin(a)*.07),.012,.010,.012,'linen',7,4) for k,a in enumerate((.4,2.,3.9))]; return m,dict(aod=.12,ang=65)
def lute_(m,brk=0,strings=0):
    m.push(Tr(0,.045,.20),Sc(.17,.055,.24)); m.lathe([(math.sin(a),-math.cos(a)) for a in np.linspace(.05,pi/2,5)],18,'plank'); m.S.pop(); m.push(Tr(0,.046,.20),Sc(.17,1,.24)); m.lathe([(1,0),(.95,.006),(0,.006)],18,'greywood'); m.S.pop(); m.beam((0,.05,-.02),(0,.055,-.40),.040,.024,'plank',ch=.005); m.beam((0,.055,-.39),(0,.0,-.50),.045,.02,'plank'); [m.tube([(s*.02,.02+.02*k,-.44+.03*k),(s*.055,.022+.02*k,-.44+.03*k)],.005,5,'tarwood') for s in(-1,1) for k in(0,1)]; m.box((0,.058,.33),(.05,.006,.008),'tarwood')
    [m.push(Tr(s*.075,.0525,.16)) and (m.lathe([(.022,0),(0,.0006)],10,'tarwood'),m.S.pop()) for s in(-1,1)]; [m.tube([(x,.064,.33),(x*.5,.070,-.38)],.0009,3,'iron') for x in np.linspace(-.02,.02,4)[:strings]]
    if brk: m.tube([(.02,.064,.33),(.05,.10,.20),(.02,.09,.08)],.0009,3,'iron')
@W1('lute',(.38,.14,1.),'timber','弦の無い琵琶。胴に煤')
def _(m): lute_(m); return m,dict(aod=.12,ang=50)
@W1('biwa',(.32,.12,.85),'timber_tar','四弦の琵琶。弦が一本切れている')
def _(m): m.push(Sc(.88)); lute_(m,1,3); m.S.pop(); return m,dict(aod=.12,ang=50)
@W1('knot_cord',(.7,.9,.08),'thatch','結び目を並べた紐。上の棒から下がる')
def _(m):
    r=rng(5); m.tube([(-.34,.87,0),(.34,.88,0)],.013,8,'plank',rough=.04)
    for i in range(9): x=-.28+.07*i; L_=r.uniform(.45,.80); m.tube([(x,.88,0),(x+.004,.88-L_*.5,.008),(x,.88-L_,0)],.0042,4,'thatch' if i%3 else 'dyed'); [egg(m,(x+.003,.80-.095*k-r.uniform(0,.03),.004),.010,.012,.010,'thatch' if i%3 else 'dyed',6,4) for k in range(int((L_-.1)/.105))]
    return m,dict(aod=.08)
@W1('key_ring',(.18,.04,.18),'iron','十三本の鍵束')
def _(m):
    m.tube([(math.cos(a)*.036,.012,math.sin(a)*.036) for a in np.arange(12)/12*2*pi],.0035,5,'iron',closed=True); r=rng(6)
    for i in range(13): a=i*.21+.2; L_=r.uniform(.06,.09); m.push(Tr(math.cos(a)*.036,.006+.005*(i%4),math.sin(a)*.036),Ry(-a)); m.tube([(.010+math.cos(t)*.010,0,math.sin(t)*.009) for t in np.arange(7)/7*2*pi],.0025,4,'iron',closed=True); m.tube([(.018,0,0),(L_,0,0)],.0030,5,'iron'); m.box((L_-.010,0,.008),(.006,.0018,.008),'iron'); m.S.pop()
    return m,dict(aod=.03)
@W1('shelf',(1.5,1.7,.4),'timber','棚。一段だけ何も載らず、埃が無い',col=[B(0,0,.73,.19,1.65)])
def _(m):
    r=rng(7); m.gs=.9; [m.box((s*.72,.85,0),(.016,.85,.18),'plank',ch=.005) for s in(-1,1)]; [m.box((0,y,0),(.71,.014,.175),'plank',ch=.004,j=.004) for y in(.10,.50,.90,1.30,1.66)]; m.beam((-.70,.12,-.175),(.70,1.6,-.175),.05,.012,'plank',up=(0,0,1))
    for y,P_ in((.114,((-.5,0),(-.15,1),(.3,2))),(.514,((-.55,3),(-.3,3),(.1,1),(.5,0))),(1.314,((-.45,2),(.0,3),(.2,3),(.55,1)))):
        for x,k in P_: m.push(Tr(x,y,.0)); (pot(m,[(0,0),(.06,0),(.10,.08),(.095,.16),(.05,.21),(.06,.23)],14,'clay') if k==0 else pot(m,[(0,0),(.05,0),(.055,.10),(.035,.13),(.04,.15)],12,'clay_dark') if k==1 else m.box((0,.06,0),(.13,.06,.10),'plank',ch=.004) if k==2 else bowl(m,(0,0,0),1.,r.integers(2),'tarwood')); m.S.pop()
    return m,dict(aod=.25)
@W1('tazuna',(.5,.1,.9),'leather','輪に結んだ手綱')
def _(m): m.tube([(.18*math.sin(t),.012+.008*math.sin(t*2.5),.36*math.cos(t)) for t in np.arange(26)/26*2*pi],.011,5,'leather',closed=True,flat=.45,up=(0,1,0)); m.tube([(.10*math.sin(t)+.03,.030+.006*math.sin(t*3),.24*math.cos(t)+.05) for t in np.arange(20)/20*2*pi],.011,5,'leather',closed=True,flat=.45,up=(0,1,0)); knot(m,(0,.035,-.33),.035,'leather'); m.tube([(math.cos(a)*.03,.012,.41+math.sin(a)*.03) for a in np.arange(10)/10*2*pi],.005,5,'iron',closed=True); return m,dict(aod=.06)
@W1('kutsuwa',(.24,.08,.2),'iron','轡と手綱の束')
def _(m): [m.tube([(s*.075+math.cos(a)*.034,.012,math.sin(a)*.034) for a in np.arange(12)/12*2*pi],.0045,5,'iron',closed=True) for s in(-1,1)]; m.tube([(-.045,.014,0),(0,.022,.01)],[.006,.005],6,'iron'); m.tube([(0,.022,.01),(.045,.014,0)],[.005,.006],6,'iron'); m.tube([(math.sin(t)*.07,.02+.014*(t/6.28),.05+.05*math.cos(t)) for t in np.linspace(0,6.28*2.5,28)],.007,4,'leather',flat=.45,up=(0,1,0)); return m,dict(aod=.05)
def saw(m,L_,h,gap=(),mat='iron'):
    n=int(L_/.014); O=[(-L_/2,h/2),(-L_/2,-h/2)]+[(-L_/2+L_*i/n,-h/2-(.007 if i%2 and i not in gap else 0)) for i in range(1,n)]+[(L_/2,-h/2),(L_/2,h/2*.8)]; m.ext(A(O),(),-.0012,.0012,mat)
@W1('nokogiri',(.14,.05,.7),'iron','歯が二つ欠けた鋸')
def _(m): m.push(Tr(0,.012,.10),Ry(pi/2),Rx(-pi/2)); saw(m,.46,.085,(11,13)); m.S.pop(); m.push(Tr(0,.012,-.23)); m.tube([(0,0,.10),(0,0,0),(0,0,-.11)],[.012,.015,.017],8,'plank'); [m.tube([(math.cos(a)*.0145,math.sin(a)*.0145,.07-.012*k) for a in np.arange(7)/7*2*pi],.003,3,'thatch',closed=True) for k in range(4)]; m.S.pop(); return m,dict(aod=.05)
@W1('nokogiri_k',(.16,.04,1.8),'iron','二人挽きの鋸。両端の柄の太さが違う')
def _(m): m.push(Tr(0,.016,0),Ry(pi/2),Rx(-pi/2)); saw(m,1.5,.12); m.S.pop(); [m.tube([(-.11,.018,s*.80),(.09,.018,s*.80)],R,9,'plank') for s,R in((-1,.016),(1,.023))]; return m,dict(aod=.06)
@W1('kanna',(.24,.1,.08),'timber','鉋。刃だけ錆びていない')
def _(m): m.box((0,.022,0),(.115,.020,.034),'plank',ch=.004); m.push(Tr(.005,.052,0),Rz(-.85)); m.box((0,0,0),(.004,.045,.026),'iron',ch=.001); m.box((-.009,.0,0),(.005,.034,.024),'plank',ch=.001); m.S.pop(); m.tube([(-.012,.047,-.032),(-.012,.047,.032)],.003,5,'iron'); r=rng(1); return m,dict(aod=.05)
@W1('rod',(.1,.12,2.8),'bark','釣り竿。糸が巻いてある')
def _(m): m.tube([(0,.05,-1.38),(.01,.045,-.5),(0,.05,.5),(-.01,.02,1.38)],[.015,.011,.007,.003],7,'bark',rough=.04); [m.tube([(math.cos(a)*.017,.049+math.sin(a)*.017,-1.02+.010*k) for a in np.arange(7)/7*2*pi],.004,3,'linen',closed=True) for k in range(7)]; m.tube([(.005,.055,-1.0),(.015,.055,.3),(.02,.012,1.0),(.03,.006,1.2)],.0012,3,'linen'); m.tube([(.03,.006,1.2),(.03,.004,1.235),(.018,.004,1.24)],[.002,.002,.0005],4,'iron'); return m,dict(aod=.08)
@W1('fuetsu_sao',(2.6,.1,.1),'bark','減った柄の釣り竿と糸。x方向')
def _(m): m.tube([(-1.28,.03,0),(-1.05,.03,0),(-.9,.032,0),(0,.045,0),(1.28,.02,.02)],[.017,.011,.015,.010,.003],7,'bark',rough=.04); [m.tube([(x,.032+math.sin(a)*.013,math.cos(a)*.013) for a in np.arange(7)/7*2*pi],.0035,3,'thatch',closed=True) for x in(-.88,-.87,-.2,-.19,.5)]; m.tube([(1.28,.02,.02),(1.0,.006,.06),(.4,.005,.05),(.1,.005,-.04)],.0012,3,'linen'); return m,dict(aod=.08)
@W1('arrow_ground',(.7,.7,.7),'timber','地に立つ矢三本。向きが揃う')
def _(m): [m.push(Tr(x,.0,z),Ry(.1),Rx(-.55+d)) and (arrow(m,.72),m.S.pop()) for x,z,d in((-.20,.14,.0),(.05,.22,.05),(.22,.05,-.04))]; return m,dict(aod=.15)
@W1('arrow_bundle',(.2,.14,.8),'timber','矢の束。羽が二種類')
def _(m): r=rng(8); m.push(Tr(0,.06,-.38),Rx(pi/2)); [m.push(Tr(math.cos(i*2.4)*.011*math.sqrt(i),r.uniform(-.015,.015),math.sin(i*2.4)*.011*math.sqrt(i))) and (arrow(m,.74,'linen' if i%3 else 'tarwood'),m.S.pop()) for i in range(9)]; [m.tube([(math.cos(a)*.040,y,math.sin(a)*.040) for a in np.arange(9)/9*2*pi],.005,4,'leather',closed=True) for y in(.22,.23,.52)]; m.S.pop(); return m,dict(aod=.08)
@W1('bow',(.14,.08,1.5),'timber','弦の外れた弓')
def _(m): t=np.linspace(-1,1,15); m.tube([(.055*(abs(u)**2.2)-.02-.05*max(0,abs(u)-.85)*4,.018,.74*u) for u in t],[.008+.009*(1-abs(u))**.6 for u in t],7,'plank',flat=.7,up=(0,1,0)); [m.tube([(math.cos(a)*.019-.02,.018+math.sin(a)*.016,.014*k-.05) for a in np.arange(8)/8*2*pi],.0045,4,'leather',closed=True) for k in range(8)]; m.tube([(.03,.02,-.73),(.07,.006,-.4),(.02,.006,-.1),(.08,.006,.2),(.05,.006,.38)],.0018,3,'linen'); return m,dict(aod=.06)
@W1('shield',(.7,.14,.8),'timber','伏せた盾。内側の革に指の跡')
def _(m): m.push(Tr(0,.10,0),Rx(pi),Rx(pi/2)); o=A([(-.31,-.36),(-.0,-.40),(.31,-.36),(.33,.05),(.20,.30),(0,.40),(-.20,.30),(-.33,.05)]); m.ext(o,(),-.012,.012,'plank',bev=.004); m.ext(o,[o*.93],.012,.024,'iron',bev=.004); m.S.pop(); m.push(Tr(0,.115,0)); m.box((-.05,.0,0),(.11,.006,.12),'leather',ch=.004); [m.tube([(x,.0,-.08),(x,.05,-.05),(x,.05,.05),(x,.0,.08)],.012,5,'leather',flat=.4) for x in(-.17,.13)]; m.S.pop(); m.push(Tr(0,.088,0),Rx(pi)); m.lathe([(.10,0),(.085,.035),(.04,.06),(0,.066)],16,'iron'); m.S.pop(); return m,dict(aod=.12)
@W1('tomegu',(.12,.03,.1),'bronze','割れた留め具の片方')
def _(m): m.tube([(math.cos(a)*.036,.007,math.sin(a)*.036) for a in np.linspace(.5,4.3,13)],.0075,7,'bronze',flat=1.3,up=(0,1,0)); [m.tube([(math.cos(a)*.036,.010,math.sin(a)*.036),(math.cos(a)*.046,.014,math.sin(a)*.046)],[.008,.004],6,'bronze') for a in(1.4,2.4,3.4)]; m.tube([(-.034,.012,-.02),(.03,.016,.03)],[.003,.001],5,'bronze'); return m,dict(aod=.03)
@W1('makura',(.45,.14,.26),'burlap','枕。真ん中からずれた窪み')
def _(m): m.sheet(lambda u,v: A([(u-.5)*.42,.012+(.11*(1-abs(2*u-1)**4)*(1-abs(2*v-1)**4))**.9*(1-.45*math.exp(-((u-.38)/.16)**2))+.006*math.sin(u*23+v*9),(v-.5)*.23]),12,8,'burlap',.010); m.sheet(lambda u,v: A([(u-.5)*.42,.006,(v-.5)*.23]),3,3,'burlap',.008); return m,dict(aod=.12,ang=70)
@W1('makura_k',(.32,.16,.16),'timber_tar','箱枕。頭の窪みのある布の筒')
def _(m): m.ext(A([(-.13,0),(.13,0),(.10,.085),(-.10,.085)]),(),-.055,.055,'tarwood',bev=.006); m.tube([(-.135,.105,0),(-.10,.118,0),(-.03,.112,0),(.03,.112,0),(.10,.118,0),(.135,.105,0)],[.022,.040,.034,.034,.040,.022],11,'linen',rough=.02); [m.tube([(x,.116+math.sin(a)*.041,math.cos(a)*.041) for a in np.arange(9)/9*2*pi],.003,3,'thatch',closed=True) for x in(-.115,.115)]; return m,dict(aod=.1,ang=60)
@W1('furoshiki',(.45,.3,.4),'dyed','結び目の立つ包み')
def _(m): m.sheet(lambda u,v: (lambda a,q: A([math.cos(a)*q*(.215+.012*math.sin(a*4)),.012+.19*math.sqrt(max(0,1-q**3))+.012*math.sin(a*5+q*7)*q+.03*max(0,.25-q)*4,math.sin(a)*q*.185]))(u*2*pi,v),20,7,'dyed',.008) ; knot(m,(0,.235,0),.036,'dyed'); [m.sheet(lambda u,v,s=s: A([s*(.03+.10*u),.24+.05*math.sin(u*2.6)-.03*u,(v-.5)*(.03+.07*u*(1.2-u))+s*.02*u]),5,3,'dyed',.006) for s in(-1,1)]; return m,dict(aod=.15,ang=70)
@W1('kama',(.3,.05,.4),'iron','草刈り鎌')
def _(m): haft(m,(.0,.016,.17),(.0,.018,-.13),.012); m.push(Tr(0,.018,-.12),Rx(-pi/2)); m.ext(A([(-.012,-.01),(.012,-.01),(.05,.035),(.12,.05),(.20,.02),(.235,-.03),(.19,-.005),(.12,.018),(.05,.0),(.012,-.03)][::-1]),(),-.0018,.0018,'iron',bev=.0006); m.S.pop(); m.tube([(0,.018,-.14),(0,.018,-.10)],.0155,8,'iron'); return m,dict(aod=.05)
@W1('kumade',(.35,.08,1.1),'timber','歯の抜けた熊手')
def _(m): haft(m,(0,.03,.54),(0,.045,-.38),.012); [m.tube([(0,.045,-.38),(-.045*i*.8,.045,-.47),(-.045*i,.012,-.545)],[.006,.006,.003],5,'plank') for i in(-3,-2,0,1,3)]; m.tube([(-.11,.047,-.45),(0,.050,-.44),(.11,.047,-.45)],.006,5,'plank'); lashing(m,(0,.045,-.36),2,.014,.05,4,.003); return m,dict(aod=.08)
@W1('broom',(.3,.14,1.3),'thatch','先が斜めに減った箒')
def _(m): r=rng(9); haft(m,(0,.035,.62),(0,.045,-.30),.012); m.push(Tr(0,.045,-.24)); [m.tube([(math.cos(a)*.022,math.sin(a)*.022,0),(math.cos(a)*.035,math.sin(a)*.03,-.12),(math.cos(a)*.10*q,max(-.036,math.sin(a)*.05*q),-.34+.10*math.cos(a)*q)],[.008,.008,.003],4,'thatch') for a,q in zip(r.uniform(0,6.28,30),r.uniform(.4,1.2,30))]; m.tube([(0,0,.0),(0,0,-.16)],[.032,.05],9,'thatch',rough=.1); [m.tube([(math.cos(a)*(.034+.008*k),math.sin(a)*(.034+.008*k),-.02-.035*k) for a in np.arange(9)/9*2*pi],.005,4,'dyed' if k==1 else 'thatch',closed=True) for k in range(3)]; m.S.pop(); return m,dict(aod=.1)
@W1('houki',(.3,1.2,.14),'thatch','立て掛けた箒。片減り')
def _(m): r=rng(10); haft(m,(0,1.18,0),(0,.36,0),.012); [m.tube([(math.cos(a)*.02,.40,math.sin(a)*.015),(math.cos(a)*.05,.24,math.sin(a)*.03),(math.cos(a)*.12*q,.03+.07*(math.cos(a)*q>.2),math.sin(a)*.045*q)],[.008,.008,.003],4,'thatch') for a,q in zip(r.uniform(0,6.28,34),r.uniform(.3,1.1,34))]; m.tube([(0,.42,0),(0,.22,0)],[.028,.055],9,'thatch',rough=.1,flat=.7); [m.tube([(math.cos(a)*(.032+.006*k),.38-.04*k,math.sin(a)*(.026+.004*k)) for a in np.arange(9)/9*2*pi],.005,4,'thatch',closed=True) for k in range(3)]; return m,dict(aod=.12)
@W1('scarecrow',(1.2,1.8,.3),'timber_grey','腕の片方が下がった案山子。上衣は兵の物',col=[C(0,0,.08,1.7)])
def _(m): m.tube([(0,-.3,0),(.02,1.50,0)],[.034,.028],8,'greywood',rough=.08); m.tube([(-.58,1.34,0),(0,1.28,.0),(.50,1.02,.0)],.021,7,'greywood',rough=.08); m.push(Tr(.02,1.60,0)); egg(m,(0,.02,0),.11,.135,.11,'burlap',12,8); m.tube([(math.cos(a)*.06,-.11,math.sin(a)*.06) for a in np.arange(9)/9*2*pi],.009,5,'thatch',closed=True); m.S.pop(); shirt(m,0,1.38,.46,.72,'dyed',4,()); [m.tube([(s*.18,1.34 if s<0 else 1.24,0),(s*.36,1.33 if s<0 else 1.12,.0),(s*.50,1.335 if s<0 else 1.02,.0)],[.075,.06,.065],9,'dyed',flat=.6,up=(0,0,1),rough=.06) for s in(-1,1)]; [m.box((0,1.30-.11*k,.026),(.016,.016,.004),'bronze',ch=.004) for k in range(5)]; m.box((-.12,1.15,.026),(.05,.035,.003),'leather'); straw(m,(-.62,1.30,0),.05,.05,9,rng(2),.14,.05); straw(m,(.55,.97,0),.05,.05,9,rng(3),.14,.05); return m,dict(aod=.3,ang=65)
def kitebone(m,W,H,sail,brk=1):
    m.tube([(0,0,H/2),(0,.012,0),(0,0,-H/2)],.006,5,'bark'); m.tube([(-W/2,0,-H*.18),(0,.02,-H*.16)]+([(W/2,0,-H*.18)] if not brk else [(W*.27,.05,-H*.16),(W*.38,.0,-H*.05)]),.0055,5,'bark'); m.tube([(-W*.36,0,H*.20),(0,.014,H*.20),(W*.36,0,H*.20)],.005,5,'bark')
    q=[(0,.0,-H/2),(-W/2,.0,-H*.18),(-W*.36,.0,H*.20),(0,.0,H/2),(W*.36,.0,H*.20),(W/2 if not brk else W*.38,.0,-H*.18 if not brk else -H*.05)]; m.tube(q,.0022,3,'thatch',closed=True)
    if sail: o=A([(x,-z) for x,_,z in q]); m.push(Rx(-pi/2)); m.ext(o,(),-.006,-.003,sail,grid=W*.22); m.S.pop()
@W1('kite',(.9,.1,1.1),'linen','骨の一本折れた凧。尾が長い')
def _(m): m.push(Tr(0,.03,-.10),Rx(.05)); kitebone(m,.84,.80,'linen'); m.S.pop(); m.tube([(0,.012,.30),(.06,.02,.40),(-.05,.01,.50),(.05,.012,.62),(.0,.01,.72)],.004,4,'thatch'); [m.sheet(lambda u,v,z=z,i=i: A([(u-.5)*.10+.02*math.sin(i*3),.012+.012*math.sin(u*pi),z+(v-.5)*.03]),3,1,'dyed',.003) for i,z in enumerate((.40,.50,.60,.70))]; return m,dict(aod=.06,ang=65)
@W1('tako_hone',(1.6,1.9,.2),'bark','紙の無い凧の骨。立て掛けて使う')
def _(m): m.push(Tr(0,.93,0),Rx(pi/2+.06)); kitebone(m,1.5,1.8,None,0); m.tube([(-.75,0,-.32),(0,.02,.90)],.004,4,'thatch'); m.tube([(.75,0,-.32),(0,.02,.90)],.004,4,'thatch'); [lashing(m,(0,.016,z),0,.012,.03,2,.003) for z in(-.29,.36)]; m.S.pop(); return m,dict(aod=.1)
@W1('coin_spill',(.5,.03,.4),'bronze','日付の側を上に揃えた銭')
def _(m): r=rng(11); [m.push(Tr(r.normal(0,.10),.002+.0035*(i%3),r.normal(0,.08)),Ry(r.uniform(0,6)),Rx(r.uniform(-.05,.05))) and (m.lathe([(.0045,-.0015),(.0125,-.0015),(.0125,.0015),(.0045,.0015)],10,'bronze'),m.S.pop()) for i in range(34)]; return m,dict(aod=.02)
@W1('hatch',(1.2,.2,1.2),'timber_tar','船の上げ蓋。輪が付く')
def _(m): m.push(Tr(0,.05,0),Rx(.05)); r=rng(12); [m.box((-.50+.20*i,.02,0),(.097,.020,.57),'tarwood',ch=.005,j=.004) for i in range(6)]; [m.box((0,-.018,z),(.58,.020,.05),'tarwood',ch=.004) for z in(-.4,.4)]; m.push(Tr(.05,.048,.30)); m.tube([(math.cos(a)*.06,.012,math.sin(a)*.06) for a in np.arange(14)/14*2*pi],.010,6,'iron',closed=True); m.box((0,.0,-.06),(.025,.012,.018),'iron',ch=.004); m.S.pop(); nails(m,[(-.50+.20*i+s*.05,.040,z) for i in range(6) for s in(-1,1) for z in(-.4,.4)],.008,ax=1); m.S.pop(); return m,dict(aod=.15)
@W1('kaji',(1.1,1.7,.3),'timber_tar','縛られた舵輪の柱と舵。縄は切ったまま',col=[C(0,0,.3,1.5)])
def _(m): m.push(Rz(.06)); [m.ext(A(o),(),-.035,.035,'tarwood',bev=.008) for o in([(-.42,0),(-.02,0),(-.02,1.30),(-.25,1.05),(-.45,.55)],[(0,0),(.28,.02),(.25,1.65),(0,1.62)])]; [m.box((-.05+.02*i,y,0),(.36-.05*i,.030,.045),'iron',ch=.004) for i,y in enumerate((.25,.75,1.15))]; m.S.pop(); [m.tube([(.0+.30*math.cos(a),.92+.05*k+.03*math.cos(a),.075*math.sin(a)) for a in np.arange(12)/12*2*pi],.016,5,'thatch',closed=True) for k in(0,1)]; m.tube([(.29,.95,.05),(.42,.6,.10),(.46,.15,.12),(.40,.02,.2)],[.016,.015,.015,.02],6,'thatch'); return m,dict(aod=.25)
@W1('axe_stump',(.7,.95,.7),'bark','切り株に刺さった斧。柄が +z',col=[C(0,0,.28,.5)])
def _(m): m.push(Tr(0,-.02,0)); m.scan('stump_a',(.72,.46,.70),near=1); m.S.pop(); m.push(Tr(0,.52,-.06),Rx(.62)); m.tube([(0,.0,0),(0,.02,.32),(0,-.01,.66)],[.016,.014,.019],8,'plank'); m.push(Ry(0)); m.hull([(s*.018,y,z) for s in(-1,1) for y,z in((.05,-.03),(.05,.035),(-.03,-.03),(-.03,.035))]+[(0,-.15,-.075),(0,-.15,.06),(0,-.155,-.01)],'iron'); m.S.pop(); m.S.pop(); return m,dict(aod=.3)
@W1('sketch',(.5,.05,.4),'timber','炭で描いた下絵の板。船と人の輪郭')
def _(m): m.box((0,.014,0),(.23,.012,.18),'plank',ch=.004,j=.003); Y=.0265; [m.tube([(x,Y,z) for x,z in q],.0022,3,'tarwood') for q in([(-.17,.02),(-.10,.07),(.04,.07),(.12,.01),(-.17,.02)],[(-.03,.02),(-.03,-.11),(.06,-.02)],[(.16,.10),(.16,.03),(.15,-.01),(.17,-.03),(.18,.0),(.16,.03)],[(-.20,.12),(-.08,.105),(.05,.125),(.20,.11)])]; m.tube([(.10,.032,-.13),(.17,.032,-.10)],[.007,.006],6,'tarwood'); return m,dict(aod=.05)
@W1('masu',(.24,.18,.24),'timber','升。底が上げてある。中に塩')
def _(m): [m.push(Ry(k*pi/2),Tr(0,.07,.095)) and (m.box((0,0,0),(.103 if k%2==0 else .087,.07,.008),'plank',ch=.002),m.S.pop()) for k in range(4)]; m.box((0,.06,0),(.088,.005,.088),'plank'); m.push(Tr(0,.062,0)); mound(m,.080,.080,.03,'salt',3,14,3); m.S.pop(); return m,dict(aod=.08)
@W1('masu_2',(.22,.17,.22),'timber_grey','升。山盛りの黒い砂')
def _(m): [m.push(Ry(k*pi/2),Tr(0,.06,.095)) and (m.box((0,0,0),(.103 if k%2==0 else .087,.06,.008),'greywood',ch=.002),m.S.pop()) for k in range(4)]; m.box((0,.10,0),(.088,.005,.088),'blacksand'); m.push(Tr(0,.10,0)); mound(m,.092,.092,.07,'blacksand',4,16,3); m.S.pop(); return m,dict(aod=.08)
@W1('hakari_nawa',(.5,.12,.5),'thatch','等しい間の結び目の縄')
def _(m): f=lambda t: A([math.cos(t)*(.20-.012*t),.012+.003*t,math.sin(t)*(.20-.012*t)]); m.tube([f(t) for t in np.linspace(0,11,46)],.0085,5,'thatch'); [egg(m,f(t),.018,.016,.018,'thatch',7,4) for t in np.arange(.4,11,.85)]; return m,dict(aod=.06,ang=60)
@W1('nawa_waku',(.7,.35,.7),'thatch','巻いた太綱。結び目が等間隔に二十',col=[C(0,0,.3,.28)])
def _(m): [m.tube([(math.cos(a)*(.29-.004*k),.032+.056*k,math.sin(a)*(.29-.004*k)) for a in np.arange(18)/18*2*pi],.031,7,'thatch',closed=True,rough=.05,seed=k) for k in range(5)]; [egg(m,(math.cos(a)*.30,.045+.07*(i%4),math.sin(a)*.30),.045,.040,.045,'thatch',8,5) for i,a in enumerate(np.arange(20)/20*2*pi)]; m.tube([(.29,.29,0),(.32,.2,.14),(.36,.04,.18)],.030,7,'thatch',rough=.06); return m,dict(aod=.2,ang=60)
@W1('nawa_ito',(3.6,.12,.3),'thatch','地を這う切れ綱。片端が燃え跡。x方向')
def _(m): m.tube([(x,.022+.012*math.sin(x*7)**2,.10*math.sin(x*2.2)) for x in np.linspace(-1.75,1.55,22)],.020,6,'thatch',rough=.05); m.tube([(1.55,.022,.10*math.sin(3.4)),(1.70,.02,-.06),(1.78,.01,-.08)],[.021,.016,.004],6,'tarwood',rough=.15); [m.tube([(-1.75,.022,.10*math.sin(-3.85)),(-1.86,.01,.02+.03*i)],[.009,.002],4,'thatch') for i in range(4)]; return m,dict(aod=.1)
@W1('grass_knot',(.3,.3,.3),'weed','結んだ草の道しるべ')
def _(m): r=rng(13); [m.tube([(s*(.04+.03*r.random()),0,r.uniform(-.04,.04)),(s*.025,.10,r.uniform(-.015,.015)),(-s*.02,.17,.0),(-s*r.uniform(.05,.13),.25+r.uniform(-.03,.05),r.uniform(-.06,.06))],[.005,.004,.004,.001],3,'weed') for i in range(26) for s in((-1,1)[i%2],)]; knot(m,(0,.155,.0),.030,'weed'); return m,dict(aod=.1,ang=70)
@W1('fish_dry',(.6,.3,.1),'fish','串に刺した干物三尾。一尾は半分')
def _(m): m.tube([(-.29,.22,0),(.29,.235,0)],.006,6,'plank'); [m.push(Tr(x,.20,0),Rz(-pi/2),Tr(.09,0,0)) and (fishd(m,.24,i,True),m.S.pop()) for i,x in enumerate((-.17,0))]; m.push(Tr(.17,.21,0),Rz(-pi/2),Tr(.05,0,0)); fbone(m,.16); m.S.pop(); [m.tube([(s*.27,0,-.03),(s*.27,.25,0)],.007,5,'plank') for s in(-1,1)]; return m,dict(aod=.1)
@W1('armor',(.6,.6,.4),'iron','座らせた胴鎧。紐は解いてある',col=[C(0,0,.22,.5)])
def _(m): m.push(Sc(1,1,.74)); m.lathe([(.20,0),(.215,.06),(.20,.20),(.235,.36),(.215,.48),(.13,.53)],22,'iron'); m.lathe([(.125,.525),(.205,.47),(.225,.36),(.19,.20),(.205,.06),(.195,0)],22,'leather'); [m.lathe([(R+.002,y-.012),(R+.012,y),(R+.002,y+.012)],22,'iron') for R,y in((.215,.055),(.212,.13),(.203,.20))]; m.tube([(0,.22,.205),(0,.36,.238),(0,.46,.222)],[.012,.016,.010],6,'iron'); m.S.pop(); [m.tube([(s*.10,.52,-.09),(s*.12,.585,0),(s*.11,.52,.10)],.032,7,'leather',flat=.25,up=(1,0,0)) for s in(-1,1)]; [m.tube([(s*.21,.15+.15*k,.05),(s*.27,.08+.10*k,.09),(s*(.29+.03*k),.01,.13)],.005,4,'leather') for s in(-1,1) for k in(0,1)]; return m,dict(aod=.2,ang=50)
@W1('scabbard',(.08,.07,.95),'leather','空の鞘')
def _(m): m.tube([(0,.022,-.46),(0,.022,0),(.02,.018,.40),(.025,.014,.46)],[.032,.029,.022,.006],9,'leather',flat=.45,up=(0,1,0)); m.tube([(0,.022,-.47),(0,.022,-.42)],.035,9,'bronze',flat=.48,up=(0,1,0)); m.tube([(.02,.018,.36),(.025,.013,.475)],[.025,.006],9,'bronze',flat=.48,up=(0,1,0)); [m.tube([(math.cos(a)*.036,.022+math.sin(a)*.018,-.30+.03*k) for a in np.arange(9)/9*2*pi],.005,4,'leather',closed=True) for k in range(2)]; m.tube([(.03,.02,-.29),(.07,.006,-.15),(.05,.005,.0)],.005,4,'leather',flat=.4); return m,dict(aod=.05)
@W1('pot_hung',(.4,1.3,.4),'iron','枝から下がる鍋。原点は下の地面、紐は上へ1.3m')
def _(m): m.push(Tr(0,.42,0),Rz(.06)); pot(m,[(0,.0),(.08,.0),(.14,.05),(.155,.12),(.14,.18),(.152,.20)],18,'iron',.007); handle(m,(0,.19,0),.148,.14,.006,'iron'); m.S.pop(); m.tube([(-.01,.745,0),(.0,1.3,0)],.006,5,'thatch'); knot(m,(-.01,.78,0),.018); return m,dict(aod=.2,ang=50)
@W1('rope_ladder',(.45,2.4,.3),'thatch','綱梯子。下から三段目が切れる')
def _(m): [m.tube([(s*.19+.012*math.sin(y*5),y,.03*math.sin(y*2+s)) for y in np.linspace(2.4,.02,14)],.012,5,'thatch',rough=.05) for s in(-1,1)]; [m.tube([(-.21,.25+.30*i,.0),(.21,.25+.30*i+.02*math.sin(i*2),.02)],.014,7,'greywood',rough=.05) if i!=2 else m.tube([(-.21,.86,0),(-.18,.66,.05),(-.17,.55,.04)],[.014,.013,.005],6,'greywood') for i in range(8)]; return m,dict(aod=.15)
@W1('nawa_bashigo',(.45,1.6,.2),'thatch','縄梯子の上端、縁に掛かる。鉄の鉤つき')
def _(m): [m.tube([(s*.18,1.58,-.16),(s*.18,1.585,-.02),(s*.18,1.50,.05),(s*.185,.8,.05),(s*.17,.0,.06)],.013,5,'thatch',rough=.05) for s in(-1,1)]; [m.tube([(s*.18,1.55,-.18),(s*.18,1.60,-.14),(s*.18,1.60,-.02),(s*.18,1.54,.03)],.010,6,'iron') for s in(-1,1)]; [m.tube([(-.20,.12+.27*i,.055),(0,.10+.27*i,.06),(.20,.12+.27*i,.055)],.012,6,'thatch',rough=.06) for i in range(6)]; return m,dict(aod=.12)
@W1('shackle',(.4,.12,.25),'iron','断った足枷。片足ぶん')
def _(m): m.tube([(math.cos(a)*.055-.08,.018,math.sin(a)*.055) for a in np.linspace(.5,5.7,14)],.013,7,'iron',flat=1.4,up=(0,1,0)); m.box((-.02,.02,.0),(.012,.018,.016),'iron',ch=.003); chain(m,[(-.02,.012,.0),(.08,.012,.04),(.17,.012,-.02)],.016,.005,n=5,sg=8); return m,dict(aod=.05)
@W1('coffin_broken',(1.2,.7,2.5),'timber_tar','側板の外れた棺。中は空',col=[B(-.3,0,.12,1.1,.5)])
def _(m):
    r=rng(14); m.gs=.8; m.push(Rz(.04)); m.push(Tr(0,.03,0),Rx(pi/2)); m.ext(CO,(),-.03,0,'tarwood'); m.S.pop()
    for i in range(6):
        a,b=CO[i],CO[(i+1)%6]; d=b-a; L_=np.linalg.norm(d); n_=A([d[1],-d[0]])/L_; n_=n_ if n_@((a+b)/2)>0 else -n_
        for k in range(2):
            if (i,k) in((1,0),(1,1),(2,1)): continue
            m.beam((a[0]-n_[0]*.014,.17+.25*k,a[1]-n_[1]*.014),(b[0]-n_[0]*.014,.17+.25*k,b[1]-n_[1]*.014),.028,.244,'tarwood',j=.004,ch=.004)
    m.S.pop(); m.box((.62,.02,.18),(.12,.014,.80),'tarwood',ch=.004,ry=.12); m.box((.60,.05,-.35),(.12,.014,.42),'tarwood',ch=.004,ry=-.4,rz=.14); [tnail(m,(r.uniform(.4,.8),r.uniform(-.8,.8)),r.uniform(0,6),.02) for i in range(5)]; return m,dict(aod=.35)
def kannuki_(m):
    t=np.linspace(-1,1,11); V=[]; F=[]
    for u in t: V+=[(1.08*u,.055+.045*(1-u*u)+y,z) for y,z in((-.05,-.06),(.05,-.06),(.05,.06),(-.05,.06))]
    for i in range(10):
        for k in range(4): p,q=i*4+k,i*4+(k+1)%4; F+=[(p,q,q+4),(p,q+4,p+4)]
    F+=[(0,2,1),(0,3,2),(40,41,42),(40,42,43)]; V=A(V); c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]); m.add(V,F if c[2]<0 else [f[::-1] for f in F],'plank',g=0); [m.box((x,.055+.045*(1-(x/1.08)**2),0),(.022,.054,.064),'iron',ch=.003) for x in(-.8,.8)]
@W1('kannuki',(2.2,.16,.2),'timber','外から外した閂。真ん中が反る')
def _(m): kannuki_(m); return m,dict(aod=.1)
@W1('sextant',(.3,.24,.2),'bronze','星を測る輪。腕が曲がる')
def _(m): m.push(Tr(0,.115,0),Rx(-.35)); m.tube([(math.cos(a)*.10,math.sin(a)*.10,0) for a in np.arange(22)/22*2*pi],.0065,6,'bronze',closed=True); m.tube([(math.cos(a)*.075,math.sin(a)*.075,0) for a in np.arange(18)/18*2*pi],.004,5,'bronze',closed=True); [m.box((math.cos(a)*.10,math.sin(a)*.10,.007),(.006,.001,.001),'tarwood',rz=a) for a in np.arange(24)/24*2*pi]; m.tube([(-.10,0,0),(.10,0,0)],.0035,5,'bronze'); m.tube([(-.06,-.07,.008),(0,0,.010),(.05,.06,.012),(.075,.115,.035)],[.005,.006,.005,.003],6,'bronze'); m.tube([(0,.10,0),(0,.125,0)],.006,6,'bronze'); m.S.pop(); m.box((0,.008,.03),(.09,.008,.06),'plank',ch=.003); return m,dict(aod=.06)
@W1('star_stones',(1.6,.1,1.4),'rock','星の並びに置いた石十二。一つだけ白い')
def _(m): [pebble(m,(x,.03,z),s,i,'rock' if i!=4 else 'salt') for i,(x,z,s) in enumerate(((-.7,-.5,.05),(-.45,-.35,.07),(-.2,-.42,.05),(.05,-.2,.06),(.25,.0,.09),(.05,.15,.05),(-.2,.3,.06),(-.5,.5,.05),(.5,.15,.06),(.68,.4,.05),(.45,-.35,.05),(.7,-.55,.07)))]; return m,dict(aod=.1,ang=50)
@W1('omori_ishi',(.3,.2,.24),'rock','縄を十字に掛けた重し石')
def _(m): pebble(m,(0,.085,0),.125,6,'rock',(1.05,.8,.9)); [m.tube([(math.cos(a)*(.140 if k else .02),.095+math.sin(a)*.100,math.cos(a)*(.02 if k else .125)) for a in np.arange(13)/13*2*pi],.010,5,'thatch',closed=True) for k in(0,1)]; knot(m,(0,.205,0),.024); return m,dict(aod=.1)
@W1('wool',(.4,.2,.3),'linen','柵の枝に絡む羊の毛')
def _(m): m.tube([(-.20,.02,0),(0,.05,.02),(.20,.03,-.02)],[.016,.014,.010],7,'bark',rough=.1); r=rng(15); [m.sheet(lambda u,v,x=x,z=z,s=s,q=q: A([x+math.cos(u*6.28)*v*s*(1+.4*math.sin(u*19+q)),.055+.05*(1-v*v)+.012*math.sin(u*25+v*9),z+math.sin(u*6.28)*v*s*.8]),12,3,'linen',.010) for x,z,s,q in((-.05,0,.10,1),(.07,.03,.08,2),(-.12,-.03,.06,3))]; [m.tube([(.0,.05,.03),(r.uniform(-.15,.15),.03,.10),(r.uniform(-.2,.2),.006,.14)],[.006,.004,.001],4,'linen') for i in range(7)]; return m,dict(aod=.08,ang=75)
@W1('anvil',(.6,.6,.35),'iron','小さな鉄床。角が欠ける。台は切り株',col=[C(0,0,.2,.55)])
def _(m): m.tube([(0,-.05,0),(0,.18,0),(0,.36,0)],[.20,.17,.165],12,'bark',rough=.05); m.box((0,.385,0),(.12,.025,.075),'iron',ch=.008); m.box((0,.44,0),(.065,.045,.045),'iron',ch=.01); m.box((-.02,.515,0),(.15,.042,.065),'iron',ch=.010,j=.004); m.tube([(.12,.52,0),(.20,.53,0),(.29,.545,0)],[.052,.036,.006],10,'iron'); m.push(Tr(-.05,.578,.02),Ry(.7)); hammer(m,.26,(.036,.016,.016)); m.S.pop(); return m,dict(aod=.2)
def bellows_(m):
    o=A([(-.10,-.38),(.10,-.38),(.24,-.15),(.26,.10),(.16,.30),(.05,.36),(-.05,.36),(-.16,.30),(-.26,.10),(-.24,-.15)]); top=lambda z: .25+.13*(z+.38)/.74   # z=-.38 が口、+z が柄の側
    [m.add(*_slab(o,(lambda z: .035),(lambda z: .060)),'plank'),m.add(*_slab(o,(lambda z: top(z)-.012),(lambda z: top(z)+.013)),'plank')]
    n=len(o); K_=6; V=[]
    for k in range(K_): t=k/(K_-1); q=.985+(.05 if k%2 else -.02); V+=[(x*q,.060+t*(top(z)-.012-.060),z*q) for x,z in o]
    F=[]
    for k in range(K_-1):
        for i in range(n):
            if k in(2,3) and i==3: continue
            p,q=k*n+i,k*n+(i+1)%n; F+=[(p,q+n,q),(p,p+n,q+n)]
    m.add(V,F,'leather'); m.add(A(V)*A([.96,1,.96]),[f[::-1] for f in F],'leather'); m.tube([(0,.15,-.34),(0,.12,-.50)],[.028,.013],9,'iron'); [m.tube([(0,y,.34),(0,y+.03*s,.50)],[.020,.022],8,'plank') for y,s in((.047,0),(.375,1))]
def _slab(o,lo,hi):
    n=len(o); V=[(x,lo(z),z) for x,z in o]+[(x,hi(z),z) for x,z in o]; F=[(0,i+1,i) for i in range(1,n-1)]+[(n,n+i,n+i+1) for i in range(1,n-1)]+[f for i in range(n) for j in((i+1)%n,) for f in((i,j,n+j),(i,n+j,n+i))]; V=A(V); c=np.cross(V[n+1]-V[n],V[n+2]-V[n])[1]; return V,(F if c>0 else [f[::-1] for f in F])
@W1('bellows',(.6,.4,1.),'leather','革の破れた鞴')
def _(m): bellows_(m); return m,dict(aod=.15,ang=35)
def mold_(m):
    """伏せた半割りの型。切り口を上に向け、内側の鐘の形が見える"""
    P_=[(.30,-.36),(.24,-.25),(.19,-.05),(.16,.12),(.08,.20),(.0,.215)]; O_=[(.38,-.36),(.33,-.20),(.28,.0),(.25,.18),(.15,.29),(0,.31)]; r=rng(2); n=12; f=lambda q,j,e=0: (math.cos(pi*j/n)*q[0]*(1+e),.36-math.sin(pi*j/n)*q[0]*(1+e),q[1])
    k=len(P_); V=[f(q,j) for q in P_ for j in range(n+1)]+[f(q,j,r.uniform(-.03,.03)) for q in O_ for j in range(n+1)]; N=n+1; F=[]
    for i in range(k-1):
        for j in range(n): p=i*N+j; F+=[(p,p+N+1,p+1),(p,p+N,p+N+1)]; p+=k*N; F+=[(p,p+1,p+N+1),(p,p+N+1,p+N)]
        for j,s in((0,1),(n,-1)): a,b=i*N+j,(i+1)*N+j; g=[(a,b,b+k*N),(a,b+k*N,a+k*N)]; F+=[t[::s] for t in g]
    F+=[t for j in range(n) for t in((j,j+1,k*N+j+1),(j,k*N+j+1,k*N+j))]; V=A(V); c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]]); 
    m.add(V,F if c@(A([0,.36,-.3])-V[F[0][0]])>0 else [t[::-1] for t in F],'clay'); [egg(m,(r.uniform(-.06,.06),.13,r.uniform(-.2,.1)),.010,.006,.010,'iron',7,4) for i in range(8)]; [m.tube([(math.cos(a)*.37,.36-math.sin(a)*.37,z) for a in np.linspace(.1,pi-.1,10)],.012,5,'thatch') for z in(-.25,-.23)]
@W1('mold',(.8,.45,.8),'clay','鐘の鋳型の半分。底に銀の粒',col=[C(0,0,.36,.35)])
def _(m): mold_(m); return m,dict(aod=.2,ang=48)
@W1('kouro',(.3,.35,.3),'bronze','灰の残る香炉')
def _(m): [m.tube([(math.cos(a)*.11,0,math.sin(a)*.11),(math.cos(a)*.12,.05,math.sin(a)*.12),(math.cos(a)*.09,.10,math.sin(a)*.09)],[.014,.016,.022],7,'bronze') for a in(.5,2.6,4.7)]; m.push(Tr(0,.08,0)); m.lathe([(0,0),(.07,.0),(.125,.05),(.135,.11),(.115,.155),(.13,.17),(.118,.17),(.10,.14)],18,'bronze'); m.S.pop(); m.push(Tr(0,.225,0)); mound(m,.108,.108,.02,'ash',4,14,3); m.S.pop(); [m.tube([(s*.13,.20,-.02),(s*.165,.25,-.015),(s*.165,.25,.015),(s*.13,.20,.02)],.008,6,'bronze') for s in(-1,1)]; [m.tube([(x,.24,z),(x+.01,.31+z,z)],.0025,4,'peat') for x,z in((-.02,.01),(.02,-.01),(.0,.03))]; return m,dict(aod=.12,ang=50)
@W1('kuji',(.4,.05,.3),'timber','籤の棒六本。一本だけ短い')
def _(m): r=rng(16); [m.box((-.10+.04*i,.007,r.uniform(-.01,.01)-(.0 if i!=4 else .035)),(.010,.0025,.12 if i!=4 else .075),'plank' if i%2 else 'greywood',ch=.001,ry=r.uniform(-.08,.08)) for i in range(6)]; return m,dict(aod=.03)
@W1('sumi_line',(.9,.04,.5),'stone','墨線だけ引いた石板')
def _(m): m.box((0,.014,0),(.44,.018,.24),'stone',ch=.006,j=.006); [m.box((0,.0325,z),(.40,.0005,.0018),'tarwood',ry=.004) for z in(-.12,.02,.13)]; [m.box((x,.0325,0),(.0018,.0005,.20),'tarwood') for x in(-.25,.12)]; return m,dict(aod=.06)
@W1('scaffold',(2.6,3.2,1.2),'bark','残した足場。上の段に手袋',col=[C(x,z,.06,3.1) for x in(-1.15,1.15) for z in(-.5,.5)])
def _(m):
    r=rng(17); [m.tube([(x,-.3,z),(x+r.uniform(-.03,.03),1.6,z),(x*.99,3.15+r.uniform(-.1,.1),z)],[.050,.044,.038],8,'bark',rough=.06,seed=int(x*3+z*9)) for x in(-1.15,0,1.15) for z in(-.5,.5)]; [m.tube([(-1.3,y,z),(1.3,y+.02,z)],.034,7,'bark',rough=.06) for y in(1.35,2.55) for z in(-.5,.5)]; [m.tube([(x,y+.05,-.62),(x,y+.05,.62)],.032,7,'bark',rough=.06) for y in(1.35,2.55) for x in(-1.0,0,1.0)]; m.tube([(-1.2,.1,.54),(1.2,2.5,.54)],.03,7,'bark',rough=.06)
    [m.box((-.02+r.uniform(-.05,.05),1.46,-.42+.21*i),(1.22,.016,.10),'greywood',ch=.004,j=.004) for i in range(4)]; [m.box((-.25+r.uniform(-.05,.05),2.66,-.42+.21*i),(.95,.016,.10),'greywood',ch=.004,j=.004) for i in range(4) if i!=2]; [lashing(m,(x,y,z),1,.056,.08,3,.009) for x in(-1.15,1.15) for y in(1.36,2.56) for z in(-.5,.5)]; m.push(Tr(.3,2.68,.18),Ry(.6)); glove(m,1); m.S.pop(); return m,dict(aod=.5)
@W1('charcoal',(.9,.35,.7),'tarwood','炭の山。掻き出し棒が刺さる')
def _(m): r=rng(18); m.push(Tr(0,-.02,0)); mound(m,.40,.30,.20,'ash',5,20,4); m.S.pop(); [m.push(Tr(math.cos(a)*q*.42,.02+.20*max(0,1-q)**1.2,math.sin(a)*q*.32),Ry(r.uniform(0,6)),Rx(r.uniform(-.4,.4))) and (m.tube([(0,0,-r.uniform(.04,.09)),(0,.004,r.uniform(.04,.09))],r.uniform(.016,.030),6,'tarwood',rough=.15,seed=i),m.S.pop()) for i,(a,q) in enumerate(zip(r.uniform(0,6.28,34),np.sqrt(r.uniform(0,1.1,34))))]; m.tube([(.1,.12,.02),(.30,.24,.20),(.48,.34,.36)],[.008,.009,.010],6,'iron'); return m,dict(aod=.15,ang=50)
@W1('bone_bundle',(.3,.2,1.),'bone','紐で括った細い骨')
def _(m): r=rng(19); [bone(m,(math.cos(i*2.4)*.034*math.sqrt(i),.085+math.sin(i*2.4)*.030*math.sqrt(i),-r.uniform(.36,.46)),(math.cos(i*2.4)*.034*math.sqrt(i),.085+math.sin(i*2.4)*.030*math.sqrt(i),r.uniform(.36,.46)),.013,i) for i in range(6)]; [m.tube([(math.cos(a)*.098,.085+math.sin(a)*.078,z) for a in np.arange(12)/12*2*pi],.008,5,'thatch',closed=True) for z in(-.16,-.14,.17)]; knot(m,(.02,.17,-.15),.022); return m,dict(aod=.1,ang=60)
@W1('tooth_row',(1.2,.12,.25),'rock','歯に似た石と、本物の歯一つ')
def _(m):
    r=rng(20)
    for i in range(9): x=-.52+.13*i; mt='rock' if i!=5 else 'bone'; m.tube([(x-.012,.0,.0),(x,.045,.0),(x+.006,.10+r.uniform(-.015,.01),.01)],[.036,.030,.010],8,mt,rough=.10 if i!=5 else .02,flat=.75,seed=i)
    return m,dict(aod=.08,ang=55)
@W1('button_row',(.7,.03,.1),'shell','並べた釦五つ')
def _(m): [m.push(Tr(-.26+.13*i,.004,.004*(i%2))) and (m.lathe([(.017,0),(.017,.003),(.014,.0045),(.011,.003),(0,.003)],12,('shell','plank','bone','bronze','shell')[i]),[m.box((s*.004,.0035,0),(.0014,.0004,.0014),'tarwood') for s in(-1,1)],m.S.pop()) for i in range(5)]; return m,dict(aod=.02)
def candy_(m,x,z,a,mat): m.push(Tr(x,.012,z),Ry(a)); egg(m,(0,0,0),.017,.011,.012,mat,8,5); [m.sheet(lambda u,v,s=s: A([s*(.014+.022*u),.003*math.sin(v*9),(v-.5)*(.008+.024*u)]),2,3,mat,.0015) for s in(-1,1)]; m.S.pop()
@W1('candy',(.14,.05,.12),'dyed','捻った菓子の包み三つ')
def _(m): candy_(m,-.03,.01,.3,'dyed'); candy_(m,.03,.025,1.4,'linen'); candy_(m,.015,-.03,-.5,'dyed'); return m,dict(aod=.03,ang=65)
@W1('mochi',(.18,.06,.12),'wax','半分に割った餅')
def _(m): [m.push(Tr(s*.038,0,.004*s),Ry(s*.12)) and (m.lathe([(0,0),(.036,.002),(.044,.016),(.036,.032),(0,.038)],14,'wax',a0=(0 if s>0 else pi),a1=(pi if s>0 else 2*pi)),m.add([(0,.0,-.036),(0,.016,-.044),(0,.034,-.03),(0,.034,.03),(0,.016,.044),(0,.0,.036)],[t[::(1 if s<0 else -1)] for t in((0,2,1),(0,3,2),(0,4,3),(0,5,4))],'linen'),m.S.pop()) for s in(-1,1)]; return m,dict(aod=.04,ang=60)
@W1('fan',(.4,.04,.3),'linen','開いた扇。骨が一本折れる')
def _(m): n=11; [m.tube([(0,.008,.12),(math.sin(-1.05+2.1*i/(n-1))*(.24 if i!=7 else .13),.010+.004*(i%2),.12-math.cos(-1.05+2.1*i/(n-1))*(.24 if i!=7 else .13))],[.004,.0025],4,'plank') for i in range(n)]; m.sheet(lambda u,v: (lambda a,R: A([math.sin(a)*R,.012+.006*(int(round(u*20))%2),.12-math.cos(a)*R]))(-1.05+2.1*u,.115+.125*v),20,2,'linen',.0018,lambda u,v: not(.62<u<.70 and v>.5)); return m,dict(aod=.03,ang=50)
@W1('uchiwa',(.28,.4,.04),'linen','焦げた団扇。立て掛けて使う')
def _(m): m.tube([(0,0,0),(0,.20,0)],[.009,.007],6,'bark'); [m.tube([(0,.16,0),(math.sin(a)*.08,.25,0),(math.sin(a)*.125,.27+math.cos(a)*.115,0)],.0022,3,'bark') for a in np.linspace(-1.25,1.25,9)]; o=A([(math.sin(a)*.13,.265+math.cos(a)*.125) for a in np.linspace(-2.3,2.3,18)][::-1]); q=o.copy(); w=(o[:,0]>.05)&(o[:,1]>.33); q[w]*=A([.80,.96]); m.ext(q,(),-.0015,.0015,'linen'); return m,dict(aod=.05)
# 白潟の入口
@DR('shio','jar_a',(.62,.78,.62),'clay','素焼きの甕。肩に縄目、口は布と紐。口の一か所が欠ける',col=[C(0,0,.28,.72)],small=1)
def _(m): pot(m,[(0,0),(.15,0),(.18,.02),(.27,.20),(.30,.38),(.26,.54),(.16,.63),(.15,.68),(.185,.72)],20,'clay'); [m.tube([(math.cos(a)*(R+.004),y+.008*math.sin(a*14),math.sin(a)*(R+.004)) for a in np.arange(28)/28*2*pi],.008,4,'clay',closed=True) for R,y in((.272,.51),(.245,.565))]; m.sheet(lambda u,v: (lambda a,R: A([math.cos(a)*R,.735-.0*v-(.11*((v-.62)/.38)**1.2 if v>.62 else -.012*math.sin(v*5)),math.sin(a)*R]))(u*2*pi,.19*min(1,v/.62)+.03*max(0,v-.62)*(1+.5*math.sin(u*2*pi*7))),20,6,'linen',.007,lambda u,v: not(v>.8 and .1<u<.18)); m.tube([(math.cos(a)*.185,.685,math.sin(a)*.185) for a in np.arange(14)/14*2*pi],.007,5,'thatch',closed=True); return m,dict(aod=.25,ang=52)
@DR('shio','jar_b',(.42,.5,.42),'clay','素焼きの小甕。蓋は別の面で、少しずれて載る',col=[C(0,0,.19,.45)],small=1)
def _(m): pot(m,[(0,0),(.10,0),(.12,.015),(.185,.15),(.19,.26),(.14,.36),(.115,.39),(.135,.415)],18,'clay'); m.push(Tr(.02,.415,.01),Rz(-.07)); m.lathe([(.15,0),(.145,.018),(.06,.045),(.028,.05),(.03,.075),(0,.08)],18,'clay_dark'); m.S.pop(); return m,dict(aod=.2,ang=52)
@DR('shio','jar_b_broken',(.8,.3,.7),'clay','割れた小甕。破片四つと底',small=1)
def _(m): pot(m,[(0,0),(.10,0),(.12,.015),(.185,.15),(.19,.26)],18,'clay',cut=lambda a: .13+.07*math.sin(a+.5)+.03*math.sin(a*3)); [m.push(Tr(math.cos(a)*d,0,math.sin(a)*d),Ry(a*3),Rx(t)) and (sherd(m,.19,w,h,'clay',.012,i),m.S.pop()) for i,(a,d,w,h,t) in enumerate(((.2,.30,.20,.18,.1),(1.1,.34,.15,.14,-.2),(2.,.27,.13,.10,.0),(5.6,.36,.17,.12,.15)))]; return m,dict(aod=.15,ang=52)
@DR('shio','tub_a',(.8,.55,.8),'timber','杉の桶。竹の箍の一本がずれ、板の間が乾いて開く',col=[C(0,0,.37,.5)],small=1)
def _(m):
    n=18; R0,R1,h=.31,.385,.52
    for i in range(n): a=2*pi*i/n; w0,w1=pi*R0/n*.95,pi*R1/n*.93; m.push(Ry(a)); m.add([(-w0,0,R0),(w0,0,R0),(w1,h-(.03 if i%7==3 else 0),R1),(-w1,h,R1),(-w0,0,R0-.020),(w0,0,R0-.020),(w1,h-(.03 if i%7==3 else 0),R1-.020),(-w1,h,R1-.020)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'plank',g=1); m.S.pop()
    m.lathe([(R0-.012,.03),(R0-.012,.05),(0,.05)],n,'plank'); [(m.push(Tr(0,y,0),Rz(t)),[m.tube([(math.cos(a)*(R+.004*k),.014*k,math.sin(a)*(R+.004*(1-k))) for a in np.arange(24)/24*2*pi],.011,5,'bark',closed=True) for k in(0,1)],m.S.pop()) for y,R,t in((.08,.330,0),(.33,.366,.12))]; return m,dict(aod=.3)
@DR('shio','bowl_stack',(.28,.2,.28),'timber_tar','木の椀。伏せて四枚、上向きが一枚',small=1)
def _(m): [bowl(m,(-.05+.004*(i%2),.022*i,-.03),1.,0,'tarwood' if i%2 else 'plank') for i in range(4)]; bowl(m,(.075,0,.055),.95,1,'tarwood'); return m,dict(aod=.1,ang=50)
def lump_sack(m,L_,W,H,seed,sq=3.4,mat='burlap'):
    """寝かせた麻袋。塩が固まって角ばる。x が長手"""
    r=rng(seed); n,k=20,9; V=[];F=[]; ph=r.uniform(0,6,4)
    for b in range(k):
        t=-1+2*b/(k-1); w=max(.12,(1-abs(t)**4.5)**.42 if abs(t)<1 else 0)
        for j in range(n): c=2*pi*j/n; e=(abs(math.cos(c))**sq+abs(math.sin(c))**sq)**(-1/sq)*(1+.03*math.sin(4*c+ph[0]+b)+.03*math.sin(9*c+b*2)); V.append((t*L_/2+.012*math.sin(c*3+b),max(.0,H*.5+math.sin(c)*H*.5*w*e+.02*math.sin(b*1.7+ph[1])*(math.sin(c)>0)),math.cos(c)*W/2*w*e+.02*math.sin(b*1.3+ph[2])))
    for b in range(k-1):
        for j in range(n): p,q=b*n+j,b*n+(j+1)%n; F+=[(p,p+n,q+n),(p,q+n,q)]
    F+=[(0,j,j+1) for j in range(1,n-1)]+[((k-1)*n,(k-1)*n+j+1,(k-1)*n+j) for j in range(1,n-1)]; m.add(V,F,mat)
    for s in(-1,1): m.tube([(s*(L_/2+.004),H*.5+v*.015,u*W*.30) for u,v in((-1,0),(-.5,1),(0,-1),(.5,1),(1,0))],.005,4,'thatch')
for i_,(l_,w_,h_,s_,q_) in enumerate(((.72,.48,.28,1,3.6),(.62,.50,.36,5,2.6),(.78,.42,.24,9,4.4))):
    def _(m,l_=l_,w_=w_,h_=h_,s_=s_,q_=q_): lump_sack(m,l_,w_,h_,s_,q_); m.push(Tr(l_*.42,-.008,.05)); mound(m,.12,.09,.022,'salt',s_,14,3); m.S.pop(); return m,dict(aod=.2,ang=60)
    DR('shio','sack_a'+('','_2','_3')[i_],(l_+.04,h_+.05,w_+.02),'burlap',('塩の麻袋。固まって角ばり、端から塩が筋にこぼれる','塩の麻袋。丸く膨れた物','塩の麻袋。平たく潰れた物')[i_],col=[B(0,0,l_*.45,w_*.42,h_*.9)],small=1)(_)
@DR('shio','sack_b',(.9,.35,.75),'burlap','腹の裂けた麻袋。裂け目から塩の山',col=[B(-.05,-.05,.33,.2,.24)],small=1)
def _(m): m.push(Tr(-.06,0,-.10)); lump_sack(m,.72,.46,.26,12,3.); m.S.pop(); m.push(Tr(.05,-.02,.20)); mound(m,.33,.22,.18,'salt',7,20,5); m.S.pop(); [m.sheet(lambda u,v,s=s: A([.02+s*(.13+.05*v)+.02*math.sin(u*9),.20-.12*u,.10+.10*u+s*.0]),5,3,'burlap',.008,lambda u,v: v<.6+.4*math.sin(u*12)) for s in(-1,1)]; return m,dict(aod=.2,ang=60)
@DR('shio','basket_a',(.5,.4,.5),'thatch','葦の背負い籠。底が抜け、紐の片方が長い',col=[C(0,0,.2,.36)],small=1)
def _(m): m.push(Tr(0,.0,0),Rz(.05)); bask(m,[(.17,.02),(.20,.14),(.225,.36)],16,8,floor=False); m.lathe([(.215,.36),(.19,.14),(.16,.02)],16,'thatch'); m.S.pop(); [m.tube([(math.cos(a)*.16,.02,math.sin(a)*.16),(math.cos(a)*.19,.006,math.sin(a)*.20)],[.006,.002],3,'thatch') for a in np.arange(14)/14*2*pi]; m.tube([(-.09,.33,.21),(-.12,.22,.30),(-.09,.08,.21)],.010,5,'leather',flat=.45); m.tube([(.09,.33,.21),(.18,.15,.34),(.16,.01,.36),(.05,.008,.32),(.08,.05,.22)],.010,5,'leather',flat=.45); return m,dict(aod=.15,ang=50)
@DR('shio','box_small',(.55,.36,.4),'timber','薄板の小箱。蓋は開き、紐で留める。釘が一本足りない',col=[B(0,0,.24,.16,.2)],small=1)
def _(m): r=rng(21); m.gs=1.2; kiko(m,.48,.20,.32,r,'off',2,th=.009,bat=False); m.push(Tr(0,.205,-.165),Rx(-1.75),Tr(0,0,.165)); [m.box((-.165+.165*i,.004,0),(.080,.0045,.163),'plank',ch=.002) for i in range(3)]; [m.box((0,.011,z),(.235,.004,.018),'plank') for z in(-.1,.1)]; m.S.pop(); nails(m,[(x,y,.1615) for x in(-.225,.225) for y in(.03,.08,.13,.18)][:-1],.004); m.tube([(.02,.12,.163),(.03,.05,.18),(.08,.006,.22),(.0,.005,.25)],.003,4,'thatch'); return m,dict(aod=.12)
def pline(m,p,s,r,k): [barna(m,(math.cos(a)*s,y,math.sin(a)*s),(math.cos(a),.1,math.sin(a)),r.uniform(.009,.018),r) for a,y in zip(r.uniform(0,6.28,k),r.uniform(*p,k))]
@DR('shio','stake_a',(.14,1.5,.14),'timber_grey','割り木の杭。上が槌で潰れ、縄の擦れが一周',col=[C(0,0,.08,1.45)],small=1)
def _(m): (m.push(Rx(-pi/2)),m.ext(A([(-.055,-.045),(.05,-.05),(.055,.02),(.0,.055),(-.05,.03)]),(),-.4,1.44,'greywood',bev=.008),m.S.pop()); m.lathe([(.05,1.42),(.068,1.45),(.062,1.475),(0,1.48)],9,'plank',wob=.12,seed=3); m.push(Tr(0,1.12,0)); m.lathe([(.058,-.03),(.0555,-.01),(.0555,.01),(.058,.03)],9,'plank'); m.S.pop(); m.push(Tr(0,-.05,0)); m.lathe([(.064,0),(.060,.30)],7,'tarwood',wob=.05); m.S.pop(); return m,dict(aod=.2)
@DR('shio','stake_b',(.2,1.9,.2),'bark','皮つきの丸太杭。傾いて乾き割れ。貝が下半分',col=[C(.05,0,.1,1.8)],small=1)
def _(m): m.push(Rz(-.07)); m.tube([(0,-.4,0),(.0,.5,.0),(.012,1.2,0),(0,1.86,0)],[.082,.078,.068,.062],10,'bark',rough=.07,seed=4); m.box((.03,1.45,.058),(.004,.36,.012),'tarwood',rz=.03); pline(m,(.03,.85),.082,rng(5),44); m.S.pop(); return m,dict(aod=.2)
@DR('shio','stake_c',(.3,1.1,.2),'bark','細い枝の杭。二股に切れた紐',small=1)
def _(m): m.tube([(0,-.25,0),(.01,.4,0),(0,.78,0)],[.036,.030,.026],8,'bark',rough=.09); [m.tube([(0,.76,0),(s*.06,.90,.01),(s*.09,1.08-.05*s,.0)],[.023,.018,.013],7,'bark',rough=.09,seed=s+2) for s in(-1,1)]; m.tube([(math.cos(a)*.030,.77+.006*a,math.sin(a)*.030) for a in np.linspace(0,13,18)]+[(.06,.70,.04),(.07,.52,.05)],.005,4,'thatch'); return m,dict(aod=.15)
@DR('shio','plank_a',(.32,.08,2.4),'timber_grey','舟板。釘穴が二列。片端が割れ、裏に貝',small=1)
def _(m): m.push(Tr(0,.045,0),Rx(-pi/2)); m.ext(A([(-.145,-1.18),(.145,-1.18),(.15,1.05),(.09,1.19),(.05,.92),(.02,1.12),(-.05,1.02),(-.06,.80),(-.10,1.10),(-.148,1.14)]),[circ(s*.09,y,.007,6) for s in(-1,1) for y in np.arange(-1.0,.8,.3)],-.018,.018,'greywood',bev=.005); m.S.pop(); r=rng(6); [barna(m,(s*.15,.04,z),(s,-.1,0),r.uniform(.010,.018),r) for s in(-1,1) for z in r.uniform(-1.1,.9,13)]; return m,dict(aod=.1)
@DR('shio','dry_wall_a',(3.0,.75,.8),'rock','平石の低い空積み。一か所が崩れて手前にこぼれる',col=[B(-.9,0,.6,.3,.65),B(1.0,0,.5,.3,.65),B(.15,.05,.45,.3,.35)])
def _(m):
    r=rng(23); y=-.05
    for k in range(6):
        h=.135*r.uniform(.9,1.1); x=-1.5+.1*(k%2)
        while x<1.45:
            w=r.uniform(.24,.52); hole=math.exp(-((x+w/2-.15)/.35)**2)
            if (k+.5)/6<1-.62*hole:
                for z in((-.15,.15) if k<4 else (0,)): m.push(Tr(x+w/2,y+h/2,z+r.uniform(-.03,.03)),Ry(r.uniform(-.12,.12)),Rx(r.uniform(-.04,.04))); m.scan('slab_a',(w*1.12,h*1.35,.36 if k<4 else .50),near=1) if r.random()<.55 else m.scan('mossrock',(w*1.12,h*1.4,.36),sel=int(r.integers(13)),near=1); m.S.pop()
            x+=w
        y+=h*.92
    for i in range(9): s=r.uniform(.10,.22); m.push(Tr(.15+r.normal(0,.3),-.02,.42+r.uniform(-.08,.25)),Ry(i*2.)); m.scan('mossrock',(s*1.5,s*.7,s*1.1),sel=i,near=1); m.S.pop()
    return m,dict(aod=.35)
@DR('shio','dry_wall_b',(2.2,.55,.85),'rock','空積みの終わり。端の石だけ大きい',col=[B(-.1,0,.95,.3,.5)])
def _(m):
    r=rng(24); y=-.05
    for k in range(4):
        h=.14; x=-1.1+.12*(k%2)
        while x<.55-.05*k: w=r.uniform(.24,.48); [ (m.push(Tr(x+w/2,y,z),Ry(r.uniform(-.12,.12))),m.scan('mossrock' if r.random()<.6 else 'greyrock',(w*1.15,h*1.4,.36),sel=int(r.integers(13)),near=1),m.S.pop()) for z in(-.15,.15)]; x+=w
        y+=h*.9
    m.push(Tr(.80,-.06,0),Ry(.5)); m.scan('boulder_e',(.52,.62,.60),near=1); m.S.pop(); return m,dict(aod=.35)
@DR('shio','step_stone',(1.2,.5,1.4),'rock','自然石の三段。まん中がすり減る。-z が高い',plat=[P(0,.0,.5,.68,.46,.12)])
def _(m): [(m.push(Tr(.02*(-1)**i,-.10+.16*i*.98-.08,.45-.44*i),Ry(.08*(-1)**i)),m.scan('slab_a',(1.18-.06*i,.34+.02*i,.62),near=1),m.S.pop()) for i in range(3)]; r=rng(7); [pebble(m,(s*.58,.05+.12*k,.4-.4*k),r.uniform(.07,.12),k*2+s+3) for s in(-1,1) for k in range(3)]; return m,dict(aod=.3)
@DR('shio','oar_a',(.2,.08,2.6),'timber','櫂。水かきに名の彫り、握りが光る',small=1)
def _(m): m.push(Tr(0,.03,-1.28)); L_=2.56; m.tube([(0,0,z) for z in(0,.12,.35,.7,1.2,1.8)],[.027,.020,.018,.025,.025,.023],8,'plank'); m.push(Rx(pi/2)); m.ext(A([(-.022,L_*.66),(.022,L_*.66),(.078,L_*.77),(.088,L_*.96),(.06,L_),(-.06,L_),(-.088,L_*.96),(-.078,L_*.77)]),(),-.010,.010,'plank',bev=.006); [m.tube(q,.0025,3,'tarwood') for q in([(-.03,2.25,-.0105),(.03,2.22,-.0105),(.0,2.32,-.0105)],[(-.03,2.10,-.0105),(.0,2.15,-.0105),(.03,2.10,-.0105),(.0,2.03,-.0105)])]; m.S.pop(); m.S.pop(); return m,dict(aod=.1)
@DR('shio','salt_heap',(1.9,.9,1.9),'salt','掻き集めた塩の山。片側が掘り取られ、底が灰色',col=[C(0,-.1,.6,.6)],small=1)
def _(m):
    r=rng(25); n,k=30,9; V=[(0,.86,-.08)]; 
    for a in range(1,k+1):
        t=a/k
        for j in range(n): b=2*pi*j/n; c,s=math.cos(b),math.sin(b); R=.92*t*(1+.05*math.sin(3*b+1)+.03*math.sin(7*b)); y=.86*(1-t)**1.12+r.uniform(-.012,.012)*(a<k); cut=max(0,s-.25)/.75; y=y*(1-.80*cut*math.exp(-((t-.45)/.22)**2)) if a<k else -.02; V.append((c*R,y,s*R-.08*(1-t)))
    F=[(0,1+(j+1)%n,1+j) for j in range(n)]+[f for a in range(k-1) for j in range(n) for p,q in[(1+a*n+j,1+a*n+(j+1)%n)] for f in((p,q,q+n),(p,q+n,p+n))]; m.add(V,F,'salt'); m.push(Tr(.05,-.01,.72)); mound(m,.45,.22,.05,'ash',4,18,3); m.S.pop(); [m.rubble((r.normal(0,.5),.04,.75+r.uniform(-.1,.2)),r.uniform(.03,.07),9,'salt',seed=i) for i in range(8)]; return m,dict(aod=.35,ang=48)
@DR('shio','rake_a',(.9,.14,2.2),'timber_grey','塩掻きの熊手。歯が二本無い。柄に布の巻き',small=1)
def _(m): haft(m,(0,.05,-1.08),(0,.075,1.0),.016,mat='greywood'); m.box((0,.085,1.02),(.43,.026,.022),'greywood',ch=.005); [m.tube([(-.38+.095*i,.085,1.02),(-.38+.095*i,.005,1.05)],[.010,.006],5,'plank') for i in range(9) if i not in(3,7)]; [m.beam((s*.20,.085,1.01),(0,.072,.72),.016,.012,'greywood') for s in(-1,1)]; [m.tube([(math.cos(a)*.019,.053+math.sin(a)*.019,-.62+.022*k) for a in np.arange(8)/8*2*pi],.011,4,'burlap',closed=True) for k in range(6)]; return m,dict(aod=.1)
@DR('shio','hut_salt',(4.6,3.3,4.),'timber_grey','塩小屋。板壁と石の重しの屋根。戸は開いたまま中へ入れる。海の側（+x）の板だけ新しい',col=[B(0,-1.7,2.05,.1,2.2),B(-2.0,0,.1,1.7,2.2),B(2.0,0,.1,1.7,2.2),B(-1.32,1.7,.72,.1,2.2),B(1.32,1.7,.72,.1,2.2)])
def _(m):
    r=rng(26); m.gs=.8; hx,hz=2.0,1.7; H=2.1; rf=lambda x: 2.35+.62*(1-abs(x)/2.3)
    def wl(L_,door,mat,gable):
        n=int(L_*2/.22)
        for i in range(n):
            x=-L_+(i+.5)*2*L_/n; b=-.05 if not(door and abs(x)<.56) else 1.86; t=(rf(x)-.10 if gable else 2.30)
            m.box((x,(t+b)/2,r.uniform(-.008,.008)),(L_/n-.007,(t-b)/2+r.uniform(-.02,.01)*(0 if door and b>1 else 1),.013),mat if r.random()>.12 else ('greywood','plank')[mat=='greywood' and r.random()<.5],ch=.004,j=.007)
    for a,L_,o,d,mt,g in((0,hx,hz,1,'greywood',1),(pi,hx,hz,0,'greywood',1),(pi/2,hz,hx,0,'plank',0),(-pi/2,hz,hx,0,'greywood',0)): m.push(Ry(a),Tr(0,0,o)); wl(L_,d,mt,g); m.S.pop()
    [m.beam((sx*(hx-.09),-.3,sz*(hz-.09)),(sx*(hx-.09),2.3,sz*(hz-.09)),.14,.14,'greywood',ch=.01) for sx in(-1,1) for sz in(-1,1)]; [m.beam((s*.60,0,hz+.02),(s*.60,1.92,hz+.02),.10,.10,'greywood') for s in(-1,1)]; m.beam((-.68,1.90,hz+.02),(.68,1.90,hz+.02),.11,.10,'greywood'); [m.beam((x,rf(x)-.10,-hz-.25),(x,rf(x)-.10,hz+.30),.11,.13,'greywood') for x in(-2.0,-1.,0,1.,2.0)]; [m.beam((-hx,2.2,z),(hx,2.2,z),.12,.12,'greywood') for z in(-.6,.6)]
    for s in(-1,1):   # 板葺き。段は軒と平行
        for k in range(8):
            t=(k+.45)/8; x=s*2.36*(1-t); y=rf(x)+.02+.020*0; z=-2.0
            while z<2.0: w=min(r.uniform(.7,1.3),2.02-z); m.push(Tr(x,y+.03,z+w/2),Rz(-s*.262+s*.05)); m.box((0,0,0),(.185,.010,w/2-.006),'greywood' if r.random()<.75 else 'tarwood',ch=.003,j=.005,rx=r.uniform(-.01,.01)); m.S.pop(); z+=w
    for s in(-1,1): m.beam((s*.9,rf(.9)+.10,-1.95),(s*.9,rf(.9)+.10,1.95),.07,.05,'greywood'); [pebble(m,(s*(.85+r.uniform(-.1,.1)),rf(.85)+.20,z),r.uniform(.12,.17),int(z*9)+s+20) for z in(-1.5,-.6,.35,1.35)]; [pebble(m,(s*1.75,rf(1.75)+.13,z),r.uniform(.10,.15),int(z*7)+s+50) for z in(-1.2,.0,1.1)]
    m.push(Tr(-.58,.02,hz+.08),Ry(-1.95)); [m.box((.11+.205*i,.92,0),(.098,.90,.012),'greywood',ch=.004,j=.004) for i in range(5)]; [m.box((.52,y,-.022),(.50,.05,.011),'greywood') for y in(.35,1.5)]; m.S.pop(); [m.box((-1.75+.32*i,.01,0),(.155,.02,1.6),'greywood',ch=.004,j=.004) for i in range(12)]; return m,dict(aod=.9)
@DR('shio','stand_a',(1.9,2.0,.95),'timber','屋台の台。天板と棚二段、日よけの骨。天板のまん中がへこむ',col=[B(0,0,.88,.38,.9)])
def _(m):
    r=rng(27); [m.beam((sx*.84,-.0,sz*.34),(sx*.84,1.92 if sz<0 else 1.70,sz*.34),.05,.05,'plank',ch=.005) for sx in(-1,1) for sz in(-1,1)]; [m.box((0,y,0),(.86,.013,.34),'plank',ch=.004,j=.004) for y in(.25,.55)]; V=[]; 
    for i in range(4):
        z=-.30+.20*i; 
        for a,b in zip(np.linspace(-.92,.92,7)[:-1],np.linspace(-.92,.92,7)[1:]): d=lambda x: .88-.030*math.exp(-(x/.35)**2); m.beam((a,d(a),z),(b,d(b),z),.19,.032,'plank')
    [m.beam((sx*.84,1.90,-.36),(sx*.84,1.66,.50),.035,.035,'plank') for sx in(-1,0,1)]; [m.beam((-.90,y,z),(.90,y,z),.035,.035,'plank') for y,z in((1.91,-.36),(1.67,.48))]; m.sheet(lambda u,v: A([-.92+.75*u,1.95-.25*v-.05*math.sin(v*pi)+.01*math.sin(u*19),-.40+.93*v]),7,8,'burlap',.008,lambda u,v: u<.75+.25*math.sin(v*17)); [bowl(m,(-.4+.2*i,.267,.05),1.,i%2,'tarwood') for i in range(4)]; m.box((.5,.60,0),(.18,.04,.12),'linen',ch=.03,j=.01); return m,dict(aod=.35)
@DR('shio','mat_roll',(.9,.3,.5),'thatch','筵。巻いた形',small=1)
def _(m): m.push(Ry(pi/2)); roll(m,.125,.86,'thatch',4,(-.25,.25)); m.S.pop(); return m,dict(aod=.2,ang=50)
@DR('shio','mat_spread',(1.9,.07,.95),'thatch','広げた筵。角が焦げ、体の形にへこむ',small=1)
def _(m): m.sheet(lambda u,v: A([(u-.5)*1.84,.018+.014*math.sin(u*21+v*3)**2+.022*(1-math.exp(-((v-.5)/.20)**2-((u-.5)/.42)**4)),(v-.5)*.88]),20,9,'thatch',.012,lambda u,v: L(u-1,v-1)>.13+.03*math.sin(u*70)); return m,dict(aod=.1,ang=70)
@DR('shio','footmarks',(1.2,.05,4.0),'salt','塩の皮に残った踏み跡。行き（+z）は深く、帰りは浅い',small=1)
def _(m):
    r=rng(28)
    def st(x,z,a,d):
        n=14; V=[]; 
        for q,y in((1.45,.004),(1.18,.004+d),(1.0,.004+d*.55),(.86,.006)): V+=[(math.sin(t)*(.052+.008*math.cos(t))*q,y+r.uniform(-.003,.003)*(q<1.4),math.cos(t)*.140*(q*.75+.25)) for t in np.arange(n)/n*2*pi]
        F=[f for k in range(3) for j in range(n) for p,q in[(k*n+j,k*n+(j+1)%n)] for f in((p,q,q+n),(p,q+n,p+n))]+[(3*n,3*n+j,3*n+j+1) for j in range(1,n-1)]; m.push(Tr(x,0,z),Ry(a)); m.add(V,F,'salt'); m.S.pop()
    for i in range(6): st(-.25+.11*(-1)**i+r.uniform(-.02,.02),-1.75+.68*i,r.uniform(-.1,.1)+.08*(-1)**i,.030)
    for i in range(7): st(.32+.09*(-1)**i+r.uniform(-.02,.02),-1.8+.58*i,pi+r.uniform(-.1,.1)+.08*(-1)**i,.012)
    return m,dict(aod=.06,ang=65)
# ───────── 始まりの船腹（hama.py の SHIP：全長27・幅7.6・高さ6.4）。原点は船の真ん中の真下・海面の高さ0。+z が折れた舳先、-z が艫 ─────────
FL_=13.5; FK=.20; FH_=6.4; FLEAN=-math.radians(11)   # hama.py の式：+x（舳先を向いて左＝北）の舷が下がる
def fw(t): return 3.8*(1-abs(t)**3.2*(.95 if t<0 else .35))
def fh(t,v,s,o=0.):
    """船体の面。t -1 艫〜1 舳先、v 0 竜骨〜1 舷、s ±1、o は外への厚み"""
    e=2.6-.9*max(0,-t)**3; f=lambda v: A([s*fw(t)*(1-(1-min(1,max(0,v)))**e)**(.5+.35*max(0,-t)**4)*(1-.07*v**4),FK+FH_*v+(1.0*max(0,-t)**2.6+.35*max(0,t)**3)*v,FL_*t])
    if not o: return f(v)
    a,b=f(max(0,v-.02)),f(min(1,v+.02)); d=b-a; n=A([d[1]*s,-d[0]*s,0]); return f(v)+n/np.linalg.norm(n)*o
FROT=lambda: (Tr(0,FK,0),Rz(FLEAN),Tr(0,-FK,0))
def bar4(m,secs,mat,g=None,cap=(1,1)):
    """四角い断面を並べて張る。secs=[(4点)…]"""
    k=len(secs); V=np.vstack(secs); F=[f for i in range(k-1) for j in range(4) for p,q in(((i*4+j),(i*4+(j+1)%4)),) for f in((p,q,q+4),(p,q+4,p+4))]
    if cap[0]: F+=[(0,2,1),(0,3,2)]
    if cap[1]: o=(k-1)*4; F+=[(o,o+1,o+2),(o,o+2,o+3)]
    F=A(F); mid=(A(secs[0]).mean(0)+A(secs[1]).mean(0))/2; vol=sum(np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])@(V[f].mean(0)-mid) for f in F[:8]); m.add(V,F if vol>0 else F[:,::-1],mat,g=g)
def splint(m,p,d,r,mat,w,t,n=3,l=.5):
    """折れ口のささくれ"""
    d=A(d,float)/np.linalg.norm(d); u=A([0,1.,0]) if abs(d[1])<.8 else A([1.,0,0]); u=u-d*(u@d); u/=np.linalg.norm(u); q=np.cross(d,u)
    for i in range(n):
        a,b=r.uniform(-.8,.8)*w,r.uniform(-.7,.7)*t; o=A(p)+q*a+u*b-d*.05; e=o+d*l*r.uniform(.25,.75)+q*r.normal(0,.03)+u*r.normal(0,.03); s=w*r.uniform(.22,.50); V=A([o+q*s,o-q*s*.7+u*s*.6,o-q*s*.5-u*s*.7,e]); c=V.mean(0); m.add(V,[f if np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])@(V[list(f)].mean(0)-c)>0 else f[::-1] for f in((0,1,3),(1,2,3),(2,0,3))],mat)
FN=17
def fplanks(m,s,seed):
    r=rng(seed); lit=s>0   # +x（北）が日の側。隙間と抜けが多い
    for i in range(FN):
        v0,v1=i/FN,(i+1)/FN; vm=(v0+v1)/2; end=.99-.10*r.random()-(.62*max(0,vm-.50)/.5)*(1. if lit else .72)-(.10 if i%3==0 else 0); t=-.985
        while t<end-.03:
            l=r.uniform(3.6,7.4)/FL_; t1=min(end,t+l); t1=end if end-t1<.10 else t1; brk_=t1>=end-1e-6
            miss=r.random()<(.15 if lit else .07) and .22<vm<.97 and t>-.9 or (lit and i in(9,10) and -.42<(t+t1)/2<-.05) or (vm>.8 and t>-.1 and r.random()<.4)
            if not miss:
                n=max(2,int(round((t1-t)*FL_/1.35))); gp=.006+(.022 if r.random()<.22 else 0)+(.012 if lit else 0); spr=(r.uniform(.05,.22) if r.random()<.13 and vm>.3 else 0); S=[]
                for j in range(n+1):
                    q=t+(t1-t)*j/n; tw=spr*(j/n)**3; a=v0+gp/8.+r.normal(0,.0010); b=v1-gp/8.+r.normal(0,.0010); o0=.012+.010*(i%2)+tw; S.append([fh(q,a,s,o0),fh(q,b,s,o0),fh(q,b,s,o0+.062),fh(q,a,s,o0+.062)])
                mt='timber_tar' if vm<.30+.04*math.sin(t*5+s) or r.random()<(.30 if vm<.42 else .07) else 'timber_grey' if r.random()<.62 else 'timber'; bar4(m,S,mt,g=2)
                if brk_: splint(m,A(S[-1]).mean(0),(0,r.uniform(-.1,.1),1),r,mt,.20,.05,3,r.uniform(.5,1.3))
                for q in(t+.012,t1-.012):
                    if vm>.16 and not(brk_ and q>t+.02): nails(m,[tuple(fh(q,v0+(v1-v0)*w,s,.078)) for w in(.25,.75)],.018,'iron',0)
            t=t1+.002
def frib(m,s,t,v0,v1,seed,w=.17,d=.20,mat='timber'):
    r=rng(seed); n=9; S=[]
    for j in range(n+1):
        v=v0+(v1-v0)*(j/n)**.85; o=-d*(1.15-.35*v); k=w*(1.1-.3*v)/2; c,i_=fh(t,v,s,-.002),fh(t,v,s,o); z=A([0,0,k]); j_=r.normal(0,.007,3); S.append([c-z+j_,c+z+j_,i_+z*.92+j_,i_-z*.92+j_])
    if v1<.985: d_=A(S[-1]).mean(0)-A(S[-2]).mean(0); d_/=np.linalg.norm(d_); S[-1]=[p+d_*q for p,q in zip(S[-1],r.permutation([-.30,-.12,.10,.02])*r.uniform(.7,1.3))]
    bar4(m,S,mat,g=1); return A(S[-1]).mean(0),A(S[-1]).mean(0)-A(S[-2]).mean(0)
def fcols():
    """歩く人の高さでの、かしいだ舷の内側の面"""
    o=[]; N=11; R=lambda p: (p[0]*math.cos(FLEAN)-(p[1]-FK)*math.sin(FLEAN),FK+p[0]*math.sin(FLEAN)+(p[1]-FK)*math.cos(FLEAN))
    for s in(-1,1):
        P_=[]
        for i in range(N+1):
            t=-.97+1.90*i/N; b=min(((abs(R(fh(t,v,s,-.17))[1]-2.35),R(fh(t,v,s,-.17))[0]) for v in np.linspace(.05,.8,60)))[1]; P_.append((b,t*FL_))
        for (x0,z0),(x1,z1) in zip(P_[:-1],P_[1:]): a=math.atan2(x1-x0,z1-z0); L_=math.hypot(x1-x0,z1-z0); nx,nz=math.cos(a)*s,-math.sin(a)*s; o.append(dict(x=round((x0+x1)/2+nx*.30,2),z=round((z0+z1)/2+nz*.30,2),a=round(a,3),w=.30,l=round(L_/2+.05,2),h=6.2,b=-1))
    return o+[B(.3,-13.0,.9,.5,6.5)]
def DF(n,desc,col=(),mat='timber_grey'): return DR('hama',n,(9.5,8.,28.),mat,desc,col=col)
def ftone(P_,N,I,iv,n):
    """水に浸かる高さから下は黒く、上は白茶ける。雨と錆の筋"""
    x,y,z=P_.T; a_,b_=vn2(811,7.),vn2(812,24.); q=1-.42*np.clip((2.35+.25*a_(z,x*.3)-y)/.35,0,1); return q*(1-.22*np.clip(a_(z*1.6,y*.5+x)+.3*b_(z*2.,y*.4),0,1))
@DF('v_fune_hada','始まりの船腹・外板。+x（舳先を向いて左＝北）の舷が11度下がる。日の側（+x）の板が何枚も抜け、隙間から光が入る。舳先は折れて口が開く。原点は船の真ん中・海面の高さ0。v_fune_hone・v_fune_ato と同じ所に重ねて置く',fcols())
def _(m):
    m.push(*FROT()); [fplanks(m,s,800+s*7) for s in(-1,1)]
    bar4(m,[[A([-.17,FK-.42,z]),A([.17,FK-.42,z]),A([.15,FK+.05,z]),A([-.15,FK+.05,z])] for z in np.linspace(-13.3,12.2,8)],'timber_tar',g=2)   # 竜骨
    bar4(m,[[A([-.16,y,-13.55-.06*y]),A([.16,y,-13.55-.06*y]),A([.16,y,-13.08-.06*y]),A([-.16,y,-13.08-.06*y])] for y in np.linspace(-.2,8.1,7)],'timber_tar',g=1)   # 艫の柱
    bar4(m,[[A([-.06,y,-13.62-.06*y-w]),A([.06,y,-13.62-.06*y-w]),A([.06,y,-13.56-.06*y]),A([-.06,y,-13.56-.06*y])] for y,w in((.0,1.15),(1.4,1.25),(2.8,.85),(4.6,.40),(6.4,.32))],'timber_grey',g=1)   # 舵
    for s in(-1,1):   # 舷縁。折れた所まで
        T=np.linspace(-.97,.18 if s>0 else .36,13); bar4(m,[[fh(t,1.,s,-.16)+A([0,-.02,0]),fh(t,1.,s,-.16)+A([0,.10,0]),fh(t,1.,s,.13)+A([0,.10,0]),fh(t,1.,s,.13)+A([0,-.02,0])] for t in T],'timber_grey',g=2); splint(m,fh(T[-1],1.,s,0),(0,-.1,1),rng(5+s),'timber_grey',.13,.06,4,.9)
        T=np.linspace(-.97,.62 if s<0 else .30,13); bar4(m,[[fh(t,.73,s,.07),fh(t,.765,s,.07),fh(t,.765,s,.17),fh(t,.73,s,.17)] for t in T],'timber_tar',g=2)
    m.S.pop(); return m,dict(slim=.004,aod=1.6,rays=30,tone=ftone)
def fan_(m,V,mat,g=1):
    """薄い板状の塊：輪郭を z 方向へ二枚。輪郭は (6,…) の順"""
    k=len(V)//2; F=[f for j in range(k) for f in((j,(j+1)%k,(j+1)%k+k),(j,(j+1)%k+k,j+k))]; c_=[(6,0,1),(6,1,2),(6,2,3),(6,3,5),(3,4,5)]; F=A(F+c_+[(a+k,c+k,b+k) for a,b,c in c_]); V=A(V); o=V.mean(0); vol=np.einsum('ij,ij->i',V[F[:,0]]-o,np.cross(V[F[:,1]]-o,V[F[:,2]]-o)).sum(); m.add(V,F if vol>0 else F[:,::-1],mat,g=g)
@DF('v_fune_hone','始まりの船腹・骨。肋材、内の縦材、甲板の梁と曲がり材、半分残った甲板、落ちた梁、艫の詰め木。頭の上に梁が見える')
def _(m):
    r=rng(820); m.push(*FROT()); TS=np.arange(-.93,.965,.052)
    for i,t in enumerate(TS):
        for s in(-1,1):
            top=1.0 if t<-.05 else 1.0-.55*r.random()*min(1,(t+.05)/.5)-(.18 if s>0 and t>.4 else 0); top=max(.42,top); e,d=frib(m,s,t+r.normal(0,.0025),0.02,top,int(i*2+s+830),mat='timber' if i%3 else 'timber_tar')
            if top<.985: splint(m,e,d,r,'timber',.07,.08,2,.40)
        if t<.9: w=fh(t,.10,1,-.1)[0]; bar4(m,[[A([x,.42,FL_*t-.09]),A([x,.42,FL_*t+.09]),A([x,.78+.25*(abs(x)/max(w,.3))**2,FL_*t+.09]),A([x,.78+.25*(abs(x)/max(w,.3))**2,FL_*t-.09])] for x in np.linspace(-w,w,5)],'timber_tar',g=0)
    bar4(m,[[A([-.19,.74,z]),A([.19,.74,z]),A([.17,1.18,z]),A([-.17,1.18,z])] for z in np.linspace(-12.4,11.2,9)],'timber_tar',g=2)
    for s in(-1,1):
        for v,t1,q in((.40,.80,.05),(.695,.46 if s>0 else .64,.07)):   # 内の縦材
            T=np.linspace(-.93,t1,12); bar4(m,[[fh(t,v-.022,s,-.20),fh(t,v+.022,s,-.20),fh(t,v+.022,s,-.23-q),fh(t,v-.022,s,-.23-q)] for t in T],'timber',g=2); splint(m,fh(t1,v,s,-.24),(0,0,1),r,'timber',.10,.05,3,.8)
        for k in range(9):   # 内張りの残り
            t=r.uniform(-.85,.45); v=r.uniform(.46,.66); l=r.uniform(.10,.24); bar4(m,[[fh(q,v,s,-.185),fh(q,v+.030,s,-.185),fh(q,v+.030,s,-.215),fh(q,v,s,-.215)] for q in np.linspace(t,t+l,4)],'timber_grey',g=2)
    BM=[-.86,-.765,-.67,-.575,-.48,-.385,-.29,-.195,-.10,-.005,.09,.185,.29,.40]; vd=.735
    for i,t in enumerate(BM):   # 甲板の梁。舳先寄りは折れて落ちる
        a,b=fh(t,vd,-1,-.16),fh(t,vd,1,-.16); c=.10; z=A([0,0,.115])
        if i in(10,12): b=a+(b-a)*(.46 if i==10 else .30)+A([0,-.35,0])
        if i==13: a=b+(a-b)*.38+A([0,-.5,0])
        S=[]
        for q in np.linspace(0,1,5): p=a+(b-a)*q+A([0,c*math.sin(q*pi),0])+r.normal(0,.008,3); S.append([p-z+A([0,-.135,0]),p+z+A([0,-.135,0]),p+z+A([0,.12,0]),p-z+A([0,.12,0])])
        bar4(m,S,'timber' if i%4 else 'timber_grey',g=0)
        if i in(10,12): splint(m,b,(1,-.25,0),r,'timber',.12,.12,6,.8)
        if i==13: splint(m,a,(-1,-.25,0),r,'timber',.12,.12,6,.8)
        for s in(-1,1):   # 曲がり材
            if (i in(10,12) and s>0) or (i==13 and s<0) or r.random()<.10: continue
            p=fh(t,vd,s,-.18); q0=[fh(t,vd-.03-.17*k,s,-.20) for k in(0,.33,.66,1.)]; x=p+A([-s*1.05,-.13,0]); V=[]
            arm=[q0[1],q0[2],q0[3],q0[3]+A([-s*.13,.02,0]),p+A([-s*.32,-.50,0]),x+A([0,-.10,0]),p+A([0,-.13,0]),]
            arm=[arm[2],arm[3],arm[4],p+A([-s*.60,-.29,0]),x+A([0,-.10,0]),x,arm[6]]
            for zz in(-.075,.075): V+=[A(u)+A([0,0,zz+.19]) for u in arm]
            fan_(m,V,'timber')
    for i in range(15):   # 甲板：艫の側だけ残る。昇降口が開き、板が所々抜ける
        u=(i+.5)/15*2-1; t=-.93
        while t<.30:
            l=r.uniform(.14,.34); t1=min(t+l,.30); lost=r.random()<(.08+.75*max(0,(t+.18)/.45)) or (abs(u)<.34 and -.47<(t+t1)/2<-.19)
            if not lost:
                S=[]
                for q in np.linspace(t,t1,3): w=fw(q)*.95; x=u*w; h_=w/15*.96; y=fh(q,vd,1)[1]+.10*math.cos(u*pi/2)+.13+r.normal(0,.004); S.append([A([x-h_,y,FL_*q]),A([x+h_,y,FL_*q]),A([x+h_,y+.055,FL_*q]),A([x-h_,y+.055,FL_*q])])
                bar4(m,S,'timber_grey' if r.random()<.6 else 'timber',g=2)
            t=t1+.002
    zc=FL_*-.33; y=fh(-.33,vd,1)[1]+.24
    for x0,x1,z0,z1 in((-1.35,1.35,zc-1.95,zc-1.75),(-1.35,1.35,zc+1.75,zc+1.95),(-1.35,-1.15,zc-1.75,zc+1.75),(1.15,1.35,zc-1.75,zc+1.75)): m.box(((x0+x1)/2,y+.14,(z0+z1)/2),((x1-x0)/2,.17,(z1-z0)/2),'timber_grey',ch=.012,j=.01)
    for k,v in enumerate((.30,.47,.62)):   # 艫の詰め木
        t=-.90+.02*k; a,b=fh(t,v,-1,-.2),fh(t,v,1,-.2); p=(a+b)/2+A([0,0,-.75]); z=A([0,.14,0]); [bar4(m,[[q0-z+A([0,0,-.12]),q0+z+A([0,0,-.12]),q0+z+A([0,0,.12]),q0-z+A([0,0,.12])] for q0 in(e+A([0,0,.25]),(e+p)/2,p)],'timber_tar',g=0) for e in(a,b)]
    m.tube([(.0,5.0,-1.6),(.35,7.4,-1.75),(.7,8.8,-1.8)],[.30,.29,.26],10,'bark',rough=.05,cap=False); splint(m,(.7,8.8,-1.8),(.15,1,0),r,'timber',.22,.22,9,.9)   # 折れた帆柱の根もと
    m.S.pop()
    # 落ちた梁と板：歩く筋（真ん中2.6m）の外へ倒れ、砂に埋まる
    m.beam((.75,4.9,1.9),(2.85,1.05,4.1),.23,.26,'timber',j=.02,ch=.02); splint(m,(.75,4.9,1.9),(-.5,.8,-.4),r,'timber',.11,.12,6,.6)
    m.beam((-2.15,1.15,2.6),(-1.95,1.45,7.4),.24,.24,'timber_tar',j=.02,ch=.02); m.beam((-2.35,1.1,-6.2),(-1.85,3.3,-7.6),.16,.18,'timber',j=.01,ch=.01)
    for i in range(16):
        s=r.choice([-1,1]); z=r.uniform(-10,12.5); x=s*r.uniform(1.55,2.3)*min(1,fw(z/FL_)/3.4)+.25; m.push(Tr(x,1.30+r.uniform(-.04,.10)+.008*(z+10),z),Ry(r.uniform(-.5,.5)),Rz(r.uniform(-.22,.22)),Rx(r.uniform(-.10,.10))); m.box((0,0,0),(r.uniform(.09,.15),.022,r.uniform(.5,1.4)),('timber_grey','timber','timber_tar')[i%3],j=.012,ch=0); m.S.pop()
    return m,dict(slim=.004,aod=1.8,rays=30,tone=ftone)
def strand(m,p,l,r,mt='weed',w=.022,n=4):
    """垂れた海藻一本。ねじれた帯"""
    p=A(p,float); a=r.uniform(0,6.28); V=[]
    for k in range(n+1): t=k/n; c=p+A([.05*math.sin(t*4+a)*t,-l*t,.05*math.cos(t*3+a)*t]); q=a+t*2.2; e=A([math.cos(q),0,math.sin(q)])*w*(1-.7*t*t)*(1+.35*math.sin(t*11+a)); V+=[c-e,c+e]
    F=[f for k in range(n) for b in(k*2,) for f in((b,b+2,b+3),(b,b+3,b+1))]; m.add(V,F+[f[::-1] for f in F],mt)
@DF('v_fune_ato','始まりの船腹・跡。潮の高さの塩と貝、肋と梁から垂れる海藻、切れた綱、消えた吊り灯、垂れた網、寝棚の列。人の居た跡')
def _(m):
    r=rng(850); down=lambda: None; m.push(*FROT()); TS=np.arange(-.93,.965,.052); Y=lambda t: fh(t,.735,1)[1]
    for i in range(210):
        t=TS[r.integers(len(TS))]; s=r.choice([-1,1]); v=min(.60,.27+abs(r.normal(0,.10))); strand(m,fh(t,v,s,-.215)+A([0,0,r.uniform(-.07,.07)]),r.uniform(.12,.55)*(1.3-v),r,'weed' if r.random()<.55 else 'peat',r.uniform(.010,.026),3)
    BM=[-.86,-.765,-.67,-.575,-.48,-.385,-.29,-.195,-.10,-.005]
    for i in range(46): t=BM[r.integers(10)]; strand(m,(r.uniform(-.8,.8)*fw(t),Y(t)-.12,FL_*t+r.uniform(-.1,.1)),r.uniform(.25,.95),r,'weed' if i%3 else 'peat',.016,4)
    y=lambda t,s: .30+.05*math.sin(t*9)+s*.085   # かしいだ船の、水平な水の線（下がった +x では高い所まで）
    for i in range(620):
        s=r.choice([-1,1]); t=r.uniform(-.95,.95); v=min(.62,max(.10,y(t,s)+r.normal(0,.030))); out=r.random()<.62; p=fh(t,v,s,.082 if out else -.012); n=(fh(t,v,s,1.)-fh(t,v,s,0.))*(1 if out else -1); a=np.cross(n,A([0,0,1.])); a/=np.linalg.norm(a); q=r.uniform(.012,.040); b=r.uniform(0,6.28); V=A([p+n*q*.55]+[p+(a*math.cos(b+k*2.09)+A([0,0,1.])*math.sin(b+k*2.09))*q*r.uniform(.8,1.3) for k in range(3)]); F=A([(0,1,2),(0,2,3),(0,3,1)]); c=np.cross(V[1]-V[0],V[2]-V[0]); m.add(V,F if c@n>0 else F[:,::-1],'salt')
    for a,b,sg in(((-2.6,-.765),(1.9,-.48),.9),((2.3,-.29),(-1.5,-.10),.6)): m.tube(rope((a[0],Y(a[1])-.2,FL_*a[1]),(b[0],Y(b[1])-.2,FL_*b[1]),sg,15),.017,5,'bark',rough=.12)
    sx=math.sin(-FLEAN)   # 船の中で真下は、かしいだ座標では斜め
    dn=lambda p,l: A(p,float)+A([sx*l,-math.cos(FLEAN)*l,0])
    for x,t,l in((1.4,-.575,2.1),(-1.9,-.195,1.5),(.9,.09,1.9)):
        p=A([x,Y(t)-.05,FL_*t]); e=dn(p,l); m.tube([p,dn(p,l*.5)+A([.02,0,.03]),dn(p,l*.8)+A([-.02,0,.02]),e],[.016,.016,.017,.022],5,'bark',rough=.12); [m.tube([e,dn(e,.16)+A([.06*math.cos(k),0,.06*math.sin(k)])],[.010,.004],3,'thatch') for k in(0,2.1,4.2)]
    for k in range(3):   # 寝棚：艫の南の舷（上がった側）に二段が三列
        t0=-.80+.145*k
        for lv,v in enumerate((.36,.54)):
            a,b=fh(t0+.012,v,-1,-.22),fh(t0+.128,v,-1,-.22); d=.62-.10*lv; drop=.0 if (k,lv)!=(1,1) else -.42; tilt=math.tan(-FLEAN)*d
            V=[a,b,b+A([d,tilt+drop,0]),a+A([d,tilt+.02+drop*.6,0])]; [m.beam(V[p],V[q],.05,.07,'timber') for p,q in((3,2),(0,3),(1,2))]
            for j in range(5):
                if (k,lv)==(1,1) and j in(1,3) or r.random()<.08: continue
                u0,u1=(j+.05)/5,(j+.93)/5; P_=[V[0]+(V[3]-V[0])*u0,V[0]+(V[3]-V[0])*u1,V[1]+(V[2]-V[1])*u1,V[1]+(V[2]-V[1])*u0]; o=A([0,.045,0]); bar4(m,[[P_[0]+o,P_[1]+o,P_[1]+o*1.6,P_[0]+o*1.6],[P_[3]+o,P_[2]+o,P_[2]+o*1.6,P_[3]+o*1.6]],'timber_grey',g=2)
            if (k,lv) in((0,0),(1,0)): c=(V[0]+V[1]+V[2]+V[3])/4+A([0,.10,0]); m.sheet(lambda u,w,c=c,d=d,tl=tilt: A([c[0]+(u-.5)*d*1.15,c[1]+(u-.5)*tl*1.15+.05+.03*math.sin(u*9+w*7)-.16*max(0,u-.80)/.20*(.6+.4*math.sin(w*9))+.02*math.sin(u*23-w*17),c[2]+(w-.5)*(1.15+.1*math.sin(u*5))]),12,13,('burlap','dyed','linen')[k],.012)
        x_=fh(t0-.008,.36,-1,-.22); m.beam(x_+A([.60,-1.35,0]),fh(t0-.008,.72,-1,-.22)+A([.48,0,0]),.07,.07,'timber')
    # 使っていた一人：下の寝棚に巻いた寝具と椀、上着を掛けた木釘、梁に結んだ荷
    t0=-.655; a=fh(t0+.030,.36,-1,-.22)+A([.30,.13,0]); m.push(Tr(*a),Rz(-FLEAN)); m.tube([(-.25,.10,0),(0,.105,.01),(.26,.10,0)],[.115,.125,.115],15,'linen',rough=.09); [m.tube([(x+.001*k,.10+.128*math.cos(k),.128*math.sin(k)) for k in np.linspace(0,2*pi,9)],.010,4,'thatch',cap=False) for x in(-.13,.14)]; m.push(Tr(.02,.0,.34)); m.lathe([(.03,0),(.035,.008),(.068,.045),(.072,.062),(.062,.058),(.03,.016),(0,.014)],10,'plank'); m.S.pop(); m.S.pop()
    q=fh(-.505,.60,-1,-.24); m.tube([tuple(q+A([-.05,0,0])),tuple(q+A([.13,.03,0]))],.014,5,'plank'); g=q+A([.10,.02,0]); m.push(Tr(*g),Rz(-FLEAN)); m.sheet(lambda u,v: A([.035+.05*math.cos((u-.5)*5)*(.4+v)+.02*math.sin(u*13)*v,-.02-.92*v+.05*abs(u-.5)*2*(1-v),(u-.5)*(.12+.50*min(1,v*1.8))+.012*math.sin(v*9)]),11,10,'dyed',.012,lambda u,v: v<.92+.08*math.sin(u*21)); [m.sheet(lambda u,v,s=s: A([.05+.03*math.sin(u*6),-.16-.52*v,s*(.27+.05*v)+(u-.5)*.13]),4,6,'dyed',.012) for s in(-1,1)]; m.S.pop()
    t=-.575; p=A([-1.15,Y(t)-.10,FL_*t]); e=dn(p,.95); m.tube([tuple(p),tuple(e)],.013,5,'thatch',rough=.1); m.tube([tuple(p+A([.136*math.cos(k),.12*math.sin(k),.0])) for k in np.linspace(0,2*pi,9)],.013,4,'thatch',cap=False); m.push(Tr(*dn(p,1.40)),Rz(-FLEAN),Ry(.5)); m.tube([(0,-.22,0),(.01,-.16,0),(0,.02,0),(0,.20,0),(0,.33,0),(.01,.40,0),(.02,.47,.01)],[.03,.17,.215,.17,.055,.045,.10],15,'leather',rough=.10); m.tube([(.060*math.cos(k),.35+.006*k,.060*math.sin(k)) for k in np.linspace(0,12.5,17)],.011,4,'thatch',cap=False); [m.tube([(.21*math.cos(b),.0,.21*math.sin(b)),(.19*math.cos(b),.16,.19*math.sin(b)),(.05*math.cos(b),.34,.05*math.sin(b))],.008,3,'thatch',cap=False) for b in(0,1.57,3.14,4.71)]; m.S.pop()
    t=-.385; p=A([.35,Y(t)-.12,FL_*t]); e=dn(p,.62); chain(m,[tuple(p),tuple(e)],.022,.006,n=5,sg=6); q=dn(p,.88); m.push(Tr(*q),Rz(-FLEAN)); [m.box((sx_*.075,0,sz*.075),(.008,.13,.008),'iron') for sx_ in(-1,1) for sz in(-1,1)]; m.box((0,-.135,0),(.10,.010,.10),'iron'); m.box((0,.135,0),(.10,.010,.10),'iron'); m.lathe([(.10,.145),(.03,.24),(0,.245)],6,'iron'); m.lathe([(.022,-.125),(.022,-.05),(0,-.05)],6,'wax'); m.S.pop()
    n_=11; W2=8; x0,t0,x1,t1=-2.6,.10,-2.2,.38   # 梁に掛かった網
    G=[[dn((x0+(x1-x0)*i/n_-.10*math.sin(j/W2*pi),Y(t0)-.25-.34*math.sin(i/n_*pi),FL_*(t0+(t1-t0)*i/n_)+.10*math.sin(i*2.1+j)),(3.0+.5*math.sin(i*1.3))*(j/W2)**1.1) for j in range(W2+1)] for i in range(n_+1)]
    for i in range(n_):
        for j in range(W2):
            if r.random()<.12: continue
            m.tube([G[i][j],G[i+1][j+1]],.0075,3,'burlap',cap=False); m.tube([G[i+1][j],G[i][j+1]],.0075,3,'burlap',cap=False)
    m.S.pop(); return m,dict(aod=1.2,rays=26,tone=ftone)
# ───────── 村の骨格：壁・石垣・石段・路地・屋根（寸法は 0.5m 刻み）─────────
# 約束：壁の芯が格子の線に乗る。壁厚 VT。一階の高さ VH。隣り合う壁の芯は、角柱(v_post)の中で交わる。屋根の勾配は45度。
VT=.54; VH=2.5
HM={}
def hmap(n):
    """実写の質感と対になる高さの図（0..1）。無ければ取りに行く"""
    if n not in HM:
        p=f'{CACHE}/h_{n}.npy'
        if not os.path.exists(p):
            import urllib.request,io; from PIL import Image; G_=lambda u: urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch'}),timeout=60).read(); src=dict(v_rubble='broken_wall',v_plaster='medieval_wall_01',v_flag='stone_pathway')[n]; f=json.loads(G_('https://api.polyhaven.com/files/'+src)); a=np.asarray(Image.open(io.BytesIO(G_(f['Displacement']['1k']['png']['url'])))).astype(float); a=a if a.ndim==2 else a[...,0]; lo,hi=np.quantile(a,(.02,.98)); np.save(p,np.clip((a-lo)/(hi-lo),-.15,1.15).astype(np.float32))
        HM[n]=np.load(p)
    return HM[n]
def hs(n,u,v):
    """UV の位置の高さ"""
    h=hmap(n); N=h.shape[0]; x=(np.asarray(u,float)%1)*N; y=((1-np.asarray(v,float))%1)*N; i,j=np.floor(y-.5).astype(int),np.floor(x-.5).astype(int); a,b=y-.5-i,x-.5-j; g=lambda i,j: h[i%N,j%N]; return (g(i,j)*(1-b)+g(i,j+1)*b)*(1-a)+(g(i+1,j)*(1-b)+g(i+1,j+1)*b)*a
def raw(m,mat,P_,F,UV,Nn=None):
    """自前の UV と法線を持つ面を足す（P_,UV,Nn は頂点ごと）"""
    P_=A(P_,float); F=A(F,int).reshape(-1,3); UV=A(UV,float); t=m.S[-1]; q=P_@t[:3,:3].T+t[:3,3]
    if Nn is None:
        fn=np.cross(P_[F[:,1]]-P_[F[:,0]],P_[F[:,2]]-P_[F[:,0]]); fn/=np.maximum(np.linalg.norm(fn,axis=1),1e-9)[:,None]; Nc=np.repeat(fn,3,0)
    else: Nc=A(Nn,float)[F.reshape(-1)]
    Nc=Nc@t[:3,:3].T; Nc/=np.maximum(np.linalg.norm(Nc,axis=1),1e-9)[:,None]; ix=F.reshape(-1); T_=np.tile(A([1.,0,0,1]),(len(ix),1)); m.X.append((mat,q[ix],Nc,T_,UV[ix]))
def vn2(seed,f):
    """滑らかな2次元の雑音"""
    return lambda x,y: noise([np.asarray(x,float)+seed*7.3,np.asarray(y,float)+seed*3.1,np.full(np.shape(x),seed*1.7)],f/8)   # f/8：一粒が 8/f m
def brk(vals,d):
    vals=sorted(set(np.round(vals,4))); o=[]
    for a,b in zip(vals[:-1],vals[1:]): n=max(1,int(round((b-a)/d))); o+=list(np.linspace(a,b,n+1)[:-1])
    return A(o+[vals[-1]])
def vface(m,L_,top,ops,phi,seed,base=-1.,tile=2.,amp=.065,zf=None,plas='v_plaster',dens=900,bulge=.014,ptile=2.,th=.024,stone='v_rubble',d=.026,xoff=None,yoff=0,ends=True,pg=.34,lap=None):
    """壁の片面。+z が表。石の面は高さの図で本当に凹凸させ、漆喰は phi>0 の所に厚みのある膜として載せる。
    top(x)=上端、ops=[(x0,x1,y0,y1)] は開口、phi(x,y) は漆喰の残り（None なら石だけ）"""
    zf=VT/2 if zf is None else zf; xoff=L_/2 if xoff is None else xoff; nb=vn2(seed,9.); Hmx=max(top(x) for x in np.linspace(-L_/2,L_/2,41))
    ez=lambda x: np.clip((L_/2-np.abs(x))/.25,0,1) if ends else np.ones_like(np.asarray(x,float))   # 端で 0：隣とぴたり合う
    bl=lambda x,y: bulge*nb(x,y)*ez(x)
    X=brk([-L_/2,L_/2]+[q for o in ops for q in o[:2]],d); Y=brk([base,Hmx]+[q for o in ops for q in o[2:4]],d); cx,cy=(X[:-1]+X[1:])/2,(Y[:-1]+Y[1:])/2; CX,CY=np.meshgrid(cx,cy,indexing='ij'); tp=A([top(x) for x in cx])[:,None]; ins=CY<tp
    for o in ops: ins&=~((CX>o[0])&(CX<o[1])&(CY>o[2])&(CY<o[3]))
    from scipy.ndimage import binary_dilation,binary_erosion,binary_opening
    if phi is None: pm=np.zeros_like(ins)
    else: pm=(phi(CX,CY)>0)&ins; pm=binary_opening(pm,iterations=1)
    st=ins&binary_dilation(~pm&ins,iterations=2)
    tu=L_/max(1,round(L_/tile)) if ends else tile   # 横は必ず整数回で終わらせ、隣の石積みと絵がつながる
    uvs=lambda x,y,t: np.stack([(x+xoff)/(tu if t==tile else t),(y+yoff)/t+math.ceil(1.5/t)+1],-1)
    if st.any() and stone:
        GX,GY=np.meshgrid(X,Y,indexing='ij'); TP=A([top(x) for x in X])[:,None]; GY=np.minimum(GY,TP); u=uvs(GX,GY,tile); hh=hs(stone,u[...,0],u[...,1]); GZ=zf+amp*(hh-.62)+bl(GX,GY); ny=len(Y); I,J=np.nonzero(st); a=I*ny+J; F=np.concatenate([np.stack([a,a+ny,a+ny+1],1),np.stack([a,a+ny+1,a+1],1)]); V=np.stack([GX,GY,GZ],-1).reshape(-1,3); us,inv=np.unique(F,return_inverse=True); V=V[us]; F=inv.reshape(-1,3); ar=st.sum()*d*d; v,f,_=deci(V,F,None,max(40,int(ar*dens)))
        for q in(-L_/2,L_/2): v[np.abs(v[:,0]-q)<.012,0]=q
        fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); vn_=np.zeros_like(v); [np.add.at(vn_,f[:,k],fn) for k in range(3)]; vn_/=np.maximum(np.linalg.norm(vn_,axis=1),1e-9)[:,None]; vn_=vn_*.45+[0,0,1.]; raw(m,stone,v,f,uvs(v[:,0],v[:,1],tile),vn_)
    if pm.any():
        from skimage import measure
        pad=np.zeros((pm.shape[0]+2,pm.shape[1]+2)); s=phi(CX,CY); s=np.where(pm,np.clip(s,.02,.5),np.where(ins,np.clip(s,-.5,-.02),-.5)); pad[:]=-.5; pad[1:-1,1:-1]=s; ex=np.r_[X[0]-(X[1]-X[0])/2,cx,X[-1]+(X[-1]-X[-2])/2]; ey=np.r_[Y[0]-(Y[1]-Y[0])/2,cy,Y[-1]+(Y[-1]-Y[-2])/2]; cs=[]
        vx=[-L_/2,L_/2]+[q for o in ops for q in o[:2]]; hy=[base]+[q for o in ops for q in o[2:4]]
        for c in measure.find_contours(pad,0.):
            p=np.stack([np.interp(c[:-1,0],np.arange(len(ex)),ex),np.interp(c[:-1,1],np.arange(len(ey)),ey)],1); k_=np.zeros((len(p),2),int)
            for q in vx: w=np.abs(p[:,0]-q)<d*1.05; w&=(np.abs(q)>L_/2-1e-6)|np.any([[(q in o[:2]) and o[2]-d<y<o[3]+d for y in p[:,1]] for o in ops] or [np.zeros(len(p),bool)],axis=0); p[w,0]=q; k_[w,0]=1
            for q in hy: w=np.abs(p[:,1]-q)<d*1.05; w&=(abs(q-base)<1e-6)|np.any([[(q in o[2:4]) and o[0]-d<x<o[1]+d for x in p[:,0]] for o in ops] or [np.zeros(len(p),bool)],axis=0); p[w,1]=q; k_[w,1]=1
            t_=A([top(x) for x in p[:,0]]); w=np.abs(p[:,1]-t_)<d*1.3; p[w,1]=t_[w]; k_[w,1]=1
            o=[]
            for i in range(len(p)):   # 縁から縁へ移る所に角を足す
                a,b=p[i],p[(i+1)%len(p)]; o.append(a)
                if k_[i,0] and not k_[i,1] and k_[(i+1)%len(p),1] and not k_[(i+1)%len(p),0]: o.append(A([a[0],b[1]]))
                elif k_[i,1] and not k_[i,0] and k_[(i+1)%len(p),0] and not k_[(i+1)%len(p),1]: o.append(A([b[0],a[1]]))
            q=measure.approximate_polygon(np.vstack([o,o[:1]]),(.010 if ends else .024))[:-1]
            if len(q)>2 and abs(area2(q))>.004: cs.append(q)
        if cs:
            pts=[];E=[]
            for c in cs: o=len(pts); pts+=[tuple(p) for p in c]; E+=[(o+j,o+(j+1)%len(c)) for j in range(len(c))]
            g=np.stack(np.meshgrid(np.arange(-L_/2+pg/2,L_/2,pg),np.arange(base+pg/2,Hmx,pg)),-1).reshape(-1,2); g=g[inside(g,cs)&(edist(g,cs)>min(.10,pg*.45))] if len(g) else g; al=pts+[tuple(p) for p in g]; r=delaunay_2d_cdt([Vector(p) for p in al],E,[],0,1e-5); q=A([tuple(p) for p in r[0]]); f=A(r[2]).reshape(-1,3); f=f[inside(q[f].mean(1),cs)]; e0,e1=q[f[:,1]]-q[f[:,0]],q[f[:,2]]-q[f[:,0]]; cr=e0[:,0]*e1[:,1]-e0[:,1]*e1[:,0]; f=np.where((cr>0)[:,None],f,f[:,::-1]); f=f[np.abs(cr)>1e-7]; u=uvs(q[:,0],q[:,1],ptile); fr=lambda x,y,t: zf+th+t+bl(x,y)+(lap(x,y) if lap else 0); z=fr(q[:,0],q[:,1],.018*(hs('v_plaster',u[:,0],u[:,1])-.5)*ez(q[:,0])); raw(m,plas,np.c_[q,z],f,u,np.tile(A([0,0,1.]),(len(q),1)))
            for c in cs:   # 膜の断面。剥がれた縁に厚みが見える
                n=len(c); s_=1 if inside(A([c[0]+(c[1]-c[0])*.5+A([-(c[1]-c[0])[1],(c[1]-c[0])[0]])/max(np.linalg.norm(c[1]-c[0]),1e-9)*.004]),cs)[0] else -1; e=np.roll(c,-1,0)-c; e/=np.maximum(np.linalg.norm(e,axis=1),1e-9)[:,None]; nn=np.stack([e[:,1],-e[:,0]],1)*s_; nv=nn+np.roll(nn,1,0); nv/=np.maximum(np.linalg.norm(nv,axis=1),1e-9)[:,None]; u=uvs(c[:,0],c[:,1],ptile); zt=fr(c[:,0],c[:,1],.018*(hs('v_plaster',u[:,0],u[:,1])-.5)*ez(c[:,0])); P0=np.c_[c,zt]; P1=np.c_[c+nv*.006,zt-.010]; P2=np.c_[c+nv*.004,zt-th-.030]; V=np.vstack([P0,P1,P2] if ends else [P0,P2]); U=np.vstack([u,u+nv*.004,u+nv*.02] if ends else [u,u+nv*.02]); Nn=np.vstack(([np.c_[nv*.5,np.ones(n)],np.c_[nv,np.full(n,.35)],np.c_[nv,np.zeros(n)]]) if ends else [np.c_[nv*.7,np.ones(n)],np.c_[nv,np.zeros(n)]]); F=[]
                for k in((0,1) if ends else (0,)):
                    for j in range(n):
                        a,b=k*n+j,k*n+(j+1)%n; mx,my=(c[j]+c[(j+1)%n])/2
                        if abs(abs(mx)-L_/2)<1e-4 or abs(my-base)<1e-4: continue
                        F+=[(a,a+n,b+n),(a,b+n,b)] if s_>0 else [(a,b+n,a+n),(a,b,b+n)]
                if F: raw(m,plas,V,F,U,Nn)
def block(m,c,h,seed,rx=0,ry=0,rz=0,cell=.12,rd=.026,amp=.009,mat='v_cut',skip=(),tile=1.15,fine=0,plain=()):
    """手で割った切石一つ。角が減り、面がうねり、四隅の長さが揃わない。skip=((軸,向き),…) は見えない面"""
    r=rng(seed*7919+int(abs(c[0]*71+c[1]*131+c[2]*17)*10)); h=A(h,float); rd=min(rd*r.uniform(.7,1.4),h.min()*.7); J=r.uniform(-.011,.011,(2,2,2,3)); fr=float(seed%97)+r.uniform(0,9); uo=r.uniform(0,3,2); P_=[];F=[];U=[]
    g=[np.unique(np.round(np.r_[-h[a],np.linspace(-h[a]+rd*.75,h[a]-rd*.75,max(2,int(round(2*h[a]/cell))+1) if fine else 2),h[a]],5)) for a in range(3)]
    for a in range(3):
        b,d=[k for k in range(3) if k!=a]
        for sg in(-1,1):
            if (a,sg) in skip: continue
            gb,gd=(g[b][[0,-1]],g[d][[0,-1]]) if (a,sg) in plain else (g[b],g[d]); B_,D_=np.meshgrid(gb,gd,indexing='ij'); q=np.zeros(B_.shape+(3,)); q[...,a]=sg*h[a]; q[...,b]=B_; q[...,d]=D_; o=len(P_) and sum(len(p) for p in P_); nb,nd=B_.shape; P_.append(q.reshape(-1,3)); i,j=np.meshgrid(np.arange(nb-1),np.arange(nd-1),indexing='ij'); p=(i*nd+j).reshape(-1)+o; f=np.concatenate([np.stack([p,p+nd,p+nd+1],1),np.stack([p,p+nd+1,p+1],1)]); e=np.cross(np.eye(3)[b],np.eye(3)[d])[a]*sg; F.append(f if e>0 else f[:,::-1]); u=[2,1] if a==0 else [0,2] if a==1 else [0,1]; U.append(q.reshape(-1,3)[:,u])
    P_=np.vstack(P_); F=np.vstack(F); U=np.vstack(U); k=np.clip(P_,-(h-rd),h-rd); d=P_-k; n=d/np.maximum(np.linalg.norm(d,axis=1),1e-9)[:,None]; w=k+rd*n; t=(P_/h+1)/2; T=lambda i: np.where(i,t,1-t); jt=sum((T(A([x,y,z],bool)).prod(1))[:,None]*J[x,y,z] for x in(0,1) for y in(0,1) for z in(0,1)); nz=noise([w[:,0]+fr,w[:,1]+fr*1.7,w[:,2]+fr*.6],7.)*amp*1.6+noise([w[:,0]*1.+fr,w[:,1]+fr,w[:,2]+3.],21.)*amp*.55; w=w+n*nz[:,None]+jt
    fn=np.cross(w[F[:,1]]-w[F[:,0]],w[F[:,2]]-w[F[:,0]]); key=np.round(P_*1e4).astype(np.int64); _,iv=np.unique(key,axis=0,return_inverse=True); iv=iv.reshape(-1); N=np.zeros((iv.max()+1,3)); [np.add.at(N,iv[F[:,i]],fn) for i in range(3)]; N/=np.maximum(np.linalg.norm(N,axis=1),1e-9)[:,None]; m.push(Tr(*c),Ry(ry),Rx(rx),Rz(rz)); raw(m,mat,w,F,U/tile+uo+2,N[iv]); m.S.pop()
def vcap(m,L_,top,base=-1.,x=None,t=VT):
    """壁の端の小口。隣が無い時に見える"""
    for s in((-1,1) if x is None else x):
        X=s*L_/2; H=top(X); ys=np.linspace(base,H,9); V=[(X,y,z) for y in ys for z in(-t/2,0,t/2)]; F=[f for i in range(8) for k in(0,1) for p in(i*3+k,) for f in((p,p+3,p+4),(p,p+4,p+1))]; F=[f if s>0 else f[::-1] for f in F]; V=A(V); c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])[0]*s; F=F if c>0 else [f[::-1] for f in F]; raw(m,'v_rubble',V,F,np.stack([V[:,2]/2+.5,V[:,1]/2+2],1))
def vtop(m,L_,top,seed,t=VT,rough=0,n=14):
    """壁の上端。崩れた所は割り栗が見える"""
    r=rng(seed+77); xs=np.linspace(-L_/2,L_/2,n+1); V=[(x,top(x)+(r.uniform(-.02,.03) if rough and 0<k<3 else 0),z) for x in xs for k,z in enumerate(np.linspace(-t/2,t/2,4))]; F=[f for i in range(n) for k in range(3) for p in(i*4+k,) for f in((p,p+5,p+4),(p,p+1,p+5))]; V=A(V); raw(m,'v_rubble',V,F,np.stack([(V[:,0]+L_/2)/2,V[:,2]/2+2],1))
    if rough:
        for i in range(rough):
            x=r.uniform(-L_/2+.15,L_/2-.15); s=r.uniform(.12,.26); m.push(Tr(x,top(x)-s*.35,r.uniform(-.13,.13)),Ry(r.uniform(0,6.28))); m.scan('mossrock' if i%2 else 'greyrock',(s*1.4,s*.85,s*1.05),sel=i,near=1); m.S.pop()
def mort(m,c,h,s):
    """額縁の石の奥の目地。表・裏・内側の三面"""
    x0,x1=c[0]-s*h[0],c[0]+s*h[0]; V=A([(x1,-h[1],h[2]),(x0,-h[1],h[2]),(x0,-h[1],-h[2]),(x1,-h[1],-h[2])]+[(x1,h[1],h[2]),(x0,h[1],h[2]),(x0,h[1],-h[2]),(x1,h[1],-h[2])],float)+A([0,c[1],0]); F=[f for a in(0,1,2) for f in((a,a+1,a+5),(a,a+5,a+4))]; n=np.cross(V[1]-V[0],V[5]-V[0])[2]; F=F if n>0 else [f[::-1] for f in F]; raw(m,'v_plaster2',V,F,[((v[0]+v[2])/2+2.5,v[1]/2+1.6) for v in V])
def jambs(m,o,seed,t=VT,proud=.040,mat='stone',lintel='timber',sill=False,base=0,relieve=True,thin=0):
    """開口の額縁。長い石と短い石を交互に積み、上に一本の楣。壁の両面に少しずつ出る"""
    r=rng(seed+31); x0,x1,y0,y1=o; w=x1-x0
    for s,X in((-1,x0),(1,x1)):
        y=y0-(.0 if sill else .12); k=0; m.box((X+s*.10,(y0+y1)/2+.03,0),(.088,(y1-y0)/2+.05,t/2+proud*.45),None) if False else mort(m,(X+s*.10-s*.012,(y0+y1)/2+.03,0),(.088,(y1-y0)/2+.05,t/2+proud*.40),s)
        while y<y1-.04:
            h=r.uniform(.20,.34); h=y1-y if y+h>y1-.12 else h; wd=(.27 if k%2 else .155)*r.uniform(.9,1.1); p=proud*r.uniform(.6,1.1); block(m,(X+s*wd/2-s*.004,y+h/2,0),(wd/2,h/2-.004,t/2+p),seed+k*7+(3 if s>0 else 0),skip=((0,s),(1,-1),(1,1))+(((2,-1),) if thin else ()),plain=((2,-1),)); y+=h; k+=1
    if lintel=='stone': block(m,((x0+x1)/2,y1+.13,0),(w/2+.24,.135,t/2+proud),seed+71,skip=((1,1),),plain=((2,-1),(0,1),(0,-1),(1,-1)))
    else:
        for z,q in((t/4+.03,0),(-t/4-.03,1)): m.box(((x0+x1)/2+r.uniform(-.02,.02),y1+.085+.01*q,z),(w/2+.26+r.uniform(-.03,.03),.088,t/4+.012),{'timber':'plank','grey':'greywood','tar':'tarwood'}[lintel],ch=.012,j=.008,seed=seed+q)
    if sill: block(m,((x0+x1)/2,y0-.045,.03),(w/2+.12,.05,t/2+.05),seed+9,rx=.05,plain=((2,-1),(1,-1)))
def winframe(m,o,mat='greywood',bars=(1,1),z=.03,back=True):
    x0,x1,y0,y1=o; cx,cy=(x0+x1)/2,(y0+y1)/2; [m.box((x,cy,z),(.030,(y1-y0)/2,.035),mat,ch=.004) for x in(x0+.028,x1-.028)]; [m.box((cx,y,z),((x1-x0)/2,.030,.035),mat,ch=.004) for y in(y0+.028,y1-.028)]
    for i in range(bars[0]): m.box((x0+(x1-x0)*(i+1)/(bars[0]+1),cy,z),(.016,(y1-y0)/2,.018),mat,ch=.003)
    for i in range(bars[1]): m.box((cx,y0+(y1-y0)*(i+1)/(bars[1]+1),z),((x1-x0)/2,.016,.018),mat,ch=.003)
def cover(seed,L_,base=.42,holes=1.,ops=(),up=False,top=None,spots=()):
    """漆喰の残り具合。根もとは撥ねた水で落ち、開口の下と気まぐれな所で剥がれる。端は必ず残す（継ぎ目を隠す）"""
    a,b=vn2(seed,16.),vn2(seed+5,40.)
    def f(x,y):
        e=np.clip((np.abs(x)-(L_/2-.42))/.30,0,1); n=a(x,y)*.6+b(x,y)*.32; v=.42+.62*n*holes
        if not up: v=np.minimum(v,(y-base-.26*a(x*1.3,y*.2+3)-.10*b(x,y))*2.2)
        for o in ops: v=v-.75*np.exp(-((x-(o[0]+o[1])/2)/((o[1]-o[0])*.7))**4-((y-(o[2]-.22))/.24)**2)*(o[2]>.3)*(.6+.6*n)
        if spots:
            wx=x+.42*a(x+9.,y)+.16*b(x,y+5.); wy=y+.42*a(x,y+17.)+.16*b(x+3.,y)
            for sx,sy,rx,ry,s in spots: v=v-s*np.exp(-((wx-sx)/rx)**2-((wy-sy)/ry)**2)*(1+.9*n)
        w=.45 if up or L_<1.5 else np.clip((y-base-.02)*2.2,-.5,.45)   # 端では、根もとの境目の高さだけを隣と揃える
        return v*(1-e)+w*e
    return f
def vwall(m,L_,seed,ops=(),H=VH,ext=None,inn=None,frames=(),base=-1.,top=None,up=False,jam=True,plas='v_plaster',lint='grey',extk={},innk={},caps=(-1,1),rough=0):
    """外と内と小口をまとめた一枚の壁"""
    ops=[tuple(o) for o in ops]; top=top or (lambda x: H); fl=lambda f: None if f is None else (lambda x,y: f(-x,y)); iop=[(-o[1],-o[0],o[2],o[3]) for o in ops]
    vface(m,L_,top,ops,ext,seed,base,plas=plas,**extk)
    with m.push(Ry(pi)): vface(m,L_,lambda x: top(-x),iop,inn,seed+50,-.12 if not up else 0.,**({'plas':'v_plaster','amp':.05,'dens':620}|innk))
    vcap(m,L_,top,base,caps); vtop(m,L_,top,seed,rough=rough)
    if jam: [jambs(m,o,seed+i*13,lintel=lint if isinstance(lint,str) else lint[i],sill=o[2]>.3) for i,o in enumerate(ops)]
VK=dict(aod=.9,rays=30)
def DV(n,size,desc,col=(),mat='v_rubble',**k): return DR('mura',n,size,mat,desc,col=col,**k)
wc=lambda L_,h=VH: [B(0,0,L_/2,VT/2,h)]
def oc(L_,ops,h=VH):
    """開口を避けた当たり。戸口は抜け、窓は塞ぐ"""
    o=[]; x=-L_/2
    for a in sorted(ops):
        if a[2]>.3: continue
        o+=[B((x+a[0])/2,0,(a[0]-x)/2,VT/2,h),B((a[0]+a[1])/2,0,(a[1]-a[0])/2,VT/2,h,a[3])]; x=a[1]
    return o+[B((x+L_/2)/2,0,(L_/2-x)/2,VT/2,h)]
full=lambda s: (lambda x,y: .5+0*x)
inn_=lambda s,L_,spots=(): cover(s,L_,.10,.55,spots=spots)
@DV('v_wall_05',(.5,2.5,.6),'壁 0.5m。寸法合わせ',wc(.5))
def _(m): vwall(m,.5,1,ext=lambda x,y: .4+0*x,inn=lambda x,y: .4+0*x); return m,VK
@DV('v_wall_1',(1,2.5,.6),'壁 1m。何も無い',wc(1))
def _(m): vwall(m,1.,2,ext=cover(2,1.,.35,.7),inn=inn_(2,1.)); return m,VK
@DV('v_wall_2',(2,2.5,.6),'壁 2m。根もとの漆喰が落ち、荒石が出る',wc(2))
def _(m): vwall(m,2.,3,ext=cover(3,2.,.46,1.,spots=((.25,1.75,.32,.22,.9),)),inn=inn_(3,2.)); return m,VK
@DV('v_wall_3',(3,2.5,.6),'壁 3m。大きく剥がれた所が一つ、雨だれの筋',wc(3))
def _(m): vwall(m,3.,4,ext=cover(4,3.,.40,1.1,spots=((-.55,1.35,.55,.42,1.5),(.9,2.2,.35,.25,.8))),inn=inn_(4,3.,((.6,.9,.3,.25,.9),))); return m,VK
D1=(-.48,.48,0,1.96)
@DV('v_door_2',(2,2.5,.62),'戸口のある壁 2m（開き 0.96×1.96）。石の額縁と木の楣',oc(2,[D1]))
def _(m): vwall(m,2.,5,[D1],ext=cover(5,2.,.35,.8),inn=inn_(5,2.)); m.box((0,-.055,.03),(.62,.055,VT/2+.10),'stone',ch=.022,j=.008); m.box((0,1.985,-.02),(.48,.02,.05),'greywood'); return m,VK
D3=(-1.06,-.10,0,1.96); W3=(.55,1.05,1.0,1.62)
@DV('v_door_3',(3,2.5,.62),'戸口と小窓のある壁 3m。窓の下に雨だれ',oc(3,[D3]))
def _(m): vwall(m,3.,6,[D3,W3],ext=cover(6,3.,.42,1.,[W3]),inn=inn_(6,3.),lint=['grey','stone']); m.box((-.58,-.055,.03),(.62,.055,VT/2+.10),'stone',ch=.022,j=.008); winframe(m,W3,bars=(1,1)); return m,VK
W2=(-.34,.34,.92,1.72)
@DV('v_win_2',(2,2.5,.62),'窓のある壁 2m（0.68×0.8）。敷石の下に水の筋',wc(2))
def _(m): vwall(m,2.,7,[W2],ext=cover(7,2.,.44,1.,[W2]),inn=inn_(7,2.)); winframe(m,W2,bars=(1,2)); return m,VK
W5=((-1.05,-.45,.95,1.70),(.42,1.02,.95,1.70))
@DV('v_win_3',(3,2.5,.62),'二つ窓の壁 3m。片方は板で塞いである',wc(3))
def _(m): vwall(m,3.,8,W5,ext=cover(8,3.,.40,1.,W5),inn=inn_(8,3.)); winframe(m,W5[0]); r=rng(8); [m.box((.72+r.uniform(-.02,.02),1.08+.19*i,.10),(.29,.082,.012),'greywood' if i!=1 else 'plank',ch=.004,rz=r.uniform(-.03,.03),j=.004) for i in range(4)]; [m.beam((x,.98,.085),(x,1.68,.085),.05,.022,'greywood') for x in(.50,.94)]; return m,VK
@DV('v_patch_3',(3,2.5,.66),'直した壁 3m。塞いだ戸口、色の違う漆喰、当て板、つぎ足した石',wc(3))
def _(m):
    vwall(m,3.,9,ext=cover(9,3.,.40,1.,spots=((-.55,.95,.62,1.0,2.4),)),inn=inn_(9,3.)); o=(-1.02,-.10,0,1.90); r=rng(9); jambs(m,(-1.02,-.10,-.1,1.90),21,t=VT*.98,lintel='grey')
    with m.push(Tr(-.56,0,-.045)): vface(m,.92,lambda x: 1.90,(),None,31,-.1,amp=.055,dens=800,xoff=.7,bulge=0,ends=False)
    q=cover(12,1.3,0,.5,up=True)
    with m.push(Tr(.72,1.15,.012)): vface(m,1.5,lambda x: .92,(),lambda x,y: .62-L(x/.62,(y-.15)/.66)**2.5+.22*vn2(3,22.)(x,y),33,-.75,plas='v_plaster2',ends=False,dens=1)
    [m.box((.78+r.uniform(-.03,.03),.34+.20*i,VT/2+.055),(.34+r.uniform(-.04,.04),.090,.012),'greywood' if i else 'plank',ch=.004,rz=r.uniform(-.04,.04),j=.005) for i in range(3)]; nails(m,[(x,.34+.20*i,VT/2+.068) for x in(.52,1.04) for i in range(3)],.008); return m,VK
brk1=lambda x: 1.35+.45*math.sin(x*2.2+.4)+.18*math.sin(x*7)+.55*max(0,-x/1.5)**2
@DV('v_broken_3',(3,2.5,.7),'崩れた壁 3m。上が波に落ち、割り栗と二枚の面が見える。左端は高さ2.4m',[B(-1.1,0,.4,.27,2.0),B(0,0,.7,.27,1.4),B(1.1,0,.4,.27,1.1)])
def _(m): f=lambda x: min(2.45,brk1(x)); vwall(m,3.,10,ext=lambda x,y: np.minimum(cover(10,3.,.50,1.3)(x,y),(np.vectorize(f)(x)-.24-y)*2.5+.35*vn2(4,30.)(x,y)),inn=lambda x,y: np.minimum(inn_(10,3.)(x,y),(np.vectorize(f)(-x)-.2-y)*2.5),top=f,rough=22); return m,VK
@DV('v_stub_2',(2,.95,.8),'膝の高さで残った壁 2m。手前へ石がこぼれる',[B(0,0,1.,.27,.6)])
def _(m):
    f=lambda x: .62+.16*math.sin(x*3.1)+.09*math.sin(x*9); vwall(m,2.,11,ext=None,inn=lambda x,y: (.3-y)*3+.5*vn2(4,30.)(x,y),top=f,rough=14); r=rng(11)
    for i in range(12): s=r.uniform(.08,.24); m.push(Tr(r.uniform(-.9,.9),-.05,.36+r.uniform(0,.35)),Ry(i*2.)); m.scan('greyrock' if i%2 else 'mossrock',(s*1.4,s*.8,s),sel=i,near=1); m.S.pop()
    return m,VK
@DV('v_tide_3',(3,2.5,.62),'潮の届く壁 3m。腰の高さに塩と貝の線、下は黒ずんだ石、上だけ白い',wc(3))
def _(m):
    vwall(m,3.,12,ext=cover(12,3.,1.12,.8),inn=inn_(12,3.)); r=rng(12); n=60; V=[];F=[]
    for i in range(n+1): x=-1.5+3*i/n; w=.030*(1+.8*math.sin(x*7)+.5*math.sin(x*17)); y=1.02+.03*math.sin(x*3)*(abs(x)<1.4); z=VT/2+.012; V+=[(x,y-w,z),(x,y,z+.016),(x,y+w*.7,z)]
    for i in range(n):
        for k in(0,1): p=i*3+k; F+=[(p,p+3,p+4),(p,p+4,p+1)]
    m.add(V,F,'salt'); [barna(m,(x,y,VT/2+.02),(0,0,1),r.uniform(.012,.03),r) for x,y in zip(r.uniform(-1.4,1.4,70),.95-np.abs(r.normal(0,.35,70))) if y>-.05]; [m.tube([(x,y,VT/2+.03),(x+.02,y-.12,VT/2+.05),(x+.01,y-r.uniform(.2,.35),VT/2+.03)],[.004,.011,.002],4,'weed',flat=.3) for x,y in zip(r.uniform(-1.4,1.4,26),r.uniform(.3,.8,26))]; return m,VK
@DV('v_rough_3',(3,2.5,.62),'塗っていない荒石の壁 3m。舟小屋や納屋に。目地が深い',wc(3))
def _(m): vwall(m,3.,13,ext=None,inn=None,extk=dict(amp=.085,tile=3.,dens=640),innk=dict(tile=3.,dens=420)); return m,VK
WR=(-.22,.22,1.25,1.60)
@DV('v_rough_win_3',(3,2.5,.62),'荒石の壁 3m。煙と風のための小さな穴',wc(3))
def _(m): vwall(m,3.,14,[WR],ext=None,inn=None,extk=dict(amp=.085,tile=3.,dens=640),innk=dict(tile=3.,dens=420),lint='stone'); return m,VK
@DV('v_up_2',(2,2.5,.62),'二階の壁 2m。小さな窓。下の壁の上（y+2.5）に置く',wc(2))
def _(m): o=(-.28,.28,.75,1.40); vwall(m,2.,15,[o],ext=cover(15,2.,0,1.,[o],up=True),inn=inn_(15,2.),base=0.,up=True); winframe(m,o); return m,VK
@DV('v_up_3',(3,2.5,.62),'二階の壁 3m。色の違う塗り直しが半分',wc(3))
def _(m): vwall(m,3.,16,ext=cover(16,3.,0,1.2,up=True,spots=((.4,1.5,.5,.35,1.5),)),inn=inn_(16,3.),base=0.,up=True,plas='v_plaster'); return m,VK
def gable(m,W,seed,ops=(),plas='v_plaster',cut=None,ext=None,rough=0):
    a=W/2+.27; f=lambda x: max(.02,a-abs(x)) if cut is None else max(.02,min(a-abs(x),cut(x))); L_=W+.54; ex=ext or cover(seed,L_*3,0,1.1,ops,up=True); e2=lambda x,y: np.minimum(ex(x,y),(np.vectorize(f)(x)-y)*3+.30)
    ops=[tuple(o) for o in ops]; vface(m,L_,f,ops,e2,seed,0.,plas=plas,ends=False,yoff=.5)
    with m.push(Ry(pi)): vface(m,L_,lambda x: f(-x),[(-o[1],-o[0],o[2],o[3]) for o in ops],lambda x,y: .5+.5*vn2(seed+9,16.)(x,y),seed+50,0.,ends=False,amp=.05,dens=600,yoff=.5)
    vtop(m,L_,f,seed,rough=rough,n=22); [jambs(m,o,seed+i*13,lintel='grey',sill=True) for i,o in enumerate(ops)]
OG=(-.25,.25,.55,1.10)
for W_,s_ in((3,20),(4,21),(5,22)):
    def _(m,W=W_,s=s_): gable(m,W,s,[OG]); winframe(m,OG,bars=(0,1)); return m,VK
    DV(f'v_gable_{W_}',(W_+.54,W_/2+.27,.62),f'妻壁の三角 幅{W_}m。小窓つき。壁の上（y+2.5）に置く。勾配45度',[B(0,0,W_/4,VT/2,W_/4)])(_)
@DV('v_gable_4b',(4.54,2.27,.62),'妻壁の三角 幅4m。窓は無く、右肩に塗り直し',[B(0,0,1.,VT/2,1.)])
def _(m): gable(m,4,23,()); return m,VK
@DV('v_gable_4_broken',(4.54,1.6,.7),'落ちた妻壁 幅4m。片側だけ斜めに残る',[B(-1.1,0,.6,VT/2,.9)])
def _(m): gable(m,4,24,(),cut=lambda x: 1.15-.55*x+.12*math.sin(x*6),rough=14); return m,VK
def quoin(m,H,base,seed,w=.30,brk=None,arms=((-1,0),(0,-1))):
    """角の切石。arms は壁の延びる向き。長い石を一段ごとに別の壁へ噛ませる。外の面は漆喰より少しだけ出る"""
    r=rng(seed); y=base; k=0; H1=H if brk is None else brk
    if len(arms)==2:   # 目地：石の少し奥に塗った面。隙間が黒く抜けない
        ax,az=arms[0][0],arms[1][1]; e=.284; j_=.56; V=[(-ax*e,base,az*j_),(-ax*e,base,-az*e),(ax*j_,base,-az*e)]; V+=[(x,H1-.02,z) for x,_,z in V]; F=[(0,1,4),(0,4,3),(1,2,5),(1,5,4)]; V=A(V); c=np.cross(V[1]-V[0],V[4]-V[0])[0]*-ax; F=F if c>0 else [f[::-1] for f in F]; raw(m,'v_plaster2',V,F,[((v[0]+v[2]*ax)/2+2,v[1]/2+1.6) for v in V])
    while y<H1-.02:
        h=r.uniform(.17,.34); h=H1-y if y+h>H1-.12 else h; o=[.300+r.uniform(-.008,.012) for _ in range(4)]; lo=[-o[0],-o[1]]; hi=[o[2],o[3]]; l=r.uniform(.44,.66); s_=r.uniform(.29,.36)
        for q,(ax,az) in enumerate(arms):
            e=l if q==k%len(arms) else s_
            if ax: (lo if ax<0 else hi)[0]=ax*max(e,.29)
            if az: (lo if az<0 else hi)[1]=az*max(e,.29)
        if r.random()<.22 and y>.1: grow(m,(hi[0],y,0),(1,.3,0),.06,'crack')
        block(m,((lo[0]+hi[0])/2,y+h/2,(lo[1]+hi[1])/2),((hi[0]-lo[0])/2,h/2-.003,(hi[1]-lo[1])/2),seed*13+k,skip=[(0 if ax else 2,ax or az) for ax,az in arms]+[(1,1),(1,-1)]); y+=h; k+=1
CA=((-1,0),(0,-1)); TA=((-1,0),(1,0),(0,-1)); XA=((-1,0),(1,0),(0,-1),(0,1))
for n_,s_,b_,ar_,d_ in(('v_post',30,None,CA,'家の角。外の角が +x +z、壁は -x と -z へ延びる。長い石を交互に壁へ噛ませる'),('v_post_b',37,None,CA,'家の角の別の積み方'),('v_post_t',61,None,TA,'丁字の交点。壁は ±x と -z へ'),('v_post_broken',44,1.45,CA,'崩れた角。高さ1.45m')):
    def _(m,s=s_,b=b_,a=ar_): quoin(m,VH,-1.,s,brk=b,arms=a); return m,VK
    DV(n_,(.95,b_ or 2.5,.95),d_,[B(-.05,-.05,.34,.34,b_ or 2.5)],'stone')(_)
for n_,s_,ar_ in(('v_post_up',51,CA),('v_post_up_t',58,TA)):
    def _(m,s=s_,a=ar_): quoin(m,VH,0.,s,arms=a); return m,VK
    DV(n_,(.95,2.5,.95),'二階の角。y+2.5 に置く',[B(-.05,-.05,.34,.34,2.5)],'stone')(_)
@DV('v_wattle_2',(2,2.4,.16),'家の中の仕切り 2m。編んだ柴に土を塗り、下が割れて編み目が見える',[B(0,0,1,.08,2.4)])
def _(m):
    r=rng(17); [m.tube([(x,-.05,0),(x,2.4,0)],.045,8,'bark',rough=.06,seed=i) for i,x in enumerate((-.95,-.32,.32,.95))]; [m.tube([(-1.,.10+.085*k,.022*(-1)**k),(-.6,.10+.085*k,-.03*(-1)**k),(0,.10+.085*k,.03*(-1)**k),(.6,.10+.085*k,-.03*(-1)**k),(1.,.10+.085*k,.022*(-1)**k)],.012,5,'bark',rough=.1,seed=k) for k in range(12)]
    for s in(0,1):
        with m.push(Ry(pi*s)): vface(m,2.,lambda x: 2.4,(),lambda x,y: (y-.62-.35*vn2(17+s,14.)(x,y))*2,18+s*3,0.,zf=.045,plas='v_plaster2',dens=1,amp=0,stone='v_plaster',th=.02,ends=False)
    m.box((0,2.36,0),(1.,.05,.07),'plank',ch=.006); return m,dict(aod=.6,rays=30)
# 石垣。+z が表、x方向に3mで続く。上端 y=高さ が段の地面。背は土に埋める
def retain(m,L_,H,seed,batter=.10,cop=True,base=-1.2,ends=(-1,1),top=None,dens=430,moss=1):
    f=top or (lambda x: H-.10 if cop else H); n0=len(m.X); vface(m,L_,f,(),None,seed,base,tile=3.,amp=.12,zf=0.,dens=dens,bulge=.035,d=.036)
    for i in range(n0,len(m.X)): nm,P_,N_,T_,U_=m.X[i]; P_=P_.copy(); t=np.linalg.inv(m.S[-1]); q=P_@t[:3,:3].T+t[:3,3]; q[:,2]-=np.maximum(q[:,1],-.3)*batter; P_=q@m.S[-1][:3,:3].T+m.S[-1][:3,3]; m.X[i]=(nm,P_,N_,T_,U_)
    r=rng(seed+5); zt=-H*batter
    if cop:
        x=-L_/2
        while x<L_/2-.01: w=min(r.uniform(.38,.72),L_/2-x); w=L_/2-x if L_/2-x-w<.22 else w; m.box((x+w/2,H-.055,zt-.16),(w/2-.006,.062,.235+r.uniform(-.02,.02)),'stone',ch=.020,j=.009,ry=r.uniform(-.015,.015),seed=int(x*50)+seed); x+=w
    for s in ends: ys=np.linspace(base,f(s*L_/2),7); V=[(s*L_/2,y,z-max(y,-.3)*batter) for y in ys for z in(-.55,0)]; F=[g for i in range(6) for g in((i*2,i*2+2,i*2+3),(i*2,i*2+3,i*2+1))]; V=A(V); c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])[0]*s; raw(m,'v_rubble',V,F if c>0 else [g[::-1] for g in F],np.stack([V[:,2]/3+.5,V[:,1]/3+2],1))
    for i in range(int(L_*H*3*moss)): x,y=r.uniform(-L_/2+.1,L_/2-.1),r.uniform(.05,H*.9); [m.tube([(x+.02*k,y,.04-y*batter),(x+.02*k+r.uniform(-.03,.03),y-.03+.10*(k==1),.10-y*batter),(x+.03*k+r.uniform(-.05,.05),y-r.uniform(.06,.16),.10-y*batter)],[.004,.006,.001],3,'weed',flat=.4) for k in range(3)]
for H_,nm_ in((1.,'1'),(2.,'2'),(3.5,'35')):
    for v_,L_ in((0,3.),(1,3.),(2,1.5)):
        if v_==1 and H_==3.5: continue
        def _(m,H=H_,v=v_,L_=L_): retain(m,L_,H,int(60+H*10+v),moss=1+v); return m,dict(aod=.8,rays=28)
        DV(f'v_ishi_{nm_}'+('','_b','_s')[v_],(L_,H_,.6),f'石垣 高さ{H_}m・長さ{L_}m。下ほど張り出す。上端が段の地面'+('。別の積み' if v_==1 else ''),[B(0,-.25,L_/2,.32,H_)])(_)
def corner_out(m,H,seed):
    """出隅。角に大きな切石を互い違いに"""
    r=rng(seed); y=-1.2; k=0; b=.10
    while y<H-.12:
        h=r.uniform(.30,.48); h=H-.115-y if y+h>H-.30 else h; o=max(y+h/2,-.3)*b; a,c=(.62,.36) if k%2 else (.36,.62); m.box((.06-o-a/2,y+h/2,.06-o-c/2),(a/2,h/2-.006,c/2),'stone',ch=.03,j=.018,seed=seed+k); y+=h; k+=1
    m.box((-.22-H*b+.08,H-.055,-.22-H*b+.08),(.30,.062,.30),'stone',ch=.02,j=.01)
for H_,nm_ in((1.,'1'),(2.,'2'),(3.5,'35')):
    def _(m,H=H_): corner_out(m,H,int(90+H*10)); return m,VK
    DV(f'v_ishi_{nm_}_out',(.7,H_,.7),f'石垣の出隅 高さ{H_}m。原点が角の先。壁は -x と -z へ延びる',[B(-.3,-.3,.32,.32,H_)],'stone')(_)
    def _(m,H=H_):
        r=rng(int(95+H*10)); [ (m.push(Tr(-.02+r.uniform(0,.22)+.02,-.08+q,r.uniform(0,.22)+.02),Ry(r.uniform(0,6))),m.scan('mossrock' if i%2 else 'greyrock',(s*1.3,s*.9,s*1.1),sel=i,near=1),m.S.pop()) for i,(s,q) in enumerate(zip(r.uniform(.12,.34,9),np.r_[np.zeros(6),r.uniform(.05,.2,3)]))]; [m.tube([(.03,y,.03),(.10,y+.05,.10),(.14+r.uniform(-.05,.05),y-.12,.14+r.uniform(-.05,.05))],[.006,.008,.001],3,'weed',flat=.4) for y in r.uniform(.1,H*.9,int(9*H))]
        m.box((-.20,H-.055,-.20),(.24,.060,.24),'stone',ch=.02,j=.01); return m,VK
    DV(f'v_ishi_{nm_}_in',(.7,H_,.7),f'石垣の入隅 高さ{H_}m。角に落ちた石と草。原点が角の奥。壁は +x と +z へ延びる',(), 'rock')(_)
@DV('v_ishi_2_fall',(3,2,1.6),'崩れた石垣 高さ2m・長さ3m。真ん中が抜け、土と石が手前へ流れる。登れる',[B(-1.1,-.25,.4,.32,2),B(1.1,-.25,.4,.32,2)],plat=[P(0,.35,.55,1.0,2.0,.1)])
def _(m):
    f=lambda x: 1.9-1.45*math.exp(-(x/.62)**4)-.10*math.sin(x*9); retain(m,3.,2.,71,cop=False,top=f); r=rng(71); [m.box((s*1.12,1.945,-.36),(.36,.062,.235),'stone',ch=.02,j=.012) for s in(-1,1)]
    n=12; V=[(-.85+1.7*i/n+.10*math.sin(j*2),(1.98*(1-j/8)**1.05+.05*math.sin(i*2+j))*max(0,1-abs(2*i/n-1)**3)-.06*(j==8),-.45+1.85*j/8) for j in range(9) for i in range(n+1)]; F=[g for j in range(8) for i in range(n) for p in(j*(n+1)+i,) for g in((p,p+n+1,p+n+2),(p,p+n+2,p+1))]; m.add(V,F,'peat')
    for i in range(30): t=r.random()**.7; s=r.uniform(.10,.36)*(1.1-.3*t); m.push(Tr(r.normal(0,.40)*(.7+t),max(-.05,1.75*(1-t)-.10),-.25+1.65*t),Ry(r.uniform(0,6)),Rx(r.uniform(-.3,.3))); m.scan('greyrock' if i%2 else 'mossrock',(s*1.35,s*.85,s*1.05),sel=i,near=1); m.S.pop()
    return m,dict(aod=.8,rays=28)
# 石段。-z が高い
def steps(m,W,n,rise,run,seed,cheek=0,land=0,z0=0,y0=0):
    """不揃いの石段。一段を二〜三枚の石で、真ん中がすり減る"""
    r=rng(seed)
    for i in range(n):
        y=y0+rise*(i+1); z=z0-run*i; x=-W/2; k=0; cuts=[-W/2]+sorted(r.uniform(-W/2+.35,W/2-.35,max(0,int(W/.75)))) +[W/2]; cuts=[c for j,c in enumerate(cuts) if j in(0,len(cuts)-1) or c-cuts[j-1]>.30]
        for a,b in zip(cuts[:-1],cuts[1:]):
            c=(a+b)/2; dz=r.uniform(-.025,.025); hh=rise*.5+.09; m.push(Tr(c,y-hh,z-run/2+dz-.03),Ry(r.uniform(-.02,.02)),Rx(r.uniform(-.012,.02))); w=(b-a)/2-.005; q=8; xs=np.linspace(-w,w,5); zs=np.linspace(-run/2-.06,run/2+.035,4); V=[]; 
            for X in xs:
                for Z in zs: wear=.030*math.exp(-((c+X)/(W*.30))**2)*(.4+.6*(Z+run/2)/run); V.append((X+r.uniform(-.006,.006)*(abs(X)<w-.01),hh-wear-(.018 if Z>run/2 else 0)-r.uniform(0,.006),Z+(r.uniform(-.018,.012) if Z>run/2 else 0)))
            nx,nz=5,4; F=[g for I in range(nx-1) for J in range(nz-1) for p in(I*nz+J,) for g in((p,p+1,p+nz+1),(p,p+nz+1,p+nz))]; o=len(V)
            for I in range(nx): X,Y,Z=V[I*nz+nz-1]; V+=[(X,Y-.022,Z+.012),(X+r.uniform(-.008,.008),-hh,Z+.004+r.uniform(-.012,.012))]
            for I in range(nx-1): p=I*nz+nz-1; F+=[(p,o+I*2,o+I*2+2),(p,o+I*2+2,p+nz),(o+I*2,o+I*2+1,o+I*2+3),(o+I*2,o+I*2+3,o+I*2+2)]
            for s,I in((-1,0),(1,nx-1)):
                e=len(V); V+=[(V[I*nz+J][0],-hh,V[I*nz+J][2]) for J in range(nz)]; g=[t for J in range(nz-1) for t in((I*nz+J,e+J,e+J+1),(I*nz+J,e+J+1,I*nz+J+1))]; F+=g if s<0 else [t[::-1] for t in g]
            m.add(V,F,'stone'); m.S.pop()
    if cheek:
        for s in(-1,1): [m.box((s*(W/2+.11),y0+rise*(i+1)-.02+r.uniform(-.03,.05),z0-run*(i+.5)),(.11,.14,run*.55),'stone',ch=.02,j=.014,ry=r.uniform(-.04,.04)) for i in range(n)]
for W_,nm_ in((1.2,'12'),(1.8,'18'),(2.4,'24')):
    for v_ in(0,1):
        def _(m,W=W_,v=v_): steps(m,W,5,.20 if not v else .167,.34 if not v else .42,int(W*100)+v*7,cheek=v==0,z0=.85 if not v else 1.05) if not v else steps(m,W,6,.1667,.42,int(W*100)+7,z0=1.26); return m,dict(aod=.6,rays=28)
        n_,z_=((5,.85),(6,1.26))[v_]; DV(f'v_step_{nm_}'+('','_b')[v_],(W_+(.44 if not v_ else 0),1.0,2*z_),f'石段 幅{W_}m・高さ1m'+('・奥行1.7m。脇に縁石' if not v_ else '・奥行2.52m。緩い六段')+'。-z が高い。続けて重ねられる',plat=[P(0,0,W_/2,z_,1.0,.02)],mat='stone')(_)
@DV('v_landing',(2.4,.3,2.4),'踊り場 2.4m角。大きさの違う敷石、縁は落ちかけ',plat=[P(0,0,1.2,1.2,0)],mat='stone')
def _(m): flagfloor(m,2.4,2.4,120); return m,dict(aod=.4,rays=28)
def flagfloor(m,W,L_,seed,camber=0,kerb=False,wheel=0,n0=0,dens=430):
    """敷石の面。高さの図で石ごとに凹凸。x,z とも 2m で繰り返す"""
    d=.045; X=brk([-W/2,W/2],d); Z=brk([-L_/2,L_/2],d); GX,GZ=np.meshgrid(X,Z,indexing='ij'); u,v=(GX+W/2)/2,(-GZ+L_/2)/2+1; h=hs('v_flag',u,v); ez=np.clip((L_/2-np.abs(GZ))/.12,0,1); GY=.050*(h-.72)+camber*(np.abs(GX)/(W/2))**2*-1; GY=np.where(h<.18,GY-.012,GY)
    if wheel: GY-=.022*np.exp(-((np.abs(GX)-wheel)/.12)**2)
    nz=len(Z); I,J=np.meshgrid(np.arange(len(X)-1),np.arange(nz-1),indexing='ij'); a=(I*nz+J).ravel(); F=np.concatenate([np.stack([a,a+1,a+nz+1],1),np.stack([a,a+nz+1,a+nz],1)]); V=np.stack([GX,GY,GZ],-1).reshape(-1,3); vv,ff,_=deci(V,F,None,int(W*L_*dens)); vv[np.abs(vv[:,2]-L_/2)<.02,2]=L_/2; vv[np.abs(vv[:,2]+L_/2)<.02,2]=-L_/2; raw(m,'v_flag',vv,ff,np.stack([(vv[:,0]+W/2)/2,(-vv[:,2]+L_/2)/2+1],1),np.tile(A([0,1.,0]),(len(vv),1)))
    for s in(-1,1): V=[(x,y,s*L_/2) for x in(-W/2,W/2) for y in(-.35,-.02)]; raw(m,'v_flag',V,[(0,2,3),(0,3,1)] if s>0 else [(0,3,2),(0,1,3)],[(q[0]/2+1,q[1]/2+1) for q in V]); V=[(s*W/2,y,z) for z in(-L_/2,L_/2) for y in(-.35,-.02)]; raw(m,'v_flag',V,[(0,3,2),(0,1,3)] if s>0 else [(0,2,3),(0,3,1)],[(q[2]/2+1,q[1]/2+1) for q in V])
    if kerb:
        r=rng(seed+3)
        for s in(-1,1):
            z=-L_/2
            while z<L_/2-.01: l=min(r.uniform(.35,.75),L_/2-z); l=L_/2-z if L_/2-z-l<.2 else l; m.box((s*(W/2+.07),-.03+r.uniform(-.015,.02),z+l/2),(.09,.12,l/2-.006),'stone',ch=.022,j=.012,seed=int(z*40)+seed); z+=l
for W_,nm_ in((1.5,'15'),(2.,'2'),(3.,'3')):
    for v_ in(0,1):
        def _(m,W=W_,v=v_): flagfloor(m,W,2.,130+int(W*10)+v,camber=.03 if v else 0,kerb=v==0,wheel=.62 if v and W>1.8 else 0); return m,dict(aod=.35,rays=26)
        DV(f'v_lane_{nm_}'+('','_b')[v_],(W_+(.3 if not v_ else 0),.2,2.),f'路地の敷石 幅{W_}m・長さ2m'+('。両脇に縁石' if not v_ else '。縁石なし、中高で水が脇へ流れる'),mat='v_flag')(_)
@DV('v_gutter_2',(.62,.45,2.),'溝 2m。底石に濡れた泥、縁は減った切石。内のり0.3m・深さ0.3m',mat='stone')
def _(m):
    r=rng(140)
    for s in(-1,1):
        z=-1.
        while z<.99: l=min(r.uniform(.35,.7),1.-z); l=1.-z if 1.-z-l<.2 else l; m.box((s*.235,-.15+r.uniform(-.01,.015),z+l/2),(.082,.17,l/2-.005),'stone',ch=.020,j=.010,seed=int(z*40)+s+5); z+=l
    V=[(-.17+.34*i/4,-.30+.02*math.sin(i*3+j)-.02*math.sin(i/4*pi),-1.+.25*j) for j in range(9) for i in range(5)]; V=[(x,-.31 if j_ in(0,8) else y,z) for (x,y,z),j_ in zip(V,[j for j in range(9) for i in range(5)])]; m.add(V,[g for j in range(8) for i in range(4) for p in(j*5+i,) for g in((p,p+5,p+6),(p,p+6,p+1))],'peat'); [m.tube([(x,-.28,z),(x+.01,-.24,z+.08),(x,-.28,z+.2)],[.004,.009,.002],4,'weed',flat=.3) for x,z in zip(r.uniform(-.12,.12,16),r.uniform(-.95,.75,16))]; return m,dict(aod=.4,rays=30)
@DV('v_gutter_lid_2',(.75,.12,2.),'溝蓋 2m。石の蓋四枚、一枚は割れてずれる',mat='stone')
def _(m): r=rng(141); [m.box((r.uniform(-.015,.015),.045,-.75+.5*i),(.34,.045,.235),'stone',ch=.018,j=.010,ry=r.uniform(-.03,.03),seed=i) for i in(0,1,3)]; [m.box((-.17+.36*k,.04-.02*k,.25+.03*k),(.165,.042,.23),'stone',ch=.016,j=.02,ry=.06*(-1)**k,rz=-.10*k,seed=k+9) for k in(0,1)]; return m,dict(aod=.3,rays=30)
@DV('v_low_2',(2,1.05,.5),'低い塀 2m・高さ1m。平石の空積みに立て石の笠',[B(0,0,1.,.22,1.)])
def _(m):
    for s in(0,1):
        with m.push(Ry(pi*s)): vface(m,2.,lambda x: .86,(),None,150+s,-.6,amp=.08,zf=.19,dens=560,bulge=.02)
    vcap(m,2.,lambda x: .86,-.6,t=.38); r=rng(150); x=-1.
    while x<.97: w=min(r.uniform(.09,.19),1.-x); h=r.uniform(.17,.27); m.push(Tr(x+w/2,.84,0),Rz(r.uniform(-.10,.10)),Ry(r.uniform(-.1,.1))); m.scan('greyrock' if r.random()<.5 else 'mossrock',(w*1.25,h,.42),sel=int(r.integers(13)),near=1); m.S.pop(); x+=w
    return m,VK
@DV('v_low_end',(1.4,1.0,.8),'低い塀の終わり。石がこぼれる',[B(-.3,0,.4,.22,.8)])
def _(m):
    f=lambda x: .86 if x<-.1 else max(.1,.86-1.0*(x+.1)+.06*math.sin(x*20))
    for s in(0,1):
        with m.push(Ry(pi*s)): vface(m,1.4,(lambda x: f(x)) if s==0 else (lambda x: f(-x)),(),None,155+s,-.6,amp=.08,zf=.19,dens=560,bulge=.02)
    vcap(m,1.4,f,-.6,t=.38); vtop(m,1.4,f,3,t=.38,rough=12); r=rng(155); [ (m.push(Tr(.4+r.uniform(-.2,.5),-.05,r.uniform(-.4,.4)),Ry(i*2.)),m.scan('greyrock' if i%2 else 'mossrock',(s*1.4,s*.8,s),sel=i,near=1),m.S.pop()) for i,s in enumerate(r.uniform(.10,.26,11))]; return m,VK
@DV('v_gate',(1.6,1.6,.5),'低い塀の木戸。石の門柱二本、内へ半分開いた板戸',[C(-.68,0,.2,1.3),C(.68,0,.2,1.3)],'stone')
def _(m):
    [[m.box((s*.68,-.35+.33*k,0),(.17+.012*(k%2),.162,.19),'stone',ch=.02,j=.012,seed=k+s*7+9) for k in range(5)] for s in(-1,1)]; [m.box((s*.68,1.19,0),(.21,.065,.23),'stone',ch=.025,j=.012) for s in(-1,1)]; m.push(Tr(-.49,.06,-.02),Ry(.85)); [m.box((.09+.165*i,.52,0),(.078,.50+.03*math.sin(i*2),.012),'greywood',ch=.004,j=.004) for i in range(6)]; [m.box((.50,y,-.022),(.47,.045,.012),'greywood',ch=.004) for y in(.22,.82)]; m.box((.5,.52,-.034),(.52,.035,.009),'greywood',rz=.58); [m.box((.10,y,.016),(.13,.016,.004),'iron') for y in(.22,.82)]; m.S.pop(); return m,VK
# 屋根。棟は z 方向、原点は壁の上端（y=0）の中央。長さ2m。W は壁の芯の間隔。勾配45度
RY=lambda W: W/2+.27
def rafters(m,W,z0,z1,mat='bark',miss=(),collar=True,ov=.42,seed=0,plate=True,sd=8):
    a=RY(W); r=rng(seed+3); n=int(round((z1-z0)/.5))
    if plate: [m.beam((s*(W/2-.02),.055,z0),(s*(W/2-.02),.055,z1),.16,.11,'greywood',ch=.008) for s in(-1,1)]
    m.tube([(0,a-.10,z0),(0,a-.10,z1)],.055,8,mat,rough=.04)
    for i in range(n):
        z=z0+(i+.5)*(z1-z0)/n
        if i in miss: continue
        [m.tube([(s*.02,a-.03,z+.03*s),(s*a*.5,a*.5-.035,z+.03*s),(s*(a+ov),-ov+.02,z+.03*s)],[.050,.055,.050],sd,mat,rough=.05,seed=i*2+s+seed) for s in(-1,1)]
        if collar and i%2==0: m.tube([(-a*.48,a*.45,z+.07),(a*.48,a*.46,z+.07)],.045,min(sd,7),mat,rough=.05,seed=i)
def thatch(m,W,seed,holes=(),end=0,z0=-1.,z1=1.,ov=.46,th=.30,keep=None,rope=True):
    """茅葺き。厚みがあり、軒は切り揃え、棟は草の束を縄と串で押さえる。end=1 で +z が妻の端"""
    a=RY(W); r=rng(seed); nz=11; nu=13; ub=vn2(seed,14.); H_=a+ov
    keep=keep or (lambda s,u,z: True); ex=.22 if end else 0; Z=np.linspace(z0,z1+ex,nz+ (2 if end else 0)); nz=len(Z); ez=lambda z: np.clip((z-z0)/.3,0,1)*(np.clip((z1-z)/.3,0,1) if not end else 1)
    for s in(-1,1):
        nx=A([s*.7071,.7071,0]); top=lambda u,z: A([s*(H_*u),a+.06-H_*u,z])+nx*(th*(1-.10*u)+.035*ub(u*3+s*5,z)*ez(z)-.09*max(0,u-.94)/.06*1.2)+A([0,.06*(1-u)**6,0]); bot=lambda u,z: A([s*(H_*u),a+.02-H_*u,z]); U_=np.linspace(0,1,nu+1); G=lambda f: A([[f(u,z) for z in Z] for u in U_]).reshape(-1,3); T_,B_=G(top),G(bot); k=np.zeros((nu+2,nz+1),bool)
        for i in range(nu):
            for j in range(nz-1): k[i+1,j+1]=keep(s,(U_[i]+U_[i+1])/2,(Z[j]+Z[j+1])/2)
        F=[];o=len(T_)
        for i in range(nu):
            for j in range(nz-1):
                if not k[i+1,j+1]: continue
                p,q,t,w=i*nz+j,(i+1)*nz+j,(i+1)*nz+j+1,i*nz+j+1; F+=[(p,q,t),(p,t,w),(o+p,o+t,o+q),(o+p,o+w,o+t)]
                if not k[i,j+1] and i>0: F+=[(p,w,o+w),(p,o+w,o+p)]
                if not k[i+2,j+1]: F+=[(q,o+t,t),(q,o+q,o+t)]
                if (j==0 and False) or (j>0 and not k[i+1,j]): F+=[(p,o+q,q),(p,o+p,o+q)]
                if (j==nz-2 and end) or (j<nz-2 and not k[i+1,j+2]): F+=[(w,t,o+t),(w,o+t,o+w)]
        F=A(F); F=F[:,::-1] if s>0 else F; c=np.cross(T_[nz]-T_[0],T_[1]-T_[0]); m.add(np.vstack([T_,B_]),F,'thatch')
        for i in range(int(46*(z1-z0)/2)):   # 軒先と端のほつれ
            z=r.uniform(z0+.02,z1-.02)
            if not keep(s,.97,z): continue
            p=A(top(1.,z)); q=p-nx*r.uniform(.03,.26); m.tube([q-A([s*.05,-.05,0]),q+A([s*r.uniform(.04,.10),-r.uniform(.04,.13),r.uniform(-.03,.03)])],[.010,.002],3,'thatch',cap=False)
        for u in(.30,.58,.86):
            q=[A(top(u,z))+nx*.012 for z in np.linspace(z0,z1+ex*.6,6) if keep(s,u,z)]
            if len(q)>1: m.tube(q,.013,5,'thatch' if u!=.58 else 'bark')
        if rope:
            for z in(z0+.5,z1-.5):
                if not keep(s,.5,z) or not keep(s,.95,z): continue
                m.tube([A(top(u,z))+nx*.018 for u in(0,.25,.5,.75,.97)]+[A(top(1.,z))+A([s*.03,-.28,0])],.013,5,'thatch'); e=A(top(1.,z))+A([s*.03,-.36,0]); m.rubble(tuple(e),.095,12,'rock',seed=int(z*9)+seed+s)
    if keep(1,.02,0) and keep(-1,.02,0):
        q=th*.7071; m.ext(A([(-q-.01,a+.06+q+.03),(0,a-.02),(q+.01,a+.06+q+.03)]),(),z0,z1+ex-.004,'thatch'); y=a+th*1.32; m.tube([(0,y+.015*math.sin(z*5)*ez(z),z) for z in np.linspace(z0,z1+ex*.8,9)],.13,9,'thatch',rough=.05,flat=.75,up=(0,1,0)); [m.tube([(-.36,y-.30,z),(-.12,y+.045,z+.05),(.12,y+.045,z+.05),(.36,y-.30,z)],.012,5,'bark') for z in np.arange(z0+.2,z1+ex*.5,.4)]
rcol=lambda W: []
def DRf(n,W,desc,f,col=()): DV(n,(W+1.5,W/2+.8,2.),desc+'。棟は z 方向。壁の上（一階なら y=2.5）に置く。中から見上げても垂木が見える',col,'thatch')(f)
for W_ in(3,4,5):
    def _(m,W=W_): rafters(m,W,-1,1,seed=W); thatch(m,W,200+W); return m,dict(aod=1.,rays=26,ang=62)
    DRf(f'v_kaya_{W_}',W_,f'草葺きの屋根 幅{W_}m・長さ2m（中ほど）',_)
    def _(m,W=W_): rafters(m,W,-1,1,seed=W+5); thatch(m,W,210+W,end=1); return m,dict(aod=1.,rays=26,ang=62)
    DRf(f'v_kaya_{W_}_end',W_,f'草葺きの屋根 幅{W_}m・長さ2m（端）。+z が妻',_)
def _(m): rafters(m,4,-1,1,seed=9,miss=()); q=vn2(221,18.); thatch(m,4,221,keep=lambda s,u,z: not(s>0 and L((u-.42)/.30,(z-.05)/.52)<1+.35*float(q(u*3,z)))); return m,dict(aod=1.,rays=26,ang=62)
DRf('v_kaya_4_hole',4,'穴の開いた草葺き 幅4m・長さ2m。+x の面に穴、垂木が覗く',_)
def _(m): rafters(m,4,-1,1,seed=12,miss=(1,2),collar=False); q=vn2(222,18.); thatch(m,4,222,keep=lambda s,u,z: s<0 and u>.18+.12*float(q(u*3,z)) and z<.5+.4*float(q(u,z+3)) or (s>0 and z<-.62+.2*float(q(u*2,z))),rope=False); m.tube([(1.9,.0,.3),(1.2,-1.1,.5),(.6,-2.2,.7)],.05,8,'bark',rough=.06); return m,dict(aod=1.,rays=26,ang=62)
DRf('v_kaya_4_fall',4,'落ちかけた草葺き 幅4m・長さ2m。+x の面が抜け、垂木が一本中へ垂れる',_)
def plankroof(m,W,seed,end=0,keep=None,ov=.40,stones=5):
    a=RY(W); r=rng(seed); H_=(a+ov)*1.4142; n=int(H_/.21); ex=.18 if end else 0; keep=keep or (lambda s,u,z: True)
    for s in(-1,1):
        m.push(Tr(0,a+.055,0),Rz(-s*pi/4)); X=lambda q: s*q
        for z in(-.72,0,.72): m.beam((X(.05),-.02,z),(X(H_),-.02,z),.06,.045,'greywood')
        for i in range(n):   # 棟から軒へ、板を一段ずつ重ねる
            q=H_*(i+.5)/n; z=-1.
            while z<1+ex-.01:
                w=min(r.uniform(.6,1.3),1+ex-z); w=1+ex-z if 1+ex-z-w<.25 else w
                if keep(s,q/H_,z+w/2): m.push(Tr(X(q),.025+r.uniform(0,.008),z+w/2),Rz(-s*-.055)); m.box((0,0,0),(H_/n/2+.030,.011,w/2-.004),('greywood','greywood','greywood','tarwood')[int(r.integers(4))],ch=.004,j=.006,ry=r.uniform(-.008,.008)); m.S.pop()
                z+=w
        for q in(H_*.30,H_*.80): m.tube([(X(q),.075,-1.),(X(q),.08,0),(X(q),.075,1+ex*.6)],.028,7,'bark',rough=.07) if keep(s,q/H_,0) else None
        m.S.pop()
        for k in range(stones): u=(.30,.80)[k%2]; z=-.85+1.7*(k+.5)/stones; m.push(Tr(s*(a+ov)*(u-.035),a+.19-(a+ov)*(u-.035),z),Ry(k*1.7)); m.scan('mossrock' if k%2 else 'greyrock',(.30,.17,.24),sel=k+seed,near=1) if keep(s,u,z) else None; m.S.pop()
    if keep(1,.02,0): [m.box((s*.085,a+.05,ex/2),(.12,.011,1+ex/2),'tarwood',ch=.004,rz=-s*.785) for s in(-1,1)]
for W_ in(3,4):
    for e_ in(0,1):
        def _(m,W=W_,e=e_): rafters(m,W,-1,1,seed=W+20+e); plankroof(m,W,230+W*2+e,e); return m,dict(aod=1.,rays=26)
        DRf(f'v_ita_{W_}'+('_end' if e_ else ''),W_,f'板葺きの屋根 幅{W_}m・長さ2m'+('（端）。+z が妻' if e_ else '（中ほど）')+'。竿と石で押さえる',_)
def _(m): rafters(m,3,-1,1,seed=33,miss=(2,)); q=vn2(240,16.); plankroof(m,3,240,0,lambda s,u,z: not(s>0 and L((u-.5)/.36,(z-.1)/.55)<1+.4*float(q(u*3,z)))); return m,dict(aod=1.,rays=26)
DRf('v_ita_3_hole',3,'破れた板葺き 幅3m・長さ2m。+x の面に穴',_)
def slabroof(m,W,seed,end=0,keep=None,ov=.34):
    """石板葺き。軒ほど大きい板"""
    a=RY(W); r=rng(seed); H_=(a+ov)*1.4142; ex=.12 if end else 0; keep=keep or (lambda s,u,z: True)
    for s in(-1,1):
        m.push(Tr(0,a+.05,0),Rz(-s*pi/4)); q=.0
        k=0
        while k*.24<H_: q0=k*.24; m.box((s*(q0+.12),-.005,ex/2),(.105,.011,1+ex/2),'greywood',j=.004) if keep(s,min(1,(q0+.12)/H_),0) or True else None; k+=1
        q=H_+.06; row=0
        while q>.05:
            e=.30+.16*(q/H_); z=-1.-(.25 if row%2 else 0)
            while z<1+ex-.01:
                w=(.34+.26*(q/H_))*r.uniform(.8,1.2); z1=min(z+w,1+ex); z0=max(z,-1.); z+=w
                if 1+ex-z<.16: z1=1+ex; z=9
                if z1-z0<.05 or not keep(s,q/H_-.05,(z0+z1)/2): continue
                L2=e+.16; t=.022; m.push(Tr(s*(q-L2/2),.032+r.uniform(0,.008),(z0+z1)/2),Rz(s*.085),Ry(r.uniform(-.015,.015))); m.box((0,0,0),(L2/2,t/2,(z1-z0)/2-.004),'slate_one',ch=.006,j=.010); m.S.pop()
            q-=e; row+=1
        m.S.pop()
    if keep(1,.03,0) and keep(-1,.03,0):
        z=-1.
        while z<1+ex-.01: w=min(r.uniform(.38,.55),1+ex-z); w=1+ex-z if 1+ex-z-w<.2 else w; m.ext(A([(-.22,a-.13),(0,a+.09),(.22,a-.13),(.25,a-.08),(0,a+.16),(-.25,a-.08)]),(),z+.004,z+w-.004,'stone'); z+=w
for W_ in(4,5):
    for e_ in(0,1):
        def _(m,W=W_,e=e_): rafters(m,W,-1,1,mat='greywood',seed=W+40+e,ov=.30); slabroof(m,W,250+W*2+e,e); return m,dict(aod=1.,rays=26)
        DRf(f'v_ishiban_{W_}'+('_end' if e_ else ''),W_,f'石板葺きの屋根 幅{W_}m・長さ2m'+('（端）。+z が妻' if e_ else '（中ほど）'),_)
def _(m): rafters(m,4,-1,1,mat='greywood',seed=49,ov=.30,miss=(1,)); q=vn2(260,16.); slabroof(m,4,260,0,lambda s,u,z: not(s>0 and L((u-.40)/.30,(z+.1)/.60)<1+.4*float(q(u*3,z)))); return m,dict(aod=1.,rays=26)
DRf('v_ishiban_4_hole',4,'破れた石板葺き 幅4m・長さ2m。+x の面に穴',_)
def lean(m,L_,seed,kind):
    """片流れ。壁に付く側が -z・高さ1.2m、+z へ下る。張り出し1.6m"""
    r=rng(seed); a=math.atan2(1.05,1.7); m.push(Tr(0,1.12,0),Rx(a)); D_=1.98
    [m.tube([(x,-.05,0),(x,-.05,D_)],.045,8,'bark',rough=.05,seed=i) for i,x in enumerate(np.linspace(-L_/2+.12,L_/2-.12,int(L_/.5)+1))]
    if kind=='ita':
        n=9
        for i in range(n):
            x=-L_/2-.10
            while x<L_/2+.09: w=min(r.uniform(.6,1.2),L_/2+.10-x); m.push(Tr(x+w/2,.022+r.uniform(0,.008),D_*(i+.5)/n),Rx(.05)); m.box((0,0,0),(w/2-.004,.011,D_/n/2+.03),('greywood','tarwood','greywood')[int(r.integers(3))],ch=.004,j=.006); m.S.pop(); x+=w
        [m.push(Tr(x,.045,z),Ry(x*3)) and (m.scan('greyrock',(.30,.17,.24),sel=int(abs(x)*9+z*5),near=1),m.S.pop()) for x,z in((-L_*.35,.6),(.1,1.5),(L_*.33,.8),(-L_*.1,.3))]
    else: m.sheet(lambda u,v: A([(u-.5)*(L_+.2),.09+.02*math.sin(u*17+v*5),v*D_]),12,8,'thatch',.20); [m.tube([(-L_/2-.05,.205,z),(L_/2+.05,.205,z)],.014,5,'bark') for z in(.4,1.1,1.75)]
    m.S.pop(); m.beam((-L_/2,-.02,1.62),(L_/2,-.02,1.62),.10,.12,'greywood',ch=.008); [m.beam((x,-2.05,1.62),(x,-.06,1.62),.10,.10,'greywood',ch=.008) for x in(-L_/2+.08,L_/2-.08)]
for L_ in(2.,3.):
    def _(m,L_=L_): lean(m,L_,270+int(L_),'ita'); return m,dict(aod=.8,rays=26)
    DV(f'v_geya_{int(L_)}',(L_+.2,1.3,2.),f'下屋（片流れの板屋根）長さ{int(L_)}m。壁の外面に -z を付け、y=2.05 に置く。柱二本つき',[C(s*(L_/2-.08),1.62,.08,0,-2.1) for s in(-1,1)],'timber_grey')(_)
@DV('v_ridge_smoke',(1.,.9,1.),'草屋根の煙出し。棟に載せる。煤で黒い',mat='timber_tar')
def _(m): [m.beam((sx*.30,-.35,sz*.28),(sx*.30,.36,sz*.28),.06,.06,'tarwood') for sx in(-1,1) for sz in(-1,1)]; [m.box((sx*.30,.02+.12*k,0),(.010,.035,.28),'tarwood',rz=sx*.5) for sx in(-1,1) for k in range(3)]; [m.box((s*.25,.50,0),(.34,.014,.46),'greywood',ch=.004,rz=-s*.6) for s in(-1,1)]; m.tube([(0,.68,-.46),(0,.68,.46)],.035,7,'bark'); return m,dict(aod=.5)
# 二階の床・炉・煙突・外階段・舟小屋・井戸
def floor2(m,W,seed,hole=None,brk_=False):
    r=rng(seed); [m.beam((-W/2+.10,-.16,z),(W/2-.10,-.16,z),.14,.18,'greywood',ch=.010,j=.008) for z in(-.75,0,.75)]; n=int((W-.54)/.20)
    for i in range(n):
        x=-(W-.54)/2+(i+.5)*(W-.54)/n; z=-1.
        while z<.99:
            l=min(r.uniform(.8,1.6),1.-z); l=1.-z if 1.-z-l<.3 else l
            if not((hole and hole(x,z+l/2))): m.box((x,-.045,z+l/2),((W-.54)/n/2-.003,.020,l/2-.003),'plank' if r.random()<.7 else 'greywood',ch=.004,j=.004,seed=i*7+int(z*9))
            z+=l
for W_ in(3,4,5):
    def _(m,W=W_): floor2(m,W,280+W); return m,dict(aod=.7,rays=26)
    DV(f'v_floor_{W_}',(W_-.54,.3,2.),f'二階の床 幅{W_}m・長さ2m。y=2.5 に置く（上面が y=0）。下から梁が見える',(),'timber',plat=[P(0,0,(W_-.54)/2,1.,0)])(_)
@DV('v_floor_4_hatch',(3.46,.3,2.),'二階の床 幅4m・長さ2m。梯子の穴（0.8m角）つき。+x 側',(),'timber',plat=[P(-.45,0,1.25,1.,0)])
def _(m): floor2(m,4,290,lambda x,z: x>.75 and abs(z)<.6); [m.beam((.80,-.04,z),(1.70,-.04,z),.05,.06,'greywood') for z in(-.42,.42)]; return m,dict(aod=.7,rays=26)
@DV('v_floor_4_broken',(3.46,2.6,2.),'抜けた二階の床 幅4m・長さ2m。折れた梁が下へ垂れる',(),'timber',plat=[P(-1.1,0,.6,1.,0)])
def _(m): floor2(m,4,291,lambda x,z: x>-.45+.35*math.sin(z*5)); r=rng(291); m.beam((-.2,-.3,.4),(1.0,-2.35,.6),.14,.17,'greywood',ch=.01); [m.box((r.uniform(-.2,1.3),-2.42+.03*i,r.uniform(-.8,.8)),(.10,.018,r.uniform(.4,.8)),'plank',ry=r.uniform(0,3),rz=r.uniform(-.06,.06),j=.006) for i in range(7)]; return m,dict(aod=.7,rays=26,ground=-2.5)
@DV('v_hearth',(1.8,2.5,1.0),'炉。石の袖と木の楣、上に漆喰の煙受け。壁の内側に背（-z）を付ける。煤で黒い',[B(0,0,.85,.42,2.4)],'stone',light=[0,.25,.05])
def _(m):
    r=rng(300); [block(m,(s*.68,.16+.31*k,.0),(.17+.022*(k%2),.153,.40),k+s*5+309) for s in(-1,1) for k in range(4)]; m.box((0,1.30,.30),(.92,.10,.13),'tarwood',ch=.012,j=.008); block(m,(0,.03,.10),(.80,.045,.55),317); m.box((0,.62,-.36),(.52,.62,.05),'blackstone',j=.01); m.push(Tr(0,.07,.02)); mound(m,.36,.24,.07,'ash',3,16,3); m.S.pop()
    P_=[(.86,1.40,.43),(.62,1.95,.20),(.42,2.55,.0)]; 
    for (a,y0,z0),(b,y1,z1) in zip(P_[:-1],P_[1:]):
        V=[(-a,y0,z0),(a,y0,z0),(b,y1,z1),(-b,y1,z1)]; raw(m,'v_plaster',V,[(0,1,2),(0,2,3)],[(v[0]/2+1,v[1]/2+1) for v in V]); [raw(m,'v_plaster',[(s*a,y0,-.42),(s*a,y0,z0),(s*b,y1,z1),(s*b,y1,-.42)],[(0,2,1),(0,3,2)] if s>0 else [(0,1,2),(0,2,3)],[(z0/2+1,y0/2),(z0/2+.6,y0/2),(z1/2+.6,y1/2),(z1/2+1,y1/2)]) for s in(-1,1)]
    m.box((0,1.37,.33),(.90,.022,.17),'greywood',ch=.005); [m.tube([(math.cos(i)*.22,.10,.05+math.sin(i)*.12),(-math.cos(i)*.15,.16,-math.sin(i)*.08)],.03,7,'tarwood',rough=.12,seed=i) for i in range(4)]; m.tube([(-.50,1.18,.05),(-.10,1.18,.08),(0,1.15,.08)],.012,6,'iron'); chain(m,[(0,1.15,.08),(0,.72,.08)],.018,.005,n=5,sg=7); m.push(Tr(0,.42,.08)); pot(m,[(0,.0),(.07,.0),(.125,.05),(.14,.12),(.125,.18),(.135,.20)],9,'iron',.007); handle(m,(0,.19,0),.132,.12,.006,'iron'); m.S.pop(); return m,dict(aod=.7,rays=32,tone=lambda P_,N,I,iv,n: 1-.72*np.exp(-(P_[:,0]/.62)**2-((P_[:,1]-.75)/.75)**2)*(P_[:,2]<.36))
@DV('v_chimney',(1.0,2.6,.8),'煙突。妻壁の頂や屋根から立つ。角は切石、口は煤で黒く、石の笠が欠ける。根もとに雨押さえの平石',[B(0,0,.4,.32,2.4)])
def _(m):
    for i in range(4):
        w,t=(.80,.60) if i%2==0 else (.60,.80)
        with m.push(Ry(i*pi/2)): vface(m,w-.02,lambda x: 1.95,(),(lambda x,y,i=i: (.62-y)*1.1+.9*vn2(310+i,14.)(x,y)),310+i,-1.2,zf=t/2-.012,amp=.05,dens=150,ends=False,bulge=0,pg=.3)
    for sx in(-1,1):
        for sz in(-1,1):
            y=-1.2; k=0; r=rng(330+sx*3+sz)
            while y<1.93: h=r.uniform(.26,.44); h=1.95-y if y+h>1.87 else h; a,b=(.15,.095) if (k+sx*sz)%2 else (.095,.15); block(m,(sx*(.405-a),y+h/2,sz*(.305-b)),(a,h/2-.002,b),335+k+sx*7+sz*3,rd=.018,amp=.007,skip=((0,-sx),(2,-sz),(1,1),(1,-1))); y+=h; k+=1
    block(m,(0,2.0,0),(.47,.055,.37),311); [block(m,(s*.33,2.16,0),(.075,.105,.27),312+s,rd=.018) for s in(-1,1)]; block(m,(.03,2.305,0),(.46,.042,.33),315,rz=.03); m.box((0,2.062,0),(.26,.006,.24),'tarwood')
    for s in(-1,1): block(m,(s*.50,.30,0),(.17,.020,.40),317+s,rz=-s*.72,rd=.012,amp=.006); block(m,(0,.62-.0,s*.36),(.42,.018,.09),319+s,rx=s*.45,rd=.012,amp=.006)
    return m,dict(aod=.9,rays=30,tone=lambda P_,N,I,iv,n: 1-.62*np.clip((P_[:,1]-1.35-.25*vn2(5,20.)(P_[:,0]*2,P_[:,2]*2))/.75,0,1))
@DV('v_stair_out',(1.3,2.5,4.6),'外階段。壁に沿って2.5m登る。下に物入れの穴。壁は +x 側。-z が高い',[B(0,-1.75,.62,.55,2.45)]+ramp(0,.55,.62,1.75,2.5,.0,7),plat=[P(0,.55,.55,1.75,2.5,.0),P(0,-1.75,.6,.55,2.5)],mat='stone')
def _(m):
    steps(m,1.1,12,2.5/12,.29,320,z0=2.30); prof=lambda x: min(2.42,max(.05,2.42-(x+1.18)*.70 if x>-1.18 else 2.42)); L_=4.6
    with m.push(Tr(-.60,0,0),Ry(-pi/2)): vface(m,L_,prof,[(-2.05,-1.35,-.05,.95)],lambda x,y: .25+.9*vn2(320,14.)(x,y),320,-1.,zf=.02,amp=.07,ends=False); m.push(Tr(0,0,-.26)); jambs(m,(-2.05,-1.35,-.05,.95),321,t=.5,lintel='stone'); m.S.pop(); m.box((-1.7,.45,-.5),(.4,.55,.02),'tarwood')
    with m.push(Tr(0,0,-2.30),Ry(pi)): vface(m,1.2,lambda x: 2.42,(),lambda x,y: .3+.8*vn2(323,14.)(x,y),323,-1.,zf=.02,amp=.06,ends=False)
    [m.box((-.28+.56*(k%2),2.46,-2.05+.5*(k//2)),(.29,.05,.255),'stone',ch=.016,j=.008,seed=k) for k in range(4)]; return m,dict(aod=.8,rays=28)
@DV('v_door_leaf',(.96,1.95,.12),'板戸。蝶番の側（-x）が原点。戸口 v_door_2・3 に合う',(),'timber_grey')
def _(m): [m.box((.10+.19*i,.98,0),(.0925,.965,.018),'greywood',ch=.005,j=.005,seed=i) for i in range(5)]; [m.box((.48,y,-.032),(.45,.06,.014),'greywood',ch=.005) for y in(.32,1.0,1.66)]; [(m.box((.26,y,.024),(.25,.020,.005),'iron',ch=.002),nails(m,[(x,y,.030) for x in(.08,.27,.46)],.008)) for y in(.32,1.66)]; m.tube([(.84,1.02,.02),(.84,1.02,.06),(.84,1.12,.065),(.84,1.14,.02)],.010,6,'iron'); return m,dict(aod=.3)
@DV('v_shutters',(1.4,.85,.1),'開いた鎧戸の対。窓 v_win_2 の外面に付ける。y=0.92、z=0.30',(),'timber_grey')
def _(m): [ (m.push(Tr(s*.36,0,.02),Ry(-s*.18),Tr(s*.17,.40,0)),[m.box((-.115+.115*i,0,0),(.055,.40,.011),'greywood',ch=.003,j=.004) for i in range(3)],[m.box((0,y,.016),(.16,.030,.009),'greywood',ch=.003) for y in(-.26,.26)],m.S.pop()) for s in(-1,1)]; return m,dict(aod=.2)
@DV('v_doorstep',(1.5,.42,1.0),'戸口の石段。二段、真ん中が窪む。地面が戸口より0.4m低い所に',(),'stone',plat=[P(0,.0,.6,.45,.0,-.38)])
def _(m): steps(m,1.3,2,.20,.36,330,z0=.38,y0=-.40); return m,dict(aod=.4)
@DV('v_slip_3',(3.,.4,3.),'舟を揚げる斜路 幅3m・長さ3m。滑り石に溝、横木が三本。+z が海で0.6m低い。続けて置ける',(),'v_flag',plat=[P(0,0,1.5,1.5,.6,.0)])
def _(m):
    m.push(Tr(0,.30,0),Rx(math.atan(.2))); m.push(Sc(1,1,1.0198)); flagfloor(m,3.,3.,340,wheel=.42); m.S.pop(); r=rng(340); [m.tube([(-1.35,.015,z),(0,.03,z+.02),(1.35,.015,z)],[.075,.08,.07],9,'tarwood',rough=.05,seed=i) for i,z in enumerate((-1.,0,1.))]; [m.tube([(x,.0,z),(x+.02,.03,z+.12),(x,.01,z+.3)],[.004,.014,.002],4,'weed',flat=.35) for x,z in zip(r.uniform(-1.4,1.4,40),1.45-np.abs(r.normal(0,.7,40)))]; m.S.pop(); return m,dict(aod=.4,rays=28)
@DV('v_boathouse_front',(4.54,2.5,.6),'舟小屋の口 幅4m。太い柱と楣、開きは幅3.2m・高さ2.1m',[B(s*1.95,0,.32,.27,2.5) for s in(-1,1)]+[B(0,0,1.6,.2,2.5,2.1)],'timber_tar')
def _(m): [(m.push(Tr(s*2.0,0,0)),quoin(m,VH,-1.,353+s*3,arms=((-s,0),(0,-1))),m.S.pop()) for s in(-1,1)]; [m.beam((s*1.60,-.5,0),(s*1.60,2.12,0),.20,.22,'tarwood',ch=.016,j=.008) for s in(-1,1)]; m.beam((-2.2,2.26,0),(2.2,2.26,0),.30,.26,'tarwood',ch=.018,j=.010); [m.beam((s*1.55,1.55,0),(s*1.05,2.12,0),.12,.12,'tarwood',ch=.01) for s in(-1,1)]; [m.box((-2.0+.25*i,2.44,0),(.12,.06,.10),'greywood',j=.006) for i in range(17)]; return m,VK
@DV('v_rack_4',(4.2,2.5,1.6),'干し場の架台 4m。柱六本に三段の竿。上に半分だけ板。網と魚を掛ける',[C(x,z,.08,2.4) for x in(-1.9,0,1.9) for z in(-.6,.6)],'timber_grey')
def _(m):
    r=rng(360); [m.tube([(x+r.uniform(-.03,.03),-.4,z),(x,1.2,z),(x+r.uniform(-.03,.03),2.45,z*.95)],[.075,.068,.055],9,'greywood',rough=.08,seed=int(x*3+z*5)+9) for x in(-1.9,0,1.9) for z in(-.6,.6)]; [m.tube([(-2.1,y,z),(0,y-.03,z),(2.1,y,z)],.036,8,'greywood',rough=.06,seed=int(y*9)) for y in(1.05,1.75,2.35) for z in(-.62,.62)]; [m.tube([(x,2.40,-.8),(x,2.40,.8)],.030,7,'greywood',rough=.06) for x in np.linspace(-1.9,1.9,9)]; [m.beam((x,.25,-.6),(x,1.6,.6),.05,.05,'greywood') for x in(-1.9,1.9)]; [m.box((-1.9+.21*i,2.45,0),(.10,.012,.75+r.uniform(-.05,.05)),'greywood',ch=.004,j=.005,ry=r.uniform(-.02,.02)) for i in range(9)]; [lashing(m,(x,y,z),1,.075,.10,3,.010) for x in(-1.9,0,1.9) for y in(1.05,1.75) for z in(-.61,.61)]; return m,dict(aod=.6,rays=26)
@DV('v_wellhouse',(2.6,3.3,2.6),'井戸の屋形。石の井筒に四本柱、石板の小屋根、巻き軸と桶',[C(0,0,.85,.75)]+[C(sx*1.05,sz*1.05,.10,2.3) for sx in(-1,1) for sz in(-1,1)],'stone')
def _(m):
    r=rng(370); n=14
    for k in range(3):
        for i in range(n): a0,a1=2*pi*(i+.5*(k%2))/n+.012,2*pi*(i+1+.5*(k%2))/n-.012; y0,y1=-.25+.32*k,.065+.32*k; q=[(math.cos(a)*R_,math.sin(a)*R_) for a in(a0,a1) for R_ in(.56,.84+r.uniform(-.015,.015))]; m.hull([(x+r.uniform(-.006,.006),y,z+r.uniform(-.006,.006)) for y in(y0+.004,y1-.004) for x,z in q],'stone')
    [m.box((math.cos(a)*.72,.76,math.sin(a)*.72),(.19,.05,.19),'stone',ch=.02,j=.012,ry=-a) for a in np.arange(12)/12*2*pi]; m.lathe([(.57,.70),(.57,-.6)],16,'tarwood'); m.lathe([(.57,-.35),(0,-.35)],16,'clay_dark'); [m.beam((sx*1.05,-.3,sz*1.05),(sx*1.05,2.2,sz*1.05),.14,.14,'greywood',ch=.012,j=.006) for sx in(-1,1) for sz in(-1,1)]; [m.beam((-1.15,2.24,sz*1.05),(1.15,2.24,sz*1.05),.13,.13,'greywood',ch=.01) for sz in(-1,1)]; [m.beam((sx*1.05,2.12,-1.12),(sx*1.05,2.12,1.12),.11,.13,'greywood',ch=.01) for sx in(-1,1)]; [m.beam((sx*1.05,1.42,-1.05),(sx*1.05,1.42,1.05),.10,.12,'greywood') for sx in(-1,1)]
    m.tube([(-1.12,1.50,0),(1.12,1.50,0)],.085,11,'plank',rough=.02); m.tube([(1.12,1.50,0),(1.30,1.50,0),(1.30,1.78,0),(1.45,1.78,0)],.016,7,'iron'); m.tube([(-.22+.055*a/6.283,1.50+math.cos(a)*.102,math.sin(a)*.102) for a in np.linspace(0,6.283*7,64)]+[(.17,1.3,.10),(.17,.95,.10)],.014,5,'thatch'); m.push(Tr(.17,.66,.10)); bucketw(m,.10,.13,.22); handle(m,(0,.21,0),.125,.09,.006,'iron'); m.S.pop(); m.push(Tr(0,2.24,0),Sc(1.,1.,1.18)); slabroof(m,1.75,371,0,ov=.30); m.S.pop(); m.beam((0,3.15,-1.15),(0,3.15,1.15),.09,.12,'greywood'); return m,dict(aod=.7,rays=28)

# ───── 地面との接ぎ目と、父の家 ─────
def pebble_(m,a,b,c,r,mat='rock',n=12):
    """角のある石一つ（20面ほど）。底が y=0"""
    P_=r.normal(size=(n,3)); P_/=np.linalg.norm(P_,axis=1)[:,None]; P_=np.sign(P_)*np.abs(P_)**.72; m.hull([(x*a,b+y*b,z*c) for x,y,z in P_],mat)
def tuft(m,p,r,mt,n,L0,L1,w=.012):
    """草の一株。葉は細い三角を表裏で"""
    V=[];F=[]
    for k in range(n): q=r.uniform(0,6.28); l=r.uniform(L0,L1); b=r.uniform(.15,.8); o=A(p)+A([r.normal(0,.025),0,r.normal(0,.025)]); d=A([math.cos(q),0,math.sin(q)]); e=A([-d[2],0,d[0]])*w; i=len(V); V+=[o-e,o+e,o+d*l*b+A([0,l*(1-b*.55),0])]; F+=[(i,i+1,i+2),(i,i+2,i+1)]
    m.add(V,F,mt)
def film(m,S_,phi,U0,U1,V0,V1,mat,lift=.02,step=.05,pg=.16,sink=.012,asp=1.):
    """面 S_(u,v)->(点,外向き) の上に、phi>0 の形で薄く盛る。縁は面の中へ沈めて切り口を見せない（苔・煤・塩）。u の実寸は asp 倍"""
    from skimage import measure
    nu,nv=int((U1-U0)*asp/step)+2,int((V1-V0)/step)+2; us=np.linspace(U0,U1,nu); vs=np.linspace(V0,V1,nv); G=A([[phi(u,v) for v in vs] for u in us]); pad=np.full((nu+2,nv+2),-.5); pad[1:-1,1:-1]=np.clip(G,-.5,.5); eu=np.r_[us[0],us,us[-1]]; ev=np.r_[vs[0],vs,vs[-1]]; cs=[]
    for c in measure.find_contours(pad,0.):
        p=np.stack([np.interp(c[:-1,0],np.arange(len(eu)),eu)*asp,np.interp(c[:-1,1],np.arange(len(ev)),ev)],1); q=measure.approximate_polygon(np.vstack([p,p[:1]]),step*.35)[:-1]
        if len(q)>3 and abs(area2(q))>.006: cs.append(q)
    if not cs: return
    pts=[];E=[]
    for c in cs: o=len(pts); pts+=[tuple(p) for p in c]; E+=[(o+j,o+(j+1)%len(c)) for j in range(len(c))]
    n0=len(pts); g=np.stack(np.meshgrid(np.arange(U0*asp+pg/2,U1*asp,pg),np.arange(V0+pg/2,V1,pg)),-1).reshape(-1,2); g=g[inside(g,cs)&(edist(g,cs)>pg*.4)] if len(g) else g; r=delaunay_2d_cdt([Vector(p) for p in pts+[tuple(p) for p in g]],E,[],0,1e-5); q=A([tuple(p) for p in r[0]]); f=A(r[2]).reshape(-1,3); f=f[inside(q[f].mean(1),cs)]; ed=edist(q,cs); V=[]
    for (u,v),e in zip(q,ed): p,n=S_(u/asp,v); V.append(A(p)+A(n)*(-sink if e<1e-3 else lift*(.7+.6*abs(math.sin(u*9+v*13)))))
    V=A(V); t=f[0]; c=np.cross(V[t[1]]-V[t[0]],V[t[2]]-V[t[0]])@A(S_(*(q[t].mean(0)/A([asp,1])))[1]); m.add(V,f if c>0 else f[:,::-1],mat)
def skirt(m,L_,seed,D_=.62,stones=1.,grass=1.,ends=1):
    """壁の根もとの裾。寄った土、落ちた石、剥げた漆喰、草。z=0 が壁の外の面"""
    r=rng(seed); a,b=vn2(seed,14.),vn2(seed+3,34.); nx=max(4,int(L_/.30)); nz=5; V=[]
    for i in range(nx+1):
        x=-L_/2+L_*i/nx; e=min(1,min(x+L_/2,L_/2-x)/.25+.0) if ends else 1; h=.10+.075*float(a(x,0))*e; w=D_*(1+.30*float(a(x,5))*e)
        for j in range(nz+1): t=j/nz; V.append((x,(h+.05)*(1-t)**1.7-.055+.018*float(b(x,t*2))*e*math.sin(t*pi)-.30*t**7,-.06+(w+.06)*t))
    F=[f for i in range(nx) for j in range(nz) for p in(i*(nz+1)+j,) for f in((p,p+1,p+nz+2),(p,p+nz+2,p+nz+1))]; m.add(V,F,'peat')
    for i in range(int(L_*4.5*stones)):
        t=r.random()**1.6; s=r.uniform(.05,.20)*(1-.5*t); m.push(Tr(r.uniform(-L_/2+.08,L_/2-.08),-.05+.07*(1-t)-s*.25,.02+t*D_*.9),Ry(r.uniform(0,6)),Rx(r.uniform(-.25,.25))); pebble_(m,s*.75,s*.5,s*.58,r); m.S.pop()
    for i in range(int(L_*3)): x,t=r.uniform(-L_/2+.1,L_/2-.1),r.uniform(.05,.8); m.push(Tr(x,.045-.09*t,t*D_),Ry(r.uniform(0,6)),Rx(r.uniform(-.3,.3))); q=r.uniform(.02,.055); m.hull([(q,0,-q*.6),(-q*.7,.0,-q),(-q,.004,q*.6),(q*.5,0,q),(q*.8,.016,-q*.5),(-q*.6,.016,-q*.8),(-q*.8,.018,q*.5),(q*.4,.016,q*.8)],'linen'); m.S.pop()
    for i in range(int(L_*7*grass)):
        x=r.uniform(-L_/2+.04,L_/2-.04); t=r.random()**1.8*.8
        if i%3==0: grow(m,(x,.04-.09*t,.03+t*D_),(0,1,0),.16,'foot')
        tuft(m,(x,.04-.09*t,.03+t*D_),r,'weed' if r.random()<.62 else 'thatch',int(r.integers(3,7)),.12,.32)
for L_,nm_ in((2.,'2'),(3.,'3'),(5.,'5')):
    for v_ in((0,1) if L_<5 else (0,)):
        def _(m,L_=L_,v=v_): skirt(m,L_,int(L_*10)+v*7+400,stones=1.+.6*v,grass=1.-.4*v); return m,dict(aod=.35,rays=26,ang=60)
        DV(f'v_skirt_{nm_}'+('_b' if v_ else ''),(L_,.35,.7),f'壁の根もとの裾 {nm_}m。寄った土・落ちた石・剥げた漆喰・草。壁の外の面（芯から0.27m）に z=0 を合わせる',(),'peat')(_)
@DV('v_skirt_corner',(1.2,.3,1.2),'家の角の裾。外の角が原点、+x +z へ広がる',(),'peat')
def _(m):
    r=rng(430); V=[(0,.10,0)]; n=14
    for j in range(1,6):
        t=j/5
        for i in range(n+1): q=-pi/2-.35+(pi+.7)*i/n-pi/4+pi/2; R_=.52*t*(1+.12*math.sin(q*3)); V.append((math.cos(q)*R_,(.14)*(1-t)**1.7-.055-.30*t**7,math.sin(q)*R_))
    F=[(0,1+i+1,1+i) for i in range(n)]+[f for j in range(4) for i in range(n) for p in(1+j*(n+1)+i,) for f in((p,p+1,p+n+2),(p,p+n+2,p+n+1))]; m.add(V,F,'peat')
    for i in range(9): q=r.uniform(-pi/4,3*pi/4); d=r.uniform(.12,.6); s=r.uniform(.06,.20); m.push(Tr(math.cos(q)*d,-.08+.05*(1-d),math.sin(q)*d),Ry(i*2.)); pebble_(m,s*.75,s*.5,s*.55,r); m.S.pop()
    for i in range(16):
        q=r.uniform(-pi/4,3*pi/4); d=r.uniform(.05,.55); tuft(m,(math.cos(q)*d,.05-.11*d,math.sin(q)*d),r,'weed' if i%3 else 'thatch',5,.12,.30)
    return m,dict(aod=.35,rays=26,ang=60)
# ---- 父の家（houses.json の5）。外の寸法 4×6m、軒2.9m・棟4.9m、棟は z 方向。長い壁が角まで通り、妻壁を間に挟む
def straw_roof(m,W,Lz,seed,ov=.40,th=.30,sag=.10,vg=.24,bare=(),sea=-1,moss=1.,hole=None):
    """家一軒ぶんの草屋根。棟は真ん中で沈み、厚みは葺き足すたびに変わる。段の影、ほつれた軒と端、間隔の揃わない押さえ縄と石。z=0 が真ん中、y=0 が壁の上"""
    a=RY(W); H_=a+ov; r=rng(seed); b1,b2,b3=vn2(seed,7.),vn2(seed+3,20.),vn2(seed+8,52.); z0,z1=-Lz/2-vg,Lz/2+vg; nz=int((z1-z0)/.34); nu=9; Z=np.linspace(z0,z1,nz+1); U=np.linspace(0,1,nu+1); dn=lambda z: -sag*(1-(2*z/Lz)**2)+.03*float(b1(z,3.))
    ST=(.19,.37,.56,.76,.97)   # 葺き足の段
    for s in(-1,1):
        nx=A([s*.7071,.7071,0.]); wob=lambda c,z: c+.045*float(b1(z*1.1,c*9+s*3))+.020*float(b2(z*1.3,c*9+s*3))
        def top(u,z):
            t=th*(1.02-.16*u)+.050*float(b1(u*2.2+s*7,z))+.022*float(b2(u*3+s*5,z))+.008*float(b3(u*3,z*1.4)); k=0.
            for c in ST[:-1]: d=(u-wob(c,z))*H_*1.414; k+=.030*(1/(1+math.exp(-d/.014)))-.030*max(0,min(1,d/.42+0))*(d>0)
            t-=k; e=max(0,u-.955)/.045; t-=.085*e*e; g=max(0,1-min(z-z0,z1-z)/.16); t-=.055*g*g
            return A([s*H_*u,a+.05-H_*u+dn(z)*(1-u*.75),z])+nx*t+A([0,.05*(1-u)**6,0])
        bot=lambda u,z: A([s*H_*(u*.985),a+.01-H_*u*.985+dn(z)*(1-u)*.5*(abs(z)<Lz/2),z])
        Us=[]
        for q in U: Us.append(q)
        for c in ST[:-1]: Us+=[c-.012,c+.012]
        Us=A(sorted(Us)); n_=len(Us); T_=A([[top(u,z) for z in Z] for u in Us]).reshape(-1,3); BU=np.linspace(0,1,4 if hole is None else 13); ZB=np.linspace(z0,z1,5 if hole is None else 25); B_=A([[bot(u,z) for z in ZB] for u in BU]).reshape(-1,3); w=nz+1; inh=lambda u,z,g=1.: hole is not None and s==hole[0] and ((u-hole[1])/(hole[3]*g))**2+((z-hole[2])/(hole[4]*g))**2<1+.35*float(b2(u*5,z*2)); F=[f for i in range(n_-1) for j in range(nz) if not inh((Us[i]+Us[i+1])/2,(Z[j]+Z[j+1])/2) for p in(i*w+j,) for f in((p,p+w,p+w+1),(p,p+w+1,p+1))]; F=A(F); F=F[:,::-1] if s>0 else F; m.add(T_,F,'thatch_sea' if s==sea else 'thatch')
        wb=len(ZB); F=A([f for i in range(len(BU)-1) for j in range(wb-1) if not inh((BU[i]+BU[i+1])/2,(ZB[j]+ZB[j+1])/2) for p in(i*wb+j,) for f in((p,p+wb+1,p+wb),(p,p+1,p+wb+1))]); F=F[:,::-1] if s>0 else F; m.add(B_,F,'thatch')
        # 軒の切り口と、妻の切り口：束の先が段になって見える
        Ez=np.linspace(z0,z1,int((z1-z0)/.17)+1); P0=A([top(1.,z) for z in Ez]); P2=A([[bot(1.,z)[0]*1.0,bot(1.,z)[1],z] for z in Ez]); P1=(P0+P2)/2+A([[s*(.030+.022*float(b3(z*2,1.))),-.02,0] for z in Ez]); V=np.vstack([P0,P1,P2]); k=len(Ez); F=A([f for q in(0,1) for j in range(k-1) for p in(q*k+j,) for f in((p,p+k,p+k+1),(p,p+k+1,p+1))]); F=F[:,::-1] if s>0 else F; m.add(V,F,'thatch')
        for zz,sg in((z0,-1),(z1,1)):
            Q0=A([top(u,zz) for u in Us]); Q2=A([bot(u,zz)+A([0,0,-sg*.05]) for u in Us]); Q1=Q0*.5+Q2*.5+A([[0,0,sg*(.018+.018*float(b3(u*9,zz)))] for u in Us]); V=np.vstack([Q0,Q1,Q2]); F=A([f for q in(0,1) for j in range(n_-1) for p in(q*n_+j,) for f in((p,p+n_,p+n_+1),(p,p+n_+1,p+1))]); F=F if s*sg>0 else F[:,::-1]; c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])[2]*sg; F=F if c>0 else F[:,::-1]; m.add(V,F,'thatch')
        if hole is not None and s==hole[0]:   # 破れの縁：厚みの断面と、垂れた藁
            Q=[(hole[1]+hole[3]*1.05*math.cos(a_),hole[2]+hole[4]*1.05*math.sin(a_)) for a_ in np.linspace(0,2*pi,25)]; V=[p for u,z in Q for p in(top(u,z)-nx*.01,bot(u,z))]; F=[f for k in range(24) for p in(k*2,) for f in((p,p+1,p+3),(p,p+3,p+2))]; m.add(V,F+[f[::-1] for f in F],'thatch')
        def wisp(p,d,l,wd,mt='thatch'):   # 藁の束一つ。細い三角二枚
            d=A(d)/np.linalg.norm(d); q=np.cross(d,A([.3,.2,1.]) if abs(d[2])<.8 else A([1.,.2,0])); q/=np.linalg.norm(q); p=A(p); V=A([p-q*wd,p+q*wd,p+d*l*.6+A([0,-.03*l,0])+q*wd*.3,p+d*l+A([0,-.16*l,0])]); m.add(A([V[0],V[1],V[3]]),[(0,1,2),(0,2,1)],mt)
        for i in range(int(Lz*36)):   # 軒のほつれ
            z=r.uniform(z0+.03,z1-.03); f=r.random(); p=top(1.,z)*(1-f)+bot(1.,z)*f; wisp(p+A([-s*.03,.02,0]),(s*r.uniform(.35,1.),-r.uniform(.6,1.4),r.uniform(-.35,.35)),r.uniform(.07,.20),r.uniform(.003,.009),'thatch' if r.random()<.8 else 'burlap')
        if hole is not None and s==hole[0]:
            for i in range(150): a_=r.uniform(0,6.28); f=r.random(); u,z=hole[1]+hole[3]*math.cos(a_)*1.02,hole[2]+hole[4]*math.sin(a_)*1.02; wisp(top(u,z)*(1-f)+bot(u,z)*f,(-s*math.cos(a_)*.6+r.normal(0,.3),-.6+r.normal(0,.4),-math.sin(a_)*.8+r.normal(0,.3)),r.uniform(.10,.34),r.uniform(.004,.010))
        for zz,sg in((z0,-1),(z1,1)):
            for i in range(62): u=r.random(); f=r.random(); wisp(top(u,zz)*(1-f)+bot(u,zz)*f,(s*r.uniform(-.1,.7),-r.uniform(.2,1.),sg*r.uniform(.4,1.1)),r.uniform(.06,.17),r.uniform(.003,.008))
        for c in ST[:-1]:   # 段の下端のほつれ
            for i in range(int(Lz*5)): z=r.uniform(z0+.1,z1-.1); u=wob(c,z); wisp(top(u-.010,z)-nx*.006,(s*1.,-.93+r.uniform(-.05,.10),r.uniform(-.3,.3)),r.uniform(.06,.16),r.uniform(.003,.007))
        for i in range(int(Lz*1.6)): u,z=r.uniform(.12,.98),r.uniform(z0+.1,z1-.1); grow(m,tuple(top(u,z)),tuple(nx),.16,'roof' if u<.93 else 'eave')
        for i in range(int(Lz*9)): u,z=r.uniform(.05,.95),r.uniform(z0+.1,z1-.1); wisp(top(u,z)-nx*.004,(s*1.,-.88+r.uniform(-.05,.2),r.uniform(-.5,.5)),r.uniform(.05,.15),r.uniform(.002,.006))
        # 押さえ：横の竿は途中で継ぎ、縄は間隔も傾きも揃わない。軒先に石を吊る
        for c in(.27,.66):
            z=z0+.12
            while z<z1-.3: l=r.uniform(1.3,2.3); e=min(z1-.08,z+l); d=r.uniform(-.015,.015); m.tube([top(c+d*(q-.5),z+(e-z)*q)+nx*.016 for q in(0,.5,1)],[.015,.017,.012],3,'bark',rough=.08,seed=int(z*9)); z=e-.22 if e<z1-.081 else z1
        z=z0+.22
        while z<z1-.12:
            lean_=r.uniform(-.16,.16); cut_=r.random()<.14; us=A([0,.25,.29,.5]) if cut_ else A([0,.25,.29,.5,.64,.69,.88,1.]); m.tube([top(u,z+lean_*u+.012*math.sin(u*11+z))+nx*(.014+.016*max(0,1-abs(u-.27)/.05)+.016*max(0,1-abs(u-.66)/.05)) for u in us],.0125,3,'burlap',rough=.10,seed=int(z*31))
            if not cut_: e=top(1.,z+lean_); l=r.uniform(.12,.34); q=e+A([s*.025,-l,0]); m.tube([e+nx*.01,e+A([s*.035,-.05,0]),q],.0115,3,'burlap'); g=r.uniform(.075,.125); m.push(Tr(*(q+A([0,-g*1.35,0]))),Ry(r.uniform(0,6))); pebble_(m,g*.85,g*.68,g*.75,r); m.S.pop(); m.tube([tuple(q+A([math.cos(t)*g*.88,-g*.7+math.sin(t)*g*.80,0])) for t in np.linspace(pi/2,pi/2+2*pi,5)],.0095,3,'burlap',cap=False)
            z+=r.uniform(.38,.82)
    # 棟：束を重ね、縄と串で押さえる
    yr=lambda z: a+.05+dn(z)+th*1.414+.02; n=15; Zr=np.linspace(z0+.02,z1-.02,n)
    pr=[(-.50,-.50),(-.34,-.27),(-.17,-.05),(0,.045),(.17,-.05),(.34,-.27),(.50,-.50)]; V=[(x*(1+.06*float(b2(z,x*4))),yr(z)+y+.035*float(b2(x*2,z*1.7))+.03,z) for z in np.linspace(z0-.02,z1+.02,15) for x,y in pr]; k=len(pr); F=A([f for i in range(14) for j in range(k-1) for p in(i*k+j,) for f in((p,p+k,p+k+1),(p,p+k+1,p+1))]); V=A(V); c=np.cross(V[F[4][1]]-V[F[4][0]],V[F[4][2]]-V[F[4][0]])[1]; F=F if c>0 else F[:,::-1]; m.add(V,F,'thatch')
    for e,sg in((0,-1),(14*k,1)):
        o=[(x*.55,a-.10+dn(z),z) for x,y,z in V[e:e+k]]; W_=np.vstack([V[e:e+k],o]); F=A([f for j in range(k-1) for f in((j,j+1,j+1+k),(j,j+1+k,j+k))]); c=np.cross(W_[F[0][1]]-W_[F[0][0]],W_[F[0][2]]-W_[F[0][0]])[2]*sg; m.add(W_,F if c>0 else F[:,::-1],'thatch')
    for x in(-.24,.24): m.tube([(x,yr(z)-.105+.010*math.sin(z*3),z) for z in Zr[::3]],[.016]*len(Zr[::3]),3,'bark',rough=.1)
    z=z0+.14
    while z<z1-.1: d=r.uniform(-.09,.09); m.tube([(-.46,yr(z)-.42,z-d),(-.24,yr(z)-.090,z-d*.5),(0,yr(z)+.088,z),(.24,yr(z)-.090,z+d*.5),(.46,yr(z)-.42,z+d)],.0115,3,'burlap'); [m.tube([(sx*.24,yr(z)-.02,z+.06),(sx*.30,yr(z)-.17,z+.10)],[.011,.007],3,'greywood') for sx in(-1,1) if r.random()<.6]; z+=r.uniform(.24,.46)
    for i in range(100): x=r.uniform(-.45,.45); z=r.uniform(z0,z1); q=A([x,yr(z)+.06-abs(x)*.95,z]); wisp(q,(np.sign(x)*r.uniform(.4,1),-r.uniform(-.1,.8),r.uniform(-.6,.6)),r.uniform(.07,.20),r.uniform(.003,.007))
def roof_skin(m,W,Lz,seed,ov=.40,th=.30,sag=.10,vg=.24,sea=-1,moss=1.):
    """屋根の色の寄せ。山側は軒と段の下に苔の座布団、海側は風下に塩が噛む。straw_roof と同じ面に載せる"""
    a=RY(W); H_=a+ov; b1=vn2(seed,7.); dn=lambda z: -sag*(1-(2*z/Lz)**2)+.03*float(b1(z,3.)); p1,p2,p3=vn2(seed+31,9.),vn2(seed+33,26.),vn2(seed+35,60.)
    def surf(s):
        nx=A([s*.7071,.7071,0.])
        def f(u,z): t=th*(1.02-.16*u)+.050*float(b1(u*2.2+s*7,z))-.012; e=max(0,u-.955)/.045; return A([s*H_*u,a+.05-H_*u+dn(z)*(1-u*.75),z])+nx*(t-.085*e*e),nx
        return f
    z0,z1=-Lz/2-vg+.10,Lz/2+vg-.10; k=H_*1.414
    r=rng(seed+40)
    def moss_(side,D,n,q0):   # 小さな座布団を濃さに合わせて散らす。濃い所は大きく重なり、薄い所は点になる
        g=surf(side); V=[];F=[]; c=0; tr=0
        while c<n and tr<n*30:
            tr+=1; u,z=r.uniform(.05,.985),r.uniform(z0,z1); d=min(1.,max(0,(D(u,z)+.10)/.55))
            if r.random()>d*d*(3-2*d): continue
            c+=1; p,nn=g(u,z); t1=A([0,0,1.]); t2=np.cross(nn,t1); q=q0*(.35+.95*d)*r.uniform(.6,1.4); a_=r.uniform(0,6.28); i=len(V); V+=[p+nn*(.006+.016*d*r.random())+(t1*math.cos(a_+b)+t2*math.sin(a_+b)*1.25)*q*r.uniform(.7,1.25) for b in(0,2.1,4.2)]; f=(i,i+1,i+2); F.append(f if np.cross(V[i+1]-V[i],V[i+2]-V[i])@nn>0 else f[::-1])
        m.add(V,F,'weed')
    moss_(-sea,lambda u,z: -.42+.62*moss*float(p1(u*k,z))+.40*float(p2(u*k,z))+.66*u*moss-.35*(z/Lz),1500,.070)
    moss_(sea,lambda u,z: -.75+.45*float(p1(u*k+9,z))+.45*float(p2(u*k,z+5))+.30*max(0,-z/Lz*2)+.35*u,260,.055)
    g=surf(sea); r=rng(seed+41)   # 塩の粒。風下の端と、段の陰に溜まる
    for i in range(420):
        u,z=r.uniform(.08,.97),z1-abs(r.normal(0,1.5)); 
        if z<z0 or float(p3(u*k,z))+float(p1(u*k+3,z+7))<.05: continue
        p,n=g(u,z); q=r.uniform(.008,.030); a_=r.uniform(0,6.28); t1=A([0,0,1.]); t2=np.cross(n,t1); m.add([p+n*.012+(t1*math.cos(a_+b)+t2*math.sin(a_+b))*q*w for b,w in((0,1.4),(2.2,1),(4.1,.8))],[(0,1,2),(0,2,1)],'salt')
def daub(m,cx,cy,w,h,seed,lift=.022,mat='v_plaster2',th=.020):
    """こてで塗り足した土。四角に近いが縁が揃わず、薄い"""
    a_,b_=vn2(seed,13.),vn2(seed+4,38.); W_,H2=w*1.5,h*1.5
    def f(x,y): X=x+.26*a_(x,y+3)+.09*b_(x,y); Y=y+.26*a_(x+7,y)+.09*b_(x+2,y+5); return .5-np.maximum(np.abs(X/(w/2))**3.2,0)*.5-np.abs(Y/(h/2))**3.2*.5+.10*b_(x*2,y*2)
    with m.push(Tr(cx,cy-H2/2,lift)): vface(m,W_,lambda x: H2,(),lambda x,y: f(x,y-H2/2),seed,0.,plas=mat,ends=False,stone=None,pg=.30,th=th,bulge=0)
def salt_mark(m,a0,b0,y0,seed):
    """大潮の届いた線。白い粉が幅を持って噛み、所々で切れる"""
    r=rng(seed); f1,f2=vn2(seed,10.),vn2(seed+2,46.); z=VT/2; line=lambda x: y0+.045*float(f1(x*.7,4))+.012*float(f2(x,7))
    for i in range(int((b0-a0)*44)):
        x=r.uniform(a0,b0)
        if float(f1(x*1.6,9))+.35*r.normal()<-.10: continue
        t=abs(r.normal(0,.042)); q=r.uniform(.006,.030)*(1-min(.7,t*5)); n=4; V=[(x,line(x)+(t if r.random()<.72 else -t*.4),z+.024+q*.20)]; V+=[(x+math.cos(k*2*pi/n)*q*r.uniform(.7,1.7),V[0][1]+math.sin(k*2*pi/n)*q*r.uniform(.4,.9),z+.010) for k in range(n)]; m.add(V,[(0,1+k,1+(k+1)%n) for k in range(n)],'salt')
def stain(L_,seed,line=.60,streaks=(),soot=(),damp=.30,inner=()):
    """頂点の明るさへ掛ける汚れ：大潮の線から下の湿り、敷石や軒からの雨の筋、煤"""
    a_,b_=vn2(seed,9.),vn2(seed+6,30.)
    def f(P_,N,I,iv,names):
        x,y,z=P_.T; q=np.ones(len(P_)); I_=z<-.18; q=np.where(I_,1-.42*np.clip((y-1.55-.35*a_(x*.8,y*.6)-.1*b_(x,y))/1.1,0,1)-.30*np.clip((.42+.2*a_(x,3.+0*y)-y)/.35,0,1)-.18*np.clip(a_(x*1.8,y*1.8+9),0,1),q)
        for sx,sy,rx,ry,k in inner: q=np.where(I_,q*(1-k*np.exp(-((x-sx)/rx)**2-((y-sy)/ry)**2)),q)
        w=line+.045*a_(x*.7,0*x+4); q*=1-damp*np.clip((w+.05*b_(x,y)-y)/.05,0,1)*(z>.1); q*=1-.22*np.clip((.22+.12*a_(x,y)-y)/.2,0,1)
        for sx,y1,w_,l_,k in streaks: d=np.clip((y1-y)/l_,0,1); q*=1-k*np.exp(-((x-sx+.05*b_(x*0+sx,y))/(w_*(.7+.6*d)))**2)*(y<y1)*(1-d)*(z>.1)
        for sx,sy,rx,ry,k in soot: q*=1-k*np.exp(-((x-sx)/rx)**2-((y-sy)/ry)**2)
        return q*(1-.10*np.clip(a_(x*1.4+3,y*1.4),0,1)*(z>.1))
    return f
def bent(m,p,r,z=0.,l=.045):   # 途中で曲がった釘。p は板の面
    x,y=p; a=r.uniform(0,6.28); d=(math.cos(a),math.sin(a)*.8-.3); m.tube([(x,y,z+l*.05),(x,y,z+l*.7),(x+d[0]*l*.85,y+d[1]*l*.85,z+l*.92),(x+d[0]*l*.88,y+d[1]*l*.88,z+l*.9)],[.0038,.0038,.0036,.0085],3,'iron')
def head(m,p,r,z=0.): nails(m,[(p[0],p[1],z)],.0085)
def anchor(m,x,y,seed,s=.24):
    """壁の割れを引き止める平鉄。先が割れて開き、真ん中を鋲で締める"""
    z=VT/2+.040; m.push(Tr(x,y,z),Rz(.10*math.sin(seed*3))); m.box((0,0,0),(.026,s,.006),'iron',ch=.002); [m.tube([(0,q*s*.96,0),(e*.035,q*(s+.045),.002),(e*.075,q*(s+.050),.004)],[.013,.011,.004],5,'iron',flat=.45) for q in(-1,1) for e in(-1,1)]; m.tube([(0,0,-.03),(0,0,.016),(0,0,.026)],[.030,.030,.016],8,'iron'); m.S.pop()
def clear_(ops,ext,lint=.20,edge=None,top=9.,seed=5):
    """楣・敷石・角石は漆喰から顔を出す。境目は直線にせず、塗りの縁が石や木の上へ不揃いに這い上がる。戻り値は (残り具合, 縁の持ち上がり)"""
    n1,n2=vn2(seed+11,15.),vn2(seed+12,44.)
    def dist(x,y):   # 顔を出す所までの距離（内側が負）
        x,y=np.asarray(x,float),np.asarray(y,float); d=np.full(np.broadcast(x,y).shape,9.); bx=lambda cx,cy,w,h: np.maximum(np.abs(x-cx)-w,np.abs(y-cy)-h)
        for o in ops:
            c,w=(o[0]+o[1])/2,(o[1]-o[0])/2; d=np.minimum(d,bx(c,o[3]+.085,w+.20,.095))
            if o[2]>.3: d=np.minimum(d,bx(c,o[2]-.045,w+.08,.045))
            d=np.minimum(d,bx(c,(o[2]+o[3])/2,w+.09+.05*np.sign(np.sin(y*21.+seed)),(o[3]-o[2])/2))
        if edge: d=np.minimum(d,np.where(y<top,edge-.40-np.abs(x)-.13*np.sign(np.sin(y*11.7+np.sign(x)*2+seed)),9.))
        return d+.085*n1(x,y)+.045*n2(x,y)
    return (lambda x,y: np.minimum(ext(x,y),dist(x,y)*7.)),(lambda x,y: .022*np.exp(-(np.clip(dist(x,y),0,9)/.10)**2))
def longwall(m,L_,H,seed,ops,ext,inn=None,plas='v_plaster',lints='grey',qs=(1,2),inner=(),base=-1.):
    """角まで通る長い壁。両端の角石まで含む。base は地下（崖に建つ家は -3 ほど）"""
    tp=lambda x: H; ph,lp=clear_(ops,ext,edge=L_/2,seed=seed); vface(m,L_,tp,ops,ph,seed,base,ends=False,dens=80,plas=plas,pg=.32,lap=lp); innerface(m,L_,tp,ops,seed,inner)
    vtop(m,L_,tp,seed,n=4); [(m.push(Tr(s*(L_/2-.27),0,0)),quoin(m,H,base,seed+q*11,arms=((-s,0),(0,-1))),m.S.pop()) for s,q in zip((-1,1),qs)]; [jambs(m,o,seed+i*13,lintel=lints if isinstance(lints,str) else lints[i],sill=o[2]>.3) for i,o in enumerate(ops)]
def innerface(m,L_,tp,ops,seed,daubs=()):
    """中の面。塗りは薄く、根もとと、人のよく触る所が剥げる。三か所を塗り直す"""
    r=rng(seed+50); io=[(-o[1],-o[0],o[2],o[3]) for o in ops]; ex=cover(seed+50,60.,.16,.8,io,spots=[(r.uniform(-L_/2+.5,L_/2-.5),r.uniform(.7,2.2),r.uniform(.2,.45),r.uniform(.15,.35),1.) for _ in range(int(L_/1.6))]); e2=lambda x,y: np.minimum(ex(x,y),(np.vectorize(lambda q: tp(-q))(x)-y)*3+.3); ph,lp=clear_(io,e2,seed=seed+50)
    with m.push(Ry(pi)):
        vface(m,L_-.02,lambda x: tp(-x),io,ph,seed+50,-.12,ends=False,amp=.05,dens=26,pg=.45,ptile=3.1,xoff=L_/2+r.uniform(0,3),yoff=r.uniform(0,3),lap=lp)
        for x,y,w,h in daubs: daub(m,x,y,w,h,seed+int(x*31)+77)
CH=2.9; FD=(-.58,.38,0,1.96); FW=(1.48,2.02,1.05,1.60); FO=(-2.30,-1.72,.98,1.58)
@DV('v_chichi_w',(6,2.9,1.),'父の家・庭の側の長い壁 6m。戸口（0.96×1.96、x=-0.1）、板で塞いだ小窓、石で埋めた古い窓、赤土の塗り直し、割れを留める鉄、大潮の塩の線、軒の下の掛け物。戸と打ちつけた板は別（v_chichi_to・v_chichi_kugi）',[B(-1.79,0,1.21,VT/2,2.9),B(1.69,0,1.31,VT/2,2.9),B(-.1,0,.48,VT/2,2.9,1.96)])
def _(m):
    L_=6.; n1=cover(601,60.,.50,1.0,[FD,FW],spots=((2.45,2.30,.40,.40,1.3),(-2.62,1.95,.30,.55,1.0),(-1.10,.95,.40,.30,1.2),(.95,1.35,.22,.55,.9),(1.75,.80,.50,.20,.9))); ck=vn2(608,30.)
    cr=lambda x,y: np.abs(x+1.02+.16*(y-1.2)+.05*ck(y*1.7,0*x))   # 割れの線
    ex=lambda x,y: np.minimum(n1(x,y),np.where((y>1.95)|(y<.2),9,(cr(x,y)-.028)*14))
    longwall(m,L_,CH,601,[FD,FW],ex,lints=['grey','stone'],inner=((1.75,1.2,1.0,.8),(-2.2,2.1,.8,.6))); block(m,(-.10,-.055,.06),(.66,.058,VT/2+.16),661); r=rng(604); z=VT/2
    # 石で埋めた古い窓。額縁だけ残り、石は面から少し引っ込む
    x0,x1,y0,y1=FO; [block(m,(x+.02*k,y0+.31*k+.15,z-.02),(.075+.03*((k+q)%2),.152,.064),640+k+q*5) for q,x in enumerate((x0-.07,x1+.07)) for k in(0,1)]; m.box(((x0+x1)/2,y1+.09,z-.02),((x1-x0)/2+.20,.085,.065),'greywood',ch=.012,j=.010); block(m,((x0+x1)/2,y0-.05,z-.01),((x1-x0)/2+.17,.050,.085),655,rx=.06); m.box(((x0+x1)/2,(y0+y1)/2,z-.02),((x1-x0)/2,(y1-y0)/2,.030),'peat')
    y=y0
    for h in(.15,.17,.13,.15):
        x=x0+.004
        while x<x1-.03: w=min(r.uniform(.12,.26),x1-x); w=x1-x if x1-x-w<.09 else w; block(m,(x+w/2,y+h/2,z-.014+r.uniform(-.014,.014)),(w/2-.002,h/2-.002,.055),int(abs(x)*99)+int(y*37),cell=.05,rd=.030,amp=.012,rz=r.uniform(-.05,.05),mat='v_cut' if r.random()<.7 else 'rock',skip=((2,-1),(0,-1),(0,1),(1,-1),(1,1))) if True else None; x+=w
        y+=h
    # 塗り直し：戸の右肩に赤土、左の根もとに灰色
    daub(m,.96,2.14,1.15,.95,603); daub(m,2.30,1.30,.72,.95,605); daub(m,-2.05,.80,.95,.42,607)
    anchor(m,-1.06,1.62,1)
    # 小窓を塞ぐ板
    for i in range(4): m.box((1.75+r.uniform(-.03,.03),1.06+.165*i,z+.050+.004*(i%2)),(.39+r.uniform(-.03,.04),.068+r.uniform(-.008,.008),.012),('greywood','plank','greywood','tarwood')[i],ch=.004,rz=r.uniform(-.06,.06),j=.006,seed=i+9)
    m.box((1.60,1.30,z+.080),(.048,.37,.013),'plank',ch=.004,rz=.07); [(head if r.random()<.7 else lambda m,p,r,z: bent(m,p,r,z))(m,(x+r.uniform(-.02,.02),1.06+.165*i+r.uniform(-.03,.03)),r,z+.064) for x in(1.44,2.06) for i in range(4)]; [head(m,(1.60+.01*k,1.06+.165*k),r,z+.093) for k in range(4)]
    salt_mark(m,-2.70,-.84,.60,611); salt_mark(m,.64,2.70,.60,612); salt_mark(m,-1.6,-.9,.74,613)
    # 軒の下：掛け釘、縄の輪、浮き、干した海藻
    for x in(-1.42,1.18): m.tube([(x,2.05,z),(x,2.06,z+.12),(x,2.10,z+.13)],.009,6,'greywood')
    [m.tube([(-1.42+(.125+.012*k)*math.sin(t)*(1+.18*math.cos(t))*(1+.05*math.sin(t*3+k*2)),2.055-(.17+.026*k)*(1-math.cos(t)),z+.060+.019*(k%3)+.012*math.sin(t*2+k)) for t in np.linspace(0,2*pi,15)],.0130,4,'burlap',rough=.10,seed=k) for k in range(5)]; m.tube([(-1.42+.150*math.cos(t),1.66+.022*t/6.28,z+.085+.055*math.sin(t)) for t in np.linspace(0,2*pi*2.3,18)],.0120,4,'burlap',rough=.08); m.tube([(-1.42,1.54,z+.12),(-1.40,1.30,z+.10),(-1.44,1.16,z+.11)],[.011,.010,.006],5,'burlap')
    for k in range(3): q=(1.18+.075*(k-1),1.80-.13*k,z+.10+.02*k); m.tube([(1.18,2.07,z+.10),q],.004,4,'burlap'); egg(m,(q[0],q[1]-.075,q[2]),.062,.075,.062,'plank' if k!=1 else 'greywood',10,7)
    for i in range(23):   # 干した昆布。幅も丈も揃わず、縁が波打つ
        x=.62+.62*(i+r.uniform(-.4,.4))/23; l=r.uniform(.16,.55); w=r.uniform(.010,.026); n=7; tw=r.uniform(-.8,.8); zz=z+.050+.010*(i%3); V=[]
        for k in range(n+1): t=k/n; q=tw*t*1.6+.5*math.sin(t*7+i); W2=w*(1-.75*t**3)*(1+.25*math.sin(t*13+i)); V+=[(x+.018*math.sin(t*4+i)*t+e*W2*math.cos(q),2.015-l*t,zz+e*W2*math.sin(q)+.012*math.sin(t*9+i)) for e in(-1,1)]
        F=[f for k in range(n) for p in(k*2,) for f in((p,p+2,p+3),(p,p+3,p+1))]; m.add(V,F+[f[::-1] for f in F],'peat' if i%3 else 'weed')
    m.tube([(.68,2.03,z+.05),(1.18,2.00,z+.052)],.008,5,'burlap')
    m.push(Tr(0,0,z)); skirt(m,2.42,620,ends=0) if False else None; m.S.pop()
    for x,w in((-1.79,2.42),(1.69,2.62)): m.push(Tr(x,0,z)); skirt(m,w,int(620+x*9),ends=0); m.S.pop()
    return m,dict(slim=.006,aod=.9,rays=30,tone=stain(6,630,inner=((-2.3,1.6,.8,1.2,.45),(.62,.95,.30,.30,.25)),streaks=[(1.52,1.0,.05,.7,.45),(1.98,1.0,.06,.85,.5),(-2.3,.93,.05,.6,.4),(-1.72,.93,.05,.5,.4),(-1.06,1.38,.035,.75,.55),(.62,2.0,.05,.9,.35),(-2.72,2.6,.10,1.4,.3),(2.62,2.6,.10,1.3,.35)]))
@DV('v_chichi_to',(1.92,1.96,.1),'父の家の戸。赤い板五枚と横木、足もとの塗りが剥げる。蝶番が原点で +x へ0.96m、+z が外。取っ手は先の方',(),'timber_red')
def _(m):
    r=rng(640); m.push(Tr(.48,.02,0)); [m.box((-.384+.192*i,.965-.012*(i==3),0),(.0935,.955-.010*r.random(),.020),'red',ch=.007,j=.006,seed=i) for i in range(5)]; [m.box((0,y,.030),(.465,.062,.013),'red',ch=.005,j=.004,seed=int(y*9)) for y in(.30,1.62)]; [[head(m,(-.384+.192*i+.02*math.sin(i*4+y),y+.03*math.cos(i*3)),r,.044) for i in range(5)] for y in(.30,1.62)]
    m.lathe([(.030,0),(.026,.006),(0,.007)],8,'iron') if False else None; m.tube([(.34,1.02,.02),(.34,1.02,.062),(.34,.92,.066),(.34,.90,.024)],.010,6,'iron'); m.box((.34,.96,.022),(.045,.11,.003),'iron',ch=.002)
    for i in range(26):   # 塗りが剥げて木地が出る。足もとほど多い
        b=int(r.integers(5)); x=-.384+.192*b+r.uniform(-.075,.075); y=.02+1.75*r.random()**2.0; l=r.uniform(.05,.34)*(1.3-y*.4); w=r.uniform(.004,.022); n=4; P_=[(x+w*(.35+.65*math.sin(pi*(k+.5)/n))*r.uniform(.6,1.2),y+l*k/(n-1)) for k in range(n)]+[(x-w*(.35+.65*math.sin(pi*(k+.5)/n))*r.uniform(.6,1.2),y+l*k/(n-1)) for k in range(n)][::-1]; P_=[(min(max(p,-.384+.192*b-.088),-.384+.192*b+.088),min(q,1.88)) for p,q in P_]; m.ext(A(P_),(),.0195,.0212,'greywood')
    [m.box((-.384+.192*i,.965,-.036),(.090,.94,.010),'tarwood',ch=.003,seed=i) for i in range(5)]; m.S.pop(); return m,dict(slim=.006,aod=.4,rays=28)
@DV('v_chichi_ura',(1.92,1.96,.1),'父の家の裏の戸。灰色の板。内から打った釘の先が外へ抜けている。蝶番が原点で +x へ0.96m、+z が外',(),'timber_grey')
def _(m):
    r=rng(661); m.push(Tr(.48,.02,0)); [m.box((-.384+.192*i,.965,0),(.0935,.955,.020),'greywood',ch=.007,j=.007,seed=i+20) for i in range(5)]; [m.box((0,y,.030),(.465,.055,.013),'greywood',ch=.005,seed=int(y*9)) for y in(.34,1.58)]; [m.tube([(-.384+.192*i+r.uniform(-.05,.05),y+r.uniform(-.09,.09),.018),(-.384+.192*i+r.uniform(-.05,.05),y+r.uniform(-.09,.09),.055)],[.004,.0012],3,'iron') for i in range(5) for y in(.42,1.02,1.62)]; [m.box((-.384+.192*i,.965,-.024),(.090,.94,.006),'tarwood',ch=.003,seed=i) for i in range(5)]; m.S.pop(); return m,dict(slim=.006,aod=.4,rays=28)
@DV('v_chichi_ura_ita',(1.6,1.7,.2),'裏の戸を内から塞ぐ板三枚と、押さえに寄せた長椅子。戸口の芯が原点、+z が外。開くと消える（gates の bar）',(),'timber_grey')
def _(m):
    r=rng(663); z=-.38
    for x,y,l,h,a,mt in((.03,1.52,.70,.085,.04,'greywood'),(-.04,1.02,.74,.075,-.06,'plank'),(.02,.60,.68,.090,.03,'greywood')): m.push(Tr(x,y,z),Rz(a)); m.box((0,0,0),(l,h,.014),mt,ch=.005,j=.006,seed=int(y*9)); nails(m,[(q*(l-.08-.05*k),r.uniform(-.5,.5)*h,-.016) for q in(-1,1) for k in range(3)],.009); m.S.pop()
    return m,dict(slim=.006,aod=.4,rays=26)
@DV('v_chichi_kugi',(1.9,1.8,.4),'父が外から打ちつけた板。向きも幅も違う七枚、曲がった釘、打ち損じの跡、足もとの釘。戸口の芯が原点、z は戸の面。葬った後に外す（gates の bar）',(),'timber_grey')
def _(m):
    r=rng(650); z=VT/2-.11
    for i,(x,y,l,h,a,mt,zz) in enumerate(((.02,1.66,.76,.085,.05,'greywood',.058),(-.03,1.27,.80,.070,-.10,'plank',.056),(.06,.98,.70,.095,.03,'greywood',.060),(-.04,.63,.84,.080,.10,'greywood',.058),(.04,.27,.72,.090,-.05,'tarwood',.056),(-.02,1.08,1.00,.060,.92,'tarwood',.094),(.10,.80,.86,.055,-.62,'greywood',.128))):
        m.push(Tr(x,y,z+zz),Rz(a)); n=4; hw=lambda q: h*(1+.05*math.sin(q*5+i)); P_=[(-l+2*l*q/n,-hw(q)+r.uniform(-.004,.004)) for q in range(n+1)]+[(l-2*l*q/n+r.uniform(-.012,.012)*(q in(0,n)),hw(q)+r.uniform(-.004,.004)) for q in range(n+1)]; m.ext(A(P_),(),-.014,.014,mt,back=False)
        if i in(1,3): m.box((l*.35,h*.2,.0155),(l*.40,.0035,.0008),'tarwood',rz=.03)   # 割れ
        for s in(-1,1):
            for k in range((5,3,6,4,5,3,3)[i]):
                p=(s*(l-.07-.055*k*(1+.3*r.random())),r.uniform(-.62,.62)*h); head(m,p,r,.014) if r.random()<.55 else bent(m,p,r,.012,r.uniform(.035,.06))
        m.S.pop()
    for i in range(20): bent(m,(r.uniform(-.44,.44),r.uniform(.15,1.85)),r,z-.14,r.uniform(.03,.06))   # 戸へ直に打った釘
    for i in range(9): s=r.choice([-1,1]); bent(m,(s*r.uniform(.55,.66),r.uniform(.2,1.8)),r,z+.035,.05)   # 縁石に負けて曲がった釘
    [tnail(m,(r.uniform(-.9,1.0),z+.12+abs(r.normal(0,.34))),r.uniform(0,6.28),r.uniform(.004,.03),r.uniform(.055,.09)) for i in range(10)]; [m.box((r.uniform(-.7,.8),.008,z+r.uniform(.15,.7)),(r.uniform(.03,.09),.003,r.uniform(.006,.016)),'plank' if i%3 else 'greywood',ry=r.uniform(0,3),ch=0) for i in range(16)]; return m,dict(slim=.006,aod=.25,rays=26)
@DV('v_chichi_e',(6,2.9,1.),'父の家・沢の側の長い壁 6m。戸口（x=+0.1。戸は v_chichi_ura）。湿気で漆喰がほとんど落ち、苔。細い明かり取り',[B(-1.69,0,1.31,VT/2,2.9),B(1.79,0,1.21,VT/2,2.9),B(.1,0,.48,VT/2,2.9,1.96)])
def _(m):
    D=(-.38,.58,0,1.96); S_=(-2.0,-1.72,1.15,1.72); S2=(1.66,1.98,1.30,1.72); z=VT/2; r=rng(660)
    longwall(m,6.,CH,661,[D,S_,S2],cover(661,60.,1.05,1.35,[D,S_,S2],spots=((2.3,2.0,.6,.6,1.),(-1.1,2.1,.35,.4,.9))),lints=['tar','stone','grey'],inner=((-1.3,1.5,.9,1.0),(2.3,.9,.7,.7))); block(m,(.10,-.055,.06),(.66,.058,VT/2+.16),662)
    [m.box(((o[0]+o[1])/2,(o[2]+o[3])/2,-.02),((o[1]-o[0])/2,(o[3]-o[2])/2,.012),'tarwood') for o in(S_,S2)]; salt_mark(m,-2.7,-.7,.60,671); salt_mark(m,.85,2.7,.60,672)
    [(m.push(Tr(x,y,z+.015),Rx(-pi/2+r.uniform(-.2,.2))),tuft(m,(0,0,0),r,'weed',6,.05,.13,.007),m.S.pop()) for x,y in zip(r.uniform(-2.7,2.7,26),r.uniform(.05,1.1,26)) if not -.5<x<.7]
    for x,w in((-1.69,2.62),(1.79,2.42)): m.push(Tr(x,0,z)); skirt(m,w,int(680+x*9),stones=1.5,grass=1.4,ends=0); m.S.pop()
    return m,dict(slim=.006,aod=.9,rays=30,tone=stain(6,680,line=.62,inner=((2.3,1.6,.8,1.2,.45),),damp=.38,streaks=[(-1.86,1.1,.09,.9,.45),(1.82,1.26,.09,.9,.45),(-2.5,2.6,.12,1.6,.35),(1.1,2.5,.10,1.5,.3),(2.5,2.6,.12,1.2,.3)]))
def corners_(m,W=2.): [(m.push(Tr(s*W,0,VT/2),Ry(a)),m_v_skirt_corner(m),m.S.pop()) for s,a in((1,0),(-1,-pi/2))]
def fullgable(m,seed,ops,ext,lints='grey',Wd=4.,H=CH,inner=(),base=-1.,prof=None):
    tp=prof or (lambda x: H+max(.02,Wd/2-abs(x))); L_=Wd-.02; ex=lambda x,y: np.minimum(ext(x,y),(np.vectorize(tp)(x)-y)*3+.3); ph,lp=clear_(ops,ex,edge=Wd/2,top=H-.05,seed=seed); vface(m,L_,tp,ops,ph,seed,base,ends=False,dens=70,pg=.36,lap=lp); innerface(m,L_,tp,ops,seed,inner)
    vtop(m,L_,tp,seed,n=8); [jambs(m,o,seed+i*13,lintel=lints,sill=o[2]>.3) for i,o in enumerate(ops)]
@DV('v_chichi_s',(4,4.9,.9),'父の家・南の妻壁。屋根裏の荷上げ口と腕木、右下に崩れて積み直した石、赤土の塗り直し',[B(0,0,2.,VT/2,3.3),B(0,0,1.,VT/2,4.2,3.3)])
def _(m):
    O=(-.34,.34,3.05,3.80); O2=(.62,1.10,1.10,1.62); z=VT/2; r=rng(700); fullgable(m,701,[O,O2],cover(701,60.,.62,1.1,[O,O2],spots=((-1.25,1.45,.42,.60,1.4),(1.35,2.75,.35,.40,1.2),(-.55,2.55,.40,.22,.8),(.25,4.35,.25,.25,.9)))); winframe(m,O2,bars=(1,1)); m.box((.86,1.36,-.05),(.24,.26,.010),'tarwood')
    [m.box((-.34+.113+.226*i,3.425,.12),(.108,.37,.016),'greywood',ch=.005,j=.006,seed=i) for i in range(3)]; [m.box((0,y,.145),(.32,.040,.012),'greywood',ch=.003) for y in(3.18,3.68)]; m.beam((0,4.16,-.5),(0,4.20,1.02),.12,.15,'tarwood',ch=.012,j=.009); m.tube([(0,4.10,.88),(.01,3.80,.89),(0,3.40,.88)],.011,5,'burlap'); m.tube([(0,3.41,.88),(0,3.34,.88),(.035,3.30,.88),(.055,3.335,.88)],[.008,.009,.008,.003],6,'iron')
    daub(m,-.95,2.45,.80,.95,705); daub(m,1.15,2.30,.75,.45,706)
    salt_mark(m,-1.55,1.55,.60,711); m.push(Tr(0,0,z)); skirt(m,3.9,712,D_=.45,ends=0); m.S.pop(); corners_(m); return m,dict(slim=.006,aod=.9,rays=30,tone=stain(4,712,inner=((-1.3,1.6,.9,1.6,.35),),streaks=[(-.24,2.98,.05,1.2,.5),(.26,2.98,.06,1.5,.5),(.86,1.05,.10,.8,.45),(0,4.1,.08,.4,.4)]))
@DV('v_chichi_n',(4,4.9,.9),'父の家・北の妻壁。煙突を抱いて真ん中がふくらむ。煤と雨の筋、窓は無い',[B(0,0,2.,VT/2,3.3),B(0,0,1.,VT/2,4.2,3.3)])
def _(m):
    fullgable(m,721,[],cover(721,60.,.50,1.2,(),spots=((1.2,1.9,.45,.5,1.3),(-.9,3.2,.5,.35,1.1),(-1.4,1.2,.35,.5,.9)))); z=VT/2; anchor(m,.95,2.72,3,.22); anchor(m,-.95,2.72,4,.22); salt_mark(m,-1.55,1.55,.60,731); m.push(Tr(0,0,z)); skirt(m,3.9,732,stones=1.3,ends=0); m.S.pop(); corners_(m); m.push(Tr(0,2.45,-.34)); [(m.push(Ry(pi+q*pi/2)),vface(m,(.90,.62)[abs(q)],lambda x: 1.75,(),lambda x,y,q=q: .5+0*x,741+q,0.,zf=(.31,.45)[abs(q)],amp=.045,dens=500,ends=False,bulge=.006),m.S.pop()) for q in(-1,0,1)]; m.S.pop(); return m,dict(slim=.006,aod=.9,rays=30,tone=stain(4,732,inner=((0,2.6,.95,1.5,.62),(0,1.0,1.1,.7,.4)),damp=.4,streaks=[(.95,2.45,.04,1.1,.55),(-.95,2.45,.04,1.0,.55),(0,4.6,.35,1.6,.45)]))
@DV('v_chichi_yane',(5,3.,6.6),'父の家の草屋根。一枚で6m。棟が真ん中で沈み、葺き足の段、ほつれた軒、揃わない押さえ縄と石。+x が山側で苔が厚く、-x が海側で白茶けて塩を噛む。壁の上（y+2.9）、家の真ん中に置く。中から垂木が見える',(),'thatch')
def _(m): rafters(m,3.46,-2.7,2.7,seed=740,miss=(3,),sd=5); straw_roof(m,3.46,6.,741); roof_skin(m,3.46,6.,741); return m,dict(slim=.006,aod=1.1,rays=28,ang=62)
@DV('v_chichi_yuka',(2.92,.2,4.92),'父の家の床。敷石、炉の前だけ煤けて窪む',(),'v_flag',plat=[P(0,0,1.46,2.46,0)])
def _(m): flagfloor(m,2.92,4.92,750,dens=70); return m,dict(slim=.006,aod=.6,rays=26)
@DV('v_chichi_kugiyama',(3.6,.4,1.3),'父の庭の釘の山。打ち損じて曲がった釘が、戸の足もとに帯になって積もる。南の脇がいちばん高い。戸口の芯が原点、z=0 が壁の外の面',(),'iron')
def _(m):
    r=rng(760); a_,b_=vn2(761,12.),vn2(763,46.); K_=((1.02,.10,.52,.40,.40),(-.98,.08,.44,.33,.27),(.10,.03,.95,.26,.08),(1.72,.20,.32,.32,.13))
    hh=lambda x,z: sum(h*math.exp(-abs((x-cx)/w)**1.7-abs((z-cz)/d)**1.7) for cx,cz,w,d,h in K_)*(1+.35*float(a_(x,z))+.45*float(b_(x,z)))-.016
    nx,nz=34,10; X=np.linspace(-1.75,2.05,nx+1); Z=np.linspace(-.02,1.0,nz+1); V=[(x+r.uniform(-.04,.04),hh(x,z)+(r.uniform(-.035,.045) if hh(x,z)>.02 else 0),z+r.uniform(-.03,.03)) for x in X for z in Z]; F=[f for i in range(nx) for j in range(nz) for p in(i*(nz+1)+j,) for f in((p,p+1,p+nz+2),(p,p+nz+2,p+nz+1)) if max(V[q][1] for q in f)>-.008]; m.add(V,F,'iron')
    def nail(p,az,el,l,b,w=.0115,mt='iron',n=3):   # 船釘。頭が潰れ、途中で折れ曲がる
        d=A([math.cos(az)*math.cos(el),math.sin(el),math.sin(az)*math.cos(el)]); q=A([math.cos(az+b)*.92,-.38*(n<4),math.sin(az+b)*.92]); p=A(p); m.tube([p-d*.006,p+d*.001,p+d*l*.55,p+d*l*.55+q*l*.45] if n>3 or abs(b)>1. else [p-d*.006,p+d*.001,p+d*l*.9+q*l*.06],([.026,w,w*.95,.002] if n>3 or abs(b)>1. else [.026,w,.002]),n,mt,cap=n>3)
    k=0
    while k<165:   # 錆びて塊になった古い釘
        x,z=r.uniform(-1.8,2.15),r.uniform(0,.95); h=hh(x,z)
        if r.random()>(.05 if h<.012 else .5+1.5*h): continue
        k+=1; nail((x,max(.006,h+.016)+r.uniform(-.004,.022),z),r.uniform(0,6.28),abs(r.normal(.10,.45)) if h>.03 else r.uniform(-.02,.08),r.uniform(.12,.21),r.normal(0,1.))
    for x,z in((.52,.42),(.70,.60),(.88,.36),(1.02,.52),(1.10,.30),(1.26,.44),(1.38,.26),(.80,.22),(.30,.70),(-.62,.40),(-.84,.30),(-1.05,.42),(-.30,.66),(.05,.92),(1.60,.62),(.60,.88)):   # 今日打ち損じた釘。まだ錆びていない
        h=max(0,hh(x,z)); az,el=r.uniform(0,6.28),r.uniform(.10,.55); nail((x,h+.040,z),az,el,r.uniform(.18,.24),r.choice([-1,1])*r.uniform(1.,2.2),.0135,'nail_new',5); d=A([math.cos(az)*math.cos(el),math.sin(el),math.sin(az)*math.cos(el)]); p=A([x,h+.040,z]); m.tube([p-d*.013,p-d*.004],[.024,.029],7,'wax')   # 打たれて光る頭
    return m,dict(aod=.16,rays=26,ang=30,tone=lambda P_,N,I,iv,n: np.where(np.isin(np.arange(len(P_)),iv.reshape(-1,3)[I==n.index('nail_new')]),3.,.80))
def shaft(x,y,z,base=.50):
    """南の小窓（x .86, y 1.36）から、いちばん小さい寝床へ落ちる光。家の座標。ほかは一段暗く"""
    e=np.maximum(np.abs(x-1.14)/.27,np.abs(z-1.90-(.35-y)*.3)/.47); s=np.clip((1.18-e)/.36,0,1)*(y<.95); return base+(3.4-base)*s
def nedoko(m,x,w,l,seed,mat,fold=0):
    """壁際の寝床。低い板の枠、藁、人の形の窪み、掛け布"""
    r=rng(seed); zt=2.36; zc=zt-l/2; H_=.24
    [m.box((x+s*(w/2-.015),H_*.62,zc),(.016,.105,l/2),'greywood',ch=.004,j=.005,seed=seed+s) for s in(-1,1)]; m.box((x,H_*.62,zc-l/2),(w/2,.105,.016),'greywood',ch=.004); m.box((x,H_*.95,zt-.02),(w/2,.24,.016),'greywood',ch=.005,j=.006); [m.beam((x+s*(w/2-.03),0,z),(x+s*(w/2-.03),H_*1.1,z),.05,.05,'plank') for s in(-1,1) for z in(zc-l/2+.03,zt-.03)]
    top=lambda u,v: H_+.035-.055*math.exp(-((u-.5)/.23)**2)*(.5+.5*math.exp(-((v-.45)/.4)**4))+.010*math.sin(u*19+v*9+seed)
    m.sheet(lambda u,v: A([x+(u-.5)*(w-.05),top(u,v),zc-l/2+.02+v*(l-.05)]),6,8,'thatch',.02); straw(m,(x,H_-.02,zc-l*.36),w*.46,l*.12,14,r,.20,.03)
    c=.60 if fold else .74; m.sheet(lambda u,v: A([x+(u-.5)*(w+.10)+.012*math.sin(v*11+seed),top(min(1,max(0,u)),v*c)+.052+.020*math.sin(u*13+v*5+seed)*math.sin(v*8+u*3)+.012*math.sin(u*27-v*17)-.16*max(0,abs(u-.5)*2-.86)/.14*(1+.2*math.sin(v*9)),zc-l/2-.01+v*l*c+(.05*math.sin(u*5) if v>.95 else 0)]),13,13,mat,.010); m.box((x,H_+.055,zt-.17),(w*.30,.040,.085),'wax' if fold else 'linen',ch=.03,j=.008)
@DV('v_chichi_naka',(2.92,2.4,4.92),'父の家の中。南の壁に頭を並べた寝床が四つ、東へ行くほど小さい。いちばん小さい寝床だけ、掛け布が折り返してある。棚に椀が五つ、背を測った刻み、掛け釘、道具。床と同じ原点',[B(-1.02,1.50,.42,.88,.36),B(-.13,1.62,.37,.76,.36),B(.62,1.78,.29,.60,.36),B(1.17,1.95,.20,.42,.36)],'timber_grey')
def _(m):
    r=rng(770); [nedoko(m,*q) for q in((-1.02,.82,1.76,771,'burlap'),(-.13,.72,1.52,772,'linen'),(.62,.56,1.20,773,'dyed'),(1.17,.40,.82,774,'wax',1))]
    # いちばん小さい寝床の人形
    m.push(Tr(1.17,.285,2.02),Rx(-1.35),Ry(.2)); m.tube([(0,0,0),(0,.05,0),(0,.13,0)],[.040,.045,.026],7,'dyed',flat=.8); egg(m,(0,.175,.004),.042,.046,.038,'linen',8,5); [m.tube([(s*.030,.115,0),(s*.075,.07,.02)],[.013,.014],5,'linen') for s in(-1,1)]; m.S.pop()
    # 南の壁の棚。椀は五つ：四つが伏せ、一つだけ上を向く
    m.box((-.55,1.36,2.32),(.72,.018,.11),'greywood',ch=.005,j=.006); [m.beam((x,1.20,2.44),(x,1.345,2.26),.035,.045,'greywood') for x in(-1.10,0)]
    for i,(x,q) in enumerate(((-1.12,.075),(-.88,.072),(-.64,.062),(-.42,.052),(-.12,.062))):
        m.push(Tr(x,1.378,2.31)); m.lathe([(q*.95,0),(q,.008),(q*.75,q*.55),(q*.38,q*.80),(q*.40,q*.95),(0,q*.95)],10,'plank') if i<4 else m.lathe([(q*.40,0),(q*.42,.008),(q*.80,q*.35),(q,q*.90),(q*.93,q*.90),(q*.70,q*.36),(0,q*.22)],10,'plank'); m.S.pop()
    # 西の戸の南の柱に、背を測った刻み。二人ぶん。上の刻みは無い
    x=-1.455
    for z,hs_ in((.62,(.72,.80,.87,.96,1.03,1.12)),(.74,(.58,.66))):
        for k,y in enumerate(hs_): m.box((x,y,z),(.0025,.0035,.040+.008*(k%2)),'tarwood',rx=r.uniform(-.05,.05)); m.box((x,y+.022,z+.055),(.002,.009,.002),'tarwood')
    # 掛け釘と、掛かっていた物の跡
    for z,l in((1.05,.0),(1.30,.55),(1.52,.0),(1.75,.42)):
        y=1.62+.03*math.sin(z*9); m.tube([(x-.01,y,z),(x+.07,y+.012,z)],[.007,.005],4,'iron')
        if l: m.sheet(lambda u,v,z=z,y=y,l=l: A([x+.045+.035*math.sin(u*9+v*2)*(.3+v),y-.01-l*v-.03*math.cos((u-.5)*3)*0,z+(u-.5)*(.10+.24*v**.6)]),7,6,'dyed' if l>.5 else 'burlap',.010)
    # 炉のそば：三本脚の腰掛けが二つ、薪、火箸
    for x0,z0,h_ in((-.95,-1.35,.30),(.55,-1.05,.22)): m.lathe([(0,h_-.035),(.135,h_-.035),(.145,h_-.02),(.14,h_),(0,h_-.006)],10,'plank') if False else (m.push(Tr(x0,0,z0),Ry(x0*3)),m.box((0,h_-.018,0),(.17,.018,.115),'plank',ch=.008,j=.008),[m.tube([(math.cos(a)*.10,h_-.02,math.sin(a)*.07),(math.cos(a)*.145,0,math.sin(a)*.11)],[.017,.014],5,'greywood') for a in(.6,2.5,4.7)],m.S.pop())
    for i in range(7): m.push(Tr(1.18+r.uniform(-.03,.03),.045+.075*(i//3),-1.62+.085*(i%3)+.04*(i//3)),Ry(r.uniform(-.12,.12))); m.tube([(-.17,0,0),(.17,0,0)],[.040,.036],6,'bark' if i%2 else 'greywood',rough=.12,seed=i); m.S.pop()
    m.tube([(-1.30,.0,-1.75),(-1.42,.70,-1.80)],[.007,.006],4,'iron'); m.tube([(-1.26,.0,-1.70),(-1.41,.66,-1.77)],[.007,.006],4,'iron'); return m,dict(slim=.006,aod=.6,rays=30,ang=60,tone=lambda P_,N,I,iv,n: shaft(P_[:,0],P_[:,1],P_[:,2]))

# ───────── 村の骨格 二：片流れ・寄せ棟・張り出し・塔・斜めの取り合い・帆柱の櫓 ─────────
KT=math.tan(math.radians(25)); KR=math.radians(25)
kh=lambda W: (W+.54)*KT   # 片流れの、高い側と低い側の差
def kata(m,W,seed,kind,end=0,keep=None,ov=.36):
    """片流れ25度。高い側が -x。原点は低い側の壁の上端と同じ高さ・家の中央。梁・垂木・野地が下から見える"""
    r=rng(seed); a=RY(W); D_=(2*a+2*ov)/math.cos(KR); ex=.16 if end else 0; keep=keep or (lambda u,z: True); y0=kh(W)+ov*KT
    [m.beam((x,(a-x)*KT-.10,-1),(x,(a-x)*KT-.10,1+ex*.8),.13,.16,'greywood',ch=.010,j=.006) for x in(-W/2,0,W/2)]
    m.push(Tr(-a-ov,y0+.05,0),Rz(-KR)); [m.tube([(0,-.035,z),(D_/2,-.045,z),(D_,-.035,z)],[.048,.052,.046],8,'bark',rough=.05,seed=i+seed) for i,z in enumerate(np.linspace(-.75,.75,4))]
    if kind=='ita':
        n=int(D_/.21)
        for i in range(n):
            q=D_*(i+.5)/n; z=-1.
            while z<1+ex-.01:
                w=min(r.uniform(.6,1.3),1+ex-z); w=1+ex-z if 1+ex-z-w<.25 else w
                if keep(q/D_,z+w/2): m.push(Tr(q,.028+r.uniform(0,.008),z+w/2),Rz(.055)); m.box((0,0,0),(D_/n/2+.030,.011,w/2-.004),('greywood','greywood','greywood','tarwood')[int(r.integers(4))],ch=.004,j=.006,ry=r.uniform(-.008,.008)); m.S.pop()
                z+=w
        [m.tube([(q,.075,-1.),(q,.08,0),(q,.075,1+ex*.6)],.028,7,'bark',rough=.07) for q in(D_*.22,D_*.78)]
        for k in range(6): q=(.22,.78,.5)[k%3]*D_; z=-.8+1.6*(k+.5)/6; m.push(Tr(q-.12,.03,z),Ry(k*1.7)); m.scan('mossrock' if k%2 else 'greyrock',(.32,.18,.26),sel=k+seed,near=1) if keep(q/D_,z) else None; m.S.pop()
    else:
        [m.box((.12+.24*k,.012,ex/2),(.105,.011,1+ex/2),'greywood',j=.004) for k in range(int(D_/.24))]; q=D_+.06; row=0
        while q>.05:
            e=.30+.14*(q/D_); z=-1.-(.25 if row%2 else 0)
            while z<1+ex-.01:
                w=(.36+.24*(q/D_))*r.uniform(.8,1.2); z1=min(z+w,1+ex); z0=max(z,-1.); z+=w
                if 1+ex-z<.16: z1=1+ex; z=9
                if z1-z0<.05 or not keep(q/D_-.05,(z0+z1)/2): continue
                L2=e+.16; m.push(Tr(q-L2/2,.048+r.uniform(0,.008),(z0+z1)/2),Rz(.085),Ry(r.uniform(-.015,.015))); m.box((0,0,0),(L2/2,.011,(z1-z0)/2-.004),'slate_one',ch=.006,j=.010); m.S.pop()
            q-=e; row+=1
        [m.box((-.02,.10,-1+.4*(k+.5)),(.15,.045,.192),'stone',ch=.012,j=.008,rz=.1,seed=k) for k in range(5)]
    m.S.pop()
for W_ in(3,4):
    for kd_,jn_ in(('ita','板'),('ishiban','石板')):
        for e_ in(0,1):
            def _(m,W=W_,k=kd_,e=e_): kata(m,W,400+W*3+e+(9 if k=='ita' else 0),k,e); return m,dict(aod=1.,rays=26)
            DRf(f'v_kata_{kd_}_{W_}'+('_end' if e_ else ''),W_,f'片流れの{jn_}屋根 25度・幅{W_}m・長さ2m'+('（端）。+z が妻' if e_ else '')+f'。低い側が +x。高い側の壁は v_kata_back_{W_}（{kh(W_):.2f}m）を足す',_)
    def _(m,W=W_): H=kh(W); vwall(m,2.,410+W,H=H,ext=cover(410+W,2.,0,1.,up=True),inn=lambda x,y: .5+.5*vn2(5,16.)(x,y),base=0.,up=True); return m,VK
    DV(f'v_kata_back_{W_}',(2,round(kh(W_),2),.6),f'片流れの高い側に足す壁 長さ2m・高さ{kh(W_):.2f}m。一階の壁の上に置く',wc(2,kh(W_)))(_)
    for sd_,nm_ in((1,'r'),(-1,'l')):
        def _(m,W=W_,sd=sd_):
            f=lambda x: max(.02,(RY(W)-x*sd)*KT); L_=W+.54; ex=cover(420+W+sd,L_*3,0,1.,up=True); vface(m,L_,f,(),lambda x,y: np.minimum(ex(x,y),(np.vectorize(f)(x)-y)*3+.3),420+W,0.,ends=False,yoff=.5)
            with m.push(Ry(pi)): vface(m,L_,lambda x: f(-x),(),lambda x,y: .5+.5*vn2(9,16.)(x,y),470,0.,ends=False,amp=.05,dens=600,yoff=.5)
            vtop(m,L_,f,420,n=18); vcap(m,L_,f,0.); return m,VK
        DV(f'v_kata_gable_{W_}{nm_}',(W_+.54,round(kh(W_),2),.6),f'片流れの妻の三角 幅{W_}m。表から見て低いのが{"右" if sd_>0 else "左"}',[B(-sd_*W_/4,0,W_/4,VT/2,kh(W_)*.7)])(_)
# 寄せ棟の端。z=-1 で普通の屋根に続き、+z の壁（z=W/2-1…）まで三方へ流れる
def hipf(W,ov):
    """屋根面の高さ。棟の端は z0、そこから +z へも45度で下る"""
    a=RY(W); zr=1.-a+.27
    return a,zr,lambda x,z: a-max(abs(x),z-zr)
@DV('v_yose_kaya_4',(5.5,2.8,3.5),'草葺きの寄せ棟の端 幅4m。z=-1 で v_kaya_4 に続き、+z 側の壁の芯は z=1。妻壁は要らない',(),'thatch')
def _(m):
    W=4; a,zr,f=hipf(W,.46); ov=.46; r=rng(430); th=.30; ub=vn2(430,14.); rafters(m,W,-1,zr if zr>-.9 else -.5,seed=430,collar=False); zr=max(zr,-.98)
    [m.beam((-W/2,.055,1.),(W/2,.055,1.),.16,.11,'greywood')]; [m.tube([(0,a-.05,zr),(x*.5,a*.5-.03,zr+(1.27-zr+0)*.5+0),(x,-ov+.02,1.27+ov)],[.05,.055,.05],8,'bark',rough=.05) for x in(-a-.3,-1.3,-.45,.45,1.3,a+.3)]
    n=26; zs=np.linspace(-1.,1.27+ov,n+1); us=np.linspace(-a-ov,a+ov,33); X,Z=np.meshgrid(us,zs,indexing='ij'); hy=a-np.maximum(np.abs(X),(Z-(1.27-a))); e=np.minimum.reduce([a+ov-np.abs(X),1.27+ov-Z]); nrmk=th*1.38; ez=np.clip((Z+1)/.3,0,1); Yt=hy+.06+nrmk*(1-.10*np.clip(1-e/(a+ov),0,1))+.045*ub(X,Z)*ez-.12*np.clip(1-e/.16,0,1); Yb=hy+.02
    from scipy.ndimage import gaussian_filter1d as g1; Yt2=.5*Yt+.25*np.roll(Yt,1,0)+.25*np.roll(Yt,-1,0); Yt2[[0,-1]]=Yt[[0,-1]]; Yt=Yt2; nz=n+1; T_=np.stack([X,Yt,Z],-1).reshape(-1,3); B_=np.stack([X,Yb,Z],-1).reshape(-1,3); o=len(T_); F=[]
    for i in range(32):
        for j in range(n): p=i*nz+j; F+=[(p,p+1,p+nz+1),(p,p+nz+1,p+nz),(o+p,o+p+nz+1,o+p+1),(o+p,o+p+nz,o+p+nz+1)]
    for j in range(n):
        for i,s in((0,1),(32,-1)): p=i*nz+j; q=[(p,o+p,o+p+1),(p,o+p+1,p+1)]; F+=[t[::s] for t in q]
    for i in range(32): p=i*nz+n; F+=[(p,o+p,o+p+nz),(p,o+p+nz,p+nz)]
    m.add(np.vstack([T_,B_]),F,'thatch'); y=a+th*1.32; m.tube([(0,y,-1),(0,y+.01,(zr-1)/2),(0,y-.03,zr+.10),(0,y-.30,zr+.35)],[.13,.13,.12,.05],9,'thatch',rough=.05,flat=.75,up=(0,1,0))
    for k in range(70): s=k%3; t=r.uniform(-1,1); p=A([(-1 if s==0 else 1)*(a+ov-.02),0,r.uniform(-.95,1.6)]) if s<2 else A([t*(a+ov-.05),0,1.27+ov-.02]); p[1]=-ov+.05+r.uniform(0,.28); d=A([np.sign(p[0]),0,0]) if s<2 else A([0,0,1.]); m.tube([p-d*.05,p+d*r.uniform(.03,.09)+[0,-r.uniform(.05,.14),0]],[.010,.002],3,'thatch',cap=False)
    for q in(.55,1.25,1.95): h=a-q; m.tube([(-q,h+.06+nrmk+.012,-1.),(-q,h+.06+nrmk+.012,1.27-a+q),(q,h+.06+nrmk+.012,1.27-a+q),(q,h+.06+nrmk+.012,-1.)],.013,5,'bark'); 
    return m,dict(aod=1.,rays=26,ang=62)
@DV('v_yose_ishiban_4',(5.4,2.6,3.4),'石板葺きの寄せ棟の端 幅4m。z=-1 で v_ishiban_4 に続き、+z 側の壁の芯は z=1',(),'slate_one')
def _(m):
    W=4; a=RY(W); ov=.34; r=rng(431); zr=1.27-a; H_=(a+ov)*1.4142; rafters(m,W,-1,-.5,mat='greywood',seed=431,collar=False,ov=.30); m.beam((-W/2,.055,1.),(W/2,.055,1.),.16,.11,'greywood'); [m.beam((0,a-.06,max(zr,-1)),(x,-.28,1.27+.28*(abs(x)<2) +.28*(abs(x)>=2)),.09,.10,'greywood') for x in(-a-.28,-1.2,0,1.2,a+.28)]
    def slope(fr,span):   # fr=面の座標（x 横, y 上, 原点は軒の中央）
        with m.push(fr):
            q=0; row=0
            while q<H_-.1:
                e=.46-.16*(q/H_); x0,x1=span(q),span(q)
                lo,hi=x0; x=lo-(.25 if row%2 else 0)
                while x<hi-.01:
                    w=(.60-.26*(q/H_))*r.uniform(.8,1.2); b=min(x+w,hi); c=max(x,lo); x+=w
                    if b-c<.06: continue
                    L2=e+.16; l1,h1=span(min(H_,q+L2)); V=[(c+.004,q,.055),(b-.004,q,.055),(min(b-.004,max(h1,c+.02)),q+L2,.030),(max(c+.004,min(l1,b-.02)),q+L2,.030)]; V+=[(X,Y,Z-.022) for X,Y,Z in V]; m.add(V,[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'slate_one')
                q+=e; row+=1
            m.add([(span(0)[0],0,.012),(span(0)[1],0,.012),(span(H_)[1],H_,.012),(span(H_)[0],H_,.012)],[(0,2,1),(0,3,2)],'greywood',g=0); m.add([(span(0)[0],0,.012),(span(0)[1],0,.012),(span(H_)[1],H_,.012),(span(H_)[0],H_,.012)],[(0,1,2),(0,2,3)],'greywood',g=0)
    c=.7071; slope(frame((0,-ov+.05,1.27+ov),(1,0,0),(0,1,-1)),lambda q: (-(a+ov)+q*c,(a+ov)-q*c)); L0=1.27+ov+1.
    slope(frame((a+ov,-ov+.05,0),(0,0,-1),(-1,1,0)),lambda q: (-(1.27+ov)+q*c if -(1.27+ov)+q*c<1 else .999,1.)); slope(frame((-a-ov,-ov+.05,0),(0,0,1),(1,1,0)),lambda q: (-1.,min(1.27+ov,1.27+ov-q*c) if 1.27+ov-q*c>-1 else -.999))
    for s in(-1,1):
        k=9
        for i in range(k): t0,t1=i/k,(i+1)/k; p=lambda t: A([s*(a+ov)*(1-t),-ov+.14+(a+ov)*t,1.27+ov-(a+ov)*t]); m.beam(p(t0)+[0,0,0],p(t1)+[0,0,0],.26,.05,'stone',ch=.012,j=.008) if p(t1)[2]>-1.02 else None
    return m,dict(aod=1.,rays=26)
# 張り出し
def braces(m,xs,d,mat='greywood'):
    """持ち送り。床梁の先が壁から出て、斜めの腕木が受ける"""
    for x in xs: m.beam((x,-.13,-.75),(x,-.13,d+.10),.15,.20,mat,ch=.014,j=.008); q=[(0,-.95),(.07,-.90),(.12,-.60),(.28,-.36),(d-.05,-.27),(d-.05,-.23),(0,-.23)]; m.push(Tr(x,0,.24),Ry(-pi/2)); m.ext(A(q),(),-.06,.06,mat,bev=.012); m.S.pop()
def framed(m,L_,H,seed,ops=(),zf=0.,posts=None):
    """木の骨組みに塗り壁。骨の間に漆喰の面が少し引っ込む"""
    r=rng(seed); posts=posts or list(np.linspace(-L_/2+.07,L_/2-.07,int(round(L_/.75))+1)); [m.box((x,H/2,zf),(.068,H/2,.075),'greywood',ch=.010,j=.007,seed=int(x*9)+seed) for x in posts]; [m.box((0,y,zf),(L_/2,.070,.078),'greywood',ch=.010,j=.006,seed=int(y*9)) for y in(.07,H-.07)]; m.box((0,H*.40,zf),(L_/2,.055,.066),'greywood',ch=.008,j=.005)
    [m.beam((posts[i]+.05,.14 if s>0 else H*.38,zf),(posts[i+1]-.05,H*.36 if s>0 else .14,zf),.055,.10,'greywood',up=(0,0,1),j=.004) for i,s in((0,1),(len(posts)-2,-1))]
    for s in(0,1):
        with m.push(Ry(pi*s)): vface(m,L_,lambda x: H,[(-o[1],-o[0],o[2],o[3]) if s else o for o in ops],lambda x,y: .40+.85*vn2(seed+s,12.)(x,y),seed+s*3,0.,zf=.028+(-zf if s else zf),plas='v_plaster' if s else 'v_plaster2',amp=.0,stone='v_plaster',th=.022,ends=False,dens=120)
    [winframe(m,o,z=zf+.02,bars=(1,2)) for o in ops]
@DV('v_jut_4',(4.7,2.5,1.4),'二階が路地へ張り出す壁 幅4m（0.75m出る）。y=2.5・妻の壁の芯に置く。持ち送りの梁四本、木組みに塗り壁。妻の三角と屋根は 0.75m 前へ（v_kaya_4_short）',[B(0,.75,2.27,.12,2.5,-.05)],'timber_grey',plat=[P(0,.35,2.1,.42,.0)])
def _(m):
    W=(-.40,.40,1.02,1.78); braces(m,(-2.05,-.70,.70,2.05),.75); m.push(Tr(0,0,.75)); framed(m,4.54,2.5,440,[W],posts=[-2.20,-1.34,-.47,.47,1.34,2.20]); m.S.pop(); [m.push(Tr(s*2.20,0,.37),Ry(s*pi/2)) and (framed(m,.74,2.5,443+s,posts=[-.30,.30]),m.S.pop()) for s in(-1,1)]; [m.box((-2.1+.21*i,-.018,.36),(.102,.018,.44),'greywood',ch=.003,j=.004) for i in range(21)]; return m,VK
@DV('v_jut_box_2',(2.3,3.3,1.4),'壁から張り出した小部屋 幅2m（0.75m出る）。y=2.5・壁の芯に置く。片流れの石板の小屋根つき',[B(0,.75,1.05,.12,2.3,-.05)],'timber_grey',plat=[P(0,.35,.9,.42,.0)])
def _(m):
    W=(-.50,.50,.95,1.70); braces(m,(-.80,.80),.75); m.push(Tr(0,0,.75)); framed(m,2.1,2.2,446,[W],posts=[-.98,-.57,.57,.98]); m.S.pop(); [m.push(Tr(s*.98,0,.37),Ry(s*pi/2)) and (framed(m,.74,2.2,448+s,posts=[-.30,.30]),m.S.pop()) for s in(-1,1)]; [m.box((-.94+.21*i,-.018,.36),(.102,.018,.44),'greywood',ch=.003,j=.004) for i in range(10)]
    r=rng(450); a=math.radians(32); m.push(Tr(0,2.95,.10),Rx(a)); [m.box((0,-.01,.12+.24*k),(1.18,.011,.105),'greywood',j=.004) for k in range(6)]
    for i,z in enumerate((1.30,.98,.68,.40,.14)):
        x=-1.2-(.2 if i%2 else 0)
        while x<1.19: w=r.uniform(.30,.48); c,b=max(x,-1.2),min(x+w,1.2); x+=w; m.push(Tr((c+b)/2,.045,z-.10),Rx(.085)); m.box((0,0,0),((b-c)/2-.004,.011,.24),'slate_one',ch=.006,j=.008) if b-c>.05 else None; m.S.pop()
    m.S.pop(); return m,VK
def _(m): rafters(m,4,-.5,.5,seed=455); thatch(m,4,455,z0=-.5,z1=.5,end=1); return m,dict(aod=1.,rays=26,ang=62)
DV('v_kaya_4_short',(5.5,2.8,1.),'草葺きの屋根 幅4m・長さ1m（端）。張り出しの上に。+z が妻',(),'thatch')(_)
# 屋根が落ちて、梁と束だけ
def hari(m,W,seed,fall=0,burn=0):
    r=rng(seed); a=RY(W); mt='tarwood' if burn else 'greywood'; [m.beam((s*(W/2-.02),.055,-1),(s*(W/2-.02),.055,1),.16,.11,mt,ch=.008) for s in(-1,1)]
    for k,z in enumerate((-.55,.55)):
        if fall and k: m.beam((-W/2,.18,z),(-.2,.05,z),.18,.22,mt,ch=.012,j=.012); splint(m,(-.2,.05,z),(1,-.1,0),.09,.35,r,6,mt); m.beam((.6,-2.2,z+.3),(W/2+.02,.12,z),.17,.21,mt,ch=.012,j=.012); continue
        m.beam((-W/2-.35,.20,z),(W/2+.35,.20+r.uniform(-.03,.03),z),.18,.22,mt,ch=.012,j=.012); m.beam((0,.30,z),(0,a-.12,z),.14,.14,mt,ch=.01,j=.008); [m.beam((s*.08,.75,z),(s*W*.24,a*.50-.05,z),.09,.10,mt) for s in(-1,1)]; [m.beam((s*(a+.1),.05,z),(s*.05,a-.08,z),.13,.15,mt,ch=.01,j=.01) for s in((-1,1) if k==0 else (-1,))]
    m.beam((0,a-.02,-1.),(0,a-.02,.75 if not fall else -.1),.13,.15,mt,ch=.01,j=.01); splint(m,(0,a-.02,.75 if not fall else -.1),(0,0,1),.07,.25,r,5,mt); [m.tube([(s*a*u,a*(1-u)+.10,-1.),(s*a*u,a*(1-u)+.10,r.uniform(-.2,.9))],.035,7,'bark' if not burn else 'tarwood',rough=.08) for s,u in((-1,.35),(-1,.75),(1,.55))]; [m.tube([(s*a*u,a*(1-u)+.14,z),(s*(a*u+.12),a*(1-u)+.02,z+.05)],[.05,.01],5,'thatch') for s,u,z in((-1,.35,-.8),(-1,.36,-.5),(-1,.75,-.6),(1,.55,-.9))]
for W_ in(3,4,5):
    def _(m,W=W_): hari(m,W,460+W); return m,dict(aod=.9,rays=26)
    DRf(f'v_hari_{W_}',W_,f'屋根が落ち、梁・束・棟木だけ残った小屋組み 幅{W_}m・長さ2m',_)
def _(m): hari(m,4,465,1); return m,dict(aod=.9,rays=26,ground=-2.5)
DRf('v_hari_4_fall',4,'梁も一本折れて床へ落ちた小屋組み 幅4m・長さ2m',_)
def _(m): hari(m,4,466,0,1); return m,dict(aod=.9,rays=26)
DRf('v_hari_4_burn',4,'焼けた小屋組み 幅4m・長さ2m',_)
# 直角でない取り合い。壁の芯どうしの曲がり th 度。原点は芯の交点、二枚の壁は -x 側と、th だけ曲がった +x 側へ延びる。外は +z
def bendpost(m,H,base,seed,th):
    r=rng(seed); y=base; k=0; t=math.radians(th)
    while y<H-.02:
        h=r.uniform(.22,.36); h=H-y if y+h>H-.14 else h; l,q=(.44,.28) if k%2 else (.28,.44); f=VT/2+.032*r.uniform(.6,1.2); g=f*math.tan(t/2); c,s=math.cos(t),math.sin(t); R_=lambda x,z: (x*c+z*s,-x*s+z*c); P=[(-l,f),(-l,-f),(-g,-f),R_(q,-f),R_(q,f),(g,f)]; m.push(Tr(0,y+h/2,0),Rx(-pi/2)); m.ext(A([(x,-z) for x,z in P]),(),-h/2+.005,h/2-.005,'stone',bev=.018,bb=.018); m.S.pop(); y+=h; k+=1
for t_ in(15,30):
    for up_ in(0,1):
        def _(m,t=t_,u=up_): bendpost(m,VH,0. if u else -1.,500+t+u,t); return m,VK
        DV(f'v_post_{t_}'+('_up' if up_ else ''),(.95,2.5,.75),f'壁の芯が{t_}度曲がる所の角柱'+('（二階）' if up_ else '')+'。-x の壁に続けて、+x の壁を a=+%.3f 回して置く'%math.radians(t_),[B(0,0,.32,.30,2.5)],'stone')(_)
    for W_ in(2.,3.):
        def _(m,t=t_,W=W_):
            t_=math.radians(t); d=.05; n=int(W/d); k=max(4,int(W*t_/.07)); Rr=np.linspace(0,W,n+1); An=np.linspace(0,t_,k+1); V=[];U=[]
            for R_ in Rr:
                for q in An: x,z=-W/2+R_*math.cos(q),-R_*math.sin(q); u,v=(x+W/2)/2,-z/2+1; h=float(hs('v_flag',u,v)); e=min(1,min(q,t_-q)*R_/.10); V.append((x,.050*(h-.72)-(.012 if h<.18 else 0),z)); U.append((u,v))
            F=[f for i in range(n) for j in range(k) for p in(i*(k+1)+j,) for f in((p,p+k+1,p+k+2),(p,p+k+2,p+1))]; V=A(V); c=np.cross(V[F[-1][1]]-V[F[-1][0]],V[F[-1][2]]-V[F[-1][0]])[1]; F=A(F) if c>0 else A(F)[:,::-1]; v,f,_=deci(V,F,None,int(W*W*t_*.5*500)+80); raw(m,'v_flag',v,f,np.stack([(v[:,0]+W/2)/2,-v[:,2]/2+1],1),np.tile(A([0,1.,0]),(len(v),1))); r=rng(int(W*10)+t); m.push(Tr(-W/2,0,0),Ry(t_/2)); m.box((W+.07,-.03,0),(.09,.12,W*math.sin(t_/2)-.01),'stone',ch=.022,j=.012); m.S.pop(); return m,dict(aod=.35)
        DV(f'v_lane_{int(W_)}_bend{t_}',(W_+.2,.2,round(W_*math.sin(math.radians(t_)),2)),f'路地が{t_}度曲がる所の三角の敷石 幅{int(W_)}m。z=0 の辺に手前の路地が付き、-x の角を軸に、先の路地は a=+{math.radians(t_):.3f}',(),'v_flag')(_)
    for H_,nm_ in((1.,'1'),(2.,'2'),(3.5,'35')):
        def _(m,H=H_,t=t_):
            r=rng(int(H*10)+t); y=-1.2; k=0; t2=math.radians(t); c,s=math.cos(t2),math.sin(t2); b=.10
            while y<H-.12:
                h=r.uniform(.30,.48); h=H-.115-y if y+h>H-.30 else h; o=max(y+h/2,-.3)*b; l,q=(.55,.30) if k%2 else (.30,.55); f=.045; g=f*math.tan(t2/2); R_=lambda x,z: (x*c+z*s,-x*s+z*c); P=[(-l,f),(-l,-.40),(0,-.42),R_(q,-.40),R_(q,f),(g,f)]; m.push(Tr(-math.sin(t2/2)*0,y+h/2,-o),Rx(-pi/2)); m.ext(A([(x,-z) for x,z in P]),(),-h/2+.006,h/2-.006,'stone',bev=.026,bb=.02); m.S.pop(); y+=h; k+=1
            m.box((0,H-.055,-.19-H*b),(.36,.062,.25),'stone',ch=.02,j=.01,ry=t2/2); return m,VK
        DV(f'v_ishi_{nm_}_bend{t_}',(1.1,H_,.6),f'石垣が{t_}度外へ曲がる所の角石 高さ{H_}m。-x の石垣に続け、+x の石垣を a=+{math.radians(t_):.3f} 回して置く',[B(0,-.25,.4,.3,H_)],'stone')(_)
# 石の塔屋。5m角・高さ10m。中の階段で屋上へ。中心が原点、戸口は +z
TP=[]; _I,_w,_n,_r=1.65,.85,9,.2333; _y=0.
for _k in range(4):   # 登れる面。一周8.4m
    _a=-_k*pi/2; _x=_I-_w/2; TP+=[P(round(_x*math.cos(_a),3),round(-_x*math.sin(_a),3),_w/2,_I-_w,_y,round(_y+_n*_r,2),_a)]; _z=-_I+_w/2; TP+=[P(round(_x*math.cos(_a)+_z*math.sin(_a),3),round(-_x*math.sin(_a)+_z*math.cos(_a),3),_w/2,_w/2,round(_y+_n*_r,2),None,0)]; _y+=_n*_r
@DV('v_tower',(5.4,10.4,5.4),'石の塔屋 5m角・高さ10.4m。戸口は +z。中の石段を一周して屋上（床 y=8.4、胸壁つき）へ出る。海の側の胸壁が欠ける',[B(s*2.1,0,.42,2.5,9.6) for s in(-1,1)]+[B(0,-2.1,2.5,.42,9.6),B(-1.5,2.1,1.0,.42,9.6),B(1.5,2.1,1.0,.42,9.6),B(0,2.1,.5,.42,9.6,2.1)],plat=TP+[P(-.42,.0,1.25,1.7,8.4),P(1.25,1.25,.4,.42,8.4)],light=[0,9.2,0])
def _(m):
    t=.84; hz=2.5
    for i in range(4):
        with m.push(Ry(i*pi/2)):
            ops=[(-.5,.5,0,2.05)] if i==0 else []; ops+=[(-.13,.13,3.2+.9*(i%3),4.05+.9*(i%3)),(-.13+.6*(i%2),.13+.6*(i%2),6.4-.5*i,7.2-.5*i)]; top=(lambda x: 8.45) ; n0=len(m.X)
            vface(m,5.0,top,ops,(lambda x,y,i=i: -.10+.95*vn2(530+i,7.)(x,y)-.5*(y<1.2)),530+i,-1.5,tile=3.,amp=.11,zf=hz,dens=170,bulge=.03,ends=False,d=.085)
            for k in range(n0,len(m.X)): nm,P_,N_,T_,U_=m.X[k]; q=P_@np.linalg.inv(m.S[-1])[:3,:3].T; q[:,2]-=np.maximum(0,2.4-np.maximum(q[:,1],-1))*-.07; m.X[k]=(nm,q@m.S[-1][:3,:3].T,N_,T_,U_)
            m.push(Tr(0,0,0),Ry(pi)); vface(m,3.32,lambda x: 8.3,[(-o[1],-o[0],o[2],o[3]) for o in ops],lambda x,y,i=i: .1+.8*vn2(550+i,10.)(x,y),550+i,-.1,zf=-1.66,amp=.05,dens=70,bulge=.02,ends=False,d=.09); m.S.pop()
            m.push(Tr(0,0,2.08)); [jambs(m,o,560+i*5+k,t=t+.02,lintel='stone',sill=o[2]>.3) for k,o in enumerate(ops)]; m.S.pop(); r=rng(570+i)
            course(m,-2.62,2.62,8.42,2.5,.24,.14,seg=.9); X=-2.45
            for k in range(6): x=-2.1+.84*k; h=(.95 if k%2==0 else .45) if not(i==1 and k in(2,3,4)) else .15; [m.box((x,8.54+h/2*0+.24*q+.12,2.32),(.415,.118,.21),'stone',ch=.02,j=.014,seed=k*3+q+i) for q in range(int(h/.24))]
            y=-1.5; k=0
            while y<8.3: h=r.uniform(.34,.52); a,b=(.46,.30) if k%2 else (.30,.46); g=max(0,2.4-max(y,-1))*.07; m.box((2.54-a/2+g,y+h/2,2.54-b/2+g),(a/2,h/2-.006,b/2),'stone',ch=.026,j=.014,seed=k+i*31); y+=h; k+=1
    r=rng(520); I=1.65; w=.85; y=0; n=9; rise=.2333; run=(2*I-2*w)/n
    for k in range(4):
        with m.push(Ry(-k*pi/2)):
            for i in range(n): m.box((I-w/2+.03,y+rise*(i+1)-.13,I-w-run*(i+.5)),(w/2+.05,.13,run/2+.025),'stone',ch=.016,j=.008,seed=k*11+i)
            [m.box((I-w/2+q*w/4,y+rise*n-.10,-I+w/2-.03),(w/4+.02,.10,w/2+.03),'stone',ch=.014,j=.007) for q in(-1,1)]
        y+=rise*n
    [m.beam((-1.75,8.17,z),(.80,8.17,z),.16,.20,'greywood',ch=.01) for z in(-1.2,-.3,.6,1.4)]; [m.box((-1.62+.21*i,8.36,0),(.10,.035,1.72),'greywood',ch=.005,j=.005) for i in range(12)]; m.box((1.25,8.34,1.25),(.42,.05,.42),'greywood'); m.box((0,-.05,0),(1.7,.06,1.7),'stone',ch=.02); m.beam((.80,8.4,.82),(1.66,8.4,.82),.08,.08,'greywood'); return m,dict(aod=1.4,rays=26)
@DV('v_tower_roof',(6.2,4.2,6.2),'塔屋の石板の四角錐の屋根。塔の胸壁の上（y=9.6）に。片側が抜けて骨が見える',(),'slate_one')
def _(m):
    r=rng(580); a=2.9; H=3.6; sl=math.hypot(a,H); [m.beam((sx*2.2,-.9,sz*2.2),(sx*2.2,.1,sz*2.2),.18,.18,'greywood') for sx in(-1,1) for sz in(-1,1)]; [m.beam((sx*2.75,.0,sz*2.75),(0,H-.05,0),.14,.16,'greywood') for sx in(-1,1) for sz in(-1,1)]
    for i in range(4):
        with m.push(Ry(i*pi/2)):
            m.beam((-2.3,.08,2.2),(2.3,.08,2.2),.16,.16,'greywood'); [m.beam((x,.06,2.6),(x*.15,H*.85,.40),.09,.11,'greywood') for x in(-1.5,-.5,.5,1.5)]; q=vn2(580+i,16.)
            with m.push(frame((0,.02,a),(1,0,0),(0,H,-a))):
                y=0; row=0
                while y<sl-.15:
                    e=.46-.18*(y/sl); hw=a*(1-y/sl); hw2=a*max(0,1-(y+e+.16)/sl); x=-hw-(.25 if row%2 else 0)
                    if row%2==0: m.box((0,y+.12,.0),(hw*.98,.09,.010),'greywood',j=.004)
                    while x<hw-.01:
                        w=(.60-.26*(y/sl))*r.uniform(.8,1.2); c,b=max(x,-hw),min(x+w,hw); x+=w
                        if b-c<.06 or (i==1 and L((c+b)/2/1.5,(y-sl*.38)/(sl*.32))<1+.35*float(q(c*2,y))): continue
                        L2=e+.16; V=[(c+.004,y,.060),(b-.004,y,.060),(min(b-.004,max(hw2,c+.02)),y+L2,.030),(max(c+.004,min(-hw2,b-.02)),y+L2,.030)]; V+=[(X,Y,Z-.022) for X,Y,Z in V]; m.add(V,[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'slate_one')
                    y+=e; row+=1
            for k in range(9): t0,t1=k/9,(k+1)/9; p=lambda t: A([a*(1-t),.10+H*t,a*(1-t)]); m.beam(p(t0),p(t1),.24,.045,'stone',ch=.01,j=.006)
    m.tube([(0,H-.1,0),(0,H+.55,0)],[.09,.03],8,'iron'); return m,dict(aod=1.,rays=26)
# 帆柱を立てた見張り櫓
@DV('v_mast_tower',(11,22.5,11),'村のどこからも見える見張り櫓。沈んだ船の帆柱を立て、綱で四方に張る。高さ22.5m。中ほど（y=6）に木組みの台と小屋、上（y=16）に見張り籠。梯子は柱に打った桟',[C(0,0,.42,22)]+[C(sx*1.7,sz*1.7,.16,6) for sx in(-1,1) for sz in(-1,1)]+[C(math.cos(a)*5.2,math.sin(a)*5.2,.3,.8) for a in(.5,1.75,3.6,4.9)],'timber_tar',plat=[P(0,0,1.95,1.95,6.05)],light=[0,17.1,0])
def _(m):
    r=rng(590); m.tube([(0,-1.5,0),(0,3,0),(.02,9.4,0)],[.36,.34,.28],16,'tarwood',rough=.02); m.tube([(.34,8.2,0),(.33,14,.02),(.30,18.2,0)],[.22,.19,.15],13,'tarwood',rough=.02); m.tube([(.12,17.2,0),(.10,20,.0),(.12,22.4,.02)],[.10,.08,.045],10,'greywood',rough=.03)
    for y,R in((1.2,.35),(3.5,.335),(5.6,.32),(8.3,.30),(9.1,.29)): m.lathe([(R,y-.05),(R+.018,y-.045),(R+.018,y+.045),(R,y+.05)],16,'iron')
    [m.tube([(math.cos(a)*.47+.16,y+.03*a/6.28,math.sin(a)*.34) for a in np.linspace(0,6.28*4,34)],.026,6,'thatch') for y in(8.35,8.95)]; [m.tube([(math.cos(a)*.25+.2,y+.03*a/6.28,math.sin(a)*.2) for a in np.linspace(0,6.28*3,24)],.020,5,'thatch') for y in(17.3,17.9)]
    # 下の木組み
    for sx in(-1,1):
        for sz in(-1,1): m.beam((sx*2.05,-.8,sz*2.05),(sx*1.65,5.9,sz*1.65),.24,.24,'tarwood',ch=.02,j=.012)
    for y,q in((1.6,1.94),(3.7,1.80),(5.75,1.68)):
        for i in range(4):
            with m.push(Ry(i*pi/2)): m.beam((-q-.2,y,q),(q+.2,y,q),.16,.20,'tarwood',ch=.012,j=.01)
    for i in range(4):
        with m.push(Ry(i*pi/2)): m.beam((-1.9,1.75,1.93),(1.72,3.6,1.82),.12,.14,'greywood',j=.008); m.beam((1.8,3.85,1.80),(-1.6,5.6,1.70),.12,.14,'greywood',j=.008); [m.beam((-1.6+.8*k,5.88,-1.95),(-1.6+.8*k,5.88,1.95),.12,.14,'greywood') for k in range(5) if i==0]
    for i in range(19):
        x=-1.89+.21*i
        for z0,z1 in(((-1.95,-.42),(.42,1.95)) if abs(x)<.45 else ((-1.95+r.uniform(-.05,.05),1.95+r.uniform(-.05,.05)),)): m.box((x,6.02,(z0+z1)/2),(.100,.025,(z1-z0)/2),'greywood',ch=.005,j=.006,seed=i)
    for i in range(4):
        with m.push(Ry(i*pi/2)):
            [m.beam((x,5.95,1.88),(x,7.0,1.88),.08,.08,'greywood',ch=.006) for x in(-1.88,-.9,0,.9)]; m.tube([(-1.95,7.0,1.88),(1.95,6.98,1.88)],.042,8,'greywood',rough=.04) if i!=2 else m.tube([(-1.95,7.0,1.88),(-.7,6.9,1.88)],.042,8,'greywood'); m.tube([(-1.95,6.5,1.88),(1.95,6.5,1.88)],.024,6,'thatch')
    # 台の上の小屋
    m.push(Tr(-1.05,6.05,-1.05)); [m.box((-.70+.20*i,.90,-.75),(.095,.90,.012),'greywood',ch=.004,j=.006) for i in range(8)]; [m.push(Ry(pi/2)) and (m.box((-.70+.20*i,.90,-.80),(.095,.90,.012),'greywood',ch=.004,j=.006),m.S.pop()) for i in range(8)]; m.push(Tr(0,1.92,0),Rx(.14),Rz(.10)); [m.box((-.88+.22*i,0,0),(.115,.012,.98),'tarwood',ch=.004,j=.006) for i in range(9)]; m.S.pop(); [m.beam((x,0,z),(x,1.85,z),.08,.08,'greywood') for x,z in((-.8,-.75),(.80,-.75),(-.8,.75),(.8,.75))]; m.S.pop()
    # 梯子の桟
    [m.tube([(-.30-.0,y,.38-.012*y*.3),(.30,y,.38-.012*y*.3)],.022,7,'greywood') for y in np.arange(.4,6.0,.36)]; [m.tube([(.10,y,.27),(.56,y,.27)],.018,6,'greywood') for y in np.arange(9.2,16.,.38)]; [m.tube([(-.28,y,.33),(.28,y,.33)],.020,6,'greywood') for y in np.arange(6.4,9.1,.36)]
    # 見張り籠
    y=16.0; m.push(Tr(.31,y,0)); n=14; m.lathe([(0,-.02),(.62,-.02),(.62,.03),(0,.03)],n,'greywood'); [m.push(Ry(2*pi*i/n)) and (m.add([(-.125,.0,.60),(.125,.0,.60),(.155,1.05,.74),(-.155,1.05,.74),(-.12,.0,.575),(.12,.0,.575),(.15,1.05,.715),(-.15,1.05,.715)],[(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0)],'tarwood' if i%4 else 'greywood',g=1),m.S.pop()) for i in range(n) if i!=9]; [m.lathe([(R,h-.03),(R+.014,h-.028),(R+.014,h+.028),(R,h+.03)],n*2,'iron') for R,h in((.625,.15),(.735,.95))]; [m.beam((math.cos(a)*.16,-.75,math.sin(a)*.16),(math.cos(a)*.56,-.04,math.sin(a)*.56),.08,.09,'tarwood') for a in np.arange(6)/6*2*pi]; m.S.pop()
    # 帆桁と、裂けた帆の名残り
    m.tube([(-2.6,12.9,.42),(.32,13.1,.34),(2.9,12.7,.40)],[.07,.12,.06],9,'greywood',rough=.04); [m.tube([(.33,13.1+.05*k,.1),(.55,13.05,.32),(.33,13.0,.48),(.12,13.05,.30),(.33,13.1+.05*k,.1)],.018,5,'thatch') for k in range(3)]; m.sheet(lambda u,v: A([.7+1.9*u,12.95-.12*u-1.9*v*(1-.35*u),.46+.22*math.sin(v*4+u*3)*v+.06*math.sin(u*17)]),12,12,'linen',.012,lambda u,v: v<.55+.42*math.sin(u*9+1) and not((u-.4)**2+(v-.3)**2<.012)); m.sheet(lambda u,v: A([.10+1.5*u,22.15-.55*v-.25*u*u,.05+.16*math.sin(u*7+v)*u]),12,5,'dyed',.008,lambda u,v: u<.8+.2*math.sin(v*17))
    # 張り綱と、地に打った石の重し
    for a,y in((.5,12.6),(1.75,8.8),(3.6,12.6),(4.9,8.8),(2.7,17.0),(5.8,17.0)):
        p=A([.25,y,0]); q=A([math.cos(a)*5.2,.30,math.sin(a)*5.2]); t=np.linspace(0,1,9)[:,None]; g=p+(q-p)*t; g[:,1]-=.30*4*(t*(1-t))[:,0]; m.tube(g,.024,6,'thatch',rough=.03); d=(q-p)/np.linalg.norm(q-p); [m.tube([q-d*(.55+.22*k)+A([.05*math.cos(b),0,.05*math.sin(b)]) for b in np.arange(8)/8*2*pi],.018,4,'thatch',closed=True) for k in range(3)]; m.tube([q+[0,-1.,0],q+[0,.35,0]],[.12,.10],9,'tarwood',rough=.06,seed=int(a*9)); [ (m.push(Tr(q[0]+math.cos(b)*.32,-.08,q[2]+math.sin(b)*.32),Ry(b*2)),m.scan('mossrock' if k%2 else 'greyrock',(.50,.34,.42),sel=k,near=1),m.S.pop()) for k,b in enumerate(np.arange(5)*1.26+a)]
    m.push(Tr(1.05,7.75,1.05)); m.beam((-.75,.0,-.75),(.35,.25,.35),.10,.11,'greywood'); m.push(Tr(.30,-.42,.30)); m.lathe([(.19,0),(.20,.015),(.175,.05),(.145,.13),(.13,.24),(.10,.32),(.04,.37),(0,.375)],20,'bronze'); m.lathe([(0,.33),(.09,.28),(.12,.12),(.17,0),(.19,0)],20,'bronze'); m.tube([(0,.36,0),(0,.62,0)],.012,6,'iron'); m.tube([(0,.3,0),(0,-.05,0),(.02,-.9,0)],[.01,.022,.008],6,'thatch'); m.S.pop(); m.S.pop(); return m,dict(aod=1.6,rays=26)
# ───────── 忘れ村の家々（作った順）。外の寸法。原点は家の真ん中・床の高さ ─────────
def drip(m,x,y,w,l,seed,mat='dyed'):
    """垂れて染みた色。上が広く、下へ細く千切れる"""
    b_=vn2(seed,30.); z=VT/2+.026
    film(m,lambda u,v: ((x+u,y-v,z),(0,0,1.)),lambda u,v: 1-abs(u/(w*(.5+.30*float(b_(u*3,v))))*(1+v/l*1.1))-max(0,v-l*(.55+.45*math.sin(u*37+seed)**2))/(.2*l)+.35*float(b_(u*4,v*1.5)),-w*.75,w*.75,0,l,mat,.004,.035,.22,.012)
def shedroof(m,xl,xh,yl,k,z0,z1,seed,ov=.34,holes=(),patch=(),sag=.05,course=.25):
    """片流れの板葺き。xl が低い軒、xh が高い軒。yl は低い壁の上、k は勾配。板は一枚ずつ長さも反りも違い、欠けた所から中が見える"""
    r=rng(seed); d=1 if xl>xh else -1; X0,X1=xl+d*ov,xh-d*ov; n=int(abs(X1-X0)*math.sqrt(1+k*k)/course); a_=vn2(seed,6.); Y=lambda x,z: yl+(xl-x)*d*k+.02-sag*math.sin(pi*min(1,max(0,(z-z0)/(z1-z0))))*math.sin(pi*min(1,max(0,(x-X0)/(X1-X0))))+.018*float(a_(x,z)); nn=A([d*k,1,0])/math.sqrt(1+k*k)
    for x in(xl-d*.27,(xl+xh)/2,xh+d*.27): m.tube([(x,Y(x,z)-.20,z) for z in(z0-.12,(z0+z1)/2,z1+.12)],.075,6,'bark',rough=.07,seed=int(x*9))
    for i,z in enumerate(np.arange(z0+.18,z1,.56)): m.tube([(x,Y(x,z)-.09,z+.02*math.sin(i*3)) for x in(X0,(X0+X1)/2,X1)],[.050,.056,.046],5,'bark',rough=.06,seed=i+seed)
    for i in range(n):
        u0=i/n; z=z0-.20; xa=X0+(X1-X0)*u0; xb=X0+(X1-X0)*min(1,(i+1.45)/n)
        while z<z1+.18:
            w=min(r.uniform(.7,1.7),z1+.20-z); w=z1+.20-z if z1+.20-z-w<.35 else w; zc=z+w/2; xm=(xa+xb)/2
            if not any(((xm-hx)/hw)**2+((zc-hz)/hl)**2<1 for hx,hz,hw,hl in holes) and r.random()>.015:
                lf=r.uniform(-.004,.008)+(.05 if r.random()<.05 else 0); mt='timber' if any(((xm-hx)/hw)**2+((zc-hz)/hl)**2<1 for hx,hz,hw,hl in patch) else ('greywood','greywood','greywood','tarwood')[int(r.integers(4))]; j=lambda: r.uniform(-.010,.010); q=[]
                for zz in(z+.004,z+w-.004):
                    for x,o in((xa+j(),.034+lf),(xb+j(),.004)): q.append(A([x,Y(x,zz),zz])+nn*(o+j()*.5))
                V=A([*q,*[p-nn*.026 for p in q]]); F=A([(0,1,3),(0,3,2),(4,7,5),(4,6,7),(0,2,6),(0,6,4),(0,5,1),(0,4,5),(2,3,7),(2,7,6)]); c=np.cross(V[1]-V[0],V[3]-V[0])@nn; m.add(V,F if c>0 else F[:,::-1],mt,g=2)
            z+=w
    for x in(X0+(X1-X0)*.22,X0+(X1-X0)*.74): m.tube([(x+.02*math.sin(q),Y(x,q)+.105,q) for q in np.linspace(z0-.05,z1+.05,5)],[.030,.032,.027,.031,.026],5,'bark',rough=.09,seed=int(x*7)+3)
    for i in range(9):
        x=X0+(X1-X0)*(.22,.74)[i%2]+d*.10; z=z0+(z1-z0)*(i+.5)/9+r.uniform(-.1,.1); g=r.uniform(.10,.17); m.push(Tr(x,Y(x,z)+.045,z),Rz(-d*math.atan(k)),Ry(r.uniform(0,6))); pebble_(m,g,g*.55,g*.8,r); m.S.pop()
    return Y
def boardwall(m,x0,x1,yb,yt,z,seed,ops=(),w=.19,mat=('greywood','greywood','greywood','tarwood')):
    """縦板の壁。+z が外。yt(x) は上端。板の間に隙間、裾は不揃い。裏に柱と貫"""
    r=rng(seed); x=x0
    while x<x1-.02:
        b=min(w*r.uniform(.75,1.3),x1-x); b=x1-x if x1-x-b<.07 else b; xc=x+b/2; segs=[(yb-r.uniform(.02,.14),yt(xc)-.01)]
        for o in ops:
            if o[0]-.02<xc<o[1]+.02: segs=[t for a,c in segs for t in((a,min(c,o[2])),(max(a,o[3]),c)) if t[1]-t[0]>.08]
        for a,c in segs:
            if c-a>.05 and r.random()>.03: m.box((xc,(a+c)/2,z+r.uniform(-.004,.012)),(b/2-r.uniform(.002,.007),(c-a)/2,.011),mat[int(r.integers(len(mat)))],j=.004,rz=r.uniform(-.006,.006))
        x+=b
    for x in np.linspace(x0+.06,x1-.06,max(2,int((x1-x0)/1.0)+1)):
        if yt(x)-yb>.1: m.box((x,(yb+yt(x))/2,z-.075),(.055,(yt(x)-yb)/2,.055),'plank',j=.004)
    y=yb+.05
    while y<max(yt(x0),yt(x1))-.2:
        xs=[x for x in np.linspace(x0,x1,41) if yt(x)>y+.08]
        if xs and xs[-1]-xs[0]>.4 and not any(o[2]-.03<y<o[3]+.03 for o in ops): m.box(((xs[0]+xs[-1])/2,y,z-.045),((xs[-1]-xs[0])/2,.045,.025),'plank',j=.004)
        y+=.95
def yarn(m,x,y,z,l,mat,r,n=5):
    """竿に掛けた糸の束"""
    for i in range(n): a=r.uniform(-.035,.035); q=l*r.uniform(.9,1.05); m.tube([(x+a,y-.01,z+.02),(x+a*1.3,y-q*.5,z+.030+.006*i),(x+a*.8,y-q,z+.022),(x+a*.5+.012,y-q*.5,z+.012),(x+a,y-.01,z-.01)],.0085,3,mat,cap=False)
    m.tube([(x-.03,y-l*.42,z+.045),(x+.03,y-l*.43,z+.045)],.012,4,'linen')
def vat(m,x,z_,q,h_,mat,n=12):
    """染め桶・水桶"""
    m.push(Tr(x,0,z_)); m.lathe([(q*.82,-.05),(q,h_),(q*.92,h_),(q*.80,h_*.78),(0,h_*.78)],n,'plank'); m.lathe([(q*.82,h_*.80),(0,h_*.805)],n,mat); [m.tube([(math.cos(a)*q*k,y,math.sin(a)*q*k) for a in np.linspace(0,2*pi,n+1)],.009,3,'iron',cap=False) for y,k in((h_*.18,.86),(h_*.80,.98))]; m.S.pop()
HK=2.5/4.
@DV('v_hata_e',(4,2.5,1.),'3 機を織る女の家・踊り場の側の低い壁 4m。戸口（x=+0.6、戸は v_chichi_ura）、内から塞いだ小窓、木釘に張った糸、軒の下の染め糸、戸の右に織り上がった小さな布（丈0.82m＝父の家のいちばん小さい寝床と同じ）',[B(-.94,0,1.06,VT/2,2.5),B(1.54,0,.46,VT/2,2.5),B(.6,0,.48,VT/2,2.5,1.96)])
def _(m):
    D=(.12,1.08,0,1.96); W_=(-1.52,-.98,1.02,1.56); r=rng(900); z=VT/2; longwall(m,4.,2.5,901,[D,W_],cover(901,60.,.44,1.0,[D,W_],spots=((-.45,1.75,.30,.35,1.2),(-1.75,.75,.35,.30,1.1))),lints=['tar','grey'],inner=((1.2,1.3,.6,.9),)); block(m,(.6,-.055,.06),(.66,.058,VT/2+.16),902)
    [m.box((-1.25+r.uniform(-.02,.02),1.10+.155*i,.02),(.27,.066,.012),('greywood','plank','greywood')[i],rz=r.uniform(-.04,.04),j=.005) for i in range(3)]
    P_=[(-.68,1.86),(-.68,1.52),(-.68,1.18),(-.14,1.70),(-.14,1.36),(-.14,1.02)]; [m.tube([(x,y,z-.02),(x+.006,y+.02,z+.13)],[.011,.009],5,'greywood') for x,y in P_]
    Q=[P_[k] for k in(0,3,1,4,2,5)]; [m.tube([(x0,y0+.01+q,z+.085+.004*k),(x1,y1+.01+q,z+.085+.004*k)],.0055,3,('dyed','linen','dyed')[j_],cap=False) for k,((x0,y0),(x1,y1)) in enumerate(zip(Q[:-1],Q[1:])) for j_,q in enumerate((-.014,.0,.014))]   # 経糸を木釘に張り渡す
    m.tube([(-1.75,2.10,z+.13),(-.9,2.07,z+.14),(-.05,2.09,z+.13)],.017,5,'bark',rough=.08); [m.tube([(x,2.09,z-.02),(x,2.08,z+.15)],.012,5,'greywood') for x in(-1.7,-.12)]
    [yarn(m,x,2.08,z+.13,l,c,r) for x,l,c in((-1.62,.42,'dyed'),(-1.47,.36,'dyed'),(-1.33,.45,'linen'),(-.86,.40,'burlap'))]
    # 織り上がった小さな布。上下を棒に留めて、皺を伸ばす。丈 0.82、幅 0.40
    x0=1.62; y1=1.80; m.tube([(x0-.27,y1+.012,z+.075),(x0+.27,y1+.004,z+.075)],.013,6,'plank'); m.tube([(x0-.26,y1-.832,z+.085),(x0+.26,y1-.840,z+.085)],.015,6,'plank'); m.tube([(x0-.24,y1+.012,z+.075),(x0,y1+.15,z+.03),(x0+.24,y1+.004,z+.075)],.005,3,'thatch'); m.tube([(x0,y1+.15,z-.02),(x0,y1+.155,z+.05)],.008,4,'iron')
    for a,b,mt in((0,.10,'dyed'),(.10,.13,'linen'),(.13,.16,'dyed'),(.16,.84,'linen'),(.84,.87,'dyed'),(.87,.90,'linen'),(.90,1.,'dyed')): m.sheet(lambda u,v,a=a,b=b: A([x0-.20+.40*u,y1-.82*(a+(b-a)*v),z+.088+.006*math.sin(u*11+(a+(b-a)*v)*7)+.010*(a+(b-a)*v)]),6,max(1,int((b-a)*10)),mt,.006)
    [m.tube([(x0-.19+.054*i,y1-.835,z+.095),(x0-.19+.054*i+r.uniform(-.01,.01),y1-.835-r.uniform(.05,.09),z+.098)],.004,3,'linen',cap=False) for i in range(8)]
    drip(m,-1.60,.98,.34,.72,903); drip(m,-1.05,.66,.20,.45,904)
    for x,w in((-.94,2.1),(1.54,.9)): m.push(Tr(x,0,z)); skirt(m,w,int(910+x*9),D_=.42,grass=.6,ends=0); m.S.pop()
    return m,dict(slim=.006,aod=.9,rays=30,tone=stain(4,906,streaks=[(-1.25,.98,.10,.8,.35),(-.3,2.2,.06,.9,.3)]))
@DV('v_hata_s',(4,5.7,1.2),'3 機を織る女の家・南の壁。床から下へ3mは崖に積んだ土台。広場を見下ろす窓を内から塞ぎ、敷石から染めた長い布が下がる。左の角に控え壁',[B(0,0,2.,VT/2,2.5),B(-1.55,.45,.45,.45,-.1,-3.2)])
def _(m):
    W_=(-1.02,-.10,.95,1.78); z=VT/2; r=rng(920); fullgable(m,921,[W_],cover(921,60.,.36,1.15,[W_],spots=((1.2,1.55,.40,.45,1.3),(.55,.75,.35,.25,1.1),(-1.6,2.1,.3,.35,1.))),base=-3.2,prof=lambda x: 2.5,inner=((-1.1,1.3,.8,.9),))
    [m.box((-.56+r.uniform(-.03,.03),1.03+.165*i,-.02),(.50,.066,.013),('greywood','plank','greywood','tarwood','greywood')[i],rz=r.uniform(-.05,.05),j=.006) for i in range(5) if i!=3]; winframe(m,W_,bars=(0,0))
    [block(m,(-1.76+.50*i+r.uniform(-.02,.02),-.10+r.uniform(-.012,.012),z+.045),(.24+r.uniform(-.02,.005),.055,.10),923+i,rx=.05,skip=((2,-1),)) for i in range(8)]   # 土台の見切りの石
    m.sheet(lambda u,v: A([-.80+.42*u+.03*math.sin(v*6),.93-2.55*v,z+.10+.05*v+.030*math.sin(u*9+v*5)+.05*math.sin(v*4)*(u-.3)]),7,16,'dyed',.008,lambda u,v: v<.95+.05*math.sin(u*17)); m.box((-.58,.945,z+.05),(.26,.022,.09),'dyed',j=.01)   # 干したまま残った布
    for s,a in((0,0),(1,pi/2),(-1,-pi/2)):   # 控え壁
        n=1 if s==0 else 2; [m.push(t) for t in((Tr(-1.55,0,z),) if s==0 else (Tr(-1.55+s*.42,0,z+.32),Ry(a)))]; vface(m,.84 if s==0 else .66,lambda x: -.55,(),None,930+s,-3.2,zf=.62 if s==0 else 0.,ends=False,dens=70,amp=.07); [m.S.pop() for _ in range(n)]
    for i in range(4): block(m,(-1.55,-.50+.14*i,z+.55-.15*i),(.45,.075,.17),935+i,skip=((2,-1),))
    [(m.push(Tr(x,y,z+.02),Rx(pi/2-.3)),tuft(m,(0,0,0),r,'weed' if i%4 else 'thatch',5,.08,.22,.009),m.S.pop()) for i,(x,y) in enumerate(zip(r.uniform(-1.9,1.9,34),-3.1*r.random(34)**.8))]; m.push(Tr(.45,-3.,z)); skirt(m,2.9,940,ends=0); m.S.pop()
    return m,dict(slim=.006,aod=1.1,rays=30,tone=stain(4,924,line=-.12,damp=.24,streaks=[(-1.0,.90,.06,1.5,.45),(-.12,.90,.05,1.2,.4),(1.0,2.4,.12,2.2,.35),(1.7,2.4,.10,1.8,.3)]))
@DV('v_hata_w',(4,5.7,1.),'3 機を織る女の家・西の壁。隣の家の屋根に接する側。下3mは土台、窓は無い',[B(0,0,2.,VT/2,2.5)])
def _(m):
    r=rng(941); longwall(m,4.,2.5,942,[],cover(942,60.,.40,1.25,(),spots=((.9,1.5,.5,.5,1.2),(-1.0,.9,.4,.3,1.1))),base=-3.2,inner=((.4,1.4,.9,.9),)); [block(m,(-1.76+.50*i,-.10+r.uniform(-.012,.012),VT/2+.045),(.24,.055,.10),943+i,skip=((2,-1),)) for i in range(8)]
    [(m.push(Tr(x,y,VT/2+.02),Rx(pi/2-.3)),tuft(m,(0,0,0),r,'weed',5,.08,.2,.009),m.S.pop()) for x,y in zip(r.uniform(-1.9,1.9,20),-3.*r.random(20))]; return m,dict(slim=.006,aod=1.,rays=28,tone=stain(4,945,line=-.12,damp=.3,streaks=[(.5,2.4,.2,2.,.3)]))
@DV('v_hata_n',(4,5.7,1.),'3 機を織る女の家・北の壁。上の段との狭い隙間。湿って苔だらけ',[B(0,0,2.,VT/2,2.5)])
def _(m):
    r=rng(951); W_=(-.9,-.6,1.4,1.85); fullgable(m,952,[W_],cover(952,60.,.9,1.4,[W_]),base=-3.2,prof=lambda x: 2.5); m.box((-.75,1.62,0),(.16,.24,.012),'greywood')
    [(m.push(Tr(x,y,VT/2+.02),Rx(pi/2-.3)),tuft(m,(0,0,0),r,'weed',5,.08,.2,.010),m.S.pop()) for x,y in zip(r.uniform(-1.9,1.9,40),2.4-5.*r.random(40))]; return m,dict(slim=.006,aod=1.,rays=28,tone=stain(4,955,line=.5,damp=.35))
@DV('v_hata_yane',(5.,3.2,5.),'3 機を織る女の家の上。石壁に木で継ぎ足した高い側（西・南・北の縦板の壁）と、片流れの板屋根。破れた一か所を帆布でふさぐ。壁の上端（y+2.5）に置く。+x へ下る',(),'timber_grey')
def _(m):
    t=2.; yt=lambda x: (2-x)*HK; r=rng(960); z=.17
    m.beam((-t+.27,.05,-t+.1),(-t+.27,.05,t-.1),.24,.12,'greywood',j=.006); [m.beam((-t+.1,.05,s*(t-.27)),(t-.1,.05,s*(t-.27)),.24,.12,'greywood',j=.006) for s in(-1,1)]
    O=(-1.15,.35,1.05,1.75)
    with m.push(Tr(-t+.27,.10,0),Ry(-pi/2)): boardwall(m,-t+.02,t-.02,0,lambda x: 2.30,z,961,[O]); [m.box((.5*(O[0]+O[1]),y,z+.03),((O[1]-O[0])/2+.08,.05,.03),'plank') for y in(O[2]-.03,O[3]+.03)]; [m.box((O[0]+.12+.25*i,1.40,z-.02),(.105,.36,.010),'greywood',rz=r.uniform(-.03,.03)) for i in range(6) if i!=4]
    with m.push(Tr(0,.10,t-.27)): boardwall(m,-t+.02,t-.5,0,lambda x: yt(x)-.16,z,962)
    with m.push(Tr(0,.10,-t+.27),Ry(pi)): boardwall(m,-t+.5,t-.02,0,lambda x: yt(-x)-.16,z,963)
    Y=shedroof(m,t,-t,.0,HK,-t,t,964,holes=((.35,.55,.42,.55),),patch=((-1.2,-1.2,.45,.7),))
    m.sheet(lambda u,v: A([-.35+1.45*u,Y(-.35+1.45*u,-.35+1.75*v)+.105+.020*math.sin(u*9+v*4)-.10*math.exp(-((u-.5)/.22)**2-((v-.52)/.24)**2),-.35+1.75*v]),11,12,'burlap',.012,lambda u,v: not(u>.86 and v<.22)); [(m.push(Tr(x,Y(x,q)+.10,q),Ry(q*5)),pebble_(m,.10,.055,.08,r),m.S.pop()) for x,q in((-.25,-.2),(1.0,-.15),(1.0,1.28),(-.22,1.25),(.4,1.33))]
    m.tube([(-t+.1,2.30,t+.1),(-t+.1,2.33,t+.75)],[.05,.04],6,'bark',rough=.08); m.tube([(-t+.1,2.31,t+.68),(-t+.1,1.6,t+.69)],.010,4,'thatch'); [yarn(m,-t+.1,1.62,t+.69,.7,c,r,6) for c in('dyed','linen')]
    return m,dict(slim=.004,aod=1.1,rays=28)
@DV('v_hata_naka',(2.92,2.,2.92),'3 機を織る女の家の中。板の床、機を据えていた跡（窓際の床に、日に焼けていない四つの角）、寝床一つ、糸の棚、染め桶',[B(-.95,-.60,.45,.88,.36),B(1.28,.9,.15,.5,1.6),B(.62,1.22,.40,.20,.32)],'timber_grey',plat=[P(0,0,1.46,1.46,0)])
def _(m):
    r=rng(970); x=-1.46
    while x<1.44: w=min(r.uniform(.15,.24),1.46-x); w=1.46-x if 1.46-x-w<.08 else w; m.box((x+w/2,-.022+r.uniform(-.003,.003),0),(w/2-.004,.020,1.46),('greywood','plank','greywood')[int(r.integers(3))],j=.003); x+=w
    m.push(Tr(0,0,-2.65+.93)); nedoko(m,-.95,.84,1.70,971,'linen'); m.S.pop()   # 頭は南、足は北
    [m.box((sx*.62-.30,-.0005,.95+sz*.18),(.045,.0012,.045),'plank') for sx in(-1,1) for sz in(-1,1)]
    for y in(.75,1.15,1.55): m.box((1.28,y,.9),(.15,.014,.50),'plank',j=.004)
    [m.box((1.28,.80,.9+s*.49),(.14,.80,.014),'greywood',j=.004) for s in(-1,1)]
    for i in range(14): y=(.75,1.15,1.55)[i%3]+.014; m.push(Tr(1.27+r.uniform(-.05,.05),y+.05,.47+.066*i),Rx(pi/2)); m.lathe([(.0,-.028),(.045,-.028),(.055,0),(.045,.028),(0,.028)],7,('dyed','linen','burlap','dyed')[i%4]); m.S.pop()
    vat(m,.45,1.20,.20,.32,'dyed',10); vat(m,.85,1.24,.15,.26,'linen',10); return m,dict(aod=.6,rays=28,ang=60)
@DV('v_hata_soto',(2.6,1.4,2.6),'3 機を織る女の家の踊り場。染め桶、水桶、錘の石、糸くず、腰掛け。機（loom_warp）は別',[C(.55,-1.55,.30,.6)],'timber')
def _(m):
    r=rng(980); vat(m,.50,1.45,.30,.46,'dyed'); vat(m,.98,1.62,.22,.34,'linen'); m.tube([(.25,.62,1.35),(.90,.50,1.58)],.014,5,'greywood')
    m.push(Tr(.45,0,.62),Ry(.3)); m.box((0,.34,0),(.24,.016,.14),'plank',j=.006); [m.tube([(a*.18,.33,b*.10),(a*.22,0,b*.13)],.016,5,'greywood') for a in(-1,1) for b in(-1,1)]; m.S.pop()
    for i in range(7): m.push(Tr(1.35+.12*(i%3),.035,1.05+.13*(i//3)),Rx(pi/2)); m.lathe([(.013,-.016),(.05,-.018),(.055,0),(.05,.018),(.013,.016),(.013,-.016)],9,'clay'); m.S.pop()
    for i in range(60): x,z_=r.uniform(.05,1.7),r.normal(.7,.6); a=r.uniform(0,6.28); l=r.uniform(.03,.10); m.tube([(x,.008,z_),(x+l*math.cos(a),.012,z_+l*math.sin(a)),(x+l*1.3*math.cos(a+.8),.007,z_+l*1.3*math.sin(a+.8))],.0035,3,('dyed','linen','burlap')[i%3],cap=False)
    return m,dict(aod=.4,rays=26)
# ---- 6 棺屋。奥は石垣に付く。道の側（+z）は長い壁6m。原点は母屋の真ん中・床の高さ。x が長手
def coffin_(m,l,w,h,mat='greywood',lid=0,seed=0):
    """六角の棺の身。肩が広い。底と側板だけ、または蓋付き"""
    P_=[(-l/2,-.30*w),(-l*.22,-.5*w),(l/2,-.26*w),(l/2,.26*w),(-l*.22,.5*w),(-l/2,.30*w)]; r=rng(seed)
    m.box((0,.012,0),(l/2*.97,.012,.27*w),mat,j=.004)
    for i in range(6): a,b=A(P_[i]),A(P_[(i+1)%6]); m.beam((a[0],h/2,a[1]),(b[0],h/2,b[1]),.020,h,mat,j=.003)
    if lid: V=[(x*1.03,h+.004+.02*k,z*1.06) for k in(0,1) for x,z in P_]; F=[(0,i,i+1) for i in range(1,5)]; F=[f[::-1] for f in F]+[tuple(q+6 for q in f) for f in F]+[f for i in range(6) for f in((i,(i+1)%6,(i+1)%6+6),(i,(i+1)%6+6,i+6))]; V=A(V); c=V.mean(0); m.add(V,[f if np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])@(V[list(f)].mean(0)-c)>0 else f[::-1] for f in F],mat)
def lidflat(m,l,w,mat,t=.022):
    """蓋一枚。xy の面、足もとが y=0"""
    m.ext(A([(-.26*w,0),(.26*w,0),(.5*w,l*.72),(.30*w,l),(-.30*w,l),(-.5*w,l*.72)]),(),-t/2,t/2,mat)
@DV('v_hitsugi_s',(6,2.5,1.),'6 棺屋・道の側の長い壁 6m。戸口（x=+0.6）を内から塞ぐ。横長の仕事窓は板戸を下ろしたまま。壁に寸法の刻み（村の一人ずつの背丈）、立て掛けた蓋が四枚',[B(-1.44,0,1.56,VT/2,2.5),B(2.04,0,.96,VT/2,2.5),B(.6,0,.48,VT/2,2.5,1.96),B(-2.0,.40,.72,.10,1.7)])
def _(m):
    D=(.12,1.08,0,1.96); W_=(1.55,2.55,1.0,1.62); r=rng(1000); z=VT/2; longwall(m,6.,2.5,1001,[D,W_],cover(1001,60.,.62,1.15,[D,W_],spots=((-2.5,1.5,.4,.6,1.2),(-.6,2.1,.5,.3,1.1),(-1.4,.9,.5,.3,1.1))),lints=['grey','tar'],inner=((2.2,1.2,.9,.8),(-1.9,1.6,.8,.9))); block(m,(.6,-.055,.06),(.66,.058,VT/2+.16),1002)
    [m.box((1.62+.145*i,1.31,z-.05),(.068,.31,.012),('greywood','greywood','tarwood','greywood','plank','greywood','greywood')[i],rz=r.uniform(-.02,.02),j=.004) for i in range(7)]; [m.box((2.05,y,z-.03),(.50,.035,.012),'plank') for y in(1.12,1.50)]
    # 背丈の刻み：十三人ぶん。一つだけ、刻んだ後に削ってある
    m.box((-.30,1.02,z+.050),(.070,1.00,.030),'plank',ch=.006,j=.006); m.box((-.30,2.0,z+.055),(.10,.03,.035),'greywood')
    for i,h_ in enumerate((1.62,1.55,1.71,1.48,.92,1.66,1.10,1.58,1.75,.80,1.52,1.63,1.36)): e=(-1,1)[i%2]; m.box((-.30+e*.045,h_,z+.082),(.032,.006,.006),'tarwood',rz=r.uniform(-.1,.1)); m.tube([(-.30+e*.062,h_,z+.07),(-.30+e*.105,h_-.004,z+.085)],[.007,.005],4,'timber' if i<12 else 'greywood')
    for i,(x,l,a) in enumerate(((-2.45,1.86,.07),(-2.12,1.74,-.03),(-1.72,1.90,.05),(-1.42,1.24,-.08))): m.push(Tr(x,.02,z+.42-.05*i),Rz(a),Rx(-.17-.01*i)); lidflat(m,l,.50 if l>1.5 else .36,('greywood','greywood','timber','greywood')[i]); [m.box((0,l*q,.018),(.15,.03,.010),'plank') for q in(.25,.72)]; m.S.pop()
    for x,w in((-1.44,3.1),(2.04,1.9)): m.push(Tr(x,0,z)); skirt(m,w,int(1010+x*9),D_=.5,grass=.7,ends=0); m.S.pop()
    return m,dict(slim=.006,aod=.9,rays=30,tone=stain(6,1003,line=.42,damp=.34,streaks=[(1.6,.95,.06,.8,.4),(2.5,.95,.06,.9,.4),(-2.7,2.4,.1,1.4,.3)]))
@DV('v_hitsugi_n',(6,2.5,1.),'6 棺屋・奥の長い壁。石垣に付いて外からは見えない。中の面が主',[B(0,0,3.,VT/2,2.5)])
def _(m): longwall(m,6.,2.5,1021,[],lambda x,y: -1+0*x,inner=((-1.6,1.4,1.0,.9),(1.3,1.7,1.1,.7))); return m,dict(slim=.008,aod=.9,rays=26,tone=stain(6,1022,damp=.4))
@DV('v_hitsugi_e',(5,5.,.9),'6 棺屋・東の妻壁。上の三角は割れて、縦板でふさいである',[B(0,0,2.5,VT/2,3.)])
def _(m):
    O=(-.3,.3,2.95,3.6); r=rng(1030); z=VT/2; ck=vn2(1031,22.); br=lambda x: 2.5+max(.02,2.5-abs(x))-max(0,(x-.25))*(1.15+.25*float(ck(x,1.)))*(x>.25); fullgable(m,1032,[O],cover(1032,60.,.55,1.2,[O],spots=((1.3,1.6,.5,.6,1.3),(-1.5,2.1,.4,.4,1.2))),Wd=5.,H=2.5,prof=lambda x: max(2.3,br(x))); winframe(m,O,bars=(0,1))
    with m.push(Tr(0,0,-.05)): boardwall(m,.30,2.42,2.32,lambda x: 2.5+2.5-abs(x)-.06,z,1033)
    m.push(Tr(0,0,z)); skirt(m,4.8,1034,D_=.5,ends=0); m.S.pop(); return m,dict(slim=.006,aod=.9,rays=30,tone=stain(5,1035,line=.42,damp=.34,streaks=[(.3,2.9,.05,1.4,.4),(-.3,2.9,.05,1.2,.4)]))
@DV('v_hitsugi_w',(5,5.,.9),'6 棺屋・西の妻壁。下屋がかかる側。下屋の棟から上だけ漆喰が白く残る',[B(0,0,2.5,VT/2,3.)])
def _(m): fullgable(m,1041,[],lambda x,y: np.minimum((y-1.95-.2*vn2(1042,14.)(x,y))*3,cover(1041,60.,.5,1.1)(x,y)),Wd=5.,H=2.5); return m,dict(slim=.006,aod=.9,rays=28,tone=stain(5,1043,damp=.3))
@DV('v_hitsugi_yane',(6.6,3.4,6.6),'6 棺屋の草屋根 6m。道の側に破れがあり、垂木と、下から当てた板が見える。棟は z 方向。壁の上（y+2.5）に、家の長手に合わせて90度回して置く',(),'thatch')
def _(m):
    rafters(m,4.46,-2.7,2.7,seed=1050,miss=(2,3,4),sd=5); straw_roof(m,4.46,6.,1051,ov=.36,sag=.20,vg=.20,sea=1,hole=(1,.50,-1.15,.235,.82)); roof_skin(m,4.46,6.,1051,ov=.36,sag=.20,vg=.20,sea=1,moss=1.35)
    r=rng(1052); a=RY(4.46); [m.beam((.75+.33*i,a-.10-.75-.33*i,-1.95),(.75+.33*i,a-.10-.75-.33*i,-.35),.16,.02,('greywood','timber','greywood')[i%3],j=.004,roll=.785) for i in(3,)]; return m,dict(aod=1.1,rays=28,ang=62)
@DV('v_hitsugi_geya',(3.6,2.6,4.4),'6 棺屋の下屋 3×2.8m（下の石段の頭の高さを空けるため、道の側は z=+0.8 まで）。柱四本に片流れの板屋根（+x が母屋の側で高い）。板を寝かす棚が三段、木取りした板、挽きかけの丸太',[C(-1.35,.70,.10,2.2),C(-1.35,-1.85,.10,2.2),B(.55,-.45,.75,1.15,1.75)],'timber_grey')
def _(m):
    r=rng(1060); k=1.2/3.; Y=lambda x: 2.2+(x+1.5)*k
    for x,z in((-1.35,-1.85),(-1.35,.70),(1.30,.70),(1.30,-1.85)): m.tube([(x,-.3,z),(x+r.uniform(-.03,.03),1.2,z),(x,Y(x)-.16,z)],[.085,.078,.070],7,'bark' if x<0 else 'greywood',rough=.09,seed=int(x*9+z*5)+30); m.beam((x,Y(x)-.75,z),(x+(.5 if x<0 else -.5),Y(x)-.12+(.2 if x<0 else -.2),z),.07,.08,'greywood')
    shedroof(m,-1.5,1.5,2.2,k,-2.,.75,1061,ov=.30,holes=((-.7,-.4,.35,.45),),sag=.07)
    for lv,y in enumerate((.42,.98,1.52)):   # 棚。板は桟をかませて寝かす
        [m.beam((-.25,y-.05,z),(1.32,y-.05,z),.09,.09,'greywood',j=.004) for z in(-1.45,-.45,.55)]; [m.beam((-.22,0 if lv==0 else (.42,.98,1.52)[lv-1],z),(-.22,y,z),.08,.08,'plank') for z in(-1.45,-.45,.55)]
        for s in range((3,2,2)[lv]):
            x=-.18
            while x<1.22: w=r.uniform(.17,.30); l=r.uniform(.85,1.12); m.box((x+w/2,y+.020+.062*s,-.48+r.uniform(-.10,.10)),(w/2-.008,.017,l),('timber','greywood','plank')[int(r.integers(3))],j=.005,ry=r.uniform(-.012,.012)); x+=w
            if s<(3,2,2)[lv]-1: [m.box((.52,y+.050+.062*s,-.48+q),(.72,.013,.016),'greywood') for q in(-.8,0,.8)]
    m.tube([(-.85,.20,-1.75),(-.82,.21,-.6),(-.85,.20,.55)],[.20,.19,.175],11,'bark',rough=.05); [m.box((-.85,.0,z),(.26,.07,.06),'greywood') for z in(-1.4,.2)]; m.box((-.85,.30,.42),(.004,.13,.16),'tarwood')
    for i in range(5): x=-1.25+.10*i; m.push(Tr(x+.05,0,-1.70+.05*i),Rx(-.06-.02*i),Rz(r.uniform(-.05,.05))); m.box((0,1.0+.1*(i%2),0),(.10+.02*(i%3),1.0+.1*(i%2),.014),('timber','greywood')[i%2],j=.005); m.S.pop()
    mound(m,.55,.40,.10,'wood' if False else 'burlap',5,14,3) if False else None; [m.tube([(x,.012,z),(x+l*math.cos(a),.03,z+l*math.sin(a)),(x+l*1.2*math.cos(a+.9),.012,z+l*1.2*math.sin(a+.9))],[.012,.010,.004],3,'timber',cap=False) for x,z,a,l in zip(r.uniform(-1.3,.2,70),r.uniform(-1.6,1.2,70),r.uniform(0,6.28,70),r.uniform(.03,.09,70))]
    return m,dict(slim=.004,aod=1.,rays=28)
@DV('v_hitsugi_soto',(3.4,1.2,1.8),'6 棺屋の仕事場（道の側）。台に載せた作りかけの棺（一人ぶん、底と側だけ。頭の側の一枚がまだ無い）、鋸台、木屑の山、桶の膠',[B(0,0,.95,.32,.95)],'timber')
def _(m):
    r=rng(1070)
    for x in(-.62,.62): [m.beam((x+s*.05,.62,-.30),(x+s*.20,0,-.36),.06,.06,'greywood') for s in(-1,1)]; [m.beam((x+s*.05,.62,.30),(x+s*.20,0,.36),.06,.06,'greywood') for s in(-1,1)]; m.beam((x,.64,-.42),(x,.64,.42),.11,.08,'greywood',j=.004)
    m.push(Tr(0,.685,0)); coffin_(m,1.86,.56,.34,'timber',0,1071); m.S.pop()
    m.push(Tr(1.25,.02,.35),Ry(.5),Rx(-1.35)); lidflat(m,1.86,.54,'timber'); m.S.pop()
    for k,(cx,cz,n,sp) in enumerate(((-.1,.15,130,.42),(-1.2,.35,60,.30))):   # 鉋屑：巻いた薄い帯
        for i in range(n):
            x,z=cx+r.normal(0,sp),cz+r.normal(0,sp*.6); y=max(.006,.10*math.exp(-((x-cx)/sp)**2-((z-cz)/(sp*.6))**2)); a=r.uniform(0,6.28); q=r.uniform(.012,.028); w=r.uniform(.010,.022); V=[]
            for j in range(4): t=j/3*r.uniform(3.4,5.2); c=A([x,y+q,z])+A([math.cos(a),0,math.sin(a)])*q*math.sin(t)-A([0,1,0])*q*math.cos(t); e=A([-math.sin(a),0,math.cos(a)])*w; V+=[c-e,c+e]
            m.add(V,[f for j in range(3) for p in(j*2,) for f in((p,p+2,p+3),(p,p+3,p+1),(p,p+3,p+2),(p,p+1,p+3))],'timber')
    vat(m,-1.05,-.30,.14,.24,'peat',9); m.push(Tr(-.45,.99+.04,.0),Ry(.3)); m.S.pop(); return m,dict(aod=.4,rays=26,ang=60)
@DV('v_hitsugi_naka',(4.9,2.2,3.9),'6 棺屋の中。土間。できた棺が三つ、頭をそろえて並ぶ。壁に道具、いちばん奥に、布を掛けた自分の寝床（棺の底を寝台にしている）',[B(-1.55,.95,.95,.32,.4),B(-1.55,.15,.95,.32,.4),B(1.55,-1.30,.95,.40,.45)],'timber_grey',plat=[P(0,0,2.46,1.96,0)])
def _(m):
    r=rng(1080); flagfloor(m,4.92,3.92,1081,dens=55)
    for i,(z,l) in enumerate(((.95,1.86),(.15,1.78),(-.62,1.20))): m.push(Tr(-1.45,.05,z),Ry(r.uniform(-.03,.03))); [m.box((q,-.025,0),(.04,.025,.28),'greywood') for q in(-.5,.5)]; coffin_(m,l,.56 if l>1.5 else .40,.34 if l>1.5 else .26,'greywood',i!=1,1082+i); m.S.pop()
    m.push(Tr(1.55,.12,-1.30)); [m.box((q,-.06,0),(.05,.06,.30),'greywood') for q in(-.6,.6)]; coffin_(m,1.88,.60,.20,'timber',0,1086); m.sheet(lambda u,v: A([-.92+1.50*u,.245+.022*math.sin(u*13+v*5)+.018*math.sin(v*12+u*6)-.17*max(0,abs(v-.5)*2-.84)/.16*(1+.15*math.sin(u*15)),-.38+.76*v]),17,13,'burlap',.012); m.box((.74,.17,0),(.09,.05,.18),'linen',ch=.03,j=.008); m.S.pop()
    x0=-.2; m.box((x0,1.72,-1.90),(.95,.05,.015),'plank')   # 道具掛け
    for i in range(7): x=x0-.80+.26*i; l=(.42,.30,.55,.25,.38,.30,.48)[i]; m.tube([(x,1.72,-1.89),(x,1.72,-1.83)],.008,4,'iron'); m.box((x,1.70-l*.35,-1.84),(.016,l*.30,.012),'plank'); m.box((x,1.70-l*.85,-1.84),((.05,.014,.09,.012,.02,.05,.06)[i],l*.25,.004),'iron')
    return m,dict(aod=.7,rays=28,ang=60)
# ───────── 忘れ村：一軒をまとめて組む道具。壁・屋根・汚れ・当たりを、向きと寸法から作る ─────────
def grow(m,p,n,r=.12,k='crack'):
    """草木の生えてよい所の印。p 位置、n 外向き、r 広さ、k 種類（foot 根もと / crack 割れ目 / ledge 段 / roof 屋根 / eave 軒先）"""
    t=m.S[-1]; q=t[:3,:3]@A(n,float); q/=max(np.linalg.norm(q),1e-9); m.__dict__.setdefault('grow',[]).append([*(round(float(v),2) for v in (t@A([*p,1.],float))[:3]),*(round(float(v),2) for v in q),round(r,2),k])
WT={'S':lambda W,D:(0,D/2-.27,0,W),'N':lambda W,D:(0,-(D/2-.27),pi,W),'E':lambda W,D:(W/2-.27,0,pi/2,D),'W':lambda W,D:(-(W/2-.27),0,-pi/2,D)}
def wcol(W,D,H,F,ridge='x',kind='gable'):
    """壁の当たり。戸口は抜く。家の座標"""
    o=[]
    for f in 'SNEW':
        s=F.get(f,{})
        if s is None: continue
        x,z,a,L_=WT[f](W,D); h_=s.get('H',H); gb=kind=='gable' and (f in 'SN')!=(ridge=='x'); segs=[]; q=-L_/2
        for p in sorted(s.get('ops',[])):
            if p[2]>.3: continue
            segs+=[(q,p[0],-3,h_),(p[0],p[1],p[3],h_)]; q=p[1]
        segs.append((q,L_/2,-3,h_)); C_,S_=math.cos(a),math.sin(a)
        for u0,u1,b,t in segs:
            if u1-u0>.03: c=(u0+u1)/2; w=(u1-u0)/2; e=.014; o.append(B(x+c*C_+S_*e,z-c*S_+C_*e,w if f in 'SN' else VT/2+e,VT/2+e if f in 'SN' else w,t,b))
        if gb: [o.append(B(x+S_*.014+q*C_,z+C_*.014-q*S_,L_/2*(1-(i+.5)/4) if f in 'SN' else VT/2,VT/2 if f in 'SN' else L_/2*(1-(i+.5)/4),h_+L_/2*(i+1)/4-.06,h_+L_/2*i/4-.05)) for i in range(4) for q in(0,)]
    return o
def shell(m,W,D,H,seed,F={},ridge='x',kind='gable',base=-1.,cb=.5,ho=1.1,shed=None,lints=('grey','tar','grey','stone'),skirts=1.,tide=0.):
    """石の壁四面。F={'S':dict(ops=[(x0,x1,y0,y1)],H=…,base=…,cb=…,ho=…,spots=…)}、None の面は開けておく。shed=(高い側の壁, 高さ) で片流れ。戻り値は汚れの掛け方"""
    T_=[]; r=rng(seed)
    for i,f in enumerate('SNEW'):
        s=F.get(f,{})
        if s is None: continue
        x,z,a,L_=WT[f](W,D); ops=[tuple(o) for o in s.get('ops',[])]; h_=s.get('H',H); eave=(f in 'SN')==(ridge=='x'); sd=seed+i*37; b=s.get('base',base); spots=s.get('spots') or [(r.uniform(-L_/2+.6,L_/2-.6),r.uniform(.9,h_-.3),r.uniform(.3,.55),r.uniform(.3,.6),r.uniform(1.,1.4)) for _ in range(int(L_/2.2)+1)]; cv=s.get('cov') or cover(sd,60.,s.get('cb',cb),s.get('ho',ho),ops,spots=spots); lt=[('stone' if (o[1]-o[0])<.5 else lints[(i+j)%len(lints)]) for j,o in enumerate(ops)] or 'grey'; inner=[(r.uniform(-L_/2+.8,L_/2-.8),r.uniform(1.,1.8),r.uniform(.7,1.1),r.uniform(.6,.9)) for _ in range(1 if L_<5 else 2)]
        m.push(Tr(x,0,z),Ry(a))
        if eave or kind in('hip','flat'):
            if eave: longwall(m,L_,h_,sd,ops,cv,lints=lt,qs=(1+i,3+i),inner=inner,base=b)
            else: fullgable(m,sd,ops,cv,Wd=L_,H=h_,prof=lambda q: h_,base=b,inner=inner)
        else:
            pr=None
            if kind=='shed': hs_,ht=shed; sg={'S':{'E':1,'W':-1},'N':{'E':-1,'W':1},'E':{'N':1,'S':-1},'W':{'N':-1,'S':1}}[f][hs_]; pr=lambda q,sg=sg,L_=L_: h_+(ht-h_)*min(1,max(0,.5+sg*q/L_))
            fullgable(m,sd,ops,cv,Wd=L_,H=h_,prof=pr,base=b,inner=inner)
        for o in ops:
            if o[2]<.3: block(m,((o[0]+o[1])/2,-.055,.06),((o[1]-o[0])/2+.18,.058,VT/2+.16),sd+5) if o[1]-o[0]<1.6 else None
        if skirts and s.get('skirt',1):   # 根もと
            q=-L_/2; E=[]
            for o in sorted(ops):
                if o[2]<.3: E.append((q,o[0]-.1)); q=o[1]+.1
            E.append((q,L_/2)); [(m.push(Tr((p0+p1)/2,s.get('gy',0),VT/2)),skirt(m,p1-p0,sd+int(p0*9)+60,D_=.5,ends=0),m.S.pop()) for p0,p1 in E if p1-p0>.5]
        for k in range(int(L_*1.2)): u=r.uniform(-L_/2+.1,L_/2-.1); grow(m,(u,s.get('gy',0)+.02,VT/2+.12),(0,1,0),.18,'foot')
        for k in range(int(L_*1.5)):
            u,v=r.uniform(-L_/2+.1,L_/2-.1),r.uniform(.15,h_-.2)
            if cv(A([u]),A([v]))[0]<0 and not any(o[0]-.1<u<o[1]+.1 and o[2]-.1<v<o[3]+.1 for o in ops): grow(m,(u,v,VT/2+.02),(0,.35,1),.07,'crack')
        T_.append((x,z,a,L_,stain(L_,sd+7,line=tide or .34,damp=.30,streaks=[(e_,o[2]-.03,.055,r.uniform(.6,1.2),.42) for o in ops if o[2]>.3 for e_ in(o[0],o[1])]+[(r.uniform(-L_/2,L_/2),h_-.1,.10,r.uniform(.9,1.8),.3) for _ in range(2)],inner=[(r.uniform(-L_/2,L_/2),r.uniform(1.2,2.2),.8,1.,.35)]))); m.S.pop()
    def tone(P_,N,I,iv,n):
        q=np.ones(len(P_))
        for x,z,a,L_,f in T_:
            dx,dz=P_[:,0]-x,P_[:,2]-z; u=dx*math.cos(a)-dz*math.sin(a); w=dx*math.sin(a)+dz*math.cos(a); k=(np.abs(u)<L_/2+.05)&(np.abs(w)<(1.1)); L=np.stack([u,P_[:,1],w],1); g=f(L,N,I,iv,n); q=np.where(k,np.minimum(q,g),q)
        return q
    return tone
def slabs(m,xl,xh,yl,k,zr,seed,kind='ita',ov=.30,holes=(),course=.25,rafter=1):
    """一枚の屋根面。xl 軒・xh 棟、zr(x)=(z0,z1) で台形や三角にもなる。kind: ita 板 / ishi 石の瓦 / tar 瀝青の板"""
    r=rng(seed); d=1 if xl>xh else -1; X0=xl+d*ov; X1=xh; n=max(3,int(abs(X1-X0)*math.sqrt(1+k*k)/course)); a_=vn2(seed,6.); Y=lambda x,z: yl+(xl-x)*d*k+.02+.016*float(a_(x,z)); nn=A([d*k,1,0])/math.sqrt(1+k*k)
    if rafter:
        za,zb=zr((X0+X1)/2)
        for i,z in enumerate(np.arange(za+.2,zb,.62)):
            xs=[x for x in np.linspace(X0,X1,9) if zr(x)[0]-.05<=z<=zr(x)[1]+.05]
            if len(xs)>1: m.tube([(x,Y(x,z)-.09,z) for x in(xs[0],xs[-1])],[.052,.046],5,'bark',rough=.06,seed=i+seed)
    lo,hi={'ita':(.7,1.6),'tar':(.8,1.8),'ishi':(.30,.62)}[kind]; th=.026 if kind!='ishi' else .030
    for i in range(n):
        xa=X0+(X1-X0)*i/n; xb=X0+(X1-X0)*min(1,(i+1.42)/n); xm=X0+(X1-X0)*(i+.5)/n; z0,z1=zr(xm); z=z0-(r.uniform(0,lo*.5) if kind=='ishi' else 0)
        while z<z1-.02:
            w=r.uniform(lo,hi)*(1.15-.35*i/n if kind=='ishi' else 1); w=z1-z if z1-z-w<lo*.45 else w; za,zb=max(z,z0),min(z+w,z1); z+=w; zc=(za+zb)/2
            if zb-za<.05 or any(((xm-hx)/hw)**2+((zc-hz)/hl)**2<1 for hx,hz,hw,hl in holes) or r.random()<(.012 if kind!='ishi' else .02): continue
            lf=r.uniform(-.004,.008)+(.035 if r.random()<.05 else 0); mt=('greywood','greywood','greywood','tarwood','plank')[int(r.integers(5))] if kind=='ita' else 'tarwood' if kind=='tar' else 'slate_one'; j=lambda: r.uniform(-.010,.010); q=[]
            for zz in(za+.004,zb-.004):
                for x,o in((xa+j(),.036+lf),(xb,.004)): q.append(A([x,Y(x,zz),zz])+nn*(o+j()*.4))
            V=A([*q,*[p-nn*th for p in q]]); F=A([(0,1,3),(0,3,2),(0,2,6),(0,6,4),(0,5,1),(0,4,5),(2,3,7),(2,7,6),(4,7,5),(4,6,7)][:10 if kind!='ishi' else 8]); c=np.cross(V[1]-V[0],V[3]-V[0])@nn; m.add(V,F if c>0 else F[:,::-1],mt,g=2)
            if r.random()<.05: grow(m,tuple(q[0]*.5+q[2]*.5),tuple(nn),.10,'roof')
    if kind=='ishi': m.add([(X0,Y(X0,zr(X0)[0])-.05,zr(X0)[0]),(X1,Y(X1,zr(X1)[0])-.05,zr(X1)[0]),(X1,Y(X1,zr(X1)[1])-.05,zr(X1)[1]),(X0,Y(X0,zr(X0)[1])-.05,zr(X0)[1])],[(0,1,2),(0,2,3),(0,2,1),(0,3,2)],'greywood')   # 野地板
    return Y
def gableroof(m,W,Lz,seed,kind='ita',k=1.,vg=.22,ov=.30,holes=(),stones=6):
    """切妻。棟は z、W は外の幅。y=0 が壁の上。holes=[(側,x,z,幅,長さ)]"""
    r=rng(seed); z0,z1=-Lz/2-vg,Lz/2+vg; yr=W/2*k
    for s in(-1,1): slabs(m,s*W/2,0,0,k,lambda x: (z0,z1),seed+s,kind,ov,[h[1:] for h in holes if h[0]==s])
    m.tube([(0,yr-.12,z0+.05),(0,yr-.12-.03,0),(0,yr-.12,z1-.05)],.07,6,'bark',rough=.06); [m.beam((-W/2+.1,.12,z),(W/2-.1,.12,z),.13,.16,'greywood',j=.004) for z in np.arange(-Lz/2+1.2,Lz/2-.6,1.7)]
    z=z0
    while z<z1-.02:
        w=min(r.uniform(.5,1.1),z1-z)
        if kind=='ishi': block(m,(0,yr+.075,z+w/2),(.17,.055,w/2-.004),int(z*20)+seed,rd=.03,skip=((1,-1),))
        else: [m.box((s*.085,yr+.045,z+w/2),(.12,.012,w/2-.003),'tarwood',rz=-s*math.atan(k),j=.004) for s in(-1,1)]
        z+=w
    if kind!='ishi':
        for s in(-1,1):
            u=.45; x=s*(W/2+ov)*(1-u)+0; m.tube([(x,(W/2-abs(x))*k+.10,q) for q in np.linspace(z0+.05,z1-.05,4)],.027,5,'bark',rough=.09)
            for i in range(stones): z=z0+.3+(z1-z0-.6)*(i+.5)/stones; g=r.uniform(.10,.16); m.push(Tr(x+s*.10,(W/2-abs(x)-.10)*k+.05,z),Rz(-s*math.atan(k)),Ry(r.uniform(0,6))); pebble_(m,g,g*.55,g*.8,r); m.S.pop()
def hiproof(m,W,Lz,seed,kind='ishi',ov=.32,holes=()):
    """寄せ棟。45度。棟は z"""
    r=rng(seed); a=W/2+ov; b=Lz/2+ov; yr=W/2
    for s in(-1,1): slabs(m,s*W/2,0,0,1.,lambda x: (-(b-(a-abs(x))),b-(a-abs(x))),seed+s,kind,ov,[h[1:] for h in holes if h[0]==s])
    for s in(-1,1): m.push(Ry(-s*pi/2)); slabs(m,Lz/2,Lz/2-W/2,0,1.,lambda x: (-(a-(b-x)),a-(b-x)),seed+7+s,kind,ov); m.S.pop()
    q=Lz/2-W/2; m.tube([(0,yr-.10,-q),(0,yr-.10,q)],.07,6,'bark'); P_=[((0,yr+.05,-q),(0,yr+.05,q))]+[((0,yr+.05,sz*q),(sx*a,-ov+.06,sz*b)) for sx in(-1,1) for sz in(-1,1)]
    for p0,p1 in P_:   # 棟と隅の押さえ石
        p0,p1=A(p0),A(p1); L_=np.linalg.norm(p1-p0); n=max(2,int(L_/.42)); d=(p1-p0)/L_; ya=math.atan2(d[0],d[2]); pt=-math.asin(d[1])
        for i in range(n): c=p0+(p1-p0)*(i+.5)/n; m.push(Tr(*c),Ry(ya),Rx(pt)); (block(m,(0,.01,0),(.13,.045,L_/n/2-.003),i+seed+int(ya*9),rd=.022,skip=((1,-1),)) if kind=='ishi' else m.box((0,.0,0),(.10,.014,L_/n/2),'tarwood',j=.006)); m.S.pop()
def strawhip(m,W,Lz,seed,ov=.38,th=.30,sag=.12,sea=1,one=0):
    """寄せ棟の草屋根。棟は z。one=±1 なら、その端だけ寄せ棟で、反対は切妻（隣の家に付く）"""
    r=rng(seed); a=W/2+ov; b=Lz/2+ov; q=Lz/2-W/2; b1,b2=vn2(seed,7.),vn2(seed+3,20.); ST=(.22,.42,.62,.80)
    hz=lambda sz: q if one in(0,sz) else Lz/2+.22
    def base(P_): x,y,z=P_; return A([x,y-sag*(1-min(1,abs(z)/max(q,.5))**2)*max(0,y/ (W/2)),z])
    def side(f,mt):   # f(u,t)->基準面の点。u 棟0→軒1
        def top(u,t):
            p=base(f(u,t)); k=0.
            for c in ST: d=(u-c-.05*float(b1(t*5+seed,c*9)))*a*1.41; k+=.030/(1+math.exp(-d/.014))-.030*max(0,min(1,d/.42))*(d>0)
            e=max(0,u-.95)/.05; return p+A([0,1.414*(th*(1.02-.16*u)-k-.085*e*e)+.055*float(b1(p[0]*.9,p[2]))+.02*float(b2(p[0],p[2])),0])
        U=sorted(list(np.linspace(0,1,8))+[c+e for c in ST for e in(-.012,.012)]); Tt=np.linspace(0,1,max(5,int(np.linalg.norm(A(f(1,1))-A(f(1,0)))/.42)+1)); V=[top(u,t) for u in U for t in Tt]; w=len(Tt); F=A([g for i in range(len(U)-1) for j in range(w-1) for p in(i*w+j,) for g in((p,p+w,p+w+1),(p,p+w+1,p+1))]); V=A(V); c=np.cross(V[F[-1][1]]-V[F[-1][0]],V[F[-1][2]]-V[F[-1][0]])[1]; m.add(V,F if c>0 else F[:,::-1],mt)
        Bv=[base(f(u,t))-A([0,.02,0]) for u in(0,.5,1) for t in Tt]; F=A([g for i in(0,1) for j in range(w-1) for p in(i*w+j,) for g in((p,p+w+1,p+w),(p,p+1,p+w+1))]); m.add(Bv,F if c>0 else F[:,::-1],'thatch')
        E0=[top(1,t) for t in np.linspace(0,1,w*2-1)]; E1=[base(f(1,t))-A([0,.02,0]) for t in np.linspace(0,1,w*2-1)]; V=A(E0+E1); k=w*2-1; F=A([g for j in range(k-1) for g in((j,j+k,j+k+1),(j,j+k+1,j+1))]); o=A(f(1,.5))-A(f(.5,.5)); c2=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])@A([o[0],0,o[2]]); m.add(V,F if c2>0 else F[:,::-1],'thatch')
        dn=A([o[0],0,o[2]]); dn/=np.linalg.norm(dn); L_=np.linalg.norm(A(f(1,1))-A(f(1,0)))
        def wisp(p,d,l,wd): d=A(d)/np.linalg.norm(d); s_=np.cross(d,A([.3,1.,.2])); s_/=np.linalg.norm(s_); m.add([p-s_*wd,p+s_*wd,p+d*l],[(0,1,2),(0,2,1)],'thatch')
        for i in range(int(L_*34)): t,g=r.random(),r.random(); wisp(top(1,t)*(1-g)+(base(f(1,t))-A([0,.02,0]))*g-dn*.02,dn*r.uniform(.35,1)+A([r.uniform(-.3,.3),-r.uniform(.6,1.4),r.uniform(-.3,.3)]),r.uniform(.07,.19),r.uniform(.003,.008))
        for c in ST:
            for i in range(int(L_*4*c)): t=r.random(); wisp(top(c-.01,t),dn+A([0,-.95,0]),r.uniform(.06,.15),r.uniform(.003,.007))
        for i in range(int(L_*1.6)):   # 押さえ縄と石
            t=(i+r.uniform(.2,.8))/(L_*1.6); m.tube([top(u,t)+A([0,.018,0]) for u in(.02,.25,.5,.75,1.)],.0125,3,'burlap'); e=top(1,t); l=r.uniform(.14,.34); p=e+dn*.03-A([0,l,0]); m.tube([e,p],.0115,3,'burlap'); g=r.uniform(.07,.12); m.push(Tr(*(p-A([0,g*1.3,0]))),Ry(r.uniform(0,6))); pebble_(m,g*.85,g*.68,g*.75,r); m.S.pop()
        for i in range(int(L_*1.5)): u,t=r.uniform(.15,.98),r.random(); grow(m,tuple(top(u,t)),(dn[0]*.7,.7,dn[2]*.7),.16,'roof' if u<.93 else 'eave')
    for s in(-1,1): side(lambda u,t,s=s: (s*a*u,W/2-a*u,-(hz(-1)+(b-hz(-1) if one in(0,-1) else 0)*u)+t*((hz(-1)+(b-hz(-1) if one in(0,-1) else 0)*u)+(hz(1)+(b-hz(1) if one in(0,1) else 0)*u))),'thatch_sea' if s==sea else 'thatch')
    for s in(-1,1):
        if one in(0,s): side(lambda u,t,s=s: (a*u*(2*t-1),W/2-a*u,s*(q+(b-q)*u)),'thatch')
    y=lambda z: base((0,W/2,z))[1]+th*1.414; z0,z1=-hz(-1)-.1,hz(1)+.1; m.tube([(0,y(z)-.02+.02*math.sin(z*5),z) for z in np.linspace(z0,z1,7)],[.15,.17,.16,.17,.16,.17,.15],8,'thatch',rough=.06,flat=.8,up=(0,1,0)); z=z0+.1
    while z<z1: m.tube([(-.42,y(z)-.38,z),(-.18,y(z)+.02,z+.03),(0,y(z)+.13,z),(.18,y(z)+.02,z-.03),(.42,y(z)-.38,z)],.0115,3,'burlap'); z+=r.uniform(.28,.5)
    [m.tube([(s*.05,W/2-.12,z),(s*(W/2+.1),-.14,z)],[.052,.046],5,'bark',rough=.05) for z in np.arange(-Lz/2+.3,Lz/2,.62) for s in(-1,1)]
    [m.beam((-W/2+.1,.10,z),(W/2-.1,.10,z),.13,.16,'greywood',j=.004) for z in np.arange(-Lz/2+1.2,Lz/2-.6,1.9)]
def timberwall(m,L_,H,seed,ops=(),fill='v_plaster',tone_='tarwood',brace=1,bay=.95):
    """木の骨組みに塗り壁（二階や張り出し）。+z が外、厚み 0.16、y=0 から H"""
    r=rng(seed); a_=vn2(seed,14.); ph=lambda x,y: .62+.55*a_(x*1.5,y*1.5)-.0*x
    vface(m,L_,lambda x: H,[tuple(o) for o in ops],ph,seed,0.,ends=False,stone=None,pg=.42,zf=.035,th=.02,plas=fill,ptile=2.6); m.push(Ry(pi)); vface(m,L_,lambda x: H,[(-o[1],-o[0],o[2],o[3]) for o in ops],lambda x,y: 1+0*x,seed+1,0.,ends=False,stone=None,pg=.6,zf=.035,th=.02,ptile=2.6); m.S.pop()
    [m.box((0,y,0),(L_/2,.075,.085),tone_,j=.006) for y in(.075,H-.075)]; xs=sorted(set([-L_/2+.08,L_/2-.08]+[q for o in ops for q in(o[0]-.06,o[1]+.06)]+[x for x in np.arange(-L_/2+bay,L_/2-.4,bay) if not any(o[0]-.3<x<o[1]+.3 for o in ops)])); [m.box((x,H/2,0),(.065,H/2-.10,.080),tone_,j=.006,rz=r.uniform(-.008,.008)) for x in xs]
    for o in ops: [m.box(((o[0]+o[1])/2,y,.0),((o[1]-o[0])/2+.05,.05,.09),tone_,j=.004) for y in(o[2]-.04,o[3]+.04)]
    if brace: [m.beam((s*(L_/2-.10),.15,.0),(s*(L_/2-bay+.05),H-.6,.0),.11,.13,tone_) for s in(-1,1) if not any(o[0]<s*(L_/2-bay/2)<o[1] for o in ops)]
def shut(m,o,z,seed,gap=1,mat=('greywood','plank','greywood','tarwood')):
    """窓を板で塞ぐ。gap 枚ぶん隙間が残る"""
    r=rng(seed); n=max(3,int((o[3]-o[2])/.165)); miss=set(int(q) for q in r.choice(n,gap,replace=False)) if gap else set(); [m.box(((o[0]+o[1])/2+r.uniform(-.03,.03),o[2]+(o[3]-o[2])*(i+.5)/n,z),((o[1]-o[0])/2+r.uniform(.02,.09),(o[3]-o[2])/n/2-.008,.012),mat[int(r.integers(len(mat)))],rz=r.uniform(-.05,.05),j=.005) for i in range(n) if i not in miss]
# ───────── 忘れ村：残りの家。外の寸法と向きは houses.json。原点は母屋の真ん中・床の高さ。部品は v_<名> が石の壁、_yane が屋根と二階、_soto が外の暮らし ─────────
DO=lambda x: (x-.48,x+.48,0,1.96)   # 戸口。戸は v_chichi_ura / v_chichi_to
def plankfloor(m,W,D,y,seed,mat=('greywood','plank'),hole=None):
    r=rng(seed); x=-W/2
    while x<W/2-.02:
        w=min(r.uniform(.16,.26),W/2-x); w=W/2-x if W/2-x-w<.08 else w
        for z0,z1 in(((-D/2,D/2),) if not(hole and hole[0]<x+w/2<hole[1]) else ((-D/2,hole[2]),(hole[3],D/2))):
            if z1-z0>.1: m.box((x+w/2,y-.022,(z0+z1)/2),(w/2-.004,.020,(z1-z0)/2),mat[int(r.integers(len(mat)))],j=.003)
        x+=w
def gboards(m,x,z,a,L_,H,y0,seed,ops=(),k=1.,mat=('greywood','greywood','tarwood')):
    """妻の三角を縦板で"""
    m.push(Tr(x,y0,z),Ry(a)); boardwall(m,-L_/2+.05,L_/2-.05,0,lambda q: max(.03,(L_/2-abs(q))*k+H-.05),.02,seed,ops,mat=mat); m.S.pop()
# ---- 宿：8×5m 二階。二階が道へ 0.5m 張り出す。東の妻は隣の家と壁を共有
YF={'S':dict(ops=[DO(1.0),(-2.9,-2.0,.95,1.6),(2.5,3.3,.95,1.6)]),'N':dict(ops=[(-1.6,-1.2,1.4,1.85)]),'W':dict(ops=[(-.4,.4,1.0,1.65)]),'E':{}}
@DV('v_yado',(8,2.5,5),'宿の一階。石壁。戸口は南 x=+1.0。東の壁は隣の家と共有',wcol(8,5,2.5,YF,'x','flat'))
def _(m):
    t=shell(m,8,5,2.5,2001,YF,kind='flat',cb=.55); r=rng(2002); z=2.5
    for o in((-2.9,-2.0,.95,1.6),(2.5,3.3,.95,1.6)): m.push(Tr(0,0,2.23)); winframe(m,o,bars=(2,1)); m.box(((o[0]+o[1])/2,(o[2]+o[3])/2,-.03),((o[1]-o[0])/2,(o[3]-o[2])/2,.008),'wax' if o[0]<0 else 'tarwood'); m.S.pop()
    [m.beam((x,2.42,1.6),(x,2.42,3.05),.17,.20,'tarwood',ch=.01,j=.006) for x in np.arange(-3.75,3.9,.75)]; [m.beam((x,1.75,2.52),(x,2.32,2.92),.12,.13,'tarwood') for x in(-3.75,-1.5,0,2.25,3.75)]   # 張り出しを受ける腕木
    m.box((1.0,2.20,2.72),(.75,.02,.28),'greywood',rx=.18,j=.004); return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_yado_yane',(8.8,6.,6.8),'宿の二階と屋根。黒い木の骨に漆喰、道の側へ0.5m張り出す。石の瓦。棟が真ん中で少し沈み、つぎの瓦の色が違う。y=0 が床の高さ（一階と同じ原点）',(),'slate_one')
def _(m):
    y=2.52; plankfloor(m,7.4,4.9,y+.03,2011,hole=(2.4,3.4,-2.2,-1.0)); oS=[(-3.2,-2.4,.85,1.6),(-.45,.45,.85,1.6),(2.3,3.1,.85,1.6)]
    m.push(Tr(0,y,2.90)); timberwall(m,8.0,2.45,2012,oS); [winframe(m,o,bars=(1,1)) for o in oS]; shut(m,oS[2],.05,2013); m.box((-2.8,1.22,-.02),(.40,.37,.008),'tarwood'); m.box((0,1.22,-.02),(.45,.37,.008),'wax'); m.S.pop()
    m.push(Tr(0,y,-2.40),Ry(pi)); timberwall(m,8.0,2.45,2014,[(-1.5,-.9,.95,1.5)]); m.S.pop(); [(m.push(Tr(s*3.9,y,.25),Ry(s*pi/2)),timberwall(m,5.3,2.45,2015+s,[(-.4,.4,.9,1.6)] if s<0 else ()),m.S.pop()) for s in(-1,1)]
    [gboards(m,s*3.9,.25,s*pi/2,5.5,0,y+2.45,2017+s,[(-.25,.25,.9,1.4)]) for s in(-1,1)]; m.push(Tr(0,y+2.48,.25),Ry(pi/2)); gableroof(m,5.5,8.,2019,'ishi',vg=.28); m.S.pop()
    return m,dict(slim=.005,aod=1.1,rays=26)
@DV('v_yado_soto',(8,3.2,1.6),'宿の外。軒の下の長椅子、履き物を脱ぐ平石、水桶、吊り看板（寝床の形）、灯',(),'timber_grey')
def _(m):
    m.push(Tr(-1.0,0,.45)); m.box((0,.44,0),(1.0,.025,.17),'plank',ch=.006,j=.006); [m.box((x,.21,0),(.045,.21,.14),'greywood') for x in(-.8,.8)]; m.S.pop(); block(m,(1.0,.05,.62),(.62,.07,.34),2031,rd=.04); vat(m,2.05,.40,.24,.46,'v_cut'); m.beam((1.95,2.30,.0),(1.95,2.34,.95),.07,.09,'tarwood'); [m.tube([(1.95,2.30,q),(1.95,2.12,q)],.008,4,'iron') for q in(.45,.85)]; m.box((1.95,1.95,.65),(.018,.17,.27),'greywood',j=.004); m.box((1.972,1.93,.65),(.004,.035,.20),'dyed'); m.box((1.972,2.0,.50),(.004,.05,.035),'linen'); return m,dict(aod=.6,rays=26)
# ---- 1 漁師の夫婦：6×5 寄せ棟の草屋根。西は宿の壁に付く
GF={'S':dict(ops=[DO(.5),(-1.9,-1.35,1.0,1.5)]),'N':{},'E':dict(ops=[(-.3,.3,1.1,1.6)]),'W':None}
@DV('v_gyofu',(6,2.5,5),'1 漁師の夫婦の家の壁。低く、漆喰が厚く残る。戸口は南 x=+0.5。西は宿と壁を共有',wcol(6,5,2.5,GF,'x','hip'))
def _(m): t=shell(m,6,5,2.5,2101,GF,kind='hip',cb=.30,ho=.75); m.push(Tr(0,0,2.23)); shut(m,GF['S']['ops'][1],.12,2102,0); m.S.pop(); return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_gyofu_yane',(7,3.4,6),'1 漁師の夫婦の草屋根。東だけ寄せ棟、西は宿の壁へ突き当たる。古い網を掛けて押さえる',(),'thatch')
def _(m):
    m.push(Tr(0,2.5,0),Ry(pi/2)); strawhip(m,5.,6.,2111,sea=-1,one=1); r=rng(2112); G=[[A([-2.75+.06*math.sin(j)+0*i,-.02,0])*0+A([-(2.88-.36*i),2.88*0+(-.38+.36*i)*1.+.52,-1.9+.40*j+.05*math.sin(i*2+j)]) for j in range(9)] for i in range(7)]
    for i in range(6):
        for j in range(8):
            if r.random()>.1: m.tube([G[i][j],G[i+1][j+1]],.007,3,'burlap',cap=False); m.tube([G[i+1][j],G[i][j+1]],.007,3,'burlap',cap=False)
    m.S.pop(); return m,dict(aod=1.1,rays=26,ang=62)
# ---- 2 五人の家族：5×6 妻入り
@DV('v_gonin',(5,5.,6),'2 五人の家族の家の壁。妻に戸口（x=0）と、卓の見える窓（板の隙間から灯）。東の壁は3の家の土台に付く',wcol(5,6,2.5,(HF:={'S':dict(ops=[DO(0.),(1.15,1.85,1.0,1.6)],ho=.8),'N':{},'E':{},'W':dict(ops=[(.6,1.1,1.1,1.6)])}),'z'))
def _(m):
    t=shell(m,5,6,2.5,2201,HF,ridge='z',cb=.42,ho=1.0); m.push(Tr(0,0,2.73)); shut(m,(1.15,1.85,1.0,1.6),.06,2202,1); m.box((1.5,1.3,-.15),(.35,.30,.006),'wax'); [m.box((-1.75+.13*i,(.62,.70,.78,.90,1.02)[i]*.5+.0,VT/2+.05),(.045,.10,.06),('dyed','linen','burlap','plank','linen')[i],j=.01) for i in range(0)]; m.S.pop()
    return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_gonin_yane',(6,3.2,6.6),'2 五人の家族の草屋根 5×6m。両側に子の植えた草が根付く',(),'thatch')
def _(m): m.push(Tr(0,2.5,0)); rafters(m,4.46,-2.7,2.7,seed=2210,sd=5); straw_roof(m,4.46,6.,2211,sag=.13); roof_skin(m,4.46,6.,2211,sag=.13,moss=1.5); m.S.pop(); return m,dict(aod=1.1,rays=26,ang=62)
# ---- 4 荷を預かる女：二階。下は坂に埋まる。南に、折れて付いた一階
NF={'E':dict(ops=[DO(-2.3+.0),(.9,1.6,1.0,1.6)]),'S':{},'N':{},'W':dict(ops=[(-.5,.5,1.1,1.7)])}
@DV('v_azukari',(5,5,9),'4 荷を預かる女の家の壁。二階建ての石（下は坂に埋まる）と、南へ15度折れた一階の継ぎ足し。戸口は東 z=+2.3。西の下は入り江',wcol(5,6,5.,NF,'z')+[B(.3,4.6,2.,2.,2.5)])
def _(m):
    t=shell(m,5,6,5.0,2301,{**NF,'E':dict(ops=NF['E']['ops']+[(-1.6,-.9,3.4,4.1),(.8,1.5,3.4,4.1)]),'W':dict(ops=[(-.5,.5,1.1,1.7),(.6,1.3,3.4,4.1)],base=-3.)},ridge='z',cb=.7,ho=1.2)
    m.push(Tr(.3,0,4.6),Ry(.27)); shell(m,4,4,2.5,2302,{'S':dict(ops=[(-.3,.4,1.0,1.55)]),'E':{},'W':dict(base=-3.),'N':None},ridge='z',cb=.3); m.S.pop()
    m.push(Tr(2.23,0,0),Ry(pi/2)); [shut(m,o,.10,2303+i,1) for i,o in enumerate(((.9,1.6,1.0,1.6),(-1.6,-.9,3.4,4.1),(.8,1.5,3.4,4.1)))]; m.box((-.2,.98,VT/2+.14),(.55,.025,.16),'plank',j=.004); m.S.pop(); return m,dict(slim=.006,aod=1.,rays=26,tone=t)
@DV('v_azukari_yane',(6,3.6,11),'4 荷を預かる女の屋根。母屋は草、継ぎ足しは板。取り合いに樋の丸太',(),'thatch')
def _(m):
    m.push(Tr(0,5.,0)); rafters(m,4.46,-2.7,2.7,seed=2310,sd=5); straw_roof(m,4.46,6.,2311,sag=.16); roof_skin(m,4.46,6.,2311,sag=.16,moss=1.1); m.S.pop(); m.push(Tr(.3,2.5,4.6),Ry(.27)); gableroof(m,4.,4.,2312,'ita',holes=((1,.9,.6,.35,.5),)); m.S.pop(); return m,dict(aod=1.1,rays=24,ang=62)
# ---- 7 鍵を預かる男：屋根が落ちて梁だけ
@DV('v_kagi',(6,4.5,5),'7 鍵を預かる男の家。6×5m。壁の上が不揃いに崩れ、梁が三本だけ残る。落ちた藁と垂木が床を埋める。戸口は南 x=0（戸は残る）',wcol(6,5,3.,(KF:={'S':dict(ops=[DO(0.),(1.5,2.1,1.1,1.65)]),'N':{},'E':{},'W':dict(ops=[(-.4,.4,1.2,1.8)])}),'x','flat'),plat=[P(0,0,2.4,1.9,.04)])
def _(m):
    r=rng(2401); n1=vn2(2402,9.); T_=[]
    for i,f in enumerate('SNEW'):   # 上端が崩れた壁
        x,z,a,L_=WT[f](6,5); s=KF[f]; ops=[tuple(o) for o in s.get('ops',[])]; tp=lambda q,i=i: 2.75+.75*float(n1(q*.9+i*3,1.))-.9*max(0,1-abs(q-(1.6 if i==0 else -.8))/1.)*(i in(0,2)); L2=L_ if f in 'SN' else L_-.02; cv=cover(2403+i,60.,.55,1.25,ops,spots=((-.9,1.6,.5,.5,1.3),(1.2,1.2,.5,.4,1.2))); ex=lambda u,v,tp=tp,cv=cv: np.minimum(cv(u,v),(np.vectorize(tp)(u)-v)*3-.15); ph,lp=clear_(ops,ex,edge=L_/2,seed=2405+i); m.push(Tr(x,0,z),Ry(a)); vface(m,L2,tp,ops,ph,2403+i,-1.,ends=False,dens=80,pg=.36,lap=lp); innerface(m,L2,tp,ops,2407+i); vtop(m,L2,tp,2409+i,rough=9 if f in 'SN' else 6,n=20); [jambs(m,o,2411+i*3+j,lintel='tar',sill=o[2]>.3) for j,o in enumerate(ops)]
        if f in 'SN': [(m.push(Tr(q*(L_/2-.27),0,0)),quoin(m,tp(q*2.7)-.05,-1.,2415+i+q*5,arms=((-q,0),(0,-1))),m.S.pop()) for q in(-1,1)]
        [(m.push(Tr(p0,0,VT/2)),skirt(m,w,2420+i+int(p0*3),D_=.6,stones=1.8,ends=0),m.S.pop()) for p0,w in(((-1.75,2.4),(1.75,2.4)) if i==0 else ((0,L_-.2),))]; [grow(m,(q,tp(q),0),(0,1,0),.18,'ledge') for q in np.linspace(-L_/2+.2,L_/2-.2,7)]; T_.append((x,z,a,L_,stain(L_,2430+i,line=.4,damp=.35))); m.S.pop()
    for x,e in((-1.9,0),(-.3,.25),(1.5,-.9)): m.beam((x,2.95,-2.35),(x+e*.2,2.98+min(0,e),2.35 if e>-.5 else .6),.18,.21,'tarwood',j=.012,ch=.01); [m.tube([(x,3.0,s*2.3),(x+.05,3.0+1.35*(.5 if e else 1),s*(1.05 if e else .1))],[.06,.045],6,'bark',rough=.09) for s in(-1,1) if not(e<0 and s>0)]
    m.beam((1.6,2.0,.7),(1.9,.15,1.6),.17,.20,'tarwood',j=.012); [m.tube([(r.uniform(-2.2,2.2),.12+.25*r.random(),r.uniform(-1.8,1.8)),(r.uniform(-2.3,2.3),.15+.7*r.random(),r.uniform(-1.9,1.9))],[.055,.040],5,'bark',rough=.1,seed=i) for i in range(11)]
    for cx,cz,rx,rz,h_ in((-1.3,-.9,1.1,.9,.42),(1.3,-.7,1.0,1.0,.55),(-1.6,1.1,.8,.6,.25)): m.push(Tr(cx,.02,cz)); mound(m,rx,rz,h_,'thatch',int(cx*9)+30,16,4); straw(m,(0,h_*.6,0),rx*.9,rz*.9,60,r,.42,.12); m.S.pop(); grow(m,(cx,h_*.7,cz),(0,1,0),.4,'ledge')
    def tone(P_,N,I,iv,n):
        q=np.ones(len(P_))
        for x,z,a,L_,f in T_: dx,dz=P_[:,0]-x,P_[:,2]-z; u=dx*math.cos(a)-dz*math.sin(a); w=dx*math.sin(a)+dz*math.cos(a); q=np.where((np.abs(u)<L_/2+.05)&(np.abs(w)<.8),np.minimum(q,f(np.stack([u,P_[:,1],w],1),N,I,iv,n)),q)
        return q
    return m,dict(slim=.006,aod=1.,rays=26,tone=tone)
# ---- 8 魚を干す女：海へ下る片流れ、高床。下は舟の物置
@DV('v_hosu',(6,2.5,5),'8 魚を干す女の家。6×5m。床は地面から2.5m高い。下は石の柱と奥の壁だけの舟の物置で、南が開く。床の上は板壁。戸口は南 x=+1.4、外に縁と梯子段',[B(0,-2.23,3.,VT/2,2.3,-3)]+[B(x,z,.3,.3,-.1,-3) for x in(-2.7,2.7) for z in(-.2,2.2)]+[B(0,-2.385,3.,.05,4.8),B(-2.885,0,.05,2.45,2.5),B(2.885,0,.05,2.45,2.5),B(-1.04,2.385,1.96,.05,2.45),B(2.44,2.385,.56,.05,2.45)],'timber_grey',plat=[P(0,0,2.9,2.4,.02),P(1.8,3.10,.9,.6,0),P(-.46,3.12,.55,1.61,-2.5,0,pi/2)])
def _(m):
    r=rng(2501); y0=-2.5; m.push(Tr(0,0,-2.23),Ry(pi)); vface(m,6.,lambda x: 2.4 if False else -.12,(),None,2502,-3.5,ends=False,dens=80); m.S.pop(); m.push(Tr(0,0,-2.23)); vface(m,6.,lambda x: -.12,(),None,2503,-3.5,ends=False,dens=60,amp=.05); m.S.pop()
    for x in(-2.7,2.7):
        for z in(-.2,2.2): [block(m,(x+r.uniform(-.02,.02),y0-.3+.29*i+.145,z),(.27-.004*i,.143,.27-.004*i),2510+i+int(x*9+z*3),skip=((1,-1),(1,1)) if i<8 else ((1,-1),)) for i in range(9)]
        m.push(Tr(x,0,-1.2),Ry(pi/2)); vface(m,1.6,lambda q: -.12,(),None,2520,-3.5,ends=False,dens=60); m.S.pop(); m.push(Tr(x,0,-1.2),Ry(-pi/2)); vface(m,1.6,lambda q: -.12,(),None,2521,-3.5,ends=False,dens=60); m.S.pop()
    [m.beam((-3.,-.17,z),(3.,-.17,z),.18,.20,'tarwood',j=.008,ch=.01) for z in(-2.2,-.2,2.2)]; [m.beam((x,-.03,-2.4),(x,-.05,2.55),.12,.14,'greywood',j=.005) for x in np.arange(-2.7,2.8,.9)]; m.push(Tr(0,.02,0)); plankfloor(m,6.,4.95,.02,2530); m.S.pop()
    yt=lambda q: 2.45; m.push(Tr(0,.02,2.42)); boardwall(m,-2.95,2.95,0,yt,0,2531,[(.92,1.88,0,1.98),(-1.9,-1.1,.95,1.6)]); shut(m,(-1.9,-1.1,.95,1.6),.02,2532,1); [m.box((x,1.0,.02),(.05,1.0,.07),'tarwood') for x in(.88,1.92)]; m.box((1.4,2.02,.02),(.60,.06,.08),'tarwood'); m.S.pop()
    m.push(Tr(0,.02,-2.42),Ry(pi)); boardwall(m,-2.95,2.95,0,lambda q: 4.9,0,2533,[(-.6,.0,3.2,3.7)]); m.S.pop(); [(m.push(Tr(s*2.92,.02,0),Ry(s*pi/2)),boardwall(m,-2.42,2.42,0,lambda q,s=s: 2.45+2.45*(q*s+2.42)/4.84,0,2534+s),m.S.pop()) for s in(-1,1)]
    [m.box((-1.9+.32*k+r.uniform(-.01,.01),-2.5+.25*(k+1)-.03,3.12),(.165,.022,.52),('greywood','plank')[k%2],j=.008,rz=r.normal(0,.02)) for k in range(10)]; [m.beam((-2.1,-2.62,3.12+s*.42),(1.05,-.16,3.12+s*.42),.06,.20,'greywood',j=.004) for s in(-1,1)]; m.push(Tr(1.8,-.02,3.10)); plankfloor(m,1.8,1.2,0,2536); m.S.pop(); [m.tube([(x,-3.,3.62),(x,.95,3.62)],[.06,.045],6,'bark',rough=.08) for x in(1.0,2.6)]; m.tube([(.95,.95,3.62),(1.8,.92,3.64),(2.65,.95,3.62)],.033,6,'bark',rough=.08); return m,dict(slim=.005,aod=1.1,rays=26)
@DV('v_hosu_yane',(6.8,3.2,6),'8 魚を干す女の屋根。海（南）へ下る板の片流れ。軒の下に竿が三本、干した魚',(),'timber_grey')
def _(m):
    m.push(Tr(0,2.47,0),Ry(-pi/2)); slabs(m,2.5,-2.5-.3,0,.49,lambda x: (-3.25,3.25),2541,'ita',.45,holes=((-.4,-1.6,.4,.6),)); r=rng(2542); [m.tube([(x,(2.5-x)*.49+.12,q) for q in np.linspace(-3.1,3.1,5)],.03,5,'bark',rough=.09) for x in(1.6,-1.2)]
    for i in range(12): x=(1.6,-1.2)[i%2]+.10; z=-2.9+.5*i; g=r.uniform(.10,.16); m.push(Tr(x,(2.5-x)*.49+.06,z),Rz(-.456),Ry(r.uniform(0,6))); pebble_(m,g,g*.55,g*.8,r); m.S.pop()
    m.S.pop()
    for k,z in enumerate((2.95,3.15)):
        m.tube([(-2.8,2.02-.06*k,z),(0,1.99-.06*k,z),(.7,2.01-.06*k,z)],.022,5,'bark')
        for i in range(15): x=-2.65+.215*i+r.uniform(-.03,.03); l=r.uniform(.26,.40); y=2.0-.06*k; a=r.uniform(-.4,.4); V=[(x,y,z),(x+.045*math.cos(a),y-l*.30,z+.045*math.sin(a)),(x+.012,y-l*.80,z),(x+.05*math.cos(a),y-l,z+.05*math.sin(a)),(x-.05*math.cos(a),y-l,z-.05*math.sin(a)),(x-.012,y-l*.80,z),(x-.045*math.cos(a),y-l*.30,z-.045*math.sin(a))]; F=[(0,1,6),(1,2,5),(1,5,6),(2,3,4),(2,4,5)]; m.add(V,F+[f[::-1] for f in F],'fish')
    return m,dict(slim=.004,aod=1.1,rays=24)
# ---- 9 鐘直しの鍛冶：8×5 寄せ棟、南が大きく開いた仕事場、石の煙出し
JF={'S':dict(ops=[(-2.6,.6,0,2.35),(1.9,2.6,1.1,1.7)],cb=.9),'N':dict(cb=3.),'E':{},'W':dict(ops=[(-.5,.5,1.1,1.8)])}
@DV('v_kaji',(8,3.,5),'9 鐘直しの鍛冶の壁。黒ずんだ石。南に幅3.2mの仕事場の口（戸は無い）。南の右に小窓',wcol(8,5,3.,JF,'x','hip'),plat=[P(0,0,3.4,1.9,.03)])
def _(m):
    t=shell(m,8,5,3.0,2601,JF,kind='hip',cb=.9,ho=1.4,lints=('tar','stone')); m.beam((-2.95,2.47,2.23),(.95,2.47,2.23),.34,.30,'tarwood',j=.01,ch=.015); m.tube([(-1.0,0,2.25),(-1.02,1.2,2.25),(-1.,2.34,2.23)],[.13,.115,.12],9,'greywood',rough=.05); [m.beam((-1.0,1.85,2.25),(-1.+s*.5,2.33,2.25),.10,.10,'greywood') for s in(-1,1)]; m.push(Tr(0,.03,0)); flagfloor(m,6.9,3.9,2602,dens=45); m.S.pop()
    f=lambda P_,N,I,iv,n: t(P_,N,I,iv,n)*(1-.45*np.exp(-((P_[:,0]-2.0)/2.2)**2)*np.clip((P_[:,1]-.6)/2.,0,1)*(np.abs(P_[:,2])<2.25))*.86; return m,dict(slim=.006,aod=1.,rays=28,tone=f)
@DV('v_kaji_yane',(9,3.2,6),'9 鐘直しの鍛冶の屋根。寄せ棟、石の瓦。煤で黒い',(),'slate_one')
def _(m): m.push(Tr(0,3.,0),Ry(pi/2)); hiproof(m,5.,8.,2611,'ishi',ov=.36,holes=((-1,-1.2,2.2,.35,.4),)); m.S.pop(); return m,dict(slim=.005,aod=1.1,rays=26,tone=lambda P_,N,I,iv,n: 1-.4*np.exp(-((P_[:,0]-2.6)/1.8)**2-((P_[:,2]+1.3)/1.6)**2))
@DV('v_kaji_ento',(2.3,10,2.3),'9 の石の煙出し。2m角、床から9m。上へ細り、口は煤で真っ黒。北東の角に控え、鳥の来る横木。遠くからの目印',[B(0,0,w_,w_,h_,b_) for w_,b_,h_ in((1.015,-3,2.),(.955,2.,3.6),(.89,3.6,5.2),(.825,5.2,6.8),(.765,6.8,8.4),(.72,8.4,9.62))],'v_rubble')
def _(m):
    r=rng(2621); w=lambda y: 1.02-.040*max(0,y-1.)
    for i in range(4):
        m.push(Ry(i*pi/2)); n_=5; ys=[-1.,1.,3.,5.,7.,8.9]
        for a,b in zip(ys[:-1],ys[1:]): vface(m,2*w((a+b)/2)-.03,lambda x,b=b: b,(),lambda x,y,i=i: (.9-y)*.8+.8*vn2(2622+i,9.)(x,y)-.5,2623+i,a,ends=False,dens=70,amp=.06,zf=w((a+b)/2)-.03,bulge=.01,pg=.4)
        m.S.pop()
    for sx in(-1,1):
        for sz in(-1,1):
            y=-1.; k=0
            while y<8.88: h=r.uniform(.28,.46); h=8.9-y if y+h>8.7 else h; a,b=(.26,.15) if (k+sx*sz)%2 else (.15,.26); q=w(y+h/2)+.012; block(m,(sx*(q-a),y+h/2,sz*(q-b)),(a,h/2-.002,b),2630+k+sx*7+sz*3,skip=((0,-sx),(2,-sz),(1,1),(1,-1))); y+=h; k+=1
    for y,e in((8.96,.10),(3.0,.05)): [block(m,(s*.44*w(y)*2*.5+s*.0,y,q*w(y)),(.46*w(y),.07,.14+e),2650+int(s*3+q*5+y),skip=((1,-1),)) for s in(-1,1) for q in(-1,1)]; [block(m,(q*w(y),y,0),(.14+e,.07,.80*w(y)),2660+int(q*5+y),skip=((1,-1),)) for q in(-1,1)]
    [block(m,(sx*.55,9.28,sz*.55),(.13,.25,.13),2670+sx*3+sz) for sx in(-1,1) for sz in(-1,1)]; [block(m,(0,9.60,s*.38),(.80,.06,.40),2675+s) for s in(-1,1)]; m.box((0,8.92,0),(.6,.01,.6),'tarwood'); m.beam((-1.3,7.6,1.0),(1.4,7.62,1.0),.07,.08,'greywood')
    [grow(m,(q*1.05,3.1,s*1.05),(0,1,0),.10,'ledge') for q in(-.5,.5) for s in(-1,1)]; return m,dict(slim=.008,aod=1.,rays=26,tone=lambda P_,N,I,iv,n: 1-.72*np.clip((P_[:,1]-6.6-.5*vn2(2680,8.)(P_[:,0]+P_[:,2],P_[:,1]))/2.6,0,1))
# ---- 10 縫い物の老女：6×4 小さな寄せ棟
@DV('v_nuu',(6,2.5,4),'10 縫い物の老女の家の壁。小さく低い。白い漆喰に、子らの手の形。戸口は南 x=0',wcol(6,4,2.5,(RF:={'S':dict(ops=[DO(0.),(1.3,1.95,1.0,1.55),(-1.9,-1.35,1.0,1.5)]),'N':dict(cb=.9),'E':{},'W':{}}),'x','hip'))
def _(m):
    t=shell(m,6,4,2.5,2701,RF,kind='hip',cb=.26,ho=.6); m.push(Tr(0,0,1.73)); shut(m,(1.3,1.95,1.0,1.55),.10,2702,1); shut(m,(-1.9,-1.35,1.0,1.5),.10,2703,0)
    for i,(x,y,a) in enumerate(((.82,.95,.2),(.98,.82,-.1),(.86,.70,.4),(1.04,1.10,0),(.78,1.18,-.3))):   # 手の形
        q=.032+.004*(i%3); z=VT/2+.034; m.push(Tr(x,y,z),Rz(a)); m.ext(A([(math.cos(k)*q,math.sin(k)*q*1.1) for k in np.linspace(0,2*pi,8)[:-1]]),(),0,.0015,'dyed'); [m.ext(A([(-.006+u,q*.8),(.006+u,q*.8),(.006+u*1.5,q*2.2-abs(u)*.5),(-.006+u*1.5,q*2.2-abs(u)*.5)]),(),0,.0015,'dyed') for u in(-.022,-.007,.008,.022)]; m.S.pop()
    m.S.pop(); return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_nuu_yane',(7,3.,5),'10 縫い物の老女の草屋根。寄せ棟',(),'thatch')
def _(m): m.push(Tr(0,2.5,0),Ry(pi/2)); strawhip(m,4.,6.,2711,sea=-1,sag=.08,th=.34); m.S.pop(); return m,dict(aod=1.1,rays=26,ang=62)
# ---- 11 抜けた若者の家：4×4 細い二階。岩を背負う
@DV('v_wakamono',(4,2.5,4),'11 抜けた若者の家の一階。石。南に戸口 x=-0.4（開いたまま）。北は岩に埋まる',wcol(4,4,2.5,(WF:={'S':dict(ops=[DO(-.4),(.8,1.35,1.1,1.6)]),'N':None,'E':dict(base=-3.),'W':{}}),'x','flat'))
def _(m): t=shell(m,4,4,2.5,2801,WF,kind='flat',cb=.8,ho=1.3); return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_wakamono_yane',(4.8,5.,4.8),'11 抜けた若者の家の二階と屋根。板壁の細い二階、窓は開いたまま布がはためいた形で残る。板葺きの半分が風で剥がれ、垂木が見える',(),'timber_grey')
def _(m):
    y=2.52; [m.beam((x,2.44,-1.9),(x,2.44,2.25),.15,.17,'greywood') for x in(-1.7,-.6,.6,1.7)]; plankfloor(m,3.8,3.9,y+.02,2811); W_=(-.55,.45,.8,1.65)
    m.push(Tr(0,y,1.88)); boardwall(m,-1.92,1.92,0,lambda q: 2.4+2.-abs(q)-.1,0,2812,[W_]); [m.box((x,1.22,.03),(.05,.50,.05),'plank') for x in(-.6,.5)]; [m.box((-.05,q,.03),(.60,.05,.05),'plank') for q in(.77,1.70)]; [m.box((-.82+.0,1.22,.10),(.24,.42,.014),'greywood',ry=.5)]; m.sheet(lambda u,v: A([-.5+.62*u+.10*v,1.60-1.0*v+.05*math.sin(u*8),.06+.42*math.sin(v*1.9)*(.6+.4*math.sin(u*5))]),7,8,'linen',.006,lambda u,v: v<.86+.14*math.sin(u*13)); m.S.pop()
    m.push(Tr(0,y,-1.88),Ry(pi)); boardwall(m,-1.92,1.92,0,lambda q: 2.4+2.-abs(q)-.1,0,2813); m.S.pop(); [(m.push(Tr(s*1.88,y,0),Ry(s*pi/2)),boardwall(m,-1.9,1.9,0,lambda q: 2.42,0,2814+s,[(-.3,.4,.9,1.5)] if s>0 else ()),m.S.pop()) for s in(-1,1)]
    m.push(Tr(0,y+2.45,0)); gableroof(m,4.,4.,2816,'ita',vg=.28,holes=((-1,-1.0,-.7,.8,.95),(-1,-1.7,.9,.5,.8),(1,.6,1.2,.3,.4)),stones=5); m.S.pop(); return m,dict(slim=.004,aod=1.1,rays=24)
# ---- 12 長の家：8×5 広間、石の塔屋 5×5 11m
OF={'S':dict(ops=[(-.62,.62,0,2.2),(-2.9,-2.3,1.1,2.0),(2.3,2.9,1.1,2.0)]),'N':dict(ops=[(-.4,.2,1.5,2.1)]),'E':dict(ops=[(-.35,.35,1.2,2.1)]),'W':{}}
@DV('v_osa',(8,3.,5),'12 長の家・広間の壁。切石の額縁の大きな戸口（幅1.24m、南 x=0）と縦長の窓。漆喰は塗り直されて新しい',wcol(8,5,3.,OF,'x'))
def _(m): t=shell(m,8,5,3.0,2901,OF,cb=.36,ho=.85,lints=('stone',)); m.push(Tr(0,0,2.23)); [winframe(m,o,bars=(1,2)) for o in OF['S']['ops'][1:]]; [m.box((o[0]+.3,1.55,-.04),(.3,.45,.006),'tarwood') for o in OF['S']['ops'][1:]]; block(m,(0,2.42,VT/2+.03),(.34,.12,.06),2902); m.S.pop(); return m,dict(slim=.006,aod=.9,rays=28,tone=t)
@DV('v_osa_yane',(9,3.2,6),'12 長の家の屋根。石の瓦の切妻。両端に石の飾り',(),'slate_one')
def _(m): m.push(Tr(0,3.,0),Ry(pi/2)); gableroof(m,5.,8.,2911,'ishi',vg=.20,ov=.34); m.S.pop(); [m.lathe([(.0,0),(0,0)],3) if False else block(m,(s*4.15,5.75,0),(.12,.26,.15),2912+s) for s in(-1,1)]; return m,dict(slim=.005,aod=1.1,rays=26)
@DV('v_osa_to',(5.4,12,5.4),'12 長の塔屋。5×5m、床から10.6m。上に鋸の胸壁、三段の細い窓、東の角に一段高い見張り、旗竿。村でいちばん高い石の建物で、遠くからの目印',[B(0,0,2.5,2.5,10.6)],'masonry')
def _(m):
    r=rng(2921); Hh=10.; w=2.5
    for i in range(4):
        ops=[(-.18,.18,2.6,3.7),(-.18,.18,5.6,6.7),(-.5,.5,8.2,9.3)] if i!=3 else [(-.18,.18,5.6,6.7)]; m.push(Ry(i*pi/2)); cv=cover(2922+i,60.,1.2,1.5,ops,spots=((-1.2,3.0,.7,.9,1.2),(1.0,6.5,.8,1.,1.3),(-.6,8.6,.7,.5,1.2))); ph,lp=clear_(ops,cv,edge=w,seed=2923+i); vface(m,2*w-.02,lambda x: Hh,ops,lambda x,y: np.minimum(ph(x,y),.32),2924+i,-1.2,ends=False,dens=55,zf=w-.03,pg=.45,lap=lp,tile=2.); m.push(Tr(0,0,w-.27)); [jambs(m,o,2926+i*4+j,lintel='stone',sill=1,thin=1) for j,o in enumerate(ops)]; [m.box(((o[0]+o[1])/2,(o[2]+o[3])/2,-.10),((o[1]-o[0])/2,(o[3]-o[2])/2,.01),'tarwood') for o in ops]; m.S.pop()
        [block(m,(x,Hh+.02,w-.02),(.62,.10,.22),2930+i*5+k,skip=((1,-1),)) for k,x in enumerate((-1.87,-.62,.62,1.87))]; [block(m,(x,Hh+.52,w-.17),(.40,.42,.20),2940+i*5+k,skip=((1,-1),)) for k,x in enumerate((-2.05,-.70,.70,2.05)) if not(i==1 and k==2)]; [m.beam((x,Hh-.28,w-.1),(x,Hh-.10,w+.18),.14,.16,'greywood') for x in(-1.9,-.65,.65,1.9)]
        for k in range(5): grow(m,(r.uniform(-2.2,2.2),Hh+.13,w-.02),(0,1,0),.12,'ledge')
        m.S.pop()
    for sx in(-1,1):
        for sz in(-1,1): m.push(Tr(sx*(w-.27),0,sz*(w-.27))); quoin(m,Hh,-1.,2950+sx*3+sz,arms=((-sx,0),(0,-sz))); m.S.pop()
    m.push(Tr(0,Hh+.05,0)); plankfloor(m,4.6,4.6,0,2960); m.S.pop(); m.tube([(1.9,Hh,-1.9),(1.92,Hh+1.9,-1.9),(1.95,Hh+3.9,-1.88)],[.07,.06,.04],7,'greywood',rough=.05); m.sheet(lambda u,v: A([1.95+1.5*u,Hh+3.75-.55*v-.35*u*u+.05*math.sin(u*9),-1.88+.12*math.sin(u*7+v*2)]),9,5,'dyed',.006,lambda u,v: u<.88+.12*math.sin(v*11)); return m,dict(slim=.010,aod=1.,rays=24)
# ---- 13 舟大工：5(x)… 4×5 の母屋に、斜めの二階を継ぎ足す
@DV('v_funadaiku',(9,5,7),'13 舟大工の家の壁。母屋4×5m（棟は x）と、17度折れて継いだ4×6m二階。継ぎ足しの下は開いた仕事場。戸口は南 x=0',wcol(4,5,2.5,(FF:={'S':dict(ops=[DO(0.),(1.05,1.6,1.,1.55)] if False else [DO(0.)]),'N':{},'E':None,'W':dict(ops=[(-.35,.35,1.,1.6)])}),'x')+[B(3.6+1.7,-1.,.25,2.4,2.4),B(3.4,-3.2,1.9,.25,2.4)])
def _(m):
    t=shell(m,4,5,2.5,3001,FF,cb=.5,ho=1.2); m.push(Tr(3.6,0,-.4),Ry(-.3)); shell(m,4,6,2.5,3002,{'S':None,'N':{},'E':dict(ops=[(-.4,.5,1.,1.7)]),'W':None},ridge='z',kind='flat',cb=.8); m.beam((-1.95,2.32,2.7),(1.95,2.32,2.7),.24,.26,'tarwood',ch=.012,j=.008); [m.tube([(x,-.2,2.7),(x,2.2,2.7)],[.12,.11],8,'greywood',rough=.06) for x in(-1.8,0)]; m.S.pop(); return m,dict(slim=.006,aod=.9,rays=26,tone=t)
@DV('v_funadaiku_yane',(10,6,8),'13 舟大工の屋根と二階。船の外板を切って張った二階の壁（反りがそのまま残る）、板葺き。棟が折れ、取り合いに舟の舳先を伏せて雨除けにする',(),'timber_grey')
def _(m):
    m.push(Tr(0,2.5,0),Ry(pi/2)); gableroof(m,5.,4.,3011,'ita',stones=4); m.S.pop(); m.push(Tr(3.6,2.5,-.4),Ry(-.3)); r=rng(3012); plankfloor(m,3.9,5.9,.04,3013)
    def hull(L_,H,ops,sd,gk=0):   # 横張り。反った板
        q=0; k=0
        while q<H+gk-.05:
            h=r.uniform(.17,.25); half=L_/2 if q<H else max(.05,L_/2-(q-H)); xs=[(-half,half)]
            for o in ops:
                if o[2]-.05<q+h/2<o[3]+.05: xs=[t for a,b in xs for t in((a,min(b,o[0])),(max(a,o[1]),b)) if t[1]-t[0]>.1]
            for a,b in xs: b2=r.uniform(.0,.05); V=[]; n=max(2,int((b-a)/1.1)); bar4(m,[[A([a+(b-a)*i/n,q,.02+b2*math.sin(pi*i/n)]),A([a+(b-a)*i/n,q+h+.03,-.01+b2*math.sin(pi*i/n)]),A([a+(b-a)*i/n,q+h+.03,.02+b2*math.sin(pi*i/n)]),A([a+(b-a)*i/n,q,.055+b2*math.sin(pi*i/n)])] for i in range(n+1)],('greywood','tarwood','plank','greywood','timber_red' if k==4 else 'greywood')[k%5],g=0)
            q+=h; k+=1
        [m.box((x,H/2,-.07),(.055,H/2,.055),'plank') for x in np.linspace(-L_/2+.06,L_/2-.06,5)]
    for x,z,a,L_,ops,gk in((0,2.92,0,4.,[(-.6,.6,.7,1.7)],2.),(0,-2.92,pi,4.,[],2.),(1.92,0,pi/2,6.,[(-1.6,-.9,.9,1.6),(.9,1.6,.9,1.6)],0),(-1.92,0,-pi/2,6.,[(.8,1.5,.9,1.6)],0)): m.push(Tr(x,.05,z),Ry(a)); hull(L_,2.45,ops,0,gk); [winframe(m,o,bars=(1,0)) for o in ops]; m.S.pop()
    m.push(Tr(0,2.5,0)); gableroof(m,4.,6.,3015,'ita',stones=5,holes=((1,.8,-1.4,.35,.6),)); m.S.pop(); m.S.pop()
    m.push(Tr(1.75,5.05,.1),Rz(-.25),Rx(.35)); [m.sheet(lambda u,v,s=s: A([s*(.62*math.sin(min(1,(1-u)*1.35)*pi/2))*math.cos(v*1.2),.34*math.sin(v*1.2)*(.5+.5*(1-u)),-1.0+2.1*u]),9,5,'tarwood',.03) for s in(-1,1)]; m.S.pop(); return m,dict(slim=.004,aod=1.1,rays=24)
# ---- 小屋三つ
@DV('v_amigoya',(4.6,4.7,4.6),'網小屋 4×4m。南が開いた板の小屋。梁に網を掛ける',[B(0,-1.885,1.95,.05,2.5),B(0,-1.885,1.2,.05,3.3,2.5),B(-1.885,0,.05,1.95,2.45),B(1.885,0,.05,1.95,2.45),C(-1.85,1.92,.10,2.4),C(1.85,1.92,.10,2.4)],'timber_grey')
def _(m):
    r=rng(3101); [(m.push(Tr(x,-.05,z),Ry(a)),boardwall(m,-1.95,1.95,0,(lambda q: 2.5) if a in(pi/2,-pi/2) else (lambda q: 2.45+2.-abs(q)),0,3102+i),m.S.pop()) for i,(x,z,a) in enumerate(((0,-1.92,pi),(1.92,0,pi/2),(-1.92,0,-pi/2)))]; [m.tube([(x,-.4,1.92),(x,2.45,1.92)],[.10,.085],7,'bark',rough=.08) for x in(-1.85,1.85)]; m.beam((-2.,2.45,1.92),(2.,2.45,1.92),.15,.17,'greywood',j=.006); m.push(Tr(0,2.5,0)); gableroof(m,4.,4.,3105,'ita',holes=((-1,-1.2,.8,.4,.5),)); m.S.pop()
    for z0,l in((.9,1.5),(-.2,1.8),(-1.1,1.3)):
        G=[[A([-1.5+.30*i,2.30-.28*math.sin(i/10*pi)-l*(j/6)*(1+.12*math.sin(i*1.7)),z0+.05*math.sin(i*2+j)]) for j in range(7)] for i in range(11)]; [(m.tube([G[i][j],G[i+1][j+1]],.007,3,'burlap',cap=False),m.tube([G[i+1][j],G[i][j+1]],.007,3,'burlap',cap=False)) for i in range(10) for j in range(6) if r.random()>.08]; m.beam((-1.8,2.36,z0),(1.8,2.36,z0),.10,.12,'greywood')
    return m,dict(slim=.004,aod=1.1,rays=24)
@DV('v_funagoya',(8.8,5.4,4.9),'舟小屋 8×4m。西の妻が坂へ開く。瀝青を塗った板、太い柱、棟に滑車。中に舟一艘ぶんの台',[B(0,1.885,3.95,.05,3.05),B(0,-1.885,3.95,.05,3.05),B(3.885,0,.05,1.95,3.1),B(3.885,0,.05,1.2,3.9,3.1),C(-3.85,-1.8,.14,3.),C(-3.85,1.8,.14,3.)],'timber_tar')
def _(m):
    T_=('tarwood','tarwood','tarwood','greywood'); [(m.push(Tr(0,-.1,s*1.92),Ry(0 if s>0 else pi)),boardwall(m,-3.95,3.95,0,lambda q: 3.15,0,3201+s,[(-1.2,-.3,1.2,1.9)] if s>0 else (),mat=T_),m.S.pop()) for s in(-1,1)]; m.push(Tr(3.92,-.1,0),Ry(pi/2)); boardwall(m,-1.95,1.95,0,lambda q: 3.1+2.-abs(q),0,3204,mat=T_); m.S.pop(); m.push(Tr(-3.92,3.1,0),Ry(-pi/2)); boardwall(m,-1.95,1.95,0,lambda q: 1.95-abs(q)+.02,0,3205,[(-.35,.35,.3,.95)],mat=T_); m.S.pop()
    [m.tube([(x,-.6,z),(x,3.05,z)],[.14,.12],8,'greywood',rough=.06) for x in(-3.85,-1.3,1.3) for z in(-1.8,1.8)]; [m.beam((x,3.05,-1.95),(x,3.05,1.95),.17,.20,'tarwood',j=.006) for x in(-3.85,-1.3,1.3,3.7)]; m.push(Tr(0,3.1,0),Ry(pi/2)); gableroof(m,4.,8.,3206,'tar',vg=.32,stones=8,holes=((1,1.1,1.8,.4,.7),)); m.S.pop(); m.beam((-3.6,4.75,0),(-5.0,4.8,0),.14,.17,'tarwood'); m.tube([(-4.8,4.70,0),(-4.82,3.2,.02),(-4.78,2.2,0)],.014,5,'burlap'); m.lathe([(.04,0),(.09,.02),(.09,.05),(.04,.07)],8,'iron') if False else None
    for x in(-2.6,-.6,1.4): m.beam((x,.10,-.75),(x,.10,.75),.16,.18,'greywood',j=.008); [m.beam((x,.18,s*.55),(x,.55,s*.75),.10,.10,'greywood') for s in(-1,1)]
    return m,dict(slim=.004,aod=1.2,rays=24)
@DV('v_ibushi',(3.8,4.6,4.8),'燻し小屋 3×4m。隙間だらけの黒い板、棟に煙出しの小屋根、煙で上半分が真っ黒。中に魚の竿。戸口は南',[B(0,-1.885,1.46,.05,2.6),B(-1.385,0,.05,1.95,2.45),B(1.385,0,.05,1.95,2.45),B(-.96,1.885,.5,.05,2.45),B(.96,1.885,.5,.05,2.45)],'timber_tar')
def _(m):
    r=rng(3301); T_=('tarwood','tarwood','greywood'); [(m.push(Tr(x,-.05,z),Ry(a)),boardwall(m,-L_/2+.04,L_/2-.04,0,(lambda q: 2.5) if abs(a)==pi/2 else (lambda q: 2.45+1.5-abs(q)),0,3302+i,ops,mat=T_),m.S.pop()) for i,(x,z,a,L_,ops) in enumerate(((0,1.92,0,3.,[(-.45,.45,0,1.9)]),(0,-1.92,pi,3.,[]),(1.42,0,pi/2,4.,[]),(-1.42,0,-pi/2,4.,[])))]; m.push(Tr(0,2.5,0)); gableroof(m,3.,4.,3306,'tar',holes=((1,.15,0,.3,.5),(-1,-.15,0,.3,.5)),stones=3); m.S.pop()
    [m.beam((s*.36,3.7,z),(s*.36,4.45,z),.07,.07,'tarwood') for s in(-1,1) for z in(-.45,.45)]; m.push(Tr(0,4.45,0)); [m.box((s*.28,.13,0),(.36,.014,.68),'tarwood',rz=-s*.6) for s in(-1,1)]; m.S.pop(); [m.box((s*.36,3.95+.16*k,0),(.012,.05,.42),'tarwood',rz=s*.5) for s in(-1,1) for k in range(3)]
    for y in(1.7,2.1): [m.tube([(-1.35,y,z),(1.35,y,z)],.02,5,'greywood') for z in(-1.2,-.4,.5)]
    for i in range(26): x=r.uniform(-1.2,1.2); z=(-1.2,-.4,.5)[i%3]; y=(1.7,2.1)[i%2]; l=r.uniform(.25,.36); a=r.uniform(0,3); V=[(x,y,z),(x+.04*math.cos(a),y-l*.3,z+.04*math.sin(a)),(x,y-l,z),(x-.04*math.cos(a),y-l*.3,z-.04*math.sin(a))]; m.add(V,[(0,1,3),(1,2,3),(0,3,1),(1,3,2)],'fish')
    m.push(Tr(0,.0,0)); mound(m,.5,.4,.14,'ash',3,12,3); m.S.pop(); return m,dict(slim=.004,aod=1.1,rays=24,tone=lambda P_,N,I,iv,n: 1-.45*np.clip((P_[:,1]-1.2)/1.6,0,1))
# ───────── 忘れ村：石段・塀・橋。寸法は箱の班の land.py から（tools では作り直さない。数が変わったら dan.json から mk_g.py で書き直す）─────────
DAN_=json.loads('''{"dan":{"dan_01_0":{"n":"狭い口","o":[-8.1,16.096,27.3],"st":[[-0.053,-2.145,6.502,3.095,0.94,0.223,1.0],[-0.039,-1.905,6.178,3.103,0.94,0.201,1.0],[-0.029,-1.688,5.899,3.11,0.94,0.178,1.0],[-0.022,-1.467,5.643,3.115,0.94,0.179,1.0],[-0.015,-1.25,5.385,3.12,0.94,0.179,1.0],[-0.01,-1.048,5.125,3.124,0.94,0.18,1.0],[-0.006,-0.838,4.84,3.129,0.94,0.206,1.0],[-0.002,-0.625,4.453,3.134,0.94,0.282,1.0],[0.0,-0.214,0.576,3.142,0.94,0.259,1.0],[0.0,0.02,0.184,3.142,0.94,0.234,1.0],[0.0,0.25,-0.158,3.142,0.94,0.208,1.0],[0.0,0.457,-0.447,3.142,0.94,0.182,1.0],[0.0,0.673,-0.71,3.142,0.94,0.181,1.0],[0.0,0.894,-0.972,3.142,0.94,0.181,1.0],[0.0,1.115,-1.233,3.142,0.94,0.18,1.0],[0.0,1.333,-1.491,3.142,0.94,0.179,1.0],[0.0,1.543,-1.748,3.142,0.94,0.177,1.0],[0.0,1.778,-2.026,3.142,0.94,0.201,1.0],[0.0,1.988,-2.325,3.142,0.94,0.198,1.0],[0.0,2.19,-2.641,3.142,0.94,0.219,1.0],[0.0,2.4,-3.087,3.142,0.94,0.327,1.0]],"wood":false,"worn":true},"dan_03_0":{"n":"沢沿いの登り","o":[13.95,15.909,29.415],"st":[[0.0,-1.968,2.887,3.142,0.89,0.275,1.0],[0.0,-1.743,2.463,3.142,0.89,0.25,1.0],[0.0,-1.516,2.087,3.142,0.89,0.225,1.0],[0.0,-1.302,1.761,3.142,0.89,0.201,1.0],[0.0,-1.074,1.46,3.142,0.89,0.201,1.0],[0.0,-0.834,1.158,3.142,0.89,0.201,1.0],[0.0,-0.627,0.881,3.142,0.89,0.176,1.0],[0.0,-0.414,0.63,3.142,0.89,0.176,1.0],[0.0,-0.198,0.378,3.142,0.89,0.176,1.0],[0.0,0.02,0.126,3.142,0.89,0.176,1.0],[0.0,0.239,-0.126,3.142,0.89,0.176,1.0],[0.0,0.457,-0.378,3.142,0.89,0.176,1.0],[0.0,0.672,-0.63,3.142,0.89,0.176,1.0],[0.0,0.884,-0.882,3.142,0.89,0.176,1.0],[0.0,1.091,-1.135,3.142,0.89,0.176,1.0],[0.0,1.329,-1.412,3.142,0.89,0.201,1.0],[0.0,1.555,-1.715,3.142,0.89,0.201,1.0],[0.0,1.766,-2.017,3.142,0.89,0.201,1.0],[0.0,1.99,-2.344,3.142,0.89,0.226,1.0],[0.0,2.211,-2.722,3.142,0.89,0.251,1.0],[0.0,2.427,-3.175,3.142,0.89,0.301,1.0]],"wood":false,"worn":false},"dan_04_0":{"n":"下の石段","o":[-9.266,11.012,41.37],"st":[[-3.114,2.408,-3.09,0.668,0.74,0.406,-1.0],[-2.681,2.202,-2.561,0.707,0.74,0.378,-1.0],[-2.276,1.987,-2.117,0.777,0.74,0.323,-1.0],[-1.922,1.78,-1.767,0.809,0.74,0.275,-1.0],[-1.613,1.572,-1.472,0.811,0.74,0.253,-1.0],[-1.335,1.352,-1.209,0.815,0.741,0.23,-1.0],[-1.071,1.138,-0.962,0.821,0.741,0.231,-1.0],[-0.823,0.905,-0.732,0.828,0.742,0.207,-1.0],[-0.591,0.694,-0.521,0.836,0.742,0.207,-1.0],[-0.356,0.475,-0.311,0.846,0.743,0.208,-1.0],[-0.119,0.25,-0.103,0.857,0.744,0.208,-1.0],[0.121,0.02,0.102,0.869,0.746,0.208,-1.0],[0.363,-0.212,0.304,0.883,0.747,0.208,-1.0],[0.607,-0.443,0.502,0.899,0.749,0.207,-1.0],[0.855,-0.673,0.695,0.916,0.75,0.207,-1.0],[1.104,-0.898,0.883,0.935,0.752,0.206,-1.0],[1.356,-1.116,1.065,0.956,0.754,0.205,-1.0],[1.632,-1.326,1.254,0.98,0.757,0.229,-1.0],[1.931,-1.558,1.449,1.01,0.759,0.228,-1.0],[2.256,-1.771,1.644,1.045,0.763,0.251,-1.0],[2.627,-1.989,1.848,1.089,0.767,0.273,-1.0],[3.115,-2.195,2.08,1.154,0.772,0.367,-1.0]],"wood":false,"worn":false},"dan_06_0":{"n":"中から下へ","o":[12.0,11.122,40.835],"st":[[0.0,2.19,-3.596,0.0,0.74,0.377,-1.0],[0.0,1.99,-2.992,0.0,0.74,0.327,-1.0],[0.0,1.769,-2.489,0.0,0.74,0.276,-1.0],[0.0,1.554,-2.062,0.0,0.74,0.251,-1.0],[0.0,1.336,-1.685,0.0,0.74,0.226,-1.0],[0.0,1.126,-1.333,0.0,0.74,0.226,-1.0],[0.0,0.898,-1.006,0.0,0.74,0.201,-1.0],[0.0,0.688,-0.704,0.0,0.74,0.201,-1.0],[0.0,0.464,-0.402,0.0,0.74,0.201,-1.0],[0.0,0.227,-0.126,0.0,0.74,0.176,-1.0],[0.0,0.02,0.126,0.0,0.74,0.176,-1.0],[0.0,-0.196,0.377,0.0,0.74,0.176,-1.0],[0.0,-0.422,0.629,0.0,0.74,0.176,-1.0],[0.0,-0.656,0.88,0.0,0.74,0.176,-1.0],[0.0,-0.899,1.106,0.0,0.74,0.151,-1.0],[0.0,-1.1,1.308,0.0,0.74,0.151,-1.0],[0.0,-1.307,1.509,0.0,0.74,0.151,-1.0],[0.0,-1.519,1.71,0.0,0.74,0.151,-1.0],[0.0,-1.737,1.911,0.0,0.74,0.151,-1.0],[0.0,-1.96,2.112,0.0,0.74,0.151,-1.0],[0.0,-2.189,2.313,0.0,0.74,0.151,-1.0]],"wood":false,"worn":false},"dan_08_0":{"n":"くぐり路地","o":[0.6,21.109,14.826],"st":[[0.0,-2.172,3.09,3.142,0.94,0.276,1.0],[0.0,-1.944,2.663,3.142,0.94,0.251,1.0],[0.0,-1.715,2.286,3.142,0.94,0.226,1.0],[0.0,-1.498,1.96,3.142,0.94,0.201,1.0],[0.0,-1.267,1.658,3.142,0.94,0.201,1.0],[0.0,-1.065,1.382,3.142,0.94,0.176,1.0],[0.0,-0.856,1.131,3.142,0.94,0.176,1.0],[0.0,-0.641,0.879,3.142,0.94,0.176,1.0],[0.0,-0.422,0.628,3.142,0.94,0.176,1.0],[0.0,-0.202,0.377,3.142,0.94,0.176,1.0],[0.0,0.02,0.126,3.142,0.94,0.176,1.0],[0.0,0.241,-0.126,3.142,0.94,0.176,1.0],[0.0,0.459,-0.377,3.142,0.94,0.176,1.0],[0.0,0.674,-0.628,3.142,0.94,0.176,1.0],[0.0,0.883,-0.879,3.142,0.94,0.176,1.0],[0.0,1.086,-1.131,3.142,0.94,0.176,1.0],[0.0,1.317,-1.407,3.142,0.94,0.201,1.0],[0.0,1.534,-1.709,3.142,0.94,0.201,1.0],[0.0,1.764,-2.035,3.142,0.94,0.226,1.0],[0.0,1.966,-2.387,3.142,0.94,0.226,1.0],[0.0,2.177,-2.789,3.142,0.94,0.276,1.0],[0.0,2.377,-3.367,3.142,0.94,0.402,1.0]],"wood":false,"worn":true},"dan_09_0":{"n":"沢の石段","o":[11.9,20.89,16.278],"st":[[0.0,-1.944,2.614,3.142,0.94,0.251,1.0],[0.0,-1.736,2.262,3.142,0.94,0.201,1.0],[0.0,-1.503,1.96,3.142,0.94,0.201,1.0],[0.0,-1.294,1.684,3.142,0.94,0.176,1.0],[0.0,-1.077,1.433,3.142,0.94,0.176,1.0],[0.0,-0.856,1.181,3.142,0.94,0.176,1.0],[0.0,-0.635,0.93,3.142,0.94,0.176,1.0],[0.0,-0.419,0.679,3.142,0.94,0.176,1.0],[0.0,-0.211,0.427,3.142,0.94,0.176,1.0],[0.0,0.02,0.151,3.142,0.94,0.201,1.0],[0.0,0.225,-0.151,3.142,0.94,0.201,1.0],[0.0,0.443,-0.503,3.142,0.94,0.251,1.0],[0.0,0.877,-4.349,3.142,0.94,0.328,1.0],[0.0,1.083,-4.779,3.142,0.94,0.202,1.0],[0.0,1.283,-5.057,3.142,0.94,0.176,1.0],[0.0,1.498,-5.31,3.142,0.94,0.176,1.0],[0.0,1.72,-5.562,3.142,0.94,0.176,1.0],[0.0,1.937,-5.815,3.142,0.94,0.176,1.0],[0.0,2.141,-6.066,3.142,0.94,0.176,1.0],[0.0,2.354,-6.343,3.142,0.94,0.2,1.0],[0.0,2.556,-6.693,3.142,0.94,0.25,1.0]],"wood":false,"worn":false},"dan_11_0":{"n":"若者の戸口へ","o":[5.711,25.079,6.936],"st":[[1.43,-1.125,0.245,-1.801,0.919,0.215,1.0],[1.125,-0.887,0.178,-1.77,0.91,0.198,1.0],[0.855,-0.665,0.126,-1.747,0.903,0.177,1.0],[0.602,-0.427,0.084,-1.728,0.897,0.18,1.0],[0.343,-0.18,0.045,-1.71,0.892,0.182,1.0],[0.106,0.02,0.013,-1.696,0.887,0.157,1.0],[-0.134,0.268,-0.015,-1.682,0.884,0.185,1.0],[-0.403,0.508,-0.043,-1.667,0.88,0.186,1.0],[-0.674,0.733,-0.067,-1.653,0.876,0.186,1.0],[-0.945,0.938,-0.088,-1.64,0.873,0.186,1.0],[-1.242,1.148,-0.106,-1.625,0.871,0.212,1.0],[-1.616,1.35,-0.122,-1.607,0.868,0.262,1.0]],"wood":false,"worn":false},"dan_12_0":{"n":"大石段・一","o":[12.552,27.682,1.169],"st":[[-0.21,-3.747,6.115,3.086,1.04,0.36,1.0],[-0.18,-3.543,5.565,3.09,1.04,0.291,1.0],[-0.158,-3.331,5.105,3.094,1.04,0.269,1.0],[-0.139,-3.122,4.691,3.097,1.04,0.246,1.0],[-0.122,-2.896,4.298,3.1,1.04,0.247,1.0],[-0.107,-2.685,3.927,3.103,1.04,0.224,1.0],[-0.094,-2.463,3.579,3.105,1.04,0.225,1.0],[-0.082,-2.23,3.229,3.107,1.04,0.225,1.0],[-0.071,-2.024,2.903,3.109,1.04,0.201,1.0],[-0.061,-1.812,2.601,3.111,1.04,0.201,1.0],[-0.053,-1.594,2.298,3.113,1.04,0.202,1.0],[-0.044,-1.372,1.994,3.115,1.04,0.202,1.0],[-0.036,-1.146,1.689,3.116,1.04,0.203,1.0],[-0.029,-0.916,1.383,3.118,1.04,0.203,1.0],[-0.021,-0.684,1.077,3.119,1.04,0.203,1.0],[-0.015,-0.451,0.77,3.121,1.04,0.204,1.0],[-0.009,-0.216,0.462,3.122,1.04,0.204,1.0],[-0.003,0.02,0.154,3.123,1.04,0.204,1.0],[0.003,0.255,-0.154,3.125,1.04,0.204,1.0],[0.008,0.49,-0.463,3.126,1.04,0.204,1.0],[0.012,0.723,-0.772,3.127,1.04,0.205,1.0],[0.017,0.954,-1.081,3.128,1.04,0.205,1.0],[0.021,1.183,-1.39,3.129,1.04,0.205,1.0],[0.024,1.407,-1.699,3.13,1.04,0.205,1.0],[0.028,1.628,-2.008,3.131,1.04,0.205,1.0],[0.031,1.844,-2.317,3.132,1.04,0.204,1.0],[0.033,2.054,-2.626,3.133,1.04,0.204,1.0],[0.036,2.258,-2.934,3.134,1.04,0.204,1.0],[0.038,2.487,-3.268,3.135,1.04,0.229,1.0],[0.04,2.706,-3.626,3.136,1.04,0.229,1.0],[0.042,2.914,-3.984,3.137,1.04,0.229,1.0],[0.044,3.135,-4.367,3.138,1.04,0.254,1.0],[0.045,3.339,-4.773,3.139,1.04,0.253,1.0],[0.046,3.545,-5.204,3.139,1.04,0.277,1.0],[0.047,3.759,-5.707,3.14,1.04,0.326,1.0],[0.045,3.967,-6.333,-3.135,1.04,0.399,1.0]],"wood":false,"worn":false},"dan_13_0":{"n":"大石段・二","o":[8.898,35.235,-0.501],"st":[[0.089,-2.993,-5.194,-0.043,1.04,0.32,1.0],[0.068,-2.771,-4.677,-0.036,1.04,0.297,1.0],[0.053,-2.547,-4.206,-0.029,1.04,0.274,1.0],[0.042,-2.332,-3.783,-0.024,1.04,0.25,1.0],[0.033,-2.132,-3.409,-0.02,1.04,0.225,1.0],[0.027,-1.922,-3.058,-0.017,1.04,0.226,1.0],[0.021,-1.703,-2.706,-0.014,1.04,0.226,1.0],[0.017,-1.477,-2.354,-0.012,1.04,0.226,1.0],[0.013,-1.244,-2.001,-0.01,1.04,0.227,1.0],[0.01,-1.04,-1.672,-0.008,1.04,0.202,1.0],[0.008,-0.833,-1.369,-0.007,1.04,0.202,1.0],[0.006,-0.622,-1.065,-0.006,1.04,0.202,1.0],[0.004,-0.409,-0.761,-0.005,1.04,0.202,1.0],[0.002,-0.195,-0.457,-0.005,1.04,0.202,1.0],[0.001,0.02,-0.152,-0.005,1.04,0.202,1.0],[-0.001,0.235,0.152,-0.005,1.04,0.202,1.0],[-0.002,0.451,0.457,-0.005,1.04,0.202,1.0],[-0.004,0.665,0.761,-0.006,1.04,0.202,1.0],[-0.006,0.877,1.065,-0.007,1.04,0.202,1.0],[-0.008,1.087,1.369,-0.008,1.04,0.202,1.0],[-0.011,1.294,1.672,-0.01,1.04,0.202,1.0],[-0.014,1.498,1.976,-0.012,1.04,0.202,1.0],[-0.019,1.73,2.304,-0.014,1.04,0.227,1.0],[-0.024,1.955,2.656,-0.017,1.04,0.226,1.0],[-0.03,2.173,3.008,-0.02,1.04,0.226,1.0],[-0.038,2.381,3.359,-0.023,1.04,0.225,1.0],[-0.048,2.608,3.734,-0.028,1.04,0.25,1.0],[-0.06,2.82,4.133,-0.033,1.04,0.249,1.0],[-0.075,3.039,4.555,-0.039,1.04,0.273,1.0],[-0.101,3.254,5.024,-0.07,1.04,0.297,1.0],[-0.201,3.467,5.561,-0.278,1.063,0.353,1.0]],"wood":false,"worn":false},"dan_14_0":{"n":"裂け目の石段","o":[4.72,42.952,-2.334],"st":[[0.819,-3.819,6.701,-2.92,1.021,0.246,1.0],[0.743,-3.612,6.317,-2.971,1.015,0.245,1.0],[0.677,-3.401,5.931,-2.978,1.015,0.246,1.0],[0.614,-3.184,5.543,-2.984,1.015,0.247,1.0],[0.554,-2.963,5.152,-2.991,1.015,0.248,1.0],[0.496,-2.738,4.759,-2.998,1.015,0.249,1.0],[0.443,-2.538,4.39,-3.004,1.015,0.225,1.0],[0.397,-2.335,4.043,-3.01,1.015,0.225,1.0],[0.352,-2.129,3.696,-3.016,1.015,0.225,1.0],[0.309,-1.921,3.347,-3.022,1.015,0.226,1.0],[0.268,-1.711,2.998,-3.028,1.015,0.226,1.0],[0.229,-1.499,2.647,-3.034,1.015,0.226,1.0],[0.192,-1.285,2.296,-3.039,1.015,0.227,1.0],[0.157,-1.07,1.944,-3.045,1.015,0.227,1.0],[0.124,-0.854,1.591,-3.051,1.015,0.227,1.0],[0.093,-0.636,1.238,-3.057,1.015,0.227,1.0],[0.064,-0.418,0.885,-3.063,1.015,0.227,1.0],[0.037,-0.199,0.531,-3.069,1.015,0.227,1.0],[0.012,0.02,0.177,-3.074,1.015,0.227,1.0],[-0.011,0.239,-0.177,-3.08,1.015,0.227,1.0],[-0.031,0.459,-0.531,-3.086,1.015,0.227,1.0],[-0.05,0.678,-0.885,-3.092,1.015,0.227,1.0],[-0.066,0.896,-1.239,-3.098,1.015,0.227,1.0],[-0.081,1.114,-1.592,-3.104,1.015,0.227,1.0],[-0.093,1.331,-1.945,-3.111,1.015,0.226,1.0],[-0.102,1.546,-2.297,-3.117,1.015,0.226,1.0],[-0.11,1.761,-2.649,-3.123,1.015,0.226,1.0],[-0.115,1.973,-3.0,-3.129,1.015,0.225,1.0],[-0.119,2.184,-3.351,-3.136,1.015,0.225,1.0],[-0.119,2.394,-3.7,3.14,1.015,0.225,1.0],[-0.117,2.603,-4.05,3.128,1.015,0.225,1.0],[-0.11,2.812,-4.4,3.117,1.015,0.225,1.0],[-0.1,3.02,-4.751,3.106,1.016,0.226,1.0],[-0.085,3.229,-5.102,3.095,1.016,0.226,1.0],[-0.067,3.438,-5.453,3.085,1.017,0.226,1.0],[-0.046,3.647,-5.805,3.075,1.018,0.226,1.0],[-0.021,3.856,-6.157,3.066,1.019,0.227,1.0],[0.008,4.065,-6.509,3.057,1.02,0.227,1.0],[0.039,4.274,-6.861,3.049,1.021,0.227,1.0]],"wood":false,"worn":true},"dan_14_1":{"n":"裂け目の石段","o":[5.879,51.398,-16.417],"st":[[-1.086,-3.964,6.87,3.041,1.023,0.227,1.0],[-1.049,-3.755,6.518,3.033,1.024,0.227,1.0],[-1.01,-3.546,6.166,3.026,1.026,0.227,1.0],[-0.968,-3.337,5.815,3.019,1.027,0.227,1.0],[-0.923,-3.128,5.464,3.012,1.029,0.227,1.0],[-0.877,-2.919,5.114,3.006,1.03,0.227,1.0],[-0.828,-2.71,4.764,3.0,1.031,0.226,1.0],[-0.778,-2.501,4.415,2.995,1.033,0.226,1.0],[-0.725,-2.292,4.067,2.99,1.034,0.226,1.0],[-0.671,-2.082,3.719,2.985,1.035,0.226,1.0],[-0.616,-1.873,3.373,2.981,1.036,0.225,1.0],[-0.559,-1.663,3.028,2.977,1.037,0.225,1.0],[-0.502,-1.453,2.684,2.973,1.038,0.224,1.0],[-0.443,-1.243,2.341,2.97,1.039,0.224,1.0],[-0.383,-1.033,1.999,2.967,1.039,0.223,1.0],[-0.323,-0.823,1.659,2.964,1.04,0.222,1.0],[-0.261,-0.613,1.316,2.961,1.04,0.226,1.0],[-0.194,-0.402,0.96,2.954,1.04,0.237,1.0],[-0.121,-0.191,0.585,2.945,1.04,0.245,1.0],[-0.042,0.02,0.197,2.933,1.04,0.251,1.0],[0.045,0.231,-0.2,2.919,1.04,0.255,1.0],[0.14,0.443,-0.599,2.901,1.04,0.256,1.0],[0.242,0.654,-0.997,2.879,1.04,0.254,1.0],[0.352,0.866,-1.386,2.853,1.04,0.25,1.0],[0.47,1.078,-1.763,2.821,1.04,0.244,1.0],[0.597,1.289,-2.121,2.782,1.04,0.236,1.0],[0.732,1.501,-2.456,2.732,1.04,0.225,1.0],[0.876,1.712,-2.762,2.668,1.04,0.213,1.0],[1.03,1.923,-3.034,2.584,1.04,0.199,1.0],[1.193,2.135,-3.266,2.471,1.04,0.185,1.0],[1.365,2.346,-3.454,2.316,1.04,0.171,1.0],[1.559,2.556,-3.597,2.099,1.04,0.172,1.0],[1.818,2.768,-3.717,1.932,1.04,0.214,1.0],[2.16,2.979,-3.829,1.851,1.04,0.247,1.0],[2.557,3.191,-3.932,1.802,1.04,0.263,1.0],[2.974,3.401,-4.023,1.766,1.04,0.264,1.0],[3.378,3.612,-4.096,1.733,1.04,0.247,1.0],[3.736,3.821,-4.148,1.696,1.04,0.214,1.0],[4.012,4.028,-4.176,1.631,1.04,0.164,1.0],[4.207,4.235,-4.151,1.202,1.04,0.136,1.0]],"wood":false,"worn":true},"dan_14_2":{"n":"裂け目の石段","o":[11.223,57.644,-16.928],"st":[[-0.985,-1.805,-3.526,0.703,1.04,0.16,1.0],[-0.851,-1.601,-3.314,0.457,1.04,0.193,1.0],[-0.732,-1.397,-3.022,0.332,1.04,0.223,1.0],[-0.624,-1.194,-2.668,0.263,1.04,0.248,1.0],[-0.525,-0.992,-2.268,0.224,1.04,0.265,1.0],[-0.432,-0.79,-1.839,0.206,1.04,0.274,1.0],[-0.341,-0.587,-1.398,0.202,1.04,0.276,1.0],[-0.249,-0.385,-0.963,0.213,1.04,0.269,1.0],[-0.154,-0.183,-0.55,0.241,1.04,0.255,1.0],[-0.053,0.02,-0.176,0.291,1.04,0.233,1.0],[0.054,0.223,0.167,0.313,1.04,0.225,1.0],[0.162,0.426,0.501,0.311,1.043,0.225,1.0],[0.269,0.628,0.835,0.31,1.051,0.225,1.0],[0.376,0.831,1.169,0.309,1.062,0.225,1.0],[0.482,1.034,1.503,0.307,1.076,0.225,1.0],[0.588,1.236,1.838,0.306,1.093,0.225,1.0],[0.693,1.438,2.172,0.304,1.113,0.225,1.0],[0.798,1.641,2.507,0.303,1.135,0.225,1.0],[0.903,1.843,2.842,0.302,1.159,0.225,1.0],[1.007,2.045,3.177,0.3,1.184,0.225,1.0],[1.11,2.247,3.512,0.299,1.21,0.225,1.0]],"wood":false,"worn":true},"dan_16_0":{"n":"東へ抜ける裂け目","o":[28.447,62.592,-13.205],"st":[[-4.671,-1.641,-0.183,1.547,1.04,0.391,1.0],[-4.029,-1.433,-0.164,1.534,1.038,0.351,1.0],[-3.446,-1.226,-0.141,1.527,1.035,0.332,1.0],[-2.881,-1.008,-0.115,1.523,1.032,0.334,1.0],[-2.337,-0.804,-0.089,1.523,1.028,0.309,1.0],[-1.82,-0.598,-0.064,1.525,1.025,0.309,1.0],[-1.305,-0.393,-0.042,1.529,1.022,0.306,1.0],[-0.796,-0.192,-0.022,1.536,1.02,0.303,1.0],[-0.272,0.02,-0.007,1.546,1.017,0.322,1.0],[0.287,0.236,0.003,1.562,1.016,0.337,1.0],[0.855,0.447,-0.019,1.656,1.015,0.332,1.0],[1.413,0.662,-0.107,1.799,1.015,0.335,1.0],[1.965,0.88,-0.271,1.918,1.015,0.342,1.0],[2.511,1.098,-0.499,2.013,1.015,0.35,1.0],[3.051,1.312,-0.78,2.086,1.015,0.359,1.0],[3.584,1.522,-1.102,2.14,1.015,0.365,1.0],[4.113,1.723,-1.454,2.177,1.015,0.369,1.0],[4.656,1.928,-1.84,2.199,1.015,0.397,1.0],[5.236,2.132,-2.264,2.205,1.015,0.421,1.0]],"wood":false,"worn":true},"dan_17_0":{"n":"崖の足場","o":[49.146,70.291,-30.071],"st":[[-2.101,-3.43,5.751,2.497,1.015,0.36,1.0],[-1.789,-3.228,5.316,2.553,1.019,0.275,1.0],[-1.557,-3.019,4.954,2.594,1.024,0.255,1.0],[-1.349,-2.79,4.597,2.631,1.03,0.258,1.0],[-1.163,-2.578,4.252,2.666,1.036,0.234,1.0],[-1.0,-2.357,3.923,2.699,1.042,0.234,1.0],[-0.849,-2.133,3.589,2.734,1.048,0.233,1.0],[-0.711,-1.909,3.252,2.771,1.053,0.231,1.0],[-0.587,-1.688,2.914,2.81,1.058,0.229,1.0],[-0.479,-1.476,2.577,2.853,1.062,0.225,1.0],[-0.388,-1.275,2.244,2.899,1.064,0.221,1.0],[-0.308,-1.049,1.889,2.936,1.065,0.243,1.0],[-0.237,-0.844,1.533,2.956,1.065,0.22,1.0],[-0.177,-0.634,1.197,2.972,1.065,0.221,1.0],[-0.121,-0.42,0.858,2.986,1.065,0.222,1.0],[-0.07,-0.201,0.517,2.999,1.065,0.223,1.0],[-0.023,0.02,0.173,3.011,1.065,0.224,1.0],[0.021,0.243,-0.174,3.02,1.065,0.225,1.0],[0.062,0.468,-0.522,3.029,1.065,0.226,1.0],[0.1,0.692,-0.872,3.036,1.065,0.226,1.0],[0.137,0.916,-1.223,3.041,1.065,0.227,1.0],[0.172,1.138,-1.576,3.045,1.065,0.227,1.0],[0.205,1.357,-1.929,3.048,1.065,0.228,1.0],[0.238,1.574,-2.284,3.049,1.065,0.228,1.0],[0.271,1.785,-2.638,3.049,1.065,0.228,1.0],[0.304,1.992,-2.993,3.048,1.065,0.228,1.0],[0.338,2.193,-3.348,3.045,1.065,0.228,1.0],[0.376,2.413,-3.728,3.04,1.065,0.254,1.0],[0.419,2.623,-4.133,3.034,1.065,0.253,1.0],[0.467,2.845,-4.561,3.025,1.065,0.278,1.0],[0.523,3.05,-5.013,3.013,1.065,0.277,1.0],[0.588,3.256,-5.488,2.998,1.065,0.301,1.0],[0.676,3.471,-6.033,2.967,1.065,0.351,1.0],[0.799,3.673,-6.648,2.924,1.093,0.377,1.0]],"wood":true,"worn":false},"dan_17_1":{"n":"崖の足場","o":[50.901,76.908,-44.011],"st":[[-0.483,-2.119,3.843,3.038,1.071,0.401,1.0],[-0.417,-1.905,3.244,3.026,1.065,0.301,1.0],[-0.364,-1.703,2.795,3.019,1.065,0.251,1.0],[-0.314,-1.478,2.396,3.014,1.065,0.251,1.0],[-0.265,-1.264,2.021,3.011,1.065,0.226,1.0],[-0.219,-1.038,1.672,3.01,1.065,0.226,1.0],[-0.176,-0.835,1.347,3.009,1.065,0.201,1.0],[-0.136,-0.627,1.048,3.009,1.065,0.201,1.0],[-0.096,-0.414,0.749,3.011,1.065,0.201,1.0],[-0.057,-0.198,0.449,3.013,1.065,0.201,1.0],[-0.019,0.02,0.15,3.016,1.065,0.201,1.0],[0.018,0.237,-0.15,3.019,1.065,0.201,1.0],[0.054,0.453,-0.449,3.024,1.065,0.201,1.0],[0.089,0.666,-0.749,3.029,1.065,0.201,1.0],[0.122,0.874,-1.048,3.036,1.065,0.201,1.0],[0.153,1.076,-1.347,3.043,1.065,0.2,1.0],[0.183,1.302,-1.672,3.051,1.065,0.225,1.0],[0.213,1.515,-2.021,3.062,1.065,0.225,1.0],[0.241,1.739,-2.396,3.074,1.065,0.25,1.0],[0.265,1.939,-2.795,3.089,1.065,0.25,1.0],[0.284,2.151,-3.244,3.107,1.065,0.3,1.0],[0.295,2.353,-3.818,3.135,1.065,0.374,1.0]],"wood":true,"worn":false},"dan_18_0":{"n":"頂への石段","o":[51.273,83.825,-57.743],"st":[[-0.216,-3.99,7.523,2.887,1.115,0.277,1.0],[-0.1,-3.774,7.083,2.882,1.101,0.278,1.0],[0.008,-3.554,6.641,2.921,1.086,0.276,1.0],[0.086,-3.353,6.224,3.0,1.074,0.249,1.0],[0.12,-3.146,5.829,3.108,1.067,0.248,1.0],[0.127,-2.934,5.433,-3.139,1.065,0.249,1.0],[0.125,-2.719,5.034,-3.136,1.065,0.25,1.0],[0.122,-2.5,4.633,-3.133,1.065,0.251,1.0],[0.118,-2.279,4.23,-3.13,1.065,0.252,1.0],[0.113,-2.055,3.825,-3.127,1.065,0.253,1.0],[0.106,-1.828,3.419,-3.124,1.065,0.254,1.0],[0.099,-1.628,3.037,-3.121,1.065,0.228,1.0],[0.091,-1.426,2.679,-3.118,1.065,0.229,1.0],[0.082,-1.223,2.322,-3.115,1.065,0.229,1.0],[0.072,-1.018,1.964,-3.113,1.065,0.229,1.0],[0.061,-0.812,1.606,-3.11,1.065,0.229,1.0],[0.049,-0.605,1.248,-3.107,1.065,0.229,1.0],[0.036,-0.397,0.891,-3.104,1.065,0.229,1.0],[0.022,-0.189,0.534,-3.101,1.065,0.228,1.0],[0.008,0.02,0.178,-3.099,1.065,0.228,1.0],[-0.008,0.229,-0.177,-3.096,1.065,0.228,1.0],[-0.025,0.439,-0.531,-3.093,1.065,0.227,1.0],[-0.043,0.649,-0.884,-3.09,1.065,0.226,1.0],[-0.062,0.859,-1.235,-3.087,1.065,0.225,1.0],[-0.081,1.068,-1.585,-3.083,1.065,0.225,1.0],[-0.102,1.278,-1.932,-3.08,1.065,0.224,1.0],[-0.124,1.486,-2.278,-3.077,1.065,0.222,1.0],[-0.147,1.694,-2.621,-3.073,1.065,0.221,1.0],[-0.171,1.902,-2.961,-3.07,1.065,0.22,1.0],[-0.196,2.108,-3.299,-3.066,1.065,0.219,1.0],[-0.221,2.313,-3.634,-3.063,1.065,0.217,1.0],[-0.248,2.517,-3.966,-3.059,1.065,0.216,1.0],[-0.279,2.72,-4.297,-3.041,1.065,0.217,1.0],[-0.325,2.923,-4.64,-2.977,1.065,0.229,1.0],[-0.396,3.126,-5.002,-2.919,1.067,0.24,1.0],[-0.492,3.329,-5.379,-2.869,1.069,0.249,1.0],[-0.609,3.532,-5.764,-2.823,1.072,0.254,1.0],[-0.746,3.735,-6.152,-2.78,1.077,0.257,1.0],[-0.901,3.938,-6.537,-2.737,1.081,0.258,1.0],[-1.072,4.141,-6.912,-2.693,1.086,0.255,1.0]],"wood":false,"worn":true},"dan_18_1":{"n":"頂への石段","o":[44.124,92.053,-67.318],"st":[[5.894,-3.885,2.301,-2.646,1.091,0.25,1.0],[5.698,-3.682,1.962,-2.592,1.096,0.242,1.0],[5.494,-3.48,1.65,-2.53,1.101,0.231,1.0],[5.283,-3.278,1.371,-2.454,1.105,0.219,1.0],[5.067,-3.076,1.131,-2.358,1.109,0.205,1.0],[4.848,-2.874,0.936,-2.232,1.112,0.189,1.0],[4.628,-2.672,0.792,-2.062,1.114,0.174,1.0],[4.405,-2.471,0.695,-1.897,1.115,0.17,1.0],[4.165,-2.269,0.62,-1.851,1.115,0.182,1.0],[3.9,-2.068,0.549,-1.817,1.114,0.193,1.0],[3.611,-1.868,0.481,-1.79,1.112,0.203,1.0],[3.302,-1.667,0.416,-1.767,1.11,0.213,1.0],[2.975,-1.466,0.354,-1.747,1.107,0.221,1.0],[2.631,-1.266,0.296,-1.73,1.104,0.228,1.0],[2.274,-1.066,0.242,-1.714,1.1,0.234,1.0],[1.905,-0.866,0.191,-1.7,1.097,0.239,1.0],[1.527,-0.665,0.144,-1.688,1.093,0.242,1.0],[1.115,-0.437,0.099,-1.675,1.089,0.273,1.0],[0.67,-0.208,0.055,-1.662,1.084,0.274,1.0],[0.223,0.02,0.017,-1.649,1.08,0.274,1.0],[-0.222,0.248,-0.015,-1.636,1.076,0.272,1.0],[-0.662,0.477,-0.041,-1.623,1.072,0.269,1.0],[-1.094,0.705,-0.06,-1.61,1.069,0.263,1.0],[-1.513,0.934,-0.074,-1.596,1.067,0.256,1.0],[-1.918,1.162,-0.081,-1.58,1.066,0.248,1.0],[-2.284,1.363,-0.078,-1.543,1.065,0.219,1.0],[-2.622,1.565,-0.059,-1.488,1.065,0.22,1.0],[-2.96,1.769,-0.022,-1.436,1.065,0.221,1.0],[-3.298,1.975,0.032,-1.388,1.065,0.222,1.0],[-3.636,2.181,0.102,-1.345,1.065,0.223,1.0],[-3.974,2.387,0.187,-1.305,1.065,0.225,1.0],[-4.311,2.595,0.286,-1.268,1.065,0.227,1.0],[-4.648,2.802,0.397,-1.236,1.065,0.228,1.0],[-4.984,3.009,0.519,-1.206,1.065,0.229,1.0],[-5.318,3.215,0.652,-1.18,1.065,0.23,1.0],[-5.651,3.421,0.794,-1.156,1.065,0.231,1.0],[-5.982,3.626,0.944,-1.136,1.065,0.232,1.0],[-6.312,3.829,1.1,-1.118,1.065,0.233,1.0],[-6.639,4.031,1.262,-1.103,1.065,0.233,1.0],[-6.987,4.259,1.441,-1.09,1.065,0.258,1.0]],"wood":false,"worn":true},"dan_18_2":{"n":"頂への石段","o":[32.613,99.013,-62.903],"st":[[4.157,-2.476,-2.779,-1.079,1.065,0.258,1.0],[3.792,-2.253,-2.582,-1.071,1.065,0.256,1.0],[3.432,-2.035,-2.384,-1.066,1.065,0.254,1.0],[3.077,-1.821,-2.187,-1.064,1.065,0.252,1.0],[2.726,-1.611,-1.993,-1.066,1.065,0.249,1.0],[2.381,-1.406,-1.803,-1.071,1.065,0.245,1.0],[2.041,-1.203,-1.612,-1.048,1.065,0.244,1.0],[1.709,-0.999,-1.408,-0.991,1.065,0.246,1.0],[1.386,-0.794,-1.184,-0.941,1.066,0.248,1.0],[1.069,-0.589,-0.943,-0.899,1.067,0.25,1.0],[0.758,-0.385,-0.687,-0.865,1.068,0.252,1.0],[0.452,-0.182,-0.419,-0.837,1.069,0.254,1.0],[0.15,0.02,-0.141,-0.816,1.071,0.256,1.0],[-0.167,0.244,0.162,-0.801,1.073,0.283,1.0],[-0.501,0.464,0.489,-0.792,1.076,0.284,1.0],[-0.834,0.68,0.818,-0.79,1.079,0.284,1.0],[-1.167,0.89,1.145,-0.796,1.082,0.283,1.0],[-1.501,1.094,1.468,-0.81,1.085,0.282,1.0],[-1.858,1.312,1.8,-0.833,1.089,0.305,1.0],[-2.239,1.52,2.134,-0.868,1.093,0.302,1.0],[-2.647,1.736,2.463,-0.916,1.097,0.323,1.0],[-3.086,1.936,2.779,-0.98,1.102,0.318,1.0],[-3.582,2.151,3.079,-1.067,1.107,0.362,1.0],[-4.171,2.354,3.37,-1.153,1.113,0.395,1.0],[-8.974,3.797,2.239,3.032,1.04,0.376,1.0],[-8.847,4.004,1.605,2.855,1.064,0.374,1.0],[-8.62,4.212,0.946,2.771,1.122,0.424,1.0]],"wood":false,"worn":true},"dan_19_0":{"n":"長の段へ","o":[-20.351,26.072,9.544],"st":[[3.901,-2.124,1.198,-1.682,0.74,0.382,1.0],[3.314,-1.91,1.118,-1.74,0.74,0.311,1.0],[2.825,-1.689,1.024,-1.782,0.74,0.287,1.0],[2.392,-1.477,0.924,-1.818,0.74,0.258,1.0],[1.992,-1.25,0.815,-1.852,0.74,0.257,1.0],[1.626,-1.047,0.703,-1.885,0.74,0.225,1.0],[1.298,-0.837,0.591,-1.916,0.74,0.222,1.0],[0.981,-0.623,0.471,-1.95,0.74,0.217,1.0],[0.679,-0.408,0.344,-1.988,0.74,0.211,1.0],[0.393,-0.193,0.211,-2.03,0.74,0.204,1.0],[0.128,0.02,0.071,-2.079,0.74,0.196,1.0],[-0.116,0.228,-0.073,-2.137,0.74,0.187,1.0],[-0.334,0.43,-0.223,-2.206,0.74,0.177,1.0],[-0.537,0.654,-0.388,-2.301,0.74,0.185,1.0],[-0.717,0.863,-0.571,-2.435,0.74,0.171,1.0],[-0.862,1.093,-0.78,-2.624,0.74,0.184,1.0],[-0.983,1.323,-1.034,-2.764,0.74,0.198,1.0],[-1.082,1.532,-1.311,-2.835,0.742,0.197,1.0],[-1.167,1.741,-1.606,-2.883,0.745,0.21,1.0],[-1.25,1.973,-1.954,-2.926,0.749,0.248,1.0],[-1.327,2.175,-2.345,-2.968,0.755,0.251,1.0],[-1.395,2.381,-2.82,-3.021,0.763,0.329,1.0]],"wood":false,"worn":false},"dan_20_0":{"n":"墓へ上がる道","o":[-25.121,31.905,-2.252],"st":[[1.574,-3.184,6.258,-2.493,1.165,0.293,1.0],[1.282,-2.98,5.868,-2.504,1.151,0.294,1.0],[0.998,-2.773,5.475,-2.529,1.138,0.292,1.0],[0.73,-2.562,5.077,-2.57,1.126,0.288,1.0],[0.488,-2.349,4.675,-2.628,1.115,0.282,1.0],[0.279,-2.133,4.269,-2.705,1.107,0.275,1.0],[0.111,-1.913,3.858,-2.805,1.099,0.269,1.0],[-0.006,-1.69,3.443,-2.929,1.094,0.264,1.0],[-0.065,-1.489,3.046,-3.068,1.091,0.238,1.0],[-0.078,-1.283,2.666,3.137,1.09,0.243,1.0],[-0.075,-1.071,2.273,3.129,1.091,0.25,1.0],[-0.068,-0.854,1.866,3.121,1.095,0.256,1.0],[-0.058,-0.632,1.449,3.114,1.1,0.261,1.0],[-0.045,-0.407,1.024,3.106,1.106,0.264,1.0],[-0.028,-0.18,0.594,3.099,1.114,0.266,1.0],[-0.009,0.02,0.189,3.092,1.123,0.239,1.0],[0.011,0.221,-0.188,3.085,1.132,0.239,1.0],[0.033,0.421,-0.564,3.077,1.14,0.237,1.0],[0.061,0.649,-0.961,3.069,1.148,0.261,1.0],[0.093,0.875,-1.377,3.059,1.158,0.256,1.0],[0.128,1.098,-1.781,3.049,1.167,0.25,1.0],[0.167,1.318,-2.172,3.037,1.174,0.243,1.0],[0.209,1.532,-2.546,3.022,1.181,0.234,1.0],[0.254,1.741,-2.9,3.006,1.186,0.224,1.0],[0.304,1.944,-3.233,2.983,1.189,0.212,1.0],[0.386,2.162,-3.55,2.798,1.19,0.217,1.0],[0.526,2.37,-3.846,2.596,1.19,0.212,1.0],[0.721,2.586,-4.121,2.459,1.189,0.226,1.0],[0.966,2.8,-4.391,2.355,1.187,0.238,1.0],[1.249,3.006,-4.651,2.273,1.185,0.247,1.0],[1.586,3.22,-4.914,2.199,1.183,0.28,1.0],[2.016,3.436,-5.199,2.123,1.18,0.336,1.0]],"wood":false,"worn":false},"dan_22_0":{"n":"舟の石段","o":[12.866,6.06,47.486],"st":[[-3.161,2.25,-1.237,1.172,0.809,0.311,-1.0],[-2.711,2.033,-1.064,1.241,0.795,0.271,-1.0],[-2.316,1.825,-0.934,1.27,0.785,0.246,-1.0],[-1.94,1.625,-0.82,1.281,0.777,0.247,-1.0],[-1.565,1.409,-0.707,1.277,0.77,0.244,-1.0],[-1.203,1.181,-0.594,1.257,0.763,0.236,-1.0],[-0.864,0.947,-0.476,1.218,0.757,0.223,-1.0],[-0.558,0.709,-0.353,1.152,0.752,0.207,-1.0],[-0.296,0.472,-0.22,1.044,0.748,0.187,-1.0],[-0.089,0.241,-0.076,0.865,0.744,0.167,-1.0],[0.053,0.02,0.084,0.569,0.742,0.149,-1.0],[0.12,-0.187,0.278,0.116,0.74,0.162,-1.0],[0.123,-0.41,0.514,-0.082,0.74,0.175,-1.0],[0.091,-0.615,0.789,-0.139,0.742,0.202,-1.0],[0.039,-0.839,1.11,-0.182,0.745,0.222,-1.0],[-0.033,-1.074,1.46,-0.219,0.75,0.235,-1.0],[-0.121,-1.313,1.825,-0.257,0.756,0.241,-1.0],[-0.226,-1.548,2.189,-0.3,0.764,0.239,-1.0],[-0.343,-1.771,2.538,-0.353,0.773,0.23,-1.0],[-0.485,-1.975,2.879,-0.432,0.784,0.24,-1.0],[-0.687,-2.178,3.228,-0.608,0.799,0.266,-1.0]],"wood":false,"worn":false},"dan_24_0":{"n":"沢向こうの道","o":[28.288,21.084,16.332],"st":[[-1.742,-2.14,3.983,2.43,1.027,0.324,1.0],[-1.423,-1.916,3.573,2.538,1.013,0.295,1.0],[-1.168,-1.693,3.174,2.609,1.0,0.279,1.0],[-0.956,-1.485,2.795,2.661,0.988,0.256,1.0],[-0.773,-1.27,2.425,2.704,0.978,0.257,1.0],[-0.605,-1.052,2.047,2.743,0.968,0.256,1.0],[-0.454,-0.835,1.667,2.781,0.958,0.252,1.0],[-0.321,-0.625,1.294,2.82,0.951,0.244,1.0],[-0.203,-0.397,0.908,2.864,0.945,0.259,1.0],[-0.103,-0.186,0.519,2.918,0.941,0.243,1.0],[-0.03,0.02,0.166,2.963,0.94,0.219,1.0],[0.025,0.25,-0.171,2.996,0.94,0.222,1.0],[0.068,0.461,-0.49,3.02,0.94,0.2,1.0],[0.102,0.681,-0.791,3.037,0.94,0.202,1.0],[0.132,0.905,-1.096,3.049,0.94,0.204,1.0],[0.16,1.128,-1.404,3.058,0.94,0.205,1.0],[0.185,1.347,-1.713,3.062,0.94,0.206,1.0],[0.21,1.558,-2.023,3.061,0.94,0.206,1.0],[0.238,1.787,-2.359,3.057,0.94,0.231,1.0],[0.27,1.992,-2.718,3.046,0.94,0.23,1.0],[0.313,2.209,-3.123,3.027,0.94,0.278,1.0],[0.393,2.411,-3.689,2.984,0.94,0.394,1.0]],"wood":false,"worn":false},"dan_26_0":{"n":"裏の石段","o":[22.83,27.654,-0.279],"st":[[1.344,-3.694,5.659,-3.094,0.94,0.253,1.0],[1.325,-3.488,5.304,-3.081,0.94,0.202,1.0],[1.305,-3.262,5.0,-3.071,0.94,0.202,1.0],[1.283,-3.025,4.697,-3.063,0.94,0.202,1.0],[1.258,-2.788,4.396,-3.055,0.94,0.201,1.0],[1.231,-2.559,4.097,-3.049,0.94,0.2,1.0],[1.203,-2.347,3.8,-3.044,0.94,0.198,1.0],[1.169,-2.129,3.482,-3.033,0.94,0.222,1.0],[1.124,-1.917,3.142,-2.983,0.94,0.221,1.0],[1.06,-1.703,2.804,-2.93,0.94,0.222,1.0],[0.98,-1.49,2.469,-2.883,0.94,0.223,1.0],[0.884,-1.276,2.135,-2.842,0.94,0.224,1.0],[0.775,-1.061,1.802,-2.805,0.94,0.226,1.0],[0.653,-0.846,1.472,-2.773,0.94,0.227,1.0],[0.521,-0.63,1.143,-2.747,0.94,0.228,1.0],[0.38,-0.414,0.815,-2.724,0.94,0.229,1.0],[0.232,-0.197,0.488,-2.707,0.94,0.23,1.0],[0.078,0.02,0.163,-2.694,0.94,0.23,1.0],[-0.08,0.238,-0.162,-2.685,0.94,0.231,1.0],[-0.24,0.456,-0.486,-2.68,0.94,0.231,1.0],[-0.4,0.676,-0.809,-2.68,0.94,0.23,1.0],[-0.56,0.895,-1.131,-2.683,0.94,0.23,1.0],[-0.717,1.116,-1.453,-2.692,0.94,0.229,1.0],[-0.87,1.337,-1.774,-2.704,0.94,0.227,1.0],[-1.017,1.56,-2.095,-2.72,0.94,0.226,1.0],[-1.16,1.79,-2.419,-2.733,0.94,0.227,1.0],[-1.29,1.991,-2.723,-2.738,0.94,0.203,1.0],[-1.411,2.196,-3.005,-2.737,0.94,0.204,1.0],[-1.533,2.402,-3.287,-2.731,0.94,0.204,1.0],[-1.657,2.607,-3.569,-2.72,0.94,0.204,1.0],[-1.785,2.81,-3.848,-2.704,0.94,0.203,1.0],[-1.928,3.043,-4.145,-2.68,0.94,0.227,1.0],[-2.091,3.267,-4.459,-2.648,0.94,0.226,1.0],[-2.262,3.48,-4.763,-2.607,0.94,0.224,1.0],[-2.445,3.681,-5.055,-2.557,0.94,0.221,1.0],[-2.662,3.89,-5.351,-2.47,0.94,0.246,1.0],[-2.949,4.1,-5.662,-2.332,0.94,0.279,1.0]],"wood":false,"worn":false}},"hei":{"hei_00":{"n":"風よけの塀","o":[-15.1,13.643533980411823,33.6],"an":-3.0969794185434902,"L":11.211155159036917,"h":2.4,"t":0.55,"g":[0.0,-0.126,-0.121,-0.116,-0.111,1.472,4.71,4.745,4.75,4.755,4.761,4.767,4.773,4.779,4.785,4.791,4.796,4.801,4.806,4.811]},"hei_01":{"n":"風よけの塀","o":[-15.6,18.454853953787943,22.4],"an":2.8430937220036143,"L":2.7202941017470863,"h":2.4,"t":0.6,"g":[0.0,0.004,0.008,0.013,0.017,0.022]},"hei_02":{"n":"庭の塀・南","o":[0.7,18.430550942328875,25.3],"an":0.0,"L":2.3999999999999986,"h":2.7,"t":0.5,"g":[0.0,-0.005,-0.01,-0.019,-0.045]},"hei_03":{"n":"庭の塀・北","o":[0.7,18.46331823170186,21.5],"an":0.0,"L":1.6000000000000014,"h":1.9,"t":0.5,"g":[0.0,-0.008,-0.012,-0.016]},"hei_04":{"n":"庭の塀・路地側","o":[0.7,18.460789147262826,21.6],"an":1.5683573072410908,"L":8.20002439020763,"h":1.9,"t":0.3,"g":[0.0,0.031,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032,0.032]},"hei_05":{"n":"竈の壁・西","o":[-6.5,18.383946735838624,28.2],"an":1.600787331651772,"L":1.0004498987955368,"h":2.5,"t":0.5,"g":[0.0,0.004,-0.003]},"hei_06":{"n":"竈の壁","o":[-3.7,17.405959381398123,28.1],"an":1.604874038381905,"L":4.402556075736004,"h":3.0,"t":0.6,"g":[0.0,-0.369,-0.617,-0.625,-0.392,-0.015,0.336,0.66]},"hei_07":{"n":"井戸の段の胸壁","o":[0.7,18.06610496798111,27.95],"an":1.603494948395326,"L":10.705722768687783,"h":0.9,"t":0.5,"g":[0.0,0.21,0.303,-2.45,-2.07,-1.691,-1.311,-4.566,-0.627,0.257,0.394,0.423,0.148,-0.264,-0.592,-0.766,-0.881,-0.937,-0.957]},"hei_08":{"n":"中の道の胸壁","o":[-6.8,11.0726240324345,37.65],"an":1.6297168127727568,"L":17.830942207297966,"h":0.9,"t":0.45,"g":[0.0,-0.044,0.392,1.037,1.858,2.316,2.376,2.376,2.375,2.375,2.374,2.374,2.376,2.378,2.378,2.378,2.377,2.358,2.272,2.088,1.224,0.653,0.515,0.642,0.923,1.297,1.647,1.841,2.064,2.241,2.338]},"hei_09":{"n":"下の道の胸壁","o":[-3,6.983758341334976,46.9],"an":1.6648575614228829,"L":10.64706532336493,"h":0.9,"t":0.5,"g":[0.0,-0.022,-0.715,-1.361,-2.184,-2.282,-2.863,-3.338,-3.002,-2.76,-2.739,-2.771,-2.588,-2.016,-1.991,-1.475,0.536,0.955,1.055]},"hei_10":{"n":"上の道の胸壁","o":[-13.4,20.563243948702784,13.6],"an":1.6865555445157074,"L":12.986916493148017,"h":0.9,"t":0.45,"g":[0.0,-0.273,-0.515,-0.288,-0.041,0.088,0.318,0.722,1.13,1.335,1.295,1.375,1.381,1.0,0.804,0.91,1.169,1.378,1.86,1.801,2.876,2.874,2.741]},"hei_11":{"n":"上の道の胸壁","o":[1.7,23.059320780041645,11.9],"an":1.5707963267948966,"L":9.100000000000001,"h":0.9,"t":0.45,"g":[0.0,-1.222,-2.626,-3.563,-4.06,-4.331,-4.437,-4.467,-4.464,-4.443,-4.412,-4.367,-4.289,-4.132,-3.827,-2.463]},"hei_12":{"n":"墓の縁","o":[-20.4,35.499999999999986,-6.8],"an":1.5807959934815619,"L":10.000499987500623,"h":0.6,"t":0.5,"g":[0.0,0.0,0.0,0.0,0.0,0.0,0.0,-0.0,-0.0,-0.0,-0.0,-0.0,-0.0,-0.0,0.0,0.0,0.0,-0.022]},"hei_13":{"n":"長の段の胸壁","o":[-19,28.5,5.7],"an":1.695151321341658,"L":10.480935072788116,"h":0.9,"t":0.45,"g":[0.0,0.0,0.0,0.0,0.0,-0.0,0.0,-0.0,-0.0,-0.0,-0.0,-0.0,-0.0,-0.0,-0.001,-0.053,-0.001,-0.106]},"hei_14":{"n":"口の袖・東","o":[-7.0,13.50000016546424,34.4],"an":3.1326643194099564,"L":5.600223209837263,"h":2.2,"t":0.5,"g":[0.0,0.09,0.275,0.463,0.65,0.741,0.727,0.716,0.743,3.536]},"hei_15":{"n":"機の踊り場の縁","o":[13.95,23.22622515314083,12.1],"an":0.0,"L":3.0,"h":0.9,"t":0.4,"g":[0.0,-1.422,-3.843,-3.847,-3.852,-4.665]},"hei_16":{"n":"橋の先の塀","o":[18.6,18.210733508204495,23.1],"an":1.6207547225168397,"L":8.009993757800315,"h":1.4,"t":0.5,"g":[0.0,0.05,-0.603,-0.426,-0.32,-0.254,-0.176,-0.091,-0.299,-1.016,-0.751,-0.498,-0.379,-0.351]},"hei_17":{"n":"干し場の風よけ","o":[29.4,24.086281717921135,4.6],"an":1.39408747072486,"L":5.688585061331158,"h":1.5,"t":0.6,"g":[0.0,-0.302,-0.553,-0.066,-0.617,-0.051,-0.64,-0.145,-0.639,-0.627]},"hei_18":{"n":"長の段の東","o":[-6.6,45.68363889070976,-1],"an":0.08314123188844118,"L":3.6124783736376886,"h":1.0,"t":0.45,"g":[0.0,0.461,0.323,-10.12,-7.667,-6.001,-4.472]}},"hashi":{"hashi_0":{"n":"一枚石の橋","o":[15.8,18.5,20.4],"an":1.5707963267948966,"L":5.0,"w":1.8},"hashi_1":{"n":"上の渡り板","o":[15.649999999999999,23.5,8.9],"an":1.534448705775876,"L":6.503635162326804,"w":1.2},"hashi_2":{"n":"丸木の橋","o":[16.7,31.8,-6.35],"an":1.5565115842075,"L":8.000714249274855,"w":1.1},"hashi_3":{"n":"滝の上の橋","o":[16.4,59.9,-11.600000000000001],"an":1.5182132651839548,"L":8.610519036176179,"w":1.6}}}''')
def dan_(m,D,seed):
    """石段。一段ごとに石の割れ方・高さ・すり減りが違う。真ん中が凹み、端に欠片と草"""
    r=rng(seed); a_=vn2(seed,5.); n=len(D['st'])
    for i,(x,y,z,an,w2,l2,up) in enumerate(D['st']):
        m.push(Tr(x,y,z),Ry(an+(pi if up<0 else 0)))   # 局所 +z が上る向き。前の面は -z
        cs=sorted(r.uniform(.22,.78,2 if w2>.85 else 1)); cs=[0]+[c for k,c in enumerate(cs) if k==0 or c-cs[k-1]>.20]+[1]; lost=r.random()<.06
        for k,(c0,c1) in enumerate(zip(cs[:-1],cs[1:])):
            u0,u1=-w2+2*w2*c0,-w2+2*w2*c1; uc=(u0+u1)/2; hw=(u1-u0)/2-.006; e=abs(uc)/w2; dy=-.030*(1-e)*(.6+.8*float(a_(i*.3,k)))+r.normal(0,.006)
            if lost and k==len(cs)-2 and i>1:
                for q in range(5): m.push(Tr(uc+r.uniform(-hw,hw),-.17,r.uniform(-l2,l2)),Ry(r.uniform(0,6))); s=r.uniform(.05,.12); pebble_(m,s*1.3,s*.6,s,r,'v_cut' if False else 'rock'); m.S.pop()
                grow(m,(uc,-.10,0),(0,1,0),.22,'ledge'); continue
            chip=r.uniform(.04,.14) if r.random()<.16 else 0; tz=r.uniform(-.018,.018); block(m,(uc,-.11+dy,tz+chip/2),(hw,.115,l2+.015-chip/2),seed*31+i*4+k,rx=r.normal(0,.010),rz=-.035*uc/w2*(1-e*.3)+r.normal(0,.008),rd=.030,amp=.010,skip=((1,-1),(2,1)),plain=((0,1),(0,-1)))
            if k: grow(m,(u0,dy+.0,-l2*.4),(0,1,0),.05,'crack')
        for s in(-1,1):
            q=r.random()
            if q<.62: h_=r.uniform(.10,.20); l=l2*r.uniform(.7,1.15); block(m,(s*(w2+.085),-.10+h_*.4,r.uniform(-.05,.05)),(.095,h_,l),seed*17+i*2+s,rz=s*r.uniform(-.10,.04),rd=.035,skip=((1,-1),),plain=((2,1),(0,-s)))
            elif q<.80: [ (m.push(Tr(s*(w2+r.uniform(-.10,.16)),-.02,r.uniform(-l2,l2)),Ry(r.uniform(0,6))),pebble_(m,g*1.2,g*.7,g,r),m.S.pop()) for g in r.uniform(.03,.085,3)]
            if q>.45: tuft(m,(s*(w2-.02),-.03,-l2+.02),r,'weed' if r.random()<.7 else 'thatch',4,.06,.17,.008)
            grow(m,(s*(w2+.02),0,-l2+.04),(0,1,0),.12,'foot')
        if D['worn'] and r.random()<.75: V=[(r.uniform(-.6,.6)*w2,.012,-l2+.05+.03*r.random()) for _ in range(6)]; [m.add([(x_-.05,.004,z_),(x_+.06,.004,z_+.015),(x_+.01,.010,z_+.04)],[(0,2,1)],'salt') for x_,_,z_ in V]
        m.S.pop()
def dan_w(m,D,seed):
    """崖の足場の板の段"""
    r=rng(seed)
    for i,(x,y,z,an,w2,l2,up) in enumerate(D['st']):
        m.push(Tr(x,y,z),Ry(an)); w=w2*1.25; k=2 if l2>.22 else 1
        for j in range(k): m.box((r.uniform(-.05,.05),-.025-.004*j,(j-(k-1)/2)*(l2*2/k)),(w*r.uniform(.92,1.04),.022,l2/k-.006),('greywood','greywood','plank','tarwood')[int(r.integers(4))],j=.007,rz=r.normal(0,.012),ry=r.normal(0,.012)) if r.random()>.04 else None
        [m.beam((s*w*.78,-.12,-l2-.02),(s*w*.78,-.12,l2+.02),.09,.11,'tarwood') for s in(-1,1)]; nails(m,[(s*w*.78,.0,0) for s in(-1,1)],.010,'iron',1); m.S.pop()
for i_,(k_,D_) in enumerate(DAN_['dan'].items()):
    def _(m,D=D_,s=4000+i_*13): (dan_w if D['wood'] else dan_)(m,D,s); return m,dict(slim=.004,aod=.5,rays=22,tone=(lambda P_,N,I,iv,n: 1-.16*np.clip(vn2(7,9.)(P_[:,0],P_[:,2]),0,1)))
    DV('v_'+k_,(3,.4,6),f"{D_['n']}（{len(D_['st'])}段）。箱の mura_{k_} と同じ原点・向き0。見た目だけで、足は地形が受ける",(),'timber_grey' if D_['wood'] else 'v_cut')(_)
def heiF(D):
    g=np.maximum(np.array(D['g']),-2.2); g=np.convolve(np.r_[g[0],g,g[-1]],[.25,.5,.25],'valid'); L_=D['L']; xs=np.linspace(-L_/2,L_/2,len(g)); sd=int(L_*37)+int(D['h']*91); n1=vn2(sd,11.); br=((sd*.137)%1-.5)*L_*.5 if L_>7 and D['h']<2.3 else None
    def top(x): h=D['h']*(1+.07*float(n1(x,1.)))-(.55*D['h']*max(0,1-abs(x-br)/.85) if br is not None else 0); return float(np.interp(x,xs,g))+h
    return (lambda x: float(np.interp(x,xs,g))),top,br,sd
def hei_(m,D):
    g,top,br,sd=heiF(D); L_=D['L']; t=D['t']; r=rng(sd); tall=D['h']>1.7; m.push(Tr(math.sin(D['an'])*L_/2,0,math.cos(D['an'])*L_/2),Ry(D['an']-pi/2)); b=min(g(x) for x in np.linspace(-L_/2,L_/2,15))-.9
    ph=None
    if tall and '庭' in D['n'] or '竈' in D['n'] or '袖' in D['n']: c0=cover(sd,60.,.55,1.3,(),spots=[(r.uniform(-L_/2,L_/2),r.uniform(.8,D['h']-.2),.5,.4,1.3) for _ in range(int(L_/1.5)+1)]); ph=lambda x,y: np.minimum(c0(x,y-np.vectorize(g)(x)),(np.vectorize(top)(x)-y)*3-.25)
    for s in(0,1): m.push(Ry(pi*s)); f=1-2*s; vface(m,L_,lambda x,f=f: top(f*x),(),None if ph is None else (lambda x,y,f=f: ph(f*x,y)),sd+s,b,ends=False,dens=70,tile=2. if L_<14 else 2.4,zf=t/2-.03,amp=.07,pg=.4); [daub(m,x,g(f*x)+D['h']*.45,r.uniform(.7,1.2),r.uniform(.4,.7),sd+9+s+int(x*3),lift=.03 if ph is not None else .045) for x in ([r.uniform(-L_/2+.8,L_/2-.8)] if L_>3 and D['h']>.8 and r.random()<.7 else [])]; m.S.pop()
    vcap(m,L_,top,b,t=t-.04); x=-L_/2
    while x<L_/2-.05:   # 笠石。低く崩れた所では外れて、足もとに落ちている
        w=min(r.uniform(.32,.66),L_/2-x); w=L_/2-x if L_/2-x-w<.16 else w; c=x+w/2; sl=math.atan((top(c+w*.4)-top(c-w*.4))/(w*.8)); x+=w
        if (br is not None and abs(c-br)<.75) or r.random()<.08:
            for q in range(3): m.push(Tr(c+r.uniform(-.2,.2),top(c)-.05,r.uniform(-.1,.1)*t),Ry(r.uniform(0,6))); s=r.uniform(.07,.14); pebble_(m,s*1.3,s*.6,s,r); m.S.pop()
            if r.random()<.7: s=r.choice([-1,1]); m.push(Tr(c+r.uniform(-.2,.2),g(c)+.04,s*(t/2+r.uniform(.15,.5))),Ry(r.uniform(0,6)),Rz(r.uniform(-.5,.5))); block(m,(0,0,0),(w/2,.06,t/2+.03),sd+int(x*9),skip=((1,-1),)); m.S.pop()
            grow(m,(c,top(c),0),(0,1,0),.20,'ledge'); continue
        block(m,(c,top(c)+.035,0),(w/2-.005,.062,t/2+.035+r.uniform(-.015,.02)),sd+int(x*11),rz=sl+r.normal(0,.015),rx=r.normal(0,.012),skip=((1,-1),),plain=((0,1),(0,-1)))
        if r.random()<.4: grow(m,(c+w/2,top(c)+.08,0),(0,1,0),.06,'crack')
    if br is not None:   # 崩れの足もとの石と、つっかい棒
        for q in range(12): s=r.choice([-1,1]); m.push(Tr(br+r.normal(0,.5),g(br)-.03,s*(t/2+abs(r.normal(.1,.3)))),Ry(r.uniform(0,6))); k=r.uniform(.07,.17); pebble_(m,k*1.3,k*.75,k,r); m.S.pop()
        if D['h']>.85: m.beam((br+1.2,g(br+1.2)+D['h']*.8,t/2),(br+1.2,g(br+1.2)-.1,t/2+.75),.10,.12,'greywood',j=.006)
    for s in(-1,1): m.push(Tr(0,0,0)); [ (m.push(Tr(c,g(c)-.02,s*t/2),Ry(0 if s>0 else pi)),skirt(m,1.4,sd+int(c*7)+s,D_=.42,ends=0,grass=.8),m.S.pop()) for c in np.arange(-L_/2+.7,L_/2-.6,1.4) if abs(g(c+.7)-g(c-.7))<.35]; m.S.pop()
    m.S.pop(); return m,dict(slim=.006,aod=.8,rays=24)
def heicol(D):
    g,top,br,sd=heiF(D); L_=D['L']; N=max(1,round(L_/.9)); o=[]
    for j in range(N): f=(j+.5)/N; x=-L_/2+f*L_; d=f*L_; o.append(dict(x=round(math.sin(D['an'])*d,2),z=round(math.cos(D['an'])*d,2),a=round(D['an'],3),w=round(D['t']/2-.03,2),l=round(L_/N/2,2),h=round(top(x)+.07,2),b=-3))
    return o
for k_,D_ in DAN_['hei'].items():
    def _(m,D=D_): return hei_(m,D)
    DV('v_'+k_,(D_['L'],D_['h'],D_['t']),f"{D_['n']}。箱の mura_{k_} と同じ原点・向き0",heicol(D_),'v_rubble')(_)
def hashi_(m,D,i):
    r=rng(4900+i); L_=D['L']; w=D['w']; m.push(Ry(D['an']))
    if i==0:   # 一枚石。割れた所を流木で継ぐ
        block(m,(-.30,-.20,-.55),(w/2-.32,.19,L_/2-.58),4901,fine=1,cell=.6,rd=.05,amp=.02); block(m,(-.42,-.19,L_/2-.62),(w/2-.46,.18,.55),4902,rd=.05,amp=.02,ry=.06); [m.tube([(w/2-.42+.21*k,-.12,-L_/2+.1+.2*k),(w/2-.40+.21*k,-.10,0),(w/2-.43+.21*k,-.13,L_/2-.1*k)],[.105,.115,.095],8,'greywood',rough=.07,seed=k) for k in(0,1)]; [m.tube([(x,.03,z),(w/2+.02,.05,z)],.014,4,'thatch') for z in(-1.1,.9) for x in(.30,)]; [block(m,(s_*.55,-.62,s*(L_/2-.35)),(.42,.30,.32),4905+s*2+s_) for s in(-1,1) for s_ in(-1,1)]; [grow(m,(.10,-.01,z),(0,1,0),.10,'crack') for z in(-1.6,-.4,.8,1.7)]
    else:
        [m.tube([(s*w*.40,-.20,-L_/2),(s*w*.40+.02,-.26,0),(s*w*.40,-.20,L_/2)],[.13,.14,.12],9,'greywood' if s<0 else 'bark',rough=.05,seed=i+s) for s in(-1,1)]; z=-L_/2
        while z<L_/2-.05:
            q=min(r.uniform(.14,.27),L_/2-z); sag=-.05*math.cos(z/L_*pi)
            if r.random()>.05: m.box((r.uniform(-.05,.05),-.05+sag,z+q/2),(w/2*r.uniform(.9,1.06),.024,q/2-.008),('greywood','greywood','plank','tarwood','timber_red' if r.random()<.2 else 'greywood')[int(r.integers(5))],j=.008,ry=r.normal(0,.03),rz=r.normal(0,.012))
            z+=q
        for s in(-1,1):
            P_=[-L_/2+.15,-L_/6,L_/6,L_/2-.15]; [m.tube([(s*w*.55,-.35,z),(s*w*.56+r.uniform(-.03,.03),.98,z)],[.045,.038],6,'bark',rough=.08) for z in P_]
            for y in(.92,.50): [m.tube(rope((s*w*.55,y,a),(s*w*.55,y,b),.10,6),.017,4,'thatch',rough=.1) for a,b in zip(P_[:-1],P_[1:]) if not(y<.6 and r.random()<.35)]
        if i==3: [m.sheet(lambda u,v,z=z,k=k: A([w*.55+.05+.05*math.sin(u*7+k)*v,.90-.42*v,z+(u-.5)*.22]),4,4,('dyed','linen','burlap')[k%3],.006) for k,z in enumerate(np.arange(-L_/2+.7,L_/2-.5,.62))]
    m.S.pop(); return m,dict(slim=.004,aod=.6,rays=24)
for i_,(k_,D_) in enumerate(DAN_['hashi'].items()):
    def _(m,D=D_,i=i_): return hashi_(m,D,i)
    DV('v_'+k_,(D_['L'],1.2,D_['w']),f"{D_['n']}。箱の mura_{k_} と同じ原点・向き0",(),'v_cut' if i_==0 else 'timber_grey',plat=[dict(x=0,z=0,a=round(D_['an'],3),w=round(D_['w']/2,2),l=round(D_['L']/2,2),y0=0.,y1=0.)])(_)
# ───────── 屋根と天端の歩ける面（どこへでも登れる：棟まで立てる）。部品の座標 ─────────
def rplat(W,Lz,y,ov,vg,top,k=1.,ridge='z',hole=None,o=(0,0,0)):
    """切妻。W 外の幅、Lz 棟の長さ、y 壁の上、top=(軒での面の浮き, 棟での浮き)。hole=(側, x0,x1, z0,z1) は抜く"""
    R_=[]; a=W/2+ov; z0,z1=-Lz/2-vg,Lz/2+vg
    for s in(-1,1):
        H=lambda x: y+(W/2-x)*k+top[0]+(top[1]-top[0])*(1-x/a); Q=[(0,a,z0,z1)]
        if hole and hole[0]==s: _,h0,h1,g0,g1=hole; Q=[(0,a,z0,g0),(0,a,g1,z1),(0,h0,g0,g1),(h1,a,g0,g1)]
        for x0,x1,q0,q1 in Q:
            if x1-x0>.08 and q1-q0>.08: R_.append((s*(x0+x1)/2,(q0+q1)/2,(q1-q0)/2,(x1-x0)/2,H(x1),H(x0),-s*pi/2))
    return [plr(p,ridge,o) for p in R_]
def plr(p,ridge,o=(0,0,0)):
    x,z,w,l,y0,y1,a=p; b=o[3] if len(o)>3 else (pi/2 if ridge=='x' else 0); C_,S_=math.cos(b),math.sin(b); return P(round(o[0]+x*C_+z*S_,2),round(o[2]-x*S_+z*C_,2),round(w,2),round(l,2),round(o[1]+y0,2),round(o[1]+y1,2),a+b)
def hplat(W,Lz,y,ov,top,ridge='x',one=0,d=.7):
    """寄せ棟。三角の所は細い帯に割る"""
    a=W/2+ov; b=Lz/2+ov; q=Lz/2-W/2; R_=[]; H=lambda r: y+W/2-r+top[0]+(top[1]-top[0])*(1-r/a)
    for s in(-1,1):
        e0=-q if one in(0,-1) else -Lz/2-.2; e1=q if one in(0,1) else Lz/2+.2; R_.append((s*a/2,(e0+e1)/2,(e1-e0)/2,a/2,H(a),H(0),-s*pi/2)); n=int(math.ceil(a/d)); e=a/n
        for i in range(n):
            r=(i+.5)*e
            for sz in(-1,1):
                if one not in(0,sz): continue
                R_.append((s*(r+a)/2,sz*(q+r),e/2,(a-r)/2,H(a),H(r),-s*pi/2)); R_.append((s*r,sz*(q+(r+a)/2),e/2,(a-r)/2,H(a),H(r),0 if sz<0 else pi))
    return [plr(p,ridge) for p in R_]
ST_=(.33,.50); PL_=(.07,.08)
for n_,p_ in {
 'v_chichi_yane':rplat(4,6,0,.40,.24,ST_),'v_gonin_yane':rplat(5,6,2.5,.40,.24,ST_),'v_azukari_yane':rplat(5,6,5.,.40,.24,ST_)+rplat(4,4,2.5,.30,.22,PL_,o=(.3,0,4.6,.27)),
 'v_hitsugi_yane':rplat(5,6,0,.36,.20,ST_,hole=(1,.80,2.05,-2.0,-.30)),'v_hitsugi_geya':[P(0,-.62,1.55,1.8,2.2-.30*.4+.06,3.4+.06,pi/2)],
 'v_hata_yane':[P(0,0,2.2,2.34,-.34*.625+.06,2.5+.34*.625+.06,-pi/2)],'v_yado_yane':rplat(5.5,8,5.0,.30,.28,(.09,.14),ridge='x',o=(0,0,.25,pi/2)),
 'v_gyofu_yane':hplat(5,6,2.5,.38,ST_,one=1),'v_nuu_yane':hplat(4,6,2.5,.38,(.38,.55)),'v_kaji_yane':hplat(5,8,3.,.36,(.07,.10)),'v_osa_yane':rplat(5,8,3.,.34,.20,(.07,.13),ridge='x'),
 'v_wakamono_yane':rplat(4,4,4.97,.30,.28,PL_,hole=(-1,.25,1.85,-1.6,.2)),'v_hosu_yane':[P(0,-.05,3.25,2.95,2.47-.45*.49+.06,2.47+5.3*.49+.06,pi)],
 'v_funadaiku_yane':rplat(5,4,2.5,.30,.22,PL_,ridge='x')+rplat(4,6,5.0,.30,.22,PL_,o=(3.6,0,-.4,-.3)),
 'v_amigoya':rplat(4,4,2.5,.30,.22,PL_),'v_funagoya':rplat(4,8,3.1,.30,.32,PL_,ridge='x'),'v_ibushi':rplat(3,4,2.5,.30,.22,PL_),
 'v_chimney':[P(.03,0,.46,.33,2.35)],'v_kaji_ento':[P(0,0,.80,.80,9.66)],'v_osa_to':[P(0,0,2.45,2.45,10.06)],
 }.items(): K[n_]['plat']=list(K[n_].get('plat') or [])+p_
K['v_osa_to']['col']=[B(0,0,2.5,2.5,10.04)]+[B(x if s_ else q*2.33,q*2.33 if s_ else x,.40 if s_ else .20,.20 if s_ else .40,10.94,9.9) for s_ in(0,1) for q in(-1,1) for x in(-2.05,-.70,.70,2.05)]
K['v_wakamono_yane']['col']=[B(0,q*1.845,w_,.05,h_,b_) for q in(-1,1) for w_,b_,h_ in((1.93,2.5,4.95),(1.4,4.95,5.5),(.8,5.5,6.1))]+[B(q*1.845,0,.05,1.93,4.95,2.5) for q in(-1,1)]
K['v_wakamono_yane']['plat']+=[P(0,0,1.85,1.85,2.54)]
K['v_yado_yane']['col']=[B(0,2.90,4.0,.07,5.0,2.5),B(0,-2.40,4.0,.07,5.0,2.5)]+[B(q*3.9,.25,.07,w_,h_,b_) for q in(-1,1) for w_,b_,h_ in((2.75,2.5,5.0),(2.0,5.0,5.7),(1.2,5.7,6.5))]; K['v_yado_yane']['plat']+=[P(-.75,0,2.95,2.4,2.55),P(3.55,0,.20,2.4,2.55),P(2.9,.72,.5,1.72,2.55)]
K['v_hata_yane']['col']=[B(-1.865,0,.05,1.95,2.3,-.1)]+[B(x,q*1.865,.32,.05,(2-x)*.625-.06,-.1) for q in(-1,1) for x in(-1.65,-1.0,-.35,.3,.95)]
K['v_funadaiku_yane']['col']=[dict(B(3.6+u*math.cos(-.3)+v*math.sin(-.3),-.4-u*math.sin(-.3)+v*math.cos(-.3),w,l,h_,2.45),a=-.3) for u,v,w,l,h_ in((0,2.92,1.98,.05,5.),(0,-2.92,1.98,.05,5.),(0,2.92,1.1,.05,5.8),(0,-2.92,1.1,.05,5.8),(1.92,0,.05,2.95,4.95),(-1.92,0,.05,2.95,4.95))]; K['v_funadaiku_yane']['plat']+=[P(3.6,-.4,1.9,2.9,2.54,2.54,-.3)]
# ───────── 遠くから見た村の影の形。煙出し・塔屋・旗竿・布の列は、減らさず太らせる ─────────
@DV('v_tooi_mura',(46,60,64),'忘れ村の遠景だけの形（170m より遠くで、村の家ぜんぶの代わりに一つ置く）。原点は L(0,0,0)＝世界(-1150,0,1960)、向き0。煙出し1.6倍・旗竿3倍・布2倍の太さ。窓の灯が六つ',(),'v_plaster',far_only=1)
def _(m):
    m.gs=.9
    def hut(o,a,W,D,H,R_,roof,ridge='x',up=None):
        m.push(Tr(*o),Ry(a)); w,d=W/2,D/2; V=[(x,y,z) for y in(-3.,H) for x,z in((-w,-d),(w,-d),(w,d),(-w,d))]; F=[f for i in range(4) for f in((i,i+4,(i+1)%4+4),(i,(i+1)%4+4,(i+1)%4))]; V=A(V,float); c=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][2]]-V[F[0][0]])@A([0,0,-1.]); m.add(V,F if c>0 else [f[::-1] for f in F],up or 'v_cut')
        e=.45; hip=roof[1]; q=(w if ridge=='x' else d); q2=(q-(d if ridge=='x' else w)*1.) if hip else q+e; r=lambda u,y,v: (u,y,v) if ridge=='x' else (v,y,u); s=(d if ridge=='x' else w)+e; lo=H-e*.8; P_=[r(-q-e,lo,-s),r(q+e,lo,-s),r(q+e,lo,s),r(-q-e,lo,s),r(-q2,R_,0),r(q2,R_,0)]; F=[(0,5,1),(0,4,5),(3,2,5),(3,5,4),(0,3,4),(1,5,2)]; V=A(P_,float); c_=V.mean(0)-A([0,1.5,0]); m.add(V,[f if np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])@(V[list(f)].mean(0)-c_)>0 else f[::-1] for f in F]+[(0,1,2),(0,2,3)],roof[0]); m.S.pop()
    th,sl,wd=('thatch','slate_one','timber_grey')
    for o,a,W,D,H,R_,rf,rg,up in(((-10.45,18.5,16.35),.15,8,5.5,5.,7.9,(sl,0),'x',None),((-3.53,18.5,15.3),.15,6,5,2.5,5.4,(th,1),'x',None),((4.2,18.5,15.2),0,5,6,2.5,5.4,(th,0),'z',None),((8.7,21.5,14.2),0,4,4,2.6,5.2,(wd,0),'z',None),((-11.75,15.5,26.4),0,5,6,5.,7.9,(th,0),'z',None),((-11.45,15.5,31.),.27,4,4,2.5,4.7,(wd,0),'z',None),((10.9,18.5,24.3),0,4,6,2.9,5.4,(th,0),'z',None),((2.45,16.,30.6),.1,6,5,2.5,4.9,(wd,0),'x',wd),((7.6,13.5,31.),0,4,4,2.5,4.7,(wd,0),'z',wd),((-1.,8.5,40.2),.08,6,5,2.5,5.4,(th,0),'x',None),((6.,8.5,39.9),.04,8,5,3.,5.7,(sl,1),'x',None),((-4.3,23.5,6.2),.12,6,4,2.5,5.,(th,1),'x',None),((2.2,26.5,4.1),0,4,4,5.,7.1,(wd,0),'z',None),((-13.2,28.5,-.8),.05,8,5,3.,5.7,(sl,0),'x',None),((21.2,18.5,16.6),-.05,4,5,2.5,5.1,(wd,0),'x',None),((24.8,18.5,16.4),-.35,4,6,5.,7.2,(wd,0),'z',wd),((20.2,3.5,49.2),-.1,8,4,3.1,5.3,(wd,0),'x','timber_tar'),((27.2,23.5,6.2),-.2,3,4,2.5,4.4,('timber_tar',0),'z','timber_tar')): hut(o,a,W,D,H,R_,rf,rg,up)
    m.box((-3.6,14.2,31.2),(3.,1.7,.45),'v_cut',ry=.1); m.box((-3.4,14.6,28.9),(3.,2.,.35),'v_cut',ry=.1)   # 崩れた壁
    m.box((-19.6,33.4,-.4),(2.6,6.2,2.6),'v_cut',ry=.05); [m.box((-19.6+sx*2.1,40.0,-.4+sz*2.1),(.6,.6,.6),'v_cut') for sx in(-1,1) for sz in(-1,1)]
    m.box((8.55,13.2,38.5),(1.25,5.0,1.25),'v_rubble',ry=.04); m.box((8.55,18.3,38.5),(1.45,.25,1.45),'timber_tar',ry=.04); m.box((10.9,23.9,21.85),(.72,2.0,.6),'v_rubble'); m.box((-1.65,21.6,27.2),(.75,2.2,.6),'v_rubble')
    t=(-7.4,43.7,3.0); m.tube([(-7.4,28.,3.),t,(-7.4,45.2,3.)],[.42,.30,.22],6,'timber_grey')
    for e,n,sg in(((-2.8,21.6,22.4),13,2.2),((12.4,25.2,8.6),11,2.),((-14.6,34.6,-1.),6,.8),((-10.,26.,13.6),6,.6)):
        P_=rope(t,e,sg,n+1); m.tube(P_[::2] if len(P_)>6 else P_,.07,3,'burlap'); d=A(e)-A(t); d[1]=0; d/=np.linalg.norm(d)
        for i in range(1,n): p=A(P_[i]); k=(.62,.75,.55)[i%3]; m.box(tuple(p-A([0,.72,0])),(.03,.70,k),('dyed','linen','burlap','linen')[i%4],ry=math.atan2(d[0],d[2]))
    for x,y,z in((-9.6,20.2,18.95),(-7.6,22.4,19.4),(5.7,19.8,18.35),(6.,10.,42.55),(4.4,10.2,42.6),(-13.2,30.2,1.85)): m.box((x,y,z),(.45,.42,.06),'wax')
    return m,dict(aod=3.,rays=26)
KUMI={'父の家': {'no': 5, 'o': [-1139.1, 18.5, 1984.3], 'a': 0, 'put': [{'m': 'v_chichi_w', 'x': -1.73, 'y': 0, 'z': 0, 'a': -1.5708}, {'m': 'v_chichi_e', 'x': 1.73, 'y': 0, 'z': 0, 'a': 1.5708}, {'m': 'v_chichi_s', 'x': 0, 'y': 0, 'z': 2.73, 'a': 0}, {'m': 'v_chichi_n', 'x': 0, 'y': 0, 'z': -2.73, 'a': 3.1416}, {'m': 'v_chichi_kugiyama', 'x': -2.0, 'y': 0, 'z': -0.1, 'a': -1.5708}, {'m': 'v_chichi_naka', 'x': 0, 'y': 0.05, 'z': 0, 'a': 0}, {'m': 'v_chichi_yane', 'x': 0, 'y': 2.9, 'z': 0, 'a': 0}, {'m': 'v_chimney', 'x': 0, 'y': 4.75, 'z': -2.45, 'a': 0}, {'m': 'v_hearth', 'x': 0, 'y': 0, 'z': -1.98, 'a': 0}, {'m': 'v_chichi_yuka', 'x': 0, 'y': 0.05, 'z': 0, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'id': 'mura_chichi_to', 'a': -1.5708, 'leaf': 'v_chichi_to', 'bar': 'v_chichi_kugi', 'open': 'laid:mura_chichi', 'x': -1140.94, 'y': 18.5, 'z': 1984.2}, {'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'id': 'mura_chichi_ura', 'a': 1.5708, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'open': 'inside', 'x': -1137.3, 'y': 18.5, 'z': 1984.2}]}, '始まりの船': {'no': 0, 'o': [-1165.5, 0, 2196.5], 'a': 1.6705, 'put': [{'m': 'v_fune_hada', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_fune_hone', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_fune_ato', 'x': 0, 'y': 0, 'z': 0, 'a': 0}], 'gates': []}, '機を織る女': {'no': 3, 'o': [-1141.3, 21.5, 1974.2], 'a': 0, 'put': [{'m': 'v_hata_e', 'x': 1.73, 'y': 0, 'z': 0, 'a': 1.5708}, {'m': 'v_hata_w', 'x': -1.73, 'y': 0, 'z': 0, 'a': -1.5708}, {'m': 'v_hata_s', 'x': 0, 'y': 0, 'z': 1.73, 'a': 0}, {'m': 'v_hata_n', 'x': 0, 'y': 0, 'z': -1.73, 'a': 3.1416}, {'m': 'v_hata_yane', 'x': 0, 'y': 2.5, 'z': 0, 'a': 0}, {'m': 'v_hata_naka', 'x': 0, 'y': 0.04, 'z': 0, 'a': 0}, {'m': 'v_hata_soto', 'x': 2.0, 'y': 0, 'z': 0, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'id': 'mura_hata_to', 'a': 1.5708, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'open': 'laid:mura_hata', 'x': -1139.5, 'y': 21.5, 'z': 1973.6}]}, '棺屋': {'no': 6, 'o': [-1151.0, 8.5, 2000.2], 'a': 0.08, 'put': [{'m': 'v_hitsugi_s', 'x': 0, 'y': 0, 'z': 2.23, 'a': 0}, {'m': 'v_hitsugi_n', 'x': 0, 'y': 0, 'z': -2.23, 'a': 3.1416}, {'m': 'v_hitsugi_e', 'x': 2.73, 'y': 0, 'z': 0, 'a': 1.5708}, {'m': 'v_hitsugi_w', 'x': -2.73, 'y': 0, 'z': 0, 'a': -1.5708}, {'m': 'v_hitsugi_yane', 'x': 0, 'y': 2.5, 'z': 0, 'a': -1.5708}, {'m': 'v_hitsugi_geya', 'x': -4.5, 'y': 0, 'z': 0.5, 'a': 0}, {'m': 'v_hitsugi_soto', 'x': -1.4, 'y': 0, 'z': 3.55, 'a': 0.12}, {'m': 'v_hitsugi_naka', 'x': 0, 'y': 0.02, 'z': 0, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'id': 'mura_hitsugi_to', 'a': 0.08, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'open': 'laid:mura_hitsugi', 'x': -1150.218, 'y': 8.5, 'z': 2002.445}]}, '宿': {'no': '宿', 'o': [-1160.45, 18.5, 1976.35], 'a': 0.15, 'put': [{'m': 'v_yado', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_yado_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_yado_soto', 'x': 0, 'y': 0, 'z': 2.5, 'a': 0}, {'m': 'v_hearth', 'x': -3.0, 'y': 0.02, 'z': -1.35, 'a': 0}, {'m': 'table', 'x': -0.6, 'y': 0.02, 'z': -0.6, 'a': 0.2}, {'m': 'stool_pair', 'x': -0.5, 'y': 0.02, 'z': 0.5, 'a': 0}, {'m': 'bed_straw', 'x': 2.4, 'y': 2.58, 'z': 0.8, 'a': 1.5707963267948966}, {'m': 'bed_straw', 'x': -1.0, 'y': 2.58, 'z': 1.2, 'a': 1.5707963267948966}, {'m': 'bed_plank', 'x': -2.6, 'y': 2.58, 'z': -1.2, 'a': 0}], 'gates': [{'id': 'mura_yado', 'a': 0.15, 'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'open': 'open', 'x': -1159.118, 'y': 18.5, 'z': 1978.475}]}, '漁師の夫婦': {'no': 1, 'o': [-1153.529, 18.5, 1975.304], 'a': 0.15, 'put': [{'m': 'v_gyofu', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_gyofu_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'net_mend', 'x': 1.75, 'y': 0, 'z': 3.3, 'a': 0.3}, {'m': 'oars_lean', 'x': -2.45, 'y': 0, 'z': 2.75, 'a': 0}, {'m': 'creels', 'x': 2.4, 'y': 0, 'z': 2.95, 'a': 0.2}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_gyofu', 'a': 0.15, 'open': 'laid:mura_gyofu', 'x': -1152.691, 'y': 18.5, 'z': 1977.503}]}, '五人の家族': {'no': 2, 'o': [-1145.8, 18.5, 1975.2], 'a': 0, 'put': [{'m': 'v_gonin', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_gonin_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'firewood', 'x': -1.7, 'y': 0, 'z': 3.35, 'a': 0}, {'m': 'shoe_row', 'x': 0.95, 'y': 0, 'z': 3.2, 'a': 0}, {'m': 'table', 'x': 0.4, 'y': 0.02, 'z': 0.2, 'a': 0.1}, {'m': 'v_hearth', 'x': 0, 'y': 0.02, 'z': -2.0, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_gonin', 'a': 0, 'open': 'laid:mura_gonin', 'x': -1145.8, 'y': 18.5, 'z': 1978.0}]}, '荷を預かる女': {'no': 4, 'o': [-1161.75, 15.5, 1986.4], 'a': 0, 'put': [{'m': 'v_azukari', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_azukari_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'trunk', 'x': 3.1, 'y': 0, 'z': -0.6, 'a': 1.5707963267948966}, {'m': 'sack_stack', 'x': 3.2, 'y': 0, 'z': -1.9, 'a': 1.5707963267948966}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_azukari', 'a': 1.5708, 'open': 'laid:mura_azukari', 'x': -1159.45, 'y': 15.5, 'z': 1988.7}]}, '鍵を預かる男': {'no': 7, 'o': [-1153.6, 13.5, 1991.2], 'a': 0.1, 'put': [{'m': 'v_kagi', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'ladder_fallen', 'x': 1.2, 'y': 0.02, 'z': 1.0, 'a': 0.6}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_kagi', 'a': 0.1, 'open': 'laid:mura_kagi', 'x': -1153.37, 'y': 13.5, 'z': 1993.489}]}, '魚を干す女': {'no': 8, 'o': [-1147.55, 16.0, 1990.6], 'a': 0.1, 'put': [{'m': 'v_hosu', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_hosu_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'boat_half', 'x': -0.2, 'y': -2.5, 'z': 0.6, 'a': 1.5707963267948966}, {'m': 'creels', 'x': 1.9, 'y': -2.5, 'z': 1.7, 'a': 0.3}, {'m': 'fish_rack', 'x': 2.2, 'y': 0, 'z': 2.95, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_hosu', 'a': 0.1, 'open': 'laid:mura_hosu', 'x': -1145.911, 'y': 16.0, 'z': 1992.908}]}, '網小屋': {'no': '小屋', 'o': [-1142.4, 13.5, 1991.0], 'a': 0, 'put': [{'m': 'v_amigoya', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'net_heap', 'x': 0.9, 'y': 0, 'z': 0.7, 'a': 0.4}, {'m': 'net_heap', 'x': -1.0, 'y': 0, 'z': -0.6, 'a': 1.4}], 'gates': []}, '鐘直しの鍛冶': {'no': 9, 'o': [-1144.0, 8.5, 1999.9], 'a': 0.04, 'put': [{'m': 'v_kaji', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_kaji_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_kaji_ento', 'x': 2.6, 'y': 0, 'z': -1.3, 'a': 0}, {'m': 'v_hearth', 'x': 1.0, 'y': 0.03, 'z': -1.45, 'a': 0}, {'m': 'grindstone', 'x': -3.0, 'y': 0.03, 'z': 0.9, 'a': 0.4}, {'m': 'chopping_block', 'x': -0.6, 'y': 0.03, 'z': 0.2, 'a': 0.2}, {'m': 'trough', 'x': 2.3, 'y': 0, 'z': 3.0, 'a': 0}, {'m': 'peat_stack', 'x': 3.4, 'y': 0, 'z': 3.1, 'a': 0.1}, {'m': 'bell_split', 'x': -2.4, 'y': 0.03, 'z': -1.0, 'a': 0.7}], 'gates': []}, '縫い物の老女': {'no': 10, 'o': [-1154.3, 23.5, 1966.2], 'a': 0.12, 'put': [{'m': 'v_nuu', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_nuu_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'clothesline', 'x': 2.2, 'y': 0, 'z': 3.2, 'a': 0.1}, {'m': 'stool_pair', 'x': -1.6, 'y': 0, 'z': 2.5, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_nuu', 'a': 0.12, 'open': 'laid:mura_nuu', 'x': -1154.085, 'y': 23.5, 'z': 1967.987}]}, '抜けた若者の家': {'no': 11, 'o': [-1147.8, 26.5, 1964.1], 'a': 0, 'put': [{'m': 'v_wakamono', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_wakamono_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'wara', 'x': 0.6, 'y': 0.02, 'z': -0.6, 'a': 0}, {'m': 'shutter_fallen', 'x': 1.3, 'y': 0, 'z': 2.7, 'a': 0.5}], 'gates': [{'id': 'mura_wakamono', 'a': 0, 'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': -1, 'leaf': 'v_chichi_ura', 'open': 'open', 'x': -1148.2, 'y': 26.5, 'z': 1965.9}]}, '長の家': {'no': 12, 'o': [-1163.2, 28.5, 1959.2], 'a': 0.05, 'put': [{'m': 'v_osa', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_osa_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_osa_to', 'x': -6.4, 'y': 0, 'z': 0.1, 'a': 0}], 'gates': [{'id': 'mura_osa', 'a': 0.05, 'w': 1.24, 'h': 2.2, 'open': 'laid:mura_osa', 'x': -1163.085, 'y': 28.5, 'z': 1961.497}]}, '舟大工': {'no': 13, 'o': [-1128.8, 18.5, 1976.6], 'a': -0.05, 'put': [{'m': 'v_funadaiku', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'v_funadaiku_yane', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'sawhorse', 'x': 4.4, 'y': 0, 'z': 3.4, 'a': 0.3}, {'m': 'plank_stack', 'x': 2.4, 'y': 0, 'z': 4.2, 'a': 0.2}, {'m': 'shavings', 'x': 4.0, 'y': 0, 'z': 2.6, 'a': 0}, {'m': 'barrels', 'x': -1.7, 'y': 0, 'z': 3.1, 'a': 0}], 'gates': [{'w': 0.96, 'h': 1.96, 'hinge': -1, 'swing': 1, 'leaf': 'v_chichi_ura', 'bar': 'v_chichi_ura_ita', 'id': 'mura_funadaiku', 'a': -0.05, 'open': 'laid:mura_funadaiku', 'x': -1128.915, 'y': 18.5, 'z': 1978.897}]}, '舟小屋': {'no': '小屋', 'o': [-1129.8, 3.5, 2009.2], 'a': -0.1, 'put': [{'m': 'v_funagoya', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'boat', 'x': -0.4, 'y': 0.42, 'z': 0, 'a': 1.5707963267948966}, {'m': 'barrels', 'x': 2.9, 'y': 0, 'z': 1.1, 'a': 0}], 'gates': []}, '燻し小屋': {'no': '小屋', 'o': [-1122.8, 23.5, 1966.2], 'a': -0.2, 'put': [{'m': 'v_ibushi', 'x': 0, 'y': 0, 'z': 0, 'a': 0}, {'m': 'woodpile', 'x': 2.4, 'y': 0, 'z': 0.4, 'a': 1.5707963267948966}], 'gates': []}}
KAE={'mura_dan_01_0': 'v_dan_01_0', 'mura_dan_03_0': 'v_dan_03_0', 'mura_dan_04_0': 'v_dan_04_0', 'mura_dan_06_0': 'v_dan_06_0', 'mura_dan_08_0': 'v_dan_08_0', 'mura_dan_09_0': 'v_dan_09_0', 'mura_dan_11_0': 'v_dan_11_0', 'mura_dan_12_0': 'v_dan_12_0', 'mura_dan_13_0': 'v_dan_13_0', 'mura_dan_14_0': 'v_dan_14_0', 'mura_dan_14_1': 'v_dan_14_1', 'mura_dan_14_2': 'v_dan_14_2', 'mura_dan_16_0': 'v_dan_16_0', 'mura_dan_17_0': 'v_dan_17_0', 'mura_dan_17_1': 'v_dan_17_1', 'mura_dan_18_0': 'v_dan_18_0', 'mura_dan_18_1': 'v_dan_18_1', 'mura_dan_18_2': 'v_dan_18_2', 'mura_dan_19_0': 'v_dan_19_0', 'mura_dan_20_0': 'v_dan_20_0', 'mura_dan_22_0': 'v_dan_22_0', 'mura_dan_24_0': 'v_dan_24_0', 'mura_dan_26_0': 'v_dan_26_0', 'mura_hei_00': 'v_hei_00', 'mura_hei_01': 'v_hei_01', 'mura_hei_02': 'v_hei_02', 'mura_hei_03': 'v_hei_03', 'mura_hei_04': 'v_hei_04', 'mura_hei_05': 'v_hei_05', 'mura_hei_06': 'v_hei_06', 'mura_hei_07': 'v_hei_07', 'mura_hei_08': 'v_hei_08', 'mura_hei_09': 'v_hei_09', 'mura_hei_10': 'v_hei_10', 'mura_hei_11': 'v_hei_11', 'mura_hei_12': 'v_hei_12', 'mura_hei_13': 'v_hei_13', 'mura_hei_14': 'v_hei_14', 'mura_hei_15': 'v_hei_15', 'mura_hei_16': 'v_hei_16', 'mura_hei_17': 'v_hei_17', 'mura_hei_18': 'v_hei_18', 'mura_hashi_0': 'v_hashi_0', 'mura_hashi_1': 'v_hashi_1', 'mura_hashi_2': 'v_hashi_2', 'mura_hashi_3': 'v_hashi_3'}   # mura_kae
# ───────── 焼く・まとめる ─────────
def slim(d,e):
    """6mm ほどの見えない差だけで三角を減らす（build/kit_slim.mjs、meshoptimizer）"""
    import base64,subprocess,tempfile; q=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); C=ROOT_ if 'ROOT_' in globals() else os.path.dirname(os.path.dirname(os.path.abspath(__file__))); t=tempfile.mkdtemp(); json.dump(dict(P=q(d['P']),N=q(d['N']),I=q(d['I']),g=json.loads(str(d['g']))),open(t+'/i','w')); r=subprocess.run(['node',C+'/build/kit_slim.mjs',t+'/i',t+'/o',str(e),C+'/game/vendor/meshopt_simplifier.js'],capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr[-300:])
    I=np.fromfile(t+'/o','<u4'); g=[];o=0
    for m,k in json.loads(r.stdout): g.append([m,o,k]); o+=k
    u,iv=np.unique(I,return_inverse=True); f=np.argsort(np.unique(iv,return_index=True)[1]) if 0 else np.arange(len(u)); d=dict(d); d['I']=iv.reshape(-1).astype('<u4'); d['g']=json.dumps(g)
    for k in('P','N','U'):
        if k in d: d[k]=d[k][u]
    return d
def bake(n):
    global LO,ARC,FINE; ARC=9; bpy.ops.wm.read_factory_settings(use_empty=True); t=time.time(); r=''
    for far in(False,):   # 粗い形は端末の中で作る（docs/13）
        LO=far; ARC=9; FINE=0 if far else FINES.get(n,0); e=globals()['m_'+n](Mesh(K[n]['mat'])); m,o=e if isinstance(e,tuple) else (e,{}); o=dict(o); o['tris']=o.pop('far',420) if far else o.pop('max',None); o.pop('far',None); o.pop('max',None)
        if far: o['rays']=20
        sl=o.pop('slim',0); d=finish(m,**o); d=slim(d,sl) if sl and not far else d; json.dump(m.__dict__.get('grow',[]),open(f'{CACHE}/gr_{n}.json','w')); np.savez(f"{CACHE}/{n}{'@far' if far else ''}.npz",**d); lo,hi=d['P'].min(0),d['P'].max(0); r+=f"{n}{'@far' if far else ''}: {len(d['I'])//3} tris {len(d['P'])} v  size {np.round(hi-lo,1)} lo {np.round(lo,1)}  {json.loads(d['g'])}\n"
    LO=False; return r+f'   {time.time()-t:.1f}s'
def safe(n):
    try: return bake(n)
    except Exception: import traceback; return n+' 失敗\n'+traceback.format_exc()[-700:]
AUTO=dict(boulder_a=.5,boulder_b=.5,boulder_c=.5,boulder_d=.4,boulder_e=.4,slab_a=.4,shorerock_a=.6,cliff_a=1.4,cliff_b=1.8,face_a=1.4,face_b=1.2,coast_a=6,coast_b=3.6,stack_a=1.6,stump_a=.5,stump_b=.5,log_a=.8,log_b=.7,slag=.8,basalt=.9,ice_spire=.8,ice_wall=1.5,coral_a=.5,coral_b=.7,giant_anchor=.9,salt_pillar=.6,column_fallen=.9,cairn=.5,campfire=0)
AUTO|={f'mossrock_{i}':.4 for i in range(1,7)}|{f'greyrock_{i}':.4 for i in range(1,8)}
def autocol(P_,I_,w,back=False):
    """形を長い軸で輪切りにし、歩く人の高さ(0.25〜1.8m)にある部分を箱で包む。1.4m 以上の空きは通れるように分ける"""
    if not w: return []
    T=P_[I_.reshape(-1,3)].astype(float); ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); r=np.random.default_rng(0); k=r.choice(len(T),60000,p=ar/ar.sum()); u,v=r.random((2,60000)); f=u+v>1; u[f],v[f]=1-u[f],1-v[f]; q=T[k,0]+(T[k,1]-T[k,0])*u[:,None]+(T[k,2]-T[k,0])*v[:,None]
    b=q[(q[:,1]>.25)&(q[:,1]<1.8)]
    if len(b)<40: return []
    ax=0 if np.ptp(b[:,0])>=np.ptp(b[:,2]) else 2; o=2-ax; lo,hi=b[:,ax].min(),b[:,ax].max(); n=max(1,int(round((hi-lo)/w))); st=(hi-lo)/n; R=[]
    for i in range(n):
        m=(b[:,ax]>=lo+i*st)&(b[:,ax]<=lo+(i+1)*st); a=np.sort(b[m][:,o])
        if len(a)<12: continue
        for g in np.split(a,np.where(np.diff(a)>1.4)[0]+1):
            if len(g)<10: continue
            c0,c1=np.quantile(g,(.02,.98)); a0=(q[:,ax]>=lo+i*st)&(q[:,ax]<=lo+(i+1)*st)&(q[:,o]>=c0)&(q[:,o]<=c1); h=float(np.quantile(q[a0][:,1],.93)); bt=float(q[a0][:,1].min()); R.append([lo+i*st,lo+(i+1)*st,c0,c1,h,-3 if bt<.6 else bt-.1])
    M_=[]
    for c in R:   # ほぼ同じ隣はまとめる
        t=next((d for d in M_ if abs(d[1]-c[0])<.01 and abs(d[2]-c[2])<.22 and abs(d[3]-c[3])<.22 and abs(d[4]-c[4])<.35),None)
        if t: t[1]=c[1]; t[2]=min(t[2],c[2]); t[3]=max(t[3],c[3]); t[4]=max(t[4],c[4])
        else: M_.append(c)
    if back:   # 背の開いた崖：表の面から奥へ 2.5m 以上を塞ぐ
        for c in M_: c[2]=min(c[2],c[3]-2.5); c[5]=-3
    O=[]
    for a0,a1,c0,c1,h,bt in M_: x,z,ww,l=((a0+a1)/2,(c0+c1)/2,(a1-a0)/2,(c1-c0)/2); O.append(B(x,z,ww,l,h,bt) if ax==0 else B(z,x,l,ww,h,bt))
    return O
REG=dict(shio='whale_rib whale_skull salt_pillar lighthouse jetty boat net_rack',ashi='mangrove willow reedhut boardwalk root_arch lantern_post',oto='cityhouse_a cityhouse_b cityhouse_c stairs bridge citywall citywall_ruin citygate butt_tower belfry statue fountain roof_ruin',kuro='foundry chimney crucible slag basalt chain_post gantry',sake='coral_a coral_b sunken_hall giant_anchor ship_broken ledge_stairs',shimo='ice_spire frozen_ship ice_wall pine_dead cairn tent')
REG={n:r for r,v in REG.items() for n in v.split()}
def atlas():
    """小物の質感を4つずつ1枚にまとめる"""
    from PIL import Image
    T=os.path.join(OUT,'tex')
    for k,v in ATLAS.items():
        for sfx in 'cn':
            P_=[f'{CACHE}/tex/scan_{n}_{sfx}.webp' for n in v]; o=f'{T}/scan_{k}_{sfx}.webp'
            if os.path.exists(o) and all(os.path.getmtime(o)>=os.path.getmtime(p) for p in P_): continue
            S=Image.new('RGB',(1024,1024),(90,80,70) if sfx=='c' else (128,128,190))
            for i,p in enumerate(P_): S.paste(Image.open(p).convert('RGB').resize((512,512),Image.LANCZOS),(i%2*512,i//2*512))
            S.save(o,quality=88,method=6)
def pack():
    """部品ごとに読めるように分ける。重い部品は単独、軽い部品は地方ごと、粗い形はまとめて far"""
    atlas(); files={}; idx={}
    for n in K:
        for q in(n,):
            p=f'{CACHE}/{q}.npz'
            if not os.path.exists(p): continue
            z=np.load(p); g=[[ALIAS.get(k_,k_),a_,c_] for k_,a_,c_ in json.loads(str(z['g']))]; P_=z['P']; uv=None
            if len(P_)>65535: print('失敗：頂点が多すぎて入れられない',q,len(P_)); continue
            if 'U' in z:
                uv=z['U'].astype(np.float64)/65535*(1 if 'T' in z else 8); vm=np.zeros(len(P_),int)
                for j,(m,a,c) in enumerate(g):
                    if m[5:] in SLOT and m.startswith('scan:'): k,i=SLOT[m[5:]]; w=np.unique(z['I'][a:a+c]); uv[w]=uv[w]*.5+[i%2*.5,.5-(i//2)*.5]; g[j][0]='scan:'+k
                h=[]   # 同じ材になった隣どうしの区切りをまとめる
                for m,a,c in g:
                    if h and h[-1][0]==m: h[-1][2]+=c
                    else: h.append([m,a,c])
                g=h
            if q in AUTO: K[n]['col']=autocol(P_,z['I'],AUTO[q],q.split('_')[0] in('cliff','face','coast'))
            b=P_.tobytes()+z['N'].tobytes()+(np.round(uv/8*65535).astype('<u2').tobytes() if uv is not None else b'')+z['I'].astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); f='kit/far.bin' if '@' in q else f'kit/{n}.bin' if len(b)>240000 else f'kit/{"props" if K[n].get("small") else (REG|REGX).get(n,"common" if K[n].get("rep") is None and not K[n]["desc"].startswith(N_) else "nature")}.bin'
            if len(b)<=240000:   # 1つのファイルは約0.9MBまで。続きは _2, _3 …
                k=1; f0=f
                while len(files.get(f,b''))+len(b)>900000: k+=1; f=f0[:-4]+f'_{k}.bin'
            B_=files.setdefault(f,bytearray()); e=dict(f=f,mat=g[0][0],v=len(P_),i=len(z['I']),o=len(B_),r=round(float(np.linalg.norm(P_,axis=1).max()),2)); B_+=b
            if uv is not None: e['uv']=1
            if len(g)>1: e['g']=g
            idx[q]=e; idx[q]['_b']=np.round(np.r_[P_.min(0),P_.max(0)],2).tolist()
    bb={k:e.pop('_b') for k,e in idx.items()}; D_=OUT+'/kit'; os.makedirs(D_,exist_ok=True)
    for f,b in files.items():
        p=f'{OUT}/{f}'
        if not(os.path.exists(p) and open(p,'rb').read()==b): open(p+'.tmp','wb').write(b); os.replace(p+'.tmp',p)
    for f in os.listdir(D_):
        if 'kit/'+f not in files: os.remove(f'{D_}/{f}')
    json.dump(idx,open(OUT+'/kit.json.tmp','w')); os.replace(OUT+'/kit.json.tmp',OUT+'/kit.json')
    if os.path.exists(OUT+'/kit.bin'): os.remove(OUT+'/kit.bin')
    write_meta(idx,bb); print('kit',len(files),'files',sum(map(len,files.values())),'bytes, far',len(files.get('kit/far.bin',b'')),'largest',sorted(((len(b),f) for f,b in files.items()),reverse=True)[:3],len(idx),'entries')
if __name__=='__main__':
    a=[x for x in sys.argv[1:] if not x.startswith('-')]; todo=a or [n for n in K if 'm_'+n in globals() and not os.path.exists(f'{CACHE}/{n}.npz')]
    if '--pack' not in sys.argv:
        for n in todo: print(safe(n),flush=True)
    if '--nopack' not in sys.argv: pack()
