// ③ 砂の大戸（docs/39b）：音が先。ドン、ドン、ドン。干潟に斜めに寝た大戸が、内から突き上げられては鎖に引かれて落ちる。隙間から、光が空へ立つ
//  何の仕事＝塩蔵の主人。海から家族を連れて、この蔵へ逃げた ／ 待つ＝海が引くのを（もう引いている。音で分からない） ／ 隙＝戸を三つ叩き返すと、三つ数える間、全員が手を止めて耳を澄ます
//  戦い：戸の上に立てば閉じ、降りれば開く。降りている間だけ、一人ずつ出て来る。出かけた者の上で戸を踏めば、挟む
//  葬る：①戸を三度叩き、静かな間に鎖を全部外し、自分の手で開ける。光に目をかざした主人へ ②戦いの中でも、三度叩けば耳を澄ます。人が出た後なら、そこへ
//  葬ると：光が空へ立たなくなる・戸が開いたまま、奥の部屋と海の側の低い口へ抜けられる・音が止む
import { THREE, C, W, X, clamp, lerp, sm, wrap, PI, st, mem, keep, snd, note, struck, dist, rn, reseed, plat, col, rot, carry, wound, mat, mesh, Shape } from './base.js';
import { matome, tooku } from './tooku.js';
import { kishi } from './hozon.js';
import { katachi, soto, suna, men, wa, omoshi, HW, NG, HY, TH, NAN, OKU, KABE } from './oto_kata.js';
import { MF, COMBOS } from '../moves_foes.js';
import { HOLD } from '../moves_life.js';
import { clip } from '../char.js';
import { keep as nokori } from '../mure.js';
import { crust, recoil, stagger } from '../kara.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), hyp = Math.hypot;
export const ID = 'shima_oto', NIN = 4;
/** 手の数。検査も読む。saku 鎖がこの本数より少ないと人が出られる／deru 降りている間、次の一人まで／shizu 耳を澄ます長さ */
export const KZ = { kusari: 6, saku: 4, deru: 3.6, shizu: 3.4, ma: 2.7, hikari: 14 };

// ---------- 空へ立つ光 ----------
let HM = null; const hikariM = () => HM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { t: C.R?.time ?? { value: 0 }, k: { value: 0 }, pu: { value: 0 } }, vertexShader: 'attribute float h; varying vec3 q; varying float vh; void main(){ q=position; vh=h; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec3 q; varying float vh; uniform float t,k,pu; float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); } void main(){ float w=abs(q.x)/(.10+.55*vh); float s=(q.z+3.2)/(3.05*(1.+vh*.5)); float a=exp(-w*w*3.)*pow(max(0.,1.-s*s),1.5); float n=.62+.55*vn(vec2(q.z*1.9+t*.05,vh*2.6-t*.12))*vn(vec2(q.z*5.+3.,vh*1.2-t*.05)); float f=pow(1.-vh,1.9)*(.55+.45*smoothstep(0.,.05,vh)); gl_FragColor=vec4(vec3(1.35,1.02,.62)*a*n*f*k*(1.+pu*1.6),1.); }' });
function hikari(M, to) { // 合わせ目の筋から立つ、薄い板を三枚。どの向きから見ても幅を持つ
  const P = [], Hh = [], I = [], H = KZ.hikari, add = (x0, x1, z0, z1) => { const n = 8, b = P.length / 3; for (let i = 0; i <= n; i++) { const u = i / n, sp = 1 + u * .5; for (const [x, z] of [[x0, z0], [x1, z1]]) { const zz = -3.2 + (z + 3.2) * sp; P.push(x * (1 + u * 3.2), men(z) + u * H, zz); Hh.push(u); } } for (let i = 0; i < n; i++) { const a = b + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } }; add(0, 0, -.2, -6.3); for (const z of [-1.4, -3.2, -5.0]) add(-.35, .35, z, z); for (const s of [-1, 1]) add(s * .16, s * .02, -.6, -5.9);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('h', new THREE.Float32BufferAttribute(Hh, 1)); g.setIndex(I); g.own = 1; g.boundingSphere = new THREE.Sphere(v(0, 7, -3.2), 10); const m = hikariM().clone(); m.uniforms.t = C.R?.time ?? { value: 0 }; m.own = 1; const q = new THREE.Mesh(g, m); q.renderOrder = 8; to.add(q); return q;
}

