# 仕上げ（docs/63）：小石、効果、軽さ
import sys
D=sys.argv[1]
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# 小石：つるりとした青い玉に見えていた。角のある平たい欠片を、土に半分埋める
R('litter.js',[("add([x * w, y * w * .62 + .28, z * w * .82], [x, y * 1.5, z], y * .5 + .5)","add([x * w, y * w * .46 + .06, z * w * (.62 + .2 * Math.sin(x * 9))], [x * .7, y * 1.5 + .35, z * .7], y * .5 + .5)"),
("const m = new THREE.MeshStandardMaterial({ roughness: .8,","const m = new THREE.MeshStandardMaterial({ roughness: .8, flatShading: kind === 'pebble',"),
("vec3 q=r==3?vec3(.055,.052,.055):r==0?vec3(.42,.37,.31):r==4?vec3(.16,.19,.18):vec3(.25,.225,.19); ca=q*.55; cb=q*mix(vec3(.8,.85,.95),vec3(1.35,1.15,.95),s.x);","p*=.62; vec3 q=r==3?vec3(.062,.052,.045):r==0?vec3(.42,.36,.28):r==4?vec3(.17,.165,.13):vec3(.24,.20,.145); ca=q*.40; cb=q*mix(vec3(.72,.70,.66),vec3(1.25,1.08,.86),s.x);")])
# 効果：カメラを引いた分、粒と筋が画の上で小さくなり過ぎていた（docs/63 効果）。カメラからの遠さで太らせ、血は一枚の板でなく、筋・粒・霧の三つに分ける
R('kizu.js',[("  add(p, v, t, w, col, L, o = {}) { let q = this.free.pop();","  add(p, v, t, w, col, L, o = {}) { const cp = this.R?.cam?.position; if (cp && t !== 4) { const z = cl(Math.hypot(cp.x - p.x, cp.y - p.y, cp.z - p.z) / 4.6, 1, 2.3); w *= t === 5 ? z : t === 0 ? z ** .62 : z ** .9; } let q = this.free.pop();"),
("const liq = q.liq && !q.omo ? Math.round(num * (q.few ?? 1)) : 0;","const liq = q.liq && !q.omo ? Math.round(num * (q.few ?? 1)) : 0; if (q.omo && num > 6) for (let i = 0, m = Math.round(num * 1.3); i < m; i++) { const h = i < m * .42; this.add(p, this.fan(a, d, n, h ? 4.5 : 1.8, (h ? 11 : 7.5) * big, h ? .30 : .55), 0, (h ? rnd(.0046, .0094) : rnd(.0048, .0135)) * big, q.liq, h ? rnd(.16, .30) : rnd(.38, .80), { d: h ? 2.2 : 1, g: h ? -5 : -11, st: h ? rnd(.040, .070) : rnd(.012, .024), al: .97, y0, dr: !h && j++ < 3 + lv ? q.drop : 0 }); } if (q.omo && num > 6) for (let i = 0; i < 3 + lv; i++) { const o = this.fan(a, d, n, 1.2, 3.4, .45); this.add(c.copy(p).addScaledVector(d, rnd(0, .12)), o, 2, rnd(.05, .10) * big, [.115, .010, .008], rnd(.16, .30), { g: -1.5, d: 4, al: rnd(.50, .74), gw: rnd(.7, 1.3) }); }"),
("  spark(p, num = 14) { if (!p) return;","  spark(p, num = 14) { if (!p) return; num = Math.round(num * 1.6);"),
("const m = Math.round(num * q.fire);","const m = Math.round(num * q.fire * 1.4);")])
R('kizu.js',[("liq: [.040, .0030, .0022], few: .5, omo: 1","liq: [.088, .0055, .0042], few: .5, omo: 1"),("smoothstep(-1.,.2,u)*(1.-smoothstep(.85,1.,u)*.6); op=0.; }","smoothstep(-1.,.2,u)*(1.-smoothstep(.85,1.,u)*.6); op=.82; c*=mix(vec3(1.,.42,.16),vec3(1.),smoothstep(-.2,.9,u)); }"),("i % 3 ? [7, 3.6, 1.2] : [9, 6.4, 3.4], rnd(.12, .42), { d: 2.2, st: .026, bo: 1, y0 }); }\n  /** 弾いた瞬間","i % 3 ? [6.5, 2.2, .42] : [9, 5.2, 1.7], rnd(.14, .46), { d: 2.0, st: .036, bo: 1, y0 }); }\n  /** 弾いた瞬間")])
R('kemuri.js',[("    let q = this.free.pop(); if (q) this.p.push(q);","    if (ty >= 5) { const z9 = this.cam9 ??= this.R?.cam?.position; if (z9) { const d = Math.hypot(z9.x - p.x, z9.y - p.y, z9.z - p.z); w *= d > 34 ? 1 : cl(d / 5, 1, 2.1); } }\n    let q = this.free.pop(); if (q) this.p.push(q);")])
# 狭い谷での戦い：目が砂の壁の中に残り、地面の裏の白い所が写っていた。深く入る前に、目を地面の上へ持ち上げる
R('game.js',[("glide(cam, 'lf', clamp(up, 0, lock ? .6 : UP.lc), UP.ls, UP.lv, dt);","{ const uz = !cam.cf && up - (cam.lf ?? 0) > .02; glide(cam, 'lf', clamp(up + (uz ? .10 : 0), 0, cam.cf ? .6 : lock ? 1.9 : Math.max(UP.lc, 1.9)), uz ? .04 : UP.ls, uz ? 11 : UP.lv, dt); }")])
R('game.js',[("c.position.copy(at).addScaledVector(dir, -d); c.position.y += cam.lf; const n0","c.position.copy(at).addScaledVector(dir, -d); c.position.y += cam.lf; if (!cam.cf) { const p9 = c.position, o9 = cam.o9 ??= { x: p9.x, z: p9.z }, ux = clamp((p9.x - o9.x) / Math.max(dt, .004), -12, 12), uz = clamp((p9.z - o9.z) / Math.max(dt, .004), -12, 12), r9 = W.raw(p9.x, p9.z), sk = Math.max(r9 + .16, W.raw(p9.x + ux * .10, p9.z + uz * .10) + .10, W.raw(p9.x + ux * .22, p9.z + uz * .22), W.raw(p9.x + ux * .36, p9.z + uz * .36) - .1) - p9.y; o9.x = p9.x; o9.z = p9.z; const h9 = Math.max(Math.min(sk, 8 * dt), r9 + .03 - p9.y); if (h9 > 0 && h9 < 5 && W.raw(P.pos.x, P.pos.z) - P.pos.y < 1.5) { p9.y += h9; cam.lf += h9; if (r9 + .02 < p9.y) cam.un = 0; } } /* 行く先の地面を .36 秒先まで見て、先に上げておく */ const n0")])

