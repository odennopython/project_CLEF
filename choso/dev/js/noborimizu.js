// 登り水（docs/120）：葬られぬ者の居る方へ、海の水は坂を登る。足もとの土から滲み、細い流れになって、行く先へ登って行く
//  流れは、出た所の地面に在る。人には付いて来ない。先頭が泡と貝の欠けらを押し、通った跡は濡れて残り、後から乾く
//  地面に沿う帯一枚（命令一つ。前の光の列と同じ）。高さは、先頭が着く前に少しずつ拾う（石段は 0.2m ごとに拾うので、一段ずつ登る）。光らせない：暗い濡れと、空の映りと、泡の白だけ
import { THREE, G } from './engine.js';
/** docs/120 の画（登り水・昇る雨・潮だまり・落ちた貝・瓶の印）を束ねる切り替え。0 の間は前の姿。全部が揃った版で 1 にする。試しは globalThis.MIZU9 = 1（検査の道具では HEN='window.MIZU9=1'） */
export const MIZU9 = globalThis.MIZU9 ?? 0;
const N = 131, D = .2, HABA = .78, HAYA = 6.2, SHIMI = .9; // 行の数・行の間 m・帯の半分の幅・走る速さ m/s・滲む秒
// 土地ごと：[濡れの色 rgb, 濃さ, 幅, 空の映り, 泡, 縁（塩や雪の溶け残り）]
const TOCHI = [[.022, .018, .014, .86, 1.35, .5, .8, .5] /* 塩：白い塩が溶けて、暗い筋 */, [.030, .036, .022, .66, 1, 1.15, 1, 0] /* 葦 */, [.022, .023, .025, .70, .95, 1.15, 1, 0] /* 都：石の目地 */, [.016, .014, .013, .84, 1.1, .9, .8, .15] /* 灰：黒い泥 */, [.040, .046, .048, .66, 1, 1.1, 1, 0] /* 浅瀬 */, [.034, .028, .022, .90, 1.3, .45, .6, .9] /* 雪：溶けて、地の色 */, [.014, .013, .010, .74, 1.2, 1.3, 1, .1] /* 始まりの島 */];
export class Noborimizu {
  constructor(W, scene, t) {
    this.W = W; const g = new THREE.BufferGeometry(), p = this.p = new Float32Array(N * 9), a = new Float32Array(N * 9), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { a[(i * 3 + j) * 3] = j - 1; a[(i * 3 + j) * 3 + 1] = i * D; if (i < N - 1 && j < 2) { const q = i * 3 + j; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
    this.ap = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage); this.aa = new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.ap); g.setAttribute('a', this.aa); g.setIndex(ix);
    this.u = { t, hd: { value: -1 }, kw: { value: -9 }, k: { value: 0 }, sd: { value: 0 }, fogDensity: { value: scene.fog.density }, uLow: G.uLow, uAir: G.uAir, c: { value: new THREE.Vector4() }, e: { value: new THREE.Vector4() } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: `attribute vec3 a; varying vec3 q; varying vec3 w,vFogW; void main(){ q=a; w=position; vFogW=position; vec3 p9=position; p9.y+=min(.42,.020*distance(position,cameraPosition)); /* 遠いほど少し持ち上げる：低い目からは、見た目の地面の起伏に隠れる */ vec4 v=viewMatrix*vec4(p9,1.); v.xyz*=1.-min(.60,.20+.018*-v.z)/max(.8,-v.z); /* 段の角や、当たりと見た目の差に埋もれないように、目の方へ少し寄せる */ gl_Position=projectionMatrix*v; }`,
      fragmentShader: `#define USE_FOG\n#define STANDARD\nvarying vec3 q,w; uniform float t,hd,kw,k,sd; uniform vec4 c,e; // c 濡れの色・濃さ、e 幅・映り・泡・縁
${THREE.ShaderChunk.fog_pars_fragment}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
      void main(){ float y=q.y, ato=hd-y; if(ato<-.02) discard; float x=q.x*${HABA.toFixed(2)}, s=y+sd;
        float mn=(ns(vec2(s*.55,3.))-.5)*.34*smoothstep(.5,2.5,y); /* 蛇行 */ float w0=.20+.11*ns(vec2(s*1.1,7.))+.06*ns(vec2(s*5.,x*9.+2.)); w0*=e.x; w0+=.20*smoothstep(1.3,0.,y); /* 滲んだ所は広い */ w0*=mix(1.,1.35,smoothstep(1.4,.2,ato)*smoothstep(1.,2.,hd)); /* 先頭は膨らむ */ w0*=sqrt(clamp(ato/.42,0.,1.))*sqrt(clamp(y/.55+.02,0.,1.)); /* 先頭も、滲み出た所も、丸く */ float d=abs(x-mn)-w0;
        float kawaki=smoothstep(-.2,2.6,y-kw+(ns(w.xz*3.)-.5)*1.6); /* 乾きは、まだらに */ float nure=smoothstep(.03,-.05,d), niji=smoothstep(.17,-.02,d); /* 土へ染みた縁 */ float a=(nure*c.a+(niji-nure)*c.a*.55)*kawaki*k; if(a<.004&&d>.02) discard;
        /* 走る水：前へ流れる、縦に長い模様 */ vec2 f=vec2((x-mn)*11.,(s-t*2.9)*1.25); float n=ns(f)*.62+ns(f*2.3+4.)*.38, suji=smoothstep(.56,.74,n), hosoi=smoothstep(.70,.80,ns(vec2((x-mn)*26.,(s-t*3.6)*2.1)));
        float ike=smoothstep(kw+3.,kw+9.,y); /* 乾き始めたら、先に流れが止まる */ float eb=.03; vec2 pf=vec2((x-mn)*6.,(s-t*2.9)*2.2); float n0=ns(pf), nx=ns(pf+vec2(eb*6.,0.)), ny=ns(pf+vec2(0.,eb*2.2)); vec3 nm=normalize(vec3((n0-nx)*.9,1.,(n0-ny)*.9)), V=normalize(cameraPosition-w), r9=reflect(-V,nm); r9.y=abs(r9.y)+.02; float fr=.04+.96*pow(1.-clamp(dot(nm,V),0.,1.),5.); float sv=sunVis(w,vec3(0.,1.,0.)); vec3 E=(giLight(w,vec3(0.,1.,0.),r9)+hiFx()*SUN.y*sv)*.3183; float mizu=nure*ike, ito=1.-abs(ns(vec2((x-mn)*7.+ns(vec2(s*.9,1.))*3.,s*.35))*2.-1.), naka=smoothstep(.62,.95,ito)*smoothstep(.0,-.05,d) /* 帯の中で、二、三本の細い筋に分かれて走る */, uk=mizu*clamp(fr*e.y*(.05+.95*naka*mix(.25,1.,suji))+hosoi*naka*.35,0.,.72)*k; vec3 sora=atmos(r9)*.8*mix(1.,giOcc,.7), teri=vec3(9.,5.8,3.3)*pow(max(dot(r9,SUN),0.),180.)*sv*mizu*k;
        /* 先頭の泡と、貝の欠けら */ float tb=smoothstep(1.15,.0,ato)*smoothstep(.02,-.04,d), an=ns(vec2(x*19.,(y-hd)*17.+t*1.3))*.6+ns(vec2(x*43.+t,(y-hd)*39.))*.4, awa=tb*smoothstep(.30+.42*ato,.62+.42*ato,an); float fuchi=smoothstep(.035,.0,abs(d+.02))*smoothstep(5.5,.3,ato)*smoothstep(.45,.65,ns(vec2(s*7.,t*1.1))); awa=max(awa,fuchi*.75)*e.z;
        vec2 cz=vec2(x*8.5,(y-hd)*8.5+t*.35), ci=floor(cz), cf=fract(cz)-.5; float r=h2(ci+3.), an2=r*6.28; cf=mat2(cos(an2),-sin(an2),sin(an2),cos(an2))*cf; float kai=step(.66,r)*smoothstep(1.7,.9,ato)*step(.10,ato)*smoothstep(.0,-.05,d)*smoothstep(.34,.27,length(cf*vec2(1.,1.7)));
        float toke=smoothstep(.05,.02,abs(d-.045))*e.w*(.55+.45*ns(vec2(s*9.,x*20.))); /* 塩や雪の、溶け残った縁 */
        float aw=awa*k*ike, tk=toke*kawaki*k*.8, kk=kai*k; vec3 col=c.rgb*E*a; float al=a; col=mix(col,sora+vec3(.05)*E,uk); al=mix(al,1.,uk); col+=teri; col=mix(col,vec3(.74,.77,.78)*E,clamp(aw,0.,1.)); al=mix(al,1.,clamp(aw,0.,1.)); col=mix(col,vec3(.80,.74,.66)*E*(.7+.35*r),kk); al=mix(al,1.,kk); col=mix(col,vec3(.70,.72,.74)*E,tk*(1.-a)); al=mix(al,1.,tk*(1.-a)); col=mix(col,applyFog(col,w),al);
        gl_FragColor=vec4(col,al); }` });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 9; scene.add(o); this.hd = -1;
  }
  /** 始める。mi(s) は、足もとから s m の所 [x, z, おおよその高さ]、L は道の長さ m */
  hajimeru(mi, L, k) { const [x, z, y] = mi(0), W = this.W, T = TOCHI[W.region?.(x, z) ?? 6] ?? TOCHI[6]; this.mi = mi; this.cy = null; this.L = Math.min((N - 1) * D, L); this.i = 0; this.y = y; this.hd = 0; this.ti = 0; this.u.sd.value = Math.random() * 50; this.kw = -3; this.k0 = k; this.to = 0; this.u.c.value.set(T[0], T[1], T[2], T[3]); this.u.e.value.set(T[4], T[5], T[6], T[7]); this.o.visible = true; this._hirou(1.2); }
  /** 蛇行：足もとの右脇から滲んで、左右へ大きく曲がりながら行く（まっすぐ先へ伸ばすと、後ろから見る人の体に隠れる）。脇に段や壁や縁が在る所では、真ん中へ戻る */
  _yure(s, x, z, ux, uz) { const k = Math.min(1, s / 4), v = .62 * (1 - k) + Math.sin(s * .62 + this.u.sd.value) * .95 * k; const c = this.cy; if (!c || Math.abs(s - c[0]) >= .5) { const W = this.W, g = W.ground(x, z, this.y + 1.5), d = Math.max(Math.abs(W.ground(x + ux * v, z + uz * v, g + .6) - g), Math.abs(W.ground(x + ux * v * 1.6, z + uz * v * 1.6, g + .6) - g)), e = d > .7 ? .12 : d > .4 ? .5 : 1; this.cy = [s, c ? c[1] + (e - c[1]) * .35 : e]; } return v * this.cy[1]; }
  /** 先頭の少し先まで、地面を拾う。大きな段や崖・壁では、そこで止まる */
  _hirou(s) {
    const W = this.W, p = this.p, n = Math.min(N, Math.ceil(s / D) + 1); if (this.i >= n) return; for (; this.i < n; this.i++) { const i = this.i, s = i * D, [x0, z0] = this.mi(s), [x9, z9] = this.mi(s + .3), l0 = Math.hypot(x9 - x0, z9 - z0) || 1, ux = -(z9 - z0) / l0, uz = (x9 - x0) / l0, yo = this._yure(s, x0, z0, ux, uz), y9 = this._yure(s + .3, x9, z9, ux, uz), x = x0 + ux * yo, z = z0 + uz * yo, x2 = x9 + ux * y9, z2 = z9 + uz * y9, l = Math.hypot(x2 - x, z2 - z) || 1, u = -(z2 - z) / l * HABA, v = (x2 - x) / l * HABA; let g = W.ground(x, z, this.y + 1.5); const w = W.waterLevel?.(x, z) ?? -1e9; if (w > g) g = w; if (i && (g - this.y > 1.15 || this.y - g > 1.6)) { this.L = Math.min(this.L, s - D); for (let j = i; j < N; j++) p.copyWithin(j * 9, i * 9 - 9, i * 9); this.i = N; break; } this.y = g;
      for (let j = -1; j < 2; j++) { const X = x + u * j, Z = z + v * j; let h = g; if (j) { h = Math.max(W.ground(X, Z, g + .45), W.waterLevel?.(X, Z) ?? -1e9); if (Math.abs(h - g) > .4) h = g; } const k = i * 9 + (j + 1) * 3; p[k] = X; p[k + 1] = h + .05; p[k + 2] = Z; } }
    this.ap.needsUpdate = true; this.o.geometry.setDrawRange(0, Math.max(0, Math.min(N, this.i) - 1) * 12);
  }
  /** on：出している間。止めると、滲んだ所から先へ乾いて消える */
  tick(dt, on) {
    if (!this.o.visible) return; this.ti += dt; if (!on) this.to += dt; const s = Math.max(0, this.ti - SHIMI); this.hd = Math.min(this.L, this.ti < SHIMI ? .55 * this.ti / SHIMI : .55 + s * HAYA); if (this.i < N) this._hirou(this.hd + 1.2); if (this.to) this.kw = -3 + this.to * 4.5;
    const u = this.u; u.hd.value = this.hd; u.kw.value = this.kw; u.k.value = this.k0 * Math.min(1, this.ti / .35); if (this.to && this.kw > this.L + 1) { this.o.visible = false; this.hd = -1; }
  }
  get oru() { return this.o.visible && !this.to; }
}