export function ooto(M, d) {
  const S = st(M), KE = mem(M), laid = () => (C.WHO?.st(ID) ?? 0) > 1, q0 = { x: 0, z: 0 }; let y0 = 1e9; for (const [x, z] of [[-2.6, 1], [2.6, 1], [0, .6]]) { rot(M, x, z, q0); y0 = Math.min(y0, W.raw(q0.x, q0.z)); } M.y = y0 - .04; M.g.position.y = M.y; M.r = 9; const off = (x, z) => { const k = sm(soto(x, z) / 1.6); if (!k) return 0; rot(M, x, z, q0); return k * clamp(W.raw(q0.x, q0.z) - M.y, -.8, .8); }, F = katachi(M, M.g, off), _m = matome(M.g), K = M.K = { n: S.n ?? KZ.kusari, naru: 1, on: 0, tatakai: 0, shizu: 0, tt: 0, pu: 0, deta: 0, kn: 0, knT: -9, hiraki: 0, tobi: 0 };
  const L = (x, z) => rot(M, x, z, q0), at = (x, y, z) => { L(x, z); return { x: q0.x, y: M.y + y, z: q0.z }; }, loc = p => { const X0 = p.x - M.x, Z0 = p.z - M.z; return [X0 * M.c - Z0 * M.s, X0 * M.s + Z0 * M.c]; };
  // 立てる面：戸二枚・敷居・踏み石・両脇の砂・屋根
  const P0 = (x, z, w, l, ya, yb, t = 0) => { L(x, z); const a = M.a + t, p = plat(M, w, l, { x: q0.x, z: q0.z, c: Math.cos(a), s: Math.sin(a), y0: M.y + ya, y1: M.y + yb }); return p; };
  const TOp = [-1, 1].map(s => P0(s * HW / 2, -NG / 2, HW / 2 + .01, NG / 2, HY[1], HY[0])); P0(0, .36, 2.75, .37, HY[0] - .05, HY[0] - .05); P0(0, 1.02, 2.7, .31, .14, .14);
  for (const s of [-1, 1]) for (const z of [-.5, -2.1, -3.7, -5.3, -7.2, -9.3]) { const h = z < -6 ? 1.05 : .8, W0 = HW + KABE; for (const [a, b] of [[-.87, .7], [.7, 1.9], [1.9, 3.6]]) { const h9 = e => { const x = s * (W0 + Math.max(0, e)); return Math.max(suna(x, z), -.25) + off(x, z); }, ya = h9(a), yb = h9(b); P0(s * (W0 + (a + b) / 2), z, h, (b - a) / 2, a < 0 ? ya + .02 : ya, yb, s * PI / 2); } } P0(0, -NG - OKU / 2 - .1, HW + KABE - .2, OKU / 2 - .1, 3.98, 3.85); { const zb = -NG - OKU - .15; for (const [x, w] of [[-1.6, 1.7], [3.2, .7]]) P0(x, zb - 1.55, w, 1.6, -.1, suna(x, zb - .05)); }
  // 壁：内からは塞ぎ、戸の面からは越えられる
  const KB = (x, z, w, l, top, bot = -1, o) => { L(x, z); return col(M, { x: q0.x, z: q0.z, w, l, top: M.y + top, bot: M.y + bot, ...o }); }; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -NG * (i + .5) / 4; KB(s * (HW + KABE / 2), z, KABE / 2, NG / 8, men(z + NG / 8) - .30); } for (const s of [-1, 1]) KB(s * (HW + KABE / 2), -NG - OKU / 2, KABE / 2, OKU / 2, 3.5); { const z = -NG - OKU + .32; KB(-1.3, z, 2.05, KABE / 2, 3.5); KB(2.75, z, .6, KABE / 2, 3.5); KB(1.45, z, .7, KABE / 2, 3.5, 1.98); } KB(0, -NG - OKU / 2 - .15, HW + .3, OKU / 2 - .1, 3.86, 3.2); KB(0, .36, 2.7, .30, HY[0] - .30); const AK = KB(1.45, -NG - OKU + .32, .7, KABE / 2, 1.8), AI = mesh(M, new Shape().board(1.42, 1.76, .24, 0, 0, 0, .05, 0, .02, .03, 1).done(), 'stone'); AI.position.set(1.45, .86, -NG - OKU - .10); /* 奥の抜け口を内から塞いだ石。中に誰も居なくなると、倒れている */
  // 鎖：六本。輪は一つの描く命令
  const ZK = [0, 1, 2, 3, 4, 5].map(i => -.95 - i * 1.0), NW = 22, IM = new THREE.InstancedMesh(wa(), mat('iron'), NW * 6); IM.frustumCulled = false; IM.castShadow = true; IM.receiveShadow = true; F.naname.add(IM); const KU = ZK.map((z, i) => { const s = i % 2 ? 1 : -1, m = mesh(M, omoshi(i), 'stone'), u = z / Math.cos(TH), hy = men(z) + .20 + .24; m.position.set(s * (HW + .40), hy, z); return { z: z / Math.cos(TH), z0: z, s, m, hy, off: i < KZ.kusari - K.n ? 9 : 0, t: 0, v: null, r: Array.from({ length: NW }, (_, j) => [rnd(-.3, .3), rnd(0, .10), rnd(-.22, .22), rnd(0, 6)]) }; }); if (S.off) KU.forEach((k, i) => { k.off = S.off[i] ? 9 : 0; if (k.off) k.m.visible = false; });
  const m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ZX = v(0, 0, 1), XX = v(1, 0, 0), sc = v(1, 1, 1), pp = v(); const omen = x => { const g = F.to[x < 0 ? 0 : 1], r = HW - Math.abs(x); return r > 0 ? r * Math.sin(Math.min(1.3, g.k)) : 0; };
  const kusari = () => { let n = 0; for (const k of KU) for (let j = 0; j < NW; j++, n++) { const u = j / (NW - 1), x0 = lerp(-HW - .42, HW + .42, u); let x = x0, y, z = k.z, a = 0; if (!k.off) { const f = y => y; y = .07 + Math.max(0, Math.abs(x0) - HW) * .55 + omen(x0) + .02 * Math.sin(X.T * 21 + j) * K.pu; const dx = .05; a = Math.atan2(omen(x0 + dx) - omen(x0 - dx), 2 * dx); } else { const w = sm(clamp((k.t - j * .012 * 1) / .7)), q = k.r[j], tx = -k.s * (HW - .35 + q[0]); x = lerp(x0, tx, w); y = .06 + q[1] * w + (1 - w) * w * .5 + omen(x) * (1 - w); z = k.z + q[2] * w * 2; a = q[3] * w * .2; } pp.set(x, y, z); qa.setFromAxisAngle(ZX, a); qb.setFromAxisAngle(XX, (j % 2 ? 1.25 : -.35) + (k.off ? k.r[j][3] : 0)); m4.compose(pp, qa.multiply(qb), sc); IM.setMatrixAt(n, m4); } IM.instanceMatrix.needsUpdate = true; };
  const HI = hikari(M, M.g), akari = { p: v(), c: v(), r: 9 }; { const q = at(0, 1.3, -4.2); akari.p.set(q.x, q.y, q.z); if (W.lamps) W.lamps.push(akari); } M.close = () => { const i = W.lamps?.indexOf(akari) ?? -1; if (i >= 0) W.lamps.splice(i, 1); };
  const TK = M.TK = tooku(M.g, { d: 48, cell: .36, nuki: [HI] });
  const say = (n, z, o) => { const q = at(0, men(z), z); snd(n, q, { ref: 9, max: 60, ...o }); };
  const nokoru = () => KU.reduce((n, k) => n + (k.off ? 0 : 1), 0), hito = () => C.foes.filter(f => f.kind === 'oto_hito');
  const hazusu = k => { if (k.off) return; k.off = 1; k.t = 0; k.v = v(k.s * rnd(1.2, 2), rnd(1.4, 2.4), rnd(-.4, .4)); S.off = KU.map(q => q.off ? 1 : 0); K.n = nokoru(); snd('world/chain', at(k.s * HW, k.hy, k.z0), { dB: 9, r: rnd(.8, 1.0), ref: 9, max: 70, pri: 7 }); snd('impact/stone_hammer', at(k.s * HW, k.hy, k.z0), { dB: 1, r: .9 }); C.dust?.(at(k.s * (HW + .4), k.hy, k.z0), 10, .8); K.wake = 1; };
  M.hazusu = i => hazusu(KU[i]); M.KU = KU;
  /** 三つ叩き返した：中も外も、三つ数える間、耳を澄ます */
  const tataku = () => { K.kn = 0; K.shizu = KZ.shizu; K.tt = 0; K.kiita = (K.kiita ?? 0) + 1; for (const f of hito()) if (!f.dead && !f.naka9 && !f.air) { f.comb = []; f.play('ot_mimi', .2); } };
  M.tataku = tataku; const noru = K.noru = [0, 0], POS = d.hito ?? [];
  const deguchi = f => { const p = [at(0, .1, -2.7), at(0, .55, -1.5), at(0, HY[0] + .1, -.1), at(rnd(-.4, .4), .05, 1.9)].map(q => [q.x, q.y, q.z]); f.naka9 = 0; f.deru9 = 1.5; f.hid = false; f.pos.set(...p[0]); carry(f, p, 1.45); f.aggro = 1; f.seenT = X.T; f.cd = .7; f.face = M.a; f.home.set(...p[3]); snd('v_soldier/alert', f.pos, { dB: 0, r: f.vo }); };
  const owari = () => laid() || K.owari;
  M.update = dt => {
    const P = C.P, D = dist(P, M.x, M.z), T = X.T, fin = laid(), HT = hito(), [lx, lz] = loc(P.pos), nureru = W.waterLevel(M.x, M.z) - M.y > .4; K.D = D; TK(D, K.n + '/' + Math.round(F.to[0].k * 2));
    // 誰が戸の上に居るか
    noru[0] = noru[1] = 0; if (!P.dead && !P.air && Math.abs(lx) < HW + .1 && lz < .1 && lz > -NG && P.pos.y > M.y + men(lz) - .3 && P.pos.y < M.y + men(lz) + 1.6) { if (lx < .75) noru[0] = 1; if (lx > -.75) noru[1] = 1; }
    if (!fin && !P.dead && Math.abs(lx) < HW + .5 && lz < .5 && lz > -NG - OKU && P.pos.y < M.y + 4.6) { const q = at(0, 0, 2.6); kishi(q.x, q.z); } // 戸の上・閉じた部屋の中で閉じた時は、戸の前から
    const nokori9 = HT.filter(f => f.naka9 && !f.dead), n = K.n, lim = fin || K.akeru ? 1.92 : n >= KZ.saku ? .045 + .03 * (KZ.kusari - n) : n > 0 ? .62 : 1.0;
    // 内から突く：三つ、休み。耳を澄ます間は、止まる
    if (K.shizu > 0) { K.shizu -= dt; if (K.shizu <= 0 && !K.akeru) K.tt = 1.2; }
    const naka = nokori9.length > 0 || !HT.length && !fin && C.foes.length === 0; K.pu = Math.max(0, K.pu - dt * 2.6); if (!fin && !K.akeru && nokori9.length && K.shizu <= 0 && !nureru) { K.tt -= dt; if (K.tt <= 0) { K.i = ((K.i ?? 0) + 1) % 3; K.tt = K.i ? .62 : KZ.ma; K.pu = 1; const f = n >= KZ.saku ? 1 : .8; for (const g of F.to) if (!noru[g.s < 0 ? 0 : 1]) g.v += f * (n >= KZ.saku ? 1.5 : 2.6); const q = at(0, men(-3), -3); snd('impact/slam', q, { dB: 9, r: .52, ref: 20, max: 170, pri: 7 }); snd('impact/wood_colossal', q, { dB: 6, r: .62, ref: 14, max: 120 }); if (n) snd('world/chain', q, { dB: 0, r: .75, ref: 9, max: 60, delay: .10 }); if (D < 9) { C.shake?.(.10 + (noru[0] | noru[1] ? .22 : 0)); } if (D < 20) for (let i = 0; i < 6; i++) { const u = at(rnd(-.2, .2), men(-3) + .1, rnd(-6, -.4)); C.FX?.add(u, { x: rnd(-.2, .2), y: rnd(.6, 1.6), z: rnd(-.2, .2) }, [.72, .66, .52, .5], rnd(.01, .03), rnd(.6, 1.2), -2.4); } } }
    // 戸：重さで落ち、鎖で止まる。降りている間は、押し上げられて開いていく
    const doko = !nureru && !fin && !K.akeru && nokori9.length && n < KZ.saku && K.shizu <= 0 && !HT.some(f => f.deru9 > 0) && D < 26; for (const g of F.to) { const i = g.s < 0 ? 0 : 1, on = noru[i]; let up = 0; if (fin || K.akeru) up = K.akeru && !fin ? 3.4 : 9; else if (on) up = -16; else if (doko && !noru[0] && !noru[1]) up = 2.6 * (K.on > .3 ? 1 : 0); g.v += (up - (fin || K.akeru ? 0 : 5.2) - g.v * (on ? 6 : 1.6)) * dt; g.k += g.v * dt; if (g.k > lim) { g.k = lim; if (g.v > .8 && n) snd('world/chain', at(0, men(-3), -3), { dB: -2, r: 1.1, ref: 8, max: 50 }); g.v *= fin || K.akeru ? 0 : -.25; } if (g.k < 0) { if (g.v < -1.2) { snd('impact/wood_colossal', at(g.s, men(-3), -3), { dB: Math.min(8, -g.v * 2), r: .8, ref: 9, max: 70 }); if (D < 7) C.shake?.(.12); C.dust?.(at(g.s * .4, men(-1) + .1, -1), 5, .7); hasamu(g); } g.k = 0; g.v = 0; } g.g.rotation.z = -g.s * g.k; /* 上から来た者の足は、開きかけた戸でも受ける（重みで閉じる） */ const ue = !fin && !K.akeru && !P.dead && Math.abs(lx) < HW + .9 && lz < .1 && lz > -NG && P.pos.y > M.y + men(lz) - .35; TOp[i].off = g.k > .22 && !ue; }
    if (fin && !K.fin) { K.fin = 1; for (const g of F.to) { g.k = 1.92; g.v = 0; } for (const k of KU) { k.off ||= 9; k.m.visible = false; } }
    // 降りている秒の数だけ、一人ずつ
    if (doko && !noru[0] && !noru[1]) { K.on += dt; if (K.on > KZ.deru * (n ? 1 : .75) && F.to[0].k > .38) { K.on = 0; const f = nokori9.sort((a, b) => a.ban9 - b.ban9)[0]; deguchi(f); for (const g of F.to) g.v = 1.2; } } else if (noru[0] || noru[1]) K.on = Math.max(0, K.on - dt * 3);
    for (const f of HT) if (f.deru9 > 0) { f.deru9 -= dt; if (f.deru9 > .5) for (const g of F.to) if (!noru[g.s < 0 ? 0 : 1]) g.k = Math.max(g.k, .5); }
    // 中の者：戸が浮いた隙間から見える所に立つ
    for (const f of HT) if (f.naka9 && !f.dead) { const i = nokori9.indexOf(f), q = at(i ? (i % 2 ? -1.2 : 1.2) : 0, .06, i ? -3.4 - i * .5 : -2.5); f.pos.set(q.x, q.y, q.z); f.home.copy(f.pos); f.face = M.a; f.mieru9 = K.akeru || F.to[0].k > .16 || F.to[1].k > .16; }
    // 叩く：刃が戸の面へ低く当たる
    for (let i = 0; i < X.nh; i++) { const h = X.hit[i]; if (h.who !== P || !h.first && h.ot9 === h.id) continue; h.ot9 = h.id; }
    if (!fin && !K.akeru && !P.dead) for (let i = 0; i < X.nh; i++) { const h = X.hit[i]; if (h.who !== P || h.who.oto9 === h.id) continue; const lo = h.by < h.ay ? [h.bx, h.by, h.bz] : [h.ax, h.ay, h.az], [a, b] = loc({ x: lo[0], z: lo[2] }); if (Math.abs(a) < HW && b < .5 && b > -NG && lo[1] < M.y + men(b) + .34) { h.who.oto9 = h.id; if (T - K.knT > 3) K.kn = 0; K.kn++; K.knT = T; snd('impact/wood_colossal', { x: lo[0], y: lo[1], z: lo[2] }, { dB: 2, r: 1.1 + K.kn * .05 }); if (K.kn >= 3 && K.shizu <= 0) tataku(); } }
    for (const k of KU) { if (!k.off) { const q = at(k.s * (HW + .40), k.hy, k.z0); if (struck(q.x, q.y, q.z, .62)) hazusu(k); } else if (k.off === 1) { k.t += dt; if (k.v) { k.v.y -= 11 * dt; k.m.position.addScaledVector(k.v, dt); k.m.rotation.z -= k.s * dt * 3; const g = Math.max(suna(k.m.position.x, k.m.position.z), -.05) + .16; if (k.m.position.y < g && k.v.y < 0) { k.m.position.y = g; if (k.v.y < -1) { snd('step/stone', at(k.m.position.x, g, k.m.position.z), { dB: 3, r: .7 }); k.v.multiplyScalar(.4); k.v.y *= -.5; } else k.v = null; } } else if (k.t > 2) k.off = 9; } }
    if (D < 60) kusari(); IM.visible = D < 60;
    // 光
    { const gap = Math.max(F.to[0].k, F.to[1].k), U = HI.material.uniforms, on = !fin && (nokori9.length || K.akeru) ? 1 : 0; K.hk = (K.hk ?? on) + (on - (K.hk ?? on)) * Math.min(1, dt * 1.2); U.k.value = K.hk * (.26 + .5 * Math.min(1, gap)) * (1 - sm((gap - .8) / .9)) /* 開き切ると、筋ではなくなる */ * (K.shizu > 0 ? .75 : 1); U.pu.value = K.pu; HI.visible = U.k.value > .01; akari.r = 9 * K.hk + .01; akari.c.set(1, .62, .30).multiplyScalar(K.hk * (.4 + .8 * Math.min(1, gap * 2))); }
    { const o = fin || HT.length > 0 && !nokori9.length ? 1 : 0; AK.off = !!o; K.ai = (K.ai ?? o) + (o - (K.ai ?? o)) * Math.min(1, dt * 1.6); AI.rotation.x = -K.ai * 1.48; AI.position.y = .86 - K.ai * .78; AI.position.z = -NG - OKU - .10 - K.ai * 1.0; }
    // 自分の手で開ける
    if (K.akeru && !fin) { K.akeru += dt; const f = K.nushi; if (f && !f.dead && K.akeru > .8 && !K.miseta) { K.miseta = 1; f.naka9 = 0; f.deru9 = 0; f.kn9 = 1; const q = at(0, .06, -1.35); f.pos.set(q.x, q.y, q.z); f.home.copy(f.pos); f.face = M.a; f.hid = false; f.aggro = 1; f.shizuka9 = 1; f.play('ot_mabushii', .1); } if (K.miseta && f && !f.dead && K.akeru > 13) { K.akeru = 0; K.miseta = 0; f.shizuka9 = 0; f.kn9 = 0; f.c = null; f.cn = ''; for (const q of HT) if (q.naka9) q.osoi9 = 1; } }
    // 中の三人：少しずつ遅れて、同じ光に手をかざす。主人が葬られると、膝をつく者と、退いて頭を垂れる者
    if (K.akeru && !fin) { const la = K.nushi?.laid; if (la) K.layT ??= T; for (const f of HT) if (f.naka9 && !f.dead) { const h = f.ban9 % 3; if (!f.mab9 && K.akeru > .55 + h * .38) { f.mab9 = 1; f.play('ot_mabu' + h, .25); } if (la && !f.hiza9 && T - K.layT > 1.1 + h * .7) { f.hiza9 = 1; f.play(h === 1 ? 'ot_sagaru' : 'ot_lay', .4); } } } else if (!fin) for (const f of HT) if (f.mab9) { f.mab9 = 0; f.c = null; f.cn = ''; }
    if (fin && !K.kiete) { K.kiete = 1; for (const f of HT) if (!f.dead && !f.who) { f.kieru9 = T; } }
  };
  const hasamu = g => { for (const f of hito()) if (f.deru9 > .35 && !f.dead) { f.deru9 = 0; const q = f.fl8; if (q) { q.path = null; q.vy = 0; q.vx = q.vz = 0; } wound(f, 42, 70, f.pos); f.play('b_stag'); snd('impact/slam', f.pos, { dB: 4, r: .9 }); C.shake?.(.3); K.hasanda = (K.hasanda ?? 0) + 1; } };
  const U = M.uses = [{ x: 0, z: .55, r: 2.0, s: '戸を叩く', ok: () => !laid() && !K.akeru && K.shizu <= 0 && hito().some(f => f.naka9 && !f.dead) && !hito().some(f => !f.naka9 && !f.dead), f: () => { const P = C.P; P.face = M.a + PI; P.play?.('pl_knock'); for (let i = 0; i < 3; i++) say('impact/wood_colossal', -.6, { dB: 4, r: 1.05, delay: .25 + i * .34 }); K.pend = 1; setTimeout_(1.25, tataku); } },
    { x: 0, z: .60, r: 2.1, s: '戸を開ける', ok: () => !laid() && !K.akeru && K.n === 0 && K.shizu > 0 && hito().every(f => f.naka9 || f.dead) && hito().some(f => f.who && !f.dead), f: () => { const P = C.P; P.face = M.a + PI; P.play?.('pl_knock'); K.akeru = .01; K.shizu = 0; K.nushi = hito().find(f => f.who); say('world/creak', -2, { dB: 10, r: .55 }); say('world/door_wood', -2, { dB: 8, r: .6, delay: .3 }); } }];
  const later = []; function setTimeout_(s, f) { later.push([s, f]); } const up0 = M.update; M.update = dt => { for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) { const f = later[i][1]; later.splice(i, 1); f(); } up0(dt); };
  HON = M;
}
let HON = null; export const hontai = () => HON && !HON.gone ? HON : null;

