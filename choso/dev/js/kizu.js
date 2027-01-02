// 当たりの見え方（docs/33 §10）。体の材質に足す「刃の当たった所の光・布と鎧に残る染み・霜」と、飛ぶ筋・粒・火花・欠片、地面の跡
//   描く命令は二つ（飛ぶ物で一つ、地面の跡で一つ）。どちらも決まった数の使い回しで、当たりの度に物は作らない
import { THREE, G as G9 } from './engine.js';
import { LIT } from './kemuri.js';
let KZ9 = 0;
const V3 = THREE.Vector3, V4 = THREE.Vector4, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x));
export const HN = 6; // 一体に残る染みの数

// ---------- 体の材質 ----------
const DECL = `uniform vec4 uHit[${HN}],uHd[${HN}],uInk,uHL; uniform float uHn,uHr;\n`;
// 染み：初めの姿の座標に置くので、体が動いてもずれない。刃の向きへ長く、縁は欠け、濡れた物は下へ垂れる。霜：凍っている間だけ
const STAIN = `vec3 dc0=diffuseColor.rgb;
 if(uHn>.5){ float n0=vn(vRP.xy*31.+vRP.z*17.)*.62+vn(vRP.zy*83.+vRP.x*29.)*.38, n1=vn(vec2(vRP.x*74.+vRP.z*31.,vRP.z*66.-vRP.x*23.)+7.), q=0., e=0.;
  for(int i=0;i<${HN};i++){ vec4 h=uHit[i]; if(h.w<=0.) continue; vec3 p=vRP-h.xyz; if(dot(p,p)>h.w*h.w*12.) continue; float l=dot(p,uHd[i].xyz), c=length(p-uHd[i].xyz*l)/h.w, d=length(vec2(l*.40/h.w,c)), k=uHd[i].w;
   q=max(q,k*smoothstep(1.,.62,d+(n0-.42)*1.15)); e=max(e,k*smoothstep(.17,.05,c+(n0-.5)*.12)*smoothstep(1.75,1.1,abs(l)/h.w));
   if(uHn<1.5&&p.y<0.) q=max(q,k*.9*smoothstep(.56,.70,n1)*smoothstep(1.,.75,-p.y/(h.w*(1.+2.2*n1)))*smoothstep(1.,.6,length(p.xz)/h.w)); }
  diffuseColor.rgb=mix(diffuseColor.rgb,uInk.rgb*(.75+.5*n0),q*.93); diffuseColor.rgb*=1.-.55*e; roughnessFactor=mix(roughnessFactor,uInk.w,q*.9); metalnessFactor*=1.-q*.85; }
 if(uFlash>.02){ float n2=vn(vRP.xy*23.+vRP.z*13.)*.6+vn(vRP.zy*61.)*.4; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.58,.62),smoothstep(.30,.62,n2)*min(.62,uFlash*2.8)); }
`;
// 当たった所の光：半径 25cm・2コマ。体の色に掛けるだけなので、布や鎧の柄と面の向きが残る
const LIGHT = `if(uHL.w>0.){ float d=length(vRP-uHL.xyz)*uHr, k=smoothstep(1.,.12,d)*uHL.w; totalEmissiveRadiance+=(dc0*vec3(1.,.84,.62)*2.6+.03)*k*(.30+.70*max(0.,dot(normal,normalize(vViewPosition)))); }`;
const mkU = () => { const z = () => [...Array(HN)].map(() => new V4()); return { uHit: { value: z() }, uHd: { value: z() }, uInk: { value: new V4(.05, .007, .006, .22) }, uHL: { value: new V4() }, uHn: { value: 0 }, uHr: { value: 4 } }; };
/** 材質の書き換えの最後に呼ぶ。vRP（初めの姿の座標）と uFlash を先に用意しておくこと */
export function hitSkin(s, B) { Object.assign(s.uniforms, B.hu ??= mkU()); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DECL).replace('#include <normal_fragment_begin>', STAIN + '#include <normal_fragment_begin>').replace('#include <lights_fragment_begin>', LIGHT + '\n#include <lights_fragment_begin>'); }

// ---------- 相手の中身 ----------
//   ink 体の染み [色, 粗さ]、dry 垂れない、drop 地面の跡に掛ける色、liq 飛ぶ液、thin 混じる潮、chip 欠片、dust 粉、fire 火花の割合、R 染みの大きさ
//   飛ぶ物の色は光を受けないので、日なたの画の明るさ（撮った画で約4倍）を見込んで暗く置く
const N = {
  niku: { ink: [.050, .006, .005, .20], drop: [.24, .050, .040], liq: [.088, .0055, .0042], few: .5, omo: 1 },
  shio: { ink: [.60, .59, .55, .92], dry: 1, drop: [.62, .60, .56], liq: [.144, .156, .156], few: .05, chip: [.42, .41, .385], dust: [.208, .204, .192], R: .9 },
  tetsu: { ink: [.46, .43, .39, .34], dry: 1, chip: [.040, .038, .036], fire: 1, R: .55 },
  koori: { ink: [.60, .70, .76, .14], dry: 1, drop: [.70, .76, .80], liq: [.168, .200, .216], few: .3, chip: [.200, .256, .288], dust: [.200, .228, .240], R: .8 },
  kara: { ink: [.055, .045, .040, .30], drop: [.52, .50, .46], liq: [.096, .104, .100], few: .55, chip: [.120, .084, .060], fire: .2, R: .8 },
  hai: { ink: [.014, .013, .013, .95], dry: 1, chip: [.020, .018, .017], dust: [.040, .038, .036], fire: .55 },
  doro: { ink: [.050, .038, .027, .32], drop: [.42, .35, .28], liq: [.024, .018, .013], chip: [.044, .032, .023], R: 1.15 },
  ki: { ink: [.27, .19, .115, .8], dry: 1, chip: [.120, .084, .050], sliver: 1, dust: [.088, .072, .052], liq: [.060, .052, .032], few: .2, R: .8 },
  mizu: { ink: [.060, .066, .062, .12], drop: [.40, .46, .47], liq: [.052, .064, .068], few: .8, omo: 1 }, /* 溜めた水だけ（満ち腹） */
  sumi: { ink: [.006, .006, .010, .12], drop: [.16, .16, .19], liq: [.004, .004, .006], thin: [.080, .088, .096], mist: [.008, .008, .010], R: 1.2 },
  hone: { ink: [.50, .46, .36, .7], dry: 1, chip: [.250, .215, .155], big: 1.5, dust: [.150, .138, .115], R: .7 },
  ishi: { ink: [.30, .28, .25, .85], dry: 1, chip: [.108, .100, .090], dust: [.120, .112, .100], fire: .45, R: .7 }
};
const KIND = [['hone', /^bonesnake|^ribwalker|honeban$/], ['ishi', /^(statue|obsidian|cliffeater|pillarmonk|golem)|_iwa/], ['shio', /salt(?!eater)|shio_melt/], ['koori', /ice|icicle|rime|frost/], ['tetsu', /^(knight|chamberknight|elite_iron|chainworm|cagebird|boss_ashi_kaneo|boss_oldrek)$/], ['kara', /crab|kani|slagcrab|panfrog|tubeworm|^coral/], ['hai', /^(ash(?!i)|ember|cinder|fire)/], ['doro', /doro|tsubo/], ['ki', /root|reed/], ['sumi', /^(sumi|potocto)/]], KC = new Map();
/** 相手の体の中身。敵が f.naka を持てばそれを使う */
export function naka(f) { if (f.naka) return f.naka; const o9 = f.def?.own ?? '', k = o9 + '|' + (f.kind ?? '') + (f.metal ? '+' : ''); let r = KC.get(k); if (!r) KC.set(k, r = (o9 && KIND.find(q => q[1].test(o9)) || KIND.find(q => q[1].test(f.kind ?? '')))?.[0] ?? (f.metal ? 'tetsu' : 'niku')); return r; }

