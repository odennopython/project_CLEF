# 足もとの地面（kime.js、docs/61）：野山の 2m の三角を、人の周りだけ 0.5m の岩肌・起伏に刻む
import sys,shutil
D=sys.argv[1]; K='/tmp/claude-0/s/678062605581/scratchpad/omoi/jimen/'
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
shutil.copy(K+'kime.js',D+'/kime.js')
R('terrain.js',[
("import { uYk } from './yaki.js';","import { uYk } from './yaki.js';\nimport { Kime, GYO, MAI } from './kime.js';"),
("float hAt(vec2 p){ vec2 q; ivec2 t=fAt(p,q); if(t.x>=0){ q=min(q,vec2(63.9999));","#define KD (textureSize(hF,0).y-${GYO})\nfloat hC(vec2 p);\nfloat hAt(vec2 p){ vec2 q; ivec2 t=fAt(p,q); if(t.x>=0){ q=min(q,vec2(63.9999));"),
("v=d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); } return v*(${YR}./65535.)${YB}.; }\n  vec2 g=","v=d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); } return v*(${YR}./65535.)${YB}.; } return hC(p); }\nfloat hC(vec2 p){ vec2 g="),
("'float hAt(vec2 p){ float h=hAt0(p); return h+dAt(p,h); }\\n'","'float hAt(vec2 p){ float h=hAt0(p); vec2 q; ivec2 t=fAt(p,q); if(t.x>=0&&t.y>=KD) return h; return h+dAt(p,h); }\\n'"),
("; if (GATF === GAT) throw",".replace('return t.x>=0?textureLod(gF,vec3((vec2(t)+q+.5)/vec2(textureSize(gF,0).xy),0.),0.):gFar(((p+2560.)*.5+.5)/2561.); }', `vec2 u=((p+2560.)*.5+.5)/2561.; if(t.x<0) return gFar(u); vec4 a=textureLod(gF,vec3((vec2(t)+q+.5)/vec2(textureSize(gF,0).xy),0.),0.); if(t.y>=KD){ float f=smoothstep(78.,96.,distance(p,cameraPosition.xz)); if(f>0.) a=mix(a,gFar(u),f); } return a; }`); if (GATF === GAT || !GATF.includes('KD')) throw"),
("${FAT} ${GATF} ${ECO}","${FAT}\n#define KD (textureSize(hF,0).y-${GYO})\n${GATF} ${ECO}"),
("float h=hAt0(w), f=1.-smoothstep(105.,150.,distance(w,cW.xz)); vDn=vec3(0.); if(f>0.){","float h, dz=distance(w,cW.xz), f=1.-smoothstep(105.,150.,dz), kf=1.; vec2 kq; ivec2 kt=fAt(w,kq); bool ky=kt.x>=0&&kt.y>=KD; if(ky) kf=smoothstep(78.,96.,dz); h=ky?(kf>0.?hC(w):0.):hAt0(w); vDn=vec3(0.); if(f>0.&&kf>0.){"),
("h+=d*f; } } vTB","h+=d*f; } } if(ky){ h=mix(hAt0(w),h,kf); vDn*=kf; } vTB"),
("ivec2 t=fAt(wp,q); if(t.x>=0){","ivec2 t=fAt(wp,q); if(t.x>=0&&t.y<KD){"),
("if (!F.w) { F.n = 0; F.w = F.h = 1; }","if (!F.w) { F.n = 0; F.w = 2015; F.h = 65; F.H = new Uint16Array(2015 * 65); F.G = new Uint8Array(2015 * 65 * 4); F.M = new Uint8Array(2015 * 65 * 2); F.I ??= new Uint16Array(25600); } { /* 人の周りで刻む升の置き場を、下に足す */ F.h0 = F.h; const h = Math.ceil(F.n / 31) * 65 + GYO, g = (a, n) => { const b = new a.constructor(F.w * h * n); b.set(a); return b; }; F.H = g(F.H, 1); F.M = g(F.M, 2); F.h = h; }"),
("a.set(F.G.subarray(0, n * 4));","a.set(F.G.subarray(0, Math.min(F.G.length, n * 4)));"),
("this.fm = new Float32Array(F.n * 10);","this.fm = new Float32Array((Math.ceil(F.n / 31) * 31 + MAI) * 10);"),
("this.F.w, 0, this.F.h, 0, 'RGBA'","this.F.w, 0, this.F.h0, 0, 'RGBA'"),
("this.dan.m.clear();","this.dan.m.clear();",1),
("q.mx[k] = s.mx[k] * K + YB; } });","q.mx[k] = s.mx[k] * K + YB; } }); this.kime?.furui();"),
("if (F.I[j * 160 + i]) for (let q = 0; q < 4 && n < 256; q++, n++)","if (F.I[j * 160 + i] && F.I[j * 160 + i] <= F.n) for (let q = 0; q < 4 && n < 256; q++, n++)"),
("const k = F.n ? F.I[j * 160 + i] : 0; if (!k &&","const k = F.I[j * 160 + i]; if (!k &&"),
("lo, hi, R0 / 2)) return false;","lo, hi, 96)) return false;"),
("a, b, R0 / 4)) put(","a, b, 54)) put("),
("t = F.n ? F.I[(z >> 4) * 160 + (x >> 4)] : 0;","t = F.I[(z >> 4) * 160 + (x >> 4)];"),
("  code(x, z, m = 63) { const F = this.F; if (!F.n) return 0;","  code(x, z, m = 63) { const F = this.F;"),
("  lift(x, z) { return this.dan ? this.dan.at(x, z) : 0; }","""  mk(path) { return this.kime = new Kime(this, path); }
  // 刻んだ升を、置き場 s へ入れる（id＝z*160+x）
  _sub(t, x, y, w, h, z, fmt, type, al, d) { const r = this.R.r, [gl, k] = bind(r, t); r.state.pixelStorei(gl.UNPACK_ALIGNMENT, al); k === gl.TEXTURE_2D ? gl.texSubImage2D(k, 0, x, y, w, h, gl[fmt], gl[type], d) : gl.texSubImage3D(k, 0, x, y, z, w, h, 1, gl[fmt], gl[type], d); r.state.unbindTexture(); }
  sashikae(id, s, d) { const F = this.F, x = (s - 1) % 31 * 65, y = ((s - 1) / 31 | 0) * 65; for (let j = 0; j < 65; j++) F.H.set(d.H.subarray(j * 65, j * 65 + 65), (y + j) * F.w + x); this.fm.set(d.fm, (s - 1) * 10); this._sub(this.hF.value, x, y, 65, 65, 0, 'RED_INTEGER', 'UNSIGNED_SHORT', 2, d.H); this._sub(this.gF.value, x, y, 65, 65, 0, 'RGBA', 'UNSIGNED_BYTE', 4, d.G); if (F.I[id] !== s) { F.I[id] = s; this._sub(this.hI.value, id % 160, id / 160 | 0, 1, 1, 0, 'RED_INTEGER', 'UNSIGNED_SHORT', 2, new Uint16Array([s])); } }
  hazusu(id) { this.F.I[id] = 0; this._sub(this.hI.value, id % 160, id / 160 | 0, 1, 1, 0, 'RED_INTEGER', 'UNSIGNED_SHORT', 2, new Uint16Array(1)); }
  // 2m の三角の面そのもの
  ara(x, z) { x = Math.min(2559.999, Math.max(0, (x + HALF) * .5)); z = Math.min(2559.999, Math.max(0, (z + HALF) * .5)); const i = x | 0, j = z | 0, a = x - i, b = z - j, k = j * TN + i, h = this.H; return YB + K * (a + b < 1 ? h[k] + (h[k + 1] - h[k]) * a + (h[k + TN] - h[k]) * b : h[k + TN + 1] + (h[k + TN] - h[k + TN + 1]) * (1 - a) + (h[k + 1] - h[k + TN + 1]) * (1 - b)); }
  lift(x, z) { if (this.kime) { const k = this.F.I[Math.min(159, Math.max(0, (z + HALF) >> 5)) * 160 + Math.min(159, Math.max(0, (x + HALF) >> 5))]; if (k > this.F.n) return this.raw9(x, z) - this.ara(x, z); } return this.dan ? this.dan.at(x, z) : 0; }"""),
])
R('world.js',[
("  update(p, cam, dt, t) {\n","  update(p, cam, dt, t) {\n    if (this.t.mk) (this.t.kime ?? this.t.mk(this.path)).tick(p.x, p.z);\n"),
("mark('当たり'); this._sup = 0;","if (this.t.mk) (this.t.kime ?? this.t.mk(this.path)).sugu(x, z); mark('当たり'); this._sup = 0;"),
])
