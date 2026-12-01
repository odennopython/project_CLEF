# 69. 描画の技術スタックの再検討：「安っぽさ」の原因と、新海誠基調へ作り直す道（2026-12-01）

オーナーの評価：「3D をアニメ調にする部分がどうしても安っぽい。技術スタックを十分に議論したうえで作り直したい。新海誠映画を基調にした、繊細で美しく光と空気のある絵を操作する」（[01](01-decisions.md) の「方針の一新」）。この文書は、候補の比較、安っぽさの原因の分解、推奨、移行の段取りをまとめる。**提案であり、決定ではない**。

## 0. 結論（先に）

- **推奨**：**Three.js の最新版（r187）で描画をまるごと作り直す**（HDR の描画先＋後処理の鎖＋空と大気＋本物の影）。配布は今と同じ URL（GitHub Pages）で回し、**最初の週に Capacitor の殻を TestFlight へ出して「App Store へ行けるか」を実機で判定する関門**を置く。
- **次点**：**Godot 4.7（Mobile レンダラー、Metal、Codemagic でビルド）**。関門（60Hz・音の遅れ・審査・発熱）で Web が落ちたら移る先。絵の仕様と素材（glTF）は持って行ける。
- **率直な指摘**：安っぽさの上位5つのうち、**エンジンを替えるだけで直るものは一つも無い**。直るのは「光と空気のある描画の鎖を、今より楽に・速く組める」ことだけで、残りは**素材（人物・背景の密度）と美術方向**の問題。Unity や Unreal に替えても、箱から作った人物と平塗りの街を持ち込めば同じ絵になる。
- **今回の調査で分からなかったこと**が推奨を左右する：(1) iPhone 実機での負荷は**一つも測れていない**、(2) WKWebView（Capacitor）の 120Hz と WebGPU は未確認、(3) Godot の headless 撮影はこの作業環境で**実行できていない**（下の 0.1）。だから「決め打ち」でなく「関門つき」にした。

### 0.1 調査の限界
- WebFetch は多くのホストで失敗した（`docs.godotengine.org`、`bugs.webkit.org`、`cgworld.jp` は名前解決できず）。**下の出典の多くは検索結果の抜粋（二次）**。本文を読めたのは three.js の GitHub リリース一覧だけ。読めなかった物は「抜粋」と書く。
- **自分で確かめたこと**（この作業環境、headless Chromium＋swiftshader）：
  - 今の試作を 844×390・画素比2 で撮影して見た（昼）。夕・夜は 11/30 の担当 COL の撮影を見た。
  - npm から three 0.187.0 を取り、`WebGPURenderer`（WebGL2 バックエンドへ自動で落ちる）＋TSL＋`RenderPipeline`＋ブルームの場面を headless で描けた。**コンソールエラー 0**。ただし headless では `navigator.gpu` が無く、**WebGPU バックエンドそのものは検証できない**（検証できるのは WebGL2 の経路だけ）。被写界深度のノードは私の引数では画面が一色になった（未解決。引数の誤りの可能性が高いが、確かめていない）。
  - r187 の同梱物に、ブルーム・被写界深度・光芒（Godrays）・レンズフレア・TRAA／SMAA／FXAA・SSR・SSGI・LUT・色収差・放射ぼかし・輪郭線パス（`ToonOutlinePassNode`）のノードがあることを、ファイルの一覧で確認した。
  - Godot 4.7.2 の Linux 版は GitHub から取得できた。**実行は作業環境の権限で止められたので、Godot の headless 撮影は未検証**。
- 新海作品の技法は、公式の解説を読めていない。3章の「新海調に要るもの」は**私の分析（出典の無い推測）**と明記する。

## 1. 前提（docs から）

| 項目 | 事実 | 出どころ |
|---|---|---|
| Mac | **持っていない** | [01](01-decisions.md)「ビルドと提出」 |
| iPhone | 持っている。試遊は Safari で URL を開く | [01](01-decisions.md)、[61](61-ride-status.md) |
| Windows PC の有無 | **docs に記述なし（不明）**。Unity／VRoid Studio／Blender を人が触れるかが決まるので、オーナーに確認が要る | — |
| 最終の公開先 | App Store | 依頼 |
| 作る人 | AI（下位エージェント）。画面は headless Chromium で撮って確かめている | [61](61-ride-status.md) |
| 過去の技術判断 | Web＋Capacitor＋Codemagic。弾きの精度が核になり Godot への切り替えを提案中（Capacitor は 60Hz 制限と音の遅れ） | [01](01-decisions.md) |
| 今の試作 | three.js r128、外部素材なし、JS 約6千行、描画 120〜139 回、三角形 10〜14万 | [61](61-ride-status.md) |

[61](61-ride-status.md) の「Mac の Safari の Web インスペクタで見る」は、Mac が無いので実行できない。**画面内にエラーと計器を出す仕組み（`?debug`、`?stats`）を必ず持つ**こと。

## 2. 「安っぽさ」の原因（撮影して見た結果）

撮影：`prototype/ride/index.html?autostart&manual&bot=human&hq` を 844×390・画素比2（1688×780）で。コードは `gfx.js` を grep で確認。

