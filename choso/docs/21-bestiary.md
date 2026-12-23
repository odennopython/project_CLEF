# 21 図鑑と主の作り方（2026-12-23）

**この文書の数はその日の写し。正しい数は `python3 tools/check_bestiary.py` が出す。紙の上の数と、動く数を混ぜない。**

## 担当表（重ならないための約束。2026-12-23）
図鑑班＝獣・異形・群れ・連れ（二人組）・乗り手。**敵と戦闘班＝人型（と、人型の解き方で動く大男、棺担ぎ）。** ただし状態が「図鑑班」の人型と `ashi_doro` は図鑑班（`creatures_jobs.js`。2026-12-23 ディレクター判断）。 置かれた体数の多い順に作る。体が出来ていない種類は「紙」のまま。色違いの代用品は置かない。
`tools/foes/<id>.py`＝体、`js/moves_foes.js`＝動き、`js/foes.js`＝頭。状態：**動く**＝頭と動きが検査を通り体が代用品、**候補**＝体も実物比の人体から作り直して焼いた（審査待ち）、**紙**＝まだ無い。

| 置かれた数 | id | 名 | 状態 |
|---|---|---|---|
| 128 | `archer` | 綱渡しの射手 | 候補 |
| 85 | `diver` | 泥海士 | 候補 |
| 39 | `knight` | 堰板持ち | 候補 |
| 35 | `ringer` | 霧鐘の子 | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 31 | `mourner` | 弔い女 | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 29 | `ashi_tsubo` | 壺かぶり | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 28 | `reedknight` | 葦刈り | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 23 | `netter` | 投網打ち | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 23 | `hammerer` | 鎚打ち | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 21 | `ashghoul` | 灰掻き | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 19 | `icehusk` | 順番待ち | 候補 |
| 19 | `ama` | 素潜り女 | **図鑑班**が仕上げ中（`js/creatures_jobs.js`） |
| 18 | `nagare` | 流され | 候補 |
| 16 | `saltstatue` | 塩の立像 | 候補 |
| 16 | `laundress` | 洗い女 | 候補 |
| 15 | `bearer` | 棺担ぎ | 紙 |
| 15 | `taxman` | 秤の徴収人 | 紙 |
| 15 | `kuro_futamochi` | 炉蓋持ち | 紙 |
| 13 | `hunter` | 霧の聞き手 | 紙 |
| 13 | `founder` | 炉守の親方 | 紙 |
| 13 | `harpooner` | 銛打ち | 紙 |
| 12 | `monk` | 潮読み | 候補 |
| 12 | `noble` | 検め人 | 紙 |
| 11 | `giant` | 石負い | 候補 |
| 10 | `beggar` | 石段の物乞い | 紙 |
| 10 | `rigger` | 縄渡り | 紙 |
| 10 | `kuro_hinawa` | 導火持ち | 紙 |
| 10 | `kusari` | 鎖曳き | 紙 |
| 9 | `stilt` | 葦渡り | 紙 |
| 9 | `obsidian` | 鏡磨き | 紙 |
| 8 | `rakeman` | 塩掻き | 紙 |
| 8 | `bellowsman` | 鞴男 | 紙 |
| 8 | `captain` | 凍え船頭 | 紙 |
| 7 | `bellback` | 鐘担ぎ | 紙 |
| 7 | `ashi_sao` | 竿渡し | 紙 |
| 7 | `kuro_warekane` | 歩き鐘 | 紙 |
| 4 | `widow` | 塩の寡婦 | 紙 |
| 4 | `drummer` | 太鼓の子 | 紙 |
| 3 | `dryman` | 干からび | 紙 |
| 3 | `tsuribi` | 灯釣り | 紙 |
| 1 | `divingman` | 潜水鐘の男 | 紙 |
| 1 | `coralknight` | 珊瑚の待ち人 | 紙 |

### 図鑑班が着手した id（獣・群れ・異形・根付き・主。人型は触らない）
人型のうち `ringer mourner ashi_tsubo ashi_doro reedknight netter hammerer ashghoul ama` の9種だけは図鑑班（2026-12-23 の決め）。`tools/foes/` にある ringer・mourner・ashi_tsubo の彫りからは、頭の斜め巻き、壺の藁の肩当て、名を書いた欠片を採った。
着手済み（コードと彫り）：`crabhelm`40 `bonegull`33 `ashi_kawauso`21 `frostwolf`20 `lanternhound`15 `emberbird`14 `frostflea`14 `holeseal`13 `cindergoat`12 `potocto`12 `leechrope`11 `cagebird`11 `kani`11 `chamberknight`11 `iciclebat`11 `fogtoad`10 `cinderfly`10 `cliffeater`10 `sumi`10 `gutterbeast`9。
次（置かれた数の順）：`reedhands` `lurelight` `kuro_katawaku` `glasswing` `slagblob` `tubeworm` `chainworm` `snowdrift` 各9 → `waterrunner` `heron` `sandfin` `same` `belljelly` `panfrog` 各8 → 7以下。

