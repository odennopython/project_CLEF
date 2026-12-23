# 主人公の動き

オーナーの指示：「主人公の動きがかなり不自然。走る・歩く・ローリング・剣を振るう・攻撃を受ける、ここら辺はかなり完成度を高く。質感は意識・研究する。リアリティとダイナミックさの両立」。
この文書は、調べたこと → それで決めたこと → 作り → 測り方 → 出典、の順。欠陥は `docs/18-defects.md` の M の表にある。

## 1. 調べたこと
「実測」は、使った動作データを自分たちで測った値。文献は、原文へ届かず要約だけ読めた物に「要約」と書く。

| 対象 | 分かったこと | 決めたこと |
|---|---|---|
| 歩きと走りの力 | 縦の床反力の山は、歩き(1〜3m/s)で体重の約1.0〜1.5倍、走り(1.5〜6m/s)で約2.0〜2.9倍。速いほど着いている時間が短い [1・要約] | 着地のたびに、速さに応じて腰と胸が沈んで戻る。走りは両足が離れる時間を残す |
| 走りの形 | 実測：4.33m/s で1周期0.63秒、着いている割合33%、腰の高さ0.80〜0.82m。3.54m/s で0.77秒・23%・腰の上下10cm | 計算の振り子をやめ、この周期そのものを使う。6.1m/s は歩幅と回転の両方で伸ばす（回転を速さの比の0.58乗） |
| 鎧 | 約35kgの鎧で、歩きの負担は2.1〜2.3倍、走りは1.9倍。同じ重さを胴に積むより重く、手足を振る負担と呼吸のしにくさが主な理由 [2・要約] | 剣を持つ腕の振りは元の三割だけ残す。息切れは胴と肩に出す |
| 打つ順番 | 野球の振りは腰→胸→腕→棒の順に速さの山が来る [3・要約]。実測（振り2回）：腰の山から胸まで33ミリ秒、胸から腕まで117〜133ミリ秒 | 技の鍵を、足→腰→胸→手→刃の順に遅らせて打つ |
| 剣道の面 | 上位の者ほど振りが短く、後ろ足が早く床を離れ、前足の踏み込みが強い [4・要約] | 一段目と三段目は、当たる前に前足が着き、後ろ足は振りの途中で床を離れる |
| 前転 | 着地からの前転は、足の前側 → 片方の肩 → 反対側へ抜ける順。普通の着地より縦の力が43%小さい [5・要約] | 肩から反対の腰へ抜ける、実際の人の前転を使う。体の一番低い所が床から離れないよう毎コマの高さを直す |
| 不意の揺れ | 姿勢を保つ反射は約100ミリ秒で始まり、意識した直しは150ミリ秒より後 [6・要約] | 受けは、打たれた所と首が先（約50ミリ秒）、腰、足の順に遅れる |
| 後ろ歩き | 足の動きは、前歩きを時間で逆に回した形に近い（筋肉の使い方は同じではない）[7・要約] | 速い後ろ歩きは、速い前歩きの逆回し。遅い後ろ歩きは実際の後ろ歩き |
| つなぎ | 前後の動きを混ぜず、切り替わった時の差だけを後から消す方法がある [8・要約] | 差とその速さを引き継いで消す。半分になる時間は35〜130ミリ秒 |
| モンスターハンター | 開発者は、武器ごとに間合いと手数の違いを感じさせると語る [9・要約]。止めの長さは技ごとに違い、大技ほど長いという（非公式の集まりの記述 [10]） | 学ぶのは仕組みだけ：選んだ技の責任、溜めと隙、重い武器に体が振られる、当たりの止め。固有の動きは見て写していない |

読めなかった所：受けの反射の首の時間、モンスターハンターの止めの正確な長さの公式の値。上の50ミリ秒は私たちが決めた値で、文献の値ではない。

