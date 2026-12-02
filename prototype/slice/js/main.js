// main.js（縦切り）：夕方の一本道（prototype/lab の街・空・水たまり・後処理）の上で、ride の戦闘（combat.js）をナギと定速会で遊ぶ。docs/75。
// 世界：街の区間（約 185m）を3つ並べ、カメラが通り過ぎた区間を先へ送る（影の地図は元の区間だけを描き、材質が z を折り返して読む）。地面と道は長く一枚で敷く（水たまりは世界座標のノイズなので継ぎ目が無い）。遠景の板は二人と一緒に進む。
// 人物と効果とカメラは「乗り物の座標」（ride＝主人公が原点、相手は +x）に置き、ride を街の中で -z へ進める。combat.js の座標（主人公＝原点）はそのまま使える。
import * as THREE from 'three';
import { U, sunDir } from './mat.js';
import { bakeSky, makeDome, makeNoise } from './sky.js';
import { buildWorld } from './world.js';
import { makePost } from './post.js';
import { linkFx } from './shade.js';
import { makeChar, fitEnv, VRM_URLS } from './chars.js';
import { makeFx, COL, SHADOW } from './fx.js';
import { makeCam } from './cam.js';

window.THREE = window.THREE || THREE;   // combat.js は window.THREE で作業用のベクトルを作る
const R = window.RIDE, Q = R.query, flag = (k, d) => (Q.has(k) ? Q.get(k) !== '0' : d);
const opt = { a: true, b: true, c: true, wrap: true, roadLen: 3200, nopost: flag('nopost', false), msaa: Q.has('msaa') ? +Q.get('msaa') : 4, fxaa: true };
const host = document.getElementById('game'), canvas = document.createElement('canvas'); host.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.1, 6000);
const L = window.__slice = { ready: false, opt, R, U, frames: 0, log: [] };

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
  const glb = await loadGlb();
  makeNoise(); const skyStat = bakeSky(renderer);
  const world = buildWorld(opt, glb); scene.add(world.root); scene.add(makeDome());
  // ── 街の区間を分けて、繰り返す ──
  const P = world.period, Z0 = world.zStart, cityKeys = ['f0', 'f1', 'p', 'fol', 'wire'];
  const boards = new THREE.Group(); scene.add(boards); [...world.root.children].filter((m) => m.userData.board).forEach((m) => boards.add(m));
  const inst = [new THREE.Group()]; scene.add(inst[0]); cityKeys.forEach((k) => world.meshes[k] && inst[0].add(world.meshes[k]));
  for (let i = 1; i < 3; i++) { const g = new THREE.Group(); g.position.z = -P * i; cityKeys.forEach((k) => { const m0 = world.meshes[k]; if (!m0) return; const m = new THREE.Mesh(m0.geometry, m0.material); m.renderOrder = m0.renderOrder; m.frustumCulled = m0.frustumCulled; m.userData = m0.userData; g.add(m); }); inst.push(g); scene.add(g); }
  // 影の地図：元の区間だけ（lab と同じ。街は動かないので起動時に1回）。材質は z を区間へ折り返して読む
  const SM = 2048, srt = new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  { inst[1].visible = inst[2].visible = false; const c = new THREE.Vector3(0, 8, -80), cam = new THREE.OrthographicCamera(-48, 48, 34, -34, 1, 700); cam.position.copy(c).addScaledVector(sunDir, 330); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); if (o.userData.cast && o.userData.depth) o.material = o.userData.depth; else o.visible = false; } });
    renderer.setRenderTarget(srt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; } inst[1].visible = inst[2].visible = true;
    U.uShadowMap.value = srt.depthTexture; U.uShadowMat.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uShadowTexel.value.set(1 / SM, 1 / SM); U.uWrap.value.set(Z0, P); }

  // ── 乗り物の座標と人物 ──
  const LANE = -0.75, START = 12;
  const ride = new THREE.Group(); ride.position.set(LANE, 0, START); scene.add(ride); ride.updateMatrixWorld(true);
  fitEnv(U); linkFx(U);
  const vurl = (k) => Q.get('vrm' + k) || VRM_URLS[k];
  document.getElementById('load').textContent = '人物を読み込んでいます…（約30MB）';
  const [hero, enemy] = await Promise.all([makeChar({ url: vurl('B'), role: 'hero', parent: ride }), makeChar({ url: vurl('A'), role: 'enemy', parent: ride })]);
  enemy.root.visible = false; enemy.root.position.set(1.9, 0, -11);
  document.getElementById('load').remove();
  const post = makePost(renderer, opt), fx = makeFx({ scene, ride, camera, MU: U }), cam = makeCam(camera, ride);
  if (flag('nodark', false)) { SHADOW.spark = 0; SHADOW.flare = 0; }   // 比較用：翳りの板なし（加算だけ＝原理18 の直しの前）
  // 斬りの振りが始まった瞬間に刃の光の帯を出す（当たりは 35〜80ms 後。帯の色は当たりで決まる）
  { const pl = hero.play; hero.play = (n, o) => { pl(n, o); if (n === 'slash' || n === 'finisher') fx.trailStart(COL.warm, n === 'finisher' ? 0.28 : 0.22, 0.55); }; }

  // ── 手応え（後処理の量。実時間で減衰）──
  const FE = { kick: 0, kickD: 0.1, kickT: 9, white: 0, whiteF: 0, whiteT: 9, shade: 0, shadeT: 9, shadeD: 0.1, tint: 0, tintT: 9, tintD: 0.12, satK: 1, satT: 9, satD: 0, satR: 0.18, lastWhite: -9, tier: 0, tierL: 0, quiet: 0, whiteFrames: 0 };
  const kick = (a, d) => { FE.kick = a; FE.kickD = d; FE.kickT = 0; };
  const shade = (a, d) => { if (a >= FE.shade * Math.max(0, 1 - FE.shadeT / FE.shadeD)) { FE.shade = a; FE.shadeD = d; FE.shadeT = 0; } };
  const impact = (mode, frames) => {
    const now = R.time.real;
    if (mode === 'invert') { if (now - FE.lastWhite < 0.5) { kick(0.6, 0.12); return; } FE.lastWhite = now; FE.white = 1; FE.whiteF = Math.min(2, frames || 2); FE.whiteT = 0; shade(0.16, 0.5); return; }   // 一拍：逆光の白飛び（1〜2コマ）→ 間（少し翳る）
    if (mode === 'white') { kick(0.45, 0.12); return; }   // 弾き：露出が一瞬跳ねる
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
      impactBurst: (p, c) => { fx.flare(p, c, 0.34, 0.13, 1.2); fx.lightAt(p, c, 0.22, 0.18); return true; },
      slashArc: (a, b, c) => { const m = a.clone().lerp(b, 0.5); fx.flare(m, c, 0.4, 0.14, 0.8); },
      dust: (p) => fx.dust(p),
    },
    impact, shake: (a, t) => cam.shakeBy(a, t), speedLines: () => {}, flash: (c, a) => { FE.tint = Math.min(0.5, (a || 0.14) * 2.2); FE.tintT = 0; },
  };
  R.char = { createHero: () => hero, createEnemy: () => enemy };
  R.hero = hero;
  // 出来事 → 光
  R.bus.on('parry', (d) => { const p = hero.chest(new THREE.Vector3()).lerp(enemy.chest(new THREE.Vector3()), 0.5); p.y += 0.12; if (d && d.perfect) fx.lightAt(p, COL.white, 0.25, 0.3); });   // 一拍：フレアは増やさず（人物を覆う）、接点の光を強く長く
  R.bus.on('slash', (d) => { if (!d) return; fx.trailTint(d.hit ? COL.gold : COL.ice, d.hit ? (d.charged ? 1.6 : 1.15) : 0.5, d.charged ? 0.26 : 0.2); });
  R.bus.on('stagger', () => { enemy.desatT = 0.25; });
  R.bus.on('gapclose', () => { enemy.desatT = 0; });
  R.bus.on('break', () => { enemy.desatT = 0.5; });
  R.bus.on('finisher:slash', () => { const p = enemy.chest(new THREE.Vector3()); fx.finLine(p, 1, 1.0); FE.quiet = 1; });
  R.bus.on('finisher:resume', () => { FE.quiet = 0; });
  R.bus.on('tier', (d) => { FE.tier = d.value; });
  R.bus.on('duel:start', () => { enemy.desatT = 0; FE.quiet = 0; });
  R.bus.on('stage:clear', () => { cam.go('win', { k: 1.2 }); });
  R.bus.on('gameover', () => { cam.go('run', { k: 1.5 }); });
  R.ui.init(document.getElementById('ui')); if (R.audio.init) R.audio.init(); R.combat.init({ host });
  host.addEventListener('pointerdown', () => { if (R.audio.unlock) R.audio.unlock(); }, { passive: true });

  // ── 大きさ ──
  const dprMax = Q.has('dpr') ? +Q.get('dpr') : 2;
  const resize = () => { const dpr = Math.min(window.devicePixelRatio || 1, dprMax), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.resize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); world.meshes.wire.material.uniforms.uRes.value.set(w, h); fx.setRes(w, h); L.size = [w, h]; };
  resize(); addEventListener('resize', resize);
  post.shotGrade = { expo: 1.15, ray: 1, flare: 1 };

  // ── 毎コマ ──
  let travel = 0;
  const tmp = new THREE.Vector3();
  R.speedMul = 1;
  L.tick = (rdt, draw = true) => {
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    travel += dt * R.cfg.speed * (R.speedMul || 1); ride.position.z = START - travel; ride.updateMatrixWorld(true);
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
    post.shotGrade.expo = 1.15 * (1 + 0.035 * FE.tierL); post.shotGrade.ray = 1 + 0.22 * FE.tierL;
    U.uTime.value = R.time.real;
    fx.update(rdt, { hero, enemy: enemy.root.visible ? enemy : null, st: R.state, scale: R.time.scale });
    cam.update(rdt, hero, enemy);
    R.ui.update(rdt);
    if (draw) { renderer.info.reset(); post.render(scene, camera); L.frames++; L.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }; }
  };
  L.travel = () => travel;
  L.FE = FE; L.post = post; L.fx = fx; L.cam = cam; L.hero = hero; L.enemy = enemy; L.ride = ride; L.inst = inst; L.world = world; L.renderer = renderer; L.camera = camera; L.scene = scene; L.THREE = THREE;
  L.mem = () => ({ worldTexMB: +(world.stat.texBytes / 1048576).toFixed(1), skyMB: +(skyStat.bytes / 1048576).toFixed(1), shadowMB: +(SM * SM * 3 / 1048576).toFixed(1), rtMB: +(post.bytes / 1048576).toFixed(1), heroAtlasMB: hero.stats().atlasMB, enemyAtlasMB: enemy.stats().atlasMB, hero: hero.stats(), enemy: enemy.stats(), period: +P.toFixed(1) });
  // 隠れ率（docs/69 §6.2-6：人物を覆う効果は人物の画素の 10% 以下）：人物だけを白で描いた面と、効果だけを描いた面を小さな描画先に描き、人物の画素のうち効果の明るさが閾値を超える割合
  const occRT = new THREE.WebGLRenderTarget(480, 270, { type: THREE.HalfFloatType, depthBuffer: true });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  L.occ = (thr = 0.12) => {
    const vis = []; scene.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) vis.push([o, o.visible]); });
    const isChar = (o) => { let p = o; while (p) { if (p === hero.root || p === enemy.root || (hero.cloth && p === hero.cloth.group) || hero.streamers.some((x) => x.group === p)) return true; p = p.parent; } return false; };
    const isFx = (o) => { let p = o; while (p) { if (p === fx.group) return true; p = p.parent; } return false; };
    const read = () => { const b = new Uint16Array(480 * 270 * 4); renderer.readRenderTargetPixels(occRT, 0, 0, 480, 270, b); return b; };
    const h2f = THREE.DataUtils.fromHalfFloat;
    renderer.setClearColor(0x000000, 1);
    for (const [o] of vis) o.visible = isChar(o) && !o.userData.isLine && vis.find((x) => x[0] === o)[1];
    scene.overrideMaterial = white; renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null; const A = read();
    for (const [o, v] of vis) o.visible = isFx(o) && v;
    const dome = scene.children.find((c) => c.isMesh && c.renderOrder === 10); if (dome) dome.visible = false;
    renderer.setRenderTarget(occRT); renderer.clear(); renderer.render(scene, camera); const B = read();
    // 翳りの板（乗算）が人物を沈める割合：白地に翳りの板だけを描き、人物の画素のうち 0.7 倍より暗くなった割合
    const isDark = (o) => o.material && o.material.blendDst === THREE.SrcColorFactor;
    // 翳りの板は遠平面の深さで深度テストするので、先に街と人物の深さだけを書く（色は書かない）
    for (const [o, v] of vis) o.visible = !isFx(o) && v; if (dome) dome.visible = false;
    renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(occRT); renderer.clear(); scene.overrideMaterial = depthOnly; renderer.render(scene, camera); scene.overrideMaterial = null;
    for (const [o, v] of vis) o.visible = isFx(o) && isDark(o) && v;
    const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = ac; const D = read(); renderer.setClearColor(0x000000, 1);
    for (const [o, v] of vis) o.visible = v; if (dome) dome.visible = true; renderer.setRenderTarget(null);
    let ch = 0, cov = 0, dk = 0; for (let i = 0; i < 480 * 270; i++) { if (h2f(A[i * 4]) > 0.5) { ch++; const l = 0.2126 * h2f(B[i * 4]) + 0.7152 * h2f(B[i * 4 + 1]) + 0.0722 * h2f(B[i * 4 + 2]); if (l > thr) cov++; const ld = 0.2126 * h2f(D[i * 4]) + 0.7152 * h2f(D[i * 4 + 1]) + 0.0722 * h2f(D[i * 4 + 2]); if (ld < 0.7) dk++; } }
    return { charPx: ch, covered: cov, ratio: ch ? +(cov / ch).toFixed(4) : 0, darkRatio: ch ? +(dk / ch).toFixed(4) : 0, white: +post.comp.uWhite.value.toFixed(2), tell: !!(R.state.tell), mode: R.combat.debug().mode };
  };
  // 入れる：?autostart ならすぐ始める。そうでなければタイトル
  if (Q.has('autostart')) R.combat.start(1); else R.combat.toTitle();
  L.ready = true;
  const hud = document.getElementById('stats'); if (Q.has('stats')) hud.style.display = 'block';
  let last = performance.now(), acc = 0, n = 0, worst = 0;
  const loop = (now) => { const ms = now - last; last = now; acc += ms; n++; worst = Math.max(worst, ms);
    L.tick(Math.min(0.05, ms / 1000));
    if (acc > 500 && Q.has('stats')) { const i = L.info || {}, m = L.mem(); hud.textContent = `fps ${(n * 1000 / acc).toFixed(0)}  最悪 ${worst.toFixed(0)}ms\n描画 ${i.calls}  三角形 ${i.tris}\n絵 ${m.worldTexMB}+空${m.skyMB}+影${m.shadowMB}+人物${(m.heroAtlasMB + m.enemyAtlasMB).toFixed(0)}MB 描画先 ${m.rtMB}MB\n${L.size[0]}×${L.size[1]}  ${R.state.phase}`; acc = 0; n = 0; worst = 0; }
    if (!L.manual) requestAnimationFrame(loop); };
  L.manual = Q.has('manual');
  if (!L.manual) requestAnimationFrame(loop);
})().catch((e) => { document.getElementById('err').textContent += (e.stack || e) + '\n'; console.error(e); });
