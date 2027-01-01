// 水の戸：葬られぬ主の居る所には、潮が残って出て行けない。海の水が、戸口いっぱいに縦に立っている
//  面：戸口の形に合わせた網。上の縁は水面で、揺れる。下から上へ、ゆっくり波紋が昇る。中は暗く青く、奥の広間（柱・天井の肋・高い窓の光）を式で描く。見る向きでずれるので、奥行きが出る
//  人が寄ると、近い所から輪が広がる。くぐる時は、体の形に割れて閉じる。主が葬られると、水位が下がって消える
//  土地ごとの色と濁りは IRO。くぐれる・くぐれないと当たりは、ここでは決めない（world.js の gateCol、game.js の kuguru）
import { THREE } from './engine.js';
const V = (...a) => new THREE.Vector3(...a);
export const IRO = { shima: { soko: [.0010, .0052, .0068], hikari: [.205, .330, .300], nigori: .036 }, ashi: { soko: [.0036, .0060, .0030], hikari: [.270, .310, .150], nigori: .070 }, shio: { soko: [.0050, .0084, .0092], hikari: [.360, .400, .370], nigori: .050 }, kuro: { soko: [.0060, .0028, .0020], hikari: [.420, .160, .060], nigori: .075 }, shimo: { soko: [.0026, .0070, .0120], hikari: [.260, .370, .450], nigori: .042 } };
// 戸口の形：高さごとの半分の幅（iwa_waku の内のり。石へ 6cm 差し込む）
const WAKU = [[0, 4.29], [10.2, 4.28], [11, 4.10], [11.5, 3.90], [12, 3.64], [12.45, 3.32]], hw = y => { for (let i = 1; i < WAKU.length; i++) if (y <= WAKU[i][0]) { const [a, p] = WAKU[i - 1], [b, q] = WAKU[i]; return p + (q - p) * (y - a) / (b - a); } return WAKU.at(-1)[1]; };
const VS = `varying vec3 vL; varying vec3 vFogW; uniform vec4 oki; void main(){ vL=position; vec4 w=modelMatrix*vec4(position,1.); vFogW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const KYOTSU = `uniform float t,taka,nigori; uniform vec3 soko,hikari; uniform vec4 hito,wari; varying vec3 vL;
// 面の高まり。x,y は戸口の中の場所（m）。昇る波紋・細かい揺れ・人の輪
float men(vec2 p,float f){ float w=vn(p*vec2(.33,.55)+vec2(3.,-t*.16))*2.6, a=sin((p.y-t*.55)*2.1+w*2.3+sin(p.x*.8+t*.3)*.6)*.036, b=(vn(p*vec2(1.3,2.1)+vec2(t*.09,-t*.55))-.5)*.075+(vn(p*vec2(3.7,5.3)+vec2(-t*.2,-t*1.05))-.5)*.026*f; float r=length((p-hito.xy)*vec2(1.,.9)), c=sin(r*6.4-t*5.2)*.030*exp(-r*.55)*hito.z; float q=length(p-wari.xy); c+=sin(q*8.-wari.w*16.)*.075*exp(-abs(q-wari.w*4.2)*1.5)*step(.001,wari.w)*(1.-smoothstep(.7,1.3,wari.w)); return a+b+c; }`;
export class Mizuto extends THREE.Group {
  constructor(R, fogD, iro = IRO.shima) {
    super(); this.k = 1; this.n = 0; this.w9 = -1; const U = this.U = { t: R.time, taka: { value: 11.35 }, nigori: { value: iro.nigori }, soko: { value: V(...iro.soko) }, hikari: { value: V(...iro.hikari) }, hito: { value: new THREE.Vector4(0, 1.1, 0, 0) }, wari: { value: new THREE.Vector4(0, .95, 0, 0) }, fogDensity: { value: fogD }, fogColor: { value: new THREE.Color() } };
    const NX = 10, P = [], I = [], ys = [0, 2, 4, 6, 8, 10.2, 10.6, 11, 11.5, 12]; ys.forEach((y, j) => { for (let i = 0; i <= NX; i++) P.push((i / NX * 2 - 1) * (hw(y) + .06), y, 0); if (j) for (let i = 0; i < NX; i++) { const b = j * (NX + 1) + i, a = b - NX - 1; I.push(a, a + 1, b, a + 1, b + 1, b); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeBoundingSphere();
    const blend = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, transparent: true, fog: false, side: THREE.DoubleSide };
    const m = new THREE.ShaderMaterial({ name: 'mizuto', ...blend, depthWrite: true, uniforms: U, vertexShader: VS.replace('uniform vec4 oki; ', ''), fragmentShader: `#define USE_FOG\n#define STANDARD
