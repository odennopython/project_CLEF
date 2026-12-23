# 潮葬（ちょうそう）— 仮題

スマホ向け・買い切りのソウルライク。海の退いた島を歩き、鐘で潮を動かし、沈んだ王国の主たちを葬る。
『風切』とは独立した作品で、このフォルダだけで完結する。

- `game/` … 遊べる試作（ブラウザで `index.html` を開く。ファイル直開きではなくサーバー経由）
- `tools/` … 造形と焼き込み。`bake_chars.py`（人物）`bake_env.py`（建物・岩・船・武器）`bake_tex.py`→`bake_photo.py`（質感。この順に実行）`bake_terrain.py`（地形）
- `docs/01-research.md` 事前調査 ／ `docs/02-design.md` 設計 ／ `docs/03-tech.md` 技術選定

道具の準備：Python 3.13 で `pip install bpy numpy scipy scikit-image pillow`。
地形は `game/assets/level.json` の道筋と共有しているので、道を変えたら `bake_terrain.py` を実行する。

体の動きの出典：The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

素材の出典：Poly Haven（CC0）の brown_mud_03 / grass_path_3 / rock_face_03 / cobblestone_floor_04 / bark_willow / rusty_metal_04 / rock_boulder_dry。three.js r187（MIT、`game/vendor/THREE-LICENSE`）。人物・建物・武器・動き・音はこの作品のための自作。