R('kemuri.js',[("if(a<.01) discard; gl_FragColor=vec4(vC.rgb*a*vC.a*vT,0.); return; }","if(a<.01) discard; vec3 e9=vC.rgb; if(e9.r>e9.b*1.4) e9*=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.1,.9,q.x)); gl_FragColor=vec4(e9*a*vC.a*vT,a*vC.a*.72); return; }")])
# 戦いの間の手引きは、主人公の足もとでなく、上の真ん中（命の棒と釦の間）へ
R('game.js',[("s.textContent = '#bSk{display:none!important}","s.textContent = '#tip.sita,.mirror #tip.sita{left:50%;right:auto;top:calc((8px + var(--st))/var(--tz));bottom:auto;transform:translate(-50%,-8px);max-width:calc((var(--vw)*100 - 440px)/var(--tz));padding:8px 44px 10px;font-size:15.5px;line-height:1.6}#tip.sita.on{transform:translate(-50%,0)}#bSk{display:none!important}")])
R('game.js',[("glide(cam, 'ed', t, .28, 7.5, dt)","glide(cam, 'ed', t, dp(cam.ed ?? t) > 1 ? .16 : .28, dp(cam.ed ?? t) > 1 ? 17 : 7.5, dt)")])
R('kizu.js',[("if (num > 3) this.fx?.chi(p, v, ALB.niku, big * .50, 0, 1); ",""),("{ big *= 1.75; num *= 1.35; }","{ big *= 1.15; num *= 1.35; }")])
R('foes.js',[("  C = ctx; if (!blocks) return;","  C = ctx; ctx.shot9 ??= addProjectile; if (!blocks) return;")])
R('game.js',[("g('音と文字', ['vol', 'mute', 'text'], 0, mae)]","g('音と文字', ['vol', 'mute', 'text'], 0, () => [...mae(), { t: '権利表記', text: '使用した録音とソフトウェア', f: () => window.open('kenri.html', '_blank') }])]")])

