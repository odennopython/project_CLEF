import sys
d=sys.argv[1]
def r(f,L):
    p=d+'/'+f; s=open(p,encoding='utf8').read()
    for a,b in L:
        assert s.count(a)==1,(f,s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
r('terrain.js',[
 ("  raw(x, z) { const X0 = x, Z0 = z;\n","""  // raw(x, z) > y と同じ答え。段と溝の足し引き（-1.85〜+0.7m に必ず収まる：dan.js の dsp）で答えが変わり得ない時は、段と溝を解かない。目線と隠れの判定が1コマに千回ほど聞く
  over(x, z, y) { const D = this.dan; if (!D) return this.raw(x, z) > y; this.dan = null; const h = this.raw(x, z); this.dan = D; if (h + .7 <= y) return false; if (h - 1.85 > y) return true; return this.raw(x, z) > y; }
  raw(x, z) { const X0 = x, Z0 = z;
"""),
])
r('world.js',[
 ("  raw(x, z) { return this.t.raw(x, z); }\n","  raw(x, z) { return this.t.raw(x, z); }\n  over(x, z, y) { return this.t.over ? this.t.over(x, z, y) : this.t.raw(x, z) > y; }   // 地面が y より高いか\n"),
 ("if (this.raw(c.x + (x - c.x) * u, c.z + (z - c.z) * u) > c.y + (top - c.y) * u + 1.5) {","if (this.over(c.x + (x - c.x) * u, c.z + (z - c.z) * u, c.y + (top - c.y) * u + 1.5)) {"),
 ("if (this.raw(c.x + dx * u, c.z + dz * u) > c.y + (y - c.y) * u + .6) {","if (this.over(c.x + dx * u, c.z + dz * u, c.y + (y - c.y) * u + .6)) {"),
 ("if (y < this.raw(x, z) + rad) return (i - 1) / n;","if (this.over(x, z, y - rad)) return (i - 1) / n;"),
])
r('dan.js',[
 ("const vn = (x, y) => { const i = Math.floor(x)","let WT = null; const wt = () => { WT = new Float64Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) WT[j * 256 + i] = wh(i, j); return WT; }; // 升目の角の値は 256×256 通りしか無いので、覚えておく（答えは同じ）\nconst vn = (x, y) => { const T = WT ?? wt(), i = Math.floor(x)"),
 ("return (wh(a, c) * (1 - u) + wh(b, c) * u) * (1 - v) + (wh(a, d) * (1 - u) + wh(b, d) * u) * v; };","return (T[c * 256 + a] * (1 - u) + T[c * 256 + b] * u) * (1 - v) + (T[d * 256 + a] * (1 - u) + T[d * 256 + b] * u) * v; };"),
])
r('char.js',[
 ("this.copyB(L.b1, L.b0); this.smooth(); this.attr.needsUpdate = true; this.g.computeVertexNormals();","this.copyB(L.b1, L.b0); this.smooth(); this.attr.needsUpdate = true; muki(this.g);"),
])
p=d+'/char.js'; s=open(p,encoding='utf8').read(); i=s.index('export class Cape') if 'export class Cape' in s else -1
assert i>0
s=s[:i]+"""// three の computeVertexNormals と同じ式を、配列のまま（布は毎コマなので）
function muki(g) { const I = g.index?.array, P = g.attributes.position.array, at = g.attributes.normal, N = at?.array; if (!I || !(N instanceof Float32Array)) return g.computeVertexNormals(); N.fill(0); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x = P[c] - P[b], y = P[c + 1] - P[b + 1], z = P[c + 2] - P[b + 2], u = P[a] - P[b], v = P[a + 1] - P[b + 1], w = P[a + 2] - P[b + 2], nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u; N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz; } for (let i = 0; i < N.length; i += 3) { const l = 1 / (Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; } at.needsUpdate = true; }
"""+s[i:]
open(p,'w',encoding='utf8').write(s)
r('engine.js',[
 ("      if (!this.half && this.scale > .86) this.setScale(.85, true); else if (!this.half && P !== 2) { this.half = 1; a.tr = Math.min(5, (a.tr ?? -1) + 1); a.w = 0; } else if",
  "      if (!this.half && this.scale > .86) this.setScale(.85, true); else if (!this.half && this.scale > .71 && !((a.tr ?? -1) >= 0)) this.setScale(.70, true); else if (!this.half && P !== 2) { this.half = 1; a.tr = Math.min(5, Math.max(1, (a.tr ?? -1) + 1)); a.w = 0; if (this.scale < .84 && !a.h1) { a.h1 = 1; this.setScale(.85, true); } } else if"),
 ("a.ok > 80 && (!a.t || now - a.t > 600000)) { a.n = 1; this.setScale(1, true); }","a.ok > 80 && (!a.t || now - a.t > 600000)) { if (this.scale > .8) a.n = 1; this.setScale(this.scale > .8 ? 1 : .85, true); }"),
 ("  //  4. 30枚も割る時だけ .70","  //  4. 30枚も割る時だけ .70") if False else ("使い古し","使い古し") if False else ("  // pref：0 自動、1 きれい（いつも30枚・細かさ1）","  // ★指への返りは枚数で決まる。.85 で60枚に届かない時は、30枚に落とす前に .70 で60枚を試す（一度だけ。だめなら .85 へ戻して30枚）\n  // pref：0 自動、1 きれい（いつも30枚・細かさ1）"),
])
r('game.js',[
 ("let odd = 0; const loop = now => { requestAnimationFrame(loop);","let odd = 0; const HZ9 = R.kz = { d: [], j: [] }, kz = (k, v) => { const L = HZ9[k]; L.push(v); if (L.length > 1800) L.splice(0, 600); }; const loop = now => { requestAnimationFrame(loop);"),
 ("if (document.hidden || held || hakariCyu) return; if (wakeK < 1)","if (document.hidden || held || hakariCyu) return; const j0 = performance.now(); if (wakeK < 1)"),
 ("R.render(P.pos, dt); if (O_('fps')) meter(raw);","R.render(P.pos, dt); if (mode === 'play' && raw < 2000) { kz('d', raw); kz('j', performance.now() - j0); } if (O_('fps')) meter(raw);"),
 ("  const ls0 = k =>","  /* 直前の30秒ほど：コマの間隔と、そのうち画面側の計算の時間（真ん中／九割／百に一つ） */ const hazumi = () => { const f = L => { const Q = [...L].sort((a, b) => a - b), q = p => Q[Math.min(Q.length - 1, Q.length * p | 0)].toFixed(0); return `${q(.5)}／${q(.9)}／${q(.99)}`; }; return R?.kz?.d.length > 60 ? `　間隔 ${f(R.kz.d)}ms　計算 ${f(R.kz.j)}ms` : ''; };\n  const ls0 = k =>"),
 ("${R.tier < 2 ? '　陰を省略' : ''}`","${R.tier < 2 ? '　陰を省略' : ''}${hazumi()}`"),
])
