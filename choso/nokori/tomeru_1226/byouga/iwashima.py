# 岩の縞（11.5m ごとの層）の替わり目：まっすぐな横線で色と明るさが切れていた。色の替わり目を ±2.5m うねらせ、4m かけて移す。水と塩の筋・割れ目ごとの濃さは、層の端で消える。python3 iwashima.py <js>
import sys
p=sys.argv[1]+'/engine.js';s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b)
r("kb=smoothstep(0.,.10,t+(vn(vec2(w.x+w.z,w.y*2.)*.55)-.5)*.07), hh=mix(h21(vec2(k-1.,3.)),h21(vec2(k,3.)),kb),",
  "f2=f+(vn(vec2(w.x+w.z,w.y)*.085)-.5)*.44+(vn(vec2(w.x-w.z,w.y*1.4)*.31+7.)-.5)*.20+(vn(vec2(w.x+w.z,w.y*2.)*.95)-.5)*.10*(1.-smoothstep(.15,.6,px)), k2=floor(f2), kb=smoothstep(.0,.36,f2-k2), hh=mix(h21(vec2(k2-1.,3.)),h21(vec2(k2,3.)),kb), en=smoothstep(0.,.18,t)*smoothstep(1.,.80,t),")
r("mix(smoothstep(.62,.9,h21(vec2(k-1.,9.))),smoothstep(.62,.9,h21(vec2(k,9.))),kb)","mix(smoothstep(.62,.9,h21(vec2(k2-1.,9.))),smoothstep(.62,.9,h21(vec2(k2,9.))),kb)")
r("a*=(.86+.28*h21(vec2(mod(id,256.),k+40.)))*(1.-.62*j);","a*=mix(1.,.86+.28*h21(vec2(mod(id,256.),k+40.)),en)*(1.-.62*j);")
r("*(.30+.70*smoothstep(.15,.95,t)); a*=","*(.30+.70*smoothstep(.10,.60,t)*smoothstep(1.,.82,t)); a*=")
r("*(1.-bk)*(.4+.6*t);","*(1.-bk)*(.4+.6*smoothstep(0.,.6,t)*smoothstep(1.,.85,t));")
# 棚の下の暗い帯：層の端で一段に始まっていた。1m ほどうねらせ、1.2m かけて濃くなる形に
r("soft=1.-smoothstep(.10,.30,t), fine=","fine=")
r("  vec3 a=mix(vec3(.76,.74,.73),","  float t3=fract(f+(vn(vec2(w.x+w.z,w.y)*.16+3.)-.5)*.15+(vn(vec2(w.x-w.z,w.y)*.6)-.5)*.05), soft=smoothstep(0.,.11,t3)*(1.-smoothstep(.13,.36,t3));\n  vec3 a=mix(vec3(.76,.74,.73),")
r("k*7.+vn(w.xz*.07)*2.)),fine);","k*7.+vn(w.xz*.07)*2.)),fine*en);")
open(p,'w').write(s)
