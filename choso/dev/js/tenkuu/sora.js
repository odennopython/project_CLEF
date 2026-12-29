// 都の空：雲の海（波打つ面）と、日と空気の色。地上の空の式（engine.js）の都の側と色がつながる
import { THREE, G, ATMOS, FOG } from '../engine.js';
import { O, UMI } from './kazu.js';
export class Sora {
  constructor(R) {
    this.R = R; const P = [], I = [], NR = 74, NA = 120; for (let j = 0; j <= NR; j++) { const r = 14 * (Math.exp(j / NR * 6.45) - 1) ; for (let i = 0; i < NA; i++) { const a = (i + (j % 2) * .5) / NA * Math.PI * 2; P.push(Math.sin(a) * r, 0, Math.cos(a) * r); } } for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA, c = a + NA, d = b + NA; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const u = { t: R.time, fogDensity: { value: 0 }, uLow: G.uLow, uAir: G.uAir };
    const KUMO = `float kumo(vec2 p,float px){ vec2 q=p*.0042+vec2(t*.0016,t*.0009); float a=vn(q)*.55+vn(q*2.1+7.)*.27; a+=vn(q*4.7+t*.004)*.13*(1.-smoothstep(20.,60.,px)); a=1.-abs(a*2.-.95); return a*a*(1.6-.6*a); }`;
    const m = new THREE.ShaderMaterial({ fog: false, uniforms: u, vertexShader: `uniform float t; uniform highp sampler2D uNq; float h9; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=texelFetch(uNq,ivec2(i)&255,0); q.xy=mix(q.xz,q.yw,f.x); return mix(q.x,q.y,f.y); } ${KUMO} varying vec3 w; varying float vh; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; float d=length(position.xz); vh=kumo(w.xz,d*.02); w.y+=(vh-.5)*46.*smoothstep(9000.,2500.,d)-(d*d)/5.2e7*20.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec3 w; varying float vh; uniform float t,fogDensity; uniform vec4 uLow,uAir; ${ATMOS} ${FOG} ${KUMO} void main(){ vec3 V=normalize(cameraPosition-w); float D=distance(cameraPosition,w), px=max(.5,D*.02), e=max(3.,D*.02); float h=kumo(w.xz,px), hx=kumo(w.xz+vec2(e,0.),px), hz=kumo(w.xz+vec2(0.,e),px); float f=1.-smoothstep(300.,1500.,D); if(f>.01){ vec2 q=w.xz*.05+vec2(t*.02,0.); float a=vn(q)*.6+vn(q*2.7)*.4; h+=(a-.5)*.10*f; hx+=(vn(q+vec2(e*.05,0.))*.6+vn((q+vec2(e*.05,0.))*2.7)*.4-.5)*.10*f; hz+=(vn(q+vec2(0.,e*.05))*.6+vn((q+vec2(0.,e*.05))*2.7)*.4-.5)*.10*f; }
        vec3 n=normalize(vec3((h-hx)*46./e*1.2,1.,(h-hz)*46./e*1.2)); float s=max(dot(-V,SUN),0.), l=clamp(dot(n,SUN)*1.15+.12,0.,1.); vec2 sd=normalize(SUN.xz); float sh=clamp(1.-(kumo(w.xz+sd*60.,px)-h)*2.2,0.,1.); l*=.35+.65*sh; vec3 c=mix(mix(vec3(.20,.20,.30),vec3(.36,.30,.34),h),mix(vec3(1.25,.80,.46),vec3(1.65,1.22,.80),h),l); c+=vec3(1.5,.85,.38)*pow(s,5.)*(.35+.65*h)*.55; gl_FragColor=vec4(applyFog(c,w),1.); }` });
    const o = this.umi = new THREE.Mesh(g, m); o.frustumCulled = false; o.name = 'kumo_umi'; o.visible = false; o.renderOrder = 4; R.scene.add(o);
  }
  tick(c) { this.umi.position.set(Math.round(c.position.x / 8) * 8, O.y + UMI, Math.round(c.position.z / 8) * 8); }
  /** 都の光へ／地上の光へ */
  kae(on, kage) { const R = this.R, s = R.sun; if (on) { this.o ??= { c: s.color.clone(), i: s.intensity, sh: G.uShade.value, e: R.scene.environmentIntensity }; s.color.setRGB(1, .66, .34); s.intensity = 5.6; G.uShade.value = kage; G.uTk.value.set(1, O.x - 768, O.z - 576, O.y); this.umi.visible = true; } else if (this.o) { s.color.copy(this.o.c); s.intensity = this.o.i; G.uShade.value = this.o.sh; G.uTk.value.set(0, 0, 0, 0); this.umi.visible = false; } }
}
