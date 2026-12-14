// ストアの素材を撮る道具（RV、docs/182。MK の頼み (e)／AU A9、docs/171 §8）。
//   決まった入力（種・自動の遊び手・時刻の台本）で同じ遊びを再生し、1 コマずつ描いて書き出す。実時間に縛られない（?manual で遊びの時計は tick だけで進む）。
//   ?clean：開発の印（開発の釦・版の字・#stats・#err・開発の板）と計測の表示（perfhud）を全部消す。音は書き出さない（動画は無音。曲は入らない＝docs/171 §7.6）。
//   使い方：node tools/rv_capture.js [台本=tools/capture_plan.json] [名…]   名を付ければその場面だけ。出力は RVCAP_OUT（既定 docs/shots/store/）
//   静止画：size '6.9'＝440×956×3＝1320×2868、'6.3'＝402×874×3＝1206×2622。動画：443×960×2＝886×1920、30fps の連番（ffmpeg があれば mp4 も。無音）
const Q = require('./qa_lib'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), crypto = require('crypto');
const args = process.argv.slice(2), planF = args[0] && args[0].endsWith('.json') ? args.shift() : path.join(__dirname, 'capture_plan.json'), only = new Set(args);
const PLAN = JSON.parse(fs.readFileSync(planF, 'utf8')), OUT = process.env.RVCAP_OUT || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'store'); fs.mkdirSync(OUT, { recursive: true });
const SIZE = { '6.9': [440, 956, 3], '6.3': [402, 874, 3], prev: [443, 960, 2], small: [220, 478, 1] };
const BASE = (s) => `stage=${s.stage}&autostart&bot=${s.bot || 'human'}&seed=${s.seed || 7}&q=${s.q || 'high'}&noteach&clean&life=0` + (s.duel != null ? `&duel=${s.duel}` : '') + (s.query ? '&' + s.query : '');
// 1 つの場面を開く（大きさは静止画・動画で別）。台本の出来事（'k' の型）を数える口を置く
async function openAt(b, s, size) { const [w, h, d] = SIZE[size]; const r = await Q.openQA(b, BASE(s), { dpr: d, init: Q.seed(Q.PROG(s.prog || { cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } }), Q.META()) });
  const page = r.p.shellPage || r.p; await page.setViewportSize({ width: w, height: h }); const p = r.p; await Q.tick(p, 30, false);
  await p.evaluate(() => { window.__cap = { f: 0, ev: {} }; window.RIDE.bus.on('k', (e) => { if (e && e.type) { const E = window.__cap.ev; (E[e.type] = E[e.type] || []).push(window.__cap.f); } }); });
  if (s.bot !== 'off') await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
  return { r, p, page }; }
// 遊びを n コマ（1/60 秒）進める。台本の動き（acts：{ at: 秒, do: 'devKill' }）を、その時刻に起こす
async function step(p, n, draw, acts, t0) { for (let i = 0; i < n; i++) { const f = await p.evaluate(() => ++window.__cap.f); for (const a of acts || []) if (!a.done && f >= t0 + Math.round(a.at * 60)) { a.done = true; await p.evaluate((x) => { const S = window.RIDE.combat.sim(); if (x === 'devKill' && S && S.devKill) S.devKill(); }, a.do); } await Q.tick(p, 1, draw && i === n - 1); } }
// 始めの時：{ t: 秒 } か { ev: 'parry', nth: 1, pre: 秒 }（出来事は 1 回目の通しで何コマ目かを数え、開き直して同じ所まで進める＝決まった入力なら同じ遊び）
async function findFrame(b, s) { if (!s.from || s.from.t != null) return Math.round(((s.from && s.from.t) || 0) * 60);
  const { r, p } = await openAt(b, s, 'small'); let f = null; for (let i = 0; i < 9000 && f == null; i += 6) { await step(p, 6, false); f = await p.evaluate((x) => { const E = window.__cap.ev[x.ev]; return E && E.length >= (x.nth || 1) ? E[(x.nth || 1) - 1] : null; }, s.from); }
  await (r.p.shellPage || r.p).close().catch(() => {}); if (f == null) throw new Error(`${s.name}：出来事 ${s.from.ev} が来ない`); return Math.max(0, f - Math.round((s.from.pre || 0) * 60)); }
