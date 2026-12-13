// 修練を人の遊び方で通す（docs/154 §17）：技ごとに 見本を 4 秒見る →「試す」に指で触れる → 指の印が出たら 0.25 秒（実時間）遅れて指で答える → 印 3 つ → その後 5 秒（倒す・次の構え）。
// 0.1 秒おきに撮り、コマごとに：顔・体の向き（カメラに対して。135° 超＝カメラを向く）、指の印（.dj-cue.on）と主人公・木人の画の上の重なり、手助けの止め（S.hold）と 0.3 倍のゆっくり（S.slowScale）を記録。
// IDS=hajiki,... node tools/qa_dojo.js → shots/qa/dojo/strip_{技}_{見本|試す}.jpg・dojo.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(__dirname, '..', 'shots/qa/dojo', 'lat' + (process.env.LAT || '0.25')); fs.mkdirSync(OUT, { recursive: true });
const IDS = (process.env.IDS || 'hajiki,ippaku,kiri,issen,mawari,kazenori,kuzushi,iaigiri').split(',');
const ANS = { hajiki: ['D'], ippaku: ['D'], kiri: ['U'], issen: ['U'], mawari: ['R'], kazenori: ['U'], kuzushi: ['D', 1], iaigiri: ['U', 1] };
const LAT = +(process.env.LAT || 0.25), SELF = process.env.SELF !== '0';   // SELF：弾きは指の印が無くても自分で弾く（弾きを覚えた人。弾きの間は相手の打ちの 0.11〜0.03 秒前）
const sheet = (f, fr, cols = 10) => fr.length && cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), f, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: String(cols) }) });
(async () => { const b = await Q.launch(), out = {};
  for (const id of IDS) { const o = { cues: [], front: [], cover: [], marksAt: [] };
    const r = await Q.openQA(b, `stage=1&dojo=${id}&dm=watch&autostart=1&seed=7&q=low&skills=all`, {}); const p = r.p; await Q.wait(p, 1200); await Q.waitReady(p);
    if (process.env.EVLOG) await p.evaluate(() => { window.__ev = []; const D = window.RIDE.dojo.state; window.RIDE.bus.on('k', (ev) => { const S = window.RIDE.combat.sim(); window.__ev.push([+(S.rt).toFixed(2), ev && ev.type, S.mode, D.assist ? 'A' : '', D.helped ? 'H' : '']); }); const o = D.assistLog = []; let v = D.assist; Object.defineProperty(D, 'assist', { get: () => v, set: (x) => { if (x && !v) { const S = window.RIDE.combat.sim(); window.__ev.push([+(S.rt).toFixed(2), 'ASSIST<-' + (new Error().stack.split('\n')[2] || '').trim().slice(0, 90)]); } v = x; } }); });
    const st = () => p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(), T = L.THREE, cam = L.camera; cam.updateMatrixWorld(true);
      const cue = document.querySelector('#kzDojo .dj-cue'), on = !!(cue && cue.classList.contains('on')), cb = on ? cue.querySelector('b') || cue : null, cr = cb ? cb.getBoundingClientRect() : null;
      const box = (root) => { if (!root || !root.visible) return null; const bb = new T.Box3().setFromObject(root); if (bb.isEmpty()) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const q = new T.Vector3(x, y, z).project(cam); const sx = (q.x * .5 + .5) * innerWidth, sy = (.5 - q.y * .5) * innerHeight; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } return [x0, y0, x1, y1]; };
      const hb = box(L.hero.root), eb = box(L.enemy && L.enemy.root), ov = (bx) => !!(bx && cr && cr.left < bx[2] && cr.right > bx[0] && cr.top < bx[3] && cr.bottom > bx[1]);
      return { rt: S ? +S.rt.toFixed(3) : 0, gt: S ? +S.gt.toFixed(3) : 0, mode: S && S.mode, hold: S && S.hold ? S.hold.kind : '', slow: S ? +(S.rt < (S.slowUntil || 0) ? (S.slowScale || 1) : 1).toFixed(2) : 1,
        cue: on, cueRect: cr && [Math.round(cr.left), Math.round(cr.top), Math.round(cr.width), Math.round(cr.height)], onHero: ov(hb), onFoe: ov(eb), marks: document.querySelectorAll('#kzDojo .dj-marks i.on').length, dm: new URLSearchParams(location.search).get('dm') }; });
    const run = async (tag, secs, answer) => { const fr = [], meta = []; let cueAt = null, answered = true, cur = null;
      const doAns = async () => { answered = true; const hk = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.hold ? S.hold.kind : ''; }); const BY = { parry: ['D'], cut: ['U'], kaze: ['U'], mawari: ['R'], kuzushi: ['D', 1], iaigiri: ['U', 1] }; const [d, hold] = (hk && BY[hk]) || ANS[id]; (o.ansKinds = o.ansKinds || []).push(hk || 'slow'); const c = r.cdp, x = 195, y = 600, v = { U: [0, -1], D: [0, 1], R: [1, 0] }[d];
        if (hold) { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await p.waitForTimeout(550); await Q.tick(p, 2, false); for (let j = 1; j <= 3; j++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + v[0] * 25 * j, y: y + v[1] * 25 * j, id: 1 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        else await Q.flick(r, d, x, y); };
      for (let k = 0; k < secs * 10; k++) { for (let j = 0; j < 6; j++) { await Q.tick(p, 1, j === 5); if (!answer) continue; const c0 = await p.evaluate(() => { const S = window.RIDE.combat.sim(), e = document.querySelector('#kzDojo .dj-cue'); return { on: !!(e && e.classList.contains('on')), rt: S ? S.rt : 0 }; });
          if (c0.on && cueAt == null) { cueAt = c0.rt; answered = false; } if (cueAt != null && !answered && c0.rt - cueAt >= LAT) { if (!c0.on) o.late = (o.late || 0) + 1; await doAns(); } if (!c0.on && answered) cueAt = null;   /* 印が消えた後でも、見えた時から LAT 秒で指は動く（人は見た印に答える） */
          if (SELF && !c0.on && !/^(hajiki|ippaku|kuzushi)$/.test(id)) { const w = await p.evaluate((sig) => { const S = window.RIDE.combat.sim(), a = S && S.action; if (!a || a.resolved || S.hold) return null; const id = a.id + ':' + Math.round(a.T * 100); if (id === sig) return null; return S.gt >= a.T - 0.11 && S.gt < a.T - 0.03 ? id : null; }, o.selfSig || ''); if (w) { o.selfSig = w; o.selfParry = (o.selfParry || 0) + 1; await Q.flick(r, 'D', 195, 600); } } }
        const s = await st(), h = await Q.heroProbe(p), f = path.join(OUT, `${id}_${tag}_${String(k).padStart(3, '0')}.png`); await p.screenshot({ path: f }); fr.push(f);
        const face = h ? Math.round(h.face != null ? h.face : h.body) : null, body = h ? Math.round(h.body) : null;
        if (body != null && body > 135) o.front.push(`${tag}#${k} ${s.mode} 顔${face} 体${body}`);
        if (s.cue && (s.onHero || s.onFoe)) o.cover.push(`${tag}#${k} ${s.onHero ? '主人公' : ''}${s.onFoe ? '木人' : ''}`);
        if (s.cue && !cur) cur = { tag, k0: k, rt0: s.rt, gt0: s.gt, kind: s.hold ? '止め' : s.slow < 1 ? 'ゆっくり' : '印だけ', minSlow: s.slow };
        if (cur && s.slow < cur.minSlow) cur.minSlow = s.slow;
        if (cur && !s.cue) { Object.assign(cur, { k1: k, real: +(s.rt - cur.rt0).toFixed(2), game: +(s.gt - cur.gt0).toFixed(2) }); o.cues.push(cur); cur = null; }
        if (answer && o.marksAt.length < s.marks) o.marksAt.push({ k, rt: s.rt });
        meta.push(`${k}:${s.mode}${s.hold ? '/止め' : ''}${s.slow < 1 ? '/x' + s.slow : ''}${s.cue ? '/印' : ''} 顔${face} 印${s.marks}`);
        if (answer && o.marksAt.length >= 3 && k - o.marksAt[2].k >= 50) break; }
      if (cur) o.cues.push(Object.assign(cur, { open: true }));
      o[tag] = meta; for (let i = 0; i < fr.length; i += 60) sheet(path.join(OUT, `strip_${id}_${tag}_${i / 60}.jpg`), fr.slice(i, i + 60)); return s0(); };
    const s0 = () => st();
    await run('見本', 4, false);
    const t0 = await st(); await Q.tapSel(r, '#kzDojo .dj-go', null); o.goTap = (await st()).dm;
    await run('試す', 60, true);
    const t1 = await st(); o.tryReal = +(t1.rt - t0.rt).toFixed(1); o.marks = t1.marks; o.errs = r.errs.slice(0, 5);
    if (o.marksAt.length) o.toMarks = o.marksAt.map((m, i) => +(m.rt - (i ? o.marksAt[i - 1].rt : t0.rt)).toFixed(2));
    console.log(id, JSON.stringify({ selfParry: o.selfParry || 0, lat: LAT, late: o.late || 0, marks: o.marks, toMarks: o.toMarks, tryReal: o.tryReal, cues: o.cues.map((c) => `${c.tag}:${c.kind} 実${c.real}s ゲーム${c.game}s 最小x${c.minSlow}`), front: o.front.slice(0, 10), nFront: o.front.length, cover: o.cover.slice(0, 6), nCover: o.cover.length, errs: o.errs }));
    if (process.env.EVLOG) console.log(JSON.stringify(await p.evaluate(() => window.__ev.filter((e) => !/^(swing|estep|tell|strike|windDir|touch)/.test(e[1])).slice(0, 120))));
    out[id] = o; await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'dojo_' + IDS.join('_').slice(0, 40) + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
