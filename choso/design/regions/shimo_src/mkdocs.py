"""docs/regions/<id>.md を作る。数は必ず JSON から数え、文だけ手で書く"""
import json,sys,os,collections,re
P='/home/user/project_CLEF/choso'
MECH=dict(
 basin='囲まれた水。`low`/`high`＝その潮での水面の高さ。`fluid`：melt 解け水・warm 湯。`air`＝天井の下に残る空気。`rate`＝上がる速さ。`trigger`/`door`＝潮でなく戸や仕掛けで動く',
 float='水に浮く足場。`low:[x,z]` と `high:[x,z]` の間を水面と一緒に動く。`m` は乗れる部品。`latch`＝留め金、`counter`＝対の重り',
 skin='その潮の時だけある面。`mat`：ice 氷・slag 殻・salt 塩・glass 映るだけ（乗れない）・cloth 布。`breaks`＝割る力',
 chime='小さな鐘。打つと潮が変わる。休めず、敵も戻らない',vent='吹き上げる風や湯気。`period`・`on` 秒',pour='梃子や鐘で落ちる物。`payload`',mire='足を取る床。`rate` 秒あたりの沈み、`max` 段、`flow` 流れの向き',
 sound='音で場が変わる所。`use` に、鳴らした時に起きる事',wave='床を走る波。`warn` 秒前に合図、`sides` 左右のどちらか',ring_mark='床に残る輪の目盛り。`rings` 半径の並び',swarm='群れ。`wake`＝起こす物',spin='回る床。`speed`、潮で向きが変わる',
 kelp='立つ・寝る海藻。寝た向きが道',jaw='踏むと閉じる骨の顎。敵も噛む',walker='潮で歩く大きな物。出口の外が変わる',shadow='影の内で姿が隠れる',drop='上から落ちる物。`wake`：step 足音・fight 戦いの響き。落ちた後は壁になる',lift='上下する床。`by`：wind 帆・weight 重さ。`pair` は逆へ動く相手',
 tilt='傾く床。`max` 度',snare='足もとの輪。敵もかかる',beam='光の筋。`to` の部屋へ渡る。当たった床が固くなる',breath='息で溶ける壁。`sec` 秒いると開く',starfall='光の落ちる順。`seq`',fold='畳まれる面',cannon='砲。撃つと足場が反対へ `push` m 動く',hole='息の穴。`air`',zip='綱で滑る',)
D={}
D['sake']=dict(
 lead='''## 一文の約束
**降りる深さを、自分で決める谷。** 引けば底が現れ、満ちれば二十八メートル上の水面が道になる。鐘を打ってから水が届くまでの間に、乗るか、登るか、潜り込むかを選ぶ。

ほかの地方で「鐘＝景色が変わる」と覚えた人に、ここでは「鐘＝残り時間が始まる」と覚え直させる。怖さと面白さの元は敵の強さではなく、**自分で打った鐘が、自分を追いかけてくること**。

## 縦に読む地図
| 高さ | 引き潮 | 満ち潮 | ここで選ぶこと |
|---|---|---|---|
| 縁（草地・崖道） | 底が見える。遠くの逆さ船が目印 | 水面が近い。向こう岸へ浮く物で渡れる | 降り口を選ぶ |
| 棚（中段・横穴） | 敵の休み場。灯が見える | 水ぎわ。舟と浮き板が着く | 登るか、隠れるか |
| 底（街道 r8・骨・沈んだ町） | 歩ける。主の多くは引き潮だけ現れる | 28m の水の下 | 鐘の音を聞いたら、走る先を決める |

- 西の口 → 底の街道 r8 → 逆さ送り場（legacy、谷の真ん中の南壁）→ 東の口が本筋。迷宮は南北の壁に交互に置き、底からも縁からも入り口が一つずつ見える。
- 溺れさせて終わりにしない：底のどこからでも、30 秒以内に上がれる物（梯子・浮き板・舟・棚の階段）を必ず一つ見える所に置いた。敵も同じ物を使う。
''',
 best=['sake_tei','sake_ukebako','sake_umibotoke'])
