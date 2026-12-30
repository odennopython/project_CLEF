# 技術選定（2026-12-22）

## 結論
**いまは Three.js（WebGL2）＋ Blender 焼き込みで進める。iPhone 実機の速度と発熱を測ってから、製品版の土台を決める。**
形・質感・地形・動きの数値はすべて道具から書き出すため、土台を替えても持ち越せる。

## 比べたもの
| 候補 | 良い点 | 問題 |
|---|---|---|
| Unreal Engine 5 | 高性能機での写実に最も実績がある | 目玉の Lumen は iOS では動かないと公式文書にある（[Epic](https://dev.epicgames.com/documentation/en-us/unreal-engine/using-lumen-global-illumination-on-mobile-in-unreal-engine)）。編集環境が重く、制作に手元の機械が必須 |
| Unity 6 | iOS への出荷が最も滑らかとされる | 同じく手元の機械が必須 |
| Godot 4 | 無料で自由 | 広い写実3Dは不得手とされる |
| Three.js（WebGPU） | GTAO・SSR・SSGI など新しい効果はこちらだけに追加されている（[three.js #14051](https://github.com/mrdoob/three.js/issues/14051)） | 公式の手引きがまだ実験的と明記し、WebGL の方が速い場合もあるとする（[three.js](https://threejs.org/manual/pages/webgpurenderer)）。重い効果はスマホでは切るよう勧める解説が多い |
| **Three.js（WebGL2）** | 作ってすぐスマホで触れる。Claude が画を見て直せる | 手作りの範囲が広い。実機の上限は未計測 |

Opus 5.6 の発表前後に紹介された例も、この組み合わせに近い。Anthropic 社員によるマンハッタンの再現は Three.js 製（[Inven Global](https://www.invenglobal.com/articles/30341/100-claude-opus-56-agents-rebuild-manhattan-and-you-can-bike-through-it)）、発表で示されたゴールデンゲートブリッジは Blender 製（[Inven Global](https://www.invenglobal.com/articles/30314/claude-opus-56-and-sonnet-56-bring-sharper-3d-skills-to-game-devs)）。

## 画づくりの中身
- 人物：距離場で約15〜50万面を造形 → 8千〜2万2千面に減らし、凹凸・色・粗さを焼き込む
- 動き：手・足・刃の位置を書き、関節は逆運動学で計算。マントは布の計算
- 質感：土・草地・岩・石畳・樹皮・錆は [Poly Haven](https://polyhaven.com) の実写素材（CC0）を世界の色に揃えて使う。石積み・木・鉄・切石も実写（次の行）
- **地上の石積み・木・鉄・切石（12/29）**：いずれも [Poly Haven](https://polyhaven.com)、CC0。石積みは sandstone_blocks_05（Rob Tuytel）・stone_wall（Dario Barresi、Charlotte Baglioni）・medieval_blocks_03（Rob Tuytel）・rock_wall_08（Amal Kumar）・castle_wall_slates（Rob Tuytel）。木は rough_wood（Rob Tuytel）。鉄は rust_coarse_01、切石は rock_boulder_dry（どちらも Dimitrios Savva、Rico Cilliers）。焼く道具は `dev/katachi/bamen/ishi_yaku.py`・`zai_yaku.py`
- **天空の都の石（12/29、描いた絵をやめた）**：オーナー「都の壁、リアリティがなく、安い安いテクスチャのようです」。原因は、壁の欠けや染みが、計算で描いた絵だったこと。実写の石を撮った素材（いずれも Poly Haven、CC0）から焼き直した。焼く道具は `choso/dev/katachi/tenkuu/ishi/yaku.py`
- **天空の都の金物（12/29、描いた絵をやめた）**：前の絵は、黄色い下地に丸い染みを描いた物だった。実写の金属に替えた。[Poly Haven](https://polyhaven.com)、CC0：[metal_plate_02](https://polyhaven.com/a/metal_plate_02)・[rusty_metal_sheet](https://polyhaven.com/a/rusty_metal_sheet)・[rusty_metal_04](https://polyhaven.com/a/rusty_metal_04)（どれも 1k の diff・rough・nor_gl）。古い青銅の板に、滑らかな所は金箔、荒れた所は緑青と煤が残る絵を焼く。剥げと錆の形は、実写の粗さと色から取る。焼き方は `choso/dev/katachi/tenkuu/ishi/kin.py`。絵の枚数は増えていない（`kin_c.webp` 541KB、`kin_n.webp` 415KB）
  - 切り石の壁 `tk_tsumi`：[large_sandstone_blocks_01](https://polyhaven.com/a/large_sandstone_blocks_01)
  - 荒石（剥がれた所）`tk_ara`：[yellow_stone_wall](https://polyhaven.com/a/yellow_stone_wall)
  - 柱・像・段・敷石の肌 `tk_ishi`：[sandstone_blocks_04](https://polyhaven.com/a/sandstone_blocks_04)（目地の段を均した）
  - 敷石 `tk_shiki`：[stone_pathway_02](https://polyhaven.com/a/stone_pathway_02)（落ち葉の点を抜いた）。作者は Rob Tuytel（1・3 番目）、Sơn Nguyễn（荒石）、Amal Kumar（敷石）
  - 彫り `tk_hori`・象嵌の床 `tk_yuka2` は、自作の形に上の石の肌を重ねた
  - 汚れの形も、むらの式でなく実写の石の斑から取る。**式で描いた染みは、どれだけ細かくしても絵に見える**
- **獣と人でない敵の毛・羽・皮・殻（12/29、式の模様をやめた。[83](83-kemono.md)）**：すべて Poly Haven、CC0
  - 毛皮と、植える毛の房の筋：[street_rat](https://polyhaven.com/a/street_rat)（Sean Buckley。模型の絵の、毛の写っている所だけを使う）
  - 羽の羽枝の筋：[thatch_roof_angled](https://polyhaven.com/a/thatch_roof_angled)（茅の筋。羽の写真で CC0 の物は見つからなかった）
  - 蟹の甲：[lambis_shell](https://polyhaven.com/a/lambis_shell)（Kuutti Siitonen。巻貝の殻）
  - 裸の皮・脚・蛸の肌：[fabric_leather_02](https://polyhaven.com/a/fabric_leather_02)、[coral_gravel](https://polyhaven.com/a/coral_gravel)、鼻と口の中：[brown_leather](https://polyhaven.com/a/brown_leather)・[leather_red_03](https://polyhaven.com/a/leather_red_03)
  - 嘴・骨・歯：[worn_rock_natural_01](https://polyhaven.com/a/worn_rock_natural_01)、角と蹄：[bark_willow_02](https://polyhaven.com/a/bark_willow_02)
  - 房と羽の切り抜きの輪郭は自作
- 光：低い夕日の逆光。空・霧・水面が同じ式を使う。HDR で描いて滲み・光芒・色調整
- 草：位置を GPU が決め、プレイヤーの周りだけに約1万5千株
- 負荷：1画面およそ100〜190回の描画命令、影も含め約50万〜100万三角形。重いときは解像度を自動で下げる

## 次に画質を上げる順番
1. 建物への照り返しの焼き込み
2. 実機に余裕があれば、接地の陰（GTAO）
