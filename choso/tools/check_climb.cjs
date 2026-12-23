// 登りの確かめ：島の岩山を四方から実際の決まり（game/js/climb.js の step）で登らせ、一息で登る高さが 18m を超える所と、詰まる所を挙げる
// 使い方：tools/heavy.sh node tools/check_climb.cjs [x z 始まりの半径 頂の高さ 刻みの角度]　既定は忘れ村の島。GAME=別のゲームの置き場（世界の試し焼きは WORLD=フォルダ）
const { chromium } = require(process.env.PW ?? '/opt/node22/lib/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.GAME ?? path.join(__dirname, '../game'), [cx = -1150, cz = 1900, R = 135, TOP = 97, STEP = 20] = process.argv.slice(2).map(Number), mt = { js: 'text/javascript', html: 'text/html', json: 'application/json', webp: 'image/webp', bin: 'application/octet-stream' };
const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; let f = path.join(root, u); if (process.env.WORLD && u.startsWith('/assets/world/')) f = path.join(process.env.WORLD, u.slice(14)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': mt[u.split('.').pop()] ?? 'text/plain' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 200, height: 100 } }); p.on('pageerror', e => console.log('誤り', e.message));
  await p.goto(`http://localhost:${s.address().port}/?test&dpr=1`); await p.waitForFunction('window.__g&&__g.ready', null, { timeout: 200000 });
  const out = await p.evaluate(async ([cx, cz, R, TOP, STEP]) => {
    const g = window.__g, W = g.W, { Climb } = await import('/js/climb.js'), cl = new Climb(W), out = []; g.R.render = () => { };
    for (let b = 0; b < 360; b += STEP) {
      const a = b * Math.PI / 180, P = { pos: g.P.pos.clone(), r: g.P.r ?? .32, stm: 1e9, face: 0, sp: 0, yv: 0, cl: null }; P.pos.set(cx + Math.sin(a) * R, 0, cz + Math.cos(a) * R); await W.ready(P.pos.x, P.pos.z); P.pos.y = W.ground(P.pos.x, P.pos.z, W.raw(P.pos.x, P.pos.z) + 1); const L = [], dt = 1 / 30; let y0 = 0, still = 0, py = P.pos.y, side = 0, sideT = 0, fall = 0, n = 0, why = '時間切れ', rest = 0;
      for (; n < 9000; n++) {
        if (n % 12 === 0) { W.tiles.tick(P.pos.x, P.pos.z, 0, 0, 4); while (W.rocks?.tick(P.pos, 1)) await new Promise(r => setTimeout(r, 2)); }
        const dir = Math.atan2(cx - P.pos.x, cz - P.pos.z); if (P.pos.y > TOP) { why = '頂'; break; }
        if (P.cl) { const r = cl.step(P, { mx: sideT > 0 ? side : 0, my: sideT > 0 ? .35 : 1 }, dt); if (r) { const h = P.pos.y - y0; if (h > 1) L.push([+h.toFixed(1), +P.pos.y.toFixed(1), r]); if (r === 'fall') { fall++; P.pos.y = Math.max(P.pos.y - 1, W.ground(P.pos.x, P.pos.z, P.pos.y)); } else rest++; } }
        else { const d = dir + (sideT > 0 ? side * 1.2 : 0), x = P.pos.x, z = P.pos.z; W.move(P.pos, Math.sin(d) * 3 * dt, Math.cos(d) * 3 * dt, P.r); const gy = W.ground(P.pos.x, P.pos.z, P.pos.y); P.pos.y = gy; if (Math.hypot(P.pos.x - x, P.pos.z - z) < 1.2 * dt) { const f = cl.face(P.pos, P.pos.y + 1.1, dir); if (cl.dist(P.pos.x, P.pos.y + .75, P.pos.z, dir, P.r + .5) < P.r + .49) { P.cl = { a: f, ph: 0, t: 0, dx: 0, dy: 0, m: null, leap: 0, y0: P.pos.y }; y0 = P.pos.y; } } }
        sideT -= dt; if (P.pos.y > py + .5) { py = P.pos.y; still = 0; } else still += dt; if (still > 4) { still = 0; py = P.pos.y; side = fall + n & 1 ? 1 : -1; sideT = 2.5; if ((P.stuck = (P.stuck ?? 0) + 1) > 7) { why = '詰まり'; break; } }
      }
      out.push({ 方角: b, 結果: why, 着いた高さ: +P.pos.y.toFixed(1), 一息の最大: Math.max(0, ...L.map(q => q[0])), 休み: rest, 落ち: fall, 所: [+P.pos.x.toFixed(1), +P.pos.z.toFixed(1)], 登り: L.map(q => q[0] + '→' + q[1]).join(' ') });
    } return { out, 当たり: W.rocks?.n };
  }, [cx, cz, R, TOP, STEP]);
  for (const o of out.out) console.log(Object.entries(o).map(([k, v]) => k + ' ' + v).join('　')); const bad = out.out.filter(o => o.結果 !== '頂' || o.一息の最大 > 18); console.log(`頂に着いた方角 ${out.out.filter(o => o.結果 === '頂').length}/${out.out.length}　一息 18m を超える方角 ${out.out.filter(o => o.一息の最大 > 18).length}　近くの岩の箱 ${out.当たり}`); await b.close(); s.close(); process.exit(bad.length ? 1 : 0);
});
