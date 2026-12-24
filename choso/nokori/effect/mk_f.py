# 最初の便：土台（kemuri.js）と、土煙・水しぶき・粉の置き換え、ゆがみ
import sys,os,shutil,subprocess
o,K=sys.argv[1:3]; os.makedirs(o,exist_ok=True); H=os.path.dirname(os.path.abspath(__file__)); S34=H+'/../shitsukan34'
subprocess.check_call([sys.executable,S34+'/mk_w.py',o,K]); shutil.copy(H+'/js/kemuri.js',o+'/kemuri.js')
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:100]); return s.replace(a,b)
E=open(o+'/engine.js').read()
E=sub(E,"const layerJob = (q, half, pri, tag)","""/** 煙と炎の動く絵（1024²、4成分）を、EAC RG11 の2枚ずつの層にして渡す */
export async function fxSheets(names) {
  const comp = canComp(RR), R = await Promise.all(names.map(n => { const src = [url(`assets/fx/${n}.webp`)]; return texJob([{ kind: 'n', src, a: 3, b: 0 }, { kind: 'n', src, a: 1, b: 2 }], comp, 0, 1); })), P = R.flat(), w = P[0].w, h = P[0].h, cat = i => { const l = P[0].L[i].length, d = new Uint8Array(l * P.length); P.forEach((p, k) => d.set(p.L[i], l * k)); return d; };
  const t = comp ? new THREE.CompressedArrayTexture(P[0].L.map((_, i) => ({ data: cat(i), width: Math.max(1, w >> i), height: Math.max(1, h >> i) })), w, h, P.length, THREE.RG11_EAC_Format, THREE.UnsignedByteType) : new THREE.DataArrayTexture(cat(0), w, h, P.length);
  if (!comp) { t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.generateMipmaps = true; } t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.onUpdate = () => { t.onUpdate = null; if (comp) for (const m of t.mipmaps) m.data = null; else t.image = { width: w, height: h, depth: P.length, data: null }; t.source.dataReady = false; }; t.needsUpdate = true; return t;
}
const layerJob = (q, half, pri, tag)"""); open(o+'/engine.js','w').write(E)
M=open(K+'/game.js').read()
M=sub(M,"import { Kizu, naka } from './kizu.js';","import { Kizu, naka } from './kizu.js';\nimport { Particles } from './kemuri.js';")
a=M.index("// ---------- 粒 ----------"); b=M.index("let KZ; const spark"); M=M[:a]+"// ---------- 粒（煙・土煙・水しぶきは kemuri.js）----------\n"+M[b:]
a=M.index("dust = (p, n = 16, s = 1) => FX.burst("); b=M.index("function wetAt(p)"); M=M[:a]+"dust = (p, n = 16, s = 1) => FX.dust(p, n, s), splash = (p, n = 8, s = 1) => FX.splash(p, n, s);\n"+M[b:]
M=sub(M,"  FX.step(dt); KZ.step(rd);","  FX.on ||= mode === 'play'; FX.step(dt); KZ.step(rd);")
M=sub(M,"FX = new Particles();","FX = new Particles(R, W, wetAt);")
a=M.index("function glow(c) { const s"); b=M.index("\n",a); M=M[:a]+"const glow = k => FX.tama(k); // 残響と品：地面の灰と塩が寄り集まる（kemuri.js）"+M[b:]
M=sub(M,"glow([1.2, 3.2, 3.6])","glow('soul')"); M=sub(M,"glow(it.kind === 'echo' ? [2.4, 2, 1.3] : [3, 2.1, 1])","glow(it.kind)")
M=sub(M,"calmNow(), b);","calmNow(), b); if (GD.su) FX.kaze(P.pos, GD.su.d.value, GD.k, dt);")
M=sub(M,"else dust(P.pos, 5, .6); return; }","return; }")
M=sub(M,"  FX.on ||= mode === 'play'; FX.step(dt);","  FX.on ||= mode === 'play'; if (!mount?.riding) FX.ashi(P); for (const f of foes) if (!f.dead && !f.hid && near(f, P) < 16) FX.ashi(f); FX.step(dt);")
M=sub(M,"if (w) splash(this.pos, 5, this.sc); }","if (sp > 3.1 && d < 18 || w) { const s = Math.sin(this.face), c = Math.cos(this.face), q = this.ft9 = -(this.ft9 ?? 1); FX.keri({ x: this.pos.x + c * .09 * q - s * .12, y: this.pos.y, z: this.pos.z - s * .09 * q - c * .12 }, this.face + Math.PI, Math.min(1.3, (w ? .45 : .30) + sp * .045) * (this.sc ?? 1)); } }")
open(o+'/game.js','w').write(M)
# 導きの風（草とマントもなびく）を重ねる
for n in ['guide.js','flora.js','char.js']: shutil.copy(K+'/'+n,o+'/'+n)
g=open(S34+'/mk_g.py').read().replace('"!!P.cl || !!P.gl || !!P.c, calmNow(), b);"','"!!P.cl || !!P.gl || !!P.c, calmNow(), b);"'); subprocess.check_call([sys.executable,S34+'/mk_g.py',o,K,'--kasane'])
G_=open(o+'/guide.js').read(); i=G_.index("const o = this.str = new THREE.Mesh(g, m);"); j=G_.index("scene.add(o);",i); G_=G_[:j]+"/* 粉と薄い煙は kemuri.js の kaze が出す。ここは向きと強さだけ */"+G_[j+len("scene.add(o);"):]; open(o+'/guide.js','w').write(G_)

