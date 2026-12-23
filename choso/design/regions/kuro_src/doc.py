import json,collections
C='/home/user/project_CLEF/choso'; R=json.load(open(C+'/design/regions/kuro.json')); S=R['sites']; T={s['id']:s for s in S}; B=json.load(open(C+'/design/bosses/kuro.json')); BE={f['id']:f for f in json.load(open(C+'/design/bestiary.json'))['foes']}; BE.update({f['id']:f for f in B['foes']})
M=json.load(open('metrics.json'))
JP=dict(legacy='大迷宮',dungeon='迷宮',field='見どころ',camp='野営',bell='鐘',boss='主の場',vista='眺め',npc='人',secret='小さな発見')
def area(s):
    x,z=s['x'],s['z']
    if (x-1960)**2+(z+300)**2<330**2 and z>-660: return '四 火の山（腹と縁と釜）'
    if x>2230 and z<200: return '四 火の山（腹と縁と釜）'
    if z<-590 or (z<-440 and x<1300): return '六 北の裾と境'
    if x<1430 and z<250: return '五 西の灰の平ら'
    if z<250: return '三 鋳所の山裾'
    if x<1640 and z<900: return '二 西の砂畝と鐘墓'
    if z>=890: return '一 風の斜面と南の浜'
    return '七 砂丘と硝子の浜'
G=collections.defaultdict(list); [G[area(s)].append(s) for s in S]
F=collections.Counter(f['k'] for s in S for f in s['foes'] if not f['k'].startswith('boss')); named=[(f['named'],BE[f['k']]['name'],s['name'],f['role']) for s in S for f in s['foes'] if f.get('named')]
o=[]; w=o.append
w('''# 黒砂の炉浜（kuro）

生成物：`design/regions/kuro.json`・`design/bosses/kuro.json`。文と配置の元は `design/regions/kuro_src/`（一つずつ手で書いた文と座標。道具がするのは、座標の検査と書き出しだけ）。
この文書の表は `design/regions/kuro_src/doc.py` が上の二つから書き出す。

## この土地だけの遊び
**熱と風を、よける物から使う物へ変える。** 引けば地が焼け、満ちれば湯気と風が立つ。噴き出す孔と注ぎ口と坂を、敵の背中に合わせる。

| ここだけの規則 | 遊び手がすること | 最初に教える所 |
|---|---|---|
| 引けば火、満ちれば湯気。潮が土地の息を入れ替える | 海から遠い所でも、鐘を打つと孔・溝・竈の中身が替わる | 三つ辻の風見鐘（三方の溝が一度に色を変える） |
| 噴気は三つ鳴ってから吹き、敵も自分も物も同じだけ運ぶ | 敵の後ろの孔が鳴ったら押し込む。自分の下の孔なら乗る | 風よけの列石（横風）→ 息継ぎの尾根（横の孔）→ 縁の外の細道（上へ） |
| 鐘を打つたびに砂丘が一歩あるく | 埋まる側と出る側を選んでから打つ | 砂に傾く鐘 → 二重の砂丘 → 砂に呑まれた宿 |
| この土地の者は声を鐘に入れた。金物の鳴り方で次の手を知る | 敵は叫ばない。鋲・蝶番・分銅・鎖の音が合図 | 木偶の稽古場（鋲の音で三拍目が来る） |

## 置いた物だけで分かる話
海じゅうに届く鐘を一つ鋳るための土地。何度鋳ても割れ、足りない物を足していった。銅、金、髪、声。最後に鋳師のカグラが自分を足した。
声を渡した人々は今も働いている。湯を運び、灰を捨て、糸を張り、膝に鎖を抱いて磨く。誰も話さず、金物の音で用を足す。
子どもに関わる物（低い火ばさみ、小さい鎧、片方の靴、口をかたどった粘土）が、働く場所の横に必ず一つある。答えは大鋳所の坑の底にある。

## 潮で何が変わるか
地面が潮に浸かるのは、歩ける面積の約12%（−1.85〜2.4m）しか無い。だから海辺は水位で、内陸は**地下の息**で変える。''')
w(f"全{len(S)}か所のうち {sum(1 for s in S if s['tide'])} か所に、引きと満ちの別の役目を書いた。敵{M['foes']}体のうち、引きだけ {M['low']}体・満ちだけ {M['high']}体・両方 {M['foes']-M['low']-M['high']}体。")
w('''
## 主な道
- 本筋：南の街道 r2 → 風よけの列石 → 煤の鐘 → 三つ辻 → 積み荷の壁 → 大鋳所。`r5` で王都へ、`r7` で裂け目と嶺へ。
- **火口の縁の道**（`kuro_p_wa`、一周約1.2km、幅3m）：釜の底を一周ずつ違う角度から見下ろす。縁割りの広場、三度目の切り欠き、釣り人、風の卵、ミカエリが並ぶ。
- 山の腹の道（`tengan`）、東の崖下の道（`gakeshita`）、浜の輪（`higashi`→`nagisa`→`minami`）で、どこからも二方向へ抜けられる。

## 大迷宮：大鋳所 オオタタラ
「鋳る順に登り、流れる順に降りる」。二十の間。引き潮は湯が道を断ち、槽と排水路が開く。満ち潮は湯道が橋になり、槽が沈む。
```
          c 炭置き ─ d 鉱石の段 ─ e 炉の大屋 ─ l 息の煙道
          │          ⇓g2(割り符)   │              │
a 秤の庭 ─ b 帳場 ⇒g1 h 腰◎       f 注ぎ口 ─── m 火の見★
☠ヨドミ   │          │引          │満
⇑g3       r 堀 ─ s 鞴の穴蔵 ─ t 試し鳴きの堀 ─ v 湯栓の番所
│         └ u 見習いの寝床        k 湯道の橋
p 荷揚げ◎ ─引─ q 排水路 ─ i 焼き入れ槽   n 型の間
└──────────── ☠ カグラ（o 鋳込みの坑）────┘
```
- 近道は三本（g1・g2・g3）。どれも、閉じた姿を先に見る。g1 は帳場の大屋の奥から、広場の鐘へ。
- ヨドミは避けられる（堀 r へ飛び降りると、割り符と裏の三間を通って腰の裏へ出る）。
- 一潮の章は三つ：①秤の庭〜腰の鐘、②炭置き〜火の見、③槽か湯道〜坑。
''')
w('## 迷宮（12）\n| 迷宮 | 中心の考え（他に無いこと） | 引き潮／満ち潮 | 主 | 部屋 | 部品 |\n|---|---|---|---|---:|---:|')
NB={b['id']:b for b in B['bosses']}
for s in S:
    if s['kind']=='dungeon': b=next(f['k'] for f in s['foes'] if f['k'].startswith('boss')); w(f"| {s['name']} | {s['idea']} | {s['tide']['low']}／{s['tide']['high']} | {NB[b]['name']} | {len(s.get('spaces',[]))} | {len(s['build'])} |")