${THREE.ShaderChunk.fog_pars_fragment}
${KYOTSU}
// 奥の広間。o：面の場所、d：水の中を進む向き。床は 2.3m 下、柱は左右 5.4m に 7m ごと。返り：色、w＝当たるまでの遠さ
vec4 hiroma(vec3 o,vec3 d,float B,float G){
  float acc=1.; vec3 c=vec3(0.); vec3 mu=soko;
  // 内側へ開いた板戸：左右 4.4m、奥へ 4.4m。青銅の帯が5段
  { float tx=d.x<0.?(-4.42-o.x)/min(d.x,-.001):(4.42-o.x)/max(d.x,.001), zz=-d.z*tx, y=o.y+d.y*tx, bl=.05+.16*B, a=smoothstep(4.75+bl,4.75-bl,zz)*smoothstep(12.5+bl,12.5-bl,y); if(a>.004){ float yb=(y-1.95)/2.3, ob=(1.-smoothstep(.10,.10+bl,abs(fract(yb+.5)-.5)*2.3))*step(-.4,yb), it=.62+.38*vn(vec2(zz*2.05,y*.35)); vec3 w=mix(vec3(.017,.016,.013)*it,vec3(.013,.025,.022),ob)*(.55+.45*smoothstep(5.,.4,zz)); c+=a*(w*exp(-tx*G*1.6)+mu*.7+hikari*.018*smoothstep(4.2,4.75,zz)); acc*=1.-a; } } // 手前から順に、にじんだ影を重ねる。遠い物ほど縁がぼける
  for(int i=0;i<8;i++){ float fi=float(i), z=fi*7.+3.2, tz=-z/d.z, bl=.02+(.03+.020*tz)*B, k=exp(-tz*G); vec3 q=o+d*tz; float ax=abs(q.x), y=q.y;
    // 濁りの中の光：奥の窓の方ほど明るい。斜めの筋が柱の間に落ちる
    float gw=exp(-length(vec2(q.x*.80,(y-7.)*.62))*.115)*(.06+.94*smoothstep(4.,46.,z)*smoothstep(4.,46.,z)), sj=q.x*.72+y*.60-4.6+sin(fi*2.7+t*.05)*3.2, st=exp(-sj*sj*(.55+.2*sin(fi*5.)))*smoothstep(-3.,5.,y)*(.75+.25*sin(t*.37+fi*1.9)); c+=acc*k*hikari*(gw*gw*.125+st*.075*(.10+.90*gw));
    // 柱（土台と柱頭が張り出す）と、上の肋
    float w=.80+.34*smoothstep(-1.1,-2.0,y)+.42*smoothstep(8.6,9.6,y), pc=(1.-smoothstep(-bl,bl,abs(ax-5.4)-w))*(1.-smoothstep(9.9,10.1,y)); float ry=y-9.7, ar=length(vec2(ax,max(ry,0.)*.74)); float ha=smoothstep(-bl,bl,ry)*smoothstep(-bl,bl,ar-4.45)*(1.-.75*smoothstep(-bl,bl,ar-5.05)); float wl=smoothstep(-bl,bl,ax-10.2), cv=max(max(pc,ha),wl);
    float rim=pc*smoothstep(.15,.95,(5.4-ax)/w*.5+.5)*.085*(.55+.45*vn(vec2(q.x*4.+fi*9.,y*1.3))); c+=acc*cv*k*(mu*.25+hikari*rim*(.3+gw)); acc*=1.-cv*.985; if(acc<.02) break; }
  // 奥の三つの窓
  { float tz=-60./d.z, k=exp(-tz*G), bl=.03+(.07+.012*tz)*B; vec3 q=o+d*tz; float ax=abs(q.x), cx=ax<1.95?ax:abs(ax-3.8), hh=ax<1.95?10.8:8.8, hy=max(q.y-hh,0.), b=smoothstep(bl,-bl,cx-1.12+hy*hy*.13)*smoothstep(-2.2,4.6,q.y), wy=abs(fract((q.y-.4)/2.3)-.5)*2.3, sn=(1.-.62*smoothstep(.10+bl*.4,.0,abs(cx)))*(1.-.40*smoothstep(.09+bl*.3,.0,wy)*smoothstep(1.2,.3,B))*(.55+.45*smoothstep(-1.,9.,q.y)); /* 尖った細い窓。中桟と横桟 */ c+=acc*k*hikari*b*sn*2.1; }
  // 床：柱の間に落ちた光の網
  if(d.y<-.004){ float tf=(-2.3-o.y)/d.y; if(tf<60.){ vec3 q=o+d*tf; float k=exp(-tf*G), n=abs(vn(q.xz*.62+vec2(t*.19,-t*.11))-vn(q.xz*.62+vec2(-t*.15,t*.16)+7.3)), ca=pow(1.-min(n*1.5,1.),3.)*(1.-smoothstep(10.,34.,tf)); c=mix(c,c*.72+soko*.8,.55*(1.-smoothstep(20.,55.,tf)))+k*hikari*ca*.030*exp(-abs(q.x)*.12); } }
  return vec4(c+soko,1.); }
