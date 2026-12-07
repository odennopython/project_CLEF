# 90 音（slice2『風切』）：全部フリー素材へ

オーナー指示（2026-12-07）：「サウンドについて現在かなり安っぽくかつ残念。この部分はすべてフリーのものを使ってほしい」。
→ `prototype/slice2/js/audio.js` の合成音（オシレーターと雑音）を全部やめ、フリー素材から作った音源に置き換えた。公開の口（docs/59 の契約）と R.bus の出来事はそのまま。

- 音源：`prototype/slice2/assets/audio/`（sfx 54・amb 19・bgm 12、計 85 ファイル、**13.5MB**）
- 出典の表：`assets/audio/licenses.json`（クレジット画面と service worker 用）、`assets/audio/CREDITS.md`（人が読む版）。どちらも `tools/audio_build.py` が書き出す（手で直さない）
- 作り方：`python3 -I tools/audio_build.py <元素材の置き場> [名前…]`（ffmpeg＋numpy。元素材はリポジトリに入れない＝作業用の場所に置いた）

**人の耳では未確認**。下の数値（音量・山・帯域・同時発音・メモリ）は機械で測った。格好良いかどうか、弾きの音が作品の顔になっているかは、オーナーが iPhone で聞いて決めること。

---

## 1. 決めたこと（要約）

| 何 | 決め | 理由 |
|---|---|---|
| 素材 | CC0（freesound・Kenney・OpenGameArt）を先に、次に表示の要る CC-BY／OGA-BY（曲）、国内は効果音ラボ | 指示の優先順。曲の和の速い戦闘曲は CC0 だけでは揃わなかった |
| 形式 | 効果音・床（環境音）＝MP3 モノラル（効果音 96kbps・床 64kbps）。曲＝**AAC（.m4a）ステレオ 96kbps** | iOS の本来の形。Opus／OGG は避ける。基盤担当の指定（曲は AAC 96〜128k、効果音 64〜96k モノ） |
| 鳴らし方 | 効果音＝展開（decodeAudioData）して即時に。曲・床＝`<audio>` を MediaElementSource で流す（展開しない） | メモリ（docs/78 §44 の途中落ち） |
| 読み込み | 最初の触れの後に、戦いの芯（弾き・斬り・UI）→ そのステージの音 → 残り。曲・床は鳴らす時に初めて取る | 起動を遅らせない。最初に要るのはホームの曲・UI の音・ステージ1 の分だけ |
| 合成 | 削除（フォールバックも持たない。音が読めなければ黙る） | 「すべてフリーのもの」。残す理由が無い |
| 消音スイッチ | Audio Session を `ambient`（従う）。docs/01 2026-12-01 のまま | — |

## 2. 音の設計表

狙いの言葉は「どう格好良いか」。音量は 50ms の RMS の最大を −12dBFS（UI −16、床の小さな出来事 −16）に揃えてから、`audio.js` の表（`SFX`）で役ごとに重みを付けた（とどめ＞一拍＞斬られた・命中＞弾き＞予兆＞回避＞振り＞跳び・着地＞床）。

### 2.1 戦い（作品の顔）

| 名前（ファイル） | 場面 | 作り（素材は licenses.json） | 狙い |
|---|---|---|---|
| parry（parry_a/b/c） | 弾き | 刀の打ち合い（効果音ラボ）＋刃の鳴り（freesound CC0、高域通過 1.8k）＋打撃の低域（260Hz 以下）＋きらりを薄く。3 変種を毎回選び、速さ ±2%、連続で 1.03 倍ずつ上がる | 硬い立ち上がりの鉄＋胴の重さ。同じ音の繰り返しに聞こえない |
| perfect | 一拍 | 打ち合い＋抜きの響き＋長い刃の鳴り＋きらーん＋ドーン＋重低音。連続で 1.06 倍ずつ上がる（最大 1.26） | 弾きより一段上の「抜け」。残響の送りが大きい |
| ukeru（guard から鳴る） | 受け（早すぎた弾き） | 打ち合い（低域通過 1.6k）＋拍子木（0.8 倍速）＋打撃 | 鈍い木と鉄（docs/93 §7.4 P0-1） |
| early | 早すぎ（F-1） | 素振りの頭（1.5 倍速・高域通過）＋打ち合いの頭 | 高く短い擦れ（受けと、窓が切れた被弾に重ねる） |
| late | 遅れ（F-1） | 重いパンチ（0.7 倍速・300Hz 以下）＋衝撃の低域 | 低い鈍い音（遅れの被弾に重ねる） |
| uke | 受けられた（こちらの太刀を相手が受けた） | 乾いた打ち合い＋拍子木＋打撃 | 「止められた」乾き |
| blocked | 弾かれた | 鈍い金属（0.85 倍速）＋金属＋打撃 | 詰まって下がる鉄 |
| hit（hit_a/b/c） | 斬れた | 刀で斬る＋打撃の低域。続けて当てると 2.5% ずつ上がり、3 連から太鼓を足す | 斬れた手応え |
| hurt | 食らった | 重いパンチ＋打撃＋衝撃（全部低域通過）。曲が一瞬こもる | 叫ばない、重い |
| finisher | とどめ | 大剣の斬り＋斬り＋ドーン＋重低音＋きらり | 曲が抜けた静けさの中の一太刀 |
| ret_swell | とどめの後 | 逆再生シンバルの終わり 0.95 秒 | 次の小節頭へ吸い込み、曲が戻る |
| down | 倒れ | 倒れる音 | — |
| break | 体幹が崩れた | ガラスの割れ＋ドーン＋打ち合い | — |
| tell | 予兆 | 澄んだ鐘（高域通過）。突き 1.26 倍、払い 0.84 倍 | 刃より先に来る合図 |
| glint・koiguchi | 刃の光・居合の鯉口（S5 第二形） | きらーん・刀を構える | — |