## 2. 作り
```
元の姿勢 ─ 動作の束（assets/anim） or 古い技の定義（他の武器など、束に無い技）
  → 慣性のつなぎ → 腰から下を進む向きへひねり、背・胸・首で戻す
  → 足の目標（歩幅の伸び縮み・接地の固定・坂・段）→ 加速と曲がりの傾き・着地の沈み・息・瀕死・水・視線
  → 踵を上げる→足りなければ腰を落とす → 脚の逆算 → 剣と手 → 刃は床で止まる
```
- `game/js/anim/bank.js`：束を読む。`motion.js`：上の流れ。`motion(P, {...})` が `P.anim` を差し替える。骨・`grip`・`tip`・`mid` の口は同じ。敵の `gait`・`evalClip`・`Body.apply` は変えていない。
- `game/js/anim/move.js`：体が地面の上をどう進むか。**遊びの数値が変わる**（下の表）。
- 遊びの時刻と間合い（`hit/mv/track/free/inv`）は `moves.js` のまま。見える動きだけを同じ名前の束から取る。
- 走り出し・止まりは、時刻でなく**進んだ道のり**に合わせて動作を進める。足が体の速さとずれない。

### マント（`char.js` の `Cape`、2026-12-23 書き直し）

原因の切り分け（一つずつ外して、前転の後の裾の高さを首から測った。元は +0.98m）：

| 外した・変えた物 | 裾の一番上 |
|---|---|
| 縦の曲げの突っ張り | +1.12m（直らない） |
| 空気の抵抗を強く | +0.38m |
| 胴の箱の押し出し | +0.30m |
| 押し出しをすべて | −0.02m |

- 主な原因は当たりの押し出し。向きを水平に限っていたので、体が逆さの時に布を上へ放っていた。書き直した布では、押し出しを正しい向きにしても、体の回転でついた勢いだけで +0.8m まで上がった。二つ目の原因は、勢いを落とす物が無いこと。
- 直し：①押し出しは体の芯から外へ、本当の向きに押し、勢いにしない ②体のまわりの空気が布を連れていく抵抗（上がる時は強め）③体の急な加減速の65%を布にも渡す ④縦横は伸びだけを止め、縮みと曲げはほぼ自由（折れ目が入る）⑤胸が横か逆さの間は背から尻へ巻き付ける。②③⑤は見た目のための割り引きで、実際の布の計算ではない。
- 刻みは約1/120秒で、体の位置を前のコマから内挿する。60fps との裾の差は、30fps で最大 3cm、100ms の一コマの直後で最大 5cm。
- 確かめ：`node tools/motion/capetest.mjs runrollrun pivot`

### 遊びの決まり（ディレクターの決定、2026-12-23）
| 項目 | 前 | 今 |
|---|---|---|
| 走り／小走りから止まる距離 | 0.51／0.30m | 0.65／0.31m（毎秒26.5m/sで減速。崖ぎわで落ちないよう 0.70／0.40m 以下と決めた） |
| 走りから真後ろへ、反対に3m/sまで | 0.12秒 | 0.28秒。押した時から体と頭が回り始め、途中で回避・攻撃に移れる |
| 正面の的に届く距離 | 2.75／2.50／3.10／3.05m | 同じ。見える刃を伸ばさず、踏み込みを伸ばした（0.95→1.13、0.85→0.97、1.15→1.32、1.70→1.98m） |
| 横と後ろ | 二段目は後ろまで当たった | 刃が通った所だけに当たる |
| 受けの向き | 相手の方へ瞬時に向く | 体の向きを保つ |
| 壁で跳ねる `wall` | 無し | 0.42秒。`esc`（0.22秒）から回避だけで抜けられる |

## 3. 測り方
- `node tools/motion/measure.mjs [--old] [場面]`：本番の `game.js` の `player()` を画面なしで動かして測る。滑り、1コマの向きの跳び、床の下、膝、重心、刃の速さ、反応。
- `node tools/motion/reach.mjs`：刃の線が届く所と、的に触れる時刻を、前と新で比べる。
- `python tools/motion/wrist.py`：剣を持つ手首の無理。`python tools/motion/sheet.py`：連続コマの一覧。
- 限界：「滑り」は、足の付け根が床から1cm以内の時だけを数える。動きの側も同じ高さ（1.2cm以内）で足を止めているので、**小さい値になるのは作りの上で当然**。1〜3cmの高さで流れる足は、この数には出ない。目で見て確かめる。
- 「重心」は、走りでは足の外にあるのが普通なので合否に使わない。
- どの数も、実機で人が見た合格の代わりにはならない。

