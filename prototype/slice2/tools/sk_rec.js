// 質感（速さ・臨場）の基準の瞬間を撮る（docs/121 §2）。固定の刻み（1/60 秒）で 1 コマずつ進め、指定の窓を 1 コマずつ描いて JPEG に残し、各コマの値を rows.json に残す。
//   node tools/sk_rec.js <出力の場所> <名前> <query> → <出力>/<名前>/f00000.jpg …、<出力>/<名前>/rows.json
//   環境変数：SKIP＝描かずに進めるコマ数（既定 600）、N＝撮るコマ数（既定 120）、EVERY＝何コマに 1 枚か（既定 1）、
//     TIER＝段の台本「コマ:段,コマ:段」（例 0:0,660:3＝始めは段 0、660 コマ目から段 3。指定した段に固定する）、
//     KEEP=1＝相手を崩させない（とどめの画を混ぜない。tools/flow.js と同じ）、W・H・DPR（既定 390・844・1）、
//     EVAL＝始めに 1 回だけページで実行する式（例：出来事を出す）、EVALAT＝「コマ:式」（そのコマで 1 回実行）
//   同じ query・同じ台本なら、模擬（弾き・斬りの並び）は層の切り替え（?sk=）で変わらない＝前と後を同じコマで比べられる。
//   代理の指標（rows.json）：流速 v、画角 fov、カメラの高さ camY、段、風の音量（R.sk があれば）、近景の通過、鳥など。画の端の流れの量は tools/sk_cmp.py が画から測る。
const OUT = process.argv[2], NAME = process.argv[3] || 'x', QUERY = process.argv[4] || 'autostart&bot=human&seed=7&fresh&q=high';
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs');
const SKIP = +(process.env.SKIP || 600), N = +(process.env.N || 120), EVERY = +(process.env.EVERY || 1);
const TIER = (process.env.TIER || '').split(',').filter(Boolean).map((s) => s.split(':').map(Number)).sort((a, b) => a[0] - b[0]);
const EVALAT = (process.env.EVALAT || '').split(';;').filter(Boolean).map((s) => { const i = s.indexOf(':'); return [+s.slice(0, i), s.slice(i + 1)]; });
(async () => {
  const dir = path.join(OUT, NAME); fs.mkdirSync(dir, { recursive: true });
  const b = await launch(); const { p, errs } = await open(b, +(process.env.W || 390), +(process.env.H || 844), +(process.env.DPR || 1), QUERY);
  await p.evaluate(([TIER, KEEP, EVALAT]) => { const L = window.__slice, R = L.R; L._fr = 0; L._ev = []; L._sfx = [];
    R.bus.on('k', (e) => { if (e && e.type) L._ev.push(e.type + (e.type === 'cut' && e.big ? ':big' : '')); });
    for (const n of ['sk:pass', 'sk:splash', 'sk:flush', 'sk:seam']) R.bus.on(n, (d) => L._ev.push(n + (d && d.kind ? ':' + d.kind : '')));
    if (R.audio && R.audio.sfx) { const s0 = R.audio.sfx; R.audio.sfx = function (n, o) { L._sfx.push(n); return s0.call(this, n, o); }; }
    L._busy = () => Object.keys(L.building || {}).length > 0;
    const tierAt = (f) => { let t = null; for (const [f0, v] of TIER) if (f >= f0) t = v; return t; };
    L._step = (draw) => { const C = R.combat, M = C.live && C.live.M, t = tierAt(L._fr); if (M && t !== null) M.tier = t;
      for (const [f, src] of EVALAT) if (f === L._fr) { try { (0, eval)(src); } catch (e) { console.error('EVALAT', e); } }
      if (KEEP) { const S0 = C.sim(); if (S0 && S0.e) { S0.e.B = Math.min(S0.e.B, 40); S0.p.P = Math.min(S0.p.P || 0, 50); } }
      L.tick(1 / 60, !!draw); L._fr++;
      const S = C.sim(), cam = L.camera, sk = R.sk || null, T = L.THREE, cp = cam.getWorldPosition(new T.Vector3());
      return { f: L._fr, v: R.roll ? +(R.roll.v || 0).toFixed(3) : 0, fov: +cam.fov.toFixed(2), camY: +cp.y.toFixed(3), tier: R.state.tier || 0, tierSpd: +(R.state.tierSpd || 1).toFixed(3), mode: S ? S.mode : '', sc: +R.time.scale.toFixed(2),
        ev: L._ev.splice(0), sfx: L._sfx.splice(0), info: draw && L.info ? { calls: L.info.calls, tris: L.info.tris } : null, sk: sk && sk.row ? sk.row() : null, arcN: L.fx && L.fx.state ? (L.fx.state.arcN || 0) : 0 }; };
  }, [TIER, !!process.env.KEEP, EVALAT]);
  if (process.env.EVAL) await p.evaluate(process.env.EVAL);
  const wait = async () => { while (await p.evaluate(() => window.__slice._busy())) await new Promise((ok) => setTimeout(ok, 250)); };
  const rows = [];
  for (let f = 0; f < SKIP;) { await wait(); const part = await p.evaluate((n) => { const L = window.__slice, out = []; for (let i = 0; i < n && !L._busy(); i++) out.push(L._step(false)); return out; }, Math.min(300, SKIP - f)); f += part.length; rows.push(...part); }
  let maxCalls = 0, maxTris = 0;
  for (let i = 0; i < N; i++) { await wait();
    const draw = i % EVERY === 0, r = await p.evaluate((draw) => { const L = window.__slice; const row = L._step(draw); return { row, img: draw ? L.renderer.domElement.toDataURL('image/jpeg', 0.93) : null }; }, draw);
    if (r.img) fs.writeFileSync(path.join(dir, `f${String(r.row.f).padStart(5, '0')}.jpg`), Buffer.from(r.img.split(',')[1], 'base64'));
    if (r.row.info) { maxCalls = Math.max(maxCalls, r.row.info.calls); maxTris = Math.max(maxTris, r.row.info.tris); }
    r.row.shot = !!r.img; rows.push(r.row); }
  fs.writeFileSync(path.join(dir, 'rows.json'), JSON.stringify({ query: QUERY, skip: SKIP, n: N, tier: TIER, rows, errs, maxCalls, maxTris }));
  console.log(JSON.stringify({ name: NAME, frames: rows.length, shot: rows.filter((r) => r.shot).length, maxCalls, maxTris, ev: rows.filter((r) => r.ev.length).map((r) => r.f + ':' + r.ev.join('+')).slice(0, 60).join(' '), errs: errs.slice(0, 5) }));
  await b.close();
})();
