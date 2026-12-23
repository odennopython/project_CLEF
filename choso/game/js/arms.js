// 武具：網と質感の読み込み、装備、癖・技・術・護符の働き。設計は docs/15-arsenal.md、データは design/arsenal/*.json
import { THREE, SUN } from './engine.js';
const V3 = THREE.Vector3, B = 'assets/arsenal/', N = 512;
const LAYER = ['steel', 'iron', 'brass', 'wood', 'leather', 'rope', 'bone', 'salt', 'basalt', 'ice', 'coral', 'cloth', 'stone'];
// 材ごと：[質感の層, 地の色, 金属, 粗さの掛け・足し, 法線の強さ]
const MAT = [
  ['steel', [.55, .54, .525], 1, 1, .02, .42], ['iron', [.27, .265, .26], 1, .9, .03, .75], ['brass', [.54, .37, .155], 1, 1, .03, 1], ['wood', [.150, .102, .066], 0, 1, .04, 1.1],
  ['leather', [.058, .040, .029], 0, .95, .06, .55], ['rope', [.27, .21, .135], 0, 1, 0, 1], ['bone', [.50, .445, .345], 0, 1, .02, .5], ['salt', [.60, .585, .555], 0, 1, .02, 1.3],
  ['basalt', [.050, .051, .056], 0, .8, -.05, .8], ['ice', [.36, .52, .58], 0, .6, 0, .35], ['coral', [.40, .27, .235], 0, 1, 0, 1], ['cloth', [.115, .092, .080], 0, 1, 0, 1.2],
  ['brass', [.80, .555, .235], 1, .85, -.06, .7], ['ice', [.030, .062, .062], 0, .28, .02, .18], ['stone', [.25, .24, .22], 0, 1, 0, 1], ['basalt', [.036, .031, .031], 0, 1, .05, 1]];
