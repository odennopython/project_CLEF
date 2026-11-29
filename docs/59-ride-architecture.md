# 59. ride の構成と契約（2026-11-29、徹夜開発用）

目標：朝までに、**タイトル → 3連戦（雑兵・手練・ボス）→ リザルトまで通して遊べる**、P5 の文法の UX を持つ、アニメ調のスケボー×刀の剣戟ゲーム。iPhone Safari（横持ち）、Three.js r128、外部素材なし（すべてコードで作る）、60fps 目標。ここの契約を守れば、担当が並行して作れる。

## 0. 決定（暫定、オーナーが寝ている間に私が決めた）
- **横持ち**、全画面（16:9 前提、縦持ちは「横にしてください」の画面）。
- **操作**：**タップ＝弾き**／**上スワイプ＝跳ぶ（オーリー）**／**下スワイプ＝屈む**／**敵のいる側へのスワイプ＝斬る**／**敵と反対側のスワイプ＝避ける（すれ違いの横ずらし）**。
- 世界の規則「鈍」：刃が立つのは速度差があるとき。**弾きが決まると相手が減速し、そこが斬りの好機**（速度差）。
- 主人公：少女「ナギ」（運び屋、17歳）。署名は **長い黄色いマフラー**（動きで輪郭が読める）、高いポニーテール、大きな目、片袖だけ白い紺のジャケット、黄色い底の厚いスニーカー。刀は腰の鞘から抜いた淡い刃。
- 色：日向＝温かいクリーム、陰＝藍（#4d4fa8）、墨線＝濃藍、差し色＝黄（#ffd21f）1色。UI は藍・黄・白・黒（P5 の「文法」を借り、赤は使わない）。
- 画面に文字を出してよい（P5 の文法）。ただし戦闘中は短い語の演出に限る。

## 1. ファイルと担当
| ファイル | 担当 | 内容 |
|---|---|---|
| `core.js`、`main.js`、`index.html` | 私（統合） | 名前空間、バス、時間、起動、毎コマの順序 |
| `gfx.js`、`world.js` | **A 見た目と世界** | 描画・材質・カメラ・演出の重ね画面・火花・空・街（建物・小物・影・視差・前景） |
| `char.js` | **B 人物** | 主人公ナギ、敵ライダー数種、板、刀、髪とマフラーの動き、姿勢の動画（コマ打ち） |
| `combat.js` | **C 戦闘** | 敵の予兆・入力・判定・体幹・とどめ・進行・難度・ヒットストップの発火 |
| `ui.js`、`audio.js` | **D UI と音** | P5 文法のタイトル／HUD／カットイン／バナー／リザルト／休止、音楽と効果音 |

**自分の担当ファイル以外は編集しない。** 他の担当の API が足りなければ、バスのイベントか、自分の側で吸収する。どうしても必要なら、最後の報告に書く。git の commit・push はしない（統合担当がやる）。

## 2. 共通の約束
- 座標：メートル。道は **-z へ延びる**。主人公は原点（板の中心）に固定。世界が +z へ流れる。+x が右。y が上。
- 時間：`R.time` = `{ t（ゲーム時間、ヒットストップ中は止まる）, real（実時間）, dt（scale 後の経過）, rdt（実経過）, scale（0〜1。ヒットストップで下げる）, hold: 1/12 }`。人物の姿勢は `floor(t / hold) * hold` でコマ打ち、カメラ・板・軌跡・布・髪・火花は毎フレーム。**入力判定は実時間**。
- ゲームの状態：`R.state`（`phase: 'boot'|'title'|'intro'|'duel'|'clear'|'over'`, `stage`, `duel`（0始まり）, `duels`（=3）, `score`, `combo`, `maxCombo`, `perfects`, `hero: {hp, maxHp}`, `enemy: {name, hp, maxHp, posture(0..1), kind} | null`, `paused`）。書くのは combat.js だけ。
- オブジェクト：`R.hero`、`R.enemy`（char.js の `Rider`）。生成と破棄は combat.js。
- イベント（`R.bus.on/emit`）：
  `duel:start {kind,name,side}`、`enemy:tell {attack:'slash'|'thrust'|'sweep', dur}`（予兆の開始）、`enemy:strike {attack}`（打ち）、`input {type:'tap'|'swipe', dir:'up'|'down'|'toward'|'away'}`、`parry {perfect:boolean, attack}`、`dodge {attack}`、`playerHit {dmg}`、`slash {hit:boolean}`、`stagger {}`（弾きで相手が減速）、`break {}`（体幹が尽きた）、`finisher {}`（とどめの演出開始）、`enemy:down {}`、`duel:clear {n}`、`stage:clear {}`、`gameover {}`、`pause {on}`、`score {value,delta}`。
