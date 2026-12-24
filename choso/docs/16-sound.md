# 音

**状態（2026-12-23）：人はまだ一度も聴いていない。作った側は音を聴けないので、良し悪しは何一つ確かめられていない。** 数値と画像で見られるのは、割れ・継ぎ目・立ち上がり・大きさ・帯域だけ。人が聴いて通すまで、すべて「未解決」。

## 狙い
1. 自分の体が鳴る：足は着いた瞬間に、着ている物は部位の加速度から、息は持久から。
2. 場所が鳴る：風は高さと開け方、海は岸までの距離、響きは囲まれ方で決まる。同じ並びを繰り返さない。
3. 斬る・受ける・弾くが、音と触覚の両方で別物になる。
4. 鐘：一つずつ別の高さと部分音。打てば近隣の鐘が音速の遅れで応える。
5. 公平：敵の技は、判定の0.35秒より前に、技ごとに違う形の音で始まる（`design/sound.json` の tells）。

## 動きと場所から鳴らす仕組み（`game/js/audio.js` の `frame`）
| 層 | 何から決まるか |
|---|---|
| 足音 | `f.feet[].on`（足を留める層）か獣の `legs[].pl` が着いた瞬間。素材は歩ける部品・道・傾き・土地。濡れた靴は十数歩で乾く |
| 板・鎖・革・布 | 胸と手の速度・加速度が溜まり、溢れるたびに一粒。静かに立てば黙る |
| 息 | 持久の減りと走りで深く速く。戻りは遅い。走る間は二歩で吸い二歩で吐く。持久が尽きると吐・吸・吐 |
| 心音 | 命が3割を切ると。世界の高い音も落ちる |
| 風 | 高さ・囲まれ方・天井・ゆっくり変わる強さ |
| 海 | 周り12方向×8距離で岸を探す。遠い海と波打ち際を別に鳴らし、波は岸の位置から |
| 潮 | 水面の速さ。止まった後も22秒かけて流れが収まる |
| 点の音 | 土地ごとの表 `LAND`。潮・囲まれ方・時間で出方が変わる |
| 響き | 周り8方向と上4方向の線で囲まれ方を測り、8種の部屋を交差 |

予算：復号済みは効果音12MBまで＋環境（24kHz）＋曲（6秒ずつ）。合計は `A.stats.mem` で読む。

## 音楽
**動機**：引き潮の形は旋法の 5 ♭6 2 1（ラ・♭シ・ミ・レ）、満ち潮の形はその上下の返し 1 7 4 5（レ・♯ド・ソ・ラ）。同時に鳴らすと、空5度→減7度→短3度→空5度 と閉じる。題と、主の後半と、鎮魂で二つが重なる。

| 土地 | 旋法 | 動機の形 | 主な楽器 | 拍 |
|---|---|---|---|---|
| 漂着の島 | D エオリア | 5 ♭6 2 1 | 独奏チェロ、鐘 | 4/4（12拍の句） |
| 白塩の原 | A ドリア | 5 6 2 1 | オーボエ、弓のプサルテリウム、硝子の縁 | 3/4 |
| 葦の沈み森 | E フリギア | 5 ♭6 ♭2 1 | 低い笛、木琴、弓で擦った鉄琴 | 5/4 |
| 段々の王都 | C 和声短音階 | 5 ♭6 2 1（讃歌で長調） | 合唱、オルガン | 4/4 |
| 黒砂の炉浜 | G 8音音階 | ♭5 5 ♭2 1 | 低い金管、金床、箏の仲間 | 4/4、主は 7/8 |
| 大裂け目 | B リディア♭7 | ♯4 5 2 1 | 低い弦の独奏、擦った銅鑼、水の楽器 | 4/4、主は 6/4 |
| 霜鳴きの嶺 | A の空5度 | 5 ♭7 2 1 | 女声、独奏ヴァイオリン、手鐘 | 4/4 |

- 主の曲は、その土地の動機から作る。前半は刻み→動機→合唱→対の旋律→息の間→全奏。後半は高く移し、返しの動機を金管が重ねる。
- 始まりの島の歌 `shima_field`（`tools/sound/shima_uta.py`、輪にしない）：この島では、呼んでも返事が来ない。鐘の動機を独奏チェロが言いかけ、いつも最後の一つ（主音）の手前で止まる。沖の側からヴィオラが半分だけ返して消え、足りない一音は、終わりに遠いホルンで着く。鐘の音は入れない（本物の鐘と紛れるため）。目覚めてから45秒は鳴らさない。鐘に跪いて立てば、その6秒後。襲われたら引く。
- 鐘のもとの曲 `rest`：竪琴と二本の弦。跪いている間だけ。
- 鳴らす時（docs/19 §13）：地方に初めて入った時に40秒（始まりの島だけは約1分の歌を終わりまで）、休む間、主、`A.view()` で呼んだ眺め。探索の曲の危険の層（b）は、鳴らす所が無いので外した（譜面は `tracks.py` の `field` に残る）。
- 台帳は `design/music.json`。`candidate` は書き出しただけ、`planned` は未作成。合格（ready）は審査役が付ける。

## 絵と音（`game/js/hibiki.js`。効果の作り直し docs/36 と対）
決まり：**粒・火花・欠片・輪を描く口に、音を付ける。** 描く側は音を知らなくてよい。新しい技が `dust()` を呼べば、足もとの材の音が鳴る。画に出て音が無い所を、仕組みで無くす。
- つなぐ所は一つ：`A.tsukeru(FX, KZ, 起きている仕掛けの一覧, naka)`（game.js、KZ を作った直後）。仕掛けの噴き出しは `plume` に種類の名 `kind` が要る（mech/base.js）。
- 出来事はコマの終わりに一度に決める。同じ所で似た音がもう鳴っていれば、粒だけを 9dB 小さく足す。
- 体が倒れる・膝をつくのは、胸が落ちて止まった瞬間を見て鳴らす。動きの名は見ないので、どの骨組みの生き物でも、新しい倒れ方でも合う。
- 検査：`tools/light.sh node tools/ux/check_hibiki.mjs`（本編をそのまま動かし、絵が出た時に音があるかを数える。9割未満か、無音で倒れる体が一つでもあれば不合格）。
- 素材：`tools/sound/build_koka.py` → `koka_pack.py`。`koka`（始まって2.5秒後に読む）と `naga`（噴き出しの近くで初めて読む）。元は、下の「使う」にある CC0 の録音と計算だけ。

