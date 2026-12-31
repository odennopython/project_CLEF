// 地面の材の混ぜ方（docs/94 §48）。terrain.js の地面の式だけが使う。焼き置き（jimen_yaki.js）では一度しか計算しないので、ここは重くてもよい
//   差し替える時は、この三つの関数の中身だけを替える。名と引数は変えない。急な面の重ねと ?jimen=0 も同じ式を通るので、画は揃う
//   中で使える物：vn(vec2)（むら 0〜1）・h21・tC・tN・tR（材の絵。引く時は textureGrad か textureLod。textureGrad の傾きは gDX・gDY）
//   値はどれも、0＝下の材だけ、1＝上の材だけ
export const MAZE = /* glsl */`
// 低地の二つ目の材。w：混ぜたい割合、c：下の材の色（平均の色を掛けた後）
float mzShita(float w,vec3 c){ return smoothstep(.2,.8,w*1.5-.25+(.30-dot(c,vec3(.33)))*2.2*(1.-abs(w*2.-1.))); }
// 覆い（草・苔・雪）。w：混ぜたい割合、c：下の材の色、cc：覆いの色
float mzOoi(float w,vec3 c,vec3 cc){ return smoothstep(.3,.7,w+dot(cc,vec3(.6))*.9-.2); }
// 道の石：石の高さから土の深さを引き、残った頭だけを出す（docs/81 §68）。w：混ぜたい割合、H：石の高さ 0〜1（絵を均した明るさ）、p：場所 xz（m）、px：一画素（焼く時は一目）の幅 m
//  b：土のかぶり 0〜1、sv：石の頭が土の上へ出た高さ（負なら土の下）
float mzIshi(float w,float H,vec2 p,float px,out float b,out float sv){ b=1.-smoothstep(.08,.80,w+(vn(p*1.1+7.)-.5)*.62+(vn(p*.42+3.)-.5)*.46); sv=H-mix(.13,1.10,b)-(vn(p*4.3+9.)-.5)*.46*(.3+b); return smoothstep(-.02-px*.6,.04+px*1.5,sv)*smoothstep(.004,.03,w); }
// 急な面の肌。q：横から見た場所（横, 高さ。m）、px：一画素の幅 m。h：凹凸の高さ m、t：明るさの倍（1 が真ん中。割れと層の下は暗い）
void mzShamen(vec2 q,float px,out float h,out float t){ float a=vn(q*vec2(.55,.80)+3.)*.65+vn(q*vec2(1.3,1.7)+11.)*.35; /* うねり：1〜2m */
 float yb=q.y+(a-.5)*1.1+(vn(q*vec2(.35,.2))-.5)*.6, b0=vn(vec2(yb*2.6,5.)), bd=smoothstep(.34,.66,b0), b1=smoothstep(.34,.66,vn(vec2((yb+.07)*2.6,5.))); /* 層：40cm ほどの厚み。固い層が少し張り出し、すぐ下は陰る */
 float jx=q.x+(vn(vec2(q.y*3.1,floor(q.x*.35)*7.))-.5)*.22+(vn(vec2(q.y*9.,3.))-.5)*.07, e=abs(vn(vec2(jx*1.7,q.y*.16+9.))-.5), f1=1.-smoothstep(.02,.10,px), cr=(1.-smoothstep(.006+px*.6,.030+px*1.6,e))*smoothstep(.52,.70,vn(vec2(q.x*.8+31.,q.y*.9))); /* 割れ：縦に近い細い筋。所々で途切れる（曲がった筋は、虫の跡に見えた） */
 float l=vn(q*6.5+a*2.), g=vn(q*17.)*.6+vn(q*41.)*.4, f2=1.-smoothstep(.006,.03,px); /* 塊と粒 */
 h=a*.15+bd*.060-cr*.030*f1+(l-.5)*.048*f1+(g-.5)*.014*f2; t=mix(.74,1.18,a)*mix(1.,.68,cr*f1)*mix(1.,.70,clamp(b1-bd,0.,1.)*f1)*mix(.88,1.10,bd)*mix(1.,mix(.72,1.24,l),f1*.85)*mix(1.,mix(.76,1.22,g),f2*.85); }
`;