## 4. 元の動作と許諾
**CMU Graphics Lab Motion Capture Database**（Bruce Hahne による BVH への変換、GitHub の写し `una-dinosauria/cmu-mocap`）。同梱の `READMEFIRST.txt` の原文：
> CMU places no restrictions on the use of the original dataset, and I (Bruce) place no additional restrictions on the use of this particular BVH conversion.
> Use this data! This data is free for use in research and commercial projects worldwide. If you publish results obtained using this data, we would appreciate it if you would send the citation to your published paper to jkh+mocap@cs.cmu.edu, and also would add this text to your acknowledgments section: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."

**クレジットに入れる文**：The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

| 動き | 元 |
|---|---|
| 歩き／速歩き／小走り／走り | 35_01／132_20／35_24／127_08 |
| 後ろ（遅い）／後ろ（速い）／横 | 143_39／132_20 の逆回し／143_40 |
| 走り出し／走りの止まり／小走りの止まり／切り返し | 127_03／127_05／127_17／143_42 |
| 前転・吹き飛びの後ろ受け身（逆回し） | 128_11 |
| 目覚め・前へ崩れる死（逆回し）／後ろへ倒れる死／座り込む死（逆回し） | 140_01／90_18／140_08 |
| 剣の技・受け・飲む・跪く・後ろ跳び | 自作（`tools/motion/attacks.py`） |

- 被験者143と141は「毎秒120コマ」と書かれているが、そのまま読むと歩きが1周期0.58秒、走りが0.35秒になる。毎秒60コマとして読むと1.16秒と0.70秒で、ほかの人と合う。60として使った（139_10 も同じ）。推定であり、元の記録では確かめていない。
- 使わなかった物：Quaternius の Universal Animation Library（公式の配布先がこの環境から開けず、写しの利用も許可されなかった）。100STYLE（CC BY 4.0。許諾は合うが、横走り約1.0〜1.3m/s、後ろ走り約0.7〜1.2m/s で、本作の3.5m/sに遠い）。非商用の物は使っていない。

## 5. 出典
1. Nilsson & Thorstensson 1989 — https://pubmed.ncbi.nlm.nih.gov/2782094/
2. Askew, Formenti & Minetti 2012 — https://www.ndcn.ox.ac.uk/publications/374524/modal
3. Welch ほか 1995 — https://katalog.lib.cas.cz/KNAV/EdsRecord/edsair,edsair.doi.dedup.....9bcab1362f9d0c40858134687ee0a210
4. 剣道の面の動作時間 2017 — https://www.jstage.jst.go.jp/article/ijshs/15/0/15_201611/_article/-char/en
5. Puddle & Maulder 2013 — https://www.jssm.org/jssm-12-122.xml-abst
6. Payne & Ting 2020 — https://scholarblogs.emory.edu/neuromechanicslab/files/2024/06/Payne-and-Ting-2020-Balance-perturbation-evoked-cortical-N1-responses-.pdf
7. Thorstensson 1986 — https://pubmed.ncbi.nlm.nih.gov/3956625/ ／ Ting ほか 1999 — https://scholarblogs.emory.edu/neuromechanicslab/files/2024/06/Ting-et-al-1999.pdf
8. Bollo 2018（GDC）— https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions
9. Vice の開発者取材 — https://vice.com/en/article/the-developers-of-monster-hunter-explain-what-its-like-to-build-monsters
10. ヒットストップ（非公式）— https://wikiwiki.jp/nenaiko/%E3%82%B2%E3%83%BC%E3%83%A0%E7%94%A8%E8%AA%9E/%E3%83%92%E3%83%83%E3%83%88%E3%82%B9%E3%83%88%E3%83%83%E3%83%97
