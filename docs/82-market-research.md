# 82. 市場調査：戦闘が単純でも長く遊ばれるモバイルゲームは、何で続いているか

2026-12-04。担当：市場調査（コードは触っていない）。
目的：『風切 KAZEKIRI』（iOS 縦画面、弾き中心の 1 対 1、[01](01-decisions.md)・[73](73-core-redesign.md)・[77](77-kaze-redesign.md)・[78](78-slice2.md)）で、戦闘の骨格の次に「没入・やり込み・やりがい・面白み」の方針を決めるための材料。オーナーの言葉「にゃんこ大戦争は戦闘は単純だがやり込み・自由度が多い。ただし一例で引っ張られないで」を受け、ジャンルを横断して**構造**を抜き出す。

この文書は**調査と提案の材料**で、決定ではない。`01-decisions.md` と `03-pillars.md` は書き換えていない。

---

## 0. 結論（先に、率直に）

1. **「戦闘が単純なのに続く」ゲームの継続は、ほぼ必ず戦闘の外の層が作っている。** にゃんこは編成と育成と膨大なステージ、Clash Royale はカード収集とトロフィーの道とシーズン、Pokémon GO は収集と現実の外出、Subway Surfers は「ワールドツアー」の街の入れ替え。戦闘そのもので何百時間も引っ張っているのは、Sekiro・Slay the Spire・リズムゲームのように**戦闘の中に上達の天井が高い**作品の側。風切は後者の側にいる（弾きの精度と読みが核）。**にゃんこ型（戦闘は浅く、外側で自由度を出す）を真似ると、風切の一番の資産（弾きの手触りと読み）と逆向きの力が働く。**
2. **弾き中心の 1 対 1 と相性が良いのは、「強くなる」ではなく「条件を変える」層。** 自分で課す縛り（Slay the Spire の Ascension、Hades の Heat、Sekiro の鬼仏の鐘・不死斬りなし＝「Charmless」）、日替わりの同条件（Daily Climb）、相手側の名簿と組み合わせ、決めの瞬間の共有（短い縦動画）。どれも「腕の差」がそのまま結果に出る。
3. **相性が悪いのは、恒久的な数値強化・スタミナ・ガチャ。** 数値強化は「弾けなくても勝てる」道を作り、柱3（上達は頭の中に残る）と衝突する。スタミナ（にゃんこの統率力、原神の樹脂）は柱6（中断させず、何も要求しない）と衝突し、原神では「毎日の義務」として強い不満の対象になっている（§3.10）。ガチャは柱とも、オーナーの「悪質な射幸性は避けたい」とも合わない。
4. **収益モデル：「途中まで無料、続きを買い切り」（01 で提案中）は、Super Mario Run で転換率が任天堂の期待（二桁％）を下回った前例がある**（約 3〜5%、§2.3）。ただし同作は 2017-01 時点で 60 億円超を上げており、売上として「失敗」ではない。プレミアム（買い切り）は 2025 年に新作数が前年比 +77% と増えており（AppMagic 経由の報道）、Sifu も 2026-10 に iOS で買い切り（約 $7.99〜€8.99）で出た。**買い切りが成り立つ土壌は戻りつつあるが、DL 数の 96% は F2P**（同報道）。
5. **日本市場は「金額は大きいが、DL は減っている」。** Sensor Tower：日本のモバイル IAP は直近 12 か月で約 100 億ドル（約 1.56 兆円、2026-07 まで）、DL は 5.85 億で前年比 −5.4%。収益は RPG 32.8%・ストラテジー 23.8% が上位で、どちらもガチャ・運営型が中心。**風切が戦う場所はその上位ではなく、プレミアム／インディーの棚**だと考えるのが現実的（推測を含む。§2）。
6. **認知の経路は動画が 1 位**（ファミ通モバイルゲーム白書 2026：「動画系サービス、アプリ」26.9%）。縦画面で一拍の決め絵を持つ風切には、**「一戦の決めの瞬間を縦の短尺で切り出す」仕組み**が、作る手間に対して最も効く可能性が高い（効き目は未検証）。
7. **最大の食い違い（率直に）：** 市場で効いている「習熟の見せ方」（スコア、ランク、ランキング、星 3 つ）は、ほぼ全部が**数字か文字**。風切は「画面に残す文字は題名だけ」（01、2026-12-03）と決めている。この決定を守るなら、習熟は**絵と音と世界の変化**で返すしかなく、ランキングは画面の外（Game Center 等）に逃がすことになる。ここはオーナーの判断が要る（§5、§7）。

---

## 1. 調べ方と限界

- 調べた日：**2026-12-04**（以下の出典の取得日はすべてこの日）。
- 道具：Web 検索。**本文を直接開く取得（WebFetch）は、このセッションのネットワーク制限で ascii.jp・pocketgamer.biz・automaton-media.com などに届かなかった。** そのため**数値の多くは、検索エンジンが返した記事の要約・抜粋から読んだ物**で、記事本文を自分の目で確かめていない。出典の URL は付けたが、引用の正確さは「要約経由」という一段弱い確かさであることに注意。
- 作品のゲームの仕組みについては、出典が取れなかった部分を筆者の知識で補った箇所がある。その箇所は **（出典未確認）** と書いた。
- 数値は調査会社の推計（Sensor Tower、AppMagic、Newzoo 等）と会社の公表値が混ざる。測り方が違うので、横に並べて比べない方がよい。

---

## 2. 市場：日本と世界、iOS の価格モデル

### 2.1 日本の規模と傾向

| 項目 | 値 | 出典 |
|---|---|---|
| 国内ゲームコンテンツ市場（全体、2024 年） | 2 兆 3961 億円（前年比 +3.4%） | [S1] gamebiz（ファミ通ゲーム白書 2025） |
| 国内ゲームコンテンツ市場（2025 年） | 約 2.5 兆円（前年比 +8.0%）。世界は 32.1 兆円（+3.5%） | [S2] ASCII（見出しのみ確認） |
| ゲーム人口（2024 年） | 5475.3 万人（微減） | [S1] |
| 日本のモバイル IAP 収益（2024-08〜2025-07） | 約 110 億ドル（報道により 106 億ドル） | [S3] Sensor Tower 2025、[S4] |
| 日本のモバイル IAP 収益（直近 12 か月、2026-07 まで） | 約 100 億ドル（約 1.56 兆円）。前年比 −5.1% とする記事あり。DL 5.85 億（−5.4%）、利用時間 約 167〜170 億時間 | [S5] Sensor Tower 2026、[S6] GameBusiness.jp、[S7] wnhub |
| ジャンル別（同上） | 収益：RPG 32.8%、ストラテジー 23.8%。DL：パズル 37.8% | [S7]（gamesindustry.biz の二次引用） |
| 世界のモバイルゲーム市場（2025 年） | 12 兆 6001 億円（前年比 +1.4%） | [S8] gamebiz（ファミ通モバイルゲーム白書 2026） |
| 遊ぶ頻度と時間（日本、2025 年調査） | 月平均 16.44 日（前年 16.02）。1 日のプレイ時間：平日 1.28 時間、休日 1.69 時間。白書は「コアユーザー化」と分析 | [S8] |
| 新作を知る経路（日本） | 「動画系サービス、アプリ」26.9% が 1 位（2024 年から 1 位）、「ネット上の情報・広告」25.7%。2023 年までは「口コミ」が 1 位 | [S8] |
| iPhone のシェア（メインの OS、MMD 研究所） | 2025-09：iPhone 48.3%／Android 51.4%。2026-08：45.6%／54.1%（対象を 70 代まで広げたので単純比較は不可） | [S9] |
| iOS と Android の収益比 | 「iOS が高額課金層で支出の大半を占める」と Sensor Tower は書くが、**正確な比率は取れなかった** | [S3] |
| 1 年の IAP 首位 | 2025 上期『ポケポケ』、下期『Last War』、2026 年 1〜7 月 eFootball | [S10]、[S11]、[S12] |

