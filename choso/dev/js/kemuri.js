// 煙・炎・土煙・水しぶき・粒（docs/36）。流れを解いて焼いた 8×8 の動く絵を、日・空・灯で照らして描く
//   描く命令は一つ。奥から並べ、前掛けの透明度で、煙（隠す）と火の粉（足す）を同じ束で混ぜる
//   絵は 濃さ・右からの光・左からの光・上からの光 の4成分。日の向きで配り直すので、日なた・日陰・夜の灯のどれでも立体に見える
import { THREE, G, SUN, fxSheets } from './engine.js';
import { sugu } from './aizu.js';
const V3 = THREE.Vector3, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x)), N = 560;
export const SMOKE = 0, FIRE = 1, TSUCHI = 2, CROWN = 3, SPRAY = 4, GRAIN = 5, EMBER = 6;
// 土地の粉の色（物の色。光は別に掛かる）。world.region の並び：白塩・葦・苔・炉浜・裂け嶺・霜・漂着の島
const TSUCHI_C = [[.58, .55, .50], [.33, .275, .195], [.33, .29, .215], [.19, .175, .165], [.225, .205, .185], [.74, .78, .84], [.37, .315, .235]], SHIO_C = [.62, .60, .56];

// 動く絵。life.js の煙と焚き火も同じ物を使う。ok は、届いたら 1
const blank = new THREE.DataArrayTexture(new Uint8Array(4 * 8), 1, 1, 8); blank.needsUpdate = true; export const SHEET = { value: blank }, SHEETOK = { value: 0 };
const CELLL = `vec4 cellL(vec2 u,float s,float f,float l){ vec3 p=vec3((mod(f,8.)+u.x)/8.,1.-(floor(f/8.)+1.-u.y)/8.,s*2.); return vec4(textureLod(uK,p,l).rg,textureLod(uK,p+vec3(0.,0.,1.),l).rg); }
`;
export const CELL = `vec4 cell(vec2 u,float s,float f){ vec2 c=vec2(mod(f,8.),floor(f/8.)); vec3 p=vec3((c.x+u.x)/8.,1.-(c.y+1.-u.y)/8.,s*2.); return vec4(texture(uK,p).rg,texture(uK,p+vec3(0.,0.,1.)).rg); }
`, FOUR = `// 四方の絵を、光の向きで混ぜる。後ろから来る光は、薄い所ほど通る
float four(vec4 t,vec3 l){ vec3 w=l*l; float m=max(t.a,max(t.g,t.b)); return w.x*(l.x>0.?t.g:t.b)+w.y*(l.y>0.?t.a:.10+.30*(1.-t.a))+w.z*(l.z>0.?.35+.65*m:mix(1.25,.16,t.r)); }
`, HI = `vec3 hiC(float h){ return vec3(h*(1.1+1.5*h),h*h*(.55+.75*h),h*h*h*h*.55); }\nvec4 hiT(float h,float r,float k){ float m=smoothstep(.10,.55,h); return vec4(hiC(h)*k*mix(vec3(.62,1.25,.6),vec3(1.),m)+vec3(.020,.012,.009)*r*(1.-m),r*mix(.80,.36,m)); } /* 炎一枚の色（掛け合わせ済み）。先は煤が後ろを隠す */\n`;

// 煙で体が読めなくなるのを防ぐ：主人公と近くの二人について、体のまわりと、カメラから体までの間にある煙を薄くする。濃いのは縁と奥。p 煙の点、s 煙の大きさ
//   uBl[2] 主人公の腹、[3],[4] 近い者の足もと（engine.js の足もとの陰と同じ値）
export const MIRU = `float miru(vec3 p,float s){ float k=1.; for(int i=2;i<5;i++){ vec3 h=uBl[i].xyz+vec3(0.,i==2?.35:.8,0.); if(h.y<-500.||i>2&&uBl[i].w<=0.) continue; vec3 d=h-cameraPosition; float L=length(d); if(L>40.||L<.3) continue; d/=L; vec3 e=p-cameraPosition; float t=clamp(dot(e,d),0.,L), q=length(e-d*t); float a=smoothstep(.45+s*.35,1.7+s*.8,q); if(i==2) a=min(a,mix(.25,1.,smoothstep(1.3,2.7,length(p-h)))); k=min(k,mix(.10,1.,a)); } return k; }\n`;
// 重ね描きの上限。画面何枚ぶんか（板の四角で数える）を毎コマ足し、超えそうなら間引く。仕掛けの噴煙（mech/base.js）も同じ枠を分け合う
export const OMOSA = { p: 0, now: 0, keep: { value: 1 } }; const HABA = 1.0, MEN = [0.5, 0.49, 0.18, 0.36, 0.68]; // 絵の種類ごとの、板のうち塗る面の割合
export const TOKI = { t: 0 }; // 見た目の時計（FX.step が進める。止めの間は進まない）
export const LIT = () => THREE.ShaderChunk.fog_pars_fragment.replace('varying vec3 vFogW;', 'vec3 vFogW;');
const VS = () => `
attribute vec4 aP,aV,aC,aT,aG; uniform float uPx;
varying vec2 q; varying vec3 vW; flat varying vec4 vC,vK,vG,vL,vM; flat varying vec3 vS,vU,vD,vA,vT; flat varying vec2 vF;
${LIT()}
${MIRU}
void main(){ float ty=floor(aV.w+.001), sd=aT.z; vec4 m=viewMatrix*vec4(aP.xyz,1.); vec3 U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz, s=(viewMatrix*vec4(aV.xyz,0.)).xyz; vec2 p=position.xy, ax=vec2(1.,0.); if(ty<4.5){ vec4 B=ty<.5?vec4(-0.571,-0.930,0.680,0.680):ty<1.5?vec4(-0.571,-0.743,0.586,0.946):ty<2.5?vec4(-0.790,-0.696,0.727,0.180):ty<3.5?vec4(-0.586,-0.993,1.000,-0.085):vec4(-0.915,-1.000,0.743,0.649); p=mix(B.xy,B.zw,p*.5+.5); } /* 絵の在る所だけの板にする（何も無い縁を塗らない） */ float px=-m.z*2./(projectionMatrix[1][1]*uPx), w=aP.w, al=aC.a, fl=ty==4.?(s.x<0.?-1.:1.):sd>.5?-1.:1.;
 vec3 L=aP.xyz; q=p; vK=vec4(ty,sd,1.,aG.w);
 if(ty<4.5){ // 絵。土煙と冠は地面から立つ：板の下に地面の線がある
  L.y+=w*.45; vec3 X=vec3(1.,0.,0.), Y=vec3(0.,1.,0.);
  if(ty==2.||ty==3.){ Y=normalize(mix(Y,U,.55)); if(ty==2.){ Y*=min(.66,.70/max(w,.1))*(.75+.65*sd); X*=1.15; } /* 土煙は膝より低く、横へ長い */ m.xyz+=Y*w*(ty==2.?.62:.80); } else { float r=aT.y; if(ty==4.) r=atan(s.y*fl,s.x*fl); ax=vec2(cos(r),sin(r)); X=vec3(ax,0.); Y=vec3(-ax.y,ax.x,0.); if(ty==4.) m.xyz+=X*fl*w*.82; }
  m.xyz+=(X*p.x*fl+Y*p.y)*w; al*=smoothstep(.15,.9,-m.z-w*.25); if(w>.5) al*=ty==3.?mix(.50,1.,miru(L,.25)):mix(1.,miru(L,w),smoothstep(.5,.9,w)); /* 水の冠は一瞬なので、体の手前でも半分は残す（前は4m 以内を全部消し、打った飛沫が一度も見えなかった） */
  if(ty==0.){ vec3 h=uBl[2].xyz+vec3(0.,.30,0.)-cameraPosition, e=L-cameraPosition; float D=length(h); h/=D; float t=dot(e,h); vec3 o=e-h*t; float q=length(vec3(o.x,max(abs(o.y)-.85,0.),o.z)); if(t<D+.35&&h.y>-2.) al*=mix(aG.w<-1.5?0.:.35,1.,smoothstep(.30+w*.75,.80+w*1.3,q)); } // 主人公の体の手前には、薄い煙を掛けない（風の煙は、まったく出さない）
  vF=vec2(ty==4.?3.:ty,aT.x);
 } else { // 粒。速さの向きへ伸びる
  float ls=length(s.xy); if(ls>1e-4) ax=s.xy/ls; w=max(w,px*.60); al*=clamp(aP.w/w,.35,1.); if(ty==6.){ al*=smoothstep(.6,2.6,-m.z); w=min(w,px*9.); } float hl=max(w,ls*aT.x*.5); vK.z=hl/w; m.xy+=ax*p.x*hl+vec2(-ax.y,ax.x)*p.y*w; if(ty==6.) m.xy-=ax*(hl-w); vF=vec2(0.); }
 vW=cameraPosition+m.xyz*mat3(viewMatrix); vG=vec4(aG.xyz,ty<4.5?max(.05,aP.w*.22):-1.);
 gl_Position=projectionMatrix*m; if(ty<4.5){ vec4 z=projectionMatrix*vec4(m.xy,m.z+min(aP.w*.45,-m.z*.3),1.); gl_Position.z=z.z/z.w*gl_Position.w; } // 奥行きだけ手前へ寄せ、体や岩との切り口を見せない
 // 光は板の中心で一度だけ
 vec3 dL=vec3(0.); float bw=1e-4; for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-L; float k=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w))*dot(uLC[i],vec3(.4)); dL+=normalize(d+1e-3)*k; bw+=k; } dL=bw>.001?normalize(dL+vec3(0.,1e-3,0.)):vec3(0.,1.,0.);
 if(ty==6.||ty==1.){ vS=vU=vD=vA=vec3(0.); } else { vS=hiFx()*sunVis(L,vec3(0.,1.,0.)); vU=giLight(L,vec3(0.,1.,0.),vec3(0.,1.,0.))*.318; vD=giLight(L,vec3(0.,-1.,0.),vec3(0.,1.,0.))*.318; vA=lampLight(L,dL); }
 mat3 V=mat3(viewMatrix); vec3 a=V*SUN, b=V*dL; mat2 R=mat2(ax.x,-ax.y,ax.y,ax.x); a.xy=R*a.xy; b.xy=R*b.xy; if(ty<4.5){ a.x*=fl; b.x*=fl; } vL=vec4(a,0.); vM=vec4(b,0.);
 vec3 f0=applyFog(vec3(0.),L); vT=max(applyFog(vec3(1.),L)-f0,vec3(0.)); if(ty<5.5&&ty!=1.) vA*=1.; vC=aC; vC.a=al; vG.xyz=vec3(aG.x-aG.y*aP.x-aG.z*aP.z,aG.y,aG.z); vFogW=f0; vD=ty==6.||ty==1.?vec3(0.):vD; vFa=f0; }`.replace('flat varying vec2 vF;', 'flat varying vec2 vF; flat varying vec3 vFa;');
