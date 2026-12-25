float lace(vec2 p){ vec2 g=floor(p), f=p-g; float a=9., b=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(float(i),float(j)), q=mod(g+o,256.), r=o+.1+.8*vec2(h21(q+3.),h21(q+57.))-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else b=min(b,d); } return sqrt(b)-sqrt(a); }
// 丸いむら：升目の向きを変えた三つの重ね（一つだけだと、升の角が三角に尖って見える）
float mura(vec2 q){ return vn(q)*.40+vn(mat2(.77,.64,-.64,.77)*q*1.37+5.3)*.34+vn(mat2(.31,.95,-.95,.31)*q*1.83+9.1)*.26; }
float awa(vec2 p,float ed,float e2,float toki,float ph,float px,float t){
  vec2 w1=vec2(vn(p*1.7+t*.05),vn(p*1.7+31.-t*.04))-.5, q=p+w1*.34; float n1=vn(p*.6+t*.03+17.), n2=mura(p*1.6-t*.04), f1=mura(q*4.3+t*.03), f2=mura(q*12.), k2=1.-smoothstep(.02,.06,px), f=f1*.66+mix(.5,f2,k2)*.34;
  // 一段目：いま寄せている縁。丸く膨らみ、所々で細り、後ろへ薄れる
  float k3=1.-smoothstep(.006,.020,px), f3=mix(.5,vn(q*39.+w1*6.)*.6+vn(mat2(.6,.8,-.8,.6)*q*71.)*.4,k3), de=f2*.45+f3*.55; float wd=.05+.42*smoothstep(.30,.75,n2)*(.4+n1), x=ed/wd, a=smoothstep(-.10,.16,x)*(1.-smoothstep(.35,1.25,x+(f-.5)*1.5)); a*=smoothstep(.34,.52,f*.45+n2*.55)*(.20+.80*smoothstep(.33+.16*clamp(x,0.,1.2),.62+.12*clamp(x,0.,1.2),de*.72+f*.28+.10));
  float th=.47+.30*smoothstep(0.,1.,ed/(.5+2.2*n1)), b=smoothstep(th,th+.17,f+(de-.5)*.35)*smoothstep(.0,.10,ed)*(1.-smoothstep(.5,1.,ed/(.7+2.6*n1)))*.62;
  // 二段目：前の波がいちばん奥まで来た所に残った泡の粒。縁と同じに曲がり、toki（寄せてから次までの 0〜1）につれて、まばらになって乾いて消える（帯で塗ると、紐を置いたように見える）
  float e3=e2+(f1-.5)*.20+(f-.5)*.07, w2=.014+.10*f2*f2, s2=1.-min(abs(e3+(f3-.5)*.02)/(w2+px),1.4), g2=mix(.5,vn(q*95.),k3)*.55+f3*.45, ka=smoothstep(.0,.06,toki)*(1.-smoothstep(.12,.85,toki)), c=smoothstep(.50+.26*toki,.70+.26*toki,g2*.75+s2*.34+(n2-.5)*.7)*smoothstep(.22+.32*toki,.42+.32*toki,n2*.45+f2*.55)*step(-.38,s2)*ka*.66;
  // 三段目：沖から来る千切れ。波の背に乗って寄る
  float r=abs(fract(ph)-.5)*2., d=smoothstep(.52,.95,r)*smoothstep(.50,.62,f1*.34+f2*.30+n2*.36+(r-1.)*.10)*smoothstep(.5,1.4,ed)*(1.-smoothstep(3.0,6.0,ed))*.46;
  float fo=max(max(a*.84,b),max(c,d)); float gr=1.-smoothstep(.0012,.0045,px); if(gr>0.){ float l=lace(p*88.+w1*9.); fo*=mix(1.,.70+.42*(1.-smoothstep(.0,.42,l)),gr); } return clamp(fo,0.,1.); }