- **敵の攻撃3種と答え**：`slash`（横斬り：予兆＝刃を肩へ大きく引く）→**タップで弾く**。`thrust`（突き：予兆＝刃を水平に構え身を沈める）→**下スワイプで屈む**。`sweep`（足払い：予兆＝板の上で身を低く、刃を下へ）→**上スワイプで跳ぶ**。予兆の長さは 0.5〜0.9 秒（難度で短くなるが **0.35 秒を下回らない**）。弾きの窓は着弾の前 160ms〜後 60ms、完璧は ±50ms（暫定）。

## 3. API（契約）
### gfx.js（担当A）
`R.gfx.init(hostEl)`／`.scene`／`.camera`／`.toon(hex, o)`／`.mesh(geo, hex, o)`（墨線つき）／`.seg(r, hex, o)`／`.ik2()`／`.V`／`.GEO`／`.C`／`.LIGHT`（既存。**名前と引数は変えない**）。
追加してよいが、次は維持：`.rig.go(name, {side, snap, k})`（`run|duel|parry|finisher|intro|low`）、`.shake(amp, dur)`、`.impact('white'|'ink'|'invert'|'yellow', frames)`、`.speedLines(0..1)`、`.fx.spark(pos, dir, color, n)`、`.fx.ring(pos, color, size)`、`.fx.slashArc(a, b, color)`、`.update(dt, rdt)`、`.render(rdt)`。
Aが追加で提供してほしいもの：`.fx.dust(pos)`（板の砂埃）、`.fx.impactBurst(pos)`（弾きの瞬間の大きな火花と放射線）、`.trail`（板の軌跡：`R.gfx.trail.setTarget(getPointFn)`／マフラーとは別、色帯の弧）、前景のぼけた物、フラッシュ（`.flash(hex, dur)`）、画面端の墨の周辺減光。
### world.js（担当A）
`R.world.init(scene)`、`.update(dt, speed)`。世界の速さは `R.speedMul` で変わる（弾き・ヒットストップで下げる）。`R.world.setTheme(name)` を足してよい（`'day'`, `'dusk'`, `'night'` など。**3連戦で景色が変わる**ように）。
### char.js（担当B）
`R.char.createHero()`、`R.char.createEnemy(kind)`（`'grunt'|'ranger'|'boss'` は必須。増やしてよい）。戻り値（`Rider`）：
`root`（Group）、`play(anim, {dur, onEnd, side, loop})`、`update(dt)`、`setFacing(±1)`（-1 のとき `root.scale.x=-1` で鏡像）、`tip(out)`（刃先のワールド位置）、`chest(out)`、`trailAnchor(out)`（板の後端）、`pal`、`flash(on)`（被弾の白）、`anim`／`animT`。
アニメ名：共通 `ride`（ループ）、`ready`、`hurt`、`stagger`、`break`、`down`。主人公：`parry`、`duck`、`ollie`、`slash`（`side`＝斬る向き）、`dodge`（`side`）、`finisher`、`win`、`fall`。敵：`tell_slash`、`tell_thrust`、`tell_sweep`（`dur`＝予兆の長さに合わせて強くなる）、`strike_slash`、`strike_thrust`、`strike_sweep`。
**人物の姿勢はコマ打ち**（`R.time.hold`）。マフラー・髪・上着の裾は毎フレームのばね（コマ打ちしない）。
### combat.js（担当C）
`R.combat.init({host})`、`.start(stage)`（3連戦を始める）、`.update(dt, rdt)`、`.restart()`、`.setPaused(on)`。入力は `host`（canvas の親）の pointer イベントで受ける（タップ・スワイプの区別：移動 14px 以上でスワイプ。**指を置いた時刻**を判定に使う）。キーボード補助：`Space`＝弾き、矢印＝スワイプ（試験用）。
### ui.js（担当D）
`R.ui.init(rootEl)`、`.showTitle({onStart})`／`.hideTitle()`、`.hud(state)`（毎コマ呼ばれる。軽く）、`.cutin(name)`（`'perfect'|'parry'|'finisher'|'boss'|'hurt'`）、`.banner(text, kind)`、`.wipe(kind, cb)`（画面転換）、`.result({win, rank, score, time, perfects, maxCombo, stage}, {onRetry, onNext, onTitle})`、`.pause({onResume, onTitle})`、`.rotateOverlay(show)`、`.update(rdt)`。UI のバスイベント（`parry` 等）への反応は ui.js の中で `R.bus.on` する。
### audio.js（担当D）
`R.audio.init()`、`.unlock()`（最初のタップで呼ばれる）、`.setMood('title'|'run'|'duel'|'boss'|'win'|'lose'|'pause')`、`.sfx(name, {pan, gain})`（`ui_move ui_ok ui_back tell parry perfect slash hit hurt break finisher whoosh ollie land dodge clear`）、`.setVolume(music, sfx)`、`.beat`（現在の拍の位相 0..1。ui や gfx の演出が拍に乗れるように）。音楽は**ビート主体の都会的な曲（100〜120bpm、短調のペンタトニック、ベース・キック・スネア・ハット・アルペジオ）**。弾き・斬りが拍に量子化されて鳴る（Persona 5 のように、操作が演奏になる）。バスイベントへの反応は audio.js の中で `R.bus.on`。

