// 葦の壁を切る物の置き場（docs/81 §41）。葦（yabu.js）と床（terrain.js）が同じ表を読む
// 何かが通って押し倒した大きな筋（主の手の跡。docs/105 の 11 の先と、14 の葦原の手前）：[x, z, 向き x, 向き z, 半分の幅, 半分の長さ]
export const OSI = [[-1600, 1017, .72, .694, 3.6, 25], [-2112, 1016, .10, .995, 4.0, 26]];
// 道を横切る細い水路
export const MIZU = [[-1636, 1025, .26, .966, 1.7, 27], [-2072, 1036, .20, .98, 1.8, 27]];
// 刈り跡：[x, z, 半径]
export const KARI = [[-1338, 1192, 11], [-1690, 1026, 10], [-1925, 1010, 11]];
// 風で倒れた一角
export const TAO = [[-1300, 1177, 7], [-1866, 1014, 7], [-2030, 1046, 7.5]];
export const suji = (L, x, z) => { for (const [a, b, u, v, w, l] of L) { const X = x - a, Z = z - b; if (Math.abs(X * u + Z * v) < l && Math.abs(Z * u - X * v) < w) return [u, v]; } return null; };
const f = v => v.toFixed(3), wa = L => L.map(([x, z, u, v, w, l]) => `suji9(p,vec2(${f(x)},${f(z)}),vec2(${f(u)},${f(v)}),${f(w)},${f(l)})`).reduce((a, b) => `mx9(${a},${b})`);
/** 床の式：返り値 x＝効き、y＝幅の中の位置 −1〜1 */
export const OKIBA = `vec2 suji9(vec2 p,vec2 c,vec2 d,float w,float l){ vec2 e=p-c; float b=dot(e,vec2(-d.y,d.x))/w; return vec2((1.-smoothstep(.72,1.,abs(b)))*(1.-smoothstep(l-6.,l,abs(dot(e,d)))),b); } vec2 mx9(vec2 a,vec2 b){ return a.x>=b.x?a:b; } vec2 osi9(vec2 p){ return ${wa(OSI)}; } vec2 mizu9(vec2 p){ return ${wa(MIZU)}; }`;
