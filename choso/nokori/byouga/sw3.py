# 訳を分けるための切り替え口（検査用の写しだけ）
import sys
d=sys.argv[1]
def ed(f,L):
    p=f'{d}/{f}';s=open(p).read()
    for a,b,n in L:
        assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
ed('engine.js',[("export const G = { ","export const G = { uSW: { value: 1 }, uGD: { value: 1 }, uRB: { value: 1 }, ",1),("uniform vec2 uWet;","uniform vec2 uWet; uniform float uSW,uGD,uRB;",1),
 ("float dw=(1.-smoothstep(4.,9.,dist))","float dw=uSW*(1.-smoothstep(4.,9.,dist))",1),
 ("vec3 pX=dFdx(-vViewPosition)*mat3(viewMatrix), pY=dFdy(-vViewPosition)*mat3(viewMatrix); vec2 uX=dFdx(vU), uY=dFdy(vU); vec3 oX=dFdx(vOP), oY=dFdy(vOP);","vec3 pX=uGD*dFdx(-vViewPosition)*mat3(viewMatrix), pY=uGD*dFdy(-vViewPosition)*mat3(viewMatrix); vec2 uX=uGD*dFdx(vU), uY=uGD*dFdy(vU); vec3 oX=uGD*dFdx(vOP), oY=uGD*dFdy(vOP);",1)])
s=open(f'{d}/engine.js').read()+open(__file__.replace('sw3.py','dbg.txt')).read();open(f'{d}/engine.js','w').write(s)
ed('terrain.js',[("float dw=(1.-smoothstep(3.5,8.,dist))","float dw=uSW*(1.-smoothstep(3.5,8.,dist))",1),
 ("vec3 dX=dFdx(-vViewPosition)*mat3(viewMatrix), dY=dFdy(-vViewPosition)*mat3(viewMatrix); /*","vec3 dX=uGD*dFdx(-vViewPosition)*mat3(viewMatrix), dY=uGD*dFdy(-vViewPosition)*mat3(viewMatrix); /*",1),
 ("float sl=smoothstep(.93,.80,wg.y)*","float sl=uRB*smoothstep(.93,.80,wg.y)*",1)])