## 4. 試験
- 起動：`prototype/ride/index.html?autostart&manual` を Playwright（swiftshader）で開き、`__ride.tick(1/60)` を回す。共通のハーネス：`/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad/harness.js`（`node harness.js "?autostart&manual" 出力.png コマ数 幅 高さ`。使う場合は**自分用の別名にコピー**して、出力ファイル名に担当の接頭辞を付ける）。three.js は `scratchpad/vendor/package/build/three.min.js`（cdnjs の要求をこれで差し替える）。
- **画を作ったら必ず撮って、見る**（Read で画像を読む）。「たぶん動く」で終わらない。swiftshader は遅い（数fps）ので、コマ数は控えめに。
- 目標は、幅200pxに縮めても「ゲーム画面」と分かる絵の強さ、10連続で遊んでも疲れない演出の長さ。
- 報告には、**撮って見た結果、直せていない点、他担当への依頼**を率直に書く。

## 5. 実装後の追補（2026-11-29 夜、4担当の完了報告から）
- **gfx**：全カメラプリセットを**進行方向の前から後ろ向き**に変更（`duel`＝ほぼ真横 fov50、`finisher`＝主人公の正面側のあおり、`run`/`low`＝低い広角。人物の顔・マフラー・予兆が読める）。追加API：`rig.punch(fov,dur)`／`rig.tilt(rad,dur)`／`rig.kick(x,y,z)`／`rig.cut()`、`G.flash(hex,dur,alpha)`、`G.setPalette(p)`／`G.setSky(spec)`、`G.setQuality('low'|'mid'|'high')`（バス `quality {value}`／`R.cfg.quality` を聞く）、`G.trail.setTarget(fn)`、`fx.dust`／`fx.impactBurst`。`camera.near=0.1`、`far=1400`。**合成パス（アルファIDの墨線）は入れていない**（60fps を優先）。インパクトフレームは材質側で全画面を2値化。
- **world**：`R.world.setTheme('day'|'dusk'|'night')`（決闘番号で自動でも変わる）、`duel:start {side}` で光と空を左右反転して敵の側が日向になる。小物・環境の語り（止まった時計、貼り紙、クルーの落書き、『止まるな』『徐行禁止』、踏切、高架、コンビニ）は [60](60-ride-world.md)。
- **char**：契約に追加：`setExpression(name|null)`（neutral/determined/hurt/triumphant/calm/surprised）、`lookAt(vec3|null)`、`setDrawn(bool)`、`setEdge(on)`、`headPos(out)`、`breakBoard()`／`resetBoard()`、`syncTo(other)`、`dispose()`、`R.char.kinds`。敵：`grunt`（定速会）／`brute`／`ranger`（猫足。`phantom` は別名）／`sparrow`（連雀）／`boss`（無風）。主人公は最初は納刀、`ready` で抜刀。`down`／`fall`／`win`／`tell_*` は最後の姿勢で止まる。
- **combat**：`R.state.gap`（0..1）、`R.state.enemy.synced`、`R.state.tell`、`R.state.finisher`、`R.state.enemy.phase`。試験用：`R.combat.bot(on, 'human'|'expert'|'novice'|'random')`（URL `?bot=human`）、`simulate(seed,{bot,from,retries})`、`input(type,dir)`、`gotoDuel(n)`、`debug()`、`log`、調整値は `R.combat.CFG`。`ending` はリザルトの NEXT で出る。
- **ui/audio**：バスに反応して自前で出す（`parry`／`finisher`／`stage:clear`／`ending` ほか）。音楽の気分は `title/run/duel/boss/win/lose/end/pause`、`R.audio.beat`／`bpm`。フォントは Dela Gothic One（英数）と Reggae One（和文）を使う字だけ埋め込み（約49KB、OFL）。
- **main**：重い（コマの間隔の移動平均が26ms超）と画質を一段ずつ自動で下げる（上げない）。`?hq` で無効。
- **ボットでの難度**（人間らしいボットの目安）：一面クリア率 human 約67〜70%、expert 100%、novice 0%、random 0%。実機で人が触って詰める必要がある。