const FS = `
varying vec2 q; varying vec3 vW; flat varying vec4 vC,vK,vG,vL,vM; flat varying vec3 vS,vU,vD,vA,vT; flat varying vec2 vF; flat varying vec3 vFa; uniform highp sampler2DArray uK;
${CELL}float h1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
${CELLL}${FOUR}${HI}float nz8(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y); }
void main(){ float ty=vK.x, a; vec3 c; float g=1.;
 if(vG.w>0.){ float h=vW.y-(vG.x+vG.y*vW.x+vG.z*vW.z); g=smoothstep(0.,1.,h/vG.w+.12); }
 if(vK.w<-3.5&&ty<4.5){ // 大技の水（em -4）：近くで見る大きな飛沫と同じ柔らかさにそろえ、光は向き無しで散らす
  vec2 u=q*.5+.5, d9=fwidth(u)*128.; float f=vF.y, f0=min(floor(f),31.), lo9=clamp(log2(max(d9.x,d9.y)*6.),0.,2.6), li=clamp(f/31.,0.,1.); vec3 p0=vec3((mod(f0,8.)+u.x)/8.,1.-(floor(f0/8.)+1.-u.y)/8.,vF.x*2.); float f8=min(f0+1.,31.); vec3 p1=vec3((mod(f8,8.)+u.x)/8.,1.-(floor(f8/8.)+1.-u.y)/8.,vF.x*2.), k1=vec3(0.,0.,1.);
  vec4 t=mix(vec4(textureLod(uK,p0,lo9).rg,textureLod(uK,p0+k1,lo9).rg),vec4(textureLod(uK,p1,lo9).rg,textureLod(uK,p1+k1,lo9).rg),f-f0); float n=.5+.28*sin(q.x*7.+vK.y*41.)+.22*sin(q.x*17.-vK.y*67.), sd=vK.y, mm=max(t.a,max(t.g,t.b)); t.r*=smoothstep(-.943+n*.12,-.753+n*.24,q.y);
  float ka=nz8(vec2(u.x*47.+sd*30.,u.y*47.-li*9.))*.55+nz8(vec2(u.x*101.+3.,u.y*101.+sd*50.))*.45, h=smoothstep(.30,.76,mm*.5+t.a*.5)*smoothstep(0.,.25,t.r), d2=t.r*smoothstep(.10+.42*li,.34+.50*li,ka*.8+t.r*.35), sp=smoothstep(.70,.92,mm)*smoothstep(.52,.68,ka)*smoothstep(0.,.2,d2);
  vec3 L9=vU+mix(vS,vec3(dot(vS,vec3(.3,.5,.2))),.65)*.15+vA*.25; a=min(.88,(1.-exp(-2.*d2))*(.52+.56*h)*mix(.42,1.,smoothstep(.10,.38,li))+sp*.3)*min(1.,vC.a*1.1)*g; if(a<.004) discard; c=mix(L9*.26*vec3(.60,.82,.86),L9*(.48+.50*t.a),h); gl_FragColor=vec4((c*vT+vFa)*a,a); return; }
 if(ty<4.5){ vec2 u=q*.5+.5; float f=vF.y, f0=floor(f); float top=ty==3.?31.:63.; vec4 t0=cell(u,vF.x,min(f0,top)), t1=cell(u,vF.x,ty==1.?mod(f0+1.,64.):min(f0+1.,top)), t=mix(t0,t1,f-f0); if(ty==4.&&vK.w>-1.5&&min(vC.r,min(vC.g,vC.b))>.04){ vec2 d9=fwidth(u)*128.; float lo=clamp(log2(max(d9.x,d9.y)*5.),0.,2.4); t=mix(cellL(u,vF.x,min(f0,top),lo),cellL(u,vF.x,min(f0+1.,top),lo),f-f0); }
  if(t.r<.004) discard; bool mz=vK.w<-2.5; if(ty==2.){ /* 地を這う薄い布：縁は溶け、向こうの地面が透ける。丸い塊に見せないよう、光は平らに当て、筋で千切る */
   float li=f/63., sd=vK.y, z9=nz8(vec2(q.x*2.3+sd*31.,q.y*7.+sd*17.))*.62+nz8(vec2(q.x*6.1-sd*13.-li*1.5,q.y*17.+sd*5.))*.38, d=smoothstep(.02,.95,t.r)*smoothstep(1.,.25,abs(q.x)/.79)*smoothstep(-.70,-.52,q.y), u9=mix(-.50,.24,nz8(vec2(q.x*2.6+sd*57.-li*.5,sd*9.))*.65+nz8(vec2(q.x*7.3-sd*41.,sd*3.+li))*.35); /* 上の縁は不揃い */ d*=smoothstep(u9,u9-.30,q.y);
   d*=smoothstep(.10+.34*li,.52+.34*li,z9*.75+t.r*.42); a=min(.56,(1.-exp(-2.1*d))*vC.a)*g; if(a<.004) discard; float l9=mix(.46,four(t,vL.xyz),.25), l8=mix(.40,four(t,vM.xyz),.35); c=vC.rgb*(vS*l9*.34+vA*l8*.42+mix(vD,vU,.62)*.86); gl_FragColor=vec4((c*vT+vFa)*a,a); return; }
  if(ty>1.5&&ty<3.5){ float e=ty==2.?-.696:-.993, n=.5+.28*sin(q.x*7.+vK.y*41.)+.22*sin(q.x*17.-vK.y*67.); t.r*=smoothstep(e+.05+n*.12,e+.24+n*.24,q.y); } /* 下の辺は、不揃いに薄れて地面へ溶ける */ if(ty==3.&&!mz) t.r=1.-pow(1.-t.r,2.6); /* 波の頂の冠は、白く泡立つ厚みを持たせる */
  if(mz){ // 水の飛沫：薄い膜は暗く透け、光を受けた筋と粒だけが明るい。日なたでも白く飛ばさない
   float f1=four(t,vL.xyz), f2=four(t,vM.xyz), mm=max(t.a,max(t.g,t.b)), li=clamp((ty==3.?f:f-32.)/31.,0.,1.), sw=clamp(vS.x/3.4,0.,1.), sd=vK.y, h=smoothstep(.30+.16*sw,.76+.10*sw,f1*.6+t.a*.4)*smoothstep(0.,.25,t.r), ka=nz8(vec2(u.x*47.+sd*30.,u.y*47.-li*9.))*.55+nz8(vec2(u.x*101.+3.,u.y*101.+sd*50.))*.45, d2=t.r*smoothstep(.10+.42*li,.34+.50*li,ka*.8+t.r*.35), sp=smoothstep(.70,.92,mm)*smoothstep(.52,.68,ka)*smoothstep(0.,.2,d2);
   /* sw 日なたの強さ。日なたほど膜は薄く透け、明るいのは盛り上がりの筋と、細かいきらめきだけ。暗い広間では、前に合格した濃さのまま。時が経つと、細かい粒へほどける */
   vec3 ti=vec3(.60,.82,.86), lo=(vU*.24+vS*.030+vA*.05)*ti, hi=vU*(.34+.42*t.a)+vS*(.03+.115*f1)+vA*f2*.13, ko=vU*.70+vS*.17+vA*f2*.18;
   a=min(.88,(1.-exp(-2.*d2))*(.50-.26*sw+(.36+.02*sw)*h)+sp*.5)*min(1.,vC.a*1.1)*g; if(a<.004) discard; gl_FragColor=vec4((min(mix(mix(lo,hi,h),ko,sp),vec3(.62,.63,.65))*vT+vFa)*a,a); return; }
  if(ty==1.){ float h=t.g*t.r; vec4 f=hiT(h,t.r,1.); gl_FragColor=vec4(f.rgb*vC.rgb*vC.a*vT,f.a*vC.a*g); return; }
  float ky=1.; if(vK.w<0.&&vK.w>-1.5){ vec2 g=u*vec2(118.,118.)+vK.y*97.; float m9=h1(floor(g*.13)+7.), n1=m9<.45?h1(floor(g*1.75)):m9<.82?h1(floor(g)+3.):h1(floor(g*.52)+9.), n2=h1(floor(g*.31)+31.); t.r*=smoothstep(1.02-t.r*.95,1.12-t.r*.70,n1*.62+n2*.50); ky=.62+.75*n1; t.gba=mix(t.gba,vec3(.62),.45); }
  a=clamp(t.r*1.2*vC.a,0.,1.); float f1=four(t,vL.xyz), f2=four(t,vM.xyz); if(ty==4.&&vK.w>-1.5&&min(vC.r,min(vC.g,vC.b))>.04) f1=mix(f1,.50,.65); vec3 S=vS*f1*mix(ty==3.?.25:.50,1.10,f1)*(ty==3.?.21:.42)+vA*f2*.42+mix(vD,vU,.12+.88*t.a)*(.26+.74*max(t.a,max(t.g,t.b)));
  c=vC.rgb*ky*(S+max(vK.w,0.)); if(ty>2.5&&vK.w>=0.) c+=vS*(ty==3.?.10:.05)*smoothstep(.66,.95,max(t.a,max(t.g,t.b)));
 } else if(ty<5.5){ float r=vK.z<1.4?1.+.35*(h1(vec2(floor(atan(q.y,q.x)*1.6+vK.y*9.),vK.y*31.))-.5):1.; vec2 e=vec2(max(0.,abs(q.x)*vK.z-(vK.z-1.)),q.y); a=smoothstep(1.,.55,length(e)*r); if(vK.w>.5){ float ex=q.x, kk=mix(.18,1.,smoothstep(-1.,.75,ex)); a=smoothstep(1.,.25,abs(q.y)/kk)*smoothstep(1.,.8,ex)*smoothstep(-1.,-.4,ex)*.8; } if(a<.01) discard; vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q)))); c=vC.rgb*(vS*(.10+.26*max(0.,dot(n,vL.xyz)))+vA*.3+mix(vD,vU,.5+.5*n.y)); if(vK.w>.5) c=c*.55+vS*.55*pow(max(0.,dot(n,normalize(vL.xyz+vec3(0.,0.,1.)))),24.); a*=vC.a;
 } else { float k=max(.10,sqrt(max(0.,1.-q.x*q.x))*mix(.30,1.,smoothstep(-1.,.7,q.x))); a=smoothstep(1.,.10,abs(q.y)/k)*smoothstep(-1.,.35,q.x); if(a<.01) discard; vec3 e9=vC.rgb; if(e9.r>e9.b*1.4) e9*=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.1,.9,q.x)); gl_FragColor=vec4(e9*a*vC.a*vT,a*vC.a*.72); return; }
 a*=g; gl_FragColor=vec4((c*vT+vFa)*a,a); }`;

