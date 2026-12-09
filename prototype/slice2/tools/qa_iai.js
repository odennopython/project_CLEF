// 通し試験（docs/115）：居合（崩し切り・居合切り、docs/118）をステージで。node tools/qa_iai.js [stage=3] [秒=120] [seed=7]   環境変数 QA_OUT
//   ?skills=all で bot（human。弾く時刻に 7 割で崩し切り、居合切りは 1 秒に 0.5 回の割合＝combat.js の B.kz・B.ig）に遊ばせる。
//   数える物：崩し切り（当たり・雑魚に当たった数・外し）・居合切り・例外・予算（描く回数 145／三角形 130k、全部の描いたコマ）。
//   雑魚の一撃：崩し切りが雑魚に当たった後、その相手の構え（En.B）が 100 になったか、次に「崩れ（break）」「とどめ（finish・issen）」が来るまでの秒を出す。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const stage = process.argv[2] || '3', SEC = +(process.argv[3] || 120), seed = process.argv[4] || '7';
  const { p, errs, loadMs } = await open(b, 390, 844, 1, `stage=${stage}&autostart&bot=human&seed=${seed}&q=high&fresh&noteach&skills=all`);
  let t = 0, lastEv = 0, calls = 0, tris = 0; const cnt = {}, over = [], zk = [], open_ = [];
  while (t < SEC) {
    const r = await p.evaluate((lastEv) => { const L = window.__slice, C = L.R.combat, o = []; for (let i = 0; i < 8; i++) { L.tick(1 / 60, i === 7); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; o.push({ ty: e.type + (e.type === 'swing' ? ':' + e.kind : ''), zako: e.zako, why: e.why, ei: S.ei, B: S.e ? +(S.e.B || 0).toFixed(0) : null }); } } }
      const S = C.sim(), ui = L.R.state.phase, el = document.querySelector('#ui .res'); if (ui === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go();
      return { o, lastEv, info: L.info, phase: ui, mode: S && S.mode, ei: S ? S.ei : -1 }; }, lastEv);
    lastEv = r.lastEv; t += 8 / 60;
    if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); if (r.info.calls > 145 || r.info.tris > 130000) over.push({ t: +t.toFixed(1), calls: r.info.calls, tris: r.info.tris, ei: r.ei, mode: r.mode, phase: r.phase }); }
    for (const e of r.o) { cnt[e.ty] = (cnt[e.ty] || 0) + 1;
      if (e.ty === 'kuzushi' && e.zako) open_.push({ t: +t.toFixed(2), ei: e.ei, B: e.B, next: [] });
      for (const z of open_) if (z.next.length < 4 && e.ty !== 'kuzushi' && /^(break|finish|issen|fightEnd|cut|recovered|defeat)/.test(e.ty)) z.next.push([+(t - z.t).toFixed(2), e.ty]);
      if (e.ty === 'kuzushiMiss') (cnt.missWhy = cnt.missWhy || {})[e.why] = ((cnt.missWhy || {})[e.why] || 0) + 1; }
    while (open_.length && t - open_[0].t > 4) zk.push(open_.shift());
    if (r.phase === 'clear') break;
  }
  zk.push(...open_);
  const oneHit = zk.filter((z) => z.B === 100 || z.next.some(([dt, ty]) => /^(break|finish|issen)/.test(ty) && dt < 1.5)).length;
  const out = { stage, seed, loadMs, t: +t.toFixed(1), kuzushi: cnt.kuzushi || 0, kuzushiZako: zk.length, zakoOneHit: oneHit, kuzushiMiss: cnt.kuzushiMiss || 0, missWhy: cnt.missWhy || {}, iaiDraw: cnt.iaiDraw || 0, iaigiri: Object.keys(cnt).filter((k) => /iaigiri/.test(k)).reduce((a, k) => a + cnt[k], 0), zakoSample: zk.slice(0, 6), calls, tris, overN: over.length, over: over.slice(0, 20), counts: cnt,
    pass: !errs.length && !over.length && (cnt.kuzushi || 0) > 0 && (!zk.length || oneHit === zk.length), errs: errs.slice(0, 10) };
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), `qa_iai_${stage}_${seed}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close(); })();
