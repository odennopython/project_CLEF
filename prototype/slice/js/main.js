// main.js（縦切り）：夕方の一本道（prototype/lab の街・空・水たまり・後処理）の上で、ride の戦闘（combat.js）をナギと定速会で遊ぶ。docs/75。
// 世界：街の区間（約 185m）を3つ並べ、カメラが通り過ぎた区間を先へ送る（影の地図は元の区間だけを描き、材質が z を折り返して読む）。地面と道は長く一枚で敷く（水たまりは世界座標のノイズなので継ぎ目が無い）。遠景の板は二人と一緒に進む。
// 人物と効果とカメラは「乗り物の座標」（ride＝主人公が原点、相手は +x）に置き、ride を街の中で -z へ進める。combat.js の座標（主人公＝原点）はそのまま使える。
import * as THREE from 'three';
import { U, sunDir, THEME, setNightDefines } from './mat.js';
import { bakeSky, makeDome, makeNoise, useBakedSky, bakeHighClouds } from './sky.js';
import { setupNight } from './night.js';
import { buildWorld, chunkGeometry } from './world.js';
import { makePost } from './post.js';
import { linkFx, ENV } from './shade.js';
import { makeChar, fitEnv, VRM_MIRRORS, ROLE_OF, VRM_OF } from './chars.js';
import { makeFx, COL, SHADOW } from './fx.js';
import { makeCam } from './cam.js';
import { makeAmbient } from './ambient.js';

window.THREE = window.THREE || THREE;   // combat.js は window.THREE で作業用のベクトルを作る
const R = window.RIDE, Q = R.query, flag = (k, d) => (Q.has(k) ? Q.get(k) !== '0' : d);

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
let qStart = qFixed ? PRESET[qArg] : 0;
if (!qFixed) { try { const s = JSON.parse(localStorage.getItem('slice.autoq') || 'null'); if (s && Date.now() - s.t < 864e5 && s.lv > 0 && s.lv < LADDER.length) qStart = s.lv; } catch (e) { /* 読めない時は高から */ } }   // 前回の自動の結果（1日だけ覚える）
const QS = qOf(qStart);
// 起動時に決める物（途中では変えない）：人物のアトラス・影の地図の大きさ。低い段だけ小さくする
const LOADQ = { atlas: Q.has('atlas') ? +Q.get('atlas') : (QS.level >= PRESET.low ? 1024 : 2048), shadow: Q.has('shadowRes') ? +Q.get('shadowRes') : (QS.level >= PRESET.low ? 1024 : 2048) };
const opt = { a: true, b: true, c: true, wrap: true, night: true, roadLen: 3200, nopost: flag('nopost', false), msaa: Q.has('msaa') ? +Q.get('msaa') : QS.msaa, fxaa: true };
const host = document.getElementById('game'), canvas = document.createElement('canvas'); host.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 6000);
const L = window.__slice = { ready: false, opt, R, U, frames: 0, log: [], Q: QS, LADDER, PRESET, qFixed, loadQ: LOADQ, loadInfo: {} };
const loadEl = document.getElementById('load'), say = (t) => { if (loadEl) loadEl.textContent = t; };

// ── 読み込み（docs/75 §10）：人物の VRM は起動のいちばん初めに取りに行き（街を描く・焼いた絵を読むのと並べる）、IndexedDB に置いて次から読まない ──
const idb = (() => {
  let dbp = null; const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('idb timeout')), ms))]);
  const open = () => dbp || (dbp = timeout(new Promise((res, rej) => { const r = indexedDB.open('slice-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); }), 2500));
  return {
    get: async (k) => { try { const db = await open(); return await timeout(new Promise((res) => { const q = db.transaction('f').objectStore('f').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }), 4000); } catch (e) { return null; } },
    put: async (k, v) => { try { const db = await open(); await new Promise((res) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = res; t.onerror = res; t.onabort = res; }); return true; } catch (e) { return false; } },
  };
})();
const prog = { A: [0, 0], B: [0, 0], C: [0, 0], cached: 0 };
const showProg = () => { if (L.ready) return; for (const [k, who] of [['B', 'hero'], ['A', 'enemy']]) if (prog[k][1] > 0) try { R.bus.emit('load', { who, p: Math.min(1, prog[k][0] / prog[k][1]), state: 'fetch' }); } catch (e) { /* */ } const got = prog.A[0] + prog.B[0], tot = prog.A[1] + prog.B[1]; say(`人物を読み込んでいます… ${(got / 1048576).toFixed(1)}${tot ? ' / ' + (tot / 1048576).toFixed(0) : ''}MB${prog.cached ? '（保存した写しから）' : ''}`); };
async function getVRM(k, url) {
  const key = 'vrm1:' + url, t0 = performance.now();
  if (!flag('nocache', false)) { const hit = await idb.get(key); if (hit && hit.byteLength > 100000) { prog[k] = [hit.byteLength, hit.byteLength]; prog.cached++; showProg(); L.loadInfo[k] = { cached: true, MB: +(hit.byteLength / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) }; return hit; } }
  const r = await fetch(url); if (!r.ok) throw new Error('VRM ' + r.status + ' ' + url);
  const total = +(r.headers.get('content-length') || 0); prog[k][1] = total; let buf;
  if (r.body && r.body.getReader) { const rd = r.body.getReader(), parts = []; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; prog[k][0] = got; showProg(); } const u8 = new Uint8Array(got); let o = 0; for (const pp of parts) { u8.set(pp, o); o += pp.length; } buf = u8.buffer; }
  else buf = await r.arrayBuffer();
  L.loadInfo[k] = { cached: false, MB: +(buf.byteLength / 1048576).toFixed(1), ms: Math.round(performance.now() - t0) };
  if (!flag('nocache', false)) idb.put(key, buf).then((ok) => { L.loadInfo[k].stored = ok; });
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
    const meta = await (await fetch('assets/tex/meta.json')).json();
    const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js');
    const kl = new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/').detectSupport(renderer);
    if (Q.get('ktx') === 'astc') kl.workerConfig.astcSupported = renderer.extensions.has('WEBGL_compressed_texture_astc');   // 検証用：Linux では three が ASTC を切る（Mesa の擬似対応のため）。iPhone と同じ ASTC の道を headless で通す
    const names = ['front0', 'front1', 'front2', 'road', 'foliage', 'boards', 'sky0', 'sky1'], tex = {};
    await Promise.all(names.map(async (n) => { tex[n] = await kl.loadAsync('assets/tex/' + n + '.ktx2'); }));
    kl.dispose();
    const fmt = tex.front0.format, F = { 37808: 'ASTC_4x4', 37492: 'ETC2_RGBA8', 36492: 'BC7', 33779: 'DXT5', 1023: 'RGBA8' };
    L.loadInfo.tex = { baked: true, ms: Math.round(performance.now() - t0), format: F[fmt] || fmt, fileMB: +(Object.values(meta.files).reduce((a, f) => a + f.bytes, 0) / 1048576).toFixed(1) };
    return { meta, tex };
  } catch (e) { console.warn('[slice] 焼いた絵を読めない。起動時に描く：' + (e && e.message)); L.loadInfo.tex = { baked: false, err: String(e && e.message) }; return null; }
}

