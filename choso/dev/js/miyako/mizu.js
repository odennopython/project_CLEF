// 溺れ都の水：段ごとに堰き止められた面。潮が引くと SHIO だけ下がる。色と波は海の式（world.js の水）のまま、面だけを足す
import { THREE } from '../engine.js';
import { SHIO } from './kazu.js';
// 海の式を、堰の中の静かな水へ：波を寝かせ、底を青緑に沈め、低い向きの映り込みは空でなく都の石を映す
const shizuka = f => { const R = (a, b) => { if (f.split(a).length !== 2) throw Error('水の式が変わった ' + a.slice(0, 40)); f = f.replace(a, b); }; R('g.xy*=am; va=g.z*am*am;', 'g.xy*=am*.30; va=g.z*am*am*.09;'); R('deep=mix(deep,vec3(.012,.060,.058),basin);', 'deep=mix(vec3(.020,.052,.040),vec3(.003,.019,.021),smoothstep(0.,2.4,dep));'); R('float ho=0.;', 'float ho=0.; { float e=vn(vec2(atan(r.x,r.z)*5.,w.x*.02+w.z*.02))*.22; sk=mix(vec3(.030,.052,.054),sk*vec3(.80,.95,.93),smoothstep(.10+e,.30+e,r.y)); }'); return f; };
export class Mizu {
  constructor(W, J) {
    this.W = W; const { x0, z0, w, h } = this.mz = J.mz, S = this.S = J.sui, B = this.B = new Uint8Array(w * h), P = [], I = [], up = new Set(); for (const [v, i, j, a, b] of J.obi) { for (let y = j; y < j + b; y++) B.fill(v, y * w + i, y * w + i + a); const o = P.length / 3, y = S[v - 1][0]; P.push(x0 + i * 2, y, z0 + j * 2, x0 + (i + a) * 2, y, z0 + j * 2, x0 + i * 2, y, z0 + (j + b) * 2, x0 + (i + a) * 2, y, z0 + (j + b) * 2); I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere(); const s = W.pool.material, m = this.m = new THREE.ShaderMaterial({ transparent: true, fog: true, side: 2, depthWrite: false, blending: s.blending, blendSrc: s.blendSrc, blendDst: s.blendDst, blendSrcAlpha: s.blendSrcAlpha, blendDstAlpha: s.blendDstAlpha, uniforms: { ...s.uniforms, arena: { value: 1 }, kabe: { value: 0 }, basin: { value: 0 } }, vertexShader: s.vertexShader, fragmentShader: shizuka(s.fragmentShader) });
    const q = this.o = new THREE.Mesh(g, m); q.renderOrder = 6; q.name = 'miyako_mizu';
  }
  get sagari() { return -(1 - this.W.kOf(this.W.tide)) * SHIO; }
  tick() { this.o.position.y = this.sagari; }
  /** その場所の都の水の高さ。無い所は -999 */
  at(x, z) { const { x0, z0, w, h } = this.mz, i = Math.floor((x - x0) / 2), j = Math.floor((z - z0) / 2); if (i < 0 || j < 0 || i >= w || j >= h) return -999; const v = this.B[j * w + i]; return v ? this.S[v - 1][0] + this.sagari : -999; }
}
