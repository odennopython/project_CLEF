// combat.js（縦切りの写し。prototype/ride/combat.js から規則と時間は変えていない。変えたのは (1) 戦いを3戦（定速会・夕方／猫足・宵／無風・雨の夜。docs/75 §14。一時は一戦だけに絞っていた）、(2) screenSide を世界座標で（人物が乗り物の座標に入っているため）、(3) ?greed で一戦目にも欲張りの返しを入れる検証用の切替）：戦闘（敵の予兆・入力・判定・体幹・とどめ・進行・難度・ヒットストップ）。担当C。docs/59 の契約、docs/60 の世界の規則。
// 規則「鈍」：刃が立つのは速度差（gap）があるあいだだけ。弾き／見切りで相手が遅れ（gap が開く）、そのあいだだけ斬りが通る。
// 構成：状態はすべて S に持つ（本番用と、描画なしの模擬用を差し替えられる）。外への呼び出しは下の包みを通し、全部ガードする。
(() => {
  'use strict';
  const R = window.RIDE, Cm = R.combat = R.combat || {};
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t;
  const isF = (o, k) => !!o && typeof o[k] === 'function';

  // ───────────────────────── 調整値（すべてここ） ─────────────────────────
  const CFG = Cm.CFG = {
    hero: { hp: 100, invuln: 0.75, hurtLock: 0.3, healOnClear: 10 },
    dmg: { slash: 12, thrust: 18, sweep: 14 },
    // 判定の窓（秒、ゲーム時間。scale=1 なら実時間と同じ）。d = 入力の時刻 − 着弾の時刻
    win: {
      parryPre: 0.16, parryLate: 0.06, perfect: 0.05,
      spamGap: 0.38, spamPre: 0.07,          // 連打：直前の空振りタップから spamGap 以内のタップは、前側の窓が spamPre に縮む（完璧も無し）
      duck: 0.44, ollie: 0.5, evadeLate: 0.03, ollieLead: 0.0,   // 屈み／跳びが効いている長さ
      dodge: 0.3, dodgeCd: 0.95,             // 横ずらし：何でも避けるが、報酬なし・連発不可
      tapHold: 0.11,                          // 指を置いて動かさないまま、この秒数でタップに確定
      tapHoldFast: 0.04,                      // 横斬りが来ているあいだ（弾きが答えのとき）はここまで縮める
      backMax: 0.2,                           // 指を置いた時刻へさかのぼる上限
      pendWait: 0.14,                         // 未確定の指を着弾後に待つ上限
    },
    lock: { tap: 0.12, slash: 0.27, slashBlocked: 0.4, duck: 0.3, ollie: 0.4, dodge: 0.5 },
    glintLead: 0.17,                          // 着弾のこの秒数前に、予兆の印が白く光る（「いつ」の印。docs/70 §6-3）
    buffer: 0.15,                             // 先行入力（ヒットストップ中・硬直の終わり際）
    swipePx: 18, swipeFixPx: 30,              // スワイプと見なす移動量（px）。18未満の指のぶれはタップ／確定後の救済は30px
    strikeLead: 0.12,                         // 予兆の終わり（打ちの開始）から着弾まで
    strikeAnim: 0.3,
    slashHitAt: 0.07,                         // 斬りの入力から当たりまで
    stagger: { parry: 1.0, perfect: 1.7, open: 0.9, mid: 0.45 },   // gap が開いている長さ（弾き／完璧／見切り／連撃の途中＝一太刀ぶん）。docs/70 §6-2：守りの成功では必ず開く。普通の弾き＝広い窓・短い差（安全に2太刀）／一拍＝狭い窓・長い差（安全に4太刀）。docs/01「核は弾き中心に戻す」
    // 選ぶ危険（docs/01「核は弾き中心に戻す」(2)）：差の終わり warn 秒（差の長さの warnK 倍まで）は「立ち直りの予兆」。その間に入れた斬りは通る（見返り）が、相手は立ち直りざまに返す（tell 秒の横斬り、被害 dmg 倍）。返しを弾くと一太刀ぶんの差。fromDuel＝何戦目から（最初の一戦は規則を増やさない）
    greed: { warn: 0.32, warnK: 0.35, minGap: 0.55, tell: 0.4, dmg: 1.5, fromDuel: 1 },
    deep: { dmg: 2.4, post: 0.5 },          // 抜け（屈み・跳び）の後の最初の一太刀＝深手（docs/70 6-1：止める＝体幹、抜ける＝体力）
    // 弾いた後のスロー（docs/70 §6-2、docs/01「弾いた後のスロー（新作）」）。遅くなるのは「二人だけ」（人物の動きと相手の遅れ）。街・効果・判定の時計（S.t）は実時間のまま＝入力の窓は実時間で計る。
    // parry／evade＝二人の時間倍率、parryT／evadeT＝長さ（実時間、段 0..4。段が上がるほど短く）、ramp＝戻す時間、cut＝差が閉じた・崩した等で打ち切るときの戻し、hs＝止めの倍率（完全停止ではなく 4%）、hsRamp＝止めから戻す時間、sat＝抜けのスロー中の街の彩度
    slow: { parry: 0.32, parryT: [0.4, 0.36, 0.3, 0.25, 0.2], perfect: 0.2, perfectT: [0.62, 0.56, 0.5, 0.42, 0.34], evade: 0.3, evadeT: [0.8, 0.72, 0.64, 0.52, 0.42], ramp: 0.1, cut: 0.05, hs: 0.04, hsRamp: 0.07, sat: 0.22 },
    // 受け（docs/70 §6-4）：早すぎた弾き（着弾の guard.pre 秒前〜弾きの窓の手前）は被弾ではなく「受け」。被害は dmg 倍（最低1、受けでは倒れない）、段は落ちない、差は開かない、相手の連撃は続く。連打のタップは受けにならない
    guard: { pre: 0.4, dmg: 0.3, lock: 0.14, mom: -3, push: 0.3 },
    why: { early: 0.9, wrong: 0.6, late: 0.25 },   // 失敗の理由の見分け（秒）：正しい操作が early 秒前までにあれば「早い」、別の操作が wrong 秒前までにあれば「操作違い」、被弾の late 秒後までに正しい操作が来たら「遅い」
    posture: { parry: 0.085, perfect: 0.15, evade: 0.03, slash: 0.042, chain: 0.25, blocked: 0.012, decayDelay: 1.6, decayMin: 0.015, decayMax: 0.06, breakReset: 0.6 },
    slashDmg: 8,
    breakWindow: 2.8,
    tellMin: 0.35, dangerMin: 0.45,           // 予兆の下限（突き・足払いは長め）
    feint: { part: 0.55, follow: 0.82, delay: 1.5 },
    // 手触り（実時間、秒）
    feel: { hsParry: 0.08, hsPerfect: 0.145, hsHurt: 0.05, hsSlash: 0.035, hsBreak: 0.11, boost: 1.3, boostT: 0.034, camBack: 0.42 },
    // とどめの時間割（実時間、docs/62 §5）：入力→予備（0.2倍速）→斬り→止め絵→0.3倍速（±slowFlex で伸縮して小節／拍の頭へ合わせる）→復帰＋昇段→余韻（過速、敵は動かない）
    fin: { cut: 0.017, wind: 0.12, windScale: 0.2, still: 0.28, slow: 0.4, slowFlex: 0.25, slowScale: 0.3, ramp: 0.18, after: 0.6, over: 1.3, overT: 0.55, slashPose: 0.32, shots: [{ at: 0, name: 'fin_close' }, { at: 0.4, name: 'fin_orbit' }] },
    // 勢い（MOMENTUM、docs/62 §3）。段 0..4＝鈍・研・冴・閃・凪。反応の窓と予兆の長さは変えない。変わるのは攻めの間（interval）と世界の流速（R.cfg.tierSpeed）と演出の強さ（intensity）
    mom: { parry: 8, perfect: 20, evade: 8, dodge: 4, near: 4, nearWin: 0.04, slash: 10, chainStep: 4, brk: 15, whiff: -10, mash: -4, hurtTo: 60, noDrop: 1.5, decayDelay: 3, decay: 3, upTo: 20, grace: 0.6,
      gain: [1.25, 0.9, 0.6, 0.33, 1], interval: [1, 0.94, 0.88, 0.82, 0.78], easyHalf: 0.5, intensity: [0.8, 1, 1.15, 1.3, 1.3], speed: [1, 1.15, 1.32, 1.52, 1.75], speedTau: 0.6, carryMin: 1, rescueTier: 1, rescueAt: 2 },
    // 演出の量（docs/62 §4・§6）。hs＝ヒットストップ（秒、強度1.0）。日常の止めは段2から段ごとに ×tierMul（下限 floor）、一拍ととどめだけは縮めない。直近 budgetWin 秒の止めが budget を超えたら日常の止めを半分に。同じ出来事が repeat 秒以内に続いたら power×repeatMul
    juice: { hs: { parry: 0.08, perfect: 0.15, slash: 0.05, chain: [0.05, 0.065, 0.11], brk: 0.12, fin: 0.28, evade: 0.04, near: 0.03, hurt: 0.05 }, tierMul: 0.9, floor: 0.04, budgetWin: 2, budget: 0.18, repeat: 1.5, repeatMul: 0.6,
      scale: { parry: 1, perfect: 2, slash: 0.8, chain: [0.8, 1, 1.6], break: 1.6, finisher: 4, dodge: 0.6, nearmiss: 0.8, hurt: 1.2, tierup: 2, tierdown: 1, clear: 1.5, bossentry: 2 },
      over: { mul: 1.25, t: 0.25, chain: 1.3, chainT: 0.25, tier: 1.25, tierT: 0.3 } },
    chain: { hitAt: [0.035, 0.035, 0.08], lock: [0.27, 0.27, 0.3], buffer: 0.3 },   // 3連斬り「短・短・溜め・長」：3発目だけ 80ms の溜め。1発目の後 0.3 秒は次の斬りを先行入力で受ける
    flow: { enter: 2.2, enterNext: 2.1, enterBoss: 2.6, enterRetry: 1.0, firstGap: 0.7, firstGapRetry: 0.45, down: 1.25, phase: 2.0, dying: 0.85, wipeGuard: 1.6, clearWait: 0.8, endingOnNext: true, replayTell: 0.9, replayIdle: 0.85 },   // replay＝教えの一戦の後の一戦：予兆 0.9 倍・攻めの間 0.85 倍（予兆の下限 tellMin と判定の窓は変えない）
    tutor: { holdLead: 0.1, holdScale: 0.04, holdMax: 4.0, tellMul: 1.25, maxHolds: 2, gapMul: 1.3, cutHoldMax: 5, keepHp: 0.3, keepPost: 0.9 },   // 最初の「斬れ！」は、斬るまで差を止めて待つ（cutHoldMax 秒まで。相手は遅いまま）。台本のあいだは相手を倒さない（体力 keepHp・体幹 keepPost で止める）
    score: { parry: 100, perfect: 300, evade: 150, slash: 50, finisher: 1000, clearHp: 10, comboStep: 0.1 },
    rank: { parTime: 80, S: 78, A: 58, B: 38 },
    stageTellMul: 0.93,
    mercy: { tell: 0.07, dmg: 0.14, max: 4, win: 0.025, phaseHeal: 10 },  // 同じ相手に負けるたび、予兆が 7% 長く・被害が 14% 軽くなる（4回まで）。無風の形の変わり目で体力が少し戻る。2連敗からは判定の窓も 25ms ずつ広げる（2段まで。画面には出さない）
    // 難度（OPTIONS の LEVEL、または一面クリア後の「きつい」）。tell＝予兆の長さ、dmg＝被害、pre＝弾きの前側の窓への加算（秒）、idle＝攻めの間、gap＝差が開いている長さ
    levels: { easy: { tell: 1.18, dmg: 0.75, pre: 0.03, idle: 1.15, gap: 1.15 }, normal: { tell: 1, dmg: 1, pre: 0, idle: 1, gap: 1 }, hard: { tell: 0.82, dmg: 1.25, pre: -0.02, idle: 0.78, gap: 0.9 } },
    rounds: [   // 縦切り：3戦（docs/75 §14）。1戦目＝定速会・夕方（教えの台本）、2戦目＝猫足・夕方の終わり〜宵、3戦目＝無風・雨の夜（ボス）
      { kind: 'grunt', theme: 'dusk', title: '夕の一本道', from: 'ahead' },
      { kind: 'ranger', theme: 'yoi', title: '宵の坂', from: 'behind' },
      { kind: 'boss', theme: 'night', title: '雨の夜', from: 'behind' },
    ],
    // docs/70 の再調整（2026-12-01）：守りの成功で必ず差が開く（連撃の途中にも一太刀入る）＋「受け」で、v002 より勝ちやすくなった（human normal 66%→86%）。戦いの長さと総被害を v002 に合わせるため、猫足 hp 130→150・postMul .75→.66・dmgMul 1→1.15、無風 hp 150→180・postMul .66→.58・dmgMul 1.3→1.55
    // 敵。patterns は形（phase）ごと。手は 'slash' | 'thrust' | 'sweep'、'a>b'＝a の予兆から b へ切り替える虚、'a~'＝溜めて遅らせる
    enemies: {
      grunt: { name: '定速会', sub: 'TEISOKU-KAI', side: 1, hp: 80, phases: 1, postMul: 1.25, dmgMul: 1, tell: [0.9], follow: 0.85, gap: [1.25, 1.8], chainGap: 0.2, dist: 1.9, weave: 0.3,
        patterns: [[{ w: 5, s: ['slash'] }, { w: 2, s: ['thrust'] }, { w: 2, s: ['sweep'] }, { w: 1.2, s: ['slash', 'slash'] }]] },
      ranger: { name: '猫足', sub: 'NEKOASHI', side: -1, hp: 175, phases: 1, postMul: 0.66, dmgMul: 1.15, tell: [0.68], follow: 0.8, gap: [0.95, 1.45], chainGap: 0.16, dist: 1.85, weave: 0.45,
        patterns: [[{ w: 2, s: ['slash'] }, { w: 2.5, s: ['thrust~'] }, { w: 2, s: ['slash', 'thrust'] }, { w: 2, s: ['sweep', 'slash'] }, { w: 2.5, s: ['slash>thrust'] }, { w: 1.5, s: ['slash>sweep', 'slash'] }, { w: 1.2, s: ['slash~', 'slash'] }]] },
      boss: { name: '無風', sub: 'MUFUU', side: 1, hp: 210, phases: 2, postMul: 0.58, dmgMul: 1.55, tell: [0.58, 0.5], follow: 0.82, gap: [0.85, 1.25], chainGap: 0.15, dist: 1.75, weave: 0, sync: true, switchSide: true,
        gapDur: [1, 0.6], slashMul: [1, 1.7],       // 第二形：開いた差が 0.6 倍の速さで閉じる（そのぶん一太刀が重い）
        patterns: [
          [{ w: 2, s: ['slash'] }, { w: 2, s: ['slash', 'slash'] }, { w: 2, s: ['thrust', 'slash'] }, { w: 2, s: ['sweep', 'thrust'] }, { w: 1.5, s: ['slash~'] }, { w: 1.5, s: ['slash', 'sweep', 'slash'] }],
          [{ w: 1.5, s: ['slash', 'slash'] }, { w: 2, s: ['thrust', 'slash'] }, { w: 3, s: ['slash', 'slash>thrust', 'slash'] }, { w: 2.5, s: ['sweep', 'thrust>slash', 'sweep'] }, { w: 1.5, s: ['slash~', 'thrust'] }, { w: 1.5, s: ['sweep', 'slash', 'thrust'] }],
        ] },
    },
    gruntScript: [['slash'], ['slash'], ['thrust'], ['slash'], ['sweep'], ['slash']],   // 最初の一戦の台本（docs/01「試遊の観察」、docs/75 §11 で 9→6 手に短く）：弾き→斬り を2回（最初の30秒に）、屈む、弾く、跳ぶ、弾く→崩れ→とどめ（約29秒）。動詞は一度に一つ。促しの文字は最初の一回だけ
    text: { tipSlash: '横斬りは TAP で はじく', tipThrust: '突きは SWIPE ↓ で かがむ', tipSweep: '足払いは SWIPE ↑ で とぶ', tap: 'TAP — はじけ！', duck: 'SWIPE ↓ — かがめ！', hop: 'SWIPE ↑ — とべ！', cutR: 'SWIPE → — 斬れ！', cutL: '斬れ！ — ← SWIPE', rule: '弾くと、斬れる', finR: 'SWIPE → — とどめ！', finL: 'とどめ！ — ← SWIPE', brk: 'BREAK', sync: 'SYNC — 斬れない', boss: '無風', phase2: '無風 — 第二形' },
    bots: {
      human: { rt: 0.2, rtJ: 0.045, acc: 0.85, sig: 0.05, sigEv: 0.07, slashGap: 0.31, greedy: 0.2, strAcc: 0.9 },
      expert: { rt: 0.16, rtJ: 0.025, acc: 0.97, sig: 0.028, sigEv: 0.05, slashGap: 0.28, greedy: 0, strAcc: 1 },
      novice: { rt: 0.28, rtJ: 0.07, acc: 0.7, sig: 0.075, sigEv: 0.1, slashGap: 0.38, greedy: 0.3, strAcc: 0.8 },
      random: { random: true, minGap: 0.25, maxGap: 0.7 },
    },
    direct: { sfx: true, cutin: false, banner: true },  // cutin は ui.js がバス（parry／finisher／duel:start…）で自分で出すので、こちらからは呼ばない（二重を避ける）
    color: { white: '#ffffff', yellow: '#ffd21f', ink: '#1b1c4a', ice: '#9fdcff', bruise: '#4d4fa8' },   // 火花の色は固定：白＝自分が弾いた／青白（ice）＝弾かれた・受けた／黄＝斬れた（黄は斬れたときだけ）
  };
  // 手の文字列を一度だけ分解する
  const parseStep = (s) => { const delay = s.endsWith('~'); if (delay) s = s.slice(0, -1); const i = s.indexOf('>'); return i < 0 ? { a: s, to: '', delay } : { a: s.slice(0, i), to: s.slice(i + 1), delay }; };
  Object.keys(CFG.enemies).forEach((k) => { const d = CFG.enemies[k]; d.pats = d.patterns.map((ph) => ph.map((p) => ({ w: p.w, steps: p.s.map(parseStep) }))); });
  const SCRIPT = CFG.gruntScript.map((p) => p.map(parseStep));
  if (R.query && R.query.has('greed')) CFG.greed.fromDuel = 0;   // 縦切りの検証用：一戦目にも立ち直りの予兆と返しを入れる（既定は入れない＝docs/01 の決定どおり）
  const ANSWER = { slash: 'tap', thrust: 'down', sweep: 'up' }, COUNTER = [parseStep('slash')];

  // ───────────────────────── 状態 ─────────────────────────
  const mkRng = (seed) => { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const gauss = (r) => (r() + r() + r() - 1.5) * 2;
  function newS(headless, seed) {
    return {
      headless, rng: mkRng(seed), brng: mkRng(seed * 7919 + 13), mode: 'off', modeT: 0, now: 0, t: 0, stage: 1, duel: 0,
      hp: CFG.hero.hp, score: 0, scoreAtDuel: 0, combo: 0, maxCombo: 0, perfects: 0, deaths: 0, time: 0, timeAtDuel: 0, perfAtDuel: 0, E: null,
      tapT: -9, prevTapT: -9, tapSpam: false, duckT: -9, ollieT: -9, dodgeT: -9, slashT: -9, slashPending: false, lockUntil: 0, lockKind: '', invulnUntil: 0, chain: 0,
      buf: { on: false, type: '', dir: '', at: 0 }, hs: 0, hsOut: 9, boost: 0, slow: 1, scale: 1, slowLeft: 0, slowDur: 0, slowK: 1, slowOut: 9, slowRamp: 0.1, slowKind: '', duo: 1, duoH: 1, heroFree: false, guardT: -9, lateA: '', lateUntil: 0, tapWas: -9, duckWas: -9, ollieWas: -9,
      hold: false, holdA: '', holdT0: 0, taught: { slash: 0, thrust: 0, sweep: 0, cut: 0, fin: 0 }, holds: { slash: 0, thrust: 0, sweep: 0 }, tutor: false, cutHintAt: 0,
      plays: 0, finStep: 0, finKill: false, retries: 0, lastDuel: -1, phaseSwitched: false, wipeTok: 0, cmd: '', paused: false, enterDur: 1.7, camBackAt: 0, linesOff: 0, flashOff: 0, landAt: 0, heroX: 0, spd: 1, resultShown: false, finHintAt: 0, finHint2At: 0, level: 'normal', levelForce: '', LV: CFG.levels.normal, wx: 0, lastHitBy: '', missBy: { slash: 0, thrust: 0, sweep: 0 },
      st: { attacks: 0, parry: 0, perfect: 0, evade: 0, dodge: 0, hit: 0, miss: 0, slashHit: 0, slashBlocked: 0, breaks: 0, finMiss: 0, dmg: 0, guard: 0, midGap: 0, greedy: 0, counter: 0, counterHit: 0, deep: 0, warns: 0, perfGapHits: 0, parGapHits: 0, perfGaps: 0, parGaps: 0 },
      mom: 0, tier: 0, tierSpd: 1, tierAtDuel: 0, momIdle: 0, noDropUntil: -9, graceUntil: 0, ovT: 0, ovDur: 0.25, ovMul: 1, ovNext: 0, gapOn: false, hsAt: [-9, -9, -9, -9, -9, -9, -9, -9], hsDur: [0, 0, 0, 0, 0, 0, 0, 0], hsI: 0, evAt: {}, slashAt: 0.07, slashLatch: false, finResume: 1, finInkAt: 0, bossShot: false,
      ms: { mk: {}, tierT: [0, 0, 0, 0, 0], ups: 0, downs: 0, atk: [0, 0, 0, 0, 0], hit: [0, 0, 0, 0, 0], top: [0, 0, 0], upsAt: [0, 0, 0], hs: 0 },   // 模擬の計器：段ごとの滞在（秒）・昇段・被弾での降段・段ごとの攻撃数と被弾数・各戦で凪（段4）に届いたか
      bot: { on: false, p: null, seen: -1, planOn: false, planType: '', planDir: '', planAt: 0, nextAt: 0, stSeen: -1, slashAt: 0, finAt: -1 },
    };
  }
  let S = newS(false, (R.query && R.query.has('seed') ? +R.query.get('seed') : (Date.now() & 0xffffff)) | 1);   // 縦切り：?seed で乱数を固定（撮影の再現用）
  if (R.state) { R.state.tier = 0; R.state.mom = 0; R.state.tellLock = false; }
  const live = S;
  Cm.log = []; let atkId = 0;

  // ───────────────────────── 外への包み（模擬では何もしない。全部ガード） ─────────────────────────
  function emit(e, d) { if (S.headless) return; if (Cm.log.length > 400) Cm.log.splice(0, 100); Cm.log.push({ t: +S.now.toFixed(3), e, d }); if (R.bus) R.bus.emit(e, d); }
  function sfx(name, pan, gain) { if (S.headless || !CFG.direct.sfx || !isF(R.audio, 'sfx')) return; try { R.audio.sfx(name, { pan: pan || 0, gain: gain == null ? 1 : gain }); } catch (e) { /* 音は落ちても進める */ } }
  function mood(m) { if (S.headless || !isF(R.audio, 'setMood')) return; try { R.audio.setMood(m); } catch (e) { /* */ } }
  function ui(m, a, b, c) { if (S.headless || !isF(R.ui, m)) return undefined; try { return R.ui[m](a, b, c); } catch (e) { console.error('[combat→ui.' + m + ']', e); return undefined; } }
  function banner(text, kind) { if (CFG.direct.banner) ui('banner', text, kind || 'hint'); }
  function cutin(name) { if (CFG.direct.cutin) ui('cutin', name); }
  function shakeK() { const m = R.cfg && R.cfg.motion; return m && m.shake === 'off' ? 0 : m && m.shake === 'low' ? 0.4 : 1; }   // 揺れを弱める設定（ui.js が R.cfg.motion を置く。docs/76 の3）
  function gx(m, a, b, c) { if (S.headless || !isF(R.gfx, m)) return; if (m === 'shake') { const k = shakeK(); if (!k) return; a *= k; } else if (m === 'speedLines' && a > 0 && shakeK() < 1) a *= 0.5; try { R.gfx[m](a, b, c); } catch (e) { console.error('[combat→gfx.' + m + ']', e); } }
  function fxc(m, a, b, c, d) { if (S.headless || !R.gfx || !isF(R.gfx.fx, m)) return false; try { R.gfx.fx[m](a, b, c, d); return true; } catch (e) { console.error('[combat→fx.' + m + ']', e); return false; } }
  const rigOpts = { side: 1, snap: false, k: 6 };
  function rig(name, snap, k) { if (S.headless || !R.gfx || !isF(R.gfx.rig, 'go')) return; rigOpts.side = S.E ? S.E.side : 1; rigOpts.snap = !!snap; rigOpts.k = k || 6; try { R.gfx.rig.go(name, { side: rigOpts.side, snap: rigOpts.snap, k: rigOpts.k }); } catch (e) { console.error('[combat→rig]', e); } }
  function rg(m, a, b, c) { if (S.headless || !R.gfx || !isF(R.gfx.rig, m)) return; if ((m === 'punch' || m === 'kick') && shakeK() < 1) { const k = shakeK(); a *= k; if (m === 'kick') b *= k; } try { R.gfx.rig[m](a, b, c); } catch (e) { /* 任意の API */ } }
  function anim(who, name, dur, side, loop) { if (S.headless) return; const r = who === 'hero' ? R.hero : R.enemy; if (!isF(r, 'play')) return; try { r.play(name, { dur, side, loop: !!loop }); } catch (e) { console.error('[combat→play ' + name + ']', e); } }
  function opt(obj, m, a, b) { if (S.headless || !isF(obj, m)) return; try { obj[m](a, b); } catch (e) { /* 任意の API */ } }

  // 火花などの位置（本番だけ。使い回す）
  let v1 = null, v2 = null, v3 = null, vUp = null;
  function clashPoint(out) {   // 主人公と敵の胸の間（少し敵寄り、刃の高さ）
    const h = R.hero, e = R.enemy; if (!h || !e) return out.set(0, 1, 0);
    if (isF(h, 'chest') && isF(e, 'chest')) { h.chest(out); e.chest(v3); out.lerp(v3, 0.5); out.y += 0.12; } else out.set(S.E ? S.E.side * 0.9 : 0.9, 1.1, -0.2);
    return out;
  }
  function screenSide() {      // 敵が画面のどちら側に見えているか（+1＝右）。カメラが何であれ、見たままの向きでスワイプを解釈する
    const E = S.E; if (!E) return 1; const cam = R.gfx && R.gfx.camera, h = R.hero, e = R.enemy;
    // docs/63 §4-1：ショットが latch のあいだ（カメラが前側へ回るカットなど）は、追走（後ろから見る＝+x が画面の右）の向きを返す。スワイプの意味がカットで入れ替わらない
    const rg0 = R.gfx && R.gfx.rig, lt = rg0 && rg0.latchSide; if (lt) { let v = lt; if (typeof lt === 'function') { try { v = lt.call(rg0); } catch (err) { v = 0; } } if (v) return E.side; }
    if (!cam || !h || !e || !v1) return E.side;
    try { e.root.getWorldPosition(v1); v1.y += 1; v1.project(cam); h.root.getWorldPosition(v2); v2.y += 1; v2.project(cam); const d = v1.x - v2.x; return Math.abs(d) < 0.03 ? E.side : (d > 0 ? 1 : -1); } catch (err) { return E.side; }
  }

  // ───────────────────────── 時間の編集 ─────────────────────────
  function hitstop(sec) { if (sec > S.hs) S.hs = sec; S.hsAt[S.hsI & 7] = S.now; S.hsDur[S.hsI & 7] = sec; S.hsI++; S.ms.hs += sec; }
  // ───────────────────────── 勢い（MOMENTUM）と演出の量 ─────────────────────────
  const MOM = CFG.mom, JU = CFG.juice;
  if (R.cfg && !R.cfg.tierSpeed) R.cfg.tierSpeed = MOM.speed.slice();
  const ju = { k: MOM.intensity[0], tier: 0, flash: 1, budget: false, hsRatio: 0, last: '', power: 0, at: 0 };   // R.state.juice（他の模块が読む）：k＝段ごとの演出強度、flash＝OPTIONS のフラッシュ（1／0.5／0）、budget＝止めの総量の制限が効いている
  function flashK() { const m = !S.headless && R.cfg && R.cfg.motion, f = m && m.flash; return f === 'off' ? 0 : f === 'low' ? 0.5 : 1; }
  function hsRatio() { let a = 0; for (let i = 0; i < 8; i++) if (S.now - S.hsAt[i] < JU.budgetWin) a += S.hsDur[i]; return a / JU.budgetWin; }
  // ヒットストップ（docs/62 §4）。日常の止めは段が上がるほど短く（前進を止めない）、一拍ととどめだけ長いまま（対比）。over＝再開のあとの世界の過速（止まった分を取り返す。0 で無し）
  function stop(kind, n, over) {
    const H = JU.hs; let v = kind === 'chain' ? H.chain[Math.min(n | 0, 2)] : H[kind];
    if (kind !== 'perfect' && kind !== 'fin') { v = Math.max(Math.min(v, JU.floor), v * Math.pow(JU.tierMul, Math.max(0, S.tier - 1))); if (hsRatio() > JU.budget) v *= 0.5; }
    hitstop(v); S.ovNext = over == null ? JU.over.mul : over; S.ovNextT = over > JU.over.mul ? JU.over.chainT : JU.over.t; return v;
  }
  function overSpeed(mul, t) { if (S.ovT > 0 && S.ovMul > mul) return; S.ovMul = mul; S.ovT = S.ovDur = t; }
  // 出来事の強さをバスへ（'juice' {kind, power}）。power＝段の演出強度 × 出来事の格（弾き1 < 一拍2 < とどめ4）× 連続の減衰。画面の効果はこれを聞いて出す
  function juice(kind, n) {
    const sc = JU.scale[kind], last = S.evAt[kind], rep = last != null && S.now - last < JU.repeat; S.evAt[kind] = S.now;
    const k = MOM.intensity[S.tier], p = k * (sc == null ? 1 : typeof sc === 'number' ? sc : sc[Math.min(n | 0, sc.length - 1)]) * (rep ? JU.repeatMul : 1);
    if (!S.headless) { ju.last = kind; ju.power = p; ju.at = S.now; emit('juice', { kind, power: +p.toFixed(3), k, rep, n: n | 0, tier: S.tier, flash: flashK(), side: S.E ? S.E.side : 1 }); }
    return p;
  }
  function impact(mode, frames) { const f = flashK(); if (f > 0) gx('impact', mode, f < 1 ? 1 : frames); }   // インパクトフレームの要求（OPTIONS：弱＝1コマ、切＝出さない。1秒あたりの制限は gfx 側）
  function tierSet(n, up) {
    n = clamp(n, 0, 4); const prev = S.tier; if (n === prev) return;
    S.tier = n; S.mom = up ? MOM.upTo : MOM.hurtTo; S.momIdle = 0;
    if (up) { S.graceUntil = Math.max(S.graceUntil, S.t + MOM.grace); overSpeed(JU.over.tier, JU.over.tierT); S.ms.ups++; S.ms.upsAt[S.duel]++; } else S.ms.downs++;
    if (n === 4) S.ms.top[S.duel] = 1;
    emit('tier', { value: n, prev, up: !!up }); juice(up ? 'tierup' : 'tierdown');
  }
  // 加点・減点。減点と時間の減衰では段をまたがない（段を落とすのは被弾だけ）
  function momAdd(v) {
    if (v > 0) { S.momIdle = 0; v *= MOM.gain[S.tier]; }
    S.mom = clamp(S.mom + v, 0, 100);
    if (v > 0 && S.mom >= 100 && S.tier < 4) tierSet(S.tier + 1, true);
  }
  function momHurt() { if (S.now < S.noDropUntil) return; S.noDropUntil = S.now + MOM.noDrop; S.momIdle = 0; if (S.tier > 0) tierSet(S.tier - 1, false); else S.mom *= 0.5; }
  function momTick(rdt) {
    const E = S.E; if (S.mode !== 'fight' || !E) return; S.ms.tierT[S.tier] += rdt;
    if (S.hs > 0 || S.hold || E.st === 'tell' || E.st === 'strike' || E.st === 'break') return;   // 予兆中・止め中・演出中は減らさない
    S.momIdle += rdt; if (S.momIdle > MOM.decayDelay && S.mom > 0) S.mom = Math.max(0, S.mom - MOM.decay * rdt);
  }
  function ivMul() { const m = MOM.interval[S.tier]; return S.level === 'easy' ? 1 - (1 - m) * MOM.easyHalf : m; }   // 攻めの間の段スケール（EASY は短縮を半分に）
  function shot(name, o) { const r = !S.headless && R.gfx && R.gfx.rig; if (!r || !isF(r, 'shot')) return false; try { return r.shot(name, Object.assign({ side: S.E ? S.E.side : 1 }, o)) !== false; } catch (e) { console.error('[combat→shot ' + name + ']', e); return false; } }
  // 次の小節（無ければ拍）の頭まで、lo〜hi 秒のうちで合う時刻を返す（無ければ −1）。とどめの復帰を音楽の頭へ寄せる（Hi-Fi Rush の手法）
  function toBarLine(lo, hi) {
    const A = R.audio; if (S.headless || !A) return -1;
    try {
      const bpm = +A.bpm; if (!(bpm > 0)) return -1; const spb = 60 / bpm;
      let d = isF(A, 'toBar') ? +A.toBar() : typeof A.barPhase === 'number' ? (1 - A.barPhase) * spb * 4 : -1;
      if (d >= 0) { while (d < lo) d += spb * 4; if (d <= hi) { S.finSync = 'bar'; return d; } }
      if (typeof A.beat === 'number') { d = (1 - A.beat) * spb; while (d < lo) d += spb; if (d <= hi) { S.finSync = 'beat'; return d; } }
    } catch (e) { /* */ }
    return -1;
  }
  function addScore(v) { if (v <= 0) return; const d = Math.round(v * (1 + Math.min(S.combo, 30) * CFG.score.comboStep)); S.score += d; emit('score', { value: S.score, delta: d }); }
  function comboUp() { S.combo++; if (S.combo > S.maxCombo) S.maxCombo = S.combo; }
  function setMode(m) { S.mode = m; S.modeT = S.now; }
  function mark(k) { const M = S.ms.mk; if (M[k] == null) M[k] = +S.now.toFixed(2); }   // 教えの時刻の計器（模擬が返す。最初の弾き・最初の一太刀・崩れ・とどめ）

  // ───────────────────────── 敵 ─────────────────────────
  function mkEnemy(kind) {
    const d = CFG.enemies[kind] || CFG.enemies.grunt;
    return { kind, def: d, name: d.name, side: d.side, hp: d.hp, maxHp: d.hp, posture: 0, phase: 1, phases: d.phases || 1, st: 'enter', stT: 0, stEnd: 0, stDur: 1, pat: null, pi: 0, n: 0, lastGain: -9, lastPat: -1,
      atk: { id: 0, a: '', tellStart: 0, tellEnd: 0, impactAt: 0, dur: 0, feintAt: -1, feintTo: '', wait: false, brake: false },
      x: d.side * d.dist, z: 8, ph: 0, from: 'behind' };
  }
  function setSt(E, st, dur) { E.st = st; E.stT = S.t; E.stDur = dur || 0; E.stEnd = S.t + (dur || 0); }
  function gapOpen(E) { return E.st === 'stagger' || E.st === 'open'; }
  function pickPattern(E) {
    if (S.tutor && E.n < SCRIPT.length) return SCRIPT[E.n];
    const list = E.def.pats[Math.min(E.phase, E.def.pats.length) - 1]; let tot = 0, i;
    for (i = 0; i < list.length; i++) tot += (i === E.lastPat ? list[i].w * 0.35 : list[i].w);
    let r = S.rng() * tot;
    for (i = 0; i < list.length; i++) { r -= (i === E.lastPat ? list[i].w * 0.35 : list[i].w); if (r <= 0) break; }
    i = Math.min(i, list.length - 1); E.lastPat = i; return list[i].steps;
  }
  function tellBase(E) { const d = E.def; return d.tell[Math.min(E.phase, d.tell.length) - 1] * Math.pow(CFG.stageTellMul, S.stage - 1) * (1 + CFG.mercy.tell * Math.min(CFG.mercy.max, S.retries)) * S.LV.tell * (S.plays >= 1 && !S.tutor ? CFG.flow.replayTell : 1); }
  function beginTell(E, a, dur, feintTo) {
    const k = E.atk, floor = a === 'slash' ? CFG.tellMin : CFG.dangerMin; dur = Math.max(floor, dur);
    k.id = ++atkId; k.a = a; k.tellStart = S.t; k.dur = dur; k.wait = false; k.glint = false; k.counter = false;
    if (feintTo) { k.feintAt = S.t + dur * CFG.feint.part; k.feintTo = feintTo; k.tellEnd = S.t + dur; } else { k.feintAt = -1; k.feintTo = ''; k.tellEnd = S.t + dur; }
    k.impactAt = k.tellEnd + CFG.strikeLead;
    setSt(E, 'tell', dur); S.st.attacks += feintTo ? 0 : 1;
    anim('enemy', 'tell_' + a, dur);
    emit('enemy:tell', { attack: a, dur }); sfx('tell', E.side * 0.5);   // 音は audio.js がバスで鳴らす（技ごとに音程が違う）。こちらは保険（45ms 以内の同名は1回にまとまる）
    if (S.tutor && !S.taught[a] && !feintTo) banner(a === 'slash' ? CFG.text.tap : a === 'thrust' ? CFG.text.duck : CFG.text.hop, 'prompt');
  }
  function beginStep(E) {
    const st = E.pat[E.pi]; let dur = tellBase(E); if (E.pi > 0) dur *= E.def.follow;
    if (st.delay) dur *= CFG.feint.delay;
    if (S.tutor && !S.taught[st.a]) dur *= CFG.tutor.tellMul;
    E.atk.brake = !!(st.to || st.delay);
    beginTell(E, st.a, dur, st.to);
  }
  function nextStepOrIdle(E, cont) {
    if (cont && E.pi + 1 < E.pat.length) { E.pi++; setSt(E, 'recover', E.def.chainGap); E.chain = true; return; }
    const g = E.def.gap, m = (E.phase > 1 ? 0.85 : 1) * S.LV.idle * (S.plays >= 1 && !S.tutor ? CFG.flow.replayIdle : 1); E.chain = false; setSt(E, 'idle', lerp(g[0], g[1], S.rng()) * m * ivMul());
  }
  // 答えが成立しているか（消費しない）。戻り値：0＝まだ／1＝成立／2＝完璧
  function answerOK(a, T) {
    const W = CFG.win;
    if (a === 'slash') { const d = S.tapT - T, pre = S.tapSpam ? W.spamPre : W.parryPre + S.wx; if (d >= -pre && d <= W.parryLate) return (!S.tapSpam && Math.abs(d) <= W.perfect) ? 2 : 1; return 0; }
    if (a === 'thrust') { const d = T - S.duckT; return (d >= -W.evadeLate && d <= W.duck + S.wx) ? 1 : 0; }
    const d = T - S.ollieT; return (d >= W.ollieLead - W.evadeLate && d <= W.ollie + S.wx) ? 1 : 0;
  }
  // 着弾の解決。まだ決められない（遅れの猶予・未確定の指を待つ）なら false
  function resolveAttack(E) {
    const k = E.atk, a = k.a, T = k.impactAt, W = CFG.win;
    if (S.t < S.invulnUntil) { S.st.miss++; nextStepOrIdle(E, true); return true; }
    const ok = answerOK(a, T);
    if (ok || S.t >= T + (a === 'slash' ? W.parryLate : W.evadeLate)) { if (k.id !== S.ms.lastAtk) { S.ms.lastAtk = k.id; S.ms.atk[S.tier]++; } }
    if (!ok) {
      const dd = T - S.dodgeT;
      if (dd >= -W.evadeLate && dd <= W.dodge) { onDodge(E, a); return true; }
      const late = a === 'slash' ? W.parryLate : W.evadeLate;
      if (S.t < T + late) return false;
      if (!S.headless && ptr.active && !ptr.decided && S.t < T + W.pendWait) return false;
      if (a === 'slash' && !S.tapSpam) { const d = S.tapT - T; if (d >= -(CFG.guard.pre + S.wx) && d < -(W.parryPre + S.wx)) { onGuard(E, -d); return true; } }   // 早すぎた弾き＝受け
      onHit(E, a, whyMiss(a, T)); return true;
    }
    if (a === 'slash') onParry(E, ok === 2); else onEvade(E, a);
    return true;
  }
  // 失敗の理由（docs/70 §6-4）：'early'＝正しい操作だが早すぎた／'wrong'＝別の操作をしていた／''＝まだ分からない（この後 why.late 秒以内に正しい操作が来たら 'late'、来なければ「何もしなかった」）
  function whyMiss(a, T) {
    const Y = CFG.why, own = a === 'slash' ? Math.max(S.tapT, S.tapWas) : a === 'thrust' ? Math.max(S.duckT, S.duckWas) : Math.max(S.ollieT, S.ollieWas);
    const o1 = a === 'slash' ? Math.max(S.duckT, S.duckWas) : Math.max(S.tapT, S.tapWas), o2 = a === 'sweep' ? Math.max(S.duckT, S.duckWas) : Math.max(S.ollieT, S.ollieWas), oth = Math.max(o1, o2);
    if (T - own >= 0 && T - own <= Y.early && own >= oth) return 'early';
    if (T - oth >= -0.05 && T - oth <= Y.wrong) return 'wrong';
    if (T - own >= 0 && T - own <= Y.early) return 'early';
    return '';
  }
  function onGuard(E, early) {
    const G = CFG.guard, dmg = Math.max(1, Math.round(CFG.dmg.slash * E.def.dmgMul * (1 - CFG.mercy.dmg * Math.min(CFG.mercy.max, S.retries)) * S.LV.dmg * G.dmg));
    S.hp = Math.max(1, S.hp - dmg); S.st.guard++; S.st.dmg += dmg; S.tapWas = S.tapT; S.tapT = -9; S.prevTapT = -9; S.guardT = S.t; S.lockUntil = S.t + G.lock; S.lockKind = 'tap'; S.slashPending = false;
    if (S.hold) S.hold = false;
    emit('guard', { dmg, early: +early.toFixed(3), hp: S.hp }); emit('miss', { why: 'early', attack: 'slash', guard: true, off: -early }); sfx('guard', E.side * 0.3); momAdd(G.mom);
    if (!S.headless) { clashPoint(v1); vUp.set(-E.side * 0.6, 0.5, 0.2); fxc('spark', v1, vUp, CFG.color.ice, 5); gx('shake', 0.06, 0.12); rg('kick', -E.side * 0.07, 0.01, 0.06); anim('hero', 'block', 0.34, E.side); }
    nextStepOrIdle(E, true);
  }
  function addPosture(E, v) { E.posture = Math.min(S.tutor && E.n < SCRIPT.length ? CFG.tutor.keepPost : 1, E.posture + v * E.def.postMul); E.lastGain = S.t; }   // 教えの台本のあいだは崩さない（全部の動詞を教えてから、とどめ）
  function teachDone(a) { if (S.tutor) S.taught[a] = 1; if (S.hold) S.hold = false; }
  function onParry(E, perfect) {
    const last = E.pi + 1 >= E.pat.length, stag = perfect || last, F = CFG.feel;
    const near = !perfect && (S.tapT - E.atk.impactAt) > CFG.win.parryLate - MOM.nearWin;   // 紙一重：窓の最後の 40ms
    S.tapT = -9; S.tapWas = -9; S.st.parry++; if (perfect) { S.st.perfect++; S.perfects++; }
    comboUp(); addScore(perfect ? CFG.score.perfect : CFG.score.parry); addPosture(E, perfect ? CFG.posture.perfect : CFG.posture.parry);
    S.prevTapT = -9; teachDone('slash'); mark(S.ms.mk.parry1 == null ? 'parry1' : 'parry2');
    stop(perfect ? 'perfect' : 'parry'); if (near) S.hs += JU.hs.near;
    emit('parry', { perfect, attack: 'slash', near }); juice(perfect ? 'perfect' : 'parry'); if (near) juice('nearmiss');
    momAdd((perfect ? MOM.perfect : MOM.parry) + (near ? MOM.near : 0));
    sfx(perfect ? 'perfect' : 'parry', E.side * 0.4);
    if (!S.headless) {
      clashPoint(v1); vUp.set(-E.side * 0.4, 1, 0.3);
      if (!fxc('impactBurst', v1, CFG.color.white)) { fxc('spark', v1, vUp, CFG.color.white, perfect ? 18 : 10); fxc('ring', v1, CFG.color.white, perfect ? 1.8 : 1.1); }
      else fxc('spark', v1, vUp, CFG.color.white, perfect ? 12 : 6);   // 弾きの火花は白だけ（黄は斬れたときだけ）
      impact(perfect ? 'invert' : 'white', perfect ? 2 : 1);   /* 白い全画面は1コマ（2コマ目から相手の遅れ＝差の印が見える。docs/70 §6-2-5） */ rg('punch', perfect ? -9 : -5, perfect ? 0.3 : 0.18); gx('shake', perfect ? 0.12 : 0.07, perfect ? 0.22 : 0.15);
      if (perfect) { rig('parry', true); S.camBackAt = S.now + F.camBack + JU.hs.perfect; gx('speedLines', 1); S.linesOff = S.now + 0.45; cutin('perfect'); }
      anim('hero', 'parry', 0.42, E.side);
    }
    if (E.posture >= 1) { doBreak(E, 'parry'); return; }
    const ctr = E.atk.counter;   // 返しを弾いた：一太刀ぶんの差（一拍なら普通の弾きの差）。返しの返しは来ない
    openGap(E, 'stagger', ctr ? (perfect ? CFG.stagger.parry : CFG.stagger.mid) : perfect ? CFG.stagger.perfect : last ? CFG.stagger.parry : CFG.stagger.mid, ctr || !stag, perfect ? 'perfect' : 'parry');   // 守りの成功では必ず差が開く。連撃の途中は短く（一太刀ぶん）、閉じたら連撃の続きが来る
  }
  function onEvade(E, a) {
    const last = E.pi + 1 >= E.pat.length;
    S.st.evade++; comboUp(); addScore(CFG.score.evade); addPosture(E, CFG.posture.evade); teachDone(a);
    const near = (E.atk.impactAt - (a === 'thrust' ? S.duckT : S.ollieT)) <= MOM.nearWin;   // 紙一重：着弾の直前 40ms に動いた
    if (a === 'thrust') { S.duckT = -9; S.duckWas = -9; } else { S.ollieT = -9; S.ollieWas = -9; }
    emit('dodge', { attack: a, near }); sfx('dodge', E.side * 0.4);   // 成功の音（動きの whoosh は入力の瞬間に鳴っている）
    stop('evade'); if (near) S.hs += JU.hs.near; juice('dodge'); if (near) juice('nearmiss'); momAdd(MOM.evade + (near ? MOM.near : 0));
    if (!S.headless) { clashPoint(v1); if (a === 'sweep') v1.y = 0.25; vUp.set(-E.side, 0.2, 0); fxc('slashArc', v1.clone().add(vUp.clone().multiplyScalar(-0.7)), v1.clone().add(vUp.clone().multiplyScalar(0.5)), CFG.color.white); gx('speedLines', 0.6); S.linesOff = S.now + 0.25; }
    if (E.posture >= 1) { doBreak(E, 'evade'); return; }
    openGap(E, 'open', last ? CFG.stagger.open : CFG.stagger.mid, !last, 'evade');
  }
  function onDodge(E, a) {
    const near = (E.atk.impactAt - S.dodgeT) <= MOM.nearWin; if (E.atk.id !== S.ms.lastAtk) { S.ms.lastAtk = E.atk.id; S.ms.atk[S.tier]++; }
    S.st.dodge++; emit('dodge', { attack: a, away: true, near }); sfx('whoosh', E.side * 0.4, 0.6); juice('dodge'); if (near) juice('nearmiss'); momAdd(MOM.dodge + (near ? MOM.near : 0));
    if (S.hold) S.hold = false;
    nextStepOrIdle(E, true);
  }
  function openGap(E, st, dur, mid, by) {
    const gd = E.def.gapDur; if (gd && !mid) dur *= gd[Math.min(E.phase, gd.length) - 1]; if (!mid) dur *= S.LV.gap; if (S.tutor && !S.taught.cut) dur *= CFG.tutor.gapMul;
    setSt(E, st, dur); S.chain = 0; E.chain = false; E.mid = !!mid; if (mid) S.st.midGap++;
    const G = CFG.greed; E.warnAt = (!mid && greedOn() && dur >= G.minGap) ? S.t + dur - Math.min(G.warn, dur * G.warnK) : -1; E.warned = false; E.gapBy = by || ''; E.deep = by === 'evade' ? 1 : 0; S.cutHoldT = 0;   // 立ち直りの予兆の始まり（選ぶ危険）／抜けの後の一太刀は深手
    if (!mid) { if (by === 'perfect') S.st.perfGaps++; else if (by === 'parry') S.st.parGaps++; }
    anim('enemy', 'stagger', dur); emit('stagger', { dur, kind: st, mid: !!mid, by: by || '', warn: E.warnAt > 0 ? +(E.stEnd - E.warnAt).toFixed(3) : 0 });
    slowStart(by === 'evade' ? 'evade' : by === 'perfect' ? 'perfect' : 'parry', dur, !!mid);
    opt(R.hero, 'setEdge', true);
    if (S.tutor && !S.taught.cut) { banner(screenSideLive() > 0 ? CFG.text.cutR : CFG.text.cutL, 'prompt'); }
  }
  function greedOn() { return S.stage > 1 || S.duel >= CFG.greed.fromDuel || S.plays >= 1; }   // 教えの一戦に勝った後の「もう一度」からは、欲張りの予兆と返しを入れる（docs/76 の1、docs/75 §11）
  // 欲張りへの返し：立ち直りざまの横斬り（予兆は短いが tellMin 以上＝実時間の窓は変えない）
  function beginCounter(E) {
    E.mid = false; E.chain = false; E.warnAt = -1; E.ctrPend = false; E.pat = COUNTER; E.pi = 0; E.atk.brake = false; S.st.counter++; opt(R.hero, 'setEdge', false);
    beginTell(E, 'slash', CFG.greed.tell, ''); E.atk.counter = true;
    emit('enemy:counter', { dur: E.atk.dur }); sfx('counter', E.side * 0.5);
    if (!S.headless) { clashPoint(v1); vUp.set(-E.side * 0.6, 0.9, 0.2); fxc('spark', v1, vUp, CFG.color.ice, 6); rg('kick', -E.side * 0.05, 0.01, 0.05); }
  }
  function screenSideLive() { return S.headless ? (S.E ? S.E.side : 1) : screenSide(); }
  // UI への合図（docs/75 §11）：失敗の札に「どれだけ早かったか」「何をしていたか」を渡す（判定には使わない）
  const ownT = (a) => (a === 'slash' ? Math.max(S.tapT, S.tapWas) : a === 'thrust' ? Math.max(S.duckT, S.duckWas) : Math.max(S.ollieT, S.ollieWas));
  const didOther = (a) => { const t = { tap: Math.max(S.tapT, S.tapWas), down: Math.max(S.duckT, S.duckWas), up: Math.max(S.ollieT, S.ollieWas) }; delete t[ANSWER[a]]; return Object.keys(t).sort((x, y) => t[y] - t[x])[0]; };
  function onHit(E, a, why) {
    const T0 = E.atk.impactAt, ctr = E.atk.counter, dmg = Math.round(CFG.dmg[a] * E.def.dmgMul * (1 - CFG.mercy.dmg * Math.min(CFG.mercy.max, S.retries)) * S.LV.dmg * (ctr ? CFG.greed.dmg : 1));
    if (ctr) S.st.counterHit++; S.hp = Math.max(0, S.hp - dmg); S.st.hit++; S.st.dmg += dmg; S.combo = 0; S.invulnUntil = S.t + CFG.hero.invuln; S.lockUntil = S.t + CFG.hero.hurtLock; S.lockKind = 'hurt'; S.buf.on = false; S.slashPending = false;
    if (S.hold) S.hold = false;
    S.ms.hit[S.tier]++; stop('hurt', 0, 0); emit('playerHit', { dmg, attack: a, hp: S.hp, why: why || '', greed: !!ctr }); sfx('hurt', 0); juice('hurt'); momHurt();
    if (why) { emit('miss', { why, attack: a, off: why === 'early' ? +(ownT(a) - T0).toFixed(3) : 0, did: why === 'wrong' ? didOther(a) : '', greed: !!ctr }); sfx(why === 'early' ? 'miss_early' : 'miss_wrong', 0); S.lateA = ''; } else { S.lateA = a; S.lateAt = S.now; S.lateCtr = !!ctr; S.lateUntil = S.now + CFG.why.late; }
    if (!S.headless) {
      gx('shake', 0.16, 0.28); rg('kick', -E.side * 0.14, 0.03, 0.1); impact('ink', 2); if (flashK() > 0) gx('flash', '#4d4fa8', 0.14 * flashK()); opt(R.hero, 'flash', true); S.flashOff = S.now + 0.12;
      if (R.hero) { clashPoint(v1); vUp.set(-E.side, 0.6, 0); fxc('spark', v1, vUp, CFG.color.bruise, 8); }   // 斬られた：藍（白は自分が弾いたときだけ）
      anim('hero', S.hp > 0 ? 'hurt' : 'fall', S.hp > 0 ? 0.32 : 1.2); opt(R.hero, 'setExpression', 'hurt'); S.exprOff = S.hp > 0 ? S.now + 0.5 : 0;
    }
    S.lastHitBy = a; S.missBy[a]++;
    if (S.hp > 0 && ((S.tutor && !S.taught[a]) || S.missBy[a] >= 2)) { S.missBy[a] = 0; banner(a === 'slash' ? CFG.text.tap : a === 'thrust' ? CFG.text.duck : CFG.text.hop, 'prompt'); }
    if (S.hp <= 0) { setSt(E, 'idle', 99); setMode('dying'); emit('gameover', {}); mood('lose'); if (!S.headless) R.state.phase = 'over'; return; }
    E.chain = false; const g = E.def.gap; setSt(E, 'idle', Math.max(0.95, lerp(g[0], g[1], S.rng()) * 0.8));
  }
  function doBreak(E, by) {
    E.posture = 1; E.mid = false; setSt(E, 'break', CFG.breakWindow); S.st.breaks++; S.hold = false; S.finHintAt = S.now + 0.22; S.finHint2At = S.now + 1.55; S.buf.on = false;
    mark('break'); stop('brk'); emit('break', {}); sfx('break', E.side * 0.3); juice('break'); momAdd(MOM.brk);
    anim('enemy', 'break', CFG.breakWindow, undefined, true); impact(by === 'parry' || by === 'evade' ? 'white' : 'yellow', 2); gx('shake', 0.1, 0.2);   // 黄は斬って崩したときだけ
    opt(R.hero, 'setEdge', true);
  }
  function enemyAI(E) {
    const k = E.atk;
    if (E.ctrPend) { if (E.st === 'break' || E.st === 'down' || S.mode !== 'fight') E.ctrPend = false; else if (S.hs <= 0 && S.hsOut >= CFG.slow.hsRamp) { E.ctrPend = false; beginCounter(E); } else return; }
    switch (E.st) {
      case 'idle': if (S.t >= E.stEnd && S.t >= S.lockUntil && S.t >= S.graceUntil) { E.pat = pickPattern(E); E.pi = 0; E.n++; beginStep(E); } break;
      case 'recover': if (S.t >= E.stEnd && S.t >= S.graceUntil) { if (E.chain) beginStep(E); else nextStepOrIdle(E, false); } break;
      case 'tell':
        if (k.feintAt > 0 && S.t >= k.feintAt) { beginTell(E, k.feintTo, tellBase(E) * CFG.feint.follow, ''); break; }
        if (!k.glint && k.feintAt < 0 && S.t >= k.impactAt - CFG.glintLead) { k.glint = true; emit('enemy:glint', { attack: k.a, lead: k.impactAt - S.t }); sfx('glint', E.side * 0.5); opt(R.enemy, 'glint', 0.1); }   // 「いつ」の印：着弾の 0.17 秒前に、印が白く光る
        if (S.t >= k.tellEnd) { setSt(E, 'strike', CFG.strikeLead); anim('enemy', 'strike_' + k.a, CFG.strikeAnim); emit('enemy:strike', { attack: k.a }); }
        break;
      case 'strike':
        if (S.tutor && !S.hold && !k.wait && !S.taught[k.a] && S.holds[k.a] < CFG.tutor.maxHolds && S.t >= k.impactAt - CFG.tutor.holdLead) {
          k.wait = true;
          if (!answerOK(k.a, k.impactAt)) { S.hold = true; S.holdA = k.a; S.holdT0 = S.now; S.holds[k.a]++; S.holdBanAt = 0; }
        }
        if (S.hold && S.now - S.holdT0 > CFG.tutor.holdMax) S.hold = false;
        if (S.hold && S.now >= S.holdBanAt) { S.holdBanAt = S.now + 1.5; banner(k.a === 'slash' ? CFG.text.tap : k.a === 'thrust' ? CFG.text.duck : CFG.text.hop, 'prompt'); }   // 止めているあいだ、促しを出し続ける
        if (S.t >= k.impactAt) resolveAttack(E);
        break;
      case 'stagger': case 'open':
        S.cutHold = S.tutor && !S.taught.cut && S.cutHoldT < CFG.tutor.cutHoldMax; if (S.cutHold) { S.cutHoldT += S.dtg; E.stEnd += S.dtg; E.stDur += S.dtg; }   // 最初の「斬れ！」：斬るまで差を止めて待つ（相手は遅いまま）
        if (E.warnAt > 0 && !E.warned && S.t >= E.warnAt) { E.warned = true; S.st.warns++; emit('enemy:rally', { left: +(E.stEnd - S.t).toFixed(3) }); sfx('rally', E.side * 0.5); opt(R.enemy, 'glint', E.stEnd - S.t); anim('enemy', 'ready', E.stEnd - S.t + 0.15); }   // 立ち直りの予兆：相手が体勢を戻しはじめる（目と刃が光る・刃の通り道が珊瑚色に）
        if (S.t >= E.stEnd) { opt(R.hero, 'setEdge', false); anim('enemy', 'ride', 1, undefined, true);
          if (E.mid && E.pi + 1 < E.pat.length) { E.mid = false; E.pi++; E.chain = true; setSt(E, 'recover', E.def.chainGap); }   // 連撃の途中の短い差が閉じた：続きの手へ
          else { E.mid = false; E.chain = false; setSt(E, 'recover', 0.45); } } break;
      case 'break':
        if (S.t >= E.stEnd) { S.st.finMiss++; E.posture = CFG.posture.breakReset; if (E.hp <= 0) E.hp = Math.round(E.maxHp * 0.12); E.lastGain = S.t; opt(R.hero, 'setEdge', false); anim('enemy', 'ride', 1, undefined, true); E.chain = false; setSt(E, 'recover', 0.6); }
        break;
      default: break;
    }
    // 体幹の回復：傷が深いほど遅い
    if (E.posture > 0 && E.posture < 1 && E.st !== 'break' && !gapOpen(E) && S.t - E.lastGain > CFG.posture.decayDelay) {
      const P = CFG.posture; E.posture = Math.max(0, E.posture - lerp(P.decayMin, P.decayMax, clamp(E.hp / E.maxHp, 0, 1)) * S.dtg);
    }
  }

  // ───────────────────────── 主人公の行動 ─────────────────────────
  // 捨てる入力にも必ず小さな返し（原理11、docs/76 の10）：判定は変えず、音と UI の小さな印だけ
  function nope(why) { if (S.headless) return; emit('nope', { why, want: S.hold ? ANSWER[S.holdA] : '', left: +Math.max(0, why === 'cd' ? CFG.win.dodgeCd - (S.t - S.dodgeT) : S.lockUntil - S.t).toFixed(2) }); sfx('ui_move', 0, 0.35); }
  function lockFor(kind, sec) { S.lockUntil = S.t + sec; S.lockKind = kind; }
  function doAction(type, dir, at) {
    const E = S.E, W = CFG.win, L = CFG.lock, side = E ? E.side : 1;
    const T = (at != null && at >= 0) ? clamp(at, S.t - W.backMax, S.t) : S.t;   // 指を置いた時刻（無ければ今）
    S.heroFree = true;   // スローの中で動いた：主人公だけ実時間へ戻る（相手は遅いまま＝速度差）
    if (type === 'tap') {
      S.tapSpam = (T - S.prevTapT) < W.spamGap; S.prevTapT = T; S.tapT = T; lockFor('tap', L.tap); if (S.tapSpam && !S.hold) momAdd(MOM.mash);   // 連打の弾きは勢いを削る
      if (!(ptr.pre && ptr.tapped && !S.headless)) anim('hero', 'parry', 0.42, side);   // もう構えていれば、やり直さない
      if (S.hold && S.holdA === 'slash') { S.tapSpam = false; S.hold = false; }
      return;
    }
    if (dir === 'up') { S.ollieT = T; lockFor('ollie', L.ollie); anim('hero', 'ollie', W.ollie); sfx('ollie', 0); S.landAt = S.t + W.ollie; if (S.hold && S.holdA === 'sweep') S.hold = false; return; }
    if (dir === 'down') { S.duckT = T; lockFor('duck', L.duck); anim('hero', 'duck', W.duck); sfx('whoosh', 0, 0.5); if (S.hold && S.holdA === 'thrust') S.hold = false; return; }
    if (dir === 'away') {
      if (E && E.st === 'break') { startFinisher(E); return; }   // 体幹が崩れているあいだは、横スワイプならどちら向きでもとどめ（向きの取り違えで好機を逃さない）
      if (S.t - S.dodgeT < W.dodgeCd) { nope('cd'); return; }
      S.dodgeT = T; lockFor('dodge', L.dodge); anim('hero', 'dodge', 0.45, -side); sfx('dodge', -side * 0.3); return;
    }
    if (dir === 'toward') {
      if (E && E.st === 'break') { startFinisher(E); return; }
      // 3連斬りの律動「短・短・溜め・長」：差が開いているあいだの 3発目だけ 80ms 溜める（溜めに入った斬りは、差が閉じても届く）
      const open = !!E && gapOpen(E), ci = open ? S.chain % 3 : 0, CH = CFG.chain;
      S.slashT = T; S.slashPending = true; S.slashAt = CH.hitAt[ci]; S.slashLatch = open && ci === 2; lockFor('slash', CH.lock[ci]); anim('hero', 'slash', ci === 2 ? 0.5 : 0.42, side); sfx('slash', side * 0.3);
      if (S.slashLatch) emit('charge', { dur: S.slashAt, n: S.chain + 1 });
    }
  }
  function resolveSlash(E) {
    S.slashPending = false; const latch = S.slashLatch && E.st !== 'break' && E.st !== 'tell' && E.st !== 'strike'; S.slashLatch = false;
    if (gapOpen(E) || latch) {
      const P = CFG.posture, sm = E.def.slashMul ? E.def.slashMul[Math.min(E.phase, E.def.slashMul.length) - 1] : 1;
      const deep = E.deep > 0, greedy = E.warnAt > 0 && S.slashT >= E.warnAt; E.deep = 0; if (deep) S.st.deep++; if (greedy) S.st.greedy++; if (E.gapBy === 'perfect') S.st.perfGapHits++; else if (E.gapBy === 'parry') S.st.parGapHits++;   // 深手＝抜けの後の最初の一太刀／欲張り＝立ち直りの予兆の中で振った
      addPosture(E, P.slash * (1 + P.chain * Math.min(S.chain, 3)) * sm * (deep ? CFG.deep.post : 1)); S.chain++; E.hp = Math.max(0, E.hp - CFG.slashDmg * sm * (deep ? CFG.deep.dmg : 1));
      if (S.tutor && E.n < SCRIPT.length) { E.hp = Math.max(E.hp, Math.round(E.maxHp * CFG.tutor.keepHp)); E.posture = Math.min(E.posture, CFG.tutor.keepPost); }   // 台本のあいだは倒さない（動詞を全部教えてから、とどめ）
      S.st.slashHit++; if (S.chain === 1) mark(S.ms.mk.cut1 == null ? 'cut1' : 'cut2'); comboUp(); addScore(CFG.score.slash); if (S.tutor && !S.taught.cut) { S.taught.cut = 1; S.cutHold = false; E.stEnd = Math.min(E.stEnd, S.t + 0.9); banner(CFG.text.rule, 'rule'); }   // 最初の一太刀が入ったら、延ばしていた差をふつうの長さへ戻す
      const n = S.chain, ci = (n - 1) % 3;   // n＝この差での何発目か。3発目（ci=2）が「長」
      if (n < 2) stop('slash'); else stop('chain', ci, ci === 2 ? JU.over.chain : null);
      emit('slash', { hit: true, n, charged: ci === 2, deep, greedy }); sfx('hit', E.side * 0.4); if (deep) { sfx('deep', E.side * 0.4); impact('ink', 1); } juice(n < 2 ? 'slash' : 'chain', ci); momAdd(n < 2 ? MOM.slash : MOM.slash + MOM.chainStep * Math.min(n, 3));
      if (ci === 2) impact('ink', 1);
      if (!S.headless) {
        clashPoint(v1); v1.x += E.side * 0.35; vUp.set(E.side * 0.5, 0.8, 0);
        fxc('spark', v1, vUp, CFG.color.yellow, ci === 2 ? 14 : 7); gx('shake', ci === 2 ? 0.1 : 0.05, ci === 2 ? 0.16 : 0.1); rg('punch', ci === 2 ? -6 : -3, ci === 2 ? 0.2 : 0.12); opt(R.enemy, 'flash', true); S.eFlashOff = S.now + 0.07;
      }
      if (E.posture >= 1 || E.hp <= 0) doBreak(E, 'slash');
      else if (greedy) E.ctrPend = true;   // 欲張った：入った太刀の見返りは取れたが、相手は立ち直りざまに返す（斬りの止めが明けてから。止めの中で予兆を始めると、予兆が実時間で伸び縮みする）
    } else {
      // 速度差なし：刃は立たない。火花だけ
      addPosture(E, CFG.posture.blocked); S.st.slashBlocked++; S.lockUntil = Math.max(S.lockUntil, S.slashT + CFG.lock.slashBlocked);
      const busy = E.st === 'tell' || E.st === 'strike';   // 相手が技の途中なら、受けの姿勢は取らせない（予兆を消さない）
      emit('slash', { hit: false, guard: !busy }); sfx('blocked', E.side * 0.4); momAdd(MOM.whiff);
      if (!S.headless) { clashPoint(v1); v1.x += E.side * 0.25; vUp.set(-E.side * 0.8, 0.5, 0.3); fxc('spark', v1, vUp, CFG.color.ice, 8); gx('shake', 0.05, 0.1); rg('kick', -E.side * 0.05, 0, 0.05);
        if (!busy) anim('enemy', 'block', 0.34, -E.side); anim('hero', 'recoil', 0.36, E.side);   // 相手が刃を立てて受ける／主人公は小さくのけぞる
        if (E.def.sync && S.now > (S.syncHintAt || 0)) { S.syncHintAt = S.now + 6; banner(CFG.text.sync, 'info'); } }
      if (E.posture >= 1) doBreak(E, 'slash');
    }
  }
  function handleInput(type, dir, at) {
    emit('input', { type, dir });
    if (S.lateA) { if (S.now > S.lateUntil) S.lateA = ''; else if ((type === 'tap' ? 'tap' : dir) === ANSWER[S.lateA]) { emit('miss', { why: 'late', attack: S.lateA, off: +(CFG.win[S.lateA === 'slash' ? 'parryLate' : 'evadeLate'] + S.now - S.lateAt).toFixed(3), greed: !!S.lateCtr }); sfx('miss_late', 0); S.lateA = ''; } }   // 被弾の直後に正しい操作が来た＝遅かった
    if (S.mode !== 'fight' || !S.E) return;
    if (S.hold) { if ((type === 'tap' ? 'tap' : dir) !== ANSWER[S.holdA]) { nope('hold'); return; } S.hs = 0; doAction(type, dir); return; }   // 教えの止め：正解だけを受ける（時間がほぼ止まっているので硬直は掛けない）
    if (S.hs > 0) { S.buf.on = true; S.buf.type = type; S.buf.dir = dir; S.buf.at = S.now; return; }
    if (S.t < S.lockUntil) {
      const cancel = type === 'tap' && (S.lockKind === 'slash' || S.lockKind === 'tap');   // 弾きは斬りの硬直を切れる（欲張りの罰を重くしすぎない）
      if (!cancel) { if (S.lockUntil - S.t <= CFG.buffer || S.lockKind === 'hurt' || (S.lockKind === 'slash' && dir === 'toward' && S.lockUntil - S.t <= CFG.chain.buffer)) { S.buf.on = true; S.buf.type = type; S.buf.dir = dir; S.buf.at = S.now; } else nope('lock'); return; }
    }
    doAction(type, dir, at);
  }
  function pumpBuffer() {
    if (!S.buf.on || S.hs > 0 || S.t < S.lockUntil) return;
    S.buf.on = false; if (S.now - S.buf.at > CFG.buffer + 0.35) return;
    if (S.mode === 'fight') doAction(S.buf.type, S.buf.dir);
  }

  // ───────────────────────── とどめ ─────────────────────────
  function startFinisher(E) {
    const F = CFG.fin;
    S.finKill = E.phase >= E.phases; S.finStep = 0; S.finShot = 0; S.finInkAt = 0; setMode('fin'); setSt(E, 'down', 99); S.hold = false; S.buf.on = false; S.slashPending = false;
    S.finResume = F.wind + F.still + F.slow;
    mark('fin'); S.taught.fin = 1; comboUp(); addScore(CFG.score.finisher);
    emit('finisher', { kill: S.finKill, slashAt: F.wind, stillEnd: F.wind + F.still, resumeAt: S.finResume }); sfx('finisher', 0); cutin('finisher');
    S.finRig = !shot(F.shots[0].name, { kill: S.finKill }); if (S.finRig) rig('finisher', true); S.finShot = 1;   // あおりへカット（CAM のショットがあればそちら）
    gx('speedLines', 1); S.linesOff = S.now + S.finResume;
    anim('hero', 'finisher', 0.9, E.side); opt(R.hero, 'setEdge', false);
  }
  function updFinisher(E) {
    const F = CFG.fin, tf = S.now - S.modeT, tS = F.wind + F.still, tR = S.finResume;
    S.slow = tf < F.cut ? 1 : tf < F.wind ? F.windScale : tf < tS ? 0 : tf < tR ? F.slowScale : lerp(F.slowScale, 1, clamp((tf - tR) / F.ramp, 0, 1));
    while (!S.finRig && S.finShot < F.shots.length && tf >= F.shots[S.finShot].at) { shot(F.shots[S.finShot].name, { kill: S.finKill }); S.finShot++; }
    if (S.finStep === 0 && tf >= F.wind) {   // 斬り：白1コマ → 墨のシルエット2コマ（閃光は1回）→ 止め絵（ほぼ無音）
      S.finStep = 1; sfx('hit', E.side * 0.3); impact('white', 1); S.finInkAt = S.now + 0.03; gx('shake', 0.2, 0.35);
      if (!S.headless) {
        const h = R.hero; if (h && h.anim === 'finisher' && isF(h, 'update')) { const hold = R.time.hold || 1 / 12, need = (Math.ceil(F.slashPose * h.animDur / hold) + 0.05) * hold - h.animT; if (need > 0) { try { h.update(need); } catch (e) { /* */ } } }   // 止め絵が「斬った姿勢」になるよう、主人公の動きだけ先へ送る
        clashPoint(v1); v1.x += E.side * 0.4; vUp.set(E.side, 0.6, 0); fxc('spark', v1, vUp, CFG.color.yellow, 22); fxc('ring', v1, CFG.color.yellow, 2.2);
      }
      anim('enemy', S.finKill ? 'down' : 'break', S.finKill ? 1.4 : 1.2);
      S.ms.hs += F.still; emit('finisher:slash', { kill: S.finKill, still: F.still }); juice('finisher'); opt(R.audio, 'duck', F.still, 0.08);
    }
    if (S.finInkAt && S.now >= S.finInkAt) { S.finInkAt = 0; impact('ink', 2); }
    if (S.finStep === 1 && tf >= tS) {      // 0.3倍速：黄線に沿って板が割れる。長さを伸縮して、復帰を小節（拍）の頭へ合わせる
      S.finStep = 2; S.finSync = ''; const d = toBarLine(F.slow - F.slowFlex, F.slow + F.slowFlex); S.finResume = tS + (d > 0 ? d : F.slow); S.linesOff = S.now + (S.finResume - tS);
      opt(R.hero, 'setExpression', 'calm'); emit('finisher:slow', { kill: S.finKill, dur: S.finResume - tS, sync: S.finSync });
    }
    if (S.finStep === 2 && tf >= S.finResume) {   // 復帰：全層が戻る頭で昇段の「ドン」＋過速
      S.finStep = 3; if (S.finKill) { emit('enemy:down', {}); sfx('clear', 0, 0.8); } if (S.finRig) rig('duel', false, 4);
      emit('finisher:resume', { kill: S.finKill }); overSpeed(F.over, F.overT);
      if (S.tier < 4) tierSet(S.tier + 1, true); else { S.mom = 100; S.momIdle = 0; }   // とどめ＝即1段上げ
    }
    if (S.finStep === 3 && tf >= S.finResume + F.after) {
      S.slow = 1;
      if (S.finKill) { setMode('down'); anim('hero', 'win', 1.2); if (S.duel + 1 >= CFG.rounds.length) opt(R.hero, 'setExpression', 'triumphant'); }
      else { E.phase++; E.hp = E.maxHp; E.posture = 0; S.phaseSwitched = false; if (S.retries > 0 && CFG.mercy.phaseHeal) S.hp = Math.min(CFG.hero.hp, S.hp + CFG.mercy.phaseHeal * Math.min(CFG.mercy.max, S.retries)); /* 負けが続いた人だけ、形の変わり目で少し立て直す（画面には出さない） */ setSt(E, 'switch', CFG.flow.phase); setMode('phase'); banner(CFG.text.phase2, 'info'); ui('cutin', 'boss'); sfx('tell', 0); emit('enemy:phase', { phase: E.phase }); }
    }
  }

  // ───────────────────────── 進行 ─────────────────────────
  function beginDuel(i) {
    const rd = CFG.rounds[i % CFG.rounds.length], E = mkEnemy(rd.kind);
    S.duel = i; S.E = E; E.from = rd.from; E.ph = S.rng() * 6.28; E.z = rd.from === 'ahead' ? -11 : 8;
    if (i !== S.lastDuel) {   // 新しい相手：段を1つ下げて持ち越す（勝ち上がった勢いは最低 carryMin から）。一戦目は鈍から
      S.lastDuel = i; S.retries = 0; const pt = S.tier; S.tier = i === 0 ? 0 : clamp(S.tier - 1, MOM.carryMin, 4); S.mom = i === 0 ? 0 : Math.max(MOM.upTo, Math.min(S.mom, 60)); S.tierAtDuel = S.tier; if (S.tier !== pt) emit('tier', { value: S.tier, prev: pt, up: false, carry: true });
    } else {                  // やり直し：倒れたときの段（入場時の段まで）。2連敗からは rescueTier から（遅いままで詰まらせない。予兆を延ばす mercy とは別の軸）
      const pt = S.tier; S.tier = clamp(Math.min(S.tier, S.tierAtDuel), S.retries >= MOM.rescueAt ? MOM.rescueTier : 0, 4); S.mom = MOM.upTo; if (S.tier !== pt) emit('tier', { value: S.tier, prev: pt, up: false, carry: true });
    }
    S.momIdle = 0; S.noDropUntil = -9; S.graceUntil = 0; S.ovT = 0; S.ovNext = 0; S.slashLatch = false; S.finInkAt = 0; if (S.tier === 4) S.ms.top[i] = 1;
    S.scoreAtDuel = S.score; S.timeAtDuel = S.time; S.perfAtDuel = S.perfects; S.hpAtDuel = S.hp;
    S.tutor = (S.stage === 1 && i === 0 && S.plays === 0 && !(S.taught.slash && S.taught.thrust && S.taught.sweep));   // 教えは最初の一戦だけ（勝った後は本番。救済の促しは残る）
    S.tapT = S.duckT = S.ollieT = S.slashT = -9; S.dodgeT = -9; S.slashPending = false; S.lockUntil = 0; S.invulnUntil = 0; S.buf.on = false; S.hold = false; S.hs = 0; S.slow = 1; S.combo = 0; S.resultShown = false;
    S.bot.seen = -1; S.bot.planOn = false; S.bot.stSeen = -1; S.bot.finAt = -1;
    S.boost = 0; S.hsOut = 9; S.slowLeft = 0; S.slowOut = 9; S.slowK = 1; S.duo = 1; S.duoH = 1; S.heroFree = false; S.guardT = -9; S.lateA = ''; S.tapWas = S.duckWas = S.ollieWas = -9; S.landAt = 0; S.finHintAt = 0; S.finHint2At = 0; S.camBackAt = 0; S.chain = 0; S.lockKind = ''; S.missBy.slash = S.missBy.thrust = S.missBy.sweep = 0; S.lastHitBy = '';
    S.wx = CFG.mercy.win * clamp(S.retries - 1, 0, 2) + S.LV.pre;
    if (!S.headless) { gx('speedLines', 0); S.linesOff = 0; opt(R.hero, 'setEdge', false); opt(R.hero, 'flash', false); S.flashOff = 0; }
    S.enterDur = S.retries > 0 ? CFG.flow.enterRetry : i === 0 ? CFG.flow.enter : rd.kind === 'boss' ? CFG.flow.enterBoss : CFG.flow.enterNext; setMode('enter'); S.enterCam = false; S.bossShot = false;
    if (!S.headless) {
      R.state.phase = 'intro'; attachEnemy(rd.kind, E);
      if (isF(R.world, 'setTheme')) { try { R.world.setTheme(rd.theme); } catch (e) { /* */ } }
      rig(i === 0 ? 'open' : 'intro', i === 0);
      if (rd.kind === 'boss' && S.retries === 0) { S.bossShot = shot('boss_entrance', { dur: S.enterDur }); juice('bossentry'); }   // 無風の登場：CAM の3カット（板と車輪→後ろの望遠→名札）。敵の入りは visuals の enter で、カットに映る順へ合わせる   // 開幕：一人で滑る低い広角のカットから、敵が入って並走の構図へ（enter の 45% で 'duel' へ寄る） mood(rd.kind === 'boss' ? 'boss' : 'duel');
      ui('banner', S.plays >= 1 ? rd.title + '　本番' : rd.title, 'round'); if (rd.kind === 'boss') cutin('boss');
      opt(R.hero, 'setFacing', E.side); opt(R.hero, 'setExpression', null); S.exprOff = 0; anim('hero', 'ready', 0.7);   // 抜刀（鞘から）
    }
    emit('duel:start', { kind: E.kind, name: E.name, side: E.side, n: i, title: rd.title });
  }
  function attachEnemy(kind, E) {
    const G = R.gfx; if (!G || !G.scene || !R.char) return;
    if (R.enemy && R.enemy.root) R.enemy.root.visible = false;
    let r = pool[kind];
    if (!r && isF(R.char, 'createEnemy')) { try { r = pool[kind] = R.char.createEnemy(kind); G.scene.add(r.root); } catch (e) { console.error('[combat] createEnemy', e); } }
    R.enemy = r || null; if (!r) return;
    r.root.visible = true; opt(r, 'syncTo', E.def.sync ? R.hero : null); opt(r, 'setFacing', -E.side); opt(r, 'flash', false); r.root.position.set(E.x, 0, E.z); r.root.rotation.set(0, 0, 0);
    anim('enemy', 'ride', 1, undefined, true);
  }
  const pool = {};
  // 次の相手を先に作っておく（性能）：勝負がついた帯のあいだ（duel:clear）に生成し、地面のはるか下で数コマだけ描かせる＝シェーダの翻訳・頂点・絵の GPU への転送を、画面転換の瞬間から外す
  let warm = null;
  Cm.prewarm = (kind) => {
    const G = R.gfx; if (pool[kind] || S !== live || live.headless || !G || !G.scene || !R.char || !isF(R.char, 'createEnemy')) return;
    try { const r = pool[kind] = R.char.createEnemy(kind), fc = []; r.root.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; fc.push(o); } }); r.root.position.set(0, -5000, 0); G.scene.add(r.root); warm = { r, fc, n: 3, hid: null }; const old = R.enemy; if (old && old !== r && old.root && old.root.visible && live.E && live.E.st === 'down') { old.root.visible = false; warm.hid = old; } } catch (e) { console.error('[combat] prewarm', e); }   // 描画回数145以下（docs/66）：先作りの数コマは、倒れて遠ざかる前の相手を描かない
  };
  const warmTick = () => { if (!warm || --warm.n > 0) return; warm.fc.forEach((o) => { o.frustumCulled = true; }); if (R.enemy !== warm.r) warm.r.root.visible = false; if (warm.hid && R.enemy === warm.hid) warm.hid.root.visible = true; warm = null; };
  R.bus.on('duel:clear', (d) => { const rd = d && CFG.rounds[d.n + 1]; if (rd) Cm.prewarm(rd.kind); });
  function ensureHero() {
    const G = R.gfx; if (!G || !G.scene || !R.char) return;
    if (!R.hero && isF(R.char, 'createHero')) { try { R.hero = R.char.createHero(); G.scene.add(R.hero.root); } catch (e) { console.error('[combat] createHero', e); } }
    if (R.hero) { R.hero.root.visible = true; R.hero.root.position.set(0, 0, 0); opt(R.hero, 'flash', false); if (G.trail && isF(G.trail, 'setTarget') && !G.trail._combatSet) { try { G.trail.setTarget((out) => R.hero.trailAnchor(out)); G.trail._combatSet = true; } catch (e) { /* */ } } }
    if (!v1 && window.THREE) { v1 = new THREE.Vector3(); v2 = new THREE.Vector3(); v3 = new THREE.Vector3(); vUp = new THREE.Vector3(); }
  }
  function rankOf() {
    const K = CFG.rank, hpS = 40 * clamp(S.hp / CFG.hero.hp, 0, 1) - 12 * S.deaths, pfS = 30 * clamp(S.perfects / Math.max(6, S.st.parry * 0.5), 0, 1), tS = 30 * clamp(2 - S.time / K.parTime, 0, 1);
    const p = hpS + pfS + tS; return p >= K.S ? 'S' : p >= K.A ? 'A' : p >= K.B ? 'B' : 'C';
  }
  function resultData(win) { const a = S.lastHitBy; return { win, rank: win ? rankOf() : '-', score: S.score, time: S.time, perfects: S.perfects, maxCombo: S.maxCombo, stage: S.stage, duel: S.duel, hp: S.hp, level: S.level, plays: S.plays, tutor: S.tutor, deaths: S.deaths, duels: CFG.rounds.length, name: S.E ? S.E.name : '', greedy: S.st.greedy, counterHit: S.st.counterHit, counter: S.st.counter, warns: S.st.warns, parries: S.st.parry, tip: win ? '' : a === 'slash' ? CFG.text.tipSlash : a === 'thrust' ? CFG.text.tipThrust : a === 'sweep' ? CFG.text.tipSweep : '' }; }
  const resCb = { onHard: () => { live.cmd = 'hard'; }, onRetry: () => { live.cmd = live.mode === 'clear' ? 'again' : 'retry'; }, onNext: () => { live.cmd = 'next'; }, onTitle: () => { live.cmd = 'title'; } };
  function showResult(win) { if (S.resultShown) return; S.resultShown = true; if (S.headless) return; R.state.rank = win ? rankOf() : '-'; ui('result', resultData(win), resCb); }
  function startStage(stage) {
    S.level = S.levelForce || (!S.headless && R.cfg && CFG.levels[R.cfg.level] ? R.cfg.level : S.level) || 'normal'; S.LV = CFG.levels[S.level] || CFG.levels.normal; if (!S.headless) R.state.level = S.level;
    S.stage = stage || 1; S.hp = CFG.hero.hp; S.score = 0; S.combo = 0; S.maxCombo = 0; S.perfects = 0; S.deaths = 0; S.time = 0; S.cmd = '';
    const st = S.st; for (const k in st) st[k] = 0;
    { const pt = S.tier; S.tier = 0; S.mom = 0; S.tierSpd = 1; S.tierAtDuel = 0; S.evAt = {}; S.gapOn = false; if (pt) emit('tier', { value: 0, prev: pt, up: false, carry: true }); }
    if (!S.headless) { ensureHero(); R.speedMul = 1; R.time.scale = 1; R.state.paused = false; S.paused = false; }
    beginDuel(0);
  }
  function retryDuel() { S.deaths++; S.retries++; S.hp = CFG.hero.hp; S.score = S.scoreAtDuel; S.time = S.timeAtDuel; S.perfects = S.perfAtDuel; if (!S.headless) { ensureHero(); anim('hero', 'ride', 1, undefined, true); } beginDuel(S.duel); }
  function runCmd() {
    const c = S.cmd; S.cmd = '';
    if (c === 'retry') retryDuel(); else if (c === 'again') startStage(S.stage); else if (c === 'hard') { S.levelForce = 'hard'; S.lastDuel = -1; startStage(1); } else if (c === 'next') {
      // 一面の結末：リザルト（ランク）を見せた後、「つぎへ」で結末のカードへ（ui.js が 'ending' を受けて出し、終わるとタイトルへ戻す）。ui に ending が無ければ次の周へ
      if (S.stage === 1 && !S.headless && isF(R.ui, 'ending') && CFG.flow.endingOnNext) { S.mode = 'ending'; emit('ending', { cards: ['止まれる者。', 'つづく。'] }); } else startStage(S.stage + 1);
    }
    else if (c === 'title') Cm.toTitle();
  }
  function updFlow(E) {
    const tm = S.now - S.modeT, FL = CFG.flow;
    switch (S.mode) {
      case 'enter':
        if (!S.enterCam && tm >= S.enterDur * (S.bossShot ? 0.94 : 0.45)) { S.enterCam = true; rig('duel', false, 5); }
        if (tm >= S.enterDur) { setMode('fight'); setSt(E, 'idle', S.retries > 0 ? FL.firstGapRetry : FL.firstGap); if (!S.headless) R.state.phase = 'duel'; }
        break;
      case 'fight':
        S.time += S.dtg; enemyAI(E);
        if (S.slashPending && S.t >= S.slashT + S.slashAt && S.mode === 'fight') resolveSlash(E);
        if (S.landAt > 0 && S.t >= S.landAt && (S.headless || !R.hero || R.hero.anim !== 'ollie' || S.t >= S.landAt + 1.2)) { S.landAt = 0;   /* スローで宙に長くいるあいだは、着地の音を待つ */ sfx('land', 0, 0.7); if (!S.headless && R.hero && isF(R.hero, 'trailAnchor')) fxc('dust', R.hero.trailAnchor(v1)); }
        if (S.taught.fin) S.finHintAt = S.finHint2At = 0;   // 促しは最初のとどめまで（原理22：2回目からは出さない）
        if (E.st === 'break' && S.finHintAt > 0 && S.now >= S.finHintAt) { S.finHintAt = 0; banner(screenSideLive() > 0 ? CFG.text.finR : CFG.text.finL, 'prompt'); }
        if (E.st === 'break' && S.finHint2At > 0 && S.now >= S.finHint2At) { S.finHint2At = 0; banner(screenSideLive() > 0 ? CFG.text.finR : CFG.text.finL, 'prompt'); sfx('tell', E.side * 0.3, 0.8); }   // 気づいていない人へ、もう一度
        S.slow = S.hold ? CFG.tutor.holdScale : 1;
        break;
      case 'fin': updFinisher(E); break;
      case 'phase':
        if (!S.phaseSwitched && tm >= FL.phase * 0.5) { S.phaseSwitched = true; if (E.def.switchSide) { E.side = -E.side; opt(R.enemy, 'setFacing', -E.side); opt(R.hero, 'setFacing', E.side); rig('duel', false, 4); } anim('enemy', 'ready', 0.8); }
        if (tm >= FL.phase) { setMode('fight'); setSt(E, 'idle', 0.6); }
        break;
      case 'down':
        if (tm >= FL.down) {
          S.hp = Math.min(CFG.hero.hp, S.hp + CFG.hero.healOnClear); addScore(Math.round(S.hp * CFG.score.clearHp)); emit('duel:clear', { n: S.duel }); juice('clear');
          if (S.duel + 1 >= CFG.rounds.length) { S.plays++; setMode('clear'); if (!S.headless) R.state.phase = 'clear'; mood('win'); emit('stage:clear', resultData(true)); showResult(true); }
          else { setMode('clearWait'); rig('run', false, 3); mood('run'); }
        }
        break;
      case 'clearWait':   // CLEAR のバナーを見せてから画面転換
        if (tm >= FL.clearWait) {
            setMode('wipe');
            if (S.headless || !isF(R.ui, 'wipe')) S.wipeGo = true;
            else { const tok = ++S.wipeTok; S.wipeGo = false; ui('wipe', 'duel', () => { if (live.mode === 'wipe' && live.wipeTok === tok) live.wipeGo = true; }); }
        }
        break;
      case 'wipe': if (S.wipeGo || tm >= FL.wipeGuard) { S.wipeGo = false; S.wipeTok++; beginDuel(S.duel + 1); } break;
      case 'dying': S.slow = 0.35; if (tm >= FL.dying) { S.slow = 1; setMode('over'); showResult(false); } break;
      default: break;
    }
  }

  // ───────────────────────── 試験用の自動操作（人間らしい反応） ─────────────────────────
  function botInject(type, dir) { handleInput(type, dir); }
  function botStep() {
    const B = S.bot, E = S.E; if (!B.on || !E || S.mode !== 'fight') return; const p = B.p, r = S.brng;
    if (p.random) { if (S.now >= B.nextAt) { B.nextAt = S.now + lerp(p.minGap, p.maxGap, r()); const q = (r() * 5) | 0; if (q === 0) botInject('tap', ''); else botInject('swipe', q === 1 ? 'up' : q === 2 ? 'down' : q === 3 ? 'toward' : 'away'); } return; }
    const k = E.atk;
    if ((E.st === 'tell' || E.st === 'strike') && k.id !== B.seen) {
      B.seen = k.id; const rt = Math.max(0.1, p.rt + gauss(r) * p.rtJ), earliest = k.tellStart + rt, T = k.impactAt;
      let ans = ANSWER[k.a], at;
      if (k.feintAt > 0) { B.planOn = false; if (r() < (1 - p.acc) * 1.5) { B.planOn = true; B.planType = ans === 'tap' ? 'tap' : 'swipe'; B.planDir = ans === 'tap' ? '' : ans; B.planAt = Math.max(earliest, k.feintAt - 0.05); } }   // 虚に釣られることがある
      else {
        const acc = (E.pi > 0 || E.atk.brake || k.counter) ? p.acc * (p.strAcc || 1) : p.acc;   // 連撃の二手目以降・虚の後は、人は精度が落ちる
        if (r() < acc) at = ans === 'tap' ? T - 0.045 + gauss(r) * p.sig : T - 0.17 + gauss(r) * p.sigEv;
        else if (r() < 0.5) { const o = ['tap', 'up', 'down', 'away']; ans = o[(r() * 4) | 0]; at = T - 0.1 + gauss(r) * 0.08; }   // 読み違い
        else at = T + (r() < 0.6 ? 0.1 + r() * 0.15 : -0.28 - r() * 0.2);                                                           // 間の外し
        B.planOn = true; B.planType = ans === 'tap' ? 'tap' : 'swipe'; B.planDir = ans === 'tap' ? '' : ans; B.planAt = Math.max(earliest, at);
      }
    }
    if (B.planOn && (S.t >= B.planAt || (S.hold && S.now - S.holdT0 > 0.35))) { B.planOn = false; botInject(B.planType, B.planDir); }
    if (gapOpen(E)) {
      if (B.stSeen !== E.stT) { B.stSeen = E.stT; B.slashAt = E.stT + Math.max(0.12, p.rt + 0.03 + gauss(r) * p.rtJ); B.greedy = r() < p.greedy; B.greedDone = false; }
      const seen = E.warnAt > 0 && S.t >= E.warnAt + p.rt * 0.8;   // 立ち直りの予兆に気づいた（反応の遅れのぶんは、気づく前に振ってしまう）
      if (S.t >= B.slashAt && S.t >= S.lockUntil && (seen ? B.greedy && !B.greedDone : (E.stEnd - S.t > 0.1 || B.greedy))) { if (seen) B.greedDone = true; botInject('swipe', 'toward'); B.slashAt = S.t + p.slashGap + r() * 0.05; }
    } else if (E.st === 'break') {
      if (B.finAt !== E.stT) { B.finAt = E.stT; B.slashAt = E.stT + p.rt + 0.2 + r() * 0.2; }
      if (S.t >= B.slashAt) botInject('swipe', 'toward');
    }
  }

  // ───────────────────────── 毎コマ ─────────────────────────
  function computeScale() { const SL = CFG.slow; S.scale = (S.hs > 0 ? SL.hs : S.hsOut < SL.hsRamp ? lerp(SL.hs, 1, S.hsOut / SL.hsRamp) : 1) * S.slow; return S.scale; }   // 止めは完全停止ではなく 4%、hsRamp 秒かけて戻す（再開の 1.3 倍速はやめた。docs/01「弾いた後のスロー（新作）」）
  // 二人だけのスロー：S.duo＝相手（と、動く前の主人公）の時間倍率、S.duoH＝主人公。判定の時計 S.t は遅くしない
  function slowStart(kind, gapDur, mid) {
    const SL = CFG.slow, T = (kind === 'evade' ? SL.evadeT : kind === 'perfect' ? SL.perfectT : SL.parryT)[S.tier];
    S.slowKind = kind; S.slowK = kind === 'evade' ? SL.evade : kind === 'perfect' ? SL.perfect : SL.parry; S.slowLeft = S.slowDur = Math.max(0, Math.min(T, gapDur - SL.ramp - 0.03)); S.slowOut = 0; S.slowRamp = SL.ramp; S.heroFree = false;
    emit('slow', { kind, dur: S.slowDur, k: S.slowK, mid: !!mid });
    if (kind === 'evade' && !S.headless && R.gfx && R.gfx.post && isF(R.gfx.post, 'sat')) { try { R.gfx.post.sat(SL.sat, S.slowDur * 1000, 180); } catch (e) { /* */ } }   // 抜けのスロー：街の色が抜ける
  }
  function slowTick(rdt) {
    const E = S.E, SL = CFG.slow;
    if (S.slowLeft > 0) {
      if (S.mode !== 'fight' || !E || !gapOpen(E)) { S.slowLeft = 0; S.slowOut = 0; S.slowRamp = SL.cut; }
      else if (S.hs <= 0 && !S.cutHold) { S.slowLeft -= rdt; if (S.slowLeft <= 0) { S.slowLeft = 0; S.slowOut = 0; S.slowRamp = SL.ramp; } }
    } else if (S.slowOut < S.slowRamp) S.slowOut += rdt;
    S.duo = S.slowLeft > 0 ? S.slowK : S.slowOut < S.slowRamp ? lerp(S.slowK, 1, S.slowOut / S.slowRamp) : 1;
    S.duoH = S.heroFree ? 1 : S.duo;
  }
  function step(rdt, dtLive) {
    if (S.cmd) runCmd();
    if (S.mode === 'off') return;
    S.now += rdt;
    const dt = S.headless ? rdt * S.scale : dtLive; S.dtg = dt; S.t += dt;
    if (S.hs > 0) { S.hs -= rdt; if (S.hs <= 0) { S.hs = 0; S.hsOut = 0; if (S.ovNext > 1) overSpeed(S.ovNext, S.ovNextT || JU.over.t); S.ovNext = 0; } } else if (S.hsOut < 1) S.hsOut += rdt;   // 再開：hsRamp 秒で戻す＋街の過速（止まった分を取り返す）
    if (S.ovT > 0) S.ovT -= rdt;
    momTick(rdt);
    if (!S.headless) pumpPointer();
    pumpBuffer(); botStep();
    if (S.E) updFlow(S.E);
    { const E = S.E, g = !!E && S.mode === 'fight' && (gapOpen(E) || E.st === 'break'); if (g !== S.gapOn) { S.gapOn = g; emit(g ? 'gapopen' : 'gapclose', { side: E ? E.side : 1, dur: g ? E.stEnd - S.t : 0, kind: g ? E.st : '' }); } }   // 差が開いた／閉じた（斬りが通るあいだ）
    slowTick(rdt); computeScale();
  }

  // 本番だけ：位置・カメラ・状態の同期
  function visuals(dt, rdt) {
    const E = S.E, h = R.hero, e = R.enemy;
    if (E) {
      const d = E.def, tt = S.t; let tx = E.side * d.dist, tz = 0, k = 7;
      const sync = d.sync && E.phase >= 1;
      if (!sync) { tx += E.side * 0.14 * Math.sin(tt * 0.9 + E.ph); tz += d.weave * Math.sin(tt * 0.63 + E.ph * 2) + 0.1 * Math.sin(tt * 1.7 + E.ph); } else { tx += S.heroX * 0.9; tz = 0; }   // 無風：完全に並ぶ（主人公のずらしも写す）
      switch (E.st) {
        case 'tell': { const a = E.atk, q = clamp((tt - a.tellStart) / a.dur, 0, 1); tx = E.side * lerp(d.dist, 1.55, q); tz = a.brake ? 0.6 * Math.sin(q * Math.PI) + 0.1 : 0.1; k = 9; break; }   // 猫足の急減速：予兆の途中で半身遅れる
        case 'strike': tx = E.side * 1.3; tz = 0; k = 22; break;
        case 'stagger': { const q = clamp((E.stEnd - tt) / Math.max(0.01, E.stDur), 0, 1); const pf = E.gapBy === 'perfect' ? 1 : 0; tx = E.side * (2.0 + 0.3 * pf); tz = 0.25 + (1.0 + 0.9 * pf) * Math.min(1, q * 1.6); k = 10; break; }   // 遅れる（差が開く）。閉じるにつれ戻る。一拍は大きく遅れる（長い差が距離で見える）
        case 'open': { const q = clamp((E.stEnd - tt) / Math.max(0.01, E.stDur), 0, 1); tx = E.side * 1.75; tz = 0.2 + 0.8 * Math.min(1, q * 1.6); k = 10; break; }        // 空振りで体勢を崩して遅れる
        case 'break': tx = E.side * 1.6; tz = 0.75 + 0.12 * Math.sin(tt * 9); k = 8; break;
        case 'switch': { const q = clamp((S.now - S.modeT) / CFG.flow.phase, 0, 1); tz = 3.2 * Math.sin(q * Math.PI); tx = E.side * d.dist * (d.switchSide ? Math.abs(Math.cos(q * Math.PI)) : 1); k = 6; break; }   // 後ろへ下がり、反対側へ回り込む（side は中間で反転）
        case 'down': if (S.mode !== 'fin' || S.finStep >= 1) { E.z += (S.finKill ? 7 : 2.5) * dt; tz = E.z; tx = E.x + E.side * 0.6 * dt; k = 30; } else { tx = E.x; tz = E.z; } break;
        case 'enter': { const dl = S.bossShot ? 0.3 : E.kind === 'boss' ? Math.min(0.7, S.enterDur * 0.33) : 0, q = clamp((S.now - S.modeT - dl) / (S.bossShot ? 1.2 : Math.max(0.2, S.enterDur - dl * 1.2)), 0, 1), eo = dl ? q * q * (3 - 2 * q) : 1 - Math.pow(1 - q, 3);   /* 無風：目のカットインが引いてから、等速ですっと並ぶ（入りが見える） */ tz = lerp(E.from === 'ahead' ? -11 : 8, tz, eo); k = 30; break; }
        default: break;
      }
      const kk = 1 - Math.exp(-dt * S.duo * k); E.x += (tx - E.x) * kk; E.z += (tz - E.z) * kk;   // スロー中は、相手がゆっくり遅れていく
      if (e && e.root) { e.root.position.x = E.x; e.root.position.z = E.z; if (S.eFlashOff && S.now >= S.eFlashOff) { S.eFlashOff = 0; opt(e, 'flash', false); } }
    }
    // 主人公の横ずらし（避け）と踏み込み（斬り）
    let hx = 0; if (E) { if (S.t - S.dodgeT < 0.34) hx = -E.side * 0.8; else if (S.t - S.slashT < 0.16) hx = E.side * 0.22; else if (S.t - S.guardT < 0.2) hx = -E.side * CFG.guard.push; }   // 受け：押されて半身ずれる
    S.heroX += (hx - S.heroX) * (1 - Math.exp(-dt * 16));
    if (h && h.root) { h.root.position.x = S.heroX; if (S.flashOff && S.now >= S.flashOff) { S.flashOff = 0; opt(h, 'flash', false); } if (S.exprOff && S.now >= S.exprOff) { S.exprOff = 0; opt(h, 'setExpression', null); } }
    if (S.camBackAt && S.now >= S.camBackAt) { S.camBackAt = 0; if (S.mode === 'fight' || S.mode === 'enter') rig('duel', false, 7); }
    if (S.linesOff && S.now >= S.linesOff) { S.linesOff = 0; gx('speedLines', 0); }
    // 世界の速さ：弾きの直後に一瞬落ちて戻る／とどめで落ちる／入場で少し速い
    let sp = 1; if (S.mode === 'enter' && E && E.kind === 'boss' && S.retries === 0) sp = 0.72;   /* 無風の登場：流れを「抜く」 */ else if (S.mode === 'enter' || S.mode === 'wipe' || S.mode === 'clearWait') sp = 1.12; else if (S.mode === 'fin') sp = 0.7; else if (S.mode === 'dying' || S.mode === 'over') sp = 0.45; else if (E && E.st === 'stagger') sp = 1.08;
    S.spd += (sp - S.spd) * (1 - Math.exp(-rdt * 5));
    // 段の流速（R.cfg.tierSpeed、0.6 秒でなじむ）× 一時の過速（止めの再開・3発目・昇段・とどめの復帰。前半は保ち、後半で戻す）
    const ts = (R.cfg && R.cfg.tierSpeed) || MOM.speed, tv = ts[S.tier] || 1; S.tierSpd += (tv - S.tierSpd) * (1 - Math.exp(-rdt * 3 / MOM.speedTau));
    R.speedMul = S.spd * S.tierSpd * (S.ovT > 0 ? 1 + (S.ovMul - 1) * Math.min(1, 2 * S.ovT / S.ovDur) : 1);
    if (h) h.holdMul = S.duoH; if (e) e.holdMul = S.duo;   // コマ打ちの間隔も同じ倍率で縮める（スロー中も実時間で 12fps の刻みを保つ）
    R.time.duo = S.duo; R.time.duoH = S.duoH;
    if (isF(h, 'update')) h.update(dt * S.duoH); if (isF(e, 'update')) e.update(dt * S.duo);
  }
  const stE = { name: '', sub: '', hp: 0, maxHp: 1, posture: 0, kind: '', phase: 1, phases: 1, side: 1, st: '', gap: 0, synced: false };
  const stTell = { attack: '', k: 0, dur: 0, lockStart: 0, lockEnd: 0 };   // lockStart／lockEnd：カットを禁じる区間（R.time.real の秒。予兆の 150ms 前〜答えの窓の終わり。docs/63 §4-2）
  function syncState() {
    const st = R.state, E = S.E;
    st.stage = S.stage; st.duel = S.duel; st.duels = CFG.rounds.length; st.score = S.score; st.combo = S.combo; st.maxCombo = S.maxCombo; st.perfects = S.perfects; st.time = S.time;
    st.hero.hp = S.hp; st.hero.maxHp = CFG.hero.hp; st.hero.invuln = S.t < S.invulnUntil;
    if (E && S.mode !== 'off') {
      stE.name = E.name; stE.sub = E.def.sub; stE.hp = E.hp; stE.maxHp = E.maxHp; stE.posture = E.posture; stE.kind = E.kind; stE.phase = E.phase; stE.phases = E.phases; stE.side = E.side; stE.st = E.st;
      stE.gap = gapOpen(E) ? clamp((E.stEnd - S.t) / Math.max(0.01, E.stDur), 0, 1) : E.st === 'break' ? 1 : 0; stE.synced = !!E.def.sync && stE.gap === 0;
      st.enemy = stE; st.gap = stE.gap;
      if (E.st === 'tell' || E.st === 'strike') { stTell.attack = E.atk.a; stTell.dur = E.atk.dur + CFG.strikeLead; stTell.k = clamp((S.t - E.atk.tellStart) / stTell.dur, 0, 1); stTell.lockStart = R.time.real + (E.atk.tellStart - 0.15 - S.t); stTell.lockEnd = R.time.real + (E.atk.impactAt + (E.atk.a === 'slash' ? CFG.win.parryLate : CFG.win.evadeLate) - S.t); st.tell = stTell; st.tellLock = true; }
      else { st.tell = null; st.tellLock = S.mode === 'fight' && (E.st === 'idle' || (E.st === 'recover' && E.chain)) && Math.max(E.stEnd, S.lockUntil, S.graceUntil) - S.t <= 0.15; }   // 次の予兆まで 150ms を切った
      st.finisher = E.st === 'break' ? clamp((E.stEnd - S.t) / CFG.breakWindow, 0, 1) : 0;
    } else { st.enemy = null; st.tell = null; st.tellLock = false; st.gap = 0; st.finisher = 0; }
    st.slow = S.duo < 1 ? S.slowKind : ''; st.duo = S.duo; st.tutor = S.tutor; st.gapBy = E && gapOpen(E) ? E.gapBy : ''; st.gapWarn = E && gapOpen(E) && E.warnAt > 0 && S.t >= E.warnAt ? clamp((S.t - E.warnAt) / Math.max(0.01, E.stEnd - E.warnAt), 0, 1) : 0; st.tellGlint = !!(E && S.mode === 'fight' && (E.st === 'tell' || E.st === 'strike') && E.atk.glint && S.t - (E.atk.impactAt - CFG.glintLead) < 0.1);
    st.tier = S.tier; st.mom = S.mom; ju.tier = S.tier; ju.k = MOM.intensity[S.tier]; ju.flash = flashK(); ju.hsRatio = hsRatio(); ju.budget = ju.hsRatio > JU.budget; st.juice = ju;
  }

  // ───────────────────────── 入力（指・キー） ─────────────────────────
  // 判定は「指を置いた時刻」（gt＝そのときのゲーム時間）で行う。タップかスワイプかの見分けを待つ時間は、判定には乗せない。
  const ptr = { active: false, decided: false, id: -1, x0: 0, y0: 0, t0: 0, frames: 0, gt: -1, pre: false, tapped: false, tapAt: -9, prevTap: -9, lockWas: 0, kindWas: '' };
  const inQ = []; for (let i = 0; i < 8; i++) inQ.push({ on: false, type: '', dir: '', at: -1, fix: false });
  function qPush(type, dir, at, fix) { for (let i = 0; i < inQ.length; i++) if (!inQ[i].on) { inQ[i].on = true; inQ[i].type = type; inQ[i].dir = dir; inQ[i].at = at == null ? -1 : at; inQ[i].fix = !!fix; return; } }
  // いま「弾き」が答えになりうるか（横斬りの予兆〜着弾、または教えの止め）。このあいだだけタップを早く確定する（弾きは遅れに最も敏感）
  function tapCtx() { const E = live.E; return live.mode === 'fight' && !!E && ((live.hold && live.holdA === 'slash') || ((E.st === 'tell' || E.st === 'strike') && E.atk.a === 'slash')); }
  function tapConfirm() {
    ptr.decided = true; ptr.tapped = true; ptr.prevTap = live.prevTapT; ptr.lockWas = live.lockUntil; ptr.kindWas = live.lockKind;
    handleInput('tap', '', ptr.gt); ptr.tapAt = live.tapT;
  }
  function pumpPointer() {
    if (ptr.active && !ptr.decided) {
      const held = (performance.now() - ptr.t0) / 1000, ctx = tapCtx(); ptr.frames++;
      if (ctx && !ptr.pre && S.t >= S.lockUntil && S.hs <= 0) { ptr.pre = true; anim('hero', 'parry', 0.42, S.E ? S.E.side : 1); }   // 指が触れた次のコマで構える（見た目だけ。判定は確定後）
      if (ptr.frames >= (ctx ? 2 : 3) && held >= (ctx ? CFG.win.tapHoldFast : CFG.win.tapHold)) tapConfirm();   // コマ落ちでスワイプをタップに取り違えないよう、数コマは待つ
    }
    for (let i = 0; i < inQ.length; i++) if (inQ[i].on) {
      const q = inQ[i]; q.on = false;
      if (q.fix && ptr.tapped) {   // タップに確定した後で指が大きく動いた（ゆっくりのスワイプ）：まだ使われていないタップは取り消して、スワイプとして扱う
        ptr.tapped = false; if (S.tapT !== ptr.tapAt || S.mode !== 'fight') continue;   // もう弾きに使われた → この指はここまで
        S.tapT = -9; S.prevTapT = ptr.prevTap; S.tapSpam = false; if (S.lockKind === 'tap') { S.lockUntil = ptr.lockWas; S.lockKind = ptr.kindWas; }
      }
      handleInput(q.type, q.dir, q.at);
    }
  }
  function swipeDir(dx, dy) { if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 'up' : 'down'; return (dx > 0 ? 1 : -1) === screenSide() ? 'toward' : 'away'; }
  function bindInput(host) {
    const down = (ev) => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (ev.cancelable) ev.preventDefault();
      // 2本目の指：前の指がまだ未確定ならタップとして確定し、新しい指へ乗り換える（置きっぱなしの親指が入力を塞がない。左右どちらの手でも同じ）
      if (ptr.active && !ptr.decided) qPush('tap', '', ptr.gt);
      ptr.active = true; ptr.decided = false; ptr.id = ev.pointerId; ptr.x0 = ev.clientX; ptr.y0 = ev.clientY; ptr.t0 = performance.now(); ptr.frames = 0;
      ptr.gt = live.t; ptr.pre = false; ptr.tapped = false;
    };
    const move = (ev) => {
      if (!ptr.active || ev.pointerId !== ptr.id) return;
      const dx = ev.clientX - ptr.x0, dy = ev.clientY - ptr.y0, d2 = dx * dx + dy * dy;
      if (ptr.decided) {   // 早めにタップへ確定した後の救済：0.3秒以内に大きく動いたらスワイプへ直す
        if (ptr.tapped && performance.now() - ptr.t0 < 300 && d2 >= CFG.swipeFixPx * CFG.swipeFixPx) { qPush('swipe', swipeDir(dx, dy), ptr.gt, true); }
        return;
      }
      if (d2 >= CFG.swipePx * CFG.swipePx) { ptr.decided = true; qPush('swipe', swipeDir(dx, dy), ptr.gt); }
    };
    const up = (ev) => { if (!ptr.active || ev.pointerId !== ptr.id) return; move(ev); if (!ptr.decided) qPush('tap', '', ptr.gt); ptr.active = false; ptr.decided = true; };
    const cancel = (ev) => { if (ev.pointerId === ptr.id) { ptr.active = false; ptr.decided = true; } };
    host.addEventListener('pointerdown', down, { passive: false }); host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerup', up, { passive: true }); host.addEventListener('pointercancel', cancel, { passive: true }); host.addEventListener('lostpointercapture', cancel, { passive: true });
    window.addEventListener('keydown', (ev) => {
      if (ev.repeat) return; const c = ev.code;
      if (c === 'Space') { qPush('tap', ''); ev.preventDefault(); }
      else if (c === 'ArrowUp') { qPush('swipe', 'up'); ev.preventDefault(); }
      else if (c === 'ArrowDown') { qPush('swipe', 'down'); ev.preventDefault(); }
      else if (c === 'ArrowLeft' || c === 'ArrowRight') { qPush('swipe', swipeDir(c === 'ArrowRight' ? 1 : -1, 0)); ev.preventDefault(); }
      else if (c === 'Escape' || c === 'KeyP') togglePause();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { ptr.active = false; ptr.decided = true; }   // 裏へ回る瞬間に指が残っていても、戻ったときに入力が塞がらない
      if (document.hidden && !live.paused) togglePause(); });   // 演出の途中（とどめ・形の変化・入場）でも止める。戻ったら休止の画面から
  }
  // 再開：敵が予兆〜打ちの途中なら、その予兆を頭からやり直す（手を画面へ戻す間に斬られない。得はしないので連打しても意味がない）
  function resumeRewind() {
    const E = live.E; if (live.mode !== 'fight' || !E || (E.st !== 'tell' && E.st !== 'strike') || live.hold) return;
    S = live; const k = E.atk, sh = S.t - k.tellStart; if (sh <= 0.05) return;
    k.tellStart += sh; k.tellEnd += sh; k.impactAt += sh; if (k.feintAt > 0) k.feintAt += sh; k.wait = false;
    E.st = 'tell'; E.stT = S.t; E.stEnd = k.tellEnd; anim('enemy', 'tell_' + k.a, k.dur);
  }
  function togglePause() {
    if (live.mode === 'off' || live.mode === 'over' || live.mode === 'clear' || live.mode === 'ending') return;
    const on = !live.paused; Cm.setPaused(on);
    if (on && isF(R.ui, 'pause')) { try { R.ui.pause({ onResume: () => Cm.setPaused(false), onTitle: () => { Cm.setPaused(false); live.cmd = 'title'; } }); } catch (e) { /* */ } }
  }

  // ───────────────────────── 公開 API ─────────────────────────
  Cm.init = (o) => { const host = (o && o.host) || document.getElementById('game'); if (host && !Cm._bound) { Cm._bound = true; bindInput(host); } if (R.query && R.query.has('bot')) Cm.bot(true, R.query.get('bot') || 'human'); };
  Cm.start = (stage) => { S = live; startStage(stage || 1); syncState(); };
  Cm.restart = () => { S = live; if (S.mode === 'over' || S.mode === 'dying') retryDuel(); else startStage(S.stage); };
  Cm.setPaused = (on) => {
    on = !!on; if (live.paused === on) return; live.paused = on; R.state.paused = on;
    if (on) R.time.scale = 0; else { R.time.scale = live.scale; resumeRewind(); }
    if (R.bus) R.bus.emit('pause', { on }); mood(on ? 'pause' : (live.E && live.E.kind === 'boss' ? 'boss' : 'duel'));
  };
  Cm.toTitle = () => {
    S = live; S.mode = 'off'; S.E = null; S.cmd = ''; S.levelForce = ''; S.hs = 0; S.slow = 1; S.scale = 1; S.hold = false; if (S.tier) { const pt = S.tier; S.tier = 0; R.bus.emit('tier', { value: 0, prev: pt, up: false, carry: true }); } S.mom = 0; S.tierSpd = 1; S.ovT = 0; R.time.scale = 1; R.speedMul = 1; S.paused = false; R.state.paused = false;
    for (const k in pool) { const r = pool[k]; if (r) { if (r.root && r.root.parent) r.root.parent.remove(r.root); opt(r, 'dispose'); } delete pool[k]; }   // 敵は破棄（主人公はタイトルでも走らせるので残す）
    R.enemy = null; opt(R.hero, 'setExpression', null); R.state.phase = 'title'; syncState(); gx('speedLines', 0); rig('run'); mood('title');
    if (R.bus) R.bus.emit('title', {});
    if (isF(R.ui, 'showTitle')) R.ui.showTitle({ onStart: () => { if (isF(R.audio, 'unlock')) R.audio.unlock(); Cm.start(1); } });
  };
  Cm.update = (dt, rdt) => {
    S = live; warmTick();
    if (S.paused) { R.time.scale = 0; return; }
    if (S.mode === 'off' && !S.cmd) { if (isF(R.hero, 'update')) R.hero.update(dt); return; }
    step(rdt, dt);
    R.time.scale = S.scale;
    visuals(dt, rdt); syncState();
    if (S.mode !== 'off' && isF(R.ui, 'hud') && !isF(R.ui, 'update')) { /* ui.update があるなら HUD はそちらが毎コマ描く */ try { R.ui.hud(R.state); } catch (e) { /* */ } }
  };
  // 試験・調整用
  Cm.input = (type, dir) => { qPush(type, dir || ''); };
  Cm.bot = (on, kind) => { const B = live.bot; B.on = !!on; B.p = CFG.bots[kind || 'human'] || CFG.bots.human; B.seen = -1; B.planOn = false; return B.on; };
  Cm.debug = () => live;
  Cm.gotoDuel = (n) => { S = live; if (S.mode === 'off') startStage(1); S.hp = CFG.hero.hp; beginDuel(clamp(n | 0, 0, CFG.rounds.length - 1)); };
  // 描画なしの模擬：固定 dt で一面を通す（やり直しなし）。opts：{bot:'human'|'expert'|'novice'|'random'| {…}, dt, maxTime, stage, from}
  Cm.simulate = (seed, opts) => {
    opts = opts || {}; const keep = S, dt = opts.dt || 1 / 60, maxT = opts.maxTime || 600;
    S = newS(true, (seed | 0) || 1);
    try {
      const B = S.bot; B.on = true; B.p = typeof opts.bot === 'object' ? opts.bot : (CFG.bots[opts.bot || 'human'] || CFG.bots.human);
      if (opts.level) S.level = opts.level; if (opts.plays) { S.plays = opts.plays; S.taught.slash = S.taught.thrust = S.taught.sweep = S.taught.cut = 1; } startStage(opts.stage || 1); if (opts.retries) { S.lastDuel = opts.from || 0; } if (opts.from) beginDuel(opts.from); if (opts.retries) { S.retries = opts.retries; S.wx = CFG.mercy.win * clamp(S.retries - 1, 0, 2) + S.LV.pre; }
      if (opts.tier != null) S.tier = clamp(opts.tier | 0, 0, 4); if (opts.retries >= MOM.rescueAt) S.tier = Math.max(S.tier, MOM.rescueTier); S.tierAtDuel = S.tier;   // 模擬：入場時の段（やり直しの通しでは、倒れたときの段を渡す）
      const dur = [0, 0, 0], hpAt = [0, 0, 0]; let last = 0, lastT = 0;
      while (S.now < maxT && S.mode !== 'over' && S.mode !== 'clear') { step(dt, 0); if (S.duel !== last) { dur[last] = S.time - lastT; hpAt[last] = S.hp; lastT = S.time; last = S.duel; } }
      dur[last] = S.time - lastT; hpAt[last] = S.hp;
      const win = S.mode === 'clear';
      return { mk: Object.assign({}, S.ms.mk), win, timeout: S.mode !== 'over' && !win, duel: S.duel, time: +S.time.toFixed(1), real: +S.now.toFixed(1), hp: S.hp, score: S.score, perfects: S.perfects, maxCombo: S.maxCombo, rank: win ? rankOf() : '-', dur, hpAt, stats: Object.assign({}, S.st), mom: { tier: S.tier, tierT: S.ms.tierT.slice(), ups: S.ms.ups, downs: S.ms.downs, atk: S.ms.atk.slice(), hit: S.ms.hit.slice(), top: S.ms.top.slice(), upsAt: S.ms.upsAt.slice(), hs: S.ms.hs, fought: Math.min(S.duel + 1, CFG.rounds.length) } };
    } finally { S = keep; }
  };
})();