| 画に出る事 | 前 | 今 |
|---|---|---|
| 人や獣が倒れて地面に着く | 無音 | 着いた瞬間に `ochi`（砂・塩・雪・板・石・砂利・泥・草・水で9種）＋鎧 |
| 膝から崩れる | 無音 | `hiza`（硬い床・柔らかい床）＋小さな蹴り |
| 転がりと着地の蹴り砂 | どの土地でも同じ擦れ1種 | `keri` 9種×5 |
| 走り・踏み込みの蹴り | 足音だけ | 足音の下に `keri` を薄く（docs/36 の `FX.keri` が入ると鳴る） |
| 土煙 | 27%が無音 | 全部に材の音。大きい土煙ほど低く |
| 弾き | 相手を問わず1種 | 重い相手 `haji_tsuyo`／木の柄 `haji_ki`／爪と殻 `haji_kara`／鉄は前の物。**刃の余韻が1.4秒続き、次の一撃が重くなる間と同じ長さで消える** |
| 受け | 鉄の音1種（木の音は在るのに選ばれていなかった） | 鉄・木・爪と殻＋足が滑る音 |
| 火花 | 当たりの音だけ | `hibana` |
| 塩・氷・殻・灰・泥・木・墨の体を斬る | 全部「肉」 | 当たりの素材を中身で選び（`naka`）、割れて落ちる `kuda` 9種を重ねる |
| 壁を斬った欠片 | 当たりだけ | ＋`kuda` |
| 坂を滑り落ちる・押されて滑る | 無音 | `suberu`・`keri` |
| 湯気・焼けた噴気・炎・毒・雪煙・砂・水・灰・泡・風の噴き出し | 噴く瞬間に一度だけ（毒は、吸い込んだ時の息だけ） | 噴いている間ずっと `naga`（近い三つ）、立ち上がりに `jet` |
| 広がる輪 | 無音 | 出た時の低い唸り `wa` と、足もとを抜ける風 `wa_by`（docs/36 の `FX.wa` が入ると鳴る） |

## 一人ずつの曲（主と、葬る相手）
道具：`tools/sound/nushi.py` と `nushi_roku.py`（譜面。`nushi_roku.py` は六つの土地の主）→ `nushi_pack.py`（mp3 と台帳）。検査：`tools/sound/kiku.py`（音の数）、`tools/ux/check_tsunagi.mjs`（つなぎ）。**人はまだ聴いていない。**

決まり
1. **曲は、その人の事の芯を拍と音で言う。** 名を変えても成り立つ曲は作り直す。
2. **前半と後半は、拍・調・和音の並びを同じにする。** どの小節の頭でも乗り換えられる（`shift`）。長さの違う二曲は `cyc`（和音がひと回りする秒）と `to`（前の区切り→後の区切り）で結ぶ。
3. **戦いの合図と同じ音色を、その人の曲で使わない。** 父の曲に木を打つ音は無い。母の曲に軋みと木の桶は無い。心音は主人公の瀕死の合図なので、どの曲にも使わない。弾きと紛れる金床も使わない。
4. **計算の声に、言葉を読ませない。** 子音が無いので、言葉でなく唸りに聞こえる。言葉の抑揚は楽器がなぞる（オルドレクの名は低い弦と鎖）。合唱は「あ・お・う」の和音だけに使う。
5. 合図の音（戸の内側の床板・返事・滑車・床を突く音・灯の鳴る音）が鳴る間、曲だけを8dB下げる（`nuki`、名の一覧は `AIZU`）。
6. 相手の命が三割を切ると、もう一枚重ねる（`<人>_x`）。どの和音にも乗るよう、主音と五度だけで書く。
7. 終わり方は三つ。**葬る**：本物の最後の音（返事・滑車）が鳴り終わってから、余韻（`<人>_end`）。**力で倒す**：父と母は無音。内側の弱い三度と、独りで鳴る滑車だけが残る。**死ぬ**：`death`。起き上がったら3秒で引く。
8. 泣かせない（27 §10）。余韻は一節だけで、盛り上げない。
9. **別人の後半を鳴らさない。** 本人の曲が無い主は、その土地の代わりの主の曲（`nushi_<土地>`）で最後まで行く（`bossTrack`）。
10. 量は「一度に読む量」で縛る：近づいてから読む曲の総量は45MBまで（いま約33MB）。同時に開く曲は2曲まで（先読みも、三割の層も数える）。題名までに曲は読まない。
11. 後半の曲が静まる所の手前で殻が割れた時は、一まとまり歌ってから引く（台帳の `yoyu`＝[ここから, ここまで, この小節から入る]。父の後半だけ）。
12. 聴き女オルス（葦）は無音で戦う（`DAMARU`）。足もとの音を鳴らして誘う主なので、曲が耳を塞ぐ。

