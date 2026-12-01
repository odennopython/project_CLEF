# 67. 桜井政博「ゲーム作るには」の文書化された資料と、核心原理

調査日：2026-12-01。動画そのものは見ていない。文字になった資料だけを読んだ。

この文書の位置づけ：桜井政博氏の YouTube チャンネル「桜井政博のゲーム作るには」（英語版 "Masahiro Sakurai on Creating Games"）の内容を、世の中にある文書から集めて整理したもの。(a) 文書化の現状と出典の評価、(b) カテゴリ別の全話一覧、(c) 何度も出てくる核心の考え方、(d) 調べきれなかった範囲、の順に書く。

**先に結論**

- 全話を文字にした**公式の**資料（台本・字幕の公開、チャンネル内容の書籍化）は見つからなかった。
- 全話を扱う**ファンの資料**は複数ある。最も使えるのは GitHub の3つ。英語版の画面に焼き込まれた公式英語字幕を文字認識で読み取った全261本の書き起こしと要約（2件、独立に作られたもの）と、日本語版の自動字幕から AI が要約した全257本の要点（1件）。
- この文書の (b) は、それらを突き合わせて全261本の題・URL・要点を自分の言葉で書いたもの。要点の元はファンの AI 要約で、私が書き起こしで直接確かめたのは23本（表の ✓ 印）だけ。残りは二次情報である。
- どの資料にも利用許諾（ライセンス）の表示はない。内容の権利は桜井氏と有限会社ソラにある。この文書には要約と短い引用だけを書き、書き起こしは転載していない。

## (a) 文書化の現状と出典の評価

### チャンネルの基本（出典つきの事実）

