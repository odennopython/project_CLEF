// run.js：ステージの途中で出ても、進みを失わない（RV、docs/159。オーナー 2026-12-12「一時停止でホーム行ったらステージ内の連勝ストップするくない？」、統括の決め docs/01）。
//   前：区切りは 1 戦目だけ（docs/134）。一時停止 → ホームで出ると、ホームの「つづきから」は 1 戦目からになり、倒した組の連なり・風の段・その時の体力が全部消えた。
//   今：出る時（一時停止の「ホーム」・画面が隠れた・閉じる）に、今いる組と、その時の体力・命 ＋1 と続きの品を使ったか・風の段・この挑戦の取り分（meta.run）を
//       'kazekiri.run.v1' に保存する（savekeep.js の控えと検めの作りのまま）。ホームの「つづきから」は、その組の始めから、減ったままの体力で再開する。
//       相手の体幹は組の始めに戻る（ここだけが小さな得で、許す＝統括）。負けの抜け道にしない：負けた時・クリアした時・別の挑戦を始めた時・「やり直す」で消す。
//       組の途中で出た時、その組で既に倒した相手は、再開の後に倒し直しても経験値・玉鋼を二重に足さない（paid。meta.js が読む）。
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
  const clear = (why) => { try { if (K()) K().remove(KEY); else localStorage.removeItem(KEY); } catch (e) { /* */ } RN.paid = null; RN.last = why || ''; };
  const SG = () => (R.stages && R.stages.current ? R.stages : null);
  const RN = R.run = { on: ON, pending: null, paid: null, last: '', stat: { saved: 0, resumed: 0, cleared: 0 } };
  // 今の挑戦を保存してよいか：ステージの遊びの最中（登場・戦い・一時停止）。負けの後・クリアの後・終わった後は保存しない
  const live = () => { const S = SG(), C = R.combat, Sm = C && C.sim && C.sim(), F = C && C.FIGHTS; if (!ON || !S || S.ring || S.dojo || !Sm || !F || Sm.done) return null;
    const ph = R.state && R.state.phase; if (ph !== 'duel' && ph !== 'intro') return null; if (Sm.fightOver && !Sm.fightOver.won) return null; if (Sm.rv) return null;   // 命 ＋1 の待ちの間は保存しない（倒れた瞬間を持ち越さない）
    return { S, Sm, F }; };
  RN.save = (why) => { const x = live(); if (!x) return false; const { S, Sm, F } = x;
    // 今いる組：勝った直後（次の戦いへ移る前）は次の戦いの組
    const ei = Sm.fightOver && Sm.fightOver.won && Sm.ei < F.length - 1 ? Sm.ei + 1 : Sm.ei, set = F[ei].set; let ei0 = ei; while (ei0 > 0 && F[ei0 - 1].set === set) ei0--;
    const paid = []; for (let i = ei0; i < ei; i++) paid.push(i); if (Sm.fightOver && Sm.fightOver.won && Sm.ei >= ei0 && !paid.includes(Sm.ei)) paid.push(Sm.ei);   // この組で既に倒した相手
    if (RN.paid) for (const i of RN.paid) if (i >= ei0 && i < ei && !paid.includes(i)) paid.push(i);
    const M = R.meta && R.meta.run ? JSON.parse(JSON.stringify(R.meta.run)) : null;
    const o = { v: 1, stage: S.n, set, ei0, ei, P: Math.max(0, Math.min(99, +Sm.p.P || 0)), life: !!Sm.lifeUsed, cont: !!Sm.contUsed, heal: !!Sm.healUsed, wind: R.wind ? +R.wind.level || 0 : null, run: M, paid, why: why || '', t: Date.now() };
    if (write(o)) { RN.stat.saved++; return o; } return false; };
  RN.peek = () => (ON ? read() : null);   // どのステージかを問わず（ホームの行き先）
  RN.get = (n) => { if (!ON) return null; const o = read(); return o && String(o.stage) === String(n) ? o : null; };
  RN.clear = (why) => { if (read()) RN.stat.cleared++; clear(why); };
  // 再開：home.js が startHere(組) の前に呼ぶ。最初の fightStart（その組の始めの戦い）で、体力・使った物・風・取り分を戻す
  RN.resume = (o) => { RN.pending = o; };
  RN.isPaid = (ei) => !!(RN.paid && RN.paid.includes(ei));
  const apply = (o) => { const C = R.combat, Sm = C && C.sim && C.sim(); if (!Sm) return;
    Sm.p.P = o.P; Sm.p.lastHit = Sm.gt; Sm.lifeUsed = !!o.life; Sm.contUsed = !!o.cont; Sm.healUsed = !!o.heal;
    if (R.wind && o.wind != null && isFinite(o.wind)) R.wind.set(o.wind, { instant: true });
    if (o.run && R.meta && R.meta.run) { const M = R.meta.run; for (const k of Object.keys(o.run)) M[k] = o.run[k]; }
    RN.paid = (o.paid || []).slice(); RN.stat.resumed++;
    if (R.bus) R.bus.emit('run:resume', { stage: o.stage, set: o.set, P: o.P }); };
  if (R.bus) {
    R.bus.on('k', (ev) => { if (!ev) return;
      if (ev.type === 'fightStart') { const o = RN.pending; if (o && ev.ei === o.ei0) { RN.pending = null; apply(o); } }
      else if (ev.type === 'defeat') RN.clear('defeat');   // 負け（命 ＋1 で起きた時は 'revive' なので消さない）
      else if (ev.type === 'finish' && RN.paid) { /* 倒し直した相手の取り分は meta.js が isPaid で弾く。弾いた後は外す（同じ相手を 2 度弾かない） */ } });
    R.bus.on('stage:clear', () => RN.clear('clear'));
  }
  // 画面が隠れた・閉じる（iOS で裏へ回されてそのまま落ちる時も残す）
  const hide = () => { try { RN.save('hide'); } catch (e) { /* 保存できなくても遊びは止めない */ } };
  if (ON) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hide(); }); addEventListener('pagehide', hide); }
})();
