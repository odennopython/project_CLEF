import sys
D=sys.argv[1]+'/'
def sub(f,L):
    s=open(D+f).read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(D+f,'w').write(s)
sub('engine.js',[
 ("uBl: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uNz: { value: null } };",
  """uBl: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) }, uNz: { value: null }, uNq: { value: null } };
// むら（vn）の四隅の乱数を、256 四方の表に先に入れておく。表の1点に、その升の四隅ぶん（左下・右下・左上・右上）が入る。1回のむらに乱数を4つ計算していた物が、読み取り1回で済む（地面の1画素で数十回呼ぶので、描く時間の大半を占めていた。2026-12-26）。間の継ぎは式の側で細かいまま行うので、値は前と同じ
{ const f = Math.fround, fr = x => f(x - Math.floor(x)), h = (x, y) => { x = fr(f(x * f(123.34))); y = fr(f(y * f(456.21))); const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32)))); return fr(f(f(x + d) * f(y + d))); }, H = new Uint16Array(65536), T = new Uint16Array(262144); for (let i = 0; i < 65536; i++) H[i] = THREE.DataUtils.toHalfFloat(h(i & 255, i >> 8)); for (let i = 0; i < 65536; i++) { const x = i & 255, y = i >> 8, X = x + 1 & 255, Y = (y + 1 & 255) << 8; T[i * 4] = H[i]; T[i * 4 + 1] = H[y << 8 | X]; T[i * 4 + 2] = H[Y | x]; T[i * 4 + 3] = H[Y | X]; } const t = G.uNq.value = new THREE.DataTexture(T, 256, 256, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }"""),
 ("float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,256.),b=mod(i+1.,256.); return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y); }",
  "uniform highp sampler2D uNq; float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 q=texelFetch(uNq,ivec2(i)&255,0); q.xy=mix(q.xz,q.yw,f.x); return mix(q.x,q.y,f.y); }"),
])
sub('terrain.js',[("n.rg=mix(textureGrad(tN,vec3(uv+oa,l),dx*3.,dy*3.).rg,textureGrad(tN,vec3(uv+ob,l),dx*3.,dy*3.).rg,w);",
 "n.rg=w<=0.?textureGrad(tN,vec3(uv+oa,l),dx*3.,dy*3.).rg:w>=1.?textureGrad(tN,vec3(uv+ob,l),dx*3.,dy*3.).rg:mix(textureGrad(tN,vec3(uv+oa,l),dx*3.,dy*3.).rg,textureGrad(tN,vec3(uv+ob,l),dx*3.,dy*3.).rg,w); /* 片方しか見えない所は、片方だけ読む */")])
print('ok')
