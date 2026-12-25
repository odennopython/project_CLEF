// ⑩ の布の絵：葬った主が、一人一段。いちばん下は織りかけの段（いま歩いている者）、その上が新しい主、上へ行くほど古い。主の段より上は、前から織られていた色の褪せた葬列
//  一目 = 一画素（6.3cm）。横256目 = 布の幅16.2m、一段 = 16目。配る絵は無く、読み込みの時に組む（256×512、0.7MB）
import { THREE } from './base.js';
const W = 256, H = 512, D = 16;
// 三字で一つ：'.' 地、1 濃い、2 明るい、3 赤
const E = {
  hito: ['...11..', '..1111.', '..1122.', '..1111.', '.1111..', '.11111.', '.111121', '1111121', '11111.1', '111111.', '111111.', '1111111'],
  akai: ['....33...', '...3333..', '..33322..', '..333333.', '.33333.1.', '.333333.1', '333333311', '3333333.1', '3333333..', '.33.33...', '.1...1...', '.11..11..'],
  fune: ['......1.......', '......12......', '......122.....', '......1222....', '......12222...', '......1.......', '1....11....11.', '11111111111111', '.111111111111.', '..1111111111..'],
  tori: ['11.......', '.111.....', '..1111.1.', '...111111', '.1111112.', '11..11...', '....1....'],
  shio: ['...2...', '..222..', '..222..', '.22222.', '2222222'], ashi: ['.1..1..1', '.1.11..1', '11.11.11', '.1.1..1.', '.1.1..1.', '.1.1..1.', '.1.1..1.', '.1.1..1.', '.1.1..1.'],
  oto: ['..1..', '.111.', '.111.', '.111.', '.111.', '11111', '..2..'], kuro: ['...3..', '..33..', '..333.', '.3333.', '.3223.', '332233', '.3223.', '..33..'],
  sake: ['..111..1', '.111111.', '12111111', '.111111.', '..111..1'], shimo: ['..2..', '.222.', '.222.', '.222.', '22222', '22222', '22222', '22222', '22222'], shima: ['...1...', '..111..', '...1...', '..111..', '.11111.', '1111111', '1122211', '1121211', '1121211'],
};
const CHI = { shio: ['6f6a60', 'ece4d2'], ashi: ['4a5230', 'c9c79a'], oto: ['2c3a5c', 'b9bfd0'], kuro: ['2b2523', 'b98a5a'], sake: ['23504f', 'a9cbc0'], shimo: ['5f7688', 'e4edf0'], shima: ['5a2018', 'e2c79a'] }, hx = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
const tane = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; h = Math.imul(h ^ h >>> 13, 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
/** 主の番号の並び（葬った順）から、布の絵を組む。返り値 { t:絵, n:主の段の数 } */
export function egaku(slain) {
  const A = new Uint8Array(W * H * 4), put = (x, y, c, a = 255) => { x = (x % W + W) % W; if (y < 0 || y >= H) return; const i = (y * W + x) * 4; A[i] = c[0]; A[i + 1] = c[1]; A[i + 2] = c[2]; A[i + 3] = a; };
  const e = (n, x, y, C, fx, tk = 1) => { const m = E[n]; m.forEach((r, j) => { for (let i = 0; i < r.length * tk; i++) { const q = r[i / tk | 0]; if (q !== '.') for (let v = 0; v < tk; v++) put(x + (fx ? r.length * tk - 1 - i : i), y + (m.length - 1 - j) * tk + v, C[q]); } }); };
  const chi = (k, c, s) => { for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) put(x, k * D + y, y === 0 || y === D - 1 ? s : c); };
  // 古い葬列（四段の繰り返し。色が褪せている）
  const F = { 1: [126, 104, 84], 2: [214, 200, 172], 3: [150, 96, 78] }, G = [184, 168, 140], G2 = [170, 150, 122];
  for (let k = 0; k < H / D; k++) { const y = k * D; if (k % 4 === 0) { chi(k, G2, F[1]); for (let x = 0; x < W; x++) { const w = (x + k * 5) % 22, h = w < 13 ? w * .75 : w < 16 ? 9.7 - (w - 13) * .9 : 0; for (let v = 0; v < 1 + h; v++) put(x, y + 1 + v, F[1]); if (w > 14 && w < 19) for (let v = w > 16 ? 5 : 8; v < (w > 17 ? 8 : 10); v++) put(x, y + v, F[1]); if (w > 5 && w < 15) put(x, y + 2 + h | 0, F[2]); if (w > 15) put(x, y + 2 + (w % 3 === 0), F[2]); } } else if (k % 4 === 1) { chi(k, G, F[3]); for (let x = 6; x < W - 10; x += 27) { e('fune', x, y + 2, F, k & 4); e('hito', x + 17, y + 2, F); } } else if (k % 4 === 2) { chi(k, G, F[1]); for (let x = 3; x < W - 8; x += 9) e('hito', x, y + 2, F); for (let x = 30; x < W; x += 72) for (let i = 0; i < 30; i++) { put(x + i, y + 11, F[1]); if (i > 4 && i < 25) { put(x + i, y + 12, F[3]); if (i > 7) put(x + i, y + 13, F[3]); } } } else { chi(k, G2, F[3]); for (let x = 4; x < W - 6; x += 14) e('tori', x, y + 4 + (x * 7 % 5), F); } }
  // 主の段：まん中に、台に横たわる主（頭の数・腕・角・得物は、主ごとに違う）。両側から、送る者たちと、その土地の物
  const L = slain.slice(-(H / D - 1)).reverse(); const put0 = put; L.forEach((id, j) => { const k = j + 1, y = k * D, r = tane(id), r2 = tane(id + '所'), zu = Math.round((r2() - .5) * 104), ura = r2() < .5, put = (x, y, c) => put0(ura ? W - 1 - x + zu : x + zu, y, c), /* 主ごとに、横たわる所と頭の向きを変える */ m = /^boss_(shio|ashi|oto|kuro|sake|shimo)/.exec(id)?.[1] ?? (id === 'boss_salt' ? 'shio' : 'shima'), [a, b] = CHI[m].map(hx), dk = m === 'shio' || m === 'shimo' ? [46, 40, 38] : [20, 17, 17], C = { 1: m === 'shio' || m === 'shimo' ? dk : b, 2: m === 'shio' || m === 'shimo' ? b : [240, 226, 192], 3: [176, 52, 34] }; chi(k, a, b);
    const len = 34 + r() * 22 | 0, x0 = W / 2 - len / 2 | 0, th = 2 + r() * 3 | 0, at = 1 + (r() * 2.4 | 0), ude = 1 + r() * 4 | 0, tsu = r() * 4 | 0, S = [226, 206, 168];
    for (let x = x0 - 5; x < x0 + len + 9; x++) { put(x, y + 3, C[3]); if (x % 6 === 0) { put(x, y + 1, C[3]); put(x, y + 2, C[3]); } }
    for (let i = 0; i < len; i++) { const h = th * (i < len * .45 ? .55 + .2 * Math.sin(i * .6) : 1.05 - .5 * Math.abs(i / len - .68)); for (let v = 0; v <= h; v++) put(x0 + i, y + 4 + v, S); if (i % 5 === 2) put(x0 + i, y + 4, C[3]); }
    for (let q = 0; q < at; q++) { const cx = x0 + len + 2 + (q % 2) * 5, cy = y + 6 + (q >> 1) * 4 + (q % 2) * 2; for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) if (u * u + v * v < 6) put(cx + u, cy + v, S); put(cx + 1, cy, dk); put(cx - 1, cy, dk); for (let t = 0; t < tsu; t++) { put(cx - 2 + t * 2, cy + 3, C[3]); put(cx - 2 + t * 2, cy + 4, C[3]); } }
    for (let q = 0; q < ude; q++) { const x = x0 + len * (.5 + .1 * q) | 0; for (let v = 0; v < 5; v++) put(x + (v >> 1), y + 5 + th + v, S); } { const x = x0 + len * .2 | 0, l = 12 + r() * 18 | 0, kt = r() * 3 | 0; for (let i = 0; i < l; i++) put(x + i, y + 8 + th, C[2]); if (kt) for (let v = -2; v < 3; v++) put(x + l - (kt > 1 ? 2 : 0), y + 8 + th + v, C[2]); }
    for (const s of [-1, 1]) { let x = 38 + r() * 6 | 0, i = 0; while (x < 116) { const n = i++ % 3 === 2 ? m : 'hito', w = E[n][0].length; E[n].forEach((q, v) => { for (let u = 0; u < w; u++) { const o = q[s > 0 ? w - 1 - u : u]; if (o !== '.') put(W / 2 + (s > 0 ? x : -x - w) + u, y + 2 + E[n].length - 1 - v, C[o]); } }); x += w + 3; } } });
  // 織りかけの段：赤い頭巾の者が、一人で歩いている。足もとは、まだ織られていない（糸だけ。a=0）
  chi(0, [206, 192, 164], [120, 40, 28]); for (let x = 8; x < W; x += 23) e('ashi', x, 5, { 1: [150, 134, 104] }); for (let x = 112; x < 144; x++) for (let y = 1; y < 15; y++) put(x, y, [206, 192, 164]); e('akai', 125, 2, { 1: [40, 34, 32], 2: [236, 220, 190], 3: [168, 44, 30] }); const r = tane('orikake'); for (let x = 0; x < W; x++) { const h = 3.4 + 2.2 * Math.sin(x * .043 + 1) + (r() * 2.2) + (x > 150 ? -1.5 : 1); for (let y = 0; y < h; y++) A[(y * W + x) * 4 + 3] = 0; }
  const t = new THREE.DataTexture(A, W, H); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return { t, n: L.length, A };
}
/** 布の材に、絵と織り目を足す。u.uNy = (下の布の丈, 上の布の丈) */
export function orime(m, t) {
  const f0 = m.onBeforeCompile, u = m.orime = { uE: { value: t }, uNy: { value: new THREE.Vector2(3.4, 8) } }, sw = (s, a, b) => { if (!s.includes(a)) throw Error('布の式の形が変わった ' + a.slice(0, 40)); return s.replace(a, b); };
  m.onBeforeCompile = (s, r) => { f0.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = sw(s.vertexShader, 'varying vec2 vKz;', 'varying vec2 vKz; varying vec2 vNu; uniform vec2 uNy;');
    s.vertexShader = sw(s.vertexShader, 'vec3 objectNormal=normalize(mat3(hM)*nao.xyz);', 'vec3 objectNormal=normalize(mat3(hM)*(kz.x<.5?nao.xyz*vec3(1.,22./(uNy.y*uNy.y),1.):nao.xyz)); /* 上の布は縦に伸ばしている。面の向きは、伸ばした逆 */');
    s.vertexShader = sw(s.vertexShader, ' vKz=kz.yz;', ' vKz=kz.yz; { float h9=floor(kz.x+.5); vNu=h9<.5?vec2(position.x,uNy.x+position.y*uNy.y):h9>6.5?vec2(position.x,-9.):vec2(position.x+(h9-3.5)*2.7,uNy.x+position.y); if(h9<6.5) vOP=vec3(vNu,position.z)*scl; }');
    s.fragmentShader = sw(s.fragmentShader, 'varying vec2 vKz;', 'varying vec2 vKz; varying vec2 vNu; uniform sampler2D uE;');
    s.fragmentShader = sw(s.fragmentShader, 'diffuseColor.rgb*=uIro[int(vKz.y+.5)];', `if(vNu.y<-5.) diffuseColor.rgb*=uIro[3]; else { vec2 q9=vec2(vNu.x/16.2+.5,max(vNu.y,.01)/32.4)*vec2(256.,512.), f9=fract(q9), c9=floor(q9), w9=fwidth(q9); vec4 e9=texture2D(uE,q9/vec2(256.,512.));
      if(vNu.y<.75&&e9.a<.5&&(abs(f9.x-.5)>.2||w9.x>1.2)&&mod(c9.x,2.)<1.) discard; if(vNu.y<.75&&e9.a<.5&&mod(c9.x,2.)>.5&&abs(f9.x-.5)>.28) discard; /* まだ織られていない所は、縦の糸だけ */
      float a9=1.-smoothstep(.22,.62,max(w9.x,w9.y)), b9=1.-smoothstep(.07,.17,max(w9.x,w9.y)), p9=mod(c9.x+c9.y,2.); vec2 s9=sin(3.14159*f9), g9=abs(sin(3.14159*q9*4.)); float o9=mix(s9.y*(.72+.28*s9.x),s9.x*(.72+.28*s9.y),p9); /* 上を通る糸と、下をくぐる糸 */
      float m9=mix(.80,.42+.62*o9,a9)*mix(1.,mix(.74+.36*g9.y,.74+.36*g9.x,p9),b9)*(.90+.20*fract(sin(dot(c9,vec2(12.9898,78.233)))*43758.5453)*a9+.10*(1.-a9)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),.6)*e9.rgb*m9*2.6*(e9.a<.5?.6:1.); }`); };
  m.customProgramCacheKey = () => 'orime'; return m;
}
