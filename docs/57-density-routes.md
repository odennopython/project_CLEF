# 57. 「AI動画並みの密度」に届く道の探索（2026-11-29）

オーナーの指示：「実時間3Dでは出せない、で終わらせず、出す技術を探索する」。3つの道を調査担当（Fable）に並行で調べさせた。道B（実時間の絵画化シェーダー）の報告も届いた。

## 0. 調査の限界
- いずれも出典は**検索結果の抜粋（二次）**が中心。一次で本文確認できたのは AnimeGANv3 の GitHub ページのみ。**iPhone 実機の検証はゼロ**。MB・ms・枚数は出典付き以外すべて設計値。
- 見つからなかった物：Seedance／Dreamina の商用条項の原文、AI動画を実時間の遊びの背景に使った製品例、iPhone の Safari で様式変換ネットを動かした公開ベンチ。

## 1. 共通の洞察
- 参考動画の密度の正体は「**全画面が毎コマ描き直されている**」こと。操作できる部分を増やすほど、そこは描き直されなくなる。**密度と操作の自由は交換関係**で、どの案もその交換比を変えるだけ（道A）。
- 密度の大半は**背景美術の描き込み**で、オフラインで焼けば取れる。実行時にネットで毎フレーム描き直す必要はない（道C）。
- 実行時にしか出ないのは「コマごとの描き直しの揺らぎ」だけ。これは**焼いた絵を2〜3版持って12fpsで差し替える「ボイル」**でも近似できる。
- 手元の実験（2026-11-29）：実時間の絵画化処理は背景に効き、人物には逆効果だった。背景と人物は別の描き方にする。

## 2. 道A：AI生成の動画・画像を素材にする（出典は二次）
| 案 | 見た目 | 主な危険（iOS） | 素材量（設計値） | 判定 |
|---|---|---|---|---|
| A1 生成ループ動画を背景に | 参考に最も近い | VideoTexture は転送が律速になった報告（WebKit 216250 ほか）。ループの継ぎ目の点滅（Mux、WebKit 225136）。同時再生は2本まで。前進する画は継ぎ目を隠す工夫が要る。カメラ固定。単独HTML方針と衝突 | 15〜30MB | 試作で判定 |
| **A2 生成画を貼った箱＋遠景の板** | 近景の建物は絵、遠景は描いた絵。「ローポリに見える」を直接つぶす | テクスチャのメモリ（4096角RGBAは約67MB）。2048角を数枚に | 5〜12MB | **推し（順位2）** |
| **A3 決めの瞬間だけ生成クリップ** | とどめ・完璧な弾きで1〜3秒の全画面アニメ。Persona 5 の総攻撃が先例 | 再生開始の遅延。静止画を先に出す。頻発する弾きには使わない | 4〜8MB | **推し（順位1）、危険が最小** |
| A4 生成コマのスプライト人物 | 人物も本物の描き直しの絵。動詞が少ない（滑走・斬る・弾く・被弾・ダッシュ）、レール型、固定角で向いている | **透過動画は WebGL で透けない報告**（アトラスを使う）。全コマでの人物の一貫性は保証されない | 5〜10MB | 順位3 |
- **Gaussian splat は不採用**（iPhone 15 Pro で30〜40fps の報告、r128 と合わない）。深度推定からのメッシュ化は、遠景の小さな視差だけ。
- **規約（要原文確認）**：Midjourney は有料プランで商用可（Niji 固有の規定は見つからず）。**Seedance／Dreamina は有料プランで商用可という記述を公式の原文では確認できていない**。製品に入れる前に、使う経路の規約の原文を読むこと。
- 素材の作り方：人物は多角度の設定画を1枚固定して毎回添付。背景は最終フレームを次の開始に渡して連鎖。カメラ・人物の角度・背景色（切り抜き用の単色）は生成時に決め打ち（後から救えない）。

