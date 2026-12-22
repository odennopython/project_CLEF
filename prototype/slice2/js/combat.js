// combat.js（slice2、docs/77・docs/78）：縦画面・片手。操作は旧作『風の伝説』（docs/13 の表）：下へはじく＝構え（直前なら弾き）／左右＝避け（直前なら見切り）／上＝斬り（弾き・見切りの直後は反撃、崩れたら一閃）。
//   2026-12-02 オーナーの指示「操作は風の伝説に戻す」で、kaze の「触れる＝弾く」「下＝退く」「置いて引く＝滑る」は外した（S.touch＝構えの入口は残し、下のはじきから呼ぶ。bot は滑らない）。位置は 踏み込み・避け・押し合い・相手の動き から生まれる。
// 規則は prototype/kaze/index.html の makeSim を数値ごとそのまま移した（調整値 DEF・技 MOVES・自分の技 PA・崩し BRK・相手 ENEMY・bot）。
// 足した物は 3 つだけ（どれも o.gate／o.flow の時だけ働く）：
//   (1) 戦いの間の門（o.gate）：次の戦いは、暗転の中で相手と区画を替えてから S.next() で始める
//   (2) 流れの先に立つ（o.flow）：街は −z へ流れ続ける。相手は流れの先に立ちたがる（軸が進行方向から外れたら戻る向きへ回る／背後へ回ったら脇を抜けて前へ出る）
//   (3) 通り抜け（突進・刃乗り）で 180° 入れ替わった時は、カメラをなじませずに切る（docs/77 §3.3）
// 座標：模擬の (x, z)＝道の横・進行方向（+z が前）。絵（present.js）は乗り物の座標 (x, 0, −z) へ写す。
// 2026-12-03（docs/78 §14、docs/01「モーションと UI の方針」）：**相手の技は全て弾ける**（赤い弾けない技・刃乗りは廃止。技の違いは形・速さ・間・リズム）。弾いて反撃が主軸、左右の避けは「削らない代わりに脇へ回る」別の選択肢。
//   **画面に言葉を出さない**：札・技名・教えの文・助言を ui へ送らない。結果は出来事（R.bus の 'k'）として絵・音へ渡すだけ。教えは時間の止め（S.hold）と指の形（ui.js）だけ。
// ここは「規則・進行・指・bot・状態」だけ。絵・光・カメラは present.js／cam.js／fx.js が模擬の出来事（R.bus の 'k'）を読んで作る。
(() => {
'use strict';
const R = window.RIDE, Cm = R.combat = R.combat || {}, Q = R.query;
// ボスの値の組（docs/121 C-19、統括の方針：無傷から 1 回で倒れるのは欲張りへの返しだけ・novice の勝ちが S1→S5 で下がる並び）。既定では掛からない。?bossv=1＝長さで釣り合い、?bossv=2＝ボス戦の命の戻りを絞って長さを抑える。
//   bd＝ボスの被害の倍（両方の形。唐竹・突進・跳びが 100 未満、返しは 100 以上になる 1.87 前後へ）、b1w／mixw＝第一形／第二形の崩れにくさ、brg＝ボス戦の命の戻りの倍、bph＝形の替わりで戻る量。query に同じ名があればそちらが勝つ
const BOSSV = { 1: { 1: 'bd=0.95&b1w=0.5&mixw=0.5', 2: 'bd=0.742&b1w=0.35&mixw=0.65', 3: 'bd=0.954&mixw=0.65' },
  2: { 1: 'bd=0.95&brg=0.25&bph=0&b1w=0.85&mixw=0.85', 2: 'bd=0.742&brg=0.25&bph=0&b1w=0.35&mixw=0.7', 3: 'bd=0.954&brg=0.25&bph=0&mixw=0.75', 4: 'brg=0.25&bph=0&mixw=0.35', 5: 'b1d=0.75&b1w=0.18&brg=0.25&bph=0' } };   // 2（C-20、統括の決定）：novice の目安 S1 66・S2 57・S3 51・S4 45・S5 41%。S5 は返しだけが 1 回で倒れる（第一形の被害 0.75。居合の 1 拍は今のまま）
{ const bq = Q && Q.get && Q.get('bossv'), sn = R.stages && R.stages.current && R.stages.current.n, bv = bq || (sn ? '2' : null), sv = bv && BOSSV[bv] && BOSSV[bv][sn]; if (sv && Q && Q.set) new URLSearchParams(sv).forEach((v, k) => { if (!Q.has(k)) Q.set(k, v); }); }   // 既定（C-20・C-21、統括の決定）：五つ全部 2。?bossv=0 で五つ全部が前
// ───────────────────────── 調整値（?tune でスライダー） ─────────────────────────
const DEF = {
  // 移動（スケート）
  vmax: [4.6, 2, 9, 0.1, '滑る速さ m/s'], accel: [15, 3, 40, 1, '加速 1/s'], fric: [1.4, 0.2, 6, 0.1, '惰性の減り 1/s'],
  roadW: [9, 5, 16, 0.5, '道の幅 m'], minGap: [1.35, 0.8, 2, 0.05, '詰められる限界 m'],
  // 指
  flickPx: [20, 8, 48, 1, 'スワイプの距離 px'], flickMs: [150, 60, 300, 5, 'スワイプと見なす時間 ms'], stickR: [56, 24, 120, 2, '引く幅（最高速）px'],
  // 弾き（旧作：perfectGuard 290 / spamGuard 140 / guardWin 450 / lateGrace 80）
  parryWin: [0.36, 0.1, 0.5, 0.01, '弾きの窓（前）s'], late: [0.12, 0, 0.2, 0.01, '遅れの許し s'], perfEarly: [0.06, 0.02, 0.15, 0.005, '一拍（前）s'], perfLate: [0.05, 0.02, 0.15, 0.005, '一拍（後）s'],
  guardWin: [0.45, 0.2, 0.8, 0.01, '受けの窓 s'], spamGap: [0.38, 0.1, 0.8, 0.01, '連打と見なす間 s'], spamWin: [0.14, 0.05, 0.3, 0.01, '連打時の窓 s'],
  dodgeWin: [0.32, 0.1, 0.6, 0.01, '抜けの窓 s'], perfDodge: [0.18, 0.05, 0.3, 0.01, '見切りの窓 s'],
  // 差（弾いた後に斬れる時間）
  counterWin: [0.95, 0.4, 2, 0.05, '反撃の窓（弾き）s'], counterMik: [1.3, 0.4, 2.5, 0.05, '反撃の窓（見切り）s'],
  gap: [1.0, 0.4, 2.5, 0.05, '差（普通の弾き）s'], gapPerf: [1.7, 0.6, 3, 0.05, '差（一拍）s'], rally: [0.32, 0, 0.8, 0.01, '立ち直りの予兆 s'], openHits: [3, 1, 6, 1, '一つの差に入る太刀'],
  // 間合い
  reach: [2.6, 1.8, 3.6, 0.05, '刀の届く距離 m'], nearR: [3.4, 2.4, 5, 0.1, '近距離の境 m'], farR: [5.6, 4, 9, 0.1, '遠距離の境 m'],
  lunge: [1.2, 0, 2.5, 0.1, '斬りの踏み込み m'], homeSlack: [0.6, 0, 1.5, 0.05, '斬りが相手を追う余り m'], dashLunge: [2.6, 1.5, 5, 0.1, '跳び斬りの踏み込み m'], counterLunge: [3.4, 1.5, 5, 0.1, '反撃の跳び込み m'], lungeSpeed: [11, 5, 30, 0.5, '跳び込みの速さ m/s'],
  backHop: [1.7, 0.6, 3, 0.1, '退きの距離 m'], dodgeAng: [0.85, 0.3, 1.5, 0.05, '横滑りの回り込み rad'],
  flankDeg: [65, 40, 140, 5, '横取りの角度 °'], turnRate: [1, 0.3, 3, 0.05, '相手の向き直りの倍率'], farRecover: [0.8, 0.2, 2.1, 0.1, '離れた時の相手の息継ぎ s'],
  // 時間の形（旧作：弾き 135ms 止め → 420ms を 0.32 倍、見切り 950ms を 0.3 倍）
  freeze: [0.16, 0, 0.3, 0.005, '弾きの止め s'], slowT: [0.56, 0, 1, 0.01, '弾き後のスロー s'], slowK: [0.24, 0.1, 1, 0.01, 'スローの倍率'],   /* 2026-12-06 派手に（docs/78 §30）：倍率を下げて実時間を延ばす。ゲーム時間では旧と同じ長さ（0.42×0.32≈0.56×0.24）なので、弾き返しの窓・読みの難しさは変えない */
  perfSlowT: [0.9, 0, 1.2, 0.01, '一拍のスロー s'], perfSlowK: [0.14, 0.1, 1, 0.01, '一拍の倍率'], mikT: [0.95, 0, 1.5, 0.01, '見切りのスロー s'], mikK: [0.3, 0.1, 1, 0.01, '見切りの倍率'],
  cutStop: [0.11, 0, 0.2, 0.005, '斬りの止め s'], bigStop: [0.15, 0, 0.3, 0.005, '大きい斬りの止め s'],
  // カメラ（旧作：後ろ 4.3m＋(d−3)×0.4、右 1.05m、高さ 3.2m、注視 62%、縦画面の画角 54°、なじみ 5/s）
  camBack: [5.2, 2.5, 9, 0.1, 'カメラ：後ろ m'], camBackK: [0.45, 0, 1, 0.05, 'カメラ：離れると引く'], camH: [2.2, 1, 5, 0.1, 'カメラ：高さ m'], camSide: [0.75, 0, 2, 0.05, 'カメラ：肩越し m'],
  camLook: [0.62, 0.3, 1, 0.01, 'カメラ：注視（二人の間）'], camLookY: [1.6, 0.5, 2.5, 0.05, 'カメラ：注視の高さ m'], camFov: [54, 36, 70, 1, 'カメラ：画角 °'], camK: [5, 1, 12, 0.5, 'カメラ：向きのなじみ 1/s'], camPosK: [12, 2, 30, 0.5, 'カメラ：位置のなじみ 1/s'],
  camYawMax: [150, 30, 400, 10, 'カメラ：回り込み上限 °/s'], camShift: [0.09, -0.1, 0.25, 0.01, 'カメラ：画を上へ（親指の分）'], shake: [1, 0, 2, 0.1, '揺れの強さ'],
  // 解放される技（docs/78 §34）：回り斬り＝差の中で左右へはじく（相手の脇へ弧を描いて回り込み、横・背から斬る）／風乗り＝遠くへ退いた相手へ上へはじく（板を蹴って一気に詰める）
  mawariR: [4.2, 2.5, 6, 0.1, '回り斬り：使える距離 m'], mawariAng: [1.9, 1, 2.6, 0.05, '回り斬り：回り込む角 rad'], kazeLunge: [9, 4, 14, 0.5, '風乗り：詰める距離 m'], kazeSpeed: [26, 12, 40, 1, '風乗り：速さ m/s'],
  // 居合（docs/110 §5、docs/118）：長押しで居合の構え。はじきの判定（20px 動いた瞬間）より長い時間、指が動かなければ構える
  iaiMs: [280, 150, 600, 10, '居合：長押しと見なす時間 ms'],
  // 難しさ
  regenDelay: [1.7, 0.5, 6, 0.1, '体力が戻り始めるまで s'], regenRate: [6, 0, 20, 0.5, '体力の戻り /s'],
  enemySpeed: [1, 0.6, 1.6, 0.05, '相手の予兆の長さ（倍）'], dmg: [1, 0.3, 2, 0.05, '受ける被害（倍）'], cruise: [6, 0, 14, 0.5, '街の流れ m/s'],
};
const CFG = {}; for (const k in DEF) CFG[k] = DEF[k][0];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const metaK = (k) => { const m = R.meta && R.meta.stats ? R.meta.stats() : null; return m && m[k] > 0 ? m[k] : 1; };   // 成長（js/meta.js、docs/110 §4）：命（life）・構え（guard）の倍。受ける傷を割る＝上限を伸ばすのと同じ（P は 0〜100 の割合のまま＝HP バー・視界の端は正しく出る）
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3), easeIn = (t) => Math.pow(clamp(t, 0, 1), 2.4);
const DEG = Math.PI / 180, TAU = Math.PI * 2;
const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// ───────────────────────── 技（旧作 MOVES の時間。秒） ─────────────────────────
// **全て弾ける**（peril は廃止）。form＝予兆の型の名前（絵の担当が読む。規則は使わない）：slash 袈裟・薙ぎ／over 振り下ろし／thrust 突き／sweep 低い大薙ぎ／leap 跳び／rush 体ごとの突進／dash 突進突き
// O 起こり・W 溜め・S 打ち・F 振り抜き・R 戻り。T＝O+W+S が刃の届く時刻。shape：arc（薙ぎ＝扇）／line（突き・縦＝線）／circle（跳び＝着地の円）
const MOVES = {
  kesa:   { O: 0.30, W: 0.50, S: 0.18, F: 0.36, R: 0.65, w: 1.0, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '袈裟' },
  gyaku:  { O: 0.30, W: 0.48, S: 0.17, F: 0.34, R: 0.62, w: 1.0, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '逆袈裟', mir: 1 },
  quick:  { O: 0.24, W: 0.42, S: 0.16, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.35, shape: 'arc', half: 55, name: '小薙ぎ' },
  quick2: { O: 0.06, W: 0.16, S: 0.15, F: 0.30, R: 0.56, w: 0.6, reach: 2.8, lunge: 0.4, shape: 'arc', half: 55, name: '返しの小薙ぎ', mir: 1, fixed: 1 },
  gyakuF: { O: 0.05, W: 0.15, S: 0.15, F: 0.30, R: 0.60, w: 0.85, reach: 2.9, lunge: 0.45, shape: 'arc', half: 62, name: '返しの逆袈裟', mir: 1, fixed: 1 },
  over:   { O: 0.39, W: 0.75, S: 0.23, F: 0.46, R: 0.86, w: 1.6, reach: 3.0, lunge: 0.6, shape: 'line', lw: 0.75, name: '振り下ろし' },
  thrust: { O: 0.33, W: 0.62, S: 0.20, F: 0.40, R: 0.74, w: 1.2, reach: 3.2, lunge: 0.8, shape: 'line', lw: 0.55, name: '突き' },
  dash:   { O: 0.23, W: 0.38, S: 0.30, F: 0.26, R: 0.52, w: 1.3, reach: 3.2, lunge: 0, dash: 1, shape: 'line', lw: 0.6, name: '突進突き' },
  sweep:  { O: 0.36, W: 0.68, S: 0.22, F: 0.42, R: 0.80, w: 1.4, reach: 3.0, lunge: 0.45, shape: 'arc', half: 115, form: 'sweep', name: '足払い' },
  pierce: { O: 0.36, W: 0.70, S: 0.21, F: 0.42, R: 0.80, w: 1.5, reach: 3.4, lunge: 0.95, shape: 'line', lw: 0.55, form: 'thrust', name: '溜め突き' },
  leap:   { O: 0.32, W: 0.52, S: 0.22, F: 0.48, R: 0.90, w: 1.7, reach: 2.2, lunge: 0, leap: 1, shape: 'circle', name: '跳び斬り' },
  rush:   { O: 0.40, W: 0.62, S: 0.50, F: 0.40, R: 0.90, w: 1.6, reach: 1.25, lunge: 0, rush: 1, evade: 1, shape: 'line', lw: 1.0, form: 'rush', name: '突進' },   // evade（docs/89 A-3）：弾けるが、弾いても体ごとの重さで崩れず差も開かない。躱す（左右）と見切りになり、背から深く斬れる（joustK 倍）
  kaeshi: { O: 0.10, W: 0.19, S: 0.11, F: 0.23, R: 0.44, w: 1.1, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '返し', fixed: 1 },
  // 弾き返し（docs/01 2026-12-04、docs/78 §19）：相手がこちらの斬りを弾いたら、必ずすかさず斬り返す。旧作『風の伝説』の counterR／counterL と同じ時間（起こり 80ms・溜め 140ms・打ち 110ms＝刃が届くまで 0.33 秒、重さ 0.75）。
  //   左右は五分。弾かれのスロー（110ms 止め → 520ms を 0.3 倍）の中で「受けの決め → 溜め」が見え、刃が届くのは弾かれから実時間で約 0.85 秒。弾ける（窓は他の技と同じ）
  hangeki:  { O: 0.08, W: 0.16, S: 0.11, F: 0.23, R: 0.44, w: 0.75, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '弾き返しの袈裟', fixed: 1, hangeki: 1 },
  hangekiL: { O: 0.08, W: 0.16, S: 0.11, F: 0.23, R: 0.44, w: 0.75, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '弾き返しの逆袈裟', mir: 1, fixed: 1, hangeki: 1 },
  // かわしてからの斬り返し：かわされた時のスロー（旧 0.65 秒を 0.3 倍）をやめた（docs/01 2026-12-04）ので、返し（0.40 秒）のままだと実時間で 0.9 → 0.4 秒へ縮む。溜めを延ばして 0.54 秒に（弾きの受付は空を切ってから実時間 0.18〜0.72 秒）
  kirikaeshi: { O: 0.14, W: 0.26, S: 0.14, F: 0.28, R: 0.56, w: 0.9, reach: 2.9, lunge: 0.5, shape: 'arc', half: 62, name: '斬り返し', mir: 1, fixed: 1 },
  // 遊びの型（docs/92）の技：居合（静止から一太刀。予兆＝鯉口から 1 秒弱、重く遠い。一拍で返すとその場で崩れる）／投げ刃（燕。遠くから刃を飛ばす＝打ちの S が飛ぶ時間。弾ける）
  iai:  { O: 0.36, W: 0.5, S: 0.13, F: 0.42, R: 0.75, w: 2.0, reach: 4.4, lunge: 1.7, shape: 'arc', half: 70, name: '居合' },
  nage: { O: 0.3, W: 0.5, S: 0.48, F: 0.3, R: 0.62, w: 0.8, reach: 9.5, lunge: 0, shape: 'line', lw: 0.8, form: 'thrust', name: '投げ刃', throw: 1 },
  // 得物の種類（docs/100 §3、docs/78 §62）：大太刀＝担いだまま止める長さが毎回違う（ohold。読みの合図は止めの後の「落ち」。溜めの無い時刻で構えると窓が切れる）。打ち S は長い（重い刃の落ちが見える）。
  //   弓＝矢。打ち S は飛ぶ時間（放つ時の距離 ÷ 矢の速さ。startAction が決める）＝距離が飛ぶ時間の読み。窓は他の技と同じ
  okesa: { O: 0.42, W: 0.60, S: 0.30, F: 0.50, R: 0.95, w: 1.8, reach: 3.3, lunge: 0.6, shape: 'arc', half: 70, name: '大太刀の袈裟', ohold: 1 },
  onagi: { O: 0.44, W: 0.62, S: 0.32, F: 0.52, R: 1.00, w: 1.7, reach: 3.4, lunge: 0.5, shape: 'arc', half: 100, name: '大太刀の薙ぎ', ohold: 1, mir: 1 },
  oover: { O: 0.42, W: 0.66, S: 0.30, F: 0.50, R: 1.00, w: 1.9, reach: 3.3, lunge: 0.6, shape: 'line', lw: 0.8, form: 'over', name: '大太刀の唐竹', ohold: 1 },
  ya:    { O: 0.32, W: 0.60, S: 0.50, F: 0.30, R: 0.70, w: 1.5, reach: 24, lunge: 0, shape: 'line', lw: 0.6, form: 'thrust', name: '矢', throw: 1, arrow: 1 },
};
if (Q && Q.get && Q.get('hgw') === '0') { MOVES.hangeki.W = 0.14; MOVES.hangekiL.W = 0.14; }   /* 弾き返しの斬り返し：予兆 0.33 → 0.35 秒（ゲームの時計。下限 0.35 を守る。統括 2026-12-14、docs/161 §15.10）。?hgw=0 で前の 0.14 */
// 大太刀の止め（ohold）：none の確率で止めない、それ以外は hold 秒（一様）。0.5 秒より短い止めは無い＝溜めの無い時刻で構えると必ず窓（0.45 秒）が切れる（受けにもならない）。
// 弓：矢の速さ v m/秒、飛ぶ時間の幅 S 秒、射る前の立ち位置（主人公の先 zr m）。regap：立て直しの間（弾かれた差が、体幹の崩れの深さで伸びる。docs/78 §62.5）
// heft：得物の重さの値（docs/78 §63。手応えの担当が当たりの層＝止めの長さ・音・火花の量に使う。動作・判定は変えない）。ENEMY の各行。無い相手は 1（刀・杖）
const ARMS = { none: 0.35, hold: [0.5, 1.15], v: 15, S: [0.34, 0.85], zr: [7, 11.5], regap: 0.4 };
// 自分の技（旧作 PA の時間。秒）。dash＝中距離の跳び斬り（新）、back＝退き（新）
const PA = {
  slash1: { dur: 0.44, hitAt: 0.165, cancel: 0.24, lunge: 'lunge' }, slash2: { dur: 0.44, hitAt: 0.165, cancel: 0.24, lunge: 'lunge' },
  slash3: { dur: 0.63, hitAt: 0.27, cancel: 0.43, lunge: 'lunge', heavy: 1, spin: 1, jump: 0.45 },
  dash: { dur: 0.66, hitAt: 0.30, cancel: 0.50, lunge: 'dashLunge', heavy: 1, spin: 1, jump: 0.8 },
  counter: { dur: 0.70, hitAt: 0.29, cancel: 0.53, lunge: 'counterLunge', heavy: 1, spin: 1, jump: 0.95 },   // 跳びの高さ（画だけ）：旧 1.0／1.25 は縦画面の上へ頭と刀が出た（撮って確認）
  mawari: { dur: 0.58, hitAt: 0.27, cancel: 0.44, heavy: 1, spin: 1, jump: 0.35, skill: 1 },   // 回り斬り：弧を描いて回り込む間に一回り、横・背から斬る
  kaze: { dur: 0.66, hitAt: 0.3, cancel: 0.5, lunge: 'kazeLunge', heavy: 1, spin: 1, jump: 0.4, skill: 1 },   // 風乗り：当たりの時刻は詰める距離で決まる（startPA）
  iai: { dur: 1e9 }, kuzushi: { dur: 0.62 }, kzMiss: { dur: 0.6 }, iaigiri: { dur: 0.6, hitAt: 0.14, cancel: 0.42, lunge: 'counterLunge', heavy: 1 },   // 居合（docs/118）：構え（離すまで）／崩し切り（当たりは相手の打ちの時刻）／崩し切りの外れ（隙）／居合切り
  deflect: { dur: 0.42 }, dodge: { dur: 0.38 }, back: { dur: 0.34 }, hit: { dur: 0.6 }, issen: { dur: 1.7 }, issenFin: { dur: 2.9 },
};
const BRK = { parry: 11, perfect: 18, block: 2, counter: 17, counterMik: 17, debana: 16, cut: 4, cutOpen: 5, cutHeavy: 8, flank: 12, mawari: 12, kaze: 18, deflected: 1, windupHit: 2, whiff: 4 };

// （廃止済み）救済（言葉も選択画面も無い。docs/78 §14.3）：同じ戦いで負けるたびに 1 段（最大 3 段）、受ける被害を 12% ずつ減らし、相手の「溜めて拍子を外す」を 25% ずつ減らす。勝ったら戻す。窓・予兆の長さ・技は変えない
const EASE = { max: 3, dmg: 0, delay: 0 };
// 登場（地続き。docs/78 §25）：wait＝勝ってから次の戦いを始めるまで（実時間。用意ができていなければ外が待つ）、intro＝着いてからの構え。
//   front：26m 先（近づく速さ 6m/秒）→ 9.9m で押し始めて 4.5m で並ぶ（1.8 秒）＝計 4.5 秒。pass：16m 後ろから毎秒 9m 速く来て、7.5m 前で減速し、板を返して 4.5m へ＝計 4.3 秒
//   docs/78 §28：とどめから次の構えまで 9〜10 秒 → 約 6 秒へ。とどめの残心（倒れ）2.9 → 2.0 秒（次の相手が居る時だけ。最後の相手は 2.9 のまま）、勝ってからの待ち 0.3 → 0.1 秒、
//   登場 4.3〜4.5 → front 3.0 秒（20m 先から）・pass 2.35 秒（9m 後ろ＝前を向いたカメラのすぐ後ろから、毎秒 10m 速く。脇を抜ける時は約 14m/秒）。構え（intro 0.9）・予兆・最初の技までの時間は変えない。
//   pass は、倒れた前の相手が画面から出て次の相手の絵が GPU に載る（main.js が S.arriveGo() を呼ぶ）まで、道の始め（カメラの後ろ）で待つ＝後ろから来る相手が主人公の脇で急に現れない
//   docs/78 §31（オーナー 2026-12-06「倒す→やられる→次が来るのテンポが遅い」）：とどめ→構え 約 6.2 秒 → 約 3.5 秒、動き出し 約 7.4 → 約 5 秒。落車の転がり（present.js）と次の登場を重ねる：残心 2.0 → 0.6 秒（模擬の時間。とどめのスロー込みで実時間 約 1.8 秒）、登場の道は倒れの終わりを待たずに始める（相手の絵は GPU に載るまで描かない）。
//   front：16m 先（毎秒 7m）→ 9m → 4.5m で並ぶ（1.65 秒）。pass：20m 後ろから、カメラの後ろを抜けて前へ（2.3 秒。前を抜けるのは始めて約 1.3 秒後＝その頃には絵が載っている）。構え（intro 0.9）・予兆は変えない。
// 一騎討ちの間の上限（docs/01 2026-12-12 Q6、docs/149 §10）：離れて戦いを解く遊びは作らない。
//   on m を超えたら相手は攻めを止めて板で追い（速さ v0〜v1 m/秒、間に比例。一コマで跳ばない）、off m まで戻したら構え合いへ戻る。
//   主人公の後ろ滑り（指を下へ引いた滑り）は soft m から効きを弱め、hard m で離れる向きの速さが 0（壁ではなく、滑りがほどける）。弓（ARMS.zr 7〜11.5m）は追わない。?gap=0 で前
const GAP = { on: 12, off: 7, v0: 7.5, v1: 12, soft: 18, hard: 25, flee: 8, strike: 3.6 };   // flee：前の追いからこの秒の内にまた追うと「逃げ続け」と見て、strike m まで詰めて突進突き（docs/154 §28）
// 同時に 2 人（docs/161 §10、統括 2026-12-14、既定で入・?pair=0 で切、S5 だけ（docs/161 §14.7））：雑魚の組で番の差（弾いた崩れ）が開いた瞬間、画で読める待ち手の 1 人が予兆を始める。番は斬れるまま。
//   予兆の長さ lead（下限 min を守る）、番の打ち（差の頭）と待ち手の打ちの間も lead 以上＝打ちの時刻どうしは下限より離れる。手前の持ち場（fore）・後ろ・弓は始めない（CM の勧め）。
//   p：差ごとに重ねる割合。glint：待ち手の刃の光（打ちの glint 秒前、全ての世界で同じ色＝ED）
const PAIR = { on: !(Q && Q.get && (Q.get('pair') === '0' || Q.get('moves') === '0')), p: Q && Q.get && Q.get('pairp') ? +Q.get('pairp') : 0, lead: [0.45, 0.75], min: 0.35, glint: 0.55, win: 0.4, inK: 0.7, per: 1, dmg: Q && Q.get && Q.get('pairdmg') ? +Q.get('pairdmg') : 0.75, leadSet: [0.6, 0.75], stg: (Q && Q.get && Q.get('pairst') ? Q.get('pairst') : '5').split(',').map(Number) };   // 既定で入（統括 2026-12-14、docs/161 §14.7）。?pair=0 で切。stg：重ねるステージ（S5 だけ。重ねの組もこの中だけ。S4 は偽の崩れだけにした。S1 では入口の novice が 26→14% に落ちた。docs/161 §13。?pairst=1,4,5 で替える）
// 偽の崩れ（docs/161 §13.6・§14、統括 2026-12-14、既定で入・?feint=0 で切、S4・S5 だけ（docs/161 §14.7））：弾いた後の崩れの p で、頭 t 秒は構えたまま（受けの構えの形）。
//   その間に斬り込むと弾き返され、返し斬り（予兆 L 秒＝下限以上）。返し斬りには構え直せない（読まれた＝A の読まれと同じ）。t 秒待てば残りはふつうの崩れ
const FGAP = { on: !(Q && Q.get && (Q.get('feint') === '0' || Q.get('moves') === '0')),   /* 既定で入（統括 2026-12-14、docs/161 §14.7）。?feint=0 で切 */ boss: !(Q && Q.get && Q.get('feintboss') === '0'), see: Q && Q.get && Q.get('fksee') ? +Q.get('fksee') : 1, big: !(Q && Q.get && Q.get('fkbig') === '0'), glint: !(Q && Q.get && Q.get('fkglint') === '0'), p: Q && Q.get && Q.get('feintp') ? +Q.get('feintp') : 0.05, t: 0.3, L: [0.4, 0.5], stg: [4, 5] };
// 高難易度（docs/161 §15、統括の決め 2026-12-14：オーナー「敵が弱すぎる、全体的に」）。体力でなく読みの量で：段（序＝S1・S6、中＝S2・S3・S7、終＝S4・S5）ごとに
//   tempo＝予兆の長さの倍（下限 0.35 秒は守る。元から 0.35 より短い技は元の長さより縮めない）、pause＝打ちの間（息）の倍、feint＝偽の崩れの割合、henka＝偽りの予兆（変化）の割合（主に henka の無い相手だけ）。
//   ?hard=0（または ?moves=0）で前。試しのつまみ：?hk_t=序,中,終 ?hk_p= ?hk_f= ?hk_h=（3 つの値）。修練・道場・環・エンドには掛けない
const HZQ_EX = { kaeshi: 1, kirikaeshi: 1, iai: 1 };
const HQ = (k, d) => (Q && Q.get && Q.get(k) ? Q.get(k).split(',').map(Number) : d);
const HARD = { on: !(Q && Q.get && (Q.get('hard') === '0' || Q.get('moves') === '0')), ph: { 1: 0, 6: 0, 2: 1, 3: 1, 7: 1, 4: 2, 5: 2 }, floor: 0.35,
  tempo: HQ('hk_t', [1, 1, 1]), pause: HQ('hk_p', [1, 1, 1]), feint: HQ('hk_f', [0, 0, 0.05]), henka: HQ('hk_h', [0, 0, 0]), pair: HQ('hk_pp', [0, 0, 0]), ichi: HQ('hk_ichi', [0, 0, 0]), io: HQ('hk_io', [0, 0, 0]), greed: HQ('hk_g', [0, 0, 0]), gapk: HQ('hk_gk', [1, 1, 1]), pw: +((Q && Q.get && Q.get('hk_pw')) || 0),
  hz: !(Q && Q.get && Q.get('hz') === '0'),   /* 道の上の物：既定で入（本物の形・体を抜けない当たり・躱せない時は倒れを待たせる、を入れた後。統括 2026-12-15）。?hz=0 で切 */ hzP: HQ('hk_hz', [0.35, 0.45, 0.55]), hzSt: { 1: ['side'], 6: ['side'], 2: ['barrel'], 4: ['fall'], 5: ['barrel', 'fall'] }, ps: Object.fromEntries(((Q && Q.get && Q.get('hk_ps')) || '').split(',').filter(Boolean).map((kv) => kv.split(':').map(Number))), fs: Object.fromEntries(((Q && Q.get && Q.get('hk_fs')) || '1:0.08,6:0.11,2:0.22,3:0.25,7:0.22,4:0.22,5:0.32').split(',').filter(Boolean).map((kv) => kv.split(':').map(Number))) };   /* fs：ステージごとの偽の崩れの割合（段の値より先）。既定は (A)（統括の決め 2026-12-14：反射で斬る上手い人の負けを 序 10〜20・中 20〜35・終 35〜50 へ。覚えた人には効かない。§15）。試し ?hk_fs=1:0.08,3:0.2 */
const GAPON = !(Q && Q.get && Q.get('gap') === '0'), KUH = !(Q && Q.get && Q.get('kuh') === '0');   /* ?kuh=0：形の頭の短い句（docs/161 §9）を外す */
const ARRIVE = { wait: 0.1, intro: 0.9, stalk: 0.2, fall: 0.6, holdMax: 3, byDuel: { 1: 'pass', 2: 'front' },
  path: { front: { z0: 18, v0: -8, z1: 9, v1: -6, T1: 0.85, T2: 0.65, x0: 1.6, x1: 0.3, xT: 0.65, yaw0: Math.PI, turnT: 0, lead: 0.5 },
          pass: { z0: -20, v0: 12, z1: 7.5, v1: 2, T1: 1.0, T2: 0.65, x0: 2.5, x1: 0.4, xT: 0.85, yaw0: 0, turnT: 0.7, lead: 0.4 } } };   // lead＝絵が載って見えた瞬間の経路の進み（docs/78 §43：見える時に経路の始めの近くに居る＝カメラの後ろ／遠くから入ってくる）   // 救済は廃止（オーナー決定 2026-12-05：負けるたびの難度調整はやらない）。値を 0 にして無効化
// 受けと弾き（docs/78 §22、オーナー 2026-12-04「風の伝説のように、基本はこちらの攻撃が受けられ、拍子によっては相手も弾いて斬り返してくる」）：
//   隙（差・技の後・退き）でない相手への斬りは、まず「受けられる」（刃で受け止めて踏ん張る。こちらは止まらない。相手の体幹は少し削れる）。
//   弾かれる（→必ず斬り返し）のは 3 つだけ：(1) 受けられたのに続けて斬った（受けから chain 秒以内＝欲張り。旧作の「2 回続けて弾かれたら必ず返す」）
//   (2) 相手が構え直した瞬間に斬った（guardUntil：一つの差に 3 太刀入れた直後・退きの出がかり・斬り返しの直後＝相手の弾きの窓に合った）
//   (3) 止まって構えている相手の読み（相手ごとの parry＋第二形＋斬りかかる癖。一滑りの最中は moving 倍。旧作の 0.15＋0.35×読み＋返しの癖を、受けがある分だけ下げた）
/* 受けの構え（docs/161 §18.3、オーナー 2026-12-17）：刃を立てて腰を落とした構え。入り 0.25 秒の後、構えの間に正面から斬ると必ず弾かれる→斬り返し。構えの外の確率の弾き（read）は止める。?ukekamae=0 で前 */
const UKK = { on: !(Q && Q.get && Q.get('ukekamae') === '0'), enter: 0.25, dur: [0.8, 1.6], p: 0.45, gap: 1.2, near: 4.6 };
const MOKO = { on: !(Q && Q.get && Q.get('moko') === '0'), inT: 0.6, gap: [0.42, 0.18], vis: 0.35, rec: 0.22, keep: 2.4, to: 1.9, near: 3.0, lastK: 1.1, min: 4 };   /* 猛攻（docs/161 §18.2）：守りの区間（前から、4 打以上）の上に、入りの息を吸う構え（inT 秒）→ 打ちの間（前の当たり → 次の予兆の頭）を gap[0] から 1 打ごとに gap[1] へ詰める → 最後は溜めを lastK 倍の大振り。予兆は縮めない。前の打ちの返り（rec 秒）に重なる分は予兆を伸ばす（見える予兆 vis 秒以上）。退くと keep m を越えた所で to m へ滑って詰める。1 打でも当たれば終わり（ご褒美なし）。?moko=0 で前 */
const UKE = { chain: 0.9, stop: 0.07, push: 0.18, p2: 0.12, habit: 0.03, habitMax: 0.12, moving: 0.35, max: 0.6 };   // 癖（斬りかかるたび +0.5、相手が考えるたびに 0.93 倍）の上乗せは 0.12 まで：差の中で斬った分まで数えるので、上限が無いと通しの後半は読みが上限に張り付いた（測って直した）
// ───────────────────────── 遊びの型（モダリティ。docs/92） ─────────────────────────
// 戦いごとの mod（stages.js の敵の mod）で、その戦いだけ「遊びの型」を変える。規則（窓・予兆の下限・全て弾ける）は変えない。変えるのは拍・位置・見え方・崩しの配分だけ。
//   beat  ：拍の区間。相手の打ちが拍子（bpm）の上に落ちる（句＝[[技, 拍の位置],…]）。拍は 'modBeat' で外へ（音は R.bus の mod:beat を音の担当が鳴らす）
//   siege ：守りの区間。count 回の技を受け切るまで斬れない（差が開かない）。受け切ると release（追い抜き・突風）で相手が大きく崩れる。from:'back'＝後ろから迫る（追走）
//   iai   ：居合。相手は静止して待ち（wait 秒）、鯉口の合図から一太刀。先に斬りかかると必ず弾かれる。一拍で返せばその場で崩れる
//   dark  ：闇。相手は見えず、稲光（打ちの lead 秒前）と刃の当たりの時だけ見える（見せ方は present.js。光の設定が切なら常に見える）
//   duo   ：交互の 2 人。同じセットの 2 人目と、技の区切りごとに入れ替わる（同時に描くのは 1 人。入れ替わりは影の立つ所で）
//   joust ：擦れ違い。遠くから突進・跳びで抜けていく相手。見切りの反撃は背から＝深い（joustK 倍）
//   throw ：投げ刃の遠間。相手は遠くから刃を飛ばす（風乗りの見せ場）。renzan：脆い相手の連なり（解放）。どちらも中身はステージの表、型の名は外への合図だけ
// 連打の罰（docs/89 A-1・D5）：win 秒に n 回目からの躱しは無効＋硬直 lock 秒。見切りは前の左右から clean 秒以上空けた時だけ。構えは左右の直後 anyGap 秒なら連打扱い
const MASH = { win: 0.5, n: 3, lock: 0.25, clean: 0.45, anyGap: 0.2 };
// 回り斬りの間（docs/92 §9「2 周目」・統括の判断 1）：回り斬りは「狙った一手」。前の太刀（上・左右のはじき）から calm 秒（実時間）空けた時だけ出る。空けずに差の中で左右へはじくと乱れ（硬直 miss 秒）。
//   回り斬りの刃が、相手の予兆（打ちの前）に重なると相手が返す（弾いて斬り返す）。最大の崩し（BRK.mawari）は弾き・一拍の後の差（反撃の窓・よろけ）の中だけで、それ以外の隙（技の後・退き）では half 倍
const MAW = { calm: 0.3, miss: 0.45, half: 0.5, recoil: 0.2 };
// 乱れ（2 周目）：実時間 win 秒に n 回目からの入力（向きを問わない）は「乱れ」。乱れてから hold 秒は、構えの窓が spamWin の ward 倍（一拍なし）、上は反撃・出鼻・風乗りにならず（ただの斬り）、左右は見切り・回り斬りにならない。
//   人の指で 0.5 秒に 4 回は、狙った入力では起きない（弾き → 反撃 → 斬り → 斬りでも、弾きのスローが実時間を延ばす）。でたらめな連打（0.12 秒ごと）は常に乱れる
const RAN = { n: 4, win: 0.5, hold: 0.3, ward: 0.5 };
try { const q = window.RIDE && window.RIDE.query; if (q && q.has('nomash')) Object.assign(MASH, { n: 99, clean: 0, anyGap: 0 }); } catch (e) { /* 測る用の切り替え（?nomash）。無くても動く */ }
// 風（docs/93 §4.3、統括の採用 2026-12-07）：along＝向き（組の wind.dir、−1 向かい〜+1 追い）×強さ（その組の始めの風の段）。相手の間 ×(1−gap·along)、自分の届き ×(1+reach·along)。
//   突風（強さ ≥ gustLv、または組の wind.gust）：間隔 every[0]〜[1] 秒の不規則。lead 秒前に 'windGust' を出し、突風の頭で構え合いの相手は次の技へ入る（予兆の長さは変えない）
const WIND = { gap: 0.25, reach: 0.2, base: 0.4, gustLv: 0.6, every: [2.5, 5.0], lead: 0.4 };   // 2 周目：along＝向き×(base＋(1−base)×強さ)＝弱い風の組でも向きは効く。間は ×(1＋gap·along)＝追い風（+）で相手の間が伸びる（docs/93 §4.3 の文。1 周目は符号が逆＝追い風で縮んでいた）
// 拍の三段（docs/93 §4.2）：一拍（perfect）を同じ戦いで続けると凪が深くなる。深さ 2 の次の上の一太刀＝凪返し（崩し +bonus）。普通の弾き・被弾・受け・hold 秒の経過で解ける。外しても弾きに落ちるだけ
const NAGI = { bonus: 50, hold: 5.0, pace: 0.45, cutK: 2.0, ext: 0.55, cutD: 1, extD: 1 };   // 2 周目（統括の判断 2）：凪返し +30 → +50。凪の中の斬りでは凪は解けない（深い凪は凪返しの後も続き、次の一拍の差でもう一度凪返し）。凪の差の中では相手は 3 太刀で構え直さない（続けて斬れる）。pace：凪の間は相手が風で息を継げず、構え合いの間が ×0.45（熟達者の遊びの密度が上がる。予兆の長さと窓は変えない）   // hold：docs/93 の案は 3 秒。予兆から次の予兆までが 2.5〜4.5 秒（測定）で、3 秒では続けての一拍がほぼ成り立たなかったので 5 秒
// bossmix（docs/121 C-10・C-11）：g＝構え直しの受けの秒（無ければ MIXG）。reform:false で構え直しなし。ボスの第二形で交互に出すもう一方の型（alt）と、句の長さ（len＝1 つの句で出す予兆の数。ステージごとに 1 つの値。オーナーの実機の値が出たら合わせ直す）。main:'mod1'＝句の頭に第一形の型を使う
const MIXG = 1.1, MIX = { 1: { len: 1, ward: 1, opt: true, reform: false, main: 'mod1', alt: { type: 'siege', count: 2, release: 'gust' } }, 2: { len: 1, ward: 1, alt: { type: 'kata', ov: { ward: 0.4 } } }, 3: { len: 1, ward: 1, alt: { type: 'kata', ov: { ward: 0.4 } } }, 4: { len: 1, ward: 1, alt: { type: 'siege', count: 1, release: 'gust' }, p2: { run: 2, ward: 0.25, dmg: 0.9 } }, 5: { len: 1, ward: 1, alt: null } };   // ward＝第二形の間の崩れにくさ（崩しの溜まりの倍）。今の第二形は 2〜3 回の予兆（3〜7 秒）で終わり、句が 1 つも終わらないので、2 つの型が 1 巡以上できる長さにする
const MOD = { beatMin: 0.1, iaiPar: 42, joustK: 1.7, joustWhiff: 26, joustHold: 4, joustK2: 2.4, relB: 34, relGap: 2.4 };
// 問い（docs/92 §9「2 周目」・統括の判断 4）：型の無い戦いにも小さな問いを一つ（stages.js の敵の q）。規則（窓・予兆の下限・全て弾ける）は変えない。変えるのは拍の癖・間合い・風との組み・入り方だけ。
//   third  ：三拍目が遅い（その戦いの 3 つ目ごとの技は必ず溜める＝刃を掲げたまま一拍。他は溜めない）
//   nidan  ：溜めが二段（重い技＝振り下ろし・突き・溜め突き・足払い・跳びは必ず溜める。軽い技は溜めない）
//   far    ：遠間を好む（間合い +2.2m、突進突き・跳び・突進から入る。退きが遠い）＝詰める問い（風乗り・跳び斬り）
//   close  ：懐を好む（間合い 2.3m、小薙ぎの速い連なり。退かない）＝近くで続けて弾く問い
//   gust   ：風に乗る（突風の頭に必ず打つ。弱い風の組でも突風が来る）
//   lee    ：風を使う（追い風の組＝相手は向かい風で溜めが増える、向かい風の組＝相手は風に乗って遠くから突進突き）
//   riposte：返しの癖（差の終わりの立ち直りが 0.3 秒早く、必ず返す）＝欲張らない問い
//   hop    ：退き癖（2 太刀受けると大きく退く）＝退いた相手を風乗り・跳び斬りで追う問い
//   ambush ：入りの一太刀（2 人目が、構えを短くして突進突きで入ってくる）
//   起承転結（全ての戦い。拍・居合の型を除く）：最初の 2 手は素直（一つの技だけ、溜めない）→ 3 手目から問い（崩し）→ 体幹が 55 を越えたら一度だけ大技（三連。tell に big）
const QUIRK = { third: {}, nidan: {}, far: { ov: { pref: 5.4, away: 0.85, hop: 3.4, near: [['dash'], ['retreat', 'dash'], ['leap']], mid: [['dash'], ['leap'], ['rush'], ['dash', 'retreat']], far: [['rush'], ['dash'], ['leap']] } },
  close: { ov: { pref: 2.3, away: 0.1, lat: [0.4, 0.8], close: [['quick', 'quick2'], ['kesa', 'gyakuF'], ['quick']], near: [['quick', 'quick2'], ['kesa'], ['approach']] } },
  gust: {}, lee: {}, riposte: { ov: { greed: true } }, hop: { ov: { away: 0.95 } }, ambush: {} };
const ARC = { ki: 2, bigB: 55, rip: 0.3, hopN: 2, hopD: 3.8 };
const BIG = { teiso: ['kesa', 'gyakuF', 'over'], neko: ['quick', 'quick2', 'sweep'], mufu: ['kesa', 'gyakuF', 'pierce'], odachi: ['oover'], iai: ['iai'], yumi: ['ya'] };
// 相手：好む間合い（pref）、回り込みの幅（lat）、止まる間（pause）、読み（read）、向き直り（turn °/s）、距離ごとの技
const ENEMY = [
  { id: 'teiso', name: '定速会', tempo: 1.12, pref: 3.0, lat: [0.3, 0.7], pause: [0.5, 0.8], read: 0, counter: 0, parry: 0.1, brk: 1.5, phases: 1, turn: 150, greed: false, delay: 0, dmg: 0.8, away: 0.35, hop: 1.6,
    near: [['kesa'], ['kesa', 'gyakuF'], ['over'], ['kesa']], mid: [['dash'], ['approach']], far: [['approach'], ['rush']],
    script: [['kesa'], ['kesa'], ['over'], ['kesa', 'gyakuF'], ['retreat', 'dash']] },   // 教えの台本：同じ袈裟を 2 回（1 回目＝止め＋指の形、2 回目＝ゆっくり）→ 重い縦（間が違う）→ 二連 → 離れて突進突き
  { id: 'neko', name: '猫足', tempo: 0.98, pref: 4.4, lat: [1.2, 1.9], pause: [0.14, 0.26], read: 0.45, counter: 0.25, parry: 0.28, brk: 0.85, phases: 1, turn: 210, greed: true, delay: 0.45, dmg: 1.15, away: 0.8, hop: 2.6,
    close: [['quick', 'quick2', 'retreat'], ['quick', 'retreat'], ['sweep']],
    near: [['quick', 'quick2', 'kesa'], ['sweep'], ['kesa', 'thrust'], ['thrust'], ['quick', 'retreat']], mid: [['dash'], ['dash', 'quick2'], ['leap'], ['approach'], ['retreat', 'rush'], ['dash', 'retreat']], far: [['rush'], ['approach'], ['leap']] },
  { id: 'mufu', name: '無風', tempo: 0.88, pref: 3.4, lat: [0.7, 1.2], pause: [0.3, 0.46], read: 0.8, counter: 0.45, parry: 0.4, brk: 0.62, phases: 2, turn: 240, greed: true, delay: 0.7, dmg: 1.9, away: 0.5, hop: 2.0,
    close: [['quick', 'quick2', 'thrust'], ['over'], ['sweep', 'retreat']],
    near: [['kesa', 'gyakuF', 'over'], ['over'], ['pierce'], ['sweep', 'kesa'], ['quick', 'quick2', 'thrust']], mid: [['leap'], ['dash', 'gyakuF'], ['pierce'], ['approach']], far: [['rush'], ['leap'], ['approach']] },
  // 得物の種類（docs/100 §3.2、docs/78 §62）。体は定速会と同じ見本 A（見た目は stages.js の look）。問いは一つずつ：
  //   大太刀＝待てるか（連なりは無い。一太刀ずつ、担いだまま止める長さが毎回違う）／居合＝静止が予兆（遊びの型 iai を得物として持つ。stages.js に mod が無くても入る）／弓＝距離を飛ぶ時間で読む（高い所から射る）
  { id: 'odachi', name: '大太刀', wpn: 'odachi', heft: 1.8, tempo: 1.0, pref: 3.3, lat: [0.4, 0.8], pause: [0.55, 0.85], read: 0.2, counter: 0.1, parry: 0.15, brk: 1.1, phases: 1, turn: 130, greed: false, delay: 0, dmg: 1.0, away: 0.3, hop: 1.6,
    near: [['okesa'], ['onagi'], ['oover'], ['okesa']], mid: [['okesa'], ['approach']], far: [['approach']] },
  { id: 'iai', name: '居合', wpn: 'iai', heft: 0.8, tempo: 1.0, pref: 3.4, lat: [0.5, 0.9], pause: [0.4, 0.7], read: 0.5, counter: 0.3, parry: 0.3, brk: 0.95, phases: 1, turn: 200, greed: false, delay: 0, dmg: 1.0, away: 0.2, hop: 1.8,
    near: [['iai']], mid: [['approach']], far: [['approach']] },
  { id: 'yumi', name: '弓', wpn: 'yumi', heft: 0.35, yumi: 1, tempo: 1.0, pref: 8, lat: [0, 0], pause: [0.7, 1.1], read: 0, counter: 0, parry: 0, brk: 1.3, phases: 1, turn: 200, greed: false, delay: 0.25, dmg: 0.9, away: 0, hop: 0, regen: 0.05,
    close: [['ya']], near: [['ya']], mid: [['ya']], far: [['ya']] },
];
// 無風の被害 2.0 → 1.9（docs/78 §22）：受けが入って「弾かれ → 斬り返しを弾く → 差」の回り道が減り、模擬の human の負けなしが 77 → 56% に下がった（無風の勝ち 82 → 65%）。1.9 で 69%（目安 60〜70%）。1.95 では 57%＝段差がある（被弾 2 回で倒れるかの境）

// ───────────────────────── 型の表（docs/140、担当 EB。js/foe_kata.js）─────────────────────────
// 得物 × 拍の句の「型」・来かた（入りの一太刀）・組の連携。?moves=0 で読まない（前の 6 つの土台と登場の型だけ）。node（測りの道具）では require で読む
const KT = (() => { if (Q && Q.get('moves') === '0') return null; if (R.kata) return R.kata; try { return typeof require === 'function' ? require('./foe_kata.js') : null; } catch (e) { return null; } })();
const HYFIX = !(Q && Q.get('hyfix') === '0');   // 宙に残った高さを降ろす（docs/154 §32）
if (KT) { Object.assign(MOVES, KT.MOVES); for (const e of KT.ENEMY) ENEMY.push(Object.assign({}, e, KT.lists(e.kata))); Object.assign(ARRIVE.path, KT.ARRIVE); }
const FEINT = KT ? KT.FEINT : { div: 0.62, mark: 0.62, read: 1 }, TEAM = KT ? KT.TEAM : {};
const kataE = (E, ids, add) => { if (!KT || !ids || !ids.length) return E; const L = KT.lists(ids);   // add：土台の技の表に足す（杖の偽など）。無ければ置き換える
  if (add) { for (const b of ['close', 'near', 'mid', 'far']) if (L[b] && E[b]) E[b] = E[b].concat(L[b].filter((p) => p[0] !== 'approach')); return Object.assign(E, { kata: ids.slice() }); }
  delete E.close; return Object.assign(E, L, { kata: ids.slice() }); };   // 型の並び → 距離ごとの技の表（問いの close・far などの上書きより後に置く）
const placeSets = (def) => { const PL = KT && !def.ring && !def.dojo && !def.end && KT.PLACE[def.n]; if (!PL) return def;   // 第 1 段の置き場（docs/140 §6.2 の仮置き）：stages.js の組を差し替える
  return Object.assign({}, def, { sets: def.sets.map((st, i) => (PL[i] && PL[i].patch ? Object.assign({}, st, { foes: st.foes.map((fo, j) => { const pa = PL[i].patch[j]; if (!pa) return fo; return Object.assign({}, fo, pa, { ov: Object.assign({}, fo.ov || {}, pa.ov || {}) }); }), pt: 1 })   /* patch は組の人数の振りを元のまま（eb を付けない＝元の乱数で組む。S6 組9 が 3 人になった） */   /* patch：元の組の相手はそのまま、指した相手の型・得物・来かただけを替える（弓・居合・杖など今の相手に型を足す） */
    : PL[i] ? Object.assign({}, st, { foes: PL[i].foes.map((f, j) => { const o = st.foes[Math.min(j, st.foes.length - 1)] || {}, oo = o.ov || {};   /* 置き換える前の相手から、見た目（look）・被害（dmg）・地形の倍（sc）を受け継ぐ（表に書いた物が先）＝ステージの担当が合わせた難しさを崩さない */
    return Object.assign({ q: 'none' }, o.sc ? { sc: o.sc } : {}, o.look ? { look: o.look } : {}, f, { ov: Object.assign(oo.dmg !== undefined ? { dmg: oo.dmg } : {}, f.ov || {}) }); }), team: PL[i].team || null, first: PL[i].first || 0, hpK: PL[i].hpK || 0, min: PL[i].team ? 2 : st.min, solo: PL[i].foes.length === 1 && !PL[i].mob, eb: 1 }) : st)) }); };
// ───────────────────────── 勢い（docs/62 §3 の v002 の仕組みを移した。docs/78 §11） ─────────────────────────
// 段 0..4＝鈍・研・冴・閃・凪。弾き・見切り・斬りの連続で溜まり、被弾で 1 段落ちる。変わるのは「世界の流れの速さ（R.cfg.tierSpeed）・音（audio.js が段を読む）・光と風」だけ。
// **規則には触れない**（反応の窓・予兆の長さ・相手の技の間は段で変えない）。模擬の出来事を外から読むだけなので、makeSim の結果は勢いの有無で変わらない。
// SP（docs/142）：段は次の戦いへ落とさず持ち越す（下がるのは被弾だけ）。とどめの 1 段は、とどめの画の後に流れが戻り出す拍で上げる。?spd=0 で前（とどめの瞬間に上げ、次の戦いの始めに 1 段落とす）
const SPD = !(Q && Q.get('spd') === '0'); R.spdOn = SPD;
const MOM = { parry: 8, perfect: 20, mikiri: 14, dodge: 4, stomp: 15, cut: 5, cutBig: 9, chainStep: 1.5, brk: 15, miss: 2, whiff: -8, deflected: -6, evaded: -4, block: 0, eblock: -1, mash: -4, hurtTo: 60, noDrop: 1.5, decayDelay: 3, decay: 3, upTo: 20,
  gain: [1.25, 0.9, 0.6, 0.33, 1], speed: [1, 1.15, 1.32, 1.52, 1.75], speedTau: 0.6, over: 1.25, overT: 0.3, carryMin: 1, names: ['鈍', '研', '冴', '閃', '凪'] };
if (SPD) { MOM.overT = 0.6;   /* 過速の山を 0.6 秒に（段の速さが新しい値へなじみ終わる頃に山が明ける＝新しい段より下へ落ちない） */ MOM.speed = [1, 1.2, 1.42, 1.66, 1.92]; MOM.upAt = 0.64; MOM.upMax = 2.5; MOM.kz = { T: 0.6, k: 0.7 }; }   // SP：1 段の差を +15% → +20〜26% に（止めた 2 枚で読める大きさ。docs/142 §7）。段が上がる拍＝勝ちの拍から upAt 秒より後で、カメラが主人公の後ろへ戻り主人公が画に入った最初のコマ（speed_ui.js の ready）。upMax 秒で必ず。kz＝風乗りの間だけ世界の流れを最大 1.7 倍
function makeMom(onTier) {
  const M = { mom: 0, tier: 0, idle: 0, noDropUntil: -9, t: 0, atDuel: 0, chain: 0, ms: { tierT: [0, 0, 0, 0, 0], ups: 0, downs: 0, top: 0 } };
  const set = (n, up, carry) => { n = clamp(n, 0, 4); const prev = M.tier; if (n === prev) return; M.tier = n; M.idle = 0; if (!carry) { M.mom = up ? MOM.upTo : MOM.hurtTo; if (up) M.ms.ups++; else M.ms.downs++; } M.ms.top = Math.max(M.ms.top, n); if (onTier) onTier({ value: n, prev, up: !!up, carry: !!carry }); };
  M.setTier = (n, mom) => { set(n, n > M.tier, true); M.mom = clamp(+mom || 0, 0, 100); };   // 途中で出た挑戦の続き（js/run.js、docs/159）：段と勢いの量を戻す。carry＝曲・光・カメラの段も「持ち越し」として受ける
  const add = (v) => { if (v > 0) { M.idle = 0; v *= MOM.gain[M.tier]; } M.mom = clamp(M.mom + v, 0, 100); if (v > 0 && M.mom >= 100) { if (M.tier < 4) set(M.tier + 1, true); else M.mom = 100; } };
  M.ev = (ev) => { switch (ev.type) {
    case 'parry': add(MOM.parry); break; case 'perfect': add(MOM.perfect); break; case 'mikiri': add(MOM.mikiri); break; case 'dodge': add(MOM.dodge); break; case 'stomp': add(MOM.stomp); break; case 'miss': add(MOM.miss); break;
    case 'cut': M.chain = ev.rt - (M.cutAt || -9) < 1.2 ? Math.min(3, M.chain + 1) : 0; M.cutAt = ev.rt; add((ev.big ? MOM.cutBig : MOM.cut) + MOM.chainStep * M.chain); break;
    case 'break': add(MOM.brk); break;
    case 'issen': if (SPD) { if (M.tier < 4) { M.pend = true; M.mom = 0; } else { M.mom = 100; } M.idle = 0; break; } if (M.tier < 4) set(M.tier + 1, true); else { M.mom = 100; M.idle = 0; } break;   // とどめ＝1 段上がる。SP（docs/142）：上がるのは、とどめの画の後に流れが戻り出す拍（M.flush）。?spd=0 で前（すぐ上がる）
    case 'whiff': add(MOM.whiff); break; case 'deflected': add(MOM.deflected); break; case 'evaded': add(MOM.evaded); break; case 'block': add(MOM.block); break; case 'eblock': add(MOM.eblock); break;
    case 'touch': if (ev.spam) add(MOM.mash); break; case 'mash': add(MOM.mash); break;   // 連打の構えは勢いを削る
    case 'stumble':
    case 'hit': if (M.t >= M.noDropUntil) { M.noDropUntil = M.t + MOM.noDrop; M.idle = 0; if (M.tier > 0) set(M.tier - 1, false); else M.mom *= 0.5; } break;   // 被弾＝1 段落ちる（1.5 秒は続けて落ちない）
    case 'fightStart': if (ev.restart || ev.retry) M.pend = M.hold = false; if (ev.restart) { set(0, false, true); M.mom = 0; M.chain = 0; } else if (ev.ei > 0 && !ev.retry) { if (M.pend && !M.hold) M.flush(); if (!SPD) set(clamp(M.tier - 1, Math.min(MOM.carryMin, M.tier), 4), false, true); M.mom = Math.max(MOM.upTo, Math.min(M.mom, 60)); } else if (ev.retry) { set(Math.min(M.tier, M.atDuel), false, true); M.mom = MOM.upTo; } M.atDuel = M.tier; M.idle = 0; M.noDropUntil = -9; break;   // 次の戦いへは 1 段落として持ち越す（下限 1）。やり直しは、その戦いの始めの段まで
    default: break; } };
  M.flush = () => { M.hold = false; if (!M.pend) return; M.pend = false; if (M.tier < 4) set(M.tier + 1, true); };   // SP：とどめで決まった 1 段を、流れが戻り出す拍で上げる（次の戦いの始めに残っていても上げる）
  M.tick = (rdt, live) => { M.t += rdt; if (!live) return; M.ms.tierT[M.tier] += rdt; M.idle += rdt; if (M.idle > MOM.decayDelay && M.mom > 0) M.mom = Math.max(0, M.mom - MOM.decay * rdt); };
  return M;
}

// ───────────────────────── ロジック ─────────────────────────
function makeSim(o) {
  o = o || {};
  const C0 = o.cfg || CFG, C = Object.create(C0), r = rng(o.seed || 1), rw = rng(((o.seed || 1) * 2246822519 + 31) >>> 0), rf = rng(((o.seed || 1) * 40503 + 7) >>> 0), rh = rng(((o.seed || 1) * 69069 + 11) >>> 0), H = 1 / 120, FT = o.fights || FIGHTS;   // C：調整値（読みは C0 を透かす＝調整盤の変更は生きる）。風が届き（reach・lunge）だけを上書きする（docs/93 §4.3）   // FT：戦いの並び（ステージ＝stages.js から作る。無ければ旧の 3 戦）
  // rw：待ち手の置き場・番の選び・待ち手のつられ（feint）だけの乱数。戦いの乱数 r とは別の流れ（待ち手の置き場は画の錐台＝S.viewFn で呼ぶ回数が変わる。同じ r を引くと、見た目の手を変えただけで後の戦いの並びが全部ずれた。docs/121 C-13 §2、docs/78 §66.6）
  const S = { C, rt: 0, gt: 0, scale: 1, freezeUntil: 0, slowUntil: 0, slowScale: 1, hold: null,
    p: { x: 0, z: 0, vx: 0, vz: 0, tw: null, P: 0, lastHit: -9 }, e: { x: 0, z: 4.5, yaw: Math.PI, tw: null, B: 0, lastPressure: -9 },
    stick: { x: 0, y: 0 }, camYaw: 0, pa: null, lockUntil: 0, guardStart: -9, lastGuard: -9, guardWin: 0, dodgeStart: -9, dodgeSide: 1, backStart: -9,
    counterUntil: 0, counterKind: '', comboStep: 0, lastSlashEnd: -9, bufferU: false, chain: 0,
    ei: o.start || 0, E: null, phase: 1, mode: 'intro', modeStart: 0, modeUntil: 0.9, action: null, queue: [], openHits: 0, guardUntil: 0, evade: null, nextBurst: 0, stalkDir: 1, scriptI: 0,
    habit: { back: 0, strafe: 0, attack: 0 }, dodgeLog: [], lrLog: [], lastLR: -9, lastAtkRt: -9, inLog: [], ranUntil: -9, dodgeClean: true, readUntil: 0, deflects: 0, lastBlock: -9,
    events: [], stats: {}, teach: o.teach ? { parry: 0, cut: 0, armP: 1, armC: 1, miss: 0, cutMiss: 0, wait: false, shown: { parry: 0, cut: 0 } } : null, done: null, losses: 0, ease: 0, fightT0: 0, roadS: 0,
    dist: { reach: 0, near: 0, mid: 0, far: 0, pPath: 0, ePath: 0, t: 0, dSum: 0, d2: 0, axis: 0, lastAx: null }, camStat: { maxDeg: 0 } };
  S.skills = o.skills || {}; S.skillTeach = o.skillTeach || null;   // 解放された技（stages.js）：{ mawari, kazenori }。skillTeach＝まだ教えていない技（初めて使える瞬間に時間を止めて指の形を出す）
  const P = S.p, En = S.e;
  S.E = FT[S.ei].E;
  const BQ = (k) => (Q && +Q.get(k)) || 1, bqOn = () => !!(Q && (Q.get('b1w') || Q.get('b1d') || Q.get('bd')));
  const p1E = () => { const fm = FT[S.ei]; if (fm && fm.boss && bqOn()) S.E = Object.assign({}, fm.E, { ward: (fm.E.ward || 1) * BQ('b1w'), dmg: fm.E.dmg * BQ('b1d') * BQ('bd') }); };   // ?bd=＝ボスの被害の倍（両方の形。docs/121 C-19）   // 測りの口（docs/121 C-17）：ボスの第一形だけの崩れにくさ ?b1w= と被害 ?b1d=（第二形では元の値に戻す）。既定では掛からない
  p1E();
  // 高い所（docs/78 §62：弓の立つ所。stages.js の perch＝{ x：立つ横の位置, x0：壁の内の面, y：上の高さ }）。横の位置 → 足元の高さ（道の端から壁の面までは跳びの弧）
  const PCH = (FT.find((f) => f.perch) || {}).perch || null;
  S.perch = PCH; S.vg = { viewT: 0, stat: { viewHeld: 0, viewForce: 0 } };
  S.hOf = (x) => { if (!PCH) return 0; const ax = Math.abs(x), a0 = C.roadW / 2; if (ax <= a0) return 0; if (ax >= PCH.x0) return PCH.y; const u = (ax - a0) / (PCH.x0 - a0); return PCH.y * u + Math.sin(Math.PI * u) * 0.45; };
  const st = (k, n) => { S.stats[k] = (S.stats[k] || 0) + (n === undefined ? 1 : n); };
  const emit = (type, d) => { st(type); S.events.push(Object.assign({ type, rt: S.rt, gt: S.gt }, d || {})); if (S.events.length > 400) S.events.splice(0, 100); };
  const dirPE = () => { const dx = En.x - P.x, dz = En.z - P.z, d = Math.hypot(dx, dz) || 1e-6; return { x: dx / d, z: dz / d, d }; };
  S.dirPE = dirPE;
  const tween = (a, tx, tz, dur, ease, pass) => { const hw = C.roadW / 2; tx = clamp(tx, -hw, hw); a.tw = { fx: a.x, fz: a.z, tx, tz, t0: S.gt, dur: Math.max(0.01, dur), ease: ease || smooth, pass: !!pass }; };
  const setMode = (m, dur) => { if (m === 'staggered' && FGAP.on && S.mode === 'attack' && (S.lastResult === 'parry' || S.lastResult === 'perfect') && S.feintHere() && rf() < S.feintP()) { S.fakeAt = S.gt; S.fakeUntil = S.gt + FGAP.t; S.fakeN = (S.fakeN || 0) + 1; emit('fakeGap', { t: FGAP.t }); }   /* 偽の崩れ（docs/161 §14） */
    if ((m === 'stalk' || m === 'open' || m === 'retreat') && dur) dur *= (S.wGap || 1) * (S.nagi ? NAGI.pace : 1);   /* 凪の中は相手が間を取れない（NAGI.pace） */   /* 風（docs/93 §4.3）：構え合いの間＝次の技までの間を ×(1−0.25·along)。予兆の長さと窓は変えない */ if (S.mode === 'staggered' && !S.hoAt && (m === 'retreat' || m === 'retreatStart' || m === 'stalk' || m === 'open')) S.hoNext = 1;   /* 受け渡し：差が斬りの後の構え直しで終わった時も、待ち手が前へ出る（docs/140 §3.5） */ S.mode = m; if (m === 'staggered') S.hoAt = 0; S.modeStart = S.gt; S.modeUntil = S.gt + (dur || 0); if (o.flow && m === 'stalk' && !S.remEntry) { const f0 = dirPE(); if (Math.abs(Math.atan2(f0.x, f0.z)) > 0.6) { S.nextBurst = S.gt; S.modeUntil = Math.max(S.modeUntil, S.gt + 0.75); } } if (m === 'staggered' || m === 'open') { /* 差が開いた */ } if (m === 'stalk') { S.openHits = 0; S.grun = 0; const T = S.teach; if (T && T.wait) { T.wait = false; if (++T.cutMiss >= 2) { T.cutMiss = 0; T.armC = 1; } } } };   // 教え：弾いたのに斬らずに差が閉じた（2 回続いたら、斬りの止めと指の形をもう一度）
  const slow = (freeze, dur, k) => { S.freezeUntil = Math.max(S.freezeUntil, S.rt + freeze); S.slowUntil = Math.max(S.slowUntil, S.rt + freeze + dur); S.slowScale = k; S.slowDur = dur; };   // slowDur：戻りの緩急（step）が使う
  // 斬れる時＝差・技の後の隙・退き。ただし相手が身を固めている間（guardUntil：3 太刀を入れた直後、退きの出がかり、弾き返した直後）は斬れない＝斬りは刃ごと弾かれる（旧作の値。kaze では置いたまま読まれていなかった）。
  //   旧は「3 太刀の後は相手が離れて空振り」で差を閉じていたが、斬りが相手を追うようになった（docs/78 §11）ので、差を閉じる役は「身を固める」に移した＝届かない空振りは、かわされた時と遠すぎる時だけ
  const cuttable = () => S.gt >= S.guardUntil && !(S.M && S.M.guard) && !(S.fakeUntil > S.gt) && (S.mode === 'open' || S.mode === 'staggered' || S.mode === 'retreat' || (S.mode === 'attack' && S.action && S.action.resolved));
  S.cuttable = cuttable;
  const noteIn = () => { S.inLog = S.inLog.filter((t) => S.rt - t < RAN.win); if (S.inLog.length >= RAN.n - 1) { if (S.rt >= S.ranUntil) emit('ran'); S.ranUntil = S.rt + RAN.hold; } S.inLog.push(S.rt); };   // 乱れ（RAN）
  const ranNow = () => S.rt < S.ranUntil;
  S.rallyT = () => C.rally + (S.Q && S.Q.riposte ? ARC.rip : 0);   // 立ち直りの予兆の長さ（返しの癖の相手は早い）
  S.gapLeft = () => (S.mode === 'staggered' || S.mode === 'open') ? S.modeUntil - S.gt : (S.gt < S.counterUntil ? S.counterUntil - S.gt : 0);
  // 相手から見た自分の方角（0＝正面、180＝背後）
  const bearing = () => Math.abs(wrap(Math.atan2(P.x - En.x, P.z - En.z) - En.yaw)) / DEG;
  S.bearing = bearing;

  // ── 入力（指の層と bot が同じ入口を使う） ──
  // touch：指が触れた瞬間。受けの窓が開く（旧作 doInput('D') の時刻の扱い＝触れた瞬間）
  S.touch = (tDown) => {
    if (S.rv && S.rv.wait) { rvTouch(false); return; }   // 命 ＋1 の待ち：どの指も「起きる」になる
    if (S.done || S.mode === 'arrive') return;   // 登場（地続き）の間は入力を受けない（相手はまだ構えていない）
    if (tDown === undefined) tDown = S.gt;
    if (S.hold) { if (S.hold.kind !== 'parry') { emit('teachWrong', { kind: S.hold.kind }); return; } S.hold.touched = true; S.lockUntil = 0; if (S.pa && S.pa.def.hitAt !== undefined) S.pa = null; }   // 教えの止めの中：答え（下）だけを受け、必ず構えになる。違う向きは捨てる（時間は止まったまま）
    if (S.mode === 'broken' && !(S.act2 && !S.act2.resolved)) { issen(); return; }   /* 同時に 2 人：待ち手の打ちが来ている間は、とどめより構え */
    if (!S.hold) noteIn();
    if (S.gt < S.lockUntil) return;
    const pa = S.pa, t = pa ? S.gt - pa.t0 : 9;
    if (pa && pa.def.hitAt !== undefined && t < 0.11) return;   // 斬りの出がかりは割り込めない（旧作）
    const ran = ranNow(), spam = ran || tDown - S.lastGuard < C.spamGap || tDown - S.lastLR < MASH.anyGap;   // 連打（docs/89 A-1）：左右のはじきの直後 0.2 秒の構えも連打。乱れ（RAN）の間はさらに狭い
    S.guardWin = ran ? C.spamWin * RAN.ward : spam ? C.spamWin : C.parryWin * SWm().win; S.guardSpam = spam;
    S.lastGuard = S.guardStart = tDown; S.guardLive = true;
    { const ac = S.action, HK = KT && KT.HENKA; if (ac && (ac.henka || (S.M && S.M.ku)) && HK && HK.lock && !ac.resolved && ac.T - tDown > C.parryWin * SWm().win) { S.lockUntil = HK.lock === 'strike' ? ac.T + C.late + 0.02 : S.gt + HK.lock; emit('henkaRead', { lock: S.lockUntil - S.gt }); } }   /* lock 'strike'＝その一太刀には構え直せない */   /* 偽りの予兆（docs/161 案 A）：替わった後の技に早すぎる構え＝読まれた。lock 秒は構え直せない（待てば必ず弾ける） */
    if (!pa || pa.def.hitAt === undefined || t >= 0.11) startPA('deflect');
    emit('touch', { spam });
  };
  S.flick = (dir, tDown) => {
    if (S.rv && S.rv.wait) { rvTouch(false); return; }
    if (S.done || S.mode === 'arrive') return;
    if (tDown === undefined) tDown = S.gt;
    if (S.pa && S.pa.kind === 'iai' && iaiFlick(dir)) return;   // 居合の構えから：下＝崩し切り、上＝居合切り（docs/118）。持っていない向きは構えを解いて、いつものはじきへ
    if (dir === 'D') { S.touch(tDown); return; }   // slice2「操作は風の伝説に戻す」：下へはじく＝構え（受け）。刃が届く直前なら弾き。時刻は指が触れた瞬間（旧作と同じ）。kaze の「下＝退く」「触れる＝弾く」「置いて引く」は外した
    if (S.hold) { const hk = S.hold.kind; if (!(hk === 'cut' || hk === 'kaze' ? dir === 'U' : hk === 'mawari' && (dir === 'L' || dir === 'R'))) { emit('teachWrong', { kind: hk }); return; } S.hold.flicked = dir; S.lockUntil = 0; }
    if (S.mode === 'broken') { issen(); return; }
    if (!S.hold) noteIn();
    S.guardLive = false; if (S.guardStart === tDown) S.guardStart = -9;   // はじいたら「受け」ではない
    const calm = !!S.hold || (S.rt - S.lastAtkRt >= MAW.calm && !ranNow()); S.lastAtkRt = S.rt;   // 回り斬りの間（MAW）：前の上・左右のはじきから実時間で calm 秒（硬直中のはじきも数える＝連打は間にならない）
    if (S.gt < S.lockUntil) return;
    const pa = S.pa, t = pa ? S.gt - pa.t0 : 9, attacking = pa && pa.def.hitAt !== undefined && t < pa.def.dur;
    if (dir === 'U') { if (attacking) { if (t >= pa.def.cancel) upAction(tDown); else if (t >= 0.06) S.bufferU = true; return; } upAction(tDown); return; }
    if (attacking && t < 0.11) return;
    if (dir === 'D') { S.backStart = tDown; startPA('back'); return; }
    if (pa && pa.def.skill && !pa.hitDone) return;   // 技の太刀が当たるまで（弧を描いている間）は、続けて左右へはじいても取り消さない（旧は連打で自分の回り斬りを何度も取り消した）
    S.lrLog = S.lrLog.filter((t) => tDown - t < MASH.win); const mashed = S.lrLog.length >= MASH.n - 1; S.dodgeClean = tDown - S.lastLR >= MASH.clean && !ranNow(); S.lrLog.push(tDown); S.lastLR = tDown;
    if ((mashed || !calm) && S.skills.mawari && mawariOk()) { S.lockUntil = S.gt + MAW.miss; S.bufferU = false; emit('mash', { kind: 'mawari' }); return; }   // 回り斬りの乱れ（2 周目）：前の太刀から間を空けずに差の中で左右＝技にならず、大きな隙
    if (S.skills.mawari && mawariOk()) { startMawari(dir === 'R' ? 1 : -1); return; }   // 解放後：差の中の左右は、避けではなく回り斬り（今までの「差を捨てるだけ」の入力の置き換え。docs/86 §3.1）
    // 躱しの連打（docs/89 A-1・D5）：0.5 秒に 3 回目からの躱しは躱しにならず、硬直が 0.25 秒伸びる。見切り（ぎりぎりの躱し）は、前の左右のはじきから 0.45 秒以上空けた時だけ
    if (S.hz && S.hz.type === 'side' && S.gt >= S.hz.tA && S.gt < S.hz.tEnd && (dir === 'R' ? 1 : -1) === S.hz.s) { hzStumble('side'); return; }   /* 型 1：塞がれた側へ躱した＝荷車につまずく（§15.9） */
    S.dodgeSide = dir === 'R' ? 1 : -1; startPA('dodge', { side: S.dodgeSide });
    if (mashed) { S.dodgeStart = -9; S.lockUntil = S.gt + PA.dodge.dur + MASH.lock; emit('mash', { kind: 'dodge' }); return; }
    S.dodgeStart = tDown; noteDodge();
  };
  S.setStick = (x, y) => { S.stick.x = x; S.stick.y = y; };

  // 風乗り（docs/86 §3.2・オーナー指示「避け直後に加速して間合いを詰める反撃」）：(1) 見切り（ぎりぎりの避け）の直後の反撃の窓で上へはじくと、跳び斬りでなく、板を蹴って加速して詰める風乗りになる。(2) 差・退きの間に、回り込める距離（mawariR＝4.2m）より遠い相手へ上へはじいても同じ（最大 9m。普通の跳び斬りは 5.2m まで・遅い。遠い時の上は今まで空振り＝咎めだった入力の置き換え）
  const kazeOk = (f) => { f = f || dirPE(); const cw = S.gt < S.counterUntil; return !!S.skills.kazenori && (cw || cuttable()) && f.d <= C.kazeLunge + C.reach - 0.3 && (f.d > C.mawariR || (cw && S.counterKind === 'mikiri')); };
  S.kazeOk = kazeOk;
  const mawariOk = () => !!S.skills.mawari && dirPE().d <= C.mawariR && (cuttable() || S.gt < S.counterUntil) && !['broken', 'falling', 'victory', 'defeat', 'intro', 'arrive'].includes(S.mode);
  S.mawariOk = mawariOk;
  function startMawari(side) {
    S.hopAt = S.gt;   /* 回り斬りも倒れる柱を跳び越す */
    const f = dirPE(), vx = P.x - En.x, vz = P.z - En.z, Rx = Math.cos(S.camYaw), Rz = -Math.sin(S.camYaw), sgn = ((-vz) * Rx + vx * Rz) * side >= 0 ? 1 : -1, da = -sgn * C.mawariAng;
    S.counterUntil = 0;
    const full = S.gt < S.counterUntil || S.mode === 'staggered';   // 弾き・一拍の後の差（反撃の窓・よろけ）の中＝最大の崩し
    S.pa = { kind: 'mawari', def: PA.mawari, t0: S.gt, hitDone: false, alt: S.pa && S.pa.alt ? 0 : 1, side, home: null, full }; if (FGAP.on && S.fakeUntil > S.gt) S.pa.fk = true;   /* 偽の崩れの中で振り出した回り斬り */
    S.bufferU = false;
    P.tw = { fx: P.x, fz: P.z, tx: P.x, tz: P.z, t0: S.gt, dur: PA.mawari.hitAt + 0.04, ease: smooth, pass: false, arc: { cx: En.x, cz: En.z, a0: Math.atan2(vx, vz), da, r0: f.d, r1: Math.max(C.minGap + 0.25, 1.75) } };
    if (FT[S.ei] && FT[S.ei].set < 3) S.mwEarly = (S.mwEarly || 0) + 1;   // 1〜3 組目で回り斬りを使った数（katateach の条件。docs/121 C-9）
    emit('swing', { kind: 'mawari' }); emit('mawari', { side });
  }
  function upAction(tDown) {
    const a = S.action, f = dirPE(), ran = ranNow();   // 乱れの間の上は、ただの斬り（反撃・風乗り・出鼻にならない）
    if (!ran && kazeOk(f)) { S.counterUntil = 0; startPA('kaze'); emit('kazenori'); return; }
    if (!ran && S.gt < S.counterUntil) { S.counterUsed = S.counterKind; S.counterUntil = 0; startPA('counter'); return; }
    const debana = !ran && !!(a && !a.resolved && tDown - a.t0 >= 0 && tDown - a.t0 <= a.O);
    const chaining = (S.pa && S.pa.kind.startsWith('slash')) || S.gt - S.lastSlashEnd < 0.28;
    const far = f.d > C.nearR && !chaining;
    const step = chaining ? (S.comboStep % 3) + 1 : 1; S.comboStep = far ? 0 : step;
    S.habit.attack += 0.5;
    startPA(far ? 'dash' : 'slash' + step, { debana });
    enemyReadsSlash();
  }
  function enemyReadsSlash() {
    const m = S.mode;
    if (!['stalk', 'approach'].includes(m)) return;
    if (dirPE().d > C.reach + C.dashLunge) return;
    if (bearing() > C.flankDeg) return;   // 横・後ろからは読めない
    const p = clamp(0.05 + 0.25 * S.E.read + Math.min(0.12, S.habit.attack * 0.04), 0, 0.5) * (S.phase === 2 ? 1.2 : 1);   // docs/78 §22：基本は「受け」。かわしは旧 0.05＋0.32×読み＋癖×0.06（上限 0.7、第二形 1.3 倍）＝通しの後半は無風が 7〜9 割かわした。読みの係数と癖に上限
    if (r() > p) return;
    const f = dirPE(), sd = r() < 0.5 ? -1 : 1;
    tween(En, En.x - f.z * sd * 1.2 + f.x * 0.7, En.z + f.x * sd * 1.2 + f.z * 0.7, 0.21, easeOut);
    S.evade = { until: S.gt + 0.5, side: sd }; emit('enemyEvade');
  }
  function startPA(kind, opts) {
    if (kind === 'dodge' || kind === 'mawari') S.hopAt = S.gt;   /* 道の上の物（倒れる柱）を跳び越す時刻（§15.12） */
    let def = PA[kind];
    const f = dirPE(), alt = S.pa && S.pa.alt ? 0 : 1;
    if (def.lunge) {
      // 斬りは距離を連れて詰める（docs/78 §11、オーナーの指摘「斬りが空振りする」）：刃が届く斬り（踏み込みの後に reach 以内）は、相手の懐（gap）まで体ごと滑り込む。
      //   当たり外れの境（始めの距離 ≦ reach＋踏み込み）と当たる時刻は旧のまま。旧は踏み込みが 1.2m で止まり、刃が届く判定（2.6m）でも体は 1m 手前に残って、画では空を斬っていた
      const gap = C.minGap + 0.05, base = Math.max(0, Math.min(C[def.lunge], f.d - gap)), reachable = f.d - C[def.lunge] <= C.reach && !(S.evade && S.gt < S.evade.until);
      const go = reachable ? Math.max(0, f.d - gap) : base;
      // 近いほど速く斬れる（新）：跳び込みは、跳ぶ距離のぶんだけ届くのが遅い
      if (kind === 'dash' || kind === 'counter' || kind === 'kaze') { const h = (kind === 'kaze' ? 0.14 : 0.17) + base / (kind === 'kaze' ? C.kazeSpeed : C.lungeSpeed); def = Object.assign({}, def, { hitAt: h, cancel: h + 0.24, dur: h + 0.41 }); }
      tween(P, P.x + f.x * go, P.z + f.z * go, def.hitAt + 0.04, easeOut);
      opts = Object.assign({ home: reachable ? { sx: P.x, sz: P.z, env: C[def.lunge] + C.reach - gap + C.homeSlack, gap } : null }, opts || {});
    }
    S.pa = Object.assign({ kind, def, t0: S.gt, hitDone: false, alt }, opts || {}); if (FGAP.on && S.fakeUntil > S.gt && def.hitAt !== undefined) S.pa.fk = true;   /* 偽の崩れの中で振り出した太刀（当たる時に弾き返す） */
    S.bufferU = false;
    if (kind === 'dodge') {
      const vx = P.x - En.x, vz = P.z - En.z, Rx = Math.cos(S.camYaw), Rz = -Math.sin(S.camYaw);
      const sgn = ((-vz) * Rx + vx * Rz) * S.pa.side >= 0 ? 1 : -1, a = sgn * C.dodgeAng, rr = Math.max(f.d + 0.5, 2.2) / (f.d || 1);
      const ca = Math.cos(a), sa = Math.sin(a);
      tween(P, En.x + (vx * ca - vz * sa) * rr, En.z + (vx * sa + vz * ca) * rr, 0.24);
      emit('dodgeStart', { side: S.pa.side });
    }
    if (kind === 'back') { tween(P, P.x - f.x * C.backHop, P.z - f.z * C.backHop, 0.22, easeOut); emit('backStart'); }
    if (def.hitAt !== undefined) emit('swing', { kind });
  }
  function updatePA() {
    const pa = S.pa; if (!pa) return;
    const t = S.gt - pa.t0;
    // 追う：振りの間に相手が動いても（押し戻し・退き・一歩）、刃が届く間は体ごと追い続ける。かわされた時（S.evade）だけは追わない＝意図した空振り
    if (pa.home && !pa.hitDone && P.tw && !P.tw.pass) { const h = pa.home;
      if (S.evade && S.gt < S.evade.until) pa.home = null;
      else { const f = dirPE(), tx = En.x - f.x * h.gap, tz = En.z - f.z * h.gap; if (Math.hypot(tx - h.sx, tz - h.sz) <= h.env) { P.tw.tx = clamp(tx, -C.roadW / 2, C.roadW / 2); P.tw.tz = tz; } } }
    if (pa.def.hitAt !== undefined && !pa.hitDone && t >= pa.def.hitAt) { pa.hitDone = true; resolvePlayerHit(pa); }
    if (S.pa !== pa) return;
    if (S.bufferU && pa.def.cancel && t >= pa.def.cancel) { S.bufferU = false; upAction(S.gt); return; }
    if (t >= pa.def.dur) { if (pa.kind.startsWith('slash') || pa.kind === 'dash') S.lastSlashEnd = S.gt; S.pa = null; }
  }
  // 守りの倍率（環。docs/78 §34）：相手ごとの隠れた値 E.ward（既定 1）。技（回り斬り・風乗り）以外で削れる量にだけ掛かる。画面には出さない
  const SW0 = { pow: 1, par: 1, win: 1, dmg: 1, lab: {} }, SWm0 = () => (R.swords && R.swords.mods && R.swords.mods()) || SW0;
  // エンド（js/end.js、docs/150 §8）の授け。エンドの外では null＝前と同じ。刀の威力はエンドの中では powCap（×1.3）で頭打ち（docs/150 §4.4）
  const hitCause = (a) => S.gt < (S.stumbleUntil || 0) + 0.05 ? 'haz:' + S.stumbleWhy : a.fakeR ? 'feint' : a.henka ? 'henka' : a.haz ? 'haz:' + a.haz : S.M && S.M.ku ? 'ku' : S.M && S.M.type ? 'mod:' + S.M.type : a.held ? 'hold' : 'plain';   /* 負けの理由の内訳（docs/161 §15）：斬られた一撃の手段 */
  const ENm = () => (R.end && R.end.on ? R.end.mods() : null), SWm = () => { let m = SWm0(); const e = ENm(); if (e && m.pow > e.powCap) m = Object.assign({}, m, { pow: e.powCap }); if (HARD.on && HARD.pw > 0 && m.pow > 1 && !e && !(SG && SG.dojo)) m = Object.assign({}, m, { pow: m.pow / (1 + (m.pow - 1) * HARD.pw) }); return m; };   /* 統括の決め (b)：敵の崩れにくさを刀の威力の伸びに HARD.pw だけ追わせる（?hk_pw=0.33。既定 0＝切。§15） */
  const ELv = (id, B) => { const e = ENm(), l = (e && e.lv && e.lv[id]) || 1; return 0.5 * B * (1 - Math.pow(0.6, l - 1)) / 0.4; };   // 0.5：段の伸びを半分に（統括 2026-12-13、docs/150 §18.14 の案 a。human の中央値 7 → 合わせ）   // 授けの段（docs/150 §18.12・§18.14）：段 2 で +B/2、段が上がるほど伸びは 0.6 倍ずつ（上限 +1.25B）
  const endPar = (pf) => { const e = ENm(); if (!e) return 1; let k = e.ichi ? 2 + ELv('ichi', 0.4) : 1; if (e.chain || e.hakuhyo) { S.endChain = pf ? (S.endChain || 0) + 1 : 0; if (pf && e.chain) k *= 1 + (0.25 + ELv('chain', 0.1)) * Math.min(4, S.endChain - 1); if (e.hakuhyo && S.endChain >= 3 && !S.endShield) { S.endShield = true; R.end.combo('hakuhyo'); } } return k; };   // 薄氷（刀の合わせ技）：一拍 3 連で、次の 1 太刀だけ一太刀の誓いが効かない   // 連なり：一拍が続くほど（2 回目 1.25 倍 … 5 回目から 2 倍）。一太刀の誓い：弾きの崩し 2 倍
  const endGap = () => { const e = ENm(); if (!e) return 1; let k = 1; if (e.mugaeshi) k *= 1.4 + ELv('mugaeshi', 0.15); if (e.kaze) k *= 0.8 + (0.12 + ELv('kaze', 0.03)) * ((R.state && R.state.tier) | 0); if (e.oikaze && ((R.state && R.state.tier) | 0) >= 4 && (S.wGap || 1) < 1) { k /= S.wGap; R.end.combo('oikaze'); } return k; };   // 追い風（刀の合わせ技）：段 4 の間は向かい風で差が縮まない   // 無返し：差 1.4 倍。風纏い：勢いの段 0〜4 で 0.8〜1.28 倍   // 刀（swords.js、docs/119）：威力・弾きの窓・弾きの崩し・傷・太刀の種類ごとの崩し
  const wardK = () => (S.E.ward || 1) * (S.E.mobK || 1);   // 囲み（docs/01 2026-12-07 の 5）：人数 N のセットでは一人の崩しに要る量を一対一の MOB.hp/N 倍に（削れる量を N/MOB.hp 倍）。ward の判定（<0.7）は S.E.ward だけで見る（B-25。wardK で見ると人数の倍で 0.7 を超えた）
  // 高さの理（stages.js の HEIGHT_LAW、docs/137 §2.6.1）：二人の足元の差 dh（相手 − 主人公）が th 以上の時だけ効く。主人公が高い＝主人公の斬りの崩しを hiBrk 倍。主人公が低い＝受ける被害を loDmg 倍・相手の斬りを受け止めた時の崩れを hiBrk 倍。
  //   予兆の長さ・窓には効かせない。高さの無いステージは dh＝0＝倍率 1（S1〜S5 は前と同じ）。?slope=0・?terrain=0 で切る。?hdh=＝dh を決め打ち（測る用）
  const HLOFF = !!(Q && (Q.get('slope') === '0' || Q.get('terrain') === '0'));
  const hSide = () => { const L = R.stages && R.stages.HEIGHT_LAW; if (!L || HLOFF) return 0; const dh = Q && Q.get('hdh') ? +Q.get('hdh') : (R.terrain && R.terrain.dh ? R.terrain.dh() : 0) + (En.hy || 0);   /* En.hy：相手の帯の高さ（水路・塀の上を並走する相手、docs/140 §13）。地形の差に足す */ return Math.abs(dh) >= L.th ? Math.sign(dh) : 0; };   // −1＝主人公が高い、+1＝相手が高い
  const hiB = () => (hSide() < 0 ? R.stages.HEIGHT_LAW.hiBrk : 1), eHiB = () => (hSide() > 0 ? R.stages.HEIGHT_LAW.hiBrk : 1), loD = () => (hSide() > 0 ? R.stages.HEIGHT_LAW.loDmg : 1);
  function landHit(amount, label, big, skill) {
    amount *= hiB(); amount *= S.E.brk * (skill ? (S.E.sk || 1) * (S.E.mobK || 1) : wardK()); amount *= SWm().pow * (SWm().lab[label] || 1);
    if (S.endMik && S.gt < S.endMik && ENm() && ENm().mik) { amount *= 2.2 + ELv('mik', 0.4); S.endMik = 0; }
    if (ENm() && ENm().notou && S.mode === 'staggered' && !skill && label !== 'counter' && label !== 'counterMik') { amount *= SWm().lab.counter || 1; R.end.combo('notou'); }   // 納刀（刀の合わせ技）：反撃の窓が無い代わりに、差の中の太刀へ反撃の崩しが乗る   // 見切り返し：見切った直後の一太刀（崩し斬りの一撃に近い深さ）
    if (S.nagi >= NAGI.cutD) amount *= NAGI.cutK;   /* 凪の中の太刀は深い */ const ng = S.nagi >= 2 && !S.nagiUsed; if (ng) { amount += NAGI.bonus; S.nagiUsed = true; }   // 凪返しは差ごとに一度。凪そのものは解けない（2 周目）   // 凪返し（docs/93 §4.2）：深い凪の後の最初の太刀は崩し +30（構えの硬さ・技の倍率の外）
    if (label === 'debana') S.fs.debana++;
    const inNagi = S.nagi > 0 && S.gapPf && (S.mode === 'staggered' || S.gt < S.counterUntil);   // 一拍で開いた差（凪の差）の中の太刀
    { const b0 = En.B; En.B = clamp(En.B + amount, 0, hoHold() ? 92 : 100); S.fs.totB += En.B - b0; if (inNagi) S.fs.perfB += En.B - b0; } En.lastPressure = S.gt; S.deflects = 0; S.chain++;
    slow(big ? C.bigStop : C.cutStop, 0, 1);
    const f = dirPE(); tween(En, En.x + f.x * (big ? 1.2 : 0.55), En.z + f.z * (big ? 1.2 : 0.55), big ? 0.32 : 0.22);
    emit('cut', { label, big, amount, ward: !skill && (S.E.ward || 1) < 0.7 && !ng /* 浅い斬りの判定は相手の構えの硬さ（S.E.ward）だけで見る。wardK() は囲みの人数の倍（mobK）を掛けるので、2 人以上で 0.7 を超えて見せ方が消えていた（docs/121 C-14 §3・B-25） */, nagi: ng });
    if (En.B >= 100) { const nb = ng || S.nagi >= 2; S.fs.nagiBreak = nb; S.fs.by = nb ? 'nagi' : label; }   // 2 周目：凪の格＝凪返しか深い凪の中で崩した、または崩しの 7 割以上が一拍と凪の差の中の太刀   // ward＝構えの硬い相手に技でない太刀＝浅い（docs/89 M-5・D4。見せ方は present.js）
    if (S.nagi >= NAGI.extD && S.mode === 'staggered') S.modeUntil = Math.min(Math.max(S.modeUntil, S.gt + NAGI.ext), S.nagiAt + NAGI.hold);   // 凪の中は続けて斬れる：斬るたびに差が ext 秒伸びる（凪の持ちまで。手を止めると閉じる）
    if (S.teach) { S.teach.cut++; S.teach.wait = false; S.teach.cutMiss = 0; }
    if (En.B >= 100) breakEnemy();
  }
  function hoHold() { const G = S.G; return !!(G && !G.hoDone && TEAM.handoff && (FT[actEi()] || {}).tfirst && (FT[actEi()] || {}).team === 'handoff'); }   // 受け渡しの初出の組：最初の受け渡しまで崩れない
  function breakEnemy() { S.queue = []; S.action = null; setMode('broken', 2.3); emit('break'); }
  function issen() {
    if (S.mode !== 'broken') return;
    // とどめ（最後の形）は長く：擦れ違い 0.36 秒 → 残心（振り向かない）→ 相手が遅れて崩れ、板が割れ、転がって光の粒になる（present.js）。倒れの間は 1.5 → 2.9 秒、主人公の残心は 1.7 → 2.9 秒（docs/78 §11）
    const fin = S.phase >= S.E.phases;
    setMode('falling', fin ? (o.seamless && S.ei < FT.length - 1 && !o.single ? ARRIVE.fall : 2.9) : 1.5); /* 地続き：次の相手が居る時の残心は 2.0 秒（docs/78 §28。落車の画は cam.js の実時間の画が受け持つ） */ slow(0.08, 1.1, 0.5); S.pa = { kind: 'issen', def: fin ? PA.issenFin : PA.issen, t0: S.gt, hitDone: true, final: fin };
    const f = dirPE(); tween(P, En.x + f.x * 2.3, En.z + f.z * 2.3, 0.24, easeIn, true); /* 2026-12-07 統括（docs/98 P）：止め 0.3 秒＋0.3 倍で 0.36 秒＝擦れ違いが実 1.5 秒目で、とどめの前半が何も起きない画だった。止め 0.08 秒（打ちの重み）＋0.5 倍で 0.24 秒＝実 0.56 秒で抜ける。抜けた後のゆっくりは残す。cam.js C.issen の見積もりと揃えること */ S.lockUntil = S.gt + 0.9; S.stick.x = S.stick.y = 0;
    let grade = 0; if (fin) { const F = S.fs; grade = F.nagiBreak || (F.totB > 0 && F.perfB / F.totB >= 0.7) ? 2 : F.hits === 0 ? 1 : 0;
      emit('finish', { grade, dur: S.rt - S.fightT0, perfects: F.perfects, debana: F.debana, kind: F.by || 'cut', hits: F.hits }); }   // 決めの格（docs/93 §4.7）：0＝普通、1＝冴え（被弾 0）、2＝凪（凪返しで崩した、または崩しの 7 割以上が一拍）
    emit('issen', { final: fin, grade });
  }
  function resolvePlayerHit(pa) {
    const f = dirPE(), m = S.mode, a = S.action;
    if (['falling', 'victory', 'defeat', 'intro'].includes(m)) return;
    if (m === 'swap') { emit('whiff'); pa.whiff = true; return; }   // 交互の 2 人の入れ替わり（docs/92）：相手は道の先へ抜けている
    if (S.evade && S.gt < S.evade.until) {   // かわされた：空を切り、相手が斬り返す。スローは掛けない（docs/01 2026-12-04：スローは弾きが成功した瞬間だけ。旧作は 0.65 秒を 0.3 倍）。代わりに斬り返しの溜めを長く（kirikaeshi）
      S.evade = null; pa.recoil = S.gt; S.queue = []; startAction('kirikaeshi'); emit('evaded'); return;
    }
    if (m === 'broken') { issen(); return; }
    if (pa.kind === 'iaigiri') { iaigiriLand(pa, f); return; }   // 居合切り（docs/118）：相手に受けを強いる
    if (f.d > C.reach) {   // 届かない斬りは隙になる（旧作：70% で咎める）
      emit('whiff'); pa.whiff = true;
      if (['stalk', 'approach', 'open'].includes(m) && f.d < 4.4 && r() < 0.7 * (S.E.read > 0 ? 1 : 0.4)) { S.queue = []; startAction(f.d > 3.2 ? 'dash' : 'thrust'); emit('punish'); }
      return;
    }
    if (FGAP.on && (S.fakeUntil > S.gt || pa.fk) && pa.kind !== 'issen') { emit('fakeRead', {}); fakeDeflect(); return; }   /* 偽の崩れ（docs/161 §14）：構えている所へ斬り込んだ */
    if (pa.kind === 'counter') { S.queue = []; S.action = null; const jk = S.counterUsed === 'mikiri' && ((S.M && S.M.type === 'joust') || S.evadeMik) ? (SKJ && S.M && S.M.type === 'joust' ? MOD.joustK2 : MOD.joustK) : 1; if (jk > 1 && SKJ && S.M && S.M.type === 'joust') S.jHold = S.gt + MOD.joustHold; landHit((S.counterUsed === 'mikiri' ? BRK.counterMik : BRK.counter) * jk, jk > 1 ? 'back' : S.counterUsed === 'mikiri' ? 'counterMik' : 'counter', true);   /* 擦れ違い（docs/92）：見切りの反撃は抜けた背へ＝深い */ if (S.mode !== 'broken') setMode('staggered', Math.max(C.counterWin, S.pendingGap || 0)); S.pendingGap = 0; S.openHits = 1; return; }
    if (pa.debana && a && !a.resolved) { a.resolved = true; S.action = null; S.queue = []; landHit(BRK.debana, 'debana', true); if (S.mode !== 'broken') setMode('staggered', 0.85); return; }
    if (pa.kind === 'mawari' && !cuttable()) {   // 回り斬りが隙の外へ落ちた（2 周目）：予兆に重なれば相手が返す、構えていれば普通に受け・弾き（横取りの倍にはならない）
      if (m === 'attack' && a && !a.resolved) { emit('mawariRead'); enemyDeflect('read'); S.lockUntil = Math.max(S.lockUntil, S.gt + MAW.recoil); return; }
      enemyGuard(pa); return;
    }
    if (cuttable()) {
      const left = S.modeUntil - S.gt, greedy = S.E.greed && !S.nagi && m === 'staggered' && left < S.rallyT() && left > -0.05;   // 凪の中は返されない（続けて斬れる）
      S.openHits++;
      const fl = bearing() > C.flankDeg;   // 回り込むと、深い（新）：横・背からの斬りは 2 倍
      if (pa.def.skill) landHit(BRK[pa.kind] * (pa.kind === 'mawari' && !pa.full ? MAW.half : 1), pa.kind === 'mawari' ? 'back' : 'kaze', true, true);   // 技の太刀：守り（E.ward）を受けない
      else landHit((pa.def.heavy ? BRK.cutHeavy : (m === 'open' ? BRK.cutOpen : BRK.cut)) * (fl ? 2 : 1), fl ? 'back' : 'cut', !!pa.def.heavy || fl);
      if (fl) emit('flank', { deg: bearing() });
      if (S.mode === 'broken') return;
      if (greedy && S.brun && S.phase === 2 && (S.grun || 0) >= S.brun - 1) { S.queue = []; S.action = null; S.guardUntil = S.gt + 0.8; S.openHits = 0; setMode('stalk', 0.8); emit('reform', { why: 'run' }); return; }   // ボスの打ちの間の拍（docs/121 C-13、統括の決定：案 A）：返しの癖（riposte）のボスは、遅い太刀を返し続けて構え合いに戻らなかった。第二形の間だけ、打ちを brun 回続けたら、次は返さずに構え合いへ戻る（0.8 秒、その間は斬りが受けられる）
      if (greedy) { S.grun = (S.grun || 0) + 1; S.queue = []; S.action = null; startAction('kaeshi'); S.action.greed = true; emit('greed'); return; }
      if (S.Q.hop && S.openHits >= ARC.hopN && !S.nagi && S.mode !== 'retreat') { const f2 = awayDir(dirPE()); S.guardUntil = S.gt + 0.3; tween(En, En.x + f2.x * ARC.hopD, En.z + f2.z * ARC.hopD, 0.42, easeOut); setMode('retreat', 0.7); emit('ehop'); return; }   // 退き癖（問い hop）：2 太刀で大きく退く
      if (S.openHits >= C.openHits && !S.nagi && S.bref && S.phase === 2) { S.guardUntil = S.gt + S.bref; S.openHits = 0; setMode('stalk', 0.35); emit('reform', { why: 'hits' }); }   // ボスの構え直し（docs/121 C-10・C-11、統括の決定）：第二形のボスは、一つの差に openHits 太刀を受けたら構え直す（S.bref 秒は斬りが受けられる＝今ある「受け」）。1 回の弾きで取れるのは最大 3 太刀＝やり取りの回数がボスの難しさの単位。ふつうの相手は前のまま。旧は退きながら斬られ続け、1 回の差から崩れ切るまで予兆が出なかった（第二形が 2〜3 回の予兆で終わる理由。docs/121 C-10）
      else if (S.openHits >= C.openHits && !S.nagi) { S.guardUntil = S.gt + 0.24; setMode('retreatStart', 0); }   // 凪の差の中は構え直さない＝続けて斬れる（2 周目）
      return;
    }
    const bg = bearing();
    if (bg > C.flankDeg && !(m === 'attack' && a && !a.resolved && S.gt >= a.T - a.S)) {   // 横取り：横・後ろからの斬りは弾けない（新）
      if (a && !a.resolved) { a.resolved = true; S.action = null; S.queue = []; }
      landHit(BRK.flank, 'flank', true); if (S.mode !== 'broken') { setMode('staggered', 0.6); S.openHits = 1; } emit('flank', { deg: bg }); return;
    }
    if (m === 'attack' && a && !a.resolved && S.M && S.M.mk && S.M.guard) { mokoBlock(pa, true); return; }   /* 猛攻の打ちの最中に斬った：受け止める（打ちは止まらない） */
    if (m === 'attack' && a && !a.resolved) { En.B = clamp(En.B + BRK.windupHit * wardK(), 0, 100); emit('shallow'); return; }
    enemyGuard(pa);
  }
  // 構えている相手への斬り：受ける（基本）か、弾いて斬り返す（欲張り・構え直しの窓・読み）か（上の UKE）
  function enemyGuard(pa) {
    let why = '';
    if (S.M && S.M.mk && S.M.guard) { mokoBlock(pa, false); return; }   /* 猛攻の間は受け止める（弾き返さない）。docs/161 §18.2 */
    if (S.gt < S.guardUntil) why = 'set';
    else if (S.M && S.M.type === 'iai' && S.mode !== 'attack') why = 'read';   // 居合（docs/92）：静止している相手へ先に斬りかかると、必ず弾かれる＝動いた方が負け
    else if (S.gt - S.lastBlock < UKE.chain) why = 'greed';
    else if (UKK.on && S.uk && S.gt >= S.uk.on) why = 'stance';   /* 受けの構え：入り切った後の正面の斬りは必ず弾く */
    else if (!UKK.on || !S.E.ukk) { const p = clamp(((S.E.parry || 0) + (S.phase === 2 ? UKE.p2 : 0) + Math.min(UKE.habitMax, S.habit.attack * UKE.habit)) * (En.tw ? UKE.moving : 1), 0, UKE.max); if (r() < p) why = 'read'; }   /* 確率の弾き（読めない）は、受けの構えを持つ相手では出さない（段1。他の相手は段3 の置き場で決める） */
    if (why) { enemyDeflect(why); return; }
    // 受けられた：刃で受け止められ、相手は足を踏ん張って少し押される（0.18m）。こちらは押し戻されず、振りは止まらない（次の太刀へ続けられる＝続けると弾かれる）。当たりの止めは 45ms（斬れた 80ms より短い。スローではない）
    S.lastBlock = S.gt; pa.blocked = true; slow(UKE.stop, 0, 1);
    En.B = clamp(En.B + BRK.block * S.E.brk * wardK(), 0, 100); En.lastPressure = S.gt;
    const f = dirPE(); tween(En, En.x + f.x * UKE.push, En.z + f.z * UKE.push, 0.16, easeOut);
    emit('eblock', { step: pa.kind });
  }
  function fakeDeflect() {   // 偽の崩れに斬り込んだ：弾き返し → 返し斬り（予兆 L 秒）。返し斬りには構え直せない
    S.fakeUntil = 0; slow(0.14, 0.72, 0.22); const f = dirPE(); tween(P, P.x - f.x * 0.45, P.z - f.z * 0.45, 0.2); if (S.pa) { S.pa.recoil = S.gt; S.pa.deflected = true; }
    emit('deflected', { why: 'fake', step: S.pa ? S.pa.kind : '' }); S.queue = []; S.action = null; En.yaw = Math.atan2(P.x - En.x, P.z - En.z);   /* 回り込んだ太刀でも、弾き返した相手は主人公へ向き直って返す */
    startAction(r() < 0.5 ? 'kesa' : 'gyaku', { L: lerp(FGAP.L[0], FGAP.L[1], rf()), from: '' }); const a = S.action; if (a) { a.fakeR = true; S.lockUntil = a.T + C.late + 0.02; S.fakeLock = true; if (S.pa && S.pa.kind === 'iai') S.pa = null; S.iaiOn = false; } }
  function enemyDeflect(why) {
    if (ENm() && ENm().nidachi && (S.endNi !== S.ei || (S.endNiN || 0) < Math.min(3, (ENm().lv && ENm().lv.nidachi) || 1))) { S.endNiN = S.endNi !== S.ei ? 1 : (S.endNiN || 0) + 1; S.endNi = S.ei; if (S.pa) S.pa.blocked = true; S.lastBlock = S.gt; slow(UKE.stop, 0, 1); En.lastPressure = S.gt; emit('eblock', { step: S.pa ? S.pa.kind : '', ni: true }); return; }   // 二の太刀（エンドの授け）：1 戦に 1 度、弾かれる代わりに受け止められる（斬り返しが来ない）   // 斬りを弾かれた＝相手の弾きが成功した（旧作：110ms 止め → 520ms を 0.3 倍、青白い火花、0.45m のけぞる）。スローはこちらの弾きと同じく「弾きが成功した瞬間」なので残す（docs/01 2026-12-04）
    slow(0.14, 0.72, 0.22); S.guardUntil = S.gt + 0.26;
    const f = dirPE(); tween(P, P.x - f.x * 0.45, P.z - f.z * 0.45, 0.2); if (S.pa) { S.pa.recoil = S.gt; S.pa.deflected = true; }   // deflected：見せ方だけの印（present.js が「弾かれた」の形を出す。かわされた時は出さない）
    En.B = clamp(En.B + BRK.deflected * wardK(), 0, 100); P.P = clamp(P.P + 3 * C.dmg / metaK('guard'), 0, 100); P.lastHit = S.gt; S.deflects++; S.lastBlock = -9;
    emit('deflected', { why: why || '', step: S.pa ? S.pa.kind : '' });
    // 弾いた相手は、必ずすかさず斬り返す（docs/01 2026-12-04。旧は読み 0 の定速会は斬り返さず、他は確率＝弾かれても何も来ない時があった）。左右は五分。斬り返しは弾ける
    if (!['broken', 'falling', 'victory', 'defeat'].includes(S.mode)) { S.deflects = 0; S.queue = []; startAction(r() < 0.5 ? 'hangeki' : 'hangekiL'); }
  }

  // ── 居合（docs/110 §5、docs/118）：長押しで構え → 下へはじく＝崩し切り／上へはじく＝居合切り。技が開いていない時は何も変えない（構えに入らない） ──
  //   崩し切り：相手の打ちが届く時刻 T に対し、はじいた時刻 t が弾きの窓（T−t が −late〜parryWin）なら成功＝相手の技を断ち、構え（En.B）を一気に崩す。雑魚（囲みの人・エンドレスの相手）はその場で崩れて倒れる。
  //     届く技が窓の中に無い時にはじくと外れ＝大きな隙（kzMiss 秒は何もできない。近い相手はすかさず小薙ぎで返す）。
  //   居合切り：抜き打ち（当たりは 0.14 秒）。相手は受けるしかない（予兆の途中でも技を捨てて受ける）＝受けた相手に返しの隙（反撃の窓）が開く。届かなければ空を切って隙。
  //   構えている間は受け（弾き）の構えではない＝構えたまま相手の刃が届けば斬られる。離したら構えを解く。
  const IAI = { kzBrk: 55, kzReach: 4.4, kzMiss: 0.6, kzKill: 0.22, igBrk: 6, igGap: 1.15, igMiss: 0.5, igPush: 0.7 };
  S.IAI = IAI;
  const iaiOwned = () => !!(S.skills.kuzushi || S.skills.iaigiri);
  const zako = () => { const fr = FT[actEi()]; return !!fr && !fr.boss && !!(fr.zako || fr.mob); };   // 雑魚：囲みの人・エンドレスの相手（ボスは除く）
  S.zako = zako;
  // 構える（指が iaiMs 動かなかった）。構えられない時は false
  S.iaiHold = () => { if (S.fakeLock && S.gt < S.lockUntil) return false;   /* 偽の崩れの返し斬りの間は居合（崩し切り）でも抜けない */
    if (!iaiOwned() || S.done || S.fightOver || ['arrive', 'intro', 'broken', 'falling', 'victory', 'defeat'].includes(S.mode)) return false;
    if (S.hold && !/^(kuzushi|iaigiri)$/.test(S.hold.kind)) return false;
    if (S.gt < S.lockUntil || S.kz) return false;
    const pa = S.pa; if (pa && ((pa.def.hitAt !== undefined && !pa.hitDone) || pa.kind === 'hit' || pa.kind === 'issen')) return false;
    S.pa = { kind: 'iai', def: PA.iai, t0: S.gt, hitDone: true }; S.iaiOn = true; S.iaiT0 = S.rt; S.bufferU = false; S.guardLive = false;
    emit('iai', { on: true }); return true;
  };
  // 離した（何もはじかずに）＝構えを解く
  S.iaiRelease = () => { if (S.pa && S.pa.kind === 'iai') { S.pa = null; S.iaiOn = false; emit('iai', { on: false, why: 'release' }); return true; } return false; };
  function iaiFlick(dir) {
    const sk = S.skills, held = S.rt - (S.iaiT0 || S.rt);
    if (dir === 'D' && sk.kuzushi) { startKuzushi(held); if (S.hold) S.hold.flicked = dir; return true; }
    if (dir === 'U' && sk.iaigiri) { startIaigiri(held); if (S.hold) S.hold.flicked = dir; return true; }
    S.pa = null; S.iaiOn = false; emit('iai', { on: false, why: 'other' }); return false;
  }
  function startKuzushi(held) {
    S.iaiOn = false; const a = S.action, f = dirPE();
    S.kz = { t: S.gt, done: false, id: a && !a.resolved ? a.id : -1, held: held || 0 };
    S.pa = { kind: 'kuzushi', def: PA.kuzushi, t0: S.gt, hitDone: true };
    S.lastAtkRt = S.rt;
    emit('iaiDraw', { kind: 'kuzushi', held });
    // 窓の中に届く技が無い＝外れ（予兆の無い時・まだ早すぎる時）
    const live = a && !a.resolved && (a.move.rush ? !a.lunged || a.T - S.gt <= C.parryWin + 0.2 : a.T - S.gt <= C.parryWin);
    if (!live) kzMiss(f, a && !a.resolved ? 'early' : 'none');
  }
  function kzJudge(a) {
    const gk = a.T - S.kz.t, mv = a.move;
    if (gk < -C.late || gk > C.parryWin) return null;
    if ((S.M && S.M.guard) || Math.hypot(P.x - En.x, P.z - En.z) > IAI.kzReach || mv.arrow) { S.kz.done = true; S.guardStart = S.kz.t; S.guardWin = C.parryWin; S.guardSpam = true; return 'parry'; }   // 守りの区間・遠い矢：崩し切りは弾きとして受ける（崩しは無い）
    return 'kuzushi';
  }
  function kuzushiLand(a) {
    const K = S.kz; K.done = true; S.kz = null; S.chain++; nagiEnd('kuzushi');
    S.queue = []; S.action = null; const f = dirPE(), z = zako();
    const b0 = En.B; let amount = 0;
    if (z) { En.B = 100; amount = 100 - b0; }
    else { amount = hiB() * IAI.kzBrk * S.E.brk * (S.E.kz || 1) * SWm().pow * (SWm().lab.kuzushi || 1) * (ENm() && ENm().tame && K.held >= 1.0 ? 1.5 + ELv('tame', 0.2) : 1); En.B = clamp(En.B + amount, 0, 100); }   // 居合溜め（エンドの授け）：1 秒置いた崩し斬りは 1.5 倍   // 刀の威力・能力（docs/119）は番・ボスにだけ効く（雑魚は上の行で刀に依らず一撃＝無銘でも崩れる）
    S.fs.totB += En.B - b0; En.lastPressure = S.gt; S.deflects = 0;
    slow(C.freeze, 0.5, 0.2);   // 一拍（0.9 秒 × 0.14）より短く：叩き落とした形が見える長さ
    tween(P, P.x + f.x * Math.max(0, Math.min(0.9, f.d - C.minGap - 0.1)), P.z + f.z * Math.max(0, Math.min(0.9, f.d - C.minGap - 0.1)), 0.16, easeOut);
    tween(En, En.x + f.x * 1.0, En.z + f.z * 1.0, 0.26, easeOut);
    S.pa = { kind: 'kuzushi', def: PA.kuzushi, t0: S.gt, hitDone: true, landed: true };
    emit('kuzushi', { zako: z, amount, name: a.name, off: K.t - a.T });
    if (En.B >= 100) { breakEnemy(); if (z) S.kzKill = S.gt + IAI.kzKill; return; }
    setMode('staggered', C.gapPerf * (S.wGap || 1)); S.pendingGap = C.gapPerf; S.openHits = 0; S.counterUntil = S.gt + C.counterWin; S.counterKind = 'parry';
  }
  function kzMiss(f, why) {
    if (S.kz) S.kz.done = true; S.kz = null;
    S.pa = { kind: 'kzMiss', def: PA.kzMiss, t0: S.gt, hitDone: true }; S.lockUntil = S.gt + IAI.kzMiss; S.counterUntil = 0;
    tween(P, P.x + f.x * 0.5, P.z + f.z * 0.5, 0.18, easeOut);
    emit('kuzushiMiss', { why });
    if (['stalk', 'approach', 'open', 'retreat'].includes(S.mode) && f.d < 4.2 && !S.E.yumi && !(S.M && (S.M.type === 'iai' || S.M.type === 'beat'))) { S.queue = []; En.tw = null; startAction('quick2'); emit('punish', { kind: 'kuzushi' }); }   // 外した隙＝近い相手はすかさず返す
  }
  function startIaigiri(held) {
    S.iaiOn = false; S.counterUntil = 0; S.lastAtkRt = S.rt;
    startPA('iaigiri'); emit('iaiDraw', { kind: 'iaigiri', held });
  }
  function iaigiriLand(pa, f) {
    if (f.d > C.reach + 0.3 || S.mode === 'swap') { emit('whiff'); pa.whiff = true; S.lockUntil = Math.max(S.lockUntil, S.gt + IAI.igMiss); emit('iaigiriMiss', {}); return; }
    const a = S.action, MG = !!(S.M && S.M.guard), cut = !MG && !!(a && !a.resolved);
    if (MG) { enemyGuard(pa); return; }   // 守りの区間（受け切るまで斬れない）：居合切りもただの受けられ（技は断てない＝数は弾いて数える）
    if (cut) { a.resolved = true; a.res = 'forced'; }
    S.queue = []; S.action = null; S.lastBlock = -9;
    En.B = clamp(En.B + hiB() * IAI.igBrk * S.E.brk * (S.E.mobK || 1) * SWm().pow * (SWm().lab.iaigiri || 1), 0, 100); En.lastPressure = S.gt;   // 刀の威力・能力（docs/119）
    slow(0.1, 0.42, 0.3);
    tween(En, En.x + f.x * IAI.igPush, En.z + f.z * IAI.igPush, 0.2, easeOut);
    emit('iaigiri', { cut });
    if (En.B >= 100) { breakEnemy(); return; }
    S.guardUntil = 0; setMode('staggered', IAI.igGap); S.pendingGap = IAI.igGap; S.openHits = 0; S.counterUntil = S.gt + IAI.igGap; S.counterKind = 'parry';
  }
  function iaiTick() {
    if (S.iaiOn && !(S.pa && S.pa.kind === 'iai')) { S.iaiOn = false; emit('iai', { on: false, why: 'cancel' }); }
    if (S.kz && S.kz.done) S.kz = null;
    else if (S.kz && S.gt > S.kz.t + C.parryWin + 0.05) { const a = S.action, g = a && !a.resolved ? a.T - S.kz.t : 9; if (!(g >= -C.late && g <= C.parryWin)) kzMiss(dirPE(), 'late'); }
    if (S.kzKill && S.gt >= S.kzKill) { S.kzKill = 0; if (S.mode === 'broken') issen(); }
  }
  // ── 相手の技 ──
  function startAction(name, hk) {   /* 道の上の物の避けの間（§15.9）：物の動きの頭と相手の予兆の頭を 0.5 秒離す（その間は構えを始めない） */ if (S.hz && !hk && S.gt >= S.hz.quietA && S.gt < S.hz.quietB && !HZQ_EX[name] && !(MOVES[name] && MOVES[name].hangeki)) {   /* 返し・斬り返し（相手の応じ）は止めない（呼ぶ側が S.action を使う） */ S.queue = [name].concat(S.queue || []); return; }   /* 相手の型（mode）は替えない（替えると立ち回りが動き、主人公の向きが乱れた＝qa F1・F2） */
  /* hk：偽りの予兆（変化。docs/161 案 A）で替わった後の技。{ from, L } */
    const mv = MOVES[name], stall = S.E.stall ? 1 / (1 + 0.5 * clamp((S.rt - S.fightT0 - S.E.stall) / 25, 0, 1)) : 1,   /* 環：一戦が長引くと予兆が縮む（最大 0.67 倍。弾き続けるだけで終わらない遊び手を防ぐ。docs/86 §4.2） */
    k = mv.fixed ? 1 : S.E.tempo * C.enemySpeed * (S.phase === 2 ? 0.92 : 1) * stall;
    if (S.uk) ukOff();   /* 打ちに出たら構えは解く */
    const a = { name, move: mv, t0: S.gt, O: mv.O * k, W: mv.W * k, S: mv.S, F: mv.F, R: mv.R * (S.wGap || 1), peril: null, form: mv.form || (mv.leap ? 'leap' : mv.dash ? 'dash' : mv.shape === 'arc' ? 'slash' : mv.name === '振り下ろし' ? 'over' : 'thrust'), resolved: false, lunged: false, id: (S.actN = (S.actN || 0) + 1) };
    if (mv.arrow) { const f = dirPE(), d3 = Math.hypot(f.d, S.hOf(En.x) + 0.3); a.S = clamp(d3 / (ARMS.v * (mv.av || 1)), ARMS.S[0] / (mv.av || 1), ARMS.S[1]); a.d3 = d3; }   /* av：強弓は矢が速い（飛ぶ時間が短い。予兆の溜めが長い） */   // 矢：飛ぶ時間＝放つ時の距離（高さ込み）÷ 矢の速さ。放つ（T−S）までの予兆の長さは他の技と同じ式
    if (S.E.hardT && S.E.hardT < 1) { const tl = a.O + a.W + a.S, t0l = (a.O + a.W) / S.E.hardT + a.S, fl = Math.min(HARD.floor, t0l); if (tl < fl && a.O + a.W > 0) { const kk = (fl - a.S) / (a.O + a.W); a.O *= kk; a.W *= kk; } }   /* 高難易度で縮めた予兆も 0.35 秒（元がそれより短ければ元の長さ）より短くしない（§15） */
    if (S.E.ichi && !hk && !mv.fixed) { S.atkSeq = (S.atkSeq || 0) + 1; if (S.atkSeq % 3 === 0) a.ichi = true; }   /* (B) 終：3 太刀目は一拍でないと受け切れない（窓の幅は変えない。予兆の印で読める。§15） */
    a.rt0 = S.rt;
    a.T0 = a.t0 + a.O + a.W + a.S;
    const MB = S.M && S.M.type === 'beat' ? S.M : null, noHold = MB || (S.M && S.M.type === 'iai');
    if (mv.ohold && !noHold) {   // 大太刀：担いだ頂点で止める長さが毎回違う（起＝最初の 2 手は止めない）。止めの有無・長さは予兆の頭では見えない（音も同じ）。見えるのは止めの後の「落ち」
      const ki = S.arcK <= ARC.ki && !S.teach, Hh = ki || r() < ARMS.none ? 0 : lerp(ARMS.hold[0], ARMS.hold[1], r());
      if (Hh > 0) { a.W += Hh; a.held = true; a.ohold = Hh; } }
    else if (!noHold && !mv.fixed && !mv.rush && !o.noDelay && !(S.mokoSet && !(S.M && S.M.ku))) {   /* 猛攻の打ちは溜めない（頭上で止まって見えた。最後の大振りは下の lastK で伸ばす。句＝光で読む溜めは残す） */   // 溜め：拍子を外す（刃を掲げたまま一拍おく）。問い（QUIRK）の拍の癖はここ。起（最初の 2 手）は溜めない
      const Qr = S.Q, n = S.fk++, ki = S.arcK <= ARC.ki && !S.teach;
      const hold = S.M && S.M.ku && !hk ? r() < (S.M.tame != null ? S.M.tame : 0.5) : ki || (KT && mv.drop && S.onLedge) ? false : mv.hold ? true :   /* 句（docs/161 §8、案 B）：溜めるかは半々で、合図は打ちの前の刃の光だけ（拍の位置では読めない） */   /* 越屋根からの降り打ちは溜めない（溜める間に段が主人公の脇まで流れて来た。docs/140 §19） */ Qr.third ? n % 3 === 2 : Qr.nidan ? mv.w >= 1.2 : r() < ((S.E.delay || 0) + (Qr.lee && S.along > 0 ? 0.3 : 0)) * (1 - EASE.delay * S.ease);
      if (hold) { a.W *= 1.55; a.held = true; } }
    if (MB && MB.slots.length && !mv.rush) { let T = MB.slots.shift(); const base = a.t0 + a.O + a.S; while (T - base < MOD.beatMin) { T += MB.bt; for (let i = 0; i < MB.slots.length; i++) MB.slots[i] += MB.bt; } a.W = T - base; a.beat = T; MB.strikes.push(T); }   // 拍の区間：打ちの時刻を拍の上へ（溜めの長さで合わせる。間に合わなければ次の拍へ＝句の後ろもずらす）   // 溜め：拍子を外す（刃を掲げたまま一拍おく）
    if (hk) { const kk = Math.max(0.05, (hk.L - a.S) / ((mv.O + mv.W) || 1)); a.O = mv.O * kk; a.W = mv.W * kk; a.held = false; a.ohold = 0; a.T0 = a.t0 + a.O + a.W + a.S; a.henka = hk.from; }   /* 変化：替わった後の予兆の長さ L（下限 0.35 秒を守る）。速さは構えの速さで見える（O・W を同じ倍で縮める） */
    if (S.mokoSet) { const K = S.mokoSet; S.mokoSet = null; if (K.lastK) a.W *= K.lastK; const need = K.vis - (a.O + a.W); if (need > 0) a.W += need; a.mk = true; a.T0 = a.t0 + a.O + a.W + a.S; }   /* 猛攻の打ち：最後は大振り（溜めを伸ばす）、前の打ちの返りに重なる分だけ予兆を伸ばす */
    a.T = a.t0 + a.O + a.W + a.S; a.aim = En.yaw;
    { const HK = KT && KT.HENKA, hv = S.E.henka, to = hv && HK && HK.on && !hk && !S.teach && (S.arcK > ARC.ki || hv.ki) && !(S.M && (S.M.type === 'beat' || S.M.type === 'iai' || S.M.type === 'dark' || S.M.nohk)) && !mv.rush && !mv.leap && !mv.drop && !mv.feint && !mv.mk && !mv.fixed && (hv.to || HK.to)[name];
      if (to && r() < (Q && Q.get && Q.get('hkp') ? +Q.get('hkp') : hv.p != null ? hv.p : HK.p)) {   /* ?hkp＝変化の割合を上書き（撮る・測る用） */
        const ld = S.M && S.M.ku ? lerp(S.M.lead + 0.05, S.M.lead + 0.25, r()) : lerp(HK.lead[0], HK.lead[1], r()),   /* 句の中は刃の光（打ちの lead 秒前）より前に替わる＝光は嘘をつかない */ L = Math.max(HK.min, lerp(HK.L[0], HK.L[1], r())); a.hk = { t: Math.max(a.t0 + HK.vis, a.T - ld), to, L, from: name }; } }   /* 変化の予定：X の打ちの lead 秒前に Y へ替わる。X の頭から vis 秒は X に見せる */
    if (mv.mk) { const from = mv.mk.open ? mv.mk.side : -mv.mk.side, cy = S.camYaw || 0, Dx = from * Math.cos(cy), Dz = -from * Math.sin(cy), ay = En.yaw; a.lean = Math.sign(Math.cos(ay) * Dx - Math.sin(ay) * Dz || 1) * 35 * DEG; a.aim = En.yaw + a.lean;   // 招き返し（docs/140 §20）：弧を来る側（画面の左右）へ 35° 寄せる＝見た目の手掛かり
      if (!mv.mk.open) { a.T0 = a.T - (mv.mk.late || 0.18) * k; a.mkLate = true; } }   // 拳＝反対側から回り込む分だけ遅れて来る（W に 0.18 秒足してある）。読めなければ開いた手の時刻で押す（bot：T0）
    S.action = a; setMode('attack', 9);
    // 型（docs/140）：本物の印（偽を持つ相手の本物は全部、予兆の分かれ目で踏み込む／刃が返る）・詰め突き（溜めの間に歩みで詰める）・囮（番の予兆の頭に、待ち手が出る素振り）
    { const mk = mv.mark || (!mv.fixed && !mv.feint && S.E.mark) || null; if (mk) { a.mark = mk; a.markAt = a.t0 + (a.O + a.W) * FEINT.mark; } }
    if (mv.creep) { const f = dirPE(), go = clamp(f.d - 2.6, 0, mv.creep); if (go > 0.1) tween(En, En.x + f.x * go, En.z + f.z * go, a.O + a.W, smooth); }
    if (S.G && TEAM.otori && (FT[actEi()] || {}).team === 'otori' && !mv.fixed) S.otoriAt = a.t0 + TEAM.otori.at;
    if (S.bigNext) { S.bigNext = false; a.big = true; }
    if (S.mix) S.mix.n++;
    emit('tell', { name, peril: null, form: a.form, shape: mv.shape, dur: a.T - a.t0, held: (!!a.held && !a.ohold) || name === 'iai', big: !!a.big, wpn: S.E.wpn || '', cnt: mv.cnt || 0, both: !!mv.both, spin: !!mv.spin, mir: !!mv.mir, mark: a.mark || '', henka: a.henka || '', ichi: !!a.ichi });   // 大太刀の止めは予兆の頭で知らせない（息の音を鳴らさない＝問いは「落ちを待てるか」）   // held＝溜める技（拍の癖）、big＝結の大技の頭（見せ方・音の担当が読める）
  }
  function zoneHit(a) {
    const dx = P.x - En.x, dz = P.z - En.z, d = Math.hypot(dx, dz), mv = a.move;
    if (mv.shape === 'circle') return d <= mv.reach;
    if (d > mv.reach + 0.15) return false;
    const ang = wrap(Math.atan2(dx, dz) - a.aim);
    if (mv.shape === 'arc') return Math.abs(ang) <= mv.half * DEG;
    return Math.abs(ang) < Math.PI / 2 && Math.abs(d * Math.sin(ang)) <= mv.lw;
  }
  function judge(a) {
    if (S.kz && !S.kz.done) { const k = kzJudge(a); if (k) return k; }   // 崩し切り（docs/118）：弾きと同じ間で下へはじいた
    const gt = S.gt, g = a.T - S.guardStart, v = a.T - S.dodgeStart, mv = a.move;
    const near = Math.hypot(P.x - En.x, P.z - En.z) <= mv.reach + 1.6;   // 遠くで滑っても見切りにはならない
    if (near && v >= -C.late && v <= C.dodgeWin) { if (v <= C.perfDodge && S.dodgeClean) return 'mikiri'; if (mv.shape !== 'arc' || mv.evade) return mv.evade ? 'mikiri' : 'dodge'; }   // 薙ぎ（扇）は、ぎりぎりの抜けでないと抜けられない
    if (!zoneHit(a)) return 'miss';
    if (g >= -(C.late + 0.06) && g <= C.guardWin) {
      if (g <= S.guardWin) return (g <= C.perfEarly && g >= -C.perfLate && !S.guardSpam) ? 'perfect' : 'parry';
      return S.guardSpam ? 'hit' : 'block';   // 連打は受けにもならない
    }
    if (gt < a.T + C.late + 0.06) return null;   // 遅れの入力を少し待つ
    return 'hit';
  }
  // 体験の層（docs/121 C-4、統括の決定）：型の戦いの「同じ間の繰り返し」を、回を追うごとに詰める。予兆の長さ・弾きの窓・被害は変えない
  //   siege（守りの区間）：受けた数 n で、次の様子見を 0.6 → 0.2 秒、弾きのスローを 1 → 0.3 倍へ。回数は 5 回まで（C-5。押し返しは変えない）
  const modU = () => { const M = S.M; return M && M.guard ? clamp((M.n - 1) / Math.max(1, M.count - 1), 0, 1) : 0; };
  const stalkT = (t) => { const M = S.M; if (M && M.guard && M.tight && !SGX('gap')) return lerp(0.6, 0.2, modU()); return t; };
  function applyImpact(a, res) {
    if (res === 'parry' && a.ichi) { res = 'block'; S.ichiMiss = (S.ichiMiss || 0) + 1; emit('ichiMiss', {}); }   /* (B)：一拍の要る太刀を普通に弾いた＝受け切れない（受けと同じ：押されて傷 7×重さ） */
    a.resolved = true; a.res = res; S.lastResult = res;
    if (res === 'kuzushi') { kuzushiLand(a); return; }
    const MG = S.M && S.M.guard ? S.M : null; if (MG && MG.mk) mokoAfter(a, res); else if (MG) { MG.n++; if (MG.n >= MG.count && !MG.relAt) MG.relAt = S.gt + 0.3; emit('modCount', { n: MG.n, of: MG.count }); }   // 守りの区間：受け切った数
    const f = dirPE(), mv = a.move;
    if (S.teach) { const T = S.teach; if (res === 'parry' || res === 'perfect') { T.parry++; T.miss = 0; T.wait = true; } else if (res === 'hit') { if (++T.miss >= 2) { T.miss = 0; T.armP = 1; } } }   // 教え：弾けずに 2 回続けて斬られたら、止めと指の形をもう一度
    if (res === 'parry' || res === 'perfect') {
      const pf = res === 'perfect';
      S.gapPf = pf;   // 一拍で開いた差か（決めの格）
      if (pf) { S.fs.perfects++; S.nagi = Math.min(2, (S.nagi || 0) + 1); S.nagiAt = S.gt; S.nagiUsed = false; emit('nagi', { depth: S.nagi }); } else nagiEnd('parry');   // 拍の三段：一拍＝凪（続けると深い凪）。普通の弾きで解ける
      { const b0 = En.B; En.B = clamp(En.B + (mv.evade ? BRK.block * 2 : (pf ? BRK.perfect : S.E.ichiOnly ? 0 : BRK.parry) * mv.w) * S.E.brk * wardK() * SWm().pow * SWm().par * endPar(pf), 0, 100); S.fs.totB += En.B - b0; if (pf) S.fs.perfB += En.B - b0; } En.lastPressure = S.gt; S.chain++;   // 突進（evade）を弾いても体幹はほとんど削れない
      if (a.name === 'iai') En.B = clamp(En.B + (pf ? 100 : MOD.iaiPar), 0, 100);   // 居合を弾いた：一拍ならその場で崩れる
      { const sk = MG && MG.tight && !SGX('slow') ? lerp(1, 0.3, modU()) : 1; if (pf) slow(C.freeze, C.perfSlowT * sk, C.perfSlowK); else slow(C.freeze, C.slowT * sk, C.slowK); }
      S.counterUntil = MG || (ENm() && ENm().mugaeshi) ? 0 : S.gt + C.counterWin; S.counterKind = 'parry';   // 無返しの誓い：反撃の窓を開けない
      if (S.pa && S.pa.kind === 'deflect') S.pa.snap = S.gt;
      tween(En, En.x + f.x * (pf ? 0.9 : 0.35), En.z + f.z * (pf ? 0.9 : 0.35), 0.22);
      emit(pf ? 'perfect' : 'parry', { off: S.guardStart - a.T, chain: S.chain, greed: !!a.greed });
      const last = !S.queue.length || mv.w >= 1.4 || pf;
      if (last && (MG || mv.evade)) { S.queue = []; S.action = null; setMode('open', 0.22); if (mv.evade) S.counterUntil = 0; }   // 守りの区間：弾いても差は開かない（次がすぐ来る）
      else if (last) { S.queue = []; S.action = null; { const gp = (pf ? C.gapPerf : C.gap) * (S.wGap || 1) * (S.E.gapK || 1) * endGap() * (1 + (o.regap === undefined ? ARMS.regap : o.regap) * clamp(En.B / 100, 0, 1)); setMode('staggered', gp); S.pendingGap = gp; } S.openHits = 0; }   // 風：弾いた後の差も相手の間（追い風で長く、向かい風で短い。反撃の窓は変えない）
      if (MG || hoHold()) En.B = Math.min(En.B, 92);   // 受け渡しの初出（組の最初の差）も崩れない＝必ず受け渡しで終える（docs/140 §3.5）   // 守りの区間では崩れない（崩しは解放の追い抜き・突風が受け持つ。旧は弾きの積み重ねで先に崩れ、解放が 0.15 回／戦しか起きなかった）
      if (En.B >= 100) breakEnemy();
    } else if (res === 'block') {   // 早すぎた：受け（旧作：鈍い火花、0.35m 押される、被害 7×重さ）
      P.P = clamp(P.P + 7 * mv.w * C.dmg * S.E.dmg * eHiB() / metaK('guard'), 0, 100); P.lastHit = S.gt; En.B = clamp(En.B + BRK.block * wardK(), 0, 100); S.endChain = 0;
      nagiEnd('block'); tween(P, P.x - f.x * 0.35, P.z - f.z * 0.35, 0.18); emit('block', { off: S.guardStart - a.T, why: 'early' });   /* F-1：why は present の 'k' で読める（hit＝early|late|none、block＝early、deflected＝set|read|greed、mash＝連打の躱し） */
      if (P.P >= 100) defeat();
    } else if (res === 'mikiri') {
      a.missed = true; S.chain++;
      if (S.gt < S.readUntil) { S.queue = ['kaeshi']; S.counterUntil = 0; emit('readDodge'); }
      else { S.queue = []; S.counterUntil = S.gt + C.counterMik; S.endMik = S.gt + C.counterMik;   /* 見切り返し（エンドの授け）：この窓の中の最初の太刀が深い */   /* 見切りのスロー（旧作 0.95 秒を 0.3 倍）はやめた：スローは弾きが成功した瞬間だけ（docs/01 2026-12-04）。反撃の窓（ゲーム内 1.3 秒）は同じ */ S.counterKind = 'mikiri'; S.evadeMik = !!mv.evade; emit('mikiri', { off: S.dodgeStart - a.T, evade: !!mv.evade }); }
    } else if (res === 'dodge') { a.missed = true; emit('dodge'); if (S.gt < S.readUntil) { S.queue = ['kaeshi']; emit('readDodge'); } }
    else if (res === 'miss') { a.missed = true; En.B = clamp(En.B + (SKJ && mv.rush && S.M && S.M.type === 'joust' ? MOD.joustWhiff : BRK.whiff) * S.E.brk * wardK(), 0, 100);   if (SKJ && mv.rush && S.M && S.M.type === 'joust') { S.jHold = S.gt + MOD.joustHold; if (En.B >= 100) { emit('miss', { name: a.name, d: f.d }); breakEnemy(); return; } }   /* 擦れ違い（docs/121 C-6、統括の決定）：突進を避けて空を切らせた時の崩しを大きく（4 → joustWhiff）し、離れても joustHold 秒は戻らない（旧は離れて 0.8 秒で毎秒 9 ずつ戻り、次の突進までに消えていた）。溜まり切ったら、空を切った勢いのまま崩れる */ En.lastPressure = S.gt; emit('miss', { name: a.name, d: f.d }); }   // 空を切らせる＝相手の体幹が少し乱れ、息を継げない
    else {
      P.P = clamp(P.P + (22 + 13 * mv.w) * (a.greed ? 1.5 : 1) * C.dmg * S.E.dmg * loD() * (1 - EASE.dmg * S.ease) / metaK('life') * SWm().dmg, 0, 100); P.lastHit = S.gt; S.chain = 0; S.endChain = 0;
      if (ENm() && ENm().ichi) { if (S.endShield) S.endShield = false; else P.P = 100; }   // 一太刀の誓い：一度斬られたら倒れる（薄氷の盾があれば 1 度だけ免れる）
      S.lockUntil = S.gt + 0.3; S.pa = { kind: 'hit', def: PA.hit, t0: S.gt, hitDone: true };
      tween(P, P.x - f.x * 0.6, P.z - f.z * 0.6, 0.2);
      const g = a.T - S.guardStart, why = (g > C.guardWin && g < 1 ? 'early' : (g < -(C.late + 0.06) && g > -0.5 ? 'late' : 'none'));
      S.fs.hits++; nagiEnd('hit'); S.lastHitMove = mv; emit('hit', { name: a.name, why, greed: !!a.greed, cause: hitCause(a), vis: +(a.T - a.t0).toFixed(3), visRt: a.rt0 != null ? +(S.rt - a.rt0).toFixed(3) : undefined });   // lastHitMove：見せ方だけ（倒れる一太刀は defeat() が S.action を消してから present が読むため、斬られの向きが常に「突き」になっていた。docs/78 §18）
      if (P.P >= 100) defeat();
    }
  }
  // 命 ＋1（docs/01 2026-12-11、swords.js の mods().life）：国宝刀（1 回）・神器刀（2 回、2026-12-15）を装備している間、1 ステージの挑戦につきその回数だけ、体力が尽きてもその場で起き上がる。体力は満たす。
  //   続きの品（復活の札）より先に使う（負けの画面へ行かない）。相手は一歩退いて構え直す（起きた直後に斬られて終わらない）。教え（dojo）では使わない。1 戦目へ戻る（新しい挑戦）と、また 1 回
  //   使った回数で数える（神器刀は 2 回、2026-12-15）。S.lifeUsed は回数（旧の保存の true は 1 として読む＝lifeN）
  const lifeN = () => (S.lifeUsed === true ? 1 : Math.max(0, S.lifeUsed | 0)), lifeLeft = () => Math.max(0, (SWm().life | 0) - lifeN());
  //   ボス戦でも使える（オーナー 2026-12-16「ボス戦でも使えるようにしておいて」、docs/01。前の 2026-12-11 の「ボス戦では使えない」を改めた）。?lifeboss=0 で前の「ボス戦では使えない」（比べる用）
  const LIFE_NOBOSS = !!(Q && Q.get('lifeboss') === '0');
  S.lifeLeft = () => (SG && (SG.dojo || SG.end) ? 0 :   /* エンドでは命 ＋1 を使わない（docs/150 §4.2） */ LIFE_NOBOSS && FT[S.ei] && FT[S.ei].boss ? 0 : lifeLeft());
  const LIFE_FILL = Q && Q.has('lifefill') ? clamp(+Q.get('lifefill') || 0, 0.05, 1) : 1;   // 起き上がった時の体力（既定は満たす＝1。?lifefill=0.5 は比べる用）
  //   見せ方の時間（実時間、docs/134 §9）：倒れかけて止まる（0.3 倍、REV.rise 秒）→ 足元の輪と、体力のバーが空から満ちる（REV.fill 秒）→ 起きて走る。満ちる間も相手は退いて守る
  const REV = { rise: 0.55, fill: 0.6 };
  // 新しい流れ（RV、docs/149。オーナー 2026-12-12「少し暗くなってタッチしたら独自の概念で復活」）：倒れる（RV2.fall 秒で時間が 0 へ落ちる）→ 待つ（遊びは止まる。相手は斬らない）
  //   → 触れる（rvTouch。触れなければ RV2.auto 秒で自ら起きる）→ 起き上がり（reviveRise・reviveUp は前と同じ）。o.rvWait が無い時（simulate・?rv=0）は前の作り
  const RV2 = o.rvWait ? { fall: 0.6, auto: 5.0, min: 0.35 } : null;
  function revive() { S.lifeUsed = lifeN() + 1; S.revives = (S.revives || 0) + 1; P.P = 100; P.lastHit = S.gt; S.action = null; S.queue = []; S.pa = null; S.counterUntil = 0; S.lockUntil = S.gt + 0.55;
    if (RV2) { S.rv = { t0: S.rt, rise: false, wait: true, w0: S.rt }; rvBack(0.18); S.guardUntil = S.gt + 9; emit('revive', { left: lifeLeft(), wait: true }); return; }   // 倒れの 0.6 秒（遊びの時間で約 0.24 秒）のうちに、相手は得物を引いて半歩退き、構え直す（得物が主人公の体に刺さったまま止まらない。統括 2026-12-12）。待つ間はそのまま止まる
    S.rv = { t0: S.rt, rise: false };
    rvBack(); slow(0, REV.rise + REV.fill + 0.3, 0.3); emit('revive', { left: lifeLeft() }); }
  const rvBack = (dur) => { const f = awayDir(dirPE()); tween(En, En.x + f.x * 0.8, En.z + f.z * 0.8, dur || 0.5, easeOut); S.guardUntil = S.gt + 1.0; setMode('retreat', 1.1); };   // 相手は半歩だけ退く（大きく退くと、二人を収める画が広がって主人公が画の端で切れた）
  // 触れた（または待ちが尽きた）：起き上がりの段へ。倒れの途中（RV2.min 秒より前）の触れは受けない＝斬られた指の続きで起きてしまわない
  const rvTouch = (auto) => { const v = S.rv; if (!v || !v.wait || S.rt - v.w0 < RV2.min) return false; v.wait = false; v.t0 = S.rt - REV.rise + RV2.touch; P.lastHit = S.gt;
    S.guardUntil = S.gt + 1.0; setMode('retreat', 1.1); slow(0, RV2.touch + REV.fill + 0.3, 0.3); emit('rvTouch', { auto: !!auto, wait: +(S.rt - v.w0).toFixed(2) }); return true; };
  if (RV2) RV2.touch = 0.2;   // 触れてから起きる（reviveRise）まで。案 1 の「斬れる」瞬間（revive.js の 0.18 秒）に起きて、カメラも遊びの画へ戻る
  S.rvTouch = rvTouch;
  // 途中で出た戦いの続き（js/run.js、docs/159）：ボスの第何形かを戻す。形の替わり（'phase'＝見た目・景の仕掛け）は戻す形の数だけ出す。体幹・体力は run.js が直に戻す
  S.runHold = () => { S.holdPend = 1; S.action = null; S.queue = []; };
  S.runPhase = (n) => { while (S.phase < Math.min(n | 0, S.E.phases || 1)) { S.phase++; emit('phase'); } modBegin(); };
  const reviveTick = () => { const v = S.rv; if (!v) return; const u = S.rt - v.t0, lo = Math.round(100 * (1 - LIFE_FILL));
    if (v.wait) { if (!v.waitEv && u >= RV2.fall) { v.waitEv = true; emit('rvWait'); } if (u >= RV2.fall + RV2.auto) rvTouch(true); return; }
    if (!v.rise && u >= REV.rise) { v.rise = true; emit('reviveRise'); }
    if (v.rise) { const k = Math.min(1, (u - REV.rise) / REV.fill); P.P = Math.min(P.P, 100 + (lo - 100) * k); if (k >= 1) { S.rv = null; emit('reviveUp'); } } };
  function defeat() { if (S.done) return; if (S.dev.god) { P.P = 0; return; } /* 開発者モードの無敵（通常は false） */ if (S.rv) { P.P = Math.min(P.P, 99.9); return; } /* 起き上がりの間は倒れない */ if (S.lifeLeft() > 0 && !['falling', 'victory'].includes(S.mode)) { revive(); return; } modEnd(); setMode('defeat', 9); S.action = null; S.queue = []; slow(0, 1.5, 0.2); /* 負けの瞬間は 0.2 倍（docs/100 §5。旧 0.35 倍 0.85 秒） */ emit('defeat'); S.fightOver = { won: false, at: S.rt }; }
  function noteDodge() {
    S.dodgeLog = S.dodgeLog.filter((t) => S.gt - t < 9); S.dodgeLog.push(S.gt);
    if (S.gt >= S.readUntil && S.E.read > 0 && S.dodgeLog.length >= 4) { S.readUntil = S.gt + 7; S.dodgeLog = []; emit('reading'); }
  }
  function pickPattern() {
    const d = dirPE().d, E = S.E;
    if (E.script && S.teach && S.scriptI < E.script.length) return E.script[S.scriptI++].slice();
    const band = d < 2.2 && E.close ? 'close' : d < C.nearR + 0.3 ? 'near' : d < C.farR ? 'mid' : 'far';
    const list = E[band], hb = S.habit;
    const ws = list.map((pat) => { const mv = MOVES[pat[0]]; if (!mv) return 0.6; let w = 1; if (mv.shape === 'line') w += hb.back * 0.5; if (mv.shape === 'arc') w += hb.strafe * 0.5; return w; });
    let x = r() * ws.reduce((a, b) => a + b, 0), i = 0; for (; i < ws.length - 1; i++) { x -= ws[i]; if (x <= 0) break; }
    return list[i].slice();
  }
  const awayDir = (f) => { if (!o.flow) return f; const gx = f.x, gz = f.z + 0.9, l = Math.hypot(gx, gz); return l < 0.2 ? f : { x: gx / l, z: gz / l, d: f.d }; };
  function nextToken() {
    while (S.queue.length) {
      const tk = S.queue.shift();
      if (tk === 'approach') { setMode('approach', 1.6); return; }
      if (tk === 'circ') { const f = dirPE(), c = camP(), sg = Math.sign(wrap(Math.atan2(En.x - P.x, En.z - P.z) - c.yaw)) || (r() < 0.5 ? 1 : -1), a0 = Math.atan2(En.x - P.x, En.z - P.z), a1 = a0 - sg * 1.2, R1 = clamp(f.d, 2.6, 3.4); tween(En, P.x + Math.sin(a1) * R1, P.z + Math.cos(a1) * R1, 0.5, smooth); setMode('approach', 0.55); return; }   /* 回る間は斬られる隙にしない（退きの間は斬れる＝撮りで回りの最中に斬られて予兆が切れた） */   // 回り込み（docs/140 §3.2）：横へ 70° 滑ってから打つ。回る間は予兆を始めない（次の技は着いてから）。回る向きは画の中ほどへ
      if (tk === 'retreat') { const f = awayDir(dirPE()), sd = (r() - 0.5) * 2.4; tween(En, En.x + f.x * 3.4 - f.z * sd, En.z + f.z * 3.4 + f.x * sd, 0.6, easeOut); setMode('retreat', 0.75); S.guardUntil = S.gt + 0.5; return; }
      startAction(tk); return;
    }
    setMode('stalk', 0.3);
  }
  function ukOff() { if (!S.uk) return; S.uk = null; S.ukEnd = S.gt; emit('ukStance', { on: false }); }
  S.ukOn = () => !!(S.uk && S.gt >= S.uk.on);
  function think() {
    if (KT && S.E.suzu && S.phase === 2 && !S.entryNext) { const n = S.mkN = (S.mkN || 0) + 1, open = n !== 2 && (n <= 3 || r() < 0.5), side = r() < 0.5 ? 'L' : 'R'; S.queue = ['mk' + (open ? 'o' : 'f') + side]; nextToken(); return; }   // 鈴の頭の第二形＝招き返し（docs/140 §20）：1 回目は開いた手、2 回目は必ず拳、3 回目は開いた手、4 回目から半々（第二形の合図は 1 戦に約 2 回＝3 回目の拳ではほとんどの人が拳を見ない。統括 2026-12-11 の『3 回目は拳』を測って 2 回目へ）
    S.habit.back *= 0.9; S.habit.strafe *= 0.9; S.habit.attack *= 0.93;
    if (S.M && S.M.type === 'beat') { beatPhrase(); nextToken(); return; }
    if (S.entryNext && KT && (MOVES[S.entryNext] || {}).drop && MOVES[S.entryNext].cnt && !S.onLedge) S.entryNext = null;   /* 鈴の数え降りは越屋根の上でだけ（段に乗れなかった入りは数えずに普通に始める） */
    if (S.entryNext && KT && S.onLedge && (En.hy || 0) > 0.5) { if (En.z - P.z > (S.vScroll || C.cruise) * ((MOVES[S.entryNext] || {}).O || 0.3) + 7 && S.gt - (S.ledgeWait || (S.ledgeWait = S.gt)) < 3) { S.modeUntil = S.gt + 0.1; return; } S.ledgeWait = 0; if (En.z - P.z > LEDGE_GIVEUP) { ledgeGiveUp(); return; } S.remEntry = true; }   /* 3 秒待っても段が遠い（帯の伸びで段が逃げ続ける）時は、段から降りて普通に詰める（降り打ちを 10m 超から跳ばない。docs/154 Q21） */   /* 段が 3 秒で近づかなければ（帯の伸びで段が先へ逃げる＝S7 の主の帯）待つのをやめて打つ */   /* 間合いに入ったら画の内を待たない（待つと段が主人公の後ろへ流れ去り、後ろから跳んだ） */   // 越屋根の上の入り（docs/140 §19）：段が流れて来て 6.5m 内に入るまで乗ったまま待つ（跳び始めで主人公の約 7m 前＝街の流れの速さ×起こりの秒＋7m まで待つ。脇 3.3m の段は近いと縦長の画の端で切れる。遠い段から 15m 跳ぶ・画の端で切れるのを避ける。統括 2026-12-11）
    if (S.entryNext) { const G = S.G || S.vg; if (S.viewFn && !S.remEntry && !inView(En.x, En.z) && S.gt - (G.entT || (G.entT = S.gt)) < MOBR.viewMax) { S.modeUntil = S.gt + 0.1; return; }   // 入りの一太刀：画の内に入ってから予兆を始める（来かたの公平さ、docs/140 §3.4）
      G.entT = 0; S.remEntry = false; S.queue = [S.entryNext]; S.entryNext = null; S.arcK++; nextToken(); return; }
    if (UKK.on && S.E.ukk && !S.uk && !S.teach && !(S.M && (S.M.guard || S.M.type === 'iai' || S.M.type === 'beat')) && dirPE().d < UKK.near && !(S.pa && S.pa.def && S.pa.def.hitAt !== undefined && !S.pa.hitDone) && S.gt - (S.ukEnd || -9) > (S.E.ukk.gap || UKK.gap) && r() < (S.E.ukk.p != null ? S.E.ukk.p : UKK.p)) {   /* 受けの構えに入る（主人公が斬っている最中は入らない＝押した時に見えていた形で決まる） */
      const du = lerp((S.E.ukk.dur || UKK.dur)[0], (S.E.ukk.dur || UKK.dur)[1], r()); S.uk = { t0: S.gt, on: S.gt + UKK.enter, until: S.gt + du }; S.queue = []; setMode('stalk', du); S.ukN = (S.ukN || 0) + 1; emit('ukStance', { on: true, dur: du }); return; }
    S.queue = pickPattern(); S.arcK++;
    const d0 = dirPE().d, plainMod = !(S.M && (S.M.type === 'iai' || S.M.guard)) && !S.teach;
    if (plainMod && S.ambushNext) { S.ambushNext = false; S.queue = ['dash']; }   // 入りの一太刀（問い ambush）
    else if (plainMod && S.arcK <= ARC.ki) { const fz = (t) => MOVES[t] && MOVES[t].feint && !MOVES[t].ki, i = S.queue.findIndex((t) => MOVES[t] && !MOVES[t].feint); if (i >= 0) S.queue = S.queue.slice(0, i + Math.max(1, MOVES[S.queue[i]].cnt || 1)).filter((t) => !fz(t)); }   // 起：偽は出さない（素直な一手から。docs/140）。ただし ki の付いた偽（引くだけの偽の八相＝表の 12、S4 で習い済み）は起でも出す（docs/140 §17）。数を見せる技（cnt：槍の引きの回数・投げ物の返しの回数）は見せた数まで続ける（予兆の数と打ちの数を合わせる）   // 起：最初の 2 手は一つの技だけ
    else if (plainMod && !S.bigDone && En.B >= ARC.bigB) { S.bigDone = true; S.queue = (S.E.big || BIG[S.E.id] || BIG.teiso).slice(); S.bigNext = true; }   // 結：崩れかけで一度だけ大技
    else if (plainMod && S.Q.lee && S.along < 0 && d0 > C.nearR) S.queue = ['dash'];   // 風を使う：向かい風（相手は追い風）なら遠くから突進突き
    const first = MOVES[S.queue[0]], d = dirPE().d;
    if (first && !first.dash && !first.leap && !first.rush && !first.arrow && !(first.far && d < first.reach - 0.5) && d > 2.9) { S.queue.unshift('approach'); }   // 矢は寄らずに射る。遠の技（far：鎖鎌の分銅）は届く所なら寄らない
    nextToken();
  }
  // 並走の帯（docs/140 §13「降り打ち」）：相手は道の脇の低い帯（水路、dy＜0）か高い帯（塀の上、dy＞0）を並んで走り、予兆の間に跳び上がって（跳び降りて）道の上で斬る。
  //   弾かれると帯へ落ち戻る（差は帯の中＝主人公が高い側から斬る＝高さの理）。予兆の長さ・窓は変えない。跳びは予兆の頭から見える（起こり O の終わりに跳び始め、溜めの 0.8 で道に着く）
  // 帯の口：表の lane（{ dy, x, side }）か、地形の T.lane（ledges と同じ形 { z, s, side, h, len, x0, x1 }。h＝道に対する帯の高さ）。lane: 'terrain' なら地形だけを読む
  function laneOf(f) { const L = f && f.lane; if (!L) return null; const T = R.terrain; if (!(T && T.on && T.rideZ != null)) return null;   // 帯の正本は地形（ST6 の terrain.lanes。統括 2026-12-10）：T.laneAt・T.lane が帯を返す時だけ帯へ出る。返さない（?lane=0・既定の切・地形の無い所・node）なら道を走る＝石畳に沈む絵は出ない
    try { const Pz = T.rideZ - P.z; if (T.laneAt) { const l = T.laneAt(Pz); return l ? { dy: l.dy, x: Math.abs(l.x), side: l.side || 1, edge: l.edge != null ? Math.abs(l.edge) : null, fold: !!l.fold } : null; } if (T.lane) { const ls = T.lane(Pz - 10, Pz + 10); if (ls && ls.length) { const l = ls[0]; return { dy: l.h, x: Math.abs((l.x0 + l.x1) / 2), side: l.side || 1, edge: Math.abs(l.x0) }; } } } catch (e) { /* 道へ */ } return null; }
  function laneTick(dt, m) {
    const L = S.lane, a = S.action, side = L.side || 1, xLane = side * L.x, xEdge = clamp(P.x + side * 1.6, -C.roadW / 2, C.roadW / 2);   // 帯の中心（地形の T.laneAt の x。道の幅の上限 ±4.5 は帯の中では外す＝S6 組6 は x −6.87）。跳び上がった所は主人公の脇
    if (L.edge != null) { const lo = Math.min(2.4, L.edge - 0.9), hi = L.edge - 0.9, px = side * P.x; if (px < lo || px > hi) { const t = clamp(px, lo, hi); P.x += (side * t - P.x) * (1 - Math.exp(-dt * 3)); } if (P.tw) P.tw.tx = side * clamp(side * P.tw.tx, lo, hi); }   // 主人公の横の寄せは P.x の上限・下限で（板の前進は止めない）：帯の側の道の縁寄り（縁から 0.9〜3.7m）＝並走する相手が 1.7〜4.5m 横に居る
    const Ld = L.dy;
    const HI = LEDGE_MID && Ld > 0 && L.edge != null; if (S.laneHop && !(m === 'attack' && a && a.id === S.laneHop.id)) S.laneHop = null;   /* 高い帯（S7 の屋根）：屋根の縁（L.edge）より外に居る間だけ屋根の高さ。縁を越えたら素早く道へ降りる（宙をゆっくり降りない） */
    let wantH = Ld, wantX = xLane, kFast = LEDGE_MID && L.fold === false ? 18 : 0;   /* 屋根の帯（S7、fold なし）：屋根へ戻る上がり・棟で dy が替わる上下（±2m）も速く（宙をゆっくり上下しない）。S6 の水路（fold）は前のまま */
    if (m === 'attack' && a && !a.feinted) { const u = clamp((S.gt - a.t0 - a.O * 0.6) / (a.W * 0.8 + a.O * 0.4), 0, 1); wantX = lerp(xLane, xEdge, smooth(u)); wantH = Ld * (1 - smooth(u));
      if (HI) { const H = S.laneHop; if (!H && (En.hy || 0) > 0.3 && side * wantX < L.edge + 0.45) S.laneHop = { t0: S.gt, x0: En.x, h0: En.hy || 0, id: a.id };   /* 屋根の縁で一跳び（0.22 秒、弧の頂き +0.25m）で道へ。前は予兆の間ずっと、縁の外の宙をゆっくり降りていた */
        const J = S.laneHop; if (J && J.id === a.id) { const v = clamp((S.gt - J.t0) / 0.22, 0, 1); En.x = lerp(J.x0, side * (L.edge - 0.45), smooth(v)); En.hy = J.h0 * (1 - v) + 0.25 * Math.sin(Math.PI * v); if (v >= 1) { S.laneHop = null; En.hy = 0; } return; }
        wantH = side * En.x > L.edge + 0.05 ? Ld : 0; kFast = 22; } }   // 跳び上がる（降りる）
    else if (m === 'staggered' || m === 'broken') { if (Ld < 0) { wantX = xLane; wantH = Math.abs(En.x - xLane) < 0.35 ? Ld : Math.min(0, En.hy || 0); } else if (HI) { wantH = Ld; wantX = xLane; kFast = 18; }   /* 高い帯へ戻る：上がりと横を同時に（道の上で先に上がって宙に止まらない） */ else { wantH = Ld; wantX = (En.hy || 0) > Ld * 0.7 ? xLane : En.x; } }   // 低い帯：横へ跳んでから落ちる／高い帯（S7 の屋根）：先に跳び上がってから横へ（屋根の壁を抜けない）   // 弾かれて帯へ落ち戻る：先に帯の上へ横に跳び、帯の上に来てから落ちる（道の上で沈まない）
    const kH = kFast ? 1 - Math.exp(-dt * kFast) : m === 'attack' ? 1 : 1 - Math.exp(-dt * 9); En.hy = (En.hy || 0) + (wantH - (En.hy || 0)) * kH;
    En.x += (wantX - En.x) * (1 - Math.exp(-dt * (m === 'attack' ? 14 : (m === 'staggered' || m === 'broken') && !(HI && kFast) ? 12 : 20)));
    if (L.edge != null && (L.dy < 0 ? (En.hy || 0) < -0.3 : (En.hy || 0) > 0.3)) { const far = 2 * L.x - L.edge, inm = LEDGE_MID && L.dy > 0 && (m === 'staggered' || m === 'broken') ? Math.max(0.45, far - L.edge - 0.35) : 0.45, ax = clamp(side * En.x, L.edge + inm, far - 0.45); En.x = side * ax; }   // 帯の高さに居る間は、x を水路の中（縁から 0.45m 内）に固く留める＝縁に立って道へ半ば沈む絵を出さない（ST6 の lane_v2_low_edge、統括 2026-12-11）   // 帯の中は x を帯が持つ（構え合いの横の寄りより強い。前後 z は寄りのまま）
  }
  // 追う（Q6）：構え合い・打ちの途中（当たる前）で間が GAP.on m を超えたら、打ちを捨てて approach にし、主人公へ向けて板で詰める。GAP.off m で構え合いへ
  function chaseTick(dt, m, f) { const E = S.E;
    if (KT && S.onLedge && (En.hy || 0) > 0.5 && !S.hopDown) { if (S.chase) S.chase = false; return false; }   // 段の上で降りる入りを待つ間は追わない（段に留める処理と追いが毎コマ打ち消し合い、think に届かず止まった。docs/154 Q21）
    // 逃げ続ける人（docs/154 §28）：前の追いが済んでから 8 秒の内にまた追うなら、構え直さずに間合いまで詰め、追いの勢いのまま突進突きを出す（Q6 の後、後ろへ滑り続けるだけで一度も斬られなかった）。初めの追いは前のとおり 7m で構え直す
    const flee = S.chaseFlee, stop = flee ? GAP.strike : GAP.off;
    if (S.chase) { if (!['approach', 'stalk', 'attack'].includes(m) || f.d <= stop || S.fightOver) { S.chase = false; S.chaseEndT = S.gt; if (f.d <= stop && m === 'approach') { if (flee) { S.queue = []; startAction('dash'); if (S.action) { S.action.carry = true; S.action.pp = [P.x, P.z]; } emit('chaseStrike', { d: +f.d.toFixed(1) }); } else setMode('stalk', 0.35); emit('chaseEnd'); } return false; }
      const sp = lerp(GAP.v0, GAP.v1, clamp((f.d - GAP.off) / (GAP.hard - GAP.off), 0, 1)); S.chaseV = Math.min(sp, (S.chaseV || 0) + 14 * dt);   // 板を蹴って速さに乗る（1 秒に 14 m/秒）
      const st = Math.min(S.chaseV * dt, f.d - stop + 0.2); En.x -= f.x * st; En.z -= f.z * st; En.x = clamp(En.x, -(C.roadW / 2 - 0.4), C.roadW / 2 - 0.4); S.modeUntil = Math.max(S.modeUntil, S.gt + 0.3); return true; }
    if (E.yumi || En.path || S.G || f.d <= GAP.on || !['stalk', 'approach', 'attack'].includes(m)) return false;
    const a = S.action; if (m === 'attack' && a && (a.resolved || S.gt >= a.T - 0.12)) return false;   // 当たる直前の打ちは捨てない（弾きの窓を壊さない）
    S.queue = []; S.action = null; En.tw = null; S.chase = true; S.chaseV = 0; S.chaseFlee = S.chaseEndT != null && S.gt - S.chaseEndT < GAP.flee; setMode('approach', 0.5); emit('chase', { d: +f.d.toFixed(1), flee: S.chaseFlee }); return true; }
  function updateAI(dt) {
    const gt = S.gt, m = S.mode, f = dirPE(), E = S.E;
    if (S.uk && (gt >= S.uk.until || !(m === 'stalk' || m === 'approach'))) ukOff();
    if (FT[S.ei] && FT[S.ei].lane && (S.laneChk = (S.laneChk || 0) + dt) > (LEDGE_MID ? 0.05 : 0.25)) { S.laneChk = 0; const nl = laneOf(FT[S.ei]); if (nl) S.lane = nl; else if (LEDGE_MID && nl === null && S.lane && R.terrain && R.terrain.laneAt) S.lane = null; }   /* 主人公が帯を出たら帯を外す（前は外さず、帯の先でも屋根の高さのまま浮いた。降りるのは宙の高さを降ろす HYFIX。docs/161 §17.6） */   // 帯は戦いの頭で無くても、地形の帯に入った所で拾う（地形の用意・帯の始まりが戦いの頭より後）。拾った後も 0.25 秒ごとに取り直す（S7 組6 の屋根は棟の後に dy +1 → −1＝ST6 の dyAfter。ST7 の頼み 2026-12-11）。地形が帯を返さなくなった所では前の帯を保つ（戦いの途中で道へ落とさない）
    if (S.lane && m !== 'arrive' && m !== 'victory') laneTick(dt, m === 'falling' ? 'broken' : m);
    if (KT && R.terrain && R.terrain.on && R.terrain.rideZ != null && dt > 0) { const rz = R.terrain.rideZ; if (S.rzLast != null) { const v = Math.abs(rz - S.rzLast) / dt; if (v < 40) S.vScroll = S.vScroll == null ? v : S.vScroll + (v - S.vScroll) * Math.min(1, dt * 4); } S.rzLast = rz; }   // 街の流れの速さ（越屋根が主人公へ近づく速さ。C.cruise ではなく主人公の今の速さ）
    // 宙に残った高さを降ろす（QA 2026-12-16、オーナー「ステージ3 敵が宙に浮いている」、docs/154 §32。?hyfix=0 で前）：段の無いステージ（地形なし＝ledgeOf が undefined）の drop の入りは
    //   高さ 2.4m の経路で道の上に来て、入りの降り斬りの跳びだけが En.hy を 0 へ戻す。その技が偽（引き）・崩れで跳ばずに終わると、倒れるまで 2.4m 宙に残っていた。
    //   段・帯・来かた・入りの技の待ち・高さを持つ打ち（drop／leap）の外で高さが残っていれば、段から降りる時と同じ 0.45 秒で道へ降ろす
    if (HYFIX && !S.hopDown && (En.hy || 0) > 0.05 && m !== 'arrive' && !S.onLedge && !S.lane && !S.entryNext && !(S.M && S.M.type === 'drop2')) { const a1 = S.action, q0 = MOVES[(S.queue || [])[0]] || {}; if (!(a1 && !a1.resolved && (a1.move.drop || a1.move.leap)) && !(q0.drop && m !== 'attack')) S.hopDown = { t0: S.gt, h0: En.hy }; }
    if (LEDGE_MID && KT && S.onLedge && !S.hopDown && (En.hy || 0) > 0.5 && !En.path && !(m === 'attack' && S.action && (S.action.leapt || S.action.move.drop))) { const T = R.terrain; try { const Pz = T.rideZ - P.z, Lc = S.ledgeS != null && T.ledges ? T.ledges(Pz - 200, Pz + 20).find((l) => l.s === S.ledgeS) : null;   /* 段の上の高さなのに段の上に居ない（群れの来かた・交代で x・z が段から外れ、屋根の外で 1.7m に浮いた。docs/161 §17）：段の上へ戻す。段が見つからなければ降りる */
      if (!Lc) ledgeGiveUp(); else { const lx = Lc.side * (Lc.x0 != null && Lc.x1 != null ? (Lc.x0 + Lc.x1) / 2 : 2.6), lz = T.rideZ - Lc.z + ledgeMid(Lc); if (Math.abs(En.x - lx) > 0.6 || Math.abs(En.z - lz) > (Lc.len || 5) / 2) { En.x = lx; En.z = lz; En.tw = null; if (En.path && En.path.LG) En.path.LG = Object.assign({}, En.path.LG, { side: Lc.side, s: Lc.s }); S.ledgeFix = (S.ledgeFix || 0) + 1; } } } catch (e) { /* 地形の無い所 */ } }
    if (S.hopDown) { const u = clamp((S.gt - S.hopDown.t0) / 0.45, 0, 1); En.hy = S.hopDown.h0 * (1 - smooth(u)); if (u >= 1) { En.hy = 0; S.hopDown = null; } }   // 段から降りる（0.45 秒。ledgeGiveUp）
    if (KT && S.onLedge && m !== 'arrive') { const a0 = S.action; if ((En.hy || 0) > 0.5 && !(a0 && (a0.leapt || a0.move.drop))) { const z = ledgeZ(); En.z = z != null ? z : En.z - C.cruise * dt; En.tw = null; } else if ((En.hy || 0) < 0.05) S.onLedge = false; }   // 段の上に居る間（降り打ちの予兆の前）は段と一緒に流れる（宙に浮かない。docs/140 §19）   // 倒れる間も帯の上（道の上に帯の高さで沈まない）
    if (o.dojo && m === 'falling' && gt >= S.modeUntil) { En.B = 0; S.phase = 1; setMode('stalk', 0.9); emit('dojoReset'); return; }   // 修練の木人（docs/118）：一閃を受けても倒れない＝起き直って続ける
    if (m === 'arrive') { if (gt >= S.modeUntil && !En.path) { if (S.entryNext) { if (KT && S.onLedge) S.remEntry = true; setMode('intro', 0.12); emit('arrived', { entry: S.entryNext }); return; }   /* 越屋根の上に着いたら構え合いを置かずに予兆へ（段は 1 秒で 11m 流れる） */   /* 入りの一太刀（docs/140）：向きは振り向きの速さで回す（一コマで向きを跳ばさない） */ En.yaw = Math.atan2(P.x - En.x, P.z - En.z); setMode('intro', ARRIVE.intro * (FT[S.ei] && FT[S.ei].press || 1)); emit('arrived'); } return; }   // 着いたら主人公の方を向く（前に居れば π。追走は後ろから＝0）   // 着いたら構え（intro）。予兆の長さ・最初の技までの時間は変えない
    // 向き直り：打ちの間・よろけ・崩れの間は向きを変えられない
    const a = S.action, locked = (m === 'attack' && a && gt >= a.T - a.S && gt < a.T + a.F) || m === 'staggered' || m === 'broken' || m === 'falling';
    if (!locked) { const want = Math.atan2(-f.x, -f.z), dy = wrap(want - En.yaw), mx = E.turn * C.turnRate * DEG * dt * (m === 'attack' ? 0.7 : 1); En.yaw += clamp(dy, -mx, mx); if (a && !a.resolved) a.aim = En.yaw + (a.lean || 0); }
    if (m === 'intro') { if (gt >= S.modeUntil) { setMode('stalk', S.remEntry ? 0.05 : o.seamless ? ARRIVE.stalk : 0.6); modBegin(); } return; }   // 段へ戻った後は構え合いを置かずに降り打ちの予兆へ（段は 1 秒ほどで過ぎる）
    if (m === 'turn') { if (gt >= S.modeUntil && !En.tw) { setMode('stalk', ARRIVE.stalk); modBegin(); } return; }   // 番の交代（囲み）：前へ出て構え直す間は打たない
    if (S.mix && S.phase === 2 && (m === 'stalk' || m === 'approach') && !S.action && !S.queue.length && !En.tw && !(S.M && S.M.guard)) { const X = S.mix; if (X.n >= X.len || (X.kind === 'siege' && !S.M)) { X.i++; X.n = 0; modEnd(); modBegin(); emit('mixPhrase', { i: X.i, kind: X.kind });
      { const sd = (En.x - P.x) * f.z - (En.z - P.z) * f.x >= 0 ? 1 : -1, d2 = clamp(f.d, 3.0, 3.8), tx = clamp(P.x + f.x * d2 + f.z * 1.7 * sd, -(C.roadW / 2 - 0.5), C.roadW / 2 - 0.5), tz = P.z + f.z * d2 - f.x * 1.7 * sd; tween(En, tx, tz, 0.32, smooth); setMode('stalk', 0.78); return; } } }   // 継ぎ目：主人公と重ならない横の位置へ寄り（0.32 秒）、次の型の構えを 0.4 秒ほど見せてから動く（統括の判定 C-10）   // bossmix：句の終わり（予兆を len 回出した・守りを受け切った）で、構え合いの間に、もう一方の型へ
    if (GAPON && chaseTick(dt, m, f)) return;   // 間が開きすぎた：攻めを止めて板で追う（Q6）
    if (S.holdPend && m === 'stalk') { S.holdPend = 0; S.atkHold = gt + RUNHOLD; emit('runHold');   // 途中で出た挑戦の続き（js/run.js、docs/159 §2.2）：登場・降りが済んで構え合いに入った所から RUNHOLD 秒は打たない
      if (f.d < 3.4 && !En.tw) { const b = awayDir(f), k = 4.4 - f.d; tween(En, En.x + b.x * k, En.z + b.z * k, 0.35, smooth); } }   // 近すぎる時は見える間合いへ退く
    if (gt < (S.atkHold || 0) && (m === 'stalk' || m === 'approach')) return;
    if (S.M && modAI(gt, m, f)) return;   // 遊びの型が相手の動きを受け持つ間
    if (m === 'defeat' || m === 'victory') return;
    if (E.yumi && (m === 'stalk' || m === 'approach')) {   // 弓（docs/78 §62）：高い所（S.hOf）の上を前後へ滑って立ち位置（主人公の先 zr m）を変え、止まって射る。寄らない。画の外からは射らない（viewGate）
      if (!En.tw && gt >= S.nextBurst) { const zW = P.z + lerp(ARMS.zr[0], ARMS.zr[1], r()), dur = clamp(Math.abs(zW - En.z) / 5, 0.4, 1.2); tween(En, En.x, zW, dur, smooth); S.nextBurst = gt + dur + lerp(E.pause[0], E.pause[1], r()); S.modeUntil = Math.max(S.modeUntil, gt + dur + 0.25); emit('estep'); }
      else if (!En.tw && gt >= S.modeUntil && viewGate(f)) think();
      return;
    }
    if (m === 'stalk' || m === 'approach') {
      const decide = !En.tw && ((m === 'approach' && f.d <= 2.75) || gt >= S.modeUntil);
      if (KT && FT[S.ei] && FT[S.ei].remount && remountGo()) { /* 段へ戻る（docs/140 §19）：段は 2〜3 秒ごとに流れて来て 1 秒ほどで過ぎる＝構え合いの間ずっと見る */ }
      else if (decide && S.G && !S.remEntry && !viewGate(f)) { /* 画の外からは斬らない（囲み）：画に入るまで予兆を始めない。寄せは viewGate */ }
      else if (decide) { if (m === 'approach' && S.queue.length) nextToken(); else think(); }
      else if (!En.tw && gt >= S.nextBurst) {   // 止まって、鋭く一滑りして、また止まる（旧作のメリハリ）
        const pref = E.pref - (S.phase === 1 ? 0 : 0.4), sx = -f.z * S.stalkDir, sz = f.x * S.stalkDir;
        let lat = 0, rad = 0;
        if (m === 'approach' || f.d > pref + 0.6) { rad = -Math.min(1.9, f.d - 2.6); lat = (r() - 0.5) * 0.6; }
        else { lat = lerp(E.lat[0], E.lat[1], r()); rad = clamp(pref - f.d, -0.8, 0.8); if (r() < 0.25) S.stalkDir = -S.stalkDir; }
        // slice2「流れの先に立つ」（o.flow）：街は −z へ流れる。相手は流れの先（自分より前）に立ちたがる＝二人を結ぶ軸が進行方向から 35° より外れたら、戻る向きへ回る。
        //   横〜背後（75° より外）へ回った時は、脇を抜けて一滑りで前へ出る（0.5〜0.8 秒。その間は構え合いのまま）。距離・時間の値は旧作の一歩と同じ桁。確率と技の値は変えない
        if (o.flow && !(S.M && S.M.from === 'back' && S.M.guard)) { const ax = Math.atan2(f.x, f.z);
          if (Math.abs(ax) > 1.3 && m === 'stalk') { const sd = (P.x > 0 ? -1 : 1), gx = clamp(P.x + sd * 1.9, -C.roadW / 2, C.roadW / 2), gz = P.z + pref, dur2 = 0.5 + Math.hypot(gx - En.x, gz - En.z) * 0.05;
            tween(En, gx, gz, dur2, smooth); S.nextBurst = gt + dur2 + lerp(E.pause[0], E.pause[1], r()) * (S.wGap || 1); S.modeUntil = Math.max(S.modeUntil, gt + dur2 + 0.2); emit('eflow'); return; }
          if (Math.abs(ax) > 0.35) { S.stalkDir = ax > 0 ? 1 : -1; lat = Math.max(Math.abs(lat), E.lat[1], Math.min(1.9, Math.abs(ax) * f.d * 0.6)); } }
        const sx2 = -f.z * S.stalkDir, sz2 = f.x * S.stalkDir;
        let dx = sx2 * lat + f.x * rad; const dz = sz2 * lat + f.z * rad;
        // 立ち位置の横のずれ（docs/100 §1.3、カメラ 3 巡目）：相手は主人公の正面ではなく、道の上で横へ 0.6〜1.5m（中ほど約 1m）ずれた側（S.laneSg）に立つ。
        //   カメラはこの側の斜め後ろから撮る＝二人が画の上で左右に離れる（重なりをカメラを真横へ回して避けない）。側は戦いの始めの相手の居る側（無ければ道の中ほどの側）。一歩の行き先を帯へ寄せるだけ（確率・時間は変えない）
        if (!S.laneSg) S.laneSg = Math.abs(En.x - P.x) > 0.3 ? Math.sign(En.x - P.x) : (P.x > 0 ? -1 : 1);
        { const rel = (En.x + dx - P.x) * S.laneSg, relC = clamp(rel, 0.6, 1.5); dx += (relC - rel) * S.laneSg; }
        const dur = 0.26 + Math.hypot(dx, dz) * 0.07;
        tween(En, En.x + dx, En.z + dz, dur, easeOut); if (Math.abs(En.x) > C.roadW / 2 - 0.6) S.stalkDir = -S.stalkDir;
        S.nextBurst = gt + dur + lerp(E.pause[0], E.pause[1], r()) * (S.phase === 1 ? 1 : 0.7) * (S.wGap || 1) * (S.nagi ? NAGI.pace : 1);
        emit('estep');
      }
    }
    if (m === 'open' && gt >= S.modeUntil) { if (S.M && S.M.type === 'duo' && S.M.mem[1 - S.M.cur].alive && r() < S.M.swap) startSwap(); else if (r() < E.away * 0.8 && !(S.M && (S.M.guard || S.M.type === 'iai'))) setMode('retreatStart', 0); else setMode('stalk', stalkT(0.4 + r() * 0.5)); }
    if (S.mode === 'retreatStart') { const sd = (r() - 0.5) * E.hop, f2 = awayDir(f); tween(En, En.x + f2.x * E.hop - f2.z * sd, En.z + f2.z * E.hop + f2.x * sd, 0.38); setMode('retreat', 0.42); }
    if (m === 'retreat' && gt >= S.modeUntil) { if (S.queue.length) nextToken(); else if (S.M && S.M.type === 'duo' && S.M.mem[1 - S.M.cur].alive && r() < S.M.swap) startSwap(); else setMode('stalk', stalkT(0.4 + r() * 0.5)); }
    if (S.hoNext) { S.hoNext = 0; if (S.G && TEAM.handoff && (FT[actEi()] || {}).team === 'handoff' && !(S.M && S.M.guard) && (m === 'retreat' || m === 'retreatStart' || m === 'stalk' || m === 'open') && handoff()) return; }
    if (m === 'staggered' && S.G && TEAM.handoff && (FT[actEi()] || {}).team === 'handoff' && !S.hoAt && gt >= S.modeUntil - TEAM.handoff.lead && !(S.M && S.M.guard)) { S.hoAt = gt; if (handoff()) return; }
    if (m === 'staggered' && gt >= S.modeUntil) { S.pendingGap = 0; if (S.M && S.M.type === 'duo' && S.M.mem[1 - S.M.cur].alive && r() < S.M.swap * 0.6) startSwap(); else if (r() < E.away && !(S.M && S.M.type === 'iai')) setMode('retreatStart', 0); else setMode('stalk', 0.3 + r() * 0.3); }
    if (m === 'broken' && gt >= S.modeUntil) { En.B = 62; setMode('retreatStart', 0); emit('recovered'); }
    if (m === 'falling' && gt >= S.modeUntil) {
      if (S.phase < E.phases) { if (S.E !== FT[S.ei].E && bqOn()) S.E = BQ('bd') !== 1 ? Object.assign({}, FT[S.ei].E, { dmg: FT[S.ei].E.dmg * BQ('bd') }) : FT[S.ei].E; S.phase++; En.B = 0; P.P = Math.max(0, P.P - (Q && Q.get('bph') ? +Q.get('bph') : 40));   /* ?bph=＝形の替わりの戻り（測りの口、C-19） */ S.bigDone = false; S.arcK = Math.max(S.arcK, ARC.ki);   /* 第二形は転から（素直な 2 手は第一形だけ）。結の大技はもう一度 */ setMode('stalk', 1.0); S.queue = []; emit('phase'); modBegin(); }
      else { if (S.M && S.M.type === 'duo') { const o2 = S.M.mem[1 - S.M.cur]; S.duoCarry = o2.alive ? { E: o2.E, B: o2.B, look: o2.look } : null; } modEnd(); groupDown(); setMode('victory', 9); emit('victory'); S.fightOver = { won: true, at: S.rt };
        const nx = FT[S.ei + 1]; if (nx && nx.rest && o.seamless && !o.single) emit('modRest', { dur: nx.rest, set: nx.set, look: nx.restLook || null }); }   // 谷（docs/92）：次のセットの前に、景色を見せる滑走
    }
    if (S.mode === 'attack' && S.action) {
      const a2 = S.action, mv = a2.move;
      if (a2.mark && !a2.marked && gt >= a2.markAt) { a2.marked = true; emit('mark', { kind: a2.mark, name: a2.name }); }   // 本物の印（踏み込みの足と音・刃の返りの光。見せ方は rival_motion.js と音の担当）
      if (a2.hk && !a2.lunged && gt >= a2.hk.t) { const hk = a2.hk; a2.resolved = true; S.action = null; emit('henka', { from: hk.from, to: hk.to, L: hk.L }); startAction(hk.to, hk); return; }   /* 偽りの予兆（docs/161 案 A）：構えが途中で別の技に替わる（替わった後の予兆は L 秒＝下限以上。弾けない打ちは無い） */
      if (mv.feint) {   // 偽の構え（docs/140 §4.3）：分かれ目で引く（打たない）。引きの後は全長の予兆から（偽に構えても斬られない）
        if (!a2.feinted && gt >= a2.t0 + (a2.O + a2.W) * FEINT.div) { a2.feinted = true; a2.Tend = gt + (mv.pull || 0.34); emit('feint', { name: a2.name, pull: mv.pull || 0.34 }); }
        if (a2.feinted && gt >= a2.Tend) { a2.resolved = true; S.action = null; S.queue = S.queue.length ? S.queue : []; if (S.queue.length) nextToken(); else setMode('stalk', 0.25); }
        return;
      }
      if (mv.drop && S.onLedge && !a2.leapt) { const z = KT ? ledgeZ() : null; En.z = z != null ? z : En.z - C.cruise * dt; }   // 段の上で予兆（跳ぶまで段と一緒に流れる）
      if (mv.leap && !a2.leapt && gt >= a2.t0 + a2.O) { a2.leapt = true; a2.h0 = En.hy || 0; const go = Math.max(0, f.d - 1.0); tween(En, En.x - f.x * go, En.z - f.z * go, a2.W + a2.S, smooth); emit('eleap'); }
      if (a2.h0 !== undefined && a2.leapt) En.hy = a2.h0 * (1 - smooth((gt - a2.t0 - a2.O) / (a2.W + a2.S)));   // 降り斬り：高い所から、着地（打ち）まで
      if (mv.rise && (En.hy || 0) < 0) En.hy = Math.min(0, (En.hy || 0) + 1.3 * dt / Math.max(0.2, a2.O + a2.W * 0.5));   // 下から上がる：起こりと溜めの前半で縁から上がる
      if (a2.carry && !a2.resolved && a2.pp) { const dx = P.x - a2.pp[0], dz = P.z - a2.pp[1]; a2.pp = [P.x, P.z]; En.x += dx; En.z += dz; if (En.tw) { En.tw.fx += dx; En.tw.fz += dz; En.tw.tx += dx; En.tw.tz += dz; } }   // 追いの勢いのまま出す突進突き（docs/154 §28）：主人公が滑って離れた分だけ、相手も一緒に流れる＝止まっている人に出すのと同じ間合いで届く。弾けば前のとおり弾ける
      if (!a2.lunged && gt >= a2.T - a2.S) {
        a2.lunged = true; const ax = Math.sin(a2.aim), az = Math.cos(a2.aim);
        if (mv.rush) { const go = f.d + 3.2, dur = a2.S + 0.12; tween(En, En.x + ax * go, En.z + az * go, dur, smooth, true); a2.Tend = gt + dur; a2.rushing = true;
          let u = 0; const want = clamp((f.d - mv.reach) / go, 0, 1); while (u < 1 && smooth(u) < want) u += 0.01; a2.T = gt + u * dur; }   // 体が届く時刻（smooth の逆を刻みで解く）＝刃のきらり（175ms 前）と音がここに合う。旧は走り終わりの時刻を置いていて、きらりより先に体が届いた
        else if (mv.dash) { const go = Math.max(0, f.d - 1.8); tween(En, En.x + ax * go, En.z + az * go, a2.S, easeIn); }
        else if (!mv.leap) { const go = Math.min(mv.lunge * 1.4, Math.max(0, f.d - C.minGap - 0.1)); tween(En, En.x + ax * go, En.z + az * go, a2.S + 0.06, easeOut); }
        emit('strike', { name: a2.name });
      }
      if (a2.rushing && !a2.resolved) {   // 突進：道の上を通り抜ける。体が線に触れた時に判定
        if (f.d <= mv.reach) { a2.T = gt; const res = judge(a2) || 'hit'; if (res !== 'miss') applyImpact(a2, res); }
        else if (!En.tw) applyImpact(a2, 'miss');
      } else if (!a2.resolved && gt >= a2.T) { const res = judge(a2); if (res) applyImpact(a2, res); }
      if (S.mode === 'attack' && S.action === a2 && a2.resolved) {
        const end = a2.T + a2.F + a2.R * (a2.missed && !S.queue.length ? 1.25 : 1);
        if (S.queue.length && gt >= a2.T + a2.F * 0.9 * (S.wGap || 1)) nextToken();   // 連なりの継ぎ目（風）
        else if (gt >= end) { S.action = null; setMode('open', a2.missed ? 0.5 : 0.28 + r() * 0.15); }
      }
    }
  }
  function updateActor(a, dt, isP) {
    const ox = a.x, oz = a.z;
    if (a.path) { const w = a.path; if (w.t0 === null && S.gt - w.h0 > ARRIVE.holdMax) { if (a === En && w.LG) { ledgeRepick(); const w2 = a.path; if (w2 && w2.t0 === null) { w2.t0 = S.gt; S.modeUntil = S.gt + w2.dur; } return 0; } w.t0 = S.gt; S.modeUntil = S.gt + w.dur; }   /* 越屋根の入りは始める時に段を引き直す（docs/140 §19） */   /* 待ちの上限（main が呼ばなくても進む） */ const t = w.t0 === null ? 0 : S.gt - w.t0, q = w.fn(Math.min(t, w.dur)); a.x = q[0]; a.z = q[1]; a.yaw = q[2]; if (q.length > 3) a.hy = q[3]; if (t >= w.dur) { a.path = null; if (w.kind === 'remount') a.tw = null; } return Math.hypot(a.x - ox, a.z - oz); }   // 登場の道（道の幅の制限は掛けない）
    if (a.tw) {
      const w = a.tw, u = clamp((S.gt - w.t0) / w.dur, 0, 1), e = w.ease(u);
      if (w.arc) { const A = w.arc, ang = A.a0 + A.da * e, rad = lerp(A.r0, A.r1, e); a.x = A.cx + Math.sin(ang) * rad; a.z = A.cz + Math.cos(ang) * rad; }   // 回り斬り：相手のまわりを弧で
      else { a.x = lerp(w.fx, w.tx, e); a.z = lerp(w.fz, w.tz, e); }
      if (u >= 1) { if (isP) { a.vx = (w.tx - w.fx) / w.dur * 0.25; a.vz = (w.tz - w.fz) / w.dur * 0.25; } a.tw = null; if (o.flow && w.pass) S.passEnd = true; }
    } else if (isP && dt > 0) {
      const sx = S.stick.x, sy = S.stick.y, locked = S.gt < S.lockUntil || (S.pa && (S.pa.def.hitAt !== undefined || S.pa.kind === 'hit')) || S.mode === 'defeat';
      if ((sx || sy) && !locked) {
        const Fx = Math.sin(S.camYaw), Fz = Math.cos(S.camYaw), Rx = Fz, Rz = -Fx, k = 1 - Math.exp(-C.accel * dt);
        a.vx += ((Fx * sy + Rx * sx) * C.vmax - a.vx) * k; a.vz += ((Fz * sy + Rz * sx) * C.vmax - a.vz) * k;
        if (GAPON) { const g = dirPE(); if (g.d > GAP.soft) { const away = -(a.vx * g.x + a.vz * g.z); if (away > 0) { const u = clamp((g.d - GAP.soft) / (GAP.hard - GAP.soft), 0, 1), cut = away * u * u * (3 - 2 * u); a.vx += g.x * cut; a.vz += g.z * cut; } } }   // 間の上限：離れる向きの速さだけを、soft〜hard m で滑らかに 0 へ
      } else { const k = Math.exp(-C.fric * (locked ? 3 : 1) * dt); a.vx *= k; a.vz *= k; }
      a.x += a.vx * dt; a.z += a.vz * dt;
    }
    const pe = isP ? null : a === En ? S.E : a.E;
    if (pe && pe.yumi && PCH) {   // 弓：横は高い所（波返しの壁の上）に乗る。崩れ・倒れの間だけ道へ跳び降りる（とどめは道の上）。立ち直ると跳び上がる（高さは S.hOf が横の位置から決める）
      if (a.pxFor !== pe) { a.pxFor = pe; a.px = a.x; a.pside = Math.sign(P.x) || Math.sign(a.x) || (r() < 0.5 ? -1 : 1); }
      if (a === En && S.mode === 'stalk' && P.x * a.pside < -1.5) a.pside = -a.pside;   // 番の弓は主人公の側の壁に立つ（反対の壁からでは横に 8m 以上離れ、縦の画に二人が入らなかった＝撮って確かめた）。主人公が反対の側へ寄ると、道を渡って向こうの壁へ跳び移る
      const down = a === En && (S.mode === 'broken' || S.mode === 'falling' || S.mode === 'victory'), tx = a.pside * (down ? C.roadW / 2 - 0.4 : PCH.x);
      a.px += (tx - a.px) * Math.min(1, dt * (down ? 9 : 5)); a.x = a.px; return Math.hypot(a.x - ox, a.z - oz); }
    const hw = C.roadW / 2, lw = !isP && a === En && S.lane ? S.lane.x + 0.8 : hw, lo = S.lane && S.lane.side < 0 ? lw : hw, hi = S.lane && S.lane.side > 0 ? lw : hw;   // 帯の中の相手は、帯の側だけ道の幅の上限を帯の向こうの縁まで外す（S6 組6：x −6.87）
    if (a.x > hi) { a.x = hi; if (isP) a.vx = Math.min(0, a.vx); } if (a.x < -lo) { a.x = -lo; if (isP) a.vx = Math.max(0, a.vx); }
    if (!isP && a === En && S.lane && !S.laneHop && S.lane.edge != null && (S.lane.dy < 0 ? (En.hy || 0) < -0.3 : (En.hy || 0) > 0.3)) { const L = S.lane, sd = L.side || 1, far = 2 * L.x - L.edge; const inm = LEDGE_MID && L.dy > 0 && (S.mode === 'staggered' || S.mode === 'broken') ? Math.max(0.45, far - L.edge - 0.35) : 0.45; a.x = sd * clamp(sd * a.x, L.edge + inm, far - 0.45); }   /* 高い帯で大きく崩れる間は屋根の向こうの縁から 0.35m 内へ（崩れの動きが体を道の側へ 0.9m ずらし、板が屋根の縁の外へはみ出した。docs/161 §17.6） */   // 帯の高さに居る間は、動きの後でも x を水路の中に留める（縁に立って道へ半ば沈まない）
    return Math.hypot(a.x - ox, a.z - oz);
  }
  // 教え（言葉なし。docs/78 §14.2）：時間の止め（S.hold）と、ui.js の指の形だけ。
  //   1) 最初に当たる技：刃が届く 0.11 秒前に**時間が止まる**（待つ。時間切れは無い）。下へはじいた時だけ動き出し、必ず弾きになる。違う向きは捨てる
  //   2) その弾きの後：スローの終わりで**もう一度止まる**。上へはじいた時だけ動き出し、必ず反撃になる
  //   3) 2 回目から指の形は出さない。自力の弾きが 2 回になるまでは、刃が届く前の 0.3 秒だけ 0.4 倍に**ゆっくり**（きらりと音が長く見える）
  //   4) 取りこぼし：弾けずに 2 回続けて斬られたら 1) を、弾いたのに斬らずに 2 回差を閉じたら 2) を、もう一度
  // 技の教え（解放の次の遊び。docs/78 §34）：初めてその技が使える瞬間に時間が止まり、指の形だけが出る（回り斬り＝左右へ、風乗り＝上へ長めに）。答えたら動き出し、必ずその技になる。一度出したら二度と出さない（保存は stages.js）
  function skillHold() {
    const K = S.skillTeach; if (!K || S.teach || S.fightOver || S.done || S.pa && S.pa.def.hitAt !== undefined && !S.pa.hitDone) return;
    if (K.mawari && S.skills.mawari && S.mode === 'staggered' && S.gapLeft() > 0.5 && mawariOk()) { K.mawari = 0; S.hold = { kind: 'mawari', t0: S.rt }; emit('teach', { kind: 'mawari' }); }
    else if (K.kaze && S.skills.kazenori && (S.gapLeft() > 0.4 || S.mode === 'retreat') && kazeOk()) {   // 退く相手（遠間）でも教える：見切りをしない遊び手には、見切り後の窓（gapLeft）が来ず、風乗りが一度も教えられなかった（docs/78 §38）
       K.kaze = 0; S.hold = { kind: 'kaze', t0: S.rt }; emit('teach', { kind: 'kaze' }); }
  }
  const SKILL_HOLD_MAX = Q && Q.has('skillhold') ? +Q.get('skillhold') : 8;   // 技の手ほどきの待ちの上限（秒、実時間の刻み）。?skillhold=1e9 で前（時間切れ無し）
  function teachHold() {
    if (S.hold) { const h = S.hold; if ((h.kind === 'parry' && h.touched) || (h.kind !== 'parry' && h.flicked)) S.hold = null;
      else if ((h.kind === 'kaze' || h.kind === 'mawari') && S.rt - h.t0 > SKILL_HOLD_MAX) { S.hold = null; emit('teachTimeout', { kind: h.kind }); }   // 技の手ほどきの止めは SKILL_HOLD_MAX 秒で解く（手を離した遊び手を永遠に待たない。docs/148 §9。初めの戦いの弾き・反撃の教えは今のまま待つ）
      return; }
    skillHold();
    if (S.hold) return;
    const T = S.teach; if (!T || S.ei !== 0) return;
    const a = S.action;
    if (T.armP && a && !a.resolved && S.gt >= a.T - 0.11 && S.gt < a.T && zoneHit(a) && !(a.T - S.guardStart <= C.guardWin && a.T - S.guardStart >= 0)) { T.armP = 0; T.shown.parry++; S.hold = { kind: 'parry', t0: S.rt }; emit('teach', { kind: 'parry' }); }
    else if (T.armC && T.parry >= 1 && S.gt < S.counterUntil - 0.3 && S.rt >= S.slowUntil - 0.2 && !(S.action && !S.action.resolved)) { T.armC = 0; T.shown.cut++; S.hold = { kind: 'cut', t0: S.rt }; emit('teach', { kind: 'cut' }); }
  }
  const teachSlow = () => { const T = S.teach, a = S.action; return !!(T && S.ei === 0 && !T.armP && T.parry < 2 && a && !a.resolved && S.gt >= a.T - 0.3); };

  // ── 遊びの型（docs/92）：始め・終わり・相手の動きの受け持ち・拍と稲光の刻み ──
  function modBegin() {
    modEnd();
    const fm = FT[actEi()]; let c = (fm && (S.phase === 3 && fm.mod3 ? fm.mod3 : S.phase === 2 && fm.mod2 ? fm.mod2 : fm.mod)) || (S.E.wpn === 'iai' ? { type: 'iai' } : null);   /* mod3：主の第三形（docs/161 §8：受け切りの句） */
    if (S.phase === 3 && fm && fm.mod3 && S.brefE) { S.E = S.brefE; S.mix = null; }   /* 第三形：第二形の交互の型（bossmix）の崩れにくさを外し、主の土台へ戻す */
    // 体験の層 bossmix（docs/121 C-10、統括の決定）：ボスの第二形で、そのステージで覚えた型 2 つを「句」で交互に出す。型そのものは今ある物。句の頭は今の第二形の型（S1 は第一形の拍）、次の句は MIX の alt
    const mxq = Q && (Q.get('mixw') || Q.get('mixl') || Q.get('mixr') || Q.get('mixd')) ? Object.assign({}, Q.get('mixw') ? { ward: +Q.get('mixw') } : null, Q.get('mixl') ? { len: +Q.get('mixl') } : null, Q.get('mixr') ? { run: +Q.get('mixr') } : null, Q.get('mixd') ? { dmg: +Q.get('mixd') } : null) : null, mx0 = SKM && S.phase === 2 && fm && fm.boss && MIX[fm.stg] ? Object.assign({}, MIX[fm.stg], MIX[fm.stg].p2 && !SKOFF('bossp2') ? MIX[fm.stg].p2 : null, mxq || null) : null,   /* p2（体験の層 bossp2、docs/121 C-15・C-16、統括の決定）：S4 の第二形＝被害 0.9（闇の唐竹を 1 回は耐える）・崩れにくさ 0.25（長さ約 2 倍）・返しの後の構え合い。?sk=bossp2 で前 */   /* ?mixw=＝第二形の崩れにくさを測る用に上書き */ mx = mx0 && (!mx0.opt || (Q && Q.get('bossmix') === 'all')) ? mx0 : null;   // opt＝句の入れ替えを既定では掛けないステージ（構え直しは掛かる。?bossmix=all で句も掛ける＝測る・比べる用）
    if (mx0 && !S.brefE) { S.brefE = S.E; S.bref = mx0.reform === false ? 0 : (mx0.g || MIXG); S.brun = SKOFF('bossrun') ? 0 : (mx0.run || 0); if (!mx) S.E = Object.assign({}, S.E, { ward: (S.E.ward || 1) * (mx0.ward || 1), dmg: S.E.dmg * (mx0.dmg || 1) }); }
    if (mx) { if (!S.mix) S.mix = { i: 0, n: 0, len: mx.len, E0: S.brefE || S.E, kind: '' }; const main = mx.main === 'mod1' && fm.mod ? Object.assign({}, fm.mod, { phase: 0 }) : (c && (!c.phase || c.phase === 2) ? c : null); c = S.mix.i % 2 === 0 ? main : mx.alt; S.E = S.mix.E0; S.mix.kind = c ? c.type : ''; }
    if (mx) S.E = Object.assign({}, S.E, c && c.ov ? c.ov : {}, { ward: ((c && c.ov && c.ov.ward) || S.mix.E0.ward || 1) * (mx.ward || 1), dmg: ((c && c.ov && c.ov.dmg) || S.mix.E0.dmg) * (mx.dmg || 1) });   // dmg＝第二形の被害の倍（MIX の dmg、測りは ?mixd=。docs/121 C-15）   // 型の上書き（ov）の後に、第二形の崩れにくさを掛ける
    if (KUH && fm && fm.kuh && fm.kuh[S.phase] && !(S.kuhDone && S.kuhDone[S.ei + ':' + S.phase])) { (S.kuhDone = S.kuhDone || {})[S.ei + ':' + S.phase] = true; c = Object.assign({ type: 'siege', release: 'gust', ku: 1, kuh: 1, rel: 0.4 }, fm.kuh[S.phase]); }   /* 形の頭の短い句（docs/161 §9）：主の各形の頭で、斬れない句を count 手。受け切ると、その形の本来の型へ */
    if (!c || (c.phase && c.phase !== S.phase)) return;   // 居合の得物は遊びの型 iai を持つ（docs/78 §62：型を得物へ広げた。stages.js の mod があればそれ）
    if (c.ov && !mx) S.E = Object.assign({}, S.E, c.ov);   // 型が相手の技の表を替える（ボスの第二形。docs/92 §3）
    const M = S.M = Object.assign({ n: 0, t0: S.gt }, c);
    if (M.type === 'beat') { M.bt = 60 / M.bpm; M.next = S.gt + M.bt; M.k = 0; M.slots = []; M.strikes = []; }
    if (M.type === 'kata' && SKK && S.skillTeach && S.skills.mawari && !KATA.shown && !S.mwEarly && fm.stg === 2 && fm.firstOfSet && !(SG && SG.cleared && SG.cleared(2))) { KATA.shown = true; S.skillTeach.mawari = 1; }   // 体験の層 katateach（docs/121 C-8・C-9）：S2 で最初に当たる「技で崩す」相手（4 組目の頭）で、回り斬りの教えの止め（今ある skillHold）をもう一度使えるようにする。条件：1〜3 組目で回り斬りを 1 回も使っていない時だけ。一度出したら、負けてやり直してもこのページ（＝このステージ）では出さない
    if (M.type === 'siege') { M.guard = true; M.count = M.count || 5; M.relAt = 0; M.tight = SKS && ((FT[S.ei] && FT[S.ei].stg) || 0) >= 3; if (M.tight && !SGX('cap')) M.count = Math.min(M.count, 5); if (MOKO.on && M.from !== 'back' && M.count >= MOKO.min) M.mk = { st: 'idle', i: 0, next: 0 }; }   // tight＝受けるたびに詰める（docs/121 C-4）。ステージ 1・2 は掛けない（S1 の novice の通しが 1.3 ポイント下がった）
    if (M.type === 'duo') { const nx = FT[S.ei + 1], cu = FT[S.ei]; if (!nx || nx.set !== cu.set) { S.M = null; return; } M.swap = M.swap || 0.8; M.mem = [{ E: S.E, B: 0, look: cu.look, alive: true }, { E: nx.E, B: 0, look: nx.look, alive: true }]; M.cur = 0; M.side = nx.side || 1; }
    if (M.type === 'iai') { M.wait = M.wait || [1.3, 3.0]; M.until = 0; windBegin(true); }   // 居合＝台風の眼：風が消える（docs/93 §4.6）
    if (M.type === 'dark') M.lead = M.lead || 0.62;
    if (M.type === 'glint' || M.ku) M.lead = M.lead || 0.55;   /* 句（docs/161 §8）も打ちの lead 秒前に刃が光る（溜めても光の時刻は打ちに合う＝拍子でなく光で読む） */   // 夕日を返す刃（S6 の主の第一形、docs/151）：打ちの lead 秒前に刃が光る（構えの長さが揺れても光の時刻は打ちに合う）
    if (M.type === 'drop2') { const T = R.terrain, G = T && T.on && T.gateZ ? T.gateZ('boss2') : null; if (G && T.rideZ != null) { T.gateOpen('boss2'); Object.assign(M, { st: 'run', t1: S.gt }); S.queue = []; S.action = null; setMode('stalk', 99);   /* 型の名は stalk のまま（カメラ・動きの側は構え合いとして扱う。主の動きは modAI が持つ） */ } }   // 段の下へ落ちて待つ（S6 の主の第二形、docs/151）：門の段を開け、主が先に跳ぶ。地形が無い時（模擬だけ・?terrain=0）は何もしない＝ふつうの第二形
    emit('mod', { kind: M.type, on: true, from: M.from || '', release: M.release || '', bpm: M.bpm || 0, cue: M.cue || '' });
  }
  function modEnd() { if (!S.M) return; const k = S.M.type; S.M = null; emit('mod', { kind: k, on: false }); }
  S.modEnd = modEnd;
  // 拍の句：次の拍から、句の技を拍の位置へ並べる（打ちの時刻は startAction が拍へ合わせる）。遠ければ一滑りで寄る（寄ってから打つと拍がずれるので、句の前に寄せる）
  function beatPhrase() {
    const M = S.M, ph = M.phrases[Math.floor(r() * M.phrases.length)], k = S.E.tempo * C.enemySpeed * (S.phase === 2 ? 0.92 : 1), f = dirPE();
    const mv0 = MOVES[ph[0][0]]; let lead = (mv0.fixed ? mv0.O + mv0.S : mv0.O * k + mv0.S) + MOD.beatMin + 0.3; if (M.cue === 'clap') lead += M.bt;   // 拍子木：打つ一拍前に「カン」（数えの拍）
    let tb = M.next; while (tb < S.gt + lead) tb += M.bt;
    M.slots = ph.map((x) => tb + x[1] * M.bt); S.queue = ph.map((x) => x[0]);
    if (f.d > 2.8 && !En.tw) tween(En, P.x + f.x * 2.5, P.z + f.z * 2.5, 0.35, easeOut);
  }
  function release() {   // 守りの区間を受け切った：追い抜き（後ろから）／突風（前から）で相手が大きく崩れ、差が長く開く
    const M = S.M; M.guard = false; M.relAt = 0; S.queue = []; S.action = null;
    try { if (R.terrain && typeof R.terrain.onRelease === 'function') R.terrain.onRelease({ kind: M.release || 'gust', set: (FT[S.ei] || {}).set, ridge: !!M.ridge }); } catch (e) { /* 地形の無い所 */ }   // 解きの合図（docs/140 §14、ST7 の峠越え）：守りの区間を解いた突風で、地形が主人公を段の上（棟）へ上げる
    if (M.noRew) { setMode('stalk', 0.6); modEnd(); if (M.kuh) modBegin(); return; }   /* 猛攻で当たった後の解き：地形の合図だけ出し、大きな崩れ・間・スローは無い（docs/161 §18.2「ご褒美は無い」） */
    En.B = clamp(En.B + MOD.relB * S.E.brk * (S.E.mobK || 1) * (M.rel != null ? M.rel : 1), 0, 96);   /* rel：形の頭の短い句は試しの区間＝解放の崩しを減らす（docs/161 §9） */
    if (M.from === 'back') { const sd = P.x > 0 ? -1 : 1; tween(En, P.x + sd * 0.7, P.z + 4.4, 0.55, smooth, true); }
    else { const fq = dirPE(); tween(En, En.x + fq.x * 1.4, En.z + fq.z * 1.4, 0.4, easeOut); }
    setMode('staggered', MOD.relGap); S.pendingGap = MOD.relGap; S.counterUntil = S.gt + MOD.relGap; S.counterKind = 'parry'; S.openHits = 0;
    slow(0.12, 0.8, 0.26);
    emit('modRelease', { kind: M.release || 'gust', from: M.from || '' });
    modEnd(); if (M.kuh) modBegin();   /* 形の頭の句の後は、その形の本来の型へ */
  }
  // ── 猛攻（docs/161 §18.2、MOKO）：守りの区間の上に、入りの構え・詰まる間・追い込み・二人の交互・最後の大振り ──
  const MK_IDLE = { stalk: 1, approach: 1, open: 1 };
  const mokoGap = (i, n) => (i ? lerp(MOKO.gap[0], MOKO.gap[1], clamp((i - 1) / Math.max(1, n - 2), 0, 1)) : 0);   /* i 打目の前の間（前の当たり → 予兆の頭） */
  const mokoMove = (last) => { const ok = (t) => { const mv = MOVES[t]; return !!mv && !mv.feint && !mv.fixed && !mv.rush && !mv.leap && !mv.arrow && !mv.drop && !mv.dash && !mv.mk && !mv.evade && !mv.hangeki; };
    const L = [].concat(...(S.E.near || []).map((p) => p.filter(ok))); if (!L.length) return 'kesa';
    if (last) { const H = L.filter((t) => MOVES[t].w >= 1.2); if (H.length) return H[Math.floor(r() * H.length)]; }   /* 最後は重い技（あれば） */
    return L[Math.floor(r() * L.length)]; };
  const mkPlace = (f, dd, dur) => { if (!S.laneSg) S.laneSg = Math.abs(En.x - P.x) > 0.3 ? Math.sign(En.x - P.x) : (P.x > 0 ? -1 : 1); const lat = clamp((En.x - P.x) * S.laneSg, 0.6, 1.3) * S.laneSg, tz = Math.sqrt(Math.max(0.5, dd * dd - lat * lat)), bk = Math.abs(Math.atan2(f.x, f.z)) > 1.3;
    if (bk) { const sd = Math.abs(En.x - P.x) > 0.2 ? Math.sign(En.x - P.x) : S.laneSg, gx = clamp(P.x + sd * 1.9, -(C.roadW / 2 - 0.4), C.roadW / 2 - 0.4), gz = P.z + dd; tween(En, gx, gz, 0.45 + Math.hypot(gx - En.x, gz - En.z) * 0.05, smooth); return; }   /* 後ろに居る：主人公の脇を抜けて前へ（まっすぐだと主人公の体に止められて後ろに残った） */
    tween(En, clamp(P.x + lat, -(C.roadW / 2 - 0.4), C.roadW / 2 - 0.4), P.z + tz, dur, easeOut); };   /* 猛攻の立ち位置：主人公の流れの先（前）・横へ 0.6〜1.3m（ふだんの構え合いの帯と同じ）。横や後ろへ回ったまま打たない＝画の外から打たない */
  function mokoAI(gt, m, f) {
    const M = S.M, K = M.mk, a = S.action, ax = Math.abs(Math.atan2(f.x, f.z)), lock = m === 'attack' && a && !a.resolved && gt >= a.T - a.S;
    if (K.st !== 'idle' && !En.tw && !lock && (f.d > MOKO.keep || (ax > 0.75 && !(m === 'attack' && a && !a.resolved)))) { mkPlace(f, MOKO.to, 0.2); S.mokoPush = (S.mokoPush || 0) + 1; }   /* 追い込み：退いても列は切らさず、滑って詰める（打ちの時刻は変えない）。打ちの合間に横・後ろへ回っていたら前へ戻る */
    if (!MK_IDLE[m]) return false;   /* 打ちの最中・崩れなどは、ふだんの流れへ */
    if (S.act2 && S.act2.mk) { S.modeUntil = gt + 0.1; return true; }   /* 待ち手の打ちの間は構えて待つ */
    if (K.st === 'idle' && (S.entryNext || S.onLedge || S.lane || (En.hy || 0) > 0.3 || En.path)) return false;   /* 入りの一太刀・段や帯の上・来かたの途中は、ふだんの流れに任せる（降りてから入る。S2 の小太刀は段から降りて来る） */
    if (K.st === 'idle') { K.w0 = K.w0 || gt; if (gt - K.w0 > 8) { mokoQuit('idle'); return false; }   /* 逃げ道：8 秒入れなければ、ふだんの守りの区間へ */
      if (En.tw) return true; if (S.G && !viewGate(f)) return true;
      if (f.d > MOKO.near || ax > 0.75) { mkPlace(f, 2.2, 0.3); return true; }
      K.st = 'in'; K.at = gt + MOKO.inT; S.queue = []; setMode('stalk', MOKO.inT + 0.2); S.mokoN = (S.mokoN || 0) + 1; emit('moko', { on: true, n: M.count, dur: MOKO.inT }); return true; }   /* 入り：息を吸う構え（見えたら猛攻が来る） */
    if (K.st === 'in' && gt >= K.at) { K.st = 'run'; K.next = gt; K.t0 = gt; }
    if (K.st === 'run' && gt - K.t0 > 20) { mokoQuit('time'); return false; }   /* 逃げ道：20 秒で列が尽きなければ、ふだんの守りの区間へ */
    if (K.st === 'run' && K.next > 1e8 && !S.act2 && !(a && !a.resolved)) K.next = gt + 0.3;   /* 打ちが当たらずに消えた（待ち手が画の外で退いた・追いで打ちを捨てた）：0.3 秒後に続ける */
    if (K.st === 'run' && gt >= K.next) { if (!En.tw && !(S.viewIn ? S.viewIn(En.x, En.z, 0.85) : inView(En.x, En.z))) { mkPlace(f, 2.0, 0.15); K.next = gt + 0.16; S.mokoView = (S.mokoView || 0) + 1; return true; } mokoStrike(gt); }   /* 画の内に居ない時は打たずに前へ出てから（間はその分伸びる） */
    return true;
  }
  function mokoStrike(gt) {
    const M = S.M, K = M.mk, last = K.i >= M.count - 1, gap = mokoGap(K.i, M.count), hid = K.i ? Math.max(0, MOKO.rec - gap) : 0, vis = MOKO.vis + hid;   /* 前の打ちの返り（rec 秒）に重なる分は、予兆を伸ばして見える長さを守る */
    if (K.i % 2 === 1 && !last && mokoPair(gt, vis)) { K.next = 1e9; emit('mokoStrike', { i: K.i, of: M.count, pair: true, gap: +gap.toFixed(3) }); return; }   /* 二人の交互：待ち手が 1 打おきに入る */
    S.queue = []; S.mokoSet = { vis, lastK: last ? MOKO.lastK : 0 }; if (last) S.bigNext = true; startAction(mokoMove(last));
    if (S.mokoSet || !S.action || !S.action.mk) { S.mokoSet = null; S.bigNext = false; S.queue = []; K.next = gt + 0.05; return; }   /* 道の上の物の避けの間で止められた：少し後でもう一度 */
    K.next = 1e9; emit('mokoStrike', { i: K.i, of: M.count, last, gap: +gap.toFixed(3) });
  }
  function mokoPair(gt, L0) {
    const G = S.G; if (!G || !PAIR.on || S.act2 || !G.mem) return false;
    const cur = G.mem[G.cur], pin = (w) => (S.viewIn ? S.viewIn(w.x, w.z, PAIR.inK) : wRead(w.x, w.z)), ws = G.mem.filter((w) => w !== cur && w.alive && !w.back && !w.tw && w.ph !== 'fore' && w.ph !== 'edge' && !w.E.yumi && pin(w)); if (!ws.length) return false;
    pairGo(ws[Math.floor(rw() * ws.length)], gt, Math.max(L0, PAIR.leadSet[0]), true); return true;
  }
  function mokoAfter(a, res) {   /* 打ち 1 つの結果：当たれば猛攻はそこで終わり（ご褒美なし）。他は数えて、次の打ちの時刻を決める */
    const M = S.M, K = M.mk; if (K.st !== 'run') return;   /* 入りの前に始まっていた打ちは数えない（区間の頭が打ちの途中に来た時） */
    if (res === 'hit') { mokoQuit('hit'); M.n++; emit('modCount', { n: M.n, of: M.count }); if (M.n >= M.count && !M.relAt) M.relAt = S.gt + 0.3; return; }   /* 当たった：猛攻はここで終わり、残りはふだんの守りの区間（数え切ると解けるが、大きな崩れは無い） */
    M.n++; K.i++; emit('modCount', { n: M.n, of: M.count });
    if (M.n >= M.count) { M.relAt = S.gt + 0.3; K.st = 'done'; S.queue = []; S.mokoOk = (S.mokoOk || 0) + 1; emit('moko', { on: false, ok: true, of: M.count }); }
    else K.next = Math.max(S.gt, a.T) + mokoGap(K.i, M.count);
  }
  function mokoQuit(why) { const M = S.M, K = M.mk; K.st = 'fail'; M.mk = null; M.noRew = true; S.mokoFail = (S.mokoFail || 0) + 1; if (why === 'time') S.mokoTime = (S.mokoTime || 0) + 1; emit('moko', { on: false, ok: false, i: K.i, of: M.count, why }); }
  function mokoBlock(pa, atk) {   /* 猛攻の間の斬り：受け止める（火花・音・小さな押し返しは今の受けられた＝eblock の見せ方）。打ちの最中は押し返さない（予兆の形を崩さない） */
    S.lastBlock = S.gt; pa.blocked = true; slow(UKE.stop, 0, 1); En.lastPressure = S.gt;
    if (!atk) { const f = dirPE(); tween(En, En.x + f.x * UKE.push, En.z + f.z * UKE.push, 0.16, easeOut); }
    S.mokoBlk = (S.mokoBlk || 0) + 1; emit('eblock', { step: pa.kind, mk: true, atk: !!atk });
  }
  function startSwap() {   // 交互の 2 人：今の相手が道の先（待ち手の影の所）へ抜け、そこで入れ替わって戻ってくる
    const M = S.M; S.queue = []; S.action = null; setMode('swap', 1.2); M.swapAt = S.gt + 0.5;
    const sd = M.cur === 0 ? M.side : -M.side; tween(En, sd * 1.8, P.z + 12, 0.5, easeIn, true); emit('modSwapOut', { to: 1 - M.cur });
  }
  function modAI(gt, m, f) {
    const M = S.M;
    if (M.type === 'drop2' && M.st && M.st !== 'done') {   // 跳ぶ（1.1 秒の弧で段の下 5m へ）→ 下で待つ（世界に止まる）→ 主人公が段を越えて着地 → land 秒は打たない → ふつうの第二形（docs/151）
      const T = R.terrain, G = T && T.gateZ ? T.gateZ('boss2') : null; if (!G || T.rideZ == null || gt - M.t1 > 20) { M.st = 'done'; En.hy = 0; setMode('stalk', 0.3); return true; }
      const czT = T.rideZ - (G.z - G.run - (M.ahead || 5)); En.tw = null;
      if (M.st === 'run') { const tz = P.z + 6.5, k = 1 - Math.exp(-Math.min(0.1, gt - (M.lt || gt)) * 3); M.lt = gt; En.z += (tz - En.z) * k; En.x += (P.x * 0.3 - En.x) * k; En.hy = 0; if ((T.rideZ - En.z) - G.z < (M.at || 9)) { Object.assign(M, { st: 'leap', t1: gt, x0: En.x, z0: En.z }); emit('eleap'); } }   // 段の 9m 手前まで主人公の前 6.5m を走る（打たない）
      else if (M.st === 'leap') { const u = Math.min(1, (gt - M.t1) / (M.dur || 1.1)), e = smooth(u); En.x = lerp(M.x0, M.x0 * 0.4, e); En.z = lerp(M.z0, czT, e); En.hy = Math.sin(Math.PI * u) * 1.5; if (u >= 1) { M.st = 'wait'; En.hy = 0; emit('modCue', { kind: 'below' }); } }
      else if (M.st === 'wait') { En.z = czT; En.hy = 0; const pz = T.rideZ - P.z; if (pz < G.z - G.run + 0.2 && !(T.body && T.body.air)) { M.st = 'land'; M.t2 = gt; emit('modCue', { kind: 'land' }); } }
      else if (M.st === 'land' && gt >= M.t2 + (M.land || 1.4)) { M.st = 'done'; setMode('stalk', 0.2); }
      return true; }
    if (M.guard && M.relAt && gt >= M.relAt && !['broken', 'falling', 'victory', 'defeat'].includes(m) && !(m === 'attack' && S.action && !S.action.resolved)) { release(); return true; }
    if (M.mk && M.guard && M.relAt && MK_IDLE[m]) { S.modeUntil = gt + 0.1; return true; }   /* 受け切った：解き（release）までの 0.3 秒は打たない */
    if (M.mk && M.guard && !M.relAt) return mokoAI(gt, m, f);
    if (M.type === 'iai' && (m === 'stalk' || m === 'approach')) {
      if (!M.until) { M.until = gt + lerp(M.wait[0], M.wait[1], r()); S.queue = []; emit('modCue', { kind: 'still' });
        if (!En.tw && (f.d > 5 || f.d < 2.6)) tween(En, P.x + f.x * 3.5, P.z + f.z * 3.5, 0.5, smooth); }
      if (gt >= M.until && !En.tw) { M.until = 0; startAction('iai'); emit('modCue', { kind: 'koikuchi' }); }
      return true;
    }
    if (m === 'swap') {
      if (M.swapAt && gt >= M.swapAt && M.mem) { M.swapAt = 0; M.mem[M.cur].B = En.B; M.cur = 1 - M.cur; S.E = M.mem[M.cur].E; En.B = M.mem[M.cur].B; emit('modSwap', { to: M.cur, look: M.mem[M.cur].look });
        const sd = M.cur === 0 ? M.side : -M.side; tween(En, -sd * 0.8, P.z + 3.9, 0.62, easeOut, true); }
      if (gt >= S.modeUntil && !En.tw) setMode('stalk', 0.25);
      return true;
    }
    return false;
  }
  function modTick() {
    const M = S.M; if (!M) return;
    if (M.type === 'beat') while (S.gt >= M.next) { const t = M.next, st = M.strikes.some((x) => Math.abs(x - t) < 0.02), cue = M.cue === 'clap' ? M.strikes.some((x) => Math.abs(x - t - M.bt) < 0.02) : true;
      emit('modBeat', { n: M.k, strike: st, cue, bpm: M.bpm, kind: M.cue || 'drum' }); M.k++; M.next += M.bt; if (M.strikes.length > 8) M.strikes.shift(); }
    if (M.type === 'dark') { const a = S.action; if (a && !a.resolved && !a.flashed && S.gt >= a.T - M.lead) { a.flashed = true; emit('modFlash', { lead: M.lead, id: a.id }); } }
    if (M.type === 'glint' || M.ku) { const a = S.action; if (a && !a.resolved && !a.glinted && !(a.move && a.move.feint) && S.gt >= a.T - M.lead) { a.glinted = true; a.glAt = S.gt; emit('modGlint', { lead: a.T - S.gt, id: a.id }); } }
  }

  S.step = () => {
    S.rt += H;
    teachHold();
    let sc = 1;
    if (S.rv && S.rv.wait) { const u = S.rt - S.rv.w0; sc = u < RV2.fall ? 0.8 * (1 - u / RV2.fall) : 0; }   // 命 ＋1 の待ち（RV）：倒れかけて止まる（0.8 倍 → 0 を 0.6 秒。遊びの時間で約 0.24 秒進み、膝が落ちる所まで姿が動く）、待つ間は 0
    else if (S.hold) sc = 0;   // 教えの止め：完全に止めて待つ（旧 0.02 倍は 5.5 秒で刃が届き、待てなかった）。街の流れだけ 0.3 倍で動く
    else if (S.rt < S.freezeUntil) sc = 0.04;
    else if (S.rt < S.slowUntil) { sc = S.slowScale; const D = S.slowDur || 0; if (D > 0.3 && S.slowScale < 0.5) { const u = 1 - (S.slowUntil - S.rt) / (D * 0.4); if (u > 0) sc = S.slowScale + (0.75 - S.slowScale) * u * u * (3 - 2 * u); } }   // 長いスロー（弾き・一拍・弾かれ）は終わりの 4 割で 0.75 倍へ緩く戻す（入りは止め → スローの 70ms のなじみ）
    else if (teachSlow()) sc = 0.4;
    // 時間の形は旧作『風の伝説』と同じ（kaeshi の step、docs/77 §1.4、docs/78 §17.2）：落ちる側は一瞬、戻る側は 70ms の時定数でなめらかに。止め（4%）→ スローへも、スロー → 等速へも、段を付けずに戻る
    { const c0 = S.cur == null ? 1 : S.cur; sc = S.cur = sc < c0 ? sc : c0 + (sc - c0) * Math.min(1, H / 0.07); if (sc > 0.995) sc = S.cur = 1; }
    S.scale = sc; const dt = H * sc; S.gt += dt; S.roadS += C.cruise * H * (S.rv && S.rv.wait ? 0.03 : S.hold ? 0.3 : 1);
    if (S.done) return;
    if (S.rv) reviveTick();   // 命 ＋1 の起き上がり（体力のバーが空から満ちる）
    if (S.fightOver) { if (S.rt - S.fightOver.at > (o.fast ? 0.2 : o.seamless && S.fightOver.won ? ARRIVE.wait : 2.2) + (S.fightOver.won && FT[S.ei + 1] && !o.single ? FT[S.ei + 1].rest || 0 : 0)) { if (o.gate) { if (!S.gateAsked) { S.gateAsked = true; o.gate(S.fightOver.won); } } else nextFight(); } updateActor(P, dt, true); updateActor(En, dt, false); groupTick(dt, true); return; }   // slice2：o.gate があれば、次の戦いは外（暗転・結果の画面）が S.next() で始める
    updatePA();
    if (S.iaiOn || S.kz || S.kzKill) iaiTick();
    updateAI(dt);
    if (S.M) modTick();
    windTick();
    const dp = updateActor(P, dt, true), de = updateActor(En, dt, false);
    groupTick(dt, false);
    hzTick(dt);
    // 体はすり抜けない（とどめ・突進・刃乗りの通り抜けは除く）
    const f = dirPE();
    if (f.d < C.minGap && !(P.tw && P.tw.pass) && !(En.tw && En.tw.pass)) { const push = C.minGap - f.d; if (En.tw && !P.tw) { P.x -= f.x * push; P.z -= f.z * push; } else if (P.tw && !En.tw) { En.x += f.x * push; En.z += f.z * push; } else { P.x -= f.x * push * 0.5; P.z -= f.z * push * 0.5; En.x += f.x * push * 0.5; En.z += f.z * push * 0.5; } }
    // 癖：相手の予兆の間に退く・回る
    if (S.mode === 'attack' && S.action && !S.action.resolved) { const vr = -(P.vx * f.x + P.vz * f.z), vt = Math.abs(-P.vx * f.z + P.vz * f.x); if (vr > 2) S.habit.back += dt * 1.5; if (vt > 2.5) S.habit.strafe += dt * 1.5; }
    if (S.pa && S.pa.kind === 'back' && S.gt - S.pa.t0 < H) S.habit.back += 0.5;
    // 回復（旧作：自分 1.7 秒後から 6/s、相手 2.1 秒後から 9/s。離れていると相手は早く息を継ぐ）
    if (S.gt - P.lastHit > C.regenDelay && !(SG && SG.end)) P.P = Math.max(0, P.P - C.regenRate * dt * (FT[S.ei] && FT[S.ei].boss && Q && Q.get('brg') !== null && Q.get('brg') !== undefined && Q.get('brg') !== '' ? +Q.get('brg') : 1));   // ?brg=＝ボス戦の命の戻りの倍（測りの口、docs/121 C-19）
    if (S.mode !== 'broken' && S.mode !== 'falling' && S.gt > (S.jHold || 0) && S.gt - En.lastPressure > (f.d > C.farR ? C.farRecover : 2.1)) En.B = Math.max(0, En.B - 9 * (S.E.regen || 1) * (S.E.mobK || 1) * dt);
    // カメラの向き（操作の基準）。回り込みの速さに上限
    { const want = (S.mode === 'arrive' && !(En.path && En.path.kind === 'step') && En.z - P.z < 2.5) || (o.seamless && S.mode === 'victory' && !(S.G && S.G.next >= 0)) ? 0 : Math.atan2(f.x, f.z), dy = wrap(want - S.camYaw);   /* 登場の間、相手が後ろ・脇に居る時は流れの先（前）を向いたまま（追い抜かれる時にカメラが後ろへ回らない） */ const stepv = clamp(dy * (1 - Math.exp(-C.camK * H)), -C.camYawMax * DEG * H, C.camYawMax * DEG * H);
      if (S.passEnd) { S.passEnd = false; if (Math.abs(dy) > 2.1 && S.mode !== 'falling') { S.camCut = true; emit('camcut'); } }
      if (S.camCut) { S.camYaw = want; S.camCut = false; S.camCutN = (S.camCutN || 0) + 1; } else { S.camYaw = wrap(S.camYaw + stepv); S.camStat.maxDeg = Math.max(S.camStat.maxDeg, Math.abs(stepv) / DEG / H); } }
    if (S.mode === 'arrive') return;   // 登場の間は間合いの統計に入れない
    const D = S.dist, ax = Math.atan2(f.x, f.z); D.t += H; D.dSum += f.d * H; D.d2 += f.d * f.d * H; D[f.d < C.reach ? 'reach' : f.d < C.nearR ? 'near' : f.d < C.farR ? 'mid' : 'far'] += H; D.pPath += dp; D.ePath += de;
    { const aa = Math.abs(ax); D.off35 = (D.off35 || 0) + (aa > 0.61 ? H : 0); D.off90 = (D.off90 || 0) + (aa > 1.57 ? H : 0); }
    if (D.lastAx !== null && !(P.tw && P.tw.pass) && !(En.tw && En.tw.pass)) D.axis += Math.abs(wrap(ax - D.lastAx)); D.lastAx = ax;
  };
  // ── 登場（地続き。docs/86 §2.4、docs/78 §25）：前の相手を倒した後も世界は流れ続け、次の相手が流れの中から入ってきて、構えてから始まる ──
  //   座標は模擬の (x, z)＝乗り物の座標（主人公と一緒に毎秒 cruise で流れる）。路面に止まっている物は −cruise で近づいて見える。
  //   front＝前に見える：流れの先で板に乗って待ち（ゆっくり進む＝近づく速さ 6m/秒）、近づくと押して並ぶ。pass＝後ろから追い抜く：背後から速く来て脇（カメラと逆の左）を抜け、前で板を返して振り向く
  const herm = (p0, v0, p1, v1, T, t) => { const u = clamp(t / T, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * T * v1; };
  function arriveKind(ei) { const q = o.arrive; if (q && typeof q === 'object' && q[ei]) return q[ei]; if (typeof q === 'string' && ARRIVE.path[q]) return q; const f = FT[ei]; if (f && f.arrive && ARRIVE.path[f.arrive]) return f.arrive; return ARRIVE.byDuel[ei] || 'front'; }   // ステージの戦いは自分の登場の型（stages.js の arrive）を持つ
  // 降り打ちの口（docs/140 §13）：地形（R.terrain.ledges、ST6）の脇の高い段から、高さ h と側 side を読む。無ければ表（path.h）のまま。段の z は使わない（降りる所は登場の道が決める）
  // 降り打ちの口（docs/140 §13・14、ST7 の越屋根）：主人公の前 12〜40m（ST7 の組9・組10 の越屋根は着き始めに約 32m 先。前へ来かたに落ちた時は表の高さ path.h を使わない＝宙に浮かない） の脇の高い段（R.terrain.ledges、世界の z＝rideZ − 模擬の z）を探す。
  //   見つかれば、その段の上に立って（街と一緒に流れる＝段から離れない）降りる。地形はあるが段が無ければ null（front に落とす）。地形の無い所（node の模擬）は表のまま（undefined）
  /* 越屋根の上で立つ z（docs/161 §17、QA Q25）：段の表の z は越屋根の手前の端（stage7.js の形は手前の端から先へ len）。端に立つと板の半分が屋根の外へ出て、軒（1.18m）や道の上に浮いて見えた。長さの中ほどに、棟の熨斗（h＋0.05）の上へ 0.12m 上げて立つ（板の底が棟に 0.15m 食い込んでいた）。来かたの経路の中だけ、段を引き直す範囲を 60m → 200m 先まで（遠い段へ来る間、仮の z＝一定の速さが段から離れていた。他の所は 60m のまま）。?ledgefit=0 で前（端・60m） */
  const LEDGE_MID = !(Q && Q.get && Q.get('ledgefit') === '0'), ledgeMid = (L) => (LEDGE_MID ? (L.len || 5) / 2 : 0);
  function ledgeOf() { const T = R.terrain; if (!T || !T.on || !T.ledges || T.rideZ == null) return undefined; try { const Pz = T.rideZ - P.z, Ls = T.ledges(Pz - (KT ? 60 : 32), Pz - 12); if (!Ls.length) return null; const tg = KT ? Math.max(22, (S.vScroll || C.cruise) * 2.0 + 8) : 22; const Lf = KT ? Ls.filter((l) => Pz - l.z >= tg - 10) : Ls; if (!Lf.length) return null;   /* 近すぎる段（入りの間に主人公の脇まで流れて来る）は使わない＝前から来る */   /* 狙う段の遠さ：来かたの 1.45 秒＋構え＋起こりの間に流れる分＋8m（街の流れ 11m/秒なら約 30m） */
    const L = Lf.reduce((b, l) => (Math.abs(Pz - l.z - tg) < Math.abs(Pz - b.z - tg) ? l : b)), side = L.side || 1, xm = L.x0 != null && L.x1 != null ? (L.x0 + L.x1) / 2 : 2.6;
    return { zS: T.rideZ - L.z + ledgeMid(L), side, xm, h: (L.h || 1.6) + (LEDGE_MID ? 0.12 : 0), s: L.s }; } catch (e) { return undefined; } }
  // 段へ戻る（docs/140 §19、S7 の越屋根・主の第一形）：番の相手（表の remount）が、攻めの後の構え合い（stalk・approach）で、自分の先（跳び 0.65 秒＋起こりの間に流れる分＋3m から 6m の幅）に脇の高い段（T.ledges）が流れて来たら、跳び上がって段に乗り、もう一度降り打つ（入りの一太刀＝entry）。
  //   跳び 0.5 秒（弧の頂きは段の上 0.6m）→ 段の上で 0.15 秒 → 予兆（drop の技は段と一緒に流れる）。間は 3.5 秒以上。地形の段が無い所（node・?lane なしの段なし）では出ない
  // 乗っている越屋根の今の模擬の z（T.ledges を s で引き直す＝主人公の速さ・帯の伸び E が変わっても段から離れない）。見つからなければ null
  const LEDGE_GIVEUP = 12;   // 段で待つのをやめて降りる距離（m）。これより近ければ従来どおり降り打ちを打つ
  function ledgeGiveUp() { S.giveUps = (S.giveUps || 0) + 1; S.giveUpAt = S.gt; S.onLedge = false; S.entryNext = null; S.remEntry = false; S.ledgeS = null; S.hopDown = { t0: S.gt, h0: En.hy || 0 }; S.queue = []; En.tw = null; setMode('approach', 0.5); emit('ledgeGiveUp', { d: +(En.z - P.z).toFixed(1) }); }
  function ledgeZ(far) { const T = R.terrain; if (S.ledgeS == null || !T || !T.on || !T.ledges || T.rideZ == null) return null; try { const Pz = T.rideZ - P.z, L = T.ledges(Pz - (far && LEDGE_MID ? 200 : 60), Pz + 20).find((l) => l.s === S.ledgeS); return L ? T.rideZ - L.z + ledgeMid(L) : null; } catch (e) { return null; } }
  function ledgeNear() { const T = R.terrain; if (!T || !T.on || !T.ledges || T.rideZ == null || Math.cos(S.camYaw || 0) < 0.3) return null; try { const v = S.vScroll || C.cruise, a = v * 0.95 + 3, Ls = T.ledges(T.rideZ - En.z - a - 6, T.rideZ - En.z - a); if (!Ls.length) return null; const L = Ls[0], xm = L.x0 != null && L.x1 != null ? (L.x0 + L.x1) / 2 : 2.6; return { zS: T.rideZ - L.z + ledgeMid(L), side: L.side || 1, xm, h: (L.h || 1.6) + (LEDGE_MID ? 0.12 : 0), s: L.s }; } catch (e) { return null; } }
  function remountGo() { const fq = FT[S.ei] || {}; if (!fq.remount || En.path || S.action || S.lane || S.gt - (S.remAt || -9) < (fq.remount.gap || 3.5)) return false;
    if ((S.giveUps || 0) >= 2 || S.gt - (S.giveUpAt || -99) < 8 || dirPE().d > 9) return false;   // 段で待つのをやめた後は 8 秒戻らない・1 戦に 2 回やめたら戻らない・離れている時は戻らない（段が逃げる帯で、戻る→待つ→降りるを繰り返して戦いにならなかった。docs/154 Q21）
    const L = ledgeNear(); if (!L) return false; S.remAt = S.gt;
    const J = 0.5, D = 0.15, x0 = En.x, z0 = En.z, x1 = L.side * L.xm, zL = (t) => { const z = KT ? ledgeZ() : null; return z != null ? z : L.zS - C.cruise * t; }; S.ledgeS = L.s;
    En.tw = null; S.arcK = Math.max(S.arcK, ARC.ki); En.path = { t0: S.gt, h0: S.gt, dur: J + D, kind: 'remount', s: L.side, lead: 0, fn: (t) => { if (t < J) { const u = smooth(t / J); return [lerp(x0, x1, u), lerp(z0, zL(J), u), Math.PI, L.h * u + 0.6 * Math.sin(Math.PI * t / J)]; } return [x1, zL(t), Math.PI, L.h]; } };
    S.onLedge = true; S.remEntry = true; S.hopDown = null; { const en = fq.remount.entry || fq.entry || 'drop'; S.entryNext = Array.isArray(en) ? en[Math.floor(r() * en.length)] : en; } S.queue = [];
    setMode('arrive', J + D); emit('remount', { side: L.side, h: L.h }); emit('eleap'); return true; }
  S.remountGo = remountGo;
  function startArrive(kind, noTab0) {
    let LG, noTab = !!noTab0; if (kind === 'drop') { LG = ledgeOf(); if (LG === null || (HYFIX && LG === undefined && KT)) { kind = 'front'; noTab = !!KT; } }   // 地形の無いステージ（undefined）も前から来る（docs/154 §32：段の無い所で 2.4m の経路が道の上の宙を来ていた。?hyfix=0 で前）   /* ?moves=0 は前のまま */   // 地形があって前に段が無い時は前から来る（宙から降りない）
    const fq = FT[S.ei] || {}, A = Object.assign({}, ARRIVE.path[kind], noTab ? null : fq.path || null), s = kind === 'pass' ? -1 : (fq.side || (r() < 0.5 ? -1 : 1)), dur = A.T1 + A.T2, oz = P.z;   // path：その戦いだけの経路の上書き（待ち手の入りは 15m 先から）、side：前に見える時の側（待ち手の影が立っていた側）
    En.path = { t0: o.arriveHold ? null : S.gt, h0: S.gt, dur, kind, s, lead: A.lead || 0, fn: (t) => {
      const z = t < A.T1 ? herm(A.z0, A.v0, A.z1, A.v1, A.T1, t) : herm(A.z1, A.v1, A.zE === undefined ? 4.5 : A.zE, 0, A.T2, t - A.T1);
      const tx = dur - A.xT, x = t < tx ? s * A.x0 : herm(s * A.x0, 0, s * A.x1, 0, A.xT, t - tx);
      const yaw = A.yaw0 === Math.PI ? Math.PI : (!(A.turnT > 0) || t < dur - A.turnT ? A.yaw0 : -s * Math.PI * smooth((t - dur + A.turnT) / A.turnT));   /* turnT 0（追走 CHASE）は振り向かない。旧は t＝dur で 0/0＝NaN の向き → 相手の体と落車の画のカメラが NaN（画が消え、街を全部近い形で描いて三角形 143k。docs/78 §50.9） */   // 追い抜き：前へ出てから、板を返して主人公の方へ振り向く（内側へ回る）
      const y = A.h === undefined ? 0 : A.kind === 'rise' ? A.h + 0.45 * smooth((t - dur + (A.hand || 0.5)) / (A.hand || 0.5)) : A.h;   // 来かた（docs/140 §3.4）：drop＝高い所の上を来る、rise＝縁の下に隠れて来て、終わりの hand 秒で手が縁に掛かる
      return [x, z + oz, yaw, y]; } };
    if (LG) { const v = -C.cruise, z0 = LG.zS; S.ledgeS = LG.s; En.path.LG = LG; En.path.fn = (t) => { const G2 = En.path && En.path.LG || LG, z = KT ? ledgeZ(true) : null; return [G2.side * G2.xm, z != null ? z : z0 + v * t, Math.PI, G2.h]; }; S.onLedge = true; }   // 段の上：街と一緒に流れる（段から離れない）
    else S.onLedge = false;
    S.entryNext = A.entry || null;   // 入りの一太刀：着いたら構えを省いて、この技から始める（予兆は全長。画の内に入ってから）
    const q = En.path.fn(0); En.x = q[0]; En.z = q[1]; En.yaw = q[2]; En.hy = q[3] || 0;
    setMode('arrive', En.path.t0 === null ? dur + ARRIVE.holdMax : dur); emit('arrive', { kind, side: s, dur, hold: En.path.t0 === null });
  }
  // 負けた時に戻る戦い：チェックポイント（戦いの番号の昇順。既定は [0]＝最初）のうち、負けた戦い以前で一番近い物
  const restartEi = (ei) => { let t = 0; for (const c of (o.checkpoints || FT.checkpoints || [0])) if (c <= ei && c > t) t = c; return t; };
  const healOk = () => !!(o.restart && o.heal && FT[S.ei] && FT[S.ei].boss && !S.healUsed);   // ?rl=heal（docs/134 §7）：ボス戦の負けは 1 挑戦に 1 回だけボス戦から
  S.restartTarget = () => (healOk() ? S.contTarget() : o.restart ? restartEi(S.ei) : S.ei);
  S.contTarget = () => { let i = S.ei; while (i > 0 && FT[i - 1].set === FT[S.ei].set) i--; return i; };   // 続きの品（docs/134）：負けた組の 1 人目
  // 風を組の始めに置く（docs/93 §4.3）。o.nowind で切る（測る用）。居合（眼）の間は無風
  function windBegin(calm) {
    const fd = FT[S.ei] || {}, lv = o.nowind ? 0 : (fd.windLv || 0), dir = o.nowind ? 0 : fd.windDir || 0, al = calm ? 0 : dir * (WIND.base + (1 - WIND.base) * lv);
    S.along = al; S.wGap = 1 + WIND.gap * al; const k = 1 + WIND.reach * al;
    C.reach = C0.reach * k; C.lunge = C0.lunge * k; C.dashLunge = C0.dashLunge * k; C.kazeLunge = C0.kazeLunge * k;
    const gust = !calm && !o.nowind && ((fd.windGust === null || fd.windGust === undefined ? lv >= WIND.gustLv && dir !== 0 : fd.windGust) || /(^|\+)gust/.test(fd.q || ''));   // 問い gust：弱い風の組でも突風が来る
    S.gustAt = gust ? S.gt + 1.2 + lerp(WIND.every[0], WIND.every[1], r()) : 0; S.gustWarned = false;
    emit('windDir', { dir: calm ? 0 : dir, along: al, level: calm ? 0 : lv });
  }
  function windTick() {
    if (S.nagi && S.gt - S.nagiAt > NAGI.hold) nagiEnd('time');
    if (!S.gustAt || !['stalk', 'approach', 'attack', 'open', 'staggered', 'retreat', 'retreatStart', 'swap'].includes(S.mode)) return; const gt = S.gt;
    if (!S.gustWarned && gt >= S.gustAt - WIND.lead) { S.gustWarned = true; emit('windGust', { lead: WIND.lead }); }
    if (gt >= S.gustAt) { S.gustWarned = false; S.gustAt = gt + lerp(WIND.every[0], WIND.every[1], r());
      if ((S.mode === 'stalk' || S.mode === 'approach') && !En.tw && !(S.M && (S.M.type === 'iai' || S.M.type === 'beat'))) S.modeUntil = Math.min(S.modeUntil, gt);
      else if (S.Q.gust && (S.mode === 'open' || S.mode === 'retreat') && !(S.M && (S.M.type === 'iai' || S.M.type === 'beat' || S.M.guard))) { S.queue = []; En.tw = null; setMode('stalk', 0); }   // 問い gust：技の後の隙・退きの途中でも、突風の頭で打ちに入る
    }   // 突風の頭で打ちに入る（拍と居合の型は自分の拍を持つので除く）
  }
  const fsReset = () => { if (S.nagi) emit('nagiEnd', { why: 'end' }); S.fs = { hits: 0, perfects: 0, perfB: 0, totB: 0, debana: 0, nagiBreak: false, by: '' }; S.nagi = 0; S.nagiAt = -9; S.nagiUsed = false;
    const q = (FT[actEi()] || {}).q || ''; S.Q = { name: q }; for (const k of q.split('+')) if (QUIRK[k]) S.Q[k] = 1;   /* 問いは '+' で重ねられる（試練の山・ボス） */ S.fk = 0; S.arcK = 0; S.bigDone = false; S.bigNext = false; S.ambushNext = !!S.Q.ambush; };   // 問い（QUIRK）と起承転結の数は戦いごと
  function nagiEnd(why) { if (!S.nagi) return; S.nagi = 0; S.nagiUsed = false; emit('nagiEnd', { why }); }
  S.windBegin = windBegin;
  // ── 囲み（多対一。docs/100 §2、旧作の規則 docs/86 §1.7、docs/01 2026-12-07）──
  //   同じセットの相手は同時に居る。攻めの番は一人だけ（S.e＝En・S.E がその人）。番でない相手（待ち手）は周りを滑って持ち場を取り直し、時々「出る素振り（虚）」を見せるだけで斬らない。
  //   番の交代（'turn'）：最初はセットの始めから first 秒、番の相手が様子見・退きで技を出していない時だけ（差・こちらの斬りの最中・型の区間は待つ）。待ち手 1 人なら iv[1]、2 人なら iv[2] 秒ごと。
  //   新しい番の相手は自分の持ち場（横）から前へ出て構え直す（stepIn＋regard 秒は打たない）＝攻めの向きが変わる。予兆の長さ・窓・攻めの間隔の下限は 1 対 1 のまま（速くしない）。
  //   画の外からは斬らない：番の相手が画（S.viewFn＝present.js のカメラの錐台。無ければ操作のカメラの向きから見積る）に入るまで予兆を始めず、画の方へ寄る。待ち手の持ち場も画に入らなければ軸へ寄せる。
  //   一人斬ると、待ち手（画に入っている・近い方）が前へ出て番になる（登場の型 'step'）。待ち手の体幹は止まったまま（待つ間に戻らない＝交代で得をしない）。
  const MOBR = { first: 3.5, iv: { 1: [3.2, 6.0], 2: [2.4, 5.2] }, re: [1.8, 2.8], reF: [1.0, 1.8], reB: [0.3, 0.6], d: [4.2, 4.7], angMax: 0.8, angMin: 0.3, apart: 2.0, nearP: 1.8, nearE: 1.6, stepIn: 0.65, regard: 0.55, feint: [2.4, 4.6], trail: 1.4, lag: 0.3, camBack: 5.4, halfFov: 0.22, viewMax: 3.0, stepGap: 2.4 };
  S.MOBR = MOBR;
  const actEi = () => (S.G ? S.G.mem[S.G.cur].ei : S.ei);
  S.actEi = actEi;
  const inView = (x, z) => { if (S.viewFn) { try { return !!S.viewFn(x, z); } catch (e) { S.viewFn = null; } }
    const cy = S.camYaw, cx = P.x - Math.sin(cy) * MOBR.camBack, cz = P.z - Math.cos(cy) * MOBR.camBack, vx = x - cx, vz = z - cz, fw = vx * Math.sin(cy) + vz * Math.cos(cy), sd = vx * Math.cos(cy) - vz * Math.sin(cy);
    return fw > 0.5 && Math.abs(Math.atan2(sd, fw)) < MOBR.halfFov; };
  S.inView = inView;
  function member(i) { return { ei: i, E: FT[i].E, B: 0, look: FT[i].look, alive: true, x: En.x, z: En.z, yaw: En.yaw, tw: null, path: null, side: 1, ang: MOBR.angMax, nextSt: 0, vis: true, keep: null, k: 0, back: null }; }
  function groupBegin() {
    S.G = null; const F0 = FT[S.ei]; if (!F0 || !F0.mob || o.single || o.solo) return;
    const mem = []; for (let i = S.ei; i < FT.length && FT[i].set === F0.set; i++) mem.push(member(i));
    if (mem.length < 2) return;
    const G = S.G = { set: F0.set, mem, cur: 0, next: -1, t0: S.gt, nextSwap: S.gt + MOBR.first, feintAt: S.gt + MOBR.first + 1.2, lastTurn: -9, arr: S.mode === 'arrive' && !!En.path, viewT: 0, stat: { swaps: 0, feints: 0, viewHeld: 0, viewForce: 0, offFrame: 0, frames: 0 } };
    const s0 = F0.side || (rw() < 0.5 ? -1 : 1);
    mem.slice(1).forEach((w, k) => { w.k = k + 1; w.side = k === 0 ? -s0 : -mem[1].side; w.nextSt = S.gt + 0.2 * k; w.ph = k === 0 ? 'back' : 'edge';   /* 最初の取り直しで 1 人目は縁へ、2 人目は後ろ斜めへ（互い違い） */
      if (!G.arr) { const ax = Math.atan2(En.x - P.x, En.z - P.z), a = ax + w.side * MOBR.angMax, d = lerp(MOBR.d[0], MOBR.d[1], rw()); w.x = P.x + Math.sin(a) * d; w.z = P.z + Math.cos(a) * d; w.yaw = Math.atan2(P.x - w.x, P.z - w.z); } });
    emit('group', { set: F0.set, n: mem.length, who: mem.map((w) => w.ei) });
  }
  const restoreKeep = (w) => { if (w.keep) { const k = w.keep; S.Q = k.Q; S.arcK = k.arcK; S.fk = k.fk; S.bigDone = k.bigDone; S.bigNext = k.bigNext; S.ambushNext = k.amb; }
    else { const q = FT[w.ei].q || ''; S.Q = { name: q }; for (const k of q.split('+')) if (QUIRK[k]) S.Q[k] = 1; S.fk = 0; S.arcK = 0; S.bigDone = false; S.bigNext = false; S.ambushNext = !!S.Q.ambush; } };
  const saveM = (w) => { w.E = S.E; w.B = En.B; w.x = En.x; w.z = En.z; w.yaw = En.yaw; w.tw = null; w.path = null; w.back = null; w.keep = { Q: S.Q, arcK: S.arcK, fk: S.fk, bigDone: S.bigDone, bigNext: S.bigNext, amb: S.ambushNext }; };
  const loadM = (w) => { S.E = w.E; En.B = w.B; En.x = w.x; En.z = w.z; En.yaw = w.yaw; En.tw = null; En.path = null; En.pxFor = null; S.queue = []; S.action = null; S.evade = null; S.guardUntil = 0; S.readUntil = 0; S.laneSg = 0; restoreKeep(w); };
  // 待ち手の持ち場（docs/01 2026-12-07 の 1、統括の直し「妥協しない」、囲みの第3回 docs/78 §64）：画の主は主人公と番の相手（カメラは待ち手のために引かない）。
  //   待ち手の誰かが、いつも画の縁か手前に体・得物を入れる（寄せ・揺れの画・攻めの間も）。持ち場は 3 つ：
  //   縁（edge）：カメラから見て横の半画角の 0.8〜0.97 倍の向き、主人公の横〜少し奥。1.8〜2.8 秒。
  //   手前（fore）：同じ向きの 0.72〜0.9 倍で、カメラと主人公の間（主人公から見て後ろ斜め・画の手前の端）。1.0〜1.8 秒。
  //   後ろ（back）：主人公の後ろ斜め 2.6〜3.4m（画の外）。0.3〜0.6 秒。待ち手が 2 人で、もう 1 人が縁に落ち着いている時だけ（画から待ち手が消えない）。
  //   置き場は候補（向き×奥）を順に試し、主人公・番から離す押しの後でも画に入る所を取る（S.viewPart＝present.js の錐台、体の一部が 0.1m 内）。
  //   それでも画から待ち手が 0.25 秒消えたら（カメラが寄った・揺れの画）、近い 1 人を今のカメラの縁へ速く（8m/s）入れ直す（keeper）。
  //   斬りかかるのは番の相手だけ、番になってから画に入るまで予兆を始めない（viewGate）。カメラの置き場と向きは present.js の S.camPose（無ければ S.camYaw からの見積り＝模擬）
  const camP = () => { if (S.camPose) { try { const c = S.camPose(); if (c) return c; } catch (e) { S.camPose = null; } } const cy = S.camYaw; return { x: P.x - Math.sin(cy) * MOBR.camBack, z: P.z - Math.cos(cy) * MOBR.camBack, yaw: cy, h: MOBR.halfFov }; };
  S.camP = camP;
  // 主人公・番の真後ろ（カメラから見て体の幅の内で、より遠い）は画に入っていても隠れて読めない＝入っていないと数える
  const hidBy = (x, z, c) => { const dw = Math.hypot(x - c.x, z - c.z), aw = Math.atan2(x - c.x, z - c.z); for (const o of [P, En]) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d > 0.5 && dw > d && Math.abs(wrap(aw - Math.atan2(o.x - c.x, o.z - c.z))) < 0.55 / d) return true; } return false; };
  const wPart = (x, z) => { let ok; if (S.viewPart) { try { ok = !!S.viewPart(x, z); } catch (e) { S.viewPart = null; ok = inView(x, z); } } else ok = inView(x, z); return ok && !hidBy(x, z, camP()); };
  const wRead = (x, z) => { let ok; if (S.viewRead) { try { ok = !!S.viewRead(x, z); } catch (e) { S.viewRead = null; return wPart(x, z); } } else return wPart(x, z); return ok && !hidBy(x, z, camP()); };
  // 待ち手はカメラの直前を塞がない（統括 2026-12-11、docs/140 §18）：体の箱（得物込み）がカメラから 4.5m 以上・画の外・画の内（下の 15% より上）のどれか（present.js の S.viewFit）。主人公と番の相手の間（二人を結ぶ線から 1.0m の内）にも入らない。?moves=0・?wfit=0 では前のまま
  const FIT = !!KT && !(Q && Q.get('wfit') === '0');
  const fitOK = (w, x, z, pick) => { if (!FIT || !S.viewFit) return true; { const ax = En.x - P.x, az = En.z - P.z, L2 = ax * ax + az * az; if (L2 > 0.01) { const t = ((x - P.x) * ax + (z - P.z) * az) / L2; if (t > 0 && t < 1 && Math.hypot(P.x + ax * t - x, P.z + az * t - z) < 1.0) return false; } }
    try { return !!S.viewFit(x, z, w ? w.ei : null, pick); } catch (e) { S.viewFit = null; return true; } };
  const fitFar = (w, c) => { const dF = Math.max(5.6, Math.hypot(P.x - c.x, P.z - c.z) * 1.5); for (const ka of [0.6, 0.45, 0.75, 0.3]) { const a = c.yaw + w.side * c.h * ka, q = pushOut(c.x + Math.sin(a) * dF, c.z + Math.cos(a) * dF); if (fitOK(w, q[0], q[1], true)) return q; } const a = c.yaw + w.side * c.h * 0.6; return pushOut(c.x + Math.sin(a) * (dF + 1.5), c.z + Math.cos(a) * (dF + 1.5)); };   // 収まる所が無い時：番の向こう（カメラから 5.6m 以上）
  S.fitOK = fitOK;
  const crossPE = (fx, fz, tx, tz) => { const ax = En.x - P.x, az = En.z - P.z, L2 = ax * ax + az * az; if (L2 < 0.01) return false; for (let i = 1; i < 8; i++) { const x = fx + (tx - fx) * i / 8, z = fz + (tz - fz) * i / 8, t = ((x - P.x) * ax + (z - P.z) * az) / L2; if (t > 0 && t < 1 && Math.hypot(P.x + ax * t - x, P.z + az * t - z) < 1.0) return true; } return false; };   // 滑る道が主人公と番の間（線から 1.0m）を通るか
  // 攻めの山（番の攻め・よろけ・崩れ・寄せの画・揺れの画）：一対一の画が一番狭くなる間。待ち手は縁ではなく番の向こう（奥）の、画の内側に立つ＝小さくても体が読める（囲みの第4回、docs/78 §65）
  const M4OFF = (() => { try { return window.RIDE.query.get('mob4') === '0'; } catch (e) { return false; } })();   // ?mob4=0：第3回の置き場（比べの前の画）
  const climax = () => !M4OFF && (['attack', 'staggered', 'open'].includes(S.mode) || (!!(S.camShake && S.camShake()) && !['broken', 'falling', 'victory'].includes(S.mode)));   // 崩れ・とどめ・迎えの寄せの画は含めない：とどめの画は相手の向こうから撮るので、番の向こう（奥）の待ち手はカメラの後ろになった（落ちの寄せで読める待ち手 84/115 → 12〜30/115）。崩れ（broken）の間に縁へ戻す
  // 読める置き場を使う間：攻めの山と、一人斬った後の迎え（待ち手が前へ出る 'step'。群れの登場で道を付いて来る間 G.arr は除く）。
  //   迎えでは縁（画の端）に置くと、前へ出る番をカメラが追う画で端の外へ外れた（種 7・11 の前へ出る迎えで読める 43〜52%。第3回は 74〜75%）。迎えでは奥でなく、主人公・番の横の画の内側（spotNear）へ置く
  const M5I = (() => { try { return window.RIDE.query.get('mob5i') !== '0'; } catch (e) { return true; } })();   // ?mob5i=0：迎えの後の構え（intro）は読める置き場にしない（第5回の途中の形。docs/78 §66）
  const arrPh = () => !M4OFF && (S.mode === 'arrive' || (M5I && S.mode === 'intro')) && !!S.G && !S.G.arr;
  const readPh = () => climax() || arrPh();
  // ふだんの画のカメラの見積り（主人公の後ろ 5.4m、半画角 0.22）：攻めの山が明けた時の戻し先は、揺れ・崩れの寄りのカメラでなく、これから取る（寄りのカメラの縁・手前はカメラのすぐ前になる。docs/78 §65・§66）
  const calmCam = () => { const cy = S.camYaw; return { x: P.x - Math.sin(cy) * MOBR.camBack, z: P.z - Math.cos(cy) * MOBR.camBack, yaw: cy, h: MOBR.halfFov }; };
  const pushOut = (x, z) => { { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz) || 1; if (d < MOBR.nearP + 0.3) { x = P.x + dx / d * (MOBR.nearP + 0.3); z = P.z + dz / d * (MOBR.nearP + 0.3); } }
    { const dx = x - En.x, dz = z - En.z, d = Math.hypot(dx, dz) || 1; if (d < MOBR.nearE + 0.4) { x = En.x + dx / d * (MOBR.nearE + 0.4); z = En.z + dz / d * (MOBR.nearE + 0.4); } } return [x, z]; };
  const spotFar = (w, c) => { const rd = wRead, pt = wPart; const dF = Math.max(3, Math.hypot(P.x - c.x, P.z - c.z), Math.hypot(En.x - c.x, En.z - c.z)), sd = w.side;   // 奥の置き場：番の向こう、横は画の 0.35〜0.75（画の内側）
    let best = null; for (const [ka, kd] of [[0.55, 1.35], [0.7, 1.3], [0.45, 1.55], [0.65, 1.7], [0.35, 1.45], [0.75, 1.9], [-0.55, 1.35], [-0.7, 1.6]]) { const a = c.yaw + sd * c.h * ka * lerp(0.95, 1.05, rw()), d = dF * kd * lerp(0.96, 1.04, rw()); const q = pushOut(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d);
      let ok = true; for (const o of S.G.mem) if (o !== w && o.alive && o !== S.G.mem[S.G.cur] && Math.hypot(o.x - q[0], o.z - q[1]) < MOBR.apart) ok = false;
      if (ok && !fitOK(w, q[0], q[1], true)) ok = false; if (ok && rd(q[0], q[1])) return q; if (!best && ok && pt(q[0], q[1])) best = q; } return best || spot(w, 'edge', c); };
  const spotNear = (w, c) => { const dh = Math.max(2.5, Math.hypot(P.x - c.x, P.z - c.z)), sd = Math.sign(wrap(Math.atan2(En.x - c.x, En.z - c.z) - c.yaw)) || w.side;   // 迎えの置き場：主人公の横、画の 0.25〜0.65（内側）、主人公までの 0.9〜1.45 倍。前へ出る番の側に置く（カメラは番を追ってその側へ振れる。反対側に置くと画の外へ外れた）
    let best = null; for (const [ka, kd] of [[0.45, 1.05], [0.55, 1.25], [0.35, 0.92], [0.62, 1.45], [0.25, 1.15], [-0.35, 1.05], [-0.45, 1.3]]) { const a = c.yaw + sd * c.h * ka * lerp(0.95, 1.05, rw()), d = dh * kd * lerp(0.96, 1.04, rw()); const q = pushOut(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d);
      let ok = true; for (const o of S.G.mem) if (o !== w && o.alive && o !== S.G.mem[S.G.cur] && Math.hypot(o.x - q[0], o.z - q[1]) < MOBR.apart) ok = false;
      if (ok && !fitOK(w, q[0], q[1], true)) ok = false; if (ok && wRead(q[0], q[1])) return q; if (!best && ok && wPart(q[0], q[1])) best = q; } return best || spot(w, 'edge', c); };
  const spot = (w, ph, c) => { const dh = Math.max(2.5, Math.hypot(P.x - c.x, P.z - c.z));   // 置き場の候補を順に試す：押しの後でも画に入る最初の所
    const ks = (ph === 'fore' ? [[0.8, 0.55], [0.72, 0.45], [0.9, 0.65], [0.8, 0.8], [0.85, 1.1]] : [[0.88, 1.15], [0.8, 0.95], [0.93, 1.35], [0.8, 1.6], [0.75, 1.0 + 2.6 / dh], [0.85, 0.7]]).concat([[0.85, 0.38], [0.92, 0.3], [0.75, 0.3]]);   /* 寄りの画（揺れ・とどめ）では奥に置き場が無い：カメラのすぐ前の縁（主人公までの 0.3〜0.4 倍）を最後に試す＝手前の端に体が大きく入る */
    let best = null; for (const [ka, kd] of ks) { const a = c.yaw + w.side * c.h * ka * lerp(0.96, 1.04, rw()), d = dh * kd * lerp(0.95, 1.05, rw()); const q = pushOut(c.x + Math.sin(a) * d, c.z + Math.cos(a) * d);
      let ok = true; for (const o of S.G.mem) if (o !== w && o.alive && o !== S.G.mem[S.G.cur] && Math.hypot(o.x - q[0], o.z - q[1]) < MOBR.apart) ok = false;
      const fit = fitOK(w, q[0], q[1], true); if (wPart(q[0], q[1]) && ok && fit) return q; if (!best && (fit || !FIT)) best = q; } return best || fitFar(w, c); };
  function station(w, force, cc) {
    if (force !== 'back' && (FT[S.ei] || {}).pairSet && PAIR.on) force = 'far';   /* 重ねの組：待ち手は far（読める所）に置く */
    const G = S.G, c = cc || camP(), gt = S.gt;
    const others = G.mem.filter((o) => o !== w && o.alive && o !== G.mem[G.cur]), steady = others.some((o) => o.ph === 'edge' && !o.tw && o.nextSt > gt + 1.2 && wPart(o.x, o.z));
    w.ph = force || (readPh() ? 'far' : w.ph === 'edge' || w.ph === 'far' ? (steady && rw() < 0.6 ? 'back' : 'fore') : 'edge');
    let tx, tz; if (w.ph === 'back') { const a = c.yaw + Math.PI - w.side * lerp(0.7, 1.1, rw()), d = lerp(2.6, 3.4, rw()); [tx, tz] = pushOut(P.x + Math.sin(a) * d, P.z + Math.cos(a) * d); if (!fitOK(w, tx, tz, true)) { w.ph = 'edge'; [tx, tz] = spot(w, 'edge', c); } }
    else [tx, tz] = w.ph === 'far' ? (arrPh() && !climax() ? spotNear(w, c) : spotFar(w, c)) : spot(w, w.ph, c);
    if (FIT && crossPE(w.x, w.z, tx, tz)) { w.side = -w.side; const q2 = w.ph === 'back' ? null : w.ph === 'far' ? (arrPh() && !climax() ? spotNear(w, c) : spotFar(w, c)) : spot(w, w.ph, c); if (q2 && !crossPE(w.x, w.z, q2[0], q2[1])) [tx, tz] = q2; else w.side = -w.side; }   // 滑る道が主人公と番の間を横切るなら、今居る側の置き場へ（docs/140 §18）
    const dist = Math.hypot(tx - w.x, tz - w.z), tvis = w.ph !== 'back' && (w.ph === 'far' ? wRead : wPart)(tx, tz); tween(w, tx, tz, force ? (w.ph === 'far' ? clamp(dist / 11, 0.22, 0.55) : clamp(dist / 8, 0.3, 0.7)) : clamp(dist / 5.5, 0.45, 1.1), smooth);   // 攻めの山の入れ直しは速く（11m/秒）
    w.nextSt = gt + w.tw.dur + (w.ph === 'edge' || w.ph === 'far' ? lerp(MOBR.re[0], MOBR.re[1], rw()) : w.ph === 'fore' ? lerp(MOBR.reF[0], MOBR.reF[1], rw()) : lerp(MOBR.reB[0], MOBR.reB[1], rw())); w.vis = inView(tx, tz); w.tw.vis = tvis;
    emit('wstep', { ei: w.ei, ph: w.ph, dur: w.tw.dur });
  }
  // 画から待ち手が消えたら入れ直す（keeper）：番でない生きた待ち手が誰も画に入っていない時間が 0.25 秒を越えたら、画の縁に一番近い 1 人を今のカメラの縁へ。後ろへ抜ける途中の人は数えない

  // ───── 道の上の物（docs/150 §21 の型、統括の決め 2026-12-14：つまずきが相手の太刀と重なる時だけ痛む。docs/161 §15.9） ─────
  //   物は殺さない（傷は増えない）。当たると「つまずき」：0.5 秒構えも躱しも出ない（勢いが 1 段落ちる）。物の合図は 0.8 秒以上前から画に見える。各ステージで型の初出は物だけ（教えの 1 回）。
  //   side＝型 1 片側の障り（塞がれた側へ躱すとつまずく。3 秒前から見える）、fall＝型 7 倒れてくる物（傾き 1.2 秒＋倒れ 0.8 秒。倒れる帯の上に居るとつまずく）、barrel＝型 4 蹴り出す物（蹴り 0.5 秒＋転がり 1.0 秒。斬るか躱す。受けると止まる）
  const HZT = { side: { lead: 3.0, len: 2.6, x0: 0.5 }, fall: { tilt: 1.2, fall: 0.8, root: 1.0, len: 7.6 }, barrel: { kick: 0.5, roll: 1.0 } };   /* fall.root：根元は道の端から内へ 1.0m、len：柱の長さ（S4 の小さい電柱と同じ 7.6m）。倒れる帯＝根元から柱の長さまで（§15.12） */
  HZT.fall.band = (C.roadW / 2 - HZT.fall.root) - HZT.fall.len;   /* 帯の内＝P.x × r > band */
  S.hzT = HZT;
  S.hzSeen = {}; S.hzBand = HZT.fall.band;
  const hzAng = (H, g) => { const u1 = clamp((g - H.t0) / Math.max(0.01, H.tFallStart - H.t0), 0, 1), u2 = clamp((g - H.tFallStart) / Math.max(0.01, H.tF - H.tFallStart), 0, 1); return 0.21 * u1 + (Math.PI / 2 - 0.21) * u2 * u2; };   /* 柱の傾き（縦から。傾き 12° → 倒れは加速）。present.js と同じ式 */
  S.hzAng = hzAng;
  function hzStumble(why, k) { if (S.gt < (S.stumbleUntil || 0)) return; const d = 0.5 * (k || 1); S.stumbleUntil = S.gt + d; S.stumbleWhy = why; S.lockUntil = Math.max(S.lockUntil, S.gt + d); S.guardStart = -9; S.guardLive = false; S.dodgeStart = -9; if (S.pa && (S.pa.kind === 'dodge' || S.pa.kind === 'back')) S.pa = null; S.fs.stumbles = (S.fs.stumbles || 0) + 1; emit('stumble', { why, d }); }
  S.hzStumble = hzStumble;
  function hzSpawn() {
    const f = FT[S.ei] || {}, ty = (HARD.hzSt[f.stg] || []), ph = HARD.ph[f.stg]; if (!ty.length || !(f.E && f.E.hardT !== undefined)) return;
    if (S.hzTried === S.ei) return; if (S.mode !== 'stalk' && S.mode !== 'approach') return; if (S.gt - (S.fightGt0 || 0) < 1.5 || S.action || S.act2) return;
    S.hzTried = S.ei; if (rh() >= HARD.hzP[ph]) return;
    const tys = ty.filter((t) => (S.hzSeen[t] || 0) < 3); if (!tys.length) return; const type = tys[Math.floor(rh() * tys.length)], teach = !S.hzSeen[type] && !(Q && Q.get && Q.get('hzteach') === '0');   /* ?hzteach=0：教えの 1 回目を省く（画の撮り用）。同じ型は 1 ステージに 3 回まで（1 回目は教え。docs/150 §21.3） */ S.hzSeen[type] = (S.hzSeen[type] || 0) + 1; const g = S.gt, H = { type, t0: g, teach, id: (S.hzN = (S.hzN || 0) + 1) };
    if (type === 'side') { H.s = rh() < 0.5 ? -1 : 1; H.tA = g + HZT.side.lead; H.tEnd = H.tA + HZT.side.len; H.cue = g; H.quietA = H.quietB = -1;   /* 動かない物なので、相手は止めない */
    }   /* 打ちは足さない（前は 2 回目から突進を 1 つ足したが、突進を追って主人公が振り向き、カメラ側を向くコマが増えた＝qa F1。§15.9） */
    else if (type === 'fall') { H.r = Math.abs(P.x) > 0.3 ? Math.sign(P.x) : (rh() < 0.5 ? -1 : 1); H.tFallStart = g + HZT.fall.tilt; H.tF = H.tFallStart + HZT.fall.fall; H.tA = g; H.tEnd = H.tF + 0.6; H.cue = g; H.quietA = H.quietB = -1; }   /* 相手の予兆の頭と倒れ始めが 0.5 秒より近ければ、倒れ始めの方を遅らせる（傾いたまま軋む。hzTick）。教えの 1 回目は倒れてもつまずかない */
    else if (type === 'barrel') { H.tRoll = g + HZT.barrel.kick; H.tB = H.tRoll + HZT.barrel.roll; H.tA = g; H.tEnd = H.tB + 0.4; H.cue = g; H.quietA = g - 0.5; H.quietB = H.tB + (teach ? 1.2 : 0.05); if (!teach) H.force = H.tB + 0.05; }   /* 2 回目から：樽のすぐ後に相手が打つ（予兆 0.35 秒以上なので、当たりは樽の 0.4 秒以上後＝斬りの戻り 0.24 秒より後。樽を斬るか躱した人は間に合い、受けて止まった人・当たった人はつまずきの 0.5 秒に重なる） */
    S.hz = H; emit('hazard', { hz: type, teach, s: H.s, r: H.r, t: H.tA - g }); }
  function hzTick(dt) {
    const H = S.hz, g = S.gt; if (!HARD.on || !HARD.hz || S.done || S.fightOver) { if (H && (S.done || S.fightOver)) S.hz = null; return; }
    if (!H) { hzSpawn(); return; }
    if (H.type === 'side' && g >= H.tA - 0.6 && g < H.tEnd) {   /* 荷車の列の帯（道の片側 x×s > x0）：相手・待ち手は帯の外へ滑り出る（列の中に立たない）。主人公が帯の内で列に着いたら、つまずいて押し出される */
      const x0 = HZT.side.x0, push = (o) => { if (o.x * H.s > x0) o.x -= H.s * Math.min(o.x * H.s - x0, 3 * dt); };
      push(En); if (S.G) for (const w of S.G.mem) if (w.alive) push(w);
      const busy = (S.pa && (S.pa.def.hitAt !== undefined || S.pa.kind === 'issen' || S.pa.kind === 'issenFin')) || P.tw || ['broken', 'falling', 'victory', 'defeat'].includes(S.mode);   /* 斬り・とどめ・一滑りの最中はつまずかせない（とどめの画を崩さない）。終わったら帯の外へ寄せるだけ */
      if (P.x * H.s > x0 && g >= H.tA) { if (!busy && !H.hitP) { H.hitP = true; hzStumble('side'); tween(P, H.s * (x0 - 0.2), P.z, 0.3); } else if (!P.tw) push(P); } }
    if (H.type === 'fall' && !H.done && g >= H.tFallStart && !H.foeHit) {   /* 倒れる柱が相手に当たる：柱の線（z）が相手の所を通る時、柱がまだ頭より上でなければ、相手も打たれて崩れる（体を抜けない。§15.12） */
      const zr = P.z + (H.tF - g) * C.cruise, xr = H.r * (C.roadW / 2 - HZT.fall.root), d = (xr - En.x) * H.r, a = hzAng(H, g);
      if (Math.abs(En.z - zr) < 0.45 && d > 0 && d < HZT.fall.len * Math.sin(a) + 0.3 && d / Math.max(0.05, Math.tan(a)) < 1.8 && !['broken', 'falling', 'victory', 'defeat'].includes(S.mode)) {
        H.foeHit = { at: g, ang: Math.atan2(d, 1.65) }; S.queue = []; if (S.action && !S.action.resolved) { S.action.resolved = true; S.action = null; } setMode('staggered', 0.7); emit('hzFoe', { hz: 'fall' }); } }
    if (H.force && g >= H.force && !S.action && (S.mode === 'stalk' || S.mode === 'approach' || S.mode === 'open')) { H.force = 0; S.queue = []; const nm = H.type === 'side' ? 'dash' : ((S.E.near || []).map((x) => x && x[0]).find((x) => MOVES[x] && !MOVES[x].fixed && !MOVES[x].rush && !MOVES[x].leap && !MOVES[x].arrow) || 'kesa'); if (MOVES[nm]) startAction(nm); }
    if (H.type === 'fall' && !H.done && g < H.tFallStart) { const a = S.action && !S.action.resolved ? S.action : null; if (a && Math.abs(a.t0 - H.tFallStart) < 0.5) { const d = a.t0 + 0.5 - H.tFallStart; if (d > 0) { H.tFallStart += d; H.tF += d; H.tEnd += d; } } }
    if (H.type === 'fall' && !H.done && g < H.tFallStart && !H.teach) {   /* 倒れ始めの前に：主人公が倒れ（tF）の 0.35 秒前までに動けるようにならないなら、倒れ始めを待たせる（傾いたまま軋む）。躱せない時に倒れが来る理不尽を無くす（統括 2026-12-15） */
      const pa = S.pa, rec = pa && pa.def && pa.def.hitAt !== undefined ? pa.t0 + (pa.def.cancel || pa.def.dur) : pa && (pa.kind === 'hit' || pa.kind === 'deflect') ? pa.t0 + pa.def.dur : 0, free = Math.max(S.lockUntil || 0, S.stumbleUntil || 0, rec) + 0.35;
      if (free > H.tF) { const d = free - H.tF; if (H.tF + d > H.t0 + 4.5) H.teach = true; else { H.tFallStart += d; H.tF += d; H.tEnd += d; } } }   /* 出てから 4.5 秒まで待てなければ、その倒れは教え（つまずかない） */
    if (H.type === 'fall' && !H.done && g >= H.tF && H.teach) { H.done = true; emit('hazardHit', { hz: 'fall', teach: true }); }
    if (H.type === 'fall' && !H.done && g >= H.tF) { H.done = true; const dodging = g - (S.hopAt != null ? S.hopAt : -9) < PA.dodge.dur; const forced = (S.pa && (S.pa.kind === 'hit' || S.pa.kind === 'deflect') && S.pa.t0 > H.tFallStart - 0.35) || (S.gt < (S.lockUntil || 0) && !(S.pa && S.pa.def && S.pa.def.hitAt !== undefined));   /* 倒れ始めの後に相手のせいで動けなくなった（斬られ・弾かれ・受けの押し）なら、つまずかせない */   /* 躱し・回り斬りを始めて 0.38 秒の内なら跳び越している（その後の斬りに替わっていても） */ if (P.x * H.r > HZT.fall.band && !dodging && !forced) hzStumble('fall');   /* 倒れる帯の外に居るか、倒れる瞬間に躱している（跳び越す）なら当たらない */ emit('hazardHit', { hz: 'fall' }); }
    if (H.type === 'barrel' && !H.done && g >= H.tB) { H.done = true; const pa = S.pa, t = pa ? g - pa.t0 : 9;
      if (pa && pa.def && pa.def.hitAt !== undefined && t < 0.5) emit('hazardCut', {});   /* 樽を斬った：割れる（勢いは斬りの分が上がる） */
      else if (pa && pa.kind === 'dodge' && t < 0.45) emit('hazardDodge', {});
      else if (g - S.guardStart < 0.45 && S.guardStart > 0) hzStumble('barrel', 0.6);   /* 受け止めて止まる */
      else hzStumble('barrel'); }
    if (g >= H.tEnd) S.hz = null; }
  function pairTick(gt) {   // 同時に 2 人（docs/161 §10）
    const G = S.G, a = S.act2;
    if (a) { if (!a.w.alive || S.done || S.fightOver) { a.w.pair = false; S.act2 = null; return; }
      if (!a.vchk && gt >= a.T - 0.35) { a.vchk = true; a.vseen = true; if (!(S.viewIn ? S.viewIn(a.w.x, a.w.z, 1) : inView(a.w.x, a.w.z))) { a.w.pair = false; S.act2 = null; emit('pairMiss', { res: 'offview' }); return; } }   /* 当たりの 0.35 秒前に待ち手が画の外なら打たない（画の外からの当たり 0。§15.9） */
      if (!a.glinted && gt >= a.T - PAIR.glint) { a.glinted = true; a.glAt = gt; emit('pairGlint', { ei: a.w.ei, lead: a.T - gt }); }
      if (gt >= a.T) { const res = pairJudge(a); if (res) pairImpact(a, res); } return; }
    const pset = !!(FT[S.ei] || {}).pairSet && (G.pairN || 0) < PAIR.per;   /* 重ねの組でも 1 組に per 回まで（設計：1 組に 1 回） */
    if (!PAIR.on || !(pset || S.pairP() > 0) || S.mode !== 'staggered' || gt - S.modeStart > PAIR.win || S.pairGap === S.modeStart || S.fightOver) return;   /* 崩れている間の頭 win 秒のどこかで（崩れた瞬間だけでは、読める待ち手がめったに居なかった。CM の測り docs/155 §23） */
    if (S.pairRoll !== S.modeStart) { S.pairRoll = S.modeStart; S.pairOk = pset || rw() < S.pairP(); } if (!S.pairOk) { S.pairGap = S.modeStart; return; }   /* 重ねるかは崩れ 1 回に 1 度だけ引く */
    const pin = (w) => (S.viewIn ? S.viewIn(w.x, w.z, PAIR.inK) : wRead(w.x, w.z));   /* 胸が画の横の 0.7 倍の内（縁で切れない）。描画の無い模擬は前の読める判定 */
    const cur = G.mem[G.cur], ws = G.mem.filter((w) => w !== cur && w.alive && !w.back && !w.tw && w.ph !== 'fore' && w.ph !== 'edge' && !w.E.yumi && pin(w)); if (!ws.length) return;   /* 縁の持ち場・手前・移り中・弓からは始めない */
    S.pairGap = S.modeStart; G.pairN = (G.pairN || 0) + 1;
    const w = ws[Math.floor(rw() * ws.length)], ld = pset ? PAIR.leadSet : PAIR.lead, L = Math.max(PAIR.min, lerp(ld[0], ld[1], rw()));   /* 重ねの組（初出）は読める長さで見せる */
    pairGo(w, gt, L, false); }

  function pairGo(w, gt, L, mk) {   /* 待ち手の打ちを始める（崩れへの重ね・猛攻の交互） */
    const G = S.G, ph = (w.E.near || []).find((x) => x && MOVES[x[0]] && !MOVES[x[0]].fixed && !MOVES[x[0]].rush && !MOVES[x[0]].leap && !MOVES[x[0]].arrow), nm = ph ? ph[0] : 'kesa', mv = MOVES[nm];
    const k = Math.max(0.05, (L - mv.S) / ((mv.O + mv.W) || 1)), dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz) || 1, rr = Math.min(d, Math.max(1.6, mv.reach - 0.4));
    tween(w, P.x + dx / d * rr, P.z + dz / d * rr, Math.max(0.1, L - mv.S), easeOut); w.pair = true;
    S.act2 = { name: nm, move: mv, t0: gt, O: mv.O * k, W: mv.W * k, S: mv.S, F: mv.F, R: mv.R, T: gt + L, T0: gt + L, w, id: (S.actN = (S.actN || 0) + 1), pair: true, mk: !!mk, ichi: !!(w.E && w.E.ichi), resolved: false, form: mv.form || (mv.shape === 'arc' ? 'slash' : 'thrust') };
    G.stat.pairs = (G.stat.pairs || 0) + 1; emit('pairTell', { ei: w.ei, name: nm, dur: L, mk: !!mk }); }
  function pairJudge(a) {   // 待ち手の打ち：弾きの窓・受け・躱しは番の打ちと同じ（judge と同じ数）。届くかは待ち手の位置で
    const g = a.T - S.guardStart, v = a.T - S.dodgeStart, d = Math.hypot(P.x - a.w.x, P.z - a.w.z);
    if (d > a.move.reach + 0.6) return 'miss';
    if (v >= -C.late && v <= C.dodgeWin) return 'dodge';
    if (g >= -(C.late + 0.06) && g <= C.guardWin) { if (g <= S.guardWin) return (g <= C.perfEarly && g >= -C.perfLate && !S.guardSpam) ? 'perfect' : 'parry'; return S.guardSpam ? 'hit' : 'block'; }
    if (S.gt < a.T + C.late + 0.06) return null; return 'hit'; }
  function pairImpact(a, res) {
    if (res === 'parry' && a.ichi) { res = 'block'; S.ichiMiss = (S.ichiMiss || 0) + 1; emit('ichiMiss', { pair: true }); }   /* (B) 終：重ねの 2 人目も一拍でないと受け切れない */
    a.resolved = true; a.res = res; const w = a.w, mv = a.move, E2 = w.E;
    if (res === 'hit') { P.P = clamp(P.P + (22 + 13 * mv.w) * C.dmg * E2.dmg * PAIR.dmg * loD() / metaK('life') * SWm().dmg, 0, 100); P.lastHit = S.gt; S.chain = 0; S.lockUntil = S.gt + 0.3; S.pa = { kind: 'hit', def: PA.hit, t0: S.gt, hitDone: true }; S.fs.hits++; nagiEnd('hit'); emit('hit', { name: a.name, why: 'pair', pair: true, cause: 'pair', vis: +(a.T - a.t0).toFixed(3), seen: a.vseen != null ? a.vseen : null   /* 画の内か＝当たりの 0.35 秒前（予兆の終わり）に待ち手が画の内に居たか。画の外ならそこで打たずに退く */ });   /* PAIR.dmg：待ち手の打ちの傷を 1 段下げる（統括 2026-12-14） */ if (P.P >= 100) defeat(); }
    else if (res === 'block') { P.P = clamp(P.P + 7 * mv.w * C.dmg * E2.dmg / metaK('guard'), 0, 100); P.lastHit = S.gt; emit('pairBlock', {}); if (P.P >= 100) defeat(); }
    else if (res === 'parry' || res === 'perfect') { w.B = clamp((w.B || 0) + (res === 'perfect' ? BRK.perfect : BRK.parry) * mv.w, 0, 90); emit('pairParry', { perfect: res === 'perfect', ei: w.ei }); }
    else emit('pairMiss', { res });
    tween(w, w.x + (w.x - P.x) * 0.5, w.z + (w.z - P.z) * 0.5, 0.4, easeOut); w.pair = false; w.nextSt = S.gt + 0.9; S.act2 = null; if (a.mk && S.M && S.M.mk && S.M.guard) mokoAfter(a, res); }
  S.pairOn = PAIR.on;
  S.feintP = () => { const f = FT[S.ei] || {}; if (!FGAP.on || !(FGAP.boss || !f.boss)) return 0; if (Q && Q.get && Q.get('feintp')) return FGAP.stg.includes(f.stg) || (HARD.on && f.E && f.E.hardT !== undefined) ? FGAP.p : 0; const h = HARD.on && f.E && f.E.hardT !== undefined ? (HARD.fs[f.stg] !== undefined ? HARD.fs[f.stg] : HARD.feint[HARD.ph[f.stg]]) : null; return h != null ? h : FGAP.stg.includes(f.stg) ? FGAP.p : 0; };   /* 高難易度（§15）：段ごとの割合。?feintp= は S4・S5 の試し（前と同じ） */
  S.feintHere = () => S.feintP() > 0;
  S.pairP = () => { const f = FT[S.ei] || {}; if (Q && Q.get && Q.get('pairp')) return PAIR.stg.includes(f.stg) ? PAIR.p : 0; return HARD.on && f.E && f.E.hardT !== undefined ? (HARD.ps[f.stg] !== undefined ? HARD.ps[f.stg] : HARD.pair[HARD.ph[f.stg]]) : PAIR.p > 0 && PAIR.stg.includes(f.stg) ? PAIR.p : 0; };   /* 高難易度（§15）：崩れ 1 回ごとに 2 人目が重ねる割合。段ごと（?hk_pp）・ステージごと（?hk_ps=1:0.2）。?pairp= は前の試し */   /* 偽の崩れが起きうる戦い（docs/161 §14）。合図を強める形（本物の崩れを大げさに・偽に句の光）もこの戦いだけ（§14.6） */
  S.fkBig = FGAP.big; S.fkGlint = FGAP.glint;
  function keeper(dt) { const G = S.G, gt = S.gt, cur = G.mem[G.cur], ws = G.mem.filter((w) => w !== cur && w.alive); if (!ws.length) return;
    if ((S.camCutN || 0) !== (G.cutN || 0)) { G.cutN = S.camCutN || 0; G.cutT = gt; }
    const cx = readPh(), seen = cx ? wRead : wPart;   // 攻めの山では「読める」待ち手が要る（縁に掛かるだけでは数えない）
    if (ws.some((w) => seen(w.x, w.z) || (w.tw && w.tw.vis && w.tw.dur - (gt - w.tw.t0) < 0.35))) { G.noVis = 0; return; }   // 着く先が画に入る人だけを「もうすぐ入る」と数える
    if (ws.some((w) => w.ph === 'back' && (w.tw || gt < w.nextSt)) && ws.length > 1 && ws.some((w) => w.ph !== 'back' && w.tw)) { G.noVis = 0; return; }
    const cut = cx && gt - (G.cutT ?? -9) < 0.5 && gt - (G.keepAt || -9) > 0.12;   // 画が切り替わった（寄せが明けた）直後の 0.5 秒は待たずに入れ直す
    G.noVis = (G.noVis || 0) + dt; if (!cut && (G.noVis < (cx ? 0.1 : 0.25) || gt - (G.keepAt || -9) < (cx ? 0.35 : 0.6))) return;
    const c = camP(); let bw = null, bd = 1e9; for (const w of ws) { if (w.back) continue; const a = c.yaw + w.side * c.h * 0.88, q = [c.x + Math.sin(a) * 4, c.z + Math.cos(a) * 4], d = Math.hypot(w.x - q[0], w.z - q[1]); if (d < bd) { bd = d; bw = w; } }
    if (!bw) return; { const sa = wrap(Math.atan2(bw.x - c.x, bw.z - c.z) - c.yaw); bw.side = Math.sign(sa) || bw.side; }
    station(bw, cx ? 'far' : 'edge'); G.keepAt = gt; G.noVis = 0; G.stat.keep = (G.stat.keep || 0) + 1; }
  function groupTick(dt, over) {
    const G = S.G; if (!G) return; const gt = S.gt, cur = G.mem[G.cur];
    if (G.arr && !(S.mode === 'arrive' && En.path)) { G.arr = false; for (const w of G.mem) if (w !== cur) w.nextSt = Math.min(w.nextSt, gt + 0.1 * w.k); }
    G.stat.frames++;
    pairTick(gt);
    if (S.otoriAt && gt >= S.otoriAt) { S.otoriAt = 0; decoy(); }
    for (const w of G.mem) { if (w === cur || !w.alive) continue;
      if (G.arr) { const pa = En.path, t = pa.t0 === null ? 0 : Math.max(0, S.gt - pa.t0 - MOBR.lag * w.k), q = pa.fn(Math.min(t, pa.dur)); w.x = q[0] + w.side * MOBR.trail; w.z = q[1] + (pa.kind === 'pass' ? -1 : 1) * 0.8 * w.k; w.yaw = q[2]; continue; }
      if (w.pair) { updateActor(w, dt, false); continue; }   /* 同時に 2 人：予兆の間は持ち場へ戻さない */
      if (w.back && gt >= w.back.at && !w.tw) { tween(w, w.back.x, w.back.z, 0.35, smooth); w.back = null; w.nextSt = Math.max(w.nextSt, gt + 0.9); }
      if (!w.tw && !w.back && gt >= w.nextSt) station(w);
      else if (FIT && !w.back && (w.fitChk = (w.fitChk || 0) + dt) > 0.1) { w.fitChk = 0; if (!fitOK(w, w.x, w.z) || (w.tw && !fitOK(w, w.tw.tx, w.tw.tz))) { station(w, readPh() ? 'far' : 'edge'); if (w.tw) { const dd = Math.hypot(w.tw.tx - w.tw.fx, w.tw.tz - w.tw.fz), nd = clamp(dd / 14, 0.15, 0.35); w.nextSt += nd - w.tw.dur; w.tw.dur = nd; } G.stat.fitFix = (G.stat.fitFix || 0) + 1; }   /* 直しの滑りは速く（14m/秒） */ }   // カメラが動いて直前を塞ぐようになったら取り直す
      updateActor(w, dt, false);
      for (const o2 of G.mem) { if (o2 === w || !o2.alive) continue; const md = o2 === cur ? MOBR.nearE : MOBR.apart, ox = o2 === cur ? En.x : o2.x, oz = o2 === cur ? En.z : o2.z, dx = w.x - ox, dz = w.z - oz, d = Math.hypot(dx, dz); if (d < md && d > 1e-4) { const k = (md - d) * Math.min(1, dt * 8); w.x += dx / d * k; w.z += dz / d * k; } }
      { const dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz); if (d < MOBR.nearP && d > 1e-4) { const k = (MOBR.nearP - d) * Math.min(1, dt * 8); w.x += dx / d * k; w.z += dz / d * k; } }
      { const want = Math.atan2(P.x - w.x, P.z - w.z), dy = wrap(want - w.yaw), mx = 220 * DEG * dt; w.yaw += clamp(dy, -mx, mx); }
      if (!inView(w.x, w.z)) G.stat.offFrame++; }   // 画の外（後ろ斜め・縁の外）に居るコマの数
    { const cx = readPh(); if (G.cx && !cx) { const ce = calmCam(); let k = 0; for (const w of G.mem) if (w !== cur && w.alive && w.ph === 'far') { if (k++ === 0) station(w, G.cxA ? 'edge' : 'fore', ce); else w.nextSt = Math.min(w.nextSt, gt + 0.4); } } G.cx = cx; G.cxA = cx && !climax(); }   // 攻めの山が明けたら、奥の人は手前（カメラと主人公の間、画の下の角）へ戻る（1 人はすぐ）。戻し先はふだんの画のカメラの見積りから取る。縁へ戻すと、とどめの寄せ・迎えで画の外になった（第3回の置き場で迎えに読めたのは手前の人だった。種 11 の前へ出る迎えで読める 75%、縁へ戻すと 52〜66%。docs/78 §66）
    if (!G.arr) keeper(dt);
    if (over || G.arr || S.hold || S.teach) return;
    trySwap(); tryFeint();
  }
  // 囮（docs/140 §3.5）：番が予兆を始めた頭に、画に居る待ち手が出る素振り（踏み込みの足と音だけ。打たない＝予兆を出さない）。番の印は構え直しの済んだ相手（前に居る方）
  function decoy() {
    const G = S.G; if (!G) return; const c = G.mem.filter((w, i) => i !== G.cur && w.alive && !w.tw && !w.back && inView(w.x, w.z)); if (!c.length) return;
    const w = c[Math.floor(rw() * c.length)], dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz) || 1, go = Math.min(TEAM.otori.go, d - MOBR.nearP - 0.2); if (go < 0.3) return;
    w.back = { x: w.x, z: w.z, at: S.gt + 0.4 }; tween(w, w.x + dx / d * go, w.z + dz / d * go, 0.22, easeOut); G.stat.decoys = (G.stat.decoys || 0) + 1;
    emit('wfeint', { ei: w.ei, otori: true });
  }
  // 受け渡し（docs/140 §3.5）：番の差の終わり lead 秒前に、画の縁の待ち手が前へ出て、構え直しを短くして予兆を始める。差の中で欲張って斬り続けると、前へ出た相手に受けられる
  function handoff() {
    const G = S.G; if (!G || (LEDGE_MID && (S.onLedge || (S.lane && (En.hy || 0) > 0.05)))) return false; const alive = G.mem.filter((w, i) => w.alive && i !== G.cur && !w.back), vis = alive.filter((w) => inView(w.x, w.z)), pool = vis.length ? vis : alive; if (!pool.length) return false;   // 画に居る待ち手を先に。居なければ縁の待ち手（前へ滑り込んで画に入ってから予兆＝trySwap と同じ）
    const old = G.mem[G.cur], nw = pool[Math.floor(rw() * pool.length)]; saveM(old); modEnd(); G.cur = G.mem.indexOf(nw); loadM(nw);
    old.nextSt = S.gt + 0.4; old.ph = 'edge'; old.side = -(Math.sign(wrap(Math.atan2(nw.x - P.x, nw.z - P.z) - Math.atan2(old.x - P.x, old.z - P.z))) || 1);
    { const c = camP(), sg = Math.sign(wrap(Math.atan2(En.x - P.x, En.z - P.z) - c.yaw)) || 1, R1 = clamp(S.E.pref || 3, 2.8, 3.6), a = c.yaw + sg * 0.3; tween(En, P.x + Math.sin(a) * R1, P.z + Math.cos(a) * R1, MOBR.stepIn, easeOut); }
    setMode('turn', MOBR.stepIn + TEAM.handoff.regard); G.lastTurn = S.gt; G.stat.swaps++; G.stat.handoffs = (G.stat.handoffs || 0) + 1; G.hoDone = true; G.nextSwap = S.gt + MOBR.stepIn + 3;
    emit('turn', { from: old.ei, to: nw.ei, look: nw.look, side: Math.sign(Math.atan2(En.x - P.x, En.z - P.z)) || 1, vis: true, handoff: true }); return true;
  }
  function trySwap() {
    const G = S.G, gt = S.gt; if (gt < G.nextSwap || hoHold()) return;   // 受け渡しの初出の組：最初の受け渡しまでは普通の交代をしない（交代の寄りが組を長くしていた）
    const alive = G.mem.filter((w, i) => w.alive && i !== G.cur); if (!alive.length) return;
    const m = S.mode; if (!(m === 'stalk' || m === 'retreat') || S.queue.length || En.tw || S.action) return;
    if (LEDGE_MID && (S.onLedge || (S.lane && (En.hy || 0) > 0.05))) return;   /* 越屋根の上・帯の上（高さを持つ間）は替えない：替わった新しい番が 1.6m の高さのまま道へ滑り、下がった前の番は高さを持ったまま屋根の外で待っていた（docs/161 §17、QA Q25 の 13.6 秒） */
    if (S.camBusy && S.camBusy()) return;   // 寄せの画・決めの画の間は替えない（交代を見せる。docs/01 2026-12-07 の 1。present.js が渡す）
    if (gt < S.counterUntil || (S.pa && S.pa.def.hitAt !== undefined && !S.pa.hitDone) || (S.M && (S.M.guard || MOB.solo[S.M.type]))) return;
    const old = G.mem[G.cur], vis = alive.filter((w) => inView(w.x, w.z)), edge = alive.filter((w) => w.ph === 'edge' && !w.tw), pool = edge.length ? edge : alive, nw = pool[Math.floor(rw() * pool.length)];   // 新しい番は縁に居る待ち手（画の縁から入って来るのが見える）。画に入るまでは打たない（viewGate）
    saveM(old); modEnd(); G.cur = G.mem.indexOf(nw); loadM(nw);
    old.nextSt = gt + 0.15; old.ph = 'edge'; old.side = -(Math.sign(wrap(Math.atan2(nw.x - P.x, nw.z - P.z) - Math.atan2(old.x - P.x, old.z - P.z))) || 1);
    for (const w of G.mem) if (w !== nw && w !== old && w.alive) w.side = -old.side;   // 3 人：残りの待ち手は前の番の反対の側へ
    { const c = camP(), sg = Math.sign(wrap(Math.atan2(En.x - P.x, En.z - P.z) - c.yaw)) || 1, R1 = clamp(S.E.pref || 3, 2.8, 3.6), a = c.yaw + sg * 0.3;   // 新しい番は画の縁から、主人公の前（カメラの向きの少し横）へ滑り込む＝画の外から入って来るのが見え、一対一の間合いと大きさになる
      if (S.E.yumi) tween(En, En.x, P.z + lerp(ARMS.zr[0], ARMS.zr[1], r()), MOBR.stepIn, easeOut);   // 弓の番：壁の上のまま、射る間合いへ滑る
      else tween(En, P.x + Math.sin(a) * R1, P.z + Math.cos(a) * R1, MOBR.stepIn, easeOut); }
    setMode('turn', MOBR.stepIn + MOBR.regard); G.lastTurn = gt; G.stat.swaps++;
    const n = alive.length, iv = MOBR.iv[Math.min(2, n)]; G.nextSwap = gt + MOBR.stepIn + MOBR.regard + lerp(iv[0], iv[1], r());
    emit('turn', { from: old.ei, to: nw.ei, look: nw.look, side: Math.sign(Math.atan2(En.x - P.x, En.z - P.z)) || 1, vis: vis.includes(nw) });
  }
  function tryFeint() {
    const G = S.G, gt = S.gt; if (gt < G.feintAt) return; const m = S.mode;
    if (!(m === 'open' || m === 'retreat' || (m === 'stalk' && S.modeUntil - gt > 0.6)) || gt - G.lastTurn < 1.2) return;
    const c = G.mem.filter((w, i) => i !== G.cur && w.alive && !w.tw && !w.back && inView(w.x, w.z)); G.feintAt = gt + lerp(MOBR.feint[0], MOBR.feint[1], rw()); if (!c.length) return;
    const w = c[Math.floor(rw() * c.length)], dx = P.x - w.x, dz = P.z - w.z, d = Math.hypot(dx, dz) || 1, go = Math.min(0.9, d - MOBR.nearP - 0.2);
    if (go < 0.3) return; w.back = { x: w.x, z: w.z, at: gt + 0.34 }; tween(w, w.x + dx / d * go, w.z + dz / d * go, 0.2, easeOut); G.stat.feints++;
    emit('wfeint', { ei: w.ei });
  }
  // 画の外からは斬らない：番の相手が画に入っていなければ、カメラの向きの線（主人公の前）へ寄って待つ。viewMax 秒を越えたら打つ（カメラの不具合で止まらないための逃げ道。数は stat.viewForce）
  function viewGate(f) {
    const G = S.G || S.vg; if ((S.E.yumi && !S.viewFn) || inView(En.x, En.z)) { G.viewT = 0; return true; }   // 弓：カメラの無い模擬（測りの道具）では見積りの画角が狭すぎる（カメラは番の相手を画へ入れる）ので通す   // 一対一の弓も同じ（S.vg。画の外から射らない）
    if (!G.viewT) G.viewT = S.gt; if (S.gt - G.viewT > MOBR.viewMax) { G.stat.viewForce++; G.viewT = 0; return true; }
    if (S.E.yumi) { S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2); G.stat.viewHeld++; return false; }   // 弓は高い所を降りて寄らない：カメラが番の相手を画に入れるのを待つ
    if (!En.tw) { const cy = camP().yaw, d = clamp(f.d, 2.8, 4.4), tx = P.x + Math.sin(cy) * d, tz = P.z + Math.cos(cy) * d; tween(En, lerp(En.x, tx, 0.6), lerp(En.z, tz, 0.6), 0.4, smooth); G.stat.viewHeld++; }
    S.modeUntil = Math.max(S.modeUntil, S.gt + 0.2); return false;
  }
  // 番の相手が倒れた：前へ出る待ち手を決める（画に入っている・近い方）。main.js は S.nextWho() でその人物を用意する
  function groupDown() {
    const G = S.G; if (!G) return; G.mem[G.cur].alive = false; G.next = -1; let best = -1, bs = 1e9;
    G.mem.forEach((w, i) => { if (!w.alive) return; const sc = Math.hypot(w.x - P.x, w.z - P.z) + (inView(w.x, w.z) ? 0 : 4); if (sc < bs) { bs = sc; best = i; } }); G.next = best;
  }
  S.nextWho = () => (S.G && S.G.next >= 0 ? S.G.mem[S.G.next].ei : S.ei + 1);
  S.waiters = () => (S.G ? S.G.mem.filter((w, i) => i !== S.G.cur && w.alive) : []);
  // 一人斬った後：決めた待ち手が自分の所から前へ出る（登場の型 'step'。その人の向きから＝攻めの向きが変わる）
  function startStep(w) {
    const dx = w.x - P.x, dz = w.z - P.z, d = Math.hypot(dx, dz) || 1, R1 = clamp(Math.max(3.2, S.E.pref || 3), 3, 4.5), yu = !!S.E.yumi, tx = yu ? w.x : P.x + dx / d * R1, tz = yu ? P.z + 7 : P.z + dz / d * R1, x0 = w.x, z0 = w.z, dur = 0.9;   // 弓は壁の上のまま前へ
    En.x = x0; En.z = z0; En.yaw = w.yaw;
    En.path = { t0: o.arriveHold ? null : S.gt, h0: S.gt, dur, kind: 'step', s: Math.sign(dx) || 1, lead: 0, fn: (t) => { const u = smooth(t / dur), x = lerp(x0, tx, u), z = lerp(z0, tz, u); return [x, z, Math.atan2(P.x - x, P.z - z)]; } };
    if (S.G) S.G.nextSwap = Math.max(S.G.nextSwap, S.gt + dur + (En.path.t0 === null ? 1.5 : 0) + MOBR.stepGap);   // 前へ出た直後には替えない（出てきた相手と一太刀は合わせる）
    setMode('arrive', En.path.t0 === null ? dur + ARRIVE.holdMax : dur); emit('arrive', { kind: 'step', side: En.path.s, dur, hold: En.path.t0 === null });
  }
  function nextFight() {
    const won = S.fightOver.won; S.fightOver = null; modEnd(); if (!won) S.duoCarry = null;
    const cur = FT[S.ei];
    emit('fightEnd', { won, ei: S.ei, dur: S.rt - S.fightT0, set: cur.set, last: !!cur.lastOfSet }); (S.fights = S.fights || []).push({ won, ei: S.ei, dur: S.rt - S.fightT0, set: cur.set });
    let restart = false;
    if (won) { S.ease = 0; if (S.ei >= FT.length - 1 || o.single) { S.done = { won: true }; return; } S.ei++; if (S.teach) S.teach = null; }
    else { S.losses++; if (!o.noEase) S.ease = Math.min(EASE.max, S.ease + 1); if (S.losses > (o.maxLoss === undefined ? 8 : o.maxLoss)) { S.done = { won: false }; return; }
      if (S.contNow) { S.contNow = false; S.contUsed = true; S.ei = S.contTarget(); S.conts = (S.conts || 0) + 1; }   // 続きの品（docs/134）：負けた組の 1 人目から。体力は下で満たす（P.P＝0）
      else if (healOk()) { S.healUsed = true; S.ei = S.contTarget(); S.heals = (S.heals || 0) + 1; }
      else if (o.restart) { S.failAt = (S.failAt || []).concat(S.ei); S.ei = restartEi(S.ei); restart = true; S.restarts = (S.restarts || 0) + 1; if (!S.ei) { S.contUsed = false; S.healUsed = false; S.lifeUsed = 0; } } }   // 1 戦目へ戻る＝新しい挑戦。続きの品はまた 1 回使える   // ステージ：負けたら、救済なしで、戻る戦い（既定はステージの最初のセット）から（docs/78 §31）
    const arr = won && o.seamless ? arriveKind(S.ei) : '';
    // 体力：セットの最初の戦いで全回復（旧と同じ）。同じセットの 2 人目は、1 人目の終わりの体力のまま入る（戻りは登場の間の自然回復だけ）＝「順番に攻める」2 人の重さ
    const carry = won && S.G && FT[S.ei].foe > 0 && S.G.next >= 0 ? S.G.mem[S.G.cur = S.G.next] : null; if (S.G) S.G.next = -1; if (!carry) S.G = null;   // 囲み：一人斬った後は、決めた待ち手が番になる
    S.E = FT[S.ei].E; p1E(); S.phase = 1; S.mix = null; S.bref = 0; S.brun = 0; S.brefE = null; if (!(won && FT[S.ei].foe > 0) && !(SG && SG.end && won && !(FT[S.ei].firstOfSet && FT[S.ei].set % 5 === 0))) P.P = 0;   /* 辻風（js/end.js）：体力が戻るのは辻（5 組ごと）だけ。区切りの中は減ったまま続く */ En.B = 0; P.vx = P.vz = 0; P.tw = En.tw = null; En.path = null;
    S.duoLook = null; if (won && S.duoCarry && FT[S.ei].foe > 0) { S.E = S.duoCarry.E; En.B = S.duoCarry.B; S.duoLook = S.duoCarry.look; } S.duoCarry = null;   // 交互の 2 人：残った方が 2 人目として続ける（体幹も持ち越す）
    if (carry) { S.E = carry.E; En.B = carry.B; S.duoLook = carry.look; if (o.seamless) startStep(carry); else { En.x = carry.x; En.z = carry.z; En.yaw = carry.yaw; } }
    else if (arr) { tween(P, 0, P.z, 1.6, smooth); startArrive(arr); }   // 地続き（docs/78 §25）：主人公は位置を跳ばさずに道の中へ戻る（前後は今の所のまま＝止まって見えない）。相手は流れの中から入ってくる（道は主人公の今の前後から測る）
    else { P.x = 0; P.z = 0; En.x = 0; En.z = 4.5; En.yaw = Math.PI; S.camYaw = 0; placeBack(); }
    S.entryNext = arr && ((FT[S.ei] || {}).entry || (ARRIVE.path[arr] && ARRIVE.path[arr].entry)) || null; S.otoriAt = 0; S.remEntry = false; S.hopDown = null; S.giveUps = 0; S.giveUpAt = -99; if (!arr) En.hy = 0; S.lane = laneOf(FT[S.ei]);   // 並走の帯（docs/140 §13）   // 型（docs/140）：入りの一太刀・高さ・囮は戦いごと
    S.action = null; S.queue = []; S.pa = null; S.counterUntil = 0; S.readUntil = 0; S.lastBlock = -9; S.habit = { back: 0, strafe: 0, attack: 0 }; S.fightT0 = S.rt; S.fightGt0 = S.gt; S.hz = null; S.laneSg = 0; if (!arr && !(carry && o.seamless)) setMode('intro', 0.9); fsReset(); if (carry) { restoreKeep(carry); } else groupBegin();
    emit('fightStart', { ei: S.ei, who: actEi(), retry: !won, arrive: carry && o.seamless ? 'step' : arr, restart, look: carry ? carry.look : S.duoLook }); windBegin();
  }
  S.next = () => { if (!S.fightOver) return; S.gateAsked = false; nextFight(); };
  // 開発者モード（js/dev.js、docs/78 §45）：無敵（体力ほぼ無限）と、相手を即倒す。通常の遊びでは触られない
  function placeBack() { const pa = FT[S.ei] && FT[S.ei].path; if (pa && pa.zE !== undefined && pa.zE < 0) { En.z = pa.zE; En.yaw = 0; S.camYaw = Math.PI; } }   // 追走の戦いから始める（負けて戻る・途中から）：相手は後ろに付いた所から
  placeBack();
  S.lane = laneOf(FT[S.ei]); if (S.lane) En.hy = S.lane.dy;   // 並走の帯から始める戦い（途中から始めた時も）
  S.dev = { god: false };
  S.devKill = () => { if (S.fightOver || S.done || ['intro', 'arrive', 'falling', 'victory', 'defeat'].includes(S.mode)) return false; if (S.mode !== 'broken') { En.B = 100; breakEnemy(); } issen(); return true; };
  S.arriving = () => S.mode === 'arrive' && En.path ? { kind: En.path.kind, u: En.path.t0 === null ? 0 : clamp((S.gt - En.path.t0) / En.path.dur, 0, 1), side: En.path.s, hold: En.path.t0 === null } : null;
  function ledgeRepick() { if (KT && S.mode === 'arrive' && En.path && En.path.t0 === null && En.path.LG) { const L2 = ledgeOf(); if (L2) { En.path.LG = L2; S.ledgeS = L2.s; if (LEDGE_MID) { const q = En.path.fn(0); En.x = q[0]; En.z = q[1]; En.hy = q[3] || 0; S.onLedge = true; S.hopDown = null; } } else startArrive('front', true); } }   /* 引き直した段へ体も移す（待ちの間、体は前の段の x・z のまま＝新しい段の高さで屋根の外に浮いた。docs/161 §17） */
  S.arriveGo = (noLead) => { ledgeRepick();   // 待っていた越屋根の入り（体の用意を待つ間に段が流れ去る）：始める時に段を引き直す。前に段が無ければ前から（高さなし）
    const w = En.path; if (S.mode === 'arrive' && w && w.t0 === null) { const ld = noLead ? 0 : Math.min(w.lead || 0, w.dur * 0.5); w.t0 = S.gt - ld; S.modeUntil = S.gt + w.dur - ld; emit('arriveGo', { kind: w.kind }); } };   // 待っていた登場（pass）を始める（main.js：次の相手の絵が GPU に載った時）
  S.advance = (sec) => { const n = Math.round(sec / H); for (let i = 0; i < n; i++) S.step(); };
  fsReset(); groupBegin(); emit('fightStart', { ei: S.ei, who: actEi(), restart: !!(o.start && o.restart) }); windBegin();   // ステージを途中の戦いから始める時（開発者モード・?duel=）は、負けて戻った時と同じ扱い：風・景色・勢いがその戦いの始めの状態になる（docs/78 §45）
  return S;
}

// ───────────────────────── bot（腕は仮定。人を測った値ではない） ─────────────────────────
const BOTS = {
  novice: { react: 0.36, sd: 0.085, aim: 0.13, wrong: 0.35, lapse: 0.14, read: 0.3, move: 0, greedStop: 0.2, cutGap: 0.42, skill: 0.35 },
  human:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, skill: 0.7 },   // skill＝解放された技を差の中で使う割合（技が解放されていない時は無関係）。環の測定用。人を測った値ではない
  pro:    { react: 0.20, sd: 0.018, aim: 0.0, wrong: 0.02, lapse: 0.01, read: 0.95, move: 0, greedStop: 0.95, cutGap: 0.25, skill: 0.5 },   // 熟達者の方針（docs/93 §4.9）：一拍を狙う（aim 0＝刃の届く瞬間に押す）。2 周目：凪の中の斬りでは凪が解けないので、待たずに差の中で斬り切る（1 周目の「浅い凪では 1 太刀だけ」は外した）
  expert: { react: 0.20, sd: 0.026, aim: 0.02, wrong: 0.02, lapse: 0.01, read: 0.95, move: 0, greedStop: 0.95, cutGap: 0.25, skill: 0.95 },
  novicev: { react: 0.36, sd: 0.085, aim: 0.13, wrong: 0.35, lapse: 0.14, read: 0.3, move: 0, greedStop: 0.2, cutGap: 0.42, skill: 0.35, cue: 1, stop: 0.2, ear: 0, rsd: 0.07, hick: 0.2 },   /* novice・human の「見える合図だけ」版（docs/161 §6） */
  expertvw: { react: 0.20, sd: 0.026, aim: 0.02, wrong: 0.02, lapse: 0.01, read: 0.95, move: 0, greedStop: 0.95, cutGap: 0.25, skill: 0.95, cue: 1, stop: 0.2, ear: 0, rsd: 0.04, hick: 0.12, kuWait: 1, prp: 0.15, fkWait: 1 },   /* 偽の崩れを覚えた上手い人（崩れの頭を見てから斬る。docs/161 §14） */
  humanvk: { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, skill: 0.7, cue: 1, stop: 0.2, ear: 0, rsd: 0.05, hick: 0.15, kuWait: 1, prp: 0.2, fkWait: 1 },   /* 句の決まり（光を待つ）を覚えた human・novice（docs/161 §8） */
  novicevk: { react: 0.36, sd: 0.085, aim: 0.13, wrong: 0.35, lapse: 0.14, read: 0.3, move: 0, greedStop: 0.2, cutGap: 0.42, skill: 0.35, cue: 1, stop: 0.2, ear: 0, rsd: 0.07, hick: 0.2, kuWait: 1, prp: 0.25, fkWait: 1 },
  humanv: { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, skill: 0.7, cue: 1, stop: 0.2, ear: 0, rsd: 0.05, hick: 0.15 },
  expertv: { react: 0.20, sd: 0.026, aim: 0.02, wrong: 0.02, lapse: 0.01, read: 0.95, move: 0, greedStop: 0.95, cutGap: 0.25, skill: 0.95, cue: 1, stop: 0.2, ear: 0, rsd: 0.04, hick: 0.12, kuWait: 1, prp: 0.15 },   /* 見える合図だけで動くやり込んだ人（docs/161 §6、統括 2026-12-14）：本当の打ちの時刻を知らない。予兆の頭の形と速さから技の決まった時刻を見積もり、溜め・偽の引き・形の変わり目は見えてから react 秒後に知る。押す stop 秒前からは取り消せない（止め合図の反応、Logan & Cowan 1984）。ear＝溜めの息の音を聞く */
  still:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3 },   // 動かない（旧作と同じ遊び方）
  mover:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 2, greedStop: 0.6, cutGap: 0.3 },   // 弾かない（位置だけで戦う）
  dodger: { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, side: 1 },   // 弾かずに避けだけで戦う人（human と同じ腕）
  mixer:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, side: 0.3, skill: 0.7 },   // 3 割を避ける人
  reader: { react: 0.36, sd: 0.085, aim: 0.13, wrong: 0.35, lapse: 0.14, read: 0.3, move: 0, greedStop: 0.2, cutGap: 0.42, see: 0.9 },   // 教えの確認：指の形を見て 1.26 秒後に同じ向きへはじく。後は novice の腕
  icon:   { react: 0.36, see: 0.9, iconOnly: 1 },   // 教えの確認：指の形が出た時だけ動く
  blind:  { blind: 0.7 },   // 教えの確認：指の形を読まず、0.7 秒ごとにでたらめな向きへはじく
  guard:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, passive: 1 },   // 弾くだけで斬らない（相手の拍＝予兆から予兆までの間を測る用。2 周目の風の効き）
  masher: { mash: 1 }, mash4: { mash: 2 },   // mash4＝0.12 秒ごとに下・上・左・右をでたらめに（監査 docs/89 の p_mash と同じ）
  runner: { run: 1 },
  // 構えている相手にも斬りかかる人（docs/78 §22）：human の腕で、間合いの内では 1 秒に poke 回の割合で隙の無い相手へ斬りかかり、受けられた後も combo の割合で続けて斬る（＝欲張る）。人を測った値ではない
  eager:  { react: 0.26, sd: 0.052, aim: 0.11, wrong: 0.12, lapse: 0.06, read: 0.65, move: 0, greedStop: 0.6, cutGap: 0.3, poke: 2.5, combo: 0.35 },
};
function makeBot(S, kind, seed) {
  const B = Object.assign({}, BOTS[kind] || BOTS.human, Q && Q.get && Q.get('botprp') && (BOTS[kind] || {}).cue ? { prp: +Q.get('botprp') } : null, Q && Q.get && Q.get('botreact') && /^expert/.test(kind) ? { react: +Q.get('botreact') } : null, Q && Q.get && Q.get('botsd') && /^expert/.test(kind) ? { sd: +Q.get('botsd') } : null), r = rng((seed || 1) * 7919 + 13), C = S.C;   /* ?botprp＝二重課題の遅れ（仮定）を替えて測る（docs/161 §13）。?botreact＝expert の反応の秒（仮定）を替えて、腕の仮定に負けが素直に従うかを測る（§15） */
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; };
  let latId = 0, lat = 0, pend = null, fkId = -1, fkSee = Infinity, rlId = -1, rlLat = 0, hzId = 0, hzAw = false, hzSee = 0, hzDid = 0;   /* 道の上の物（§15.9）：見えてから反応＋0.15 秒（見慣れない物）で知る。読めるかは read の割合 */
  let seen = 0, plan = null, nextCut = 0, mashT = 0, cT = 0, hT = 0, pokeT = 0, igT = 0; let ukId = -1, ukLat = 0, ukWait = false;
  const cueT = (a, tv) => {   /* expertv：時刻 tv までに見えた物から、打ちの届く時刻を見積もる。'pull'＝偽の引きを見た、null＝落ちが来ない（溜め）＝落ちを待つ */
    const mv = a.move, D = a.t0 + a.O + a.W, ka = mv.fixed ? 1 : a.O / (mv.O || 1);
    if (a.feinted && tv >= a.Tend - (mv.pull || 0.34)) return 'pull';
    if (a.glAt != null && tv >= a.glAt) return a.T;   /* 刃の光（句・夕日の刃）：打ちの lead 秒前。見えた後は打ちの時刻が分かる */
    if (tv >= D) return mv.rush ? a.T : D + a.S;   /* 落ち（振り下ろし・放ち・跳びの頭）が見えた後は本当の時刻。突進は迫る体の距離で届く時刻が見える */
    let Dp = a.t0 + (mv.O + mv.W) * ka + (B.ear && a.held && !a.ohold ? mv.W * ka * 0.55 : 0);   /* 技の決まった時刻（覚えている）。溜めの息は ear の時だけ */
    if (a.beat) Dp = a.beat - a.S;   /* 拍の区間：拍は聞こえ、見える（手拍子・太鼓） */
    if (B.kuWait && S.M && S.M.ku) return null;   /* 句の決まり（光を待つ）を覚えた人：光を見るまで押さない */
    if (mv.rush && tv < Dp) { const d = S.dirPE().d, go = d + 3.2, want = clamp((d - mv.reach) / go, 0, 1); let u = 0; while (u < 1 && smooth(u) < want) u += 0.01; return Dp + u * (a.S + 0.12); }   /* 突進：走り出しは決まった時刻、届く時刻は見えている距離から（engine の lunge と同じ式） */
    return tv >= Dp ? null : Dp + a.S; };
  const KZ = B.kz !== undefined ? B.kz : (B.react ? 0.7 : 0), IG = B.ig !== undefined ? B.ig : (B.react ? 0.5 : 0);   // 居合（docs/118）：崩し切りを選ぶ割合（弾く代わりに）・居合切りを出す頻度（1 秒あたり）。技が開いている時だけ使う（開いていなければ乱数も引かない＝前と同じ）
  return () => {
    if (S.done || S.fightOver) { S.setStick(0, 0); return; }
    const gt = S.gt, f = S.dirPE(), a = S.action && !S.action.resolved ? S.action : S.act2 && !S.act2.resolved ? S.act2 : S.action;   /* 同時に 2 人：番の打ちが無ければ待ち手の打ち */
    { const Hz = S.hz; if (Hz && Hz.id !== hzId) { hzId = Hz.id; hzAw = r() < (B.read || 0.5); hzSee = Hz.cue + (B.react || 0.3) + 0.15 + gauss() * (B.rsd || 0.04); hzDid = 0; }
      if (Hz && gt >= hzSee && gt >= S.lockUntil) {
        if (Hz.type === 'fall' && !Hz.done && hzAw && !hzDid && S.p.x * Hz.r > (S.hzBand != null ? S.hzBand : -0.6) && gt >= Hz.tF - 0.15 + gauss() * (B.sd || 0.03)) { hzDid = 1; S.flick(Hz.r > 0 ? 'L' : 'R'); return; }   /* 倒れる瞬間に躱す（跳び越す）。時刻の揺れは打ちを弾く時と同じ sd */
        if (Hz.type === 'side' && hzAw && gt < Hz.tEnd) { const inB = S.p.x * Hz.s > (S.hzT ? S.hzT.side.x0 : 0.5) - 0.3; if (inB) { hzDid = 2; S.setStick(-Hz.s * (Math.cos(S.camYaw || 0) >= 0 ? 1 : -1), 0); return; } else if (hzDid === 2) { hzDid = 1; S.setStick(0, 0); } }   /* 荷車の列：読めた人は、列が着く前から空いた側へ寄っておく（横へ滑る） */
        if (Hz.type === 'barrel' && !Hz.done && !hzDid && gt >= Hz.tB - 0.3) { hzDid = 1; if (hzAw) S.flick('U'); else if (r() < 0.5) S.touch(); return; }   /* 樽：読めた人は斬る。読めない人は半分が癖で受ける */
      } }
    if (B.mash === 2) { if (S.rt >= mashT) { mashT = S.rt + 0.12; const d = 'DULR'[Math.floor(r() * 4)]; if (d === 'D') S.touch(); else S.flick(d); } return; }
    if (B.mash) { if (S.rt >= mashT) { mashT = S.rt + 0.2; if (r() < 0.5) S.touch(); else S.flick('U'); } return; }
    if (B.run) { S.setStick(Math.sin(S.rt * 0.7) * 0.5, -1); if (S.hold) S.touch(); return; }
    if (B.blind) { if (S.rt >= mashT) { mashT = S.rt + B.blind; const d = 'DULR'[Math.floor(r() * 4)]; if (d === 'D') S.touch(); else S.flick(d); } return; }   // 指の形を読まない人：一定の間で、向きをでたらめにはじく
    if (S.hold) { hT += 1 / 120; if (hT > B.react + (B.see || 0.5)) { hT = 0; if (S.hold.kind === 'parry') S.touch(); else S.flick(S.hold.kind === 'mawari' ? 'R' : 'U'); } return; }   // 指の形を見て、同じ向きへはじく（見てから動くまで react＋see 秒）
    hT = 0; if (B.iconOnly) return;   // 指の形が出た時だけ動く人（何も教わっていない）
    if (S.mode === 'broken' && !(S.act2 && !S.act2.resolved)) { if (gt > S.modeStart + B.react) S.flick('U'); return; }
    let sx = 0, sy = 0;
    // 守り：予兆を見て、答えと時刻を決める
    if (B.cue && a && a.id !== latId) { latId = a.id; lat = Math.max(0.1, B.react + gauss() * (B.rsd || 0) + (a.henka ? B.hick || 0 : 0) + (a.pair ? (B.hick || 0) + (S.pa && S.gt - S.pa.t0 < 0.4 ? B.prp || 0 : 0) : 0)); }   /* 同時に 2 人：番と待ち手のどちらか（選び hick）、番を斬っている最中なら二重課題の遅れ prp（心理的不応期、Pashler 1994） */   /* 見てから知るまで：反応のばらつき（rsd）、変化を見た時は「替わったか」の選び（hick、Hick 1952）を足す */
    if (B.cue && pend && !pend.done && gt >= pend.at) { pend.done = true; S.touch(); }
    if (B.cue && plan && plan.cm && !plan.done && (!a || plan.id !== a.id) && gt >= plan.at && (plan.ans === 'tap' || plan.ans === 'kz')) { plan.done = true; S.touch(); }   /* 取り消せなくなった前の構え（変化で技が替わっても押してしまう） */
    if (a && !a.resolved && a.id !== seen && gt >= a.t0 + (B.cue ? lat : Math.min(B.react, (a.T - a.t0) * 0.6))) {
      if (B.cue && plan && plan.cm && !plan.done && (plan.ans === 'tap' || plan.ans === 'kz')) pend = plan;
      seen = a.id; const mv = a.move; let ans = 'tap';
      if (B.move === 2) ans = mv.shape === 'line' ? 'strafe' : 'back';
      else if (B.side && r() < B.side) ans = 'side';
      else if (mv.evade && B.read && (B.cue || r() < B.read)) ans = 'side';   // 突進は躱す（読めた人だけ。docs/89 A-3）   // 避けを混ぜる人（弾き以外の選択肢の見返りを測る用）
      if (B.move === 2 && r() < B.wrong) ans = ans === 'back' ? 'strafe' : 'back';   // 形の読み違い
      if (r() < B.lapse) ans = 'none';   // 見落とし
      if (ans === 'tap' && S.skills.kuzushi && KZ > 0 && r() < KZ) ans = 'kz';   // 崩し切り：弾く時刻に、居合から下へ
      const n = gauss() * B.sd * (mv.arrow ? 1 + a.S : 1), T = (a.held || a.mkLate) && r() > B.read ? a.T0 : a.T;   // 矢：飛ぶ時間を目で測る分だけ、押す時刻のばらつきが飛ぶ時間に比例して増える（仮定。docs/78 §62.6）   // 溜めを読めなければ、溜めの無い時刻で押す
      plan = { id: a.id, ans, at: ans === 'tap' || ans === 'kz' ? T - B.aim + n : ans === 'side' ? T - 0.1 + n : ans === 'back' ? T - a.S - 0.1 + n : a.t0, done: false, side: (S.p.x > 0 ? -1 : 1) * (r() < 0.8 ? 1 : -1), rel: (ans === 'tap' || ans === 'kz' ? -B.aim : ans === 'side' ? -0.1 : 0) + n, unread: T !== a.T };
      plan.live = !!mv.rush;
      if (B.cue) { plan.n = n; plan.live = false; }   /* expertv：時刻は下の cueT で毎コマ見積もり直す */   // 突進は体が届く時刻が走りながら決まる＝見えている距離で合わせ直す（人も迫る体を見て押す）
    }
    if (B.cue && plan && a && plan.id === a.id && !a.resolved && !plan.done && !plan.cm && plan.ans !== 'none' && plan.ans !== 'strafe') {   /* expertv：見えた物だけで押す時刻を決め直す。押す stop 秒前に固まる */
      const tc = cueT(a, gt - lat);
      if (tc === 'pull') plan.ans = 'none';
      else plan.at = tc === null ? Infinity : Math.max(gt, tc + (plan.ans === 'side' ? -0.1 : -B.aim) + plan.n);
      if (plan.at !== Infinity && gt >= plan.at - B.stop) plan.cm = true; }
    if (!B.cue && plan && a && plan.id === a.id && a.feinted && !plan.fc && gt >= a.Tend - (a.move.pull || 0.34) + B.react * 0.8) { plan.fc = true; if (r() < Math.min(1, (B.read || 0.5) * FEINT.read)) plan.ans = 'none'; }   // 偽（docs/140）：引きを見て構えを取り消す（読めた割合だけ。読めなければ空の構え）
    if (plan && a && plan.id === a.id && !a.resolved) {
      if (plan.ans === 'strafe') { sx = plan.side; if (Math.abs(S.p.x) > C.roadW / 2 - 0.5) plan.side = S.p.x > 0 ? -1 : 1; }
      else if (!plan.done && plan.live && plan.ans !== 'none' && (plan.ans === 'tap' || plan.ans === 'side' || plan.ans === 'kz')) plan.at = (plan.unread ? a.T0 : a.T) + plan.rel;
      if (plan.ans === 'kz' && !plan.held && gt >= plan.at - 0.45) { plan.held = true; igT = 0; S.iaiHold(); }
      if (plan.ans !== 'strafe' && !plan.done && gt >= plan.at) { plan.done = true; if (plan.ans === 'none') { /* 何もしない */ } else if (plan.ans === 'tap') S.touch(); else if (plan.ans === 'side') { let sd = plan.side; if (S.hz && S.hz.type === 'side' && hzAw && S.hz.id === hzId && gt >= hzSee && gt < S.hz.tEnd) sd = -S.hz.s; S.flick(sd > 0 ? 'R' : 'L'); }   /* 型 1：読めた人は空いた側へ */ else S.flick('D'); }
    }
    // 攻め：差の中で斬る
    const threat = a && !a.resolved;
    if (S.skills.iaigiri && IG > 0) {   // 居合切り（docs/118）：構え合いの間に、居合から上へ（受けさせて隙を作る）
      if (igT) { if (threat && !(plan && plan.ans === 'kz')) { igT = 0; S.iaiRelease(); } else if (gt >= igT) { igT = 0; S.flick('U'); } }
      else if (!threat && (S.mode === 'stalk' || S.mode === 'approach') && f.d < C.reach + C.counterLunge - 0.4 && gt >= S.lockUntil && r() < IG / 120 && S.iaiHold()) igT = gt + 0.32;
    }
    if (S.uk && ukId !== S.uk.t0) { ukId = S.uk.t0; ukLat = Math.max(0.08, B.react + gauss() * (B.rsd || B.sd || 0.05)); ukWait = r() < (B.ukeRead != null ? B.ukeRead : B.react >= 0.33 ? 0.3 : B.react >= 0.24 ? 0.65 : 0.95); }   /* 受けの構え（docs/161 §18.5）：見えた時刻（入りの頭）＋反応の後に「構えを見た」になり、ukeRead の割合で斬らずに待つ。予兆の時刻は知らない */
    const ukSkip = !!(S.uk && ukWait && gt >= S.uk.t0 + ukLat);
    let fkSkip = !!(B.fkWait && FGAP.on && S.fakeN && S.mode === 'staggered' && gt < S.modeStart + B.react + 0.05);   /* 覚えた人：このステージで偽の崩れを一度見てから、崩れの頭で構えを見てから斬る */ if (S.fakeUntil > gt) { if (fkId !== S.fakeAt) { fkId = S.fakeAt; fkSee = B.cue ? S.fakeAt + Math.max(0.1, B.react * FGAP.see + gauss() * (B.rsd || 0)) : (r() < (B.read || 0) ? S.fakeAt + B.react : Infinity); } fkSkip = fkSkip || gt >= fkSee; }   /* 偽の崩れ：構えの形を見てから知る（見えた bot は斬らない。見る前の斬りは反射） */
    if (!threat && !B.passive && !fkSkip && !ukSkip && gt >= nextCut && gt >= S.lockUntil) {
      const left = S.gapLeft(), canC = gt < S.counterUntil, open = S.cuttable();
      // 技（解放済みなら）：差の中で一定の割合（B.skill）で回り斬り（左右）。遠く（風乗りの距離）なら上＝風乗りになる（S.flick の中で決まる）
      const sk = () => (B.skill && !(S.hz && S.hz.type === 'side' && hzAw && gt >= hzSee) && S.skills.mawari && S.mawariOk && S.mawariOk() && !(S.counterKind === 'mikiri' && S.gt < S.counterUntil && S.kazeOk && S.kazeOk(f)) && r() < B.skill ? (r() < 0.5 ? 'L' : 'R') : 'U');   // 見切りの後で風乗りが使える時は風乗り（上）
      if (canC && (!S.pa || S.pa.kind === 'deflect' || S.pa.kind === 'dodge' || S.pa.kind === 'back' || S.pa.kind === 'kuzushi')) { if (cT === 0) cT = gt + B.react * 0.6; if (gt >= cT) { cT = 0; S.flick(sk()); nextCut = gt + B.cutGap; } }
      else if (open && (f.d < C.reach + (f.d > C.nearR ? C.dashLunge : C.lunge) - 0.1 || (B.skill && S.kazeOk && S.kazeOk(f)))) {
        if (B.cue && rlId !== S.modeStart) { rlId = S.modeStart; rlLat = Math.max(0.1, B.react + gauss() * (B.rsd || 0)); }   /* 見える合図だけの bot：立ち直りの予兆（rallyT 秒前から）が見えてから止める（残りの秒を直に知らない。§15 (E)） */
        const rallying = S.E.greed && !S.nagi && S.mode === 'staggered' && (B.cue ? gt >= S.modeUntil - S.rallyT() + rlLat : left < S.rallyT() + 0.2);
        if (!(rallying && r() < B.greedStop)) S.flick(sk());
        nextCut = gt + B.cutGap;
      } else if (B.poke && !open && !canC && (S.mode === 'stalk' || S.mode === 'approach') && f.d < C.reach + C.lunge - 0.1 && r() < B.poke / 120) {
        S.flick('U'); nextCut = gt + B.cutGap; if (r() < B.combo) pokeT = gt + 0.3; cT = 0;
      } else cT = 0;
      if (pokeT && gt >= pokeT) { pokeT = 0; S.flick('U'); }
    }
    // 位置取り
    if (B.move && !threat) {
      const want = B.move === 2 ? 3.3 : 2.5;
      if (S.cuttable() && f.d > C.reach) sy = 1; else if (f.d > want + 0.5) sy = 1; else if (B.move === 2 && f.d < want - 0.5) sy = -1;
      if (B.move === 2 && !S.cuttable()) sx = Math.sin(S.rt * 0.9) > 0 ? 0.6 : -0.6;
    }
    S.setStick(sx, sy);
  };
}
function simulate(opt) {
  opt = opt || {}; const runs = opt.runs || 100, out = { bot: opt.bot, runs, clear: 0, flawless: 0, time: 0, losses: 0, stats: {}, per: {}, dist: { reach: 0, near: 0, mid: 0, far: 0 }, pSpeed: 0, eSpeed: 0, dMean: 0, dSd: 0, axisDeg: 0, camMaxDeg: 0, timeouts: 0 };
  let T = 0;
  for (let i = 0; i < runs; i++) {
    const S = makeSim({ seed: (opt.seed || 1) * 1000 + i, fast: true, noEase: opt.noEase, start: opt.start || 0, cfg: opt.cfg, single: opt.single, flow: opt.flow, teach: opt.teach, fights: opt.fights }), bot = makeBot(S, opt.bot || 'human', (opt.seed || 1) * 31 + i);
    let n = 0, seenEv = 0; const limit = 120 * 600, M = makeMom();
    while (!S.done && n++ < limit) { bot(); S.step(); if (S.events.length < seenEv) seenEv = Math.max(0, seenEv - 100); while (seenEv < S.events.length) M.ev(S.events[seenEv++]); M.tick(1 / 120, !S.fightOver && S.mode !== 'intro'); }
    { const q = out.mom = out.mom || { tierT: [0, 0, 0, 0, 0], ups: 0, downs: 0, top: [0, 0, 0, 0, 0] }; for (let k = 0; k < 5; k++) q.tierT[k] += M.ms.tierT[k]; q.ups += M.ms.ups; q.downs += M.ms.downs; q.top[M.ms.top]++; }
    if (!S.done) out.timeouts++;
    for (const e of (S.fights || [])) { const fid = (opt.fights || FIGHTS)[e.ei].E.id, q = out.per[fid] = out.per[fid] || { n: 0, win: 0, dur: 0 }; q.n++; if (e.won) { q.win++; q.dur += e.dur; } }
    if (S.done && S.done.won) { out.clear++; out.time += S.rt; if (!S.losses) out.flawless++; }
    out.losses += S.losses; for (const k in S.stats) out.stats[k] = (out.stats[k] || 0) + S.stats[k];
    const D = S.dist; T += D.t; out.dist.reach += D.reach; out.dist.near += D.near; out.dist.mid += D.mid; out.dist.far += D.far; out.pSpeed += D.pPath; out.eSpeed += D.ePath; out.dMean += D.dSum; out.dSd += D.d2; out.axisDeg += D.axis / DEG; out.camMaxDeg = Math.max(out.camMaxDeg, S.camStat.maxDeg); out.off35 = (out.off35 || 0) + (D.off35 || 0); out.off90 = (out.off90 || 0) + (D.off90 || 0); out.cuts = (out.cuts || 0) + (S.camCutN || 0);
  }
  out.time = out.clear ? out.time / out.clear : null; out.clear /= runs; out.flawless /= runs; out.losses /= runs;
  for (const k in out.stats) out.stats[k] = +(out.stats[k] / runs).toFixed(2);
  for (const k in out.per) { const q = out.per[k]; q.dur = q.win ? +(q.dur / q.win).toFixed(1) : null; q.win = +(q.win / q.n).toFixed(3); }
  { const q = out.mom, tt = q.tierT.reduce((a, b) => a + b, 0) || 1; q.tierT = q.tierT.map((v) => +(v / tt).toFixed(3)); q.ups = +(q.ups / runs).toFixed(2); q.downs = +(q.downs / runs).toFixed(2); q.top = q.top.map((v) => +(v / runs).toFixed(3)); }
  out.dist.reach /= T; out.dist.near /= T; out.dist.mid /= T; out.dist.far /= T; out.pSpeed /= T; out.eSpeed /= T; out.dMean /= T; out.dSd = Math.sqrt(Math.max(0, out.dSd / T - out.dMean * out.dMean)); out.axisDeg /= T; out.minutes = T / 60 / runs; out.off35 /= T; out.off90 /= T; out.cuts /= runs;
  return out;
}
// ───────────────────────── 進行（タイトル → 3戦 → 結果）と、外への橋 ─────────────────────────
const LSKEY = 'slice2.tune';
try { if (Q.has('tune')) Object.assign(CFG, JSON.parse(localStorage.getItem(LSKEY) || '{}')); } catch (e) { /* 保存が無くても遊べる */ }
Object.assign(CFG, { camBack: 5.0, camH: 2.7, camSide: 1.0, camLookY: 1.5, camFov: 56 }); for (const k of ['camBack', 'camH', 'camSide', 'camLookY', 'camFov']) DEF[k][0] = CFG[k];   // 縦画面の基準の画（docs/78 §3）：kaze（後ろ 5.2・高さ 2.2・肩越し 0.75・注視 1.6・54°）は棒の人物の値。体の厚みのある人物では主人公が相手を隠したので、高く・外へ
CFG.dmg = 1.2; DEF.dmg[0] = 1.2;   // 受ける被害 1.2 倍：模擬の human（滑らない）の負けなしの通しが 85% → 69%（目安 60〜70%。bot の腕は仮定。試遊の後に見直す）
CFG.cruise = 7;   // 街の流れ m/s（kaze 6。縦切りは 14＝並走の速さ。縦画面は引きの画なので、退き 4.6m/s でも前へ進んで見える 7 に）
// ── 戦いの並び（FIGHTS）：1 つの戦い＝1 人の相手。ステージ（stages.js）があればその 10 セット＋ボス、無ければ旧の 3 戦（?stage=0）。
//   set＝何番目のセットか、foe＝セットの中の何人目か（2 人の組は「順番に攻める」＝同時に描くのは常に 1 人。待ち手は present.js の影）、windAfter＝セットを倒した後の風の強さ。
//   kind＝人物の型（chars.js の ROLE_OF）、key＝人物の置き場の名（同じ型が続いても前の相手と別にする）、mood＝曲（'boss'）
const KIND = ['grunt', 'ranger', 'boss'], KIND_OF = { teiso: 'grunt', neko: 'ranger', mufu: 'boss', odachi: 'odachi', iai: 'iai', yumi: 'yumi', yari: 'yari', naginata: 'naginata', nito: 'nito', kodachi: 'kodachi', kusari: 'kusari', jitte: 'jitte', tessen: 'tessen', kunai: 'kunai', sao: 'sao', kai: 'kai', tobiguchi: 'tobiguchi', kakeya: 'kakeya' };   // 得物の種類は役（chars.js の ROLE_OF・rivals.js）も同じ名
const ROUNDS = [{ kind: 'grunt', theme: 'dusk', title: '定速会' }, { kind: 'ranger', theme: 'yoi', title: '猫足' }, { kind: 'boss', theme: 'night', title: '無風' }];
function classicFights() { const F = ENEMY.slice(0, 3).map((E, i) => ({ id: E.id, E, kind: KIND[i], key: KIND[i] + (i & 1), mood: KIND[i], theme: ROUNDS[i].theme, title: ROUNDS[i].title, set: i, setN: 3, foe: 0, foes: 1, firstOfSet: true, lastOfSet: true, windAfter: null })); F.checkpoints = [0]; return F; }
// 囲み（多対一。docs/100 §2・docs/01 2026-12-07）：セットの人数はゲームの seed からランダムに 1〜3（55／30／15%）。ステージの序盤 2 セットは 1 人。ボスは 1 人。
//   型（mod）が相手の動きを受け持つ戦い（拍・居合・擦れ違い・投げ刃・守りの区間・連斬）は表の人数のまま（型は 1 人を前に作ってある）。交互（duo）は囲みに置き換える（2 人以上）。
//   表より多い時の 3 人目・2 人目は、そのセットの最後の相手の写し（被害の倍率＝CURVE も同じ）に、同じステージの同じ土台の別の見た目を着せる。少ない時は表の先頭から。
//   ?mob=0 で旧（表の人数・順番に 1 人ずつ描く）、?mob=1|2|3 で人数を固定（測る用）
const KATA = { shown: false };   // katateach：このページで教えの出し直しを済ませたか
const SKOFF = (n) => { let sv = null; try { sv = JSON.parse(localStorage.getItem('kazekiri.sk.flow') || 'null'); } catch (e) { /* 模擬（node）・保存なし */ } return new RegExp('(^|[,\\s])(' + n + '|flow)([,\\s]|$)').test((Q && Q.get('sk')) || '') || !!(sv && sv[n] === 0); };
const SGX = (n) => !!(Q && Q.get('siegex') && Q.get('siegex').split(',').indexOf(n) >= 0);   // ?siegex=cap,gap,slow＝siegepace の中身を 1 つずつ切って測る用（docs/121 C-12）
const SKT = !SKOFF('tempo'), SKS = !SKOFF('siegepace'), SKJ = !SKOFF('joustwhiff'), SKK = !SKOFF('katateach'), SKM = !SKOFF('bossmix');   // 体験の層（docs/121 C-2）：tempo＝組の途中の切れ目（?sk=tempo で切る）。読み込みの時に決まる
const MOB = { p: [0.55, 0.85], fixed: 2, hp: 1.0, solo: { beat: 1, iai: 1, joust: 1, throw: 1, siege: 1, renzan: 1 }, rare: /^(banta|maneki|matoi|muku|mufu5|wakashu|deshi|enji|plain)$/ };
MOB.hp = Q && Q.has('mobhp') ? +Q.get('mobhp') : MOB.hp;   // 確かめ用：?mobhp=0 で体力を割らない（前の形）。
//   MOB.hp（セット全体の崩しの量＝一対一の何倍）：統括の決定は 1.5（docs/01 2026-12-07 の 5）。模擬（tools/mob_bot.js、各 400 回、同じセットを人数ごとに比べる）で 1.5 は「セットの負け」が一対一の 1.16〜1.56 倍（S1・S2・S4・S5 で 1.3 を越える）、
//   1.2 でも S2 が 1.30〜1.36 倍。1.0 で 0.43〜1.25 倍に入った。人数ごとに足される一定の間（崩れ 2.3 秒・とどめ・前へ出る 0.9 秒・交代 1.2 秒）が長さと負けを足すため。長さは 1.0 でも 2 人 1.2〜1.6 倍・3 人 1.6〜2.0 倍（docs/78 §58）
MOB.dflt = 'rand';   // 既定は入（docs/01 2026-12-07 の 6、docs/78 §58）：ランダム 1〜3。?mob=0 で切（旧の順番）、?mob=1|2|3 で人数を固定
const mobMode = () => { const v = Q && Q.get('mob'); return v === null || v === undefined || v === '' ? MOB.dflt : v; };
const pairSetOf = (n, si) => !!(PAIR.on && PAIR.stg.includes(n) && KT && KT.PLACE && KT.PLACE[n] && KT.PLACE[n][si] && KT.PLACE[n][si].pair);   // 重ねの組（docs/161 §13.9、統括 2026-12-14）：その組では必ず重ねる。他の組は重ねない（?pairp で測る時だけばらまく）
function composeSets(def, seed, mode, si0) {   // si0：組の番号のずらし（置き換えた組だけを別に組む時。docs/140 §12）
  const sets = def.sets.map((st) => Object.assign({}, st, { foes: st.foes.slice() }));
  const lite = (st) => { if (st.lite && !SKOFF('katalen')) { st.foes.length = Math.min(st.foes.length, st.lite.max || st.foes.length); if (st.lite.ward) st.foes[0] = Object.assign({}, st.foes[0], { ov: Object.assign({}, st.foes[0].ov, { ward: st.lite.ward }) }); st.mob = st.foes.length > 1 ? 1 : 0; } };   // 体験の層 katalen（docs/121 C-14）：型の組を 1 人に・守りを軽く。乱数は前と同じだけ引いてから切る（後の組の人数の並びを変えない）
  if (mode === '0' || def.ring) { sets.forEach(lite); return sets; }
  const r = rng(((seed >>> 0) || 1) * 2654435761 + (def.n || 1) * 97), pool = {};
  for (const st of def.sets) for (const fo of st.foes) if (fo.look && !MOB.rare.test(fo.look)) (pool[fo.b] = pool[fo.b] || []).includes(fo.look) || pool[fo.b].push(fo.look);
  sets.forEach((st, si) => { const u = r(), f0 = st.foes[0], mt = f0 && f0.mod && f0.mod.type;
    if ((mt && MOB.solo[mt]) || (f0 && f0.b === 'iai') || st.solo) return;   // st.solo：型の承（新しい得物を単体で見せる。docs/140 §6.1） if (f0 && f0.path && f0.path.zE !== undefined && f0.path.zE < 0) return;   // 追走（後ろに付く）も 1 人の型
    let k = mode === '1' || mode === '2' || mode === '3' ? +mode : u < MOB.p[0] ? 1 : u < MOB.p[1] ? 2 : 3;
    const pk = pairSetOf(def.n, si + (si0 || 0));   /* 重ねの組は番と待ち手の 2 人（群れを 1 人減らす＝下限をその組の中で守る）。人数の乱数は前と同じだけ引いてから切る（後の組の顔ぶれを動かさない） */
    if (si + (si0 || 0) < MOB.fixed) k = 1; if (mt === 'duo') k = Math.max(2, k); if (st.min) k = Math.max(st.min, k);   // min：組で意味を持つセット（弓と斬り手。docs/78 §62）
    const src = st.foes.map((fo) => (fo.mod && fo.mod.type === 'duo' ? Object.assign({}, fo, { mod: null }) : fo)), out = src.slice(0, k), melee = src.filter((fo) => fo.b !== 'yumi');
    for (let j = out.length; j < k; j++) { const b = melee.length ? melee[melee.length - 1] : src[src.length - 1], used = out.map((x) => x.look), cand = (pool[b.b] || []).filter((l) => !used.includes(l)), look = cand.length ? cand[Math.floor(r() * cand.length)] : b.look;
      const kt = b.kata && b.kata.length > 1 ? [b.kata[j % b.kata.length], b.kata[(j + 1) % b.kata.length]] : b.kata;   // 囲みの 2 人目・3 人目は 1 人目と違う型の組（docs/140 §6.1。同じ型の色違いを並べない）
      out.push(Object.assign({}, b, { ov: Object.assign({}, b.ov), look, arrive: 'front', path: b.path || null, side: -(out[out.length - 1].side || 1), mob: 1, kata: kt })); }
    if (pk) { if (out.length > 2) out.length = 2; else if (out.length < 2 && src.length) out.push(Object.assign({}, src[src.length - 1], { arrive: 'front', mob: 1, side: -(out[0].side || 1) })); }
    st.foes = out; st.mob = out.length > 1 ? 1 : 0; lite(st); });
  return sets;
}
function stageFights(def, opt) {
  opt = opt || {}; const mode = opt.mob || mobMode(), seed = opt.seed || 1;
  const def0 = def; def = placeSets(def); const out = [], sets = composeSets(def0, seed, mode);   // 組み方は置き換える前の表で決める（置き換えた組が乱数の並びを動かさない＝他の組の人数は ?moves=0 と同じ）
  if (def !== def0) def.sets.forEach((st, si) => { if (st.pt) sets[si].foes = sets[si].foes.map((fo) => { const j = def0.sets[si].foes.indexOf(fo); return j >= 0 ? st.foes[j] : fo; }); });   // patch：組み方（人数）は元のまま、指した相手だけを差し替える
  if (def !== def0) def.sets.forEach((st, si) => { if (st.eb) sets[si] = composeSets(Object.assign({}, def, { sets: [st] }), (seed >>> 0) * 31 + si + 1, mode, si)[0]; });   // 置き換えた組は自分の乱数で組む
  const PLb0 = KT && !def.ring && !def.dojo && !def.end && KT.PLACE[def.n] && KT.PLACE[def.n].boss, PLb = PLb0 && Q && Q.get && Q.get('ku') === '0' && PLb0.mod3 ? (({ mod3, ...r0 }) => Object.assign(r0, { ov: (({ phases, ...o0 }) => o0)(PLb0.ov || {}) }))(PLb0) : PLb0;   /* ?ku=0：主の第三形（受け切りの句、docs/161 §8）を外す */ sets.push({ foes: [PLb ? Object.assign({}, def.boss, PLb, { ov: Object.assign({}, def.boss.ov || {}, PLb.ov || {}) }) : def.boss], boss: true });   /* 主の上書き（docs/140 §20：S7 の鈴の頭） */ const W = def.wind || { start: 0, perSet: 0.08, boss: 1 }, cps = []; out.checkpoints = [0];
  sets.forEach((st, si) => { if ((def.restart || [0]).includes(si)) cps.push(out.length);
    st.foes.forEach((fo, fi) => { const base = ENEMY.find((e) => e.id === fo.b) || ENEMY[0], i = out.length, kind = KIND_OF[base.id] || 'grunt', qn = fo.q || (def.q && def.q[si] && def.q[si][fi]) || '', E = Object.assign({}, base, fo.ov || {}, ...qn.split('+').map((k) => (QUIRK[k] && QUIRK[k].ov) || {}));   // 問い（QUIRK）の間合い・技の表は、表の上書きの上に重ねる（被害・予兆の倍は表のまま）
      if (fo.kata) kataE(E, fo.kata, fo.kataAdd);
      if (HARD.on && !def.ring && !def.dojo && !def.end && HARD.ph[def.n] !== undefined) { const h = HARD.ph[def.n]; E.hardT = HARD.tempo[h]; E.tempo *= E.hardT; E.pause = E.pause.map((v) => v * HARD.pause[h]); if (HARD.henka[h] > 0 && !(E.henka && E.henka.p)) E.henka = Object.assign({}, E.henka || {}, { p: HARD.henka[h] }); E.ichi = HARD.ichi[h]; if (HARD.io[h] > 0 && ((seed >>> 0) * 7 + i * 13) % 100 < HARD.io[h] * 100) E.ichiOnly = 1; if (HARD.greed[h]) E.greed = true; E.gapK = HARD.gapk[h]; }   /* 高難易度（docs/161 §15） */
      if (fo.sc) { const c = fo.sc; E.tempo *= c.tempo || 1; if (c.pause) E.pause = E.pause.map((v) => v * c.pause); E.dmg *= c.dmg || 1; E.away = Math.min(0.95, E.away + (c.away || 0)); E.hop += c.hop || 0; }   // 環：層ごとの倍率（stages.js の ringFoe）
      const last = fi === st.foes.length - 1; if (st.mob && mode !== '0' && st.foes.length > 1 && MOB.hp > 0) E.mobK = st.foes.length / MOB.hp * (st.hpK || 1);   /* hpK：組ごとの崩れやすさの倍（大きいほど早く崩れる。受け渡しの初出の組を短くする、docs/140 §13） */   // 囲みの体力（docs/01 2026-12-07 の 5）：セット全体で一対一の MOB.hp 倍
      out.push({ id: base.id, E, kind, key: kind + (i % 6), mood: fo.mood || kind, theme: 'dusk', title: E.name, set: si, setN: sets.length, foe: fi, foes: st.foes.length, firstOfSet: fi === 0, lastOfSet: last, boss: !!st.boss,
        arrive: i === 0 ? null : (fo.arrive || 'front'), path: fo.path || null, perch: base.yumi ? (def.perch || null) : null, side: fo.side || 0, mod: fo.mod || null, mod2: fo.mod2 || null, mod3: fo.mod3 || null, kuh: fo.kuh || null, q: qn, team: st.team || null, pairSet: pairSetOf(def.n, si), tfirst: !!st.first, kata: fo.kata || null, lane: fo.lane || null, remount: fo.remount || null, entry: fo.entry || null, mob: !!st.mob && mode !== '0', zako: !!def.ring && !st.boss, look: fo.look || null, stg: def.n || 0, press: def.ring || def.dojo || st.boss || (def.n || 0) < 3 ? 1 : (SKT && fi > 0 && st.mob && mode !== '0' ? 0.6 : 1),   /* 構えの間（ARRIVE.intro）の倍（ステージ 3 から。1・2 は novice の勝率が 1〜2 ポイント下がったので掛けない＝C-3）：囲みの 2 人目から（もう画に居て前へ出るだけ）0.6。docs/121 C-2（最後の組をさらに詰める press は C-10 で外した） */ rest: fi === 0 && i > 0 ? (st.rest || (st.boss ? def.bossRest || 0 : 0)) : 0, restLook: fi === 0 && i > 0 ? (st.restLook || null) : null, windAfter: last ? (st.boss ? W.boss : Math.min(W.boss, W.start + W.perSet * (si + 1))) : null,
        windLv: Math.min(W.boss, W.start + W.perSet * si), windDir: st.wind && st.wind.dir !== undefined ? st.wind.dir : (def.windDir ? def.windDir[si] || 0 : 0), windGust: st.wind && st.wind.gust !== undefined ? !!st.wind.gust : null }); }); });
  out.checkpoints = cps.length ? cps : [0]; return out;
}
const MOB_SEED = +(Q && Q.get('seed') || 0) || ((Date.now() % 100000) + 1);   // 囲みの人数の seed（ゲームの seed。?seed で再現。負けて戻っても同じ組のまま＝同じ問いをやり直せる）
const SG = R.stages && R.stages.current ? R.stages : null, FIGHTS = SG ? stageFights(SG.current, { seed: MOB_SEED }) : classicFights();
Cm.CFG = { rounds: FIGHTS, flow: {}, K: CFG, DEF, MOVES, PA, ENEMY, BRK, MOM, EASE, ARRIVE, QUIRK, MAW, NAGI, WIND, stage: SG ? SG.current : null };   // rounds は main.js が読む（kind・key・theme・title）
Cm.stageFights = stageFights; Cm.MOB = MOB; Cm.mobSeed = MOB_SEED; Cm.classicFights = classicFights; Cm.FIGHTS = FIGHTS;
if (R.cfg && !R.cfg.tierSpeed) R.cfg.tierSpeed = MOM.speed.slice();   // 段ごとの世界の流れの倍率（audio.js の風の音もこれを読む）
const RUNHOLD = 1.2;   // 途中で出た挑戦の続き：構え合いに入ってから打たない秒（統括 2026-12-13、QA Q11）
const RV_ON = !(Q && Q.get('rv') === '0');   // 命 ＋1 の待ちと触れる起き上がり（RV、docs/149）。?rv=0 で前の作り（止まらずに 1.2 秒で起きる）
const L = { S: null, bot: null, botKind: '', mode: 'off', acc: 0, ev: 0, plays: 0, paused: false, seed: 0, deaths: 0, t0: 0, perfects: 0, dtG: 0 };
const isF = (o, k) => !!o && typeof o[k] === 'function';
const sfx = (n, o) => { if (isF(R.audio, 'sfx')) try { R.audio.sfx(n, o || {}); } catch (e) { /* 無音でも遊べる */ } };
const ui = (m, a, b) => { if (isF(R.ui, m)) try { return R.ui[m](a, b); } catch (e) { console.error('[combat] ui.' + m, e); } };
const bus = (e, d) => R.bus.emit(e, d);
function gate(won) {
  const S = L.S;
  if (won && S.ei < FIGHTS.length - 1) { bus('duel:clear', { n: S.ei }); L.mode = 'wipe'; if (isF(R.ui, 'wipe')) R.ui.wipe('duel', () => { if (L.S === S) { L.mode = 'fight'; S.next(); } }); else { L.mode = 'fight'; S.next(); } return; }
  const d = { win: won, duel: S.ei, duels: FIGHTS.length, perfects: L.perfects, time: S.rt - L.t0, deaths: S.losses, plays: L.plays + (won ? 1 : 0) };   // 数は外（検査・記録）へ渡すだけ。画面には出さない
  if (won) { L.plays++; L.mode = 'clear'; R.state.phase = 'clear'; bus('duel:clear', { n: S.ei }); bus('stage:clear', d);
    if (SG) { d.stage = SG.n; d.restarts = S.restarts || 0; d.unlock = SG.noteClear(SG.n, S.rt); d.ring = !!SG.ring; }   // ステージクリアの保存（stages.js）。リザルトの演出（main.js）の後、onNext で次のステージ（無ければタイトル）へ
    ui('result', d, { onRetry: () => Cm.start(), onNext: () => { if (SG && isF(SG, 'advance')) SG.advance(d); else Cm.toTitle(); } }); }
  else { L.mode = 'over'; R.state.phase = 'over'; bus('gameover', d); }   // 負け：言葉は出さない。暗転と「触れて、すぐもう一度」は、倒れた瞬間（'defeat'）から ui.js が受けている（下の retry）
}
function newSim(start) {
  L.seed = +(Q.get('seed') || 0) || ((Date.now() % 100000) + 1);
  const S = makeSim({ rvWait: RV_ON && !(SG && SG.dojo), fights: FIGHTS, restart: !!SG, heal: !!(SG && SG.rlHeal && !SG.ring), skills: SG && SG.skills ? SG.skills() : {}, skillTeach: SG && SG.toTeach && !L.botKind ? SG.toTeach() : null, seed: L.seed, dojo: !!(SG && SG.dojo), teach: !(SG && SG.dojo) && !Q.has('noteach') && !start && L.plays === 0 && !(SG && SG.ring) && !(SG && SG.basicTaught && SG.basicTaught()), start, gate, maxLoss: 1e9, flow: !Q.has('noflow'), seamless: !Q.has('wipe'), arriveHold: !Q.has('wipe') && !Q.has('nohold'), arrive: Q.get('arrive') || null });   // seamless：戦いの間は暗転せず地続き（?wipe で旧の暗転。?arrive=front|pass で登場の型を固定）
  L.S = S; L.ev = 0; L.acc = 0; L.t0 = 0; L.perfects = 0; L.glintId = -1;
  // 勢い：段が変わったら R.bus の 'tier'（audio.js＝曲のテンポと層、main.js＝光の状態、present.js＝光と風）。始めは鈍（0）
  { const pt = L.M ? L.M.tier : 0; L.M = makeMom((d) => { R.state.tier = d.value; bus('tier', d); if (d.up && !d.carry) { L.ovT = MOM.overT; } }); L.tierSpd = 1; L.ovT = 0; L.upT = 0; L.upW = 0; L.kzT = 0; R.state.tier = 0; R.state.mom = 0; if (pt) bus('tier', { value: 0, prev: pt, up: false, carry: true }); }
  L.bot = L.botKind ? makeBot(S, L.botKind, +(Q.get('seed') || 1)) : null;
  return S;
}
// 負けた後のやり直し（docs/78 §14.4）：倒れた 0.7 秒後から、触れたらすぐその戦いの始めへ（結果の画面を挟まない）。倒れの動きの途中でも受ける
//   ステージ：負けたら救済なしで戻る戦い（既定は最初のセット）へ。戻る先の人物が今と違えば、暗転の中で用意してから（R.stages.prepare＝main.js）
const retry = (cont) => { const S = L.S; if (!S || !S.fightOver || S.fightOver.won) return false;
  if (cont === true) { if (!Cm.canCont() || !R.cont || !R.cont.use()) return false; S.contNow = true; }   // 続きの品（docs/134）：負けた組から、すぐ（暗転の用意なし＝同じ相手）
  const tgt = S.contNow ? S.contTarget() : S.restartTarget(), go = () => { if (L.S !== S) return; L.mode = 'fight'; R.state.phase = 'intro'; S.next(); };
  if (SG && FIGHTS[tgt].key !== FIGHTS[S.ei].key && isF(SG, 'prepare')) { L.mode = 'wipe'; SG.prepare(tgt, go); } else go();
  return true; };
Cm.retry = retry;
// 続きの品が使えるか（docs/134）：ステージの遊び（修練・旧の 3 戦は除く）で、負けた直後、この挑戦でまだ使っていない。持ち数は js/cont.js
Cm.canCont = () => { const S = L.S; return !!(SG && !SG.dojo && !SG.end && S && S.fightOver && !S.fightOver.won && (!S.contUsed || !!(R.cont && R.cont.free)) && S.contTarget && S.restartTarget && S.contTarget() !== S.restartTarget()); };   // 続ける先が無料の「もう一度」と同じ所（1 組目・チェックポイントの頭の組）なら出さない（品を無駄に使わせない）
Cm.cont = () => retry(true);
Cm.rvTouch = () => { const S = L.S; return !!(S && S.rvTouch && S.rvTouch(false)); };   // 命 ＋1 の待ちで触れた（確かめの道具が使う）
Cm.lifeLeft = () => { const S = L.S; return S && S.lifeLeft ? S.lifeLeft() : 0; };   // 命 ＋1 の残り（hpbar.js の印・qa_meta が読む）
// 模擬の出来事 → 音・R.bus（絵は present.js が 'k' を読む）。**言葉は ui へ送らない**（札・技名・助言は廃止。結果は時間・光・粒・画面・カメラ・音で伝える＝docs/14）
function onEv(ev) {
  if (L.M) L.M.ev(ev);
  bus('k', ev);
  switch (ev.type) {
    case 'fightStart': { const rd = FIGHTS[ev.ei], rw = FIGHTS[ev.who === undefined ? ev.ei : ev.who] || rd; R.state.phase = 'intro'; if (isF(R.char, 'createEnemy')) R.enemy = R.char.createEnemy(rw.key); if (isF(R.world, 'setTheme')) R.world.setTheme(rd.theme);   // who＝番の相手（囲みでは一人斬った後に前へ出た待ち手）
      if (SG) { R.state.stage = SG.n; if (ev.restart) { if (R.wind) { let pk = ev.ei - 1; while (pk >= 0 && FIGHTS[pk].windAfter == null) pk--; const w0 = pk >= 0 ? FIGHTS[pk].windAfter : null;   /* 2 人目に戻る時（開発者モードの開始位置）も、直前のセットの後の風へ */ if (w0 != null && R.wind.set) R.wind.set(w0, { instant: true }); else R.wind.reset(); } } if (rd.firstOfSet) SG.noteReach(SG.n, rd.set + 1); if (SG.ring && R.wind) R.wind.set(1, { instant: ev.restart || ev.ei === 0 }); }   // 負けて戻ったら風も始めの値へ（環は風 1 のまま）（景色は最初の凪から）
      bus('duel:start', { kind: rw.mood || rw.kind, name: rw.title, n: ev.ei, side: 1, title: rw.title, retry: !!ev.retry, restart: !!ev.restart, set: rd.set, foe: rw.foe, look: ev.look || rw.look || null, arrive: ev.arrive || '', foes: rd.foes, mob: !!rd.mob }); break; }
    // 囲み（docs/100 §2）：番の交代。新しい番の相手を本体に（main.js の createEnemy）、短い踏み込みの音。カメラの担当は 'enemy:turn' を拾える（to＝新しい番の戦いの番号、side＝主人公から見た左右、ei＝誰か）
    case 'turn': { const rw = FIGHTS[ev.to]; if (rw && isF(R.char, 'createEnemy')) R.enemy = R.char.createEnemy(rw.key); sfx('land', { gain: 0.9 }); bus('enemy:turn', { from: ev.from, to: ev.to, side: ev.side, look: ev.look, set: rw ? rw.set : 0, vis: ev.vis }); break; }
    case 'group': bus('enemy:group', { set: ev.set, n: ev.n, who: ev.who }); break;   // 囲みが始まった（n 人）
    case 'wfeint': bus('enemy:feint', { ei: ev.ei }); break;
    case 'wstep': bus('enemy:wstep', { ei: ev.ei, ph: ev.ph, dur: ev.dur }); break;   // 待ち手が持ち場を取り直す（縁 ↔ 後ろ斜め）。音は present.js（左右から板の音）   // 待ち手の出る素振り（虚）。斬りかからない
    case 'tell': bus('enemy:tell', { attack: ev.shape === 'line' ? 'thrust' : 'slash', form: ev.form, peril: null, held: !!ev.held, big: !!ev.big }); if (ev.held || ev.big) bus('enemy:charge', { kind: ev.big ? (ev.held ? 'bigHeld' : 'big') : 'held', dur: ev.dur, name: ev.name }); break;   // 'enemy:charge'：溜め・大振りの予兆の頭（docs/92 §10。カメラの息＝cam.js の担当への提案。今は誰も拾わない）   // held＝溜める技（問いの拍の癖）、big＝結の大技の頭（2 周目。見せ方・音の担当へ）
    case 'ran': bus('playerMash', { kind: 'ran' }); break;   // 乱れ（2 周目）：0.5 秒に 4 回目からの入力
    case 'mawariRead': bus('playerMash', { kind: 'mawariRead' }); break;   // 回り斬りが予兆に重なって返された
    case 'parry': case 'perfect': if (ev.type === 'perfect') L.perfects++; R.state.combo = ev.chain; bus('parry', { perfect: ev.type === 'perfect', chain: ev.chain }); break;
    case 'block': sfx('guard'); break;
    case 'ukStance': if (ev.on) sfx('uke', { gain: 0.55 }); bus('enemy:ukStance', { on: ev.on, dur: ev.dur || 0 }); break;   // 受けの構え（docs/161 §18.3）：刃を立てる音＝今ある受けの音を小さく
    case 'moko': if (ev.on) sfx('inhale', { rate: 0.72, gain: 1.0 }); bus('enemy:moko', { on: ev.on, ok: !!ev.ok, n: ev.n || 0, dur: ev.dur || 0 }); break;   // 猛攻の入り（docs/161 §18.2）：息を吸う音＝今ある溜めの息（inhale）を低く
    case 'mikiri': bus('dodge', { perfect: true }); break;
    case 'dodgeStart': bus('dodge', {}); break;
    case 'swing': sfx(ev.kind === 'counter' ? 'counter' : ev.kind === 'dash' || ev.kind === 'slash3' ? 'ollie' : ev.kind === 'mawari' ? 'mawari' : ev.kind === 'kaze' ? 'kaze' : 'slash'); break;
    case 'cut': bus('slash', { hit: true, charged: !!ev.big, label: ev.label, shallow: !!ev.ward && !ev.big }); break;   // shallow＝型の相手への技でない太刀（浅い。present.js の受けの型と同じ条件）：音は斬れたでなく鋼の擦れ（audio.js、docs/122 §9.13）
    case 'deflected': bus('slash', { hit: false, deflected: true }); sfx('blocked'); break;
    case 'eblock': bus('slash', { hit: false, blocked: true }); sfx('uke'); break;   // 受けられた：こもった打撃（弾かれた＝詰まった鉄＋スロー、と別の音）
    case 'evaded': bus('slash', { hit: false }); sfx('whoosh'); break;
    case 'whiff': bus('slash', { hit: false }); break;
    case 'hit': R.state.combo = 0; bus('playerHit', { greed: ev.greed, why: ev.why }); break;
    case 'mash': bus('playerMash', { kind: ev.kind }); break;
    case 'break': bus('break', {}); break;
    case 'issen': sfx('finisher'); bus('finisher:slash', { kill: ev.final }); break;
    case 'greed': sfx('rally'); break;
    case 'phase': bus('enemy:phase', {}); break;
    case 'victory': { bus('finisher:resume', { kill: true }); if (L.M && L.M.pend) { L.upT = 1; L.upW = 0; L.M.hold = true; }   /* SP：とどめの画（寄せ・回り込み）が明けて、主人公が画に戻った拍で段を上げる（下の Cm.update） */ const rd = FIGHTS[L.S.ei]; if (SG && rd && rd.lastOfSet) { if (R.wind && rd.windAfter != null) R.wind.set(rd.windAfter); bus('set:clear', { set: rd.set, of: rd.setN, boss: !!rd.boss, wind: rd.windAfter }); } break; }   // セットを倒した後の「間」で風を 1 段上げる（セットの途中の相手では上げない）
    case 'defeat': if (SG) SG.noteDeath(SG.n); ui('defeat', { onRetry: (SG && SG.endRetry) || retry }); break;   // エンドの区間 2 の負け：区間 1 のページへ（js/end.js）
    case 'teach': bus('teach', { kind: ev.kind }); if ((ev.kind === 'mawari' || ev.kind === 'kaze' || ev.kind === 'cut') && SG && SG.taught) SG.taught(ev.kind); break;   // 技の教え：一度出したら保存して二度と出さない
    case 'fightEnd': if (SG && SG.ring && ev.won && SG.RING && (ev.ei + 1) % SG.RING.per === 0) bus('ring:layer', { layer: (ev.ei + 1) / SG.RING.per }); break;   // 環：一つの層（5 戦）を越えた（輪が一度広がる。ui.js）
    case 'mawari': bus('skill', { name: 'mawari', side: ev.side }); break;
    case 'kazenori': bus('skill', { name: 'kazenori' }); if (SPD) L.kzT = MOM.kz.T; break;   // SP：風乗りは世界の流れも一瞬速く（板を蹴って加速した＝路面が流れる。模擬は変わらない）
    case 'teachWrong': bus('teach', { kind: ev.kind, wrong: true }); break;
    case 'teachTimeout': bus('teachTimeout', { kind: ev.kind }); break;
    // 居合（docs/118）：構え・抜き・崩し切り・居合切り。絵と手応えは iai.js・clash.js が 'k' と下の名で拾う
    case 'iai': if (ev.on) sfx('koiguchi', { gain: 0.8 }); bus('iai', { on: ev.on, why: ev.why }); break;
    case 'iaiDraw': sfx('whoosh', { gain: 0.8 }); bus('iai:draw', { kind: ev.kind, held: ev.held }); break;
    case 'kuzushi': sfx('break'); bus('skill', { name: 'kuzushi', zako: ev.zako }); break;
    case 'kuzushiMiss': bus('skill', { name: 'kuzushi', miss: ev.why }); break;
    case 'iaigiri': sfx('uke'); bus('skill', { name: 'iaigiri', cut: ev.cut }); break;
    case 'iaigiriMiss': sfx('whoosh'); bus('skill', { name: 'iaigiri', miss: true }); break;
    case 'dojoReset': bus('dojo:reset', {}); break;
    case 'touch': bus('input', { type: 'touch' }); break;
    // 遊びの型（docs/92 §6 の一覧）。音はここでは鳴らさない＝音の担当が R.bus で拾う
    case 'mod': bus(ev.on ? 'mod:on' : 'mod:off', { kind: ev.kind, from: ev.from, release: ev.release, bpm: ev.bpm, cue: ev.cue, stage: SG ? SG.n : 0, set: FIGHTS[L.S.ei] ? FIGHTS[L.S.ei].set : 0 }); break;
    case 'modBeat': bus('mod:beat', { n: ev.n, strike: ev.strike, cue: ev.cue, bpm: ev.bpm, kind: ev.kind }); break;
    case 'modCue': bus('mod:cue', { kind: ev.kind }); break;
    case 'modCount': bus('mod:count', { n: ev.n, of: ev.of }); break;
    case 'modRelease': bus('mod:release', { kind: ev.kind, from: ev.from }); break;
    case 'modFlash': bus('mod:flash', { lead: ev.lead }); break; case 'modGlint': bus('mod:glint', { lead: ev.lead }); break; case 'fakeGap': bus('fake:gap', { t: ev.t }); break; case 'pairTell': bus('pair:tell', { ei: ev.ei, name: ev.name, dur: ev.dur }); break; case 'pairGlint': bus('pair:glint', { ei: ev.ei, lead: ev.lead }); break; case 'pairParry': bus('pair:parry', { ei: ev.ei, perfect: !!ev.perfect }); break;   /* 同時に 2 人（docs/161 §10） */
    case 'modSwapOut': bus('mod:swap', { phase: 'out', to: ev.to }); break;
    case 'modSwap': bus('mod:swap', { phase: 'in', to: ev.to, look: ev.look }); break;
    case 'modRest': bus('mod:rest', { dur: ev.dur, set: ev.set, look: ev.look || null }); break;
    // 深さの層（docs/93 §7.1）：風・拍の三段・決めの格
    case 'windDir': bus('wind:dir', { dir: ev.dir, along: ev.along, level: ev.level }); break;
    case 'windGust': bus('wind:gust', { lead: ev.lead }); break;
    case 'nagi': bus('nagi', { depth: ev.depth }); break;
    case 'nagiEnd': bus('nagi:end', { why: ev.why }); break;
    case 'finish': bus('finish', { grade: ev.grade, dur: ev.dur, perfects: ev.perfects, debana: ev.debana, kind: ev.kind }); break;
    case 'strike': if (ev.name === 'nage') bus('mod:throw', { flight: MOVES.nage.S }); break;
    default: break;
  }
}
const stE = { name: '', posture: 0, kind: '', phase: 1, phases: 1, side: 1, st: '', gap: 0 }, stTell = { attack: 'slash', k: 0, dur: 0, peril: null, shape: 'arc', form: 'slash' };
function sync() {
  const st = R.state, S = L.S; if (!S) { st.enemy = null; st.tell = null; return; }
  st.duel = S.ei; st.duels = FIGHTS.length; st.set = FIGHTS[S.ei].set; st.sets = FIGHTS[S.ei].setN; st.foe = FIGHTS[S.ei].foe; st.foes = FIGHTS[S.ei].foes; st.hero.hp = 100 - S.p.P; st.hero.maxHp = 100;
  stE.name = S.E.name; stE.posture = S.e.B / 100; stE.kind = FIGHTS[S.ei].mood; stE.phase = S.phase; stE.phases = S.E.phases; stE.st = S.mode; stE.gap = S.gapLeft(); st.enemy = stE;
  const a = S.action; if (S.mode === 'attack' && a && !a.resolved) { stTell.attack = 'slash'; stTell.peril = null; stTell.form = a.form; stTell.shape = a.move.shape; stTell.dur = a.T - a.t0; stTell.k = clamp((S.gt - a.t0) / Math.max(0.01, stTell.dur), 0, 1); st.tell = stTell; st.tellGlint = a.T - S.gt < 0.175 && a.T - S.gt > 0; if (st.tellGlint && L.glintId !== a.id) { L.glintId = a.id; sfx('glint'); } } else { st.tell = null; st.tellGlint = false; }   // 着弾の 175ms 前：刃のきらりと同じ時刻に短い高い一音（旧作と同じ「いま」）
  if (L.mode === 'fight') st.phase = S.mode === 'intro' || S.mode === 'arrive' ? 'intro' : 'duel';
  st.hold = S.hold ? S.hold.kind : ''; st.stick = null;   // 教えの止めの間だけ、ui.js が指の形を出す（言葉は無い）
  st.slowOn = S.rt < S.slowUntil && S.slowScale < 0.5;
}
Cm.init = (o) => { const host = (o && o.host) || document.getElementById('game'); if (host && !Cm._bound) { Cm._bound = true; bindInput(host); } if (Q.has('bot')) L.botKind = Q.get('bot') || 'human'; };
Cm.start = (stage, from) => { if (SG) { if (R.wind) { R.wind.auto = false; R.wind.reset(); } SG.noteTry(SG.n); }   // ステージ：風は戦いの結果（セットごと）で上げる＝自動の段上げ（wind_state.js）は切る
  const S = newSim(from || 0); L.mode = 'fight'; L.paused = false; R.state.paused = false; R.time.scale = 1; L.deaths = 0; while (L.ev < S.events.length) onEv(S.events[L.ev++]); sync(); };
Cm.gotoDuel = (n) => Cm.start(1, clamp(n | 0, 0, FIGHTS.length - 1));
Cm.halt = () => { L.S = null; L.mode = 'off'; L.bot = null; R.state.phase = 'ride'; R.state.enemy = null; R.state.tell = null; R.time.scale = 1; R.speedMul = 1; };   // 戦いだけを止める（殻の道へ出ていく時。題名の画は出さない＝docs/128 §16）
Cm.toTitle = () => { if (SG && R.wind) R.wind.reset(); L.S = null; L.mode = 'off'; R.state.phase = 'title'; R.state.enemy = null; R.state.tell = null; R.time.scale = 1; R.speedMul = 1; bus('title', {}); ui('showTitle', { onStart: () => { if (isF(R.audio, 'unlock')) R.audio.unlock(); Cm.start(1); } }); };
Cm.setPaused = (on) => { on = !!on; if (L.paused === on) return; L.paused = on; R.state.paused = on; bus('pause', { on }); };
Cm.update = (dt, rdt) => {
  const S = L.S; L.dtG = 0;
  if (!S || L.paused) { R.time.scale = L.paused ? 0 : 1; return; }
  // 居合（docs/118）：指が動かないまま CFG.iaiMs 置かれたら構え。弾きのはじき（20px）はそれよりずっと早く決まるので、はじきの判定は変わらない
  if (IN.id !== null && !IN.resolved && !IN.iai && !L.bot && performance.now() - IN.t0 >= CFG.iaiMs && S.iaiHold()) { IN.iai = true; bus('input', { type: 'iai' }); }
  L.acc += Math.min(0.1, rdt); const g0 = S.gt;
  while (L.acc >= 1 / 120) { if (L.bot) L.bot(); S.step(); L.acc -= 1 / 120; }
  L.dtG = S.gt - g0;
  if (S.events.length < L.ev) L.ev = Math.max(0, L.ev - 100);   // 模擬は出来事を 400 個で 100 個捨てる。旧はここで読む位置を末尾へ飛ばし、捨てた瞬間の出来事（斬れた・弾いた）を 1 つ落としていた
  while (L.ev < S.events.length) onEv(S.events[L.ev++]);
  // 勢い → 世界の流れ：段の流速（0.6 秒でなじむ）× 段が上がった瞬間の一時の過速（1.25 倍 0.3 秒。前半は保ち、後半で戻す）。docs/62 §3
  { const M = L.M, live = L.mode === 'fight' && !S.fightOver && S.mode !== 'intro' && !S.hold; if (L.upT > 0) { L.upW += rdt; const su = R.spdUi; if (L.upW >= MOM.upAt && (L.upW >= MOM.upMax || !su || !su.ready || su.ready())) { L.upT = 0; M.flush(); } } L.kzT = Math.max(0, (L.kzT || 0) - rdt); M.tick(rdt, live);
    const ts = (R.cfg && R.cfg.tierSpeed) || MOM.speed, tv = Q.has('nomom') ? 1 : ts[M.tier] || 1; L.tierSpd += (tv - L.tierSpd) * (1 - Math.exp(-rdt * 3 / MOM.speedTau)); L.ovT = Math.max(0, L.ovT - rdt);
    R.state.mom = M.mom; R.state.tier = M.tier; R.state.tierSpd = L.tierSpd;
    { const ms = S.M && S.M.speed && S.M.guard ? S.M.speed : 1; L.modSpd = (L.modSpd || 1) + (ms - (L.modSpd || 1)) * (1 - Math.exp(-rdt * 1.8)); }   // 追走（docs/92）：坂を下る間だけ世界の流れを速く
    R.time.scale = S.scale; R.speedMul = (S.hold ? 0.3 : L.mode === 'over' ? 0.45 : 1) * L.tierSpd * L.modSpd * (L.ovT > 0 ? 1 + (MOM.over - 1) * (SPD ? Math.sin(Math.PI * (1 - L.ovT / MOM.overT)) : Math.min(1, 2 * L.ovT / MOM.overT)) : 1)   /* SP：過速は 0 から山なりに（前はその場で 1.25 倍へ跳び、0.3 秒後に新しい段の速さより下へ落ちてから戻った＝速さの段と往復。オーナー「速度超過時にぶれる」） */ * (L.kzT > 0 ? 1 + MOM.kz.k * Math.min(1, (1 - L.kzT / MOM.kz.T) / 0.25, L.kzT / MOM.kz.T / 0.75) : 1); }
  sync();
};
Cm.sim = () => L.S; Cm.live = L; Cm.makeMom = makeMom;
Cm.debug = () => ({ duel: L.S ? L.S.ei : 0, mode: L.mode, E: L.S ? { st: L.S.mode } : null });
Cm.bot = (on, kind) => { L.botKind = on ? (kind || 'human') : ''; if (L.S) L.bot = L.botKind ? makeBot(L.S, L.botKind, 1) : null; return !!L.botKind; };
Cm.input = (type, dir) => { const S = L.S; if (!S) return; if (type === 'touch') S.touch(); else if (type === 'flick') S.flick(dir); else if (type === 'stick') S.setStick(dir[0], dir[1]); };
Cm.simulate = simulate; Cm.makeSim = makeSim; Cm.makeBot = makeBot;

// ───────────────────────── 指（kaze と同じ読み取り。画面のどこでも・片手） ─────────────────────────
const IN = { id: null, x0: 0, y0: 0, t0: 0, tDown: 0, resolved: false, stickOn: false, ox: 0, oy: 0, sx: 0, sy: 0, keys: {}, flickAt: 0 };
Cm.IN = IN;
function bindInput(host) {
  const live = () => L.S && L.mode === 'fight' && !L.paused && !L.bot;
  const ptr = (ev) => { const rc = host.getBoundingClientRect(); return [ev.clientX - rc.left, ev.clientY - rc.top]; };
  host.addEventListener('pointerdown', (ev) => {
    ev.preventDefault(); if (!live() || IN.id !== null) return; const S = L.S, [x, y] = ptr(ev);
    IN.id = ev.pointerId; IN.x0 = x; IN.y0 = y; IN.t0 = performance.now(); IN.tDown = S.gt; IN.resolved = false; IN.iai = false; if (S.rv && S.rv.wait) { if (S.rvTouch(false)) IN.resolved = true; }   /* 命 ＋1 の待ち：触れた瞬間に起きる（はじきを待たない） */ if (S.hold) bus('teach', { kind: S.hold.kind, wrong: true, down: true });
    try { host.setPointerCapture(ev.pointerId); } catch (e) { /* 合成の入力では捕まえられない */ }
  });
  host.addEventListener('pointermove', (ev) => {
    if (IN.id !== ev.pointerId || !live() || IN.resolved) return; const S = L.S;
    const [x, y] = ptr(ev), dx = x - IN.x0, dy = y - IN.y0;
    if (dx * dx + dy * dy >= CFG.flickPx * CFG.flickPx) { IN.resolved = true; const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'); S.flick(dir, IN.iai ? S.gt : IN.tDown); bus('input', { type: 'flick', dir }); }   // 向きは指が 20px 動いた瞬間に決める。時刻は指が触れた瞬間（旧作と同じ＝はじきの長さの個人差が時刻に入らない）
  });
  const release = (ev) => { if (IN.id !== ev.pointerId) return; IN.id = null; if (IN.iai) { IN.iai = false; if (L.S && !IN.resolved) L.S.iaiRelease(); } };   // 居合の構えのまま指を離した＝構えを解く（何も起きない）
  host.addEventListener('pointerup', release); host.addEventListener('pointercancel', release);
  // 指の離れが届かないまま（iOS：システムの縁スワイプ・通知・アプリ切り替え）だと、次の触れが「指が乗ったまま」と見なされ入力が死ぬ。裏へ回る・窓を離れる時に離す
  const drop = () => { IN.id = null; IN.resolved = false; if (IN.iai) { IN.iai = false; if (L.S) L.S.iaiRelease(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); }); window.addEventListener('blur', drop); window.addEventListener('pagehide', drop);
  const keyStick = () => { if (!live()) return; const K = IN.keys; let x = (K.d ? 1 : 0) - (K.a ? 1 : 0), y = (K.w ? 1 : 0) - (K.s ? 1 : 0); const l = Math.hypot(x, y) || 1; L.S.setStick(x / l, y / l); };
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return; const k = ev.key;
    if (k === 'Escape' || k === 'p') { if (L.S) { Cm.setPaused(!L.paused); if (L.paused) ui('pause', { onResume: () => Cm.setPaused(false) }); } return; }
    if (!live()) return;
    const fl = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[k];
    if (fl) { ev.preventDefault(); L.S.flick(fl); bus('input', { type: 'flick', dir: fl }); if (IN.keyIai) IN.keyIai = false; }
    if (k === ' ' && !IN.keyIai) { ev.preventDefault(); if (L.S.iaiHold()) { IN.keyIai = true; bus('input', { type: 'iai' }); } }   // 鍵盤：空白を押している間＝居合の構え（矢印で抜く）
  });
  window.addEventListener('keyup', (ev) => { if (ev.key === ' ' && IN.keyIai) { IN.keyIai = false; if (L.S) L.S.iaiRelease(); } });
}
// ───────────────────────── 調整（?tune） ─────────────────────────
if (Q.has('tune')) window.addEventListener('DOMContentLoaded', () => {
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;right:0;top:0;bottom:0;width:230px;overflow:auto;background:rgba(10,12,24,.88);color:#dfe6ff;font:11px sans-serif;padding:6px;z-index:20'; document.body.appendChild(el);
  const save = () => { const d = {}; for (const k in DEF) if (CFG[k] !== DEF[k][0]) d[k] = CFG[k]; try { localStorage.setItem(LSKEY, JSON.stringify(d)); } catch (e) { /* */ } return d; };
  let html = '<b>調整</b> <button id="tReset">初期値</button>';
  for (const k in DEF) html += `<label style="display:block;margin-top:3px">${DEF[k][4]} <span id="v_${k}">${CFG[k]}</span><input style="width:100%" type="range" id="s_${k}" min="${DEF[k][1]}" max="${DEF[k][2]}" step="${DEF[k][3]}" value="${CFG[k]}"></label>`;
  el.innerHTML = html;
  for (const k in DEF) el.querySelector('#s_' + k).addEventListener('input', (e) => { CFG[k] = +e.target.value; el.querySelector('#v_' + k).textContent = CFG[k]; save(); });
  el.querySelector('#tReset').onclick = () => { for (const k in DEF) { CFG[k] = DEF[k][0]; el.querySelector('#s_' + k).value = CFG[k]; el.querySelector('#v_' + k).textContent = CFG[k]; } save(); };
});
})();
