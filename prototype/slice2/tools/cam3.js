// カメラ 3 巡目の測り（docs/100 §1.4）：seed・human・fresh・q=high・390×844 で 0〜SEC 秒（既定 70）を 1 秒に 1 枚撮って並べ、毎コマ（1/60 秒）次を測る。
//   road：道の先（主人公の進む向き 5m 先の路面の点）が画に入るか／body：主人公と相手の全身（頭の上 0.15m〜足）が画に入るか／hH：主人公の身長の画面比
//   rate：既定の画（寄せの画・決めの画・迎えの画・弾きの寄り・一拍の振りの外）の向きの回る速さ（°/秒）。カットのコマは除く
//   数えるのは戦いの間（arrive・intro・victory・falling・defeat・title の外）。1 秒 1 枚のコマ（sheet の 70 枚）の割合も別に出す
//   NAME=before node tools/cam3.js → shots/cam3/<NAME>/sheet.jpg・log.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const NAME = process.env.NAME || 'now', SEED = process.env.SEED || '7', SEC = +(process.env.SEC || 70), OUT = path.join(SLICE2, 'shots', 'cam3', NAME); fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || `autostart&bot=human&seed=${SEED}&fresh&q=high`); const log = [], files = [];
  await p.evaluate(() => { window.__c3 = { n: 0, road: 0, body: 0, hH: [], brg: [], vyaw: [], far: 0, rate: [], rateAll: [], prev: null, cuts: 0 }; });
  for (let s = 1; s <= SEC; s++) {
    const m = await p.evaluate(() => { const L = window.__slice, A = window.__c3, cam = L.camera, C = L.cam;
      const V = (x, y, z) => new (cam.position.constructor)(x, y, z), pr = (v) => { const q = v.clone().project(cam); return [q.x * 0.5 + 0.5, 0.5 - q.y * 0.5, q.z]; }, inn = (a, m = 0) => a[2] < 1 && a[0] >= m && a[0] <= 1 - m && a[1] >= m && a[1] <= 1 - m;
      let last = null;
      for (let i = 0; i < 60; i++) { L.tick(1 / 60, i === 59); const S = L.R.combat.sim(), e = L.enemy, h = L.hero; if (!S || !h) continue;
        const fight = !['arrive', 'intro', 'victory', 'falling', 'defeat', 'title'].includes(S.mode) && e && e.root.visible;
        const hp = h.root.getWorldPosition(V()), ht = h.head(V()).add(V(0, 0.15, 0)), hf = pr(hp), hh = pr(ht);
        const road = pr(hp.clone().add(V(0, 0, -5)));   // 乗り物の座標は −z が前（道の先）
        let body = inn(hf) && inn(hh), ok2 = body;
        if (e && e.root.visible) { const ep = e.root.getWorldPosition(V()), et = e.head(V()).add(V(0, 0.15, 0)); ok2 = body && inn(pr(ep)) && inn(pr(et)); }
        const dir = V(); cam.getWorldDirection(dir); const cuts = C.stat.cuts;
        const deflt = fight && !C.cine && !(C.sh && C.sh.k) && !(C.pSw > 0.01) && !(C.arrW > 0) && !(C.slowIn > 0.05);
        if (A.prev && A.cuts === cuts && !S.camCut) { const d = Math.acos(Math.max(-1, Math.min(1, dir.dot(A.prev)))) * 180 / Math.PI * 60; if (fight && !C.cine) A.rateAll.push(d); if (deflt && A.prevD) A.rate.push(d); }
        A.prev = dir; A.cuts = cuts; A.prevD = deflt;
        const far = pr(hp.clone().add(V(-hp.x * 0.5, 0, -15)));   // 道の先 15m（道の中ほど寄り）が画の上 1/3（縦 0.06〜0.34、横の内）に入るか
        const bx = hp.x - cam.position.x, bz = hp.z - cam.position.z, brg = Math.abs(Math.atan2(bx, Math.abs(bz))) * 180 / Math.PI, vy = Math.abs(Math.atan2(dir.x, Math.abs(dir.z))) * 180 / Math.PI;   // 主人公から見たカメラの置き場の角・視線の向きの角（どちらも道の向きから）
        if (fight) { A.n++; if (inn(road)) A.road++; if (ok2) A.body++; A.hH.push(hf[1] - hh[1]); if (far[2] < 1 && far[0] > 0 && far[0] < 1 && far[1] > 0.04 && far[1] < 0.34) A.far++; if (deflt) { A.brg.push(brg); A.vyaw.push(vy); } }
        last = { mode: S.mode, fight, road: inn(road), body: ok2, hH: +(hf[1] - hh[1]).toFixed(3), roadXY: [+road[0].toFixed(2), +road[1].toFixed(2)], d: S.e ? +Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z).toFixed(2) : null, px: +S.p.x.toFixed(2), ex: S.e ? +S.e.x.toFixed(2) : null, yaw: +(Math.atan2(-dir.x, -dir.z) * 180 / Math.PI).toFixed(1), pitch: +(Math.asin(dir.y) * 180 / Math.PI).toFixed(1), fov: +cam.fov.toFixed(1), cine: !!C.cine }; }
      return last; });
    const fn = path.join(OUT, `s${String(s).padStart(2, '0')}.jpg`); await p.screenshot({ path: fn, type: 'jpeg', quality: 80 }); files.push(fn); if (m) m.s = s; log.push(m);
  }
  const A = await p.evaluate(() => { const A = window.__c3, q = (a, p) => { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y); return +b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(3); };
    return { ticks: A.n, roadFrac: +(A.road / Math.max(1, A.n)).toFixed(3), bodyFrac: +(A.body / Math.max(1, A.n)).toFixed(3), hHmed: q(A.hH, 0.5), farTop3: +(A.far / Math.max(1, A.n)).toFixed(3), bearingMed: q(A.brg, 0.5), bearing: [q(A.brg, 0.1), q(A.brg, 0.9)], viewYawMed: q(A.vyaw, 0.5), hH: [q(A.hH, 0.05), q(A.hH, 0.95)], rateMax: q(A.rate, 1), rateP99: q(A.rate, 0.99), rateP95: q(A.rate, 0.95), rateN: A.rate.length, rateAllMax: q(A.rateAll, 1), camStats: window.__slice.cam.stats() }; });
  const fr = log.filter((m) => m && m.fight), sheetStat = { frames: log.length, fightFrames: fr.length, road: fr.filter((m) => m.road).length, body: fr.filter((m) => m.body).length };
  fs.writeFileSync(path.join(OUT, 'log.json'), JSON.stringify({ NAME, SEED, errs, A, sheetStat, log }, null, 1));
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'sheet.jpg'), ...files], { env: { ...process.env, COLS: '10', H: '300' } });
  console.log(JSON.stringify({ NAME, A, sheetStat, errs: errs.length, errList: errs.slice(0, 3) }));
  await b.close(); })();
