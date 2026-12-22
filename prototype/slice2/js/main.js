// main.js（slice2＝縦画面の版、docs/78。slice の main.js を写して直した）：縦画面 9:19.5、二人は街の流れ（−z）に乗ったまま道の上を前後左右に動く。人物・光・カメラは present.js／cam.js が模擬（combat.js）から作る。
// 以下は元の説明：夕方の一本道（prototype/lab の街・空・水たまり・後処理）の上で、ride の戦闘（combat.js）をナギと定速会で遊ぶ。docs/75。
// 世界：街の区間（約 185m）を3つ並べ、カメラが通り過ぎた区間を先へ送る（影の地図は元の区間だけを描き、材質が z を折り返して読む）。地面と道は長く一枚で敷く（水たまりは世界座標のノイズなので継ぎ目が無い）。遠景の板は二人と一緒に進む。
// 人物と効果とカメラは「乗り物の座標」（ride＝主人公が原点、相手は +x）に置き、ride を街の中で -z へ進める。combat.js の座標（主人公＝原点）はそのまま使える。
import { ktx2 } from './ktx2.js';
import * as THREE from 'three';
import { U, sunDir, THEME, setNightDefines, NOON, STAGE } from './mat.js';
import { preloadPaint, BP as BPAINT } from './bakedpaint.js';   // 焼いた町の絵（docs/156 §19.11）
import { bakeSky, makeDome, makeNoise, useBakedSky, bakeHighClouds } from './sky.js';
import { setupNight, LAMP } from './night.js';
import { buildWorld, chunkGeometry, roadSeams } from './world.js';
import { TR_ON } from './terrain.js';   // 高低差（docs/137 §2）。高さの無いステージでは何もしない
import { makePost } from './post.js';
import { linkFx, ENV } from './shade.js';
import { makeChar, fitEnv, VRM_MIRRORS, ROLE_OF, VRM_OF } from './chars.js';
import { setRenderer as setNativeRenderer, texShared } from './native.js';
import { makeFx, COL, SHADOW } from './fx.js';
import { makeCam } from './cam.js';
import { makeAmbient } from './ambient.js';
import { makePresent } from './present.js';
import { makeRevive } from './revive.js';
import { installFeel } from './feel.js';
import { installFx2 } from './fx2.js';
import { makeClash } from './clash.js';
import { makeHeavy } from './sk_heavy.js';
import { makeIai } from './iai.js';
import { makeKazeCue } from './kazecue.js';   // 風乗りの合図（docs/149 §8。?kazecue=0 で無し）
import { makeSea, RIDE_GLOW_GLSL } from './stage5.js';
import { LOOK_UNI } from './look_uni.js';
import { buildWait } from './ride_wait.js';
import { TSUJI, TS, ST as TS_ST, partAt, tsujiTerrain } from './tsuji.js';   // ?tworld=1：エンドの 0 段の試し（docs/160）。無い時は何も変えない
import { frame as budgetFrame, step as budgetStep, BUDGET } from './budget.js';
import { PF2, WARME, quietRandom, keepPrograms, warmSpread, fastSkinSphere, fastSkinNormalize, topRide } from './perf2.js';   // docs/127 §8：遊びの最中の毎コマの軽さ（?perf2=0 で前）   // docs/127：組み立ての時間の予算（コマの区切りを知らせる）

const ASSETS = '../slice/assets/';   // 街の焼いた絵と家の形は縦切り（slice）の物をそのまま読む（11MB の写しを置かない）
window.THREE = window.THREE || THREE;   // combat.js は window.THREE で作業用のベクトルを作る
const R = window.RIDE, Q = R.query, flag = (k, d) => (Q.has(k) ? Q.get(k) !== '0' : d);
// 実機の測り（docs/127 §8）：?perfhud で入れ、端末に覚える（ホームから入り直しても続く）。?perfhud=0 で消す。既定は読み込まない
const PHUD = (() => { try { if (Q.has('clean')) return false; /* ?clean（RV、docs/182）：ストアの素材を撮る時。開発の印・計測の表示を全部消す */ if (Q.has('perfhud')) { const on = Q.get('perfhud') !== '0'; localStorage.setItem('kz.perfhud', on ? '1' : '0'); return on; } return localStorage.getItem('kz.perfhud') === '1'; } catch (e) { return Q.has('perfhud') && Q.get('perfhud') !== '0'; } })();
const PERF1 = flag('perf', true);   // docs/127 P1：長いコマを潰す直し。?perf=0 で前

// ── 画質の段（docs/75 §10）。?q=high|mid|low で固定、無ければ自動（高から始め、重い時だけ下げる。上げない＝docs/66 §2）──
// 梯子の順は docs/74 §4（雲の2つ目の標本→壁の細部→雲を焼いた絵へ）に、描画先（MSAA・画素比）と影・遠景の手を足した。各段は前の段を含む
const LADDER = [
  { name: 'high' },
  { name: 'h1', cloudLite: 1 },                          // 74§4-1：雲の太陽側の2つ目の標本を省く
  { name: 'h2', detailNear: 1 },                         // 74§4-2：壁の細部を 25m より先で切る
  { name: 'mid', msaa: 2 },                              // ＝?q=mid
  { name: 'm1', cloudBaked: 1 },                         // 74§4-3：頭上の雲を焼いた絵（4096 幅）へ
  { name: 'm2', dpr: 1.5, msaa: 0 },                     // 画素比 1.5・MSAA なし（FXAA は残す）
  { name: 'low', shadowN: 6, farCull: 230, lod: 70 },    // ＝?q=low：影の標本 12→6、街を描く距離 270→230m、簡略版を 110→70m から
  { name: 'l1', dpr: 1.0 },                              // 自動の最後の手（固定の段には無い）
];
const BASE = { cloudLite: 0, detailNear: 0, cloudBaked: 0, msaa: 4, dpr: 2, shadowN: 12, farCull: 270, lod: 110 };   // farCull 270m：遠景の板の一番手前（乗り手の約 287m 先）より手前で切る
const PRESET = { high: 0, mid: 3, low: 6 };
const qOf = (lv) => { const o = Object.assign({}, BASE); for (let i = 1; i <= lv; i++) Object.assign(o, LADDER[i]); o.name = LADDER[lv].name; o.level = lv; return o; };
const qArg = (Q.get('q') || 'auto').toLowerCase(), qFixed = qArg in PRESET;
if (qArg === 'reset') { try { localStorage.removeItem('slice.autoq'); } catch (e) { /* 無い */ } }
// iPhone/iPad（touch 端末）は低い段から始める：高（画素比 2・MSAA 4・影 2048）は GPU 約 170MB で、iOS Safari が「問題が起きました」と閉じる（実機で発生）。?q=high で上書きできる
const MOBILE = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.platform || ''));
let qStart = qFixed ? PRESET[qArg] : (MOBILE ? PRESET.low : 0);
// ── 前回の最後の記録（docs/78 §44）：pagehide／hidden が記録されていない＝異常終了（落ちた疑い）。起動の段をもう 1 つ軽くする（1 日以内・自動の時だけ。?q= の固定は触らない）。記録は 1 秒ごとに localStorage へ（下の crumb）
const PREV = (() => { try { const s = JSON.parse(localStorage.getItem('slice.crumb') || 'null'); if (s && typeof s === 'object' && s.v === 1) { s.abnormal = !s.clean; return s; } } catch (e) { /* 読めない時は無いものとして */ } return null; })();
const ABN = !!(PREV && PREV.abnormal && Date.now() - (PREV.at || 0) < 864e5 && !qFixed && !Q.has('fresh'));
if (ABN) { qStart = Math.min(LADDER.length - 1, Math.max(qStart, +PREV.qlv || 0) + 1); try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: qStart, t: Date.now() })); } catch (e) { /* 覚えられなくても今回は軽い */ } }   // 1 日は軽い段で始める（きれいに終わっても戻さない）
if (!qFixed) { try { const s = JSON.parse(localStorage.getItem('slice.autoq') || 'null'); if (s && Date.now() - s.t < 864e5 && s.lv > qStart && s.lv < LADDER.length) qStart = s.lv; } catch (e) { /* 読めない時は高から */ } }   // 前回の自動の結果（1日だけ覚える）
const QS = qOf(qStart);
// 起動時に決める物（途中では変えない）：人物のアトラス・影の地図の大きさ。低い段だけ小さくする
const TEXDROP = Q.has('texdrop') ? +Q.get('texdrop') : (QS.level >= LADDER.length - 1 ? 2 : QS.level >= PRESET.low ? 1 : 0);   // 焼いた街の絵の一番大きい段を捨てる数（docs/78 §44）：low は 1（2048²→1024²、GPU 約 100MB → 約 40MB）、異常終了の後（l1）は 2。起動時に決める
const LOADQ = { texDrop: TEXDROP, atlas: Q.has('atlas') ? +Q.get('atlas') : (QS.level >= PRESET.low ? 1024 : 2048), shadow: Q.has('shadowRes') ? +Q.get('shadowRes') : (QS.level >= PRESET.low ? 1024 : 2048) };
const LEAN = Q.get('lean') !== '0';   // 起動のメモリの山を下げる手（docs/78 §44）：KTX2 の変換を 2 本ずつ・GPU へ送った後の CPU 側の写しを捨てる・人物を 1 人ずつ組む・VRM の元データを保持しない。?lean=0 で前の動き（比べる用）
const OFF = {}; (Q.get('off') || '').split(',').filter(Boolean).forEach((k) => { OFF[k] = true; });   // ?off=seam,spdcam,bank,roll（速さの要素、docs/78 §24）,bloom,rays,flare,cap,tell,sparks,flares,trail,glow,kick,tier,sun：光の効果を種類ごとに切る（眩しさの原因の切り分け。docs/78 §12）
const opt = { off: OFF, a: true, b: true, c: true, wrap: true, night: true, roadLen: 3200, nopost: flag('nopost', false), msaa: Q.has('msaa') ? +Q.get('msaa') : QS.msaa, fxaa: true };
const host = document.getElementById('game'), canvas = document.createElement('canvas'); host.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.debug.checkShaderErrors = Q.has('dev') || Q.has('glcheck');   // docs/121 A-17：本番では shader の組み立ての結果を待って調べない（getProgramInfoLog が組み立てを待つ同期の呼び出しになり、起動の 1.1 秒（CPU ×4）を食っていた）。?dev・?glcheck では調べる
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; setNativeRenderer(renderer);   // 素の見た目（native.js）の KTX2 の読み込みに使う
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(54, 9 / 19.5, 0.1, 6000);
const L = window.__slice = { ready: false, opt, R, U, frames: 0, log: [], Q: QS, LADDER, PRESET, qFixed, loadQ: LOADQ, loadInfo: {} };
L.progKeep = keepPrograms(THREE, renderer); fastSkinSphere(THREE); fastSkinNormalize(THREE);   // docs/127 §8.4：相手の入れ替えで program を捨てない（?perf2=0 で前）
// ── 落ちる直前の記録（docs/78 §44）：1 秒ごと（と読み込みの節目）に localStorage の slice.crumb へ最後の状態を書く。閉じる時（pagehide・hidden）は clean:true。次の起動で clean でなければ異常終了（L.prevCrumb.abnormal）。
//    表示はしない。開発者モード（js/dev.js）が window.__slice.crumb()（今の値）と window.__slice.prevCrumb（前回の最後の記録＋abnormal）を読む
L.prevCrumb = PREV; L.abnormalStart = ABN;
{ const CR = { v: 1, clean: false, at: 0, t0: Date.now(), abn: ABN ? (+PREV.abn || 0) + 1 : 0, ph: 'start', up: 0, fps: 0, qlv: qStart, q: '', stage: 0, ei: -1, mode: '', phase: '', sec: 0, calls: 0, tris: 0, tex: 0, geo: 0, progs: 0, heapMB: null, heapLim: null, ctxLost: 0, ctxRestored: 0, tickErr: 0, errs: [], mobile: MOBILE, ua: navigator.userAgent.slice(0, 120), size: null };
  const ring = new Float32Array(120); let ri = 0, rn = 0, lastW = 0;
  const fill = () => { try { const w = Math.round(performance.now()), I = L.info || {}, Rr = window.RIDE || {}, S = Rr.combat && Rr.combat.sim && Rr.combat.sim();
      CR.at = Date.now(); CR.up = +(w / 1000).toFixed(1); CR.qlv = L.Q ? L.Q.level : qStart; CR.q = L.Q ? L.Q.name : ''; CR.stage = (Rr.stages && Rr.stages.n) || 0; CR.ei = S ? S.ei : -1; CR.mode = S ? S.mode : ''; CR.phase = Rr.state ? Rr.state.phase : ''; CR.sec = Rr.time ? +Rr.time.real.toFixed(1) : 0;
      if (rn) { const a = Array.from(ring.subarray(0, Math.min(rn, 120))).sort((x, y) => x - y); CR.fps = +(1000 / a[a.length >> 1]).toFixed(1); }
      CR.calls = I.calls || 0; CR.tris = I.tris || 0; CR.tex = I.textures || 0; CR.geo = I.geometries || 0; try { CR.progs = renderer.info.programs ? renderer.info.programs.length : 0; } catch (e) { /* */ }
      const pm = performance.memory; if (pm) { CR.heapMB = +(pm.usedJSHeapSize / 1048576).toFixed(1); CR.heapLim = +(pm.jsHeapSizeLimit / 1048576).toFixed(0); }
      CR.ctxLost = L.ctxLost || 0; CR.ctxRestored = L.ctxRestored || 0; CR.tickErr = L.tickErr || 0; CR.subErr = L.subErr || 0; CR.size = L.size || null; } catch (e) { /* 記録の失敗で遊びを止めない */ } };
  const put = () => { try { localStorage.setItem('slice.crumb', JSON.stringify(CR)); } catch (e) { /* 書けなくても遊べる */ } };
  L.crumb = () => { fill(); return CR; };   // 今の値（呼ぶたびに最新へ）。dev.js から window.__slice.crumb()
  L.crumbMark = (ph) => { CR.ph = ph; fill(); put(); };   // 読み込みの節目（落ちた時にどこまで進んでいたか）
  L.crumbFeed = (ms) => { ring[ri] = ms; ri = (ri + 1) % 120; rn++; const w = performance.now(); if (w - lastW < 1000 || document.hidden) return; lastW = w; fill(); put(); };   // 毎コマの入口：1 秒に 1 回だけ書く（JSON 約 600 バイト）
  const note = (m) => { try { CR.errs.push(String(m).slice(0, 140)); if (CR.errs.length > 3) CR.errs.shift(); } catch (e) { /* */ } };
  addEventListener('error', (e) => note('E ' + (e && e.message) + ' ' + String((e && e.filename) || '').split('/').pop() + ':' + (e && e.lineno)));
  addEventListener('unhandledrejection', (e) => note('R ' + (e && e.reason && (e.reason.message || e.reason))));
  L.crumbErr = note;
  const bye = () => { CR.clean = true; fill(); put(); }, back = () => { CR.clean = false; put(); };   // 裏へ回る・閉じる＝正常。戻ったらまた「動いている」
  document.addEventListener('visibilitychange', () => { if (document.hidden) bye(); else back(); }); addEventListener('pagehide', bye); addEventListener('pageshow', back);
  put(); }
// ── 壊れた時の落ち方（docs/78 §42）──
// WebGL の文脈が失われた時（iOS Safari はメモリ不足・長い裏回りで文脈を捨てる）。空の絵・影の地図・描画先は描き直さないと戻らないので、読み直す。続けて失われる端末は、次の起動から最低の画質にする（自動画質の保存を借りる）。同じ窓で 3 回までしか読み直さない
{ let tm = 0; const bail = () => { let n = 0; try { n = +(sessionStorage.getItem('slice.ctxN') || 0); sessionStorage.setItem('slice.ctxN', String(n + 1)); } catch (e) { /* 数えられなくても読み直す */ }
    if (n >= 3 || L.noReload) return; try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: LADDER.length - 2, t: Date.now() })); } catch (e) { /* */ } try { location.reload(); } catch (e) { /* */ } };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); L.ctxLost = (L.ctxLost || 0) + 1; clearTimeout(tm); tm = setTimeout(bail, 3000); console.warn('[slice] WebGL の文脈が失われた'); if (L.crumbMark) L.crumbMark('ctxlost'); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(tm); L.ctxRestored = (L.ctxRestored || 0) + 1; bail(); }); }
// ページを離れる時に GPU を先に手放す（iOS Safari はステージの読み直し＝ページ遷移のたびに、前のページの描画面・テクスチャを遅れて解放する。続けて遷移すると溜まって落ちる）。戻る／進むのキャッシュから戻った時は、文脈が無いので読み直す
addEventListener('pagehide', () => { try { L.noReload = true; L.released = true; renderer.dispose(); if (renderer.extensions.has('WEBGL_lose_context')) renderer.forceContextLoss();   /* 拡張が無い端末（swiftshader 等）では three が警告を出すだけ＝呼ばない（docs/127） */ canvas.width = canvas.height = 1; } catch (e) { /* 手放せなくても離れる */ } });
addEventListener('pageshow', (e) => { if (e.persisted && L.released) { try { location.reload(); } catch (er) { /* */ } } });
// iOS Safari：つまみ拡大・長押しメニュー・選択を止める（touch-action は CSS で指定済み。gesture* は iOS だけ）
['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'selectstart'].forEach((t) => document.addEventListener(t, (e) => e.preventDefault(), { passive: false }));
const loadEl = document.getElementById('load'), say = (t) => { if (loadEl) loadEl.textContent = t; };

// ── 読み込み（docs/75 §10）：人物の VRM は起動のいちばん初めに取りに行き（街を描く・焼いた絵を読むのと並べる）、IndexedDB に置いて次から読まない ──
const idb = (() => {
  let dbp = null; const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('idb timeout')), ms))]);
  const open = () => dbp || (dbp = timeout(new Promise((res, rej) => { const r = indexedDB.open('slice-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); }), 2500));
  return {
    get: async (k) => { try { const db = await open(); return await timeout(new Promise((res) => { const q = db.transaction('f').objectStore('f').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }), 4000); } catch (e) { return null; } },
    put: async (k, v) => { try { const db = await open(); await new Promise((res) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = res; t.onerror = res; t.onabort = res; }); return true; } catch (e) { return false; } },
    drop: async (keep) => { try { const db = await open(); await new Promise((res) => { const t = db.transaction('f', 'readwrite'), os = t.objectStore('f'), q = os.getAllKeys(); q.onsuccess = () => { for (const k of q.result) if (/^vrm1:/.test(k) && !keep(k)) os.delete(k); }; t.oncomplete = res; t.onerror = res; t.onabort = res; }); } catch (e) { /* 消せなくても遊べる */ } },
  };
})();
const prog = { A: [0, 0], B: [0, 0], C: [0, 0], cached: 0 };
const showProg = () => { if (L.ready) return; for (const [k, who] of [['B', 'hero'], ['A', 'enemy']]) if (prog[k][1] > 0) try { R.bus.emit('load', { who, p: Math.min(1, prog[k][0] / prog[k][1]), state: 'fetch' }); } catch (e) { /* */ } const got = prog.A[0] + prog.B[0], tot = prog.A[1] + prog.B[1]; say(`人物を読み込んでいます… ${(got / 1048576).toFixed(1)}${tot ? ' / ' + (tot / 1048576).toFixed(0) : ''}MB${prog.cached ? '（保存した写しから）' : ''}`); };
// service worker が付いている時（docs/78 §47）は、VRM の写しは sw のキャッシュ（kz-assets）にある＝IndexedDB に二重に置かない（端末の容量）。前に置いた写し（外の URL の物も）は消す
const SWC = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
if (SWC && !flag('nocache', false)) setTimeout(() => idb.drop(() => false), 4000);
else idb.drop((k) => !/^vrm1:https?:/.test(k));   // 外の URL から読んでいた頃の写しは、どちらでも要らない
async function getVRM(k, url) {
  const key = 'vrm1:' + url, t0 = performance.now();
  if (!flag('nocache', false) && !SWC) { const hit = await idb.get(key); if (hit && hit.byteLength > 100000) { prog[k] = [hit.byteLength, hit.byteLength]; prog.cached++; showProg(); L.loadInfo[k] = { cached: true, MB: +(hit.byteLength / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) }; return hit; } }
  const r = await fetch(url); if (!r.ok) throw new Error('VRM ' + r.status + ' ' + url);
  const total = +(r.headers.get('content-length') || 0); prog[k][1] = total; let buf;
  if (r.body && r.body.getReader) { const rd = r.body.getReader(), parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; prog[k][0] = got; showProg(); } const u8 = new Uint8Array(got); let o = 0; for (const pp of parts) { u8.set(pp, o); o += pp.length; } buf = u8.buffer; }
  else buf = await r.arrayBuffer();
  L.loadInfo[k] = { cached: false, MB: +(buf.byteLength / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) };
  if (flag('nocache', false)) { /* 置かない */ } else if (SWC) { try { const c = await caches.match(url); L.loadInfo[k].sw = true; L.loadInfo[k].stored = !!c; if (!c) setTimeout(() => caches.match(url).then((h) => { L.loadInfo[k].stored = !!h; }), 3000); } catch (e) { /* */ } }
  else idb.put(key, buf).then((ok) => { L.loadInfo[k].stored = ok; });
  return buf;
}
// 写しを順に試す（各 2 回）。全部だめなら Error を返し、下で単純な代役（chars.js makeStandIn）に替える＝止まらない（docs/76 §6-2）。進み具合は R.bus の 'load' にも出す
const vrmUrlsOf = (k) => [Q.get('vrm' + k), ...VRM_MIRRORS[k]].filter(Boolean);
async function getVRMAny(k) { const us = Q.has('standin') ? [] : vrmUrlsOf(k); let last = new Error('VRM の写しが無い');
  for (let i = 0; i < us.length; i++) for (let tr = 0; tr < 2; tr++) {
    try { R.bus.emit('load', { who: k === 'B' ? 'hero' : 'enemy', p: 0, state: i ? 'mirror' : tr ? 'retry' : 'fetch', url: us[i] }); prog[k] = [0, 0]; const b = await getVRM(k, us[i]); R.bus.emit('load', { who: k === 'B' ? 'hero' : 'enemy', p: 1, state: 'done' }); return b; }
    catch (e) { last = e; console.warn('[slice] 人物の読み込みに失敗（' + k + '、' + (i + 1) + '番目の写し、' + (tr + 1) + '回目）：' + (e && e.message)); } }
  return last; }
const vrmP = { A: getVRMAny('A'), B: getVRMAny('B') };
const vrmBuf = (k) => vrmP[k] || (vrmP[k] = getVRMAny(k));   // 3戦目の見本 C は、遊び始めてから後ろで取りに行く（docs/75 §14）
// 焼いた街の絵（KTX2。tools/bake_tex.mjs）。読めなければ null（起動時に描く）。?tex=paint で描く方を強いる
async function loadBaked() {
  if (Q.get('tex') === 'paint') return null;
  const t0 = performance.now();
  try {
    const meta = await (await fetch(ASSETS + 'tex/meta.json')).json();
    const kl = await ktx2(renderer, LEAN ? 2 : 4);   // 変換の作業者（wasm 付き）。低い画質は 2 本（起動の山を下げる）。読み手は人物の絵と共有（js/ktx2.js、docs/121 A-15）

    const names = ['front0', 'front1', 'front2', 'road', 'foliage', 'boards', 'sky0', 'sky1'], tex = {};
    // TR（docs/156 §19 A の減らす案）：一番上の段を捨てる画質（texDrop≥1）では、上の段を外した版（_d1、tools/ktx2_drop.py。残る段は元のファイルと同じ）を初めから取る（初回の取り −5MB・変換の手間も減る）。?texd1=0 で前
    const D1 = LOADQ.texDrop && Q.get('texd1') !== '0' ? { front0: 1, front1: 1, front2: 1, boards: 1, road: LOADQ.texDrop > 1 ? 1 : 0 } : {};
    await Promise.all(names.map(async (n) => { tex[n] = await kl.loadAsync(ASSETS + 'tex/' + n + (D1[n] ? '_d1' : '') + '.ktx2'); }));   // 読み手は捨てない（人物の絵と共有。docs/121 A-15）
    // 画質が低い時は、いちばん大きい段（ミップの先頭）を捨てる：facade 3 枚（2048²）と看板（4096×1024）が GPU の大半（ミップ込みで約 80MB）。UV は 0〜1 のままなので、解像度だけが下がる
    if (LOADQ.texDrop) for (const n of ['front0', 'front1', 'front2', 'boards', 'road']) { const t = tex[n], kk = (n === 'road' ? (LOADQ.texDrop > 1 ? 1 : 0) : LOADQ.texDrop) - (D1[n] || 0); if (!kk || !t.mipmaps || t.mipmaps.length < kk + 4) continue; t.mipmaps = t.mipmaps.slice(kk); t.image = { width: t.mipmaps[0].width, height: t.mipmaps[0].height }; }
    const fmt = tex.front0.format, F = { 37808: 'ASTC_4x4', 37492: 'ETC2_RGBA8', 36492: 'BC7', 33779: 'DXT5', 1023: 'RGBA8' };
    // GPU へ送り終えたら CPU 側の画素（ミップ込みで low 約 45MB、high 約 100MB）を捨てる。夕方↔夜で送り直す空（sky0/1）は残す。文脈が失われたら読み直すので、再送は要らない
    if (LEAN) for (const n of ['front0', 'front1', 'front2', 'road', 'foliage', 'boards']) { const t = tex[n]; t.onUpdate = () => { t.mipmaps = []; t.onUpdate = null; }; }
    L.loadInfo.tex = { baked: true, ms: Math.round(performance.now() - t0), format: F[fmt] || fmt, fileMB: +(Object.values(meta.files).reduce((a, f) => a + f.bytes, 0) / 1048576).toFixed(1) };
    return { meta, tex };
  } catch (e) { console.warn('[slice] 焼いた絵を読めない。起動時に描く：' + (e && e.message)); L.loadInfo.tex = { baked: false, err: String(e && e.message) }; return null; }
}

async function loadGlb() {   // lab/js/main.js の写し（bpy で作った家の glTF）
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(ASSETS + 'lab_b.glb'); const houses = [], props = [], all = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const c = g.attributes.color; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.pow(c.getX(i), 2.2), Math.pow(c.getY(i), 2.2), Math.pow(c.getZ(i), 2.2)); g.computeBoundingBox(); const bb = g.boundingBox; all[o.name] = { geo: g, w: bb.max.x - bb.min.x, h: bb.max.y, d: bb.max.z - bb.min.z, name: o.name }; });
    for (const k of Object.keys(all).sort()) { if (/_lit$/.test(k)) continue; const it = all[k]; it.lit = all[k + '_lit'] ? all[k + '_lit'].geo : null; (/^house/.test(k) ? houses : props).push(it); }
    return houses.length ? { houses, props } : null;
  } catch (e) { console.warn('[slice] glb なし：' + e.message); return null; }
}

