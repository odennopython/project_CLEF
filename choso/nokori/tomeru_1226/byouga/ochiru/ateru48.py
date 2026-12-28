# 強敵：七挺櫓・名乗らず・歩き灯台・竜（docs/64）と、見落としの直し
import sys,shutil
D=sys.argv[1]; K='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
for f in ('oogata.js','kyouteki.js','renshu.js','pose.js'): shutil.copy(K+f,D+'/'+f)
R('lords.js',[("import { saigo } from './saigo.js';","import { saigo } from './saigo.js';\nimport { renshu } from './renshu.js';"),("  saigo({ E, lord, ctxA });","  renshu({ E, lord, ctxA }); // 連ねの強敵\n  saigo({ E, lord, ctxA });")])
R('game.js',[("import { Kibutsu, narabe2 } from './kibutsu.js';","import { Kibutsu, narabe2 } from './kibutsu.js';\nimport { Kyouteki, narabe3, megumi } from './kyouteki.js';"),
("let KB9 = 0, KB = null;","let KT = null; /* 強敵 */ let KB9 = 0, KB = null;"),
("if (!globalThis.KIBNAI) narabe2(W); KY = new Kyozou(W, R);","if (!globalThis.KIBNAI) { narabe2(W); narabe3(W); } KY = new Kyozou(W, R);"),
("KB = new Kibutsu({ ctx,","KT = new Kyouteki({ ctx, W, R, P, A, S, save, h9, vib, tip: (...a) => tip(...a), YM: () => YM, ato: (t, f) => after(t, f), fuda: o => EXT.gear?.fuda?.(o), shizuka: () => mode === 'play' && !boss && !arena && calmNow() && !P.dead, hanasu: f => { if (boss === f) endFight(); if (lock === f) lock = null; }, kesu: f => unmake(f), yobu: (k, x, z, a) => { const E9 = EXT.foes?.[k]; if (!E9?.make) return null; const f = E9.make(ctx, { k, x, z, a, y: W.ground(x, z, P.pos.y + 3) }); f.ext = E9; f.kind ??= k; f.bid = k; f.onFall = h => ochita(f, h); foes.push(f); return f; }, kaku: (p, g, id) => { if (S.got.includes(id)) return; const s = W.sites.reduce((m, q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? q : m); YM.oku(s, p, g, id); }, akasu: r => KT.akasu(r), osu: (a, v) => { P.vx += Math.sin(a) * v; P.vz += Math.cos(a) * v; } }); KB = new Kibutsu({ ctx,"),
("KG?.tick(dt, T); KB?.tick(dt, T); }","KG?.tick(dt, T); KB?.tick(dt, T); } KT?.tick(dt, T);"),
("get KB() { return KB; },","get KB() { return KB; }, get KT() { return KT; },"),
# 褒美：できる事が変わる
("P.stm = Math.min(maxSt(), P.stm + 52 * dt *","P.stm = Math.min(maxSt(), P.stm + 52 * megumi(S).iki * dt *"),
("* dt * (EXT.gear?.k('swim') ?? 1);","* dt * (EXT.gear?.k('swim') ?? 1) * megumi(S).mizu;"),
("if (u.k === 'haji') { P.play('haji');","if (u.k === 'haji') { if (megumi(S).modoru) P.stm = maxSt(); P.play('haji');"),
("if (GL.can(P) === 'up') return ho(true);","if (GL.can(P) === 'up') return ho(true); if (IN.my > .6 && IN.run && megumi(S).tobi && P.stm > 20 && mode === 'play' && !W.call) { dust(P.pos, 30, 2.4); ho(true); P.gl.vy = 11.5; return true; }"),
("GL ??= new Glide(W, R.scene); if (P.dead","GL ??= new Glide(W, R.scene); GL.kaze = megumi(S).kaze; if (CL) CL.mizu = megumi(S).mizu; if (P.dead"),
("if (IN.guN) { kamae(P, T);","if (IN.guN) { kamae(P, T, megumi(S).ma);")])
R('glide.js',[("P.stm -= G.cost * (up > 0 ? .25 : 1) * dt;","P.stm -= G.cost * (up > 0 ? .25 : 1) * dt * (this.kaze ?? 1);")])
R('uke.js',[("export function kamae(P, T) {","export function kamae(P, T, ma = 0) {"),("P.uw = P.ukOk || t9 > .95 ? HAJIKU :","P.uw = P.ukOk || t9 > .95 ? HAJIKU + ma :")])
R('climb.js',[("P.stm -= (g > .15 || k.leap > 0 ? C.cost * (.45 + .55 * Math.min(1, g)) : C.hang) * dt;","P.stm -= (g > .15 || k.leap > 0 ? C.cost * (.45 + .55 * Math.min(1, g)) : C.hang) * dt * (this.mizu ?? 1);")])
# 導きの筋：割れた白い線に見えていた帯をやめ、行く手へ漂う光の粒にする
import re
p=D+'/guide.js'; s=open(p,encoding='utf8').read()
a=s.index("    const N = 120, M = 14,"); b=s.index("    this.su = { t: this.t,")
s=s[:a]+"""    const N = 150, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.setAttribute('s', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]).flat()), 4)); g.instanceCount = N;
"""+s[b:]
a=s.index("      void main(){ float u=fract(s.x+t*(.13"); b=s.index("    const o = this.str = new THREE.Mesh(g, m);")
s=s[:a]+"""      void main(){ float u=fract(s.x+t*(.050+.045*s.y)); vec3 p=at(u)+vec3(sin(t*.9+s.w*40.),sin(t*1.3+s.y*50.)*.6-.25,cos(t*1.1+s.x*60.))*(.10+.16*u); float D=distance(p,cameraPosition), W=max(mix(.0045,.013,s.w*s.w),D*.00085); vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*W*6.5; q=vec4(position.xy,k*smoothstep(0.,.10,u)*smoothstep(1.,.60,u)*smoothstep(tm+.02,tm-.14,u)*(.45+.55*s.y)*(.55+.45*sin(t*(1.6+2.*s.x)+s.z*30.))*smoothstep(.5,1.6,D),s.w); k9=vec2(0.); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec4 q; varying vec2 k9; void main(){ float r=length(q.xy); if(r>1.) discard; float c=smoothstep(.20,.05,r), h=exp(-r*r*6.)*(1.-r); float a=(c+h*.16)*q.z; if(a<.003) discard; gl_FragColor=vec4((mix(vec3(1.,.62,.24),vec3(1.,.90,.66),c)*(c*2.6+h*.34))*q.z,c*q.z*.7); }` });
"""+s[b:]
open(p,'w',encoding='utf8').write(s)
R('map.js',[("    if (z > .2) for (const [s, sumi] of o.shirusi","    if (sm) for (const [a, b, k] of o.kyou ?? []) { const u = X(a), v = Y(b), n = ks * (k === 'ryuu' ? 1.5 : 1.3), i = k === 'ryuu' ? 17 : 18; if (u < -40 || v < -40 || u > w + 40 || v > h + 40) continue; x.drawImage(sm, i % 7 * 160, (i / 7 | 0) * 160, 160, 160, u - n / 2, v - n / 2, n, n); oku(u, v, n * .36, n * .3); } /* 竜と歩き灯台：姿を見た後、今いる所に出る */\n    if (z > .2) for (const [s, sumi] of o.shirusi")])
R('game.js',[("shirusi: YM?.chizu() ?? [],","shirusi: YM?.chizu() ?? [], kyou: KT?.shirushi() ?? [],")])
# 旗：平らな一色だった。先のほつれ、穴、織り目、しわ、日と塩での色あせを、掛け布と同じに持たせる
R('life.js',[("else if(vK<.5||vK>3.5){ float sd=","else if(vK>.5&&vK<1.5){ float sd=fract(vC.x*91.7+vC.y*37.+vC.z*13.), e=1.-vE.x, y=vQ.y; float fr=.03+.30*ln(vec2(y*5.5+sd*70.,sd*9.))*ln(vec2(y*13.+sd*30.,4.))+.10*ln(vec2(y*46.,sd*50.))+.025*lh(vec2(floor(y*190.),sd)); if(e<fr) discard; float s=min(position9,1.-position9); if(s<.05*ln(vec2(vQ.x*13.+sd*40.,position9>.5?2.:8.))*(.3+vE.x)) discard; if(ln(vQ*vec2(7.,8.)+sd*60.)+.24*ln(vQ*36.)>1.10-.10*vE.x) discard; } else if(vK<.5||vK>3.5){ float sd="),
("if(vK<.5||vK>3.5){ float fw=","if(vK>.5&&vK<1.5){ float g9=dot(diffuseColor.rgb,vec3(.34)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g9)*vec3(1.10,1.02,.90),.34+.22*vE.x)*(.62+.34*ln(vec2(vQ.x*2.3+vC.x*40.,vQ.y*19.)))*mix(.70,1.,smoothstep(0.,.10,vE.x)); } if(vK<1.5||vK>3.5){ float fw="),
("if(vK<.5||vK>3.5){ float hh=(","if(vK<1.5||vK>3.5){ float hh=("),
("*(vK>3.5?.48:.30)*sunVis","*(vK>3.5?.48:vK>.5?.17:.30)*sunVis"),
("'lifecloth2'","'lifecloth3'")])
p=D+'/life.js'; s=open(p,encoding='utf8').read(); s=s.replace('position9','(vQ.y/max(.02,vQ9))').replace("varying vec4 vC, vE; varying float vK; varying vec3 vCN; float g0, g1;","varying vec4 vC, vE; varying float vK, vQ9; varying vec3 vCN; float g0, g1;").replace("varying vec2 vQ; varying vec4 vC, vE; varying float vK; varying vec3 vCN; uniform highp sampler2DArray tC;","varying vec2 vQ; varying vec4 vC, vE; varying float vK, vQ9; varying vec3 vCN; uniform highp sampler2DArray tC;").replace("vQ=pq; vC=C; vK=A.w;","vQ=pq; vC=C; vK=A.w; vQ9=B.z;"); assert s.count('vQ9')>=6,s.count('vQ9'); open(p,'w',encoding='utf8').write(s)
# からし色に浮いていた苔と枯れ草：黄だけ、鮮やかさを抑える
R('engine.js',[("c=max(mix(vec3(l),c,1.24-.10*smoothstep(.5,.9,l)),0.);","c=max(mix(vec3(l),c,1.24-.10*smoothstep(.5,.9,l)),0.); { float k9=smoothstep(.06,.34,min(c.r,c.g)-c.b)*(1.-smoothstep(.10,.30,c.r-c.g)); c=mix(c,vec3(l)*vec3(1.10,1.01,.78),k9*.42); }")])
# 宙に浮いていた置き物を、地面か水の上へ下ろす（nana/orosu.mjs が見つけた分）
L=open(K+'orosu.json').read(); open(D+'/orosu.js','w',encoding='utf8').write('// 宙に浮いていた置き物を下ろす高さ。"x,z": [種類の番号, m]（tools は nana/orosu.mjs）\nconst L = '+L+';\nexport const orosu = (x, z, k) => { const q = L[Math.round(x) + "," + Math.round(z)]; return q && q[0] === k ? q[1] : 0; };\n')
R('stream.js',[("dv.getUint16(o + 6, true) / 8192) : 0), sc =","dv.getUint16(o + 6, true) / 8192) : 0) - orosu(T.x + x, T.z + z, dv.getUint16(o + 16, true)), sc =")])
p=D+'/stream.js'; s=open(p,encoding='utf8').read(); i=s.index('import '); s=s[:i]+"import { orosu } from './orosu.js';\n"+s[i:]; open(p,'w',encoding='utf8').write(s)
# 大きな敵は遠くでも動きを書く（残像が残っていた）
R('chou.js',[("if (d < 45 || o.geometry","if (d < 45 || o.userData.oo && d < 260 || o.geometry"),("L.push([d, o]); });","L.push([o.userData.oo ? 0 : d, o]); });")])
# 見上げる：大きな敵の時は、狙った時も自分で見る時も、上まで画に入る
R('game.js',[("cam.pitch = clamp(cam.pitch + IN.cy, -.42, 1.05);","cam.pitch = clamp(cam.pitch + IN.cy, boss?.oo ? -.95 : -.60, 1.05);"),
("cam.pitch += ((lock === boss ? .17 : .20)","cam.pitch += ((lock === boss ? boss.oo ? .17 - .80 * clamp(Math.atan2(boss.body.wp('chest', new V3()).y - P.pos.y - 1.5, dd) - .12, 0, 1.1) : .17 : .20)"),
("clamp(((boss.h ?? 3) - 2) * .45, 0, 1.6)","clamp(((boss.h ?? 3) - 2) * .45, 0, boss.oo ? 3.6 : 1.6)")])
R('arms.js',[("/[?&]arms=all/.test(location.search)","/[?&]arms=all/.test(globalThis.location?.search ?? '')")])
R('chou.js',[("|| m.world || m.transparent","|| m.world && !o.userData.oo || m.transparent")])