### 2.2 動き・技

slash（素振り 3 変種）・whoosh（風切り）・dodge（振りの風＋布）・ollie・land・thunk（路面の継ぎ目、前輪→後輪）・roll（転がりのループ。速さで再生の速さ 0.7〜1.29 倍と音量）・mawari（回り斬り）・kaze（風乗り＝突風＋風切り＋構え）・counter（居合抜き）・rally・nearmiss・gapopen・tap・clap（拍子木）・maneki（鈴）・don（和太鼓）・clear（和太鼓＋きらーん）・tier_up（逆シンバル→拍の頭できらり）・boss_bell（踏切の鐘＋低い圧）。

### 2.3 凪・風（docs/93 §7.4 の P0-1・P0-3）

| 出来事 | 音 |
|---|---|
| `nagi`（一拍。`parry {perfect}` でも始まる） | 周り（床・車輪・曲）を 120ms で −18dB、風の床を 0。一拍の金属の余韻（効果音の枝）だけが残る |
| 斬った瞬間（模擬の `cut`／`issen`、または `nagi:end {why:'cut'}`） | 一気に戻す（時定数 12ms）＋`wind_ret`（突風の立ち上がり）＋風の床を 0.35 秒だけ 1.5 倍＝風が通り抜ける |
| 解けた（普通の弾き・被弾・空振り・戦いの終わり・5 秒） | 音を足さずに 0.25 秒で戻す |
| `wind:dir {dir}`（+1＝追い風） | 追い風＝風の床をこもらせる（低域通過、最大で約 1.4kHz）。向かい風＝2.8kHz を最大 +6dB（明るく直接）。**定位ではなく音色**（縦持ちで左右が弱いのは推測。実機で確かめる） |
| `wind:gust {lead}` | `gust`（突風。頭 0.38 秒で近づく）を、山が突風の頭に合うように先に鳴らす。風の床も同じ頭で 1.6 倍に膨らむ |

入力の音（弾き・一拍・受け）は**同じコマで鳴る**（量子化しない。頭の無音は展開の時に測って飛ばす＝MP3 の符号化の遅れを消す）。凪は周りを動かすだけで、入力の音を遅らせない。

### 2.4 曲

| 気分 | ファイル | 曲（作者、ライセンス） | bpm（測定） |
|---|---|---|---|
| ホーム（title） | home.m4a | Core Theme – Deep Blue Ambient Piano（yoiyami、CC0） | 130.1 |
| ステージ1（run／duel） | s1.m4a | Ninja Anthem EDM Beat（ISAo、OGA-BY 3.0） | 120.1 |
| ステージ2 | s2.m4a | Japanese Samurai Ninja Battle Trailer（ISAo、OGA-BY 3.0） | 122.2 |
| ステージ3 | s3.m4a | Fantastic Japanese-Style Shoot 'em up Game Music（ISAo、OGA-BY 3.0） | 156.3 |
| ステージ4 | s4.m4a | Blackmoor Ninjas Battle Theme（No Vocals）（Matthew Pablo、CC-BY 3.0） | 136.0 |
| ステージ5 | s5.m4a | Passionate Dramatic Battle Music（ISAo、OGA-BY 3.0） | 151.4 |
| ボス（S1〜4） | boss.m4a | Determination（anime style music）（HydroGene、CC0） | 112.2 |
| ボス（S5） | boss5.m4a | Boss Battle Emotional Uplifting Metal Rock（ISAo、OGA-BY 3.0） | 131.2 |
| 環 | ring.m4a | JRPG Epic Rock Battle Theme #1（HydroGene、CC0） | 152.0 |
| 終幕 | ending.m4a | Emotional Dramatic Strings Piano（ISAo、OGA-BY 3.0） | 99.1 |
| クリア | win.m4a | Victory Theme for RPG（cynicmusic、CC0） | — |
| 負け | lose.m4a | Death of a Ninja（Joth、CC0） | — |