## 6. 画の仕上げ（P2、2026-11-29）
実画面を撮って直した点（撮影は UI の CSS アニメとゲームの刻みを同期させた `scratchpad/P2_rt.js`）。
- **無風（ボス）**：`char.js` の人物材質に `uDrain`（人物定義の `drain: 1`）。光と陰を掛けた後の色を無彩の灰白へ寄せ、輪郭を白い縁で囲む。夜の藍に沈まず、「色が抜けた」が全時間帯で成り立つ。夜の人物光（`charSun`／`charShade`）も少し明るくした。
- **開幕**：一戦目は `rig 'open'`（地面すれすれの広角で主人公を空に抜く、新設）のカットから始め、enter の 45% で `duel` へ寄る。`CFG.flow.enter` を 1.7→2.2 秒。
- **演出が画を隠さない**：ラウンドの札は上へ小さく（敵の登場を隠さない）。とどめのカットインは上端の細い帯・0.62 秒（以前は画面中央を 0.85 秒覆い、一太刀が見えなかった）。とどめで入力の促しを消す。操作の促しは足元より下へ。帯の表示中の技札は帯の下へ、第二形の札はカットインの下へ。
- **前景のぼけ板**：カメラから 3.6m で消す（以前は 9.5m まで残り、人物の上に煤のような染みとして見えていた）。
- **リザルト**：CLEAR の見出しの上端の切れ、FALL と数値欄・助言の重なりを直した。
- **結末**：黒地に文字だけだったカードを、上下の黒帯の奥でナギが一人で夜の街を滑り続ける絵にした（文字は右へ）。

