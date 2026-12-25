# 丘と崖の、綱を垂らしたような黒い縦の線（岩の継ぎ目の式。間隔も太さもそろっていた）。python3 tsuna.py <js> [kesu|ware|T]
import sys,pathlib
D=pathlib.Path(sys.argv[1]); M=sys.argv[2] if len(sys.argv)>2 else 'kesu'; p=D/'engine.js'; s=p.read_text()
i=s.index("  float s=2.4+2.4*h21(vec2(k,21.))"); j=s.index("\n",i); old=s[i:j]
b=" a*=mix(1.,.86+.28*h21(vec2(mod(id,256.),k+40.)),en)*(1.-.62*j);"
if b not in old: sys.exit('式の形が変わった')
if s.count(old)!=1 or 'sign(e)*j' not in s: sys.exit('入れる所が無い')
WA="""{ /* 割れ目：間隔も向きもばらばらで、枝分かれして途切れる。切り立った岩だけ、近くだけ */ float sg=smoothstep(.52,.36,n.y)*(1.-smoothstep(.04,.13,px)); if(sg>.01){ vec2 q8=vec2(u+w.y*.22,w.y*.42); q8+=(vec2(vn(q8*.9+3.),vn(q8*.9+17.))-.5)*1.5+(vec2(vn(q8*3.7),vn(q8*3.7+9.))-.5)*.34; float n8=vn(q8*.40+k*7.)-.5, n9=vn(q8*vec2(.95,1.25)+k*3.+40.)-.5, l8=(1.-smoothstep(.003,.012+.018*vn(q8*2.3)+px*.35,abs(n8)))*smoothstep(.50,.66,vn(q8*.55+61.)), l9=(1.-smoothstep(.004,.016+px*.6,abs(n9)))*smoothstep(.56,.70,vn(q8*.8+23.)); j=max(l8,l9*.7)*sg; js=sign(n8)*j; } }"""
if M=='kesu': new="  float j=0.; a*=1.;"; ox="0."
elif M=='ware': new="  float j=0., js=0.; "+WA+" a*=1.-.60*j;"; ox="js"
else: new=old.replace("abs(e)))/(1.+px*5.)*(1.-soft*.7);"+b,"abs(e)))/(1.+px*5.)*(1.-soft*.7), js=sign(e)*j; if(uTs>.5){ j=js=0.; if(uTs>1.5) "+WA+" a*=1.-.60*j; } else"+b); ox="js"; assert new!=old
s=s.replace(old,new).replace("o=vec3(sign(e)*j,bk,sa);","o=vec3(%s,bk,sa);"%ox)
if M=='T': s=s.replace("export const G = { ","export const G = { uTs: { value: 0 }, ",1).replace("export const ATMOS = /* glsl */`","export const ATMOS = /* glsl */`uniform float uTs;",1)
p.write_text(s); print('できた 綱',M)
