// audio.js：曲・効果音・環境音。全部フリー素材から作った音源（assets/audio/、出典は assets/audio/licenses.json・CREDITS.md、設計は docs/90）。合成音は使わない。
// 契約（docs/59）は前のまま：R.audio.{init, unlock, sfx(name, o), setMood, setVolume, duck(dur, level), nextBarIn/toBar, nextBeatIn, barPhase, beat, bpm, mood, tier, finisherPlan, ahead, ctx, master, musicBus, sfxBus}
//   と R.bus の各イベント（parry・slash・playerHit・finisher・tier・enemy:tell・banta:clap・maneki:ring・s3:train・s4:flash・juice・duel:start など）。足したもの：setVolume('bgm'|'sfx', v)・mute(on)・muted・licenses・mem()・log。
// 仕組み（メモリ：docs/78 §44 の途中落ち対策。docs/90 §4）
//   ・効果音＝decodeAudioData で PCM（float32、文脈の標本化周波数）に展開して鳴らす。全ステージ共通の組＋そのステージの組だけを読む（合計 ≤ 12MB を守る。A.mem() で数える）。
//   ・曲・長い環境音（床）＝<audio> を MediaElementSource で WebAudio へ通して流す（展開しない）。<audio> は最初の触れで「祝福」した使い回しの束（POOL 本）から借りる。
//   ・床のループは 2 本の <audio> を短く重ねて継ぐ（MP3 の頭の遅れ・Safari のループの隙間を出さない）。曲は小節を時計に、とどめ・昇段を合わせる。
//   ・同時発音は MAXV（重要度で古い弱い音から止める）。効果音の行き先（音量・定位・残響の送り）は使い回しの束（strip）。
//   ・iOS：Audio Session を ambient（消音スイッチに従う）、最初の触れで resume と <audio> の祝福、裏へ回ったら止めて戻ったら再開、'interrupted' のままなら 1.2 秒ごとに起こす。
(() => {
  const R = window.RIDE, A = R.audio;
  const Q = R.query || new URLSearchParams(location.search);
  const RING = Q.has('ring'), SQ = Q.get('stage') || '';
  const SN = RING ? 1 : (/^[1-7]$/.test(SQ) ? +SQ : 0);   // 6・7＝新しいステージ（docs/137。前は 1〜5 だけで、6・7 は 0＝曲も床も既定になっていた）          // ステージ（環はステージ1の景色）
  const S1 = SN === 1, S2 = SN === 2, S3 = SN === 3, S4 = SN === 4, S5 = SN === 5, S6 = SN === 6, S7 = SN === 7;
  // 音の段（docs/145 §4.2、オーナー 2026-12-11「音いいよすすめて」）：?snd=0 無音／1 核の効果音だけ（combat の群れ：弾き・斬れた・被弾・予兆・崩し・とどめ）／2 ＋風と走り／3 ＋曲／all（既定）今のまま。
  //   オーナーが iPhone で聞いて段ごとに残す・外すを決める。決まるまで既定は変えない（docs/111 の音の門）
  const SNDM = (() => { const v = Q.get('snd'); return v === '0' ? 0 : v === '1' ? 1 : v === '2' ? 2 : v === '3' ? 3 : 4; })();
  A.sndMode = SNDM;
  // 音の作り直し（音の担当 SD、docs/170、オーナー 2026-12-13 の指摘）：?mix=2 で新しい釣り合い、?mix=1（既定）で今のまま。オーナーが聞いて「よい」と言うまで既定は変えない（音の門）
  //   ステージを移ると URL の問いは消えるので、?mix=2／?mix=1 を一度付けて開けば、この端末に覚える（kz.mix）。iPhone で同じ場面の前と後を続けて聞き比べるため
  const MIXQ = Q.get('mix'); try { if (MIXQ === '1' || MIXQ === '2') localStorage.setItem('kz.mix', MIXQ); } catch (e) { /* 覚えられなくても、その頁は鳴る */ }
  const MIX2 = (MIXQ || (() => { try { return localStorage.getItem('kz.mix'); } catch (e) { return null; } })()) === '2'; A.mix = MIX2 ? 2 : 1;
  // とどめで曲を止めない（オーナー 2026-12-14「相手を切る瞬間に音楽が止まるのをやめたい」、docs/170 §12）。?finstop=1 で前（曲を 0 にして次の小節の頭で戻す）
  const FINSTOP = Q.get('finstop') === '1'; A.finStop = FINSTOP;
  const DROP2 = { clear: 1, don: 1, ret_swell: 1, glint: 1 };   // ?mix=2 で鳴らさない合図（アニメの「きらーん」「ドーン」と光り物の逆シンバル。docs/170 §3.1）。taiko（S2 の遠い太鼓）は名が別なので残る
  // 殻の中（?mix=2）：文脈と <audio> の束は殻（shell.js の KZShell.audio）の物を借りる。ステージの iframe は触れずに鳴り始める（docs/170 §3.2・§6.3）
  const SH = MIX2 ? (() => { try { const K = window.parent !== window && window.parent.KZShell; return K && K.audio && typeof K.audio.unlock === 'function' ? K.audio : null; } catch (e) { return null; } })() : null;
  const FID = Math.random().toString(36).slice(2);   // この iframe の印（借りた <audio> を、捨てる時に自分の分だけ返す）
  const HOME2 = MIX2 && !new URLSearchParams(location.search).has('stage') && !Q.has('ring');   // URL に stage の無いページ＝ホームから開いたページ（stages.js が Q に次のステージを足す前の URL で見る）
  const NOT_CORE = { glint: 1, don: 1, tier_up: 1, ret_swell: 1, rally: 1, clear: 1, clap: 1, taiko: 1, counter: 1 };   // 段 1〜3 で外す合図（アニメの「きらーん」「ドーン」、昇段・連なり・クリアの飾り）。核＝弾き・受け・斬れた・被弾・予兆・崩し・とどめ
  const BASE = (window.KZ_AUDIO_BASE || 'assets/audio/');
  A.licenses = BASE + 'licenses.json';
  let ctx = null, master = null, outNode = null, musicBus = null, musicLP = null, musicHP = null, duckG = null, sfxBus = null, sfxIn = null, ambBus = null, ambLP = null, verbIn = null, verbOut = null, cerG = null;
  let nagiA = null, nagiM = null, ambIn = null, skIn = null, windG = null, windLP = null, windPk = null, tellM = null, conv = null;
  // 効果音の群れ（docs/122 §2.4・§9）：strip → LG[群れ]（群れの音量）→ LD[群れ]（ダッキング）→ sfxIn。combat＝弾き・一拍・斬れた・被弾・予兆・崩し・とどめ、move＝自分の振り・動き（素振り・回り・跳び・着地・車輪の継ぎ目・風切り）、world＝床の上でない小さな出来事、ui＝画面の音
  const LAYERS = ['combat', 'move', 'world', 'ui'], LG = {}, LD = {};
  let vol = { music: 0.7, sfx: 0.9 }, muted = false, hidden = false, unlocked = false, timer = null, paused = false;
  const live = () => !!ctx && (ctx.state === 'running' || !!A._offline);
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const windL = () => (typeof R.windLevel === 'number' ? R.windLevel : 0);

  // ───────────────────────── 素材の表 ─────────────────────────
  // 効果音：名前 → ファイル（同じ役の変種は配列＝毎回どれかを選ぶ）。lv＝音量（大事さの順。docs/122 §2.2：とどめ＞一拍＞弾き・被弾＞斬れた＞予兆＞受け＞早い・遅い＞技の振り＞素振り＞避け・跳び・着地＞床）、jit＝速さ（高さ）の揺れ（±）
  //   docs/122 §0・§9 の鳴らし方：gj＝音量の揺れ（±dB）、nr＝直前に鳴らした替えを選ばない、cap＝同じ名前の同時の数（既定 2。超えたら古い方を 20ms で消す）、L＝群れ（combat・move・world・ui。既定 combat。ダッキングと群れの音量の単位）
  //   意味を運ぶ音（予兆・早い／遅い・受け・UI）は一つの顔を保つ（揺れは高さ ±1% まで）。1 分に 6 回より多く鳴る音は替え 3 種以上・nr・高さ ±4%・音量 ±1.5dB
  const SFX = {
    parry: { f: ['parry_a', 'parry_b', 'parry_c'], lv: 1.09, jit: 0.02, gj: 1.5, nr: 1, pri: 3, verb: 0.35 },   // 高さの揺れは ±2% のまま（連鎖で 3% ずつ上がる段を濁さない）
    perfect: { f: ['perfect'], lv: 1.04, jit: 0, pri: 3, verb: 0.5 },
    guard: { f: ['guard'], lv: 0.8, jit: 0.03, pri: 3 },
    uke: { f: ['uke'], lv: 0.8, jit: 0.03, pri: 3, verb: 0.2 },
    // 浅い斬り（docs/122 §5 P2・§9.13）：型の相手（守り付き）に技でない太刀。刃が硬い物に滑って止まる短い鋼の擦れ。受け（uke）より低く（中心 2.1〜2.4kHz／uke 4.1kHz）・短く（0.15 秒／0.3 秒）・立ち上がりが速い（5〜15ms／70ms）。
    //   斬れた音（hit・芯）の代わりに鳴る。S2 の型の相手で 1 分に約 28 回（docs/121 B-13 §2）＝替え 3 種・直前を避ける・高さ ±3%・音量 ±1.5dB。大きさは受けより 2dB 下（M 最大×lv、docs/122 §2.2）
    asai: { f: ['asai_a', 'asai_b', 'asai_c'], lv: 0.85, jit: 0.03, gj: 1.5, nr: 1, pri: 3, verb: 0.15 },
    // 得物の欠片（docs/121 B-11、docs/122 §5 P3・§9.13）：崩しが入って相手の得物から欠片が飛ぶ時（signs.js が 'kakera' を出す）。木（棒・弓）＝竹の乾いた割れ、鉄（刃）＝細い金属の欠け。
    //   弾き・斬れたと同じコマに来るので、弾きより 13dB 小さく、35ms 遅らせて鳴らす（弾きの立ち上がり 5〜9ms を先に通す）。小さな出来事の群れ（world）。1 分に 30 回前後（bot）＝替え 3 種・直前を避ける・±4%・±1.5dB
    kakera_ki: { f: ['kakera_ki_a', 'kakera_ki_b', 'kakera_ki_c'], lv: 0.42, jit: 0.04, gj: 1.5, nr: 1, pri: 1, verb: 0.2, L: 'world' },
    kakera_te: { f: ['kakera_te_a', 'kakera_te_b', 'kakera_te_c'], lv: 0.86, jit: 0.04, gj: 1.5, nr: 1, pri: 1, verb: 0.2, L: 'world' },
    blocked: { f: ['blocked'], lv: 0.85, jit: 0.02, pri: 3, verb: 0.2 },
    hit: { f: ['hit_a', 'hit_b', 'hit_c'], lv: 0.85, jit: 0.04, gj: 1.5, nr: 1, pri: 3 },
    hurt: { f: ['hurt'], lv: 1.54, jit: 0.03, pri: 3 },
    finisher: { f: ['finisher'], lv: 1.34, jit: 0, pri: 4, verb: 0.35 },
    ret_swell: { f: ['ret_swell'], lv: 0.5, jit: 0, pri: 2 },
    down: { f: ['down'], lv: 0.6, jit: 0.04, pri: 2 },
    break: { f: ['break'], lv: 0.9, jit: 0.02, pri: 3, verb: 0.25 },
    // 芯（docs/121 B-1 §7 を決まり 2 で読み替え。docs/122 §9.4）：鈍い打撃の 250Hz〜1kHz、0.15 秒。当たりのコマに重ねる。大きい斬り＝×1（250Hz〜1kHz が平均 +5dB）、普通の斬り＝×1/3、崩し切り＝0.85 倍の速さで ×0.21（同 +6dB）
    core: { f: ['core'], lv: 1.5, jit: 0.03, gj: 1, pri: 2 },
    slash: { f: ['slash_a', 'slash_b', 'slash_c'], lv: 0.5, jit: 0.04, gj: 1.5, nr: 1, pri: 1, L: 'move' },
    whoosh: { f: ['whoosh'], lv: 0.5, jit: 0.05, pri: 1, L: 'move' },
    dodge: { f: ['dodge'], lv: 0.5, jit: 0.05, pri: 1, L: 'move' },
    ollie: { f: ['ollie'], lv: 0.55, jit: 0.04, pri: 1, L: 'move' },
    land: { f: ['land'], lv: 0.5, jit: 0.04, pri: 1, L: 'move' },
    thunk: { f: ['thunk', 'thunk_b', 'thunk_c'], lv: 0.35, jit: 0.08, gj: 1.5, nr: 1, pri: 0, L: 'move' },
    mawari: { f: ['mawari_a', 'mawari_b', 'mawari_c', 'mawari_d'], lv: 0.69, jit: 0.04, gj: 1.5, nr: 1, cap: 2, pri: 3, verb: 0.3, L: 'move' },   // 回り斬り：S3 で 1 分に約 20 回（docs/122 §2.3）
    kaze: { f: ['kaze'], lv: 0.34, jit: 0, pri: 3, L: 'move' },
    thunder: { f: ['thunder_a'], lv: 0.55, jit: 0, pri: 1, verb: 0.2 },   // 遠い雷鳴（鍛冶場の神器・雷、docs/135 §10）。素材は環境音の thunder_a を効果音として読む（展開 約 2MB。呼んだ時に読み、ステージが変わると手放す）。4・5 面の環境音の流れは別（oneShot）で変えない
    tell: { f: ['tell'], lv: 0.67, jit: 0, pri: 2, verb: 0.35 },
    glint: { f: ['glint'], lv: 0.45, jit: 0, pri: 2 },
    clap: { f: ['clap'], lv: 0.75, jit: 0.02, pri: 3, verb: 0.3 },
    nearmiss: { f: ['nearmiss'], lv: 0.45, jit: 0.05, pri: 1, L: 'move' },
    // 鳥の飛び立ちの羽音（'sk:flush'、docs/122 §9.8）：n 羽を重ねるので同時の数は 6 まで
    flap_hato: { f: ['flap_hato_a', 'flap_hato_b', 'flap_hato_c'], lv: 0.25, jit: 0.06, gj: 2, nr: 1, cap: 6, pri: 0, amb: 1 }, flap_suzume: { f: ['flap_suzume_a', 'flap_suzume_b', 'flap_suzume_c'], lv: 0.22, jit: 0.06, gj: 2, nr: 1, cap: 6, pri: 0, amb: 1 },
    gapopen: { f: ['gapopen'], lv: 0.3, jit: 0, pri: 1 },
    // 板の金具の擦れ（?mix=2、docs/170 §3.7・§6.6）：着地と曲がりの火花（fx.skid）に合わせる。スケボーのグラインドの録音（freesound 655371・655376・348326、CC0）。1 分に 6 回を超えるので替え 3 種・直前を避ける・±5%・±1.5dB
    skid: { f: ['skid_a', 'skid_b', 'skid_c'], lv: 0.5, jit: 0.05, gj: 1.5, nr: 1, pri: 1, L: 'move' },
    tap: { f: ['tap'], lv: 0.3, jit: 0.05, pri: 0, L: 'ui' },
    rally: { f: ['rally'], lv: 0.6, jit: 0, pri: 3 },
    counter: { f: ['counter', 'counter_b', 'counter_c'], lv: 0.38, jit: 0.02, gj: 1, nr: 1, pri: 3, L: 'move' },
    don: { f: ['don'], lv: 0.7, jit: 0, pri: 3, verb: 0.25 },
    clear: { f: ['clear'], lv: 0.8, jit: 0, pri: 3, verb: 0.3 },
    tier_up: { f: ['tier_up'], lv: 0.45, jit: 0, pri: 2 },
    boss_bell: { f: ['boss_bell'], lv: 1.2, jit: 0, pri: 4, verb: 0.4 },
    koiguchi: { f: ['koiguchi'], lv: 0.6, jit: 0, pri: 3 },
    // 問いの見分け（docs/98 I、docs/92 §10）：溜め＝息を吸う（風切り whoosh の頭 0.55 秒を逆に読んだ物＝吸い込む擦れ。素材の加工で、合成ではない）、大振り＝踏み込み（land を低く）と、大きく振りかぶる刃の低い風（whoosh を遅く）
    inhale: { f: ['whoosh_rev'], lv: 0.55, jit: 0.03, pri: 2, lp: 1700 }, stamp: { f: ['land'], lv: 0.75, jit: 0.02, pri: 2, lp: 650 }, heave: { f: ['whoosh'], lv: 0.6, jit: 0.02, pri: 2, lp: 1100 },
    // 拍の三段（docs/93 §7.4 P0-1）：受け＝鈍い木と鉄。F-1（P0-2）：早すぎ＝高く短い擦れ、遅れ＝低い鈍い音（文字なしで早い・遅いを伝える）
    //   遅れ（late）は 2026-12-09 に作り直した（旧は 60Hz 未満が 66%＝本体のスピーカーで聞こえない見込み。今は 250Hz〜2kHz が 97%。docs/122 §9）
    ukeru: { f: ['ukeru'], lv: 0.8, jit: 0.01, pri: 3 }, early: { f: ['early'], lv: 0.8, jit: 0.01, pri: 3 }, late: { f: ['late'], lv: 1.17, jit: 0.01, pri: 3 },
    // 風（P0-3）：突風の接近、凪の解け（斬った瞬間に風が一気に戻る）
    gust: { f: ['gust'], lv: 0.55, jit: 0.04, pri: 2, amb: 1 }, wind_ret: { f: ['wind_ret'], lv: 0.8, jit: 0, pri: 3 },
    // UI（ui.js・home.js が sfx('ui_*') で呼ぶ。3 つだけ＝docs/91 §8 の依頼。docs/90 §2.6）
    ui_move: { f: ['ui_move'], lv: 0.35, jit: 0.01, pri: 1, L: 'ui' }, ui_ok: { f: ['ui_ok'], lv: 0.45, jit: 0, pri: 2, L: 'ui' }, ui_back: { f: ['ui_back'], lv: 0.4, jit: 0, pri: 2, L: 'ui' },
    // 鍛冶の焼き入れ（forge.js。2026-12-09、旧は forge.js が白色雑音を合成していた＝docs/122 §4.1 の 1）：熱した鉄を水に入れる録音（freesound 395864、CC0）
    quench: { f: ['quench'], lv: 0.8, jit: 0.02, pri: 2, verb: 0.2, L: 'world' },
    // ステージの小さな出来事（床の上。ambBus へ）
    crow: { f: ['crow'], lv: 0.25, jit: 0.06, pri: 0, amb: 1, verb: 0.5 }, furin: { f: ['furin'], lv: 0.3, jit: 0.03, pri: 0, amb: 1, verb: 0.3 },   // furin＝終幕の一度だけの風鈴（S5）。軒の風鈴（S1・S2）は別の素材 furin_noki（docs/78 §51）
    furin_noki: { f: ['furin_noki'], lv: 0.28, jit: 0.03, pri: 0, amb: 1, verb: 0.3 },
    clank: { f: ['clank'], lv: 0.18, jit: 0.1, pri: 0, amb: 1, verb: 0.6 }, creak: { f: ['creak'], lv: 0.25, jit: 0.1, pri: 0, amb: 1, verb: 0.4 },
    flap: { f: ['flap'], lv: 0.3, jit: 0.08, pri: 0, amb: 1 }, gull: { f: ['gull'], lv: 0.25, jit: 0.08, pri: 0, amb: 1, verb: 0.4 },
    maneki: { f: ['maneki'], lv: 0.45, jit: 0.02, pri: 2, verb: 0.3 }, taiko: { f: ['don'], lv: 0.3, jit: 0.04, pri: 0, amb: 1, verb: 0.8, lp: 700 },
  };
  // 刀の当たり（docs/170 §13.4。オーナー 2026-12-15「案 4」で既定に）：当たり・長い鳴り・火花の 3 層（c4_*）。弾き 3 種と完璧だけ替える。受けは前の音のまま。
  //   ?clang=0 で前の音に戻す。続けて鳴った時は、前の鳴りを新しい音の頭で切る（ch＝同じ組。play() の中）
  const CLANG = Q.get('clang') === '0' ? 0 : 4; A.clang = CLANG;
  const CLANG_LV = 0.79;   // −2dB：遊びの中で、鳴りの尾（0.3〜1.5 秒）の 1.5kHz より上が曲より +9.5dB（前の音は +5.9）だったので下げる（docs/170 §13.5）
  const PERFECT0 = SFX.perfect;   // 前の完璧（鍛冶場の最後の一打で使う。統括 2026-12-15：案 4 は戦いの中だけ。docs/170 §14.7）
  if (CLANG) { const pf = 'c' + CLANG + '_'; SFX.parry = Object.assign({}, SFX.parry, { f: ['parry_a', 'parry_b', 'parry_c'].map((n) => pf + n), ch: 'clang', lv: SFX.parry.lv * CLANG_LV }); SFX.perfect = Object.assign({}, SFX.perfect, { f: [pf + 'perfect'], ch: 'clang', lv: SFX.perfect.lv * CLANG_LV }); }
  // 読む組：全ステージ共通（最初の触れの直後に、戦いの音から先に）＋ステージごと
  //   CORE1＝最初の戦いに要る音（弾き・予兆・被弾・とどめ・素振り・斬れた・遅れ早すぎ・UI）。これが読めたら曲と床を流し始める（docs/122 §9.12）。LATE＝鍛冶場の音（最後）
  const CORE1 = ['parry_a', 'parry_b', 'parry_c', 'tell', 'hurt', 'finisher', 'slash_a', 'slash_b', 'slash_c', 'hit_a', 'hit_b', 'hit_c', 'perfect', 'late', 'early', 'ukeru', 'core', 'wind_ret', 'glint', 'ui_move', 'ui_ok', 'ui_back'];
  const CLANG_F = CLANG ? ['parry_a', 'parry_b', 'parry_c', 'perfect'].map((n) => 'c' + CLANG + '_' + n) : [];
  const CORE2 = ['roll', 'thunk', 'thunk_b', 'thunk_c', 'guard', 'uke', 'blocked', 'ret_swell', 'down', 'break', 'whoosh', 'dodge', 'ollie', 'land', 'mawari_a', 'kaze', 'clap', 'nearmiss', 'gapopen', 'tap', 'rally', 'counter', 'counter_b', 'counter_c',
    'asai_a', 'asai_b', 'asai_c', 'kakera_ki_a', 'kakera_ki_b', 'kakera_ki_c', 'kakera_te_a', 'kakera_te_b', 'kakera_te_c',   // 浅い斬り・得物の欠片（docs/122 §9.13）
    'don', 'clear', 'tier_up', 'boss_bell', 'koiguchi', 'mawari_b', 'mawari_c', 'mawari_d', 'ear_lo', 'ear_mid', 'ear_hi'];   // koiguchi：主人公の居合の構え（docs/118）でも鳴らす
  const LATE = ['quench'];
  // 板の音（オーナー 2026-12-15「スケボーの音がデカすぎるよ」。docs/170 §15）：転がり・継ぎ目・着地・跳び・擦れ・曲がりを下げる。?skvol=0 で前の大きさ
  //   転がりは曲より約 −9dB（前は約 0dB）、一瞬の音は刀の当たりより小さく。転がりの速さで上がる分は 8m/秒（k=1.15）で頭打ち（前は 12m/秒で +4.4dB まで上がった）
  const SKV = Q.get('skvol') !== '0'; A.skVol = SKV;
  const SKG = SKV ? { thunk: MIX2 ? 0.8 : 0.45, land: 0.5, ollie: 0.5, skid: 0.6, dodge: 0.8 } : {};
  if (CLANG) LATE.push('perfect');   // 鍛冶場の最後の一打の前の完璧（戦いでは c4_perfect）
  if (CLANG) for (const f of CLANG_F) { const i = CORE1.indexOf(f.slice(3)); if (i >= 0) CORE1[i] = f; else CORE1.push(f); }   // 既定（案 4）では前の弾き・完璧を読まない
  if (MIX2) CORE2.push('skid_a', 'skid_b', 'skid_c');   // 鍛冶場（どのページからも開く）。戦いの音の後
  const STAGE_SFX = { 0: ['crow'], 1: ['crow', 'furin_noki', 'clank', 'flap_hato_a', 'flap_hato_b', 'flap_hato_c'], 6: ['crow', 'furin_noki', 'clank', 'gust', 'flap_hato_a', 'flap_hato_b'],   /* ステージ6（山の手の石段、docs/137 §3）：S1 の町の音に、坂を吹き下ろす風 */ 2: ['crow', 'furin_noki', 'maneki', 'gust', 'flap_suzume_a', 'flap_suzume_b', 'flap_suzume_c'], 3: ['crow', 'clank', 'gust', 'koiguchi', 'flap_suzume_a', 'flap_suzume_b', 'flap_suzume_c'], 4: ['creak', 'flap', 'clank', 'gust', 'flap_suzume_a', 'flap_suzume_b', 'flap_suzume_c'], 5: ['furin', 'gull', 'koiguchi', 'gust', 'creak', 'flap_hato_a', 'flap_hato_b', 'flap_hato_c'] };   // 居合の鯉口（S3・S5）・弓の軋み（S5）＝docs/78 §62
  // 床（<audio>、ループ）：ステージごとの組。g＝そのときの音量を返す関数（毎 0.25 秒に評価）
  const BEDS = { 0: ['wind_soft', 'wind_strong', 'town'], 1: ['wind_soft', 'wind_strong', 's1_cicada', 'town', 's2_hayashi'], 2: ['wind_soft', 'wind_strong', 's2_abura', 's2_higu', 's2_crowd', 's2_hayashi'],
    3: ['wind_soft', 'wind_strong', 's3_river', 's3_mushi'], 4: ['wind_strong', 'howl', 's4_rain', 's4_roof'], 5: ['wind_strong', 'howl', 's4_rain', 's5_sea', 's5_storm', 's5_dawn'], 6: ['wind_soft', 'wind_strong', 's2_higu', 'town'] };   // 6：夕の入りのひぐらしと町
  // 曲（<audio>）：bpm・off（最初の拍の時刻）は tools で測った値（docs/90 §2.4）。loop＝終わりで頭へ戻る
  const MUSIC = {
    home: { bpm: 130.1, off: 0.33, loop: true }, s1: { bpm: 120.06, off: 0.23, loop: true }, s2: { bpm: 122.2, off: 0.02, loop: true }, s3: { bpm: 156.3, off: 0.35, loop: true },
    s4: { bpm: 152.0, off: 0.0, loop: true }, s5: { bpm: 151.4, off: 0.05, loop: true }, boss: { bpm: 112.2, off: 0.07, loop: true }, boss5: { bpm: 131.2, off: 0.43, loop: true },
    theme_b: { bpm: 152, off: 0.0, loop: true, intro: 'theme_b_intro', introSkip: 3.06 },   /* メインテーマ「旅立ちの風」（B 部の別版、オーナー 2026-12-16 に決定）：前置き 4 小節（6.3 秒、初回だけ）＋ループ 40 小節（63.2 秒）。?theme=0 で前の home、?theme=a で主題 A（docs/170 §24） */
    theme_a: { bpm: 168, off: 0.0, loop: true },   /* 主題 A（168BPM・太鼓なし、オーナー 2026-12-15 に基調として決定）：16 小節ちょうどのループ。タイトル・ホーム。?theme=0 で前の home（docs/170 §16） */
    s7: { bpm: 130.0, off: 0.0, loop: true },   /* S7（寺町の屋根・月の夜）：Boss_Koto（G_P、CC0）の本体 32 小節。?s7bgm=0 で s2 の仮に戻る（docs/137 §8.19） */
    ring: { bpm: 152.0, off: 0.37, loop: true }, ending: { bpm: 99.1, off: 0.35, loop: true }, win: { bpm: 110, off: 0.01, loop: false }, lose: { bpm: 97.6, off: 0.4, loop: false },
    battle: { bpm: 184, off: 0.0, loop: true, intro: 'battle_intro', introSkip: 3.06 },   /* ボス戦（案 1「C 疾さ」、メインテーマの動機。統括の決め 2026-12-22）：前置き 4 小節（5.2 秒、初回だけ）＋ループ 40 小節（52.2 秒）。最後のボス（S5）は boss5 のまま。?battle=0 で前の boss（docs/170 §29・§30） */
    win2: { bpm: 152, off: 0.0, loop: false }, lose2: { bpm: 92, off: 0.0, loop: false },   /* 勝ち・負けの短い曲（メインテーマの動機 a を長調・b を短調。docs/170 §28）。?jingle=0 で前の win・lose */
  };
  // 仮の割り当て（統括 2026-12-11、docs/01）：曲の無いステージは今ある曲を借りる。遊ぶ順 1→6→2→3→7→4→5 で隣と重ならない方（S6＝s3、S7＝s2）。新しい曲が MUSIC に入れば、そちらが先
  const TRACK_ALIAS = { s6: 's3', s7: 's2' };
  const stageTrack = () => { const k = RING ? 'ring' : SN >= 1 ? 's' + SN : 's1'; return MUSIC[k] && !(k === 's7' && Q.get('s7bgm') === '0') ? k : TRACK_ALIAS[k] || 's1'; }, bossTrack = () => (S5 ? 'boss5' : 'boss');
  const THEMEQ = Q.get('theme'), TITLE_TRACK = THEMEQ === '0' ? 'home' : THEMEQ === 'a' ? 'theme_a' : 'theme_b';
  // ボス戦の曲を替える口（docs/170 §16.6）：MUSIC.battle が有る時だけ効く。?battle=0 で前の boss・boss5
  const BATTLE = Q.get('battle') !== '0' && !!MUSIC.battle; A.battle = BATTLE;
  const bossTrackB = () => (BATTLE && !S5 ? 'battle' : bossTrack());   // 最後のボスは別の曲（docs/184 の決まり 19：ステージ ＜ ボス ＜ 最後のボス）
  const JINGLE = Q.get('jingle') !== '0';
  const MOOD_TRACK = { title: TITLE_TRACK, run: stageTrack, duel: stageTrack, boss: bossTrackB, win: JINGLE ? 'win2' : 'win', lose: JINGLE ? 'lose2' : 'lose', end: 'ending' };

  // ───────────────────────── 状態 ─────────────────────────
  let lostOn = false;   // 負けた瞬間から曲を切る（風の音だけ残す。docs/100 §5）。'gameover'（暗転の後）で負けの曲へ、次の戦いで戻す
  let mood = 'title', tier = null, tierEvT = -9, cerT = -9, pfStreak = 0, chainN = 0, chainT = -9, duckLock = -9, bossT = -9, ambMute = -9, lpLock = -9, tellT = -9, slowOn = false;
  const fin = { t0: -9, cut: -9, ret: -9, forced: false };
  const GAME = { run: 1, duel: 1, boss: 1 };
  const TG = [0.86, 0.9, 0.95, 1, 1.04];                       // 段ごとの曲の音量
  const TCUT = [5200, 8000, 14000, 18000, 18000];              // 段ごとの曲の明るさ（低い段はこもる＝層が少ない代わり）
  const TRATE = [0.985, 1, 1.015, 1.03, 1.04];                 // 段ごとの曲の速さ（音程は保つ。?tempo=0 で 1）
  const tempoOn = () => !(Q.get('tempo') === '0') && !(R.cfg && R.cfg.tempoShift === false);
  const tiered = () => tier != null && !!GAME[mood];
  A.bpm = 120; A.mood = mood; A.tier = null;
  const buf = {}, lead = {}, loading = {}, MISSING = [];         // 展開した音、頭の無音（MP3 の遅れ）の秒、読み込み中、無かった音
  const LOG = []; const COUNT = {}; A.log = LOG; A.counts = COUNT;  // 鳴らした音名の記録（確かめ用）
  A.s1 = { nFurin: 0, nMin: 0, nClank: 0, nTaiko: 0, nHigu: 0, nVoice: 0, first: false }; A.s3 = { nTrain: 0, nBell: 0 }; A.s4 = { nCreak: 0, nClank: 0, nFlap: 0, nThunder: 0 };

  // ───────────────────────── 文脈と出口 ─────────────────────────
  function gainNode(v, dest) { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function filt(type, f, q, dest) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; if (dest) b.connect(dest); return b; }
  // 残響の応答（畳み込みの係数）：録音した路地のインパルス応答（assets/audio/ir/ir_alley.mp3、freesound 724672、CC0。docs/122 §5 P1・§9）。
  //   旧は雑音から作った 2.2 秒の応答（コードの合成。docs/122 §4.1 の 2）。仮：試聴の MP3（有損失）から作った。元の WAV を取ったら同じ名前で差し替える。読めるまで（と読めない時）は残響なし（合成へ戻らない）
  function loadIR(cv) {
    fetch(BASE + 'ir/ir_alley.mp3').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)
      .then((ab) => new Promise((res) => { if (!ab || !ctx) { res(null); return; } try { const p = ctx.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } }))
      .then((b) => {
        if (!b || !ctx) { MISSING.push('ir_alley'); return; }
        const d = b.getChannelData(0), n = Math.min(d.length, 8192); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i]));   // 頭の無音（MP3 の符号化の遅れ）を除く＝送りの残響が遅れない
        let i0 = 0; const th = Math.max(1e-4, pk * 0.01); while (i0 < n && Math.abs(d[i0]) < th) i0++; i0 = Math.max(0, i0 - 32);
        const t = ctx.createBuffer(b.numberOfChannels, b.length - i0, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) t.getChannelData(c).set(b.getChannelData(c).subarray(i0));
        cv.buffer = t; A.irSec = +(t.duration).toFixed(3);
      });
  }
  const LIM = { th: -4, ceil: 0.87, pre: 0.9 * 0.97 / 0.87 * Math.pow(10, -2 / 20) };   // pre：小さい音の通りを旧（0.9×tanh の傾き×0.97）から −2dB。3 分の遊びの I が S1 −14.1・S4 −15.8 LUFS で目標（−16〜−18）より大きかった（docs/122 §9.10）
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { if (!A._mkctx && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* 古い Safari には無い */ }   // 消音スイッチに従う（docs/01 2026-12-01）
    ctx = A._mkctx ? A._mkctx() : SH ? SH.unlock() : new AC({ latencyHint: 'interactive' }); if (!ctx) return false;
    try { localStorage.setItem('kz.audio.rate', String(ctx.sampleRate)); } catch (e) { /* 覚えられなくても動く */ }   // 次の起動の触れる前の展開（docs/121 A-17）
    // 出口（docs/122 §9.9）：master → リミッタ（DynamicsCompressor：−4dBFS から 20:1、立ち上がり 1ms、戻り 100ms。先読み 6ms は実装の内）→ 自動の持ち上げを打ち消す → 軟らかい天井（tanh、±1 で 0.87＝−1.2dBFS）→ 出力。
    //   旧は tanh の天井（0.97）だけで、被弾・とどめ・予兆が同じコマに重なると天井に当たって歪んだ（§4.3 の 12）。小さい音の通り（約 1.2 倍）は旧と同じ
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; curve[i] = Math.tanh(x * 1.1) / Math.tanh(1.1) * LIM.ceil; }
    shaper.curve = curve; shaper.connect(ctx.destination); outNode = shaper;
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = LIM.th; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.1;
    const mk = gainNode(Math.pow(10, -0.6 * -LIM.th * (1 - 1 / 20) / 20), shaper); lim.connect(mk); A._lim = lim;   // Web Audio の圧縮は持ち上げ（makeup）を自分で掛ける：0.6×（閾値の分×(1−1/比)）dB。打ち消して音量を変えない
    master = gainNode(0, gainNode(LIM.pre, lim));
    // 曲：デッキ → musicLP → musicHP → duckG → musicBus（音量）→ 圧縮 → master
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.01; comp.release.value = 0.25; comp.connect(master); A._comp = comp;
    musicBus = gainNode(0, comp); nagiM = gainNode(1, musicBus); tellM = gainNode(1, nagiM); duckG = gainNode(1, tellM); musicHP = filt('highpass', 20, 0.5, duckG); musicLP = filt('lowpass', 18000, 0.5, musicHP);   // tellM＝予兆のダッキング（duckG とは別。docs/122 §2.4）
    // 効果音：strip → sfxIn → sfxBus（音量）→ master（圧縮は通さない＝入力から音まで遅れない）。cerG＝昇段などの儀式の音（とどめで黙らせる）
    sfxBus = gainNode(1, master); sfxIn = gainNode(1, sfxBus); cerG = gainNode(1, sfxIn);
    for (const k of LAYERS) { LD[k] = gainNode(1, sfxIn); LG[k] = gainNode(1, LD[k]); }
    if (MIX2) LG.combat.gain.value = 1.41;   // ?mix=2：戦いの群れ（弾き・斬れた・被弾・予兆・崩し・とどめ）を +3dB。打ちの瞬間の M で曲の上に出す（docs/170 §6.5。前は曲より中央値 −2.2dB、床より −11.5dB）
    // 残響：送り（verbIn）→ 畳み込み → sfxBus。スローの間は送りを増やす（弾きの残響が伸びる）
    //   濡れた音の大きさ：旧の応答と同じ送りで M が平均 +0.9dB（docs/122 §9）なので、verbOut を 0.55 → 0.5（スローの間 0.9 → 0.82）
    verbIn = gainNode(1, null); conv = ctx.createConvolver(); verbIn.connect(conv); verbOut = gainNode(VERB_OUT, sfxBus); conv.connect(verbOut); loadIR(conv);
    // 床：bed → ambBus → ambLP（スローで遠のく）→ sfxBus（効果音の音量と消音に従う）
    // 凪（一拍）：nagiA（周りの音）・nagiM（曲）を −18dB、windG（風）を 0。斬りで一気に戻す
    // 風の向き：windLP（追い風＝背から、こもった低い風）・windPk（向かい風＝前から、明るく直接）。縦持ちでは左右の定位が弱い（推測）ので音色で分ける
    ambLP = filt('lowpass', 18000, 0.5, sfxBus); nagiA = gainNode(1, ambLP); ambIn = nagiA; ambBus = gainNode(0, nagiA); skIn = gainNode(1, ambIn);   // 板の転がりと継ぎ目（測りの口を分けるだけ。音は変えない。docs/170 §15）
    windG = gainNode(1, ambBus); windPk = filt('peaking', 2800, 0.8, windG); windPk.gain.value = 0; windLP = filt('lowpass', 18000, 0.5, windPk);
    A.ctx = ctx; A.master = outNode; A.musicBus = musicBus; A.sfxBus = sfxBus;
    applyVol(0);
    return true;
  }

  // ───────────────────────── 読み込み（効果音は展開、曲・床は流す） ─────────────────────────
  const url = (n, dir) => BASE + (dir || (n === 'thunder_a' ? 'amb' : 'sfx')) + '/' + n + (dir === 'bgm' ? '.m4a' : '.mp3');   // 曲は AAC（iOS の本来の形。継ぎ目は小節の頭）、効果音・床は MP3
  const fetched = {};   // 圧縮のまま先に取っておく（展開は文脈ができてから）。小さい（1 個 3〜30KB）
  function prefetch(n) { if (fetched[n] || buf[n]) return fetched[n]; fetched[n] = fetch(url(n)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null); return fetched[n]; }
  // 触れる前の展開（docs/121 A-17）：最初の戦いの音（CORE1）は、タイトルの間に OfflineAudioContext で PCM に展開しておく。文脈（ctx）は触れた時にしか作れない（iOS・Chrome の自動再生の決まり）。
  //   標本化周波数は、前に触れて作った文脈の周波数（端末に覚える。初めての起動は 48000Hz＝iPhone の出力）で展開し、触れて作った文脈が同じ周波数ならそのまま使う。
  //   違えば捨てて、今までどおり ctx で展開し直す（音は一切変わらない）。?nopredec で切る
  const PRE_RATE = (() => { try { return +localStorage.getItem('kz.audio.rate') || 48000; } catch (e) { return 48000; } })(), pre = {}; let preCtx = null;
  function predecode(n) {
    if (pre[n] || buf[n] || ctx || /[?&]nopredec\b/.test(location.search)) return; const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return;
    pre[n] = prefetch(n).then((ab) => { if (!ab || ctx) return null; try { preCtx = preCtx || new OAC(1, 1, PRE_RATE); } catch (e) { return null; }
      return new Promise((res) => { try { const p = preCtx.decodeAudioData(ab.slice(0), res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } }); });   // slice：展開は元の ArrayBuffer を手放すので、写しを渡す（周波数が違った時に ctx で展開し直す元を残す）
  }
  A.preStat = () => ({ n: Object.keys(pre).length, rate: PRE_RATE, used: A._preUsed || 0 });
  function decode(n) {
    if (buf[n] || loading[n]) return loading[n] || Promise.resolve(buf[n]);
    loading[n] = (async () => {
      let b = null; if (pre[n] && ctx && ctx.sampleRate === PRE_RATE) { b = await pre[n]; if (b) A._preUsed = (A._preUsed || 0) + 1; } delete pre[n];
      const ab = b ? null : await prefetch(n); delete fetched[n];
      if (!b && (!ab || !ctx)) { MISSING.push(n); return null; }
      if (!b) b = await new Promise((res) => { try { const p = ctx.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch (e) { res(null); } });
      if (!b) { MISSING.push(n); return null; }
      // 頭の無音（MP3 の符号化の遅れ。Safari は飛ばさないことがある）を測って、鳴らす時に飛ばす＝入力から音までを遅らせない
      const d = b.getChannelData(0); let pk = 0; for (let i = 0; i < Math.min(d.length, 8192); i++) pk = Math.max(pk, Math.abs(d[i]));
      let i0 = 0; const th = Math.max(1e-4, pk * 0.01); while (i0 < Math.min(d.length, 8192) && Math.abs(d[i0]) < th) i0++;
      lead[n] = n === 'roll' ? 0 : Math.max(0, (i0 - 32) / b.sampleRate);
      buf[n] = b; return b;
    })();
    return loading[n];
  }
  const memBytes = () => { let s = 0; for (const k in buf) s += buf[k].length * buf[k].numberOfChannels * 4; return s; };
  A.mem = () => ({ decodedBytes: memBytes(), decodedMB: +(memBytes() / 1048576).toFixed(2), sounds: Object.keys(buf).length, missing: MISSING.slice(), sampleRate: ctx ? ctx.sampleRate : 0, streams: POOL.filter((p) => p.busy).length });
  //   並べて読む（同時に 6 本）。前は 1 本ずつ取って展開を待っていたので、通信の遅れ（1 本ごと）と主の糸の混み（展開の知らせを待つ順番）が足し算になっていた（docs/122 §9.12）
  async function loadSet(list) { const q = list.slice(); const w = async () => { while (q.length && ctx) await decode(q.shift()); }; await Promise.all(Array.from({ length: Math.min(6, q.length) }, w)); }
  // ステージの組に無い物は手放す（同じページでステージが変わった時。普段はページの読み直しで全部消える）
  function releaseExcept(keep) { const k = new Set(keep); for (const n in buf) if (!k.has(n)) { delete buf[n]; delete lead[n]; delete loading[n]; } }
  const NOTREADY = {}; A.notReady = NOTREADY;
  const EXTRA = [];   // 部隊が A.def で足した素材（全ステージで持つ）
  A.loadStage = (n) => { const keep = CORE1.concat(CORE2, STAGE_SFX[n] || [], EXTRA, LATE); releaseExcept(keep); return loadSet(STAGE_SFX[n] || []); };

  // ───────────────────────── <audio> の束（曲と床を流す） ─────────────────────────
  const POOL = [], POOLN = 9;
  const SILENT = (() => { try { const sr = 8000, n = 400, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); } catch (e) { return ''; } })();
  function poolInit() {   // 最初の触れの中で呼ぶ：作って、無音を一度鳴らして止める（iOS の「触れてから」の制限を外す）
    if (POOL.length || !ctx || !ctx.createMediaElementSource) return;
    if (SH) { SH.unlock(); for (const p of SH.pool) POOL.push(p); return; }   // 殻の束を借りる（祝福は殻が触れの中で済ませた）
    for (let i = 0; i < POOLN; i++) {
      const el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; el.setAttribute('playsinline', ''); el.loop = false;
      try { el.preservesPitch = true; el.webkitPreservesPitch = true; el.mozPreservesPitch = true; } catch (e) { /* */ }
      let node = null; try { node = ctx.createMediaElementSource(el); } catch (e) { node = null; }
      const g = gainNode(0, null); if (node) node.connect(g);
      const p = { el, g, busy: false, owner: null, name: '' }; POOL.push(p);
      if (SILENT) { el.src = SILENT; const pr = el.play(); if (pr && pr.then) pr.then(() => { if (!p.busy && p.name === '') el.pause(); }, () => {}); }   // 祝福の無音を止めるのは、まだ誰も借りていない時だけ（docs/170 §3.4：曲がすぐ始まると、無音の play の後の pause が曲の要素を止め、曲が 1 曲まるごと鳴らなかった）
    }
  }
  const take = (owner) => { const p = POOL.find((x) => !x.busy); if (!p) return null; p.busy = true; p.owner = owner; p.fid = FID; return p; };
  function give(p) { if (!p) return; try { p.el.pause(); } catch (e) { /* */ } p.g.gain.cancelScheduledValues(0); p.g.gain.value = 0; try { p.g.disconnect(); } catch (e) { /* */ } p.busy = false; p.owner = null; p.name = ''; }
  function startEl(p, name, dir, at) {
    const u = url(name, dir); if (p.name !== u) { p.el.src = u; p.name = u; }
    try { p.el.currentTime = at || 0; } catch (e) { /* */ }
    const pr = p.el.play(); if (pr && pr.catch) pr.catch(() => {});
  }
  // 流し（曲・床に共通）：2 本の <audio> を、終わりの xf 秒で重ねて継ぐ（ループ）。g＝目標の音量（setTargetAtTime）
  function Stream(name, dir, dest, o) {
    o = o || {}; const S = { name, dir, dest, loop: o.loop !== false, xf: o.xf || 0.25, vol: 0, cur: null, nxt: null, dur: 0, gone: false, rate: 1 };
    S.intro = o.intro || null; S.introSkip = o.introSkip || 0;   // introSkip＝前置きの後に本体を鳴らし始める秒（前置きが本体の頭の数秒を含む時）   // 初回だけ鳴らす前置き（同じテンポ・小節の倍数）。終わったら本体のループへ渡す（docs/170 §24）
    S.start = (t0) => { const p = take(S); if (!p) return false; p.g.connect(dest); S.cur = p; if (S.intro && !t0) { p.isIntro = true; startEl(p, S.intro, dir, 0); } else startEl(p, name, dir, t0 || 0); p.el.playbackRate = S.rate; p.g.gain.setTargetAtTime(S.vol, ctx.currentTime, 0.05); return true; };
    S.set = (v, tc) => { S.vol = v; for (const p of [S.cur, S.nxt]) if (p && !p.fading) p.g.gain.setTargetAtTime(v, ctx.currentTime, tc || 0.25); };
    S.setRate = (r) => { S.rate = r; for (const p of [S.cur, S.nxt]) if (p) try { p.el.playbackRate = r; } catch (e) { /* */ } };
    S.tick = () => {
      const p = S.cur; if (!p || S.gone) return;
      if (p.el.paused && !p.fading && !paused && !hidden && ctx.state === 'running' && p.el.readyState >= 2 && !(S.loop === false && p.el.ended) && !(p.isIntro && p.el.ended)) { const now = performance.now(); if (!S.kick || now - S.kick > 1000) { S.kick = now; S.kicks = (S.kicks || 0) + 1; A.streamKicks = (A.streamKicks || 0) + 1; const pr = p.el.play(); if (pr && pr.catch) pr.catch(() => {}); } }   // 見張り：流れの要素が知らぬ間に止まっていたら起こす（1 秒に 1 回まで）
      const d = p.el.duration; if (!(d > 0)) return; S.dur = d;
      if (p.isIntro) {   // 前置きの終わり：本体を頭から鳴らし、前置きは渡した後に返す（音量はそのまま）
        const leftI = (d - p.el.currentTime) / (S.rate || 1);
        if (!S.nxt && leftI < 0.6) { const q = take(S); if (q) { q.g.connect(dest); q.g.gain.value = 0; startEl(q, name, dir, S.introSkip); q.el.pause(); S.nxt = q; } }
        if (S.nxt && (leftI <= 0.012 || p.el.ended)) { const q = S.nxt, now = ctx.currentTime; try { q.el.currentTime = S.introSkip; } catch (e) { /* */ } q.el.playbackRate = S.rate; const pr = q.el.play(); if (pr && pr.catch) pr.catch(() => {});
          q.g.gain.cancelScheduledValues(now); q.g.gain.setValueAtTime(S.vol, now); p.g.gain.cancelScheduledValues(now); p.g.gain.setValueAtTime(0, now + 0.01); setTimeout(() => give(p), 80); S.cur = q; S.nxt = null; A.introDone = (A.introDone || 0) + 1; }
        else if (!S.nxt && (leftI <= 0.012 || p.el.ended)) { p.isIntro = false; startEl(p, name, dir, S.introSkip); try { p.el.playbackRate = S.rate; } catch (e) { /* */ } A.introDone = (A.introDone || 0) + 1; }   // 空きの <audio> が無い時は、同じ物で本体へ移る
        return;
      }
      const left = (d - p.el.currentTime) / (S.rate || 1);
      if (!S.loop) { if (p.el.ended) { give(p); S.cur = null; S.gone = true; } return; }
      if (!S.nxt && left < S.xf + 0.35) { const q = take(S); if (q) { q.g.connect(dest); q.g.gain.value = 0; startEl(q, name, dir, 0); q.el.pause(); S.nxt = q; } }   // 先に読ませておく
      if (S.nxt && left <= S.xf && !S.nxt.on) {   // 継ぎ：次を頭から、短く等電力で重ねる
        const q = S.nxt, now = ctx.currentTime; q.on = true; try { q.el.currentTime = 0; } catch (e) { /* */ } q.el.playbackRate = S.rate; const pr = q.el.play(); if (pr && pr.catch) pr.catch(() => {});
        q.g.gain.cancelScheduledValues(now); q.g.gain.setValueAtTime(0, now); q.g.gain.linearRampToValueAtTime(S.vol, now + S.xf);
        p.fading = true; p.g.gain.cancelScheduledValues(now); p.g.gain.setValueAtTime(p.g.gain.value, now); p.g.gain.linearRampToValueAtTime(0, now + S.xf + 0.05);
        setTimeout(() => { give(p); p.fading = false; }, (S.xf + 0.15) * 1000); S.cur = q; S.nxt = null; q.on = false;
      }
    };
    S.pos = () => (S.cur ? S.cur.el.currentTime : 0);
    S.stop = (tc) => { S.gone = true; const now = ctx.currentTime; for (const p of [S.cur, S.nxt]) if (p) { p.fading = true; p.g.gain.cancelScheduledValues(now); p.g.gain.setTargetAtTime(0, now, tc || 0.2); setTimeout(() => { give(p); p.fading = false; }, (tc || 0.2) * 5000); } S.cur = S.nxt = null; };
    S.pause = () => { for (const p of [S.cur, S.nxt]) if (p) try { p.el.pause(); } catch (e) { /* */ } };
    S.resume = () => { if (S.cur && !S.gone) { const pr = S.cur.el.play(); if (pr && pr.catch) pr.catch(() => {}); } };
    return S;
  }

  // ───────────────────────── 曲 ─────────────────────────
  let deck = null, deckName = '', pendingTrack = null, firstReady = false;
  const trackOf = (m) => { const t = MOOD_TRACK[m]; return typeof t === 'function' ? t() : t; };
  const introPlayed = {};
  function playTrack(name, fadeIn, fadeOut) {
    if (!ctx || !POOL.length || (!firstReady && !MIX2)) { pendingTrack = name; return; }   // ?mix=2：曲は最初の戦いの音の展開を待たない（<audio> で流すので展開は要らない。docs/170 §3.2）   // 最初の戦いの音が読めるまで曲は待つ（通信と展開を先に効果音へ）
    if (deckName === name && deck && !deck.gone) return;
    if (deck) deck.stop(fadeOut || 0.6);
    deckName = name; const M = MUSIC[name]; if (!M) { deck = null; return; }
    deck = Stream(name, 'bgm', musicLP, { loop: M.loop, xf: 0.06, intro: M.intro && !introPlayed[name] ? M.intro : null, introSkip: M.introSkip || 0 }); deck.meta = M; deck.vol = 0; if (M.intro) introPlayed[name] = true;   // 前置きはその曲の初回だけ
    deck.rate = tiered() && tempoOn() ? TRATE[tier] : 1;
    if (!deck.start(0)) { deck = null; return; }
    deck.set(1, fadeIn || 0.15); A.bpm = M.bpm * deck.rate;
  }
  // 拍の時計：曲の再生位置から（曲が無い時は実時間の仮の拍）
  const outLat = () => (ctx && (ctx.outputLatency || ctx.baseLatency)) || 0;
  function clock() { if (!deck || !deck.cur || !deck.meta) return null; const M = deck.meta, t = deck.pos(); if (!(t >= 0)) return null; return { t, spb: 60 / M.bpm / (deck.rate || 1), off: M.off, r: deck.rate || 1 }; }
  function untilGrid(beats) { const c = clock(); const spb = c ? c.spb : 60 / A.bpm; if (!c) { const b = spb * beats; return b - ((performance.now() / 1000) % b); }
    const L = spb * beats, ph = (((c.t - c.off) / c.r) % L + L) % L; return L - ph; }
  A.nextBarIn = () => (live() && fin.ret > ctx.currentTime ? fin.ret - ctx.currentTime : untilGrid(4)) + outLat();
  A.toBar = A.nextBarIn;
  A.nextBeatIn = () => untilGrid(1) + outLat();
  Object.defineProperty(A, 'barPhase', { configurable: true, get() { const b = 240 / A.bpm; return clamp(1 - A.nextBarIn() / b, 0, 1); } });
  Object.defineProperty(A, 'beat', { configurable: true, get() { const spb = 60 / A.bpm; return clamp(1 - untilGrid(1) / spb, 0, 1); } });
  A.ahead = () => {};   // 前は合成の予約を先へ伸ばす口。流す曲では要らない（呼ばれても何もしない）

  let flowK = 1;   // 体験の層（sk_flow.js、docs/121 C）が掛ける曲の倍：谷で遠のく・ボスの入りと勝った後に抜く。1＝何もしない
  function musicGain() { return muted || lostOn || (SNDM < 3) ? 0 : vol.music * vol.music * 0.62 * (MIX2 ? 1.19 : 1) * (paused ? 0.45 : 1) * (tiered() ? TG[tier] : 1) * flowK; }
  A.flowK = 1; A.flow = (v, tc) => { flowK = clamp(+v || 0, 0, 1); A.flowK = flowK; if (ctx && musicBus) musicBus.gain.setTargetAtTime(musicGain(), ctx.currentTime, tc || 0.3); };
  function applyVol(tc) {
    if (!ctx) return; const now = ctx.currentTime, t = tc == null ? 0.05 : tc;
    musicBus.gain.setTargetAtTime(musicGain(), now, t || 0.01);
    sfxBus.gain.setTargetAtTime(muted ? 0 : vol.sfx * vol.sfx * 1.05, now, t || 0.01);
  }
  // 崖っぷち（主人公の命が 25% 未満の間）：曲の高い方だけ絞る（低域通過 1.8kHz）。入りは 0.4 秒でなじませ、抜けたら 0.6 秒で戻す。音は足さない（docs/121 C-17、hpbar.js が呼ぶ）
  let lowOn = false; A.low = { on: false, n: 0, last: null, cut: 1800, tIn: 0.4, tOut: 0.6 };
  const lpCut = () => { const cut = paused ? 900 : tiered() ? TCUT[tier] : 18000, c2 = slowOn ? Math.min(cut, 1600) : cut; return lowOn ? Math.min(c2, A.low.cut) : c2; };
  A.lowHp = (on) => { on = !!on; if (on === lowOn) return; lowOn = on; A.low.on = on; A.low.n++;
    if (!ctx || !musicLP) { A.low.last = null; return; } const now = ctx.currentTime, tc = on ? A.low.tIn : A.low.tOut, held = now < lpLock;
    if (!held) musicLP.frequency.setTargetAtTime(lpCut(), now, tc);   // 被弾の凹み・とどめの間（lpLock）の中なら触らない：その後の applyLevels が lowOn を見て戻す
    A.low.last = { ctxT: +now.toFixed(3), on, tc, target: lpCut(), held }; };
  function applyLevels(t, tc) {
    if (!ctx) return; t = t || ctx.currentTime;
    const cut = lpCut();
    if (t >= lpLock) musicLP.frequency.setTargetAtTime(cut, t, tc || 0.15);
    musicHP.frequency.setTargetAtTime(tiered() && tier === 4 ? 200 : 20, t, tc || 0.15);   // 凪：低域を抜いた静かな頂点
    musicBus.gain.setTargetAtTime(musicGain(), t, tc || 0.12);
    if (deck && tempoOn()) { const r = tiered() ? TRATE[tier] : 1; if (Math.abs(r - (deck.rate || 1)) > 1e-3) { deck.setRate(r); A.bpm = deck.meta.bpm * r; } }
  }

  // ───────────────────────── 効果音（同時発音の上限・行き先の束） ─────────────────────────
  const MAXV = 14, STRIPS = [], VOICES = [], VERB_OUT = 0.5, VERB_SLOW = 0.82;
  function strip() {   // 行き先の束：gain → panner → sfxIn（＋残響の送り）。使い回す
    let s = STRIPS.find((x) => !x.busy); if (s) { s.busy = true; return s; }
    if (STRIPS.length >= MAXV + 4) return null;
    const g = ctx.createGain(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null, send = gainNode(0, verbIn), lp = filt('lowpass', 18000, 0.5, null);
    g.connect(lp); if (pn) { lp.connect(pn); s = { g, pn, send, lp, busy: true, out: pn }; } else s = { g, pn: null, send, lp, busy: true, out: lp };
    lp.connect(send); s.dest = null; STRIPS.push(s); return s;
  }
  function route(s, dest) { if (s.dest === dest) return; try { s.out.disconnect(); } catch (e) { /* */ } s.out.connect(dest); s.out.connect(s.send); s.dest = dest; }
  function stopVoice(v) { try { v.src.stop(); } catch (e) { /* */ } }
  function play(n, o) {
    const b = buf[n]; if (!b) { if (ctx) NOTREADY[n] = (NOTREADY[n] || 0) + 1; if (!loading[n] && ctx && !/_rev$/.test(n)) decode(n); return null; }   /* *_rev は素材でなく、revOf が逆回しで作る音（取りに行くと 404）。作られる前は黙って飛ばす */   // 読めていない：黙って飛ばす（数だけ数える＝A.notReady）
    o = o || {}; const now = ctx.currentTime;
    for (let k = VOICES.length - 1; k >= 0; k--) if (VOICES[k].end <= now) { VOICES[k].s.busy = false; VOICES.splice(k, 1); }
    const pri = o.pri || 0;
    if (VOICES.length >= MAXV) {   // 一番弱くて古い音を止める（自分より弱い物が無ければ鳴らさない）
      let w = -1; for (let k = 0; k < VOICES.length; k++) if (VOICES[k].pri < pri && (w < 0 || VOICES[k].pri < VOICES[w].pri || (VOICES[k].pri === VOICES[w].pri && VOICES[k].t0 < VOICES[w].t0))) w = k;
      if (w < 0) return null; const v = VOICES[w]; v.s.g.gain.setTargetAtTime(0, now, 0.01); stopVoice(v); v.s.busy = false; VOICES.splice(w, 1);
    }
    const s = strip(); if (!s) return null;
    const src = ctx.createBufferSource(); src.buffer = b; const rate = (o.rate || 1); src.playbackRate.value = rate;
    if (o.loop) { src.loop = true; src.loopStart = o.loopStart || 0; src.loopEnd = o.loopEnd || b.duration; }
    const t = Math.max(now, o.at || now);
    if (o.nm) {   // 同じ名前の同時の数（docs/122 §0 の 5）：鳴っている・鳴る予定の同名が cap 以上なら、古い方をこの音の頭で 20ms で消す
      const same = VOICES.filter((x) => x.nm === o.nm && x.end > t).sort((a, b) => a.t - b.t);
      while (same.length >= (o.cap || 2)) { const w = same.shift(); w.s.g.gain.setTargetAtTime(0, Math.max(now, t), 0.007); try { w.src.stop(Math.max(now, t) + 0.03); } catch (e) { /* */ } w.end = Math.max(now, t) + 0.03; A.capped = (A.capped || 0) + 1; }
    }
    if (o.ch && CHOKE) {   // 同じ組（刀の当たり）の前の音の長い鳴りを、この音の頭から 0.1 秒ほどで消す（鳴りが重なって濁らないように。docs/170 §13.5）
      for (const w of VOICES) if (w.ch === o.ch && w.end > t && w.t < t) { const at = Math.max(now, t); w.s.g.gain.cancelScheduledValues(at); w.s.g.gain.setTargetAtTime(0, at, CHOKE_TC); try { w.src.stop(at + 0.25); } catch (e) { /* */ } w.end = at + 0.25; A.choked = (A.choked || 0) + 1; }
    }
    s.g.gain.cancelScheduledValues(now); s.g.gain.setValueAtTime(o.gain == null ? 1 : o.gain, now);
    if (s.pn) s.pn.pan.value = clamp(o.pan || 0, -1, 1);
    s.lp.frequency.value = o.lp || 18000; s.send.gain.value = o.verb || 0;
    route(s, o.dest || sfxIn); src.connect(s.g);
    const off = o.offset != null ? o.offset : (lead[n] || 0);
    src.start(t, off);
    const end = o.loop ? 1e9 : t + (b.duration - off) / rate + 0.05;
    const v = { src, s, end, pri, t0: now, t, n, nm: o.nm || '', ch: o.ch || '' }; VOICES.push(v);
    src.onended = () => { const i = VOICES.indexOf(v); if (i >= 0) VOICES.splice(i, 1); s.busy = false; try { src.disconnect(); } catch (e) { /* */ } };
    A.maxVoices = Math.max(A.maxVoices || 0, VOICES.length);
    return v;
  }
  A.maxVoices = 0;
  const CHOKE_TC = 0.03, CHOKE = Q.get('choke') !== '0';   // 前の鳴りを消す速さ（時定数、秒）。?choke=0 で消さない（比べ用）
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  // 直前に鳴らした替えを選ばない（Wwise の Random Container の「Avoid repeating last」、FMOD の shuffle。docs/122 §1.2）
  const lastF = {};
  const pickNR = (name, arr, nr) => { if (arr.length < 2) return arr[0]; const ok = arr.filter((x) => buf[x]), a = ok.length ? ok : arr;   // 読めた替えから選ぶ（読み込み中の替えを引いて黙らない）
    if (!nr || a.length < 2) return pick(a); const c = a.filter((x) => x !== lastF[name]); return pick(c.length ? c : a); };
  // 同じ名の替え音どうしの音量の揃え（最大の瞬間の音量 M を測って、一番大きい替えに合わせる。2026-12-07 統括：hit_b が 3.5dB、parry_c が 1.8dB 小さく、当たりの強さがくじ引きで揺れていた。docs/98 J）
  //   2026-12-09：弾きは作り直した（parry_b −0.4dB・parry_c −1.0dB）、回り斬り mawari_d −0.5dB（docs/122 §9）
  const TRIM = { hit_b: 1.45, parry_b: 1.05, parry_c: 1.12, slash_b: 1.2, slash_c: 1.08, mawari_d: 1.06, flap_hato_b: 2.6, counter_b: 1.3, counter_c: 1.45, thunk_c: 1.1, asai_b: 1.19, asai_c: 1.15, kakera_ki_b: 1.74, kakera_ki_c: 1.43, kakera_te_b: 1.1, kakera_te_c: 0.45, skid_b: 1.2, skid_c: 0.95 };   // skid：M 最大を a に揃える（docs/170 §6.6）   // counter_b・c、thunk_c：M 最大を a に揃える（docs/122 §9.11）
  const layerIn = (k) => (k && LD[k] ? LG[k] : LG.combat);
  // 名前で鳴らす（表の音量・揺れ・残響）。o.gain・o.pan・o.rate・o.at・o.layer（群れを替える）・o.vary（揺れの量。false＝揺らさない、既定 1）を足せる
  function fire(name, o) {
    const D = SFX[name]; if (!D || !ctx) return null; o = o || {};
    if (SNDM < 4 && (SNDM === 0 || D.amb || (o.layer || D.L || 'combat') !== 'combat' || NOT_CORE[name])) return null;   // 音の段（上の SNDM）
    if (MIX2 && name === 'glint' && Q.get('glint2') === '1') return fire('kakera_te', { rate: 1.35, gain: 0.9, at: o.at, pan: o.pan, layer: 'combat' });   // 比べ（?mix=2&glint2=1）：着弾 175ms 前の合図を、アニメの「きらーん」の代わりに録った小さな金属の欠けの音で
    if (MIX2 && (DROP2[name] || (name === 'tier_up' && GAME[mood]))) { COUNT['drop2:' + name] = (COUNT['drop2:' + name] || 0) + 1; return null; }   // ?mix=2：アニメの合図を外す（昇段の「きらーん」も遊びの中だけ外す。結果の画面の Lv 上げは残す）
    if (MIX2 && name === 'finisher') { o = Object.assign({}, o, { lp: Math.min(o.lp || 18000, 3600) }); fire('hit', { gain: 0.9, rate: 0.9, at: o.at, pan: o.pan }); }   // ?mix=2：とどめの音の「きらり」の層（4kHz より上）を 3.6kHz の低域通過で抜き、斬れた音（hit）を重ねて刃の立ち上がりを戻す
    const vr = o.vary === false ? 0 : o.vary == null ? 1 : clamp(+o.vary || 0, 0, 2);
    const n = pickNR(name, D.f, D.nr), jit = D.jit && vr ? 1 + rnd(-D.jit, D.jit) * vr : 1, gj = D.gj && vr ? Math.pow(10, rnd(-D.gj, D.gj) * vr / 20) : 1;
    const v = play(n, { gain: D.lv * (TRIM[n] || 1) * (SKG[name] || 1) * gj * (o.gain == null ? 1 : o.gain), pan: o.pan, rate: (o.rate || 1) * jit, at: o.at, offset: o.offset, pri: D.pri, verb: (D.verb || 0) * (slowOn ? 1.8 : 1) * (o.verbK || 1), lp: o.lp || D.lp,
      nm: name, ch: D.ch, cap: D.cap || 2, dest: o.dest || (D.amb ? ambIn : layerIn(o.layer || D.L)) });
    if (v) lastF[name] = n;
    if (v) { LOG.push({ t: +ctx.currentTime.toFixed(3), name, file: n }); if (LOG.length > 400) LOG.shift(); COUNT[name] = (COUNT[name] || 0) + 1; }
    return v;
  }
  const lastAt = {};
  A.sfx = (name, o) => {
    if (!live() || hidden || !SFX[name]) return;
    const now = ctx.currentTime; if (lastAt[name] && now - lastAt[name] < 0.045) return; lastAt[name] = now;   // 二重呼び出しの抑止（バスと直の呼び出しが重なっても 1 回）
    o = o || {};
    try { (SPECIAL[name] || ((oo) => fire(name, oo)))(o); } catch (e) { console.error('[sfx ' + name + ']', e); }
  };
  // ── 部隊の口（docs/122 §9.3）：音の名前を足す・鳴らす・群れを下げる。鳴らし方の作法（替え・直前を避ける・揺れ・同時の数・群れ）はここが持つ ──
  //   A.def(name, {f:[ファイル名…], lv, jit, gj, nr, cap, L, verb, pri, lp, amb})：assets/audio/sfx/<ファイル名>.mp3 を名前に結ぶ（既にある名前は上書きしない＝表の持ち主はここ。上書きは over:true）
  //   A.play(name, {gain, pan, rate, at, layer, vary, lp, verbK})：鳴らす（A.sfx と同じ。layer＝群れを替える、vary＝揺れの量 0〜2・false）
  //   A.duckLayer(k, db, hold, att, rel)：群れ k（'music'・'combat'・'move'・'world'・'ui'）を db 下げる。A.setLayer(k, v, tc)：群れの音量（0〜1）
  A.layers = LAYERS.slice();
  // 鍛冶場の音の口（docs/170 §14.7。オーナー 2026-12-15「鍛冶場 前の音で」）：3D 鍛冶場（P2 の v5）が拍の出来事の時刻で呼ぶ。音の中身は forge.js の前の組み合わせのまま
  //   forgeCue('hit', {tier, last, quick, i})＝槌（弾きの音を低く＋太鼓）／('quench', {tier})＝じゅっ＋素振りの風／('reveal', {tier})＝鯉口（宝刀より上は光、名刀は鐘）／('shinki')＝神器刀の鐘と開け
  //   'charge'（溜め）と 'gap'（焼き入れの前の間）は、前の組み合わせに音が無いので鳴らさない（true を返す＝口はある）
  A.forgeCue = (k, o) => { if (!live()) return false; o = o || {}; const tier = clamp(+o.tier || 0, 0, 4), sfx = A.sfx;
    if (k === 'hit') { if (o.quick) sfx('blocked', { rate: 0.8 + 0.06 * tier + 0.02 * ((o.i | 0) % 3), gain: 0.7 + 0.12 * tier }); else { sfx('blocked', { rate: 0.62 + 0.05 * tier + (o.last ? 0.04 : 0), gain: 1.1 + 0.15 * tier }); sfx('don', { rate: 0.7, gain: 0.6 + (o.last ? 0.5 : 0) + 0.1 * tier }); if (o.last && tier >= 3) { const cur = SFX.perfect; SFX.perfect = PERFECT0; try { sfx('perfect', { rate: 0.8, gain: 0.9 }); } finally { SFX.perfect = cur; } } } }   // 名刀より上の最後の一打：前の完璧（案 4 ではない）
    else if (k === 'quench') { sfx('quench', { gain: 0.8 + 0.1 * tier }); sfx('whoosh', { rate: 0.7, gain: 0.8 }); }
    else if (k === 'reveal') { sfx('koiguchi', { gain: 1.2 }); if (tier >= 2) sfx('glint', { gain: 1.3, rate: 0.9 }); if (tier === 3) sfx('boss_bell', { gain: 0.9 }); }
    else if (k === 'shinki') { sfx('boss_bell', { gain: 0.9 }); sfx('clear', { gain: 1.1 }); }
    else if (k !== 'charge' && k !== 'gap') return false;
    return true; };
  A.def = (name, spec) => {
    if (!name || !spec || !spec.f || (SFX[name] && !spec.over)) return false;
    const f = [].concat(spec.f).filter((x) => typeof x === 'string' && /^[\w-]+$/.test(x)); if (!f.length) return false;
    SFX[name] = Object.assign({ lv: 0.5, jit: 0, pri: 1, L: 'combat' }, spec, { f }); delete SFX[name].over;
    for (const n of f) if (!EXTRA.includes(n)) { EXTRA.push(n); if (ctx && A._loadStarted) decode(n); }
    return true;
  };
  A.play = (name, o) => A.sfx(name, o);
  A.duckLayer = (k, db, hold, att, rel) => { if (live()) duckTo(k, db == null ? -6 : db, att == null ? 0.01 : att, hold == null ? 0.15 : hold, rel == null ? 0.2 : rel); };
  A.setLayer = (k, v, tc) => { if (ctx && LG[k]) LG[k].gain.setTargetAtTime(clamp(+v || 0, 0, 2), ctx.currentTime, tc || 0.05); };
  A.now = () => (ctx ? ctx.currentTime : 0);
  // 名前ごとの付け足し（音程の上り・曲の引き・とどめの時間割）
  const SPECIAL = {
    parry: (o) => { const c = (R.state && R.state.combo) || 0; fire('parry', Object.assign({}, o, { rate: [1, 1.03, 1.06, 1.09, 1.12][c % 5] })); duck(0.75, 0.12, 0.1); },
    perfect: (o) => { const k = Math.min(pfStreak, 4); pfStreak++; fire('perfect', Object.assign({}, o, { rate: [1, 1.06, 1.12, 1.19, 1.26][k] })); duck(0.35, 60 / A.bpm * 0.9, 0.15); },
    hit: (o) => { const pn = ctx.currentTime; if (pn >= fin.t0 - 0.01 && pn < Math.max(fin.cut, fin.strikeTo || 0) + 0.1) return;   // とどめの斬りは finisherSeq が鳴らす
      chainN = (pn - chainT < 1.5) ? Math.min(chainN + 1, 6) : 1; chainT = pn; fire('hit', Object.assign({}, o, { rate: 1 + 0.025 * (chainN - 1) })); fire('core', { gain: o.big ? 1 : 1 / 3, pan: o.pan }); if (chainN >= 3) fire('don', { gain: 0.45, at: pn + 0.01 }); },
    hurt: (o) => { fire('hurt', o); if (o.why === 'late') fire('late', { gain: 1 }); else if (o.why === 'early') fire('early', { gain: 0.9 }); lpDip(380, 0.45, 0.22); duck(0.6, 0.3, 0.2); duckTo('move', -6, 0.005, 0.2, 0.25); },   // F-1：遅れ＝低い鈍い音、早すぎ（窓が切れた）＝高い擦れ。被弾の音を通す＝自分の振り・動きを −6dB（docs/122 §2.4）
    guard: (o) => { fire('ukeru', o); fire('early', { gain: 0.8, pan: o.pan }); },   // 受け（早すぎた弾き）＝鈍い木と鉄＋高く短い擦れ（F-1）。combat.js は 'block' で sfx('guard') を呼ぶ
    tell: (o) => { tellT = ctx.currentTime; const r = o.attack === 'thrust' ? 1.26 : o.attack === 'sweep' ? 0.84 : 1; fire('tell', Object.assign({}, o, { rate: r }));
      duckTo('music', -3, 0.01, 0.15, 0.2); duckTo('move', -6, 0.01, 0.15, 0.2); },   // 予兆のダッキング（docs/122 §0 の 7・§2.4）：150ms、曲 −3dB・自分の振りと動き −6dB
    finisher: (o) => { if (R.state && R.state.phase === 'duel') { finisherSeq(o.data); return; } fire('finisher', o); },
    clear: (o) => { fire('clear', o); },
  };

  // ── 手応えの第 2 段（docs/101 §8.6・§8.8・§9、clash.js）：当たりのコマに重ねる音の層。同じコマに鳴らす（at を付けない）──
  //   heft＝相手の得物の重さ。低域の層の量 g＝clamp((heft−0.6)/1.2, 0, 1)、速さ r＝clamp(1/√heft, 0.75, 1.3)。
  //   弾き・一拍＝噛む（今の弾きの音）＋鳴り（一拍だけ、弾きの音を高く澄ませて残響を長く）＋重さの低域（stamp）。弓（heft < 0.5）は矢の折れる乾いた音（thunk を高く）。
  //   受けられ・弾かれ＝高い金属の噛み（blocked を高く）。被弾＝重さの低域。とどめ＝刃が抜けたコマに斬りの一撃（finisher を遅らせた物）＋低いドン。着地＝板の着き、曲がり＝車輪の擦れ
  const wetRoad = () => S4 || (S5 && !!R.s5 && R.s5.rain > 0.3);   // present.js の wetRoad と同じ（夜の雨の S4、嵐の S5）
  A.clash = (kind, o) => {
    if (!live() || hidden) return; o = o || {}; const h = isFinite(o.heft) ? o.heft : 1, g = clamp((h - 0.6) / 1.2, 0, 1), r = clamp(1 / Math.sqrt(h), 0.75, 1.3), pan = o.pan || 0;
    const low = (k) => { if (g > 0.02) fire('stamp', { gain: k * g, rate: 0.85 * r, pan, lp: 480 }); };
    if (kind === 'parry') { low(0.9); if (h < 0.5) fire('thunk', { gain: 1.6, rate: 1.7, pan }); if (h >= 1.3) fire('parry', { gain: 0.3, rate: 0.6, pan, verbK: 2 }); }   // 大太刀の弾き（B-1 §7）：弾きの音を 0.6 倍（1 オクターブ弱下）・残響 2 倍・主の 30%
    else if (kind === 'perfect') { low(1.1); fire('parry', { gain: 0.42, rate: 1.45 * Math.min(1.15, r), pan, verbK: 1.6 }); if (h < 0.5) fire('thunk', { gain: 1.8, rate: 1.6, pan }); }
    else if (kind === 'eblock' || kind === 'deflected') { low(kind === 'deflected' ? 0.8 : 0.5); fire('blocked', { gain: kind === 'deflected' ? 0.55 : 0.4, rate: 1.3, pan }); }
    else if (kind === 'hit') low(1.0);
    else if (kind === 'issen') { unhush(); if (!FINSTOP) finKick(); if (fin.strike) { fin.strike = false; clearTimeout(fin.strikeTm); fire('finisher', { verbK: 1.4 }); } fire('don', { gain: 0.55 + 0.35 * g, rate: 0.85 * r }); low(0.8); }
    else if (kind === 'land') { fire('land', { gain: o.big ? 1.1 : 0.75, rate: o.big ? 0.85 : 1.0, pan, lp: o.big ? 1500 : 5000 }); if (o.big) fire('stamp', { gain: 0.7, rate: 0.8, pan }); if (MIX2 && !wetRoad()) fire('skid', { gain: o.big ? 0.9 : 0.6, rate: o.big ? 0.92 : 1, pan, at: ctx.currentTime + 0.01 }); }   // ?mix=2：乾いた路の着地は火花と一緒に金具の擦れ（濡れた路は水の線なので鳴らさない）
    else if (kind === 'turn') { if (MIX2 && !wetRoad()) fire('skid', { gain: 0.3 + 0.35 * clamp(o.k || 0, 0, 1), rate: 1.08, pan, lp: 5000 }); else fire('dodge', { gain: 0.3 + 0.25 * clamp(o.k || 0, 0, 1), rate: 1.2, pan, lp: 2600 }); }
    COUNT['clash:' + kind] = (COUNT['clash:' + kind] || 0) + 1;
  };
  // ── 曲の一時的な引き・こもり ──
  function duck(level, hold, rel, pri, at) {
    if (!ctx) return; const now = ctx.currentTime, t = at || now; if (now < duckLock && !pri) return; const p = duckG.gain;
    p.cancelScheduledValues(t); p.setTargetAtTime(level, t, 0.006); p.setTargetAtTime(1, t + hold, rel || 0.05); if (pri) duckLock = t + hold;
  }
  A.duck = (dur, level) => { if (live()) duck(level == null ? 0.3 : level, dur || 0.2, 0.05); };
  // 群れのダッキング（docs/122 §2.4）：k＝'music'・'combat'・'move'・'world'・'ui'。db（下げる量）、att／hold／rel（秒）。重なった時は深い方と長い方を取る
  const DK = {};
  // 予約の消し方：t より後を消し、t の値で止める（cancelAndHoldAtTime）。無い所（古い Firefox）は消して今の値を置く。cancelScheduledValues だけだと、前の setTargetAtTime の続きで次の予約が効かない事があった（2026-12-09、bot の戦いの中で 2 回目のダッキングが掛からない・戻らない）
  function holdAt(p, t) { if (p.cancelAndHoldAtTime) { try { p.cancelAndHoldAtTime(t); return; } catch (e) { /* 下へ */ } } p.cancelScheduledValues(t); if (t <= ctx.currentTime + 0.003) p.setValueAtTime(p.value, t); }
  function duckTo(k, db, att, hold, rel, at) {
    if (!ctx) return; const p = k === 'music' ? tellM && tellM.gain : LD[k] && LD[k].gain; if (!p) return;
    const now = ctx.currentTime, t = Math.max(now, at || now), lv = Math.pow(10, -Math.abs(db) / 20), st = DK[k] || (DK[k] = { lv: 1, until: -9 }), on = t < st.until;
    const L = on ? Math.min(lv, st.lv) : lv, until = Math.max(t + hold, on ? st.until : 0);
    holdAt(p, t); p.setTargetAtTime(L, t, Math.max(0.001, att / 3)); p.setTargetAtTime(1, until, Math.max(0.005, rel / 3)); st.lv = L; st.until = until;
    COUNT['duck:' + k] = (COUNT['duck:' + k] || 0) + 1;
  }
  function lpDip(f, dur, back) { const now = ctx.currentTime; if (now < fin.ret) return; const p = musicLP.frequency; p.cancelScheduledValues(now); p.setTargetAtTime(f, now, 0.012); lpLock = now + dur; setTimeout(() => applyLevels(), dur * 1000); void back; }

  // ── とどめ：0ms 曲を絞る → 120ms 斬り（音源）と同時に曲が抜け、床と残響だけ → 次の小節頭の手前で逆シンバルが吸い込み → 頭で曲が戻る ──
  function finisherSeq(d) {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now < fin.ret + 0.3) return;
    let lo = 0.56, hi = 1.04; if (d && d.resumeAt > 0.3) { lo = Math.max(0.45, d.resumeAt - 0.24); hi = d.resumeAt + 0.24; } if (d && d.returnIn > 0.3) { lo = d.returnIn - 0.15; hi = d.returnIn + 0.15; }
    if (A.clashOn) { const S = R.combat && R.combat.sim && R.combat.sim(), h = S && S.E && isFinite(S.E.heft) ? S.E.heft : 1, sk = Math.round(10 * clamp(0.55 + 0.45 * h, 0.65, 1.4)) / 60; lo += sk; hi += sk; }   // とどめの止め（clash.js、刃が抜けたコマに 10×s コマ）の分、判定の時計の戻りが遅れる＝曲の戻りも同じだけ後ろへ
    const c = clock(); let ret, forced = false;
    if (c) { const bar = c.spb * 4, beat = c.spb, ph = (((c.t - c.off) / c.r) % bar + bar) % bar;
      let first = bar - ph; while (first < lo) first += bar; ret = now + first;
      if (first > hi) { forced = true; const bph = (((c.t - c.off) / c.r) % beat + beat) % beat; let fb = beat - bph; while (fb < lo) fb += beat; ret = now + (fb <= hi + 0.1 ? fb : (lo + hi) / 2); }
    } else ret = now + (lo + hi) / 2;
    const cut = now + 0.12; fin.t0 = now; fin.cut = cut; fin.ret = ret; fin.forced = forced; ambMute = ret;
    cerG.gain.cancelScheduledValues(now); cerG.gain.setTargetAtTime(0, now, 0.008); cerG.gain.setTargetAtTime(1, ret + 0.02, 0.01);
    if (FINSTOP) {   // 前：曲を 500Hz にこもらせて 0 にし、次の小節の頭で戻す
      musicLP.frequency.cancelScheduledValues(now); musicLP.frequency.setTargetAtTime(500, now, 0.035); lpLock = ret; setTimeout(() => applyLevels(), Math.max(0, (ret - now) * 1000 + 30));
      duckG.gain.cancelScheduledValues(now); duckG.gain.setTargetAtTime(0.35, now, 0.03); duckG.gain.setTargetAtTime(0.0, cut, 0.01); duckG.gain.setTargetAtTime(1, ret, 0.006); duckLock = ret;
    } else if (!A.clashOn) finKick(cut);   // 既定：曲は止めない。斬りの一撃の所だけ短く引く（下の finKick）
    ambBus.gain.cancelScheduledValues(now); ambBus.gain.setTargetAtTime(MIX2 ? 0.7 : 0.55, cut, 0.05); ambBus.gain.setTargetAtTime(1, ret, 0.3);
    // 手応えの第 2 段（docs/101 §9、clash.js）：斬りの一撃は、刃が相手を抜けたコマ（A.clash('issen')）に鳴らす。旧は入力の 0.12 秒後＝刃が抜ける 0.35 秒前に鳴っていた（§1.5 とどめの表）。
    //   曲の引き（cut）と戻り（ret）はそのまま。抜けが来なければ（戦いが途中で切れた時など）2 秒で鳴らす（遅い端末でコマが落ちても、抜けより先に鳴らない長さ）
    if (A.clashOn) { hush(now + PASS - HUSH); fin.strike = true; fin.strikeTo = now + 2; clearTimeout(fin.strikeTm); fin.strikeTm = setTimeout(() => { if (fin.strike) { fin.strike = false; fire('finisher', { verbK: 1.4 }); } }, 2000); }
    else fire('finisher', { at: cut, verbK: 1.4 });
    if (!FINSTOP) return;   // 戻りの逆シンバルは、曲が抜けて戻る時だけの物
    const sw = buf.ret_swell ? buf.ret_swell.duration - (lead.ret_swell || 0) : 0.95, st = ret - sw;
    if (st > cut + 0.15) fire('ret_swell', { at: st }); else if (ret - cut > 0.3) fire('ret_swell', { at: cut + 0.15, rate: sw / (ret - cut - 0.15) });
  }
  // とどめの一撃の所の短い引き（既定）：曲を −3.5dB に 0.15 秒だけ下げて戻す。無音の窓は作らない（docs/170 §12）
  function finKick(at) { if (!ctx) return; const t = Math.max(ctx.currentTime, at || ctx.currentTime), p = duckG.gain; holdAt(p, t); p.setTargetAtTime(0.67, t, 0.01); p.setTargetAtTime(1, t + 0.15, 0.06); COUNT.finKick = (COUNT.finKick || 0) + 1; }
  // とどめの前の間（docs/121 B-1 §7 の「刃が抜ける直前に 3 コマの無音」。docs/122 §9.4）：抜けの見込み（PASS）の 0.05 秒前から、効果音の群れ（combat・move・world）を −30dB、床を 0.03 に。
  //   曲は finisherSeq の cut で既に 0。抜けのコマ（A.clash('issen')）で戻して一撃を鳴らす。抜けが見込みより早ければ予約ごと消し、遅ければ最長 0.15 秒で自分で戻る。
  //   PASS＝combat.js の issen：止め 0.08 秒＋擦れ違い 0.24 秒を 0.5 倍＝実 0.56 秒（docs/98 P）。止め（10 コマ）の前なので予兆は来ない（とどめの間、相手は打たない）
  const HUSH = 0.05, PASS = 0.56, HUSH_MAX = 0.15, HUSH_K = ['combat', 'move', 'world'];
  function hush(at) {
    if (!ctx || !ambBus) return; fin.hush = at;
    for (const k of HUSH_K) duckTo(k, -30, 0.004, HUSH_MAX, 0.02, at);
    const p = ambBus.gain; holdAt(p, at); p.setTargetAtTime(MIX2 ? 0.5 : 0.03, at, 0.004); p.setTargetAtTime(MIX2 ? 0.7 : 0.55, at + HUSH_MAX, 0.02);   /* ?mix=2：間でも床は −6dB まで（板は走り続けている。docs/170 §3.3） */ if (fin.ret > at + HUSH_MAX) p.setTargetAtTime(1, fin.ret, 0.3);
    COUNT.hush = (COUNT.hush || 0) + 1;
  }
  function unhush() {
    if (!ctx || !(fin.hush > 0)) return; const now = ctx.currentTime; A.hushGap = +(now - fin.hush).toFixed(3); fin.hush = 0;
    for (const k of HUSH_K) { const p = LD[k].gain; holdAt(p, now); p.setTargetAtTime(1, now, 0.002); if (DK[k]) DK[k].until = now; }
    const a = ambBus.gain; holdAt(a, now); a.setTargetAtTime(MIX2 ? 0.7 : 0.55, now, 0.02); if (fin.ret > now) a.setTargetAtTime(1, fin.ret, 0.3);
  }
  A.finisherPlan = () => (ctx && fin.ret > ctx.currentTime ? { cutIn: fin.cut - ctx.currentTime, returnIn: fin.ret - ctx.currentTime + outLat(), forced: fin.forced } : null);
  // 無風の登場：曲と風が止まり、遠い踏切の鐘と低い圧だけ（2 拍）
  function bossEntry() {
    if (!live() || hidden) return; const now = ctx.currentTime; if (now - bossT < 5 && bossT > 0) return;
    const b = 60 / A.bpm, dur = b * 2; bossT = now + dur; ambMute = Math.max(ambMute, now + dur);
    duck(0, dur, 0.02, true); fire('boss_bell', { at: now + 0.05 });
  }
  // 凪（一拍の後の二人だけの時間。docs/93 §5.3・§7.4 P0-1）：周りの音（床・車輪・曲）を 120ms で −18dB、風を 0。一拍の金属の余韻（sfxBus）だけが残る。
  //   斬った瞬間（'cut'・'issen'・'nagi:end'）に風が一気に戻る（wind_ret）。外した・斬られた・5 秒経った時は音を足さずに戻す。入力の音そのものは同じコマのまま（ここは周りを動かすだけ）
  const nagi = { on: false, t0: -9 }, NAGI_DB = Math.pow(10, -18 / 20);
  function nagiStart() {
    if (!live() || nagi.on) return; const now = ctx.currentTime; nagi.on = true; nagi.t0 = now; A.nagi = true;
    for (const g of [nagiA.gain, nagiM.gain]) { g.cancelScheduledValues(now); g.setTargetAtTime(NAGI_DB, now, 0.04); }   // 3τ＝120ms で −18dB
    windG.gain.cancelScheduledValues(now); windG.gain.setTargetAtTime(0, now, 0.03);
    LOG.push({ t: +now.toFixed(3), name: 'nagi', file: '' }); COUNT.nagi = (COUNT.nagi || 0) + 1;
  }
  function nagiEnd(cut) {
    if (!nagi.on || !ctx) return; const now = ctx.currentTime; nagi.on = false; A.nagi = false;
    const tc = cut ? 0.012 : 0.25;
    for (const g of [nagiA.gain, nagiM.gain, windG.gain]) { g.cancelScheduledValues(now); g.setTargetAtTime(1, now, tc); }
    if (cut) { fire('wind_ret', { lp: windDir > 0.3 ? 2500 : undefined }); windG.gain.setTargetAtTime(1.5, now, 0.01); windG.gain.setTargetAtTime(1, now + 0.35, 0.4); }   // 風の通り抜け（前から後ろへ＝明るく立って、こもって消える）
    LOG.push({ t: +now.toFixed(3), name: cut ? 'nagi:cut' : 'nagi:end', file: '' }); COUNT['nagi:end'] = (COUNT['nagi:end'] || 0) + 1;
  }
  // 風の向き（'wind:dir' {dir, along, level}：+1＝追い風（主人公の背から）、−1＝向かい風。docs/93 §4.3）と突風（'wind:gust' {lead}＝頭まで何秒、無ければ 0.4 秒）
  let windDir = 0, windDirT = 0;
  function windTone(now) {
    const d = clamp(typeof windDirT === 'number' ? windDirT : 0, -1, 1); windDir += (d - windDir) * 0.08;
    const back = Math.max(0, windDir), front = Math.max(0, -windDir);
    windLP.frequency.setTargetAtTime(18000 * Math.pow(900 / 18000, back * 0.85), now, 0.2);   // 追い風：背から＝こもる（約 1.4k まで）
    windPk.gain.setTargetAtTime(6 * front, now, 0.2);                                         // 向かい風：前から＝明るく直接（2.8k を +6dB）
  }
  function gust(d) {
    if (!live() || hidden || nagi.on) return; const now = ctx.currentTime, lead = d && d.in > 0 ? d.in : d && d.lead > 0 ? d.lead : 0.4, pk = 0.38;   // 素材の山は頭から約 0.38 秒
    const at = now + Math.max(0, lead - pk), g = 0.6 + 0.6 * clamp((d && d.k) || windL(), 0, 1);
    fire('gust', { at, gain: g, dest: windLP, rate: windDir < -0.3 ? 1.06 : windDir > 0.3 ? 0.94 : 1 });
    windG.gain.cancelScheduledValues(at); windG.gain.setTargetAtTime(1.6, at + pk * 0.5, 0.12); windG.gain.setTargetAtTime(1, at + pk + 0.4, 0.5);   // 床の風も同じ頭で膨らむ
  }
  // 昇段：拍の頭へ逆シンバルを吸い込ませ、頭できらり＋新しい段の明るさ。降段：曲が翳る（罰の音は鳴らさない）
  function tierChange(v, up) {
    v = clamp(v | 0, 0, 4); const prev = tier; tier = v; A.tier = v; tierEvT = performance.now();
    if (!live() || hidden) return; const now = ctx.currentTime;
    if (!GAME[mood] || prev == null) { applyLevels(now, 0.12); return; }
    if (!up) { applyLevels(now, 0.3); lpDip(700, 0.9, 0.35); return; }
    if (R.spdOn) { applyLevels(now, 0.05); return; }   // SP（docs/142）：昇段の音は speed_ui.js が 'tier:soon' で鳴らす（段ごとに音の高さが上がる）
    if (now < fin.ret + 0.4) { applyLevels(Math.max(now, fin.ret), 0.02); return; }
    if (now - cerT < 1.1) { applyLevels(now, 0.05); return; } cerT = now;
    const pk = 0.64, spb = 60 / A.bpm; let tD = now + untilGrid(1); while (tD - now < pk + 0.02) tD += spb;
    if (tD - now > pk + 0.6) tD = now + pk + 0.02;
    fire('tier_up', { at: tD - pk, dest: cerG }); applyLevels(tD, 0.03);
  }

  // ───────────────────────── 床（環境音）と車輪 ─────────────────────────
  const beds = {}; let bedsOn = false, festLP = null; const WIND = { wind_soft: 1, wind_strong: 1, howl: 1 };
  function bedsStart() {
    if (bedsOn || !ctx || !POOL.length || (!firstReady && !MIX2)) return; bedsOn = true;
    if (S1 && !RING) festLP = filt('lowpass', 500, 0.6, ambBus);   // ステージ1：坂の下の祭り囃子（docs/100 §6、signs.js）。遠いうちは低い音だけ（太鼓）が届き、近づくほど笛と鉦が開く
    for (const n of BEDS[SN] || BEDS[0]) { const s = Stream(n, 'amb', gainNode(1, WIND[n] ? windLP : n === 's2_hayashi' && festLP ? festLP : ambBus), { loop: true, xf: 0.3 }); s.vol = 0; beds[n] = s; }
    if (HOME2) for (const h of HOME_BEDS) { const s = Stream(h.f, 'amb', gainNode(1, ambBus), { loop: true, xf: h.xf || 0.3 }); s.vol = 0; s.rate = h.rate || 1; beds[h.k] = s; }   // ?mix=2 のホームの床（docs/170 §6.5）
  }
  // 床の目標の音量（ファイルは RMS −20dBFS に揃えてある）。WL＝風の強さ、du＝夕の進み、fight＝戦いの最中
  // ?mix=2 のホームの床（docs/170 §6.5）：神社の境内の蝉 136 秒（新しい録音）を主に、ヒグラシ（27 秒を 0.96 倍＝28.1 秒）と弱い風（30 秒）を重ねる。長さが互いに揃わないので、全体が同じに戻るまでが長い。
  //   どの層も 4〜9 秒ごとに音量の目標を 0.7〜1.15 倍の間で選び直して、ゆっくり寄せる（揺れ）。時々、軒の風鈴とカラス（一発物、events）
  const HOME_BEDS = [{ k: 'h:home_semi', f: 'home_semi', g: 0.45, xf: 1.0 }, { k: 'h:s2_higu', f: 's2_higu', g: 0.1, rate: 0.96 }, { k: 'h:wind_soft', f: 'wind_soft', g: 0.08 }];
  const wander = {}; const wand = (k, now) => { const w = wander[k] || (wander[k] = { v: 1, t: 0 }); if (now >= w.t) { w.v = rnd(0.7, 1.15); w.t = now + rnd(4, 9); } return w.v; };
  const homeNow = () => HOME2 && (!R.state || R.state.phase === 'title' || R.state.phase === 'boot' || !R.state.phase);
  // ?mix=2 の床の上限（docs/170 §3.8・§6.4）：全部の層を −6dB（0.5 倍）にし、層の倍の二乗和の根が 0.3 を超えたら全体を縮める（足すほど大きくなるのを止める。素材は RMS −20dBFS に揃っている）
  const BED_CAP = 0.3;
  function bedCap(g) { let e = 0; for (const n in g) { g[n] = (g[n] || 0) * 0.5; e += g[n] * g[n]; } e = Math.sqrt(e); A.bedE = +e.toFixed(3); if (e > BED_CAP) for (const n in g) g[n] *= BED_CAP / e; return g; }
  function bedLevels(fight) {
    if (MIX2) { const g = bedLevels1(fight), now = ctx.currentTime;
      if (homeNow()) { for (const n in g) g[n] = 0; for (const h of HOME_BEDS) g[h.k] = h.g * wand(h.k, now); return g; }
      for (const h of HOME_BEDS) g[h.k] = 0; return bedCap(g); }
    return bedLevels1(fight);
  }
  function bedLevels1(fight) {
    const WL = windL(), sp = fight ? clamp((R.speedMul == null ? 1 : R.speedMul), 0.25, 1.6) : 0.4, boss = Date.now() < 0 /* never */, q = ctx.currentTime < bossT ? 0 : 1, fk = fight ? 0.8 : 1;
    const g = {};
    const wind = (S1 || S2 || S3 || S6 || S7 || SN === 0) ? (0.08 + 0.42 * WL) * (0.6 + 0.4 * sp) : 0;
    g.wind_soft = q * wind * (1 - 0.5 * clamp((WL - 0.5) / 0.5, 0, 1));
    g.wind_strong = q * (S4 ? 0.12 + 0.4 * WL : S5 ? 0.45 * WL * (R.s5 ? R.s5.storm * (1 - R.s5.eye) : 1) : 0.5 * Math.pow(clamp((WL - 0.45) / 0.55, 0, 1), 1.2)) * (0.75 + 0.25 * sp);
    g.howl = q * (S4 ? 0.04 + 0.32 * clamp((WL - 0.4) / 0.6, 0, 1) : S5 ? 0.3 * WL * (R.s5 ? R.s5.storm * (1 - R.s5.eye) : 1) : 0) * fk;
    g.town = q * (S1 ? 0.5 : 0.4) * fk;
    g.s1_cicada = q * 0.42 * (1 - 0.7 * WL) * fk;
    if (S6) g.s2_higu = q * 0.3 * (1 - 0.4 * WL) * fk;   // S6：夕の入りのひぐらし（docs/137 §3）
    if (S1 && festLP) { const fp = R.signs && R.signs.st ? clamp(R.signs.st.prog || 0, 0, 1) : 0; g.s2_hayashi = q * (0.06 + 0.34 * Math.pow(fp, 1.3)) * (fight ? 0.85 : 1); festLP.frequency.setTargetAtTime(450 + 5200 * Math.pow(fp, 1.6), ctx.currentTime, 1.2); }   // 祭り囃子が近づく（倒した組の進み）
    if (S2) { const du = R.s2 ? R.s2.dusk : 0, bossNow = !!(R.s2 && R.s2.set >= 10);
      g.s2_abura = q * 0.4 * (1 - Math.min(1, du * 1.7)) * (1 - 0.6 * WL) * fk;
      g.s2_higu = q * 0.38 * clamp((du - 0.18) / 0.82, 0, 1) * (1 - 0.4 * WL) * fk;
      g.s2_crowd = q * (bossNow ? 0.06 : 0.16 + 0.12 * du) * fk;
      g.s2_hayashi = q * (bossNow ? 0 : 0.05 + 0.4 * Math.pow(du, 1.2)) * fk;   // 祭り囃子が近づく（夕が進むほど）。ボスでは止む（町の人は空を見上げている）
    }
    if (S3) { const eve = R.s3 ? R.s3.dusk : 0.5; g.s3_river = q * (0.36 + 0.2 * WL) * fk; g.s3_mushi = q * 0.42 * (0.4 + 0.6 * Math.min(1, eve)) * (1 - 0.6 * WL) * fk; }
    if (S4) { g.s4_rain = q * 0.5 * (fight ? 0.85 : 1); g.s4_roof = q * 0.32 * (fight ? 0.85 : 1); }
    if (S5) { const s = R.s5 || { storm: 1, eye: 0, rain: 1, wave: 1, phase: 'storm', dawn: 0 }, dw = s.phase === 'dawn';
      g.s5_sea = (0.22 + 0.25 * s.wave) * (1 - 0.35 * s.eye); g.s5_storm = 0.5 * s.storm * s.wave * (1 - s.eye); g.s4_rain = 0.55 * s.rain * (0.5 + 0.5 * WL);
      g.s5_dawn = dw ? 0.45 * clamp((s.dawn - 2) / 10, 0, 1) : 0; }
    if (lostOn) for (const n of Object.keys(g)) if (!WIND[n]) g[n] *= 0.25;   // 負けの間：風の他（町・蝉・雨…）を下げる
    void boss; return g;
  }
  let ambT = 0, ambK = '';
  function amb(now) {
    if (!ctx || !bedsOn) return;
    const ph = R.state && R.state.phase, floor = ph && ph !== 'boot', fight = !paused && (ph === 'duel' || ph === 'intro') && !!GAME[mood];
    const base = !floor ? 0 : paused ? 0.35 : now < ambMute ? (MIX2 ? 0.7 : 0.55) : 1;
    if (now >= fin.ret) ambBus.gain.setTargetAtTime(base, now, 0.15);
    // スロー（弾き・屈み・跳びの後の二人だけの時間）：世界の音が遠のく（低域通過・少し下げる）
    const so = !!(R.state && R.state.slowOn); if (so !== slowOn) { slowOn = so; ambLP.frequency.setTargetAtTime(so ? 650 : 18000, now, so ? 0.04 : 0.25); verbOut.gain.setTargetAtTime(so ? VERB_SLOW : VERB_OUT, now, 0.1); applyLevels(now, so ? 0.05 : 0.25); }
    const g = bedLevels(fight), k = Object.keys(g).map((n) => n + (g[n] || 0).toFixed(3)).join();
    for (const n in beds) {
      const s = beds[n], v = SNDM < 2 || (SNDM < 4 && !WIND[n]) ? 0 : clamp(g[n] || 0, 0, 1);   // 音の段：2・3 は風だけ
      if (v > 0.003 && !s.cur && !s.gone) { s.vol = v; s.start(rnd(0, 8)); }      // 鳴らし始め（頭の位置はばらす）
      else if (v <= 0.003 && s.cur && !s.idleT) s.idleT = now;
      if (v > 0.003) s.idleT = 0;
      if (s.cur && s.idleT && now - s.idleT > 3) { s.stop(0.3); s.gone = false; s.idleT = 0; }   // 3 秒黙っていたら <audio> を返す
      if (s.cur && k !== ambK) s.set(v, 0.6);
      s.tick();
    }
    ambK = k;
    if (R.wind && typeof R.wind.dir === 'number') windDirT = R.wind.dir;   // 出来事が無くても、風の状態に向きがあれば読む
    windTone(now);
    if (nagi.on && now - nagi.t0 > 5) nagiEnd(false);   // 安全：凪が解けなかった時
    roll(now, fight);
    earWind(now);   // 耳元の風（docs/121 §6.0 の 1、docs/122 §9.8）
    if (floor && !paused) events(now, fight);
  }
  // 車輪：転がりのループ（速さで再生の速さと音量）と、継ぎ目の「コトン」（前輪→後輪、軸間 0.54m÷流速）。継ぎ目は路面の絵と同じ式（R.roadSeams）
  let rollV = null, seamLast = 1e9;
  function roll(now, fight) {
    const ro = R.roll, on = fight && ro && !ro.air && ro.v > 0.3 && (MIX2 || now >= ambMute), v = on ? ro.v : 0, k = v / 7;
    if (!rollV && buf.roll && on && SNDM >= 2) rollV = play('roll', { loop: true, loopStart: 0.1, loopEnd: 4.1, offset: 0.1 + Math.random() * 3.9, gain: 0, pri: 5, dest: skIn });
    if (rollV) { rollV.s.g.gain.setTargetAtTime(on ? (SKV ? (MIX2 ? 0.2 : 0.18) * Math.pow(Math.min(k, 1.15), 0.9) : (MIX2 ? 0.284 : 0.45) * Math.pow(k, 0.9)) : 0, now, 0.06); rollV.src.playbackRate.setTargetAtTime(0.7 + 0.45 * Math.min(1.3, k), now, 0.1); }
    if (!on || !R.roadSeams || Q.get('off') === 'seam') { seamLast = 1e9; return; }
    const z0 = ro.z, z1 = ro.z - v * 0.25; if (z0 > seamLast + 0.5) seamLast = 1e9;
    for (const sm of R.roadSeams(z1, z0)) { if (sm.z >= seamLast - 1e-3 || ro.x < sm.x0 || ro.x > sm.x1) continue; seamLast = sm.z; const t = now + Math.max(0, (z0 - sm.z) / v), lv = Math.min(1.3, Math.pow(k, 0.6));
      if (MIX2) { fire('thunk', { at: t, gain: lv * 0.71, dest: skIn }); continue; }   // ?mix=2：継ぎ目は前輪だけ（数を半分）・−3dB（docs/170 §3.3）
      fire('thunk', { at: t, gain: lv, dest: skIn }); fire('thunk', { at: t + 0.54 / v, gain: lv * 0.75, dest: skIn }); }
  }
  // 自分が切る風（docs/121 §6.0 の 1。質感 A の 1 回目の雑音の合成を差し戻した後、録音で。R.sk.on('wind') が偽なら鳴らさない）：天気の風（wind_soft・wind_strong＝R.windLevel）とは別に、滑る速さそのものが耳元で鳴らす風。
  //   流速で音量（7→12.25 m/秒 で約 +8dB）と帯域（中心 520→840Hz、上の切り 3.4→5.2kHz）が上がり、加速の間は少し先に膨らむ（R.sk.a）。止まり・勝った後・負けでは引く。追い風の時は見かけの風の分だけ弱める。
  //   2026-12-09（音の担当、docs/122 §9.8）：作った雑音と揺れの発振器をやめ、録った風 3 本（ear_lo＝風が吹く 1、ear_mid＝自転車で坂を下る空気 20108、ear_hi＝風が吹く 2＋20108 を高く）を
  //   流速で重ねて切り替える（等電力。遅い 4m/秒＝lo、8m/秒＝mid、12.5m/秒＝hi）。再生の速さも流速で 0.92→1.1 倍（風の擦れが上がる）。一定の「サー」にしないのは素材の揺れと、3 本の入れ替わり。
  //   風の束（windG）に乗る＝凪（一拍）で消え、スローで遠のき、効果音の音量と消音スイッチに従う。ループは roll と同じ前後 0.1 秒ののりしろ
  const EAR = ['ear_lo', 'ear_mid', 'ear_hi'], EAR_N = { ear_lo: 6, ear_mid: 6, ear_hi: 5 };
  let ear = null;
  function earWind(now) {
    const on = !(R.sk && R.sk.on) || R.sk.on('wind'), ro = R.roll, ph = R.state && R.state.phase, live = on && !!ro && (ph === 'duel' || ph === 'intro') && !paused && (MIX2 || now >= ambMute), v = live && isFinite(ro.v) ? ro.v : 0;
    if (!ear) { if (!live || !EAR.every((n) => buf[n])) { if (live) for (const n of EAR) if (!buf[n] && !loading[n]) decode(n); return; }
      const g = gainNode(0, windG), lp = filt('lowpass', 3400, 0.5, g), bp = filt('bandpass', 520, 0.45, lp), L = {};
      for (const n of EAR) { const src = ctx.createBufferSource(), lg = gainNode(0, bp); src.buffer = buf[n]; src.loop = true; src.loopStart = 0.1; src.loopEnd = 0.1 + EAR_N[n]; src.connect(lg); src.start(now, 0.1 + Math.random() * (EAR_N[n] - 0.2)); L[n] = { src, g: lg }; }
      ear = { g, bp, lp, L, v: 0, gv: 0, fc: 520, w: [0, 0, 0] }; }
    const k = v / 7, a = clamp((R.sk && R.sk.a) || 0, -6, 10), back = Math.max(0, windDir) * windL();
    const gv = v < 0.3 || SNDM < 2 ? 0 : (MIX2 ? 0.398 : 1) * Math.min(2.4, 0.85 * Math.pow(k, 1.7) * (1 - 0.35 * back) * (1 + 0.05 * Math.max(0, a))), fc = clamp(520 * Math.pow(Math.max(0.2, k), 0.85) * (1 + 0.03 * Math.max(0, a)), 220, 1500);
    const s = clamp((v + 0.3 * Math.max(0, a) - 4) / 8.5, 0, 1) * 2, w = [Math.cos(Math.min(1, s) * Math.PI / 2), s <= 1 ? Math.sin(s * Math.PI / 2) : Math.cos((s - 1) * Math.PI / 2), s <= 1 ? 0 : Math.sin((s - 1) * Math.PI / 2)], rt = 0.92 + 0.18 * s / 2;
    ear.g.gain.setTargetAtTime(gv, now, gv > ear.gv ? 0.07 : 0.22); ear.bp.frequency.setTargetAtTime(fc, now, 0.1); ear.lp.frequency.setTargetAtTime(2100 + 1300 * Math.min(2.4, k), now, 0.12);
    EAR.forEach((n, i) => { const l = ear.L[n]; l.g.gain.setTargetAtTime(w[i], now, 0.25); l.src.playbackRate.setTargetAtTime(rt, now, 0.3); });
    ear.v = v; ear.gv = gv; ear.fc = fc; ear.w = w;
  }
  if (R.sk || (R.sk = {})) R.sk.windStat = () => (ear ? { g: +ear.gv.toFixed(3), fc: Math.round(ear.fc), w: ear.w.map((x) => +x.toFixed(2)) } : null);
  // 鳥が飛び立つ羽音（sk_presence.js の 'sk:flush' {kind, x, z, n, side}）：録った羽ばたき（鳩 3 種・雀 3 種。鴎は鳩を 0.8 倍＝素材待ち）を、n 羽の分だけ少しずつずらして重ねる。
  //   1 羽目が一番大きく、後ろほど小さく遅れる（間 40〜90ms、雀は短く）。直前と同じ替えを選ばない・高さ ±6%・音量 ±2dB。床（ambIn）へ。予兆の 0.3 秒の内と、曲の抜けの間は鳴らさない
  function skFlush(d) {
    if (!ctx || !bedsOn || paused) return; const now = ctx.currentTime; if (now < ambMute || now - tellT < 0.3) return;
    const kind = d && d.kind, nm = kind === 'suzume' ? 'flap_suzume' : 'flap_hato', small = kind === 'suzume', n = clamp((d && d.n) | 0 || 4, 1, 6), base = kind === 'kamome' ? 0.8 : 1;
    const pan = clamp(((d && d.side) || 0) * 0.6, -1, 1); let t = now + 0.02;
    for (let j = 0; j < n; j++) { fire(nm, { at: t, gain: Math.pow(0.8, j), rate: base, pan: clamp(pan + rnd(-0.15, 0.15), -1, 1) }); t += (small ? 0.04 : 0.06) * rnd(0.8, 1.5); }
    COUNT.sk_flush = (COUNT.sk_flush || 0) + 1;
  }
  // ステージの出来事（ときどき鳴る小さな音。予兆の前後 0.6 秒は鳴らさない＝予兆と取り違えない）
  const EV = { crow: 0, furin: 0, clank: 0, taiko: 0, creak: 0, flap: 0, gull: 0, init: false };
  let event = null;   // 一度きりの長い出来事（電車・雷）を流す <audio>
  function oneShot(name, gain, pan) { if (!ctx || !POOL.length || SNDM < 4) return; if (event && !event.gone) event.stop(0.4); event = Stream(name, 'amb', gainNode(1, ambBus), { loop: false }); event.vol = gain; if (!event.start(0)) { event = null; return; } if (pan) void pan; LOG.push({ t: +ctx.currentTime.toFixed(3), name, file: name }); COUNT[name] = (COUNT[name] || 0) + 1; }
  function events(now, fight) {
    const WL = windL(), quiet = now - tellT < 0.6 || now < bossT, fk = fight ? 0.7 : 1;
    if (!EV.init) { EV.init = true; EV.crow = now + rnd(6, 12); EV.furin = now + 1; EV.clank = now + rnd(3, 8); EV.taiko = now + rnd(2, 5); EV.creak = now + rnd(3, 7); EV.flap = now + rnd(1, 3); EV.gull = now + rnd(3, 8); }
    if (event) event.tick();
    if (!quiet && (S1 || S2 || S3 || S6 || S7 || SN === 0) && now >= EV.crow) { EV.crow = now + rnd(25, 60) * (S1 ? 2.5 : 1); const n = Math.random() < 0.5 ? 2 : 3, p = rnd(-0.8, 0.8); for (let j = 0; j < n; j++) fire('crow', { at: now + 0.1 + j * rnd(0.5, 0.7), pan: p, gain: fk * (j === n - 1 ? 0.8 : 1) }); }
    if (homeNow() && now >= EV.furin) { EV.furin = now + rnd(14, 34); fire('furin_noki', { pan: rnd(-0.7, 0.7), gain: rnd(0.35, 0.6), rate: rnd(0.95, 1.04) }); }   // ?mix=2 のホーム：時々の軒の風鈴
    else if ((S1 || S2) && now >= EV.furin && !homeNow()) { EV.furin = now + 0.25;   // 軒の風鈴：風の強さで鳴る確率が上がる（凪では鳴らない。最初の段で一つだけ）
      if (WL > 0.01 && !quiet) { const pr = !A.s1.first ? 1 : 0.22 * Math.pow(Math.max(0, (WL - 0.05) / 0.95), 1.1) * (fight ? 0.6 : 1) * (S2 ? 1.2 : 1);
        if (Math.random() < pr) { A.s1.first = true; A.s1.nFurin++; fire('furin_noki', { pan: rnd(-0.8, 0.8), gain: (0.5 + 0.5 * Math.min(1, WL * 2)) * fk, rate: rnd(0.96, 1.05) }); } } }
    if ((S1 || S3 || S4) && now >= EV.clank && !quiet) { EV.clank = now + rnd(6, 16); A.s1.nClank++; A.s4.nClank++; fire('clank', { pan: rnd(-0.9, -0.2), rate: rnd(0.8, 1.2), gain: fk }); }
    if (S2 && now >= EV.taiko && !quiet) { const du = R.s2 ? R.s2.dusk : 0, boss = !!(R.s2 && R.s2.set >= 10), pre = !!(R.s2 && R.s2.set >= 9 && R.state && R.state.foes && R.state.foe >= R.state.foes - 1);
      EV.taiko = now + rnd(9, 17) * (1.15 - 0.5 * du); if (!boss && !pre) { A.s1.nTaiko++; const p = rnd(-0.7, 0.2), b = now + 0.2;   // 遠い太鼓：どん、どん、どどん（ボスでは鳴らさない）
        [[0, 1], [0.62, 0.9], [1.16, 0.55], [1.34, 0.7]].forEach(([dt, a]) => fire('taiko', { at: b + dt, pan: p, gain: a * fk, rate: rnd(0.95, 1.02) })); } }
    if (S4 && !quiet) { if (now >= EV.creak) { EV.creak = now + rnd(5, 12) / (0.5 + WL); A.s4.nCreak++; fire('creak', { pan: rnd(-0.9, 0.9), gain: fk, rate: rnd(0.85, 1.15) }); }
      if (now >= EV.flap) { EV.flap = now + rnd(1.2, 3.4) / (0.4 + WL); if (Math.random() < 0.7) { A.s4.nFlap++; fire('flap', { pan: rnd(-0.9, 0.9), gain: (0.5 + 0.5 * WL) * fk, rate: rnd(0.9, 1.1) }); } } }
    if (S5 && R.s5 && R.s5.phase === 'dawn' && now >= EV.gull) { EV.gull = now + rnd(4, 10); fire('gull', { pan: rnd(-0.9, 0.9), rate: rnd(0.9, 1.1) }); }
  }

  // ───────────────────────── 気分（曲の選び） ─────────────────────────
  let lastPhase = '';
  function autoMood() {
    const ph = R.state && R.state.phase; if (!ph || ph === lastPhase) return; lastPhase = ph;
    if (ph === 'title') A.setMood('title'); else if (ph === 'intro') { if (mood === 'title' || mood === 'win' || mood === 'lose') A.setMood('run'); }
    else if (ph === 'duel') { if (mood === 'title' || mood === 'win' || mood === 'lose') A.setMood(R.state.enemy && R.state.enemy.kind === 'boss' ? 'boss' : 'duel'); }
  }
  A.setMood = (name) => {
    if (name === 'pause') { if (!paused) { paused = true; applyLevels(); if (deck) void 0; } return; }
    if (paused) { paused = false; applyLevels(); }
    if (!MOOD_TRACK[name] || name === mood) return;
    mood = name; A.mood = name;
    const fast = name === 'win' || name === 'lose' || name === 'boss' || name === 'end';
    playTrack(trackOf(name), fast ? 0.05 : 0.4, fast ? 0.25 : 0.8); applyLevels();
  };

  // ───────────────────────── 刻み ─────────────────────────
  let wakeN = 0, needBack = false, onVis = null, touchVis = false;
  // 裏から戻った時の音の戻し（docs/102）：主音量を上げ、止めた曲と床を流し直す。ctx.resume() の約束が拒まれた・戻らないまま（iOS の 'interrupted'）でも、
  //   後で文脈が動き出したコマ（pump）でここを呼ぶ。旧：resume の then の中だけで戻していた＝拒まれると主音量 0・曲が止まったまま、以後ずっと無音
  const back = () => { needBack = false; if (!ctx || hidden) return; master.gain.setTargetAtTime(1, ctx.currentTime, 0.08); if (deck) deck.resume(); for (const n in beds) beds[n].resume(); };
  function pump() {
    if (onVis && !!document.hidden !== hidden && !(touchVis && document.hidden)) onVis();   // 見え方の取りこぼしを拾う（docs/170 §26）：visibilitychange・pageshow が来なかった時も、hidden が本当の見え方に戻る。前は hidden が真のまま残ると、ここで毎回帰り、曲・効果音・床が二度と鳴らなかった
    if (!ctx || hidden) return;
    if (!live()) { if (unlocked && performance.now() - wakeN > 1200) { wakeN = performance.now(); try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } } return; }   // iOS：電話・Siri の後は 'interrupted' のまま戻らないことがある
    unlocked = true;
    if (needBack) back();
    autoMood();
    const st = R.state && R.state.tier; if (typeof st === 'number' && st !== tier && performance.now() - tierEvT > 250) { tier = clamp(st | 0, 0, 4); A.tier = tier; applyLevels(ctx.currentTime, 0.15); }
    if (deck) { deck.tick(); if (deck.gone && !deck.meta.loop) { deck = null; deckName = ''; } }
    amb(ctx.currentTime);
  }

  // ───────────────────────── 公開：音量・消音・解禁 ─────────────────────────
  const PKEY = 'kazekiri.audio.v1';
  const save = () => { try { localStorage.setItem(PKEY, JSON.stringify({ bgm: vol.music, sfx: vol.sfx, mute: muted })); } catch (e) { /* 保存できなくても鳴る */ } };
  A.setVolume = (a, b) => {
    if (typeof a === 'string') { const v = clamp(+b || 0, 0, 1); if (a === 'bgm' || a === 'music') vol.music = v; else if (a === 'sfx' || a === 'se') vol.sfx = v; }
    else { if (a != null) vol.music = clamp(+a, 0, 1); if (b != null) vol.sfx = clamp(+b, 0, 1); }
    applyVol(0.03); save();
  };
  A.getVolume = (k) => (k === 'sfx' ? vol.sfx : vol.music);
  A.mute = (on) => { muted = on == null ? true : !!on; applyVol(0.03); save(); return muted; };
  Object.defineProperty(A, 'muted', { configurable: true, get: () => muted });
  A.unlock = () => {
    if (!ctx) { try { if (!build()) return; } catch (e) { console.error('[audio]', e); ctx = null; return; }
      if (!A._offline) timer = setInterval(pump, 30); }
    if (ctx.state !== 'running' && !hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    if (!unlocked) { unlocked = ctx.state === 'running'; try { const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); } catch (e) { /* */ } }
    poolInit();
    if (!hidden) master.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
    if (SH) { SH.unlock(); if (!A._claimed) { A._claimed = true; SH.claim(master); } }
    if (!A._loadStarted) { A._loadStarted = true; const t0 = performance.now();
      loadSet(CORE1).then(() => { A.loadMs1 = Math.round(performance.now() - t0); firstReady = true; if (ctx && !hidden) { bedsStart(); const want = pendingTrack || trackOf(mood); pendingTrack = null; if (want && deckName !== want) playTrack(want, 0.8); applyLevels(); } return loadSet(CORE2.slice(0, 4).concat(STAGE_SFX[SN] || [], CORE2.slice(4))); })   // 2 番目：車輪と継ぎ目（走り出しから鳴る）→ そのステージの音 → 残り
        .then(() => loadSet(EXTRA.slice())).then(() => loadSet(LATE)).then(() => { A.loadMs = Math.round(performance.now() - t0); }); }
    bedsStart();
    const want = pendingTrack || trackOf(mood); pendingTrack = null; if (want && deckName !== want) playTrack(want, 0.8);
    applyLevels();
  };
  A.init = () => {
    if (A._inited) return; A._inited = true;
    try { const o = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (o) { if (o.bgm != null) vol.music = clamp(+o.bgm, 0, 1); if (o.sfx != null) vol.sfx = clamp(+o.sfx, 0, 1); muted = !!o.mute; }
      else { const p = JSON.parse(localStorage.getItem('ride.opts') || '{}'); if (p.music != null) vol.music = +p.music; if (p.sfx != null) vol.sfx = +p.sfx; } } catch (e) { /* */ }
    // 起動を遅らせない：最初の触れまでに要る小さな音（戦いの芯）だけを、読み込みが落ち着いてから圧縮のまま取っておく（展開は触れた後）
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1));
    setTimeout(() => CORE1.forEach((n) => { prefetch(n); predecode(n); }), 2500);   // docs/121 A-17：取るだけでなく、触れる前に展開もしておく（展開は主の糸の外。暇を待つと、タイトルの描画が続く間は呼ばれなかった）
    const first = () => { if (hidden && ctx && onVis) { touchVis = true; onVis(true); } A.unlock(); };   // 触れた＝見えている（docs/170 §26）。hidden が真のまま残っていても、触れで戻す
    if (SH) {   // ?mix=2 の殻：殻の文脈が動いていて、この iframe が見える（溶かし始めた）なら、触れずに鳴らし始める
      const go = () => { if (ctx) { clearInterval(A._shIv); return; } const C = SH.ctx, fe = window.frameElement; if (C && C.state === 'running' && SH.pool.length && !(fe && fe.classList.contains('wait'))) { A.shAuto = performance.now(); A.unlock(); } };
      A._shIv = setInterval(go, 150); go();
      const bye = () => {   // この iframe を捨てる時：借りた <audio> を返し、鳴っている物を止め、出口を外す（殻の文脈に残らない）
        clearInterval(A._shIv); if (!ctx) return; clearInterval(timer);
        for (const p of POOL) if (p.busy && p.fid === FID) give(p);
        for (const v of VOICES) stopVoice(v); VOICES.length = 0; if (rollV) { stopVoice(rollV); rollV = null; } if (ear) { for (const n in ear.L) try { ear.L[n].src.stop(); } catch (e) { /* */ } ear = null; }
        try { outNode.disconnect(); } catch (e) { /* */ } };
      window.addEventListener('pagehide', bye);   // iframe を外すと pagehide が来る（unload は Chrome の権限の決まりで使えない）
    }
    ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click'].forEach((e) => window.addEventListener(e, first, { capture: true, passive: true }));
    onVis = (touched) => {
      hidden = touched === true ? false : document.hidden; if (!ctx) return;
      if (hidden) { needBack = false; master.gain.setTargetAtTime(0, ctx.currentTime, 0.015); if (deck) deck.pause(); for (const n in beds) beds[n].pause(); if (event) event.pause(); setTimeout(() => { if (hidden && ctx.state === 'running') ctx.suspend(); }, 120); }
      else { needBack = true; let p = null; try { p = ctx.resume(); } catch (e) { /* 次の pump で起こす */ } if (p && p.then) p.then(() => { if (needBack) back(); }, () => {}); else if (live()) back(); }
    };
    const onVisEv = () => { touchVis = false; onVis(); };   // 本当の知らせが来たら、触れで戻した印を外す（document.hidden が真のまま残る端末でも、触れの後に隠し直さない）
    document.addEventListener('visibilitychange', onVisEv); window.addEventListener('pageshow', onVisEv);
    const B = R.bus;
    // 溜め・大振りの予兆の音（docs/92 §10）：普通の予兆の鐘に重ねる。溜め＝頭から吸う息（0.6 秒で吸い切り、その後は鳴らさない＝息を止めた静けさ）、大振り＝踏み込みと低い風
    const revOf = (n, sec) => { const b = buf[n]; if (!b || buf[n + '_rev']) return; const sr = b.sampleRate, o = Math.round((lead[n] || 0) * sr), len = Math.min(b.length - o, Math.round(sec * sr)), r = ctx.createBuffer(1, len, sr), src = b.getChannelData(0), dst = r.getChannelData(0);
      for (let i = 0; i < len; i++) dst[i] = src[o + len - 1 - i]; buf[n + '_rev'] = r; lead[n + '_rev'] = 0; };
    const charge = (d) => { if (!live() || hidden) return; const pan = sidePan(), now = ctx.currentTime;
      if (d.big) { fire('stamp', { pan, rate: 0.72 }); fire('heave', { pan: pan * 0.8, rate: 0.6, at: now + 0.05 }); }
      if (d.held) { revOf('whoosh', 0.55); fire('inhale', { pan: pan * 0.7, rate: 0.9, at: now + 0.02 }); } };
    B.on('enemy:tell', (d) => { A.sfx('tell', { attack: d && d.attack, pan: sidePan() }); if (d && (d.held || d.big)) { try { charge(d); } catch (e) { console.error('[sfx charge]', e); } } if (S5 && R.s5 && R.s5.bossForm === 2) A.sfx('koiguchi', { pan: sidePan() * 0.6 }); });
    B.on('s3:train', () => { if (!live() || !S3) return; A.s3.nTrain++; A.s3.nBell++; oneShot('s3_train', 0.7); });
    B.on('maneki:ring', () => A.sfx('maneki', { pan: sidePan() * 0.6 }));
    B.on('parry', (d) => { if (!(d && d.perfect)) pfStreak = 0; A.sfx(d && d.perfect ? 'perfect' : 'parry', { pan: sidePan() * 0.5 }); if (d && d.perfect) nagiStart(); });   // 一拍＝凪（同じコマで）
    B.on('dodge', () => A.sfx('dodge'));
    B.on('banta:clap', () => A.sfx('clap', { pan: sidePan() * 0.6 }));
    B.on('slash', (d) => { if (d && d.hit) A.sfx(d.shallow ? 'asai' : 'hit', { pan: sidePan() * 0.5, big: !!d.charged }); });   // 浅い斬り（shallow＝型の相手に技でない太刀、combat.js）は斬れた音・芯の代わりに鋼の擦れ（docs/122 §9.13）
    // 得物の欠片（signs.js の 'kakera'：崩しが入った瞬間・猫足の刃先が折れた時）。得物の形の印 aKind（native.js：5＝刃、7＝棒・弓）で木と鉄を分ける
    const MAT = new WeakMap(), matOf = (C) => { if (!C) return 'ki'; let m = MAT.get(C); if (m) return m; m = 'ki';
      try { for (const me of (C.meshes || [])) { const a = me.geometry && me.geometry.attributes && me.geometry.attributes.aKind; if (!a) continue; let k5 = false, k7 = false; for (let i = 0; i < a.count; i++) { const v = a.getX(i); if (v === 7) k7 = true; else if (v === 5) k5 = true; } if (k7 || k5) { m = k7 ? 'ki' : 'te'; break; } } } catch (e) { /* 木のまま */ }
      MAT.set(C, m); return m; };
    B.on('kakera', (d) => { if (!live() || hidden) return; A.sfx(matOf(d && d.C) === 'te' ? 'kakera_te' : 'kakera_ki', { pan: sidePan() * 0.5, at: ctx.currentTime + 0.035 }); });
    B.on('playerHit', (d) => { pfStreak = 0; chainN = 0; nagiEnd(false); A.sfx('hurt', { why: d && d.why }); });
    B.on('break', () => A.sfx('break'));
    B.on('finisher', (d) => { if (R.state && R.state.phase === 'duel') finisherSeq(d); else A.sfx('finisher'); });
    B.on('finisher:resume', (d) => { if (d && d.kill) A.sfx('down', { pan: sidePan() * 0.4 }); });   // 倒れ
    B.on('tier', (d) => { if (!d || typeof d.value !== 'number') return; if (d.carry) { tier = clamp(d.value | 0, 0, 4); A.tier = tier; tierEvT = performance.now(); if (live()) applyLevels(ctx.currentTime, 0.2); return; }
      tierChange(d.value, d.up != null ? !!d.up : d.value > (tier || 0)); });
    B.on('juice', (d) => { const k = d && d.kind; if (k === 'nearmiss') A.sfx('nearmiss', { pan: sidePan() }); else if (k === 'bossentry') bossEntry(); });
    B.on('gapopen', () => A.sfx('gapopen', { pan: sidePan() * 0.5 }));
    B.on('charge', (d) => { if (live()) duck(0.6, Math.max(0.05, (d && d.dur) || 0.08), 0.04); });
    B.on('duel:start', (d) => { pfStreak = 0; chainN = 0; if (R.skFlow && R.skFlow.holdBoss && R.skFlow.holdBoss(d)) return;   /* ボスの入り（sk_flow.js）：ボスが構えたコマで sk_flow が曲を入れる */ A.setMood(d && d.kind === 'boss' ? 'boss' : 'duel'); });
    B.on('duel:clear', () => A.sfx('clear'));
    B.on('stage:clear', () => { if (R.skFlow && R.skFlow.holdWin && R.skFlow.holdWin()) return;   /* 勝った後の静けさ（sk_flow.js）：結果が出る所で sk_flow が入れる */ A.setMood('win'); });
    B.on('s4:flash', (d) => { if (!live() || !S4) return; A.s4.nThunder++; setTimeout(() => oneShot(Math.random() < 0.5 ? 'thunder_a' : 'thunder_b', 0.5 + 0.4 * ((d && d.a) || 0.7)), ((d && d.delay) || 0.8) * 1000); });
    B.on('s5:thunder', () => { if (live() && S5) oneShot(Math.random() < 0.5 ? 'thunder_a' : 'thunder_b', 0.8); });
    // 凪：模擬が 'nagi'／'nagi:end' を出せばそれに従う（docs/93 §7.4）。無ければ一拍で始まり、斬り（模擬の 'cut'・'issen'）で解ける
    B.on('nagi', () => nagiStart());
    B.on('nagi:end', (d) => nagiEnd(!!(d && d.why === 'cut')));   // combat.js：why＝cut（凪返し）／parry（普通の弾きで解けた）／end（戦いの終わり）
    B.on('k', (ev) => { const t = ev && ev.type; if (!t || !nagi.on) return; if (t === 'cut' || t === 'issen') nagiEnd(true); else if (t === 'hit' || t === 'whiff' || t === 'evaded' || t === 'eblock' || t === 'deflected' || t === 'fightEnd' || t === 'defeat' || t === 'block') nagiEnd(false); });
    B.on('wind:dir', (d) => { if (d && typeof d.dir === 'number') windDirT = clamp(d.dir, -1, 1); });
    B.on('wind:gust', (d) => gust(d));
    B.on('sk:flush', (d) => skFlush(d));   // 鳥の飛び立ちの羽音（docs/121 §6.0 の 2、docs/122 §9.8）
    B.on('k', (ev) => { if (ev && ev.type === 'kuzushi' && live() && !hidden) fire('core', { gain: 0.21, rate: 0.85 }); });   // 崩し切りの鈍い中身（B-1 §7）：break（割れ・高域が主）に芯を 0.85 倍の速さで（250Hz〜1kHz が +6dB）
    B.on('k', (ev) => { if (!ev || !ctx) return; if (ev.type === 'defeat') { lostOn = true; musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.04); } else if (ev.type === 'fightStart' && lostOn) { lostOn = false; applyLevels(); } });   // 負け：曲が切れる（0.04 秒の時定数）
    B.on('gameover', () => { lostOn = false; A.setMood('lose'); });
    B.on('title', () => { if (lostOn) { lostOn = false; applyLevels(); } });
    B.on('ending', () => { A.setMood('end'); if (!live() || A.lastFurin) return; A.lastFurin = true; const now = ctx.currentTime;   // 吹き返し：最初の風 → ゲームで一度だけの風鈴（docs/93 §5.5。他の風鈴より低く、長く響かせて分ける）
      fire('wind_ret', { at: now + 0.4, gain: 0.7 }); fire('furin', { at: now + 1.6, rate: 0.84, verbK: 3, gain: 1.2 }); });
    B.on('pause', (d) => { if (d && d.on) { A.setMood('pause'); return; } if (paused) { paused = false; applyLevels(); }
      if (ctx && !hidden) { if (ctx.state !== 'running') { try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } } back(); } });   // 再開（docs/170 §26）：「つづける」の触れの中で、文脈を起こし、主音量・曲・床を戻す（iOS で触れの外の再生が止められていても戻る）
  };
  A.handlesS5 = true;   // stage5.js の合成の床を止める印（ステージ5の床・雷・鯉口はここが鳴らす）
  const sidePan = () => { const e = R.enemy; try { return e && e.root ? clamp(e.root.position.x * 0.25, -0.6, 0.6) : 0; } catch (err) { return 0; } };
  A._debug = () => ({ lp: musicLP ? +musicLP.frequency.value.toFixed(0) : null, low: lowOn, mood, track: deckName, paused, masterGain: master ? +master.gain.value.toFixed(3) : null, needBack, hidden, voices: VOICES.length, maxVoices: A.maxVoices, state: ctx && ctx.state, tier, bpm: A.bpm, pfStreak, chainN, slowOn, mem: A.mem(), beds: Object.keys(beds).filter((n) => beds[n].cur).map((n) => n + ':' + beds[n].vol.toFixed(2)),
    fin: ctx ? { cut: +(fin.cut - ctx.currentTime).toFixed(3), ret: +(fin.ret - ctx.currentTime).toFixed(3), forced: fin.forced } : null, now: ctx && ctx.currentTime, loadMs1: A.loadMs1, loadMs: A.loadMs });
  A._deck = () => { const p = deck && deck.cur; if (!p) return null; const e = p.el; return { name: deckName, t: +e.currentTime.toFixed(2), paused: e.paused, rs: e.readyState, ns: e.networkState, err: e.error ? e.error.code : 0, g: +p.g.gain.value.toFixed(3), src: e.currentSrc.split('/').pop() }; };   // 測りの口（曲の要素の様子）
  A._taps = () => (ctx ? { out: outNode, music: musicBus, sfx: sfxIn, amb: ambLP, verb: verbOut, sfxBus, sk: skIn, move: LG.move, combat: LG.combat } : null);   // 測りの口（tools/sd_mixrec.js、docs/170）：バスごとの出口。音は変えない
  A._test = { pump, tierChange, finisherSeq, bossEntry, amb: (t) => amb(t == null ? ctx.currentTime : t), marks: () => ({ cut: fin.cut, ret: fin.ret, forced: fin.forced, bossT, duckLock }), decode, buf, beds: () => beds, fire,
    dk: () => JSON.parse(JSON.stringify(DK)), gains: () => { const o = { music: tellM ? +tellM.gain.value.toFixed(3) : null }; for (const k of LAYERS) o[k] = LD[k] ? +LD[k].gain.value.toFixed(3) : null; o.amb = ambBus ? +ambBus.gain.value.toFixed(3) : null; return o; }, voices: (nm) => VOICES.filter((v) => !nm || v.nm === nm).map((v) => ({ nm: v.nm, n: v.n, t: +v.t.toFixed(3), end: +v.end.toFixed(3) })), ir: () => (conv && conv.buffer ? { sec: +conv.buffer.duration.toFixed(3), ch: conv.buffer.numberOfChannels } : null) };
})();
