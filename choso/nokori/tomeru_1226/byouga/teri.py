# 照りの頂を抑える：濡れた地面と、広間の水。照り返しの粒は残し、一番明るい所だけをなだらかに止める。python3 teri.py <js> [T=試し / 地k 地m 水k 水m]
import sys,pathlib
D=pathlib.Path(sys.argv[1]); A=sys.argv[2:]; T=A[:1]==['T']; K=['uTe.x','uTe.y','uTe.z','uTe.w'] if T else (A or ['.06','.30','.05','.18'])
def ed(f,L):
    p=D/f; s=p.read_text()
    for a,b in L:
        if s.count(a)!=1: sys.exit(f'{f} {s.count(a)} 個 {a[:80]}')
        s=s.replace(a,b)
    p.write_text(s)
Q=lambda v,k,m:f'{{ float l9=dot({v},vec3(.3,.6,.1)); if(l9>{k}) {v}*=({k}+({m}-{k})*(1.-exp(-(l9-{k})/({m}-{k}))))/l9; }}'
ed('terrain.js',[('reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(1.1));',Q('reflectedLight.directSpecular',K[0],K[1])+' /* 日の照り返しの頂を、白く飛ぶ手前でなだらかに止める */')])
ed('world.js',[('col+=(vec3(9.,5.8,3.3)*pow(gl,420./(1.+1680.*va))','vec3 s9=(vec3(9.,5.8,3.3)*pow(gl,420./(1.+1680.*va))'),('*.35/(1.+80.*va))*cs;','*.35/(1.+80.*va))*cs; if(arena>.5) '+Q('s9',K[2],K[3])+' col+=s9;')])
if T:
    ed('engine.js',[("uGa: { value: new THREE.Vector4() },","uGa: { value: new THREE.Vector4() }, uTe: { value: new THREE.Vector4(.06,.2,.1,.4) },"),("uniform vec4 uBl[8]; uniform vec2 uWet;","uniform vec4 uBl[8]; uniform vec2 uWet; uniform vec4 uTe;")])
    s=(D/'world.js').read_text(); i=s.index('const m = new THREE.ShaderMaterial({ transparent: true, fog: true, side: 2, depthWrite: false,'); a='uniforms: { ...U,'; j=s.index(a,i); s=s[:j]+'uniforms: { uTe: G.uTe, ...U,'+s[j+len(a):]; (D/'world.js').write_text(s)
print('できた 照り',K)
