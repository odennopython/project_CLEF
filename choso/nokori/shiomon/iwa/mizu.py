#!/usr/bin/env python3
"""満ち潮で溺れる敵を直す：引き潮の仕事の者は tide:'low'、橋や桟橋の上の者は床の高さ、岸の者は乾いた所へ。  mizu.py <regionsの道> <index.jsonの道>   二度回しても同じ"""
import json,sys,glob,os
R,I=sys.argv[1:3]
# 場所, 種, 役, 書き換え, 今の x, 今の z
N=[["shikake_ashi_mo", "spear", "台の下の番。水の上だけを見ている", {"tide": "low"}, 4.96, -5.49],
 ["ashi_b_usu", "axe", "粉の袋を運ぶ", {"tide": "low"}, 25, -14],
 ["ashi_saotobi", "stilt", "竿の踊り手", {"tide": "low"}, -4, 1.6],
 ["ashi_kamo", "giant", "猪の穴を塞いで座る 石負い", {"tide": "low"}, 29, 0],
 ["shio_viaduct", "archer", "落ちた所の向こうから撃つ", {"y": 8.54}, 22, 0],
 ["shio_viaduct", "axe", "射手の守り", {"y": 8.11}, 30, 0.6],
 ["shio_hulks", "archer", "桟橋の輪の射手", {"x": -20.0, "z": -21.5, "y": 4.28}, -20, -22],
 ["shio_hulks", "elite", "桟橋の輪を守る水夫長", {"y": 3.5}, 25, -20],
 ["shikake_shio_fune", "resident", "舳先の鐘の番。鳴らしてはいけない訳を、忘れている", {"tide": "low"}, -5.89, 6.91],
 ["ashi_yana", "axe", "簗に掛かった品を取りに来る 簗守のタテ", {"tide": "low"}, 1.29, 7.29],
 ["ashi_nuke_kara", "spear", "殻の上を巡る", {"tide": "low"}, -7, -7],
 ["shikake_ashi_fune", "resident", "舟の持ち主。舟が沈んだ事を、水のせいにしている", {"tide": "low"}, -14.59, -4.73],
 ["ashi_ishi_no_haka", "reedknight", "跡をたどる", {"tide": "low"}, -9, 3],
 ["ashi_kamo", "archer", "舟から撃つ", {"tide": "low"}, 17.17, 4.03],
 ["ashi_minawa", "axe", "桟橋の釘を打ち直す", {"tide": "low"}, 4, -3],
 ["shikake_shio_michi", "spear", "道の向こうの番。潮の高い間は眠っている", {"x": 7.64, "z": -14.09}, 8.68, -10.23],
 ["shikake_ashi_sagi", "resident", "囮を彫る者。鷺に背を向け、首の数だけ数えている", {"tide": "low"}, -6.88, 8.06],
 ["shikake_shio_oka", "resident", "丘が動いた跡を、熊手で消している", {"tide": "low"}, -6.13, 8.39],
 ["shikake_shio_tsuri", "spear", "塩の目方を、綱の軋みで量る", {"tide": "low"}, -1.54, -0.43],
 ["shikake_ashi_kaeru", "resident", "鐘の番。蛙が鳴く間は、安心して眠る", {"tide": "low"}, 7.78, 5.95],
 ["ashi_iso_no_kamado", "axe", "竈に手をかざす", {"tide": "low"}, -5, 0],
 ["ashi_une", "spear", "白い畝を避けて見張る", {"tide": "low"}, 4, -10],
 ["shikake_shio_taru", "resident", "蓋を塗り直す者。中から聞こえる音を、塩の鳴る音だと言い張る", {"tide": "low"}, -1.05, -5.3],
 ["shikake_shio_tsuri", "resident", "火に塩をくべている", {"tide": "low"}, 0.78, -1.17],
 ["ume_shio_r346", "resident", "水の中から来る者", {"tide": "low"}, -6.69, 2.07],
 ["ume_shio_320", "elite", "桟橋の先で潮を見張る船頭", {"tide": "low"}, -0.99, -0.12],
 ["shikake_shio_kuruma", "axe", "坂の下の関。塩を担いで来る者から、担ぎ賃と同じだけ取る", {"tide": "low"}, -26.23, -0.4],
 ["shikake_shio_tsuri", "axe", "吊った塩の真下で暖を取る。落ちた事は、まだ一度も無い", {"tide": "low"}, 0.52, 1.41],
 ["ashi_minawa", "hound", "筌の番犬", {"tide": "low"}, -20.5, 10],
 ["ume_sake_r166", "resident", "水の中から来る者", {"tide": "low"}, 0, 5],
 ["ume_shio_65", "axe", "拾った荷を数える", {"tide": "low"}, -5.99, -3.52],
 ["ume_shio_r382", "resident", "この土地の者", {"tide": "low"}, 4.27, 2.73],
 ["ume_oto_r326", "elite", "水の中から来る者", {"tide": "low"}, 2.07, 6.69],
 ["shikake_shio_kuruma", "spear", "関の列の二番目。坂の上の車を、もう誰も見ていない", {"tide": "low"}, -24.11, -1.73],
 ["ume_shio_246", "resident", "鍋を見て座る", {"tide": "low"}, -0.89, -3.16],
 ["ume_shio_224", "spear", "鍋を見て座る", {"tide": "low"}, -2.04, 2.57],
 ["ume_shio_86", "axe", "火の番で座る", {"tide": "low"}, -4.22, -0.52],
 ["ashi_minawa", "axe", "鳴子の縄を直す", {"tide": "low"}, -12.5, 37],
 ["kuro_yaki", "spear", "孔の番", {"x": 8.0, "z": -7.0}, 8, -8],
 ["ume_shio_315", "netter", "桟橋の先で潮を見張る船頭", {"tide": "low"}, 0.77, 0.63],
 ["ashi_kaisou_hosu", "axe", "幕の間を行き来する", {"tide": "low"}, 3, -0.8],
 ["ume_shio_134", "axe", "椅子の前に座る主。五歩まで寄ると立つ", {"tide": "low"}, 1.22, -0.45],
 ["ume_shio_165", "axe", "火の前で座る", {"tide": "low"}, -1.6, -0.23],
 ["ume_shio_319", "spear", "列の一人。背を向けると、割れる音がする", {"tide": "low"}, 0.18, 2.99],
 ["ume_shio_18", "axe", "燻し小屋の火に当たって座る", {"tide": "low"}, 11.06, 16.17],
 ["shio_lighthouse", "hound", "塩田の外を回る", {"tide": "low"}, -118, 30],
 ["ume_shio_k6", "axe", "店番。売り物を並べる", {"tide": "low"}, 0.25, -1.23],
 ["ume_shio_101", "elite", "椅子の前に座る主。五歩まで寄ると立つ", {"tide": "low"}, 0.76, 1.05],
 ["ume_oto_r364", "resident", "この土地の者", {"tide": "low"}, -0.53, 4.58],
 ["shikake_ashi_kaeru", "spear", "葦の中を、灯を持たずに歩く番。蛙だけが、居る所を知っている", {"tide": "low"}, -4.86, 6.35],
 ["ume_shio_312", "axe", "像の指を割る石拾い", {"tide": "low"}, 8.77, -9.65]]
