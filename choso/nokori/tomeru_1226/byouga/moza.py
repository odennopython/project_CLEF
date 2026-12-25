# 本物の細かさが届くまで、岩や地面が四角いモザイクに見えていた。半分の写しで出している質感は、2倍に延ばした段（一点を2×2に写した物）を読まず、写しそのものの段から、なめらかに拡げて読む。python3 moza.py <js> [T]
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
 ("uGa: { value: new THREE.Vector4() },","uHf: { value: new Uint32Array(2) }, /* 半分の写しで出している層の印（1層1ビット） */ uGa: { value: new THREE.Vector4() },"),
 ("uniform vec2 uWet;","uniform uvec2 uHf; uniform vec2 uWet;\n// 層 l が半分の写しなら、いちばん細かい段（写しを延ばしただけの物）を読まないよう、傾きを広げる\nbool hf9(float l){ int i=int(l+.5); return ((i<32?uHf.x>>uint(i):uHf.y>>uint(i-32))&1u)==1u; }\nvec2 kz9(vec2 a){ float q=length(a)*512.; return q<1.?(q<1e-4?vec2(1./512.,0.):a/q):a; }"),
 ("vec3 tu=vec3(vU,lay); kc=textureGrad(tC,tu,uX,uY)","vec3 tu=vec3(vU,lay); vec2 vX=uX,vY=uY; if(hf9(lay)){ vX=kz9(vX); vY=kz9(vY); } kc=textureGrad(tC,tu,vX,vY)"),("(tN,tu,uX,uY)","(tN,tu,vX,vY)"),("(tR,tu,uX,uY)","(tR,tu,vX,vY)"),
 ("zx=zx.yx; zy=zy.yx; }" if False else "yx=yx.yx; yy=yy.yx; }","yx=yx.yx; yy=yy.yx; } if(hf9(lay)){ xx=kz9(xx); xy=kz9(xy); yx=kz9(yx); yy=kz9(yy); zx=kz9(zx); zy=kz9(zy); }"),
 ("export function texLater() {\n","export function texLater() {\n  { const v = G.uHf.value; v[0] = v[1] = 0; for (const k of LS.half) { const l = LS.used.get(k)?.l; if (l >= 0) v[l >> 5] |= 1 << (l & 31); } }\n"),
])
ed('terrain.js',[("void lay(vec2 uv,float s,float l,float cut,","bool hf9(float l); vec2 kz9(vec2 a); void lay(vec2 uv,float s,float l,float cut,"),("vec2 dx=gX*s,dy=gY*s;","vec2 dx=gX*s,dy=gY*s; if(hf9(l)){ dx=kz9(dx); dy=kz9(dy); }")])
if len(sys.argv)>2: # 試し：本物へ替えない。印を切り替えられる
    ed('engine.js',[("v[0] = v[1] = 0;","v[0] = v[1] = 0; if (globalThis.__mae) return;"),("function whole(k, pri) {","function whole(k, pri) { if (globalThis.__tome) return;")])
print('できた モザイク')
