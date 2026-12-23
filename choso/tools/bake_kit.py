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
 'masonry':dict(tex='masonry',scale=.34,bump=1.15),'rock':dict(tex='rock',scale=.26,bump=1.2,tint=[.92,.9,.86]),'wood':dict(tex='wood',scale=.55,bump=.9,grain='z',note='今の world.js の wood と同じ。上面の目は x、側面(±x)の目は z：床板・船体'),'plank':dict(tex='wood',scale=.55,bump=.9,note='目が縦：扉・箱・樽・柱（grain なし）'),'bark':dict(tex='bark',scale=.8,bump=1.2),
 'iron':dict(tex='iron',scale=1.1,metal=.75,bump=.5),'cobble':dict(tex='cobble',scale=.4,bump=1.1),
 'stone':dict(tex='stone',scale=.45,bump=1.,note='目地の無い切石：窓枠・蛇腹・柱・笠石'),'blackstone':dict(tex='masonry',scale=.34,bump=1.15,tint=[.40,.38,.39],note='黒砂の炉浜の石積み（煤けた玄武岩）'),'blackcut':dict(tex='stone',scale=.45,bump=1.,tint=[.40,.38,.39],note='その切石'),'slate':dict(tex='slate',scale=.2,bump=1.2,note='屋根の石板'),'basalt':dict(tex='basalt',scale=.3,bump=1.1,note='玄武岩・鉱滓。黒い岩場にも'),'ice':dict(tex='ice',scale=.22,bump=.8,tint=[.92,.98,1.14],note='青い氷'),
 'snow':dict(tex='snow',scale=.3,bump=.7,note='地面用'),'salt':dict(tex='salt',scale=.35,bump=1.,note='塩の皮。白塩の原の地面にも'),'bone':dict(tex='bone',scale=.5,bump=.9,note='骨・珊瑚'),
 'blacksand':dict(tex='blacksand',scale=.3,bump=1.,note='地面用'),'peat':dict(tex='peat',scale=.35,bump=1.,note='落ち葉と泥炭。地面用'),'thatch':dict(tex='thatch',scale=.5,bump=1.1,note='葦葺き・縄・網'),'cloth':dict(tex='cloth',scale=.8,bump=.7,tint=[.33,.285,.22],note='帆布・旗')}
# 実物スキャンの質感（docs/13「部品の材質」2 の形）。detail は近くで重ねてほしい継ぎ目の無い質感。小物は4つで1枚を分け合う
SCANMAT={'rock':'boulder_a boulder_b boulder_c boulder_d boulder_e slab_a mossrock greyrock cliff_a cliff_b face_a face_b coast_a coast_b shorerock_a','bark':'trunk_a trunk_b stump_a stump_b roots_a tree_a tree_b tree_c','stone':'queen','wood':'doorleaf props1','rock ':'props2'}
ATLAS={'props1':('barrel','crate_a','crate_b','bucket'),'props2':('lambis','firepit','drybranch')}
SLOT={n:(k,i) for k,v in ATLAS.items() for i,n in enumerate(v)}
for t,v in SCANMAT.items():
    for k in v.split(): MATS['scan:'+k]=dict(uvtex='scan_'+k,bump=1.,detail=t.strip(),detailScale=round(MATS[t.strip()]['scale']*2.6,2))