# 焚き火と煙（life.js）：絵が届くまでは前の描き方のまま
L=open(K+'/life.js').read()
L=sub(L,"import { WIND as GUST } from './flora.js';","import { SHEET, SHEETOK, CELL, FOUR, HI } from './kemuri.js';\nimport { WIND as GUST } from './flora.js';")
L=sub(L,"uLow: G.uLow, uAir: G.uAir }, vertexShader: `attribute vec4 A,B,C; uniform float t; varying vec2 v; varying vec4 q; varying vec3 w; varying float ty;","uLow: G.uLow, uAir: G.uAir, uK: SHEET, uKo: SHEETOK, uSun: { value: SUN9 } }, vertexShader: `attribute vec4 A,B,C; uniform float t,uKo; uniform vec3 uSun; varying vec2 v; varying vec4 q; varying vec3 w,vL; varying float ty;")
L=sub(L,"import { SHEET, SHEETOK","import { SUN as SUN9 } from './engine.js';\nimport { SHEET, SHEETOK")
L=sub(L,"void main(){ float k=B.y, sd=B.x, l;","void main(){ vL=vec3(0.,1.,0.); float k=B.y, sd=B.x, l;")
L=sub(L,"float a=sd*30.+t*(h(sd)-.5)*.5; p=mat2(cos(a),sin(a),-sin(a),cos(a))*p; vec3 f=normalize(cameraPosition-o); r=normalize(cross(u,f)); u=cross(f,r);","float a=uKo>.5?(h(sd)-.5)*1.3+t*(h(sd+5.)-.5)*.12*l:sd*30.+t*(h(sd)-.5)*.5; if(uKo>.5) sz*=1.5; vec3 f=normalize(cameraPosition-o); r=normalize(cross(u,f)); u=cross(f,r); vL=vec3(dot(uSun,r*cos(a)+u*sin(a)),dot(uSun,u*cos(a)-r*sin(a)),dot(uSun,f)); p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;")
L=sub(L,"else if(k<2.5){ l=fract(t*B.w+sd);","else if(k<2.5&&uKo>.5){ if(C.x>2.5){ gl_Position=vec4(2.,2.,2.,1.); return; } float s1=C.x<.5?1.:.66; o+=r*(C.x<.5?0.:C.x<1.5?-.30:.28)*sz; sz*=2.3*s1; o.y+=sz*.36; p.x*=C.x>.5&&C.x<1.5?-1.:1.; p.x+=.05*sin(t*1.7+sd*9.)*(p.y+.5); q=vec4(mod(t*26.*(C.x<.5?1.:1.15)+sd*64.,64.),1.,sd,0.); }\n        else if(k<2.5){ l=fract(t*B.w+sd);")
L=sub(L,"fragmentShader: `varying vec2 v; varying vec4 q; varying vec3 w; varying float ty; uniform float t,fogDensity; uniform vec4 uLow,uAir; ${ATMOS} ${FOG}","fragmentShader: `varying vec2 v; varying vec4 q; varying vec3 w,vL; varying float ty; uniform float t,fogDensity,uKo; uniform vec4 uLow,uAir; uniform highp sampler2DArray uK; ${ATMOS} ${FOG} ${CELL} ${FOUR} ${HI}")
L=sub(L,"        if(ty<1.5){ if(d>1.) discard;","""        if(uKo>.5&&ty<1.5){ float f=pow(q.x,.85)*63.; vec4 k0=mix(cell(v,0.,floor(f)),cell(v,0.,min(floor(f)+1.,63.)),fract(f)); float a=k0.r*q.y*(ty<.5?1.15:.40); if(a<.004) discard; vec3 c=(ty<.5?mix(vec3(.11,.105,.10),vec3(.30,.30,.30),q.x):vec3(.55,.57,.60))*(vec3(4.7,2.8,1.5)*four(k0,normalize(vL))*.40*cloudSun(w)+vec3(.50,.58,.68)*(.35+.55*k0.a)); gl_FragColor=vec4(applyFog(c,w)*a,a); }
        else if(uKo>.5&&ty<2.5){ vec4 k0=mix(cell(v,1.,floor(q.x)),cell(v,1.,mod(floor(q.x)+1.,64.)),fract(q.x)); float h=k0.g*k0.r; if(k0.r<.004) discard; gl_FragColor=vec4(hiC(h)*2.3,k0.r*.30); }
        else if(ty<1.5){ if(d>1.) discard;""")
