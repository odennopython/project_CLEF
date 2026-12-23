"""want.json と kit_table.txt から design/kit_requests/kuro.json を書く。使う場面の数が多い順＝作る順。"""
import json,os,collections
H=os.path.dirname(os.path.abspath(__file__)); C=os.path.abspath(H+'/../../../..'); W=json.load(open(H+'/want.json')); T={}
for l in open(H+'/kit_table.txt'):
    a,s,d,m=l.rstrip('\n').split('|'); T[a]=dict(size=[float(v) for v in s.split(',')],desc=d,material=m)
miss=sorted(set(W)-set(T)); assert not miss,miss
sh=set(json.load(open(C+'/design/regions/shima_src/want.json'))) if os.path.exists(C+'/design/regions/shima_src/want.json') else set(); K=json.load(open(C+'/design/kit.json'))['modules']
o={}
for n in sorted(W,key=lambda n:-len(W[n])): o[n]=dict(T[n],count=len(W[n]),scenes=sorted({q[0] for q in W[n]}),**({'shared':'島の班も同じ名で頼んでいる'} if n in sh else {}),**({'done':True} if n in K else {}))
BIG={'vent':([1.6,.5,1.6],'噴気孔。三つ鳴る口、焼け跡の輪。鳴る前の口の開きが形で読める','全域の仕掛け30か所'),'bell_large':([4,5,4],'人が入れる大きな鐘。伏せ・横倒し・割れの三態','鐘墓、鐘流しの船台、土手の砲。今は坩堝を傾けた代用で、鐘に見えない'),'dune_crest':([30,5,12],'歩く砂丘の峰','砂に呑まれた宿、二重の砂丘'),'melt_channel':([2,.6,8],'湯の溝。流れる・固まるの二態、継ぎ足し可','大鋳所、鉱滓車の坂、火の潮だまり'),'glass_wall':([4,4,.4],'硝子の壁。柔らかい・固いの二態','硝子窯。今は塩の柱の代用で、塩に見える'),'glass_stalk':([1.2,1.8,1.2],'硝子の穂と枝の株','硝子の麦畑、雷の花畑、針の山'),'bellows_wing':([8,6,3],'谷に張った鞴の羽根。畳む・開くの二態','鞴の谷'),'scale_floor':([15,.6,15],'傾く床','秤の庭'),'oven_great':([9,6,9],'村じゅうの飯を炊く大竈。口が七つ','大竈の里'),'kite_large':([6,3,8],'人が掴まれる大凧','風の原')}
json.dump(dict(region='kuro',large={k:dict(size=a,desc=b,use=c) for k,(a,b,c) in BIG.items()},note='size は幅・高さ・奥行き（m）。原点は底面の中心、正面は +z。小物は 150〜600 三角、寄りで見られる物（鐘型・踏板・配膳台）は 2,500 まで。どれも使い込まれた跡（減り・欠け・煤）が形で出ること。当たりは高さ .5m 以上の物だけ。頼む順＝count の多い順',modules=o),open(C+'/design/kit_requests/kuro.json','w'),ensure_ascii=False,indent=1); print(len(o),'種',sum(v['count'] for v in o.values()),'個')
