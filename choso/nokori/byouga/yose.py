# ① 絵の読む段の片寄せ：描く大きさ÷出す大きさ。描く大きさが変わるたび（setScale）に一緒に変わる。python3 yose.py <js>
import sys
d=sys.argv[1]
def ed(f,L):
    p=f'{d}/{f}';s=open(p).read()
    for a,b,n in L:
        assert s.count(a)==n,(f,a[:80],s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('engine.js',[
 ("export const G = { ","export const G = { uKa: { value: 1 }, ",1),
 ("uniform vec2 uWet;","uniform vec2 uWet; uniform float uKa; /* √（描く大きさ÷出す大きさ）。そのままの比まで寄せると、歩く時のちらつきが 15〜29% 増えたので半分に。小さく描いて拡げる分だけ、絵の細かい段を読む（FSR1 の作り手 AMD も、拡げる前の絵には負の片寄せを求める） */",1),
 ("THREE.ShaderChunk.fog_vertex =","// 人や敵の絵も、拡げる分だけ細かい段を読む\nfor (const [k, a] of [['map_fragment', 'texture2D( map, vMapUv )'], ['normal_fragment_maps', 'texture2D( normalMap, vNormalMapUv )']]) { const c = THREE.ShaderChunk[k]; if (!c.includes(a)) throw Error('three.js の絵の読み方が変わった：' + k); THREE.ShaderChunk[k] = `#ifndef KA\\n#if defined(USE_FOG) && defined(STANDARD)\\n#define KA log2(uKa)\\n#else\\n#define KA 0.\\n#endif\\n#endif\\n` + c.replaceAll(a, a.replace(' )', ', KA )')); }\nTHREE.ShaderChunk.fog_vertex =",1),
 ("this.scale = s; const W = Math.round(this.w * this.dpr * s), H = Math.round(this.h * this.dpr * s);","this.scale = s; const W = Math.round(this.w * this.dpr * s), H = Math.round(this.h * this.dpr * s); G.uKa.value = Math.sqrt(Math.min(1, Math.max(.3, W / this.oW)));",1),
 ("vec3 pX=dFdx(-vViewPosition)*mat3(viewMatrix), pY=dFdy(-vViewPosition)*mat3(viewMatrix); vec2 uX=dFdx(vU), uY=dFdy(vU); vec3 oX=dFdx(vOP), oY=dFdy(vOP);","vec3 pX=uKa*dFdx(-vViewPosition)*mat3(viewMatrix), pY=uKa*dFdy(-vViewPosition)*mat3(viewMatrix); vec2 uX=uKa*dFdx(vU), uY=uKa*dFdy(vU); vec3 oX=uKa*dFdx(vOP), oY=uKa*dFdy(vOP);",1)])
ed('terrain.js',[("vec3 dX=dFdx(-vViewPosition)*mat3(viewMatrix), dY=dFdy(-vViewPosition)*mat3(viewMatrix); /*","vec3 dX=uKa*dFdx(-vViewPosition)*mat3(viewMatrix), dY=uKa*dFdy(-vViewPosition)*mat3(viewMatrix); /*",1),
 # 縁ならしの幅（絵でなく画素の幅が要る所）は元のまま
 ("max(length(dX),length(dY))","max(length(dX),length(dY))/uKa",2),("max(length(dX.xz),length(dY.xz)), /*","max(length(dX.xz),length(dY.xz))/uKa, /*",1),("        float near=1.-smoothstep(7.,13.,dist), hh=crH,","        dX/=uKa; dY/=uKa; /* ここから先の dX・dY は、凹凸を起こす画素の幅として使う */ float near=1.-smoothstep(7.,13.,dist), hh=crH,",1),
 ("(1.+max(length(dX.xz),length(dY.xz))*18.)","(1.+max(length(dX.xz),length(dY.xz))/uKa*18.)",1)])
p=f'{d}/engine.js';s=open(p).read();a="cliffTone(vFogW,wN,max(length(pX),length(pY)),o)";assert s.count(a)==1;open(p,'w').write(s.replace(a,"cliffTone(vFogW,wN,max(length(pX),length(pY))/uKa,o)"))
