# 185 App Store Connect に貼る束（風切 KAZAKIRI、1.0）

2026-12-22 起こし。担当 MK。統括の頼み（オーナー「とりあえず完成と言える状態＝App Store に挙げられる状態に」）。

**使い方**
- オーナーが冬休みに App Store Connect で入れる時、上から順に写して貼る。
- 〔 〕はオーナーが決める所、または入れる所。§8 にまとめた。
- 文は docs/171 §7.0 の決まり（生成 AI の臭さを消す）で書いた。
- 合い言葉「まだ舞える、もっと斬れる」は一字も変えない。英語にも訳さない（オーナーの OK が出るまで）。

**出典**（見た日 2026-12-22）
- 欄の上限と意味：https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information 、https://developer.apple.com/help/app-store-connect/reference/app-information/app-information ［開］
- 年齢の区分：docs/171 §1.3（Apple の頁を 2026-12-14 に読んだ）
- 審査の決まり：docs/171 §1.7・docs/114 §7

---

## 1. App の情報（言語ごと）

### 1.1 日本語（主の言語）

| 欄 | 上限 | 貼る文 | 字数 |
|---|---|---|---|
| 名前 | 30 字 | `風切 KAZAKIRI` | 11 |
| サブタイトル | 30 字 | `まだ舞える、もっと斬れる` 〔ここに置くかはオーナーが決める。§8-1〕 | 12 |
| プロモーション用テキスト | 170 字 | 下の (a) | (a) 56 |
| キーワード | 100 バイト | `スケボー,刀,侍,剣戟,チャンバラ,パリィ,アクション,片手,縦画面,和風` | 93 バイト |
| 説明 | 4000 字 | 下の 1.3 | 614 |

プロモーション用テキスト（審査なしでいつでも替えられる欄。出典：platform-version-information）：
- (a) `スケボーで坂の町を下りながら、斬りかかってくる相手の刀を弾いて斬り返す。縦画面、親指 1 本で遊べるアクション。`
- (b) 合い言葉を頭に置く形：`まだ舞える、もっと斬れる` の行の次に (a) を続ける（69 字）。サブタイトルに合い言葉を置くなら、(a) だけにして重ねない。

キーワードの決まり：
- 名前・会社名は検索に既に入るので、キーワードに重ねない（Apple の頁）。「風切」「KAZAKIRI」は入れていない。
- 他のアプリや会社の名は入れられない。
- 「忍者」は入れない（ゲームに出ないので、審査 2.3.7 に触れる）。

### 1.2 英語（U.S.）

| 欄 | 上限 | 貼る文 | 字数 |
|---|---|---|---|
| 名前 | 30 字 | `KAZAKIRI: Skate & Katana` | 24 |
| サブタイトル | 30 字 | 〔空けておく。§8-2〕 | — |
| プロモーション用テキスト | 170 字 | `Skate a Japanese town and duel with a katana. Flick down to parry, flick up to cut. Played upright, with one thumb.` | 115 |
| キーワード | 100 バイト | `samurai,sword,parry,skate,skateboard,duel,japan,swipe,one-handed,action,combat,dojo,wind,typhoon` | 96 バイト |
| 説明 | 4000 字 | 下の 1.4 | 1,324 |

- 英語の名前・プロモーション・キーワードは、LC と合わせた案（docs/174 §7）。
- 前の副題「Parry at speed. Cut the wind.」は、オーナーがキャッチコピーを取り下げた時に一緒に取り下げた（docs/171 §6.6）。合い言葉は訳さない約束なので、英語のサブタイトルは空けておくのを推す（サブタイトルは必須の欄ではない［推測：画面で必須の印が無いかを、入れる時に確かめる］）。
- 英語の文は、機械の訳の臭いを消す向きで MK が書いた下書き。LC に回して直してもらう前提。

### 1.3 説明（日本語）

