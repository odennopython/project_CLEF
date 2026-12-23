# 制作チームの約束

オーナーの目標：**エルデンリングを超える**。映像・動き・音・触覚・言葉・量のどの項目からも逃げない。目標を下げるのはオーナーだけ（`docs/14-parity.md`）。広さは本編の歩ける面積（最も丁寧な実測で約15km²）と同規模。写実的で、iPhone で速く動くこと。

## 分担（他の班のファイルは直接直さず、ディレクターに伝える）
| 班 | 持ち場 |
|---|---|
| ディレクター | `design/world.json` `tools/build_world.py` `js/game.js` `js/char.js` `index.html` 統合・commit |
| 描画・配信 | `js/engine.js` `js/world.js` `js/terrain.js` `js/stream.js` `js/stream-worker.js` `tools/pack_world.py` |
| 造形 | `tools/bake_kit.py` `design/kit.json` `game/assets/kit.*` `tools/bake_photo.py` `game/assets/tex/` |
| 敵と戦闘 | `js/foes.js` `js/moves_foes.js` `tools/bake_foes.py` `game/assets/chars/`（新しい名前のみ） |
| 騎乗と獣 | `js/quad.js` `js/mount.js` `tools/bake_quad.py` |
| 武具と術 | `design/arsenal/` `tools/bake_arms.py` `game/assets/arsenal/` `js/arms.js` `js/moves_arms.js` |
| 音と触覚 | `tools/sound/` `game/assets/audio/` `js/audio.js` `js/haptics.js` `design/music.json` |
| 地方 | `design/regions/<id>.json` と `docs/regions/<id>.md` |
| 検査 | `tools/audit_world.py` `design/ontology.json` |

共通：git の操作と公開はディレクターだけが行う。日本語で書く。機械は4コアを全員で使うので、1回の処理は1分以内、同時に重い処理を2つ以上走らせない。既存作品の固有名・マップ・人物を写さない。

## 座標
世界座標（m）。+x 東、+z 南、y 上。±2560。浮動小数の精度は端でも約0.2mmなので、原点の移動はしない。

## 地方ファイル `design/regions/<id>.json`
```jsonc
{ "id":"shio", "name":"白塩の原",
  "thesis":"この地方だけの遊びを一文で",
  "paths":[{"id":"shio_p1","w":2.2,"slope":0.22,"p":[[x,z],...]}],          // 脇道。world.json の道とつなぐ
  "sites":[{
    "id":"shio_lighthouse", "name":"倒れ灯台", "kind":"legacy|dungeon|field|bell|boss|vista|npc|secret|camp",
    "x":0, "z":0, "r":60, "level":1,
    "hook":"遠くから見て行きたくなる理由", "idea":"ここだけの仕掛け（他と重ならないこと）",
    "patterns":["LP-03"], "avoids":["AP-07"],
    "tide":{"low":"...","high":"..."},              // 潮で何が変わるか。変わらないなら null
    "landmark":{"h":40,"from":1200},                // 見える高さと、見えてほしい距離。無ければ null
    "ground":[{"x":0,"z":0,"r":20,"y":0,"e":10}],   // 整地。x,z は拠点からの相対。y は拠点中心の地面からの差（abs:true なら絶対高）。rect:[半幅,半奥行] と a で矩形
    "build":[{"m":"wall","x":0,"z":0,"a":0,"s":1,"sink":0.2}],  // 相対位置。a はラジアン（+z が正面）。y を書くと拠点中心の地面からの高さに固定、無ければ地面に置く。rx,rz で傾き
    "foes":[{"k":"axe","x":3,"z":4,"a":0,"role":"見張り","pose":"idle|sleep|kneel","path":[[..]],"tide":"low|high"}],
    "items":[{"id":"...","x":0,"z":0,"kind":"echo|flask|weapon|charm|key|lore","value":200,"name":"...","text":"..."}],
    "bell":{"x":0,"z":0,"a":0,"name":"..."},          // kind が bell の拠点、または大迷宮の途中
    "gates":[{"id":"...","x":0,"z":0,"a":0,"w":3,"open":"inside|key:<id>|boss:<id>"}],  // 近道の扉
    "lights":[{"x":0,"y":3,"z":0,"c":[1,0.6,0.3],"r":9}],
    "story":"場所が語ること（説明文ではなく、置いた物で分かること）"
  }] }
```
- 局所座標の回転は `world = site + (x·cos a + z·sin a, −x·sin a + z·cos a)`（既存 `World.put` と同じ）。拠点そのものは回転しない。
- 部品の名前・寸法・歩ける面は `design/kit.json` を正とする。
- 新しい部品が要るときは、似た部品で組んだ上で `docs/regions/<id>.md` の「欲しい部品」に書く。