## 考え方
- 敵は「配役」ではなく**仕事**から作る。海に葬る人々の、まだ続いている仕事（舟を解く、澪を打つ、潮を読む、棺を運ぶ）と、その傍で生きる物。`docs/22` §6 の18〜20 による。騎士・司教・処刑人・巨人などの語は検査が弾く。
- 図鑑は一覧ではなく**つながり**。すべての敵に「誰も見ていない時に何をしているか」「誰と関わるか」「潮で何が変わるか」がある。
- 一種ごとに**問い**が一つ。体×役×問いが同じ敵、体×問い×決め技が同じ主は作らない。

## 置き場
| 物 | 場所 |
|---|---|
| 敵の図鑑（正） | `design/bestiary.json`。元は `tools/beasts/zukan/*.txt`、書き出しは `python3 tools/beasts/zukan/gen.py`（地方班の `native_foes` も、書式が揃っていれば取り込む） |
| 主の約束と書式 | `design/bosses/_system.json` |
| 主の審査 | `design/bosses/_review.json`（元は `tools/beasts/zukan/review.py`） |
| 検査 | `tools/check_bestiary.py`（`--warn` で注意も、`--json 出力` で機械用） |
| 彫る・焼く | `tools/bake_creatures.py 名前… [--draft]`、彫り方は `tools/beasts/*.py`。焼くのは必ず `tools/beasts/bench/bake.sh` で（順番待ち込み） |
| まとめて試す | `tools/beasts/bench/round.sh 名前 "彫る種類…" 列 幅 高 '[…]'`。一回の順番で、下彫り→**空回し**（全部の動き・頭・受けを通し、技ごとに「選ぶ間合いに立つ相手へ当たるか、いつ当たるか」と足の滑りを出す）→撮影 |
| 本焼き | `tools/beasts/bench/bakeall.sh 名前…`（一種ずつ順番待ち。結果は `build/bake.log`） |
| 出ない敵を数える | `python3 tools/beasts/zukan/placed.py --n 60`、`--log 一言` で `placed.log` に減り方を残す |
| 撮る | `tools/beasts/bench/look.sh sheet 名前 列 幅 高 '[…]'`、動かして測るのは `look.sh sim` |
| 体の解き方 | `game/js/rigs/*.js` |
| 動き | `game/js/moves_creatures.js`（人の仕事は `moves_jobs.js`、獣は `moves_beasts.js`。取り込みは moves_creatures.js から） |
| 頭と登録 | `game/js/creatures.js`、`creatures_jobs.js`、`creatures_beasts.js`（後の二つは creatures.js が取り込む。game.js が読むのは creatures.js だけ。`register` `FOES` `update` `clear`。foes.js と同じ口） |

## 体の型と、その解き方
| 型 | 解き方 | ここが固有 |
|---|---|---|
| 節足 | `rigs/crab.js` | 脚ごとに足場を世界へ留める（滑り0）。横へも前へも同じ式で歩く。節は一つずつ固い殻 |
| 多腕・二人・巨体・根付き | `rigs/limbs.js` | 手足の数は自由。腕は「床から離す重み」で脚から武器に変わる。後ろ向きの腕も書ける |
| 蛇・鰻 | `rigs/chain.js` | 頭が通った道を体がたどる。うねりは道の側に書くので横滑りしない |
| 羽 | `rigs/wings.js` | 風切羽の束が腕と別に向きを持つ。畳む・干す・羽ばたく・滑るが一つの式 |
| 四つ足 | `rigs/quads.js` | 指を世界に留め、中足が遅れて起きる。遅い時は対角、速い時は前後の組で跳び、背骨が撓む |
| 多腕 | `rigs/tents.js` | 腕は根もとから的まで曲線で伸び、余った長さは先で巻く。立つ腕の先は吸い付いて留まる |
| 下がる体・蝙蝠 | `rigs/hang.js` | 縄は重さで垂れ、先だけが意志を持つ。蝙蝠は逆さから身を返して飛ぶ |
| 粉 | `rigs/motes.js` | 素材なし。一粒ずつが行き先を持ち、雲・線・輪・足跡・取り付きの形を混ぜる |
| 柔らかい体 | `rigs/soft.js` | 前が細れば後ろが太る。潮で膨れる |
| 群れ | `rigs/flock.js` | 一匹ずつ行き先を持つ。残りの体力が数で見える |
| 乗る者 | `rigs/rider.js` | 馬（`quad.js`）と乗り手を鞍で結ぶ |

共有してよいのは解き方と材の写真だけ。輪郭・動き・問いは一種ごとに書く。

