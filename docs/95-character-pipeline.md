# 95 人物の制作の道筋（コードから作るオリジナルの人物）

状態：**道筋は端から端までつながった。質は合格に遠い**（§6）。試しの 1 体は `prototype/slice2/assets/vrm_orig/nagi.vrm`、ゲームでは `?orig=1` で主人公に入る（既定は今の見本のまま）。

## 1. 道具（2026-12-07 に確かめたこと）

| 道具 | 結果 |
|---|---|
| Blender as a module（pip の `bpy` 5.3.0、Python 3.13） | 動く。頭なし（headless）でメッシュ・骨・重み（bone heat）・QuadriFlow・voxel remesh・形のキー・書き出しまで可。**描画（Eevee/Workbench）は不可**（libEGL が無い）→ 見た目の確かめは Chromium（playwright）で three.js に描かせる |
| blender.org からの本体の取得 | 不可（proxy が 403） |
| VRM-Addon-for-Blender（saturday06、commit a10784be、2026-12-06） | 動く。使用許諾は MIT OR GPL-3.0-or-later（リポジトリの LICENSE 表記）。アドオンは作業の道具で、書き出した VRM には含まれない。`addon_utils.enable('io_scene_vrm', default_set=True)` で有効にする（`register()` 直呼びは設定の不足で落ちる）。置き場は既定 `/tmp/claude-0/addons/io_scene_vrm`（環境変数 `VRM_ADDON`） |
| numpy・scikit-image（marching cubes）・Pillow | 動く |

## 2. 手順（`prototype/slice2/tools/charbuild/`、再現できる）

```
python3 tools/charbuild/build.py assets/vrm_orig/nagi.vrm       # 30 秒前後（重い段は CB_CACHE に置く）
node tools/charbuild/preview.js assets/vrm_orig/nagi.vrm shots/charbuild/x.jpg body,face   # 三面・顔の寄り（ゲームの celMat で描く）
node tools/charbuild/gamecheck.js x k_parry,k_slash,k_struck,k_tumble side,face           # ゲームの中で 0.1 秒刻み
```

1. 形＝距離の場（`sdf.py`・`body.py`・`head.py`）。胴は高さごとの超楕円の輪切り（`loft_y`）、頭は前後で奥行きと丸さを変える輪切り（`loft_y2`、頭頂は頭蓋の楕円体の輪切りでつなぐ）、手足は芯の折れ線の round cone の掃き（`sweep`、膨らみの出ない k=0）。寸法は `body.PARAM`・`body.J`（関節）・`head.HEAD`。
2. marching cubes（狭い帯だけ）→ voxel remesh → 間引き → QuadriFlow（左右対称）→ 場の 0 へ寄せ直し＋均し（`mesh.py`）。手は 1mm で別に作り、手首で切って体へ橋渡し（指がつながらないため）。
3. 骨（`rig.py`）：VRM 1.0 の humanoid の名前・親子のまま。位置は見本 B に近づけてある（motion.js・rival_motion.js の目標が `Rig.s` 倍で合う）。重みは bone heat。
4. 顔（`face.py`）：目・眉・口は「整えた帯」の格子の板に描いた絵（頭の面へ投げる）。表情は形のキー（blink・blinkLeft/Right・happy・angry・sad・relaxed・surprised・aa/ih/ou/ee/oh）を VRM の表情へ結ぶ。
5. 髪（`hair.py`）：厚みのある束（レンズ形の輪切りを芯に沿って並べる）。芯は頭の場で外へ押し出してめり込まない。下に頭皮の殻。揺れ物はポニーテール・横の房・前髪の 2 束（VRM spring bone、当たりは頭・首・胸・上腕）。
6. 服（`cloth.py`）：**今は体の面を部位で塗り分けただけ**（上着・短パン・靴）。
7. 絵（`tex.py`）：nagi.js は材質の色を捨てて絵だけをアトラスへ詰めるので、色は全部絵に描く。材質の名前で種類が決まる（`_EYE`、`Face_00…SKIN`、`HAIR`、`SKIN`、`CLOTH`）。

## 3. ゲームとの合い方（`gamecheck.js`、t2）

- 読み込み・nagi.js の作り替え・アトラス（2048）・顔の閾値の絵・線の殻の LOD・本体の簡略版（bodyLo 約 6k 三角形）・cache.js：エラー無しで通る。表情 18 個が読める。
- motion.js は手を入れずに動く（滑走・構え・弾き・斬り・崩れ）。刀は手に付き、マフラー（chars.js の Cloth）も付く。
- 三角形：19,149（体 4,639 面・顔 2,169・髪 2,564・頭皮 457。四角を含む面の数で、三角形の合計が 19k）。予算 2 万以内。絵は小さな絵の組（アトラスで 1 枚）。
- `chars.js` の変更は読み込みの切り替えだけ（`ORIG`、`ORIG_VER`＝作り替えの置き場の鍵）。

## 4. 画（`prototype/slice2/shots/charbuild/`）

- `t0_*`：髪・服の無い最初の通し。`t1_hair.jpg`・`t1b_hair.jpg`：髪の束の 1 回目・2 回目。
- `t2_body.jpg`：三面（描いた服）。`t2_k_{parry,slash,struck,tumble}_{side,face}.jpg`：ゲームの中の 0.1 秒刻み。

## 5. 残り（大きい順）

1. **服が別のメッシュでない**：体の塗り分けなので、袖口・裾・襟の厚みも段も無く「全身タイツ」に見える。体から離した殻＋縁の厚み＋隠れる肌の削除（三角形も減る）が要る。
2. **顔の絵が古い**：目は 2000 年代の描き方（白目の大きい・まつ毛の太い線）。今の商用（ZZZ・鳴潮）の目は、上まぶたの太い影の帯・虹彩の多層の階調と映り込み・下まつ毛の省略・二重の線の細さで出来ていて、まだ届かない。鼻・口も最小限。
3. **股・脚の付け根の変形**：大きく開く崩れ（k_tumble）で短パンの縁が崩れる。bone heat のままで手直しの重みを入れていない。
4. 髪：前髪の先が尖りすぎ、束の数が少なく隙間が見える所がある。face 視点の寄りで髪の上に白いぎざぎざの帯が出る（原因未確認：頭皮の殻の縁か顔の閾値の範囲か）。
5. preview.js の色が sRGB に直っていない（ゲームより濃く見える）。

## 6. 質の天井（率直に）

基準（2026 年の商用アニメ調ゲームと並べて恥ずかしくない）には**遠い**。今の画は「動く素体」で、見本（VRoid）にも顔・服の作り込みで負けている。
天井の正体は道具より**手と目の往復の回数**：商用の人物は、造形師がまぶたの 1 本の線・襟の厚み 1mm を画を見ながら何百回も直して出来る。ここは「数値を書く → 頭なしで描く → 画を読む」の往復が 1 回 30 秒〜数分で、形の微調整の回数が桁で足りない。距離の場の造形は滑らかな体には向くが、服のしわ・襟・髪の流れの「描いた形」には向かない。
超える案：(a) 顔の目・口は 3D で作らず、描いた絵（2D の原画）を高い解像度で用意して貼る（顔は絵の質がほぼ全て。原画の出来が天井になる）。(b) 服・髪は距離の場をやめ、断面の曲線（スプライン）で一つずつ組む「型紙」方式の道具を作る（同じ型を他の人物に使い回せる）。(c) 最終の質はオーナーか造形の担い手が Blender で直す前提にし、ここの道筋は「骨・重み・表情・揺れ物・ゲームへの入れ方」の自動化に絞る（こちらは確かに出来ている）。
