// sk_presence.js：臨場の質感（docs/121。質感 A の持ち分）。ambient.js から呼ばれる（毎コマ）。切り替えは sk_speed.js の R.sk（?sk=flush で切る）。
//   層（この回）：
//     flush  鳥が飛び立つ：道の端に数羽の鳥が降りていて、滑って近づくと飛び立つ（自分の行為に世界が応える）。鳥は世界に置く＝路面と同じ速さで近づき、
//            飛び立った後は頭の上を後ろへ抜ける（近くを過ぎる物としても働く）。道の端（中央から 3.0m より外）にだけ降り、外へ・上へ飛ぶ＝二人の間（弾きの合図）を横切らない。
//            ステージ：S1＝鳩、S2・S3＝雀、S5＝嵐が弱い間だけ鴎。S4（夜の雨）は出さない。点の描画 1 回・三角形 0。
//            飛び立つ時に R.bus 'sk:flush' {kind, x, z, n, side} を出す（羽音は鳴らしていない。音の実装の担当が録音の素材で鳴らす時の合図）。
import * as THREE from 'three';
import { NOON, STAGE2, STAGE3, STAGE4, STAGE5, STAGE6 } from './mat.js';

const R = window.RIDE = window.RIDE || {};
const OVER = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true, depthWrite: false };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makeSkPresence(A, ride) {
  const SK = R.sk; if (SK && SK.reg) SK.reg('flush', '道の端の鳥が、近づくと飛び立つ', '臨場');
  const L = () => window.__slice || {};
  let sd = 7411; const rnd = (a, b) => a + ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296) * (b - a);   // 自前の乱数（撮り直しで同じ画になる。模擬の乱数は触らない）
  // 鳥の種類：大きさ（飛ぶ時の翼の幅 m）・色・群れの数・羽ばたきの速さ
  const KIND = NOON ? { name: 'hato', span: 1.0, sit: 0.42, col: [0.11, 0.12, 0.17], n: [7, 9], flap: 13, edge: 3.0 }
    : STAGE5 ? { name: 'kamome', span: 1.3, sit: 0.46, col: [0.62, 0.66, 0.72], n: [5, 7], flap: 8, edge: 3.0 }
    : STAGE6 ? { name: 'karasu', span: 0.8, sit: 0.34, col: [0.05, 0.045, 0.06], n: [4, 6], flap: 9, edge: 3.0, tip: 0.08 }   // S6：烏。西日の逆光で翼の明るい先が白い「×」の板に見えた（統括 2026-12-12 の判定、docs/151 §8）＝暗い影のまま
    : (STAGE2 || STAGE3) ? { name: 'suzume', span: 0.55, sit: 0.26, col: STAGE2 ? [0.10, 0.06, 0.06] : [0.07, 0.06, 0.09], n: [8, 10], flap: 20, edge: 3.0 }
    : { name: 'suzume', span: 0.55, sit: 0.26, col: [0.10, 0.07, 0.08], n: [8, 10], flap: 20, edge: 3.0 };
  const NB = 10, pos = new Float32Array(NB * 2 * 3), dat = new Float32Array(NB * 2 * 4), B = [];   // dat：x 飛んでいる度（0 降りている〜1 飛ぶ）、y 位相、z 大きさ（m）、w 見える度
  for (let i = 0; i < NB; i++) B.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, fly: 0, wait: 0, ph: rnd(0, 6.28), a: 0 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.BufferAttribute(dat, 4));
  const uRes = { value: new THREE.Vector2(390, 844) };
  const m = new THREE.ShaderMaterial(Object.assign({ uniforms: { uRes, uTime: { value: 0 }, uCol: { value: new THREE.Color(...KIND.col) }, uFlap: { value: KIND.flap }, uTip: { value: KIND.tip === undefined ? 1 : KIND.tip / 0.46 } },
    vertexShader: `attribute vec4 aT; uniform vec2 uRes; varying vec4 vT; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aT.w < 0.01 ? 0.0 : clamp(aT.z * uRes.y / max(0.5, -mv.z) * projectionMatrix[1][1] * 0.5, 2.0, 120.0); vT = aT; vT.w *= smoothstep(3.0, 5.5, -mv.z); }`,   // カメラの近くの帯では消す（docs/121 A-4）
    fragmentShader: `uniform vec3 uCol; uniform float uTime, uFlap, uTip; varying vec4 vT; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y; float a;
      if (vT.x > 1.5) { float sa = smoothstep(1.0, 0.35, length(q * vec2(1.0, 2.4))) * 0.42 * vT.w; if (sa < 0.01) discard; gl_FragColor = vec4(0.0, 0.0, 0.02, sa); return; }   // 路面に落ちる影
      if (vT.x < 0.5) { vec2 b = (q - vec2(0.0, -0.15)) / vec2(0.62, 0.5); vec2 h = (q - vec2(0.42, 0.42)) / vec2(0.3, 0.3); vec2 t = (q - vec2(-0.6, -0.05)) / vec2(0.42, 0.18);   // 降りている：胴・頭・尾
        a = max(max(smoothstep(1.0, 0.75, length(b)), smoothstep(1.0, 0.7, length(h))), smoothstep(1.0, 0.7, length(t))); }
      else { float w = sin(uTime * uFlap + vT.y) * 0.75; float x = abs(q.x); float wing = abs(q.y - (x * w - 0.02 - 0.25 * w * x * x)); float th = mix(0.17, 0.05, x);   // 飛ぶ：胴と、上下に打つ翼
        a = smoothstep(th, th * 0.45, wing) * step(x, 0.96) + smoothstep(0.26, 0.12, length(q / vec2(1.0, 1.25))); a = clamp(a, 0.0, 1.0); }
      if (a < 0.02) discard; float wingTip = vT.x > 0.5 ? smoothstep(0.18, 0.85, abs(q.x)) : 0.0; gl_FragColor = vec4(uCol * (0.85 + 0.3 * q.y) + vec3(0.46, 0.47, 0.52) * (wingTip * uTip),   /* 翼を明るく（灰色の壁の前で沈んだ。docs/121 A-3） */ a * vT.w); }`,
  }, OVER));
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 15; pts.name = 'sk_birds'; pts.visible = false; A.group.add(pts);
  const F = { st: 'idle', next: rnd(2.5, 5), z: 0, side: 1, n: 0, t: 0, count: 0, spawned: 0 };
  const allowed = () => { if (STAGE4) return false; if (STAGE5) { const s = R.s5; return !!s && (s.phase !== 'storm' || s.storm < 0.45); } return true; };
  const spawn = (hz) => { F.st = 'sit'; F.side = rnd(0, 1) < 0.5 ? -1 : 1; F.z = hz - rnd(44, 58); F.n = Math.round(rnd(KIND.n[0], KIND.n[1])); F.t = 0; F.spawned++;
    for (let i = 0; i < NB; i++) { const b = B[i]; b.on = i < F.n; if (!b.on) continue; b.x = F.side * (KIND.edge + rnd(0, 1.5)); b.y = KIND.sit * 0.42; b.z = F.z + rnd(-1.8, 1.8); b.fly = 0; b.t = 0; b.a = 0; b.wait = rnd(0, 0.28); b.ph = rnd(0, 6.28); b.vx = b.vy = b.vz = 0; } };
  const flush = (v) => { F.st = 'fly'; F.t = 0; F.count++;
    for (let i = 0; i < F.n; i++) { const b = B[i]; b.vx = F.side * rnd(0.2, 1.2); b.vy = rnd(2.6, 4.2); b.top = rnd(1.3, 2.6); b.u = rnd(0.3, 2.6); }   // 上へ・少し外へ。前へは遅い（世界の速さ u）＝乗り物から見ると v − u で画の手前へ流れ、画の端を大きく横切って後ろへ抜ける（A-2）
    if (R.bus) R.bus.emit('sk:flush', { kind: KIND.name, x: F.side * (KIND.edge + 0.5), z: F.z, n: F.n, side: F.side }); };
  const api = {
    update(rdt) {
      const on = SK ? SK.on('flush') : true, Ls = L(), hero = R.hero || Ls.hero, v = R.roll && isFinite(R.roll.v) ? R.roll.v : 0, gz = A.group.position.z;
      m.uniforms.uTime.value += rdt;
      if (!hero || !on) { if (F.st !== 'idle') { F.st = 'idle'; for (const b of B) b.on = false; } pts.visible = false; return; }
      const hz = hero.root.position.z, S0 = R.combat && R.combat.sim && R.combat.sim(), md = S0 ? S0.mode : 'title', paused = R.state && R.state.paused;
      if (paused) return;
      if (F.st === 'idle') { if (md !== 'title' && md !== 'defeat' && allowed()) { F.next -= rdt; if (F.next <= 0 && v > 4) spawn(hz); } }
      else {
        F.z += v * rdt; F.t += rdt;
        const en = Ls.enemy && Ls.enemy.root && Ls.enemy.root.visible ? Ls.enemy.root.position.z : hz, front = Math.min(hz, en);   // 近い方の乗り手（−z が先）
        if (F.st === 'sit' && front - F.z < 6.5 + 0.6 * v) flush(v);
        let alive = 0;
        for (let i = 0; i < NB; i++) { const b = B[i], k3 = i * 3, k4 = i * 4; if (!b.on) { dat[k4 + 3] = 0; dat[(NB + i) * 4 + 3] = 0; continue; }
          b.t += rdt; b.a = Math.min(1, b.a + rdt * 1.5);
          if (F.st === 'sit') { b.z += v * rdt; b.y = KIND.sit * 0.42 + Math.max(0, Math.sin(b.t * 5 + b.ph) - 0.86) * 0.05; }   // ときどき小さく跳ねる
          else { if (F.t < b.wait) b.z += v * rdt; else { b.fly = Math.min(1, b.fly + rdt * 9); b.vy += ((b.y < b.top ? 3.2 : F.t > 2.6 ? 2.5 : 0.15) - b.vy) * (1 - Math.exp(-rdt * 4));   /* 低く飛ぶ：見下ろしの画では、上へ逃げるとすぐ画の上へ出て見えなかった（撮って確認）。1.3〜2.6m で水平に流れ、乗り手の横を抜けてから上がる */ b.x += b.vx * rdt; b.y += b.vy * rdt; b.z += (v - b.u) * rdt; b.x += Math.sin(b.t * 6 + b.ph) * 0.4 * rdt; } }
          const far = F.st === 'fly' ? clamp((5.5 - F.t) / 1.5, 0, 1) : 1;   // 飛び立って 4〜5.5 秒で空へ消える
          if (b.z - hz > 16 || b.y > 14 || b.t > 40 || far <= 0) { b.on = false; dat[k4 + 3] = 0; dat[(NB + i) * 4 + 3] = 0; continue; }
          alive++; { const s3 = (NB + i) * 3, s4 = (NB + i) * 4; pos[s3] = b.x; pos[s3 + 1] = 0.03; pos[s3 + 2] = b.z - gz; dat[s4] = 2; dat[s4 + 1] = 0; dat[s4 + 2] = (b.fly > 0.5 ? KIND.span * 0.8 : KIND.sit); dat[s4 + 3] = b.a * far * clamp(1 - b.y / 5, 0, 1) * clamp((16 - (b.z - hz)) / 3, 0, 1); }
          pos[k3] = b.x; pos[k3 + 1] = b.y; pos[k3 + 2] = b.z - gz; dat[k4] = b.fly; dat[k4 + 1] = b.ph; dat[k4 + 2] = b.fly > 0.5 ? KIND.span : KIND.sit; dat[k4 + 3] = b.a * far * clamp((16 - (b.z - hz)) / 3, 0, 1); }
        if (!alive) { F.st = 'idle'; F.next = rnd(6, 10); }
        g.attributes.position.needsUpdate = g.attributes.aT.needsUpdate = true; pts.visible = alive > 0;
      }
    },
    setRes(w, h) { uRes.value.set(w, h); },
  };
  if (SK) { SK.birdStat = () => ({ st: F.st, n: B.filter((b) => b.on).length, flushed: F.count, spawned: F.spawned, dz: F.st === 'idle' ? null : +(F.z - ((R.hero && R.hero.root.position.z) || 0)).toFixed(1) }); SK.presence = F; }
  return api;
}