L=sub(L,"put(s.x, y, s.z, d.s ?? .5, sd, 2, 0, 1.15 + .5 * h1(i));","put(s.x, y, s.z, d.s ?? .5, sd, 2, 0, 1.15 + .5 * h1(i), i);")
open(o+'/life.js','w').write(L)
# 灯持ちの火（shirushi.js）：まるい光の板をやめ、燃える炎に。人魂に見せない
S=open(K+'/shirushi.js').read()
a=S.index("{ const s = cl(d * .034, 1.5, 4.2)"); e="o.s.material.opacity = .75 * Math.min(1, k * w);"; b=S.index(e,a)+len(e)
S=S[:a]+"o.s.visible = !ctx.FX.ok; if (ctx.FX.ok && d < 170) { const s = cl(d * .017, .62, 2.1) * (.5 + .5 * k), e = ctx.R.cam?.matrixWorld.elements, side = e ? vx * e[0] + vz * e[2] : 0; pa.y -= BALL * .8; ctx.FX.hi(o, pa, s, [2.6, .42, .10], Math.min(1, .35 + k * w * .75), cl(side * .16, -.7, .7)); } "+S[a:b]+S[b:]
open(o+'/shirushi.js','w').write(S)

# 血・火花・粉（kizu.js）：飛沫の絵・当たった光・ゆがみを重ねる
Z=open(K+'/kizu.js').read()
Z=sub(Z,"// ---------- 飛ぶ物 ----------","// 光を受ける物の色（kemuri.js の飛沫と粉に使う）\nconst ALB = { niku: [.044, .0032, .0025], shio: [.62, .63, .61], koori: [.64, .73, .80], kara: [.36, .37, .34], doro: [.115, .085, .058], ki: [.22, .18, .11], sumi: [.016, .016, .024], tetsu: [.20, .18, .16], hai: [.10, .095, .09], ishi: [.36, .33, .29] };\n// ---------- 飛ぶ物 ----------")
Z=sub(Z,"big = 1 + lv * .22; let j = 0;","big = 1 + lv * .22, X = this.fx, al9 = ALB[k] ?? ALB.ishi; let j = 0; if (X && num > 6) { if (q.liq && (q.few ?? 1) > .24) X.chi(p, a.copy(d).multiplyScalar(.85).addScaledVector(n, .22).addScaledVector(UP, .12).normalize().clone(), al9, big * (q.few ? .8 : 1.05), q.mist ? 1 : 0); if (q.dust || q.chip) X.kona(p, a.copy(d).multiplyScalar(.6).addScaledVector(n, -.5).clone(), al9, big * (q.dust ? 1 : .6)); if (q.fire > .3) X.hikari(p, [1, .58, .24], 7 * big, 3, .11); }")
Z=sub(Z,"  line(p, d, len, k = 1) {","  line(p, d, len, k = 1) { this.fx?.yugami(p, .25, .75 + .5 * k, .0065 * k, .16);")
Z=sub(Z,"spark(p, num = 14) { if (!p) return;","spark(p, num = 14) { if (!p) return; this.fx?.hikari(p, [1, .60, .26], 5 + num * .28, 3.4, .12); if (num > 9) this.fx?.kona(p, UP, [.30, .27, .24], .7);")
Z=sub(Z,"m.xy-=ax*(hl-w); if(ty==4.)","m.xy-=ax*(hl-w); if(ty==5.) m.xy+=ax*hl*.86; if(ty>=4.)"); Z=sub(Z,"w=max(aP.w,px*.62), L=length(s.xy);","w=max(aP.w,px*(ty==3.?.95:.62)), L=length(s.xy); if(ty==5.) w=max(w,L*.30);")
Z=sub(Z," else { float t=1.-u*u; a=pow("," else if(vT>4.5){ float X=(u+.86)*vR, R=length(vec2(X,v)), g=atan(v,X), s=n1(vec2(g*13.+vS*50.,vS*19.))*.55+n1(vec2(g*37.+vS*31.,3.))*.45, E=1.86*vR; a=smoothstep(.46,.80,s)*smoothstep(s*1.35*E,0.,R)*smoothstep(.70,.05,abs(g))*.9+exp(-R*R*(120.+160.*s))*1.6; a*=smoothstep(1.,.72,abs(v))*smoothstep(1.,.6,u); c*=mix(1.,.45,smoothstep(.0,.7*E,R)); op=0.; }\n else { float t=1.-u*u; a=pow(")
Z=sub(Z,"q.d * e); if (q.t !== 4) {","q.d * e); if (q.t < 4) {"); Z=sub(Z,"s = q.t === 4 ? 1 : q.st","s = q.t >= 4 ? 1 : q.st"); Z=sub(Z,"q.t === 4 ? q.r * (.35 + .65 * k) : q.r;","q.t >= 4 ? q.r * (.35 + .65 * k) : q.r;"); Z=sub(Z,"q.al * (q.t === 4 ? k * k","q.al * (q.t >= 4 ? k * k"); Z=sub(Z,"const e = t === 4 || t === 2","const e = t >= 4 || t === 2")
Z=sub(Z,"  blood(p, d, num = 18, k = 'niku') {","""  /** 弾いた瞬間。e 相手の刃の向き（切っ先へ）、o 力の抜ける向き。火花は当たった点から刃に沿って裂け、根もとに 0.05 秒だけ光が開く */
  hajiki(p, e, o, k = 1) {
    if (!p) return; const y0 = this.W.ground?.(p.x, p.z, p.y) ?? -1e9; for (const s of [1, -1]) this.add(p, a.copy(e).multiplyScalar(s > 0 ? .15 * k : -.11 * k).addScaledVector(o, .05 * k), 5, .035 * k, [3.2, 2.0, .9], .040, { g: 0, d: 0, st: 1 });
    for (let i = 0, n = Math.round(38 * k); i < n; i++) { const s = i % 9 !== 4 ? 1 : -.7, far = i % 9 === 0, w = far ? .6 : .24; a.copy(e).multiplyScalar(s).addScaledVector(o, .34).addScaledVector(UP, .06).add(b.set(rnd(-1, 1), rnd(-.8, 1), rnd(-1, 1)).multiplyScalar(w)).normalize().multiplyScalar(far ? rnd(3, 7) : rnd(5, 15)); this.add(c.copy(p).addScaledVector(a, rnd(.010, .052)), a, 3, rnd(.0024, .0056), i % 3 ? [5.2, 2.2, .6] : [9, 6, 3], far ? rnd(.30, .55) : rnd(.07, .20), { d: 2.6, st: .032, bo: 1, y0 }); }
    this.fx?.hikari(p, [1, .66, .36], 11 * k, 3, .07); this.fx?.yugami(p, .15, .9, .010, .14);
  }
  /** 致命の突き。at 相手の胸、B 主人公の体。切っ先の抜けた側から中身が出て、剣を抜く時（step）に傷から抜ける向きへもう一度出る */
  tsuki(f, at, B, me, k0 = 1) {
    const k = naka(f), e = new V3().subVectors(B.tip, B.grip).normalize(), sc = cl(f.sc ?? 1, .7, 2.2), g = B.grip.clone().addScaledVector(e, Math.max(.3, c.subVectors(at, B.grip).dot(e))); if (g.distanceTo(at) > .45 * sc) g.copy(at); /* 傷は、刃の筋の上に */ const m9 = this.mark(f.body, g, e, e, 2, k, f), w = m9 && m9.distanceTo(g) < .30 * sc ? g.clone().addScaledVector(e, Math.min(0, c.subVectors(m9, g).dot(e))) : g.clone().addScaledVector(e, -.12 * sc); const q = w.clone().addScaledVector(e, .30 * sc); this.burst(q, e, ZERO, Math.round(34 * k0), k, 1); const h = f.body.b?.hips; f.body.wp?.('chest', c); /* 傷は腰の骨に付け、腹の高さへ下げる（体が折れても、傷から出る） */ this.nk = { f, k, e, P: me, c: me.c, B, h, o: h ? h.worldToLocal(w.clone()) : w.clone().sub(c), dy: h ? (w.y - h.getWorldPosition(new V3()).y) * .5 : 0, t: 0, k0, b: B.tip.clone(), on: 0 };
  }
  nuku(dt) {
    const q = this.nk; q.t += dt; if (q.P.c !== q.c || q.t > 1.6) { this.nk = null; return; } const w = q.h ? q.h.localToWorld(q.o.clone()).add(new V3(0, -q.dy, 0)) : q.f.body.wp('chest', new V3()).add(q.o), s = a.subVectors(q.B.tip, w).dot(q.e), v = new V3().subVectors(q.B.tip, q.b), u = -v.dot(q.e); q.b.copy(q.B.tip); if (s > .06) q.on = 1; if (q.t < .30 || !dt) return;
    const d = v.lengthSq() > 1e-4 ? v.normalize().multiplyScalar(.7).addScaledVector(q.e, -.45).normalize() : v.copy(q.e).multiplyScalar(-1); if (s < .04 || q.t > 1.35) { this.nk = null; this.burst(w, d, ZERO, Math.round((q.on ? 62 : 40) * q.k0), q.k, 2); } else if (u > .012) this.burst(w, d, ZERO, Math.round(6 * q.k0), q.k, 0);
  }
  blood(p, d, num = 18, k = 'niku') {""")