**読み取り（推測を含む）**：日本は「遊ぶ人が増えている市場」ではなく、「遊ぶ人が深く遊び、深く払う市場」。上位の収益は IP とガチャと運営型で、新規 IP の買い切りアクションがその棚で戦うのは無理がある。一方で、1 日 1 時間超を遊ぶ層がいて、認知は動画から来る。**「iPhone が日本で多数派」という 01 の前提は、MMD の利用者調査では 2025 年から崩れている**（ただし収益は iOS 優位と Sensor Tower は書く）。

### 2.2 継続率の目安（世界、ジャンル込み）

| 指標 | 中央値 | 上位 10% | 出典 |
|---|---|---|---|
| D1（翌日に戻る割合） | 約 22% | 約 40% | [S13] GameAnalytics（2026 年版の要約） |
| D7 | 約 4% | 約 12% | 同上 |
| D30 | 約 0.7% | 約 4% | 同上 |

**ジャンル別（アクション、ローグライト）の最新値は取れなかった。** プレミアム（買い切り）作品は払った人だけが遊ぶので、この表と比べられない。

### 2.3 iOS の価格モデルの実績

| モデル | 例 | 実績 | 出典 |
|---|---|---|---|
| **買い切り（プレミアム）** | Monument Valley | 2015-01 時点で 244 万本・約 586 万ドル（81.7% が iOS）。後に累計 2500 万ドル超。開発費は 85.2 万ドル（原作のみ）とする記事と 140 万ドル（拡張込み）とする記事あり | [S14] TechCrunch、[S15] PocketGamer.biz、[S16] MacRumors |
| 買い切り | Monument Valley 2 | 初年度 約 350 万本・1040 万ドル | [S17] MCV |
| 買い切り | Slay the Spire（モバイル） | 生涯の推計 1200〜1370 万ドル（推計元で異なる） | [S18] PocketTactics、[S19] detikInet（AppMagic） |
| 買い切り | Dead Cells（モバイル） | 世界で 500 万本超（Playdigious、2023-01）、中国で 6 か月 200 万本 | [S20] TouchArcade、[S21] Pocket Gamer |
| 買い切り | Balatro（モバイル） | 初週 約 100 万ドル。2025 年の推計 DL 310 万・収益 2130 万ドル（AppMagic 経由。Statista の「IAP 900 万ドル超」と食い違う） | [S22] PocketGamer.biz、[S19] |
| 買い切り | Sifu（iOS、2026-10-12） | 価格 €8.99／$7.99 前後（地域差）。家庭用と同じ本編を丸ごと | [S23] iPhone in Canada、[S24] Notebookcheck |
| 買い切りの増加 | 2025 年のプレミアム新作は前年比 +77%（約 750 本）、PC・家庭用からの移植 7→23 本。**ただし DL の 96% は F2P** | [S25] GameDev.net（gamesindustry.biz／AppMagic 経由）、[S19] |
| Apple の姿勢 | App Store の責任者が「今年は去年よりプレミアムの新作が多い」と発言（数は示さず） | [S26] MacRumors（2026-10-20） |
| **無料で始めて、続きを買う（Free to Start）** | Super Mario Run（$9.99 で全解放） | 2017-01：7800 万 DL、60 億円超。支払った割合は約 5%（WSJ）〜約 3%（Newzoo 推計）。任天堂は二桁％を期待し「期待に届かなかった」 | [S27] 9to5Mac、[S28] MCV、[S29] IBTimes |
| 無料＋任意の広告のみ | Vampire Survivors（モバイル） | 広告は完全に任意（死んだ時に見ると復活、2 度目の死で金を一部残す）。「略奪的でない」収益化を受け入れる提携先が見つからず自社で移植。開始後 300 万 DL 超（2023-01）。広告収入は不明 | [S30] PocketGamer.biz、[S31] PC Gamer |
| サブスク（Apple Arcade） | ― | 開発者への支払いの遅れ・減少の匿名の証言（2024）。「長く遊ばれる作品の方が支払いが多く、短い物語作品やプレミアムのインディーは少ない」との報道。Apple は数値を出していない | [S32] MacRumors、[S33] TechRadar |
| サブスク（Netflix Games） | Hades、Monument Valley、Katana ZERO ほか | 2025 年に Netflix が方針を変え、Hades・Monument Valley 三部作など 21 本を外した。Devolver は Katana ZERO などをプレミアムで出し直す意向 | [S34] 9to5Mac、[S35] AOL（Variety） |
| F2P＋化粧品のみ | Sky 星を紡ぐ子どもたち | 通貨（キャンドル）は遊んで集められ、現金でも買える。シーズンパス $19.99 等。開発者は「もっと稼げるが、作品の誠実さを損なう」と発言。プレイヤーからは「毎日ログインしないと取り逃す」不満 | [S36] Wikipedia、[S37] GameDaily、[S38] Steam コミュニティ、[S39] App Store |
| F2P＋ガチャ＋スタミナ | にゃんこ大戦争 | シリーズ累計 1 億 2000 万 DL（2026-10）。ネコ缶（ガチャ通貨）は遊んで・広告で・課金で入る。11 連に 1500 個 | [S40] gamebiz、[S41] Game8 |
| F2P→買い切りへの作り直し | Metal Slug Attack → RELOADED | 2016 年のモバイル F2P を、2024-06 に家庭用・PC で $9.99 の買い切りとして再発売（出撃の時間制限を撤廃、ガチャは「作り直し」）。モバイル版の終了時期は取れなかった | [S42] MobyGames、[S43] Game Developer |

**読み取り**：
- 買い切りのモバイルでの「成功」の桁は、**数百万〜数千万ドル**。F2P の上位（年数億ドル）とは桁が違うが、小さなチームが黒字になる桁ではある（Monument Valley は開発費の 4 倍以上、2015 時点）。
- サブスク（Arcade、Netflix）は**作り手の収入が見えず、方針変更で棚から消える**危険が実際に起きた。
- 「無料で始めて続きを買う」は、任天堂の IP でも転換率は数％。風切が同じモデルなら、**転換率 3〜5% を前提に計画するのが妥当**（推測。新規 IP ならもっと低い可能性がある）。

---

## 3. 作品ごとの構造

各作品について、依頼の 7 軸（①セッション ②自由度 ③進行・収集・解禁 ④習熟の見せ方 ⑤社会性 ⑥収益と継続 ⑦失敗・離脱）で、**取れた事実**と**筆者の読み**を分けて書く。

### 3.1 にゃんこ大戦争（ポノス、2012〜）

- 規模：シリーズ累計 1 億 DL（2025-02）→ 1 億 1000 万（2025-09）→ 1 億 2000 万（2026-10）[S40][S44]。
- ① 1 戦は数分（出典未確認）。**統率力（スタミナ）**：初期上限 100、60 秒で 1 回復。お宝で 30 秒に 1 まで速まり、上限は最大 570 まで上がる。回復はネコ缶・広告視聴でも可 [S41][S45]。
- ② 自由度は**編成**（10 枠のキャラ選び）、進化、本能解放、レベル。相手のステージごとに「この相手にはこのキャラ」が解になる [S46][S47]。
- ③ 日本編・未来編・宇宙編、レジェンドストーリー（全 49 マップとする解説あり）、真レジェンド、狂乱・大狂乱、異次元コロシアム。お宝の収集で統率力など自分の基礎が伸びる [S45][S46][S47]。
- ④ 習熟は「手持ちで勝てた」「無課金でクリアした」が主。戦闘中の操作の巧さ（出す順と時刻）も効くが、**強さの大半はキャラの性能**（筆者の読み）。
- ⑥ ガチャ（11 連＝ネコ缶 1500）。ゴールド会員は 20 日間ネコ缶 30 個のログボ [S41]。
- **構造の要点（筆者の読み）**：戦闘の入力は「いつ・どれを出すか」だけで単純。継続を作っているのは、(a) 相手ステージの**数と癖の多さ**、(b) それに対する**手持ちの組み合わせの解**、(c) 解に必要なキャラを**時間をかけて集める**こと。**「自由度」の正体は、相手の多様さ × 手持ちの組み合わせ**。

### 3.2 Slay the Spire（Mega Crit）

