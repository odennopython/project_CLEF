// 鳴る床の見た目：地面へ溶ける薄い層と、その上に散る貝殻。円い板が浮いて、縁が紙を切ったように見えていた
import { THREE, W, PI, clamp, rot, mesh, outline, segs, Shape, rn } from './base.js';
import { triMat } from '../engine.js';
const h1 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, n2 = (x, z) => { const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h1(i, j) * (1 - a) + h1(i + 1, j) * a) * (1 - b) + (h1(i, j + 1) * (1 - a) + h1(i + 1, j + 1) * a) * b; };
const M9 = {}, OV = 1.22; // OV：決めた半径より外まで敷き、縁をほどく
// 踏み砕かれた貝のかけら：升目に一つずつ、筋のある白い片と、その下の影。遠くでは（一升が画の3点を切ると）平らな明るさへ戻す
const KUDAKE = `
  { vec2 q8=vFogW.xz; float n8=vn(q8*.9+21.)*.6+vn(q8*3.1+5.)*.4; /* 波が寄せた溜まり */ vec2 k8=vec2(vn(q8*5.+2.),vn(q8*5.+31.))*.16; /* 升目の並びを崩す */ mat2 m2=mat2(.788,.616,-.616,.788), t2=mat2(1.);
    for(int i=0;i<4;i++){ float s8=i==0?7.:i==1?12.7:i==2?21.:33.; t2=m2*t2; vec2 w8=t2*(q8+k8)*s8+float(i)*7.3, c8=floor(w8), r8=fract(sin(vec2(dot(c8,vec2(127.1,311.7)),dot(c8,vec2(269.5,183.3))))*vec2(43758.5,22578.1)); float f8=1.-smoothstep(.16,.42,max(fwidth(w8.x),fwidth(w8.y))); if(f8<=0.) continue;
    float a8=r8.x*6.283, y8=fract(r8.x*17.3+r8.y*5.1), z8=.10+.26*y8*y8+.06*r8.x; vec2 l8=fract(w8)-.5-(r8-.5)*(.92-2.*z8), d8=vec2(cos(a8),sin(a8)), e8=vec2(dot(l8,d8),dot(l8,vec2(-d8.y,d8.x))*(1.1+1.3*r8.y)), g8=e8+vec2(.04,.05); float on=step(1.18-n8*1.15,fract(r8.x*31.7+r8.y*11.9)*.62+.20);
    float m8=on*(1.-smoothstep(z8*.75,z8,length(e8)+max(0.,e8.x)*.6)), h8=on*(1.-smoothstep(z8*.7,z8*1.3,length(g8)+max(0.,g8.x)*.6));
    float t8=.88+.12*sin(atan(e8.y,z8-e8.x)*16.); diffuseColor.rgb*=1.-.34*h8*(1.-m8)*f8; diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(vec3(.30,.26,.22),vec3(.42,.30,.24),r8.x),vec3(.62,.57,.50),y8*.55+r8.y*.45)*t8,m8*.80*f8); } }`;
