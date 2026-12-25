// 太い綱（docs/39b ⑧⑨）：撚りの筋と繊維を、絵でなく式で描く。形はただの筒でよいので軽い
import { THREE } from './base.js';
/** 綱の材：三つ撚りの筋と繊維を、式で描く。kz.y まわり・kz.w 進み（0..255 で一巡り） */
export function nawa(m) {
  const f0 = m.onBeforeCompile, sw = (s, a, b) => { if (!s.includes(a)) throw Error('綱の式の形が変わった ' + a.slice(0, 40)); return s.replace(a, b); };
  m.onBeforeCompile = (s, r) => { f0.call(m, s, r); s.vertexShader = sw(sw(s.vertexShader, 'varying vec2 vKz;', 'varying vec2 vKz; varying vec2 vNw;'), ' vKz=kz.yz;', ' vKz=vec2(0.,kz.z); vNw=vec2(kz.y,kz.w)/255.;');
    s.fragmentShader = sw(sw(sw(s.fragmentShader, 'varying vec2 vKz;', 'varying vec2 vKz; varying vec2 vNw; float hNw,aNw;'), 'gSn=soil*', `{ float s9=3.*vNw.x+vNw.y, w9=fwidth(s9); w9=min(w9,1.); aNw=1.-smoothstep(.25,.7,w9); hNw=sqrt(abs(sin(3.14159*s9))); float k9=6.*vNw.x-7.*vNw.y, f9=.5+.5*sin(6.28318*(k9*3.+vn(vOP.xy*3.)*.6)), b9=1.-smoothstep(.10,.30,min(fwidth(k9*3.),1.)); diffuseColor.rgb*=mix(.74,.26+.86*hNw,aNw)*mix(1.,.78+.40*f9,b9)*(.72+.5*vn(vOP.yz*2.3+vOP.x)); hNw+=f9*.10*b9; } gSn=soil*`), '#include <lights_physical_fragment>', `{ vec3 X9=dFdx(-vViewPosition), Y9=dFdy(-vViewPosition), a9=cross(Y9,normal), c9=cross(normal,X9); float d9=dot(X9,a9); vec2 g9=clamp(vec2(dFdx(hNw),dFdy(hNw)),-.6,.6)*.075*aNw; normal=normalize(abs(d9)*normal-sign(d9)*(g9.x*a9+g9.y*c9)); }\n#include <lights_physical_fragment>`); };
  m.customProgramCacheKey = () => 'nawa'; return m;
}
/** 点の列から綱の形を作る。L=[[ [x,y,z]… ]…]、r 太さ、dd 一節の長さ（一節で撚りが三分の一進む） */
export function tsunaGeo(L, r = .15, dd = .5, m = 7) {
  const P = [], N = [], Z = [], I = [], V = THREE.Vector3; for (const l of L) { const c = new THREE.CatmullRomCurve3(l.map(p => new V(...p))), n = Math.max(2, Math.round(c.getLength() / dd)), q = c.getSpacedPoints(n); let B = null; const R = q.map((p, i) => { const t = q[Math.min(n, i + 1)].clone().sub(q[Math.max(0, i - 1)]).normalize(); if (!B) B = new V(.3, .2, 1).cross(t); else B.addScaledVector(t, -B.dot(t)); B.normalize(); const D = new V().crossVectors(t, B); return Array.from({ length: m + 1 }, (_, k) => { const a = k / m * Math.PI * 2; return B.clone().multiplyScalar(Math.cos(a)).addScaledVector(D, Math.sin(a)); }); });
    for (let i = 0; i < n; i++) { const o = P.length / 3; for (const e of [0, 1]) for (let k = 0; k <= m; k++) { const v = R[i + e][k], p = q[i + e]; P.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); N.push(v.x * 126, v.y * 126, v.z * 126, 112); Z.push(0, k / m * 255, 0, e * 255); } for (let k = 0; k < m; k++) { const a = o + k, b = a + 1, c9 = a + m + 1; I.push(a, b, c9 + 1, a, c9 + 1, c9); } } }
  const g = new THREE.BufferGeometry(), a = new THREE.BufferAttribute(new Int8Array(N), 4, true); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', a); g.setAttribute('nao', a); g.setAttribute('kz', new THREE.BufferAttribute(new Uint8Array(Z), 4)); g.setIndex(I); g.own = 1; return g;
}