## 敵の種類（`k`）
`axe` `spear` `elite`（既存）／ `knight` 盾と剣 ／ `archer` 弓 ／ `monk` 潮の術 ／ `diver` 泥と水から現れる ／ `giant` 大型 ／ `hound` 四足 ／ ボスは `boss_*`

## 決定（ディレクター、2026-12-22）
- 太陽：北東45度・高さ22度で固定（永久の日陰を27%→約14%へ。`docs/13-streaming.md` の指摘による）
- 霧：密度 .0011 を基準に、低地の霧の層を別に持つ。大鐘楼は 2.5km 先から影の形で読めること
- 最低機種：iPhone 15・iOS 18
- 追尾の終わりから判定まで 0.20秒以上。初手の溜め 0.80秒以上（雑兵の序盤も）

## 追加の欄（検査が要るもの。これ以外は増やさない）
| 欄 | 型 | 書く所 | 意味 |
|---|---|---|---|
| `required` | 真偽 | 本筋で必ず通る拠点だけ `true` | 本筋の長さ、寄り道で強くなりすぎないかを測る |
| `clues` | `[{"type":"見える\|聞く\|拾う","text":"…"}]` | `required` の拠点。違う type を二つ以上 | そこへ行けると分かる手掛かり |
| `after` | 文字列 | `legacy` と `boss` の拠点 | 終えた後に風景の何が変わるか、一文 |
| `foes[].named` `name` | 真偽・文字列 | 主とは別の、名のある強敵 | 1km²に3体以上。名前と由来が要る |
| `warn` | 真偽 | 危ない土地の手前の拠点 | 段階が2以上上がる境目の120m以内に一つ |
| `rules` | 文字列の配列 | 地方ファイルの一番上。二つ以上 | ここだけの歩き方・戦い方（例 `["足音で気づく","霧で見えない"]`）。他の地方と同じ札にしない |
| `mod` | `["L2","L21"]`（三つまで） | 拠点 | 体験の種類（`design/modality.json`）。書いただけでは数えない。`tools/count_world.py` が中身と合う物だけを数える |
| `people` | `[{"k":"体の種類","name":"…","x","z"}]` | 人の居る拠点 | 名のある人。`design/quests.json` の `steps[].site` にその拠点があって、初めて「人の場」 |
| `trade` | `[{"give","get","why"}]` 二つ以上 | 換える人の居る拠点 | 「商い」 |
| `trail` `trail_to` | `[[x,z],…]` 5点以上・着く拠点の id | 痕の始まる拠点 | 点の4m以内に跡の部品を置く。「痕を追う」 |
| `foes[].duel` | 武器の id | 決闘の相手 | 遊び手と同じ技を使う |
| `bell.warp` | 真偽（省略は `true`） | 休むだけの鐘に `false` | 飛べる鐘は一地方3つまで・500m以上離す。ボス前の鐘は `false` |

ボスの拠点は、今の `game.js` が読む `arena:{x,z,w,l}`（拠点からの相対、`w`・`l` は半分の幅）も書く。
敵の値は敵と戦闘の班が `design/foes.json` に `{"axe":{"hit":22,"height":1.75}}`、人物の筋は `design/quests.json` に `{"quests":[{"id","required","repeatable","steps":[{"site","clue","changed"}]}]}`。

検査：`python tools/audit_world.py` → `build/audit.md`（重い順）。`--only shio` で一地方だけ。終了コード1は「止める」が残っている印。先に `tools/build_world.py` を回す。

## 密度の決定（2026-12-23）
- 1地方の拠点は「16〜22」ではなく、**1km2あたり40以上（霜の嶺は60以上）**。`docs/17` の密度の関門が合格の条件。
- 規模の内訳の目安（1地方・約2.5km2）：大迷宮1、迷宮・砦10〜12、主28体以上、鐘18〜22、中の拠点30、小さな発見60以上。
- 敵に `"named":"名前"` を付けると強敵（主とは別枠）。主は `boss_*`。主の設計は `design/bosses/<地方>.json`、敵の種類は `design/bestiary.json`（図鑑班）を正とする。

