# 176 機種変更の引き継ぎ（iCloud）の設計

2026-12-14。担当：P3（UX のセッション）。統括の頼みで書いた。AU の監査（docs/172 の A1「クラウドの引き継ぎ」、A8「復活の札の型」）の続き。
**統括の決め（2026-12-14、MK docs/171 §7 を受けて）：発売の前に必須。** 有償の玉鋼が消えるのを避けるため。この文書は設計で、作るのは割り振りの後。 実機と Apple の登録で確かめる事は §6 にまとめた（冬休み）。

## 0. 先に結論（統括への要点）

1. **置き場は iCloud の鍵と値（`NSUbiquitousKeyValueStore`、以下 KVS）を推す。**
   - 保存は小さい（§1、数十 KB の見込み）。
   - Game Center への入りも、iCloud Drive の入も要らない。
   - 殻の部品は、Swift で 100 行ほどの小さなプラグインで済む。
   - 大きくなったら CloudKit の私用のデータベースへ移す。GameKit の保存（`saveGameData`）は使わない（§2）。
2. **食い違いは、鍵ごとに合わせる。**
   - 進みと持ち物は「和」と「大きい方」で合わせる。
   - 玉鋼は「新しい方の保存」を土台にする。そのうえで、相手の購入の台帳にしか無い取引の分を、有償として足し直す。
   - これで、買った物は消えない（§3）。
3. **復活の札は消耗型のまま**（使えば減る）。消耗型に購入の復元は要らない（§5）。
   - ただし、玉鋼で打った刀は「消えない持ち物」である。審査で「復元が要る」と言われる例が報告されている。
   - 答えは、この引き継ぎそのもの（§5）。

## 1. 今の保存の形

| 置き場 | 中身 | 書く時 | 消える時 |
|---|---|---|---|
| WKWebView の localStorage | `kazekiri.` で始まる鍵：進み `progress.v1`・成長と玉鋼 `meta.v1`（`tama`・`paid`、docs/120 §13）・刀 `swords.v1`・復活の札 `cont.v1`・購入の台帳 `iap.v1`・設定・音。壊れた時の控え（`.ok`・`.bad`、savekeep.js、docs/157） | 変わるたび | アプリを消す・端末を替える・WebKit の方針で消える時 |
| UserDefaults（`@capacitor/preferences`、`app/web-native/kz-save.js`） | 上の鍵をまとめた控え `kz.save.v1`（`{ v, t, d: {鍵: 値} }`） | 画面が隠れた時・閉じる時・30 秒ごと・購入の付与の直後 | アプリを消す・端末を替える（**ここが穴**） |

- 端末の中の保険は 2 重にある。どちらもアプリと端末に縛られている。機種変更（バックアップから戻さない場合）とアプリの削除で、**有料の玉鋼・刀・進みが全部消える**。
- iCloud のバックアップから新しい端末を戻せば、アプリの中身も戻るはず［推測。§6 で確かめる］。ただ、遊ぶ人がそうするとは限らない。
- 大きさの見込み：購入の台帳は最大 400 件（`LMAX`）で、1 件は約 60 バイト（`{p, n, t}`＋取引 ID）。最大でも約 25 KB。刀は 35 振り×数十バイト、進み・成長は数 KB。**合わせて数十 KB**［見積もり。§6 で実測する］。

## 2. 置き場の比べ