R('foes.js',[("o.kind === 'rai' ? [1.3, 1.6, 3.0]","o.kind === 'rai' ? [.42, .52, .95]"),
("w = r * rn(.32, .54) * (1.15 - q / r * .5); X.put(1,","w = r * rn(.50, .80) * (1.2 - q / r * .5); if (i < 4) X.put(0, { x: o.p.x + rn(-.3, .3) * r, y: o.p.y + r * .9, z: o.p.z + rn(-.3, .3) * r }, { x: 0, y: rn(1.4, 2.4), z: 0 }, r * rn(.40, .62), [.052, .044, .038], .42, rn(1.1, 1.7), { d: 1.3, gw: r * .9, ro: rn(0, 6), rs: rn(-.6, .6), wi: .5, tu: .6 }); X.put(1,"),
("{ x: Math.sin(a) * .4, y: rn(.5, 1.5), z: Math.cos(a) * .4 }, w, [1.5, 1.35, 1.2], 1, rn(.40, .75), { fps: 30, d: 1.4, gw: w * .5 });","{ x: Math.sin(a) * .5, y: rn(1.2, 3.0), z: Math.cos(a) * .5 }, w, [1.6, 1.35, 1.1], 1, rn(.42, .85), { fps: 30, d: 1.5, gw: w * .7 });")])
R('lords.js',[("if (!f.under && f.pos.y < ar.y - .6) f.pos.y = ar.y;","if (o.yuka && !f.sleep && !f.air) { const g9 = gy(f.pos.x, f.pos.z, f.pos.y + 1.6); if (isFinite(g9)) ar.y = g9; } if (!f.under && f.pos.y < ar.y - .6) f.pos.y = ar.y;")])
# 一振りが残す火や氷は、いくつ重なっても一度だけ当たる
R('foes.js',[("const hitP = (o, big) => { const r = C.hurtMe(o.dm, o.ps, o.from ?? o.p, big);","const hitP = (o, big) => { if (o.grp?.n) return 0; const r = C.hurtMe(o.dm, o.ps, o.from ?? o.p, big); if (r && o.grp) o.grp.n = 1;")])

R('chou.js',[("!m.isMeshStandardMaterial ||","!m.isMeshStandardMaterial || m.visible === false ||")])
R('game.js',[("else P.cape.step(Math.max(han ? rd + rc9 : rd, .008), T, GR9);","else if (P.cape.m.material.visible !== false) P.cape.step(Math.max(han ? rd + rc9 : rd, .008), T, GR9);")])

