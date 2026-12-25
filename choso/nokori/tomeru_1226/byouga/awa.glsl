float lace(vec2 p){ vec2 g=floor(p), f=p-g; float a=9., b=9.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(float(i),float(j)), q=mod(g+o,256.), r=o+.1+.8*vec2(h21(q+3.),h21(q+57.))-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else b=min(b,d); } return sqrt(b)-sqrt(a); }
float awa(vec2 p,float ed,float px,float t){
  float n1=vn(p*.7+t*.03+17.), n2=vn(p*1.9-t*.05+3.); mat2 m=mat2(.8,.6,-.6,.8); vec2 q=p+(vec2(vn(p*3.1+t*.06),vn(p*3.1+31.-t*.05))-.5)*.20;
  float f1=vn(q*4.7), f2=vn(m*q*11.3+7.), f3=vn(q*27.+3.), f4=vn(m*q*63.+11.), k3=1.-smoothstep(.012,.035,px), k4=1.-smoothstep(.005,.015,px), f=f1*.34+f2*.30+mix(.5,f3,k3)*.22+mix(.5,f4,k4)*.14;
  float wd=.10+1.5*n1*n1*(.4+n2), x=clamp(ed/wd,0.,1.), th=mix(.40,.80,pow(x,.55))+.13*(.5-n2), s=.035+px*2.;
  float a=smoothstep(th-s,th+s*1.6,f), r=1.-abs(f1*2.-1.), rg=smoothstep(.86,.97,r-.10*f3)*(1.-smoothstep(.1,.95,x))*smoothstep(.35,.62,n2*.5+f2*.5)*.55;
  float fr=smoothstep(-.006,.004+px,ed)*(1.-smoothstep(.004,.014+.05*f2*f1+px,ed))*smoothstep(.30,.62,f2*.6+f3*.4);
  float fo=max(max(a*(.52+.48*smoothstep(th,th+.20,f)),rg),fr*.8)*smoothstep(-.008,.006,ed)*(1.-smoothstep(.80,1.,x));
  float gr=1.-smoothstep(.0012,.0035,px); if(gr>0.){ float b=lace(m*p*115.+vn(p*40.)); fo*=mix(1.,.74+.36*(1.-smoothstep(.0,.40,b)),gr); } return clamp(fo,0.,1.); }