| 人 | 事の芯 → 曲の形 | 調・拍 | 前半 | 後半 |
|---|---|---|---|---|
| 錨の司教 オルドレク | 送り帳に全員の名を書き、最後の行に自分の名。日付は空いたまま。鎖の溝は足もとから先へ進まない → **低い D が一歩も動かず、和音だけが上を通る。低い弦が、一小節に一人ずつ、名の抑揚（低・高・高・低）をなぞり、呼ぶたびに鎖が鳴る。八人目は鎖だけが鳴って、名が無い** | ニ短調 4/4 88拍 | 八分の刻み、ホルンとトロンボーン（前からの曲） | 刻みが三連の波に変わる＝床に潮が満ちる。最後の32拍で、引き潮の形（5 ♭6 2 1）と満ち潮の形（1 7 4 5）が重なる。余韻で、空いた行に五つの音の名が入る |
| 漁師の父 | 三つ打つと4.2秒遅れて三つ返る。待ち切れず次を打つので、一度も聞いていない → **九拍で一まとまり。打つのは0・1・2拍、返事は8拍目から。次の三打が返事の二つ目に重なる** | ト短調 3/4×3 一拍0.72秒（返事の三つの間と同じ） | 三打を低い弦と太鼓とトロンボーン。次の釘へ急ぐ細かい刻みが、返事（竪琴）を埋める。七つ目のまとまりは、三つで止まれず九つ打つ | 金管と太鼓の壁が消え、チェロが打つ間にだけ歌う。七つ目では**打たずに待つ。無音の中へ返事だけが来る** |
| 井戸の母 | 十三本目の綱の家を待つ。綱は十二本 → **八分の十三拍子。滑車が四回まわり、十三個目で全部の音が止まる** | イ短調 13/8（3+3+3+3+1）八分＝216 | 上がって下がる刻み＝釣瓶の行き来。低いヴィオラとクラリネット | 同じ綱の上に子守の歌（テナーリコーダー、独奏ヴァイオリン）。最後の二小節だけ、十三個目に小さな鐘が鳴り、また空く |
| 白塩の灯守 | 沖から戻るはずの小舟は三つ → **高い硝子の灯が、左から右へ通り過ぎる** | イ ドリア 3/4 132拍 | 灯は七拍ごと。三拍子と決して揃わない（誰も見ていない灯） | 灯が六拍ごとに揃い、オーボエ、ホルンの順に舟が歌い出す。三つ目は二度呼んで途切れる。余韻で三つ揃う |
| 渡し守 ヤソ | 床を突く数が次の手を告げる → **数えるのは遊び手なので、曲に打つ音を一つも入れない。漕ぐ息（三拍で引き、二拍で戻す）の大きさだけが拍** | ホ フリギア 5/4 104拍 | 漕ぎが揃い、二小節ごとに二枚の銭（鉄琴の二音） | 引き始めがずれ、銭が消え、クラリネットとチェロが歌う |
| 水鏡の二人 | 一人は水の影。本物の足もとにだけ輪が立つ → **旋律をファを水面に上下に返すと、同じ調の中へそのまま映る。本物の音のあとにだけ、竪琴の輪が三つ** | ハ短調（自然） 4/4 108拍 | 本物（左の弓とオーボエ）が一小節、影（右の笛）が逆さに返す | 影が同じ弓になり、一小節遅れで重なり続ける。余韻では、もう誰も返さない |
| 炉の乳母 カグラ | 鐘が割れるたび、銅・金・髪・声、最後に自分を足した → **八分の七の揺り籠。八小節ごとに一つずつ足し、そのたびに割れた鐘が鳴る** | ヘ短調 7/8（2+2+3） 八分＝240 | 低い金管 → 鉄琴 → 弓の刻み → 合唱 → 全部 | 子守の歌が通り、足した物を逆の順に返す。余韻で、割れていない鐘 |
| 底荷の番 ウロ | 走り出したら曲がれず、石に当たって止まる → **音階をまっすぐ下るだけの線。左右に転がり、六拍走って当たり、そこで全部が止まる** | ロ リディア♭7 4/4 112拍 | 下る線だけ。当たるたびに大きな一打 | 昇る線と下る線が両側から走り、同じ音で出会って当たらずに止まる（釣り合い） |
| 帰らぬ船長 シグレ | 日誌は「本日、出帆」が数えきれない → **十一小節。船出の呼び声が主音へ着く所で和音が外れ、三小節の雪で消え、また同じ頭から** | 嬰ヘ短調 4/4 152拍 | 四度繰り返し、一つずつ楽器が減る | 独奏ヴァイオリンが雪の中でも歌い続け、着く一つ手前で止まる。余韻で初めて着く |

### 代わりの主の曲（土地ごとに一つ）
本人の曲が無い主（約170体）は、土地の主の曲を借りていた。その土地の代わりの主の曲 `nushi_<土地>_p1` と三割の層 `_x` に替える（`tools/sound/nushi_tochi.py`）。一人ずつの曲より小さな編成で、合唱とオルガンは使わない（本人の曲を格上に聞かせるため）。後半は無く、三割で一枚重なるだけ。戦いの後40秒は、探索の曲を始めない。

| 土地 | そこで人がしていた事 → 曲の形 | 拍 |
|---|---|---|
| 漂着の島 | 流れ着いた物の浜 → 低い弦とファゴットの歌が途中で波に持って行かれ、遠いホルンで同じ切れ端が打ち上がる | ニ短調 3/4 96拍 |
| 白塩の原 | 塩を割り、運ぶ手 → 弾いた弦と短い弓だけの乾いた音。伸びる音はオーボエ一本 | イ ドリア 4/4 118拍 |
| 葦の沈み森 | 聴かないための道具を外せない → どの節も四つ目の拍で塞がれ、五つ目は水だけが残る | ホ フリギア 5/4 112拍 |
| 段々の王都 | 何もかもが対で、片方が欠けている → 行列の太鼓は左だけが打ち、右の返事は空いたまま。最後に一度だけ返る | ハ短調 4/4 88拍 |
| 黒砂の炉浜 | 声を渡し、合図で用を足す → 低い金管が一人で呼び、残りが同じ三打で応える | ヘ フリギア 8/8（3+3+2） 八分＝252 |
| 大裂け目 | 落とした物の音が低くなって返る → 歌を二拍遅れて、四拍遅れて一つ下で追う | ロ ミクソリディア風 6/4 108拍 |
| 霜の嶺 | 凍った手足 → 歌は一音ごとに固まり、短い弓で割れる。二つ目の節だけ溶けて長く歌う | 嬰ヘ短調 4/4 144拍 |

楽器の録音は VSCO 2 CE と VCSL（どちらも CC0、下の「使う：楽器の録音」）。声と鐘は計算。外の曲・旋律の引用は無い。

小さなスピーカーで歌が残るかは `tools/sound/chiisai.py 曲名…`（土地の7曲。200Hz 以下を切った音で、音符ごとに旋律の倍音が伴奏より出ているかを数える）。オルドレク前半の低い濁りは `tools/sound/nigori.py` で引いた（80〜250Hz を4〜10dB、溜まった時ほど深く）。

作り直し：`tools/heavy.sh python tools/sound/nushi.py 曲名…` → `python tools/sound/nushi_pack.py game/assets/audio game/assets/audio/music.json 曲名…`。録音の束（bank）が無ければ `moto.py` が要る分だけ元の録音から切り出す。

## 技の前の声（予兆）
道具：`tools/sound/build_shu.py`（体の作りごとの8組と、今ある組の足りない技）→ `koka_pack.py`。引き方は `game/js/koe.js`、割り当ては `index.json` の `foes`（[組, 高さ, 1なら鳴かない種]）。検査：`KOE=詰める前の npy の場所 python tools/sound/kiku_koe.py`（形と、はじめの0.35秒だけでの聞き分け。元の音と、200Hz 以下が出ない小さなスピーカーの音の両方）、`tools/check_koe.mjs`（声の無い技）。**人はまだ聴いていない。**

形だけで次の技が、声の質で相手の体が分かるようにする。新しい8組と、足した声は、形を同じにそろえた。

| 名 | 技 | 形 |
|---|---|---|
| `tate` | 縦に落とす | 上がって、強く明るくなる |
| `yoko` | 横に払う | 長く下がる声と、擦れ |
| `tsuki` | 突く・噛む | 短く二つ、二つ目が高い（間0.185秒） |
| `tsukami` | 掴む | 吸う息。急に止む |
| `nage` | 投げる・撃つ | 高く、細かく刻んで速まる |
| `ji` | 地を打つ・唱える | 低い震え。頭が一番強い |

| 組 | 体 | 材（計算） |
|---|---|---|
| kara | 甲と節 | 殻の節が順に当たる |
| mushi | 羽虫の群れ | 羽音の高さ |
| hebi | 長い体 | 鱗の擦れと細い息 |
| tori | 鳥・鱏・蝙蝠 | 羽ばたきと、羽の裂け目の笛 |
| ushi | 大きな四つ足 | 喉で震える鼻息 |
| numa | ぬめる物 | 泡 |
| ki | 根を張る物・木の体 | 軋みの溜まりと滑り |
| iwa | 岩と金物の大きな体 | 岩の擦れと、吊った鉄 |

