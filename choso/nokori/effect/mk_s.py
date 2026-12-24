# 仕掛けの噴煙（mech/base.js の plume）を kemuri.js の動く絵へ。python3 mk_s.py <出す所> <当て先>
import sys,os
o,K=sys.argv[1:3]; os.makedirs(o+'/mech',exist_ok=True)
def sub(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:100]); return s.replace(a,b)
s=open(K+'/mech/base.js').read()
s=sub(s,"import { THREE, ATMOS, FOG, G, triMat, layerNeed } from '../engine.js';","import { THREE, ATMOS, FOG, G, triMat, layerNeed } from '../engine.js';\nimport { SHEET, SHEETOK, CELL, FOUR, HI, LIT, MIRU, OMOSA } from '../kemuri.js';\nimport { HAT } from '../terrain.js';")
a=s.index("const PV = `attribute vec4 seed;"); b=s.index("const KIND = {",a)
s=s[:a]+r'''// 絵の種類 MODE：0 煙・湯気・砂・霧（日と空と灯で照らす） 1 炎（その場で燃える） 2 水 3 粒（塵・火の粉・泡）
//   出るのは ton より後に生まれた物だけ、止まった後（toff）は新しく生まれず、残りが流れて消える：立ち上がりの先端と、引きが形で見える
//   bd：当たる範囲の半径。見える煙を、この円の内と縁いっぱいに収める（0 は縛らない）
//   ugo：動きの型 0 ふつう 1 昇れる湯気（途切れず、ゆっくり回りながら同じ太さで昇る） 2 焼ける噴気（塊で断続に、低く鋭く吹き出して地を這う）
const PV = () => `attribute vec4 seed; uniform float t,k,rate,grav,ton,toff,bd,ugo,uKo,yuka,uKeep; uniform vec2 bc; uniform vec3 D,E; uniform vec2 S,R; uniform float maru; varying vec2 v; varying float a,sd,lf,fr; varying vec3 w; flat varying vec3 vS,vU,vA,vL,vM,vF0,vF1; varying float vh; varying vec3 vW;
${HAT}
${LIT()}
 void main(){ float rr=rate*(.8+.4*seed.w), ph=ugo>1.5?floor(seed.x*5.)*.2+seed.x*.05:seed.x*7., u=fract(t*rr+ph), tb=t-u/rr; lf=u; sd=seed.y*31.; vec3 o; if(maru>.5){ float an=seed.y*6.2832, q=sqrt(seed.z); o=vec3(cos(an)*E.x*q,E.y*seed.w,sin(an)*E.x*q); } else o=(seed.yzw*2.-1.)*(ugo<-.5&&uKo>.5?max(E-vec3(S.y*.2,0.,S.y*.2),E*.15):E);
  vec3 dr=normalize(vec3(fract(seed.x*13.7)-.5,(fract(seed.z*7.3)-.5)*.6,fract(seed.w*17.1)-.5)+1e-4); float h=1.-pow(1.-u,1.6), s=mix(S.x,S.y,sqrt(u))*(.7+.6*seed.w); vec3 p=o+D*h*(.75+.5*seed.z)+dr*mix(R.x,R.y,u); p.y-=grav*u*u; vec3 vel=D*(1.6*pow(1.-u,.6))-vec3(0.,2.*grav*u,0.);
#if MODE==0
  if(uKo>.5) s*=1.45;
  if(ugo>.5&&ugo<1.5){ float an=seed.y*6.2832+u*4.6+t*.35, q=bd*(.28+.34*seed.z)*smoothstep(0.,.10,u+.02); p=vec3(cos(an)*q,D.y*pow(u,.8)*1.02,sin(an)*q)+vec3(D.x,0.,D.z)*u*u; s=min(s,bd*.62); }
  if(ugo>1.5){ float an=seed.y*6.2832, q=pow(u,.40); bool lo=seed.z<.55; /* 半分は地を這って縁まで、半分は斜めに噴く */ p=lo?vec3(cos(an)*bd*.86*q,.12+.35*u,sin(an)*bd*.86*q):vec3(cos(an)*bd*.42*q,D.y*q*(.5+.5*seed.w),sin(an)*bd*.42*q); s=bd*mix(.16,.42,q); }
#endif
  if(bd>0.&&ugo<.5){ s=min(s,bd*.8); vec2 q=p.xz-bc; float l=length(q), m=max(0.,bd-s*.55); if(l>m) p.xz=bc+q*m/max(l,1e-4); }
#if MODE==1
  if(uKo>.5){ float hh=max(S.y*.75,abs(D.y)*.62)*(.62+.6*seed.w); p=o+vec3(D.x,0.,D.z)*.10*h; p.y+=hh*.66; s=hh; }
#endif
  w=(modelMatrix*vec4(p,1.)).xyz; vel=mat3(modelMatrix)*vel;
  a=smoothstep(0.,.10,u)*smoothstep(1.,.55,u)*step(ton,tb)*step(tb,toff)*smoothstep(0.,.12,k-fract(seed.x*5.31)*.88);
#if MODE==1
  if(uKo>.5) a=smoothstep(0.,.12,u)*smoothstep(1.,.80,u)*smoothstep(0.,.12,k-fract(seed.x*5.31)*.88)*step(fract(seed.x*9.7),.42);
#endif
  if(t>toff) a*=mix(.20,1.,smoothstep(.45,0.,t-toff)); // 止まれば、すぐ薄くなる（残りの煙を、危ない物に見せない）
  a*=clamp((uKeep-fract(seed.x*3.71))*6.+1.,0.,1.);
  v=position.xy; vec4 m=viewMatrix*vec4(w,1.); vec2 c=position.xy, ax=vec2(1.,0.); vec3 vv=mat3(viewMatrix)*vel; float fl=seed.x>.5?-1.:1.; fr=0.;
#if MODE==0
  { float an=uKo>.5?(seed.y-.5)*1.1+(seed.z-.5)*u*.8:seed.y*6.28+(seed.z-.5)*u*2.; ax=vec2(cos(an),sin(an)); vec2 st=vec2(1.); if(uKo>.5){ float l=length(vv.xy), f=smoothstep(2.5,9.,l)*.9; if(f>.01){ ax=normalize(mix(ax,vec2(vv.y,-vv.x)/max(l,1e-3),f)); st.y=1.+f*1.1; } } c=ax*c.x*st.x+vec2(-ax.y,ax.x)*c.y*st.y; fr=pow(u,.85)*63.; v.x*=fl; }
#elif MODE==1
  { fr=mod(t*27.*(.85+.3*seed.w)+seed.x*640.,64.); v.x*=fl; if(uKo<.5){ float an=seed.y*6.28; c=mat2(cos(an),sin(an),-sin(an),cos(an))*c; } }
#elif MODE==2
  if(uKo>.5){ float l=length(vv.xy); fl=vv.x<0.?-1.:1.; ax=l>.05?vv.xy/l*fl:vec2(1.,0.); s*=2.1; c=ax*c.x+vec2(-ax.y,ax.x)*c.y; v.x*=fl; fr=32.+u*24.+4.*seed.w; } else c.y*=1.9;
#else
  { float l=length(vv.xy); if(l>.3&&HOSO>.5){ ax=vv.xy/l; float e=clamp(l*.05/max(s,.004),1.,7.); s*=.5; c=ax*c.x*e+vec2(-ax.y,ax.x)*c.y; } }
#endif
  m.xy+=c*s; vW=cameraPosition+m.xyz*mat3(viewMatrix); { float g=hAt(w.xz), f=modelMatrix[3].y+yuka; if(f>g&&w.y>f-.4) g=f; /* 組んだ床の上ならその床、崖の外へ出た物は下の地面 */ vh=(vW.y-g+.02)/clamp(s*.8,.12,.45); } a*=smoothstep(.3+s*.5,1.4+s*1.3,-m.z);
#if MODE==0
  a*=mix(ugo>1.5?.55:.28,1.,smoothstep(2.,8.,-m.z)); /* カメラに近い板ほど薄く：綱・釦・足もとを隠さない */
#endif
  gl_Position=projectionMatrix*m; if(a<.004) gl_Position=vec4(2.,2.,2.,1.);
#if MODE<3
  { vec4 z=projectionMatrix*vec4(m.xy,m.z+min(s*.45,-m.z*.3),1.); gl_Position.z=z.z/z.w*gl_Position.w; }
#endif
  vec3 f0=applyFog(vec3(0.),w); vF0=f0; vF1=max(applyFog(vec3(1.),w)-f0,vec3(0.)); vS=vU=vA=vec3(0.); vL=vM=vec3(0.,1.,0.);
#if MODE==0||MODE==2
  { vec3 dL=vec3(0.); float bw=1e-4; for(int i=0;i<4;i++){ vec3 d=uLP[i].xyz-w; float q=max(0.,1.-dot(d,d)/(uLP[i].w*uLP[i].w))*dot(uLC[i],vec3(.4)); dL+=normalize(d+1e-3)*q; bw+=q; } dL=bw>.001?normalize(dL+vec3(0.,1e-3,0.)):vec3(0.,1.,0.); vS=vec3(4.7,2.8,1.5)*sunVis(w,vec3(0.,1.,0.)); vU=giLight(w,vec3(0.,1.,0.),vec3(0.,1.,0.))*.318; vA=lampLight(w,dL); mat3 V=mat3(viewMatrix); vec3 q=V*SUN, b=V*dL; mat2 M2=mat2(ax.x,-ax.y,ax.y,ax.x); q.xy=M2*q.xy; b.xy=M2*b.xy; q.x*=fl; b.x*=fl; vL=q; vM=b; }
#endif
 }`;
const PF = `varying vec2 v; varying float a,sd,lf,fr; varying vec3 w; flat varying vec3 vS,vU,vA,vL,vM,vF0,vF1; varying float vh; varying vec3 vW; uniform vec4 uBl[8]; ${MIRU} uniform vec3 col,hot; uniform float t,al,hard,uKo,ugo; uniform highp sampler2DArray uK; ${ATMOS} ${CELL} ${FOUR} ${HI} void main(){ if(a<=.003) discard;
#if MODE<3
 if(uKo>.5){ float f0=floor(fr); vec2 u=v*.5+.5;
#if MODE==1
  vec4 q=mix(cell(u,1.,f0),cell(u,1.,mod(f0+1.,64.)),fr-f0); if(q.r<.004) discard; float h=q.g*q.r; gl_FragColor=vec4(hiC(h)*(hot/vec3(5.5,2.,.45))*2.4*vF1*a,q.r*.34*a*al); return;
#elif MODE==2
  vec4 q=mix(cell(u,3.,f0),cell(u,3.,min(f0+1.,63.)),fr-f0); vec3 c=vec3(.60,.64,.66)*(vS*four(q,vL)*.42+vA*.4+vU*(.35+.65*q.a))+vS*.05*smoothstep(.62,.95,max(q.a,max(q.g,q.b))); float o=q.r*a*min(1.,al*1.5)*smoothstep(0.,.6,vh); if(o<.004) discard; gl_FragColor=vec4((c*vF1+vF0)*o,o); return;
#else
  vec4 q=mix(cell(u,0.,f0),cell(u,0.,min(f0+1.,63.)),fr-f0); float o=clamp(q.r*1.25*al*a*1.5,0.,1.)*smoothstep(0.,1.,vh); if(o<.004) discard; o*=miru(vW,.6); float f1=four(q,vL); vec3 c=col*(vS*f1*mix(.30,1.0,f1)*.29+vA*four(q,vM)*.42+vU*(.22+.72*max(q.a,max(q.g,q.b)))); if(hot.r>0.){ float g=pow(max(0.,1.-lf*1.25),2.5)*q.r; c+=hot*g*(.35+.9*q.g); } /* 焼ける噴気：生まれたてだけが内から光る */ gl_FragColor=vec4((c*vF1+vF0)*o,o); return;
#endif
 }
#endif
 float r=1.-dot(v,v); if(r<=0.) discard; float n=vn(v*1.9+sd+vec2(0.,-t*.35))*.6+vn(v*4.6-sd+t*.2)*.4; float f=mix(smoothstep(.25,.85,n*(.45+r))*r,smoothstep(0.,.35,r),hard); vec3 d=normalize(w-cameraPosition); vec3 c=col*(.55+.5*n)*(.8+.35*max(dot(d,SUN),0.)); c+=hot*pow(max(0.,1.-lf),2.)*(.4+n); float o=clamp(f*al*a,0.,1.)*smoothstep(0.,1.,vh+hard);
#if MODE==0
 o*=miru(vW,.6);
#endif
 gl_FragColor=vec4((c*vF1+vF0)*o,o); }`;
'''+s[b:]
a=s.index("export function plume(M, kind, o = {}) {"); b=s.index("export function breathe(M, dt)",a); c=s.index("\n",b)
P=s[a:b]
P=sub(P,"fogDensity: { value: W.scene?.fog?.density ?? .0011 }, uLow: G.uLow, uAir: G.uAir };","ton: { value: 0 }, toff: { value: 1e9 }, bd: { value: o.bd ?? 0 }, bc: { value: new THREE.Vector2(...(o.bc ?? [0, 0])) }, yuka: { value: o.yuka ?? -Math.max(0, o.y ?? 0) }, ugo: { value: o.ugo ?? 0 }, uK: SHEET, uKo: SHEETOK, ...(W.t?.hU ?? {}), uKeep: o.nokosu ? { value: 1 } : OMOSA.keep, fogColor: { value: new THREE.Color() }, fogDensity: { value: W.scene?.fog?.density ?? .0011 }, ...G };")
i=P.index("  const m = new THREE.ShaderMaterial("); j=P.index("m.own = 1;",i)
P=P[:i]+"  const mo = kind === 'fire' ? 1 : kind === 'water' ? 2 : /^(mote|ember|glint|bubble)$/.test(kind) ? 3 : 0; if (kind === 'hot') u.hot.value.multiplyScalar(.8);\n  const m = new THREE.ShaderMaterial({ name: 'plume', defines: { STANDARD: 1, USE_FOG: 1, MODE: mo, HOSO: (kind === 'ember' ? 1 : 0).toFixed(1) }, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: u, vertexShader: PV(), fragmentShader: PF }); "+P[j:]
P=sub(P,"q.u = u; q.kind = kind; q.want = 0;","q.u = u; q.kind = kind; q.want = 0; q.rt = 1.3 / Math.max(.02, u.rate.value * .8);")
s=s[:a]+P+"""export function breathe(M, dt) { if (!M.pl) return; const T = C.R?.time?.value ?? 0; for (const q of M.pl) { const u = q.u, k = u.k, on = q.want > .01; if (on && !q.on9) { q.on9 = 1; u.ton.value = q.ev ? T : -1e9; u.toff.value = 1e9; k.value = q.want; } else if (!on && q.on9) { q.on9 = 0; u.toff.value = T; } q.ev = 1; if (on) k.value += clamp(q.want - k.value, -dt * 2.2, dt * 5); q.visible = on || T < u.toff.value + q.rt && u.toff.value < 1e8; if (q.visible) { const e = q.matrixWorld.elements, c = C.R?.cam, d = c ? Math.max(1.2, Math.hypot(e[12] - c.position.x, e[13] - c.position.y, e[14] - c.position.z)) : 30, h = u.S.value.y * 1.1 / Math.tan((c?.fov ?? 50) * PI / 360) / d; OMOSA.p += q.geometry.instanceCount * Math.max(.1, k.value) * .5 * Math.min(1, h) * Math.min(1, h / 2.1); } } }"""+s[c:]
open(o+'/mech/base.js','w').write(s)
import subprocess,shutil
# 当たる範囲と見える範囲を合わせる案（敵の班。burst_tomo.diff）を当ててから、動きの型と縛りを足す
shutil.copy(K+'/mech/burst.js',o+'/mech/burst.js'); subprocess.check_call(['patch','-s',o+'/mech/burst.js',os.path.dirname(os.path.abspath(__file__))+'/burst_tomo.diff']); B=open(o+'/mech/burst.js').read()
B=sub(B,"const len = wide ? 0 : Math.max(2.6, up * .85), k =","const len = wide ? 0 : Math.max(2.6, up * 1.06 + 1), k =")
B=sub(B,"rate: wide ? 1 : clamp(3.4 / Math.max(2, len) + .5, .5, 1.6), al: d.white ? 1 : 1 })","rate: wide ? 1 : clamp(3.4 / Math.max(2, len) + .5, .5, 1.6) * (kind === 'hot' ? 1.5 : up > 3 && !dl ? 1.25 : 1), bd: wide ? 0 : M.r + .18, bc: [lc * back, ls * back], ugo: wide ? -1 : dl || kind === 'water' ? 0 : up > 0 ? 1 : kind === 'hot' ? 2 : 0 })")
B=sub(B,"{ r: M.r * .85, y: .1, D: [lc * .3, .7, ls * .3], n: .8 })","{ r: M.r * .85, y: .1, D: [lc * .3, .7, ls * .3], n: .8 * Math.max(1, M.r * M.r / 5.3), s: Math.max(1, M.r / 2.6), bd: M.r + .1, al: .7 })")
TO="hw / Math.max(1e-3, Math.abs(lc)), hl / Math.max(1e-3, Math.abs(ls)))"
B=sub(B,"Math.min(13, Math.abs(lc) * hw + Math.abs(ls) * hl)","Math.min(13, "+TO); B=sub(B,"Math.min(9, Math.abs(lc) * hw + Math.abs(ls) * hl)","Math.min(9, "+TO)
B=sub(B,"bd: M.r + .1, al: .7 })","bd: M.r + .1, al: .7, nokosu: 1 })")
open(o+'/mech/burst.js','w').write(B)