- ② ランごとにカード・レリックを拾ってデッキを組む（ランの中の自由度）。
- ③ キャラ解禁、**Ascension**（1 段ずつ縛りを足す難度の階段。20 段目は第 3 幕でボス 2 体、とする説明があるが、記述が出典で食い違う）[S48]。
- ⑤ **Daily Climb**：全員が同じシード・同じ修飾子（15 種から 3 つ）で 1 日 1 回、スコアを競う [S49][S50]。
- Hades の開発者が「Slay the Spire の Ascension に触発されて Pact of Punishment を作った」と述べている [S51]。
- **要点**：「縛りを自分で足す階段」と「全員同条件の日替わり」は、**数値強化なしで腕の差を見せる**仕組み。

### 3.3 Hades（Supergiant）

- ③ ラン外の恒久強化（鏡、出典未確認）と、物語がランの回数に応じて進む。開発者は「繰り返し遊べることが第一の目標」で、物語が進行に合わせる作りに注力したと述べる [S52]。
- ② **Pact of Punishment（Heat）**：15 の縛り。軽い物は +1、重い物は +2 の熱。熱は武器ごとに記録 [S53]。
- ⑦ 「先の熱に飛ぶと早く終わってしまう、見返りが釣り合わない」とのプレイヤーの不満（非公式）[S54]。
- **要点**：失敗が「物語の次の一場面」になる。負けの痛みを物語で受け止める構造。

### 3.4 Dead Cells（Motion Twin／モバイルは Playdigious）

- ③ ランをまたいで細胞（通貨）で武器・能力を解禁、**ボスセル**（難度の段階）。モバイルでも難度の高さが評価と不満の両方 [S55]。
- 操作：モバイルには「Original」と「**Auto-Hit**」の二つのモード、ボタン配置と大きさの変更 [S55]。
- ⑥ 買い切り、500 万本超 [S20]。
- **要点**：**モバイル向けに「攻撃を自動にする」入口を別に置いた**。腕を問う部分（避け・位置）は残す。風切に置き換えると「斬りは自動、弾きは手で」のような入口の設計にあたる。

### 3.5 Vampire Survivors（poncle）

- ① 1 ランは標準で 30 分（出典未確認）。操作は移動だけ、攻撃は自動。
- ② ランの中で武器と強化を選び、組み合わせで「進化」（出典未確認）。
- ③ 大量の解禁（キャラ、武器、ステージ）と図鑑（出典未確認）。
- ⑥ モバイルは無料、**広告は完全に任意**（復活・金の保持の時だけ）[S30][S31]。全機種で 2700 万人超が遊んだ（2026-04）[S56]。
- ⑦ 大量のクローンがストアに出た [S30]。作者は自分の成功を「運が良かった」と述べ、類似作は何百もの中で目立たねばならないと語る [S57]。
- **要点**：戦闘の入力はほぼゼロ。継続は**「解禁の雨」と「組み合わせの発見」**。風切とは真逆の設計で、そのまま使える部分は少ない。

### 3.6 Balatro（LocalThunk／Playstack）

- ローグライクのデッキ構築。モバイルは初週 約 100 万ドル、2025 年推計で 2130 万ドル（§2.3）[S22][S19]。
- **要点**：単純な規則（ポーカーの役）の上に、**ジョーカーの組み合わせの爆発**。「規則は少なく、組み合わせで深い」（柱 2）の市場での実例。ただし深さの出どころは「選択」で、風切の「反応と読み」とは違う。

### 3.7 Sky 星を紡ぐ子どもたち（thatgamecompany）

- ① 毎日の「キャンドル集め」の巡回（プレイヤーの不満として記録あり）[S38]。
- ③ 精霊から化粧品・動作（エモート）を解禁、シーズン [S36]。
- ⑤ **他人と出会う・手をつなぐ・言葉を交わさずに助け合う**が中心。「無理に社交しなくていい」ゲームとして作られたと開発者インタビュー（Automaton、日本語、2024-09）[S58]。
- ⑥ 化粧品のみの F2P。開発者は「もっと稼げるが、作品の誠実さを損なうので低い方を選ぶ」[S37]。
- ⑦ 「毎日ログインしないと取り逃す」「パスを買っても毎日の巡回が要る」の不満 [S38]。
- **要点**：**静けさと美しさを売る作品でも、毎日の巡回の設計で「義務感」の不満が出る。** 風切の「何も要求しない」（柱 6）にとって反面教師になる部分。

### 3.8 Alto's Adventure／Odyssey（Snowman）

- ① 1 走は数十秒〜数分（出典未確認）。
- ③ **1 段に 3 つの目標**（全 180、3 つずつ出る）。目標は持ち越せない（先に達成しても数えない）ことへの不満が当時のレビューにある。固定か乱数かは出典で食い違う [S59][S60][S61]。作者は Tony Hawk に影響を受け「楽しく前向きな目標」を目指し、他のランゲームの退屈な目標を避けたと語る [S59]。
- ④ トリックの連鎖でスコア、ベストのスコア・距離・コンボを Game Center で競う（Adventure の App Store 記載）。Odyssey はウイングスーツで空中の連鎖を伸ばす [S62]。
- **Zen モード**：スコアも、コインも、ゲームオーバーもない [S62]。
- DL：Android 版が iOS 版より先に 3000 万 DL に達したとの記事 [S63]。3 人のスタジオ [S59]。
- **要点**：**同じ遊びに「腕を測る道」と「何も測らない道」を並べた。** スコアは出すが、出さない遊び方も用意する。風切の「洗練・静けさ」と「やり込み」の両立の、市場で通った前例。

### 3.9 Monument Valley（ustwo games）

- ① 全 10 章、数時間で終わる（出典未確認）。やり込みは無い。
- ⑥ 買い切り＋拡張（Forgotten Shores は本編の 5 人に 1 人が購入）[S16]。
- **要点**：**継続を作らないことを選んだ作品**でも、体験の質で数千万ドル（§2.3）。風切が「短く濃い 1 本」で出す道もありうる、という根拠。

### 3.10 原神（HoYoverse）

- ① 毎日の依頼と**樹脂**（スタミナ）消化。上限・回復の制限が「毎日 15 分の義務」「取り逃しの不安（FOMO）」として批判され、署名運動もあった。運営は上限の引き上げ・週ボスの消費半減などで対応 [S64][S65][S66]。
- **要点**：**スタミナは「遊びすぎを防ぐ」名目でも、毎日の義務と FOMO を生む。** 柱 6 と真っ向から衝突する。

### 3.11 Pokémon GO（Niantic→Scopely）

- 10 周年（2026-07）でアプリストアの累計支出 約 91 億ドル（Web 販売等を除く）。2025 年の収益 10 億ドル超（会社発表、Web ストア込み）。国別の生涯支出は米国 39%、日本 31% [S67][S68]。
- **要点（筆者の読み）**：戦闘は単純。継続は**収集と、現実の場所・季節・イベント（GO Fest）**。日本の比率の高さは注目に値するが、風切に移せる構造は「季節の出来事」程度。

### 3.12 Clash Royale（Supercell）

- ① 1 試合 3 分（報道の見出し）[S69]。「5 秒でも 5 分でも 5 時間でも意味のあるセッションになる」とする分析 [S70]。
- ③ **トロフィーロード**（2019 導入、のぼるほど報酬。2022 年 8000、2025 年 10000 トロフィーへ延長。5000〜8000 で詰まる人が多かったため）[S71][S72][S73]。Pass Royale。
- ⑦ カードのレベル追加・Evolution などで「Pay to Win」と受け取られた。Supercell 自身が「Pay to Win の受け取られ方」を認め、カードのレベルはこれ以上足さないと約束 [S74][S75]。
- **要点**：**1 対 1 の対戦に「お金で数値が上がる」を足すと、腕の勝負が金の勝負に見える。** 1 対 1 の弾きゲームに数値の成長を入れるときの最大の警告。

### 3.13 Subway Surfers（SYBO／Miniclip）

- ③ **ワールドツアー**：舞台の街が定期的に入れ替わる。2025-05 に 200 都市目 [S76]。数十億 DL [S76]。
- **要点（筆者の読み）**：遊びの規則は 12 年ほぼ変えず、**舞台と季節だけを入れ替え続ける**。新しい規則を足さずに「新しさ」を出す、柱 2 と相性のよい運営の型。ただし運営の手間は続く。

