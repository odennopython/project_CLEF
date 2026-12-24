"""仕掛けの湯気・煙・砂が、床で横一線に切れるのを直す：python3 yuge.py <js フォルダ>（mech/base.js だけ）
板の下の縁が地面に刺さり、そこで真っ直ぐ切れて「四角い明るい床」に見えていた。地面から 0〜45cm の所を薄くする。火の粉・光の粒（hard）は小さいので変えない"""
import sys,os,shutil
p=sys.argv[1].rstrip('/')+'/mech/base.js'; s=open(p).read()
for a,b in [
("import { THREE, ATMOS, FOG, G, triMat, layerNeed } from '../engine.js';","import { THREE, ATMOS, FOG, G, triMat, layerNeed } from '../engine.js';\nimport { HAT } from '../terrain.js';"),
("uniform float maru; varying vec2 v; varying float a,sd,lf; varying vec3 w;\n void main(){","uniform float maru,oy; varying vec2 v; varying float a,sd,lf,hg; varying vec3 w; ${HAT}\n void main(){"),
("STRETCH m.xy+=c*s; a*=smoothstep(.4,2.2,-m.z);","STRETCH m.xy+=c*s; { float g=hAt(w.xz), f=modelMatrix[3].y-oy; /* 組んだ床の上なら、その床 */ if(f>g&&w.y>f-.4) g=f; hg=(w.y+c.x*s*viewMatrix[1][0]+c.y*s*viewMatrix[1][1]-g)/clamp(s*.8,.12,.45); } a*=smoothstep(.4,2.2,-m.z);"),
("const PF = `varying vec2 v; varying float a,sd,lf;","const PF = `varying vec2 v; varying float a,sd,lf,hg;"),
("smoothstep(0.,.35,r),hard);","smoothstep(0.,.35,r),hard)*mix(smoothstep(0.,1.,hg),1.,step(.4,hard));"),
("hard: { value: K.hard ?? 0 },","hard: { value: K.hard ?? 0 }, oy: { value: o.y ?? 0 }, ...W.t.hU,"),
]:
    if s.count(a)!=1: raise SystemExit(f'当たらない {s.count(a)}か所：{a[:100]}')
    s=s.replace(a,b)
open(p+'.t','w').write(s); shutil.copymode(p,p+'.t'); os.replace(p+'.t',p); print('当てた')