- 2022年8月24日に日本語版と英語版を同時に開設（[電ファミニコゲーマー 2022-08-24](https://news.denfaminicogamer.jp/news/220824y)、[ニコニコ大百科](https://dic.nicovideo.jp/a/%E6%A1%9C%E4%BA%95%E6%94%BF%E5%8D%9A%E3%81%AE%E3%82%B2%E3%83%BC%E3%83%A0%E4%BD%9C%E3%82%8B%E3%81%AB%E3%81%AF)。いずれも検索結果の要約で確認）。最終回は2024年10月22日（[ピクシブ百科事典](https://dic.pixiv.net/a/%E6%A1%9C%E4%BA%95%E6%94%BF%E5%8D%9A%E3%81%AE%E3%82%B2%E3%83%BC%E3%83%A0%E4%BD%9C%E3%82%8B%E3%81%AB%E3%81%AF)。翌23日に [ITmedia NEWS](https://www.itmedia.co.jp/news/articles/2410/23/news144.html) が報道。いずれも検索結果の要約で確認）。
- 本数について、桜井氏自身は最終回で「用意したのは256話、最終回を含めて合計260、カテゴリのまとめ動画は数えない」と述べている。台本は全部で約30万字、約1か月で書いた。費用は約9000万円。英訳は 8-4、編集は HIKE（[最終回スペシャル](https://www.youtube.com/watch?v=_qPqBilhEtI) の公式英語字幕。下記のファン書き起こしの 11:22、24:52、36:03 付近で確認）。
- 英語版チャンネルの実際の動画は、ファンの集計で300本（うちまとめ動画39本、本編261本）。日本語版は別のファンの集計で259本（うち本編257本を収録）。桜井氏の言う260と1〜数本ずれる理由は確認できていない（紹介映像などの数え方の差だろうというのは私の推測）。
- カテゴリは桜井氏自身の分類で14。英語版の再生リストの記号と本数は次のとおり（[MkHunter の集計](https://github.com/MkHunter/sakurai-game-design/blob/main/data/catalog/summary.json)。日本語のカテゴリ名は [kociden/sakurai-skill](https://github.com/kociden/sakurai-skill) の見出しと、ニコニコ動画の公式まとめ動画の題「【L 広報 #01～#09】」「【J UI #01～#08】」による）。

| 記号 | 英語版 | 日本語版 | 本数 |
|---|---|---|---|
| A | [Work Ethic](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLSHTbG4lQadRRtjzjARK69h) | 仕事の姿勢 | 23 |
| B | [Game Essence](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLScUWJZ7ppkHGlCUIXEj5Io) | ゲーム性 | 29 |
| C | [Planning & Game Design](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLSmJwGC258l2HhWgf-P877B) | 企画・ゲーム設計 | 30 |
| D | [Design Specifics](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLQUWyKv2-ee6ds7uxtFiZeO) | 仕様 | 18 |
| E | [Team Management](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLRwtBHwxMGSIDD1OB4PiMBg) | チーム運営 | 15 |
| F | [Graphics](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLSO4Zq-JuJzGvhTe1QqRSZ5) | グラフィック | 20 |
| G | [Animation](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLQ3AFFCkbSXKhsvH1Z7WFXn) | モーション | 18 |
| H | [Effects](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLS_VcVMrFF6eeiI_ER7c6a2) | エフェクト | 11 |
| I | [Audio](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLR75Vl5-HdeHrrACZQydllk) | サウンド | 14 |
| J | [UI](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLTVcEHQFioJF263Ip_yoxen) | UI | 15 |
| K | [Programming & Tech](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLSxoK7u0sYczpOCsKly1fLQ) | プログラム・テクニカル | 9 |
| L | [Marketing](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLTwxbJjYoPyXUOik_ZiTxIE) | 広報 | 9 |
| M | [Grab Bag](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLS1xisCnw_DpTg52sy7upu_) | 雑談 | 31 |
| N | [Game Concepts](https://www.youtube.com/playlist?list=PLgKCjZ2WsVLTbEJdN9Rs6FWnOjlIj4Tdt) | 企画コンセプト | 12 |
| — | Special / News | スペシャルほか | 7 |
| | | 合計 | 261 |

### 資料の一覧と評価

「網羅」は全話のうち何本を扱うか。「信頼度」は私の評価。

| 資料 | 種類 | 網羅 | 言語 | 信頼度 | 利用条件 |
|---|---|---|---|---|---|
| [日本語版チャンネル](https://www.youtube.com/@sora_sakurai_jp)、[英語版チャンネル](https://www.youtube.com/@sora_sakurai_en) | 公式（動画） | 全話 | 日・英 | 一次情報。ただし今回は見ていない | 通常の著作物。転載の許諾は確認できず |
| [flossbud/sakurai-game-design](https://github.com/flossbud/sakurai-game-design) | ファン。公式英語字幕（画面焼き込み）を文字認識した全文と、AI による各話の要約、原則302件、14章の学習書 | 261本すべて | 英 | 書き起こしは公式字幕の読み取りなので内容は一次に近い（まれに誤字）。要約と原則は AI 作。README は引用を書き起こしと照合したと述べる | ライセンス表示なし。README は「権利は Sora Ltd.、書き起こしは私的学習用」と記す |
| [MkHunter/sakurai-game-design](https://github.com/MkHunter/sakurai-game-design) | ファン。同じく公式英語字幕の文字認識、手法273件の知識グラフ、画面の一覧画像 | 261本すべて | 英 | 上と独立に作られており、話数・カテゴリ・題が一致する。要約は AI 作（Gemini） | ライセンス表示なし。README は「非公式・非営利、権利者の求めで削除」と記す |
| [kociden/sakurai-skill](https://github.com/kociden/sakurai-skill)（派生：[tonbiattack/sakurai-skill](https://github.com/tonbiattack/sakurai-skill)） | ファン。日本語版の自動字幕を AI が要約した各話の要点 | 257本 | 日 | 作者自身が「自動字幕が元なので聞き取りの誤りが残りうる」「AI の要約で桜井氏の発言そのものではない」と明記 | ライセンス表示なし |
| [kokuren333/Sakurai-Skills](https://github.com/kokuren333/Sakurai-Skills) | ファン。まとめ動画（雑談を除く）を Gemini に見せて作った中間メモから原則177件 | カテゴリ単位 | 英（日本語の説明あり） | 作者自身が「動画との照合は未実施、二次要約として扱うこと」と明記 | ライセンス表示なし |
| [laytonpan の2リポジトリ](https://github.com/laytonpan/-) | ファン。110本あまりの中英対訳と称する | 中身なし（README だけ、もう一方は空） | 中・英 | 使えない | — |
| [senkohome.com の要約記事](https://senkohome.com/sakurai-game-dev-pr/)（英語版 [en.senkohome.com](https://en.senkohome.com/sakurai-game-dev-gameplay/)） | ファンの要約サイト。カテゴリごとに1記事 | 検索で確認できたのは 仕様18、企画・ゲーム設計30、チーム運営15、サウンド14、エフェクト11、広報9（日本語）、Gameplay 29、Chat 31、Game Concepts 12（英語） | 日・英 | 未読（後述の通信制限）。検索結果の断片は上の資料と矛盾しない | 未確認 |
| [note「桜井政博のゲーム作るには」のまとめ（もそ）](https://note.com/mosox2/n/n8bb384686a56) | ファンの索引。「File B01: リスクとリターン」の形でカテゴリ別に動画を並べる | 不明（全話かは未確認） | 日 | 未読 | 未確認 |
| note の R 氏の連載（例：[とにかくゲームさせてみて](https://note.com/rr_r612/n/n33db71a5408c)） | ファンの各話まとめ | 一部 | 日 | 未読 | 未確認 |
| [TheTVDB の全話表](https://thetvdb.com/series/masahiro-sakurai-on-creating-games/allseasons/official) | ファンのデータベース。題と公開日 | ほぼ全話と思われるが未確認 | 英 | 未読 | 未確認 |
| [ピクシブ百科事典](https://dic.pixiv.net/a/%E6%A1%9C%E4%BA%95%E6%94%BF%E5%8D%9A%E3%81%AE%E3%82%B2%E3%83%BC%E3%83%A0%E4%BD%9C%E3%82%8B%E3%81%AB%E3%81%AF)、[ニコニコ大百科](https://dic.nicovideo.jp/a/%E6%A1%9C%E4%BA%95%E6%94%BF%E5%8D%9A%E3%81%AE%E3%82%B2%E3%83%BC%E3%83%A0%E4%BD%9C%E3%82%8B%E3%81%AB%E3%81%AF)、[TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/WebVideo/MasahiroSakuraiOnCreatingGames)、[Nintendo Wiki (Fandom)](https://nintendo.fandom.com/wiki/Masahiro_Sakurai_on_Creating_Games) | ファンの事典 | 概要とカテゴリの説明。全話の要約ではない | 日・英 | 未読 | 各サイトの規約による |
| 報道：[ITmedia 最終回の記事](https://www.itmedia.co.jp/news/articles/2410/23/news144.html)、電ファミの取材（[2022-12](https://news.denfaminicogamer.jp/interview/221228a)、[2024-11](https://news.denfaminicogamer.jp/interview/241105s)）、[Nintendo Life の各話記事](https://www.nintendolife.com/news/2022/08/video-masahiro-sakurai-breaks-down-risk-and-reward-in-games)、[GAME Watch の各話記事](https://game.watch.impress.co.jp/docs/news/1448313.html) | 報道 | 個別の話と、チャンネルの作り方 | 日・英 | 報道として信頼できるが、網羅ではない | 通常の著作物 |

### 字幕について

- 英語版の字幕は動画の画面に焼き込まれており、YouTube の字幕トラックは機械翻訳だけだと、flossbud と MkHunter の README がそれぞれ述べている（私は動画で確かめていない）。そのため英語の全文は文字認識で取り出されている。
- 日本語版には自動字幕があり、kociden はそれを取得して要約している。日本語の公式台本は公開されていない（最終回で桜井氏は台本を字幕・翻訳・確認用に使ったと述べているが、公開の話はない）。

### 書籍

- チャンネルの内容そのものを本にしたものは、検索した範囲では見つからなかった。
- 『桜井政博のゲームについて思うこと ファイナル』（KADOKAWA、2026年11月6日発売、シリーズ第10弾）に、書き下ろしコラム4本の一つとして「桜井政博のゲーム作るには」が入っている。本体は週刊ファミ通の連載コラム（2019年3月14日号〜2021年11月18日号の69本）（[インサイド 2026-09-01](https://www.inside-games.jp/article/2026/09/01/187099.html)、[電ファミ](https://news.denfaminicogamer.jp/news/2609012j)、[KADOKAWA の商品ページ](https://www.kadokawa.co.jp/product/322603000598/)。検索結果の要約で確認、本は未読）。
- 同じ連載の既刊に『桜井政博のゲームを作って思うこと』『桜井政博のゲームを遊んで思うこと』（[KADOKAWA](https://www.kadokawa.co.jp/product/201201000612/)）、『桜井政博のゲームについて思うこと 2015-2019』（コラム103回分、[PR TIMES](https://prtimes.jp/main/html/rd/p/000005782.000007006.html)）などがある。全10冊の巻ごとの収録期間は調べきれていない。リスクとリターンの話は、桜井氏が「2003年に独立して以来話してきた」と B01 の冒頭で述べており、これらのコラムや講演と重なる内容があるはずだが、どの巻のどの回かは未確認。
- 『まんがで知る人と仕事 桜井政博 ゲームで世界をもっと楽しく』（2025年11月18日発売）は半生の学習マンガで、チャンネルの書籍化ではない（[電ファミ](https://news.denfaminicogamer.jp/news/251016s)）。

### この文書の作り方と限界

1. 英語版の話の一覧（題・動画ID・カテゴリ）は flossbud と MkHunter の2つを動画IDで突き合わせた。261本すべてが一致した。番号（A01 など）は MkHunter が英語版の再生リストの並びから付けたもので、公式のまとめ動画の「#01〜」の番号と同じ並びだと考えられるが、1本ずつは確かめていない。
2. 日本語の題は kociden の見出しから取り、公開順とカテゴリの並びで英語版に対応させた。対応づけは機械的に行ったもので、題の意味が合うことを目で確かめた。3本（C16、F06、NEWS02）は日本語の題が取れなかった。E05 の日本語題は note の記事名から補った。
3. 要点は、flossbud の英語の要約と kociden の日本語の要点を読み、自分の言葉で書いた。**どちらも AI が作った要約であり、桜井氏の言葉そのものではない。**
4. ✓ 印の23本は、flossbud の書き起こし（公式英語字幕の文字認識）で該当の発言を自分で確かめた。
5. 取得したリポジトリは作業用の一時フォルダに置いただけで、このリポジトリには入れていない。書き起こしは公式字幕の複製なので、入れるべきでない。

## (b) カテゴリ別の話の一覧

題のリンクは英語版チャンネルの動画。「公開順」は英語版での通し番号（flossbud の番号）。✓ は書き起こしで要点を確かめた話。

### A　仕事の姿勢（Work Ethic）　23本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| A01 | 7 | [Game Development Isn't a Game](https://www.youtube.com/watch?v=jlFkxfkICO8)<br>遊びの仕事は遊びじゃない | 仕事として作る以上、自分の好みは脇に置き、与えられた題材の面白さを見つけ、遊び手を楽しませることを見失わない。 |
| A02 | 12 | [Presentations Are All About Speed!](https://www.youtube.com/watch?v=nkNSNGJvFXk)<br>プレゼンはスピード | プレゼンはテンポよく。前置き・言い訳・代案を省いて核心から入り、図は単純にする。 |
| A03 ✓ | 21 | [Try Telling That to the Player](https://www.youtube.com/watch?v=Ik3deWOVCHI)<br>お客さんに説明できるの？ | 作り手の都合で決めた仕様は遊び手には通じない。妥協が遊び手を損なうなら、プログラマーと別の道を探す。 |
| A04 | 29 | [Spec Changes](https://www.youtube.com/watch?v=bzWibA7izF8)<br>仕様を変えること | 仕様変更は最初の設計で減らす。避けられないときは問題をすぐ出し、選択肢を並べて速く決める。 |
| A05 | 38 | [Writing Game Proposals](https://www.youtube.com/watch?v=2Iiu1k16Ukc)<br>企画書の書き方 | 企画書はスライドで、1枚に絵1つと文2行ほど。カテゴリに分け、読み上げずに話す。 |
| A06 | 52 | [Prep Your Proposals Hot and Fast](https://www.youtube.com/watch?v=1cFrEoiziDA)<br>企画は強火でザッと仕上げる | 企画は熱が冷めないうちに一気に書く。短く、絵を添え、必要なことだけ。魅力を伝えるのは書き手の責任。 |
| A07 | 67 | [You'll Forget the Hardship, But the Game Will Endure!](https://www.youtube.com/watch?v=MPSFfqxpVJk)<br>苦労は忘れる､作品は残る | 開発の苦労は忘れるが、作品とその欠点は残る。楽な方へ逃げない。 |
| A08 | 70 | [Directors Need to Be Unique](https://www.youtube.com/watch?v=WXBS7hk0B7k)<br>ディレクターは”個” | ディレクターには他人が見落とす細部や観点に気づく独自の目が要る。そこにバランス感覚と伝える力を合わせる。 |
| A09 | 83 | [Just Do It Already!](https://www.youtube.com/watch?v=IN-Uh2VfL8c)<br>とにかくやれ!! | 着手できないときは考えるのをやめてすぐ始める。やる気は動いた後に付いてくる。 |
| A10 | 98 | [How I Stuck With My Column](https://www.youtube.com/watch?v=ff7HadWHTJo)<br>なぜコラムを続けられたのか | 長く続けるには軽くする。既に持っている強みを使い、かける時間に上限を決め、義務感を捨てる。 |
| A11 | 109 | [Don't Rely on a "Plan B"](https://www.youtube.com/watch?v=QgkLrqGrwy4)<br>プランBに頼るな | 企画書・仕様書には最善と考える一案だけを書く。代案を並べず、問題が出たらチームで直す。 |
| A12 | 112 | [Branching Tastes](https://www.youtube.com/watch?v=50Khnf80P7M)<br>価値観の幹と枝先 | 好みは年齢とともに枝分かれする。対象は自分の好みでなく市場の俯瞰から選ぶ（幹＝広い層、枝先＝狭いが熱心な層）。 |
| A13 | 126 | [Broad Input, Broad Output](https://www.youtube.com/watch?v=VGsxpvJ4IfM)<br>インプットを太く､アウトプットも太く | 多くのゲームや作品を考えながら取り入れ、定期的に書いて出す。入力と出力の両方を習慣にする。 |
| A14 | 144 | [Keep Your Internal Pressure High](https://www.youtube.com/watch?v=UVnLW47cpFk)<br>内圧をカンカンに高める | 企画を書いている間は人に話さず、投稿もしない。溜めた圧を書類に注ぎ、書き上げてから相談する。 |
| A15 | 158 | [The Majority Shouldn't Always Rule](https://www.youtube.com/watch?v=dP94K69NSVc)<br>無意味な多数決 | 創作上の判断を多数決で決めない。全体像を持つ人が決め、その人に必要な情報を集める。 |
| A16 | 171 | [The Power of Suggestion](https://www.youtube.com/watch?v=QI39AHhZNcY)<br>暗示の力 | 締め切りを「いつか着く目標」でなく「追ってくるもの」と思い込み、自分を動かす。 |
| A17 ✓ | 187 | [Staying True to Your Concept](https://www.youtube.com/watch?v=2LvPC7bIywM)<br>コンセプトは貫くもの | 作り始める前にコンセプトを固め、灯台のように最後までそれを目指す。途中で向きを変えるとチームの仕事を無駄にする。 |
| A18 | 198 | [Competition and Abundance](https://www.youtube.com/watch?v=fWWwELXIAEw)<br>競争と豊穣 | 商品として出すなら、遊び手の時間を取り合う新旧すべてのゲームが競争相手。その豊かさへの感謝を力にする。 |
| A19 | 212 | [Say It, and It Might Come True](https://www.youtube.com/watch?v=sbEFYooj0Y8)<br>言ったことはそうなっていく | 口にする言葉が態度と行動を作る。弱音を広めず、不満は「どう直すか」という問いに変える。 |
| A20 | 228 | [Echo Chambers](https://www.youtube.com/watch?v=AuI0zoKIURY)<br>エコーチェンバー | 賛同ばかり聞こえていないか気づき、客観性を保つ。そのうえで、あえて偏らせる自作の方向は信念を持って貫く。 |
| A21 | 237 | [When Ideas Won't Come](https://www.youtube.com/watch?v=kh0DhZGfaIY)<br>アイデアが出ないとき | アイデアが出ないときは、まず問題の主題を定め、候補をできるだけ多く出してから絞る。 |
| A22 | 249 | [Never Get Into Fights](https://www.youtube.com/watch?v=8kgrvdeLBR8)<br>絶対にケンカするな | 業界は狭い。同僚とは必ずまた仕事をすると考え、喧嘩や陰口、悪い辞め方をしない。 |
| A23 | 260 | [Up is Down, and Down is Up](https://www.youtube.com/watch?v=r8ZZlnvNvBY)<br>上は下なり、下は上なり | ディレクターの指示は上から下へ流れるが、実際は作る人への下からのお願い。全員を味方として敬う。 |

### B　ゲーム性（Game Essence）　29本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| B01 ✓ | 6 | [Risk and Reward](https://www.youtube.com/watch?v=FXqEykD5Ub4)<br>リスクとリターン | ゲーム性とは駆け引き、つまりリスクとリターン。最も危ない瞬間が最も得をする瞬間になるよう、両者を近くに、釣り合う大きさで置く（例：スペースインベーダー）。 |
| B02 ✓ | 9 | [Squeeze and Release](https://www.youtube.com/watch?v=TYh5SJb5gWk)<br>ギュッとしてパッと解消 | 敵・障害・謎で圧をかけ、突破で一気に解放する。解放には成長や選択肢という報酬をつなげる。 |
| B03 | 15 | [Game Essence in Role-Playing Games](https://www.youtube.com/watch?v=BFGkFHb2lBw)<br>RPGのゲーム性 | RPGの駆け引きは探索（奥ほど報酬が大きいが失う物も増える）と戦闘（敵を読み、弱点を突く）。複雑さは対象の層に合わせる。 |
| B04 | 26 | [Fun Beyond Game Essence](https://www.youtube.com/watch?v=Dq7X8-lB0is)<br>ゲーム性以外の面白さ | 駆け引きは面白さの一部にすぎない。操作の楽しさ、物語、再現、クラフト、音ゲーなど別の面白さを見極めて伸ばし、合う所に駆け引きを足す。 |
| B05 | 41 | [The Fiend's Cauldron](https://www.youtube.com/watch?v=ai7pBxHAcvU)<br>悪魔の窯 | 『新・光神話 パルテナの鏡』の難易度の仕組み。ハートを賭けて難しさを上げると報酬が増え、やられると自動で下がる。下げ方が初心者に伝わりにくかった反省も語る。 |
| B06 ✓ | 48 | [Let Players Cheat the System](https://www.youtube.com/watch?v=MVsVTgJKuzU)<br>ズルを許す | ゲームのルール内で得をする抜け道を全部は塞がない。損せず得をするのは楽しく、記憶に残る。 |
| B07 ✓ | 65 | [Falling Sells the Feeling of Flight](https://www.youtube.com/watch?v=j45EIuChfqs)<br>浮遊感は落ちてこそ生まれる | 飛ぶ・速いという気持ちよさは、落ちる・ぶつかるという反対の力と危険があって初めて生まれる。 |
| B08 | 71 | [Do We Really Need Enemies?](https://www.youtube.com/watch?v=atqS7SImuBc)<br>はたして敵は必要なのか | 敵は無くせるが、敵が担うストレスは無くせない。ストレス→解消→成長→進展の輪を、戦闘がなければ別の源で作る。 |
| B09 | 75 | [Consider Rewards First](https://www.youtube.com/watch?v=SpwQkNzNsXk)<br>ごほうび要素はまっ先に | 骨組みができたらすぐご褒美を設計する。貯めた報酬には魅力的な使い道を必ず用意する。 |
| B10 | 82 | [Do Competitive Games Have to Be Complex?](https://www.youtube.com/watch?v=1ggw9xXbzig)<br>対戦は複雑になるもの? | 対戦には長く続く駆け引きを生むだけの仕組みが要るが、どの規則にも理由が必要。ジャンルの「当たり前」を企画のたびに疑う。 |
| B11 | 86 | [Game Essence in Falling-Block Puzzle Games](https://www.youtube.com/watch?v=QOkY6BULsgo)<br>落ちものパズルのゲーム性 | 落ちものパズルの核を、積む危険とまとめて消す見返りとして読み解く。行為でなく「なぜ面白いか」を掴めば、苦手なジャンルでも発想できる。 |
| B12 | 97 | [Dying Comes as a Relief?](https://www.youtube.com/watch?v=vDEJ0sXw8Ks)<br>やられるとスッキリする? | 対戦では、やられると緊張が解け、倒すと不安が生まれることがある。やられ・復帰・撃墜のどちら側も楽しく、もう一度やりたくなるように作る。 |
| B13 ✓ | 105 | [Mountain Climbing Is More Than Just Climbing](https://www.youtube.com/watch?v=Be6km65CuuM)<br>単調な坂は山登りにならない | 敵の強さを遊び手の成長に合わせて一律に上げない。ボスという山と、静かな平地や稼げる場所を交互に置く。 |
| B14 ✓ | 117 | [Make Retries Quick](https://www.youtube.com/watch?v=oSi0wEJHLuA)<br>リトライは迅速に | 「やられた」から操作が戻るまでを最短にする。やられ演出は1秒ほどで短く強く。再開が速いほど難しさは許される。 |
| B15 | 128 | [Is Your Game Appealing Enough to Start Over?](https://www.youtube.com/watch?v=atHnu2fKtZA)<br>やり直しに見合う魅力はあるか？ | 失敗で最初に戻すなら、次に見たい物を見せ続ける必要がある。詰まった人が毎回何を見るかを設計する。 |
| B16 | 134 | [Game Essence in Shooting Games](https://www.youtube.com/watch?v=iN3IyqPjLkc)<br>シューティングゲームのゲーム性 | シューティングの駆け引き。近づくほど火力が上がる、危険の隣に報酬を置く、武器に得失を持たせる。 |
| B17 ✓ | 148 | [More Game Essence Means Less Broad Appeal](https://www.youtube.com/watch?v=ML5wdEWpTuA)<br>ゲーム性を上げると、一般性が下がる | リスクを増やすほどスリルは増すが、誰でも遊べる度合いは下がる。対象を先に決め、初心者向けならあえて抑える。 |
| B18 | 159 | [The Shoryuken Command](https://www.youtube.com/watch?v=zswiCPS5CSM)<br>昇龍拳コマンド | 昇龍拳の入力は最も無防備な姿勢を通る、つまり入力そのものにリスクがある。見返りはそのリスクに釣り合わせ、入力の難しさは対象に合わせて決める。 |
| B19 | 170 | [The Pros and Cons of Leaderboards](https://www.youtube.com/watch?v=g7nC6NtTMIk)<br>ランキングの功罪 | ランキングは目的と公平な対戦を与えるが、素の順位表はほぼ全員に「負けている」と伝える。全体の中での強さなど、多くの人が成功を感じる見せ方にする。 |
| B20 | 178 | [What is “Play”?](https://www.youtube.com/watch?v=g5uooUqdXXs)<br>遊びって、何？ | カイヨワの遊びの4分類（競争・偶然・模倣・めまい）を点検表に使う。競争を核に、残り3つを重ねる。 |
| B21 | 188 | [Faithfulness Comes First in Licensed Games](https://www.youtube.com/watch?v=EgUvH3YMVCM)<br>キャラゲームはらしさが第一 | 版権・キャラクターのゲームは原作らしさとファンの満足が第一、面白さは第二。原作の設定のうち自然に遊びになるものを探す。 |
| B22 | 193 | [Game Essence in Action Games](https://www.youtube.com/watch?v=EzwCc2_8OzU)<br>アクションゲームのゲーム性 | ジャンプ、ダッシュ、近接、射撃、回避、弾き、隠れる。アクションの各動作は危険と好機の組になっている。真似でなく理由を理解する。 |
| B23 | 203 | [Making "Work" Games Fun](https://www.youtube.com/watch?v=4SFOO23m-bI)<br>作業ゲームを面白くするには | 駆け引きが薄い作業ゲームでも、現実の仕事の再現、稼いで道具を良くする循環、終わりが見えない作りで引き込める。 |
| B24 ✓ | 213 | [Better Than Not Being Able to Beat the Game](https://www.youtube.com/watch?v=G3eacnEqdV0)<br>クリアできないよりマシ | 詰まった遊び手に必ず先へ進む手を用意する（いつでも難易度変更、連続失敗でスキップなど）。諦められたら、その難しさに価値はない。 |
| B25 | 219 | [Mandatory Strategies and Strategic Balance](https://www.youtube.com/watch?v=U1b2OXdNcUY)<br>強制感と攻略バランス | 決まった攻略を強いるか、自由に攻めさせるか。その位置は他作の答えの写しでなく、自作の仕組みから意図して決める。 |
| B26 | 230 | [Game Essence in Strategy Games](https://www.youtube.com/watch?v=3eG3expp5KM)<br>戦略シミュレーションのゲーム性 | 戦略シミュレーションは対称な公平さから始め、相性・コスト・能力・射程で駆け引きを作る。 |
| B27 | 238 | [How Good Were the Player’s Actions?](https://www.youtube.com/watch?v=IGpEp0R1_xY)<br>どれぐらい良いことをした？ | 難易度・報酬・罰は「遊び手はどれだけ良い（悪い）ことをしたか」で決め、結果に納得感を持たせる。 |
| B28 | 247 | [Amplify Both Strengths and Weaknesses](https://www.youtube.com/watch?v=fc-hOvTBTCc)<br>長所を伸ばし、短所も伸ばす | キャラや技の調整では山と谷を残す。強い点を削って均すのでなく、副次的な数値を下げる。 |
| B29 ✓ | 256 | [Give Yourself a Handicap When Balancing Your Game](https://www.youtube.com/watch?v=2T86JqRAKjc)<br>ハンデをつけてバランス調整 | 作り手は自作に慣れすぎていて基準にならない。片手・体力減などのハンデを自分に付けて調整し、思うよりさらに易しくする。 |

### C　企画・ゲーム設計（Planning & Game Design）　30本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| C01 | 5 | [Frame Rates](https://www.youtube.com/watch?v=Rjdmi7628GM)<br>フレームはコマ数 | フレームはゲームの時間の単位（距離＝時間×速度）。フレームレートは意図して選ぶ（60fpsが理想、30fpsは許容範囲）。 |
| C02 ✓ | 17 | [Just Let Them Play!](https://www.youtube.com/watch?v=PlbwQ_rntCM)<br>とにかくゲームさせてみて | 遊び始めの3分で面白さが分かるようにする。PVでも冒頭でも早く実際の遊びに入れ、長い物語やCGは後に回す。 |
| C03 | 23 | [Keeping Rewards in Sight](https://www.youtube.com/watch?v=KePsEzN-IAM)<br>目の前に吊られたごほうび | 次の報酬を、見える所・届きそうな所に置く。どこまで来てあとどれだけかを示し、常に目標で引っ張る。 |
| C04 | 34 | [Making a Living Making Games](https://www.youtube.com/watch?v=_-WyivvfibM)<br>ゲーム作りで食っていくには | ゲームを仕事にする近道は自分で作ること。完成させ、人に遊ばせ、反応から学ぶ。 |
| C05 | 42 | [A Small Window Into the World](https://www.youtube.com/watch?v=DGIJk0Uh8jU)<br>世界の窓はとっても狭い | 画面は遊び手の視野の約30度しかない狭い窓。遊びと対象がそこにどれだけ映るかを意図して決める。 |
| C06 | 51 | [The Potential of One Button](https://www.youtube.com/watch?v=tafG03n89MY)<br>ワンボタンでできること | 操作は遊びに合わせる。ボタン1つでも連打・タイミング・反応・押して離す遊びが作れる。入力は手触りが良くなるときだけ増やす。 |
| C07 | 57 | [Deconstruct, Analyze, and Rebuild](https://www.youtube.com/watch?v=7VD0K1Sr5u0)<br>分解､考察､再構築 | 面白いものを写さない。どの部分が面白いか分解し、なぜか（多くはリスクとリターン）を考察し、自分の仕組みに組み直す。 |
| C08 | 64 | [Good Errands and Bad Errands](https://www.youtube.com/watch?v=IM9P9NIKo10)<br>良いおつかい、悪いおつかい | おつかいは包み方次第。見合う報酬、頻繁な小さな喜び、攻略の自由、短い帰り道、世界に結びついた謎。 |
| C09 | 76 | [Learn to Count Frames!](https://www.youtube.com/watch?v=JZ1Jd0u3b6U)<br>フレームを計れるようになれ！ | 60fpsのフレームの長さを「1と2と」と体で数えられるようにする。時間・速度・距離をフレームで指定でき、実装のずれにも気づける。 |
| C10 | 85 | [Making Tutorials Feel Natural](https://www.youtube.com/watch?v=Xz53DEwuAcU)<br>自然なチュートリアル | 操作は別の練習場でなく、進行に織り込んだ本物の課題で教える。出だしを遅くしない。 |
| C11 | 95 | [Praise the Player!](https://www.youtube.com/watch?v=fryDyXROp8A)<br>ほめてやれ! | 良いプレイは歓声・仲間・ボーナス・祝う演出でわざわざ褒める。アイテムや進行だけでは「よくやった」は伝わらない。 |
| C12 | 104 | [Don't Be Unresponsive](https://www.youtube.com/watch?v=eia2IAmvtKI)<br>ノーリアクションを排除せよ | どのボタンを押しても何か反応を返す。決定を複数のボタンに割り当て、ムービー中の入力にはスキップ案内を出す。 |
| C13 | 113 | [Game Writing is Unique](https://www.youtube.com/watch?v=ssvIEm_2mYM)<br>ゲームのシナリオは特異 | ゲームの物語は遊びを軸に書く。遊びから始め、主人公の視点を保ち、物語の都合で勝ちを帳消しにしたり仲間を奪ったりしない（破るなら意図して）。 |
| C14 | 120 | [The Fun in Picking Sides](https://www.youtube.com/watch?v=A_A4tgLIXO4)<br>応援する楽しみ | 観る側に一方を応援する理由（小さな賭けでも）を与えると、勝負はずっと面白くなる。 |
| C15 | 129 | [Motion Sickness in 3D Games](https://www.youtube.com/watch?v=OS4CZkBBbW4)<br>3Dゲームで酔う場合 | 3D酔いは画面の動きと体感のずれから起きる。足音の揺れや慣性の揺れを弱める設定を用意し、実際に酔う人で試す。 |
| C16 | 137 | [Staying Organized with Hierarchical Outlines](https://www.youtube.com/watch?v=ZzCfzwe23kw)<br>（日本語題は未確認） | アイデアや仕様は折りたためる階層アウトライン（見出し・小見出し・詳細）で管理し、人に見せる前に整える。 |
| C17 | 151 | [Planning Your Game’s Rewards](https://www.youtube.com/watch?v=44ONFHla-sw)<br>見返りを想定する | 報酬は企画段階で設計し、コンセプトに合う種類を選ぶ。対戦のように強化が合わないなら、解放・収集・目標で報いる。 |
| C18 | 161 | [Avoiding Comparison](https://www.youtube.com/watch?v=gYuvggptkDM)<br>あるものでしかわからない | 新作を既存作との比較で説明しない。それ自体の特徴を語る。 |
| C19 | 164 | [Making Sequels](https://www.youtube.com/watch?v=plPR6-Gqemc)<br>続編のありかた | 続編は既存の仕組みと道具という助走を使って広げるが、前作よりはっきり面白くする。繰り返すだけなら売上は半分ほどと見る。 |
| C20 | 175 | [It’s Easier If They Already Know](https://www.youtube.com/watch?v=ANerCiyfJjo)<br>知っていることは話が早い | ジャンルの事実上の標準操作を使えば説明を省ける。ただし新規の人を支え、ボタン変更もできるようにする。 |
| C21 | 182 | [Customization Lets Your Imagination Play](https://www.youtube.com/watch?v=rwE-EEn3hYU)<br>カスタマイズは想像で遊ぶ | カスタマイズが面白さの一部なら、その作業も面白くする。効果を見せる、得失をはっきりさせる、速く選べる、すぐ試せる、見た目が格好いい。 |
| C22 | 196 | [Crafting “Similar” Games](https://www.youtube.com/watch?v=BO_q72ug1eA)<br>同じような作品 | 憧れの作品の模倣から始めてもよいが、完成時には元にない魅力が幾つも要る。でなければ元を遊べば済む。 |
| C23 | 200 | [Presenting Scores](https://www.youtube.com/watch?v=FeekeBW26AI)<br>スコアの見せかた | スコアを当たり前としない。年齢・金額・戦闘力など意味のある単位を与え、増える瞬間を気持ちよく見せる。 |
| C24 | 206 | [Using Parameters to Establish Characters](https://www.youtube.com/watch?v=zwiS1L6QVY0)<br>パラメーターでキャラ立ちを | キャラは無難な基準から始め、数値と固有の仕組みを一言で言い表せるまで振り切る。その実装工数も見込む。 |
| C25 | 214 | [A World with Less Color](https://www.youtube.com/watch?v=obnjR8KJ9nk)<br>色が薄れた世界 | 色の区別に遊びが依るなら色覚フィルターで確かめ、近い色は明るさで分ける。白黒でも見て、背景が前景に勝たないようにする。 |
| C26 | 221 | [Computer-Controlled Players](https://www.youtube.com/watch?v=uleauI0IwZM)<br>コンピュータープレイヤー | CPUは間合い・タイミング・相手の状態のデータから組み、人間らしい反応の限界を与える。完璧さより、攻めてきて倒せる楽しさに合わせる。 |
| C27 | 233 | [In-Game Cutscenes](https://www.youtube.com/watch?v=VZRh0P40RAM)<br>ゲーム内ムービー | ムービーは感情・分かりやすさ・息抜きに効く所で使う。短く締め、必ず飛ばせるようにし、QTEは慎重に扱う。 |
| C28 | 235 | [Start with the Climax](https://www.youtube.com/watch?v=eAd0pt-uv8g)<br>最初にクライマックスを | 遊び手が操作できる山場から始め、背景の説明は後に回す。 |
| C29 | 242 | [Being Kind to Beginners](https://www.youtube.com/watch?v=R7rd4-ua2AI)<br>初心者にはやさしく、気持ちよく | 新しい遊び手の入口を、夢中になるまで低くする。説明しすぎない。叩きのめされた初心者は辞める。 |
| C30 ✓ | 250 | [Be Mindful of the Time Players are Giving You](https://www.youtube.com/watch?v=-49L25Q0YAU)<br>いただく時間を意識する | 遊ぶ時間は遊び手が払うコストで、売り文句ではない。面白さを先に作り、操作している時間の割合を高く保つ。 |

### D　仕様（Design Specifics）　18本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| D01 ✓ | 3 | [Stop for Big Moments!](https://www.youtube.com/watch?v=OdVkEOzdCPw)<br>大事なところはストップ！ | 攻撃が当たる、ボスを倒す、やられる。大事な瞬間に動きを短く止め（ヒットストップ）、成功や失敗の重みを感じさせる。止め・画面揺れ・スローを重ねる。ジャンルを問わず使うよう勧める。 |
| D02 | 19 | [Giving "Weight" to Buttons](https://www.youtube.com/watch?v=9qzUwoKT9T8)<br>物理ボタンに重たさを感じさせる | 同じ物理ボタンでも、画面の動き（移動速度、慣性、ジャンプ、遅延、フレームレート）で重くも軽くも感じる。キャラごとに重さを変える。 |
| D03 | 37 | [Jump Physics](https://www.youtube.com/watch?v=noKsDZ-UPq8)<br>ジャンプのしくみ | ジャンプは上向きの初速と毎フレームの下向き加速で作り、上昇・落下・空中制御・踏み切りを目的に合わせて形作る。 |
| D04 | 47 | [Eight Hit Stop Techniques](https://www.youtube.com/watch?v=tycbMSjDDLg)<br>8つのヒットストップ仕様 | 『スマブラ』のヒットストップの工夫。受けた側を（当たり判定は動かさず見た目だけ）攻撃側より大きく震わせる、威力と技ごとの係数で長さを決める、止めの間にポーズを補間する、など。小さな工夫の積み重ねで強く感じる。 |
| D05 | 61 | [Don't Anchor Your Center Point](https://www.youtube.com/watch?v=kLmd2F8LaLk)<br>注視点をくっつけない | カメラの注視点をキャラに固定しない。特に縦は追従を弱め、跳躍や回避を体感させる。 |
| D06 ✓ | 73 | [Say No to Slow!](https://www.youtube.com/watch?v=3qEKNxp_-Qs)<br>遅さは罪 | 待ち時間、何もない区間、長いムービーなど、遊んでいない時間を削る。遅さは誰にも好かれなくなる原因になる。 |
| D07 | 84 | [Units of Speed](https://www.youtube.com/watch?v=_B0cpF8fQ4s)<br>速度の単位 | 速度はチーム共通の単位（2Dならピクセル/フレームなど）で書く。速度の感覚を鍛え、最初の数値を外さない。 |
| D08 | 102 | [Behavior at Ledges](https://www.youtube.com/watch?v=rcuihq0j7VM)<br>ガケぎわのふるまい | 崖から落ちるかどうかを動作ごとに決める。勢いのある突進は落ち、短い踏み込みや回避は端で止める。 |
| D09 | 119 | [Maps Are Game Screens, Too](https://www.youtube.com/watch?v=-Fhj07C1ou0)<br>マップもゲーム画面 | マップも遊びの画面として設計する。案内の情報は本画面に入れ、ミニマップばかり見させない。 |
| D10 | 141 | [Unexpected Results](https://www.youtube.com/watch?v=6P8zwwQ9OhU)<br>想定外の完成形 | 終盤の最適化や、開発機と製品機の差で、調整した難易度が黙って変わることがある。最終版と実機で確かめ直す。 |
| D11 | 154 | [Flick Input](https://www.youtube.com/watch?v=ChNceKFm2kI)<br>はじき入力 | 新しい入力装置が出たら、それにしかできない操作を探す（スティックを倒す速さでダッシュ＝はじき入力）。使い道を詰め込みすぎない。 |
| D12 | 173 | [Teaching Players How to Play](https://www.youtube.com/watch?v=Icl-jMlz1iY)<br>How to Play | 操作は説明文や別室の練習でなく、本物のゲームを遊ばせながら教える。その工程を日程の中で守る。 |
| D13 ✓ | 189 | [Randomness Spices Games Up](https://www.youtube.com/watch?v=e9v_FwUGOwY)<br>ランダム性は彩りを添える | ランダムは繰り返し遊びを新鮮にし、対応を促す。ただし運だけで負けさせず、腕を競う場からは外す。 |
| D14 | 202 | [Handicap Systems](https://www.youtube.com/watch?v=-aA_mjpCPMg)<br>ハンデブースト | 対戦で腕の差をどれだけ均すかを意図して決める。カジュアルなら追い上げの仕組み、実力を映すなら控えめに。 |
| D15 ✓ | 218 | [Average and Mediocre Are the Same Thing](https://www.youtube.com/watch?v=KW4x-_Y8BmM)<br>平均と平凡は同じ | 調整で強みを削って均すと全部が同じになる。平均は平凡。短所を伸ばして強みと釣り合わせる。 |
| D16 | 231 | [Online Updates](https://www.youtube.com/watch?v=e89D_CG9P0g)<br>オンラインアップデート | 発売後の更新は当てにするものでなく、おまけ。遊び手が離れた後では直しても届かないので、出荷時に最良にする。 |
| D17 | 246 | [Speedy Screen Transitions](https://www.youtube.com/watch?v=9ic7LEHtekM)<br>画面遷移は素早く | 画面の切り替えはできる限り速く。読み込みを隠す必要があるなら、遅いフェードと暗転でなく、ゲームに合う見せ方にする。 |
| D18 | 255 | [What Happens When You Shift the Center of Gravity?](https://www.youtube.com/watch?v=jeA-m-Bzs04)<br>重心をズラすとどうなる？ | 真っすぐな軌道や中心ぴったりの回転に甘んじない。軌道を揺らし、回転軸をずらして、動きに個性を出す。 |

### E　チーム運営（Team Management）　15本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| E01 | 43 | [Sharing Info Within a Team](https://www.youtube.com/watch?v=40ryMOr36fw)<br>チームの情報共有 | 日報、今日の1枚、定期的な発表会で、全員を作品全体とつなぐ。 |
| E02 | 50 | [Jobs in Game Development](https://www.youtube.com/watch?v=Hk2npGxEQRo)<br>ゲームを作る職種 | 各職種が何をするかを知り、全員に目的を共有する。 |
| E03 | 60 | [Don't Wait to Speak Your Mind](https://www.youtube.com/watch?v=f3UjN6cCBYY)<br>思ったことはすぐに言え | 作品やチームへの懸念は思った時に、改善案と一緒に言う。直せるのは開発中だけ。 |
| E04 | 88 | [Ten People Can Produce Seven People's Work](https://www.youtube.com/watch?v=1-iZFmenARA)<br>10人チームは7人分 | 管理の手間で、10人の成果は約7人分になると見積もる。大きくなるチームは、各班が成果を見せ合う定例で揃える。 |
| E05 | 114 | [Explain Ideas to Everyone at Once](https://www.youtube.com/watch?v=CafmzxRBo4Y)<br>全員まとめて意図を知る | 指示や意見は1人を介さず、関係者全員に同時に伝える。 |
| E06 | 123 | [Daily Report Suggestions](https://www.youtube.com/watch?v=T6XgiBzYbzs)<br>日報のすすめ | ディレクターが毎日の社内報告（画像1枚と3〜5の話題、コメント可）を出す。信頼と全体像の共有になる。 |
| E07 | 136 | [Bug Testing Never Ends](https://www.youtube.com/watch?v=yIXB0vGJBuw)<br>デバッグは終わらない | 全組み合わせのテストは不可能。壊れやすい所（他キャラを操る処理、場面転換、極端な地形、成長・数値系）を狙い、直すたびに広く再確認する。 |
| E08 | 162 | [Making Games as Part of a Company](https://www.youtube.com/watch?v=fiCLKUQtKg0)<br>会社でゲームを作ること | 会社で作ることの取引（安定した給与とリスクの共有と引き換えに、ヒットしても個人の利益にはならない）を理解する。 |
| E09 | 177 | [Finish Everything Within the Day](https://www.youtube.com/watch?v=j1qLM0yfOuY)<br>その日のうちに全てこなす | 監修の依頼は届いたその日に返してチームを止めない。監修をしない時間帯も確保する。 |
| E10 | 191 | [Don’t Put Decisions Off](https://www.youtube.com/watch?v=NaWuNgpYDi4)<br>決断を先送りにするな | 「あとで」と言わず、その場で決める。待たせる間チームは止まる。誤りに気づいたら直す。 |
| E11 | 208 | [Bug Testing Systems](https://www.youtube.com/watch?v=mQJEWMmZutA)<br>デバッグの体制 | バグ取りは専任・チケット制で回す（最新ビルド、網羅、重要度分け、直せる人へ回す）。 |
| E12 | 220 | [Play Testing Keeps Going](https://www.youtube.com/watch?v=TayNJ4603Hc)<br>モニタリングは果てなく続く | バランス調整は専任のテスターと（あれば）オンライン対戦のデータに頼り、ディレクターは主に各キャラの個性を守る。 |
| E13 | 234 | [Directors and Producers](https://www.youtube.com/watch?v=isEMP5_Eems)<br>ディレクターとプロデューサー | 内容とコンセプトを持つディレクター1人と、金・人・宣伝を持つプロデューサー。両者が同じ品質目標を向く。 |
| E14 | 248 | [Elementary School Play Testers](https://www.youtube.com/watch?v=aACUZ769djE)<br>小学生モニター | 小学生に気楽に遊んでもらい、黙って観察する。大人が隠す操作のつまずきや退屈が正直に出る。 |
| E15 | 258 | [A Director’s Job is to Trim](https://www.youtube.com/watch?v=MS2Tf3nXhZE)<br>ディレクターは切る仕事 | ディレクターは作るだけでなく切る。計画がずれたら削って戻す。それには悪い知らせも含めた、早く正確な報告が要る。 |

### F　グラフィック（Graphics）　20本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| F01 | 10 | [Draw the Light, Not the Asset](https://www.youtube.com/watch?v=FuAtKjEuck8)<br>素材を描かず、光を描く | モデルとテクスチャで完成としない。色のついた光、色相のずれ、空気感で、その場の光を受けている様子を描く。 |
| F02 | 30 | [Emphasize Objects with Collision](https://www.youtube.com/watch?v=FfPN4ZGgBpo)<br>判定のあるものを強調する | 当たり判定のある地形を目立たせ、判定のない背景は抑える。遊びやすさをわずかに優先する。 |
| F03 | 44 | [Distinguishing Between Major and Minor Elements](https://www.youtube.com/watch?v=NBXt-Uq7dHg)<br>大事と小事を見分ける | 限られた性能と手間は、遊び手が実際に見る所（画面中央、遊ぶ面、近くで見る物）に使う。 |
| F04 | 63 | [Get the Sense of Scale Right](https://www.youtube.com/watch?v=A6Rbb5sK4nI)<br>スケール感は正しく合わせる | 大きさは形でなく質感で伝わる（テクスチャの縮尺、彩度とツヤの抑え、表面の細部）。CGは放っておくと模型に見える。 |
| F05 | 90 | [Supervising Art Through Retouches](https://www.youtube.com/watch?v=s08NT-TVCvU)<br>レタッチ監修 | 絵の監修は言葉より見せる。本人の絵に5〜10分で手を入れて方向を示し、仕上げは描き手に任せる。 |
| F06 | 99 | [An Up-Close Look at Smash Bros. Stages](https://www.youtube.com/watch?v=lvYN7JciOdk)<br>（日本語題は未確認） | 『スマブラSP』のステージを近くで見る回。多数の作品世界を、8人対戦・60fpsの制約の中で再現した。 |
| F07 | 115 | [The Basics of Pixel Art](https://www.youtube.com/watch?v=NDno0U5UxSI)<br>ドット絵の初歩的な話 | 小さな枠と少ない色では、奇数幅で中心を持つ対称形を描き、足す色には一つずつ役目を持たせる。 |
| F08 | 130 | [Unifying Visual Style](https://www.youtube.com/watch?v=BLzEMMcwUKk)<br>タッチを合わせる | 最も上手い人のイメージボード数枚を基準にし、全員がその1つの画風に合わせて作る。 |
| F09 | 138 | [A Fight Between Live Action and Animation](https://www.youtube.com/watch?v=luB-5GqW55Q)<br>アニメと実写が戦うような | 画風の違うキャラを同じ画面に出すときは、色・質感の細かさ・等身・現実味を共通の中間へ寄せる。 |
| F10 | 152 | [Do Graphics Impact Fun?](https://www.youtube.com/watch?v=VM-kH-j9_OQ)<br>絵はゲームの楽しさに関係ある? | 絵とゲーム性は互いを支える。遊びが環境に存在感を与え、絵は遊んでもらえるかを決める。両方を上げる。 |
| F11 | 165 | [Odds and Ends of Supervising](https://www.youtube.com/watch?v=wKQ2v9kno9I)<br>監修あれこれ | 遊び手の目に入るものすべてに、加筆画像・図・原作との比較で具体的に指摘する。見やすさ、判定と動きの一致、原作らしさを特に見る。 |
| F12 | 174 | [Making Things Look Miniature](https://www.youtube.com/watch?v=omeFOX21-wc)<br>ミニチュア効果 | 浅い被写界深度と高い彩度は物を小さく見せる。大きく見せたいなら、ぼかしを避け、大きく遠い物の彩度を下げる。 |
| F13 | 184 | [Dealing With Color Disparity](https://www.youtube.com/watch?v=240NQ--7xvU)<br>アナログな色合い統一 | モニターや照明で色は違って見える。基準画面、目での調整、中立な照明で、色を合わせる手順を持つ。 |
| F14 | 192 | [Motion Blur](https://www.youtube.com/watch?v=xAgkRtpAUFI)<br>モーションブラー | 動きを伝えコマの間を埋めるブラーは、控えめに自然に。強すぎると動きが読めない。 |
| F15 | 205 | [Making the Imaginary Feel Real](https://www.youtube.com/watch?v=bVEPp5n-ysE)<br>無いものをあると感じさせる | ゲームの世界は質量のない幻。質感、光への反応、重さ、使われ方、置かれ方、空気の流れまで整えて、実在を感じさせる。 |
| F16 | 215 | [Final Output](https://www.youtube.com/watch?v=MGPwDINsVbU)<br>最終出力 | 性能の高い機械では、個々のモデルでなく最終的に合成された1枚（ポストプロセス、色、反射）で絵を判断する。 |
| F17 | 224 | [All to Destroy One Wall](https://www.youtube.com/watch?v=rV1Vnt1dVlQ)<br>カベ破壊ひとつに | 壁が壊れる表現ひとつでも、それと分かるまで絵で具体的に指摘する。何度やっても届かなければ割り切って進む。 |
| F18 | 232 | [Manga-like Visuals](https://www.youtube.com/watch?v=U9lQpn67Wos)<br>マンガ的表現 | 横顔で口を顔の側面に描くなど、漫画・アニメの非現実的な約束事を、キャラが伝わるなら使う。 |
| F19 | 243 | [Establishing Characters Through Their Design](https://www.youtube.com/watch?v=PDjdquhVHU4)<br>キャラを立てるデザイン | 誇張した読み取れるシルエットと強いポーズでキャラを立てる。関わる全員がそのキャラの核を理解する。 |
| F20 | 253 | [Odds and Ends of Supervising: Sora Edition](https://www.youtube.com/watch?v=qqjXBzWX3_A)<br>監修あれこれ：ソラ編 | 品質は具体的で執拗な磨きから出る。ポーズ、余韻、エフェクトの見やすさ、コントラストを見て、小さな欠点も加筆画像ですぐ伝える。 |

### G　モーション（Animation）　18本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| G01 | 14 | [Assigning Animations](https://www.youtube.com/watch?v=fV8xIP480qk)<br>モーション指定の仕方 | モーションを作る前に、各技の全体の長さと攻撃発生のタイミング（駆け引きから決める）の一覧と、ポーズを付けたフィギュアの写真を渡す。 |
| G02 ✓ | 28 | [Too Much is Just Right](https://www.youtube.com/watch?v=zNBKzLzDKtM)<br>やり過ぎてちょうどよい | 攻撃のポーズは「これでよい」の先まで誇張する。小さな画面では、ほどほどの動きは弱く見える。 |
| G03 | 36 | [Breaking Down Attack Animations](https://www.youtube.com/watch?v=LewXWM7HDd8)<br>攻撃モーションの内訳 | 攻撃を待機・構え・攻撃・フォロースルーに分ける。構えへ一瞬で入り、当たりをヒットストップで止め、余韻を見せ、キャンセルできるフレームを置く。 |
| G04 ✓ | 49 | [Making Lead-ins Instant and Impactful](https://www.youtube.com/watch?v=E8DKndKkHw8)<br>かまえは瞬時に極端に | ボタンを押した瞬間にポーズを変え、入力が通ったことを伝える。溜めの長さは、反応の良さと迫力、オンラインの遅延を秤にかけて決める。 |
| G05 | 62 | [Attack Poses](https://www.youtube.com/watch?v=99gdMDF7V2E)<br>攻撃ポーズ | ヒットストップで止まるポーズが最も記憶に残る。誇張し、左右非対称にひねり、遊ぶ視点から輪郭がはっきり読めるようにする。 |
| G06 | 77 | [Follow-Throughs Make the Impact](https://www.youtube.com/watch?v=cIB0BUe6Ihk)<br>フォロースルーで印象が決まる | 攻撃後の戻りは表示時間の大半を占める。大きく表情豊かに描いて重さを伝え、操作が戻ると期待される所にキャンセルを置く。 |
| G07 | 91 | [Exaggerate to Make Up for Information Loss](https://www.youtube.com/watch?v=Ivwt37x-2EU)<br>情報が減るからおおげさにふるまう | ゲームのキャラは、現実の人より伝わる情報が少ない。特に小さく映るときは、演技と動きを大げさにする。 |
| G08 | 106 | [Posing Suggestions](https://www.youtube.com/watch?v=LsSF_H-W-w8)<br>ポージングのススメ | フィギュアを実際に動かして、格好いいポーズを見る目を養う。対称と直線を崩し、頭や手足に角度をつけ、重心をずらす。 |
| G09 | 121 | [Squashing and Scaling](https://www.youtube.com/watch?v=Sm0LAm4sJKc)<br>扁平スケーリング | 体積をほぼ保ったまま潰し伸ばすスケーリングで、質感と生命感を出す。 |
| G10 | 142 | [Damage Animations](https://www.youtube.com/watch?v=0xHE3ypX96U)<br>ダメージモーション | ダメージの1フレーム目は、待機と全く違う極端で非対称な痛がるポーズにする。ヒットストップがそのコマを見せるので、遠くからでも当たりが分かる。 |
| G11 | 150 | [The Perils of Interpolation](https://www.youtube.com/watch?v=oFwamE6Hy04)<br>モーション補間のワナ | ツールの自動補間にキーポーズを薄めさせない。キーへ素早く到達し、溜めと打撃に時間を使う。 |
| G12 | 166 | [Facial Animations](https://www.youtube.com/watch?v=TUHL7Ex-RH8)<br>フェイシャル | 顔が小さい、またはデフォルメされているなら、表情は出来たと思う所からさらに押す。 |
| G13 | 181 | [Flipped Animation](https://www.youtube.com/watch?v=TJDMDxnWU5g)<br>フリップモーション | 横視点のゲームでは振り向き時にモーションを反転させ、常に顔を画面側に見せる。利き手の問題と追加の手間を見込む。 |
| G14 | 194 | [Animation Blending](https://www.youtube.com/watch?v=HYHajZ0wBfU)<br>モーションブレンド | モーション間のブレンドは短く切れよく。長い自動ブレンドはリズムと迫力を殺す。 |
| G15 | 210 | [Portraying Fingers](https://www.youtube.com/watch?v=nCvdmQKrjf8)<br>指の表現 | 前腕で振る物は指を斜めに握らせると自然。指の骨と処理は効く所にだけ使う。 |
| G16 | 225 | [Always Keep Attack Collision in Mind](https://www.youtube.com/watch?v=rwwF_4blK-o)<br>攻撃判定を常に意識 | モーション担当は、攻撃判定がいつどこに出るかを常に把握し、最も強いポーズを当たるコマに合わせる。 |
| G17 | 236 | [The Limitations of Skeletons](https://www.youtube.com/watch?v=q77TZaISg1Y)<br>スケルトンの限界 | 現実的な骨格リグなど便利な道具に、動きの限界を決めさせない。良い動きは現実の制約を超える。 |
| G18 | 251 | [Rotation on Two Axes](https://www.youtube.com/watch?v=Mh7nTn9_r40)<br>二軸で回転 | 機械でないものを1軸だけで回さない。主な回転に第2の軸を添え、つながる関節も動かす。 |

### H　エフェクト（Effects）　11本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| H01 | 16 | [Make It "Pop"](https://www.youtube.com/watch?v=kcYDrtRvuKg)<br>モヤっとさせるな | 加算合成だけに頼るとぼやける。くっきりした形と暗い色を混ぜ、どんな背景でもコントラストで目立たせる。 |
| H02 | 35 | [Let Your Characters Shine](https://www.youtube.com/watch?v=0ucvynuIe-o)<br>キャラクターを際立たせる | 大きなエフェクトでキャラを埋もれさせない。隙間、見る側で変わる形、縁取りで見えるようにする。 |
| H03 | 56 | [Flash, Blast, and Smoke](https://www.youtube.com/watch?v=ZDopYzDX-Jg)<br>閃光､爆発､残煙 | 爆発は一発の炎でなく、閃光→爆発→煙→収束の段階で組む。 |
| H04 | 79 | [Visual Effects in Slow Motion](https://www.youtube.com/watch?v=353K_6kPqeE)<br>エフェクトをスローで見てみよう | エフェクトは一瞬に多くの情報を詰める。スローで見て作りを学ぶ。 |
| H05 | 103 | [Screen Shake](https://www.youtube.com/watch?v=2JXR7IASSog)<br>画面振動 | 大きな衝撃に画面の揺れを使う。規模ごとに揺れ方を変え、カメラの距離と画角で補正し、少しばらつかせて収束させる。画面が読めなくなるほどは揺らさない。 |
| H06 | 131 | [Hit Marks](https://www.youtube.com/watch?v=B-P4ysHSjCg)<br>ヒットマーク | ヒットマークの点検項目。衝撃に見合う派手さ、位置の正しさ、要素の重ね、キャラを隠さない、長さ、明暗両方の色。ヒットストップの間にも動かす。 |
| H07 | 153 | [Billboards](https://www.youtube.com/watch?v=_o29OOOarPY)<br>ビルボード | 常にカメラを向く板（ビルボード）は安く使えるが、回り込むと不自然になるなどの弱点を知って使う。 |
| H08 | 179 | [Blade Trails](https://www.youtube.com/watch?v=X0GdWg2Q7z8)<br>風切り | すべての振りに、武器に合った軌跡（消えていく帯）を付ける。無いと攻撃の迫力が失われる。 |
| H09 | 201 | [Making Effects the Right Size](https://www.youtube.com/watch?v=rXwo0qcKJDk)<br>効果は正しい大きさ感で | エフェクトの密度を世界の縮尺に合わせる。大きな炎は細かく多くないと、ろうそくに見える。 |
| H10 | 223 | [Flashing Effects](https://www.youtube.com/watch?v=Mmw39T_dBLI)<br>フラッシング | 短い全画面フラッシュで衝撃を、キャラの点滅で状態変化を伝える。暗い要素を入れてコントラストを保つ。 |
| H11 | 244 | [The Limitations of Particle Effects](https://www.youtube.com/watch?v=jAQv4PTQvQE)<br>パーティクルの限界 | パーティクルは必ず処理を食う。短く速く、1枚に複数を描き、時間と位置をずらし、大きく描く。 |

### I　サウンド（Audio）　14本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| I01 | 25 | [Make the Tempo Match the Game](https://www.youtube.com/watch?v=hGp2Jw5dLH8)<br>ゲームに合ったテンポ感 | 曲のテンポ（BPM）を、動きの速さと場面の気分に合わせる。 |
| I02 | 32 | [Strike a Balance with Sound Effects](https://www.youtube.com/watch?v=qKjD5qbLUeI)<br>重要度で効果音バランスを取る | 効果音の音量は動作の大きさでなく、遊び手への重要度で決める（勝敗を分ける出来事が最上位、足音は下位）。 |
| I03 | 54 | [Listen in Various Environments](https://www.youtube.com/watch?v=WUy4lTUhj80)<br>いろんな環境で聞き比べ | ヘッドホン、PCスピーカー、そして安いテレビで聞いて調整する。スタジオの大きなスピーカーだけで決めない。 |
| I04 | 69 | [Game Music and Ambient Sounds](https://www.youtube.com/watch?v=t_tRnBj9tqc)<br>環境音楽としてのゲーム音楽 | 曲は少なく記憶に残るものを（メインテーマのアレンジなど）。写実的な画面には環境音を。曲は遊び手の気持ちに合わせる。 |
| I05 | 89 | [Audio as Fiction and Non-Fiction](https://www.youtube.com/watch?v=6Ns03q8noEA)<br>音はフィクション、ノンフィクション | 誇張した音と写実的な音を意図して選ぶ。誇張は衝撃を伝え、写実的な音は絵で足りない情報を補う。 |
| I06 | 107 | [Voice Recording](https://www.youtube.com/watch?v=C3ANiCI1Em4)<br>音声収録 | 収録は短いが結果はずっと残る。発声をすべて台本にし、参考音声を用意し、戦闘中の台詞は短くする。 |
| I07 | 127 | [Arranging Music](https://www.youtube.com/watch?v=qahwb7_67f0)<br>アレンジの手法 | アレンジを頼むときは、遊びから来る明確な規則を渡し、作曲者に思い入れのある曲を選ばせる。原曲の旋律は失わない。 |
| I08 | 146 | [The Original Piece is Always Right](https://www.youtube.com/watch?v=2iWqCSO98jU)<br>原曲がすべて正しい | 親しまれたゲーム音楽のアレンジでは、遊び手がゲームで聞いた原曲（癖や機械の制約による変化も含む）が正しい。 |
| I09 | 167 | [Strong Attack, Light Reverb](https://www.youtube.com/watch?v=-nWjT49-cds)<br>アタック強め、残響ほどほど | 打撃音は立ち上がりを強く、残響は短く。どの当たりもすぐ伝わり、次の音を埋もれさせない。 |
| I10 | 185 | [Giving Feedback for Sound Effects](https://www.youtube.com/watch?v=B9CokyQ2Tes)<br>効果音の指示 | 音は言葉にしにくい。役割の説明、誰もが知る物の例え、実例で伝え、ゲームに合えば想像と違っても通す。 |
| I11 | 204 | [Balancing Ambient Sounds](https://www.youtube.com/watch?v=jAgi6Uk1CU0)<br>環境音のバランス | 環境音は最も低い優先度で混ぜるが、消さない。世界の実在感を作る。 |
| I12 | 222 | [Using Other Songs for Audio Reference](https://www.youtube.com/watch?v=heFZ6qQXfDw)<br>他の曲を例に挙げる場合 | 作曲者に既存の曲を出発点として示すのはよいが、それに縛られない。 |
| I13 | 239 | [Famicom and NES Audio](https://www.youtube.com/watch?v=eyQSb_tC0Fg)<br>ファミコンの音源 | ファミコンの5つの音源チャンネルと拡張音源の歴史。制約が音を形作った。 |
| I14 | 257 | [No Masterpiece Has Bad Audio](https://www.youtube.com/watch?v=5fqTlWgfCL0)<br>名作に音が悪いものなし | 音楽と効果音は添え物でなく不可欠。遊び手が最初に思い出し、心に届くのは音。 |

### J　UI（UI）　15本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| J01 | 18 | [Clarity vs. Style](https://www.youtube.com/watch?v=UjW_TTNtXEM)<br>わかりやすさとスタイル性 | UIの分かりやすさとスタイルは、作品ごとに決める兼ね合い。メニューは整った引き出しのように整理する。 |
| J02 | 33 | [Text Size](https://www.youtube.com/watch?v=W1ubngQNJpw)<br>文字の大きさ | 文字の大きさと配置は言語ごとに決める（漢字は大きさ、欧文は長さが要る）。実機の画面で確かめる。 |
| J03 | 55 | [Modern Quality of Life Features](https://www.youtube.com/watch?v=j2BX4yw8Z4Y)<br>いまどきの親切設計 | 大作では設定とアクセシビリティを充実させ、説明も付ける（例：The Last of Us Part I）。 |
| J04 | 78 | [Loading Screens](https://www.youtube.com/watch?v=JKV-30FD6NY)<br>ローディング画面 | 読み込みを演出で隠せないなら、世界に合う簡潔な表示をはっきり出す。開発中の読み込み時間を前提に演出を作らない。 |
| J05 | 93 | [Emphasizing Text](https://www.youtube.com/watch?v=bZSNYX5CVpw)<br>文字強調 | 文字の多いゲームでは、大きさ・色・動きで感情を伝える。言語ごとに調整できるよう、編集できる形で作る。 |
| J06 | 111 | [Menus Define Your World](https://www.youtube.com/watch?v=pivfg2DrFfY)<br>メニューは世界を語る | 書体、枠、アイコン、色、飾りが世界と対象年齢を決める。同じ内容でも見せ方で印象が変わる。読みやすさは保つ。 |
| J07 | 133 | [Color-Coding Your Game](https://www.youtube.com/watch?v=CWvLMK4OKko)<br>色による区分 | メニューの区分ごとに色を決め、下位の画面にも引き継ぐ。色と絵は文字より速く伝わる。1画面に色を混ぜすぎない。 |
| J08 | 147 | [Make Important Elements Bigger](https://www.youtube.com/watch?v=va8wt2yGviY)<br>大事なものをより大きく | メニュー項目は重要度で大きさを変える。よく使うモードを最大にする。 |
| J09 | 169 | [I Want to Choose Fast!](https://www.youtube.com/watch?v=-_3ZnSiwlnc)<br>高速に選びたい | 選択を速くする。入力装置やメニューの慣習を疑う。初心者を上級者向けの近道で埋もれさせない。 |
| J10 | 180 | [Let Them Skip, Let Them Pause](https://www.youtube.com/watch?v=Y4-eS6Ezui8)<br>必ず飛ばせるように、止められるように | 遊び手が操作していない時間は必ず飛ばせるようにし、ムービーは一時停止できるようにする。 |
| J11 | 197 | [Button Settings](https://www.youtube.com/watch?v=8nfMt4oG6hg)<br>ボタン設定 | どんなに単純なゲームでも、ボタン割り当てを変えられるようにする。 |
| J12 | 211 | [Advancing Text](https://www.youtube.com/watch?v=CkXSIUX5l_s)<br>テキストの読み進め | 文章や会話は、遊び手の（たいてい速い）ペースで進められるようにする。 |
| J13 | 229 | [Adding Help Text to Menus](https://www.youtube.com/watch?v=mWIbb1l7Wlw)<br>メニューにヘルプを | メニュー項目にヘルプ文を付ける。項目名と違う言葉で書き、一目で分かるまで削る。 |
| J14 | 240 | [Making Things Clear, Even Without Words](https://www.youtube.com/watch?v=psGx8fOlus0)<br>言語がなくてもわかるように | 文字を読めなくても遊べるようにする。アイコンに絵を付け、決定ボタンの連打で本編に入れるようにする。 |
| J15 | 254 | [HUDs](https://www.youtube.com/watch?v=a_HB81ujHHE)<br>HUD | HUDは使いやすく楽しく。必要な情報は出しつつ、遊ぶ領域を狭めない工夫をする。 |

### K　プログラム・テクニカル（Programming & Tech）　9本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| K01 | 22 | [Name Files Logically](https://www.youtube.com/watch?v=XMzR5mJHPDg)<br>ファイル名は合理的に | ファイル名は、並べ替えても整う一貫した規則で付ける（分類→方向→強さの数字）。 |
| K02 ✓ | 46 | [Making Your Game Easy to Tune](https://www.youtube.com/watch?v=nGaajB8m5Q0)<br>調整をしやすくする仕組み | 調整する値はコードから出して、企画者が編集できるパラメーターにする。実行中のゲームへすぐ反映できるようにして、試行を速くする。 |
| K03 | 68 | [Put Parameters in Brackets](https://www.youtube.com/watch?v=v6ozfbqNa54)<br>パラメーターを【 】でくくる | 仕様書では、調整する値を【 】でくくった平易な言葉で書く。何を外に出すかがプログラマーに伝わる。 |
| K04 | 94 | [Using Tickets to Manage Tasks](https://www.youtube.com/watch?v=7NpLxkkeh6Y)<br>チケットでタスク管理 | 作業はすべてチケットにし、担当1人・状態・期限を持たせる。 |
| K05 | 118 | [Family BASIC](https://www.youtube.com/watch?v=89_FhHQ5n-g)<br>ファミリーベーシック | 手に入る道具で作り始め、慣性などの簡単な動きのコードをいじる。手触りを形作るものはそこで学べる。 |
| K06 | 145 | [Knockback in Super Smash Bros.](https://www.youtube.com/watch?v=HVktK4a9Yfo)<br>『スマブラ』のふっとばし | 『スマブラ』のふっとばしは、技ごとに方向・倍率・最低保証と伸び・固定値といった数値を持つ。 |
| K07 | 172 | [How Multiple People Work on One File](https://www.youtube.com/watch?v=s5u7VqDl-1I)<br>多くの人がファイルをいじる方法 | プロジェクトのファイルは、ロック・統合・バックアップできる管理ツールの下に置く。それでも変更の消失は起きると考える。 |
| K08 | 195 | [Debug Mode](https://www.youtube.com/watch?v=AdBcCQtuATc)<br>デバッグモード | 整理されたデバッグモードを、普段のコントローラーのボタン組み合わせで使えるようにする。毎日使うので生産性への影響が大きい。 |
| K09 | 217 | [Transparency Features](https://www.youtube.com/watch?v=Ie5wG3LlBNs)<br>透過機能 | モデルの一部を半透明・非表示にする、表示要素を切り替えるといった開発用の機能で、動きや画面を確かめやすくする。 |

### L　広報（Marketing）　9本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| L01 ✓ | 80 | [Marketing is Multiplicative](https://www.youtube.com/watch?v=iwOgFiJNCoU)<br>広報はかけ算 | 開発と広報は掛け算。知られていないゲームは存在しないのと同じ。作り手も最初から知らせ方を考える。 |
| L02 | 101 | [Paint an Accurate Picture of Your Game](https://www.youtube.com/watch?v=tb6GJUvJGpM)<br>製品像は正しく伝える | 題名、パッケージ、画面写真、PVは実際の遊びの感触を伝える。誤った像は、合う人を逃し、だまされた人を失望させる。 |
| L03 | 122 | [Game Demos](https://www.youtube.com/watch?v=PfNtg0tSGDY)<br>体験版 | 体験版は有効だが、小さな別のゲームとして計画する（ネタバレになるデータを抜く、別ビルドの管理とテスト）。 |
| L04 | 143 | [Official Websites](https://www.youtube.com/watch?v=ABow3YMNg1Q)<br>ウェブサイト | 公式サイトを情報の拠点にする。深さが伝わらないなら、自分で解説の場を作る。 |
| L05 | 163 | [Fighter Reveal Videos](https://www.youtube.com/watch?v=K_z28RqWDU4)<br>参戦ムービー | 参戦ムービーは進行に縛られない見せ場として、映画のように（筋、絵コンテ、仮組み、本制作の順で）作る。 |
| L06 | 186 | [Show the Actual Game!](https://www.youtube.com/watch?v=-4oPgNbnJCI)<br>ゲーム画面を見せてくれ! | 売るゲームにはPVが要り、できるだけ早く実際のゲーム画面に入る。ロゴや物語に冒頭を使わない。 |
| L07 | 207 | [Playing Games in Front of Other People](https://www.youtube.com/watch?v=j6pnwcuP78g)<br>人の目の前でゲームすること | 人前で実演するときは、内容をできるだけ多く、接戦で見せるよう遊び方を計画する。 |
| L08 | 226 | [Targeting and Market Research](https://www.youtube.com/watch?v=Y0sf-emY5oE)<br>ターゲティングとマーケティング | ターゲティングや市場調査から新しい企画を生ませない。それらは他人が通った道を示すだけ。 |
| L09 | 245 | [Smash Bros. DOJO!!](https://www.youtube.com/watch?v=v4BG0wnc72s)<br>スマブラ拳 | ゲームが理解されないなら、最もよく知る本人が、定期的に直接説明する（『スマブラ拳!!』）。 |

### M　雑談（Grab Bag）　31本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| M01 | 8 | [Down with Lag!](https://www.youtube.com/watch?v=gjoKKyskco4)<br>遅延を撲滅してほしい | 反応の良さは表示機器と音響の遅延にも左右される。ゲームモードなどに設定して確認・実演する。 |
| M02 | 13 | [Game Awards](https://www.youtube.com/watch?v=re5JlUcYvxU)<br>ゲームに与える賞 | 賞は競争でなく、作り手とファンの祝い。各作品をその目的と対象に照らして見る。 |
| M03 | 24 | [Exercise While You Game!](https://www.youtube.com/watch?v=ysaNUatLMn0)<br>ゲームしながら運動のすすめ | 遊ぶ時間に軽い運動を組み込む。 |
| M04 | 31 | [The Price of Games](https://www.youtube.com/watch?v=i6jKMAU3aJ8)<br>ゲームソフトの価値 | ゲームは、得られる時間と作る人数に対して安い。 |
| M05 | 39 | [My Feline Friend, Fukurashi](https://www.youtube.com/watch?v=EbkshNLpMwo)<br>愛猫ふくらし | 愛猫ふくらしの回（ゲームの話はほぼなし）。 |
| M06 | 45 | [That Was Then, This Is Now](https://www.youtube.com/watch?v=CVQ4PuihnTk)<br>昔は昔 いまはいま | 今のゲームを懐かしさの基準で測らない。面白さは時代と状況に相対的。 |
| M07 | 53 | [Sora Ltd.](https://www.youtube.com/watch?v=VVhGCtCNGHg)<br>有限会社ソラ | 有限会社ソラの形。ほぼ社員を持たず、1作ずつ協力会社でディレクションし、経営に創作の時間を奪わせない。 |
| M08 | 58 | [Team Digital or Team Physical?](https://www.youtube.com/watch?v=ynBcgPh8xV4)<br>ダウンロード派？ パッケージ派？ | 桜井氏自身はダウンロード版を買う。理由は遊ぶ体験と置き場所。 |
| M09 | 66 | [Sora's Work-From-Home Strategies](https://www.youtube.com/watch?v=YXudgEHF78M)<br>ソラの在宅支援策 | 在宅勤務への移行では、早く全員に聞き、足りない機材をすぐ買う。 |
| M10 | 72 | [Competing with the Past](https://www.youtube.com/watch?v=EhcitspNMuI)<br>過去との競争 | 新作は過去のすべての作品と時間を取り合う。他にない新しさを出す。 |
| M11 | 81 | [Games and Eye Strain](https://www.youtube.com/watch?v=0VaLAZeMJnE)<br>ゲームと目の疲れ | 目を守る。最も効くのは作業環境を変えること（モニターを遠ざけるなど）。 |
| M12 | 87 | [Mastering Up](https://www.youtube.com/watch?v=y2Webks5iTs)<br>マスターアップ | 完成（マスターアップ）は達成感より消耗の記憶になりがち。やり遂げたスタッフに感謝する。 |
| M13 | 96 | [The Family Computer (and the NES)](https://www.youtube.com/watch?v=PHBKYrnIUmY)<br>ファミリーコンピュータ | ファミコンが勝った理由。絵、音、滑らかさ、操作のしやすさ、価格、そして面白さが揃った。 |
| M14 | 100 | [Development Secrets of the Original Kirby](https://www.youtube.com/watch?v=ZUY2AtBD6Sk)<br>初代『星のカービィ』開発秘話 | 初代『星のカービィ』は厳しい容量を工夫で乗り切った（絵の使い回しと反転、手置きのパターンで重い処理を代用）。 |
| M15 | 110 | [Canceled Games](https://www.youtube.com/watch?v=5Ob9OA0peQY)<br>開発中止 | どのゲームも中止になりうる（残りの費用が見込み収入を上回るとき）。完成に何が要るかを全員が理解する。 |
| M16 | 116 | [♪ PRESS START](https://www.youtube.com/watch?v=zJcPrrjFNFw)<br>PRESS START | ゲーム音楽コンサート『PRESS START』の話。 |
| M17 | 124 | [Games During My Childhood](https://www.youtube.com/watch?v=mDVaOyzO5pY)<br>こどものころのゲームの話 | 子供の頃に好きだったものが好みを作る。自作も誰かの子供時代を作っているかもしれない。 |
| M18 | 132 | [The Team Behind Super Smash Bros. Brawl](https://www.youtube.com/watch?v=MammcQ3XkpY)<br>『スマブラX』の組閣 | 『スマブラX』のチーム作り。チームが揃う前に設計書を書き、関係者を説得する。 |
| M19 | 139 | [Guidelines](https://www.youtube.com/watch?v=HgvheCHsExA)<br>ガイドライン | 守るべきガイドラインを知り、尊重する。意図とぶつかることもある。 |
| M20 | 149 | [Show and Tell: Some Rare Belongings](https://www.youtube.com/watch?v=Yk8WsbCQXGc)<br>レアものご紹介 | 経歴にまつわる珍しい持ち物の紹介。 |
| M21 | 168 | [Game & Watch Designs](https://www.youtube.com/watch?v=8JLA5YG16QM)<br>ゲーム&ウオッチのスクリーン | Mr.ゲーム&ウォッチは実機の液晶パターンから作った。原典の資料に当たる。 |
| M22 | 176 | [Creators Change, Too](https://www.youtube.com/watch?v=pb4MCvedyOg)<br>制作者も変わっていく | 作り手も経験とともに道を変える。 |
| M23 | 183 | [Long Ago, Numbers Were Used to Draw Pixel Art](https://www.youtube.com/watch?v=5pJC1YLMbhk)<br>大昔、数字でドット絵を描いていた | 1980年代初めのドット絵は16進数で打ち込んでいた。 |
| M24 | 190 | [Turning Gift-Giving Into a Game](https://www.youtube.com/watch?v=CB85OhWD9o8)<br>プレゼントを遊びに | スタッフへの贈り物を小さな遊びにする。 |
| M25 | 199 | [A World Without Footprints](https://www.youtube.com/watch?v=GJJT8Yoxu_U)<br>誰の足跡も無い世界 | ときには予告も攻略も見ずに、まっさらな状態で遊ぶ。他人の作品を学ぶ最良の方法でもある。 |
| M26 | 209 | [1986: The Year of Legend](https://www.youtube.com/watch?v=l2yPIetSPDw)<br>伝説の1986年 | 1986年に長く続くシリーズが多く生まれた背景（容量の増加、激しい競争、急成長）。 |
| M27 | 216 | [Storage Tips](https://www.youtube.com/watch?v=3tpttuaYiPI)<br>収納のしかた | 資料としてのゲーム・本体・周辺機器を、すぐ取り出せるよう整理する。 |
| M28 | 227 | [Gameplay as Part of a Live Performance](https://www.youtube.com/watch?v=_ofubdMhvBM)<br>生演奏でゲームプレイ | 生演奏に合わせたゲームプレイ。一度きりで失敗しうる緊張が、見せ物を面白くする。 |
| M29 | 241 | [Turning Anything Into a Competitive Game](https://www.youtube.com/watch?v=B2z5xpvtcRw)<br>なんでも対戦ゲーム | どんな1人用ゲームも、2人が同時に始めて競えば対戦になる。 |
| M30 | 252 | [CRT Displays](https://www.youtube.com/watch?v=9FDDPZtWvhM)<br>ブラウン管 | 昔のゲームはブラウン管に合わせて作られていた（応答の速さ、発光、走査線、見えない画面端）。 |
| M31 | 259 | [Mr. Iwata](https://www.youtube.com/watch?v=o2wYKkqhkG0)<br>岩田さんのこと | 岩田聡氏の思い出。作り手に内容を任せ、問題には自ら入り、怒らず論理で向き合い、一対一の対話を重んじた。 |

### N　企画コンセプト（Game Concepts）　12本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| N01 | 4 | [Kirby's Dream Land](https://www.youtube.com/watch?v=PBRt2D2YN44)<br>星のカービィ | 誰のためのゲームかを決め、リスクをそれに合わせる。初代カービィは吸い込みと飛行で意図的にリスクを下げ、初心者を迎えた。 |
| N02 | 11 | [Kirby's Adventure](https://www.youtube.com/watch?v=khJa2vIW0xY)<br>星のカービィ 夢の泉の物語 | 初心者と熟練者が混じるなら、単純な核の上に任意の深さを重ねる（吸って吐く＋コピー能力）。 |
| N03 | 20 | [Kirby Super Star](https://www.youtube.com/watch?v=PkeETXCSn5M)<br>星のカービィ スーパーデラックス | 2人協力は主役とヘルパーに分けて成立させ、量は短く個性の違う物語を束ねる「オムニバス」で出した。 |
| N04 | 27 | [Super Smash Bros.](https://www.youtube.com/watch?v=i3IOWaVDbx0)<br>大乱闘スマッシュブラザーズ | 既存ジャンルの実際の問題を挙げ、それを解く核のルールを設計し、遊べる試作で証明した。 |
| N05 | 40 | [Super Smash Bros. Melee](https://www.youtube.com/watch?v=vLRRNsAVl-8)<br>大乱闘スマッシュブラザーズDX | 続編のコンセプトは「全部を強化」でもよい。新しい機械の余力で全要素を上げる。 |
| N06 | 59 | [Kirby Air Ride](https://www.youtube.com/watch?v=bRDAYgRns4E)<br>カービィのエアライド | 分析した1つの面白さを核にし、唯一の正解ラインでなく遊び方の幅を広げる。個性はパラメーターで出す。 |
| N07 | 74 | [Meteos](https://www.youtube.com/watch?v=snHecpmPeJs)<br>メテオス | 苦手なジャンルでも、そのゲーム性（リスクとリターン）を突き止め、核の動作を変えれば新しい企画になる。ステージやキャラで実際のルールを変える。 |
| N08 | 92 | [Sodatete! Kouchuu Ouja Mushiking](https://www.youtube.com/watch?v=b3Fd8pBK0EA)<br>そだてて!甲虫王者ムシキング | 既存のヒットを携帯型の育成玩具に移した例。実績のある駆け引きを使い、発売前に量産機で試す。 |
| N09 | 108 | [Super Smash Bros. Brawl](https://www.youtube.com/watch?v=dXpFTHtlmCo)<br>大乱闘スマッシュブラザーズX | 続編のコンセプトを、その機械と遊び手に必要なもの（オンライン、1人用モード）から作る。カジュアル向けに操作を遅くした。 |
| N10 | 125 | [Kid Icarus: Uprising](https://www.youtube.com/watch?v=p-uwRfckTs4)<br>新･光神話パルテナの鏡 | その機械にしかないことと市場に欠けているものから企画を作り、冒頭・敵の大きさ・操作・物語の出し方を遊ばれ方に合わせる。 |
| N11 | 135 | [Super Smash Bros. for 3DS / Wii U](https://www.youtube.com/watch?v=DeLrIXCOUw0)<br>大乱闘スマッシュブラザーズ for 3DS / Wii U | 1つのゲームを2機種で出す。仕組み・動き・バランスは共通に、モードは各機種の強みに合わせる。安定したフレームレートは譲らない。 |
| N12 | 160 | [Super Smash Bros. Ultimate](https://www.youtube.com/watch?v=RDrNWAHaKfI)<br>大乱闘スマッシュブラザーズSPECIAL | 今の制作状況だからこそ可能な大胆なコンセプトを選ぶ（「全員参戦」はチームと道具を引き継げたから成立した）。 |

### スペシャルほか　7本

| 番号 | 公開順 | 題（英語版／日本語版） | 要点 |
|---|---|---|---|
| NEWS01 | 1 | [About This Channel](https://www.youtube.com/watch?v=7M-DnOIeasA)<br>このチャンネルについて | チャンネルの目的は、世界中のゲームを少しだけ面白くすること。話は各自の経験の上に足す小さな後押しで、基本も平易に短く話す。 |
| NEWS02 | 2 | [Masahiro Sakurai's Creative Works](https://www.youtube.com/watch?v=frNXwWqZpkI)<br>（日本語題は未確認） | 桜井氏の作品歴の紹介映像（語りは少ない）。 |
| NEWS03 | 140 | [Masahiro Sakurai on Creating Games Introduction Video](https://www.youtube.com/watch?v=PUj0WzkmLf0)<br>桜井政博のゲーム作るには 紹介映像 | チャンネルの紹介映像。 |
| S01 ✓ | 155 | [Special Crossover! #1](https://www.youtube.com/watch?v=6QH1cQWmXlY)<br>ゲームセンターCXコラボ #1 | 『ゲームセンターCX』との共同企画その1。1978〜87年頃のアーケードの古典を遊び、現代のゲームの部品の起源と、得点規則が危険を誘う作りを見る。 |
| S02 | 156 | [Special Crossover! #2](https://www.youtube.com/watch?v=ll01fYUI_iQ)<br>ゲームセンターCXコラボ #2 | 同その2。時代を進めた古典の、当時先進的だった具体的な技法を見る。 |
| S03 | 157 | [Special Crossover! #3](https://www.youtube.com/watch?v=zfh0oq-_nJQ)<br>ゲームセンターCXコラボ #3 | 同その3。お試し時間、ハンデとして働く難易度設定、分かりやすい攻撃の予兆など、遊び手を迎える古典の道具を見る。 |
| S04 ✓ | 261 | [Masahiro Sakurai on Creating Games: Finale Special](https://www.youtube.com/watch?v=_qPqBilhEtI)<br>最終回スペシャル（チャンネルの作り方） | チャンネルの作り方。全話の台本を最初に書き終え（256話、約30万字、約1か月）、収録・編集・英訳・費用（約9000万円）を語る。 |

## (c) 核心原理の一覧

何度も出てくる考え方を38個にまとめた。原理の名前と束ね方はこの文書の整理で、桜井氏が番号を振って挙げたものではない。説明は各話の要点から書いた。根拠の話のうち (b) で ✓ の付いたものは書き起こしで確かめてある。それ以外は二次情報による。

英語の書き起こしで確かめた短い引用（公式英語字幕。日本語の原文ではない）：

- B01 "Take risks to get rewards. This push and pull is the very core of game essence."
- B02 "games ... stress you out in order to then provide relief."
- C02 "players should understand why a game is fun in the first three minutes."
- G02 "too much is just right."
- D15 "average and mediocre" は同じ、という題そのままの主張。
- A17 "A concept is like a beam of light from a lighthouse."
- L01 "Development and marketing are multiplicative."
- C30 "The time players spend in a game is a cost"
- B29 "make the game even easier than you think it should be, and it'll be just right."

### 原理01　ゲーム性とは駆け引き、つまりリスクとリターン

桜井氏は「ゲーム性」を、面白さ全般ではなく「危険を冒すと見返りが得られる構造」と定義する。攻略は、その危険を抑えて見返りを取る遊び手側の工夫を指す。ジャンルごとの回（RPG、落ちもの、シューティング、アクション、戦略）は、すべてこの一つの物差しで各ジャンルを読み直す内容になっている。英語版の字幕は "push and pull" / "risk and reward" と訳している。

- 根拠の話：[B01 リスクとリターン](https://www.youtube.com/watch?v=FXqEykD5Ub4)、[B03 RPGのゲーム性](https://www.youtube.com/watch?v=BFGkFHb2lBw)、[B11 落ちものパズルのゲーム性](https://www.youtube.com/watch?v=QOkY6BULsgo)、[B16 シューティングゲームのゲーム性](https://www.youtube.com/watch?v=iN3IyqPjLkc)、[B22 アクションゲームのゲーム性](https://www.youtube.com/watch?v=EzwCc2_8OzU)、[B26 戦略シミュレーションのゲーム性](https://www.youtube.com/watch?v=3eG3expp5KM)

### 原理02　リスクとリターンは近くに、釣り合う大きさで置く

最も危ない位置・瞬間が、最も得をする位置・瞬間になるようにする（敵に近づくほど当てやすく、当てられやすい）。大きな隙には大きな威力を与え、報酬と罰は「遊び手がどれだけ良いことをしたか」に合わせる。昇龍拳は、入力の途中で無防備な姿勢を通ること自体がリスクになっている例として語られる。

- 根拠の話：[B01 リスクとリターン](https://www.youtube.com/watch?v=FXqEykD5Ub4)、[B18 昇龍拳コマンド](https://www.youtube.com/watch?v=zswiCPS5CSM)、[B27 どれぐらい良いことをした？](https://www.youtube.com/watch?v=IGpEp0R1_xY)、[B16 シューティングゲームのゲーム性](https://www.youtube.com/watch?v=iN3IyqPjLkc)

### 原理03　ギュッとしてパッと解消（ストレスと解放）

面白さの基本形は、敵・障害・謎で圧をかけ、突破で一気に解放すること。ストレスを最初から無くせば快いわけではない。敵そのものは無くせるが、敵が担っていたストレスの源は別の形で要る。解放の先に成長と進展をつなげて輪にする。

- 根拠の話：[B02 ギュッとしてパッと解消](https://www.youtube.com/watch?v=TYh5SJb5gWk)、[B08 はたして敵は必要なのか](https://www.youtube.com/watch?v=atqS7SImuBc)、[B12 やられるとスッキリする?](https://www.youtube.com/watch?v=vDEJ0sXw8Ks)

### 原理04　気持ちよさは反対の力から生まれる

自由に飛ぶ感覚を作りたいなら、まず落ちる仕組みや罰を入れる。速さも、遅くなる条件やぶつかる危険があって効く。快さだけを足すのでなく、対になる力を置く。

- 根拠の話：[B07 浮遊感は落ちてこそ生まれる](https://www.youtube.com/watch?v=j45EIuChfqs)

### 原理05　ゲーム性を上げるほど一般性は下がる。先に誰向けかを決める

リスクを強めるとスリルは増すが、誰でも遊べる度合いは落ちる。だから対象を先に決め、リスクの大きさをそれに合わせる。初代『星のカービィ』は初心者のために意図してリスクを下げた例として語られる。

- 根拠の話：[B17 ゲーム性を上げると、一般性が下がる](https://www.youtube.com/watch?v=ML5wdEWpTuA)、[N01 星のカービィ](https://www.youtube.com/watch?v=PBRt2D2YN44)、[N02 星のカービィ 夢の泉の物語](https://www.youtube.com/watch?v=khJa2vIW0xY)、[A12 価値観の幹と枝先](https://www.youtube.com/watch?v=50Khnf80P7M)、[C29 初心者にはやさしく、気持ちよく](https://www.youtube.com/watch?v=R7rd4-ua2AI)

### 原理06　ゲーム性だけが面白さではない

駆け引きは面白さの一側面で、操作そのものの楽しさ、物語、原作の再現、クラフト、リズム、作業の循環など別の柱がある。自分の作品がどの面白さに立っているかを見極めて伸ばす。カイヨワの4分類（競争・偶然・模倣・めまい）も点検の枠として紹介される。

- 根拠の話：[B04 ゲーム性以外の面白さ](https://www.youtube.com/watch?v=Dq7X8-lB0is)、[B23 作業ゲームを面白くするには](https://www.youtube.com/watch?v=4SFOO23m-bI)、[B20 遊びって、何？](https://www.youtube.com/watch?v=g5uooUqdXXs)、[B21 キャラゲームはらしさが第一](https://www.youtube.com/watch?v=EgUvH3YMVCM)

### 原理07　写さない。分解し、考察し、組み直す

面白い作品の行為をそのまま写すのでなく、どこが面白いかを分解し、なぜ面白いかを考え（多くの場合リスクとリターンに行き着く）、自分の仕組みとして組み直す。『カービィのエアライド』『メテオス』はこの手順で作った例として語られる。似た作品を作るなら、元にない魅力を幾つも持たせる。

- 根拠の話：[C07 分解､考察､再構築](https://www.youtube.com/watch?v=7VD0K1Sr5u0)、[B11 落ちものパズルのゲーム性](https://www.youtube.com/watch?v=QOkY6BULsgo)、[N06 カービィのエアライド](https://www.youtube.com/watch?v=bRDAYgRns4E)、[N07 メテオス](https://www.youtube.com/watch?v=snHecpmPeJs)、[C22 同じような作品](https://www.youtube.com/watch?v=BO_q72ug1eA)、[N04 大乱闘スマッシュブラザーズ](https://www.youtube.com/watch?v=i3IOWaVDbx0)

### 原理08　当たり前を疑う

ジャンルの約束事、スコアの出し方、メニューの慣習など、受け継いだだけの決まりを企画のたびに問い直す。どの規則にも、その作品での理由が要る。

- 根拠の話：[B10 対戦は複雑になるもの?](https://www.youtube.com/watch?v=1ggw9xXbzig)、[C23 スコアの見せかた](https://www.youtube.com/watch?v=FeekeBW26AI)、[J09 高速に選びたい](https://www.youtube.com/watch?v=-_3ZnSiwlnc)、[B25 強制感と攻略バランス](https://www.youtube.com/watch?v=U1b2OXdNcUY)

### 原理09　大事なところは止める（ヒットストップ）

当たった瞬間、倒した瞬間、やられた瞬間に動きを短く止めると、重みが伝わる。桜井氏はジャンルを問わずあらゆる所で使うべきだと述べる。『スマブラ』では、受けた側を見た目だけ大きく震わせる、威力と技ごとの係数で長さを決める、などの細かい仕様を重ねている。止まっている間のポーズが最も記憶に残るので、攻撃側もダメージ側もそのコマを誇張する。

- 根拠の話：[D01 大事なところはストップ！](https://www.youtube.com/watch?v=OdVkEOzdCPw)、[D04 8つのヒットストップ仕様](https://www.youtube.com/watch?v=tycbMSjDDLg)、[G05 攻撃ポーズ](https://www.youtube.com/watch?v=99gdMDF7V2E)、[G10 ダメージモーション](https://www.youtube.com/watch?v=0xHE3ypX96U)、[H06 ヒットマーク](https://www.youtube.com/watch?v=B-P4ysHSjCg)

### 原理10　手応えは重ねて作る（止め・揺れ・閃光・軌跡・音）

一つの衝撃を、ヒットストップ、画面の揺れ、フラッシュ、ヒットマーク、武器の軌跡、立ち上がりの強い音で同時に支える。どれも「読めなくなるほどはやらない」という限度つきで語られる。

- 根拠の話：[D01 大事なところはストップ！](https://www.youtube.com/watch?v=OdVkEOzdCPw)、[H05 画面振動](https://www.youtube.com/watch?v=2JXR7IASSog)、[H10 フラッシング](https://www.youtube.com/watch?v=Mmw39T_dBLI)、[H06 ヒットマーク](https://www.youtube.com/watch?v=B-P4ysHSjCg)、[H08 風切り](https://www.youtube.com/watch?v=X0GdWg2Q7z8)、[H03 閃光､爆発､残煙](https://www.youtube.com/watch?v=ZDopYzDX-Jg)、[I09 アタック強め、残響ほどほど](https://www.youtube.com/watch?v=-nWjT49-cds)
- 注：「重ねる」というまとめ方はこの文書の整理。個々の要素は各話で語られている。

### 原理11　入力には即座に、必ず反応を返す

ボタンを押したコマでポーズを大きく変え、入力が通ったことを見せる（滑らかな補間より反応を優先する）。押しても何も起きないボタンを作らない。表示機器の遅延まで含めて反応の良さを気にかける。

- 根拠の話：[G04 かまえは瞬時に極端に](https://www.youtube.com/watch?v=E8DKndKkHw8)、[C12 ノーリアクションを排除せよ](https://www.youtube.com/watch?v=eia2IAmvtKI)、[M01 遅延を撲滅してほしい](https://www.youtube.com/watch?v=gjoKKyskco4)、[G11 モーション補間のワナ](https://www.youtube.com/watch?v=oFwamE6Hy04)

### 原理12　攻撃の動きは 待機→構え→攻撃→フォロースルー

構えは一瞬で極端に、当たりはヒットストップで止め、戻り（フォロースルー）は表示時間の大半を占めるので大きく描く。操作が戻ってほしい所にキャンセルできるフレームを置く。モーションの担当者も攻撃判定の時刻と範囲を把握する。

- 根拠の話：[G03 攻撃モーションの内訳](https://www.youtube.com/watch?v=LewXWM7HDd8)、[G04 かまえは瞬時に極端に](https://www.youtube.com/watch?v=E8DKndKkHw8)、[G05 攻撃ポーズ](https://www.youtube.com/watch?v=99gdMDF7V2E)、[G06 フォロースルーで印象が決まる](https://www.youtube.com/watch?v=cIB0BUe6Ihk)、[G16 攻撃判定を常に意識](https://www.youtube.com/watch?v=rwwF_4blK-o)、[G01 モーション指定の仕方](https://www.youtube.com/watch?v=fV8xIP480qk)

### 原理13　やり過ぎてちょうどよい

小さな画面の小さなキャラでは、ほどほどの動きは弱く見える。「これでよい」と思った先まで誇張する。CGは現実より情報が減るので、ポーズも表情も演技も大げさにして釣り合う。自動補間やブレンドに任せると動きが薄まる。

- 根拠の話：[G02 やり過ぎてちょうどよい](https://www.youtube.com/watch?v=zNBKzLzDKtM)、[G07 情報が減るからおおげさにふるまう](https://www.youtube.com/watch?v=Ivwt37x-2EU)、[G12 フェイシャル](https://www.youtube.com/watch?v=TUHL7Ex-RH8)、[G11 モーション補間のワナ](https://www.youtube.com/watch?v=oFwamE6Hy04)、[G14 モーションブレンド](https://www.youtube.com/watch?v=HYHajZ0wBfU)、[G08 ポージングのススメ](https://www.youtube.com/watch?v=LsSF_H-W-w8)

### 原理14　同じボタンでも、画面の動きで重さが変わる

手触りは入力装置でなく、移動速度・慣性・ジャンプの形・遅延・フレームレートで決まる。ジャンプは初速と毎フレームの加速という単純な式から、目的に合わせて形を作る。

- 根拠の話：[D02 物理ボタンに重たさを感じさせる](https://www.youtube.com/watch?v=9qzUwoKT9T8)、[D03 ジャンプのしくみ](https://www.youtube.com/watch?v=noKsDZ-UPq8)、[K05 ファミリーベーシック](https://www.youtube.com/watch?v=89_FhHQ5n-g)

### 原理15　時間と速度を数値で語る

フレームを時間の単位として扱い、フレームの長さを体で数えられるようにする。速度はチーム共通の単位で書く。感覚を数値に直せると、指定が正確になり、実装のずれにも気づける。

- 根拠の話：[C01 フレームはコマ数](https://www.youtube.com/watch?v=Rjdmi7628GM)、[C09 フレームを計れるようになれ！](https://www.youtube.com/watch?v=JZ1Jd0u3b6U)、[D07 速度の単位](https://www.youtube.com/watch?v=_B0cpF8fQ4s)

### 原理16　画面は狭い窓。注視点はキャラに貼り付けない

画面は視野の一部しか占めない。そこに何をどの大きさで映すかを意図して決める。カメラの中心をキャラに固定すると、跳躍や回避の動きが画面上で消える。

- 根拠の話：[C05 世界の窓はとっても狭い](https://www.youtube.com/watch?v=DGIJk0Uh8jU)、[D05 注視点をくっつけない](https://www.youtube.com/watch?v=kLmd2F8LaLk)、[C15 3Dゲームで酔う場合](https://www.youtube.com/watch?v=OS4CZkBBbW4)、[D09 マップもゲーム画面](https://www.youtube.com/watch?v=-Fhj07C1ou0)

### 原理17　まっすぐ・中心・平均を避けて個性を出す

軌道を少し揺らす、回転軸をずらす、1軸だけで回さない、体積を保って潰し伸ばす。道具の既定のままの動きは味気ない。

- 根拠の話：[D18 重心をズラすとどうなる？](https://www.youtube.com/watch?v=jeA-m-Bzs04)、[G18 二軸で回転](https://www.youtube.com/watch?v=Mh7nTn9_r40)、[G09 扁平スケーリング](https://www.youtube.com/watch?v=Sm0LAm4sJKc)、[G17 スケルトンの限界](https://www.youtube.com/watch?v=q77TZaISg1Y)

### 原理18　見やすさが飾りに勝つ

当たり判定のある物を目立たせ、背景は抑える。エフェクトは加算合成だけに頼らず、暗い色とくっきりした形を混ぜてどの背景でも読めるようにし、キャラを埋もれさせない。色だけに頼る区別は、明るさでも分ける。

- 根拠の話：[F02 判定のあるものを強調する](https://www.youtube.com/watch?v=FfPN4ZGgBpo)、[H01 モヤっとさせるな](https://www.youtube.com/watch?v=kcYDrtRvuKg)、[H02 キャラクターを際立たせる](https://www.youtube.com/watch?v=0ucvynuIe-o)、[C25 色が薄れた世界](https://www.youtube.com/watch?v=obnjR8KJ9nk)、[F03 大事と小事を見分ける](https://www.youtube.com/watch?v=NBXt-Uq7dHg)、[F19 キャラを立てるデザイン](https://www.youtube.com/watch?v=PDjdquhVHU4)

### 原理19　遅さは罪。遊び手の時間はコスト

遊んでいない時間（待ち、何もない区間、長い演出、遅い画面切り替え）を削る。遊ぶ時間は遊び手が払うコストで、長さは売りにならない。操作していない時間は必ず飛ばせるようにし、止められるようにする。

- 根拠の話：[D06 遅さは罪](https://www.youtube.com/watch?v=3qEKNxp_-Qs)、[C30 いただく時間を意識する](https://www.youtube.com/watch?v=-49L25Q0YAU)、[D17 画面遷移は素早く](https://www.youtube.com/watch?v=9ic7LEHtekM)、[J10 必ず飛ばせるように、止められるように](https://www.youtube.com/watch?v=Y4-eS6Ezui8)、[J12 テキストの読み進め](https://www.youtube.com/watch?v=CkXSIUX5l_s)、[C27 ゲーム内ムービー](https://www.youtube.com/watch?v=VZRh0P40RAM)

### 原理20　リトライは迅速に

失敗してから操作が戻るまでを最短にする。罰の重さや戻される量も効くが、最も大事なのは再開の速さだと述べる。最初に戻す作りなら、次に見たい物を見せ続ける必要がある。

- 根拠の話：[B14 リトライは迅速に](https://www.youtube.com/watch?v=oSi0wEJHLuA)、[B15 やり直しに見合う魅力はあるか？](https://www.youtube.com/watch?v=atHnu2fKtZA)

### 原理21　最初の3分で面白さを伝える。山場から始める

アーケードから来た見方として、遊び始めの3分で「なぜ面白いか」が分かるべきだと述べる。長い導入や説明から入らず、操作できる山場を先に置く。PVも同じで、早くゲーム画面を見せる。

- 根拠の話：[C02 とにかくゲームさせてみて](https://www.youtube.com/watch?v=PlbwQ_rntCM)、[C28 最初にクライマックスを](https://www.youtube.com/watch?v=eAd0pt-uv8g)、[L06 ゲーム画面を見せてくれ!](https://www.youtube.com/watch?v=-4oPgNbnJCI)、[N10 新･光神話パルテナの鏡](https://www.youtube.com/watch?v=p-uwRfckTs4)

### 原理22　遊ばせながら教える

チュートリアルは別の練習場や長い説明文でなく、本編の流れに織り込んだ本物の課題で行う。標準的な操作に合わせれば説明を省ける。言葉が読めなくても進めるようにする。

- 根拠の話：[C10 自然なチュートリアル](https://www.youtube.com/watch?v=Xz53DEwuAcU)、[D12 How to Play](https://www.youtube.com/watch?v=Icl-jMlz1iY)、[C20 知っていることは話が早い](https://www.youtube.com/watch?v=ANerCiyfJjo)、[J14 言語がなくてもわかるように](https://www.youtube.com/watch?v=psGx8fOlus0)、[C29 初心者にはやさしく、気持ちよく](https://www.youtube.com/watch?v=R7rd4-ua2AI)

### 原理23　詰まらせない。思ったより易しくしてちょうどよい

諦められた時点で、その難しさは価値を失う。難易度の変更やスキップなど、先へ進む手を屈辱感のない形で用意する。作り手は慣れすぎていて基準にならないので、自分にハンデを付けて調整し、思うよりさらに易しくする。

- 根拠の話：[B24 クリアできないよりマシ](https://www.youtube.com/watch?v=G3eacnEqdV0)、[B29 ハンデをつけてバランス調整](https://www.youtube.com/watch?v=2T86JqRAKjc)、[B05 悪魔の窯](https://www.youtube.com/watch?v=ai7pBxHAcvU)、[E14 小学生モニター](https://www.youtube.com/watch?v=aACUZ769djE)、[D10 想定外の完成形](https://www.youtube.com/watch?v=6P8zwwQ9OhU)

### 原理24　ご褒美は真っ先に設計し、目の前に吊るす

骨組みができたらすぐ報酬を考える。貯めた報酬には使い道を用意し、次の報酬とそこまでの距離を見せ続ける。強化が合わない作品（対戦など）では、解放・収集・目標で報いる。スコアにも意味のある単位を与える。

- 根拠の話：[B09 ごほうび要素はまっ先に](https://www.youtube.com/watch?v=SpwQkNzNsXk)、[C03 目の前に吊られたごほうび](https://www.youtube.com/watch?v=KePsEzN-IAM)、[C17 見返りを想定する](https://www.youtube.com/watch?v=44ONFHla-sw)、[C23 スコアの見せかた](https://www.youtube.com/watch?v=FeekeBW26AI)、[C08 良いおつかい、悪いおつかい](https://www.youtube.com/watch?v=IM9P9NIKo10)

### 原理25　ほめる

良いプレイには歓声やボーナスや祝う演出で、はっきり「よくやった」と伝える。進行やアイテムは予想された報酬であって、称賛にはならない。

- 根拠の話：[C11 ほめてやれ!](https://www.youtube.com/watch?v=fryDyXROp8A)

### 原理26　ズルを許す

ルールの中で見つけた、損せず得をする抜け道を全部は塞がない。用意された道をなぞるだけより、記憶に残る。

- 根拠の話：[B06 ズルを許す](https://www.youtube.com/watch?v=MVsVTgJKuzU)

### 原理27　平均は平凡。長所を伸ばしたら短所も伸ばす

強い所を削り弱い所を埋める調整を繰り返すと、全部が同じになる。個性を保つには、長所を残したまま短所を大きくして釣り合わせる。キャラは一言で特徴を言えるまで振り切る。

- 根拠の話：[D15 平均と平凡は同じ](https://www.youtube.com/watch?v=KW4x-_Y8BmM)、[B28 長所を伸ばし、短所も伸ばす](https://www.youtube.com/watch?v=fc-hOvTBTCc)、[C24 パラメーターでキャラ立ちを](https://www.youtube.com/watch?v=zwiS1L6QVY0)、[A20 エコーチェンバー](https://www.youtube.com/watch?v=AuI0zoKIURY)、[E12 モニタリングは果てなく続く](https://www.youtube.com/watch?v=TayNJ4603Hc)

### 原理28　単調な坂にしない

敵の強さを遊び手の成長と比例させ続けると、成長の意味が消える。攻略を要する山（ボス）と、静かな平地や稼げる場所を交互に置く。

- 根拠の話：[B13 単調な坂は山登りにならない](https://www.youtube.com/watch?v=Be6km65CuuM)

### 原理29　ランダムは彩り。運だけで負けさせない

偶然は繰り返しを新鮮にし、対応する遊びを生む。ただし遊び手が「自分のせいで負けた」と感じられる余地が要る。腕の差をどこまで均すかは、作品の狙いに合わせて意図して決める。

- 根拠の話：[D13 ランダム性は彩りを添える](https://www.youtube.com/watch?v=e9v_FwUGOwY)、[D14 ハンデブースト](https://www.youtube.com/watch?v=-aA_mjpCPMg)、[B19 ランキングの功罪](https://www.youtube.com/watch?v=g7nC6NtTMIk)

### 原理30　作り手の都合でなく、遊び手の側に立つ

開発が大変だったことは遊び手には関係がない。仕様が作り手の楽を優先していないかを問う。苦労は忘れるが、作品とその欠点は残る。

- 根拠の話：[A03 お客さんに説明できるの？](https://www.youtube.com/watch?v=Ik3deWOVCHI)、[A01 遊びの仕事は遊びじゃない](https://www.youtube.com/watch?v=jlFkxfkICO8)、[A07 苦労は忘れる､作品は残る](https://www.youtube.com/watch?v=MPSFfqxpVJk)、[C30 いただく時間を意識する](https://www.youtube.com/watch?v=-49L25Q0YAU)

### 原理31　調整できる仕組みを先に作る

調整したい値はコードの外に出し、名前を付け、実行中のゲームにすぐ反映できるようにする。試す回数が調整の質を決める。仕様書の段階で、どの値を外に出すかを【 】で示す。デバッグ機能も生産性の一部。

- 根拠の話：[K02 調整をしやすくする仕組み](https://www.youtube.com/watch?v=nGaajB8m5Q0)、[K03 パラメーターを【 】でくくる](https://www.youtube.com/watch?v=v6ozfbqNa54)、[K06 『スマブラ』のふっとばし](https://www.youtube.com/watch?v=HVktK4a9Yfo)、[K08 デバッグモード](https://www.youtube.com/watch?v=AdBcCQtuATc)、[K09 透過機能](https://www.youtube.com/watch?v=Ie5wG3LlBNs)

### 原理32　コンセプトは灯台。その場で決め、多数決にしない

作り始める前にコンセプトを定め、途中で向きを変えない。判断はその場で下し、誤りは後から直す。創作上の判断を多数決にすると無難なものが残る。企画書に代案を並べない。ディレクターは足すだけでなく切る。

- 根拠の話：[A17 コンセプトは貫くもの](https://www.youtube.com/watch?v=2LvPC7bIywM)、[E10 決断を先送りにするな](https://www.youtube.com/watch?v=NaWuNgpYDi4)、[A15 無意味な多数決](https://www.youtube.com/watch?v=dP94K69NSVc)、[A11 プランBに頼るな](https://www.youtube.com/watch?v=QgkLrqGrwy4)、[E15 ディレクターは切る仕事](https://www.youtube.com/watch?v=MS2Tf3nXhZE)、[A04 仕様を変えること](https://www.youtube.com/watch?v=bzWibA7izF8)

### 原理33　思ったことはすぐ言う。情報を全員に渡す

懸念は改善案と一緒にすぐ出す。日報・今日の1枚・発表会で全員を全体とつなぎ、指示は関係者全員に同時に伝える。

- 根拠の話：[E03 思ったことはすぐに言え](https://www.youtube.com/watch?v=f3UjN6cCBYY)、[E01 チームの情報共有](https://www.youtube.com/watch?v=40ryMOr36fw)、[E05 全員まとめて意図を知る](https://www.youtube.com/watch?v=CafmzxRBo4Y)、[E06 日報のすすめ](https://www.youtube.com/watch?v=T6XgiBzYbzs)、[E09 その日のうちに全てこなす](https://www.youtube.com/watch?v=j1qLM0yfOuY)

### 原理34　監修は言葉でなく絵で示す

絵・動き・エフェクトへの指摘は、加筆した画像や図で具体的に行う。音のように言葉にしにくいものは、役割と例えと実例で伝える。

- 根拠の話：[F05 レタッチ監修](https://www.youtube.com/watch?v=s08NT-TVCvU)、[F11 監修あれこれ](https://www.youtube.com/watch?v=wKQ2v9kno9I)、[F17 カベ破壊ひとつに](https://www.youtube.com/watch?v=rV1Vnt1dVlQ)、[F20 監修あれこれ：ソラ編](https://www.youtube.com/watch?v=qqjXBzWX3_A)、[I10 効果音の指示](https://www.youtube.com/watch?v=B9CokyQ2Tes)

### 原理35　素材でなく光を描く。大きさは質感で伝える。最後の1枚で判断する

個々の素材の出来でなく、その場の光と空気、縮尺に合った質感、合成後の最終画面で絵を見る。

- 根拠の話：[F01 素材を描かず、光を描く](https://www.youtube.com/watch?v=FuAtKjEuck8)、[F04 スケール感は正しく合わせる](https://www.youtube.com/watch?v=A6Rbb5sK4nI)、[F12 ミニチュア効果](https://www.youtube.com/watch?v=omeFOX21-wc)、[F16 最終出力](https://www.youtube.com/watch?v=MGPwDINsVbU)、[F15 無いものをあると感じさせる](https://www.youtube.com/watch?v=bVEPp5n-ysE)、[H09 効果は正しい大きさ感で](https://www.youtube.com/watch?v=rXwo0qcKJDk)

### 原理36　音は遊び手への重要度で整理する

効果音の音量は動作の大きさでなく、遊び手にとっての意味で順位を付ける。打撃音は立ち上がりを強く、残響を短く。環境音は最も低く、しかし消さない。音は添え物ではないと述べる。

- 根拠の話：[I02 重要度で効果音バランスを取る](https://www.youtube.com/watch?v=qKjD5qbLUeI)、[I09 アタック強め、残響ほどほど](https://www.youtube.com/watch?v=-nWjT49-cds)、[I11 環境音のバランス](https://www.youtube.com/watch?v=jAgi6Uk1CU0)、[I14 名作に音が悪いものなし](https://www.youtube.com/watch?v=5fqTlWgfCL0)、[I01 ゲームに合ったテンポ感](https://www.youtube.com/watch?v=hGp2Jw5dLH8)、[I03 いろんな環境で聞き比べ](https://www.youtube.com/watch?v=WUy4lTUhj80)

### 原理37　知ってもらうまでが制作

開発と広報は掛け算で、知られないゲームは無いのと同じ。見せるものは実際の遊びの像と一致させる。理解されないなら、最もよく知る本人が直接説明する。

- 根拠の話：[L01 広報はかけ算](https://www.youtube.com/watch?v=iwOgFiJNCoU)、[L02 製品像は正しく伝える](https://www.youtube.com/watch?v=tb6GJUvJGpM)、[L06 ゲーム画面を見せてくれ!](https://www.youtube.com/watch?v=-4oPgNbnJCI)、[L09 スマブラ拳](https://www.youtube.com/watch?v=v4BG0wnc72s)、[L04 ウェブサイト](https://www.youtube.com/watch?v=ABow3YMNg1Q)

### 原理38　他人に遊ばせて、観察する

子供や初めての人に遊んでもらい、話を聞くより反応を見る。バランスは専任のテスターとデータで追う。

- 根拠の話：[E14 小学生モニター](https://www.youtube.com/watch?v=aACUZ769djE)、[E12 モニタリングは果てなく続く](https://www.youtube.com/watch?v=TayNJ4603Hc)、[C04 ゲーム作りで食っていくには](https://www.youtube.com/watch?v=_-WyivvfibM)


### このプロジェクトとの関わり（覚え書き）

戦闘の手触りに直接関わるのは 原理01〜04（駆け引き）、09〜13（止め・重ね・即応・動きの構成・誇張）、16〜17（カメラと動きの個性）、19〜20（遅さとリトライ）。既存の [14-feedback-language.md](14-feedback-language.md)（手応えの文法）や [62-v002-feel-momentum.md](62-v002-feel-momentum.md) と突き合わせる作業は、この文書ではしていない。

## (d) 調べきれなかった範囲

- **動画そのもの**：見ていない。図・実演・比較映像で伝えている内容（特にモーション、エフェクト、グラフィックの回）は、文字からは一部しか分からない。
- **261本中238本の要点**：ファンの AI 要約だけが根拠で、書き起こしと照合していない。数値（フレーム数、BPM、売上が半分、など）は特に、使う前に元の話で確かめる必要がある。
- **日本語の原文**：確かめた引用はすべて英語字幕。日本語での言い回し（「ゲーム性」「駆け引き」「ギュッとしてパッと解消」など）は kociden の見出しと要約、報道からの確認にとどまる。
- **ファンの要約サイトと事典**：この作業環境の通信制限で、GitHub 以外のサイト（senkohome.com、note.com、thetvdb.com、ssbwiki.com、wikipedia.org、dic.nicovideo.jp、dic.pixiv.net、tvtropes.org、youtube.com など）は開けなかった。検索結果の要約だけで存在と概要を確認した。開くには、作業環境の通信設定でこれらのホストを許可する必要がある。
- **公開日**：各話の公開日は集めていない（TheTVDB にあると思われる）。
- **日本語版の動画URL**：一覧のリンクは英語版だけ。日本語版の各話のURLは集めていない。
- **日本語の題3本**（C16、F06、NEWS02）と、番号（A01 など）が公式の番号と1本ずつ一致するかの確認。
- **本数のずれ**：桜井氏の言う260本と、英語版261本・日本語版259本の差の理由。
- **転載・二次利用についての公式の方針**：チャンネルの概要欄などに利用条件が書かれているかは確認できなかった。検索では、切り抜きや書き起こしを認める発言は見つからなかった。
- **書籍**：コラム単行本全10冊の内容と、チャンネルの話との対応。『ファイナル』の書き下ろしコラムの中身。
- **他の言語の資料**：中国語圏などの書き起こし・翻訳は調べていない。
