// 天空の野の画：土地の図（影・陰・湿り・面の向き）を一度だけ焼いて、地面・草・木・水・霧・人が同じ図を見る（docs/85）
//  図は 4m の目・二枚。都の空に居る間は使われない「照り返しの図」（G.uGI）の枠を借りるので、読む絵の数は増えない（iPhone の 16 枚の上限）
//   一枚目 r＝影の上の端の高さ（粗い） g＝地面から見た影の深さ（細かい。-4〜28m） b＝地面の高さ（粗い） a＝空の開け
//   二枚目 r・g＝面の向き x・z b＝水の溜まりやすさ a＝麦の畑
import { THREE, G } from '../engine.js';
import { O } from './kazu.js';
import { ZUMEN, kageZu, kageSute, sakaiZ, clamp, ss, vn, michi, H, IKE } from './chikei.js';
const { D, X0, Z0, W, H: Hh, Q } = ZUMEN;
/** 麦の畑（0〜1）：境の日なたの側に、線に沿って細長く */
export const mugi = (x, z) => { const e = z - sakaiZ(x); if (e < -30 || e > 84 || x > -716 && x < 300 || H(x - IKE[0], (z - IKE[1]) * 1.25) < IKE[2] + 14) return 0; return ss(-22, -6, e) * (1 - ss(60, 78, e)) * ss(.47, .51, vn(x * .0135 + 7, z * .034 + 3) * .8 + vn(x * .05, z * .05) * .2) * ss(5, 8, michi(x, z)); };
/** 影の縁の線（chikei.js の sakaiZ と同じ） */
export const SAKAI = `float sakaiZ(float x){ return mix(mix(-905.,-1175.,smoothstep(-820.,-700.,x)*(1.-smoothstep(230.,330.,x))),-895.,smoothstep(300.,420.,x))+14.*sin(x*.0093)+9.*sin(x*.021+1.3); }`;
export const NOZU = `
vec2 noU(vec2 w){ return ((w-vec2(${(O.x + X0).toFixed(1)},${(O.z + Z0).toFixed(1)}))/${D}.+.5)/vec2(${W}.,${Hh}.); }
vec4 noA(vec2 w){ return textureLod(uGI,vec3(noU(w),0.),0.); }
float noTakasa(vec4 q){ return q.b*520.-72.; }
/** 山と崖の影：1＝日なた。地面に近い物は細かい図、高い物はその分だけ日へ抜ける */
float noHi(vec3 w){ vec2 u=noU(w.xz); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 1.; vec4 q=textureLod(uGI,vec3(u,0.),0.); float e=max(0.,w.y-uTk.w-noTakasa(q)-3.); return 1.-smoothstep(-1.3,2.1,q.g*32.-4.-e); }
/** 影の濃さ（0〜1。縁から奥へ 20m ほどで深くなる） */
float noKg(vec2 w){ vec2 u=noU(w); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 0.; return smoothstep(1.,17.,textureLod(uGI,vec3(u,0.),0.).g*32.-4.); }
/** 影の谷に溜まる霧：谷の底に沿う層を、目から物まで三つの点で量る */
vec3 noKiri(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); if(L<3.) return c; vec3 d=r/L; float m=0., g=0., k0=0.; for(int i=0;i<3;i++){ vec3 p=cameraPosition+r*(i==0?.30:i==1?.66:.98); vec2 u=noU(p.xz); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) continue; vec4 q=textureLod(uGI,vec3(u,0.),0.); float k=smoothstep(3.,20.,q.g*32.-4.)*smoothstep(-1000.,-1040.,p.z+3120.+40.*sin(p.x*.008))*(.35+1.1*vn(p.xz*.011+uAir.xy*1.7)); if(i==0) k0=clamp(k*1.6,0.,1.); m+=k; g+=k*noTakasa(q); }
  if(m<.02) return c; float y0=min(g/m,34.)+uTk.w; m/=3.; float yc=mix(max(cameraPosition.y,y0+7.),cameraPosition.y,k0); /* 目が谷の外の低い所に居る時は、霧の層の中とみなさない（遠い峰が霧の色の板になる） */ float M=slab(yc-y0-3.,d.y,L,1./7.)*.0080*m+slab(yc-y0,d.y,L,1./34.)*.0009*m; float T=exp(-min(M,8.)); float s=max(dot(d,SUN),0.); vec3 S=vec3(.072,.094,.108)*(.85+.35*max(d.y,0.))+vec3(.55,.40,.26)*pow(s,6.)*.30; return mix(S,c,T); }
`;
// 光と霧の式へ継ぎ足す（どの材も、組まれるのは初めて描く時なので、ここで足せば全部に入る）
{ const C = THREE.ShaderChunk, k = (n, a, b) => { if (C[n].split(a).length !== 2) throw Error('野の光：engine.js の式が変わった ' + a.slice(0, 40)); C[n] = C[n].replace(a, () => b); };
  k('fog_pars_fragment', 'float sunVis0(vec3 w,vec3 n){', NOZU + 'float sunVis0b(vec3 w,vec3 n){');
  k('fog_pars_fragment', 'float gCs=1.; float sunVis(', 'float sunVis0(vec3 w,vec3 n){ float a=sunVis0b(w,n); if(uTk.x>.5&&a>0.) a*=noHi(w+n*.3); return a; }\nfloat gCs=1.; float sunVis(');
  k('fog_pars_fragment', '+vec3(1.,.74,.50)*b*2.5*(1.-.25*n.y)+vec3(.045,.043,.050));', '+vec3(1.,.74,.50)*b*2.5*(1.-.25*n.y)+vec3(.045,.043,.050)); if(gTk.x>=0.) E=mix(E,E*vec3(.54,.545,.56),noKg(w.xz)); /* 人物と置き物は engine.js の yamaK が暗くする。二重に掛けない */');
  k('fog_fragment', 'gl_FragColor.rgb=applyFog(min(max(gl_FragColor.rgb,vec3(0.)),vec3(40.)),vFogW);', 'vec3 cF9=min(max(gl_FragColor.rgb,vec3(0.)),vec3(40.));\n#ifdef STANDARD\n if(uTk.x>.5) cF9=noKiri(cF9,vFogW);\n#endif\n gl_FragColor.rgb=applyFog(cF9,vFogW);'); }