async function loadGlb() {   // lab/js/main.js の写し（bpy で作った家の glTF）
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync('assets/lab_b.glb'); const houses = [], props = [], all = {};
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const c = g.attributes.color; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.pow(c.getX(i), 2.2), Math.pow(c.getY(i), 2.2), Math.pow(c.getZ(i), 2.2)); g.computeBoundingBox(); const bb = g.boundingBox; all[o.name] = { geo: g, w: bb.max.x - bb.min.x, h: bb.max.y, d: bb.max.z - bb.min.z, name: o.name }; });
    for (const k of Object.keys(all).sort()) { if (/_lit$/.test(k)) continue; const it = all[k]; it.lit = all[k + '_lit'] ? all[k + '_lit'].geo : null; (/^house/.test(k) ? houses : props).push(it); }
    return houses.length ? { houses, props } : null;
  } catch (e) { console.warn('[slice] glb なし：' + e.message); return null; }
}

(async function boot() {
  const T0 = performance.now();
  const [glb, baked] = await Promise.all([loadGlb(), loadBaked()]);
  makeNoise(); let skyStat = baked ? useBakedSky(baked.tex.sky0, baked.tex.sky1) : bakeSky(renderer); const skyDusk = skyStat;
  say('夕方の道を描いています…');
  const world = buildWorld(Object.assign({ baked }, opt), glb); scene.add(world.root); scene.add(makeDome());
  L.loadInfo.worldMs = Math.round(performance.now() - T0);
  // ── 街の区間を分けて、繰り返す。区間の形は z で 6 つの塊に分ける（docs/75 §10：後ろと遠くの塊を描かない・遠い塊は簡略版）──
  const P = world.period, Z0 = world.zStart, cityKeys = ['f0', 'f1', 'p', 'fol', 'wire', 'neon'], NCH = { p: 12, wire: 3 };   // neon：夜だけ見せる袖看板（区間と一緒に繰り返す）   // 正面（f0・f1）と植木の板は三角形が少ないので分けない（描画回数を増やさない）
  const boards = new THREE.Group(); scene.add(boards); [...world.root.children].filter((m) => m.userData.board).forEach((m) => boards.add(m));
  const full = new THREE.Group(); cityKeys.forEach((k) => world.meshes[k] && full.add(world.meshes[k]));   // 元の区間の形（影の地図を描く時だけ使う）
  const chunks = {}; cityKeys.forEach((k) => { if (world.meshes[k]) { const n = NCH[k] || 1; chunks[k] = chunkGeometry(world.meshes[k].geometry, Z0, P / n, n, k === 'p' ? 0.5 : 0); } });
  const inst = [], cmesh = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(); g.position.z = -P * i; cityKeys.forEach((k) => { const m0 = world.meshes[k]; if (!m0) return; for (const ch of chunks[k]) { const m = new THREE.Mesh(ch.near, m0.material); m.renderOrder = m0.renderOrder; m.frustumCulled = true; m.userData = Object.assign({}, m0.userData, { ch, key: k }); g.add(m); cmesh.push(m); } }); inst.push(g); scene.add(g); }
  // 影の地図：元の区間だけ（lab と同じ。街は動かないので起動時に1回）。材質は z を区間へ折り返して読む。色の面は使わないので描いたら捨てる（深さだけ残す）
  const SM = LOADQ.shadow;
  const renderShadow = () => { const srt = new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    inst.forEach((g) => { g.visible = false; }); scene.add(full);
    const c = new THREE.Vector3(0, 8, -80), cam = new THREE.OrthographicCamera(-48, 48, 34, -34, 1, 700); cam.position.copy(c).addScaledVector(sunDir, 330); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); if (o.userData.cast && o.userData.depth) o.material = o.userData.depth; else o.visible = false; } });
    renderer.setRenderTarget(srt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; } scene.remove(full); inst.forEach((g) => { g.visible = true; });
    srt.depthTexture.renderTarget = null; srt.dispose();   // 色の面（R8）と枠は捨てる（深さの絵は描画先の持ち物から外して残す）
    U.uShadowMap.value = srt.depthTexture; U.uShadowMat.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uShadowTexel.value.set(1 / SM, 1 / SM); U.uWrap.value.set(Z0, P); };
  renderShadow();   // 夜の区画では捨て、夕方へ戻る時に描き直す（docs/75 §14）

  // ── 乗り物の座標と人物 ──
  const LANE = -0.75, START = 12;
  const ride = new THREE.Group(); ride.position.set(LANE, 0, START); scene.add(ride); ride.updateMatrixWorld(true);
  fitEnv(U); linkFx(U);
  showProg();
  const bufs = await Promise.all([vrmP.B, vrmP.A]); const bad = bufs.some((b) => b instanceof Error); if (bad) { say('人物を読み込めませんでした。代役で始めます'); L.loadInfo.standIn = bufs.map((b) => b instanceof Error); }
  L.loadInfo.vrmMs = Math.round(performance.now() - T0);
  say('人物を整えています…');
  const blobUrl = (b) => (b instanceof Error ? null : URL.createObjectURL(new Blob([b], { type: 'model/gltf-binary' }))), uB = blobUrl(bufs[0]), uA = blobUrl(bufs[1]);
  const [hero, enemy0] = await Promise.all([makeChar({ url: uB, role: 'hero', parent: ride, atlas: LOADQ.atlas }), makeChar({ url: uA, role: 'teisoku', parent: ride, atlas: LOADQ.atlas })]);   // url が null なら代役
  let enemy = enemy0; const enemies = { grunt: enemy0 };   // 相手は1人ずつしか持たない（次の相手を作ったら前の相手を捨てる＝テクスチャ 100MB 以下）
  if (uA) URL.revokeObjectURL(uA); if (uB) URL.revokeObjectURL(uB);
  L.loadInfo.charsMs = Math.round(performance.now() - T0);
  enemy.root.visible = false; enemy.root.position.set(1.9, 0, -11);
  if (loadEl) loadEl.remove();
  const post = makePost(renderer, opt), fx = makeFx({ scene, ride, camera, MU: U }), cam = makeCam(camera, ride);
  const amb = flag('noamb', false) ? null : makeAmbient(ride);   // 世界の小さな動き（光の埃・花びら・鳥。docs/75 §10.6）
  if (flag('nodark', false) || opt.nopost) { SHADOW.spark = 0; SHADOW.flare = 0; }   // 後処理なし（弱い端末の逃げ道）では翳りの板が灰色の汚れに見える（docs/76 §6-12）ので切る   // 比較用：翳りの板なし（加算だけ＝原理18 の直しの前）
  // 斬りの振りが始まった瞬間に刃の光の帯を出す（当たりは 35〜80ms 後。帯の色は当たりで決まる）
  { const pl = hero.play; hero.play = (n, o) => { pl(n, o); if (n === 'slash' || n === 'finisher') fx.trailStart(COL.warm, n === 'finisher' ? 0.42 : 0.3, 0.6, n === 'finisher' ? 0.6 : 0.35); }; }

  // ── 手応え（後処理の量。実時間で減衰）──
  const FE = { kick: 0, kickD: 0.1, kickT: 9, white: 0, whiteF: 0, whiteT: 9, shade: 0, shadeT: 9, shadeD: 0.1, tint: 0, tintT: 9, tintD: 0.12, satK: 1, satT: 9, satD: 0, satR: 0.18, lastWhite: -9, tier: 0, tierL: 0, quiet: 0, whiteFrames: 0, rayB: 0, flareB: 0, sun: 0, sunT: 0, flow: 1, flowK: 1, flowT: 9, flowH: 0, flowB: 1 };   // rayB・flareB＝光芒とフレアの一時の足し（一拍で開く）、sun＝とどめの後に日が差す（光の状態。0→1）
  // 安全（docs/66 §2）：R.cfg.motion.flash（ui.js）で露出の跳ね・白飛び・フレア・背の光・光芒を弱める。全画面の明暗の跳ね（露出 +25% 以上と白飛び）は 1 秒に 2 回まで、超えた分は +18% に抑える
  const flashK = () => { const m = R.cfg && R.cfg.motion, v = m && m.flash; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; };
  const flashTimes = [];
  const flashOk = () => { const now = R.time.real; while (flashTimes.length && now - flashTimes[0] > 1.0) flashTimes.shift(); if (flashTimes.length >= 2) return false; flashTimes.push(now); return true; };
  const kick = (a, d) => { a *= flashK(); if (a >= 0.25 && !flashOk()) a = 0.18; FE.kick = a; FE.kickD = d; FE.kickT = 0; };
  const shade = (a, d) => { if (a >= FE.shade * Math.max(0, 1 - FE.shadeT / FE.shadeD)) { FE.shade = a; FE.shadeD = d; FE.shadeT = 0; } };
  const impact = (mode, frames) => {
    const now = R.time.real;
    if (mode === 'invert') { if (now - FE.lastWhite < 0.5 || flashK() < 1 || !flashOk()) { kick(0.6, 0.12); return; }   /* 弱い・切では白飛びをやめて露出の跳ねだけ */ FE.lastWhite = now; FE.white = 1; FE.whiteF = Math.min(2, frames || 2); FE.whiteT = 0; shade(0.16, 0.5); return; }   // 一拍：逆光の白飛び（1〜2コマ）→ 間（少し翳る）
    if (mode === 'white') { kick(0.62, 0.14); return; }   // 弾き：露出が一瞬跳ねる（旧 +45%→+62%）
    if (mode === 'yellow') { kick(0.3, 0.15); return; }
    if (mode === 'ink') { shade(0.32, 0.05 + 0.03 * (frames || 1)); return; }   // 翳り：光が一瞬引く（墨の反転の代わり）
  };
  // combat.js が呼ぶ口（ride の gfx と同じ名前）
  R.gfx = {
    scene: ride, camera, renderer, canvas, post: { sat: (k, ms, ramp) => { FE.satK = k; FE.satT = 0; FE.satD = ms / 1000; FE.satR = (ramp || 180) / 1000; } },
    rig: { go: (n, o) => cam.go(n, o), shot: () => false, punch: (d, t) => cam.punchIn(d, t), kick: (x, y, t) => cam.kickBy(x, y, t), latchSide: 0 },
    fx: {
      spark: (p, d, c, n) => fx.spark(p, d, c, n),
      ring: (p, c, s) => fx.flare(p, c, 0.35 * (s || 1), 0.16, 1.0),
      impactBurst: (p, c) => { fx.flare(p, c, 0.34, 0.13, 1.2 * Math.max(0.4, flashK())); fx.lightAt(p, c, 0.22, 0.18); return true; },
      slashArc: (a, b, c) => { const m = a.clone().lerp(b, 0.5); fx.flare(m, c, 0.4, 0.14, 0.8); },
      dust: (p) => fx.dust(p),
    },
    impact, shake: (a, t) => cam.shakeBy(a, t), speedLines: () => {}, flash: (c, a) => { FE.tint = Math.min(0.5, (a || 0.14) * 2.2); FE.tintT = 0; },
  };
  R.char = { createHero: () => hero, createEnemy: (kind) => { const e = enemies[kind] && !enemies[kind].disposed ? enemies[kind] : enemy; enemy = e; L.enemy = e; return e; } };
  R.hero = hero;
  // 出来事 → 光（docs/75 §10：重ねて大きく。止めとスローの長さは combat.js のまま）
  const contact = () => hero.chest(new THREE.Vector3()).lerp(enemy.chest(new THREE.Vector3()), 0.5).add(new THREE.Vector3(0, 0.12, 0));
  const up = new THREE.Vector3(0, 1, 0);
  R.bus.on('parry', (d) => { const p = contact(), pf = d && d.perfect;
    fx.sparkBurst(p, new THREE.Vector3(-0.3, 1, 0.4), COL.white, pf ? 46 : 26, { fast: pf ? 10 : 8, long: pf ? 0.9 : 0.7 });   // 火花の量（旧 弾き 8・一拍 17 本）と路面で跳ねる光
    fx.motes(ride.worldToLocal(p.clone()), pf ? 14 : 6, COL.warm, 0.2);
    cam.pushIn(pf ? 0.25 : 0.5, pf ? 0.4 : 0.32);   // 前へ一押し（m）
    if (pf) { flowDip(0.45, 0.35, 0.75); if (R.audio && R.audio.duck) R.audio.duck(0.6, 0.5); fx.lightAt(p, COL.white, 0.45, 0.4); fx.backGlow(p, COL.sun, 2.6, 0.8, 0.2 * flashK(), 1.3); FE.rayB = 0.9; FE.flareB = 0.6; }   // 一拍：人物の奥に逆光が開き、光芒が伸びる（白飛びは combat の impact('invert')）
    else { fx.lightAt(p, COL.white, 0.32, 0.22); FE.rayB = Math.max(FE.rayB, 0.5); } });
  R.bus.on('slash', (d) => { if (!d) return;
    if (!d.hit) { fx.trailTint(COL.ice, 0.5, 0.2); return; }
    const big = !!d.charged; fx.trailTint(COL.gold, big ? 2.1 : 1.35, big ? 0.42 : 0.3, big ? 0.6 : 0.42);
    const pts = fx.trailPts(), ep = enemy.chest(new THREE.Vector3()), el = ride.worldToLocal(ep.clone());
    for (let i = 0; i < Math.min(pts.length, 12); i += 3) fx.motes(pts[i][1].clone().lerp(pts[i][0], 0.3), big ? 5 : 3, COL.gold, 0.12);   // 弧の上から光の粒が舞う
    fx.splash(el, big ? 26 : 12, big ? 1.3 : 1);   // 相手の足元の水しぶき
    if (big) { fx.petals(el.clone().add(new THREE.Vector3(0, 0.3, 0)), 22, 0.5); fx.lightAt(ep, COL.gold, 0.5, 0.35); cam.cutTo('low'); }   // 3太刀目：花びら・強い照り・低く回り込むカット
    else { fx.lightAt(ep, COL.gold, 0.3, 0.22); cam.pushIn(0.18, 0.22); }
    if (d.deep) fx.splash(el, 14, 1.5); });
  R.bus.on('stagger', () => { enemy.desatT = 0.12; enemy.rimT = 1; });   // よろけ：色は少しだけ抜け（旧 −25%）、縁が光る
  R.bus.on('gapclose', () => { enemy.desatT = 0; enemy.rimT = 0; });
  R.bus.on('break', () => { enemy.desatT = 0.2; enemy.rimT = 1.3; });   // 崩れ（旧 −50%）
  R.bus.on('finisher:slash', () => { const p = enemy.chest(new THREE.Vector3()); fx.finLine(p, 1, 1.0); FE.quiet = 1; fx.backGlow(p.clone().add(new THREE.Vector3(0, 0.2, 0)), COL.sun, 3.2, 1.1, 0.18 * flashK(), 1.4);
    fx.petals(ride.worldToLocal(p.clone()), 30, 0.7); fx.motes(ride.worldToLocal(p.clone()), 18, COL.warm, 0.5); hero.rimT = 0.7; enemy.rimT = 1.2; });
  const flowDip = (k, hold, back) => { FE.flowK = Math.min(k, FE.flow); FE.flowT = 0; FE.flowH = hold; FE.flowB = back; };
  R.bus.on('input', () => { if (FE.flow < 0.98 && FE.flowT < FE.flowH + FE.flowB) { FE.flowK = FE.flow; FE.flowT = 0; FE.flowH = 0; FE.flowB = 0.2; } });   // 入力で打ち切る
  R.bus.on('finisher:resume', (d) => { FE.quiet = 0; FE.sunT = 0.001; if (d && d.kill) { flowDip(0.3, 0.45, 1.05); if (R.audio && R.audio.duck) R.audio.duck(1.2, 0.35); } });   // 静けさが明けると日が差す。倒した時は 1.5 秒の間（流れ 0.3 倍→戻す、曲を下げる）   // 静けさが明けると日が差す（光の状態が変わり、勝負のあとまで残る）
  R.bus.on('tier', (d) => { FE.tier = d.value; });
  R.bus.on('duel:start', () => { FE.flowK = 1; FE.flowT = 9; enemy.desatT = 0; enemy.rimT = 0; hero.rimT = 0; FE.quiet = 0; FE.sun = 0; FE.sunT = 0; });
  R.bus.on('stage:clear', () => { cam.go('win', { k: 1.2 }); });
  R.bus.on('gameover', () => { cam.go('run', { k: 1.5 }); });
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
  const mirrorPre = () => { const cz = camera.position.z; mirSave.length = 0;
    for (const c of [hero, enemy]) if (c && c.mirror) c.mirror(true);   // 人物は簡略化した代役で映す（線なし）
    for (const m of cmesh) { mirSave.push(m.visible, m.geometry); if (!m.visible) continue; const ch = m.userData.ch, oz = m.parent.position.z, ahead = cz - (ch.zHi + oz), behind = (ch.zLo + oz) - cz; if (ahead > MIRF || behind > 8 || m.userData.key === 'fol') { m.visible = false; continue; } if (ch.far && m.userData.key !== 'neon') m.geometry = ch.far; } };
  const mirrorPost = () => { for (const c of [hero, enemy]) if (c && c.mirror) c.mirror(false); for (let i = 0; i < cmesh.length; i++) { cmesh[i].visible = mirSave[2 * i]; cmesh[i].geometry = mirSave[2 * i + 1]; } };
  const enterNight = () => {
    if (THEME.night) return; const t0 = performance.now();
    THEME.night = true;
    if (U.uShadowMap.value) { U.uShadowMap.value.dispose(); U.uShadowMap.value = null; }   // 夜は直射が無い＝影の地図を捨てる（8MB）
    for (const t of [U.uSkyTex.value, U.uSkyTex2.value]) if (t) t.dispose();               // 夕方の空の絵（GPU 側）を捨てる。KTX2 の元の画素は手元に残る＝戻る時に送り直す
    nightSky = bakeSky(renderer, 1024, 512, true); skyStat = { bytes: nightSky.bytes };   // 夜の雲（柔らかいので 1/4 の面積）
    if (!night) night = setupNight({ renderer, scene, world, offsets: () => inst.map((g) => g.position.z), hide: () => [fx.group, amb && amb.group].filter(Boolean), mirrorPre, mirrorPost });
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
    if (name === 'yoi') { EVE.on = true; EVE.from = o.keep ? EVE.v : 0.3; EVE.to = 1.0; EVE.t = 0; EVE.dur = 26; }   // 入場は日が沈む直前、一戦（約 30 秒）のうちに宵へ
    else { EVE.on = false; EVE.v = 0; }
    if (prev !== name) L.switchLog.push({ to: name }); };
  R.world = R.world || {}; R.world.setTheme = (name) => { if (name !== THEME.name) setTheme(name); else if (name === 'yoi') setTheme('yoi'); };   // combat.js の beginDuel が呼ぶ（暗転の中で既に切り替えてあれば、宵の進みを戻すだけ）
  L.switchLog = []; L.setTheme = setTheme; L.THEME = THEME; L.EVE = EVE; L.enemies = enemies;
  // 次の戦いの用意：相手を作り（前の相手を捨てる）、区画を切り替える
  const kindAt = (n) => ROUNDS[n].kind;
  // 次の相手は、勝負がついた後（duel:clear＝引いて空を見る間）に作り始める＝暗転を短く。作るだけで描かない（hidden＝絵を GPU へ送らない）。前の相手は暗転の中で捨てる
  const building = {}, ready = {};
  const buildEnemy = (kind) => (ready[kind] ? Promise.resolve(ready[kind]) : building[kind]) || (building[kind] = (async () => { const role = ROLE_OF[kind], k = VRM_OF(role), t0 = performance.now();
    const buf = await vrmBuf(k), url = buf instanceof Error ? null : URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
    const e = await makeChar({ url, role, parent: ride, atlas: LOADQ.atlas, hidden: true }); if (url) URL.revokeObjectURL(url);
    e.root.visible = false; L.loadInfo['enemy_' + role] = { ms: Math.round(performance.now() - t0), cache: e.cache, buildMs: e.buildMs, standIn: !!e.standIn }; ready[kind] = e; return e; })().finally(() => { delete building[kind]; }));
  const ensureEnemy = async (kind) => {
    const have = enemies[kind]; if (have && !have.disposed) return have;
    const e = await buildEnemy(kind); delete ready[kind];
    for (const key of Object.keys(enemies)) { const o = enemies[key]; if (key !== kind && o && !o.disposed && o !== hero) { o.dispose(); delete enemies[key]; } }   // 前の相手を捨てる（倒れた後の暗転の中なので見えない）
    enemies[kind] = e; return e; };
  R.bus.on('duel:clear', (d) => { const n = d && d.n + 1; if (n > 0 && n < ROUNDS.length && !(enemies[kindAt(n)] && !enemies[kindAt(n)].disposed)) buildEnemy(kindAt(n)).catch((e) => console.error('[slice] 次の相手を作れなかった', e)); });
  const prepare = async (n) => { const rd = ROUNDS[n]; await ensureEnemy(rd.kind); if (rd.theme !== THEME.name || rd.theme === 'yoi') setTheme(rd.theme); };
  L.prepare = prepare; L.ensureEnemy = ensureEnemy;
  // 暗転（UI.wipe の差し替え）：0.28 秒で暗く → 用意ができたら（最短 0.12 秒保つ）→ 戦いを始め → 0.45 秒で明ける。時計は実時間（撮影のコマ送りでも同じに写る）
  const wipeEl = document.createElement('div'); wipeEl.style.cssText = 'position:fixed;inset:0;background:#0f0c22;opacity:0;pointer-events:none;z-index:6'; document.body.appendChild(wipeEl);
  const WIPE = { st: 'off', t: 0, ready: false, done: null, n: 0 }; L.WIPE = WIPE;
  L.wipeLog = [];
  const wipeStart = (job, done) => { L.wipeLog.push({ out: +R.time.real.toFixed(2) }); WIPE.st = 'out'; WIPE.t = 0; WIPE.ready = false; WIPE.done = done; WIPE.n++; Promise.resolve().then(job).catch((e) => console.error('[slice] 次の戦いの用意に失敗', e)).then(() => { WIPE.ready = true; }); };
  const wipeTick = (rdt) => { if (WIPE.st === 'off') return; WIPE.t += rdt;
    if (WIPE.st === 'out') { wipeEl.style.opacity = Math.min(1, WIPE.t / 0.28).toFixed(3); if (WIPE.t >= 0.4 && WIPE.ready) { const w = L.wipeLog[L.wipeLog.length - 1]; if (w) w.dark = +(R.time.real - w.out).toFixed(2); WIPE.st = 'in'; WIPE.t = 0; const d = WIPE.done; WIPE.done = null; if (d) d(); } }
    else if (WIPE.st === 'in') { const a = Math.max(0, 1 - WIPE.t / 0.45); wipeEl.style.opacity = a.toFixed(3); if (a <= 0) WIPE.st = 'off'; } };
  R.ui.wipe = (k, done) => { const n = R.combat.debug().duel + 1; wipeStart(() => prepare(Math.min(n, ROUNDS.length - 1)), done); };
  { const res0 = R.ui.result; R.ui.result = (d, cb) => { res0(d, d && d.win && d.duel >= ROUNDS.length - 1 ? Object.assign({}, cb, { onRetry: () => wipeStart(() => prepare(0), () => cb.onRetry && cb.onRetry()) }) : cb); }; }   // 3戦を勝ち抜いた後の「もう一度」：夕方と定速会へ戻してから
  // 2戦目の相手の見本を、1戦目の間に後ろで取っておく（IndexedDB に置く＝次は外へ行かない）。作り替えは暗転の中
  setTimeout(() => { vrmBuf('A'); vrmBuf('C'); }, 1500);

  // ── 大きさ ──
  let dprMax = Q.has('dpr') ? +Q.get('dpr') : QS.dpr;
  const resize = () => { const dpr = Math.min(window.devicePixelRatio || 1, dprMax), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.resize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); world.meshes.wire.material.uniforms.uRes.value.set(w, h); fx.setRes(w, h); if (amb) amb.setRes(w, h); L.size = [w, h]; if (night && THEME.night) night.resize(w, h); };
  resize(); addEventListener('resize', resize);
  // ── 画質の段を当てる（uniform・描画先・画素比・街を描く距離）──
  let QC = null; const CITY = { farCull: 300, lod: 110 };
  const applyQ = (lv) => {
    const q = qOf(lv); QC = q; L.Q = q;
    U.uCloudLite.value = q.cloudLite; U.uDetailNear.value = q.detailNear; U.uShadowN.value = q.shadowN;
    if (q.cloudBaked && !U.uSkyTex3.value) { const t0 = performance.now(); L.highClouds = bakeHighClouds(renderer); L.highClouds.ms = Math.round(performance.now() - t0); }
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
    if (NOLOD) { for (const m of cmesh) { m.visible = m.userData.key !== 'neon' || THEME.night; m.geometry = m.userData.ch.near; } return; }
    const cz = camera.position.z, far = THEME.night ? Math.min(CITY.farCull, 170) : CITY.farCull, lod = THEME.night ? Math.min(CITY.lod, 70) : CITY.lod;   // 夜は霧雨が濃い（170m 先は霧 5〜6 割）：描く距離と簡略版の距離を縮めて、映り込みと雨の分の三角形を空ける
    for (const m of cmesh) { const ch = m.userData.ch, oz = m.parent.position.z, ahead = cz - (ch.zHi + oz), behind = (ch.zLo + oz) - cz;
      if (m.userData.key === 'neon' && !THEME.night) { m.visible = false; continue; }   // ネオンの袖看板は夜だけ
      if (behind > 30 || ahead > far) { m.visible = false; continue; }
      const g = ahead > lod ? ch.far : ch.near; if (!g) { m.visible = false; continue; } m.visible = true; m.geometry = g; }
  };
  L.cityLod = cityLod; L.CITY = CITY;
  post.shotGrade = { expo: 1.15, ray: 1, flare: 1 };
  const SUN0 = U.uSunCol.value.clone(), ESUN0 = ENV.sunCol.clone(), ERIM0 = ENV.rimCol.clone(), tmpC = new THREE.Color();   // 日が差す前の光（とどめの後にここから強める）

  // ── 毎コマ ──
  let travel = 0;
  const tmp = new THREE.Vector3();
  R.speedMul = 1;
  L.tick = (rdt, draw = true) => {
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    // 間（docs/68 §3.3-2・T15、docs/76 §6-5）：強い瞬間の後、世界の流れ（街の速さ）を短く落としてから戻す。入力が来たら 0.2 秒で戻す
    FE.flowT += rdt; { const t = FE.flowT, h = FE.flowH, b = FE.flowB; const u = t < h ? 0 : Math.min(1, (t - h) / b); FE.flow = FE.flowK + (1 - FE.flowK) * u * u * (3 - 2 * u); }
    travel += dt * R.cfg.speed * (R.speedMul || 1) * FE.flow; ride.position.z = START - travel;
    { const sd = enemy && enemy.root.visible && enemy.root.position.x < 0 ? -1 : 1, lx = sd > 0 ? LANE : -LANE; ride.position.x += (lx - ride.position.x) * (1 - Math.exp(-rdt * 1.5)); }   // 相手が左（猫足・無風の第二形）なら、二人を道の右寄りへ（相手が歩道の家に埋もれない） ride.updateMatrixWorld(true);
    // 街の区間を先へ送る
    const cz = ride.position.z + 4;
    for (const g of inst) if (cz < Z0 + g.position.z - P - 25) { g.position.z = Math.min(...inst.map((x) => x.position.z)) - P; }
    boards.position.z = ride.position.z - START;
    R.combat.update(dt, rdt);
    if (R.combat.debug().mode === 'off' && !hero._t) { /* タイトル：主人公だけ走る（combat が update する） */ }
    // 手応えの量
    FE.kickT += rdt; FE.whiteT += rdt; FE.shadeT += rdt; FE.tintT += rdt; FE.satT += rdt;
    const pc = post.comp;
    pc.uKick.value = FE.kick * Math.max(0, 1 - FE.kickT / FE.kickD) ** 2;
    if (FE.whiteF > 0) { pc.uWhite.value = FE.white; FE.whiteF--; FE.whiteFrames++; } else pc.uWhite.value = Math.max(0, pc.uWhite.value - rdt / 0.025);   // 白飛びは描いたコマ数で数える（1〜2コマ）
    pc.uShade.value = Math.max(FE.shade * Math.max(0, 1 - FE.shadeT / FE.shadeD), FE.quiet * 0.14);
    pc.uTint.value = FE.tint * Math.max(0, 1 - FE.tintT / 0.35);
    const sat = FE.satT < FE.satD ? FE.satK : FE.satT < FE.satD + FE.satR ? FE.satK + (1 - FE.satK) * (FE.satT - FE.satD) / FE.satR : 1;
    U.uWorldSat.value = Math.min(sat, FE.quiet ? 0.6 : 1);
    FE.tierL += (FE.tier - FE.tierL) * (1 - Math.exp(-rdt * 0.8));   // 勢いの段＝光の状態（段が上がるほど日が差す。ゆっくりなじむ）
    FE.rayB *= Math.exp(-rdt * 1.6); FE.flareB *= Math.exp(-rdt * 2.5);   // 一拍で開いた光芒は約 1 秒で閉じる
    if (FE.sunT > 0) { FE.sunT += rdt; FE.sun = Math.min(1, FE.sunT / 2.4); FE.sun = FE.sun * FE.sun * (3 - 2 * FE.sun); }   // とどめの後：2.4 秒かけて日が差す
    post.shotGrade.expo = 1.15 * (1 + 0.035 * FE.tierL) * (1 + 0.10 * FE.sun); post.shotGrade.ray = (1 + 0.22 * FE.tierL) * (1 + 0.7 * FE.sun) + FE.rayB * flashK(); post.shotGrade.flare = 1 + FE.flareB * flashK() + 0.7 * FE.sun;
    if (!THEME.night) {
      // 宵（2戦目）：戦いの時間とともに夕方の終わり → 宵へ（太陽が沈み、陰は藍へ、窓と街灯の灯りが勝つ）。とどめの「日が差す」は宵では弱い名残の光
      if (EVE.on) { if (R.combat.debug().mode === 'fight') EVE.t += dt; const u = Math.min(1, EVE.t / EVE.dur); EVE.v = EVE.from + (EVE.to - EVE.from) * u * u * (3 - 2 * u); } else EVE.v = 0;
      const e = EVE.v; U.uEve.value = e;
      U.uSunCol.value.copy(BASEU.sun).multiplyScalar((1 - 0.78 * e) * (1 + 0.22 * FE.sun * (1 - 0.6 * e))); U.uSunCol.value.g *= 1 - 0.25 * e; U.uSunCol.value.b *= 1 - 0.3 * e;
      U.uSkyCol.value.copy(BASEU.sky).lerp(tmpC.setRGB(0.035, 0.05, 0.19), e); U.uWarmCol.value.copy(BASEU.warm).multiplyScalar(1 - 0.55 * e); U.uGndCol.value.copy(BASEU.gnd).multiplyScalar(1 - 0.35 * e);
      U.uEmis.value = BASEU.emis * (1 + 0.55 * e); U.uFogDen.value = BASEU.fog * (1 + 0.25 * e);
      if (e > 0 || EVE.was) { fitEnv(U); ESUN0.copy(ENV.sunCol); ERIM0.copy(ENV.rimCol); } EVE.was = e > 0;
      ENV.sunCol.copy(ESUN0).multiplyScalar(1 + 0.18 * FE.sun); ENV.rimCol.copy(ERIM0).multiplyScalar(1 + 0.35 * FE.sun);
      post.shotGrade.ray *= 1 - 0.75 * e; post.shotGrade.flare *= 1 - 0.7 * e; post.shotGrade.expo *= 1 + 0.12 * e;
    }
    U.uTime.value = R.time.real;
    fx.update(rdt, { hero, enemy: enemy.root.visible ? enemy : null, st: R.state, scale: R.time.scale });
    cam.update(rdt, hero, enemy); if (amb) amb.update(rdt);
    cityLod();
    R.ui.update(rdt);
    wipeTick(rdt);
    if (draw) { renderer.info.reset(); if (THEME.night && night && !L.noMirror) night.pre(scene, camera); post.render(scene, camera); L.frames++; L.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; }
  };
  L.travel = () => travel;
  L.FE = FE; L.post = post; L.fx = fx; L.cam = cam; L.amb = amb; L.hero = hero; L.enemy = enemy; L.ride = ride; L.inst = inst; L.world = world; L.renderer = renderer; L.camera = camera; L.scene = scene; L.THREE = THREE;
  L.mem = () => ({ theme: THEME.name, worldTexMB: +(world.stat.texBytes / 1048576).toFixed(1), skyMB: +((skyStat.bytes + (L.highClouds ? L.highClouds.bytes : 0)) / 1048576).toFixed(1), shadowMB: THEME.night ? 0 : +(SM * SM * 2 / 1048576).toFixed(1), rtMB: +((post.bytes + (THEME.night && night ? night.reflBytes : 0)) / 1048576).toFixed(1), heroAtlasMB: hero.stats().atlasMB, enemyAtlasMB: enemy.stats().atlasMB, enemiesHeld: Object.values(enemies).filter((e) => e && !e.disposed).length, thMapMB: 0.5, hero: hero.stats(), enemy: enemy.stats(), period: +P.toFixed(1), baked: !!world.stat.baked, q: QC && QC.name });
  // 隠れ率（docs/69 §6.2-6：人物を覆う効果は人物の画素の 10% 以下）：人物だけを白で描いた面と、効果だけを描いた面を小さな描画先に描き、人物の画素のうち効果の明るさが閾値を超える割合
  const occRT = new THREE.WebGLRenderTarget(480, 270, { type: THREE.HalfFloatType, depthBuffer: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  L.occ = (thr = 0.12) => {
    const vis = []; scene.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) vis.push([o, o.visible]); });
    const isChar = (o) => { let p = o; while (p) { if (p === hero.root || p === enemy.root || (hero.cloth && p === hero.cloth.group) || hero.streamers.some((x) => x.group === p)) return true; p = p.parent; } return false; };
    const isFx = (o) => { let p = o; while (p) { if (p === fx.group || (amb && p === amb.group)) return true; p = p.parent; } return false; };
    const read = () => { const b = new Uint16Array(480 * 270 * 4); renderer.readRenderTargetPixels(occRT, 0, 0, 480, 270, b); return b; };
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
    let ch = 0, cov = 0, cov2 = 0, dk = 0; for (let i = 0; i < 480 * 270; i++) { if (h2f(A[i * 4]) > 0.5) { ch++; const l = 0.2126 * h2f(B[i * 4]) + 0.7152 * h2f(B[i * 4 + 1]) + 0.0722 * h2f(B[i * 4 + 2]); if (l > thr) cov++; if (0.2126 * h2f(B2[i * 4]) + 0.7152 * h2f(B2[i * 4 + 1]) + 0.0722 * h2f(B2[i * 4 + 2]) > thr) cov2++; const ld = 0.2126 * h2f(D[i * 4]) + 0.7152 * h2f(D[i * 4 + 1]) + 0.0722 * h2f(D[i * 4 + 2]); if (ld < 0.7) dk++; } }
    return { charPx: ch, covered: cov, ratio: ch ? +(cov / ch).toFixed(4) : 0, ratioD: ch ? +(cov2 / ch).toFixed(4) : 0, darkRatio: ch ? +(dk / ch).toFixed(4) : 0, white: +post.comp.uWhite.value.toFixed(2), tell: !!(R.state.tell), mode: R.combat.debug().mode };
  };
  // 入れる：?autostart ならすぐ始める。そうでなければタイトル
  const D0 = Q.has('duel') ? Math.max(1, Math.min(ROUNDS.length, +Q.get('duel') | 0)) - 1 : 0;   // 検証用：?duel=2|3 でその戦いから（用意＝相手と区画を先に整える）
  if (D0 > 0) { say('次の戦いを用意しています…'); await prepare(D0); }
  if (Q.has('autostart') || D0 > 0) { R.combat.start(1); if (D0 > 0) R.combat.gotoDuel(D0); } else R.combat.toTitle();
  L.ready = true;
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
    if (AUTO.noGain >= 2) { applyQ(Math.max(0, QC.level - 2)); AUTO.on = false; AUTO.log.push({ t: +R.time.real.toFixed(1), stop: 'no-gain', back: QC.name, med }); try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: QC.level, t: Date.now() })); } catch (e) { /* 無い */ } return; }   // 下げても速くならない＝描く重さではない（30fps 上限など）。下げた2段を戻して止める
    if (QC.level >= LADDER.length - 1) { AUTO.on = false; AUTO.log.push({ t: +R.time.real.toFixed(1), stop: 'bottom', med }); return; }
    AUTO.lastMed = med; applyQ(QC.level + 1); AUTO.hold = 2.5; AUTO.log.push({ t: +R.time.real.toFixed(1), med: +med.toFixed(1), to: QC.name });
    try { localStorage.setItem('slice.autoq', JSON.stringify({ lv: QC.level, t: Date.now() })); } catch (e) { /* 覚えられなくても動く */ }
  };
  const loop = (now) => { const ms = now - last; last = now; acc += ms; n++; worst = Math.max(worst, ms);
    L.tick(Math.min(0.05, ms / 1000)); L.autoFeed(ms);
    if (acc > 500 && Q.has('stats')) { const i = L.info || {}, m = L.mem(); hud.textContent = `fps ${(n * 1000 / acc).toFixed(0)}  最悪 ${worst.toFixed(0)}ms  画質 ${QC.name}${AUTO.on ? '（自動）' : ''}\n描画 ${i.calls}  三角形 ${i.tris}\n絵 ${m.worldTexMB}+空${m.skyMB}+影${m.shadowMB}+人物${(m.heroAtlasMB + m.enemyAtlasMB).toFixed(0)}MB 描画先 ${m.rtMB}MB\n${L.size[0]}×${L.size[1]}  ${R.state.phase}`; acc = 0; n = 0; worst = 0; }
    if (!L.manual) requestAnimationFrame(loop); };
  L.manual = Q.has('manual');
  if (!L.manual) requestAnimationFrame(loop);
})().catch((e) => { document.getElementById('err').textContent += (e.stack || e) + '\n'; console.error(e); });
