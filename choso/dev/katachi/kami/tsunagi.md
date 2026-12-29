# 神々 → 本体：入れてほしい置き換え

`ateru.py <dev の写し>` が、下の通りの置き換えをする（見つからなければ止まる）。そのまま本体の `choso/dev` に当ててよい。
手元の組み立ては `kumu.sh <project_soul の写し> <出力>`（写しに当ててから組む）。

| ファイル | 何を | 何に・なぜ |
|---|---|---|
| `yoroi.js` の質 16〜18 | 二度入っている内の、先に在る三行 | 外す。古い方が勝っていて、獣の具足に余分な光る割れ目が出る |

ほかの直し（敵・主・武器の一覧・絵の道・ほどき・裾の引き上げ）は、もう本体に入っている。

落とし物と褒美（`kitae.js` の `TE` など）には触っていない。置き場所の案は docs/77 §6。

資産：`choso/dev/shisan/assets/kami/`（`kumi.sh` がそのまま重ねる）。
形の起こし方：`python3 kata.py <写し> [名…]`（着る物）、`python3 kata.py <写し> -w [名…]`（武器・置き物）。要る物：numpy scipy scikit-image fast-simplification。
見る道具：`node ban.cjs <組み立て> &` で頁を開いたままにし、`node utsu.cjs 種 出力 '{...}'` で撮る。

直した時：形は `zen.sh <写し> [名…]`（着る物）か `kata.py <写し> -w 名…` → `python3 tsume.py`（詰める）→ `python3 e.py`（武器の絵と `kami_m.js`）→ `gu.cjs` と `yoe.py`（具足の絵）→ `naosu.sh`。