D['shimo']=dict(
 lead='''## 一文の約束
**潮の意味が裏返る、最後の地。** 満ちた水が凍って地になり、引けば足もとが割れて底が口を開ける。これまでの五つの地方で体に入った「引く＝歩ける、満ちる＝沈む」を、逆さに使い直す。

最後の地方なので、新しい操作は足さない。**同じ鐘が、逆の意味になる**ことだけで驚かせる。だから最初の三つの拠点（境目の海・風の門・白息の鐘）では、戦いの無い所で一度ずつ裏返しを見せる。

## 段ごとの地図
| 段 | 場所 | 潮で変わること |
|---|---|---|
| 南の麓（z −1250〜−1400） | 黒砂と大裂け目からの登り口。村・造船谷・沼 | 満ちると沼と用水が凍って近道、引くと解けて罠が動く |
| 中の台地（−1400〜−1700） | 鏡氷の湖・帆布の砦・帆倉・綱の町 | 湖は満ちて一枚の氷、引いて底の溝 |
| 船団の盆地（−1750〜−1950、legacy） | 氷葬の船団 シラホ | 満ちて広い氷原（敵も渡って来る）、引いて船が断ち切られ、底の道だけ残る |
| 峰と北の黒浜（−1900〜−2300） | 星見の塔・息の洞・砲の島・息の穴の都 | 浜は引き潮だけ現れ、流氷は満ちて動く |

- 密度は一番濃い。登り道が続くので、直線距離で 55m ではなく「曲がり角一つにつき、次の決めごとが一つ」になるように置いた。
- 音の地方でもある：足音・戦いの響き・鐘で、つらら・雪・眠る人が動く。静かに歩くことが、ここでは一番強い手になる。
''',
 best=['shimo_fleet','shimo_himuro','shimo_rope'])
