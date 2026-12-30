// 葦の壁を切る物の置き場（docs/81 §41）。葦（yabu.js）と床（terrain.js）が同じ表を読む
// 主の手の跡（docs/105 の 11 と 12 の間と、14 の葦原の手前）：葦の奥から道へ、五本の指が突き抜けた。道の上に手形が一つ：[x, z, 道から奥への向き x, z]
//  手形の大きさ 4.2m は、主の場の床の跡（大きな建物の部屋。ashi.bin の te、最大 4.2m）に合わせた。指の筋は奥ほど開く
export const TE = [[-1697, 1012, .24, -.971], [-2112, 1016, -.38, .925]];
// 道を横切る細い水路
export const MIZU = [[-1636, 1025, .26, .966, 1.7, 27], [-2072, 1036, .20, .98, 1.8, 27]];
// 刈り跡：[x, z, 半径]
export const KARI = [[-1338, 1192, 11], [-1655, 1034, 10], [-1925, 1010, 11]];
// 風で倒れた一角
export const TAO = [[-1300, 1177, 7], [-1866, 1014, 7], [-2030, 1046, 7.5]];
const mix = (a, b, t) => a + (b - a) * t;
export const suji = (L, x, z) => { for (const [a, b, u, v, w, l] of L) { const X = x - a, Z = z - b; if (Math.abs(X * u + Z * v) < l && Math.abs(Z * u - X * v) < w) return [u, v]; } return null; };
/** 指の筋：倒れた葦なら、倒れる向き（道の方）。筋の間は立ったまま */
export const yubi = (x, z) => { for (const [a, b, u, v] of TE) { const X = x - a, Z = z - b, d = X * u + Z * v, e = Z * u - X * v; if (d < 2 || d > 27) continue; const t = Math.min(1, d / 20), k = mix(.95, 2.35, t), w = mix(.42, .74, t), i = Math.round(e / k), l = [21, 26, 27, 25, 17][i + 2]; if (Math.abs(i) < 3 && Math.abs(e - i * k) < w && d < l) return [-u, -v]; } return null; };
const f = v => v.toFixed(3), wa = L => L.map(([x, z, u, v, w, l]) => `suji9(p,vec2(${f(x)},${f(z)}),vec2(${f(u)},${f(v)}),${f(w)},${f(l)})`).reduce((a, b) => `mx9(${a},${b})`);
/** 床の式：水路（x＝効き、y＝幅の中の位置）と、手形（掌の楕円と五本の指。0 の内側が窪み） */
export const OKIBA = `vec2 suji9(vec2 p,vec2 c,vec2 d,float w,float l){ vec2 e=p-c; float b=dot(e,vec2(-d.y,d.x))/w; return vec2((1.-smoothstep(.72,1.,abs(b)))*(1.-smoothstep(l-6.,l,abs(dot(e,d)))),b); } vec2 mx9(vec2 a,vec2 b){ return a.x>=b.x?a:b; } vec2 mizu9(vec2 p){ return ${wa(MIZU)}; }
float yb9(vec2 p,vec2 a,vec2 b,float r){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float te9(vec2 p,vec2 c,vec2 d){ vec2 e=p-c; if(dot(e,e)>16.) return 9.; e=vec2(dot(e,vec2(-d.y,d.x)),-dot(e,d)); float m=(length((e-vec2(0.,-.95))/vec2(1.12,1.0))-1.)*1.0; m=min(m,yb9(e,vec2(-.78,-.2),vec2(-1.05,1.25),.24)); m=min(m,yb9(e,vec2(-.28,0.),vec2(-.36,1.80),.26)); m=min(m,yb9(e,vec2(.26,0.),vec2(.34,1.86),.26)); m=min(m,yb9(e,vec2(.74,-.2),vec2(1.0,1.45),.24)); return min(m,yb9(e,vec2(-.8,-1.1),vec2(-1.85,-.15),.28)); }
float tegata(vec2 p){ return min(${TE.map(([x, z, u, v]) => `te9(p,vec2(${f(x)},${f(z)}),vec2(${f(u)},${f(v)}))`).join(',')}); }`;
