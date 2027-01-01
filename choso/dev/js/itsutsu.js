// 主へ向かう道の、四体の主（docs/46-nushi.md）。覚える事が、一体ごとに違う
//  首傾げのホウ（葦原）　　：矢は、首を傾けた側から曲がって来る。楯は一枚で二本まで。二本止めると矢筒を取り落とす。後半は弓を捨てて走って来る。楯で目を切ると見失う
//  型抱きのモリ（王都）　　：胸・腕・脚の三つの殻。前から斬れば胸、横は腕、後ろは脚。割った所の技は、もう来ない
//  髪長のモクヨ（大裂け目）：自分は動かない。這って来る髪を、足もとへ来た時に斬る。二房（後半は三房）斬ると、櫛を探して手が止まる
//  足裏のサキガケ（白嶺）　：氷の裏にもう一人居て、足の裏を追って来る。立ち止まった足をつかむ。跳んだ後だけ、二人の足が離れる
import { THREE } from './engine.js';
import { aizuFx } from './aizu.js';
import { STF } from './moves_foes.js';
import { K as KEY } from './char.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), S = Math.sin, C = Math.cos, H = Math.hypot, cl = (x, a, b) => Math.min(b, Math.max(a, x)), IX = Object.fromEntries(KEY.map((k, i) => [k, i]));
const seg = (ax, az, bx, bz, x, z) => { const u = bx - ax, w = bz - az, l = u * u + w * w || 1, t = cl(((x - ax) * u + (z - az) * w) / l, 0, 1); return [H(ax + u * t - x, az + w * t - z), t]; };
export function itsutsu({ E, lord, ctxA }) {
  const { strap, FACE, gy, shot } = E;
  const osu = (P, f, L, r) => { for (const q of L) if (q.on) for (const o of [P, f]) { const x = o.pos.x - q.x, z = o.pos.z - q.z, l = H(x, z), m = r + o.r * .9; if (l < m && l > .01) { o.pos.x = q.x + x / l * m; o.pos.z = q.z + z / l * m; } } };
  const taosu = (q, dt) => { if (q.on || !q.m || q.t > 3) return; q.t += dt; const u = Math.min(1, q.t * 1.6); q.m.rotation.x = q.r0 + (Math.PI / 2 - .06) * u * u * (q.dir ?? 1); if (q.t > 1) q.m.position.y -= dt * .25; };
  const heru = (f, n, half) => { const h0 = f.onHit; f.onHit = h => half(h0?.(h) ?? h); };

  // ================= 葦原：首傾げのホウ =================
  const TATE = [[-6, -9], [6.5, -11], [0, -3.5], [-8.5, 2.5], [8, 4], [-1.5, 10], [6, 16], [-7.5, 17]], G1 = { lo: 8, hi: 14, bk: 1, walk: 2.4, run: 3.8, side: 1.0 }, G2 = { lo: 3.5, hi: 6.5, bk: 1, walk: 3.0, run: 6.2, side: 2.4 }, gapH = { ...G1 };
  const yumi = f => { const mk = (g, m, s = 1) => { const o = new THREE.Mesh(g, m); o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; }; f.bow = mk(E.G.bow, E.MT.prop, 1.25); f.body.root.add(f.bow); f.str = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), E.MT.string); f.bow.add(m); return m; }); };
  E.SHOOT.hou = (f, ctx) => { // 傾けた側へふくらみ、楯を回り込んで来る矢。音はしない
    const { P } = ctx, s = f.kata ?? 1, p0 = f.body.wp('handL', v()), to = v(P.pos.x + (P.vx ?? 0) * 0, P.pos.y + 1.1, P.pos.z), d = H(to.x - p0.x, to.z - p0.z), a = Math.atan2(to.x - p0.x, to.z - p0.z); const m = new THREE.Mesh(E.G.arrow, E.MT.prop); m.scale.setScalar(1.5); m.frustumCulled = false; ctx.R.scene.add(m); f.left8.push(m);
    const c = p0.clone().lerp(to, .58).add(v(C(a) * s * d * .40, .3, -S(a) * s * d * .40)); (f.ya ??= []).push({ m, p0, c, to, t: 0, T: .50 + d / 30, last: p0.clone() }); f.kazu = (f.kazu ?? 0) + 1; ctx.A.swing?.(1.5, .3); };
  lord('boss_ashi_fukurou', { p: 'ho', v8: ['v_archer/alert', .78], mesh: 'archer', name: '月射ちのホルウェル', say: '矢の来る側：首の傾く側', tint: [1.15, 1.12, 1.02], tr: 4.4, cd: [.55, .6], gap: gapH,
    body: { sc: 1.42, r: .34, h: 1.85, hp: 900, pz: 90, echo: 2000, quake: 0, step: .4 }, arm(f) { strap(f, [E.G.shaft, E.MT.prop], [], .80); yumi(f); },
    make(f) { f.layer = q => { const k = f.kata8 ?? 0; q[IX.sd] += .17 * k; q[IX.hh] -= .55 * k; q[IX.hp] += .10 * Math.abs(k); }; f.kazu = 0; }, half(f) { f.comb = []; f.play('ho_suteru'); },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx, c = f.c, g = H(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.r - P.r; Object.assign(gapH, f.suteta ? G2 : G1);
      if (!f.tate) f.tate = TATE.map(([x, z], i) => { const m = new THREE.Mesh(E.G.board, E.MT.prop), X = ar.x + x * ar.w / 14, Z = ar.z + z * ar.l / 25, y = gy(X, Z, ar.y + 2); m.scale.set(2.9, 1.5, 2.2); m.position.set(X, y + .92, Z); m.rotation.set(0, (i * 1.3 % .8) - .4, 0); m.castShadow = m.receiveShadow = true; ctx.R.scene.add(m); f.left8.push(m); return { x: X, z: Z, m, on: 1, hp: 2, r0: 0, t: 0 }; });
      osu(P, f, f.tate, .55); f.tate.forEach(q => taosu(q, dt)); const waru = q => { q.on = 0; q.t = 0; q.dir = Math.random() < .5 ? 1 : -1; ctxA(ctx, 'impact/wood_axe', q.m.position, { dB: 3, r: .8 }); ctx.dust(q.m.position, 14, 1); };
      if (c?.kata8 && !f.fl.ka) { f.fl.ka = 1; f.kata = Math.random() < .5 ? 1 : -1; }
      f.kata8 = (f.kata8 ?? 0) + ((c?.kata8 && f.t < c.shoot[0] + .15 ? f.kata : 0) - (f.kata8 ?? 0)) * Math.min(1, dt * 9);
      // 矢
      if (f.ya?.length) f.ya = f.ya.filter(y => { y.t += dt; const u = Math.min(1, y.t / y.T), w = 1 - u, p = v(w * w * y.p0.x + 2 * u * w * y.c.x + u * u * y.to.x, w * w * y.p0.y + 2 * u * w * y.c.y + u * u * y.to.y, w * w * y.p0.z + 2 * u * w * y.c.z + u * u * y.to.z), D = p.clone().sub(y.last); if (D.lengthSq() > 1e-6) y.m.quaternion.setFromUnitVectors(v(0, 1, 0), D.normalize()); y.m.position.copy(p); if (u > .08) ctx.FX.add(p, { x: 0, y: 0, z: 0 }, [.9, .88, .74, .5], .05, .22, 0, 1, -.1);
        const owari = () => { y.m.removeFromParent(); f.left8.splice(f.left8.indexOf(y.m), 1); return false; }; for (const q of f.tate) if (q.on && u > .12 && seg(y.last.x, y.last.z, p.x, p.z, q.x, q.z)[0] < .88 && p.y < q.m.position.y + 1.1) { ctxA(ctx, 'impact/wood_hammer', p, { dB: -2, r: 1.3 }); f.tomeru = (f.tomeru ?? 0) + 1; if (--q.hp <= 0) waru(q); return owari(); }
        if (seg(y.last.x, y.last.z, p.x, p.z, P.pos.x, P.pos.z)[0] < P.r + .20 && p.y < P.pos.y + P.h + .1) { ctx.hurtMe(24 * f.dmg, 42, y.last, 0); return owari(); } y.last.copy(p); return u < 1 || owari(); });
      if (f.cn === 'ho_suteru' && f.t > .7 && !f.suteta) { f.suteta = 1; f.bow.visible = false; f.st = STF.ho2; f.body.weapon.removeFromParent(); strap(f, [E.G.wedgeknife, E.MT.prop], [], .78, .95); ctxA(ctx, 'impact/wood_hammer', f.pos, { dB: 0, r: 1.1 }); ctx.tip('隠れ場所：楯の陰', 3); } if (f.phase === 2 && !f.suteta && !f.c) f.play('ho_suteru');
      if (!f.suteta) { if ((f.tomeru ?? 0) >= 2 && !c) { f.tomeru = 0; f.play('ho_otosu'); ctxA(ctx, 'work/keys', f.pos, { dB: 4, r: .9 }); return [0, 0]; } // 二本止められると、矢筒を取り落とす
        if (!c && g < 3.2 && T > (f.hikuT ?? 0)) { f.hikuT = T + 6.5; f.play('ho_hiku'); return [0, 0]; } return null; }
      // 後半：走り込みの後、間に楯があれば見失う
      if (f.cn === 'hk_tobi' || f.cn === 'hk_kiri') { f.fl.h0 = Math.max(f.fl.h0 ?? 0, P.hp); if (!f.fl.w8) for (const q of f.tate) if (q.on && f.t > c.hit[0] && f.t < c.hit[1] && H(q.x - f.pos.x, q.z - f.pos.z) < 1.5) { f.fl.w8 = 1; if (--q.hp <= 0) waru(q); break; }
        if (f.cn === 'hk_tobi' && f.t > c.hit[1] + .12 && !f.fl.mi) { f.fl.mi = 1; f.tobu = (f.tobu ?? 0) + 1; const kage = f.tate.some(q => (q.on || q.t < .8) && (() => { const [d, t] = seg(f.pos.x, f.pos.z, P.pos.x, P.pos.z, q.x, q.z); return d < 1.0 && t > .02 && t < .98; })()); if (P.hp >= f.fl.h0 - .5 && (kage || f.tobu >= 5 && !f.tate.some(q => q.on))) { f.tobu = 0; f.comb = []; f.play('hk_sagasu'); return [0, 0]; } } }
      return null;
    } });

  // ================= 王都：型抱きのモリ =================
  const KARA = { mune: ['chest', [0, -.02, .16], 1.05], udeL: ['foreL', [0, -.10, 0], .62], udeR: ['foreR', [0, -.10, 0], .62], ashiL: ['shinL', [0, -.16, .02], .68], ashiR: ['shinR', [0, -.16, .02], .68] };
  lord('boss_oto_igatamori', { p: 'ig', v8: ['v_giant/alert', .72], mesh: 'giant', name: '生ける鋳型', say: '殻の割り方：胸は前、腕は横、脚は後ろ', tint: [.92, .74, .58], tr: 2.5, cd: [.7, .6], gap: { lo: .6, hi: 2.2, walk: 1.9, run: 3.4, side: .35 },
    body: { sc: 2.15, r: .44, h: 1.95, hp: 1500, pz: 9999, echo: 2600 }, arm(f) { strap(f, [E.G.none, E.MT.string], [], .5); },
    make(f, ctx) {
      f.kara = { mune: 190, ude: 190, ashi: 190 }; f.men = {}; const mt = f.tsuchi = E.MT.prop.clone(); mt.color = new THREE.Color(.62, .44, .32); for (const [k, [b, p, s]] of Object.entries(KARA)) { const m = new THREE.Mesh(E.G.rock, mt); m.scale.set(s, s * (b === 'chest' ? .95 : 1.25), s); m.position.set(...p); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; f.body.b[b]?.add(m); f.men[k] = m; }
      heru(f, 0, h => { if (f.dead || f.open || f.sleep) return h; const e = Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)), k = e < .85 ? 'mune' : e < 2.15 ? 'ude' : 'ashi'; f.kara8 = k; if (f.kara[k] <= 0) return { ...h, dm: h.dm * 1.1, ps: 0 }; f.kara[k] -= h.dm * (h.hv ? 1.4 : 1); ctx.A.clang?.(.35); ctx.dust(h.at ?? f.pos, 5, .5); if (f.kara[k] <= 0) f.wareru = k; return { ...h, dm: h.dm * .30, ps: 0, blocked: 1 }; });
    }, free(f) { f.tsuchi.dispose(); },
    think(f, dt, ctx) {
      const { P, T } = ctx, c = f.c; if (f.wareru) { const k = f.wareru; f.wareru = null; for (const n in f.men) if (n.startsWith(k)) { const m = f.men[n]; m.visible = false; const p = m.getWorldPosition(v()); for (let i = 0; i < 16; i++) ctx.FX.add(p, { x: rnd(-3, 3), y: rnd(.5, 4), z: rnd(-3, 3) }, [.34, .22, .15, 1], rnd(.05, .16), 1.1, -11); } ctxA(ctx, 'impact/wood_axe', f.pos, { dB: 6, r: .45 }); ctx.A.clang?.(1.1); ctx.shake(.6); f.comb = []; f.play('ig_ware'); f.wareT = T; return [0, 0]; }
      // 三つとも割ると、床の土をかき寄せて、鋳直す
      if (!f.c && f.kara.mune <= 0 && f.kara.ude <= 0 && f.kara.ashi <= 0 && T - (f.wareT ?? 0) > 7) { f.play('ig_naosu'); return [0, 0]; } if (f.cn === 'ig_naosu' && f.t > 1.5 && !f.fl.na) { f.fl.na = 1; for (const k in f.kara) f.kara[k] = 130; for (const n in f.men) f.men[n].visible = true; ctxA(ctx, 'work/plank_give', f.pos, { dB: 3, r: .5 }); ctx.dust(f.pos, 30, 2); }
      if (f.cn === 'ig_iki' && f.t > c.iki && !f.fl.ik) { f.fl.ik = 1; ctx.A.slam?.(.4); for (let i = 0; i < 6; i++) for (const s of f.phase === 2 ? [-.30, 0, .30] : [0]) { const r = 2.4 + i * 1.9, a = f.face + s, p = v(f.pos.x + S(a) * r, f.pos.y + .5, f.pos.z + C(a) * r); shot({ k: 'zone', kind: 'fire', p, r: 1.15, tell: .70 + i * .07, dm: 22 * f.dmg, ps: 46 }); } }
      return null;
    } });

  // ================= 大裂け目：髪長のモクヨ =================
  const KAMI = 'void main(){ float r=length(p.xz)+1e-4; if(r>1.) discard; float g=atan(p.x,p.z)+.9*r+.25*sin(t*.3+r*6.), s=n2(vec2(g*21.,r*3.))*.6+n2(vec2(g*57.,r*7.-t*.12))*.4, e=smoothstep(1.,.45,r+.25*(s-.5)); float st=smoothstep(.40,.72,s); gl_FragColor=vec4(mix(vec3(.008,.010,.010),vec3(.050,.058,.052),st*st),e*(.72+.26*st)*a); }';
  aizuFx(KAMI);
  // 長い髪：頭の周りから落ち、床を這って広がる帯。毎コマ、頭の位置から作り直す
  const NS = 110, NP = 13; const kamige = (f, ctx) => {
    const g = new THREE.BufferGeometry(), n = NS * NP * 2, A = new Float32Array(n * 3), N = new Float32Array(n * 3), I = []; for (let i = 0; i < NS; i++) for (let j = 0; j < NP - 1; j++) { const a = (i * NP + j) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x040505, roughness: .74, envMapIntensity: .16, side: 2 })); m.castShadow = true; m.frustumCulled = false; ctx.R.scene.add(m); const Q = Array.from({ length: NS }, (_, i) => ({ a: .30 + (i + Math.random() * .7) / NS * 5.68, l: 1.6 + 5.0 * Math.random() ** 1.6, w: .035 + .05 * Math.random(), k: rnd(0, 6.28), r: rnd(.85, 1.15), c: rnd(-.55, .55) })); /* 束に割り、首で一度くびれさせ、肩で左右に広げ、顔の前は空け、向きを一本ずつ変える：揃えて垂らすと、太い柱に見えた */ for (const q of Q) { const t = Math.floor(q.a * 2.6 + .3 * S(q.a * 7)), h = S(t * 12.9898) * 43758.5453 % 1; q.a += (((t + .5) / 2.6) - q.a) * .42; q.a = .74 + (q.a - .30) * .82; q.e = Math.random() < .42 ? .34 + .42 * Math.random() : 1; q.s = C(q.a) > 0 ? .34 * Math.sign(S(q.a)) * C(q.a) : 0; q.g = .09 + .20 * Math.random(); q.kt = .125 * S(q.a) ** 2 * (1 + .5 * h) + .09 * Math.max(0, -C(q.a)) ** 2 + .04 * h; q.n = rnd(-1.1, 1.1); q.w = .012 + .062 * Math.random() ** 2.2; if (Math.random() < .14) { q.kt += .03; q.w *= .45; } } f.ke = { m, g, A, N, Q };
    for (let i = 0; i < NS; i++) if (Q[i].e < 1) for (let t = (i * (NP - 1) + 6) * 6, k = 0; k < (NP - 7) * 6; k++) I[t + k] = 0; g.setIndex(I); /* 途中で終わる毛は、床の分を描かない */
    // 冠：流木の歯を並べた輪を、髪に沈めたもの。丈は揃えず、片側が折れている（額だけに立てると、紙の冠に見えた）
    const P = [], J = [], to = (x, y, z) => P.push(x, y, z) / 3 - 1, K = 18; for (let i = 0; i < K; i++) { const a = i / K * 2 * Math.PI, H9 = [.19, .12, .16, .035, .03, .07, .05, .09, .06, .08, .05, .10, .07, .11, .06, .15, .10, .21][i], w = .075, L = (da, y, r) => to(S(a + da) * r, y, C(a + da) * r * 1.12); const n = P.length / 3; for (const [y, r] of [[-.026, .119], [.018, .125]]) for (const d of [-1, 0, 1]) L(d * Math.PI / K, y + .010 * S(i * 3 + d), r + (d ? 0 : .012)); L(.16 * S(i * 5), .018 + H9, .130 + H9 * (.22 + .2 * S(i * 7) ** 2)); L(-w, .018, .112); L(w, .018, .112); J.push(n, n + 1, n + 4, n, n + 4, n + 3, n + 1, n + 2, n + 5, n + 1, n + 5, n + 4, n + 3, n + 4, n + 6, n + 4, n + 5, n + 6, n + 5, n + 8, n + 6, n + 8, n + 7, n + 6, n + 7, n + 3, n + 6); }
    const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); c.setIndex(J); const c2 = c.toNonIndexed(); c.dispose(); c2.computeVertexNormals(); const k = f.ke.k = new THREE.Mesh(c2, new THREE.MeshStandardMaterial({ color: 0x6a5f4e, roughness: .82, envMapIntensity: .6, side: 2 })); k.castShadow = true; k.frustumCulled = false; k.position.set(0, .112, .006); k.rotation.x = -.14; f.body.b.head.add(k);
  };
  const kamigeUp = (f, T) => { const { A, N, Q, g, m } = f.ke, s = f.sc, h = f.body.wp('head', v()), y0 = f.pos.y + .035; m.visible = f.body.root.visible && h.y > y0 - .1; if (!m.visible) return; const top = h.y + .200 * s; let o = 0; for (const q of Q) { const a = q.a + f.face, sa = S(a), ca = C(a); for (let j = 0; j < NP; j++) { const u = j / (NP - 1); let r, y, b = a; if (j < 7) { const t = Math.max(0, (j - 3) / 3), D = [[.010, 0], [.066, .014], [.104, .055], [.113, .175]][Math.min(j, 3)], g9 = [0, q.g, .56, 1][Math.max(0, j - 3)] * (j > 4 ? q.e : 1); b += q.s * g9; r = (D[0] + (.072 + .17 * q.r) * g9 * g9 + q.kt * [0, .55 + 2.2 * q.g, 1.30, .30][Math.max(0, j - 3)] + .022 * S(q.k * 7 + j * 1.9) * Math.min(1, j / 3)) * s; y = j < 4 ? top - D[1] * s : top - .205 * s - (top - .205 * s - y0) * g9; } else if (q.e < 1) { o += 6; continue; } else { const t = (j - 6) / (NP - 7); r = (.184 + .17 * q.r + .30 * q.kt) * s + q.l * t; y = y0 + .05 * S(T * 1.7 + q.k + t * 5) * (1 - t) + .02; b = a + q.s + q.c * t + .10 * S(T * .9 + q.k + t * 4) * t; } y = Math.max(y, y0); const X = h.x + S(b) * r, Z = h.z + C(b) * r, w = q.w * s * .5 * (1 - .75 * u * u) * (j < 7 ? 1.35 - .10 * j + .35 * S(q.k * 5 + j * 2.3) : .75) * (j === 0 ? .5 : 1) * (j === 6 && q.e < 1 ? .1 : 1), nx = u < .5 ? sa : 0, ny = u < .5 ? .35 : 1, nz = u < .5 ? ca : 0; for (const e of [-1, 1]) { A[o] = X + C(b) * w * e; A[o + 1] = y; A[o + 2] = Z - S(b) * w * e; N[o] = nx + C(b) * (e * .5 + q.n); N[o + 1] = ny; N[o + 2] = nz - S(b) * (e * .5 + q.n); o += 3; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  lord('boss_sake_mokuzu', { p: 'mo', v8: ['v_monk/idle', .82], mesh: 'laundress', name: '生き髪の妃', say: '弱点：這って来る髪', tint: [.70, .82, .74], tr: 2.2, cd: [.55, .6], gap: { lo: 0, hi: 99, walk: 0, run: 0, side: 0 },
    body: { sc: 2.7, r: .36, h: 1.45, hp: 1250, pz: 9999, echo: 2600, step: 0, quake: 0 }, arm(f) { strap(f, [E.G.none, E.MT.string], [], .5); },
    make(f, ctx) { const m = f.kami = E.fx('disc', KAMI, {}, 0); m.scale.set(11, 1, 11); m.renderOrder = 6; ctx.R.scene.add(m); f.fusa = []; f.kitta = 0; f.kirare = 0; f.kuro = new THREE.MeshStandardMaterial({ color: 0x040505, roughness: .55, envMapIntensity: .3 }); f.maru = new THREE.SphereGeometry(1, 18, 10); kamige(f, ctx); f.after = () => kamigeUp(f, ctx.T); heru(f, 0, h => { if (!f.open && !f.sleep) f.kirare++; return h; }); },
    free(f) { f.ke.m.removeFromParent(); f.ke.g.dispose(); f.ke.m.material.dispose(); f.ke.k.geometry.dispose(); f.ke.k.material.dispose(); f.kami.removeFromParent(); f.kami.material.dispose(); f.kuro.dispose(); f.maru.dispose(); },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx, c = f.c, g = H(P.pos.x - f.pos.x, P.pos.z - f.pos.z) - f.r - P.r; f.kami.position.set(f.pos.x, f.pos.y + .06, f.pos.z); f.kami.visible = f.body.root.visible;
      const hanasu = q => { q.m.removeFromParent(); const i = f.left8.indexOf(q.m); if (i >= 0) f.left8.splice(i, 1); return false; };
      if (c?.fusa && f.t > c.fusa && !f.fl.fu) { f.fl.fu = 1; const n = f.phase === 2 ? 3 : Math.random() < .5 ? 2 : 1, a = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(f.maru, f.kuro); m.castShadow = true; ctx.R.scene.add(m); f.left8.push(m); f.fusa.push({ m, x: f.pos.x, z: f.pos.z, a: a + (i - (n - 1) / 2) * .75, t: -i * .55, go: 0 }); } ctxA(ctx, 'water/drip', f.pos, { dB: 4, r: .6 }); }
      const sw = P.fl?.sw && P.fl !== f.pfl; if (sw) f.pfl = P.fl; f.swT = sw ? T : f.swT ?? -9; // 遊び手が振った時
      f.fusa = f.fusa.filter(q => { q.t += dt; if (q.t < 0) { q.m.visible = false; return true; } q.m.visible = true; const dx = P.pos.x - q.x, dz = P.pos.z - q.z, d = H(dx, dz), e = ctx.wrap(Math.atan2(dx, dz) - q.a), sp = 5.4; q.a += cl(e, -1.5 * dt, 1.5 * dt); q.x += S(q.a) * sp * dt; q.z += C(q.a) * sp * dt; q.go += sp * dt; const y = gy(q.x, q.z, f.pos.y + 1.5), k = Math.min(1, q.t * 4), up = .24 + .20 * cl(1 - d / 3, 0, 1); q.m.position.set(q.x, y - .04, q.z); q.m.rotation.y = q.a; q.m.scale.set(.34 * k, up * k, (.95 + .12 * S(T * 17 + q.go)) * k); if (Math.random() < dt * 16) ctx.dust(v(q.x, y, q.z), 1, .4);
        if (T - f.swT < .16 && d < 2.35 && Math.abs(ctx.wrap(Math.atan2(-dx, -dz) - P.face)) < 1.25 && !P.dead) { f.kitta++; ctxA(ctx, 'impact/flesh_whip', q.m.position, { dB: 2, r: 1.3 }); for (let i = 0; i < 14; i++) ctx.FX.add(q.m.position, { x: rnd(-2, 2), y: rnd(1, 4), z: rnd(-2, 2) }, [.02, .03, .03, 1], rnd(.04, .10), .9, -9); ctx.shake(.18); ctx.vib(12); return hanasu(q); }
        if (d < .62 + P.r && !P.dead) { ctx.hurtMe(20 * f.dmg, 46, v(q.x, y, q.z), 0); ctxA(ctx, 'water/plunge', q.m.position, { dB: -4, r: 1.4 }); return hanasu(q); } return q.go < 17 || hanasu(q); });
      if (f.kitta >= (f.phase === 2 ? 3 : 2) && !f.open && !f.under && (!c || !c.hit)) { f.kitta = 0; f.kirare = 0; f.comb = []; f.play('mo_kushi'); ctxA(ctx, 'work/keys', f.pos, { dB: 4, r: .7 }); return [0, 0]; } // 櫛を探す
      if (!c && f.kirare >= 4) { f.kirare = 0; f.play('mo_kakure'); return [0, 0]; } // 髪に沈んで、離れた所へ
      if (f.cn === 'mo_kakure') { const u = f.t; if (u > .55 && !f.fl.id) { f.fl.id = 1; ctxA(ctx, 'water/plunge', f.pos, { dB: 2, r: .8 }); const a0 = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z); let b = null; for (let i = 0; i < 14; i++) { const a = a0 + rnd(-1.4, 1.4) + (i > 6 ? 3 : 0), r = rnd(8.5, 11), x = P.pos.x + S(a) * r, z = P.pos.z + C(a) * r; if (Math.abs(x - ar.x) < ar.w - 1.5 && Math.abs(z - ar.z) < ar.l - 1.5 && Math.abs(gy(x, z, ar.y + 2) - ar.y) < 1.2) { b = [x, z]; break; } } if (b) { f.pos.x = b[0]; f.pos.z = b[1]; f.pos.y = gy(b[0], b[1], ar.y + 2); f.home.x = b[0]; f.home.z = b[1]; } f.face = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); } f.rise = u < .55 ? -2.4 * f.sc * .5 * (u / .55) ** 2 : u < 1.0 ? -2.4 * f.sc * .5 * (1 - (u - .55) / .45) : 0; } else f.rise = 0;
      return null;
    } });

  // ================= 白嶺：足裏のサキガケ =================
  const KAGE = 'void main(){ float r=length(p.xz*vec2(1.,.62))+1e-4, n=n2(p.xz*5.+t*.6)*.5+n2(p.xz*13.)*.3; float e=smoothstep(.62,.12,r+.28*(n-.4)); if(e<.01) discard; gl_FragColor=vec4(mix(vec3(.010,.022,.034),vec3(.16,.30,.36),k*(.4+.6*n)),e*(.62+.30*k)*a); }';
  aizuFx(KAGE);
  lord('boss_shimo_zou', { p: 'sk', v8: ['v_knight/alert', .92], mesh: 'saltstatue', name: '薄氷の兄弟', say: '停止厳禁：氷の下の手', tint: [.72, .92, 1.10], tr: 3.4, cd: [.6, .6], gap: { lo: 2.2, hi: 5.0, bk: .9, walk: 3.0, run: 5.2, side: 1.9 },
    body: { sc: 1.55, r: .36, h: 1.95, hp: 1500, pz: 130, echo: 3000, step: .4, quake: 0 }, arm(f) { strap(f, [E.G.wedgeknife, E.MT.prop], [], 1.15, 1.05); },
    make(f, ctx) { const m = f.shita = E.fx('disc', KAGE, {}, 0); m.scale.set(1.35, 1, 1.35); m.renderOrder = 6; ctx.R.scene.add(m); f.ku = 0; }, free(f) { f.shita.removeFromParent(); f.shita.material.dispose(); },
    think(f, dt, ctx, ar) {
      const { P, T } = ctx, c = f.c, m = f.shita, U = m.material.uniforms, q = f.s9 ??= { x: P.pos.x, z: P.pos.z, sp: 9, px: f.pos.x, pz: f.pos.z, ok: 0 };
      { const s = H(P.pos.x - q.x, P.pos.z - q.z) / Math.max(dt, 1e-3); q.x = P.pos.x; q.z = P.pos.z; if (s < 30) q.sp += (s - q.sp) * Math.min(1, dt * 9); }
      // 氷の裏の一人：足の裏を追う
      const hanare = f.open || f.cn === 'sk_taore'; const dx = P.pos.x - q.px, dz = P.pos.z - q.pz, d = H(dx, dz), sp = hanare ? 0 : f.phase === 2 ? 5.0 : 3.9; if (d > .05) { const w = Math.min(d, sp * dt); q.px += dx / d * w; q.pz += dz / d * w; } m.position.set(q.px, gy(q.px, q.pz, f.pos.y + 1) + .06, q.pz); m.rotation.y = Math.atan2(dx, dz); m.visible = f.body.root.visible && !f.dead; U.a.value = hanare ? .35 : 1;
      if (!hanare && !P.dead && !c?.hit && !c?.boom /* 上が斬る間は、下は手を出さない */ && d < 1.0 && q.sp < 1.9 && !P.inAir && T > (f.tsukaT ?? 0)) f.ku += dt; else f.ku = Math.max(0, f.ku - dt * 2.5); U.k.value = cl(f.ku / .5, 0, 1);
      if (f.ku > .5) { f.ku = 0; f.tsukaT = T + (f.phase === 2 ? 1.7 : 2.3); ctxA(ctx, 'impact/stone_axe', P.pos, { dB: 2, r: .8 }); shot({ k: 'zone', p: P.pos.clone().setY(P.pos.y + .5), r: 1.15, tell: .46, dm: 20 * f.dmg, ps: 62 }); f.tsuka = (f.tsuka ?? 0) + 1; }
      if (f.cn === 'sk_tobi') { f.fl.h0 = Math.max(f.fl.h0 ?? 0, P.hp); if (f.t > c.boom[0] + .10 && !f.fl.ta) { f.fl.ta = 1; if (P.hp >= f.fl.h0 - .5) { f.comb = []; f.play('sk_taore'); ctxA(ctx, 'impact/stone_axe', f.pos, { dB: 4, r: .6 }); return [0, 0]; } } } // 足の裏が離れて、糸が切れたように倒れる
      return null;
    } });
}