D['sake']['need']=['`ledge_stairs` の左右を裏返した物（壁が −x 側）。谷の南壁の棚は、今は壁の無い側を通っている','籠 `cage`（吊り庵の天秤）と、30×34m の甲板 `great_deck`（逆さ送り場の浮上）。今は `hulk` と `boardwalk` の組で代用','`skin` の塩・布・殻の見た目。水面の下から見上げた時の水面','休まずに戦いをやり直せる印 `retry`（主の近くに JSON で座標だけ書いてある）。鐘の数の上限（22）と「死んでから 15 秒で戻れる」が両立しないため','浮く足場 `float` に乗った敵と人を一緒に運ぶ処理']
D['shimo']['need']=['割れる氷の板 `skin: ice`（ひび→抜ける→浮いた破片、の三段の見た目と音）','氷に閉じた船の腹の中（`frozen_ship` は甲板だけ）。船倉は `wallb` と `ice_wall` の組で代用','動く氷の台 `floe`（砲の島・流氷の主）','光の筋 `beam` と、当たった雪が固まる見た目','帆の床 `lift: wind`（ふくらむ布の上を歩く）','`retry` の印（大裂け目と同じ）']
D['sake']['terrain']=['街道 r8 の東の端（x≈1180〜1255, z≈−790）は、谷の水位の範囲の外にあり、両方の潮で海の下になる。今は拠点 `sake_seki`（堰と土手）で渡してある。根本の直しは、谷の水位の範囲を東へ延ばすか、道を上げること','谷の南壁 x≈200〜500 は傾き 1.25 未満で、どこからでも登れてしまう。段の付いた崖にしたい','引き潮の底の水位 −60 が低すぎ、鐘を打ってから水が床へ届くまで約 27 秒、何も起きない。−47 前後・毎秒 0.8m が望み','`build_world.py` の `carve()` が道の中心を最大 25m ずらす。生成器で逆算して合わせているので、ずれ方を変えたら作り直しが要る。`want` 欄が本来の線','西（x<−1500）と東（x>1500）の細長い海岸は、街道から離れている']
D['shimo']['terrain']=['高地の水（船団の盆地・湖・沼）は、世界の水位でなく拠点の `basin`/`skin` で作ってある。世界側の low/high の表に高地の水位が欲しい','船団の盆地の縁で r7 と r6 が急な坂に当たる。交わる所に平らな台が要る','北の黒浜は 2m 段の海面近くで、波の線が道に掛かる。汀を 1.5m 上げたい','`carve()` の件は大裂け目と同じ']
def go(r):
    R=json.load(open(f'{P}/design/regions/{r}.json')); B=json.load(open(f'{P}/design/bosses/{r}.json')); S=R['sites']; d=D[r]; o=[]; w=o.append
    N={s['id']:s for s in S}; foes=[f for s in S for f in s['foes'] if not f['k'].startswith('boss')]; K=collections.Counter(s['kind'] for s in S)
    w(f"# {R['name']}（{r}）\n\n> 状態：**未審査**。作った者は合格を出せない（docs/17）。下の「未解決」が残っている間は未完成。敵・主・仕掛けは紙の設計で、動く物はまだ無い。\n"); w(d['lead'])
    w('## ここだけの約束'); [w(f'{i+1}. {t}') for i,t in enumerate(R['rules'])]
    w(f"\n## 数（{r}.json から数えた値）\n| 拠点 | 内訳 | 主 | 敵 | 種類 | 名のある強敵 | 鐘（飛べる） |\n|---|---|---|---|---|---|---|\n| {len(S)} | {'・'.join(f'{k} {v}' for k,v in K.most_common())} | {len(B['bosses'])} | {len(foes)} | {len({f['k'] for f in foes})} | {sum(1 for f in foes if f.get('named'))} | {sum(1 for s in S if s['bell'])}（{sum(1 for s in S if s['bell'] and s['bell'].get('warp'))}） |\n")
    w('面積あたりの値と距離は `tools/density.py` の表（`build/audit.md`）が正。\n')
    w('## 柱になる三つ'); 
    for i in d['best']: s=N[i]; b=s['beats']; w(f"### {s['name']}（`{i}`）\n{s['idea']}。\n- 近づく30秒：{b['approach']['see']}／{b['approach']['hear']}／{b['approach']['feel']} → **{b['approach']['decide']}**\n- 山場：{b['climax']['see']}／{b['climax']['hear']}／{b['climax']['feel']} → **{b['climax']['decide']}**\n- 場所が語ること：{s['story']}\n")
    w('## 大迷宮と迷宮（考えはどれも一つずつ）\n| id | 名 | 考え | 部屋 |\n|---|---|---|---|')
    for s in S:
        if s['kind'] in('legacy','dungeon'): w(f"| `{s['id']}` | {s['name']} | {s['idea']} | {'→'.join(q['name'] for q in s['spaces'])} |")
    w('\n## 静けさ（わざと空けた道）\n| 道 | 区間 | 秒 | 見える物 | 聞こえる物 | 目的 |\n|---|---|---|---|---|---|')
    for q in R['quiet']: w(f"| {q['road']} | {q['from']}→{q['to']} | {q['sec']} | {q['see']} | {q['hear']} | {q['purpose']} |")
    w('\n## 拠点\n| id | 名 | 種 | x, z | 考え | 引き／満ち |\n|---|---|---|---|---|---|')
    for s in sorted(S,key=lambda s:(['legacy','dungeon','boss','bell','camp','npc','vista','secret','field'].index(s['kind']) if s['kind'] in ['legacy','dungeon','boss','bell','camp','npc','vista','secret','field'] else 9,s['x'])):
        if s['kind'] not in('legacy','dungeon'): t=s['tide']; w(f"| `{s['id'].split('_',1)[1]}` | {s['name']} | {s['kind']} | {s['x']:.0f}, {s['z']:.0f} | {s['idea']} | {t['low']+'／'+t['high'] if t else 'なし'} |")
    w('\n## 主\n問いと決め技だけ。技の数字は `design/bosses/'+r+'.json`。\n\n| 名 | 体 | 問い | 決め技 → 破り方 | 居る所 |\n|---|---|---|---|---|')
    for b in B['bosses']: g=b['signature']; w(f"| {b['name']} | {b['body']} {b['size']:g}m | {b['asks']} | {g['name']}：{g['desc']} → {g['answer']} | {N[b['site']]['name']} |")
    if B['native_foes']: w('\n## 図鑑へ出した固有の敵\n'+'、'.join(f"`{f['id']}` {f['name']}（{f['asks']}）" for f in B['native_foes']))
    M=collections.Counter(q['type'] for s in S for q in s['mech']); w('\n## 仕掛けの種類（`mech`）\n座標は拠点からの相対。`abs:true` の高さは世界の高さ。**どれもゲーム側の実装が要る**。\n\n| type | 数 | 意味 |\n|---|---|---|')
    for k,v in M.most_common(): w(f"| `{k}` | {v} | {MECH.get(k,'（要説明）')} |")
    w('\n扉の `open:"tide:low"`・`"tide:high"` は、その潮の間だけ開けられる。\n\n## 欲しい部品と処理'); [w(f'- {t}') for t in d['need']]
    w('\n## 地形への頼み'); [w(f'- {t}') for t in d['terrain']]
    w('\n## 未解決'); q=f'open_{r}.txt'; w(open(q).read().strip() if os.path.exists(q) else '- （検査待ち）')
    w('\n## 作り直し方\n`design/regions/'+r+'_src/` に文章（`*.txt`）と生成・検査の道具一式がある。`emit.py '+r+'` が検査して JSON を書く。')
    os.makedirs(f'{P}/docs/regions',exist_ok=True); open(f'{P}/docs/regions/{r}.md','w').write('\n'.join(o)+'\n'); print(r,len(o),{k for k in M if k not in MECH})
if __name__=='__main__': [go(r) for r in sys.argv[1:]]
