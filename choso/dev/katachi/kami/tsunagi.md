# 神々 → 本体：入れてほしい置き換え

`ateru.py <dev の写し>` が、下の通りの置き換えをする（見つからなければ止まる）。そのまま本体の `choso/dev` に当ててよい。
手元の組み立ては `kumu.sh <project_soul の写し> <出力>`（写しに当ててから組む）。

| ファイル | 何を | 何に・なぜ |
|---|---|---|
| `foes.js` 頭の import | `heishu.js` の import の後ろ | `./tenkuu/kami.js` の `install` を `kami` として読む |
| `foes.js` `register` | `heishu({...}, ctx);` の後ろ | `kami({...}, ctx);`。敵八種を `FOES` へ足す。渡す口は `heishu` と同じ物に `run space finish act gate FACE gy pillars fx hito` を足した |
| `lords.js` 頭の import・`yotsume({ E, lord, ctxA })` の後ろ | — | `./tenkuu/kami_nushi.js` の `nushi` を `kaminushi` として読み、`kaminushi({ E, lord, ctxA })` で主を足す |
| `yoroi.js` の色の式 `else if(id==15)` の前 | — | 質を三つ足す（16 白い石、17 金、18 光。色 p の四つ目が 1 の装いには、16 の光る割れ目を出さない）。いままでの具足は使っていない番号なので変わらない |
| `arms.js` `one()` | `` `${B}w/${id}.bin` `` | `` `${w.at ?? B + 'w/'}${id}.bin` ``。武器の形を別の置き場から読めるように |
| `arms.js` `loadData()` | `DATA[...] = ...;` の後ろ | `kamiW(DATA)` で、神々の武器を一覧へ足す |

資産：`choso/dev/shisan/assets/kami/`（`kumi.sh` がそのまま重ねる）。
形の起こし方：`python3 kata.py <写し> [名…]`（着る物）、`python3 kata.py <写し> -w [名…]`（武器・置き物）。要る物：numpy scipy scikit-image fast-simplification。
見る道具：`node ban.cjs <組み立て> &` で頁を開いたままにし、`node utsu.cjs 種 出力 '{...}'` で撮る。
