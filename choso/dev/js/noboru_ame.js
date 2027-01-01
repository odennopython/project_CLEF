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
    // 遠くの雨脚：一枚の幕。幅 150〜300m の縁の無いむらで、上ほど広がり、雲の底の広い暗がり（差し渡し 600m）へ溶ける。下は霞へ溶ける。暗がりも同じ一枚に描くので、継ぎ目が無い
    const YS = [-140, -60 /* 主の居る所より低い谷が見える所で、雨が宙で切れないように、地面の下まで描く */, 0, 12, 25, 40, 60, 85, 115, 150, 190, 240, 300, 360, 420, 480, 540, 600], NX = 5 /* 横の点 */, gp = YS.flatMap(y => Array.from({ length: NX }, (_, i) => [i / (NX - 1) * 2 - 1, y, 0]).flat()), gi = []; for (let j = 0; j < YS.length - 1; j++) for (let i = 0; i < NX - 1; i++) { const q = j * NX + i; gi.push(q, q + 1, q + NX, q + 1, q + NX + 1, q + NX); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g.setIndex(gi); /* 色が地平の上と下で替わるので、高さで割る */ this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('A', this.A); g.setAttribute('B', this.B); g.instanceCount = n;
    const o = this.o = new THREE.Mesh(g, mk({}, `attribute vec4 A; attribute vec2 B; varying vec4 q; varying vec3 c; varying vec4 sk; varying float sf; ${IRO}
      void main(){ vec3 e=A.xyz-cameraPosition; float D=length(e), k=A.w*smoothstep(70.,300.,D); sf=smoothstep(1100.,3000.,D); vec3 r=normalize(vec3(-e.z,0.,e.x)); float m=max(1.,D/3200.), y=position.y, w=mix(300.,480.,smoothstep(200.,430.,y))*m; /* とても遠い物は、少し太く */ vec3 p=A.xyz+vec3(0.,y-2.,0.)+r*position.x*w; q=vec4(position.x*w/m,y,k,B.x); sk=vec4(float(gl_InstanceID)*3.7,B.y,(2.5+.3*smoothstep(1000.,3200.,D))*(1.+1.5*pow(max(dot(normalize(p-cameraPosition),SUN),0.),5.)) /* 日に近い明るい空ほど、濃くしないと眩しさに負ける */,mix(1.,smoothstep(-.006,.030,(p.y-cameraPosition.y)/D),.25*smoothstep(1200.,2400.,D))) /* 終わりは、遠い物ほど地平の霞へ溶かす割合。遠いほど一段濃く */; c=ameIro(p-cameraPosition,mix(.24,.18,smoothstep(1000.,3200.,D))); gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec4 q; varying vec3 c; varying vec4 sk; varying float sf; uniform float t; uniform highp sampler2D uNq; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=texelFetch(uNq,ivec2(i)&255,0); q.xy=mix(q.xz,q.yw,f.x); return mix(q.x,q.y,f.y); }
      void main(){ float s=sk.x, h=q.y, y=max(h,0.)/${H}., v=q.w<.5?1.:-1.5; /* 昇る。葬った後は降る */
        /* むらの絵を読むのは三回まで（遠くは二回）：撓み・途切れ・雲のむらは、読んだ物と波から作る */
        float ka=(fract(s*.731)>.5?1.:-1.)*(.17+.15*fract(s*.37)), x=q.x-ka*(h-190.)-(sin(h*.0125-t*.07*v+s*5.)+.5*sin(h*.029-t*.11*v+s*9.))*5.*y; /* 風で斜めに流れ、ゆるく撓む */
        float wb=mix(138.,240.,y*y), dx=q.x/300., dy=(h-455.)/(h>455.?62.:95.), ku=exp(-dx*dx*1.05-dy*dy*1.2), e0=max(0.,abs(x)/wb-.40); if(exp(-e0*e0*1.15)*1.7+ku<.012) discard; /* 雨の無い所は、むらを読まない */
        float s1=vn(vec2(x*.021+s*3.,h*.0072-t*.31*v)), s2=vn(vec2(x*.062+s*5.,h*.0092-t*.42*v)), fw=fwidth(x), s3=.5; if(fw<5.) s3=mix(.5,vn(vec2(x*.21+s,h*.016-t*.78*v)),smoothstep(5.,1.5,fw));
        float u=x/wb+(s1-.5)*mix(.75,.40,sf), en=exp(-u*u*1.15), ko=smoothstep(.22,.74,s1*.30+s2*.40+s3*.30), ki=smoothstep(.06,.88,.5+.5*sin(h*.0195-t*.86*v+x*.003+(s1-.5)*.9+(s2-.5)*1.5+s*3.)); /* ko 濃い筋と薄い筋、ki 昇る一団と切れ間：長さ 320m の波が秒 44m で上へ動く。向きを読む目印はこれ */
        ko=mix(ko,.45,sf*.62); ki=mix(ki,1.,sf*.80); /* 遠いほど筋も途切れも薄れ、一枚の淡い幕になる */
        float d=en*(mix(.20,.60,sf)+mix(1.55,1.0,sf)*ko*ko) /* 濃くし過ぎると筋が埋まり、ただ空が暗いだけに見える。土台は薄く、筋は濃く */*mix(mix(.78,.52,min(y*1.7,1.)) /* 切れ間でも、下ほど尾を残す：一団が空に浮いて見えないように */,1.15,ki)*mix(1.45,.62,smoothstep(30.,330.,h)) /* 海から昇るので、一番濃いのは地の際。遊ぶ目の高さで画に入るのは、ここから 100m 余り */*smoothstep(-135.,-35.,h)*smoothstep(mix(540.,600.,sf),mix(360.,210.,sf),h)*smoothstep(0.,60.,sk.y*620.-h)*sk.w*mix(1.,.85,sf);
        { float xc=(x+(s1-.5)*46.)/mix(40.,88.,smoothstep(0.,430.,h)); d+=1.35*exp(-xc*xc)*(.62+.75*s2)*mix(.72,1.1,ki)*smoothstep(-135.,-35.,h)*smoothstep(560.,380.,h)*smoothstep(0.,60.,sk.y*620.-h)*mix(1.,.55,sf)*sk.w; } /* 芯：縁の柔らかい、濃い雨の胴。幕だけだと天気として見過ごされ、主の居場所だと気づかれなかった（docs/94 §71） */
        float si=exp(-max(h,0.)/(13.+16.*s2))*smoothstep(-30.,8.,h)*smoothstep(210.,60.,abs(q.x))*(.45+.9*s2); /* 昇り始めのしぶき：地の際の、低く白い帯（横 200m 余り） */
        d+=.60/sk.z*mix(1.,.55,sf)*ku*(.72+.55*s2)*smoothstep(.72,1.,sk.y); /* 雲の底の広い暗がり */
        d*=smoothstep(1.,.70,abs(q.x)/mix(300.,480.,smoothstep(200.,430.,h)))*smoothstep(600.,545.,h); float a=(1.-exp(-d*sk.z))*q.z*.90, b9=clamp(si,0.,1.)*q.z*.55; if(a+b9<.004) discard; gl_FragColor=vec4(c*a*(1.-b9)+c*4.1*b9,a+b9-a*b9); }`)); o.frustumCulled = false; o.renderOrder = 6.5; /* 遠い海と霞の板（6）より後。先だと、地平の下の帯だけ雨が消え、真っ直ぐに切れた */ o.name = 'noboru_ame'; scene.add(o);
    // 近くの粒：一番近い一本だけ
    const g2 = new THREE.InstancedBufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g2.setIndex([0, 1, 2, 1, 3, 2]); g2.instanceCount = NF; g2.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: NF * 4 }, (_, i) => (Math.sin(i * 127.1 + 11.7) * 43758.5453 % 1 + 1) % 1)), 4));
    this.C = { value: new THREE.Vector4(0, 0, 0, 0) }; this.F = { value: 0 }; const w = this.w = new THREE.Mesh(g2, mk({ C: this.C, F: this.F }, `attribute vec4 s; uniform vec4 C; uniform float t,F; varying vec3 c; varying vec2 q; ${IRO}
      void main(){ float u=fract(s.x+t*(.13+.10*s.y)), v=F<.5?u:1.-u, an=s.z*6.2832, R=sqrt(s.w)*${RF}.; vec3 b=C.xyz+vec3(cos(an)*R,v*${HF}.*(.5+.5*s.y),sin(an)*R), e=b-cameraPosition; float D=length(e), l=mix(.8,2.8,s.y)*(1.+D*.010)*smoothstep(0.,.10,u), wd=max(.015,D*.00165); vec3 r=normalize(vec3(-e.z,0.,e.x)); vec3 p=b+r*position.x*wd+vec3(0.,position.y*l,0.); float k=C.w*smoothstep(0.,.05,u)*smoothstep(1.,.72,u)*smoothstep(1.2,3.,D)*(.55+.45*s.w); q=vec2(position.y,k); c=ameIro(e,.38); gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.); }`,
      `varying vec3 c; varying vec2 q; void main(){ float a=q.y*.92*smoothstep(0.,.35,q.x)*smoothstep(1.,.55,q.x); if(a<.004) discard; gl_FragColor=vec4(c*1.25*a,a); }`)); w.frustumCulled = false; w.renderOrder = 7; w.name = 'noboru_tsubu'; w.visible = false; scene.add(w);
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
