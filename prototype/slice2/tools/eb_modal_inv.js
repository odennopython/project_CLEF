// eb_modal_inv.js（docs/161 §18.1、担当 EB）：相手の型の棚卸し。ステージを human の bot で通し（主人公は倒れない）、戦いごとに相手の出した型を数える。
//   STAGE（既定 1）・SEED（既定 7）・MIN（既定 12 分）・KZ_SHELL。出力：shots/qa/modal/s<ST>_<SEED>.json と 1 行の要約
//   数えるもの（戦い＝組の中の一人ごと、S.ei）：
//     打ち（tell の数）、連なり（前の打ちの当たり＝予兆の頭＋長さから 0.45 秒以内に次の予兆が始まる打ちの列。長さの数え）、打ちの間（当たり→次の予兆の頭の秒）
//     弾かれ（deflected。why＝read：確率で読まれた／greed：受けられた直後に続けた／set：構え直し中／fake：偽の崩れ／iai）、斬り返し（hangeki）、欲張りの返し（greed＝kaeshi）、
//     変化（henka）、偽りの予兆（feint）、偽の崩れ（fakeGap の印）、同時に二人（pairTell）、型の区間（mod の kind）、罰（punish）、主人公の斬り（swing）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const STAGE = +(process.env.STAGE || 1), SEED = +(process.env.SEED || 7), MIN = +(process.env.MIN || 12);
const OUT = path.join(Q.SLICE2, 'shots', 'qa', 'modal'); fs.mkdirSync(OUT, { recursive: true });
const CLEARED = {}; for (let i = 1; i <= 7; i++) if (i !== STAGE) CLEARED[i] = 1;
(async () => {
  const b = await Q.launch(); const t0 = Date.now();
  const r = await Q.openQA(b, `stage=${STAGE}&autostart&bot=human&seed=${SEED}&q=low&noteach`, { init: Q.seed(Q.PROG({ cleared: CLEARED, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } }), Q.META()) });
  const p = r.p; await Q.wait(p, 1500); const g = Q.games(p)[0];
  await g.evaluate(() => { window.__mi = { ev: 0, F: {} }; });
  let ph = '';
  while ((Date.now() - t0) / 60000 < MIN) {
    const s = await g.evaluate(() => { const L = window.__slice, C = L.R.combat, M = window.__mi;
      for (let i = 0; i < 120; i++) { const S = C.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i === 119); const S2 = C.sim(); if (!S2) continue;
        if (S2.events.length < M.ev) M.ev = 0;
        for (; M.ev < S2.events.length; M.ev++) { const e = S2.events[M.ev], ei = S2.ei, F = M.F[ei] || (M.F[ei] = { set: (C.CFG.rounds[ei] || {}).set, t0: e.gt, t1: e.gt, tells: [], strikes: [], defl: {}, n: {}, mods: {}, boss: !!(C.FIGHTS && C.FIGHTS[ei] && C.FIGHTS[ei].boss) }); F.t1 = e.gt;
          const k = e.type; if (k === 'tell') F.tells.push([+e.gt.toFixed(2), e.name, +(e.dur || 0).toFixed(2)]); else if (k === 'strike') F.strikes.push(+e.gt.toFixed(2));
          else if (k === 'deflected') F.defl[e.why || '?'] = (F.defl[e.why || '?'] || 0) + 1; else if (k === 'mod' && e.on) F.mods[e.kind] = (F.mods[e.kind] || 0) + 1;
          if (['henka', 'feint', 'pairTell', 'greed', 'punish', 'swing', 'eblock', 'fakeRead', 'fakeGap', 'hit', 'block', 'parry', 'mikiri', 'kuzushi'].includes(k)) F.n[k] = (F.n[k] || 0) + 1; } }
      return { ph: L.R.state.phase }; });
    ph = s.ph; if (ph === 'clear' || ph === 'over') break;
  }
  const M = await g.evaluate(() => window.__mi);
  const fights = Object.entries(M.F).map(([ei, F]) => { const ts = F.tells.map((x) => x[0]), runs = []; let cur = 0, last = -9;   // 連なり：前の当たりから 0.45 秒以内に次の予兆
    let lastEnd = -9; for (const [t, nm, du] of F.tells) { if (/^hangeki|kaeshi/.test(nm)) continue; if (cur && t <= lastEnd + 0.45) cur++; else { if (cur) runs.push(cur); cur = 1; } lastEnd = t + (du || 0); }
    if (cur) runs.push(cur);
    const gaps = []; for (const t of ts) { const ps = F.strikes.filter((x) => x <= t).pop(); if (ps != null) gaps.push(+(t - ps).toFixed(2)); }
    return { ei: +ei, set: F.set, boss: F.boss, dur: +(F.t1 - F.t0).toFixed(1), tells: ts.length, hangeki: F.tells.filter((x) => /^hangeki/.test(x[1])).length, kaeshi: F.tells.filter((x) => x[1] === 'kaeshi').length, runs, maxRun: Math.max(0, ...runs), defl: F.defl, n: F.n, mods: F.mods, gapMed: gaps.length ? gaps.sort((a, b) => a - b)[gaps.length >> 1] : null, names: [...new Set(F.tells.map((x) => x[1]))] }; });
  const o = { stage: STAGE, seed: SEED, ph, fights }; fs.writeFileSync(path.join(OUT, `s${STAGE}_${SEED}.json`), JSON.stringify(o, null, 1));
  const sum = (f) => fights.reduce((a, x) => a + f(x), 0);
  console.log('end', JSON.stringify({ stage: STAGE, seed: SEED, ph, fights: fights.length, sec: +sum((x) => x.dur).toFixed(0), tells: sum((x) => x.tells), runs3: sum((x) => x.runs.filter((n) => n >= 3).length), maxRun: Math.max(...fights.map((x) => x.maxRun)), defl: sum((x) => Object.values(x.defl).reduce((a, b) => a + b, 0)), hangeki: sum((x) => x.hangeki), swings: sum((x) => x.n.swing || 0), henka: sum((x) => x.n.henka || 0), feint: sum((x) => x.n.feint || 0), pair: sum((x) => x.n.pairTell || 0) }));
  await b.close();
})();
