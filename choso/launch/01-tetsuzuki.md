# 01 App Store で出すまでの手続き

出典の印は README と同じ。審査の決まりは 2026-10-16 の版［原文］ https://developer.apple.com/app-store/review/guidelines/ 。

## 1. 一覧
| # | 手続き | 誰 | 費用 | 日数 |
|---|---|---|---|---|
| 1 | 個人か法人かを決める | オーナー | 個人は 0 円 | — |
| 2 | Apple Developer Program に登録 | オーナー | **年 99 USD** ［原文］ https://developer.apple.com/programs/enroll/ | 審査の日数は公表の数字を見つけていない。2週間の余裕を見る［案］ |
| 3 | 有料 App の契約、税の書類、口座 | オーナー | 0 | 1〜2週の余裕［案］ |
| 4 | Small Business Program に申し込む | オーナー | 0（手数料が下がる） | 契約の後すぐ |
| 5 | アプリの形にする | 開発と担当 | 0 から | 初めの一本まで 1〜2週［案］ |
| 6 | TestFlight で実機の確認 | 両方 | 0 | 4〜8週［案］。ここが一番長い |
| 7 | 商標の調査と出願 | オーナー（弁理士） | §7 | 登録を待たずに発売はできる |
| 8 | ストアの文・画像・動画 | 担当 | 0 | 2週［案］ |
| 9 | 年齢区分、プライバシー、輸出の答え | 担当が下書き、オーナーが確定 | 0 | 1日 |
| 10 | 審査 | オーナーが出す | 0 | 24時間以内に半分以上、48時間以内に 90% ［原文］ https://developer.apple.com/distribute/app-review/ 。差し戻し二回分として 2週 |
| 11 | 予約注文（任意）と発売 | オーナー | 0 | 公開の 2〜180日後を発売日にできる ［原文］ https://developer.apple.com/app-store/pre-orders/ |

年末の審査：2024年は 12/20〜26 が遅れるという告知があった。2026年の公式の告知は見つからない［要約］ https://developer.apple.com/forums/thread/771743 。

## 2. 個人か、法人か
- **個人は、本名がストアの販売元に出る。** 別名や屋号では登録できない［原文］（登録の頁）。
- 法人は、法人名が出る。D-U-N-S 番号と、法人のサイトが要る［原文］（同）。
- 日本の特定商取引法でも、氏名か名称の表示が要る。住所と電話は「請求があれば遅滞なく出す」と書けば省ける（前作の調べ。docs/171 §1.10）。

## 3. アプリの形にする方法
| 方法 | 良い点 | 問題 |
|---|---|---|
| **Capacitor で包む（薦め）** | 今のコードがそのまま使える。前作の `app/` に設定とビルドの手順がある。Mac を持たなくても進められる形 | 描く仕組みが Safari と同じなので、落ちる原因も持ち込む。前作でも、実際のビルドはまだ通していない（docs/114 の時点） |
| Safari の「ホーム画面に追加」 | すぐできる | App Store で売れない |
| Unity などへ作り直す | 記憶を細かく管理できる | ほぼ作り直し。月単位 |

ビルドは **Xcode 26 以降・iOS 26 SDK 以降**が必須（2026-04-28 から）［原文］ https://developer.apple.com/news/upcoming-requirements/ 。例年どおりなら 2027 年の春に引き上げがあるが、告知は見つかっていない。

### 落ちる問題は、包んでも残る見込み
- iPhone 16e で、Web の中身の係（WebContent）が **2,048MB** を超えて止められた記録がある（iOS 26.1 と 27.0.1、2026-10）。開発者個人の報告で、Apple の公式の数字ではない［要約］ https://github.com/musetric/musetric/issues/1088
- 別の開発者も、約 2.0GB で止まったと報告している（2026-05）［要約］ https://github.com/EmulatorJS/EmulatorJS/issues/1220
- アプリの記憶の上限を上げる申請（Increased Memory Limit）は、アプリ本体の係にだけ効き、Web の中身には効かない、と同じ報告にある。
- こちらの検査機（WebKit、描画は空）では 1.4〜1.5GB（docs/68 §9）。iPhone の値ではない。
- **やる事［案］**：発売の判断を実機の数字に置く。目標は、対応する一番古い iPhone で「60分を三回、一度も落ちない」。届かなければ、画の置き場を減らすか、対応機種を絞る。

機種を絞る印：`iphone-performance-gaming-tier` は iPhone 15 Pro・15 Pro Max と同等の性能を求める［原文］ https://developer.apple.com/documentation/bundleresources/information-property-list/uirequireddevicecapabilities 。買える人は減るが、落ちる端末の人にお金を払わせずに済む。先に実機で測ってから決める。

### 包む時に要る事
1. 全部のファイルを中に入れる。外のサイトを開くだけの作りは避ける。資産は約 540MB。アプリの上限は、展開後 4GB ［原文］ https://developer.apple.com/help/app-store-connect/reference/app-uploads/maximum-build-file-sizes
2. 保存を、消えにくい場所（アプリの保存領域）にも控える。Safari の保存は消えうる、と開発側も書いている（docs/35 の C64）。
3. 画面が落ちた時、黒いまま残さず、続きへ戻す。
4. 裏へ回ったら止まる。着信、イヤホンの抜き差しで壊れない。
5. 振動を iPhone の本物の機能に替える。
6. 体験版だけの記録（`yubi.js`）と、確認用の印、URL の裏口を外す（隠れた機能は 2.5.19 で禁止）。
7. 権利表記とプライバシーの頁を、アプリの中から開けるようにする。

