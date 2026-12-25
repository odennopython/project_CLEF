# 水の中の物の「隅の陰」が、水の上に描かれていた（奥行きの絵には水面が無いので、柱の台座の陰が、水面より下にずれた暗い塊に見え、柱が浮いて見えた）。水が濃い所ほど陰を消す。python3 mizuao.py <js>
import sys,pathlib
D=pathlib.Path(sys.argv[1])
def ed(f,L):
    p=D/f; s=p.read_text()
    for a,b in L:
        if s.count(a)!=1: sys.exit(f'{f} {s.count(a)} 個 {a[:80]}')
        s=s.replace(a,b)
    p.write_text(s)
# 描く先の透明度の欄＝隅の陰の効き。草は .22（前は 0 を .22 と読み替えていた）、水は濃さの分だけ 0 へ
ed('engine.js',[("s=mix(.22,1.,min(c0.a,1.));","s=min(c0.a,1.);")])
ed('flora.js',[("gl_FragColor.a=0.;","gl_FragColor.a=.22;")])
ed('world.js',[("const m = new THREE.ShaderMaterial({ transparent: true, fog: true, side: 2, depthWrite: false, uniforms: { ...U,","const m = new THREE.ShaderMaterial({ transparent: true, fog: true, side: 2, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, /* 透明度の欄は、隅の陰の効き。水の下の陰を、水の上に描かない */ uniforms: { ...U,")])
print('できた 水の陰')
