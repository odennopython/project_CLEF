// stages.js：ステージの進行のデータと、進行の保存（docs/78 §31、docs/86 §2.2・§2.5、docs/87 §5.1）。クラシックのスクリプト。core.js の次、audio.js の前に読む（?stage の既定を、他の物が読む前に決めるため）。
//   ・ステージ＝10 セット＋ボス。セット＝1 人か 2 人。2 人の組は「順番に攻める」＝同時に描くのは常に 1 人（2 人ぶんの絵は GPU に載せない。docs/86 §5.3）。
//     待ち手は、番の相手が倒れる前は遠景の影（present.js）として道の先に立ち、倒れたら同じ場所から入ってくる（combat.js の登場）。
//   ・敵の多様性は既存の定速会（teiso）・猫足（neko）・無風（mufu）の「パラメータ違い」と「登場の型」で作る。新しい敵・絵・モーションは作らない（他の担当）。
//   ・風の強さ（R.wind、wind_state.js）：セットを倒すごとに perSet ずつ上げる（10 セットで 0 → perSet×10）。ボスの後は boss。
//   ・保存：localStorage（読み書きが出来なくても遊べる）。クリアしたステージと、ステージごとの到達・負け・最短を残す。言葉の画面は無い。
//   URL：?stage=1（ステージ1）／?stage=0（旧の 3 戦：定速会・猫足・無風。比べる用）／指定なし＝保存の次のステージ（今は 1 だけ）。?fresh で保存を読まない。
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.progress.v1';

  // ───────────────────────── 進行の保存 ─────────────────────────
  const fresh = () => ({ v: 1, cleared: {}, st: {} });
  const read = () => { if (Q.has('fresh')) return fresh(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === 1 && o.cleared && o.st) return o; } catch (e) { /* 読めなくても遊べる */ } return fresh(); };
  const P = read(); let saveOk = null;
  const write = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };
  const rec = (n) => (P.st[n] = P.st[n] || { tries: 0, clears: 0, deaths: 0, maxSet: 0, bestSec: 0 });

  // ───────────────────────── ステージのデータ ─────────────────────────
  // 敵の書き方：{ b: 'teiso'|'neko'|'mufu'（土台＝combat.js の ENEMY）, ov: 土台への上書き（tempo＝予兆の長さ倍、pause＝滑りの間 [最小,最大]、parry＝弾き返す確率、
  //   brk＝崩れやすさ、dmg＝与える被害、delay＝拍子を外す確率、read＝かわしの読み、near・mid・far・close＝距離ごとの技）, arrive: 'front'（前に見える）|'pass'（後ろから追い抜く）,
  //   path: 登場の経路の上書き, side: 前に見える時の側（±1）, mood: 'boss'（曲） }。同じセットの 2 人目は arrive 'front'＋短い経路（待ち手が立っていた所から入る）
  const T = (ov, arrive, x) => Object.assign({ b: 'teiso', ov: ov || {}, arrive: arrive || 'front' }, x || {});
  const WAIT = { z0: 15, v0: -6, T1: 0.85, T2: 0.8, x0: 1.8 };   // 待ち手の入り：15m 先（影が立っていた所）から 3.0 → 2.35 秒で並ぶ
  const STAGE1 = {
    n: 1, id: 'nagi', title: '凪の坂',   // title は内部の呼び名（画面には出さない）
    wind: { start: 0, perSet: 0.08, boss: 1 },   // 10 セットで 0 → 0.8、ボスの後に 1（docs/87 §5.1 の段の順は uWindLvl の閾値で出る）
    restart: [0],   // 負けたら戻る戦いの番号（その戦いより前で一番近い物）。[0]＝ステージの最初のセットから（救済なし）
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
  const DEFS = { 1: STAGE1 };

  // ───────────────────────── 口 ─────────────────────────
  const S = R.stages = {
    defs: DEFS, max: 1, save: write,
    progress: P, rec,
    saved: () => saveOk,
    cleared: (n) => !!P.cleared[n],
    // 保存の次に遊ぶステージ（クリア済みの次。無ければ最後のステージ）
    next: () => { let n = 1; while (P.cleared[n] && n < S.max) n++; return n; },
    // 出来事の記録（言葉の画面は無い。数だけ）
    noteTry: (n) => { rec(n).tries++; write(); },
    noteReach: (n, setIdx) => { const r = rec(n); if (setIdx > r.maxSet) { r.maxSet = setIdx; write(); } },
    noteDeath: (n) => { rec(n).deaths++; write(); },
    noteClear: (n, sec) => { const r = rec(n); r.clears++; r.maxSet = 11; if (!r.bestSec || sec < r.bestSec) r.bestSec = Math.round(sec); P.cleared[n] = 1; write(); },
    // ステージクリアの後（リザルトの演出が終わった後）に進む先。次のステージが無ければタイトルへ。main.js が上書きしてもよい
    advance: null,
  };
  // 戦いの見た目（chars.js の LOOKS の名前）：duel:start の { set, foe } から引く。ボスは set＝セット数。stages に look が無ければ null（元の姿）
  S.lookOf = (d) => { const def = S.current; if (!def || !d) return null; const st = d.set < def.sets.length ? def.sets[d.set] : { foes: [def.boss] }, f = st && st.foes[d.foe]; return (f && f.look) || null; };
  S.max = Math.max(...Object.keys(DEFS).map(Number));

  // ?stage の既定：指定が無ければ保存の次のステージ。?stage=0 は旧の 3 戦。定義の無い番号も旧の 3 戦（世界の昼夜は mat.js が ?stage=1 の時だけ昼）
  if (!Q.has('stage')) Q.set('stage', String(S.next()));
  const q = +Q.get('stage') || 0;
  S.n = DEFS[q] ? q : 0;
  S.current = DEFS[S.n] || null;
})();
