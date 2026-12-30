// 描画の土台：空・霧・光・質感・仕上げ
import { Chou } from './chou.js';
import * as THREE from 'three';
import { Crowd } from './crowd.js';
export { THREE };
// 骨の表（boneTexture）は、骨が動いた時だけ作って送る。前は、一コマに描く回数ぶん作り直していた
{ const S = THREE.Skeleton.prototype, M = THREE.SkinnedMesh.prototype, su = S.update, mu = M.updateMatrixWorld; M.updateMatrixWorld = function (f) { mu.call(this, f); if (this.skeleton) this.skeleton.d9 = 1; }; S.update = function () { if (this.d9 === 0) return; su.call(this); if (this.d9 === 1) this.d9 = 0; };
  // 体を包む球：three は全部の点（1〜3万）を骨で動かして求め、体が初めて画に入るたびに 20ms 以上止まる。三百点ほどを拾って求め、1.2 倍に膨らませる
  const p = new THREE.Vector3(), B = new THREE.Box3(); M.computeBoundingSphere = function () { const n = this.geometry.attributes.position.count, q = Math.max(1, n / 300 | 0), S = this.boundingSphere ??= new THREE.Sphere(); B.makeEmpty(); for (let i = 0; i < n; i += q) { this.getVertexPosition(i, p); B.expandByPoint(p); } B.getBoundingSphere(S); S.radius *= 1.2; }; }
// 絵の展開を描画の外で済ませる。素の読み込みは、初めて画面に出た瞬間に展開が走り、敵が現れるたびに止まる（16枚で 0.3 秒）
{ const P = THREE.TextureLoader.prototype, old = P.load; if (typeof createImageBitmap === 'function') P.load = function (url, ok, pg, bad) {
  const t = new THREE.Texture(), M = this.manager, u = M.resolveURL((this.path || '') + url); if (compOK() && PACK.test(u)) { M.itemStart(u); packed1(t, u).then(() => ok?.(t), bad).finally(() => M.itemEnd(u)); return t; } const put = im => { t.image = im; t.needsUpdate = true; if (im.close) t.onUpdate = () => { t.onUpdate = null; t.image = { width: im.width, height: im.height }; t.source.dataReady = false; im.close(); }; ok?.(t); }; M.itemStart(u);
  fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.blob(); }).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(put, () => old.call(this, url, q => put(q.image), pg, bad)).finally(() => M.itemEnd(u)); return t; }; }
// 馬具と外套の布：素の RGBA だと 1024² で 5.6MB、2048×1024 で 11MB。圧縮して4分の1に。同じ絵は GPU に一枚だけ
const PACK = /(tack_(color|normal|orm)|cloth_[cn])\.webp$/, PMAP = new Map();
async function packed1(t, u) {
  let p = PMAP.get(u); if (!p) PMAP.set(u, p = texJob([/_n(ormal)?\.webp$/.test(u) ? { kind: 'n', src: [url(u)], a: 0, b: 1 } : { kind: 'c', src: [url(u)], lin: /_orm/.test(u) ? 1 : 0 }], true, 0).then(([r]) => { let w = r.w, h = r.h; return { k: r.kind, s: new THREE.TextureSource({ width: w, height: h }), M: r.L.map(d => { const m = { data: d, width: w, height: h }; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); return m; }) }; }));
  const { k, s, M } = await p; t.source = s; t.isCompressedTexture = true; t.mipmaps = M; t.format = k === 'n' ? THREE.RG11_EAC_Format : THREE.RGBA_ASTC_4x4_Format; t.type = THREE.UnsignedByteType; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.onUpdate = () => { t.onUpdate = null; for (const m of M) { letGo(m.data); m.data = null; } s.dataReady = false; }; t.needsUpdate = true;
}
export const SUN = new THREE.Vector3(.656, .375, -.656).normalize();
const V = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;
// 全ての材質が同じ値を見る：焼いた影・中くらいの影・灯り・水位・霧の底
// 塩（docs/28 §2）。焼いた塩から、葬った人ごとの輪を引く。輪の縁は、乱数でなく正弦で崩す（JS と GLSL でぴったり同じ値になる）
export const ringK = (x, z, b) => { const R = b[2] * (.80 + .16 * Math.sin(x * .31 + 1.7 * Math.sin(z * .17) + b[0]) + .16 * Math.sin(z * .37 + x * .11 + b[1])), d = Math.hypot(x - b[0], z - b[1]) / Math.max(R, .01), t = Math.min(1, Math.max(0, (d - .45) / .55)); return 1 - b[3] * (1 - t * t * (3 - 2 * t)); };
export const ECO = /* glsl */`uniform highp sampler2DArray uEco; uniform vec4 uBu[16]; uniform float uBn;
vec4 ecoAt(vec2 p){ return texture(uEco,vec3(((p+2560.)*.25+.5)/1281.,0.)); }
float ringK(vec2 p,vec4 b){ float R=b.z*(.80+.16*sin(p.x*.31+1.7*sin(p.y*.17)+b.x)+.16*sin(p.y*.37+p.x*.11+b.y)); return 1.-b.w*(1.-smoothstep(.45,1.,distance(p,b.xy)/max(R,.01))); }
float saltAt(vec2 p){ float s=ecoAt(p).g, D=distance(p,cameraPosition.xz), n=smoothstep(110.,160.,D), k=1.; if(n<1.) for(int i=0;i<16;i++){ if(float(i)>=uBn) break; k*=ringK(p,uBu[i]); } if(n>0.) k=mix(k,1.-texture(uEco,vec3(((p+2560.)*.25+.5)/1281.,1.)).r,n); return s*k; }
`;
// uLA：灯の面（w より後ろを照らさない）。y が 1 なら、灯は一つの部屋の中（uLB＝部屋の中心 xz と半幅・半奥、uLA.xz＝向き）。外の地面も隣の家も照らさない
export const G = { uTk: { value: new THREE.Vector4(0, 0, 0, 0) }, uBa: { value: null }, uBk: { value: 0 }, uBg: { value: .92 }, uEb: { value: Array.from({ length: 36 }, () => new THREE.Vector4()) }, /* 照り返しの場（tenkuu/ba.js） */ uShade: { value: null }, uGI: { value: null }, uMid: { value: null }, uMidM: { value: new THREE.Matrix4() }, uMidC: { value: new THREE.Vector4(0, 0, 0, 0) }, uLP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) }, uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uLA: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) }, uLB: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uWet: { value: new THREE.Vector2(-.55, -60) }, uLow: { value: new THREE.Vector4(0, .2, 0, 0) }, uHero: { value: new THREE.Vector4(0, 0, 0, 0) }, uEco: { value: null }, uBu: { value: Array.from({ length: 16 }, () => new THREE.Vector4()) }, uBn: { value: 0 }, uNg: { value: 1 }, uSn: { value: [0, 1].map(() => new THREE.Vector4()) }, uSc: { value: [0, 1].map(() => new THREE.Vector2()) }, /* 船の中の静かな水の箱（world.js の uCa・uCb と同じ値） */ /* カメラの所の波：0＝溜まり水、1＝海 */ uHf: { value: new Uint32Array(2) }, /* 半分の写しで出している層の印（1層1ビット） */ uGa: { value: new THREE.Vector4() }, /* 導きの風：中心 xz、向き×強さ */ uAir: { value: new THREE.Vector4(0, 0, .55, 0) }, uBl: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uNz: { value: null }, uNq: { value: null }, uLb: { value: 1 }, uTa: { value: -1 } }; /* uLb：絵の細かさを、描く画素でなく端末の画素に合わせる率。uTa：時間の超解像のコマの番号（-1 は切） */
// むら（vn）の四隅の乱数を、256 四方の表に先に入れておく。表の1点に、その升の四隅ぶん（左下・右下・左上・右上）が入る。1回のむらに乱数を4つ計算していた物が、読み取り1回で済む（地面の1画素で数十回呼ぶので、描く時間の大半を占めていた。2026-12-26）。間の継ぎは式の側で細かいまま行うので、値は前と同じ
{ const f = Math.fround, fr = x => f(x - Math.floor(x)), h = (x, y) => { x = fr(f(x * f(123.34))); y = fr(f(y * f(456.21))); const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32)))); return fr(f(f(x + d) * f(y + d))); }, H = new Uint16Array(65536), T = new Uint16Array(262144); for (let i = 0; i < 65536; i++) H[i] = THREE.DataUtils.toHalfFloat(h(i & 255, i >> 8)); for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8, X = x + 1 & 255, Y = (y + 1 & 255) << 8; T[i * 4] = H[i]; T[i * 4 + 1] = H[y << 8 | X]; T[i * 4 + 2] = H[Y | x]; T[i * 4 + 3] = H[Y | X]; } const t = G.uNq.value = new THREE.DataTexture(T, 256, 256, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }

// 空と霧と水面が同じ式を使うので、境目がつながる。格子は256で折り返す（世界の端で乱数の小数が尽きるため）
export const ATMOS = /* glsl */`
const vec3 SUN = ${V(SUN)}; uniform vec4 uTk;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
uniform highp sampler2D uNq; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=texelFetch(uNq,ivec2(i)&255,0); q.xy=mix(q.xz,q.yw,f.x); return mix(q.x,q.y,f.y); }
// 崖の地層。tools/cliff.py の phase と同じ式：彫った棚と色の層がそろう
float bedAt(vec3 w){ float q=w.y+1.6*sin(w.x*.031+1.3*sin(w.z*.023))+1.3*sin(w.z*.041+w.x*.017)+.055*(w.x+1150.)-.03*(w.z-1900.); return q/11.5+.13*sin(q*.23); }
// 岩の色の掛け率。o.x 割れ目の左右の向き o.y 濡れ o.z 塩の白。px は1画素の幅(m)
vec3 cliffTone(vec3 w,vec3 n,float px,out vec3 o){
  float f=bedAt(w)+(vn(w.xz*.19)-.5)*.09, k=floor(f), t=f-k, f2=f+(vn(vec2(w.x+w.z,w.y)*.085)-.5)*.44+(vn(vec2(w.x-w.z,w.y*1.4)*.31+7.)-.5)*.20+(vn(vec2(w.x+w.z,w.y*2.)*.95)-.5)*.10*(1.-smoothstep(.15,.6,px)), k2=floor(f2), kb=smoothstep(.0,.36,f2-k2), hh=mix(h21(vec2(k2-1.,3.)),h21(vec2(k2,3.)),kb), en=smoothstep(0.,.18,t)*smoothstep(1.,.80,t), u=abs(n.x)>abs(n.z)?w.z:w.x, fine=1.-smoothstep(.25,.9,px);
  float t3=fract(f+(vn(vec2(w.x+w.z,w.y)*.16+3.)-.5)*.15+(vn(vec2(w.x-w.z,w.y)*.6)-.5)*.05), soft=smoothstep(0.,.11,t3)*(1.-smoothstep(.13,.36,t3));
  vec3 a=mix(vec3(.76,.74,.73),vec3(1.16,1.06,.92),smoothstep(.2,.8,hh)); a=mix(a,vec3(1.06,.86,.67),mix(smoothstep(.62,.9,h21(vec2(k2-1.,9.))),smoothstep(.62,.9,h21(vec2(k2,9.))),kb)*.6); soft*=smoothstep(.25,.6,vn(w.xz*.055+k*3.)); a*=mix(1.,.62,soft); a*=mix(1.,.72+.56*vn(vec2(t*21.+vn(w.xz*.31)*1.6,k*7.+vn(w.xz*.07)*2.)),fine*en);
  float j=0.; a*=1.;
  float bk=0., sa=0.; { /* 水の筋：棚の下の縁（t=1）から始まる。dn は縁からの下がり（0〜1 で約 11.5m） */ float dn=1.-t, q2=u/2.3+h21(vec2(k,31.))*7., i2=floor(q2), d2=mod(i2,256.), ln=.16+.70*h21(vec2(d2,k+61.)); if(dn<ln&&h21(vec2(d2,k+60.))<.62){
      float ho=dn/ln, wd=mix(.17,.02,ho)*(.55+.9*h21(vec2(d2,k+63.))), e2=abs((fract(q2)-.30-.40*h21(vec2(d2,k+62.)))*2.3-(vn(vec2(w.y*.55,d2*3.+k))-.5)*.34)+(vn(vec2(u*6.5,w.y*2.1))-.5)*.15*(.4+ho)+(vn(vec2(u*17.,w.y*6.3))-.5)*.07, m2=px*.8+.018, gp=smoothstep(.40,.58,vn(vec2(u*.075,k*9.+2.)))/(1.+px*5.)*(1.-smoothstep(.55,1.,ho)), wa=1.-smoothstep(wd-m2,wd+m2,e2);
      bk=wa*gp; sa=(1.-smoothstep(wd+.035-m2,wd+.075+m2,e2))*(1.-wa)*gp*smoothstep(34.,5.,w.y)*smoothstep(.35,.65,vn(vec2(u*9.,w.y*3.))); } }
  a*=mix(vec3(1.),vec3(.40,.40,.41),bk*.9); o=vec3(0.,bk,sa); return a; }
vec3 atmos(vec3 d){
  float s=max(dot(d,SUN),0.), y=max(d.y,0.);
  vec3 hor=mix(vec3(.285,.345,.405),vec3(.98,.70,.44),pow(s,2.4)*.86);
  if(uTk.x>.5){ float o=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5; vec3 h=mix(vec3(.50,.40,.40),vec3(1.10,.72,.36),o*o)+vec3(.55,.30,.10)*pow(s,3.), m=mix(vec3(.20,.25,.38),vec3(.40,.36,.36),o*o); vec3 q=mix(mix(h,m,1.-exp(-y*5.2)),vec3(.050,.092,.185),1.-exp(-y*y*3.4-y*.55)); return q+vec3(1.,.66,.32)*(pow(s,6.)*.16+pow(s,22.)*.40+pow(s,140.)*1.1); }
  vec3 c=mix(hor,vec3(.095,.158,.245),1.-exp(-y*2.9));
  c+=vec3(1.,.66,.36)*(pow(s,5.)*.10+pow(s,14.)*.24+pow(s,90.)*.55);
  return c;
}`;
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogW;\n#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogW=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;\n#endif`;
// 空気（docs/28 §4）。色ごとに違う速さで消え（青が先に散る＝暗い所から青く持ち上がる）、散った光が足される。谷と海面に溜まる靄は、帯になって風で流れる。雲の影の中の空気は光らない
export const FOG = /* glsl */`
float cloudAt(vec2 p){ vec2 q=p*.0029+uAir.xy; float a=vn(q)*.66+vn(q*2.7+7.)*.34; return smoothstep(uAir.z,uAir.z+.12,a); }
// 雲の影：日の向きに沿って雲の高さ(420m)まで伸ばした所の雲を見る。1＝日なた
float cloudSun(vec3 w){ if(uTk.x>.5) return 1.-.42*cloudAt(w.xz*.55); return 1.-.75*cloudAt(w.xz+SUN.xz/SUN.y*(420.-w.y)); }
float slab(float y0,float dy,float L,float k){ float t=dy*k; return exp(-max(y0,-60.)*k)*(abs(t)<1e-5?L:(1.-exp(-clamp(L*t,-30.,30.)))/t); }
vec3 applyFog(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float y=cameraPosition.y, a=fogDensity;
  if(uTk.x>.5){ float s=max(dot(d,SUN),0.), b=slab(y-uTk.w+300.,d.y,L,1./30.)*.0060+slab(y-uTk.w+300.,d.y,L,1./210.)*.00085; float e=L*.00013; e*=e; vec3 T=exp(-(b*vec3(.86,1.,1.16)+vec3(e))); vec3 h=atmos(normalize(vec3(d.x,max(d.y,.03)+.02,d.z))); vec3 S=mix(vec3(.46,.40,.40),h,.72)+vec3(1.,.66,.34)*(pow(s,3.)*.16+pow(s,12.)*.30); return c*T+S*(1.-T); }
  float s=max(dot(d,SUN),0.), up=max(d.y,0.);
  float R=slab(y,d.y,L,1./520.)*a*.46, M=slab(y,d.y,L,1./75.)*a*.62;                                   // 澄んだ空気の青／低い所の白い靄
  float n1=vn((cameraPosition.xz+r.xz*.55)*.0046+uAir.xy*2.2); M*=.40+1.35*n1;   // 靄の帯
  float J=uLow.z*slab(y-uLow.x,d.y,L,uLow.y)*(.35+1.3*n1); float far=L*.00019; far*=far; far*=far;     // 地面に溜まる濃い霧／世界の端
  vec3 T=exp(-(R*vec3(.74,1.,1.36)+vec3(M+J+far)));
  // 散った光：日の側は暖かく、反対の側は空の青。遠いほど地平の色へ
  vec3 sky=mix(vec3(.268,.308,.352),vec3(.44,.395,.345),s*s), sunc=vec3(1.,.70,.42), hz=atmos(normalize(vec3(d.x,max(d.y,.015),d.z)));
  float sh=1.; if(L>60.){ vec3 e=r*min(1.,1100./L); sh=.5*(cloudSun(cameraPosition+e*.28)+cloudSun(cameraPosition+e*.75)); }
  float mie=(pow(s,2.5)*.095+pow(s,9.)*.27)*(.25+.75*sh);
  vec3 S=mix(sky*(.62+.38*sh),hz*.95,smoothstep(300.,2400.,L)); S+=sunc*mie;
  return c*T+S*(1.-T); }`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vFogW; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 uLow,uAir;\n${ATMOS}\n${FOG}
#ifdef STANDARD
uniform highp sampler2D uShade; uniform highp sampler2DArray uGI; uniform highp sampler2DShadow uMid; uniform mat4 uMidM; uniform vec4 uMidC; uniform vec4 uLP[4]; uniform vec3 uLC[4]; uniform vec4 uLA[4]; uniform vec4 uLB[4]; uniform vec4 uBl[8]; uniform float uNg; uniform vec4 uSn[2]; uniform vec2 uSc[2]; uniform uvec2 uHf; uniform vec2 uWet;
// 層 l が半分の写しなら、いちばん細かい段（写しを延ばしただけの物）を読まないよう、傾きを広げる
bool hf9(float l){ int i=int(l+.5); return ((i<32?uHf.x>>uint(i):uHf.y>>uint(i-32))&1u)==1u; }
vec2 kz9(vec2 a){ float q=length(a)*512.; return q<1.?(q<1e-4?vec2(1./512.,0.):a/q):a; }
// 水際の高さ。堤の内側などの別の水面（uShade の a＝高さ+20、.5＝乾いた土地）が先
float gMd=0.;
float wetLine(float y){ gMd=0.; if(uTk.x>.5) return -99.; { vec2 u=clamp((vFogW.xz+2560.)*.25,vec2(0.),vec2(1279.)); if(texelFetch(uShade,ivec2(u+.5),0).a<-.75){ vec2 b=floor(u), f=u-b; f=f*f*(3.-2.*f); float s=0., w=0.; for(int i=0;i<4;i++){ ivec2 o=ivec2(i&1,i>>1); float q=texelFetch(uShade,ivec2(b)+o,0).a, k=(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y); if(q<-.75){ s-=q*k; w+=k; } } gMd=1.; return s/max(w,.001)-20.; } } float p=texelFetch(uShade,ivec2(clamp((vFogW.xz+2560.)*.25+.5,vec2(0.),vec2(1280.))),0).a; return p>.75?p-20.:p>.25?-99.:y<-4.5?uWet.y:uWet.x; }
// 溺れ都の土と草：日に焼けた黄を、泥をかぶった灰緑へ。縁（真ん中から 560〜690m、海の近く）でもとの色へ戻る
float gPl=0.;
vec3 myIro(vec3 c,vec3 w){ wetLine(w.y); gPl=0.; if(gMd<.5&&(uTk.x>.5||texelFetch(uShade,ivec2(clamp((w.xz+2560.)*.25+.5,vec2(0.),vec2(1280.))),0).a<21.)) return c; gPl=1.-gMd; float l=dot(c,vec3(.30,.59,.11)); return mix(c,l*vec3(.93,1.04,.90),.74*smoothstep(690.,560.,length(w.xz-vec2(-10.,200.)))*smoothstep(7.,13.,w.y)); }
// 水ぎわ：x＝泡の縁（太さ 1〜8cm、細かく途切れ、ゆっくり上下する）、y＝濡れた暗い帯（水の上 45cm まで、上の端は不揃い）。wy は wetLine の値（その場の水面の高さ。水の無い所は -99）
vec2 migiwa(vec3 w,vec3 n,float wy,float px){ float h=w.y-wy; if(h>.8||h<-.3) return vec2(0.); float so=1.; for(int i=0;i<2;i++){ vec4 q=uSn[i]; if(q.z<=0.) continue; vec2 o=w.xz-q.xy, l=abs(vec2(o.x*uSc[i].x-o.y*uSc[i].y,o.x*uSc[i].y+o.y*uSc[i].x)), k=smoothstep(q.zw+1.5,q.zw+.9,l); so*=1.-k.x*k.y; } if(so<=0.) return vec2(0.); /* 船の中の静かな水 */ float u=(abs(n.x)>abs(n.z)?w.z:w.x)+w.y*.2, q=uAir.x*31., b=(vn(vec2(u*1.3,q*.7))-.5)*.05+(vn(vec2(u*4.1,q*1.1+7.))-.5)*.03, d=h-.01-b, sd=1.-smoothstep(.75,.95,n.y); return vec2(smoothstep(-.012-px,.006,d)*(1.-smoothstep(.004+.012*vn(vec2(u*3.7,q*.6+2.)),.014+px+.036*vn(vec2(u*1.9,q*.4)),d))*smoothstep(.48,.62,vn(vec2(u*1.7+3.,q*.5))*.5+vn(vec2(u*9.,h*30.+q*.9))*.3+vn(vec2(u*27.,h*70.-q*1.3))*.2)*sd*so*uNg/(1.+px*4.),(1.-smoothstep(.10,.30+.30*vn(vec2(u*.9,5.)),d))*sd*so); }
vec2 gTk=vec2(-1.); vec2 tkU(vec3 w){ vec2 q=w.xz-uTk.yz; return vec2(q.x/1536.,min(q.y*.5,1087.5)/1406.); }
// 空の山と崖が落とす永久の影（8m の目。tenkuu/machi.js の _kage が、同じ絵の下の段に置く）。人も石も草も、同じ図で陰る
float yamaK(vec3 w){ vec2 q=(w.xz-uTk.yz+vec2(1192.,588.))*.125+.5; return smoothstep(-1.9,1.1,w.y-uTk.w-texture2D(uShade,vec2(clamp(q.x,.5,489.5)/768.,(1088.+clamp(q.y,.5,317.5))/1406.)).r); }
float sunVis0(vec3 w,vec3 n){
  if(uTk.x>.5){ float h=texture2D(uShade,tkU(w+n*.4)).r+uTk.w, ya=yamaK(w+n*.4), a=smoothstep(-1.6,2.6,w.y-h)*ya; if(ya<=0.||uMidC.w<.5) return a; float k=smoothstep(uMidC.w,uMidC.w*.86,max(abs(w.x-uMidC.x),abs(w.z-uMidC.z)))*step(abs(w.y-uMidC.y),130.); if(k<=0.) return a; vec3 p=(uMidM*vec4(w+n*.22,1.)).xyz; vec2 o=vec2(.65/2048.); float m=.25*(texture(uMid,vec3(p.xy+vec2(-o.x,-o.y)*1.4,p.z))+texture(uMid,vec3(p.xy+vec2(o.x*1.7,-o.y),p.z))+texture(uMid,vec3(p.xy+vec2(-o.x,o.y*1.7),p.z))+texture(uMid,vec3(p.xy+o*1.2,p.z))); return mix(a,m*ya,k); }
  vec2 s=texture2D(uShade,((w.xz+2560.)*.25+.5)/1281.).rg; float t=smoothstep(-1.1,1.3,w.y-s.x), a=min(t,smoothstep(-1.2,1.6,w.y-s.y)); if(uMidC.w<.5) return a;
  float k=smoothstep(uMidC.w,uMidC.w*.82,max(abs(w.x-uMidC.x),abs(w.z-uMidC.z))); if(k<=0.) return a;
  vec3 p=(uMidM*vec4(w+n*.16,1.)).xyz; vec2 o=vec2(.65/2048.); float m=.25*(texture(uMid,vec3(p.xy+vec2(-o.x,-o.y)*1.4,p.z))+texture(uMid,vec3(p.xy+vec2(o.x*1.7,-o.y),p.z))+texture(uMid,vec3(p.xy+vec2(-o.x,o.y*1.7),p.z))+texture(uMid,vec3(p.xy+o*1.2,p.z)));
  return mix(a,t*m,k); }
