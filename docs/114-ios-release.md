# 114 iOS アプリにして App Store へ出す（道 A：Capacitor ＋ GitHub Actions の Mac → TestFlight）

2026-12-09、オーナーの決定（docs/01）：App Store に出す。GitHub Actions の macOS ランナーでビルドし、TestFlight へ上げる。オーナーは Mac を使わない。
この文書は、作った物・決めた事・オーナーが手でやる事・審査で落ちやすい所をまとめる。

**状態（2026-12-09）**：設定・コード・ワークフローは書いた。Linux の入れ物で確かめられる所（§6）は確かめた。**Xcode でのビルド・署名・TestFlight への送信は、まだ 1 回も通していない（未確認）**。最初の実行で直す所が出る見込みが高い。

---

## 0. オーナーが手でやること（短く）
1. Apple Developer Program に登録する（§5.1）
2. 識別子（バンドル ID）を登録し、App Store Connect でアプリの記録を作る（§5.2）
3. 有料 App の契約・税・口座を済ませ、玉鋼の品（消耗型）を作る（§5.3）
4. API キー（役割は Admin）を作り、.p8 を落とす（§5.4）
5. GitHub の Secrets に 5 つ入れる（§5.5）
6. Actions で「iOS → TestFlight」を動かす（§5.6）
7. iPhone の TestFlight で受け取って遊ぶ（§5.7）
8. 審査に出す前に、素材の権利を決める（§9）。特に VRoid の見本（A・B・C）は、利用条件の原文を読み、ピクシブに確かめる（オーナーの判断待ち）

---

