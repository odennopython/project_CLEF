// stages.js：ステージの進行のデータと、進行の保存（docs/78 §31、docs/86 §2.2・§2.5、docs/87 §5.1）。クラシックのスクリプト。core.js の次、audio.js の前に読む（?stage の既定を、他の物が読む前に決めるため）。
//   ・ステージ＝10 セット＋ボス。セット＝1 人か 2 人。2 人の組は「順番に攻める」＝同時に描くのは常に 1 人（2 人ぶんの絵は GPU に載せない。docs/86 §5.3）。
//     待ち手は、番の相手が倒れる前は遠景の影（present.js）として道の先に立ち、倒れたら同じ場所から入ってくる（combat.js の登場）。
//   ・敵の多様性は既存の定速会（teiso）・猫足（neko）・無風（mufu）の「パラメータ違い」と「登場の型」で作る。新しい敵・絵・モーションは作らない（他の担当）。
//   ・風の強さ（R.wind、wind_state.js）：セットを倒すごとに perSet ずつ上げる（10 セットで 0 → perSet×10）。ボスの後は boss。
//   ・保存：localStorage（読み書きが出来なくても遊べる）。クリアしたステージと、ステージごとの到達・負け・最短を残す。言葉の画面は無い。
//   ・技の解放（docs/78 §34、docs/86 §3）：ステージをクリアすると技が開く（UNLOCKS）。ステージ1＝回り斬り、ステージ2＝風乗り。解放・「教えた」の保存はここ。?skills=mawari,kazenori|all|none で確かめ用に上書き。
//   ・エンドレス「環」（docs/86 §4）：ステージ1をクリアしたらタイトルから入れる（?ring）。5 戦＝1 層、3 層ごとに「駅」（負けたらそこから）。ステージ1の敵を段々硬く・間を短く出し、技を使わないと削り切れない（E.ward。画面に数は出さない）。到達は P.ring に数だけ保存。
//   URL：?stage=1（ステージ1）／?stage=2（ステージ2：西日の通り。ステージ1をクリアすると次はこちら）／?stage=0（旧の 3 戦：定速会・猫足・無風。比べる用）／指定なし＝保存の次のステージ（今は 1 だけ）。?fresh で保存を読まない。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.progress.v1';

  // ───────────────────────── 進行の保存 ─────────────────────────
  const fresh = () => ({ v: 1, cleared: {}, st: {}, skills: {}, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
  // 保存の中身は型を確かめて作り直す（壊れた保存・手で書き換えた保存でも落ちない。数でない物は 0、印は 1 だけ。docs/78 §38）
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x), num = (x) => (typeof x === 'number' && isFinite(x) && x > 0 ? Math.min(x, 1e7) : 0), keyOk = (k) => /^[0-9]{1,3}$/.test(k), flagKeyOk = (k) => /^[a-z]{1,16}$/.test(k);
  const fill = (o) => { const r = fresh();
    if (isObj(o.cleared)) for (const k of Object.keys(o.cleared)) if (keyOk(k) && o.cleared[k]) r.cleared[k] = 1;
    if (isObj(o.st)) for (const k of Object.keys(o.st)) if (keyOk(k) && isObj(o.st[k])) { const e = o.st[k]; r.st[k] = { tries: num(e.tries), clears: num(e.clears), deaths: num(e.deaths), maxSet: Math.min(11, num(e.maxSet)), bestSec: num(e.bestSec) }; }
    for (const f of ['skills', 'shown']) if (isObj(o[f])) for (const k of Object.keys(o[f])) if (flagKeyOk(k) && o[f][k]) r[f][k] = 1;
    if (isObj(o.ring)) for (const k of Object.keys(r.ring)) r.ring[k] = num(o.ring[k]);
    r.ring.best = Math.min(r.ring.best, 30); return r; };   // 古い保存にも足す（v は 1 のまま。足した欄だけ）
  const read = () => { if (Q.has('fresh')) return fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (isObj(o) && o.v === 1 && isObj(o.cleared) && isObj(o.st)) return fill(o); } catch (e) { /* 読めなくても遊べる */ } return fresh(); };
  const P = read(); let saveOk = null;
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };
  const rec = (n) => (P.st[n] = P.st[n] || { tries: 0, clears: 0, deaths: 0, maxSet: 0, bestSec: 0 });
  const RK = () => P.ring;

  // ───────────────────────── ステージのデータ ─────────────────────────
  // 敵の書き方：{ b: 'teiso'|'neko'|'mufu'（土台＝combat.js の ENEMY）, ov: 土台への上書き（tempo＝予兆の長さ倍、pause＝滑りの間 [最小,最大]、parry＝弾き返す確率、
  //   brk＝崩れやすさ、dmg＝与える被害、delay＝拍子を外す確率、read＝かわしの読み、near・mid・far・close＝距離ごとの技）, arrive: 'front'（前に見える）|'pass'（後ろから追い抜く）,
  //   path: 登場の経路の上書き, side: 前に見える時の側（±1）, mood: 'boss'（曲） }。同じセットの 2 人目は arrive 'front'＋短い経路（待ち手が立っていた所から入る）
  const T = (ov, arrive, x) => Object.assign({ b: 'teiso', ov: ov || {}, arrive: arrive || 'front' }, x || {});
  const WAIT = { z0: 15, v0: -6, T1: 0.85, T2: 0.8, x0: 1.8 };   // 待ち手の入り：15m 先（影が立っていた所）から 3.0 → 2.35 秒で並ぶ
  const STAGE1 = {
    n: 1, id: 'nagi', title: '凪の坂',   // title は内部の呼び名（画面には出さない）
    wind: { start: 0, perSet: 0.08, boss: 1 },   // 10 セットで 0 → 0.8、ボスの後に 1（docs/87 §5.1 の段の順は uWindLvl の閾値で出る）
    restart: [0, 5, 10],   // 負けたら戻る戦い：ステージの最初／組5（中間）／組10（ボス前）の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [T({}, 'front', { look: 'plain' })] },                                                                                        // 1 教えの台本（初回だけ。combat.js の teach）
      { foes: [T({ tempo: 1.08, pause: [0.45, 0.75], dmg: 1.05 }, 'pass', { look: 'benigara' })] },                                           // 2 後ろから
      { foes: [T({ tempo: 1.02, dmg: 1.4, near: [['over'], ['kesa'], ['over'], ['kesa', 'gyakuF']] }, 'front', { side: -1, look: 'moegi' })] },  // 3 大上段を初めて多く出す
      { foes: [{ b: 'neko', ov: { tempo: 1.08, delay: 0.25, dmg: 1.05, parry: 0.1 }, arrive: 'front', side: 1, look: 'nekoS' }] },                                 // 4 少し速い
      { foes: [T({ tempo: 1.02, pause: [0.4, 0.7], dmg: 1.4 }, 'front', { side: 1, look: 'sabi' }), T({ tempo: 1.0, parry: 0.16, delay: 0.12, dmg: 1.55 }, 'front', { path: WAIT, side: 1, look: 'asagi' })] },   // 5 最初の 1 対 2（待ち手は順番を待つ）
      { foes: [{ b: 'neko', ov: { tempo: 1.02, delay: 0.35, dmg: 1.2, parry: 0.14 }, arrive: 'front', side: -1, look: 'nekoB' }] },                                  // 6
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.62], dmg: 1.55 }, 'pass', { look: 'kuri' }), T({ tempo: 0.96, parry: 0.14, delay: 0.16, dmg: 1.7 }, 'front', { path: WAIT, side: -1, look: 'shiro' })] },   // 7 2 人
      { foes: [{ b: 'neko', ov: { tempo: 1.0, delay: 0.4, dmg: 1.3, parry: 0.18 }, arrive: 'front', side: -1, look: 'plain' }] },     // 8 猫足の顔見せ（塀の上から降りてくる＝前に見える）
      { foes: [T({ tempo: 0.98, pause: [0.38, 0.62], parry: 0.14, delay: 0.16, dmg: 1.7 }, 'pass', { look: 'kaki' }), { b: 'neko', ov: { tempo: 0.98, delay: 0.4, dmg: 1.4, parry: 0.2, brk: 1.2 }, arrive: 'front', path: WAIT, side: 1, look: 'nekoB' }] },   // 9 2 人（2 人目は猫足）
      { foes: [T({ tempo: 0.9, pause: [0.34, 0.56], parry: 0.2, brk: 1.3, delay: 0.28, dmg: 1.85, near: [['kesa', 'gyakuF'], ['over'], ['kesa', 'gyakuF'], ['kesa']] }, 'front', { side: 1, look: 'enji' })] },   // 10 番太の右腕（二連が多い）
    ],
    boss: { b: 'teiso', mood: 'boss', arrive: 'pass', look: 'banta',   // 番太：第一形＝拍子木を打ってから打つ（長い予兆）、第二形＝拍子木を捨てる（予兆は短く、半拍ずらす）
      ov: { tempo: 0.98, pause: [0.34, 0.58], parry: 0.2, brk: 1.5, dmg: 1.97, delay: 0.35, phases: 2, away: 0.5, read: 0.2,
        near: [['kesa', 'gyakuF'], ['over'], ['kesa'], ['over', 'kesa']], mid: [['dash'], ['approach']], far: [['approach'], ['rush']] } },
  };
  // ステージ2「西日の通り」（アーケードの商店街 → 神社の参道、夕 → かたわれ時。docs/87 §5.2、docs/78 §33）。連雀（群れ）はまだ無い＝定速会の小柄な者（suzume）で代える。
  //   敵は猫足が主（猫足の頭＝招きのステージ）：半拍ずらす（delay）・弾き返し（parry）をステージ1より上げ、鈴の高さの違う者（nekoG・nekoM）を並べる。定速会は 2 人組の片方に混ぜる。
  const N = (ov, arrive, x) => Object.assign({ b: 'neko', ov: ov || {}, arrive: arrive || 'front' }, x || {});
  const STAGE2 = {
    n: 2, id: 'nishibi', title: '西日の通り',
    wind: { start: 0, perSet: 0.08, boss: 1 },
    restart: [0, 5, 10],   // 負けたら戻る戦い：ステージの最初／組5（中間）／組10（ボス前）の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [N({ tempo: 1.06, delay: 0.3, dmg: 1.1, parry: 0.12 }, 'front', { side: -1, look: 'nekoS' })] },                                                                                  // 1 猫足（窓の読みは細かい）
      { foes: [N({ tempo: 1.02, delay: 0.36, dmg: 1.19, parry: 0.15 }, 'pass', { look: 'nekoG' })] },                                                                                              // 2 後ろから追い抜く猫足
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.6], dmg: 1.27, parry: 0.12 }, 'front', { side: 1, look: 'suzume' }), T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.32, parry: 0.14, delay: 0.14 }, 'front', { path: WAIT, side: -1, look: 'suzume' })] },   // 3 最初の 1 対 2（小柄な定速会）
      { foes: [N({ tempo: 1.22, delay: 0.4, dmg: 1.44, parry: 0.16, brk: 1.0 }, 'front', { side: 1, look: 'deshi' })] },                                                                           // 4 溜めを伸ばす猫足（予兆が長い）
      { foes: [N({ tempo: 1.0, delay: 0.4, dmg: 1.27, parry: 0.18 }, 'front', { side: -1, look: 'nekoM' }), T({ tempo: 0.98, pause: [0.36, 0.58], dmg: 1.36, parry: 0.14, delay: 0.16 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 5 猫足＋定速会
      { foes: [T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.4, parry: 0.14, delay: 0.14 }, 'pass', { look: 'suzume' }), T({ tempo: 0.96, pause: [0.34, 0.54], dmg: 1.44, parry: 0.16, delay: 0.2 }, 'front', { path: WAIT, side: -1, look: 'sumi' })] },   // 6 定速会の 2 人
      { foes: [N({ tempo: 0.98, delay: 0.42, dmg: 1.36, parry: 0.2 }, 'front', { side: 1, look: 'nekoG' }), N({ tempo: 0.98, delay: 0.46, dmg: 1.44, parry: 0.22 }, 'front', { path: WAIT, side: -1, look: 'nekoM' })] },   // 7 猫足の 2 人（鈴の高さが違う）
      { foes: [T({ tempo: 0.96, pause: [0.34, 0.54], dmg: 1.49, parry: 0.18, delay: 0.2 }, 'pass', { look: 'kaki' }), N({ tempo: 0.96, delay: 0.46, dmg: 1.49, parry: 0.22 }, 'front', { path: WAIT, side: 1, look: 'nekoB' })] },   // 8 定速会＋猫足
      { foes: [N({ tempo: 0.96, delay: 0.46, dmg: 1.53, parry: 0.22, brk: 1.1 }, 'front', { side: -1, look: 'nekoS' }), T({ tempo: 0.94, pause: [0.32, 0.52], dmg: 1.57, parry: 0.2, delay: 0.24 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 9 猫足＋定速会
      { foes: [N({ tempo: 0.92, delay: 0.5, dmg: 1.66, parry: 0.24, brk: 1.25, read: 0.5 }, 'front', { side: 1, look: 'deshi' })] },                                                               // 10 招きの弟子（白い布を巻いた猫足）
    ],
    boss: { b: 'neko', mood: 'boss', arrive: 'pass', look: 'maneki',   // 招き：猫足の頭。第一形＝片手を上げて手招く（予兆の前に一拍）、第二形＝上げた手を途中で替える（虚）
      ov: { tempo: 0.9, delay: 0.5, parry: 0.26, brk: 1.4, dmg: 1.74, phases: 2, away: 0.6, read: 0.5, counter: 0.3 } },
  };
  // ステージ4「灯の消える街」（再開発の足場と高架・夜の雨と強風。docs/87 §5.4、docs/78 §36）。風は最初から強い（0.6〜。4 戦ぶん上がって、ボスで 1）。敵は鳶が主（桔梗紫の法被・大柄・長い予兆と遅らせ）、燕の代役（群青の猫足）、定速会の小柄な者。
  //   予兆が長く遅らせ（delay）が多い鳶を、ステージ1〜2より重く（dmg・parry 高め）。1 対 3 の組は作れない（同時に描く人物は 1 人、順番に攻める 2 人まで）ので、2 人に畳む。ボス＝纏持ち（第一形：纏を回す＝房が開き切った時が打ち、第二形：雨で房が重く、回りが遅い）。
  const STAGE4 = {
    n: 4, id: 'tomoshibi', title: '灯の消える街',
    wind: { start: 0.6, perSet: 0.04, boss: 1 },
    restart: [0, 5, 10],   // 負けたら戻る戦い：ステージの最初／組5（中間）／組10（ボス前）の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [T({ tempo: 1.12, pause: [0.5, 0.8], delay: 0.2, dmg: 1.3, parry: 0.12 }, 'front', { side: -1, look: 'tobi' })] },                                                                               // 1 鳶（長い予兆）
      { foes: [T({ tempo: 1.1, pause: [0.46, 0.76], delay: 0.28, dmg: 1.4, parry: 0.14 }, 'pass', { look: 'tobiB' })] },                                                                                      // 2 後ろから
      { foes: [T({ tempo: 1.08, pause: [0.44, 0.7], delay: 0.26, dmg: 1.45, parry: 0.14 }, 'front', { side: 1, look: 'tobi' }), N({ tempo: 0.98, delay: 0.3, dmg: 1.45, parry: 0.14 }, 'front', { path: WAIT, side: -1, look: 'tsubame' })] },   // 3 鳶＋燕
      { foes: [T({ tempo: 1.08, pause: [0.44, 0.7], delay: 0.32, dmg: 1.5, parry: 0.16 }, 'front', { side: -1, look: 'tobiC' }), N({ tempo: 1.0, delay: 0.38, dmg: 1.38, parry: 0.18 }, 'front', { path: WAIT, side: 1, look: 'nekoB' })] },   // 4 鳶＋猫足
      { foes: [T({ tempo: 1.06, pause: [0.42, 0.68], delay: 0.3, dmg: 1.55, parry: 0.16 }, 'front', { side: 1, look: 'tobiB' }), T({ tempo: 1.04, pause: [0.4, 0.64], delay: 0.34, dmg: 1.6, parry: 0.18 }, 'front', { path: WAIT, side: -1, look: 'tobi' })] },   // 5 鳶の 2 人
      { foes: [T({ tempo: 1.0, pause: [0.34, 0.56], dmg: 1.6, parry: 0.16, delay: 0.2 }, 'pass', { look: 'suzume' }), T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 1.62, parry: 0.18, delay: 0.24 }, 'front', { path: WAIT, side: -1, look: 'sumi' })] },   // 6 連雀の代役（小柄な定速会）
      { foes: [T({ tempo: 1.05, pause: [0.4, 0.64], delay: 0.3, dmg: 1.65, parry: 0.18 }, 'pass', { look: 'tobiC' }), T({ tempo: 0.96, pause: [0.34, 0.56], dmg: 1.66, parry: 0.18, delay: 0.2 }, 'front', { path: WAIT, side: 1, look: 'kaki' })] },   // 7 鳶＋定速会
      { foes: [N({ tempo: 0.96, delay: 0.42, dmg: 1.55, parry: 0.22 }, 'front', { side: 1, look: 'tsubame' }), T({ tempo: 1.04, pause: [0.4, 0.62], delay: 0.34, dmg: 1.72, parry: 0.2 }, 'front', { path: WAIT, side: -1, look: 'tobi' })] },   // 8 燕＋鳶
      { foes: [T({ tempo: 1.04, pause: [0.4, 0.62], delay: 0.34, dmg: 1.74, parry: 0.2, brk: 1.1 }, 'front', { side: -1, look: 'tobiB' }), T({ tempo: 1.02, pause: [0.38, 0.6], delay: 0.38, dmg: 1.68, parry: 0.24 }, 'front', { path: WAIT, side: 1, look: 'tobiC' })] },   // 9 鳶の 2 人
      { foes: [T({ tempo: 0.98, pause: [0.36, 0.56], delay: 0.36, dmg: 1.82, parry: 0.22, brk: 1.25, read: 0.3 }, 'front', { side: 1, look: 'wakashu' })] },                                                  // 10 小さな纏を持つ若い衆
    ],
    boss: { b: 'teiso', mood: 'boss', arrive: 'pass', look: 'matoi',   // 纏持ち：第一形＝纏を回す（房が水平に開き切った時が打ち）、第二形＝雨で房が重く、回りが遅い（溜めが長く遅らせが増える）
      ov: { tempo: 1.0, pause: [0.4, 0.62], parry: 0.24, brk: 1.5, dmg: 1.78, delay: 0.4, phases: 2, away: 0.5, read: 0.3,
        near: [['kesa', 'gyakuF'], ['over'], ['kesa'], ['over', 'kesa']], mid: [['dash'], ['approach']], far: [['approach'], ['rush']] } },
  };
  // ステージ3「河川敷と鉄橋」（宵〜一番星。docs/87 §5.3、docs/78 §35）。敵は定速会と猫足の組み合わせ（河原の定速会＝灰緑、燕＝群青の猫足、猫足の鈴違い）。風は弱く始まって少しずつ（草・薄・水面が答える）。
  //   ボス椋：第一形＝定速の型、第二形＝猫足の型（combat.js のボスは 1 体なので「入れ替わり」は動きの役 muku で見せる）。ステージ2の終わりより少し軽く始め、また上がる（ステージごとに難度が一度戻る）。
  const STAGE3 = {
    n: 3, id: 'negura', title: '河川敷と鉄橋',
    wind: { start: 0.1, perSet: 0.05, boss: 0.7 },
    restart: [0, 5, 10],   // 負けたら戻る戦い：ステージの最初／組5（中間）／組10（ボス前）の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [T({ tempo: 1.04, pause: [0.4, 0.62], dmg: 1.13, parry: 0.14, delay: 0.16 }, 'front', { side: -1, look: 'kawara' })] },                                                                          // 1 河原の定速会
      { foes: [N({ tempo: 1.04, delay: 0.38, dmg: 1.18, parry: 0.16 }, 'pass', { look: 'tsubame' })] },                                                                                                        // 2 後ろから燕
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.6], dmg: 1.23, parry: 0.16, delay: 0.2 }, 'front', { side: 1, look: 'kawara' }), N({ tempo: 1.0, delay: 0.4, dmg: 1.23, parry: 0.16 }, 'front', { path: WAIT, side: -1, look: 'nekoG' })] },   // 3 定速会＋猫足
      { foes: [N({ tempo: 1.1, delay: 0.42, dmg: 1.28, parry: 0.18, brk: 1.0 }, 'front', { side: -1, look: 'tsubame' })] },                                                                                  // 4 溜めの長い燕
      { foes: [T({ tempo: 0.98, pause: [0.36, 0.58], dmg: 1.31, parry: 0.16, delay: 0.22 }, 'pass', { look: 'kawara' }), T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.32, parry: 0.18, delay: 0.24 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 5 定速会の 2 人
      { foes: [N({ tempo: 1.0, delay: 0.44, dmg: 1.35, parry: 0.2 }, 'front', { side: 1, look: 'nekoM' }), N({ tempo: 0.98, delay: 0.46, dmg: 1.37, parry: 0.2 }, 'front', { path: WAIT, side: -1, look: 'tsubame' })] },   // 6 猫足の 2 人（鈴違い・燕）
      { foes: [T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 1.38, parry: 0.18, delay: 0.26 }, 'front', { side: -1, look: 'kaki' }), N({ tempo: 0.98, delay: 0.46, dmg: 1.40, parry: 0.22 }, 'front', { path: WAIT, side: 1, look: 'nekoG' })] },   // 7 定速会＋猫足
      { foes: [N({ tempo: 0.96, delay: 0.48, dmg: 1.42, parry: 0.22, brk: 1.1 }, 'pass', { look: 'nekoM' }), T({ tempo: 0.96, pause: [0.32, 0.52], dmg: 1.44, parry: 0.2, delay: 0.28 }, 'front', { path: WAIT, side: -1, look: 'kawara' })] },   // 8 猫足＋定速会
      { foes: [T({ tempo: 0.94, pause: [0.32, 0.5], dmg: 1.45, parry: 0.2, delay: 0.3, brk: 1.1 }, 'front', { side: 1, look: 'sumi' }), N({ tempo: 0.94, delay: 0.5, dmg: 1.47, parry: 0.24 }, 'front', { path: WAIT, side: -1, look: 'tsubame' })] },   // 9 定速会＋燕
      { foes: [N({ tempo: 0.92, delay: 0.5, dmg: 1.50, parry: 0.24, brk: 1.2, read: 0.45 }, 'front', { side: -1, look: 'nekoB' })] },                                                                        // 10 群れの先導（鈴の強い猫足）
    ],
    boss: { b: 'neko', mood: 'boss', arrive: 'pass', look: 'muku',   // 椋：群れのまとめ役。第一形＝定速の型（間を取る）、第二形＝猫足の型（群れが入れ替わるように速く変わる）
      ov: { tempo: 0.92, delay: 0.5, parry: 0.26, brk: 1.4, dmg: 1.54, phases: 2, away: 0.55, read: 0.5, counter: 0.3 } },
  };
  // ステージ5「防波堤と灯台」（海沿いの防波堤、深夜の嵐 → 台風の眼 → 吹き返し → 朝焼け。docs/87 §5.5、docs/78 §37）。最終ステージ＝難度は最後。
  //   敵：影（無風の連れ。無風の鏡の型を土台に第二形なし・灰色の見た目）が主、定速会と猫足の強い形、阿吽（2 人一組の強い形）。ボス＝無風：第一形＝鏡、第二形＝居合（台風の眼の中。ほぼ動かず一拍待ち、強い弾き返し）。
  //   風は強いまま（0.7 → 1.0）。セット 6（眼）は stage5.js が風と雨を一瞬止める（セットの戦いは普通に行う）。ボスを倒すと風は 0（凪）、朝が来る（stage5.js）。
  const M = (ov, arrive, x) => Object.assign({ b: 'mufu', ov: Object.assign({ phases: 1 }, ov || {}), arrive: arrive || 'front' }, x || {});   // 影：無風の土台（鏡の型）、第二形なし
  const STAGE5 = {
    n: 5, id: 'hasu', title: '防波堤と灯台',
    wind: { start: 0.7, perSet: 0.03, boss: 1 },   // 戦いの間は強い風（上限 1。min(boss, …) なので 0 にできない）。ボスを倒した後の凪（0）と朝の微風は stage5.js が書く
    restart: [0, 5, 10],   // 負けたら戻る戦い：ステージの最初／組5（中間）／組10（ボス前）の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [M({ tempo: 1.06, pause: [0.42, 0.7], read: 0.3, counter: 0.12, parry: 0.14, brk: 1.4, delay: 0.2, dmg: 1.342, away: 0.3, hop: 1.4 }, 'front', { side: -1, look: 'kage' })] },                                                                         // 1 影（鏡の型。段 1：灯台の光の帯が雨の中に見える）
      { foes: [M({ tempo: 1.04, pause: [0.4, 0.66], read: 0.32, counter: 0.14, parry: 0.16, brk: 1.4, delay: 0.24, dmg: 1.375, away: 0.3, hop: 1.4 }, 'pass', { look: 'kageB' })] },                                                                                    // 2 影（後ろから）
      { foes: [T({ tempo: 1.04, pause: [0.38, 0.62], dmg: 1.408, parry: 0.16, delay: 0.2, brk: 1.3 }, 'front', { side: 1, look: 'sumi' }), M({ tempo: 1.02, pause: [0.4, 0.64], read: 0.3, parry: 0.16, brk: 1.4, delay: 0.24, dmg: 1.408, away: 0.3, hop: 1.4 }, 'front', { path: WAIT, side: -1, look: 'kage' })] },   // 3 定速会＋影
      { foes: [N({ tempo: 0.96, delay: 0.46, dmg: 1.441, parry: 0.2, brk: 1.0 }, 'front', { side: -1, look: 'nekoG' })] },                                                                                                                                              // 4 猫足
      { foes: [M({ tempo: 1.02, pause: [0.38, 0.62], read: 0.34, parry: 0.18, brk: 1.3, delay: 0.26, dmg: 1.474, away: 0.3, hop: 1.4 }, 'front', { side: 1, look: 'kageB' }), N({ tempo: 0.96, delay: 0.46, dmg: 1.491, parry: 0.2, brk: 1.0 }, 'front', { path: WAIT, side: -1, look: 'nekoM' })] },   // 5 影＋猫足（襷が柵に並ぶ）
      { foes: [T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.524, parry: 0.2, delay: 0.24, brk: 1.2, near: [['kesa', 'gyakuF'], ['over'], ['kesa', 'gyakuF'], ['kesa']] }, 'front', { side: -1, look: 'sabi' })] },                                                  // 6 台風の眼（風と雨が一瞬止まる）：定速会の古株
      { foes: [M({ tempo: 1.0, pause: [0.36, 0.58], read: 0.38, parry: 0.2, brk: 1.3, delay: 0.28, dmg: 1.557, away: 0.3, hop: 1.4 }, 'pass', { look: 'kage' }), M({ tempo: 0.98, pause: [0.34, 0.56], read: 0.4, parry: 0.2, brk: 1.3, delay: 0.3, dmg: 1.573, away: 0.3, hop: 1.4 }, 'front', { path: WAIT, side: 1, look: 'kageB' })] },   // 7 影 2 人
      { foes: [T({ tempo: 0.96, pause: [0.32, 0.52], dmg: 1.607, parry: 0.22, delay: 0.26, brk: 1.2, near: [['kesa', 'gyakuF'], ['over', 'kesa'], ['kesa'], ['over']] }, 'front', { side: 1, look: 'agyo' }), N({ tempo: 0.94, delay: 0.5, dmg: 1.623, parry: 0.24, brk: 1.0 }, 'front', { path: WAIT, side: -1, look: 'ungyo' })] },   // 8 阿吽（一組。強い形）
      { foes: [N({ tempo: 0.94, delay: 0.5, dmg: 1.64, parry: 0.24, brk: 1.1 }, 'pass', { look: 'nekoS' }), T({ tempo: 0.94, pause: [0.32, 0.52], dmg: 1.656, parry: 0.24, delay: 0.3, brk: 1.2 }, 'front', { path: WAIT, side: 1, look: 'kaki' })] },   // 9 猫足＋定速会
      { foes: [M({ tempo: 0.96, pause: [0.32, 0.54], read: 0.42, counter: 0.2, parry: 0.24, brk: 1.4, delay: 0.32, dmg: 1.697, away: 0.3, hop: 1.4 }, 'front', { side: 1, look: 'kageB' }), M({ tempo: 0.94, pause: [0.3, 0.5], read: 0.45, counter: 0.22, parry: 0.26, brk: 1.4, delay: 0.34, dmg: 1.74, away: 0.3, hop: 1.4 }, 'front', { path: WAIT, side: -1, look: 'kage' })] },   // 10 灯台の下の影 2 人
    ],
    boss: { b: 'mufu', mood: 'boss', arrive: 'pass', look: 'mufu5',   // 無風：第一形＝鏡（ナギの型を返す）、第二形＝居合（眼の中。ほぼ動かず、一拍待ち、強い弾き返し）。lat・away・hop を小さく（動かない）、pause を長く、delay・parry を高く
      ov: { tempo: 0.94, pause: [0.4, 0.66], parry: 0.46, brk: 1.5, dmg: 1.822, delay: 0.72, phases: 2, away: 0.18, hop: 0.9, lat: [0.3, 0.6], read: 0.7, counter: 0.45 } },
  };
  const DEFS = { 1: STAGE1, 2: STAGE2, 3: STAGE3, 4: STAGE4 };
  DEFS[5] = STAGE5;   // ステージ5（docs/78 §37）。ステージ3・4と同じ表を触らないよう、別の行で足す

  // ───────────────────────── 技の解放（クリアしたステージ → 技） ─────────────────────────
  const UNLOCKS = { 1: 'mawari', 2: 'kazenori' };   // ステージ2の定義は別の担当。noteClear(2) が呼ばれれば風乗りが開く
  const SKILLS = ['mawari', 'kazenori'], TEACH_KEY = { mawari: 'mawari', kazenori: 'kaze' };   // 教えの印の名（combat.js の hold の kind）
  const skillOver = () => { const v = Q.get('skills'); if (v === null) return null; const o = {}; if (v === 'all') SKILLS.forEach((k) => { o[k] = true; }); else v.split(',').forEach((k) => { if (SKILLS.includes(k)) o[k] = true; }); return o; };

  // ───────────────────────── エンドレス「環」 ─────────────────────────
  // 1 層＝5 戦。戦いはステージ1の敵（STAGE1.sets の先頭の相手）を巡り、層の最後はボス（3 層ごと＝駅の前）か番太の右腕。層が上がるほど：予兆を少し短く（下限は 0.8 倍。弾きの窓と予兆の下限は変えない）、
  //   滑りの間を短く、被害を重く、相手の体幹の戻りを早く、退きを遠く、そして**技以外で削れる量（ward）を減らす**。ward は隠れた倍率（画面に出さない）。回り斬り・風乗りの太刀は ward を受けない。
  const RING = { per: 5, station: 3, layers: 30, pool: [0, 1, 2, 3, 5, 7, 4, 6, 9], w0: +Q.get('ringw') || 0.06 };   // w0＝1 層目の守りの倍率（技以外で削れる量）。?ringw= は測る用
  const ringFoe = (k) => {
    const L = Math.floor(k / RING.per), pos = k % RING.per, last = pos === RING.per - 1, boss = last && L % RING.station === RING.station - 1;
    const base = boss ? STAGE1.boss : last ? STAGE1.sets[9].foes[0] : STAGE1.sets[RING.pool[(k - L) % RING.pool.length]].foes[0];
    const l = Math.min(L, 12), foe = Object.assign({}, base, { arrive: pos === 0 ? 'front' : base.arrive === 'pass' || pos % 2 === 1 ? 'pass' : 'front', path: null });
    foe.ov = Object.assign({}, base.ov, { ward: Math.max(RING.w0 * 0.4, RING.w0 * (1 - 0.06 * l)), regen: 1 + 0.1 * l, stall: 18 });
    foe.sc = { tempo: Math.max(0.8, 1 - 0.02 * l), pause: Math.max(0.6, 1 - 0.04 * l), dmg: Math.min(1.5, 1 + 0.04 * l), away: 0.02 * l, hop: 0.1 * l };
    return foe;
  };
  const ringDef = () => { const sets = []; for (let k = 0; k < RING.per * RING.layers; k++) sets.push({ foes: [ringFoe(k)] }); const boss = sets.pop().foes[0], restart = [];
    for (let k = 0; k < sets.length; k += RING.per * RING.station) restart.push(k);
    return { n: 1, id: 'ring', title: '環', ring: true, wind: { start: 1, perSet: 0, boss: 1 }, restart, sets, boss }; };

  // ───────────────────────── 口 ─────────────────────────
  const S = R.stages = {
    defs: DEFS, max: 1, save: write,
    progress: P, rec, ring: false, RING,
    saved: () => saveOk,
    cleared: (n) => !!P.cleared[n],
    // 技：解放済みか（?skills で上書き）／まだ教えていない技（combat.js の skillTeach）／教えた印
    skills: () => { const o = skillOver(); if (o) return o; const r = {}; SKILLS.forEach((k) => { r[k] = !!P.skills[k]; }); return r; },
    toTeach: () => { const sk = S.skills(), r = {}; SKILLS.forEach((k) => { r[TEACH_KEY[k]] = sk[k] && !P.shown[TEACH_KEY[k]] ? 1 : 0; }); return r; },
    basicTaught: () => !!(P.shown.cut || P.cleared[1]),   // 基本の教え（弾き・斬りの指の形）は一度きり。ステージごとに読み直すので、保存で覚える（docs/78 §38）
    taught: (kind) => { if (!P.shown[kind]) { P.shown[kind] = 1; write(); } },
    // 環：ステージ1をクリアしたら開く（?ring は確かめ用にいつでも）。到達した層（P.ring.best＝負けずに越えた層の数）
    ringOpen: () => !!P.cleared[1],
    ringBest: () => P.ring.best,
    // 保存の次に遊ぶステージ（クリア済みの次。無ければ最後のステージ）
    //   定義の無い番号は飛ばす（ステージ 4 が無い間も 5 へ進める）。全部クリア済みなら 1（周回。技は残る）
    next: () => { for (let n = 1; n <= S.max; n++) if (DEFS[n] && !P.cleared[n]) return n; return 1; },
    // 出来事の記録（言葉の画面は無い。数だけ）
    noteTry: (n) => { if (S.ring) { RK().tries++; write(); return; } rec(n).tries++; write(); },
    noteReach: (n, setIdx) => { if (S.ring) { const r = RK(), done = setIdx - 1; if (done > r.fights) { r.fights = done; r.best = Math.floor(done / RING.per); write(); } return; } const r = rec(n); if (setIdx > r.maxSet) { r.maxSet = setIdx; write(); } },
    noteDeath: (n) => { if (S.ring) { RK().deaths++; write(); return; } rec(n).deaths++; write(); },
    // クリア：戻り値＝この時に初めて解放された技の名（無ければ null）。クリア演出（main.js）が光と輪を足す
    noteClear: (n, sec) => { if (S.ring) { RK().fights = RING.per * RING.layers; RK().best = RING.layers; write(); return null; }
      const r = rec(n); r.clears++; r.maxSet = 11; if (!r.bestSec || sec < r.bestSec) r.bestSec = Math.round(sec); P.cleared[n] = 1;
      const sk = UNLOCKS[n] || null, fresh1 = !!sk && !P.skills[sk]; if (sk) P.skills[sk] = 1; write(); S.lastUnlock = fresh1 ? sk : null; return S.lastUnlock; },
    // ステージクリアの後（リザルトの演出が終わった後）に進む先。次のステージが無ければタイトルへ。main.js が上書きしてもよい
    advance: null,
  };
  // 戦いの見た目（chars.js の LOOKS の名前）：duel:start の { set, foe } から引く。ボスは set＝セット数。stages に look が無ければ null（元の姿）
  S.lookOf = (d) => { const def = S.current; if (!def || !d) return null; const st = d.set < def.sets.length ? def.sets[d.set] : { foes: [def.boss] }, f = st && st.foes[d.foe]; return (f && f.look) || null; };
  S.max = Math.max(...Object.keys(DEFS).map(Number));

  // ?stage の既定：指定が無ければ保存の次のステージ。?stage=0 は旧の 3 戦。定義の無い番号も旧の 3 戦（世界の昼夜は mat.js が ?stage=1 の時だけ昼）
  // 環（?ring）：世界はステージ1のまま（?stage=1。昼の街・風の強さ 1 から）、敵と規則だけ環にする
  if (Q.has('ring') && !Q.has('stage')) { Q.set('stage', '1'); if (!Q.has('wind')) Q.set('wind', '1'); }
  if (Q.get('stage') === '4' && !Q.has('mirf')) Q.set('mirf', '24');   // ステージ4：夜の映り込みで街を描く先を 65m → 30m → 24m に（docs/78 §39）（三角形の予算。足場やシートの映りは近くだけ。main.js の MIRF が読む）
  if (Q.get('stage') === '4' && !Q.has('wind')) Q.set('wind', '0.6');   // ステージ4は風が強い所から（wind_state.js が起動時にこの値を読む）
  if (!Q.has('stage')) Q.set('stage', String(S.next()));
  const q = +Q.get('stage') || 0;
  S.n = DEFS[q] ? q : 0;
  S.ring = Q.has('ring') && S.n === 1;
  S.current = S.ring ? ringDef() : (DEFS[S.n] || null);
})();