async function still(b, s) { const at = await findFrame(b, s) + Math.round((s.after || 0) * 60), out = [];
  for (const size of s.sizes || ['6.9', '6.3']) { const { r, p, page } = await openAt(b, s, size); await step(p, at, false, s.acts, 0); await Q.tick(p, 1, true);
    if (s.from && s.from.ev) console.log(`  ${s.name} ${size}：${s.from.ev} のコマ ${JSON.stringify(await p.evaluate((x) => window.__cap.ev[x] || [], s.from.ev))}（1 回目の通しでは ${at - Math.round((s.after || 0) * 60)}）`);   // 決まった入力なら同じコマに来る
    const f = path.join(OUT, `${s.name}_${SIZE[size][0] * SIZE[size][2]}x${SIZE[size][1] * SIZE[size][2]}.png`); await page.screenshot({ path: f }); out.push(path.basename(f));
    const dev = await p.evaluate(() => [...document.querySelectorAll('#stats,#err,#devp,.kz-devb,.kz-ver')].filter((e) => getComputedStyle(e).display !== 'none' && (e.textContent || '').trim()).map((e) => e.id || e.className));
    if (dev.length || r.errs.length) console.log(`  ${s.name} ${size}：映った開発の印 ${JSON.stringify(dev)} errs ${r.errs.length}`); await page.close(); }
  return { name: s.name, frame: at, out }; }
async function clip(b, s) { const at = await findFrame(b, s), n = Math.round(s.dur * 30), dir = path.join(OUT, s.name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const { r, p, page } = await openAt(b, s, 'prev'); await step(p, at, false, s.acts, 0); const hs = [];
  for (let k = 0; k < n; k++) { await step(p, 2, true, s.acts, 0); const f = path.join(dir, `${String(k).padStart(4, '0')}.png`); const buf = await page.screenshot({ path: f }); hs.push(crypto.createHash('md5').update(buf).digest('hex').slice(0, 6)); }
  await page.close(); return { name: s.name, frame: at, n, dir: path.relative(OUT, dir), errs: r.errs.length, h0: hs[0] }; }
(async () => { const b = await Q.launch(), res = [];
  for (const s of PLAN.stills || []) if (!only.size || only.has(s.name)) { const t = Date.now(); res.push(Object.assign(await still(b, s), { sec: Math.round((Date.now() - t) / 1000) })); console.log(JSON.stringify(res[res.length - 1])); }
  for (const s of PLAN.clips || []) if (!only.size || only.has(s.name)) { const t = Date.now(); res.push(Object.assign(await clip(b, s), { sec: Math.round((Date.now() - t) / 1000) })); console.log(JSON.stringify(res[res.length - 1])); }
  // 動画：台本の clips を順に繋いで 1 本（ffmpeg があれば。無音。H.264、yuv420p、30fps、886×1920）
  for (const v of PLAN.videos || []) { if (only.size && !v.parts.some((x) => only.has(x))) continue; let ok = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch (e) { ok = false; }
    if (!ok) { console.log(`${v.name}：ffmpeg が無いので連番まで`); continue; } const lst = path.join(OUT, v.name + '.txt'); fs.writeFileSync(lst, v.parts.map((x) => `file '${path.join(OUT, x)}/%04d.png'`).join('\n'));
    const mp4 = path.join(OUT, v.name + '.mp4'), parts = v.parts.map((x) => path.join(OUT, x)), tmp = []; for (const d of parts) { const o = d + '.mp4'; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(d, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-an', o]); tmp.push(o); }
    fs.writeFileSync(lst, tmp.map((o) => `file '${o}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', '-an', mp4]); for (const o of tmp) fs.unlinkSync(o); fs.unlinkSync(lst); console.log(`${v.name}：${path.relative(OUT, mp4)}`); }
  await b.close(); })().catch((e) => { console.error(e); process.exit(1); });
