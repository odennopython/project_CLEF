# 75　天空の都市（分業の約束）

## 0. オーナーの言葉（12/29）

「条件をみたしたら行ける天空の都市（かなり広い）も実装して欲しい。ボス、各種モダリティもね。アノールロンドをイメージしているけどかなり広大な天空の神の都市をイメーじしている」
「天空都市の（条件をクリアして解放する広大な新しいステージ。地図では一番上部くらいに位置する）を早く作って欲しい。広いが建物も多く、神の国アノールロンドを参考に神神しいステージにして欲しいんだ」

合わせて：「AAAタイトルを目指してステージの作り込み、「操作感」を極限まで改善、敵・ステージ・構造物・防具・武器・盾のモダリティ、冒険体験のモダリティ、オープンワールドのインセンティブ」「遠距離武器もゲームバランスを崩さない程度もう少し実装、リーチ長いやつとか」

- 参考にするのは「夕の光に照らされた、巨大で荘厳な神の都」という体験だけ。**他の作品の建物の配置・敵・ボス・名前・セリフは写さない。**
- 細部は任されている。題名以外は判断を仰がず、自分で決めて docs に書く。

## 1. 分担

| 係 | 枝 | 持ち場（ここ以外のファイルは作らない・変えない） |
|---|---|---|
| 都市 | `claude/tenkuu` | `choso/dev/js/tenkuu/`（`kami*.js` を除く）、`choso/dev/katachi/tenkuu/`、`choso/dev/shisan/assets/tenkuu/`、`choso/docs/76-tenkuu-machi.md` |
| 神々 | `claude/tenkuu-kami` | `choso/dev/js/tenkuu/kami*.js`、`choso/dev/katachi/kami/`、`choso/dev/shisan/assets/kami/`、`choso/docs/77-tenkuu-kami.md` |
| ムービー | `claude/movie` | `choso/dev/js/movie/`、`choso/dev/katachi/movie/`、`choso/dev/shisan/assets/movie/`、`choso/docs/78-movie.md` |
| 兵と具足 | `claude/gusoku` | `choso/dev/js/yoroi.js`・`heishu.js`、`choso/dev/katachi/yoroi*.py`・`choso/dev/katachi/gusoku/`、`choso/dev/shisan/assets/yoroi/`、`choso/docs/80-gusoku.md` |
| 場面と盾・武器 | `claude/bamen` | `choso/dev/js/kurashi.js`・`fuyashi.js`・`kibutsu.js`、`choso/dev/katachi/{kr_s,kurashi_*,fuyashi_def,fu_*,buki2*,icon2}*`・`choso/dev/katachi/bamen/`、`choso/dev/shisan/assets/arsenal/`、`choso/docs/81-bamen.md` |
| 統合 | `claude/new-game` | 残り全部。公開（project_soul）は統合の係だけがする |

本体（`game.js`・`world.js` など）に手を入れたい時は、直接書き換えず、自分の持ち場の `tsunagi.md` に「どのファイルの・どの行の・何を・何に」を短く書く。手元で試すための当て布は `katachi/<自分>/ateru.py`（決まった文字列の置き換え。見つからなければ止まる）にして残す。統合の係がそれを本体に入れる。

## 2. 都市と神々の間の約束（先に決めておく名）

- 敵：`tk_monban` 大きな門番、`tk_yumi` 長弓の射手、`tk_mai` 舞い手、`tk_hane` 翼で飛ぶ者、`tk_ishi` 動き出す石像、`tk_inori` 祈り手（光を撃つ）、`tk_shishi` 四つ足の番獣、`tk_kyojin` 巨人
- 主：`boss_tk_mon`（門の主）、`boss_tk_shoku`（中ほどの主）、`boss_tk_kami`（都の神。最後）
- 拾う物の番号は `tk_` で始める。武器・盾・防具の名は神々の係が決め、77 に「番号・名・置いてほしい場所」を書く。都市の係はそれを宝箱と敵の落とし物に置く。
- 敵の置き方は、ほかの土地の `W.sites` と同じ形（`{ id, kind, x, z, r, level, region, foes:[{k,x,z,a,role}], items, ... }`）。区域は `tenkuu`。

## 3. 初めに決めた形（変えるなら理由を 76 に書く）

- **場所**：地図のいちばん上。いまの大地は ±2560m なので、その北の上空。地上から見上げて、いつでも見える（遠景の影と光。行きたくさせる物として、始まりの浜からも分かる）。
- **開く条件**：六つの土地の巨像の頂（`kyozou.js`。登れて、もう在る）すべてに立つ事。一体ごとに、空の都へ一筋の光が灯る。六つ目で道が降りる。いくつ済んだかは、地図と空の両方で分かる。確認用の印（`KAKUNIN`）が立っている間は、初めから行ける。
- **広さ**：歩ける所の端から端まで 1.2km 以上。区を五つ以上（例：門前の大橋、参道と市、書庫、水の庭、王墓、大聖堂）。区ごとに、建物の形・床・光・敵・仕掛けを変える。立てる塔・中へ入れる建物・近道・見晴らしを区ごとに持つ。鐘は四つ以上。
- **神々しさ**：低い金の日、白い石と金、長い影、雲海、桁違いの大きさ（階段も扉も神の寸法）、鳴り続けない静けさ。
- **冒険の種類**：大橋を渡る、塔の外を登る、帆で区の間を飛ぶ、動く橋や昇降機、光の仕掛け、隠し部屋、追われる場面。ほかの土地に無い物を三つ以上。

## 4. 守る事

- iPhone の Safari で動く。頁は記憶が足りないと落ちる（これまでの一番の苦情）。都の資産は都へ行く時だけ読み、着いたら地上の重い物を手放す。都の追加の資産は合計 25MB 以内、同時に使う絵の記憶は地上の土地を超えない。
- 一歩の計算と描く数は、地上の拠点の 1.25倍以内。
- 近さで決まる公平さ（溜め .38秒以上、大技の予告 .8秒以上、後の隙 .35秒以上）は `docs/74` と同じ。
- 文は `docs/43`・`docs/69` の決まり（AI らしい言い回しを使わない、体言止め、見える物だけ）。
- 資産は自作か CC0 だけ。出どころを `kenri` に書く。

## 5. 組み立てと試し

`bash choso/dev/kumi.sh <project_soul の写し> <出力>` で、いまの形が一つも違わず組み上がる（`https://github.com/odennopython/project_soul` を `--depth 1` で取る）。撮影と検査の道具は `choso/dev/dougu/`、形を作る道具は `choso/dev/katachi/`（中の道は作った時のままなので、直して使う）。頁を描かずに計算だけ動かすには `window.KARA=1`。撮る前に `__g.R.chou.ok=0`。