### 3.14 リズムゲーム（プロジェクトセカイ ほか）

- ⑤ ランクマッチ：シーズン制の 1 対 1 で腕を競う [S77]。
- ④ フルコンボ・オールパーフェクト、難度の数字（MASTER 最大 36 への表記見直し）[S77][S78]。
- ⑦ 編成の総合力が低いと、MASTER をフルコンボしても C ランクまでのことがある、という攻略記事の説明 [S79]。**腕の結果に、ガチャで得たキャラの数値が混ざる**。
- **要点（筆者の読み）**：リズムゲームは「入力の精度」で何百時間も続く、最も風切に近い構造。**難度の段（譜面の数字）× 精度の段（FC／AP）**の二軸で、上達が誰にでも見える。一方で日本の大手は数値をガチャと結び、腕と金を混ぜている。

### 3.15 Sekiro（フロム・ソフトウェア）

- 難度の設定は無い。代わりに**鬼仏の鐘**（任意で鳴らす恒久の難度上げ、外せる）と、**不死斬りなし相当の「Charmless」**（黒の御守を返す、周回 1 回後から。ガードで削れが入る）[S80][S81]。周回ごとに相手の与ダメージ・体幹ダメージが上がるとする記事 [S82]。
- **要点**：**「自分で難しくする選択」を、ゲームの中の物（鐘・御守）として置いた。** 文字のメニューではなく世界の物で難度を選ぶ。風切の「文字を出さない」とも合う形。

### 3.16 Sifu（Sloclap）

- **年齢の仕組み**：20 歳から始まり、死ぬたびに 1・2・4・8…と年を取る（倒した相手で減らせる）。70 歳を超えると終わり。年を取るほど攻撃が強く体力が低くなる（出典未確認）。経験値で恒久の技を解禁するが、**一部の技は年齢の上限付き**（若いうちしか取れない）[S83][S84]。開発者は「功夫＝練習による習熟」を表したと説明 [S83]。
- 「死の倍率が厳しすぎる」との批判 [S85]。
- 2026-10 に iOS 買い切りで発売（§2.3）。
- **要点**：**失敗を「ラン終了」ではなく「次の挑戦の条件の変化」として返す。** 恒久の解禁はあるが、上達した人ほど得をする形に縛ってある。1 対 1 ではないが、徒手の近接戦闘のやり込みとして最も近い。

### 3.17 Katana ZERO（Askiisoft）

- 2024-05 に Netflix Games で iOS 発売（会員必須）。タッチ操作の評価は高い [S86][S87]。Netflix の方針変更後、Devolver がプレミアムで出し直す意向 [S34]。
- **要点**：**一撃で死ぬ・一撃で倒す・即やり直し**の「短く濃い」作り（出典未確認）。モバイルでも成立した、という事実と、サブスクの棚が消える危険の両方の例。

### 3.18 Metal Slug Attack（SNK）

- 2016 年のモバイル F2P を、2024-06 に $9.99 の買い切りとして家庭用・PC へ。出撃の時間制限を撤廃 [S42][S43]。
- **要点**：**F2P の運営型で出した作品を、運営をやめて「1 本の作品」として残す**流れ。運営型の寿命を考える材料。

### 3.19 失敗・離脱（横断）

| 理由 | 根拠 | 出典 |
|---|---|---|
| 課金の壁（Paywall） | F2P モバイルの離脱の最大の理由（修士論文、2020） | [S88] |
| 不具合・技術的問題 | 米加の調査で 55% 超が「やめる理由」（Statista、2023 Q3） | [S89] |
| 難しすぎる段、オンボーディングの悪さ、進行の釣り合いの悪さ | 業界ブログ・修士論文 | [S88][S90] |
| 毎日の義務・FOMO | 原神の樹脂、Sky の巡回 | [S64][S38] |
| Pay to Win の印象 | Clash Royale | [S74] |
| 新しい中身の枯渇、繰り返しの作業 | 業界ブログ | [S91] |
| 事業の側の失敗 | スマホゲーム事業者の倒産 2026 年 1〜7 月で 10 件（前年通年 3 件） | [S92] |

**注意**：離脱の調査は、売り手の調査・学生論文・ブログが多く、方法が示されていないものが多い（[S88]〜[S91]）。**強い根拠ではない。**

---

## 4. 7 つの軸で横断して抜き出した構造

### ① セッションとループ

| 長さ | 型 | 例 |
|---|---|---|
| 数十秒〜3 分（1 戦） | 1 回の挑戦が短く、負けたらすぐ次 | Clash Royale（3 分）、Alto、Katana ZERO、リズムゲーム（1 曲） |
| 15〜40 分（1 ラン） | 連戦の通し。途中で恒久の何かが進む | Slay the Spire、Hades、Dead Cells、Vampire Survivors（30 分） |
| 1 日 | 日替わり（同条件の挑戦）／スタミナ消化／デイリー任務 | Daily Climb、統率力・樹脂、Sky の巡回 |
| 1 週〜季節 | シーズン、パス、ワールドツアー、イベント | Clash Royale、Subway Surfers、Pokémon GO |

**風切の現状**：1 戦 11〜40 秒、3 戦の通しで約 75 秒（[78] §2、bot の模擬）。**1 戦の長さはリズムゲームの 1 曲と同じ桁で、「ラン」も「日」も「季節」もまだ無い。**

### ② 自由度の作り方

- **手持ちの組み合わせ**（にゃんこの編成、デッキ構築、Vampire Survivors の武器）：自由度の正体は「相手の多様さ × 自分の組み合わせ」。
- **ルートの分岐**（Slay the Spire の地図、Hades の部屋の報酬の選択）。
- **自分で課す縛り**（Ascension、Heat、鬼仏の鐘、Charmless）：「何を持つか」ではなく「何を捨てるか」の自由。
- **遊び方そのものの選択**（Alto の Zen とスコア、Dead Cells の Auto-Hit）。

### ③ 進行・収集・解禁

- 恒久の数値強化（にゃんこ、Dead Cells、Hades の鏡、Sifu の技）——入口を下げるが、腕の意味を薄める。
- 横への解禁（新しいキャラ・武器・ステージ、数値は上がらない）——多様さを増やす。
- 図鑑・収集（Vampire Survivors、Pokémon GO）。
- 物語の進行（Hades）。

### ④ 習熟の見せ方

| 見せ方 | 例 | 文字・数字を使うか |
|---|---|---|
| スコア・ランク・FC／AP | リズムゲーム、Alto | 使う |
| 難度の段の数字 | Ascension 20、Heat 32 | 使う |
| 年齢（失敗の数が体に出る） | Sifu | 数字も出すが、**顔と体に出る** |
| 世界の物（鐘、御守） | Sekiro | 使わない（物を持つ／持たない） |
| 物語の反応 | Hades | 台詞（文字） |

**ここが風切にとっての難所**。市場の大多数は数字で習熟を見せる。風切は文字を出さない。**Sifu の「年齢が顔に出る」と Sekiro の「世界の物で難度を選ぶ」が、文字なしで習熟と挑戦を見せる数少ない前例。**

### ⑤ 社会性

- ランキング（Game Center、Daily Climb）、1 対 1 の対戦（Clash Royale、プロセカ）、言葉を使わない共在（Sky）、出会いと場所（Pokémon GO）。
- **共有（動画）**：日本では動画が認知の 1 位（§2.1）。風切は縦画面で、決めの一拍が絵になる。

### ⑥ 収益と継続

- **継続と収益が結びつくほど、継続は「義務」に寄る**（スタミナ、デイリー、パス）。Sky や原神の不満はここから出ている。
- **継続と収益を切り離した作品**（Monument Valley、Slay the Spire、Balatro、Sifu、Vampire Survivors の任意広告）は、継続を「遊びたいから遊ぶ」に保てる代わりに、収益の上限が低い。
- オーナーの「面白さを追求」「多くの遊び手」「悪質な射幸性は避けたい」は、後者と合う。

### ⑦ 失敗例・離脱

