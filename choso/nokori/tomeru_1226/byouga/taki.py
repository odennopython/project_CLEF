# 滝：濃淡の無い帯を、落ちる水の筋・ほつれた縁・下の飛沫と霧・まわりの岩の濡れに。python3 taki.py <js>
import sys,pathlib
D=pathlib.Path(sys.argv[1])
def ed(f,L):
    p=D/f; s=p.read_text()
    for a,b in L:
        if s.count(a)!=1: sys.exit(f'{f} {s.count(a)} 個 {a[:90]}')
        s=s.replace(a,b)
    p.write_text(s)
s=(D/'life.js').read_text(); i=s.index("float n1=vn(vec2(x*3.2+vk.y*7.,q*1.5))"); j=s.index("c+=atmos(reflect(-V,normalize(F+vec3(n1-.5",i); old=s[i:j]
new="""// 水は細い糸の束になって落ちる。糸は横に細かく縦に長い。塊（房）が上から次々に下りてきて、下ほど千切れる
          float px=fwidth(x), br=smoothstep(.06,.85,vu.y), wp=(vn(vec2(x*1.3+vk.y,q*.7))-.5)*.35*(.3+T), n1=vn(vec2((x+wp)*7.5+vk.y*7.,q*.55)), n2=vn(vec2((x+wp)*2.3+vk.y*3.,q*2.7)), n3=vn(vec2((x+wp)*27.+vk.y,q*1.05)), n4=vn(vec2((x+wp)*13.,q*5.5+n2*2.)), n=n1*.40+n2*.30+mix(.5,n3,1.-smoothstep(.02,.08,px))*.18+mix(.5,n4,1.-smoothstep(.03,.12,px))*.12;
          float e=1.-smoothstep(.42,.98,abs(vu.x)+(vn(vec2(vu.x*2.6+vk.y*5.,q*1.9))-.5)*.95*(.18+T)+(n1-.5)*.35), th=mix(.33,.50,br); a=e*max(smoothstep(th,th+.17,n),.30*(1.-br)); a*=smoothstep(0.,.02,vu.y+.012)*(1.-.35*smoothstep(.9,1.,vu.y)); float wh=mix(.16,1.,smoothstep(.02,.30,vu.y))*smoothstep(th-.06,th+.30,n); c=mix(vec3(.050,.085,.095),vec3(.80,.84,.86),clamp(wh,0.,1.))*E; """
s=s.replace(old,new); (D/'life.js').write_text(s)
ed('life.js',[
 # 飛沫と霧を厚く、少し大きく
 ("*smoothstep(0.,.12,vu.y)*pow(1.-vu.y,1.3)*.42;","*smoothstep(0.,.12,vu.y)*pow(1.-vu.y,1.2)*.62;"),
 ("for (let i = 0; i < 16; i++) { const g = h1(i * 7.3 + s.x)","for (let i = 0; i < 26; i++) { const g = h1(i * 7.3 + s.x)"),
 ("w * (.55 + .6 * e) + h * .035, 1,","w * (.55 + .75 * e) + h * .05, 1,"),
 ("const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('u',","/* 岩の濡れ（terrain.js の uTk）：落ち口の x・z、幅、向き／上と下の高さ */ this.TK = L.map(s => { const d = s.d, h = d.h ?? 10, top = d.top ?? s.g + (d.y ?? 0); return [s.x, s.z, d.w ?? 2, d.a ?? 0, top, top - h]; });\n    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('u',")])
s=(D/'life.js').read_text(); k="  tick(p, dt, t) {"; 
if s.count(k)!=1: sys.exit('life の tick が %d 個'%s.count(k))
s=s.replace(k,k+" if (this.TK?.length && (this.tkN = (this.tkN ?? 0) + 1) % 20 === 1) { const c = this.W.R.cam.position, Q = this.TK.map(q => [Math.hypot(q[0] - c.x, q[1] - c.z), q]).sort((a, b) => a[0] - b[0]); for (let i = 0; i < 4; i++) { const q = Q[i]?.[1]; if (!q || Q[i][0] > 120) G.uTk.value[i].set(0, 0, 0, 0); else { G.uTk.value[i].set(q[0], q[1], q[2], q[3]); G.uTy.value[i].set(q[4], q[5]); } } }"); (D/'life.js').write_text(s)
ed('engine.js',[("uGa: { value: new THREE.Vector4() },","uGa: { value: new THREE.Vector4() }, uTk: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uTy: { value: [0, 1, 2, 3].map(() => new THREE.Vector2()) }, /* 近い滝：岩の濡れ */"),
 ("uniform vec2 uWet;","uniform vec2 uWet; uniform vec4 uTk[4]; uniform vec2 uTy[4];\n// 滝の脇の岩の濡れ：0〜1。幅の2倍ほどまで、縁は不揃いに、下ほど広く\nfloat takiNure(vec3 w){ float o=0.; for(int i=0;i<4;i++){ vec4 q=uTk[i]; if(q.z<=0.||w.y>uTy[i].x+.4||w.y<uTy[i].y-1.6) continue; vec2 e=w.xz-q.xy, f=vec2(sin(q.w),cos(q.w)); float z=dot(e,f), x=abs(dot(e,vec2(f.y,-f.x))), d=clamp((uTy[i].x-w.y)/max(uTy[i].x-uTy[i].y,.1),0.,1.); if(z<-3.||z>4.5) continue; float b=q.z*(.75+1.1*d)+(vn(vec2(w.y*.7,x*1.9))-.5)*q.z*1.3+(vn(vec2(w.y*3.1,x*6.))-.5)*q.z*.4; o=max(o,(1.-smoothstep(b*.55,b,x))*(1.-smoothstep(2.6,4.5,z))); } return o; }")])
ed('terrain.js',[("wet=max(wet,pud*.96);","wet=max(max(wet,pud*.96),takiNure(vW)*.92);")])
print('できた 滝')
