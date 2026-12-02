// lab.js：人物の実験室の本体。場面（夕方の逆光の単純な背景）、人物の読み込み（VRM／bpy 製 glb）、小物（板・刀・マフラー）、揺れ物、撮影用の API（window.LAB）。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { ENV, SHARED, celMat, outlineOf } from './shade.js';
import { Rig, ANIMS, sample, mk, lerpPose, easeOut } from './motion.js';
import { buildNagiCached } from './cache.js';
import { Cloth } from './cloth.js';
import { RIVALS } from './rivals.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const qs = new URLSearchParams(location.search), V = (x, y, z) => new THREE.Vector3(x, y, z);
const RV = RIVALS[qs.get('role')] || null;   // ?role=neko（猫足）| mufu（無風）。rivals.js。無しならナギ
const WHO = qs.get('who') || 'vrm', VRM_URL = qs.get('vrm') || (RV ? RV.url : 'https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/stable/AvatarSample_B.vrm'), RAW = qs.has('raw');   // 既定は pixiv の見本 AvatarSample_B（第三者の写し。リポジトリには置かない）。?raw で作り替えなし
const IDLE = RV ? RV.anims + 'ride' : 'idle';   // 待機の動作（相手は板の上の構え）
const st = { anim: qs.get('anim') || (RV ? RV.anims + 'ride' : 'idle'), fps: qs.has('fps') ? +qs.get('fps') : 0, t: 0, cam: qs.get('cam') || 'full', bloom: !qs.has('nobloom'), paused: false, auto: !qs.has('anim') };

// ───────── 描画 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 600);
const size = renderer.getDrawingBufferSize(new THREE.Vector2());
const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(size.clone(), 0.24, 0.5, 1.2); composer.addPass(bloom); composer.addPass(new OutputPass());
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