```
スケボーで町を走りながら、斬りかかってくる相手の刀を弾いて、斬り返すアクションゲームです。

何年も風が止まったままの海辺の町。祭りの一日、坂の上から下まで、一組ずつ相手を倒して町に風を通していきます。倒すたびに風が強くなり、風鈴や洗濯物、幟が揺れはじめます。

■ 遊び方
・縦画面、親指 1 本で遊べます。画面のどこをはじいても構いません。
・相手の刃が来る瞬間に下へはじくと、弾けます。弾いた瞬間だけ、まわりがゆっくりになります。
・崩れた相手に、上へはじいて斬り返します。
・止まると、刀は斬れません。走り続けてください。

■ 入っているもの
・7 つのステージ。夏の昼の坂から、夕暮れの商店街、雨の夜、月夜の屋根、夜明け前の防波堤まで。それぞれの終わりに強い相手が待っています。
・「飆（つむじ）」：台風の目の中に浮かぶ町を進む、終わりのない道。辻を越えるたびに嵐の型がひとつ加わり、授けをひとつ選べます。
・修練：技をくり返し試せる場所。
・鍛冶場：玉鋼で刀を打ちます。いちばん上の段の刀は、振ると雷や炎が走ります。

■ 課金について
・基本無料です。広告はありません。
・玉鋼は遊んで手に入るほか、App 内課金でも買えます。
・鍛冶場で打つ刀はランダムです。打つ前に、すべての刀の提供割合を画面で確かめられます。
・遊ぶのに通信は要りません（購入と iCloud の保存のときを除く）。ログインも要りません。
```

### 1.4 説明（英語）

```
Kazakiri means "wind-cutter" in Japanese.

Ride a skateboard downhill through a Japanese seaside town and face swordsmen who strike as you pass. Flick down the instant a blade lands to parry. Flick up to cut back. If you stop moving, you can't cut.

The town has had no wind for years. On festival day you ride from the top of the hill to the sea, beating one group of fighters at a time. Each win brings a little more wind back: the wind chimes start to ring and the laundry starts to move.

HOW IT PLAYS
- One thumb, portrait. Swipe anywhere on the screen.
- Parrying slows everything down for a moment.
- Stop moving and your blade won't cut.

WHAT'S IN IT
- 7 stages, from a summer afternoon on the hill to a breakwater before dawn, each with a boss at the end.
- Tsumuji: an endless run through a town floating in the eye of a typhoon. Each crossing adds a new storm pattern and lets you pick a boon.
- A training ground to practice moves.
- The forge: make swords with Tamahagane. Swords of the highest rank throw lightning or fire when you swing.

PURCHASES
- Free to play. No ads.
- Tamahagane is earned by playing and can also be bought in-app.
- Each forge draw is random. The odds of every sword are shown before you draw.
- No connection needed to play (except for purchases and iCloud saves). No account needed.
```

**事実の確かめ**（出す前に、出る版と照らす）：
- 「7 つのステージ」：S6・S7 は 2026-12-13 に遊ぶ順に入った（docs/01）。
- 「広告はありません」：広告・解析の SDK は入っていない（`app/package.json` の依存は Capacitor・haptics・preferences・課金・kz-cloud だけ。2026-12-22 に見た）。
- 「通信は要りません」：遊びの中の外への要求は無い。購入と iCloud の保存だけが外へ出る。
- 「提供割合を画面で確かめられます」：鍛冶場の「提供割合」（docs/119 §8）。

---

## 2. カテゴリ

| 欄 | 答え | 根拠 |
|---|---|---|
| 主のカテゴリ | ゲーム | — |
| ゲームのサブカテゴリ（1〜2 つ） | アクション 〔2 つ目を足すかはオーナー。§8-3〕 | 遊びの芯は弾きと斬り。サブカテゴリは 1 つか 2 つ選べる（app-information の頁） |
| 副のカテゴリ | 無し 〔任意〕 | — |

---

## 3. 年齢のレーティング（質問票への答え）

出典：docs/171 §1.3（Apple の年齢の区分の頁）。答えるのはオーナー。

| 問い | 答え | 根拠 |
|---|---|---|
| アニメまたはファンタジーの暴力 | **頻繁** | 戦いの全部が刀の斬り合い。人の形の相手。血は出ない。倒れた相手は板から落ちて転がる |
| リアルな暴力 | 無し | 写実ではない絵。血・傷を描かない |
| 長く続く生々しい暴力・残虐 | 無し | — |
| 銃・その他の武器 | 〔「頻繁」か「無し」かを確かめる。§8-4〕 | 刀は武器。問いの対象が銃に限るかどうかを、質問票の文で確かめる［推測］ |
| 性・ヌード、成人向けの主題、薬物・酒、下品な言葉、ホラー | 無し | — |
| 医療・健康 | 無し | — |
| ギャンブル（本物の金）・模擬ギャンブル | 無し | 鍛冶はルートボックスとして下で答える。賭けの遊びは無い |
| **ルートボックス（Loot Boxes）** | **あり** | 鍛冶場：玉鋼（買える）で刀をランダムに打つ |
| コンテスト | 無し | 順位を競う仕組みは今の版に無い（Game Center は入っていない。2026-12-22 に grep で確かめた） |
| 制限の無い Web の閲覧 | 無し | 外へのリンクは、自分の表示の頁（プライバシー・特定商取引法・資金決済法・配信）だけ |
| UGC・メッセージ・チャット・位置の共有・出会い | 無し | — |
| 広告 | 無し | — |
| 保護者による管理・年齢の確かめ | 無し | — |

