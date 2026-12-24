# 188. 代わりの体：CC0 の VRoid の体から、風切の 3 体を組む（2026-12-23）

オーナーの指示「代わりの体を作り始めて」。発売を止めていたのは、体の元にした pixiv の見本 AvatarSample A・B・C の利用条件（有料・課金のあるアプリに同梱してよいかが本文から読み切れない。docs/114 §9.2）。その体を使わずに出せる形を作った。

**いまの状態**：3 体が動く。`?body=new` で切り替わる（タブを閉じるまで続く。`?body=old` で戻る）。既定は前の体のまま（2026-12-24、オーナー「前の体のまま待つ」）。

## 1. なぜこの道か

| 道 | 判断 |
|---|---|
| コードだけで造形する | 採らない。12-07 に試し、オーナーの判定は「失望レベル」（docs/95 §8.2・§12） |
| VRoid Studio で自作する | 今は採れない。Windows か iPad が要る（docs/01 2026-12-01） |
| **CC0 の VRoid の体を作り替える** | **採った**。同じ VRoid 製で、骨・部品の名前・表情の並びがほぼ同じ。服（合羽・頭巾・股引）は前から自作なので、替えるのは顔・髪・手・靴だけで済む |

## 2. 使った体と、許諾の証拠

| 風切 | 体と顔 | 髪 |
|---|---|---|
| B（凪） | HairSample_Female | 同じ体の前髪と、両側の尾を組み替えた高いポニーテール |
| A（定速会・猫足ほか） | 千駄ヶ谷渋（Sendagaya Shibu） | HairSample_Male の短い髪 |
| C（無風ほか） | HairSample_Male | 桜田史利矢（Sakurada Fumiriya）の髪 |

**確かめたこと**
- 4 つのファイルとも、VRM の中の meta に `licenseName: "CC0"`、`commercialUssageName: "Allow"` と書かれている（自分で読んだ）。前の A・B・C は `licenseName: "Other"`。`tools/body_cc0.py` は、CC0 と書かれていない体を読むと止まる。
- 写しの置き場（github.com/madjin/vrm-samples）の README は、VRoid の公式ヘルプを引いて、見本を「条件つき（A・B・C）」と「CC0」の 2 組に分けている。CC0 の組の説明は「This model can be edited and used freely. Copyright is waived」。

**確かめられていないこと**
- 公式ヘルプの本文（この環境からは 403）。README の CC0 の一覧は画像で、これも読めなかった。
- meta の `author` は空。置いてある物が公式の配布と同じファイルかは、照らしていない。
- → **オーナーに 1 つだけお願い**：公式ヘルプ「Do VRoid Studio's sample models come with conditions of use?」を開き、CC0 の一覧に HairSample（Female・Male）・千駄ヶ谷渋・桜田史利矢があるかを見る。問い合わせの返事を待つ必要はない。

元のファイルの sha256 は `assets/body/SOURCES.json`。同じ写しの `fem_vroid`・`masc_vroid` は第三者の作で CC0 ではないので使わない。

## 3. 作り方（作り直す時）

```
python3 -I tools/body_cc0.py <CC0 の .vrm の置き場> <作業>          # 3 体を組む
python3 -I tools/vrm_slim.py <作業>/B.vrm assets/body/B.vrm         # 軽くする（A・C も）
python3 -I tools/vrm_tex.py <作業>/B.vrm B <絵の作業> body          # 絵を取り出す
VDIR=assets/body node tools/vrm_tex.mjs <絵の作業> B,A,C            # KTX2 へ
X="&body=new" VDIR=assets/body node tools/hull_bake.js 1,2,3,4,5,6,7  # 線の殻（形を変えた時だけ）
```

- **大きさ**：頭の骨の高さを前の体に合わせた（1.32・1.352・1.552m）。動き・カメラ・間合い・得物の寸法は変えていない。
- **凪**（docs/94 §4 に寄せた）：藍の髪、生成りの元結で結んだ高いポニーテール（骨 6 節）、上が藍で下が海の青の瞳、瞳の下 1/3 の水平線。肌は外で滑る子の色へ少しだけ。
  - 尾は、斬った直後に口元へ巻きついたので、揺れを硬くした（stiffness 0.55→1.15、drag 0.35→0.5）。
- **立ち襟**：下の服は首の三角形の境で切れ、縁がぎざぎざに見えた。肌の絵に真っすぐな襟を描いて隠した。
- **無風の髪**：元は 24k 三角形。束の段を間引いて 16k。
- **重さ**：体・絵・線の殻を合わせて 11.9MB（前は 12.3MB）。S1 の同じ場面で、描画 105→92 回、三角形 97k→96k。
- **凪の尾**：腰まで届く長さ。16 の房ごとに長さと毛先の開きを変えた（同じだと、影絵でひとかたまりに見えた）。

## 4. 題字の影絵

起動の一枚目の影絵（`assets/brand/hero_run.webp`）も、前の体から焼いた絵だった。新しい体で焼き直した物が `assets/body/hero_run.webp`。

- `X="&body=new" BW=1500 BH=1900 DK=3.3 OUT=<置き場> node tools/en_bake_hero.js 5.95,5.97,6 120` → `python3 tools/en_hero_post.py <hero_6_120.png> <出力> 1100 0.45`
- 焼いた刀身は消し、幅 855 の台の x=35 に置く。刀の重ね（`.e2-sword`）は、つばと切先が合うように、index.html の `?body=new` の所で行列を掛けている。

## 5. 見た物

![前（上）と新しい体（下）](shots/body_cc0_before_after.jpg)

- 主人公：顔の正面と斜め、全身、滑る・斬る・弾く・避ける・一閃・跳ぶ。
- 相手：S1・S3・S5 に出る相手を得物ごとに全部（のべ 19 体）。顔・髪・頭巾・得物に崩れなし。
- 題字、S1・S3・S5・S7 の戦い。エラー 0。
- 回帰検査：下の §7。

## 6. 既定にする時の手順

1. `index.html` の頭の `window.KZBODY` を `v!=='old'` にする。体・権利の表示・題字の影絵は、全部この値を見ている。
2. `app/scripts/copy-web.mjs` の SKIP を `assets/body/` から `assets/vrm/` へ替える。`tools/swlist.js` の一覧も同じく替える。
3. 店の画 32 枚と App Preview を撮り直す（docs/182。今の物は前の体が写っている）。
4. docs/187 の 1（pixiv への問い合わせ）を消し、CC0 の一覧の確認に替える。

## 7. 回帰検査

2026-12-23、f4ab865 の `BODY_NEW` を真にした木で、26 項目 × 2 つの殻：**52 合格・0 不合格**。アプリの検査（copy-web・check-config・iap・cloud・cloud-merge）は、既定が前の体のままの木で合格。
