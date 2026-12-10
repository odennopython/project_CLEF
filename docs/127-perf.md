# 127 遊びの途中の引っかかり・止まりを無くす（P1、2026-12-09〜）

オーナーの言葉（docs/01 2026-12-09）：「途中で少しかくかくしたり止まったりするので、ここは本気で最適化をして下さい。ただしクオリティは落としてほしくない」。

- 狙い：平均の fps ではなく、一瞬の止まり（長いコマ）を無くす。
- 守る事（統括の念押し 2026-12-10）：解像度・画素比・テクスチャの大きさ・影・描く距離・人数・粒の数・後処理は下げない。打つ手は「同じ絵をより安く出す」だけ。前と後で同じ場面を撮り、画素の差で同じである事を示す。
- 旗：`?perf=0` で直しを全部切る（前の動き）。`?gw=0` は合羽の汚しを Worker を使わずに段に分けて描く。

## 1. 測り方（`prototype/slice2/tools/perf_hitch.js`）

`node tools/perf_hitch.js <stage> <ゲーム秒> <名>`（環境変数 `VIEW=195x422`・`Q=duel=99` など）。

- headless の Chromium（swiftshader）で `?autostart&manual&bot=human&seed=7&q=low&fresh` を開く。q=low は iPhone の起点の画質（main.js の MOBILE）。
- CDP で CPU を 4 倍遅くし、1 コマずつ `L.tick(1/60, 描く)` を回す。
- コマごとに 3 つを測る。
  - js：tick の時間（本体のスレッド）。
  - gpu：描いた後に 1 画素を読んで GPU 側を待った時間。swiftshader は CPU で描くので常に長い（中央値 120〜300ms）。CPU を遅くする対象の外。
  - gap：次のコマまでの間に走った別の仕事（Promise の続き・timer・音の解き）。
- 長いコマの定め：CPU×4 ではふだんのコマ（js+gap の中央値）がすでに 50〜57ms ある。33ms を越えたコマは絶対の数ではほぼ全部になる。そこで、中央値を越えた分（突き出し）が 33・50・100ms を越えたコマを数える。絶対の数（absN）と P95・P99 も残す。
- 原因の見分け：
  - CPU の標本（Profiler、1ms おき）で、そのコマの中で自分の時間が多い関数の上位。
  - renderer.info.programs の数の変化。
  - gl の texImage・compressedTexImage・bufferData（数とバイト）、compileShader・linkProgram の数。
  - JS ヒープの減り（GC）、DOM の書き換えの数、decodeAudioData。
  - 模擬の出来事（fightStart・victory など）。
- 全ステージの通しは時間がかかる（swiftshader で 1 ゲーム秒あたり実時間 6〜12 秒）。そこで各ステージを 2 区間に分けて測る：
  - 始めから 150 秒（4〜10 戦と、その間の相手の入れ替え）。
  - `?duel=99`（ボス）から 100 秒。
  - 画面は 195×422 にした（GPU 側だけが速くなる。JS の重さはほぼ変わらない）。

見た目の比べ：`node tools/perf_look.js <stage> <戦いの数>`。

- 各戦いを `?duel=N` から始める。暗転の中で用意し切るので、前と後で同じ場面になる。
- `Math.random` の種をそろえ、90 コマ後を前（`?perf=0`）と後で撮って画素の差を数える。
- 合羽の絵は全画素の指紋（FNV）で比べる。

## 2. 前の測り（直す前の main f0c3e48）

（§5 の表にまとめる）

### 原因（S1・S2 の始めから 150 秒）

1. **合羽の使い込んだ跡の絵**（`wear.js` grimePoncho。docs/121 A-18）。
   - 1024×512 の絵を画素ごとにノイズで汚す。CPU×4 で 1 枚 1〜3.5 秒かかる。
   - 戦いごとに 3 回描いていた。
     - 次の相手の組み立て（勝った後の倒れる画の間。「間の仕事」の 3〜7 秒の止まり）。
     - duel:start の見た目の付け直し（相手が出るコマ）。
     - とどめの時の主人公の Lv の縁（meta:lv。同じ縁でも描き直していた）。
   - 長いコマの越えた分の 8 割を超える。標本の無いコマ（「間の仕事」「GC」「絵の上げ」に分けられた物）も、中身はほぼこれだった。
2. 人物の組み立て：native.js の buildGear（頂点ごとの行列）、下の服の絵（paintSuit）、GLTF の解き。0.1〜1 秒。
3. 骨つきの形の外接球。three は描く順を決めるために、初めて描くコマで全部の頂点を骨で動かして球を作る。相手が出るコマで 0.2〜0.3 秒（CPU×4）。
4. xfCapture（場面の切れ目で画を 2D へ写す drawImage）：0.15 秒。swiftshader では GPU の待ちが混ざっていて、本当の分は分からない。
5. shader の初めての組み立て：S1 で 2 回（0.06 秒）、S2 で相手の登場に 1 回（1.5 秒）。
6. GC：V8 ではコマごとの割り当てが多く見える（合羽の布の計算・行列）。大半は V8 が小数を箱に入れる分で、iPhone の JavaScriptCore には無い。主因ではないと見る。

## 3. 直した事

