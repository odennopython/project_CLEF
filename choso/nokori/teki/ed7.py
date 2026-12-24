def load(q):
    global p,s; p=q; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
def save(): open(p,'w').write(s)
load('game/js/high.js')
R("const TH = { hi_stone: 1,","""// ---- 帆で飛ぶ遊び手：石は行く先を狙う。ほかの者は、降りる所を読んで先に走る ----
const vel = P => P.gl ? [S(P.face) * (P.vz ?? 8), C(P.face) * (P.vz ?? 8), P.gl.vy ?? -1.5] : [0, 0, 0];
/** t 秒後に居る所（射手の矢もこれを使う） */
export const ahead = (P, t) => { const [x, z, y] = vel(P); return new V3(P.pos.x + x * t, P.pos.y + 1.0 + y * t, P.pos.z + z * t); };
function air(f, dt, ctx) {
  const { P, T, near, wrap, W, angTo } = ctx, d = near(f, P), up = P.pos.y - f.pos.y; if (d > 42) return null; const H = f.hi ??= { t: 0, cd: ctx.rnd(.2, .7), role: '' }; H.no = 0; H.cd -= dt; f.seenT = T; const far = f.kind === 'archer';
  if (far) { H.role = 'bow'; f.st = f.hiSt ?? f.st; return d < 5 ? [-S(angTo(f, P)) * 2, -C(angTo(f, P)) * 2] : null; }
  const t8 = ahead(P, .8), a = Math.atan2(t8.x - f.pos.x, t8.z - f.pos.z); if (d < 13 && up < 12 && H.cd <= 0 && T - lastThrow > .8 && busy(ctx, f) < LIM(f)) { f.turn(a, 7, dt); f.st = lookUp(f); if (Math.abs(wrap(a - f.face)) < .4) { lastThrow = T; H.role = 'stone'; f.play('hi_stone'); H.cd = ctx.rnd(1.6, 3); } return [0, 0]; }
  H.role = 'land'; f.st = f.hiSt ?? f.st; const g = ahead(P, cl((P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y)) / 1.9, .5, 4)), o = f.or * 1.6, x = g.x + C(P.face) * o - f.pos.x, z = g.z - S(P.face) * o - f.pos.z, l = Math.hypot(x, z); f.turn(l > 1.5 ? Math.atan2(x, z) : angTo(f, P), 6, dt); return l > 1.2 ? [x / l * 4.0, z / l * 4.0] : [0, 0];
}
const TH = { hi_stone: 1,""")
R("if (r) return r; } const H0 = f.hi;","if (r) return r; } if (P.gl) { const r = air(f, dt, ctx); if (r) return r; if (f.kind === 'archer') return null; } const H0 = f.hi;")
R("const d = Math.hypot(t.x - p.x, t.z - p.z), tt = cl(","if (P.gl) t.copy(ahead(P, cl(p.distanceTo(t) / 13.5, .3, 1))); const d = Math.hypot(t.x - p.x, t.z - p.z), tt = cl(")
R("export function knock(P, ps) { if (!P.cl) return;","export function knock(P, ps) { if (P.gl) { P.stm = (P.stm ?? 0) - ps * .7; if (ps >= 26) P.q = { k: 'roll', t: 1e9 }; return; } /* 帆に当たると息が抜け、重い石と矢は帆を畳ませる */ if (!P.cl) return;")
save()
load('game/js/foes.js')
R("vy = (P.pos.y + 1.15 - p.y) / T + 2.5 * T; A.swing","q8 = P.gl ? HIGH.ahead(P, T) : null, vy = ((q8?.y ?? P.pos.y + 1.15) - p.y) / T + 2.5 * T, ya = q8 ? Math.atan2(q8.x - p.x, q8.z - p.z) : f.face; A.swing")
R("{ const a = f.face + o; addProjectile({ k: 'arrow'","{ const a = ya + o; addProjectile({ k: 'arrow'")
R("&& Math.abs(P.pos.y - f.pos.y) < 9 && (!W.ray","&& Math.abs(P.pos.y - f.pos.y) < (P.gl ? 24 : 9) && (!W.ray")
save()
load('tools/check_high.mjs')
R("{ const { route, stepRoutes }","""{ W.raw = () => 0; W.ground = () => 0; const mv = W.move; W.move = (p, x, z) => { p.x += x; p.z += z; }; const L = go(['resident', 'archer', 'resident'], { ramp: 0, z: 6 }); let shut = 0, near0 = 99; for (let k = 0; k < 4; k++) { run(6.2, t => { P.gl = { vy: -1.5 }; P.face = 0; P.vx = 0; P.vz = 8; P.pos.set(1, Math.max(.2, 9 - t * 1.5), -22 + t * 8); P.stm = 100; if (P.q?.k === 'roll') { shut++; P.q = null; } }); P.gl = null; P.pos.y = 0; near0 = Math.min(near0, ...L.map(f => near(f, P))); } row('⑮ 飛ぶ者へ四度：当たり・帆を畳ませた・降りた時の近さm', `${hits.length}・${shut}・${near0.toFixed(1)}`); if (!hits.length) bad.push('⑮ 飛んでいる者に、石も矢も届かない'); if (near0 > 9) bad.push('⑮ 降りる所へ誰も来ない'); P.vz = 0; P.q = null; W.raw = G; W.ground = (x, z) => G(x, z); W.move = mv; }
{ const { route, stepRoutes }""")
save()
