# 広間の水に、戸口に立つ海を映す（束14 の hiroma9 に面を一つ足す）。戸の枠と敷居の石も。水が引く間は、引いた高さまで。python3 kado.py <js>
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'world.js'; s=p.read_text()
def r(a,b,n=1):
    global s
    if s.count(a)!=n: sys.exit(f'{s.count(a)} 個 {a[:90]}')
    s=s.replace(a,b)
r("      vec2 hiroma9(vec3 o,vec3 r,float bl){","      vec4 kd9; /* 戸口の海：色と、映る割合 */\n      vec2 hiroma9(vec3 o,vec3 r,float bl){ kd9=vec4(0.);")
r("        if(t1>0.){ float z=o.z+r.z*t1,","""        if(r.z>.002){ float t=(1889.28-o.z)/r.z, x=abs(o.x+r.x*t), v=o.y+r.y*t-105.2, b=.05+bl*t*.6; if(t>0.&&x<15.&&v<18.){ float ko=(1.-smoothstep(4.3-b,4.3+b,x))*smoothstep(-b,b,v), g=max((1.-smoothstep(7.-b,7.+b,x))*(1.-smoothstep(15.6,16.8,v)),1.-smoothstep(-b,b,v)); g*=1.-ko*(1.-smoothstep(12.2,12.8,v)); if(g>h){ h=g; l=.6+.4*vn(vec2(x*1.7,v*1.9)); }
          if(kado>.05){ float a=ko*(1.-smoothstep(kado-b,kado+b,v)), k=1.-clamp(v/11.35,0.,1.), sj=vn(vec2(x*.9*sign(o.x+r.x*t)+v*.32+t9*.05,t9*.09))*.6+vn(vec2(x*2.3+v*.8-t9*.07,3.+t9*.12))*.4; kd9=vec4(vec3(.40,.62,.54)*exp(-k*vec3(2.6,2.,2.))*(.10+.36*smoothstep(.28,.80,sj))+vec3(.0016,.0083,.0109),a); } } }
        if(t1>0.){ float z=o.z+r.z*t1,""")
r("l=mix(l,.7+.3*vn(vec2(z*3.,y*2.)),g); h=max(h,g); } }","l=mix(l,.7+.3*vn(vec2(z*3.,y*2.)),g); h=max(h,g); kd9.a*=1.-g; } }")
s=s.replace("t9*.05,t9*.09","t*.05,t*.09") if False else s
r("hiroma9(vec3(w.x+1150.,0.,w.z),r,","hiroma9(vec3(w.x+1150.,w.y,w.z),r,")
r("sk=mix(sk*.80,vec3(.040,.046,.054)*q9.y,ho);","sk=mix(sk*.80,vec3(.040,.046,.054)*q9.y,ho); if(f9>.01){ sk=mix(sk,kd9.rgb,kd9.a*f9*.92); ho=max(ho,kd9.a*f9); }")
r("uniform float t,arena,basin,kabe;","uniform float t,arena,basin,kabe,kado;")
r("kabe: { value: 0 },","kabe: { value: 0 }, kado: { value: 0 },")
r("kabe: { value: 0 } })); this.pool.renderOrder","kabe: { value: 0 }, kado: { value: 0 } })); this.pool.renderOrder")
r("    { const k = this.pool.material.uniforms.kabe, R = this.R; if (k.value) {","    { const k = this.pool.material.uniforms.kabe, R = this.R; if (k.value) { this.pool.material.uniforms.kado.value = this.fogGate?.visible ? this.fogGate.U.taka.value : 0;")
# 式の中の時計（この中では t が別の物の名なので）
s=s.replace("t9*.05","tk9*.05").replace("t9*.09","tk9*.09").replace("x*2.3+v*.8-t9*.07,3.+t9*.12","x*2.3+v*.8-tk9*.07,3.+tk9*.12"); s=s.replace("      vec4 kd9; /*","      float tk9; vec4 kd9; /*"); s=s.replace("if(f9>.01) q9=mix(q9,hiroma9(","tk9=t; if(f9>.01) q9=mix(q9,hiroma9(")
p.write_text(s); print('できた 戸の映り込み')
