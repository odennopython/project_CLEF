import re
def ed(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(p,s.count(a),a[:90]); s=s.replace(a,b)
    open(p,'w').write(s)
s=open('tb/engine.js').read()
i=s.index("    { const h = this.tube ? this.hero"); j=s.index("\n",i)
s=s[:i]+"""    { const h = this.tube !== 0 ? this.hero : null, u = G.uHero.value, on = h && this.hid; /* hid：主人公の体が3割より多く隠れている（world.js の _hidden が決める）。0.2秒で抜き、0.2秒で戻す */ this.heroK = clamp01((this.heroK ?? 0) + (on ? 5 : -5) * dt); if (h) u.set(h.x, h.y, h.z, this.heroK); else u.w = this.heroK; } /* 値は game.js が R.hero に入れる（胸の位置。null で切る） */"""+s[j:]
i=s.index("// 見通しの筒：カメラから"); j=s.index("\n",s.index("export const heroHit",i))
s=s[:i]+"""// 見通しの筒：主人公の体（頭から腰、太さ .40〜.55m）と画の上で重なり、体より 0.45m 以上手前にある所だけを抜く。広い布でも、体の形の穴だけが開く。効くのは、体が3割より多く隠れている間だけ（World._hidden）
// 決め方：視線を主人公の所まで延ばし、そこで体の芯（胸の下 .45 〜 上 .50m の縦の線）から何 m 離れるかを見る。uHero：xyz＝胸、w＝効き。縁の 15cm だけ網点
// 使う材質は #include <common> の後に HERO を足し、色を塗る前に heroCut(世界の位置); を呼ぶ。影の材質には入れない
export const HERO = /* glsl */`uniform vec4 uHero; void heroCut(vec3 w){ if(uHero.w<=.004) return; vec3 d=uHero.xyz-cameraPosition, e=w-cameraPosition; float L=length(d); d/=L; float t=dot(e,d); if(t>L-.45||t<.01) return; vec3 q=e*(L/t)-d*L; float k=max(sqrt(1.-d.y*d.y),.15), y=q.y/k, x2=max(dot(q,q)-y*y,0.); y-=clamp(y,-.45*k,.50*k); float r=sqrt(x2+y*y), a=uHero.w*smoothstep(.55,.40,r)*smoothstep(L-.45,L-.70,t); if(a>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }`;
// 球（x,y,z,r）が、体と重なりうる円すいに触れるか（束と部品のうち、抜ける材質で描く物・隠れを調べる物を選ぶ）
export const heroNear = (c, x, y, z, r) => { const h = G.uHero.value, dx = h.x - c.x, dy = h.y - c.y, dz = h.z - c.z, L = Math.hypot(dx, dy, dz) || 1, t = Math.min(L - .45, Math.max(0, ((x - c.x) * dx + (y - c.y) * dy + (z - c.z) * dz) / L)) / L; return Math.hypot(x - c.x - dx * t, y - c.y - dy * t, z - c.z - dz * t) < r + 1.05 * t + .02; };
export const heroHit = (c, x, y, z, r) => G.uHero.value.w > .004 && heroNear(c, x, y, z, r);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
// 隠れを調べるための粗い三角（16bit、部品の座標）。粗い段のうち 700 三角に収まる物
const occTris = (P, out, I) => { const J = !out?.length ? I : out[1].length <= 2100 ? out[1] : out[2]; if (J.length > 9000) return null; let m = 1e-6; for (const i of J) for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(P[i * 3 + k])); const s = 32767 / m, T = new Int16Array(J.length * 3); for (let a = 0; a < J.length; a++) for (let k = 0; k < 3; k++) T[a * 3 + k] = P[J[a] * 3 + k] * s; return { T, s: 1 / s }; };"""+s[j:]
open('tb/engine.js','w').write(s)
ed('tb/engine.js',[("mats: m.g.map(x => x[0]), kit: true, uv: !!m.uv, lod: share(g, d.out) };","mats: m.g.map(x => x[0]), kit: true, uv: !!m.uv, oc, lod: share(g, d.out) };"),
 ("if (d.err) throw Error(d.err); const g = new THREE.BufferGeometry(), at = (n, a, s, q) =>","if (d.err) throw Error(d.err); const oc = occTris(d.P, d.out, d.I), g = new THREE.BufferGeometry(), at = (n, a, s, q) =>")])
s=open('tb/world.js').read()
s=s.replace("shadowRT, heroHit,","shadowRT, heroHit, heroNear,",1)
a="    let n = 0; for (const P of this.pools) if (P.ok === 2) for (let i = 0; i < 5; i++) n += P.flush(i, A);"
assert s.count(a)==1
s=s.replace(a,"    this._hidden(c);\n"+a)
a="if (!P.hero && heroHit(c, b.x, b.y, b.z, b.R))"
assert s.count(a)==1
s=s.replace(a,"if (d < 9 && heroNear(c, b.x, b.y, b.z, b.R)) (this.hb ??= []).push(b); "+a)
a="  update(p, cam, dt, t) {"
assert s.count(a)==1
s=s.replace(a,"""  // 主人公の体が画でどれだけ隠れているか。目から体の10点へ線を引き、手前の物の粗い三角に当たる割合を見る（0.1秒に一度。抜いた画ではなく形で調べるので、抜いたり戻したりを繰り返さない）
  _hidden(c) {
    const hb = this.hb ?? [], R = this.R, h = R.tube !== 0 && R.hero, now = performance.now(); this.hb = null; if (!h) { R.hid = 0; return; } if (now - (this.ht ?? 0) < 100) return; this.ht = now; G.uHero.value.set(h.x, h.y, h.z, R.heroK ?? 0);
    const dx = h.x - c.x, dz = h.z - c.z, l = Math.hypot(dx, dz) || 1, ax = -dz / l * .17, az = dx / l * .17, S = []; for (const y of [-.8, -.4, 0, .3, .55]) for (const s of [-1, 1]) S.push([h.x + ax * s - c.x, h.y + y - c.y, h.z + az * s - c.z]); const hit = S.map(() => 0), L = Math.hypot(...S[4]) || 1, tm = Math.max(0, 1 - .45 / L), m = this.hm ??= new THREE.Matrix4(), T = this.tiles.mat, K = this.idx.kit;
    const one = (e, X, Y, Z, o, r) => { // 一つの置き方：線を部品の座標へ移して、三角と交わるか
      if (!e || !heroNear(c, X + T[o + 12], T[o + 13], Z + T[o + 14], r * Math.hypot(T[o], T[o + 1], T[o + 2]))) return; m.fromArray(T, o); m.elements[12] += X - c.x; m.elements[13] -= c.y; m.elements[14] += Z - c.z; const q = m.invert().elements, A = e.T, k = e.s, ox = q[12], oy = q[13], oz = q[14];
      for (let i = 0; i < S.length; i++) { if (hit[i]) continue; const [x, y, z] = S[i], ux = q[0] * x + q[4] * y + q[8] * z, uy = q[1] * x + q[5] * y + q[9] * z, uz = q[2] * x + q[6] * y + q[10] * z;
        for (let a = 0; a < A.length; a += 9) { const x0 = A[a] * k, y0 = A[a + 1] * k, z0 = A[a + 2] * k, e1 = A[a + 3] * k - x0, e2 = A[a + 4] * k - y0, e3 = A[a + 5] * k - z0, f1 = A[a + 6] * k - x0, f2 = A[a + 7] * k - y0, f3 = A[a + 8] * k - z0, px = uy * f3 - uz * f2, py = uz * f1 - ux * f3, pz = ux * f2 - uy * f1, D = e1 * px + e2 * py + e3 * pz; if (D > -1e-9 && D < 1e-9) continue; const w = 1 / D, tx = ox - x0, ty = oy - y0, tz = oz - z0, u = (tx * px + ty * py + tz * pz) * w; if (u < 0 || u > 1) continue; const vx = ty * e3 - tz * e2, vy = tz * e1 - tx * e3, vz = tx * e2 - ty * e1, v = (ux * vx + uy * vy + uz * vz) * w; if (v < 0 || u + v > 1) continue; const t = (f1 * vx + f2 * vy + f3 * vz) * w; if (t > .015 && t < tm) { hit[i] = 1; break; } } } };
    const blk = b => { const P = this.pools[b.k], e = this.env[P.key]?.oc, r = K[P.kind]?.r ?? 2; if (e && P.ok === 2 && !this.hid(b.tide)) for (let i = b.a; i < b.end; i++) one(e, b.T.x, 0, b.T.z, i * 16, r); };
    for (const b of hb) blk(b); for (const C of [this.cells, this.ones]) for (const q of C.near) if (q.d < 9 && q.mesh && heroNear(c, q.x + q.w / 2, (q.y0 + q.y1) / 2, q.z + q.w / 2, q.w * .72 + (q.y1 - q.y0) / 2)) for (const b of q.B) if (heroNear(c, b.x, b.y, b.z, b.R)) blk(b);
    this.life?.hides?.(c, S, hit, tm); const n = hit.reduce((a, b) => a + b, 0) / S.length; this.hidN = n; R.hid = n > (R.hid ? .2 : .3) ? 1 : 0; // 3割より多く隠れたら抜き、2割以下に戻ったら閉じる
  }
"""+a)
open('tb/world.js','w').write(s)
ed('tb/props.js',[("if (n - (c.ht ?? 0) < 120) return c.hh;","if (n - (c.ht ?? 0) < 60) return c.hh;")])
ed('tb/world.js',[("tm = Math.max(0, 1 - .45 / L), m =","tm = Math.max(0, 1 - .45 / L), t0 = .16 / L, m ="),("if (t > .015 && t < tm)","if (t > t0 && t < tm)"),
 ("this.life?.hides?.(c, S, hit, tm);","this.life?.hides(c, S, hit, tm);"),
 ("    this._hidden(c);\n","    this._hidden(c); if (!this.hw && this.kitH && this.R.rt) { const q = [...this.cells.near].find(q => q.mesh), P = this.pools.find(P => P.mat === this.kitM && P.M[0]); if (q && P) { this.hw = 1; const r = this.R.r, o = [new THREE.Mesh(q.mesh.geometry, this.cells.hero), new THREE.InstancedMesh(P.M[0].geometry, this.kitH, 1)]; r.setRenderTarget(this.R.rt); for (const m of o) { m.receiveShadow = true; r.compileAsync(m, cam, this.scene).catch(() => { }); } } } // 抜ける材質は、使う前に裏で用意しておく（初めて隠れた時に止まらないように）\n")])
ed('tb/life.js',[("  tick(p, dt, t) {\n    if (!this.src.length) return;","""  // 見通しの筒：吊った布（0・4）が、目から体への線を隠すか。布は一枚の四角とみなす（world.js の _hidden が呼ぶ）
  hides(c, S, hit, tm) {
    const { A, B, C, D } = this.ca; for (let n = 0; n < this.cg.instanceCount; n++) { const k = A.getW(n); if (k !== 0 && k !== 4) continue; let x = A.getX(n), y = A.getY(n), z = A.getZ(n), dx, dz, w, h; if (k === 4) { const u = B.getX(n), l = Math.hypot(B.getY(n), B.getW(n)) || 1; x += B.getY(n) * u; y += B.getZ(n) * u - C.getW(n) * 4 * u * (1 - u); z += B.getW(n) * u; dx = B.getY(n) / l; dz = B.getW(n) / l; w = D.getX(n); h = D.getY(n); } else { dx = Math.cos(B.getX(n)); dz = -Math.sin(B.getX(n)); w = B.getY(n); h = B.getZ(n); }
      if (Math.abs(x - c.x) + Math.abs(z - c.z) > 14) continue; const nx = -dz, nz = dx, q = (x - c.x) * nx + (z - c.z) * nz; for (let i = 0; i < S.length; i++) { if (hit[i]) continue; const [sx, sy, sz] = S[i], t = q / (sx * nx + sz * nz); if (!(t > .03 && t < tm)) continue; const e = (c.x + sx * t - x) * dx + (c.z + sz * t - z) * dz, f = y - c.y - sy * t; if (Math.abs(e) < w / 2 && f > 0 && f < h) hit[i] = 1; } }
  }
  tick(p, dt, t) {
    if (!this.src.length) return;""")])