Z=sub(Z,"UP = new V3(0, 1, 0),","UP = new V3(0, 1, 0), ZERO = new V3(),"); Z=sub(Z,"  step(dt) {\n","  step(dt) {\n    if (this.nk) this.nuku(dt);\n")
# 血：半分の量で、短い筋がすぐ重く落ち、地面に小さな染みを残す。赤い霧は出さない
Z=sub(Z,"niku: { ink: [.050, .006, .005, .20], drop: [.30, .055, .045], liq: [.058, .0045, .0035], thin: [.136, .152, .152], mist: [.064, .014, .011] }","niku: { ink: [.050, .006, .005, .20], drop: [.24, .050, .040], liq: [.040, .0030, .0022], few: .5, omo: 1 }")
Z=sub(Z,"const liq = q.liq ? Math.round(num * (q.few ?? 1)) : 0;","if (q.omo) this.suji(p, d, n, num * q.few, q, lv, y0, big); const liq = q.liq && !q.omo ? Math.round(num * (q.few ?? 1)) : 0;")
Z=sub(Z,"  spark(p, num = 14) {","""  /** 血の出方：刃の通った線に沿う、つながった細い一筋（脈を打って太り、先で切れて粒になる）と、周りの大きさの不揃いな粒 */
  suji(p, d, n, num, q, lv, y0, big) {
    const v = new V3().copy(d).multiplyScalar(.92), nl = Math.min(1, n.length()); if (nl > .3) { /* 斬りは、画の横へ抜ける（縦に斬った血が、斬った者の背に隠れて一滴も見えなかった） */ const E = this.R.cam?.matrixWorld.elements, l = new V3(n.z, 0, -n.x).normalize(); let g = d.x * l.x + d.z * l.z; if (E) { const r = l.x * E[0] + l.z * E[2], m = G9.uBl.value[2], w = (p.x - m.x) * E[0] + (p.z - m.z) * E[2]; /* 斬った者の体から見て、傷の在る側へ */ g = Math.sign(r * w) || g; } { const c9 = v.dot(l); v.addScaledVector(l, -c9).multiplyScalar(.62).addScaledVector(l, Math.sign(g) * 1.0); } v.addScaledVector(n, -.10); } v.addScaledVector(UP, .10 + .14 * nl).normalize(); if (nl > .3) { big *= 1.75; num *= 1.35; } /* 斬りは遠目でも読める太さに。致命の一筋は細いまま */ if (num > 3) this.fx?.chi(p, v, ALB.niku, big * .50, 0, 1); const T = (.045 + .03 * lv) * Math.min(1.3, .5 + num / 40); (this.sj ??= []).push({ x: p.x, y: p.y, z: p.z, d: v, t: 0, T, v: (3.0 + lv * .8) * (1 + .30 * n.length()), q, y0, big, s: rnd(0, 99), k: 0 }); if (this.sj.length > 8) this.sj.shift();
    const h = this.hoso ?? .30; for (let i = 0, m = Math.round(num * .55); i < m; i++) { const r = Math.random(), e = r * r * r; a.copy(v).addScaledVector(b.set(rnd(-1, 1), rnd(-.7, 1), rnd(-1, 1)), h * (1.3 - e)).normalize().multiplyScalar(rnd(.7, 3.6) * (1.1 - .5 * e) * (1 + .3 * n.length())); this.add(p, a, 0, (.0022 + .0110 * e) * big, q.liq, rnd(.45, .85), { g: -12, d: rnd(.6, 1.4), st: rnd(.005, .020), al: .96, y0, dr: i < 3 + lv || e > .4 ? q.drop : 0 }); }
  }
  sujiStep(dt) {
    for (let i = this.sj.length - 1; i >= 0; i--) { const s = this.sj[i]; for (const e = s.t + dt; s.t < e && s.t < s.T; s.t += .0032) { const u = s.t / s.T, w = .5 + .5 * Math.sin(s.t * 95 + s.s) * Math.sin(s.t * 61 + s.s * 2.3), sp = s.v * (1.18 - .85 * u) * rnd(.93, 1.07); a.copy(s.d).addScaledVector(b.set(Math.sin(s.t * 47 + s.s), Math.cos(s.t * 39 + s.s * 1.7), Math.sin(s.t * 53 + s.s * 2.9)), .055).multiplyScalar(sp); const g = e - s.t, q = this.add({ x: s.x + a.x * g, y: s.y + a.y * g, z: s.z + a.z * g }, a, 0, (.0024 + .0080 * w * w * (1 - .45 * u)) * s.big, s.q.liq, rnd(.45, .75), { g: -12, d: rnd(.75, 1.25), st: .020, al: .97, y0: s.y0, dr: s.k++ % 7 === 2 ? s.q.drop : 0 }); q.nw = 1; } if (s.t >= s.T) this.sj.splice(i, 1); }
  }
  spark(p, num = 14) {""")
