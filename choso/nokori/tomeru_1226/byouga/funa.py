# 船の中の板と肋骨の水ぎわに付いた白い帯（束15 の migiwa.py の欠陥）を外す。python3 funa.py <js>
#  ①船の中の静かな水（uCa の箱と、その縁 90cm まで）では、泡も濡れの帯も出さない  ②泡は半分ほどの長さで途切れ、高さは 5cm まで、薄く  ③日の当たらない所では、さらに薄く
import sys,pathlib
D=pathlib.Path(sys.argv[1])
def ed(f,L):
    p=D/f; s=p.read_text()
    for a,b,*n in L:
        n=n[0] if n else 1
        if s.count(a)!=n: sys.exit(f'{f} {s.count(a)} 個 {a[:90]}')
        s=s.replace(a,b)
    p.write_text(s)
ed('engine.js',[
 ("uNg: { value: 1 },","uNg: { value: 1 }, uSn: { value: [0, 1].map(() => new THREE.Vector4()) }, uSc: { value: [0, 1].map(() => new THREE.Vector2()) }, /* 船の中の静かな水の箱（world.js の uCa・uCb と同じ値） */"),
 ("uniform float uNg;","uniform float uNg; uniform vec4 uSn[2]; uniform vec2 uSc[2];"),
 ("vec2 migiwa(vec3 w,vec3 n,float wy,float px){ float h=w.y-wy; if(h>.8||h<-.3) return vec2(0.);","vec2 migiwa(vec3 w,vec3 n,float wy,float px){ float h=w.y-wy; if(h>.8||h<-.3) return vec2(0.); float so=1.; for(int i=0;i<2;i++){ vec4 q=uSn[i]; if(q.z<=0.) continue; vec2 o=w.xz-q.xy, l=abs(vec2(o.x*uSc[i].x-o.y*uSc[i].y,o.x*uSc[i].y+o.y*uSc[i].x)), k=smoothstep(q.zw+1.5,q.zw+.9,l); so*=1.-k.x*k.y; } if(so<=0.) return vec2(0.); /* 船の中の静かな水 */"),
 ("smoothstep(.006+.026*vn(vec2(u*3.7,q*.6+2.)),.020+px+.070*vn(vec2(u*1.9,q*.4)),d)","smoothstep(.004+.012*vn(vec2(u*3.7,q*.6+2.)),.014+px+.036*vn(vec2(u*1.9,q*.4)),d)"),
 ("*smoothstep(.34,.56,vn(vec2(u*1.7+3.,q*.5))*.5","*smoothstep(.48,.62,vn(vec2(u*1.7+3.,q*.5))*.5"),
 ("*sd*uNg/(1.+px*4.),","*sd*so*uNg/(1.+px*4.),"),
 (",d))*sd); }",",d))*sd*so); }"),
 ("vec2 mg=migiwa(vFogW,up3,wy,length(fwidth(vFogW))*.5);","vec2 mg=migiwa(vFogW,up3,wy,length(fwidth(vFogW))*.5); if(mg.x>.01) mg.x*=.22+.78*sunVis(vFogW,up3);"),
 ("vec2 mg=migiwa(vFogW,wN,wy,length(fwidth(vFogW))*.5);","vec2 mg=migiwa(vFogW,wN,wy,length(fwidth(vFogW))*.5); if(mg.x>.01) mg.x*=.22+.78*sunVis(vFogW,wN);"),
 ("vec3(.80,.80,.76),mg.x*.78)","vec3(.62,.62,.59),mg.x*.70)",2),
])
ed('world.js',[("G.uNg.value = this.nami9(c.x, c.z);","G.uNg.value = this.nami9(c.x, c.z); for (let i = 0; i < 2; i++) { G.uSn.value[i].copy(this.uCa.value[i]); G.uSc.value[i].copy(this.uCb.value[i]); }")])
print('できた 船の中の水ぎわ')
