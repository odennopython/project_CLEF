// 修練の試すで、答えない時に指の印が実時間で何秒見えるか（docs/154 Q18：印は窓が開く前から実 0.4 秒以上）。手助けの止めは切って、毎回のゆっくりの印だけを測る。
// 返しの技（斬り・一閃・回り斬り・風乗り・居合斬り）は、相手の打ちを自分で弾いて（打ちの 0.11〜0.03 秒前）窓を開ける。
// node tools/dj_cuelen.js [技,…]   → 技ごとに 印の回数・実の長さ・窓が開く前の実の長さ
const Q = require('./qa_lib.js');
const IDS = (process.argv[2] || 'hajiki,ippaku,kiri,issen,mawari,kazenori,kuzushi,iaigiri').split(',');
const WIN = { hajiki: [-0.11, -0.03], ippaku: [-0.04, 0.02], kuzushi: [-0.07, 0] };
(async () => { const b = await Q.launch();
  for (const id of IDS) { const r = await Q.openQA(b, `stage=1&dojo=${id}&dm=try&autostart=1&seed=7&q=low&skills=all`, {}); const p = r.p; await Q.wait(p, 1200); await Q.waitReady(p);
    const res = []; let cur = null;
    for (let k = 0; k < 25 * 60; k++) { await Q.tick(p, 1, false);
      const s = await p.evaluate((w) => { const WINP = !!w; const D = window.RIDE.dojo.state; D.assist = false; const S = window.RIDE.combat.sim(), e = document.querySelector('#kzDojo .dj-cue'), a = S.action && !S.action.resolved ? S.action : null;
        const par = !WINP && a && S.gt >= a.T - 0.11 && S.gt < a.T - 0.03 && !(S.pa && S.pa.kind === 'deflect') && window.__ps !== a.id; if (par) window.__ps = a.id; return { par, on: !!(e && e.classList.contains('on') && !e.classList.contains('go')), rt: S.rt, inWin: !!(w && a && S.gt >= a.T + w[0] && S.gt < a.T + w[1]) }; }, WIN[id] || null);
      if (s.par) await Q.flick(r, 'D', 195, 600);
      if (s.on && !cur) cur = { rt0: s.rt, win0: null }; if (cur && s.inWin && cur.win0 == null) cur.win0 = s.rt;
      if (cur && !s.on) { res.push({ real: +(s.rt - cur.rt0).toFixed(2), lead: cur.win0 == null ? null : +(cur.win0 - cur.rt0).toFixed(2) }); cur = null; if (res.length >= 4) break; } }
    console.log(id, JSON.stringify(res), 'errs=' + r.errs.length); await p.context().close(); }
  await b.close(); })();