### 3.1 合羽の絵（`wear.js`・`chars.js`・`main.js`、新しく `js/grime_px.js`・`js/grime_worker.js`）

1. 同じ人物へ同じ組の絵を描き直す時は描かない。GPU へも上げ直さない。組・色・寸法の指紋で見分ける。
2. 同じ指紋の絵は覚えておき、写すだけにする。最大 6 枚（1 枚 2MB、合わせて 12MB まで）。
3. 初めての絵は、画素ごとの汚しの計算を Worker の裏で回す。形と柄（2D の描き）と泥はね・ほつれは本体で描く。
   - 計算は `grime_px.js` の同じ関数で、本体と Worker が共有する。どちらで描いても画素は同じ。
   - 画素の指紋で確かめた：主人公・相手とも、前・Worker・段に分ける道の 3 通りで一致。
4. 先に作る相手（`hidden`）は、組み立ての時の絵も Worker で描く。
   - さらに、その戦いの見た目（`SG.lookOf`）を見えない間に付けておく（`C.prelook`）。duel:start の setLook は同じ絵になるので、描き直さない。
   - 相手の絵を GPU へ上げる（warmEnemy）のは、描き終えてから。
5. 主人公の Lv の縁（meta:lv）は、遊びの途中なので Worker で描く。描き終えるまでは前の絵のまま。
6. Worker が使えない時：作れない・読めない（error）・8 秒返事が無い時は、16 段ごとに区切ってその場で描く道へ自分で戻る（`?gw=0` と同じ道）。
   - 確かめ：Worker の本体を 404 にして、戻ること（状態 failed）と、絵の指紋が同じことを見た。
   - 本体に残る分は 1 枚およそ 8ms（CPU×1）。形と柄を描く所、画素の読み書き、泥はね。

比べた案：

| 案 | 画素が同じか | 止まり | 採否 |
|---|---|---|---|
| 段に分けてその場で（1 コマ 4ms） | 同じ | 1 枚が 100 コマ前後に散る | 予備の道として残す |
| Worker で画素の計算（採った） | 同じ（同じ関数） | 本体は 1 枚 8ms | 採る |
| OffscreenCanvas で 2D の描きごと Worker へ | 2D の描きの丸めが本体の canvas と同じかは保証されない | 本体 0 に近い | 採らない（画素の一致を示せない） |
| 組み立ての時に焼いて画像の資産に | 同じ | 0 | 採らない（組×色×寸法の数が多く、資産が増える） |
| シェーダへ移す | 浮動小数の違いで一致しない | 0 | 採らない |

- 出典：Worker の ES Modules（`type: 'module'`）は Safari 15 から。WebKit の「New WebKit Features in Safari 15」（https://webkit.org/blog/11989/new-webkit-features-in-safari-15/ ）の "This release of WebKit adds support for ES6 Modules in Workers and ServiceWorkers."
- OffscreenCanvas の 2D は Safari 16.4 から。https://webkit.org/blog/13966/webkit-features-in-safari-16-4/ の "In Safari 16.4 we've added Offscreen Canvas support for 2D operations."

### 3.2 骨つきの形の外接球を先に作る（`main.js` の seamTick）

- 相手の絵を 1 コマに 1 枚ずつ GPU へ上げ、shader を組んだ後に、外接球を 1 コマに 1 つずつ作る。
- 人物の骨つきの形は全部 `frustumCulled = false` で、球は描く順（`projectObject` の z）にしか使われない。three は球を一度作ると作り直さない。
- そのため、前も後も球は「その時の姿勢」の物で、どちらも本当の姿勢とは合わない。作る時の姿勢が違うだけで、描く順が変わる事は見ていない（§4 の画で差なし）。

### 3.3 下の服の絵（`wear.js` paintSuit）

- 入力（UV・三角形・体の位置・骨の位置・設定）の指紋が同じなら、前に描いた絵を写す。最大 4 枚（1 枚 1MB）。
- 同じ見本の相手を作り直すたびに描いていた。

## 4. 見た目の比べ

S1（`shots/perf/look_s1.jpg`。上が前、中が後、下が差×8）：

- 合羽の絵：主人公と相手 3 人とも全画素の指紋が一致。
- 画：平均の差 0.054〜0.068（0〜255）。差 30 を越える画素は 33 万画素中 168〜221 個。全部が舞う埃の点で、起動の時の乱数が前と後で違うため。人物・街に差は無い。

![S1 前後](../prototype/slice2/shots/perf/look_s1.jpg)

## 5. 前と後（数）

（測り中）

## 6. メモリ

（測り中）

## 7. 実機で確かめる事（冬休み）

1. **Worker が Capacitor の中から読めるか**。アプリは `capacitor://localhost` から配る。`new Worker(new URL('./grime_worker.js', import.meta.url), { type: 'module' })` がそこで読めるかは、実機でしか分からない。
   - 読めなかった時は §3.1 の 6 の道で、段に分けてその場で描く。絵は同じで、止まりは散る。
   - 確かめ方：`?stats` で、相手が入れ替わる所で引っかかりが無いか見る。開発者モードの console で `import('./js/wear.js').then((W) => W.ponchoCache().worker)` が `'on'` か。
2. 長いコマが iPhone で実際にどれだけ減ったか（`?perf=0` と比べる）。
