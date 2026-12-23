// 地形：全域2mの高さを常に持ち、四分木（CDLOD）で細かさを変えて命令1回で描く
import { THREE, G, TEX, LAYERS } from './engine.js';
export const TN = 2561, YB = -64, YR = 640; const HALF = 2560, LEAF = 64, Q = 16, R0 = 160, K = YR / 65535;
export const HAT = /* glsl */`uniform highp usampler2D hT;
float hAt(vec2 p){ vec2 g=clamp((p+2560.)*.5,vec2(0.),vec2(2559.999)); ivec2 i=ivec2(g); vec2 f=g-vec2(i);
  float b=float(texelFetch(hT,i+ivec2(1,0),0).r), c=float(texelFetch(hT,i+ivec2(0,1),0).r), v;
  if(f.x+f.y<1.){ float a=float(texelFetch(hT,i,0).r); v=a+(b-a)*f.x+(c-a)*f.y; } else { float d=float(texelFetch(hT,i+ivec2(1),0).r); v=d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }
  return v*(${YR}./65535.)${YB}.; }
`;
const L = k => LAYERS[k], ints = a => `int[7](${a.map(k => L(k)).join(',')})`, vecs = a => `vec3[7](${a.map(v => `vec3(${v.map(x => x.toFixed(3)).join(',')})`).join(',')})`, v4 = a => `vec4[7](${a.map(v => `vec4(${v.map(x => x.toFixed(3)).join(',')})`).join(',')})`;
//                 白塩      葦      王都     炉浜        裂け目   霜       最初の島
const LOW = ['salt', 'mud', 'mud', 'blacksand', 'mud', 'ice', 'mud'], COV = ['turf', 'peat', 'turf', 'blacksand', 'mud', 'snow', 'turf'], CLI = ['rock', 'rock', 'rock', 'basalt', 'rock', 'rock', 'rock'], ROA = ['cobble', 'cobble', 'cobble', 'basalt', 'cobble', 'snow', 'cobble'];
const TL = [[.86, .83, .78], [.62, .64, .52], [.95, .9, .82], [.8, .78, .8], [.66, .84, .80], [.72, .82, .88], [1, 1, 1]], TV = [[1.18, 1.02, .82], [.78, .84, .58], [.98, .95, .84], [1, .94, .9], [.72, .92, .86], [.86, .9, .97], [1, 1, 1]], TK = [[1.12, 1.06, .96], [.66, .72, .56], [1.02, .97, .86], [.85, .8, .8], [.62, .80, .78], [.84, .90, .98], [1, 1, 1]];
//      覆いの始まりの高さ, 幅, 崖の始まり(法線y), 覆いの量
const PR = [[3.4, 2.4, .78, .9], [2.0, 1.4, .72, 1], [2.6, 1.6, .74, .95], [1.0, 2.0, .70, 1], [900, 1, .74, 0], [2.2, 3.0, .66, 1], [2.3, 1.3, .73, 1]];
export class Terrain {
  constructor(R, data, origin) {
    this.H = data.H; this.Q = data.Q; for (const q of this.Q) { for (let i = 0; i < q.mn.length; i++) { q.mn[i] = q.mn[i] * K + YB; q.mx[i] = q.mx[i] * K + YB; } }
    const tex = (d, w, f, t, o = {}) => { const x = new THREE.DataTexture(d, w, w, f, t); x.onUpdate = () => { x.onUpdate = null; x.image = { width: w, height: w, data: null }; x.source.dataReady = false; }; Object.assign(x, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, unpackAlignment: 1, ...o }); x.needsUpdate = true; return x; };
    this.hT = { value: tex(data.H, TN, THREE.RedIntegerFormat, THREE.UnsignedShortType, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, internalFormat: 'R16UI', unpackAlignment: 2 }) };
    this.gT = { value: tex(data.g, TN, THREE.RGBAFormat, THREE.UnsignedByteType, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 }) }; this.rA = { value: tex(data.A, 641, THREE.RGBAFormat, THREE.UnsignedByteType) }; this.rB = { value: tex(data.B, 641, THREE.RGBAFormat, THREE.UnsignedByteType) };
    G.uShade.value = tex(data.S, 1281, THREE.RGBAFormat, THREE.HalfFloatType, { unpackAlignment: 4 }); { const t = new THREE.DataArrayTexture(data.L, 1281, 1281, 6); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.onUpdate = () => { t.onUpdate = null; t.image = { width: 1281, height: 1281, depth: 6, data: null }; t.source.dataReady = false; }; t.needsUpdate = true; G.uGI.value = t; } this.o = { value: new THREE.Vector2(...origin) }; this.uC = { value: new THREE.Vector3() };
    const g = this.geo = new THREE.InstancedBufferGeometry(), P = [], I = []; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) P.push(i, 0, j); for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const a = j * (Q + 1) + i; I.push(a, a + Q + 1, a + 1, a + 1, a + Q + 1, a + Q + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.inst = new THREE.InstancedBufferAttribute(new Float32Array(1024 * 4), 4); this.inst.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pch', this.inst); g.instanceCount = 0;
    const m = this.mat = new THREE.MeshStandardMaterial({ roughness: 1 }), U = { hT: this.hT, gT: this.gT, rA: this.rA, rB: this.rB, cW: this.uC, uO: this.o, tC: TEX.tC, tN: TEX.tN, tR: TEX.tR };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 pch; uniform vec3 cW; ${HAT} vec3 terr(vec3 q){ vec2 w=pch.xy+q.xz*pch.z; float R=${R0}.*exp2(pch.w), m=pch.w>3.5?0.:clamp((distance(vec3(w.x,hAt(w),w.y),cW)/R-.8)/.2,0.,1.); w-=mod(q.xz,2.)*pch.z*m; return vec3(w.x,hAt(w),w.y); }`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>', 'vec3 transformed=terr(position);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D gT,rA,rB; uniform highp sampler2DArray tC,tN,tR; uniform vec2 uO; float gR,gA; vec3 gN,gE;
        const int LO[7]=${ints(LOW)}; const int CO[7]=${ints(COV)}; const int CK[7]=${ints(CLI)}; const int RO[7]=${ints(ROA)}; const vec3 TL[7]=${vecs(TL)}; const vec3 TV[7]=${vecs(TV)}; const vec3 TK[7]=${vecs(TK)}; const vec4 PR[7]=${v4(PR)};
        vec2 gX,gY; float gK,gB;
        // 同じ模様が並ばないよう、場所ごとにずらした2枚を模様の濃淡に沿って継ぐ。遠くは大きな目へ移る
        void lay(vec2 uv,float s,float l,float cut,out vec3 c,out vec3 n){ vec2 dx=gX*s,dy=gY*s; float k=gK*8., i=floor(k), f=k-i; vec2 oa=sin(vec2(3.,7.)*i)*.5+.5, ob=sin(vec2(3.,7.)*(i+1.))*.5+.5; vec3 a=textureGrad(tC,vec3(uv+oa,l),dx,dy).rgb, b=textureGrad(tC,vec3(uv+ob,l),dx,dy).rgb; float q=f-dot(a-b,vec3(.5)), w=smoothstep(cut,1.-cut,q); gB=smoothstep(.13,.02,abs(q-.5)); c=mix(a,b,w); n.rg=mix(textureGrad(tN,vec3(uv+oa,l),dx,dy).rg,textureGrad(tN,vec3(uv+ob,l),dx,dy).rg,w); n.b=textureGrad(tR,vec3(uv+(w>.5?ob:oa),l),dx,dy).r; }`)
        .replace('#include <map_fragment>', `
        vec3 vW=vFogW; float dist=distance(vW,cameraPosition), fa=smoothstep(14.,110.,dist); vec4 g4=texture2D(gT,((vW.xz+2560.)*.5+.5)/2561.); vec2 e2=g4.rg*2.-1.; e2=e2*abs(e2); vec3 wn=normalize(vec3(e2.x,sqrt(max(.02,1.-dot(e2,e2))),e2.y)); float occ=g4.b;
        vec2 nq=wn.y>.72?vW.xz:abs(wn.x)>abs(wn.z)?vW.zy+vec2(0.,31.):vW.xy+vec2(57.,0.); float mac=vn(nq*.045)*.6+vn(nq*.17)*.4, mic=vn(nq*1.7), big=vn(vW.xz*.0071)*.65+vn(vW.xz*.021)*.35;
        // どの地方か：重みに揺らぎを足して一番大きいもの。境は斑に入り混じる
        vec2 ru=((vW.xz+2560.)*.125+.5)/641.; vec4 a4=texture2D(rA,ru), b4=texture2D(rB,ru); vec2 lo=vW.xz-uO; int r=0; { float w[6]; w[0]=a4.x+(mac-.5)*.28; w[1]=a4.y-(mac-.5)*.28; w[2]=a4.z+(mic-.5)*.14; w[3]=a4.w-(mic-.5)*.14+(big-.5)*.15; w[4]=b4.x*1.2; w[5]=b4.y+(mac+mic*.4-.7)*.2; float bw=-1.; for(int i=0;i<6;i++) if(w[i]>bw){ bw=w[i]; r=i; } } if(length(lo-vec2(0.,20.))+mac*26.<272.) r=6;
        vec4 pr=PR[r];  float y=vW.y, wy=wetLine(y);
        // 低地：白塩は、低い所だけ泥が顔を出す
        float ll=float(LO[r]); vec3 tl=TL[r]; float l2=0., lw=0.; vec3 t2=vec3(1.); if(r==0){ l2=${L('mud')}.; t2=vec3(.80,.79,.76); lw=smoothstep(1.85,1.0,y+mac*1.1+mic*.35); } if(r==5){ l2=${L('snow')}.; t2=TV[5]; lw=smoothstep(3.5,4.5,y+mac*2.); } if(r==1){ l2=${L('peat')}.; t2=TV[1]; lw=smoothstep(.60,.44,mac+mic*.2)*smoothstep(1.,1.6,y); } if(lw>.985){ ll=l2; tl=t2; }
        float lc=float(CO[r]); vec3 tv=TV[r]; if(r==2&&wn.y>.93&&mac*.7+mic*.3>.60){ lc=${L('cobble')}.; tv=vec3(.82,.78,.70); } if(r==3&&big>.60){ lc=${L('basalt')}.; tv=vec3(.8,.76,.78); }
        vec3 dX=dFdx(vW), dY=dFdy(vW); bool st=wn.y<=.72, zs=abs(wn.x)>abs(wn.z); gX=st?(zs?dX.zy:dX.xy):dX.xz; gY=st?(zs?dY.zy:dY.xy):dY.xz; gK=vn(nq*.115+7.)*.75+vn(nq*.031)*.25; float wx=abs(wn.x)/(abs(wn.x)+abs(wn.z)+1e-3); bool px=wx+(mic-.5)*.25>.5;
        float g=smoothstep(pr.x,pr.x+pr.y,y+mac*1.6-.8)*(1.-g4.a*.92)*pr.w; if(r==0) g*=smoothstep(.30,.52,big+mac*.2);
        float k=smoothstep(pr.z+.08,pr.z-.08,wn.y+(mic-.5)*.14+(mac-.5)*.12); if(r==5) k*=smoothstep(.25,.6,mic*.5+mac*.5+smoothstep(.62,.45,wn.y));
        float ar=0.; if(r==6) ar=smoothstep(.5,-1.5,max(max(abs(lo.x)-13.2,-134.5-lo.y),lo.y+69.)); float rl=float(RO[r]), rs=r==5?.27:.38; if(ar>.5){ rl=${L('masonry')}.; rs=.27; }
        float rd=smoothstep(.40,.8,g4.a+(mic-.5)*.5-.10)*smoothstep(wy+1.2,wy+2.4,y)*(r==5?.8:smoothstep(.22,.55,mac+.18)), pv=max(ar*smoothstep(.12,.34,mac+mic*.25),rd*.94);
        float bs=mix(1.,.27,smoothstep(.25,.8,fa)); vec3 c=vec3(.2),tn=vec3(.5,.5,.8),cc,nn; bool lowOn=g<.995&&k<.995&&pv<.995, covOn=g>.004&&k<.995&&pv<.995;
        if(lowOn){ lay(nq*.27*bs,.27*bs,ll,.30,c,tn); c*=tl*mix(.78,1.15,mac); if(lw>.015&&lw<=.985){ lay(nq*.27*bs,.27*bs,l2,.30,cc,nn); cc*=t2*mix(.78,1.15,mac); vec3 lm=vec3(.33); float lo2=smoothstep(.2,.8,lw*1.5-.25+(.30-dot(c,lm))*2.2*(1.-abs(lw*2.-1.))); if(r==0) c*=mix(1.,.62,smoothstep(.0,.7,lw)); c=mix(c,cc,lo2); tn=mix(tn,nn,lo2); if(r==0) tn.b*=mix(1.,.62,lo2); } else if(r==0&&lw>.985) tn.b*=.62; }
        if(covOn){ float s=.31*bs; lay(nq*s,s,lc,.30,cc,nn); cc*=tv*mix(.72,1.22,mac); g=smoothstep(.3,.7,g+dot(cc,vec3(.6))*.9-.2); c=mix(c,cc,lowOn?g:1.); tn=mix(tn,nn,lowOn?g:1.); }
        if(k>.004&&pv<.995){ vec2 uk=px?vW.zy:vW.xy; float s=mix(.17,.06,smoothstep(.3,.9,fa)); gX=px?dX.zy:dX.xy; gY=px?dY.zy:dY.xy; gK=vn(uk*.09+3.)*.7+vn(uk*.027)*.3; lay(uk*s,s,float(CK[r]),.25,cc,nn); vec3 c2=textureGrad(tC,vec3(uk.yx*.029+.3,float(CK[r])),gX.yx*.029,gY.yx*.029).rgb; cc=mix(cc,cc*c2*3.6,.45)*TK[r]*mix(.8,1.1,mac); float str=vn(vec2(y*.55+vn(vW.xz*.03)*3.,7.5)); cc*=mix(.72,1.18,(r==4||r==2||r==3)?str:big); c=mix(c,cc,k); tn=mix(tn,nn,k); }
        if(pv>.004){ gX=dX.xz; gY=dY.xz; gK=(vn(vW.xz*.16+17.)*.8+vn(vW.xz*.05)*.2)*.42; lay(vW.xz*rs,rs,rl,.46,cc,nn); float pw=pv*(1.-gB*(r==5?0.:ar>.5?.45:.88)); // 継ぎ目の石は土に沈める
         cc*=(r==5?vec3(.62,.66,.72):r==1?vec3(.86,.9,.74):r==3?vec3(.9,.85,.85):ar>.5?vec3(1.):vec3(1.32,1.28,1.2))*.74*mix(.82,1.12,mac); c=mix(c,cc,pw); tn=mix(tn,nn,pw); }
        // 遠い斜面：細かい目は平均されて無地になるので、同じ質感を大きな目（約80mと23m）で重ね、色むらと起伏に変える
        vec2 nf=vec2(0.); if(fa>.01){ float fl=k>.5?float(CK[r]):g>.45?lc:ll; vec2 fx=st?(zs?dX.zy:dX.xy):dX.xz, fy=st?(zs?dY.zy:dY.xy):dY.xz; vec3 lw3=vec3(.3,.6,.1); float av=max(dot(textureLod(tC,vec3(nq,fl),9.).rgb,lw3),.01); float v1=dot(textureGrad(tC,vec3(nq*.0127+.37,fl),fx*.0127,fy*.0127).rgb,lw3)/av, v2=dot(textureGrad(tC,vec3(nq.yx*.043,fl),fx.yx*.043,fy.yx*.043).rgb,lw3)/av; c*=mix(1.,clamp(pow(v1,1.25),.42,1.75)*clamp(mix(1.,v2,.7),.5,1.6),fa*(1.-pv*.6)*.85); nf=((textureGrad(tN,vec3(nq*.0127+.37,fl),fx*.0127,fy*.0127).rg*2.-1.)*1.1+(textureGrad(tN,vec3(nq*.043,fl),fx*.043,fy*.043).rg*2.-1.)*.7)*fa*(1.-pv)*(k>.5?1.25:.7);
          if(k<.5&&g>.45){ float tu=vn(vW.xz*.42)*.55+vn(vW.xz*1.3)*.45; c*=mix(1.,mix(.55,1.32,smoothstep(.25,.72,tu)),fa*.75*(1.-pv)); } }
        c*=mix(.86,1.12,big); c*=mix(.72,1.,occ);
        float wet=smoothstep(wy+1.3,wy+.05,y+mic*.25)*(1.-k*.4), pud=(r==3||r==2||r==5)?0.:smoothstep(.56,.70,vn(vW.xz*.23+4.)+mic*.05)*smoothstep(wy+3.2,wy+2.1,y)*(1.-k)*(1.-pv)*smoothstep(.97,.99,wn.y); wet=max(wet,pud*.96); c*=mix(1.,.45,wet); diffuseColor.rgb=c;
        gR=clamp(tn.b*mix(1.,.42,wet),.05,1.); if(r==5&&k<.5) gR=mix(gR,.62,.6); if(pud>.5) gR=.07; vec2 d=(tn.rg*2.-1.)*mix(.9,.05,pud)/(1.+dist*.018)+nf; gN=(k>.5||st)?normalize(wn+((k>.5?px:zs)?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.))*1.15):normalize(wn+vec3(d.x,0.,-d.y)); gA=occ;
        // 火口の底の熾き
        gE=vec3(0.); if(r==3){ float cr=distance(vW.xz,vec2(1960.,-300.)); if(cr<150.){ float cv=abs(vn(vW.xz*.16)-.5)+abs(vn(vW.xz*.41)-.5)*.5; gE=vec3(3.4,.62,.08)*smoothstep(.10,.0,cv)*smoothstep(125.,40.,cr); } }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*gN);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gE;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=mix(.6,1.,gA); reflectedLight.indirectSpecular*=gA;');
    };
    const o = this.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.matrixAutoUpdate = false; R.scene.add(o); this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4();
  }
  raw(x, z) { x = (x + HALF) * .5; z = (z + HALF) * .5; x = x < 0 ? 0 : x > 2559.999 ? 2559.999 : x; z = z < 0 ? 0 : z > 2559.999 ? 2559.999 : z; const i = x | 0, j = z | 0, a = x - i, b = z - j, k = j * TN + i, h = this.H; return YB + K * (a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + TN] - h[k]) * b : h[k + TN + 1] + (h[k + TN] - h[k + TN + 1]) * (1 - a) + (h[k + 1] - h[k + TN + 1]) * (1 - b)); }
  select(cam, floor = -99) {
    const c = cam.position, mm = this.Q, out = this.inst.array, T = mm.length - 1, pl = this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes; let n = 0; this.uC.value.copy(c);
    const hit = (l, i, j, r) => { const s = LEAF * 2 ** l, x0 = i * s - HALF, z0 = j * s - HALF, m = mm[l], k = j * m.n + i, dx = Math.max(x0 - c.x, 0, c.x - x0 - s), dz = Math.max(z0 - c.z, 0, c.z - z0 - s), dy = Math.max(m.mn[k] - c.y, 0, c.y - m.mx[k]); return dx * dx + dy * dy + dz * dz < r * r; };
    const vis = (l, i, j) => { const s = LEAF * 2 ** l, x0 = i * s - HALF, z0 = j * s - HALF, m = mm[l], k = j * m.n + i; if (m.mx[k] < floor) return false; for (let q = 0; q < 6; q++) { const p = pl[q], v = p.normal; if (v.x * (v.x > 0 ? x0 + s : x0) + v.y * (v.y > 0 ? m.mx[k] : m.mn[k]) + v.z * (v.z > 0 ? z0 + s : z0) + p.constant < 0) return false; } return true; };
    const quad = (l, i, j, q) => { if (n >= 1024) return; const s = LEAF * 2 ** l, h = s / 2; out[n * 4] = i * s - HALF + (q & 1) * h; out[n * 4 + 1] = j * s - HALF + (q >> 1) * h; out[n * 4 + 2] = h / Q; out[n * 4 + 3] = l; n++; };
    const rec = (l, i, j) => { if (l < T && !hit(l, i, j, R0 * 2 ** l)) return false; if (!vis(l, i, j)) return true; if (l === 0 || !hit(l, i, j, R0 * 2 ** (l - 1))) { for (let q = 0; q < 4; q++) quad(l, i, j, q); return true; } for (let q = 0; q < 4; q++) if (!rec(l - 1, i * 2 + (q & 1), j * 2 + (q >> 1))) quad(l, i, j, q); return true; };
    const t = mm[T].n; for (let j = 0; j < t; j++) for (let i = 0; i < t; i++) rec(T, i, j); this.geo.instanceCount = n; this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, n * 4); this.inst.needsUpdate = true; return n;
  }
}
