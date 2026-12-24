def load(q):
    global p,s; p=q; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(p,s.count(a),a[:90]); s=s.replace(a,b)
def save(): open(p,'w').write(s)
load('game/js/high.js')
R("export function high(f, dt, ctx) { const r = high_(f, dt, ctx); return r && f.hi?.role !== 'round' && brink(ctx.W, f, r[0], r[1]) ? (f.or *= -1, [0, 0]) : r; }","""export function high(f, dt, ctx) {
  const r = high_(f, dt, ctx); if (!r || f.hi?.role === 'round' || f.hi?.role === 'down' || !brink(ctx.W, f, r[0], r[1])) return r;
  for (const a of [1.05, -1.05, 1.9, -1.9, 2.8]) { const q = a * f.or, x = r[0] * C(q) + r[1] * S(q), z = r[1] * C(q) - r[0] * S(q); if (!brink(ctx.W, f, x, z)) return [x, z]; } return [0, 0]; // 縁に沿って動く
}""")
R("if (!f.hi) return; if (f.st","if (!f.hi) return; if (f.hi.job) f.hi.job.done = 1; if (f.st")
R("  if (H.role === 'round' && H.path) { const r = round(","""  // 下に居る者へは、近道が無ければ飛び降りる（8m まで。棚の番と、壁に居る相手には降りない）
  if (!P.cl && up < -1.5 && up > -8 && !H.path && !H.job && H.pt !== undefined) H.role = 'down'; else if (H.role === 'down') H.role = ''; if (H.role === 'down') { f.st = f.hiSt ?? f.st; f.turn(a, 6, dt); return d > 1.2 ? [S(a) * 3.2, C(a) * 3.2] : [0, 0]; }
  if (H.role === 'round' && H.path) { const r = round(""")
R("if (L && L.length > 1 && n < 2)","if (L && L.length > 1 && n < 2 && !(up < -1.5 && !P.cl && L.length > 26))")
save()
load('game/js/foes.js'); R("f.hi?.role !== 'round' && (ctx.P","f.hi?.role !== 'round' && f.hi?.role !== 'down' && (ctx.P"); save()
load('tools/check_high.mjs'); R("W.ray = () => 0; P.pos.set(0, 0, -23);","W.ray = () => 0; P.pos.set(0, 0, -52);"); save()
