// 絵の実験室（docs/69 §6.2 の1週目）。ゲームは載せない。固定カメラ10枚の「基準の絵」で詰める。
// URL：?theme=night（2つ目の区画：雨の夜。既定は夕方） ?shot=1..10  ?nagi（棒の代役の代わりに lab_char のナギを置く。VRM を外から読む）  ?stats  ?a=0 ?b=0 ?c=0（密度の案の切替） ?flat（描き込みなし） ?nopost（フィルター落とし） ?dbg（検査用） ?msaa=0..4 ?dpr=
import * as THREE from 'three';
import { U, sunDir, depthMat, NIGHT } from './mat.js';
import { bakeSky, makeDome, makeNoise } from './sky.js';
import { buildWorld } from './world.js';
import { makePost } from './post.js';

const Q = new URLSearchParams(location.search), flag = (k, d) => (Q.has(k) ? Q.get(k) !== '0' : d);
const opt = { a: flag('a', true), b: flag('b', true), c: flag('c', true), fig: flag('fig', !Q.has('nagi')), nagi: flag('nagi', false), flat: flag('flat', false), nopost: flag('nopost', false), night: NIGHT, msaa: Q.has('msaa') ? +Q.get('msaa') : 4, fxaa: flag('fxaa', true) };
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false, depth: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; renderer.autoClear = true;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 6000);
const L = { t: 0, shot: 1, ready: false, opt };
window.__lab = L;

async function loadGlb() {   // (B) bpy で作った glTF。無ければ使わない
  if (!opt.b) return null;
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync('assets/lab_b.glb'); const houses = [], props = [];
    gltf.scene.updateMatrixWorld(true);
    const all = {};
    gltf.scene.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const c = g.attributes.color; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.pow(c.getX(i), 2.2), Math.pow(c.getY(i), 2.2), Math.pow(c.getZ(i), 2.2)); g.computeBoundingBox(); const bb = g.boundingBox; all[o.name] = { geo: g, w: bb.max.x - bb.min.x, h: bb.max.y, d: bb.max.z - bb.min.z, name: o.name }; });
    for (const k of Object.keys(all).sort()) { if (/_lit$/.test(k)) continue; const it = all[k]; it.lit = all[k + '_lit'] ? all[k + '_lit'].geo : null; (/^house/.test(k) ? houses : props).push(it); }
    return houses.length ? { houses, props } : null;
  } catch (e) { console.warn('[lab] glb なし：' + e.message); return null; }
}

const SHOTS = (W) => {
  const shop = W.lots.find((l) => l.side < 0 && l.kind === 'shop' && l.zc < -5 && l.zc > -60) || W.lots.find((l) => l.kind !== 'house' && l.side < 0) || W.lots[3];
  return [
    { name: '01_chase', note: '追走の基準（広角・地平線は下4割）', pos: [0.95, 1.75, -1.2], look: [0.25, 4.9, -30], fov: 55 },
    { name: '02_low_backlight', note: 'ローアングルの逆光', pos: [-0.7, 0.24, -17], look: [0.9, 3.4, -60], fov: 58 },
    { name: '03_tele', note: '望遠の圧縮', pos: [-1.0, 1.55, 20], look: [1.9, 6.6, -70], fov: 9.5, g: { expo: 0.9, ray: 0.25, flare: 0.45 } },
    { name: '04_ultrawide_sky', note: '超広角の空', pos: [0.2, 1.3, -30], look: [0.7, 15, -60], fov: 100 },
    { name: '05_close', note: '寄り（店先の描き込み）', pos: [shop.xs + 3.6, 1.45, shop.zc + 3.4], look: [shop.xs, 1.6, shop.zc - 1.0], fov: 38 },
    { name: '06_crossing', note: '踏切', pos: [-1.3, 1.25, -56.5], look: [1.4, 2.7, -72], fov: 50 },
    { name: '07_wires_up', note: '見上げる電線と雲', pos: [-1.2, 1.5, -18], look: [-2.2, 10.5, -27], fov: 66 },
    { name: '08_side', note: '側面（逆光でない向き＝失敗側の確認）', pos: [2.6, 1.6, -29], look: [-3.3, 2.6, -35], fov: 58 },
    { name: '09_road_puddle', note: '路面の照りと水たまり', pos: [0.5, 0.42, -38], look: [0.7, 1.0, -62], fov: 44 },
    { name: '10_reverse', note: '振り返り（順光＝失敗側の確認）', pos: [0.3, 1.7, -55], look: [-0.4, 3.4, 0], fov: 55 },
  ];
};