**見込み**：13+（頻繁なアニメの暴力）。オーストラリアは 16+（ルートボックス）。

---

## 4. App のプライバシー（データの収集）

**答え：「データを収集していません」**

根拠（2026-12-22 にコードと文書を照らした）：

| 見た物 | 中身 |
|---|---|
| `app/ios/App/App/PrivacyInfo.xcprivacy` | 追跡しない（`NSPrivacyTracking` false）。追跡のドメインは無い。集めるデータの種類は空。UserDefaults の理由 `CA92.1` の 1 件だけ |
| `app/package.json` の依存 | 解析・広告・クラッシュ報告の SDK は無い |
| 保存 | 端末の中（Preferences）と、利用者の iCloud の鍵と値（`kz-cloud`、`App.entitlements` に `ubiquity-kvstore-identifier`）。iCloud の中身は利用者の iCloud にあり、作り手は読まない（docs/176 §6.5） |
| 課金 | Apple の App 内課金。支払いの情報は Apple が扱う |
| 遊びの中の外への要求 | 表示の頁へのリンクだけ（`home.js` の `legalUrl`） |

- Apple の定義：「収集」は、端末の外へ送り、要求に応えるより長く、作り手か提携先が読める形で置くこと（docs/171 §1.4、Apple の頁）。上のどれも当たらない、と読む。
- iCloud の扱いは、Apple の本文で除外が明記されているかを確かめきれていない（docs/176 §6.5）。迷うなら「ゲームの内容・App の機能・ユーザーに紐づかない」で申告する方が安全、が P3 の案。〔§8-5〕
- docs/114 §7 の「データを収集していません」と食い違わない。

**直した（2026-12-22、統括）**：プライバシーの頁（日・英）と資金決済法の頁に、iCloud の引き継ぎを書いた。iCloud を外したビルド（ワークフローの `cloud` を切）は、この頁と食い違うので審査に出さない。

**追跡の許可（ATT）**：追跡しないので、許可を求める画面は出さない。

---

## 5. 審査に出す時の情報

### 5.1 審査のメモ（英語。そのまま貼る）

```
KAZAKIRI is an offline action game. All game code and assets are bundled in the app; the game does not load web pages and needs no network connection to play. No account or login is needed.

In-App Purchases (all consumable):
- Tamahagane packs (in-game currency): kazakiri.tama.s / .m / .l / .xl
- Revive ticket: kazakiri.cont.1

How to reach the purchase screen:
1. Launch the app. On first launch the first stage starts right away; finish or leave it to reach the Home screen.
2. On the Home screen, tap the Tamahagane counter with the "+" mark at the top left.
3. The Tamahagane purchase screen opens.
The Revive ticket is offered on the defeat screen.

Restore Purchases: all In-App Purchases are consumable, so there is no restore button (Guideline 3.1.1). Purchased Tamahagane does not expire. It is saved on the device and, if the player uses iCloud, also in the player's iCloud key-value storage so it carries over to their other devices.

Random items: the forge gives a random sword for Tamahagane. The odds of every sword are shown in the forge before each draw (Guideline 3.1.1).

Privacy: the app does not collect data, has no ads and no analytics. Links in Settings open our privacy policy and legal notices.

Developer tools are disabled in this build.
```

〔道順は、出す版で一度たどって確かめる。初回の起動の流れ（docs/01 2026-12-09：起動の一枚目の後に、ホームを飛ばして 1 戦目へ入る）が変わっていれば直す。§8-6〕

### 5.2 審査の連絡先・サインイン

- サインインの情報：要らない（ログインが無い）。「サインインが必要」の印は外す。
- 連絡先（名前・電話・メール）：〔オーナー〕。審査の人だけが見る欄。

### 5.3 App 内課金を版と一緒に出す

- 最初の App 内課金は、新しい版と一緒に審査に出す（docs/114 §5.3）。
- 版の審査の画面の「App 内課金」の欄で、5 つ（玉鋼 4・復活の札 1）を選ぶ。
- 各品の審査用のスクリーンショット（購入の画面の写し）が要る。