## 7. 手触りの検証と調整（2026-11-29、P3。数値は headless Chromium での計測）
- **入力の判定は「指を置いた時刻」**（契約どおりに修正）。以前はタップ／スワイプの見分けが済んだ時刻で判定していたため、着弾の 3〜37ms 前に指を置いても、指を離さなければ被弾していた（計測）。見分けを待つ時間は判定に乗せない（`CFG.win.backMax` まで、さかのぼる）。
- **タップの確定**：横斬りが来ているあいだ（弾きが答えのとき）は 40ms・2コマで確定（`tapHoldFast`）、それ以外は従来の 110ms。構えの姿勢は指が触れた次のコマで出す。計測：指を置いてから構えまで 115〜125ms → 0〜16ms、入力の確定まで 115ms → 41〜55ms。早く確定したタップは、0.3秒以内に 30px 以上動けばスワイプへ直す（未使用のタップは取り消す）。
- **スワイプの閾値** 14px → 18px（指のぶれ 15px がスワイプに化けて被弾していた）。**2本目の指**は無視せず乗り換える（置きっぱなしの親指が入力を塞がない）。
- **負け → 次の入力**：5.4〜5.8秒 → 計測 2.9秒（`flow.dying` 0.85、負けのリザルトは 0.38秒で押せて画面のどこでも「もういちど」、やり直しの入場 `enterRetry` 1.0）。タイトルのタップ → 最初の予兆は 約3.0〜3.5秒。
- **教え**：被弾したら正解の促しを出す（一戦目は毎回、以降は同じ手に2度やられたら）。負けのリザルトに一言（「つぎは TAP ではじけ！」）。最初の「斬れ！」は差を 2.2 倍に延ばす（一太刀入ったら戻す）。体幹崩しは 2.3 → 2.8秒、促しを2度（2度目は音つき）、**横スワイプはどちら向きでもとどめ**。
- **難度**：`CFG.levels`（easy／normal／hard）。OPTIONS の LEVEL（`R.cfg.level`、保存）と、クリア後のリザルトの **HARD（きつい）**（`ui.result` の `o.onHard`）。`R.state.level`。
- **救済（画面に出さない）**：`CFG.mercy`。同じ相手への連敗で 予兆 +7%／被害 −14%（4回まで）、2連敗から弾き・屈み・跳びの窓 +25ms（2段まで）、無風の形の変わり目で体力 +10×連敗数。やり直し込みの模擬（各200周）：novice の一面クリアまでの転倒 7.7回 → 3.8回、human のノーミス率は 71% のまま。hard：human 40%。
- **音**：振りの音が毎回 70ms 差で二重に鳴っていた（56/56）、予兆の音の技ごとの音程が 45ms の抑止で消えていた（47/47）、硬直で無視されたスワイプにも音が付いていた、を修正。
- **休止**：再開時、敵が予兆〜打ちの途中なら予兆を頭からやり直す。タブを隠したら演出の途中でも休止する。
- 乱数の入力・休止・タブ隠し・やり直しを混ぜた 48分ぶん（6本×8分）で、例外なし・状態の行き止まりなし。