def kakikae(d,ran):
    n=[]
    for s in d.get('sites',[]):
        for i,(sid,k,r,c,x,z) in enumerate(N):
            if s['id']!=sid: continue
            for f in s.get('foes',[]):
                if f['k']==k and f.get('role')==r and (abs(f['x']-x)+abs(f['z']-z)<.3 or abs(f['x']-c.get('x',x))+abs(f['z']-c.get('z',z))<.02): f.update(c); n.append(i)
    return n
def yomu(p):
    t=open(p,encoding='utf-8').read(); return t,json.loads(t)
def kata(t,d):          # 元の書き方のまま書き出した文字。元の書き方が分からなければ止まる
    for kw in (dict(separators=(',',':')),dict(indent=1),dict(indent=2),dict(),dict(indent=1,separators=(',',':'))):
        for asc in (False,True):
            for tail in ('','\n'):
                if json.dumps(json.loads(t),ensure_ascii=asc,**kw)+tail==t: return json.dumps(d,ensure_ascii=asc,**kw)+tail
    raise SystemExit('★書き方が読めない。何も書かずに止まった')
a=set();W=[]
for p in sorted(glob.glob(os.path.join(R,'*.json'))):
    t,d=yomu(p)
    if not isinstance(d,dict): continue
    n=kakikae(d,0)
    if n: W.append((p,kata(t,d)));a|=set(n);print(os.path.basename(p),len(n))
t,d=yomu(I);n=kakikae(d,0);W.append((I,kata(t,d)));miss=[N[i][0] for i in range(len(N)) if i not in a or i not in n]
if miss: raise SystemExit('★見つからない敵がある。何も書かずに止まった：'+' '.join(miss))
for p,s in W: open(p,'w',encoding='utf-8').write(s)
print('敵の置き場所を直した',len(n))
