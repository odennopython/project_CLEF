// 昇る雨（docs/120 §3）：葬られぬ者の居る所だけ、雨が地から空へ昇る。遠くからは、雲の下に立つ細い灰色の雨脚。光らせない
//  柱の色は、その向きの地平の明るさから取った灰色。明るい空の前では暗く、暗い山の前では明るく見える
//  口は meate.js の Meate と同じ（oku・tick・sute）。命令は二つ：遠くの雨脚（と、雲に着く所の暗い寄り）、300m 以内の昇る粒（一番近い一本だけ）
//  葬ったら hofuru(i)：その雨が普通の雨になって一度だけ降り、止む
import { THREE, G, ATMOS } from './engine.js'; import { tama, utsuru } from './habuku.js';
const H = 430 /* 雲の底まで m */, NF = 360 /* 粒 */, RF = 17 /* 粒の立つ輪の半径 m */, HF = 46 /* 粒を出す高さ m */, FURU = 11 /* 葬った後に降る秒 */, { min, max, hypot } = Math;
const IRO = `${ATMOS} /* 後ろが空の所は、その空より暗い灰色。後ろが地面の所は、霞んだ明るい灰色 */ vec3 ameIro(vec3 v,float ku){ v=normalize(v); vec3 a=atmos(normalize(vec3(v.x,max(v.y,.02),v.z))), h=atmos(normalize(vec3(v.x,.03,v.z))); float l=dot(a,vec3(.3,.6,.1)), m=dot(h,vec3(.3,.6,.1)); return mix(vec3(.94,.99,1.04)*(m*.34+.030),mix(vec3(l),a,.30)*ku,smoothstep(-.012,.030,v.y)); }`;
export class NoboruAme {
  constructor(scene, time, n = 6) {
    this.L = Array.from({ length: n }, () => ({ k: 0, k1: 0, h: 0, f: 0 })); const u9 = { t: time, uTk: G.uTk, uTcS: G.uTcS, uTcK: G.uTcK, uTcB: G.uTcB, uTcN: G.uTcN, uNq: G.uNq }, mk = (u, vs, fs) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...u9, ...u }, vertexShader: vs, fragmentShader: fs });
    // 遠くの雨脚。z=1 の四角は、雲に着く所の暗い寄り
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...[0, .04, .09, .16, .26, .42, .68, 1].flatMap(y => [-1, y, 0, 1, y, 0]), -1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1], 3)); g.setIndex([0, 1, 2, 3, 4, 5, 6, 8].flatMap(i => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2])); /* 色が地平の上と下で替わるので、高さで割る */ this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('A', this.A); g.setAttribute('B', this.B); g.instanceCount = n;
    const o = this.o = new THREE.Mesh(g, mk({}, `attribute vec4 A; attribute vec2 B; varying vec4 q; varying vec3 c; varying vec2 sk; ${IRO}
      void main(){ vec3 e=A.xyz-cameraPosition; float D=length(e), k=A.w*mix(.0,1.,smoothstep(70.,230.,D)); vec3 r=normalize(vec3(-e.z,0.,e.x)); float w=max(11.,D*.050), h=${H}.; bool kp=position.z>.5; vec3 p=kp?A.xyz+vec3(0.,h-w*.55+position.y*w*1.35,0.)+r*position.x*w*2.6:A.xyz+vec3(0.,position.y*h*min(1.,B.y*1.3)-1.,0.)+r*position.x*w; if(kp) k*=smoothstep(.75,1.,B.y); q=vec4(position.xy,k,B.x); sk=vec2(float(gl_InstanceID)*3.7,position.z); c=ameIro(p-cameraPosition,.42); gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec4 q; varying vec3 c; varying vec2 sk; uniform float t; uniform highp sampler2D uNq; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=texelFetch(uNq,ivec2(i)&255,0); q.xy=mix(q.xz,q.yw,f.x); return mix(q.x,q.y,f.y); }
      void main(){ float s=sk.x; if(sk.y>.5){ /* 雲の寄り：下へ垂れた、ちぎれた暗がり */ vec2 p=vec2(q.x,q.y*2.-1.); float n=vn(vec2(p.x*2.6+s,p.y*2.+t*.03))*.6+vn(vec2(p.x*6.1-s,p.y*4.5-t*.05))*.4, a=exp(-dot(p*vec2(1.5,1.35),p*vec2(1.5,1.35))*1.6)*smoothstep(1.,.55,abs(p.x))*smoothstep(1.,.5,abs(p.y))*smoothstep(.15,.75,n+.18); a*=.62*q.z; if(a<.004) discard; gl_FragColor=vec4(c*.80*a,a); return; }
        float y=q.y, h=y*${H}., v=q.w<.5?1.:-1.5; /* 昇る。葬った後は降る */ float x=q.x+(vn(vec2(h*.0052-t*.012*v,s))-.5)*.50*smoothstep(0.,.5,y)+(vn(vec2(h*.019-t*.05*v,s+5.))-.5)*.16; float w=mix(.34,.60,y*y)+.10*exp(-y*30.);
        float s1=vn(vec2(x*5.5+s*3.,h*.0085-t*.17*v)), s2=vn(vec2(x*17.+s*5.,h*.021-t*.46*v)), s3=vn(vec2(x*41.+s,h*.05-t*1.1*v)); float d=exp(-x*x/(w*w)*1.7)*(.52+1.15*(s1-.40)+.60*(s2-.45)+.35*(s3-.5)); /* 縦に引いた雨脚の束 */
        d*=smoothstep(0.,.012,y)*mix(1.,.72,y)*smoothstep(1.,.92,y)*smoothstep(1.,.70,abs(q.x)); d+=.35*exp(-y*60.)*exp(-x*x*9.)*(.5+s1); /* 地から水が離れる所の煙り */ float a=(1.-exp(-max(d,0.)*2.2))*q.z*.88; if(a<.004) discard; gl_FragColor=vec4(c*(.86+.30*s2)*a,a); }`)); o.frustumCulled = false; o.renderOrder = 6; o.name = 'noboru_ame'; scene.add(o);
    // 近くの粒：一番近い一本だけ
    const g2 = new THREE.InstancedBufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g2.setIndex([0, 1, 2, 1, 3, 2]); g2.instanceCount = NF; g2.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: NF * 4 }, (_, i) => (Math.sin(i * 127.1 + 11.7) * 43758.5453 % 1 + 1) % 1)), 4));
    this.C = { value: new THREE.Vector4(0, 0, 0, 0) }; this.F = { value: 0 }; const w = this.w = new THREE.Mesh(g2, mk({ C: this.C, F: this.F }, `attribute vec4 s; uniform vec4 C; uniform float t,F; varying vec3 c; varying vec2 q; ${IRO}
      void main(){ float u=fract(s.x+t*(.13+.10*s.y)), v=F<.5?u:1.-u, an=s.z*6.2832, R=sqrt(s.w)*${RF}.; vec3 b=C.xyz+vec3(cos(an)*R,v*${HF}.*(.5+.5*s.y),sin(an)*R), e=b-cameraPosition; float D=length(e), l=mix(.35,1.5,s.y)*(1.+D*.012)*smoothstep(0.,.10,u), wd=max(.010,D*.00105); vec3 r=normalize(vec3(-e.z,0.,e.x)); vec3 p=b+r*position.x*wd+vec3(0.,position.y*l,0.); float k=C.w*smoothstep(0.,.05,u)*smoothstep(1.,.72,u)*smoothstep(1.2,3.,D)*(.55+.45*s.w); q=vec2(position.y,k); c=ameIro(e,.55); gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec3 c; varying vec2 q; void main(){ float a=q.y*.60*smoothstep(0.,.35,q.x)*smoothstep(1.,.55,q.x); if(a<.004) discard; gl_FragColor=vec4(c*1.25*a,a); }`)); w.frustumCulled = false; w.renderOrder = 7; w.name = 'noboru_tsubu'; w.visible = false; scene.add(w);
    tama(o, c => this.L.some(q => { if (!(q.k > .01)) return false; const e = c.matrixWorld.elements, l = hypot((q.x ?? 0) - e[12], (q.z ?? 0) - e[14]); return utsuru(c, q.x ?? 0, (q.y ?? 0) + H * .5, q.z ?? 0, H * .5 + 20 + l * .09); }));
  }
  /** i 番の雨：所、強さ k（0 で消える）。最後の一つ（金か）は Meate と揃えるためで、使わない */
  oku(i, x, y, z, k) { const q = this.L[i]; if (q.f > 0) return; if (q.x !== x || q.y !== y || q.z !== z) { q.x = x; q.y = y; q.z = z; q.d = 1; } q.k1 = k; }
  /** 葬った：普通の雨になって一度だけ降り、止む */
  hofuru(i) { const q = this.L[i]; if (!q || q.f > 0) return; q.f = FURU; q.k1 = 1; q.d = 1; }
  tick(dt, p) {
    let d = 0, b = null, bd = 300; this.L.forEach((q, i) => { if (q.f > 0) { q.f -= dt; if (q.f < 3.5) q.k1 = 0; if (q.f <= 0) { q.f = 0; q.k = q.k1 = q.h = 0; } q.d = 1; } const k = q.k + max(-dt * .3, min(dt * .6, q.k1 - q.k)), h = q.k1 > 0 ? min(1, q.h + dt / 3) : k <= 0 ? 0 : q.h; if (k !== q.k || h !== q.h || q.d) { q.k = k; q.h = h; q.d = 0; this.A.setXYZW(i, q.x ?? 0, q.y ?? 0, q.z ?? 0, k); this.B.setXY(i, q.f > 0 ? 1 : 0, h); d = 1; } if (p && k > .01) { const l = hypot(q.x - p.x, q.z - p.z); if (l < bd) { bd = l; b = q; } } });
    if (d) this.A.needsUpdate = this.B.needsUpdate = true; this.o.visible = this.L.some(q => q.k > .01); this.w.visible = !!b; if (b) { const k = min(1, (300 - bd) / 60); this.C.value.set(b.x, b.y, b.z, b.k * k); this.F.value = b.f > 0 ? 1 : 0; }
  }
  akari() { return []; }
  sute() { for (const o of [this.o, this.w]) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } }
}
