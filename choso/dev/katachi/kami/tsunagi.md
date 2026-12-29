# 神々 → 本体：入れてほしい置き換え

`ateru.py <dev の写し>` が、下の通りの置き換えをする（見つからなければ止まる）。そのまま本体の `choso/dev` に当ててよい。
手元の組み立ては `kumu.sh <project_soul の写し> <出力>`（写しに当ててから組む）。

| ファイル | 何を | 何に・なぜ |
|---|---|---|
| （敵・主・質・武器の一覧） | — | c9edb66 で本体に入った。ここから下は、その後の直し |
| `yoroi.js` の質 16 の光る割れ目 | `*step(.01,yG.r+yG.b)` の後ろ | `*step(yP.w,.5)`。色 p の四つ目が 1 の装いには出さない |
| `arms.js`・`yoroi.js` の形の読み込み | `return r.arrayBuffer();` | `return hodoku(r);`。詰めた形をほどく。詰めていない今までの形は、そのまま通る |
| `gear.js` 四か所 | 武器と具足の絵の道 | `e9('w', 番号)`・`e9('y', 形の名)`。神々の物だけ `assets/kami/i/` から引く |
| `char.js` 頂点の式 | 脚を細くする式の後ろ | 具足を着ている間、腿に付いて脛まで垂れる元の衣の裾を膝へ引き上げる。今までの具足の、膝下の破片も消える |

落とし物と褒美（`kitae.js` の `TE` など）には触っていない。置き場所の案は docs/77 §6。

資産：`choso/dev/shisan/assets/kami/`（`kumi.sh` がそのまま重ねる）。
形の起こし方：`python3 kata.py <写し> [名…]`（着る物）、`python3 kata.py <写し> -w [名…]`（武器・置き物）。要る物：numpy scipy scikit-image fast-simplification。
見る道具：`node ban.cjs <組み立て> &` で頁を開いたままにし、`node utsu.cjs 種 出力 '{...}'` で撮る。

直した時：形は `zen.sh <写し> [名…]`（着る物）か `kata.py <写し> -w 名…` → `python3 tsume.py`（詰める）→ `python3 e.py`（武器の絵と `kami_m.js`）→ `gu.cjs` と `yoe.py`（具足の絵）→ `naosu.sh`。