w('\n## 主（30体）\n同じ体で同じ問いの組は無い。技の数字と合図は `design/bosses/kuro.json`。\n| 主 | 体 | たった一つの問い | 決め技の動詞 | 場所 | 残る物 |\n|---|---|---|---|---|---|')
for b in B['bosses']: w(f"| {b['name']} | {b['body']}（{b['archetype']}） | {b['question']} | {b['signature']['verb']}：{b['signature']['name']} | {T[b['site']]['name']} | {b['story']} |")
w('\n**斬らずに終えられる主**：ホムラ（靴を鼻先へ置く）、ドラ（三度、打たずに静けさを待つ）、ツボネ（鐘を全部塞ぐ）、オキビト（岸の石に火をともす）、ミズハ（鼻歌の続きを三度聞く）、オモト（留め具を二つ外す）。')
w(f"\n## 敵（{len(F)}種・{M['foes']}体、名のある強敵 {len(named)}体）\n図鑑（`design/bestiary.json`）の炉浜の種類を使い、足りない役を七種だけ足した（`design/bosses/kuro.json` の `foes`。図鑑班へ合流を頼む）。\n| 敵 | 体 | 役 | 数 | 固有 |\n|---|---|---|---:|---|")
for k,v in F.most_common(): w(f"| {BE[k]['name']}（`{k}`） | {BE[k]['body']} | {BE[k]['role']} | {v} | {'追加案' if k.startswith('kuro_') else '炉浜' if BE[k]['regions']==['kuro'] else '共通'} |")
w('\n| 名のある強敵 | 種類 | 場所 | 仕事 |\n|---|---|---|---|'); [w(f'| {a} | {b} | {c} | {d} |') for a,b,c,d in named]
w('\n## 全部の場所')
for a in sorted(G,key=lambda q:'一二三四五六七'.index(q[0])):
    w(f'\n### {a}（{len(G[a])}）\n| 場所 | 種類 | 座標 | そこで決めること |\n|---|---|---|---|')
    for s in sorted(G[a],key=lambda q:(q['kind'] not in('legacy','dungeon','boss','bell'),q['z'])): w(f"| {s['name']} | {JP[s['kind']]} | {s['x']:.0f}, {s['z']:.0f} | {s['beats'][0]['decide']} |")
w('''
## 測った数字
'''+M['table']+'''

## 仕掛けの約束（要る実装）
`mech` の型と意味は `design/bosses/kuro.json` の `mechanics`。今の `game/js/world.js` にあるのは `floatship`・`lift`・`sluice`・`floodroom` と、部品の `tide:"low|high"` だけ。**下の型が無いと、この土地の遊びは半分以上動かない。**
| 型 | 使う場所の数 | 何をするか |
|---|---:|---|
'''+'\n'.join(f'| `{k}` | {v} | {d} |' for k,v,d in M['mech'])+'''

## 欲しい部品
| 部品 | 使い道 | 今の代用 |
|---|---|---|
| `vent`（噴気孔。三つ鳴る口、焼け跡の輪） | 全域。三つ鳴ってから噴く予告が形で読めること | 光と滓（`slag`）だけ |
| `dune_crest`（歩く砂丘の峰、30×12×5m） | 砂に呑まれた宿、二重の砂丘、砂の上の船底 | 潮で現れる部品の入れ替え |
| `melt_channel`（湯の溝。流れる・固まるの二態） | 大鋳所、鉱滓車の坂、火の潮だまり、湯の指 | `slag` |
| `bell_large`（伏せ・横倒し・割れの三態、人が入れる口） | 鐘墓、鐘流しの干潟、船台、土手の砲 | `crucible` を傾けた物（**鐘に見えない**） |
| `glass_wall`・`glass_stalk`（柔らかい／固い二態の壁、穂と枝） | 硝子窯、麦畑、雷の花畑、針の山 | `salt_pillar`（**塩に見える**） |
| `bellows_wing`（谷の羽根）、`scale_floor`（傾く床）、`oven_great`（大竈） | 鞴の谷、秤の庭、大竈の里 | `rock`・平らな地面・`crucible` |
| `kite_large`、`windsock`、`treadle`（踏み板） | 風の原、道標、鞴の谷 | `banner`・`gantry` |

## 未解決の欠陥
'''+'\n'.join(f'{n+1}. {t}' for n,t in enumerate(M['defects'])))
open(C+'/docs/regions/kuro.md','w').write('\n'.join(o)+'\n'); print(len('\n'.join(o)))