// ==================== 蔵の家族 ====================
const n0 = HOLD.long, nn = o => ({ yaw: 0, tw: 0, two: 0, ...o });
Object.assign(MF, {
  // 耳を澄ます：手が止まり、戸の方へ顔だけ向ける。頭の後ろで音を追う
  ot_mimi: clip(n0, [nn({ t: .28, ln: .02, hy: -.02, R: [-.30, -.42, .16], B: [-.1, -.8, .5], L: [.20, .22, .10], hh: .55, hp: -.12, e: 'out' }), { t: 1.3, hh: .62, L: [.19, .24, .08], e: 'io' }, { t: 2.5, hh: .40, hp: -.20, e: 'io' }, { t: 3.0, hh: .1, hp: 0 }, { t: 3.4, two: 1, ln: .20, R: [-.12, -.20, .32], B: [.25, .70, .65], L: [.28, -.2, .3], hh: .25 }], { open: [.30, 2.9], look: [.30, 2.95] }),
  // 目をかざす：長い間の闇から、日の光へ
  ot_mabushii: clip(n0, [nn({ t: .5, ln: -.06, hy: -.10, R: [-.34, -.44, .10], B: [-.1, -.9, .3], L: [.06, .36, .30], hp: .22, hh: -.10, sd: .06, e: 'out' }), { t: 2.6, ln: .02, L: [.10, .34, .32], hp: .12, e: 'io' }, { t: 5.5, ln: -.03, L: [.04, .37, .29], e: 'io' }, { t: 9.5, ln: .04, L: [.12, .30, .34], hp: .02, e: 'io' }], { hold: 1, len: 99, open: [.4, 98], look: [.4, 98] }),
  // 家族の三人も、同じ光に手をかざす（弟：両の手で／叔父：顔を背ける／兄：帽子の縁を引く）
  ot_mabu0: clip(n0, [nn({ t: .7, ln: -.10, hy: -.14, R: [-.30, -.36, .16], B: [-.2, -.9, .2], L: [.02, .34, .34], hp: .30, hh: .05, fR: [-.16, 0, -.24, .1], e: 'out' }), { t: 3.0, ln: .04, L: [.09, .31, .36], hp: .16, e: 'io' }, { t: 6.8, ln: -.02, L: [.05, .35, .33], hp: .20, e: 'io' }, { t: 10, ln: .05, L: [.12, .28, .36], hp: .06, e: 'io' }], { hold: 1, len: 99 }),
  ot_mabu1: clip(n0, [nn({ t: .9, yaw: -.35, ln: -.02, hy: -.06, R: [-.32, -.44, .08], B: [-.1, -.9, .3], L: [.16, .30, .26], hh: -.62, hp: .24, e: 'out' }), { t: 3.6, yaw: -.22, L: [.18, .27, .28], hh: -.40, hp: .14, e: 'io' }, { t: 7.5, yaw: -.10, L: [.14, .32, .29], hh: -.18, hp: .10, e: 'io' }], { hold: 1, len: 99 }),
  ot_mabu2: clip(n0, [nn({ t: .6, ln: .08, hy: -.08, R: [-.34, -.40, .14], B: [-.1, -.8, .4], L: [.09, .40, .22], hp: .40, hh: .10, e: 'out' }), { t: 2.4, ln: .12, L: [.10, .37, .24], hp: .30, e: 'io' }, { t: 6.0, ln: .02, L: [.13, .33, .30], hp: .10, e: 'io' }], { hold: 1, len: 99 }),
  // 主人が葬られた後：叔父は一歩退いて頭を垂れ、手を胸に
  ot_sagaru: clip(n0, [nn({ t: .8, ln: .02, hy: -.05, L: [.10, .02, .30], R: [-.30, -.44, .10], B: [-.1, -.9, .3], hp: .12, fL: [.13, .06, -.10, .2], fR: [-.15, 0, -.06, 0], e: 'io' }), { t: 1.5, ln: .10, hy: -.08, L: [.04, -.08, .26], fL: [.13, 0, -.26, 0], fR: [-.15, 0, -.02, 0], hp: .34, e: 'io' }, { t: 3.4, ln: .20, hy: -.12, L: [.02, -.10, .24], hp: .52, e: 'io' }], { hold: 1, len: 99 }),
  ot_lay: clip(n0, [nn({ t: .9, ln: .10, L: [.22, -.34, .24], R: [-.24, -.42, .18], B: [-.1, -.9, .3], hp: -.18, e: 'io' }), { t: 2.0, hy: -.40, ln: .22, fL: [.14, 0, .26, 0], fR: [-.14, .03, -.36, 1.0], hp: -.05, e: 'io' }, { t: 3.6, hy: -.50, ln: .42, L: [.10, -.20, .30], R: [-.10, -.20, .30], hp: .40, e: 'io' }], { hold: 1, len: 99 }) });
