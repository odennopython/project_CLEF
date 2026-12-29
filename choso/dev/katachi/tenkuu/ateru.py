#!/usr/bin/env python3
"""天空の都を本体につなぐ当て布。使い方：ateru.py <js の入った所（組み立て前の choso/dev の写し）>
決まった文字列を一度だけ置き換える。見つからない・二つ以上ある時は止まる。中身の説明は js/tenkuu/tsunagi.md"""
import sys, pathlib
D = pathlib.Path(sys.argv[1]); F = {}
def nao(f, a, b, n=1):
    s = F.get(f) or (D / f).read_text()
    if s.count(a) != n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f] = s.replace(a, b)
E = 'js/engine.js'
# 1 都の中だけ立つ印 uTk（x＝1 で都、yz＝影の図の左上、w＝都の 0m の高さ）
nao(E, 'export const G = { uShade: { value: null },', 'export const G = { uTk: { value: new THREE.Vector4(0, 0, 0, 0) }, uShade: { value: null },')
nao(E, 'const vec3 SUN = ${V(SUN)};\n', 'const vec3 SUN = ${V(SUN)}; uniform vec4 uTk;\n')
# 2 空の色：都では、地平が金、天頂が深い青
nao(E, '  vec3 c=mix(hor,vec3(.095,.158,.245),1.-exp(-y*2.9));\n', '''  if(uTk.x>.5){ float o=dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5; vec3 h=mix(vec3(.50,.40,.40),vec3(1.10,.72,.36),o*o)+vec3(.55,.30,.10)*pow(s,3.), m=mix(vec3(.20,.25,.38),vec3(.40,.36,.36),o*o); vec3 q=mix(mix(h,m,1.-exp(-y*5.2)),vec3(.050,.092,.185),1.-exp(-y*y*3.4-y*.55)); return q+vec3(1.,.66,.32)*(pow(s,6.)*.16+pow(s,22.)*.40+pow(s,140.)*1.1); }
  vec3 c=mix(hor,vec3(.095,.158,.245),1.-exp(-y*2.9));\n''')
# 3 雲の影と空気
nao(E, 'float cloudSun(vec3 w){ return ', 'float cloudSun(vec3 w){ if(uTk.x>.5) return 1.-.42*cloudAt(w.xz*.55); return ')
nao(E, 'vec3 applyFog(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float y=cameraPosition.y, a=fogDensity;\n', '''vec3 applyFog(vec3 c,vec3 w){ vec3 r=w-cameraPosition; float L=length(r); vec3 d=r/L; float y=cameraPosition.y, a=fogDensity;
  if(uTk.x>.5){ float s=max(dot(d,SUN),0.), b=slab(y-uTk.w+34.,d.y,L,1./30.)*.0060+slab(y-uTk.w+34.,d.y,L,1./210.)*.00085; float e=L*.00013; e*=e; vec3 T=exp(-(b*vec3(.86,1.,1.16)+vec3(e))); vec3 h=atmos(normalize(vec3(d.x,max(d.y,.03)+.02,d.z))); vec3 S=mix(vec3(.46,.40,.40),h,.72)+vec3(1.,.66,.34)*(pow(s,3.)*.16+pow(s,12.)*.30); return c*T+S*(1.-T); }
''')
# 4 日の当たり：都では、焼いた影の高さ（2m 刻み）と、いつもの動く影の図を混ぜる。uShade の枠を都の図と差し替えて使う（絵の枠は増やさない）
nao(E, 'float wetLine(float y){ ', 'float wetLine(float y){ if(uTk.x>.5) return -99.; ')
nao(E, 'float sunVis0(vec3 w,vec3 n){\n', '''vec2 gTk=vec2(-1.); vec2 tkU(vec3 w){ return (w.xz-uTk.yz)/vec2(1536.,1280.); }
float sunVis0(vec3 w,vec3 n){
  if(uTk.x>.5){ float h=texture2D(uShade,tkU(w+n*.4)).r+uTk.w, a=smoothstep(-1.6,2.6,w.y-h); if(uMidC.w<.5) return a; float k=smoothstep(uMidC.w,uMidC.w*.86,max(abs(w.x-uMidC.x),abs(w.z-uMidC.z)))*step(abs(w.y-uMidC.y),130.); if(k<=0.) return a; vec3 p=(uMidM*vec4(w+n*.22,1.)).xyz; vec2 o=vec2(.65/2048.); float m=.25*(texture(uMid,vec3(p.xy+vec2(-o.x,-o.y)*1.4,p.z))+texture(uMid,vec3(p.xy+vec2(o.x*1.7,-o.y),p.z))+texture(uMid,vec3(p.xy+vec2(-o.x,o.y*1.7),p.z))+texture(uMid,vec3(p.xy+o*1.2,p.z))); return mix(a,m,k); }
''')
# 5 空と石からの返り：建物は点に焼いた値（gTk）、人や物は床の図の値
nao(E, 'vec3 giLight(vec3 w,vec3 n,vec3 r){ ', '''vec3 giLight(vec3 w,vec3 n,vec3 r){ if(uTk.x>.5){ vec2 q=gTk.x>=0.?gTk:texture2D(uShade,tkU(w)).ba; float k=q.x*q.x, b=q.y*q.y; giOcc=clamp(q.x*1.1,0.,1.); vec3 e=normalize(vec3(SUN.x,.25,SUN.z)); vec3 E=3.14159*(mix(vec3(.40,.46,.62),vec3(.66,.52,.42),clamp(dot(n,e)*.5+.42,0.,1.))*(k*1.12+.10*q.x)*(.66+.34*n.y)*1.35+vec3(1.,.74,.50)*b*2.5*(1.-.25*n.y)+vec3(.045,.043,.050));
#ifdef FIG
  vec3 vd=normalize(cameraPosition-w); float rm=pow(1.-clamp(dot(n,vd),0.,1.),2.6), g=dot(E,vec3(.3,.6,.1)); E+=vec3(.66,.58,.54)*(.62+.38*n.y*n.y)*exp(-g*1.3)*.95+SKYL*rm*(.6+2.*k);
#endif
  return E; } ''')
