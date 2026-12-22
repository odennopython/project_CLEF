// qa_lib.js（QA、docs/149）：人の遊び方で通す道具の土台。qa_sweep.js・qa_regress.js が使う。
//   - どのページも manual（時は L.tick で進める。swiftshader の生の描画は 2〜3 コマ/秒で、人の速さで遊べないため）。読み直した先のページにも manual を足す
//   - 指は CDP のタッチ（Input.dispatchTouchEvent）で、画面の座標に触れる＝上に別の層が被っていれば、その層に当たる（人と同じ）
//   - 測り：主人公の足と頭の画面の y、体の向き（カメラに背を向けて 0°、正面を向けて 180°）、見えている UI の層、はみ出した文字、鳴った音、読み直しの数
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const W = +process.env.QA_VW || 390, H = +process.env.QA_VH || 844;   // QA_VW・QA_VH：画面の大きさを替えて撮る（docs/185。既定は 390×844）
// index.html を開くたびに manual を足す（殻の iframe・読み直しの先も）。音の口を包んで、鳴った名と時刻を残す
// 決まった進め方（TR、docs/156 §18）：既定で入れる（QA_DET=0 で前）。window.KZ_DET＝1 を本編より先に置き（core.js の R.det）、毎コマの後に R.pending（実時間の用意の数）が 0 になるまで待つ（__qaSettle）。
//   wait() は壁の時計ではなく決まったコマ数を進める（ms × 60 / 1000）。用意が 20 秒明けない時は先へ進め、__qa.stuck に数える
//   Math.random も決まった並びに替える（種つきの小さな乱数。カメラの揺れの向き・飛ぶ物など、本編は種なしで引いている）
const DET = process.env.QA_DET !== '0';
// QA_BAKEPAINT=1：焼いた町の絵（js/bakedpaint.js）を web でも使う旗（localStorage kz.bakepaint＝1。アプリの中と同じ道）を立てて回し、開いた文書ごとに使ったか（loadInfo.paint）を BPSTAT に集める
const BAKE = process.env.QA_BAKEPAINT === '1', BPSTAT = [];
const INIT = `(() => { ${BAKE ? "try { localStorage.setItem('kz.bakepaint', '1'); } catch (e) {}" : ''} ${DET ? 'window.KZ_DET = 1; { let a = 0x2545f491; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }' : ''} window.__qaSettle = async () => { const R = window.RIDE; if (!R || !R.det || !(R.pending > 0)) return 0; const t0 = performance.now(); while (R.pending > 0) { if (performance.now() - t0 > 20000) { window.__qa.stuck = (window.__qa.stuck || 0) + 1; break; } await new Promise((r) => setTimeout(r, 1)); } return performance.now() - t0; };
  try { if (/\\/index\\.html/.test(location.pathname) && !/[?&]manual(=|&|$)/.test(location.search)) history.replaceState(null, '', location.pathname + (location.search ? location.search + '&' : '?') + 'manual' + location.hash); } catch (e) {}
  window.__qa = { sfx: [], t0: performance.now() }; try { if (/\\/index\\.html/.test(location.pathname)) sessionStorage.setItem('qa.loads', String(+(sessionStorage.getItem('qa.loads') || 0) + 1)); } catch (e) {}
  const wrap = () => { const A = window.RIDE && window.RIDE.audio; if (!A || !A.sfx || A.__qa) return !!(A && A.__qa); const f = A.sfx; A.sfx = function (n, o) { try { window.__qa.sfx.push([String(n), +(performance.now()).toFixed(0), window.RIDE.time ? +window.RIDE.time.real.toFixed(3) : 0]); } catch (e) {} return f.apply(this, arguments); }; A.__qa = 1; return true; };
  const iv = setInterval(() => { if (wrap()) clearInterval(iv); }, 50); })();`;