// 光を受ける物の色（kemuri.js の飛沫と粉に使う）
const ALB = { niku: [.044, .0032, .0025], shio: [.62, .63, .61], koori: [.64, .73, .80], kara: [.36, .37, .34], doro: [.115, .085, .058], ki: [.22, .18, .11], sumi: [.016, .016, .024], tetsu: [.20, .18, .16], hai: [.10, .095, .09], ishi: [.36, .33, .29], hone: [.52, .48, .38] };
// ---------- 飛ぶ物 ----------
const ZAI = { wood: 'ki', iron: 'tetsu', salt: 'shio', shell: 'kara' }; // 床の材（audio.js の floorOf）→ 中身
const NP = 360, ND = 40, FLASH = 2.4 / 60; // 飛ぶ物・地面の跡の数、光の長さ
// 種類：0 液の筋と粒 1 欠片 2 もやと粉 3 火花 4 刃の通った線
const FV = () => `attribute vec4 aP,aV,aC; uniform float uPx; varying vec2 q; varying vec4 vC; varying float vT,vS,vR;
${LIT()}
void main(){ float ty=floor(aV.w+.001), sd=fract(aV.w+.001); vec4 m=viewMatrix*vec4(aP.xyz,1.); vec3 s=(viewMatrix*vec4(aV.xyz,0.)).xyz; float px=-m.z*2./(projectionMatrix[1][1]*uPx), w=max(aP.w,px*(ty==3.?.95:.62)), L=length(s.xy); if(ty==5.) w=max(w,L*.30);
 vec2 ax=L>1e-4?s.xy/L:vec2(1.,0.), p=position.xy; float hl=max(w,L*.5); if(ty==1.||ty==2.){ float a=sd*6.283; ax=vec2(cos(a),sin(a)); hl=ty==1.?w*(1.+length(s)):w; }
 m.xy+=ax*p.x*hl+vec2(-ax.y,ax.x)*p.y*w; if(ty==0.||ty==3.) m.xy-=ax*(hl-w); if(ty==5.) m.xy+=ax*hl*.86; if(ty>=4.) m.xyz*=1.-.38/length(m.xyz); else m.xyz*=1.-.05/length(m.xyz);
 q=p; vC=aC; if(ty<2.5){ vec3 U9=vec3(0.,1.,0.), l9=hiFx()*sunVis(aP.xyz,U9)*.26+giLight(aP.xyz,U9,U9)*.318+lampLight(aP.xyz,U9)*.5; vec3 r9=l9/vec3(1.35,.95,.72); vC.rgb*=clamp(mix(vec3(dot(r9,vec3(.34,.48,.18))),r9,.12),vec3(.16),vec3(1.5)); } vC.a*=clamp(aP.w/w,.45,1.); vT=ty; vS=sd; vR=hl/w; gl_Position=projectionMatrix*m; }`;
const FF = `varying vec2 q; varying vec4 vC; varying float vT,vS,vR; float h1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
void main(){ float u=q.x, v=q.y, a=0., op=1.; vec3 c=vC.rgb;
 if(vT<.5){ float e=(1.-u)*vR, k=mix(.10,1.,smoothstep(-1.,.9,u))*sqrt(clamp(e*(2.-min(e,1.)),0.,1.)); k=vR<1.3?sqrt(max(0.,1.-u*u)):k; k*=.80+.4*n1(vec2(u*vR*1.7+vS*40.,vS*9.)); a=smoothstep(1.,.55,abs(v)/max(k,.02)); if(vR>3.) a*=mix(1.,smoothstep(.26,.44,n1(vec2(u*vR*.75+vS*53.,vS*23.))),smoothstep(3.,6.,vR)); c=c*(.8+.5*vS)+.035*smoothstep(.42,.0,abs(v/max(k,.02)-.38))*smoothstep(-.4,.7,u); }
 else if(vT<1.5){ float d=0.; for(int i=0;i<5;i++){ float t=float(i)*1.2566+vS*3.; d=max(d,dot(q,vec2(cos(t),sin(t)))*(.92+1.05*h1(vec2(float(i),floor(vS*89.))))); } a=smoothstep(.98,.84,d); c*=.62+.75*smoothstep(-.3,.5,v+u*.5); }
 else if(vT<2.5){ float r=length(q)+(n1(q*2.3+vS*31.)-.5)*.7; a=smoothstep(1.,.15,r)*(.35+.9*n1(q*4.+vS*17.)); }
 else if(vT<3.5){ float k=mix(.15,1.,smoothstep(-1.,.8,u)); a=smoothstep(1.,.2,abs(v)/k)*smoothstep(-1.,.2,u)*(1.-smoothstep(.85,1.,u)*.6); op=.82; c*=mix(vec3(1.,.42,.16),vec3(1.),smoothstep(-.2,.9,u)); }
 else if(vT>4.5){ float X=(u+.86)*vR, R=length(vec2(X,v)), g=atan(v,X), s=n1(vec2(g*13.+vS*50.,vS*19.))*.55+n1(vec2(g*37.+vS*31.,3.))*.45, E=1.86*vR; a=smoothstep(.46,.80,s)*smoothstep(s*1.35*E,0.,R)*smoothstep(.70,.05,abs(g))*.9+exp(-R*R*(120.+160.*s))*1.6; a*=smoothstep(1.,.72,abs(v))*smoothstep(1.,.6,u); c*=mix(1.,.45,smoothstep(.0,.7*E,R)); op=0.; }
 else { float t=1.-u*u; a=pow(max(0.,1.-abs(v)/max(t,.02)),1.6)*smoothstep(0.,.5,t); op=0.; }
 a*=vC.a; if(a<.004) discard; gl_FragColor=vec4(c*a,a*op); }`;
