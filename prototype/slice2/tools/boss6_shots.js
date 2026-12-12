// S6 の主（docs/151）の止め絵と連続のコマ：node tools/boss6_shots.js <出力の場所> [query の足し] [秒の上限=120]
//   ?stage=6&set=boss から bot で戦い、出来事ごとに撮る：drop_a・drop_b（見下ろす画）・glint（夕日を返す刃、第一形）・phase（第二形の始め）・leap（主が跳ぶ）・wait（段の下で待つ）・air（主人公が縁で跳ぶ）・land（着地）・done（打ち合いへ）・clear（主の後の西日）。
//   連続：第二形の始めから着地の 1.6 秒後まで 0.2 秒ごと（seq_<n>.png）。時計は固める（art_pair.js と同じ）
const path = require('path'), fs = require('fs'); const outd = path.resolve(process.argv[2] || 'shots/boss6'), add = process.argv[3] || '', lim = +(process.argv[4] || 120);
const { open, launch } = require('./harness');
const init = `(() => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const t0 = 1000; let k = 0; performance.now = () => t0 + (k += 0.001); Date.now = () => 1765000000000 + Math.floor(k); })();`;
(async () => { fs.mkdirSync(outd, { recursive: true }); const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&fresh&noteach&stage=6&set=boss' + (add ? '&' + add : ''), { init });
  await p.evaluate(() => { const L = window.__slice; L.__ev = []; L.R.bus.on('mod:glint', () => L.__ev.push('glint')); L.R.bus.on('enemy:phase', () => L.__ev.push('phase')); L.R.bus.on('terrain:land', () => L.__ev.push('land')); L.R.bus.on('set:clear', (e) => L.__ev.push(e && e.boss ? 'clear' : 'setclear')); });
  const hide = () => p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; });
  const show = () => p.evaluate(() => { for (const e of document.body.querySelectorAll('*')) e.style.visibility = ''; });
  const PK = {}; for (const e of (process.env.PICKAT || '').split('|').filter(Boolean)) { const [n, pts] = e.split(':'); PK[n] = pts.split(';').map((q) => q.split(',').map(Number)); }   // PICKAT='名:x,y;x,y|名:…'：その名の画を撮る時に、画素の下の物を光線で拾う（確かめ用）
  const pick = (pts) => p.evaluate((pts) => { const L = window.__slice, T = L.THREE, rc = new T.Raycaster(); rc.camera = L.camera; return pts.map(([x, y]) => { rc.setFromCamera(new T.Vector2(x / 390 * 2 - 1, -(y / 844) * 2 + 1), L.camera); return rc.intersectObjects(L.scene.children, true).filter((o) => o.object.visible).slice(0, 4).map((o) => { const ch = []; for (let q = o.object; q && ch.length < 4; q = q.parent) ch.push((q.name || q.type) + (q.userData && q.userData.key ? '[' + q.userData.key + ']' : '')); return { d: +o.distance.toFixed(1), ch: ch.join('<'), mat: o.object.material && o.object.material.type, op: o.object.material && o.object.material.opacity }; }); }); }, pts);
  const shot = async (n) => { if (PK[n]) console.log('PICK ' + n + ' ' + JSON.stringify(await pick(PK[n]))); await hide(); await p.screenshot({ path: path.join(outd, n + '.png') }); await show(); };
  const log = [], got = {}; let seqNext = 0, clearT = -1, pend = null, seqOn = false, seqN = 0, seqEnd = 1e9, t = 0, lastSt = '';
  for (let f = 0; f < lim * 60; f += (pend ? 1 : 3)) {
    const r = await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); const S = L.R.combat.sim(), T = L.R.terrain, M = S && S.M, ev = L.__ev.splice(0), G = T.gateZ && T.gateZ('boss2');
      const cn = L.cam && L.cam.cine; return { cd: cn && cn.drop ? +cn.t.toFixed(3) : null, ev, ph: S ? S.phase : 0, mode: S ? S.mode : '', st: M && M.type === 'drop2' ? M.st : '', air: !!(T.body && T.body.air), gd: G ? +((T.rideZ - S.p.z) - G.z).toFixed(1) : null, ez: S ? +(S.e.z - S.p.z).toFixed(1) : 0, hy: S ? +(S.e.hy || 0).toFixed(2) : 0, dh: T.dh ? +T.dh().toFixed(2) : 0, rt: S ? +S.rt.toFixed(2) : 0, calls: L.info.calls, tris: L.info.tris, gs: (() => { let g = null; L.scene.traverse((o) => { if (o.name === "glint6") g = o; }); return g && g.visible ? g.scale.x : 0; })() }; }, pend ? 1 : 3);
    t = f / 60;
    for (const e of r.ev) { log.push([+t.toFixed(2), e, r.ph, r.mode, r.st, r.gd, r.ez, r.hy, r.dh]); if (e === 'glint') { if ((got.glint || 0) < 3) { got.glint = (got.glint || 0) + 1; pend = [t + 0.6, 'glint' + got.glint]; } } else if (!got[e]) { got[e] = 1; await shot(e); } if (e === 'phase') { seqOn = true; } if (e === 'clear') { clearT = t; seqEnd = Math.min(seqEnd, t + 1.6); } }
    if (r.st && r.st !== lastSt) { log.push([+t.toFixed(2), 'st:' + r.st, r.ph, r.mode, r.st, r.gd, r.ez, r.hy, r.dh]); if (!got['st_' + r.st]) { got['st_' + r.st] = 1; await shot('st_' + r.st); } if (r.st === 'done') seqEnd = Math.min(seqEnd, t + 1.6); lastSt = r.st; }
    if (pend && (r.gs >= 0.34 || t >= pend[0])) { await shot(pend[1]); pend = null; }   // 光が最も大きいコマの近く（0.34m を越えた時。最大 0.38m）で撮る。0.6 秒で出なければその時に
    if (r.cd != null) { if (r.cd >= 0.35 && r.cd < 0.7 && !got.drop_a) { got.drop_a = 1; log.push([+t.toFixed(2), 'drop_a']); await shot('drop_a'); } if (r.cd >= 1.0 && !got.drop_b) { got.drop_b = 1; log.push([+t.toFixed(2), 'drop_b']); await shot('drop_b'); } }   // 見下ろす画（cam.dropLook：a＝縁の手前で段の下の主を見る、b＝跳ぶ間）
    if (r.air && !got.air) { got.air = 1; log.push([+t.toFixed(2), 'air', r.ph, r.mode, r.st, r.gd, r.ez, r.hy, r.dh]); await shot('air'); }
    if (seqOn && t <= seqEnd && t >= seqNext) { seqNext = t + 0.2; await shot('seq_' + String(seqN++).padStart(2, '0')); }
    for (const k of [3, 6, 9]) if (clearT >= 0 && !got['c' + k] && t >= clearT + k) { got['c' + k] = 1; await shot('clear_' + k + 's'); }   // 主の後の西日（締め）
    if (clearT >= 0 && t >= clearT + 9.1) break;
  }
  fs.writeFileSync(path.join(outd, 'log.json'), JSON.stringify(log)); console.log(JSON.stringify({ log: log.slice(0, 60), errs: errs.slice(0, 6) })); await b.close(); })();
