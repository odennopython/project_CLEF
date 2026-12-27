# 外套が翼になる帆：glide.js を書き換える
import sys
d=sys.argv[1]; p=d+'/glide.js'; s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    if s.count(a)!=n: print('× glide',s.count(a),a[:80]); return
    s=s.replace(a,b)
def cut(a,b,x):
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+x+s[j:]
r("// 滑空：難破船の帆布と鯨の骨の凧。落ちている時に回避で広げ、もう一度で畳む。","// 滑空：外套が背で三角の翼になる。落ちている時に跳ぶ釦で広げ、もう一度で畳む。")
r("import { THREE } from './engine.js';","import { THREE } from './engine.js';\nimport { KATA, katamuki } from './anim/glide.js';")
cut("  // 帆を手の上へ。","  show(P, dt) {","  // 翼を背へ。外套は、翼が開いている間は消える（同じ布が形を変えたように見せる）。畳む時は 0.18 秒で戻る\n")
r("if (!this.k) { m.visible = false; return; }","const cp = P.cape?.m; if (cp && (this.k > .3) !== !!this.kie) { this.kie = this.k > .3; cp.visible = !this.kie; if (!this.kie) P.cape.first = true; } if (!this.k) { m.visible = false; return; }")
cut("m.position.set(P.pos.x, P.pos.y + 2.12, P.pos.z);"," m.userData.t.value += dt;","{ const { rx, rz } = katamuki(L.bank, L.pitch, g ? P.glN ?? 0 : 0); m.position.set(P.pos.x + Math.sin(P.face) * KATA.z, P.pos.y + KATA.y, P.pos.z + Math.cos(P.face) * KATA.z); m.rotation.set(rx, P.face, rz, 'YXZ'); m.scale.set(.30 + .70 * e, .6 + .4 * e, .5 + .5 * e); }")
cut("// 帆：海を飛ぶ鱝","function hoGeo() {","""// 翼：外套そのもの（オーナー、2026-12-27「グライダーは怪盗キッドのような形態を想定しています」＝外套が背で三角の翼に変わる形。前は鱝の翼を棒でぶら下げていた）
// 首の付け根から放射状に骨が開き、布が張る。幅 5m、上は外套の深紅、裏は骨色の裏地、裾に細い金の縫い。絵も形のファイルも持たず、ここで作る
const RIB = 3, FAI = 1.152, NZ = .06; // 片側の骨の間の数、開く角（中心から前の縁まで 66度）、付け根の前後
const nagasa = u => (1.50 + 1.25 * u ** 1.3) * (1 - .12 * Math.abs(Math.sin(Math.PI * RIB * u)) ** .8); // 骨ごとの長さ。骨の間は、裾がえぐれる
const wing = (s, t) => { const u = Math.abs(s), f = s * FAI, L = nagasa(u) * t; return [Math.sin(f) * L, t * (.27 * Math.sin(Math.PI * u ** .9) + .13 * u) + .075 * Math.abs(Math.sin(Math.PI * RIB * u)) * Math.sin(Math.PI * Math.min(1, t * .92)) * (.3 + t) - .05 * t * t, NZ - Math.cos(f) * L]; };
""")
r("V(a, [.55 + .45 * Math.min(1, ribs * 2.2 + .15), Math.abs(s), t, .5], 0, [a[0], a[2]], n);","V(a, [.55 + .45 * Math.min(1, ribs * 2.2 + .15), Math.abs(s), t, .5], 0, [a[0], a[2]], n);")
cut("  for (const g of [-1, 1]) { tube(R9(22,","  const g = new THREE.BufferGeometry()","""  for (const g of [-1, 1]) { tube(R9(20, k => on(g, .02 + k * 1.02, 0)), .026, .009, 1); for (let i = 1; i < RIB; i++) tube(R9(12, k => on(g * i / RIB, .03 + k * .99)), .015, .005, 1); // 前の縁と、放射の骨
    tube(R9(5, k => [g * (.655 + .05 * k - .10), -.035, -.235 - .02 * k + .04]), .017, .017, 3, null, 8); } // 握りの巻き布
  tube(R9(12, k => on(0, .03 + k * .985, .012)), .024, .010, 1); tube(R9(9, k => { const a = (k - .5) * 2.5; return [Math.sin(a) * .17, .015, NZ + .02 + Math.cos(a) * .05 - .05]; }), .030, .030, 3, null, 8); // 背骨と、首の襟
""")
cut("  if(id==0){","  else if(id==1){","""  if(id==0){ float U=vK.y, V=vK.z, rb=abs(sin(3.14159*${RIB}.*U)), up=gl_FrontFacing?0.:1.; float fo=.5+.5*sin(U*75.4+n1*2.2), hd=smoothstep(.05,.45,V)*(1.-smoothstep(.55,1.,V)*.5); // 襟から裾へ走る布の襞
    vec3 so=mix(vec3(.128,.0125,.0118),vec3(.060,.0085,.0095),smoothstep(.25,1.,V+.25*(n1-.5)))*(.80+.32*fo*hd), ur=vec3(.250,.222,.178)*(.78+.26*fo*hd)*mix(1.,.80,smoothstep(.6,1.,V)); c=mix(ur,so,up);
    float hem=smoothstep(.962,.970,V)*step(U,.995), pi=smoothstep(.925,.930,V)*smoothstep(.945,.940,V); c=mix(c,vec3(.160,.104,.036)*(.5+.8*step(.45,fract(vQ.x*34.))),hem*.92); c=mix(c,vec3(.150,.100,.038),pi*.7*up); c*=(1.+dt.r*.45)*(.86+.28*n2)*mix(.66,1.,smoothstep(.0,.14,rb)); hh=dt.r*.0005+(n1-.5)*.006+fo*hd*.0035; rg=mix(.80,.50,hem); thru=.40*mix(.3,1.,smoothstep(.0,.2,rb)); }
""")
r("sin(tk.y*15.7)","sin(tk.y*9.42)"); r("pow(abs(position.x)/2.7,1.8)*2.2","pow(abs(position.x)/2.5,1.8)*1.5")
r("m.position.set(0, -.12, .06); m.rotation.x = .30; /* 前下がり：後ろの目から、上の面と紋が見える */ ","")
open(p,'w',encoding='utf8').write(s)
import shutil,os
shutil.copy(os.path.dirname(os.path.abspath(__file__))+'/glide_pose.js',d+'/anim/glide.js')
p=d+'/anim/climb.js'; s=open(p,encoding='utf8').read()
r("X.nr = lerp(X.nr ?? 0, nr, dmp(.06, dt)); const p = glidePose","f.glN = X.nr = lerp(X.nr ?? 0, nr, dmp(.06, dt)); const p = glidePose")
r("pole: v(h.g * .9, -.35, .15), F: v(-h.g * .05, .75, .55).normalize(), Pm: v(0, -.55, .8).normalize()","pole: v(h.g * .3, -.9, -.25), F: v(h.g * .30, .62, .72).normalize(), Pm: v(0, -.62, .78).normalize()")
r("E.set(l.pt, h.g * .12, 0, 'YXZ')), pole: v(h.g * .22, .1, 1), tb: 0","E.set(l.pt, h.g * .03, 0, 'YXZ')), pole: v(h.g * .06, .1, 1), tb: 0")
open(p,'w',encoding='utf8').write(s)
