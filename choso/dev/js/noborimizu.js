// 登り水（docs/120）：葬られぬ者の居る方へ、海の水は坂を登る。足もとの土から滲み、細い流れになって、行く先へ登って行く
//  流れは、出た所の地面に在る。人には付いて来ない。先頭が泡の線を押し、通った跡は濡れて残り、後から乾く
//  地面に沿う帯一枚（命令一つ。前の光の列と同じ）。高さは、先頭が着く前に少しずつ拾う（石段は 0.2m ごとに拾うので、一段ずつ登る）。光らせない：暗い濡れと、空の映りと、泡の白だけ
import { THREE, G } from './engine.js';
/** 登り水の切り替え。0 なら前の光の列。比べる時は globalThis.NOBORI9 = 0（検査の道具では HEN='window.NOBORI9=0'） */
export const NOBORI9 = globalThis.NOBORI9 ?? 1;
const N = 261, D = .1, M = 7, HABA = .95, HAYA = 6.2, SHIMI = .9; // 行の数・行の間 m・一行の点の数・帯の半分の幅・走る速さ m/s・滲む秒
// 土地ごと：[濡れの色 rgb, 濃さ, 幅, 空の映り, 泡, 縁（塩や雪の溶け残り）]
const TOCHI = [[.012, .014, .016, .97, 1.5, .5, .8, .5] /* 塩：白い塩が溶けて、暗い筋 */, [.016, .019, .011, .88, 1.25, 1.1, 1, 0] /* 葦 */, [.011, .012, .014, .90, 1.15, 2.2, 1, 0] /* 都：石の目地 */, [.016, .014, .013, .84, 1.1, .7, .8, .04] /* 灰：黒い泥 */, [.014, .018, .019, .90, 2., 1.5, .8, 0] /* 浅瀬 */, [.013, .020, .028, .95, 1., 1.15, .8, .25] /* 雪：溶けた水。茶にすると、雪の解けた土の道に見える（初見の四人） */, [.012, .011, .009, .86, 1.2, 1.35, 1, .03] /* 始まりの島 */];
/** 行き先が目の後ろに在る時：水は画の中（体の前 2.6m）で滲み出し、体のそばを回って、後ろへ抜ける。後ろへ流れるだけだと、画に何も出ない（docs/120-tana §4-3）。返す形は guide.js の _suji と同じ [道, 長さ] */
export function mawarikomu(W, p, cam, mi, L) {
  if (!cam || L < 6) return [mi, L]; let fx = p.x - cam.position.x, fz = p.z - cam.position.z; const l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l; const a = mi(3), b = mi(5), dx = a[0] - p.x, dz = a[1] - p.z, d = Math.hypot(dx, dz) || 1; if ((dx * fx + dz * fz) / d > -.15) return [mi, L];
  const rx = -fz, rz = fx /* 画の右 */, e = (dx * rx + dz * rz) / d, m = e >= 0 ? 1 : -1, y9 = m > 0 ? 2.5 : 1.5 /* 帯は、進む方の右（体の前から戻る時は、画の左）へ寄るので、右から回る時は広く */, q = (f, r) => [p.x + fx * f + rx * r * m, p.z + fz * f + rz * r * m], A = q(2.6, .2), B = q(2.3, y9), bx = (b[0] - a[0]) / 2, bz = (b[1] - a[1]) / 2, C = [a[0] - bx * 2.2 + rx * m * .8, a[1] - bz * 2.2 + rz * m * .8];
  const T = []; let n = 0; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], x = k[0] * A[0] + k[1] * B[0] + k[2] * C[0] + k[3] * a[0], z = k[0] * A[1] + k[1] * B[1] + k[2] * C[1] + k[3] * a[1]; if (Math.abs(W.ground(x, z, p.y + 1.2) - p.y) > .8) return [mi, L]; /* 縁や壁の際では、回らない */ if (i) n += Math.hypot(x - T[i - 1][0], z - T[i - 1][1]); T.push([x, z, n]); }
  return [s => { if (s >= n) return mi(s - n + 3); let i = 1; while (i < 24 && T[i][2] < s) i++; const A = T[i - 1], B = T[i], t = (s - A[2]) / (B[2] - A[2] || 1); return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, p.y]; }, L - 3 + n];
}
/** くぼみ：所々で一度溜まり、溢れてまた登る。0〜1（シェーダの ku と同じ式） */
const kubo = (y, sd) => { const c = Math.cos((y - 5.4) * .95 + .9 * Math.sin(y * .33 + sd)), k = Math.min(1, Math.max(0, (c - .80) / .2)); return k * k * (3 - 2 * k) * Math.min(1, Math.max(0, (y - 2.5) / 1.5)); };
/** 石段の、目に見える段の高さ。足場は斜めの板（tools/bake_kit.py の stairs は 9m に 24 段、ledge_stairs は 12m に 32 段）なので、板のままだと水が段の上に浮いた帯に見える。石段でなければ null */
const dan = (p, x, z) => { if (!p || p.l < 3.6 || Math.abs(p.y1 - p.y0) < p.l * .6) return null; const X = x - p.x, Z = z - p.z, f = (X * p.s + Z * p.c) / p.l * .5 + .5; if (f < 0 || f > 1) return null; const n = p.w / p.l > .4 ? 24 : 32; return p.y0 + (p.y1 - p.y0) * Math.min(1, (p.y1 > p.y0 ? Math.floor(f * n) + 1 : Math.ceil(f * n) - 1) / n); };
export class Noborimizu {
  constructor(W, scene, t) {
    this.W = W; const g = new THREE.BufferGeometry(), p = this.p = new Float32Array(N * M * 3), a = this.a9 = new Float32Array(N * M * 3), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { a[(i * M + j) * 3] = j / (M - 1) * 2 - 1; a[(i * M + j) * 3 + 1] = i * D; if (i < N - 1 && j < M - 1) { const q = i * M + j; ix.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); } }
    this.ap = new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage); this.aa = new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.ap); g.setAttribute('a', this.aa); g.setIndex(ix);
    this.u = { t, hd: { value: -1 }, kw: { value: -9 }, k: { value: 0 }, sd: { value: 0 }, hito: { value: 9 }, fogDensity: { value: scene.fog?.density ?? .0011 }, uLow: G.uLow, uAir: G.uAir, c: { value: new THREE.Vector4() }, e: { value: new THREE.Vector4() } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: `uniform float hito; attribute vec3 a; varying vec3 q; varying vec3 w,vFogW; void main(){ q=a; w=position; vFogW=position; vec3 p9=position; p9.y+=min(.42,.020*distance(position,cameraPosition)); /* 遠いほど少し持ち上げる：低い目からは、見た目の地面の起伏に隠れる */ vec4 v=viewMatrix*vec4(p9,1.); float d9=max(.8,-v.z); v.xyz*=1.-max(min(.60,.20+.018*d9),min(3.5,min(.30*d9,(d9-hito)*.5)))/d9; /* 主人公より奥では、60cm の草に隠れない分まで寄せる（寄せる割合 × 目の高さ） */ /* 段の角や、当たりと見た目の差に埋もれないように、目の方へ少し寄せる */ gl_Position=projectionMatrix*v; }`,
      fragmentShader: `#define USE_FOG\n#define STANDARD\nvarying vec3 q,w; uniform float t,hd,kw,k,sd; uniform vec4 c,e; // c 濡れの色・濃さ、e 幅・映り・泡・縁
${THREE.ShaderChunk.fog_pars_fragment}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y); }
      void main(){ float y=q.y, ato=hd-y; if(ato<-.02||q.z>.98) discard; float x=q.x*${HABA.toFixed(2)}, s=y+sd, tooi=smoothstep(4.,11.,distance(w,cameraPosition));
        float ku=smoothstep(.80,1.,cos((y-5.4)*.95+.9*sin(y*.33+sd)))*smoothstep(2.5,4.,y); /* くぼみ：一度溜まって、溢れてまた登る */
        float mn=(ns(vec2(s*.55,3.))-.5)*.34*smoothstep(.5,2.5,y); /* 蛇行 */ float wk=smoothstep(.40,.66,ns(vec2(s*.52,21.)))*(1.-ku)*smoothstep(1.2,2.6,y)*smoothstep(.2,1.4,ato); /* 分かれて、また合わさる */
        float wa=.10+.17*ns(vec2(s*1.3,7.))+.07*ns(vec2(s*4.,2.)), m2=mn+wk*(.34+.18*ns(vec2(s*1.1,40.))), m1=mn-wk*.20, wb=(.035+.12*ns(vec2(s*1.7,50.)))*wk, m3=mn-wk*(.44+.2*ns(vec2(s*.9,61.))), wc=.07*smoothstep(.5,.75,ns(vec2(s*.8,70.)))*wk;
        float ds=clamp(-q.z,0.,1.) /* 石段 */, fu=e.x*mix(1.,.85,ds), hi=(.12*smoothstep(1.3,0.,y)+.15*ku)*mix(1.,.25,ds), tm=smoothstep(1.9,.5,ato)*smoothstep(1.,2.,hd)*(.05+.13*tooi)*mix(1.,.3,ds), mr=sqrt(clamp(ato/.42,0.,1.))*sqrt(clamp(y/.55+.02,0.,1.)); /* 滲んだ所・くぼみ・先頭は広く、両の端は丸く */
        float d1=abs(x-m1)-(wa*fu+hi+tm)*mr, d2=abs(x-m2)-wb*fu*mr, d3=abs(x-m3)-wc*fu*mr, d=min(d1,min(wk>.02?d2:9.,wc>.004?d3:9.)); x-=d1<=min(d2,d3)?m1:d2<d3?m2:m3; /* ここから x は、その筋の真ん中から */
        float shi=ns(w.xz*5.5)*.6+mix(ns(w.xz*17.)*.4,.2,tooi); d+=(shi-.5)*.13; /* 縁は、土の粒に沿って不揃いに染みる */
        float kawaki=smoothstep(-.2,2.6,y-kw+(ns(w.xz*3.)-.5)*1.6); /* 乾きは、まだらに */ float nure=smoothstep(.04,-.08,d), niji=smoothstep(.26,-.02,d+(shi-.5)*.18); float ca=mix(c.a,max(c.a,.93),tooi*smoothstep(2.4,.8,ato)); /* 遠くでは、先の所が土を濃く染める */ float a=(nure*ca+(niji-nure)*ca*.5)*kawaki*k*(1.-smoothstep(.2,.95,q.z)); if(a<.004&&d>.02) discard;
        /* 面の向き：石段では、踏面は空を映し、蹴上げは暗く濡れて細く落ちる（登る） */ vec3 Nf=normalize(cross(dFdx(w),dFdy(w))); Nf*=sign(Nf.y+1e-4); float tatsu=smoothstep(.74,.60,Nf.y)*ds; /* 急な斜面は蹴上げに数えない */
        /* 水の面：二方から斜めに寄る細かい波が、菱の網になって前へ走る */ float ss=s-t*2.1, n1=ns(vec2(x*9.+ss*4.2,ss*4.-x*3.)), n2=ns(vec2(-x*9.+ss*4.2+9.,ss*4.+x*3.+4.)), ami=pow(clamp(1.-abs(n1-n2)*3.4,0.,1.),2.)*smoothstep(.34,.62,ns(vec2(x*3.,ss*.9+7.))); ami=mix(ami*mix(.35,1.,smoothstep(1.,4.,distance(w,cameraPosition))),.24,tooi*.8); /* 目のすぐ前では、網の目が粗く見えるので弱める */
        float ike=mix(.22,1.,smoothstep(kw+3.,kw+9.,y)); /* 乾き始めたら、先に流れが止まる。濡れた照りは残る */ vec3 nm=normalize(vec3((n1-.5)*.30,1.,(n2-.5)*.30)), V=normalize(cameraPosition-w), r9=reflect(-V,nm); r9.y=abs(r9.y)+.02; float fr=.12+.88*pow(1.-clamp(dot(nm,V),0.,1.),5.); float sv=sunVis(w,vec3(0.,1.,0.)); vec3 E=(giLight(w,vec3(0.,1.,0.),r9)+hiFx()*SUN.y*sv)*.3183; float mizu=nure*ike*kawaki, hosoku=smoothstep(.0,-.10,d);
        float uk=mizu*hosoku*clamp(fr*(.55+.5*ku)*e.y+ami*(.16+.55*sqrt(fr))*e.y,0.,.56)*mix(1.,.30,tatsu)*mix(.50,1.,smoothstep(.32,.62,ns(vec2(x*2.4+s*.3,(s-t*1.7)*.9+20.))))*k; /* 映りは、切れ切れに前へ走る */ vec3 sora=min(atmos(r9),vec3(1.15))*.72*mix(1.,giOcc,.7); sora=mix(sora,dot(sora,vec3(.3,.55,.15))*E/max(dot(E,vec3(.3,.55,.15)),1e-4),.8); /* 空の低い所の赤みをそのまま映すと、雪の上では土に見える。色はその場の光へ寄せる */ sora*=mix(1.,.68,smoothstep(.55,.95,dot(r9,SUN))*sv); /* 日に向かって見ても、光の帯に見えない明るさまで */ vec3 teri=vec3(1.1,.85,.6)*ami*pow(max(dot(r9,SUN),0.),180.)*sv*mizu*k;
        /* 先頭：押し上げる縁にだけ、途切れた泡の線 */ float awa=smoothstep(.07,.0,abs(d+.035))*smoothstep(.55,.05,ato)*smoothstep(.38,.62,ns(w.xz*9.+t*.6))*(1.-.5*tooi), ochi=tatsu*hosoku*smoothstep(.40,.72,ns(vec2(x*17.,ss*1.9)))*.48*(1.-.3*tooi)*ike*smoothstep(.5,2.,y); /* 蹴上げを細く走る筋 */ awa=max(awa,ochi)*e.z;
        float toke=smoothstep(.045,.0,abs(d-.05))*e.w*smoothstep(.30,.72,ns(w.xz*9.)); /* 塩や雪の、溶け残った縁 */
        float aw=awa*k*nure, tk=toke*kawaki*k*.8; vec3 col=c.rgb*E*a; float al=a; col=mix(col,sora+vec3(.05)*E,uk); al=mix(al,1.,uk); col+=teri; col=mix(col,vec3(.74,.77,.78)*E,clamp(aw,0.,1.)); al=mix(al,1.,clamp(aw,0.,1.));  col=mix(col,vec3(.70,.72,.74)*E,tk*(1.-a)); al=mix(al,1.,tk*(1.-a)); col=mix(col,applyFog(col,w),al);
        gl_FragColor=vec4(col,al); }` });
    const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 9; scene.add(o); this.hd = -1;
  }
  /** 始める。mi(s) は、足もとから s m の所 [x, z, おおよその高さ]、L は道の長さ m */
  hajimeru(mi, L, k) { const [x, z, y] = mi(0), W = this.W, T = TOCHI[W.region?.(x, z) ?? 6] ?? TOCHI[6]; this.mi = mi; this.cy = null; this.L = Math.min((N - 1) * D, L); this.i = 0; this.to9 = 0; this.y = y; this.hd = 0; this.ti = 0; this.u.sd.value = Math.random() * 50; this.kw = -3; this.k0 = k; this.to = 0; this.u.c.value.set(T[0], T[1], T[2], T[3]); const f9 = W.nige9 ? 1.8 : 1; /* 大波から逃げる時は太く、速く読める流れに */ this.u.e.value.set(T[4] * f9, T[5] * (f9 > 1 ? 1.5 : 1), T[6], T[7]); this.o.visible = true; this._hirou(1.2); }
  /** 蛇行：足もとの右脇から滲んで、左右へ大きく曲がりながら行く（まっすぐ先へ伸ばすと、後ろから見る人の体に隠れる）。脇に段や壁や縁が在る所では、真ん中へ戻る */
  _yure(s, x, z, ux, uz) { const k = Math.min(1, s / 4), v = .62 * (1 - k) + (.85 + .055 * s + Math.sin(s * .62 + this.u.sd.value) * .55) * k; /* 平らな所では、後ろから見る人の体が 10m 先の左右 0.9m を隠す。右へ寄せたまま、曲がりながら行く */ const c = this.cy; if (!c || Math.abs(s - c[0]) >= .5) { const W = this.W, g = W.ground(x, z, this.y + 1.5), d = Math.max(Math.abs(W.ground(x + ux * v, z + uz * v, g + .6) - g), Math.abs(W.ground(x + ux * v * 1.6, z + uz * v * 1.6, g + .6) - g)), e = d > .7 ? .12 : d > .4 ? .5 : 1; this.cy = [s, c ? c[1] + (e - c[1]) * .35 : e]; } return v * this.cy[1]; }
  /** 先頭の少し先まで、地面を拾う。大きな段や崖・壁では、そこで止まる */
  _hirou(s) {
    const W = this.W, p = this.p, n = Math.min(N, Math.ceil(s / D) + 1); if (this.i >= n) return; for (; this.i < n; this.i++) { const i = this.i, s = i * D, [x0, z0] = this.mi(s), [x9, z9] = this.mi(s + .3), l0 = Math.hypot(x9 - x0, z9 - z0) || 1, ux = -(z9 - z0) / l0, uz = (x9 - x0) / l0, yo = this._yure(s, x0, z0, ux, uz), y9 = this._yure(s + .3, x9, z9, ux, uz), x = x0 + ux * yo, z = z0 + uz * yo, x2 = x9 + ux * y9, z2 = z9 + uz * y9, l = Math.hypot(x2 - x, z2 - z) || 1, u0 = -(z2 - z) / l * HABA, v0 = (x2 - x) / l * HABA; let u = u0, v = v0, g = W.ground(x, z, this.y + 1.5); this._pc = W._p; const w = W.waterLevel?.(x, z) ?? -1e9; if (w > g) g = w; 
      if (i && i > this.to9 && g - this.y > .33) { /* 棺・樽・岩：上がって、三メートルの内に元の高さへ戻る物には乗らない。そこで切れて、先の地面から続く（石段や床は、戻らないので登る） */ let h = this.y; for (let j = 2; j < 32; j += 2) { const [X, Z] = this.mi(s + j * D), G9 = W.ground(X, Z, h + 1.8); if (G9 - this.y < .16 + j * D * .30) { this.to9 = i + j; break; } } }
      const pc = this._pc, ue = i < this.to9; if (ue) g = this.y;
      if (i && (g - this.y > 1.15 || this.y - g > 1.6)) { this.L = Math.min(this.L, s - D); for (let j = i; j < N; j++) p.copyWithin(j * M * 3, (i - 1) * M * 3, i * M * 3); this.i = N; break; } this.y = g; 
      if (dan(pc, x, z) !== null) { const e = (u * pc.c - v * pc.s) / HABA; if (Math.abs(e) > .4) { const q = Math.sign(e) * HABA; u = pc.c * q; v = -pc.s * q; } } /* 石段では、行を段の縁と平行に揃える（斜めだと、縁が鋸の歯になる） */ const H = [g, g], Q = [null, null]; for (const e of [0, 1]) { const q = e * 2 - 1, X = x + u * q, Z = z + v * q; let h = Math.max(W.ground(X, Z, g + .45), W.waterLevel?.(X, Z) ?? -1e9); const d9 = h - g; if (Math.abs(d9) > 1.3) h = g; else { if (Math.abs(d9) < .4) Q[e] = W._p; h = g + Math.max(-.8, Math.min(.8, d9)); } H[e] = h; }
      for (let j = 0; j < M; j++) { const q = j / (M - 1) * 2 - 1, e = q < 0 ? 0 : 1, f = Math.abs(q), X = x + u * q, Z = z + v * q, k = (i * M + j) * 3; p[k] = X; p[k + 1] = (dan(f > .5 ? Q[e] ?? pc : pc, X, Z) ?? g + (H[e] - g) * f) + .03; p[k + 2] = Z; this.a9[k + 2] = ue ? 1 : pc && dan(pc, x, z) !== null ? -1 : 0; } }
    this.ap.needsUpdate = this.aa.needsUpdate = true; this.o.geometry.setDrawRange(0, Math.max(0, Math.min(N, this.i) - 1) * (M - 1) * 6);
  }
  /** on：出している間。止めると、滲んだ所から先へ乾いて消える */
  tick(dt, on, p, cam) {
    if (!this.o.visible) return; if (p && cam) this.u.hito.value = Math.hypot(cam.x - p.x, cam.y - p.y - 1, cam.z - p.z) + .7;
    { const F = this.W.flora; if (F) { const K = F.mizu9 ??= Array.from({ length: 7 }, () => new THREE.Vector4(0, -999, 0, 0)); for (let j = 0; j < 7; j++) { const k = K[j], s = 1.5 + j * 1.75, i = Math.min(this.i - 1, Math.round(s / D)); if (this.hd > s && !this.to && i > 0) { const q = (i * M + (M >> 1)) * 3; k.set(this.p[q], this.p[q + 1] + 1000 /* 敵の動く所と同じ、広い寝かせ方 */, this.p[q + 2], Math.min(1, k.w + dt * 5)); } else k.w = Math.max(0, k.w - dt * .5); } } }
    this.ti += dt; if (!on) this.to += dt; this.hd = Math.min(this.L, this.ti < SHIMI ? .55 * this.ti / SHIMI : Math.max(.55, this.hd) + dt * HAYA * (1.25 - kubo(this.hd + .3, this.u.sd.value))); /* くぼみで溜まる間は、ゆっくり */ if (this.i < N) this._hirou(this.hd + 1.2); if (this.to) this.kw = -3 + this.to * 3;
    const u = this.u; u.hd.value = this.hd; u.kw.value = this.kw; u.k.value = this.k0 * Math.min(1, this.ti / .35); if (this.to && this.kw > this.L + 1) { this.o.visible = false; this.hd = -1; for (const k of this.W.flora?.mizu9 ?? []) k.w = 0; }
  }
  /** 水の音の置き場と大きさ（audio.js の mizuoto へ）：先頭の在る所。遠くへ行くほど細く */
  get oto() { if (!this.o.visible || this.ti < .25) return null; const i = Math.min(N - 1, Math.max(0, this.i - 1), this.hd * .6 / D | 0) * M * 3 + 9, p = this.p; return { x: p[i], y: p[i + 1], z: p[i + 2], v: this.to ? Math.max(0, 1 - this.to / 1.6) : this.hd >= this.L ? .5 : 1 }; }
  get oru() { return this.o.visible && !this.to; }
}