声の元は、下の「使う」に在る CC0 の録音（獣・怪物・屍の束）だけ。元からある組（兵・騎士・弓・僧・溺れ人・巨人・猟犬・主）の技の声は変えていない。足りない技だけ足した（兵：掴み・投げ・地、巨人：突き・掴み、溺れ人：掴み・投げ、僧：掴み、猟犬：縦）。

**危ない音を立てる混ぜ方**（`_kiken`・`hikae`）：届く所でこちらを狙う敵の予兆は+3dB、画面の外と背中は+5dB、主は+2dB。遠い敵は−3dB。その間だけ、曲と環境を4.5dB 控える（鐘や弾きの、もっと深い下げが効いている間は触らない）。

## 土地が生き返る時の音（`A.hashiru`・`ato.js`）
主が鎮まって3.2秒後から、画の変化（灯・人・煙。`ato.js` の `HAYA`＝秒速55m）と同じ速さで、音が外へ走る。葬った時は、塩が割れる音と草が起きる音。力で倒した時は、風だけ。
- 資料（`design/ato.json`）の `oto` は、変化がその場所へ届いた瞬間に必ず一度鳴り、その後は `every` の間で鳴る。
- 続けて触れ合う音（鳴子など）は、一打ずつ並べず、一まとまりの素材にする。間引き（同じ音は1秒に三つまで）で欠けるため。
- 検査：`tools/light.sh node tools/ux/check_ato_oto.mjs`（本物の世界で、葬った所から0〜199m に立ち、届く時刻と鳴った時刻を比べる）。

## 仕事をしながら漏れる音（`game/js/uta.js`）
葬れる人が、手を動かしながら口笛を吹き、歯の間で息をし、道具で拍を打つ。言葉も声も作らない。**その拍の中に、その人の「手が仕事へ戻る瞬間」（`shizume.js`・`people.js`）と同じ癖を入れる。** 画面では何も言わない。
- 遠さの三段：20m＝誰か居る（口笛と道具の芯）／8m＝何をしているか（歯の息、響かない打ち、足）／3m＝拍の癖（指、吸って吐く）。手がかりそのものは 8m で足りる。
- 節は島の歌（`shima_field`）と同じ切れ端。誰も、最後の一つ（主音のレ）まで吹かない。
- 順番は予兆の次（`pri` 7.5）。26m 以内で誰かが襲って来たら止み、静まって6秒後に戻る。
- 口笛・歯の息・吸う息は計算（`tools/sound/build_uta.py`）。足と響かない木槌は、今ある CC0 の録音から。息は `breath` の録音。
- 検査：`tools/light.sh node tools/ux/check_uta.mjs 170 mura_hata`（初めの三人は一人ずつ、170秒以上。残りは二人ずつ、秒は要らない。音だけを聞いて瞬間を当てられるか、三段、戦いで止むか）。

| 人 | 仕事の間に聞こえる事 | 戦いの中の同じ癖 |
|---|---|---|
| 機を織る女 | 手が止まっている間の終わりに、足で三つ踏む。0.45秒後に織り始める | 刃が三度当たると、手が機へ戻る |
| 舟大工 | 最後の二打だけ響かない。口笛もそこで切れ、歯の間で吸って、指で継ぎ目を確かめる | 二度続けて空を打つと、継ぎ目を確かめる |
| 鍵の男 | 歩く間は鍵束と口笛。戸の2.6m手前で、両方が止む | 戸の傍で手が空くと、錠を試す |
| 荷を預かる女 | 札を受け取らずに遠ざかると、上がる二音で呼び止める | 離れる者へ、札を差し出す |
| 老女 | 近くで動く者が居ると黙る。じっとして2.4秒で、吸って歌い出す | 誰も打って来ない間があると、小さな服の丈を測る |
| 綱の番 | 相方への合図を二つ吹き、返事を2.4秒待ってから、綱を締める | 誰も打って来ない間があると、綱へ手が戻る |
| 長 | 籤を四つそろえ、五つ目だけ重い音で引き、息を止める | 五度に一度、籤を引く |
| 鐘直しの鍛冶 | 刃が鳴ると口笛が止み、掌で鐘を押さえる鈍い音 | 刃の音がすると、継いだ鐘を隠す |
| 魚の女 | 竿に手が触れている間だけ歌う。歩く間は無音 | 干し場のそばで、手が動く |
| 宿の主 | 寝床を敷く間だけ歌う。運ぶ間は息だけ | 寝床のそばで、手が動く |
| 棺屋 | 板を重く一つ置き、その後、指で三つ測る | 大きな一打の後に、板を当てて測る |
| 漁師の妻 | 結んだ糸をほどき、手が空になると、吸って止まる | 投げた網が空だと、中を覗く |
| 浜：墓掘り | 近くで動く者が居ると息だけ。じっとすると、歯の間の節が戻る | 誰も打って来ない間があると、掘る |
| 浜：網の手 | 近づくと手が止まり、離れるとすぐ錘が鳴り出す | 離れる者が居ると、網へ手が戻る |
| 浜：板の人夫 | 鋸を空で二度引いてから、木に当てる | 二度続けて空を打つと、板へ戻る |
| 浜：水夫 | 船板を三つ叩き、返りを聞いてから鋸を当てる | 刃が三度当たると、船板へ戻る |
| 浜：子の父 | 起こさないように弱く打ち、小舟へ「しー」と二度、息を吐いて撫でる | 小舟のそばで、手が動く |
| 浜：蓋の人夫 | 四つ打って、五つ目が重い。それから継ぎ目を撫でる | 五度に一度、継ぎ目を撫でる |

漁師の父（三つ打って、遅れて返る三つ）と井戸の母（綱が滑車へ戻って鳴る）は、自分の音がもう手がかりなので、足していない。浜の者は村の節を知らないので、口笛を吹かない。同じ仕事の者は、待つ物も音も一人ずつ変える（浜の五人の待つ物は `shizume.js` の `HAMA`）。

## 主の「葬る瞬間」の音（`game/js/shu_oto.js`）
主が待っている間は曲を12dB引き、その主が待っている物に関わる音だけを鳴らす。前半の前触れにも同じ音を鳴らし、人が出た後に思い出せるようにする。動きの名（`f.cn`）と時刻だけを見る。素材は `tools/sound/build_nushi_oto.py`（計算と、今ある CC0 の息の録音）。検査：`tools/ux/check_shu_oto.mjs`。