§3.19。風切に関係が深いのは「難しすぎる段（詰まり）」「オンボーディング」「毎日の義務」「Pay to Win の印象」「中身の枯渇」。

---

## 5. 風切の柱と、市場の型の食い違い

| 市場で効いている型 | 風切の柱・決定 | 食い違い |
|---|---|---|
| スコア・ランク・星 3 つで習熟を見せる | 画面に文字を出さない（01、2026-12-03）、柱 3「上達は頭の中」 | **強い。** 数字なしで習熟を返す方法が要る |
| 恒久の数値強化で入口を下げる | 柱 3、柱 4（負けは読みの違い） | **強い。** 恒久強化は使わないか、横への解禁に限る |
| スタミナ・デイリー・パス | 柱 6「中断させず、何も要求しない」 | **強い。** 採らない |
| ガチャ | オーナー「悪質な射幸性は避けたい」 | **強い。** 採らない |
| 運営型の定期追加（季節、街の入れ替え） | 柱 2（組み合わせで新しさ） | **弱い。** 規則を足さず舞台と相手を入れ替えるなら合う。運営の手間の問題 |
| 日替わり・ランキング | 柱 6（要求しない）、文字なし | **中。** 連続日数の報酬を付けなければ「要求」にはならない。順位の表示は画面外（Game Center）に逃がせる |
| 自分で課す縛り | 柱 2・3・4 | **ほぼ無い。** 世界の物として置けば文字も要らない |
| 「途中まで無料、続きを買い切り」（01 で提案中） | ― | 転換率 3〜5% の前例（Super Mario Run）。計画の前提に置くべき |

---

## 6. 風切に当てはめられる構造パターン（12 個）

評価の記号：**◎ 相性が良い／○ 良い／△ 条件付き／✕ 悪い**（「弾き中心の 1 対 1 戦闘」との相性）。コストは筆者の見積もりで、測った物ではない。

### P1. 自分で課す縛りの階段（Ascension／Heat／鬼仏の鐘・Charmless 型）　**◎**

- **中身**：勝った後に、世界の物（例：刀の鍔を外す、面を外す、風を向かい風にする）を選ぶと条件が厳しくなる。弾きの窓が狭まる、受けで削れが入る、相手の予兆が短くなる、など。段は重ねられる。
- **効果**：入口の易しさを守ったまま、上手い人の天井を上げる（[73] 原理 05・23 の「易しい解き方と難しい解き方を並べる」と同じ向き）。数値強化なしで「やりがい」を作れる。Hades・Slay the Spire・Sekiro で実績。
- **コスト**：小〜中。既存の `?tune` の数値（窓、予兆の長さ、被害）を段ごとに変えるだけで作れる見込み（推測）。縛りの「見た目の物」の絵は要る。
- **リスク**：段が数字でないと、自分が何段にいるか分からない（文字なしの問題）。Heat のように「飛ばすと得が無い」不満 [S54]。
- **相性の理由**：弾きは「窓の狭さ」と「読みの速さ」という調整のつまみを元から持っている。**縛りが、核の腕の部分にそのまま効く。**

### P2. 相手の名簿と組み合わせ（にゃんこの「相手の多様さ」側だけを取る）　**◎**

- **中身**：にゃんこの自由度の半分は「相手ステージの多様さ」。風切は 1 対 1 なので、**相手の流派（戦術の重み・技の家族・固有の法則一つ）を増やし、組み合わせる**（[35](35-game-design.md) の流派、[37](37-enemy-roster.md) の名簿、[30](30-behavior-engine.md) の行動エンジンが既にこの形）。
- **効果**：柱 2 そのまま。新しい規則を足さずに、新しい「読み」を作る。
- **コスト**：中〜大。相手の数だけ絵と動きと調整が要る。名簿の作り方次第。
- **リスク**：相手の違いが「見た目だけ」だと単調（[43](43-monotony-and-structure.md) の指摘）。読み方が変わらない相手を増やしても意味がない。
- **相性の理由**：1 対 1 は相手が 1 人なので、**相手の個性がそのまま遊びの個性**になる。最も素直に効く層。

### P3. 自分側の「流儀」は横への選択だけ（数値でなく、危険と見返りの形を変える）　**△**

- **中身**：にゃんこの「編成」に当たる自由度を、自分側に少しだけ置く。例：刀 2〜3 種で「弾きの窓は狭いが、弾いた後の差が長い」「窓は広いが反撃が浅い」のような**取引**。数値の総量は同じ。
- **効果**：遊び方の好みを表現でき、「この相手にはこの刀」という解を探す楽しさ（にゃんこの編成の楽しさの縮小版）。
- **コスト**：中。調整の組み合わせが増える。
- **リスク**：選択の正解が一つに決まると、選択は消える。数値の上下に見えた瞬間に Pay to Win／強化と同じ問題になる。**核（弾き）を薄める方向に効く恐れ。** 操作が増えるなら [73] 原理 05 に反する。
- **相性の理由**：1 対 1 の弾きは「同じ道具での読み合い」が気持ちよさの中心で、道具が変わると読みの前提が揺れる。**入れるなら 2〜3 種、解禁は進行の後半**が無難（推測）。

### P4. 恒久の数値強化（Dead Cells・Hades の鏡・にゃんこの育成型）　**✕**

- **中身**：負けても何かが溜まり、体力・攻撃・窓が恒久に伸びる。
- **効果**：入口が下がる。「負けても無駄にならない」感覚。
- **コスト**：小（数値を足すだけ）。
- **リスク**：**弾けなくても勝てる道ができる**。柱 3・4 と衝突（[35] で既に指摘済み）。Clash Royale の Pay to Win 批判は、これを課金と結んだ結果 [S74]。
- **相性の理由**：弾きのゲームの勝ちは「読めた・合わせた」の証明でなければならない。数値で勝てるなら証明にならない。**入口を下げたいなら、救済（受け、促し、[73] §2-9）か、Dead Cells の Auto-Hit のような「別の入口のモード」で下げる方が筋がよい。**

### P5. 失敗が条件を変える（Sifu の年齢型）　**○**

- **中身**：負けると次の挑戦の条件が変わり、それが**見た目に出る**（例：刀が欠ける、板がすり減る、髪が乱れる、夜が深くなる）。取り返す方法もある。
- **効果**：文字なしで「今どれだけ危ないか」「どれだけ上手く進めているか」が分かる。負けが単なるやり直しではなく、通しの物語になる。
- **コスト**：中。見た目の変化の絵と、条件の調整。
- **リスク**：Sifu の「倍率が厳しすぎる」批判 [S85]。柱 4（やり直しは一瞬）と、取り返しの重さの釣り合いが難しい。
- **相性の理由**：一戦が短い（11〜40 秒）ので、通しの中で「失敗の蓄積」を見せる層があると、短い戦いが連なって意味を持つ。

### P6. 習熟を世界の変化で返す（文字なしのスコア）　**◎**

- **中身**：スコアや星の代わりに、**勝ち方の質が世界に残る**。例：一拍で決めた数だけ街の灯が増える、完璧に弾き切った相手は面が割れて残る、「負けなし」で抜けた通しは夜明けの色が変わる。Alto の「スコアを出さない Zen」と、Sekiro の「物で難度を表す」の間。
- **効果**：柱 3・洗練を守ったまま、④習熟の見せ方を作れる。**市場の大半が数字で返すところを、絵で返すのは差別化にもなる**（推測）。
- **コスト**：中。演出の設計と絵。
- **リスク**：数字に比べて**読み取りにくい**。「上手くなったか分からない」と感じさせる恐れ。人で試さないと分からない。
- **相性の理由**：弾きの成否は既に色と火花で返している（白・青白・黄の決まり）。それを一戦の外へ延ばすだけ。

### P7. 決めの瞬間の自動切り出しと共有（縦の短尺）　**◎**