MATS['_stone']=dict(uvtex='stone',note='triMat が stone の層を見つけるための登録。engine.js の LAYERS に stone が入れば消す')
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
D('crates',(2.7,2,2.1),'plank','木箱と樽の山',col=[B(-.62,-.15,.64,.46,1.9),B(.45,-.42,.52,.4,.65),C(.98,.45,.37,.95),C(.02,.78,.46,.75)],tris=850)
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
    m={}
    for n,e in K.items():
        q=dict(size=e['size'],origin=e['origin'],material=e['mat'],tris=e['tris'],far=e['far'],desc=e['desc'],col=e['col'],plat=e['plat'])
        if 'light' in e: q['light']=e['light']
        if e.get('rep'): q['replaces']=e['rep']
        if real and n in real:
            r=real[n]; q['tris']=r['i']//3; q['built']=True; q['file']=r['f']
            if e['desc'].startswith(N_): b=bb[n]; q['size']=[round(b[3]-b[0],1),round(b[4],1),round(b[5]-b[2],1)]
            if 'g' in r: q['materials']=[g[0] for g in r['g']]
            q['bbox']=[round(b[3]-b[0],1),round(b[4],1),round(b[5]-b[2],1)] if (b:=bb[n]) else None
            if n+'@far' in real: q['farTris']=real[n+'@far']['i']//3
        q['ready']=e.get('ready',False)   # 審査役が関門(docs/17)を通すまで false
        m[n]=q
    head=dict(note=['寸法 m。size=[幅x,高さy,奥行z]。+z が正面、y=0 が基準面（origin を参照）。col・plat は局所座標で、World.put と同じ回し方','col: 円柱 {x,z,r,h,b} か箱 {x,z,w,l,h,b}（w,l は半分の幅）。h は上端、b は下端。人は足が h より上か、頭が b より下なら通れる','plat: 歩ける面 {x,z,a,w,l,y0,y1}。w,l は半分の幅。局所の z が -l で y0、+l で y1。a は部品の中での回転','far: true の部品は「名前@far」の粗い形が kit.bin にある。約150mより遠くで使う','light: 灯や火を置く位置','size は約束の寸法（柱・壁の芯）。bbox は控え壁や張り出し、枝先まで含む実際の大きさ','配信：assets/kit.json の f が部品の入ったファイル（assets/ からの相対）。o はそのファイルの中の位置。重い部品は単独、軽い部品は地方ごと（kit/shio.bin など）、粗い形は全部 kit/far.bin。uv:1 と uvtex の約束は docs/13 のとおり。r は原点からの半径','材 wood は grain:"z" が要る（板の目の向き）。plank は同じ画像で grain なし','replaces: 旧い部品（env）の代わり。同じ形が視界に並ばないよう、同じ replaces の部品を混ぜて使う','ready は審査役が docs/17 の関門を通した時だけ true。built は形があること','s で拡大すると col・plat も同じ倍率。階段と橋は s=1 のまま使うこと'],materials=MATS)
    s=json.dumps(head,ensure_ascii=False,indent=1)[:-2]+',\n "modules":{\n'+',\n'.join(f'  {json.dumps(n)}:{json.dumps(q,ensure_ascii=False,separators=(",",":"))}' for n,q in m.items())+'\n }\n}\n'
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
    def __init__(s,mat): s.X=[]; s.V=[];s.F=[];s.I=[];s.n=0;s.S=[np.eye(4)];s.mat=mat;s.mats=[mat]
    def push(s,*t):
        q=s.S[-1]
        for u in t: q=q@u
        s.S.append(q); return s
    def __enter__(s): return s
    def __exit__(s,*a): s.S.pop()
    def add(s,v,f,mat=None):
        mat=mat or s.mat; v=np.asarray(v,float); f=np.asarray(f,int).reshape(-1,3)
        if mat not in s.mats: s.mats.append(mat)
        t=s.S[-1]; v=v@t[:3,:3].T+t[:3,3]
        if np.linalg.det(t[:3,:3])<0: f=f[:,::-1]
        s.V.append(v); s.F.append(f+s.n); s.I.append(np.full(len(f),s.mats.index(mat))); s.n+=len(v)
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
        r=np.random.default_rng(seed+int(abs(c[0]*7+c[1]*131+c[2]*17)*10)%99991); h=A(h,float); sg=A([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float); J=r.uniform(-j,j,(8,3)) if j else np.zeros((8,3))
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
        u=A(up,float) if up is not None else A([0,0,1.]) if abs(T[0][2])<.8 else A([1.,0,0]); v=[]; r=np.random.default_rng(seed)
        for i in range(k):
            u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); w=np.cross(T[i],u); a=np.arange(n)/n*2*pi+twist*i; q=R[i]*(1+(r.uniform(-rough,rough,n) if rough else 0)); v.append(P_[i]+np.outer(np.cos(a)*q*flat,u)+np.outer(np.sin(a)*q,w))
        v=np.concatenate(v); f=[]
        for i in range(k if closed else k-1):
            for j in range(n): a,b=i*n+j,i*n+(j+1)%n; c,d=(a+n)%(k*n),(b+n)%(k*n); f+=[(a,b,d),(a,d,c)]
        if cap and not closed:
            for i,g in((0,1),(k-1,0)):
                if R[i]<.004: continue
                b=i*n; f+=[(b,b+j+1,b+j) if g else (b,b+j,b+j+1) for j in range(1,n-1)]
        s.add(v,f,mat)
    def lathe(s,prof,n,mat=None,a0=0,a1=2*pi,wob=0,seed=0,sq=None):
        """(半径,高さ) の輪郭を回す。下から上へ書くと外側が表"""
        prof=A(prof,float); k=len(prof); full=abs(a1-a0-2*pi)<1e-6; n=max(5,n//2) if LO else n+(FINE*2 if n>8 or n in(5,7) else 0); m=n if full else n+1; a=a0+(a1-a0)*np.arange(m)/n; r=np.random.default_rng(seed).uniform(1-wob,1+wob,(k,m)) if wob else np.ones((k,m)); v=np.stack([np.sin(a)[None]*prof[:,:1]*r,np.repeat(prof[:,1:],m,1),np.cos(a)[None]*prof[:,:1]*r],-1).reshape(-1,3); f=[]
        for i in range(k-1):
            for j in range(n): p,q=i*m+j,i*m+(j+1)%m; f+=[(p,q,q+m),(p,q+m,p+m)]
        s.add(v,f,mat)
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
        g=np.random.default_rng(seed); nm=('greyrock','mossrock')[seed%2]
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
    V=np.concatenate(s.V); F=np.concatenate(s.F); I=np.concatenate(s.I); _,a,b=np.unique(np.round(V/2e-4).astype(np.int64),axis=0,return_index=True,return_inverse=True); V=V[a]; F=b.reshape(-1)[F]; k=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); F=F[k]; I=I[k]
    if tris and len(F)>tris: V,F,I=deci(V,F,I,tris)
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); ar=np.linalg.norm(n,axis=1); k=ar>1e-9; F,I,n,ar=F[k],I[k],n[k],ar[k]; u=n/ar[:,None]
    e=[V[F[:,(j+1)%3]]-V[F[:,j]] for j in range(3)]; e=[q/np.maximum(np.linalg.norm(q,axis=1),1e-9)[:,None] for q in e]; W=np.stack([np.arccos(np.clip(-(e[j]*e[j-1]).sum(1),-1,1)) for j in range(3)],1)*np.sqrt(ar)[:,None]
    inc=[[] for _ in V]; cs=math.cos(math.radians(ang)); CN=np.zeros((len(F),3,3))
    for i,t in enumerate(F):
        for j in range(3): inc[t[j]].append((i,j))
    for L_ in inc:
        if not L_: continue
        q=A(L_); un=u[q[:,0]]; m=(un@un.T>cs)*W[q[:,0],q[:,1]][None]; r=m@un; CN[q[:,0],q[:,1]]=r/np.maximum(np.linalg.norm(r,axis=1),1e-9)[:,None]
    order=np.argsort(I,kind='stable'); F=F[order]; I=I[order]; CN=CN[order]; key=np.c_[F.reshape(-1),np.round(CN.reshape(-1,3)*127).astype(int),np.repeat(I,3)]; uq,fi,iv=np.unique(key,axis=0,return_index=True,return_inverse=True); rank=np.argsort(np.argsort(fi)); iv=rank[iv.reshape(-1)]; uq=uq[np.argsort(fi)]; fi=np.sort(fi); P_=V[uq[:,0]]; N=CN.reshape(-1,3)[fi]; cen=V[F].mean(1)[fi//3]
    return P_,N,iv,I,F,V,cen
def finish(s,ang=38,aod=None,ground=0.,tris=None,rays=36):
    if s.V: P_,N,iv,I,F,V,cen=polys(s,ang,tris)
    else: P_=N=cen=np.zeros((0,3)); iv=np.zeros(0,int); I=np.zeros(0,int); F=np.zeros((0,3),int); V=np.zeros((0,3))
    names=list(s.mats); Uv=np.zeros((len(P_),2)); Tn=np.zeros((len(P_),4))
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
    ao=np.clip(.12+.98*ao,.16,1); cnt=[int((I==j).sum())*3 for j in range(len(names))]; gs=[];o=0
    for j,c in enumerate(cnt):
        if c: gs.append([names[j],o,c])
        o+=c
    return dict(P=P_.astype('<f4'),N=np.concatenate([np.round(N*127),np.round(ao[:,None]*127)],1).astype(np.int8),I=iv.astype('<u4'),g=json.dumps(gs),**(dict(U=np.round(Uv*65535).astype('<u2'),T=np.round(np.c_[Tn[:,:3],np.sign(Tn[:,3:])]*127).astype(np.int8)) if s.X else {}))
# ───────── 建築の語彙 ─────────
def lay(a,b,roll=0):
    """x方向に長い部品を a→b に渡す座標"""
    a=A(a,float); b=A(b,float); d=b-a; L_=np.linalg.norm(d); up=A([0,0,1.]) if abs(d[2]/L_)<.8 else A([0,1.,0]); f=frame((a+b)/2,d,np.cross(up,d)); return f@Rx(roll),L_
CUT={'masonry':'stone','blackstone':'blackcut'}
def cut_(m,mat): return mat or CUT.get(m.mat)   # 切石
def rng(s): return np.random.default_rng(s)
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
        a,b=v1*(k/nk)**.8,v1*((k+1)/nk)**.8
        for i in range(nu):
            if keep and not keep((us[i]+us[i+1])/2,(k+.5)/nk): continue
            o=len(V); p=[f(us[i+x],q,s,t) for x in(0,1) for q,t in((a,lap),(b,0),(a,lap-th),(b,-th))]; V+=p   # 0:下外 1:上外 2:下内 3:上内 / 4..7 は次の u
            q=[(0,4,5,1),(0,2,6,4)]+([(2,3,7,6)] if inner else [])
            if keep:   # 隣が抜けている縁だけ、板の小口を見せる
                K_=lambda i,k: 0<=i<nu and 0<=k<nk and keep((us[i]+us[i+1])/2,(k+.5)/nk)
                q+=([] if K_(i,k+1) else [(1,5,7,3)])+([] if K_(i-1,k) else [(0,1,3,2)])+([] if K_(i+1,k) else [(4,6,7,5)])
            for g in q: g=g if s>0 else g[::-1]; F+=[(o+g[0],o+g[2],o+g[1]),(o+g[0],o+g[3],o+g[2])]
    V=A(V); F=A(F); m.add(V,F,mat)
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
    q=rng(2)
    e1=A([(0,.1),(1.5,-.05),(4.2,.05),(8.1,0),(8.2,1.8),(7.6,2.6),(7.9,3.8),(6.9,4.6),(7.1,5.8),(5.9,6.6),(5.7,7.45),(0,7.5)])
    slates(m,(-4.75,-.2,-4.15),(0,0,1),(4.72,6.2,0),8.2,7.5,edge=e1,holes=[blob(3.1,4.1,.85,q),blob(5.3,2.0,.5,q)],grid=1.7,th=.12)
    e2=A([(.2,.6),(1.3,0),(3.0,.1),(3.4,1.1),(2.8,1.9),(3.5,2.9),(2.6,3.7),(2.9,4.6),(2.0,5.3),(2.1,6.4),(1.2,7.5),(0,7.5)][::1]); 
    with m.push(Sc(-1,1,1)): slates(m,(-4.75,-.2,-4.15),(0,0,1),(4.72,6.2,0),8.2,7.5,edge=e2,grid=1.7,th=.12)
    if not LO:
        for i in range(26): s=r.uniform(.15,.3); m.box((r.uniform(.6,4.6),.05+r.uniform(0,.06),r.uniform(-2,4.2)),(s,.02,s*.7),'slate',ry=r.uniform(0,3),rx=r.uniform(-.2,.2),rz=r.uniform(-.2,.2))
    if not LO:
        f=frame((-4.75,-.2,-4.15),(0,0,1),(4.72,6.2,0))
        for s,E_ in((1,e1),(-1,e2)):
            with m.push(Sc(s,1,1) if s<0 else np.eye(4),f):
                for a,b in zip(E_[:-1],E_[1:]):   # 折れ口と軒に沿って、ずれた瓦を重ねる
                    n=max(1,int(np.linalg.norm(b-a)/.26))
                    for k in range(n): q_=a+(b-a)*(k+.5)/n; m.box((q_[0]+r.uniform(-.08,.05),q_[1]+r.uniform(-.06,.1),.14+r.uniform(0,.03)),(.12*r.uniform(.8,1.1),.17*r.uniform(.8,1.15),.011),'slate',rz=r.uniform(-.3,.3),rx=r.uniform(-.05,.12),ry=r.uniform(-.08,.08))
                for y in np.arange(.35,7.3,.42): w_=np.interp(y,E_[-6:,1][np.argsort(E_[-6:,1])],E_[-6:,0][np.argsort(E_[-6:,1])]); [m.box((x,y,.135),(.125,.2,.010),'slate',rx=.035,rz=r.uniform(-.05,.05),j=.004) for x in np.arange(.2,max(.3,min(w_,E_[:,0].max())-.5),.62) if r.random()<.55]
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
def m_crates(m):
    for x,z,a,nm,s in((-.68,-.15,.12,'crate_b',(1.25,.80,.86)),(.45,-.42,-.2,'crate_a',(1.0,.62,.74))):
        with m.push(Tr(x,0,z),Ry(a)): m.scan(nm,s,near='m')
    with m.push(Tr(-.62,.80,-.18),Ry(-.35)): m.scan('crate_a',(.98,.6,.72),near='m')
    with m.push(Tr(-.55,1.40,-.15),Ry(.5)): m.scan('crate_b',(.92,.5,.6),near='m')
    with m.push(Tr(.98,0,.45),Ry(1.)): m.scan('barrel',(.72,.96,.72))
    with m.push(Tr(.02,.36,.78),Ry(1.2),Rx(pi/2),Tr(0,-.45,0)): m.scan('barrel',(.70,.92,.70),near='m')
    with m.push(Tr(-1.05,0,.68),Ry(.4)): m.scan('bucket',.36,near='m')
    return m,dict(aod=.7)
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
# ───────── 焼く・まとめる ─────────
def bake(n):
    global LO,ARC,FINE; ARC=9; bpy.ops.wm.read_factory_settings(use_empty=True); t=time.time(); r=''
    for far in((True,) if '--far' in sys.argv else (False,True)) if K[n]['far'] else ((False,) if '--far' not in sys.argv else ()):
        LO=far; ARC=9; FINE=0 if far else FINES.get(n,0); e=globals()['m_'+n](Mesh(K[n]['mat'])); m,o=e if isinstance(e,tuple) else (e,{}); o=dict(o); o['tris']=o.pop('far',420) if far else o.pop('max',None); o.pop('far',None); o.pop('max',None)
        if far: o['rays']=20
        d=finish(m,**o); np.savez(f"{CACHE}/{n}{'@far' if far else ''}.npz",**d); lo,hi=d['P'].min(0),d['P'].max(0); r+=f"{n}{'@far' if far else ''}: {len(d['I'])//3} tris {len(d['P'])} v  size {np.round(hi-lo,1)} lo {np.round(lo,1)}  {json.loads(d['g'])}\n"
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
        for q in(n,n+'@far'):
            p=f'{CACHE}/{q}.npz'
            if not os.path.exists(p): continue
            z=np.load(p); g=json.loads(str(z['g'])); P_=z['P']; uv=None
            if len(P_)>65535: print('失敗：頂点が多すぎて入れられない',q,len(P_)); continue
            if 'U' in z:
                uv=z['U'].astype(np.float64)/65535; vm=np.zeros(len(P_),int)
                for j,(m,a,c) in enumerate(g):
                    if m[5:] in SLOT and m.startswith('scan:'): k,i=SLOT[m[5:]]; w=np.unique(z['I'][a:a+c]); uv[w]=uv[w]*.5+[i%2*.5,.5-(i//2)*.5]; g[j][0]='scan:'+k
                h=[]   # 同じ材になった隣どうしの区切りをまとめる
                for m,a,c in g:
                    if h and h[-1][0]==m: h[-1][2]+=c
                    else: h.append([m,a,c])
                g=h
            if q in AUTO: K[n]['col']=autocol(P_,z['I'],AUTO[q],q.split('_')[0] in('cliff','face','coast'))
            b=P_.tobytes()+z['N'].tobytes()+(np.round(uv/8*65535).astype('<u2').tobytes() if uv is not None else b'')+z['I'].astype('<u2').tobytes(); b+=b'\0'*(-len(b)%4); f='kit/far.bin' if '@' in q else f'kit/{n}.bin' if len(b)>240000 else f'kit/{REG.get(n,"common" if K[n].get("rep") is None and not K[n]["desc"].startswith(N_) else "nature")}.bin'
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
    a=[x for x in sys.argv[1:] if not x.startswith('-')]; todo=a or [n for n in K if K[n]['far'] and 'm_'+n in globals()] if '--far' in sys.argv else a or [n for n in K if 'm_'+n in globals() and not os.path.exists(f'{CACHE}/{n}.npz')]
    if '--pack' not in sys.argv:
        for n in todo: print(safe(n),flush=True)
    pack()