Z=sub(Z,"  step(dt) {\n","  step(dt) {\n    if (this.sj?.length) this.sujiStep(dt);\n")
# 染み：大きい一つに小さい粒が寄り、濡れて照る。暗くする分（元の地面に掛ける）と、色と照り（その場の光で足す）を分けて書く
Z=sub(Z,"blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,","blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, uniforms: { ...G9 },")
i=Z.index("const DF = `"); j=Z.index("`;\n",i); Z=Z[:i]+"""const DF = () => `varying vec2 q; varying vec4 vC; varying float vS; varying vec3 vW; flat varying vec3 vE; flat varying float vU;\n${LIT()}\nfloat h1(vec2 p){ p=fract(p*vec2(.1031,.1130)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float n1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float tsubu(vec2 g,float t){ vec2 i=floor(g), f=fract(g)-.5-(vec2(h1(i),h1(i+9.))-.5)*.55; return step(t,h1(i+3.))*smoothstep(.24,.15,length(f)/(.30+.95*h1(i+5.))); }
void main(){ vec2 s=vec2(vS*71.,vS*37.); float n=n1(q*3.1+s)*.6+n1(q*8.+s)*.4, r=length(q), a=smoothstep(.42,.34,r+(n-.5)*.42); a=max(a,tsubu(q*4.3+s,.50)*smoothstep(.98,.60,r)); a=max(a,tsubu(q*8.6+s.yx,.62)*smoothstep(1.,.70,r)); a*=vC.a; if(a<.01) discard;
 float lo=min(vC.r,min(vC.g,vC.b)); vec3 L=vec3(4.7,2.8,1.5)*vU*.28+vE; vec3 V=normalize(cameraPosition-vW), N=normalize(vec3((n1(q*6.+s)-.5)*.35,1.,(n1(q*6.+s+7.)-.5)*.35)), R=reflect(-V,N); float f=.03+.16*pow(1.-clamp(dot(N,V),0.,1.),5.), wet=smoothstep(.45,.9,a)*smoothstep(.5,.2,lo);
 vec3 c=(vC.rgb-lo)*.17*L*a+wet*(vE*f*.9+vec3(5.2,3.4,1.9)*vU*.5*pow(max(dot(R,SUN),0.),90.)); gl_FragColor=vec4(c,mix(1.,max(.03,lo*1.15-.06),a)); }"""+Z[j:]