- **中身**：一拍・とどめ・止め絵の瞬間を、数秒の縦動画として自動で残し、共有できるようにする（iOS の画面収録・共有の仕組みを使う。具体の API は未確認）。
- **効果**：日本の認知経路の 1 位が動画（26.9%）[S8]。縦画面で決め絵がある風切は、**画が広告そのものになる**。⑤社会性を、対戦やランキング無しで作れる。
- **コスト**：小〜中（推測）。
- **リスク**：共有を促す文字・ボタンが画面を汚す。共有を「要求」すると柱 6 に反する。
- **相性の理由**：弾き→一拍→擦れ違いのとどめ、は数秒の中に起承転結がある。短尺向き。

### P8. 日替わりの同条件（Daily Climb 型）　**○**

- **中身**：毎日、全員が同じ相手・同じ縛りの一戦（または通し）に挑める。結果は画面外（Game Center）で比べる。**連続日数の報酬は付けない。**
- **効果**：①セッションに「1 日」の単位ができる。毎日違う「問い」を、規則を足さずに作れる（柱 2）。
- **コスト**：小〜中。シード固定の相手生成と、Game Center の連携（オフラインでも遊べる形にするなら日付で生成）。
- **リスク**：「毎日やらねば」の義務感（Sky・原神の不満の型）。報酬を付けると要求になる。
- **相性の理由**：1 対 1 は条件を揃えやすく、腕の比較が公平。

### P9. 一段ごとの小さな目標（Alto の 3 つの目標型）　**△**

- **中身**：段ごとに 3 つの「やってみたいこと」（例：受けを使わずに勝つ、一拍で決める、斬らずに崩す）。
- **効果**：遊び方の幅を自然に教える（[73] §2-7 の深さの層を、目標として順に見せる）。Alto では「前向きな目標」として作られた [S59]。
- **コスト**：小。
- **リスク**：**目標は文字で書くのが普通**。文字なしで目標を示すのは難しい。持ち越せない仕様への不満 [S60]。
- **相性の理由**：目標の中身が「弾きの使い方」なら核を深める。ただし文字の決定と衝突するので △。絵の記号で示せるかが鍵。

### P10. 舞台と相手の定期の入れ替え（Subway Surfers のワールドツアー型）　**○**

- **中身**：規則は変えず、街（舞台）と相手を季節ごとに入れ替える。
- **効果**：③の新しさを、規則を足さずに作る。帰ってくる理由になる。
- **コスト**：**大（継続的）**。小さなチームには運営の手間が重い。
- **リスク**：買い切りとの相性（追加を有料にするか、無料で配るか）。運営が止まった時の扱い（Metal Slug Attack の例）。
- **相性の理由**：1 対 1 は「新しい相手 1 人」が「新しい遊び」になるので、追加 1 回あたりの効きは大きい。

### P11. 連戦の通しとエンドレス（ローグライトの「ラン」型、数値強化なし）　**○**

- **中身**：数戦の通し（今の 3 戦の延長）を「ラン」にし、相手の組み合わせが毎回変わる。強化ではなく、P1 の縛りや P5 の条件の変化で通しに起伏をつける（[35] の「白峰を登る」、[44] の雲上の回廊と同じ方向）。
- **効果**：①に「1 ラン（5〜15 分）」の単位ができる。柱 5「1 回の遊びは数分」と合う。
- **コスト**：中。
- **リスク**：ローグライトの面白さの多くは「拾う強化」から来ており、それを抜くと単調になる恐れ（[35] で既に指摘）。代わりの起伏が要る。
- **相性の理由**：一戦が短いので、連ねる器が要る。

### P12. 収益の形：買い切り（体験版つき）＋任意の化粧品、ガチャ・スタミナ・広告の強制は無し　**○**

- **中身**：無料で最初の数戦（または 1 日 1 回の Daily）を遊べ、続きは買い切り。化粧品（板の柄、刀の拵え、手ぬぐいの色）は任意で、遊びの数値に触れない。広告は入れないか、入れるなら Vampire Survivors のように完全に任意。
- **効果**：オーナーの方針（面白さの追求、多くの遊び手、射幸性を避ける）と柱に合う。Monument Valley・Slay the Spire・Sifu の前例。
- **コスト**：小。
- **リスク**：**転換率 3〜5%（Super Mario Run）を前提にする必要**。新規 IP では DL そのものが集まらない恐れ。化粧品は「毎日の巡回」と結ぶと Sky の不満の型になる。
- **相性の理由**：戦いの数値に一切触れないので、1 対 1 の公平さを壊さない。

### 参考：採らない方がよいもの

| 型 | 理由 |
|---|---|
| ガチャ | 射幸性。1 対 1 の公平さを壊す（Clash Royale、プロセカの総合力） |
| スタミナ | 柱 6 と衝突。原神の批判 |
| 連続ログインの報酬・取り逃しの限定品 | FOMO。Sky・原神の不満 |
| リアルタイム対人の 1 対 1 | 弾きは時刻の判定が命で、通信の遅延の影響を受ける（推測。検証していない）。作る手間も大きい |

---

## 7. オーナーに判断してほしいこと（調査から出た問い）

1. **「画面に文字を出さない」を、やり込みの層でも守るか。** 守るなら P6（世界の変化で返す）と P1（世界の物として縛りを置く）が中心になり、ランキングは Game Center の画面に逃がす。守らないなら、スコア・段の数字が使えて設計は楽になるが、洗練の柱を一部手放す。
2. **継続の主軸をどこに置くか。** (a) 腕の天井（P1・P5・P8、リズムゲーム／Sekiro 型）、(b) 相手の多様さ（P2・P10、にゃんこの相手側・Subway Surfers 型）、(c) 短く濃い 1 本（Monument Valley 型、やり込みは薄くてよい）。筆者の評価では (a)＋(b) の小さめの組み合わせが弾きの核と最も合う。
3. **収益の形。** 「途中まで無料、続きを買い切り」を続けるなら、転換率数％を前提にした計画が要る。

---

## 8. 未確認・取れなかった情報

| 項目 | 状況 |
|---|---|
| 記事本文の直接確認 | ネットワーク制限で ascii.jp・pocketgamer.biz・automaton-media.com などの本文を開けなかった。**多くの数値は検索結果の要約から読んだ** |
| 日本のモバイル市場の円建て規模（ファミ通の国内ゲームアプリ市場） | 取れなかった（白書本体が要る） |
| 日本の iOS と Android の収益比 | 定性的な記述のみ。比率は取れなかった |
| ジャンル別（アクション、ローグライト）の継続率 | 取れなかった |
| 日本でのプレミアム（買い切り）作品の売上の比率・順位 | 取れなかった |
| にゃんこ大戦争のネコ缶の円建て価格、1 戦の平均時間、収益 | 取れなかった |
| Nioh のやり込み（周回、装備の厳選） | 調べていない |
| Genshin の樹脂の 2024 年以降の変更 | 取れなかった |
| Clash Royale の Naavik 分析の本文 | 抜粋しか取れなかった |
| Subway Surfers の公式の DL 数・継続率・更新の周期 | 取れなかった |
| Apple Arcade の支払いの仕組みと金額 | Apple は公表していない。匿名の証言のみ |
| Apple の体験版（無料の非消耗型課金）の現行の規約文 | 2018 年の変更の報道と開発者フォーラムのみ。現行の文言は未確認 |
| App Store のガチャ確率表示の現行の文言、JOGA のガイドライン | 2017 年の変更の報道のみ |
| 年間のスマホゲームのサービス終了の本数 | 集計が見つからなかった |
| 離脱の理由の、方法の示された調査 | 見つからなかった（売り手の調査・学生論文・ブログのみ） |
| iOS の画面収録・短尺共有の具体の API と制約 | 調べていない |
| Vampire Survivors モバイルの広告収入、Metal Slug Attack モバイル版の終了時期 | 取れなかった |
| 風切の 1 戦の長さ（人の指） | [78] の数値は bot の模擬。人の数値は無い |

---

## 出典（取得日はすべて 2026-12-04。※＝検索結果の要約から読み、本文は未確認）