| 主 | 聞こえる事 |
|---|---|
| オルドレク | 打った後、息を吸って聴く。波が壁で返る時、七つの所から会衆の低い一声 `kaishu` |
| ハルヴァン | 灯が海へ、2.6秒ごとに低く問う。光の中に人影が居る間だけ、硝子の音が一段ずつ上がる |
| シグレ | 灯を三度振り終えて、息を吸う（ここが瞬間）。葬ると、岸から三つ返る |
| 水鏡の二人 | 二つの音（ド・ソ）の間が一つ空いている。そこへ立つと、欠けていたミ♭が鳴り、立っている間は続く |
| ヤソ | 足さない。突く音と返りを数えさせるため、曲だけを引く。渡し賃が掌に落ちる `zeni` |
| カグラ | 炉の鉄が冷める音。じっとしているほど、間が延びる。葬ると、割れない鐘が一打 `kane` |
| ウロ | 軋みが右・左・右と小さくなって止まる。荷が片方残っている間は、残った側が軋む |
| オルス | 足さない。周りの音まで引く |

余韻：葬った時だけ、その主の `<人>_end`。力で倒した時は `victory`。オルスは葬ると、何も鳴らさない。

## 組み込み（game.js 側の仕事）
1. `step(dt)` の `A.amb(…)` の前に `A.frame(rd, ctx)`。`ctx` に `boss`・`mount`（乗っている時だけ）・`mode` の読み取りを足す。
2. `A.hit(v, { p: 当たった点, mat: 'flesh|metal|stone|wood', w: 武器種, n: 何段目 })`、`A.slam(v, { p })`、`A.hurt({ big })`、`A.clang(v, { p })`。
3. 新しい出来事：`guard parry guardBreak crit kill charged nearMiss deny empty pickup gate arrow arrowBy arrowHit bellHold view voices title`。
4. 触覚は音の側から鳴る。game.js の `hap` を残すなら `Audio.haptics = false`。
5. 武器を替えたら `A.arm = '武器種'`。主に入る時は `A.bossK = '主の id'`。

## 耳の地図（始まりの島・忘れ村・白潟の入口）
決まり：**道の30mごとに、耳で気づく物が一つ。** どの音も、行けば見つかる物に結びつける。35m以内の隣どうしは同じ素材を使わない。
- 元は `design/sound.json` の `places.spots`（どの場面のどの部品が鳴るか）。`tools/sound/places_build.py` が今の設計から座標を引いて `game/assets/audio/places.json` を作る。物が動いたら作り直すだけでよい。物が消えたら鳴らさず、一覧へ出す。
- 風で鳴る物は突風の時だけ。海鳥は人が10mに入ると黙り、離れると戻る。
- 測り方：`python3 tools/sound/places_check.py`。
- 物がまだ無い所の案は `places.want`。物が置かれるまで鳴らさない。

## 住人の手仕事と、村の心臓（docs/25）
- **拍は動きの側が持つ。** 道具が当たるコマで `ctx.A.work?.(名, { f: 敵, p: 当たった点, v: 0〜1, k: 種類 })` を一度呼ぶ。音の側は時計を持たないので、絵と音がずれない。名と拍の一覧は `design/sound.json` の `work.jobs`。
- `f` は必ず渡す。その敵が死んだ事を見て、止んだ後の静けさを作る。
- 忘れ村の心臓は `nail`（父の槌）。150m先まで届く。直の道・屋根越しの道の三本の線で開き具合を見て、角を曲がるほどこもらせる。10m以内で戸板のたわみと息が足される。
- 倒すと環境音が約7秒引く。そのあと、槌に隠れていた床下の波と、押し返す戸の軋みだけが残る（`after`）。
- 父の槌は、手が6.5秒止まっただけでも環境音が一段引く（戦いの間は動きの側が呼ばない）。
- 父の死の12秒後、戸の内側から一度だけ、弱く三度叩く音（`work/knock_in`）。端末に記録し、二度と鳴らない。新しく始める時は game.js が `A.forget()` を呼ぶ。
- 忘れ村の新しい土地（`docs/regions/mura.md`）の沢・小滝・溝・家の音8か所は、座標まで決めて `wait:'mura'` で止めてある。物が本番に立ったら `design/sound.json` の `places.on` に `"mura"` を足して `places_build.py` を回す。今の散らし置きを外した時、消えた物の音は自動で外れ、一覧に出る。
- いま動きの側からの呼び出しは無い。**つながるまで、槌の音は本番では鳴らない。**

## 大地の音（山と断崖）
- **こだま**：槌・弾き・石を打つ音・吠え声など大きな音だけ（`LOUD`）。周り16方向の岩壁までの距離を地面の高さから測り、近い三つの面から、行って戻る道のりの分だけ遅れて返す。屋内では返らない。地面の高さだけを見るので、建物の壁からは返らない。
- **崖の風**：足もとの5mと12m先が落ちている側を見て、崖のふちで高い風の下地がその側から吹き、突風の時は下から吹き上げる。

## 音の束の分け方
`body arms world`（始めに要る）／`place l_tide`（始まって2.5秒後）／`l_ashi l_deep l_shimo`（その土地に入る時）／`v_*`（その敵が出る時）。分け方は `tools/sound/pack.py` の `APART`。

## 作り直し
`tools/heavy.sh tools/sound/build_all.sh A`（B、C も）と `tools/heavy.sh python tools/sound/tracks.py 曲名…`。素材は作業場（`SND_WORK`）に置く。

## 未解決の欠陥（出典の都合で外した録音の代わりが、質で劣る所）

どれも「解決」と判断していない。直し方は、作者本人が録ったと明示した CC0 の録音を足すか、自分たちで録ること。

