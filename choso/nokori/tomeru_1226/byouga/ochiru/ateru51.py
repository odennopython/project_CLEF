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
