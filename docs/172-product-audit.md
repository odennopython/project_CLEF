# 172 商品としての監査：AAA の水準と比べて見劣りする所、足す物（AU、2026-12-14）

オーナーの問い：「AAA タイトルのアプリにどこが見劣りしているか。付けた方がいいのに、なぜやらないのか、という物を付けたい。商品価値を 100% にするために何を足すべきか」。

この文書は監査と調べだけです。コードは触っていません。

- 外の水準：§1。出典は全部 2026-12-14 に開いて、本文を確かめたページです。
- 自分で遊んだ監査：§2。headless の Chromium（swiftshader）で、`tools/qa_lib.js` の指（CDP のタッチ）を使って通しました。画は `docs/shots/au/`。
- 結論の表：§3。

**一行目（統括へ）**：遊びの芯（画・手応え・鍛冶）は商用の水準に近いです。一方で、**店に並べる商品としての「外回り」がほぼ空**です。具体的には、クラウドの引き継ぎ、日本語以外の言語、Game Center、負けの理由の見せ方、技の絵、アクセシビリティの申告がありません。特に「有料の玉鋼を持ったまま機種変更すると消える」ことと「日本語だけ」の 2 つは、出した日に星 1 の口コミの種になります。

---

## 0. 調べ方と限り

- 外部の調査は、Apple の一次資料（App Review Guidelines・HIG・App Store Connect のヘルプ・開発の文書・Apple Design Award のページ）を主にしました。
- この環境からは apps.apple.com・apple.com の Newsroom・消費者庁（caa.go.jp）・各社のサポートの頁・Sensor Tower につながりませんでした。そのため、**個別の作品がその機能を持っているか**の多くは確かめられていません。確かめられなかった所は「推測」「未確認」と書きました。
- 遊んだ監査は headless の描画です。そのため、実機の速さ・熱・音の遅れは測れていません。遊びの時計（`L.tick`）で進めた秒は、実機の壁の時計とずれることがあります。
- 初回の起動の流れは、bot に遊ばせて撮りました。`combat.js` は bot の時に技の教え（skillTeach）を出さない作りです。そのため、**初回の教えが画にどう出るかは、この監査では確かめられていません**。

---

## 1. 外の水準：上位作が「当たり前に」持っている機能

### 1.1 規約で必須の物（無いと審査落ち、または法に触れる）