Z=sub(Z,"const DV = `attribute vec4 aP,aN,aC; varying vec2 q; varying vec4 vC; varying float vS; void main(){","const DV = () => `attribute vec4 aP,aN,aC; varying vec2 q; varying vec4 vC; varying float vS; varying vec3 vW; flat varying vec3 vE; flat varying float vU;\n${LIT()}\nvoid main(){ { vec3 u=vec3(0.,1.,0.), w=aP.xyz+u*.05; vU=sunVis(w,u); vE=giLight(w,u,u)*.318; }")
Z=sub(Z,"vec4 m=viewMatrix*vec4(aP.xyz+n*.012+(t*q.x*aN.w+b*q.y)*aP.w,1.);","vW=aP.xyz+n*.012+(t*q.x*aN.w+b*q.y)*aP.w; vec4 m=viewMatrix*vec4(vW,1.);")
Z=sub(Z,"vertexShader: DV, fragmentShader: DF","defines: { STANDARD: 1, USE_FOG: 1 }, vertexShader: DV(), fragmentShader: DF()")
Z=sub(Z,"import { THREE } from './engine.js';","import { THREE, G as G9 } from './engine.js';\nimport { LIT } from './kemuri.js';")
Z=sub(Z,"(.035 + q.r * 2.9) * rnd(.8, 1.35)","(.045 + q.r * 5.2) * rnd(.7, 1.15) * (Math.random() < .22 ? 1.7 : 1)"); Z=sub(Z,"1 + Math.min(1.3, v * .3)","1 + Math.min(.45, v * .12)")
Z=sub(Z,"big * (q.few ? .8 : 1.05), q.mist ? 1 : 0)","big * (q.few ? .8 : 1.05), q.mist ? 1 : 0)"); Z=sub(Z,"if (q.liq && (q.few ?? 1) > .24) X.chi(","if (q.liq && !q.omo && (q.few ?? 1) > .24) X.chi(")
Z=sub(Z,"this.burst(q, e, ZERO, Math.round(34 * k0), k, 1);","this.hoso = .10; this.burst(q, e, ZERO, Math.round(30 * k0), k, 1); this.hoso = null;")
Z=sub(Z,"if (s < .04 || q.t > 1.35) { this.nk = null; this.burst(w, d, ZERO, Math.round((q.on ? 62 : 40) * q.k0), q.k, 2); } else if (u > .012) this.burst(w, d, ZERO, Math.round(6 * q.k0), q.k, 0);","if (s < .04 || q.t > 1.35) { const nuki = q.P.t > .93; this.nk = null; this.nk0 = { w: w.clone(), d: d.clone(), nuki }; /* 抜いた時に一度だけ大きく。相手が先に刃から離れた時は、こぼれるだけ */ if (!nuki) { d.multiplyScalar(.35); d.y -= .8; d.normalize(); } this.hoso = .22; this.burst(w, d, ZERO, Math.round((nuki ? 54 : 12) * q.k0), q.k, nuki ? 2 : 0); this.hoso = null; } else if (u > .012 && q.P.t > .93) this.burst(w, d, ZERO, Math.round(4 * q.k0), q.k, 0);")
open(o+'/kizu.js','w').write(Z)
M=open(o+'/game.js').read(); M=sub(M,"W.update(P.pos, R.cam, dt, T); R.fx.hurt *=","W.update(P.pos, R.cam, dt, T); FX.ato(rd); R.fx.hurt *="); M=sub(M,"KZ = new Kizu(R.scene, R, W, wetAt, floorOf);","KZ = new Kizu(R.scene, R, W, wetAt, floorOf); KZ.fx = FX;"); open(o+'/game.js','w').write(M)

# 弾き（arms.js）：前は音だけで、画には何も出ていなかった
Q=open(K+'/arms.js').read(); Q=sub(Q,"use('parry'); C.A.parry?.(p.pos)","use('parry'); { const q = p.body.mid.clone(); q.x += (from.x - q.x) * .18; q.z += (from.z - q.z) * .18; C.haji(from, q); } C.A.parry?.(p.pos)"); open(o+'/arms.js','w').write(Q)

