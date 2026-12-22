// 描画の土台：空・霧・光・質感・仕上げ
import * as THREE from 'three';
export { THREE };
export const SUN = new THREE.Vector3(.36, .27, -1).normalize();
const V = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

// 空と霧と水面が同じ式を使うので、境目がつながる
export const ATMOS = /* glsl */`
const vec3 SUN = ${V(SUN)};
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
vec3 atmos(vec3 d){
  float s=max(dot(d,SUN),0.), y=max(d.y,0.);
  vec3 hor=mix(vec3(.225,.262,.29),vec3(.62,.44,.28),pow(s,3.)*.85);
  vec3 c=mix(hor,vec3(.085,.115,.15),1.-exp(-y*3.4));
  c+=vec3(1.,.62,.32)*(pow(s,12.)*.22+pow(s,90.)*.5);
  return c;
}`;
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogW;\n#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogW=(inverse(viewMatrix)*mvPosition).xyz;\n#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogW; uniform vec3 fogColor; uniform float fogDensity;\n${ATMOS}
vec3 applyFog(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L;
  float a=fogDensity, k=.055; float hy=max(cameraPosition.y+2.,0.); float t=d.y*k; float I=a*exp(-hy*k)*(abs(t)<1e-4?L:(1.-exp(-L*t))/t);
  float f=1.-exp(-I*2.6-L*a*.36); return mix(c,atmos(normalize(vec3(d.x,max(d.y,.015),d.z)))*.93,clamp(f,0.,1.)); }\n#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb=applyFog(min(max(gl_FragColor.rgb,vec3(0.)),vec3(40.)),vFogW);\n#endif`;