## 8. 見た目の弱点つぶし（R1、2026-11-29。実画面を撮って確認）
- **人物ごとの光**（`char.js` の人物材質）：`uHero`（主人公）＋全体の `G.UN.uHeroL`（rgb＝縁の色、a＝強さ。`world.js` の THEMES の `heroLift`／`heroRim` → `G.setPalette`）。夜は 1、夕は 0.3、昼は 0。光の側を一段明るく、陰の側にも暖色の縁を回す（紺の上着が夜の藍に溶けない）。人物定義の `keep`（固有色を守る量。光と陰の「明るさ」だけを掛けた色へ寄せる）と `rimO: [r,g,b,強さ]`（その人物だけの縁の色）。猫足は `keep: 0.72`・薄荷色の縁、上着は `#17bba9`。
- **完璧な弾きのインパクトフレーム**（`impact('invert')`）：淡い反転をやめ、**墨の地・白い線・人物は白と黄・放射線は黄で当たった点へ集まる**。白い面は人物だけ。完璧のカットインの全画面の白（`.ci-f`）は外した（`band({nofl})`）。人物の材質は `finish(col, lit+2., f)` で呼ぶ（finish が人物を見分ける）。
- **無風**：足元に淡い輪（`gfx.js` の `updateDrain`、描画1回）。`G.UN.uDrainS`（画面上の位置・半径・強さ）で、無風のまわりの街の色が抜ける（人物は抜かない＝ナギだけが色を持つ）。登場は、目のカットイン（0.8秒へ短縮）が引いてから、後ろから等速で並ぶ（`combat.js` の `enter` の軌道だけ。時間は変えていない）。
- **開幕**：`rig 'open'` を時間で動く構図にした（0.36秒まで路面すれすれの板と車輪 → あおって顔の斜め前の寄り → 従来どおり enter の 45% で `duel`）。`rig.t0`＝`go()` の時刻。
- **HUD**：技札を上（14.5%）へ・少し小さく。帯の表示中の技札は右（79%・30%）。第二形の札は 75%。

## 9. 切り抜き（R3、2026-11-29。拡散のための共有。`prototype/ride/clip.js`）
- **ほかの模块は書き換えていない**。`clip.js`（`ui.js` の次に読む）が `R.gfx.render`・`R.ui.result`・`R.ui.update` を包む。写すのは描いた直後の同じコマ（`preserveDrawingBuffer` なしで中身があるのはここだけ）。写るのは 3D の画面と速度線の板だけで、HUD とカットイン（DOM）は入らない。
- **いちばんの一枚**：とどめの 0.47 秒後（黄の弧と斬られた相手が同時に見える。`CFG.finAt`）。とどめが無ければ一拍（完璧な弾き）の直後。優先は 一拍の連続数 < 形の変わり目のとどめ < とどめ < 無風へのとどめ。幅 1280px まで、canvas 2枚を入れ替えて使う（遊んでいる間は符号化しない）。
- **見せ場ループ**：とどめ、または一拍の3連から、12fps で12コマ（幅 480px、JPEG の Blob。実測 計 0.33〜0.40MB、上限 3MB）。画質 low では録らない。リザルトで 12fps の繰り返しとして再生するだけ（書き出しはしない）。
- **共有カード**：1280×720 の PNG（実測 0.9〜1.25MB）。写真＋題字「鈍 NAMAKURA」＋ランク＋点数＋黄の帯「KEEP MOVING／止まるな。」。全部 2D canvas のベクタ描き。題字は、相手の頭が左上にあるとき右上へ逃がす。負けのカードはランクなし。
- **リザルト**：カードの札＋REPLAY の札＋SHARE。札を押すと拡大（SHARE／SAVE／COPY／CLOSE、画像は長押しで保存できる）。負けは、その面で一枚でも撮れていたときだけ出す。画像は先に作っておき、押したその場で `navigator.share({files,title,text})` を呼ぶ（ファイル共有が使えなければ `<a download>`、それも無ければ長押しの案内）。文面：`鈍 NAMAKURA — 止まるな。KEEP MOVING. RANK S / 点数 #鈍NAMAKURA #NAMAKURA`＋ページの URL（クエリなし）。
- **片づけ**：リザルトが閉じたら Blob の URL を破棄しカードを捨てる。面の頭（`duel:start` の `n=0`）で一枚とループを捨てる。タイトルで canvas も手放す。
- **URL**：`?noclip` 無効。`?bot` では動かない（`?bot&clip` で動く）。`?cardtest`（`=result` でリザルトも、`=sheet` で拡大も。`cardat`＝何コマ目か、`cardwin=0`、`cardrank`、`cardscore`）。`R.clip.state`／`R.clip.test`。
- **未確認**：実機（iPhone）での `navigator.share` のファイル共有、写す1回の所要時間（headless はソフトウェア描画で 250〜400ms かかり、実機の目安にならない）。