(async function boot() {
  const T0 = performance.now(); L.loadInfo.t0 = Math.round(T0);   // 起動の始まり（文書の頭から ms。測り用、docs/127 §8.33）
  const [glb, baked] = await Promise.all([loadGlb(), loadBaked(), preloadPaint(['noise'].concat(+STAGE === 6 ? ['s6road', 's6atlas'] : []))]);   // 焼いた町の絵（空の noise・S6 の石畳と地図）を前もって読む（docs/156 §19.11、?bakepaint=0 で前）
  makeNoise(); let skyStat = baked && !(R.query.get('stage') === '6' && R.query.get('s6back') === '1') ? useBakedSky(baked.tex.sky0, baked.tex.sky1) : bakeSky(renderer);   /* 6：?s6back=1（日が後ろ）の時だけ空はその場で描く */ const skyDusk = skyStat;
  say('夕方の道を描いています…');
  const world = buildWorld(Object.assign({ baked }, opt), glb); scene.add(world.root); { const dome = makeDome(); dome.userData.dome = true; scene.add(dome); }   // dome：道を走って出ていく時（R.rideOut）も残す空
  L.loadInfo.worldMs = Math.round(performance.now() - T0); L.loadInfo.paint = BPAINT.stat; L.crumbMark('world');
  // ── 街の区間を分けて、繰り返す。区間の形は z で 6 つの塊に分ける（docs/75 §10：後ろと遠くの塊を描かない・遠い塊は簡略版）──
  const FAR_EDGE = Q.has('faredge') ? +Q.get('faredge') : 1.4;   // 遠い塊の簡略版で捨てる三角形の辺の長さ（m）。?faredge= は比べる用
  const P = world.period, Z0 = world.zStart, cityKeys = ['f0', 'f1', 'p', 'fol', 'dec', 'wire', 'neon', 'sg', 's6'],   /* dec：路面の貼り絵（docs/121 A-13。?dec=0 では空＝作られない） */ NCH = { p: 12, wire: 3, s6: 6 };   // neon：夜だけ見せる袖看板（区間と一緒に繰り返す）。sg：ステージごとの看板（world.js、docs/89 S-1）   // 正面（f0・f1）と植木の板は三角形が少ないので分けない（描画回数を増やさない）
  if (TSUJI && R.terrain && R.terrain.rebuild) { TS.period = P; TS.z0 = Z0; R.terrain.rebuild(tsujiTerrain(P, 0, 33)); }   // ?tworld=1：並びから地形の表を作り直す（P3 の所に石段、組 k の帯は区間 k。起動時は 33 区間＝約 6.3km。37 区間では高さの絵が 8,424 画素になり、headless の上限 8,192 を越えた）
  const boards = new THREE.Group(); scene.add(boards); [...world.root.children].filter((m) => m.userData.board).forEach((m) => boards.add(m));
  const full = new THREE.Group(); cityKeys.forEach((k) => world.meshes[k] && full.add(world.meshes[k]));   // 元の区間の形（影の地図を描く時だけ使う）
  const chunks = {}; cityKeys.forEach((k) => { if (world.meshes[k]) { const n = NCH[k] || 1; chunks[k] = chunkGeometry(world.meshes[k].geometry, Z0, P / n, n, k === 'p' ? FAR_EDGE : 0); } });
  const inst = [], cmesh = [];
  for (let i = 0; i < (TSUJI ? 4 : 3); i++) { const g = new THREE.Group(); g.position.z = -P * i; cityKeys.forEach((k) => { const m0 = world.meshes[k]; if (!m0) return; for (const ch of chunks[k]) { const m = new THREE.Mesh(ch.near, m0.material); m.renderOrder = m0.renderOrder; m.frustumCulled = true; m.userData = Object.assign({}, m0.userData, { ch, key: k }, TSUJI ? { ts: 'B' } : {}); g.add(m); cmesh.push(m); } }); inst.push(g); scene.add(g); }
  // ?tworld=1（docs/160）：重ね（P2・P3）も街と同じく z の塊に切って枠に入れ、距離の出し分け（cityLod）を通す。部品が違う区間では印（tsOff）で隠す
  const TS_OV = [['B'], ['B', 't2'], ['B', 't3'], ['R', 't4', 't4f'], ['t5']];   // 部品 → 見せる物（B＝街の土台、R＝道の右側だけの土台＝P4 では 2.8m 下げた土手の下の町、t2〜t5＝重ね。P5 は S5 の防波堤だけ＝道の両側）
  // ?tworld=1：道の右側だけの土台（P4・P5）。土台の形の三角形から、道の左（重心の x＜−5.6）と踏切（区間の頭から z −63.3〜−77.6）を抜いた索引だけを新しく持つ（頂点は共有）
  const tsRG = {}; if (TSUJI) for (const k of cityKeys) { const m0 = world.meshes[k]; if (!m0 || !m0.geometry.index) continue; const P0 = m0.geometry.attributes.position.array, I = m0.geometry.index.array, out = [];
    for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, e = I[t + 1] * 3, c = I[t + 2] * 3, cx = (P0[a] + P0[e] + P0[c]) / 3, cz = (P0[a + 2] + P0[e + 2] + P0[c + 2]) / 3; if (cx < -5.6 || (cz < -63.3 && cz > -77.6)) continue; out.push(I[t], I[t + 1], I[t + 2]); }
    const gg = new THREE.BufferGeometry(); for (const an in m0.geometry.attributes) gg.setAttribute(an, m0.geometry.attributes[an]); gg.setIndex(out); tsRG[k] = gg; }
  const tsSeaOn = () => { if (L.tsSea) L.tsSea.mesh.visible = inst.some((x) => partAt(x.userData.tsN) === 4); };   // P5 の海は、P5 の区間が枠にある時だけ描く（無い時も板の三角形を数えていた）
  const tsOv = (g, n) => { const k = partAt(n); g.userData.tsN = n; for (const m of g.children) { const t = m.userData && m.userData.ts; if (!t) continue; m.userData.tsOff = !(TS_OV[k] || []).includes(t); if (m.userData.tsOff) m.visible = false; } };
  if (TSUJI) { for (const k of ['t2', 't3', 't4', 't4f', 't5']) { const m0 = world.meshes[k]; if (!m0) continue; world.root.remove(m0); const n = k === 't3' ? 1 : 12; const chs = chunkGeometry(m0.geometry, Z0, P / n, n, k === 't3' || k === 't4f' ? 0 : FAR_EDGE);
      inst.forEach((g) => { for (const ch of chs) { const m = new THREE.Mesh(ch.near, m0.material); m.renderOrder = m0.renderOrder; m.frustumCulled = true; m.userData = Object.assign({}, m0.userData, { ch, key: k, ts: k }); g.add(m); cmesh.push(m); } }); }
    for (const k of cityKeys) { const m0 = world.meshes[k], gg = tsRG[k]; if (!m0 || !gg) continue; const n = NCH[k] || 1, chs = chunkGeometry(gg, Z0, P / n, n, k === 'p' ? FAR_EDGE : 0);
      inst.forEach((g) => { for (const ch of chs) { const m = new THREE.Mesh(ch.near, m0.material); m.renderOrder = m0.renderOrder; m.frustumCulled = true; m.userData = Object.assign({}, m0.userData, { ch, key: k, ts: 'R' }); m.position.y = -2.8; g.add(m); cmesh.push(m); } }); }   // P4：土手の下の町
    inst.forEach((g, i) => tsOv(g, i));
    // ED との口（docs/150 §18.5）：並びを書いたら枠の重ねと影の並びの絵を直す。作り直しは地形の表（先の count 区間）＋それ
    const tsRefresh = () => { for (const g of inst) tsOv(g, g.userData.tsN); tsSeaOn(); const t = U.uTsSeq.value; if (t) { t.image.data.set(TS.seq); t.needsUpdate = true; } };
    TS.onPlan.push(tsRefresh);
    // 辻の札（end.js が duel:clear で遊びを止めて出す）の間に、先の 15 区間を作り直す。ED が自分で呼ぶ（TS.manual）までの仮の呼び手
    if (R.bus) R.bus.on('duel:clear', (d) => { const E = R.end; if (TS.manual || !E || !E.on || !d) return; const F = R.combat && R.combat.FIGHTS, f = F && F[d.n | 0]; if (!f || !f.lastOfSet || (f.set + 1) % (E.PER || 5)) return; TS.rebuild(f.set - 1, 15); });
    const heroSec = () => { const cz = ride.position.z + hero.root.position.z, u = (Z0 - cz) / P; return Math.floor(u) + (u % 1 > 0.6 ? 1 : 0); };   // 主人公の区間（6 割を過ぎていれば次）
    TS.doRebuild = (n0, count, keepBand) => { const t0 = performance.now(); if (!keepBand && Q.get('tband') !== '0' && R.terrain && R.terrain.flow) { const F = R.terrain.flow, next = Math.max(0, F.set + (F.inFight ? 0 : 1)); TS.bandBase = heroSec() - next; }   /* 帯の付け直し（docs/160 §11） */ R.terrain.rebuild(tsujiTerrain(P, n0, count)); tsRefresh(); const ms = performance.now() - t0; TS.rebuildMs.push(+ms.toFixed(2)); return ms; };
    { const sea = makeSea({}), u = sea.mat.uniforms;   /* 粗い格子（S5 と同じ）。細かい格子は三角形が約 2.7 万で、峰の越えの元だった */ u.uWaveK.value = 0.4; u.uS5 = { value: new THREE.Vector4(0, 0, 0, 0) }; u.uS5b = { value: new THREE.Vector4(0, 24, -160, 0) };   // P5 の海（殻の道と同じ凪の海）。P5 の区間の道の左だけ描く
      Object.assign(u, { uRideSky: { value: null }, uRideOp: { value: 0 }, uRideDawn: { value: 0 }, uRideNavy: { value: new THREE.Vector3(0.010, 0.016, 0.040) }, uRideGlow: { value: 0 }, uRideHasMap: { value: 0 }, uTsSeq: U.uTsSeq, uTsN: U.uTsN, uWrap: U.uWrap });
      sea.mat.fragmentShader = sea.mat.fragmentShader.replace('void main(){', 'uniform sampler2D uTsSeq; uniform float uTsN; uniform vec2 uWrap;\nvoid main(){ if (abs(vW.x) < 6.0 || uWrap.y <= 0.0) discard; if (texelFetch(uTsSeq, ivec2(int(clamp(floor((uWrap.x - vW.z) / uWrap.y), 0.0, uTsN - 1.0)), 0), 0).r * 255.0 < 3.5) discard;'); sea.mat.needsUpdate = true; scene.add(sea.mesh); L.tsSea = sea; tsSeaOn(); } }
  // ?tworld=1（docs/160 §10）：区間ごとの光。カメラの居る区間の部品で、共有の光（U）・人物の光（ENV）・後処理の段（post.xf）・露出を、S3（P4）・S5（P5）の始めの値（look_uni.js）へ寄せ、
  //   空はその空の全周の絵（assets/sky/3・5.webp）を空の球に重ねる。区間の境の前後 40m で溶かす。太陽の向きは変えない（土台の影の地図は起動時に 1 回焼く＝向きを変えると影と陰がずれる）
  if (TSUJI && Q.get('tlook') !== '0') {
    const TL_PART = { 3: { key: '3', a: +(Q.get('tlook4') || 0.9), sky: 0.9 }, 4: { key: '5', a: +(Q.get('tlook5') || 0.6), sky: 0.9 } }   /* a：光・後処理の寄せの量、sky：空の絵の重ねの濃さ（S5 の始めは嵐の暗い光なので、光は 6 割、空は 9 割） */, TL_SKIP = /^(uSunDir|sunDir|uGAx|uBend|uWind|uWDir|uWDir4|uCloudOff|uS5|uS5b|uLit|uFx|uFlat|uHaze|uDbg|uSlice|uSliceN|uKick|uWhite|uShade|uRainK|uGOn|fGrade|fVig|uEve)/;
    const arr = (v) => (typeof v === 'number' ? [v] : v && v.isColor ? [v.r, v.g, v.b] : v && v.toArray ? v.toArray() : null), put = (o, k, v, a) => { const c = o[k]; if (typeof c === 'number' || c == null) o[k] = a[0]; else if (c.isColor) c.setRGB(a[0], a[1], a[2]); else c.fromArray(a); };
    const TLA = new Map();   // 前のコマに足した差（値がそのままなら引いて元へ戻す。他が書き直していれば、その値を元とする）
    const skyM = new THREE.ShaderMaterial({ uniforms: { m3: { value: null }, m5: { value: null }, w3: { value: 0 }, w5: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
      fragmentShader: 'uniform sampler2D m3, m5; uniform float w3, w5; varying vec3 vD; void main(){ vec3 d = normalize(vD); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5); vec3 c3 = pow(texture2D(m3, uv).rgb, vec3(2.2)) * 4.0, c5 = pow(texture2D(m5, uv).rgb, vec3(2.2)) * 4.0; float s = max(1e-4, w3 + w5); gl_FragColor = vec4((c3 * w3 + c5 * w5) / s, max(w3, w5)); }' });
    const skyS = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), skyM); skyS.renderOrder = 11; skyS.frustumCulled = false; skyS.visible = false; scene.add(skyS);
    for (const k of ['3', '5']) new THREE.TextureLoader().load('assets/sky/' + k + '.webp', (t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; skyM.uniforms['m' + k].value = t; });
    const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    L.tsLook = (cz) => {
      // 部品の重み：区間 n の部品の重みを、境（前後 40m）で隣の区間と溶かす
      const u = (Z0 - camera.position.z) / P, n = Math.floor(u), f = u - n, wOf = (k) => { const W = { 3: 0, 4: 0 }; const pk = partAt(k); if (W[pk] != null) W[pk] = 1; return W; };
      const cur = wOf(n), nb = f < 0.5 ? wOf(n - 1) : wOf(n + 1), b = f < 0.5 ? 1 - sm((f * P + 40) / 80) : sm(((f - 1) * P + 40) / 80), w = { 3: cur[3] * (1 - b) + nb[3] * b, 4: cur[4] * (1 - b) + nb[4] * b };
      TS.look = { w3: +w[3].toFixed(3), w5: +w[4].toFixed(3) };
      const srcs = [[U, (k) => U[k] && 'value' in U[k] ? [U[k], 'value'] : null, 'U'], [ENV, (k) => (ENV[k] != null ? [ENV, k] : null), 'E'], [post.xf, (k) => post.xf[k] && 'value' in post.xf[k] ? [post.xf[k], 'value'] : null, 'P']];
      for (const [, get, sec] of srcs) { const keys = new Set([...Object.keys((LOOK_UNI['3'] || {})[sec] || {}), ...Object.keys((LOOK_UNI['5'] || {})[sec] || {})]);
        for (const k of keys) { if (TL_SKIP.test(k)) continue; const h = get(k); if (!h) continue; const [o, kk] = h, cv = arr(o[kk]); if (!cv) continue; const id = sec + k, pr = TLA.get(id);
          const base = pr && pr.set.length === cv.length && pr.set.every((x, i) => Math.abs(x - cv[i]) < 1e-6) ? cv.map((x, i) => x - pr.d[i]) : cv;
          let tg = base.slice(); for (const pk of [3, 4]) { const ww = w[pk] * TL_PART[pk].a, T = ((LOOK_UNI[TL_PART[pk].key] || {})[sec] || {})[k]; if (!(ww > 0) || T == null) continue; const ta = Array.isArray(T) ? T : [T]; if (ta.length !== base.length) continue; tg = tg.map((x, i) => x + (ta[i] - base[i]) * ww); }
          const d = tg.map((x, i) => x - base[i]); put(o, kk, cv, tg); TLA.set(id, { set: tg.slice(), d }); } }
      { const pr = TLA.get('expo'), cv = post.shotGrade.expo, base = pr && Math.abs(pr.set - cv) < 1e-6 ? cv - pr.d : cv; let tg = base; for (const pk of [3, 4]) { const T = (LOOK_UNI[TL_PART[pk].key] || {}).expo; if (T != null) tg += (T - base) * w[pk] * TL_PART[pk].a; } post.shotGrade.expo = tg; TLA.set('expo', { set: tg, d: tg - base }); }
      skyM.uniforms.w3.value = w[3] * TL_PART[3].sky; skyM.uniforms.w5.value = w[4] * TL_PART[4].sky; skyS.visible = (w[3] + w[4]) > 0.002 && !!(skyM.uniforms.m3.value && skyM.uniforms.m5.value); };
  }
  // 影の地図：元の区間だけ（lab と同じ。街は動かないので起動時に1回）。材質は z を区間へ折り返して読む。色の面は使わないので描いたら捨てる（深さだけ残す）
  const SM = LOADQ.shadow;
  // ?tworld=1（docs/160 T0-2）：重ね（P2＝アーケード・P3＝石段）の影を、土台と同じ光の向きの箱で部品ごとに 1024² で焼く。材質は区間の部品を表（uTsSeq）から引いて重ねる（mat.js の GLSL_SHADOW）
  const tsBake = (cam) => { const SM2 = 1024, bake = (m0) => { if (!m0) return null; const rt = new THREE.WebGLRenderTarget(SM2, SM2, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM2, SM2, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.visible]); o.visible = false; } }); const par = m0.parent; scene.add(m0); const mm = m0.material; m0.material = m0.userData.depth || mm; m0.visible = true;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); m0.material = mm; scene.remove(m0); if (par) par.add(m0); for (const [o, v] of saved) o.visible = v; rt.depthTexture.renderTarget = null; rt.dispose(); return rt.depthTexture; };
    U.uTsSh2.value = bake(world.meshes.t2); U.uTsSh3.value = bake(world.meshes.t3);
    // P4・P5：道の左を畳んだ土台（右側の三角形だけを抜いた一時の形）＋重ねを 1 枚に焼く。材質は土台の影の代わりにこれを読む
    const rightBase = () => { const g = new THREE.Group(); for (const k of cityKeys) { const m0 = world.meshes[k], gg = tsRG[k]; if (!m0 || !gg || !m0.userData.cast || k === 'wire') continue; const m = new THREE.Mesh(gg, m0.material); m.userData = m0.userData; g.add(m); } return g; };
    const bakeG = (ks, base) => { const g = base ? rightBase() : new THREE.Group(); if (base) g.children.forEach((m) => { m.position.y = -2.8; }); for (const k of ks) { const m0 = world.meshes[k]; if (m0) { const m = new THREE.Mesh(m0.geometry, m0.material); m.userData = m0.userData; g.add(m); } }
      const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.visible]); o.visible = false; } }); scene.add(g); const mm = []; g.traverse((o) => { if (o.isMesh) { mm.push([o, o.material]); o.material = o.userData.depth || o.material; o.visible = true; } });
      const rt = new THREE.WebGLRenderTarget(SM2, SM2, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM2, SM2, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); scene.remove(g); for (const [o, v] of saved) o.visible = v; g.traverse((o) => { if (o.isMesh && o.geometry !== (world.meshes[o.userData.key] || {}).geometry) { /* 一時の形の索引だけ捨てる */ } });
      rt.depthTexture.renderTarget = null; rt.dispose(); return rt.depthTexture; };
    U.uTsSh4.value = bakeG(['t4', 't4f'], true); U.uTsSh5.value = bakeG(['t5'], false);
    if (!U.uTsSeq.value) { const a = new Uint8Array(TS.seq); const t = new THREE.DataTexture(a, a.length, 1, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; U.uTsSeq.value = t; U.uTsN.value = a.length; } };
  const renderShadow = () => { const srt = new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    inst.forEach((g) => { g.visible = false; }); scene.add(full);
    const c = new THREE.Vector3(0, 8, -80), cam = new THREE.OrthographicCamera(-54, 54, 34, -34, 1, 700);
    const bbS = NOON ? new THREE.Box3().setFromObject(full) : null; if (bbS) { bbS.min.x = Math.max(bbS.min.x, -28); bbS.max.x = Math.min(bbS.max.x, 28); }   // 街の区間（道の両側 28m まで。それより外の遠景の箱は影を受けるだけで落とさない）
    if (NOON) bbS.getCenter(c);   // ステージ1：箱は街の区間の実際の範囲を太陽の向きから見た大きさに合わせる（太陽を高くしても影が切れない。docs/78 §29）
    cam.position.copy(c).addScaledVector(sunDir, 330); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    if (NOON) { const bb = bbS, v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      cam.left = x0 - 1; cam.right = x1 + 1; cam.bottom = y0 - 1; cam.top = y1 + 1; cam.updateProjectionMatrix(); L.shadowBox = [cam.right - cam.left, cam.top - cam.bottom]; }
    const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); if (o.userData.cast && o.userData.depth) o.material = o.userData.depth; else o.visible = false; } });
    renderer.setRenderTarget(srt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; } scene.remove(full); inst.forEach((g) => { g.visible = true; });
    srt.depthTexture.renderTarget = null; srt.dispose();   // 色の面（R8）と枠は捨てる（深さの絵は描画先の持ち物から外して残す）
    U.uShadowMap.value = srt.depthTexture; U.uShadowMat.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uShadowTexel.value.set(1 / SM, 1 / SM); U.uWrap.value.set(Z0, P); if (TSUJI) tsBake(cam); };
  renderShadow();   // 夜の区画では捨て、夕方へ戻る時に描き直す（docs/75 §14）

  // ── 乗り物の座標と人物 ──
  const LANE = 0, START = -120;   // slice2：道の中央。後ろを向いた画にも街があるよう、区間の途中から始める
  const ride = new THREE.Group(); ride.position.set(LANE, 0, START); scene.add(ride); ride.updateMatrixWorld(true);
  const TRN = TR_ON ? R.terrain : null; if (TRN) TRN.reset(START);
  if (TRN) { const seen = new Set(); for (const m of cmesh) for (const g of [m.userData.ch.near, m.userData.ch.far]) { if (!g || seen.has(g)) continue; seen.add(g); if (!g.boundingSphere) g.computeBoundingSphere(); g.boundingSphere.radius += 160; } }   // 高低差：塊は描く時に上下するので、視錐台の判定の球を地形の幅だけ広げる（前後の判定は cityLod の z のまま）   // 高低差：道のりの始まり＝乗り物の始まり
  fitEnv(U); linkFx(U);
  showProg();
  const bufs = await Promise.all([vrmP.B, vrmP.A]); const bad = bufs.some((b) => b instanceof Error); if (bad) { say('人物を読み込めませんでした。代役で始めます'); L.loadInfo.standIn = bufs.map((b) => b instanceof Error); }
  L.loadInfo.vrmMs = Math.round(performance.now() - T0); L.crumbMark('vrm');
  say('人物を整えています…');
  const blobUrl = (b) => (b instanceof Error ? null : URL.createObjectURL(new Blob([b], { type: 'model/gltf-binary' }))), uB = blobUrl(bufs[0]), uA = blobUrl(bufs[1]);
  let hero, enemy0;
  // docs/121 A-17：タイトルの流れ（?autostart・?duel でない時）では、相手はタイトルの後に裏で作る（タイトルに相手は映らない）。起動では軽い代役を置き、本物ができたら差し替える。
  //   「はじめる」の時にまだなら、暗転（wipeStart）の中で待つ。?nodefer で前（起動の中で作る）
  const DEFER_E = !Q.has('autostart') && !Q.has('duel') && !Q.has('nodefer');
  // 相手の組み立ての本体（buildEnemy が使う）。TR（docs/156 §19 B）：既定で、最初の相手を起動の中で主人公と並べて作り始める（?eearly=0 か localStorage の kz.eearly＝0 で前＝題の後に作る）（題を出す前に待たない＝ready は遅らせない。札を押した後の相手待ちを縮める）
  const enemyBody = async (kind) => { const role = ROLE_OF[kind.replace(/\d+$/, '')], k = VRM_OF(role), t0 = performance.now();
    const buf = await vrmBuf(k), url = buf instanceof Error ? null : URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
    const e = await makeChar({ url, role, parent: ride, atlas: LOADQ.atlas, hidden: true }); if (url) URL.revokeObjectURL(url); if (LEAN) { const li = L.loadInfo[k]; if (li && (li.cached || li.stored)) delete vrmP[k]; }   /* 元データは置いた写しから読み直せる＝持たない */
    e.root.visible = false; L.loadInfo['enemy_' + role] = { ms: Math.round(performance.now() - t0), cache: e.cache, buildMs: e.buildMs, standIn: !!e.standIn }; return e; };
  const EARLY_E = {}; if (DEFER_E && (Q.has('eearly') ? Q.get('eearly') !== '0' : (() => { try { return localStorage.getItem('kz.eearly') !== '0'; } catch (e) { return true; } })())) { try { const k0 = R.combat.CFG.rounds && R.combat.CFG.rounds[0] && R.combat.CFG.rounds[0].key; if (k0) { EARLY_E[k0] = R.pend(enemyBody(k0), 'build'); EARLY_E[k0].catch(() => {}); L.loadInfo.enemyEarly = k0; } } catch (er) { /* 前のまま（題の後に作る） */ } }
  if (DEFER_E) { hero = await makeChar({ url: uB, role: 'hero', parent: ride, atlas: LOADQ.atlas }); L.crumbMark('hero'); enemy0 = await makeChar({ url: null, role: 'teisoku', parent: ride, atlas: LOADQ.atlas, hidden: true }); }
  else if (LEAN) { hero = await makeChar({ url: uB, role: 'hero', parent: ride, atlas: LOADQ.atlas }); L.crumbMark('hero'); enemy0 = await makeChar({ url: uA, role: 'teisoku', parent: ride, atlas: LOADQ.atlas }); }   // 1 人ずつ（同時に 2 体ぶんの glTF の解析・下絵の canvas・簡略化の作業を持たない）
  else [hero, enemy0] = await Promise.all([makeChar({ url: uB, role: 'hero', parent: ride, atlas: LOADQ.atlas }), makeChar({ url: uA, role: 'teisoku', parent: ride, atlas: LOADQ.atlas })]);   // url が null なら代役
  let enemy = enemy0; const enemies = DEFER_E ? {} : { grunt0: enemy0 };   // 置き場の名は combat.js の戦いの key（型＋0/1。同じ型が続いても前の相手と別の人物にする）
    // 相手は1人ずつしか持たない（次の相手を作ったら前の相手を捨てる＝テクスチャ 100MB 以下）
  if (uA) URL.revokeObjectURL(uA); if (uB) URL.revokeObjectURL(uB);
  L.loadInfo.charsMs = Math.round(performance.now() - T0); L.crumbMark('chars');
  enemy.root.visible = false; enemy.root.position.set(1.9, 0, -11);
  if (loadEl) loadEl.remove();
  const post = makePost(renderer, opt), fx = makeFx({ scene, ride, camera, MU: U, off: OFF }), cam = makeCam(camera, ride, { xLim: 4.9, off: OFF }); U.uSeam.value = OFF.seam ? 0 : 1;   // ?off=seam,spdcam,bank,roll：速さの感じの要素を切る（比べる用。docs/78 §24）
  cam.sitPts = null;   // 囲み（docs/01 2026-12-07 の 1）：状況の円に入れるのは番の相手だけ。旧は待ち手も入れ、カメラが高く遠く引いた（人物が画の高さの 1/8、docs/78 §57.3）
  { const camU = cam.update; cam.update = (rdt, ...a) => camU(fx.held() ? 0 : rdt, ...a); }
  // ?capcam=near|low（RV、docs/182 §5）：ストアの素材を撮る時だけのカメラ。遊びのカメラが動いた後に撮影用の置き所を計り、**描く間だけ**そこへ置き換える（描いた後は戻す）。
  //   遊び（present.js の見える範囲・相手の出など）は遊びのカメラのまま動く＝旗の有無で遊びの流れは変わらない。near：向きは保ったまま、主人公が画の高さの約 1/3 になるまで寄せる。
  //   low：主人公の後ろの低い所（その場の地面から 0.55m）から主人公の先を見る。旗が無い時は何もしない
  if (Q.has('capcam')) { const CM = Q.get('capcam') || 'near', V3 = THREE.Vector3, hc = new V3(), ec = new V3(), mid = new V3(), dir = new V3(), ft = new V3(), CP = { ok: false, p: new V3(), q: new THREE.Quaternion() }, SV = { p: new V3(), q: new THREE.Quaternion() }, dc = new THREE.PerspectiveCamera(), LP = { ok: false, p: new V3(), t: new V3(), p0: new V3(), t0: new V3() }, camU = cam.update;
    cam.update = (...a) => { const r = camU(...a); CP.ok = false; try { if (!hero || !hero.chest) return r; hero.chest(hc); const en = enemy && enemy.root && enemy.root.visible !== false && enemy.chest ? enemy.chest(ec) : null, near = en && en.distanceTo(hc) < 7;
      mid.copy(hc); if (near) mid.lerp(ec, 0.5); dir.copy(camera.position).sub(mid); const d0 = dir.length() || 1; dir.divideScalar(d0); const tH = Math.tan(camera.fov * Math.PI / 360);
      if (CM === 'low') { const hz = Math.hypot(dir.x, dir.z) || 1; dir.set(dir.x / hz, 0, dir.z / hz); const dl = near ? 3.4 + ec.distanceTo(hc) * 0.6 : 2.8, cx = mid.x + dir.x * dl, cz = mid.z + dir.z * dl;
        (hero.root || hero).getWorldPosition(ft); const T = R.terrain, gy = ft.y + (T && T.on && T.h ? T.h(cz) - T.h(ft.z) : 0);   // その場の地面（下りの坂では後ろが高い）
        LP.t.set(mid.x - dir.x * 3, Math.max(gy + 0.55, hc.y) - 0.1, mid.z - dir.z * 3); LP.p.set(cx, gy + 0.55, cz);
        if (!LP.ok || LP.p0.distanceTo(LP.p) > 6) { LP.p0.copy(LP.p); LP.t0.copy(LP.t); LP.ok = true; } else { LP.p0.lerp(LP.p, 0.12); LP.t0.lerp(LP.t, 0.12); }   // 遊びのカメラの急な回りに付いて行かない（約 0.15 秒の遅れ）。大きく跳んだ時だけ置き直す
        dc.position.copy(LP.p0); dc.lookAt(LP.t0); }
      else { const want = (1.64 / (0.34 * 2 * tH)) + (near ? ec.distanceTo(hc) * 0.5 : 0); if (want >= d0) return r; dc.position.copy(mid).addScaledVector(dir, want); dc.lookAt(mid); }
      CP.p.copy(dc.position); CP.q.copy(dc.quaternion); CP.ok = true; } catch (e) { CP.ok = false; } return r; };
    //   置き換えは描く直前から、次の tick の始めまで（頭上のバー hpbar.js・写し share.js は描いた後に同じカメラで投影する＝画と合う）。次の tick の始めで遊びのカメラへ戻す
    let sw = false; const back = () => { if (!sw) return; sw = false; camera.position.copy(SV.p); camera.quaternion.copy(SV.q); camera.updateMatrixWorld(true); };
    const pr = post.render; post.render = (sc, c, ...a) => { if (c !== camera || !CP.ok) return pr(sc, c, ...a); if (!L.tick._cap) { const t0 = L.tick, t1 = function (...b) { back(); return t0.apply(this, b); }; t1._cap = true; L.tick = t1; }   // 一番外で包む（hpbar.js の包みより外）
      if (!sw) { SV.p.copy(camera.position); SV.q.copy(camera.quaternion); sw = true; } camera.position.copy(CP.p); camera.quaternion.copy(CP.q); camera.updateMatrixWorld(true); return pr(sc, c, ...a); }; }   // 弾きの止め（fx.js の HOLD、0.05 秒）の間はカメラの寄せ・回り・揺れも止める（docs/100 §4.4 第2回。cam.js は触らない）
  fx.onShock = (p, a) => post.shock(p, a);   // 弾けた瞬間の画面の衝撃波（fx.js の impactAt → post.js。docs/78 §20）
  const amb = flag('noamb', false) ? null : makeAmbient(ride);   // 世界の小さな動き（光の埃・花びら・鳥。docs/75 §10.6）
  if (flag('nodark', false) || opt.nopost) { SHADOW.spark = 0; SHADOW.flare = 0; }   // 後処理なし（弱い端末の逃げ道）では翳りの板が灰色の汚れに見える（docs/76 §6-12）ので切る   // 比較用：翳りの板なし（加算だけ＝原理18 の直しの前）
  // ── 手応え（後処理の量。実時間で減衰）──
  const FE = { kick: 0, kickD: 0.1, kickT: 9, white: 0, whiteF: 0, whiteT: 9, shade: 0, shadeT: 9, shadeD: 0.1, tint: 0, tintT: 9, tintD: 0.12, satK: 1, satT: 9, satD: 0, satR: 0.18, lastWhite: -9, tier: 0, tierL: 0, quiet: 0, whiteFrames: 0, rayB: 0, flareB: 0, sun: 0, sunT: 0, flow: 1, flowK: 1, flowT: 9, flowH: 0, flowB: 1 };   // rayB・flareB＝光芒とフレアの一時の足し（一拍で開く）、sun＝とどめの後に日が差す（光の状態。0→1）
  // 安全（docs/66 §2）：R.cfg.motion.flash（ui.js）で露出の跳ね・白飛び・フレア・背の光・光芒を弱める。全画面の明暗の跳ね（露出 +25% 以上と白飛び）は 1 秒に 2 回まで、超えた分は +18% に抑える
  const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };
  const flashTimes = [];
  const flashOk = () => { const now = R.time.real; while (flashTimes.length && now - flashTimes[0] > 1.0) flashTimes.shift(); if (flashTimes.length >= 2) return false; flashTimes.push(now); return true; };
  const kick = (a, d) => { a = Math.min(a, 0.62) * flashK(); d = Math.min(d, 0.25); if (OFF.kick) a = 0; if (a >= 0.25 && !flashOk()) a = 0.18; FE.kick = a; FE.kickD = d; FE.kickT = 0; };   // 上限：+62%・0.25 秒（どこから呼ばれても必ず戻る）
  const shade = (a, d) => { if (a >= FE.shade * Math.max(0, 1 - FE.shadeT / FE.shadeD)) { FE.shade = a; FE.shadeD = d; FE.shadeT = 0; } };
  const impact = (mode, frames) => {
    const now = R.time.real;
    if (mode === 'invert') { if (now - FE.lastWhite < 0.5 || flashK() < 1 || !flashOk()) { kick(0.6, 0.12); return; }   /* 弱い・切では白飛びをやめて露出の跳ねだけ */ FE.lastWhite = now; FE.white = 1; FE.whiteF = Math.min(2, frames || 2); FE.whiteT = 0; shade(0.16, 0.5); return; }   // 一拍：逆光の白飛び（1〜2コマ）→ 間（少し翳る）
    if (mode === 'white') { kick(0.62, 0.14); return; }   // 弾き：露出が一瞬跳ねる（旧 +45%→+62%）
    if (mode === 'yellow') { kick(0.3, 0.15); return; }
    if (mode === 'ink') { shade(0.32, 0.05 + 0.03 * (frames || 1)); return; }   // 翳り：光が一瞬引く（墨の反転の代わり）
  };
  R.gfx = { scene: ride, camera, renderer, canvas };
  R.char = { createHero: () => hero, createEnemy: (kind) => { const e = enemies[kind] && !enemies[kind].disposed ? enemies[kind] : enemy; enemy = e; L.enemy = e; return e; },
    charOf: (ei) => { const rd = ROUNDS[ei], c = rd && enemies[rd.key]; return c && !c.disposed ? c : null; } };   // 囲みの待ち手の人物（present.js）
  R.hero = hero;
  const flowDip = (k, hold, back) => { FE.flowK = Math.min(k, FE.flow); FE.flowT = 0; FE.flowH = hold; FE.flowB = back; };
  R.bus.on('input', () => { if (FE.flow < 0.98 && FE.flowT < FE.flowH + FE.flowB) { FE.flowK = FE.flow; FE.flowT = 0; FE.flowH = 0; FE.flowB = 0.2; } });   // 入力で打ち切る
  R.bus.on('finisher:resume', (d) => { if (d && d.kill) { flowDip(0.3, 0.45, 1.05); if (R.audio && R.audio.duck) R.audio.duck(1.2, R.audio.finStop ? 0.35 : 0.8); } });   /* 曲の引きは前は 0.35（−9dB）。とどめで曲を止めない既定では 0.8（−2dB）に留める（docs/170 §12） */   // 静けさが明けると日が差す。倒した時は 1.5 秒の間（流れ 0.3 倍→戻す、曲を下げる）   // 静けさが明けると日が差す（光の状態が変わり、勝負のあとまで残る）
  R.bus.on('tier', (d) => { FE.tier = d.value; });
  // 掃除（docs/78 §12）：戦いの始まり・タイトルへ戻る時に、前の光（火花・粒・軌跡・得物の光・点光源）と後処理の量を全部消す。暗転が明ける時にも（下の wipeTick）
  const clearFx = () => { fx.clear(); FE.kick = 0; FE.kickT = 9; FE.white = 0; FE.whiteF = 0; FE.shade = 0; FE.shadeT = 9; FE.tint = 0; FE.rayB = 0; FE.flareB = 0; FE.satK = 1; FE.satT = 9; post.comp.uWhite.value = 0; post.shockClear(); };
  R.bus.on('title', clearFx);
  R.bus.on('duel:start', (d) => { enemy.desatT = 0; enemy.rimT = 0; hero.rimT = 0; FE.quiet = 0;
    if (d && d.arrive) { FE.sunOut = 1; return; }   // 地続きの登場（docs/78 §25）：光と効果を消さない（画を切らない）。とどめの後の日差しは 3 秒かけて戻す
    clearFx(); FE.flowK = 1; FE.flowT = 9; FE.sun = 0; FE.sunT = 0; FE.sunOut = 0; });
  R.cfg.speed = R.combat.CFG.K.cruise;
  const feFace = { impact, kick, shade, flowDip, flashK, rays: (r, f) => { FE.rayB = Math.max(FE.rayB, r); FE.flareB = Math.max(FE.flareB, f); }, sat: (k, ms, ramp) => { FE.satK = k; FE.satT = 0; FE.satD = ms / 1000; FE.satR = (ramp || 180) / 1000; }, quiet: (v) => { FE.quiet = v; }, sunrise: () => { FE.sunT = 0.001; } };
  const present = makePresent({ R, hero, getEnemy: () => enemy, held: (e) => !!(L.held && L.held(e)), fx, cam, camera, ride, FE: feFace, world });   /* world：道の上の物の材質（街の小物と同じ mats.p） */
  L.feel = installFeel({ R, fx, cam, feFace, hero, present, camera, THREE, getEnemy: () => enemy, chars: () => [...new Set([hero, enemy, ...Object.values(enemies)])].filter((c) => c && !c.disposed) });   // 手応えの層の切り替え（?feel=0〜3・?feel=-shake など。docs/101）。?feel が無ければ何もしない
  L.fx2 = installFx2({ fx, cam, post, wet: () => !!(THEME.night || (R.stages && R.stages.n === 4)), FE: feFace, ride, camera, hero, getEnemy: () => enemy, res: () => (L.size ? [L.size[0], L.size[1], L.css ? L.size[0] / L.css[0] : 1] : [390, 844, 1]) });   // 効果を大胆に（docs/132。?fx2=0 で前）
  L.present = present;
  L.rv = R.revive = makeRevive({ R, fx, post, U, FE: feFace, hero, ride, cam, camera, jfx: () => L.fx2 && L.fx2.jfx });   // ?rv=0 で何もしない
  // 手応えの第 2 段（docs/101 §9）：当たりのコマに重ねる層（止め・震えと押し・白・カメラの一蹴り・音・縁の白・乗りこなし）。?feel=0〜3 では入らない（比べ用）
  const clash = makeClash({ R, fx, cam, camera, hero, getEnemy: () => enemy, THREE, post }); present.clash = clash; L.clash = clash;
  L.heavy = makeHeavy({ R, fx, cam, camera, hero, getEnemy: () => enemy, THREE, clash, post, FE, ride });   // 質感 B（docs/121）：重さ・迫力の層。clash.js の pre／post／issen に重ねる。?sk=shove,tame,boom,core で切る
  L.iai = makeIai({ R, hero, getEnemy: () => enemy, fx, cam, ride, FE: feFace, present, THREE });   // 居合の見せ方（docs/118）：present.update の後に毎コマ走る
  L.kazeCue = makeKazeCue({ R, hero, getEnemy: () => enemy, cam, ride, present, THREE });
  R.ui.init(document.getElementById('ui')); if (R.audio.init) R.audio.init(); R.combat.init({ host });
  host.addEventListener('pointerdown', () => { if (R.audio.unlock) R.audio.unlock(); }, { passive: true });

  // ── 3戦の区画と相手（docs/75 §14）。区画：夕方（1戦目）→ 宵（2戦目、夕方の材質のまま空と光を沈める uEve）→ 雨の夜（3戦目、材質の NIGHT を入れ替える）。
  //    区画の切り替えと相手の作り替えは、戦いの間の短い暗転（wipe）の中で行う。区画ごとの持ち物（夕方＝影の地図と空の絵、夜＝夜の雲の絵・映り込みの描画先・雨）は、切り替えで手放す ──
  const CFGc = R.combat.CFG, ROUNDS = CFGc.rounds; CFGc.flow.wipeGuard = 60;   // 暗転は「用意ができるまで」待つ（相手の読み込み・シェーダーの組み直し）。時間で打ち切らない
  R.combat.prewarm = () => {};   // combat.js の「次の相手を先に作って描く」は使わない（2人ぶんの絵を同時に GPU に置かないため。ここで暗転の中に作る）
  const ENV0 = { sunDir: ENV.sunDir.clone() };
  const BASEU = { sun: U.uSunCol.value.clone(), sky: U.uSkyCol.value.clone(), gnd: U.uGndCol.value.clone(), warm: U.uWarmCol.value.clone(), emis: U.uEmis.value, fog: U.uFogDen.value };
  const EVE = { v: 0, from: 0, to: 0, t: 0, dur: 1, on: false };   // 宵の進み（ゲームの時間で、戦いの間に夕方の終わり→宵へ）
  let night = null, nightSky = null;
  const allMats = () => { const set = new Set(); scene.traverse((o) => { if (o.material && o !== (night && night.rain)) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => set.add(m)); }); for (const g of inst) g.traverse((o) => { if (o.material) set.add(o.material); }); (post.mats || []).forEach((m) => set.add(m)); return [...set]; };
  const fitEnvNight = () => {   // 夜の人物：直射の代わりに、前上の街灯（白緑）と、後ろのネオンと濡れた路面の照り返し（桃）。陰は藍（黒を置かない）
    ENV.sunDir.set(0.35, 0.82, -0.45).normalize(); ENV.sunCol.setRGB(0.62, 0.74, 0.86); ENV.rimCol.setRGB(1.25, 0.55, 0.95);
    ENV.shadeCol.setRGB(0.10, 0.11, 0.25); ENV.deepCol.setRGB(0.06, 0.06, 0.16); ENV.bounceCol.setRGB(0.30, 0.20, 0.34); ENV.lineCol.setRGB(0.05, 0.05, 0.12); };
  // 映り込みの描画（夜）：街の塊は 0〜MIRF m 先だけ、簡略版（細かい三角形を除いた索引）で描く。濡れた路面は縦ににじませて読むので細部は要らない
  const MIRF = Q.has('mirf') ? +Q.get('mirf') : 65, mirSave = [];
  // 映り込みでは、にじんで読めない物を描かない：空の球は粗い球で、電線（wire）・小物の輪郭（_line）は省く（docs/78 §39）
  let domeLo = null; const mirHid = [];
  const mirrorPre = () => { const cz = camera.position.z; mirSave.length = 0; mirHid.length = 0;
    const dome = scene.children.find((o) => o.renderOrder === 10 && o.isMesh && o.geometry.type === 'SphereGeometry'); if (dome && !OFF.mirlite) { if (!domeLo) domeLo = new THREE.SphereGeometry(1, 16, 8); mirHid.push(dome, dome.geometry); dome.geometry = domeLo; }
    if (!OFF.mirlite) scene.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.visible && o.material && !Array.isArray(o.material) && o.material.name && o.material.name.endsWith('_line')) { mirHid.push(o, null); o.visible = false; } });
    for (const c of [hero, enemy, L.corpse]) if (c && c.mirror && !c.disposed) c.mirror(true);   // 人物は簡略化した代役で映す（線なし）
    if (BUDGET.on) for (const c of new Set([hero, enemy, L.corpse, ...Object.values(enemies)])) if (c && !c.disposed && c.root.visible) c.root.traverse((o) => { if (o.isMesh && o.visible && !(o.userData.nlStand || o.userData.nlMirror)) { mirHid.push(o, null); o.visible = false; } });   // 映り込みには人物の代役（体）だけを描き、板・得物・待ち手の装備（骨付きの得物は 1 人 0.8〜4.4k 三角形）を描かない：にじんで読めず、1 人 2〜3 描画になる（docs/01 2026-12-07 の 4：S4 は一対一でも描画 146〜147）
    if (BUDGET.on && !OFF.mirlite && Q.get('b5') !== '0') { for (const c of Object.values(enemies)) if (c && !c.disposed && c !== hero && c !== enemy && c !== L.corpse && c.root.visible) { mirHid.push(c.root, null); c.root.visible = false; for (const st of c.streamers || []) if (st && st.group && st.group.visible) { mirHid.push(st.group, null); st.group.visible = false; } }   // 映り込みに待ち手を描かない（代役 1 人 1 描画・3.2k 三角形と揺れ物。にじんで小さく、夜の待ち手は present.js の照り返しの帯で示す。囲みの第5回、docs/78 §66）
      for (const cp of new Set([L.corpse, ...Object.values(enemies)])) if (cp && !cp.disposed && cp !== enemy && cp !== R.enemy && cp !== hero && !cp.standOn && cp.root.visible) { mirHid.push(cp.root, null); cp.root.visible = false; }   // 倒れた体も映さない（横たわった体の映り込みは体の下に隠れる。1 人 1 描画・3.2k）
      const sp = L.present && L.present.waiterShadow; if (sp) for (const m of sp.pool) if (m && m.visible) { mirHid.push(m, null); m.visible = false; } }   // 照り返しの帯・影の板は映り込みに要らない
    for (const m of cmesh) { mirSave.push(m.visible, m.geometry); if (!m.visible) continue; const ch = m.userData.ch, oz = m.parent.position.z, ahead = cz - (ch.zHi + oz), behind = (ch.zLo + oz) - cz; if (ahead > (BUDGET.on ? Math.min(MIRF, CB.mir) : MIRF) || behind > 8 || m.userData.key === 'fol' || m.userData.key === 'dec' || (m.userData.key === 'wire' && !OFF.mirlite)) { m.visible = false; continue; } if (ch.far && m.userData.key !== 'neon') m.geometry = ch.far; } };
  const mirrorPost = () => { for (let i = 0; i < mirHid.length; i += 2) { if (mirHid[i + 1]) mirHid[i].geometry = mirHid[i + 1]; else mirHid[i].visible = true; } for (const c of [hero, enemy, L.corpse]) if (c && c.mirror && !c.disposed) c.mirror(false); for (let i = 0; i < cmesh.length; i++) { cmesh[i].visible = mirSave[2 * i]; cmesh[i].geometry = mirSave[2 * i + 1]; } };
  const enterNight = () => {
    if (THEME.night) return; const t0 = performance.now();
    THEME.night = true;
    if (U.uShadowMap.value) { U.uShadowMap.value.dispose(); U.uShadowMap.value = null; }   // 夜は直射が無い＝影の地図を捨てる（8MB）
    for (const t of [U.uSkyTex.value, U.uSkyTex2.value]) if (t) t.dispose();               // 夕方の空の絵（GPU 側）を捨てる。KTX2 の元の画素は手元に残る＝戻る時に送り直す
    nightSky = bakeSky(renderer, 1024, 512, true); skyStat = { bytes: nightSky.bytes };   // 夜の雲（柔らかいので 1/4 の面積）
    if (!night) night = setupNight({ renderer, scene, world, offsets: () => inst.map((g) => g.position.z), hide: () => [fx.group, amb && amb.group, present.signs && present.signs.mesh, RO.wait].filter(Boolean), mirrorPre, mirrorPost });
    night.enter(); night.resize(L.size[0], L.size[1]); L.night = night;
    const n = setNightDefines(allMats(), true); fitEnvNight(); EVE.on = false; U.uEve.value = 0;
    L.switchLog.push({ to: 'night', mats: n, ms: Math.round(performance.now() - t0) }); };
  const leaveNight = () => {
    if (!THEME.night) return; const t0 = performance.now();
    THEME.night = false; night.leave(); if (nightSky) { nightSky.rts.forEach((r) => r.dispose()); nightSky = null; }
    if (baked) { for (const t of [baked.tex.sky0, baked.tex.sky1]) t.needsUpdate = true; useBakedSky(baked.tex.sky0, baked.tex.sky1); } else bakeSky(renderer);
    skyStat = skyDusk; renderShadow(); const n = setNightDefines(allMats(), false); ENV.sunDir.copy(ENV0.sunDir); fitEnv(U);
    L.switchLog.push({ to: 'dusk', mats: n, ms: Math.round(performance.now() - t0) }); };
  const setTheme = (name, o = {}) => {
    const prev = THEME.name; THEME.name = name;
    if (name === 'night') { enterNight(); return; }
    leaveNight();
    if (name === 'yoi') { EVE.on = true; EVE.from = o.keep ? EVE.v : 0.3; EVE.to = 1.0; EVE.t = 0; EVE.dur = o.dur || 26; }   // 入場は日が沈む直前、一戦（約 30 秒）のうちに宵へ
    else { EVE.on = false; EVE.v = 0; }
    if (prev !== name) L.switchLog.push({ to: name }); };
  R.world = R.world || {}; R.world.setTheme = (name) => { if (name === 'night' && SEAM.nightDue) return;   /* 雨の夜は落車の画の終わり（重ね合わせの中）で切り替える（docs/78 §28） */ if (name !== THEME.name) setTheme(name); else if (name === 'yoi' && !SEAM.ramped) setTheme('yoi'); SEAM.ramped = false; };   // combat.js の beginDuel が呼ぶ（暗転の中で既に切り替えてあれば、宵の進みを戻すだけ）
  L.U = U; L.ENV = ENV;   // 検査の道具（tools/p2_look_uni.js）が各ステージの光の値を読む
  L.switchLog = []; L.setTheme = setTheme; L.THEME = THEME; L.EVE = EVE; L.enemies = enemies;
  // 次の戦いの用意：相手を作り（前の相手を捨てる）、区画を切り替える
  const kindAt = (n) => ROUNDS[n].key;   // 人物の置き場の名（型は名の末尾の数字を除いた物）
  // 次の相手は、勝負がついた後（duel:clear＝引いて空を見る間）に作り始める＝暗転を短く。作るだけで描かない（hidden＝絵を GPU へ送らない）。前の相手は暗転の中で捨てる
  const building = {}, ready = {}; L.building = building;   // 作っている途中の相手（撮影の道具 tools/feel_rec.js が、作り終わるまでコマを進めずに待つため）
  const buildEnemy = (kind) => (ready[kind] ? Promise.resolve(ready[kind]) : building[kind]) || (building[kind] = R.pend((() => { const p = EARLY_E[kind] || enemyBody(kind); delete EARLY_E[kind]; return p; })().then((e) => { ready[kind] = e; return e; }), 'build').finally(() => { delete building[kind]; }));   // 起動の中で先に始めた物（EARLY_E）があればそれを待つ
  // 囲み（docs/100 §2）：同じセットの相手は同時に居る。setKeys＝そのセットの人物の置き場の名（囲みでなければ 1 人）、liveKeys＝今の囲みで生きている人（捨てない）
  const setKeys = (n) => { const rd = ROUNDS[n]; if (!rd) return []; if (!rd.mob) return [rd.key]; const out = []; let i0 = n; while (i0 > 0 && ROUNDS[i0 - 1].set === rd.set) i0--; for (let i = i0; i < ROUNDS.length && ROUNDS[i].set === rd.set; i++) out.push(ROUNDS[i].key); return out; };
  const liveKeys = () => { const S = R.combat.sim(); return S && S.G ? S.G.mem.filter((w) => w.alive).map((w) => ROUNDS[w.ei].key) : []; };
  const nextN = () => { const S = R.combat.sim(); return Math.min(S && S.nextWho ? S.nextWho() : R.combat.debug().duel + 1, ROUNDS.length - 1); };
  const inSetNext = () => { const S = R.combat.sim(); return !!(S && S.G && S.G.next >= 0); };   // 一人斬った後、同じ囲みの待ち手が前へ出る（人物はもう居る）
  L.setKeys = setKeys;
  const ensureEnemy = async (kind, keep, also) => {
    const live = new Set([kind, ...(also || []), ...liveKeys()]), have = enemies[kind];
    const e = have && !have.disposed ? have : await buildEnemy(kind); delete ready[kind];
    for (const key of Object.keys(enemies)) { const o = enemies[key]; if (!live.has(key) && o && !o.disposed && o !== hero && o !== keep && o !== e) { o.dispose(); delete enemies[key]; } }   // 前の相手を捨てる（暗転の中なので見えない）。地続きでは、倒れて転がっている前の相手（keep）は画面の外へ流れ去るまで残す（下の corpse:gone で捨てる）
    enemies[kind] = e; return e; };
  // セットの人物を全員用意する（最初の人＝n の人はふつうに、残りは待ち手として。作るだけで描かない）
  const ensureSet = async (n, keep) => { const ks = setKeys(n), k0 = ROUNDS[n].key, e = await ensureEnemy(k0, keep, ks), extra = [];
    for (const k of ks) { if (k === k0) continue; const h = enemies[k]; if (h && !h.disposed) continue; const x = await buildEnemy(k); delete ready[k]; enemies[k] = x; extra.push(x); }
    preLooks(n); return { e, extra }; };
  // docs/127 P1：まだ見えていない相手に、その戦いの見た目（合羽の絵）を前もって付ける。絵は何コマかに分けて描く（x._pre）。duel:start の setLook は同じ絵なので描き直さない。
  //   GPU へ送る（warmEnemy）のは描き終えてから。見えている人物（倒れた前の相手など）には付けない。?perf=0 で前
  const lookAt = (i) => { const rw = ROUNDS[i], SG = R.stages; return (SG && SG.lookOf ? SG.lookOf({ set: rw.set, foe: rw.foe, look: rw.look || null }) : null) || 'plain'; };
  const kumiAt = (i) => { const rw = ROUNDS[i], SG = R.stages; return (SG && SG.kumiOf ? SG.kumiOf({ set: rw.set, foe: rw.foe }) : null) || null; };   // 型の鍵も duel:start と同じに（無いと別の絵と見て、出る時にその場で描き直していた。docs/127 §8.11）
  const preLooks = (n) => { if (!PERF1) return; let i0 = n; const rd = ROUNDS[n]; if (rd.mob) while (i0 > 0 && ROUNDS[i0 - 1].set === rd.set) i0--;
    for (let i = i0; i < ROUNDS.length && (i === n || (rd.mob && ROUNDS[i].set === rd.set)); i++) { const x = enemies[ROUNDS[i].key] || ready[ROUNDS[i].key], ku = PF2 ? kumiAt(i) : null, lk = lookAt(i) + (ku ? '|' + ku : '');   /* ready＝先に作って、まだ置き場へ入れていない相手（EARLY） */ if (!x || x.disposed || x.root.visible || !x.prelook || x._preLk === lk) continue; x._preLk = lk; x._pre = x.prelook(lookAt(i), ku); } };
  const prebuild = (n) => { for (const k of setKeys(n)) if (!(enemies[k] && !enemies[k].disposed)) buildEnemy(k).catch((er) => console.error('[slice] 次の相手を作れなかった', er)); };
  // docs/127 §8.23：?autostart（修練の入りなど）では最初の相手を読み込みの中で作り、duel:start でその場で合羽の絵を描いていた（約 0.2 秒、読み込みの画の間）。
  //   ここで同じ見た目（lookAt・kumiAt＝duel:start と同じ鍵）の絵を Worker で描き始め、下の読み込みの残りと重ねる。始める前に描き終えを待つ＝duel:start は描き直さない。?pre0=1 の時だけ（この機械では入りの時間の差が揺れに埋もれて示せなかったので、既定は前のまま。§8.23）
  const PRE0 = PERF1 && PF2 && !DEFER_E && Q.has('autostart') && !Q.has('duel') && Q.get('pre0') === '1' && ROUNDS[0] && enemies[ROUNDS[0].key] === enemy0 && enemy0.prelook ? (() => { const ku = kumiAt(0); enemy0._preLk = lookAt(0) + (ku ? '|' + ku : ''); return (enemy0._pre = Promise.resolve(enemy0.setLook(lookAt(0), ku ? { slice: true, kumi: ku, budget: +(Q.get('pre0ms') || 1000) } : { slice: true, budget: +(Q.get('pre0ms') || 1000) })).catch(() => {})); })() : null;   /* 読み込みの間は遊びのコマが無いので、1 度に描ける分を描く（budget） */
  R.bus.on('duel:clear', (d) => { if (inSetNext()) return; const n = d && d.n + 1; if (n > 0 && n < ROUNDS.length && !runFor(n)) prebuild(n); });
  // docs/127 P1（3 周目）：次の相手（次のセットの全員）を、倒れる画の間ではなく、今の戦いの中（始まって 4 秒後＝登場と名乗りの後から）で先に作る。作りは 1 コマ 5ms の予算（budget.js）。
  //   その戦いの見た目（合羽の絵、Worker）も作り終えたら付ける。GPU へ上げるのは今までどおり、前の相手が画の外へ出てから（warmEnemy）。?perf=0 で前（勝った後に作る）
  // docs/127 P1（C の A）：次の相手を、戦いの中ではなく「倒れる画が終わってから、次の相手が出るまでの走り」で作る（?prebuild=run）。既定は ?prebuild=fight（戦いの中で作る＝B のみ。ops 2026-12-10：S1・S2 の最初の継ぎ目で上限を越えて戻り、働いていなかった）。
  //   走りは 1 回の継ぎ目につき最長 1.5 秒（RUN.max）延びてよい。延びが上限を越えたら、その遊びの残りは戦いの中で作るに戻す（RUN.fb）。ボスの前（小休止＝rest のある戦い）は演出に重ねないので戦いの中で作る。
  //   延びた数と秒は RUN.log（{n, ext, frames}）。作っている間も道は流れる（模擬は fightOver のまま主人公を進める）。?runms=<ms> で走りの間の 1 コマの予算を変える（既定は budget.js の値のまま）
  const RUN = { mode: PERF1 ? (Q.get('prebuild') || 'fight') : 'off', max: 1.5, fb: false, log: [], gate: null, ms: Q.has('runms') ? +Q.get('runms') : 0 }; L.RUN = RUN;
  const runFor = (n) => RUN.mode === 'run' && !RUN.fb && !!ROUNDS[n] && !(ROUNDS[n].rest > 0);
  const runTick = () => { const g = RUN.gate; if (!g) return; const kc = (cam.cine && !cam.cine.vista) || (cam.gliding && cam.gliding());   /* 倒れる画（寄せ・回り込み）の間は作らない */
    if ((!kc && R.time.real - g.t0 > 0.05) || R.time.real - g.t0 > 4) { RUN.gate = null; g.res(); } };
  const runBuild = async (n) => { await new Promise((res) => { RUN.gate = { t0: R.time.real, res }; });
    const t0 = R.time.real, f0 = L.frames, ms0 = BUDGET.ms; if (RUN.ms) BUDGET.ms = RUN.ms;
    try { const xs = await Promise.all(setKeys(n).map((k) => (enemies[k] && !enemies[k].disposed ? enemies[k] : buildEnemy(k)))); preLooks(n); await Promise.all(xs.flatMap((x) => [x._pre, x.poncho && x.poncho.ready])); }
    finally { BUDGET.ms = ms0; }
    const ext = +(R.time.real - t0).toFixed(2); RUN.log.push({ n, ext, frames: L.frames - f0, over: ext > RUN.max }); if (ext > RUN.max) RUN.fb = true; };
  const EARLY = { n: -1, at: 0 }; L.EARLY = EARLY;
  R.bus.on('duel:start', (d) => { if (!PERF1 || !d || !(d.n >= 0)) return; let i = d.n; const st = ROUNDS[i] && ROUNDS[i].set; while (i + 1 < ROUNDS.length && ROUNDS[i + 1].set === st) i++; const n = i + 1; if (n < ROUNDS.length && n !== EARLY.done && !runFor(n)) { EARLY.n = n; EARLY.at = R.time.real + 4; }   /* 登場と名乗り（arrive・intro）の後から */ });
  // 骨つきの形の外接球（§3.2）を、先作りの中で予算つきで作る（見せる前の待ち＝seamTick で 1 コマ 1 つ作るぶん、登場が 0.3 秒遅れていた。docs/127 §5.5）。描かれる物だけ。作る時の姿勢は前と同じく隠れている時の物
  const preSph = async (e) => { if (!e || e.disposed) return; const list = []; e.root.traverse((o) => { if (o.isSkinnedMesh && o.boundingSphere === null && shown(o, e.root)) list.push(o); });
    for (const m of list) { const w = budgetStep(); if (w) await w; if (!e.disposed && m.boundingSphere === null) m.computeBoundingSphere(); } };
  // 統括 2026-12-10：戦いの最中のコマを最優先。囲み・二人組で 2 人以上が生きている間は先作りを始めない（1 人になってから作る）。始まらないまま勝ったら、倒れる画の後の走りで作る（seamPrepare の runBuild）
  const busyFight = () => { const S = R.combat.sim(); if (!S) return false; if (S.G && S.G.mem.filter((w) => w.alive).length >= 2) return true; return !!(S.M && S.M.type === 'duo' && S.M.mem.filter((w) => w.alive).length >= 2); };
  const earlyTick = () => { if (EARLY.n < 0 || R.time.real < EARLY.at || SEAM.hold || SEAM.warm.length || busyFight()) return; const n = EARLY.n; EARLY.n = -1; EARLY.done = n;
    Promise.all(setKeys(n).map((k) => (enemies[k] && !enemies[k].disposed ? enemies[k] : buildEnemy(k)))).then(async (xs) => { preLooks(n); for (const x of xs) await preSph(x); }).catch((er) => console.error('[slice] 次の相手を先に作れなかった', er)); };
  const prepare = async (n) => { const rd = ROUNDS[n]; const { e, extra } = await ensureSet(n); await Promise.all([e, ...extra].flatMap((x) => (x ? [x._pre, x.poncho && x.poncho.ready] : []))); if (rd.theme !== THEME.name || rd.theme === 'yoi') setTheme(rd.theme); };
  L.prepare = prepare; L.ensureEnemy = ensureEnemy;
  // 暗転（UI.wipe の差し替え）：0.28 秒で暗く → 用意ができたら（最短 0.12 秒保つ）→ 戦いを始め → 0.45 秒で明ける。時計は実時間（撮影のコマ送りでも同じに写る）
  const wipeEl = document.createElement('div'); wipeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:' + (R.seamOn ? 6 : 70);   /* 暗転（既定）は文字の層（負け・結果）の上も覆う＝幕は 1 枚 */   /* 単純な暗転（docs/178）：黒 */ document.body.appendChild(wipeEl);
  const WIPE = { st: 'off', t: 0, ready: false, done: null, n: 0 }; L.WIPE = WIPE;
  L.wipeLog = [];
  const wipeStart = (job, done) => { L.wipeLog.push({ out: +R.time.real.toFixed(2) }); WIPE.st = 'out'; WIPE.t = 0; WIPE.ready = false; WIPE.done = done; WIPE.n++; Promise.resolve().then(job).catch((e) => console.error('[slice] 次の戦いの用意に失敗', e)).then(() => { WIPE.ready = true; }); };
  const wipeTick = (rdt) => { if (WIPE.st === 'off') return; WIPE.t += rdt;
    if (WIPE.st === 'out') { wipeEl.style.opacity = Math.min(1, WIPE.t / 0.18).toFixed(3); if (WIPE.t >= 0.18 && WIPE.ready) {   /* 暗くなり切ったら、用意ができ次第すぐ明ける（固定の待ちは置かない） */ const w = L.wipeLog[L.wipeLog.length - 1]; if (w) w.dark = +(R.time.real - w.out).toFixed(2); WIPE.st = 'in'; WIPE.t = 0; clearFx(); const d = WIPE.done; WIPE.done = null; if (d) d(); } }
    else if (WIPE.st === 'in') { const a = Math.max(0, 1 - WIPE.t / 0.22); wipeEl.style.opacity = a.toFixed(3); if (a <= 0) WIPE.st = 'off'; } };
  // ── 地続きの登場（docs/78 §25、docs/86 §2.4。オーナー 2026-12-05「敵がシームレスにステージ内で出てくるように」）：暗転をやめた。──
  //   次の相手は、前の相手のとどめ（最後の形）が決まった瞬間に作り始め（描かない＝hidden）、勝った後に GPU へ絵を 1 枚ずつ送り（initTexture）、シェーダーを組んでから（compile）、
  //   模擬の登場（combat.js の arrive）を始める。前の相手は倒れて転がり、流れの後ろへ置いていかれて画面の外へ出たら捨てる（present.js が 'corpse:gone' を出す）。
  //   区画：宵は登場の始めから 32 秒かけて沈む（跳ばない）。雨の夜は登場の始めに切り替える（材質の組み直しで 1 コマ重い・光が変わる。稲光の露出の跳ねで受ける）
  const SEAM = { on: !Q.has('wipe'), log: [], warm: [], ramped: false }; L.SEAM = SEAM;
  const shown = (o, root) => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };   // 描かれる物だけ（作り替えの元の VRM の面など、見えない物の絵は送らない）
  const texOf = (root) => { const set = new Set(); root.traverse((o) => { if (!shown(o, root)) return; const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k] && m[k].isTexture) set.add(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) set.add(u.value); } }); return [...set]; };
  const warmEnemy = (e) => Promise.all([e._pre, e.poncho && e.poncho.ready]).then(() => new Promise((res) => { const list = texOf(e.root).filter((t) => t.image || t.isRenderTargetTexture === undefined); SEAM.warm.push({ e, list, i: -1, res, t0: performance.now() }); }));   /* 合羽の絵を描き終えてから（docs/127） */   // 1 コマに 1 枚ずつ GPU へ（下の seamTick）
  const seamTick = () => { runTick(); earlyTick(); const w = SEAM.warm[0]; if (!w) return; const t0 = performance.now();
    if (w.i < 0) { w.i = 0; w.log = []; }
    if (w.i < w.list.length) { const tx = w.list[w.i++]; try { renderer.initTexture(tx); } catch (er) { /* 送れない絵（描画先など）は描く時に送られる */ } w.log.push(+(performance.now() - t0).toFixed(1)); return; }
    // docs/127 P1：骨つきの形の外接球（three が描く順を決めるために、初めて描くコマで全部の頂点を骨で動かして作る＝相手が出るコマが 50〜70ms 重かった）を、1 コマに 1 つずつ先に作る。
    //   球は一度作ると変わらない（どれも frustumCulled＝false で、使うのは描く順だけ）。?perf=0 で前
    if (PERF1 && w.sph === undefined) { w.sph = []; w.e.root.traverse((o) => { if (o.isSkinnedMesh && o.boundingSphere === null && shown(o, w.e.root)) w.sph.push(o); }); w.sphN = w.sph.length; }   /* 描かれる物だけ（three も描く物にしか作らない）。隠れた元の VRM の面・代役まで作ると、1 つ 0.1 秒（CPU×4）が何十コマも続いた（docs/127 §5.3、S4） */
    if (w.sph && w.sph.length) { const m = w.sph.pop(); if (m.boundingSphere === null) m.computeBoundingSphere(); return; }
    const vis = w.e.root.visible; w.e.root.visible = true; for (const c of [w.e.cloth && w.e.cloth.group, ...w.e.streamers.map((x) => x.group)]) if (c) c.visible = true;
    try { renderer.compile(w.e.root, camera, scene); } catch (er) { console.warn('[slice] compile', er && er.message); }
    w.e.root.visible = vis; for (const c of [w.e.cloth && w.e.cloth.group, ...w.e.streamers.map((x) => x.group)]) if (c) c.visible = vis;
    w.e._warm = true; SEAM.warm.shift(); SEAM.log.push({ role: w.e.role, sph: w.sphN, tex: w.list.length, texMs: w.log, compileMs: +(performance.now() - t0).toFixed(1), totalMs: Math.round(performance.now() - w.t0) }); w.res(); };
  // テクスチャ 100MB 以下（docs/75 §14）：倒れた前の相手が画面の外へ流れ去ってから（最長 SEAM.waitMax 秒待つ）、その絵を GPU から外し（隠れているので描かれない）、次の相手の絵を送る。
  //   ?overlap なら待たない（前の相手が転がっている間に次の相手を見せる＝2 人ぶんを同時に GPU に置く。重さを測る用）
  SEAM.waitMax = Q.has('overlap') ? 0 : 4;
  const corpseGone = () => { const k = L.present && L.present.stat.kill; return !k || k.gone; };
  const freeGpu = (c) => { if (!c || c.disposed || c.root.visible) return false; for (const t of texOf(c.root)) if (!texShared(t)) t.dispose(); c._gpuFreed = true; return true; };   // 同じ見本の人物（囲みの待ち手・次のセットの相手）と共有する絵は外さない
  // docs/78 §28：門（勝って 0.1 秒）では待たずに登場を始める（模擬の時間を進める）。次の相手は、倒れた前の相手が隠れて（落車の画が終わり前を向くと 3 コマで隠れる）
  //   その絵を GPU から外すまで描かない（SEAM.hold＝present.js の held）。外したら 1 コマに 1 枚ずつ送り、シェーダーを組んでから見せ、待っていた登場（pass）を始める（S.arriveGo）。
  //   2 人を同時に描くコマは作らない（§25：テクスチャ・三角形の上限）。前の相手が 3.5 秒経っても隠れなければ、強めに隠す（転がり中でも）
  SEAM.forceAfter = 3.5;
  const seamPrepare = async (n) => { const rd = ROUNDS[n], t0 = performance.now(), prev = enemy; if (EARLY.n === n) { EARLY.n = -1; EARLY.done = n; EARLY.late = (EARLY.late || 0) + 1; } if ((RUN.mode === 'run' || EARLY.done === n) && !(rd.rest > 0 && RUN.mode === 'run') && setKeys(n).some((k) => !(enemies[k] && !enemies[k].disposed) && !ready[k])) await runBuild(n); const { e, extra } = await ensureSet(n, prev);
    for (const x of extra) x._warm = false;
    if (e !== prev) { e._warm = false; SEAM.hold = { e, prev, n, st: 'wait', t0: R.time.real, tg: performance.now(), extra }; }
    else if (extra.length) Promise.all(extra.map(warmEnemy)).catch(() => {});
    if (rd.theme === 'yoi' && THEME.name !== 'yoi') { setTheme('yoi', { keep: true, dur: 32 }); SEAM.ramped = true; }
    else if (rd.theme === 'night' && THEME.name !== 'night') { SEAM.nightDue = true; }   // 切り替えは落車の画の終わり（下の XF）
    else if (rd.theme !== THEME.name) setTheme(rd.theme);
    SEAM.log.push({ n, kind: rd.kind, buildMs: Math.round(performance.now() - t0), at: +R.time.real.toFixed(2) }); };
  const holdTick = () => { const H = SEAM.hold; if (!H) return;
    if (H.st === 'wait') { const pv = H.prev, gone = !pv || pv.disposed || corpseGone() || !pv.root.visible;
      if (!gone && present.hideCorpse && !cam.cine && !(cam.gliding && cam.gliding()) && R.time.real - H.t0 > 0.05) { present.hideCorpse(); SEAM.early = (SEAM.early || 0) + 1; }   // docs/78 §31：落車の画（寄せ）が終わって前を向いたら、転がった体は隠す（重ね合わせの写しが隠す＝xfAfterDraw）。次の相手の絵を早く GPU へ
      if (!gone && R.time.real - H.t0 > SEAM.forceAfter && present.hideCorpse) { present.hideCorpse(); SEAM.forced = (SEAM.forced || 0) + 1; }
      if (gone || (pv && !pv.root.visible)) { H.waited = +(R.time.real - H.t0).toFixed(2); H.freed = freeGpu(pv); H.st = 'warm'; warmEnemy(H.e).then(() => Promise.all((H.extra || []).map(warmEnemy))).then(() => { H.st = 'done'; }); } return; }
    if (H.st === 'done') { SEAM.hold = null; goArrive(undefined); SEAM.log.push({ shown: H.e.role, waited: H.waited, freed: H.freed, readyMs: Math.round(performance.now() - H.tg), at: +R.time.real.toFixed(2) }); } };
  L.held = (e) => !!(SEAM.hold && SEAM.hold.e === e);
  // ── 区画の切り替え（宵 → 雨の夜）を 1 コマで跳ばさない（docs/78 §28）──
  //   (1) 重ね合わせ：落車の画の最後のコマ（夕方〜宵の光）を半分の解像度で写し取り、画面の上に重ねて 0.9 秒で消す（その下で雨の夜を描き始める）。カメラを前へ切るのと同じ時に始まるので、
  //       「残心の画が溶けて雨の夜の道へ」になる。材質の組み直し・前の相手を隠す・次の相手の絵を送る重いコマは、重ねた写しがまだ不透明な間（最初の 4 コマは消し始めない）に起きる＝止まりが画に出ない。
  //   (2) 光の補間：雨の夜に入った後の 1.3 秒（重ね合わせが消えるのと同じ頃に終わる）、空・陰・照り返し・霧・灯りの強さ（材質の共有 uniform）と人物の光（ENV）と露出を、切り替え直前の宵の値から夜の値へなめらかに移す。
  //   雨・濡れた路面の映り込み・影の有無は切り替えで入る（重ね合わせが隠す）。それらを少しずつ入れるのは night.js／mat.js の担当（docs/78 §28.9 の要望）
  const xfEl = document.createElement('canvas'); xfEl.style.cssText = 'position:fixed;left:0;top:0;opacity:0;pointer-events:none;z-index:5;display:none'; document.body.appendChild(xfEl);
  const XF = { st: 'off', t: 0, n: 0, dur: 0.9, hold: 4, ramp: null }; L.XF = XF;
  const xfCapture = (full) => { const c = renderer.domElement, r = c.getBoundingClientRect(), sh = full ? 0 : 1; xfEl.width = Math.max(2, c.width >> sh); xfEl.height = Math.max(2, c.height >> sh);   /* full：等倍で写す（負けて戻る所の溶かし。半分だと写しがぼけて、相手が二重に見えた＝docs/132 §2。終われば 1×1 に戻す） */ xfEl.style.left = r.left + 'px'; xfEl.style.top = r.top + 'px'; xfEl.style.width = r.width + 'px'; xfEl.style.height = r.height + 'px';
    try { xfEl.getContext('2d').drawImage(c, 0, 0, xfEl.width, xfEl.height); } catch (er) { return false; } xfEl.style.display = 'block'; xfEl.style.opacity = '1'; xfEl.style.transform = 'none'; xfEl.style.filter = 'none'; return true; };
  const UK = ['uSunCol', 'uSkyCol', 'uGndCol', 'uWarmCol', 'uFogDen', 'uEmis'], EK = ['sunDir', 'sunCol', 'rimCol', 'shadeCol', 'deepCol', 'bounceCol', 'lineCol'], cl = (v) => (v && v.clone ? v.clone() : v);
  const nightGo = () => { SEAM.nightDue = false; const a = { u: {}, e: {}, expo: post.shotGrade.expo }; for (const k of UK) a.u[k] = cl(U[k].value); for (const k of EK) a.e[k] = cl(ENV[k]);
    const t1 = performance.now(); setTheme('night'); SEAM.nightMs = Math.round(performance.now() - t1);
    const b = { u: {}, e: {} }; for (const k of UK) b.u[k] = cl(U[k].value); for (const k of EK) b.e[k] = cl(ENV[k]); XF.ramp = { a, b, t: 0, dur: 1.3 }; rampTick(0); };
  const lerpV = (dst, a, b, k) => { if (dst && dst.copy) { dst.copy(a); if (dst.lerp) dst.lerp(b, k); else if (dst.lerpColors) dst.lerpColors(a, b, k); return dst; } return a + (b - a) * k; };
  const rampTick = (rdt) => { const P = XF.ramp; if (!P) return; P.t += rdt; const u = Math.min(1, P.t / P.dur), k = u * u * (3 - 2 * u);
    for (const key of UK) { const v = U[key].value; if (v && v.copy) lerpV(v, P.a.u[key], P.b.u[key], k); else U[key].value = lerpV(null, P.a.u[key], P.b.u[key], k); }
    for (const key of EK) lerpV(ENV[key], P.a.e[key], P.b.e[key], k); ENV.sunDir.normalize();
    post.shotGrade.expo *= 1 + (P.a.expo / Math.max(0.01, post.shotGrade.expo) - 1) * (1 - k);
    if (u >= 1) XF.ramp = null; };
  const xfTick = (rdt) => { if (XF.snap && (XF.snap.t += rdt) > 0.25) { const w = XF.snap; XF.snap = null; w.cb(null); }
    if (XF.want && (XF.want.t = (XF.want.t || 0) + rdt) > 0.1) { const w = XF.want; XF.want = null; w.fn(); }   /* 描かないコマが続く（検査の道具）時は写さずに進む */
    if (XF.st === 'off') return; if (XF.st === 'hold') { if (++XF.n > XF.hold) { XF.st = 'fade'; XF.t = 0; if (XF.kind === 'wipe' && R.audio && R.audio.sfx) try { R.audio.sfx('whoosh'); } catch (er) { /* 無音でも進む */ } } return; }
    XF.t += Math.min(rdt, 1 / 30); const u = Math.min(1, XF.t / XF.dur);
    // 画の切れ目（docs/78 §43）：夜への切り替え以外は、重ね合わせ（前の画と新しい画が二重に透ける）をやめ、写しを左へ払う（加速・横へ流れるぼかし・端で薄く）。二つの画の構図が違う（前を向いた画と、振り返った画）ので、溶かすと主人公が二重に見えた
    if (XF.kind === 'wipe') { const q = u * u, a = 1 - Math.max(0, Math.min(1, (u - 0.7) / 0.3)); xfEl.style.opacity = a.toFixed(3); xfEl.style.transform = 'translateX(' + (-q * 108).toFixed(1) + '%) scaleX(' + (1 + 0.12 * q).toFixed(3) + ')'; xfEl.style.filter = 'blur(' + (q * 9).toFixed(1) + 'px)'; SEAM.xf = a; }
    else { const a = 1 - u * u * (3 - 2 * u); xfEl.style.opacity = a.toFixed(3); SEAM.xf = a; }
    if (u >= 1) { XF.st = 'off'; SEAM.xf = 0; xfEl.style.display = 'none'; xfEl.style.transform = 'none'; xfEl.style.filter = 'none'; xfEl.width = xfEl.height = 1; } };
  // 描いた後に呼ぶ：落車の画の最後のコマを写し、次のコマで雨の夜へ（寄せの画が無ければ、今の画を写して次のコマで）
  //   区画が変わらない移り（夕方 → 宵）でも、落車の画から前を向いた画へは同じ重ね合わせ（0.55 秒）で溶かす：切り替えの直後に前の相手を隠し・次の相手の絵を送る重いコマ（swiftshader で 50ms 前後）が来るので、写しの下に隠す
  // 継ぎ目なく（P2、docs/128）：その場で場面を置き換える所（負けて戻る・組の途中から始める）は、板で覆わず、置き換える直前の画を写して溶かす（XF.want）
  // 継ぎ目なく（P2、docs/128）：読み直す前の最後の画を写して渡す（home.js の leaveTo → 読み直した先の起動の一枚目の下地＝index.html の sp-hand）
  R.snapFrame = (cb) => { if (XF.snap) return; XF.snap = { cb, t: 0 }; };
  // 殻の道の主人公（P2、docs/128 §9）：今の主人公（同じ服・刀・板）を後ろから、主人公と付き物（布・なびく物）だけ描いて透明の絵に焼く（遊びの画の後処理は掛けない）。
  //   返り値 { url（png）, h（絵の縦の m）, y0（絵の下の端の、足元からの高さ m） }。殻の描き手（js/shell.js）がこの寸法で道の上の板に貼る
  // ── 道を走って出ていく（P2、docs/128 §11）：殻の入れ替えの間、この遊びのまま街を外し、海沿いの道（両側に海・ガードレール・電柱と電線・遠くの灯）を走らせる。
  //   主人公は生きたまま走り、カメラ・空・後処理は遊びそのもの。GPU の峰を下げるため、街・看板・地面・相手の絵、影の地図を外し、MSAA を切る（次のステージを読む間だけ。この遊びはこの後捨てられる）
  // 時刻の寄せ（docs/128 §12）：各ステージの始めの画（章の札の時の 3D）の、表示の色の平均と広がり（tools/p2_look_stats.js で測った）。道を走る間に、今の画の色をこの値へ寄せる（後処理の最後の段、post.js の uXf）
  const LOOK1 = {"7":{"m":[0.268,0.296,0.4],"s":[0.123,0.121,0.118]},"6":{"m":[0.708,0.553,0.485],"s":[0.253,0.232,0.144]},"1":{"m":[0.315,0.458,0.631],"s":[0.308,0.234,0.223]},"2":{"m":[0.694,0.468,0.355],"s":[0.199,0.193,0.118]},"3":{"m":[0.67,0.526,0.498],"s":[0.241,0.22,0.144]},"4":{"m":[0.521,0.382,0.4],"s":[0.233,0.195,0.118]},"5":{"m":[0.256,0.291,0.375],"s":[0.173,0.157,0.124]},"ring":{"m":[0.336,0.466,0.626],"s":[0.315,0.242,0.218]}};
  // ── ホームへ読み直さずに戻る（TR、docs/156 §3）：今の画を写し、相手・倒れた体・効果を外してタイトル（ホーム）へ置き換え、写しを溶かす。景（街）はこのページのまま。
  //   最初の組の相手は、ホームの間に後ろで作っておく（描かない）。始める時は R.stages.prepare(0) が要る（home.js の startHere が呼ぶ）
  R.homeHere = (done) => { if (RO.on) return false;
    if (!R.seamOn) { wipeStart(() => null, () => { for (const e of new Set([enemy, L.corpse, L.corpseInSet, ...Object.values(enemies)].filter(Boolean))) if (e !== hero && e.root) e.root.visible = false; L.corpse = null; L.corpseInSet = null; clearFx(); R.combat.toTitle(); if (done) done(); setTimeout(() => { ensureSet(0).catch((e) => console.error('[slice] ホームの間の相手の用意に失敗', e)); }, 600); }); return true; }   /* 暗転（docs/178）：写しの溶かしをやめ、暗く → ホーム → 明ける */
    XF.want = { dur: 0.35, fn: () => { for (const e of new Set([enemy, L.corpse, L.corpseInSet, ...Object.values(enemies)].filter(Boolean))) if (e !== hero && e.root) e.root.visible = false;
      L.corpse = null; L.corpseInSet = null; clearFx(); R.combat.toTitle(); if (done) done();
      setTimeout(() => { ensureSet(0).catch((e) => console.error('[slice] ホームの間の相手の用意に失敗', e)); }, 600); } };
    return true; };
  const RO = { on: false, objs: [], t: 0 }; L.RO = RO;
  const TR_FAST = Q.get('trfast') !== '0';   // TR（docs/156 §4）：殻の入れ替えの固定の待ちを詰める
  const TR_NODRAW = Q.has('trnodraw');   // 検査の旗（既定では無い）
  const TR_PRELOOK = TR_FAST;   // 負けた時に戻り先の見た目も描き始める（§5）
  const RIDE_GLOW = RIDE_GLOW_GLSL;
  R.rideOut = (o = {}) => { if (RO.on) return RO; RO.on = true; if (R.combat && R.combat.sim && R.combat.sim() && R.state.phase !== 'clear' && R.combat.halt) R.combat.halt(); { const ui = document.getElementById('ui'); if (ui) { ui.style.transition = 'opacity 0.4s'; ui.style.opacity = '0'; ui.style.pointerEvents = 'none'; } }   /* 遊びの表示（組の点・中断の釦・クリアの札）は 0.4 秒で消す。道の間は触れても何も起きない */   /* 戦いの途中から出る時（中断の画面から帰る等）は戦いを止める＝道の間は走りの姿勢と後ろ寄りの構図のまま（docs/128 §16） */ RO.to = o.to && LOOK1[o.to] ? LOOK1[o.to] : null; RO.toU = o.to && LOOK_UNI[o.to] ? LOOK_UNI[o.to] : null; RO.toKey = o.to || null; RO.t = 0; const t0 = performance.now(), keep = new Set([hero.root, hero.cloth && hero.cloth.group, ...(hero.streamers || []).map((x) => x.group), amb && amb.group, world.meshes.road].filter(Boolean));
    const inKeep = (o) => { for (let q = o; q; q = q.parent) if (keep.has(q)) return true; return false; }, hasKeep = (o) => { let f = false; o.traverse((c) => { if (!f && keep.has(c)) f = true; }); return f; };
    const hide = (o) => { for (const c of o.children) { if (c.isLight || keep.has(c) || c.userData.dome) continue; if (hasKeep(c)) hide(c); else if (c.visible) c.visible = false; } };
    hide(scene); for (const k of Object.keys(world.meshes)) if (world.meshes[k] !== world.meshes.road) world.meshes[k].visible = false;
    if (SR.el) { SR.el.remove(); SR.el = null; SR.st = 'off'; } { const ui = document.getElementById('ui'); if (ui) { ui.style.transition = 'opacity 500ms'; ui.style.opacity = '0'; } }
    // 見えている物が使う絵を残し、それ以外（街・看板・地面・相手）を GPU から外す
    const texOfMat = (m, set) => { for (const k of ['map', 'normalMap', 'emissiveMap', 'alphaMap']) if (m[k] && m[k].isTexture) set.add(m[k]); if (m.uniforms) for (const u of Object.values(m.uniforms)) { const v = u && u.value; if (v && v.isTexture) set.add(v); else if (Array.isArray(v)) for (const x of v) if (x && x.isTexture) set.add(x); } };
    const used = new Set(), all = new Set(); scene.traverse((o) => { if (!o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) { vis = false; break; } for (const m of ms) texOfMat(m, vis ? used : all); });
    const shadow = U.uShadowMap.value; U.uShadowOn.value = 0; { const w = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); w.needsUpdate = true; U.uShadowMap.value = w; }
    let freed = 0; for (const t of all) if (!used.has(t) && !texShared(t)) { t.dispose(); freed++; } if (shadow) shadow.dispose();
    for (const e of new Set([...Object.values(enemies), L.corpse].filter(Boolean))) if (e !== hero && !e.disposed) { e.root.visible = false; freeGpu(e); }   // 相手：隠して、主人公と共有しない絵だけ外す（材質は主人公と共有する物があるので捨てない）
    try { post.setMsaa(0); } catch (er) { /* 段が無い時はそのまま */ }
    // 海（S5 の材質）・ガードレール（両側）・電柱と電線（左の端、30m ごと）・遠くの灯（両側の沖）
    const sea = makeSea({ fine: true }); sea.mat.uniforms.uWaveK.value = 0.4; if (!(R.stages && R.stages.n === 5)) { sea.mat.uniforms.uS5 = { value: new THREE.Vector4(0, 0, 0, 0) }; sea.mat.uniforms.uS5b = { value: new THREE.Vector4(0, 24, -160, 0) }; } Object.assign(sea.mat.uniforms, { uRideSky: { value: null }, uRideOp: { value: 0 }, uRideDawn: { value: 0 }, uRideNavy: { value: new THREE.Vector3(0.010, 0.016, 0.040) }, uRideGlow: { value: THEME.night ? 1 : 0 }, uRideHasMap: { value: 0 } }); scene.add(sea.mesh); RO.objs.push(sea.mesh); RO.sea = sea;   // S5 の外：嵐なし（凪の朝の海）
    const railM = new THREE.MeshBasicMaterial({ color: 0xdcdde6, fog: true }), postM = new THREE.MeshBasicMaterial({ color: 0xa8aab6, fog: true }), inkM = new THREE.MeshBasicMaterial({ color: 0x262a3a, fog: true }), wireM = new THREE.LineBasicMaterial({ color: 0x262a3a, fog: true });
    const grp = new THREE.Group(); scene.add(grp); RO.objs.push(grp); RO.grp = grp; const LEN = 300, PST = 2.5, SPAN = 30;
    for (const sx of [-1, 1]) { for (const y of [0.62, 0.38]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, LEN), railM); b.position.set(sx * 6.0, y, -LEN / 2 + 40); grp.add(b); }
    }
    { const NP = Math.ceil(LEN / PST), im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.75, 0.1), postM, NP * 2), m4 = new THREE.Matrix4(); let i = 0;   /* 支柱は 1 回で描く（240 本を別々に描くと道だけで 300 回を超える） */
      for (const sx of [-1, 1]) for (let z = 40; z > 40 - LEN; z -= PST) im.setMatrixAt(i++, m4.makeTranslation(sx * 6.05, 0.38, z)); im.count = i; im.frustumCulled = false; grp.add(im); }
    { const zs = []; for (let z = 40; z > 40 - LEN; z -= SPAN) zs.push(z); const m4 = new THREE.Matrix4();   /* 電柱・腕木・電線もそれぞれ 1 回で描く */
      const pl = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 9.5, 8), inkM, zs.length), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.12, 0.12), inkM, zs.length); zs.forEach((z, i) => { pl.setMatrixAt(i, m4.makeTranslation(5.6, 4.75, z)); arm.setMatrixAt(i, m4.makeTranslation(5.2, 8.7, z)); });
      pl.frustumCulled = arm.frustumCulled = false; grp.add(pl, arm); RO.poleZ = zs; const seg = [];
      for (const z of zs) for (const [wx, wy, sag] of [[6.1, 8.78, 0.55], [5.2, 8.78, 0.6], [4.3, 8.78, 0.55], [5.6, 7.9, 0.7]]) for (let i = 0; i < 12; i++) for (const u of [i / 12, (i + 1) / 12]) seg.push(wx, wy - sag * 4 * u * (1 - u), z - u * SPAN);
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)); const wl = new THREE.LineSegments(wg, wireM); wl.frustumCulled = false; grp.add(wl); }
    { const N = 260, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const s2 = i % 2 ? 1 : -1, u = Math.random(); pos[i * 3] = s2 * (90 + u * 320); pos[i * 3 + 1] = -0.6 + Math.random() * (1.5 + 5 * (1 - u)); pos[i * 3 + 2] = -(380 + Math.random() * 120 + u * 60); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const lm = new THREE.PointsMaterial({ color: 0xffd9a0, size: 2.0, sizeAttenuation: false, transparent: true, depthWrite: false, opacity: THEME.night ? 0.95 : 0.6 }); const pts = new THREE.Points(g, lm); grp.add(pts); }
    // 行き先の空（全周の絵。撮った時に 1/4 にしてガンマを掛けた＝sRGB として読み、4 倍して戻す）を空の球に重ねる
    if (RO.toU && o.to) { const sm = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, hasMap: { value: 0 }, opacity: { value: 0 }, dawn: { value: 0 }, glowK: { value: THEME.night ? 1 : 0 }, uSunDir: U.uSunDir, navy: { value: new THREE.Vector3(0.010, 0.016, 0.040) } }, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: true,   /* 空の球と同じく遠い面（xyww）に描く＝何も描かれていない空の所にだけ出る */
        vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); gl_Position = p.xyww; }',
        fragmentShader: 'uniform sampler2D map; uniform float opacity, dawn, glowK, hasMap; uniform vec3 navy, uSunDir; varying vec3 vD; ' + RIDE_GLOW + ' void main(){ vec3 d = normalize(vD); vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5); vec3 c = hasMap > 0.5 ? pow(texture2D(map, uv).rgb, vec3(2.2)) * 4.0 : navy; float k = clamp(dawn * 3.1 - max(d.y, 0.0) * 1.4, 0.0, 1.0); gl_FragColor = vec4(mix(navy, c, k) + rideGlow(d, uSunDir) * glowK * dawn, opacity); }' });   /* dawn：行き先の空へ移る度合い。地平から先に白む（夜から出る時は、先に暗い紺の夜空で覆ってから） */
      Object.defineProperty(sm, 'opacity', { get: () => sm.uniforms.opacity.value, set: (v) => { if (sm.uniforms) sm.uniforms.opacity.value = v; } });
      const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), sm); sky.renderOrder = 11; sky.frustumCulled = false; sky.visible = !!THEME.night;   /* 夜から出る時は絵を待たずに紺で覆い始める */
      new THREE.TextureLoader().load('assets/sky/' + o.to + '.webp', (t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; sm.uniforms.map.value = t; sm.uniforms.hasMap.value = 1; sky.visible = true; try { const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'); x.drawImage(t.image, 0, 0, 64, 32); const d = x.getImageData(26, 15, 12, 1).data; let r = 0, gg = 0, b = 0; for (let k = 0; k < d.length; k += 4) { r += d[k]; gg += d[k + 1]; b += d[k + 2]; } const n = d.length / 4, f = (v) => Math.pow(v / n / 255, 2.2) * 4 * 0.85; RO.haze = new THREE.Color(f(r), f(gg), f(b)); } catch (e) { /* 霞の色が取れなければ影の色のまま */ }   /* 道の先の地平の空の色（待ちの間の景が霞から現れる色） */ if (RO.sea && RO.sea.mat.uniforms.uRideSky) { RO.sea.mat.uniforms.uRideSky.value = t; RO.sea.mat.uniforms.uRideHasMap.value = 1; } }); scene.add(sky); RO.objs.push(sky); RO.sky = sky; RO.skyM = sm; }
    // 電柱の影（道に寝かせた細い帯。向きと長さは roTime が太陽から決める）
    { const shM = new THREE.ShaderMaterial({ uniforms: { opacity: { value: 0 } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,   /* 縁と先がぼける影の帯（根元が濃く、先へ薄く） */
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n gl_Position = projectionMatrix * modelViewMatrix * p; }',
        fragmentShader: 'uniform float opacity; varying vec2 vU; void main(){ float a = opacity * smoothstep(0.0, 0.3, vU.x) * (1.0 - smoothstep(0.7, 1.0, vU.x)) * (1.0 - 0.75 * vU.y); gl_FragColor = vec4(0.06, 0.07, 0.14, a); }' });
      Object.defineProperty(shM, 'opacity', { get: () => shM.uniforms.opacity.value, set: (v) => { if (shM.uniforms) shM.uniforms.opacity.value = v; } }); RO.shM = shM; RO.shadows = [];
      { const g = new THREE.PlaneGeometry(0.32, 1); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); const zs = RO.poleZ || []; const im = new THREE.InstancedMesh(g, shM, Math.max(1, zs.length)); im.count = zs.length; im.frustumCulled = false; grp.add(im); RO.poleSh = im; RO.shadows = zs; }   // 電柱の影も 1 回で描く
      { const g = new THREE.PlaneGeometry(0.7, 1); g.translate(0, 0.5, 0); g.rotateX(-Math.PI / 2); const piv = new THREE.Group(); piv.add(new THREE.Mesh(g, shM)); scene.add(piv); RO.objs.push(piv); RO.hsh = piv; } }   // 主人公の影（地図の影は道の間は切っている＝この帯で日の高さを見せる）
    if (cam.rideShot) cam.rideShot();   // カメラ：勝った後の引いた画から、走る主人公の後ろ寄りへ 3 秒で移す（cam.js）
    RO.stat = { freedTex: freed, ms: Math.round(performance.now() - t0) }; return RO; };
  // 道の物は、カメラの前後に置き直す（同じ形の繰り返しの長さで巻き戻す＝継ぎ目なく流れる）
  // 時刻を本当に移す（docs/128 §13）：道に入って 0.7 秒から 3.5 秒かけて、共有の光の値（太陽の向き・色、空と地面の光、霧、発光、霞）・ENV・後処理の段の値・露出を、行き先のステージの始めの値（js/look_uni.js）へ移し、
  //   行き先の空（assets/sky/<n>.webp＝その空の球を撮った全周の絵）を空の球として重ねて溶かす。色の寄せ（uXf）は最後の差を消すだけ（0.3 まで、明るい所は寄せない）
  const RO_KEEP = /^(uFogDen|fRay|uBend|uWind)$/;   // 道の形の値（霧の距離＝街の短い霧を海の道へ持ち込むと白く煙る・光の筋・道の曲がり・風）は移さない
  const roTime = () => { const B = RO.toU; if (!B) return; if (!RO.A) { const val = (v) => (typeof v === 'number' ? v : v && v.clone ? v.clone() : null); RO.A = { U: {}, E: {}, P: {}, expo: post.shotGrade.expo };
      for (const k of Object.keys(B.U)) if (U[k] && !RO_KEEP.test(k)) RO.A.U[k] = val(U[k].value); for (const k of Object.keys(B.E)) if (ENV[k] != null) RO.A.E[k] = val(ENV[k]); for (const k of Object.keys(B.P)) if (post.xf[k] && !RO_KEEP.test(k)) RO.A.P[k] = val(post.xf[k].value); }
    // 夜から出る時（S4→S5）：前半は夜のまま（空は暗い紺で覆い、街の灯の残りだけ）、後半で東が白み、行き先の朝へ。それ以外は 0.7 秒から 3.5 秒
    if (RO.T0 == null) { RO.nightFrom = !!THEME.night; const F = TR_FAST; RO.T0 = RO.nightFrom ? (F ? 1.4 : 3.0) : (F ? 0.2 : 0.7); RO.TD = RO.nightFrom ? (F ? 2.4 : 3.6) : (F ? 2.2 : 3.5); RO.end = RO.T0 + RO.TD + (F ? 0.5 : 1.1); RO.navy = F ? 1.4 : 2.0; }   /* TR（docs/156 §4）：移しを詰める（昼 5.3→2.9 秒・夜 7.7→4.3 秒）。?trfast=0 で前 */
    const u = Math.min(1, Math.max(0, (RO.t - RO.T0) / RO.TD)), e = u * u * (3 - 2 * u); RO.k = +e.toFixed(3);
    const ov = RO.nightFrom ? (() => { const a = Math.min(1, RO.t / RO.navy); return TR_FAST ? a * a * a * (a * (a * 6 - 15) + 10) : a * a * (3 - 2 * a);   /* 紺へ：詰めた版は入りと抜けがよりゆるい曲線（統括 2026-12-12：1.0 秒の smoothstep は 2→3 コマ目で急に見えた） */ })() : e, dawn = RO.nightFrom ? e : 1; if (RO.nightFrom) LAMP.k = 1 - e;   /* 街灯（濡れた路面の筋）は朝へ移るにつれて消す */
    const mixTo = (cur, a, bArr, set) => { if (a == null || bArr == null) return; if (typeof a === 'number') return set(a + (bArr - a) * e); if (a.isColor) cur.setRGB(a.r + (bArr[0] - a.r) * e, a.g + (bArr[1] - a.g) * e, a.b + (bArr[2] - a.b) * e); else if (a.toArray) { const aa = a.toArray(); cur.fromArray(aa.map((x, i) => x + (bArr[i] - x) * e)); } };
    for (const k of Object.keys(RO.A.U)) mixTo(U[k].value, RO.A.U[k], B.U[k], (v) => { U[k].value = v; }); if (U.uSunDir && U.uSunDir.value.normalize) U.uSunDir.value.normalize();
    for (const k of Object.keys(RO.A.E)) mixTo(ENV[k], RO.A.E[k], B.E[k], (v) => { ENV[k] = v; }); if (ENV.sunDir) ENV.sunDir.normalize();
    for (const k of Object.keys(RO.A.P)) mixTo(post.xf[k].value, RO.A.P[k], B.P[k], (v) => { post.xf[k].value = v; });
    post.shotGrade.expo = RO.A.expo + (B.expo - RO.A.expo) * e;
    if (RO.skyM) { RO.skyM.opacity = ov; RO.skyM.uniforms.dawn.value = dawn; } if (RO.sea && RO.sea.mat.uniforms.uRideOp) { RO.sea.mat.uniforms.uRideOp.value = RO.skyM && RO.sky.visible ? ov : 0; RO.sea.mat.uniforms.uRideDawn.value = dawn; }
    // 電柱の影：太陽の向きから、道に落ちる向きと長さを毎コマ（日が低いほど長い）
    if (RO.shadows) { const sd = U.uSunDir.value, hz = Math.hypot(sd.x, sd.z) || 1e-3, up = Math.max(0.04, sd.y), L = Math.min(38, 9.5 * hz / up), ang = (() => { let vx = -sd.x / hz; const vz = -sd.z / hz; if (Math.abs(vx) < 0.45) vx = -0.45; return Math.atan2(-vx, -vz); })() /* 見た目を優先：日が正面寄り（横の振れが小さい）の時は、影を道の内へ斜めに振る（電柱は道の右なので左へ）。docs/128 §15 */, sc = U.uSunCol.value, day = Math.max(0, Math.min(1, (sd.y + 0.02) / 0.12)) * Math.min(1, (0.2126 * (sc.isColor ? sc.r : sc.x) + 0.7152 * (sc.isColor ? sc.g : sc.y) + 0.0722 * (sc.isColor ? sc.b : sc.z)) / 2.0);   /* 夜（日の色 0）は影なし */
      { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang), sv = new THREE.Vector3(1, 1, L), pv = new THREE.Vector3(); RO.shadows.forEach((z, i) => RO.poleSh.setMatrixAt(i, m4.compose(pv.set(5.6, 0.09, z), q, sv))); RO.poleSh.instanceMatrix.needsUpdate = true; } RO.shM.opacity = 0.62 * day;
      if (RO.hsh && hero.root) { const hp = hero.root.getWorldPosition(new THREE.Vector3()); RO.hsh.position.set(hp.x, 0.09, hp.z); RO.hsh.scale.z = Math.min(12, 1.6 * hz / up); RO.hsh.rotation.y = ang; } }
    // 最後の差だけ色で寄せる
    const X = post.xf; if (X && RO.to) { if (RO.t > RO.T0 + RO.TD && !RO.src && !RO.asked && !XF.stat) RO.asked = true, XF.stat = { cb: (st) => { RO.src = st; RO.xt = RO.t; } }; if (RO.src) { const w = Math.min(1, (RO.t - RO.xt) / (TR_FAST ? 0.45 : 1.0)); X.uXfM0.value.fromArray(RO.src.m); X.uXfS0.value.fromArray(RO.src.s); X.uXfM1.value.fromArray(RO.to.m); X.uXfS1.value.fromArray(RO.to.s); X.uXf.value = 0.3 * w * w * (3 - 2 * w); RO.xf = +X.uXf.value.toFixed(3); } } };
  // 待ちの間の道（docs/128 §17）：時刻を移し終えても次の用意ができていない時、道の先に次のステージの景（街の屋根と灯・堤防と灯台）が霞から現れて、ゆっくり近づく。
  //   近づき切らない（一番近くて 150m）＝いつまで待っても着かないが、景は濃く・灯は明るくなっていく。?rowait=0 で出さない
  const RO_WAIT = !/[?&]rowait=0/.test(location.search);
  const roWait = (cz) => { if (!RO_WAIT || !RO.toU || RO.end == null || RO.t < RO.end) return;
    if (!RO.wait) { RO.waitB = buildWait(RO.toKey, { px: renderer.getPixelRatio() }); RO.wait = RO.waitB.group; scene.add(RO.wait); RO.objs.push(RO.wait); RO.w0 = RO.t; }
    const w = Math.min(1, (RO.t - RO.w0) / 16), e = 1 - Math.pow(1 - w, 2), dist = 420 - 300 * e; RO.wait.position.set(0, 0, cz - dist); RO.waitK = +e.toFixed(3); RO.waitB.update(e, RO.t, RO.hazeW || (RO.haze && (RO.hazeW = String(RO.toKey) === '5' ? RO.haze.clone().multiplyScalar(1.7).addScalar(0.1) : RO.haze))); };   /* 嵐の朝は、空の絵の地平（暗い）より、にじみの光で明るく見えている分を足す */
  const roTick = (rdt) => { if (!RO.on) return; RO.t += rdt || 0; roTime(); for (const e of [...Object.values(enemies), L.corpse, enemy]) if (e && e !== hero && e.root) e.root.visible = false; /* 戦いの途中から出ていく時も、相手（絵を外した）を描かない */ const cz = camera.getWorldPosition(new THREE.Vector3()).z; if (RO.grp) RO.grp.position.z = cz - (cz % 30); if (RO.sea) RO.sea.mesh.position.z = cz + 10; roWait(cz); };
  R.heroShot = () => { const b = R.heroBake(1); return b ? { url: b.canvas.toDataURL('image/png'), h: b.h, y0: b.y0 } : null; };
  // 殻の道の主人公（P2、docs/128 §10）：今の主人公（同じ服・刀・板）を後ろから、遊びの後処理（色の整え・光）を通して n コマ焼く。コマの間は遊びを 1/12 秒ずつ進める（走りの動きがそのまま入る）。
  //   色＝主人公と光だけを残した場面を post.render で描いた画、α＝同じカメラで主人公だけを抜き色（マゼンタ）の上に描いた画。殻（js/shell.js）が見えない間（最後の画が上に載っている間）に呼ぶ。
  //   返り値 { canvas（n コマを横に並べた 1 枚、1 コマ CW×CH）, n, cw, ch, h（1 コマの縦の m）, y0（コマの下の端の、足元からの高さ m）, rect（呼んだ時の遊びの画の中の主人公：画の割合 { cx, top, bot }） }
  R.heroBake = (n = 16) => { try {
      const CW = 256, CH = 512, fov = 30, D = 5.5, cy = 0.85, h = 2 * D * Math.tan(fov * Math.PI / 360), cv = renderer.domElement;
      // 呼んだ時の遊びの画の中の主人公（足元と頭の上）：殻の道の始めに、主人公をこの位置と大きさから既定の所へ寄せる
      const rect = (() => { const v = new THREE.Vector3(); hero.root.updateMatrixWorld(true); const p0 = hero.root.getWorldPosition(new THREE.Vector3()); v.copy(p0).project(camera); const f = v.clone(); v.copy(p0).add(new THREE.Vector3(0, 1.75, 0)).project(camera); return { cx: f.x * 0.5 + 0.5, bot: 0.5 - f.y * 0.5, top: 0.5 - v.y * 0.5 }; })();
      const out = document.createElement('canvas'); out.width = CW * n; out.height = CH; const ox = out.getContext('2d');
      const tmp = document.createElement('canvas'); tmp.width = CW; tmp.height = CH; const tx = tmp.getContext('2d', { willReadFrequently: true });
      const mrt = new THREE.WebGLRenderTarget(CW, CH), px = new Uint8Array(CW * CH * 4), keep = new Set([hero.root, hero.cloth && hero.cloth.group, ...(hero.streamers || []).map((x) => x.group)].filter(Boolean));
      const cam2 = new THREE.PerspectiveCamera(fov, cv.width / cv.height, 0.1, 60);
      const camM = new THREE.PerspectiveCamera(fov, CW / CH, 0.1, 60);   // α の絵は 1 コマの縦横比で（色の画は画面の縦横比で描いて真ん中を切る＝縦の画角が同じなので重なる）
      for (let k = 0; k < n; k++) {
        if (k > 0) for (let i = 0; i < 5; i++) L.tick(1 / 60, false);   // 1/12 秒進める（描かない）
        hero.root.updateMatrixWorld(true); const p = hero.root.getWorldPosition(new THREE.Vector3()), ff = new THREE.Vector3(0, 0, -1);   // 道の先（世界の -z）へ向いた真後ろから。遊びのカメラの向きは戦いで回るので使わない
        cam2.position.copy(p).addScaledVector(ff, -D); cam2.position.y = p.y + cy; cam2.lookAt(p.x, p.y + cy, p.z); cam2.updateMatrixWorld(true);
        const saved = [], hideBut = (o) => { for (const c of o.children) { let anc = false; for (const kk of keep) { let q = kk; while (q) { if (q === c) { anc = true; break; } q = q.parent; } if (anc) break; } if (keep.has(c) || c.isLight) continue; if (anc) hideBut(c); else if (c.visible) { saved.push(c); c.visible = false; } } };
        hideBut(scene); const bg = scene.background, fog = scene.fog, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); scene.fog = null;
        // α：主人公だけを抜き色の上に（後処理なし）
        scene.background = null; renderer.setRenderTarget(mrt); renderer.setClearColor(0xff00ff, 1); renderer.clear(); camM.position.copy(cam2.position); camM.quaternion.copy(cam2.quaternion); camM.updateMatrixWorld(true); renderer.render(scene, camM); renderer.readRenderTargetPixels(mrt, 0, 0, CW, CH, px); renderer.setRenderTarget(null);
        // 色：遊びの後処理を通して画面へ（殻の最後の画が上に載っているので見えない）。主人公の周りを切り出す（画の縦の真ん中＝足元から cy の高さ）
        scene.background = new THREE.Color(0x000000); renderer.setClearColor(0x000000, 1); post.render(scene, cam2);
        const sh = cv.height, sw = Math.round(sh * CW / CH), sx = Math.round((cv.width - sw) / 2); tx.clearRect(0, 0, CW, CH); tx.drawImage(cv, sx, 0, sw, sh, 0, 0, CW, CH);
        for (const o of saved) o.visible = true; scene.background = bg; scene.fog = fog; renderer.setClearColor(cc, ca);
        const im = tx.getImageData(0, 0, CW, CH), d = im.data; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = ((CH - 1 - y) * CW + x) * 4, o = (y * CW + x) * 4; d[o + 3] = px[i] > 245 && px[i + 1] < 10 && px[i + 2] > 245 ? 0 : 255; }
        tx.putImageData(im, 0, 0); ox.drawImage(tmp, k * CW, 0); }
      mrt.dispose(); post.render(scene, camera);   // 画面を遊びの画へ戻す（焼いている間は描いた画を出さない＝同じ仕事の中で戻すので、焼いた画は一度も見えない）
      return { canvas: out, n, cw: CW, ch: CH, h, y0: cy - h / 2, rect }; } catch (er) { console.warn('[slice] heroBake', er && er.message); return null; } };
  const snapDo = () => { const w = XF.snap; XF.snap = null; let d = null; try { const c = renderer.domElement, k = Math.min(1, 540 / Math.max(1, c.width)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); d = o.toDataURL('image/jpeg', 0.72); } catch (er) { d = null; } w.cb(d); };
  // 今の画の色の平均と広がり（描いた直後に数える）。WebGL2 では待たない読み出し（docs/128 §19）：画面を 48×104 の小さな枠へ縮めて写し（blitFramebuffer）、
  //   PBO へ読み出して柵（fenceSync）を置き、GPU が済んでから次のコマ以降で受け取る。2D の drawImage で画面を読むと、主の糸が GPU を待って長いコマになった（殻の入れ替えの CPU の測りで 204ms）
  const STAT = { W: 48, H: 104, fb: null, rb: null, pbo: null, fence: null, cb: null };
  const statStats = (d) => { const n = d.length / 4, m = [0, 0, 0], q = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) { const v = d[i + k] / 255; m[k] += v; q[k] += v * v; } for (let k = 0; k < 3; k++) { m[k] /= n; q[k] = Math.sqrt(Math.max(0, q[k] / n - m[k] * m[k])); } return { m, s: q }; };
  const statPoll = () => { if (!STAT.fence) return; const gl = renderer.getContext(), r = gl.clientWaitSync(STAT.fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(STAT.fence); STAT.fence = null;
    const d = new Uint8Array(STAT.W * STAT.H * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, STAT.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const cb = STAT.cb; STAT.cb = null; cb(statStats(d)); };
  const statDo = () => { if (STAT.fence) return; /* 前の読み出しを待つ間は頼みを持ち越す */ const w = XF.stat; XF.stat = null; const gl = renderer.getContext();
    if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext && !renderer.getContextAttributes().antialias) { try { const { W, H } = STAT, c = renderer.domElement;
        if (!STAT.fb) { STAT.fb = gl.createFramebuffer(); STAT.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, STAT.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, STAT.fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, STAT.rb); STAT.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, STAT.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, W * H * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, STAT.fb); gl.blitFramebuffer(0, 0, c.width, c.height, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.LINEAR);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, STAT.fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, STAT.pbo); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
        STAT.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); STAT.cb = w.cb; renderer.resetState(); return; } catch (er) { renderer.resetState(); STAT.fence = null; } }
    try { const c = renderer.domElement, o = document.createElement('canvas'); o.width = 48; o.height = 104; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 48, 104); w.cb(statStats(x.getImageData(0, 0, 48, 104).data)); } catch (er) { w.cb(null); } };   // WebGL1 などは前のまま
  const xfAfterDraw = () => { statPoll(); if (XF.stat) statDo(); if (XF.snap) snapDo(); if (XF.want && XF.st === 'off' && !XF.armed) { const w = XF.want; XF.want = null; if (xfCapture(true)) { XF.kind = 'fade'; XF.dur = w.dur; XF.hold = 2; XF.st = 'hold'; XF.n = 0; SEAM.softN = (SEAM.softN || 0) + 1; } w.fn(); return; }
    if (XF.st !== 'off' || XF.armed || !SEAM.on) return; const night = SEAM.nightDue, left = cam.cineLeft ? cam.cineLeft() : 0;
    if (!(SEAM.hold || night)) return;
    if (!night) return;   // 戦い → 戦いは、既定が暗転になっても回り込みのまま（オーナーの指示は場面の切り替えだけ、docs/178）。継ぎ目なく（P2、docs/128）：写しを左へ払う切り替え（§43）をやめ、カメラが寄せの画から回って既定の画へつなぐ（cam.js の C.gl）。?seam=0 で前
    if ((cam.cine && left <= 1 / 50) || (!cam.cine && night)) { XF.kind = night ? 'fade' : 'wipe'; XF.dur = night ? 0.9 : 0.3; XF.hold = night ? 4 : 3; if (xfCapture()) { XF.armed = true; XF.st = 'hold'; XF.n = 0; SEAM.xfAt = +R.time.real.toFixed(2); SEAM.xfN = (SEAM.xfN || 0) + 1; } else if (night) nightGo(); } };
  const xfBeforeDraw = () => { if (XF.armed) { XF.armed = false; if (SEAM.nightDue) nightGo(); } };
  R.bus.on('corpse:gone', (d) => { const c = d && d.e; if (!c || c === enemy || c === hero || c.disposed) return; c.dispose(); for (const k of Object.keys(enemies)) if (enemies[k] === c) delete enemies[k]; if (L.corpse === c) L.corpse = null; SEAM.log.push({ gone: c.role, at: +R.time.real.toFixed(2) }); });
  R.bus.on('k', (ev) => { if (!SEAM.on || !ev || ev.type !== 'issen' || !ev.final) return; const S = R.combat.sim(); if (S && S.waiters && S.waiters().length) return; const n = R.combat.debug().duel + 1; if (n < ROUNDS.length && !runFor(n)) prebuild(n); });   // 囲みの途中（待ち手が残る）なら次の人はもう居る   // とどめが決まった瞬間（残心の画の間）に次の相手を作り始める
  const STEPW = { on: false, t: 0, all: 0 };
  // 見晴らす画（cam.js の C.vistaShot、docs/78 §59.4・§64）の間は次のセットの登場を始めない。画が明けたら始める（順番がぶつからない）
  const VISW = { on: false, f: undefined };
  function goArrive(f) { if (cam.vistaBusy && cam.vistaBusy()) { VISW.on = true; VISW.f = f; return; } const S = R.combat.sim(); if (S && S.arriveGo) S.arriveGo(f); }
  for (const ev of ['title', 'defeat']) R.bus.on(ev, () => { VISW.on = false; });
  const visTick = () => { if (VISW.on && !(cam.vistaBusy && cam.vistaBusy())) { VISW.on = false; goArrive(VISW.f); } };
  const stepTick = (rdt) => { if (!STEPW.on) return; STEPW.all += rdt; if (!cam.cine) STEPW.t += rdt; if (STEPW.t >= 0.25 || STEPW.all > 2.6) { STEPW.on = false; const S = R.combat.sim(); if (S && S.arriveGo) S.arriveGo(true); } };   // 登場の待ちの上限は 3 秒（combat の ARRIVE.holdMax）
  R.ui.wipe = (k, done) => { const n = nextN();
    if (inSetNext()) { L.corpse = enemy; L.corpseInSet = enemy; if (done) done(); STEPW.on = true; STEPW.t = 0; STEPW.all = 0; return; }   // 囲みの途中：待ち手がその場から前へ出る（暗転なし）。とどめの寄せの画（cam.cine）が明けてから 0.25 秒おいて出す（docs/01 2026-12-07 の 1：交代を寄せの中で起こさない）
    if (!SEAM.on) { wipeStart(() => prepare(n), done); return; }
    L.corpse = enemy; seamPrepare(n).catch((e) => console.error('[slice] 次の相手の用意に失敗', e)).then(() => { if (done) done(); if (!SEAM.hold) goArrive(true); }); };   // 絵の入れ替えが要らない（前と同じ体）時は、待たずに登場を始める（docs/78 §43）
  { const res0 = R.ui.result; R.ui.result = (d, cb) => { res0(d, d && d.win && d.duel >= ROUNDS.length - 1 ? Object.assign({}, cb, { onRetry: () => wipeStart(() => prepare(0), () => cb.onRetry && cb.onRetry()) }) : cb); }; }   // 3戦を勝ち抜いた後の「もう一度」：夕方と定速会へ戻してから
  // ── ステージ（js/stages.js、docs/78 §31）：クリアの演出（文字なし）・負けて最初のセットへ戻る用意・次のステージへ ──
  //   クリア：ボスが倒れて風が 1 になった画のまま、暖かい光が 2.2 秒かけて画面に満ち、1.6 秒後から輪（触れる合図）が出る。触れたら暗転の中で最初の相手を用意し（前のステージの相手は捨てる）、次のステージ（無ければタイトル）へ。数も文字も出さない
  const SR = { el: null, ring: null, t: 0, st: 'off' };
  const SG = R.stages && R.stages.current ? R.stages : null;
  if (SG) {
    const res1 = R.ui.result;
    R.ui.result = (d, cb) => {
      if (!d || !d.win) return res1(d, cb);
      if (SR.el) SR.el.remove();
      const ui = document.getElementById('ui'), el = document.createElement('div'); el.className = 'res stclear';
      el.style.cssText = 'position:absolute;inset:0;opacity:0;cursor:pointer;display:block;background:radial-gradient(ellipse 95% 72% at 50% 60%,rgba(255,226,170,.34),rgba(255,170,120,.14) 46%,rgba(24,17,46,.30) 100%)';
      const ring = document.createElement('div'); ring.style.cssText = 'position:absolute;left:50%;bottom:calc(max(34px,env(safe-area-inset-bottom)) + 96px);width:44px;height:44px;margin-left:-22px;box-sizing:border-box;border:1.6px solid rgba(255,248,238,.85);border-radius:50%;box-shadow:0 0 10px rgba(24,17,46,.6);opacity:0;animation:stRing 2.2s ease-in-out infinite';
      el.appendChild(ring); ui.appendChild(el); SR.el = el; SR.ring = ring; SR.t = 0; SR.st = 'show'; SR.hold = 1.6; SR.unl = d.unlock || null; SR.unlDone = false;
      // 技の解放（docs/78 §34、docs/86 §3.4）：光と輪だけ（文字なし）。画面の中ほどに、技の形の印が灯り、輪が三度広がる。回り斬り＝回る弧（金）、風乗り＝巻く風の三本（氷）。触れるまでの間を 3.4 秒に延ばす
      if (d.unlock) { SR.hold = 3.4; const k = d.unlock, col = k === 'mawari' ? '255,214,150' : k === 'kazenori' ? '200,236,255' : '255,240,224', mark = k !== 'mawari' && k !== 'kazenori' ? '' : k === 'mawari'
          ? '<path d="M67.3 25.0A30 30 0 1 0 74.0 63.0"/><path d="M74.0 76.0L74.0 63.0L62.7 69.5"/>' : '<path d="M14 40h46a10 10 0 1 0-10-10"/><path d="M14 58h62a10 10 0 1 1-10 10"/><path d="M30 76h28"/>';
        const u = document.createElement('div'); u.style.cssText = 'position:absolute;left:50%;top:54%;width:0;height:0;pointer-events:none';
        u.innerHTML = '<i class="ub"></i><i class="ur"></i><i class="ur" style="animation-delay:1.5s"></i><i class="ur" style="animation-delay:1.9s"></i>' + `<svg class="um" width="96" height="96" viewBox="0 0 96 96" fill="none" stroke="rgb(${col})" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${mark}</svg>`;
        u.style.setProperty('--uc', col); el.appendChild(u);
        if (!document.getElementById('stUnlCss')) { const st = document.createElement('style'); st.id = 'stUnlCss'; st.textContent = '.stclear .ub{position:absolute;left:-150px;top:-150px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,rgba(24,17,46,.5) 0,rgba(var(--uc),.32) 34%,rgba(var(--uc),0) 70%);opacity:0;animation:stUB 2.6s ease-out 1.1s both}.stclear .ur{position:absolute;left:-40px;top:-40px;width:80px;height:80px;box-sizing:border-box;border:2px solid rgba(var(--uc),.95);border-radius:50%;opacity:0;animation:stUR 2.2s ease-out 1.1s both}.stclear .um{position:absolute;left:-60px;top:-60px;width:120px;height:120px;opacity:0;filter:drop-shadow(0 0 8px rgba(var(--uc),.8));animation:stUM 1.6s ease-out 1.3s both}@keyframes stUB{0%{opacity:0;transform:scale(.3)}30%{opacity:1}100%{opacity:.55;transform:scale(1.3)}}@keyframes stUR{0%{opacity:.95;transform:scale(.3)}100%{opacity:0;transform:scale(4.2)}}@keyframes stUM{0%{opacity:0;transform:scale(.7)}40%{opacity:1;transform:scale(1.08)}100%{opacity:.95;transform:scale(1)}}'; document.head.appendChild(st); } }
      if (!document.getElementById('stRingCss')) { const st = document.createElement('style'); st.id = 'stRingCss'; st.textContent = '@keyframes stRing{0%,100%{transform:scale(1);filter:brightness(.8)}50%{transform:scale(1.12);filter:brightness(1.1)}}'; document.head.appendChild(st); }
      el._go = () => { if (SR.st !== 'show' || SR.t < SR.hold) return false; SR.st = 'out'; if (cb.onNext && R.skFlow && R.skFlow.next && R.skFlow.next(d)) return true; if (cb.onNext && TR_FAST && R.s5 && R.s5.endNext && R.s5.endNext()) { cb.onNext(); return true; }   /* 次が終幕（最後のステージ）：暗転の板と最初の組の相手の組み立て（終幕では使わない。headless で 2.5 ゲーム秒）を挟まずに終幕へ（TR、docs/156 §17） */   /* 体験の層（sk_flow.js の flowcut）：読み直す先へ、暗転と用意を挟まずに溶かす */ if (cb.onNext && !R.seamOn) { cb.onNext(); return true; }   /* 暗転（既定、docs/178）：次のステージは読み直す（殻は入れ替える）＝この景の最初の相手は作らない。すぐ幕を下ろす */ wipeStart(() => prepare(0), () => { if (SR.el === el) { el.remove(); SR.el = null; } SR.st = 'off'; cb.onNext ? cb.onNext() : cb.onRetry && cb.onRetry(); }); return true; };
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); el._go(); });
    };
    R.bus.on('title', () => { if (SR.el) { SR.el.remove(); SR.el = null; } SR.st = 'off'; });
    // 継ぎ目なく（P2、docs/128）：負けた瞬間から、戻り先の人物を後ろで作り（描かない）、絵を GPU へ送っておく（記録の一枚を読む間）。「もう一度」では暗転の板を挟まず、用意ができ次第そのまま走りへ（?seam=0 で前の暗転）
    const PRE = { n: -1, p: null }; L.PRE = PRE;   // 検査の道具が見る（docs/156 §5）
    // 「続き」（RL、負けたその戦いからすぐ続ける。fightStart の retry:true・restart:false）を選んだ時は、負けた時に作り始めた戻り先の人物は使わない：まだ使われていない物は GPU から外して手放す
    R.bus.on('duel:start', (d) => { if (!d || !d.retry || d.restart || PRE.n < 0) return; const n = PRE.n; PRE.n = -1; PRE.p = null;
      Promise.resolve().then(() => { for (const k of setKeys(n)) { const e = ready[k]; if (!e || e === enemy || e === hero || Object.values(enemies).includes(e)) continue; e.root.visible = false; freeGpu(e); if (e.root.parent) e.root.parent.remove(e.root); delete ready[k]; } }); });
    const onDefeat = () => { if (PRE.n >= 0) return;   /* 暗転の既定でも先に作る（もう一度の待ちを短くする、演出のためではない。docs/156 §5） */ const S = R.combat.sim(), n = S && S.restartTarget ? S.restartTarget() : -1; if (!(n >= 0 && ROUNDS[n])) return; PRE.n = n;
      PRE.p = Promise.all(setKeys(n).map((k) => (enemies[k] && !enemies[k].disposed ? enemies[k] : buildEnemy(k)))).then((es) => { if (TR_PRELOOK) preLooks(n); return Promise.all(es.map((e) => (e && !e._warm && e !== enemy ? warmEnemy(e) : null))); }).catch((er) => console.error('[slice] 戻り先の用意に失敗', er)); };   // 戻り先の戦いの見た目（合羽の絵、何コマかに分けて描く）も負けた時に描き始める（TR、docs/156 §5）
    R.bus.on('defeat', onDefeat); R.bus.on('k', (ev) => { if (ev && ev.type === 'defeat' && TR_PRELOOK) onDefeat(); });   // TR（docs/156 §5）：combat.js は負けを 'k'（type: 'defeat'）でしか出さない＝'defeat' だけを聞いていた先作り（docs/128 §2 の 3）は動いていなかった。押してから作り（38 コマ＝遊びの 1.9 秒）待っていた。?trfast=0 で前
    R.stages.prepare = (n, done) => { if (!R.seamOn) return wipeStart(() => Promise.resolve(PRE.n === n && PRE.p).then(() => prepare(n)).then(() => { PRE.n = -1; PRE.p = null; }), done);   /* 暗転（既定）：負けた時に作り始めた戻り先を待ってから（二重に作らない） */
      const t0 = R.time.real; Promise.resolve(PRE.n === n && PRE.p).then(() => prepare(n)).catch((e) => console.error('[slice] 次の戦いの用意に失敗', e)).then(() => { L.wipeLog.push({ seam: true, n, wait: +(R.time.real - t0).toFixed(2) }); PRE.n = -1; PRE.p = null; XF.want = { dur: 0.25, fn: () => { clearFx(); if (done) done(); } }; }); };   // 負けてステージの最初のセットへ戻る時（combat.js の retry）：暗転の中で戻り先の人物を用意する
    R.stages.advance = (d) => { let n = SG.after ? (SG.after(d && d.stage || SG.n) || SG.max + 1) : (d && d.stage || SG.n) + 1; while (n <= SG.max && !R.stages.defs[n]) n++;   // 次＝遊ぶ順の表（docs/137 §5.0）。定義の無い番号は飛ばす
      if (!SG.ring && R.home && R.home.leaveTo && (!R.seamOn || (R.home.inShell && R.home.inShell()))) { R.home.leaveTo(location.pathname + (R.stages.defs[n] ? '?stage=' + n : '')); return; }   // 殻の中（P2、docs/128 §9）：読み直さず、殻が iframe を入れ替える
      if (SG.ring) { R.combat.toTitle(); return; }   // 環を最後まで通したら（30 層）タイトルへ
      try { location.replace(location.pathname + (R.stages.defs[n] ? '?stage=' + n : '')); }   /* replace：ステージの移りで履歴を積まない（Safari の左端の戻るで前のステージへ戻らない。docs/78 §47） */ catch (e) { R.combat.toTitle(); } };   // 次のステージ（世界が違うので読み直す）／最後のステージの後は、何も指定せず読み直す（保存の「次」＝全部クリア済みなら 1。終幕の世界に居座らない。docs/78 §38）
  }
  const srTick = (rdt) => { if (SR.st === 'off' || !SR.el) return; SR.t += rdt;
    if (SR.unl && !SR.unlDone && SR.t > 1.3) { SR.unlDone = true; if (R.audio && R.audio.sfx) try { R.audio.sfx(SR.unl === 'mawari' ? 'mawari' : SR.unl === 'kazenori' ? 'kaze' : 'koiguchi', { gain: 1.4 }); } catch (e) { /* 無音でも遊べる */ } }   // 解放の音
    SR.el.style.opacity = Math.min(1, Math.max(0, (SR.t - 0.9) / 2.2)).toFixed(3); SR.ring.style.opacity = SR.t > (SR.hold + 1.4) ? Math.min(1, (SR.t - SR.hold - 1.4) / 0.8).toFixed(3) : '0'; };
  // 2戦目の相手の見本を、1戦目の間に後ろで取っておく（IndexedDB に置く＝次は外へ行かない）。作り替えは暗転の中
  setTimeout(() => { vrmBuf('A'); vrmBuf('C'); }, 1500);
  // VRM の元データ（約 15MB ×3）は、IndexedDB に置けたものは手放す（次に要る時は置いた写しから読む）。置けなかった（プライベートモード等）ものだけ持ち続ける
  if (LEAN) for (const t of [3000, 8000, 20000]) setTimeout(() => { for (const k of ['A', 'B', 'C']) { const i = L.loadInfo[k]; if (vrmP[k] && i && (i.cached || i.stored)) { delete vrmP[k]; L.loadInfo.vrmFreed = (L.loadInfo.vrmFreed || '') + k; } } }, t);

  // ── 大きさ ──
  let dprMax = Q.has('dpr') ? +Q.get('dpr') : QS.dpr;
  const resize = () => { const vw = innerWidth, vh = innerHeight, bw = vw / vh > 0.62 ? Math.round(vh * 9 / 19.5) : vw; document.documentElement.style.setProperty('--gw', bw + 'px');   // 横長の窓（机の上の確認）では 9:19.5 の縦の枠を中央に
    const dpr = Math.min(window.devicePixelRatio || 1, dprMax), w = Math.round(bw * dpr), h = Math.round(vh * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.resize(w, h); camera.aspect = w / h; camera.setViewOffset(w, h, 0, Math.round(cam.shift * h), w, h); camera.updateProjectionMatrix(); L.css = [bw, vh]; world.meshes.wire.material.uniforms.uRes.value.set(w, h); fx.setRes(w, h, dpr); if (amb) amb.setRes(w, h); L.size = [w, h]; if (night && THEME.night) night.resize(w, h); };
  resize(); addEventListener('resize', resize);
  // ── 画質の段を当てる（uniform・描画先・画素比・街を描く距離）──
  let QC = null; const CITY = { farCull: 300, lod: 110 };
  const applyQ = (lv) => {
    const q = qOf(lv); QC = q; L.Q = q;
    U.uCloudLite.value = q.cloudLite; U.uDetailNear.value = q.detailNear; U.uShadowN.value = q.shadowN; U.uTexLite.value = q.level >= 6 ? 1 : 0;   // 質感の式：低画質（level 6〜）は軽い版（docs/78 §46）
    if (q.cloudBaked && !U.uSkyTex3.value) { const t0 = performance.now(); L.highClouds = LOADQ.texDrop ? bakeHighClouds(renderer, 2048, 512) : bakeHighClouds(renderer);   /* 低い段は半分の幅（16MB → 4MB） */ L.highClouds.ms = Math.round(performance.now() - t0); }
    U.uCloudBaked.value = q.cloudBaked && U.uSkyTex3.value ? 1 : 0;
    if (!Q.has('msaa')) post.setMsaa(q.msaa);
    if (!Q.has('dpr') && dprMax !== q.dpr) { dprMax = q.dpr; resize(); }
    CITY.farCull = Q.has('far') ? +Q.get('far') : q.farCull; CITY.lod = Q.has('lod') ? +Q.get('lod') : q.lod;   // ?far=・?lod= は比べる用
  };
  applyQ(QS.level);
  L.setQ = (lv) => applyQ(typeof lv === 'string' ? PRESET[lv] : lv);
  // 街の塊：後ろ（カメラより 30m 以上後ろ）と遠く（farCull より先）は描かない、lod より先は簡略版（細かい三角形を除いた索引）
  const NOLOD = flag('nolod', false);   // 比較用：塊を全部、元の細かさで描く（後ろ・遠く・簡略版の手を切る）
  const cityLod = () => {
    if (NOLOD) { for (const m of cmesh) { m.visible = !m.userData.tsOff && (m.userData.key !== 'neon' || THEME.night); m.geometry = m.userData.ch.near; } return; }
    const cz = camera.position.z, far = THEME.night ? Math.min(CITY.farCull, 170) : CITY.farCull, lod = THEME.night ? Math.min(CITY.lod, 70) : CITY.lod;   // 夜は霧雨が濃い（170m 先は霧 5〜6 割）：描く距離と簡略版の距離を縮めて、映り込みと雨の分の三角形を空ける
    camera.getWorldDirection(tmp); const wz = tmp.z, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };   // wz：−1＝前（流れの先）を見ている、+1＝後ろ
    const farA = far + (45 - far) * sm(-0.2, 0.7, wz), farB = 30 + (150 - 30) * sm(-0.7, 0.2, wz);   // slice2：回り込んで横・後ろを向いたら、後ろの街を描き、前を詰める（三角形の総量を保つ）
    for (const m of cmesh) { const ch = m.userData.ch, oz = m.parent.position.z, ahead = cz - (ch.zHi + oz), behind = (ch.zLo + oz) - cz;
      if (m.userData.tsOff) { m.visible = false; continue; }   // ?tworld=1：違う部品の重ね（docs/160）
      if (m.userData.key === 'neon' && !THEME.night) { m.visible = false; continue; }   // ネオンの袖看板は夜だけ
      if (behind > farB || ahead > farA) { m.visible = false; continue; }
      const g = Math.max(ahead, behind) > lod ? ch.far : ch.near; if (!g) { m.visible = false; continue; } m.visible = true; m.geometry = g; }
    budget(cz);
  };
  // 描く量の上限（描画 145・三角形 130k、docs/01 2026-12-07 の 3・4。目安は描画 135・三角形 120k＝後から手応え・武器を足す余地として、全コマ 140・125k 以下を守る。囲みの第5回、docs/78 §66）：前のコマの全体から街の塊の分を引いた「街の外」（人物・効果・映り込み・後処理）に、今のコマの街の塊を足した見積りが
  //   BUDGET を越える時だけ、前の遠い塊（BUDGET.near＝35m より先）から描かない。霧の中の遠い塊から順に落とす（S4 の夜は塊が 60m の内に収まるので、60m では何も落ちなかった）。人物の数（囲み）で上がった分を街の遠くで払う。
  //   数は L.cityBudget（落とした塊の数・m）。?nobudget で切る（比べる用）
  const B5OFF = Q.get('b5') === '0', BUDGET = { calls: B5OFF ? 139 : 135, tris: B5OFF ? 124000 : 120000, near: 35, nearMob: 25, on: !Q.has('nobudget') }, CB = { calls: 0, tris: 0, cut: 0, cutMax: 0, lim: 999, mir: 999, mirMin: 999 }; L.cityBudget = CB;
  const triOf = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const FR = new THREE.Frustum(), FRM = new THREE.Matrix4();
  const budget = (cz) => { let calls = 0, tris = 0; const vis = []; camera.updateMatrixWorld(); FRM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); FR.setFromProjectionMatrix(FRM);
    for (const m of cmesh) if (m.visible && FR.intersectsObject(m)) { calls++;   /* 画の外の塊は本描きで描かれない（数えると、落とした分を多く見積もって落とし足りない） */ tris += triOf(m.geometry); const ch = m.userData.ch; vis.push([Math.max(cz - (ch.zHi + m.parent.position.z), (ch.zLo + m.parent.position.z) - cz), m]); }   // 前でも後ろでも遠い順（決めの画は後ろを向く）
    // 人物の出入り（囲みの登場で 3 人が一度に出る・倒れた体が残る）は前のコマの数に載っていない：今のコマの人物の見積り（本体 28 描画・21k、代役 4 描画・4.3k）と前のコマの差を足して、同じコマのうちに払う
    // 倒れた体（L.corpse と、まだ転がり去っていない前の倒れた体。番でも主人公でも立っている待ち手でもない、見えている人物）：迎え・構えの間は簡略版（LOD）で、輪郭の線と目・眉（体 1 つで 11 描画・5〜6k）を描かない。遠く横たわっていて細部は読めない。
    //   束ねた代役で描くと、横たわった袴が黒い布の塊に見えたので使わない（?duel=3 の通しの前へ出る迎えで 149・138.4k。S4 で前の 2 人の倒れた体が残る迎えで 131.1k。囲みの第5回、docs/78 §66）
    CB.hid = []; { const Sa = R.combat && R.combat.sim && R.combat.sim(), arr = !!(BUDGET.on && !B5OFF && Sa && (Sa.mode === 'arrive' || Sa.mode === 'intro')), dead = new Set();
      for (const c of new Set([L.corpse, ...Object.values(enemies)])) if (c && !c.disposed && c !== R.enemy && c !== enemy && c !== hero && !c.standOn && c.root.visible) dead.add(c);
      for (const c of new Set([hero, enemy, L.corpse, ...Object.values(enemies)])) if (c && !c.disposed) { const ff = arr && dead.has(c); if (!!c.forceFar !== ff) c.forceFar = ff; if (c.lite && !!c._liteD !== ff) { c._liteD = ff; c.lite(ff); } }
      if (arr) for (const c of dead) c.root.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || !o.visible) return; const mn = (o.material && !Array.isArray(o.material) && o.material.name) || ''; if ((mn.endsWith('_line') && !mn.startsWith('board')) || /EyeWhite|EyeIris|FaceEyeline|FaceBrow/.test(mn)) { o.visible = false; CB.hid.push(o); } }); }
    let pc = 0, pt = 0; for (const c of new Set([hero, enemy, L.corpse, ...Object.values(enemies)])) if (c && !c.disposed && c.root.visible) { if (c.standOn) { pc += 4; pt += 4300; } else { pc += 28; pt += 21000; } }
    { const sp = L.present && L.present.waiterShadow; if (sp) for (const m of sp.pool) if (m && m.visible) { pc += 1; pt += 2; } }   // 待ち手の影（1 人 1 描画、docs/78 §64）
    { const fg = fx && fx.group; if (fg) for (const m of fg.children) if (m.visible && (m.isMesh || m.isPoints || m.isLine)) pc += 1; }   // 効果（fx.js）の網も同じコマのうちに払う：強い瞬間（崩し切り・一拍）は 1 コマで弧・光・軌跡が 4〜6 描画まとめて出る＝前のコマの数に載っておらず上限を越えた（S4 の囲みで 156、docs/118）。fx は present の後・街の前に更新済み
    const prev = L.info, D = CB.D, dPc = D ? pc - D.pc : 0, dPt = D ? pt - D.pt : 0; CB.pc = pc; CB.pt = pt;   // 差は「前に描いたコマ」（L.info を取ったコマ）と比べる（描かない刻みが挟まっても数え落とさない）
    const outC = prev && D ? prev.calls - D.calls + dPc : 0, outT = prev && D ? prev.tris - D.tris + dPt : 0, now = (R.time && R.time.real) || performance.now() / 1000, dt = Math.max(0, Math.min(0.1, now - (CB.t || now))); CB.t = now; CB.cut = 0;
    if (!BUDGET.on) { CB.calls = calls; CB.tris = tris; return; }
    // 雨の夜の映り込み（night.pre）も街の塊を描く（S4 の一対一で描画 18〜21・三角形 24〜26k＝上限越えの元。tools/budget_probe.js）：前のコマが上限の際なら、映す街の先を 1 コマに 6m（大きく越える時は 15m）詰め（最短 25m。詰め始めは MIRF＝65m から）、余裕があれば 1 秒に 20m 戻す
    { const pc = prev ? prev.calls + dPc : 0, pt = prev ? prev.tris + dPt : 0; if (pc > BUDGET.calls - 2 || pt > BUDGET.tris - 1500) CB.mir = Math.max(!B5OFF || (R.combat && R.combat.sim && R.combat.sim() && R.combat.sim().G) ? 14 : 25,   /* 一対一でも 14m まで（S4 の一対一のよろけで、街は 35m の内に収まり削れず、141 になった。囲みの第5回、docs/78 §66） */   /* 囲みの間は映り込みを 14m まで詰めてよい（S4 の 3 人の交代で、街の先が 25m の下限・映り込みも 25m の下限に着いて 131.8k。docs/78 §64） */ Math.min(CB.mir, MIRF) - (pc > BUDGET.calls + 2 || pt > BUDGET.tris + 4000 ? 15 : 6)); else if (pc < BUDGET.calls - 6 && pt < BUDGET.tris - 6000) CB.mir = Math.min(999, CB.mir + 20 * dt); CB.mirMin = Math.min(CB.mirMin, CB.mir); }
    CB.lim = Math.min(999, (CB.lim || 999) + 25 * dt);   // 戻す時はゆっくり（1 秒に 25m 先まで）＝塊が毎コマ出たり消えたりしない
    vis.sort((a, b) => b[0] - a[0]);
    const zanOn = !!(R.swords && R.swords.zanOn && R.swords.zanOn());   // 残心の寄り（swords.js の zanCam、docs/126 §12.9）の間：カメラが街の奥へ向きを変えるので、目安を 8k 下げ、50m より先は簡略版にする
    const Sg = R.combat && R.combat.sim && R.combat.sim(), nW = Sg && Sg.G && Sg.waiters ? Sg.waiters().length : 0, nearM = Sg && Sg.G ? BUDGET.nearMob : BUDGET.near, tT = BUDGET.tris - 4500 * nW - (nW >= 2 ? 1500 : 0) - (cam.cine && cam.cine.vista ? 3000 : 0) - (zanOn ? 8000 : 0);   // 囲みの間は街の先を 25m まで詰めてよい（docs/01 2026-12-07 の 3）。待ち手 1 人ごとに目安を 3.5k 下げる（群れの入りの数コマ、見積りが遅れて上限を越えた分の余白）
    { const fr = L.frames || 0; if (CB.fr !== fr) { CB.fr = fr; CB.nb = 0; } else CB.nb = (CB.nb || 0) + 1; }
    const stale = !B5OFF && (!prev || CB.nb > 1), mC = stale ? 8 : 0, mT = stale ? 6000 : 0;   // 前に描いたコマが古い（起動の最初のコマ・描かない刻みが 2 つ以上続いた後）は見積りが当てにならない：最初のコマは近くの下限まで落とし、古い時は 8 描画・6k 余らせる（?duel=3 の通しの起動の 1 コマで 148・133.7k、描く間を空けた撮りの崩れで 146。囲みの第5回、docs/78 §66）
    if (!B5OFF && !OFF.simfar && !L.noSimfar) { if (!prev || zanOn || outT + tris > tT - mT - 4000) CB.simT = now + 2; CB.sim = 0; if (now < (CB.simT || 0)) for (const [ah, m] of vis) { if (ah < 50) break; const ch = m.userData.ch; if (!m.visible || !ch.far || m.geometry === ch.far || m.userData.key === 'neon') continue; tris += triOf(ch.far) - triOf(m.geometry); m.geometry = ch.far; CB.sim++; } }   // 落とす前に、50m より先の塊を簡略版（細かい三角形を除いた索引）に替える＝描く回数は変えず、三角形だけ空ける。三角形が目安の 4k 手前を越えたら 2 秒は替えたまま（S2 の勝ちの見晴らしで 131.9k・seed 7 の毎 3 コマで 132.4k。昼の簡略版は 110m から＝見晴らす画で遠くの街を本体で描いていた。囲みの第5回、docs/78 §66）
    for (const [ah, m] of vis) { if (ah < nearM) break; const over = (!prev && !B5OFF) || (prev && (outC + calls > BUDGET.calls - mC || outT + tris > tT - mT)); if (ah <= CB.lim && !over) break; m.visible = false; calls--; tris -= triOf(m.geometry); CB.cut++; if (ah < CB.lim) CB.lim = ah; }
    if (!B5OFF) { const tC = BUDGET.calls - 5 - mC; if (!prev || outC + calls > tC) CB.thinT = now + 1.5; for (const [ah, m] of vis) { if (!(now < (CB.thinT || 0))) break; const k = m.userData.key; if (ah < 10 || !m.visible || (k !== 'wire' && k !== 'fol' && k !== 'sg')) continue; m.visible = false; calls--; tris -= triOf(m.geometry); CB.cut++; } }   // 街の先が下限（35m・25m）に着いても越える時は、近くの細い物（電線・木の葉・看板）を 10m より先から落とす。火花・刃の跡は一度に出て見積りが遅れる（S4 の一対一の崩れ・攻めで 141）ので、上限の 5 手前で落とし始め、1.5 秒は落としたままにする（毎コマ出たり消えたりしない。囲みの第5回、docs/78 §66）
    CB.calls = calls; CB.tris = tris; CB.cutMax = Math.max(CB.cutMax, CB.cut); CB.limMin = Math.min(CB.limMin || 999, CB.lim); };
  L.cityLod = cityLod; L.CITY = CITY;
  post.shotGrade = { expo: 1.15, ray: 1, flare: 1 };
  const S5LOOK = Q.get('s5look') !== '0' && !!(R.stages && R.stages.n === 5);
  const SUN0 = U.uSunCol.value.clone(), ESUN0 = ENV.sunCol.clone(), ERIM0 = ENV.rimCol.clone(), tmpC = new THREE.Color();   // 日が差す前の光（とどめの後にここから強める）

  // ── 毎コマ ──
  let travel = 0;
  const tmp = new THREE.Vector3();
  R.speedMul = 1; R.roadSeams = OFF.seam ? null : roadSeams;
  // 1 か所の例外で画が固まらないように（docs/102）：コマの中の持ち場ごとに受け止め、残りの持ち場と描画は続ける（旧：combat・present・fx のどれかが投げると、その後の全部＝描画も飛び、毎コマ投げれば画が凍った。
  //   入口の try/catch は最後の砦として残す）。持ち場ごとに最初の 3 回と 600 回ごとだけ記録し、数は L.subErr（持ち場別は L.subErrBy）・落ちる直前の記録（crumb の errs）へ
  const SUBE = L.subErrBy = {}; const SEC = L.secMs = PHUD ? {} : null;   /* ?perfhud（docs/127 §8）：持ち場ごとの時間を数える。既定は null＝数えない */
  const G = (k, f) => { const t0 = SEC ? performance.now() : 0; try { f(); } catch (e) { L.subErr = (L.subErr || 0) + 1; const c = SUBE[k] = (SUBE[k] || 0) + 1; if (c <= 3 || c % 600 === 0) { console.error('[slice] コマの「' + k + '」で例外（' + c + ' 回目）', e); if (L.crumbErr) L.crumbErr(k + ' ' + (e && e.message)); } } if (SEC) SEC[k] = (SEC[k] || 0) + performance.now() - t0; };
  L.tick = (rdt, draw = true) => {
    budgetFrame();
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    const stopF = clash.frame();   // 止めのコマ（clash.js）：判定の時計を進めない。街・火花・カメラの寄せは fx.held() で止まる
    // 間（docs/68 §3.3-2・T15、docs/76 §6-5）：強い瞬間の後、世界の流れ（街の速さ）を短く落としてから戻す。入力が来たら 0.2 秒で戻す
    FE.flowT += rdt; { const t = FE.flowT, h = FE.flowH, b = FE.flowB; const u = t < h ? 0 : Math.min(1, (t - h) / b); FE.flow = FE.flowK + (1 - FE.flowK) * u * u * (3 - 2 * u); }
    travel += rdt * R.cfg.speed * (R.speedMul || 1) * FE.flow * (R.state.paused ? 0 : 1) * (fx.held() ? 0 : 1) * (TRN ? TRN.flow.k : 1);   /* TRN：坂の速さと拍合わせ（docs/137 §2.5。高さの無いステージは掛けない）。弾きの止め（docs/100 §4、fx.js の HOLD）：0.05 秒は街の流れも止める＝画の全体が一瞬止まる。判定の時計（combat）は触らない */ ride.position.z = START - travel;   // 街は実時間で流れ続ける（二人だけのスローの間も。docs/77 §2.9）
    topRide(ride);   // docs/127 §8.14：既定は前と同じ（乗り物の下を全部作り直す）。測りの道具が差し込む口
    // 街の区間を先へ送る
    const cz = ride.position.z + hero.root.position.z;   // 主人公の世界の z（乗り物の座標の中を前後に動く）
    if (TRN) { if (TRN.wantReset) { TRN.wantReset = false; if (TSUJI) { /* ?tworld=1：戻り先の組を主人公の今の区間（6 割を過ぎていれば次の区間）に結び直し、そこから表を作り直す（負けの画面で止まっている間） */ const u = (Z0 - cz) / P, n = Math.floor(u) + (u % 1 > 0.6 ? 1 : 0); TS.base = n - (TRN.wantSet | 0); TS.bandBase = TS.base; TS.doRebuild(n - 1, 33, true); TRN.reset(cz); } else { const bd = TRN.bands[TRN.wantSet | 0] || TRN.bands[0]; TRN.reset(cz + ((bd && bd.a) || 0)); } } const v = R.cfg.speed * (R.speedMul || 1) * FE.flow * (R.state.paused ? 0 : 1) * (fx.held() ? 0 : 1) * TRN.flow.k; TRN.rideZ = ride.position.z; TRN.flow.cine = !!cam.cine;   /* 寄せの画の間は段を留める（docs/160 §9。迎えの画も留めると伸びが 60m になり、見下ろしは減らなかったので入れない） */ TRN.step(cz, v, rdt); TRN.flowStep(cz, rdt, R.state.phase); L.trn = TRN;
      if (TSUJI) { /* 帯の伸び：段の前で戦いが続く間、石段（P3 の重ね）も地形の段と同じだけ先へずらす（S6 の据え物の onAnchor と同じ考え） */ const X = TRN.stretch, cutZ = X.E > 0 && X.cut < 1e8 ? TRN.zs - X.cut : 1e9;
        for (const g of inst) { const off = TS_ST.zTop + g.position.z <= cutZ + 0.5 ? -X.E : 0; if (g.userData.t3off !== off) { g.userData.t3off = off; for (const m of g.children) if (m.userData.ts === 't3') m.position.z = off; } } } }   // 板の高さ（地面・宙・着地）と次のコマの流れの倍
    for (const g of inst) if (cz < Z0 + g.position.z - P - 165) { g.position.z = Math.min(...inst.map((x) => x.position.z)) - P; if (TSUJI) { tsOv(g, Math.round(-g.position.z / P)); tsSeaOn(); TS.moves++; TS.lastMoveAt = L.frameN || 0; } }   // 後ろを向いた画のために、通り過ぎた区間を 165m 残してから先へ送る
    boards.position.z = cz - 12;
    if (TRN) { boards.position.y = Math.min(0, 0.6 * ((TRN.hEnd ? TRN.hEnd() : TRN.hS(TRN.total)) - TRN.ref));   /* 下る先がある時だけ下げる（上りのステージで丘が空へ浮かない。ST7 の指摘） */ if (TRN.def.hideBoards) boards.visible = false; }   // 高低差（docs/137）：遠くの町の影絵を、残りの下りの高さに合わせて下げる（尾根では町が足の下に見える）
    if (world.follow) { const fz = Math.round((cz + 120) / world.follow) * world.follow; for (const k of ['road', 'gnd']) if (world.meshes[k]) world.meshes[k].position.z = fz; }
    else if (world.loop) { const S = world.loop, oz = Math.min(0, S * Math.ceil((cz + 210) / S)); for (const k of ['road', 'gnd']) if (world.meshes[k] && world.meshes[k].position.z !== oz) world.meshes[k].position.z = oz; }   // 高低差の無いステージ（docs/154 Q9）：道と地面の長い帯を、絵の刻みの倍数（world.loop≈1.6km）ずつ主人公について送る。前は 292 秒（z −3,200m）で道が尽きて空が見えた   // 高低差（docs/137）：路面と地面の短い帯を、絵の刻みで主人公について送る
    // 車輪と継ぎ目（docs/78 §24）：乗り手の世界の z・流速を音へ（R.roll）。板が継ぎ目を越えたコマで、板の小さな突き上げ（chars.js の boardVibe）を起こす＝絵と音と板が同じ継ぎ目で揃う
    { const hx = hero.root.position.x, air = (hero.ext.jy || 0) > 0.03 || !!hero.ext.flip; R.roll = { z: cz, x: hx, v: R.cfg.speed * (R.speedMul || 1) * FE.flow * (R.state.paused ? 0 : 1), air };
      if (L.rollZ !== undefined && !air) for (const sm of roadSeams(cz, L.rollZ)) if (sm.z < L.rollZ && sm.z >= cz && hx >= sm.x0 && hx <= sm.x1) hero.seamHit = true; L.rollZ = cz; }
    G('combat', () => R.combat.update(stopF ? 0 : dt, stopF ? 0 : rdt));
    if (R.combat.debug().mode === 'off' && !hero._t) { /* タイトル：主人公だけ走る（combat が update する） */ }
    // 手応えの量
    FE.kickT += rdt; FE.whiteT += rdt; FE.shadeT += rdt; FE.tintT += rdt; FE.satT += rdt;
    const pc = post.comp;
    pc.uKick.value = FE.kick * Math.max(0, 1 - FE.kickT / FE.kickD) ** 2;
    if (FE.whiteF > 0) { pc.uWhite.value = FE.white; FE.whiteF--; FE.whiteFrames++; } else pc.uWhite.value = Math.max(0, pc.uWhite.value - rdt / 0.025);   // 白飛びは描いたコマ数で数える（1〜2コマ）
    FE.quietL = FE.quietL === undefined ? FE.quiet : FE.quiet > FE.quietL ? FE.quiet : FE.quietL + (FE.quiet - FE.quietL) * (1 - Math.exp(-rdt / 0.35));   // とどめの静けさ：入りは一瞬、明けは 0.35 秒でなじむ（旧は勝った瞬間に 1 コマで戻った＝落車の画の途中で明るさが跳んだ。docs/78 §28）
    pc.uShade.value = Math.max(FE.shade * Math.max(0, 1 - FE.shadeT / FE.shadeD), FE.quietL * 0.14);
    pc.uTint.value = FE.tint * Math.max(0, 1 - FE.tintT / 0.35);
    const sat = FE.satT < FE.satD ? FE.satK : FE.satT < FE.satD + FE.satR ? FE.satK + (1 - FE.satK) * (FE.satT - FE.satD) / FE.satR : 1;
    U.uWorldSat.value = Math.min(sat, 1 - 0.4 * FE.quietL);
    FE.tierL += (FE.tier - FE.tierL) * (1 - Math.exp(-rdt * 0.8));   // 勢いの段＝光の状態（段が上がるほど日が差す。ゆっくりなじむ）
    FE.rayB = Math.min(FE.rayB, 0.9) * Math.exp(-rdt * 7); FE.flareB = Math.min(FE.flareB, 0.6) * Math.exp(-rdt * 9);   // 一拍で開いた光芒は 0.3 秒で 1 割へ閉じる（旧：約 1 秒かけて閉じた＝続けて弾くと開いたままだった。docs/78 §12）
    if (FE.whiteT > 0.12 && FE.whiteF <= 0 && pc.uWhite.value > 0) pc.uWhite.value = 0;   // 安全弁：白飛びは 0.12 秒を超えて残さない
    if (FE.sunOut) { FE.sunOut = Math.max(0, FE.sunOut - rdt / 3); FE.sun = Math.min(FE.sun, FE.sunOut * FE.sunOut * (3 - 2 * FE.sunOut)); if (!FE.sunOut) { FE.sunT = 0; FE.sun = 0; } }   // 地続きの登場：日差しを 3 秒で戻す
    else if (FE.sunT > 0) { FE.sunT += rdt; FE.sun = Math.min(1, FE.sunT / 2.4); FE.sun = FE.sun * FE.sun * (3 - 2 * FE.sun); }   // とどめの後：2.4 秒かけて日が差す
    // 光の状態（段・とどめの後の日差し）は「眩しさ」ではなく「色と向き」で見せる：露出・光芒・フレアの足しは小さく（旧：段ごとに露出 +3.5%・光芒 +22%、日差しで露出 +10%・光芒 +70%・フレア +0.7＝段 3 と日差しで露出 +31%、空の白飛び 20%。docs/78 §12）
    { const fk = flashK(), tl = OFF.tier ? 0 : Math.min(4, FE.tierL), sn = OFF.sun ? 0 : FE.sun;
      post.shotGrade.expo = 1.15 * (1 + 0.008 * tl) * (1 + 0.03 * sn); post.shotGrade.ray = (1 + 0.05 * tl) * (1 + 0.25 * sn * fk) + FE.rayB * fk; post.shotGrade.flare = 1 + FE.flareB * fk + 0.2 * sn * fk;
      fx.gain = fk >= 1 ? 1 : fk > 0 ? 0.6 : 0.35; post.cap.k = (fk >= 1 ? 1 : fk > 0 ? 0.7 : 0.5) * (Q.has('capk') ? +Q.get('capk') : 1); post.dt = rdt; }
    if (!THEME.night) {
      // 宵（2戦目）：戦いの時間とともに夕方の終わり → 宵へ（太陽が沈み、陰は藍へ、窓と街灯の灯りが勝つ）。とどめの「日が差す」は宵では弱い名残の光
      if (EVE.on) { if (R.combat.debug().mode === 'fight') EVE.t += dt; const u = Math.min(1, EVE.t / EVE.dur); EVE.v = EVE.from + (EVE.to - EVE.from) * u * u * (3 - 2 * u); } else EVE.v = 0;
      const e = EVE.v; U.uEve.value = e;
      U.uSunCol.value.copy(BASEU.sun).multiplyScalar((1 - 0.78 * e) * (1 + 0.22 * FE.sun * (1 - 0.6 * e))); U.uSunCol.value.g *= 1 - 0.25 * e; U.uSunCol.value.b *= 1 - 0.3 * e;
      U.uSkyCol.value.copy(BASEU.sky).lerp(tmpC.setRGB(0.035, 0.05, 0.19), e); U.uWarmCol.value.copy(BASEU.warm).multiplyScalar(1 - 0.55 * e); U.uGndCol.value.copy(BASEU.gnd).multiplyScalar(1 - 0.35 * e);
      U.uEmis.value = BASEU.emis * (1 + 0.55 * e); U.uFogDen.value = BASEU.fog * (1 + 0.25 * e);
      if (e > 0 || EVE.was) { fitEnv(U); ESUN0.copy(ENV.sunCol); ERIM0.copy(ENV.rimCol); } EVE.was = e > 0;
      ENV.sunCol.copy(ESUN0).multiplyScalar(1 + 0.18 * FE.sun); ENV.rimCol.copy(ERIM0).multiplyScalar(1 + 0.35 * FE.sun);
      // S5 の夜の読みやすさ（統括 2026-12-22、docs/127 §8.38。?s5look=0 で前）：宵 0.86 と嵐の暗い空で、人物の陰の色が 0.05 まで沈み、路面に溶けていた（画の明暗の散らばり 14、他のステージは 21〜51）。
      //   雨の夜（fitEnvNight）と同じ考えで、人物だけに夜の光を持たせる：鍵は灯台の白、陰は藍、縁は冷たい白。空と海の暗さは変えない。朝になるほど 0 へ
      const s5k = S5LOOK ? Math.min(1, e / 0.8) * Math.min(1, Math.max(0, U.uS5.value.x)) : 0;
      if (s5k > 0) { const T = tmpC, m = (c, r, g, b) => c.lerp(T.setRGB(r, g, b), s5k); m(ENV.sunCol, 0.86, 1.0, 1.2); m(ENV.rimCol, 1.35, 1.6, 1.85); m(ENV.shadeCol, 0.20, 0.215, 0.36); m(ENV.deepCol, 0.10, 0.105, 0.20); m(ENV.bounceCol, 0.40, 0.30, 0.32); }
      if (TRN && TRN.light) TRN.light(ENV, rdt);   // 高低差のステージ：人物も山の影に入る（docs/137 §3.4）
      post.shotGrade.ray *= 1 - 0.75 * e; post.shotGrade.flare *= 1 - 0.7 * e; post.shotGrade.expo *= (1 + 0.12 * e) * (1 + 0.10 * s5k);
      if (TSUJI && L.tsLook) L.tsLook(cz);   // ?tworld=1（docs/160 §10）：区間の部品で光・後処理・空を寄せる
    }
    U.uTime.value = R.time.real;
    G('present', () => present.update(rdt));
    if (L.rv) L.rv.update(rdt);   // 命 ＋1 の起き上がりの画（RV、docs/149）：沈み・触れる合図・起きる画。post の値に重ねるので present の後
    G('fx', () => fx.update(rdt, { hero, enemy: enemy.root.visible ? enemy : null, st: R.state, scale: R.time.scale, road: R.cfg.speed * (R.speedMul || 1) * FE.flow * (R.state.paused ? 0 : 1), sim: R.combat.sim() }));
    G('amb', () => { if (amb) { amb.group.position.z = hero.root.position.z; amb.update(rdt); } });
    G('city', cityLod); G('ro', () => roTick(rdt));
    G('ui', () => R.ui.update(rdt));
    G('wipe', () => wipeTick(rdt)); G('step', () => stepTick(rdt)); G('vis', visTick); G('sr', () => srTick(rdt)); G('hold', holdTick); G('seam', seamTick); G('xf', () => xfTick(rdt)); G('xfb', xfBeforeDraw); G('ramp', () => rampTick(rdt));
    if (draw) G('draw', () => { renderer.info.reset(); if (PERF1) for (const x of [...Object.values(enemies), ...Object.values(ready)]) if (x && x.root) x.root.matrixWorldAutoUpdate = x.root.visible || x === enemy;   /* 隠れた先作りの相手は、場面の行列の更新から外す（見える時・今の相手は戻す。直に呼ぶ updateMatrixWorld は効く。docs/127 §5.5） */ if (THEME.night && night && !L.noMirror) night.pre(scene, camera); post.render(scene, camera); L.frames++; if (L.cityBudget) { const B = L.cityBudget; B.D = { calls: B.calls, tris: B.tris, pc: B.pc || 0, pt: B.pt || 0 }; } L.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; xfAfterDraw(); });
    if (draw && R.afterDraw) try { R.afterDraw(renderer.domElement); } catch (e) { /* 辻風の巻き戻しの絵（js/end.js）。写せなくても遊べる */ }
    else if (post.skip) post.skip();   // 描かないコマ：一閃の切れ目のコマ数を進める（post.js）
    { const B = L.cityBudget; if (B && B.hid && B.hid.length) { for (const m of B.hid) m.visible = true; B.hid = []; } }   // 描いたら、迎えの間に隠した倒れた体の細部を戻す（隠すのは描く間だけ。人物の LOD の切り替えを邪魔しない）
  };
  L.travel = () => travel;
  L.shiftTravel = (dz) => { travel += dz; };   // 終幕（stage5.js）：画を切る瞬間に、街の流れを先へ送る（鳥居を画から外す。切り替えのコマなので見えない）
  L.clearFx = clearFx; L.OFF = OFF; L.FE = FE; L.post = post; L.fx = fx; L.cam = cam; L.amb = amb; L.hero = hero; L.enemy = enemy; L.ride = ride; L.inst = inst; L.world = world; L.renderer = renderer; L.camera = camera; L.scene = scene; L.THREE = THREE;
  const uniqMB = () => { const set = new Set(); for (const c of new Set([enemy, L.corpse, ...Object.values(enemies)])) { if (!c || c === hero || c.disposed || c._gpuFreed || c._warm === false) continue; c.root.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k of ['map', 'shadeMultiplyTexture', 'emissiveMap', 'matcapTexture', 'normalMap']) if (m[k] && m[k].isTexture) set.add(m[k]); }); } let b = 0; for (const t of set) b += (t.userData && t.userData.bytes) || 0; return +(b / 1048576).toFixed(1); };
  L.mem = () => ({ theme: THEME.name, worldTexMB: +(world.stat.texBytes / 1048576).toFixed(1), skyMB: +((skyStat.bytes + (L.highClouds ? L.highClouds.bytes : 0)) / 1048576).toFixed(1), shadowMB: THEME.night ? 0 : +(SM * SM * 2 / 1048576).toFixed(1), rtMB: +((post.bytes + (THEME.night && night ? night.reflBytes : 0)) / 1048576).toFixed(1), heroAtlasMB: hero.stats().atlasMB, enemyAtlasMB: enemy._gpuFreed || enemy._warm === false ? 0 : enemy.stats().atlasMB,   /* 次の相手は絵を GPU へ送るまで（held の間）は数えない（docs/78 §28） */ corpseAtlasMB: [...new Set([L.corpse, ...Object.values(enemies)])].filter((c) => c && c !== enemy && c !== hero && !c.disposed && !c._gpuFreed && (c._warm || c === L.corpse)).reduce((a, c) => a + c.stats().atlasMB, 0),   /* GPU に載っている相手のアトラス：今の相手＋（地続きの間だけ）倒れた前の相手・先に送った次の相手 */ enemiesHeld: Object.values(enemies).filter((e) => e && !e.disposed).length, enemyUniqueMB: uniqMB(),   /* 囲み：相手の絵を重ねずに数えた GPU の大きさ（同じ見本の絵は共有） */ thMapMB: 0.5, hero: hero.stats(), enemy: enemy.stats(), period: +P.toFixed(1), baked: !!world.stat.baked, q: QC && QC.name });
  // 隠れ率（docs/69 §6.2-6：人物を覆う効果は人物の画素の 10% 以下）：人物だけを白で描いた面と、効果だけを描いた面を小さな描画先に描き、人物の画素のうち効果の明るさが閾値を超える割合
  const occRT = new THREE.WebGLRenderTarget(270, 480, { type: THREE.HalfFloatType, depthBuffer: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  L.occ = (thr = 0.12) => {
    const vis = []; scene.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) vis.push([o, o.visible]); });
    const isChar = (o) => { let p = o; while (p) { if (p === hero.root || p === enemy.root || (hero.cloth && p === hero.cloth.group) || hero.streamers.some((x) => x.group === p)) return true; p = p.parent; } return false; };
    const isFx = (o) => { let p = o; while (p) { if (p === fx.group || (amb && p === amb.group)) return true; p = p.parent; } return false; };
    const read = () => { const b = new Uint16Array(270 * 480 * 4); renderer.readRenderTargetPixels(occRT, 0, 0, 270, 480, b); return b; };
    const h2f = THREE.DataUtils.fromHalfFloat;
    renderer.setClearColor(0x000000, 1);
    for (const [o] of vis) o.visible = isChar(o) && !o.userData.isLine && vis.find((x) => x[0] === o)[1];
    scene.overrideMaterial = white; renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; const A = read();
    for (const [o, v] of vis) o.visible = isFx(o) && v;
    const dome = scene.children.find((c) => c.isMesh && c.renderOrder === 10); if (dome) dome.visible = false;
    renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); const B = read();
    // 同じ効果を、人物の深さを先に書いてから描く（深さで人物の後ろにだけ描く効果＝背の光・人物の体を貫く線は、人物を覆わない。docs/75 §10.5 で足した測り方）
    for (const [o, v] of vis) o.visible = isChar(o) && !o.userData.isLine && v; scene.overrideMaterial = depthOnly; renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null;
    for (const [o, v] of vis) o.visible = isFx(o) && v; { const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = ac; } const B2 = read();
    // 翳りの板（乗算）が人物を沈める割合：白地に翳りの板だけを描き、人物の画素のうち 0.7 倍より暗くなった割合
    const isDark = (o) => o.material && o.material.blendDst === THREE.SrcColorFactor;
    // 翳りの板は遠平面の深さで深度テストするので、先に街と人物の深さだけを書く（色は書かない）
    for (const [o, v] of vis) o.visible = !isFx(o) && v; if (dome) dome.visible = false;
    renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(occRT); renderer.clear(); scene.overrideMaterial = depthOnly; renderer.render(scene, camera); scene.overrideMaterial = null;
    for (const [o, v] of vis) o.visible = isFx(o) && isDark(o) && v;
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = ac; const D = read(); renderer.setClearColor(0x000000, 1);
    for (const [o, v] of vis) o.visible = v; if (dome) dome.visible = true; renderer.setRenderTarget(null);
    let ch = 0, cov = 0, cov2 = 0, dk = 0; for (let i = 0; i < 270 * 480; i++) { if (h2f(A[i * 4]) > 0.5) { ch++; const l = 0.2126 * h2f(B[i * 4]) + 0.7152 * h2f(B[i * 4 + 1]) + 0.0722 * h2f(B[i * 4 + 2]); if (l > thr) cov++; if (0.2126 * h2f(B2[i * 4]) + 0.7152 * h2f(B2[i * 4 + 1]) + 0.0722 * h2f(B2[i * 4 + 2]) > thr) cov2++; const ld = 0.2126 * h2f(D[i * 4]) + 0.7152 * h2f(D[i * 4 + 1]) + 0.0722 * h2f(D[i * 4 + 2]); if (ld < 0.7) dk++; } }
    // 隠れ率が 0.07 を超えたコマだけ、効果を 1 種類ずつ描いて内訳を取る（docs/78 §28 の切り分け。どの効果が人物を覆ったか）
    let by = null; if (ch && cov2 / ch > 0.07 && fx.parts) { by = {}; const parts = Object.assign({}, fx.parts(), amb ? { 舞い物: amb.group } : {}); const inPart = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
      for (const [nm, g] of Object.entries(parts)) { if (!g) continue; for (const [o, v] of vis) o.visible = isChar(o) && !o.userData.isLine && v; renderer.setClearColor(0x000000, 1); scene.overrideMaterial = depthOnly; renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null;
        for (const [o, v] of vis) o.visible = isFx(o) && inPart(o, g) && v; const ac2 = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = ac2; const P = read(); let c = 0;
        for (let i = 0; i < 270 * 480; i++) if (h2f(A[i * 4]) > 0.5 && 0.2126 * h2f(P[i * 4]) + 0.7152 * h2f(P[i * 4 + 1]) + 0.0722 * h2f(P[i * 4 + 2]) > thr) c++; if (c) by[nm] = +(c / ch).toFixed(4); }
      for (const [o, v] of vis) o.visible = v; if (dome) dome.visible = true; renderer.setRenderTarget(null); }
    return { by, charPx: ch, covered: cov, ratio: ch ? +(cov / ch).toFixed(4) : 0, ratioD: ch ? +(cov2 / ch).toFixed(4) : 0, darkRatio: ch ? +(dk / ch).toFixed(4) : 0, white: +post.comp.uWhite.value.toFixed(2), tell: !!(R.state.tell), mode: R.combat.debug().mode, st: R.combat.sim() ? R.combat.sim().mode : '', pa: R.combat.sim() && R.combat.sim().pa ? R.combat.sim().pa.kind : '' };
  };
  // 塞ぎの測り（docs/01 2026-12-07 の 2）：街だけを、距離を出す検査の色（mat.js の uDbg：G＝距離/400）で小さな描画先に描き、主人公より手前（カメラから主人公までの 0.5 倍、最低 1m）の物が画面に占める割合。
  //   0.5 以上＝「画面の半分以上が手前の物で塞がれた」コマ。街の形は束ねてあるので物ごとには数えない（手前の物は大抵一つ＝提灯・軒・梁・看板）。人物・効果・空は描かない。
