# 11 オープンワールドの不良型：全体像と、私たちの手当て（2026-12-23）

広い世界がつまらなくなる型を49個に整理し、一つずつ「なぜ冷めるのか」「代わりに何をするか」「どう確かめるか」を決めた。機械が読む正本は `design/ontology.json`。この文書は同じ中身を人が読む形にしたもの。

**証拠の印**（表の「先例」欄）
- **本**：ページを開いて読んだ（読み取りは一部、自動抽出による）
- **要**：検索結果の要約だけ。原文は通信制限で未確認
- **評**：個人や一媒体の評価・投稿。人の感じ方であって、測った事実ではない。ほぼすべて要約で確認

**数値の約束**：確かめ方の欄の数値は、**すべて私たちが決めた制作目標**で、業界の標準でも調査の結論でもない。人が遊んで直す前提の初期値。

---

## 1. いちばん大事な見方

不良型はばらばらの失敗ではない。根は八つで、そこから連鎖する。いちばん太い鎖はこれ。

**広さを先に約束する → 作れる数が足りない → 写しと小物で埋める → 褒美が薄まる → 道が退屈になる → 印と瞬間移動と速い乗り物を足す → 風景を見る理由が消える**

最後の三つ（印・瞬間移動・乗り物）は原因ではなく手当て。だから「印を消す」「移動を不便にする」だけでは直らない。元の「中身と広さの比」を直した分だけ、手当てを外せる。

```mermaid
flowchart LR
  subgraph ROOT["根本原因"]
    A[面積を先に決める]
    B[固有の中身の予算不足]
    C[個数で完成度を測る]
    L[終盤を通しで試さない]
    F[自由と釣り合いを別々に作る]
    V[遊び手の目を信じない]
    S[状態を増やして見せ方を足さない]
    H[据置機の前提をそのまま移す]
  end
  A --> thin["AP-07 面積先行"]
  B --> copy["AP-01〜AP-02 写し迷宮・ボスの使い回し"]
  C --> over["AP-10 点の敷き詰め"]
  L --> late["AP-08 終盤の密度崩れ"]
  B --> late
  thin --> copy
  copy --> junk["AP-17 行った甲斐のない褒美"]
  thin --> empty["AP-20 空白の移動"]
  empty --> warp["AP-21 瞬間移動が地理を消す"]
  empty --> mount["AP-22 乗り物が遭遇を無にする"]
  V --> tower["AP-11 塔と消し込み地図"]
  over --> marker["AP-12 印が世界の代わり"]
  tower --> marker
  F --> spike["AP-27 難度の壁・AP-28 骨抜き"]
  S --> state["AP-42 潮が分からない・AP-25 待たされる"]
  S --> same["AP-36 二枚目が写し"]
  H --> hand["AP-45〜AP-47 指・熱・小画面"]
  junk --> X((興味が切れる))
  warp --> X
  mount --> X
  marker --> X
  late --> X
  spike --> X
  state --> X
  same --> X
  hand --> X
```

このうち潮と端末の二本は、既存の大作の失敗例ではなく**この作品が自分で持ち込む危険**。先例が少ないぶん、ここの検査がいちばん重要になる。

### 引っ張り合う手当て（両方を満たす作り方）
| 引っ張り合い | 両方を満たすためにすること |
|---|---|
| 薄い（AP-07）⇔ 詰めすぎ（AP-10） | 道では40秒以内に何かがある。ただし道の2割以上は静かに空ける |
| 瞬間移動（AP-21）⇔ 短い遊び（AP-43） | 休む鐘は多く、飛べる鐘は少なく分ける |
| 印を消す（AP-12）⇔ 筋が分からない（AP-33） | 印の代わりに手掛かりを二種類。それでも迷う人向けの案内を設定に置く |
| 固定の強さ（AP-26）⇔ 難度の壁（AP-27） | 強さは合わせない。境目に見て分かる警告を置く |
| 寄り道の自由 ⇔ 骨抜き（AP-28） | 褒美は数字でなく手数を増やす。数字の伸びに上限 |
| 使い回し禁止（AP-02）⇔ 広さ | 数の目標（ボス166、固有113）は下げない。固有の相手を作る量を増やし、足りない数は `docs/14-parity.md` に毎回そのまま出す |
| 潮で大きく変える（AP-36）⇔ 覚えきれない（AP-42） | 変わる所は六割以上を保ち、変わったことを必ずその場で見せる |
| 休む鐘を増やす ⇔ 近道の値打ち（docs/12） | 5〜8分の区切りは、鐘だけでなく扉と力でも作る |

---

## 2. 全部の不良型と手当て

「確かめ方」の `記号` は世界データから機械で計算する値。＊は、追加の欄か別の班のファイルが要るもの（§5）。