## 一体を作る順
1. 図鑑の文から影の形を決める。
2. `tools/beasts/` に彫る。別々に動く物は `sub()` で層を分ける（くっつけて彫ると、動いた時に面が伸びる）。人の体は `limb()` `trunk()`（Blender Studio Human Base Meshes、CC0）から起こす。
3. `--draft` で焼き、顔0.8m・手足0.6m・全身2m・背面、逆光・順光・日陰で撮って直す。
4. `moves_creatures.js` に動きを書く。初手0.80秒以上、追尾の終わりは判定の0.20秒以上前、隙は0.65秒（威力36以上は1.0秒）以上。
5. `creatures.js` に `def('id', {make, ai})` を足し、図鑑の問いを**規則として**入れる（例：塩負い蟹は満ち潮で塩が溶ける）。
6. 本番の大きさで焼き、検査を通す。状態は `candidate`。`ready` は審査役だけが付ける。

## 分かっている限界
- 主のほとんどは紙の上にしか無い。数は検査が出す。
- 人が遊んで確かめた物は一つも無い。公平さは数字だけで見ている。
- iPhone の実機で一度も測っていない。体の絵は 2048 の色と法線、1024 の質感で、圧縮（`texpack`）をまだ通していない。
- 音は既存の音を借りている。図鑑の「音の署名」は書いただけで、鳴っていない物が多い。

## つなぎ方（ディレクターが 2026-12-23 に接続済み）
`game.js` が読むのは `creatures.js` だけ。`register`（素材はまだ読まない）、`place()` の手前で `FOES[k].load()`、`hurtFoe` の先頭で `f.onHit`、`clear`。種類を足しても `game.js` は触らなくてよい。`f.onHit` は `{dm, ps, blocked, broke}` を返す。


## 六つの地の大きな主：何を読めば勝てるか（2026-12-23 夜）

頭は `game/js/lords.js`、動きは `game/js/moves_lords.js`、検査は `tools/check_lords.mjs`。体はまだ代わりの物（手持ちの体を大きくした物）。白塩のハルヴァンだけは前からの体と頭（`foes.js` の `boss_salt`）。

| 地 | 主 | 読む物 | 崩れる条件 | 後半で変わること |
|---|---|---|---|---|
| 葦 | 聴き女 オルス | 最後に鳴った所（走る・斬る・転がりの蹴り出し） | 鳴らして、静かに離れる → 手が床に食い込む 3.0秒 | 一つ前に鳴った所も続けて叩く |
| 葦 | 渡し守 ヤソ | 櫂が床を突く数（1 突き／2 払い／3 大波） | 大波を避ける → 櫂が抜けない 2.6秒 | 拍の間が揺れる |
| 王都 | 水鏡の縁を守る二人 | 足もとの水の輪（本物だけ） | 本物を四度斬る → 影が崩れ、膝をつく | 影の色が本物と同じになる |
| 黒砂 | 炉の乳母 カグラ | 体の赤み | 火を投げさせて冷ます → 崩れる 3.3秒。炉へ戻る間も斬り時 | 火が三つに増える |
| 裂け目 | 底荷の番 ウロ | 突進の線と、立った石の位置 | 石を間に挟んで突進を誘う → 倒れる 3秒 | 立つ石が三つに増える |
| 霜 | 帰らぬ船長 シグレ | 鳴る灯のある方 | 斬り上げを避ける → 刃が氷に食い込む 2.1秒 | 鳴らない偽の灯が混じる |

守る約束：崩れるのは、避けた時だけ（当たった技は床や氷まで届かない）。始まりに一言だけ、読む物を画面に出す。

## 群れの要（`game/js/mure.js`）

人の敵が三人以上、14m の内に居れば、本体が一人を要に選ぶ。置き場で決めたい時は `kaname: 'kane' | 'sashizu' | 'yumi'` を付ける。`tools/deai.py` の「幟の組」「鐘の番」「狙う者」はこれを使う。

| 要 | 印 | 生きている間 | 倒れると |
|---|---|---|---|
| 鐘の者 | 腰の手鐘と灯 | 気づくと手鐘を三つ振り、近い七人を起こす。振り終える前に倒せば、誰も起きない | 戦っている近い二人が膝を崩し、ほかは離れる。戻っても一人ずつしか攻めない |
| 指図の者 | 背の幟 | 7〜11秒ごとに、囲む二人を続けて攻めさせる | 同じ |
| 射手 | 弓 | 高い所から狙う | 同じ |

- 背から静かに（歩いて）寄れば、触れるほどまで気づかれない。気づかれずに背から斬れば深く入る
- 刃で石を打つと、一人だけが確かめに来る
- 落ちながらの斬りは、主のほかの全種類が膝を崩す（盾も破る）

## 名のある住人

殻が割れて人の顔が出るまでは、体力が半分より下へ減らない（葬る機会に会う前に、斬り急いで終わらないように）。機械の遊び手が父を4秒で倒し、体力700でも13秒で葬ってしまったため、体力を上げた（父 250→1300、井戸の母 230→1100、漁師の妻 170→560、棺屋 230→760、鍵の男 190→640）。人が遊んでの長さは未確認。