// ───────── 場面：夕方の逆光 ─────────
function buildWorld() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: ENV.skyTop }, uMid: { value: ENV.skyMid }, uHor: { value: ENV.skyHor }, uSun: { value: ENV.sunDir } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 uTop, uMid, uHor, uSun; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*n2(p); p = p*2.03 + 7.1; a *= .5; } return s; }
      void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.);
        vec3 c = mix(uHor, uMid, smoothstep(0., .22, y)); c = mix(c, uTop, smoothstep(.14, .7, y));
        float sd = max(dot(d, uSun), 0.);
        c += vec3(1.4,.75,.35)*pow(sd, 6.)*.3 + vec3(2.2,1.5,.9)*pow(sd, 60.)*.4 + vec3(9.,7.,4.5)*smoothstep(.9992, .9996, sd);
        // 雲：水平に流れる層。太陽側の下の縁が焼ける
        vec2 uv = d.xz/(d.y + .12)*vec2(.55, 1.6); float cl = smoothstep(.5, .78, fbm(uv + 3.))*smoothstep(.02, .16, d.y)*(1. - smoothstep(.5, .9, d.y));
        float cl2 = smoothstep(.5, .78, fbm(uv + 3. + vec2(0., .22)));
        vec3 cc = mix(vec3(.50,.36,.56), vec3(1.7,.95,.62), clamp((cl - cl2)*2.2 + .25 + pow(sd, 3.)*.5, 0., 1.));
        c = mix(c, cc, cl*.85);
        gl_FragColor = vec4(c, 1.); }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(ENV.fog, 20, 170);
  // 路面：夕日が道の先から照り返す
  const road = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShaderMaterial({ uniforms: { uSun: { value: ENV.sunDir }, uFog: { value: ENV.fog } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uSun, uFog; varying vec3 vW;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec3 V = normalize(cameraPosition - vW); float ax = abs(vW.x - 1.); float sh = exp(-(pow(vW.x*1.6, 2.) + pow((vW.z - .1)*1.1, 2.)))*.55 + exp(-(pow((vW.x - (vW.z)*.5)*2.2, 2.) + pow(max(vW.z - .2, 0.)*.5, 2.)))*smoothstep(-.3, .5, vW.z)*.4;
        float rd = 1. - smoothstep(4.2, 4.3, ax);
        vec3 c = mix(vec3(.25,.20,.27), vec3(.19,.16,.25), n2(vW.xz*vec2(3., .6))*.6 + n2(vW.xz*17.)*.25);          // アスファルト（陰の色は青紫）
        c = mix(mix(vec3(.20,.21,.16), vec3(.34,.26,.17), n2(vW.xz*.7))*(.8 + .4*n2(vW.xz*5.)), c, rd);                                                    // 路肩の草地
        float ln = (1. - smoothstep(.06, .08, abs(ax - 3.9))) + (1. - smoothstep(.06,.08, abs(vW.x - 1.)))*step(.5, fract(vW.z/6.));
        c = mix(c, vec3(.72,.62,.64), ln*rd*.8);
        vec3 R = reflect(-V, vec3(0.,1.,0.)); float sp = pow(max(dot(R, uSun), 0.), 26.);                              // 逆光の照り返し
        c += vec3(1.5,.8,.4)*sp*(.3 + .7*n2(vW.xz*vec2(9., 1.5)))*rd*.6 + vec3(.5,.24,.12)*pow(max(dot(R, uSun), 0.), 5.)*.12;
        c *= 1. - sh; float d = length(cameraPosition - vW); c = mix(c, uFog, smoothstep(20., 170., d)*.9);
        gl_FragColor = vec4(c, 1.); }` }));
  road.rotation.x = -Math.PI / 2; scene.add(road);
  // 逆光の影絵：電柱・電線・ガードレール・遠くの家並み（箱。あくまで「単純な背景」）
  const sil = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]) }), mPole = sil([0.16, 0.13, 0.22]), mHouse = sil([0.2, 0.15, 0.25]), mRail = sil([0.62, 0.5, 0.52]);
  const add = (g, m, x, y, z, ry) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; scene.add(o); return o; };
  const gPole = new THREE.CylinderGeometry(0.11, 0.14, 9, 8), gArm = new THREE.BoxGeometry(1.9, 0.09, 0.09), gPost = new THREE.BoxGeometry(0.07, 0.75, 0.07), gBeam = new THREE.BoxGeometry(0.05, 0.22, 4);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) { const z = 6 - i * 19; add(gPole, mPole, -4.1, 4.5, z); add(gArm, mPole, -4.1, 8.2, z); add(gArm, mPole, -4.1, 7.5, z);
    if (i < 8) for (const dx of [-0.8, 0, 0.8]) { const pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(V(-4.1 + dx, 8.25 - Math.sin(u * Math.PI) * 0.55, z - u * 19)); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: mPole.color }))); } }
  for (let i = 0; i < 44; i++) { const z = 10 - i * 4; add(gPost, mRail, 6.0, 0.37, z); add(gBeam, mRail, 6.0, 0.6, z - 2); }
  for (let i = 0; i < 26; i++) { const w = 5 + rnd() * 6, h = 2.6 + rnd() * 3.2, d = 6 + rnd() * 5, sd = i % 2 ? 1 : -1; add(new THREE.BoxGeometry(w, h, d), mHouse, sd > 0 ? 18 + rnd() * 14 : -40 - rnd() * 30, h / 2, 12 - (i >> 1) * 13 - rnd() * 4);
    if (rnd() > 0.4) { const r = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 1.6, 4), mHouse); r.position.set(scene.children[scene.children.length - 1].position.x, h + 0.8, scene.children[scene.children.length - 1].position.z); r.rotation.y = Math.PI / 4; r.scale.z = d / w; scene.add(r); } }
}

// ───────── 小物 ─────────
function loft(rings, closed) {   // rings：[ [Vector3...] ]（各輪は同じ点数）。滑らかな法線
  const n = rings[0].length, pos = [], idx = []; rings.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  if (closed) { const c0 = pos.length / 3; let m = V(0, 0, 0); rings[0].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c0, j, (j + 1) % n);
    const c1 = c0 + 1, L = rings.length - 1; m = V(0, 0, 0); rings[L].forEach((p) => m.add(p)); m.multiplyScalar(1 / n); pos.push(m.x, m.y, m.z); for (let j = 0; j < n; j++) idx.push(c1, L * n + (j + 1) % n, L * n + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function withLine(mesh, w) { const g = new THREE.Group(); g.add(mesh); g.add(outlineOf(mesh, mesh.material, w)); return g; }
function buildBoard(s, pal) {   // pal：{deck, stripe}（相手の板の色）   // デッキ・トラック・車輪を1つの形に（頂点色）。描画は本体1回＋線1回
  const g = new THREE.Group(), L = 0.84 * s, W = 0.215 * s, rings = [], geos = [];
  const col = (geo, hex) => { geo = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } const o = new THREE.BufferGeometry(); o.setAttribute('position', geo.attributes.position); o.setAttribute('normal', geo.attributes.normal); o.setAttribute('color', new THREE.BufferAttribute(a, 3)); o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geos.push(o); };
  for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1, x = u * L / 2, ed = Math.max(0, Math.abs(u) - 0.72) / 0.28, w = W / 2 * Math.sqrt(Math.max(0.04, 1 - Math.pow(ed, 2.4))), y = ed * ed * 0.055 * s, r = [];
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, cz = Math.cos(a), sy = Math.sin(a); r.push(V(x, 0.105 * s + y + sy * 0.008 * s, Math.sign(cz) * Math.pow(Math.abs(cz), 0.5) * w)); } rings.push(r); }
  col(loft(rings, true), pal ? pal.deck : 0x23203a);
  { const stripe = new THREE.BoxGeometry(L * 0.5, 0.002 * s, 0.03 * s); stripe.translate(0, 0.0955 * s, 0); col(stripe, pal ? pal.stripe : 0xf4c21e); }
  for (const x of [-0.27, 0.27]) { const tr = new THREE.BoxGeometry(0.05 * s, 0.045 * s, 0.17 * s); tr.translate(x * s, 0.072 * s, 0); col(tr, 0x9a94a8);
    for (const z of [-0.1, 0.1]) { const wg = new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 0.035 * s, 12); wg.rotateX(Math.PI / 2); wg.translate(x * s, 0.03 * s, z * s); col(wg, 0xf2e8d8); } }
  const m = new THREE.Mesh(mergeGeometries(geos, false), celMat({ vertexColors: true, name: 'board' })); g.add(m, outlineOf(m, m.material, 0.002)); return g;
}
function buildKatana(s) {   // +y が刃先。握りの中心が原点
  const g = new THREE.Group(), rings = [], N = 16, Lb = 0.74 * s;
  for (let i = 0; i <= N; i++) { const u = i / N, y = 0.11 * s + u * Lb, cv = -u * u * 0.05 * s, w = (0.016 - 0.004 * u) * s * (u > 0.93 ? (1 - u) / 0.07 * 0.9 + 0.1 : 1);
    rings.push([V(0, y, cv + w), V(0.0035 * s, y, cv), V(0, y, cv - w * 0.9), V(-0.0035 * s, y, cv)]); }
  g.add(withLine(new THREE.Mesh(loft(rings, true), celMat({ color: 0xe8eef8, kind: 5, th: 0.5, name: 'blade' })), 0.0014));
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * s, 0.016 * s, 0.24 * s, 8), celMat({ color: 0x2a2440, name: 'grip' })); grip.position.y = -0.02 * s; grip.scale.x = 0.8; g.add(withLine(grip, 0.0014));
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * s, 0.038 * s, 0.008 * s, 14), celMat({ color: 0xd9a520, name: 'tsuba' })); tsuba.position.y = 0.105 * s; g.add(withLine(tsuba, 0.0014));
  return g;
}
// 鎖のばね（マフラー・束ねた髪）：先頭を留め、風（進行の逆＝+z）とはためきで流す。形は毎コマ作り直す扁平な管
class Streamer {
  constructor(o) { Object.assign(this, { n: 14, len: 1.2, w0: 0.1, w1: 0.14, th: 0.012, sides: 8, wind: 50, grav: 9, flutter: 0.8, phase: 0, taper: 0, lift: 0.0 }, o);
    this.p = []; this.v = []; for (let i = 0; i <= this.n; i++) { this.p.push(V(0, 0, i * this.len / this.n)); this.v.push(V(0, 0, 0)); } this.init = false;
    const nv = (this.n + 1) * this.sides, idx = []; for (let i = 0; i < this.n; i++) for (let j = 0; j < this.sides; j++) { const a = i * this.sides + j, b = i * this.sides + (j + 1) % this.sides, c = a + this.sides, d = b + this.sides; idx.push(a, b, c, b, d, c); }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nv * 2), 2)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.line = outlineOf(this.mesh, this.mat, this.lw || 0.002); this.group = new THREE.Group(); this.group.add(this.mesh, this.line); }
  step(dt, anchor, t, dir) {   // dir（任意）：根元の向き（世界）。stiff>0 なら根元の数節をその向きへ寄せる＝結い上げた形を保つ
    const seg = this.len / this.n, p = this.p, v = this.v;
    if (!this.init) { this.init = true; this.last = null; for (let i = 0; i <= this.n; i++) { p[i].set(anchor.x, anchor.y - i * seg * 0.2, anchor.z + i * seg * 0.95); v[i].copy(p[i]); } }
    if (this.follow && this.last) { _u.subVectors(anchor, this.last); for (let i = 1; i <= this.n; i++) { const k = this.follow * (1 - 0.6 * i / this.n); p[i].addScaledVector(_u, k); v[i].addScaledVector(_u, k); } }   // 根元に近いほど頭と一緒に動く（遅れは先へ行くほど大きい＝フォロースルー）
    this.last = (this.last || V()).copy(anchor);
    p[0].copy(anchor);
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub && dt > 0; s++) {
      for (let i = 1; i <= this.n; i++) { const u = i / this.n, ph = t * 8 - u * 4.6 + this.phase, fl = this.flutter * u;
        const ax = Math.sin(ph) * 30 * fl + Math.sin(ph * 0.43 + 1.3) * 12 * fl, ay = -this.grav + this.lift + Math.cos(ph * 0.8 + this.phase) * 20 * fl, k = Math.pow(0.12, h);
        const x = p[i].x, y = p[i].y, z = p[i].z;   // ベルレ法：速度は位置の差から
        p[i].x += (x - v[i].x) * k + ax * h * h; p[i].y += (y - v[i].y) * k + ay * h * h; p[i].z += (z - v[i].z) * k + this.wind * h * h; v[i].set(x, y, z); }
      for (let it = 0; it < 3; it++) for (let i = 1; i <= this.n; i++) { const d = _t.subVectors(p[i], p[i - 1]), l = d.length() || 1e-6; p[i].addScaledVector(d, -(l - seg) / l); if (i < this.n && i > 1) { p[i].x += ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x) * 0.3; p[i].y += ((p[i - 1].y + p[i + 1].y) / 2 - p[i].y) * 0.3; p[i].z += ((p[i - 1].z + p[i + 1].z) / 2 - p[i].z) * 0.3; } if (p[i].y < 0.02) p[i].y = 0.02; }
      if (dir && this.stiff) for (let i = 1; i <= this.n; i++) { const u = i / this.n, k = this.stiff * Math.pow(Math.max(0, 1 - u / this.stiffLen), 2); if (k <= 0) break; _t.copy(p[i - 1]).addScaledVector(dir, seg); p[i].lerp(_t, k); }
    }
    this.build();
  }
  build() {
    const P = this.geo.attributes.position, N = this.geo.attributes.normal, p = this.p, S = this.sides; let side = _s.set(1, 0, 0);
    for (let i = 0; i <= this.n; i++) { const u = i / this.n, tg = _t.subVectors(p[Math.min(this.n, i + 1)], p[Math.max(0, i - 1)]).normalize();
      // 幅の向き：ほぼ縦（帯が風に立つ）。進むにつれて少しねじれる
      const up = _u.set(Math.sin(u * 2.2 + this.phase) * 0.5, 1, 0).normalize(); side = _s.crossVectors(tg, up).normalize(); const wd = _w.crossVectors(side, tg).normalize();
      let w = (this.w0 + (this.w1 - this.w0) * u) * 0.5; if (this.taper) w *= Math.pow(Math.max(0, 1 - u), this.taper) * (u < 0.12 ? 0.55 + u / 0.12 * 0.45 : 1); const th = this.round ? w : this.th * 0.5 * (i === this.n ? 0.5 : 1) * (this.taper ? w / ((this.w0 + (this.w1 - this.w0) * u) * 0.5) : 1);   // 先細りは厚みにも掛ける
      for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), k = i * S + j;
        P.setXYZ(k, p[i].x + wd.x * c * w + side.x * sn * th, p[i].y + wd.y * c * w + side.y * sn * th, p[i].z + wd.z * c * w + side.z * sn * th);
        const nx = wd.x * c * th + side.x * sn * w, ny = wd.y * c * th + side.y * sn * w, nz = wd.z * c * th + side.z * sn * w, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(k, nx / l, ny / l, nz / l); } }
    P.needsUpdate = true; N.needsUpdate = true;
  }
}
const _t = V(), _s = V(), _u = V(), _w = V(), _p = V(), _dw = V(), _fr = V(), _q = new THREE.Quaternion();

// ───────── 人物 ─────────
const mv = new THREE.Group(), root = new THREE.Group(); root.rotation.y = Math.PI / 2; mv.add(root); scene.add(mv);
const C = { rig: null, vrm: null, apply: null, streamers: [], anchors: [], boardG: null, s: 1, info: {} };
const kindOf = (n) => /EYE/i.test(n) ? 4 : /Face_|FaceMouth/i.test(n) ? 2 : /HAIR/i.test(n) ? 3 : /SKIN/i.test(n) ? 1 : /FACE/i.test(n) ? 4 : 0;

async function loadVRM() {
  const loader = new GLTFLoader(); loader.register((p) => new VRMLoaderPlugin(p));
  const gltf = await loader.loadAsync(VRM_URL), vrm = gltf.userData.vrm; VRMUtils.rotateVRM0(vrm); VRMUtils.combineSkeletons(vrm.scene);   // 骨組みを1つにまとめる（部品ごとに別の骨組みを持つモデルがある）
  const v0 = vrm.meta && vrm.meta.metaVersion === '0';   // VRM 0.x は場面ごと y 軸で半回転して正面を +z に合わせてある。骨の回転はその分だけ共役にして渡す
  C.vrm = vrm; C.info.meta = vrm.meta; root.add(vrm.scene); root.updateMatrixWorld(true);
  const rest = {}, H = vrm.humanoid; for (const n of Object.keys(H.humanBones)) { const nd = H.getNormalizedBoneNode(n); if (nd) rest[n] = root.worldToLocal(nd.getWorldPosition(V())); }
  const rig = C.rig = new Rig(rest); C.s = rig.s;
  // 作り替え（nagi.js）。結果は IndexedDB に置き、2回目は読むだけ（cache.js。?nocache で使わない）。?lineLod=0 で線の殻を簡略化しない（前の線）、?atlas=4096 でアトラスの大きさ（docs/72 §12）
  const lod = { atlas: qs.has('atlas') ? +qs.get('atlas') : 2048, lineLod: qs.get('lineLod') !== '0', lineLodOpt: qs.has('lodopt') ? JSON.parse(qs.get('lodopt')) : undefined };   // ?lodopt={"keep":0.3} 等は調整用
  const built = await buildNagiCached(vrm, root, rig, Object.assign(RV && !RAW ? Object.assign({ repaint: false, wrinkles: false, gear: false, shape: false, cull: true, noKatana: true, hairLine: qs.has('hairline') }, RV.opt) : { repaint: !RAW, wrinkles: !RAW && qs.has('wrinkle'), gear: !RAW, shape: !RAW && !qs.has('noshape'), hairLine: !qs.has('nohairline') }, lod), { url: VRM_URL, name: (RV ? RV.label : 'nagi') + (RAW ? '_raw' : ''), use: !qs.has('nocache') });
  C.meshes = built.make(celMat); C.info.build = built.info; C.info.buildMs = built.info.buildMs; C.info.cache = built.info.cache; SHARED.uThMap.value = built.thMap; SHARED.uThRect.value.fromArray(built.thRect); SHARED.uUseTh.value = qs.has('nothmap') ? 0 : 1; C.built = built;
  const fl = v0 ? -1 : 1, setQ = (nd, q) => nd.quaternion.set(fl * q.x, q.y, fl * q.z, q.w), _e = new THREE.Euler(), _qq = new THREE.Quaternion();
  const curl = (side, amt) => { const sg = side === 'right' ? 1 : -1; for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [seg, k] of [['Proximal', 1], ['Intermediate', 1.15], ['Distal', 0.8]]) { const nd = H.getNormalizedBoneNode(side + f + seg); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, 0, sg * amt * k))); }
    for (const [nm, ey, ez] of [['ThumbMetacarpal', -0.45, 0.25], ['ThumbProximal', -0.5, 0], ['ThumbIntermediate', -0.3, 0]]) { const nd = H.getNormalizedBoneNode(side + nm); if (nd) setQ(nd, _qq.setFromEuler(_e.set(0, sg * amt * ey, sg * amt * ez))); } };
  curl('right', 1.35); curl('left', 0.35);
  const joints = [...(vrm.springBoneManager ? vrm.springBoneManager.joints : [])]; C.info.springJoints = joints.length;
  const g0 = joints.map((j) => j.settings.gravityPower);
  if (RV && RV.mirror) { mv.scale.x = -1; C.mirror = true; }   // 無風：主人公の鏡＝相手との間の面（世界の x）で映す。向かい合い、右足が前、刀は左手（three は行列式が負なら面の表裏を入れ替えて描く）
  SHARED.uDrain.value = RV && !RAW ? RV.drain || 0 : 0;
  C.wind = RV && RV.still ? () => {} : (t) => { joints.forEach((j, i) => { j.settings.gravityDir.set(0.12 * Math.sin(t * 7 + i), -0.45, 1).normalize(); j.settings.gravityPower = g0[i] + 0.28 + 0.1 * Math.sin(t * 5.3 + i * 0.7); }); };
  C.apply = (dt) => { for (const n in rig.lq) { const nd = H.getNormalizedBoneNode(n); if (nd) setQ(nd, rig.lq[n]); } H.getNormalizedBoneNode('hips').position.set(fl * rig.hipsPos.x, rig.hipsPos.y, fl * rig.hipsPos.z); vrm.update(dt); };
  C.raw = (n) => H.getRawBoneNode(n);
  C.blink = (k) => { const em = vrm.expressionManager; if (em) em.setValue('blink', Math.max(k, RV && RV.eyelid || 0)); };   // 無風は半眼
}

async function loadProc() {
  const gltf = await new GLTFLoader().loadAsync('nagi.glb'); const sc = gltf.scene; root.add(sc); sc.updateMatrixWorld(true);
  const bones = {}, meshes = []; sc.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isMesh) meshes.push(o); });
  const { makeFace } = await import('./face.js'); const faceTex = makeFace(renderer);
  for (const m of meshes) { m.frustumCulled = false; const nm = m.name + '/' + (m.material.name || ''); const kind = /face/i.test(nm) ? 2 : /hair/i.test(nm) ? 3 : 0;
    m.material = celMat({ kind, name: nm, vertexColors: !!m.geometry.attributes.color, map: kind === 2 ? faceTex : null, th: kind === 3 ? 0.5 : 0.56 });
    if (m.geometry.attributes._kind) { }   // 予約
    m.parent.add(outlineOf(m, m.material, kind === 2 ? 0.0011 : 0.0016)); }
  // 静止の位置と回転（Blender の骨は向きが骨ごとに違うので、模型の座標での回転を実物の骨へ写す）
  const rest = {}, rw = {}, rl = {}, inv = sc.matrixWorld.clone().invert();
  for (const n in bones) { rest[n] = bones[n].getWorldPosition(V()).applyMatrix4(root.matrixWorld.clone().invert()); rw[n] = bones[n].getWorldQuaternion(new THREE.Quaternion()).premultiply(root.getWorldQuaternion(new THREE.Quaternion()).invert()); rl[n] = bones[n].quaternion.clone(); }
  const rig = C.rig = new Rig(rest); C.s = rig.s; const hipsParentInv = bones.hips.parent.matrixWorld.clone().invert().multiply(root.matrixWorld);
  C.apply = () => { for (const n in rig.wq) { const b = bones[n]; if (!b) continue; _q.copy(rig.wq[n]).multiply(rw[n]);   // 骨の世界回転（模型の座標）
      const p = rig.par[n]; if (p) { b.quaternion.copy(rig.wq[p]).multiply(rw[p]).invert().multiply(_q); } else { b.quaternion.copy(_q).premultiply(_q2.setFromRotationMatrix(hipsParentInv)); b.position.copy(rig.hipsPos).applyMatrix4(hipsParentInv); } } };
  C.raw = (n) => bones[n]; C.wind = () => {}; C.blink = null; C.proc = true;
}
const _q2 = new THREE.Quaternion();

function dress() {
  if (C.proc) return dressProc();
  const s = C.s, rig = C.rig;
  rig.solve(sample('idle', 0, 0)); C.apply(0); root.updateMatrixWorld(true);
  C.boardG = buildBoard(s, RV && RV.board); root.add(C.boardG);
  if (RV) { if (RAW) return; for (const d of RV.streamers || []) { const m = celMat({ color: d.o.color, name: 'rival_band' }), o = Object.assign({}, d.o, { mat: m }); for (const k of ['len', 'w0', 'w1', 'th']) o[k] *= s;   // 相手の揺れ物（猫足の尾の帯、無風の垂れた髪）
      const stt = new Streamer(o); scene.add(stt.group); C.streamers.push(stt); C.anchors.push({ bone: d.bone, off: V(d.off[0] * s, d.off[1] * s, d.off[2] * s), st: stt }); } return; }
  // マフラーの尾：布（幅方向にも粒がある）。首の後ろの左右2点に留める。体の球に当たる
  const mYel = celMat({ color: 0xf4c21e, name: 'scarf', side: THREE.DoubleSide });
  C.cloth = new Cloth([{ len: 1.12 * s, w0: 0.05 * s, w1: 0.15 * s, rows: 24, cols: 7, phase: 0, grav: 6, wind: 34 }, { len: 0.78 * s, w0: 0.05 * s, w1: 0.13 * s, rows: 18, cols: 6, phase: 2.3, grav: 10, wind: 30 }], mYel, (m) => outlineOf(m, mYel, 0.0018));
  scene.add(C.cloth.group);
  // 高いポニーテール（nagi.js が根元の玉と髪ゴムを置き、尾はここで揺らす）：太い房1本＋その下の細い房1本（房を分けすぎると触角に見えた）。描画は房ごとに本体1回＋線1回
  const pony = C.built && C.built.info.pony; if (pony) { const mHair = celMat({ color: 0x2d2f56, kind: 0, th: 0.5, name: 'pony' });
    [[0.48, 0.09, 0.07, 0, 0, 0], [0.38, 0.05, 0.036, 0.5, 0, -0.012]].forEach(([len, w0, w1, ph, dx, dy]) => {
      const stt = new Streamer({ mat: mHair, len: len * s, w0: w0 * s, w1: w1 * s, th: w0 * 0.6 * s, n: 12, sides: 8, taper: 0.55, phase: ph, grav: 30, wind: 26, flutter: 0.12, lw: 0.0016, follow: 0.85 });   // 根元の向きの拘束（stiff）は、なめらかさの項と合わさって房が棒になったので使わない
      scene.add(stt.group); C.streamers.push(stt); C.anchors.push({ bone: pony.bone, off: pony.off.clone().add(V(dx * s, dy * s, 0)), dir: pony.dir.clone(), st: stt }); }); }
}
function dressProc() {   // 板・刀・マフラー（どの人物にも同じ物を持たせる）
  const s = C.s, rig = C.rig;
  rig.solve(sample('idle', 0, 0)); C.apply(0); root.updateMatrixWorld(true);
  C.boardG = buildBoard(s); root.add(C.boardG);
  // 刀：静止の姿勢で手に持たせてから骨の子にする
  rig.solve(REST()); C.apply(0); root.updateMatrixWorld(true);
  const kat = buildKatana(s), hand = C.raw('rightHand'), hw = hand.getWorldPosition(V()); const hl = root.worldToLocal(hw.clone());
  const holder = new THREE.Group(); holder.position.copy(hl).add(C.proc ? V(-0.06 * s, -0.004 * s, -0.004 * s) : V(-0.072 * s, -0.03 * s, 0.012 * s)); holder.quaternion.setFromUnitVectors(V(0, 1, 0), V(0, 0, 1)); holder.rotateY(Math.PI / 2); holder.add(kat); root.add(holder); root.updateMatrixWorld(true); hand.attach(holder); C.katana = holder;
  // マフラー：首の輪（首の骨の子）＋尾2本（ばね）
  const mYel = celMat({ color: 0xf4c21e, name: 'scarf' }); const neck = C.raw('neck'), nl = root.worldToLocal(neck.getWorldPosition(V()));
  const ringR = [], R0 = 0.062 * s; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, r = []; for (let k = 0; k < 8; k++) { const b = k / 8 * Math.PI * 2, rr = R0 + Math.cos(b) * 0.02 * s * (1 + 0.25 * Math.sin(a * 3)); r.push(V(Math.sin(a) * rr * 1.08, Math.sin(b) * 0.034 * s + 0.012 * s * Math.sin(a * 2 + 1), Math.cos(a) * rr - 0.008 * s)); } ringR.push(r); }
  const ring = withLine(new THREE.Mesh(loft(ringR, false), mYel), 0.002); ring.position.copy(nl).add(V(0, 0.022 * s, 0)); ring.rotation.x = 0.28; root.add(ring); root.updateMatrixWorld(true); neck.attach(ring);
  const top = rig.has.upperChest ? 'upperChest' : 'chest';
  const mk = (o, off) => { const stt = new Streamer(Object.assign({ mat: mYel }, o)); scene.add(stt.group); C.streamers.push(stt); C.anchors.push({ bone: 'neck', off, st: stt }); };
  mk({ len: 1.25 * s, w0: 0.085 * s, w1: 0.135 * s, th: 0.016 * s, n: 26, phase: 0 }, V(-0.035 * s, 0.03 * s, -0.05 * s));
  mk({ len: 0.86 * s, w0: 0.08 * s, w1: 0.12 * s, th: 0.016 * s, n: 20, phase: 2.1, grav: 14 }, V(-0.02 * s, 0.015 * s, -0.058 * s));
  if (C.proc) { const mHair = celMat({ color: 0x3a2a2c, kind: 3, th: 0.5, name: 'pony' });   // 束ねた髪：3本の房
    [[0.46, 0.085, 0, 0, 0], [0.4, 0.07, 1.7, 0.012, -0.012], [0.36, 0.06, 3.1, -0.012, -0.02]].forEach(([len, w, ph, dx, dy]) => { const stt = new Streamer({ mat: mHair, len: len * s, w0: w * s, w1: w * s, n: 12, sides: 8, round: true, taper: 0.6, phase: ph, grav: 26, wind: 34, flutter: 0.22, lw: 0.0016 }); scene.add(stt.group); C.streamers.push(stt); C.anchors.push({ bone: 'head', off: V(dx * s, (0.158 + dy) * s, -0.088 * s), st: stt }); }); }
}
const REST = () => ({ hp: [0, 0, 0], hr: [0, 0, 0], cr: [0, 0, 0], hd: [0, 0, 0], rh: [-9, 1.3, 0], re: [0, -1, -0.2], lh: [9, 1.3, 0], le: [0, -1, -0.2], lw: 0, sw: [0, 0, 1], lf: [-0.19, 0, 0, -0.22], rf: [0.19, 0, 0, 0.22], kn: -0.35, bd: [0, 0], jy: 0 });

// 動作の切替：前の姿勢から短いブレンド（構えの入りは 0.05 秒＝最初のコマで7割。待機へ戻るときは 0.1 秒）。docs/01「人物の動きの補間」・教科書 G14
const _cur = mk(sample('idle', 0, 0)), _prev = mk(_cur);
function play(name, blend) { lerpPose(_cur, _cur, 0, _prev); st.anim = name; st.animT = 0; st.bt = 0; st.bd = blend !== undefined ? blend : name === IDLE ? 0.1 : 0.05; }
// 1コマ進める：体は毎コマ（60fps）姿勢を更新する。fps>0 のときだけ姿勢をその fps のコマ打ちに丸める（比較用に残す）。揺れ物は常に毎コマ動く
function tick(dt) {
  st.t += dt; SHARED.uTime.value = st.t;
  const rig = C.rig; let P = sample(st.anim, st.animT = (st.animT || 0) + dt, st.fps);
  st.bt = (st.bt || 0) + dt; if (st.bd && st.bt < st.bd) P = lerpPose(_prev, P, easeOut(st.bt / st.bd), _cur); else P = lerpPose(P, P, 0, _cur);
  rig.solve(P); mv.position.y = rig.jy; C.boardG.rotation.set(rig.board.roll, 0, rig.board.pitch, 'ZXY');
  C.wind(st.t); C.apply(dt); mv.updateMatrixWorld(true);
  // 頭の座標（顔の陰・髪の輪）
  const hq = rig.wq.head, RM = root.matrixWorld; SHARED.uHeadR.value.set(1, 0, 0).applyQuaternion(hq).transformDirection(RM); SHARED.uHeadU.value.set(0, 1, 0).applyQuaternion(hq).transformDirection(RM); SHARED.uHeadF.value.set(0, 0, 1).applyQuaternion(hq).transformDirection(RM);   // 行列で写す（鏡の無風でも頭の左右が合う）
  const hs = (C.proc ? 0.118 : 0.108) * C.s; SHARED.uHeadSize.value = hs;
  SHARED.uHeadPos.value.copy(rig.wp.head).add(_p.set(0, 0.075 * C.s, 0.012 * C.s).applyQuaternion(rig.wq.head)).applyMatrix4(root.matrixWorld);
  if (C.cloth) { const top = rig.has.upperChest ? 'upperChest' : 'chest', M = root.matrixWorld, W = (n, o) => _p.copy(o).applyQuaternion(rig.wq[n]).add(rig.wp[n]).applyMatrix4(M).clone(), s = C.s;
    const anc = [[W('neck', V(-0.03 * s, 0.045 * s, -0.062 * s)), W('neck', V(-0.03 * s, -0.004 * s, -0.066 * s))], [W('neck', V(-0.012 * s, 0.03 * s, -0.07 * s)), W('neck', V(-0.012 * s, -0.018 * s, -0.072 * s))]];
    const B = (n, o, r) => ({ c: W(n, o), r: r * s }), balls = [B('head', V(0, 0.08 * s, 0), 0.115), B(top, V(0, 0.0, -0.02 * s), 0.15), B(top, V(0, -0.06 * s, -0.14 * s), 0.17), B('spine', V(0, 0, 0), 0.14), B('hips', V(0, 0, 0), 0.15),
      B('leftUpperArm', V(0.06 * s, 0, 0), 0.06), B('rightUpperArm', V(-0.06 * s, 0, 0), 0.06), B('leftLowerArm', V(0.03 * s, 0, 0), 0.05), B('rightLowerArm', V(-0.03 * s, 0, 0), 0.05)];
    C.cloth.step(dt, anc, balls, st.t, _fr.set(0, 0, 1).applyQuaternion(rig.wq.hips).applyQuaternion(root.getWorldQuaternion(_q2)).normalize()); }
  if (C.blink) { const bt = st.t % 3.7; C.blink(bt < 0.12 ? 1 : 0); }
  for (const a of C.anchors) { _p.copy(a.off).applyQuaternion(rig.wq[a.bone]).add(rig.wp[a.bone]).applyMatrix4(root.matrixWorld); const dw = a.dir ? _dw.copy(a.dir).applyQuaternion(rig.wq[a.bone]).applyQuaternion(root.getWorldQuaternion(_q2)).add(_fr.set(0, -0.7, 0.35)).normalize() : null; if (dw && dw.y > 0.2) { dw.y = 0.2; dw.normalize(); } a.st.step(dt, _p, st.t + (a.st.phase || 0), dw); }   // 髪の根元の向きは、結い上げの向きを重さと風の側へ寄せる（上向きは 0.2 までに抑える＝屈みで頭を下げても真上に立たない）
}
function headWorld(out) { return out.copy(SHARED.uHeadPos.value); }
const CAMS = {
  full: () => { camera.fov = 22; camera.position.set(5.3, 1.0, 1.3); camera.lookAt(0, 0.9, 0.05); },
  side: () => { camera.fov = 28; camera.position.set(6.2, 1.0, 0.25); camera.lookAt(0, 0.98, 0.1); },
  back: () => { camera.fov = 40; camera.position.set(0.5, 1.35, 2.7); camera.lookAt(0.62, 0.95, -8); },          // 追走カメラ
  back2: () => { camera.fov = 34; camera.position.set(-0.9, 1.35, 3.3); camera.lookAt(0.05, 1.0, 0); },
  face: () => { const h = headWorld(V()), f = SHARED.uHeadF.value, r = SHARED.uHeadR.value; camera.fov = 22; const d = _p.copy(f).multiplyScalar(0.86).addScaledVector(r, -0.5).normalize(); d.y = 0.04; camera.position.copy(h).addScaledVector(d, 0.215 * C.s / (1 / 3) / (2 * Math.tan(11 * Math.PI / 180))); camera.lookAt(h.x, h.y - 0.005, h.z); },   // 顔（あご〜頭頂）が画面高さの 1/3
  bust: () => { const h = headWorld(V()), f = SHARED.uHeadF.value, r = SHARED.uHeadR.value; camera.fov = 24; const d = _p.copy(f).multiplyScalar(0.8).addScaledVector(r, -0.6).normalize(); d.y = 0.02; camera.position.copy(h).addScaledVector(d, 1.9 * C.s); camera.lookAt(h.x, h.y - 0.17 * C.s, h.z); },
  elbow: () => { const p = C.raw('rightLowerArm').getWorldPosition(V()); camera.fov = 20; camera.position.set(p.x + 1.3, p.y + 0.15, p.z + 0.5); camera.lookAt(p); },
  knee: () => { const p = C.raw('leftLowerLeg').getWorldPosition(V()); camera.fov = 20; camera.position.set(p.x + 1.5, p.y + 0.2, p.z + 0.3); camera.lookAt(p.x, p.y, p.z + 0.1); },
  shoulder: () => { const p = C.raw('leftUpperArm').getWorldPosition(V()); camera.fov = 20; camera.position.set(p.x + 1.2, p.y + 0.25, p.z - 0.6); camera.lookAt(p); },
};
function render() { (CAMS[st.cam] || CAMS.full)();
  if (C.mirror && /^(full|side|back|back2)$/.test(st.cam)) { const d = camera.getWorldDirection(V()); camera.position.x *= -1; d.x *= -1; camera.lookAt(camera.position.clone().add(d)); }   // 鏡の人物は、カメラも鏡に映して同じ構図で撮る
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); bloom.enabled = st.bloom; composer.render(); }
function stats() { renderer.info.autoReset = false; renderer.info.reset(); const old = scene.background; renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); const all = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
  const vis = []; scene.children.forEach((c) => { if (c !== mv && !C.streamers.some((s) => s.group === c) && !(C.cloth && C.cloth.group === c)) { vis.push([c, c.visible]); c.visible = false; } }); const fg = scene.fog; renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); vis.forEach(([c, v]) => { c.visible = v; });
  const ch = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; renderer.info.autoReset = true;
  const bones = new Set(); let skinned = 0, meshN = 0, verts = 0; root.traverse((o) => { if (o.isMesh) { meshN++; if (!o.userData.isLine) verts += o.geometry.attributes.position.count; } if (o.isSkinnedMesh) { skinned++; o.skeleton.bones.forEach((b) => bones.add(b)); } });
  return { who: WHO, scene: all, character: ch, skinnedMeshes: skinned, meshes: meshN, verts, skinBones: bones.size, springJoints: C.info.springJoints || 0, streamers: C.streamers.length, build: C.info.build || null, height: +(C.rig.H / 1.38 * 1.5).toFixed(3) }; }

const errs = []; addEventListener('error', (e) => errs.push(String(e.message)));
const LAB = window.LAB = { st, C, THREE, scene, camera, renderer, errs, ANIMS, SHARED,
  // 撮影用：0 から t 秒まで 1/60 刻みで進めて（揺れ物を落ち着かせて）から描く。warm は直前に流す待機の秒数
  seek(anim, t, fps, warm = 1.2) { st.fps = fps; st.anim = IDLE; st.animT = 0; st.bd = 0; C.streamers.forEach((s) => { s.init = false; }); if (C.cloth) C.cloth.reset(); if (C.vrm && C.vrm.springBoneManager) C.vrm.springBoneManager.reset();
    for (let i = 0; i < Math.round(warm * 60); i++) tick(1 / 60); if (anim !== IDLE) play(anim); const n = Math.round(t * 60); for (let i = 0; i < n; i++) tick(1 / 60); tick(0); },
  step(dt) { tick(dt); }, play, shot(cam) { if (cam) st.cam = cam; render(); }, stats };
LAB.ready = (async () => {
  buildWorld(); if (WHO === 'proc') await loadProc(); else await loadVRM(); dress();
  LAB.seek(st.anim, 0, st.fps, 0.5);
  if (!qs.has('still')) { const hud = document.getElementById('hud'); const names = Object.keys(ANIMS).filter((n) => RV ? n.startsWith(RV.anims) : !n.includes('_'));
    hud.innerHTML = names.map((n) => `<button data-a="${n}">${n}</button>`).join('') + '<button data-f="12">12fps コマ打ち</button><button data-f="0">補間</button>' + ['full', 'bust', 'face', 'back', 'side'].map((c) => `<button data-c="${c}">${c}</button>`).join('') + `<br><a style="color:#fff" href="?who=vrm">VRM</a>｜<a style="color:#fff" href="?who=proc">手続き(bpy)</a> <span id="inf"></span>`;
    hud.onclick = (e) => { const d = e.target.dataset; if (d.a) { play(d.a); st.auto = false; } if (d.f) st.fps = +d.f; if (d.c) st.cam = d.c; };
    let last = performance.now(), hold = 0; const loop = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; tick(dt);
      const d = ANIMS[st.anim]; if (!d.loop && st.animT > d.dur + (/tell_/.test(st.anim) ? 0 : 0.5)) { play(/tell_/.test(st.anim) ? st.anim.replace('tell_', 'strike_') : IDLE); hold = 0; }   // 相手：予兆の終わりで打ちへ
      if (st.auto && st.anim === IDLE && (hold += dt) > 1.4) { hold = 0; LAB._i = ((LAB._i || 0) + 1) % (RV ? 3 : 4); play(RV ? RV.anims + ['tell_slash', 'tell_thrust', 'tell_sweep'][LAB._i] : ['parry', 'slash', 'duck', 'jump'][LAB._i]); }
      render(); document.getElementById('inf').textContent = `${WHO} / ${st.anim} / ${st.fps ? st.fps + 'fps コマ打ち' : '補間'}`; requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  return true;
})().catch((e) => { errs.push(String(e && e.stack || e)); console.error(e); });