const DV = () => `attribute vec4 aP,aN,aC; varying vec2 q; varying vec4 vC; varying float vS; varying vec3 vW; flat varying vec3 vE; flat varying float vU;
${LIT()}
void main(){ { vec3 u=vec3(0.,1.,0.), w=aP.xyz+u*.05; vU=sunVis(w,u); vE=giLight(w,u,u)*.318; } vec3 n=normalize(vec3(aN.x,1.,aN.y)), d=normalize(vec3(cos(aN.z),0.,sin(aN.z))), t=normalize(d-n*dot(d,n)), b=cross(n,t); q=position.xy; vC=aC; vS=fract(aP.x*3.7+aP.z*5.3); vW=aP.xyz+n*.012+(t*q.x*aN.w+b*q.y)*aP.w; vec4 m=viewMatrix*vec4(vW,1.); m.xyz*=1.-.02/length(m.xyz); gl_Position=projectionMatrix*m; }`;
const DF = () => `varying vec2 q; varying vec4 vC; varying float vS; varying vec3 vW; flat varying vec3 vE; flat varying float vU;
${LIT()}
float h1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float tsubu(vec2 g,float t){ vec2 i=floor(g), f=fract(g)-.5-(vec2(h1(i),h1(i+9.))-.5)*.55; return step(t,h1(i+3.))*smoothstep(.24,.15,length(f)/(.30+.95*h1(i+5.))); }
void main(){ vec2 s=vec2(vS*71.,vS*37.); float n=n1(q*3.1+s)*.6+n1(q*8.+s)*.4, r=length(q), a=smoothstep(.42,.34,r+(n-.5)*.42); a=max(a,tsubu(q*4.3+s,.50)*smoothstep(.98,.60,r)); a=max(a,tsubu(q*8.6+s.yx,.62)*smoothstep(1.,.70,r)); a*=vC.a; if(a<.01) discard;
 float lo=min(vC.r,min(vC.g,vC.b)); vec3 L=hiFx()*vU*.28+vE; vec3 V=normalize(cameraPosition-vW), N=normalize(vec3((n1(q*6.+s)-.5)*.35,1.,(n1(q*6.+s+7.)-.5)*.35)), R=reflect(-V,N); float f=.03+.16*pow(1.-clamp(dot(N,V),0.,1.),5.), wet=smoothstep(.45,.9,a)*smoothstep(.5,.2,lo);
 vec3 c=(vC.rgb-lo)*.17*L*a+wet*(vE*f*.9+vec3(5.2,3.4,1.9)*vU*.5*pow(max(dot(R,SUN),0.),90.)); gl_FragColor=vec4(c,mix(1.,max(.03,lo*1.15-.06),a)); }`;
const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
const a = new V3(), b = new V3(), c = new V3(), mv = new V3(), UP = new V3(0, 1, 0), ZERO = new V3(), M = new THREE.Matrix4(), I = [], Lp = [];

