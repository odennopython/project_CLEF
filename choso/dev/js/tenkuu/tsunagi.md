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

## 大陸の版で足す当て布（katachi/tenkuu/ateru.py。前の分は本体に入っている）
- engine.js：都の霞の高さ `uTk.w+34.` → `+300.`（2か所）、日陰の返りの光を強く。
- game.js：Tenkuu へ渡す口に `tojiru`（帆を閉じる）。無いと、落ちた後の帆が開いたまま残り、`tojiru` を呼ぶ所で止まる。
- seki.js：都で y を持つ敵の屋根の判定を、その高さで行う。
- map.js：上の端を -5260、高さを 7820 に。
- 口：`W.tk.hinata(x,y,z)` → 0〜1（1＝日なた。世界の座標。建物の焼いた影だけを見る。図の外の野は 1）。
- 新しいファイル：`js/tenkuu/tairiku.js`（資産なし）。
- 風の柱：`W.tk.kazeNaka(p)` が p を包む柱を返し、`js/uchiage.js` が打ち上げる（kaze9 は無くなった）。
- 新しいファイル：`js/tenkuu/riku.js`（大陸の式と置き場）。`machi.bin/json` は焼き直し。
- r65 の後：`ateru.py` は空（足す当て布なし）。`kazu.js` の FS は 128（`machi.bin` と組で替える事）。
- 新しい当て布：map.js 二か所（土地の名の置き方。ateru.py）。
- 影の庭の口（世界の座標）：`W.tk.niwaKage(x,z)` → 0〜1（1＝影の中）。`W.tk.niwa`（都の外では null）＝ `{x,y,z,r, hashira:[{x,z,r,h,on}], th, kage(x,z), oru(番号 か [x,z])}`。`oru` は折れたら 1、二本折れた後は 0。
- 主の置き方：`teki.js` の NUSHI へ `['boss_tk_no', 名, 900, -1320, 146.2, 45, [0,-14,0]]` を足す（体が入るまでは入れていない）。
- 上の都：engine.js の影の図の広さ `vec2(1536.,1280.)` → `vec2(1536.,2176.)`（ateru.py）。`machi.bin・machi.json・kage.bin・kazu.js・machi.js・riku.js・sora.js` は一組で替える。

## 塩の大きな建物（2026-12-30、docs/103）
- 新しいファイル：`js/shio.js`、`shisan/assets/shio.bin`（1.2MB。形は `katachi/tenkuu/shio.mjs`）。入口は `tenkuu.js` の中（`this.SH = new Shio(c)` と `tick`）なので、`game.js` は変えない。
- 当て布は無い（二巡目の三つは本体に入った）。`ateru.py` は、もう入っている当て布を飛ばして止まらない。

## 葦の大きな建物（docs/106）
- 新しいファイル：`js/ashi_ookii.js`、`shisan/assets/ashi.bin`（形は `katachi/tenkuu/ashi.mjs`、道具箱は `dougu9.mjs`）。入口は `tenkuu.js` の中（`this.AS`）。`shio_kie.js` に、葦の窓壁十三枚を消す表を足した。
- 当て布は `ookina.js` の三か所（ateru.py。前の分は本体に入った）：太束の茎の凹凸／吊る物の揺れ（奉納の耳だけに効いていた条件を、葦の格子に吊る物の全部へ）／注の書き換え。無いと、束がつるつるの管に見え、鐘と紙が揺れない。式の本数は増えない。
- `ashi.bin` の詰め方が変わった（差分・桁ごと）。読むのは `ashi_ookii.js` の `toku` だけ。**`ashi.bin` と `ashi_ookii.js` は必ず一緒に取り込む**（片方だけだと形が壊れる）。
- 葦の喇叭 13 の場所は、見出しの `rapI`（x, 地, z, 口径, 長さ, 1 なら倒れている）＝ `W.ashiMimi.J.rapI`。敵の部屋が鳴らす時に使う。前の `wanI` は無くした。
- 口：`W.shioTou.kaku(T)`＝回る灯の向き（ラジアン。一周 16 秒、光は二本）。`W.shioTou.tome`＝向きを止める（撮る時だけ）。
- 足す光の式が一つ増えた（ShaderMaterial、絵の枠 0）。