| # | 失った物 | いま鳴っている物 | 何が悪いか |
|---|---|---|---|
| S1 | 海と波打ち際の実録（メキシコの浜） | 計算の波（`nature.py`）＋ヴィスワ川の岸の実録 | 計算の泡は粒が揃いすぎる恐れ。川の寄せは海より小さく、8kHz より上が無い |
| S2 | 洞に鳴る波の実録（ピコ島） | 計算の波を計算の響きへ通した物 | 大裂け目の土地の音が、ほぼ全部計算になった |
| S3 | 夜の森と海辺の森の実録 | 裏庭の虫の実録＋計算の蛙 | 生き物の種類が少なく、遠近が作り物 |
| S4 | 焚き火の実録 | 計算の爆ぜ＋短い効果音 | 薪の崩れや息づかいが無い |
| S5 | 鴎 | 浜には無い。忘れ村の崖の干し場だけ、計算で作った声（`work/gull`） | 本物の録音ではない。生き物に聞こえるかは人の耳の審査待ち。docs/19 §4 の「潮を鳥の声で知らせる」はまだできない |
| S6 | 荒い息の実録 | 1秒未満の息の録音2本から響きを測り、雑音で作った息 | 最優先の「自分の体」の芯。吸う息と吐く息の実物が足りない |
| S7 | 心音 | 計算 | 胸の中の響きが無い |
| S8 | 石の足音の専用の実録 | 靴の実録＋汎用の足音 | 石の種類（濡れ石・敷石・瓦礫）を分けられない |
| S9 | 砂の足音 | 一人が安い機材で録った約10歩 | 高い音が荒く、変化が少ない |
| S10 | 肉・石・木を打つ実録（Impact。元の録音者を確かめられず 2026-12-23 に外した） | 肉は工房の鈍い槌＋鈍い当たり＋泥。石は1本の実録＋計算の固有振動。木は工房の打ち合わせ | 斬った手応えの芯が別物の寄せ集め。石は実録が1本しか無く、高さを変えて使い回している |
| S11 | 木の軋み（帆柱・大樹・氷） | 扉の短い軋みを引き伸ばした物 | 引き伸ばしの濁りが出る恐れ。主の予告音にも使っている |
| S12 | 石扉・大岩・鉄扉の実録 | 煉瓦の擦り1本を伸ばした物、工房と楽器の金物 | 大扉の重さが1本の録音に頼る |
| S13 | 氷の割れ | 硝子の割れを低くした物 | 氷と硝子は割れ方が違う |
| S14 | 犬の唸り・歯ぎしりの実録（出典を確かめられず 2026-12-23 に外した） | いびきの震えと、人が作った獣の声を重ねた物。吠え声は2種類 | 猟犬に聞こえない恐れが大きい。予告音（噛みつき・飛びつき）の芯なので優先度が高い |
| S15 | 音楽の合唱 | 計算の声 | CC0 の合唱の録音が見つかっていない。言葉（子音）が無い |
| S18 | 雪と砂利の足音の実録（他人の録音で許可の原文を確かめられず、2026-12-23 に外した） | 雪は本人録音の乾いた雪4・湿った雪9＋計算の粒。砂利は小石の短い音＋計算の粒 | 霜の嶺と黒砂の足もとの主役。雪は種類が少なく、砂利は足で踏んだ録音が一つも無い |
| S16 | 図鑑の種の専用の声 | 体の作りごとの17組（元の9組＋殻・羽虫・長い体・鳥・大きな四つ足・ぬめる物・木・岩）を、種ごとに高さを変えて使う | 組の中では、同じ声の高さ違い。図鑑の「音」の欄（一種ずつの音）には届いていない |
| S17 | iPhone での確認 | Chromium だけで確かめる | Safari の復号の頭のずれ、継ぎ目、記憶量、遅れを一度も測っていない |

## 出典と許諾

- 規則：許諾が CC0 または公有で、投稿者が自分で録った・作ったと頁に書いてある物、または許諾の書類が中身を覆っている物だけを使う（商品に入るため、ディレクターの決定 2026-12-23）。他人の録音を載せ直した物は、元の頁で許諾を確かめられない限り使わない。
- `tools/sound/provenance.py` に無い素材は、組み立ての途中で止まる。
- この節は `python3 tools/sound/provenance.py` が書く。手で直さない。
- 計算で作った音（鐘の胴、合唱の声、風と海鳴りの一部、部屋の響き）は自作で、出典は無い。

<!--出典-->
### 使う：OpenGameArt（許諾を確かめた場所＝各頁の License 欄。どれも `CC0`）