## 8. 性能と引っかかり（R2、2026-11-29。数値はすべて headless Chromium＋swiftshader。**実機では未計測**）
- **景色の作り直しを画面転換から外した**（`world.js`）：作り直しは「作る（`buildJob`：生成器。建物1つ・影は 2.5ms ごとに yield）→ GPU へ送る（`stageJob`：地面のはるか下で1コマに1区画だけ描かせる）→ 差し替える（`commit`）」の3段。次の決闘の景色（`predict()`：`CFG.rounds` の次の theme と、相手の `side`）を、入場〜決闘の裏で 1コマ 4ms（打ち合い中は 2ms）ずつ先に作り、`duel:clear` の帯のあいだに GPU へ送る。計測：`duel:start` の次のコマの world.update 170〜370ms → **約1ms**（`R.world.lastBuild` に `pre`／`swapMs`）。予想が外れた・間に合わない場合（`gotoDuel` での飛び越し、`setTheme` の直呼び）は従来どおりその場で一度に作る。`?nopre` で無効。
- **空**：キャンバスは1枚を使い回す（次の空もここへ描く）。描いた絵は**その場で GPU へ送る**（`renderer.initTexture`）。「次の描画で送る」にすると、描画を休んでいる間に次の空で上書きされ、夜に昼の空が出る（R1 が発見、修正済み）。見張りの試験：`scratchpad/R2_guard.js`（毎コマ「GPU に載った空の札・街の区画・光の向き＝いまの景色」、空の色は GPU から読む）。解像度は 4096×1024 → **2048×512**（`?sky=1` で元へ）。画素比2の等倍で見比べて差は分からなかった。
- **discard の分離**：街の面の索引を「不透明／切り抜き」に分け、材質を2つに（`G.worldMat(atlas, true)`＝discard なし）。台帳の絵のうち全面が不透明なもの（窓・戸・看板・自販機）は `OPQ_ITEMS` に名前で登録（新しい絵を足したら、不透明ならここへ。登録が無ければ切り抜き扱い＝安全側）。三角形の 92〜97% が discard なしになった。描画回数は区画あたり +1。
- **区画の視錐台カリング**：`R.world.cull(camera)`（`gfx.render` が毎コマ呼ぶ。箱で判定）。昼の並走では7区画とも見えていて効かない。夕で 1区画減（三角形 −約9千）。`?nocull` で無効。
- **顔の絵**：512² → **256²**（`?face=512` で元へ）。表情×まばたき×視線の全部を、生成の直後から1コマに1枚ずつ作って GPU へ送る（戦闘中の初出の引っかかりを無くす）。閉じた目は視線ちがいを持たない。
- **次の相手の先作り**：`R.combat.prewarm(kind)`（`duel:clear` で自動）。生成（11〜19ms）とシェーダの翻訳を、画面転換の瞬間から帯のあいだへ移した。
- **タイトルの絵**：網点（約1700個の円）は一度だけ焼いて貼る。切り紙の縁取りの重ね押しを 29回 → 20回。タイトルを閉じたら作業用キャンバスを手放す。
- **計器**：`?stats` で左上に fps・コマ間隔・JS の内訳・描画回数・三角形・先作りの状況（0.5秒ごと）。render は描画命令を出すまでの CPU 時間で、GPU の時間は含まない。
- **残っている重さ**：描画回数 127〜136 のうち **人物2体で約90**（主人公 48、相手 43。部品ごとに本体＋墨線）。街は 31〜40。減らすなら人物の部品を材質ごとにまとめるのが本筋（未着手）。空の入道雲1つの描画は分割できず、headless で 9〜17ms（入場中に数コマ）。