### 量産・密度

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-01 写し迷宮** | 入口を見た時点で中身が予想できると、入る理由が「知りたい」から「片付ける」に変わる。予想が三度当たると、次の入口は見ても素通りされる | エルデンリング：地下墓は同じ仕掛けの敵違い、という遊び手の不満〔[評](https://steamcommunity.com/app/1245620/discussions/0/3183486955461681051/)〕<br>Starfield：科学施設や採掘施設などの立ち寄り先が、少数の型の写しだという批判〔[評](https://thenerdstash.com/how-starfields-procedural-generation-misses-the-mark)〕<br>Starfield：元開発者は「千の惑星を作るなら中身は繰り返しになる」と述べた〔[要](https://videogameschronicle.com/news/i-dont-think-this-is-a-good-idea-veteran-bethesda-world-artist-says-starfield-having-1000-planets-was-the-wrong-move)〕 | 小迷宮は一つにつき仕掛けを一つ、作品中で一度だけ使う（潮が満ちるまで息を持たせる墓、天井が海面になる井戸、など）。仕掛けの札が埋まるまで、その迷宮は未完成として数える | `dungeon_idea_unique` ＝ 1 |
| **AP-02 ボスの使い回し** | ボスの価値の半分は初見の未知にある。二度目が出ると、二度目が軽いだけでなく、最初の一度の特別さまで後から減る | エルデンリング：小迷宮のボスの繰り返しが、同作の目立つ弱点として挙げられている〔[評](https://screenrant.com/elden-ring-repeated-bosses-dungeons-fights-bad-repetitive/)〕<br>エルデンリング：戦闘およそ150回のうち、何らかの意味で固有なのは約105とする個人の数え（未検証）〔[評](https://steamcommunity.com/app/1245620/discussions/0/3821910883995070034)〕 | 主は全域166体以上・固有の設計113以上・一地方28体以上。大ボスの体は再登場させない。小ボスの体を二度使うのは、潮の規則が変わって戦い方が変わる場合だけにし、全体の1割以下にする | `boss_unique_ratio` ≧ 0.85<br>`boss_per_region` ≧ 28体<br>`boss_total` ≧ 166体<br>`boss_designs` ≧ 113種 |
| **AP-03 全土共通の雑兵** | 敵は土地の説明でもある。同じ敵がどこにでもいると、土地を移っても覚え直すことが無く、景色だけが変わる | Biomutant：敵は毛皮を替えただけの同じ原型だという評〔[評](https://www.pcgamer.com/uk/biomutant-review/)〕<br>エルデンリング：樹霊や番犬などの繰り返しが、後半では驚きにならないという不満〔[評](https://steamcommunity.com/app/1245620/discussions/0/3821910883995070034)〕 | 地方ごとに18種以上、うち10種以上はそこにしか居ない敵にする。名のある強敵を1km²に3体以上置く。形・予備動作・音・解き方が四つとも違う。共通の敵も、組み合わせ・足場・潮で別の相手にする | `native_foe_kinds` ≧ 10種<br>`foe_kinds` ≧ 18種<br>`named_elite_density` ≧ 3体/km² |
| **AP-04 終わらない頼まれ事** | 同じ型だと気づいた瞬間、依頼主の言葉が全部、型の埋め草に見える。人物への信用が、その一件だけでなく世界全体で落ちる | Fallout 4：プレストンの依頼は大半が自動生成で、反復がひどく、無効化する改造がすぐ出たとされる〔[要](https://gamepressure.com/editorials/12-most-hated-video-games-characters/preston-garvey-fallout-4/zc3e4)〕<br>ドラゴンエイジ：インクイジション：後に開発者自身が依頼の設計を「少し空虚」と振り返った〔[本](https://en.wikipedia.org/wiki/Dragon_Age:_Inquisition)〕 | 生成した依頼は一つも置かない。頼まれ事は数を絞り、必ず終わりと跡がある | `repeatable_quest_count` ＝ 0件 ＊ |
| **AP-05 同種の連打** | 一つずつは悪くなくても、野営地の次が野営地だと三つ目で予想が立つ。並びの単調さは、個々の出来では救えない | Biomutant：砦を取り返す手順が反復的だという評〔[評](https://twinfinite.net/2021/05/biomutant-review/)〕<br>Mafia III：物語と人物は褒められ、遊びの反復が批判されたとまとめられている〔[本](https://en.wikipedia.org/wiki/Mafia_III)〕 | 道に沿って並べた時、戦い・眺め・人・謎・拾い物の種類が必ず入れ替わるように置く | `same_kind_run` ≦ 2連続 |
| **AP-06 色違いの風土** | 新しい土地への期待は『新しい理屈』への期待でもある。理屈が同じだと、最初の一望で消費が終わる | Far Cry Primal：前作の山地を先史時代に塗り替えただけに近い、という評〔[評](https://gamesradar.com/far-cry-primal-shows-how-the-smallest-loose-ends-can-unravel-the-most-expansive-open-worlds)〕 | 地域ごとに固有の理屈を二つ以上持たせる。白塩＝潮が一気に来て足場が消える、葦＝音と霧、王都＝縦、炉浜＝風と熱、裂け目＝引き潮の間だけ底に居られる、霜嶺＝氷が割れる | `region_rule_unique` ≧ 2個 ＊ |
| **AP-07 面積先行** | 広さは最初の一時間だけ感動になり、その後は移動時間になる。薄さを感じた遊び手は『この先も無い』と学び、濃い場所まで見に行かなくなる | エルデンリング：大きすぎ、規模で薄まっているという評〔[評](https://www.pcgamer.com/elden-ring-is-too-big)〕<br>Starfield：惑星が空で反復的だという評をまとめている〔[本](https://en.wikipedia.org/wiki/Starfield_%28video_game%29)〕<br>Ghost of Yōtei：後半の湖と草地は見た目は良いが中身が足りず重荷になり、川と峡谷で区切って作り直した〔[本](https://www.4gamer.net/games/840/G084044/20260310041/)〕 | 広さの目標も、密度の目標も下げない。1km²に40箇所以上（霜の嶺60）、どこからでも180m以内に意味のある物がある。足りない数は地方ごとに毎回出し、固有の仕掛けを持つ物で埋める。土地を削って密度だけ合わせることはしない | `region_site_density` ≧ 40箇所/km²（shimo 60）<br>`nearest_thing_median` ≦ 55m<br>`nearest_thing_p95` ≦ 110m<br>`nearest_thing_max` ≦ 180m<br>`foe_density` ≧ 90体/km²<br>`horizon_gap_max` ＜ 30度 |
| **AP-08 終盤の密度崩れ** | 遊び手は最初の土地で『この作品の濃さ』を約束として受け取る。後半が薄いと、期待との差で実際以上に空虚に感じ、最後の記憶が作品全体の評価になる | エルデンリング：巨人たちの山嶺は地図上で11km²超あるが、探索できるのは15%未満という計測〔[本](https://note.com/neverawakeman/n/n155ef12b66ed)〕<br>エルデンリング：山嶺は中身が少ないという不満と、終末の地なので空で良いという反論の両方がある〔[評](https://steamcommunity.com/app/1245620/discussions/0/5706632550005649271)〕<br>風のタクト：制作の遅れた迷宮二つを削り、代わりに海での探し物を置いた。終盤の航海が最も批判された〔[本](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_The_Wind_Waker)〕 | 最後の地を最初に作り込む。霜鳴きの嶺に、固有の仕掛けと敵を最も濃く入れる。終盤ほど一つ一つを短く強くする | `late_density_ratio` ≧ 1倍 |
| **AP-10 点の敷き詰め** | 強弱が無いと全部が背景になる。見つけた喜びは、見つからない時間があって初めて生まれる。選ぶ物が多すぎると、選ぶこと自体が仕事になる | ウィッチャー3：スケリッジの海の『？』は、締切前に地図を埋めるため終盤に入れたものだと担当者が認めた〔[要](https://80.lv/articles/the-witcher-3-quest-designer-smuggler-s-caches-around-skellige-are-terrible)〕<br>ドラゴンエイジ：インクイジション：最初の土地を早く出るよう勧める記事が書かれ、開発者も、全部やる人の間延びを後に認めた〔[本](https://en.wikipedia.org/wiki/Dragon_Age:_Inquisition)〕<br>GTA系の元設計者の講演：選択肢が多いと何を選ぶか分からなくなるので、可能性の幅を扱える量に保てと助言〔[要](https://pcgamer.com/games/action/players-dont-explore-former-grand-theft-auto-6-and-red-dead-online-designer-lays-out-the-perils-of-open-world-fatigue)〕 | 大きな場所の前後には、何も置かない区間をわざと作る。最初の地域に全体の四分の一より多くを置かない | `quiet_road_share` ≧ 0.2 |
| **AP-36 二枚目が一枚目の写し** | 二枚目への期待は『知っている場所が知らない場所になる』こと。写しだと分かると、一枚目の記憶まで使い古しに見える | ゼルダの伝説 TotK：地上が前作とほぼ同じ地図で、探索の意欲が湧かなかったという編集者の意見〔[評](https://www.zeldadungeon.net/?p=209600)〕<br>エルデンリング：進行で世界地図の一部が変わる仕組みが途中で外された可能性を、解析者が指摘（公式の確認は無い）〔[要](https://www.pcgamer.com/games/rpg/elden-ring-dataminer-uncovers-unused-alternate-underground-zones-tied-to-cut-cataclysm-system-that-would-have-altered-the-world-map-as-you-progressed)〕 | 潮で変えるのは水位でなく役割。引き潮の墓場は満ち潮の港になる。拠点の六割以上で、敵・道・報酬・眺めのうち二つ以上を入れ替える。変わらない残りも、眺めと音は必ず変える | `tide_change_share` ≧ 0.6 |
| **AP-49 数合わせ** | 一つ空振りすると、次の目印を見ても『どうせ同じ』と思う。中身の無い物は、無いよりも悪い。近くの良い場所まで素通りされる | ウィッチャー3：締切前に地図を埋めるため終盤に印を足した、と担当者が認めた〔[要](https://80.lv/articles/the-witcher-3-quest-designer-smuggler-s-caches-around-skellige-are-terrible)〕<br>Fallout 4：型に場所を流し込んだ依頼が、定型の台詞とともに笑い話になった〔[要](https://gamepressure.com/editorials/12-most-hated-video-games-characters/preston-garvey-fallout-4/zc3e4)〕 | どの拠点も、部品の量・判断・固有の仕掛け・固有の間取りの四つを満たす。満たさない拠点は、置いてあっても一つも数えない | `padding_sites` ＝ 0箇所 |

### 導線

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-11 塔と消し込み地図** | 探すという行為が、一覧の消化に置き換わる。見つける前に『何がいくつあるか』が分かるので、発見が起こりえない。外からの達成表示は、好きでやっていたことを作業に変えることもある（心理学の過剰正当化効果。ただし常に起きるわけではない） | Ubisoft の諸作：塔で周辺の印を開く仕組みが、使われすぎて揶揄の呼び名が付いた〔[本](https://en.wikipedia.org/wiki/Open_world)〕<br>アサシンクリード シャドウズ：高所は、地図を一気に開く場所から、自分の目で見渡して見つける場所に変えると発表〔[要](https://www.ubisoft.com/en-us/game/assassins-creed/news/4GKS1MvpHS3f7ebKWfxHmt/assassins-creed-shadows-deep-dive-into-exploration)〕<br>心理学（過剰正当化効果）：元々好きな活動への外的報酬は意欲を下げうるが、普遍的ではないとされる〔[本](https://en.wikipedia.org/wiki/Overjustification_effect)〕 | 高い所に登って得るのは印ではなく眺め。地図は地形の絵だけで、自分で印を付ける。残り個数・達成率は出さない | `icon_reveal_sites` ＝ 0箇所 |
| **AP-12 印が世界の代わり** | 目は、必要な情報がある所を見る。印があれば印を見るので、どれだけ綺麗に作っても風景は読まれず、道も覚えられない。印で解ける前提の依頼は、印を消すと解けなくなる | オープンワールド全般：小地図をやめよ、という論考。移動中に目が小地図へ行くことを問題にする〔[評](https://www.popmatters.com/153477-2495894835.html)〕<br>Ghost of Tsushima：風・動物・人の言葉で導く設計を講演で紹介〔[本](https://gdcvault.com/play/1027399/Exploration-in-Ghost-of-Tsushima)〕 | 必須の行き先は、印でなく世界の手掛かりだけで着けるように作る。手掛かりは、見えるもの・人の言葉・拾い物のうち二つ以上。迷った時は休み場で『聞いた話』を読み返せる | `required_clue_count` ≧ 2種類 ＊ |
| **AP-13 一本の線になる誘導** | 目印が一つしか見えないと、選ぶのではなく従うことになる。従わない人は何もない所へ出て、退屈する | ゼルダの伝説 BotW：塔と塔の間に出来事を置いた初期案は、道沿いの人と外れる人に二極化し、『一本道感が否めない』『出来事に会えず退屈』と言われた〔[本](https://www.famitsu.com/news/201708/31140870.html)〕<br>ゼルダの伝説 BotW：目立ち方と役割の違う建物を散らすと、歩かれる場所がよく分散した〔[本](https://gist.github.com/idbrii/e39fe96279aa1670319bfa521d907399)〕 | 休み場・峠・岬に立ったら、違う方角に違う種類の行き先が二つ以上見えるようにする。大・中・小で引く強さを変える | `choice_fan` ≧ 0.8 |
| **AP-14 目印が見えない** | 目印が無いと方角の記憶が作れず、地図を開く回数が増える。地図を見る時間が増えるほど、世界は背景になる | ゼルダの伝説 BotW：大きな三角形を目印に、中くらいを遮蔽に、小さいものを手元の遊びに使い分けた〔[本](https://www.famitsu.com/news/201708/31140870.html)〕 | 大鐘楼を世界の背骨にし、各地域に影絵で見分けられる大きな目印を一つずつ置く。見え隠れは地形で作る | `landmark_visible_share` ≧ 0.85（ashi 0.5） |
| **AP-15 見逃しが致命的** | 失敗には納得できても、『存在を知らなかった』には納得できない。一度損をすると、以後は攻略記事を開いて遊ぶようになり、発見は二度と起こらない | エルデンリング：地図断片は無くてもクリアでき、見つけにくさも下げたと宮崎氏が説明（良い例）〔[本](https://www.famitsu.com/news/202202/25252631.html)〕<br>エルデンリング：発売時に途切れていた人物の筋が、後の更新で補われた〔[要](https://www.gamesradar.com/elden-ring-update-fixes-nepheli-louxs-busted-sidequest)〕 | 強さの芯（回復・武器の鍛え）は必要数より三割多く置き、見落としても足りるようにする。隠すのは『別の遊び方』と物語。取り返せない変化の前には必ず世界の中で予告する | `core_hidden_share` ≦ 0.25 |

### 報酬

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-17 行った甲斐のない褒美** | 褒美は次の寄り道への約束でもある。二度外れると、遊び手は道中の面白さまで割り引いて考え、次の入口を通り過ぎる | エルデンリング DLC：苦労した迷宮の報酬が鍛石だけで、次の迷宮へ行く気が削がれたという評〔[評](https://exputer.com/features/shadow-of-the-erdtree-world-exaggerated/)〕<br>エルデンリング：念入りに隠された物がほとんど鍛石だったという不満〔[評](https://steamcommunity.com/app/1245620/discussions/0/4406290986180101056/)〕<br>ゼルダの伝説 BotW：武器は敵か宝箱に限り、金を簡単に出さず、行く価値を守った〔[本](https://www.famitsu.com/news/201708/31140870.html)〕 | 大・中の場所の褒美は、必ず『できることが増える』ものにする（武器・技・潮で開く近道・人・土地の秘密）。残響と素材は、それに添える形でだけ置く | `meaningful_reward_share` ＝ 1 |
| **AP-18 乗り換えの罰** | 拾った瞬間が喜びの頂点なのに、試すと弱い。すると以後の武器は全部『使わない物』になり、褒美の種類が一つ消える | エルデンリング：鍛えなくても使える武器を集めた記事があり、鍛石を節約したい需要がうかがえる（需要の読みはこちらの解釈）〔[評](https://gamerant.com/elden-ring-good-weapons-not-worth-upgrading/)〕 | 鍛えは武器でなく『手』に付ける。どの武器に持ち替えても、鍛えた段階がそのまま乗る | 人が確認：新しく拾った武器を、その場で今の武器と同じ鍛えの段階で振れる。遊び手5人中4人が、拾って3分以内に振る |
| **AP-19 集め物と素材の水増し** | 拾う動作に判断が無いのに、拾わないと損をした気になる。面白さではなく不安で動かされ、目録が仕事になる | 大作全般：作る遊びがほぼ一覧画面の中だけで終わっている、という論考〔[評](https://gamesradar.com/crafting-systems-in-triple-a-video-games-are-in-need-of-a-serious-upgrade)〕<br>ゼルダの伝説 BotW：コログ900個は全部集めさせるためでなく、最後の褒美も冗談にして無理に集めさせないようにした（藤林氏の説明とされる）〔[要](https://www.gamesradar.com/zelda-breath-of-the-wild-has-a-ridiculous-amount-of-korok-seeds-because-you-were-never-meant-to-find-them-all)〕 | 素材は十二種まで。草は拾わせず、休むと補充される。集め物は一組24個までで、全部集めた褒美は物語だけにし、強さを渡さない | `collectible_set_max` ≦ 24個 |

### 移動

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-20 空白の移動** | 人は『次に何かある』という見込みで歩く。見込みが切れると、同じ距離が急に長くなる。以後は瞬間移動を選び、世界は点の集まりになる | 風のタクト：航海の退屈さが最も多い批判で、特に終盤に集中した。HD版で速い帆が加わった〔[本](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_The_Wind_Waker)〕<br>ウィッチャー3：遊び手が何かに会う間隔を約40秒とする社内の目安があった〔[要](https://www.tweaktown.com/news/59420/witcher-3s-40-second-rule-kept-players-engaged/index.html)〕 | 道では40秒以内に何かが起きる。戦いとは限らない（遠くの塔が見える、鐘が鳴る、骨の山、鳥が立つ）。潮が変われば同じ道の出来事も変わる | `road_event_gap_p95` ≦ 40秒 |
| **AP-21 瞬間移動が地理を消す** | 遠さは、覚えた道と越えた危険でできている。飛べると遠さが消え、世界は行き先の一覧になる。作る側も『どうせ飛ぶ』と考えて道を手抜きする | ファストトラベル全般：本当の距離感を全部消す、という批判と、時間の無い人には大きな便利という擁護〔[本](https://en.wikipedia.org/wiki/Fast_travel)〕<br>ダークソウル1と3：1は環状の繋がりが称えられ、3は最初から飛べて拠点が世界から切れていると指摘された〔[評](https://www.gamesradar.com/what-dark-souls-3-can-learn-previous-soft-games)〕 | 飛べるのは選ばれた鐘だけ（一地域に三つまで）。最初は必ず自分の足で着く。休むだけの鐘は別に置く。近道と潮で、二度目の道を短くする | `warp_node_spacing` ≧ 500m |
| **AP-22 乗り物が遭遇を無にする** | 戦うか逃げるかの判断は、逃げるのに代償がある時だけ意味を持つ。いつでも無傷で抜けられると、野の敵は全部飾りになる | エルデンリング：馬のおかげで、野では望まない戦いにほとんど入らないという評〔[評](https://gamesradar.com/elden-ring-review)〕<br>エルデンリング：迷宮向きの遭遇を野に散らしても良くならず、意味が薄れるという評〔[評](https://pcgamer.com/elden-ring-review)〕<br>エルデンリング：霊馬は広い野の移動と探索の快適さを重視して作ったと宮崎氏が説明〔[本](https://www.famitsu.com/news/202202/25252631.html)〕 | 騎乗は使う（制作中）。ただし乗れない土地を分け（王都の中・裂け目の底・葦の水路）、野の敵には乗った相手への答えを持たせる（槍で止める、弓、並走する猟犬）。敵を置くのは、道・宝・鐘・人のどれかを塞ぐ場所だけ。迷宮向きの群れを野にばらまかない | `stake_share` ≧ 0.8 |
| **AP-23 変わらない再訪** | 二度目の道に新しい判断が無い。すると移動だけでなく、最初に面白かった記憶まで薄まる | MGSV：最終盤を開くために高難度の再演をさせる構成が批判された〔[本](https://en.wikipedia.org/wiki/Metal_Gear_Solid_V:_The_Phantom_Pain)〕<br>アサシンクリード ヴァルハラ：拠点や既に訪れた土地へ何度も戻す構造と書かれている〔[本](https://en.wikipedia.org/wiki/Assassin%27s_Creed_Valhalla)〕 | 必須の再訪は、潮か、倒した相手の跡で必ず姿が変わっている時だけ。報告のための往復は作らない | `unchanged_revisit` ＝ 0件 ＊ |
| **AP-24 再挑戦までの長い道** | 学びは、失敗から次の試みまでが短いほど繋がる。間が長いと何を直そうとしたかを忘れ、苛立ちだけが残る。遊ぶ時間が短いスマホでは、一回の遊びが走りだけで終わる | エルデンリング：開発側は、再挑戦が苦痛でなくなるようマリカの楔を入れたと説明〔[要](https://www.gamesradar.com/elden-ring-producer-says-network-test-boss-margit-the-fell-was-maybe-a-bit-too-hard)〕<br>エルデンリング：楔は最良の工夫だが、肝心な所で使われていないという評〔[評](https://punishedbacklog.com/game-design-discussion-elden-rings-stake-of-marika/)〕 | 鐘から主まで15秒以内、必ず戦う敵は0。初回だけ道中を通し、倒す前に近道が開く。落とした残響は主の間の入口に置く | `boss_retry_seconds` ≦ 15秒 |
| **AP-25 待たされる仕掛け** | 自分で起こした変化は力に感じ、待つ変化は罰に感じる。潮を売り物にする以上、これは最も近くにある落とし穴 | 風のタクト：風向きを何度も変える操作と、飛ばせない演出が煩わしいと評された〔[本](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_The_Wind_Waker)〕 | 潮は時計で動かず、鐘を打った時だけ動く。変化は約5秒で終わり、その間も動ける。潮の要る場所の近くに必ず鐘がある。鐘は画面を開かずに叩ける | `tide_bell_seconds` ≦ 120秒 |

### 進行・難度

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-09 水増しで長い本筋** | 好きで寄り道する時間は短く感じ、させられる時間は長く感じる。必須の中に作業が混じると、寄り道の時間まで疑われる | アサシンクリード ヴァルハラ：長さと反復的な構造が批判された。一方で商業的にはシリーズ屈指の成功〔[本](https://en.wikipedia.org/wiki/Assassin%27s_Creed_Valhalla)〕<br>風のタクト：終盤の破片集めが長すぎるとされ、海外版で短縮、HD版で簡略化された〔[本](https://en.wikipedia.org/wiki/The_Legend_of_Zelda:_The_Wind_Waker)〕 | 必須の道のりは短く、寄り道で太らせる。『○個集めたら開く門』は作らない。門は場所か相手か潮で開く | `required_path_minutes` ≦ 1200分 ＊ |
| **AP-26 すべてが付いてくる** | 成長とは、前に勝てなかった相手に勝てること。相手も同じだけ強くなると、努力の証拠が消える。土地ごとの危険の差も消えて、行き先を選ぶ意味が無くなる | オブリビオン：戦いの腕でなくレベルに応じて敵が強くなることが批判された〔[本](https://en.wikipedia.org/wiki/The_Elder_Scrolls_IV:_Oblivion)〕<br>オブリビオン：道端の山賊が最高級装備になるという定番の不満〔[評](https://steamcommunity.com/app/2623190/discussions/0/604154270792638297)〕 | 敵の強さは土地に固定する。遊び手には合わせない。かわりに、強い土地は入る前に見て分かるようにする | `player_scaled_sites` ＝ 0箇所 |
| **AP-27 自由順路の難度の壁** | 負けた理由が『下手』か『早すぎた』かを区別できないと、学びようが無い。無謀と未熟が同じ死に方になり、理由の分かる死という柱が崩れる | エルデンリング：ケイリッドは早くから行けるが、敵が桁違いに強いとされる〔[評](https://screenrant.com/elden-ring-lands-between-region-ranked-hardest-easiest)〕<br>エルデンリング：地域を訪ねる順番はある程度自由にし、大ボスを必須の関門にすることも抑えたと宮崎氏が説明〔[本](https://www.famitsu.com/news/202202/25252631.html)〕 | 危険度が二段上がる境目には、必ず見て分かる警告を置く（積み上がった先人の武具、鐘の音色、逃げてくる敵）。逃げれば助かる距離から見せる | `unwarned_level_jump` ＝ 0箇所 ＊ |
| **AP-28 寄り道で骨抜き** | 世界を愛した人が、一番の見せ場を一番つまらない形で受け取る。寄り道が損だと学ぶと、次の周は寄り道しなくなる | エルデンリング：中身が豊富なため後半の多くを力押しで通れたという評〔[評](https://www.backloggd.com/reviews/everyone/year/recent:asc/elden-ring/)〕<br>エルデンリング DLC：本編で得た強さとは別の成長軸を足し、先に探索してから挑む自由を保ったと説明〔[要](https://sg.news.yahoo.com/elden-ring-director-says-shadow-213134518.html)〕 | 寄り道の褒美は、数字より手数（技・道・人）を増やす。攻撃力と体力に効く褒美は合計に上限を設ける | `optional_power_lead` ≦ 1.35倍 ＊ |
| **AP-29 終盤の数値膨張** | 二撃で死ぬと、相手を読む時間が無く、受ける・下がる・耐えるという選択肢が全部消える。残るのは覚え込みだけになる | エルデンリング：体力を十分に上げた高レベルでも、山嶺の敵に二撃ほどで倒されたという記事〔[評](https://www.gamegrin.com/articles/why-i-nearly-quit-elden-ring/?os=24)〕 | 土地が進むほど、数字でなく敵の組み合わせ・足場・潮で難しくする。雑兵の一撃は、その時の体力の三割五分まで | `normal_hit_fraction` ≦ 0.35 ＊ |
| **AP-30 偽の選択** | 選ぶ手間は、違いがあると思うから払われる。同じだと分かると、以後の選択は全部『どちらでもよい』になる | Far Cry 2：見張り場を潰しても、その場の外は何も変わらないという論考〔[評](https://cinemablend.com/games/Editorial-Why-Open-World-Games-Miss-Point-13619.html)〕 | 地域には二つ以上の入り方があり、片方は潮によって開閉する。入り方で最初に会う敵と人が変わる。会話の選択は、後で世界に跡が残るものだけ出す | `region_entry_count` ≧ 2本 |
| **AP-31 導入の渋滞** | 買った理由は広い世界なのに、最初に味わうのは一本道。期待と逆の体験が第一印象になる。スマホでは最初の一回で離れる | Rise of the Ronin：横浜編の冒頭で必須の場面と説明が『渋滞』し、開かれた感じがしなかったため、先に自由に探れる区域を置く構成へ変えた〔[本](https://www.4gamer.net/games/657/G065716/20250729055/)〕<br>Apple の指針：説明は前置きにせず、遊びながら教えるよう勧める〔[本](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)〕 | 浜で目を覚まして5分以内に、二つの道が見える最初の分かれ目に立つ。説明は置かず、その場の地形と最初の敵で教える | `first_choice_seconds` ≦ 300秒 |

### 物語・応答

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-32 急げという話と寄り道** | 物語を信じる人ほど寄り道に罪悪感を覚え、寄り道する人ほど物語を信じなくなる。どちらを選んでも、もう片方が壊れる | オープンワールド全般：この形式の語りは、一番の長所である自由と噛み合っていない、と題する論考〔[評](https://www.gamespot.com/articles/open-world-games-storytelling-doesnt-gel-with-their-best-features/1100-6521462/)〕<br>オープンワールド全般：自由と筋立ての両立は大きな設計課題とされる〔[本](https://en.wikipedia.org/wiki/Open_world)〕 | 世界はもう沈み終わっている。急ぐ理由を置かない。潮が動くのは、遊び手が鐘を打った時だけ。寄り道そのものが葬いで、本筋の一部になる | 人が確認：本筋の台詞・文に『急げ』『間に合わない』が無い。止まっていても世界が悪化しない |
| **AP-33 不透明な頼まれ事** | 謎は、手掛かりがあるから謎になる。手掛かりが無ければ運になる。運で外れる筋は、攻略記事を読む人だけのものになり、物語が作品の外に出る | エルデンリング：地図に人物の印を足す更新は応急処置で、回りくどい筋の作りが本当の問題だという論考〔[評](https://www.pcgamer.com/elden-rings-npc-quest-markers-are-just-a-band-aid)〕<br>エルデンリング DLC：一部の人物の筋が追いにくいという評が載っている〔[本](https://en.wikipedia.org/wiki/Elden_Ring)〕 | 人物は去る前に、次の土地の『見えるもの』を必ず口にする。聞いた言葉は休み場の帳面にそのまま残る。印は付けない | `quest_step_clue_share` ＝ 1 ＊ |
| **AP-34 反応しない世界** | 働きかけに返事が無いと、世界は舞台でなく的になる。良いことをした証拠が残らず、やったかどうかすら思い出せない | Far Cry 2：関所の敵が際限なく戻ることへの不満が知られ、続編で止められた〔[要](https://gamerant.com/far-cry-3-fixing-far-cry-2-issues/)〕<br>Far Cry 2：見張り場を潰しても波及が無く、結果の無い自由だという論考〔[評](https://cinemablend.com/games/Editorial-Why-Open-World-Games-Miss-Point-13619.html)〕 | 大きな場所は、終えると姿が変わる（灯がともる、人が戻る、海に沈む）。敵が戻るのは遊び手が休んだ時だけ | `after_state_share` ＝ 1 ＊ |
| **AP-35 寄る理由の無い場所** | 人は物でなく、問いを見に行く。何があったのかという問いが無い場所は、褒美の額だけで判断される | Ghost of Yōtei：試遊で世界を歩き回ってもらえず、物語から場所を作り直して解決したと紹介されている〔[要](https://www.thumbsticks.com/how-ghost-of-yotei-got-a-good-old-dose-of-narrative-design)〕<br>GTA系の元設計者の講演：『遊び手は探索しない』を、広い世界のよくある問題の筆頭に挙げた〔[要](https://pcgamer.com/games/action/players-dont-explore-former-grand-theft-auto-6-and-red-dead-online-designer-lays-out-the-perils-of-open-world-fatigue)〕 | 置く場所には必ず一行を書く。『誰が・何を守ろうとして・どう沈んだか』。その一行が、敵の並びと拾い物と地形に出ているか確かめる | `site_story_unique` ＝ 1 |

### 戦う場所

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-37 巨体とカメラ** | 避けるには予備動作が見えなければならない。映らない攻撃で死ぬと理由が分からない。小さな画面では、引けば今度は敵が小さくて読めない | エルデンリング：火の巨人は、カメラのせいで苦しい戦いだという声〔[評](https://steamcommunity.com/app/1245620/discussions/0/4343240316590718994)〕<br>エルデンリング DLC：飛び回るボスに視点が追いつかないという評〔[評](https://exputer.com/exputer/shadow-of-the-erdtree-frustrating-elden-ring-boss/)〕 | 巨体は地面で戦わせない。潮を上げて胸の高さで戦う、鐘楼の段から打つ、のように『同じ高さ』で向き合わせる。予備動作は必ず画面に入る部位で出す | `arena_height_ratio` ≧ 2倍 ＊ |
| **AP-38 終わりの見えない連撃** | 避け続けた末の隙が短いと、上達しても遊べる時間が増えない。溜めの長さで騙されると、予備動作を信じられなくなり、読むのをやめて勘で転がる | エルデンリング DLC：伸び続ける連撃を欠陥とする投稿を紹介する記事〔[評](https://kotaku.com/elden-ring-shadow-of-erdtree-dlc-boss-difficulty-combos-1851560177)〕<br>エルデンリング：長く溜めてから急に振る攻撃への不満〔[要](https://automaton-media.com/en/news/20220316-10577/)〕 | 連携は三手まで。最後の一手がいちばん大きい隙になる。終わりは姿勢で見せ、1.4秒以上の番を必ず返す。溜めの長さで騙さない | 人が確認：一続きは3手まで。最後の後に1.4秒以上の窓。25秒に1回は2.1秒以上の窓。溜めの長さで騙さない |
| **AP-39 指に余る多勢** | 見回す・狙う・避けるを二本の親指で同時にはできない。負けの理由が判断でなく指の数になり、直しようが無い | Assassin's Creed: Altaïr's Chronicles の比較実験（2010年）：同じ作品で、平均の死亡数は iPhone 3G の仮想ボタンが6.0、物理ボタンの DS が2.4。慣れても差は残った。一作品・画面の大きさ違いの実験〔[要](https://www.csit.carleton.ca/~rteather/pdfs/fp2010.pdf)〕<br>Pascal's Wager：最初のボスの時点で、触る操作が追いつかないという評〔[評](https://pockettactics.com/pascals-wager/review)〕 | 同時に気づくのは2〜4体、同時に襲うのは二体まで。残りは構えて待つ。多勢は、潮で流す・狭い橋に誘うなど地形で捌ける場所だけに置く | `alert_group_max` ≦ 4体（level1 2・level2 3・level3 3・level4 4・level5 4） |

### 見て分かること

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-16 層の描けない地図** | 地図では隣なのに行けない、が続くと、遊び手は地形でなく地図を疑い、最後は探索をやめる | エルデンリング DLC：縦の重なりは見事だが、地図に高さが無く、目的の物がどの層か分からないという指摘〔[評](https://exputer.com/features/shadow-of-the-erdtree-verticality-better-map-system/)〕 | 地図は潮の高低で二枚。重なる場所は層を切り替えられる。いま居る層だけ濃く描く | `stack_layers_max` ≦ 3層 |
| **AP-40 写実が手掛かりを埋める** | 目は差を見る。全部が細かいと差が無く、大事な物を探す労力が増える。困った作り手は最後に黄色い塗料を塗り、世界の嘘が見える | 黄色い塗料の論争：作り込みが増えるほど従来の見せ分けが目立たなくなり、塗った印が没入を壊すと批判された〔[本](https://en.wikipedia.org/wiki/Yellow_paint_debate)〕<br>Apple の指針：文字も画も、背景との対比を保つよう求める〔[本](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)〕 | 見せ分けは塗料でなく、光・動き・世界の理屈で行う。登れる所には必ず藤壺が付き、触れる物には金の継ぎ目がある、と世界全体で一つの約束にする | 人が確認：遊び手5人が、実機の画面で、説明なしに、登れる所と触れる物を8割見つける |
| **AP-41 登れそうで登れない** | 約束の無い斜面は、毎回試すしかない。数回滑り落ちると、遊び手は道だけを歩くようになり、面で作った世界が線になる | Ghost of Yōtei：自由な壁登りの試作は『登れそうなのに登れない』誤解を生み、探索を避ける理由になりうるとして外された〔[本](https://www.4gamer.net/games/840/G084044/20260310041/)〕 | 登れる限界（約51度）の前後の、どちらつかずの角度を道の近くから減らす。登れる縁は形と素材で決める | `ambiguous_slope_share` ≦ 0.1 |
| **AP-42 潮の状態が分からない** | 状態が二つで場所が百なら、頭の中の表は二百行になる。覚えきれないと、変えるたびに総当たりになり、賢さの遊びが根気の遊びになる | 時のオカリナ 水の神殿：青沼氏は後に詫び、「難しいというより煩わしかった」と述べた。3DS版は間取りを変えず、水位を変えられる場所へ導く色の灯りを足した〔[本](https://en.wikipedia.org/wiki/Water_Temple_%28Ocarina_of_Time%29)〕 | どこに居ても、壁の藤壺の線と海の音で今の潮が分かる。鐘を打つ場所からは、変わる場所が必ず一つ以上目の前に見える。地図は二枚で、変わる所だけ色が違う | `bell_effect_visible_share` ≧ 0.9 |

### スマホ

| 番号と型 | なぜ冷めるか | 先例 | 私たちはこうする | 確かめ方 |
|---|---|---|---|---|
| **AP-43 区切りの遠さ** | 電車を降りる時に途中だと、次に開く気が重くなる。買い切りの作品にとって、開かれないことは悪評より怖い | スマホのゲーム全般：2025年の業界集計で、一回の長さの中央は約5〜6分、上位でも約8〜9分（全ジャンルの集計で、買い切りの大作に絞った数字ではない）〔[要](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)〕<br>エルデンリング：逆に、広い野では一回の遊びが短すぎると不満になるとして、回復の補充手段を増やした〔[本](https://www.famitsu.com/news/202202/25252631.html)〕 | 5分ごとに残る進みを一つ（鐘・近道・力）、8分以内に鐘。12〜15分で一章が閉じる。続けたい人は、休まず進むほど回復が増えて得をするので、長くも遊べる | `rest_gap_minutes` ≦ 8分 |
| **AP-44 中断で失う** | 自分のせいでない負けは納得できない。一度失うと、電車では二度と開かれない | Apple の指針：再起動しても前の状態を細かく復元し、続きから始められるように求める〔[本](https://developer.apple.com/design/human-interface-guidelines/launching)〕<br>原神：手動の保存は無く、探索・依頼などの進みは自動で残るという解説（良い例）〔[要](https://www.sportskeeda.com/esports/does-genshin-impact-autosave-progress-all-need-know)〕 | 離れた瞬間に止まり、全部を書き残す。戻ると、止まった絵から三つ数えて再開する。戦いの途中でも同じ | 人が確認：戦闘中・落下中・潮の変化中・保存中の4場面で、着信・切り替え・強制終了をしても、失うのは5秒以内。3秒以内に再開 |
| **AP-45 親指が画面を隠す** | 予備動作は足元と手元に出る。そこに親指があると、見えないまま避けることになる。ボタンを増やすほど隠れ、減らすほど戦いが薄くなる | 仮想操作の研究：仮想の操作部は画面を隠し、遊びの妨げになることがある。二本棒の作りが最も影響を受けるとする〔[要](https://www.csit.carleton.ca/~rteather/pdfs/ec2017.pdf)〕<br>バイオハザード RE:4（iPhone）：触る操作が画面を大きく占め、扱いにくいという評〔[評](https://www.imore.com/gaming/resident-evil-4-iphone-15-pro-max-hands-on-impressions-a-zombie-killing-dream-with-some-minor-drawbacks)〕<br>Apple の指針：よく使うボタンは44pt以上で親指の近く、使わない時は隠し、棒は指を置いた所に出すよう勧める〔[本](https://developer.apple.com/design/human-interface-guidelines/game-controls)〕 | 操作は五つまで。棒は触れた所に出て、離すと消える。敵の予備動作は胸より上で始まる。注視した敵は画面の上半分に来るように視点を置く | 人が確認：横持ちで、左右の親指の円（直径約120pt）と44pt以上のボタンに、注視した敵の胸から上と、足元の予告が重ならない |
| **AP-46 熱で後半が崩れる** | 避ける間合いは体で覚える。途中で画の速さが変わると、覚えた間合いが嘘になり、負けの理由が端末になる | 原神（iPhone 15 Pro Max）：室温25度・高画質の連続試験で、表面温度が48度に達したという計測の報道〔[要](https://www.notebookcheck.net/Severe-Apple-iPhone-15-Pro-Max-thermal-throttling-reported-as-A17-Pro-appears-to-push-surface-temperatures-to-48-C-during-gaming.753143.0.html)〕<br>Apple の指針：熱の状態が serious になったら画面の更新や動きを減らし、critical では仕事を止めるよう求める〔[本](https://developer.apple.com/documentation/xcode/responding-to-power-notifications)〕 | 最高の画質でなく、30分続く画質を基準にする。重い眺めと重い戦いを同じ場所に置かない。熱くなる前に、遠景・草・影の順で静かに落とし、戦いの速さは最後まで守る | 人が確認：室温25度・明るさ半分で30分連続。戦闘中の画の更新が目標値の95%以上を保ち、熱の状態が serious に入らない |
| **AP-47 小さな画面で読めない** | 見えない物は無いのと同じ。遠くの塔で誘う作りは、塔が数点の染みになった時点で働かない | Apple の指針：iOS の文字は標準17pt、最小11pt〔[本](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)〕 | 目印は影絵で分かる形と大きさにする。文字は本文17pt、最小でも13pt。敵は輪郭の光で背景から浮かせる | `landmark_min_angle` ≧ 1.5度 |
| **AP-48 久しぶりに戻ると分からない** | 大きな作品ほど、離れる回数が多い。戻った最初の一分で迷うと、その作品は積まれたままになる | 設計の論考：間をあけた遊び手は、操作・仕組み・筋の三つを忘れると整理している〔[要](https://gamedeveloper.com/design/catch-up-systems-and-what-the-heck-are-those-)〕 | 三日あけて開くと、最後の休み場で目を覚まし、帳面の一頁だけが開く（最後にしたこと・聞いた言葉・見えていた物）。休み場の脇には素振りのできる的がある | 人が確認：7日あけた遊び手が、説明なしに60秒以内に次の行き先を言える |

### 反対意見の記録
それぞれの型には「悪くない」という意見もある。知った上で判断するために残す。**検査や審査を通す理由には使えない。**

| 番号 | 反対意見 |
|---|---|
| AP-01 写し迷宮 | 解析者の一人は同作の再利用を手本として評価している（[出典](https://pcgamer.com/souls-dataminer-shows-why-elden-rings-asset-re-use-is-actually-awesome)）。同じ形式の繰り返しは、上達を測る物差しにもなる |
| AP-02 ボスの使い回し | この規模なら全戦を固有にするのは無理だという擁護がある（[出典](https://screenrant.com/elden-ring-repeated-bosses-dungeons-fights-bad-repetitive/)）。成長を実感させる意図的な再戦（かつて勝てなかった相手が雑兵になる）は有効 |
| AP-03 全土共通の雑兵 | 共通の敵は、上達の物差しと世界の連続性になる、という考え方がある |
| AP-04 終わらない頼まれ事 | 無視すればよいだけだ、という擁護もある（[出典](https://www.inverse.com/article/14519-an-ode-to-preston-garvey-the-minuteman-of-fallout-4-who-deserves-a-defender)） |
| AP-05 同種の連打 | 同じ型をわざと三度見せ、四度目で裏切る仕込みがある |
| AP-06 色違いの風土 | 戦闘の深さが主役の作品では、風景は余白だという考え方がある |
| AP-07 面積先行 | 『ワンダと巨像』の空の土地は、孤独を作る意図的な選択（[出典](https://en.wikipedia.org/wiki/Shadow_of_the_Colossus)） |
| AP-08 終盤の密度崩れ | 終末の地なのだから空で良い、という擁護がある（山嶺についての投稿） |
| AP-09 水増しで長い本筋 | ヴァルハラは長さを批判されながら大きく売れた。長さを価値と感じる客は実在する（[出典](https://en.wikipedia.org/wiki/Assassin%27s_Creed_Valhalla)） |
| AP-10 点の敷き詰め | 短い遊びでは、濃い方が一回の満足を得やすいという見方がある |
| AP-11 塔と消し込み地図 | 塔は身代わりにされただけで、塔と作品の質に相関は無いという反論がある（[出典](https://jboger.substack.com/p/towers)） |
| AP-12 印が世界の代わり | 時間の無い人・地図が苦手な人には印が要る。『迷いやすい人向けの案内』を設定に置き、最初は切っておく |
| AP-13 一本の線になる誘導 | 操作を覚えている間に選ばせると負担になる、という見方がある |
| AP-14 目印が見えない | 迷うこと自体が恐怖や発見になる土地はある（葦の森） |
| AP-15 見逃しが致命的 | 見逃しがあるから、人と話したくなり二周目が生まれる、という見方がある |
| AP-16 層の描けない地図 | 重なりの分からなさが驚きになる、という見方がある |
| AP-17 行った甲斐のない褒美 | 素材も、確実に使うなら褒美になる。DLC で鍛石をまとめて渡すようにした変更は歓迎された（[出典](https://gamesradar.com/games/action-rpg/elden-ring-shadow-of-the-erdtree-makes-one-change-to-weapon-upgrading-thats-so-good-i-want-fromsoftware-to-patch-it-into-the-base-game-immediately)） |
| AP-18 乗り換えの罰 | 一本を選んで育てる愛着が生まれる、という見方がある |
| AP-19 集め物と素材の水増し | コログのように、どこを探しても見つかる小さな当たりは、好奇心への即答として優れている |
| AP-20 空白の移動 | 長い騎行が余韻と緊張を作る作品もある（[出典](https://www.nme.com/features/shadow-of-the-colossus-true-masterstroke-is-alienation-not-immersion-3067962)）。遅さが物語を支えるという擁護もある（[出典](https://windowscentral.com/defense-red-dead-redemption-2s-realism)） |
| AP-21 瞬間移動が地理を消す | 『移動が退屈なのは作品が退屈だから』とする立場（[出典](https://kotaku.com/dragons-dogma-2-hideaki-itsuno-fast-travel-boring-1851188719)）と、遊ぶ時間の短い人への配慮がぶつかる |
| AP-22 乗り物が遭遇を無にする | 馬は、野の戦いの流れを良くしたとも評される（[出典](https://www.pcgamer.com/uk/elden-rings-horse-yay-or-neigh)）。広い土地で速く走る気持ちよさは、それ自体が売り物になる |
| AP-23 変わらない再訪 | 強くなって戻る喜びは、変わらない場所だからこそ測れる |
| AP-24 再挑戦までの長い道 | 道のりの緊張と、頭を冷やす時間には価値がある（同じ評者も認めている） |
| AP-25 待たされる仕掛け | 時計で満ち引きする潮の方が自然で、世界が生きて見える |
| AP-26 すべてが付いてくる | 一部だけを緩く合わせる方式を、寄り道しすぎた人への手当てとして推す意見がある |
| AP-27 自由順路の難度の壁 | 身の丈に合わない土地へ迷い込み、命からがら逃げる体験は、この種の作品の宝でもある、という見方がある |
| AP-28 寄り道で骨抜き | 強くなりすぎる自由は、難しさを自分で調節する安全弁でもある、という見方がある |
| AP-29 終盤の数値膨張 | 体力を上げるのも自分の選択であり、数字の重さは装備と育成に意味を与える |
| AP-30 偽の選択 | 結果が同じでも、選んだ人の気持ちは本物だという反論がある（[出典](https://www.gameskinny.com/culture/player-choice-in-games-is-better-than-you-think/)） |
| AP-31 導入の渋滞 | 濃い導入が後の自由を引き立てることもある。狭い所から広い所へ出る瞬間は、狭さがあって成り立つ |
| AP-32 急げという話と寄り道 | ずれを逆手に取って、遊び手自身の矛盾を突く語り方もある（[出典](https://en.wikipedia.org/wiki/Ludonarrative_dissonance)） |
| AP-33 不透明な頼まれ事 | 分からなさが人を集め、語り合いを生んだのも事実 |
| AP-34 反応しない世界 | 敵が戻る関所は、終わらない戦いの虚しさを表しているという読みもある（[出典](https://bit-tech.net/features/gaming/pc/10-years-on-far-cry-2/1/)） |
| AP-35 寄る理由の無い場所 | 理由の無い美しい場所が一つ二つあると、世界は作り物に見えなくなる、という見方がある |
| AP-36 二枚目が一枚目の写し | 同じ地図の再利用は怠慢でなく、住人が歴史と向き合う物語に役立ったという擁護がある（[出典](https://digitaltrends.com/gaming/the-legend-of-zelda-tears-of-the-kingdom-review)） |
| AP-37 巨体とカメラ | 見上げる恐ろしさは、脛しか映らないからこそ出る、という見方がある |
| AP-38 終わりの見えない連撃 | 読めない攻撃があるから、勝った時の喜びが大きいという立場もある。難しさは宮崎氏も意図したもの |
| AP-39 指に余る多勢 | 多勢に無勢の絶望は、この種の作品の味でもある |
| AP-40 写実が手掛かりを埋める | 露骨な印にも理がある。無いと遊べなくなる人がいる（[出典](https://en.wikipedia.org/wiki/Yellow_paint_debate)、[出典](https://gamesradar.com/ignore-the-yellow-paint-detractors-visual-cues-are-great-for-games)） |
| AP-41 登れそうで登れない | 滑り落ちるか試す遊びが好きな人もいる |
| AP-42 潮の状態が分からない | 複雑さそのものを愛する人もいる |
| AP-43 区切りの遠さ | この作品を買う人は、短く遊ぶ層とは違う可能性が高い |
| AP-44 中断で失う | いつでも止まると、戦いの緊張は弱まる、という見方がある |
| AP-45 親指が画面を隠す | コントローラーで遊ぶ人もいる |
| AP-46 熱で後半が崩れる | 短く遊ぶ人には、冷えた本体で最高の画を見せる方が得だという見方がある |
| AP-47 小さな画面で読めない | 文字や目印を大きくしすぎると、静かな画が壊れる、という見方がある |
| AP-48 久しぶりに戻ると分からない | 毎日少しずつ遊ぶ人には、あらすじは邪魔になる |
| AP-49 数合わせ | 小さな息抜きの場所にまで中身を求めると疲れる、という見方がある |

---

## 3. エルデンリングの弱点と、並ぶ・超えるための仕事

映像・動き・音・触覚・言葉・量のどの項目からも逃げない（オーナーの指示）。相手の数と私たちの現在の数は `docs/14-parity.md` に毎回そのまま出す。この表は、相手の弱点を指摘して安心するためのものではなく、**同じ土俵で並び、その上で弱点を残さない**ための仕事の一覧。どの行も、まだ達成していない。

| 弱点 | どこまで確かか | 並ぶために要ること | 弱点を残さないためにすること | 確かめ方 |
|---|---|---|---|---|
| **終盤が薄い** | 巨人たちの山嶺は地図上で11km²超、うち探索できるのは15%未満という計測がある〔[本](https://note.com/neverawakeman/n/n155ef12b66ed)〕。中身が乏しいというのは遊び手の声で、終末らしいという反論もある〔[評](https://steamcommunity.com/app/1245620/discussions/0/5706632550005649271)〕 | 全土で歩ける15km²以上 | 終盤の拠点と迷宮の密度を序盤以上にする。最後の地から先に作る | AP-08 |
| **ボスの使い回し** | 不満は多い〔[評](https://screenrant.com/elden-ring-repeated-bosses-dungeons-fights-bad-repetitive/)〕。「約150戦のうち固有が約105」という個人の集計〔[評](https://steamcommunity.com/app/1245620/discussions/0/3821910883995070034)〕だけで、総数も[165](https://tech4gamers.com/fromsoftware-biggest-problem-shadow-of-the-erdtree)〜[238](https://eldenring.wiki.gg/wiki/Bosses)と資料で食い違う〔要〕 | 名のあるボス166、固有の設計113 | ボス戦の85%以上を固有の相手にする | AP-02 |
| **小迷宮の写し** | 掲示板の不満〔[評](https://steamcommunity.com/app/1245620/discussions/0/3183486955461681051/)〕。部品の再利用を手本とする評価もある〔[評](https://pcgamer.com/souls-dataminer-shows-why-elden-rings-asset-re-use-is-actually-awesome)〕 | 迷宮70（大迷宮7を含む） | 仕掛けの重複ゼロ。70すべてに固有の考え | AP-01 |
| **苦労と褒美が合わない** | 「迷宮の褒美が鍛石だけ」という評〔[評](https://exputer.com/features/shadow-of-the-erdtree-world-exaggerated/)〕。拡張版で鍛石をまとめて渡すようにした点は好評〔[評](https://gamesradar.com/games/action-rpg/elden-ring-shadow-of-the-erdtree-makes-one-change-to-weapon-upgrading-thats-so-good-i-want-fromsoftware-to-patch-it-into-the-base-game-immediately)〕 | 武器310、防具192、術172、戦技92、護符116 | 大・中の場所のすべてで「できること」が増える。武器を替えても鍛え直さない | AP-17 AP-18 |
| **馬で全部を素通りできる** | 評者の指摘〔[評](https://gamesradar.com/elden-ring-review)、[評](https://pcgamer.com/elden-ring-review)〕。宮崎氏は、霊馬は移動の快適さを重視して作ったと説明〔[本](https://www.famitsu.com/news/202202/25252631.html)〕 | 同じ水準の乗り心地と操作 | 乗った相手に応える敵を全地方に置く。野の敵は道・宝・人を塞ぐ所に置く | AP-22 |
| **順番の自由で難度が壊れる** | ケイリッドの段差は攻略・批評で繰り返し挙がる〔[評](https://screenrant.com/elden-ring-lands-between-region-ranked-hardest-easiest)〕。寄り道で後半が楽になりすぎたという声もある〔[評](https://www.backloggd.com/reviews/everyone/year/recent:asc/elden-ring/)〕 | どの地方へも複数の道から入れる自由 | 段差の前に必ず警告。寄り道の伸びに上限 | AP-27 AP-28 |
| **後半は二撃で死ぬ** | 体力を十分上げても二撃だったという記事〔[評](https://www.gamegrin.com/articles/why-i-nearly-quit-elden-ring/?os=24)〕 | 同じ緊張感と手応え | 雑兵の一撃は体力の35%まで。難しさは組み合わせと足場で作る | AP-29 |
| **人物の筋が追えない** | 発売後に地図の印が足されたが、応急処置だという論考〔[評](https://www.pcgamer.com/elden-rings-npc-quest-markers-are-just-a-band-aid)〕。途切れていた筋の追加もあった〔[要](https://www.gamesradar.com/elden-ring-update-fixes-nepheli-louxs-busted-sidequest)〕 | 物語を持つ人物40以上 | 次の場所の手掛かりが無い段をゼロにする | AP-33 |
| **巨体でカメラが破綻する** | 遊び手の声が多い〔[評](https://steamcommunity.com/app/1245620/discussions/0/4343240316590718994)、[評](https://exputer.com/exputer/shadow-of-the-erdtree-frustrating-elden-ring-boss/)〕。小画面ではもっと悪くなると見る（私たちの推測） | 同じ大きさと迫力の巨体 | どの技の予備動作も、必ず画面に入る。潮と段で同じ高さに立つ | AP-37 |
| **縦に重なると地図が読めない**（拡張版） | 批評〔[評](https://exputer.com/features/shadow-of-the-erdtree-verticality-better-map-system/)〕 | 同じ深さの縦の探索 | 層と潮で切り替わる地図 | AP-16 |
| **連撃が長く、番が来ない** | 評〔[評](https://kotaku.com/elden-ring-shadow-of-erdtree-dlc-boss-difficulty-combos-1851560177)〕、溜めずらしへの不満〔[要](https://automaton-media.com/en/news/20220316-10577/)〕 | 武器種と敵ごとに固有の動き | 連携の後に必ず1.4秒以上の番を返す。溜めの長さで騙さない | AP-38 |
| **そもそも大きすぎる** | 大きさで薄まったという評〔[評](https://www.pcgamer.com/elden-ring-is-too-big)〕 | 同じ広さ | 面のどこでも40秒以内に次がある密度。潮で、歩いた場所を別の場所にする | AP-07 AP-36 |

### 広さの数字について
- 「約15km²」は、海を除き歩ける所だけをなぞった個人の計測（本編13.48km²、測りきれない分を足して約15km²）〔[要](https://www.pcgamer.com/games/rpg/elden-ring-geographer-tests-rigorous-calculation-against-weed-fueled-horse-math-to-determine-the-exact-size-of-the-lands-between/)〕。
- 別の計測は、海と使われていない地下を除いて26.4km²（地下を含め28.5km²）とする〔[本](https://note.com/neverawakeman/n/n155ef12b66ed)〕。よく見る79km²は海を含む全体。
- どちらも個人の計測で、公式の数字は無い。**15km²は「有力な一つの見積もり」で、確定した値ではない。**

---

## 4. いまの世界に当ててみた結果

最初の計測（2026-12-22 23:52 の地形）で四つの問題が見つかり、二つはすぐ直した。下は直した後（23:59 の地形、拠点はほぼ未配置）の値。歩ける所は「傾き1.25以下・水深0.35m以下」で数え、崖の上など実際には行けない所も含む。

| 地方 | 段階 | 歩ける広さ（引き潮） | 満ち潮で残る割合 | 必要な拠点（40/km²、霜嶺60） |
|---|---|---|---|---|
| 白塩の原 | 1 | 3.33km² | 23% | 134 |
| 葦の沈み森 | 2 | 3.39km² | 71% | 136 |
| 黒砂の炉浜 | 2 | 2.89km² | 92% | 116 |
| 段々の王都 | 3 | 2.27km² | 93% | 91 |
| 大裂け目 | 3 | 1.60km² | 67% | 64 |
| 霜鳴きの嶺 | 4 | 2.04km²（直す前は4.10） | 97% | 123 |
| 合計 | | 15.5km² | 71% | 約660 |

1. **形は直した：最後の地がいちばん広かった。** 霜嶺を4.10km²から2.04km²にした。終盤の密度そのものは、拠点を置いて測るまで未達。
2. **半分直した：予告なしの段差。** 段階を4つに詰めて減ったが、白塩→王都（1→3）、葦の森→霜嶺（2→4）、炉浜→霜嶺（2→4）が残る。境目に警告が要る（AP-27）。
3. **残っている：潮が効いているのは半分だけ。** 王都・炉浜・霜嶺は、満ち潮でも9割以上がそのまま歩ける（AP-36）。水路・地下・凍った入り江などで効かせる必要がある。
4. **未達：拠点の数。** 広さは15.5km²で目標の15に届いたが、縮めた霜嶺を含む値。約660の拠点に対して、置けた数は `build/audit.md` に毎回出る。

最新の結果は `python tools/audit_world.py` が `build/audit.md` に書く。

---

## 5. 機械の検査と、足した欄

`tools/audit_world.py` が機械で測る51項目をすべて計算する。残り8個は人が見る。測れない項目は「測定不能」と出し、合格には数えない。

密度の関門（docs/17）は、結果の一番上に地方ごとの合否表で出る。一つでも外れた地方は未完成。

地方ファイルに足す欄（型は docs/10 の「追加の欄」）：`foes[].named` と `name`・`required`・`clues`・`after`・`warn`・`rules`・`bell.warp`。ほかに `design/foes.json`（敵の一撃と背丈）と `design/quests.json`（人物の筋）が要る。

拠点の大きさは kind で読み替える：大＝legacy・boss、中＝dungeon・field・bell、小＝camp・vista・npc・secret。

---

## 6. 正直な限界

- **検査に全部合格しても、面白い保証は無い。** 測れるのは「退屈の条件が無いこと」まで。面白さは人が遊んで確かめるしかない。
- **拠点の数は大きく足りない。** 必要は約660。現在の数と差は `build/audit.md` と `docs/14-parity.md` に出す。
- **敵の種類は、一地方18種（固有10種）の関門に遠い。** いまの数は `build/audit.md` の一番上の表（AP-03）。
- **潮で二枚になる世界は、作る量が増える。** フロム自身が、進行で地図の一部が変わる仕組みを途中で外した可能性があると、解析者が指摘している（公式の確認は無い）〔[要](https://www.pcgamer.com/games/rpg/elden-ring-dataminer-uncovers-unused-alternate-underground-zones-tied-to-cut-cataclysm-system-that-would-have-altered-the-world-map-as-you-progressed)〕。
- **先例の多くは人の感想。** 95件のうち、ページを開いて確かめたのは38件、要約だけが23件、個人や一媒体の評価が34件。不満を言う人の割合や、どの型がどれだけ人を離れさせるかを測った資料は見つからなかった。
- **因果は仮説。** 「なぜ冷めるか」の欄は、先例と設計の論考から組み立てた私たちの説明で、実験で確かめたものではない。印と好奇心の関係を直接調べた研究も見つからなかった。
- **スマホの数字は借り物。** 一回5〜6分という中央値は全ジャンルの業界集計で、買い切りの大作を買う人に絞ったものではない。触る操作が不利だという比較実験は2010年の一作品だけ〔[要](https://www.csit.carleton.ca/~rteather/pdfs/fp2010.pdf)〕。熱・指・文字の合格線は、実機で一度も測っていない。
- **作り手の話も成功談に偏る。** 失敗を詳しく語る講演は少なく、ここに載っていない型はまだあるはず。新しく見つけたら、番号を足して残す。