## 溺れ都の大きな建物（docs/107。作りかけ・取り込み不可）
- 新しいファイル：`js/obore_ookii.js`、`shisan/assets/obore.bin`（約 0.6MB。形は `katachi/tenkuu/obore.mjs`）。入口は `tenkuu.js` の中（`this.OB`）。`shio_kie.js` に、大聖堂と重なる五つを消す表を足した。
- 当て布（ateru.py）：`ookina.js` の三か所（平らに積んだ石の目地。印 zb.w .9 の時だけ。無いと、石積みが渦になる）、`mejirushi.js` に一行（見えている間は主の青い柱を消す）。
- 軽い式が二つ増えた（水・映り。絵の枠は各 1）。描く回数は、水と映りで手元では +3。

## 空の雫の姿（docs/107。作りかけ・切り替え 0）
- 新しいファイル：`js/shizuku_tama.js`（姿と式。TAMA＝globalThis.TAMA9 ?? 0）。`shizuku.js` は、TAMA が 1 の時だけ、姿・鎖の掛かる所と太さを替え、中の者の体を描かない。0 の間は前と同じ。

## 記憶を減らす直し（docs/88 §42）
- 変えたのは持ち場の中だけ：`tenkuu.js`・`machi.js`・`ashi_ookii.js`・`shio.js`。本体への当て布は無い。`machi.js` は `engine.js` の `letGo` を読む。
- `mae` が `W.job` の残りをその場で済ませ、`W.hanasu9()` を都を読む前に呼ぶ。`W.t.nai9` は、着いた時に一度 0 にして外し直す。
- 新しいファイル `js/tokeru.js`（縮めた物を、ごみを残さずにほどく）。`ookii_yomi.js`・`machi.js`・`ba.js` が使う。ほかの所も `tokeru(r.body)` に替えられる（docs/88 §43 に一覧）。

## 風の輪の浮く石を外す（docs/122）
- 本体に入った（当て布は無い）。`js/kibutsu.js` の `_ugoku` の中の `ishi` と `go`。宙で回る丸い石をやめ、吹き出し口のまわりに、剥がれて外へ倒れた板を輪に寝かせた。置き場は一度だけ求めて覚える。
- 遠くからの目印は、立ち昇る土ぼこり（見える距離 70m → 150m。出る数は同じ、遠いほど粒を大きく）。
- 石の数（最大 120）・命令・形・材は同じ。船・浮島・錨の脇の風の柱も同じ式なので一緒に変わる。風の働きと場所は変えていない。

## 大きな物の根もと（docs/122 §4）
- 本体に入った（当て布は無い）：`js/kibutsu.js` の `_g`（点ごとの「地面からの高さ」`ne` を、物を出す時に一度だけ測る。位置・法線・材は元の形と共有）と、`js/ookina.js` の四か所（`ne` を読み、根もとに土地の土を被せる）。二つは必ず一緒に入れる。
- 三角・命令・式の本数は増えない。`ne` を持たない形（鎖・鯨・葦の建物など）は値が 0 で、前と同じ画になる。
- 増える物：物ごとに点の数 × 4 バイト（離れると捨てる）、根もと 1.8m の中だけ絵を読む回数が 1。出す時の計算と描く時間は測っていない。

## 建物・岩・小物の根もと（docs/122 §5。当て布。r139 向け）
- `ateru.py` の「建物と小物の根もと」から下。`engine.js`（kitMat・triMat・NE9）、`props.js`（まわりの地面の色、寄せた土の色の直し）、`geo-worker.js`（小物の、地面からの高さ）、`ookina.js`（奇物は自分の式があるので外す印）は**必ず一緒に**入れる。
- 小物（半径 2.6m 未満）：地面からの高さを、点の向き（nao.xyz）の長さに書く。1〜.92＝届かない、.50＝土の中。**nao.xyz を長さ 1 のつもりで使う式を足す時は、先に normalize する**こと。
- 大きな部品（家・門・岩・木）：80m より近い点だけ、草と同じ式（`HATD`）で地面の高さを読む。上を向いた面（床・段・橋）は覆わない。
- 三角・命令・式の本数は同じ。増える物は、近い大きな部品の点ごとに地面の高さの読み、根もとの画素にむらの読みが一つ。描く時間は測っていない。
