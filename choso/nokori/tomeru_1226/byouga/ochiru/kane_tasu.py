# 奇物のそばに鐘を足す（世界の索引へ）。名は一つずつ手で付けた
import json,sys,os
D='/tmp/claude-0/s/678062605581/scratchpad/omoi/kib/'; p=sys.argv[1]+'/assets/world/index.json'; I=json.load(open(p,encoding='utf8')); N=json.load(open(D+'oku.json'))['nb']
NA='睨み柱 肋坂 蝸牛塔 欠け輪の磯 車捨て場 冠沈め 灰掴み 鎖上がり 輪くぐり沼 泥面 蛇腹谷 渦塔の浜 手招き坂 砂被り 肋浜 沼の手 煤の手 塩の手 落とし冠 剣ヶ峰 浮き岩の下 逆さ車 目無し浜 肋の藪 霧の渦塔 剣塚 車輪岬 見張り目 草車 潰れ輪 骨葦原 冠ヶ浦 苔面 千切れ腕 指折り谷 焼け面 塩冠 輪の峠 片頬の原 沈み冠 火の輪 霧の目 泥掴み 冠町 塩車 剣が原 雪面 轍終い 丘の一つ目 錆び剣の淵 面伏せ 輪ヶ辻 喉の車 灰の渦塔 伏せ目 折れ剣の雪 崖の手 蛇塚 立ち剣 灼け輪 北の渦塔 底冠 都の目 川の渦塔 蛇の背 船肋 煤面 骨の木立 軋み車 雫の輪 顎の下 髑髏坂 潮輪 堤の車 肋小路 烏塔 鏡の冠 滝面 根無し島 されこうべ沼 剣の坪 笑い骨 窟の渦塔 傾ぎ面 患いの冠 剣溜まり 針の目 獣肋 鳴かず蛇 頭塚 波の輪 池端の肋 曲馬の輪 水車殺し 骨面 塩の渦塔 二の灯台 戸外れ 門外の車'.split()
assert len(NA)==len(N)==len(set(NA)),(len(NA),len(N),len(set(NA)))
old={b['name'] for b in I['bells']}; assert not old&set(NA), old&set(NA)
RN={r['id']:r['name'] for r in I['regions']}; RN['shima']='弔鐘の島'
import shutil
q=sys.argv[1]+'/assets/chizu'; shutil.rmtree(q,ignore_errors=True); shutil.copytree(D+'../chizu/out',q)
if any(b['id'].startswith('kane_') for b in I['bells']): sys.exit()
for i,(b,n) in enumerate(zip(N,NA)):
    k=f'kane_{i}'; I['bells'].append(dict(id=k,x=b['x'],y=b['y'],z=b['z'],a=b['a'],name=n,region=RN[b['r']],site=k)); I['sites'].append(dict(id=k,kind='bell',x=b['x'],z=b['z'],r=13,level=1,foes=[],items=[],mech=[],region=b['r'],y=b['y']))
# 段は、いちばん近い元の拠点に合わせる
S=[s for s in I['sites'] if not s['id'].startswith('kane_') and s.get('level')]
for s in I['sites']:
    if s['id'].startswith('kane_'): s['level']=min(S,key=lambda q:(q['x']-s['x'])**2+(q['z']-s['z'])**2)['level']
os.remove(p); json.dump(I,open(p,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print('鐘',len(I['bells']))
import shutil
for f in ('kib.bin','kib.json'):
    q=f'{sys.argv[1]}/assets/{f}'; os.path.exists(q) and os.remove(q); shutil.copy(D+'out/'+f,q)