| | iCloud の鍵と値（KVS） | CloudKit（私用の DB） | GameKit の保存（`saveGameData`） |
|---|---|---|---|
| 要る物 | iCloud に入っている事。アプリの「Key-value storage」の権限 | iCloud に入っている事。コンテナの作成・スキーマ | **Game Center への入り**と **iCloud Drive の入**。iCloud Documents の権限 |
| 量の上限 | 値の合計 1 MB、鍵 1024 個、1 つの値 1 MB | ほぼ気にしなくてよい（遊ぶ人の iCloud の容量に入る） | 遊ぶ人の iCloud の容量 |
| 食い違い | 「最後に書いた方が勝つ」（鍵ごと）。外から変わると通知が来る | 自分で版を見て合わせる | `resolveConflictingSavedGames` で 1 つを選ぶ |
| 作る量 | 小さい。Swift のプラグイン 1 つ | 中。記録の型・通知・失敗の扱い | 中。Game Center の入りの画面・失敗の報告が多い |
| 出典 | [NSUbiquitousKeyValueStore](https://developer.apple.com/documentation/foundation/nsubiquitouskeyvaluestore)、[Designing for Key-Value Data in iCloud](https://developer.apple.com/library/content/documentation/General/Conceptual/iCloudDesignGuide/Chapters/DesigningForKey-ValueDataIniCloud.html) | — | [Saving the player's game data to an iCloud account](https://developer.apple.com/documentation/gamekit/saving-the-player-s-game-data-to-an-icloud-account) |

KVS の量の上限（合計 1 MB・鍵 1024 個・1 つの値 1 MB）は、Apple の参照の要約で確かめた。古い案内では「最後に書いた方が勝つ」とある。今の文書の本文は照らしていない［要約のみ］。

- **GameKit を推さない理由**：Game Center に入っていない人、iCloud Drive を切っている人では保存できない。開発者の掲示板に、取りこぼしの報告がある。新しい端末で 2 回取らないと出ない、Mac では空で返る、など［逸話。公式ではない］：[forums 718541](https://developer.apple.com/forums/thread/718541)、[forums 848148](https://developer.apple.com/forums/thread/848148)。有料の物を守る土台には弱い。
- **KVS を推す理由**：保存が小さい。入りの画面が要らず、iCloud に入っていれば黙って動く。
  - 弱み：同期は「そのうち届く」で、すぐではない［要約のみ］。値が 100 KB を越えるなら CloudKit へ移す、という掲示板の助言もある（[forums 785350](https://developer.apple.com/forums/thread/785350)）。
  - だから、§3 の合わせ方は「同時には書かれない」と仮定しない。

## 3. 食い違いの解き方

KVS には、端末ごとの鍵ではなく、**1 つの鍵 `kz.cloud.v1` に保存全部（kz-save と同じ形 `{ v, t, dev, seq, d }`）**を書く。
- `dev`：端末ごとに起動で作る乱数の名。
- `seq`：その端末で書いた回数。

KVS の「最後に書いた方が勝つ」は鍵ごとなので、相手の端末の書き込みは丸ごと上書きされうる。そこで、**読む時に、手元の保存と雲の保存を合わせてから書く**。

| 保存 | 合わせ方 | 理由 |
|---|---|---|
| 進み `progress`（クリア・技・見た印・ステージごとの最高） | クリア・技・見た印は和。最高の組・最高の層・回数は大きい方 | 減る物が無い。和を取っても損をしない |
| 成長 `meta`（Lv・経験値・累計・初回・節目） | 累計経験値の大きい方の Lv と経験値。初回・節目は和 | 経験値は減らない。累計が大きい方が先へ進んでいる |
| **玉鋼 `meta.tama`・`meta.paid`** | 下の 3 段 | 減る物（使う）と増える物（遊び・購入）が両方ある。和も大きい方も誤る |
| 刀 `swords`（持ち物・研ぎ・重ね・天井の数え） | 持ち物は和。研ぎ・重ね・数（n）は大きい方。天井の数え（あと何回）は、**打った回数の多い方の保存のもの** | 天井を 2 台で数え直すと、同じ天井を 2 度使えてしまう |
| 復活の札 `cont`（持ち数・買った数・得た数） | 玉鋼と同じ 3 段（買った分は台帳から） | 同上 |
| 購入の台帳 `iap` | 取引 ID の和 | 二重の付与を防ぐ鍵。消してはいけない |
| 設定・音 | 新しい方 | 端末ごとの好みで、どちらでもよい |

**玉鋼（と札）の 3 段**：
1. 土台は、`t`（書いた時刻）が新しい方の保存の `tama`・`paid`。
2. 相手の台帳にあって、土台の台帳に無い取引 ID の分（`n`）を、有償として足す（`paid` も増やす）。
   - 片方の端末で買った直後に、もう片方で遊んで書いた時でも、買った分は消えない。
3. 遊びで得た無償の分は、土台に無ければ失われる。2 台で同時に遊んだ時だけ起きる。小さい損として受け入れる（**推し**。両方の差分を記録して足し直す形は、作る量に見合わない）。

- 二重に数えない守り：台帳の取引 ID は、どちらの保存でも 1 回だけ数える。
- 時刻を信じすぎない：端末の時計が狂っていても、2. で購入は守られる。1. が誤るのは、無償の玉鋼の量だけ。
- 合わせた後は、手元にも雲にも同じ物を書く。次に通知が来ても、同じ結果に落ち着く（同じ物を合わせても変わらない形にする）。

## 4. 殻（Capacitor）の側に要る物

1. **Swift のプラグイン `KzCloud`**（`app/ios/App/CapApp-SPM` の中に置く。外のパッケージは使わない）。
   - `get()`：`kz.cloud.v1` の文字を返す。
   - `set(value)`：書いて `synchronize()`。1 MB を越えたら失敗を返す。
   - 出来事 `changed`：`didChangeExternallyNotification` を受けて、理由（サーバーから・初めての同期・量の超過・アカウントの変更）と一緒に知らせる。
   - `available()`：iCloud に入っているか（`ubiquityIdentityToken` が nil でないか）。
2. **権限（entitlements）**：`com.apple.developer.ubiquity-kvstore-identifier`。Xcode の Signing & Capabilities で iCloud の「Key-value storage」に印を付ける。App ID にも iCloud を付ける（Apple Developer の登録が要る。§6）。
3. **JS の側**（`app/web-native/kz-cloud.js`。kz-save.js の隣に置き、copy-web.mjs が差し込む）。
   - 起動：控え（kz-save）を戻した後に雲を読み、§3 で合わせる。
     - 手元が空（新しい端末）なら、雲をそのまま入れて読み直す（kz-save の「全部戻す」と同じ道）。
     - 手元にも物があれば、合わせて読み直す。
   - 書く時：kz-save の flush と同じ時（隠れた時・閉じる時・30 秒ごと・購入の付与の直後）。
   - `changed` の時：遊びの途中なら覚えておき、次にホームへ戻った時に合わせる（遊びの途中で数を変えない）。
   - 記録：`kazekiri.recover.log` に `cloud:merge` を残す（Q5 の道具が読める形）。
4. **設定の画面**：「iCloud に保存」の 1 行（状態：「保存済み」「iCloud に入っていません」など）。切り替えは置かない（いつも入）。
   - KVS はアプリの中のアカウントを作らないので、5.1.1(v) のアカウントの削除には当たらない、と読む［推測。§6］。
   - それでも「iCloud の保存を消す」は置く（遊ぶ人が初めからやり直したい時のため）。
5. **Web（試し遊び）**：何もしない。

## 5. 復活の札は消耗型か非消耗型か

- **推し：消耗型のまま**（docs/134 §2.3 の今の決め）。使えば減り、遊びでも手に入る品なので、「一度買えばずっと使える」非消耗型の作りと合わない。消耗型の購入は復元されず、復元の口も要らない、とされる（掲示板の Apple の返答の要約。[forums 690348](https://developer.apple.com/forums/thread/690348)）［要約のみ］。
- **気を付ける所**：審査で、仲介の通貨（玉鋼）で非消耗の働きをする品（刀）を買わせるのに、復元の口が無い、として落とされた報告がある［逸話。RevenueCat の掲示板などの要約］。
  - この作品の刀は玉鋼で打ち、消えない持ち物になる。
  - 答えは、刀・玉鋼の残高・購入の台帳をまとめて引き継ぐ §3 の作り。設定の「iCloud に保存」を、審査の返答で示せる形にしておく。
  - 「購入を復元」ボタン（StoreKit の `AppStore.sync()`）は、消耗型だけなら置かなくてよい。審査で求められた時に足せるよう、iap.js に口だけ用意しておくことを勧める［推し］。

## 6. 実機と Apple の登録で確かめる事（冬休み）

| # | 確かめる事 | やり方 | 合格の線 |
|---|---|---|---|
| 1 | App ID と権限 | Apple Developer で App ID に iCloud（Key-value storage）を付け、Xcode の署名を通す | 実機で `available()` が真 |
| 2 | 保存の実の大きさ | 遊び込んだ保存（台帳 400 件の作り物を含む）で `kz.cloud.v1` の長さを測る | 200 KB 未満（越えたら CloudKit を検討） |
| 3 | 新しい端末への引き継ぎ | 同じ Apple ID の 2 台。A で遊び、Sandbox で玉鋼を買う → B に入れて開く | B に進み・刀・玉鋼（有償・無償とも）が出る |
| 4 | アプリの削除と入れ直し | A でアプリを消して入れ直す | 雲から戻る |
| 5 | 食い違い | A と B を機内モードにして別々に遊び、A で買う → 両方を通信に戻す | 進みは和、買った分は残る（§3）。二重に付与されない |
| 6 | iCloud に入っていない時 | 設定で iCloud を切る | 遊べる。設定に「iCloud に入っていません」 |
| 7 | Apple ID の切り替え | 別の Apple ID に替える | 前の人の保存が混ざらない（アカウントの変更の通知で、雲の読みを止める） |
| 8 | バックアップからの復元 | iCloud のバックアップから新しい端末を作る | 何が戻るかを記録（UserDefaults・localStorage） |
| 9 | 承認と保留（Ask to Buy） | 子のアカウントで買い、親が後で承認 | 承認の後に届いた付与も雲に載る |
| 10 | 審査の返答の材料 | 設定の「iCloud に保存」の画を撮る | §5 の説明に添える |

## 6.5 プライバシーの申告（App Privacy）・ポリシー・表示の頁への影響

- **App Privacy（App Store Connect の「収集するデータ」）**：
  - Apple の頁は、作り手と提携先が集めるデータを、任意の開示の条件に当たる物を除いて全部申告せよ、とする。また、CloudKit など Apple の枠組みから自分のアプリについてのデータを集めるなら申告せよ、とも書く（[App privacy details on the App Store](https://developer.apple.com/support/app-privacy-on-the-app-store)、要約のみ）。
  - 鍵と値（KVS）の保存は、遊ぶ人の iCloud の中に置かれる。作り手の手元の機械では読めない（作り手が読む口を作らない）。そのため「集める」に当たらない、という読みが一般にある。根拠は、Apple の定義の「読める形で、要求に応えるより長く置く」に当たらない事［第三者の解説の要約。[Tealium](https://docs.tealium.com/platforms/ios-swift/privacy-manifests/)］。
  - ただし Apple の本文で、CloudKit や iCloud の私用の置き場が除外されるとは確かめられなかった（[forums 710456](https://developer.apple.com/forums/thread/710456)）。
  - **推し：申告は「データを収集しない」のまま。** その上で、冬休みに Apple の今の定義の本文を照らす（§6 の #11）。迷う時は「ゲームの内容（Gameplay Content）・アプリの機能・ユーザーに紐づかない」で申告する方が安全［推し］。
- **プライバシーポリシー**（`privacy/index.html`）：今は「端末の中だけに保存します。外へ送りません」と書いている。引き継ぎを入れる時に、次の 1 段を足す。
  - 文案：「iCloud に入っている場合は、同じ内容を、利用者の iCloud（Apple のサービス）にも保存し、同じ Apple ID の端末へ引き継ぎます。開発者はこの内容を読みません」。
- **資金決済法の表示**（`legal/shikin/`、docs/171 §7.1 の文面）：「アプリを削除すると、玉鋼も消えます〔機種の移行・復元の仕組みを作るなら書き換える〕。端末の外へは送らないため、開発者が残高を復元することはできません」は、引き継ぎを入れる時に書き換える（MK へ）。
  - 文案：「iCloud に入っている場合は、同じ Apple ID の端末へ引き継がれます。iCloud を使わない場合、アプリを削除すると玉鋼も消えます」。
- **アカウントの削除（5.1.1(v)）**：アプリの中のアカウントを作らないので、当たらないと読む［推測］。設定に「iCloud の保存を消す」を置く（§4）。

| # | 確かめる事（§6 に足す） | やり方 | 合格の線 |
|---|---|---|---|
| 11 | App Privacy の定義 | App Store Connect の申告の画面と、Apple の今の定義の本文を照らす | 「収集しない」でよいか、申告の項目が決まる |

## 7. 作る順（統括の割り振りのための目安）

1. JS の合わせる関数（§3）を先に作り、殻なしで試す（2 つの保存を作って合わせる道具の試し。qa に足す）。
2. Swift のプラグインと権限（§4 の 1・2）。シミュレーターでは iCloud が不安定なので、実機の冬休みに合わせる。
3. 設定の 1 行と記録（§4 の 4）。

## 8. 作った物（P3、2026-12-14。旗の陰、既定は切）

| 物 | 置き場 | 中身 |
|---|---|---|
| Swift のプラグイン | `app/plugins/kz-cloud/`（`ios/Sources/KzCloudPlugin/KzCloudPlugin.swift`・`Package.swift`・`package.json`） | `get`・`set`（1 MB を越えたら失敗）・`available`・出来事 `changed`（server・initial・quota・account）。`package.json` の依存 `"kz-cloud": "file:plugins/kz-cloud"`。`npx cap update ios` で `CapApp-SPM/Package.swift` に足した |
| 権限 | `app/ios/App/App/App.entitlements` | `com.apple.developer.ubiquity-kvstore-identifier`。**Xcode の署名にはまだ繋いでいない**（`CODE_SIGN_ENTITLEMENTS` を足すのは、App ID に iCloud を付けた後。先に繋ぐと署名が通らない）。冬休みに Signing & Capabilities で iCloud の「Key-value storage」を入にする |
| JS | `app/web-native/kz-cloud.js` | §3 の合わせ方（`merge`）と、起動・隠れた時・閉じる時・30 秒ごと・購入の付与の直後に書く口。雲が外から変わったら、ホームにいる時だけ合わせて読み直す。Apple ID が替わったら、その起動の間は読みも書きも止める |
| 旗 | `scripts/copy-web.mjs` が書く `native/flags.js` の `cloud` | `KZ_CLOUD=1 npm run copy-web` の時だけ入。既定は切（kz-cloud.js は何もしない） |
| 設定の 1 行 | `js/home.js` の `cloudItem` | 「引き継ぎ：iCloud に保存中／iCloud に入っていません」。kz-cloud.js が動いている時だけ出る |
| 試し | `app/scripts/cloud-merge-check.mjs`（合わせ方 17 項目）、`app/scripts/cloud-check.mjs`（真似た KzCloud で 15 項目：新しい端末・合わせる・二重に足さない・Apple ID の切り替え・旗が切） | どちらも全部通る。本物の iCloud（同期の遅れ・2 台）は §6 の実機で |

残り（作っていない）：プライバシーポリシーと資金決済法の頁の書き換え（§6.5。資金決済法の頁は差し替え用の文を頁の中に書き置いた）。

## 9. 追記：「iCloud の保存を消す」と「購入を復元」（P3、2026-12-14、統括の定時点検の頼み）

### 9.1 iCloud の保存を消す（作った）

- 設定の「その他」の行「iCloud の保存」。kz-cloud.js が動いている時（アプリで `KZ_CLOUD=1`）だけ出る。Web と旗が切の時は今までどおり何も出ない（既定の動きは変えない）。
- 状態の字：「iCloud に保存中」／「iCloud に入っていません」／「この端末は iCloud に保存していません」。
- 「削除する」は二度押し（進行の削除と同じ型）。一度目で「もう一度押すと、iCloud の保存を削除します。この端末の保存は残ります。」が出て、4 秒で戻る。
- 消すと：雲の値を消し（KzCloud の `clear`、Swift に足した）、この端末は雲へ書かない（`kz.cloud.optout`）。釦は「保存する」に替わり、押すと戻る（また書く）。この端末の保存はそのまま。
- 試し：`app/scripts/cloud-check.mjs` に 2 項目（消すと雲が消えて書かない、戻すとまた書く）。全部で 17 項目が通る。
- 画：`prototype/slice2/shots/p4/cloud_settings.jpg`（左から、前・後・一度押した所・消した後、の 4 枚。店の画は右端。店は変えていない）。

### 9.2 購入を復元（置かない、と判断した）

- 今の App 内課金の品は全部が消耗型（Consumable）：玉鋼 4 つ（`kazekiri.tama.*`、docs/114 §3）と、復活の札（`kazekiri.cont.1`、docs/134 §2.3）。消耗型でない品（非消耗型・自動更新・更新なしの定期）は無い。
- Apple の文書は、消耗型は復元できない品だとしている。`restoreCompletedTransactions` は「復元できない物（更新なしの定期・消耗型）を復元しようとした時は何もしない」（[Restoring purchased products](https://developer.apple.com/documentation/storekit/restoring-purchased-products)、要約のみ）。WWDC22（[What's new with in-app purchase](https://developer.apple.com/videos/play/wwdc2022/110404/)、要約のみ）も、復元の対象は非消耗型・更新なしの定期・自動更新の定期だとする。
- 審査ガイドライン 3.1.1 の「復元できる品には復元の仕組みを」（第三者の引用の要約）にも、復元できる品が無いので当たらない。
- **判断：店に「購入を復元」の釦は置かない。** 置いても押すと何も戻らず、Apple の ID を聞かれるだけになる（Apple は起動の時に自動で復元しないよう勧めている。同じ要約）。
- 気を付ける所（§5 の続き）：玉鋼で打った刀は消えない持ち物で、審査で「復元が要る」と言われた例の報告がある［逸話］。答えは、iCloud の引き継ぎ（この文書）と、返答の材料（§6 の #10）。
- 将来、非消耗型の品（例：広告を消す、追加のステージ）を足す時は、その時に釦を置く。

