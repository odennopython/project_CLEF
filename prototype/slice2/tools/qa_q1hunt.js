// qa_q1hunt.js（QA、docs/154 Q1）：被害は普通の値のまま負けを繰り返し、カメラの位置の発散と固まりを探す。
//   node tools/qa_q1hunt.js [ステージ,…] [種,…] [回数]   既定 1,2,3,4,5,6,7 / 7,11,23 / 各 1。bot は既定で無し（触れない＝打たれ続けて負ける。QA_BOT=runner 等で替える）。負けの後 QA_WATCH×0.5 秒（既定 30 秒）見る。QA_PRE＝先に bot（human）で遊ぶコマ数（元の再現は 600）。
//   QA_DMG＝被害の倍率（既定は替えない。400 で一撃負け）。0.5 秒ごとにカメラの位置を読み、y>12 かカメラと主人公の間が 25 m を超えた最初の所を onset（直前 8 回の段と高さ）に残す。、|y|>60 かカメラと主人公の間が 60 m 超か有限でなければ「発散」。tick が 45 秒戻らなければ freeze（qa_lib）。出力は JSON の行
const Q = require('./qa_lib');
const WATCH = +(process.env.QA_WATCH || 60), PRE = +(process.env.QA_PRE || 0), MODE = process.env.QA_BOT || 'none', DMG = +(process.env.QA_DMG || 0), ST = (process.argv[2] || '1,2,3,4,5,6,7').split(','), SEEDS = (process.argv[3] || '7,11,23').split(','), N = +(process.argv[4] || 1);
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } });
const cam = (p) => p.evaluate(() => { const L = window.__slice, c = L.camera.position, S = L.R.combat.sim(); const hp = L.hero.root.getWorldPosition(new L.THREE.Vector3()); return { y: c.y, wz: c.z, rz: L.ride.position.z, mode: S && S.mode, ei: S ? S.ei : -1, P: S ? +S.p.P.toFixed(1) : null, rv: !!(S && S.rv), pz: S ? +S.p.z.toFixed(1) : null, ez: S ? +S.e.z.toFixed(1) : null, camHero: +c.distanceTo(hp).toFixed(1) }; });
(async () => { const b = await Q.launch(); let n = 0, bad = 0;
  for (const st of ST) for (const sd of SEEDS) for (let k = 0; k < N; k++) { n++; const out = { st, seed: sd, k, defeat: false, diverge: null, freeze: null, maxY: 0, maxDz: 0 };
    let r; try { r = await Q.openQA(b, `stage=${st}&autostart&seed=${sd}&q=low&ready=all`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600);
      if (PRE) { await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); await Q.tick(p, PRE, false); } await p.evaluate((m) => { const C = window.RIDE.combat; if (m === 'none') C.bot(false); else C.bot(true, m); }, MODE); if (DMG) await p.evaluate((d) => { window.RIDE.combat.CFG.K.dmg = d; }, DMG); let after = -1; const trail = [];
      for (let i = 0; i < 400; i++) { await Q.tick(p, 30, false); const c = await cam(p); const dz = Math.abs(c.wz - c.rz);
        out.maxY = Math.max(out.maxY, Math.abs(c.y)); trail.push([i, c.mode, +c.y.toFixed(1), +dz.toFixed(0), c.pz, c.ez, c.camHero]); if (trail.length > 8) trail.shift(); if (!out.onset && (Math.abs(c.y) > 12 || c.camHero > 25)) out.onset = { i, after: after < 0 ? null : i - after, trail: trail.slice() }; out.maxDz = Math.max(out.maxDz, dz);
        if (!isFinite(c.y) || !isFinite(c.wz) || Math.abs(c.y) > 60 || c.camHero > 60) { out.diverge = { i, c }; break; }
        if (c.mode === 'defeat' && after < 0) { out.defeat = true; after = i; } if (after >= 0 && i - after > WATCH) break; } }
    catch (e) { out.freeze = String(e.message || e).slice(0, 400); }
    if (out.diverge || out.freeze) bad++; console.log(JSON.stringify(out)); for (const c of b.contexts()) await Promise.race([c.close().catch(() => {}), new Promise((f) => setTimeout(f, 8000))]); }
  console.log(`done ${n} 回、発散か固まり ${bad} 回`); await b.close(); process.exit(0); })();
