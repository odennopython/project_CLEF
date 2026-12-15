// run.js：ステージの途中で出ても、進みを失わない（RV、docs/159。オーナー 2026-12-12「一時停止でホーム行ったらステージ内の連勝ストップするくない？」、統括の決め docs/01）。
//   前：区切りは 1 戦目だけ（docs/134）。一時停止 → ホームで出ると、ホームの「つづきから」は 1 戦目からになり、倒した組の連なり・風の段・その時の体力が全部消えた。
//   今：出る時（一時停止の「ホーム」・画面が隠れた・閉じる）に、今いる組と、その時の体力・命 ＋1 と続きの品を使ったか・風の段・この挑戦の取り分（meta.run）を
//       'kazekiri.run.v1' に保存する（savekeep.js の控えと検めの作りのまま）。ホームの「つづきから」は、その組の始めから、減ったままの体力で再開する。
//       折衷（オーナー「うまく折衷案を」・統括 2026-12-12）：
//         ・戦いの外（倒した後の間・次の相手の登場の間）で出た時：その場の状態のまま、次の戦いの手前から（得も損も無い）。
//         ・戦いの最中に出た時：その戦いの始めから。相手の体幹（崩れの量）・ボスの第何形か・主人公の減った体力・命 ＋1 の使用は出た時の値を戻す。
//           位置と間合いだけ戦いの始めへ（始めの構え合いの間はふだん通り＝いきなり打たれない）。一閃・凪などの途中の状態は持ち越さない。
//         戦い直しが無いので、倒した相手の取り分が二重になる事も無い。負けの抜け道にしない：負けた時・クリアした時・別の挑戦を始めた時・「やり直す」で消す。
//   ステージだけ（環・修練は対象外）。?run=0 で前の作り（保存も再開もしない）
(() => {
  'use strict';
  const R = window.RIDE = window.RIDE || {}, Q = R.query = R.query || new URLSearchParams(location.search);
  const KEY = 'kazekiri.run.v1', ON = Q.get('run') !== '0';
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const ok = (o) => isObj(o) && o.v === 1 && Number.isFinite(o.stage) && Number.isFinite(o.set) && Number.isFinite(o.ei0) && Number.isFinite(o.P) && o.P >= 0 && o.P < 100;
  const K = () => window.KZKEEP;
  const read = () => { try { if (K()) return K().read(KEY, ok); const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return ok(o) ? o : null; } catch (e) { return null; } };
  const write = (o) => { try { const s = JSON.stringify(o); if (K()) K().write(KEY, s); else localStorage.setItem(KEY, s); return true; } catch (e) { return false; } };
  const clear = (why) => { try { if (K()) K().remove(KEY); else localStorage.removeItem(KEY); } catch (e) { /* */ } RN.last = why || ''; };
  const C0 = () => R.combat;
  const camCut = () => { try { const c = window.__slice && window.__slice.cam; if (c && c.cut) c.cut(); } catch (e) { /* */ } };   // カメラを遊びの置き場へぴたりと置く（なじませの補間をしない。QA Q13）
  const SG = () => (R.stages && R.stages.current ? R.stages : null);
  const RN = R.run = { on: ON, pending: null, last: '', stat: { saved: 0, resumed: 0, cleared: 0 } };
  // 今の挑戦を保存してよいか：ステージの遊びの最中（登場・戦い・一時停止）。負けの後・クリアの後・終わった後は保存しない
  const live = () => { const S = SG(), C = R.combat, Sm = C && C.sim && C.sim(), F = C && C.FIGHTS; if (!ON || !S || S.ring || S.dojo || !Sm || !F || Sm.done) return null;
    const ph = R.state && R.state.phase; if (ph !== 'duel' && ph !== 'intro') return null; if (Sm.fightOver && !Sm.fightOver.won) return null; if (Sm.rv) return null;   // 命 ＋1 の待ちの間は保存しない（倒れた瞬間を持ち越さない）
    return { S, Sm, F }; };
  RN.save = (why) => { const x = live(); if (!x) return false; const { S, Sm, F } = x;
    const down = /^(falling|victory)$/.test(Sm.mode) && !Sm.fightOver, fin = (Sm.phase | 0) >= ((Sm.E && Sm.E.phases) || 1), turn = down && !fin;   // turn：ボスの形の替わりの倒れ（次の形から）
    const won = !!(Sm.fightOver && Sm.fightOver.won) || (down && fin), before = !won && /^(intro|arrive)$/.test(Sm.mode);   // 戦いの外：倒した後の間（とどめの倒れ・残心を含む）／次の相手の登場の間
    const ei = won ? Math.min(F.length - 1, Sm.ei + 1) : Sm.ei, out = won || before;
    const M = R.meta && R.meta.run ? JSON.parse(JSON.stringify(R.meta.run)) : null;
    const o = { v: 1, stage: S.n, set: F[ei].set, ei0: ei, at: out ? 'out' : 'fight', P: Math.max(0, Math.min(99, +Sm.p.P || 0)), life: Sm.lifeUsed === true ? 1 : Math.max(0, Sm.lifeUsed | 0),   /* 命を使った回数（神器刀は 2 回まで。2026-12-15。旧は真偽） */ cont: !!Sm.contUsed, heal: !!Sm.healUsed,
      B: out || turn ? 0 : Math.max(0, Math.min(99, +Sm.e.B || 0)), phase: out ? 1 : ((Sm.phase | 0) || 1) + (turn ? 1 : 0), wind: R.wind ? +R.wind.level || 0 : null, run: M, why: why || '', t: Date.now() };
    { const Lm = C0() && C0().live && C0().live.M; if (Lm) { o.tier = Lm.tier | 0; o.mom = +Lm.mom || 0; } }   // 勢いの段と量（命の帯の左の ▲・曲のテンポ・光・カメラの段。QA Q12）
    if (write(o)) { RN.stat.saved++; return o; } return false; };
  RN.peek = () => (ON ? read() : null);   // どのステージかを問わず（ホームの行き先）
  RN.get = (n) => { if (!ON) return null; const o = read(); return o && String(o.stage) === String(n) ? o : null; };
  RN.clear = (why) => { if (read()) RN.stat.cleared++; clear(why); };
  // 再開：home.js が startHere(組) の前に呼ぶ。最初の fightStart（その組の始めの戦い）で、体力・使った物・風・取り分を戻す
  RN.resume = (o) => { RN.pending = o; };
  const apply = (o) => { const C = R.combat, Sm = C && C.sim && C.sim(); if (!Sm) return;
    Sm.p.P = o.P; Sm.p.lastHit = Sm.gt; Sm.lifeUsed = o.life === true ? 1 : Math.max(0, o.life | 0);   /* 旧の保存の true は 1 回 */ Sm.contUsed = !!o.cont; Sm.healUsed = !!o.heal;
    if (R.wind && o.wind != null && isFinite(o.wind)) R.wind.set(o.wind, { instant: true });
    if (o.run && R.meta && R.meta.run) { const M = R.meta.run; for (const k of Object.keys(o.run)) M[k] = o.run[k]; }
    if (o.at === 'fight') { if (o.phase > 1 && Sm.runPhase) Sm.runPhase(o.phase); Sm.e.B = Math.max(0, Math.min(99, +o.B || 0)); Sm.e.lastPressure = Sm.gt; }   // 戦いの最中に出た：形・体幹を戻す（形を戻すと体幹は 0 になるので、その後に）
    { const Lm = C && C.live && C.live.M; if (Lm && Lm.setTier && o.tier != null) Lm.setTier(Math.max(0, Math.min(4, o.tier | 0)), o.mom); }   // 勢いの段を戻す（fightStart の始め直しで 0 にされた後。carry で曲・光・カメラも合わせる）
    if (Sm.runHold) Sm.runHold();   // どの場合も：登場・降りが済んで構え合いに入ってから 1.2 秒は打たない（QA Q11、combat.js の RUNHOLD）
    camCut(); setTimeout(camCut, 0);
    RN.stat.resumed++; RN.stat.applied = { gt: Sm.gt, firstHit: null, ei: Sm.ei, at: o.at, P: +(+Sm.p.P).toFixed(1), B: +(+Sm.e.B).toFixed(1), phase: Sm.phase, tier: R.state ? R.state.tier : null };   // 戻した直後の値（確かめの道具が読む）
    if (R.bus) R.bus.emit('run:resume', { stage: o.stage, set: o.set, P: o.P }); };
  if (R.bus) {
    R.bus.on('k', (ev) => { if (!ev) return;
      if (ev.type === 'fightStart') { const o = RN.pending; if (o && ev.ei === o.ei0) { RN.pending = null; apply(o); } }
      else if (ev.type === 'runHold') camCut();
      else if ((ev.type === 'hit' || ev.type === 'revive' || ev.type === 'defeat') && RN.stat.applied && RN.stat.applied.firstHit == null) { const Sm = R.combat && R.combat.sim && R.combat.sim(); if (Sm) RN.stat.applied.firstHit = +(Sm.gt - RN.stat.applied.gt).toFixed(2); }   // 再開から最初に打たれるまでの遊びの秒（確かめの道具が読む）   // 構え合いに入った（登場・降りの後）：もう一度カメラを置き直す
      else if (ev.type === 'defeat') RN.clear('defeat'); });   // 負け（命 ＋1 で起きた時は 'revive' なので消さない）
    R.bus.on('stage:clear', () => RN.clear('clear'));
  }
  // 画面が隠れた・閉じる（iOS で裏へ回されてそのまま落ちる時も残す）
  const hide = () => { try { RN.save('hide'); } catch (e) { /* 保存できなくても遊びは止めない */ } };
  if (ON) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hide(); }); addEventListener('pagehide', hide); }
})();
