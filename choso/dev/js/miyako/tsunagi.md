# 溺れ都を本体につなぐ（統合の係へ）

つなぎは本体（`game.js`・`stream.js`）に入っている。番地に `?miyako` がある時だけ有効（`stream.js` の `MIYA`）。`katachi/miyako/ateru.py` は、下の二つが本体に在るかを確かめ、まだ入っていない当て布（三つ目から）を当てる。もう入っていれば何もしない。`TMPD=<作業の置き場> bash choso/dev/katachi/miyako/kumu.sh <project_soul の写し> <出力>` で組み上がる。検査の頁（`akeru.sh`）は、断らない限り `&miyako` を付けて開く。`HIKISU= bash akeru.sh …` で、都の無い前の版になる。

| ファイル | 何を | 訳 |
|---|---|---|
| `game.js` | `Miyako` を取り込み、`W.tk = new Tenkuu({…})` の直後に `W.my = new Miyako({ W, R })` | 入口は一つ。天空の都の包みの外側へ重ねるので、この順を守る |
| `stream.js` | `miyako/kie.js` を取り込み、`Tiles` の組み立てで、表に在る置物を大きさ 0・当たり無しにする | 建物の下に埋まる小さな置物を消す。番号も並びも変えない |
| `engine.js`（`myIro`）、`terrain.js`（泥・水たまり・空の映り）、`flora.js`・`nohara.js`・`litter.js`（草と羊歯の色） | 計 7 か所。`uShade` の a が負の升を「水が引いた土」として塗る（`wetLine` の分は本体に入った） | 溺れ都だけが負の升を書く。ほかに、真ん中から 690m 以内で水面の高さを持つ升にも色が掛かる |

- 世界の受け口のうち `waterLevel`・`inside`・`ready`・`update` と `R.view`、それに隠れ判定の `_ray5`・`occl`（この二つの中でだけ、都の壁と家も「地面」に数える）を外から包む。`raw`・`ground`・`move`・`region`・拠点・鐘は触らない。
- 都の当たりは本体の格子（`W.grid`、`own:'my'`）へ足す。初めて近づいた時に一コマ 250 個ずつ。鐘で渡る時は幕の間に全部。
- 影と水の高さは、本体の図 `uShade`（影の高さの欄と、水の高さの欄）へ、GPU の中で一度だけ書き足す。土・草・人・置物が、都の影と水ぎわの濡れを受ける。読めない端末では何も起きない。
- 自動で書かれる物：`js/miyako/kie.js`（`yaku.mjs` が書く。`machi.bin` と組）。手で直さない。
- 資産：`shisan/assets/miyako/`（machi.dat・machi.bin・kage.bin・tooi.bin）。都の真ん中から 1,450m に入った時だけ読む（遠い影の tooi.bin 146KB だけは 4,600m）。質感の絵は足していない（地上がいつも持つ層だけを使う）。