## 1. 全体の形
```
prototype/slice2（遊びの本体、Web 版と同じ物）
   └ app/scripts/copy-web.mjs ─→ app/www（アプリに入れる web。外へは何も読みに行かない）
        └ npx cap sync ios ─→ app/ios/App（Xcode の計画。Capacitor 8.6.3、Swift のパッケージ）
             └ .github/workflows/ios.yml（macos-26 のランナー）
                  archive → export（署名）→ TestFlight へ送る
```
- Capacitor は **8.6.3** に固定した。9 は 2026-11-30 に出たばかりで、課金のプラグインが 8 までしか対応していない（`capacitor-plugin-cdv-purchase` 13.20.0 の peerDependencies は `^6 || ^7 || ^8`）。
- App Store へ上げるアプリは、2026-04-28 から Xcode 26 以降・iOS 26 SDK 以降でビルドする決まり（出典：[Apple「SDK minimum requirements」](https://developer.apple.com/news/upcoming-requirements/?id=02032026a)、[Submitting](https://developer.apple.com/app-store/submitting/)）。ランナー `macos-26` の既定の Xcode は 26.6（出典：[actions/runner-images の macOS 26 arm64](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md)）。

## 2. アプリの包み（app/）
| 物 | 中身 |
|---|---|
| `app/package.json` | Capacitor 8.6.3（core・ios・cli）、`capacitor-plugin-cdv-purchase` 13.20.0、`@capacitor/preferences` 8.0.1、`@capacitor/haptics` 8.0.2（振動。§7）。版はすべて固定 |
| `app/capacitor.config.json` | appId は仮の `com.example.kazakiri`（本物は Secrets の `IOS_BUNDLE_ID` で、CI の中だけ差し替える）。表示名「風切」。webDir `www`。起点 `capacitor://localhost`（**変えない**：保存はこの起点に結び付く）。安全域は web の側で受ける（`contentInset: never`） |
| `app/scripts/copy-web.mjs` | slice2 → `www/` へ写す。道具・撮った画・`sw.js`・設計の絵・`?orig` 用の VRM は写さない。`prototype/slice/assets` → `www/slice/assets`（main.js の `'../slice/assets/'` は根より上に出ないので `capacitor://localhost/slice/assets/` になる＝本体のコードを変えずに読める）。`www/index.html` の boot.js の前に `native/flags.js`（開発者モードを開けるか。環境変数 `KZ_DEV=1` の時だけ `dev: true`、既定は閉じる）と `native/kz-save.js` を差し込む。許諾の全文（`assets/fonts/OFL-*.txt`）は `.txt` でも写す（§9）。写した後、sw.js の一覧（オフラインで遊ぶのに要る物の全部、232 個）が揃っているか、外へ読みに行く URL が無いかを確かめる |
| `app/ios/App` | `npx cap add ios` で作った Xcode の計画を直した物（下の表）。コミットする（Capacitor の普通の扱い）。`public/`・生成される設定はコミットしない（`app/.gitignore`、`app/ios/.gitignore`） |
| `app/web-native/kz-save.js` | 保存の控え（下の「保存」） |
| `app/iap.config.json` | 玉鋼の品の表（§3） |
| `app/scripts/native-assets.mjs` | アイコン（1024×1024、アルファなし）と起動画面の絵を `assets/brand/icon.svg` から描く。元の絵を変えた時だけ実行してコミット |
| `app/scripts/check-config.mjs`・`iap-check.mjs`・`offline-check.mjs` | 確かめの道具（§6） |

Xcode の計画で直した所：
- **縦だけ**（Info.plist の `UISupportedInterfaceOrientations` を縦 1 つに）、**iPhone だけ**（`TARGETED_DEVICE_FAMILY = 1`。iPad の画面の写しが要らなくなる）、**最低 iOS 16.4**（import map が要る。boot.js の「iOS 16.4 以降が必要です」と揃える）。
- **画面**：`GameViewController`（`AppDelegate.swift` の末尾、Main.storyboard がこの class を使う）。状態表示を隠す、ホームの横線を薄くする、画面の上下の端のはじきを先に遊びへ渡す（OS の操作は 2 回目で効く）。
- **ノッチと安全域**：Capacitor は web を画面いっぱいに置く（`contentInset: never`）。index.html は `viewport-fit=cover` で、各画面は `env(safe-area-inset-*)` で避ける（今の Web 版と同じ作り）。
- **起動画面**：藍墨（#0d0a1c）の地の中央にアイコン（Web 版の iOS の起動画像 tools/icons.js と同じ見え方）。そのまま web の起動の一枚目（#splash）へつながる。web の地の色も #0d0a1c（`backgroundColor`）。
- **暗号の申告**：`ITSAppUsesNonExemptEncryption = false`（独自の暗号を使わない。毎回の「輸出コンプライアンス」の問いを省く。出典：[ITSAppUsesNonExemptEncryption](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)）。
- 表示は日本語（`CFBundleDevelopmentRegion = ja`）、画面は暗い色（`UIUserInterfaceStyle = Dark`）。

遊びの本体（prototype/slice2）への変更は 4 つだけ：
- `js/boot.js`：Capacitor の中（`Capacitor.isNativePlatform()`）では service worker を登録しない（WKWebView では効かない。全部を同梱しているので要らない）。失敗の画面で「インターネットに接続して」と言わない。
- `js/iap.js`（新）：購入の口（§4）。Web では何もしない。
- `index.html`：`<script src="js/iap.js">` の 1 行。
- `js/dev.js`：入口の判定の数行（2026-12-09）。Capacitor の中では、左上の隅の長押し・`?dev`・`R.dev.openPanel()` のどれでも開かない（`LOCKED`）。開けるのは `native/flags.js` が `dev: true` のビルドだけ（§5.6 の `dev`）。Web 版は今までどおり開く。各担当が足した欄には触れていない。

**保存（localStorage）が消えないか**：
- Capacitor の WKWebView は既定の置き場（`WKWebsiteDataStore.default()`＝端末に残る置き場）を使う（`@capacitor/ios` 8.6.3 の `CAPBridgeViewController.swift` を読んで確かめた。消える置き場 `nonPersistent()` は使っていない）。置き場はアプリの中にあり、アプリを消すと一緒に消える。
- ただし、Apple は WKWebView の localStorage がアプリを消すまで必ず残ると約束していない。WebKit は「追跡の防止（ITP）は WKWebView のアプリでも既定で効く」と書いている（出典：[WebKit「App-Bound Domains」](https://webkit.org/blog/10882/app-bound-domains/)）。Safari では、使われないサイトの localStorage を 7 日で消す決まりがある（出典：[WebKit「Full Third-Party Cookie Blocking and More」](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)）。アプリの中の `capacitor://localhost` にこれが効くかは、公式の文書では確かめられなかった。
- そこで保険を入れた：`kz-save.js` が `kazekiri.` で始まる鍵（進み・成長・設定・音・購入の台帳）を、端末の設定の置き場（`@capacitor/preferences`＝UserDefaults）にも控える（画面が隠れた時・閉じる時・30 秒ごと・購入の付与の直後）。起動の時に localStorage が空で控えがあれば、戻して 1 回読み直す。空の保存で控えを上書きはしない。
- **実機で確かめること（未確認）**：遊ぶ → アプリを閉じる → 端末を再起動 → 開いて進みが残る。アプリを消して入れ直すと消える（UserDefaults もアプリと一緒に消える）。

## 3. 玉鋼の品（App 内課金）
- 型は **消耗型（Consumable）**。買うと玉鋼が増え、使えば減る（App Store Connect の「消耗型」。出典：[In-App Purchase の型](https://developer.apple.com/help/app-store-connect/reference/in-app-purchase-types/)）。
- 品の ID は `app/iap.config.json` に置く。App Store Connect の「製品 ID」と同じ文字にする。

| packId（遊びの側） | 製品 ID（App Store Connect） | 玉鋼 | 値段の帯（案。決めるのはオーナー） |
|---|---|---|---|
| `tama_s` | `kazakiri.tama.s` | 120 | 160 円 |
| `tama_m` | `kazakiri.tama.m` | 650 | 800 円 |
| `tama_l` | `kazakiri.tama.l` | 1,400 | 1,600 円 |
| `tama_xl` | `kazakiri.tama.xl` | 4,200 | 4,500 円 |
| `cont_1` | `kazakiri.cont.1` | （復活の札 1 枚） | 160 円 |

**綴りの注意（2026-12-22 に直した）**：製品 ID は **kazakiri**（ka-za-ki-ri）。前の版のこの表は kazekiri と誤っていた。その綴りで作ると、アプリは品を見つけられず購入が全部失敗する。正は `app/iap.config.json`。

- 一振り 100 玉鋼・十振り 900 玉鋼（docs/110 §8）に対して、最小の包みで一振り、`tama_l` で十振り＋α になる量にした（案）。値段と量はオーナーが決める（docs/111 §6）。変えたら `iap.config.json` の `tama` を直す。値段はコードに書かない（画面には App Store から読んだ値段を出す）。
- 製品 ID は、一度作ると消しても同じ ID を使い直せない（App Store Connect の決まり）。上の ID で作ることを勧める。

## 4. 課金の作り（js/iap.js）
### 4.1 プラグインの選定：`capacitor-plugin-cdv-purchase` 13.20.0
| 候補 | 外のアカウント | StoreKit | 決め手 |
|---|---|---|---|
| **capacitor-plugin-cdv-purchase**（cordova-plugin-purchase の Capacitor 版、MIT） | 要らない | **StoreKit 2** | Capacitor の素の作り（Cordova の層なし）、Swift のパッケージ（Package.swift）付き＝CocoaPods が要らない。**finish を自分で呼ぶ作り**（付与の後に finish できる）。起動時に未完了の消耗型をもう一度届ける（StoreKit 2 の `Transaction.unfinished`）。購入の結果を「取り消し」「承認待ち」「失敗」に分けて返す |
| cordova-plugin-purchase（Cordova 版） | 要らない | StoreKit 1 | 同じ作者の古い方。Cordova の層を通す。StoreKit 1 は古い作り |
| RevenueCat（@revenuecat/purchases-capacitor） | **要る** | — | 外のアカウントが要るので外した |

- JS の側は、プラグインの大きな JS（store.js、約 9,700 行）を使わず、native の口（`Capacitor.Plugins.PurchasePlugin` の `init`・`load`・`purchase`・`finish` と出来事 `transactionUpdated`）を直に使う。理由：finish の時期と二重の付与の守りを自分の台帳で決めたい。版を固定しているので口は変わらない（版を上げる時は `iap-check.mjs` を本物の口に合わせて見直す）。
- 署名の確かめ：StoreKit 2 が端末の中で取引の署名（JWS）を確かめる。プラグインは確かめられなかった取引も「購入済み」として渡すので、JS では中身（取引 ID・品 ID・型）が届いた知らせと合うかだけを見る。**外の検証のサーバは持たない**（玉鋼は端末の中だけの値で、改ざんの損はゲームの中に留まる）。

### 4.2 順序（二重の付与と取りこぼしを防ぐ）
1. 取引が届く：購入の直後／起動時に未完了の物（前の起動で finish の前に落ちた物）／後から承認された物（承認と保留＝Ask to Buy、追加の認証、通信切れの後）。
2. 台帳 `kazekiri.iap.v1`（localStorage、控えは kz-save）にその取引 ID があれば、付与せずに finish だけする。
3. 無ければ `R.meta.add('tama', n, 'iap')` → 台帳に書く（同じ同期の処理の中）→ 控えへすぐ書き出す。
4. **その後で finish する**。成長の口（R.meta）がまだ無い時・付与で例外が出た時は finish しない（StoreKit が次の起動でもう一度届ける）。
- 二度押し：手続きの途中は `busy` を返す。取り消し：`cancelled`（付与なし・finish なし）。失敗：`failed`。通信切れ（品が読めない・購入の例外）：`offline`。承認待ち：`pending`（承認されたら後から届き、`iap:granted` の `late: true` を出す）。

### 4.3 成長の担当（meta.js）との約束
meta.js の `purchase(packId)` の頭に、次の 1 行だけを足す（meta.js がまだ main に無いので、成長の担当が足す）：
```js
const viaStore = R.iap && R.iap.route(packId); if (viaStore) return viaStore;   // iOS アプリでは StoreKit（js/iap.js、docs/114 §4）。Web は null＝この下の「準備中」
```
- 返す値：`Promise<{ ok:true, packId, tama, txid } | { ok:false, packId, reason, message }>`。
- **玉鋼はもう足してある**（iap.js が `R.meta.add('tama', n, 'iap')` を呼ぶ）。meta.js は結果を受けて画面を出すだけで、**もう一度足さない**。`add` の種類の名は `'tama'` を使う（違う名にするなら iap.js の 1 か所を直す）。
- `reason === 'cancelled'` の時は何も言わない（自分で取り消した）。他は `message`（普通の日本語）を出す。
- 値段は `R.iap.price(packId)`（App Store の表示の値段、例「¥800」）か `await R.iap.products()` を出す。Web では null。
- 買う画面の外で届いた物（承認待ちの後など）は、出来事 `iap:granted`（`late: true`）で知らせる。`meta:tama` も meta.js が出すはず。
- packId は `tama_s`・`tama_m`・`tama_l`・`tama_xl`（§3）。

### 4.4 購入の復元が無いことの説明（審査で聞かれた時）
玉鋼は消耗型なので、復元の仕組みは要らない。審査ガイドライン 3.1.1 は「復元できる App 内課金」に復元の仕組みを求める（出典：[App Review Guidelines 3.1.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase)）。消耗型は復元できない（出典：[Apple サポート「App 内課金の購入」](https://support.apple.com/102383)：「消耗型の購入は復元できません」の趣旨）。審査の「メモ」に次を書く：

> 本アプリの App 内課金は、ゲーム内の通貨「玉鋼」の消耗型の品だけです。非消耗型・サブスクリプションはありません。消耗型は復元の対象ではないため、「購入を復元」のボタンは置いていません。購入した玉鋼は端末に保存され、期限で消えることはありません（ガイドライン 3.1.1）。

（購入した通貨を期限で消さないことも 3.1.1 の決まり。今の作りに期限は無い。）

## 5. オーナーの手順（順番どおり）
### 5.1 Apple Developer Program に登録する
1. 2 ステップ確認を有効にした Apple アカウントで、[Apple Developer Program の登録](https://developer.apple.com/programs/enroll/) を開き「Start your enrollment」。または iPhone の「Apple Developer」アプリから登録する。
2. 個人で登録すると、App Store の「販売元」に**本名**が出る（同じページ）。会社で出すなら D-U-N-S 番号が要る。
3. 年会費は 99 USD（国ごとの値段は登録の画面に出る）。
- 登録が済むまで、以下はできない。

### 5.2 バンドル ID を決めて、アプリの記録を作る
- **バンドル ID の決め方**：逆さのドメインの形で、世界で 1 つ。持っているドメインが無ければ `com.<自分の英字の名>.kazakiri` などでよい（例：`com.taro.kazakiri`）。**後から変えられない**。メールアドレスなどの個人の情報は入れない。リポジトリには書かず、§5.5 の Secrets にだけ入れる。
1. [Certificates, Identifiers & Profiles](https://developer.apple.com/account/resources/identifiers/list) →「Identifiers」→「+」→「App IDs」→「App」→ Description「Kazakiri」、Bundle ID は「Explicit」で上の ID → Capabilities で **iCloud に印を付ける**（機種変更の引き継ぎに使う。印を付けるだけでよく、CloudKit の入れ物は作らない。In-App Purchase は既定で入っている）→「Register」（出典：[Register an App ID](https://developer.apple.com/help/account/identifiers/register-an-app-id/)）。
2. [App Store Connect](https://appstoreconnect.apple.com/) →「アプリ」→「+」→「新規 App」：プラットフォーム iOS、名前「風切 KAZAKIRI」（App Store の名前。他と重なると使えない）、プライマリ言語「日本語」、バンドル ID は 1 で作った物、SKU は `kazakiri`、ユーザアクセス「フルアクセス」→「作成」（出典：[Add a new app](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app)）。

### 5.3 契約と、玉鋼の品を作る
1. App Store Connect →「ビジネス」→ **有料 App 契約（Paid Apps Agreement）** に同意し、税と口座を入れる。これが有効でないと、App 内課金を出せない・審査で課金が動かない（出典：[Sign and update agreements](https://developer.apple.com/help/app-store-connect/manage-agreements/sign-and-update-agreements)、[App Review：Configure In-App Purchases](https://developer.apple.com/help/app-review/before-submitting-for-review/configure-in-app-purchases)）。
2. アプリ →「収益化」の下の「App 内課金」→「+」→ 種類「消耗型」、参照名「玉鋼 650」など、製品 ID は §3 の表のとおり（例 `kazakiri.tama.m`）→「作成」（出典：[Create consumable or non-consumable In-App Purchases](https://developer.apple.com/help/app-store-connect/manage-in-app-purchases/create-consumable-or-non-consumable-in-app-purchases)）。5 つ作る。
3. 各品に：値段（§3 の案から選ぶ）、表示名と説明（日本語。例「玉鋼 650」「刀を打つための玉鋼が 650 届きます」）、審査用のスクリーンショット（買う画面の写し）を入れる。
4. **最初の App 内課金は、新しい版と一緒に審査に出す**（出典：[Submit an In-App Purchase](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase)）。版の審査の画面の「App 内課金」の欄で 5 つを選ぶ。
- 品の情報の変更がサンドボックスに届くまで、最大 1 時間かかる（同じ出典）。

### 5.4 API キーを作る（役割は Admin）
1. App Store Connect →「ユーザとアクセス」→「統合」→「App Store Connect API」→「チームキー」→「API キーを生成」（初めてなら「アクセスをリクエスト」）。
2. 名前「GitHub Actions」、アクセス **Admin** →「生成」（出典：[App Store Connect API](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api)。キーを作れるのは Account Holder か Admin）。
3. 一覧の「キー ID」と、上の「Issuer ID」を控える。「API キーをダウンロード」で `AuthKey_XXXXXXXXXX.p8` を落とす。**ダウンロードは 1 回しかできない**。
- **なぜ Admin か（App Manager では足りない）**：このワークフローは Apple の雲の配布証明書（cloud-managed distribution certificate）で署名する。この証明書を使う役割は「Account Holder か Admin」（出典：[Cloud-managed certificates](https://developer.apple.com/help/account/certificates/cloud-managed-certificates)）。App Manager や Developer のキーでは `Cloud signing permission error` になると報告がある（出典：[Apple Developer Forums 698117](https://developer.apple.com/forums/thread/698117)）。チームキーは全部のアプリに効き、後から役割を変えられない（同じ出典 App Store Connect API）。
- Admin のキーは強い。漏れたら同じ画面ですぐ「取り消す」。チャット・メール・リポジトリに貼らない。

### 5.5 GitHub の Secrets に入れる
リポジトリ →「Settings」→「Secrets and variables」→「Actions」→「New repository secret」で 5 つ：

| 名前 | 中身 |
|---|---|
| `ASC_KEY_ID` | §5.4 のキー ID（10 文字） |
| `ASC_ISSUER_ID` | §5.4 の Issuer ID（UUID の形） |
| `ASC_KEY_P8` | .p8 を base64 にした物（下）。.p8 の中身をそのまま貼っても動く |
| `APPLE_TEAM_ID` | [Membership details](https://developer.apple.com/account#MembershipDetailsCard) の「Team ID」（英大文字と数字の 10 文字） |
| `IOS_BUNDLE_ID` | §5.2 のバンドル ID |

- base64 にする：Windows なら PowerShell で `[Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXXXXXXXX.p8")) | Set-Clipboard`（写しがクリップボードに入る）。
- 入れた後、.p8 は安全な所に保管するか消す（GitHub からは読み出せない）。

### 5.6 ワークフローを回す
- 手で：GitHub →「Actions」→「iOS → TestFlight」→「Run workflow」。版（空なら自動）、署名の仕方（既定 `export-signs`）、TestFlight へ上げる（既定で入）、Xcode の版（空なら既定）、開発者モードを開ける（`dev`、既定で切）。
- **`dev` を入れたビルドは、TestFlight で確かめる時だけに使い、審査には出さない**（左上の隅の長押しで開く。ガイドライン 2.5.19、§7）。結果の要約に太字で出る。ipa の中の `public/native/flags.js` が入力どおりかをワークフローが確かめる。タグのビルドは必ず閉じる。
- タグで：`v1.0.0` の形のタグを push すると、その版で上げる。
- 版の番号：タグ → 手で入れた版 → 最後の v タグの末尾を 1 上げた物 → `app/package.json` の version（今は 1.0.0）。ビルドの番号：`<実行の通し番号>.<再実行の回数>`（毎回上がる）。
- 時間は 20〜40 分の見込み（未確認）。
- 署名の仕方：
  - `export-signs`（既定）：署名せずに archive し、書き出しの時に Apple の雲の配布証明書で署名する。**開発用の証明書も、端末の登録も要らない**。
  - `auto`：archive の時から自動署名する。開発用のプロファイルを作るので、**登録した端末が 1 台以上要る**（端末が無いと「Your team has no devices」で止まる。出典：[Apple Developer Forums 718681](https://developer.apple.com/forums/thread/718681)）。`export-signs` が通らない時の予備。
- 送り方：`xcrun altool --upload-app`（API キー）。通らなければ自動で fastlane（`upload_to_testflight`、ランナーに入っている）で送り直す。

### 5.7 TestFlight で受け取る
1. App Store Connect → アプリ →「TestFlight」。ビルドの処理（10〜30 分ほど）が済むのを待つ。
2. 「内部テスト」→「+」でグループを作り、自分（App Store Connect の利用者）を入れる。ビルドをグループに足す（出典：[Add internal testers](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers)）。
3. iPhone に App Store から「TestFlight」を入れ、届いた招待から「インストール」。
- TestFlight の中の購入は**サンドボックス**で、お金はかからない（出典：[Testing In-App Purchases with sandbox](https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox)）。

## 6. この入れ物で確かめた事、確かめていない事
確かめた（2026-12-09、Linux・headless Chromium）：
- `node scripts/check-config.mjs`：Capacitor の設定、Info.plist（縦だけ・暗号の申告・状態表示・版の番号の出所・使用の申告が無い）、Xcode の設定（iPhone だけ・iOS 16.4・仮のバンドル ID 2 か所・自動署名）、画面の class、Package.swift のプラグイン、アイコン 1024×1024 RGB、品の表、写した web。39 件すべて通った（開発者モードが閉じていること・dev.js の判定・許諾の全文の同梱を含む）。
- `node scripts/copy-web.mjs`：253 個・44MB。sw.js の一覧 232 個が全部ある。外へ読みに行く URL 0（共有のカードの meta と、外の案内のリンクと、音の出典の記録は除く）。
- `node scripts/offline-check.mjs`：写した web を 127.0.0.1 から出し、外への要求を全部止め、アプリの中を真似て（Capacitor の口・WKWebView の名乗り）開いた。本編が立ち上がる（約 30 秒、ソフトウェアの WebGL）、外への要求 0、404 0、service worker の登録 0、失敗の画面なし、ホーム画面への追加の案内なし、購入の口がアプリの形で立ち上がる、例外 0。開発者モード：既定のビルドでは隅を 1.3 秒押しても `R.dev.openPanel()` でも開かない、`KZ_DEV=1` のビルドでは両方で開く（両方の写しで確かめた）。
- `node scripts/iap-check.mjs`：真似た StoreKit で 27 件。Web では何もしない／成功で付与 1 回・finish は付与の後・台帳と控え／二度押し／取り消し・失敗・通信切れ／承認待ちの後に届く／付与の後に落ちて finish が届かない → 次の起動で二重に付与しない／成長の口が無い間は finish しない／保存が消えた時に控えから戻る。
- ワークフローの YAML：`actionlint` 1.7.7 ＋ shellcheck で 0 件（`macos-26` の名は actionlint が古くて知らないだけ。runner-images に載っている）。API キーの置き方（base64・中身そのまま）は使い捨ての鍵で確かめた。
- `npx cap add ios`・`npx cap sync ios` は Linux でも通り、Package.swift に 2 つのプラグインが入る。

確かめていない（Mac・Xcode・Apple のアカウントが要る）：
- **Xcode のビルド（Swift のパッケージの解決・コンパイル）、署名（特に `export-signs`）、ipa の書き出し、TestFlight への送信**。
- 本物の WKWebView での表示・速さ・音・安全域・端の操作（`GameViewController`）・起動画面のつながり。
- 本物の StoreKit（サンドボックス）での購入・取り消し・承認待ち・未完了の再配達。プラグインの native の口は、版 13.20.0 の Swift のソースを読んで真似た。
- localStorage が端末の再起動の後も残ること（§2）。

## 7. 審査で落ちやすい所
- **4.2 最低限の機能**：「Web サイトを包み直しただけ」は落ちる（出典：[Guidelines 4.2](https://developer.apple.com/app-store/review/guidelines/#minimum-functionality)）。このアプリは全部を同梱して通信なしで動く 3D のゲームで、Web のページを読みに行かない。審査のメモに「オフラインで遊べるゲーム。web の部品は全部アプリに入っている」と書く。
- **2.5.19 隠れた機能（対応済み、2026-12-09）**：ガイドラインの原文は「Don't include any hidden, dormant, or undocumented features in your app; your app's functionality should be clear to end users and App Review.」（出典：[Guidelines 2.5.19](https://developer.apple.com/app-store/review/guidelines/)。以前の版で 2.3.1 にあった文で、今は 2.5.19。2.3.1 は今「新しい機能を審査のメモに具体的に書く」「誤解させる宣伝をしない」）。開発者モード（dev.js、左上の隅を 1 秒長押し、docs/78 §45）は玉鋼や刀を只で得る道にもなるので、**アプリの版では開かないようにした**（§2）。TestFlight の確かめ用だけ `dev` で開ける（§5.6）。
- **3.1.1 課金**：玉鋼（ゲーム内の通貨）は App 内課金で売る。外の支払いへの案内は置かない。**ガチャ（鍛冶）の率は、打つ前の画面に全部出す**（「ランダムな品を買わせる仕組みは、購入の前に各品の率を示す」。出典：[Guidelines 3.1.1](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase)。docs/110 §3）。買った通貨は期限で消さない。復元は §4.4。
- **2.1 完全さ**：審査の人が買う画面まで行けるようにする。docs/110 §8 で「買う入口は玉鋼が足りない所」と「左上の玉鋼を押す」に決めた。審査のメモに道順（例：ホーム左上の玉鋼を押す → 買う画面）を書く。有料 App 契約が有効でないと、審査で課金が動かず落ちる（§5.3）。
- **5.1 プライバシー**：
  - プライバシーポリシーの URL を App Store Connect に入れ、**アプリの中からも開けるようにする**（出典：[Guidelines 5.1.1(i)](https://developer.apple.com/app-store/review/guidelines/#privacy)）。案として `privacy/index.html`（GitHub Pages で `https://odennopython.github.io/project_CLEF/privacy/`）を置いた。アプリの中の入口（設定の画面の 1 行）は UI の担当へ。
  - App のプライバシーの申告は「**データを収集していません**」。このゲームは外へ何も送らない（§6 の確かめ：外への要求 0）。「収集」は端末の外へ送って残すことで、端末の中だけの処理は申告しない。支払いの情報は Apple が扱い、開発者は受け取らないので申告しない（出典：[App privacy details](https://developer.apple.com/app-store/app-privacy-details/)）。
- **年齢のレーティング**（案。答えるのはオーナー）：剣で斬り合う（人の形の相手、血は出ない、アニメ調）＝「アニメまたはファンタジーの暴力：頻繁」→ 13+。「リアルな暴力」は無し。ガチャ＝「ルートボックス（Loot Boxes）：あり」→ 9+（オーストラリアは 16+）。App 内課金：あり。合わせて **13+** になる見込み（出典：[Age ratings values and definitions](https://developer.apple.com/help/app-store-connect/reference/age-ratings-values-and-definitions)）。
- **スクリーンショットの寸法**（縦、PNG か JPEG、アルファなし、1 つの大きさに 1〜10 枚）：6.9 インチ相当の **1320×2868**（1290×2796・1260×2736 も可）を出す。「Dynamic Island（中）」の **1206×2622**（1179×2556 も可）が必須と書かれているので、こちらも出す。iPhone だけのアプリなので iPad の写しは要らない（出典：[Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications)）。撮り方は slice2 の道具（Playwright、縦 440×956・画素比 3 など）で作れる。
- **プライバシーマニフェスト（必須理由 API の申告。K4、2026-12-09）**：`app/ios/App/App/PrivacyInfo.xcprivacy` を足し、Xcode の Resources に入れた。中身は「追跡しない・追跡のドメイン無し・集めるデータ無し」と、**UserDefaults の理由 `CA92.1`（アプリ自身だけが読み書きする設定）** の 1 件。
  - 根拠：npm の tarball を取って中を見た（`npm pack`）。`@capacitor/ios` 8.6.3 の Capacitor と CapacitorCordova は、自分の `PrivacyInfo.xcprivacy`（中身は申告なしの空）を持つ。`capacitor-plugin-cdv-purchase` 13.20.0 と `@capacitor/haptics` 8.0.2 は、必須理由 API を使う記述が Swift のソースに無く、マニフェストも無い。**`@capacitor/preferences` 8.0.1 は `UserDefaults`（`PreferencesPlugin.swift`・`Preferences.swift`）を使うのに自分のマニフェストを持たない**。このアプリの `kz-save.js` が通して使う（§2）ので、アプリ側で申告する。App の Swift（AppDelegate・SceneDelegate）には対象の API が無い。ファイルの時刻・起動からの時間・ディスクの空きは、Swift・plugin のソースを grep して使用なし。web 側の localStorage は Apple の対象 API ではない。
  - 出典：[Describing use of required reason API](https://developer.apple.com/documentation/bundleresources/privacy_manifest_files/describing_use_of_required_reason_api)。**未確認**：この環境では頁の本文（`CA92.1` の説明の原文）を取れなかった（題しか返らなかった）。`CA92.1` が「アプリ自身だけがアクセスする情報」の理由、という点は記憶による。Xcode で開く時、または提出の時に、Apple の頁で照らすこと。
  - 確かめ：`check-config.mjs` に 3 件（中身・Resources への登録）を足した。pbxproj は手で足したので、**Xcode で開けること・ビルドの後に .app に PrivacyInfo.xcprivacy が入ることは未確認**（Mac が要る）。
- **振動（K4）**：`@capacitor/haptics` 8.0.2（`peerDependencies` は core >=8.0.0。latest の 9.0.0 は core >=9 なので使えない。`npm view` で見た）を足し、`CapApp-SPM/Package.swift` にも入れた（`cap sync` が書く形）。`js/home.js` の `haptic()`（振動の唯一の口。設定の「振動」切りを最初に見る）は、アプリの版（`Capacitor.isNativePlatform()`）では `Haptics.impact`（通常は LIGHT、`heavy` は MEDIUM）、Web は今まで通り（`navigator.vibrate`、無ければ switch の label）。**実機で震えることは未確認**。
- **輸出コンプライアンス**：`ITSAppUsesNonExemptEncryption = false` を入れた（§2）。
- **5.2 知的財産**：「Make sure your app only includes content that you created or that you have a license to use.」（出典：[Guidelines 5.2](https://developer.apple.com/app-store/review/guidelines/)）。素材ごとの判定は §9。**VRoid の見本は未解決**。

## 8. 付録
### 8.1 ファイルの一覧
- `.github/workflows/ios.yml`：ワークフロー
- `app/ios/App/App/PrivacyInfo.xcprivacy`（§7）
- `app/`：package.json・package-lock.json・capacitor.config.json・iap.config.json・.gitignore・scripts/（copy-web・check-config・iap-check・offline-check・native-assets・lib/serve・lib/mock-native）・web-native/kz-save.js・ios/（Xcode の計画）
- `prototype/slice2/js/iap.js`、`js/boot.js`（2 行）、`index.html`（1 行）、`js/dev.js`（入口の判定の数行）、`sw.js`（一覧の更新）
- `privacy/index.html`：プライバシーポリシーの案

### 8.2 手元での使い方
```sh
cd app
npm ci
node scripts/copy-web.mjs        # slice2 → www（確かめ付き）。KZ_DEV=1 を付けると開発者モードを開ける写し
node scripts/check-config.mjs    # 設定
node scripts/iap-check.mjs       # 課金の順序（真似た StoreKit）
node scripts/offline-check.mjs   # 通信なしで立ち上がるか（画は app/build/）
npx cap sync ios                 # www → ios/App/App/public、Package.swift
```
- slice2 を変えても、アプリの側で直す物は無い（CI が毎回写す）。外の URL を読む作りを足すと copy-web が止める。
- 版を上げる：Capacitor は 3 つ（core・ios・cli）を同じ版に。課金のプラグインの版を上げる時は、Swift のソースの口と `scripts/lib/mock-native.js` を見比べる。

## 9. 権利：App Store で売るアプリに使ってよいか（2026-12-09 に調べた）
- 私は法律家ではない。**原文を読めた物**と**読めなかった物**を分けて書く。読めなかった物は「未確認」とする。
- この環境から読めなかった所：
  - `vroid.pixiv.help`：403 が返る。12-0x にも 403 だった（docs/78 §47.3）。
  - `hub.vroid.com`、`creativecommons.org`、`static.opengameart.org`：この環境の通信の許可に無い。
  - `opengameart.org` の FAQ 頁：403 が返る。
- Apple の決まり（原文、[App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) 5.2.1）：「Don't use protected third-party material such as trademarks, copyrighted works, or patented ideas in your app without permission」。審査では、許しを示せるようにしておく（5.2.2「Authorization must be provided upon request.」は外のサービスについての文）。

### 9.1 判定の一覧
| 物 | 判定 | やること |
|---|---|---|
| VRoid の見本 AvatarSample A・B・C（`assets/vrm/`） | **条件付き。利用条件の原文は今回読めていない（未確認）** | §9.2。出す前に、オーナーが原文を読む。有償の再配布に当たるかをピクシブに確かめる。公式の配布から取り直す |
| 曲：OpenGameArt の CC0（yoiyami・HydroGene ×2・cynicmusic・Joth、5 つ。HydroGene の 1 つは環と s4 の 2 か所で使う） | 使ってよい | 無し（表示は要らない。クレジットには出している） |
| 曲：OpenGameArt の OGA-BY 3.0（ISAo、6 つ） | 使ってよい。**表示が条件** | 表示はクレジットの画面に出ている（下の 9.3）。加工した旨も出すと丁寧 |
| 曲：OpenGameArt の CC-BY 3.0（Matthew Pablo「blackmoor-ninjas-battle-theme」、元の `bgm/s4.m4a`） | **外した（2026-12-09）** | 統括の判断で確実な側に倒した。s4 は CC0 の曲（HydroGene「JRPG Epic Rock Battle Theme #1」の後半）に差し替え、クレジットからも外れた（§9.3） |
| 効果音：freesound の CC0（50）・Kenney の CC0（16） | 使ってよい | 無し。ただし、各頁を読み直したのは私ではない。docs/90 §5 の記録（2026-12-07）による。2026-12-09 に音の担当が足した物（freesound 395864・724672・20108・689998・207387・616623・543773・574659、Kenney Impact Sounds の 11。同日の 2 回目に 107589・581594・515229・547414）は、各頁の許諾のリンクが CC0 1.0 である事を取る時に確かめた（[122](122-sound-direction.md) §9） |
| 効果音：効果音ラボ（37） | 使ってよい（原文を読んだ） | 音を自由に鳴らす画面（サウンドテスト等）を作らない。§9.4 |
| 書体：Shippori Mincho・Zen Kaku Gothic New（SIL OFL 1.1） | 使ってよい。**許諾の全文を同梱することが条件** | アプリの写しから全文が漏れていたので直した（§9.5） |
| three.js r187（MIT） | 使ってよい。**著作権の表示と許諾文を含めることが条件** | `LICENSE` を同梱、クレジットに全文がある。クレジットの年（2010–2025）を LICENSE の 2010-2026 に揃える（UI の担当へ） |
| @pixiv/three-vrm 3.6.1（MIT） | 使ってよい。条件は three.js と同じ | 同上（2019-2025 → 2019-2026） |
| three に付く部品（KTX2 の読み込みに使う）：Basis Universal の変換器、zstddec、ktx-parse | 条件付き | §9.6。表示と許諾の全文をクレジットに足す |

### 9.2 VRoid の見本 A・B・C
**読めた物（原文）**
- VRoid Studio のガイドライン（[vroid.com/studio/guidelines](https://vroid.com/studio/guidelines)、2023年12月21日改定）は、見本を別の条件に回している：「サンプルモデルやそこに含まれるテクスチャ等を利用する場合も、サンプルモデルの利用条件をご確認ください。」
  - リンク先は `https://vroid.pixiv.help/hc/ja/articles/4402394424089-AvatarSample-A-B-C`。
  - つまり、A・B・C の条件はこのヘルプ記事にあり、ガイドライン本体には無い。
- ファイルの中の VRM メタ（3 体とも同じ。docs/78 §47.3）：
  - `author: VRoid`、`allowedUserName: Everyone`
  - `commercialUssageName: Allow`、`violentUssageName: Allow`
  - `licenseName: Other`、`otherLicenseUrl` は空
  - メタは商用を「Allow」とするが、条件の本文は指していない。
- 参考：OpenGameArt の第三者の頁は、VRoid の古い見本の CC0 の組から A〜C を外していて、理由を「more restrictive terms」で出たためと書く（Web 検索の要約で見た。原文は読んでいない）。**A〜C は CC0 ではない**と見るのが安全。

**読めなかった物（未確認）**
- ヘルプ記事の本文（上のリンク）。今回は 403 で読めなかった。
- 以前の記録（docs/72 §4.2）は、2026-12-01 に読んだ時の**要約**で、原文の引き写しではない。その時の版は 2024/12/26 の更新。内容は次のとおり：
  - 営利・非営利を問わず無料、クレジットは要らない。
  - 例として「アバターや登場キャラクターとして利用」「テクスチャを編集してオリジナルを作成」「作成したモデルを配布・販売」。
  - 禁止は、CC0 への設定、キャラクター作成サービスへの転用、**正当な理由のない有償の再配布**など。
- その後に変わったかどうかも未確認。

**懸念（判定を「条件付き」にした理由）**
1. **アプリに入るのは、見本の VRM ファイルそのもの**。軽くしただけで、形と塗りは遊びの中でコードで作り替えている。ipa を開けばファイルは取り出せる。有料のアプリ、または App 内課金で売り上げるアプリに同梱することが「正当な理由のない有償の再配布」に当たるかは、要約からは読み切れない。docs/72 の時から未解決。
2. 置いてある物は**第三者の写し**（`github.com/madjin/vrm-samples`、vendor/VERSIONS.json）。公式の配布と同じ物かは確かめていない。
3. 見本の体は、分かる人には「VRoid の見本だ」と分かる。権利の問題ではなく、作品の顔の問題（docs/78 §47.3）。

**やること（オーナー）**
1. ブラウザで上のヘルプ記事を開き、本文を写して `docs/` に残す。またはこの環境の通信に `vroid.pixiv.help` と `hub.vroid.com` を許せば、こちらで読む。
2. 「有料アプリ／App 内課金のあるアプリに、見本の VRM を同梱して登場人物に使ってよいか」を、ピクシブの VRoid のお問い合わせで、**書面（メール）の返事**として取る。5.2 で審査に聞かれた時の許しの証になる。
3. VRoid Hub の公式の頁から A・B・C を取り直し、同じ名前で `assets/vrm/` に置く（ログインと規約への同意が要る）。
4. だめ、または返事が来ない時の代わり：
   - VRoid Studio で自作して書き出す。ガイドラインの原文：「VRoid Studioから出力したモデルデータを販売することができます」。ただし、作り替えの道具（tools/vrm_slim.py 等）は B の部品の並びに合わせてある（docs/72 §9）。
   - または CC0 の VRM（docs/72 で調べた物）。

### 9.3 OpenGameArt の曲
- 判定は `assets/audio/licenses.json`（サウンドの担当が 2026-12-07 に各頁で確かめた記録、docs/90 §5）による。**各頁を私は読み直していない**（`opengameart.org` は 403）。
- **表示**：OGA-BY と CC-BY は、作者名・題・ライセンス・URL の表示が要る。
  - クレジットの画面（home.js `openCredits`）は `licenses.json` の `items` を「題 — 作者 — ライセンス — URL」の形で全部出す。手元で同じ式を回して、ISAo の 6 曲と Matthew Pablo の 1 曲が出ることを確かめた。
  - 加工（切り出し・フェード・音量）をした旨は、`processing` に書いてあるが、画面には出ていない。CC-BY 3.0 は翻案に「変えた旨」の表示を求める（OGA の FAQ の要約からの理解。法文の原文は読めていない）。クレジットに「曲は長さと音量を加工して使用」の 1 行を足すのが安全（UI の担当へ）。
- **CC-BY 3.0 と DRM（未確定）**
  - OGA-BY 3.0 は、CC-BY 3.0 から「技術的な手段で受け手の権利を妨げてはならない」の条項（4a）を除いた物。OpenGameArt の FAQ がそう書いている（Web 検索の要約で見た。頁の原文は 403）。わざわざ除いた版があるのは、この条項が DRM のある売り場と食い違いうると見られているから。
  - App Store の配布（FairPlay）がこの条項に当たるかは、**確かめられていない**。FairPlay が中の音のファイルまで暗号化するかも、私の知る範囲では未確認。
  - **結果（2026-12-09、統括の判断）：差し替えた。** 未確定のまま出すより、確実な側に倒した。
    - 第一案は、OpenGameArt で CC0 か OGA-BY の新しい曲を探し、ライセンスの頁の原文で確かめることだった。この環境からは OGA の頁が 403 で読めず、できなかった。
    - そこで第二案を採った。既に入っている CC0 の曲から回した。
      - 曲：「jrpg-epic-rock-battle-theme-1」（HydroGene、CC0 1.0、<https://opengameart.org/content/jrpg-epic-rock-battle-theme-1>）。環（エンドレス）の曲と同じ。
      - 切り出し：頭を 31.95 秒（21 小節目の頭）にずらし、75.79 秒。
      - CC0 は表示が要らず、DRM の条項も無い。
    - ライセンスの出所：サウンドの担当が 2026-12-07 に頁から取った記録（`licenses.json`、素材の置き場の `meta/oga_music.jsonl` の `lic: CC0`）。今日、頁の原文を読み直せてはいない（403）。
    - 前の曲（ロックの戦いの曲）に近い型の曲を選んだ。「夜・緊張」に合うかは、人の耳で確かめていない。
    - 音量・長さ・継ぎ目の数字は docs/90 §2.4 の注。ラウドネスは −16.1 LUFS（旧 −15.8）。継ぎ目の段差は 1.9 dB（旧 5.2 dB）。
    - クレジットの画面は `licenses.json` の `items` から作る。そこから Matthew Pablo の行が消えた（CREDITS.md も）。home.js は変えていない。
- ISAo の曲は OGA に置かれた短い版（docs/90 §5）。OGA-BY の範囲で使う分には問題ない。

### 9.4 効果音ラボ（原文：[利用規約](https://soundeffect-lab.info/agreement/)。更新日の記載は無い）
- 「個人、法人、公的機関問わず無料で使用可能（商用利用無料）」
- 「使用にあたっての報告、リンク、クレジット表記不要（禁止ではなく任意）」
- 再配布にならない例：「アプリに操作音として効果音を組み込む（音源ファイルむき出しでも可）」
- 再配布に当たる例：「効果音を自由に鳴らせるアプリを作る」「音を聴かせることを主目的とした商品やアプリ」
- 禁止：「再配布禁止」「改変したものを再配布することは禁止」「効果音ファイルへの直リンク禁止」
- このゲームは、効果音を遊びの中の出来事で鳴らす。音だけを選んで鳴らす画面は無い（`js/` を探して確かめた）。→ **使ってよい**。
- 今後の条件：サウンドテストのような画面を作らない。開発者モードに音を鳴らす欄を足しても、アプリの版では開かない（§2）。

### 9.5 書体（SIL OFL 1.1。原文は `assets/fonts/OFL-*.txt`）
- 条件 1：「Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.」→ 書体だけを売ってはいけない。ゲームに入れるのはよい。
- 条件 2：「Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license.」→ 有料のソフトに同梱してよい。**各写しに著作権の表示とこの許諾を含めること**。
- 条件 3：改変版（字を抜き出した物）は「Reserved Font Name」を使えない。2 つとも著作権の行に Reserved Font Name の指定は無い（ファイルの 1 行目を読んだ）。→ 名前の問題は無い。
- **直した事**：`app/scripts/copy-web.mjs` は `.txt` を写さないため、アプリの中に OFL の全文が入っていなかった。
  - 字の部分の書体ファイルの name 表には、著作権と「licensed under the SIL Open Font License」の要約が入っている。ただし許諾の全文は入っていない。
  - クレジットの画面の「OFL 全文」のリンクも、アプリの中では行き先が無かった。
  - `assets/fonts/OFL-*.txt` を写すように直し、`check-config.mjs` で確かめるようにした。
- 未確認：クレジットのリンク（`target="_blank"`）が、アプリの中（WKWebView）で txt を開けるか。開けない時は、画面の中に全文を出す形にする（UI の担当へ）。

### 9.6 プログラムの部品（MIT など）
- MIT の条件（原文、`vendor/three@0.187.0/LICENSE`）：「The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.」
  - three.js と three-vrm は、`LICENSE` を同梱し、クレジットの画面に全文がある → **使ってよい**。
  - クレジットの年は LICENSE と揃える。
- KTX2 の読み込みで使う部品（`vendor/three@0.187.0/examples/jsm/libs/`）。圧縮された JS で、頭に許諾の注記が無い：
  - `basis/basis_transcoder.js`・`.wasm`：クレジットは「Basis Universal（Apache License 2.0）」と書く。**この版の出所の許諾を私は原文で見ていない（未確認）**。Apache 2.0 なら、許諾の写しを受け手に渡すことが条件。
  - `zstddec.module.js`：npm の `zstddec` の申告は `MIT AND BSD-3-Clause`。
  - `ktx-parse.module.js`：npm の `ktx-parse` の申告は `MIT`。
  - やること：この 3 つの著作権の表示と許諾の全文を、クレジットに足す（UI の担当へ）。足すまでは「条件付き」。
- アプリの包み（native の側に入る物）：`@capacitor/core`・`@capacitor/ios`・`@capacitor/preferences`・`@capacitor/haptics`・`capacitor-plugin-cdv-purchase` は、npm の申告がどれも MIT（`npm view <名> license` で見た）。同じく表示が要る。クレジットに足す（アプリの版だけでよい）。
- GPL などの「同じ条件で公開せよ」という許諾の物は、見た範囲には無い。

### 9.7 クレジットと設定に足した事（UI の担当、2026-12-09）
- 許諾の全文は、アプリの中の一枚で出す（`target="_blank"` をやめた）。全文は `assets/legal/licenses.json` に 1 つにまとめた（元は `assets/legal/src/*.txt` と `assets/fonts/OFL-*.txt`・`vendor` の `LICENSE`。作るのは `python3 prototype/slice2/tools/legal_build.py`）。
  - 名前を `licenses.json` にした理由：`app/scripts/copy-web.mjs` は `.txt` を写さず、写す物の中の「外への URL」を調べる。許諾の文には URL が入るので、調べから外れる名前にした。`copy-web` が通る事は確かめた。
- クレジットの年は 2026 に揃えた。
- 足した表示：Basis Universal（Apache 2.0）・zstddec（MIT AND BSD-3-Clause）・ktx-parse（MIT）。アプリの版だけ：Capacitor 8（MIT）・capacitor-plugin-cdv-purchase（MIT）。「曲は、長さと音量を加工して使っています。」の 1 行。
- **Basis Universal の確かめ方**：`vendor/three@0.187.0/examples/jsm/libs/basis/` に LICENSE の実物は無い。GitHub の BinomialLLC/basis_universal（master）の `LICENSE` と、`transcoder/basisu_transcoder.h` の著作権の行で Apache 2.0 を見た。**vendor に入っている版そのものの許諾ではない**（three.js がどの版から作ったかは、私は確かめていない）。
- **未確認**：`capacitor-plugin-cdv-purchase` の LICENSE の原文。npm の包みに LICENSE のファイルが無く、GitHub の raw は 404 だった。`package.json` の申告（MIT）だけを根拠に、MIT の定型の文と著作権の行を出している。著作権者の名前は原文で確かめていない。
- プライバシーポリシー（審査 5.1.1(i)）：設定の一番下に行を足した。`../../privacy/index.html` は、アプリの `www` に写すと行き先が無い（`www` の外になる）。アプリの版と、`/prototype/slice2/` 以外の場所では、絶対の URL `https://odennopython.github.io/project_CLEF/privacy/` を開く。`window.KZ_LINKS.privacy` があれば、それを先に使う。
  - **未確認**：アプリの中（WKWebView）で、https の `target="_blank"` が Safari で開くか。実機で見る事。