## 3. 道C：端末内ニューラル画風変換（出典は二次）
- **毎フレーム全画面をネットで描き直すのは、2026年の iPhone ブラウザでは本命にならない**。拡散系は不可に近い（M3 Ultra でも 512² で 22.7fps）。クラウド配信は遅延・費用・静的ホスティング方針の3点で不採用（リプレイの清書だけ将来の候補）。
- **WebGPU は iOS 26 以降の Safari で既定有効**。iOS 18 以下には WebGL のフォールバックが要る。WebKit の不具合報告（メモリ漏れ、ONNX Runtime の失敗）あり。WebNN は Safari 未対応で、**ブラウザから Neural Engine は使えない**。
- 小さな CNN（0.4M パラメータ、256×144）の試算：ブラウザで約 20〜25ms（裏付けの弱い桁の見積もり）。60fps には入らず、**12〜15fps の非同期更新＋再投影で補間**なら可。
- 公開モデル（AnimeGAN 系）は実写→アニメ用で非商用。**自前で学習する**必要がある。
- **C-1 オフライン焼き＋投影（最有力）**：コース沿いのキー視点で3Dをレンダー → オーナーの道具で様式化 → その視点から幾何に投影して貼る。実行時コストはテクスチャ参照だけ。r128／WebGL で今日できる。課題：視点間の継ぎ目と穴、容量（区画ごとに2K×1〜2枚）、[54](54-anime-render-plan.md) R3「細部テクスチャ無しの色面」方針を改める決定。**背景については「実時間3Dでは筆致まで再現できない」を撤回できる**。

## 3b. 道B：実時間の絵画調レンダリング（出典は二次、本文は未読。iPhone 実機コストは未計測）
- **結論**：「後処理フィルタで絵にする」は主役にならない。見つかった商業例は、絵画感を**アセット側（物体に貼り付いた手描きテクスチャ・筆致マスク）**に置き、後処理は線と粒に使う。**Kuwahara は平塗りの入力にはほとんど効かない**。全画面の異方性 Kuwahara は約100フェッチ／画素で実行時は不採用（起動時に一度だけ焼く用途のみ）。
- 正しい形は**「物体空間に絵具を置く（筆むら・焼いた絵の空）＋画面空間は縁と線だけ触る」**。差が残るのは「小物の量」で、これは描画技法でなく場面の作り込みの問題。
- **採用する技法（優先順）**：
  1. **S1 物体空間の筆むら**：三方向投影の筆致テクスチャで色面の明度を ±5% 揺らす（[51](51-gap-vs-aaa.md) の摩耗テクスチャの方式を流用）。シャワードア無し。
  2. **S2 描いた空と雲**：起動時にキャンバスで描き、Kuwahara を一度だけ掛けて焼く。雲の板2〜3層で視差。広角・低位置では画面の3〜5割が空。
  3. **S3 墨線**：背景は**アルファチャンネルに墨線IDを書き**（r128 は MRT が無いので 8bit のアルファを使う）、合成パスで Roberts の対角差。人物は背面法。
  4. **S4 縁の揺れ**：UV をノイズでずらし、**8〜12fps で段階的に切り替える（ボイル）**。参考動画の「線の揺れ」を安く真似る。
  5. **S5 ソフト・ポスタライズ**（材質の光のランプ側に）、S7 紙の粒（振幅3%以下）。ACES・被写界深度・月の光の筋は外す。
  6. **S6 背景だけの簡易 Kuwahara**（1/4解像度）は条件付き。200px では効かない見込みで、PoC で切替比較して捨てるか決める。
