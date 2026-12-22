// 島：地形・草・水・建物の配置と当たり
import { THREE, ATMOS, triMat, tex, SUN } from './engine.js';
export const LOW = -.55, HIGH = 2.75, ARENA_Y = 22;
const N = 513, H0 = 256;
export class World {
  constructor(R, env, level, terr) {
    this.R = R; this.scene = R.scene; this.env = env; this.level = level; this.col = []; this.plat = []; this.tide = LOW; this.tideTo = LOW; this.wet = { value: LOW };
    const u = new Uint16Array(terr, 0, N * N); this.h = new Float32Array(N * N); for (let i = 0; i < u.length; i++) this.h[i] = u[i] / 65535 * 48 - 12;
    this.path = new Uint8Array(terr, N * N * 2, N * N); this.occ = new Uint8Array(terr, N * N * 3, N * N);
    this.mats = { masonry: triMat('masonry', .34, { wetY: this.wet, bump: 1.15 }), rock: triMat('rock', .26, { wetY: this.wet, tint: [.92, .9, .86], bump: 1.2 }), wood: triMat('wood', .55, { grain: 'z', bump: .9 }), treewood: triMat('bark', .8, { bump: 1.2, tint: [1, .96, .92] }), metal: triMat('iron', 1.1, { metal: .75, bump: .5 }) };
    this._terrain(); this._water(); this._grass(); this._build(); this._mist();
  }
  raw(x, z) { x = Math.min(511.99, Math.max(0, x + H0)); z = Math.min(511.99, Math.max(0, z + H0)); const i = x | 0, j = z | 0, a = x - i, b = z - j, k = j * N + i, h = this.h; return a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + N] - h[k]) * b : h[k + N + 1] + (h[k + N] - h[k + N + 1]) * (1 - a) + (h[k + 1] - h[k + N + 1]) * (1 - b); }
  // 足もとの高さ（浮いた廃船の甲板を含む）
  ground(x, z, y = 1e9) { let g = this.raw(x, z); for (const p of this.plat) { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.a), s = Math.sin(p.a), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < p.w && Math.abs(lz) < p.l && p.y < y + .9 && p.y > g) g = p.y; } return g; }
  normal(x, z, o) { const e = .7; return o.set(this.raw(x - e, z) - this.raw(x + e, z), 2 * e, this.raw(x, z - e) - this.raw(x, z + e)).normalize(); }
  // 円柱の体を動かす。急な崖は登れない
  move(p, dx, dz, r) {
    const y0 = p.y; const step = (ax, az) => { const nx = p.x + ax, nz = p.z + az, g = this.ground(nx, nz, y0), d = Math.hypot(ax, az); if (g - this.ground(p.x, p.z, y0) > d * 1.25 + .02 && g > y0 - .3) return false; if (Math.hypot(nx / 218, (nz - 20) / 243) > 1) return false; p.x = nx; p.z = nz; return true; };
    if (!step(dx, dz)) { step(dx, 0) ; step(0, dz); }
    for (const c of this.col) {
      if (c.off || p.y > c.top || p.y + 1.7 < c.bot) continue;
      if (c.r) { const X = p.x - c.x, Z = p.z - c.z, d = Math.hypot(X, Z), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + X / d * m; p.z = c.z + Z / d * m; } }
      else { const X = p.x - c.x, Z = p.z - c.z; if (X * X + Z * Z > c.R2) continue; let lx = X * c.c - Z * c.s, lz = X * c.s + Z * c.c; const qx = Math.max(-c.w, Math.min(c.w, lx)), qz = Math.max(-c.l, Math.min(c.l, lz)); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
        if (d >= r) continue; if (d < 1e-4) { if (c.w - Math.abs(lx) < c.l - Math.abs(lz)) lx = Math.sign(lx) * (c.w + r); else lz = Math.sign(lz) * (c.l + r); } else { lx = qx + ex / d * r; lz = qz + ez / d * r; } p.x = c.x + lx * c.c + lz * c.s; p.z = c.z - lx * c.s + lz * c.c; }
    }
  }
  // カメラと視線の遮り。0..1 で届く割合
  ray(a, b, rad = .25) {
    const n = Math.ceil(a.distanceTo(b) / .25); for (let i = 1; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; if (y < this.raw(x, z) + rad) return (i - 1) / n; for (const c of this.col) { if (c.off || c.thin || y > c.top || y < c.bot) continue; const X = x - c.x, Z = z - c.z; if (c.r ? X * X + Z * Z < (c.r + rad) ** 2 : (Math.abs(X * c.c - Z * c.s) < c.w + rad && Math.abs(X * c.s + Z * c.c) < c.l + rad)) return (i - 1) / n; } } return 1;
  }
  _terrain() {
    const px = new Uint16Array(N * N * 4), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < N * N; i++) { px[i * 4] = hf(this.h[i]); px[i * 4 + 1] = hf(this.path[i] / 255); px[i * 4 + 2] = hf(this.occ[i] / 255); px[i * 4 + 3] = hf(1); }
    const t = this.hmap = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    const m = new THREE.MeshStandardMaterial({ roughness: 1 }), U = { hm: { value: t }, wetY: this.wet, tT: this.R.time }; for (const [k, n] of [['M', 'mud'], ['G', 'turf'], ['K', 'rock'], ['P', 'masonry'], ['R', 'cobble']]) { U['c' + k] = { value: tex(`assets/tex/${n}_c.webp`, true, 8) }; U['n' + k] = { value: tex(`assets/tex/${n}_n.webp`, false, 8) }; }
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vW=position; vWN=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW,vWN; uniform sampler2D hm,cM,cG,cK,nM,nG,nK,cP,nP,cR,nR; uniform float wetY,tT; float gR; vec3 gN;`)
        .replace('#include <map_fragment>', `
        vec3 wn=normalize(vWN); vec3 hs=texture2D(hm,(vW.xz+256.5)/513.).rgb; vec2 uv0=vW.xz*.27, uvb=vW.zx*.071;
        float mac=vn(vW.xz*.045)*.6+vn(vW.xz*.17)*.4, mic=vn(vW.xz*1.7);
        vec4 A=vec4(texture2D(cM,uv0).rgb,1.), G=vec4(texture2D(cG,uv0*1.1).rgb,1.); A.rgb=mix(A.rgb,texture2D(cM,uvb).rgb,.4); G.rgb=mix(G.rgb,texture2D(cG,uvb).rgb,.45);
        float wx=abs(wn.x)/(abs(wn.x)+abs(wn.z)+1e-3); wx=smoothstep(.3,.7,wx); vec3 K=mix(texture2D(cK,vW.xy*.17).rgb,texture2D(cK,vW.zy*.17).rgb,wx); K=mix(K,texture2D(cK,vW.xz*.2).rgb,smoothstep(.6,.9,wn.y)); vec3 P=texture2D(cP,vW.xz*.27).rgb;
        float lum=dot(G.rgb,vec3(.6)); float g=smoothstep(2.3,3.6,vW.y+mac*1.6-.8)*(1.-hs.g*.92); g=smoothstep(.3,.7,g+lum*1.2-.25);
        float k=smoothstep(.80,.66,wn.y+(mic-.5)*.12+(mac-.5)*.1);
        float ar=smoothstep(.5,-1.5,max(max(abs(vW.x)-13.2,-134.5-vW.z),vW.z+69.)); float rd=smoothstep(.45,.8,hs.g+(mic-.5)*.5-.12)*smoothstep(1.2,2.2,vW.y)*smoothstep(.35,.62,mac+.18); vec2 uR=vW.xz*.38; float av=ar*smoothstep(.12,.34,mac+mic*.25), pv=max(av,rd*.92); P=mix(texture2D(cR,uR).rgb*1.35,P,ar);
        vec3 c=mix(A.rgb*mix(.75,1.15,mac),G.rgb*mix(.7,1.25,mac),g); c=mix(c,K*mix(.75,1.1,mac),k); c=mix(c,P*.72,pv); c*=mix(.5,1.,hs.b);
        float wet=smoothstep(wetY+1.3,wetY+.05,vW.y+mic*.25)*(1.-k*.4); float pud=smoothstep(.56,.70,vn(vW.xz*.23+4.)+mic*.05)*smoothstep(2.6,1.6,vW.y)*(1.-k)*smoothstep(.97,.99,wn.y); wet=max(wet,pud*.96);
        c*=mix(1.,.45,wet); diffuseColor.rgb=c;
        vec3 a=texture2D(nM,uv0).rgb,b=texture2D(nG,uv0*1.1).rgb,q=mix(texture2D(nK,vW.xy*.17).rgb,texture2D(nK,vW.zy*.17).rgb,wx),pp=mix(texture2D(nR,uR).rgb,texture2D(nP,vW.xz*.27).rgb,ar);
        vec3 tn=mix(mix(mix(a,b,g),q,k),pp,pv); gR=clamp(tn.b*mix(1.,.42,wet),.05,1.); if(pud>.5) gR=.07; vec2 d=(tn.rg*2.-1.)*mix(.85,.05,pud)/(1.+distance(vW,cameraPosition)*.02);
        gN=k>.5?normalize(wn+mix(vec3(d.x,d.y,0.),vec3(0.,d.y,d.x),wx)*1.1):normalize(wn+vec3(d.x,0.,-d.y));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*gN);')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=hs.b*hs.b; reflectedLight.indirectSpecular*=hs.b;');
    };
    this.tmat = m; this.chunks = []; const C = 32;
    const geo = (cx, cz, st) => { const n = C / st, w = n + 3, P = [], Nn = [], I = [], v = new THREE.Vector3(); for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const sk = i < 0 || j < 0 || i > n || j > n, x = cx + Math.max(0, Math.min(n, i)) * st - H0, z = cz + Math.max(0, Math.min(n, j)) * st - H0; P.push(x, this.raw(x, z) - (sk ? st * .9 : 0), z); this.normal(x, z, v); Nn.push(v.x, v.y, v.z); } for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; };
    for (let z = 0; z < 512; z += C) for (let x = 0; x < 512; x += C) { let mx = -99; for (let j = 0; j <= C; j += 4) for (let i = 0; i <= C; i += 4) mx = Math.max(mx, this.h[(z + j) * N + x + i]); if (mx < -5) continue; const L = [1, 2, 4].map(s => { const o = new THREE.Mesh(geo(x, z, s), m); o.visible = false; o.receiveShadow = true; o.castShadow = s === 1; o.matrixAutoUpdate = false; this.scene.add(o); return o; }); this.chunks.push({ x: x + C / 2 - H0, z: z + C / 2 - H0, L }); }
  }
  _water() {
    const U = this.wu = { hm: { value: this.hmap }, t: this.R.time, nM: { value: tex('assets/tex/mud_n.webp') }, arena: { value: 0 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) };
    const m = new THREE.ShaderMaterial({ transparent: true, fog: true, depthWrite: false, uniforms: U,
      vertexShader: `varying vec3 w; #include <fog_pars_vertex>\n void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; vec4 mvPosition=viewMatrix*q; gl_Position=projectionMatrix*mvPosition; #include <fog_vertex>\n }`.replace(/#include/g, '\n#include'),
      fragmentShader: `varying vec3 w; uniform sampler2D hm; uniform float t,arena;\n#include <fog_pars_fragment>
      float wv(vec2 p){ return vn(p+vec2(t*.5,t*.2))*.5+vn(p*2.3-vec2(t*.6,-t*.3))*.27+vn(p*5.1+vec2(-t*.7,t*.9))*.14+vn(p*11.+t)*.06; }
      void main(){ vec3 V=cameraPosition-w; float D=length(V); V/=D; vec2 hu=(w.xz+256.5)/513.; float gh=(hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.)?-9.:texture2D(hm,hu).r; float dep=w.y-gh; if(dep<0.) discard;
        float e=.06+D*.004; vec2 p=w.xz*.55; float a=wv(p),b=wv(p+vec2(e,0.)),c=wv(p+vec2(0.,e)); float am=mix(.55,.20,arena)*smoothstep(.0,.5,dep+.05)/(1.+D*.012); vec3 n=normalize(vec3((a-b)/e*am,1.,(a-c)/e*am));
        float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.); vec3 r=reflect(-V,n); r.y=abs(r.y); vec3 sk=atmos(r); vec2 q=r.xz/(r.y+.13); sk*=.72+.5*vn(q*1.6+t*.006);
        vec3 deep=mix(vec3(.030,.045,.044),vec3(.012,.026,.034),smoothstep(0.,3.,dep)); vec3 col=mix(deep,sk,fr); col+=vec3(9.,5.4,2.8)*pow(max(dot(r,SUN),0.),420.)*1.2+vec3(1.4,.8,.4)*pow(max(dot(r,SUN),0.),40.)*.35;
        float al=clamp(smoothstep(0.,1.1,dep)*.9+fr,0.,1.); float sw=sin(dep*7.-t*1.1+vn(w.xz*.4)*4.); float fo=smoothstep(.55,.0,dep)*smoothstep(.45,.75,vn(w.xz*3.1+t*.25)*.6+vn(w.xz*8.-t*.3)*.4+sw*.14)*(1.-arena*.7); col=mix(col,vec3(.5,.5,.47),fo*.75); al=max(al*smoothstep(0.,.10,dep),fo*.8);
        gl_FragColor=vec4(applyFog(col,w),al); }` });
    m.uniforms.fogDensity = { value: this.scene.fog.density }; this.water = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), m); this.water.renderOrder = 6; this.water.frustumCulled = false; this.scene.add(this.water);
    m.side = 2; const m2 = m.clone(); m2.uniforms = { ...m.uniforms, arena: { value: 1 } }; this.pool = new THREE.Mesh(new THREE.PlaneGeometry(40, 82).rotateX(-Math.PI / 2), m2); this.pool.position.set(0, 21.5, -104); this.pool.renderOrder = 6; this.pool.visible = false; this.scene.add(this.pool); this.poolTo = 21.5;
    // 海の果ての島影
    const g = new THREE.BufferGeometry(), P = [], I = []; const nn = 220; for (let i = 0; i <= nn; i++) { const a = i / nn * Math.PI * 2, r = 900; const s = k => Math.sin(a * k + k * 1.7); let y = 26 + 44 * Math.max(0, s(3) * .6 + s(5) * .5 + s(11) * .22) + 9 * Math.abs(s(23)) + 5 * s(47) + 3 * s(91); P.push(Math.sin(a) * r, -5, Math.cos(a) * r, Math.sin(a) * r, y - 20, Math.cos(a) * r); if (i < nn) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const far = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, vertexShader: `varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`, fragmentShader: `varying vec3 w; ${ATMOS} void main(){ vec3 d=normalize(w-cameraPosition); vec3 a=atmos(vec3(d.x,max(d.y,.015),d.z)); gl_FragColor=vec4(mix(a*.93,vec3(.05,.07,.09),.30*smoothstep(-4.,40.,w.y)),1.); }` })); far.frustumCulled = false; this.scene.add(far);
  }
  _grass() {
    // 位置は頂点シェーダが決める：近くだけに草が生え、CPUは何もしない
    const mk = (n, R, hgt, wid, seg) => {
      const P = [], K = [], I = [], blades = 7; for (let b = 0; b < blades; b++) { const a = b * 2.4, r = .05 + .2 * Math.sqrt(b / blades), bx = Math.cos(a) * r, bz = Math.sin(a) * r, h = .6 + .4 * ((b * 37 % 10) / 10), la = a + 1.1, c = Math.cos(la * 1.7), s = Math.sin(la * 1.7); for (let i = 0; i <= seg; i++) { const t = i / seg, w = wid * (1 - t * t * .96), cv = .34 * t * t * h; for (const q of [-1, 1]) { P.push(bx + c * w * q + Math.cos(la) * cv, t * h, bz + s * w * q + Math.sin(la) * cv); K.push(t, b / blades); } if (i < seg) { const o = (b * (seg + 1) + i) * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2));g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(.577), 3)); g.setIndex(I); const s = new Float32Array(n * 4); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * 4; i++) s[i] = rn(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
      const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .85 }), U = { hm: { value: this.hmap }, pc: { value: new THREE.Vector3() }, tt: this.R.time, wetY: this.wet };
      m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = q.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 seed; attribute vec2 k; uniform sampler2D hm; uniform vec3 pc; uniform float tt,wetY; varying vec3 vK; varying float vS; float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);} float vv(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} `)
          .replace('#include <beginnormal_vertex>', `vec2 c=(seed.xy-.5)*${(2 * R).toFixed(1)}; c=c-pc.xz; c=mod(c+${R.toFixed(1)},${(2 * R).toFixed(1)})-${R.toFixed(1)}+pc.xz; vec2 hu=(c+256.5)/513.; vec3 H=texture2D(hm,hu).rgb; float hx=texture2D(hm,hu+vec2(1./513.,0.)).r,hz=texture2D(hm,hu+vec2(0.,1./513.)).r; vec3 gn=normalize(vec3(H.r-hx,1.,H.r-hz)); float d=distance(c,pc.xz);
            float pat=vv(c*.045)*.6+vv(c*.17)*.4; float dn=smoothstep(2.9,3.9,H.r+pat*1.6-.8)*(1.-smoothstep(.15,.55,H.g))*smoothstep(.80,.88,gn.y); dn*=step(seed.z,smoothstep(.25,.62,pat)+.1); dn*=1.-step(max(abs(c.x)-14.5,abs(c.y+104.)-36.5),0.); float S=dn*smoothstep(${R.toFixed(1)},${(R * .72).toFixed(1)},d)*(.55+.75*seed.w)*${hgt.toFixed(2)}*(.65+.7*pat); vec3 objectNormal=normalize(gn+vec3(0.,.4,0.)+vec3(position.x,0.,position.z)*.8); vK=vec3(k,H.b); vS=pat;`)
          .replace('#include <begin_vertex>', `float an=seed.w*6.283; mat2 rt=mat2(cos(an),sin(an),-sin(an),cos(an)); vec3 lp=position; lp.xz=rt*lp.xz; float gu=vv(c*.09-vec2(tt*1.1,tt*.5)); vec2 wd=vec2(.8,.5)*(gu*.8-.1+.09*sin(tt*4.+c.x*2.+c.y)); vec2 pd=c-pc.xz; float pu=smoothstep(.9,.2,length(pd)); wd+=normalize(pd+1e-3)*pu*.9; lp.xz*=S*1.25; lp.y*=S; lp.xz+=wd*k.x*k.x*S; lp.y-=dot(wd,wd)*k.x*S*.25; vec3 transformed=S<.03?vec3(0.,-99.,0.):vec3(c.x,H.r-.02,c.y)+lp;`);
        q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vK; varying float vS;').replace('#include <map_fragment>', `vec3 gc=mix(vec3(.020,.024,.010),mix(vec3(.105,.108,.042),vec3(.27,.225,.115),smoothstep(.35,.85,vK.y*.45+vS*.75)),vK.x*vK.x*.9+.08); diffuseColor.rgb=gc*mix(.6,1.,vK.z);`)
          .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;')
          .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=.35+.65*vK.x; vec3 vd=normalize(vFogW-cameraPosition); reflectedLight.directDiffuse+=gc*vec3(4.,2.5,1.2)*pow(max(dot(vd,SUN),0.),4.)*vK.x*.55;`).replace('#include <aomap_fragment>', ''); };
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; this.scene.add(o); (this.grass ??= []).push(U); return o; };
    this.g1 = mk(7000, 15, .62, .014, 2); this.g2 = mk(8000, 44, .78, .028, 1);
  }
  put(name, list, o = {}) {
    const e = this.env[name], M = new THREE.InstancedMesh(e.g, this.mats[o.mat ?? e.mat], list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), E = new THREE.Euler();
    list.forEach((p, i) => { const s = p.s ?? 1; if (p.y === undefined) p.y = this.raw(p.x, p.z) - (p.sink ?? 0); q.setFromEuler(E.set(p.rx ?? 0, p.a ?? 0, p.rz ?? 0, 'YXZ')); M.setMatrixAt(i, m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(s, s, s)));
      for (const c of (o.col ?? [])) { const C = Math.cos(p.a ?? 0), S = Math.sin(p.a ?? 0), cx = (c.x ?? 0) * s, cz = (c.z ?? 0) * s, X = p.x + cx * C + cz * S, Z = p.z - cx * S + cz * C; this.col.push({ x: X, z: Z, top: p.y + (c.h ?? 9) * s, bot: p.y + (c.b ?? -3), thin: c.thin, ...(c.r ? { r: c.r * s } : { w: c.w * s, l: c.l * s, c: C, s: S, R2: (Math.hypot(c.w, c.l) * s + 2) ** 2 }) }); } });
    M.receiveShadow = true; M.frustumCulled = false; M.castShadow = o.cast ?? true; this.scene.add(M); if (o.dyn) return M;
    const r = e.g.boundingSphere.radius; const F = new THREE.InstancedMesh(e.g, M.material, list.length); F.receiveShadow = false; F.frustumCulled = false; this.scene.add(F); (this.sets ??= []).push({ M, F, all: M.instanceMatrix.array.slice(), L: list.map(p => ({ x: p.x, z: p.z, r: r * (p.s ?? 1) })), far: o.far ?? 420 }); return M;
  }
  _build() {
    let sd = 11; const rn = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 16807) % 2147483647) / 2147483647), Pi = Math.PI;
    // 大聖堂：身廊（闘技場）。屋根は落ち、アーチの列だけが空に残る
    const ar = [], ab = [], w1 = [], w2 = [], Y = ARENA_Y - .1; for (let i = 0; i < 9; i++) { const z = -74 - i * 7; ((i === 2 || i === 5 || i === 6) ? ab : ar).push({ x: 0, z, y: Y, s: 1.72, a: i === 5 ? Pi : 0 }); }
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const z = -72 - i * 6.05; ((i * 3 + (s > 0 ? 1 : 0)) % 7 < 2 ? w2 : w1).push({ x: s * 14.6, z, y: Y, a: s * Pi / 2, s: 1.02 }); }
    for (const x of [-11.6, -5.6, 5.6, 11.6]) w1.push({ x, z: -138.6, y: Y, a: 0, s: 1.02 }); w1.push({ x: 0, z: -139.6, y: Y, a: 0, s: 1.5 }); for (const x of [-11.6, 11.6]) w1.push({ x, z: -68.8, y: Y, a: 0, s: 1.02 }); w2.push({ x: -6.4, z: -68.8, y: Y, a: 0 }, { x: 6.4, z: -68.8, y: Y, a: Pi });
    // 平地の外れの崩れ壁
    for (const [x, z, a] of [[-24, -44, .2], [-18, -47, .1], [24, -52, -.4], [30, -56, -.6], [-30, 100, 1.2], [21, 34, .3]]) w2.push({ x, z, a, sink: .5 });
    const pc = [{ x: -5, r: .8 }, { x: 5, r: .8 }], wc = [{ w: 3.05, l: .62, h: 11 }, { x: -3, w: .45, l: 1.6, h: 7 }, { x: 3, w: .45, l: 1.6, h: 7 }];
    this.put('arch', ar, { col: pc }); this.put('archb', ab, { col: pc }); this.put('wall', w1, { col: wc }); this.put('wallb', w2, { col: [{ w: 3.05, l: .65, h: 4 }] });
    this.put('tower', [{ x: -20.5, z: -66, y: Y, s: 1.12 }, { x: 21, z: -132, y: Y - 1, s: 1.3, a: Pi / 2 }, { x: 58, z: 121, s: .62, sink: 2, rz: .07 }], { col: [{ w: 5, l: 5, h: 30 }] });
    this.put('gate', [{ x: .8, z: -31, a: .18, s: 1.05, sink: .3 }], { col: [{ x: -4.9, r: 2, h: 11 }, { x: 4.9, r: 2, h: 11 }, { x: -3.1, w: 1.45, l: 1.5, h: 9 }, { x: 3.1, w: 1.45, l: 1.5, h: 9 }] });
    const gw = []; for (const s of [-1, 1]) for (let i = 1; i < 4; i++) gw.push({ x: .8 + s * (3.4 + i * 5.9), z: -31 - s * i * 1.0 - (s < 0 ? i * 1 : i * -.2), a: .18 * (s > 0 ? 1 : -1), sink: 1.2 + i * .5 }); this.put('wallb', gw, { col: [{ w: 3.05, l: .65, h: 5 }] });
    const hs = [[-17, 26, .3], [10, 27, -1.4], [-23, 40, 1.1], [27, 8, -.5], [2, 2, 2.6], [-20, 8, .7], [30, -12, 1.9], [-6, 44, -2.1]]; this.put('house', hs.map(([x, z, a]) => ({ x, z, a, s: 1.15, sink: .45 })), { col: [{ x: -3.15, w: .3, l: 2.7, h: 5 }, { x: 3.15, w: .3, l: 2.7, h: 3 }, { z: -2.5, w: 3.4, l: .3, h: 3.5 }, { x: -1.75, z: 2.5, w: 1.6, l: .3, h: 3.5 }, { x: 2.3, z: 2.5, w: 1.1, l: .3, h: 3 }] });
    const st = []; for (let i = 0; i < 9; i++) st.push({ x: (i % 2 ? 1 : -1) * rn(4.6, 7), z: 100 - i * 9 + rn(-2, 2), a: rn(0, 6), rz: rn(-.12, .12), rx: rn(-.1, .1), sink: .6 }); st.push({ x: -9, z: -98, y: Y, a: 1 }, { x: 16, z: -60, a: 2 }, { x: -7, z: 200, sink: .8, rz: .2 }); this.put('stub', st, { col: [{ r: .85, h: 3 }] }); this.put('pier', [{ x: 6.5, z: 88, sink: .8, rz: .06 }, { x: -9.5, z: 82, sink: .5, rz: -.05 }], { col: [{ r: .9, h: 9 }] });
    // 自然物
    const free = (x, z, m) => this.path[Math.round(z + H0) * N + Math.round(x + H0)] < m && !(Math.abs(x) < 24 && z < -62 && z > -145), r1 = [], r2 = [], r3 = [], tr = [], gr = [], sl = new THREE.Vector3();
    for (let i = 0; i < 2600; i++) { const x = rn(-200, 200), z = rn(-215, 235), h = this.raw(x, z); if (h < -1.6 || !free(x, z, 12)) continue; this.normal(x, z, sl); const k = rn(); if (sl.y < .84 && k < .30) (rn() < .5 ? r1 : r2).push({ x, z, a: rn(0, 6), rx: rn(-.3, .3), s: rn(.8, 2.3), sink: .5 }); else if (k < .05) r1.push({ x, z, a: rn(0, 6), s: rn(.4, 1.3), sink: .35 }); else if (k < .24) r3.push({ x, z, a: rn(0, 6), s: rn(.35, 1.2), sink: .12 }); else if (h > 4 && sl.y > .85 && k < .27) tr.push({ x, z, a: rn(0, 6), rz: rn(-.1, .1), s: rn(.75, 1.35), sink: .15 }); }
    for (let i = 0; i < 26; i++) gr.push({ x: 23 + (i % 5) * 2.6 + rn(-.6, .6), z: -70 - (i / 5 | 0) * 4 + rn(-.8, .8), a: rn(-.4, .4), rz: rn(-.2, .2), rx: rn(-.15, .15), sink: .1, s: rn(.9, 1.35) }); for (let i = 0; i < 14; i++) gr.push({ x: rn(-40, -24), z: rn(-42, -30), a: rn(-.6, .6), rz: rn(-.25, .25), sink: .12, s: rn(.9, 1.3) });
    const cut = (L, f) => L.filter(p => p.s > .75 && f(p)); this.put('rock1', r1, { far: 190 }); this.put('rock2', r2, { far: 230 }); this.put('rock3', r3, { far: 48, cast: false }); this.put('tree', tr, { mat: 'treewood', far: 260, col: [{ r: .3, h: 5, thin: 1 }] }); this.put('grave', gr, { mat: 'rock', far: 90, col: [{ w: .36, l: .12, h: 1.2, thin: 1 }] });
    for (const p of cut(r1, () => 1)) this.col.push({ x: p.x, z: p.z, r: 1.02 * p.s, top: p.y + .7 * p.s, bot: -9 }); for (const p of r2) this.col.push({ x: p.x, z: p.z, r: 1.45 * p.s, top: p.y + 1.2 * p.s, bot: -9 });
    this.put('stack', [{ x: -120, z: 170, s: 1.4, sink: 3 }, { x: 118, z: 150, s: 1.8, sink: 5 }, { x: 150, z: -20, s: 2.1, sink: 6, a: 2 }, { x: -140, z: -40, s: 2.2, sink: 6, a: 1 }, { x: -150, z: 90, s: 1.2, sink: 3, a: 4 }, { x: 34, z: 196, s: .6, sink: 2, a: 1 }], { cull: false, col: [{ r: 4.6, h: 9 }] });
    const cl = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Pi * 2 + rn(-.08, .08), x = Math.sin(a) * rn(74, 86), z = -82 + Math.cos(a) * rn(88, 100); if (!free(x, z, 1) || z > 5 && Math.abs(x) < 80) continue; cl.push({ x, z, a: a + rn(-.4, .4), s: rn(.7, 1.25), y: rn(4, 9) }); } this.put('cliff', cl, { cull: false });
    this.put('wreck', [{ x: 33, z: 146, a: .75, rz: .33, rx: -.03, y: this.raw(33, 146) - .55, s: 1.25 }], { col: [{ w: 2.6, l: 12, h: 4 }] }); this.put('hulk', [{ x: 20, z: 118, a: 2.2, rz: 2.6, y: this.raw(20, 118) + .55 }], { col: [{ w: 1.8, l: 5, h: 1 }] });
    // 潮で浮く船
    this.hulk = this.put('hulk', [{ x: 0, y: 0, z: 0, s: 1.28 }], { dyn: 1 }); this.hp = { x: -55.25, z: 32.75, a: .66, w: 2.5, l: 7.9, y: -9 }; this.plat.push(this.hp);
    // 鐘
    this.bells = [{ x: 3.4, z: 203.5, a: -.35, name: '漂着の鐘' }, { x: -26, z: -52, a: .9, name: '西の崖の鐘' }].map(b => ({ ...b, y: this.raw(b.x, b.z) })); this.put('shrine', this.bells.map(b => ({ ...b, y: b.y, s: 1 })), { col: [{ x: -.95, r: .4 }, { x: .95, r: .4 }] }); this.bells.forEach(b => { const o = b.o = new THREE.Mesh(this.env.bell.g, this.mats.metal); const g = b.g = new THREE.Group(); g.position.set(b.x, b.y + 2.72 + .2, b.z); g.rotation.y = b.a; o.position.y = -2.72; g.add(o); o.castShadow = true; this.scene.add(g); b.sw = 0; });
    // 門扉（内側からだけ開く近道ではなく、主の間への霧）
    this.fogGate = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 7), new THREE.ShaderMaterial({ transparent: true, side: 2, depthWrite: false, uniforms: { t: this.R.time, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float t,k; ${ATMOS} void main(){ vec2 p=v*vec2(3.,2.); float f=vn(p*2.+vec2(t*.2,-t*.5))*.5+vn(p*5.-vec2(t*.3,t*.8))*.3+vn(p*11.+t*.4)*.2; float e=smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(1.,.7,v.y); gl_FragColor=vec4(vec3(.52,.56,.57)*(.5+f),clamp(f*1.5+.1,0.,.93)*e*k); }` })); this.fogGate.position.set(0, ARENA_Y + 3.3, -68.8); this.fogGate.renderOrder = 7; this.scene.add(this.fogGate); this.gateCol = { x: 0, z: -68.8, w: 3.4, l: .4, c: 1, s: 0, R2: 40, top: 40, bot: 0, thin: 1 }; this.col.push(this.gateCol);
  }
  _mist() {
    const n = 46, g = new THREE.InstancedBufferGeometry(); g.index = null; const b = new THREE.PlaneGeometry(1, 1); g.setIndex(b.index); g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = (Math.sin(i * 91.7) * 43758.5) % 1 * .5 + .5; g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const u = this.mu = { t: this.R.time, pc: { value: new THREE.Vector3() }, hm: { value: this.hmap }, wy: this.wet };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 seed; uniform vec3 pc; uniform float t,wy; uniform sampler2D hm; varying vec2 v; varying float a,sd; varying vec3 w; void main(){ vec2 c=(seed.xy-.5)*130.+vec2(t*.9,t*.35); c=mod(c-pc.xz+65.,130.)-65.+pc.xz; float h=max(texture2D(hm,(c+256.5)/513.).r,wy); vec3 o=vec3(c.x,h+.9+seed.w*1.5,c.y); vec3 vv=o-cameraPosition; float d=length(vv); vec3 r=normalize(cross(vv,vec3(0,1,0))); w=o+r*position.x*(16.+seed.z*16.)+vec3(0,1,0)*position.y*(3.5+seed.w*3.); v=uv; sd=seed.z*17.; a=smoothstep(5.,20.,d)*smoothstep(66.,40.,d)*(1.-smoothstep(9.,20.,h)*.6); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec2 v; varying float a,sd; varying vec3 w; uniform float t; ${ATMOS} void main(){ vec2 q=(v-.5)*2.; float e=max(0.,1.-dot(q,q)); float f=vn(v*vec2(3.,2.)+sd+vec2(t*.05,0.))*.6+vn(v*vec2(7.,4.)-sd+vec2(t*.09,0.))*.4; vec3 d=normalize(w-cameraPosition); gl_FragColor=vec4(atmos(vec3(d.x,max(d.y,.03),d.z))*1.02,e*e*smoothstep(.2,.8,f)*.42*a); }` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; this.scene.add(o);
  }
  cull(cam) { // 見える分だけを詰めて描く
    const f = this.fr ??= new THREE.Frustum(), sp = this.sp ??= new THREE.Sphere(), pm = this.pm ??= new THREE.Matrix4(); f.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const c = cam.position;
    for (const s of this.sets) { let n = 0, k = 0; const a = s.M.instanceMatrix.array, b = s.F.instanceMatrix.array; s.L.forEach((p, i) => { const d = Math.hypot(p.x - c.x, p.z - c.z) - p.r; if (d > s.far) return; if (d < 30) { a.set(s.all.subarray(i * 16, i * 16 + 16), n++ * 16); return; } sp.center.set(p.x, s.all[i * 16 + 13], p.z); sp.radius = p.r * 1.3; if (f.intersectsSphere(sp)) b.set(s.all.subarray(i * 16, i * 16 + 16), k++ * 16); }); s.M.count = n; s.F.count = k; s.M.visible = n > 0; s.F.visible = k > 0; s.M.instanceMatrix.needsUpdate = s.F.instanceMatrix.needsUpdate = true; }
  }
  update(p, cam, dt, t) { cam.updateMatrixWorld(); this.cull(cam);
    for (const c of this.chunks) { const d = Math.max(Math.abs(c.x - cam.position.x), Math.abs(c.z - cam.position.z)), l = d < 44 ? 0 : d < 110 ? 1 : 2; c.L.forEach((o, i) => o.visible = i === l); }
    for (const g of this.grass) g.pc.value.copy(p); this.mu.pc.value.copy(cam.position);
    this.tide += Math.sign(this.tideTo - this.tide) * Math.min(Math.abs(this.tideTo - this.tide), dt * .62); this.wet.value = this.tide; this.water.position.y = this.tide + .04 * Math.sin(t * .5);
    this.pool.position.y += (this.poolTo - this.pool.position.y) * Math.min(1, dt * .5); this.pool.visible = this.pool.position.y > 21.7;
    const h = this.hp, bob = Math.sin(t * .8) * .05, base = this.raw(h.x, h.z) + .55, y = Math.max(base, this.tide - .1 + bob); h.y = y + .22; const m = new THREE.Matrix4().compose(new THREE.Vector3(h.x, y, h.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * .6) * .012, h.a, Math.sin(t * .7) * .02, 'YXZ')), new THREE.Vector3(1.28, 1.28, 1.28)); this.hulk.setMatrixAt(0, m); this.hulk.instanceMatrix.needsUpdate = true;
    for (const b of this.bells) { b.sw *= Math.exp(-dt * .45); b.o.parent.rotation.z = Math.sin(t * 3.4) * b.sw; }
    this.fogGate.material.uniforms.k.value += ((this.gateOff ? 0 : 1) - this.fogGate.material.uniforms.k.value) * Math.min(1, dt * 2);
  }
}
