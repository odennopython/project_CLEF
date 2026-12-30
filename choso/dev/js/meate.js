// 目当ての光（docs/92 の 6、docs/95）：行き先の真上に立つ、本物の光の柱。屋根の上から見え、近づくと足もとの物に譲って薄れる。まだの物は青白、済んだ物は金
//  地上の六人の主の光（guide.js の _pillars）を、いずれこの形へ揃える。昼の明るい空でも見えるよう、加算でなく、後ろを少し隠して光らせる
import { THREE } from './engine.js';
export class Meate {
  /** n 本まで。time は R.time（{value}） */
  constructor(scene, time, n = 6, taka = 300) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('A', this.A); g.setAttribute('B', this.B); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: time, H: { value: taka } },
      vertexShader: 'attribute vec4 A; attribute vec2 B; uniform float H; varying vec4 q; void main(){ float D=distance(A.xyz,cameraPosition); vec3 r=normalize(vec3(cameraPosition.z-A.z,0.,A.x-cameraPosition.x)); float w=max(5.,D*.056); q=vec4(position.xy,A.w*mix(.30,1.,smoothstep(12.,70.,D)),B.x); float h=H*B.y; vec3 p=A.xyz+vec3(0.,position.y*h-1.2,0.)+r*position.x*w; gl_Position=q.z*B.y<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }',
      /* 立ちのぼる光の柱：根もとが一番明るく締まり、上へ行くほど広がって薄れる。揺れも、中を昇る濃淡もゆっくり */
      fragmentShader: 'uniform float t,H; varying vec4 q; void main(){ float y=q.y, h=y*H, x=q.x+(sin(h*.013-t*.16)*.09+sin(h*.029-t*.23+1.7)*.04)*smoothstep(0.,.35,y), w=mix(.17,.78,pow(y,.72)), u=x/w, s=exp(-u*u*2.6), c=exp(-u*u*15.)*(1.-.75*y), n=.80+.14*sin(h*.060-t*.85+q.x*2.2)+.10*sin(h*.131-t*1.25+1.3-q.x*3.1), f=(exp(-y*2.3)*.92+.08)*(1.-y)*(1.-y*y)*smoothstep(0.,.006,y)*q.z*n, b=exp(-y*46.)*exp(-u*u*1.3)*q.z, e=smoothstep(1.,.72,abs(q.x)); vec3 k=mix(vec3(.40,.76,1.16),vec3(1.16,.60,.13),q.w); float al=clamp((s*.80+c*.60)*f+b*.6,0.,.96)*e; gl_FragColor=vec4((k*((s*1.0+c*1.7)*f+b*1.8)+vec3(.95)*(c*.55*f+b*c*.8))*e,al); }' });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; scene.add(o);
    // 根もとの照り：まわりの屋根と壁に掛かる、柔らかい光の輪。遠い形には明かりの枠（tomoshi）が効かないので、これで照らして見せる
    const g2 = new THREE.InstancedBufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g2.setIndex([0, 1, 2, 1, 3, 2]); g2.setAttribute('A', this.A); g2.setAttribute('B', this.B); g2.instanceCount = n;
    const m2 = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.AdditiveBlending, uniforms: { t: time }, vertexShader: 'attribute vec4 A; attribute vec2 B; varying vec4 q; void main(){ vec3 c=A.xyz+vec3(0.,3.,0.), e=cameraPosition-c; float D=length(e); q=vec4(position.xy,A.w*B.y*smoothstep(25.,120.,D),B.x); vec4 v=viewMatrix*vec4(c+e/D*min(24.,D*.3),1.); v.xy+=position.xy*max(30.,D*.075)*vec2(1.25,.80); gl_Position=q.z<.01?vec4(2.,2.,2.,1.):projectionMatrix*v; }', fragmentShader: 'uniform float t; varying vec4 q; void main(){ float r=dot(q.xy,q.xy); if(r>1.) discard; float a=(exp(-r*5.)*.34+exp(-r*26.)*.42)*(1.-r)*q.z*(.92+.08*sin(t*.8)); gl_FragColor=vec4(mix(vec3(.30,.62,1.05),vec3(1.10,.52,.10),q.w)*a,1.); }' });
    const w = new THREE.Mesh(g2, m2); w.frustumCulled = false; w.renderOrder = 5; o.add(w); this.L = Array.from({ length: n }, () => ({ k: 0, k1: 0, kin: 0, kin1: 0, h: 0 }));
  }
  /** i 番の光：所、見せる強さ k（0 で消える）、金か */
  oku(i, x, y, z, k, kin) { const q = this.L[i]; if (q.x !== x || q.y !== y || q.z !== z) { q.x = x; q.y = y; q.z = z; q.d = 1; } q.k1 = k; q.kin1 = kin; }
  /** 立つ時は 1.2 秒で空へ伸び、消える時は薄れる */
  tick(dt) { let d = 0; this.L.forEach((q, i) => { const k = q.k + Math.max(-dt * .5, Math.min(dt * 2, q.k1 - q.k)), kin = q.kin + Math.max(-dt * .7, Math.min(dt * .7, q.kin1 - q.kin)), h = q.k1 > 0 ? Math.min(1, q.h + dt / 1.2 * (1.05 - q.h) * 2) : k <= 0 ? 0 : q.h; if (k !== q.k || kin !== q.kin || h !== q.h || q.d) { q.k = k; q.kin = kin; q.h = h; q.d = 0; this.A.setXYZW(i, q.x ?? 0, q.y ?? 0, q.z ?? 0, k); this.B.setXY(i, kin, h); d = 1; } }); if (d) this.A.needsUpdate = this.B.needsUpdate = true; this.o.visible = this.L.some(q => q.k > .01); }
  /** 根もとの明かり（まわりの屋根と壁を照らす）：[x,y,z,色…] を近い順に。tenkuu.js の tomoshi が、4 つの明かりの枠へ入れる */
  akari(p, n, kagiri = 1e9) { return this.L.filter(q => q.k > .05).map(q => [Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), q]).filter(q => q[0] < kagiri).sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]); }
  sute() { this.o.removeFromParent(); this.o.children[0].geometry.dispose(); this.o.children[0].material.dispose(); this.o.geometry.dispose(); this.o.material.dispose(); }
}