### 2.1 見えたこと
- 絵そのものは「ポップなポスター調」として破綻していない（色面の整理、HUD、効果の形は揃っている）。**安っぽく見えるのは、狙い（新海）と作り（平塗りポップ）が逆を向いているうえ、平塗りを支える造形の質が足りないから**。
- 画面の大半を占める道路と壁が、**一色の面**（昼は紫の影の面が画面の4〜5割。目測）。面の中に光の変化も、質感も、汚れも無い。
- 影は「決まった一色を掛ける」処理で、光源の色・空の色・照り返しが無い。影の縁は硬い多角形。
- 光るものが無い。太陽・空・窓・白い服が、同じ明るさの上限（8bit の白）で頭打ち。にじみ・光芒・フレア・逆光の縁が無い。
- 遠くは一色の霧へ線形に混ぜているだけで、**太陽の方向で霞の色が変わらない**（空気の奥行きにならない）。
- 人物は画面の高さの約2割（1688×780 で身長 約150〜170px）。寄ると、腕・脚が**節でつないだ硬い棒**で、肘・膝・肩に段差。髪は硬い板。顔は見えない大きさ。
- 墨線・帯の効果・斬撃の縁に階段状のギザギザ（拡大で確認）。
- 打ち合いの瞬間は、効果（星形・集中線・帯）が画面の3〜5割を覆い（目測）、人物も街も見えない。「繊細」とは逆。

### 2.2 原因の分解（上位5つ。大きい順）

| # | 原因 | 分類 | 根拠 | エンジンを替えれば直るか |
|---|---|---|---|---|
| 1 | **光と空気を作る描画の鎖が無い**。8bit・トーンマップなし・ブルームなし・光芒なし・フレアなし。影は単色の掛け算、影マップなし（落ち影は手作りの三角形）。霧は一色への混合 | 描画（シェーダー・ライティング・後処理） | `gfx.js`：`HalfFloat` 0、`shadowMap` 0、`fogOf()` は距離の一次式。[54](54-anime-render-plan.md) が「トーンマップなし・8bit だけ・平塗り」を**方針として選んだ**結果 | 直らない。ただし**組むのは楽になる**（どの候補にも部品がある） |
| 2 | **面の情報量がほぼゼロ**。街は箱＋Canvas で描いた平塗りの絵。新海調の核である背景の密度（看板・電線・室外機・汚れ・反射・植え込みの葉）が無く、「ローポリのモバイルゲーム」に読める | 素材（背景） | 外部素材なし（[61](61-ride-status.md)）。`CanvasTexture` 7枚、法線マップ 0 | **直らない**。素材の作り方の問題（[57](57-density-routes.md)） |
| 3 | **人物の造形と動き**。剛体をつないだ体（`SkinnedMesh` 0）、硬い髪と布、顔が読めない。[61](61-ride-status.md) 自身が「100人中100人の水準ではない」と書いている | 素材（モデル・アニメーション） | `char.js`、撮影の拡大 | **直らない**。Unity なら既製のアニメ調人物（VRM）を載せやすい、という差はある |
| 4 | **美術方向が目標と逆**。太い墨線・網点・高彩度の原色・紫一色の影・画面を覆う効果と HUD。新海調は、線は細く色つき、影は空の色、階調は連続、効果は光そのもの（3章） | 美術方向（色・構図） | 撮影、[64](64-v002-vfx-color.md) | 関係ない |
| 5 | **解像度とギザギザ**。画素比の上限 2（既定の mid は 1.5 相当）、背面法の線と帯の縁が階段状、時間方向の AA なし | 解像度・AA | `gfx.js` 319・348 行、撮影の拡大 | 少し直る（ネイティブは同じ負荷で解像度を上げやすい。**推測**） |

**5つのうち 1 が描画、2・3 が素材、4 が美術方向、5 が解像度**。つまり「技術スタックの問題」は 1 と 5 だけで、しかも 1 は r128 でも原理的には書ける（MRT が無く、後処理の部品が古いので手間が大きいだけ）。**作り直しの中心は、スタックではなく「光の設計」と「素材の作り方」に置くべき**。

### 2.3 小さな実験（参考）
r187 で「空のグラデーション＋太陽の方向の霞＋2階調の陰＋ブルーム」だけを箱の街に掛けた絵を headless で撮った（60行）。造形は今より粗い箱なのに、**逆光と霞だけで「空気」は出る**。原因 1 が大きいことの傍証（主観。数値ではない）。

## 3. 新海調に要るもの（**私の分析。公式の技法解説は読めていない**）