// 中から見た時に、水の向こうに在る外：空と、石畳の庭。水の色に染まり、下ほど暗い
vec3 soto(vec3 o,vec3 d,float G){ vec3 sk=atmos(normalize(vec3(d.x,max(d.y,.02),d.z))), no=vec3(.105,.090,.062)*(.8+.4*vn((o.xy+d.xy/max(d.z,.1)*8.)*.7)); vec3 c=mix(no,sk,smoothstep(-.07,.05,d.y)); float k=1.-clamp(o.y/11.35,0.,1.), sj=vn(vec2(o.x*.9+o.y*.32+t*.05,t*.09))*.6+vn(vec2(o.x*2.3+o.y*.8-t*.07,3.+t*.12))*.4; return c*exp(-k*vec3(2.6,2.0,2.0))*hikari/max(hikari.g,.01)*vec3(1.25,1.,.78)*(.09+.34*smoothstep(.28,.80,sj))+soko*1.6; } // 上の水面から光が差し、下ほど暗い。光の筋は斜めに落ちて、ゆっくり動く
// 石ぎわまでの遠さ。石の段（目地 52cm ごと）に沿って、わずかに出入りする
float ed0(vec2 p){ float y=p.y/.52, k=floor(y), f=smoothstep(.88,1.,y-k), a=mix(h21(vec2(k,p.x>0.?3.:9.)),h21(vec2(k+1.,p.x>0.?3.:9.)),f); return mix(4.29,3.36,smoothstep(10.2,12.4,p.y))-.012-.035*a-abs(p.x); }
// 手前の面の細かい傾き：短い波の重なり。画素より細かい波は描かない
vec2 hosoi(vec2 p,float px){ vec2 g=vec2(0.), q=p+(vec2(vn(p*1.1+t*.1),vn(p*1.1+7.-t*.13))-.5)*.9; float k=5.; for(int i=0;i<5;i++){ float f=float(i), a=1.57+(fract(f*.618+.2)*2.-1.)*1.15, v=1.-smoothstep(.10,.38,k*px*.5); if(v>0.){ vec2 d=vec2(cos(a),sin(a)); float x=dot(q,d)*k-t*sqrt(9.8*k)*.32+f*2.7, e=exp(sin(x)-1.)*cos(x)*(.17-.012*f)*v*(.45+.75*vn(p*(.8+.35*f)+f*5.+vec2(0.,-t*.3))); g+=d*e; q+=d*e*.8/k; } k*=1.72; } return g; }
// 手前の面に映る物：空、日の当たる橙の石（両脇の柱）、石畳
vec3 keshiki(vec3 r,vec2 p){ vec3 sk=atmos(vec3(r.x,max(r.y,.02),r.z))*(.35+.65*smoothstep(-.02,.30,r.y)); float ax=abs(r.x)/max(r.z,.05), pl=.72+.28*sin(ax*9.+.6); vec3 is=mix(vec3(.070,.066,.064),vec3(.27,.160,.080),(r.x<0.?.85:.45)*smoothstep(-.35,.35,r.y+.12))*pl; vec3 c=mix(sk,is,smoothstep(.62,.80,ax)*(1.-smoothstep(1.15,1.45,r.y/max(r.z,.05)))); return mix(c,vec3(.060,.050,.036),smoothstep(.04,-.10,r.y)); }
void main(){ vec2 p=vL.xy; float L=length(vFogW-cameraPosition), px=max(length(dFdx(p)),length(dFdy(p))), f=1.-smoothstep(.03,.12,px), g=1.-smoothstep(.10,.55,px);
  float e=max(.012,px*.8), h=men(p,f), hx=men(p+vec2(e,0.),f), hy=men(p+vec2(0.,e),f); vec2 n2=vec2(hx-h,hy-h)/e*mix(.30,1.,g);
  // 上の縁：水面
  float yt=taka+(vn(vec2(p.x*.9+t*.35,t*.4))-.5)*.34+(vn(vec2(p.x*2.7-t*.6,t*.7+5.))-.5)*.12+sin(p.x*1.4+t*1.1)*.035, up=yt-p.y; float a=clamp(up/max(px,.006)+.5,0.,1.);
  // 体の形の割れ目
  float dw=9.; if(wari.w>0.){ vec2 q=p-vec2(wari.x,0.); q.y-=clamp(q.y,.3,1.55); dw=length(q)-(.10+.62*wari.z)+(vn(p*5.+t*3.)-.5)*.14; }
  if(a<.01) discard;
  // 二つの面：奥を見る面はゆるく（ぼけて良い）、手前の面は細かく鋭く。その差で厚みが出る
  vec3 V=normalize(cameraPosition-vFogW), D=-V; bool ura=D.z>0.; if(ura) D.z=max(D.z,.15); else D.z=min(D.z,-.15); bool ana=dw<0.; float se9=min(1.,ed0(p)/.13); vec2 n3=n2+hosoi(p,px)*g; n3.x+=(p.x>0.?1.:-1.)*pow(1.-se9,2.)*1.6; n3.y-=pow(1.-clamp((p.y-.13)/.13,0.,1.),2.)*1.4; /* 石ぎわと床ぎわは、盛り上がった丸い縁 */ vec3 N=normalize(vec3(-n3*.9,1.)); if(ura) N.z=-N.z; vec3 dr=ana?normalize(vec3(D.x,D.y+.20,D.z)):normalize(vec3(D.xy*.75-n2*vec2(.075,.10),D.z)); vec4 H=ura?vec4(soto(vec3(p-n2*.25,0.),normalize(vec3(D.xy*.8+n2*vec2(.30,.42),D.z)),nigori*(ana?.4:1.)),1.):ana?hiroma(vec3(p,0.),dr,.42,nigori*.62):hiroma(vec3(p-n2*.25,0.),dr,1.,nigori); vec3 c=H.rgb;
  // 漂う塩の粒：二つの深さ。見る向きでずれ、ゆっくり昇る
  if(f>.01) for(int i=0;i<2;i++){ float fi=float(i), z=.35+fi*1.5; vec2 q=(p+dr.xy/max(abs(dr.z),.1)*z)*(3.1-fi*1.3)+vec2(sin(t*.3+fi*2.+p.y*.4)*.25,-t*(.20+.1*fi)), id=mod(floor(q),256.); vec2 o=vec2(h21(id+3.),h21(id+vec2(17.+fi*31.,5.))), r=fract(q)-.2-.6*o; float sz=.010+.022*h21(id+71.), s=1.-smoothstep(sz*.3,sz+px*2.,length(r)); c+=hikari*s*step(.70,h21(id+51.))*(.35+.65*sin(t*1.7+o.x*40.)*sin(t*.9+o.y*20.))*.22*f/(1.+px*40.); }
  if(!ana){ // 手前の面：まわりの景色（空・日の当たる石・石畳）の映り込みと、細い光の筋
  float cs=clamp(dot(N,V),0.,1.), F=.022+.978*pow(1.-cs,5.); if(ura){ // 中の側：広間は暗いので、映り込みは傾いた所の暗がりだけ
   vec2 q9=p+vec2(0.,-t*.10)+(vec2(vn(p*.9+t*.07),vn(p*.9+13.-t*.06))-.5)*1.1+(vec2(vn(p*2.7-t*.12),vn(p*2.7+5.+t*.1))-.5)*.35; float u9=min(abs(vn(q9*vec2(1.5,.8))-.5),abs(vn(q9*vec2(2.6,1.5)+21.)-.5)), li9=pow(1.-min(u9*2.6,1.),3.6)*smoothstep(.25,.75,vn(q9*vec2(.8,.6)+40.)); c*=mix(1.,.74+.85*li9+.45*(vn(q9*vec2(4.1,2.6))-.5),g*.85+.15)*clamp(1.+dot(n2,vec2(.8,1.5)),.5,1.9); /* 波が、外の光を寄せたり散らしたりする */ c=mix(c,soko*2.2+vec3(.006),clamp(F*2.2,0.,.85)); } else c=mix(c,keshiki(reflect(-V,N),p),clamp(F*2.6+.012,0.,.92)); if(!ura){ vec3 Hs=normalize(V+normalize(vec3(-.72,.40,.60))), Ht=normalize(V+normalize(vec3(.62,.60,.50))); c+=vec3(.62,.40,.20)*(pow(max(dot(N,Hs),0.),420.)*.42+pow(max(dot(N,Hs),0.),70.)*.010)*g+vec3(.30,.36,.40)*pow(max(dot(N,Ht),0.),320.)*.40*g; }
  c=mix(vec3(.034,.038,.037),c,smoothstep(.0,.035,ed0(p)))*mix(.82,1.,smoothstep(0.,.55,ed0(p))); c=mix(vec3(.030,.032,.030),c,smoothstep(.0,.03,p.y-.13));
  /* 石ぎわと床ぎわ：滲み落ちる泡。縁が真っ直ぐな線だと、ガラス板をはめたように見えた */ { float wa=.20*vn(vec2(p.y*1.1-t*.12,p.x>0.?3.:9.))+.14*vn(vec2(p.y*4.3+t*.3,p.x>0.?5.:1.)), e1=ed0(p)-wa, e2=p.y-.13-.16*vn(vec2(p.x*1.4+t*.15,2.))-.10*vn(vec2(p.x*5.-t*.2,7.)), ew=min(e1,e2); vec2 fq=e1<e2?vec2(ed0(p)*9.,p.y*3.4+t*1.1):vec2(p.x*4.+t*.12,(p.y-.13)*10.-t*.35); float fo=smoothstep(.16,-.10,ew)*smoothstep(.40,.68,vn(fq)*.5+vn(fq*2.3+4.)*.3+vn(fq*5.1)*.2); c*=mix(1.,.72,smoothstep(.40,.0,ew)); c=mix(c,vec3(.060,.076,.080)+hikari*.10,fo*.55*(.35+.65*g)); } }
  // 上の水面の線と、割れ目のふち（太さの変わる、丸い水の縁）
  float nz=vn(p*vec2(3.4,2.4)+vec2(0.,-t*.7)), n8=vn(p*vec2(11.,8.)+vec2(0.,-t*1.3)); float li=(1.-smoothstep(.0,.018+px*1.4,up))*.60+(1.-smoothstep(.0,.20,up))*.12+(1.-smoothstep(.0,.010+.05*nz*n8*2.+px,abs(dw-.02)))*(.20+.55*smoothstep(.35,.7,nz*.6+n8*.4)); c=mix(c,(vec3(.105,.125,.128)+hikari*.12)*(.6+.7*n8),clamp(li,0.,.8)); if(!ana) c*=mix(.50,1.,smoothstep(.0,.30,dw)); else c*=.55+.45*smoothstep(0.,-.30,dw);
  c=applyFog(c,vFogW);
  /* 遠くから（68m から移り、160m より先）：暗い奥行きの上に、空が薄く映る水。前は霞に溶けて気づかれないので青緑を一面に足していたが、作りかけの四角い板に見えた（docs/94 §69）。上ほど空を映し、奥の三つの窓がにじみ、縁は石の陰へ溶ける。明るさの差で気づかせ、彩りには頼らない */
  { float md=ura?0.:smoothstep(24.,58.,L); if(md>.001){ float l8=dot(c,vec3(.3,.6,.1)), e8=ed0(p); vec3 c8=mix(vec3(l8)*vec3(.97,1.,1.02),c,.45)*mix(.30,.88,smoothstep(.0,1.3,e8+(vn(vec2(p.y*.9+t*.1,p.x>0.?3.:9.))-.5)*.7))*mix(.72,1.06,smoothstep(2.,11.,p.y)); c=mix(c,c8,md); } /* 中ほど：元の水のまま、彩りを半分以下に、縁は石の陰へ */
    float tk=smoothstep(68.,160.,L)*(1.-smoothstep(500.,700.,L)); if(tk>.001&&!ura){ float y9=clamp(p.y/11.35,0.,1.), m1=vn(vec2(p.x*.34+2.,p.y*.62-t*.13)), m2=vn(vec2(p.x*.95-t*.06,p.y*1.7-t*.24)), mu=.35+.85*m1+.45*(m2-.5); vec3 sk=atmos(normalize(vec3(-D.x*.3,.10+.30*y9,.9))), hk=mix(vec3(dot(hikari,vec3(.3,.6,.1))),hikari,.55);
    float x9=abs(p.x+(m2-.5)*.5), wn=exp(-x9*x9*1.1)+.55*exp(-(x9-2.3)*(x9-2.3)*1.6); wn*=smoothstep(.10,.50,y9)*(1.-smoothstep(.72,.95,y9));
    vec3 f9=soko*2.5+vec3(.010,.013,.014)+mix(vec3(dot(sk,vec3(.3,.6,.1))),sk,.5)*mix(.7,1.,smoothstep(90.,210.,L))*(.05+.34*y9*y9)*mu+hk*wn*mix(.16,.40,smoothstep(90.,210.,L))*(.45+1.1*m2); f9*=mix(.18,1.,smoothstep(.0,1.5,ed0(p)+(m2-.5)*.5))*mix(.45,1.,smoothstep(.0,1.6,p.y)); f9+=sk*.16*exp(-up*3.2); /* 上の縁の水面 */
    c=mix(c,mix(f9,applyFog(f9,vFogW),.45),tk); } }
  gl_FragColor=vec4(c*a,a); }` });
    const o = this.men = new THREE.Mesh(g, m); o.renderOrder = 7; o.frustumCulled = true; this.add(o);
    // 床へ滲み出した水：濡れて暗く、戸の光と空を映す
    /* 敷居の石は 14cm 高く、手前 3.1m で段になる */ const yk = new THREE.BufferGeometry(); { const Q = [[-.05, .160], [3.07, .160], [3.13, .055], [5.1, .050]], A = [], J = []; Q.forEach(([z, y], i) => { A.push(-4.6, y, z - 2.3, 4.6, y, z - 2.3); if (i) J.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }); yk.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); yk.setIndex(J); yk.computeBoundingSphere(); } const m2 = new THREE.ShaderMaterial({ name: 'mizuto-yuka', ...blend, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: { ...U, k9: this.k9 = { value: 1 } }, vertexShader: VS.replace('uniform vec4 oki; ', ''), fragmentShader: `#define USE_FOG\n#define STANDARD
