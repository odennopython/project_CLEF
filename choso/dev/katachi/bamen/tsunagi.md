# 場面と盾・武器を本体につなぐ（統合の係へ）

当て布は `katachi/bamen/ateru.py`（`kumi.sh` に一か所、`js/flora.js`・`js/litter.js` に数行）。手元の組み立ては `bash choso/dev/katachi/bamen/kumu.sh <project_soul の写し> <出力>`。

## 1. 本体に入れてほしい物（一行）

`choso/dev/kumi.sh`：包みを作る `node $D/../tools/pack_start.mjs "$O"` の**前**に、一段足す。

```
node $D/katachi/bamen/awase.mjs "$O"
```

- する事：`assets/arsenal/ba/`（場面の部品）を、部品の一覧（`kit.json`・`world/k.json`・`world/index.json`）へ混ぜ、`world/k/` へ写して、`ba/` を消す。遊びの側の読み込みは一行も変わらない。
- 入れないと、部品は前の形のまま。その時も落ちない（新しい腰掛け `koshikake` は、知らない名として置かれないだけ）。

## 1の2. 場面の中に草・枯れ枝・羊歯を生やさない（二つのファイル、数行）

場面の真ん中 1.9m は必ず、2.9m までは疎らに、草木と落とし物を置かない。主役の足もとが隠れるのを防ぐ。判定は `js/kurashi.js` の `fumu(x, z)` と `chikai(x, z, 入れ物)`。

- `js/flora.js`：`_ok` の先頭に `if (fumu(x, z)) return null;`。
- `js/flora.js`：物の根もとと上に生やす `_parts` でも、場面の中は苔だけにする。天幕（`tent`）の布には生やさない。
- `js/litter.js`：頂点の計算に、近い場面 6か所の位置 `uBa` を渡し、近いほど出る割合を下げる。`see()` が 0.4秒に一度、位置を入れ替える。
- 決まった文字列での置き換えは `ateru.py` にそのままある。入れなくても落ちない（草が主役に重なるだけ）。

## 2. 検査の直し（`dougu/k7.cjs`）

- 浮き沈みを `W.raw` で測る前に、**足もとの細かい地面を刻む**（`W.t.kime.sugu(x, z, 7)`）。`W.box` が消える（本物の地形が届き切る）まで待つ。
- 今の k7 は、どちらもしていない。粗い地面と比べて「最大 .07m」と出していたが、実物は最大 2.7m ずれていた。同じ事をする検査が `katachi/bamen/takasa.cjs` にある。

## 3. 知らせておく事

- 場面でない小物（世界の元の置き物）も、同じ訳でずれている所があるはず。測っていない。
- `js/kibutsu.js` が、場面の焚き火・鍋・火籠・松明に炎を立てる（`_hiba`）。70m より遠くは描かない。
