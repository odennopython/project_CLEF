# 隅の陰の、規則的な薄い網目。(1) 散らしの並びが 4×4 で一巡りしないので、4×4 の均しで消えない → 一巡りする並びに。(2) 寝た床では、奥行きの違いで上下の画素が仲間から外れ、均しが横一列になる → 面の傾きを見込んで奥行きを比べる（奥行きの逆数は平らな面の上でまっすぐ変わる）。python3 ami.py <js> [T]
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'engine.js'; s=p.read_text(); T=len(sys.argv)>2
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'{s.count(a)} {a[:80]}')
    s=s.replace(a,b)
i0='float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), rad='
i1='ivec2 g4=ivec2(gl_FragCoord.xy)&3; float ig=(float(((g4.x+g4.y)&3)*4+g4.x)+.5)/16., rad='
r(i0,i1.replace('/16., rad=','/16.; if(!AM) ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float rad=') if T else i1)
r('float d=c.b*300.; vec2 s=vec2(0.); float w=0.;','float d=c.b*300.; vec2 s=vec2(0.); float w=0.; float i0=1./max(d,1e-3), iR=1./max(textureLod(a,v+vec2(px.x,0.),0.).b*300.,1e-3)-i0, iL=i0-1./max(textureLod(a,v-vec2(px.x,0.),0.).b*300.,1e-3), iT=1./max(textureLod(a,v+vec2(0.,px.y),0.).b*300.,1e-3)-i0, iB=i0-1./max(textureLod(a,v-vec2(0.,px.y),0.).b*300.,1e-3); vec2 gi=vec2(abs(iR)<abs(iL)?iR:iL,abs(iT)<abs(iB)?iT:iB);'+(' if(!AM) gi=vec2(0.);' if T else ''))
r('float k=exp(-abs(q.b*300.-d)*(6./(.15+d*.06)));','float k=exp(-abs(q.b*300.-1./max(i0+dot(gi,vec2(x,y)+.5),1e-3))*(6./(.15+d*.06)));')
if T:
    r('${head} ${BAD} uniform vec3 sv;','const bool AM=true;\\n${head} ${BAD} uniform vec3 sv;'); r('varying vec2 v; uniform sampler2D a; uniform vec2 px; ${BAD} void main(){ vec4 c=texture2D(a,v);','const bool AM=true;\\nvarying vec2 v; uniform sampler2D a; uniform vec2 px; ${BAD} void main(){ vec4 c=texture2D(a,v);')
p.write_text(s); print('できた 網')