| 項目 | 中身 | 風切の今 | 出典（見た日 2026-12-14） |
|---|---|---|---|
| ランダムな品の率の表示 | 3.1.1：買う前に、出る種類ごとの率を出す | **ある**（鍛冶場の「提供割合」。段ごと・1 振りごとの率、天井・10 連の条件まで出ている） | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |
| 購入の復元 | 3.1.1：復元できる課金には、復元の仕組みを置く | 玉鋼は消耗型だけなので、復元は要らない（docs/114 §4.4）。**ただし「復活の札」が消耗型か非消耗型かで答えが変わる。統括が確かめること** | 同上 |
| アカウントの削除 | 5.1.1(v)：アカウントを作れるなら、アプリの中で消せるようにする | アカウントが無いので該当しない。**クラウドの引き継ぎを足すと、この要件が付いてくる**（§3 A1） | 同上 |
| 宣伝の通知 | 4.5.4：はっきりした同意を取り、アプリの中で止められるようにする | 通知は無い（柱 6 どおり） | 同上、[HIG Managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications) |
| 追跡の許可（ATT） | 他社のデータと結び付ける追跡には許可が要る。許可と引き換えの報酬は不可（5.1.2(i)） | 外への送信は無い（docs/01 外部への依存）。**広告を入れると、ここと App Privacy の申告が重くなる** | [User privacy and data use](https://developer.apple.com/app-store/user-privacy-and-data-use/) |
| App Privacy の表示と Privacy Manifest | 新しい申請でも更新でも必須。第三者の SDK の分も含める | 部品は申告の空の manifest を持つと調べてある（docs/114 §7） | [App privacy details](https://developer.apple.com/app-store/app-privacy-details/)、[Privacy manifest files](https://developer.apple.com/documentation/bundleresources/privacy-manifest-files) |
| 年齢のレーティング | 正直に答える（2.3.6）。ルートボックスがあると 9+ | docs/114 §7 に案がある。**鍛冶はルートボックスにあたる**ので、それも答えに入れる | [Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions) |
| アクセシビリティの申告（Accessibility Nutrition Labels） | 今は任意。**Apple は将来、申請に必須にすると書いている**。項目は VoiceOver・Voice Control・Larger Text・Dark Interface・Differentiate Without Color・Sufficient Contrast・Reduced Motion・Captions・Audio Descriptions の 9 つ | 未申告。**今のまま申告すると、満たすと言える項目は Reduced Motion（光と揺れの設定・端末の設定に従う）と Dark Interface くらい**（§2.6） | [Overview of Accessibility Nutrition Labels](https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels) |
| 日本のコンプガチャ | 景品表示法の告示（カード合わせ）で禁止 | 札を揃えて別の品を得る仕組みは無い。**天井の「確定券」は揃えて得る物ではないので、当たらないと読む（推測）** | Wikipedia「Gacha game」だけで、消費者庁の原文は**未確認** |
| 有料の通貨と資金決済法 | **推測・要確認**：お金で買うゲーム内の通貨は、資金決済法の「前払式支払手段」にあたり、残高が基準を越えると届け出と表示の義務が出ることがある | 玉鋼は有料で売る。**一次資料を当たれていない。出す前に法務の確かめが要る** | 出典なし（未確認） |

### 1.2 HIG が名指しで勧める物

出典：[HIG Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)、[HIG Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)、[HIG Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding)、[HIG Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls)、[HIG Launching](https://developer.apple.com/design/human-interface-guidelines/launching)、[HIG Loading](https://developer.apple.com/design/human-interface-guidelines/loading)、[WWDC19 Optimizing App Launch](https://developer.apple.com/videos/play/wwdc2019/423/)。どれも 2026-12-14 に見ました。

| 勧め | 風切の今 |
|---|---|
| 振動は切れるようにする | **ある**（設定の「振動」） |
| 動きを減らす（Reduce Motion）に従う | **ある**（光の点滅・画面の揺れ。端末の設定で既定が「弱め」） |
| 文字を大きくできる（Larger Text、200% まで） | **無い**。WKWebView の固定の px。小さい字がある（§2.2） |
| 色だけに頼らない | **一部、色だけ**。弾いた＝紅／弾かれた＝青白の火花、体幹の印の緑と黒 |
| 操作の的は 44pt 以上 | 主な釦は 44〜56px で、満たしている（測った値：設定の選ぶ物は 36px の高さ＝下回る） |
| 難しさを調整できる | 無い（修練と復活の札が、その代わりになっている） |
| 教えは触らせて教える。飛ばせて、後から見られる | 修練（技・見本・試す）がある。**後から見る口は、ある** |
| 前の状態に戻して起動する | **ある**（中断の再開。docs/01 2026-12-12） |
| 最初の画を 400ms 以内に出す（WWDC19 の目標） | 起動の一枚目は早い。**ただし、ステージを選んでから操作できるまでが重い**（オーナーの指摘 2026-12-14、TR・PF が担当） |

### 1.3 慣習として当たり前の物（上位作・受賞作）

| 区分 | 上位の水準 | 出典（見た日 2026-12-14） | 風切の今 |
|---|---|---|---|
| 保存とクラウド | GameKit の saveGameData で iCloud に保存し、端末をまたいで続きを遊べる。基本無料の作品では、自前のアカウントで引き継ぐのが一般的（**推測**） | [Saving the player's game data to an iCloud account](https://developer.apple.com/documentation/gamekit/saving-the-player-s-game-data-to-an-icloud-account) | **無い**。保存は localStorage と、同じ端末の UserDefaults の控え（docs/114 §2）だけ。端末の丸ごとのバックアップから戻した時に残るかは、**実機で未確認** |
| Game Center | 実績・順位表・アクセスポイント（メニューに置き、遊びの最中は出さない）。iOS 26 から、順位表の上に作る 1〜5 分の腕比べ（チャレンジ）と、目的の場所へ飛ぶ入口（アクティビティ）がある。どちらも Games アプリに出る | [HIG Game Center](https://developer.apple.com/design/human-interface-guidelines/game-center)、[Creating engaging challenges from leaderboards](https://developer.apple.com/documentation/gamekit/creating-engaging-challenges-from-leaderboards)、[Creating activities for your game](https://developer.apple.com/documentation/gamekit/creating-activities-for-your-game) | **無い**（js にも docs/114 にも無い） |
| コントローラ | タッチを基本にして、コントローラを足す。つながれば自動で気付き、表示する釦の名を機種に合わせる。ADA 2025 で DREDGE は「タッチとコントローラの両方で滑らか」と評された | [HIG Game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls)、[Game Controller](https://developer.apple.com/documentation/gamecontroller)、[ADA 2025](https://developer.apple.com/design/awards/2025/) | **無い** |
| 持ち方・利き手 | stitch.（ADA の作品）は左利きの形を持つ。Sky は出した後に両手の形を足した | [Behind the Design: stitch.](https://developer.apple.com/news/?id=mc4d1ufa)、[Behind the Design: Sky](https://developer.apple.com/news/?id=zm47it7t) | 設定に無い。フリックの遊びなので要るかは未確認 |
| 受賞作のアクセシビリティ | Art of Fauna は VoiceOver に全部対応。Pine Hearts は文字の見やすさ・操作の変更・動きの軽減 | [ADA 2025](https://developer.apple.com/design/awards/2025/)、[ADA](https://developer.apple.com/design/awards/) | §2.6 |
| 録画と共有 | ReplayKit で録画・共有ができる | [ReplayKit](https://developer.apple.com/documentation/replaykit) | 無い。オーナーの決め F（2026-12-05）で扱わない |
| 写真モード・図鑑・統計 | Apple の指針には項目が無い。慣習（**推測**。作品ごとには未確認） | — | 図鑑は無い。統計は負けの画面の数だけ |
| 毎日・季節 | 繰り返しの順位表。In-App Events（最長 31 日、同時に 10 件まで） | [In-App Events](https://developer.apple.com/app-store/in-app-events/) | 無い |
| 店の見せ方 | スクリーンショットは 1〜10 枚、App Preview は 15〜30 秒で 3 本まで（スクリーンショットより先に出る）、カスタムの頁は 70 まで、頁の比べ試しは 3 案・90 日まで | [Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)、[App preview specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/app-preview-specifications)、[Custom product pages](https://developer.apple.com/app-store/custom-product-pages/)、[Product page optimization](https://developer.apple.com/app-store/product-page-optimization/) | 用意が無い（docs に計画が無い） |
| 熱と電池 | thermalState と Low Power Mode を見て負荷を下げる | [ProcessInfo.ThermalState](https://developer.apple.com/documentation/foundation/processinfo/thermalstate-swift.enum)、[isLowPowerModeEnabled](https://developer.apple.com/documentation/foundation/processinfo/islowpowermodeenabled) | 画質の「自動」は、描く速さを見て下げる。**端末の熱と低電力の状態は見ていない**（web からは読めない。殻の側で要る） |
| 言語 | App Store は 50 の言語に分けて出せる。最低どの言語を入れるべきかの公式の数字は、見つからなかった | [App Store localizations](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations) | **日本語だけ**（js に言語の切り替えが無い） |
| Apple Arcade（品質の目安として） | 広告なし・App 内課金なし（公式）。Game Center と iCloud の連携、通信なしで遊べる、多くはコントローラ対応（Wikipedia。要件かどうかは**未確認**） | [Apple Arcade](https://developer.apple.com/apple-arcade/) | 通信なしは**ある**（全部同梱） |

---

## 2. 自分で遊んだ監査（画の証拠つき）

撮り方：390×844 で、0.1〜2.5 秒ごとに撮りました。入りは 4 つです。

- 新しい保存で起動 → 章の札 → 1 戦目
- 保存を入れてホーム → ステージ → 技 → 主人公 → 玉鋼 → 設定 → 鍛冶場（率 → 打つ → 結果）
- 負け → 結果
- 修練（弾き）と、ステージ選択から入った飆

### 2.1 初めの 1 分（[au01_first_minute.jpg](shots/au/au01_first_minute.jpg)）

- 起動の一枚目（題字と影絵）と章の札は美しく、AAA に並ぶ。触れる輪だけの札は柱どおり。
- **触れて 0.3〜0.6 秒、カメラが寄り、主人公の体が画の左の縁で切れる。** 髪が画の 1/4 を塞ぐ。同じ形は、飆の 10 枚目（t_play_10）でも出た。相手の登場の寄りの画だと読めるが、主人公の顔も刀も見えない 0.5 秒は「最初の 60 秒」の主役の見せ方として弱い。
- **とどめの寄せ（f_play_12）では、画に主人公がいない。** 斬られた相手と光の線だけ。決めの瞬間に「誰が斬ったか」が画に無い。柱 鈍6「決めのポーズを見せる」と比べて弱い。

### 2.2 遊びの中の表示（[au06_hud_zoom.jpg](shots/au/au06_hud_zoom.jpg)）

- 左上の「Lv 3／玉鋼 +3」は灰色の細い字。明るい壁の前（f_play_12）では地に溶けて、ほぼ読めない。
- 体幹の印（緑と黒の山形）と頭上の体力の線は、3 倍に拡げてやっと形が分かる大きさ。**緑と黒の違い＝色だけ**。
- ステージ選択の「飆」のふりがな「つむじ」は 7.5px（`getComputedStyle` で測った）。

### 2.3 技の一覧（[au02_waza_tiles.jpg](shots/au/au02_waza_tiles.jpg)）

- **8 枚の絵がほぼ同じ**：青い道・同じ構図・小さな主人公。弾き・一拍・斬り・回り斬りの見分けが、絵からは付かない（違いは名前の字だけ）。
- UI の柱（2026-12-10）「技は動きで見せる」に反する。上位作の技の一覧は、動く見本か、決めの一枚で見せるのがふつう（**推測**。作品ごとには未確認）。
- 修練の場（弾き）は、指の案内（縦の線と白い丸）と「成功 ○○○」で分かりやすい。15 秒たっても画が変わらない（同じ木人・同じ構図）ので、少し長く居ると単調。

### 2.4 負け（[au03_defeat.jpg](shots/au/au03_defeat.jpg)）

- 被弾 → 転げる（0.5〜1.5 秒）→ **地の色に「敗北」の 2 字だけの画** → 結果。
- 負けてから「もう一度」の釦が画に出るまでを測ると、**約 3.7 秒**だった（遊びの時計。釦の場所の明るさで判定。実機の秒は要測定）。
- 結果の画に出るのは「2 / 11」・経験値・玉鋼だけ。**何に負けたか**（どの相手の、どの型の、どの一太刀か）が、画にも記録にも無い。
- 柱 4「結果は、なぜそうなったかを観察できる形で見せる（次の仮説の材料）」の判定テスト「読みが違ったと思えるか」に対して、今は材料を渡していない。上位のアクション（死にゲー）は、負けの瞬間をもう一度見せたり、倒した相手を名指ししたりするのが定番（**推測**。作品ごとの出典は取れていない）。

### 2.5 飆（[au04_tsuji_vs_s1.jpg](shots/au/au04_tsuji_vs_s1.jpg)）

- 飆の画は、ステージ 1 と並べても見分けが付かない（商店街・提灯・同じ道）。統括は 2026-12-14 に、すでに案 A「眼の中の浮き街」を決めている。この監査は、その決めを裏付ける 1 枚。
- 飆を選んだ画には「飆」の字と道の線だけがある。**最高の辻も、他の人との比べも、何をする所かも無い。** エンドレスは、順位表（Game Center）と最も相性がよい遊び。

### 2.6 遊びの外（[au05_meta.jpg](shots/au/au05_meta.jpg)）

- ホーム・ステージ選択（道の地図）・鍛冶場・率の画・鍛冶の結果は、上品で一貫している。率の書き方は、日本の上位作の水準を満たす。
- **設定にある物**：BGM・効果音・振動・画質（自動/低/中/高）・点滅・揺れ・ゲージ・クレジット・プライバシーポリシー・記録の削除。
- **設定に無い物**：言語、文字の大きさ、弾きの時刻の補正（音や画の遅れ）、利き手・操作の位置、iCloud の引き継ぎ、問い合わせの口、利用規約。
- 設定の選ぶ釦の高さは 36px（44pt を下回る）。
- 主人公の画：刀は選べるが、装いは選べない（docs/01 2026-12-09 の「装い」の決めがどこまで入ったかは、この監査では未確認）。

---

## 3. 結論：足す物・直す物の表

- 効き目：商品価値への効き（大・中・小）。
- 作る量：S（数日）、M（1〜2 週）、L（それ以上）。量は統括の見積もりの元にする目安で、**推測**。
- 危うさ：作ることで壊れうる物・柱とのぶつかり。

### 3.1 無いと商品として恥ずかしい（出す前に要る）

| # | 項目 | 今 | 効き目 | 作る量 | 危うさ | 根拠 |
|---|---|---|---|---|---|---|
| A1 | **クラウドの引き継ぎ**（iCloud。GameKit の保存か、CloudKit の鍵と値） | 無い。有料の玉鋼・刀・進みが、端末を変えると消えうる | 大 | M（殻の側の部品と、合わせ方の決め） | 2 台の保存が食い違った時の合わせ方。アカウントを作るならアプリの中での削除（5.1.1(v)） | §1.3。有料の通貨を持つ作品で消えるのは、口コミの星 1 の典型（推測） |
| A2 | **英語**（画面の字・店の頁） | 日本語だけ | 大（売れる国が増える） | M。画面の字は少ない設計なので有利。docs/141 の語の決まりを英語でも作る | 名と字の幅・縦組みの題字 | §1.3。App Store は 50 の言語 |
| A3 | **負けの理由を画で返す**：負けた一太刀を短いスローで（文字なし）。結果に相手の姿と型の印 | 字の「敗北」の間に約 3.7 秒。結果は数だけ | 大（柱 4 の芯。もう 1 回の動機） | S〜M（とどめの寄せの仕組みの使い回し） | 待ち時間が延びないこと（触れて飛ばせる） | §2.4、柱 4 |
| A4 | **ステージに入るまでの重さと、始まりのかくつき** | オーナーが指摘済み、TR・PF が担当 | 大 | 進行中 | — | docs/01 2026-12-14、HIG Launching |
| A5 | **技の一覧を動く見本に**（2〜3 秒のループか、決めの一枚） | 8 枚がほぼ同じ絵 | 中〜大（成長の喜びの画面） | S〜M（焼いた短い動画か、修練の見本を小さく流す） | 重さ（8 つを同時に動かさない） | §2.3、UI の柱 |
| A6 | **アクセシビリティの最低限と申告**：色だけの合図に形も足す、文字の大きさ（最低 11pt・大きい字の段）、設定の釦 44pt | 色だけの合図・7.5px の字・36px の釦がある | 中（申告が必須になると、空欄は店で見える） | S〜M | 画の上品さ（形の足し方は、色の担当と組む） | §1.1、§2.2、HIG |
| A7 | **カメラの寄りで主人公が切れる・決めの画に主人公がいない** | 0.3〜0.6 秒に、主人公が画の縁で切れる | 中（最初の 60 秒の主役） | S（寄りの構図の決め） | カメラの門（F1・F2）とのぶつかり | §2.1、鈍6 |
| A8 | **法と規約の確かめ**：有料の通貨（資金決済法）、復活の札の型（消耗か非消耗か。非消耗なら復元が要る）、利用規約・問い合わせの口、年齢のレーティングにルートボックスを入れる | 未確認の所がある | 大（審査落ち・法の危うさ） | S（調べと文書） | — | §1.1 |
| A9 | **店の見せ方の素材**：App Preview（15〜30 秒）と、縦の画 10 枚の設計 | 計画が無い | 大（買われるかの入口） | M | 実機の画で撮る（headless の画は使えない） | §1.3 |

### 3.2 あると強い（柱と合い、商品の格を上げる）

| # | 項目 | 効き目 | 作る量 | 危うさ・柱との合い |
|---|---|---|---|---|
| B1 | **Game Center：飆の順位表、ステージの最速の順位表、iOS 26 のチャレンジ（飆の短い腕比べ）** | 大（Games アプリへの露出。腕の比べは柱 3 そのもの） | M（殻の部品と、ズルの防ぎ） | 遊びの最中は出さない（HIG）。柱 6 に合う形で、ホームの奥に置く |
| B2 | **自分の腕の記録**：ステージごとの最速・弾きの数・一拍の率・負けの多い相手。「上達を体験で示す」画 | 中 | S | 数を並べる表にしない（UI の柱：絵と印で） |
| B3 | **相手の図鑑（6 勢力・37 型）**：会った相手の姿と得物を、景色の一枚で残す | 中（世界観の深さ。柱 1 の観察と合う） | M | 収集を目的にしない（docs/85 A）。埋めた数の報酬は付けない |
| B4 | **弾きの時刻の補正**（音と画の遅れ。Bluetooth の耳当てでの遅れ） | 中（時刻の遊びの公平。柱 鈍5） | S〜M | 遅れの量は**実機で未測定**。測ってから要否を決める |
| B5 | **熱と低電力に合わせて画質を下げる・60fps の上限**（殻から thermalState を渡す） | 中（長く遊ぶ時の落ち・熱の苦情を防ぐ） | S〜M | — |
| B6 | **コントローラ対応**（弾き・斬り・跳びを釦に） | 小〜中（iPad と、ADA・Arcade の目） | M | フリックの方向の意味を釦にどう写すかの設計が要る |
| B7 | **装いの選択**（ポンチョ等） | 中（自分の物にする喜び） | 決め済みの範囲による | ガチャにしない（柱 3） |
| B8 | **飆に 31 日以内の In-App Events**（新しい型・新しい場の告知として） | 小〜中（店での露出） | S（中身は更新のたびに） | 「今やらないと損」にしない（柱 5）。期間で品を消さない |

### 3.3 やらない方がよい（柱に反する、または効きより害が大きい）

| 項目 | 外す理由 |
|---|---|
| 呼び戻しの通知・毎日のログインの報酬・毎日の課題 | 柱 6「呼び戻すための通知、毎日ログインのノルマ」をはっきり禁じている。柱 3（ログインボーナスで引き止める） |
| 期間限定のガチャ・季節の限定品・バトルパス | 柱 3（期間限定で引き止める）、柱 5（今やらないと損）。もし入れたら、2025 年に Genshin Impact の運営会社が FTC と 2,000 万ドルで和解した件（率や額の分かりにくさ。Wikipedia の二次資料）と同じ類いの危うさを負う |
| 遊びの間に挟む広告・報酬つきの広告 | 柱 6（広告・ポップアップ）。ATT と App Privacy の申告も重くなる。**docs/01 の 2026-12-05 C（収益は広告と買い切り）と柱 6 が食い違ったままなので、統括かオーナーが決め直すこと** |
| 文字のチュートリアル | 柱 1。修練と触らせる教えで足りている |
| 録画・共有の釦、写真モード | オーナーの決め F（2026-12-05、共有はマーケの話）。iOS の画面収録でも撮れる。ただし A9 の店の素材は別に要る |
| 振動を遊びの手応えにする | docs/01 2026-12-08 の決め（振動は入れない）。設定の振動（UI の震え）はそのままでよい |
| 実績（Game Center）を多く作る | 外からの報酬で柱 ③ に触れる。B1 の順位表とチャレンジに絞る。実績を作るなら、腕の到達（例：一拍で主を倒す）を数個に限る（**要オーナー判断**） |
| 難しさの選択（易しい形） | HIG は勧めるが、柱 3・鈍5（深さは削らない）と食い違う。修練と復活の札が代わりになっている。**補助の設定（弾きの窓を広げる）をアクセシビリティとして置くかは、要オーナー判断** |

### 3.4 上位 15（効き目 ÷ 量の順。統括への要点）

1. A1 クラウドの引き継ぎ（有料の物が消える穴）
2. A8 法と規約の確かめ（資金決済法・復活の札の型・利用規約・問い合わせ）
3. A3 負けの一太刀をスローで返す（柱 4 の芯。約 3.7 秒の字だけの間を置き換える）
4. A2 英語
5. A4 ステージに入るまでの重さ（進行中）
6. A9 店の見せ方（App Preview と 10 枚）
7. B1 Game Center の順位表とチャレンジ（飆・最速）
8. A5 技の一覧を動く見本に
9. A6 アクセシビリティの最低限と申告（色だけの合図・小さい字・36px の釦）
10. A7 寄りで主人公が切れる・決めの画に主人公がいない
11. 飆の見た目（案 A、統括が決め済み）を急ぐ
12. B2 自分の腕の記録
13. B5 熱と低電力
14. B4 弾きの時刻の補正（まず実機で遅れを測る）
15. B3 相手の図鑑

---

## 4. 残る確かめ（この監査でできなかった事）

- 初回の教えが画にどう出るか（bot では出ない作り）。人の指でもう一度通すこと。
- 実機の熱・電池・120Hz・音の遅れ。
- 端末を丸ごとバックアップから戻した時に、WKWebView の localStorage と UserDefaults が残るか。
- 個別の上位作が、どの機能を持っているか（apps.apple.com につながらなかった）。
- 消費者庁と資金決済法の一次資料。
- 鍛冶の結果の「装備する」の後、主人公の画の刀の見た目が替わるか（撮っていない）。

## 5. 道具

撮るのに使ったスクリプトは、作業用の場所（scratchpad）に置き、リポジトリには入れていません。

- `tour1.js`：新しい保存で初めの 1 分。
- `tour2.js`：ホームから遊びの外の画面を一巡。
- `tour3.js lose|dojo|tsuji`：負け・修練・飆。
- `lose_t.js`：負けから釦が出るまでの秒。

どれも `prototype/slice2/tools/qa_lib.js` の `openQA`・`tapSel`・`wait`・`shot` だけで組んであります。同じ物が要る時は、統括の指示があればリポジトリに入れます。
