// 「宣伝の一枚」に仕上げる十二か所の置き場（docs/85）。形は katachi/tenkuu_no/kata_ichimai.mjs。野の部品と同じ升へ束ねるので、描く数は増えない（光だまりだけ一つ）
import { THREE } from '../engine.js';
const { hypot: H, sin: S, cos: C, atan2, max, min, floor: F } = Math, h9 = (a, b) => { const s = S(a * 127.1 + b * 311.7) * 43758.5453; return s - F(s); };
/** 1 参道の鐘：立つ所から鐘まで下って上る道 */
export const SANDO = [[-566.5, -1217], [-567.5, -1228], [-570.5, -1240], [-572, -1251], [-571, -1262], [-568, -1272], [-566.3, -1279.5]];
/** 道を l の長さごとに。[x, z, 向き, 端からの長さ] */
export function* tadoru(P, l, t0 = 0) { let t = t0; for (let i = 0; i < P.length - 1; i++) { const [a, b] = P[i], [c, d] = P[i + 1], n = H(c - a, d - b); for (; t < n; t += l) { const u = t / n; yield [a + (c - a) * u, b + (d - b) * u, atan2(c - a, d - b), i + u]; } t -= n; } }
/** 光だまり [x, z, 半径, 強さ] */
export const HIDAMARI = [];
/** 炎 [x, z, 足もとからの高さ, 大きさ] */
const HONOO = [];
/** 後ろの光の靄 [x, z, 高さ, 半幅, 半高] */
const MOYA = [[-561, -1324, 9, 34, 17]];
/** 鐘の旗を立てる所（絵の真ん中を割らないように）：鐘の番号 → [x, z] */
export const HATA = { tk_n_sando: [-578.5, -1287] };
/** 置く物を足す（No.hairu） */
export function ichimai(L) {
  HIDAMARI.length = HONOO.length = 0; const p = (k, x, z, a = 0, s = 1, o = {}) => L.push({ k, x, z, a, s, ...o }); let i = 0;
  for (const [x, z, a] of tadoru(SANDO, 2.48)) p('ishidatami_' + 'abcd'[F(h9(i, 1) * 4)], x, z, a + (h9(i++, 2) < .5 ? Math.PI : 0), 1, { n: 1, shiki: 1 });
  i = 0; for (const [x, z, a] of tadoru(SANDO, 9.4, 4)) for (const s of [-1, 1]) { i++; if (i === 4 || i === 9) continue; const X = x + C(a) * s * 2.75, Z = z - S(a) * s * 2.75; const g = .95 + .2 * h9(i, 6); p('michibi', X, Z, h9(i, 5) * 6.28, g, { n: 3 }); HIDAMARI.push([X, Z, 3.7, .46]); HONOO.push([X, Z, 1.20 * g, .30]); }
  p('monnokori', -579.2, -1234.5, atan2(-2.5, -11.5) + .10, 1, { n: 3 });
  /* 道の脇：霜枯れの草・石ころ・崩れた石。道の際に寄せ、離れるほどまばら */ i = 0; for (const [x, z, a] of tadoru(SANDO, .40, 0)) for (const s of [-1, 1]) { i++; const u = h9(i, 11), v = h9(i, 12), d = 1.9 + 10.5 * v ** 1.6, X = x + C(a) * s * d + (u - .5), Z = z - S(a) * s * d; if (H(X + 566, Z + 1282) < 5) continue; if (u < .62) p('shimokusa_' + 'ab'[i & 1], X, Z, u * 40, .55 + .75 * h9(i, 13), { n: 1 }); else if (u < .80) p('kuzuishi', X, Z, u * 50, .45 + .9 * h9(i, 14) ** 2, { n: 1 }); }
  /* 谷の草と茸：鉢の内側に、群れて生える。道と鐘のまわりは空ける */ for (let j = 0; j < 520; j++) { const X = -600 + 66 * h9(j, 21), Z = -1212 - 82 * h9(j, 22), f = S(X * .21 + 1.3) * S(Z * .19 + X * .05) + .6 * S(X * .47 - Z * .39), u = h9(j, 23); if (f < .12 || H(X + 566, Z + 1286) < 9 || SANDO.some(([a, b], i) => { const q = SANDO[i + 1]; if (!q) return 0; const l = H(q[0] - a, q[1] - b), t = max(0, min(1, ((X - a) * (q[0] - a) + (Z - b) * (q[1] - b)) / l / l)); return H(X - a - (q[0] - a) * t, Z - b - (q[1] - b) * t) < 2.6; })) continue; if (u < .70) p('shimokusa_' + 'ab'[j & 1], X, Z, u * 60, .7 + 1.1 * h9(j, 24), { n: 1 }); else if (u < .82) p('take_s', X, Z, u * 60, .5 + .6 * h9(j, 25), { n: 1 }); else p('kuzuishi', X, Z, u * 60, .6 + 1.3 * h9(j, 26) ** 2, { n: 1 }); }
  p('monnokori', -621, -1315, 2.6, 1, { n: 3 });
  p('nichirin', -563.2, -1293.5, .06, 1.28);
  for (const [x, z, s] of [[-569.3, -1281.4, 1.1], [-562.9, -1281.2, 1], [-568.6, -1284.8, .9], [-563.4, -1285.2, 1.2], [-571.6, -1291.2, 1.2], [-555.2, -1291.4, 1.1]]) { p('rousoku', x, z, h9(x, z) * 6, s, { n: 1 }); HIDAMARI.push([x, z, 3.6, .55]); }
}
/** 光だまりを、地面に沿う一枚にする */
export function hidamari(ue) {
  const P = [], U = [], I = [], n = 14, m = 4; for (const [x, z, r, k] of HIDAMARI) { const o = P.length / 3, y0 = ue(x, z) ?? 0; P.push(x, y0 + .16, z); U.push(0, k); for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, q = r * j / m, X = x + S(a) * q, Z = z + C(a) * q; P.push(X, (ue(X, Z) ?? y0) + .16, Z); U.push(j / m, k); } for (let i = 0; i < n; i++) { const e = (i + 1) % n; I.push(o, o + 1 + i, o + 1 + e); for (let j = 0; j < m - 1; j++) { const a = o + 1 + j * n; I.push(a + i, a + n + i, a + n + e, a + i, a + n + e, a + e); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('u', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec2 u; varying vec2 v; varying vec3 w; void main(){ v=u; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec2 v; varying vec3 w; void main(){ float e=1.-v.x, f=e*e*(1.+2.*e)*.34+exp(-v.x*v.x*14.)*.9; f*=v.y*(.90+.07*sin(t*7.3+w.x*3.)+.05*sin(t*13.1+w.z*5.)); gl_FragColor=vec4(vec3(2.0,1.12,.56)*f,1.); }' }); /* 地面の色に掛けて足す：石や雪の肌が残る */
  const o = new THREE.Mesh(g, mt); o.renderOrder = 3; o.name = 'hidamari'; const hi = honoo(ue); o.add(hi); o.sute = () => { for (const q of [o, hi]) { q.geometry.dispose(); q.material.dispose(); } o.removeFromParent(); }; o.tick = t => { mt.uniforms.t.value = hi.material.uniforms.t.value = t % 1000; }; return o; }
/** 炎と、後ろの光の靄：目へ向く札を一枚の形に（k＝0 炎・1 靄） */
function honoo(ue) {
  const P = [], A = [], B = [], I = [], fuda = (x, y, z, w, h, k, sd) => { const o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); A.push(a, b, w, h); B.push(k, sd); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const [x, z, y, w, h] of MOYA) fuda(x, (ue(x, z) ?? 0) + y, z, w, h, 1, 0); HONOO.forEach(([x, z, h, s], i) => fuda(x, (ue(x, z) ?? 0) + h + s * .5, z, s * 1.7, s * 1.7, 0, h9(i, 3)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('a', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 2)); g.setIndex(I); g.computeBoundingSphere(); g.boundingSphere.radius += 40;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: { value: 0 } }, vertexShader: 'attribute vec4 a; attribute vec2 b; uniform float t; varying vec2 v,k; varying float D; void main(){ v=a.xy; k=b; vec4 p=modelViewMatrix*vec4(position,1.); D=-p.z; p.xy+=a.xy*a.zw; if(b.x<.5) p.xyz*=1.-.25/max(D,.6); gl_Position=projectionMatrix*p; }', fragmentShader: `uniform float t; varying vec2 v,k; varying float D; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
    void main(){ if(k.x>.5){ float r=length(v*vec2(1.,1.)), e=max(0.,1.-r); float q=n(v*vec2(2.2,1.6)+vec2(3.,-t*.05))*.6+n(v*vec2(5.,3.5)+vec2(0.,-t*.09))*.4; float al=e*e*(1.4+.6*e)*(.45+.9*q)*.30; al=min(al,.40)*smoothstep(8.,40.,D); gl_FragColor=vec4(vec3(.47,.56,.58)*al,al); return; }
      float s=k.y*37., y=(v.y+.55)/1.25, w=n(vec2(v.y*2.6-t*2.9+s,s))-.5, w2=n(vec2(v.y*6.-t*5.7+s,s+4.))-.5; float x=v.x*1.9+(w*.75+w2*.32)*max(y,0.)*.9; float b=.44*pow(max(y,0.),.42)*pow(max(1.-y,0.),.75)*(1.+.25*w2); float f=y>0.&&y<1.?smoothstep(b,b*.35,abs(x)):0.; float c=smoothstep(b*.62,.0,abs(x))*smoothstep(.75,.12,y); float l=length(v-vec2(0.,-.12)), ha=pow(max(0.,1.-l),2.6); float fl=.92+.10*sin(t*11.+s)+.06*sin(t*19.+s*2.); vec3 q=(vec3(2.6,.82,.14)*f+vec3(1.6,1.5,.75)*c+vec3(.95,.36,.09)*ha*.34)*fl; gl_FragColor=vec4(q,0.); }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 6; return o; }