(async function boot() {
  const glb = await loadGlb();
  const noiseTex = makeNoise(); const skyStat = NIGHT ? bakeSky(renderer, 1024, 512) : bakeSky(renderer);   // 夜の雲は柔らかいので焼く絵は 1/4 の面積
  const world = buildWorld(opt, glb); scene.add(world.root); scene.add(makeDome());
  U.uFlat.value = opt.flat ? 1 : 0;
  // 影の地図：街は動かないので起動時に1回だけ描く（毎コマの費用は読むだけ）。深度は 16bit（700m の範囲で約1cm。偏り 0.0009＝約0.6m より十分細かい）
  // 夜は直射が無い（雨雲）ので影の地図を作らない（12MB 減る）
  const SM = NIGHT ? 0 : 2048, srt = NIGHT ? null : new THREE.WebGLRenderTarget(SM, SM, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedShortType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  if (!NIGHT) { const c = new THREE.Vector3(0, 8, -80), cam = new THREE.OrthographicCamera(-48, 48, 34, -34, 1, 700); cam.position.copy(c).addScaledVector(sunDir, 330); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const saved = []; scene.traverse((o) => { if (o.isMesh) { saved.push([o, o.material, o.visible]); if (o.userData.cast && o.userData.depth) o.material = o.userData.depth; else o.visible = false; } });
    renderer.setRenderTarget(srt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    for (const [o, m, v] of saved) { o.material = m; o.visible = v; }
    U.uShadowMap.value = srt.depthTexture; U.uShadowMat.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uShadowTexel.value.set(1 / SM, 1 / SM); }
  let nagi = null;
  if (opt.nagi) { try { const { placeNagi } = await import('./nagi_stage.js'); nagi = await placeNagi(scene, world, { url: Q.get('vrm') || undefined, atlas: Q.has('nagiAtlas') ? +Q.get('nagiAtlas') : 2048 }); } catch (e) { console.warn('[lab] ナギを置けなかった：' + (e.message || e)); } }
  L.nagi = nagi;
  const post = makePost(renderer, opt);
  let night = null;
  if (NIGHT) { const { setupNight } = await import('./night.js'); night = setupNight({ renderer, scene, world }); post.nightExpo = Q.has('nexpo') ? +Q.get('nexpo') : 0.66; if (Q.has('norain')) U.uRain.value = 0; }
  L.night = night;
  const shots = SHOTS(world); L.shots = shots;
  if (nagi) shots.push({ name: '11_nagi_back', note: 'ナギの追走（寄り）', pos: [1.25, 1.45, -4.2], look: [0.45, 1.05, -7.6], fov: 34 }, (() => { const h = nagi.SHARED.uHeadPos.value, f = nagi.SHARED.uHeadF.value.clone(); f.y = 0; f.normalize(); const sd = new THREE.Vector3(-f.z, 0, f.x); const p = h.clone().addScaledVector(f, 1.5).addScaledVector(sd, 0.45); p.y = h.y - 0.05; return { name: '12_nagi_face', note: 'ナギの顔（顔が画面の高さの約1/3。逆光の中の読み）', pos: [p.x, p.y, p.z], look: [h.x, h.y - 0.1, h.z], fov: 24 }; })());
  const dprMax = Q.has('dpr') ? +Q.get('dpr') : 2;
  const resize = () => { const dpr = Math.min(window.devicePixelRatio || 1, dprMax), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); renderer.setPixelRatio(1); renderer.setSize(w, h, false); post.resize(w, h); if (night) night.resize(w, h); camera.aspect = w / h; world.meshes.wire.material.uniforms.uRes.value.set(w, h); L.size = [w, h]; };
  L.setShot = (n) => { const s = shots[(n - 1 + shots.length) % shots.length]; L.shot = n; camera.position.set(...s.pos); camera.lookAt(...s.look); const asp = camera.aspect; camera.fov = asp < 1.9 ? s.fov : 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * (16 / 9) / Math.min(asp, 2.0) * 1.0) * 180 / Math.PI * 1.0; if (asp >= 1.9) camera.fov = s.fov * 0.9; camera.updateProjectionMatrix(); const gr = s.g || {}; post.shotGrade = { expo: gr.expo ?? 1.15, ray: gr.ray ?? 1, flare: gr.flare ?? 1 }; document.getElementById('tip').textContent = Q.has('stats') ? `${n}. ${s.note}（タップで次へ）` : ''; };
  L.frame = (t) => { L.t = t; U.uTime.value = t; if (nagi) nagi.tick(t); U.uDbg.value = Q.has('dbg') ? 1 : 0; renderer.info.reset(); if (night) night.pre(scene, camera); post.render(scene, camera); L.info = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geoTris: world.stat.tris, tex: renderer.info.memory.textures, texMB: +(world.stat.texBytes / 1048576).toFixed(1), skyMB: +(skyStat.bytes / 1048576).toFixed(1), shadowMB: +(SM * SM * 3 / 1048576).toFixed(1), rtMB: +((post.bytes + (night ? night.reflBytes : 0)) / 1048576).toFixed(1), theme: NIGHT ? 'night' : 'dusk', size: L.size, glb: !!glb, nagi: nagi ? nagi.stats() : null }; return L.info; };
  L.post = post; L.U = U; L.skyStat = skyStat; L.renderer = renderer; L.camera = camera; L.world = world;
  resize(); addEventListener('resize', () => { resize(); L.setShot(L.shot); });
  L.setShot(Q.has('shot') ? +Q.get('shot') : 1);
  canvas.addEventListener('pointerdown', () => L.setShot(L.shot % shots.length + 1));
  const hud = document.getElementById('hud'); if (Q.has('stats')) hud.style.display = 'block';
  let last = performance.now(), acc = 0, n = 0, fps = 0, worst = 0;
  const loop = (now) => { const dt = now - last; last = now; acc += dt; n++; worst = Math.max(worst, dt); if (acc > 500) { fps = n * 1000 / acc; if (Q.has('stats')) { const i = L.info || {}; hud.textContent = `fps ${fps.toFixed(0)}  最悪 ${worst.toFixed(0)}ms\n描画 ${i.calls}  三角形 ${i.tris}\n絵 ${i.texMB}+空${i.skyMB}+影${i.shadowMB}MB  描画先 ${i.rtMB}MB\n${L.size[0]}×${L.size[1]}  msaa${opt.msaa}  shot ${L.shot}`; } acc = 0; n = 0; worst = 0; }
    L.frame(now / 1000); if (!L.manual) requestAnimationFrame(loop); };
  L.frame(0); L.ready = true;
  if (!Q.has('manual')) requestAnimationFrame(loop);
})().catch((e) => { document.getElementById('err').textContent += (e.stack || e) + '\n'; console.error(e); });
