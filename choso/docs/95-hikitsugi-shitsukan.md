# 95 引き継ぎ：6 質感（地上と大きな物、都の小物）　2026-12-30

枝は `claude/bamen`（全部 push 済み、`new-game` 取り込み済み）。詳しい記録は `81-bamen.md` の §14〜23。鎖と都の小物は一回り終えたが、**別の目の審査で「混ざっても分からない」は 0。合格ではない。**

## 1. 材の仕組み（`choso/dev/js/`）
- `engine.js` の `triMat(名, 目盛, {tint,bump,metal})`：三方向から貼る材。頂点は `position` と `nao`（法線と陰）。`metal` を渡すと、北の雪と汚れが掛からない。
- 質感の層は 38 で満杯。石積みは `masonry` 一枚の中身を土地ごとに入れ替える（`ISHI`・`ishiKaeru`）。木・鉄・切石の絵は `katachi/bamen/zai_yaku.py`、石積みは `ishi_yaku.py`、半分の写しは `hanbun.py` で焼く。
- `kusari_wa.js` の `SABI`（`sabi9`・`n9_`・`katamuki9`）：さびを高さ（m）として作り、色・荒さ・傾きを同じ高さから出す。鉄の物はこれを使い回す。
- 都は `tenkuu/ishi.js` の一つの式に材の番号の表（`HYOU`。29 は焼き物）。近くの応えは `tenkuu/komono.js` の `ZAI` を一行で差している。

## 2. 鎖の今の形と描き方
- `kusari_wa.js`：`wa(n,m)` が一輪（隣との間 4.7、真ん中 y=2.9）、`tetsu()` が材、`Kusari` が置き場。近さで四段（2,816・1,200・600・140 三角。12m・52m・150m）。影は近い二段。
- `kibutsu.js` の `_kusari` が輪を並べ、`nemoto` が根もとの石、`nuno` が結んだ布。きしみは 46m 以内で 8〜15 秒おき。天空の野は `tenkuu/no_ga_ki.js` が同じ `wa` と `tetsu({ma})` を使う。
- 残り：錨の鎖の上端が空で溶けて消える。鎖と石に当たりが無い。揺れと音は未確認。

## 3. 都の小物
- `tenkuu/komono.js`：いちばん近い段の形だけを、読み込みの時に式で起こす。`machi.js` が差し替える（14m まで、草は 8m まで）。`machi.bin` は焼き直さない。足す時は `KATA` に関数を一つ。元の葉などは `utsusu` で写す。
- 済み：taru・warezubo・yatai・gareki・taoredai・tou・hachi・tsubo・hata・hata_k（近くの画は未確認）・kusakabu。未着手：kanban・shokudai・isu・ki（葉が紙片に見える）。
- 都の部屋へ伝えた物は §23 の終わり。一番効くのは、床に転がる柱の胴の角ばり。

## 4. 置き方の表と道具（`katachi/bamen/`）
- 置き物の高さと傾きの差分：`awase.mjs` が `taka.bin`・`katamuki.bin`・`hashira.json`・`akari.json` を当てる。作り直す順は `tsunagi.md` §5・7。
- `kumu.sh <project_soul の写し> <出力>` で組み（cwd は /tmp）、`ateru.py` の当て布も当たる。本体の文を変えたら `ateru.py` の文も直す。「0 か所」と出たら組めていない。
- 検査：`kusari.cjs`（鎖の端）、`kusari_kazu.cjs`（三角・命令・記憶）、`ookii.cjs`（大きな物の目の場所を選ぶ）、`dougu/k4.cjs`（敵の埋まり）。

## 5. 撮り方
- `VW=844 VH=390 node hiraku.cjs <形> <口> 2`（`NODE_PATH=$(npm root -g)`）。「用意」が出たら `(__g.EG?.tobasu?.(),window.KARA=1,1)` で映画を飛ばす。
- 地上は `chikaku.cjs 口 頭 json`、都は `miyako.cjs 口 頭 json`（都の中の座標と、床の高さの見当）。いつものカメラは `asobi.cjs`。
- 頁は同時に三つまで。終わったら自分の頁だけ `kill -9`。
- 審査は、作っていない新しい代理二人に説明なしで。白黒で材を言わせてから、色を見せる。

## 6. はまった穴
- 組み立ての失敗に気付かず、古い束を撮っていた。`kumu.sh` の終わりの「files.json … 個」を必ず見る。
- 全部の式に効く名（`uBa`）と、部品の名がぶつかると、その式は黙って描かれない。`gl.getProgramParameter(p.program, gl.LINK_STATUS)` を `renderer.info.programs` で数える。
- 都を撮る時は `mode='wait'` のまま床が来るのを待つ。待たないと落ちて死に、都が片付く。
- 天空は z が雪の線より北。地上の材をそのまま使うと、上の面が灰色になる。
- 塵や土の縁を床より下げると、直線で切れて見える。
- 鎖の横の縮みは「空へ溶ける度合い」に使っている。太さの癖で縮めると霞む（必ず 1 以上）。

## 7. 大きな物の一覧（`81-bamen.md` §22 の表。画は `shinsa12/14`・`15`）
寄りで安い順：刺さった大剣 ken0〜2（25 本、1,188〜2,376 三角、箱を組んだだけ）→ 錨 ikari の爪 → 王冠 okan → 頭骨 dokuro → 空の骨の魚 sakana（黄色い板に見える）→ 大蛇の骨・肋骨 → 石の面・石の輪・巨人の手 → 船・大車輪・扉・目の柱・巻いた塔・浮島。未記入：都の大橋・大門、巨像・水門・鐘楼。鯨は撮っていない。

## 8. 次の一手
1. 転がる柱の胴を、都の部屋とどちらが直すか決める（docs/93 の「一続きだけ」に沿うならこちらが先）。
2. 大きな物は、鉄の三つ（大剣・錨・王冠）から。`SABI` を `kibutsu.js` の `mat` へ足し、大剣は形も作り直す。
3. 地上の目覚めの場（§21 の四つの指摘）、シダ・草・伸びる地面・石畳の島・雪の縁は、一続きの合格の後。
- 測っていない物：実機の重さ、束を作る時間、物の多い所での最大。
