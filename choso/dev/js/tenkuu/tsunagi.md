# 都を本体につなぐ（統合の係へ）

当て布は `katachi/tenkuu/ateru.py`（決まった文字列を一度だけ置き換え、見つからなければ止まる）。`bash choso/dev/katachi/tenkuu/kumu.sh <出力>` で、当てた形が組み上がる。中身：

| ファイル | 何を | 訳 |
|---|---|---|
| `engine.js` `G` | `uTk`（vec4）を足す | 都に居る印と、影の図の左上・都の高さ。0 の間は地上の式のまま |
| `engine.js` `ATMOS` | `uTk` の宣言と、`atmos()` の都の色 | 金の地平・深い天頂 |
| `engine.js` `FOG` | `cloudSun` と `applyFog` に都の枝 | 雲の上の澄んだ空気、雲の海に近い所だけ濃い |
| `engine.js` `wetLine` `sunVis0` `giLight` | 都の枝。`uShade` の枠を都の図に差し替えて使う（絵の枠は増えない） | 長い影と、石からの金の返り。人にも効く |
| `game.js` | `Tenkuu` を取り込み、`KY = new Kyozou` の直後に `W.tk = new Tenkuu({…})`、毎コマ `W.tk.tick(dt, T)` | 入口は一つ |
| `map.js` | 上（北）へ 1,340m 広げ、`W.tk.ezu(…)` を呼ぶ | 地図のいちばん上の都 |

- 世界の受け口（`W.raw`・`ground`・`move`・`region`・`update`・`ready`・`R.view` ほか）は、`tenkuu.js` が外から包む。`world.js` は変えない。z が -2590 より北の時だけ都の物が動く。
- `js/tenkuu/oki.js` は自動で書かれる（鐘と主の間）。手で直さない。
- 資産：`shisan/assets/tenkuu/`（machi.json・machi.bin・kage.bin）。都へ行く時だけ読む。