- **パスは今より減らす**：現行は最大約10パス → 提案は「場面（MSAA、アルファにID）→（任意）1/4解像度3パス→合成1パス」。
- **危険**：アルファIDとMSAA解決で縁のIDが混ざる／r128 の MSAA 描画先で深度テクスチャが取れるか未確認（PoC は ID だけで成立させる）／画面固定のノイズによるシャワードア／電線の線検出の点滅（電線は[54](54-anime-render-plan.md) R3 のリボン）／**「ローポリに線を足しただけ」に見える**のが最大の危険（防ぐのは S1・S2 と小物の量）。
- **受け入れ検査**：T-A 幅200pxの縮小比較（切替ごとの一覧も作り、どの切替が見分けられるか記録）、T-B 縁の量・色面内の局所分散・グレースケール2階調、T-C 横流しの動画で背景のむらが建物に貼り付く、T-D iPhone 実機で55fps以上・95パーセンタイル20ms未満・5分連続。**全部入れても T-A で見抜かれるなら、原因は描画でなく場面の中身**。
- 読める実装：pmndrs/postprocessing の Kuwahara、mayacoda/pencil-lines、OmarShehata/webgl-outlines、three.js 同梱の SobelOperatorShader。
- Sources：[Kyprianidis 2009](https://diglib.eg.org/handle/10.2312/CGF.v28i7pp1955-1963)、[Heckel: Painterly Shaders](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders)、[Codrops Susurrus](https://tympanus.net/codrops/2026/04/24/susurrus-crafting-a-cozy-watercolor-world-with-three-js-and-shaders/)、[Omar Shehata surface ID](https://omar-shehata.medium.com/better-outline-rendering-using-surface-ids-with-webgl-e13cdab1fd94)、[Meier 1996](https://www.cs.princeton.edu/courses/archive/fall00/cs597b/papers/meier96.pdf)、[80.lv Hi-Fi Rush](https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style)

## 4. 暫定の推奨構成（道Bの報告を待って確定）
**背景＝物体空間の筆むら＋焼いた空（道B の S1・S2）を土台に、オーナーが生成した絵を幾何へ投影して密度を足す（C-1／A2）。人物＝実時間のセル塗り＋輪郭線（T1〜T5、人物は絵画化しない）。線・縁の揺れ＝合成パス1つ（S3・S4）。決め＝生成クリップ（A3）。** 背景の揺らぎは焼いた絵の2〜3版を12fpsで差し替える。実行時ネット（C-2）と動画背景（A1）、スプライト人物（A4）は、実機の検証で白黒を付ける。

## 5. 1日の検証（案）
**オーナー（生成）**：直線の住宅街のキー視点の絵、背景の動画（8〜10秒×2本、連鎖）、とどめの2秒クリップ、建物正面と路面の静止画各2枚。人物の設定画1枚。
**実装（私）**：幾何への貼り込み、人物の実時間トゥーン、決めのクリップへの切り替え、2×2の比較（動画背景／貼り込み背景 × 3D人物／スプライト人物）。
**判定**：実機 fps、継ぎ目の240fps撮影、入力からクリップまでの遅延、足元の滑り、オーナーの目で参考に近い順に並べる。

## Sources（二次中心）
- 道A：[WebKit 216250](https://bugs.webkit.org/show_bug.cgi?id=216250)、[Mux ループ](https://mux.com/blog/mobile-safari-hls-bug-with-short-form-looping-videos)、[WebKit 216354 HEVCアルファ](https://bugs.webkit.org/show_bug.cgi?id=216354)、[Depth Anything V2](https://github.com/DepthAnything/Depth-Anything-V2)、[Midjourney ToS](https://docs.midjourney.com/docs/terms-of-service)、[Dreamina ToS](https://dreamina.capcut.com/clause/dreamina-terms-of-service)、[Persona 5 総攻撃](https://megatenwiki.com/wiki/All-Out_Attack)
- 道C：[AnimeGANv3](https://github.com/TachibanaYoshino/AnimeGANv3)（一次）、[Safari 26 release notes](https://developer.apple.com/documentation/safari-release-notes/safari-26-release-notes.md)、[WebKit 302711](https://bugs.webkit.org/show_bug.cgi?id=302711)、[ReCoNet](https://arxiv.org/pdf/1807.01197)、[G-buffer誘導NST](https://eprints.whiterose.ac.uk/209827/)、[SceneTex](https://arxiv.org/pdf/2311.17261)、[StreamDiffusion](https://arxiv.org/html/2312.12491v2)
