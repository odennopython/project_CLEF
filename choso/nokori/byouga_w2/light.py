def ed(p,L):
    s=open(p).read()
    for a,b,*n in L:
        n=n[0] if n else 1
        assert s.count(a)==n,(p,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
import re
# ---- 灯：向きのある灯は、置き場所の 5cm 後ろの面で切る
ed('stage/engine.js',[
("uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },","uLC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uLA: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) },"),
("uniform vec3 uLC[4];","uniform vec3 uLC[4]; uniform vec4 uLA[4];"),
("float f=max(0.,1.-q/(r*r));","float f=max(0.,1.-q/(r*r))*smoothstep(-.06,.07,uLA[i].w-dot(uLA[i].xyz,d));"),
])
ed('stage/world.js',[
("c: new V3(l[3], l[4], l[5]), r: l[6] }))","c: new V3(l[3], l[4], l[5]), r: l[6], a: l[7] }))"),
("P.set(l.p.x, l.p.y, l.p.z, l.r * 1.6);","P.set(l.p.x, l.p.y, l.p.z, l.r * 1.6); l.a === undefined || l.a === null ? G.uLA.value[i].set(0, 0, 0, 1) : G.uLA.value[i].set(Math.sin(l.a), 0, Math.cos(l.a), .05);"),
# ---- 屋内：床の四角を、細かい地面の種類の番号の上の桁へ書き込む（64＝土間、128＝何も出さない）
("    this._ponds(D); this.t = new Terrain","    this._inside(D); this._ponds(D); this.t = new Terrain"),
("  _ponds(D) {","""  // 拠点の inside:[{x,z,w,d,a,k,calm}]（w・d は床の全幅）。中では、草・落とし物・根もとの土を出さない。k:'dirt' は砂粒だけ。calm は静かな濁った水
  _inside(D) {
    const F = D.F, L = this.rooms_ = [], C = this.calms = []; for (const s of this.idx.sites) for (const q of s.inside ?? []) { const a = q.a ?? 0, o = { x: s.x + q.x, z: s.z + q.z, w: q.w / 2, l: q.d / 2, c: Math.cos(a), s: Math.sin(a), k: q.k === 'dirt' ? 64 : 128 }; L.push(o); if (q.calm) C.push(o); if (!F.n) continue; const R = Math.hypot(o.w, o.l) + .5; for (let j = Math.floor((o.z - R) * 2); j <= (o.z + R) * 2; j++) for (let i = Math.floor((o.x - R) * 2); i <= (o.x + R) * 2; i++) { const x = i / 2, z = j / 2, X = x - o.x, Z = z - o.z; if (Math.abs(X * o.c - Z * o.s) > o.w + .2 || Math.abs(X * o.s + Z * o.c) > o.l + .2) continue; for (const [ex, ez] of [[0, 0], [-.01, 0], [0, -.01], [-.01, -.01]]) { const u = x + ex + 2560, v = z + ez + 2560, tx = Math.floor(u / 32), tz = Math.floor(v / 32), t = F.I[tz * 160 + tx]; if (!t) continue; const k = ((((t - 1) / 31 | 0) * 65 + Math.round((v - tz * 32) * 2)) * F.w + (t - 1) % 31 * 65 + Math.round((u - tx * 32) * 2)) * 2; F.M[k] = F.M[k] & 63 | o.k; } } }
  }
  inside(x, z) { let k = 0; for (const o of this.rooms_) { const X = x - o.x, Z = z - o.z; if (Math.abs(X * o.c - Z * o.s) < o.w && Math.abs(X * o.s + Z * o.c) < o.l) k = Math.max(k, o.k); } return k; }
  _ponds(D) {"""),
("c = this.t.code(X, Z); if (c && c !== 6) continue;","c = this.t.code(X, Z, 255); if (c && c !== 6) continue;"),
# ---- 水
("`varying vec3 w; varying vec3 vFogW; ${HAT} uniform sampler2D pF; uniform highp sampler2DArray rR; uniform float t,arena,basin; uniform vec3 fogColor; uniform float fogDensity; uniform vec4 uLow,uAir; ${ATMOS} ${FOG}\n","`#define USE_FOG\\n#define STANDARD\\nvarying vec3 w; ${HAT} uniform sampler2D pF; uniform highp sampler2DArray rR; uniform float t,arena,basin; uniform vec4 uCa[2]; uniform vec2 uCb[2];\n${THREE.ShaderChunk.fog_pars_fragment}\n"),
("n=normalize(vec3((a-b)/e*am,1.,(a-c)/e*am)); }\n","""n=normalize(vec3((a-b)/e*am,1.,(a-c)/e*am)); }
        float cm=0.; vec2 cl=vec2(0.); for(int i=0;i<2;i++){ vec4 q=uCa[i]; if(q.z<=0.) continue; vec2 o=w.xz-q.xy, l=vec2(o.x*uCb[i].x-o.y*uCb[i].y,o.x*uCb[i].y+o.y*uCb[i].x), k=smoothstep(q.zw+.15,q.zw-.5,abs(l)); if(k.x*k.y>cm){ cm=k.x*k.y; cl=l; } } if(cm>0.){ float rp=vn(w.xz*3.3+t*.42)-vn(w.xz*3.1-t*.37+5.), rq=vn(w.zx*3.2+t*.39+11.)-vn(w.zx*2.9-t*.41+3.); n=normalize(mix(n,vec3(n.x*.2+rp*.035,1.,n.z*.2+rq*.035),cm)); }
"""),
("        gl_FragColor=vec4(applyFog(col,w),al); }` }); return m; };","""        if(cm>0.){ // 船の腹の中：板の天井を映し、隙間の空だけが光る。隙間から落ちた日は、濁った水の中で揺れる
          vec2 h=cl+vec2(r.x*1.,r.z)/max(r.y,.22)*3.; float bm=smoothstep(.30,.42,abs(fract(cl.y*.62+r.z)-.5)), gp=smoothstep(.70,.80,vn(vec2(h.x*1.9+3.,h.y*.55))*.62+vn(h*vec2(3.7,.9)+7.)*.38); vec3 roof=mix(vec3(.020,.017,.013)*(.6+.7*bm),atmos(vec3(0.,.8,.6))*.85,gp*.8);
          float sv=sunVis(w+vec3(n.x,0.,n.z)*3.,vec3(0.,1.,0.)), ca=1.-abs(vn(w.xz*2.6+vec2(t*.33,-t*.12))-vn(w.xz*2.3-vec2(t*.29,t*.2)+9.))*2.2; ca=pow(max(ca,0.),7.); vec3 mu=mix(vec3(.016,.022,.013),vec3(.030,.036,.020),vn(w.xz*.7+t*.02))+vec3(.52,.40,.21)*sv*(.10+.55*ca)*exp(-max(dep,0.)*.5);
          col=mix(col,mix(mu,roof,fr)+vec3(9.,5.8,3.3)*pow(gl,260.)*.24*sv,cm); al=mix(al,clamp((1.-exp(-dep*2.6))*.94+fr*.5,0.,1.)*smoothstep(0.,.05,dep),cm); }
        gl_FragColor=vec4(applyFog(col,w),al); }` }); return m; };"""),
("uniforms: { ...U, ...u }, vertexShader: `varying vec3 w; varying vec3 vFogW;","uniforms: { ...U, uCa: this.uCa, uCb: this.uCb, ...u }, vertexShader: `varying vec3 w; varying vec3 vFogW;"),
("    const U = this.wu = {","    this.uCa = { value: [0, 1].map(() => new THREE.Vector4()) }; this.uCb = { value: [0, 1].map(() => new THREE.Vector2()) };\n    const U = this.wu = {"),
("    if (this.lamps.length) { this.lampH","    if (this.calms.length && (this.ct = (this.ct ?? 0) + 1) % 20 === 1) { const L = [...this.calms].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); for (let i = 0; i < 2; i++) { const o = L[i]; if (o && Math.hypot(o.x - p.x, o.z - p.z) < 160) { this.uCa.value[i].set(o.x, o.z, o.w, o.l); this.uCb.value[i].set(o.c, o.s); } else this.uCa.value[i].z = 0; } }\n    if (this.lamps.length) { this.lampH"),
])
ed('stage/terrain.js',[
("  code(x, z) { const F = this.F;","  code(x, z, m = 63) { const F = this.F;"),
("cd=int(texelFetch(gF,ivec3(t+ivec2(q+.5),1),0).r*255.+.5);","cd=int(mod(texelFetch(gF,ivec3(t+ivec2(q+.5),1),0).r*255.+.5,64.));"),
("int(texelFetch(gF,ivec3(t2+ivec2(q2+.5),1),0).r*255.+.5)==1","int(mod(texelFetch(gF,ivec3(t2+ivec2(q2+.5),1),0).r*255.+.5,64.))==1"),
("texture2D(gT,((p+2560.)*.5+.5)/2561.); }\n","texture2D(gT,((p+2560.)*.5+.5)/2561.); }\nfloat roomAt(vec2 p){ vec2 q; ivec2 t=fAt(p,q); return t.x<0?0.:floor((texelFetch(gF,ivec3(t+ivec2(q+.5),1),0).r*255.+.5)/64.); }   // 屋内：0 外 1 土間 2以上 床\n"),
])
s=open('stage/terrain.js').read(); s,n=re.subn(r"return F\.M\[(\(\(\(\(\(t - 1\).*?\) \* 2)\]; \}",r"return F.M[\1] & m; }",s); assert n==1,n; open('stage/terrain.js','w').write(s)
s=open('stage/litter.js').read()
a="{ vec3 vd=normalize(vec3(c.x,y,c.y)-cameraPosition); p*="; assert s.count(a)==1
s=s.replace(a,"{ float rm=roomAt(c); if(rm>1.5) p=0.; else if(rm>.5){ p*=${kind === 'pebble' ? '.6' : '0.'}; sz*=.35; } }\n          "+a); open('stage/litter.js','w').write(s)
s=open('stage/world.js').read()
a="float hh=gp.z, dn=smoothstep(gp.x,gp.x+1.,hy+pat*1.6-.8)*"
if a in s: s=s.replace(a,"float hh=gp.z, dn=(roomAt(c)>.5?0.:1.)*smoothstep(gp.x,gp.x+1.,hy+pat*1.6-.8)*")
open('stage/world.js','w').write(s)
ed('stage/props.js',[("if (!W.hid(b.tide)) for (let i = b.a; i < b.end; i++) { const m = T.mat.slice(i * 16, i * 16 + 16), x = m[12] + c.t.x, z = m[14] + c.t.z, cd = W.t.code(x, z),","if (!W.hid(b.tide)) for (let i = b.a; i < b.end; i++) { const m = T.mat.slice(i * 16, i * 16 + 16), x = m[12] + c.t.x, z = m[14] + c.t.z, cd = W.t.code(x, z); if (W.inside(x, z)) continue; const"),])
ed('/home/user/project_CLEF/choso/tools/pack_world.py',[("*L.get('c',WARM),L.get('r',9))])","*L.get('c',WARM),L.get('r',9),*([L['a']] if L.get('a') is not None else []))])")])
