# 174 英語への対応（LC、slice2『風切』、2026-12-14）

担当 LC（言葉）。統括の指示（監査 docs/172 A2「英語：画面の字・店の頁」）。枝 `claude/lc-en`。

## 0. 要点（統括へ）

- **仕組み**：`js/i18n.js` を `<head>` の一番初めに読む。**ja のときは何もしない**（辞書も読まず、DOM も canvas も触らない）。en のときだけ、辞書 `js/lang_en.js`（日本語の原文 → 英語）で、DOM の字と canvas の字を描く前に差し替える。各担当は今まで通り和文を書けばよい。
- **言語の決め方**：`?lang=` → 設定（新しく「言語 日本語／English」）→ 端末の言語（先頭が ja なら ja、他は en）。自動の検査（Playwright＝`navigator.webdriver`）では ja にする（今までの道具は日本語の画面を前提に書いてあるため）。
  - iOS アプリ（WKWebView）の `navigator.language` は、端末の優先言語の先頭を返す。WebKit のソースでは `CFLocaleCopyPreferredLanguages()` から取っていて、アプリの対応言語（CFBundleLocalizations）とは突き合わせない。`navigator.languages` も、プライバシーのために先頭の 1 つしか返さない。出典：[LanguageCF.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WTF/wtf/cf/LanguageCF.cpp)、[NavigatorBase.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/page/NavigatorBase.cpp)。iOS のアプリごとの言語設定も反映される（iOS 17.4 で端末全体の言語を返す不具合があり、17.5 で直ったという報告：[Apple Developer Forums](https://developer.apple.com/forums/thread/749795)）。**実機では確かめていない**。Capacitor の Device.getLanguageCode() も `Locale.preferredLanguages[0]` の先頭 2 字（[Device.swift](https://raw.githubusercontent.com/ionic-team/capacitor-plugins/main/device/ios/Sources/DevicePlugin/Device.swift)）なので、どちらで取っても同じになる見込み。
- **数**：画面に出うる和文の鍵 718 → 辞書 約 780 項（2026-12-14 時点）。`node prototype/slice2/tools/i18n_check.js` で抜けを数える（静的 0）。
- **和の言葉の方針は §4 の案で決まった（§0.1）**。
- **門**：§6。ja は仕組みの上で変わらない（en でしか動かない）。en は `tools/i18n_tour.js` で 25 画面を回して、残った和文・訳の無い字・はみ出しを数える。

## 0.1 統括の決め（2026-12-14）

- 仕組み（原文を鍵にした辞書、ja は素通し、門の道具）と書体（今の 2 書体の欧文の字）は案のとおり。
- 和の言葉：**操作・技と刀の段は英訳**、**固有の名はローマ字**（組の名もローマ字にし、意味は英訳しない）、**玉鋼＝Tamahagane、飆＝TSUMUJI**、**ロゴの「風切」と街の看板は和文のまま残し、門の対象から外す**、**長音の記号は使わない**。
- 題の英字は **KAZAKIRI**（読みが「かざきり」に決まった。docs/01）。英語名は `KAZAKIRI: Skate & Katana`。**保存の鍵（`kazekiri.` で始まる localStorage の鍵）は変えない**（変えると遊ぶ人の保存が消える）。
- 進め方：負けの画（RV）・技の一覧（DJ）・読めない字（FX）・玉鋼（P3）が同じ画面の字を触っている。LC は js の画面の字を書き換えず、辞書で訳す。それぞれの担当が原文を変えたら、`i18n_check.js` と `i18n_tour.js` が「訳の無い字」として拾う。拾った物を辞書に足して追う。
- 「風切」の扱い：辞書の `KZ_EN_KEEP` に置いた。英語でも訳さず、抜けとしても数えない（題名の h1・設定の版・クレジットの題）。

## 0.2 KAZAKIRI への改め（変えた所）

| 所 | 前 → 後 |
|---|---|
| `prototype/slice2/index.html` | `<title>`・`og:title`・起動の一枚目のロゴの `aria-label`：風切 KAZEKIRI → 風切 KAZAKIRI |
| `prototype/slice2/shell.html`・`manifest.webmanifest` | 題と名：風切 KAZAKIRI |
| ロゴの英字（`assets/brand/logo.svg` と index.html に埋めた輪郭） | `tools/brand_build.py` の英字を KAZAKIRI にして作り直した。元の TTF は google/fonts（ShipporiMincho-SemiBold・ZenKakuGothicNew-Medium、版は抜き出しの woff2 と同じ 3.110・1.002）。英字を変える前に、そのままで作り直すと差が 0 になることを確かめてから改めた。`icon.svg` は漢字だけなので変わらない |
| `js/ui.js` | タイトルと勝ち抜いた後の英字：KAZAKIRI |
| `js/i18n.js` | 英語の時の `document.title`：KAZAKIRI |
| `privacy/index.html` | 題と見出し：風切 KAZAKIRI プライバシーポリシー |
| `app/capacitor.config.json` | appId：com.example.kazekiri → com.example.kazakiri（仮。本物は CI の Secrets の IOS_BUNDLE_ID が差し替える） |
| `app/ios/App/App.xcodeproj/project.pbxproj` | PRODUCT_BUNDLE_IDENTIFIER（2 か所）：com.example.kazakiri |
| `app/iap.config.json` | 製品 ID：kazekiri.tama.s/m/l/xl・kazekiri.cont.1 → kazakiri.tama.s/m/l/xl・kazakiri.cont.1 |
| `app/scripts/check-config.mjs`・`app/scripts/lib/mock-native.js`・`app/scripts/iap-check.mjs` | 上に合わせた（仮の bundleId と製品 ID） |
| `app/package.json`・`package-lock.json` | name：kazakiri-app、説明の題 |
| `.github/workflows/ios.yml` | 注釈と例の bundle ID、仮の ID の置き換えの式 |
| `app/ios/App/App/en.lproj/InfoPlist.strings`・`ja.lproj/InfoPlist.strings`（新） | ホーム画面の名（CFBundleDisplayName）：英語の端末＝KAZAKIRI、日本語の端末＝風切（統括 2026-12-14）。Xcode の Resources と knownRegions（ja を足した）に登録。`Info.plist` の CFBundleLocalizations に en を足した（App Store の対応言語にも英語が出る。iOS のアプリごとの言語の設定も出るようになる［推測］）。`check-config.mjs` に 3 件の確かめを足した（47/47）。Mac が無いので Xcode での組み立ては未確認（project.pbxproj は Capacitor の CLI が使う xcode の解析器で読めることを確かめた） |
| `tools/notext.js`・`tools/ending.js` | 題名として数える字に KAZAKIRI を足した（前の KAZEKIRI も残す） |

**変えなかった物**：`kazekiri.progress.v1`・`kazekiri.meta.v1`・`kazekiri.swords.v1`・`kazekiri.cont.v1`・`kazekiri.settings.v1`・`kazekiri.audio.v1`・`kazekiri.recover.log` など、`kazekiri.` で始まる保存の鍵の全部。`app/web-native/kz-save.js` の控えの対象（`/^kazekiri\./`）。tools の中の鍵の名。capacitor の appName「風切」（Info.plist の CFBundleDisplayName の既定。英語の端末は InfoPlist.strings で KAZAKIRI）。

## 1. 画面の字の洗い出し

数え方：`tools/i18n_keys.js`（`ux_strings.js` と同じ字の拾い方に、i18n の引き方を合わせた物）。文字列をタグで区切った一片ずつ、前後の空白を除き、テンプレートの `${…}` を `{0}` `{1}` に置いた形を「鍵」とする。注釈・開発者用（dev・perfhud・console・調整の板）は外す。

| 区分 | 数（main def3df3） | 中身 |
|---|---|---|
| js 全体の和文を含む文字列 | 2,213 | 注釈の字を除く。開発者用・判定に使う内部の名を含む |
| うち画面に出うる物（ux_strings.js の数え） | 1,354 | 分岐（?ui3=0・?ui4=0 の前の形）を含む |
| 鍵（重複を除き、一片ずつ） | 718 | swords 175・home 167・forge 109・end（飆）78・dojo 71・meta 42・ほか |
| 画面に出ない鍵（辞書の `KZ_EN_SKIP`） | 25 前後 | 購入の記録・保存の検め・`?stats` の数え・連結の途中の一片 |

- 相手の技の名（foe_kata 144）と組の名（kumi 117）は、判定にも使われている（`combat.js:603` の `mv.name === '振り下ろし'`、`rival_motion.js:1010`）。**表を英語に書き換えると壊れる**。i18n は表示の瞬間にだけ訳すので、表には触らない。実行で回した範囲（§6）では、これらの名は画面に出なかった。
- 街の看板・表札・路面の字（`paint.js`・`paint2.js`・`night.js`・`signs.js` が canvas に描く世界の絵）は**訳さない**（§4 の案。舞台が日本の街）。i18n.js は、訳の無い字が来た時だけ呼び出し元を一度見て、これらのファイルからなら原文のまま描き、抜けとして数えない。

## 2. 仕組み

| 物 | 役 |
|---|---|
| `js/i18n.js` | 言語を決める。en のとき：辞書と `css/lang_en.css` を同期で読み、`MutationObserver` で文字のノードと `aria-label`・`title`・`alt`・`placeholder` を差し替える（observer は描く前の microtask で走るので、和文は一コマも出ない）。`CanvasRenderingContext2D` の `fillText`・`strokeText`・`measureText` に渡る字も差し替える。`R.i18n.lang`・`R.i18n.t()`・`R.i18n.set()`・`R.i18n.raw(fn)`・`R.i18n.miss`。 |
| `js/lang_en.js` | `window.KZ_EN`：原文 → 英語。`{0}` は差し込み（数・名）で、英語の側で並びを替えてよい。差し込みの中も再び引く（「ステージ {0} {1}」の `{1}`＝ステージの名）。差し込みの中に訳の無い和文が残る型は使わず、次の型へ。かな・漢字の無い字（「0／4」）と訳の後に残る和文の約物（。、「」（）／＋・）は欧文の形へ直す。縦組みの漢数字（home.js の `kan`）は算用数字へ。 |
| `css/lang_en.css` | en のときだけ。字の間・縦組みの向き・読み（ふりがな）を隠す（§5）。 |
| 設定 | 「その他」の頭に「言語」。選ぶ物は各言語の自分の名（日本語・English）で、訳さない（`data-i18n="keep"`）。替えると保存して読み直す（`leaveTo(homeUrl())`）。 |
| `tools/harness.js` | `KZ_LANG=en` で、どの道具も英語の画面で開く。`KZ_MISS=<file>` で訳の無い字を 1 行ずつ溜める。 |

**鍵を原文そのものにした理由**（GNU gettext の msgid と同じ型）：番号の鍵（`home.retry`）にすると、800 か所の呼び出しを書き換えることになり、今も和文を直に直している他の担当の差分とぶつかる。原文が鍵なら js に触らずに済む。原文が書き換わって訳が外れたら、`i18n_check.js` の静的の数えと、`KZ_MISS` の実行時の数えが拾う。

**弱点**：一つの文が別々の要素に割れている所（`<b>7</b> / 11 戦目`）は、片ごとに訳すので語順を入れ替えられない。英語の側で片を空にしたり（「戦目」→ 空）、並びを変えずに読める言い方を選んで逃がした（「ボスまであと 4 戦」→ 「Boss in 4」）。逃がせない文が出たら、その文だけ js で `R.i18n.t()` を通す。

## 3. 訳の決まり

- 短く。ボタンは動詞の Title Case（Forge x1・Equip・Retry）、見出しは名詞（Settings・Rates）、説明は平叙文で、命令や勧誘の型（Let's…!）と感嘆を使わない。Apple の HIG：ボタンは title-style capitalization（[Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)、[Alerts](https://developer.apple.com/design/human-interface-guidelines/alerts)）。見出しなどは「要素の種類ごとに一つの型を選んで統一する」（[Writing](https://developer.apple.com/design/human-interface-guidelines/writing)）。この作品では、ボタンと見出しを Title Case、説明と案内を sentence case にした。docs/141 の「機能の語は業界の普通の語」を英語でも守る：Rates（提供割合）・Owned（所持）・Equipped（装備中）・Guaranteed（確定）・x10（10 連）・Duplicates（重複）・Skip。
- 生成 AI 臭さ（docs/141 A-2 の英語の兆候）：delve・tapestry の類の語彙、em dash の多用、三つ組、「not just X but Y」を使わない。辞書に em dash は 0。
- 数と単位の間：Lv 12・Tamahagane 1,240・¥120。分数は「7 / 11」。

### 3.1 英語の「生成 AI の臭さ」を消す決まり（オーナー 2026-12-14「言葉や表現は生成 AI 特有の臭さを十分に消して」。docs/171 §7.0 の英語版）

ゲームの中の英語（`js/lang_en.js`）と店の英語の全部に掛ける。

**使わない物**

| 種類 | 例（使わない） | 代わり |
|---|---|---|
| 生成 AI に多い語彙 | delve, tapestry, testament, realm, vibrant, meticulous, robust, boast, nestled, captivating, breathtaking, stunning | 物を名指しで言う（"red clay sheath"） |
| 宣伝の決まり文句 | embark on, immerse yourself, unleash, epic, journey, adventure awaits, dive into, master the art of, elevate, seamless(ly), ultimate, discover | 何ができるかを動詞で言う（"Flick down to parry"） |
| 型 | "Whether you're … or …"、"It's not just X, it's Y"、"More than just …"、"From X to Y" | 一つの事実を一文で |
| 三つ並べ・対句 | "Fast, sharp, beautiful" | 要る数だけ並べる |
| 記号 | em dash（—）の多用、! 、文の中の … の多用、絵文字 | 句点で切る。…は読み込み中の表示だけ（Apple の UI の慣例） |
| 呼びかけ・煽り | "Get ready to…", "Prepare to…", "Can you…?" | 書かない |
| 言葉遊び・決め台詞 | "…and you lose your edge." | 規則をそのまま言う（"If you stop moving, you can't cut."） |
| 直訳の調子 | "You can do …", "Please enjoy …" | 命令形か平叙文で短く |

**点検の手順**：①上の語を grep で数える（下の結果）。②声に出して読み、遊び方の説明として普通に聞こえるかを見る。③刀の由来の文は、物の名と色と形の事実だけにする（「伝説の」などの形容を足さない）。

**点検の結果（2026-12-14、辞書 774 項）**：上の語と型 0 件、! 0 件。em dash 2 件（画面の記号「—」とクレジットの区切り。訳した文ではない）。… 5 件（全部「読み込んでいます」の類の進行中の表示）。

## 4. 和の言葉の方針（統括が 2026-12-14 に決めた。§0.1）

原則：**遊び方の理解に要る語は英訳**、**固有の名はローマ字**、**日本語のまま残すのはロゴと街の看板だけ**。ローマ字は長音の記号を付けない（Kagero・Kagutsuchi。書体の字の抜き出しにも ō は無い）。

| 種類 | 例 | 案（辞書に仮に入れた物） | 理由 |
|---|---|---|---|
| 操作・技 | 弾き・一拍・斬り・一閃・回り斬り・風乗り・崩し斬り・居合斬り | Parry・Perfect Parry・Cut・Finisher・Flank Cut・Wind Rush・Break Cut・Quickdraw | 名前から何をするかが分からないと覚えられない（柱 1・docs/141「普通の言葉」） |
| 体の状態 | 体力・体勢（相手）・構え | HP・posture・Stance | 体勢＝相手の崩れのゲージ。英語のアクションでは posture が通じる［推測：SEKIRO の英語版の語］ |
| 刀の段 | 侍刀・名刀・宝刀・国宝刀・神器刀 | Common・Famed・Treasured・Legendary・Divine | 段の上下が語で分かる必要がある。国宝刀を National Treasure にすると長く（17 字）、段の上下も読めない |
| 刀の銘・人・組・場所 | 時雨・布都御魂・ナギ・定速会 | Shigure・Futsunomitama・Nagi・Teisoku-kai | 名は響き。意味の訳（Autumn Gale）は別の物の名に読める。由来の文で意味を言う |
| ステージの名 | 凪の坂・灯の消える街・防波堤と灯台 | Nagi Slope・Fading Lights・Lighthouse Pier | 場所の名は意味を英訳（景色の手がかり）。「凪」は主人公の名と同じ字なのでローマ字 |
| 通貨・鍛冶 | 玉鋼・研ぎ・威力・重ね・確定券 | Tamahagane・Polish・Power・Stack・Guarantee Ticket | 玉鋼は実在の語で、UI では印と数で出るので字はめったに出ない。研ぎは英語の刀の手入れの語 polish |
| 飆（エンドレス） | 飆・辻・層・授け・嵐の型・誓い | TSUMUJI・Crossing・Depth・Boon・Storm・Vow | 飆は固有の名（オーナーが選んだ字）としてローマ字。中の仕組みの語は英語のローグライクの普通の語 |
| 題名 | 風切 KAZAKIRI | ロゴの「風切」は残す（`KZ_EN_KEEP`）。英字は KAZAKIRI | 店の名は `KAZAKIRI: Skate & Katana` |
| 街の看板 | 甘味処 あかね・止まれ | 残す | 舞台が日本の街。字幕ではなく背景の絵。英語の看板に描き分けると、世界の手触りが失われる［推測］ |

決まった：段と技は英訳（上の表の語）、組の名はローマ字（Teisoku-kai）、玉鋼＝Tamahagane、飆＝TSUMUJI、ロゴの「風切」と看板は残す。

## 5. 字の形

- **長音の記号（ō・ū）は書体に無い**：Google Fonts の配布の TTF（Regular）を fontTools で読むと、両方の書体に ō ū ā ī ē（大文字も）も結合用のマクロン U+0304 も無い。‘ ’ “ ” は有る（[ShipporiMincho-Regular.ttf](https://raw.githubusercontent.com/google/fonts/main/ofl/shipporimincho/ShipporiMincho-Regular.ttf)、[ZenKakuGothicNew-Regular.ttf](https://raw.githubusercontent.com/google/fonts/main/ofl/zenkakugothicnew/ZenKakuGothicNew-Regular.ttf)）。だから、ローマ字は長音の記号を付けない（Kagero・Tsumuji）。
- **書体は今の 2 つのまま**（Shippori Mincho Medium・Zen Kaku Gothic New Medium、どちらも SIL OFL 1.1、`assets/fonts/OFL-*.txt`）。抜き出した woff2 は ASCII の欧文の字を既に持っている（fontTools で cmap を確かめた：A–Z・a–z・0–9 が両方にある）。和文と同じ書体の欧文なので、線の太さと形が揃う。新しい書体も新しい許諾も要らない。
- **字の間**：和文の字の間（.1〜.42em）を欧文に当てると語がばらける（最初の画で「C o m m o n」）。en では全部 .01em。
- **縦組み**（題名の札 `.vt`・刀の銘・確定の札）：置き場所と縦の向きはそのまま、欧文は横に寝かせて上から下へ読む（`text-orientation: sideways`。本の背の組み）。字を一つずつ立てて積む（upright）と語にならない。
- **読み（ふりがな）**：英語では出さない（銘はローマ字で読める）。

## 6. 門と確かめ方

| 門 | 道具 | 結果 |
|---|---|---|
| ja の画が今と同じ | 仕組みの上で：ja では i18n.js が `lang` を決めて戻るだけ。`pixel_same.js`（DOM を隠した遊びの画）で main と比べる | §8 |
| en で画面に和文が残らない | `tools/i18n_tour.js`：25 画面（ホーム・設定・クレジット・ステージ・主人公・刀・刀の詳しく 3 段・鍛冶場・提供割合・鍛冶の結果 1／10・店・技・修練・一時停止・負け・クリア・遊びの HUD・飆・辻・授け）で、見えている字・aria-label・title・alt と、訳の無い字（DOM と canvas）を数える | §8 |
| 字のはみ出し 0 | 同じ道具：画面の外へ出た字・overflow で切れた字・縦組みで下へ出た字・ボタンや札の枠を越えた字。並べの画 `sheet.jpg` | §8 |
| 訳の抜け | `tools/i18n_check.js [KZ_MISS の記録…]` | 静的 0 |
| qa_regress | 殻なし・殻あり（ja で回る＝webdriver） | §8 |

## 7. 店の頁（MK と合わせた。2026-12-14）

上限：名 2〜30 字・副題 30 字・プロモーション 170 字・説明 4000 字・キーワード 100 バイト。名・副題・説明・キーワードは言語ごとに設定できる。出典：[App information](https://developer.apple.com/help/app-store-connect/reference/app-information/app-information)、[Platform version information](https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information)、[Localizable properties](https://developer.apple.com/help/app-store-connect/reference/app-information/required-localizable-and-editable-properties)。

| 欄 | 文 | 字数 | 経緯 |
|---|---|---|---|
| 名 | `KAZAKIRI: Skate & Katana` | 24 | 英字は KAZAKIRI に決まった |
| 副題 | `Parry at speed. Cut the wind.` | 29 | LC の案 B に MK が賛成。docs/80 の `Stop, and the wind won't cut.` は「風が切らない」と読め、意味がずれる |
| プロモーション | `Skate a Japanese town and duel with a katana. Flick down to parry, flick up to cut. Played upright, with one thumb.` | 115 | MK：「at dusk」はステージごとに時間帯が違うので外した |
| キーワード | `samurai,sword,parry,skate,skateboard,duel,japan,swipe,one-handed,action,combat,dojo,wind,typhoon` | 96 バイト | MK：`ninja` は外す（忍者は出ない。審査 2.3.7）。代わりに wind・typhoon。100 バイトに収めるため LC が `blade` を外した。名と副題の語（katana など）は入れていない（名と副題も検索に使われるという前提は［推測］） |

説明：

> Kazakiri means "wind-cutter" in Japanese.
> Ride a skateboard through a Japanese town and face swordsmen who strike as you pass. Flick down the instant a blade lands to parry. Flick up to cut back. If you stop moving, you can't cut.
> - One thumb, portrait. Swipe anywhere on the screen.
> - 7 stages, each with its own time of day, and a boss at the end.
> - Tsumuji: an endless run where each crossing adds a storm and offers a boon.
> - Forge swords with Tamahagane, earned by playing or bought in-app. Each forge draw is random; the odds of every sword are shown before you draw.
> - Optional in-app purchases. No ads.

- 1 行目は MK の案（風切＝風を切る物の名詞。鳥の風切羽の語）。
- 「Stop moving and you lose your edge.」は言葉遊びが作った感じに読める（MK）→ 規則をそのまま言う `If you stop moving, you can't cut.`。
- 外に出す文の決まり（docs/171 §7.0、オーナー「生成 AI 特有の臭さを十分に消して」）：Embark on・immerse yourself・unleash・epic・journey・seamless・elevate、"Whether you're … or …"、"It's not just X, it's Y"、em dash の多用、三つ並べを使わない。**ゲームの中の英語（lang_en.js の 774 項）にも同じ点検を掛けた**：該当の語・型は 0。em dash は 2 か所だけで、どちらも訳文ではなく画面の記号（提供割合のまだ出ない段の「—」）とクレジットの行の区切り（home.js が全部の行を ` — ` でつなぐ）。
- 課金の 2 行は MK の案（審査 2.3.2：追加の購入が要るかを説明に書く）。「広告なし」は今の作りの事実（広告の SDK が無い）。
- **確かめてから直す所**：「7 stages」は S6・S7 が作りかけ（docs/01）。発売の時の数に合わせる。「課金なしで最後まで遊べる」は、経済の作り（docs/120）で言えるかを統括が確かめるまで書かない。

## 8. 結果（2026-12-14、枝 claude/lc-en、main def3df3 から）

| 門 | 結果 |
|---|---|
| ja の遊びの画（`pixel_same.js`、ステージ 1〜7・5 秒、DOM を隠す） | **差 0**（7 つとも）。初回は S1・S2 に 18・10 画素の差が出たが、en の通しを同時に回して CPU が混んでいた時の物で、自分の版どうし（同じ版の 2 回）でも同じ差が出た。混んでいない時に撮り直すと、main と自分の版の差は 0 |
| ja の画面の字（`i18n_tour.js … ja` の見えている字の全部を main と比べる。15 画面） | 14 画面で一致。違いは設定の「言語／日本語／English」の行だけ（足した物）。画素の比べは、3D の背景・火の粉・技の動く見本が毎回違うので 0 にならない（並べて見て、動く所の外は同じ） |
| en の画面に和文が残らない（`i18n_tour.js`、25 画面） | **和文 0・訳の無い字 0**（街の看板は §1 のとおり数えない） |
| en の字のはみ出し（同じ道具） | **0**（25 画面）。途中で、店の包みの名（Tamahagane 120）が「Test Buy」の釦に重なっていたのを画で見つけた（道具が拾わなかった）→ 名と数を 2 行に分け、道具に「隣の釦に字が重なる」の数えを足した（字の形の箱どうしで比べる。釦の触れる広さ・幕の下に隠れた釦・流れる欄が固定の帯の下を通る所は数えない）。足した数えが本物の重なりを拾うことは、店の直しを一度外して確かめた（3 件拾い、戻すと 0） |
| 訳の抜け（`i18n_check.js`） | 静的 0 |
| KAZAKIRI の後の保存（統括の指示：古い保存が読めるか） | `qa_regress Q5_save_recover`：殻なし・殻ありとも PASS。`app/scripts/iap-check.mjs`（新しい製品 ID、控えからの戻り）38/38、`check-config.mjs` 47/47。`qa_forge`：殻なしは全部 ok。殻ありは save_reload だけ ok:false だが、今の main（fa48b9a2）で回しても同じ数（読み直した後の own が mumei だけ）で落ちる。殻ありでは読み直しで iframe が新しくなり、試験の初めの保存の入れ直しがもう一度走るためと読む［推測］。`qa_meta`：lose_result・life_order が「負けに届かない」で落ちる。main でも同じで、試験の側の誤り（QA が claude/qa-sweep で直した、統括）。**この枝で落とした物は無い** |
| qa_regress 殻なし・殻あり | 殻なし・殻ありとも 18 件中 PASS 17・FAIL 1（F1_fight_face）。F1 は今の main（fa48b9a2）で回しても同じ数（front 7・pct 1.05）で FAIL＝前からある物で、この枝の変えではない。PASS を落とした物は無い |

### 英語の画で直した所

- 字の間：和文の字の間で欧文がばらけた（C o m m o n）→ en では .01em。
- 鍛冶場の段の凡例（5 列）：Divine が画面の右へ出た → 字を 11px に。
- 提供割合の刀の名：2 列の枠（47px）で Futsunomitama などが切れた → en では 1 列。
- 店の見出し（縦組み）：「Buy Tamahagane」は縦に長く、包みの列に重なった → 「Shop」。
- ステージの名：地図の帯の上で長い名が道の線に重なった → 短くした（Riverbank and Bridge → Iron Bridge など）。
- 飆の小さな読み「つむじ」が TSUMUJI の上にもう一つ出た → 英語では読みを出さない。
- 誤り：差し込みの型「{0}・{1}」が、中黒を含むどの文にも当たって半端に訳した（「Lv Tamahagane 刀は残ります」）→ 型を消し、差し込みの中に訳の無い和文が残る型は使わないようにした。

## 9. 残り

- iOS のホーム画面の名：決まった（英語＝KAZAKIRI、日本語＝風切）。入れた。Xcode での組み立てと実機は未確認。
- qa_meta の lose_result が「負けに届かない」で落ちるのは、main で前から落ちていた物（試験の側の誤り。QA が claude/qa-sweep で直した）。
- 次の統合の束（P3 の購入の画面・表示の頁・iCloud の設定の行、RV の負けの画）が main に入ったら、取り込んで i18n_tour を回し直し、新しい字を辞書に足す。
- 負けの画（RV）と技の一覧（DJ）は、担当の直しが main に入った後に `i18n_tour.js` を回し直し、抜けを辞書に足す。
- 実機（iPhone の言語を English にした時に en で起動するか）は未確認。

## 10. 束 d2fc1bb（P3・RV・CM・FX・EB）の後の回し直し（2026-12-14）

- main d2fc1bb を取り込んだ。設定の「その他」の欄で、main の表示の頁（特定商取引法・資金決済法・配信）と LC の「言語」の行がぶつかった → 両方を残した。iCloud の試験（`cloud-check.mjs`・`cloud-merge-check.mjs`）の見本の製品 ID を KAZAKIRI に合わせた。`check-config` 48/48、`cloud-check`・`cloud-merge-check` すべて ok。
- 新しく画面に出た字を辞書に足した（829 項）：負けの画の相手の名（主の名 5 つはローマ字：Banta・Maneki・Matoi・Muku・Mufu。kumi.js の型の名 39 は英訳：Drummer・Constable・Ladder など。阿・吽は名なので A・Un）、iCloud の行（iCloud Sync：On／Not signed in／Unavailable）、表示の頁（Commercial Disclosure・Payment Services Act Notice・Streaming & Videos）、円の目安（約54〜67円 → ≈ ¥54–67）、有償・無償（Paid · Free）、試し遊び（trial）、枚（×1）。
- `i18n_keys.js` が kumi.js の型の名も拾うようにした（負けの画に出るようになったため。勢力や役の字は出ないので拾わない）。
- 門：ja の遊びの画（pixel_same、S1〜S7）main との差 0。ja の画面の字（15 画面）は main と一致。違いは①設定の「言語」の行（足した物。そのぶん欄の最後の「資金決済法に基づく表示」が画面の下へ押し出されて、見えている字の比べから外れる。行は消えていない）②クレジットの英字 KAZEKIRI → KAZAKIRI（決め）。en の 25 画面：和文 0・訳の無い字 0・はみ出し 0（店の「1 枚」を足して撮り直した後）。
- 表示の頁そのもの（`legal/*/index.html`・`privacy/index.html`）は日本の法に基づく日本語の頁で、英語版は作っていない。要るかは統括に聞く。

## 11. 表示の頁の英語（統括 2026-12-14）

| 頁 | 扱い |
|---|---|
| プライバシーポリシー | 英語版 `privacy/en/index.html` を作った。英語の画面の設定の口は英語版へ（`home.js` の `legalUrl`）。日本語版の下に English の口、英語版の下に日本語版の口 |
| 配信・動画について | 英語版 `legal/haishin/en/index.html`（海外の配信者が読む）。〔Effective date〕はオーナーが入れる所として残した。口は上と同じ |
| 特定商取引法に基づく表記・資金決済法に基づく表示 | 日本の法の表示なので日本語のまま。英語の画面の口の名に「(Japanese only)」を添えた（Commercial Disclosure (Japanese only)・Payment Services Notice (Japanese only)）。統括の文の「required by Japanese law」まで入れると設定の行が 3 行になったので、「Japanese only」だけにした。Disclosure・Notice の語で法の表示だと分かる |

- 英文には docs/171 §7.0・§3.1 の決まりを掛けた（em dash 0、宣伝の語なし、事実だけ）。
- App Store Connect のプライバシーポリシーの URL は言語ごとに置ける（[Localizable properties](https://developer.apple.com/help/app-store-connect/reference/app-information/required-localizable-and-editable-properties) の表で Privacy Policy URL が言語ごと）［この表の行は読んだ時の記憶。出す前に表で確かめる］。英語（U.S.）には `privacy/en/` を入れる。
- 英語版の頁の書体は、端末の欧文の明朝（Georgia など）。日本語版と同じく外から書体を読まない。

## 12. 束 3・4 の後（2026-12-14）

- 束 3（main 45eda8c）：足す字なし。i18n_tour の英語 25 画面は和文 0・訳の無い字 0・はみ出し 0。
- 束 4（main 5fbb7ec）：P3 の「iCloud の保存」の行の 4 つを足した（iCloud Save・Turn On・This device is not saving to iCloud・Tap again to delete the iCloud save. The save on this device is kept.）。この行の状態は名の下の 1 文として出るようになったので、前に短い値で訳した「iCloud に保存中」「iCloud に入っていません」を文にした（Saving to iCloud・Not signed in to iCloud）。辞書 845 項。
  - この行はアプリで旗が入の時だけ出る（`window.__kzCloud`）。ブラウザで `__kzCloud` を仮に置いて英語の設定を開き、二度押しの確かめの文と、切った後の「Turn On」の形を撮った。重なり・はみ出しなし。