const PROP = ['spade', 'mallet', 'axe', 'spade'];
export function install(E) {
  const { FOES } = E; COMBOS.oto_hito = COMBOS.resident; FOES.oto_hito = { ready: () => FOES.resident.ready(), load: () => FOES.resident.load(), state: 'candidate',
    make(ctx, d) {
      const { who, ...e } = d, f = FOES.resident.make(ctx, { ...e, prop: d.prop ?? PROP[d.ban % 4], wake: 0 }), nu = !!who; f.kind = 'oto_hito'; f.ban9 = d.ban; f.naka9 = 1; f.who = who; f.sz = null; const lv = f.max / 72; f.hp = f.max = Math.round((nu ? 260 : 64) * lv); f.pz = f.poise = nu ? 45 : 24; f.echo = Math.round(f.echo * (nu ? 3 : .8)); if (nu) { f.vo = .86; f.mass = 1.3; }
      const h0 = f.onHit; f.onHit = h => { if (f.naka9) return { ...h, dm: 0, ps: 0, blocked: 1 }; const r = h0 ? h0(h) : h; if (!nu) return r; if (ctx.P.cn === 'crit') f.poise = f.pz - 1; return nokori(f, crust(f, r, ctx, /^ot_mi/.test(f.cn) || f.cn === 'ot_mabushii')); }; if (nu) stagger(f, ctx);
      const pl = f.play; f.play = (c, b) => { if (f.laid && (c === f.clips.die || c === 's_die' || c === 'b_die')) return pl('ot_lay', b); if ((c === 's_hurt' || c === f.clips.hurt) && f.cn === 'ot_mabushii') return; return pl(c, b); }; return f;
    },
    ai(f, dt, ctx) {
      const M = hontai(); if (!M) { f.hid = true; f.body.root.visible = false; return; } f.hush = 0; if (f.kieru9) { f.hid = true; const u = (ctx.T - f.kieru9) / 2.4; f.body.dis.value = clamp(u); f.body.root.visible = u < 1; f.anim(dt); if (Math.random() < .4) ctx.FX.add(f.body.wp('chest', v()), { x: rnd(-.3, .3), y: rnd(.4, 1.2), z: rnd(-.3, .3) }, [1.6, 1.3, .8, .6], .03, 1.2, .4); return; }
      if (f.naka9) { f.aggro = 0; f.sus = 0; f.hid = true; f.body.root.visible = !!f.mieru9 && ctx.near(f, ctx.P) < 40; if (f.mieru9) f.anim(dt); return; }
      // 人が出る
      if (f.who && !f.bare && (f.hp <= f.max * .52 || f.shizuka9 && f.t > .9) && !(f.c?.hit && f.t < f.c.hit[1])) { f.bare = 1; ctx.WHO?.know(f.who.id); const p = f.body.wp('head', v()); ctx.A.play?.('world/salt_spike', { p, dB: -3, r: .95 }); ctx.A.play?.('breath/gasp', { p, dB: 1, r: f.vo }); for (let i = 0; i < 30; i++) ctx.FX.add(f.body.wp(i % 3 ? 'head' : 'chest', v()), { x: rnd(-1.3, 1.3), y: rnd(-.2, 2), z: rnd(-1.3, 1.3) }, [.66, .64, .59, .8], rnd(.008, .026), rnd(.5, 1.1), -6); }
      if (f.cn === 'ot_mimi' || f.cn === 'ot_mabushii') { recoil(f, ctx); const [a, b] = f.c.look, strike = ctx.P.crit === f && ctx.P.cn === 'crit'; if (strike && f.t > b - .1) f.t = b - .1; if (f.who && f.bare && (strike || ctx.inW(f.t, f.c.look))) f.hush = 1; f.open = ctx.inW(f.t, f.c.open) && (!f.who || f.bare) ? 1 : 0; const g = Math.atan2(M.x - f.pos.x, M.z - f.pos.z); if (f.cn === 'ot_mimi') f.turn(g + .5, 4, dt); else f.face = M.a; f.gaze = null; f.vx = f.vz = 0; f.anim(dt); if (f.wake) { f.wake = 0; f.t = Math.max(f.t, f.c.len - .6); } return; }
      recoil(f, ctx); f.aggro = f.dead || ctx.P.dead ? 0 : 1; f.seenT = ctx.T; FOES.resident.ai(f, dt, ctx);
    } };
  return { update() { }, clear() { } };
}