# 衝撃の輪：光る線の輪をやめ、地を走る土煙（水の上は水柱）に。線は土煙の根もとに薄く残す
M=open(o+'/game.js').read()
M=sub(M,"smoothstep(1.,.92,r)*f*k*.85);","smoothstep(1.,.92,r)*f*k*u);"); M=sub(M,"uniforms: { k: { value: 1 }, t: R.time }, vertexShader: 'varying vec3 p; void main(){ p=position; float r","uniforms: { k: { value: 1 }, t: R.time, u: { value: FX.ok ? .26 : .85 } }, vertexShader: 'varying vec3 p; void main(){ p=position; float r"); M=sub(M,"uniform float k,t; void main(){ float r=(length(p.xz)-.86)","uniform float k,t,u; void main(){ float r=(length(p.xz)-.86)")
a=M.index("for (let i = 0; i < 5; i++) { const a = rnd(0, 6.283); FX.add({ x: g.p.x + Math.sin(a) * g.r"); e="[.6, .68, .7, .5], .13, .5, -8); }"; b=M.index(e,a)+len(e); M=M[:a]+M[b:]
M=sub(M,"if (g.dm) {  const d = Math.hypot(P.pos.x - g.p.x","FX.wa(g.p, g.r, g.sp, dt, g.dm); if (g.dm) { const d = Math.hypot(P.pos.x - g.p.x")
open(o+'/game.js','w').write(M)
# 主の灯（lords.js）：まるい光の板を、燃える火へ
D=open(K+'/lords.js').read()
# 胸の灯（f.glow）も敵の班が弱めた
# 炉（f.hz8）は敵の班が直すので触らない
D=sub(D,"s.material.opacity = cl((t - .35) * 2, 0, 1) * (.75 + .25 * S(T * 9 + i));","s.material.opacity = cl((t - .35) * 2, 0, 1) * (.75 + .25 * S(T * 9 + i)); s.children[0].visible = !ctx.FX.ok; if (ctx.FX.ok && s.visible) ctx.FX.hi(s, { x: q.x, y: q.y + 1.42, z: q.z }, .26, [3.4, 2.8, 2.4], s.material.opacity);")
open(o+'/lords.js','w').write(D)

# 空気の材は、透明度を ×(1−濃さ) で書く：後ろの物の陰（mEnd）が、煙の上に掛からない
L=open(o+'/life.js').read(); a="blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: this.W.R.time, fogDensity:"; assert L.count(a)==2; L=L.replace(a,a.replace("uniforms:","blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms:")); open(o+'/life.js','w').write(L)
W_=open(K+'/world.js').read(); i=W_.index("  _mist() {"); a="new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: u, vertexShader: `attribute vec4 seed;"; j=W_.index(a,i); W_=W_[:j]+a.replace("fog: false,","fog: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,")+W_[j+len(a):]; W_=sub(W_,"vec3 r=normalize(cross(vv,vec3(0,1,0))); w=o+r*position.x*(16.+seed.z*16.)+vec3(0,1,0)*position.y*(3.5+seed.w*3.);","vec3 r=normalize(cross(vv,vec3(0,1,0))); float W2=8.+seed.z*8., h1=max(hAt(c+r.xz*W2*.7),wy), h2=max(hAt(c-r.xz*W2*.7),wy), lo=min(h,min(h1,h2)), du=max(h,max(h1,h2))-lo; /* 崖や急な斜面に掛かる板は出さない（途中で切れて、宙に浮く白い塊に見えた） */ o.y=lo+.40+seed.w*.55; w=o+r*position.x*2.*W2+vec3(0,1,0)*position.y*(1.8+seed.w*1.6);")
# 靄の明るさは、その場の空と日陰に従う（前は地平の空の色をそのまま塗り、暗い谷で白く光った）
i=W_.index("  _mist() {"); X=W_[i:]; X=sub(X[:X.index("this.scene.add(o);")+20],"...this.t.hU, wy: { value: LOW },","...this.t.hU, ...G9, fogColor: { value: new THREE.Color() }, fogDensity: { value: this.scene?.fog?.density ?? .0011 }, wy: { value: LOW },")
X=sub(X,"new THREE.ShaderMaterial({ transparent: true,","new THREE.ShaderMaterial({ name: 'moya', defines: { STANDARD: 1, USE_FOG: 1 }, transparent: true,")
X=sub(X,"uniform float t,wy,am; ${HAT} varying vec2 v; varying float a,sd; varying vec3 w; void main(){","uniform float t,wy,am;\n${HAT}\n${LIT()}\nvarying vec2 v; varying float a,sd; varying vec3 w; flat varying vec3 vL; void main(){")
X=sub(X,"v=uv; sd=seed.z*17.;","{ vec3 U=vec3(0.,1.,0.), p=vec3(c.x,lo+1.6,c.y); vL=vec3(.70,.74,.78)*(giLight(p,U,U)*.318+vec3(4.7,2.8,1.5)*sunVis(p,U)*.26); } v=uv; sd=seed.z*17.;")
X=sub(X,"varying vec3 w; uniform float t; ${ATMOS} void main(){","varying vec3 w; flat varying vec3 vL; uniform float t;\n${LIT()}\nvoid main(){ vFogW=w;")
X=sub(X,"vec3 d=normalize(w-cameraPosition); gl_FragColor=vec4(atmos(vec3(d.x,max(d.y,.03),d.z))*1.02,","vec3 lm=vec3(0.); for(int i=0;i<4;i++){ vec3 l=uLP[i].xyz-w; float k=max(0.,1.-dot(l,l)/(uLP[i].w*uLP[i].w*2.2)); lm+=uLC[i]*k*k*.05; } /* 灯のまわりは、灯の色を受けて明るむ */ gl_FragColor=vec4(applyFog(vL+lm,w),")
k9=W_.index("this.scene.add(o);",i)+20; W_=W_[:i]+X+W_[k9:]; W_="import { G as G9 } from './engine.js';\nimport { LIT } from './kemuri.js';\n"+W_
W_=sub(W_,"a=am*smoothstep(5.,20.,d)","a=am*(1.-smoothstep(1.2,3.,du))*smoothstep(13.,27.,d)")
open(o+'/world.js','w').write(W_)

