// ambient.js：世界の小さな動き（docs/68 T14「動いている物 常に4種以上」、docs/76 §6-5）。雲（sky.js）と水面（post.js）に、次の3種を足す：
//  ・光の埃：夕日を拾って光る細かい粒が、二人のまわりをゆっくり漂う（加算。光の粒は新海作品の撮影の常套。docs/68 §1.4）
//  ・花びら：ときどき風に乗って手前を流れる淡い桜色（光の当たり具合で明るさが揺れる）
//  ・鳥：道の先の空を、小さな群れがときどき横切る（羽ばたく）
// すべて Points（板の三角形を使わない＝三角形 0、描画 2 回）。「乗り物の座標」に置く＝二人と一緒に進む（街の流れで吹き飛ばない）。alpha は書かない（後処理の空の抜けを壊さない）。
// 人物を覆わない：埃は 1〜2 画素の点、花びらは 6 枚まで同時、鳥は遠い空だけ。?noamb で切れる（比較用）。
// ステージ1（?stage=1、docs/78 §26）：夏の昼なので桜の花びらはやめ、風の強さ（R.windLevel）に比例して青い葉と乾いた葉が舞う（凪では 0 枚）。光の埃は昼の白い光に替えて薄く。
//   風の強さの毎コマの進み（wind_state.js の tick）もここから呼ぶ（main.js を触らずに毎コマの口を得る）
import * as THREE from 'three';
import { NOON } from './mat.js';
import './wind_state.js';
import { stage2Tick } from './stage2.js';
import { stage3Tick } from './stage3.js';
import { stage4Tick } from './stage4.js';
import { stage5Tick } from './stage5.js';
import { stage7Tick } from './stage7.js';
import { makeSkSpeed } from './sk_speed.js';        // 質感：速さ（docs/121）
import { makeSkPresence } from './sk_presence.js';  // 質感：臨場（docs/121）

const ADD = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const OVER = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };

export function makeAmbient(ride) {
  const A = { group: new THREE.Group(), stat: { kinds: 3 } }; ride.add(A.group);
  const uRes = { value: new THREE.Vector2(1280, 720) };
  // ── 光の埃 ──
  const NM = 70, mp = new Float32Array(NM * 3), mk = new Float32Array(NM), mv = [];
  const R = (a, b) => a + Math.random() * (b - a);
  const BOX = { x0: -3.5, x1: 5.5, y0: 0.4, y1: 3.6, z0: -9, z1: 4 };
  for (let i = 0; i < NM; i++) { mp.set([R(BOX.x0, BOX.x1), R(BOX.y0, BOX.y1), R(BOX.z0, BOX.z1)], i * 3); mv.push({ v: new THREE.Vector3(R(-0.15, 0.15), R(-0.05, 0.12), R(0.5, 1.4)), ph: R(0, 6.28), k: R(0.4, 1) }); }
  const gM = new THREE.BufferGeometry(); gM.setAttribute('position', new THREE.BufferAttribute(mp, 3)); gM.setAttribute('aK', new THREE.BufferAttribute(mk, 1));
  const mM = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes, uCol: { value: NOON ? new THREE.Color(1.1, 1.08, 1.0) : new THREE.Color(3.2, 2.1, 1.1) } },
    vertexShader: `attribute float aK; uniform vec2 uRes; varying float vK; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(0.035 * uRes.y / -mv.z, 1.5, 6.0); vK = aK; }`,
    fragmentShader: `uniform vec3 uCol; varying float vK; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = exp(-dot(q, q) * 3.0); gl_FragColor = vec4(uCol * a * vK, 0.0); }`,
  }, ADD));
  const motes = new THREE.Points(gM, mM); motes.frustumCulled = false; motes.renderOrder = 15; A.group.add(motes);
  // ── 花びら・鳥（重ねる。暗い鳥と淡い花びらを同じ点の描画で）──
  const NP = 6, NB = 7, NN = NP + NB, pp = new Float32Array(NN * 3), pt = new Float32Array(NN * 4), pv = [];   // pt：x 種（0 花 1 鳥）、y 位相、z 大きさ（m）、w 見える度
  for (let i = 0; i < NN; i++) pv.push({ v: new THREE.Vector3(), ph: R(0, 6.28), on: false, t: 0 });
  const gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(pp, 3)); gP.setAttribute('aT', new THREE.BufferAttribute(pt, 4));
  const mP = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes, uTime: { value: 0 }, uPetal: { value: NOON ? new THREE.Color(0.42, 0.62, 0.22) : new THREE.Color(1.6, 0.98, 1.02) }, uBird: { value: new THREE.Color(0.20, 0.13, 0.22) } },
    vertexShader: `attribute vec4 aT; uniform vec2 uRes; varying vec4 vT; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aT.z * uRes.y / -mv.z, 2.0, 28.0); vT = aT; if (aT.w < 0.01) gl_PointSize = 0.0; }`,
    fragmentShader: `uniform vec3 uPetal, uBird; uniform float uTime; varying vec4 vT; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float a; vec3 c;
      if (vT.x < 0.5) { float an = uTime * 2.3 + vT.y; float cs = cos(an), sn = sin(an); vec2 r = vec2(cs * q.x - sn * q.y, sn * q.x + cs * q.y); float flip = 0.35 + 0.65 * abs(sin(uTime * 3.1 + vT.y * 2.0));   // 回りながら裏返る
        r.x /= max(flip, 0.2); a = smoothstep(1.0, 0.7, length(r * vec2(1.0, 1.7))) * 0.85; c = uPetal * (0.7 + 0.5 * flip); }
      else { float w = sin(uTime * 9.0 + vT.y) * 0.45; float x = abs(q.x); float wing = abs(q.y - (x * (0.55 + w) - 0.1)); a = smoothstep(0.16, 0.05, wing) * step(x, 0.95) + smoothstep(0.22, 0.08, length(q - vec2(0.0, -0.1))); a = clamp(a, 0.0, 1.0) * 0.9; c = uBird; }   // 羽ばたく「へ」の字
      gl_FragColor = vec4(c, a * vT.w); }`,
  }, OVER));
  const pts = new THREE.Points(gP, mP); pts.frustumCulled = false; pts.renderOrder = 15; A.group.add(pts);
  let petalT = 2, birdT = 3, t = 0;
  const spawnPetal = (s) => { s.on = true; s.t = 0; s.p = new THREE.Vector3(R(-2.5, 4.5), R(2.2, 3.8), R(-10, -6)); s.v.set(R(-0.4, 0.4), R(-0.7, -0.35), R(2.2, 3.6)); s.size = R(0.03, 0.045); };
  const spawnFlock = () => { const dir = Math.random() < 0.5 ? 1 : -1, x0 = -dir * R(40, 60), y0 = R(22, 36), z0 = R(-150, -100);
    for (let i = 0; i < NB; i++) { const s = pv[NP + i]; s.on = true; s.t = 0; s.p = new THREE.Vector3(x0 + R(-6, 6) - dir * i * 2.2, y0 + R(-3, 3), z0 + R(-8, 8)); s.v.set(dir * R(7, 9), R(-0.3, 0.5), R(-0.5, 0.5)); s.size = R(1.0, 1.4); s.ph = R(0, 6.28); } };
  const W = window.RIDE && window.RIDE.wind;
  A.update = (rdt) => {
    if (W) W.tick(rdt);
    stage4Tick(rdt);   // ステージ4：停電の進みと稲光（?stage=4 の時だけ働く）
    stage5Tick(rdt);   // ステージ5：嵐・眼・朝（?stage=5 の時だけ働く）
    stage7Tick(rdt);   // ステージ7：月夜の光・月の見え・丘までの距離（?stage=7 の時だけ働く。docs/137 ST7）
    stage3Tick(rdt);   // ステージ3：宵の進み・灯り・電車・ムクドリ（?stage=3 の時だけ働く）
    stage2Tick(rdt);   // ステージ2：夕→かたわれ時の進みと提灯の灯り（?stage=2 の時だけ働く）
    const wl = NOON && W ? W.level : 1;   // 昼：舞う物は風の強さに比例（凪では出ない）
    t += rdt; mP.uniforms.uTime.value = t;
    for (let i = 0; i < NM; i++) { const m = mv[i], k = i * 3; let x = mp[k] + (m.v.x + Math.sin(t * 0.7 + m.ph) * 0.12) * rdt, y = mp[k + 1] + (m.v.y + Math.cos(t * 0.5 + m.ph) * 0.06) * rdt, z = mp[k + 2] + m.v.z * rdt;
      if (z > BOX.z1) { z = BOX.z0; x = R(BOX.x0, BOX.x1); y = R(BOX.y0, BOX.y1); } if (y > BOX.y1) y = BOX.y0; if (y < BOX.y0) y = BOX.y1;
      mp[k] = x; mp[k + 1] = y; mp[k + 2] = z; mk[i] = m.k * (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.7 + m.ph * 3))) * Math.min(1, (BOX.z1 - z) / 2) * Math.min(1, (z - BOX.z0) / 2); }   // 光を拾ったり外れたりして瞬く
    gM.attributes.position.needsUpdate = gM.attributes.aK.needsUpdate = true;
    petalT -= rdt * (NOON ? wl * 1.4 : 1); if (petalT <= 0) { petalT = R(0.8, 2.6); const s = pv.slice(0, NP).find((x) => !x.on); if (s) { spawnPetal(s); if (NOON) s.v.z *= 0.6 + 0.8 * wl; } }
    birdT -= rdt; if (birdT <= 0) { birdT = R(11, 17); if (!pv.slice(NP).some((x) => x.on)) spawnFlock(); }
    for (let i = 0; i < NN; i++) { const s = pv[i], k = i * 3; if (!s.on) { pt[i * 4 + 3] = 0; continue; } s.t += rdt;
      if (i < NP) { s.v.x += Math.sin(t * 2.1 + s.ph) * 0.9 * rdt; s.p.addScaledVector(s.v, rdt); if (s.p.z > 5 || s.p.y < 0.05) s.on = false; }
      else { s.p.addScaledVector(s.v, rdt); s.p.y += Math.sin(t * 1.3 + s.ph) * 0.3 * rdt; if (Math.abs(s.p.x) > 70 || s.t > 16) s.on = false; }
      pp.set([s.p.x, s.p.y, s.p.z], k); pt.set([i < NP ? 0 : 1, s.ph, s.size, s.on ? Math.min(1, s.t * 2) : 0], i * 4); }
    gP.attributes.position.needsUpdate = gP.attributes.aT.needsUpdate = true;
  };
  // 質感の層（docs/121）：速さ（車輪の跡・加速の画）と臨場（鳥が飛び立つ）。?sk=層の名前 で切る。1 か所の例外で他の動きを止めない
  let skS = null, skP = null; try { skS = makeSkSpeed(A, ride); skP = makeSkPresence(A, ride); } catch (e) { console.error('[sk]', e); }
  { const u0 = A.update; A.update = (rdt) => { u0(rdt); try { if (skS) skS.update(rdt); if (skP) skP.update(rdt); } catch (e) { if (!A._skErr) { A._skErr = 1; console.error('[sk]', e); } } }; }
  A.setRes = (w, h) => { uRes.value.set(w, h); if (skS) skS.setRes(w, h); if (skP) skP.setRes(w, h); };
  A.count = () => ({ motes: NM, petals: pv.slice(0, NP).filter((x) => x.on).length, birds: pv.slice(NP).filter((x) => x.on).length });
  return A;
}
