# 場面と盾・武器を本体につなぐ（統合の係へ）

当て布は `katachi/bamen/ateru.py`（`kumi.sh` の一か所だけ）。手元の組み立ては `bash choso/dev/katachi/bamen/kumu.sh <project_soul の写し> <出力>`。

## 1. 本体に入れてほしい物（一行）

`choso/dev/kumi.sh`：包みを作る `node $D/../tools/pack_start.mjs "$O"` の**前**に、一段足す。

```
node $D/katachi/bamen/awase.mjs "$O"
```

- する事：`assets/arsenal/ba/`（場面の部品）を、部品の一覧（`kit.json`・`world/k.json`・`world/index.json`）へ混ぜ、`world/k/` へ写して、`ba/` を消す。遊びの側の読み込みは一行も変わらない。
- 入れないと、部品は前の形のまま。その時も落ちない（新しい腰掛け `koshikake` は、知らない名として置かれないだけ）。

## 2. 検査の直し（`dougu/k7.cjs`）

- 浮き沈みを `W.raw` で測る前に、**足もとの細かい地面を刻む**（`W.t.kime.sugu(x, z, 7)`）。`W.box` が消える（本物の地形が届き切る）まで待つ。
- 今の k7 は、どちらもしていない。粗い地面と比べて「最大 .07m」と出していたが、実物は最大 2.7m ずれていた。同じ事をする検査が `katachi/bamen/takasa.cjs` にある。

## 3. 知らせておく事

- 場面でない小物（世界の元の置き物）も、同じ訳でずれている所があるはず。測っていない。
- `js/kibutsu.js` が、場面の焚き火・鍋・火籠・松明に炎を立てる（`_hiba`）。70m より遠くは描かない。
