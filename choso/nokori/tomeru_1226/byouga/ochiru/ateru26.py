# 描く量を減らす（見た目は変えない）と、30枚／60枚の行き来
import sys; D=sys.argv[1]
def R(f,L):
    s=open(D+'/'+f,encoding='utf8').read()
    for a,b in L: assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(D+'/'+f,'w',encoding='utf8').write(s)
R('rigs/flock.js',[
("m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root = new","m.boundingSphere = this.bs = new THREE.Sphere(new THREE.Vector3(), 6); this.gN = proto.A.g; this.gF = arai(proto.A.g); m.onBeforeRender = (r, s, c) => { if (c.isPerspectiveCamera) this.me = c; }; m.castShadow = m.receiveShadow = true; this.root = new"),
("this.mesh.instanceMatrix.needsUpdate = true;","{ let r2 = 0; for (const q of this.it) { const x = q.x - cx, z = q.z - cz; r2 = Math.max(r2, x * x + z * z); } this.bs.center.set(cx, pos.y, cz); this.bs.radius = Math.sqrt(r2) + 2.5 + pile; const m = this.me; if (m) this.mesh.geometry = Math.hypot(m.position.x - cx, m.position.y - pos.y, m.position.z - cz) - Math.sqrt(r2) > 5 ? this.gF : this.gN; } this.mesh.instanceMatrix.needsUpdate = true;"),
("const E = new THREE.Euler()","""// 遠くの一匹の形：点を身の丈の 24 分の1の升にまとめ、潰れた三角を抜く。点の列は元の物を分け合うので、覚える物はほとんど増えない（5m 先の 16cm の虫で、ずれは画面の 2点ほど）
const AR = new WeakMap(), arai = g => { let o = AR.get(g); if (o) return o; const p = g.attributes.position, I = g.index; if (!I) return g; g.computeBoundingBox(); const b = g.boundingBox, s = 24 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), K = new Map(), rep = new Uint32Array(p.count); for (let i = 0; i < p.count; i++) { const k = ((p.getX(i) - b.min.x) * s | 0) + ((p.getY(i) - b.min.y) * s | 0) * 64 + ((p.getZ(i) - b.min.z) * s | 0) * 4096; if (!K.has(k)) K.set(k, i); rep[i] = K.get(k); } const L = [], seen = new Set(); for (let i = 0; i < I.count; i += 3) { const x = rep[I.getX(i)], y = rep[I.getX(i + 1)], z = rep[I.getX(i + 2)]; if (x === y || y === z || x === z) continue; const m = Math.min(x, y, z), k = (m === x ? [x, y, z] : m === y ? [y, z, x] : [z, x, y]).join(); if (seen.has(k)) continue; seen.add(k); L.push(x, y, z); } o = new THREE.BufferGeometry(); for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); o.setIndex(L); AR.set(g, o); return o; };
const E = new THREE.Euler()"""),
])
# 火の揺らぎ：毎コマ、国じゅうの火を数えていた。近くの火の表は 0.5秒に一度作る
R('kemuri.js',[("for (const o of this.W.life?.src ?? []) if (n < 4 && o.k === 'fire'","if (!this.hi9 || (this.hj9 = (this.hj9 ?? 0) + dt) > .5) { this.hj9 = 0; this.hi9 = (this.W.life?.src ?? []).filter(o => o.k === 'fire' && Math.hypot(o.x - C.position.x, o.z - C.position.z) < 26); } for (const o of this.hi9) if (n < 4 && o.k === 'fire'")])
# 30枚に落ち着いた端末で、60枚を試し直す間を延ばす（試すたびに一秒半ほど乱れていた）。選んだ間は端末に覚え、次は初めからそこで始める（前は、開くたびに細かさ .85→.70→30枚 と探し直していた）
R('engine.js',[
("(a.tr ?? -1) + 1)); a.w = 0;","(a.tr ?? 2) + 1)); try { localStorage.setItem('choso.ma', a.tr); } catch { } a.w = 0;"),
("this.half = 1; a.tr = Math.min(5,","this.half = 1; a.tr = Math.min(6,"),
("if (a.ok > 26) a.tr = 0;","if (a.ok > 26) { a.tr = 0; try { localStorage.removeItem('choso.ma'); } catch { } }"),
("if (ms > 250) return; a.L.push(ms);","if (!a.o9) { a.o9 = 1; let v = 0; try { v = +(localStorage.getItem('choso.ma') ?? 0) || 0; } catch { } if (v && !(this.pref > 0)) { this.half = 1; a.tr = Math.min(5, Math.max(3, v - 1)); a.w = 0; } } if (ms > 250) return; a.L.push(ms);"),
("vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f=F(0,0),g=F(1,0),h=F(2,0),i=F(-1,1),j=F(0,1),k=F(1,1),l=F(2,1),n=F(0,2),o=F(1,2);","vec4 f4=F4(0,0),ga=F4(1,0),j4=F4(0,1),k4=F4(1,1); vec3 b=F(0,-1),c=F(1,-1),e=F(-1,0),f=f4.rgb,g=ga.rgb,h=F(2,0),i=F(-1,1),j=j4.rgb,k=k4.rgb,l=F(2,1),n=F(0,2),o=F(1,2);"),
("      #define F(x,y) texelFetch(a,","      #define F4(x,y) texelFetch(a,clamp(fp+ivec2(x,y),ivec2(0),mx),0)\n      #define F(x,y) texelFetch(a,"),
("vec4 q4=vec4(texelFetch(a,clamp(fp,ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(1,0),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+ivec2(0,1),ivec2(0),mx),0).a,texelFetch(a,clamp(fp+1,ivec2(0),mx),0).a);","vec4 q4=vec4(f4.a,ga.a,j4.a,k4.a);"),
])
