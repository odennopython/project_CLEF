"""選んだ武具（2026-12-23 夜、武具の班）。基準：遠目の影で種が分かる／体の使い方が他と違う／当てた時に目に見える事が起きる。
落とした物：審19〜26 で壊れている物、鞭（細くて引いたカメラで見えない）、弩・杖・手鐘（術を出していないので役目が薄い）、数字だけの違い。
拳・爪・短刀・双短刀・双頭刃も落とした。剣と同じ全身の動き（動きの班の束）に乗せられず、振りが硬いまま残ったため。"""
# id: 上書き（trait, answers, text など）。x は威力の倍。look.mjs の dps（息を守って12秒）で、軽い刃が重い刃の六割を切らないように揃えた
def T(k,v,text): return {'trait':{'k':k,'v':v},'answers':[{'by':'癖','k':k,'text':text}]}
WEAPON={
 'hyouchaku':{**T('even',1,'癖が無い。どの間合いでも、同じように応える')},
 'ashibue':{'dmg':14},'odoriko':{'x':1.12},'ookai':{},'kujirabashira':{},'ookaji':{},'hansen':{},
 'hangetsuto':{},'haguruma':{},'togewani':{'x':1.2},'ikkaku':{},'kanetachi':{},
 'usurai':{},'midare':{},'kujiraono':{},'ohgane':{},
 'oborozuki':{'x':1.05},'mizuchi':{'x':1.25},'shiome':{'x':1.05},'kujika':{},'tsukiyumi':{'dmg':21},
 'shisaiikari':{},'hiiyumi':{'dmg':58},'tsukinoori':{},'daisoujou':{},'oukanoki':{},'umibotoke':{},'nagori':{'x':1.35}}
# 威力と、一番効く相手（game/js/kitae.js の ATE）。12秒打ち続けた時の傷を、段ごとに揃えた（docs/38 §3）
for _i,(_d,_k) in {"hyouchaku":[24.3,"hito"],"midare":[32.8,"hito"],"oborozuki":[38.7,"hito"],"nagori":[36.1,"hito"],"ashibue":[20,"kemono"],"odoriko":[28.1,"kemono"],"mizuchi":[32.7,"kemono"],"tsukiyumi":[21,"kemono"],"kujirabashira":[27.7,"kyo"],"ikkaku":[47.0,"kyo"],"hiiyumi":[58,"kyo"],"daisoujou":[50.3,"kyo"],"ookaji":[47.8,"tetsu"],"togewani":[27.5,"tetsu"],"oukanoki":[51.3,"tetsu"],"haguruma":[32.9,"shio"],"ohgane":[53.5,"shio"],"kanetachi":[42.4,"shio"],"kujiraono":[40.1,"kara"],"kujika":[38.4,"kara"],"shisaiikari":[57.8,"kara"],"hangetsuto":[33.6,"ki"],"tsukinoori":[42.0,"ki"],"shiome":[44.8,"ki"],"ookai":[27.4,"hai"],"umibotoke":[63.9,"hai"],"hansen":[31.4,"doro"],"usurai":[31.3,"doro"]}.items(): WEAPON[_i]={**{k:v for k,v in WEAPON.get(_i,{}).items() if k!='x'},'dmg':_d,'kiku':_k}
NPC=['hokiori','shiozao','fujitsubo','shisaiikari','hyouchaku']   # 敵が手に持つ形（game.js の GEAR）
SKILL={}
# 六つの地の大きな主と、大聖堂の司教が持つ武器。ほかでは手に入らない
GOALDROP={'shio':'hiiyumi','ashi':'tsukinoori','oto':'daisoujou','kuro':'oukanoki','sake':'umibotoke','shimo':'nagori','shima':'shisaiikari'}
# 護符：id → 絵。効きが体で分かる物だけ（数字が少し増えるだけの物と、術・霊の物は外した）
CHARM={'sakanabone':('bone',[{'on':'roll','ops':[{'o':'wave','w':2.2,'v':8,'l':5,'d':.7}]}]),'kaigara_fue':'shell','kagami_no_kakera':('eye',[{'on':'dodge','cd':3,'ops':[{'o':'buff','k':'next','v':1.0,'dur':3}]}]),'shinu_mae':'cup','hi_no_shita':'fire','sangokuchi':'claw','kumo_ito':'knot','kie_ashi':'cloth','omoide':'nail','osore':'stone','yaki_in':'fire','kooritsuita_namida':('ice',[{'k':'frost','v':15},{'k':'stamregen','v':-.08}]),'chi_no_kane':('bell',[{'k':'leech','v':.05},{'k':'hp','v':-.1}]),'hashigo':('knot',[{'k':'reach','v':.22},{'k':'atk','v':-.05}]),'kake_goe':'bell','ondori':'feather','hanabira':'shell','sokonashi':'cup','nokorika':'cup','nagai_mayu':'eye','omori':'stone','utsusemi':'doll','hibi_no_kutsu':'stone','oikaze':('cloth',[{'k':'run','v':.18},{'k':'stamregen','v':-.12}]),'kabuto_no_o':'knot','hane_kazari':'feather','suisou':'nail'}
def N(id,name,ic,region,text,**fx): return {'id':id,'name':name,'fx':[{'k':k,'v':v} for k,v in fx.items()],'region':region,'text':text,'ic':ic}
# 世界の行ける所を広げる護符（この班が足した）
NEWCHARM=[
 N('iwatsubame','岩燕の爪','claw','shima','壁を登る息が、四割減る。巣は毎年、前の年より一つ高い所に掛かる。',climb=-.4),
 N('kujirasuji','鯨の腱','knot','sake','壁での跳び上がりが、高く、軽くなる。弓の弦にも使ったが、弓の方が先に折れた。',leap=.45,leapcost=-.5),
 N('yamori','守宮の指','claw','ashi','壁を登るのが、速くなる。切れた指だけが、朝まで壁に残っていた。',climbspd=.45),
 N('hobari','帆縫いの針','nail','shima','空を飛ぶ息が、四割減る。縫い目は、縫った者の息の長さと同じだけ続く。',glide=-.4),
 N('kazakiri','鴎の風切り','feather','shio','帆が速く、遠くへ滑る。羽を抜いた子は、その日から夢で落ちなくなった。',wind=.25,sink=-.22),
 N('watage','綿毛の袋','cloth','oto','どれほど高い所から落ちても、死なない。塔から撒いた綿毛は、一つも割れずに降りた。',soft=1),
 N('kawauso_kawa','獺の皮','cloth','ashi','泳ぎが速く、息が続く。皮は濡れるほど軽くなる、と渡し守は言った。',swim=-.6,swimspd=.6),
 N('habaki','飛脚の脛巾','cloth','kuro','走る息が、六割減る。結び目は、届けた先の数だけ増えている。',runcost=-.6),
 N('nagaiki','長息の珠','stone','shimo','息の戻りが、五割速くなる。海女の家では、泣く子に握らせて寝かせた。',stamregen=.5)]
