# 便への載せ方（12/23 の夜。焼くのは村の班だけ）

締め切り（日本時間）0:00／2:30／4:30。その時刻に、このフォルダに在る物だけを載せる。**`design/kit.json` 以外の本物（`game/assets`・`design/regions/shima.json`・`design/fine`）には、直接書かない。**
部品は、造形の書き出し（`design/kit.json` と `game/assets/kit*`）まで済ませておく。

## 1. 置き物：`<班>.json`（例 `hama.json`・`iwa.json`）
```
{"out":[{"site":"shima_flat","m":"cairn","x":-1149,"z":2144,"r":1}],          外す。世界座標。r の内の同じ部品を全部。m を書かなければ種類を問わない
 "add":{"shima_flat":{"build":[{"m":"…","x":…,"z":…,"a":…,"s":…,"y":…}],"foes":[…],"life":[…],"lights":[…],"items":[…],"gates":[…],"inside":[…],"sprouts":[…]}},
 "set":{"shima_beach":{"start":{"x":…,"z":…,"a":…,"tide":1.95}}}}             拠点の欄を丸ごと替える
```
`add`・`set` の x,z（x2,z2 と、敵の `job` の at・pile・fire・well・path も）は**世界座標**で書く。便が拠点からの差に直す。y は世界の高さ（m）。書かなければ地面に置く。毎回まるごと入れ直すので、前に載せた物は、消せば消える。

## 1b. 新しい部品：`<班>_kit.json`
```
{"kit":{名:{f,mat,v,i,o,r,g,uv…}}, "modules":{名:{size,col,plat,desc…}}, "materials":{…},
 "files":{"hama_suna.bin":"game/assets/hama_suna.bin"}}      bin/ に置いたファイル → 本物での場所
```
`game/assets/kit/` の中へは置かない（造形班の書き出しが、知らないファイルと部品名を消す）。`f` は `game/assets/` からの道。便のたびに部品表へ足し直すので、消えない。

## 2. 地形
- 浜の班：`hama/hama.py` をそのまま直してよい（便が `save()` を呼ぶ）。`SHIP`・`BELL`・`STRAKES`・`q`・`u`・`at`・`H` の名は残す（箱と試験が使う）。
- 岩の班：`bin/iwa.npz` に `h`（世界の高さ）`w`（混ぜる重み0〜1）`kind`（0〜13、255＝今のまま）`x0,z0`（世界座標、0.5 の倍数）`step=.5`。村の地面の上へ重ねて一枚にする。縁は w を 3m 以上かけて 0 にする。
- **④〜⑦（村）の高さは動かせない。** そこに w>0 があると、便は止まる。

## 3. 載せる前の試験（自分で回す）
`design/regions/shima_src/mura/` の中：`hito.cjs`（人の歩き。船→干潟）、`walk_all.cjs`（通し歩き）、`climb_test.cjs`（登り）。根は最後に焼いた一組 `/tmp/claude-0/s/678062605581/scratchpad/honban_dai`。