開発の担当への頼みで、この枝では作っていない。

## 4. 審査で落ちやすい点
| 決まり | 中身［原文］ | このゲームでは |
|---|---|---|
| **2.1 完全さ** | 落ちる物、明らかな不具合は却下 | **今のままなら、ここで落ちる恐れが一番高い** |
| **4.2 最低限の機能** | 「repackaged website」を超える機能・中身・画面が要る | 通信なしで動く、振動、中断と再開。審査メモに「全部アプリの中。サイトは読まない」と書く |
| 4.7 ミニゲーム | アプリに**入っていない** HTML5 の遊びを配る時の決まり | 全部を中に入れれば当たらない、と読む［案］ |
| 2.5.2 | 機能を変えるコードを後から落とさない | コードの更新は、審査を通した版だけで行う |
| **2.2** | 体験版・ベータはストアに置けない | 「DROVVN 体験版」という別のアプリは出さない。一つのアプリの中で序章を無料にする |
| 3.1.1 | 全編の解放は App 内課金で。戻せる品には復元が要る | 「購入を復元」を付ける。外で売った鍵で開ける形は不可 |
| 4.1(c) | 他社の名・印を、アプリの名やアイコンに使わない | 03 §6 |
| 2.3.7 | 名前・副題・画像に、値段や他のアプリの名を入れない | 同上 |
| 2.3.8 | アイコンと画像は、中身が 13+ でも 4+ に合う物 | 血と止めの場面は使わない |
| 5.2.1 | 権利の無い素材を使わない | §8 |

## 5. 年齢区分（答えの案。確定はオーナー）
区分は 4+・9+・13+・16+・18+［原文］ https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions

| 質問 | 案 |
|---|---|
| アニメ・ファンタジーの暴力 | 頻繁（13+） |
| 銃などの武器（剣を含む） | 頻繁（13+） |
| 怖い表現 | 頻繁（13+） |
| 写実的な暴力 | 少し（13+）。**「頻繁」と判断されると 18+** |
| ルートボックス、賭け、チャット、位置の共有、出会い | 無し |

見込みは **13+**。画が写実寄りで、人の形の敵を斬り、血も出るので、写実の暴力を「無し」と答えるのは無理がある。血の量を落とす設定があると、説明しやすい［案］。
位置の共有と出会いの質問は 2026-11-16 からの追加［原文］ https://developer.apple.com/news/?id=yxkh08us 。

## 6. プライバシー
- 端末の外へ送って残す物が無ければ「データを収集していません」と答えられる［原文］ https://developer.apple.com/app-store/app-privacy-details/ 。
- `game/js` を探した範囲では、外へ送る処理は見つからなかった。指の記録も端末の中だけ（docs/41）。アプリにした物で、通信が 0 である事をもう一度確かめてから答える。
- データを集めなくても、プライバシーポリシーの頁は要る（5.1.1(i)）。DROVVN 用の頁はまだ無い。
- 解析や広告の部品は入れない［案］。

## 7. お金
**手数料**
- 日本：Small Business Program の参加者は 10%＋Apple の決済 5%＝**15%** ［原文］ https://developer.apple.com/support/app-distribution-in-japan/
- ほかの国：参加者は 15%。前年の受取が 100万 USD 以下、または新しい開発者が対象。申し込みが要る［原文］ https://developer.apple.com/app-store/small-business-program/

**税と口座**
- 米国外の開発者は、質問に答えて W-8BEN などを選ぶ［原文］ https://developer.apple.com/help/app-store-connect/manage-tax-information/provide-tax-information
- 支払いは、会計月の終わりから 45日以内。最低額がある［原文］ https://developer.apple.com/help/app-store-connect/getting-paid/overview-of-receiving-payments
- 所得の申告、消費税、開業届の要否は税理士に確かめる。ここでは判断しない。

**EU**
- 事業者（trader）に当たると、住所・電話・メールがストアの頁に出る［原文］ https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements 。個人には重いので、初めは EU を外す［案］。

**商標（日本）**
- 出願 3,400円＋8,600円×区分。登録は 1区分 32,900円［要約］ https://www.jpo.go.jp/system/process/tesuryo/hyou.html
- 第9類（ゲームのソフト）と第41類（ネットで遊ばせる）の二つなら、出願 20,600円、登録 65,800円、計 86,400円。弁理士の費用は別。区分は弁理士に確かめる。
- 審査は平均 7か月ほど［要約］ https://markyohaku.jp/column/examination-timeline.html
- V を二つ並べて W に見せる綴りなので、「DROWN」に近い登録も一緒に調べる。

**費用の合計（必ず要る物）**：99 USD だけ。商標まで自分で出すと、約 10万円（1 USD＝160円と仮に置いた計算）。

## 8. 素材の権利
- 演奏の録音（Musopen）の頁の印は、パブリックドメイン［原文］ https://archive.org/details/MusopenCollectionAsFlac 。上げた人は Musopen 本体ではなさそうなので、発売前に元の配布元でも確かめ、画面の写しを残す。
- 効果音は CC0 が中心。`Random Sounds Samples` は OGA-BY 3.0 と CC0 の両方が付いている。CC0 を選んだと記録し、作者名（HaelDB）も載せておくと安全［案］。
- 体の動きの元（CMU mocap）は、指定の一文を載せる。アプリの権利表記にも要る。
- 上の三つを、発売前に「素材・出どころ・許諾・確かめた日」の一枚の表にする。