# 地図に、集めた物の数（手を付けた物だけ）
R('game.js',[("kyou: KT?.shirushi() ?? [],","kyou: KT?.shirushi() ?? [], kiroku: KT?.kiroku() ?? [],")])
R('map.js',[("${NX && o.na ? o.na(NX) : o.next.name}` : ''); const shut","${NX && o.na ? o.na(NX) : o.next.name}` : ''); if (o.kiroku?.length) { const k = document.createElement('small'); k.style.cssText = 'display:block;margin-top:3px;font-size:.78em;line-height:1.75;letter-spacing:.04em;color:var(--usushio);max-width:46em'; k.textContent = o.kiroku.map(([n, a, b]) => b ? `${n} ${a}／${b}` : `${n} ${a}`).join('　'); el.querySelector('#mapn').append(k); } const shut")])
# 拾う光：光る点と縦の線一本だった。小さな芯から、細い糸が三本ゆらいで昇る
R('game.js',[("float r=length(v); float a=pow(max(0.,1.-r*2.1),3.)*(.5+.12*sin(t*3.))+.06*smoothstep(.02,.0,abs(v.x))*max(0.,1.-abs(v.y)); a*=k;","float r=length(v*vec2(1.,1.15)), a=exp(-r*r*150.)*(.62+.10*sin(t*2.3))+exp(-r*r*14.)*.085; float y=clamp(v.y,0.,1.); for(int i=0;i<3;i++){ float f=float(i), w=sin(y*5.2-t*(1.1+f*.23)+f*2.1)*.5+sin(y*11.+t*.7+f*4.)*.22, x=v.x-w*(.03+.20*y); a+=exp(-x*x/(.00006+.00045*y*y))*smoothstep(0.,.05,v.y)*pow(1.-y,2.)*(.20+.10*sin(y*17.-t*2.6+f*1.9)); } a*=k*smoothstep(1.,.8,r);")])
# 走査した岩の苔：絵の色が淡く、目の前で一枚の緑の板に見えた。粒の立った、土地の色の苔に替える。岩肌の近くの目も強くする
R('engine.js',[("float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),8.).rgb,l3),.01); kc*=mix(1.,clamp(v,.82,1.2),dw*.4);","float v=dot(textureGrad(tC,vec3(q,dl),dx,dy).rgb,l3)/max(dot(textureLod(tC,vec3(q,dl),8.).rgb,l3),.01); kc*=mix(1.,clamp(v,.64,1.42),dw*mix(.40,.72,soil));"),
("          vec3 N=normalize(vNM*oN), q0=pX*mat3(1.), q1=pY;","          { float ge=smoothstep(.002,.040,kc.g-max(kc.r*.985,kc.b*1.20))*step(-.5,m2.w)*soil; if(ge>.01){ float fa=1.-smoothstep(8.,30.,dist), h3=vn(vFogW.xz*6.3+vFogW.y*4.7), h=.5; if(fa>.01){ vec2 p9=vFogW.xz*31.+vFogW.y*19.; float a1=vn(p9), a2=vn(p9*3.1+7.); h=mix(.5,a1*.55+a2*.45,fa); vec2 g9=vec2(vn(p9+vec2(.32,0.)),vn(p9+vec2(0.,.32)))-a1; dn+=vec3(-g9.x,0.,-g9.y)*1.5*fa*ge; nm*=1.-.6*ge; } kc=mix(kc,mix(vec3(.026,.030,.009),vec3(.150,.132,.040),clamp(h*.95+h3*.45-.22,0.,1.)),ge*.88); gR=mix(gR,.96,ge); } }\n          vec3 N=normalize(vNM*oN), q0=pX*mat3(1.), q1=pY;")])
# 崖の上の苔：一色を塗っていただけだった。粒・むら・凹凸を持たせ、縁を不揃いにする
R('engine.js',[("float mo=smoothstep(.55,.85,wN.y+(st-.5)*.7)*smoothstep(3.,6.,vFogW.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.105,.045)*(.6+st),mo*.75); }","float mo=smoothstep(.55,.85,wN.y+(st-.5)*.7)*smoothstep(3.,6.,vFogW.y); if(mo>.01){ float fa=1.-smoothstep(9.,38.,dist), h3=vn(vFogW.xz*1.7+vFogW.y*1.3), h=.5, e9=.5; if(fa>.01){ vec2 p9=vFogW.xz*27.+vFogW.y*16.; float a1=vn(p9), a2=vn(p9*3.3+7.); e9=vn(vFogW.xz*5.3+vFogW.y*4.1); h=mix(.5,a1*.5+a2*.5,fa); vec2 g9=vec2(vn(p9+vec2(.34,0.)),vn(p9+vec2(0.,.34)))-a1; gNm=normalize(gNm+mat3(viewMatrix)*vec3(-g9.x,0.,-g9.y)*1.25*fa*mo); } mo*=smoothstep(.10,.62,mo+(e9-.5)*.9*fa+(h-.5)*.5); vec3 k9=mix(vec3(.022,.024,.008),mix(vec3(.125,.108,.034),vec3(.150,.120,.050),h3),clamp(h*1.05+h3*.35-.24,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,k9,mo*.86); gR=mix(gR,.96,mo); } }")])
R('gear.js',[("float x=abs(v.x*2.-1.), a=pow(1.-x,3.)*pow(1.-v.y,1.6)*(.75+.25*sin(t*1.7+v.y*9.)); a*=smoothstep(2.5,9.,d)*.36; if(a<.003) discard; gl_FragColor=vec4(c*a,1.);","float x=v.x*2.-1., h=v.y*7., s1=sin(h*1.7-t*.9)*.42+sin(h*3.9+t*.6)*.16, s2=sin(h*1.4-t*.75+2.3)*.46+sin(h*4.6-t*.5+1.)*.14, q=.30+.70*v.y, x1=x-s1*q, x2=x-s2*q, a=(exp(-x1*x1*70.)*(.55+.45*sin(h*3.1-t*2.4))+exp(-x2*x2*95.)*(.45+.45*sin(h*2.6-t*1.9+1.7)))*pow(1.-v.y,1.5)*smoothstep(0.,.05,v.y); a*=smoothstep(2.5,9.,d)*.50; if(a<.003) discard; gl_FragColor=vec4(mix(c,vec3(.95,.84,.62),.45)*a,1.);"),
("float w=.22+d*.006,","float w=.34+d*.012,")])
# 地面の予兆：まん丸の輪は、安い遊びの印に見える。縁を不揃いに崩し、輪の線を弱め、向きも一つずつ変える
R('foes.js',[("float r=length(p.xz)+1e-4; if(r>1.) discard; vec2 d=p.xz/r; float g=atan(p.x,p.z), R=r-.010*yu(g),","float r=length(p.xz)+1e-4; if(r>1.) discard; vec2 d=p.xz/r; r*=1.+smoothstep(.15,.9,r)*(.10+.34*(fb(d*1.55+vec2(4.,7.))-.42)+.10*(fb(d*5.+vec2(2.,9.))-.5)); if(r>1.) discard; float g=atan(p.x,p.z), R=r-.010*yu(g),"),
("smoothstep(.35,.62,fb(d*13.+vec2(t*.35,-t*.2))))*.85, hi=","smoothstep(.35,.62,fb(d*13.+vec2(t*.35,-t*.2))))*(.16+.16*k), hi="),
("*(.35+.85*ts), fe=","*(.12+.40*ts), fe="),
("ri=exp(-pow((R-.95)/max(.014+.018*n2(d*4.+vec2(0.,t*.3)),px*1.2),2.))*(.55+.45*n2(d*8.+vec2(t*.5,0.)))","ri=exp(-pow((R-.95)/max(.014+.018*n2(d*4.+vec2(0.,t*.3)),px*1.2),2.))*(.10+.30*n2(d*8.+vec2(t*.5,0.)))"),
("o.m.scale.set(o.r, 1, o.r); lay(o.m, o.p); }\n  else if (o.k === 'spike')","o.m.scale.set(o.r * 1.06, 1, o.r * 1.06); lay(o.m, o.p); o.m.rotateY(Math.random() * 6.283); }\n  else if (o.k === 'spike')")])