出典で言えるのはここまで：
- 撮影（コンポジット）が、背景・CG・作画を集めて最後に絵を仕上げる工程で、新海作品では監督が特に守りたい部分とされる（抜粋）。[CGWORLD『天気の子』撮影篇](https://cgworld.jp/interview/201910-tenkinoko03.html)、[CGWORLD『すずめの戸締まり』撮影](https://cgworld.jp/article/202303-cgw294-szmcomp.html)
- 『天気の子』はコントラストの差が大きい絵が多く、精細な色のコントロールが必要だった（抜粋）。[CGWORLD『天気の子』](https://cgworld.jp/interview/201910-tenkinoko02.html)
- 背景美術の上に、光の美しさで人物の感情を表す（抜粋）。[Real Sound](https://realsound.jp/movie/2023/01/post-1228486_3.html)
- 空は広く深く、雲が密（抜粋）。[80.lv](https://80.lv/articles/how-to-make-water-shader-for-suzume-inspired-environment/)

以下は推測（実時間の描画へ訳したもの）：

| 要素 | 実時間でのやり方 | 要る機能 |
|---|---|---|
| 逆光・にじむ光 | HDR で描き、明るい所だけにじませる。太陽・窓・濡れた面を 1 を超える明るさで描く | 浮動小数の描画先、ブルーム、トーンマップ |
| 光芒・フレア | 画面空間の光芒、レンズフレア（ゴースト・筋） | 深度の読み取り、後処理 |
| 影が青い・照り返しが暖かい | 陰の色＝空の色、日向＝太陽の色。地面からの照り返しを下向きの面へ。影の縁は柔らかく | 影マップ（柔らかい縁）、半球の環境光、色の勾配 |
| 空気の奥行き | 霞の色を「太陽との角度」と「高さ」で変える。遠景は層にして色を寄せる | 霧のシェーダー、深度 |
| 空と雲 | 高解像の描いた空（全天の絵）＋動く雲の層。雲の縁に光 | 大きなテクスチャ、または手続きの雲 |
| 背景の密度 | 描き込んだテクスチャ（生成画像を含む）、小物の量、窓の反射、濡れた路面の映り込み | 素材の工程、反射（SSR か平面反射か偽の反射） |
| 人物 | 細い色つきの線、2階調の陰（陰は周りの空気の色へ寄せる）、逆光の縁の光、髪と布が動く | トゥーン、リム、スキニング、揺れ物 |
| なじませ | 人物に背景の色を薄く被せる、全体の色調整（LUT）、薄い粒子・ごく弱い被写界深度 | 後処理の自由度 |
| 舞うもの | 花びら・埃・雨粒が光を受ける | 粒子（インスタンス） |

**どの候補でも「できる／できない」が分かれるのは、浮動小数の描画先・深度の読み取り・後処理の自由度・影**の4つ。ボリュメトリックの霧そのものは必須ではない（画面空間の光芒＋色つきの霞で足りる、というのが私の見立て）。

## 4. 候補の比較

### 4.1 一覧

| 候補 | iOS の性能と配布 | Mac なしでビルド | AI がコードだけで作れるか／headless で見られるか | 新海調の部品 | 既存コードの移植 |
|---|---|---|---|---|---|
| (a) r128 のまま | Web。App Store は Capacitor | 可（Codemagic） | ◎ 今の仕組みそのまま | △ 自前で全部書く。MRT なし（[54](54-anime-render-plan.md)）、後処理の部品が 2021 年のもの | 不要 |
| **(b) Three.js r187** | Web（Safari 26 は WebGPU 既定で有効、WebGL2 へ自動で落ちる）。App Store は Capacitor | 可（Codemagic） | ◎ テキストだけ。**headless で撮影できた**（WebGL2 経路のみ） | ○ ブルーム・被写界深度・光芒・フレア・TRAA・SSR・LUT・輪郭線パスが同梱 | ゲームの論理・音・UI は残せる。描画（`gfx.js` ほか）は書き直し |
| (c) Babylon.js 9 | (b) と同じ | 可 | ◎ テキストだけ。headless も同様のはず（未検証） | ○ 9.0 にボリュメトリックの光、フレームグラフ。MToon の移植あり | 描画 API が別物。全面書き直し |
| (d) Unity 6（URP） | ◎ ネイティブ。Web 書き出しの iOS は不安定の報告 | △ Unity Build Automation か Codemagic（クラウドの Mac） | △ シーン・プレハブ・.meta が GUID だらけの YAML。エディタ前提。headless はライセンス認証が要る | ◎ 資産が最多（UTS、lilToon、NiloToon、UniVRM） | 全面書き直し（C#） |
| (e) Unreal 5 | ◎ だが重い | ✕ C++ プロジェクトの署名つきビルドに Mac が必須（公式） | ✕ 素材がバイナリ（.uasset）、エディタ前提 | ◎ | 全面書き直し |
| **(f) Godot 4.7** | ◎ ネイティブ（Metal）。Web 書き出しの iOS は落ちる報告が多い | ○ 公式は Mac 必須と書くが、CI（Codemagic／GitHub Actions＋Fastlane）で可の事例 | ○ シーン（.tscn）・スクリプト・シェーダーがテキスト。headless 撮影は表示サーバーが要る（**未検証**） | ○ Mobile はグロー・霧あり、ボリュメトリック霧・SSR・SSAO なし。自前の後処理は書ける | 全面書き直し（GDScript） |
| (g) PlayCanvas／Bevy | PlayCanvas は Web。Bevy は iOS 可だが周辺が薄い | — | PlayCanvas はエンジン単体ならテキスト。Bevy は Rust でビルドが重い | △ | 全面書き直し |

### 4.2 個別の事実と出典

**(b) Three.js 最新**
- 最新は **r187**（npm の `three@0.187.0`、自分で取得）。r183 で後処理のクラスが `RenderPipeline` になった（二次）。[three.js releases](https://github.com/mrdoob/three.js/releases)、[cinevva](https://app.cinevva.com/news/2026-03-18-threejs-r183-render-pipeline)
- iOS 26 の Safari 26 で WebGPU が既定で有効。[web.dev](https://web.dev/blog/webgpu-supported-major-browsers)、[Wikipedia](https://en.wikipedia.org/wiki/WebGPU)
- **ただし iOS の WebGPU には不具合の報告がある**（抜粋）：あるゲームエンジンが iOS 26.2 で WebGPU を使い物にならないとして無効化し WebGL へ戻す、iPhone 15 Pro／16 Pro Max でインスタンス描画時に落ちる、など。[WebKit 301627](https://bugs.webkit.org/show_bug.cgi?id=301627)、[WebKit 302711](https://bugs.webkit.org/show_bug.cgi?id=302711)、[WebKit 300146](https://bugs.webkit.org/show_bug.cgi?id=300146)
- `WebGPURenderer` は多数メッシュの場面で `WebGLRenderer` より CPU が約2倍かかるという利用者の報告（r183、両バックエンドとも。二次）。[three.js forum r183](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)、[forum r181](https://discourse.threejs.org/t/webgpu-performance-issue/87939)
- VRM：three-vrm v3 に WebGPU 用の `MToonNodeMaterial` がある（r167 以上。輪郭線が WebGPU 経路で出るかは未確認）。[three-vrm](https://github.com/pixiv/three-vrm)
- r187 には従来の `WebGLRenderer`＋`EffectComposer`（UnrealBloom、Bokeh、LUT、SMAA、SSR、Output）も残っている（同梱物で確認）。**「WebGPURenderer＋TSL」と「WebGLRenderer＋EffectComposer」のどちらを本線にするかは、実機の計測で決める**（5章）。
- 古典的な `three.min.js`（script タグ用）は今の版には無い（`build/` は ES モジュールのみ、確認）。`tools/build_play.py` の「1ファイルにまとめる」は、束ねる道具（esbuild など）へ替える必要がある。

**App Store への道（Web の場合）**
- WKWebView は requestAnimationFrame が 60Hz に抑えられ、Safari の機能フラグも効かないという報告。iOS 26 で変わったかは**未確認**（報告が割れている）。[Apple Forums 773222](https://developer.apple.com/forums/thread/773222)、[WebKit 294338](https://bugs.webkit.org/show_bug.cgi?id=294338)、[WebKit 272226](https://bugs.webkit.org/show_bug.cgi?id=272226)
- WKWebView の WebGPU は「既定で有効になれば動く」という Apple の技術者の返答（iOS 26 公開前。出荷版では未確認）。[Apple Forums 770862](https://developer.apple.com/forums/thread/770862)
- 審査の指針 4.2（最小限の機能）：WebView を包んだだけのアプリは「Web を見るのと変わらない」として落ちる例がある。HTML5 のゲームがどう扱われるかの確かな資料は見つからなかった。**同じゲームを URL で公開したままにすると、この理由を自分で作ることになる（推測）**。公開版の URL は、アプリを出す前に閉じるか体験版にする。[Apple Forums 835422](https://developer.apple.com/forums/thread/835422)、[Apple Forums 823129](https://developer.apple.com/forums/thread/823129)

**(c) Babylon.js**：9.0（2026-03）でクラスタ化ライティング、ボリュメトリックの光、フレームグラフ v1。[Windows Developer Blog](https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0)。部品は three より「最初から入っている」が、既存の JS（three の API 前提）をすべて書き直す割に、(b) と配布・リスクが同じ。乗り換える理由が弱い。

**(d) Unity**
- Mac が無くても Unity Build Automation で iOS ビルドができる（公式）。[Unity support](https://support.unity.com/hc/en-us/articles/32998687849108)。コマンドラインのビルド（`-batchmode`）は公式に文書化。[Unity Manual](https://docs.unity3d.com/Manual/build-command-line.html)
- アニメ調の資産は最多：Unity Toon Shader（2026-02 に 0.13.2）、lilToon（公式の対応表は 2023.2 まで。Unity 6 は非公式）、NiloToon（Unity 6.4／6.5 対応と記載。有料）。[UTS changelog](https://docs.unity3d.com/Packages/com.unity.toonshader@0.13/changelog/CHANGELOG.html)、[lilToon](https://github.com/lilxyzw/lilToon)、原神風の公開例 [URPSimpleGenshinShaders](https://github.com/NoiRC256/URPSimpleGenshinShaders)
- Web 書き出し：iOS Safari 15 以上を対応に挙げるが、WebGPU は自動で有効にならず、モバイルで真っ黒・テクスチャ形式の問題の報告。[Unity Manual](https://docs.unity3d.com/Manual/webgl-browsercompatibility.html)、[Unity Discussions](https://discussions.unity.com/t/webgpu-blackscreen-on-mobile/1540823)
- **AI だけで作る観点で不利**：シーン／プレハブ／マテリアルは GUID 参照の YAML と `.meta` で、テキストで手書きすると壊れやすい（一般に知られた性質。出典なし）。この作業環境で Unity エディタを動かせるかは未検証（ライセンス認証が要る）。オーナーが PC で Unity を開いて触る前提なら有力になる。

**(e) Unreal 5**：C++ プロジェクトの署名つき iOS ビルドには Mac が必須（公式）。[Epic 文書](https://dev.epicgames.com/documentation/unreal-engine/ios-ipados-and-tvos-development-requirements-for-unreal-engine)。素材がバイナリで、AI がテキストで作り込めない。**除外**。

**(f) Godot 4**
- 最新は 4.7（2026-06。面光源、iOS を含む HDR 出力）、4.7.2 まで出ている。[Godot 4.7](https://godotengine.org/releases/4.7/)、[Phoronix](https://phoronix.com/news/godot-4.7-released)。4.4 以降は Apple 向けに Metal の描画ドライバ。[Godot docs（抜粋）](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html)
- **Mobile レンダラーに無いもの**：ボリュメトリックの霧、SSR、SSAO、SDFGI（Forward+ のみ）。霧（距離・高さ）とグローはある（抜粋）。[renderers 4.7](https://docs.godotengine.org/en/4.7/tutorials/rendering/renderers.html)。被写界深度が Mobile で使えるかは**確認できなかった**。
- iOS の書き出し：公式文書は「macOS と Xcode が要る」。Mac なしは CI 経由（GodotCon 2026 に GitHub Actions＋Fastlane の講演、Codemagic 用の非公式の手順）。[Godot docs](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)、[GodotCon 2026](https://talks.godotengine.org/godotcon-ams-2026/talk/VGASKF/)、[codemagic-godot-pipeline](https://sabinayo.github.io/codemagic-godot-pipeline/workflows/ios-workflow.html)、[Codemagic 公式（TestFlight）](https://docs.codemagic.io/yaml-publishing/app-store-connect/)
- Web 書き出しは iOS で落ちる報告が続いている（4.3〜4.5、WebGL の文脈の消失、メモリ、音）。**Godot にすると「URL を開いて試す」は当てにできない**。[Godot forum 81024](https://forum.godotengine.org/t/webgl-context-loss-and-app-crash-in-godot-4-3-exported-web-on-ios-browsers/81024)、[forum 114247](https://forum.godotengine.org/t/godot-4-4-1-html-exports-resets-crashes-when-playing-on-mobile-browsers/114247)
- アニメ調：公開のトゥーンシェーダー多数。顔の影は「影の絵を引く」方式の MIT の例。原神式の SDF 顔影そのものの Godot 実装は見つからなかった。[godot4-cel-shader](https://godotshaders.com/shader/complete-cel-shader-for-godot-4/)、[anime-style face shader](https://godotshaders.com/shader/anime-style-face-shader/)
- AI での制作：`.tscn`／`.tres` はテキストだが、手で書くと黙って壊れることがある、という道具の作者の主張（二次。売り手の言い分）。エディタを AI から動かす MCP サーバーが複数ある。[godot-mcp](https://github.com/coding-solo/godot-mcp)、[godot-ai](https://github.com/hi-godot/godot-ai)
- headless 撮影：`--headless` では画面が撮れず、Xvfb などの表示サーバーが要る。ソフトウェア描画（llvmpipe）で起動した報告はあるが遅い（二次）。[Godot forum 55812](https://forum.godotengine.org/t/can-godot-render-directly-to-frame-buffer-without-x-on-linux/55812)。**実機（Metal、Mobile）と、headless（ソフトウェアの Vulkan か OpenGL の Compatibility）で描画経路が違う**ので、headless の絵が実機と一致する保証が弱い（推測）。

**(g) その他**：Bevy は 2026-04 の集まりで「橋渡しコードなしで iOS へ」の発表がある程度で、公式の対応状況は確認できなかった。[Bevy Meetup #13](https://news.lavx.hu/article/bevy-meetup-13-from-vfx-editors-to-ios-games-the-community-shows-its-growing-maturity)。PlayCanvas は調べ切れていない。どちらも乗り換える積極的な理由が無い。

### 4.3 素材（人物・背景）の作り方 — スタックより効く

| 道 | 中身 | AI だけで回るか | 懸念 |
|---|---|---|---|
| 今の「箱から造形」 | コード生成 | ◎ | 原因 2・3 そのもの。**人物では限界**（[18](18-character-pipeline.md)・[48](48-asset-pipeline.md) で既に指摘済み）。小物・建物の骨格には残せる |
| VRM（VRoid） | VRoid Studio で作り VRM で出す。three-vrm／UniVRM／Godot の VRM アドオンで読む | △ VRoid Studio は人が触る GUI（PC か iPad）。**オーナーの作業になる** | 「VRoid っぽさ」という別の既視感。配布モデルは作者ごとに規約が違う（抜粋）[BOOTH の規約例](https://booth.pm/ja/items/8067126) |
| Blender をコードで動かす | `bpy` を headless で回し、スキニングつきの glTF を出す | ○ のはず（**この環境で未検証**） | 造形を数値で書く点は今と同じ。効くのは、スキニング・UV・法線の転写・細分・焼き込みが揃うこと |
| 生成 AI の 3D | 絵 → 3D（Tripo、Meshy、Rodin、Hunyuan3D）。Meshy は自動リグあり | △ 外部サービスの API と費用が要る | **アニメ調の人物の顔・手・トポロジーの質を比べた資料は見つからなかった**。[比較記事（二次）](https://learn.rundiffusion.com/ai-3d-model-generators/) |
| 生成画像 | 背景のテクスチャ・全天の空・看板 | ○（[57](57-density-routes.md)・[58](58-seedance-loop.md) の道 A） | 一貫性、権利 |

新海調では**背景が絵の8割**（推測）。人物は単純なセル塗りでよい代わりに、背景の描き込みと空が要る。縦切りでは「背景の密度をどう作るか」を人物より先に決める。

## 5. 推奨：Three.js r187 で描画を作り直す（関門つき）

### 5.1 理由
1. **原因の上位は素材と光の設計**で、どのエンジンでも同じ仕事が要る。なら、**AI が「書く→撮る→見る→直す」を今日から回せる場所**でやるのが速い。r187 の headless 撮影は今回確かめた。Godot と Unity は確かめられていない。
2. **オーナーの確認が URL 一つで済む**。Godot／Unity は TestFlight 経由になり、1回の確認が「ビルド 10分以上（推測）＋Codemagic の無料枠 月500分（[01](01-decisions.md)）」に縛られる。見た目を詰める時期に、確認の回数が1桁減るのは致命的。
3. 新海調に要る4つ（浮動小数の描画先、深度、後処理の自由度、影）は r187 に揃っている。部品（ブルーム、光芒、フレア、TRAA、LUT、SSR、輪郭線パス）が同梱で、r128 のように自前で全部書かなくてよい。
4. ゲームの論理・入力・音（`combat.js`・`audio.js`・`core.js`・`clip.js`・`main.js` で約1,600行）を残せる。UI は HUD を作り直す。
5. 絵の仕様（光の数値、色、後処理の順番）と素材（glTF、テクスチャ）は、後で Godot へ移るときも持って行ける。**捨てるのはシェーダーのコードだけ**。

### 5.2 この推奨の弱点（率直に）
- **App Store が最終目標なのに、いちばん不確かな道**。WKWebView の 60Hz、音の遅れ、審査 4.2、WebView のメモリと発熱。[01](01-decisions.md) が Godot を提案した理由（弾きの精度）は、今も消えていない。
- iOS の WebGPU は不具合の報告があり、**出荷の基準は WebGL2 にせざるを得ない見込み**。「WebGPU だから綺麗」にはならない。
- 「three.js で3回作って安っぽかったのに、また three.js か」という疑問は正当。答えは「安っぽさは r128 と平塗りの方針と箱の素材から来ていて、three.js だからではない」だが、**これは縦切りの絵で証明するしかない**。証明できなければ、スタックではなく素材の工程（人が作る素材を買う・頼む）を変える話になる。

### 5.3 関門（最初の週に実機で判定）
| 関門 | 測ること | 落ちたら |
|---|---|---|
| G1 描画の負荷 | 縦切りの場面が、オーナーの iPhone の Safari で画素比2以上・60fps・10分で熱だれしないか。`WebGPURenderer`（WebGL2 強制／WebGPU）と `WebGLRenderer＋EffectComposer` の3通り | 後処理を減らして届かなければ Godot へ |
| G2 殻 | Capacitor の殻を Codemagic でビルドし TestFlight へ。WKWebView での fps（60 か 120 か）、`navigator.gpu` の有無、タップから音までの遅れ、消音スイッチ、復帰 | 60Hz と音の遅れが弾きの手触りを壊すなら Godot へ |
| G3 絵 | 縦切りの静止画を見て、オーナーが「安っぽくない」と言うか | スタックでなく素材の工程を見直す |

G2 には Apple Developer Program の登録（年額。金額は公式で確認）が要る。**これはどの候補でも、いずれ要る**。

### 5.4 次点：Godot 4.7
- 移る条件：G1 か G2 で落ちた／オーナーが「ストアまでの確実さを絵の詰めの速さより優先する」と決めた。
- 利点：ネイティブ（Metal）、120Hz、音の遅れが小さい（一般論。未計測）、審査 4.2 の心配が無い、テキストで作れる。
- 欠点：全面書き直し（約6千行）、URL での確認が無くなる、headless 撮影が未検証で実機と描画経路が違う、Mobile レンダラーは SSR・ボリュメトリック霧・SSAO が無い（光芒と映り込みは自前の後処理で書く）。
- **先に安く確かめられること**：Godot 4.7.2 を作業環境で動かす許可を出してもらい、Xvfb 上で1枚撮れるかを試す（30分の作業）。撮れなければ、Godot は「AI が自分の絵を見られない」ので、次点からも落ちる。

### 5.5 Unity を選ぶ場合の条件（参考）
オーナーが Windows PC を持ち、**自分で Unity エディタを開いて人物（VRM）や光を触る**つもりがあるなら、アニメ調の資産の厚さで Unity が最有力になる。AI だけで作る今の体制では、エディタ依存と確認の重さで不利。

## 6. 移行の段取り

### 6.1 捨てる物・残す物
| | 中身 |
|---|---|
| **捨てる** | `gfx.js` の描画の中核（共有シェーダー、網点、反転コマ、背面法の線の材質、落ち影の三角形）、`world.js` の箱の街と Canvas の絵、`char.js` の剛体の人物、[64](64-v002-vfx-color.md) の配色表と「トーンマップなし・8bit」の方針、[54](54-anime-render-plan.md) の T7（平塗りの背景） |
| **作り直す** | `fx_ribbon.js`／`fx_sprite.js`（形の効果 → 光の効果へ。数を 30 種から絞る）、`ui.js` の HUD（面積を減らす）、カメラ（[63](63-v002-camera.md) の考えは残し、被写界深度と逆光の構図を足す） |
| **残す** | `combat.js`（勢い・判定・ボット）、`audio.js`、`core.js`（イベント）、`clip.js` の考え方、入力（指を置いた時刻で判定）、検証の仕組み（ボット、`?stats`、通し試験）、[59](59-ride-architecture.md) の契約の形 |
| **変える** | three r128 の script 読み込み → ES モジュール＋束ねる道具。`tools/build_play.py` を対応させる |

### 6.2 最初の2週間の「縦切り」
**範囲：夕方の一本道 約80m、ナギ1人＋相手1人、追走カメラ、弾き1回と斬り1回。約10秒。これだけ。**

- 1週目（絵の実験室）：
  1. 新しい描画の鎖：HDR の描画先 → 影マップ（柔らかい縁）→ 空（全天の絵＋雲の層）→ 方向つきの霞 → ブルーム → 光芒 → フレア → 色調整（LUT）→ AA。**ゲームは載せない。固定カメラ10枚の「基準の絵」で詰める**。
  2. 背景の密度の試作を2通り：(A) 生成画像のテクスチャを貼った箱＋小物、(B) Blender（`bpy`）で作った glTF。良い方を選ぶ。
  3. 人物の試作を2通り：(A) VRM（オーナーが VRoid で作るか、規約の合う配布モデル）、(B) 生成 3D＋自動リグ。**箱の人物は比較の基準として残す**。
  4. 関門 G1・G2 を実機で。
- 2週目（操作できる絵）：
  5. `combat.js`・入力・音をつなぎ、10秒を遊べるようにする。
  6. 弾き・斬りの効果を「光」で作り直す（火花＝HDR の粒、弾きの瞬間に露出が跳ねる、斬りの軌跡が周りを照らす）。画面を覆う面積の上限を決める（例：人物の画素の隠れ 10% 以下。提案値）。
  7. カメラ：逆光で入る、弾きで短く寄る、被写界深度は弱く。
  8. 関門 G3（オーナーの評価）。
- **やらないこと**：2面以降、3連戦、段位 UI、曲の作り直し、夜と朝。縦切りで絵が通るまで、範囲を広げない。

### 6.3 受け入れ検査（縦切り）
| # | 検査 | 測り方 |
|---|---|---|
| 1 | 光：太陽側の空と反対側で、画面の明るさと色温度に差がある | 基準の絵の左右で平均の明度・色相を測る |
| 2 | 階調：道路・壁の面の中に、なだらかな明度の変化がある（一色の面が画面の 15% を超えない。提案値） | 同じ色の連結領域の最大面積 |
| 3 | 影：影の色相が空の色へ寄っている。縁に半影がある | 影の内外の画素を取る |
| 4 | 空気：遠景ほど霞の色へ寄り、その色が太陽の方向で変わる | 深度ごとの平均色 |
| 5 | ギザギザ：人物の輪郭と電線に階段が無い | 拡大の目視＋縁の画素の勾配 |
| 6 | 人物：寄り（顔が画面の高さの 1/3）に耐える。肘・膝・肩に段差が無い | 寄りの基準の絵 |
| 7 | 実機：オーナーの iPhone で 60fps、10分で画質が落ちない | `?stats` の画面録画 |
| 8 | オーナーの一言：「安っぽい」が出ない | G3 |

数値は**提案値**。1〜5 は「良い絵」の必要条件ですらなく、退行を止める柵にすぎない。**最後の判定は人の目**（オーナー）。

## 7. AI（下位エージェント）の分担

### 7.1 担当
| 担当 | 持ち物 | 成果 |
|---|---|---|
| **LOOK**（1人。絵の責任者） | 描画の鎖、後処理の順番、光の数値、色。**ほかの担当は LOOK の許可なく後処理と光を触らない** | 基準の絵10枚、光と色の仕様書（docs） |
| SKY | 空・雲・時刻、霞 | 全天の絵、雲の層 |
| ENV | 背景の素材（テクスチャ、小物、glTF）、反射 | 80m の道 |
| CHAR | 人物の素材とシェーダー（陰、リム、線）、揺れ物 | ナギ、相手1人 |
| ANIM | 動き（[54](54-anime-render-plan.md) の T5・T6・T8 の考えは残す） | 走り、弾き、斬り |
| GAME | `combat`・入力・音の移植、ES モジュール化、ビルド | 10秒が遊べる |
| DEVICE | Capacitor の殻、Codemagic、`?stats`／`?debug` の画面内表示、関門の計測手順 | TestFlight のビルド、計測表 |
| **CRITIC**（作らない。見るだけ） | 基準の絵を、参照と 6.3 の検査で採点。作った担当とは別のエージェントにする | 毎回の採点表と「いちばん安っぽく見える所」3つ |

これまでの体制（担当7人が同じ `gfx.js` に効果を足していった）は、**絵の責任者がいない**のが弱点だった（効果が画面を覆う、色相帯が割れる、は [61](61-ride-status.md) の既知の弱点）。今回は LOOK を1人に絞り、CRITIC を作る側から切り離す。

### 7.2 検証の方法
- **基準の絵**：固定のカメラ・時刻・姿勢で 10 枚（引き3、中3、寄り2、打ち合い2）。毎回 headless Chromium（1688×780、画素比2）で撮り、前回との並べ絵を作る。変更の採否は並べ絵で決める。
- **headless の限界を書いておく**：swiftshader は WebGL2 の経路しか通らず、時間（ms）は当てにならない（[61](61-ride-status.md)）。色と形は見られるが、**負荷・発熱・WebGPU・半精度浮動小数の描画先の罠（[54](54-anime-render-plan.md)）は実機でしか分からない**。出荷の基準を WebGL2 にしておけば、headless で見た経路と実機の経路が同じになる。
- **参照**：オーナーに、目標にしたい場面を 5 つ挙げてもらう（作品名と場面の説明で十分）。**映画の画像そのものはリポジトリに入れない**（公開リポジトリのため）。担当は、場面の説明と 6.3 の数値、自分で撮った絵で話す。
- **動画**：打ち合いの 2 秒を連番で撮り、帯にまとめる（今までの方法）。

### 7.3 オーナーの実機確認の手順
1. URL を開く（縦切り専用の URL。旧 `prototype/ride/` は残す）。
2. `?stats` をつけて 1 分遊び、画面収録を送る（fps、画質の段、エラーが画面に出る）。
3. 5つだけ答える：(1) 最初の一目で安っぽいか、(2) いちばん綺麗な所、(3) いちばん安い所、(4) 弾きは押した瞬間に感じるか、(5) 10分で熱くなるか。
4. TestFlight 版（G2）が届いたら、同じ 5 つをもう一度。Safari 版との差だけ聞く。

## 8. リスク

| リスク | 大きさ | 手当て |
|---|---|---|
| 絵が通らない（原因 2・3 が AI の素材作りの限界） | **最大** | 1週目に素材の道を2通りずつ試す。通らなければ、人が作る素材（購入・依頼・オーナーの VRoid）へ切り替える判断を2週目の終わりにする |
| App Store へ行けない（60Hz、音、審査 4.2） | 大 | G2 を1週目に。落ちたら Godot。公開 URL はアプリ提出前に閉じる |
| 実機で重い（HDR＋後処理 5〜7 パス） | 大（未計測） | G1。後処理を半解像度で、画素比の梯子を残す。`WebGLRenderer＋EffectComposer` を控えに持つ |
| iOS の WebGPU の不具合 | 中 | 出荷の基準は WebGL2。WebGPU は試験の口だけ |
| three の版上げで壊れる（TSL は変化が速い） | 中 | 版を r187 に固定。同梱して配る |
| また「足し算」になる | 中 | LOOK 1人、CRITIC 分離、範囲を 10 秒に固定 |
| Godot へ移るとき二度手間 | 中 | 仕様（数値・順番）を docs に、素材を glTF に。シェーダーだけ書き直しで済むようにする |

## 9. オーナーに決めてほしいこと
1. この推奨（r187 で作り直し、関門つき、次点 Godot）で進めてよいか。
2. Windows PC はあるか。VRoid Studio や Unity を自分で触る気はあるか（人物の道が変わる）。
3. Apple Developer Program へ今登録してよいか（G2 に要る）。
4. 目標の場面を 5 つ（作品名と場面）。
5. Godot 4.7.2 を作業環境で動かして headless 撮影を試してよいか（次点の裏取り）。
6. 生成 3D／生成画像の外部サービスを使ってよいか（費用と権利）。

決まったら [01-decisions.md](01-decisions.md) に記録する。新しい絵の指針は、[49](49-art-bible.md)・[64](64-v002-vfx-color.md) を置き換える別文書にする。

## Sources
- three.js：[releases](https://github.com/mrdoob/three.js/releases)、[r183 RenderPipeline（二次）](https://app.cinevva.com/news/2026-03-18-threejs-r183-render-pipeline)、[WebGPU 後処理の手引き](https://threejs.org/manual/en/webgpu-postprocessing.html)、[forum r183 性能](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)、[forum r181 性能](https://discourse.threejs.org/t/webgpu-performance-issue/87939)、[three-vrm](https://github.com/pixiv/three-vrm)
- WebGPU／WebKit：[web.dev](https://web.dev/blog/webgpu-supported-major-browsers)、[Wikipedia](https://en.wikipedia.org/wiki/WebGPU)、[WebKit 301627](https://bugs.webkit.org/show_bug.cgi?id=301627)、[302711](https://bugs.webkit.org/show_bug.cgi?id=302711)、[300146](https://bugs.webkit.org/show_bug.cgi?id=300146)、[294338](https://bugs.webkit.org/show_bug.cgi?id=294338)、[272226](https://bugs.webkit.org/show_bug.cgi?id=272226)、[Apple Forums 773222](https://developer.apple.com/forums/thread/773222)、[770862](https://developer.apple.com/forums/thread/770862)
- 審査：[Apple Forums 835422](https://developer.apple.com/forums/thread/835422)、[823129](https://developer.apple.com/forums/thread/823129)
- Babylon.js：[9.0 の発表](https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0)
- Unity：[Build Automation と iOS](https://support.unity.com/hc/en-us/articles/32998687849108)、[コマンドラインのビルド](https://docs.unity3d.com/Manual/build-command-line.html)、[Web の対応ブラウザ](https://docs.unity3d.com/Manual/webgl-browsercompatibility.html)、[WebGPU の制限](https://docs.unity3d.com/Manual/WebGPU-limitations.html)、[モバイルで真っ黒](https://discussions.unity.com/t/webgpu-blackscreen-on-mobile/1540823)、[UTS](https://docs.unity3d.com/Packages/com.unity.toonshader@0.13/changelog/CHANGELOG.html)、[lilToon](https://github.com/lilxyzw/lilToon)、[原神風 URP](https://github.com/NoiRC256/URPSimpleGenshinShaders)
- Unreal：[iOS の開発要件](https://dev.epicgames.com/documentation/unreal-engine/ios-ipados-and-tvos-development-requirements-for-unreal-engine)
- Godot：[4.7](https://godotengine.org/releases/4.7/)、[Phoronix](https://phoronix.com/news/godot-4.7-released)、[renderers](https://docs.godotengine.org/en/4.7/tutorials/rendering/renderers.html)、[iOS 書き出し](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)、[GodotCon 2026](https://talks.godotengine.org/godotcon-ams-2026/talk/VGASKF/)、[codemagic-godot-pipeline](https://sabinayo.github.io/codemagic-godot-pipeline/workflows/ios-workflow.html)、[Codemagic TestFlight](https://docs.codemagic.io/yaml-publishing/app-store-connect/)、[Web の iOS 落ち 81024](https://forum.godotengine.org/t/webgl-context-loss-and-app-crash-in-godot-4-3-exported-web-on-ios-browsers/81024)、[114247](https://forum.godotengine.org/t/godot-4-4-1-html-exports-resets-crashes-when-playing-on-mobile-browsers/114247)、[headless と表示サーバー](https://forum.godotengine.org/t/can-godot-render-directly-to-frame-buffer-without-x-on-linux/55812)、[cel shader](https://godotshaders.com/shader/complete-cel-shader-for-godot-4/)、[顔の影](https://godotshaders.com/shader/anime-style-face-shader/)、[godot-mcp](https://github.com/coding-solo/godot-mcp)、[godot-ai](https://github.com/hi-godot/godot-ai)
- Bevy：[Meetup #13（二次）](https://news.lavx.hu/article/bevy-meetup-13-from-vfx-editors-to-ios-games-the-community-shows-its-growing-maturity)
- 新海作品：[CGWORLD 天気の子 撮影篇](https://cgworld.jp/interview/201910-tenkinoko03.html)、[同 02](https://cgworld.jp/interview/201910-tenkinoko02.html)、[CGWORLD すずめの戸締まり 撮影](https://cgworld.jp/article/202303-cgw294-szmcomp.html)、[Real Sound](https://realsound.jp/movie/2023/01/post-1228486_3.html)、[80.lv](https://80.lv/articles/how-to-make-water-shader-for-suzume-inspired-environment/)
- 素材：[生成 3D の比較（二次）](https://learn.rundiffusion.com/ai-3d-model-generators/)、[BOOTH の規約例](https://booth.pm/ja/items/8067126)