//   ?nocut（抜きを切る）と比べる。uDbg の色は抜きの後なので、抜いた所は数えない（抜いた後の画を測る）
  const blkRT = new THREE.WebGLRenderTarget(135, 240, { type: THREE.HalfFloatType, depthBuffer: true });
  L.block = () => {
    const vis = []; scene.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) vis.push([o, o.visible]); });
    const keep = (o) => { const m = o.material; return !!(m && !Array.isArray(m) && m.fragmentShader && m.fragmentShader.includes('cutWorld(vW)')); };   // 街の絵の材質（paintMat。電線・遠景の板・祭りの影絵は細い・遠いので数えない）
    const hp = hero.root.getWorldPosition(new THREE.Vector3()), cp = camera.getWorldPosition(new THREE.Vector3()), near = Math.max(1, 0.5 * hp.distanceTo(cp));
    for (const [o, v] of vis) o.visible = v && keep(o);
    const db = U.uDbg.value; U.uDbg.value = 1; renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(blkRT); renderer.clear(); renderer.render(scene, camera); U.uDbg.value = db;
    const b = new Uint16Array(135 * 240 * 4); renderer.readRenderTargetPixels(blkRT, 0, 0, 135, 240, b); renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 1);
    for (const [o, v] of vis) o.visible = v;
    const h2f = THREE.DataUtils.fromHalfFloat; let n = 0; for (let i = 0; i < 135 * 240; i++) if (h2f(b[i * 4 + 1]) * 400 < near) n++;
    return { frac: +(n / (135 * 240)).toFixed(3), near: +near.toFixed(2) };
  };
  // 入れる：?autostart ならすぐ始める。そうでなければタイトル
  const D0 = Q.has('duel') ? Math.max(1, Math.min(ROUNDS.length, +Q.get('duel') | 0)) - 1 : 0;   // 検証用：?duel=2|3 でその戦いから（用意＝相手と区画を先に整える）
  if (D0 > 0) { say('次の戦いを用意しています…'); await prepare(D0); }
  if (PRE0) await PRE0;   // §8.23：最初の相手の絵を描き終えてから始める（描き終えた絵は duel:start で描くのと画素まで同じ）
  if (D0 > 0) R.combat.gotoDuel(D0); else if (Q.has('autostart')) R.combat.start(1); else R.combat.toTitle();
  L.ready = true; L.loadInfo.readyAt = Math.round(performance.now()); L.crumbMark('ready');
  if (DEFER_E) { const ph = enemy0, t0 = performance.now(); let done = false;   // docs/121 A-17：最初の戦いの相手をタイトルの後に作る
    L.enemyP = ensureSet(0).then(async (r) => { await Promise.all([r.e._pre, r.e.poncho && r.e.poncho.ready]); return r; }).then(({ e }) => { done = true; if (enemy === ph) { enemy = e; L.enemy = e; } if (ph && !ph.disposed) ph.dispose(); L.loadInfo.enemyDeferMs = Math.round(performance.now() - t0); }).catch((er) => { done = true; console.error('[slice] 最初の相手を作れなかった', er); });
    const s0 = R.combat.start; R.combat.start = (...a) => { if (done) return s0(...a); L.loadInfo.enemyWait = true; if (R.seamOn) { const go = () => s0(...a); L.enemyP.then(go, go); return; }   /* 継ぎ目なく（P2、docs/128）：板で覆わず、走りを続けたまま相手ができるのを待つ */ wipeStart(() => L.enemyP, () => s0(...a)); }; }
  // docs/121 A-17：タイトルの間に、まだ組んでいない材質（効果・後処理の外の物・隠れている人物の部品）を並列で組んでおく（KHR_parallel_shader_compile）。描かないので画は変わらない
  const PCOMP = renderer.compileAsync && renderer.extensions.has('KHR_parallel_shader_compile') && Q.get('pcomp') !== '0';   // §8.30：?pcomp=0 で、拡張が有っても warmSpread の道（実機で比べる用。WebKit の Metal では link が止まって待つという報告がある）
  if (!Q.has('autostart') && !(D0 > 0) && PCOMP) Promise.resolve(L.enemyP).then(() => {   /* 並列の組み立てが無い端末では先に組まない（同期で組むとタイトルの画が止まる＝前と同じ） */ try { const hid = []; scene.traverse((o) => { if (!o.visible) { hid.push(o); o.visible = true; } });
    const pr = renderer.compileAsync(scene, camera); for (const o of hid) o.visible = false; L.precompile = { n: hid.length, t0: performance.now() }; pr.then(() => { L.precompile.ms = Math.round(performance.now() - L.precompile.t0); }).catch(() => {}); } catch (e) { console.warn('[slice] 先の組み立てに失敗', e && e.message); } });   // 相手ができてから（相手の材質も一緒に組む。相手づくりと取り合わない）
  if (!Q.has('autostart') && !(D0 > 0) && !PCOMP) (WARME ? Promise.resolve() : Promise.resolve(L.enemyP)).then(() => { L.warm = warmSpread({ renderer, scene, camera, rt: post.sceneRT(), live: () => (R.state.phase === 'title' || (WARME && R.state.phase === 'ride')) && !document.hidden, first: () => [L.enemy && L.enemy.root], rescan: WARME, variants: () => {   /* §8.29：夜の区画がある時、NIGHT を定義した写しで先に組む（S4 の intro で 15 個ほどをその場で組んでいた） */
      if (!ROUNDS.some((r) => r.theme === 'night') || THEME.night) return []; const out = [], seen = new Set();
      const add = (o) => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.material) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { if (!m || !m.isShaderMaterial || seen.has(m) || (m.defines && 'NIGHT' in m.defines) || !/#ifn?def NIGHT/.test(m.fragmentShader + m.vertexShader)) continue; seen.add(m); const u0 = m.uniforms, d0 = m.userData; m.uniforms = {}; m.userData = {}; let c; try { c = m.clone(); } finally { m.uniforms = u0; m.userData = d0; } c.uniforms = u0;   /* uniform と userData は写さない（描き先の絵・テクスチャは写せない＝three の警告。program の鍵には入らない） */ c.defines = Object.assign({}, m.defines, { NIGHT: 1 }); out.push([o, m, c]); } };
      quietRandom(() => { scene.traverse(add); for (const g of inst) g.traverse(add); }); return out; } });   /* 写しを作ると three が uuid のために Math.random を引く＝遊びの乱数がずれる（§8.5 と同じ守り） */   /* §8.29：題名の後の走り（相手を待つ間）も続ける */   /* §8.25：最初の相手を先に */ });   // docs/127 §8.5：並列の組み立てが無い端末は、題名の間に 1 つずつ組む
  const hud = document.getElementById('stats'); if (Q.has('stats')) hud.style.display = 'block';
  let last = performance.now(), acc = 0, n = 0, worst = 0;
  // ── 自動画質（docs/75 §10）：画面のコマの間隔（rAF）の中央値が 2 秒の窓で 18.5ms（約 54fps）を超えたら、梯子を1段下げる。上げない。
  //    起動直後 4 秒と、下げた後 2.5 秒は数えない（シェーダーの組み立て・描画先の作り直し）。250ms を超える間隔（裏へ回った等）は捨てる。
  //    2 段続けて 5% も速くならなければ止める（省電力モードの 30fps 上限などで、下げても変わらない時に全部落とさない）
  const AUTO = { on: !qFixed && !flag('noauto', false), win: [], hold: 4.0, lastMed: 0, noGain: 0, log: [] };
  L.auto = AUTO;
  L.autoFeed = (ms) => {
    if (!AUTO.on || !QC) return;
    if (AUTO.hold > 0) { AUTO.hold -= ms / 1000; return; }
    if (ms > 250) return;
    AUTO.win.push(ms); if (AUTO.win.length < 120) return;
    const w = AUTO.win.slice().sort((a, b) => a - b), med = w[w.length >> 1]; AUTO.win.length = 0;
    if (med <= 18.5) { AUTO.lastMed = 0; AUTO.noGain = 0; return; }
    if (AUTO.lastMed && med > AUTO.lastMed * 0.95) AUTO.noGain++; else AUTO.noGain = 0;
    if (AUTO.noGain >= 2) { applyQ(Math.max(qStart, QC.level - 2)); AUTO.on = false; AUTO.log.push({ t: +R.time.real.toFixed(1), stop: 'no-gain', back: QC.name, med }); try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: QC.level, t: Date.now() })); } catch (e) { /* 無い */ } return; }   // 下げても速くならない＝描く重さではない（30fps 上限など）。下げた2段を戻して止める
    if (QC.level >= LADDER.length - 1) { AUTO.on = false; AUTO.log.push({ t: +R.time.real.toFixed(1), stop: 'bottom', med }); return; }
    AUTO.lastMed = med; applyQ(QC.level + 1); AUTO.hold = 2.5; AUTO.log.push({ t: +R.time.real.toFixed(1), med: +med.toFixed(1), to: QC.name });
    try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: QC.level, t: Date.now() })); } catch (e) { /* 覚えられなくても動く */ }
  };
  // 1 コマの例外で全部が止まらないように（旧：tick が投げると次の rAF が予約されず、画が凍った）。投げ続けても入口の 5 回と 600 回ごとだけ記録する
  // 殻の中で隠して待っている間（用意ができたと殻へ知らせた後、溶かし始めるまで）は、遊びを進めず描かない（P2、docs/128 §20）。
  //   描いても見えないのに、前の遊びの道と GPU・主の糸を取り合っていた（道が遅れ、headless では殻のページが返事をしなくなった）
  const shellHeld = () => { if (!window.__kzReadySent) return false; try { const fe = window.frameElement; return !!(fe && fe.classList.contains('wait')); } catch (e) { return false; } };
  let tickErr = 0, loopN = 0; const loop = (now) => { try { if (++loopN === 2) L.loadInfo.frame1At = Math.round(performance.now());   /* §8.33：2 回目のコマの頭＝初めての描きの終わりの頃（?perfhud の起動の内訳） */ const ms = now - last; last = now; if (shellHeld()) { L.heldFrames = (L.heldFrames || 0) + 1; if (!L.manual) requestAnimationFrame(loop); return; } acc += ms; n++; worst = Math.max(worst, ms);
    { const PH = L.phud, ta = PH ? performance.now() : 0; L.tick(Math.min(0.05, ms / 1000), !(TR_NODRAW && RO.on && (() => { try { return !!(window.parent.KZShell && window.parent.KZShell.next); } catch (e) { return false; } })())); if (PH) PH.frame(ms, performance.now() - ta, SEC); } L.autoFeed(ms); L.crumbFeed(ms);   // ?trnodraw：測るためだけ（docs/156 §12）。殻が次を読む間、前の遊びの道を描かない（画は止まる）＝取り合いの分を測る。PH：?perfhud（docs/127 §8.6）
    if (acc > 500 && Q.has('stats')) { const i = L.info || {}, m = L.mem(); hud.textContent = `fps ${(n * 1000 / acc).toFixed(0)}  最悪 ${worst.toFixed(0)}ms  画質 ${QC.name}${AUTO.on ? '（自動）' : ''}\n描画 ${i.calls}  三角形 ${i.tris}\n絵 ${m.worldTexMB}+空${m.skyMB}+影${m.shadowMB}+人物${(m.heroAtlasMB + m.enemyAtlasMB).toFixed(0)}MB 描画先 ${m.rtMB}MB\n${L.size[0]}×${L.size[1]}  ${R.state.phase}`; acc = 0; n = 0; worst = 0; }
    } catch (e) { tickErr++; L.tickErr = tickErr; if (tickErr <= 5 || tickErr % 600 === 0) { console.error('[slice] コマの処理で例外（' + tickErr + ' 回目）', e); L.crumbErr('T ' + (e && e.message)); } }
    if (!L.manual) requestAnimationFrame(loop); };
  if (PHUD) import('./perfhud.js').then((m) => { L.phud = m.makePerfHud(L, R, renderer); }).catch((e) => console.warn('[slice] perfhud を読めない', e && e.message));
  L.manual = Q.has('manual');
  if (!L.manual) requestAnimationFrame(loop);
})().catch((e) => { document.getElementById('err').textContent += (e.stack || e) + '\n'; console.error(e); });
