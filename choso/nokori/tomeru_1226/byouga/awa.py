# 水ぎわの泡：太い白い網をやめ、千切れた泡へ。動きの無い溜まり水には泡を出さず、静かな面と濡れた縁だけにする。python3 awa.py <js>
#  溜まり水の見分け：まわり 24m の地面の、低い方から2割の高さ（E）を 8m ごとに持つ。水面が E より高い＝まわりの2割より広く水が在る＝波が立つ。潮の高さが変わっても同じ表で済む
import sys,pathlib
D=pathlib.Path(sys.argv[1]); p=D/'world.js'; s=p.read_text(); G=(pathlib.Path(__file__).parent/'awa.glsl').read_text().strip()
def r(a,b,n=1):
    global s
    if s.count(a)!=n: sys.exit(f'{s.count(a)} 個 {a[:90]}')
    s=s.replace(a,b)
r("new THREE.DataTexture(this.pondF, 1281, 1281, THREE.RedFormat)","new THREE.DataTexture(this._pf(), 1281, 1281, THREE.RGFormat)")
r("  // ---- 海と、大裂け目の別の海面\n","""  // pF の2つ目の欄：波の立つ高さ E（まわり 24m の、低い方から2割の地面。1目 1/32m、-4〜4m）。8m ごとに求め、4m の絵に写す
  _pf() { const F = this.pondF, A = this.pfA = new Uint8Array(F.length * 2); for (let i = 0; i < F.length; i++) A[i * 2] = F[i]; this._nagiAll(); return A; }
  // 20行ずつ、1コマに一切れ。求まるまでは全部を海として描く
  _nagiAll(f) { for (let j = 0; j < 641; j += 20) (this.job ??= []).push(() => this._nagi(j, j + 20)); this.job.push(() => { this.wu.pF.value.needsUpdate = true; f?.(); }); }
  _nagi(j0, j1) {
    const H = this.t.H, A = this.pfA, K = this.idx.yr / 65535, B = this.idx.yb, N = 641, O = this.nO ??= (() => { const L = []; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (i * i + j * j <= 9) L.push(i * 4 + j * 4 * 2561); return L; })(), S = new Float64Array(6);
    for (let j = j0; j < Math.min(N, j1); j++) for (let i = 0; i < N; i++) { const k = j * 4 * 2561 + i * 4, h = B + H[k] * K; let e = h > 7 ? 255 : 0; if (h <= 7 && h > -7 && i > 2 && j > 2 && i < N - 3 && j < N - 3) { S.fill(1e9); for (const o of O) { const v = H[k + o]; if (v >= S[5]) continue; let q = 5; while (q && S[q - 1] > v) { S[q] = S[q - 1]; q--; } S[q] = v; } e = clamp(Math.round((B + S[5] * K + 4) * 32), 0, 255); } const u = (j * 2 * 1281 + i * 2) * 2 + 1; A[u] = e; if (i < N - 1) A[u + 2] = e; if (j < N - 1) { A[u + 2562] = e; if (i < N - 1) A[u + 2564] = e; } }
  }
  // 0＝溜まり水、1＝波の立つ海
  nami9(x, z, y = this.tide) { const i = clamp(Math.round((x + 2560) / 4), 0, 1280), j = clamp(Math.round((z + 2560) / 4), 0, 1280), v = clamp((y - (this.pfA[(j * 1281 + i) * 2 + 1] / 32 - 4) + .05) / .4, 0, 1); return v * v * (3 - 2 * v); }
  // ---- 海と、大裂け目の別の海面
""")
r("this.job.push(() => { this.life?.renew(); this.onWhole?.(); });","this._nagiAll(() => { this.life?.renew(); this.onWhole?.(); });")
r("      vec3 nami(vec2 p,float px){","// 泡：細かい粒の集まり。前縁ほど詰まり、後ろへ千切れて消える。lace は粒の境で、目の前だけに使う。ed＝前縁からの横の距離（m）\n"+G+"\n      vec3 nami(vec2 p,float px){")
r("vec3 n=vec3(0.,1.,0.); float am=mix(1.,.40,max(arena,basin*.6))","float op=arena>.5?0.:basin>.5?.7:inn?smoothstep(-.05,.35,w.y+4.-texture2D(pF,((w.xz+2560.)*.25+.5)/1281.).g*7.969):1.; vec3 n=vec3(0.,1.,0.); float am=mix(1.,.40,max(arena,basin*.6))*(arena>.5?1.:mix(.30,1.,op))")
r("(.62+.38*sin(t*.55+n0*5.)), r1=","(.62+.38*sin(t*.55+n0*5.))*op, r1=")
i=s.index(" r1=1.-abs(vn(w.xz*2.3"); j=s.index("float edge=smoothstep(-.03",i); s=s[:i]+" ph=sd*.62+t*.16+n0*1.3, far=(1.-smoothstep(.10,.7+.6*n0+pw*.8,sd))*.34, aw=0.;\n          if(kd*op>.01){ aw=awa(w.xz,ed,pw,t); float ln=smoothstep(.40,.5,abs(fract(ph)-.5))*(1.-smoothstep(1.,3.4,sd)); if(ln>.01) aw=max(aw,ln*.45*smoothstep(.52,.68,vn(w.xz*4.3+t*.05)*.5+vn(w.xz*13.)*.32+vn(w.xz*31.)*.18)); }\n"+s[j:]
i=s.index("          float edge=smoothstep(-.03") if "          float edge=smoothstep(-.03" in s else s.index("float edge=smoothstep(-.03"); j=s.index("fo=mix(far,max(max(edge*.85,back*.62),ln),kd)",i); s=s[:i]+"          "+s[j:]
r("fo=mix(far,max(max(edge*.85,back*.62),ln),kd)*","fo=mix(far,aw,kd)*op*")
r("al=max(al,.16*kd*smoothstep(-.02,.05,ed));","al=max(al,.16*kd*mix(.4,1.,op)*smoothstep(-.02,.05,ed));")
p.write_text(s); print('できた 泡')
