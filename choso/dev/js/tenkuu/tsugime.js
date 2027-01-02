// 都の神々の予告の床（docs/119 §27）：線の輪や放射の筋をやめ、都の石畳の継ぎ目に、下から光が走る。中から外へ届いた時に来る
//  継ぎ目は世界の座標で割るので、印が動いても石は動かない。fb・h2 は foes.js の fxMat が前に付ける
//  石は大きさが揃わず、光は漏れる所と漏れない所が在る。揃えて全部を光らせると、煉瓦の模様に見えた
const TSUGI = `float tsugi(vec2 w){ vec2 p=w*.92+.34*(vec2(fb(w*.8),fb(w*.8+9.))-.5), i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)), o=vec2(h2(i+g),h2(i+g+17.)), e=(g+.5+.62*(o-.5)-f)*vec2(.86,1.14); float d=length(e); if(d<a){ b=a; a=d; } else if(d<b) b=d; } float q=max(.042,fwidth(w.x+w.y)*.8), m=smoothstep(.36,.66,fb(w*2.3+vec2(3.,7.))); return smoothstep(q*1.7,q*.15,b-a)*(.34+.66*m)*min(1.,.055/q); }
`;
export const tsugime = s => TSUGI + s;
/** 踏みつけの広さ。c 沈む石の色 */
export const FUMU = tsugime('void main(){ vec2 q=u*2.-1., w=wv.xz; float r=length(q); if(r>1.) discard; float n=fb(w*1.6), j=tsugi(w), f=smoothstep(k+.14,k-.20,r+.30*(n-.5)), e=1.-smoothstep(.88,1.,r+.10*(n-.5)), l=j*f*(.35+.75*k)*(.55+.9*fb(w*3.1+vec2(t*.9,0.))); gl_FragColor=vec4(vec3(.020,.016,.014)+c*.10*f*n+vec3(2.5,.78,.13)*l,clamp(max((.46+.26*f)*(.70+.6*n),l*1.5),0.,.96)*e*a); }');
/** 光の落ちる丸。白い石畳では足し算の光が見えないので、床を青く沈めて塗る */
export const MARU = tsugime('void main(){ vec2 q=u*2.-1., w=wv.xz; float r=length(q); if(r>1.) discard; float n=fb(w*1.6), j=tsugi(w), f=smoothstep(k+.14,k-.20,r+.30*(n-.5)), e=1.-smoothstep(.86,1.,r+.10*(n-.5)), l=j*(.12+.80*f); gl_FragColor=vec4(vec3(.018,.026,.034)+c*(1.15*l+.03*f*n),clamp(max((.40+.24*f)*(.70+.6*n),l*1.5),0.,.95)*e*a); }');