# 6 都の質感（tk_…）は、都の置き場から。半分の写しは持たない
nao(E, "const f = s => url(`assets/tex/${half ? 'h/' : ''}${q}_${s}.webp`);", "const f = s => url(q.startsWith('tk_') ? `assets/tenkuu/tex/${q.slice(3)}_${s}.webp` : `assets/tex/${half ? 'h/' : ''}${q}_${s}.webp`);")
nao(E, "if (!q) continue; const half = !LS.booted || LS.fast;", "if (!q) continue; const half = (!LS.booted || LS.fast) && !q.startsWith('tk_');")
G = 'js/game.js'
nao(G, "import { Kyozou, narabe } from './kyozou.js';", "import { Kyozou, narabe } from './kyozou.js'; import { Tenkuu } from './tenkuu/tenkuu.js';")
nao(G, 'KY = new Kyozou(W, R);', "KY = new Kyozou(W, R); W.tk = new Tenkuu({ ctx, W, R, A, S, cam, save: () => save(), get P() { return P; }, get T() { return T; }, get mode() { return mode; }, set mode(v) { mode = v; }, get foes() { return foes; }, get arena() { return arena; }, get boss() { return boss; }, maku, tip: (...a) => tip(...a), after: (t, f) => after(t, f), clearFoes: () => clearFoes(), tojiru: () => { if (P.gl) GL.close(P); }, yobi: () => { CK.n = -1; }, renew: () => renew(), hurtMe: (...a) => hurtMe(...a), kai: KAKUNIN, big: (...a) => big(...a) });")
nao(G, "if (KY && (KY.t9 = (KY.t9 ?? 0) + 1) % 20 === 1) KY.tick(P.pos);", "if (KY && (KY.t9 = (KY.t9 ?? 0) + 1) % 20 === 1) KY.tick(P.pos); if (W.tk) mamo('天空', () => W.tk.tick(dt, T));")
# 地図：上（北）へ広げ、都を描く
Q = 'js/map.js'
nao(Q, 'cx = lim(cx, w / 2 / z); cy = lim(cy, h / 2 / z); }', 'cx = lim(cx, w / 2 / z); if (W.tk) { const a = -3900 + h / 2 / z, b = 2560 - h / 2 / z; cy = a > b ? (a + b) / 2 : Math.max(a, Math.min(b, cy)); } else cy = lim(cy, h / 2 / z); }')
nao(Q, 'const zmin = h / 5120 * .94,', 'const zmin = h / (W.tk ? 6460 : 5120) * .96,')
nao(Q, "    if (o.kaizu) { const k = shiroji(", "    W.tk?.ezu(x, X, Y, z, w, h, ask, o);\n    if (o.kaizu) { const k = shiroji(")
# 都では、台の上の者（y を持つ者）の屋根の有無を、その高さで見る（低い所から見ると、いつも屋根の下になり、近づくまで現れない）
nao('js/seki.js', "const y = e.d.y ?? W.raw", "const y = e.d.y !== undefined && e.z < -2590 ? W.raw(e.s.x, e.s.z) + e.d.y : e.d.y ?? W.raw")
for f, s in F.items(): (D / f).write_text(s)
print('当てた', len(F), 'ファイル')