let TD, TN, got = {};
function layers() { const mk = c => { const t = new THREE.DataArrayTexture(new Uint8Array(N * N * 4 * LAYER.length).fill(128), N, N, LAYER.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = c ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; }; TD = mk(1); TN = mk(0); }
// 使う材の層だけを取りに行く
export async function loadMats(ids) {
  if (!TD) layers(); const need = [...new Set(ids.map(i => LAYER.indexOf(MAT[i][0])).concat(0, 1))]; let ch = 0;
  await Promise.all(need.map(l => got[l] ??= (async () => { for (const [k, t] of [['d', TD], ['n', TN]]) { const im = await createImageBitmap(await (await fetch(`${B}mat/${LAYER[l]}_${k}.webp`)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(N, N), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, N, N); t.image.data.set(x.getImageData(0, 0, N, N).data, l * N * N * 4); im.close(); } ch = 1; })())); if (ch) TD.needsUpdate = TN.needsUpdate = true;
}
const f3 = a => `vec3(${a.map(x => x.toFixed(4)).join()})`;
const VERT = `attribute vec4 nao,am; attribute vec2 uvm; varying vec3 vON,vOP; varying vec2 vM; varying vec4 vK; flat varying int vI; varying mat3 vNM; uniform vec3 uC[6]; uniform vec2 uR;
 vec3 crv(float f,out vec3 t){ float s=clamp(f,0.,.9999)*4.; int i=int(s); float u=s-float(i); vec3 a=uC[max(i-1,0)],b=uC[i],c=uC[i+1],d=uC[min(i+2,4)]; t=.5*((c-a)+2.*(2.*a-5.*b+4.*c-d)*u+3.*(3.*b-a-3.*c+d)*u*u); return .5*(2.*b+(c-a)*u+(2.*a-5.*b+4.*c-d)*u*u+(3.*b-a-3.*c+d)*u*u*u); }
 void flexer(inout vec3 p,inout vec3 n){ float f=am.z; if(f<.001) return;
 #ifdef STRING
  p+=uC[5]*f;
 #elif defined(FLEX)
  vec3 t; vec3 c=crv(f,t); t=normalize(t+vec3(0.,1e-5,0.)); vec3 x=normalize(vec3(1.,0.,0.)-t*t.x), z=cross(x,t); p=c+x*p.x+z*p.z+t*(p.y-uR.x-uR.y*f); n=x*n.x+t*n.y+z*n.z;
 #endif
 }`;
const FRAG = `uniform highp sampler2DArray tD,tN; uniform float uAge,uT,uHeat; varying vec3 vON,vOP; varying vec2 vM; varying vec4 vK; flat varying int vI; varying mat3 vNM;
 const vec3 BC[16]=vec3[16](${MAT.map(m => f3(m[1])).join()}); const vec4 PR[16]=vec4[16](${MAT.map(m => `vec4(${[m[2], m[3], m[4], m[5]].map(x => x.toFixed(3)).join()})`).join()}); const float LY[16]=float[16](${MAT.map(m => LAYER.indexOf(m[0]).toFixed(1)).join()});
 float aR,aM,aE; vec3 aN; vec3 aG;`;
function patch(m, U, defs = '') {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = defs + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(nao.xyz); vec3 fP=position; flexer(fP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=fP; vON=objectNormal; vOP=position; vM=uvm; vK=vec4(max(nao.w,0.),am.y,am.w,am.z); vI=int(am.x*255.+.5); vNM=normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
      .replace('#include <map_fragment>', `int id=vI&15, pat=vI>>4; float ly=LY[id]; vec4 pr=PR[id]; vec3 gN=normalize(vON); vec3 cd,nd; float ao=vK.x, ed=vK.y, we=vK.z; vec3 T,Bt;
       if(pat==2){ vec3 bw=pow(abs(gN),vec3(6.)); bw/=bw.x+bw.y+bw.z; vec3 q=vOP/.16; cd=texture(tD,vec3(q.zy,ly)).rgb*bw.x+texture(tD,vec3(q.xz,ly)).rgb*bw.y+texture(tD,vec3(q.xy,ly)).rgb*bw.z; vec3 a=texture(tN,vec3(q.zy,ly)).rgb,b=texture(tN,vec3(q.xz,ly)).rgb,c=texture(tN,vec3(q.xy,ly)).rgb; nd=vec3(0.,0.,a.b*bw.x+b.b*bw.y+c.b*bw.z); aN=normalize(gN+(vec3(0.,a.g-.5,a.r-.5)*bw.x+vec3(b.r-.5,0.,b.g-.5)*bw.y+vec3(c.r-.5,c.g-.5,0.)*bw.z)*2.*pr.w); }
       else { vec2 q=vM/.16; cd=texture(tD,vec3(q,ly)).rgb; nd=texture(tN,vec3(q,ly)).rgb; vec3 px=dFdx(vOP),py=dFdy(vOP); vec2 ux=dFdx(vM),uy=dFdy(vM); vec3 r1=cross(py,gN),r2=cross(gN,px); T=r1*ux.x+r2*uy.x; Bt=r1*ux.y+r2*uy.y; float iv=inversesqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-20)); T*=iv; Bt*=iv; vec2 n2=(nd.rg*2.-1.)*pr.w;
         if(pat==1){ float h=(vM.y+vM.x*.028)/.00165, w=fwidth(h), k=fract(h)*2.-1., fd=smoothstep(.9,.25,w); n2.y+=k*1.5*fd; n2.x+=sin((vM.x/.0011+floor(h)*2.1)*6.283)*.35*fd*smoothstep(.45,.1,w); ao*=mix(1.,1.-.62*pow(abs(k),5.),fd); }
         aN=normalize(gN+T*n2.x+Bt*n2.y); }
       vec3 col=BC[id]*cd/.42; float rg=nd.b*pr.y+pr.z, mt=pr.x; aG=vec3(0.); aE=0.; float cav=1.-ao, nz=vn(vOP.xy*60.+vOP.z*47.)*.6+vn(vOP.yz*170.+vOP.x*120.)*.4;
       if(mt>.5){ vec3 bright=id==0||id==1?vec3(.60,.59,.57):BC[id]*1.35; float pol=clamp(ed*ed*.9+we*(.55+.6*nz)*.85,0.,1.); col=mix(col,bright*(.85+.3*cd.g/.42*.5),pol*(id==1?.62:.45)); rg=mix(rg,id==1?.30:.17,pol*.7);
         if(pat==2) rg=max(rg,.52); float rs=smoothstep(.50,.86,cav*1.15+nz*.27+(cd.r<.24?.08:0.)-ed*.9-we*.6+uAge*.22-.08); if(id<2){ vec3 rc=mix(vec3(.042,.019,.010),vec3(.145,.058,.022),nz*nz*1.5); col=mix(col,rc,rs*.92); mt=mix(mt,.05,rs*.9); rg=mix(rg,.93,rs); } else { col=mix(col,vec3(.040,.034,.020)+vec3(0.,.018,.014)*nz,rs*.8); mt=mix(mt,.25,rs*.7); rg=mix(rg,.75,rs); } }
       else if(id==3){ float hand=smoothstep(.17,.02,abs(vOP.y)); col=mix(col,col*vec3(.66,.60,.54),hand*.6*(.6+.5*nz)); rg=mix(rg,.36,hand*.7+we*.3); col=mix(col,vec3(.21,.16,.11),we*.35); }
       else if(id==4){ col=mix(col,vec3(.135,.092,.063),clamp(ed*.8+we*.35,0.,1.)*(.35+.65*nz)); rg=mix(rg,.33,clamp(ed*.8,0.,1.)*.75); }
       else if(id==9||id==13){ vec3 vd=normalize(vViewPosition); float f=pow(1.-abs(dot(normalize(vNM*aN),vd)),2.2); aG=(id==9?vec3(.10,.19,.22):vec3(.016,.046,.048))*(f*.9+.06+we*.3); col=mix(col,col*2.2+.05,ed*.4+we*.3); }
       else if(id==8){ rg=mix(rg,.12,smoothstep(.35,.7,nz)*.6); col=mix(col,vec3(.13,.13,.145),ed*.6+we*.4); }
       else if(id==15){ float c1=abs(vn(vOP.xy*46.+vOP.z*39.)-.5), c2=abs(vn(vOP.yz*92.+vOP.x*71.)-.5); float ck=smoothstep(.085,.0,c1)+.6*smoothstep(.07,.0,c2); ck*=.65+.35*sin(uT*1.7+vOP.y*31.+c1*9.); aG=mix(vec3(1.5,.24,.03),vec3(4.2,1.5,.35),clamp(ck-.5,0.,1.))*ck*(.75+uHeat); }
       else if(id==6){ col=mix(col,vec3(.115,.075,.04),smoothstep(.5,1.05,cav+nz*.3)); rg=mix(rg,.32,we*.6+.25*smoothstep(.16,.02,abs(vOP.y))); }
       else if(id==5||id==11){ float hand=smoothstep(.12,.0,abs(vOP.y)); col*=mix(1.,.62,hand); col*=mix(1.,.45,smoothstep(.3,.9,cav)); }
       else if(id==7){ col=mix(col,vec3(.62,.61,.585),clamp(ed*.6+we*.8,0.,1.)*.7); col*=mix(vec3(1.),vec3(.60,.55,.47),smoothstep(.45,.75,nz)*.55); aG=col*.03; }
       col*=mix(1.,.55,smoothstep(.15,.8,cav)*(1.-ed)); vec3 dx=dFdx(aN),dy=dFdy(aN); rg=sqrt(min(1.,rg*rg+min(.18,(dot(dx,dx)+dot(dy,dy))*.35))); aR=clamp(rg,.06,1.); aM=mt; diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=aR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=aM;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(vNM*aN)*(gl_FrontFacing?1.:-1.);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=aG;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=ao*ao; reflectedLight.indirectSpecular*=mix(ao*ao*ao,1.,.12); reflectedLight.directDiffuse*=mix(.45,1.,ao); reflectedLight.directSpecular*=mix(.25,1.,ao);');
  };
}
export const FLEXC = { flail: 1, whip: 1 }, STRC = { bow: 1, greatbow: 1 }, flexIds = new Set(['kanemuchi', 'shioshigoki', 'koorigusari']);
const time = { value: 0 }, heat = { value: 0 };
export function makeMat(cls, age = .5) {
  const m = new THREE.MeshStandardMaterial({ side: cls === 'shield' ? THREE.DoubleSide : THREE.FrontSide }), U = { uR: { value: new THREE.Vector2(0, 1) }, tD: { value: TD }, tN: { value: TN }, uAge: { value: age }, uT: time, uHeat: heat, uC: { value: [...Array(6)].map(() => new V3()) } }; m.U = U; const d = STRC[cls] ? '#define STRING\n' : FLEXC[cls] ? '#define FLEX\n' : ''; patch(m, U, d); m.customProgramCacheKey = () => 'arms' + d; m.envMapIntensity = 1.15;
  if (FLEXC[cls] || STRC[cls]) { const q = m.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); q.onBeforeCompile = s => { s.uniforms.uC = U.uC; s.uniforms.uR = U.uR; s.vertexShader = d + s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 fN=nao.xyz; vec3 transformed=position; flexer(transformed,fN); vK=am; vON=fN; vOP=position; vM=uvm; vI=0; vNM=mat3(1.);'); }; q.customProgramCacheKey = () => 'armsd' + d; }
  return m;
}
const packs = {}; export const DATA = {};
export const pack = cls => packs[cls] ??= Promise.all([fetch(`${B}${cls}.json`).then(r => r.json()), fetch(`${B}${cls}.bin`).then(r => r.arrayBuffer())]).then(([j, b]) => ({ j, b, g: {} }));
// 武器を一本読む。{geo, mat, length, class}
export async function loadWeapon(id) {
  const w = DATA.weapon[id]; if (!w) throw Error('武器が無い ' + id); const p = await pack(w.class), e = p.j[id]; await loadMats(e.mats); let g = p.g[id];
  if (!g) { g = p.g[id] = new THREE.BufferGeometry(); let o = e.o; const at = (n, T, s, nm) => { g.setAttribute(n, new THREE.BufferAttribute(new T(p.b, o, e.v * s), s, nm)); o += e.v * s * T.BYTES_PER_ELEMENT; }; at('position', Float32Array, 3); at('uvm', Float32Array, 2); at('nao', Int8Array, 4, true); at('am', Uint8Array, 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(p.b, o, e.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    if (FLEXC[w.class]) { const f = g.attributes.am, y = g.attributes.position; let n = 0, a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < f.count; i++) { const u = f.getZ(i), v = y.getY(i); if (u < .01) continue; n++; a += u; b += v; c += u * u; d += u * v; } const H = (n * d - a * b) / (n * c - a * a); g.flex = [(b - H * a) / n, H]; } }
  const mat = makeMat(w.class, .15 + .14 * ((w.name.charCodeAt(0) * 7) % 6)); if (g.flex) { mat.U.uR.value.set(...g.flex); for (let i = 0; i < 5; i++) mat.U.uC.value[i].set(0, g.flex[0] + g.flex[1] * i / 4, 0); }
  return { geo: g, mat, flex: g.flex, length: e.len, class: w.class, lo: e.lo, hi: e.hi };
}
export async function loadData() { const g = n => fetch(`${B}data/${n}.json`).then(r => r.json()); const [w, c] = await Promise.all([g('weapons'), g('classes')]); DATA.weapon = Object.fromEntries(w.items.map(x => [x.id, x])); DATA.class = Object.fromEntries(c.items.map(x => [x.id, x])); return DATA; }
