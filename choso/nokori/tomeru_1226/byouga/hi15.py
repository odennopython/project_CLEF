# 細かい地面の番号の表（hI、160×160）を、細かい高さの表（hF）の下の行へ入れて、絵を一枚減らす。式が使う絵 16 → 15。python3 hi15.py <js>
import sys,pathlib
p=pathlib.Path(sys.argv[1])/'terrain.js'; s=p.read_text()
def r(a,b):
    global s
    if s.count(a)!=1: sys.exit(f'{s.count(a)} 個 {a[:90]}')
    s=s.replace(a,b)
r("uniform highp usampler2D hF,hI;","uniform highp usampler2D hF; /* 細かい高さ。いちばん下の行から上へ、160×160 の番号の表が詰めてある（絵の枚数を一つ減らすため） */")
r("int k=int(texelFetch(hI,c,0).r)-1;","ivec2 z=textureSize(hF,0); int k=c.y*160+c.x; k=int(texelFetch(hF,ivec2(k%z.x,z.y-1-k/z.x),0).r)-1;")
r("this.hF = ft(F.H, F.w, F.h, THREE.RedIntegerFormat, THREE.UnsignedShortType, { internalFormat: 'R16UI' }); this.hI = ft(F.I, 160, 160, THREE.RedIntegerFormat, THREE.UnsignedShortType, { internalFormat: 'R16UI' });",
"{ const w = F.n ? F.w : 160, h = (F.n ? F.h : 0) + Math.ceil(25600 / w), a = new Uint16Array(w * h); if (F.n) a.set(F.H.subarray(0, w * F.h)); if (F.n) for (let k = 0; k < 25600; k++) a[(h - 1 - (k / w | 0)) * w + k % w] = F.I[k]; F.H = a; /* CPU もこの一本を使う（幅と始まりは同じ） */ this.hF = ft(a, w, h, THREE.RedIntegerFormat, THREE.UnsignedShortType, { internalFormat: 'R16UI', unpackAlignment: 2 }); }")
r("hF: this.hF, hI: this.hI,","hF: this.hF,")
if 'hI' in s: sys.exit('hI が残る')
p.write_text(s); print('できた 15枚')