WIDE=['iwatsubame','hobari','kujirasuji','yamori','kazakiri','watage','habaki','nagaiki','kawauso_kawa']
# 始めの島：最初の30分で出会う武器は三つ、護符は二つまで（一度に全部は渡さない）
#  一つ目は大舵。剣と全く違う手応え（遅く、重く、一撃で崩す）で、忘れ村の屋根の上に見えている。二つ目は櫓の弓（射手の野営）、三つ目は沖の荷の銛（潮が引いた時に歩いて行ける）
START={'shima_yagura_yumi':['w','ashibue'],'shima_oki_5':['w','kujirabashira'],'shima_okimi_nomi':['stone',3],
 'shima_hitsu_shio':['st',1],'shima_mika_kago':['c','iwatsubame'],'shima_kujira_kizu':['hp',1],'shima_hondo_hoshi':['stone',2],'shima_okuriba_kugi':['st',1],'shima_cathedral_kutsu':['c','kujirasuji'],'shima_watari_ne':['stone',2],'shima_shiomachi_isha':['hp',1]}
# 始めの島の高い所に足す品。peak：中心から半径 r の中で一番高い、立てる所。at：世界の x,z と高さ y（gear.js が読む）
ADD=[
 {'site':'shima_west','id':'buki_iwa','kind':'weapon','gear':['w','ookaji'],'name':'大舵','at':[-1157.5,1975.9,26.0],'a':.15,'k':1.9},
 # 櫓の丘の頂（約20m）。ここから飛ぶと、ちょうど沖の荷の銛（約88m先）に届く
 {'site':'shima_yagura','id':'buki_oka','kind':'charm','gear':['c','hobari'],'name':'帆縫いの針','peak':[-1092,2078,38]},
 # 沖見の岩の天辺（約68m）。息を伸ばすか、棚で休みながらでないと届かない。綿毛の袋を取れば、そのまま飛び降りられる
 {'site':'shima_okimi','id':'buki_oki','kind':'charm','gear':['c','watage'],'name':'綿毛の袋','peak':[-1262,1996,42]}]
