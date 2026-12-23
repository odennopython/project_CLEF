// 滑空：難破船の帆布と鯨の骨の凧。落ちている時に回避で広げ、もう一度で畳む。息（スタミナ）が続く間だけ飛べる（満タン100で約10秒）
// 高い所へ登った分だけ、遠くへ行ける。登る・飛ぶ・降りるが一つの輪になる
import { THREE } from './engine.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), damp = (k, dt) => 1 - Math.exp(-k * dt), V3 = THREE.Vector3;
export const G = { open: .25, cost0: 5, cost: 9.2, v: 8.2, fast: 10.6, slow: 5.4, sink: 1.55, turn: 1.55, min: 1.6 };
export class Glide {
  constructor(W, scene) { this.W = W; this.on = null; this.mesh = sail(); this.mesh.visible = false; scene.add(this.mesh); }
  can(P) { if (!this.on && !P.dead && !P.inAir && !(P.slv > 0) && P.stm > G.cost0 + 3 && (this.W.updraft?.(P.pos) ?? 0) > 0) return 'up'; return !this.on && (P.inAir || P.slv > 0) && !P.dead && P.stm > G.cost0 + 3 && (P.slv > 0 || P.pos.y - this.W.ground(P.pos.x, P.pos.z, P.pos.y) > G.min); }
  open(P, lift) { const hop = P.slv > 0 || lift; this.on = { t: 0, open: 0, bank: 0, pitch: 0, v: clamp((P.sp ?? 0) + 3, 4, 8), vy: hop ? 4.6 : Math.max(-3.2, Math.min(0, P.yv ?? 0) * .35) }; P.gl = this.on; P.stm -= G.cost0; P.slv = 0; P.yv = 0; P.inAir = 1; P.fy = undefined; }
  close(P) { if (!this.on) return; this.on = null; P.gl = null; P.yv = 0; P.fy = P.pos.y; P.glT = 0; }
  // 一コマ。返り値：'' 飛んでいる ／ 'land' 降りた ／ 'tired' 息切れ ／ 'wall' ぶつかった ／ 'wet' 水
  step(P, IN, d, dt, water) {
    const g = this.on, W = this.W, p = P.pos; g.t += dt; g.open = clamp(g.t / G.open, 0, 1);
    const fwd = d ? Math.cos(wrap(d.a - P.face)) * d.m : 0, sd = d ? clamp(wrap(d.a - P.face) / 1.1, -1, 1) * d.m : 0, up = W.updraft?.(p) ?? 0;
    g.bank += (sd - g.bank) * damp(4.5, dt); g.pitch += ((d ? clamp(fwd, -1, 1) : 0) - g.pitch) * damp(4, dt); P.face = wrap(P.face + g.bank * G.turn * dt * g.open);
    const vt = g.pitch > 0 ? G.v + (G.fast - G.v) * g.pitch : G.v + (G.v - G.slow) * g.pitch, sk = G.sink * (1 + Math.max(0, g.pitch) * .75 + Math.max(0, -g.pitch) * .35 + Math.abs(g.bank) * .45); g.v += (vt - g.v) * damp(1.6, dt); g.vy += ((up > 0 ? up : -sk) - g.vy) * damp(3.2 * g.open + .3, dt);
    P.stm -= G.cost * (up > 0 ? .25 : 1) * dt; P.stW = .5; g.up = up > 0; const x0 = p.x, z0 = p.z, s = Math.sin(P.face), c = Math.cos(P.face); W.move(p, s * g.v * dt, c * g.v * dt, P.r); p.y += g.vy * dt; const gone = ((p.x - x0) * s + (p.z - z0) * c) / dt; P.sp = g.v; P.vx = 0; P.vz = g.v;
    const gy = W.ground(p.x, p.z, p.y); if (p.y <= gy + .12 && g.vy > 0 && g.t < .6) p.y = Math.max(p.y, gy + .02); else if (p.y <= gy + .12) { p.y = gy; this.close(P); P.fy = undefined; P.inAir = 0; P.sp = Math.min(5, g.v * .6); return 'land'; } if (water !== undefined && p.y < water + .3) { this.close(P); P.fy = undefined; return 'wet'; }
    g.hit = g.t > .3 && gone < g.v * .35 ? (g.hit ?? 0) + dt : 0; if (g.hit > .12) { this.close(P); return 'wall'; } if (P.stm <= 0) { P.stm = -6; this.close(P); return 'tired'; } return '';
  }
  // 帆を手の上へ。畳む時は 0.18 秒で消える
  show(P, dt) {
    const m = this.mesh, g = this.on; this.k = clamp((this.k ?? 0) + (g ? dt / G.open : -dt / .18), 0, 1); if (!this.k) { m.visible = false; return; } if (g) this.last = { bank: g.bank, pitch: g.pitch }; const L = this.last ?? { bank: 0, pitch: 0 }, e = this.k * this.k * (3 - 2 * this.k);
    m.visible = true; m.position.set(P.pos.x, P.pos.y + 2.12, P.pos.z); m.rotation.set(-.16 + L.pitch * .16, P.face, 0, 'YXZ'); m.rotateZ(L.bank * -.42); m.scale.set(.12 + .88 * e, .5 + .5 * e, .4 + .6 * e); m.userData.t.value += dt;
  }
}
// 仮の形（人物班の tako が届いたら差し替える）：骨三本と、風で膨らむ帆布
function sail() {
  const g = new THREE.Group(), t = { value: 0 }, bone = new THREE.MeshStandardMaterial({ color: 0xb9ae96, roughness: .75 }), rod = (a, b, r = .022) => { const d = new V3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r, d.length(), 6), bone); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m); };
  const N = new V3(0, .42, 1.05), L = new V3(-1.35, .30, -.55), R = new V3(1.35, .30, -.55), T = new V3(0, .40, -.62); rod(N, L, .026); rod(N, R, .026); rod(N, T, .026); rod(new V3(-.92, .33, .02), new V3(.92, .33, .02), .02); rod(new V3(-.36, -.12, .06), new V3(.36, -.12, .06), .019); for (const s of [-1, 1]) { rod(new V3(s * .33, -.12, .06), new V3(s * .05, .41, .30), .012); rod(new V3(s * .33, -.12, .06), new V3(s * .30, .34, -.30), .012); }
  const P = [], U = [], I = [], n = 10; for (const s of [-1, 1]) { const o = P.length / 3, E = s < 0 ? L : R; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, a = N.clone().lerp(T, v), b = N.clone().lerp(E, v), q = a.lerp(b, u), sag = Math.sin(u * Math.PI) * v * .26, scal = u * (1 - u) * .5 * (v > .999 ? 1 : 0); P.push(q.x, q.y + sag, q.z + scal); U.push(u * s * .5 + .5, v); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); e.setIndex(I); e.computeVertexNormals(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.gt = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float gt; varying vec2 vS;').replace('#include <begin_vertex>', 'vec3 transformed=position; vS=uv; float w=uv.y*(1.-pow(abs(uv.x*2.-1.),4.)); transformed.y+=(sin(gt*17.+uv.y*9.+uv.x*7.)*.012+sin(gt*31.+uv.y*21.)*.006)*w*2.;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }').replace('#include <map_fragment>', 'float th=.90+.10*sin(vS.x*900.)*sin(vS.y*620.), seam=smoothstep(.012,.0,abs(fract(vS.y*3.+.1)-.5)-.0), pt=step(.62,vS.x)*step(vS.x,.78)*step(.52,vS.y)*step(vS.y,.80), st=h1(floor(vS*vec2(9.,7.)))*.10; vec3 cl=mix(vec3(.40,.36,.28),vec3(.27,.20,.12),pt)*(th-st); cl=mix(cl,cl*.55,seam*.7); cl*=mix(.62,1.,smoothstep(0.,.12,1.-vS.y)); diffuseColor.rgb=cl;').replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse+=diffuseColor.rgb*.22;'); }; const c = new THREE.Mesh(e, m); c.castShadow = c.receiveShadow = true; g.add(c); g.userData.t = t; return g;
}
