// 地面の材の混ぜ方（docs/94 §48）。terrain.js の地面の式だけが使う。焼き置き（jimen_yaki.js）では一度しか計算しないので、ここは重くてもよい
//   差し替える時は、この三つの関数の中身だけを替える。名と引数は変えない。急な面の重ねと ?jimen=0 も同じ式を通るので、画は揃う
//   中で使える物：vn(vec2)（むら 0〜1）・h21・tC・tN・tR（材の絵。引く時は textureGrad か textureLod。textureGrad の傾きは gDX・gDY）
//   値はどれも、0＝下の材だけ、1＝上の材だけ
export const MAZE = /* glsl */`
// 低地の二つ目の材。w：混ぜたい割合、c：下の材の色（平均の色を掛けた後）
float mzShita(float w,vec3 c){ return smoothstep(.2,.8,w*1.5-.25+(.30-dot(c,vec3(.33)))*2.2*(1.-abs(w*2.-1.))); }
// 覆い（草・苔・雪）。w：混ぜたい割合、c：下の材の色、cc：覆いの色
float mzOoi(float w,vec3 c,vec3 cc){ return smoothstep(.3,.7,w+dot(cc,vec3(.6))*.9-.2); }
// 道の石。w：混ぜたい割合、h：石の明るさ÷その絵の平均（頭が高く、目地が低い）、me：二枚の継ぎ目（0〜1）、km：継ぎ目の効き、n：むら 0〜1
float mzIshi(float w,float h,float me,float km,float n){ return smoothstep(.36,.60,w*1.02+(h-1.)*.24*(1.-w*.6)-me*km*(1.35-w)+(n-.5)*.22*(1.-w)); }
`;