- ループする曲は、測った最初の拍から **4 小節の倍数**で切った（60〜80 秒）。継ぎ目は小節の頭に来て、2 本の `<audio>` を 60ms で重ねて継ぐ。bpm は自前の自己相関で測った（倍・半分の取り違えはあり得る）。
- 段（tier）：曲の明るさ（低域通過 5.2k〜18k）・音量・速さ（0.985〜1.04 倍、音程は保つ。`?tempo=0` で止める）。昇段は逆シンバルを次の拍の頭へ。降段は翳るだけ（罰の音は鳴らさない）。
- とどめ：0ms 曲を絞る → 120ms 斬りと同時に曲が抜け、床と残響だけ → 次の小節頭の手前で逆シンバル → 頭で戻る（`finisherPlan()` は前のまま）。
- スロー（`R.state.slowOn`）：世界の音が遠のく（床を 650Hz の低域通過、曲を 1.6k 以下）、残響の送りが 1.8 倍（弾きの余韻が伸びる）。

### 2.5 環境音（床）

`wind_soft`・`wind_strong`・`howl`（風。`R.windLevel` で入れ替わる）、S1：`s1_cicada`（ミンミン、風が強いほど減る）・`town`、S2：`s2_abura`（夕が進むと消える）・`s2_higu`（夕で増える）・`s2_crowd`・`s2_hayashi`（**祭り囃子は夕が進むほど近づき、ボスでは止む**）、S3：`s3_river`・`s3_mushi`、`s3_train`（踏切と鉄橋、一度きり）、S4：`s4_rain`・`s4_roof`・雷 `thunder_a/b`、S5：`s5_sea`・`s5_storm`・`s4_rain`（`R.s5` の嵐・眼・波で）・`s5_dawn`（朝の雀）。小さな出来事：crow・furin（S1・S2 の軒、風が強いほど鳴る）・clank・creak・flap・gull・遠い太鼓（S2）。予兆の前後 0.6 秒は鳴らさない（予兆と取り違えない）。

**風鈴の約束（docs/93 §7.4 P2-6）**：S5 の結末（`ending`）だけ、吹き返しの風の 1.2 秒後に**一度だけ**低く（0.84 倍）長く響かせる。S5 の夜明けの間は鳴らさない。S1・S2 の軒の風鈴は**別の素材**（`furin_noki`：金沢の軒先の風鈴の録音、freesound 67112、CC0。金属質の短い打音の連なり）にした（docs/78 §51。以前は同じ素材を音程と残響で分けていただけだった）。

### 2.6 UI（UI 担当との取り決め）

`ui_move`（カーソル・切り替え）・`ui_ok`（決定）・`ui_back`（戻る・閉じる）の **3 つだけ**（docs/91 §8 の依頼）。Kenney Interface Sounds（CC0）。

## 3. 公開の口（R.audio）

前の契約（init・unlock・sfx(name, o)・setMood・setVolume(曲, 効果音)・duck(dur, level)・nextBarIn／toBar・nextBeatIn・barPhase・beat・bpm・mood・tier・finisherPlan・ahead・ctx・master・musicBus・sfxBus）はそのまま。足した物：

- `setVolume('bgm'|'sfx', v)`（前の `setVolume(曲, 効果音)` も効く）・`getVolume(k)`・`mute(on)`・`muted`。保存は localStorage `kazekiri.audio.v1`（使えなくても鳴る）
- `licenses`（`'assets/audio/licenses.json'`）。licenses.json の `items` が `[{title, author, license, url, source}]`（クレジット画面が読む）、`files` がファイルごとの元素材・加工・ライセンス・取得日
- `mem()`（展開した量）・`log`／`counts`（鳴らした音名）・`maxVoices`・`nagi`・`loadStage(n)`（ステージの音だけを残して他を手放す）・`handlesS5`（stage5.js の合成の床を止める印。stage5.js は雷の時刻を `s5:thunder` で知らせ、終幕で `ending` を出すだけになった）

iOS：最初の触れで `resume`＋`<audio>` の束（9 本）を無音で一度鳴らして「祝福」し、以後は src を差し替えて使い回す。裏へ回ったら曲・床を止めて文脈を suspend、戻ったら再開。電話・Siri の後に `interrupted` のまま戻らない時は 1.2 秒ごとに resume を試す。

## 4. メモリと大きさ