- [S1] ※ gamebiz「24年の国内ゲームコンテンツ市場規模は前年比3.4%増の2兆3961億円」 https://gamebiz.jp/news/410304
- [S2] ※ ASCII「2025年の世界ゲームコンテンツ市場は前年比3.5%増の32.1兆円! 国内…2.5兆円」 https://ascii.jp/elem/000/004/425/4425646/ （見出しのみ）
- [S3] ※ Sensor Tower「State of Japan Gaming 2025」 https://sensortower.com/blog/state-of-japan-gaming-2025
- [S4] ※ GameDevReports「Adjust and Sensor Tower: Japan's mobile…」 https://gamedevreports.substack.com/p/adjust-and-sensor-tower-japans-mobile
- [S5] ※ Sensor Tower「State of Japan Gaming 2026」 https://sensortower.com/blog/state-of-japan-gaming-2026
- [S6] ※ GameBusiness.jp「2026年日本ゲーム市場レポート…1.56兆円」 https://www.gamebusiness.jp/article/2026/09/02/27859.html
- [S7] ※ wnhub「item-52165」 https://wnhub.io/news/analytics/item-52165
- [S8] ※ gamebiz「2025年の世界モバイルゲーム市場、前年比1.4%増の12兆6001億円 アプリの認知経路やプレイ頻度にも変化『ファミ通モバイルゲーム白書2026』」 https://gamebiz.jp/news/422906 、概要 PDF https://www.lab-kadokawa.com/release/pdf/416.pdf
- [S9] ※ Web担当者Forum（MMD研究所）2025-10-28 https://webtan.impress.co.jp/n/2025/10/28/50297 、2026-09-29 https://webtan.impress.co.jp/n/2026/09/29/53331
- [S10] ※ Sensor Tower「2025年上半期 日本」 https://sensortower.com/ja/blog/state-of-mobile-games-2025h1-JP
- [S11] ※ Sensor Tower「2025年下半期 日本」 https://sensortower.com/ja/blog/state-of-mobile-games-2025h2-JP
- [S12] ※ Inven Global「Japan Mobile Game Revenue Surpasses $10 Billion in 2026」 https://www.invenglobal.com/articles/27606/japan-mobile-game-revenue-surpasses-10-billion-in-2026-more-than-double-south-koreas
- [S13] ※ GameDevReports「GameAnalytics: Mobile and PC Game Benchmarks in 2026」 https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game
- [S14] ※ TechCrunch「Monument Valley team reveals the cost and reward…」 https://techcrunch.com/2015/01/15/monument-valley-team-reveals-the-cost-and-reward-of-making-a-hit-ios-game
- [S15] ※ PocketGamer.biz「Monument Valley worldwide revenue climbs to over $25 million」 https://www.pocketgamer.biz/news/68909/monument-valley-worldwide-revenue-climbs-to-over-25-million/
- [S16] ※ MacRumors「Popular 'Monument Valley' Game Earned More Than $5.8M」 https://www.macrumors.com/2015/01/15/monument-valley-ios-sales/
- [S17] ※ MCV「Monument Valley 2 sells 3.5m and brings in $10m revenue over first year」 https://mcvuk.com/business-news/monument-valley-2-sells-3-5m-and-brings-in-10m-revenue-over-first-year/
- [S18] ※ Pocket Tactics「Premium mobile games are on the rise, and Balatro is a driving force」 https://www.pockettactics.com/premium-mobile-games-increase
- [S19] ※ detikInet（AppMagic 引用）https://inet.detik.com/games-news/d-8570993/game-mobile-premium-bangkit-lagi-jumlah-rilis-melonjak-77-pada-2025
- [S20] ※ TouchArcade「Dead Cells mobile sales 5 million」 https://toucharcade.com/2023/01/24/dead-cells-mobile-sales-numbers-ios-android-5-million-playdigious-apple-arcade
- [S21] ※ Pocket Gamer「Dead Cells…two million units in China」 https://www.pocketgamer.com/articles/087356/dead-cells-revolutionary-mobile-port-of-the-roguelite-action-platformer-has-sold-over-two-million-units-in-china/
- [S22] ※ PocketGamer.biz「Balatro approaches $1 million in seven days on mobile」 https://www.pocketgamer.biz/balatro-approaches-1-million-in-seven-days-on-mobile
- [S23] ※ iPhone in Canada「Sifu Arrives on iOS and Android on October 12th」 https://www.iphoneincanada.ca/2026/10/02/sifu-ios-android-october-12th/
- [S24] ※ Notebookcheck「Award-winning Kung Fu game is getting a mobile version」 https://www.notebookcheck.net/Award-winning-Kung-Fu-game-is-getting-a-mobile-version-and-the-PC-version-is-75-off-now.1415983.0.html
- [S25] ※ GameDev.net news 4367 https://gamedev.net/news/4367/
- [S26] ※ MacRumors「Apple's App Store Chief Explains Its Push for Premium Games」2026-10-20 https://macrumors.com/2026/10/20/app-store-chief-explains-premium-games-push
- [S27] ※ 9to5Mac「Super Mario Run revenue conversion」 https://9to5mac.com/2017/01/03/super-mario-run-revenue-conversion/
- [S28] ※ MCV「Super Mario Run did not hit Nintendo expectations」 https://www.mcvuk.com/business/super-mario-run-did-not-hit-nintendo-expectations
- [S29] ※ IBTimes「'Super Mario Run' Sales…Just 5 Percent Are Paying」 https://ibtimes.com/super-mario-run-sales-nintendos-mobile-title-amasses-78-million-downloads-just-5-2484073
- [S30] ※ PocketGamer.biz「Vampire Survivors developer takes new approach to monetisation」 https://www.pocketgamer.biz/vampire-survivors-developer-takes-new-approach-to-monetisation
- [S31] ※ PC Gamer「Vampire Survivors studio says it couldn't find a 'non-predatory' mobile developer」 https://pcgamer.com/vampire-survivors-studio-says-it-couldnt-find-a-non-predatory-mobile-developer-so-it-did-the-job-itself
- [S32] ※ MacRumors「Game Developers Describe 'Smell of Death' Around Apple Arcade」 https://www.macrumors.com/2024/02/26/developers-describe-apple-arcade-smell-of-death
- [S33] ※ TechRadar「Report claims Apple Arcade payments have declined significantly」 https://techradar.com/gaming/report-claims-apple-arcade-payments-have-declined-significantly-leaving-devs-concerned
- [S34] ※ 9to5Mac「Netflix is pulling the plug on 21 indie games」 https://9to5mac.com/2025/06/24/netflix-is-pulling-the-plug-on-21-indie-games/
- [S35] ※ AOL（Variety）「'Hades,' 'Monument Valley' and More Indie Mobile Games Leaving Netflix」 https://www.aol.com/hades-monument-valley-more-indie-193508573.html
- [S36] ※ Wikipedia「Sky: Children of the Light」 https://en.wikipedia.org/wiki/Sky:_Children_of_the_Light
- [S37] ※ GameDaily「The Journey Ahead: Sky is Jenova Chen's Newest Attempt…」 https://www.gamedaily.biz/?p=1403
- [S38] ※ Steam コミュニティ（Sky） https://steamcommunity.com/app/2325290/eventcomments/596267902352566726
- [S39] ※ App Store「Sky: Children of the Light」 https://apps.apple.com/us/app/sky-children-of-the-light/id1462117269
- [S40] ※ gamebiz「ポノス、『にゃんこ大戦争』で1億2000万ダウンロード突破記念イベント第3弾」 https://gamebiz.jp/news/433580
- [S41] ※ Game8「ネコカン(猫缶)の集め方とおすすめの使い道」 https://game8.jp/battlecats/205244
- [S42] ※ MobyGames「Metal Slug Attack Reloaded」 https://mobygames.com/game/235234/metal-slug-attack-reloaded
- [S43] ※ Game Developer「SNK's Tower Defense METAL SLUG ATTACK RELOADED Launches…」 https://www.gamedeveloper.com/press-release/snk-s-tower-defense-metal-slug-attack-reloaded-launches-on-consoles-and-pc
- [S44] ※ 4Gamer（にゃんこ 1億DL、2025-02-10） https://www.4gamer.net/games/193/G019360/20250210010/
- [S45] ※ Game8「統率力回復の裏ワザ」 https://game8.jp/battlecats/205078
- [S46] ※ BlueStacks「レジェンドステージ攻略一覧」 https://www.bluestacks.com/ja/blog/game-guides/the-battle-cats/tbc-legend-stage-strategy-list-ja.html
- [S47] ※ ゲーム乱舞「レジェンドステージの攻略と報酬キャラ」 https://gameranbu.jp/battlecats/22f3b30560a045450c50
- [S48] ※ High Ground Gaming「Slay the Spire Ascension Guide」 https://www.highgroundgaming.com/slay-the-spire-ascension-guide/
- [S49] ※ Kotaku「Slay the Spire's daily challenges keep getting better」 https://kotaku.com/slay-the-spires-daily-challenges-keep-getting-better-1823780588
- [S50] ※ PC Gamer「Slay the Spire deals 'super hard' daily challenge mode」 https://www.pcgamer.com/au/slay-the-spire-deals-super-hard-daily-challenge-mode-in-latest-patch
- [S51] ※ Tom's Guide「Hades exclusive: Supergiant explains why we love (and hate) roguelikes」 https://www.tomsguide.com/features/hades-exclusive-interview-supergiant
- [S52] ※ Amara 字幕「How Hades's Genius Design Keeps You Engaged」 https://amara.org/subtitles/8d0Rd4ibbKQz/en/1/download/How%20Hadess%20Genius%20Design%20Keeps%20You%20Engaged.en.txt
- [S53] ※ Kotaku「Everything you need to know about Hades endgame」 https://kotaku.com/everything-you-need-to-know-about-hades-endgame-1845239105
- [S54] ※ Penny Arcade フォーラム https://forums.penny-arcade.com/discussion/comment/46381276/
- [S55] ※ App Store「Dead Cells」 https://apps.apple.com/gb/app/id1389752090
- [S56] ※ GamesRadar「Vampire Survivors developer working on 15 projects…27 million players」 https://www.gamesradar.com/games/roguelike/vampire-survivors-developer-working-on-15-projects-not-15-games-after-the-hit-roguelike-reached-27-million-players-and-spawned-a-whole-subgenre/
- [S57] ※ GamesRadar「Vampire Survivors creator admits his success was lucky…」 https://gamesradar.com/games/roguelike/vampire-survivors-creator-admits-his-success-was-lucky-amid-a-wave-of-cheap-mobile-knock-offs-for-everyone-else-they-have-to-stand-out-among-the-hundreds
- [S58] ※ AUTOMATON『Sky』開発者インタビュー（2024-09-15） https://automaton-media.com/articles/interviewsjp/20240915-310711/
- [S59] ※ Game Developer「Alto's Adventure case study」 https://gamedeveloper.com/design/alto-s-adventure-case-study 、「Quests in Alto's Adventure」 https://gamedeveloper.com/design/quests-in-alto-s-adventure
- [S60] ※ App Unwrapper「Alto's Adventure review」2015-02-19 https://appunwrapper.com/2015/02/19/altos-adventure-review/
- [S61] ※ Wikipedia「Alto's Adventure」 https://en.wikipedia.com/wiki/Alto%27s_Adventure
- [S62] ※ Wikipedia「Alto's Odyssey」 https://www.wikipedia.org/wiki/Alto%27s_Odyssey 、App Store「Alto's Adventure」 https://apps.apple.com/app/id950812012
- [S63] ※ Red Bull「Alto's Adventure snowboarding game gets a sequel」 https://www.redbull.com/us-en/alto-s-adventure-snowboarding-game-gets-a-sequel
- [S64] ※ Change.org「Genshin Impact - Rework Resin System」 https://www.change.org/p/mihoyo-genshin-impact-rework-resin-system
- [S65] ※ PC Gamer「Genshin Impact changes its troublesome Resin system」 https://www.pcgamer.com/genshin-impact-resin-patch-changes
- [S66] ※ PC Gamer「Genshin Impact's endgame grind is as frustrating as it is unnecessary」 https://pcgamer.com/genshin-impacts-endgame-grind-is-as-frustrating-as-it-is-unnecessary
- [S67] ※ PocketGamer.biz「Pokémon Go celebrates 10th anniversary with over $9bn in revenue」 https://www.pocketgamer.biz/pokemon-go-celebrates-10th-anniversary-with-over-9bn-in-revenue/
- [S68] ※ Outlook Respawn「Pokémon GO crosses $9B in mobile revenue」 https://respawn.outlookindia.com/gaming/gaming-news/pokémon-go-crosses-9b-in-mobile-revenue-at-its-10th-anniversary
- [S69] ※ PocketGamer.biz「Genius: why Clash Royale is for losers」 https://www.pocketgamer.biz/genius-why-clash-royale-is-for-losers
- [S70] ※ Game Developer「Deconstructing Clash Royale」 https://www.gamedeveloper.com/business/deconstructing-clash-royale
- [S71] ※ Supercell「New Update Feature: Enter the Trophy Road」 https://supercell.com/en/games/clashroyale/blog/release-notes/new-update-feature-enter-the-trophy-road
- [S72] ※ Supercell「Summer Update is Here」 https://supercell.com/en/games/clashroyale/blog/release-notes/summer-update-is-here-2
- [S73] ※ Supercell「June Update 2025」 https://supercell.com/en/games/clashroyale/blog/release-notes/june-update-2025/
- [S74] ※ PocketGamer.biz「'We killed Clash Royale': what Supercell learned from failed updates」 https://pocketgamer.biz/we-killed-clash-royale-what-supercell-learned-from-failed-updates/
- [S75] ※ Liquid & Grit「Leveling Systems in the New UA Landscape」 https://liquidandgrit.com/?p=13473
- [S76] ※ Pocket Gamer「Subway Surfers 13th anniversary」 https://www.pocketgamer.com/subway-surfers/13th-anniversary
- [S77] ※ GAME Watch（プロセカ ランクマッチ） https://game.watch.impress.co.jp/docs/news/1353650.html
- [S78] ※ 4Gamer（プロセカ、2023-04-11） https://www.4gamer.net/games/476/G047609/20230411035/
- [S79] ※ AppMedia「プロセカ スコアの上げ方」 https://appmedia.jp/?p=5483044
- [S80] ※ GameSpot「Sekiro Bell Demon How-To Guide」 https://www.gamespot.com/articles/sekiro-bell-demon-how-to-activate-hard-mode/1100-6465860/
- [S81] ※ Fextralife「Kuro's Charm」 https://sekiroshadowsdietwice.wiki.fextralife.com/Kuro's+Charm
- [S82] ※ PCGamesN「Sekiro new game plus changes」 https://www.pcgamesn.com/sekiro-shadows-die-twice/sekiro-new-game-plus-changes
- [S83] ※ PlayStation Blog「Sloclap details Sifu's unique death and aging systems」 https://blog.playstation.com/2021/11/18/how-sifus-death-and-aging-system-functions
- [S84] ※ GamesRadar「How does the Sifu age system work」 https://gamesradar.com/sifu-age-system
- [S85] ※ Laptop Mag「Sifu review」 https://www.laptopmag.com/reviews/sifu-review
- [S86] ※ TouchArcade「Katana ZERO mobile… Netflix Games」 https://toucharcade.com/2024/05/21/katana-zero-mobile-download-android-iphone-netflix-games-release-now-available/
- [S87] ※ TouchArcade「Katana ZERO mobile review」 https://toucharcade.com/2024/05/21/katana-zero-mobile-review-iphone-ipad-controller-gameplay-netflix/
- [S88] ※ Keistinen（Univ. of Vaasa 修士論文、2020） https://osuva.uwasa.fi/bitstream/10024/10942/2/UniVaasa_2020_Keistinen_Sini-Pilvi-PDF.pdf
- [S89] ※ Statista「US/Canada mobile game stop/switch」 https://statista.com/statistics/1483522/us-canada-mobile-game-stop-switch-game
- [S90] ※ Mistplay「Mobile game churn」 https://mistplay.com/resources/mobile-game-churn
- [S91] ※ Udonis「Churn rate」 https://blog.udonis.co/mobile-marketing/mobile-games/churn-rate
- [S92] ※ DIME（スマホゲーム事業者の倒産） https://dime.jp/company_news/detail/?pr=2664586