${THREE.ShaderChunk.fog_pars_fragment}
${KYOTSU} uniform float k9;
void main(){ vec2 q=vL.xz+vec2(0.,2.3); float r=q.y/(2.1+1.5*vn(vec2(q.x*.55+9.,3.))+.8*vn(vec2(q.x*1.9,7.))), s=abs(q.x)/4.45, n=vn(q*vec2(1.1,1.6)+5.)*.6+vn(q*4.3)*.4, w=(1.-smoothstep(.55,1.,r+(n-.5)*.5))*(1.-smoothstep(.80,.97,s+(n-.5)*.16))*k9; if(w<.01) discard; float px=max(length(dFdx(q)),length(dFdy(q))), f=1.-smoothstep(.03,.15,px); vec2 g=vec2(vn(q*2.6+vec2(0.,-t*.5))-vn(q*2.6+vec2(.2,-t*.5)),vn(q*2.3+vec2(4.,-t*.6))-vn(q*2.3+vec2(4.,.2-t*.6)))*.35*f; vec3 V=normalize(cameraPosition-vFogW), N=normalize(vec3(g.x,1.,g.y)), R=reflect(-V,N); float F=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),5.); vec3 sk=atmos(vec3(R.x,abs(R.y),R.z)); float tz=-q.y/min(R.z,-.02), hy=R.y*tz, hx=q.x+R.x*tz; /* 戸の脇は石の抱きが映るので暗い。空は、戸より高い所を映す時だけ */ float to=(1.-smoothstep(3.9,4.7,abs(hx)))*(1.-smoothstep(taka-.4,taka+.4,hy)), so=smoothstep(12.,20.,hy); sk=mix(vec3(.030,.028,.026),sk*.5,R.z<-.02?so:1.); sk=mix(sk,soko*2.6+hikari*(.05+.09*vn(vec2(hx*.6,hy*.5-t*.3))),R.z<-.02?to:0.); vec3 c=sk*F*1.1*w+hikari*.022*w*(1.-smoothstep(0.,1.8,q.y)); float a=w*mix(.58,.72,F); c=applyFog(c/max(a,.01),vFogW)*a; gl_FragColor=vec4(c,a); }` });
    // 石の抱き：水に接した所は、細く濡れて暗い
    { const A = [], J = []; for (const s of [-1, 1]) { const o = A.length / 3; for (const [y, w] of [[.14, 4.262], [10.1, 4.252], [10.9, 4.09], [11.45, 3.89]]) A.push(s * w, y, .01, s * w, y, .13); for (let i = 0; i < 3; i++) { const a = o + i * 2; J.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g3.setIndex(J); g3.computeBoundingSphere();
      const m3 = new THREE.ShaderMaterial({ name: 'mizuto-ishi', ...blend, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: U, vertexShader: VS.replace('uniform vec4 oki; ', ''), fragmentShader: `#define USE_FOG\n#define STANDARD
