"""tenbin.js へ、腕の先の鏡を足す。 python js_kagami.py <tenbin.js>"""
import sys
f=sys.argv[1];s=open(f,encoding='utf-8').read()
if 'kagami.js' not in s:
    for a,b in(("import { nori } from './nori.js';","import { nori } from './nori.js';\nimport { kagami } from './kagami.js';"),("const T0 = M.ph;","const KA = d.kagami ? kagami(M.g.add(HA[2] = new THREE.Group()) && HA[2], [-1, 1].map(s => [s * d.kagami[0], d.kagami[1], .1])) : null; const T0 = M.ph;"),("HA[0].rotation.z = HA[1].rotation.z = -th;","HA[0].rotation.z = HA[1].rotation.z = -th; if (KA) { HA[2].rotation.z = -th; KA(D, T); }")): assert s.count(a)==1,a;s=s.replace(a,b)
    open(f,'w',encoding='utf-8').write(s)
