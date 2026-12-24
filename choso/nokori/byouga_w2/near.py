import os
os.chdir('/tmp/claude-0/s/678062605581/scratchpad/w2')
def ed(p,L):
    s=open(p).read()
    for a,b in L:
        assert s.count(a)==1,(p,s.count(a),a[:100]); s=s.replace(a,b)
    open(p,'w').write(s)
s=open('stage/engine.js').read()
i=s.index("export const HERO = /* glsl */`"); j=s.index("\n",i)
s=s[:i]+"""// もう一つ：カメラのすぐ前（0.3〜1.3m）で、主人公の方を大きく遮る柱や枝も消す。見ている向きから約35度の内だけ。横の塀まで透けないように
export const HERO = /* glsl */`uniform vec4 uHero; void heroCut(vec3 w){ vec3 d=uHero.xyz-cameraPosition, e=w-cameraPosition; float L=length(d), n=length(e); if(L>60.||n<1e-3) return; d/=L; float t=dot(e,d); if(t>L-.45||t<.01) return; float a=smoothstep(1.3,.55,n)*smoothstep(.70,.84,t/n)*smoothstep(L-.45,L-.70,t); if(uHero.w>.004){ vec3 q=e*(L/t)-d*L; float k=max(sqrt(max(0.,1.-d.y*d.y)),.15), y=q.y/k, x2=max(dot(q,q)-y*y,0.); y-=clamp(y,-.45*k,.50*k); float r=sqrt(x2+y*y); a=max(a,uHero.w*smoothstep(.55,.40,r)*smoothstep(L-.45,L-.70,t)); } if(a>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }`;"""+s[j:]
open('stage/engine.js','w').write(s)
w=open('stage/world.js').read()
i=w.index("  // 主人公の体が画でどれだけ隠れているか"); j=w.index("  update(p, cam, dt, t) {")
new='''  // 0.1秒に一度、目から線を引いて、手前の物の粗い三角に当たるかを見る（抜いた画ではなく形で調べるので、抜いたり戻したりを繰り返さない）
  //  1. 主人公の体の10点：3割より多く隠れたら、体の形の穴を開ける（R.hid）
  //  2. カメラのすぐ前 1.3m の9本：当たった物（柱・枝）は、その部品か束だけを抜ける材質で描く（nr）。どこまで薄くするかは材質の heroCut が決める
  _hidden(c) {
    const hb = this.hb ?? [], R = this.R, h = R.tube !== 0 && R.hero, now = performance.now(); this.hb = null; if (!h) { R.hid = 0; return; } if (now - (this.ht ?? 0) < 100) return; this.ht = now; G.uHero.value.set(h.x, h.y, h.z, R.heroK ?? 0);
    const dx = h.x - c.x, dy = h.y - c.y, dz = h.z - c.z, l = Math.hypot(dx, dz) || 1, L = Math.hypot(dx, dy, dz) || 1, ax = -dz / l * .17, az = dx / l * .17, S = []; for (const y of [-.8, -.4, 0, .3, .55]) for (const s of [-1, 1]) S.push([dx + ax * s, dy + y, dz + az * s]);
    const rx = -dz / l, rz = dx / l, ux = -dx * dy / l / L, uy = l / L, uz = -dz * dy / l / L; if (L > 1.6) for (const [a, b] of [[0, 0], [.45, 0], [-.45, 0], [0, .35], [0, -.35], [.35, .28], [-.35, .28], [.35, -.28], [-.35, -.28]]) { const x = dx / L + rx * a + ux * b, y = dy / L + uy * b, z = dz / L + rz * a + uz * b, q = 1.3 / Math.hypot(x, y, z); S.push([x * q, y * q, z * q]); }
    const hit = S.map(() => 0), tm = Math.max(0, 1 - .45 / L), t0 = .16 / L, m = this.hm ??= new THREE.Matrix4(), T = this.tiles.mat, K = this.idx.kit; let near = 0;
    const one = (e, X, Z, o, r) => { // 一つの置き方：線を部品の座標へ移して、三角と交わるか。n：すぐ前の線に当たった
      const s = r * Math.hypot(T[o], T[o + 1], T[o + 2]), A = heroNear(c, X + T[o + 12], T[o + 13], Z + T[o + 14], s), B = Math.hypot(X + T[o + 12] - c.x, T[o + 13] - c.y, Z + T[o + 14] - c.z) < s + 1.3; if (!A && !B) return 0; m.fromArray(T, o); m.elements[12] += X - c.x; m.elements[13] -= c.y; m.elements[14] += Z - c.z; const q = m.invert().elements, V = e.T, k = e.s, ox = q[12], oy = q[13], oz = q[14]; let n = 0;
      for (let i = A ? 0 : 10; i < (B ? S.length : 10); i++) { const nr = i > 9; if (nr ? n : hit[i]) continue; const [x, y, z] = S[i], vx0 = q[0] * x + q[4] * y + q[8] * z, vy0 = q[1] * x + q[5] * y + q[9] * z, vz0 = q[2] * x + q[6] * y + q[10] * z, hi = nr ? 1 : tm, lo = nr ? .12 : t0;
        for (let a = 0; a < V.length; a += 9) { const x0 = V[a] * k, y0 = V[a + 1] * k, z0 = V[a + 2] * k, e1 = V[a + 3] * k - x0, e2 = V[a + 4] * k - y0, e3 = V[a + 5] * k - z0, f1 = V[a + 6] * k - x0, f2 = V[a + 7] * k - y0, f3 = V[a + 8] * k - z0, px = vy0 * f3 - vz0 * f2, py = vz0 * f1 - vx0 * f3, pz = vx0 * f2 - vy0 * f1, D = e1 * px + e2 * py + e3 * pz; if (D > -1e-9 && D < 1e-9) continue; const w = 1 / D, tx = ox - x0, ty = oy - y0, tz = oz - z0, u = (tx * px + ty * py + tz * pz) * w; if (u < 0 || u > 1) continue; const vx = ty * e3 - tz * e2, vy = tz * e1 - tx * e3, vz = tx * e2 - ty * e1, v = (vx0 * vx + vy0 * vy + vz0 * vz) * w; if (v < 0 || u + v > 1) continue; const t = (f1 * vx + f2 * vy + f3 * vz) * w; if (t > lo && t < hi) { if (nr) n = 1; else hit[i] = 1; break; } } } if (n) near++; return n; };
    const blk = b => { const P = this.pools[b.k], e = this.env[P.key]?.oc, r = K[P.kind]?.r ?? 2; let n = 0; if (e && P.ok === 2 && !this.hid(b.tide)) for (let i = b.a; i < b.end; i++) n |= one(e, b.T.x, b.T.z, i * 16, r); return n; };
    for (const b of hb) if (blk(b)) this.pools[b.k].nr = now; for (const C of [this.cells, this.ones]) for (const q of C.near) if (q.d < 9 && q.mesh && (heroNear(c, q.x + q.w / 2, (q.y0 + q.y1) / 2, q.z + q.w / 2, q.w * .72 + (q.y1 - q.y0) / 2) || q.d < 1.3)) for (const b of q.B) if ((heroNear(c, b.x, b.y, b.z, b.R) || Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < b.R + 1.3) && blk(b)) q.nr = now;
    this.nearN = near; const B = hit.slice(0, 10); this.life?.hides(c, S.slice(0, 10), B, tm); const n = B.reduce((a, b) => a + b, 0) / 10; this.hidN = n; R.hid = n > (R.hid ? .2 : .3) ? 1 : 0; // 3割より多く隠れたら抜き、2割以下に戻ったら閉じる
  }
'''
w=w[:i]+new+w[j:]
open('stage/world.js','w').write(w)
ed('stage/world.js',[
 ("if (d < 9 && heroNear(c, b.x, b.y, b.z, b.R)) (this.hb ??= []).push(b);","if (d < 9 && (heroNear(c, b.x, b.y, b.z, b.R) || Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < b.R + 1.3)) (this.hb ??= []).push(b);"),
 ("P.M[i].material = P.hero ? this.kitH : this.kitM; } this.shown = n;","P.M[i].material = P.hero || now - (P.nr ?? -1e9) < 350 ? this.kitH : this.kitM; } this.shown = n;"),
 ("  async ready(x, z) {\n","  // more：始める時に見える、ほかの目の所（題名のカメラ）[[x, z], …]。その 25m 以内と、そこから大きく見える物も待つ\n  async ready(x, z, more = []) {\n"),
 ("await this._ready(x, z); }","await this._ready(x, z, more); }"),
 ("  async _ready(x, z) {","  async _ready(x, z, more = []) {"),
 (".filter(([, [s]]) => s < 1.067).sort((a, b) => a[1][0] - b[1][0]).map(q => q[0]);",".filter(([, [s]]) => s < 1.067).sort((a, b) => a[1][0] - b[1][0]).map(q => q[0]); for (const [X, Z] of more) for (const [k, [s]] of this._rank({ x: X, z: Z }, 420)) if ((s < .56 || s > 1 && s < 1.067) && !want.includes(k)) want.push(k);"),
])
ed('stage/props.js',[
 ("  hits(c, p) {\n","  hits(c, p) {\n    if (performance.now() - (c.nr ?? -1e9) < 350) return true; // カメラのすぐ前の柱や枝（world.js の _hidden）\n"),
])
print('書いた')