export class Particles {
  constructor(R, W, wet) {
    this.R = R; this.W = W; this.wet = wet; this.p = []; this.free = [...Array(N)].map(() => ({})); this.t = 0; this.src = new Set(); this.wind = { x: .45, z: .22 }; this.ord = new Uint16Array(N); this.dep = new Float32Array(N);
    const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; this.A = ['aP', 'aV', 'aC', 'aT', 'aG'].map(k => { const t = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, t); return t; });
    const m = this.m = new THREE.ShaderMaterial({ name: 'kemuri', defines: { STANDARD: 1 }, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...G, uPx: { value: 800 }, uK: SHEET }, vertexShader: VS(), fragmentShader: FS });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; R.scene.add(this.mesh);
  }
  /** 動く絵を読む。届くまでは粒と火の粉だけを描く */
  load() { return this.ld ??= fxSheets(['kemuri', 'honoo', 'tsuchi', 'shibuki']).then(t => { blank.dispose(); SHEET.value = t; SHEETOK.value = 1; this.ok = 1; this.sr ??= this.srM(); this.hm ??= this.hamonM(); /* 初めて水に入る一歩で組み立てが止めないよう、ここで一度だけ描く */ }, e => { console.warn('煙の絵を読めない', e.message ?? e); this.ld = null; this.rt = this.t + 8; }); }
  ground(x, y, z) { const W = this.W, g = W.ground?.(x, z, y + .3); return g > y - 2.5 ? g : -1e4; }
  /** 粉の色：立っている所の土から */
  iro(p) { const W = this.W, c0 = TSUCHI_C[W.region?.(p.x, p.z) ?? 6] ?? TSUCHI_C[6], u = cl(this.R.fx?.tcW ?? 0, 0, 1) * .85, l = c0[0] * .3 + c0[1] * .59 + c0[2] * .11, c = c0.map(v => v + (l - v) * u) /* 仕上げで地面から橙を引く割合（world.js の BASHO9）だけ、粉からも引く。粉は明るく、仕上げの式では炎と見分けられず残るため */, A = W.ecoA?.[1]; if (!A) return c; const i = cl(Math.round((p.x + 2560) / 4), 0, 1280), j = cl(Math.round((p.z + 2560) / 4), 0, 1280), k = cl(A[j * 1281 + i] / 255 * 1.2 - .25, 0, .45); return [0, 1, 2].map(n => c[n] + (SHIO_C[n] - c[n]) * k); }
  /** 一つ出す。ty 種類、w 半分の幅 m、L 寿命、o: g 重さ d 抵抗 gw 広がり em 自分の明るさ st 伸び（秒） wi 風に乗る割合 tu 乱れ fr 速さの緩み fps くり返し */
  put(ty, p, v, w, col, al, L, o = {}) {
    if (ty >= 5) { const z9 = this.cam9 ??= this.R?.cam?.position; if (z9) { const d = Math.hypot(z9.x - p.x, z9.y - p.y, z9.z - p.z); w *= d > 34 ? 1 : cl(d / 5, 1, 2.1); } }
    let q = this.free.pop(); if (q) this.p.push(q); else q = this.p[this.k = ((this.k ?? 0) + 7) % this.p.length];
    q.ty = ty; q.x = p.x; q.y = p.y; q.z = p.z; q.u = v?.x ?? 0; q.v = v?.y ?? 0; q.w = v?.z ?? 0; q.r = w; q.c = col; q.al = al; q.l = q.L = L; q.g = o.g ?? 0; q.d = o.d ?? 1; q.gw = o.gw ?? 0; q.em = o.em ?? 0; q.st = o.st ?? .02; q.wi = o.wi ?? 0; q.tu = o.tu ?? 0; q.fr = o.fr ?? .75; q.fps = o.fps ?? 0; q.us = o.us ?? 0; q.s = Math.random(); q.ro = o.ro ?? 0; q.rs = o.rs ?? 0; q.y0 = o.y0 ?? -1e4; q.gx = o.gx ?? 0; q.gz = o.gz ?? 0; q.bo = o.bo ?? 0; q.in = o.in ?? .1; q.nw = 1; q.own = q.e9 = null; return q;
  }
  // ---- 前からの呼び方（約50か所）。色と大きさから種類を選ぶ
  add(p, v, col, sz, l, g = -9, dr = 1, gr = 0) {
    const m = Math.max(col[0], col[1], col[2]), a = col[3] ?? 1;
    if (m > 1.5) return this.put(EMBER, p, v, Math.min(.0075, .0022 + sz * .07) * rnd(.6, 1.25), col, a, l * rnd(.6, 1.1), { g: g * .6, d: dr + .6, st: .040, tu: 2.4, wi: .8 });
    if (sz < .075) return this.put(GRAIN, p, v, sz * .42, col, a, l, { g, d: dr, st: .018, em: col[2] > col[0] * 1.04 && col[1] > .28 ? 1 : 0 });
    return this.put(SMOKE, p, v, sz * .95, col, Math.min(1, a * 1.5), l * 1.15, { g: g > -2 ? g : g * .25, d: dr + .5, gw: gr * .8 + sz * .5, ro: rnd(0, 6.28), rs: rnd(-.5, .5), wi: .7, tu: .5 });
  }
  iki(p, v, k = 'hi', s = 1) {
    const L = rnd(.62, .95), ro = rnd(0, 6.283), rs = rnd(-1.4, 1.4);
    if (k === 'hi') { const u = Math.random(); if (u < .52) this.put(FIRE, p, v, .42 * s, [4.2, 1.7, .52], .95, L * .8, { gw: 1.9 * s, d: 1.1, ro, rs, fps: 27, tu: .8 }); else if (u < .84) this.put(SMOKE, p, v, .40 * s, [1.0, .34, .075], .72, L, { gw: 2.2 * s, d: 1.2, ro, rs, em: 2.2, tu: .8, fr: .6 }); else this.put(SMOKE, p, { x: v.x * .8, y: v.y * .8 + 1.4, z: v.z * .8 }, .5 * s, [.045, .038, .034], .5, L * 1.9, { gw: 2.0 * s, d: 1.5, ro, rs, g: 1.2, wi: .5, tu: .8 }); if (u < .4) this.put(EMBER, p, { x: v.x + rnd(-4, 4), y: v.y + rnd(-1, 4), z: v.z + rnd(-4, 4) }, rnd(.006, .013) * s, [6, 2.2, .5], 1, L * 1.6, { g: -3, d: 1.4, st: .05, tu: 3, wi: .8 }); }
    else if (k === 'kori') { this.put(SMOKE, p, v, .36 * s, [.70, .80, .90], .62, L * 1.1, { gw: 1.9 * s, d: 1.2, ro, rs, em: .22, g: -1.6, tu: .6, fr: .6 }); if (Math.random() < .7) this.put(GRAIN, p, { x: v.x + rnd(-3, 3), y: v.y + rnd(-1, 3), z: v.z + rnd(-3, 3) }, rnd(.010, .030) * s, [.86, .92, .97], 1, L * 1.4, { g: -5, d: .7, em: 1 }); }
    else { this.put(SMOKE, p, v, .30 * s, [.46, .56, .56], .60, L, { gw: 1.6 * s, d: 1.0, ro, rs, em: .10, g: -3, tu: .5, fr: .6 }); for (let i = 0; i < 2; i++) this.put(GRAIN, p, { x: v.x + rnd(-2.6, 2.6), y: v.y + rnd(-1, 2.6), z: v.z + rnd(-2.6, 2.6) }, rnd(.010, .026) * s, [.60, .70, .70], .9, L * 1.3, { g: -9, d: .5 }); }
  }
  burst(p, n, sp, col, sz, l, o = {}) { for (let i = 0; i < n; i++) { const v = new V3(rnd(-1, 1), rnd(-.6, 1), rnd(-1, 1)).normalize().multiplyScalar(sp * rnd(.3, 1)); if (o.d) v.addScaledVector(o.d, sp * .8); v.y += o.up ?? 0; this.add(o.r ? { x: p.x + rnd(-o.r, o.r), y: p.y, z: p.z + rnd(-o.r, o.r) } : p, v, col, sz * rnd(.5, 1.4), l * rnd(.5, 1.2), o.g ?? -9, o.dr ?? 1, o.gr ?? 0); } }
  plane(p) { const y = this.ground(p.x, p.y, p.z); if (y < -9e3) return { y0: -1e4 }; const e = .5, W = this.W, f = (x, z) => W.ground(x, z, p.y + .5), k = q => cl(Number.isFinite(q) ? q : 0, -.9, .9); return { y0: y, gx: k((f(p.x + e, p.z) - f(p.x - e, p.z)) / (2 * e)), gz: k((f(p.x, p.z + e) - f(p.x, p.z - e)) / (2 * e)) }; }
  /** 地面の立ち方：0 舞う（塩・灰・雪。膝より低い、薄い布が這う） 1 湿る（葦・溺れ都・島の干潟。煙は出ず、泥の粒と水しぶき） 2 落ちる（乾いた砂と岩。粒がすぐ落ちる） */
  tachi(p) { const W = this.W, r = W.region?.(p.x, p.z) ?? 6; return r === 0 || r === 3 || r === 5 ? 0 : r === 1 || r === 2 ? 1 : r === 6 && p.y < Math.max(W.tide ?? -9, W.waterLevel?.(p.x, p.z) ?? -99) + 1.1 ? 1 : 2; }
  /** 地面を打った時に立つ物。n 量、s 大きさ、a 打った向き（世界の角。無ければ、近くで打っている者の向き。誰も打っていなければ四方へ低く） */
  dust(p, n = 16, s = 1, col = null, a = this.muki?.(p) ?? null) {
    { const g = this.ground(p.x, p.y, p.z), l = this.W.waterLevel?.(p.x, p.z) ?? -99; if (this.wet?.(p) > .004) return this.splash(p, Math.max(3, n >> 1), s * .8); if (g > -9e3 && l > g + .04 && p.y < l + .6) return this.splash({ x: p.x, y: l - .01, z: p.z }, Math.max(3, n >> 1), s * .8); }
    const m = this.tachi(p), P = this.plane(p), k = Math.pow(n / 16, .4), w = 1.15 * s * k, y = P.y0 > -9e3 && p.y - P.y0 < .8 ? P.y0 : p.y, big = n >= 22 ? 1 : 0, q = Math.sqrt(Math.max(.3, s)); if (P.y0 < -9e3) P.y0 = -1e4;
    let c = col ?? this.iro(p); if (m === 1) { const l = (c[0] + c[1] + c[2]) / 3; c = c.map(v => (v * .4 + l * .6) * .11); } /* 濡れた泥は黒い粒で見せる。明るくすると白い玉に見える */
    const a0 = rnd(0, 6.283), mk = (i, N) => a === null ? a0 + i * 6.283 / N + rnd(-.3, .3) : a + (N > 1 ? (i / (N - 1) - .5) * 1.5 : 0) + rnd(-.16, .16); /* 向きが在れば、前へ 90°足らずの扇だけ */
    if (m === 0) for (let i = 0, N = big ? 5 : n > 8 ? 3 : n > 3 ? 2 : 1; i < N; i++) { /* 這う布 */ const b = mk(i, N), u = (big ? 3.4 : 2.1) * q * rnd(.7, 1.15), o = w * rnd(.10, .34); this.put(TSUCHI, { x: p.x + Math.sin(b) * o, y, z: p.z + Math.cos(b) * o }, { x: Math.sin(b) * u, y: 0, z: Math.cos(b) * u }, Math.max(.20, w * rnd(.50, .78)), c, cl(.95 * Math.sqrt(k), .55, 1), rnd(.85, 1.15), { ...P, y0: y - .02, gw: w * .62, d: 2.2, wi: .35, fr: .70, in: .04, us: 2 }).e9 = rnd(0, .12); }
    if (n > 3) for (let i = 0, N = big ? 5 : m ? 3 : 2; i < N; i++) { /* 低く飛んで落ちる、重い砂と泥 */ const b = mk(i, N), v = rnd(1.7, 2.7) * q; this.put(SPRAY, { x: p.x, y: y + .03, z: p.z }, { x: Math.sin(b) * v, y: rnd(.45, .85) * q, z: Math.cos(b) * v }, (m === 1 ? Math.min(.80, .50 * w) : Math.min(.46, .30 * w)) * rnd(.8, 1.15), m === 1 ? [.76, .79, .80] : c.map(x => x * .9), .9, rnd(.40, .60), { ...P, g: -5.5, d: 2, gw: Math.min(.4, .28 * w), fr: .68, in: .01, em: m === 1 ? -3 : -1 } /* 湿った所は、水の絵（splash と同じ） */); }
    if (m === 1 && n > 5) this.hane({ x: p.x, z: p.z }, y, Math.min(8, 3 + (n >> 2)), .8 + .4 * s, a === null ? 0 : Math.sin(a) * 1.3, a === null ? 0 : Math.cos(a) * 1.3);
    if (n >= 24 && m === 0) this.yugami({ x: p.x, y: y + .3, z: p.z }, .4, 1.6 * w + 1, .010, .30);
    const t = Math.min(m === 1 ? 15 : m ? 22 : 16, n > 4 ? Math.round(n * (m ? .8 : .45)) : 0), e = c.map(x => x * .62); for (let i = 0; i < t; i++) { const b = a === null ? rnd(0, 6.283) : a + (rnd(-.6, .6) + rnd(-.6, .6)), u = rnd(.6, 3.2) * q, d = m === 1 && i % 3 !== 2; /* 泥は塊で飛ぶ。照りを付けると白い玉に見える */ this.put(GRAIN, { x: p.x, y: y + .04, z: p.z }, { x: Math.sin(b) * u, y: rnd(.8, d ? 3.4 : 2.9) * q, z: Math.cos(b) * u }, (d ? rnd(.010, .026) : rnd(.006, .016)) * q, d ? c : e, 1, rnd(.45, .85), { g: -9.8, d: d ? .3 : .6, bo: 1, y0: P.y0, st: d ? .026 : .02 }); }
  }
  /** 足が蹴った砂。向き a（世界の角）へ、低く扇に飛び、重く落ちる。k 強さ .3〜1.5。漂う霞は少しだけ */
  keri(p, a, k = 1) {
    const w0 = this.wet?.(p) ?? -9; if (w0 > .45) return; const wet = w0 > .004, P = this.plane(p), y = wet ? p.y + w0 : P.y0 > -9e3 && Math.abs(P.y0 - p.y) < .7 ? P.y0 : p.y, c0 = wet ? [.60, .64, .66] : this.iro(p), raw = this.W.raw?.(p.x, p.z), yuka = !wet && Number.isFinite(raw) && y - raw > .22; if (yuka) k *= .55; const c = wet ? c0 : c0.map(v => v * .80), q = Math.sqrt(k), o = { ...P, y0: y - .02 };
    for (let i = 0; i < (k > .7 ? 3 : 2); i++) { const b = a + (i ? (i === 1 ? .55 : -.5) * rnd(.7, 1.2) : rnd(-.12, .12)), v = rnd(1.5, 2.1) * q * (i ? .75 : 1); this.put(SPRAY, { x: p.x, y: y + .03, z: p.z }, { x: Math.sin(b) * v, y: rnd(.55, .8) * q, z: Math.cos(b) * v }, .40 * q * (i ? .72 : 1) * rnd(.9, 1.1), c, wet ? .8 : .96, rnd(.42, .54), { ...o, g: -4.2, d: 2.4, gw: .42 * q, fr: .66, in: .01, em: wet ? -3 : -1 }); }
    for (let i = 0, n = Math.round(16 * k); i < n; i++) { const b = a + (rnd(-.5, .5) + rnd(-.5, .5)) * .95, v = rnd(1.1, 3.6) * q; this.put(GRAIN, { x: p.x + rnd(-.06, .06), y: y + .03, z: p.z + rnd(-.06, .06) }, { x: Math.sin(b) * v, y: rnd(.7, 2.3) * q, z: Math.cos(b) * v }, rnd(.004, .013) * q, wet ? [.62, .68, .70] : i % 4 ? c : c.map(v => v * .55), 1, rnd(.45, .8), { g: -9.8, d: .5, bo: wet ? 0 : 1, y0: y, st: .024, em: wet ? 1 : 0 }); }
    if (wet) this.hamon(p, y, Math.min(1.2, q)); else this.put(TSUCHI, { x: p.x + Math.sin(a) * .12, y, z: p.z + Math.cos(a) * .12 }, { x: Math.sin(a) * 1.0 * q, y: 0, z: Math.cos(a) * 1.0 * q }, .30 * q, c, .55, rnd(.55, .75), { ...o, d: 2.6, gw: .50 * q, wi: .25, fr: .6, in: .04, us: 1 });
  }
  /** 足が着いた。s 足もとの材（audio.js の surf）、a 飛ぶ向き、k 強さ .3〜1.6、Z は欠片を飛ばす物（kizu.js） */
  fumi(p, a, k, s, Z) {
    if ((this.wet?.(p) ?? -9) > .004 || s === 'sand' || s === 'salt') return this.keri(p, a, k); const P = this.plane(p), y = P.y0 > -9e3 && Math.abs(P.y0 - p.y) < .7 ? P.y0 : p.y, q = Math.sqrt(k), sx = Math.sin(a), sz = Math.cos(a), o = { ...P, y0: y - .02 }, S = { x: p.x, y: y + .03, z: p.z };
    if (s === 'snow') { const c = [.78, .82, .88]; for (let i = 0; i < (k > .7 ? 3 : 1); i++) { const b = a + rnd(-.5, .5), v = rnd(1.0, 1.7) * q; this.put(SPRAY, S, { x: Math.sin(b) * v, y: rnd(.7, 1.1) * q, z: Math.cos(b) * v }, .32 * q * rnd(.8, 1.1), c, .8, rnd(.45, .6), { ...o, g: -3.4, d: 2.8, gw: .4 * q, fr: .66, in: .01, em: -1 }); } this.put(SMOKE, { x: p.x + sx * .12, y: y + .08, z: p.z + sz * .12 }, { x: sx * .8 * q, y: .35, z: sz * .8 * q }, .16 * q, c, .30, rnd(.8, 1.2), { y0: y, gw: .35 * q, d: 2.4, wi: .7, ro: rnd(0, 6), fr: .7, in: .04 }); for (let i = 0, n = Math.round(9 * k); i < n; i++) { const b = a + rnd(-.8, .8), v = rnd(.6, 2.2) * q; this.put(GRAIN, S, { x: Math.sin(b) * v, y: rnd(.8, 2.1) * q, z: Math.cos(b) * v }, rnd(.007, .020) * q, c, 1, rnd(.4, .7), { g: -9.8, d: .8, bo: 1, y0: y, st: .010 }); } return; }
    if (s === 'mud') { const c = [.085, .064, .045]; for (let i = 0; i < 2; i++) { const b = a + rnd(-.35, .35), v = rnd(1.2, 1.8) * q; this.put(SPRAY, S, { x: Math.sin(b) * v, y: rnd(.5, .8) * q, z: Math.cos(b) * v }, .24 * q, c, .95, rnd(.30, .40), { ...o, g: -7, d: 1.8, gw: .2 * q, fr: .7, in: .01, em: -1 }); } for (let i = 0, n = Math.round(12 * k); i < n; i++) { const b = a + rnd(-.7, .7), v = rnd(.8, 2.8) * q; this.put(GRAIN, S, { x: Math.sin(b) * v, y: rnd(.8, 2.2) * q, z: Math.cos(b) * v }, rnd(.006, .018) * q, c, 1, rnd(.4, .7), { g: -9.8, d: .4, bo: 1, y0: y, st: .016 }); } return; }
    if (s === 'grass') { const c = [.115, .090, .060]; if (k > .9) this.put(SPRAY, S, { x: sx * 1.4 * q, y: .6 * q, z: sz * 1.4 * q }, .24 * q, c, .85, .40, { ...o, g: -5, d: 2.2, gw: .3 * q, fr: .66, in: .01, em: -1 }); for (let i = 0, n = Math.round(6 * k); i < n; i++) { const b = a + rnd(-.7, .7), v = rnd(.8, 2.4) * q; this.put(GRAIN, S, { x: Math.sin(b) * v, y: rnd(.8, 2) * q, z: Math.cos(b) * v }, rnd(.004, .011) * q, c, 1, rnd(.4, .7), { g: -9.8, d: .5, bo: 1, y0: y, st: .016 }); } Z?.kakera?.(S, a, Math.round(7 * k), 'kusa', q, y); return; }
    if (s === 'stone' || s === 'gravel') { const j = s === 'gravel'; this.put(TSUCHI, { x: p.x + sx * .08, y, z: p.z + sz * .08 }, { x: sx * .8 * q, y: 0, z: sz * .8 * q }, .22 * q, [.30, .27, .23], j ? .42 : .24, rnd(.6, .8), { ...o, d: 2.8, gw: .44 * q, wi: .25, fr: .6, in: .04, us: 1 }); Z?.kakera?.(S, a, Math.round((j ? 9 : 4) * k), 'jari', q, y); return; }
    if (k > .9 && s === 'wood') this.put(TSUCHI, { x: p.x, y, z: p.z }, { x: sx * .5, y: 0, z: sz * .5 }, .20 * q, [.26, .22, .17], .26, .7, { ...o, d: 2.8, gw: .4, wi: .2, fr: .6, in: .04, us: 1 }); // 板と鉄は、強く踏んだ時に埃が立つだけ
  }
  /** 急に止まった・折り返した時の埃。低く広がって、すぐ薄れる。硬い床ほど薄い */
  hokori(p, a, k, s) { const A9 = { sand: .62, salt: .62, snow: .60, gravel: .46, mud: 0, grass: .24, stone: .32, wood: .22, iron: 0 }[s] ?? .4; if (!A9 || (this.wet?.(p) ?? -9) > .004) return; const P = this.plane(p), y = P.y0 > -9e3 && Math.abs(P.y0 - p.y) < .7 ? P.y0 : p.y, c = s === 'snow' ? [.78, .82, .88] : s === 'stone' || s === 'wood' || s === 'gravel' ? [.30, .27, .23] : this.iro(p), q = Math.sqrt(k); for (let i = 0; i < 2; i++) { const b = a + (i ? -.6 : .6), v = rnd(1.0, 1.5) * q; this.put(TSUCHI, { x: p.x + Math.sin(b) * .15, y, z: p.z + Math.cos(b) * .15 }, { x: Math.sin(b) * v, y: 0, z: Math.cos(b) * v }, .34 * q, c, A9, rnd(.8, 1.05), { ...P, y0: y - .02, d: 2.4, gw: .62 * q, wi: .35, fr: .55, in: .03, us: 1 }); } }
  /** 体勢が崩れた：両足が交互に地をこすり、砂がよろける向き a へ走る（材は keri が地面から決める） */
  yoro(f, a) {
    { const E = this.R.cam.matrixWorld.elements, x = Math.sin(a) * E[0] + Math.cos(a) * E[2], z = Math.cos(a) * E[0] - Math.sin(a) * E[2]; a += .38 * (Math.abs(x) > .25 ? Math.sign(x) * Math.sign(z || 1) : Math.sign(z || 1)); } // 相手の体に隠れないよう、画の横へ少し開く
    let t = 0, i = 0; const B = f.body?.b, k = cl(f.sc ?? 1, .7, 2.4), q = new V3(), me = { tick: dt => { t += dt; while (i < 6 && t >= i * .05) { const ft = B?.[i & 1 ? 'footL' : 'footR']; if (ft) ft.getWorldPosition(q); else q.copy(f.pos); q.y = f.pos.y; const b = a + (i & 1 ? .08 : -.08), c = this.iro(q).map(v => v * .58), w = this.wet?.(q) ?? 0, e = i * .27 * k, x = q.x + Math.sin(a) * e, z = q.z + Math.cos(a) * e; if (w > .03) { this.keri({ x, y: q.y, z }, b, 1.3 * k); i++; continue; } const P = this.plane({ x, y: q.y, z }), y = P.y0 > -9e3 ? P.y0 : q.y, u = (2.1 - i * .2) * k, o = { ...P, y0: y - .02 }; // 足の長さほどの幅で一筋。影の側は湿った砂の色
      for (let j = 0; j < 2; j++) this.put(SPRAY, { x, y: y + .02, z }, { x: Math.sin(b) * u, y: .55 + j * .7, z: Math.cos(b) * u }, (.50 - i * .04) * k, j ? c.map(v => v * 1.35) : c, 1, rnd(.42, .56), { ...o, g: -4.6, d: 2.8, gw: .26, fr: .6, in: .01, em: -1 });
      this.put(TSUCHI, { x, y, z }, { x: Math.sin(b) * u * .55, y: 0, z: Math.cos(b) * u * .55 }, .44 * k, c, 1, rnd(.65, .85), { ...o, d: 3.4, gw: .26, wi: .1, fr: .55, in: .02 }).e9 = rnd(0, .1); for (let j = 0; j < 14; j++) { const g = b + rnd(-.22, .22), v = rnd(1.4, 4.2); this.put(GRAIN, { x, y: y + .03, z }, { x: Math.sin(g) * v, y: rnd(.7, 2.6), z: Math.cos(g) * v }, rnd(.007, .021), c, 1, rnd(.4, .7), { g: -9.8, d: .5, bo: 1, y0: y, st: .024 }); }
      i++; } if (i > 5) this.src.delete(me); } }; this.src.add(me);
  }
  /** 大技が地を打った水。0.2秒で腰から胸の高さ、0.5秒で消える。打たれた地は濡れて暗くなり、しばらく残る。r 予告の輪の半径 */
  uchi(p, r) {
    const w0 = this.wet?.(p) ?? 0, y = p.y + (w0 > 0 && w0 < 3 ? w0 : 0), w = cl(r * .95, .7, 2.2), c = [.76, .79, .80], P = { y0: y, em: -4, fr: 1, in: .02 }, a0 = rnd(0, 6.283), N = r > 1 ? 8 : 3; if (w0 > .004) this.hamon(p, y, Math.min(2.6, w + .4)); else this.shirusu?.(0, p, Math.min(3.2, r * 1.2), undefined, 16 + w * 5, 1.35);
    this.put(CROWN, { x: p.x, y, z: p.z }, { x: 0, y: 0, z: 0 }, w, c, .85, .50, { ...P, gw: w * .25 }).e9 = .02;
    for (let i = 0; i < N; i++) { const a = a0 + i * 6.283 / N + rnd(-.35, .35), u = w * rnd(.6, 1.3); this.put(CROWN, { x: p.x + Math.cos(a) * w * .45, y, z: p.z + Math.sin(a) * w * .45 }, { x: Math.cos(a) * u, y: 0, z: Math.sin(a) * u }, w * (.50 + .80 * Math.pow(Math.random(), 1.5)), c, .9, rnd(.40, .54), { ...P, d: 1.5, gw: w * .35 }).e9 = rnd(.03, .12); }
    this.put(SMOKE, { x: p.x, y: y + w * .22, z: p.z }, { x: 0, y: .6, z: 0 }, w * .55, [.50, .66, .80], .09, .55, { y0: y, gw: w * .6, /* 霧は薄く低く、青い側へ：濃いと砂煙に見えた */ d: 2, wi: .8, ro: rnd(0, 6), fr: .7, in: .06 });
    for (let i = 0, n = Math.round(cl(r * 20, 10, 34)); i < n; i++) { const a = rnd(0, 6.283), o = w * rnd(.2, .7), v = Math.sqrt(50 * w * rnd(.2, .95)), u = rnd(.4, 2.2); this.put(GRAIN, { x: p.x + Math.sin(a) * o, y: y + .012, z: p.z + Math.cos(a) * o }, { x: Math.sin(a) * u, y: v, z: Math.cos(a) * u }, rnd(.0025, .0060), [.62, .68, .70], .7, v / 12.5 + .02, { g: -25, d: .1, st: .020, em: 1, y0: y }); }
  }
  /** 小さい水しぶき：細い筋と粒が、低い放物線で飛んで落ちるだけ。dx,dz は寄る向き（m/秒） */
  hane(p, y, n, s = 1, dx = 0, dz = 0, ta = 1) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), L = rnd(.20, .35) * (ta > 1 ? ta * rnd(.35, 1.1) : 1), v = L * 4.9 * rnd(.85, 1.1), u = rnd(.25, 1.15) * s, suji = i % (ta > 1 ? 5 : 3) === 0, o9 = ta > 1 ? Math.sqrt(Math.random()) * .32 * s : .04 * s; this.put(GRAIN, { x: p.x + Math.sin(a) * o9, y: y + .012, z: p.z + Math.cos(a) * o9 }, { x: Math.sin(a) * u + dx, y: v, z: Math.cos(a) * u + dz }, (suji ? rnd(.0022, .0040) : rnd(.0028, .0062)) * Math.sqrt(s), [.62, .68, .70], suji ? .75 : .9, L, { g: -9.8, d: .3, st: suji ? .070 / ta : .022, em: 1, y0: y }); }
  }
  /** 水しぶき。冠が立ち、ちぎれて粒になって落ちる */
  splash(p, n = 8, s = 1) {
    const w0 = this.wet?.(p) ?? 0, y = p.y + (w0 > 0 && w0 < 3 ? w0 : 0), k = Math.pow(n / 14, .45), w = .62 * s * k, c = [.76, .79, .80], P = { y0: y }; if (w0 > .004) this.hamon(p, y, Math.min(2.6, .6 + w)); else if (n > 7) this.shirusu(0, p, Math.min(3, w * 1.5), undefined, 14 + w * 6);
    if (w < .30) { this.hane(p, y, Math.min(14, 5 + n), Math.max(.7, w * 4)); return; } /* 小さい飛沫に、冠の絵は使わない */
    this.put(CROWN, { x: p.x, y, z: p.z }, { x: 0, y: 0, z: 0 }, Math.max(.10, w), c, .85, cl(.48 + w * .22, .42, 1.1), { ...P, em: -3, gw: w * .25, fr: 1, in: .02 }).e9 = rnd(0, .10);
    if (n >= 20) { this.hane(p, y, 46, 1.2 + w * 1.2, 0, 0, 1.5 + Math.min(1.3, w * .7)); /* 高さをばらし、草の束に見せない */ const a0 = rnd(0, 6.283); for (let i = 0; i < 6; i++) { const a = a0 + i * 1.047 + rnd(-.3, .3), u = w * rnd(.5, .9), q = { x: p.x + Math.cos(a) * w * .42, y, z: p.z + Math.sin(a) * w * .42 }; this.put(CROWN, q, { x: Math.cos(a) * u, y: 0, z: Math.sin(a) * u }, w * rnd(.42, .72), c, .9, rnd(.5, .85), { ...P, em: -3, d: 1.5, gw: w * .3, fr: .9, in: .02 }).e9 = rnd(.03, .2); if (i % 2) { const b = a + rnd(-.4, .4), v = w * rnd(1.6, 2.6); this.put(SPRAY, { x: q.x, y: y + .04, z: q.z }, { x: Math.sin(b) * v * .7, y: v * rnd(.7, 1.3), z: Math.cos(b) * v * .7 }, w * rnd(.40, .62), c, .9, rnd(.5, .8), { ...P, em: -3, d: 1.2, g: -5, gw: w * .45, fr: .7, in: .01 }).e9 = rnd(.05, .25); } } this.put(SMOKE, { x: p.x, y: y + w * .4, z: p.z }, { x: 0, y: .9 * s, z: 0 }, w * .7, c, .15, .9, { ...P, gw: w * .8, d: 2, wi: .8, ro: rnd(0, 6) }); }
    const t = Math.min(40, Math.round(n * .7)); for (let i = 0; i < t; i++) { const a = rnd(0, 6.283), u = rnd(.5, 2.2) * Math.sqrt(s); this.put(GRAIN, { x: p.x, y: y + .03, z: p.z }, { x: Math.cos(a) * u, y: rnd(1.4, 3.6) * Math.sqrt(s), z: Math.sin(a) * u }, rnd(.004, .013) * Math.sqrt(s), [.62, .68, .70], .8, rnd(.4, .8), { g: -9.8, d: .5, st: .026, em: 1, y0: y }); }
  }
  /** 水面に広がる輪。盛り上がりの前と後ろで空の映りが変わるだけで、色は塗らない。s 大きさ */
  hamon(p, y, s = 1) { const H = this.hm ??= this.hamonM(); const q = H.L[H.i = (H.i + 1) % H.L.length]; q.x = p.x; q.y = y; q.z = p.z; q.s = s; q.t = 0; q.T = .75 + s * .35; H.on = 1; }
  hamonM() {
    const n = 24, g = new THREE.InstancedBufferGeometry(), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), B = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aH', A); g.setAttribute('aK', B); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ name: 'hamon', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, fogDensity: { value: this.W.scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() } }, vertexShader: `attribute vec4 aH; attribute vec2 aK; varying vec2 q; varying vec3 w; flat varying vec3 k; flat varying vec3 e;
