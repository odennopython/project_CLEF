// 中くらいの形（docs/34 §7 乙）：2m の全域地形の上に、地層の段・水の溝・塚と窪みを、式で足す。読み込みは要らない。
//   足す高さは dsp(x,z,元の高さ)。CPU（足・当たり・草・敵）と GPU（terrain.js の hAt）が同じ式を使う。どちらかを変える時は両方を変える
//   どこに足すかは danMap が 4m の目で決める：緩い坂（10〜45度）に段と溝、平らな所に塚。道・拠点・大きな物（半径2.6m以上）・細かい地面（fine）・水際では 0
//   段の急な所は、どこでも歩いて登れる傾き（1.25）に収まる量にしてある
const N = 1281, HALF = 2560, TH = 1.7, sm = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const fr = Math.fround, fx = x => fr(x - Math.floor(x)), wh = (x, y) => { x = fx(fr(x * fr(123.34))); y = fx(fr(y * fr(456.21))); const d = fr(fr(x * fr(x + fr(45.32))) + fr(y * fr(y + fr(45.32)))); return fx(fr(fr(x + d) * fr(y + d))); };
let WT = null; const wt = () => { WT = new Float64Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) WT[j * 256 + i] = wh(i, j); return WT; }; // 升目の角の値は 256×256 通りしか無いので、覚えておく（答えは同じ）
const vn = (x, y) => { const T = WT ?? wt(), i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = j & 255, d = j + 1 & 255; return (T[c * 256 + a] * (1 - u) + T[c * 256 + b] * u) * (1 - v) + (T[d * 256 + a] * (1 - u) + T[d * 256 + b] * u) * v; };
// H 2561² の高さ（0〜65535）、path 同じ目の道、FI 細かい地面の番号（160²）。idx 世界の索引、inst 置き物の記録
export function danMap({ H, path, F, inst, idx }) {
  const n2 = N * N, M = 2561, K = idx.yr / 65535, D = new Float32Array(n2).fill(1e3), o = new Uint8Array(n2 * 2);
  const disc = (x, z, r) => { const R = r + 9, a = Math.max(0, Math.ceil((x - R + HALF) / 4)), b = Math.min(N - 1, Math.floor((x + R + HALF) / 4)), c = Math.max(0, Math.ceil((z - R + HALF) / 4)), d = Math.min(N - 1, Math.floor((z + R + HALF) / 4)); for (let j = c; j <= d; j++) { const dz = j * 4 - HALF - z, z2 = dz * dz; for (let i = a, k = j * N + a; i <= b; i++, k++) { const dx = i * 4 - HALF - x, q = Math.sqrt(dx * dx + z2) - r; if (q < D[k]) D[k] = q; } } };
  const off = new Uint32Array(inst, 0, 401), dv = new DataView(inst, off.byteLength), kr = idx.kinds.map(k => (idx.kit[k.kind ?? k.name ?? k] ?? {}).r ?? 1.5);
  for (let t = 0; t < 400; t++) for (let i = off[t]; i < off[t + 1]; i++) { const p = i * 20, r = kr[dv.getUint16(p + 16, true)] * dv.getUint16(p + 6, true) / 8192; if (r >= 2.6) disc((t % 20) * 256 - HALF + dv.getUint16(p, true) / 65535 * 256, (t / 20 | 0) * 256 - HALF + dv.getUint16(p + 2, true) / 65535 * 256, r); }
  for (const s of idx.sites) disc(s.x, s.z, Math.min(s.r ?? 10, 30) * .5);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (path[j * 2 * M + i * 2] > 25) for (let b = -2; b < 3; b++) for (let a = -2; a < 3; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= N || J >= N) continue; const k = J * N + I, q = Math.sqrt(a * a + b * b) * 4 - 1; if (q < D[k]) D[k] = q; }   // 道から 2m までは 0、10m で全部
  if (F?.n) for (let tz = 0; tz < 160; tz++) for (let tx = 0; tx < 160; tx++) if (F.I[tz * 160 + tx]) for (let b = -1; b < 10; b++) for (let a = -1; a < 10; a++) { const I = tx * 8 + a, J = tz * 8 + b; if (I >= 0 && J >= 0 && I < N && J < N) D[J * N + I] = 0; }
  const h = (i, j) => H[Math.min(N - 1, Math.max(0, j)) * 2 * M + Math.min(N - 1, Math.max(0, i)) * 2] * K; let any = 0;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const d = D[k]; if (d <= 1) continue; const y = h(i, j) + idx.yb; if (y < 1) continue; const sx = h(i + 1, j) - h(i - 1, j), sz = h(i, j + 1) - h(i, j - 1), s = Math.sqrt(sx * sx + sz * sz) / 8, m = sm(1, 5.5, d) * sm(1, 2.6, y); o[k * 2] = 255 * m * sm(.17, .30, s) * Math.min(1, Math.max(0, (1.12 / Math.max(s, .3) - 1) / 1.4)); o[k * 2 + 1] = 255 * m * sm(.75, .45, s); if (o[k * 2] | o[k * 2 + 1]) any++; }
  return { d: o, any };
}
const fst = t => { const x = (t - .7) / .07; return .4 * t + .14 * (x < -1 ? 0 : x > 1 ? x : (x + 1) * (x + 1) / 4); };   // 段の形：棚は .4、段は 2.4 の傾き
export function dsp(D, x, z, h) {
  const u = Math.min(1279.999, Math.max(0, (x + HALF) * .25)), v = Math.min(1279.999, Math.max(0, (z + HALF) * .25)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = (j * N + i) * 2, q = c => (D[k + c] * (1 - a) + D[k + 2 + c] * a) * (1 - b) + (D[k + N * 2 + c] * (1 - a) + D[k + N * 2 + 2 + c] * a) * b, w = q(0) / 255, m = q(1) / 255; if (w + m < .004) return 0; let o = 0; const wp = vn(x * .05, z * .05);
  if (w > .002) { const Q = (h + 1.5 * vn(x * .041 + 3, z * .041) + .45 * vn(x * .19, z * .19 + 5)) / TH, l = Math.floor(Q), t = Q - l, br = .15 + .85 * sm(.34, .56, vn(x * .083 + l * 7.3, z * .083 + l * 3.1)); o += w * ((fst(t) - t) * TH * br - .52 * sm(.26, 0, Math.abs(2 * vn(x * .118 + .9 * wp, z * .118) - 1)) * sm(.45, .62, vn(x * .027 + 11, z * .027))); }
  if (m > .002) o += m * ((vn(x * .17 + wp, z * .17 + 7) - .5) * .90 + (vn(x * .41 + 5, z * .41) - .5) * .38); return o;
}
// 8m 四方ごとに 0.5m の目で覚えておき、間は画面の三角と同じに結ぶ（足と、見えている面が合う。式を毎回解くより十数倍速い）
export class Lift {
  constructor(D, base) { this.D = D; this.base = base; this.m = new Map(); this.cx = this.cz = 0; }
  at(x, z) {
    const X = x + HALF, Z = z + HALF, i = Math.floor(X / 8), j = Math.floor(Z / 8), key = j * 1024 + i; let c = this.m.get(key); if (c === undefined) { if (Math.abs(x - this.cx) > 44 || Math.abs(z - this.cz) > 44) return dsp(this.D, x, z, this.base(x, z)); /* 遠くは、覚えずに式で */ if (this.m.size > 6000) this.m.clear(); this.m.set(key, c = this._mk(i, j)); } if (!c) return 0;
    let u = (X - i * 8) * 2, v = (Z - j * 8) * 2; const a = Math.min(15, u | 0), b = Math.min(15, v | 0), k = b * 17 + a; u -= a; v -= b; return u + v < 1 ? c[k] + (c[k + 1] - c[k]) * u + (c[k + 17] - c[k]) * v : c[k + 18] + (c[k + 17] - c[k + 18]) * (1 - u) + (c[k + 1] - c[k + 18]) * (1 - v);
  }
  _mk(i, j) { const D = this.D, a = Math.min(1276, Math.max(0, i * 2)), b = Math.min(1276, Math.max(0, j * 2)); let any = 0; for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const k = ((b + q) * N + a + p) * 2; any |= D[k] | D[k + 1]; } if (!any) return null; const c = new Float32Array(289); for (let q = 0; q < 17; q++) for (let p = 0; p < 17; p++) { const x = i * 8 + p / 2 - HALF, z = j * 8 + q / 2 - HALF; c[q * 17 + p] = dsp(D, x, z, this.base(x, z)); } return c; }
}
// GLSL。hAt（元の高さ）の後に置く
export const DAN = /* glsl */`uniform highp sampler2D dT;
float dh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float dn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 a=mod(i,256.),b=mod(i+1.,256.); return mix(mix(dh(a),dh(vec2(b.x,a.y)),f.x),mix(dh(vec2(a.x,b.y)),dh(b),f.x),f.y); }
float dAt(vec2 p,float h){ if(textureSize(dT,0).x<9) return 0.; vec2 g=clamp((p+2560.)*.25,vec2(0.),vec2(1279.999)), f=fract(g); ivec2 i=ivec2(g); vec2 q=mix(mix(texelFetch(dT,i,0).rg,texelFetch(dT,i+ivec2(1,0),0).rg,f.x),mix(texelFetch(dT,i+ivec2(0,1),0).rg,texelFetch(dT,i+ivec2(1),0).rg,f.x),f.y); if(q.x+q.y<.004) return 0.; float o=0., wp=dn(p*.05);
  if(q.x>.002){ float Q=(h+1.5*dn(p*.041+vec2(3.,0.))+.45*dn(p*.19+vec2(0.,5.)))/${TH}, l=floor(Q), t=Q-l, x=(t-.7)/.07, s=.4*t+.14*(x<-1.?0.:x>1.?x:(x+1.)*(x+1.)*.25), br=.15+.85*smoothstep(.34,.56,dn(p*.083+l*vec2(7.3,3.1))); o+=q.x*((s-t)*${TH}*br-.52*(1.-smoothstep(0.,.26,abs(2.*dn(p*.118+vec2(.9*wp,0.))-1.)))*smoothstep(.45,.62,dn(p*.027+vec2(11.,0.)))); }
  if(q.y>.002) o+=q.y*((dn(p*.17+vec2(wp,7.))-.5)*.90+(dn(p*.41+vec2(5.,0.))-.5)*.38); return o; }
`;