---

## 6. URL と著作権の行

| 欄 | 中身 | 今あるか（2026-12-22） |
|---|---|---|
| プライバシーポリシーの URL | 日本語：`https://odennopython.github.io/project_CLEF/privacy/`、英語：`https://odennopython.github.io/project_CLEF/privacy/en/` | 頁はリポジトリにある（`privacy/index.html`・`privacy/en/index.html`）。公開の路は `home.js` の `legalUrl` と同じ。**iCloud の 1 段を足す必要あり**（§4） |
| サポートの URL | 日本語：`https://odennopython.github.io/project_CLEF/support/`、英語：`https://odennopython.github.io/project_CLEF/support/en/` | 頁は作った（2026-12-22、統括。`support/index.html`・`support/en/index.html`）。**連絡先のメール〔 〕はオーナーが入れてから公開・提出する** |
| マーケティングの URL | 任意 〔プレスキットの頁が出来たら〕 | 無い |
| 著作権 | `2027 〔オーナーの名、または名義〕`（© は自動で付く。Apple の頁：権利を持つ人か団体の名の前に、権利を得た年） | 個人で出すので、名の書き方はオーナーが決める（docs/171 §1.2） |
| 特定商取引法・資金決済法・配信の頁 | `legal/tokusho/`・`legal/shikin/`・`legal/haishin/`（配信は英語版 `legal/haishin/en/` もある） | ある。氏名・連絡先の〔 〕はオーナーが入れる |

---

## 7. 素材の数

| 素材 | 要る数・大きさ | 誰 | 状態（2026-12-22） |
|---|---|---|---|
| スクリーンショット | 縦。6.9 インチ相当 1320×2868 と、1206×2622 の 2 つの大きさ。1 つの大きさに 1〜10 枚。言語ごと | RV（docs/182） | **済み**：8 枚 × 日英 × 2 つの大きさ（`docs/shots/store/`）。S5 の主は実機で撮り直すと尚よい |
| App Preview（動画） | 任意。言語ごとに 3 本まで、各 30 秒まで。886×1920、30fps 以下 | RV | 15 秒の候補が済み（`docs/shots/store/preview15_review_silentaac.mp4`。提出は原寸で撮り直す、docs/182 §6.1）。絵コンテは docs/171 §8.2。曲は使わないか CC0 だけ |
| アイコン | 1024×1024 | 済み（`npm run assets`、docs/114） | — |
| App 内課金の審査用の写し | 品ごとに 1 枚 | オーナーが実機で撮るか、RV | 無い |

- スクリーンショットに文字を入れるか、合い言葉を入れるかは、素材が出来てからオーナーに見せて決める。
- 宣伝の画は、アプリが 13+ でも 4+ に合う画にする（審査 2.3.8）。

---

## 8. オーナーが手で決める物・入れる物

1. 日本語のサブタイトルに、合い言葉「まだ舞える、もっと斬れる」を置くか（プロモーション用テキストに置く手もある）。
2. 英語のサブタイトル：空けておく（推し）か、訳を許すか。
3. ゲームのサブカテゴリの 2 つ目を足すか（推しはアクションだけ）。
4. 年齢の質問票の「武器」の問い：質問票の文を見て答える。
5. App のプライバシー：「収集していません」で出すか（推し）、iCloud を「ゲームの内容」として申告するか。
6. 審査のメモの道順を、出す版で一度たどって確かめる。
7. サポートの URL：作品専用のメールを作り、連絡先の頁を用意する。
8. 著作権の行の名。
9. 審査の連絡先（名前・電話・メール）。
10. 特定商取引法・資金決済法の頁の〔氏名〕〔連絡先〕。
11. 玉鋼の値段の帯（docs/114 §3 の案のまま、とオーナーが 2026-12-14 に答えた）を App Store Connect で選ぶ。

## 9. アクセシビリティの申告（統括の決め、2026-12-22。根拠は docs/186 §5）

- **申告するのは Differentiate Without Color Alone（色だけに頼らない）の 1 つ。**
- Sufficient Contrast は書かない。画面の字は全部 4.5:1 以上だが、遊びの中の左上の「Lv」が、白い雲の前で 3.07:1 になる場面が測られている。Apple の線は「ふつうの仕事が全部できる」なので、割れる所が 1 つでもあるなら書かないほうが安全。
- ほかの項目（VoiceOver・Voice Control・Larger Text・Dark Interface・Reduced Motion）も書かない。申告は任意で、後から足せる。

