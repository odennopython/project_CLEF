def load(q):
    global p,s; p=q; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
def save(): open(p,'w').write(s)
load('game/js/high.js')
R("export const reset = () => { jobs = []; lastThrow = -9; };","export const reset = () => { jobs = []; lastThrow = -9; tok = new Set(); tokT = -9; };")
R("// ---- 聞く：","""// ---- 一度に攻めるのは二体まで。残りは 3.2〜4.8m で囲み、互いに離れながら、背の側へ回り込む ----
const FAR = { archer: 1, monk: 1, giant: 1, diver: 1, hound: 1, saltstatue: 1 }; // 遠くから撃つ者・独自の間合いを持つ者は、囲みに入らない（攻める数には数える）
let tok = new Set(), tokT = -9; const LIM = f => (f.def?.site ?? f.site)?.yose?.atk ?? 2;
/** 今、手を出している者の数（振っている・投げている・撃っている） */
export const busy = (ctx, f) => ctx.foes.reduce((n, o) => n + (o !== f && !o.dead && !o.boss && !!(o.c?.hit || o.c?.hit2 || o.c?.cast || o.c?.shoot || o.c?.boom || o.c?.stone)), 0);
function turns(ctx) {
  const { foes, P, T, near } = ctx; if (T - tokT < .4 && T >= tokT) return; tokT = T; const L = foes.filter(o => o.aggro && !o.dead && !o.boss && !o.under && !o.hid && !FAR[o.kind] && !o.hi?.role && near(o, P) < 16); if (!L.length) { tok.clear(); return; }
  // 近い者から。二度攻めた者は番を譲る（攻めている最中の者からは取り上げない）
  const w = o => near(o, P) + (o.c?.hit ? -99 : 0) + (tok.has(o) ? (o.tkN ?? 0) >= 2 ? 3.5 : -1.2 : 0); L.sort((a, b) => w(a) - w(b)); const n = Math.min(...L.map(LIM)), was = tok; tok = new Set(L.slice(0, n)); for (const o of tok) if (!was.has(o)) o.tkN = 0;
}
function circle(f, dt, ctx) {
  const { P, near, angTo, foes } = ctx, d = near(f, P) - f.r - P.r, a = angTo(f, P); f.turn(a, f.tr ?? 5, dt); const g = d > 4.6 ? 1 : d < 3.0 ? -1 : 0, sp = d > 7 ? 3.4 : 1.7; // 隣の者から離れる側へ。誰も居なければ背の側へ
  let e = 0; for (const o of foes) if (o !== f && !o.dead && o.aggro && near(o, P) < 9) { const q = ctx.wrap(angTo(P, o) - angTo(P, f)); if (Math.abs(q) < 1.5) e -= Math.sign(q || 1) * (1.5 - Math.abs(q)); } const bh = ctx.wrap(P.face + Math.PI - angTo(P, f)), s = e || (Math.abs(bh) > .5 ? Math.sign(bh) * .6 : 0), side = cl(s, -1, 1) * -1.35; f.ringT = ctx.T;
  return [S(a) * g * sp + C(a) * side, C(a) * g * sp - S(a) * side];
}
// ---- 聞く：""")
R("leave(f); return null; }\n  const H = f.hi ??=","leave(f); if (c || f.boss || P.dead || FAR[f.kind] || P.cl) return null; turns(ctx); if (tok.has(f) || !tok.size) return null; return circle(f, dt, ctx); }\n  const H = f.hi ??=")
R("if (c && !mine) { dropStone(f); return null; }","if (c && !mine) { dropStone(f); if (f.t < .05 && c.hit) f.tkN = (f.tkN ?? 0) + 1; return null; }")
R("if (H.cd <= 0 && T - lastThrow > .9 &&","if (H.cd <= 0 && T - lastThrow > .9 && busy(ctx, f) < LIM(f) &&")
R("if (l < .6 && up < -1.9 && H.cd <= 0)","if (l < .6 && up < -1.9 && H.cd <= 0 && busy(ctx, f) < LIM(f))")
R("if (Math.abs(wrap(a - f.face)) < .5) { f.play('hi_reach')","if (Math.abs(wrap(a - f.face)) < .5 && busy(ctx, f) < LIM(f)) { f.play('hi_reach')")
R("/** 今、いつもの間合いでは","// 棚の番（拠点の foes に perch:1）：持ち場の棚から離れず、下を通る者へ石を投げる。同じ高さへ来た者とは、道具で戦う\nfunction perch(f, dt, ctx) { const { P, T, near, angTo, wrap } = ctx, d = near(f, P), up = P.pos.y - f.pos.y; if (up > -1.4 || P.dead) return null; f.turn(angTo(f, P), 5, dt); f.pcd = (f.pcd ?? .6) - dt; const see = clear(ctx, f.pos.clone().setY(f.pos.y + 1.55), aim(P)); if (see) f.seenT = T; if (see && d < 14 && f.pcd <= 0 && T - lastThrow > .9 && busy(ctx, f) < LIM(f) && Math.abs(wrap(angTo(f, P) - f.face)) < .35) { lastThrow = T; f.play(d < 2.2 && up < -1.9 ? 'hi_drop' : 'hi_stone'); f.pcd = ctx.rnd(2.2, 3.8); } const hx = f.home.x - f.pos.x, hz = f.home.z - f.pos.z, l = Math.hypot(hx, hz); return l > 1.2 ? [hx / l * 1.5, hz / l * 1.5] : [0, 0]; }\n/** 今、いつもの間合いでは")
R("  if (mine) { if (f.hi) f.hi.no = 0; return act(f, dt, ctx); }","  if (mine) { if (f.hi) f.hi.no = 0; return act(f, dt, ctx); } if (f.def?.perch) { const r = perch(f, dt, ctx); if (r) return r; }")
save()
load('game/js/foes.js')
R("busyFoes(f, ctx) < (f.def?.site?.yose?.atk ?? 2)","HIGH.busy(ctx, f) < (f.def?.site?.yose?.atk ?? 2)"); a=s.index("const busyFoes ="); s=s[:a]+s[s.index("\n",a)+1:]
save()
load('game/js/jobs.js')
R("//  id, with  互い","//  perch:1（job の外、foes の行に書く）：棚の番。棚から離れず、下を通る者へ石を投げる\n//  id, with  互い"); save()
load('tools/check_high.mjs')
R("{ const { route, stepRoutes }","""{ const ks = ['resident', 'resident', 'resident', 'resident', 'resident'], L = go(ks, { ramp: 0, z: -3 }); W.raw = () => 0; W.ground = () => 0; const mv = W.move; W.move = (p, x, z) => { p.x += x; p.z += z; }; const hitN = new Set(), near2 = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z); let mx = 0, mxN = 0, avg = 0, n = 0, back = 0; run(60, t => { P.cl = null; P.pos.set(Math.sin(t * .2) * 2, 0, Math.cos(t * .2) * 2); P.face = 0; const c = L.filter(f => f.c?.hit || f.c?.stone).length; mx = Math.max(mx, c); if (t > 6) { const w = L.filter(f => near2(f, P) < 2.3).length; mxN = Math.max(mxN, w); avg += w; n++; const an = L.map(f => ctx.angTo(P, f)); if (an.some(a => Math.abs(ctx.wrap(a)) > 2)) back++; } L.forEach((f, i) => { if (f.c?.hit) hitN.add(i); }); }); row('⑬ 五人に囲まれて：同時に攻める最大・間合いの内の平均と最大・攻めた人数・背に誰か居る割合', `${mx}・${(avg / n).toFixed(1)}と${mxN}・${hitN.size}/5・${(back / n * 100).toFixed(0)}%`); if (mx > 2) bad.push('⑬ 三体以上が同時に攻める'); if (avg / n > 2.6) bad.push('⑬ 攻めない者まで詰め寄る'); if (hitN.size < 4) bad.push('⑬ 番が回らない'); W.raw = G; W.ground = (x, z) => G(x, z); W.move = mv; }
{ const [f] = go(['resident'], { ramp: 0, calm: 1 }); f.def.perch = 1; f.pos.set(0, 6, 5.2); f.home.copy(f.pos); f.aggro = 1; let far = 0; run(30, t => { P.cl = null; P.pos.set(Math.sin(t * .3) * 5, 0, -2); far = Math.max(far, Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z)); }); row('⑭ 棚の番：石の当たり・持ち場を離れたm', `${hits.length}・${far.toFixed(1)}`); if (!hits.length) bad.push('⑭ 棚の番の石が届かない'); if (far > 1.6) bad.push('⑭ 棚の番が持ち場を離れる'); }
{ const { route, stepRoutes }""")
save()