export class Kizu {
  constructor(scene, R, W, wet, yuka) {
    this.R = R; this.W = W; this.wet = wet; this.yuka = yuka; this.p = []; this.free = [...Array(NP)].map(() => ({ x: 0, y: 0, z: 0, u: 0, v: 0, w: 0 })); this.lit = new Set(); this.fade = new Set();
    const mk = (n, k, m, o) => { const g = quad(), A = k.map(q => { const t = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(q, t); return t; }), h = new THREE.Mesh(g, m); h.frustumCulled = false; h.renderOrder = o; scene.add(h); return { g, A, h }; };
    this.F = mk(NP, ['aP', 'aV', 'aC'], new THREE.ShaderMaterial({ name: 'kizu-tobu', transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false, side: THREE.DoubleSide, defines: { STANDARD: 1, USE_FOG: 1 }, uniforms: { ...G9, uPx: { value: 800 } }, vertexShader: FV(), fragmentShader: FF }), 11);
    this.D = mk(ND, ['aP', 'aN', 'aC'], new THREE.ShaderMaterial({ name: 'kizu-ato', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, uniforms: { ...G9 }, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, defines: { STANDARD: 1, USE_FOG: 1 }, vertexShader: DV(), fragmentShader: DF() }), 6); this.dn = 0; this.da = new Float32Array(ND).fill(1e9); this.dq = 0;
  }
  // 一つ飛ばす。t 種類、w 半分の幅 m、L 寿命、o: g 重さ d 空気の抵抗 st 伸び（秒）al 濃さ dr 地面の跡の色 ln 細長さ bo 跳ねる gw 広がり
  add(p, v, t, w, col, L, o = {}) { const cp = this.R?.cam?.position; if (cp && t !== 4) { const z = cl(Math.hypot(cp.x - p.x, cp.y - p.y, cp.z - p.z) / 4.6, 1, 2.3); w *= t === 5 ? z : t === 0 ? z ** .62 : z ** .9; } let q = this.free.pop(); if (!q) { q = this.p[this.k = ((this.k ?? 0) + 1) % this.p.length]; } else this.p.push(q); q.x = p.x; q.y = p.y; q.z = p.z; q.u = v.x; q.v = v.y; q.w = v.z; q.t = t; q.r = w; q.c = col; q.l = q.L = L; q.g = o.g ?? -9.8; q.d = o.d ?? 1; q.st = o.st ?? .022; q.al = o.al ?? 1; q.dr = o.dr; q.ln = o.ln ?? 0; q.bo = o.bo; q.gw = o.gw ?? 0; q.s = Math.random(); q.sp = o.bo ? rnd(-3, 3) : 0; { const e = t >= 4 || t === 2 ? 0 : rnd(0, .030); q.x += v.x * e; q.y += v.y * e; q.z += v.z * e; } q.y0 = o.y0 ?? -1e9; q.nw = 1; return q; }
  /** 刃の通った線。当たった事を最初に伝える。細く、4コマで消える */
  line(p, d, len, k = 1) { this.fx?.yugami(p, .15, .55 + .4 * k, .0028 * k, .13); /* 強いと、体に灰色の丸い板が貼り付いて見えた */ this.add(p, a.copy(d).multiplyScalar(len * .52), 4, .0035 + .0025 * k, [.85 * k, .78 * k, .68 * k], .042, { g: 0, d: 0, st: 1 }); }
  /** 向き d（刃の進む側）へ、切り口から外（n は相手の奥への向き）へ、扇に飛ばす */
  fan(o, d, n, s0, s1, sp = .34) { return o.copy(d).multiplyScalar(.80).addScaledVector(n, -.18).addScaledVector(UP, .16).add(b.set(rnd(-1, 1), rnd(-.8, 1), rnd(-1, 1)).multiplyScalar(sp)).normalize().multiplyScalar(rnd(s0, s1)); }
  /** 中身 k を、量 n で飛ばす */
  burst(p, d, n, num, k = 'niku', lv = 0) {
    const q = N[k], y0 = this.W.ground?.(p.x, p.z, p.y) ?? -1e9, big = 1 + lv * .22, X = this.fx, al9 = ALB[k] ?? ALB.ishi; let j = 0; if (X && num > 6) { if (q.liq && !q.omo && (q.few ?? 1) > .24) X.chi(p, a.copy(d).multiplyScalar(.85).addScaledVector(n, .22).addScaledVector(UP, .12).normalize().clone(), al9, big * (q.few ? .8 : 1.05), q.mist ? 1 : 0); if (q.dust || q.chip) X.kona(p, a.copy(d).multiplyScalar(.6).addScaledVector(n, -.5).clone(), al9, big * (q.dust ? 1 : .6)); if (q.fire > .3) X.hikari(p, [1, .58, .24], 2.6 * big, 1.8, .07); }
    if (q.omo) this.suji(p, d, n, num * q.few, q, lv, y0, big); const liq = q.liq && !q.omo ? Math.round(num * (q.few ?? 1)) : 0; if (q.omo && num > 6) for (let i = 0, m = Math.round(num * 1.3); i < m; i++) { const h = i < m * .42; this.add(p, this.fan(a, d, n, h ? 4.5 : 1.8, (h ? 11 : 7.5) * big, h ? .30 : .55), 0, (h ? rnd(.0046, .0094) : rnd(.0048, .0135)) * big, q.liq, h ? rnd(.16, .30) : rnd(.38, .80), { d: h ? 2.2 : 1, g: h ? -5 : -11, st: h ? rnd(.040, .070) : rnd(.012, .024), al: .97, y0, dr: !h && j++ < 3 + lv ? q.drop : 0 }); } if (q.omo && num > 6) for (let i = 0; i < 3 + lv; i++) { const o = this.fan(a, d, n, 1.2, 3.4, .45); this.add(c.copy(p).addScaledVector(d, rnd(0, .12)), o, 2, rnd(.05, .10) * big, [.115, .010, .008], rnd(.16, .30), { g: -1.5, d: 4, al: rnd(.50, .74), gw: rnd(.7, 1.3) }); } for (let i = 0; i < liq; i++) { const f = i / liq, thin = q.thin && i % 5 === 4, col = thin ? q.thin : q.liq, al = thin ? .4 : .96; if (f < .56) this.add(p, this.fan(a, d, n, 3.0, 10.5 * big, .34), 0, rnd(.012, .024) * big, col, rnd(.18, .36), { d: 2.6, st: .034, al }); else if (f < .74) this.add(p, this.fan(a, d, n, 2.4, 6 * big, .20), 0, rnd(.027, .047) * big, col, rnd(.18, .32), { d: 1.4, st: .062, al }); else this.add(p, this.fan(a, d, n, 1.4, 4.8, .50), 0, rnd(.013, .025) * big, col, 1.3, { d: .5, st: .030, al, y0, dr: q.drop && j++ < 3 + lv ? q.drop : 0 }); }
    if (q.chip) { const m = Math.round(num * (k === 'tetsu' ? .15 : .55)); for (let i = 0; i < m; i++) this.add(p, this.fan(a, d, n, 1.4, 6 * big, .55), 1, rnd(.010, .027) * big * (q.sliver ? .65 : q.big ?? 1), q.chip, rnd(.5, 1.5), { d: .7, ln: q.sliver ? rnd(1.6, 4) : rnd(0, .7), bo: 1, y0 }); }
    if (q.fire) { const m = Math.round(num * q.fire * 1.4); for (let i = 0; i < m; i++) this.add(p, this.fan(a, d, n, 2.5, 11 * big, .42), 3, rnd(.0045, .0085) * big, i % 3 ? [7, 3.6, 1.2] : [9, 6.4, 3.4], rnd(.12, .42), { d: 2.2, st: .026, bo: 1, y0 }); }
    if (q.dust) for (let i = 0; i < 2 + lv; i++) this.add(p, this.fan(a, d, n, .6, 1.8, .4), 2, rnd(.06, .11) * big, q.dust, rnd(.24, .46), { g: -.6, d: 3, al: .42, gw: .55 });
    if (q.mist) for (let i = 0; i < 1 + (lv > 0); i++) { const o = this.fan(a, d, n, 1.6, 2.6, .2); o.y = Math.min(o.y, 0); this.add(c.copy(p).addScaledVector(d, .06), o, 2, .045 * big, q.mist, .075, { g: 0, d: 2, al: .20, gw: .9 }); }
  }
  /** 血の出方：刃の通った線に沿う、つながった細い一筋（脈を打って太り、先で切れて粒になる）と、周りの大きさの不揃いな粒 */
  suji(p, d, n, num, q, lv, y0, big) {
    const v = new V3().copy(d).multiplyScalar(.92), nl = Math.min(1, n.length()); if (nl > .3) { /* 斬りは、画の横へ抜ける（縦に斬った血が、斬った者の背に隠れて一滴も見えなかった） */ const E = this.R.cam?.matrixWorld.elements, l = new V3(n.z, 0, -n.x).normalize(); let g = d.x * l.x + d.z * l.z; if (E) { const r = l.x * E[0] + l.z * E[2], m = G9.uBl.value[2], w = (p.x - m.x) * E[0] + (p.z - m.z) * E[2]; /* 斬った者の体から見て、傷の在る側へ */ if (Math.abs(g) < .40) g = Math.sign(r * w) || g; } { const c9 = v.dot(l); v.addScaledVector(l, -c9).multiplyScalar(.62).addScaledVector(l, Math.sign(g) * 1.0); } v.addScaledVector(n, -.10); v.normalize(); v.y = Math.max(v.y, .10); } v.addScaledVector(UP, .10 + .14 * nl).normalize(); if (nl > .3) { big *= 1.15; num *= 1.35; } /* 斬りは遠目でも読める太さに。致命の一筋は細いまま */ const T = (.045 + .03 * lv) * Math.min(1.3, .5 + num / 40); (this.sj ??= []).push({ h9: p.hone9, l9: p.loc9, x: p.x, y: p.y, z: p.z, d: v, t: 0, T: p.hone9 ? T * Math.min(2.2, .55 + .55 * (p.sc9 ?? 1)) : T, v: (3.0 + lv * .8) * (1 + .30 * n.length()), q, y0, big, s: rnd(0, 99), k: 0 }); if (this.sj.length > 8) this.sj.shift();
    const h = this.hoso ?? .30; for (let i = 0, m = Math.round(num * .55); i < m; i++) { const r = Math.random(), e = r * r * r; a.copy(v).addScaledVector(b.set(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)), h * (1.3 - e)).normalize().multiplyScalar(rnd(.7, 3.6) * (1.1 - .5 * e) * (1 + .3 * n.length())); this.add(p, a, 0, (.0022 + .0110 * e) * big, q.liq, rnd(.45, .85), { g: -12, d: rnd(.6, 1.4), st: rnd(.005, .020), al: .96, y0, dr: i < 3 + lv || e > .4 ? q.drop : 0 }); }
  }
  sujiStep(dt) {
    for (let i = this.sj.length - 1; i >= 0; i--) { const s = this.sj[i]; if (s.h9) { s.h9.localToWorld(mv.copy(s.l9)); if (mv.distanceToSquared(s) < 1) { s.x = mv.x; s.y = mv.y; s.z = mv.z; } } for (const e = s.t + dt; s.t < e && s.t < s.T; s.t += .0032) { const u = s.t / s.T, w = .5 + .5 * Math.sin(s.t * 95 + s.s) * Math.sin(s.t * 61 + s.s * 2.3), sp = s.v * (1.18 - .85 * u) * rnd(.93, 1.07); a.copy(s.d).addScaledVector(b.set(Math.sin(s.t * 47 + s.s), Math.cos(s.t * 39 + s.s * 1.7), Math.sin(s.t * 53 + s.s * 2.9)), .055).multiplyScalar(sp); const g = e - s.t, q = this.add({ x: s.x + a.x * g, y: s.y + a.y * g, z: s.z + a.z * g }, a, 0, (.0024 + .0080 * w * w * (1 - .45 * u)) * s.big, s.q.liq, rnd(.45, .75), { g: -12, d: rnd(.75, 1.25), st: .020, al: .97, y0: s.y0, dr: s.k++ % 7 === 2 ? s.q.drop : 0 }); q.nw = 1; } if (s.t >= s.T) this.sj.splice(i, 1); }
  }
  spark(p, num = 14) { if (!p) return; num = Math.round(num * 1.6); this.fx?.hikari(p, [1, .60, .26], 1.8 + num * .09, 2.0, .08); if (num > 9) this.fx?.kona(p, UP, [.30, .27, .24], .7); const y0 = this.W.ground?.(p.x, p.z, p.y) ?? -1e9; for (let i = 0; i < num; i++) this.add(p, a.set(rnd(-1, 1), rnd(-.4, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 8)), 3, rnd(.0045, .0085), i % 3 ? [6.5, 2.2, .42] : [9, 5.2, 1.7], rnd(.14, .46), { d: 2.0, st: .036, bo: 1, y0 }); }
  /** 弾いた瞬間。e 相手の刃の向き（切っ先へ）、o 力の抜ける向き。火花は当たった点から刃に沿って裂け、根もとに 0.05 秒だけ光が開く */
  hajiki(p, e, o, k = 1) {
    if (!p) return; const y0 = this.W.ground?.(p.x, p.z, p.y) ?? -1e9; for (const s of [1, -1]) this.add(p, a.copy(e).multiplyScalar(s > 0 ? .15 * k : -.11 * k).addScaledVector(o, .05 * k), 5, .035 * k, [3.2, 2.0, .9], .040, { g: 0, d: 0, st: 1 });
    for (let i = 0, n = Math.round(38 * k); i < n; i++) { const s = i % 9 !== 4 ? 1 : -.7, far = i % 9 === 0, w = far ? .6 : .24; a.copy(e).multiplyScalar(s).addScaledVector(o, .34).addScaledVector(UP, .06).add(b.set(rnd(-1, 1), rnd(-.8, 1), rnd(-1, 1)).multiplyScalar(w)).normalize().multiplyScalar(far ? rnd(3, 7) : rnd(5, 15)); this.add(c.copy(p).addScaledVector(a, rnd(.010, .052)), a, 3, rnd(.0024, .0056), i % 3 ? [5.2, 2.2, .6] : [9, 6, 3], far ? rnd(.30, .55) : rnd(.07, .20), { d: 2.6, st: .032, bo: 1, y0 }); }
    this.fx?.hikari(p, [1, .66, .36], 6 * k, 2.4, .06); this.fx?.yugami(p, .15, .9, .010, .14);
  }
  /** 致命の突き。at 相手の胸、B 主人公の体。切っ先の抜けた側から中身が出て、剣を抜く時（step）に傷から抜ける向きへもう一度出る */
  tsuki(f, at, B, me, k0 = 1) {
    const k = naka(f), e = new V3().subVectors(B.tip, B.grip).normalize(), sc = cl(f.sc ?? 1, .7, 2.2), g = B.grip.clone().addScaledVector(e, Math.max(.3, c.subVectors(at, B.grip).dot(e))); if (g.distanceTo(at) > .45 * sc) g.copy(at); /* 傷は、刃の筋の上に */ const m9 = this.mark(f.body, g, e, e, 2, k, f), w = m9 && m9.distanceTo(g) < .30 * sc ? g.clone().addScaledVector(e, Math.min(0, c.subVectors(m9, g).dot(e))) : g.clone().addScaledVector(e, -.12 * sc); const q = w.clone().addScaledVector(e, .30 * sc); this.hoso = .10; this.burst(q, e, ZERO, Math.round(30 * k0), k, 1); this.hoso = null; const h = f.body.b?.hips; f.body.wp?.('chest', c); /* 傷は腰の骨に付け、腹の高さへ下げる（体が折れても、傷から出る） */ this.nk = { f, k, e, P: me, c: me.c, B, h, o: h ? h.worldToLocal(w.clone()) : w.clone().sub(c), dy: h ? (w.y - h.getWorldPosition(new V3()).y) * .5 : 0, t: 0, k0, b: B.tip.clone(), on: 0 };
  }
  nuku(dt) {
    const q = this.nk; q.t += dt; if (q.P.c !== q.c || q.t > 1.6) { this.nk = null; return; } const w = q.h ? q.h.localToWorld(q.o.clone()).add(new V3(0, -q.dy, 0)) : q.f.body.wp('chest', new V3()).add(q.o), s = a.subVectors(q.B.tip, w).dot(q.e), v = new V3().subVectors(q.B.tip, q.b), u = -v.dot(q.e); q.b.copy(q.B.tip); if (s > .06) q.on = 1; if (q.t < .30 || !dt) return;
    const d = v.lengthSq() > 1e-4 ? v.normalize().multiplyScalar(.7).addScaledVector(q.e, -.45).normalize() : v.copy(q.e).multiplyScalar(-1); if (s < .04 || q.t > 1.35) { const nuki = q.P.t > .93; this.nk = null; this.nk0 = { w: w.clone(), d: d.clone(), nuki }; /* 抜いた時に一度だけ大きく。相手が先に刃から離れた時は、こぼれるだけ */ if (!nuki) { d.multiplyScalar(.35); d.y -= .8; d.normalize(); } this.hoso = .22; this.burst(w, d, ZERO, Math.round((nuki ? 54 : 12) * q.k0), q.k, nuki ? 2 : 0); this.hoso = null; } else if (u > .012 && q.P.t > .93) this.burst(w, d, ZERO, Math.round(4 * q.k0), q.k, 0);
  }
  blood(p, d, num = 18, k = 'niku') { if (!p) return; const n = mv.set(0, .1, 0); if (d) n.copy(d); else n.set(rnd(-1, 1), .2, rnd(-1, 1)).normalize(); this.burst(p, Lp[0] = (Lp[0] ?? new V3()).copy(n), n, num, k, num > 32 ? 2 : num > 25 ? 1 : 0); }
  /** 体に当たった。f 相手、p 刃の点、d 刃の進む向き、n 相手の奥への向き、lv 三段 */
  hit(f, p, d, n, lv = 0, num = [28, 38, 54][lv]) {
    const k = naka(f), B = f.hitPart?.m?.b?.mesh ? f.hitPart.m.b : f.body, at = this.mark(B, p, d, n, lv, k, f) ?? p; at.sc9 = f.sc ?? 1; this.line(at, d, [.80, 1.05, 1.40][lv] * cl(f.sc ?? 1, .8, 1.5), [.75, .9, 1.15][lv]); this.burst(at, d, n, num, k, lv); return at;
  }
  /** 足が跳ね上げた草の葉・小石 */
  kakera(p, a9, n, k, q, y0) { for (let i = 0; i < n; i++) { const e = a9 + rnd(-.8, .8), v = rnd(.7, 2.6) * q, u = k === 'kusa'; this.add(p, a.set(Math.sin(e) * v, rnd(.9, 2.4) * q, Math.cos(e) * v), 1, u ? rnd(.0035, .0065) : rnd(.005, .013) * q, u ? (Math.random() < .5 ? [.085, .082, .038] : [.120, .100, .055]) : [.105, .098, .088], rnd(.5, .9), { d: u ? 2.2 : .5, g: u ? -6 : -9.8, ln: u ? rnd(3, 6) : rnd(0, .6), bo: 1, y0 }); } }
  /** 最後の一撃。体の三か所から、斬った向きへ中身が抜け、倒れるまでの間こぼれ続ける。光は足さない。飛ばすのは次の step（同じコマの終わり）。
   *  体の曲がりに合わせる口：動きの側が、同じコマのうちに f.mage = { x, y, z, k } を入れる（x,y,z は体が折れて張り出す向き・世界、k は強さ 0〜2。後のコマで変えてもよい）。
   *  抜ける場所がその側の表へ寄り、向きの半分がそちらへ傾き、量が k 倍になる。入れなければ f.nk・f.uk（打たれた向きと重さ）から、それも無ければ斬った向きのまま */
  todome(f, p, d, n) { (this.td ??= []).push({ f, k: naka(f), t: -1, e: 0, p: p.clone(), d: d.clone(), n: n.clone() }); if (this.td.length > 4) this.td.shift(); }
  mage(f) { const G = f.mage ?? (f.nk && Number.isFinite(f.nk.x) ? { x: f.nk.x, y: (f.uk?.dy ?? 0) * .3, z: f.nk.z, k: [.8, 1, 1.3][f.uk?.lv ?? 1] ?? 1 } : null); if (!G) return null; const v = new V3(G.x, G.y ?? 0, G.z); if (!(v.length() > 1e-3)) return null; return { v: v.normalize(), k: cl(G.k ?? 1, 0, 2) }; }
  todome1(s) {
    const { f, k, p, d, n } = s, q = N[k], sc = s.sc = cl(f.sc ?? 1, .8, 2.4), wet = s.wet = q.omo || (q.liq && !q.chip), G = this.mage(f), e = d.clone(); s.q = q; s.t = 0; if (G) e.lerp(G.v, .5).normalize(); e.y = Math.max(e.y, .05); s.d = e; this.fx?.yugami(p, .3, 1.8 * sc, .0050, .26);
    for (const [b9, m] of [['chest', wet ? 30 : 26], ['head', wet ? 8 : 16], ['hips', wet ? 12 : 18]]) { const w = f.body?.wp?.(b9, new V3()) ?? p.clone(); if (w.distanceTo(p) > 2.2 * sc) continue; w.lerp(p, .35); if (G) w.addScaledVector(G.v, .16 * sc); this.burst(w, e, n, Math.round(m * (G?.k ?? 1)), k, 2); }
    if (this.fx?.put && !wet) for (let i = 0; i < 3; i++) this.fx.kona(p, new V3(e.x * 2.2 + rnd(-.4, .4), .5 + i * .3, e.z * 2.2 + rnd(-.4, .4)), ALB[k] ?? ALB.ishi, 1.5 * sc);
  }
  tdStep(dt) {
    for (let i = this.td.length - 1; i >= 0; i--) { const s = this.td[i]; if (s.t < 0) this.todome1(s); const T = s.wet ? .75 : .60; s.t += dt; if (s.t > T || !s.f.body?.root?.parent) { this.td.splice(i, 1); continue; } const u = 1 - s.t / T; for (s.e += dt * (s.wet ? 60 : 85) * u; s.e > 1; s.e--) { const w = s.f.body.wp?.(s.wet ? 'chest' : ['chest', 'head', 'hips', 'armL', 'armR', 'thighL', 'thighR'][Math.random() * 7 | 0], new V3()); if (!w) break; const y0 = this.W.ground?.(w.x, w.z, w.y) ?? -1e9; w.x += rnd(-.12, .12) * s.sc; w.y += rnd(-.12, .12) * s.sc; w.z += rnd(-.12, .12) * s.sc; const G = this.mage(s.f), a9 = s.d.clone(); if (G) { a9.lerp(G.v, .6); w.addScaledVector(G.v, .12 * s.sc); } a9.multiplyScalar(rnd(.2, 1.5) * (.4 + u) * (G ? cl(G.k, .3, 1.6) : 1)); a9.y += rnd(-.4, .9) * u;
      if (s.wet) { const pu = .5 + .5 * Math.sin(s.t * 26); this.add(w, a9, 0, rnd(.003, .008 + .008 * pu) * s.sc, s.q.liq, rnd(.5, .9), { g: -11, d: .8, st: .022, al: .96, y0, dr: Math.random() < .3 ? s.q.drop : 0 }); } else if (s.q.chip) this.add(w, a9, 1, rnd(.008, .030) * s.sc * (s.q.sliver ? .7 : 1), s.q.chip, rnd(.6, 1.6), { d: .6, ln: s.q.sliver ? rnd(1.6, 4) : rnd(0, .8), bo: 1, y0 }); } }
  }
  /** 壁・物に当たった：欠片と粉。鉄は火花、木は木屑 */
  wall(p, d, k = 'ishi', num = 14) { const n = mv.copy(d).multiplyScalar(-1); n.y = .25; n.normalize(); this.burst(p, n, n, num, k, 0); }
  /** 刃の当たった壁の材。近い当たり判定の名から（stream.js の solid が n を付ける） */
  zai(p) { const L = this.W.grid?.at?.(p.x, p.z); let k = 'ishi', m = .45; const f = o => { if (o.off || p.y > o.top + .3 || p.y < o.bot - .3) return; const X = p.x - o.x, Z = p.z - o.z, e = o.r ? Math.hypot(X, Z) - o.r : Math.max(Math.abs(X * o.c - Z * o.s) - o.w, Math.abs(X * o.s + Z * o.c) - o.l); if (e < m) { m = e; k = o.n === undefined ? 'ki' : ZAI[this.yuka?.(o.n)] ?? 'ishi'; } }; if (L) for (const o of L.c) f(o); for (const o of this.W.dyn ?? []) f(o); return k; }
  /** 体に染みを残し、当たった所を光らせる。返すのは、いまの姿での体の表の点 */
  mark(B, p, d, n, lv, k, who) {
    const g = B?.mesh, S = g?.isSkinnedMesh && g.skeleton, u = S && (B.hu ??= mkU()); if (!S) return null; const G = g.geometry.attributes, P = G.position.array, X = G.skinIndex.array, Y = G.skinWeight.array, bn = S.bones.length, sc = B.scale0 ?? B.scale ?? 1; a.copy(p).addScaledVector(n, -.12); const hd = B.b?.head, ne = B.b?.clavL && hd; if (ne) a.y = Math.min(a.y, b.setFromMatrixPosition(hd.matrixWorld).y - .20 * sc);
    for (let i = 0; i < bn; i++) { const m = I[i] ??= new THREE.Matrix4(), v = Lp[i + 1] ??= new V3(); m.multiplyMatrices(S.bones[i].matrixWorld, S.boneInverses[i]).multiply(g.bindMatrix); v.ok = Math.abs(m.determinant()) > 1e-8; if (v.ok) v.copy(a).applyMatrix4(M.copy(m).invert()); }
    let q = 1e9, j = -1, w = 0; const cnt = G.position.count, st = Math.max(1, Math.floor(cnt / 1600)); for (let i = (this.k2 = ((this.k2 ?? 0) + 1) % st); i < cnt; i += st) { let e = i * 4, h = e; if (Y[e + 1] > Y[h]) h = e + 1; if (Y[e + 2] > Y[h]) h = e + 2; if (Y[e + 3] > Y[h]) h = e + 3; const v = Lp[X[h] + 1]; if (!v?.ok) continue; const x = P[i * 3] - v.x, y = P[i * 3 + 1] - v.y, z = P[i * 3 + 2] - v.z, r = x * x + y * y + z * z; if (r < q * 1.6 + .02) { /* 近い物を10個まで残し、後で本当の位置で選ぶ */ const T9 = this.k10 ??= []; T9.push([r, i, X[h]]); if (T9.length > 24) { T9.sort((a, b) => a[0] - b[0]); T9.length = 10; } if (r < q) { q = r; j = i; w = X[h]; } } }
    const hada = (i, o) => { /* その点の、いまの姿での場所 */ o.set(0, 0, 0); const z = Lp[0] ??= new V3(); for (let e = i * 4; e < i * 4 + 4; e++) if (Y[e] > 0) o.addScaledVector(z.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(I[X[e]]), Y[e] / this.yk); return o; }; this.yk = Y instanceof Uint8Array ? 255 : Y instanceof Uint16Array ? 65535 : 1;
    { let q9 = 1e9; const o = new V3(), p9 = new V3().copy(p).addScaledVector(n, -.12); if (ne) p9.y = a.y; for (const [, i, h] of (this.k10 ?? []).sort((a, b) => a[0] - b[0]).slice(0, 10)) { const l = hada(i, o).distanceToSquared(p9); if (l < q9) { q9 = l; j = i; w = h; } } this.k10 = null; }
    if (j < 0) return null; const Q = N[k]; const w9 = who ? who.kz9 ??= ++KZ9 : 0; if (u.who !== w9) { u.who = w9; /* 番号で比べる。人そのものを持つと、居なくなった最後の敵の体が残る（docs/88 §46） */ for (const h of u.uHit.value) h.w = 0; u.i = 0; } a.set(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); const i = u.i = ((u.i ?? -1) + 1) % HN, r = [.095, .125, .165][lv] * (Q.R ?? 1) * rnd(.9, 1.1) / sc; u.uHit.value[i].set(a.x, a.y, a.z, r); c.copy(d).transformDirection(M.copy(I[w]).invert()); u.uHd.value[i].set(c.x, c.y, c.z, 1); u.uInk.value.set(...Q.ink); u.uHn.value = Q.dry ? 2 : 1;
    u.uHL.value.set(a.x, a.y, a.z, [.85, 1, 1.25][lv]); u.uHr.value = sc / .25; u.lt = FLASH; this.lit.add(u); if (who?.me) { u.me = 1; this.fade.add(u); } const at9 = hada(j, new V3()), b9 = S.bones[w]; at9.hone9 = b9; at9.loc9 = b9.worldToLocal(at9.clone()); return at9; // hone9・loc9：傷の付いた骨と、その上の場所
  }
  drop(q, y) { const W = this.W; if (this.wet?.({ x: q.x, y, z: q.z }) > .01) return; const i = this.dq++ % ND, e = .1, gx = cl((W.ground(q.x - e, q.z, y + .3) - W.ground(q.x + e, q.z, y + .3)) / (2 * e), -1.2, 1.2), gz = cl((W.ground(q.x, q.z - e, y + .3) - W.ground(q.x, q.z + e, y + .3)) / (2 * e), -1.2, 1.2), v = Math.hypot(q.u, q.w), [P, Nn, C] = this.D.A; P.setXYZW(i, q.x, y, q.z, (.045 + q.r * 5.2) * rnd(.7, 1.15) * (Math.random() < .22 ? 1.7 : 1)); Nn.setXYZW(i, gx, gz, Math.atan2(q.w, q.u), 1 + Math.min(.45, v * .12)); C.setXYZW(i, ...q.dr, .9); this.da[i] = 0; this.dn = Math.max(this.dn, i + 1); this.D.g.instanceCount = this.dn; P.needsUpdate = Nn.needsUpdate = C.needsUpdate = true; }
  step(dt) {
    if (this.sj?.length) this.sujiStep(dt);
    if (this.nk) this.nuku(dt); if (this.td?.length) this.tdStep(dt);
    for (const u of this.lit) { u.lt -= dt; if (u.lt < FLASH * .5) u.uHL.value.w *= .6; if (u.lt <= 0) { u.uHL.value.w = 0; this.lit.delete(u); } }
    for (const u of this.fade) { let on = 0; for (const h of u.uHd.value) { h.w = Math.max(0, h.w - dt / 45); if (h.w > 0) on = 1; } if (!on) { u.uHn.value = 0; this.fade.delete(u); } }
    const L = this.p, [P, V, C] = this.F.A, x = P.array, y = V.array, z = C.array; this.F.h.material.uniforms.uPx.value = this.R.rt?.height ?? 800;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (!q.nw) q.l -= dt; const e = q.nw ? 0 : dt; q.nw = 0; if (q.l <= 0) { this.free.push(q); L[i] = L[L.length - 1]; L.pop(); continue; }
      q.v += q.g * e; const f = Math.exp(-q.d * e); if (q.t < 4) { q.u *= f; q.v *= f; q.w *= f; q.x += q.u * e; q.y += q.v * e; q.z += q.w * e; q.r += q.gw * e; q.s = (q.s + q.sp * e + 1) % 1; }
      if (q.y < q.y0 + .015 && q.v < 0) { if (q.bo && q.v < (q.t === 3 ? -2 : -1)) { q.v *= -.32; q.u *= .55; q.w *= .55; q.sp *= .5; q.y = q.y0 + .016; } else if (q.bo && q.t === 1) { q.u = q.v = q.w = q.g = q.sp = 0; q.y = q.y0 + .012; q.bo = 0; q.y0 = -1e9; } else { if (q.dr) { const g = this.W.ground(q.x, q.z, q.y + .5); if (Math.abs(g - q.y) < .35) this.drop(q, g); } q.l = 0; this.free.push(q); L[i] = L[L.length - 1]; L.pop(); } } }
    const n = L.length; for (let i = 0; i < n; i++) { const q = L[i], j = i * 4, s = q.t >= 4 ? 1 : q.st, k = q.l / q.L; x[j] = q.x; x[j + 1] = q.y; x[j + 2] = q.z; x[j + 3] = q.t >= 4 ? q.r * (.35 + .65 * k) : q.r; if (q.t === 1) { y[j] = q.ln; y[j + 1] = y[j + 2] = 0; } else { y[j] = q.u * s; y[j + 1] = q.v * s; y[j + 2] = q.w * s; } y[j + 3] = q.t + Math.min(.995, q.s); const al = q.al * (q.t >= 4 ? k * k : q.t === 2 ? k : q.t === 3 ? Math.min(1, k * 1.6) : Math.min(1, k * 4)); z[j] = q.c[0]; z[j + 1] = q.c[1]; z[j + 2] = q.c[2]; z[j + 3] = al; }
    if (n || this.F.g.instanceCount) for (const A of this.F.A) { A.clearUpdateRanges(); A.addUpdateRange(0, Math.max(4, n * 4)); A.needsUpdate = true; } this.F.g.instanceCount = n;
    if (this.dn) { this.dt = (this.dt ?? 0) + dt; if (this.dt > .25) { const A = this.D.A[2]; let on = 0, ch = 0; for (let i = 0; i < this.dn; i++) { const t = this.da[i] += this.dt; if (t < 32) on = 1; if (t > 22 && t < 33) { A.array[i * 4 + 3] = .9 * cl((32 - t) / 10, 0, 1); ch = 1; } } if (ch) A.needsUpdate = true; if (!on) { this.dn = this.dq = 0; this.D.g.instanceCount = 0; } this.dt = 0; } }
  }
}
