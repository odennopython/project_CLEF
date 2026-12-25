# 大聖堂の広間の水：映るのは空だけだった（だから一面が白く飛んだ）。まわりの柱9対・左右の壁・奥の壁と窓を、式で映す。python3 utsuri.py <js>
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'world.js'; s=p.read_text()
def r(a,b,n=1):
    global s
    if s.count(a)!=n: sys.exit(f'{s.count(a)} 個 {a[:90]}')
    s=s.replace(a,b)
r("      vec3 nami(vec2 p,float px){","""      // 広間の映り込み：柱は左右 8.6m に 7m ごと、壁は 14.6m に 6.05m ごと（窓が一つずつ）、奥の壁は 1821。o は水面から見た場所（x は真ん中から）、返り＝石で隠れる割合（1 で空が見えない）と石の明るさ
      vec2 hiroma9(vec3 o,vec3 r,float bl){ float ex=max(abs(r.x),.002), sx=r.x<0.?-1.:1., t1=(8.6-o.x*sx)/ex, t2=(14.3-o.x*sx)/ex, h=0., l=.6; r.y=max(r.y,.004);
        if(t2>0.){ float z=o.z+r.z*t2, y=r.y*t2, k=(1882.-z)/6.05, d=abs(fract(k+.5)-.5)*6.05, b=.12+bl*t2, wi=(1.-smoothstep(.62-b,.62+b,d+smoothstep(5.6,7.6,y)*.6))*smoothstep(1.2-b,1.2+b,y), top=mix(8.4,5.2,step(.72,h21(mod(vec2(floor(k+.5),sx*3.+9.),256.)))); h=(1.-smoothstep(top-b,top+b,y))*(1.-wi)*step(1819.,z)*step(z,1891.); l=.55+.45*vn(vec2(z*1.7,y*1.9)); }
        if(r.z<-.002){ float t=(1821.-o.z)/r.z, x=o.x+r.x*t, y=r.y*t, b=.12+bl*t, c=abs(x), d=c<3.?c:abs(c-(c<8.6?5.6:11.6)), hi=c<4.4?12.8:8.4, wi=(1.-smoothstep(.75-b,.75+b,d+smoothstep(hi*.62,hi*.85,y)*.8))*smoothstep(1.4-b,1.4+b,y); float g=(1.-smoothstep(hi-b,hi+b,y))*(1.-wi)*step(c,14.6); if(g>h){ h=g; l=.5+.4*vn(vec2(x*1.7,y*1.9)); } }
        if(t1>0.){ float z=o.z+r.z*t1, y=r.y*t1, d=abs(fract((1886.-z)/7.+.5)-.5)*7., b=.10+bl*t1, g=(1.-smoothstep(1.32-b,1.32+b,d-.35*smoothstep(1.,.2,y)))*(1.-smoothstep(13.,15.,y))*step(1826.,z)*step(z,1890.); if(g>.01){ l=mix(l,.7+.3*vn(vec2(z*3.,y*2.)),g); h=max(h,g); } }
        return vec2(h,l); }
      vec3 nami(vec2 p,float px){""")
r("uniform float t,arena,basin;","uniform float t,arena,basin,kabe;")
r("vec3 deep=mix(vec3(.034,.052,.050)","float ho=0.; if(kabe>.5){ /* 1＝軽い形（低い所は石、高い所は空、とだけ見る）、2＝柱と窓まで。間は混ぜる */ float f9=clamp(kabe-1.,0.,1.); vec2 q9=vec2((1.-smoothstep(.16,.50,r.y))*.88,.75); if(f9>.01) q9=mix(q9,hiroma9(vec3(w.x+1150.,0.,w.z),r,min(sqrt(va)*.8+.035,.25)),f9); ho=q9.x; sk=mix(sk*.80,vec3(.040,.046,.054)*q9.y,ho); } vec3 deep=mix(vec3(.034,.052,.050)")
r("*.35/(1.+80.*va))*cs;","*.35/(1.+80.*va))*cs*(1.-ho);")
r("arena: { value: 0 }, basin: { value: 0 },","arena: { value: 0 }, basin: { value: 0 }, kabe: { value: 0 },")
r("  setPool(a) {","  setPool(a) { this.pool.material.uniforms.kabe.value = Math.hypot(a.x + 1150, a.z - 1856) < 40 ? 2 : 0; /* 大聖堂の広間だけ、壁と柱を映す */")
r("    this.pool.position.y += (","    { const k = this.pool.material.uniforms.kabe, R = this.R; if (k.value) { /* 描く細かさが自動で下がっている間は、映り込みを軽い形へ1秒で移す。戻るのは、細かさが元に戻ってから */ this.kbL = R.scale < .9 || R.tier < 2 ? 1 : R.scale > .985 ? 0 : this.kbL; k.value = clamp(k.value + (this.kbL ? -dt : dt), 1, 2); } }\n    this.pool.position.y += (")
r("mk({ arena: { value: 1 } })); this.pool.renderOrder","mk({ arena: { value: 1 }, kabe: { value: 0 } })); this.pool.renderOrder")
p.write_text(s); print('できた 映り込み')