R('audio.js',[("this._pack('v_' + k); return this.S.roar(); }","this._pack('v_' + k); this.play('amb/moan', { p: o.p, dB: 8, r: .7, ref: 22, max: 200 }); return; }")]) # 計算で作った吠え声は使わない
# 棺の白布の模様を、その場で一度に計算して 0.4 秒止まっていた（始まりの村）。数行ずつ、何コマにも分けて描く
R('mech/acts.js',[("  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, k = (j * w + i) * 4, X = u * 3.3, Y = v * .78;","  for (let i = 0; i < a.length; i += 4) { a[i] = 196; a[i + 1] = 189; a[i + 2] = 172; a[i + 3] = 255; } const gyo = j => { for (let i = 0; i < w; i++) { const u = i / w, v = j / h, k = (j * w + i) * 4, X = u * 3.3, Y = v * .78;"),
("al = 0; a[k + 3] = al * 255; }\n  const t = new THREE.DataTexture(","al = 0; a[k + 3] = al * 255; } };\n  const t = new THREE.DataTexture("),
("t.anisotropy = 4; t.needsUpdate = true;\n  NUNO =","t.anisotropy = 4; t.needsUpdate = true; { let j = 0; const tsugi = () => { const t0 = performance.now(); while (j < h && performance.now() - t0 < 2.5) gyo(j++); if (j < h) setTimeout(tsugi, 24); else t.needsUpdate = true; }; setTimeout(tsugi, 60); }\n  NUNO =")])
# 低木と若木の幹：一色の平らな帯に見えていた。幅の座標（-1〜1）を渡し、筒の陰・縦の樹皮・根もとの湿りと苔を塗る。形も描く回数も増えない
R('flora.js',[("vT=vec3(pt==1?0.:","vT=vec3(pt==1?(sp==10||sp==11?-2.+sign(sd.x+1e-9):0.):"),
("diffuseColor.rgb=gc;\\n#ifdef MOSS","if(vT.x<-.5){ float u=vT.x+2., ax=dot(vFogW,vec3(3.1,4.3,3.7)), q=1.-smoothstep(9.,30.,vT.z), f=vn(vec2(u*3.6+ax*.35,ax*1.7)), f2=vn(vec2(u*8.+ax*.6,ax*4.2+7.)), wr=smoothstep(.50,.30,f)*.75+smoothstep(.42,.22,f2)*.45; float tu=1.-.62*u*u; gc*=mix(.74,tu*(1.12-.80*min(wr,1.))*(.86+.4*vn(vec2(ax*.9,3.))),q); gc=mix(gc,vec3(.045,.047,.026),.42*q*smoothstep(.52,.72,vn(vec2(ax*.55+u*.5,ax*.21)))*(1.-smoothstep(.1,.65,vT.y))); gc*=mix(.42,1.,smoothstep(0.,.22,vT.y)); }\\n diffuseColor.rgb=gc;\\n#ifdef MOSS"),
("pow(max(dot(vd,SUN),0.),3.)*vT.x*","pow(max(dot(vd,SUN),0.),3.)*max(vT.x,0.)*")])
# 低木・若木・背の高い草の葉：陰の中で地面の二倍明るく、のっぺり白く浮いていた
R('flora.js',[("m=min(m,hi?2.2:1.55)","m=min(m,hi?1.62:1.55)"),
("diffuseColor.rgb=gc;\\n#ifdef MOSS","if(vT.x>.9){ float q=1.-smoothstep(8.,26.,vT.z); gc*=mix(1.,.62+.62*vn(vec2(dot(vFogW,vec3(23.,31.,17.)),dot(vFogW,vec3(-19.,7.,29.)))),q); }\\n diffuseColor.rgb=gc;\\n#ifdef MOSS")])
