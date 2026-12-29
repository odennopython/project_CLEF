// 野の主（docs/77 §11）：日縛りのバルドゥーム。空守のいちばん古い一体。日時計の庭に、二千年のあいだ立っている
//   日の中では刃が通らない。回る柱の影が、体の上を過ぎる間だけ、影の中の所が斬れる
//   影の中で傷を重ねると崩れる。寝かせた長い腕は、走って登れる。輪の上で芯を斬る
import { THREE } from '../engine.js';
import { pose, clip, ZERO } from '../char.js';
import { MF, STF, COMBOS, rest, stag, die } from '../moves_foes.js';
import { v, rnd, cl, kata, junbi } from './kami_kata.js';
import { karada, hinata, NB, NK as K, SC } from './kami_sora.js';
const { sin: S, cos: C, hypot: H, min, max, abs, PI, atan2, random } = Math, ID = 'boss_tk_no';
const ss = x => (x = cl(x, 0, 1)) * x * (3 - 2 * x), WA = 0, SHIN = 1, RT = 5, LT = 8, AF = 11, BF = 14;
// ================= 技。体の骨は足と腰だけを運ぶ。腕と盤は下で動かす =================
const ST = pose(ZERO, { R: [-.44, -.34, .16], B: [-.10, -.92, .30], L: [.48, -.36, .10], fL: [.20, 0, .08, 0], fR: [-.20, 0, -.08, 0] }), M = {}, z = (n, o, ks = []) => { M[n] = clip(ST, [...ks, { t: o.len * .6 }, rest(ST, o.len)], o); };
z('no_tsuku', { len: 3.7, no: 'tsuku', t1: 1.35, track: 1.05 });          // 盤を地に突く。床を衝撃の輪が走る
z('no_tsuku2', { len: 3.3, no: 'tsuku', t1: 1.05, track: .80 });
z('no_nagi', { len: 4.0, no: 'nagi', t1: 1.55, t2: 2.10, track: 1.20 });   // 長い腕で、庭の縁を払う。柱の陰には届かない。腕の下は通れる
z('no_fumu', { len: 2.7, no: 'fumu', t1: 1.10, track: .70 });
z('no_yaku', { len: 6.2, no: 'yaku', t0: .5, t1: 2.9, t2: 3.7, track: .3 }); // 芯の光が、影の外を焼く
z('no_oru', { len: 4.4, no: 'oru', t1: 1.70, track: 1.0 });               // 柱を一本折る
z('no_kuzu', { len: 12.4, no: 'kuzu', open: [1.0, 10.4], uke: 0 });
z('no_okiru', { len: 5.0, no: 'okiru' }); M.no_stag = stag(ST, 2.2); M.no_die = die(ST);
const NOBORU = [1.25, 10.4], YURE = 9.0;   // 腕を登れる間、揺れ始め
// 影の外を焼く光。床の画は、庭の影と同じ数（柱・向き・長さ・幅）から出す
const YAKU = 'uniform vec3 p6[6]; uniform vec2 d9; uniform vec3 o9; uniform float a9; void main(){ vec2 q=p.xz*o9.z; float r=length(q); if(r>o9.z) discard; vec2 w=q+o9.xy; float s=0.,ed=0.; for(int i=0;i<6;i++){ vec2 e=w-p6[i].xy; float l=dot(e,d9), c9=abs(e.x*d9.y-e.y*d9.x); float m=p6[i].z*step(0.,l)*smoothstep(41.,38.,l); s=max(s,m*smoothstep(3.05,2.35,c9)); ed=max(ed,m*smoothstep(.55,.0,abs(c9-2.9))); } float n=fb(q*.35+vec2(0.,-t*.25))*.6+fb(q*1.3+t*.2)*.4, ck=1.-smoothstep(.0,.075,abs(fb(q*.62)-.5)), ck2=1.-smoothstep(.0,.05,abs(fb(q*1.7+9.)-.5)), o=(1.-s)*smoothstep(1.,.96,r/o9.z); float h=k*(.30+.75*n)+ck*(.25+k)+ck2*k*.7; vec3 hot=mix(vec3(.55,.05,.008),mix(vec3(1.5,.30,.035),vec3(2.2,1.3,.55),smoothstep(1.35,2.3,h)),smoothstep(.15,.8,h)); float ko=smoothstep(.0,.25,a9)*o*(.35+.5*n); vec3 l=hot*min(h,1.35)*.52*o*a+vec3(.75,.95,1.05)*ed*(.55+.5*k)*a; float ins=s*smoothstep(1.,.96,r/o9.z)*a; l*=1.-ins*.6; gl_FragColor=vec4(l+vec3(.004,.006,.016)*ins,clamp(max(ko*1.25,ins*.72),0.,.90)); }';
const ATO = 'void main(){ float r=length(p.xz), g=atan(p.x,p.z); float R=.72+.22*n2(vec2(g*2.2+k*9.,3.)); if(r>1.) discard; float ck=smoothstep(.10,.0,abs(fract(g*1.6+.35*n2(p.xz*6.+k*7.))-.5))*smoothstep(1.,.6,r)*smoothstep(.45,.7,r); float m=smoothstep(R,R-.12,r)*.62+ck*.7; gl_FragColor=vec4(vec3(.05,.045,.04),clamp(m,0.,.8)*a); }';
const L = [];
const FUCHI = 'void main(){ float y=u.y, e=smoothstep(1.,.0,y); float l=smoothstep(.045,.0,y)*.8, d=e*e*.62*smoothstep(0.,.02,u.x)*smoothstep(1.,.70,u.x); gl_FragColor=vec4(mix(vec3(.012,.018,.045),c,l),clamp(max(d,l*smoothstep(1.,.70,u.x)),0.,1.)*a); }';   // 柱から伸びる影が、床から濃く立ち上がる。光るのは床の縁だけ（光の壁は「越えてはいけない」に見えた）
const NOBO = 'void main(){ float x=abs(u.x*2.-1.), y=1.-u.y, e=smoothstep(.16,.0,abs(x-.86)), v=fract(y*5.-k*.9+x*.35), g=smoothstep(.0,.5,v)*smoothstep(.62,.5,v)*smoothstep(.92,.7,x); float s=(e*.9+g*.75+.10)*smoothstep(0.,.05,y)*smoothstep(1.,.93,y); gl_FragColor=vec4(c*s,clamp(s,0.,1.)*a); }';   // 登り道の光。k は時刻
export function no9({ E, lord }) {
  Object.assign(MF, M); STF.tk_no = STF[ID] = ST; const { FOES, gy } = E, once = (f, k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1), Q = v(), Q2 = v();
  const niwa = c => c.W.tk?.niwa ?? null;
  /** その点は影の中か（0〜1）。庭の外では、本物の日で見る */
  const kg = (f, c, x, zz) => f.kage8 ?? (niwa(c) ? c.W.tk.niwaKage(x, zz) : f.hi8 ?? 0);
  const oreru = (f, c) => { const N = niwa(c); if (!N || N.hashira.filter(h => !h.on).length >= 2) return null; let b = null, bd = 17.5; for (const h of N.hashira) { const d = H(h.x - f.pos.x, h.z - f.pos.z); if (h.on && d < bd) { bd = d; b = h; } } return b; };
  COMBOS[ID] = [[3, 3.5, 13, 'no_tsuku', 1], [2.6, 3.5, 13, 'no_tsuku no_tsuku2', 2], [3, 5, 15, 'no_nagi'], [3, 0, 4.2, 'no_fumu'], [1.4, 0, 6, 'no_tsuku'], [3.4, 0, 40, 'no_yaku', 0, f => f.T9 > (f.ykT ?? 0)], [4, 0, 40, 'no_oru', 2, f => f.T9 > (f.orT ?? 0) && !!oreru(f, f.ctx9)]].map(([w, near, far, c, p, ok]) => ({ w, near, far, c: c.split(' '), ...(p && { p }), ...(ok && { ok }) }));
  lord(ID, { yuka: 1, p: 'no', v8: ['v_giant/alert', .30], mesh: 'player', name: '日縛りのバルドゥーム', say: '影の中でだけ、刃が通る', end: '', tr: .85, cd: [.7, .8], gap: { lo: 3, hi: 9, walk: 2.6, run: 4.4, dash: 9, side: .15, bk: .2, face: .5 },
    body: { sc: SC * K, r: .16, h: 1.9, hp: 2350, pz: 1e9, echo: 52000, metal: 1, step: 9, quake: 0, br: 0 },
    arm(f) { E.strap(f, [E.G.none, E.MT.string], [], .2); },
    make(f, c) {
      f.kami = 1; f.ctx9 = c; f.oo = { k: 'no' }; f.far8 = 150; f.onStep = () => { }; f.body.mesh.visible = false; const wp0 = f.body.wp.bind(f.body), so = karada(f, c, { no: 1, fu: 1 }), W = c.W; f.body.mesh.castShadow = false; so.m.material.envMapIntensity = .38; so.m.material.color.setRGB(.33, .34, .38); so.hi = 0; so.me = .02; so.kz = 1; so.c.y = 1.72; f.hibi = 0; f.hie = 0; f.trail = null; so.te = v(-1.4, .1, 4.4); so.tl = v(2.3, .1, 1.6);
      /** 体の座標（m÷2.85、体の向き）から世界へ */
      const wo = f.wo = (p, t) => { const s = S(f.face), k = C(f.face), x = p.x, y = p.y, w = p.z; return t.set(f.pos.x + (x * k + w * s) * K, f.pos.y + y * K, f.pos.z + (w * k - x * s) * K); };
      f.body.wp = (n, t) => { if (n !== 'chest' && n !== 'head') return wp0(n, t); wo(so.c, t); t.y += (f.pos.y + 2.2 - t.y) * (f.miu ?? 0); return t; }; // 床を焼く間は、注視の点を下げて床を写す
      // 斬れる所：足、脛、二つの盤、長い腕の先の節。芯は、崩れている間だけ
      f.parts = [[AF, 1.35, 1], [BF, 1.35, 1], [10, 1.0, 1], [13, 1.0, 1], [RT, 1.9, 0], [LT, 1.45, 0], [4, 1.0, 0, 1.0], [SHIN, 1.5, 0]].map(([b, r, solid, up]) => ({ b, r, solid: solid ? 1 : 0, up: up ?? 0, sa: 0, p: v(0, -99, 0) })); f.shin = f.parts.at(-1);
      // 登る床：寝た腕と、輪の上
      f.yk = [[1.05, 1], [2.95, 2.95], [2.95, 2.95]].map(([w, l]) => ({ x: 0, z: 0, y0: -9999, y1: -9999, w, l, c: 1, s: 0, own: 'tk', off: true })); W.plat.push(...f.yk);
      const fx = (frag, col, u) => { const m = E.fx('disc', frag, { c: { value: new THREE.Color(...col) }, a: { value: 0 }, k: { value: 0 }, ...u }, frag === YAKU ? 1 : 0); m.frustumCulled = false; m.renderOrder = frag === YAKU ? 8 : 4; m.visible = false; c.R.scene.add(m); f.left8.push(m); return m; };
      const N = niwa(c), U = { p6: { value: [...Array(6)].map((_, i) => new THREE.Vector3(N?.hashira[i]?.x ?? 0, N?.hashira[i]?.z ?? 0, N ? 1 : 0)) }, d9: { value: new THREE.Vector2(0, 1) }, a9: { value: 0 }, o9: { value: new THREE.Vector3(N?.x ?? 0, N?.z ?? 0, N?.r ?? 40) } }; f.yaku = fx(YAKU, [.80, .98, 1.05], U); f.yaku.U = U; Object.assign(f.yaku.material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); /* 焦げは暗く、火は足す */ f.ato = [...Array(6)].map((_, i) => { const m = fx(ATO, [1, 1, 1]); m.material.uniforms.k.value = i * .37; return m; }); f.an = 0; f.asi = [0, 0];
      f.onHit = h => { if (f.dead || f.sleep) return { ...h, dm: 0, ps: 0 }; const q = f.hitPart, at = h.at ?? f.pos; f.hitPart = null;
        if (f.noru > 0 && q === f.shin) { c.FX.burst?.(at.clone?.() ?? at, 16, 4, [2.2, 2.9, 3.2, 1], .05, .5); c.shake(.12); return { ...h, dm: h.dm * 3.2, ps: 0 }; }
        const k = max(kg(f, c, at.x, at.z), q?.sa ?? 0, f.hie > 0 ? .7 : 0), dm = h.dm * (.10 + (f.open ? .25 : 0) + (f.open ? .85 : 1.05) * k); if (k < .4) { c.A.clang?.(.8); c.spark(at, 14); } else { c.FX.burst?.(at.clone?.() ?? at, 7, 3, [1.5, 2.0, 2.2, 1], .04, .4); if (f.cn !== 'no_kuzu') f.hibi += dm; } return { ...h, dm, ps: 0, ...(k < .4 ? { blocked: 1 } : {}) }; };
      f.after = () => { f.body.mesh.visible = false; ugoki(f, min(.05, f.hdt ?? .016), c); };
      { const g9 = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0); f.maku = [...Array(12)].map(() => { const m = fx(FUCHI, [.62, .95, 1.25]); m.geometry = g9; m.material.side = THREE.DoubleSide; m.renderOrder = 9; return m; }); }   /* 焼く光から逃げる帯の両縁に立つ、濃い影。どこからでも、どの向きでも見える */
      f.michi = fx(NOBO, [1.5, 2.1, 2.4]); f.michi.geometry = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); f.michi.material.side = THREE.DoubleSide; f.michi.renderOrder = 6;
      const ds = f.dispose; f.dispose = () => { for (const p of f.yk) { const i = W.plat.indexOf(p); if (i >= 0) W.plat.splice(i, 1); } if (f.dead && c.near(f, c.P) < 160) nokosu(f, c); else so.m.material.dispose(); ds?.(); };
    },
    wake(f, c) { f.play('no_okiru'); f.cd = 2.2; c.A.bell?.(1); c.dust(f.pos, 60, 4); },
    half(f, c) { f.comb = []; f.ykT = c.T + 6; f.orT = c.T + 1; c.A.bell?.(.8); },
    think(f, dt, c) {
      f.T9 = c.T; f.hdt = dt; const so = f.so, q = f.c, k = q?.no, P = c.P, t0 = f.t; if (f.hi8t === undefined || (f.hi8t -= dt) < 0) { f.hi8t = .3; f.hi8 = niwa(c) ? 0 : 1 - hinata(c, f.pos.x, f.pos.y, f.pos.z, 5); }
      const ka = kg(f, c, f.pos.x, f.pos.z); f.hie = max(0, f.hie - dt); so.hi += ((f.hie > 0 ? .25 : 1 - ka) * (f.dead ? 0 : 1) - so.hi) * min(1, dt * 3); if (ka > .5 !== !!f.ka0) { f.ka0 = ka > .5; if (!f.sleep && !f.dead) c.A.bell?.(f.ka0 ? .22 : .12); }
      if (f.dead) { f.noru = 0; return; } if (k && k !== 'kuzu' && k !== 'okiru') f.t = max(0, f.t - dt * .38 * ka);   // 影の中では、手も足も遅い
      if (!f.open && f.hibi > f.max * (f.phase === 2 ? .055 : .045) && k !== 'okiru' && k !== 'kuzu') { f.hibi = 0; f.comb = []; f.c = null; f.play('no_kuzu'); f.open = 1; c.A.slam?.(1); c.shake(1); return; }
      if (f.poise < f.pz * .97) { f.poise = f.pz; if (!f.open) { f.hibi += f.max * .019; c.A.clang?.(1); c.FX.burst?.(f.wo(so.te, Q).clone(), 24, 5, [1.8, 2.4, 2.6, 1], .05, .6); } } /* 弾くと、日の中でもひびが入る。三度で崩れる */
      const d = c.near(f, P), rel = c.wrap(c.angTo(f, P) - f.face);
      if (!q && !f.open && f.cd <= 0 && !P.dead && abs(rel) >= .65 && d < 16) { f.comb = []; f.play(d < 4.5 ? 'no_fumu' : random() < .5 ? 'no_nagi' : 'no_tsuku'); f.cd = rnd(1.0, 1.9); return; } /* 腕は輪の縁を回る。体の向きは待たない */
      if (k === 'tsuku' || k === 'nagi' || k === 'yaku' || k === 'oru') { if (f.t < q.track) { f.tp ??= v(); f.tp.copy(P.pos); f.tp.x += (P.vx ?? 0) * .25; f.tp.z += (P.vz ?? 0) * .25; f.sa = rel; f.R8 = cl(d, 8.5, 14.5); f.muki = f.muki9 ?? 1; } }
      if (k === 'tsuku' && once(f, 'a', q.t1)) { const h = f.wo(so.te, Q); h.y = f.pos.y; const l = H(P.pos.x - h.x, P.pos.z - h.z); c.A.slam?.(1); c.shake(cl(1.2 - l / 30, .3, 1)); c.dust(h, 46, 3.4); if (l < 3.1 && P.pos.y < f.pos.y + 3) c.hurtMe(46 * f.dmg, 72, f.pos, 1); c.ring(h.clone().setY(f.pos.y + .12), 19, 10.5, 26 * f.dmg); }
      if (k === 'nagi') { if (once(f, 's', q.t1 - .05)) { f.muki9 = -(f.muki9 ?? 1); c.A.swing?.(2.4, 1); } if (f.t > q.t1 && f.t < q.t2 && !f.fl.h) { const e = c.wrap(rel - f.ha), r = d; if (f.ha0 !== undefined && abs(e) < .75 && (e * f.muki <= 0) !== (f.he * f.muki <= 0) && r > f.R8 - 4.2 && r < f.R8 + 2.4 && P.pos.y < f.pos.y + 2.6) { f.fl.h = 1; Q.set(f.pos.x, f.pos.y + 1.6, f.pos.z); Q2.copy(P.pos).y += 1.1; if ((c.W.ray?.(Q, Q2, .3) ?? 1) < .97) { c.A.slam?.(.8); c.A.clang?.(1); c.shake(.7); c.dust(P.pos, 20, 2); } else if (c.hurtMe(42 * f.dmg, 74, f.pos, 1) === 0) f.fl.h = 0; } f.he = e; f.ha0 = f.ha; } else f.ha0 = undefined; }
      if (k === 'fumu' && once(f, 'a', q.t1)) { const h = f.wo(so.bs[f.fi > 0 ? AF : BF].position, v()).setY(f.pos.y); c.A.slam?.(.9); c.shake(.8); c.dust(h, 40, 2.6); c.ring(h.clone().setY(f.pos.y + .1), 5.2, 12, 0); if (H(P.pos.x - h.x, P.pos.z - h.z) < 4.6 && P.pos.y < f.pos.y + 2) c.hurtMe(34 * f.dmg, 66, f.pos, 1); }
      if (k === 'yaku') { const N9 = niwa(c); if (N9) { if (f.fl.th === undefined) f.fl.th = N9.th; if (f.t < q.t2 + .2) N9.th = f.fl.th; }   /* 日を縛る：溜めから焼き終わりまで、影は止まる。先に影へ入って待った者は焼かれない */ f.ykT = c.T + (f.phase === 2 ? 17 : 24); if (once(f, 'b', q.t0)) c.A.bell?.(.9); if (f.t > q.t1 && f.t < q.t2) { if (once(f, 'f', q.t1)) { c.A.slam?.(.9); c.shake(.6); } for (const [n, t] of [['h1', q.t1 + .05], ['h2', q.t1 + .5]]) if (f.t > t && !f.fl[n]) { f.fl[n] = 1; const N = niwa(c), inn = !N || H(P.pos.x - N.x, P.pos.z - N.z) < N.r; if (inn && !P.dead && kg(f, c, P.pos.x, P.pos.z) < .45) c.hurtMe(30 * f.dmg, n === 'h2' ? 62 : 34, f.pos, 1); } } if (once(f, 'e', q.t2)) f.hie = 3.2; }
      if (k === 'oru') { if (f.t < .1) f.hb = oreru(f, c); f.orT = c.T + 26; if (f.hb && once(f, 'a', q.t1)) { niwa(c)?.oru([f.hb.x, f.hb.z]); c.A.slam?.(1); c.shake(1); c.dust(v(f.hb.x, f.pos.y + 2, f.hb.z), 60, 4); } if (f.hb) { f.turn(atan2(f.hb.x - f.pos.x, f.hb.z - f.pos.z), 2, dt); } }
      if (k === 'kuzu') { if (once(f, 'a', .75)) { c.A.slam?.(1); c.shake(1); c.dust(f.pos, 26, 3.4); } const on = f.t > NOBORU[0] && f.t < NOBORU[1]; if (on && !(f.noru > 0)) { f.noru = 1; yuka(f, c); } if (f.t > YURE && on) { c.shake(.16); if (random() < .4) c.dust(f.wo(so.c, Q), 6, 3); if (once(f, 'y', YURE)) c.A.bell?.(.7); }
        if (!on && f.noru > 0) { f.noru = 0; const up = P.pos.y > f.pos.y + 1.2 && f.yk.some(p => abs((P.pos.x - p.x) * p.c - (P.pos.z - p.z) * p.s) < p.w + .3 && abs((P.pos.x - p.x) * p.s + (P.pos.z - p.z) * p.c) < p.l + .3); for (const p of f.yk) p.off = true; if (up) { P.fy = P.pos.y; P.inAir = 1; c.hurtMe(14 * f.dmg, 64, f.pos, 1); } } if (f.t > 11.2) f.open = 0; return [0, 0]; }
      if (k === 'okiru') return [0, 0]; return undefined; } });
  /** 寝た腕と輪に、登れる床を合わせる。崩れている間、体は動かない */
  function yuka(f, c) { const so = f.so, b = so.bs, a = f.wo(b[3].position, v()), h = f.wo(b[RT].position, v()), dx = a.x - h.x, dz = a.z - h.z, L = H(dx, dz), [A, B1, B2] = f.yk, u = v(dx / L, 0, dz / L), top = f.pos.y + so.c.y * K + .62; h.addScaledVector(u, -.9); const l = (L + 1.4) / 2; A.x = h.x + u.x * l; A.z = h.z + u.z * l; A.l = l; A.c = u.z; A.s = u.x; A.y0 = f.pos.y + .35; A.y1 = top; const o = f.wo(so.c, v()); for (const [p, r] of [[B1, 0], [B2, PI / 4]]) { p.x = o.x; p.z = o.z; p.c = C(f.face + r); p.s = S(f.face + r); p.y0 = p.y1 = top; } for (const p of f.yk) p.off = false; const m = f.michi; m.position.set(A.x, (A.y0 + A.y1) / 2 + .42, A.z); m.rotation.set(-atan2(A.y1 - A.y0, 2 * l), atan2(u.x, u.z), 0, 'YXZ'); m.scale.set(A.w * 1.7, 1, H(2 * l, A.y1 - A.y0) * .94); }
  /** 影に触れた手足は灯が消え、影が過ぎても 3.4秒は冷えたまま（斬れる印） */
  const DOKO = { [AF]: [AF, 10], [BF]: [BF, 13], 10: [9, 10], 13: [12, 13], [RT]: [RT, 4], [LT]: [LT, 7], 4: [3, 4] };
  /** 登り道：崩れている間、手から芯まで光が流れる。乗れる間だけ出て、揺れ始めたら点滅する */
  function michi(f, dt, c) { const U = f.michi.material.uniforms, on = f.noru > 0 && !f.dead; U.k.value = c.T; U.a.value += ((on ? f.t > YURE ? .35 + .65 * (S(c.T * 16) > 0) : 1 : 0) - U.a.value) * min(1, dt * 9); f.michi.visible = U.a.value > .02; }
  function maku9(f, dt, c, on, u) { const N = niwa(c); if (!N) return; const a = N.th - PI / 4, s = S(a), k = C(a); f.mk9 = (f.mk9 ?? 0) + ((on ? 1 : 0) - (f.mk9 ?? 0)) * min(1, dt * 6); f.maku.forEach((m, i) => { const h = N.hashira[i >> 1], e = i % 2 ? 2.9 : -2.9; m.visible = f.mk9 > .02 && !!h?.on; if (!m.visible) return; const x = h.x + k * e, z = h.z - s * e; let L = 38; const px = x - N.x, pz = z - N.z, b = px * s + pz * k, q = b * b - (px * px + pz * pz - (N.r - .4) ** 2); if (q <= 0) { m.visible = false; return; } L = min(L, -b + Math.sqrt(q)); if (L <= .5) { m.visible = false; return; } m.position.set(x, N.y + .05, z); m.rotation.set(0, a - PI / 2, 0); m.scale.set(L, 2.6, 1); const U = m.material.uniforms; U.a.value = f.mk9 * (.55 + .45 * u); U.k.value = c.T; }); }
  function hieru(f, dt, c) { michi(f, dt, c); const hb = f.so.U.uHb.value; for (const p of f.parts) { if (p === f.shin) continue; const k = f.sleep || f.dead ? 0 : max(kg(f, c, p.p.x, p.p.z), f.hie > 0 ? .7 : 0); if (k > p.sa) { if (p.sa < .5 && k >= .5 && p.b !== 10 && p.b !== 13 && p.b !== 4) c.A.tone?.(210, 90, .25, .05); p.sa = k; } else p.sa = max(k, p.sa - dt / 3.4); for (const b of DOKO[p.b]) hb[b] += ((p.sa > .4 ? .0 : 1) - hb[b]) * min(1, dt * 7); }
    if (f.noru > 0) for (const [b, d] of [[RT, 0], [4, .5], [3, 1]]) hb[b] = 2.2 + 3.2 * max(0, S(c.T * 4.2 - d * 2.2)) ** 3; /* 登れる腕だけ、手から肩へ灯が走る */ }
  /** 腕・足・灯。毎コマ */
  function ugoki(f, dt, c) {
    const so = f.so, q = f.c, k = f.dead ? 'shinu' : f.sleep ? 'neru' : q?.no ?? '', t = f.t, ue = r => 1 - Math.exp(-r * dt), P = c.P, T = c.T, te = Q.set(-2.0 + .1 * S(T * .5), 1.5, .9 + .5 * S(T * .9)), tl = Q2.set(1.9, 2.3, .8 - .4 * S(T * .9)); let kz = 0, kd = 0, r = 3.5, tm = 0, me = 1;
    const pol = (a, R, y, o) => o.set(S(a) * R / K, y / K, C(a) * R / K), lc = p => { const x = p.x - f.pos.x, w = p.z - f.pos.z; return [c.wrap(atan2(x, w) - f.face), H(x, w)]; }, neru = a => { pol(a, 14.0, .25, te); tl.set(2.5, .12, 1.5); };
    if (k === 'tsuku' && f.tp) { const [a, R] = lc(f.tp), R1 = cl(R, 5, 14), u = t / q.t1; kd = t > q.len - 1 ? 0 : 1; r = t > q.t1 - .16 ? 30 : 5; if (t < q.t1 - .16) pol(a - .1, R1 * .62, 12 + 3 * ss(u * 1.3), te); else pol(a, R1, .30, te); if (t > q.t1 + 1.5) r = 3; tl.set(1.9, .12, 1.6); }
    if (k === 'nagi') { const u = cl((t - q.t1) / (q.t2 - q.t1), 0, 1), a = (f.sa ?? 0) + (f.muki ?? 1) * (-1.55 + 3.1 * u); f.ha = a; kd = t < 3.2 ? 1 : 0; r = t > q.t1 ? 40 : 4.5; pol(a, f.R8 ?? 12, t < q.t1 ? 3.2 : 1.1, te); if (t > q.t2 + .5) r = 3; tl.set(1.9 * (f.muki ?? 1) > 0 ? 1.9 : 1.6, .12, 1.4); if (t > q.t1 && t < q.t2 && random() < .9) { f.wo(so.bs[RT].position, tv).y = f.pos.y + .2; c.dust(tv, 7, 2.4); } }
    if (k === 'yaku') { const u = cl((t - q.t0) / (q.t1 - q.t0), 0, 1); te.set(-2.7, 5.4, .3); tl.set(2.2, 5.0, .2); tm = t > q.t0 && t < q.t2 ? .25 + .75 * u : 0; r = 2.5; }
    if (k === 'oru' && f.hb) { const [a, R] = lc(f.hb); kd = .4; r = t > q.t1 - .2 ? 26 : 4; pol(a + (t < q.t1 - .2 ? -.8 : t > q.t1 ? .35 : .0), min(R, 15.5) * (t < q.t1 - .2 ? .8 : 1), 10, te); }
    if (k === 'fumu') { const u = t / q.t1; if (!f.fl.i) { f.fl.i = 1; f.fi = c.wrap(c.angTo(f, P) - f.face) > 0 ? 1 : -1; } so.fu9 = { i: f.fi, y: t < q.t1 ? 1.25 * ss(u * 1.6) * (u > .88 ? max(0, 1 - (u - .88) / .12) : 1) : 0 }; } else so.fu9 = null;
    if (k === 'kuzu') { kz = t < 10.4 ? 1 : 0; f.ka9 ??= (a => cl(a > -1.4 ? a - .55 : a + .55, -2.5, -.45))(c.wrap(c.angTo(f, P) - f.face)); /* 腕は、遊び手から斜めに見える向きへ寝かせる（正面だと坂に見えない） */ neru(f.ka9); r = t < 10.4 ? 7 : 2.5; if (t > YURE) { te.x += .03 * S(T * 40); tm = .8 * cl((t - YURE) / 1.4, 0, 1); } me = t > .4 && t < YURE ? .30 : 1; } else f.ka9 = undefined;
    if (k === 'okiru') { kz = t < 1.6 ? 1 : 0; if (kz) neru(-.32); r = 2; tm = t > .6 && t < 2.4 ? .7 : 0; } if (k === 'neru') { kz = 1; neru(-.32); r = 9; me = .02; } if (k === 'shinu') { kz = 1; neru(-.9); r = 1.1; me = 0; }
    so.te.lerp(te, ue(r)); so.tl.lerp(tl, ue(min(r, 6))); so.kz += (kz - so.kz) * ue(k === 'shinu' ? .9 : k === 'kuzu' && kz ? 5 : 1.8); so.kg += (kd - so.kg) * ue(3.2); so.tm += (tm - so.tm) * ue(4); so.me += (me - so.me) * ue(f.dead ? .7 : 2.2); f.miu = (f.miu ?? 0) + ((k === 'yaku' && t < q.t2 ? 1 : 0) - (f.miu ?? 0)) * ue(3); so.ugoku(dt); so.bs[SHIN].position.y += (k === 'kuzu' ? .74 : 0) * ss((so.kz - .6) / .35); // 崩れると、芯が輪の上へ浮く
    for (const p of f.parts) { f.wo(so.bs[p.b].position, p.p); if (p.up) p.p.y += p.up; if (p === f.shin) p.solid = f.noru > 0 ? 1 : 0; p.off = f.sleep || f.dead || p === f.shin && !(f.noru > 0) || p.b === 10 && so.kz > .5 || p.b === 13 && so.kz > .5; if (p !== f.shin && p.solid !== 0) p.solid = so.kz > .5 ? 0 : 1; if (p.solid === 0 && (p.b === AF || p.b === BF || p.b === 10 || p.b === 13) && so.kz < .4) p.solid = 1; }
    hieru(f, dt, c);
    // 足が着くと、地が鳴って沈む
    if (!f.sleep && !f.dead) [AF, BF].forEach((b, i) => { const y = so.bs[b].position.y; if (y > .10) f.asi[i] = 1; else if (f.asi[i] && y < .03) { f.asi[i] = 0; const p = f.wo(so.bs[b].position, v()).setY(f.pos.y + .06), d = H(p.x - P.pos.x, p.z - P.pos.z); if (k !== 'fumu') { c.A.slam?.(cl(.55 - d / 90, .1, .5)); c.shake(cl(.42 - d / 80, .05, .4)); c.dust(p, 14, 2); } const m = f.ato[f.an++ % 6]; m.position.copy(p); m.rotation.y = f.face; m.scale.set(1.9, 1, 2.3); m.t9 = 0; m.visible = true; } });
    for (const m of f.ato) if (m.visible) { m.t9 += dt; m.material.uniforms.a.value = cl(9 - m.t9, 0, 1); if (m.t9 > 9) m.visible = false; }
    const y = f.yaku, on = k === 'yaku' && t > q.t0 && t < q.t2 + .4; f.koge = on && t > q.t1 ? min(1, (f.koge ?? 0) + dt * 3) : max(0, (f.koge ?? 0) - dt * .28); y.material.uniforms.a9.value = f.koge; maku9(f, dt, c, on && t < q.t2, cl((t - (q?.t0 ?? 0)) / 2.4, 0, 1)); y.visible = on || f.koge > .01; if (!on && y.visible) { y.material.uniforms.a.value = f.koge; y.material.uniforms.k.value = .22 * f.koge; } if (on) { const N = niwa(c), u = y.U; if (N) { y.position.set(N.x, N.y + .10, N.z); const a = N.th - PI / 4; u.d9.value.set(S(a), C(a)); N.hashira.forEach((h, i) => { u.p6.value[i].z = h.on ? 1 : 0; }); } else y.position.copy(f.pos).y += .1; y.scale.setScalar(u.o9.value.z); y.scale.y = 1; const e = y.material.uniforms, w = cl((t - q.t0) / (q.t1 - q.t0), 0, 1); e.k.value = t > q.t1 ? .15 + 1.25 * cl((q.t2 + .4 - t) / .5, 0, 1) : .20 + .42 * w; e.a.value = min(1, (t - q.t0) * 2); }
    if (f.dead && !f.ow9) { f.ow9 = 1; c.A.bell?.(.6); }
  }
  const tv = v();
  /** 倒れた姿は、その場に残る。離れたら外す */
  function nokosu(f, c) { const G = f.so.G; f.body.root.updateMatrixWorld(true); c.R.scene.attach(G); L.push({ G, m: f.so.m, p: f.pos.clone() }); }
  let ok = 0; Object.assign(FOES[ID], { mesh8: undefined, ready: () => ok, load: () => Promise.all([junbi(E, 'player', [], []), ...[...new Set(NB)].map(kata)]).then(() => { ok = 1; }) });
}
// ---------- 褒美：日陰の壁は、スタミナを使わずに登れる（跳び付きは使う） ----------
export function hikage(E) {
  let ht = 0, hg = 0, st0 = 0, wt = 0; E.hito.push({ update(dt, c) { const P = c.P; for (let i = L.length; i--;) if (H(L[i].p.x - P.pos.x, L[i].p.z - P.pos.z) > 190) { L[i].G.removeFromParent(); L[i].m.material.dispose(); L.splice(i, 1); }
    if (!c.S?.slain?.includes(ID)) return; if (P.cl && (ht -= dt) < 0) { ht = .25; const s = c.R.sun, y = s.position.y - s.target.position.y, N = c.W.tk?.niwaKage?.(P.pos.x, P.pos.z) ?? 0; hg = y > .02 * s.position.distanceTo(s.target.position) && (N > .5 || !hinata(c, P.pos.x, P.pos.y, P.pos.z, 1.3)) ? 1 : 0; }
    if (hg && P.cl && !P.dead && P.stm < st0 && st0 - P.stm < 1.5) P.stm = st0; st0 = P.stm;
    if (!c.S.kage9 && !c.boss) { wt += dt; if (wt > 7) { c.S.kage9 = 1; c.save?.(); import('../gear.js').then(g => g.fuda?.({ t: 'oo', ic: 'eye', name: '日陰', sub: '日縛りのバルドゥームを討った', line: '日陰の壁は、スタミナを使わずに登れる' })); } } }, clear() { } });
}