| 素材 | 録った人・作った人 | 許諾 | 根拠にした頁の一文（原文） | 確かめた時刻 |
|---|---|---|---|---|
| [100 CC0 SFX](https://opengameart.org/content/100-cc0-sfx) | rubberduck | CC0 | my first sound effect pack ever including 100 effects, recorded with an android device | 2026-12-23T01:08Z |
| [15 vocal male strain/hurt/pain/jump sounds](https://opengameart.org/content/15-vocal-male-strainhurtpainjump-sounds) | qubodup | CC0 | Me recording verbally straining myself? | 2026-12-23T01:08Z |
| [20 Sword Sound Effects (Attacks and Clashes)](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) | StarNinjas | CC0 | I created these by moving two knives against each other, then editing them a bit in Audacity. | 2026-12-23T01:08Z |
| [25 CC0 mud sfx](https://opengameart.org/content/25-cc0-mud-sfx) | rubberduck | CC0 | I recorded me making noises in the mud... | 2026-12-23T01:08Z |
| [30 CC0 SFX loops](https://opengameart.org/content/30-cc0-sfx-loops) | rubberduck | CC0 | I created 30 different SFX loops | 2026-12-23T01:08Z |
| [4 dry snow steps](https://opengameart.org/content/4-dry-snow-steps) | qubodup | CC0 | Recorded by Iwan "qubodup" Gabovitch some lousy winter 2008/2009 in Berlin, Germany. | 2026-12-23T01:08Z |
| [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx) | rubberduck | CC0 | I created some water, splash and slime sounds | 2026-12-23T01:08Z |
| [50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) | Kenney | CC0 | 同梱 RPGsounds_Kenney/license.txt「RPG sounds by Kenney Vleugels … License (CC0)」 | 2026-12-23T01:08Z |
| [68 Workshop Sounds](https://opengameart.org/content/68-workshop-sounds) | bart | CC0 | Recorded in my garage with various tools. | 2026-12-23T01:08Z |
| [75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) | rubberduck | CC0 | i made 75 breaking, falling and hit sounds | 2026-12-23T01:08Z |
| [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx) | rubberduck | CC0 | i created 80 creature sound effects | 2026-12-23T01:08Z |
| [80 CC0 creture SFX #2](https://opengameart.org/content/80-cc0-creture-sfx-2) | rubberduck | CC0 | I made an extension pack of my older creature sfx pack | 2026-12-23T01:08Z |
| [80 CC0 RPG SFX](https://opengameart.org/content/80-cc0-rpg-sfx) | rubberduck | CC0 | I created 80 sound effects for fantasy / rpg games | 2026-12-23T01:08Z |
| [9 wet snow steps](https://opengameart.org/content/9-wet-snow-steps) | qubodup | CC0 | Recorded by Iwan "qubodup" Gabovitch some lousy winter 2008/2009 in Berlin, Germany. | 2026-12-23T01:08Z |
| [Cave In](https://opengameart.org/content/cave-in) | StarNinjas | CC0 | This is a simple cave in sound effect I made by pouring lentils into a cooking pot | 2026-12-23T01:08Z |
| [CC0 Deep Monster Roar](https://opengameart.org/content/cc0-deep-monster-roar) | trazzz123 | CC0 | I made this sound to be used for a giant sandworm or another monster. | 2026-12-23T01:08Z |
| [cricket sounds](https://opengameart.org/content/cricket-sounds) | syncopika | CC0 | captured fresh from my backyard! recorded straight to Audacity | 2026-12-23T01:08Z |
| [Door open, door close](https://opengameart.org/content/door-open-door-close) | qubodup | CC0 | I recorded opening and closing of my room's door. | 2026-12-23T01:08Z |
| [Fantasy Weapons and Apparel SFX Library](https://opengameart.org/content/fantasy-weapons-and-apparel-sfx-library) | Vehicle | CC0 | 同梱 weapons-apparel/readme.txt「Distributed under Creative Commons Zero」 | 2026-12-23T01:08Z |
| [Footsteps](https://opengameart.org/content/footsteps-0) | GboxMikeFozzy | CC0 | decided to record myself going through a subway | 2026-12-23T01:08Z |
| [Horse Trotting](https://opengameart.org/content/horse-trotting) | EZduzziteh | CC0 | made using a jacket on top of a water bottle and my hands. | 2026-12-23T01:08Z |
| [Liquid Bottle Drink Set](https://opengameart.org/content/liquid-bottle-drink-set) | qubodup | CC0 | Me + a bottle of Arizona Iced Tea. | 2026-12-23T01:08Z |
| [Low Rumbling](https://opengameart.org/content/low-rumbling) | Musheran | CC0 | so I made it myself. | 2026-12-23T01:08Z |
| [Monster Sound Pack, Volume 1](https://opengameart.org/content/monster-sound-pack-volume-1) | Ogrebane | CC0 | Monster growls, grunts, and death sounds in the .wav format, created for the FOSS RPG Summoning Wars.<br>注：同上。頁に作り手の主語は無い（監督の判断 2026-12-23） | 2026-12-23T01:08Z |
| [Random Sounds Samples](https://opengameart.org/content/random-sounds-samples) | HaelDB | OGA-BY 3.0・CC0 | I uploaded some sounds that I recorded | 2026-12-23T01:08Z |
| [Sea and river wave sounds](https://opengameart.org/content/sea-and-river-wave-sounds) | RandomMind | CC0 | Sound of waves I recorded on the Vistula river. | 2026-12-23T01:08Z |
| [Skippy Fish Water Sound Collection](https://opengameart.org/content/skippy-fish-water-sound-collection) | jcpmcdonald | CC0 | I made these with a glass of water, a straw, some popsicle sticks, and my own voice. | 2026-12-23T01:08Z |
| [Storm Arwen 2022](https://opengameart.org/content/storm-arwen-2022) | Tsorthan Grove | CC0 | I saw it as an opportunity to grab some SFX despite at times the risk of loosing my window and recording device. I painstakingly cut the original recordings up<br>注：「録音した」と直接は書いていない。自分の窓と録音機を失う危険を冒して音を取った、という一人称と、本人の CC0 表示から、本人の録音と読む（監督の判断 2026-12-23） | 2026-12-23T01:08Z |
| [Swamp Environment Audio](https://opengameart.org/content/swamp-environment-audio) | LokiF | CC0 | All sounds, with the exception of the bubbling, is purely digital. | 2026-12-23T01:08Z |
| [Swish - bamboo stick weapon swhoshes](https://opengameart.org/content/swish-bamboo-stick-weapon-swhoshes) | qubodup | CC0 | I waved my bamboo stick in front of the mic. | 2026-12-23T01:08Z |
| [Water Splash and sand footsteps](https://opengameart.org/content/water-splash-and-sand-footsteps) | Peludo | CC0 | Made by a Trust webcam, bucket of water, and a tapioca bag | 2026-12-23T01:08Z |
| [Waterflow Sound](https://opengameart.org/content/waterflow-sound) | TyberiusGames | CC0 | Waterflow sound, self sampled | 2026-12-23T01:08Z |
| [wind1](https://opengameart.org/content/wind1) | Luke.RUSTLTD | CC0 | five 1 minute long synthesized wind sounds created using PureData | 2026-12-23T01:08Z |
| [Zombies Sound Pack](https://opengameart.org/content/zombies-sound-pack) | artisticdude | CC0 | 24 zombie sounds in the .wav format, created for the FOSS RPG Summoning Wars<br>注：頁に作り手の主語は無い（created for … とだけある）。投稿者本人の CC0 表示から本人の制作と読んで残す（監督の判断 2026-12-23） | 2026-12-23T01:08Z |

### 使う：楽器の録音

| 素材 | 録った人・作った人 | 許諾 | 確かめた場所 |
|---|---|---|---|
| [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) | Versilian Studios（録音 Sam Gossner・Simon Dalzell、切り出し Elan Hickler） | CC0 1.0 | リポジトリの [LICENSE](https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/LICENSE) 全文 |
| [VCSL](https://github.com/sgossner/VCSL) | Versilian Studios と寄稿者 | CC0 1.0 | リポジトリの [LICENSE](https://raw.githubusercontent.com/sgossner/VCSL/master/LICENSE) 全文と README の「Essentially it's Public Domain… even make commercial software」 |

### 使わない（調べて外した物）

| 素材 | 外した理由 |
|---|---|
| [100-cc0-metal-and-wood-sfx](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [20-rustles-dry-leaves](https://opengameart.org/content/20-rustles-dry-leaves) | 「台所で録音」とだけあり、誰が録ったかの明言が無い |
| [31-pings-and-metal-filing-sounds](https://opengameart.org/content/31-pings-and-metal-filing-sounds) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [33-metal-clang-sounds-cast-iron-pans](https://opengameart.org/content/33-metal-clang-sounds-cast-iron-pans) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [35-wooden-crackshitsdestructions](https://opengameart.org/content/35-wooden-crackshitsdestructions) | 中身は independent.nu の音源集の載せ直し。元の許諾を開けない |
| [37-hitspunches](https://opengameart.org/content/37-hitspunches) | 同上（independent.nu） |
| [41-snow-shoe-steps](https://opengameart.org/content/41-snow-shoe-steps) | 投稿者以外（Corsica_S）の録音。許可を得たと投稿者は書くが、許可の原文と元の頁を確かめられない（2026-12-23 に外した） |
| [42-snow-and-gravel-footsteps](https://opengameart.org/content/42-snow-and-gravel-footsteps) | 同上（Corsica_S の録音） |
| [5-break-crunch-impacts](https://opengameart.org/content/5-break-crunch-impacts) | 同上（independent.nu） |
| [6-short-water-splashes](https://opengameart.org/content/6-short-water-splashes) | pdsounds の載せ直し。「許諾なし＝公有」とだけある |
| [8-wet-squish-slurp-impacts](https://opengameart.org/content/8-wet-squish-slurp-impacts) | 同上（independent.nu） |
| [beach-ocean-waves](https://opengameart.org/content/beach-ocean-waves) | freesound 18363（jasinski）の切り出し。元の頁を開けない |
| [bear-growls](https://opengameart.org/content/bear-growls) | 米国魚類野生生物局の音とあるが、元の頁を確かめていない |
| [breaking-rock](https://opengameart.org/content/breaking-rock) | freesound 109360（SoundCollectah）の加工。元の頁を開けない |
| [breathing-tired](https://opengameart.org/content/breathing-tired) | 「誰かの息」とだけあり、録音者が分からない |
| [cc0-nature-rain-water-ambiences-11-long-field-recordings-%C2%B7-52-min](https://opengameart.org/content/cc0-nature-rain-water-ambiences-11-long-field-recordings-%C2%B7-52-min) | 他人の野外録音の編集盤。盤そのものの「CC0」表示は根拠にしない。元の頁を確かめた 03〜07 の5本だけを上の表の扱いで使い、残りは使わない |
| [chain-winch-sounds](https://opengameart.org/content/chain-winch-sounds) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [cicada-sounds](https://opengameart.org/content/cicada-sounds) | 「集めた」とだけあり、録ったとの明言が無い。使っていない |
| [deep-bone-crackbreak-sfx](https://opengameart.org/content/deep-bone-crackbreak-sfx) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [different-steps-on-wood-stone-leaves-gravel-and-mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) | 録音者の記載が無い |
| [dog-snarl-grunt-grumble](https://opengameart.org/content/dog-snarl-grunt-grumble) | 「犬と遊んでいる」とだけあり、録ったとの明言が無い。元の freesound 122183 の頁も開けない（2026-12-23 に外した） |
| [dog-sounds](https://opengameart.org/content/dog-sounds) | 「一部は録音機で録った」とだけあり、誰が録ったかの明言が無い |
| [equipment-clicks-ii](https://opengameart.org/content/equipment-clicks-ii) | 本人の制作と読めるが、確かめ切れていない |
| [fantozzis-footsteps-grasssand-stone](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) | freesound の Fantozzi の載せ直し。元の頁を開けない |
| [fire-crackling](https://opengameart.org/content/fire-crackling) | 録音者の記載が無い（同じ投稿者は他人の素材も載せる） |
| [fireplace-sound-loop](https://opengameart.org/content/fireplace-sound-loop) | 録音者の記載が無い |
| [footsteps-leather-cloth-armor](https://opengameart.org/content/footsteps-leather-cloth-armor) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [heartbeat-single-sound](https://opengameart.org/content/heartbeat-single-sound) | 録音者の記載が無く、載せ直しの疑い |
| [ice-breakingshattering](https://opengameart.org/content/ice-breakingshattering) | 録音者の記載が無い |
| [impact](https://opengameart.org/content/impact) | 元にした freesound 54849・127449 の頁を開けず、大元の録音者と許諾を確かめられない（2026-12-23 に外した） |
| [iron-door](https://opengameart.org/content/iron-door) | freesound 319324（forseti1121）の加工。元の頁を開けない |
| [moving-boulder](https://opengameart.org/content/moving-boulder) | freesound 513236・522099 の加工。元の頁を開けない |
| [object-dropping-into-water-0](https://opengameart.org/content/object-dropping-into-water-0) | 録音者の記載が無い |
| [ocean-splash](https://opengameart.org/content/ocean-splash) | 録音者の記載が無い |
| [park-ambiences](https://opengameart.org/content/park-ambiences) | 「公園で録った」とあるが、投稿者が録ったとの明言が無い |
| [rain-loopable](https://opengameart.org/content/rain-loopable) | 使っていない |
| [ripping-into-meat](https://opengameart.org/content/ripping-into-meat) | 録音者の記載が無い |
| [solo-seagull-sound-effects](https://opengameart.org/content/solo-seagull-sound-effects) | 「切り出した」とあり、録音者が分からない |
| [steam-release-sounds](https://opengameart.org/content/steam-release-sounds) | 投稿者が自分で録った・作ったとの明言が頁に無い |
| [stone-door](https://opengameart.org/content/stone-door) | 「別の CC0 の石の音を加工した」とあるが、元が書かれていない |
| [tree-creaking](https://opengameart.org/content/tree-creaking) | Department64 の録音の載せ直し。元の頁を開けない |
| [underwater-or-space-engine-rumble](https://opengameart.org/content/underwater-or-space-engine-rumble) | 「風の強い日の海の録音」とあるが、投稿者が録ったとの明言が無い |
| [walking-on-snow-sound](https://opengameart.org/content/walking-on-snow-sound) | 録音者の記載が無い |
| [water-waves](https://opengameart.org/content/water-waves) | freesound 11505（transitking）の切り出し。元の頁を開けない |
| [wind](https://opengameart.org/content/wind) | 録音者の記載が無い |
| [windy-ambient-noise](https://opengameart.org/content/windy-ambient-noise) | 「未加工で渡す」とだけあり、誰が録ったかの明言が無い |
| [aporee_54114_61850](https://archive.org/details/aporee_54114_61850)（matthias.feuersenger） | Public Domain Mark 1.0。表示であって権利の放棄ではない。手本としてだけ使い、製品に入れない |
| [aporee_31997_36745](https://archive.org/details/aporee_31997_36745)（Anon6116） | Public Domain Mark 1.0。表示であって権利の放棄ではない。手本としてだけ使い、製品に入れない |
| [aporee_61695_70974](https://archive.org/details/aporee_61695_70974)（Josue Amador） | Public Domain Mark 1.0。表示であって権利の放棄ではない。手本としてだけ使い、製品に入れない |
| [aporee_61033_70158](https://archive.org/details/aporee_61033_70158)（Carlos Santos） | Public Domain Mark 1.0。表示であって権利の放棄ではない。手本としてだけ使い、製品に入れない |
| [aporee_18640_21643](https://archive.org/details/aporee_18640_21643)（maciej janasik） | Public Domain Mark 1.0。表示であって権利の放棄ではない。手本としてだけ使い、製品に入れない |
<!--/出典-->

### 鳴る数の間引き（audio.js の `mabiku`）
どの1秒を切っても、新しく鳴り始める音は12まで。大事な音（予兆の声・当たり・受け・自分の痛み）は12枠、大技の下の音は11枠、振りや溜めは9枠まで。自分の足音4・敵の足音3・自分の着ている物2・敵の着ている物1・ほか4が、それぞれの1秒の上限。着ている物のこすれは、間引いた分の強さをためて次の一つを大きくする。同じ名が60ms以内に重なれば一つ、足音以外の同じ名は1秒に三つまで。走り続ける土煙は一粒ずつでなく `koka/suberu_*` の長い音一本。
測り方：`tools/light.sh node tools/ux/check_hibiki.mjs 40 -v`（実際に始まった音を数える。12超・同じ名の続き3超・測れた物0件は不合格）。
