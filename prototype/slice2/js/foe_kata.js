// foe_kata.js（slice2、docs/140、担当 EB）：雑魚の「型」の表。型＝得物 × 拍の句で、遊び手への問いが違う物だけを 1 と数える（docs/140 §2）。
//   ・ここはデータだけ。規則（予兆 → 打ち → 弾き、窓、全て弾ける）は combat.js の makeSim のまま。combat.js が読み込みの時にこの表を混ぜる（技 MOVES・土台 ENEMY・登場の道・組の連携）。
//   ・旗 ?moves=0：この表を読まない（今の 6 つの土台と登場の型だけ＝前と同じ曲線）。
//   ・クラシックの即時関数（combat.js・stages.js と同じ）。ブラウザでは combat.js の前に読む（R.kata）。node（tools/curve_bot.js など）では combat.js が require する。
//   ・数（秒・m）は combat.js の MOVES と同じ意味：O 起こり・W 溜め・S 打ち・F 振り抜き・R 戻り。T＝O+W+S が刃の届く時刻。shape：arc 扇／line 線／circle 円。
//   公平さ（docs/140 §4）：句の最初の打ちの予兆 O+W は 0.61 秒以上。2 打目からの短い打ち（fixed）は、数が最初の予兆に出ている時だけ（cnt・both・spin）。
//     偽（feint）：予兆の div の所で「引き」へ分かれる（本物はそこで踏み込む／刃が返る＝本物の印）。偽の後の本物は全長の予兆。
(() => {
  'use strict';
  const W = typeof window !== 'undefined' ? window : {}, R = W.RIDE = W.RIDE || {};

  // ───────── 技（MOVES に足す） ─────────
  //   cnt：最初の予兆で見せる突きの数（槍の引き絞りの回数）。both：両刃が一度に閉じる（一度の弾きで全部。docs/01 2026-12-10 の同時の読み替え）。
  //   spin：体ごと回る（薙刀・二刀の旋風）。feint：偽（打たずに引く）。pull：引きの秒。mark：本物の印（'fumi' 踏み込み／'kaeri' 刃の返り）。
  //   creep：溜めの間に歩みで詰める m（詰め突き）。drop・rise：来かたの入りの一太刀（高さは登場の道が持つ）
  const MOVES = {
    // 槍：突きは点（線が細く長い）。引き絞りの回数＝突きの数
    ytsuki:  { O: 0.34, W: 0.66, S: 0.16, F: 0.38, R: 0.76, w: 1.2, reach: 4.3, lunge: 0.8, shape: 'line', lw: 0.42, form: 'thrust', name: '引き絞りの突き', cnt: 1, arm: 'yari' },
    ytsuki2: { O: 0.34, W: 0.80, S: 0.16, F: 0.34, R: 0.70, w: 1.1, reach: 4.3, lunge: 0.6, shape: 'line', lw: 0.42, form: 'thrust', name: '連突き（二）', cnt: 2, arm: 'yari' },
    ytsuki3: { O: 0.34, W: 0.94, S: 0.16, F: 0.34, R: 0.70, w: 1.0, reach: 4.3, lunge: 0.5, shape: 'line', lw: 0.42, form: 'thrust', name: '連突き（三）', cnt: 3, arm: 'yari' },
    yfol:    { O: 0.05, W: 0.17, S: 0.13, F: 0.30, R: 0.62, w: 0.9, reach: 4.3, lunge: 0.3, shape: 'line', lw: 0.42, form: 'thrust', name: '連突きの次', fixed: 1, arm: 'yari' },
    ytsume:  { O: 0.34, W: 0.98, S: 0.16, F: 0.38, R: 0.78, w: 1.3, reach: 4.3, lunge: 0.5, shape: 'line', lw: 0.42, form: 'thrust', name: '詰め突き', cnt: 1, creep: 1.4, arm: 'yari' },
    yharai:  { O: 0.26, W: 0.46, S: 0.16, F: 0.32, R: 0.60, w: 1.0, reach: 2.6, lunge: 0.3, shape: 'arc', half: 80, name: '柄の払い', arm: 'yari' },
    yyoko:   { O: 0.32, W: 0.62, S: 0.16, F: 0.36, R: 0.74, w: 1.2, reach: 3.6, lunge: 0.4, shape: 'line', lw: 0.42, form: 'thrust', name: '並走の横突き', cnt: 1, arm: 'yari' },
    // 薙刀：回る向き（右から／左から）と高さ。扇が広い（half 150）＝横へ抜けられない、弾く
    nmawashi:  { O: 0.38, W: 0.68, S: 0.24, F: 0.50, R: 0.92, w: 1.5, reach: 4.0, lunge: 0.4, shape: 'arc', half: 150, form: 'sweep', name: '大回し（右から）', spin: 1, arm: 'naginata' },
    nmawashiL: { O: 0.38, W: 0.68, S: 0.24, F: 0.50, R: 0.92, w: 1.5, reach: 4.0, lunge: 0.4, shape: 'arc', half: 150, form: 'sweep', name: '大回し（左から）', spin: 1, mir: 1, arm: 'naginata' },
    nmawaB:    { O: 0.10, W: 0.26, S: 0.22, F: 0.48, R: 0.90, w: 1.2, reach: 4.0, lunge: 0.3, shape: 'arc', half: 150, form: 'sweep', name: '返しの大回し', spin: 1, mir: 1, fixed: 1, arm: 'naginata' },
    nkiri:     { O: 0.34, W: 0.62, S: 0.20, F: 0.42, R: 0.80, w: 1.3, reach: 3.8, lunge: 0.6, shape: 'line', lw: 0.6, form: 'slash', name: '斬り上げ', arm: 'naginata' },
    nhasso:    { O: 0.42, W: 0.80, S: 0.22, F: 0.46, R: 0.90, w: 1.6, reach: 4.0, lunge: 0.6, shape: 'line', lw: 0.75, form: 'over', name: '八相の振り下ろし', arm: 'naginata' },
    // 二刀：右の次に左が一拍遅れて来る（返しの小薙ぎ 0.21 秒より長い 0.34 秒＝一拍）。挟み閉じは両刃が一度に閉じる＝一度の弾き
    nicross:  { O: 0.30, W: 0.50, S: 0.17, F: 0.30, R: 0.60, w: 1.0, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '交差の右', both: 0, arm: 'nito' },
    nicross2: { O: 0.08, W: 0.26, S: 0.15, F: 0.30, R: 0.60, w: 0.8, reach: 2.9, lunge: 0.4, shape: 'arc', half: 62, name: '交差の左（一拍遅れ）', mir: 1, fixed: 1, arm: 'nito' },
    nihasami: { O: 0.34, W: 0.62, S: 0.17, F: 0.34, R: 0.70, w: 1.5, reach: 2.9, lunge: 0.5, shape: 'arc', half: 125, name: '挟み閉じ', both: 1, arm: 'nito' },
    nisenpu:  { O: 0.30, W: 0.56, S: 0.18, F: 0.22, R: 0.50, w: 1.0, reach: 2.8, lunge: 0.3, shape: 'arc', half: 170, form: 'sweep', name: '旋風（一周目）', spin: 1, arm: 'nito' },
    nisenpu2: { O: 0.10, W: 0.22, S: 0.18, F: 0.30, R: 0.62, w: 1.0, reach: 2.8, lunge: 0.3, shape: 'arc', half: 170, form: 'sweep', name: '旋風（二周目）', spin: 1, fixed: 1, arm: 'nito' },
    // 小太刀：虚が多い。本物だけ刃が返って光る（mark 'kaeri'）
    kfeint: { O: 0.24, W: 0.44, S: 0.14, F: 0.28, R: 0.52, w: 0.8, reach: 2.6, lunge: 0.45, shape: 'arc', half: 60, name: '虚', feint: 1, pull: 0.34, arm: 'kodachi' },
    kgiri:  { O: 0.24, W: 0.44, S: 0.14, F: 0.28, R: 0.52, w: 0.8, reach: 2.6, lunge: 0.45, shape: 'arc', half: 60, name: '小太刀の本', mark: 'kaeri', arm: 'kodachi' },
    ktobi:  { O: 0.26, W: 0.40, S: 0.26, F: 0.26, R: 0.52, w: 1.0, reach: 2.8, lunge: 0, dash: 1, shape: 'line', lw: 0.55, name: '懐への飛び込み', mark: 'kaeri', arm: 'kodachi' },
    kage:   { O: 0.32, W: 0.56, S: 0.16, F: 0.34, R: 0.62, w: 1.1, reach: 2.7, lunge: 0.5, shape: 'line', lw: 0.5, form: 'slash', name: '沈みからの斬り上げ', mark: 'kaeri', arm: 'kodachi' },
    // 偽の構え（杖・刀）：振りかぶって引く。この相手の本物は全部、分かれ目で踏み込む（mark 'fumi'）
    tfeint: { O: 0.39, W: 0.75, S: 0.23, F: 0.46, R: 0.86, w: 1.6, reach: 3.0, lunge: 0.6, shape: 'line', lw: 0.75, form: 'over', name: '偽の振りかぶり', feint: 1, pull: 0.36 },
    // ── 第 2 段（docs/140 §3.3 の 34〜38・53〜61）──
    // 鎖鎌：間合いが二つ。分銅を頭上で大きく回す＝遠（分銅打ち・足払い）、鎌を前に立てて小さく回す＝近（鎌の小薙ぎ）。回し止めは止めの長さが毎回違う（大太刀の ohold と同じ決まり＝落ちを待つ）
    kfundo: { O: 0.36, W: 0.62, S: 0.30, F: 0.30, R: 0.72, w: 1.1, reach: 6.5, lunge: 0, shape: 'line', lw: 0.5, form: 'thrust', name: '分銅打ち', spinR: 1.0, far: 1, arm: 'kusari' },
    kashi:  { O: 0.36, W: 0.62, S: 0.30, F: 0.34, R: 0.74, w: 1.2, reach: 5.5, lunge: 0, shape: 'arc', half: 50, form: 'sweep', name: '分銅の足払い', spinR: 0.7, far: 1, arm: 'kusari' },
    kkama:  { O: 0.26, W: 0.44, S: 0.15, F: 0.28, R: 0.56, w: 0.8, reach: 2.5, lunge: 0.4, shape: 'arc', half: 70, name: '鎌の小薙ぎ', spinR: 0.3, arm: 'kusari' },
    kkama2: { O: 0.06, W: 0.18, S: 0.15, F: 0.28, R: 0.56, w: 0.7, reach: 2.5, lunge: 0.3, shape: 'arc', half: 70, name: '鎌の返し', mir: 1, fixed: 1, arm: 'kusari' },
    kstop:  { O: 0.36, W: 0.62, S: 0.30, F: 0.30, R: 0.72, w: 1.2, reach: 6.5, lunge: 0, shape: 'line', lw: 0.5, form: 'thrust', name: '回し止め', spinR: 1.0, ohold: 1, far: 1, arm: 'kusari' },
    // 十手：欲張りを罰する（受けの構えが固い＝続けて斬ると弾かれて返される。E.parry と greed で出す）。鉤打ちは鉤が光る（本物の印 'kaeri'）
    jkagi:  { O: 0.26, W: 0.44, S: 0.14, F: 0.28, R: 0.52, w: 0.8, reach: 2.3, lunge: 0.4, shape: 'arc', half: 60, name: '鉤打ち', mark: 'kaeri', arm: 'jitte' },
    jos:    { O: 0.24, W: 0.40, S: 0.26, F: 0.26, R: 0.56, w: 1.1, reach: 2.6, lunge: 0, dash: 1, shape: 'line', lw: 0.6, name: '押し込み', arm: 'jitte' },
    // 鉄扇：扇いだ向き＝次の一打の向き。扇ぎ（打たない。引きと同じ扱い）→ 扇いだ側から一打（数が最初の予兆に出ている＝2 打目は短くてよい）。閉じ扇の突きは閉じたら線
    tsfan:  { O: 0.30, W: 0.50, S: 0.14, F: 0.26, R: 0.50, w: 0.6, reach: 2.6, lunge: 0, shape: 'arc', half: 80, name: '扇ぎ', feint: 1, pull: 0.12, gust: 1, arm: 'tessen' },
    tsuchi: { O: 0.06, W: 0.24, S: 0.15, F: 0.28, R: 0.56, w: 0.9, reach: 2.6, lunge: 0.45, shape: 'arc', half: 70, name: '扇いだ側からの一打', fixed: 1, arm: 'tessen' },
    tstsuki:{ O: 0.24, W: 0.42, S: 0.14, F: 0.26, R: 0.52, w: 0.9, reach: 2.7, lunge: 0.6, shape: 'line', lw: 0.45, form: 'thrust', name: '閉じ扇の突き', arm: 'tessen' },
    // 投げ物（クナイ）：手首の返しの回数＝投げる数（cnt）。扇の三本は三本が同じ拍に届く＝一度の弾き（both）
    kunai:  { O: 0.30, W: 0.50, S: 0.40, F: 0.30, R: 0.60, w: 0.7, reach: 9.5, lunge: 0, shape: 'line', lw: 0.7, form: 'thrust', name: 'クナイ', throw: 1, arrow: 1, cnt: 2, arm: 'kunai' },
    kunai2: { O: 0.05, W: 0.22, S: 0.40, F: 0.30, R: 0.60, w: 0.7, reach: 9.5, lunge: 0, shape: 'line', lw: 0.7, form: 'thrust', name: '二投目', throw: 1, arrow: 1, fixed: 1, arm: 'kunai' },
    kunai3: { O: 0.30, W: 0.56, S: 0.40, F: 0.30, R: 0.62, w: 1.0, reach: 9.5, lunge: 0, shape: 'line', lw: 1.2, form: 'thrust', name: '扇の三本', throw: 1, arrow: 1, both: 1, arm: 'kunai' },
    // ── 第 3 段：勢力の得物（docs/140 §15。統括 2026-12-11：S3 渡り衆・S4 鳶）──
    // 竹棹：間合いが一番遠い（竿先 5m）。点の突きと、水面を掃く低く長い払い。近いと竿尻が返る
    saot:  { O: 0.36, W: 0.70, S: 0.18, F: 0.40, R: 0.80, w: 1.2, reach: 5.2, lunge: 0.3, shape: 'line', lw: 0.4, form: 'thrust', name: '竿先の突き', far: 1, arm: 'sao' },
    saon:  { O: 0.38, W: 0.70, S: 0.24, F: 0.48, R: 0.90, w: 1.4, reach: 5.0, lunge: 0.2, shape: 'arc', half: 120, form: 'sweep', name: '水面を掃く払い', far: 1, arm: 'sao' },
    saok:  { O: 0.08, W: 0.26, S: 0.16, F: 0.32, R: 0.66, w: 1.0, reach: 2.8, lunge: 0.4, shape: 'arc', half: 90, name: '竿尻の返し', mir: 1, fixed: 1, arm: 'sao' },
    // 櫂：広い面。下から掻き上げる（しぶき）と、面で叩き下ろす（溜めが長い）
    kaia:  { O: 0.36, W: 0.66, S: 0.20, F: 0.44, R: 0.84, w: 1.4, reach: 3.5, lunge: 0.5, shape: 'line', lw: 0.7, form: 'slash', name: '掻き上げ', arm: 'kai' },
    kaiu:  { O: 0.44, W: 0.86, S: 0.24, F: 0.50, R: 0.96, w: 1.8, reach: 3.5, lunge: 0.6, shape: 'line', lw: 0.9, form: 'over', name: '面の叩き下ろし', arm: 'kai' },
    kaiu2: { O: 0.10, W: 0.34, S: 0.24, F: 0.50, R: 0.96, w: 1.5, reach: 3.5, lunge: 0.4, shape: 'line', lw: 0.9, form: 'over', name: '掻き上げからの叩き', fixed: 1, arm: 'kai' },
    // 鳶口：鉤を振り下ろして掛ける（縦の線）と、掛けて横へ引く（鉤の向いた側から来る）
    tbk:   { O: 0.38, W: 0.72, S: 0.20, F: 0.44, R: 0.86, w: 1.4, reach: 3.8, lunge: 0.6, shape: 'line', lw: 0.6, form: 'over', name: '鉤の打ち下ろし', arm: 'tobiguchi' },
    tbh:   { O: 0.36, W: 0.66, S: 0.22, F: 0.46, R: 0.88, w: 1.4, reach: 3.8, lunge: 0.4, shape: 'arc', half: 110, form: 'sweep', name: '鉤の引き', arm: 'tobiguchi' },
    tbh2:  { O: 0.10, W: 0.28, S: 0.22, F: 0.46, R: 0.88, w: 1.2, reach: 3.8, lunge: 0.3, shape: 'arc', half: 110, form: 'sweep', name: '掛けてからの引き', mir: 1, fixed: 1, arm: 'tobiguchi' },
    // 掛矢：大槌。担いで止める長さが毎回違う（大太刀の ohold と同じ決まり＝落ちを待つ）。腰の高さの横振り。打って、もう一度上げて打つ
    kyu:   { O: 0.44, W: 0.64, S: 0.30, F: 0.52, R: 1.00, w: 1.9, reach: 3.2, lunge: 0.6, shape: 'line', lw: 0.9, form: 'over', name: '大槌の振り下ろし', ohold: 1, arm: 'kakeya' },
    kyy:   { O: 0.42, W: 0.66, S: 0.30, F: 0.52, R: 1.00, w: 1.8, reach: 3.2, lunge: 0.5, shape: 'arc', half: 110, form: 'sweep', name: '大槌の横振り', arm: 'kakeya' },
    kyu2:  { O: 0.16, W: 0.42, S: 0.30, F: 0.52, R: 1.00, w: 1.6, reach: 3.2, lunge: 0.4, shape: 'line', lw: 0.9, form: 'over', name: '二度目の振り下ろし', fixed: 1, arm: 'kakeya' },
    // ── 表の残り（docs/140 §3.3 の 5・9・10・33・45〜47・49・51・61〜64）：今の得物に足す型 ──
    hkesa: { O: 0.30, W: 0.50, S: 0.18, F: 0.36, R: 0.65, w: 1.0, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '半拍の袈裟', hold: 1 },
    iai2:  { O: 0.06, W: 0.24, S: 0.15, F: 0.34, R: 0.70, w: 1.0, reach: 3.2, lunge: 0.6, shape: 'arc', half: 70, name: '二の太刀', mir: 1, fixed: 1 },
    iaiw:  { O: 0.36, W: 0.70, S: 0.13, F: 0.42, R: 0.75, w: 2.0, reach: 4.4, lunge: 1.2, shape: 'arc', half: 70, name: '歩み抜き', creep: 1.6 },
    ya2:   { O: 0.05, W: 0.34, S: 0.50, F: 0.30, R: 0.70, w: 1.2, reach: 24, lunge: 0, shape: 'line', lw: 0.6, form: 'thrust', name: '二の矢', throw: 1, arrow: 1, fixed: 1 },
    yaS:   { O: 0.34, W: 0.95, S: 0.50, F: 0.30, R: 0.80, w: 1.8, reach: 24, lunge: 0, shape: 'line', lw: 0.6, form: 'thrust', name: '強弓', throw: 1, arrow: 1, av: 1.6 },
    nishi: { O: 0.26, W: 0.46, S: 0.14, F: 0.30, R: 0.56, w: 0.9, reach: 2.4, lunge: 0.3, shape: 'line', lw: 0.5, form: 'thrust', name: '石突き', arm: 'naginata' },
    // 招き返し（S7 の主の第二形、docs/140 §20）：予兆の頭 0.4 秒に片腕の合図（rival_motion の ksig）＋猫掻き。mk.side＝合図の画面の側（−1 左・+1 右）、open＝開いた手（その側から）／拳（反対側から）
    mkoL: { O: 0.64, W: 0.42, S: 0.16, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.35, shape: 'arc', half: 55, name: '招き返し（開いた手・画面の左）', mk: { open: 1, side: -1 } },
    mkoR: { O: 0.64, W: 0.42, S: 0.16, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.35, shape: 'arc', half: 55, name: '招き返し（開いた手・画面の右）', mk: { open: 1, side: 1 } },
    mkfL: { O: 0.64, W: 0.60, S: 0.16, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.35, shape: 'arc', half: 55, name: '招き返し（拳・画面の左）', mk: { open: 0, side: -1 } },
    mkfR: { O: 0.64, W: 0.60, S: 0.16, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.35, shape: 'arc', half: 55, name: '招き返し（拳・画面の右）', mk: { open: 0, side: 1 } },
    // 鈴の数え降り（S7 の主の第一形、docs/140 §20）：越屋根の上で杖の先の鈴を N 回光らせ（0.3 秒ごと、arms.js）、N＋1 拍目に跳び降りて打つ。数を見せる＝cnt（起でも数のまま）
    sdrop1: { O: 0.50, W: 0.62, S: 0.20, F: 0.40, R: 0.90, w: 1.6, reach: 3.6, lunge: 0.6, shape: 'line', lw: 0.7, form: 'over', name: '鈴の数え降り（1）', leap: 1, drop: 1, cnt: 1, suzu: 1 },
    sdrop2: { O: 0.80, W: 0.62, S: 0.20, F: 0.40, R: 0.90, w: 1.6, reach: 3.6, lunge: 0.6, shape: 'line', lw: 0.7, form: 'over', name: '鈴の数え降り（2）', leap: 1, drop: 1, cnt: 2, suzu: 2 },
    sdrop3: { O: 1.10, W: 0.62, S: 0.20, F: 0.40, R: 0.90, w: 1.6, reach: 3.6, lunge: 0.6, shape: 'line', lw: 0.7, form: 'over', name: '鈴の数え降り（3）', leap: 1, drop: 1, cnt: 3, suzu: 3 },
    osaka: { O: 0.42, W: 0.66, S: 0.30, F: 0.50, R: 1.00, w: 1.9, reach: 3.6, lunge: 0.6, shape: 'line', lw: 0.8, form: 'over', name: '坂上の唐竹', leap: 1, drop: 1, arm: 'odachi' },   // 表の 43（S7 組10、越屋根から）：大上段を立てたまま跳び降り、着く所で叩き付ける
    ydrop: { O: 0.30, W: 0.62, S: 0.18, F: 0.40, R: 0.80, w: 1.3, reach: 4.3, lunge: 0.6, shape: 'line', lw: 0.42, form: 'thrust', name: '跳び降り突き', leap: 1, drop: 1, arm: 'yari' },
    ylow:  { O: 0.10, W: 0.36, S: 0.16, F: 0.34, R: 0.70, w: 1.0, reach: 4.3, lunge: 0.4, shape: 'line', lw: 0.42, form: 'thrust', name: '下段突き', fixed: 1, low: 1, arm: 'yari' },
    hassoF:{ O: 0.39, W: 0.75, S: 0.23, F: 0.46, R: 0.86, w: 1.6, reach: 3.0, lunge: 0.6, shape: 'line', lw: 0.75, form: 'over', name: '偽の八相', feint: 1, pull: 0.38, ki: 1 },
    oover2:{ O: 0.42, W: 0.90, S: 0.30, F: 0.50, R: 1.00, w: 1.9, reach: 3.3, lunge: 0.6, shape: 'line', lw: 0.8, form: 'over', name: '二段の止め', ohold: 1 },
    yaL:   { O: 0.34, W: 0.66, S: 0.50, F: 0.30, R: 0.74, w: 1.5, reach: 24, lunge: 0, shape: 'line', lw: 0.9, form: 'thrust', name: '高所の曲射', throw: 1, arrow: 1, av: 0.7, lob: 1 },
    // 来かたの入りの一太刀
    drop: { O: 0.30, W: 0.42, S: 0.24, F: 0.48, R: 0.90, w: 1.6, reach: 2.4, lunge: 0, leap: 1, drop: 1, shape: 'circle', name: '降り斬り' },
    rise: { O: 0.34, W: 0.50, S: 0.20, F: 0.44, R: 0.86, w: 1.4, reach: 2.9, lunge: 0.6, shape: 'line', lw: 0.6, form: 'slash', name: '下からの斬り上げ', rise: 1 },
  };
  // 偽りの予兆（変化。docs/161 案 A、統括 2026-12-14）：構え X が、X の打ちの lead 秒前に技 Y へ替わる。替わった後の予兆は L 秒（min＝予兆の下限 0.35 秒を守る）。
  //   X の頭から vis 秒は必ず X に見せる。p：変化する割合（相手の ov.henka.p が先）。to：X → Y（相手の ov.henka.to が先）。?henka=0 で切る
  const HENKA = { on: !(typeof window !== 'undefined' && window.RIDE && window.RIDE.query && window.RIDE.query.get && window.RIDE.query.get('henka') === '0'), p: 0.35, lead: [0.3, 0.55], L: [0.4, 0.85], min: 0.35, vis: 0.3, lock: 'strike', to: { over: 'kesa', thrust: 'gyaku' } };
  const FEINT = { div: 0.62, mark: 0.62, read: 1 };   // div：予兆（O+W）のどこで偽と本物が分かれるか（0〜1）。本物の印（踏み込み・刃の返り）も同じ所。read：bot が分かれ目を見て構えを取り消す割合に掛ける倍

  // ───────── 型の表（docs/140 §3.3。第 1 段の分） ─────────
  //   band：その句を出す距離（close・near・mid・far）。phrase：トークンの並び（技の名・'approach'・'retreat'）。no：docs/140 §3.3 の番号
  const KATA = {
    // 杖・刀の偽
    t_feint:   { no: 6, arm: 'bo', band: ['near'], phrase: ['tfeint', 'over'], ask: '引いたら待つ' },
    // 槍
    y_tsuki:   { no: 23, arm: 'yari', band: ['near', 'mid'], phrase: ['ytsuki'], ask: '引きの長さ' },
    y_ren:     { no: 24, arm: 'yari', band: ['near', 'mid'], phrase: [['ytsuki2', 'yfol'], ['ytsuki3', 'yfol', 'yfol']], ask: '引きの回数を数える' },
    y_yoko:    { no: 26, arm: 'yari', band: [], phrase: ['yyoko'], ask: '横から点で来る', entry: 'flank' },
    y_tsume:   { no: 27, arm: 'yari', band: ['mid', 'far'], phrase: ['ytsume'], ask: '止めて歩みで詰める' },
    y_harai:   { no: 28, arm: 'yari', band: ['close'], phrase: ['yharai', 'retreat'], ask: '懐に入ると柄で払う' },
    // 薙刀
    n_mawashi: { no: 29, arm: 'naginata', band: ['near', 'mid'], phrase: [['nmawashi'], ['nmawashiL']], ask: '回る向き' },
    n_kiri:    { no: 30, arm: 'naginata', band: ['near', 'close'], phrase: ['nkiri'], ask: '下段から' },
    n_hasso:   { no: 31, arm: 'naginata', band: ['near', 'mid'], phrase: ['nhasso'], ask: '高く長い線' },
    n_mawa2:   { no: 32, arm: 'naginata', band: ['near'], phrase: [['nmawashi', 'nmawaB']], ask: '2 周目は逆回り' },
    // 二刀
    i_cross:   { no: 13, arm: 'nito', band: ['near', 'close'], phrase: [['nicross', 'nicross2']], ask: '右の次に左が一拍遅れて' },
    i_senpu:   { no: 15, arm: 'nito', band: ['near'], phrase: [['nisenpu', 'nisenpu2']], ask: '一周ごとに一つ、2 周' },
    i_hasami:  { no: 16, arm: 'nito', band: ['near'], phrase: ['nihasami'], ask: '両刃が一度に閉じる＝一度の弾き' },
    i_sanren:  { no: 14, arm: 'nito', band: ['close'], phrase: [['quick', 'quick2', 'quick']], ask: '速い三つ（今の猫足と同じ句）', have: 1 },
    // 小太刀
    k_kyo1:    { no: 18, arm: 'kodachi', band: ['near', 'close'], phrase: [['kfeint', 'kgiri']], ask: '刃が返ったら本物' },
    k_kyo2:    { no: 19, arm: 'kodachi', band: ['near'], phrase: [['kfeint', 'kfeint', 'kgiri']], ask: '光るまで待つ' },
    k_tobi:    { no: 20, arm: 'kodachi', band: ['mid'], phrase: ['ktobi'], ask: '低く跳び込む' },
    k_age:     { no: 21, arm: 'kodachi', band: ['near', 'close'], phrase: ['kage'], ask: '下からの線' },
    k_hop:     { no: 22, arm: 'kodachi', band: ['close', 'near'], phrase: [['retreat', 'ktobi']], ask: '離れたら来る' },
    // 第 2 段
    s_fundo:   { no: 34, arm: 'kusari', band: ['mid', 'far'], phrase: ['kfundo'], ask: '円の大きい回し＝遠' },
    s_hiki:    { no: 35, arm: 'kusari', band: ['near', 'mid'], phrase: [['kfundo', 'approach', 'kkama']], ask: '鎖が張ったら近い' },
    s_kama:    { no: 36, arm: 'kusari', band: ['near', 'close'], phrase: [['kkama', 'kkama2']], ask: '円の小さい回し＝近' },
    s_ashi:    { no: 37, arm: 'kusari', band: ['near', 'mid'], phrase: ['kashi'], ask: '路面を這う' },
    s_stop:    { no: 38, arm: 'kusari', band: ['mid', 'far'], phrase: ['kstop'], ask: '回転が止まった時が打ち' },
    j_karame:  { no: 56, arm: 'jitte', band: ['near'], phrase: [['jkagi']], ask: '続けて斬らない（受けが固い）' },
    j_kagi:    { no: 57, arm: 'jitte', band: ['near', 'close'], phrase: ['jkagi'], ask: '鉤が光る' },
    j_os:      { no: 58, arm: 'jitte', band: ['mid'], phrase: ['jos'], ask: '体ごと詰める' },
    f_aogi:    { no: 59, arm: 'tessen', band: ['near'], phrase: [['tsfan', 'tsuchi']], ask: '扇いだ向きから来る' },
    f_tsuki:   { no: 60, arm: 'tessen', band: ['near', 'mid'], phrase: ['tstsuki'], ask: '閉じたら線' },
    n_ni:      { no: 53, arm: 'kunai', band: ['near', 'mid', 'far'], phrase: [['kunai', 'kunai2']], ask: '返しの回数' },
    n_san:     { no: 54, arm: 'kunai', band: ['near', 'mid', 'far'], phrase: ['kunai3'], ask: '三本が一度に＝一度の弾き' },
    n_tobi:    { no: 55, arm: 'kunai', band: ['mid'], phrase: [['kunai', 'kunai2', 'approach', 'ktobi']], ask: '投げた後に詰める' },
    w_sao:     { no: 65, arm: 'sao', band: ['near', 'mid', 'far'], phrase: ['saot'], ask: '竿先が点で来る（遠い）' },
    w_nagi:    { no: 66, arm: 'sao', band: ['mid', 'far'], phrase: ['saon'], ask: '低く長い払い' },
    w_kaeshi:  { no: 67, arm: 'sao', band: ['near', 'close'], phrase: [['saot', 'saok']], ask: '突いた後、竿尻が返る' },
    w_kaia:    { no: 68, arm: 'kai', band: ['near', 'mid'], phrase: ['kaia'], ask: '下から掻き上げる' },
    w_kaiu:    { no: 69, arm: 'kai', band: ['near', 'mid'], phrase: ['kaiu'], ask: '広い面が高く上がって長く溜める' },
    w_kairen:  { no: 70, arm: 'kai', band: ['near'], phrase: [['kaia', 'kaiu2']], ask: '掻き上げた櫂がそのまま上から来る' },
    t_kake:    { no: 71, arm: 'tobiguchi', band: ['near', 'mid'], phrase: ['tbk'], ask: '鉤が上から縦に来る' },
    t_hiki:    { no: 72, arm: 'tobiguchi', band: ['near', 'mid'], phrase: ['tbh'], ask: '鉤の向いた側から横に来る' },
    t_ren:     { no: 73, arm: 'tobiguchi', band: ['near'], phrase: [['tbk', 'tbh2']], ask: '掛けた後、引きが逆から来る' },
    k_uchi:    { no: 74, arm: 'kakeya', band: ['near', 'mid'], phrase: ['kyu'], ask: '担いだ槌の落ちを待つ' },
    k_yoko:    { no: 75, arm: 'kakeya', band: ['near'], phrase: ['kyy'], ask: '腰の高さの重い横振り' },
    k_ni:      { no: 76, arm: 'kakeya', band: ['near'], phrase: [['kyu', 'kyu2']], ask: '打った後、もう一度上がる' },
    t_ashi:    { no: 5, arm: 'teiso', band: ['near'], phrase: ['sweep'], ask: '低い扇' },
    t_renfeint:{ no: 62, arm: 'teiso', band: ['near'], phrase: [['kesa', 'gyakuF', 'tfeint']], ask: '句の中の偽' },
    m_hkesa:   { no: 9, arm: 'mufu', band: ['near', 'close'], phrase: ['hkesa'], ask: '頂点で一拍待つ' },
    m_mawari:  { no: 10, arm: 'mufu', band: ['near', 'mid'], phrase: [['circ', 'kesa']], ask: '横から来る' },
    i_ni:      { no: 46, arm: 'iai', band: ['near', 'mid'], phrase: [['iai', 'iai2']], ask: '抜いた後、納めずに返す' },
    i_ayumi:   { no: 47, arm: 'iai', band: ['mid'], phrase: ['iaiw'], ask: '歩幅が詰まった所' },
    a_ni:      { no: 49, arm: 'yumi', band: ['close', 'near', 'mid', 'far'], phrase: [['ya', 'ya2']], ask: '二本目は短い' },
    a_tsuyo:   { no: 51, arm: 'yumi', band: ['close', 'near', 'mid', 'far'], phrase: ['yaS'], ask: '引き絞りの長さ＝速い矢' },
    n_ishi:    { no: 33, arm: 'naginata', band: ['near', 'close'], phrase: [['nishi', 'nmawaB']], ask: '近い突きの後に遠い円' },
    n_mawari:  { no: 63, arm: 'naginata', band: ['near', 'mid'], phrase: [['circ', 'nmawashi']], ask: '回った側の逆から来る' },
    f_uke:     { no: 61, arm: 'tessen', band: ['near'], phrase: ['tstsuki'], ask: '開いたら斬らない（扇で受けて返す）' },
    y_drop:    { no: 64, arm: 'yari', band: ['near', 'mid'], phrase: ['ytsuki'], ask: '上から点（跳び降りの突き）' },
    i_surechigai: { no: 45, arm: 'iai', band: ['near', 'mid'], phrase: ['iai'], ask: '並走から抜く' },
    y_kodan:   { no: 25, arm: 'yari', band: ['near', 'mid'], phrase: [['ytsuki', 'ylow']], ask: '高さが変わる（面突きの次は下段）' },
    m_hfeint:  { no: 12, arm: 'mufu', band: ['near', 'mid'], phrase: [['hassoF', 'gyaku']], ask: '引きを見る（偽の八相の後に逆袈裟）' },
    o_nidan:   { no: 42, arm: 'odachi', band: ['near', 'mid'], phrase: ['oover2'], ask: '止め → さらに上げ → 落ち' },
    o_saka:    { no: 43, arm: 'odachi', band: ['near', 'mid'], phrase: ['oover'], ask: '坂の上から重く（入りの唐竹）' },
    a_kyoku:   { no: 50, arm: 'yumi', band: ['close', 'near', 'mid', 'far'], phrase: ['yaL'], ask: '高く上がる矢（落ちるまでが長い）' },
    // 来かた（入りの一太刀）：型として数える物（drop・rise は得物を問わない入り）
    e_drop:    { no: 0, arm: '', band: [], phrase: ['drop'], ask: '影が大きくなったら降りて来る', entry: 'drop' },
    e_rise:    { no: 0, arm: '', band: [], phrase: ['rise'], ask: '縁に手が掛かったら下から', entry: 'rise' },
  };

  // ───────── 得物の土台（ENEMY に足す。間合い・間は得物で決まる） ─────────
  //   kata：既定の型の並び（stages の敵が kata を書けば、それで置き換える）。mark：この相手の本物の印（偽を持つ相手は全部の本物に付く）
  const base = (o) => Object.assign({ tempo: 1.0, lat: [0.4, 0.9], pause: [0.45, 0.75], read: 0.2, counter: 0.1, parry: 0.12, brk: 1.1, phases: 1, turn: 170, greed: false, delay: 0, dmg: 1.0, away: 0.35, hop: 1.8 }, o);
  const ENEMY = [
    base({ id: 'yari', name: '槍', wpn: 'yari', heft: 1.1, pref: 4.0, lat: [0.3, 0.6], pause: [0.5, 0.8], away: 0.55, hop: 2.4, kata: ['y_tsuki', 'y_ren', 'y_tsume', 'y_harai'], big: ['ytsuki3', 'yfol', 'yfol'] }),
    base({ id: 'naginata', name: '薙刀', wpn: 'naginata', heft: 1.4, pref: 3.7, lat: [0.4, 0.8], pause: [0.55, 0.85], turn: 150, away: 0.4, kata: ['n_mawashi', 'n_kiri', 'n_hasso', 'n_mawa2'], big: ['nmawashi', 'nmawaB'] }),
    base({ id: 'nito', name: '二刀', wpn: 'nito', heft: 0.7, pref: 3.0, lat: [0.8, 1.4], pause: [0.3, 0.55], read: 0.35, parry: 0.18, turn: 210, kata: ['i_cross', 'i_hasami', 'i_senpu', 'i_sanren'], big: ['nicross', 'nicross2', 'nihasami'] }),
    base({ id: 'kodachi', name: '小太刀', wpn: 'kodachi', heft: 0.5, pref: 2.7, lat: [1.0, 1.6], pause: [0.2, 0.42], read: 0.45, parry: 0.2, brk: 1.25, turn: 240, away: 0.6, hop: 2.6, mark: 'kaeri', kata: ['k_kyo1', 'k_tobi', 'k_age', 'k_hop', 'k_kyo2'], big: ['kfeint', 'kgiri', 'kage'] }),
    base({ id: 'kusari', name: '鎖鎌', wpn: 'kusari', heft: 0.8, pref: 5.0, lat: [0.4, 0.8], pause: [0.5, 0.8], away: 0.6, hop: 2.6, kata: ['s_fundo', 's_kama', 's_hiki', 's_ashi'], big: ['kfundo', 'approach', 'kkama'] }),
    base({ id: 'jitte', name: '十手', wpn: 'jitte', ukk: { p: 0.5 }, heft: 0.6, pref: 2.6, lat: [0.5, 1.0], pause: [0.35, 0.6], parry: 0.32, counter: 0.3, greed: true, turn: 220, kata: ['j_karame', 'j_kagi', 'j_os'], big: ['jkagi', 'jos'] }),
    base({ id: 'tessen', name: '鉄扇', wpn: 'tessen', heft: 0.5, pref: 2.8, lat: [0.8, 1.4], pause: [0.3, 0.55], read: 0.35, turn: 230, kata: ['f_aogi', 'f_tsuki'], big: ['tsfan', 'tsuchi', 'tstsuki'] }),
    base({ id: 'kunai', name: '投げ物', wpn: 'kunai', heft: 0.3, pref: 7.0, lat: [0.6, 1.2], pause: [0.5, 0.85], away: 0.7, hop: 3.0, kata: ['n_ni', 'n_san', 'n_tobi'], big: ['kunai3'] }),
    base({ id: 'sao', name: '竹棹', wpn: 'sao', heft: 1.0, pref: 4.6, lat: [0.4, 0.8], pause: [0.5, 0.8], away: 0.5, hop: 2.2, kata: ['w_sao', 'w_nagi', 'w_kaeshi'], big: ['saot', 'saok'] }),
    base({ id: 'kai', name: '櫂', wpn: 'kai', heft: 1.5, pref: 3.4, lat: [0.4, 0.8], pause: [0.55, 0.85], turn: 150, kata: ['w_kaia', 'w_kaiu', 'w_kairen'], big: ['kaia', 'kaiu2'] }),
    base({ id: 'tobiguchi', name: '鳶口', wpn: 'tobiguchi', heft: 1.3, pref: 3.6, lat: [0.4, 0.8], pause: [0.5, 0.8], kata: ['t_kake', 't_hiki', 't_ren'], big: ['tbk', 'tbh2'] }),
    base({ id: 'kakeya', name: '掛矢', wpn: 'kakeya', heft: 1.8, pref: 3.1, lat: [0.5, 0.9], pause: [0.6, 0.9], turn: 140, kata: ['k_uchi', 'k_yoko', 'k_ni'], big: ['kyu', 'kyu2'] }),
  ];

  // ───────── 来かた（登場の道）：入りの一太刀を持つ ─────────
  //   drop：前の高い所（屋根・塀の上 h m）に現れ、縁で沈んでから降りて斬る。影は路面に出る（present.js の影の板）。降りの予兆は画の内で 0.6 秒以上。
  //   flank：後ろの脇から来て、横に並んで走り（x＝side×2.2）、横向きの構えから突く。画の内に入ってから予兆を始める。
  //   rise：前の道の縁の下（橋・段）から手が掛かり（hand 秒）、跳び上がって斬り上げる。
  const ARRIVE = {
    drop:  { kind: 'drop', z0: 16, v0: -7, z1: 6.2, v1: -1.5, T1: 0.9, T2: 0.55, x0: 2.6, x1: 1.6, xT: 0.4, yaw0: Math.PI, turnT: 0, lead: 0.4, h: 2.4, crouch: 0.35, entry: 'drop' },
    flank: { kind: 'flank', z0: -16, v0: 11, z1: -1.2, v1: 1.5, T1: 1.0, T2: 0.8, x0: 2.6, x1: 2.2, xT: 0.6, yaw0: 0, turnT: 0.5, lead: 0.4, zE: 0.9, entry: 'yyoko', side: 1 },
    rise:  { kind: 'rise', z0: 9, v0: -6, z1: 4.6, v1: -1, T1: 0.7, T2: 0.5, x0: 2.9, x1: 2.4, xT: 0.4, yaw0: Math.PI, turnT: 0, lead: 0.3, h: -1.3, hand: 0.55, entry: 'rise' },
  };

  // ───────── 組の連携（囲みの組に足す。番は一人のまま） ─────────
  //   handoff（受け渡し）：番の差の終わりに、待ち手が前へ出て構え直しを省いて予兆を始める（差で欲張ると次の予兆に食われる）。
  //   otori（囮）：番が予兆を始めた時、画に居る待ち手が出る素振り（踏み込みの足と音だけ。打たない）
  const TEAM = { handoff: { lead: 0.35, regard: 0.15 }, otori: { at: 0.08, go: 0.9 } };

  // ───────── 第 1 段の置き場（docs/140 §6.2 の仮置き）：stages.js の組を差し替える（?moves=0 なら差し替えない） ─────────
  //   キー＝ステージの番号、値＝{ 組の番号（0 始まり）: 置き換える foes の配列の上書き }。foes の各行は stages.js と同じ書き方に kata・arrive・team を足せる。
  //   承（新しい得物を単体・遅めの tempo）→ 転（別の句・来かた・連携）→ 試練で混ぜる。各ステージの組1・2・6・10・ボスは触らない（導入・遊びの型・解放・ボス）
  // 承（初出の単体）は、結の大技（E.big）もその型の句にする＝まだ見せていない型を大技で先に出さない
  const PLACE = {
    // S7 甍の道（ST7）：組8 降り打ち＝脇の高い段から跳び降りて斬る（段の高さ・側は terrain.ledges() から。無ければ 1.6m）
    //   第 2 段（docs/140 §13.5。EA の docs/139 §6 の役に合わせる）：組2 扇＝鉄扇の初出（扇いだ向き・閉じたら線）、組8 屋根走り＝投げ物が越屋根から降りる（投げてから詰める）、組9 鎖鎌＋薙刀（回りの溜めと大回しの溜め。最難）
    7: { 1: { foes: [{ b: 'tessen', ov: { tempo: 1.08 }, arrive: 'pass', kata: ['f_aogi', 'f_tsuki'] }] },
         5: { patch: { 0: { lane: 'terrain' } } },   // 組6 峠の帯（ST7 2026-12-11：道より 1.0m 高い屋根の帯、T.laneAt）：守りの薙刀が高い帯を並走し、跳び降りて打つ
         6: { patch: { 0: { b: 'tessen', ov: { parry: 0.45, counter: 0.4 }, kata: ['f_tsuki', 'f_uke'] } } },   // 表の 61：扇＋武者の扇＝開いた扇で受けて返す（続けて斬らない）
         7: { team: 'handoff', foes: [{ b: 'kakeya', ov: { tempo: 1.04 }, arrive: 'drop', path: { h: 1.6 }, ledge: 1, remount: { gap: 3.5 }, kata: ['k_uchi', 'k_yoko'] }, { b: 'tobiguchi', ov: { tempo: 1.04 }, arrive: 'front', side: -1, remount: { gap: 3.5 }, kata: ['t_kake', 't_hiki'] }] },   // 組8 降り打ち（ST7 の越屋根 4 つ、h 1.6）：鳶の客の受け渡し。掛矢が段から降りて入り、二人とも次の段が流れて来たら跳び上がって降り打つ（段へ戻る、docs/140 §19）。前は投げ物 1 人
         8: { foes: [{ b: 'yari', ov: { tempo: 1.02 }, arrive: 'drop', path: { h: 1.6 }, ledge: 1, entry: 'ydrop', kata: ['y_drop', 'y_tsuki'] }, { b: 'kusari', ov: { tempo: 1.0 }, arrive: 'front', side: 1, kata: ['s_hiki', 's_stop', 's_kama'] }] },   // 表の 64（組9 の頭の越屋根、ST7 f8a6543）：槍が越屋根から跳び降りて突く。続いて鎖鎌（前の薙刀は組6 に居る）
         9: { patch: { 0: { b: 'odachi', ov: { tempo: 1.0 }, arrive: 'drop', path: { h: 1.6 }, ledge: 1, entry: 'osaka', kata: ['o_saka'] } } },   // 表の 43（組10 の頭の越屋根）：大太刀が越屋根の上から唐竹で入る
         boss: { arrive: 'drop', path: { h: 1.6 }, ledge: 1, entry: 'sdrop1', remount: { gap: 3.5, entry: ['sdrop1', 'sdrop2', 'sdrop3'] }, kuh: { 2: { count: 3 } }, ov: { suzu: 1, brk: 1.15 } } },   // 鈴の頭（docs/140 §20）：第一形＝越屋根から入り（数え 1）、越屋根へ戻って数え降り（1〜3）。第二形＝招き返し（combat の think）
    // S6 影追いの石段（体は ST6 の表のまま定速会の見本 A。得物＝役は型で替える。遊ぶ順の 2 番目。統括 2026-12-10：新しい型の最初の置き場。宮守の得物＝鉾の突き・薙刀・石段番の棒の交互）
    6: { 0: { patch: { 0: { kata: ['t_ashi'], kataAdd: true } } },
         4: { patch: { 0: { ov: { dmg: 1.5 } } } }, 9: { patch: { 0: { ov: { dmg: 1.3 } } } }, boss: { ov: { dmg: 1.75 } },   /* 序の 2 つ目の段差を下げる（docs/161 §12、統括 2026-12-14）：human が中の S2・S3 より難しかった。組5 1.84→1.5、組10 1.97→1.3（解放に戻す）、主 1.95→1.75 */
         3: { foes: [{ b: 'yari', ov: { tempo: 1.14, big: ['ytsuki'] }, arrive: 'front', side: 1, kata: ['y_tsuki'] }] },   // 承：鉾（槍）の一突きを単体で
         2: { foes: [{ b: 'naginata', ov: { tempo: 1.12, big: ['nhasso'] }, arrive: 'front', side: -1, kata: ['n_hasso', 'n_kiri'] }] },   // 承：薙刀を単体で、八相の振り下ろしと下段からの斬り上げ（大回しは S3 で初めて）
         5: { team: 'handoff', foes: [{ b: 'sao', ov: { tempo: 1.08 }, arrive: 'front', side: -1, lane: 'terrain', kata: ['w_sao', 'w_nagi'] }, { b: 'kai', ov: { tempo: 1.08 }, arrive: 'front', side: -1, lane: 'terrain', kata: ['w_kaia', 'w_kaiu'] }] },   // 高さの理（統括 2026-12-11）：渡り衆の客＝竹棹と櫂が水路（地形の T.laneAt）の中を並走し、跳び上がって打つ（竹棹は竿で、櫂は水を掻いて）。帯が無ければ道を走る   // 組6 水路沿いの上の道（ST6）：帯の位置・深さは地形の T.lane（terrain.lanes）だけが持つ（統括 2026-12-10）。帯がある時、相手は 1.2m 下の水路を並走し、予兆の間に跳び上がって斬る。弾くと水路へ落ち戻る＝主人公が高い側（高さの理）。得物は知っている杖（新しいのは来かただけ）
         7: { team: 'handoff', first: 1, hpK: 1.4, foes: [{ b: 'teiso', ov: { tempo: 1.02, brk: 1.0 }, arrive: 'front', side: 1 }, { b: 'teiso', ov: { tempo: 1.02, brk: 0.9 }, arrive: 'front', side: -1 }] } },   // 受け渡し（初出）：石段番の棒の交互打ち。first＝組の最初の差は必ず受け渡しで終える（統括 2026-12-10）。見た目・被害は S6 の表のまま
    2: { 2: { foes: [{ b: 'nito', ov: { tempo: 1.12, dmg: 1.2, big: ['nicross', 'nicross2'] }, arrive: 'front', side: 1, look: 'nekoS', kata: ['i_cross'] }] },   // 承：二刀を単体で、交差の二連だけ
         4: { foes: [{ b: 'kodachi', ov: { tempo: 1.1, dmg: 1.3 }, arrive: 'drop', side: -1, look: 'nekoG', mod: { type: 'siege', count: 4, release: 'gust' }, kata: ['k_kyo1', 'k_age'] }] },   // 転：小太刀（虚 → 本）が軒から降りる
         1: { foes: [{ b: 'kunai', ov: { tempo: 1.1 }, arrive: 'front', side: 1, kata: ['n_ni'] }] },   // 第 2 段：投げ物の初出（手首を返す回数＝投げる数。二投だけ）
         6: { foes: [{ b: 'kusari', ov: { tempo: 1.1 }, arrive: 'front', side: 1, kata: ['s_fundo', 's_kama'] }] },   // 第 2 段：鎖鎌の初出（輪の大きさ＝遠か近か。EA：鎖鎌は猫足と影の得物＝猫足の S2 で初出。統括 2026-12-11）。猫足 2 人の duo を 1 人に
         7: { patch: { 1: { kata: ['o_nidan'], kataAdd: true } } },   // 表の 42：定速会＋大太刀の大太刀に二段の止め
         8: { team: 'otori', foes: [{ b: 'nito', ov: { tempo: 1.0, dmg: 1.5 }, arrive: 'front', side: -1, look: 'nekoB', kata: ['i_cross', 'i_hasami', 'i_sanren'] }, { b: 'kodachi', ov: { tempo: 1.0, dmg: 1.5 }, arrive: 'front', look: 'nekoG', kata: ['k_kyo1', 'k_tobi', 'k_hop'] }] } },   // 試練：二刀と小太刀の混ぜ（囮）
    //   第 3 段（docs/140 §15）：S3 は渡り衆の河原＝組1 竹棹（初出）・組4 櫂（初出）・組9 竹棹＋櫂の受け渡し。詰め突き（27）は S4 組7 から組3 の槍へ
    3: { boss: { kuh: { 1: { count: 2 }, 2: { count: 3 } } },   /* 中盤の主：第二形の頭に光だけの短い句（変化なし。光を待つを先に教える。docs/161 §9、統括 2026-12-14） */
         1: { patch: { 0: { arrive: 'flank', entry: 'iai', kata: ['i_surechigai', 'i_ni', 'i_ayumi'] } } },   // 表の 45〜47：居合の擦れ違いの抜き（並走から）・二の太刀・歩み抜き
         0: { foes: [{ b: 'sao', ov: { tempo: 1.1 }, arrive: 'front', side: -1, kata: ['w_sao', 'w_nagi'] }] },
         3: { foes: [{ b: 'kai', ov: { tempo: 1.08 }, arrive: 'front', side: 1, kata: ['w_kaia', 'w_kaiu'] }] },
         8: { team: 'handoff', foes: [{ b: 'sao', ov: { tempo: 1.02 }, arrive: 'front', side: -1, kata: ['w_sao', 'w_kaeshi'] }, { b: 'kai', ov: { tempo: 1.02 }, arrive: 'front', side: 1, kata: ['w_kaiu', 'w_kairen'] }] },
         2: { foes: [{ b: 'yari', ov: { tempo: 1.1, dmg: 1.2 }, arrive: 'front', side: 1, kata: ['y_tsuki', 'y_ren', 'y_tsume', 'y_kodan'] }] },   // 転：槍（S6 で一突きを見た後）の連突き（数の予兆）
         4: { foes: [{ b: 'yari', ov: { tempo: 1.05, dmg: 1.3 }, arrive: 'flank', mod: { type: 'siege', count: 4, release: 'gust' }, kata: ['y_yoko', 'y_ren', 'y_harai'] }] },   // 転：並走の横突きから、連突き
         7: { foes: [{ b: 'naginata', ov: { tempo: 1.1, dmg: 1.35 }, arrive: 'rise', kata: ['n_mawashi', 'n_kiri'] }] },
         5: { foes: [{ b: 'kunai', ov: { tempo: 1.06 }, arrive: 'front', side: 1, look: 'tsubame', kata: ['n_san', 'n_tobi'] }] } },   // 第 2 段：渡り衆の燕の投げ刃（扇の三本＝一度の弾き、投げてから詰める。EA docs/139：燕＝投げ刃＋短刀。統括 2026-12-11）。猫足と燕の 2 人の組を 1 人に   // 承：薙刀が橋の下から上がる（大回し）
    4: { 5: { pair: 1, patch: {} },   /* 重ねの組（docs/161 §13.9）：S4 の中ほど（組6）。既定では使わない（S4 は偽の崩れだけ、§14.7。?pairst=4,5 で入る） */
         8: { patch: [{ ov: { henka: { ki: 1 } } }] }, boss: { ov: { henka: { p: 0.5, ki: 1 }, phases: 3 }, mod3: { type: 'siege', count: 6, release: 'gust', ku: 1, phase: 3 } },   /* 第一形の頭の句は外した（S4 が S5 より難しくなり、下限すれすれ。docs/161 §11） */   /* 第三形＝受け切りの句（docs/161 §8）：斬れない 5〜6 手、中に変化（A）と光で読む溜め（B）。受け切ると大きく崩れる */   /* 偽りの予兆（docs/161 案 A）：組9 の 1 人目と主（第一形。闇の中では替わらない） */
         2: { foes: [{ b: 'teiso', ov: { tempo: 1.04, pause: [0.4, 0.66], dmg: 1.3, mark: 'fumi' }, arrive: 'front', look: 'sabi', kata: ['t_feint', 't_renfeint'], kataAdd: true }] },   // 表の 62（句の中の偽）も：S6 組5 では novice・human とも負けが跳ねた（21%）＝偽を習った S4 で   // 偽の振りかぶり（杖）
         3: { foes: [{ b: 'kakeya', ov: { tempo: 1.06 }, arrive: 'front', side: 1, kata: ['k_uchi', 'k_yoko'] }] },   // 第 3 段：鳶の掛矢（初出）。薙刀の 2 周目（32）は S7 組9 へ   // 薙刀の 2 周目は逆回り
         0: { foes: [{ b: 'tobiguchi', ov: { tempo: 1.08 }, arrive: 'front', side: -1, kata: ['t_kake', 't_hiki'] }] },   // 第 3 段：鳶の鳶口（初出）。鎖鎌の引き・足払いは S5 組2 の影の鎖鎌へ
         1: { foes: [{ b: 'jitte', ov: { tempo: 1.08 }, arrive: 'pass', kata: ['j_kagi', 'j_karame', 'j_os'] }] },   // 第 2 段：十手の初出（鉤の返り・欲張りを罰する・押し込み）。EA では定速会の十手持ち＝S4（鳶）の客（S1 は教えのステージで novice を下げない。統括 2026-12-11）。見た目は kumi.js の十手持ち
         6: { team: 'handoff', foes: [{ b: 'tobiguchi', ov: { tempo: 1.0 }, arrive: 'pass', kata: ['t_kake', 't_ren'] }, { b: 'kakeya', ov: { tempo: 1.0 }, arrive: 'front', kata: ['k_uchi', 'k_ni'] }] } },   // 試練：鳶口と掛矢の受け渡し（鳶の組）
    5: { boss: { ov: { henka: { p: 0.5, ki: 1, to: { over: 'kesa', thrust: 'gyaku', kesa: 'pierce', pierce: 'gyaku' } }, phases: 3 }, mod3: { type: 'siege', count: 6, release: 'gust', ku: 1, phase: 3 }, kuh: { 1: { count: 3 } } },   /* 第二形の頭の句は外した（novicevk が重ねなしでも 600 回で 4.5%＝下限を割った。docs/161 §13.9） */   /* 終の最後：S4 と同じく第一形の頭と第三形に句（変化あり） */
         0: { patch: { 0: { kata: ['m_hkesa', 'm_mawari'], kataAdd: true } } },   // 表の 9・10：影の刀の半拍の袈裟と回り込みの薙ぎ
         6: { pair: 1, patch: { 0: { kata: ['m_hfeint'], kataAdd: true } } },
         9: { patch: { 1: { ov: { dmg: 1.3 } } } },   /* 組10 を解放に戻す（docs/161 §13.9）：連斬の 2 人目（入りの一太刀）2.01→1.3＝他の 2 人と同じ。novicevk は 10-3 で 64% 負けていた（傷の持ち越し） */   /* 重ねの組（?pair=1 の時だけ。docs/161 §13.9）：S5 の中ほど */   // 表の 12：影の刀の偽の八相 → 逆袈裟（1 人にして型だけにすると novice の負けが 54%＝戻した。2 人の交代と起の 2 手で偽はまれにしか出ない）
         8: { patch: { 1: { kata: ['a_kyoku', 'a_ni'] } } },   // 表の 50：高所の弓の曲射   // 表の 9・10：影の刀の半拍の袈裟と回り込みの薙ぎ
         2: { patch: { 1: { kata: ['a_ni', 'a_tsuyo'] } } },   // 表の 49・51：弓の二の矢・強弓
         1: { foes: [{ b: 'kusari', ov: { tempo: 1.04 }, arrive: 'pass', kata: ['s_stop', 's_ashi', 's_hiki'] }] },   // 第 2 段：影の鎖鎌（回りが止まった時が打ち）
         4: { team: 'handoff', foes: [{ b: 'kodachi', ov: { tempo: 0.98, dmg: 1.6 }, arrive: 'drop', kata: ['k_kyo2', 'k_hop', 'k_age'] }, { b: 'nito', ov: { tempo: 0.98, dmg: 1.6 }, arrive: 'front', kata: ['i_senpu', 'i_hasami'] }] } },   // 試練：小太刀の虚・虚 → 本と二刀の旋風（受け渡し）
  };

  const K = { MOVES, FEINT, HENKA, KATA, ENEMY, ARRIVE, TEAM, PLACE };
  // 型の並びから、距離ごとの技の表（close・near・mid・far）を作る。句は配列（[[…],[…]]）なら一つずつ別の句
  K.lists = (ids) => { const out = {}; for (const id of ids || []) { const k = KATA[id]; if (!k) continue; const ph = Array.isArray(k.phrase[0]) ? k.phrase : [k.phrase];
    for (const b of k.band) for (const p of ph) (out[b] = out[b] || []).push(p.slice()); }
    if (out.close && !out.near) out.near = out.close.map((p) => p.slice());
    if (!out.mid) out.mid = [['approach']]; else out.mid.push(['approach']);
    if (!out.far) out.far = [['approach']]; else out.far.push(['approach']);
    if (!out.near) out.near = [['approach']];
    return out; };
  // 数え方（docs/140 §2）：型の表の番号を持つ物の数（今ある have と新しい物）
  K.count = () => { const ks = Object.values(KATA).filter((k) => k.no > 0); return { all: ks.length, have: ks.filter((k) => k.have).length, fresh: ks.filter((k) => !k.have).length }; };
  R.kata = K;
  if (typeof module !== 'undefined' && module.exports) module.exports = K;
})();