| 何 | 数値（測定） |
|---|---|
| 音源の合計 | 85 ファイル 14,167,651 バイト（13.5MB）：曲 8.9MB・床 4.1MB・効果音 0.56MB |
| 展開した効果音（ステージ1、Chromium 44.1kHz） | 51 音・7.23MB（≤12MB の約束の内） |
| 同（iOS 48kHz の見積もり） | ×48/44.1 ≈ 7.9MB（推定。実機で `R.audio.mem()` を見る） |
| 曲・床 | 展開しない（`<audio>` で流す）。同時に流れたのは最大 6 本（曲 1＋床 4〜5） |
| 同時発音（効果音） | 上限 14（重要度で古い弱い音から止める）。40 音を一度に鳴らす試験で 14 で止まった |
| 枝（ノード） | 効果音の行き先（音量・定位・残響の送り）は使い回しの束（最大 18）。1 音で新しく作るのは BufferSource だけ |
| 最初の触れ → 芯の音が鳴らせるまで | 約 0.2 秒（loadMs1、手元の headless）。全部で約 0.4〜1.0 秒 |

## 5. 規約の確かめ（2026-12-07 に読んだ）

| 出典 | 規約 | 結果 |
|---|---|---|
| freesound | 音ごとのライセンス（各音のページ）。**使ったのは CC0 の物だけ**（ページの表示を保存して確かめた） | 問題なし。原音はログインが要るため、高音質の試聴用 MP3（約 128kbps）から作った＝音質の上限はそこ |
| Kenney（interface-sounds・impact-sounds） | パック同梱の License.txt：CC0 1.0 | 問題なし |
| OpenGameArt（曲） | 各ページのライセンス表示。CC0（yoiyami・HydroGene・cynicmusic・Joth）、OGA-BY 3.0（ISAo、<https://static.opengameart.org/OGA-BY-3.0.txt>）、CC-BY 3.0（Matthew Pablo、<https://creativecommons.org/licenses/by/3.0/>） | OGA-BY・CC-BY は**表示が必要**＝クレジット画面（licenses.json の items）に出る。ISAo の OGA の版は短い版（全長は作者の Patreon と書かれている） |
| 効果音ラボ | <https://soundeffect-lab.info/agreement/>：商用可・クレジット任意・素材の再配布は禁止。ただし「再配布でないケース 例1）アプリに操作音として効果音を組み込む（音源ファイルむき出しでも可）」 | アプリに組み込む使い方なので可と判断。禁止事項（AI の学習・Content ID への登録・音の商標）には当たらない |
| 届かなかった所 | 魔王魂（DNS が引けない。移転先は許可された所に無い）、DOVA-SYNDROME（転送先が 403）、OtoLogic・Pixabay（Cloudflare の 403）、ポケットサウンド（時間切れ）、Sonniss（数 GB のため試さず） | 使っていない |

**懸念が残る物**：
1. 効果音ラボの素材は、Web で配る形（GitHub Pages）ではファイルを直接取れる。規約の例 1 は「むき出しでも可」と書くので可と読んだが、**Web 版の扱いを名指しした文は無い**。気になるなら問い合わせる。
2. ISAo の曲は OGA の短い版。表示（作者名・題・ライセンス・URL）を必ずクレジット画面に出すこと。
3. 加工（切り出し・重ね・音量・ループ）は CC-BY 3.0／OGA-BY の範囲内だが、変更した旨は licenses.json の `processing` に書いた（表示の画面には出していない）。

## 6. 確かめたこと（headless Chromium、手元）

- 起動〜30 秒の戦い（bot）＋全ての音名＋全ての出来事＋気分の切り替え＋音量・消音：**コンソールのエラー・警告 0**（S1・S2・S5）
- 鳴った音名は `R.audio.counts` に記録（S1 で 44 種）。ステージの音は他のステージでは鳴らない（S1 で鯉口・電車・雷が鳴らないこと）
- 音源の数値（ffmpeg）：効果音の山 ≤ −0.8dBFS、床の山 ≤ −0.6dBFS（MP3 で山が上がるため上限を −2.5dB に下げて作り直した）、曲 −16 LUFS（−14.5〜−17.5）・真のピーク ≤ −0.95dB、**20kHz より上の成分は −42dB 以下**（16〜16.5kHz で低域通過してある）
- 起動の時間：ページの準備完了まで 8.2〜9.3 秒（新）、8.6 秒（前の合成）＝ばらつきの内。効果音の取り寄せは触れる前に始めない（2.5 秒後に圧縮のまま取るだけ）
- 未確認：**人の耳**、iPhone 実機（消音スイッチ・裏からの復帰・電話の後・48kHz の展開量・`<audio>` の祝福）、ループの継ぎ目の聞こえ方、bpm の取り違え、決めの格（`finish` の grade）で静けさを長くする（P1-4）・ボスの拍で曲の層を足す（P1-5）・弾きの音高を曲の和音から選ぶ（P0-1 の一部）は**未実装**
