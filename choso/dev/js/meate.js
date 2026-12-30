// 目当ての光（docs/92 の 6、docs/95）：行き先の真上に立つ、細い本物の光。屋根の上から見え、近づくと足もとの物に譲って薄れる。まだの物は青白、済んだ物は金
//  地上の六人の主の光（guide.js の _pillars）と同じ、二本の筋がからむ形。昼の明るい空でも見えるよう、加算でなく、後ろを少し隠して光らせる
import { THREE } from './engine.js';
export class Meate {
  /** n 本まで。time は R.time（{value}） */
  constructor(scene, time, n = 6, taka = 300) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('A', this.A); g.setAttribute('B', this.B); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: time, H: { value: taka } },
      vertexShader: 'attribute vec4 A; attribute vec2 B; uniform float H; varying vec4 q; void main(){ float D=distance(A.xyz,cameraPosition); vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); float w=max(1.4,D*.018)*(1.+.3*position.y); q=vec4(position.xy,A.w*mix(.30,1.,smoothstep(12.,70.,D)),B.x); float h=H*B.y; vec3 p=A.xyz+vec3(0.,position.y*h,0.)+r*position.x*w; gl_Position=q.z*B.y<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform float t,H; varying vec4 q; void main(){ float h=q.y*H, w1=sin(h*.055-t*.42)*.26+sin(h*.13+t*.31)*.10, w2=sin(h*.047+t*.36+2.1)*.30+sin(h*.17-t*.27)*.09, a=q.x-w1, b=q.x-w2, c=exp(-a*a*52.)*(.6+.4*sin(h*.09-t*.8))+exp(-b*b*70.)*(.5+.4*sin(h*.07-t*.63+1.7)), f=pow(1.-q.y,1.5)*smoothstep(0.,.045,q.y)*q.z, e=exp(-q.x*q.x*4.)*(1.-q.x*q.x); vec3 k=mix(vec3(.46,.82,1.20),vec3(1.15,.58,.12),q.w); float al=clamp((c*1.5+e*.42)*f,0.,.96); gl_FragColor=vec4((k*(c*2.0+e*.42)+vec3(.9)*c*c*.7)*f,al); }' });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; scene.add(o); this.L = Array.from({ length: n }, () => ({ k: 0, k1: 0, kin: 0, kin1: 0, h: 0 }));
  }
  /** i 番の光：所、見せる強さ k（0 で消える）、金か */
  oku(i, x, y, z, k, kin) { const q = this.L[i]; if (q.x !== x || q.y !== y || q.z !== z) { q.x = x; q.y = y; q.z = z; q.d = 1; } q.k1 = k; q.kin1 = kin; }
  /** 立つ時は 1.2 秒で空へ伸び、消える時は薄れる */
  tick(dt) { let d = 0; this.L.forEach((q, i) => { const k = q.k + Math.max(-dt * .5, Math.min(dt * 2, q.k1 - q.k)), kin = q.kin + Math.max(-dt * .7, Math.min(dt * .7, q.kin1 - q.kin)), h = q.k1 > 0 ? Math.min(1, q.h + dt / 1.2 * (1.05 - q.h) * 2) : k <= 0 ? 0 : q.h; if (k !== q.k || kin !== q.kin || h !== q.h || q.d) { q.k = k; q.kin = kin; q.h = h; q.d = 0; this.A.setXYZW(i, q.x ?? 0, q.y ?? 0, q.z ?? 0, k); this.B.setXY(i, kin, h); d = 1; } }); if (d) this.A.needsUpdate = this.B.needsUpdate = true; this.o.visible = this.L.some(q => q.k > .01); }
  sute() { this.o.removeFromParent(); this.o.geometry.dispose(); this.o.material.dispose(); }
}