# 水の輪：盛り上がった波（kemuri.js の nami）
M=open(o+'/game.js').read(); i=M.index("function ring(p, max, sp, dm, h = .9) { const o = new THREE.Mesh("); a="o.position.copy(p); o.position.y += .12; o.renderOrder = 8;"; j=M.index(a,i)
seg=M[i:j].replace("{ const o = new THREE.Mesh(","{ const wet9 = FX.ok ? wetAt(p) : -9, o = wet9 > -.35 ? FX.nami(dm ? .46 : .24) : new THREE.Mesh(",1); M=M[:i]+seg+"o.position.copy(p); o.position.y += wet9 > -.35 ? wet9 : .12; o.renderOrder = 8;"+M[j+len(a):]; open(o+'/game.js','w').write(M)

# 弾き・崩し・致命（kizu.js の hajiki・tsuki、kemuri.js の yoro）
M=open(o+'/game.js').read()
M=sub(M,"// 受け・弾きの結果（uke.js）。","""// 弾いた点と、相手の刃の向き。二つの刃の最も近い所を当たりの点にする（牙・腕の相手は grip→tip がその向き）
const saiki = (a0, a1, b0, b1) => { const u = a1.clone().sub(a0), v = b1.clone().sub(b0), w = a0.clone().sub(b0), a = u.dot(u) + 1e-6, b = u.dot(v), c = v.dot(v) + 1e-6, d = u.dot(w), e = v.dot(w), D = a * c - b * b, s = clamp(D > 1e-5 ? (b * e - c * d) / D : .5, .35, .75), t = clamp((b * s + e) / c, .1, 1); return [a0.clone().addScaledVector(u, s), b0.clone().addScaledVector(v, t)]; };
function haji(from, p0) { const B = P.body, src = foes.find(f => f.pos === from), b = src?.body, d = new V3(P.pos.x - from.x, 0, P.pos.z - from.z).normalize(), n = b?.tip && b.grip && b.tip.distanceTo(b.grip) > .2; let p = p0 ?? B.mid.clone(), e = yoko(d).clone(); if (n) { const [x, y] = saiki(B.grip, B.tip, b.grip, b.tip); p = x; if (x.distanceTo(y) < .7) p.lerp(y, .4); e = b.tip.clone().sub(b.grip).normalize(); } KZ.hajiki(p, e, new V3(-d.x * .6, .5, -d.z * .6), clamp(src?.sc ?? 1, .9, 1.4)); }
// 崩れた：足もとの砂が、よろける向きへ走る
const sunaato = f => FX.yoro?.(f, Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z));
// 受け・弾きの結果（uke.js）。""")
M=sub(M,"A.parry?.(P.pos); KZ.spark(at, 26);","A.parry?.(P.pos); haji(from);"); M=sub(M,"src.play('b_stag'); src.open = 1;","src.play('b_stag'); src.open = 1; sunaato(src);"); M=sub(M,"f.play('b_stag'); f.open = 1; f.comb = []; A.clang(1.2); A.slam(.5);","f.play('b_stag'); f.open = 1; f.comb = []; sunaato(f); A.clang(1.2); A.slam(.5);")
M=sub(M,"KZ.hit(f, at, susumu(d), d, lv, W_[4]);","if (P.c === M.crit && P.fl.c) KZ.tsuki(f, at, P.body, P, f.calm ? .35 : 1); else KZ.hit(f, at, susumu(d), d, lv, W_[4]);"); M=sub(M,"damp, spark, ichor,","damp, spark, haji, ichor,")
open(o+'/game.js','w').write(M)

# 先の便だけ（BIN=1）：弾き・崩し・血・土煙・残響・品・小さな水しぶき。導きの風・火・主の灯・靄・水の輪は、画で通ってから
if os.environ.get('BIN') == '1':
    for n in ['guide.js','flora.js','char.js','life.js','shirushi.js','lords.js','world.js']:
        if os.path.exists(o+'/'+n): os.remove(o+'/'+n)
    M=open(o+'/game.js').read(); M=sub(M," if (GD.su) FX.kaze(P.pos, GD.su.d.value, GD.k, dt);",""); M=sub(M," P.cape.gw = GD.gw;",""); M=M.replace('風が、次に行く所へ吹く','光の粒が、次に行く所へ流れる').replace('風が、いちばん近い主の方へ吹く','光の粒が、いちばん近い主の方へ流れる')
    # 残響と品も、前の光のまま（新しい形は画でまだ通っていない）
    H0=open(K+'/game.js').read(); a=H0.index("function glow(c) { const s"); old=H0[a:H0.index("\n",a)]; a=M.index("const glow = k => FX.tama(k);"); M=M[:a]+old+M[M.index("\n",a):]; M=sub(M,"glow('soul')","glow([1.2, 3.2, 3.6])"); M=sub(M,"glow(it.kind)","glow(it.kind === 'echo' ? [2.4, 2, 1.3] : [3, 2.1, 1])")
    M=sub(M,"o = wet9 > -.35 ? FX.nami(","o = wet9 > 9 ? FX.nami("); M=sub(M,"o.position.y += wet9 > -.35 ? wet9 : .12;","o.position.y += .12;"); open(o+'/game.js','w').write(M)
