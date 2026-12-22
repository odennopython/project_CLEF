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
  const okP = (o) => isObj(o) && o.v === 1 && isObj(o.cleared) && (o.st === undefined || isObj(o.st));   // st の無い古い保存も通す（fill が足す）。前は検めに落ちて、クリアの記録が初めに戻った（QA §37）
  const read = () => { if (Q.has('fresh')) return fresh(); if (window.KZKEEP) { const o = window.KZKEEP.read(KEY, okP); return o ? fill(o) : fresh(); }   // 読めない時は最後に読めた控えから（savekeep.js、docs/155）
    try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (okP(o)) return fill(o); } catch (e) { /* 読めなくても遊べる */ } return fresh(); };
  const P = read(); let saveOk = null;
  const write = () => { try { const js = JSON.stringify(P); if (window.KZKEEP) window.KZKEEP.write(KEY, js); else localStorage.setItem(KEY, js); saveOk = true; } catch (e) { saveOk = false; } return saveOk; };
  const rec = (n) => (P.st[n] = P.st[n] || { tries: 0, clears: 0, deaths: 0, maxSet: 0, bestSec: 0 });
  const RK = () => P.ring;

  // ───────────────────────── ステージのデータ ─────────────────────────
  // 敵の書き方：{ b: 'teiso'|'neko'|'mufu'（土台＝combat.js の ENEMY）, ov: 土台への上書き（tempo＝予兆の長さ倍、pause＝滑りの間 [最小,最大]、parry＝弾き返す確率、
  //   brk＝崩れやすさ、dmg＝与える被害、delay＝拍子を外す確率、read＝かわしの読み、near・mid・far・close＝距離ごとの技）, arrive: 'front'（前に見える）|'pass'（後ろから追い抜く）,
  //   path: 登場の経路の上書き, side: 前に見える時の側（±1）, mood: 'boss'（曲） }。同じセットの 2 人目は arrive 'front'＋短い経路（待ち手が立っていた所から入る）
  const T = (ov, arrive, x) => Object.assign({ b: 'teiso', ov: ov || {}, arrive: arrive || 'front' }, x || {});
  // 得物の種類（docs/100 §3、docs/78 §62）：大太刀 O・居合 I・弓 Y。問い（q）は 'none'＝組の問い（close・far など技の表を替える物）を被せない（得物の問いは一つ）
  const O = (ov, arrive, x) => Object.assign({ b: 'odachi', ov: ov || {}, arrive: arrive || 'front', q: 'none' }, x || {});
  const I = (ov, arrive, x) => Object.assign({ b: 'iai', ov: ov || {}, arrive: arrive || 'front', q: 'none' }, x || {});
  const Y = (ov, arrive, x) => Object.assign({ b: 'yumi', ov: ov || {}, arrive: arrive || 'front', q: 'none' }, x || {});
  const WAIT = { z0: 15, v0: -6, T1: 0.85, T2: 0.8, x0: 1.8 };   // 待ち手の入り：15m 先（影が立っていた所）から 3.0 → 2.35 秒で並ぶ
  // 遊びの型（docs/92）：mod＝その戦いの型（combat.js の MOD）、rest＝そのセットの前の谷（景色を見せる滑走の秒）、bossRest＝ボスの前の小休止
  const CHASE = { z0: -20, v0: 12, z1: -7, v1: 3, zE: -4.2, T1: 0.95, T2: 0.6, x0: 2.5, x1: 0.4, xT: 0.6, yaw0: 0, turnT: 0, lead: 0.4 };   // 追走：後ろから来て、後ろ 4.2m に付く（前へ抜けない）
  const STAGE1 = {
    n: 1, id: 'nagi', title: '凪の坂',   // title は内部の呼び名（画面には出さない）
    wind: { start: 0, perSet: 0.08, boss: 1 },   // 10 セットで 0 → 0.8、ボスの後に 1（docs/87 §5.1 の段の順は uWindLvl の閾値で出る）
    windDir: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],   // 風の向き（docs/93 §4.3。+1＝追い風、−1＝向かい風、組ごと）：無風の坂＝基本だけ
    restart: [0, 5, 10],   // 負けたら戻る戦い（組の 0 始まりの番号）：ステージの最初／組6 の始め（中間）／ボス前の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    q: [['third'], ['far'], ['nidan'], ['close'], ['riposte', 'ambush'], [''], ['hop', 'third'], ['nidan'], ['far', 'ambush'], ['riposte'], ['nidan']],   // 問い（combat.js の QUIRK。docs/92 §9）：組ごと・人ごと。型（mod）のある戦いは型が問い。ボスは第二形（拍子木を捨てた後）が二段の溜め
    sets: [
      { foes: [T({}, 'front', { look: 'plain' })] },                                                                                        // 1 教えの台本（初回だけ。combat.js の teach）
      { foes: [T({ tempo: 1.08, pause: [0.45, 0.75], dmg: 1.05 }, 'pass', { look: 'benigara' })] },                                           // 2 後ろから
      { foes: [O({ dmg: 1.15 }, 'front', { side: -1, look: 'moegi' })] },   // 3 大太刀（docs/78 §62）：担いだまま止める長さが毎回違う。旧＝大上段を多く出す定速会  // 3 大上段を初めて多く出す
      { foes: [{ b: 'neko', ov: { tempo: 1.08, delay: 0.25, dmg: 1.05, parry: 0.1 }, arrive: 'front', side: 1, look: 'nekoS' }] },                                 // 4 少し速い
      { rest: 4, foes: [T({ tempo: 1.02, pause: [0.4, 0.7], dmg: 1.4 }, 'front', { side: 1, look: 'sabi' }), T({ tempo: 1.0, parry: 0.16, delay: 0.12, dmg: 1.55 }, 'front', { path: WAIT, side: 1, look: 'asagi' })] },   // 5 最初の 1 対 2（待ち手は順番を待つ）。前に谷（坂の途中で海が見える滑走）
      { foes: [T({ tempo: 1.04, pause: [0.16, 0.3], dmg: 1.25, parry: 0.1, pref: 3.8, lat: [0.2, 0.5], near: [['kesa', 'gyakuF'], ['kesa'], ['over']], mid: [['dash'], ['dash']], far: [['dash'], ['rush']] }, 'pass', { look: 'benigara', path: CHASE, mod: { type: 'siege', from: 'back', count: 5, release: 'overtake', speed: 1.35 } })] },   // 6 坂の追走（docs/92）：後ろから迫る相手を 5 太刀受け切る → 追い抜いた所で大きく崩れる
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.62], dmg: 1.55 }, 'pass', { look: 'kuri' }), T({ tempo: 0.96, parry: 0.14, delay: 0.16, dmg: 1.7 }, 'front', { path: WAIT, side: -1, look: 'shiro' })] },   // 7 2 人
      { foes: [{ b: 'neko', ov: { tempo: 1.0, delay: 0.4, dmg: 1.3, parry: 0.18 }, arrive: 'front', side: -1, look: 'plain' }] },     // 8 猫足の顔見せ（塀の上から降りてくる＝前に見える）
      { foes: [T({ tempo: 0.98, pause: [0.38, 0.62], parry: 0.14, delay: 0.16, dmg: 1.7 }, 'pass', { look: 'kaki' }), { b: 'neko', ov: { tempo: 0.98, delay: 0.4, dmg: 1.4, parry: 0.2, brk: 1.2 }, arrive: 'front', path: WAIT, side: 1, look: 'nekoB' }] },   // 9 2 人（2 人目は猫足）
      { foes: [T({ tempo: 0.9, pause: [0.34, 0.56], parry: 0.2, brk: 1.3, delay: 0.28, dmg: 1.85, near: [['kesa', 'gyakuF'], ['over'], ['kesa', 'gyakuF'], ['kesa']] }, 'front', { side: 1, look: 'enji' })] },   // 10 番太の右腕（二連が多い）
    ],
    bossRest: 4,
    boss: { b: 'teiso', mood: 'boss', arrive: 'pass', look: 'banta', mod: { type: 'beat', phase: 1, bpm: 76, cue: 'clap', phrases: [[['kesa', 0], ['over', 2]], [['kesa', 0], ['gyakuF', 1], ['over', 3]], [['over', 0], ['kesa', 2], ['gyakuF', 3]]] },   // 第一形＝拍子木の拍（docs/92）：打つ一拍前に「カン」、打ちは拍の上
      // 番太：第一形＝拍子木を打ってから打つ（長い予兆）、第二形＝拍子木を捨てる（予兆は短く、半拍ずらす）
      ov: { tempo: 0.98, pause: [0.34, 0.58], parry: 0.2, brk: 1.5, dmg: 1.97, delay: 0.35, phases: 2, away: 0.5, read: 0.2,
        near: [['kesa', 'gyakuF'], ['over'], ['kesa'], ['over', 'kesa']], mid: [['dash'], ['approach']], far: [['approach'], ['rush']] } },
  };
  // ステージ2「西日の通り」（アーケードの商店街 → 神社の参道、夕 → かたわれ時。docs/87 §5.2、docs/78 §33）。連雀（群れ）はまだ無い＝定速会の小柄な者（suzume）で代える。
  //   敵は猫足が主（猫足の頭＝招きのステージ）：半拍ずらす（delay）・弾き返し（parry）をステージ1より上げ、鈴の高さの違う者（nekoG・nekoM）を並べる。定速会は 2 人組の片方に混ぜる。
  const N = (ov, arrive, x) => Object.assign({ b: 'neko', ov: ov || {}, arrive: arrive || 'front' }, x || {});
  const STAGE2 = {
    n: 2, id: 'nishibi', title: '西日の通り',
    wind: { start: 0, perSet: 0.08, boss: 1 },
    windDir: [1, 1, 1, 1, 1, -1, -1, -1, 1, 1, 1],   // 風の向き（docs/93 §4.3。+1＝追い風、−1＝向かい風、組ごと）：追い風の通り、組6〜8 で向かい風に反転（転）
    q: [['close'], ['third'], ['lee', 'ambush'], [''], ['riposte', 'nidan'], [''], ['third', 'nidan'], ['gust', 'ambush'], ['hop', 'far'], ['riposte'], ['third+riposte']],   // 問い：組7 の交互は 1 人目＝三拍目・2 人目＝二段（入れ替わりで拍の癖が替わる）。組8 は向かい風の突風。ボスは第一形が三拍目
    restart: [0, 5, 10],   // 負けたら戻る戦い（組の 0 始まりの番号）：ステージの最初／組6 の始め（中間）／ボス前の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [N({ tempo: 1.06, delay: 0.3, dmg: 1.1, parry: 0.12 }, 'front', { side: -1, look: 'nekoS' })] },                                                                                  // 1 猫足（窓の読みは細かい）
      { foes: [N({ tempo: 1.02, delay: 0.36, dmg: 1.19, parry: 0.15 }, 'pass', { look: 'nekoG' })] },                                                                                              // 2 後ろから追い抜く猫足
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.6], dmg: 1.27, parry: 0.12 }, 'front', { side: 1, look: 'suzume' }), T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.32, parry: 0.14, delay: 0.14 }, 'front', { path: WAIT, side: -1, look: 'suzume' })] },   // 3 最初の 1 対 2（小柄な定速会）
      { lite: { max: 1, ward: 0.5 }, foes: [N({ tempo: 1.22, delay: 0.4, dmg: 1.44, parry: 0.16, brk: 1.0, ward: 0.35, ukk: { p: 0.45 } }, 'front', { side: 1, look: 'deshi', mod: { type: 'kata' } })] },   // lite（体験の層 katalen、docs/121 C-14）：1 人に固定・守り 0.5（技なしで約 22 秒、技で約 17 秒）。?sk=katalen で前（囲みで 1〜3 人・0.35）                                                                           // 4 溜めを伸ばす猫足（予兆が長い）
      { foes: [N({ tempo: 1.0, delay: 0.4, dmg: 1.27, parry: 0.18 }, 'front', { side: -1, look: 'nekoM' }), T({ tempo: 0.98, pause: [0.36, 0.58], dmg: 1.36, parry: 0.14, delay: 0.16 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 5 猫足＋定速会
      { rest: 3.5, foes: [T({ tempo: 1.0, pause: [0.3, 0.5], dmg: 1.3, parry: 0.12 }, 'pass', { look: 'suzume', mod: { type: 'beat', bpm: 88, cue: 'drum', phrases: [[['kesa', 0], ['gyakuF', 1], ['kesa', 3]], [['kesa', 0], ['kesa', 2], ['gyakuF', 3]], [['over', 0], ['kesa', 2], ['gyakuF', 3], ['kesa', 5]]] } })] },   // 6 祭りの太鼓（docs/92）：どん・どん・（休）・どん の拍で打つ。前に谷（アーケードを抜けて参道へ）
      { foes: [N({ tempo: 0.98, delay: 0.42, dmg: 1.36, parry: 0.2 }, 'front', { side: 1, look: 'nekoG', mod: { type: 'duo', swap: 0.8 } }), N({ tempo: 0.98, delay: 0.46, dmg: 1.44, parry: 0.22 }, 'front', { path: WAIT, side: -1, look: 'nekoM' })] },   // 7 猫足の 2 人（鈴の高さが違う）
      { foes: [T({ tempo: 0.96, pause: [0.34, 0.54], dmg: 1.49, parry: 0.18, delay: 0.2 }, 'pass', { look: 'kaki' }), O({ dmg: 1.25, parry: 0.2 }, 'front', { path: WAIT, side: 1, look: 'kaki' })] },   // 8 定速会＋大太刀（docs/78 §62。旧＝猫足）
      { foes: [N({ tempo: 0.96, delay: 0.46, dmg: 1.53, parry: 0.22, brk: 1.1 }, 'front', { side: -1, look: 'nekoS' }), T({ tempo: 0.94, pause: [0.32, 0.52], dmg: 1.57, parry: 0.2, delay: 0.24 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 9 猫足＋定速会
      { foes: [N({ tempo: 0.92, delay: 0.5, dmg: 1.66, parry: 0.24, brk: 1.25, read: 0.5 }, 'front', { side: 1, look: 'deshi' })] },                                                               // 10 招きの弟子（白い布を巻いた猫足）
    ],
    bossRest: 4,
    boss: { b: 'neko', mood: 'boss', arrive: 'pass', look: 'maneki', mod2: { type: 'beat', bpm: 96, cue: 'drum', phrases: [[['quick', 0], ['quick2', 1], ['kesa', 3]], [['kesa', 0], ['thrust', 2]], [['quick', 0], ['quick2', 1], ['sweep', 3]], [['thrust', 0], ['quick', 2], ['quick2', 3]]] },   // 第二形＝祭りの太鼓の上の手招き（docs/92・docs/89 S-2）   // 招き：猫足の頭。第一形＝片手を上げて手招く（予兆の前に一拍）、第二形＝上げた手を途中で替える（虚）
      ov: { tempo: 0.9, delay: 0.5, parry: 0.26, brk: 1.4, dmg: 1.74, phases: 2, away: 0.6, read: 0.5, counter: 0.3 } },
  };
  // ステージ4「灯の消える街」（再開発の足場と高架・夜の雨と強風。docs/87 §5.4、docs/78 §36）。風は最初から強い（0.6〜。4 戦ぶん上がって、ボスで 1）。敵は鳶が主（桔梗紫の法被・大柄・長い予兆と遅らせ）、燕の代役（群青の猫足）、定速会の小柄な者。
  //   予兆が長く遅らせ（delay）が多い鳶を、ステージ1〜2より重く（dmg・parry 高め）。1 対 3 の組は作れない（同時に描く人物は 1 人、順番に攻める 2 人まで）ので、2 人に畳む。ボス＝纏持ち（第一形：纏を回す＝房が開き切った時が打ち、第二形：雨で房が重く、回りが遅い）。
  const STAGE4 = {
    n: 4, id: 'tomoshibi', title: '灯の消える街',
    wind: { start: 0.6, perSet: 0.04, boss: 1 },
    windDir: [1, 1, -1, -1, 1, 1, -1, -1, -1, 1, -1],   // 風の向き（docs/93 §4.3。+1＝追い風、−1＝向かい風、組ごと）：嵐：向きが組ごとに入れ替わり、突風（強さ 0.6 から）
    q: [['nidan'], ['third'], ['lee', 'third'], ['far', 'ambush'], ['', 'riposte'], ['', 'hop'], ['nidan', 'third'], ['gust', 'nidan'], ['third', 'close'], ['far'], ['nidan+riposte+gust']],   // 問い：試練の山（組8〜ボス。docs/92 §9）＝闇×突風・闇×二段、硬い構え×三拍目・懐×突風、ボスは二段の溜め×返しの癖（第一形）→ 闇（第二形）
    restart: [0, 5, 10],   // 負けたら戻る戦い（組の 0 始まりの番号）：ステージの最初／組6 の始め（中間）／ボス前の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [T({ tempo: 1.12, pause: [0.5, 0.8], delay: 0.2, dmg: 1.3, parry: 0.12 }, 'front', { side: -1, look: 'tobi' })] },                                                                               // 1 鳶（長い予兆）
      { foes: [T({ tempo: 1.1, pause: [0.46, 0.76], delay: 0.28, dmg: 1.4, parry: 0.14 }, 'pass', { look: 'tobiB' })] },                                                                                      // 2 後ろから
      { foes: [T({ tempo: 1.08, pause: [0.44, 0.7], delay: 0.26, dmg: 1.45, parry: 0.14 }, 'front', { side: 1, look: 'tobi' }), N({ tempo: 0.98, delay: 0.3, dmg: 1.45, parry: 0.14 }, 'front', { path: WAIT, side: -1, look: 'tsubame' })] },   // 3 鳶＋燕
      { foes: [T({ tempo: 1.08, pause: [0.44, 0.7], delay: 0.32, dmg: 1.5, parry: 0.16 }, 'front', { side: -1, look: 'tobiC' }), N({ tempo: 1.0, delay: 0.38, dmg: 1.38, parry: 0.18 }, 'front', { path: WAIT, side: 1, look: 'nekoB' })] },   // 4 鳶＋猫足
      { foes: [T({ tempo: 1.06, pause: [0.22, 0.4], delay: 0.3, dmg: 1.55, parry: 0.16 }, 'front', { side: 1, look: 'tobiB', mod: { type: 'siege', count: 6, release: 'gust' } }), T({ tempo: 1.04, pause: [0.4, 0.64], delay: 0.34, dmg: 1.6, parry: 0.18 }, 'front', { path: WAIT, side: -1, look: 'tobi' })] },   // 5 鳶の 2 人
      { foes: [T({ tempo: 1.0, pause: [0.34, 0.56], dmg: 1.6, parry: 0.16, delay: 0.2, ward: 0.4 }, 'pass', { look: 'suzume', mod: { type: 'kata' } }), T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 1.62, parry: 0.18, delay: 0.24 }, 'front', { path: WAIT, side: -1, look: 'sumi' })] },   // 6 連雀の代役（小柄な定速会）
      { foes: [T({ tempo: 1.05, pause: [0.4, 0.64], delay: 0.3, dmg: 1.65, parry: 0.18 }, 'pass', { look: 'tobiC' }), O({ dmg: 1.4, parry: 0.18 }, 'front', { path: WAIT, side: 1, look: 'kaki' })] },   // 7（docs/78 §62：2 人目を大太刀へ）鳶＋定速会
      { foes: [N({ tempo: 0.96, delay: 0.42, dmg: 1.55, parry: 0.22 }, 'front', { side: 1, look: 'tsubame', mod: { type: 'dark', lead: 0.62 } }), T({ tempo: 1.04, pause: [0.4, 0.62], delay: 0.34, dmg: 1.72, parry: 0.2 }, 'front', { path: WAIT, side: -1, look: 'tobi', mod: { type: 'dark', lead: 0.62 } })] },   // 8 燕＋鳶、稲光の読み（docs/92）：闇の中、稲光の一瞬だけ相手が見える。光から一拍で刃
      { foes: [T({ tempo: 1.04, pause: [0.4, 0.62], delay: 0.34, dmg: 1.74, parry: 0.2, brk: 1.1, ward: 0.4 }, 'front', { side: -1, look: 'tobiB', mod: { type: 'kata' } }), N({ tempo: 0.98, delay: 0.4, dmg: 1.62, parry: 0.24 }, 'front', { path: WAIT, side: 1, look: 'tsubame' })] },   // 9 鳶の 2 人 → 2 周目：硬い構えの鳶（三拍目が遅い）＋燕（懐に入る・突風）＝試練の山（docs/92 §9。被害の倍率は変えない）
      { foes: [T({ tempo: 0.98, pause: [0.36, 0.56], delay: 0.36, dmg: 1.82, parry: 0.22, brk: 1.25, read: 0.3 }, 'front', { side: 1, look: 'wakashu', mod: { type: 'siege', count: 5, release: 'gust' } })] },   /* 終の締め：猛攻 5 打（docs/161 §18.11） */                                                  // 10 小さな纏を持つ若い衆
    ],
    bossRest: 4,
    boss: { b: 'teiso', mood: 'boss', arrive: 'pass', look: 'matoi', mod2: { type: 'dark', lead: 0.62 },   // 第二形＝停電の闇（稲光で読む。docs/92・docs/89 S-2）   // 纏持ち：第一形＝纏を回す（房が水平に開き切った時が打ち）、第二形＝雨で房が重く、回りが遅い（溜めが長く遅らせが増える）
      ov: { tempo: 1.0, pause: [0.4, 0.62], parry: 0.24, brk: 1.5, dmg: 1.78, delay: 0.4, phases: 2, away: 0.5, read: 0.3,
        near: [['kesa', 'gyakuF'], ['over'], ['kesa'], ['over', 'kesa']], mid: [['dash'], ['approach']], far: [['approach'], ['rush']] } },
  };
  // ステージ3「河川敷と鉄橋」（宵〜一番星。docs/87 §5.3、docs/78 §35）。敵は定速会と猫足の組み合わせ（河原の定速会＝灰緑、燕＝群青の猫足、猫足の鈴違い）。風は弱く始まって少しずつ（草・薄・水面が答える）。
  //   ボス椋：第一形＝定速の型、第二形＝猫足の型（combat.js のボスは 1 体なので「入れ替わり」は動きの役 muku で見せる）。ステージ2の終わりより少し軽く始め、また上がる（ステージごとに難度が一度戻る）。
  const STAGE3 = {
    n: 3, id: 'negura', title: '河川敷と鉄橋',
    wind: { start: 0.1, perSet: 0.05, boss: 0.7 },
    windDir: [-1, -1, -1, -1, -1, 1, 1, 1, -1, -1, 1],   // 風の向き（docs/93 §4.3。+1＝追い風、−1＝向かい風、組ごと）：川風は向かい、組6〜8 で追いに反転（転）、ボスは追い
    q: [['third'], ['lee'], ['nidan', 'close'], [''], ['riposte', 'ambush'], ['hop', 'far'], ['', 'third'], ['gust', 'ambush'], ['nidan', ''], ['riposte'], ['riposte']],   // 問い：組6 は追い風の退き癖・遠間（風乗りの出番）
    restart: [0, 5, 10],   // 負けたら戻る戦い（組の 0 始まりの番号）：ステージの最初／組6 の始め（中間）／ボス前の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [T({ tempo: 1.04, pause: [0.4, 0.62], dmg: 1.13, parry: 0.14, delay: 0.16 }, 'front', { side: -1, look: 'kawara' })] },                                                                          // 1 河原の定速会
      { foes: [I({ dmg: 1.0, parry: 0.2 }, 'pass', { look: 'kawara' })] },   // 2 居合（docs/78 §62）：静止が予兆。旧＝後ろから燕                                                                                                        // 2 後ろから燕
      { foes: [T({ tempo: 1.0, pause: [0.38, 0.6], dmg: 1.23, parry: 0.16, delay: 0.2 }, 'front', { side: 1, look: 'kawara' }), N({ tempo: 1.0, delay: 0.4, dmg: 1.23, parry: 0.16 }, 'front', { path: WAIT, side: -1, look: 'nekoG' })] },   // 3 定速会＋猫足
      { foes: [N({ tempo: 1.06, delay: 0.2, dmg: 1.2, parry: 0.14, brk: 1.0, pref: 7.0, away: 0.9, hop: 4.0, close: [['quick', 'retreat']], near: [['retreat', 'rush'], ['rush']], mid: [['rush'], ['leap']], far: [['rush'], ['rush'], ['leap'], ['approach']] }, 'front', { side: -1, look: 'tsubame', mod: { type: 'joust' } })] },   // 4 燕の擦れ違い（docs/92）：遠くから抜けていく突進。見切れば抜けた背へ深く斬れる
      { foes: [T({ tempo: 0.98, pause: [0.36, 0.58], dmg: 1.31, parry: 0.16, delay: 0.22 }, 'pass', { look: 'kawara' }), T({ tempo: 0.98, pause: [0.34, 0.56], dmg: 1.32, parry: 0.18, delay: 0.24 }, 'front', { path: WAIT, side: 1, look: 'suzume' })] },   // 5 定速会の 2 人
      { rest: 4, foes: [N({ tempo: 1.0, delay: 0.44, dmg: 1.35, parry: 0.2 }, 'front', { side: 1, look: 'nekoM' }), N({ tempo: 0.98, delay: 0.46, dmg: 1.37, parry: 0.2 }, 'front', { path: WAIT, side: -1, look: 'tsubame' })] },   // 6 猫足の 2 人（鈴違い・燕）。前に谷（鉄橋を電車が渡る）
      { foes: [T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 1.38, parry: 0.18, delay: 0.26, ward: 0.4 }, 'front', { side: -1, look: 'kaki', mod: { type: 'kata' } }), N({ tempo: 0.98, delay: 0.46, dmg: 1.40, parry: 0.22 }, 'front', { path: WAIT, side: 1, look: 'nekoG' })] },   // 7 定速会＋猫足
      { foes: [N({ tempo: 0.96, delay: 0.48, dmg: 1.42, parry: 0.22, brk: 1.1 }, 'pass', { look: 'nekoM' }), T({ tempo: 0.96, pause: [0.32, 0.52], dmg: 1.44, parry: 0.2, delay: 0.28 }, 'front', { path: WAIT, side: -1, look: 'kawara' })] },   // 8 猫足＋定速会
      { foes: [T({ tempo: 0.94, pause: [0.32, 0.5], dmg: 1.45, parry: 0.2, delay: 0.3, brk: 1.1 }, 'front', { side: 1, look: 'sumi' }), N({ tempo: 1.0, delay: 0.2, dmg: 1.3, parry: 0.2, pref: 7.2, away: 0.85, hop: 3.5, close: [['quick', 'retreat']], near: [['retreat', 'nage'], ['quick', 'retreat']], mid: [['nage'], ['retreat', 'nage'], ['dash']], far: [['nage'], ['nage', 'nage'], ['approach']] }, 'front', { path: WAIT, side: -1, look: 'tsubame', mod: { type: 'throw' } })] },   // 9 定速会＋燕の投げ刃（docs/92）：遠間から刃が飛ぶ＝風乗りの見せ場
      { foes: [N({ tempo: 0.92, delay: 0.5, dmg: 1.50, parry: 0.24, brk: 1.2, read: 0.45 }, 'front', { side: -1, look: 'nekoB' })] },                                                                        // 10 群れの先導（鈴の強い猫足）
    ],
    bossRest: 4,
    boss: { b: 'neko', mood: 'boss', arrive: 'pass', look: 'muku', mod: { type: 'kata', phase: 1, ov: { ward: 0.4 } }, mod2: { type: 'joust', ov: { ward: 1, pref: 7.0, away: 0.9, hop: 4.0, close: [['quick', 'retreat']], near: [['retreat', 'rush'], ['rush']], mid: [['rush'], ['leap']], far: [['rush'], ['rush'], ['leap'], ['approach']] } },   // 第一形＝群れの構え（硬い。技で崩す）、第二形＝鉄橋の下の擦れ違い（docs/92・docs/89 S-2：招きと同じ列だった）   // 椋：群れのまとめ役。第一形＝定速の型（間を取る）、第二形＝猫足の型（群れが入れ替わるように速く変わる）
      ov: { tempo: 0.92, delay: 0.5, parry: 0.26, brk: 1.4, dmg: 1.54, phases: 2, away: 0.55, read: 0.5, counter: 0.3 } },
  };
  // ステージ5「防波堤と灯台」（海沿いの防波堤、深夜の嵐 → 台風の眼 → 吹き返し → 朝焼け。docs/87 §5.5、docs/78 §37）。最終ステージ＝難度は最後。
  //   敵：影（無風の連れ。無風の鏡の型を土台に第二形なし・灰色の見た目）が主、定速会と猫足の強い形、阿吽（2 人一組の強い形）。ボス＝無風：第一形＝鏡、第二形＝居合（台風の眼の中。ほぼ動かず一拍待ち、強い弾き返し）。
  //   風は強いまま（0.7 → 1.0）。セット 6（眼）は stage5.js が風と雨を一瞬止める（セットの戦いは普通に行う）。ボスを倒すと風は 0（凪）、朝が来る（stage5.js）。
  const M = (ov, arrive, x) => Object.assign({ b: 'mufu', ov: Object.assign({ phases: 1 }, ov || {}), arrive: arrive || 'front' }, x || {});   // 影：無風の土台（鏡の型）、第二形なし
  const STAGE5 = {
    n: 5, id: 'hasu', title: '防波堤と灯台',
    perch: { x: 6.15, x0: 5.75, y: 1.05 },   // 高い所（docs/78 §62）：波返しの壁（stage5.js、|x| 5.75〜6.55・上 1.05m・継ぎ目のない一続き）の上の中ほど。弓が立つ
    wind: { start: 0.7, perSet: 0.03, boss: 1 },   // 戦いの間は強い風（上限 1。min(boss, …) なので 0 にできない）。ボスを倒した後の凪（0）と朝の微風は stage5.js が書く
    windDir: [-1, -1, -1, -1, -1, 0, 1, 1, -1, -1, -1],   // 風の向き（docs/93 §4.3。+1＝追い風、−1＝向かい風、組ごと）：嵐の向かい風。組6 は台風の眼（無風）、組7〜8 は吹き返しの追い風
    q: [['third'], ['lee'], ['nidan', 'close'], ['riposte'], ['hop', 'ambush'], [''], ['far', 'gust'], ['', 'ambush'], ['third', 'riposte'], ['close', 'ambush', 'far'], ['third+riposte']],   // 問い：組10 の連斬の 3 人は懐・入りの一太刀・遠間で入れ替わる（同じ組み合わせを続けない）
    restart: [0, 5, 10],   // 負けたら戻る戦い（組の 0 始まりの番号）：ステージの最初／組6 の始め（中間）／ボス前の 3 か所のうち、負けた戦いより前で一番近い所から（救済なし。docs/01）
    sets: [
      { foes: [M({ tempo: 1.06, pause: [0.42, 0.7], read: 0.3, counter: 0.12, parry: 0.14, brk: 1.4, delay: 0.2, dmg: 1.342, away: 0.3, hop: 1.4 }, 'front', { side: -1, look: 'kage' })] },                                                                         // 1 影（鏡の型。段 1：灯台の光の帯が雨の中に見える）
      { foes: [M({ tempo: 1.04, pause: [0.4, 0.66], read: 0.32, counter: 0.14, parry: 0.16, brk: 1.4, delay: 0.24, dmg: 1.375, away: 0.3, hop: 1.4 }, 'pass', { look: 'kageB' })] },                                                                                    // 2 影（後ろから）
      { foes: [T({ tempo: 1.04, pause: [0.38, 0.62], dmg: 1.408, parry: 0.16, delay: 0.2, brk: 1.3 }, 'front', { side: 1, look: 'sumi' }), Y({ dmg: 1.2 }, 'front', { path: WAIT, side: -1, look: 'yumi' })], min: 2 },   // 3 定速会＋弓（docs/78 §62：弓は波返しの壁の上から射る。旧＝影）。弓は斬り手と組で出す（min）
      { foes: [N({ tempo: 0.96, delay: 0.46, dmg: 1.441, parry: 0.2, brk: 1.0 }, 'front', { side: -1, look: 'nekoG' })] },                                                                                                                                              // 4 猫足
      { foes: [M({ tempo: 1.02, pause: [0.38, 0.62], read: 0.34, parry: 0.18, brk: 1.3, delay: 0.26, dmg: 1.474, away: 0.3, hop: 1.4 }, 'front', { side: 1, look: 'kageB' }), N({ tempo: 0.96, delay: 0.46, dmg: 1.491, parry: 0.2, brk: 1.0 }, 'front', { path: WAIT, side: -1, look: 'nekoM' })] },   // 5 影＋猫足（襷が柵に並ぶ）
      { foes: [I({ dmg: 1.3, parry: 0.2, brk: 1.3, pref: 3.4 }, 'front', { side: -1, look: 'sabi', mod: { type: 'iai', wait: [1.4, 3.2] } })] },   // 6 眼のかすめの居合（docs/92）：風も雨も止んだ無音で、静止から一太刀                                                  // 6 台風の眼（風と雨が一瞬止まる）：定速会の古株
      { rest: 3.5, foes: [M({ tempo: 1.0, pause: [0.36, 0.58], read: 0.38, parry: 0.2, brk: 1.3, delay: 0.28, dmg: 1.557, away: 0.3, hop: 1.4 }, 'pass', { look: 'kage' }), M({ tempo: 0.98, pause: [0.34, 0.56], read: 0.4, parry: 0.2, brk: 1.3, delay: 0.3, dmg: 1.573, away: 0.3, hop: 1.4 }, 'front', { path: WAIT, side: 1, look: 'kageB', mod: { type: 'siege', count: 5, release: 'gust' } })] },   // 7 影 2 人（2 人目は猛攻 5 打。docs/161 §18.11）
      { foes: [T({ tempo: 0.96, pause: [0.32, 0.52], dmg: 1.607, parry: 0.22, delay: 0.26, brk: 1.2, near: [['kesa', 'gyakuF'], ['over', 'kesa'], ['kesa'], ['over']], ward: 0.4 }, 'front', { side: 1, look: 'agyo', mod: { type: 'kata' } }), N({ tempo: 0.94, delay: 0.5, dmg: 1.623, parry: 0.24, brk: 1.0 }, 'front', { path: WAIT, side: -1, look: 'ungyo' })] },   // 8 阿吽（一組。強い形）
      { foes: [N({ tempo: 0.94, delay: 0.5, dmg: 1.64, parry: 0.24, brk: 1.1 }, 'pass', { look: 'nekoS' }), Y({ dmg: 1.3 }, 'front', { path: WAIT, side: 1, look: 'yumiB' })], min: 2 },   // 9（docs/78 §62：2 人目を弓へ。旧＝定速会）猫足＋定速会
      { foes: [M({ tempo: 1.0, pause: [0.24, 0.4], read: 0.2, counter: 0.08, parry: 0.08, brk: 3.0, delay: 0.2, dmg: 1.3, away: 0.2, hop: 1.2 }, 'front', { side: 1, look: 'kageB', mod: { type: 'renzan' } }), M({ tempo: 1.0, pause: [0.24, 0.4], read: 0.2, counter: 0.08, parry: 0.08, brk: 3.0, delay: 0.2, dmg: 1.3, away: 0.2, hop: 1.2 }, 'front', { path: WAIT, side: -1, look: 'kage', mod: { type: 'renzan' } }), M({ tempo: 1.0, pause: [0.24, 0.4], read: 0.2, counter: 0.08, parry: 0.08, brk: 3.0, delay: 0.2, dmg: 1.3, away: 0.2, hop: 1.2 }, 'front', { path: WAIT, side: 1, look: 'kageB', mod: { type: 'renzan' } })] },   // 10 影の連斬（docs/92）：脆い影 3 人が続けて来る＝弾いて一太刀で抜ける解放。ボスの前の山を下りる
    ],
    bossRest: 5,
    boss: { b: 'mufu', mood: 'boss', arrive: 'pass', look: 'mufu5', mod: { type: 'iai', phase: 2, wait: [1.0, 2.6] },   // 第二形＝眼の中の居合（docs/92）   // 無風：第一形＝鏡（ナギの型を返す）、第二形＝居合（眼の中。ほぼ動かず、一拍待ち、強い弾き返し）。lat・away・hop を小さく（動かない）、pause を長く、delay・parry を高く
      ov: { tempo: 0.94, pause: [0.4, 0.66], parry: 0.46, brk: 1.5, dmg: 1.822, delay: 0.72, phases: 2, away: 0.18, hop: 0.9, lat: [0.3, 0.6], read: 0.7, counter: 0.45 } },
  };
  // ステージ6「影追いの石段」（docs/137 §3）：山の手の尾根から石段・擁壁・水路を下って旧町へ。夕の入り、後ろから山の影。遊ぶ順は 2 番目（S1 の次、S2 の前）。
  //   敵は今の物で組む（勢力の見た目は EA、動きは EB の表が来たら role の欄から差し替える）。難度は S1 と S2 の間（S2 より易しいか同じ。curve_bot の novice の通しで確かめる）。
  //   terrain：道の高低差（js/terrain.js）。fight＝その組の帯（勾配一定。峠・段を置かない）。段（step）は組と組の間の滑走で越える。
  //   坂の決まり（統括 2026-12-10）：下りの帯の組は、打ちと打ちの間（pause）を 0.85 倍（sc.pause）。予兆の長さ（tempo）は詰めない。?slope=0 で切る
  const S6BOSS0 = Q.get('s6boss') === '0';   // S6 の主を前の仮（定速会の体に招きの弟子の見た目）へ戻す（docs/151）
  const STAGE6 = {
    n: 6, id: 'ishidan', title: '影追いの石段', ready: true,   // 統括 2026-12-13（QA 第 20 巡で粗い所なし）：遊ぶ順に入れる（1 → 6 → 2 → 3 → 4 → 5。S7 はまだ作りかけ）。docs/156 §16
    wind: { start: 0.3, perSet: 0.03, boss: 0.65 },   // S1 の終わり（ボスの後 1）と S2 の始め（0）の間の町の山の手：坂を吹き下ろす風
    windDir: [-1, -1, -1, -1, -1, 1, 1, 1, -1, -1, -1],   // 向かい風の下り（坂を吹き上げる海風）、組6〜8 の水路と大石段で追い風に変わる（転）
    q: [['third'], ['far'], ['nidan'], ['close'], ['riposte', 'ambush'], [''], ['third', 'nidan'], ['far'], ['hop', 'riposte'], ['nidan'], ['third']],
    restart: [0, 5, 10],
    terrain: { view: { a: 178, b: 310, x: [4.2, 95] },   /* 見晴らし台（峠の下り始めの約 70m、統括 2026-12-11 の案 A）：谷側の家・柵・段々を畳み、低い石の縁と、下の斜面の町（stage6.js）を見せる。?s6view=0 で前 */
      lanes: [{ fight: 5, side: -1, x: 6.07, w: 1.0, dy: -1.2, pre: 6, post: 6, fold: [4.2, 5.9] }],   /* 横の帯：組 6 の谷側（−x。stage6.js の fx で谷は世界の −x）の水路が道より 1.2m 低い＝相手がそこに居れば主人公が高い側（高さの理、docs/137 §8.8）。?lane=0 で切る */
      camLook: { up: 1.6, lift: 0.5, ahead: 0.3 },   /* 構図：見る先を 1.6m 上げ、カメラを 0.5m 上げる（下る先の海と谷を画の上 1/3 に） */ fightSec: 27,   /* 実際の通し（bot、描く・寄せ・払いを含む）の 1 組の秒の平均。帯の長さ＝おおよそ 秒×6m/秒（1 対 2 の組は長く） */ hideBoards: true, segs: [   // hideBoards：街の遠景の板（高い建物の影絵）を出さない＝山の手から見下ろす町と海は stage6.js が作る
      { k: 'flat', len: 40 }, { k: 'flat', len: 150, fight: 0 },                                  // 尾根の道
      { k: 'slope', len: 30, g: -0.12 },                                                             // 峠から下り始め（町と海が見える）
      { k: 'slope', len: 75, g: -0.04, fight: 1 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 75, g: -0.04, fight: 1 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -2.4 },   // 1 つ目の石段
      { k: 'slope', len: 75, g: -0.04, fight: 2 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 75, g: -0.04, fight: 2 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -1.5 },   // 擁壁の段差
      { k: 'flat', len: 150, fight: 3 }, { k: 'flat', len: 10 }, { k: 'step', dh: -0.6 },                          // 段差の下の広い所 → 溝の縁
      { k: 'slope', len: 115, g: -0.06, fight: 4 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 115, g: -0.06, fight: 4 }, { k: 'slope', len: 40, g: -0.10 },                            // 谷：長い急坂、海が正面に
      { k: 'flat', len: 160, fight: 5 }, { k: 'flat', len: 10 }, { k: 'step', dh: -0.8 },                          // 水路沿いの上の道（谷側に 1.2m 低い水路＝lanes）→ 出口
      { k: 'slope', len: 115, g: -0.06, fight: 6 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 115, g: -0.06, fight: 6 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -4.8 },   // 大石段
      { k: 'slope', len: 80, g: -0.08, fight: 7 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 80, g: -0.08, fight: 7 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -1.5 },
      { k: 'slope', len: 115, g: -0.08, fight: 8 }, { k: 'step', dh: -0.3 }, { k: 'slope', len: 115, g: -0.08, fight: 8 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -1.6 },
      { k: 'flat', len: 150, fight: 9 }, { k: 'slope', len: 40, g: -0.08 },                                       // 踊り場の見晴らし → 最後の坂
      ...(S6BOSS0 ? [{ k: 'slope', len: 280, g: -0.03, fight: 10 }] : [{ k: 'slope', len: 90, g: -0.03, fight: 10 }, { k: 'slope', len: 14, g: -0.14 }, { k: 'step', dh: -4.8, run: 7.2, gate: 'boss2' }, { k: 'slope', len: 220, g: -0.03, fight: 10 }]),   // 主：第一形の緩い下り → 門の段（第二形で開く。主が先に跳び、主人公が追って跳ぶ。docs/151）→ 第二形の下り
      { k: 'flat', len: 600 } ], gateHold: { pre: 14, lead: Q.has('s6lead') ? +Q.get('s6lead') : 18 } },                                  // ボス：大石段の下の広場へ
    // role：勢力の型の鍵（EA の docs/139 §6、宮守＝石段の社の衆）。体は T（定速会の体）で書く（EA は体の役が合う時だけ role を読む。EB の得物が来るまでの仮）。宮守の下っ端 2 型（石段番・鉾持ち）から入り、手練れ（薙刀・武者）は後半、旧町へ下りた組 9 に定速会の若衆。阿吽は S5 に残す。
    //   b・look は今の敵（難度は合わせ済み）。EA・EB の型の表が来たら role から引いて差し替える
    sets: [
      { foes: [T({ tempo: 1.04, pause: [0.45, 0.75], dmg: 1.48 }, 'front', { side: 1, look: 'benigara', role: 'miya:ishidan' })] },                                   // 1 尾根の道（平ら）
      { foes: [T({ tempo: 1.04, pause: [0.42, 0.7], dmg: 1.54 }, 'pass', { look: 'sabi', role: 'miya:hoko' })] },                                                   // 2 下り 4%：後ろから
      { foes: [T({ tempo: 0.98, pause: [0.42, 0.68], dmg: 1.62, parry: 0.14 }, 'front', { side: -1, look: 'moegi', role: 'miya:ishidan' })] },                                                                        // 3 下り 4%：大太刀（坂の決まりの初出）
      { foes: [T({ tempo: 1.0, pause: [0.3, 0.52], dmg: 1.57, parry: 0.12, delay: 0.22 }, 'front', { side: 1, look: 'nekoS', role: 'miya:hoko' })] },                                   // 4 段差の下で待つ猫足（飛び降りて入る）
      { rest: 4, foes: [T({ tempo: 1.02, pause: [0.4, 0.66], dmg: 1.84 }, 'front', { side: 1, look: 'asagi', role: 'miya:ishidan' }), T({ tempo: 1.0, pause: [0.36, 0.6], dmg: 1.97, parry: 0.14, delay: 0.12 }, 'front', { path: WAIT, side: -1, look: 'suzume', role: 'miya:hoko' })] },   // 5 最初の 1 対 2（下り 6%）。前に谷
      { foes: [T({ tempo: 1.0, pause: [0.3, 0.52], dmg: 1.71, parry: 0.15, delay: 0.22 }, 'pass', { look: 'nekoG', role: 'miya:naginata' })] },                                          // 6 水路の中（平ら、空が細い）
      { foes: [T({ tempo: 1.0, pause: [0.36, 0.58], dmg: 1.90, parry: 0.14 }, 'front', { side: -1, look: 'kaki', role: 'miya:musha' }), T({ tempo: 1.0, pause: [0.3, 0.52], dmg: 1.90, parry: 0.18, delay: 0.22 }, 'front', { path: WAIT, side: 1, look: 'nekoM', role: 'miya:ishidan' })] },   // 7 1 対 2（下り 6%）
      { foes: [T({ tempo: 0.98, pause: [0.42, 0.68], dmg: 1.84, parry: 0.18 }, 'front', { side: 1, look: 'sumi', role: 'miya:naginata' })] },                                                             // 8 大石段の下：下り 8%（試練）
      { foes: [T({ tempo: 0.98, pause: [0.32, 0.52], dmg: 2.02, parry: 0.2, delay: 0.22 }, 'front', { side: -1, look: 'nekoS', role: 'teisoku:wakashu' }), T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 2.10, parry: 0.18, delay: 0.2 }, 'front', { path: WAIT, side: 1, look: 'suzume', role: 'miya:hoko' })] },   // 9 1 対 2（下り 8%）
      { foes: [T({ tempo: 1.0, pause: [0.4, 0.62], dmg: 1.97, parry: 0.14 }, 'front', { side: 1, look: 'benigara', role: 'miya:musha' })] },                        // 10 踊り場（平ら、解放）
    ],
    bossRest: 4,
    boss: S6BOSS0 ? { b: 'teiso', mood: 'boss', arrive: 'pass', look: 'deshi', ov: { tempo: 0.96, pause: [0.3, 0.5], delay: 0.3, parry: 0.24, brk: 1.35, dmg: 2.12, phases: 2, away: 0.4, read: 0.4, counter: 0.24 } }   /* ?s6boss=0：前の仮のボス */
      : { b: 'naginata', mood: 'boss', arrive: 'pass', look: 'kashira', role: 'miya:kashira', kata: ['n_hasso', 'n_mawashi', 'n_ishi', 'n_mawa2'],
        mod: { type: 'glint', phase: 1, lead: 0.55 },   // 第一形＝夕日を返す刃（docs/151）：構えの長さは揺らす（溜め・遅らせ）が、刃が西日を返す閃きは打ちの 0.55 秒前に必ず来る＝構えは嘘をつき、光は嘘をつかない
        mod2: Q.get('s6p2') === '0' ? null : { type: 'drop2', land: 1.4, lead: 24, look: Q.get('s6look2') === '0' ? null : { a: { dur: 1.0, fwd: 22, up: -0.5, side: 0.3, bx: 1, lookFwd: 10, lookY: -2.5, fit: 1, fov: 38 }, b: { back: 4.6, up: 4.0, aim: 0.8, fov: 40 } } }   /* 見下ろし（docs/151 §10）：a＝段の足元の先（主の待つ所の約 10m 向こう、主の足元の約 4m 上）から段を振り返る 1.0 秒（主が跳び降りて段の下に立つ）。b＝主人公の背の側の画で縁から着地まで */,   /* ?s6p2=0：第二形の落ちる仕掛けを切る（確かめ用） */   // 第二形＝段の下へ落ちて待つ（docs/137 §3.6）：主は段の下へ跳び、主人公が縁で跳んで追う。着地から 1.4 秒は打たない。いつも主人公が上
        ov: { tempo: 0.96, pause: [0.3, 0.5], delay: 0.3, parry: 0.21, brk: 1.0, dmg: 1.95, phases: 2, away: 0.4, read: 0.4, counter: 0.2 } },   // 難しさ（docs/151 §4）：S1 の主と S2 の主の間へ（薙刀の体は定速会の体より手が長く速い＝被害・構えの間・弾き返しを下げた）。宮守の頭（docs/151、kumi.js の kashira）。旧：宮守の頭（仮）：体は T（定速会の体。EA は体の役が合う時だけ role を読む）。阿吽は S5 に残す（EA docs/139 §6）。型と得物は EA・EB の頭の設計で差し替える   // 段の主（仮。EA・EB の主の設計が来たら差し替える）
  };
  // 坂の決まり：下りの帯（勾配 < 0）の組だけ、打ちと打ちの間を 0.85 倍（予兆の長さは変えない）
  if (Q.get('slope') !== '0') { const segs = STAGE6.terrain.segs, gOf = (k) => { const sg = segs.find((x) => x.fight === k); return sg ? sg.g || 0 : 0; };
    STAGE6.sets.concat([{ foes: [STAGE6.boss] }]).forEach((st, k) => { if (gOf(k) < 0) for (const fo of st.foes) fo.sc = Object.assign({}, fo.sc, { pause: 0.85 }); }); }
  const DEFS = { 1: STAGE1, 2: STAGE2, 3: STAGE3, 4: STAGE4 };
  DEFS[5] = STAGE5;
  DEFS[6] = STAGE6;   // ステージ6（docs/137 §3）。遊ぶ順は S.order（1 → 6 → 2 → …）   // ステージ5（docs/78 §37）。ステージ3・4と同じ表を触らないよう、別の行で足す
  // ───── ステージ7「甍の道」（ST7 の節。docs/137 の ST7）─────
  // 寺町の瓦屋根を上り、丘の上の本堂の大屋根へ（宵の終わり → 月と速い雲の夜、雨の前）。遊ぶ順は S3 と S4 の間（仮。順の表は ST6 の持ち分）。番号は 7 のまま（保存の鍵を変えない）。
  //   敵はまだ今の敵（b と look）で組む。各組の役（role＝[勢力.型, …]、人の順）は差し替えの鍵：EA の勢力（docs/139 §6：主は猫足、混ざるのは宮守）・EB の動きの表が来たら、役から引いて置き換える（docs/137 ST7 §6）。
  //   難度：S3 と S4 の間（LIFT +0.5、主は約 21%）。被害の倍率（dmg）は S3 の同じ組と S4 の同じ組の間に置いた仮の値。curve_bot で合わせ直す。
  //   型：峠越え（組6、今は siege の前から＋突風の解放で代える。上りと棟の解放は ST6 の高低差が来てから）、降り打ち（組8・主の第一形、今は猫足の前からで代える。EB の「屋根から降りる」が来てから）
  const STAGE7 = {
    n: 7, id: 'iraka', title: '甍の道', ready: true,   // 統括 2026-12-13（QA 第 21 巡：種 7・11・13 × 殻あり・なしの 6 回ともクリア、止まり 0）：遊ぶ順に入れる（1 → 6 → 2 → 3 → 7 → 4 → 5）。前は 2026-12-10 の作りかけの扱い。docs/154 §24
    wind: { start: 0.45, perSet: 0.015, boss: 0.65 },   // S3 の終わり（0.7）と S4 の始め（0.6）の間。屋根の上は吹きさらし
    // 高低差（docs/137 §2、R.terrain）：川岸 0m → 本堂の大屋根 約 +31m の上り。戦いの帯は勾配一定（上りは 0.02〜0.05）、帯の間は「甍の波」（棟を越える ±0.12 の上下）と、
    //   上の屋根へ跳び上がる段（step、dh＋）。組 6（峠越え）の帯は急な上り 0.07、帯の終わりのすぐ先が棟（頂）で、向こうへ下る。主の前に山門 → 大屋根の大きな段（＋2.6m）
    terrain: { lanes: [{ fight: 5, side: 1, x: 5.6, w: 1.4, dy: 1.0, dyAfter: -1.0, ridgeAt: 64, pre: 0, post: 0 }],   /* 棟（帯の始まりから 64m）：帯が伸びている間、主人公の表の位置は帯の終わり −9m＝61m に留まる＝棟の手前（相手が上）。守りが解けると（onRelease の ridge。帯の fightK 1 が峠の帯の印＝減速はしない）伸びが止まり、棟を越えて並走の屋根が一段下（−1.0）＝相手が下 */   /* 並走の高い屋根（組 6、道の +x 側、|x| 5.6〜7.0、道より 1.0m 高い）。相手はその上を走る（EB の T.lane / T.laneAt）。stage7.js の attachLane が形を作る */
      fightSec: 12, stretchAll: true, stretchLead: 9,   /* 帯の勾配は戦いの長さだけ伸びて上りに足される（human の通しで約 2900m）ので、帯の勾配は 0.008〜0.012 と緩く（§25） */ segs: [   /* stretchLead：帯の終わり（組 6 では棟）を主人公の前 9m に保つ＝相手（3〜5m 先）が棟の手前の斜面に立つ */
      { k: 'flat', len: 30 }, { k: 'slope', len: 70, g: 0.008, fight: 0 }, { k: 'slope', len: 10, g: 0.04 },
      { k: 'slope', len: 70, g: 0.01, fight: 1 }, { k: 'slope', len: 10, g: 0.04 },
      { k: 'slope', len: 70, g: 0.01, fight: 2 }, { k: 'slope', len: 10, g: 0.04 },
      { k: 'slope', len: 70, g: 0.012, fight: 3 },
      { k: 'flat', len: 10 }, { k: 'slope', len: 9, g: 0.12 }, { k: 'slope', len: 9, g: -0.12 }, { k: 'slope', len: 9, g: 0.12 }, { k: 'slope', len: 9, g: -0.12 }, { k: 'slope', len: 12, g: 0.05 }, { k: 'step', dh: 1.6 },   // 組 5 の前の谷：甍の波 → 上の屋根へ跳び上がる段
      { k: 'slope', len: 70, g: 0.008, fight: 4 }, { k: 'slope', len: 10, g: 0.04 },
      { k: 'flat', len: 70, fight: 5, fightK: 1 }, { k: 'slope', len: 18, g: 0.25 }, { k: 'slope', len: 22, g: -0.25 }, { k: 'flat', len: 8 },   // 組 6（統括の判定 2026-12-11）：帯は平ら。脇に一段高い屋根（lanes、dy +1.0）を並べ、相手はその上を並走する＝相手が上（守る）。帯の先の峠は景色（戦いの外で越える）
      { k: 'slope', len: 70, g: 0.01, fight: 6 }, { k: 'slope', len: 10, g: 0.03 },
      { k: 'flat', len: 70, fight: 7 }, { k: 'slope', len: 10, g: 0.04 },   // 組 8 降り打ち：平ら（相手が脇の高い段から降りる。ledges）
      { k: 'slope', len: 70, g: 0.012, fight: 8 }, { k: 'slope', len: 10, g: 0.04 },
      { k: 'slope', len: 70, g: 0.012, fight: 9 },
      { k: 'flat', len: 10 }, { k: 'slope', len: 9, g: 0.12 }, { k: 'slope', len: 9, g: -0.12 }, { k: 'slope', len: 16, g: 0.10 }, { k: 'step', dh: 2.6 },   // 主の前の谷：山門の屋根 → 本堂の大屋根
      { k: 'flat', len: 140, fight: 10 }, { k: 'flat', len: 400 } ],
      // 脇の高い段（降り打ち）：屋根の上の越屋根（煙出しの小屋根、高さ 1.6m・長さ 5m・道の脇 x 2.6〜4.0）。fight＋at（帯の始まりからの m）→ s は下で出す。組 8 の帯に 4 つ（鳶の客）・組 9・組 10 の帯の頭に 1 つずつ（EB の跳び降り突き・坂の上から唐竹、2026-12-11）・主の帯に 4 つ（帯の頭 8・30m＝第一形の降り、60・100m＝戦いが長引いた時・第二形の降り。帯が伸びると主人公は帯の終わり −9m に留まるので、それより手前に置く）
      ledges: [[7, 10, 1], [7, 24, -1], [7, 38, 1], [7, 52, -1], [8, 14, -1], [9, 14, 1], [10, 8, 1], [10, 30, -1], [10, 60, 1], [10, 100, -1]].map(([fight, at, side]) => ({ fight, at, side, h: 1.6, len: 5, x0: 2.6, x1: 4.0 })) },
    windDir: [1, 1, 1, 1, 1, -1, -1, -1, 1, 1, 1],   // 海から丘へ＝上りでは追い風。組6〜8 は棟の向こうの吹き返しで向かい（転）
    q: [['third'], ['lee'], ['nidan', 'third', ''], ['', 'close'], ['far'], [''], ['riposte', 'ambush'], [''], ['nidan', 'third'], ['riposte'], ['nidan']],
    restart: [0, 5, 10],   // RL の上書きで [0] になる（docs/134）
    sets: [
      { role: ['neko.koneko'], foes: [N({ tempo: 1.04, delay: 0.3, dmg: 1.322, parry: 0.12 }, 'front', { side: -1, look: 'nekoG' })] },                                                                                  // 1 子猫（川岸の倉の屋根。1 対 1）
      { role: ['neko.ogi'], foes: [T({ tempo: 1.02, pause: [0.38, 0.62], dmg: 1.389, parry: 0.14, delay: 0.18 }, 'pass', { look: 'sumi' })] },                                                                     // 2 扇（後ろの屋根から。閉じた時だけ打つ）
      { role: ['neko.koneko', 'neko.yanebashiri', 'miyamori.naginata'], foes: [N({ tempo: 1.04, delay: 0.3, dmg: 1.3, parry: 0.12, ukk: { p: 0.45 } }, 'front', { side: -1, look: 'nekoG' }), N({ tempo: 1.0, delay: 0.4, dmg: 1.32, parry: 0.14 }, 'front', { path: WAIT, side: 1, look: 'nekoS' }), O({ dmg: 1.36 }, 'front', { path: WAIT, side: -1, look: 'moegi' })] },   // 3 子猫＋屋根走り＋薙刀（EA docs/139 §6 の直し bd9af41）：低く速い二人の半拍のずれの後に、高く掲げた大回し。長屋の上り
      { role: ['neko.yanebashiri', 'miyamori.ishidan'], foes: [N({ tempo: 1.0, delay: 0.42, dmg: 1.456, parry: 0.16 }, 'front', { side: 1, look: 'nekoM' }), N({ tempo: 0.98, delay: 0.44, dmg: 1.478, parry: 0.18 }, 'front', { path: WAIT, side: -1, look: 'nekoS' })] },   // 4 屋根走り（上の棟から降りる）＋石段番（下の屋根で待つ）：降りる一拍を見てから前を受ける
      { role: ['neko.bangasa', 'miyamori.hoko'], rest: 4, restLook: { up: 7, lift: -0.3, fov: 6, ahead: 8 }, foes: [N({ tempo: 1.0, delay: 0.4, dmg: 1.55, parry: 0.18 }, 'front', { side: 1, look: 'nekoM' }), T({ tempo: 0.98, pause: [0.36, 0.58], dmg: 1.58, parry: 0.18, delay: 0.24 }, 'front', { path: WAIT, side: -1, look: 'kawara' })] },                                                                                                                 // 5 番傘＋鉾持ち。前に谷（甍の波の向こうに五重塔。月の前に塔の影が重なる距離）
      { role: ['miyamori.naginata'], foes: [T({ tempo: 1.04, pause: [0.22, 0.4], delay: 0.3, dmg: 1.42, parry: 0.16 }, 'front', { side: 1, look: 'kaki', mod: { type: 'siege', count: 4, release: 'gust', ridge: 1 } })] },          // 6 峠越え（EB、docs/140 §14）：上りで 4 太刀守り切る → 突風で解く → 解きの合図（combat が R.terrain.onRelease を呼ぶ）で主人公が段を越えて棟へ＝相手が下＝崩す：薙刀が上（棟の側）から打ち下ろす（仮：前からの守り 5 太刀 → 突風で解放）
      { role: ['neko.ogi', 'miyamori.musha'], foes: [T({ tempo: 0.98, pause: [0.34, 0.54], dmg: 1.35, parry: 0.18, delay: 0.26 }, 'pass', { look: 'kawara' }), N({ tempo: 0.96, delay: 0.46, dmg: 1.37, parry: 0.22 }, 'front', { path: WAIT, side: 1, look: 'nekoB' })] },   // 7 扇＋武者：どちらも「止め」を読む（土蔵の屋根）
      { role: ['neko.yanebashiri'], foes: [N({ tempo: 0.98, delay: 0.36, dmg: 1.456, parry: 0.18, brk: 1.1 }, 'front', { side: -1, look: 'nekoS' })] },                                                                    // 8 降り打ち：屋根走りが一段上の屋根から降りて打つ（初出は 1 対 1・易しめ。仮：猫足の前から）
      { role: ['neko.kusarigama', 'miyamori.naginata'], foes: [I({ dmg: 1.512, parry: 0.22 }, 'front', { side: 1, look: 'sabi' }), N({ tempo: 0.94, delay: 0.5, dmg: 1.68, parry: 0.24, brk: 1.1 }, 'front', { path: WAIT, side: -1, look: 'nekoG' })] },   // 9 鎖鎌＋薙刀（最難：溜めの長さが二つ並ぶ。寺の回廊の屋根）
      { role: ['neko.maneki_deshi'], foes: [N({ tempo: 0.94, delay: 0.48, dmg: 1.658, parry: 0.22, brk: 1.2, read: 0.45 }, 'front', { side: 1, look: 'nekoB' })] },                                                         // 10 頭：招きの弟子（大屋根の手前。解放）
    ],
    bossRest: 5,   // 主の前の谷（山門 → 大屋根の跳び上がり）
    boss: { role: 'boss7', b: 'neko', mood: 'boss', arrive: 'front', look: 'muku', mod: { type: 'kata', phase: 1, ov: { ward: 0.4 } },   // 仮：主は EA・EB の設計を待つ（第一形＝降り打ち、第二形＝大屋根の上の渦）。今は猫足の土台
      ov: { tempo: 0.92, delay: 0.5, parry: 0.28, brk: 1.4, dmg: 1.9, phases: 2, away: 0.5, read: 0.5, counter: 0.3 } },
  };
  { const T7 = STAGE7.terrain, A = {}; let s = 0; for (const sg of T7.segs) { if (sg.k === 'step') { s += sg.dh <= -1 && sg.stairs !== false ? Math.max(1, Math.round(-sg.dh / 0.3)) * 0.36 : 0.5; continue; } if (sg.fight != null && A[sg.fight] == null) A[sg.fight] = s; s += sg.len; }   /* 帯の始まりの道のり（terrain.js の build と同じ数え方） */
    for (const l of T7.ledges) l.s = A[l.fight] + l.at; }
  if (Q.get('st7') !== '0') DEFS[7] = STAGE7;   // ?st7=0 でステージ7を外す（前の 5 つだけ）
  // 負けたらステージの 1 戦目から（オーナー、docs/01 2026-12-10、docs/134）：途中の区切り（組6・ボス前）をやめる。例外は有料の「続き」の品だけ（js/cont.js）。?rl=0 で前の [0, 5, 10]
  const RL = Q.get('rl') !== '0';
  if (RL) for (const n in DEFS) DEFS[n].restart = [0];

  // ───────────────────────── 難度曲線（docs/92 §5） ─────────────────────────
  // 目標の負け率（human bot、その戦いだけを切り出して 1 回。bot の腕は仮定）：導入 → 習熟 → 試練 → 解放（組10 で一度下げる）→ 谷 → ボス。
  //   ステージの最初の組は前のステージの組10 より易しく、ステージが進むほど全体を少し上げる。新しい型の初出は単体で、試練の山より低く（安全に見せる）。
  //   CURVE＝その目標に合わせた「受ける被害」の倍率（tools/curve_tune.js で探した値。表の dmg に掛ける）。?nocurve で掛けない（測る用）
  const ARC = [0.008, 0.012, 0.018, 0.022, 0.026, 0.03, 0.034, 0.04, 0.048, 0.026], LIFT = { 1: 0, 2: 0.002, 3: 0.004, 4: 0.006, 5: 0.008 }, BOSS = { 1: 0.16, 2: 0.18, 3: 0.19, 4: 0.24, 5: 0.27 };
  const NEWMOD = { siege: 1, beat: 1, duo: 1, joust: 1, throw: 1, dark: 1, iai: 1, kata: 1 };
  const curveTarget = (n, f) => { if (f.boss) return BOSS[n] || 0.15; if (f.mod && f.mod.type === 'renzan') return 0.01;
    let t = (ARC[f.set] || 0.03) + (LIFT[n] || 0); if (f.foe > 0) t *= 0.7; if (f.mod && NEWMOD[f.mod.type]) t = Math.min(t, 0.025); return t; };
  const CURVE = {};   // tools/curve_tune.js の出力（300 回、seed 5。2 周目 2026-12-07：回り斬りの間・乱れ・凪の連斬・風の符号・問いと起承転結を入れた後に探し直した＝起の素直な 2 手で易しくなった分、倍率が上がった）。1 周目の注：ボスは被害の段差（何太刀で倒れるか）で目標に合わせ切れないので、手で段を選んだ。通し（tools/curve_bot.js）で目標を大きく越えた組は手で下げた（docs/92 §5）
  CURVE[1] = [1,1.325,1,1.4,1,1.325,1.024,1.325,1.1,1.434,1.134,1.489,0.669,1.0];
  CURVE[2] = [1.0,1.216,1.325,1,1,1.161,1.544,1.763,0.559,0.874,1.544,0.874,1.325,1.216,1,1.45];
  CURVE[3] = [1.216,1,1.325,0.9,1.052,1.325,1.544,1.3,1.134,1.2,1.147,1.352,1.434,1.434,1.079,1,1.27];
  CURVE[4] = [1.2,1.15,1.325,0.669,1,1,0.846,0.95,1.325,1.325,1.0,1.106,1.0,1.0,1.0,0.8,0.8,1.1];   // 2 周目：組8〜ボスの山は問い・型の重ね（闇×突風・闇×二段・硬い構え×三拍目・懐）で作り、倍率は越えた所を下げるだけ（組8-1 0.9・組9-2 0.8、組8-2・組9-1 は 1）。ボスは段差で手選び
  CURVE[5] = [0.85,1,1.15,0.888,1.052,1,0.86,1,1.216,1.27,1.325,1.298,1,0.888,1,1.544,1,1.3];
  const applyCurve = (def) => { const k = CURVE[def.n]; if (!k || Q.has('nocurve')) return; let i = 0;
    for (const st of def.sets.concat([{ foes: [def.boss] }])) for (const fo of st.foes) { const m = k[i++]; if (m && fo.ov) fo.ov = Object.assign({}, fo.ov, { dmg: (fo.ov.dmg || 1) * m }); } };

  // ───────────────────────── 技の解放（クリアしたステージ → 技） ─────────────────────────
  const UNLOCKS = { 1: 'mawari', 2: 'kazenori', 3: 'kuzushi', 4: 'iaigiri' };   // 3・4＝居合の二つの抜き（docs/110 §5、docs/118）   // ステージ2の定義は別の担当。noteClear(2) が呼ばれれば風乗りが開く
  const SKILLS = ['mawari', 'kazenori', 'kuzushi', 'iaigiri'], TEACH_KEY = { mawari: 'mawari', kazenori: 'kaze' };   // 教えの印の名（combat.js の hold の kind）
  for (const n in UNLOCKS) if (P.cleared[n] && !P.skills[UNLOCKS[n]]) P.skills[UNLOCKS[n]] = 1;   // 居合の前にステージ 3・4 をクリアしていた保存にも、崩し切り・居合切りを渡す（書くのは次の保存の時。docs/118）
  const skillOver = () => { const v = Q.get('skills'); if (v === null) return null; const o = {}; if (v === 'all') SKILLS.forEach((k) => { o[k] = true; }); else v.split(',').forEach((k) => { if (SKILLS.includes(k)) o[k] = true; }); return o; };

  // ───────────────────────── エンドレス「環」 ─────────────────────────
  // 1 層＝5 戦。戦いはステージ1の敵（STAGE1.sets の先頭の相手）を巡り、層の最後はボス（3 層ごと＝駅の前）か番太の右腕。層が上がるほど：予兆を少し短く（下限は 0.8 倍。弾きの窓と予兆の下限は変えない）、
  //   滑りの間を短く、被害を重く、相手の体幹の戻りを早く、退きを遠く、そして**技以外で削れる量（ward）を減らす**。ward は隠れた倍率（画面に出さない）。回り斬り・風乗りの太刀は ward を受けない。
  const RING = { per: 5, station: 3, layers: 30, pool: [0, 1, 2, 3, 5, 7, 4, 6, 9], w0: +Q.get('ringw') || 0.06, skL: Q.has('ringskl') ? +Q.get('ringskl') : 0.15, sk1: 0.2 };   // w0＝1 層目の守りの倍率（技以外で削れる量）。?ringw= は測る用
  const ringFoe = (k) => {
    const L = Math.floor(k / RING.per), pos = k % RING.per, last = pos === RING.per - 1, boss = last && L % RING.station === RING.station - 1;
    const base = boss ? STAGE1.boss : last ? STAGE1.sets[9].foes[0] : STAGE1.sets[RING.pool[(k - L) % RING.pool.length]].foes[0];
    const l = Math.min(L, 12), foe = Object.assign({}, base, { arrive: pos === 0 ? 'front' : base.arrive === 'pass' || pos % 2 === 1 ? 'pass' : 'front', path: null });
    foe.ov = Object.assign({}, base.ov, { ward: Math.max(RING.w0 * 0.4, RING.w0 * (1 - 0.06 * l)), regen: 1 + 0.1 * l, stall: 18, sk: Math.max(RING.sk1, 1 - RING.skL * L) });   // sk＝技（回り斬り・風乗り）の削りの倍率。層が進むと効きが落ち、崩し切り（待ち手は一撃で倒れる）が要る（docs/118）
    foe.sc = { tempo: Math.max(0.8, 1 - 0.02 * l), pause: Math.max(0.6, 1 - 0.04 * l), dmg: Math.min(1.5, 1 + 0.04 * l), away: 0.02 * l, hop: 0.1 * l };
    return foe;
  };
  const ringDef = () => { const sets = []; for (let k = 0; k < RING.per * RING.layers; k++) sets.push({ foes: [ringFoe(k)] }); const boss = sets.pop().foes[0], restart = [];
    for (let k = 0; k < sets.length; k += RING.per * RING.station) if (!RL || !k) restart.push(k);   // エンドレスも 1 層目から（docs/134 §3。?rl=0 で前の 3 層ごとの駅）
    return { n: 1, id: 'ring', title: '環', ring: true, wind: { start: 1, perSet: 0, boss: 1 }, restart, sets, boss }; };

  // ───────────────────────── 口 ─────────────────────────
  const S = R.stages = {
    defs: DEFS, max: 1, save: write, rl: RL, rlHeal: Q.get('rl') === 'heal',   // ?rl=heal：ボス戦で負けた時、1 挑戦に 1 回だけボス戦から（試し。docs/134 §7）
    progress: P, rec, ring: false, RING,
    saved: () => saveOk,
    cleared: (n) => !!P.cleared[n],
    // 技：解放済みか（?skills で上書き）／まだ教えていない技（combat.js の skillTeach）／教えた印
    skills: () => { const o = skillOver(); if (o) return o; const r = {}; SKILLS.forEach((k) => { r[k] = !!P.skills[k]; }); return r; },
    toTeach: () => { const sk = S.skills(), r = {}; SKILLS.forEach((k) => { if (!TEACH_KEY[k]) return; r[TEACH_KEY[k]] = sk[k] && !P.shown[TEACH_KEY[k]] ? 1 : 0; }); return r; },
    basicTaught: () => !!(P.shown.cut || P.cleared[1]),   // 基本の教え（弾き・斬りの指の形）は一度きり。ステージごとに読み直すので、保存で覚える（docs/78 §38）
    taught: (kind) => { if (!P.shown[kind]) { P.shown[kind] = 1; write(); } },
    // 環：ステージ1をクリアしたら開く（?ring は確かめ用にいつでも）。到達した層（P.ring.best＝負けずに越えた層の数）
    ringNeed: 3, ringOpen: () => !!P.cleared[3],   // docs/110 §8 S-6：エンドレスはステージ 3 クリア（崩し切りを手に入れた時）で開く。ホーム・ステージ選択の「開け方」の文は ringNeed を読む（docs/118：環は崩し切りが要る数）
    ringBest: () => P.ring.best,
    ringReach: () => (P.ring.fights > 0 ? Math.min(P.ring.fights + 1, RING.per * RING.layers) : 0),   // 届いた最高の戦目（docs/131 X5：画面は「層」を出さず「戦目」だけ）
    // 保存の次に遊ぶステージ（クリア済みの次。無ければ最後のステージ）
    //   定義の無い番号は飛ばす（ステージ 4 が無い間も 5 へ進める）。全部クリア済みなら 1（周回。技は残る）
    next: () => { for (const n of S.order()) if (!P.cleared[n]) return n; return S.order()[0] || 1; },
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
  S.kumiOf = (d) => { const def = S.current; if (!def || !d) return null; const st = d.set < def.sets.length ? def.sets[d.set] : { foes: [def.boss] }, f = st && st.foes[d.foe]; return (f && f.role) || null; };   // 雑魚の型の鍵（docs/139、chars.js の C.wear・setLook が読む）
  S.lookOf = (d) => { const def = S.current; if (!def || !d) return null; if (d.look) return d.look;   /* 交互の 2 人（docs/92）：残った方の見た目 */ const st = d.set < def.sets.length ? def.sets[d.set] : { foes: [def.boss] }, f = st && st.foes[d.foe]; return (f && f.look) || null; };
  S.max = Math.max(...Object.keys(DEFS).map(Number));
  // 高さの理（統括 2026-12-10、docs/137 §2.6.1・§6 ⑤）：世界の法則として全ステージで同じ。二人の足元の高さの差 dh（相手 − 主人公、R.terrain.dh()）が th 以上の時、
  //   高い側の斬りの崩しを hiBrk 倍、低い側が受ける被害を loDmg 倍にする。予兆の長さと窓には効かせない。値はこの 1 か所だけに置き、combat.js（EB）・ST6・ST7 が読む
  S.HEIGHT_LAW = { th: 0.8, hiBrk: 1.25, loDmg: 1.15 };
  // 遊ぶ順の表（docs/137 §5.0）：番号（保存の鍵・?stage・技の解放）と遊ぶ順を分ける。新しいステージ 6・7 を間に挟む（統括の決定：1 → 6 → 2 → 3 → 7 → 4 → 5）。
  //   定義の無い番号は飛ばす（ステージ 6・7 の定義が来るまでは前の 1〜5 と同じ）。?order=0 で前の 1〜5 の順（6・7 は ?stage=6/7 でだけ入れる）。終幕は順の最後（5）
  const ORDER = Q.get('order') === '0' ? [1, 2, 3, 4, 5] : [1, 6, 2, 3, 7, 4, 5];
  //   作りかけ（統括 2026-12-10）：DEFS[n].ready === false のステージは遊ぶ順に出さない（地図・次・番号に出ない）。?stage=n では入れる。?ready=all で順にも出す（確かめ用）
  const READY_ALL = Q.get('ready') === 'all' || Q.has('dev') || (() => { try { return localStorage.getItem('kazekiri.devall') === '1'; } catch (e) { return false; } })();   // 開発者モード（home.js の DEVALL）は作りかけの 6・7 も順に出す
  S.order = () => ORDER.filter((n) => DEFS[n] && (DEFS[n].ready !== false || READY_ALL));
  S.pos = (n) => { const i = S.order().indexOf(+n); return i < 0 ? +n : i + 1; };   // 画面の「ステージ ◯」（順の位置。表に無い番号はその番号）
  S.after = (n) => { const o = S.order(), i = o.indexOf(+n); if (i >= 0) return i + 1 < o.length ? o[i + 1] : null;   // 次に遊ぶステージ（最後なら null）
    const j = ORDER.indexOf(+n); if (j < 0) return null; for (let k = j + 1; k < ORDER.length; k++) if (o.includes(ORDER[k])) return ORDER[k]; return null; };   // 作りかけ（順に出ていない）の n は、元の順の表の位置から次を探す（?stage=6 をクリアしたら 2 へ。docs/143 §2）
  S.before = (n) => { const o = S.order(), i = o.indexOf(+n); return i > 0 ? o[i - 1] : null; };
  S.last = () => { const o = S.order(); return o[o.length - 1]; };

  // ?stage の既定：指定が無ければ保存の次のステージ。?stage=0 は旧の 3 戦。定義の無い番号も旧の 3 戦（世界の昼夜は mat.js が ?stage=1 の時だけ昼）
  // 環（?ring）：世界はステージ1のまま（?stage=1。昼の街・風の強さ 1 から）、敵と規則だけ環にする
  // 全部のステージをクリアした後は、行き先の指定が無ければエンドレスで開く（ホームの主の「はじめる」がエンドレスになる。docs/125 §14）。ステージは「ステージ」の入口から選べる
  if (!Q.has('stage') && !Q.has('ring') && !Q.has('dojo') && S.ringOpen() && S.order().every((n) => P.cleared[n])) Q.set('ring', '1');
  if (Q.has('ring') && !Q.has('stage')) { Q.set('stage', '1'); if (!Q.has('wind')) Q.set('wind', '1'); }
  if (Q.get('stage') === '4' && !Q.has('mirf')) Q.set('mirf', '24');   // ステージ4：夜の映り込みで街を描く先を 65m → 30m → 24m に（docs/78 §39）（三角形の予算。足場やシートの映りは近くだけ。main.js の MIRF が読む）
  if (Q.get('stage') === '4' && !Q.has('wind')) Q.set('wind', '0.6');   // ステージ4は風が強い所から（wind_state.js が起動時にこの値を読む）
  if (!Q.has('stage')) Q.set('stage', String(S.next()));
  const q = +Q.get('stage') || 0;
  S.n = DEFS[q] ? q : 0;
  S.ring = Q.has('ring') && S.n === 1;
  S.current = S.ring ? ringDef() : (DEFS[S.n] || null);
  // 修練（docs/118）：?dojo=<技の id> で、ステージ1の世界に木人を一体（倒れない＝combat.js の o.dojo。見た目は iai.js、画面は dojo.js）。記録は残さない
  if (Q.has('dojo') && S.n === 1 && !S.ring) { const b = STAGE1.sets[0].foes[0], F = () => Object.assign({}, b, { arrive: 'front', look: 'plain', ov: Object.assign({}, b.ov, { dmg: 0.4, read: 0, counter: 0, parry: 0, delay: 0.25, pause: [0.8, 1.3] }) });
    S.dojo = Q.get('dojo') || 'hajiki'; S.current = { n: 1, id: 'dojo', title: '修練', dojo: true, wind: { start: 0, perSet: 0, boss: 0 }, windDir: [0, 0], restart: [0], sets: [{ foes: [F()] }], boss: F() };
    for (const k of ['noteTry', 'noteReach', 'noteDeath']) S[k] = () => {}; S.noteClear = () => null; S.toTeach = () => ({}); S.basicTaught = () => true; }
  if (S.current && !S.ring) applyCurve(S.current);   // 環はステージ1の素の値のまま（環の調整は docs/78 §34）
  S.curveTarget = curveTarget; S.CURVE = CURVE;
})();