${LIT()}
      void main(){ q=position.xz*1.15; w=aH.xyz+vec3(q.x,0.,q.y)*aH.w; k=vec3(aK,aH.w); e=giLight(aH.xyz,vec3(0.,1.,0.),vec3(0.,1.,0.))*.318; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `varying vec2 q; varying vec3 w; flat varying vec3 k; flat varying vec3 e;
${LIT()}
      void main(){ vFogW=w; float r=length(q), a=atan(q.y,q.x), d=(r-1.+(vn(vec2(a*2.+k.y*40.,k.y*9.))-.5)*.10)*k.z; float wl=.055+.085*k.z, en=exp(-d*d/(wl*wl*3.2))*smoothstep(1.15,1.02,r)*smoothstep(.18,.74,vn(vec2(a*1.9+k.y*70.,r*1.5))*.7+vn(vec2(a*6.1+k.y*30.,r*5.))*.3), sl=cos(d/wl*4.4)*en*k.x; if(abs(sl)<.012) discard;
        vec2 u=q/max(r,1e-3); vec3 V=normalize(cameraPosition-w), n=normalize(vec3(-u.x*sl*.62,1.,-u.y*sl*.62)), R=reflect(-V,n); R.y=abs(R.y); float f=.03+.97*pow(1.-clamp(dot(n,V),0.,1.),5.); vec3 c=atmos(R)*clamp(dot(e,vec3(1.2)),.25,1.)*min(.70,f*1.9+.08); float sd=sl*(.85*dot(u,normalize(V.xz+1e-4))+.15*dot(u,vec2(.6,.8))), hi=max(0.,sd), lo=max(0.,-sd), A=min(.26,hi*.50)+min(.36,lo*.70); if(A<.010) discard; c=mix(vec3(.022,.036,.042)*(.5+e),c,hi/(hi+lo+1e-4)); gl_FragColor=vec4(applyFog(min(c,vec3(.7)),w)*A,A); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 9; o.visible = false; this.R.scene.add(o); return { g, A, B, o, i: 0, on: 1, L: [...Array(n)].map((_, i) => ({ x: 0, y: -999, z: 0, s: .01, t: i ? 9 : 0, T: 1 })) };
  }
  /** 地面の跡。ty 0 水の染み 1 焦げ 3 足のくぼみ 4 濡れた靴の跡。r 半分の長さ m、a 向き、L 残る秒、k 濃さ。足跡64・ほか32を使い回す */
  shirusu(ty, p, r, a = rnd(0, 6.283), L = 20, k = 1) {
    const C = this.R.cam.position; if (Math.hypot(C.x - p.x, C.z - p.z) > 45) return; const P = this.plane(p); if (P.y0 < -9e3 || Math.abs(P.y0 - p.y) > .6) return; const H = this.sr ??= this.srM(), i = ty > 2 ? (H.f = (H.f + 1) % 64) : 64 + (H.o = (H.o + 1) % 32);
    H.P.setXYZW(i, p.x, P.y0, p.z, r); H.N.setXYZW(i, P.gx, P.gz, a, ty); H.C.setXYZW(i, this.R.time.value, L, Math.random(), k); H.P.needsUpdate = H.N.needsUpdate = H.C.needsUpdate = true; H.o9.visible = true; H.end = Math.max(H.end, this.t + L);
  }
  /** 一歩。s 足もとの材（audio.js の surf）、soak 靴の濡れ 0〜1 */
  ashiato() { return; } // 付けない（オーナー、2026-12-26「足跡みたいなの不自然だからいらない」）。戻す時は下の ashiato0 を使う
  ashiato0(p, face, s, soak, sc = 1, beast = 0) {
    if (beast || (this.wet?.(p) ?? -9) > .01) return; const kubo = { sand: 1, salt: .85, mud: .40, snow: .70 }[s]; if (kubo && s === 'mud' && !this.W.t?.code?.(p.x, p.z) && p.y > (this.W.waterLevel?.(p.x, p.z) ?? this.W.tide ?? -9) + 1.0) return; if (kubo) this.shirusu(3, p, .150 * sc, face + rnd(-.07, .07), s === 'snow' ? 60 : 34, kubo); else if (soak > .12 && /stone|wood|gravel|iron/.test(s)) this.shirusu(4, p, .150 * sc, face + rnd(-.07, .07), 5 + soak * 9, Math.min(1, soak * 1.3));
  }
  /** 足が着いた瞬間を拾う（毎コマ）。音の仕組みとは別：音を切っていても、まだ鳴らせなくても付く。A は足もとの材を見る式（surf）だけを借りる */
  fumu(P, foes, A, busy) {
    const Z = this.z9 ??= Object.create(A); Z.W = this.W; const T = this.t, one = (f, me) => {
      const b = f.body; if (!b || f.dead || f.hid || f.under || f.air || f.inAir || f.swim || f.cl || f.gl || me && busy || /roll|^down|^die|^wake/.test(f.cn ?? '')) { f.a9 = null; return; } const q = f.a9 ??= { wt: f.w9 ?? 0, ph: f.ph ?? 0 }, F = f.feet ?? (me ? f.mo?.F : null) ?? b.steps?.f; if (F && F === b.steps?.f || b.legs) return; /* 獣の足は形が違うので付けない */
      const put = (x, z) => { const p = { x, y: f.pos.y, z }, w = this.wet?.(p) ?? -9; if (w > .004) { q.wt = f.w9 = 1; return; } this.ashiato(p, f.face, Z.surf(p), q.wt, f.sc ?? 1); q.wt = f.w9 = Math.max(0, q.wt - .07); };
      if (F?.[0]) { for (const g of F) { const o = !!g.on; if (o && g.k9 === false && !(T - (g.u9 ?? -9) < .16)) { put(g.px ?? g.x ?? f.pos.x, g.pz ?? g.z ?? f.pos.z); g.u9 = T; } g.k9 = o; } return; }
      const o = q.ph, n = q.ph = f.ph ?? 0; if ((f.w ?? 0) > .5 && !f.c && (o < .02 && n >= .02 && n < .5 || o < .52 && n >= .52 || n < o && n > .02 && o > .52)) { q.s = -(q.s ?? 1); put(f.pos.x + Math.cos(f.face) * .09 * q.s, f.pos.z - Math.sin(f.face) * .09 * q.s); }
    }; one(P, 1); for (const f of foes) if (Math.abs(f.pos.x - P.pos.x) < 16 && Math.abs(f.pos.z - P.pos.z) < 16) one(f, 0);
  }
  srM() {
    const n = 96, g = new THREE.InstancedBufferGeometry(), at = k => { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const P = at('aP'), N = at('aN'), C = at('aC'); C.array.fill(-1e6); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ name: 'shirushi-ato', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, fogDensity: { value: this.W.scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() }, t: this.R.time }, vertexShader: `attribute vec4 aP,aN,aC; uniform float t; varying vec2 q; flat varying vec4 k; flat varying vec3 vE; flat varying vec3 vS;
${LIT()}
      void main(){ float age=t-aC.x, e=(1.-smoothstep(aC.y*.55,aC.y,age))*step(0.,age); vec3 u=vec3(0.,1.,0.), w=aP.xyz+u*.06; e*=smoothstep(42.,28.,distance(w,cameraPosition)); if(e<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } float foot=step(2.5,aN.w);
        vec3 n=normalize(vec3(-aN.x,1.,-aN.y)), d=vec3(sin(aN.z),0.,cos(aN.z)), tt=normalize(d-n*dot(d,n)), b=cross(n,tt); q=position.xy; k=vec4(aN.w,age,aC.z,e*aC.w); vE=giLight(w,u,u)*.318; vec2 l=vec2(dot(SUN,tt),dot(SUN,b)); vS=vec3(normalize(l+1e-4),sunVis(w,u)); vec4 m=viewMatrix*vec4(aP.xyz+n*.012+(tt*q.x+b*q.y*mix(1.,.46,foot))*aP.w,1.); m.xyz*=1.-.02/length(m.xyz); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 q; flat varying vec4 k; flat varying vec3 vE; flat varying vec3 vS;
${LIT()}
      float kutsu(vec2 p){ /* 形・大きさ・暗さは、世界に元から在る足跡（terrain.js）と同じ：前 半径 9.8×5.2cm、踵 4.8×3.8cm、全長 29cm */ float a=length((p-vec2(.333,.087))/vec2(.653,.754)), b=length((p+vec2(.613,0.))/vec2(.320,.551)); return 1.-smoothstep(.72,1.05,min(a,b)+(vn(p*vec2(5.,3.)+k.z*40.)-.5)*.14); }
      void main(){ float ty=k.x, e=k.w, keep=1.; vec3 add=vec3(0.); vec2 s=q+k.z*50.;
        if(ty>3.5){ keep=1.-.46*e*kutsu(q)*(.75+.5*vn(s*4.)); }
        else if(ty>2.5){ vec2 l=vS.xy*vec2(1.,2.17)*.13; float h=kutsu(q), a=h*(1.-kutsu(q+l)), b=h*(1.-kutsu(q-l)), r=(1.-h)*kutsu(q*.80); keep=1.-e*(.30*h+a*(.10+.30*vS.z)); add=e*(b*.055+r*.022)*(hiFx()*vS.z*.5+vE); }
        else if(ty<.5){ float r=length(q), n=vn(s*2.3)*.6+vn(s*6.1)*.4, o=smoothstep(.98,.62,r+(n-.5)*.85), t2=smoothstep(.70,.76,vn(s*9.))*smoothstep(1.,.80,r); o=max(o,t2*.8)*smoothstep(1.,.78,r); /* 板の端で必ず消す：四角い濃い跡が残った（初見の二人） */ keep=1.-e*.50*o; add=e*o*vE*.030; }
        else { float r=length(q); vec2 d=q/max(r,.02); float n=vn(d*3.4+k.z*30.+r*.6)*.55+vn(s*5.)*.45, o=smoothstep(1.,.20,r+(n-.5)*.95)*smoothstep(1.,.80,r), hi=max(0.,1.-k.y/3.)*smoothstep(.70,.86,vn(s*13.))*smoothstep(.8,.2,r); keep=1.-e*.88*o; add=e*(vE*.030*smoothstep(.2,.8,o)*vn(s*17.)+vec3(2.6,.62,.10)*hi); }
        if(keep>.996&&add.x<.002) discard; gl_FragColor=vec4(add,keep); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; this.R.scene.add(o); return { P, N, C, o9: o, f: 0, o: 0, end: 0 };
  }
  /** 燃え続ける火。me は持ち主（毎コマ呼ぶ。呼ばなくなれば消える）。w 半分の幅 m、p は火の根もと。lean は横への倒れ */
  hi(me, p, w, col, al = 1, lean = 0) { let q = me.hiq; if (!q || q.own !== me) { q = me.hiq = this.put(FIRE, p, null, w, col, al, .25, { fps: 27, d: 0 }); q.own = me; } q.l = q.L = .25; q.r = w; q.c = col; q.al = al; q.ro = lean; const c = Math.cos(lean); q.x = p.x; q.y = p.y + w * .62 * c; q.z = p.z; return q; }
  /** 残響（死んだ所に残る物）と、落ちている品。光の玉は置かない：地面の灰と塩が寄り集まり、細く立ちのぼる。返す物は場面に置いて使い、外せば止まる */
  tama(k = 'shina') {
    const o = new THREE.Object3D(), me = { tick: dt => this.tamaStep(me, dt), o, k, a: rnd(0, 6.28), n: 0, m: 0, e: rnd(0, 1.5), far: 0 }; this.R.scene.add(o); this.src.add(me); return o;
  }
  /** 残響の根もと：寄り集まった灰の黒い跡に、塩が縁取る。砂の上でも暗い床でも、立つ筋の足もとが読める */
  haiba() {
    const k = new THREE.ShaderMaterial({ name: 'haiba', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...G, fogDensity: { value: this.W.scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() }, t: this.R.time }, vertexShader: `varying vec2 q; varying vec3 w; flat varying vec3 vL;
${LIT()}
      void main(){ q=position.xz; w=(modelMatrix*vec4(position*.62,1.)).xyz; vec3 u=vec3(0.,1.,0.), o=modelMatrix[3].xyz+u*.1; vL=hiFx()*sunVis(o,u)*.30+giLight(o,u,u)*.318+lampLight(o,u)*.3; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform float t; varying vec2 q; varying vec3 w; flat varying vec3 vL;
${LIT()}
      void main(){ vFogW=w; float r=length(q), a=atan(q.y,q.x), s=vn(vec2(a*5.+sin(r*5.)*.9,r*2.4+t*.10)+9.)*.55+vn(vec2(a*13.,r*5.+t*.22)+3.)*.45, n=vn(q*9.)*.6+vn(q*23.)*.4; float ash=smoothstep(.98,.18,r+(s-.5)*1.05); float ri=smoothstep(.16,.0,abs(r-.50-(n-.5)*.34)), salt=ri*smoothstep(.48,.66,vn(q*31.)*.6+n*.4)+smoothstep(.70,.78,vn(q*47.+5.))*smoothstep(.95,.5,r)*.7; float o=clamp(ash*.88+salt,0.,1.)*smoothstep(1.,.86,r); if(o<.01) discard; vec3 c=mix(vec3(.030,.027,.026)*(.7+.6*n),vec3(.74,.77,.77),clamp(salt,0.,1.))*vL; gl_FragColor=vec4(applyFog(c,w)*o,o); }` });
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), k); m.renderOrder = 5; return m;
  }
  tamaStep(q, dt) {
    const o = q.o; if (!o.parent) { this.src.delete(q); return; } if (!o.visible) return; const c = this.R.cam.position, p = o.position, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); if (d > 220) return; dt = Math.min(dt, .1); q.a += dt * 1.1;
    if (d < 45 && (q.y === undefined || (q.yt = (q.yt ?? 0) - dt) < 0)) { q.yt = 3; const g = this.ground(p.x, p.y, p.z); q.y = g > -9e3 && p.y - g < 2.6 ? g : p.y - .65; } const y = q.y ?? p.y - .65;
    if (q.k === 'soul') {
      if (d < 60) { const m = q.wa ??= this.haiba(); if (!m.parent) o.add(m); if (q.wy !== y || q.wx !== p.x) { q.wy = y; q.wx = p.x; const P = this.plane({ x: p.x, y: y + .2, z: p.z }), g = P.y0 > -9e3; m.position.set(0, (g ? P.y0 : y) - p.y + .018, 0); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(g ? -(P.gx ?? 0) : 0, 1, g ? -(P.gz ?? 0) : 0).normalize()); } }
      if (d < 45) { for (q.n += dt * 60; q.n > 1; q.n--) { const a = rnd(0, 6.283), r = rnd(.7, 1.9), s = rnd(.7, 1.3), al = Math.random() < .3; this.put(GRAIN, { x: p.x + Math.cos(a) * r, y: y + .03, z: p.z + Math.sin(a) * r }, { x: -Math.cos(a) * r * .95 * s - Math.sin(a) * .8, y: rnd(.05, .35), z: -Math.sin(a) * r * .95 * s + Math.cos(a) * .8 }, rnd(.004, .010), al ? [.62, .78, .80] : [.56, .55, .52], .9, rnd(1, 1.7), { g: .55, d: .45, tu: .5, st: .03 }); } // 地面の粉が、回りながら寄って昇る
        // 立つのは煙でなく、灰と塩の細い三筋。撚り合わさって昇り、先で解けて消える（粒の場所は毎コマ式で決める。風には流されない）
        const S = q.S ??= [], M = 62; for (let k = 0; k < M * 3; k++) { let s = S[k]; if (!s || s.own !== q) { const f = Math.random(); s = S[k] = this.put(GRAIN, p, null, 0, f < .52 ? [.050, .046, .044] : f < .70 ? [.24, .23, .22] : [.88, .92, .92], 1, .3, { d: 0, st: .066, em: f < .70 ? 0 : .10 }); s.own = q; s.j = rnd(0, 1); s.jx = (rnd(-1, 1) + rnd(-1, 1)) * .020; s.jz = (rnd(-1, 1) + rnd(-1, 1)) * .020; } const i = k % 3, h = (Math.floor(k / 3) / M + s.j * .02 + q.a * .10) % 1, th = i * 2.094 + h * 7.5 + q.a * 1.1, r = .20 * Math.pow(1 - h, 1.7) + .016 + .10 * Math.max(0, h - .72) + .022 * Math.sin(h * 11 + q.a * 1.7 + i * 2) + .012 * Math.sin(h * 27 - q.a * 2.3 + i), c = Math.cos(th), t = Math.sin(th), w = .5 + .5 * Math.sin(h * 40 + i * 5 + s.j * 6), z = 1 / Math.hypot(r * 7.5, 1.5);
          s.x = p.x + c * r + s.jx * (.5 + h); s.z = p.z + t * r + s.jz * (.5 + h); s.y = y + .02 + h * 1.75; s.u = -t * r * 7.5 * z; s.v = 1.5 * z; s.w = c * r * 7.5 * z; s.r = (.0050 + .0100 * w * w * (.3 + s.j)) * (1 - .45 * h); s.al = .95 * Math.min(1, h * 9) * Math.min(1, (1 - h) * 2.4) * (.45 + .55 * w); s.l = s.L = .3; s.g = 0; }
        for (q.e += dt * 8; q.e > 1; q.e--) this.put(EMBER, { x: p.x + rnd(-.3, .3), y: y + rnd(.05, .5), z: p.z + rnd(-.3, .3) }, { x: 0, y: rnd(.3, .8), z: 0 }, rnd(.0035, .007), [1.0, 2.5, 2.8], .9, rnd(1, 2), { g: .15, d: .6, tu: 1.1, wi: .15, st: .02 }); }
      else for (q.far += dt * .9; q.far > 1; q.far--) this.put(SMOKE, { x: p.x, y: y + .5, z: p.z }, { x: 0, y: 2.2, z: 0 }, d * .012, [.55, .66, .68], .42, 5, { d: .1, gw: d * .004, em: .22, wi: .1, tu: .2, ro: rnd(-.4, .4), fr: .9, in: .15 }); // 遠くからは、細い灰の柱で場所が分かる
    } else if (d < 42) { const k = 1 - Math.max(0, d - 22) / 20, w = 1 + d * .05; for (q.e += dt * 2.4 * k; q.e > 1; q.e--) this.put(EMBER, { x: p.x + rnd(-.28, .28), y: y + rnd(.02, .5), z: p.z + rnd(-.28, .28) }, { x: 0, y: rnd(.08, .3), z: 0 }, rnd(.003, .006) * w, q.k === 'echo' ? [2.4, 2.2, 1.6] : [3.2, 2.2, .9], .9, rnd(.8, 1.8), { g: .1, d: .8, tu: .6, wi: .2, st: .02 }); }
  }
  /** 導きの風に乗る、土地の粉の薄い煙。足もとの後ろの地面から出て、体の横を通り過ぎる */
  kaze(p, d, k, dt) {
    if (k < .15) return; const c = this.kc && this.t - this.kt < 1 ? this.kc : (this.kt = this.t, this.kc = this.iro(p)), rg = this.W.region?.(p.x, p.z) ?? 6, ho = rg === 1 || rg === 2 || rg === 6; // 葦・苔・島は枯れ穂、ほかは粉
    const at = (b, s) => { const x = p.x + d.x * b - d.z * s, z = p.z + d.z * b + d.x * s; return { x, y: this.ground(x, p.y + .5, z), z }; }, fuku = .72 + .28 * Math.sin(this.t * 2.3);
    if (this.ok) for (this.kn = (this.kn ?? 0) + dt * 7 * k; this.kn > 1; this.kn--) { const q = at(rnd(-2.6, 5), (Math.random() < .5 ? -1 : 1) * rnd(.6, 1.9)); if (q.y < -9e3) continue; const y0 = q.y; q.y += rnd(.02, .10); this.put(SMOKE, q, { x: d.x * 3.8 * fuku, y: rnd(.0, .08), z: d.z * 3.8 * fuku }, rnd(.16, .30), c, rnd(.05, .11) * k, rnd(1.0, 1.6), { d: .2, gw: .28, tu: .3, ro: rnd(-.5, .5), y0, fr: .8, in: .25, em: -2 }); }
    for (this.kg = (this.kg ?? 0) + dt * 20 * k; this.kg > 1; this.kg--) { const q = at(rnd(-3, 7), (Math.random() < .5 ? -1 : 1) * rnd(.5, 1.9)); if (q.y < -9e3) continue; const y0 = q.y, h = rnd() ** 2.2; q.y += .03 + .50 * h; /* 足もとの横から出て、地面の近くを這う。体には重ねない */ const v = rnd(3.2, 5.2) * fuku; this.put(GRAIN, q, { x: d.x * v, y: rnd(-.1, .55), z: d.z * v }, rnd(.004, .009) * (ho ? 1.25 : 1), ho ? (Math.random() < .35 ? [.17, .12, .06] : [.52, .41, .22]) : rg === 5 ? [.80, .84, .90] : c.map(v => v * rnd(.7, 1.3)), .95, rnd(1.1, 1.9), { g: -.45, d: .22, tu: 1.6, st: .010, y0: y0, bo: 1 }); }
  }
  /** 地を走る衝撃の輪の、先頭の土煙と水。r いまの半径、sp 速さ、dm 当たる輪は濃く（避ける物だと分かるように） */
  wa(p, r, sp, dt, dm, mizu = 0) { // mizu：水の張っていない床でも、水の波として描く
    if (!this.ok) return; const k = dm ? 1 : .6; const mz = mizu || (this.wet?.({ x: p.x + r, y: p.y, z: p.z }) ?? 0) > .004 || (this.wet?.(p) ?? 0) > .004; this.wn = (this.wn ?? 0) + dt * (mz ? Math.min(420, 90 + r * 42) : Math.min(150, 34 + r * 9)) * k; const c = this.iro(p); for (; this.wn > 1; this.wn--) { const a = mz ? (this.wo = ((this.wo ?? 0) + 2.39996) % 6.28319) + rnd(-.12, .12) : rnd(0, 6.283), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, q = { x, y: p.y, z }, w8 = this.wet?.(q) ?? 0, w = Math.max(w8, mizu * .03), y = w8 > .004 ? p.y + w8 : this.ground(x, p.y + .6, z); if (y < -9e3 || mizu && Math.abs(y - p.y) > 1.3) continue; const u = sp * .55, h = rnd(.42, .72) * (dm ? 1.15 : .85); q.y = y; if (w > .004 && !mizu) { const v = sp * rnd(.70, .92), z9 = [.80, .83, .84], s9 = dm ? 1.15 : .85; this.hane(q, y, dm ? 3 : 2, s9, Math.sin(a) * v * .55, Math.cos(a) * v * .55); continue; } if (w > .02) { const aw = Math.random() < .5, v = sp * rnd(.72, .92), z9 = [.80, .83, .84]; this.put(aw ? TSUCHI : CROWN, q, { x: Math.sin(a) * v, y: 0, z: Math.cos(a) * v }, (aw ? rnd(.34, .60) : rnd(.38, .82)) * (dm ? 1.15 : .8), z9, aw ? .8 : .95, aw ? rnd(.30, .46) : rnd(.34, .56), { y0: y, d: .9, gw: aw ? .5 : .35, fr: aw ? .55 : .8, in: .05 }); if (Math.random() < .5) this.put(GRAIN, { x, y: y + .05, z }, { x: Math.sin(a) * v, y: rnd(1.4, 3.8), z: Math.cos(a) * v }, rnd(.005, .014), [.62, .68, .70], .8, rnd(.4, .7), { g: -9.8, d: .5, st: .026, em: 1, y0: y }); continue; } this.put(w > .02 ? CROWN : TSUCHI, q, { x: Math.sin(a) * u, y: 0, z: Math.cos(a) * u }, h, w > .02 ? [.60, .64, .66] : c, dm ? .72 : .42, rnd(.42, .70), { y0: y, d: 2.4, gw: .7, fr: .7, in: .06 }); if (Math.random() < .35) this.put(GRAIN, { x, y: y + .05, z }, { x: Math.sin(a) * u, y: rnd(1.6, 3.6), z: Math.cos(a) * u }, rnd(.006, .018), w > .02 ? [.62, .68, .70] : c.map(v => v * .6), 1, .6, { g: -9.8, d: .5, bo: 1, y0: y }); }
  }
  /** 水の上を走る輪：線でなく、盛り上がった水。前が切り立ち、頂が白く崩れる。大きさは輪の半径（scale.x）、厚みは 1.5m のまま。H 高さ m */
  nami(H = .42, dm = 0) {
    const n = 96, m = 9, P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i / n * Math.PI * 2; P.push(Math.sin(a), j / m, Math.cos(a)); if (i < n && j < m) { const v = i * (m + 1) + j; I.push(v, v + m + 1, v + 1, v + 1, v + m + 1, v + m + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const k = new THREE.ShaderMaterial({ name: 'nami', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { ...G, fogDensity: { value: this.W.scene?.fog?.density ?? .0011 }, fogColor: { value: new THREE.Color() }, k: { value: 1 }, u: { value: 1 }, t: this.R.time, H: { value: H }, dr: { value: 1 }, gy: { value: new Float32Array(25) }, dm: { value: dm ? 1 : 0 } }, vertexShader: `uniform float t,k,H,dr,dm,gy[25]; varying vec3 w; varying vec2 q; varying float vS; flat varying float vR;
${LIT()}
      void main(){ float R=length(modelMatrix[0].xyz), a=atan(position.x,position.z), v=position.y, n1=vn(vec2(a*R*.55+20.,t*1.3))*.6+vn(vec2(a*R*1.7+40.,t*2.6))*.4, th=min(2.8,R), h=pow(smoothstep(0.,.78,v),1.6)*smoothstep(1.,.84,v); vec2 d=position.xz; float r=max(0.,R-dr*(th*(1.-v)-.5)+(n1-.5)*.35*smoothstep(1.,4.,R)), g8=fract(a/6.28318+1.)*24.; int i8=int(min(g8,23.)); vec3 o=modelMatrix[3].xyz; o.y+=mix(gy[i8],gy[i8+1],g8-float(i8)); /* 頂（v=.8）が、当たる半径の上に来る。dr −1 は壁で返って内へ戻る波 */ w=o+vec3(d.x*r,H*mix(.42,.75,dm)*h*(mix(.25,.50,dm)+mix(1.5,1.0,dm)*n1)*smoothstep(0.,.22,k)*smoothstep(0.,1.2,R),d.y*r); q=vec2(a*R,v); vR=R; vS=sunVis(w,vec3(0.,1.,0.)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `uniform float t,k,H,dm; varying vec3 w; varying vec2 q; varying float vS; flat varying float vR;
${LIT()}
      void main(){ vFogW=w; vec3 n=normalize(cross(dFdx(w-cameraPosition),dFdy(w-cameraPosition))); if(n.y<0.) n=-n; n=normalize(n+vec3(vn(w.xz*3.1+t)-.5,0.,vn(w.zx*3.3-t)-.5)*.55+vec3(vn(w.xz*13.+t*1.7)-.5,0.,vn(w.zx*13.7-t*1.5)-.5)*.5); vec3 V=normalize(cameraPosition-w), r=reflect(-V,n); r.y=abs(r.y); float f=.03+.97*pow(1.-clamp(dot(n,V),0.,1.),5.), v=q.y; vec3 e=giLight(w,vec3(0.,1.,0.),r)*.318; vec3 c=mix(vec3(.022,.034,.036)+vec3(.035,.060,.058)*e*smoothstep(.45,.85,v),atmos(r)*clamp(dot(e,vec3(1.2)),.25,1.),f); /* 薄い頂ほど、光を通して緑に明るい */
        // 泡は、頂の崩れた所と、後ろに引く網の目だけ。前の面は暗い水のまま、床が透ける
        vec2 p=vec2(q.x,v*1.5); p+=vec2(vn(p*2.3+t*.6),vn(p*2.3+9.-t*.5))*.45; float n1=vn(p*4.1+vec2(0.,-t*1.6)), n2=vn(p*11.+vec2(3.,-t*2.7)), n3=vn(p*27.+5.), br=smoothstep(.34,.66,vn(vec2(q.x*.75,t*.9))*.7+n1*.3);
        float ami=(1.-smoothstep(.02,.13,abs(n1-.5)))*.6+(1.-smoothstep(.02,.16,abs(n2-.5)))*.5, fo=smoothstep(mix(.070,.115,dm),.012,abs(v-.80-(n1-.5)*.07))*(.60+.40*br)*smoothstep(.15,.50,n2*.6+n3*.5), ta=ami*pow(smoothstep(.0,.86,v),1.8)*smoothstep(.93,.84,v)*(.35+.75*br)*smoothstep(.25,.62,n3*.55+n2*.45), su=0.; fo*=.85;
        float aw=clamp(fo+ta+su,0.,1.); vec3 wh=vec3(.58,.62,.64)*(hiFx()*vS*.085+e*.72)*(.62+.5*n3); c=mix(c,wh,aw); c+=vec3(9.,5.8,3.3)*pow(max(dot(r,SUN),0.),300.)*vS; float a=clamp(max(smoothstep(.45,.80,v)*smoothstep(.98,.84,v)*mix(mix(.10,.42,f)*(.4+.6*br),.62,dm*.8),aw*.85),0.,1.)*smoothstep(1.,.93,v)*smoothstep(0.,.06,v)*smoothstep(0.,.25,k); if(a<.004) discard; gl_FragColor=vec4(applyFog(c,w)*a,a); }` });
    sugu(k); const o = new THREE.Mesh(g, k); o.frustumCulled = false; return o;
  }
  /** 当たった瞬間の光。体・床・煙を、灯の仕組みで本当に照らす。t 秒で消える */
  hikari(p, c = [1, .60, .26], k = 9, r = 3.2, t = .10) { const h = this.hk; if (h && h.k * (h.t / h.L) > k) return; this.hk = { p: { x: p.x, y: p.y, z: p.z }, c, k, r, t, L: t }; }
  /** 画のゆがみの輪。r0→r1（m）へ広がり、t 秒で消える。w は強さ（画の高さの割合） */
  yugami(p, r0, r1, w, t) { const L = this.yu ??= []; if (L.length > 2) L.shift(); L.push({ x: p.x, y: p.y, z: p.z, r0, r1, w, t, L: t }); }
  /** 刃と体の当たり：液の飛沫（向き d）と薄いもや */
  chi(p, d, c, k = 1, wet = 1, omo = 0) {
    if (!this.ok) return; const v = { x: d.x * 1.6, y: d.y * 1.6 + .25, z: d.z * 1.6 }; this.put(SPRAY, p, v, .44 * k * rnd(.85, 1.15), c, .95, omo ? rnd(.24, .30) : rnd(.40, .52), { d: omo ? 1.4 : 2.2, g: omo ? -10 : -2.4, gw: (omo ? .15 : .30) * k, fr: omo ? .9 : .62, in: .01 }); if (k > 1.1 && !omo) this.put(SPRAY, p, { x: v.x * .7 + rnd(-.5, .5), y: v.y + rnd(.2, .8), z: v.z * .7 + rnd(-.5, .5) }, .32 * k, c, .85, rnd(.38, .5), { d: 2, g: -2.4, gw: .25, fr: .7, in: .01 });
    if (wet) this.put(SMOKE, p, { x: d.x * .9, y: d.y * .5, z: d.z * .9 }, .13 * k, c, .30, .42, { d: 4, gw: .5, ro: rnd(0, 6), fr: .6, in: .02 });
  }
  /** 石・塩・氷・木に当たった粉 */
  kona(p, d, c, k = 1) { if (this.ok) for (let i = 0; i < 2; i++) this.put(SMOKE, p, { x: d.x * rnd(.5, 1.4) + rnd(-.3, .3), y: d.y * .8 + rnd(.1, .5), z: d.z * rnd(.5, 1.4) + rnd(-.3, .3) }, rnd(.10, .17) * k, c, rnd(.38, .55), rnd(.7, 1.1), { d: 3.2, gw: .42 * k, g: -.3, ro: rnd(-1, 1), tu: .3, wi: .4, fr: .62, in: .02 }); }
  /** 踏み込み・転がり・後ろ跳びで、足が蹴る。技の進みの始まりで一度だけ */
  ashi(f, me) { const c = f.c, m = c?.mv; if (!c || f.t < (f.t9 ?? 0)) f.kd9 = 0; f.t9 = f.t; if (!m || f.kd9 || f.t < m[0]) return; f.kd9 = 1; const l = Math.abs(m[2]); if (l < .25 || f.inAir || f.air) return; const a9 = f.face + (m[2] > 0 ? Math.PI : 0), k9 = cl(l * .55, .35, 1.25) * Math.min(1.6, f.sc ?? 1); if (f.y8) this.fumi(f.pos, a9, k9, f.y8(f.pos), f.kz8); else this.keri(f.pos, a9, k9); }
  /** カメラが決まった後に呼ぶ：光とゆがみ */
  ato(dt) {
    const C = this.R.cam, H = this.hk; if (H) { H.t -= dt; if (H.t <= 0) this.hk = null; else { const u = H.t / H.L; G.uLP.value[3].set(H.p.x, H.p.y, H.p.z, H.r * 1.6); G.uLA.value[3].set(0, 0, 0, 1); G.uLC.value[3].set(...H.c).multiplyScalar(H.k * u * u); } }
    const U = this.R.mEnd?.uniforms.uWarp?.value; if (!U) return; let n = 0; const L = this.yu ??= [], f = 1 / Math.tan(C.fov * Math.PI / 360) / 2, a = this.q9 ??= new V3(), put = (x, y, z, r, w) => { a.set(x, y, z).applyMatrix4(C.matrixWorldInverse); const d = -a.z; if (d < .4 || n > 3) return; a.applyMatrix4(C.projectionMatrix); const h = r * f / d; if (Math.abs(a.x) > 1 + h * 2 || Math.abs(a.y) > 1 + h * 2) return; U[n++].set(a.x * .5 + .5, a.y * .5 + .5, Math.min(h, .7), w); };
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; if (q.t <= 0) { L.splice(i, 1); continue; } const u = 1 - q.t / q.L, e = 1 - (1 - u) * (1 - u); put(q.x, q.y, q.z, q.r0 + (q.r1 - q.r0) * e, q.w * (1 - u)); }
    for (const q of this.p) if (n < 4 && q.ty === FIRE) put(q.x, q.y + q.r * .9, q.z, q.r * 1.25, -.0024 * q.al); if (!this.hi9 || (this.hj9 = (this.hj9 ?? 0) + dt) > .5) { this.hj9 = 0; this.hi9 = (this.W.life?.src ?? []).filter(o => o.k === 'fire' && Math.hypot(o.x - C.position.x, o.z - C.position.z) < 26); } for (const o of this.hi9) if (n < 4 && o.k === 'fire' && Math.hypot(o.x - C.position.x, o.z - C.position.z) < 14) { const z = o.d.s ?? .5; put(o.x, (o.y ?? o.g) + z * 1.9, o.z, z * 1.9, -.0026); }
    for (; n < 4; n++) U[n].set(0, 0, 0, 0);
  }
  step(dt) {
    const L = this.p, R = this.R, W = this.wind; TOKI.t += dt; this.t += dt; if (!this.ok && !this.ld && this.on && this.R.r?.extensions && this.t > (this.rt ?? 0)) this.load();
    for (const s of this.src) s.tick(dt, this); if (this.sr && this.t > this.sr.end && this.t > (this.sr.t0 ??= this.t + 1)) this.sr.o9.visible = false;
    { const H = this.hm; if (H?.on) { let n = 0; for (const q of H.L) { q.t += dt; const u = q.t / q.T; if (u >= 1) continue; const R0 = q.s * (.10 + 1.05 * Math.pow(u, .72)); H.A.setXYZW(n, q.x, q.y + .006, q.z, R0); H.B.setXY(n, Math.pow(1 - u, 1.4) * Math.min(1, u * 9), (q.x * 7.3 + q.z * 3.1) % 1); n++; } H.g.instanceCount = n; H.on = n; H.o.visible = n > 0; H.A.needsUpdate = H.B.needsUpdate = true; } }
    const T = this.t, C = R.cam, cx = C.position.x, cy = C.position.y, cz = C.position.z, E = C.matrixWorldInverse.elements;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i], e = q.nw ? 0 : dt; q.nw = 0; q.l -= e; if (q.l <= 0) { this.free.push(q); L[i] = L[L.length - 1]; L.pop(); continue; }
      if (!e) continue; q.v += q.g * e; const f = Math.exp(-q.d * e), h = q.wi * (1 - f) * 2; if (q.tu) { const a = q.tu * e, s = q.s * 40; q.u += a * Math.sin(q.y * 3.1 + T * 2.7 + s); q.v += a * .5 * Math.sin(q.x * 2.7 + T * 3.3 + s * 1.7); q.w += a * Math.sin(q.y * 2.6 - T * 2.2 + s * 2.3); } q.u = q.u * f + W.x * h; q.v *= f; q.w = q.w * f + W.z * h; q.x += q.u * e; q.y += q.v * e; q.z += q.w * e; q.r = Math.max(.001, q.r + q.gw * e * (q.us ? 3.2 * (q.l / q.L) ** 2 : 1)); q.ro += q.rs * e;
      if (q.ty === GRAIN && q.y < q.y0 + q.r && q.v < 0) { if (q.bo && q.v < -1) { q.v *= -.3; q.u *= .5; q.w *= .5; } else if (q.bo) { q.u = q.v = q.w = q.g = 0; q.y = q.y0 + q.r * .5; } else q.l = 0; } }
    const F9 = 1 / Math.tan(C.fov * Math.PI / 360), as = C.aspect || 2, mp = OMOSA.p, K9 = this.k9 ??= 2, BN = this.bin ??= new Float32Array(161); let men = 0; OMOSA.p = 0; BN.fill(0); const G1 = HABA * (R.half ? .5 : 1) * .55;
    const O = this.ord, D = this.dep; for (let i = 0; i < L.length; i++) { const q = L[i]; q.zz = 1; if (q.ty < GRAIN && !this.ok) continue; const z = E[2] * q.x + E[6] * q.y + E[10] * q.z + E[14]; if (z > q.r) continue; if (q.ty < GRAIN) { const h = q.r * F9 / Math.max(.4, -z), g0 = Math.min(1, h * MEN[q.ty] ** .5) * Math.min(1, h / as * MEN[q.ty] ** .5), g = Math.min(g0, G1); q.k8 = g < g0 ? Math.sqrt(g / g0) : 1; men += g; q.e9 ??= q.ty === FIRE ? 0 : q.ty === SPRAY || q.ty === CROWN ? .12 + q.s * .5 : q.ty === TSUCHI ? .18 + q.s * .5 : .28 + q.s * .46; const e = q.e8 = Math.min(1, q.e9 + (q.e9 <= .10 ? 0 : Math.min(.26, g * .9))); BN[Math.ceil(e * 160)] += g; } q.zz = 0; D[i] = z + (q.ty === EMBER ? .3 : 0); }
    // 重ね描きの上限：粒は大事な順（炎・飛沫・土・煙、同じなら小さい物から）に面積を足し、枠に入る所までを描く。仕掛けの噴煙とは枠を分け合う。減らすのはすぐ、戻すのは0.2秒ほどで
    { const lim = HABA * (R.half ? .5 : 1), mine = Math.max(lim * .55, lim - mp); let to = 2; if (men > mine) { let m = 0, i = 0; for (; i < 161 && m + BN[i] <= mine; i++) m += BN[i]; to = (i - 1) / 160 - .0834; } OMOSA.now = men + mp; this.k9 = to < K9 ? to : Math.min(to, Math.min(K9, 1.2) + dt * 5); if (this.k9 >= 1.19) this.k9 = 2; const nk = Math.max(.12, Math.min(1, Math.max(lim * .45, lim - men) / Math.max(mp, 1e-3))); OMOSA.keep.value += (nk - OMOSA.keep.value) * Math.min(1, dt * (nk < OMOSA.keep.value ? 14 : 2.5)); }
    // 奥から並べる
    let n = 0; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.zz) continue; if (q.ty < GRAIN) { q.hi9 = cl((this.k9 - q.e8) * 12 + 1, 0, 1); if (q.hi9 <= 0) continue; } O[n++] = i; }
    O.subarray(0, n).sort((a, b) => D[a] - D[b]);
    const [aP, aV, aC, aT, aG] = this.A.map(a => a.array);
    for (let k = 0; k < n; k++) { const q = L[O[k]], j = k * 4, u = 1 - q.l / q.L, pic = q.ty < GRAIN; let al = q.al, c = q.c, fr = q.st;
      if (pic) { const t = q.ty === CROWN || q.ty === SPRAY ? 31 : 63; fr = q.fps ? (T * q.fps + q.s * 64) % 64 : Math.pow(u, q.fr) * t; if (q.ty === SPRAY) fr += 32; al *= (q.fps ? 1 : Math.min(1, u / q.in)) * (q.us ? (1 - u) ** (q.us > 1 ? .9 : 1.7) : Math.min(1, (1 - u) * 4)) * q.hi9; } else al *= Math.min(1, (1 - u) * (q.ty === EMBER ? 2.2 : 5));
      let h = 1, h2 = 1; if (q.ty === EMBER) { const b = .75 + .25 * Math.sin(T * 31 + q.s * 90); h = (1 - u * .55) * b; h2 = h * (1 - u * .5); } // 冷えるほど赤く沈む
      aP[j] = q.x; aP[j + 1] = q.y; aP[j + 2] = q.z; aP[j + 3] = pic ? q.r * q.k8 : q.r; aV[j] = q.u; aV[j + 1] = q.v; aV[j + 2] = q.w; aV[j + 3] = q.ty; aC[j] = c[0] * h; aC[j + 1] = c[1] * h2; aC[j + 2] = c[2] * h2 * h2; aC[j + 3] = al; aT[j] = fr; aT[j + 1] = q.ro; aT[j + 2] = q.s; aT[j + 3] = 0; aG[j] = q.y0; aG[j + 1] = q.gx; aG[j + 2] = q.gz; aG[j + 3] = q.em; }
    if (n || this.g.instanceCount) for (const a of this.A) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(4, n * 4)); a.needsUpdate = true; } this.g.instanceCount = n; this.mesh.visible = n > 0; this.m.uniforms.uPx.value = R.rt?.height ?? 800;
  }
}