float gCs=1.; float sunVis(vec3 w,vec3 n){ gCs=cloudSun(w); return sunVis0(w,n)*gCs; }
// 空の光（見えている分だけ）と、日の当たる地面・壁からの照り返し。焼いた値を高さ2段の間で混ぜる
const vec3 SKYL=vec3(.50,.58,.68); float giOcc;
// 圧縮できる端末では、2成分ずつ10層（EAC RG11。39→16MB）。できない端末は RGBA 6層
vec4 giT(vec2 u,float l){ if(textureSize(uGI,0).z<7) return texture(uGI,vec3(u,l)); float k=l>2.5?l*2.-1.:l*2.; vec2 a=texture(uGI,vec3(u,k)).rg; return l==2.||l==5.?vec4(a,0.,0.):vec4(a,texture(uGI,vec3(u,k+1.)).rg); }
// ==== 照り返しの場（docs/94）。w の所の、向き n の面が受ける間接の光。k＝場の内か 0〜1。どの材も、ここを通る
uniform highp sampler3D uBa; uniform float uBk, uBg; /* uBg：場の強さ */
float baDan(float x){ vec4 a=clamp((vec4(504.3,404.3,270.2,196.3)-x)/vec4(4.4,4.4,4.4,12.7)+.5,0.,1.), b=clamp((vec4(130.3,68.5,-66.,-100.)-x)/vec4(12.7,17.,24.,24.)+.5,0.,1.); return dot(a,vec4(2.,2.,2.,6.))+dot(b,vec4(6.,8.,12.,12.)); }
uniform vec4 uEb[36]; vec3 gBr=vec3(0.); float gBk=0.; /* 場から見た、映る向きの光と、場の内か */
/* 一枚の立体の絵 372×144×45（並びは hikari/ba.mjs）。u：升の中の位置（端は半画素内へ）、p0〜p2：三枚の置き場 */
vec3 baYomu(vec2 u,float j,vec3 p0,vec3 p1,vec3 p2,vec3 n,vec3 r,out vec3 R){ const vec3 S=1./vec3(372.,144.,45.); vec3 q=vec3(u,j+.5); vec4 a=textureLod(uBa,(q+p0)*S,0.), b=textureLod(uBa,(q+p1)*S,0.), c=textureLod(uBa,(q+p2)*S,0.); vec3 o=a.rgb*a.rgb*2., X=vec3(a.a,b.r,b.g)*4.-2., Y=vec3(b.b,b.a,c.r)*4.-2., Z=c.gba*4.-2.; R=o*.3183*max(vec3(.10),1.+1.5*(X*r.x+Y*r.y+Z*r.z)); return o*max(vec3(.06),1.+X*n.x+Y*n.y+Z*n.z); }
vec3 baE(vec3 w,vec3 n,vec3 r,out float k){
#ifdef NOBA
 k=0.; return vec3(0.); }
#else
 vec3 p=w-vec3(uTk.y+768.,uTk.w,uTk.z+1472.), g=p+n*.9; vec2 e=smoothstep(vec2(0.),vec2(24.),min(p.xz-vec2(-744.,-720.),vec2(680.,416.)-p.xz)); k=uBk*e.x*e.y*smoothstep(-34.,-14.,p.y)*smoothstep(150.,110.,p.y); if(k<=0.) return vec3(0.);
  float h=g.y-baDan(g.x); vec2 a=smoothstep(vec2(0.),vec2(3.,5.),min(g.xz-vec2(-200.,-33.),vec2(658.,33.)-g.xz)); float ka=a.x*a.y*smoothstep(-3.,-.6,h)*smoothstep(31.,22.,h); vec3 E=vec3(0.), R; gBr=E;
  if(ka<1.) E=baYomu(clamp((g.xz-vec2(-748.,-724.))/8.+.5,vec2(.5),vec2(179.5,143.5)),clamp(g.y<61.2?(g.y-1.2)/5.:12.+(g.y-61.2)/14.,0.,17.),vec3(0.),vec3(180.,0.,0.),vec3(0.,0.,18.),n,r,gBr);
  if(ka>0.){ E=mix(E,baYomu(clamp((g.xz-vec2(-201.,-34.))/vec2(2.4,2.)+.5,vec2(.5),vec2(359.5,34.5)),min(2.*log2(1.+max(h-.35,0.)/2.2),8.),vec3(0.,0.,36.),vec3(0.,35.,36.),vec3(0.,70.,36.),n,r,R),ka); gBr=mix(gBr,R,ka); }
  return E; }
#endif
#ifdef NOBA
vec3 utsuri(vec3 w,vec3 r,float ro,vec3 sora){ return sora; }
#else
// 場所ごとの映り込み：道なりの 18 か所の、一番近い二つを混ぜる。箱で寄せて、近くの壁と床が正しい所に映る。ro 荒さ
vec3 enY(vec3 d,float q,float l){ d/=abs(d.x)+abs(d.y)+abs(d.z); vec2 u=d.y>=0.?d.xz:(1.-abs(d.zx))*vec2(d.x<0.?-1.:1.,d.z<0.?-1.:1.); float S=128./exp2(l); u=(u*.5+.5)*(S-2.)+1.; vec2 o=l<.5?vec2(180.,0.):vec2(308.,128.-S*2.); vec3 c=textureLod(uBa,vec3(u+o,18.5+q)/vec3(372.,144.,45.),0.).rgb; return c*c*4.; }
vec3 enHako(vec3 p,vec3 r,int i,float l){ vec4 a=uEb[i*2], b=uEb[i*2+1]; vec3 q=clamp(p-vec3(a.x,b.w,a.y),vec3(-a.w,-3.2,-b.y)+.05,vec3(a.z,b.z,b.x)-.05), h=mix(vec3(-a.w,-3.2,-b.y),vec3(a.z,b.z,b.x),step(0.,r)), t=(h-q)/(sign(r)*max(abs(r),1e-4)); vec3 d=normalize(q+r*min(t.x,min(t.y,t.z))); float f=floor(l), i9=float(i); return mix(enY(d,i9,f),enY(d,i9,min(f+1.,5.)),l-f); }
vec3 utsuri(vec3 w,vec3 r,float ro,vec3 sora){ if(gBk<=0.) return sora; vec3 p=w-vec3(uTk.y+768.,uTk.w,uTk.z+1472.); float h=p.y-baDan(p.x), k=smoothstep(66.,40.,abs(p.z))*smoothstep(-4.,-1.,h)*smoothstep(34.,20.,h)*smoothstep(-200.,-190.,p.x)*smoothstep(676.,656.,p.x), l=clamp(ro*5.,0.,4.999); vec3 c=mix(sora*.75,gBr*uBg,smoothstep(.10,.42,ro)); /* 道から外れた所：荒い面は場の光、磨いた面は空 */
  if(k>0.){ float i=clamp((640.-p.x)/48.2,0.,16.999), f=floor(i), g=smoothstep(.2,.8,i-f); vec3 e=enHako(p,r,int(f),l); if(g>0.) e=mix(e,enHako(p,r,int(f)+1,l),g); c=mix(c,e*mix(1.05,uBg,smoothstep(.1,.5,ro)),k); }
  return mix(sora,c,gBk); }
#endif
vec3 giLight(vec3 w,vec3 n,vec3 r){ if(uTk.x>.5){ vec2 q=gTk.x>=0.?gTk:texture2D(uShade,tkU(w)).ba; float ya=gTk.x>=0.?1.:yamaK(w), k=q.x*q.x, b=q.y*q.y*mix(.10,1.,ya); /* 山影の中では、日に焼けた地面の照り返しも弱い */ giOcc=clamp(q.x*1.1,0.,1.); vec3 e=normalize(vec3(SUN.x,.25,SUN.z)); vec3 E=3.14159*(mix(vec3(.40,.46,.62),vec3(.66,.52,.42),clamp(dot(n,e)*.5+.42,0.,1.)*mix(.25,1.,ya))*mix(.72,1.,ya)*(k*1.12+.10*q.x)*(.66+.34*n.y)*1.35+vec3(1.,.74,.50)*b*2.5*(1.-.25*n.y)+vec3(.045,.043,.050)); { float bk; vec3 b9=baE(w,n,r,bk); gBk=bk; if(bk>0.){ b9*=uBg;
#ifndef FIG
 if(gTk.x>=0.) b9*=mix(.60,1.,smoothstep(.02,.55,gTk.x)); /* 場の目より細かい隅の陰は、点に焼いた値から */
#endif
#ifdef FIG
 { vec3 vd=normalize(cameraPosition-w); float rm=pow(1.-clamp(dot(n,vd),0.,1.),2.6), g=dot(b9,vec3(.3,.6,.1)); b9+=b9*rm*1.1+vec3(.60,.56,.54)*exp(-g*2.2)*.20; } /* 人と獣：縁は場の光で起こし、暗い所だけ少し足す */
#endif
 E=mix(E,b9,bk); } }
#ifdef FIG
  vec3 vd=normalize(cameraPosition-w); float rm=pow(1.-clamp(dot(n,vd),0.,1.),2.6), g=dot(E,vec3(.3,.6,.1)); E+=vec3(.66,.58,.54)*(.62+.38*n.y*n.y)*exp(-g*1.3)*.95+SKYL*rm*(.6+2.*k);
#endif
  return E; } vec2 u=((w.xz+2560.)*.25+.5)/1281.; float h=w.y-texture2D(uShade,u).b, f=clamp((h-1.2)/7.8,0.,1.); vec4 A=giT(u,0.), B=giT(u,1.), C=giT(u,2.); if(f>.01){ A=mix(A,giT(u,3.),f); B=mix(B,giT(u,4.),f); C=mix(C,giT(u,5.),f); }
  float op=smoothstep(12.,46.,h); vec4 sk=mix(vec4(A.x/1.6,(A.yzw-.5)*2.),vec4(.5,0.,.75,0.),op); vec3 tint=mix(vec3(1.),vec3(1.22,1.02,.80),clamp(dot(n,SUN)*.5+.1,0.,1.)*.5);
  vec3 b=B.rgb*B.rgb*1.2*(1.-op*.6); vec3 d=vec3(C.x,B.a,C.y)*4.-2.; giOcc=clamp((sk.x+.667*dot(sk.yzw,r))/(.55+.45*max(r.y,0.)),0.,1.);
  // 日なたの地面にできた影の中：空の青だけだと、土の上で青緑に浮く。まわりの日なたの地面から返る色（焼いた b の色味だけ）へ寄せる。明るさは変えない。雪や塩は返しが白いので、影は青いまま
#ifndef FIG
  { float bl=dot(b,vec3(.3,.6,.1)); tint*=mix(vec3(1.),min(b/max(bl,1e-4),vec3(1.7)),.30*smoothstep(.006,.030,bl)*smoothstep(.12,.42,sk.x)*clamp(n.y*1.4-.2,0.,1.)*(1.-op)); }
#endif
  vec3 E=3.14159*(SKYL*tint*(max(0.,sk.x+.667*dot(sk.yzw,n))+.045)+b*1.4*max(0.,1.+.667*dot(d,n)));
#ifdef FIG
  // 人と獣と武器：構えが読めるように、暗い所では空と床の返しを足し、開いた方（窓・空）からの縁の光で輪郭を出す
  vec3 up=normalize(sk.yzw+vec3(0.,.12,0.)), vd=normalize(cameraPosition-w); float rm=pow(1.-clamp(dot(n,vd),0.,1.),2.6)*(.35+.65*max(0.,dot(n,up))), q=dot(E,vec3(.3,.6,.1));
  E+=mix(vec3(.62,.70,.82),vec3(.70,.60,.48),clamp(.5-n.y*.6,0.,1.))*(.62+.38*n.y*n.y)*exp(-q*1.3)*.95; E+=SKYL*rm*(.9+2.4*sk.x);
#endif
  return E; }
// 足もとの陰（8つの球。0〜2 主人公の足と腰、3〜7 近くの者）。日の無い所でも、体が地面に載って見える
float blobAt(vec3 w,vec3 n){ float o=1.; for(int i=0;i<8;i++){ vec3 d=uBl[i].xyz-w; float q=dot(d,d), r2=uBl[i].w; r2*=r2; if(q>r2*30.) continue; float l=sqrt(q); o*=1.-.66*clamp(dot(n,d)/l*.75+.25,0.,1.)*min(1.,r2*1.5/q)*(1.-q/(r2*30.)); } return o; }
vec3 aoMulti(float a,vec3 c){ vec3 A=2.0404*c-.3324,B=-4.7951*c+.6417,C=2.7552*c+.6903; return max(vec3(a),((a*A+B)*a+C)*a); }
vec3 lampLight(vec3 w,vec3 n){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-w; float q=dot(d,d), r=uLP[i].w, m=dot(n,d)/sqrt(q+.01), f=max(0.,1.-q/(r*r)), g; if(uLA[i].y>.5){ vec2 o=w.xz-uLB[i].xy, l=abs(vec2(o.x*uLA[i].z-o.y*uLA[i].x,o.x*uLA[i].x+o.y*uLA[i].z)); vec2 e=smoothstep(uLB[i].zw+.34,uLB[i].zw+.22,l); g=e.x*e.y*max(0.,m*.88+.12); } else g=smoothstep(-.06,.07,uLA[i].w-dot(uLA[i].xyz,d))*max(0.,m*.75+.25); c+=uLC[i]*f*f/(1.+q*.35)*g; } return c; }
#endif
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb=applyFog(min(max(gl_FragColor.rgb,vec3(0.)),vec3(40.)),vFogW);\n#endif`;
{ const k = 'getDirectionalLightInfo( directionalLight, directLight );', c = THREE.ShaderChunk.lights_fragment_begin; if (!c.includes(k)) throw Error('three.js の光の式が変わった'); THREE.ShaderChunk.lights_fragment_begin = c.replace(k, k + '\n#ifdef USE_FOG\n if(directLight.visible) directLight.color*=sunVis(vFogW,inverseTransformDirection(geometryNormal,viewMatrix));\n#endif') + '\n#if defined(USE_FOG) && defined(STANDARD)\n reflectedLight.directDiffuse+=lampLight(vFogW,inverseTransformDirection(geometryNormal,viewMatrix))*BRDF_Lambert(material.diffuseColor);\n#endif\n'; }
// 照りのちらつき止め：法線が1画素の中で暴れる所ほど粗くする（形だけでなく、質感の法線も数える）
{ const k = 'float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );', c = THREE.ShaderChunk.lights_physical_fragment; if (!c.includes(k)) throw Error('three.js の粗さの式が変わった'); THREE.ShaderChunk.lights_physical_fragment = c.replace(k, k + '\n{ vec3 a = dFdx( normal ), b = dFdy( normal ); geometryRoughness = max( geometryRoughness, sqrt( min( .5 * ( dot( a, a ) + dot( b, b ) ), .30 ) ) ); }'); }
THREE.ShaderChunk.lights_fragment_maps += '\n#if defined(USE_FOG) && defined(STANDARD) && defined(RE_IndirectDiffuse)\n irradiance=giLight(vFogW,inverseTransformDirection(geometryNormal,viewMatrix),inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix))*(.70+.30*gCs);\n#ifndef FIG\n irradiance*=blobAt(vFogW,inverseTransformDirection(geometryNormal,viewMatrix));\n#endif\n#ifdef RE_IndirectSpecular\n iblIrradiance=vec3(0.);\n if(gBk>0.){ vec3 r9=reflect(-geometryViewDir,geometryNormal); r9=inverseTransformDirection(normalize(mix(r9,geometryNormal,material.roughness*material.roughness)),viewMatrix); radiance=utsuri(vFogW,r9,material.roughness,radiance); }\n#ifdef FIG\n radiance*=mix(mix(.72,1.15,giOcc),1.75,gBk);\n#else\n radiance*=mix(mix(.30,1.,giOcc),mix(.75,1.30,smoothstep(.05,.6,giOcc)),gBk);\n#endif\n#endif\n#endif\n';
// 絵の細かい段と、画素の幅から決める物（ちらつき止め・ひび）を、出来上がりの画素の幅で選ぶ
const LB9 = 'uniform float uLb,uTa;\n#define dFdx(x) (dFdx(x)*uLb)\n#define dFdy(x) (dFdy(x)*uLb)\n#define fwidth(x) (fwidth(x)*uLb)\n#define texture(s,c) texture(s,c,log2(uLb))\n';
for (const k in G) G[k].shared9 = true; // 分け合う値：一回の描きの中では変わらない。同じ式へは一度だけ送る（vendor/three.module.js の WebGLUniforms.upload）
// どの材質にも上の値を渡す（他の班の材質は、自分の onBeforeCompile を書くだけでよい）
Object.defineProperty(THREE.Material.prototype, 'onBeforeCompile', { configurable: true, get() { const f = this._obc; return (s, r) => { Object.assign(s.uniforms, G); f?.call(this, s, r); if (this.isMeshStandardMaterial && !s.fragmentShader.includes(LB9)) s.fragmentShader = (this.world ? '' : '#define FIG\n') + (/uniform[^;]*\b(gT|gF)\b/.test(s.fragmentShader) ? '#define NOBA\n' : '') /* 地上の地面は、絵の口がもう 16（iPhone の上限）ちょうど。都の場は読まない */ + LB9 + s.fragmentShader; }; }, set(f) { this._obc = f; } });
THREE.Material.prototype.customProgramCacheKey = function () { return (this.world ? 'w' : '') + (this._obc ?? '').toString(); };