export class Renderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    this.scale = 1; this.fx = { hurt: 0, dead: 0, flash: 0 };
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0xffffff, .0027);
    this.cam = new THREE.PerspectiveCamera(56, 1, .12, 1600);
    const sun = this.sun = new THREE.DirectionalLight(0xffc48c, 4.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 1.3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .07;
    const c = sun.shadow.camera; c.near = 1; c.far = 170; this.shadowR = 26; c.left = c.bottom = -26; c.right = c.top = 26;
    this.scene.add(sun, sun.target);
    this.scene.add(new THREE.HemisphereLight(0x8fa6b8, 0x4a4034, 1.35));
    this._sky(); this._post();
  }
  _sky() {
    this.time = { value: 0 };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: this.time },
      vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform float t; ${ATMOS}
      float fb(vec2 p){ float a=.5,r=0.; for(int i=0;i<5;i++){ r+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return r; }
      void main(){ vec3 n=normalize(d); vec3 c=atmos(n); float s=max(dot(n,SUN),0.);
        if(n.y>.005){ vec2 p=n.xz/(n.y+.13); vec2 q=p*.9+vec2(t*.004,t*.002); float w=fb(q*.7+3.); float f=fb(q*vec2(1.,1.5)+w*1.3); float g=fb((q+SUN.xz*.10)*vec2(1.,1.5)+w*1.3);
          float cov=smoothstep(.38,.72,f); float lit=clamp((f-g)*3.2+.35,0.,1.);
          vec3 dark=vec3(.075,.092,.115), li=mix(vec3(.30,.33,.36),vec3(1.25,.78,.45),pow(s,2.5)); vec3 cl=mix(dark,li,lit*(.42+.58*(1.-cov))); cl+=vec3(1.5,.9,.5)*pow(s,14.)*(1.-cov)*.8;
          c=mix(c,cl,cov*.93*smoothstep(.005,.16,n.y)); }
        c+=vec3(7.,4.2,2.)*smoothstep(.99925,.9997,s)*smoothstep(.0,.05,n.y);
        gl_FragColor=vec4(c,1.); }` });
    const s = this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = 5; this.scene.add(s);
    const pm = new THREE.PMREMGenerator(this.r), es = new THREE.Scene(); const s2 = new THREE.Mesh(s.geometry, m.clone()); s2.material.vertexShader = `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`; s2.material.uniforms.t = this.time;
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.055, .05, .044), fog: false })); gnd.position.y = -.4; es.add(s2, gnd);
    this.scene.environment = pm.fromScene(es, .02, .1, 100).texture; this.scene.environmentIntensity = 1.05;
  }
  _post() {
    const mk = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: u, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `varying vec2 v; ${f}` });
    const T = () => ({ value: null });
    this.mDown = mk(`uniform sampler2D a; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); c+=min(texture2D(a,v+px*vec2(-1,-1)).rgb,vec3(12.)); c+=min(texture2D(a,v+px*vec2(1,-1)).rgb,vec3(12.)); c+=min(texture2D(a,v+px*vec2(-1,1)).rgb,vec3(12.)); c+=min(texture2D(a,v+px*vec2(1,1)).rgb,vec3(12.)); c*=.25; float l=max(c.r,max(c.g,c.b)); c*=mix(1.,smoothstep(.75,1.7,l),th); gl_FragColor=vec4(c,1.); }`, { a: T(), px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.mUp = mk(`uniform sampler2D a,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(a,v+px*vec2(x,y)).rgb*w; } gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.95,1.); }`, { a: T(), b: T(), px: { value: new THREE.Vector2() } });
    this.mEnd = mk(`uniform sampler2D a,b; uniform vec2 sun; uniform float ray,t,hurt,dead,flash,asp; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      vec3 aces(vec3 x){ x*=.86; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(a,v).rgb; vec3 g=texture2D(b,v).rgb; float n=hh(gl_FragCoord.xy+t);
        vec3 r=vec3(0.); vec2 d=(sun-v)/13.; vec2 p=v+d*(.35+.5*n); float w=1.; for(int i=0;i<12;i++){ r+=texture2D(b,p).rgb*w; p+=d; w*=.9; } c+=g*.06+r*.014*ray*vec3(1.,.8,.62);
        c=aces(c*1.32); float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.88); c=mix(c,c*vec3(.90,1.0,1.10),(1.-smoothstep(0.,.45,l))*.55); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.28);
        vec2 q=(v-.5)*vec2(min(asp,1.6),1.); float vg=1.-dot(q,q)*.62; c*=vg; c=mix(c,c*vec3(1.1,.35,.3),hurt*.75*smoothstep(.28,.85,length(q))); c=mix(c,vec3(l*.42),dead); c+=flash; c+=(n-.5)*.016; gl_FragColor=vec4(c,1.); }`,
      { a: T(), b: T(), sun: { value: new THREE.Vector2() }, ray: { value: 0 }, t: { value: 0 }, hurt: { value: 0 }, dead: { value: 0 }, flash: { value: 0 }, asp: { value: 1 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mEnd); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); this.r.setSize(W, H, false);
    this.cam.aspect = w / h; this.cam.fov = w > h ? 50 : 66; this.cam.updateProjectionMatrix(); this.setScale(this.scale, true);
  }
  setScale(s, force) {
    if (!force && Math.abs(s - this.scale) < .04) return; this.scale = s; const W = Math.round(this.w * this.dpr * s), H = Math.round(this.h * this.dpr * s);
    const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt?.dispose(); this.dn?.forEach(x => x.dispose()); this.up?.forEach(x => x.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: true, samples: this.msaa ?? 4 }); this.dn = []; this.up = [];
    for (let i = 0, a = W >> 1, b = H >> 1; i < 5; i++, a >>= 1, b >>= 1) { a = Math.max(a, 2); b = Math.max(b, 2); this.dn.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 4) this.up.push(new THREE.WebGLRenderTarget(a, b, o)); }
  }
  pass(m, out) { this.quad.material = m; this.r.setRenderTarget(out); this.r.render(this.qs, this.qc); }
  render(focus, dt) {
    this.time.value += dt; const c = this.cam, r = this.r, R = this.shadowR; r.info.reset();
    const g = 2 * R / 2048 * 4, f = focus.clone(); f.x = Math.round(f.x / g) * g; f.y = Math.round(f.y / g) * g; f.z = Math.round(f.z / g) * g;
    this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(SUN, 80);
    r.setRenderTarget(this.rt); r.render(this.scene, c);
    let src = this.rt; const D = this.mDown.uniforms, U = this.mUp.uniforms;
    this.dn.forEach((t, i) => { D.a.value = src.texture; D.px.value.set(.5 / src.width, .5 / src.height); D.th.value = i ? 0 : 1; this.pass(this.mDown, t); src = t; });
    for (let i = 3; i >= 0; i--) { U.a.value = src.texture; U.b.value = this.dn[i].texture; U.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    const E = this.mEnd.uniforms; E.a.value = this.rt.texture; E.b.value = src.texture; const s = c.position.clone().addScaledVector(SUN, 500).project(c); const fw = c.getWorldDirection(new THREE.Vector3()).dot(SUN);
    E.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); E.ray.value = THREE.MathUtils.smoothstep(fw, .15, .75); E.t.value = this.time.value % 10; E.asp.value = c.aspect; for (const k in this.fx) E[k].value = this.fx[k];
    this.pass(this.mEnd, null);
  }
}

// ---- 三方向から貼る質感（UVなしの建物・岩用） ----
export const texReady = [];
const TL = new THREE.TextureLoader(), cache = {};
export function tex(url, srgb, aniso = 4) { if (cache[url]) return cache[url]; let ok; texReady.push(new Promise(r => ok = r)); const t = TL.load(url, () => ok(), undefined, () => ok()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return cache[url] = t; }
export function triMat(name, scale, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: o.metal ?? 0 }), u = { tC: { value: tex(`assets/tex/${name}_c.webp`, true) }, tN: { value: tex(`assets/tex/${name}_n.webp`) }, tint: { value: new THREE.Color(...(o.tint ?? [1, 1, 1])) }, wetY: o.wetY ?? { value: -99 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 nao; varying vec3 vOP,vON; varying float vAO,vWY; varying mat3 vNM;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(nao.xyz);')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n mat4 iM=mat4(1.);\n#ifdef USE_INSTANCING\n iM=instanceMatrix;\n#endif\n float sc=length(iM[0].xyz); vOP=position*sc*${scale.toFixed(3)}; vON=normalize(nao.xyz); vAO=max(nao.w,0.); vNM=mat3(modelViewMatrix)*mat3(iM)/sc; vWY=(modelMatrix*iM*vec4(position,1.)).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tC,tN; uniform vec3 tint; uniform float wetY; varying vec3 vOP,vON; varying float vAO,vWY; varying mat3 vNM; float gR;`)
      .replace('#include <map_fragment>', `vec3 oN=normalize(vON+1e-5); vec3 bw=pow(abs(oN),vec3(5.)); bw/=bw.x+bw.y+bw.z; vec2 ux=vec2(vOP.z*sign(oN.x)*-1.,vOP.y), uy=vec2(vOP.x,-vOP.z), uz=vec2(vOP.x*sign(oN.z),vOP.y); ${o.grain === 'z' ? 'ux=ux.yx; uy=uy.yx;ux.x*=.5;uy.x*=.5;' .replace('ux.x*=.5;uy.x*=.5;', '') : ''}
        diffuseColor.rgb*=(texture2D(tC,ux).rgb*bw.x+texture2D(tC,uy).rgb*bw.y+texture2D(tC,uz).rgb*bw.z)*tint; float wt=smoothstep(wetY+1.1,wetY+.1,vWY+oN.y*.3); diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt);`)
      .replace('#include <roughnessmap_fragment>', `vec3 nx=texture2D(tN,ux).rgb,ny=texture2D(tN,uy).rgb,nz=texture2D(tN,uz).rgb; gR=nx.b*bw.x+ny.b*bw.y+nz.b*bw.z; float roughnessFactor=clamp(gR*mix(1.,.55,wt),.05,1.);`)
      .replace('#include <normal_fragment_maps>', `vec2 a=nx.rg*2.-1.,b=ny.rg*2.-1.,c=nz.rg*2.-1.; vec3 dn=vec3(0.,a.y,-a.x*sign(oN.x))*bw.x+vec3(b.x,0.,-b.y)*bw.y+vec3(c.x*sign(oN.z),c.y,0.)*bw.z; normal=normalize(vNM*(oN+dn*${(o.bump ?? 1).toFixed(2)}));`)
      .replace('#include <aomap_fragment>', `float ao=vAO*vAO; reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=mix(.55,1.,vAO);`);
  }; m.customProgramCacheKey = () => name + scale + (o.grain || '') + (o.bump || ''); return m;
}
export async function loadEnv() {
  const [j, b] = await Promise.all([fetch('assets/env.json').then(r => r.json()), fetch('assets/env.bin').then(r => r.arrayBuffer())]); const out = {};
  for (const k in j) { const e = j[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, e.o, e.v * 3), 3)); const n = new THREE.BufferAttribute(new Int8Array(b, e.o + e.v * 12, e.v * 4), 4, true); g.setAttribute('nao', n); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, e.o + e.v * 16, e.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); out[k] = { g, mat: e.mat }; }
  return out;
}