${THREE.ShaderChunk.fog_pars_fragment}
${KYOTSU}
void main(){ float n=vn(vL.yz*vec2(2.3,3.))*.6+vn(vL.yz*vec2(8.,9.))*.4, e=.10+.34*n+.03*sin(t*.9+vL.y), a=(1.-smoothstep(e*.55,e,vL.z))*(1.-smoothstep(taka-.05,taka+.16,vL.y))*.40; if(a<.01) discard; gl_FragColor=vec4(applyFog(vec3(.024,.029,.029),vFogW)*a,a); }` }); const o3 = this.ishi = new THREE.Mesh(g3, m3); o3.renderOrder = 6; this.add(o3); }
    const o2 = this.yuka = new THREE.Mesh(yk, m2); o2.position.set(0, 0, 2.3); o2.renderOrder = 6; this.add(o2);
  }
  // くぐる瞬間。p：主人公の場所。水が体の幅に割れ、過ぎると閉じる
  wareru(p) { this.w9 = 0; this.wx = Math.max(-3.6, Math.min(3.6, p.x - this.position.x)); }
  // off：主が葬られた。水位が下がりきったら消える
  tick(dt, p, c, off) {
    this.k += ((off ? 0 : 1) - this.k) * Math.min(1, dt * 1.1); const U = this.U; U.taka.value = 11.35 * this.k; this.k9.value = Math.min(1, this.k * 2); const D = this.position.distanceTo(c); this.visible = this.k > .02 && D < 720; /* 遠景の合成形には閉じた戸が焼いてある（約560m で本物に替わる）ので、その先まで水で隠す */ this.yuka.visible = this.ishi.visible = D < 200; if (!this.visible) return;
    const x = p.x - this.position.x, z = p.z - this.position.z, d = Math.hypot(Math.max(0, Math.abs(x) - 4.2), z), v = z > 0 && Math.abs(p.y - this.position.y) < 6 ? 1 - Math.min(1, Math.max(0, (d - 1.6) / 6.5)) : 0; this.n += (v - this.n) * Math.min(1, dt * 3); U.hito.value.set(Math.max(-4.2, Math.min(4.2, x)), 1.1, this.n * this.n * (3 - 2 * this.n), 0);
    if (this.w9 >= 0) { this.w9 += dt; const s = this.w9; U.wari.value.set(this.wx, .95, Math.min(1, s / .22) * (1 - Math.min(1, Math.max(0, (s - .55) / .5))), s); if (s > 1.4) { this.w9 = -1; U.wari.value.set(0, .95, 0, 0); } }
  }
}