## 重い処理の順番待ち（必須、2026-12-23）
作業環境が過負荷とみられる停止を起こした。Blender・Playwright・音の合成・地形生成・監査は、必ず `choso/tools/heavy.sh コマンド…` で包む（全班合わせて同時に3つ、先着順。空くまで自動で待つ。待ち時間は最長20分なので、背景で走らせてよい）。成果は途中でも `choso/` の中へこまめに書き出す。作業場（/tmp）にだけある物は、環境が消えると失われる。
写しを消す・写す・書く道具は、その行の直前に必ず `. /home/user/project_CLEF/choso/tools/guard.sh || exit 1; guard rm "$W/game/js"`（消す前）か `guard cp "$W/game" "$W/design"`（写す・書く前）を置く。行き先が近道（symlink・`ln -f`）で本物に着く時は、そこで止まる。Python からは `subprocess.run([…'/guard.sh','cp',道],check=True)`。
面白さの研究（`docs/22-why-fun.md`）が出た。**潮見・送り・一潮の賭けは、オーナーが核として退けた（2026-12-23）。ステージの仕掛けの候補として扱う。上位の核は未決（`docs/22` §7 冒頭）**。どの核でも生きる物（地形、場所の実感、動きの質、音、敵の体）を優先し、「ジャンルの制服」（灰色の騎士、司教、北方風の名前）は増やさない。

## 審査の道具（`tools/review/`。作る班も、出す前に同じ物で自分の仕事を撮ってよい。ただし合格は付けられない）
| 命令 | すること |
|---|---|
| `tools/review/batch.sh <chars\|motion\|weapons\|modules\|sites> 置き場 写し 名前…` | 関門の距離と3つの光で撮る。少しずつ `heavy.sh` に並び、途中で止まっても続きから撮れる |
| `tools/heavy.sh node tools/review/behave.cjs` | 回復・死からの復帰など、数で言える約束と、設計にある敵が本当に出るかを、本物の `game.js` で測る |
| `tools/heavy.sh python tools/review/parts.py` | 武器の部品が宙に浮いていないかを全部調べる |
| `python tools/walk_density.py --block 区画` | 歩く密度。`design/blocks.json` の区画ごとに、どこが薄いか・どの場面がなぜ数えられないかを出す。3秒ほどなので `heavy.sh` は要らない |
| `tools/heavy.sh node tools/review/walk.cjs --block 区画 [--tide high] [--from n]` | 道の10mごとに本物の画面を撮り、空地・人手・種類・変わり方を数で付けて一覧にする。囲まれ度・空・一枚の無地の地面も出る（`build/review/walk/`） |
| `tools/heavy.sh node tools/review/live.cjs --block 区画 --type village\|field` | 生きている場所（`docs/25`）：地面とつながっていない物、道へ出られない戸口、立ち止まって10秒で動く物、仕事の無い住人、気づく相手。`build/review/live/` に場所つきで出る |
| `tools/heavy.sh node tools/review/live.cjs --blind 名前 --spots "x,z,向き;…" --control "…"` | 目隠しの審査に渡す画像と質問の一式を `docs/review/blind/名前/` に作る（審査役だけが使う） |
| `python tools/count_world.py` | 広さ・見つかる物・体験の種類 |
| `node tools/review/compare.cjs 前 後 名前/絵… --out x.jpg` | 直す前と後を並べる |
| `python tools/review/ready.py` | 審査を通っていない `ready:true` を挙げる。`--pass` は審査役だけが使う |

写しは `game` と `design` を丸ごと cp した場所。**誰かが `js` と `world` を書き換えている最中の写しは、部品の版が食い違い、偽の欠陥が出る**（虹色の光と空の三角がその例だった）。直前1分に変更が無い時に写す。

## 進める順番（2026-12-23 改め）
16の班を同時に走らせ、週の使用量の上限に一度達して全部が止まった。以後は、**忘れ村を最初の合格区画にする班だけ**を走らせる（村の設計・描画・部品・住人・人物・動き）。王都の入口・立ち岩の鋳場・葦の口・裂け目の降り口は段1〜4が合格（鋳場は条件つき）、白潟の塩浜は最初の220mの描き直しの途中で、村が通るまで止めてある。村で決まった作り方（段5〜9の型、道具、数値）を、そのまま次の区画へ渡す。

**核が決まった（2026-12-23、オーナー承認）：`docs/27-core.md`。** 敵・主・場所の案には「何の仕事／何を待っているか／だからどこが隙か／どう終わらせるか／葬ると何が三つ変わるか」を必ず書く。