/** 土地の図を焼く（手元で 0.1 秒ほど。都へ渡る幕の間に一度） */
export function yakuZu() {
  const S = kageZu(), N = W * Hh, P = new Uint8Array(N * 8), h = new Float32Array(N); for (let o = 0; o < N; o++) h[o] = Q[o] ? Q[o] / 100 - 80 : -80;
  const boke = (a, r) => { const t = new Float32Array(N), d = new Float32Array(N), q = 1 / (2 * r + 1); for (let j = 0; j < Hh; j++) { let c = 0; for (let i = -r; i <= r; i++) c += a[j * W + clamp(i, 0, W - 1)]; for (let i = 0; i < W; i++) { t[j * W + i] = c * q; c += a[j * W + Math.min(W - 1, i + r + 1)] - a[j * W + Math.max(0, i - r)]; } } for (let i = 0; i < W; i++) { let c = 0; for (let j = -r; j <= r; j++) c += t[clamp(j, 0, Hh - 1) * W + i]; for (let j = 0; j < Hh; j++) { d[j * W + i] = c * q; c += t[Math.min(Hh - 1, j + r + 1) * W + i] - t[Math.max(0, j - r) * W + i]; } } return d; };
  const a = boke(h, 2), b = boke(h, 9), B = N * 4;
  for (let j = 0, o = 0; j < Hh; j++) for (let i = 0; i < W; i++, o++) { const y = h[o], l = i ? o - 1 : o, r = i < W - 1 ? o + 1 : o, u = j ? o - W : o, d = j < Hh - 1 ? o + W : o, nx = (h[l] - h[r]) / (2 * D), nz = (h[u] - h[d]) / (2 * D), q = 1 / Math.sqrt(1 + nx * nx + nz * nz), c = (a[o] - y) * .16 + (b[o] - y) * .030, k = o * 4;
    P[k] = clamp((S[o] / 32 + 72) / 520 * 255, 0, 255); P[k + 1] = clamp((S[o] / 32 - y + 4) / 32 * 255, 0, 255); P[k + 2] = clamp((y + 72) / 520 * 255, 0, 255); P[k + 3] = 255 * clamp(1 - .78 * ss(-.05, 1.5, c) + .06, 0, 1);
    P[B + k] = 127.5 + 127 * nx * q; P[B + k + 1] = 127.5 + 127 * nz * q; P[B + k + 2] = 255 * clamp(.30 + c * .55, 0, 1); P[B + k + 3] = 255 * mugi(X0 + i * D, Z0 + j * D); }
  const t = new THREE.DataArrayTexture(P, W, Hh, 2); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; return t; }
let ZU9 = null, MOTO = null;
/** 都の空へ：土地の図を焼いて差す／地上に居る間：元の照り返しの図へ戻す／手放す */
export function zuIreru() { ZU9 ??= yakuZu(); zuSasu(1); }
export function zuSasu(v) { if (!ZU9) return; if (v && G.uGI.value !== ZU9) { MOTO = G.uGI.value; G.uGI.value = ZU9; } else if (!v && G.uGI.value === ZU9) { G.uGI.value = MOTO; MOTO = null; } }
export function zuNuku() { if (!ZU9) return; zuSasu(0); ZU9.dispose(); ZU9 = null; kageSute(); }