async function openQA(b, q, o = {}) {
  const init = (o.init || '') + '\n' + INIT;
  const r = await open(b, W, H, o.dpr || 1, q, Object.assign({}, o, { init, touch: true }));
  const page = r.p.shellPage || r.p; r.loads = [];   // index.html の文書が読まれた記録（殻の iframe の入れ替え・location.replace の両方）
  page.on('framenavigated', (f) => { const u = f.url(); if (/\/slice2\/index\.html/.test(u)) r.loads.push({ at: Date.now(), url: u.replace(/^.*\?/, '?').slice(0, 120), main: f === page.mainFrame() }); });
  r.page = page; r.cdp = await page.context().newCDPSession(page);
  try { const c = await page.context().newCDPSession(page); await c.send('Debugger.enable'); DBG.set(page, { c }); } catch (e) { /* 止められなくても測りは続ける */ }   // 殻の時は殻の頁（iframe が同じ処理の中なら止まる）
  if (BAKE) { try { const d = await r.p.evaluate(() => { const L = window.__slice; return L && L.loadInfo ? L.loadInfo.paint || null : null; }); BPSTAT.push(d); } catch (e) { BPSTAT.push(null); } }   // QA_BAKEPAINT：開いた文書で焼いた町の絵を使ったか（docs/156 §19.11）
  return r;
}
// index.html の文書が読まれた数（読み直し・殻の iframe の入れ替え。sessionStorage は殻と iframe で同じ）
const loads = (r) => r.page.evaluate(() => +(sessionStorage.getItem('qa.loads') || 0)).catch(() => -1);
const games = (p) => { const page = p.shellPage || p; const fr = page.frames().filter((f) => /\/slice2\/index\.html/.test(f.url())); return fr.length ? fr : [page.mainFrame()]; };
// 時を進める（全部の遊びの文書。殻の入れ替えの間は前と次の両方）。draw＝最後のコマを描く
// 固まり（JS が戻らない）を見張る：1 回の tick が FREEZE_MS（既定 45 秒）を越えたら、CDP で止めてスタックを取り、Error('freeze …') を投げる（docs/154 Q1）
const FREEZE_MS = +(process.env.QA_FREEZE_MS || 45000); const DBG = new WeakMap();   // 頁 → 先に有効にした Debugger（固まった後では enable が戻らない）
async function tick(p, n = 1, draw = true) { for (const f of games(p)) { let tm; const run = f.evaluate(async ([n, draw]) => { const L = window.__slice; if (!L || !L.ready || !L.tick) return; for (let i = 0; i < n; i++) { L.tick(1 / 60, draw && i === n - 1); if (window.__qaSettle) await window.__qaSettle(); } }, [n, draw]).catch(() => {});   // 毎コマの後に実時間の用意が明けるのを待つ（決まった進め方の時だけ待つ）
  const to = new Promise((res) => { tm = setTimeout(() => res('TO'), FREEZE_MS); }); const r = await Promise.race([run, to]); clearTimeout(tm);
  if (r === 'TO') { let stack = ''; const lim = (pr, ms) => Promise.race([pr, new Promise((res) => setTimeout(() => res(null), ms))]);
    try { const D = DBG.get(p.shellPage || p); if (D) { const ev = new Promise((res) => D.c.once('Debugger.paused', res)); D.c.send('Debugger.pause').catch(() => {}); const e = await lim(ev, 8000); if (e) { stack = e.callFrames.slice(0, 6).map((x) => x.functionName + '@' + x.url.replace(/^.*\//, '').replace(/\?.*$/, '') + ':' + (x.location.lineNumber + 1)).join(' < '); D.c.send('Debugger.resume').catch(() => {}); } } } catch (er) { /* */ }
    throw new Error('freeze（' + FREEZE_MS / 1000 + ' 秒戻らない）' + stack); } } }
// 人の待ち：壁の時計で ms 待ちながら、その間の遊びの時も進める（CSS の動きと遊びの時を揃える）
async function wait(p, ms, draw = false) { if (DET) { let k = Math.round(ms * 60 / 1000); while (k > 0) { const n = Math.min(6, k); await tick(p, n, draw); k -= n; await (p.shellPage || p).waitForTimeout(40); } await tick(p, 1, true); return; }   // 決まった進め方：決まったコマ数
  const t0 = Date.now(); while (Date.now() - t0 < ms) { await tick(p, 6, draw); await (p.shellPage || p).waitForTimeout(40); } await tick(p, 1, true); }
// 指：画面の座標に触れる（指を置いて dur ms で離す）
async function tap(r, x, y, dur = 60) { const c = r.cdp; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await r.page.waitForTimeout(dur); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
async function flick(r, dir, x = 195, y = 560) { const v = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[dir], c = r.cdp; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
  for (let k = 1; k <= 3; k++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + v[0] * 25 * k, y: y + v[1] * 25 * k, id: 1 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
// 要素を探して、その真ん中に指で触れる。見つからない・画面の外・上に別の物が被る時は理由を返す（触れはする＝人と同じに被った物に当たる）
async function tapSel(r, sel, text, o = {}) { const p = r.p;
  const info = await p.evaluate(([sel, text]) => { const names = text == null ? null : [].concat(text);
    const els = [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
    const onTop = (x) => { const b = x.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === x || x.contains(t)); };
    const pick = (f) => { const c = els.filter(f); return c.find(onTop) || c[0]; };   // 同じ名が重なる時は、一番上に見えている方（人が触れられる方）
    const e = names ? pick((x) => names.some((n) => x.textContent.trim() === n || x.getAttribute('aria-label') === n)) || pick((x) => names.some((n) => x.textContent.trim().includes(n))) : pick(() => true);
    if (!e) return { miss: 1, have: els.map((x) => x.textContent.trim().slice(0, 16)) };
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, top = document.elementFromPoint(x, y);
    return { x, y, label: e.textContent.trim().slice(0, 20), covered: top && top !== e && !e.contains(top) ? (top.className && top.className.baseVal == null ? String(top.className) : top.tagName).slice(0, 60) : null, off: x < 0 || x > innerWidth || y < 0 || y > innerHeight }; }, [sel, text]);
  if (info.miss) { if (o.must !== false) throw new Error('無い ' + sel + ' ' + [].concat(text || []).join('|') + ' 有る:' + (info.have || []).join(',')); return info; }
  await tap(r, info.x, info.y, o.dur || 60); return info; }
// 主人公の測り：足（root）と頭の画面の y（0＝上、1＝下）、体の向き（肩の線から。カメラに背 0°、正面 180°）、頭の向き
async function heroProbe(p) { return p.evaluate(() => { const L = window.__slice; if (!L || !L.hero || !L.camera) return null; const T = L.THREE, h = L.hero, cam = L.camera; cam.updateMatrixWorld(true); h.root.updateMatrixWorld(true);
  const V = () => new T.Vector3(), pr = (v) => { const q = v.clone().project(cam); return [+(q.x * 0.5 + 0.5).toFixed(3), +(0.5 - q.y * 0.5).toFixed(3)]; };
  const HB = h.vrm && h.vrm.humanoid, bn = (n) => (HB ? HB.getRawBoneNode(n) : null);
  const foot = h.root.getWorldPosition(V()), headN = bn('head'), head = headN ? headN.getWorldPosition(V()) : foot.clone().add(new T.Vector3(0, 1.7, 0));
  const cf = cam.getWorldDirection(V()); cf.y = 0; cf.normalize();
  const yaw = (f) => { f.y = 0; if (f.lengthSq() < 1e-6) return null; f.normalize(); return Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(cf)))) * 180 / Math.PI); };
  let body = null; { const ls = bn('leftShoulder') || bn('leftUpperArm'), rs = bn('rightShoulder') || bn('rightUpperArm'); if (ls && rs) { const r = rs.getWorldPosition(V()).sub(ls.getWorldPosition(V())); body = yaw(new T.Vector3(0, 1, 0).cross(r)); } }
  let hips = null; { const ls = bn('leftUpperLeg'), rs = bn('rightUpperLeg'); if (ls && rs) { const r = rs.getWorldPosition(V()).sub(ls.getWorldPosition(V())); hips = yaw(new T.Vector3(0, 1, 0).cross(r)); } }
  let face = null; if (headN) { const q = headN.getWorldQuaternion(new T.Quaternion()); face = yaw(new T.Vector3(0, 0, 1).applyQuaternion(q)); }   // 頭の骨の +z（VRM の顔の向き。生の骨は模型によって軸が違うので、肩の線の方を主に見る）
  const F = pr(foot), Hd = pr(head);
  return { foot: F, head: Hd, hPx: Math.round((F[1] - Hd[1]) * innerHeight), body, hips, face, vis: h.root.visible, camY: +cam.position.y.toFixed(2), camFov: cam.fov }; }); }
// 画面の状態：遊びの段、UI の層（見えている .kz の種類）、はみ出し、二重の層
async function uiProbe(p) { return p.evaluate(() => { const R = window.RIDE, S = R && R.combat && R.combat.sim && R.combat.sim();
  const visible = (e) => { if (!e.isConnected) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; const b = e.getBoundingClientRect(); return b.width > 2 && b.height > 2; };
  const layers = [...document.querySelectorAll('.kz[data-kind]')].filter((e) => visible(e) && !e.classList.contains('out')).map((e) => e.dataset.kind);
  const dup = layers.filter((k, i) => layers.indexOf(k) !== i);
  // はみ出し：文字を持つ見える要素で、画面の左右の外へ出た物・切れた物（overflow:hidden で中身が幅を越える）
  const over = []; for (const e of document.querySelectorAll('#ui *, .kz *, #kzDojo *')) { if (over.length > 8) break; if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue; if (!visible(e)) continue;
    const b = e.getBoundingClientRect(), cs = getComputedStyle(e); if (b.right > innerWidth + 1 || b.left < -1) { if (!e.closest('.roll, .mp, .rail, [data-scroll]') && !/scroll|auto/.test(getComputedStyle(e.parentElement).overflowX)) over.push(['off', e.textContent.trim().slice(0, 18), Math.round(b.left), Math.round(b.right)]); }
    else if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 2) over.push(['clip', e.textContent.trim().slice(0, 18), e.scrollWidth, e.clientWidth]); }
  return { phase: R && R.state.phase, kind: R && R.home && R.home.kind(), mode: S && S.mode, ei: S ? S.ei : -1, layers, dup, over, err: (document.getElementById('err') || {}).textContent || '', fail: !!document.getElementById('fail'), url: location.search.replace(/&?manual/, '').slice(0, 100) }; }); }
// 鳴った音（前回からの差）と、同じ音が 60ms 以内に重なった数
async function sfxTake(p) { return p.evaluate(() => { const q = window.__qa; if (!q) return null; const a = q.sfx.splice(0); const dbl = []; for (let i = 1; i < a.length; i++) for (let j = i - 1; j >= 0 && a[i][1] - a[j][1] < 60; j--) if (a[j][0] === a[i][0] && !/^(step|wind|ride|roll|hop_chi)/.test(a[i][0])) { dbl.push(a[i][0]); break; } return { n: a.length, names: a.map((x) => x[0]), dbl }; }).catch(() => null); }
// 保存の写し（数の食い違いを見る）
async function saveSnap(p) { return p.evaluate(() => { const g = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }; const M = window.RIDE && window.RIDE.meta, Wd = window.RIDE && window.RIDE.swords;
  return { tama: M ? M.tama() : null, lv: M ? M.lv() : null, saveTama: (g('kazekiri.meta.v1') || {}).tama, prog: g('kazekiri.progress.v1'), sw: Wd ? { eq: Wd.eqId(), own: Wd.owned().map((s) => s.id + ':' + s.n + '/' + s.togi) } : null, swSave: g('kazekiri.swords.v1') }; }); }
// 画を撮る（描いてから）。名は OUT/name.png
async function shot(p, out, name) { await tick(p, 1, true); const f = path.join(out, name + '.png'); await (p.shellPage || p).screenshot({ path: f, timeout: 60000 }).catch((e) => console.log('shot skip', name, e.message.split('\n')[0])); return f; }
const PROG = (o = {}) => Object.assign({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: { 1: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 200 }, 2: { tries: 1, clears: 1, deaths: 0, maxSet: 11, bestSec: 230 }, 3: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 260 }, 4: { tries: 1, clears: 0, deaths: 1, maxSet: 4, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, shown: { cut: 1 }, ring: { best: 3, fights: 6, tries: 2, deaths: 2 } }, o);
const META = (o = {}) => Object.assign({ v: 1, lv: 12, xp: 20, total: 3000, tama: 2400, first: { 1: 1, 2: 1, 3: 1 }, ms: {}, ringBest: 0, bought: 0, tipStat: 1 }, o);
// 保存を入れる init（最初の 1 回だけ。読み直しの後は残す）
const seed = (prog, meta, extra = '') => `(() => { try { if (window.top === window && !sessionStorage.getItem('__qa_seed')) { localStorage.clear(); ${prog ? `localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(JSON.stringify(prog))});` : ''} ${meta ? `localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(JSON.stringify(meta))});` : ''} ${extra} sessionStorage.setItem('__qa_seed', '1'); } } catch (e) {} })();`;
// 遊びの文書が用意できるまで待つ（読み直し・入れ替えの後）
async function waitReady(p, ms = 120000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const fr = games(p), f = fr[fr.length - 1]; const ok = await f.evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false); if (ok) return Date.now() - t0; await tick(p, 4, false); await (p.shellPage || p).waitForTimeout(250); } return -1; }
module.exports = { BPSTAT, loads, openQA, launch, tick, wait, tap, flick, tapSel, heroProbe, uiProbe, sfxTake, saveSnap, shot, PROG, META, seed, waitReady, games, SLICE2, W, H };
