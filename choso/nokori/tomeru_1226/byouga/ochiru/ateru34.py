# 化学の三つの決まり（kagaku.js・yaki.js。docs/54）
import sys,shutil,os; D=sys.argv[1]; H=os.path.dirname(os.path.abspath(__file__))
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b,*n in L: assert s.count(a)==(n[0] if n else 1),(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
for f in ('kagaku.js','yaki.js'): shutil.copy(H+'/'+f,D+'/'+f)
R('flora.js',[
("uniform float uPx; uniform vec4 uStep[8]; varying vec4 vCo;","uniform float uPx; uniform vec4 uStep[8]; uniform sampler2D uYk; varying vec4 vCo;"),
("  float H=iB.x*mix(.10,1.,gs)","  float yk=texelFetch(uYk,ivec2(mod(floor(o.xz/1.5),96.)),0).r; /* 焼けた草（yaki.js） */ float H=(1.-.84*yk)*iB.x*mix(.10,1.,gs)"),
("vCo=vec4(c,ao);","c=mix(c,vec3(.016,.013,.011),yk*.92); vCo=vec4(c,ao);"),
("uStep: { value: this.stp } };","uStep: { value: this.stp }, uYk };"),
])
s=open(D+'/flora.js',encoding='utf8').read(); i=s.index('\nexport const WINDDIR'); s=s[:i]+"\nimport { uYk } from './yaki.js';"+s[i:]; open(D+'/flora.js','w',encoding='utf8').write(s)
# 焼け跡の土。画素の段の絵は、もう上限近くまで使っているので、点の段で読んで渡す
R('terrain.js',[
("attribute vec4 pch; uniform vec3 cW; varying vec3 vDn;","attribute vec4 pch; uniform vec3 cW; uniform sampler2D uYk; varying float vYk; varying vec3 vDn;"),
("'vec3 transformed=terr(position);'","'vec3 transformed=terr(position); { vec2 yp=transformed.xz/1.5-.5, yf=fract(yp); ivec2 yi=ivec2(mod(floor(yp),96.)), yj=ivec2(mod(floor(yp)+1.,96.)); vYk=mix(mix(texelFetch(uYk,yi,0).r,texelFetch(uYk,ivec2(yj.x,yi.y),0).r,yf.x),mix(texelFetch(uYk,ivec2(yi.x,yj.y),0).r,texelFetch(uYk,yj,0).r,yf.x),yf.y); }'"),
("#include <common>\\nvarying vec3 vDn; varying vec3 vTB;\\n${FAT}","#include <common>\\nvarying float vYk; varying vec3 vDn; varying vec3 vTB;\\n${FAT}"),
("          diffuseColor.rgb=max(diffuseColor.rgb,vec3(0.)); }","          diffuseColor.rgb=max(diffuseColor.rgb,vec3(0.)); if(vYk>.02){ float yn=vn(vW.xz*1.7)*.5+vn(vW.xz*6.3)*.3+vn(vW.xz*23.)*.2, yq=smoothstep(.30,.62,vYk*1.15+(yn-.5)*.75); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.020,.017,.015),vec3(.13,.125,.12),smoothstep(.62,.80,yn)*.55),yq*.90); } /* 焼け跡：煤と、所々の灰 */ }"),
])
s=open(D+'/terrain.js',encoding='utf8').read(); a="Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\\nattribute vec4 pch;"; assert s.count(a)==1; s=s.replace(a,a.replace('Object.assign(s.uniforms, U)','Object.assign(s.uniforms, U, { uYk })')); i=s.index('import '); s=s[:i]+"import { uYk } from './yaki.js';\n"+s[i:]; open(D+'/terrain.js','w',encoding='utf8').write(s)
R('game.js',[
("  if (f.dead || kasuri(f)) return; if (EXT.arms)","  if (f.dead || kasuri(f)) return; KG?.ataru(f); if (EXT.arms)"),
("FX.step(dt); KZ.step(rd);","if (mode === 'play') KG?.tick(dt, T); FX.step(dt); KZ.step(rd);"),
("async function extend() { ctx.FX = FX;","let KG = null; // 化学（kagaku.js）\nasync function extend() { ctx.FX = FX;"),
("catch (e) { console.warn('武具庫なし', e.message); wield(P, 'player'); } } }","catch (e) { console.warn('武具庫なし', e.message); wield(P, 'player'); } } } if (EXT.arms) { const k = await get('./kagaku.js'); if (k) KG = new k.Kagaku(Object.create(ctx, Object.getOwnPropertyDescriptors({ A, FX, S, itami, hap }))); }"),
("window.__g = { get AT()","window.__g = { get KG() { return KG; }, get AT()"),
])