/** 縁へ行くほど粒の穴が増えて消える層の材。k は engine.js の層の名 */
export const tokeMat = (k, o = {}) => { const m = triMat(k, o.scale ?? .4, o), b = m.onBeforeCompile; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; m.onBeforeCompile = s => { b(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float eg; varying float vEg;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vEg=eg;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEg;').replace('#include <color_fragment>', `#include <color_fragment>
  { /* 大きなむらで輪郭を崩し、細かな粒でほどく */ vec2 q9=vFogW.xz; float o9=vn(q9*.75+3.)*.55+vn(q9*2.3+11.)*.30+vn(q9*6.7)*.15, e9=vEg+(o9-.5)*.95, g9=vn(q9*23.)*.45+vn(q9*57.+5.)*.55; if(g9<smoothstep(.42,1.02,e9)*1.02-.04) discard; diffuseColor.rgb*=mix(1.,.78,smoothstep(.35,.95,e9)); }`+(o.kai?KUDAKE:'')); }; m.customProgramCacheKey = () => 'tri-toke' + (o.kai ? 'k' : ''); return m; };
// 元の絵：base.js の OWN と同じ（貝殻は骨、苔は芝、砂は黒砂の絵に、色を掛けた物）
const MOTO = { shell: ['bone', .9, { tint: [.66, .62, .57], bump: .8, kai: 1 }], moss: ['turf', .5, { bump: 1.1 }], sand: ['blacksand', .35, { tint: [1.7, 1.5, 1.25] }] };
const kaiMat = () => { const m = triMat('bone', 2.4, { bump: .5, tint: [1.50, 1.45, 1.36] }); m.side = THREE.DoubleSide; m.polygonOffset = true; m.polygonOffsetFactor = -3; m.polygonOffsetUnits = -8; /* 層と同じだけ手前へ。無いと、低い貝が層の下に隠れる */ return m; };
/** 貝：蝶番から扇に開く、筋の立った殻。一つ18枚の三角 */
function kai(S, x, y, z, r, a, tl, ta, fu, ao) {
  const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(tl), sn = Math.sin(tl), p = (u, v, h) => { /* u 横 v 奥 h 高さ → 傾けて置く */ if (fu) h = r * .30 - h; const X = u * Math.cos(ta) - v * Math.sin(ta), Z0 = u * Math.sin(ta) + v * Math.cos(ta), Y = h * ct + Z0 * sn, Z = Z0 * ct - h * sn; return S.v(x + X * ca + Z * sa, y + Y, z - X * sa + Z * ca, ao); };
  const N = 7, c = p(0, -r * .45, r * .10), R1 = [], R2 = []; for (let i = 0; i < N; i++) { const t = (i / (N - 1) - .5) * 2.35, rib = i & 1 ? 1 : .80, e = 1 - .10 * Math.abs(t); R1.push(p(Math.sin(t) * r * .60, -r * .45 + Math.cos(t) * r * .62, r * .34 * rib)); R2.push(p(Math.sin(t) * r * e, -r * .45 + Math.cos(t) * r * 1.12 * e, r * .03 * rib)); }
  for (let i = 0; i < N - 1; i++) { S.i.push(c, R1[i], R1[i + 1]); S.i.push(R1[i], R2[i], R1[i + 1], R2[i], R2[i + 1], R1[i + 1]); }
}
export function yuka(M, k, o = {}) {
  const S = new Shape(), out = outline(M), n = Math.round(segs(M) * 1.3), R = M.w ? Math.min(M.w, M.l) : M.r, K = Math.round(clamp(R * OV / .5, 5, 22)), q = { x: 0, z: 0 }, eg = [], y = (x, z, up) => { rot(M, x, z, q); return W.raw(q.x, q.z) - M.y + up + (o.amp ? (n2(x * 1.1 + 3, z * 1.1) - .3) * o.amp * clamp(1.5 - Math.hypot(x, z) / R * 1.5, 0, 1) : 0); }; let last = null; const c = S.v(0, y(0, 0, .014), 0, 1); eg.push(0);
  for (let j = 1; j <= K; j++) { const u = j / K * OV, ring = []; for (let i = 0; i < n; i++) { const [x, z] = out(i / n * PI * 2); ring.push(S.v(x * u, y(x * u, z * u, .014), z * u, 1)); eg.push(u / OV * 1.08); } for (let i = 0; i < n; i++) { const e = (i + 1) % n; last ? S.quad(last[i], last[e], ring[e], ring[i]) : S.i.push(c, ring[e], ring[i]); } last = ring; }
  const g = S.done(); g.setAttribute('eg', new THREE.BufferAttribute(new Float32Array(eg), 1)); const m = mesh(M, g, M9[k] ??= MOTO[k] ? tokeMat(MOTO[k][0], { scale: MOTO[k][1], ...MOTO[k][2] }) : tokeMat(k, W.idx?.materials?.[k] ?? {}), { cast: false }); m.renderOrder = 1;
  if (k !== 'shell') return; const L = new Shape(), A = M.w ? M.w * M.l * 4 : PI * R * R, m9 = Math.round(clamp(A * 12, 70, 640)), s9 = M.x * .37 + M.z * .53;
  for (let i = 0, t = 0; i < m9 && t < m9 * 4; t++) { const a = rn(0, PI * 2), u = Math.sqrt(rn(0, 1)) * 1.32, [ox, oz] = out(a), x = ox * u, z = oz * u, v = n2(x * .9 + s9, z * .9) * .6 + n2(x * 2.7, z * 2.7 + s9) * .4; if (u + (v - .5) * .9 > rn(.55, 1.12) || v < rn(.18, .42)) continue; i++; const r = rn(0, 1) < .14 ? rn(.095, .150) : rn(.045, .085); kai(L, x, y(x, z, .015 + r * .10), z, r, rn(0, PI * 2), rn(-.32, .32), rn(-.3, .3), rn(0, 1) < .22, rn(.62, 1)); }
  mesh(M, L.done(), M9.kai ??= kaiMat(), { cast: false });
}
