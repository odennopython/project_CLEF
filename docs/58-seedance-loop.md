# 58. Seedance を使った「目標作り」と素材作りの手順（2026-11-29）

オーナーの指示：「Seedance は検索できるのだから、参考にしているクリエイターをすごく参考にしてよ」。

## 0. 分かったことと、分からなかったこと
- **keshi（keshi_aiart）本人の作り方（プロンプト・工程）は、検索では見つからなかった。** 確かなのは、投稿のタグに「Seedance2.5」とあり、別の場所では Niji journey・Midjourney・Grok・Vidu/Seedance2.0 が道具として挙がっていること（YouTube チャンネルの自己紹介、検索抜粋）まで。**私は keshi の動画を見ていない**。
- Seedance 2.5 の仕様は、第三者サイトの要約で、**資料ごとに食い違う**（参照数の上限、解像度、長さ）。ByteDance の公式文書は未確認。以下は「試すときの手がかり」であって、保証ではない。

## 1. 手がかり（第三者の要約、未検証）
- 参照画像・参照動画・参照音声を受け取り、**参照動画からカメラの動きと間（ペース）を再現できる**とされる。複数ショットの連続を一度に作る機能も挙がる。一度の生成は最大30秒前後とする資料が多い。
- アニメ調の定石（プロンプトの型）：
  - 型として挙がる語：「2D アニメ」「高コントラストの線」「フラットなセル塗り」「離散的なキーフレームの動き」。
  - 否定語として挙がる語：「3D CGI」「滑らかな陰影」「モーションブラー」「写実」「補間フレーム」。
  - **「シネマティックな照明」「体積光」と書くと、滑らかな階調が計算されセル塗りが壊れる**という主張がある（ベンダーの説明、未検証）。
- スケボーの定石：ローアングルの並走、車輪のそばを流す、板がレンズの真上を飛ぶ極端なローアングル、狭い路地を抜ける広角の追従。「接触点（踏み込み→接触→力の伝達→着地）を具体的に書く」と、動きが破綻しにくいという助言。
- 猫：毛色・性格・場所・主な動作を1つ・カメラの動きを1つ、と絞って書くとよい、という助言。

## 2. 私たちの手順：参照動画→生成→測る→組み込む
**目的**：参考クリップに近い「目標の絵」を、私たちの場面から作り出し、(a) 見た目の目標、(b) 背景・決めの素材（[57](57-density-routes.md) の A2・A3・C-1）、(c) 動きの実測（カットの間隔・コマの保持）の3つに使う。

1. **私が**：プロトタイプ（`prototype/ride/`）を6秒・12fpsの参照動画に書き出す（済：`ride_ref.mp4`、チャットに送付）。場面の構図（広角・ローアングル・電線）が入っている。
2. **オーナーが**：Seedance に、(a) この動画を参照動画（カメラと間）、(b) 人物の設定画1枚を参照画像、(c) 下のプロンプトで入れて生成する。数本、設定を変えて。
3. **オーナーが**：生成された動画（mp4）か、動きの変わり目のスクショ10枚前後を、このセッションに返す。（**他の方の動画は公開リポジトリに置かない**）
4. **私が**：コマを取り出して測る：カットの間隔、カメラの動きの量、**コマの保持（2コマ打ちか3コマ打ちか）**、軌跡が出るコマの前後。結果で [54](54-anime-render-plan.md) の動きの設計値（保持12fps／8fpsなど）を実測値に置き換える。
5. **私が**：良い1枚・1本を、背景の貼り込み（A2）や決めのクリップ（A3）として組み込める形に整える。

## 3. プロンプトの叩き台（英語。Seedance は英語が定石とされるため。そのまま使わず調整してよい）
**場面（参照動画を渡す版）**
> Using the reference video for camera path and pacing. 2D anime animation, flat cel shading, high-contrast ink lineart, discrete keyframe animation (animated on twos). A teenager rides a skateboard down a narrow Japanese residential street on a clear summer afternoon, holding a katana low behind the back. Ultra wide lens, low camera near the asphalt, slight dutch tilt, strong one-point perspective with power lines converging. A black cat trots at the edge of the frame. Hand-drawn effects animation: a multicolor swoosh trail follows the board. Hard-edged building cast shadows. No 3D CGI, no smooth shading, no motion blur, no photorealism, no interpolated frames.

**決めの1カット（A3 用、2〜3秒）**
> Two seconds. Extreme low angle as a rival skater passes the camera at speed; the katana flashes once, a single white impact frame, then a held pose for three frames, ink speed lines radiating from the center. Flat cel shading, bold outlines, no gradients.

**背景だけ（A2 用、人物なし、単色の空）**
> Empty Japanese residential street, front-facing building facade, flat cel colors with painterly brush texture, hard cast shadows across the asphalt, power lines. No people, no cars, locked camera, no motion blur.

**メモ**：「cinematic lighting」「volumetric」「bokeh」は入れない（上の主張の確認として、入れた版と入れない版を1本ずつ作って比べるとよい）。

## 4. 規約と費用（要確認）
- **Seedance／Dreamina の商用条項は、公式の原文で確認できていない**（[57](57-density-routes.md)）。製品に入れる前に、使う経路の規約の原文を読むこと。試作・目標作りに使う分は止まらない。
- **私が API で直接生成する道**：Seedance を API（BytePlus ModelArk、fal など）で呼べる経路があるが、(1) このセッションのネットワークの許可（ホストの追加）、(2) API キー（セキュアなフォームで、オーナーが入力）、(3) 費用の承認、が要る。オーナーが望めば、手順を提示して許可を求める。望まなければ、上の「オーナーが生成→返す」の手順で足りる。

## Sources（すべて第三者の要約。公式文書は未確認）
- [Seedance 2.5 完全ガイド（apiframe）](https://apiframe.ai/guides/seedance-2-5-guide)、[Seedance 2.5 レビュー（cloudzat）](https://cloudzat.com/seedance-2-5-review/)、[fal: Seedance 2.5 プロンプトガイド](https://fal.ai/learn/devs/seedance-2-5-prompting-guide)
- [Atlas Cloud: Seedance 2.5 アニメプロンプトと様式制御](https://www.atlascloud.ai/blog/guides/seedance-2.5-anime-prompts-style-control)、[Magnific: Seedance 2.5 アニメーションプロンプト](https://www.magnific.com/blog/seedance-2-5-animation-prompts/)
- [YouMind: アニメ スケボー（Seedance 2.0）](https://youmind.com/video-prompts/anime-skateboarding-coming-of-age-6659)、[goenhance: 80s OVA Skate Run](https://www.goenhance.ai/prompts/video-prompts/80s-ova-skate-run-storyboard)、[mkanime: AI 猫動画](https://mkanime.ai/use-cases/ai-cat-video-generator)