// 明るさの幅を持つ描く先。透明度は使わないので、端末が描けるなら 8B の RGBA16F でなく 4B の R11G11B10F にする（4倍の標本ぶん効く）
function small11(r) { const gl = r.getContext(); let ok = false; if (gl.getExtension('EXT_color_buffer_float')) { const f = gl.createFramebuffer(), b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, gl.R11F_G11F_B10F, 16, 16); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, b); ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && gl.getError() === 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null); gl.deleteFramebuffer(f); gl.deleteRenderbuffer(b); r.resetState(); } return ok && !/[?&]hdr16/.test(location.search) ? { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : { type: THREE.HalfFloatType }; }
export function shadowRT(n) { const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, type: THREE.UnsignedByteType, generateMipmaps: false }), d = t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedShortType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; noColor(t); return t; }
// 影の絵は奥行きしか使わない。three が必ず付ける色の板（2048² で1枚 4MB、3枚）を外し、実体を捨てる。書く手間も減る
function noColor(t) { const r = RR; if (!r?.initRenderTarget) return; r.initRenderTarget(t); const gl = r.getContext(), q = r.properties.get(t.texture), f = r.properties.get(t).__webglFramebuffer; if (!q?.__webglTexture || !f || Array.isArray(f)) return; r.state.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q.__webglTexture, 0); else { gl.deleteTexture(q.__webglTexture); q.__webglTexture = gl.createTexture(); } r.state.bindFramebuffer(gl.FRAMEBUFFER, null); r.state.unbindTexture?.(); }
// 数でない物（NaN・無限大）を見分ける。x!=x や isnan は最適化で消えることがあるので、指数の桁を直に見る
const BAD = 'bool bad(float x){ return (floatBitsToUint(x)&0x7f800000u)==0x7f800000u; } bool bad3(vec3 c){ return bad(c.x)||bad(c.y)||bad(c.z); }\n';
// 材質の出口の守り：数でない色は、地の色で置き替える。明る過ぎる照り（16bit の上限を越えると無限大になり、黒い画素になる）は 64 で止める
THREE.ShaderChunk.dithering_fragment += '\n{ vec3 qz=gl_FragColor.rgb; bvec3 bz=equal(floatBitsToUint(qz)&uvec3(0x7f800000u),uvec3(0x7f800000u)); gl_FragColor.rgb=any(bz)?vec3(.05):clamp(qz,0.,64.); }\n';
/** 点を分け合う形の、枠だけを捨てる（分け合っている点と番号は残す。own はこの形だけの点の名）。捨てずに外すと、GPU の置き場が残る */
export const wakuSute = (g, own) => { g.setIndex(null); for (const k of Object.keys(g.attributes)) if (k !== own) g.deleteAttribute(k); g.dispose(); };
/** 32bit の番号表（b の o から n 個）を、点が 65,536 未満なら、その場で 16bit に詰めて返す（置き場は増えず、GPU へ送る量が半分になる） */
export const ban16 = (b, o, n, v) => { const I = new Uint32Array(b, o, n); if (v > 65535) return I; const J = new Uint16Array(b, o, n); for (let i = 0; i < n; i++) J[i] = I[i]; return J; };
const r9 = (R, m) => R.r.compileAsync(new THREE.Mesh(R.quad.geometry, m), R.qc, R.qs).catch(() => { });
export class Renderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false /* 画面そのものには最後の1枚を貼るだけ。奥行きの板（12MB）は要らない */ }); RR = r;
    { const gl = r.getContext(), pv = gl.getExtension('WEBGL_provoking_vertex'); try { pv?.provokingVertexWEBGL(pv.FIRST_VERTEX_CONVENTION_WEBGL); } catch { } /* flat の値を三角の最初の点から取る。Metal はこの決まりなので、描くたびの番号表の作り直しが要らなくなる */ }
    { const gl = r.getContext(), b = gl.blendFuncSeparate.bind(gl); gl.blendFuncSeparate = (s, d, sa, da) => s === gl.SRC_ALPHA && d === gl.ONE ? b(s, d, gl.ZERO, gl.ONE) : b(s, d, sa, da); } // 足し算の光は透明度を書かない（仕上げが透明度を陰の濃さとして読むため、光の周りに暗い四角が出ていた）
    canvas.addEventListener('webglcontextlost', e => { if (globalThis.SARI9) return; /* 頁を離れる時に、自分で放した */ e.preventDefault(); try { if (!document.hidden) { localStorage.setItem('choso.was', '画の置き場が消えた（' + (localStorage.getItem('choso.boot') ?? '') + '）'); localStorage.setItem('choso.fell5', +(localStorage.getItem('choso.fell5') ?? 0) + 1); } } catch { } const go = () => location.reload(); document.hidden ? document.addEventListener('visibilitychange', () => document.hidden || setTimeout(go, 1500)) : setTimeout(go, 4000); /* 戻らない端末もある */ }); canvas.addEventListener('webglcontextrestored', () => globalThis.SARI9 || location.reload()); // 画面の文脈を失ったら、保存した所から読み直す
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    { const test = /[?&]test\b/.test(location.search); this.hold = test ? 0 : -60; r.debug.checkShaderErrors = test; } // 遊ぶ時は、組み立ての結果を待って読まない（止まるため）。GLSL の誤りは tools/check_glsl.mjs と ?test で見つける
    this.scale = MIN ? .70 : SAVE ? .85 : (() => { try { const v = +localStorage.getItem('choso.ks'); return v >= .7 && v <= 1.2 ? v : 1; } catch { return 1; } })() /* 始まりは .85。60枚が1分続いた端末だけ、adapt が 1 へ上げる */; this.fx = { tk: 0 /* 空の都と野＝1（sora.js の kae） */, hiru: 0 /* 地上の屋外の昼＝1。world.js の _hiru が決める */, hurt: 0, hd: new THREE.Vector2() /* 打たれた側（画の右・上が正。0,0 は向き無し） */, dead: 0, flash: 0 };
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0xffffff, .0011);
    this.cam = new THREE.PerspectiveCamera(56, 1, .16, 9000);
    const sun = this.sun = new THREE.DirectionalLight(0xffdcb8, 4.4); sun.castShadow = true; sun.shadow.mapSize.set(SMAP, SMAP); sun.shadow.radius = 1.3; sun.shadow.bias = -.0004; sun.shadow.normalBias = .07; sun.shadow.map = shadowRT(SMAP); /* three に任せると、使わない色4B＋奥行き4B で 34MB。1B＋2B で 13MB。奥行きは 190m を 16bit で 3mm 刻み */
    const c = sun.shadow.camera; c.near = 1; c.far = 190; this.shadowR = 26; c.left = c.bottom = -26; c.right = c.top = 26;
    this.scene.add(sun, sun.target);
    this.scene.add(new THREE.HemisphereLight(0x93abc0, 0x4a4238, 1.6));
    this._sky(); this._post(); this._ao(); if (!/[?&]taa=0/.test(location.search)) { this.chou = new Chou(this); this.msaa = 0; this.mSh.uniforms.k.value = 1; }
  }
  _sky() {
    this.time = { value: 0 };
    { // 乱数の格子（ATMOS の h21）を 256 四方の画像に一度だけ焼く。雲がこれを引く
      const T = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, fog: false, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `${ATMOS} void main(){ gl_FragColor=vec4(vec3(h21(floor(gl_FragCoord.xy))),1.); }` })), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q); this.r.setRenderTarget(T); this.r.render(sc, new THREE.Camera()); this.r.setRenderTarget(null); G.uNz.value = T.texture; q.geometry.dispose(); q.material.dispose(); }
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: this.time, uAir: G.uAir, uNz: G.uNz },
      vertexShader: `varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
      fragmentShader: `varying vec3 d; uniform float t; uniform vec4 uAir; ${ATMOS}
      // 地面に影を落としている雲そのもの。cloudAt と同じ場所・同じ風。底は平ら、上はもこもこ。日の側の縁が光り、遠い雲は空気へ溶ける
      uniform sampler2D uNz; float tn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return texture2D(uNz,(i+f+.5)/256.).r; }   // vn と同じ値を、焼いた格子1枚から引く
      float cf(vec2 q,float fine){ float a=tn(q)*.66+tn(q*2.7+7.)*.34; a+=(tn(q*6.+3.)-.5)*.18+(tn(q*14.-5.)-.5)*.08*fine; return a-uAir.z; }
      vec4 clouds(vec3 n,float s,vec3 hz){ float L=(420.-min(cameraPosition.y,380.))/n.y; if(L>16000.) return vec4(0.); vec2 q=(cameraPosition.xz+n.xz*L)*.0029+uAir.xy, sd=normalize(SUN.xz)*.0029; float fine=1.-smoothstep(2500.,7000.,L);
        float a=cf(q,fine), A=smoothstep(-.04,.24,a); A*=A*(1.6-.6*A); if(A<.004) return vec4(0.);
        float b=cf(q+sd*70.,fine*.5), e=cf(q+sd*190.,0.), thick=smoothstep(.06,.40,a), li=clamp(.50+(a-b)*5.4+(a-e)*1.7,0.,1.)*(1.-.68*thick); li=mix(.42,li,.55+.45*smoothstep(0.,.6,s));   // 日の側の面が明るく、厚い芯と底は暗い
        vec3 c=mix(vec3(.118,.142,.184),mix(vec3(1.02,.97,.91),vec3(1.70,1.12,.66),pow(s,3.)),li); c+=vec3(2.1,1.25,.62)*pow(s,9.)*(1.-A)*A*3.;   // 縁が光る
        return vec4(mix(hz,c,exp(-L*.00021)),A*mix(.97,.80,smoothstep(3000.,12000.,L))); }
      float fb(vec2 p){ float a=.5,r=0.; for(int i=0;i<5;i++){ r+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return r; }
      void main(){ vec3 n=normalize(d); vec3 c=atmos(n); float s=max(dot(n,SUN),0.);
        if(n.y>.005){ vec2 p=n.xz/(n.y+.13); vec2 q=p*.9+vec2(t*.004,t*.002); float w=fb(q*.7+3.); float f=fb(q*vec2(1.,1.5)+w*1.3); float g=fb((q+SUN.xz*.10)*vec2(1.,1.5)+w*1.3);
          float cov=smoothstep(.38,.72,f); float lit=clamp((f-g)*3.2+.35,0.,1.);
          vec3 dark=mix(vec3(.105,.135,.180),vec3(.20,.145,.125),pow(s,3.)), li=mix(vec3(.46,.47,.50),vec3(1.65,1.02,.58),pow(s,2.)); vec3 cl=mix(dark,li,lit*(.42+.58*(1.-cov))); cl+=vec3(1.5,.9,.5)*pow(s,14.)*(1.-cov)*.8;
          c=mix(c,cl,cov*.60*smoothstep(.005,.16,n.y)); }
        float A=0.; if(n.y>.022){ vec4 k=clouds(n,s,c); float f=smoothstep(.022,.075,n.y); A=k.a*f; c=mix(c,k.rgb,A); }
        c+=vec3(7.,4.2,2.)*smoothstep(.99925,.9997,s)*smoothstep(.0,.05,n.y)*(1.-A);
        gl_FragColor=vec4(c,1.); }` });
    const s = this.sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = 5; this.scene.add(s);
    const pm = new THREE.PMREMGenerator(this.r), es = new THREE.Scene(); const s2 = new THREE.Mesh(s.geometry, m.clone()); s2.material.vertexShader = `varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`; s2.material.uniforms.t = this.time;
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(.055, .05, .044), fog: false })); gnd.position.y = -.4; es.add(s2, gnd);
    this.scene.environment = pm.fromScene(es, .02, .1, 100).texture; this.scene.environmentIntensity = 1.05;
  }
  _post() {
    const mk = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: u, vertexShader: `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `varying vec2 v; ${f}` });
    const T = () => ({ value: null });
    this.mDown = mk(`uniform sampler2D a; uniform vec2 px; uniform float th; ${BAD} void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 q=texture2D(a,v+px*vec2(i&1,i>>1)*2.-px).rgb; if(!bad3(q)) c+=min(q,vec3(12.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); c*=mix(1.,smoothstep(.75,1.7,l),th); gl_FragColor=vec4(c,1.); }`, { a: T(), px: { value: new THREE.Vector2() }, th: { value: 0 } });
    this.mUp = mk(`uniform sampler2D a,b; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(a,v+px*vec2(x,y)).rgb*w; } gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*.95,1.); }`, { a: T(), b: T(), px: { value: new THREE.Vector2() } });
    this.mEnd = mk(`uniform sampler2D a,b,ao; uniform highp sampler2D dz; uniform vec4 dP; uniform sampler2D ey; uniform vec2 apx,sun,hd; uniform float vz,ray,t,hurt,dead,flash,asp,low,hiru,tk; uniform vec3 tkP; uniform vec4 uWarp[4]; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } ${BAD}
      /* 光の写し方（都。docs/94）：AgX（three.js の AgXToneMapping と同じ式）。明るい所は色を残したまま白へ寄り、黄に固まらない。sa＝濃さ、pw＝締まり */
      vec3 agx(vec3 c,float pw,float sa){ const mat3 A=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956), I=mat3(.856627153,.137318973,.111898213,.095121241,.761241991,.076799419,.048251606,.101439036,.811302368), O=mat3(1.127100582,-.141329763,-.141329763,-.110606643,1.157823702,-.110606643,-.016493939,-.016493939,1.251936407), B=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187); c=log2(max(I*(A*c),vec3(1e-10))); vec3 x=clamp((c+12.47393)/16.5,0.,1.), x2=x*x, x4=x2*x2; x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; x=pow(max(x,vec3(0.)),vec3(pw)); float l=dot(x,vec3(.2126,.7152,.0722)); x=l+(x-l)*sa; return clamp(B*pow(max(O*x,vec3(0.)),vec3(2.2)),0.,1.); }
      vec3 aces(vec3 x){ x*=.86; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      // ゆがみ：xy 画の位置・z 半径（画の高さ＝1）・w 強さ（正＝外へ押す輪、負＝立ちのぼる熱）。前から詰めて入れる。無い時は何も計算しない
      vec2 warp(vec2 p){ for(int i=0;i<4;i++){ vec4 h=uWarp[i]; if(h.z<=0.) break; vec2 o=(v-h.xy)*vec2(asp,1.); float l=length(o)/h.z; if(l>=1.) continue; vec2 g; if(h.w>0.){ float k=4.*l*(1.-l); g=-o/max(length(o),1e-4)*k*k; } else { float f=1.-l*l, y=o.y*85.-t*8.168, x=o.x*62.; g=vec2(sin(y+1.7*sin(x+t*3.77)),sin(y*.7+x+t*5.027)*.5)*f*f; } p+=g*abs(h.w)/vec2(asp,1.); } return clamp(p,vec2(0.),vec2(1.)); }
      void main(){ vec2 e0=uWarp[0].z>0.?warp(v):v; vec4 c0=texture2D(a,e0); if(bad3(c0.rgb)){ /* 壊れた画素は、まわりの無事な画素で埋める */ vec2 tx=1.5/vec2(textureSize(a,0)); vec4 m=vec4(0.); for(int i=0;i<8;i++){ float t8=float(i)*.7854; vec4 q=texture2D(a,e0+vec2(cos(t8),sin(t8))*tx*(i%2==0?1.:1.42)); if(!bad3(q.rgb)) m+=vec4(min(q.rgb,vec3(64.)),1.); } c0=vec4(m.rgb/max(m.a,1.),1.); } vec3 c=clamp(c0.rgb,0.,64.); float d=min(abs(dP.x/(textureLod(dz,e0,0.).r-dP.y)),9000.); if(apx.x>0.){ if(d<75.){ vec2 o=vec2(0.); float w=1e-3; for(int i=0;i<4;i++){ vec3 q=texture2D(ao,e0+(vec2(i&1,i>>1)-.5)*apx).rgb; if(bad3(q)) continue; float k=exp(-abs(q.b*300.-d)*(8./(.1+d*.05))); o+=q.rg*k; w+=k; } o=(o+1e-3)/w; float L=dot(c,vec3(.3,.6,.1)), s=min(c0.a,1.); c*=mix(1.,mix(mix(o.r,o.r*o.r,tk*.55),1.,smoothstep(.5,2.4,L)*mix(.65,.45,tk)),s)*mix(1.,mix(.52,1.,o.g),s); } } vec3 g=texture2D(b,e0).rgb; if(bad3(g)) g=vec3(0.); float n=hh(gl_FragCoord.xy+t);
        vec3 r=vec3(0.); float air=smoothstep(2.5,40.,d); // 光の筋は空気の厚みで決まる。近い体の手前には乗せない
        vec2 sd=sun-v; sd*=min(1.,.8/max(length(sd),1e-3))/13.; vec2 p=v+sd*(.35+.5*n); float w=1.; for(int i=0;i<12;i++){ vec2 e=smoothstep(vec2(0.),vec2(.06),p)*smoothstep(vec2(1.),vec2(.94),p); vec3 bq=texture2D(b,p).rgb; if(!bad3(bq)) r+=bq*w*e.x*e.y; p+=sd; w*=.9; } c+=g*mix(.035,.085,air)+r*.020*ray*air*vec3(1.,.8,.62);
        float ex=clamp(exp((-1.95-texture2D(ey,vec2(.5)).r)*.66),.80,3.1); c*=1.62*ex; /* 屋外の昼だけ、暗い側を少し持ち上げる（docs/81 §17） */ c*=1.+.42*hiru*(1.-smoothstep(0.,.22,dot(c,vec3(.3,.6,.1)))); float l; if(tk>.5){ c=agx(c*tkP.x,tkP.y,tkP.z); l=dot(c,vec3(.3,.6,.1)); c=mix(c,c*vec3(.95,1.,1.07),(1.-smoothstep(0.,.30,l))*.5); c=mix(c,c*vec3(1.05,1.,.92),smoothstep(.22,.70,l)*.7); c=pow(c,vec3(1./2.2)); } else { c=aces(c); l=dot(c,vec3(.3,.6,.1)); c=max(mix(vec3(l),c,mix(1.24-.10*smoothstep(.5,.9,l),1.14-.06*smoothstep(.5,.9,l),hiru)),0.); { float k9=smoothstep(.06,.34,min(c.r,c.g)-c.b)*(1.-smoothstep(.10,.30,c.r-c.g)); c=mix(c,vec3(l)*vec3(1.10,1.01,.78),k9*.42); } c=mix(c,c*vec3(.90,1.0,1.13),(1.-smoothstep(0.,.40,l))*.55); c=mix(c,c*vec3(1.05,1.,.93),smoothstep(.35,.9,l)*.6); c=pow(c,vec3(1./2.2)); { float g9=dot(c,vec3(.3,.6,.1)); c=mix(c,c*c*(3.-2.*c),.38*smoothstep(.05,.45,g9)); } } /* 濃淡を立てるのは中ほどから上だけ。暗い側まで掛けると、日陰の地面と敵が黒に沈む */
        vec2 q=(v-.5)*vec2(min(asp,1.6),1.); float vg=1.-dot(q,q)*.44; if(vz<.5) c*=vg; /* 時間の超解像では、重ねた後（mSh）で周りを暗くする。前だと、端へ動いた画が別の色に見えて捨てられる */ if(hurt>.004){ vec2 h=v*2.-1.,h2=h*h; float R=pow(h2.x*h2.x+h2.y*h2.y,.25),w=dot(hd,hd)>.01?smoothstep(.1,.95,dot(h,hd)/max(length(h),1e-3)):.45; /* 縁だけ。打たれた側は、内へ少し広く、濃く */ float m=smoothstep(mix(.86,.56,w),1.06,R)*mix(.28+.27*hurt,1.,w)*hurt; c=mix(c,(vec3(.17,.040,.024)+c*vec3(.30,.13,.10))*(.45+.75*l),m*.94); } { float e=low*smoothstep(.30,.80,length(q)); c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(.98,.92,.90),e*.75)*(1.-e*.34); } c=mix(c,vec3(l*.42),dead); c+=flash; gl_FragColor=vec4(c,1.); }`,
      { a: T(), b: T(), ey: T(), ao: T(), dz: T(), dP: this.aoP = { value: new THREE.Vector4() }, apx: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector2() }, ray: { value: 0 }, t: { value: 0 }, hiru: { value: 0 }, tk: { value: 0 }, tkP: { value: this.tkP = new THREE.Vector3(3.1, 1.62, 1.6) /* 都の写し方：明るさ・締まり・濃さ */ }, hurt: { value: 0 }, hd: { value: new THREE.Vector2() }, dead: { value: 0 }, flash: { value: 0 }, asp: { value: 1 }, vz: { value: 0 }, low: { value: 0 }, uWarp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } });

    // ---- 画の出口：mEnd（描いた大きさ、8bit）→ 縁ならし → 端末の画素へ拡大 → 鮮明さと細かい粒。拡大と鮮明さの式は AMD FidelityFX FSR 1（MIT）の考えに従う
    this.mFx = mk(`uniform sampler2D a; uniform highp sampler2D dz; uniform float rt; float Z(ivec2 o){ return texelFetch(dz,clamp(ivec2(gl_FragCoord.xy)+o,ivec2(0),textureSize(dz,0)-1),0).r; } vec4 T(vec2 p){ return textureLod(a,p,0.); } float Y(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
      void main(){ vec2 px=1./vec2(textureSize(a,0)); vec4 m=T(v); /* 奥行きの二階の差は、平らな面では0、物の縁で大きい。縁でない所は触らない（石や土の細かい目を、縁と取り違えて溶かしていた）。rt：描く大きさ÷出す大きさ */ float z=Z(ivec2(0)), ed=mix(1.,smoothstep(.008,.025,max(abs(Z(ivec2(1,0))+Z(ivec2(-1,0))-2.*z),abs(Z(ivec2(0,1))+Z(ivec2(0,-1))-2.*z))/max(1.-z,1e-6)),smoothstep(.52,.62,rt)); m.a=ed; if(ed<.01){ gl_FragColor=m; return; } float M=Y(m.rgb), N=Y(textureOffset(a,v,ivec2(0,1)).rgb), S=Y(textureOffset(a,v,ivec2(0,-1)).rgb), E=Y(textureOffset(a,v,ivec2(1,0)).rgb), W=Y(textureOffset(a,v,ivec2(-1,0)).rgb);
        float hi=max(M,max(max(N,S),max(E,W))), lo=min(M,min(min(N,S),min(E,W))), R=hi-lo; if(R<max(.030,hi*.10)){ gl_FragColor=m; return; }
        float NW=Y(textureOffset(a,v,ivec2(-1,1)).rgb), NE=Y(textureOffset(a,v,ivec2(1,1)).rgb), SW=Y(textureOffset(a,v,ivec2(-1,-1)).rgb), SE=Y(textureOffset(a,v,ivec2(1,-1)).rgb);
        float h=abs(NW+SW-2.*W)+2.*abs(N+S-2.*M)+abs(NE+SE-2.*E), w=abs(NW+NE-2.*N)+2.*abs(W+E-2.*M)+abs(SW+SE-2.*S); bool H=h>=w; float A=H?N:E, B=H?S:W, ga=abs(A-M), gb=abs(B-M), st=H?px.y:px.x; if(gb>ga) st=-st; float g=max(ga,gb)*.25, e=.5*((gb>ga?B:A)+M);
        vec2 q=v+(H?vec2(0.,st*.5):vec2(st*.5,0.)), d=H?vec2(px.x,0.):vec2(0.,px.y), p=q+d, n=q-d; float ep=Y(T(p).rgb)-e, en=Y(T(n).rgb)-e; bool dp=abs(ep)>=g, dn=abs(en)>=g; float s=1.;
        for(int i=0;i<8;i++){ if(dp&&dn) break; s=i<3?1.:i<5?2.:4.; if(!dp){ p+=d*s; ep=Y(T(p).rgb)-e; dp=abs(ep)>=g; } if(!dn){ n-=d*s; en=Y(T(n).rgb)-e; dn=abs(en)>=g; } }
        float lp=H?p.x-v.x:p.y-v.y, ln=H?v.x-n.x:v.y-n.y, L=min(lp,ln); bool ok=((lp<ln?ep:en)<0.)!=(M-e<0.); float o=ok?.5-L/(lp+ln):0.;
        float b=clamp(abs((2.*(N+S+E+W)+NW+NE+SW+SE)/12.-M)/R,0.,1.); b=(-2.*b+3.)*b*b; o=max(o,b*b*.60); gl_FragColor=vec4(mix(m.rgb,T(v+(H?vec2(0.,o*st):vec2(o*st,0.))).rgb,ed),ed); }`, { a: T(), dz: { value: null }, rt: { value: 1 } });
    this.mBig = mk(`uniform sampler2D a; uniform vec2 os; void S4(inout vec2 dir,inout float len,float w,float A,float B,float C,float D,float E){ float x=max(max(abs(D-C),abs(C-B)),1e-5), dx=D-B; dir.x+=dx*w; x=clamp(abs(dx)/x,0.,1.); len+=x*x*w; float y=max(max(abs(E-C),abs(C-A)),1e-5), dy=E-A; dir.y+=dy*w; y=clamp(abs(dy)/y,0.,1.); len+=y*y*w; }
      float kc(float x){ x=abs(x); return x<1.?(1.4*x-2.35)*x*x+.96667:x<2.?((-.46667*x+2.35)*x-3.8)*x+1.93333:0.; } // Mitchell–Netravali の B=.1 C=.45（ぼけない式より、ほんの少し柔らかい。揺れが減る）
      void K(inout vec3 c,inout float W,vec2 o,vec2 d,vec2 l,float lob,float cl,vec3 q){ vec2 r=vec2(o.x*d.x+o.y*d.y,-o.x*d.y+o.y*d.x)*l; float z=min(dot(r,r),cl), B=.4*z-1., A=lob*z-1.; B*=B; A*=A; B=1.5625*B-.5625; float w=A*B; c+=q*w; W+=w; }
      #define F4(x,y) texelFetch(a,clamp(fp+ivec2(x,y),ivec2(0),mx),0)
      #define F(x,y) texelFetch(a,clamp(fp+ivec2(x,y),ivec2(0),mx),0).rgb
      #define Q(c) (c.g+.5*(c.r+c.b))
      void main(){ ivec2 sz=textureSize(a,0), mx=sz-1; vec2 pp=gl_FragCoord.xy*vec2(sz)/os-.5, f0=floor(pp); ivec2 fp=ivec2(f0); pp-=f0; vec4 f4=F4(0,0),ga=F4(1,0),j4=F4(0,1),k4=F4(1,1); vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f=f4.rgb,g=ga.rgb,h=F(2,0),i=F(-1,1),j=j4.rgb,k=k4.rgb,l=F(2,1),n=F(0,2),o=F(1,2);
        float bL=Q(b),cL=Q(c),eL=Q(e),fL=Q(f),gL=Q(g),hL=Q(h),iL=Q(i),jL=Q(j),kL=Q(k),lL=Q(l),nL=Q(n),oL=Q(o);
        // 縁かどうか：まわりの5升の傾きの向きが、どれだけそろっているか（coh）と、強さ（mag）。質感は向きがばらばら
        vec2 g0=vec2(cL+gL-bL-fL,fL+gL-bL-cL),g1=vec2(fL+jL-eL-iL,iL+jL-eL-fL),g2=vec2(gL+kL-fL-jL,jL+kL-fL-gL),g3=vec2(hL+lL-gL-kL,kL+lL-gL-hL),g4=vec2(kL+oL-jL-nL,nL+oL-jL-kL); vec3 t=vec3(g0.x*g0.x+g1.x*g1.x+2.*g2.x*g2.x+g3.x*g3.x+g4.x*g4.x,g0.y*g0.y+g1.y*g1.y+2.*g2.y*g2.y+g3.y*g3.y+g4.y*g4.y,g0.x*g0.y+g1.x*g1.y+2.*g2.x*g2.y+g3.x*g3.y+g4.x*g4.y); float ss=t.x+t.y, coh=sqrt((t.x-t.y)*(t.x-t.y)+4.*t.z*t.z)/max(ss,1e-6), mag=sqrt(ss/6.); vec4 q4=vec4(f4.a,ga.a,j4.a,k4.a);
        float E=mix(1.,max(max(max(q4.x,q4.y),max(q4.z,q4.w)),smoothstep(.78,.94,coh)*smoothstep(.10,.30,mag)),smoothstep(.52,.62,float(sz.x)/os.x));
        vec3 Is=vec3(0.); if(E<.99){ vec4 kx=vec4(kc(1.+pp.x),kc(pp.x),kc(1.-pp.x),kc(2.-pp.x)), ky=vec4(kc(1.+pp.y),kc(pp.y),kc(1.-pp.y),kc(2.-pp.y)); Is=clamp((F(-1,-1)*kx.x+b*kx.y+c*kx.z+F(2,-1)*kx.w)*ky.x+(e*kx.x+f*kx.y+g*kx.z+h*kx.w)*ky.y+(i*kx.x+j*kx.y+k*kx.z+l*kx.w)*ky.z+(F(-1,2)*kx.x+n*kx.y+o*kx.z+F(2,2)*kx.w)*ky.w,0.,1.); if(E<.01){ gl_FragColor=vec4(Is,1.); return; } }
        vec2 dir=vec2(0.); float len=0.; S4(dir,len,(1.-pp.x)*(1.-pp.y),bL,eL,fL,gL,jL); S4(dir,len,pp.x*(1.-pp.y),cL,fL,gL,hL,kL); S4(dir,len,(1.-pp.x)*pp.y,fL,iL,jL,kL,nL); S4(dir,len,pp.x*pp.y,gL,jL,kL,lL,oL);
        float r=dot(dir,dir); dir=r<3e-5?vec2(1.,0.):dir*inversesqrt(r); len*=.5; len*=len; float st=1./max(abs(dir.x),abs(dir.y)); vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len); float lob=.5-.29*len, cl=1./lob; vec3 C=vec3(0.); float W=0.;
        K(C,W,vec2(0.,-1.)-pp,dir,l2,lob,cl,b); K(C,W,vec2(1.,-1.)-pp,dir,l2,lob,cl,c); K(C,W,vec2(-1.,1.)-pp,dir,l2,lob,cl,i); K(C,W,vec2(0.,1.)-pp,dir,l2,lob,cl,j); K(C,W,-pp,dir,l2,lob,cl,f); K(C,W,vec2(-1.,0.)-pp,dir,l2,lob,cl,e); K(C,W,vec2(1.,1.)-pp,dir,l2,lob,cl,k); K(C,W,vec2(2.,1.)-pp,dir,l2,lob,cl,l); K(C,W,vec2(2.,0.)-pp,dir,l2,lob,cl,h); K(C,W,vec2(1.,0.)-pp,dir,l2,lob,cl,g); K(C,W,vec2(1.,2.)-pp,dir,l2,lob,cl,o); K(C,W,vec2(0.,2.)-pp,dir,l2,lob,cl,n);
        gl_FragColor=vec4(mix(Is,clamp(C/W,min(min(f,g),min(j,k)),max(max(f,g),max(j,k))),E),1.); }`, { a: T(), os: { value: new THREE.Vector2(1, 1) } });
    this.mSh = mk(`uniform sampler2D a; uniform float t,k,vz; float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ ivec2 p=ivec2(gl_FragCoord.xy), mx=textureSize(a,0)-1; vec4 e4=texelFetch(a,min(p,mx),0); vec3 e=e4.rgb,b=texelFetch(a,clamp(p+ivec2(0,-1),ivec2(0),mx),0).rgb,d=texelFetch(a,clamp(p+ivec2(-1,0),ivec2(0),mx),0).rgb,f=texelFetch(a,clamp(p+ivec2(1,0),ivec2(0),mx),0).rgb,h=texelFetch(a,clamp(p+ivec2(0,1),ivec2(0),mx),0).rgb;
        vec3 mn=min(min(b,d),min(f,h)), mxx=max(max(b,d),max(f,h)), lo=mn/(4.*max(mxx,vec3(1e-3))), hi=(1.-mxx)/(4.*mn-4.-1e-3); vec3 q=max(-lo,hi); float l=max(-.1875,min(max(q.r,max(q.g,q.b)),0.))*k*mix(.25,1.,e4.a); /* 重ねた数が少ない所は、強めない */ vec3 c=(l*(b+d+f+h)+e)/(4.*l+1.);
        if(vz>0.){ vec3 l9=min(mn,e), h9=max(mxx,e), g9=min((h9-l9)*.18,vec3(.03))*(1.-smoothstep(.12,.34,max(h9.g-l9.g,max(h9.r-l9.r,h9.b-l9.b)))); c=clamp(c,l9-g9,h9+g9); /* 輪郭に白い縁を出さない */ vec2 q9=(v-.5)*vec2(min(vz,1.6),1.); c*=1.-dot(q9,q9)*.30; } c+=(hh(gl_FragCoord.xy+t)-.5)*.010; gl_FragColor=vec4(c,1.); }`, { a: T(), t: { value: 0 }, vz: { value: 0 }, k: { value: .55 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mEnd); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
  }
  // 画面の奥行きから、隅の陰（GTAO 相当）と足もとの接地の影を半分の解像度で求める。tier 2 のときだけ
  _ao() {
    const T = () => ({ value: null }), U = this.aoU = { z: T(), P: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() }, sv: { value: new THREE.Vector3() }, fr: { value: 0 }, tk: { value: 0 } };
    const vs = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`, head = `varying vec2 v; uniform highp sampler2D z; uniform vec4 P; uniform vec2 px; float ld(vec2 u){ return P.x/(textureLod(z,u,0.).r-P.y); } vec3 vp(vec2 u){ vec2 sz=vec2(textureSize(z,0)); u=(floor(u*sz)+.5)/sz; float d=ld(u); // 奥行きの点の真ん中で読む（半解像度の画素は4点の角に来るため、ずれると坂で偽の影が出る）
 return vec3((u*2.-1.)*P.zw*d,-d); }`;
    this.mAO = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: U, vertexShader: vs, fragmentShader: `${head} ${BAD} uniform vec3 sv; uniform float fr,tk;
      void main(){ vec2 c0=(floor(gl_FragCoord.xy)*2.+.5)/vec2(textureSize(z,0)); vec3 p=vp(c0); float D=-p.z; if(D>75.){ gl_FragColor=vec4(1.,1.,min(D/300.,1.),1.); return; } vec3 r=vp(c0+vec2(px.x,0.)),l=vp(c0-vec2(px.x,0.)),t=vp(c0+vec2(0.,px.y)),b=vp(c0-vec2(0.,px.y)); vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b; vec3 V=normalize(-p), n=cross(dx,dy); { float l2=dot(n,n); n=l2>1e-16?n*inversesqrt(l2):V; } /* 奥行きが平らで向きが決まらない所は、目の方を向いているとみなす（0で割らない） */
        ivec2 g4=ivec2(gl_FragCoord.xy)&3; float ig=(float(((g4.x+g4.y)&3)*4+g4.x)+.5)/16., rad=mix(mix(.75,1.25,tk),mix(2.2,3.2,tk),smoothstep(4.,40.,D)); vec2 rs=rad/(P.zw*D)*.5; rs=min(rs,vec2(.16)); float vis=0.;
        for(int s=0;s<2;s++){ float a=(float(s)+ig)*1.5707963; vec2 d=vec2(cos(a),sin(a)); vec3 sd=normalize(vec3(d,0.)-V*dot(vec3(d,0.),V)), ax=cross(sd,V); vec3 pn=n-ax*dot(n,ax); float ln=length(pn), gm=sign(dot(sd,pn))*acos(clamp(dot(pn,V)/max(ln,1e-4),-1.,1.)); vec2 h=vec2(-1.); for(int k=0;k<4;k++){ float q=(float(k)+fract(ig*7.3+float(s)*.5)*.9+.1)/4.; q*=q; for(int e=0;e<2;e++){ vec3 w=vp(c0+d*rs*q*(e==0?1.:-1.))-p; float L=max(length(w),1e-4), c=clamp(dot(w,V)/L,-1.,1.), f=clamp(1.-(L-rad*.55)/(rad*.6),0.,1.); c=mix(-1.,c,f); if(e==0) h.x=max(h.x,c); else h.y=max(h.y,c); } } float h1=gm+max(-acos(h.y)-gm,-1.5707963), h2=gm+min(acos(h.x)-gm,1.5707963); vis+=ln*.25*(-cos(2.*h1-gm)+cos(gm)+2.*h1*sin(gm)-cos(2.*h2-gm)+cos(gm)+2.*h2*sin(gm)); }
        vis=clamp(vis*.5,0.,1.); float cs=1.; if(D<22.){ float ns=dot(n,sv); if(ns>0.){ float len=.10+D*.018, sl=max(abs(dx.z),abs(dy.z))*.7; vec3 q=p+n*(.006+D*.0016+sl*.35); for(int k=0;k<9;k++){ vec3 w=q+sv*len*(float(k)+ig+.2)/9.; vec2 u=vec2(w.xy/(-w.z)/P.zw)*.5+.5; if(!(u.x>=0.&&u.y>=0.&&u.x<=1.&&u.y<=1.)) break; float g=-w.z-ld(u); if(g>.004+D*.0012+sl&&g<.10+D*.02+sl){ cs=mix(0.,1.,float(k)/12.); break; } } cs=mix(cs,1.,smoothstep(14.,22.,D)); } }
        vec4 o=vec4(mix(vis,1.,smoothstep(50.,75.,D)),cs,min(D/300.,1.),1.); if(bad(o.x)||bad(o.y)) o.xy=vec2(1.); gl_FragColor=o; }` });
    this.mAB = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { a: T(), px: U.px }, vertexShader: vs, fragmentShader: `varying vec2 v; uniform sampler2D a; uniform vec2 px; ${BAD} void main(){ vec4 c=texture2D(a,v); if(bad3(c.rgb)) c=vec4(1.); float d=c.b*300.; vec2 s=vec2(0.); float w=0.; float i0=1./max(d,1e-3), iR=1./max(textureLod(a,v+vec2(px.x,0.),0.).b*300.,1e-3)-i0, iL=i0-1./max(textureLod(a,v-vec2(px.x,0.),0.).b*300.,1e-3), iT=1./max(textureLod(a,v+vec2(0.,px.y),0.).b*300.,1e-3)-i0, iB=i0-1./max(textureLod(a,v-vec2(0.,px.y),0.).b*300.,1e-3); vec2 gi=vec2(abs(iR)<abs(iL)?iR:iL,abs(iT)<abs(iB)?iT:iB); /* 細い物は、周りに同じ奥行きの画素が無い。重みで割ると真っ黒になり、自分の値だけ使っても、隣との段差で視界がふさがったと数えた黒が残る。同じ奥行きの仲間が少ないほど、陰なし（1）へ寄せる */ for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec3 q=texture2D(a,v+(vec2(x,y)+.5)*px*1.).rgb; if(bad3(q)) continue; float k=exp(-abs(q.b*300.-1./max(i0+dot(gi,vec2(x,y)+.5),1e-3))*(6./(.15+d*.06))); s+=q.rg*k; w+=k; } gl_FragColor=vec4(mix(vec2(1.),s/max(w,1e-3),smoothstep(.2,2.5,w)),c.b,1.); }` }); this.tier = 2; this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
  }
  // dpr：描く細かさ（点あたりの画素）、out：画面へ出す細かさ（端末の画素。iPhone は 3）。描いた物を、最後に端末の画素いっぱいへ拡げて仕上げる
  resize(w, h, dpr, out = dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * out)), H = Math.max(2, Math.round(h * out)); this.oW = W; this.oH = H; this.r.setSize(W, H, false);
    this.cam.aspect = w / h; this.cam.fov = w > h ? 50 : 66; this.cam.updateProjectionMatrix(); this.setScale(this.scale, true);
  }
  setScale(s, force) {
    if (!force && Math.abs(s - this.scale) < .04) return; this.scale = s; const z9 = Math.min(s * (this.chou ? this.sk ?? .9 : 1), this.oW / Math.max(1, this.w * this.dpr)), W = Math.round(this.w * this.dpr * z9), H = Math.round(this.h * this.dpr * z9);
    const o = { ...(this.hdr ??= small11(this.r)), magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, depthBuffer: false };
    { const q = { type: THREE.UnsignedByteType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }; this.ld?.forEach(x => x.dispose()); this.ld = [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, W), Math.max(2, H), q)); if (this.chou) { this.big?.dispose(); this.big = null; } else if (!this.big || this.big.width !== this.oW || this.big.height !== this.oH) { this.big?.dispose(); this.big = new THREE.WebGLRenderTarget(this.oW, this.oH, q); } }
    this.rt?.dispose(); this.dn?.forEach(x => x.dispose()); this.up?.forEach(x => x.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, H, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, type: THREE.HalfFloatType, depthBuffer: true, /* 透明度の欄は、草が「隅の陰を弱く」の印に使う。11/11/10 には欄が無いので、この1枚だけ 16bit×4 */ samples: this.chou ? 0 : this.msaa ?? 4 }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.aoT?.forEach(x => x.dispose()); this.aoT = (this.chou ? [0, 1, 2] : [0, 1]).map(() => new THREE.WebGLRenderTarget(Math.max(2, W >> 1), Math.max(2, H >> 1), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); this.dn = []; this.up = [];
    for (let i = 0, a = W >> 1, b = H >> 1; i < 5; i++, a >>= 1, b >>= 1) { a = Math.max(a, 2); b = Math.max(b, 2); this.dn.push(new THREE.WebGLRenderTarget(a, b, o)); if (i < 4) this.up.push(new THREE.WebGLRenderTarget(a, b, o)); }
  }
  // 枚数と細かさの決め方。ms は、描いた1枚あたりの間隔。45枚を並べて、六割の所を見る（平均だと、読み込みの引っかかり二つ三つで「足りない」と決めてしまう）
  //  1. 細かさ .85（縁は mBig が立て直す。画素は 28% 少ない）で始め、60枚が1分続いたら一度だけ 1 へ → 2. 60枚に届かなくなれば .85 へ戻し、以後上げない → 3. それでも届かなければ .85 のまま30枚に整える → 4. 30枚も割る時だけ .70
  // 描く先の作り直しは、縁ならし（MSAA）の頃で1回 約150MB、いまの方式では約40MB（1519×702）が入れ替わる。何度もやると、置き場の足りない端末で頁ごと落ちるので、下げるのは段ごとに一度きり。60枚を試し直す時は、細かさを変えない。上げるのは一度だけ（始まりの忙しい時に、作り直しを重ねない）
  // ★指への返りは枚数で決まる。.85 で60枚に届かない時は、30枚に落とす前に .70 で60枚を試す（一度だけ。だめなら .85 へ戻して30枚）
  // karu（0〜3）：画素を減らす前に、描く物の数を減らす段。描く先を作り直さないので、置き場は動かない（草の三角の枠、体の動きを書く遠さ。使い手は flora.js・nohara.js・chou.js）。実機の測り（docs/50）で、画素を 1/3 にしても 76→70ms しか縮まず、数の側が効いていたため、先にこちらを二段下げる。js は一枚の計算（描く命令まで）の時間で、これが枠の七割を超える時は、画素を減らしても届かないので飛ばす
  // pref：0 自動、1 きれい（いつも30枚・細かさ1）、2 なめらか（60枚を保つ。.70 まで）
  /** 幕を開ける前に、下見のコマの間（真ん中の値 m ミリ秒）から、60枚で行くか、30枚にそろえるかを決めておく。開けてから下げると、その間ずっと引っかかる */
  saki(m) { if ((this.pref ?? 0) !== 0 || !(m > 19.5)) return; const a = this.ad ??= { L: [], up: 0, bad: 0, w: 0, tr: 0, hi: 0 }; this._oboe(a); a.t9 = a.k9 = a.h9 = 0; a.L.length = 0; if (a.J) a.J.length = 0; a.bad = a.up = a.w = 0; a.tr = Math.max(4, a.tr); this.karu = Math.max(this.karu ?? DAN, m > 30 ? 2 : 1); if (!this.half) { this.half = 1; if (m > 30 && this.scale > 1) this.setScale(1, true); } else if (m > 36.5 && this.scale > .85) this.setScale(.85, true); }
  /** 前の回の覚え（30枚・数の段）を、一度だけ読む。saki と adapt の、先に来た方が呼ぶ */
  _oboe(a) { if (a.o9) return; a.o9 = 1; const P = this.pref ?? 0, g = k => { try { return +(localStorage.getItem(k) ?? 0) || 0; } catch { return 0; } }, v = g('choso.ma'); a.P = P; if (P === 1) this.half = 1; else if (v && P === 0) { this.half = 1; a.tr = Math.min(5, Math.max(3, v - 1)); } this.karu = P === 1 ? 0 : Math.max(DAN, Math.min(3, g('choso.kr'))); }
  adapt(ms, js = 0) {
    const a = this.ad ??= { L: [], up: 0, bad: 0, w: 0, tr: 0, hi: 0 }, ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } return null; }, P = this.pref ?? 0; this._oboe(a);
    if (ms > 250) return; a.L.push(ms); (a.J ??= []).push(js); if (a.L.length < 45) return; const m = a.L.sort((x, y) => x - y)[27], j9 = a.J.sort((x, y) => x - y)[27], waku = this.half ? 33.3 : 16.7, kei = j9 > waku * .7, oti = a.L.reduce((n, v) => n + (v > waku * 1.45), 0) / 45; this.oti = oti; /* 落としたコマの割合。前は真ん中の値だけを見ていて、四割のコマを落としていても「足りている」と数えていた */ a.L.length = a.J.length = 0; const kr = v => { this.karu = v; a.up = a.bad = 0; ls('choso.kr', v || null); };
    const D = [.70, .85, 1, 1.2], i = D.reduce((b, q, j) => Math.abs(q - this.scale) < Math.abs(D[b] - this.scale) ? j : b, 0), top = SAVE ? 1 : 3, go = j => { if (D[j] !== this.scale) this.setScale(D[j], true); /* 同じ細かさなら作り直さない */ a.up = a.bad = 0; ls('choso.ks', D[j]); };
    if (P !== a.P) { a.P = P; a.bad = a.up = 0; this.half = P === 1 ? 1 : 0; if (P === 1) go(top); } if (P === 1) return;
    if (!this.half && P !== 2 && (oti > .25 || m > 24)) { /* 60枚にはっきり届かない：段を踏まず、すぐ 30枚にそろえる（ばらつく 45枚より、そろった 30枚の方がなめらかに見える） */ if (a.h9) a.f9 = 1; a.up = a.bad = a.w = a.t9 = a.k9 = a.h9 = 0; this.half = 1; a.tr = Math.min(6, Math.max(4, a.tr + 1)); ls('choso.ma', a.tr); if (this.karu < 1) kr(1); return; }
    if (m > (this.half ? 36.5 : 19.5) || oti > .10) { a.up = 0; if (++a.bad < 2) return; a.bad = 0; if (a.h9) { a.h9 = 0; a.f9 = 1; this.half = 1; a.w = 0; a.tr = Math.min(6, a.tr + 1); ls('choso.ma', a.tr); return; } /* 60枚を試して届かなかった：細かさも数もそのままで、30枚へ戻るだけ（前は細かさごと行き来し、計算の遅い端末で 10分に 18回、描く先を作り直していた） */ if (a.k9) { a.k9 = 0; a.kh = 1; return kr(Math.min(3, this.karu + 1)); } /* 数を戻してみて足りなかった：下げて、以後は戻さない */ if (a.t9) { a.t9 = 0; a.hi = 1; return go(Math.max(0, i - 1)); } /* 試しに上げて足りなかった：戻して、以後は上げない */
      if (this.karu < 2) return kr(this.karu + 1); if (i > 1 && !kei) return go(i - 1); if (!this.half && P !== 2) { this.half = 1; a.w = 0; a.tr = Math.min(6, Math.max(1, a.tr + 1)); ls('choso.ma', a.tr); return go(SAVE ? 1 : 2); } if (this.karu < 3) return kr(3); if (i > 0) return go(0); if (this.tier > 1) this.tier = 1; return; }
    a.bad = 0; if (oti > .03) return; if (++a.up < 8) return; a.up = 0; a.t9 = a.k9 = a.h9 = 0; a.w++; if (!this.half && a.w > 8) { a.tr = 0; ls('choso.ma', null); }
    if (this.half && !a.f9 && P !== 1 && j9 < 9) { a.w = 0; this.half = 0; a.h9 = 1; return; } /* 計算に十分な余りがあり、まだ一度も試していない：読み込み直後の遅さで 30枚に決めただけかもしれないので、先に 60枚を試す（だめでも 30枚へ戻るだけ） */
    if (this.karu > DAN && !a.kh && a.w > 1 && j9 < waku * .55) { a.w = 0; kr(this.karu - 1); a.k9 = 1; return; } /* 計算に余りがある：数を一段戻してみる */
    if (i < top && !a.hi && a.w > (this.half ? 2 : 6)) { a.w = 0; go(i + 1); a.t9 = 1; return; } /* 余りがある：一段だけ細かくしてみる */
    if (this.half) { if (a.w > 2 ** a.tr) { a.w = 0; if (j9 < 13.5) { this.half = 0; a.t9 = 0; a.h9 = 1; } /* 計算だけで 60枚の枠を使い切っている間は、試さない */ } return; } if (this.tier < 2 && !a.no) { this.tier = 2; a.no = 1; }
  }
  // 目の慣れ：画面の明るさの平均を1画素に溜め、暗がりでは少し開き、明るい所では絞る
  _eye(src, dt) {
    if (!this.eyeT) { this.eyeT = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.mEye = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, uniforms: { a: { value: null }, p: { value: null }, k: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: BAD + 'uniform sampler2D a,p; uniform float k; void main(){ float s=0.,w=0.; for(int y=0;y<7;y++)for(int x=0;x<7;x++){ vec2 q=(vec2(x,y)+.5)/7.; float g=1.-.75*length((q-vec2(.5,.42))*vec2(1.3,1.1)); g=max(g,.08); if(y>3) g*=y>4?.30:.55; /* 測るのは足もとから目の高さまで。空の明るさに引かれると、黒い砂の土地で地面が潰れる */ vec3 e=texture2D(a,q).rgb; if(bad3(e)) continue; s+=log(.004+dot(clamp(e,0.,3.),vec3(.3,.6,.1)))*g; w+=g; } float c=s/max(w,1e-3), o=texture2D(p,vec2(.5)).r; if(bad(o)) o=c; gl_FragColor=vec4(k>=1.?c:mix(o,c,k),0.,0.,1.); }' }); this.eyeK = 1; }
    const u = this.mEye.uniforms; u.a.value = src; u.p.value = this.eyeT[0].texture; u.k.value = this.eyeK >= 1 ? 1 : 1 - Math.exp(-dt * 1.3); this.eyeK = 0; this.pass(this.mEye, this.eyeT[1]); this.eyeT.reverse(); return this.eyeT[0].texture;
  }
  // 新しく現れた人・敵は、絵と材質の用意が済むまで映さない。用意は1フレームに一つずつ。hold は遊んでいる間だけ立つ（撮影や検査では、その場で描く）
  _warm(c) {
    const r = this.r, S = this.seen ??= new WeakSet(), Q = this.wq ??= [], P = r.properties; if (!this.atara9) { const N = this.atara9 = [...this.scene.children]; this.scene.addEventListener('childadded', q => N.push(q.child)); } /* 新しく入った物だけを見る。毎コマ千五百ほどを尋ねて回らない */ for (const o of this.atara9.splice(0)) if (o.parent === this.scene && !S.has(o)) { S.add(o); if (this.hold < 0 || o.userData.sugu /* 土地そのもの：隠すと、床の無い空が見える */) continue; const ms = [], tx = new Set(), mt = new Set(); o.traverse(m => { if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material) || !m.material?.isMeshStandardMaterial) return; const a = m.material; ms.push([m, m.layers.mask]); for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) { const t = a[k]; if (t?.image?.width && t.version && !t.isDataArrayTexture && !t.isCompressedTexture && !P.get(t).__webglTexture) tx.add(t); } if (!P.get(a).currentProgram && !mt.has(a)) mt.add(a); }); const rd = figUse(o, performance.now()); if (!tx.size && !mt.size && !rd.length) continue; const L = []; for (const [m] of ms) if (mt.delete(m.material)) L.push(m); for (const [m] of ms) m.layers.mask = 0; const j = { ms, tx: [...tx], L, n: 0, w: rd.length }; for (const p of rd) p.finally(() => j.w--); j.o = o; o.userData.mada = 1; /* まだ映っていない。この間は、この体の攻撃を当てない（game.js の hurtMe） */ Q.push(j); }
    /* 用意を待つ間に消えた体（移動・遠ざかり）は、列から外す。前は最後まで用意を続け、新しく出た敵の番が後ろへずれ、消えた敵の体も列が掴んだままだった。また出て来た時のために、映る印は戻しておく */ for (let i = Q.length - 1; i >= 0; i--) if (!Q[i].o.parent) { const q = Q[i]; for (const [m, k] of q.ms) m.layers.mask = k; q.o.userData.mada = 0; S.delete(q.o); Q.splice(i, 1); }
    const j = Q[0]; if (!j) return; j.n++; if (j.tx.length) { r.initTexture(j.tx.pop()); return; }
    if (j.L.length) { const m = j.L.pop(); r.setRenderTarget(this.rt); j.w++; r.compileAsync(m, c, this.scene).finally(() => j.w--); return; }
    if (j.n < 90 && (j.w || j.ms.some(([m]) => P.get(m.material).currentProgram?.sunda9?.() === false))) return; /* 式の問い合わせが小分けで済むまで待つ。先に見せると、鎧の無い体だけが数コマ写る */ for (const [m, k] of j.ms) m.layers.mask = k; j.o.userData.mada = 0; Q.shift();
  }
  // 途中の一つが誤っても、画は止めない。同じ誤りは一度だけ知らせる
  _try(n, f) { try { f(); } catch (e) { const k = n + e.message; if (!(this.errs ??= new Set()).has(k)) { this.errs.add(k); console.error('描画の誤り（続ける）', n, e.stack ?? e.message); } } }
  pass(m, out) { this.quad.material = m; this.r.setRenderTarget(out); this.r.render(this.qs, this.qc); }
  // 時間の超解像の式が組めない端末では、前の方式（MSAA）へ戻す。真っ黒なまま遊ばせない
  _chouOK() { const h = this.chou; if (!h || h.ok9) return; h.n9 = (h.n9 ?? 0) + 1; if (h.n9 < 4) return; const gl = this.r.getContext(), P = this.r.properties, t = m => { const q = P.get(m).currentProgram?.program; return !q || gl.getProgramParameter(q, gl.LINK_STATUS) !== false; }; if (t(h.m) && t(this.mSh) && t(this.mEnd)) { if (P.get(h.m).currentProgram) h.ok9 = 1; return; } console.error('時間の超解像を切った'); this.chou = null; this.msaa = 4; G.uLb.value = 1; G.uTa.value = -1; this.mSh.uniforms.k.value = .55; this.mSh.uniforms.vz.value = 0; this.setScale(this.scale, true); }
  render(focus, dt) {
    if (this.chou && !this.chou.ok9) this._chouOK();
    // 組んだ式は捨てない。three は、最後の材質が片付くと式も捨てる。敵が減って、また出るたびに、9万文字の式を数本ずつ組み直していた（2026-12-26。オーナーの「止まって落ちる」の、いちばん濃い元）
    { const L = this.r.info.programs; for (let i = L.length - 1; i >= 0 && !L[i].keep9; i--) { L[i].keep9 = 1; L[i].usedTimes++; } }
    if (!this.sakiP && (this.big || this.chou)) { this.sakiP = 1; for (const m of this.chou ? [this.chou.m, this.mSh, this.mEnd] : [this.mBig, this.mSh, this.mEnd, this.mFx]) r9(this, m); } /* 仕上げの式は、使う前に裏で組む */
    this.time.value += dt; const c = this.cam, r = this.r, R = this.shadowR; r.info.reset();
    const g = 2 * R / 2048 * 4, f = focus.clone(); f.x = Math.round(f.x / g) * g; f.y = Math.round(f.y / g) * g; f.z = Math.round(f.z / g) * g;
    /* 計算の重い端末（karu 1 以上）では、近い影は一コマおきに描き直す。描かないコマは、日の位置も動かさない（影の絵と置き方が揃ったまま） */ if ((this.karu ?? 0) > (this.half ? 2 : 0) && this.hold > 0 && (this.kg9 = (this.kg9 ?? 0) + 1) & 1) r.shadowMap.autoUpdate = false; else { r.shadowMap.autoUpdate = true; this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(SUN, 95); }
    { const h = this.tube !== 0 ? this.hero : null, u = G.uHero.value, on = h && this.hid; /* hid：主人公の体が3割より多く隠れている（world.js の _hidden が決める）。0.2秒で抜き、0.2秒で戻す */ this.heroK = clamp01((this.heroK ?? 0) + (on ? 5 : -5) * dt); if (h) u.set(h.x, h.y, h.z, this.heroK); else u.w = this.heroK; } /* 値は game.js が R.hero に入れる（胸の位置。null で切る） */
    this._try('絵の出し入れ', () => figTick(this.scene, c.position, this.aim)); /* this.aim：狙った相手の体（game.js が入れる） */ if (this.hold) { this._warm(c); if (this.hold < 0 && ++this.hold === 0) this.hold = 1; }
    c.updateMatrixWorld(); this._try('映す物を選ぶ', () => this.view?.(c, dt)); // 映す物を選ぶのは、描く直前の視点で（視点だけを動かして撮っても欠けない）
    (this.crowd ??= new Crowd(this)).tick(c); this.scene.matrixWorldAutoUpdate = false; r.setRenderTarget(this.rt);  r.matazu = this.hold > 0; /* 遊んでいる間は、式の組み上がりを待って画を止めない。間に合わない物は、組み上がるまで描かずに飛ばす（vendor/three.module.js に足した口） */ this.chou?.yure(c, this.rt.width, this.rt.height, this.oW); r.render(this.scene, c); this.chou?.modosu(c); r.matazu = false; if (this.chou) { const n = c.near, f = c.far, t = Math.tan(c.fov * Math.PI / 360); this.aoU.P.value.set(-f * n / (f - n), f / (f - n), t * c.aspect, t); this._try('体の動き', () => this.chou.ugoki(this.rt, this.aoU.P.value)); } this.scene.matrixWorldAutoUpdate = true; this.crowd.done();
    let aoTex = this.white; { const n = c.near, f = c.far, t = Math.tan(c.fov * Math.PI / 360); this.aoU.P.value.set(-f * n / (f - n), f / (f - n), t * c.aspect, t); }
    if (this.tier > 1) { const u = this.aoU; u.z.value = this.rt.depthTexture; u.tk.value = this.fx.tk; u.px.value.set(1 / this.aoT[0].width, 1 / this.aoT[0].height); u.sv.value.copy(SUN).transformDirection(c.matrixWorldInverse); this.pass(this.mAO, this.aoT[0]); this.mAB.uniforms.a.value = this.aoT[0].texture; this.pass(this.mAB, this.aoT[1]); aoTex = this.aoT[1].texture; }
    let src = this.rt; const D = this.mDown.uniforms, U = this.mUp.uniforms;
    this.dn.forEach((t, i) => { D.a.value = src.texture; D.px.value.set(.5 / src.width, .5 / src.height); D.th.value = i ? 0 : 1; this.pass(this.mDown, t); src = t; });
    const eye = this._eye(this.rt.texture, dt);
    for (let i = 3; i >= 0; i--) { U.a.value = src.texture; U.b.value = this.dn[i].texture; U.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    const E = this.mEnd.uniforms; E.a.value = this.rt.texture; E.b.value = src.texture; E.ao.value = aoTex; E.ey.value = eye; E.dz.value = this.rt.depthTexture; E.dP.value.copy(this.aoU.P.value); this.tier > 1 ? E.apx.value.copy(this.aoU.px.value) : E.apx.value.set(0, 0); const s = c.position.clone().addScaledVector(SUN, 500).project(c); const fw = c.getWorldDirection(new THREE.Vector3()).dot(SUN);
    E.sun.value.set(s.x * .5 + .5, s.y * .5 + .5); E.ray.value = THREE.MathUtils.smoothstep(fw, .15, .75); E.t.value = this.time.value % 10; E.asp.value = c.aspect; for (const k in this.fx) E[k].value = this.fx[k];
    E.vz.value = this.chou ? 1 : 0; this.pass(this.mEnd, this.ld[0]); if (this.chou) { const h = this.chou.kasaneru(this.ld[0], this.rt, this.aoU.P.value, this.time.value), Z = this.mSh.uniforms; Z.a.value = h.texture; Z.t.value = this.time.value % 10; Z.vz.value = c.aspect; this.pass(this.mSh, null); return; } this.mFx.uniforms.a.value = this.ld[0].texture; this.mFx.uniforms.dz.value = this.rt.depthTexture; this.mFx.uniforms.rt.value = this.rt.width / this.oW; this.pass(this.mFx, this.ld[1]); let o = this.ld[1]; if (o.width !== this.oW || o.height !== this.oH) { this.mBig.uniforms.a.value = o.texture; this.mBig.uniforms.os.value.set(this.oW, this.oH); this.pass(this.mBig, this.big); o = this.big; } const Z = this.mSh.uniforms; Z.a.value = o.texture; Z.t.value = this.time.value % 10; this.pass(this.mSh, null);
  }
}

// ---- 三方向から貼る質感（UVなしの建物・岩用） ----
export const texReady = [];
const TL = new THREE.TextureLoader(), cache = {};
export function tex(url, srgb, aniso = 4) { if (cache[url]) return cache[url]; let ok; texReady.push(new Promise(r => ok = r)); const t = TL.load(url, () => ok(), undefined, () => ok()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return cache[url] = t; }
// ---- 質感の層：全部の材質が3枚の配列（色・法線・粗さと覆い）を分け合う。画像は端末の中で圧縮形式に変える（tex-worker.js）
export const LAYERS = Object.fromEntries(['mud', 'turf', 'rock', 'masonry', 'cobble', 'salt', 'peat', 'blacksand', 'basalt', 'snow', 'ice', 'slate', 'wood', 'bark', 'iron', 'bone', 'thatch', 'cloth', 'stone'].map((k, i) => [k, i]));
const FALL = { salt: 'mud', peat: 'mud', blacksand: 'mud', basalt: 'rock', snow: 'turf', ice: 'rock', slate: 'masonry', bone: 'rock', thatch: 'wood', cloth: 'wood', stone: 'masonry' };
export const TEX = { tC: { value: null }, tN: { value: null }, tR: { value: null } };
// 前に読み込みの途中で落ちた端末は、軽い設定で始める（game.js の boot が印を付ける）
// 落ちにくい構えの段（頁が消えた数。index.html と game.js が数える）。一度落ちるごとに一段、落ちなくなる所まで軽くする。10分以上を三度もった時だけ、一段戻す
//  0 ふつう  1 質感の層 38→32、響きなし、細かさ .85 のまま  2 層 28、縁の標本 2、体の絵 1024²  3 層 24、細かさ .70、影の図 1024²、体の絵 512²
export const DAN = (() => { try { return Math.min(3, Math.max(+(localStorage.getItem('choso.fell5') ?? 0) || 0, +(/[?&]dan=(\d)/.exec(location.search)?.[1] ?? 0), /[?&]lite/.test(location.search) ? 2 : /[?&]save/.test(location.search) ? 1 : 0)); } catch { return 0; } })(); globalThis.CHOSO_DAN = DAN;
export const SAVE = DAN > 0, LITE = DAN > 1, MIN = DAN > 2, SMAP = MIN ? 1024 : 2048;
// 初めての回は、端末に残す係（sw.js）を通さない。頁は受け持たれていなくても、後から作る裏方は係に受け持たれ、取り寄せる物が全部そこで写され、記憶の山が 200MB 近く上がっていた。裏方の道に印を付け、係は印のある所からの頼みを素通しにする
export const FIRST = globalThis.SW0 === false ? '?hatsu' : '';
const TW = { pool: [], wait: new Map(), q: [], id: 0 };
const texCap = () => Math.min(LS.booted && !LS.fast && !LS.see || LITE ? 1 : 2, Math.max(1, (navigator.hardwareConcurrency ?? 4) - 1)); // 絵の変換の裏方の数
// pri は net.js の札。tag は質感の名（要らなくなった時に列から外すため）
// 着く所の敵（names：体の名）の絵を、ほかの敵より先に変える。変換は一枚ずつなので、前は、離れた所の敵の十数枚を待っていた
const rushed = u => { const m = TW.rush && /(?:chars\/(?:h\/)?|assets\/)([^/]+)_(?:color|orm|normal)\./.exec(u); return !!m && TW.rush.has(m[1]); };
export const texRush = names => { TW.rush = names; for (const j of TW.q) if (j.pri > .1 && rushed(j.jobs[0].src[0])) j.pri = .1; texNext(); };
function texJob(jobs, comp, size, pri = 1, tag = null) { if (pri > .1 && rushed(jobs[0].src[0])) pri = .1; if (tag && TW.keep?.has(tag)) pri = 0; /* 幕の間に要る質感は、いつ・どの急ぎで頼まれても 0（前から取り寄せ中だった部品は、形が届いた後に 1 で頼む。それが止められて、打ち切りまで待っていた） */ return new Promise((ok, ng) => { TW.q.push({ id: ++TW.id, jobs, comp, size, ok, ng, pri, tag }); while (TW.pool.length < texCap()) { const w = new Worker(new URL('./tex-worker.js' + FIRST, import.meta.url)); w.J = new Set(); w.onmessage = e => { const j = TW.wait.get(e.data.id); TW.wait.delete(e.data.id); w.J.delete(j); if (!w.J.size && TW.pool.length > texCap()) { w.terminate(); TW.pool.splice(TW.pool.indexOf(w), 1); } /* 始めた後は1本に戻す（1本で 80MB ほど持つ。手が空くまで待つと、続けて仕事がある間ずっと2本のまま） */ texNext(); e.data.err ? j.ng(Error(e.data.err)) : j.ok(e.data.res); /* 手が空いたら閉じる（変換器の置き場は、一度広げると縮まない）。次に要る時に作り直す */ clearTimeout(TW.idle); TW.idle = setTimeout(texClose, 3000); }; TW.pool.push(w); } texNext(); }); }
// 1本に3つまで渡しておく（取り寄せは並べて進み、変換は1つずつ）。幕の向こうで待っている間（NET.hold）は、急ぎの仕事（0）だけを渡す
// 渡し済みでも、幕で取り寄せを止められている仕事は、枠に数えない（数えると、枠が全部それで埋まり、急ぎの絵が一枚も渡らないまま打ち切りまで待つ。実際に起きた）
const live = w => { let n = 0; for (const j of w.J) if (!(globalThis.NET?.hold && j.pri >= 1)) n++; return n; };
function texNext() { for (; ;) { const w = TW.pool.slice(0, texCap()).reduce((a, b) => !a || live(b) < live(a) ? b : a, null), n = w ? live(w) : 0; if (!w || n >= (SAVE ? LITE ? 1 : 2 : LS.booted && !LS.fast ? 2 : 3)) return; let b = -1; TW.q.forEach((j, i) => { if (!(globalThis.NET?.hold && j.pri >= 1 || n && j.pri >= (LS.trav ? .55 : 2) /* 渡った後は、質感の本物を裏方一本に一つまで。次に渡る時、終わるのを待たせない */) && (b < 0 || j.pri < TW.q[b].pri)) b = i; }); if (b < 0) return; const j = TW.q.splice(b, 1)[0]; w.J.add(j); TW.wait.set(j.id, j); { const L = [...new Set(j.jobs.map(q => q.src[0]))]; Promise.all(L.map(u => globalThis.NET?.take?.(u))).then(B => w.postMessage({ id: j.id, jobs: j.jobs, comp: j.comp, size: j.size, pri: j.pri, by: B.some(Boolean) ? L.map((u, i) => [u, B[i]]) : null }, B.filter(Boolean))); } } }
// 列にいるだけで、もう要らない質感を外す。keep：残す名
export const texDrop = keep => { TW.keep = keep; const out = TW.q.filter(j => j.tag && !(j.tag in LAYERS) && !keep.has(j.tag)); TW.q = TW.q.filter(j => !out.includes(j)); for (const j of [...TW.q, ...TW.wait.values()]) if (keep.has(j.tag)) j.pri = 0; else if (j.tag in LAYERS) j.pri = 2; /* 土台の質感は捨てない（裏で全部読む物なので）。要る物だけ急ぎにする */ for (const j of out) j.ng(Object.assign(Error('いらない'), { drop: 1 })); };
// 渡る間だけ、裏の取り寄せを止める
export const netHold = (v, keep) => { globalThis.NET?.setHold?.(v, keep); if (!v) TW.keep = null; texNext(); };
// 題名の後の列：f を一つずつ。前の物が済み、絵の仕事が空になるのを待ち（遊んでいて空かない時は 12秒まで）、裏方を閉じて、1秒置いてから始める（ごみが集められる間）。鐘を渡っている間は始めない
let LINE = Promise.resolve(); const nap = ms => new Promise(r => setTimeout(r, ms)), quiet = async () => { for (let i = 0; i < 60; i++) { if (!TW.q.length && !TW.wait.size && !PUMP.length && !LS.fast && !globalThis.NET?.hold) break; await nap(200); } while (LS.fast || globalThis.NET?.hold) await nap(200); texClose(); await nap(1000); };
export const lineUp = (n, f) => LINE = LINE.then(quiet).then(f).catch(e => console.warn('題名の後の列', n, e?.message ?? e));
// 題名に着いたら、すぐ、間を空けずに：主人公の本物の絵と、写っている物の本物の質感（近い順）。この間だけ、変換の裏方を2本にする。並びの後の仕事（遠景など）は、これが済んでから
const see = async f => { LS.see = (LS.see ?? 0) + 1; texNext(); try { await Promise.all([f?.(), (async () => { for (let i = 0; i < 200; i++) { await nap(100); if (!LS.fast && ![...LS.half].some(k => layD(k) < SEEN)) break; } })()]); for (let i = 0; i < 80 && FIG.near; i++) await nap(100); } catch (e) { console.warn('写っている物の本物', e?.message ?? e); } finally { LS.see--; } };
/** 写っている物の本物の質感が、まだ届き切っていない */
export const texMada = () => !!LS.see || PUMP.length > 0;
export const lineNow = f => { LS.line = 1; return LINE = LINE.then(() => see(f)); };
// 鐘で渡った直後も同じ（列は待たない）
export const texSee = () => { if (LS.line) { LS.trav = 1; see(); } };
// 残りの質感を本物へ替える。替え終わるまで待つ
export const texGo = async () => { LS.go = 1; for (let i = 0; i < 300 && LS.half.size; i++) await nap(200); };
export const texClose = () => { if (!TW.q.length && !TW.wait.size) { TW.pool.forEach(w => w.terminate()); TW.pool = []; } };
const url = u => new URL(u, location.href).href;
export const canComp = r => (r._cmp ??= { v: !!(r.extensions.has('WEBGL_compressed_texture_astc') && r.extensions.has('WEBGL_compressed_texture_etc')) }).v;
// 土台の質感は最初に、走査した物の質感は必要になってから空きの層へ入れる。空きが無ければ、いちばん遠くで使う物から順に、土台の質感に平均の色を掛けた近い色へ落とす（形は消えない）
const LS = { cap: [38, 32, 28, 24][DAN], used: new Map(), lay: new Map(), T: null, busy: new Map(), far: new Map(), miss: new Set(), later: [], half: new Set(), gr: new Set(), lb: 0 };
// half：半分の写しで出している質感（いちばん細かい段には、写しを2倍に延ばした物が入っている。tex-worker.js の nobasu）。どの層のどの段にも必ず中身が在るので、本物が届いた質感から一枚ずつ、その場で細かくなる
const NEARL = 12, SEEN = 45, layD = k => LS.gr.has(k) ? 0 : LS.far.get(k) ?? (k in LAYERS ? 20 : 1e9) /* 表に無い土台は、近くに在るとみなす */;
// ground：足もとの地面の質感の名
export const layerFar = (m, ground) => { LS.far = m; if (ground) LS.gr = ground; };   // 走査の質感 → いちばん近い使い手までの距離。world.js が 0.3 秒ごとに渡す
export const layerMiss = k => LS.miss.has(k);
export const layerStat = () => ({ 足もと: [...LS.half].filter(k => layD(k) < NEARL).join(),  半分の絵: LS.later.length + (LS.lb ? 1 : 0), 枠: LS.cap, 使用: LS.used.size, 走査: [...LS.used.keys()].filter(k => !(k in LAYERS)).length, 近い色: [...LS.miss] });
export const layerOf = k => LS.lay.get(k) ?? LS.lay.set(k, { value: LAYERS[k] ?? 0 }).get(k);
// 読み込みの幕の間は、画像の変換を4本で進める
export const texFast = v => { LS.fast = v; if (v) texNext(); };
export const baseReady = () => Promise.all(Object.keys(LAYERS).map(k => layerNeed(k, 2)));
export const layerTouch = k => { const u = LS.used.get(k); if (u) u.t = performance.now(); };
export function loadLayers(r) {
  const gl = r.getContext(), comp = canComp(r), n = LS.cap, S = 1024, F = comp ? { c: THREE.RGBA_ASTC_4x4_Format, n: THREE.RG11_EAC_Format, r: THREE.R11_EAC_Format } : { c: THREE.RGBAFormat, n: THREE.RGFormat, r: THREE.RedFormat }, T = LS.T = {};
  for (const k of 'cnr') { const M = []; for (let w = S; w >= 1; w >>= 1) M.push({ data: null, width: w, height: w }); const t = T[k] = comp ? new THREE.CompressedArrayTexture(M, S, S, n, F[k], THREE.UnsignedByteType) : new THREE.DataArrayTexture(null, S, S, n); if (!comp) { t.format = F[k]; t.type = THREE.UnsignedByteType; t.generateMipmaps = true; t.mipmapsAutoUpdate = false; } t.source.dataReady = false; t.colorSpace = k === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = k === 'c' ? 8 : k === 'n' ? 2 : 1; /* 斜めの面の補正は、目に付く色だけ 8倍。凹凸と粗さは下げても見分けがつかず、地面と石の式が軽くなる（docs/88 §5） */ t.needsUpdate = true; r.initTexture(t); }
  TEX.tC.value = T.c; TEX.tN.value = T.n; TEX.tR.value = T.r; LS.r = r; LS.comp = comp; LS.I = { c: gl.getExtension('WEBGL_compressed_texture_astc')?.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR, n: 0x9272, r: 0x9270 };
  // 最初の島で見える物だけを待ち、残りの土台は裏で読む（ほかの地方へ行くときは baseReady が待つ）
  texReady.push(Promise.all(['mud', 'turf', 'rock', 'cobble', 'masonry', 'wood', 'bark', 'iron', 'blacksand', 'salt'].map(k => layerNeed(k, 0))).then(() => {
    // まだ届かない土台には、似た質感を仮に入れておく（遠くの地方が黒く抜けないように）
    // 取り寄せ中の物にも入れる（中身の無い ASTC の段は桃色に写る）。列の先頭へ入れて、後から届く本物が上書きする
    if (PUMP[0]?.res) PUMP[0].i = PUMP[0].m = PUMP[0].rows = 0; for (const k in LAYERS) if (!LS.used.get(k)?.ok) { const f = LS.used.get(FALL[k]), s = [f, LS.used.get('mud'), ...LS.used.values()].find(u => u?.res); if (s) PUMP.unshift({ l: LAYERS[k], res: s.res, i: 0, m: 0, ok() { } }); } texPump(1e12); for (const u of LS.used.values()) delete u.res; LS.booted = 1; }));
}
// 転送は1コマに1枚の縮小段までに分ける（texPump が毎コマ呼ばれる）
const PUMP = [];
export function texPump(budget = 700e3) { if (!PUMP.length) return; if (LS.see) budget = Math.max(budget, 1.6e6); else if (LS.booted && budget === 700e3) budget = 350e3; const r = LS.r, gl = r.getContext(); r.state.activeTexture(gl.TEXTURE0); r.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); r.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); r.state.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  while (PUMP.length && budget > 0) { if (PUMP[0].N) { if (LS.booted && !LS.see && budget > 175e3) budget = 175e3; /* 敵の本物の絵は、地面の絵の半分ずつ */ budget = figOku(gl, r, PUMP[0], budget); continue; } const p = PUMP[0], { kind, L, w: W0 } = p.res[p.i], o = W0 === 512 ? 1 : 0, w = 1024 >> p.m + o, d = L[p.m], h = p.rows ?? 0; r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(LS.T[kind]).__webglTexture); let H = w; if (d.length > 400e3) H = w >> 2; const part = H === w ? d : d.subarray(d.length * h / w, d.length * (h + H) / w);
    LS.comp ? gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, p.m + o, 0, h, p.l, w, H, 1, LS.I[kind], part) : gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, p.m + o, 0, h, p.l, w, H, 1, kind === 'c' ? gl.RGBA : kind === 'n' ? gl.RG : gl.RED, gl.UNSIGNED_BYTE, part); budget -= part.length; if (h + H < w) { p.rows = h + H; continue; } p.rows = 0; if (++p.m >= L.length) { p.m = 0; if (++p.i >= p.res.length) { PUMP.shift(); if (LS.booted) for (const q of p.res) q.L.forEach(letGo); p.ok(); } } } r.state.unbindTexture(); }
// 幕の間（始める前・地図で渡る間）は、半分の大きさの写し（tex/h、tools/half_tex.py）で出し、幕が上がってから一枚ずつ本物に替える
/** 煙と炎の動く絵（1024²、4成分）を、EAC RG11 の2枚ずつの層にして渡す */
export async function fxSheets(names) {
  const comp = canComp(RR), R = await Promise.all(names.map(n => { const src = [url(`assets/fx/${n}.webp`)]; return texJob([{ kind: 'n', src, a: 3, b: 0 }, { kind: 'n', src, a: 1, b: 2 }], comp, 0, 1); })), P = R.flat(), w = P[0].w, h = P[0].h, cat = i => { const l = P[0].L[i].length, d = new Uint8Array(l * P.length); P.forEach((p, k) => d.set(p.L[i], l * k)); return d; };
  const t = comp ? new THREE.CompressedArrayTexture(P[0].L.map((_, i) => ({ data: cat(i), width: Math.max(1, w >> i), height: Math.max(1, h >> i) })), w, h, P.length, THREE.RG11_EAC_Format, THREE.UnsignedByteType) : new THREE.DataArrayTexture(cat(0), w, h, P.length);
  if (!comp) { t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.generateMipmaps = true; } t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.onUpdate = () => { t.onUpdate = null; if (comp) for (const m of t.mipmaps) m.data = null; else t.image = { width: w, height: h, depth: P.length, data: null }; t.source.dataReady = false; }; t.needsUpdate = true; return t;
}
// 石積みの層は一枚のまま、中身を今いる土地の絵へ入れ替える（実写の五種。docs/81 §14）。質感の枠も、描く時の式も増えない。[絵の名, 縮尺の掛け]。土地の番号 0 塩 1 葦 2 都 3 黒 4 裂け 5 霜 6 島
export const ISHI = [['ishi_kiri', 1], ['ishi_no', 1.25], ['masonry', 1.25], ['ishi_kuro', 1.3], ['ishi_kuro', 1.3], ['ishi_ita', 1.1], ['masonry', 1.25]]; const IS = globalThis.ISHI9 = { k: 'masonry', q: 1.25, q9: 'masonry' /* いま層に入っている絵 */ };
/* mada：石積みが目の前に写っている間は真。絵は先に読んでおき、写っていない時に入れ替える（docs/81 §16） */ export function ishiKaeru(r, mada = () => false) { const [k, q] = ISHI[r]; if (k === IS.k) return; const m = 'masonry', u = LS.used.get(m), mae = IS.k; IS.k = k; if (!u?.ok) return void (IS.q = q); layerJob(m, false, .6).then(async res => { while (IS.k === k && mada()) await nap(150); if (IS.k === k) PUMP.push({ l: u.l, res, i: 0, m: 0, ok: () => { IS.q = q; IS.q9 = k; } }); }).catch(e => { console.warn('石積みの絵', k, e.message); if (IS.k === k) IS.k = mae; }); }
const layerJob = (q, half, pri, tag) => { if (q === 'masonry') q = IS.k; const f = s => url(q.startsWith('tk_') ? `assets/tenkuu/tex/${q.slice(3)}_${s}.webp` : `assets/tex/${half ? 'h/' : ''}${q}_${s}.webp`); return texJob([{ kind: 'c', src: [f('c')], up: half ? 1 : 0 }, { kind: 'n', src: [f('n')], a: 0, b: 1, up: half ? 1 : 0 }, { kind: 'r', src: [f('n')], a: 2, up: half ? 1 : 0 }], LS.comp, half ? 512 : 1024, pri, tag); };
export function texLater() {
  { const v = G.uHf.value; v[0] = v[1] = 0; for (const k of LS.half) { const l = LS.used.get(k)?.l; if (l >= 0) v[l >> 5] |= 1 << (l & 31); } }
  if (LS.fast || !LS.booted) return; const now = performance.now(); 
  // 仮の色で出している土台のうち、写る所の物を先に読む
  if (!(now - LS.tg < 500)) { LS.tg = now; for (const k in LAYERS) if (!LS.used.has(k) && layD(k) < SEEN) layerNeed(k, .6).catch(() => { }); }
  while (LS.later.length && LS.lb < (LS.see ? LS.trav ? 2 : 4 : 1)) { LS.later.sort((a, b) => layD(b) - layD(a)); const k = LS.later.at(-1), D = layD(k); if (D >= SEEN && !LS.go) return; LS.later.pop(); whole(k, D < NEARL ? LS.trav ? .55 : .45 : /* 渡った後は、敵の体（.5）が先 */ D < SEEN ? .7 : 2); }
}
// 質感 k の本物を読んで、入れ替える
function whole(k, pri) {
  const u = LS.used.get(k); if (!u || !LS.half.has(k)) return; LS.lb++; const i9 = IS.k;
  layerJob(k, false, pri).then(res => new Promise(ok => { if (LS.used.get(k) !== u) return ok(); if (k === 'masonry' && IS.k !== i9) { LS.half.delete(k); return ok(); } PUMP.push({ l: u.l, res, i: 0, m: 0, ok: () => { LS.half.delete(k); ok(); } }); })).catch(e => { console.warn('本物の質感を後で読み直す', k, e.message); setTimeout(() => LS.later.push(k), 8000); }).finally(() => { LS.lb--; });
}
// 始める前の、仕上げの間（質感の裏方は、写しを変え終えて手が空いている）に、足もとと周り 12m の本物を先に始めておく。題名を待たせない
export function texEarly() { const L = LS.later.filter(k => layD(k) < NEARL).sort((a, b) => layD(a) - layD(b)); LS.later = LS.later.filter(k => !L.includes(k)); for (const k of L) whole(k, .9); }
export function layerNeed(k, pri = 1) {
  if (LS.used.has(k)) { layerTouch(k); return LS.used.get(k).p; } let l = LAYERS[k]; if (l === undefined) { const busy = new Set([...LS.used.values()].map(u => u.l)); for (let i = Object.keys(LAYERS).length; i < LS.cap && l === undefined; i++) if (!busy.has(i)) l = i; if (l === undefined) { const D = n => LS.far.get(n) ?? 1e9, old = [...LS.used].filter(([n, u]) => !(n in LAYERS) && u.ok).sort((a, b) => D(b[0]) - D(a[0]) || a[1].t - b[1].t)[0]; if (!old || D(old[0]) < D(k) + 30) { LS.miss.add(k); return Promise.resolve(); } LS.used.delete(old[0]); LS.half.delete(old[0]); LS.miss.add(old[0]); layerOf(old[0]).value = LAYERS.rock; l = old[1].l; } } LS.miss.delete(k);
  const u = { l, t: performance.now() }; LS.used.set(k, u); u.p = (async () => { for (const q of [k, FALL[k], 'rock']) { if (!q) continue; const half = (!LS.booted || LS.fast) && !q.startsWith('tk_'); try { const res = await layerJob(q, half, pri, k).catch(e => { if (!half || e.drop) throw e; return layerJob(q, false, pri, k); }); if (half && q === k) { LS.later.push(k); LS.half.add(k); } if (!LS.booted && k in LAYERS) u.res = res; await new Promise(ok => { PUMP.push({ l, res, i: 0, m: 0, ok }); if (!LS.booted) texPump(1e9); }); layerOf(k).value = l; u.ok = q === k ? 1 : 2; return; } catch (e) { if (e.drop) { LS.used.delete(k); throw e; } console.warn('質感なし', q, e.message); } } })(); return u.p;
}
// 圧縮の形で受け取れる端末か（描画器ができた後に聞く）
export const compOK = () => !!RR && canComp(RR);
// 1枚ずつの画像（人物など、配列に入れない物）を圧縮して読む。kind: c 色 / n 法線（xyだけ。three が z を起こす）/ orm → [遮蔽と粗さ, 金属]
let RR = null;
// o.keep：材質の map でなく uniform で使う絵。使われていないと見なして降ろさない
// 人・敵・持ち物の絵は、まず 512² の写し（chars/h/、tools/half_chars.py）で出し、列が空いたら近い体から一枚ずつ本物へ替える（figFull）。変換の時間は 1/16
const halfOf = u => /assets\/chars\/[^/]+_(?:color|orm|normal)\.webp$/.test(u) ? u.replace('assets/chars/', 'assets/chars/h/') : /assets\/foeprops_(?:color|orm|normal)\.webp$/.test(u) ? u.replace('assets/', 'assets/chars/h/') : null;
export async function loadTex(u, kind = 'c', o = {}) {
  const h = !o.keep && kind !== 'orm' && halfOf(u); if (h) try { const t = await loadTex1(h, kind, o), e = FIG.on.get(t); if (e) { e.half = e.job; e.full = { ...e.job, src: [url(u)] }; } return t; } catch { /* 写しの無い絵は、元を読む */ }
  return loadTex1(u, kind, o);
}
async function loadTex1(u, kind, o) {
  const comp = canComp(RR), src = [url(u)], J = kind === 'l' ? [{ kind: 'c', src, lin: 1 }] : kind === 'n' ? [{ kind: 'n', src, a: 0, b: 1 }] : kind === 'orm' ? [{ kind: 'n', src, a: 0, b: 1 }, { kind: 'c', src, gray: 2 }] : [{ kind: 'c', src }], R = await texJob(J, comp, MIN ? 512 : LITE && !/chars\/h\//.test(u) ? 1024 : 0, o.pri ?? (/chars\/|foeprops|arsenal\//.test(u) ? .5 : 1)); /* 敵の体は、景色の細部より先（主が20秒遅れて出ていた） */
  const T = R.map(t0 => { const k = t0.kind; let w = t0.w, h = t0.h; const M = t0.L.map(d => { const m = { data: d, width: w, height: h }; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); return m; }), t = comp ? new THREE.CompressedTexture(M, t0.w, t0.h, k === 'n' ? THREE.RG11_EAC_Format : THREE.RGBA_ASTC_4x4_Format) : new THREE.DataTexture(M[0].data, t0.w, t0.h, k === 'n' ? THREE.RGFormat : THREE.RGBAFormat); if (!comp) { t.mipmaps = M; t.unpackAlignment = 1; } t.colorSpace = kind === 'c' ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 4; t.flipY = false; t.needsUpdate = true; RR.initTexture(t); if (o.keep) { for (const m of M) { letGo(m.data); m.data = null; } if (!comp) t.image = { data: null, width: t0.w, height: t0.h }; t.source.dataReady = false; } else figPut(t, M, J[0], comp); return t; }); return kind === 'orm' ? T : T[0];
}
// 人・獣・武具の絵の出し入れ：場面のどこからも使われなくなった絵は GPU から降ろし、128² の小さい絵だけ残す。次に使われたら読み直す（保存した圧縮済みの絵から）。
// 使っているかは、場面にある物の材質を見て決める。だから、同じ絵を分け合う体や武具は、誰か一人でも居る間は降りない。敵の種類が増えても、歩いた分だけ増え続けることがない
const FIG = { on: new Map(), at: 0, fresh: [], MAX: 72e6 }, FMAP = ['map', 'normalMap', 'roughnessMap', 'emissiveMap'];
const figSet = (t, M) => { t.dispose(); t.mipmaps = M.map(m => ({ ...m })); t.image = t.isCompressedTexture ? { width: M[0].width, height: M[0].height } : { data: M[0].data, width: M[0].width, height: M[0].height }; t.source.dataReady = true; t.needsUpdate = true; };
function figPut(t, M, job, comp) { let e = FIG.on.get(t); if (!e) FIG.on.set(t, e = { t, job, comp, small: M.filter(m => m.width <= 128 && m.height <= 128).map(m => ({ ...m })), bytes: M.reduce((a, m) => a + m.data.byteLength, 0) }); e.out = e.busy = 0; e.seen = performance.now(); for (const m of t.mipmaps) { if (m.width > 128 || m.height > 128) letGo(m.data); m.data = null; } if (!t.isCompressedTexture) t.image = { data: null, width: M[0].width, height: M[0].height }; t.source.dataReady = false; }
const figMips = q => { let w = q.w, h = q.h; return q.L.map(d => { const m = { data: d, width: w, height: h }; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); return m; }); };
/** 本物の一枚（2048² で 5.6MB）を、一コマで送らない：別の置き場へ行ごとに分けて送り、揃ってから取り替える。揃うまでは写しのまま。戻りが偽なら、その間に降ろされた */
async function figKae(e, M) { const t = e.t, N = t.clone(); N.source = new THREE.TextureSource(e.comp ? { width: M[0].width, height: M[0].height } : { data: null, width: M[0].width, height: M[0].height }); N.mipmaps = M.map(m => ({ ...m })); N.source.dataReady = false; N.needsUpdate = true; RR.initTexture(N); await new Promise(ok => PUMP.push({ N, M, F: !e.comp ? t.format === THREE.RGFormat ? 0x8227 : 0x1908 : t.format === THREE.RG11_EAC_Format ? 0x9272 : t.colorSpace === THREE.SRGBColorSpace ? 0x93D0 : 0x93B0, comp: e.comp, m: 0, h: 0, ok })); if (e.out) { N.dispose(); for (const m of M) letGo(m.data); return 0; } t.dispose(); t.source = N.source; t.mipmaps = N.mipmaps; t.version++; RR.initTexture(t); /* 同じ置き場を指すだけで、送り直さない */ N.dispose(); figPut(t, M); return 1; }
function figOku(gl, r, p, budget) { const { width: w, height: h, data: d } = p.M[p.m], n = d.length > 400e3 ? Math.max(4, Math.min(h, Math.ceil(h * 131072 / d.length / 4) * 4)) : h, y = p.h, k = Math.min(n, h - y), part = k === h ? d : d.subarray(d.length * y / h, d.length * (y + k) / h); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(p.N).__webglTexture); p.comp ? gl.compressedTexSubImage2D(gl.TEXTURE_2D, p.m, 0, y, w, k, p.F, part) : gl.texSubImage2D(gl.TEXTURE_2D, p.m, 0, y, w, k, p.F, gl.UNSIGNED_BYTE, part); p.h += k; if (p.h >= h) { p.h = 0; if (++p.m >= p.M.length) { PUMP.shift(); p.ok(); } } return budget - part.length; }
// 半分の大きさで出した絵を、本物へ替える（同じ絵を使う材質は、そのまま）
export const texFull = (t, u) => { const e = FIG.on.get(t), src = [url(u)]; if (!e || e.job.src[0] === src[0]) return Promise.resolve(); e.job = { ...e.job, src }; return e.out ? Promise.resolve() : figLoad(e); };
function figLoad(e) { return e.p ??= texJob([e.job], e.comp, MIN ? 512 : LITE && !/chars\/h\//.test(e.job.src[0]) ? 1024 : 0, .5).then(([q]) => { if (e.sute) return; const M = figMips(q); figSet(e.t, M); RR.initTexture(e.t); figPut(e.t, M); }).catch(x => { console.warn('絵を読み直せない', x.message); e.seen = performance.now(); }).finally(() => { e.p = null; }); }
// 本物への差し替え：一度に一枚。狙った相手と 10m 以内が先、次に近い順。25m より遠い体は写しのまま。幕の間と、写しがまだ並んでいる間は始めない
const figNext = () => { FIG.near = 0; for (const e of FIG.on.values()) if (e.full && e.job !== e.full && !e.out && e.d < 25) FIG.near = 1; if ((FIG.fb ?? 0) >= (LS.see ? 2 : 1) || LS.fast || globalThis.NET?.hold || TW.q.some(j => j.pri < .55)) return; let b = null; const k = e => e.d + (e.d < 10 ? 0 : 100); for (const e of FIG.on.values()) if (e.full && e.job !== e.full && !e.out && !e.p && !e.fl && !(e.ng > performance.now()) && e.d < 25 && (!b || k(e) < k(b))) b = e; if (!b) return; FIG.fb = (FIG.fb ?? 0) + 1; b.fl = 1;
  texJob([b.full], b.comp, MIN ? 512 : LITE ? 1024 : 0, b.d < 10 ? .6 : .8).then(async ([q]) => { if (b.out) return; const M = figMips(q), n = M.reduce((a, m) => a + m.data.byteLength, 0); if (await figKae(b, M)) { b.job = b.full; b.bytes = n; } }).catch(x => { console.warn('本物の絵を後で読み直す', x.message); b.ng = performance.now() + 8000; }).finally(() => { FIG.fb--; b.fl = 0; figNext(); /* 続けて次の一枚へ */ }); if (LS.see) figNext(); };
// o の中で使う絵を「使っている」と記し、降ろしてあった物は読み直す。読み直しの約束を返す
function figUse(o, now, c, aim) { const L = []; o.traverse(m => { if (!m.isMesh) return; const w = m.matrixWorld.elements, d = !c ? 1e9 : aim ? 0 : Math.hypot(w[12] - c.x, w[13] - c.y, w[14] - c.z); for (const a of Array.isArray(m.material) ? m.material : [m.material]) if (a?.isMeshStandardMaterial) for (const k of FMAP) { const e = a[k] && FIG.on.get(a[k]); if (!e) continue; e.seen = now; if (!(e.d < d)) e.d = d; if (e.out && !L.includes(e)) L.push(e); } }); return L.map(figLoad); }
function figTick(scene, c, aim) {
  if (!FIG.hook) { FIG.hook = 1; scene.addEventListener('childadded', q => FIG.fresh.push(q.child)); } const now = performance.now(); if (FIG.fresh.length) for (const o of FIG.fresh.splice(0)) figUse(o, now);
  if (now - FIG.at < 700) return; FIG.at = now; for (const e of FIG.on.values()) e.d = 1e9; for (const o of scene.children) figUse(o, now, c, o === aim); figNext(); let n = 0, old = null; for (const e of FIG.on.values()) { if (e.out) continue; n += e.bytes; if (!e.p && now - e.seen > 6000 && (!old || e.seen < old.seen)) old = e; }
  if (old && (n > FIG.MAX || now - old.seen > 45000)) { old.out = 1; if (old.half) old.job = old.half; /* 次に会う時は、また写しから */ figSet(old.t, old.small); }
}
/** もう使わない体の絵を手放す（tebanashi.js）。読み直しや本物への取り替えの途中でも、戻って来ない */
export const figSute = t => { const e = FIG.on.get(t); if (e) { e.out = e.sute = 1; FIG.on.delete(t); } t.dispose(); };
export const figStat = () => { let n = 0, b = 0; for (const e of FIG.on.values()) if (!e.out) { n++; b += e.bytes; } return { 全: FIG.on.size, 載せている: n, MB: Math.round(b / 1e5) / 10 }; };
export function triMat(name, scale, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: o.metal ?? 0 }), u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, tint: { value: new THREE.Color(...(o.tint ?? [1, 1, 1])) }, lay: layerOf(name in LAYERS ? name : 'rock'), scl: { value: scale }, bmp: { value: o.bump ?? 1 }, soil: { value: o.metal ? 0 : 1 } };
  m.world = 1; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 nao; uniform float scl; varying vec3 vOP,vON; varying float vAO; varying mat3 vNM;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(nao.xyz);')
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n mat4 iM=mat4(1.);\n#ifdef USE_INSTANCING\n iM=instanceMatrix;\n#endif\n float sc=length(iM[0].xyz); vOP=position*sc*scl; vON=normalize(nao.xyz); vAO=max(nao.w,0.); vNM=mat3(modelViewMatrix)*mat3(iM)/sc;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform highp sampler2DArray tC,tN,tR; uniform vec3 tint; uniform float lay,bmp,soil; varying vec3 vOP,vON; varying float vAO; varying mat3 vNM; float gR,gSn;`)
      .replace('#include <map_fragment>', `vec3 oN=normalize(vON+1e-5); vec3 bw=pow(abs(oN),vec3(5.)); bw/=bw.x+bw.y+bw.z; vec2 ux=vec2(vOP.z*sign(oN.x)*-1.,vOP.y), uy=vec2(vOP.x,-vOP.z), uz=vec2(vOP.x*sign(oN.z),vOP.y); ${o.grain === 'z' ? 'ux=ux.yx; uy=uy.yx;' : ''}
        diffuseColor.rgb*=(texture(tC,vec3(ux,lay)).rgb*bw.x+texture(tC,vec3(uy,lay)).rgb*bw.y+texture(tC,vec3(uz,lay)).rgb*bw.z)*tint; float up=(vec4(normalize(vNM*oN),0.)*viewMatrix).y, wy=wetLine(vFogW.y); float wt=smoothstep(wy+1.1,wy+.1,vFogW.y+oN.y*.3); diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt);
        float st=vn(vFogW.xz*.9+vFogW.y*.7)*.6+vn(vFogW.zy*2.3)*.4; diffuseColor.rgb*=mix(1.,.72+.5*st,soil*.7); gSn=soil*smoothstep(-1180.,-1420.,vFogW.z)*smoothstep(.42,.80,up+st*.35-.1)*(1.-wt); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.56,.61)*mix(.58,.90,st),gSn);`)
      .replace('#include <roughnessmap_fragment>', `vec2 nx=texture(tN,vec3(ux,lay)).rg,ny=texture(tN,vec3(uy,lay)).rg,nz=texture(tN,vec3(uz,lay)).rg; gR=texture(tR,vec3(bw.x>bw.y?(bw.x>bw.z?ux:uz):(bw.y>bw.z?uy:uz),lay)).r; float roughnessFactor=clamp(mix(gR*mix(1.,.55,wt),.9,gSn),.05,1.);`)
      .replace('#include <normal_fragment_maps>', `vec2 a=nx*2.-1.,b=ny*2.-1.,c=nz*2.-1.; vec3 dn=vec3(0.,a.y,-a.x*sign(oN.x))*bw.x+vec3(b.x,0.,-b.y)*bw.y+vec3(c.x*sign(oN.z),c.y,0.)*bw.z; normal=normalize(vNM*(oN+dn*bmp*(1.-gSn*.8)));`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=aoMulti(vAO*mix(vAO,1.,.45),diffuseColor.rgb); reflectedLight.indirectSpecular*=vAO*vAO; reflectedLight.directDiffuse*=mix(.72,1.,vAO);`);
  }; m.customProgramCacheKey = () => 'tri' + (o.grain || ''); return m;
}
// 自前の UV を持つ形（実物の走査）。色・法線xy・粗さ＋（覆い または 遮蔽）を同じ配列から読む。cut は葉や布の抜き、leaf は葉の透け
export function uvMat(d) {
  const cut = d.cut ? 1 : 0, m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: d.metal ?? 0, side: cut || d.two ? THREE.DoubleSide : THREE.FrontSide }); m.alphaToCoverage = !!cut; m.forceSinglePass = true;
  const u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, tint: { value: new THREE.Color(...(d.tint ?? [1, 1, 1])) }, lay: layerOf(d.uvtex), dl: { value: LAYERS[d.detail] ?? LAYERS.rock }, ds: { value: d.detailScale ?? .7 }, bmp: { value: d.bump ?? 1 }, soil: { value: d.soil ?? (cut ? .4 : 1) }, leaf: { value: d.leaf ?? 0 } };
  m.world = 1; m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 nao; attribute vec2 uvs; varying vec2 vU; varying float vAO; varying vec3 vUp;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(nao.xyz); vU=uvs*8.; vAO=max(nao.w,0.);').replace('#include <begin_vertex>', '#include <begin_vertex>\n vUp=inverseTransformDirection(normalize(transformedNormal),viewMatrix);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tC,tN,tR; uniform vec3 tint; uniform float lay,bmp,soil,leaf,dl,ds; varying vec2 vU; varying float vAO; varying vec3 vUp; float gSn,gO; vec3 gDn;')
      .replace('#include <map_fragment>', `vec3 tu=vec3(vU,lay); vec2 rg=texture(tR,tu).rg; gO=1.;${cut ? ' float ca=texture(tC,tu).a; float al=clamp((ca-.5)/max(fwidth(ca),.02)+.5,0.,1.); if(uTa<0.?al<.04:al<=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uTa,vec2(.06711056,.00583715))))) discard; diffuseColor.a=al;' : ''}
        vec3 up3=normalize(vUp)*(gl_FrontFacing?1.:-1.); diffuseColor.rgb*=texture(tC,tu).rgb*tint;
        // 近くだけ、細かい目を足す（走査の画像だけでは目の前で眠くなる）
        gDn=vec3(0.); float dw=1.-smoothstep(5.,16.,distance(vFogW,cameraPosition)); { vec3 a3=abs(up3), gx=dFdx(vFogW)*ds, gy=dFdy(vFogW)*ds; int ax=a3.y>max(a3.x,a3.z)?1:a3.x>a3.z?0:2; vec2 q=ax==1?vFogW.xz:ax==0?vFogW.zy:vFogW.xy, dx=ax==1?gx.xz:ax==0?gx.zy:gx.xy, dy=ax==1?gy.xz:ax==0?gy.zy:gy.xy; if(dw>.01){ q*=ds; vec3 l=vec3(.3,.6,.1); float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l)/max(dot(textureLod(tC,vec3(q,dl),8.).rgb,l),.01); diffuseColor.rgb*=mix(1.,clamp(v,.82,1.2),dw*.4); vec2 dn=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*.55*soil; gDn=ax==1?vec3(dn.x,0.,dn.y):ax==0?vec3(0.,dn.y,dn.x):vec3(dn.x,dn.y,0.); } }
        float wy=wetLine(vFogW.y), wt=smoothstep(wy+1.1,wy+.1,vFogW.y+up3.y*.3)*(1.-leaf*.7); diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt);
        float st=vn(vFogW.xz*.9+vFogW.y*.7)*.6+vn(vFogW.zy*2.3)*.4; diffuseColor.rgb*=mix(1.,.80+.36*st,soil*.6); gSn=soil*smoothstep(-1180.,-1420.,vFogW.z)*smoothstep(.42,.80,up3.y+st*.35-.1)*(1.-wt); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.56,.61)*mix(.58,.90,st),gSn); { vec2 mg=migiwa(vFogW,up3,wy,length(fwidth(vFogW))*.5); if(mg.x>.01) mg.x*=.22+.78*sunVis(vFogW,up3); diffuseColor.rgb*=1.-.45*mg.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.59),mg.x*.70); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(rg.r*mix(1.,.55,wt),.9,gSn),.05,1.);')
      .replace('#include <normal_fragment_maps>', `vec2 nm=(texture(tN,tu).rg*2.-1.)*bmp*(1.-gSn*.7); { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU),s1=dFdy(vU); vec3 a=cross(q1,normal),b=cross(normal,q0),T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y; float dt=max(dot(T,T),dot(B,B)), k=dt==0.?0.:inversesqrt(dt)*(gl_FrontFacing?1.:-1.); normal=normalize(normal*sqrt(max(.05,1.-dot(nm,nm)))+T*k*nm.x+B*k*nm.y+mat3(viewMatrix)*gDn); }`)
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=aoMulti(vAO*mix(vAO,1.,.45)*gO,diffuseColor.rgb); reflectedLight.indirectSpecular*=vAO*gO; if(leaf>0.){ vec3 vd=normalize(vFogW-cameraPosition); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.6,1.5,.9)*leaf*(max(0.,-dot(normal,normalize((viewMatrix*vec4(SUN,0.)).xyz)))*.7+pow(max(dot(vd,SUN),0.),5.)*.6)*sunVis(vFogW,vec3(0.)); }`); };
  m.customProgramCacheKey = () => 'uv' + cut;
  if (cut) { const patch = q => { q.onBeforeCompile = s => { s.uniforms.tR = TEX.tC; s.uniforms.lay = u.lay; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvs; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vU=uvs*8.;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tR; uniform float lay; varying vec2 vU;').replace('#include <map_fragment>', '#include <map_fragment>\n if(texture(tR,vec3(vU,lay)).a<.5) discard;'); }; q.customProgramCacheKey = () => 'cutd'; return q; }; m.userData.depth = patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })); m.userData.mid = patch(new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false })); }
  return m;
}
// ---- 部品の材質は1つにまとめる。どの質感・色・大きさかは頂点の番号 mi で表を引く（1部品＝命令1回。質感の数だけ描き直さない）
const SOIL = [['mud', .5, [.86, .83, .78]], ['peat', .45, [.62, .60, .46]], ['mud', .5, [.80, .74, .62]], ['blacksand', .5, [.85, .82, .84]], ['mud', .5, [.60, .72, .68]], ['snow', .35, [.72, .76, .82]], ['mud', .5, [.86, .80, .68]]], TUFT = [[.62, .46, .26], [.44, .50, .16], [.52, .52, .20], [.3, .3, .3], [.3, .42, .3], [.62, .60, .52], [.62, .58, .24]], CHIP = [[1, .95, .88], [.7, .72, .62], [.95, .92, .84], [.36, .34, .36], [.7, .85, .82], [.8, .84, .9], [.9, .86, .78]];
const OLD = { ...Object.fromEntries(SOIL.flatMap(([tex, scale, tint], r) => [['_soil' + r, { tex, scale, tint, bump: 1, ...(r === 5 ? { soil: 0 } : {}) }], ['_tuft' + r, { tex: 'thatch', scale: .8, tint: TUFT[r], bump: .2, soil: 0 }], ['_chip' + r, { tex: 'stone', scale: 1.2, tint: CHIP[r], bump: .6 }]])), _cliff: { tex: 'rock', scale: .2, bump: 1.3, tint: [1.02, .97, .90] }, _masonry: { tex: 'masonry', scale: .34, bump: 1.15 }, _rock: { tex: 'rock', scale: .26, bump: 1.2, tint: [.92, .9, .86] }, _wood: { tex: 'wood', scale: .55, bump: .9, grain: 'z' }, _metal: { tex: 'iron', scale: 1.1, metal: .75, bump: .5 } };
const MID = new Map(), NM = 144, T0 = [], T1 = [], T2 = []; for (let i = 0; i < NM; i++) { T0.push(new THREE.Vector4(0, .4, 1, 0)); T1.push(new THREE.Vector4(1, 1, 1, 0)); T2.push(new THREE.Vector4(2, 1, 1, 0)); }
// 材質の枠を超えたら、部品を消さずに、名の頭か種類の近い材質で代える（枠を広げるまでの備え）
const KIN = [/timber|wood|plank|bark|log|hull|mast/, /stone|rock|masonry|v_|slate|basalt|cobble|scan|_cliff|brick/, /iron|bronze|brass|steel|metal|nail/, /cloth|linen|burlap|dyed|leather|sail|canvas/, /thatch|reed|weed|rope|straw/, /salt|snow|ice|bone|wax|shell/], ALIAS = new Map();
export function matId(n) { let i = MID.get(n) ?? ALIAS.get(n); if (i !== undefined) return i; if (MID.size < NM) { MID.set(n, i = MID.size); return i; } const f = KIN.find(k => k.test(n)); let best = 0; for (const [m, j] of MID) { let c = 0; while (c < n.length && m[c] === n[c]) c++; const s = c * (c > 3 ? 2 : 0) + (f?.test(m) ? 5 : 0); if (s > best) { best = s; i = j; } } ALIAS.set(n, i ??= 0); console.warn('部品の材質が枠を超えた。似た材質で代える', n); return i; }
// 表を作り直す。走査の質感は、入る層が後から決まる・入れ替わるので毎コマ合わせる
const TT = new Float32Array(NM * 12), TTx = { value: null }; let TTn = 0; /* 表の絵：横は材質の番号、縦は T0・T1・T2 */
const ttPut = () => { let k = 0, d = TTn === 0; for (let i = 0; i < NM; i++) if (T2[i].w > .05 && T2[i].w < .2) T0[i].y = .34 * IS.q; for (const L of [T0, T1, T2]) for (const v of L) { if (TT[k] !== Math.fround(v.x) || TT[k + 1] !== Math.fround(v.y) || TT[k + 2] !== Math.fround(v.z) || TT[k + 3] !== Math.fround(v.w)) { d = true; TT[k] = v.x; TT[k + 1] = v.y; TT[k + 2] = v.z; TT[k + 3] = v.w; } k += 4; } if (!TTx.value) { const t = TTx.value = new THREE.DataTexture(TT, NM, 3, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; } if (d) { TTn++; TTx.value.needsUpdate = true; } };
let mtS = -1; export function matTable(D) { let h = MID.size; for (const u of LS.used.values()) h = (h * 31 + u.l * 4 + (u.ok ?? 0) + 7) % 2147483647; h += IS.q; if (h === mtS) return; mtS = h; matTable0(D); ttPut(); }
function matTable0(D) { for (const [n, i] of MID) { const d = D[n] ?? OLD[n] ?? { tex: n }; const lo = d.uvtex && LS.used.get(d.uvtex)?.ok !== 1 ? 2 : 1; /* 自分の画像が確かに入っている時だけ、画像の座標で貼る。読み込み中・追い出された後・読めなかった時は、繰り返しの岩や木に色を掛けて代える（他の走査の画像を引くと、切れ端の迷路になる） */ T0[i].x = lo > 1 ? LAYERS[d.detail] ?? LAYERS.rock : d.uvtex ? layerOf(d.uvtex).value : LAYERS[d.tex ?? n] ?? LAYERS.rock; if (T0[i].done === lo) continue; T0[i].done = lo; if (lo > 1) { const c = d.tint ?? [1, 1, 1], f = d.ft ?? [1, 1, 1]; T0[i].y = d.detailScale ?? .7; T1[i].set(c[0] * f[0], c[1] * f[1], c[2] * f[2], 0); continue; } T0[i].y = d.scale ?? .4; T0[i].z = d.bump ?? 1; T0[i].w = d.metal ?? 0; const c = d.tint ?? [1, 1, 1]; T1[i].set(c[0], c[1], c[2], d.uvtex === 'wood' ? 3 : d.uvtex ? 2 : d.grain === 'z' ? 1 : 0); const pl = n.startsWith('v_plaster'); T2[i].set(LAYERS[pl ? 'stone' : d.detail] ?? LAYERS.rock, d.detailScale ?? .7, d.soil ?? (d.metal ? 0 : 1), pl ? -1 : n === '_soil5' ? -3 : /^_soil/.test(n) ? -2 : /^(scan:(cliff|face)|_cliff)/.test(n) ? 1 : d.toki ? .3 : (d.tex ?? n) === 'masonry' ? .1 : 0); } }
// cell：小物を 32m ごとに束ねた形。位置は区画の中の割合、向きは四元数 cq、部品の中の位置は lp（w に材質の番号）。fade：入れ替わりを網点で溶かす
const QR = 'vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }';
// 見通しの筒：主人公の体（頭から腰、太さ .40〜.55m）と画の上で重なり、体より 0.45m 以上手前にある所だけを抜く。広い布でも、体の形の穴だけが開く。効くのは、体が3割より多く隠れている間だけ（World._hidden）
// 決め方：視線を主人公の所まで延ばし、そこで体の芯（胸の下 .45 〜 上 .50m の縦の線）から何 m 離れるかを見る。uHero：xyz＝胸、w＝効き。縁の 15cm だけ網点。体が隠れている間（w）は、目から 1.5m までの物を、向きによらず全部抜く（船の板が画を塞いでいた）
// 使う材質は #include <common> の後に HERO を足し、色を塗る前に heroCut(世界の位置); を呼ぶ。影の材質には入れない
// もう一つ：カメラのすぐ前（0.3〜1.3m）で、主人公の方を大きく遮る柱や枝も消す。見ている向きから約35度の内だけ。横の塀まで透けないように
export const HERO = /* glsl */`uniform vec4 uHero; void heroCut(vec3 w){ vec3 d=uHero.xyz-cameraPosition, e=w-cameraPosition; float L=length(d), n=length(e); if(L>60.||n<1e-3) return; d/=L; float t=dot(e,d); if(t>L-.45||t<.01) return; float a=max(smoothstep(1.58,1.48,n)*smoothstep(.58,.62,t/n), uHero.w*smoothstep(1.75,1.60,n))*smoothstep(L-.45,L-.70,t); if(uHero.w>.004){ vec3 q=e*(L/t)-d*L; float k=max(sqrt(max(0.,1.-d.y*d.y)),.15), y=q.y/k, x2=max(dot(q,q)-y*y,0.); y-=clamp(y,-.45*k,.50*k); float r=sqrt(x2+y*y); a=max(a,uHero.w*smoothstep(.55,.40,r)*smoothstep(L-.45,L-.70,t)); } if(a>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }`;
// 球（x,y,z,r）が、体と重なりうる円すいに触れるか（束と部品のうち、抜ける材質で描く物・隠れを調べる物を選ぶ）
export const heroNear = (c, x, y, z, r) => { const h = G.uHero.value, dx = h.x - c.x, dy = h.y - c.y, dz = h.z - c.z, L = Math.hypot(dx, dy, dz) || 1, t = Math.min(L - .45, Math.max(0, ((x - c.x) * dx + (y - c.y) * dy + (z - c.z) * dz) / L)) / L; return Math.hypot(x - c.x - dx * t, y - c.y - dy * t, z - c.z - dz * t) < r + 1.05 * t + .02; };
export const heroHit = (c, x, y, z, r) => G.uHero.value.w > .004 && heroNear(c, x, y, z, r);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
// 隠れを調べるための粗い三角（16bit、部品の座標）。粗い段のうち 700 三角に収まる物
const occTris = (P, out, I) => { const J = !out?.length ? I : out[1].length <= 2100 ? out[1] : out[2]; if (J.length > 24000) return null; /* 難破船の骨（v_fune_hone）は細かく、9000 では外れて、手前に来ても透けなかった */ let m = 1e-6; for (const i of J) for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(P[i * 3 + k])); const s = 32767 / m, T = new Int16Array(J.length * 3); for (let a = 0; a < J.length; a++) for (let k = 0; k < 3; k++) T[a * 3 + k] = P[J[a] * 3 + k] * s; return { T, s: 1 / s }; };
export function kitMat({ cell = 0, fade = 0, hero = fade } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 }), u = { tC: TEX.tC, tN: TEX.tN, tR: TEX.tR, uTT: TTx }; if (!TTx.value) ttPut();
  if (hero) u.uHero = G.uHero; m.world = 1; if (fade) m.fd = u.fd = { value: 1 };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 nao; attribute vec2 uvs; ${cell ? `attribute vec4 cq,lp; ${QR}` : 'attribute float mi;'} uniform highp sampler2D uTT; varying vec3 vOP,vON; varying vec2 vU; varying float vAO; varying mat3 vNM; varying vec4 m0,m1; varying vec4 m2; varying vec3 vSC;`)
      .replace('#include <beginnormal_vertex>', cell ? 'vec4 Q=normalize(cq); vec3 objectNormal=qr(Q,normalize(nao.xyz));' : 'vec3 objectNormal=normalize(nao.xyz);')
      .replace('#include <fog_vertex>', cell ? `#include <fog_vertex>\n int id=int(lp.w*32767.+.5); m0=texelFetch(uTT,ivec2(id,0),0); m1=texelFetch(uTT,ivec2(id,1),0); m2=texelFetch(uTT,ivec2(id,2),0); if(m2.w<-1.5&&uvs.x>0.){ /* 寄せた土：その場の地面の色 */ float q=floor(uvs.x*65535.+.5), b=mod(q,32.); q=floor(q/32.); vec3 g=vec3(floor(q/64.)/31.,mod(q,64.)/63.,b/31.); m1.rgb=g*g*(m2.w<-2.5?1.:9.); } vSC=m1.rgb; vOP=lp.xyz*16.*m0.y; vU=uvs*8.; vON=normalize(nao.xyz); vAO=max(nao.w,0.); vNM=mat3(viewMatrix)*mat3(qr(Q,vec3(1.,0.,0.)),qr(Q,vec3(0.,1.,0.)),qr(Q,vec3(0.,0.,1.)));` : `#include <fog_vertex>\n mat4 iM=mat4(1.);\n#ifdef USE_INSTANCING\n iM=instanceMatrix;\n#endif\n int id=int(mi+.5); m0=texelFetch(uTT,ivec2(id,0),0); m1=texelFetch(uTT,ivec2(id,1),0); m2=texelFetch(uTT,ivec2(id,2),0); vSC=m1.rgb; float sc=length(iM[0].xyz); vOP=position*sc*m0.y; vU=uvs*(m1.w>2.5?8.*max(sc,1.):8.); vON=normalize(nao.xyz); vAO=max(nao.w,0.); vNM=mat3(modelViewMatrix)*mat3(iM)/sc;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${hero ? HERO : ''} uniform highp sampler2DArray tC,tN,tR; varying vec3 vOP,vON; varying vec2 vU; varying float vAO; varying mat3 vNM; varying vec4 m0,m1; varying vec4 m2; varying vec3 vSC; float gR,gSn; vec3 gNm; vec3 l3=vec3(.3,.6,.1);${fade ? ' uniform float fd;' : ''}`)
      .replace('#include <map_fragment>', `${hero ? 'heroCut(vFogW); ' : ''}${fade ? 'float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(fd>0.?ig>fd:ig<=-fd) discard; ' : ''}if(m2.w<-1.5&&vU.x>0.){ /* 寄せた土：外の縁を、地面のむらに沿って粒で溶かす。直線の縁が、別の質感の板に見えていた（docs/81 §10） */ float e9=smoothstep(.83,.985,vAO), h9=vn(vFogW.xz*7.3+vFogW.y*3.)*.62+vn(vFogW.xz*31.)*.25+fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.13; if(e9>.04+h9*.92) discard; } vec3 oN=normalize(vON+1e-5), wN=(vec4(normalize(vNM*oN),0.)*viewMatrix).xyz; float lay=m0.x, bmp=m0.z, soil=m2.z, wy=wetLine(vFogW.y), wt=smoothstep(wy+1.1,wy+.1,vFogW.y+wN.y*.3), st=vn(vFogW.xz*.9+vFogW.y*.7)*.6+vn(vFogW.zy*2.3)*.4; gSn=soil*smoothstep(-1180.,-1420.,vFogW.z)*smoothstep(.42,.80,wN.y+st*.35-.1)*(1.-wt); if(m2.w<-1.5&&m2.w>-2.5) gSn=0.; /* 寄せた土は、その場の地面の色を持つ。雪の無い地面で帯だけ白くなり、紙に見えた */ vec3 kc; float nb=bmp*(1.-gSn*.8), dist=distance(vFogW,cameraPosition);
        vec3 pX=dFdx(-vViewPosition)*mat3(viewMatrix), pY=dFdy(-vViewPosition)*mat3(viewMatrix); vec2 uX=dFdx(vU), uY=dFdy(vU); vec3 oX=dFdx(vOP), oY=dFdy(vOP);
        if(m1.w>1.5){ // 走査：自前の UV。16m より近くだけ細かい目を重ねる
          vec3 tu=vec3(vU,lay); vec2 vX=uX,vY=uY; if(hf9(lay)){ vX=kz9(vX); vY=kz9(vY); } kc=textureGrad(tC,tu,vX,vY).rgb; gR=textureGrad(tR,tu,vX,vY).r; if(m2.w<-.5){ /* 漆喰：絵に焼き込まれた大きなむらを抜き、凹みを浅く */ vec3 me=textureLod(tC,tu,9.).rgb; kc=mix(me,kc*mix(vec3(1.),me/max(textureLod(tC,tu,5.).rgb,vec3(.02)),.7),.88); nb*=.65; } vec2 nm=(textureGrad(tN,tu,vX,vY).rg*2.-1.)*nb; vec3 dn=vec3(0.); float dw=1.-smoothstep(5.,16.,dist);
          if(dw>.01){ vec3 a3=abs(wN); int ax=a3.y>max(a3.x,a3.z)?1:a3.x>a3.z?0:2; float ds=m2.y,dl=m2.x; vec2 q=ax==1?vFogW.xz:ax==0?vFogW.zy:vFogW.xy, dx=ax==1?pX.xz:ax==0?pX.zy:pX.xy, dy=ax==1?pY.xz:ax==0?pY.zy:pY.xy; q*=ds; dx*=ds; dy*=ds; float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),8.).rgb,l3),.01); kc*=mix(1.,clamp(v,.64,1.42),dw*mix(.40,.72,soil)); vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*.55*soil; dn=ax==1?vec3(e.x,0.,e.y):ax==0?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.); }
          { float ge=smoothstep(.002,.040,kc.g-max(kc.r*.985,kc.b*1.20))*step(-.5,m2.w)*soil; if(ge>.01){ float fa=1.-smoothstep(8.,30.,dist), h3=vn(vFogW.xz*6.3+vFogW.y*4.7), h=.5; if(fa>.01){ vec2 p9=vFogW.xz*31.+vFogW.y*19.; float a1=vn(p9), a2=vn(p9*3.1+7.); h=mix(.5,a1*.55+a2*.45,fa); vec2 g9=vec2(vn(p9+vec2(.32,0.)),vn(p9+vec2(0.,.32)))-a1; dn+=vec3(-g9.x,0.,-g9.y)*1.5*fa*ge; nm*=1.-.6*ge; } kc=mix(kc,mix(vec3(.026,.030,.009),vec3(.150,.132,.040),clamp(h*.95+h3*.45-.22,0.,1.)),ge*.88); gR=mix(gR,.96,ge); } }
          vec3 N=normalize(vNM*oN), q0=pX*mat3(1.), q1=pY; q0=mat3(viewMatrix)*pX; q1=mat3(viewMatrix)*pY; vec3 a=cross(q1,N),b=cross(N,q0),T=a*uX.x+b*uY.x,B=a*uX.y+b*uY.y; float dt=max(dot(T,T),dot(B,B)),k=dt==0.?0.:inversesqrt(dt); gNm=normalize(N*sqrt(max(.05,1.-dot(nm,nm)))+T*k*nm.x+B*k*nm.y+mat3(viewMatrix)*dn);
        } else { // 三方向から貼る
          vec3 bw=pow(abs(oN),vec3(5.)); bw/=bw.x+bw.y+bw.z; vec2 ux=vec2(vOP.z*sign(oN.x)*-1.,vOP.y),uy=vec2(vOP.x,-vOP.z),uz=vec2(vOP.x*sign(oN.z),vOP.y),xx=vec2(oX.z*sign(oN.x)*-1.,oX.y),xy=vec2(oY.z*sign(oN.x)*-1.,oY.y),yx=vec2(oX.x,-oX.z),yy=vec2(oY.x,-oY.z),zx=vec2(oX.x*sign(oN.z),oX.y),zy=vec2(oY.x*sign(oN.z),oY.y); if(m1.w>.5){ ux=ux.yx; uy=uy.yx; xx=xx.yx; xy=xy.yx; yx=yx.yx; yy=yy.yx; } if(hf9(lay)){ xx=kz9(xx); xy=kz9(xy); yx=kz9(yx); yy=kz9(yy); zx=kz9(zx); zy=kz9(zy); }
          kc=vec3(0.); vec3 dn=vec3(0.); gR=0.; // 重みが小さい面は読まない
          if(bw.x>.02){ vec3 q=vec3(ux,lay); kc+=textureGrad(tC,q,xx,xy).rgb*bw.x; vec2 a=textureGrad(tN,q,xx,xy).rg*2.-1.; dn+=vec3(0.,a.y,-a.x*sign(oN.x))*bw.x; gR+=textureGrad(tR,q,xx,xy).r*bw.x; }
          if(bw.y>.02){ vec3 q=vec3(uy,lay); kc+=textureGrad(tC,q,yx,yy).rgb*bw.y; vec2 b=textureGrad(tN,q,yx,yy).rg*2.-1.; dn+=vec3(b.x,0.,-b.y)*bw.y; gR+=textureGrad(tR,q,yx,yy).r*bw.y; }
          if(bw.z>.02){ vec3 q=vec3(uz,lay); kc+=textureGrad(tC,q,zx,zy).rgb*bw.z; vec2 c=textureGrad(tN,q,zx,zy).rg*2.-1.; dn+=vec3(c.x*sign(oN.z),c.y,0.)*bw.z; gR+=textureGrad(tR,q,zx,zy).r*bw.z; }
          if(m2.w>.05&&m2.w<.2){ /* 石積み：遠いほど石ごとの濃淡を均し、代わりに世界の大きなむらを掛ける（くり返しを隠す） */ vec3 q=vec3(bw.x>.5?ux:bw.y>.5?uy:uz,lay); float f9=smoothstep(9.,38.,dist), lh=dot(textureLod(tC,q,6.).rgb,l3), lm=dot(textureLod(tC,q,10.).rgb,l3), w9=vn(vFogW.xz*.06+vFogW.y*.05)*.55+vn(vec2(vFogW.x+vFogW.z,vFogW.y*.9)*.23)*.45; kc*=mix(1.,clamp(lm/max(lh,.02),.55,1.7),mix(.15,.8,f9))*mix(1.,.62+.76*w9,mix(.5,.9,f9)); }
          vec3 dv=vec3(0.); float dw=(1.-smoothstep(4.,9.,dist))*step(m0.w,.5)*step(-1.5,m2.w); if(dw>.01){ vec3 a3=abs(wN); int ax=a3.y>max(a3.x,a3.z)?1:a3.x>a3.z?0:2; float ds=max(m2.y,m0.y*2.6),dl=m2.x; vec2 q=(ax==1?vFogW.xz:ax==0?vFogW.zy:vFogW.xy)*ds, dx=(ax==1?pX.xz:ax==0?pX.zy:pX.xy)*ds, dy=(ax==1?pY.xz:ax==0?pY.zy:pY.xy)*ds; float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),6.).rgb,l3),.01); kc*=mix(1.,clamp(v,.55,1.5)/.988,dw*.75); vec2 e=(textureGrad(tN,vec3(q,dl),dx,dy).rg*2.-1.)*dw*1.; dv=ax==1?vec3(e.x,0.,e.y):ax==0?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.); } // 目の前だけ：絵の1画素が画面の数画素に伸びる所を、細かい目で埋める
          gNm=normalize(vNM*(oN+dn*nb)+mat3(viewMatrix)*dv); }
        diffuseColor.rgb*=kc*vSC; ${cell ? 'if(m2.w>-1.5) diffuseColor.rgb*=mix(vec3(.52,.48,.44),vec3(1.),smoothstep(.06,.62,vAO)); else if(m2.w>-2.5&&vU.x>0.){ float o9=smoothstep(.52,.93,vAO), l9; diffuseColor.rgb*=mix(.46,1.,o9); l9=dot(diffuseColor.rgb,l3); diffuseColor.rgb*=mix(1.,min(1.,mix(.10,.24,o9)/max(l9,.01)),.85); /* 白い塩の上では、乾いた地面の色のまま明るすぎて、破れた紙に見えた */ } /* 深い陰と根もとは、土と湿りで暗い。寄せた土は、物のきわほど暗く、外で地面へ戻る */ ' : ''}diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.40),wt)*mix(1.,.75+.45*st,soil*.65); if(m2.w>.2&&m2.w<.4){ /* 聖堂の戸：長く海に浸かっていた。上は灰がかった古い木、下半分は濡れて暗い。境は板ごとに不揃いで、塩が薄く残る */ float y9=vOP.y+(vn(vec2(vOP.x*2.1+3.,.7))-.5)*2.6+(vn(vec2(vOP.x*8.,vOP.y*.7))-.5)*.8, u9=1.-smoothstep(5.2,7.4,y9), s9=smoothstep(6.3,6.9,y9)*(1.-smoothstep(6.9,8.4,y9))*smoothstep(.45,.8,vn(vec2(vOP.x*19.,vOP.y*2.3))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,l3))*vec3(.95,1.,1.05),.66)*mix(.50,.21,u9); diffuseColor.rgb+=vec3(.10,.105,.10)*s9; gR=mix(max(gR,.80),max(gR,.50),u9); } if(m2.w>.5){ vec3 o, a=cliffTone(vFogW,wN,max(length(pX),length(pY)),o); float v=smoothstep(.75,.35,wN.y); diffuseColor.rgb*=mix(vec3(1.),a,v*.8); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+vec3(.05,.047,.042),o.z*v*.6); gR=mix(gR,.42,o.y*v*.6); float mo=smoothstep(.55,.85,wN.y+(st-.5)*.7)*smoothstep(3.,6.,vFogW.y); if(mo>.01){ float fa=1.-smoothstep(9.,38.,dist), h3=vn(vFogW.xz*1.7+vFogW.y*1.3), h=.5, e9=.5; if(fa>.01){ vec2 p9=vFogW.xz*27.+vFogW.y*16.; float a1=vn(p9), a2=vn(p9*3.3+7.); e9=vn(vFogW.xz*5.3+vFogW.y*4.1); h=mix(.5,a1*.5+a2*.5,fa); vec2 g9=vec2(vn(p9+vec2(.34,0.)),vn(p9+vec2(0.,.34)))-a1; gNm=normalize(gNm+mat3(viewMatrix)*vec3(-g9.x,0.,-g9.y)*1.25*fa*mo); } mo*=smoothstep(.10,.62,mo+(e9-.5)*.9*fa+(h-.5)*.5); vec3 k9=mix(vec3(.022,.024,.008),mix(vec3(.125,.108,.034),vec3(.150,.120,.050),h3),clamp(h*1.05+h3*.35-.24,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,k9,mo*.86); gR=mix(gR,.96,mo); } }
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.56,.61)*mix(.58,.90,st),gSn); { vec2 mg=migiwa(vFogW,wN,wy,length(fwidth(vFogW))*.5); if(mg.x>.01) mg.x*=.22+.78*sunVis(vFogW,wN); diffuseColor.rgb*=1.-.45*mg.y; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.62,.59),mg.x*.70); gR=mix(gR,.8,mg.x); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(mix(gR*mix(1.,.55,wt),.9,gSn),.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=m0.w*(1.-gSn);').replace('#include <normal_fragment_maps>', 'normal=gNm;')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=aoMulti(vAO*mix(vAO,1.,.45),diffuseColor.rgb); reflectedLight.indirectSpecular*=vAO*vAO; reflectedLight.directDiffuse*=mix(.72,1.,vAO);`); };
  m.customProgramCacheKey = () => 'kit' + cell + fade + hero; return m;
}
// 部品の形。env（最初の島）と kit（造形班）を同じ辞書に入れ、粗い形の無い大きな部品にはその場で作る
let GW = null; const gq = new Map(); let gid = 0;
let SMALL = () => false; export const setSmall = f => { SMALL = f; };
export const ROCK = /^(cliff|face|coast|stack|basalt|slag|ice_wall|boulder|greyrock|mossrock)/; // 形が少し動いても気づかない自然の岩は、早めに粗くする
const THIN = /^(pine_dead_[bc]|willow_b|mangrove_b|net_rack_b|gantry_b|watch_wood_b|wind_mark_[bc]|ho_zori|ori_bashira|yotsude|hata_bashira|gake_tsuri|gake_michi(_ware)?|shio_yagura|nageishi|cliff_ladder_\d+|cliff_rope_\d+|sus_bridge_\d+|watch_wood|wind_mark|reed_wall(_bent)?|net_wall|lantern_string|beacon_mark|signal_fire|mangrove|willow|pine_dead|tree(_[abc])?|roots_a|branch_\d|net_rack|roof_ruin|gantry)$/;
// 粗い形を3段作って e.lod に付ける。頂点の配列は元の形と分け合い、添字だけが別
// 遠景をまとめる仕事（hl）と体の粗い形は、部品と同じ裏方の列のいちばん後ろに並ぶ（geo-worker.js の rank）
// 大きい部品の2本は、手が空いて5秒で閉じる。閉じないと、済んだ仕事のごみを 130MB ほど抱えたまま生き続ける（2026-12-26 に測った。iPhone で頁ごと落ちる元）。溜めておく物（小物の形・岩の当たり）は、閉じない1本だけが持つ
let GX = null, gn = 0, gz = 0; const big = () => { GX ??= [0, 1].map(mkW); gn++; clearTimeout(gz); return GX[gid & 1]; }, bigEnd = () => { if (--gn) return; clearTimeout(gz); gz = setTimeout(() => { if (gn || !GX) return; GX.forEach(w => w.terminate()); GX = null; }, 5000); };
const worker = () => GW ??= mkW(); const mkW = () => Object.assign(new Worker(new URL('./geo-worker.js' + FIRST, import.meta.url), { type: 'module' }), { onmessage: ({ data: d }) => { if (d.so) { worker().postMessage({ so: d.so }, [d.so.P.buffer, d.so.I.buffer]); d.so = null; } gq.get(d.id)(d); gq.delete(d.id); }, onerror: x => { console.warn('形を作る裏方が動かない（vendor/meshopt_simplifier.js はあるか）', x.message); GDEAD = 1; for (const f of gq.values()) f({ err: 'worker' }); gq.clear(); } });
// 小物は束ねる側と同じ worker へ、大きい部品は別の2本へ
export const SHELL = /^(cliff|face)_[a-z]$/; // 見た目だけで置く、裏を足した走査の岩（tools/cliff.py と同じ）
let GDEAD = 0; export const geoJob = (m, tr) => new Promise(ok => { if (GDEAD) return ok({ err: 'worker' }); const id = ++gid, B = m.hl || m.url && !m.small || m.err; gq.set(id, B ? d => { bigEnd(); ok(d); } : ok); (B ? big() : worker()) /* err：人の体の粗い形。小物の束の列に並ぶと、村に入ってから長く元の形のまま描く */.postMessage({ ...m, id }, tr ?? []); });
function lods(e, k) {
  const g = e.g, small = SMALL(k); if (!small && g.index.count < 900) { e.lod = [g, g, g, g]; return Promise.resolve(e); } if (!small && e.pre) { e.lod = share(g, e.pre); e.pre = null; return Promise.resolve(e); } /* 先に作ってある（tools/pack_lod.mjs） */
  return geoJob({ P: g.attributes.position.array, N: g.attributes.nao.array, I: g.index.array, thin: THIN.test(k), rock: ROCK.test(k), small: small ? k : null, U: small ? g.attributes.uvs?.array : null, M: small ? g.attributes.mi.array : null, pre: e.pre }).then(d => { e.lod = share(g, d.out); return e; });
}
const share = (g, out) => [g, ...(out?.length ? out : [0, 0, 0]).map(I => { if (!I) return g; const r = new THREE.BufferGeometry(); for (const n in g.attributes) r.setAttribute(n, g.attributes[n]); r.setIndex(new THREE.BufferAttribute(I, 1)); r.boundingSphere = g.boundingSphere; r.boundingBox = g.boundingBox; return r; })];
// 詰めた部品：取得・展開・粗い形まで worker で済ませ、主スレッドは配列を受け取るだけ
async function packed(k, e, m, pri) {
  const by = await globalThis.NET?.take?.(`assets/world/k/${k}.bin`), d = await geoJob({ url: url(`assets/world/k/${k}.bin`), by, pri, m, ids: m.g.map(x => matId(x[0])), thin: THIN.test(k), rock: ROCK.test(k), small: SMALL(k) ? k : null, keep: SHELL.test(k) ? k : null }, by ? [by] : []); if (d.err) throw Error(d.err); const oc = occTris(d.P, d.out, d.I), g = new THREE.BufferGeometry(), at = (n, a, s, q) => g.setAttribute(n, new THREE.BufferAttribute(a, s, q)); at('position', d.P, 3); at('nao', d.N, 4, true); if (d.U) at('uvs', d.U, 2, true); at('mi', d.M, 1); g.setIndex(new THREE.BufferAttribute(d.I, 1)); d.g.forEach(([a, c], i) => m.g.length > 1 && g.addGroup(a, c, i)); const lo = new THREE.Vector3(...m.lo), hi = new THREE.Vector3(m.lo[0] + m.sc, m.lo[1] + m.sc, m.lo[2] + m.sc); g.boundingBox = new THREE.Box3(lo, hi); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), e.r);
  return { g, e, mat: e.mat, mats: m.g.map(x => x[0]), kit: true, uv: !!m.uv, oc, lod: share(g, d.out) };
}
// 部品を必要になってから読む。束ねた kit.bin から、その部品の範囲だけを取り寄せる（"f" があれば別の束）。範囲に応じない配信元では全体を一度だけ読む
let PK = {}; export const feetOf = () => Object.fromEntries(Object.entries(PK).filter(([, m]) => m.b?.length).map(([k, m]) => [k, m.b]));
function kitLoader(out, j, pk) { PK = pk;
  const busy = new Map(), whole = new Map(), end = e => e.o + e.v * (e.uv ? 20 : 16) + e.i * 2;
  const grab = async (f, a, b) => { if (whole.has(f)) return [await whole.get(f), 0]; const r = await fetch('assets/' + f, { headers: { Range: `bytes=${a}-${b - 1}` } }); if (r.status === 206) return [await r.arrayBuffer(), a]; if (!r.ok) throw Error(f); if (whole.has(f)) { r.body?.cancel(); return [await whole.get(f), 0]; } const p = r.arrayBuffer(); whole.set(f, p); return [await p, 0]; };
  const one = (k, pri = 1) => { let p = busy.get(k); if (!p) { const e = j[k], m = pk[k], fit = m?.s && m.s[0] === e.v && m.s[1] === e.i && m.s[2] === e.r && m.s[3] === e.f; const raw = () => grab(e.f, e.o, end(e)).then(([b, o]) => { const q = part(b, e, true, o); if (!q) throw Error(k); return lods(q, k); }); busy.set(k, p = (fit ? packed(k, e, m, pri).catch(raw) : raw()).then(q => { const S = new Set(q.lod.flatMap(G => [...Object.values(G.attributes), G.index])); for (const a of S) a.onUpload(dropCopy); out[k] = q; }).catch(x => { console.warn('部品なし', x.message); setTimeout(() => busy.delete(k), 4000); throw x; })); } return p; };
  for (const J of [j, pk]) for (const k of ['iwa_tobira_l', 'iwa_tobira_r']) for (const q of J[k]?.g ?? []) if (/^(timber|timber_grey|timber_tar|bronze)$/.test(q[0])) q[0] = 'tobira_' + q[0];
  return { has: k => !!j[k], need: one, mats: k => (j[k].g?.map(x => x[0]) ?? [j[k].mat]) };
}
// GPU へ渡し終えた配列は手放す（同じ中身を二重に持たない）
// もう使わない大きな配列を、ごみ集めを待たずに今すぐ手放す（待つと 100MB 以上溜まることがあった）。ほかと置き場を分け合う配列には使わない。古い端末では、これまで通り待つ
export const letGo = a => { const b = a?.buffer; if (b?.transfer && b.byteLength === a.byteLength && b.byteLength > 4096) b.transfer(0); };
export function dropFree() { this.bytes = this.array.byteLength; const a = this.array; this.array = new a.constructor(0); letGo(a); }
export const dropCopy = dropFree; // 参照を外すだけにすると、WebKit（Safari）では掃除されるまで残り、村で 70MB 積もっていた
function part(b, e, kit, base = 0) { const o = e.o - base, sz = e.uv ? 20 : 16; if (o + e.v * sz + e.i * 2 > b.byteLength) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, e.v * 3), 3)); g.setAttribute('nao', new THREE.BufferAttribute(new Int8Array(b, o + e.v * 12, e.v * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o + e.v * sz, e.i), 1)); if (e.uv) g.setAttribute('uvs', new THREE.BufferAttribute(new Uint16Array(b, o + e.v * 16, e.v * 2), 2, true)); { const mi = new Uint8Array(e.v).fill(matId(kit ? e.mat : e.mat === 'metal' ? '_metal' : '_' + (e.mat ?? 'rock'))), I = g.index.array; for (const [m, a, c] of e.g ?? []) { const id = matId(m); for (let i = a; i < a + c; i++) mi[I[i]] = id; } g.setAttribute('mi', new THREE.BufferAttribute(mi, 1)); } g.computeBoundingSphere(); g.computeBoundingBox(); const l = kit ? null : e.l; return { g, e, mat: e.mat, mats: e.g?.map(x => x[0]), kit, uv: !!e.uv, pre: l && l[4] + l[5] * 2 <= b.byteLength ? [0, 2, 4].map(q => new Uint16Array(b, l[q], l[q + 1]).slice()) : null }; }
// env2.bin（小さい形。tools/pack_lod.mjs）を、env.bin と同じ並びへ戻す
function unenv(j, b) { let end = 0; for (const e of Object.values(j)) end = Math.max(end, e.o + e.v * 16 + e.i * 2, e.l ? e.l[4] + e.l[5] * 2 : 0); const B = new ArrayBuffer(end + 3 & ~3), F = new Float32Array(B), U = new Uint8Array(B), W = new Uint16Array(B); let o = 0; const w16 = (n, put) => { let a = 0; for (let i = 0; i < n; i++) { const z = b[o + i] | b[o + n + i] << 8; a = a + ((z >>> 1) ^ -(z & 1)) & 65535; put(i, a); } o += n * 2; }; for (const e of Object.values(j)) { const v = e.v, f = e.o >> 2; for (let c = 0; c < 3; c++) { const l = e.z[c], k = e.z[3] / 65535; w16(v, (i, a) => F[f + i * 3 + c] = l + a * k); } for (let c = 0; c < 4; c++) { let a = 0; for (let i = 0; i < v; i++) U[e.o + v * 12 + i * 4 + c] = a = a + b[o + i] & 255; o += v; } const h = e.o + v * 16 >> 1; w16(e.i, (i, a) => W[h + i] = a); if (e.l) for (const k of [0, 2, 4]) { const g = e.l[k] >> 1; w16(e.l[k + 1], (i, a) => W[g + i] = a); } } return B; }
export async function loadEnv() {
  const out = {}, read = async (n, must) => { try { if (n === 'kit') { const [j, pk] = await Promise.all([fetch('assets/kit.json').then(r => r.json()), fetch('assets/world/k.json').then(r => r.ok ? r.json() : {}, () => ({}))]); Object.defineProperty(out, 'lazy', { value: kitLoader(out, j, pk), enumerable: false }); return; } const [j, b] = await Promise.all([fetch(`assets/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json(); }), n === 'env' ? fetch('assets/env2.bin').then(async r => { if (!r.ok) throw 0; return r.body.pipeThrough(new DecompressionStream('deflate-raw')); }).then(s => new Response(s).arrayBuffer()).catch(() => null) : null, n === 'env' ? null : fetch(`assets/${n}.bin`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); })]).then(async ([j, z, b]) => [j, b ?? (z && Object.values(j).every(e => e.z) ? unenv(j, new Uint8Array(z)) : await fetch(`assets/${n}.bin`).then(r => { if (!r.ok) throw Error(n); return r.arrayBuffer(); }))]);
    for (const k in j) { const e = part(b, j[k], n === 'kit'); if (e) out[k] = e; } } catch (e) { if (must) throw e; console.warn('部品なし', n, e.message); } };
  const world = import('./stream.js').then(m => m.loadWorld()); await Promise.all([read('env', 1), read('kit')]);
  const wd = await world; setSmall(k => (wd.idx.kit[k]?.r ?? 9) < 2.6); await Promise.all(Object.keys(out).filter(k => !k.includes('@')).map(k => lods(out[k], k)));
  Object.defineProperty(out, 'world', { value: wd, enumerable: false }); return out;
}
