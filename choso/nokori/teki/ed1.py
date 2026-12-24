import re
p='game/js/foes.js'; s=open(p).read()
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
i=s.index("import"); 
# import
m=[l for l in s.split('\n') if l.startswith('import')][-1]; R(m,m+"\nimport * as HIGH from './high.js';")
R("ctx.push ??= push; ctx.bodyForces ??= bodyForces;","ctx.push ??= push; ctx.bodyForces ??= bodyForces; ctx.high ??= (f, dt) => HIGH.high(f, dt, ctx); ctx.hearHigh ??= f => HIGH.hear(f, ctx);\n  HIGH.setup({ shot: o => addProjectile(o), stone: k => { const m = new THREE.Mesh(G.rock, MT.prop); m.scale.setScalar(k); m.castShadow = true; C.R.scene.add(m); return m; } });")
R("  else if (o.k === 'rock') { o.m =","  else if (o.k === 'stone') { o.m = new THREE.Mesh(G.rock, MT.prop); o.m.scale.setScalar(o.s ?? .4); o.m.castShadow = true; o.w = [C.rnd(-9, 9), C.rnd(-9, 9)]; }\n  else if (o.k === 'rock') { o.m =")
R("o.m.renderOrder = o.k === 'arrow' || o.k === 'rock' ? 0 : 8;","o.m.renderOrder = o.k === 'arrow' || o.k === 'rock' || o.k === 'stone' ? 0 : 8;")
R("const hitP = (o, big) => C.hurtMe(o.dm, o.ps, o.from ?? o.p, big);","const hitP = (o, big) => { const r = C.hurtMe(o.dm, o.ps, o.from ?? o.p, big); if (r) HIGH.knock(C.P, o.ps); return r; };")
R("  if (o.k === 'rock') { const u = o.t / o.T;","""  if (o.k === 'stone') { // 投げた石。当たっても外れても、重さどおりに落ちて転がって残る
    if (o.rest) return o.t < o.rest; const a = o.p.clone(); o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const L = a.distanceTo(o.p), N = Math.max(1, Math.ceil(L / .12)), rr = .05 + .10 * (o.s ?? .4); o.m.rotation.x += o.w[0] * dt; o.m.rotation.z += o.w[1] * dt;
    if (!o.done) for (let i = 0; i <= N; i++) { const x = a.x + (o.p.x - a.x) * i / N, y = a.y + (o.p.y - a.y) * i / N, z = a.z + (o.p.z - a.z) * i / N; if (y > P.pos.y + .05 && y < P.pos.y + P.h + rr && Math.hypot(x - P.pos.x, z - P.pos.z) < P.r + rr) { o.from = v().copy(P.pos).addScaledVector(o.v, -1); o.done = 1; if (hitP(o, 0)) { o.p.set(x, y, z); o.v.multiplyScalar(-.15); C.A.play?.('impact/wood_hammer', { p: o.p.clone(), dB: -6, r: 1.3 }); } break; } }
    const g = gy(o.p.x, o.p.z, o.p.y + .3) + rr * .7; if (o.p.y < g) { o.p.y = g; if (o.v.y < -1.2) { C.dust(o.p, 4, .35); C.A.play?.('step/gravel', { p: o.p.clone(), dB: -3, r: .9 }); } o.done = 1; o.v.y *= -.30; o.v.x *= .5; o.v.z *= .5; if (Math.hypot(o.v.x, o.v.y, o.v.z) < .5) o.rest = o.t + 12; } else if (C.W.ray && L > .01 && C.W.ray(a, o.p, .02) < .9) { o.p.copy(a); o.v.multiplyScalar(-.25); o.done = 1; C.dust(o.p, 5, .3); C.A.play?.('step/gravel', { p: o.p.clone(), dB: 0, r: 1.1 }); }
    o.m.position.copy(o.p); return o.t < 9;
  }
  if (o.k === 'rock') { const u = o.t / o.T;""")
R("function sense(f, ctx) {\n","function sense(f, ctx) {\n  if (!f.aggro && ctx.P.cl) { f.ear = Math.max(0, (f.ear ?? 0) + (HIGH.hear(f, ctx) * 1.6 - .25) * (f.hdt ?? .016)); if (f.ear > 1) { f.ear = 0; f.aggro = 1; f.cd = Math.max(f.cd, .5); ctx.A.growl?.(1.2 / f.sc, .4); } } // 頭の上で、壁を掻く音がする\n")
R("  if (f.c) r = run(f, dt, ctx); else if (!f.aggro) r = calm(f, dt, ctx);","  if (!f.boss && f.sc < 1.6 && f.kind !== 'diver' && (r = HIGH.high(f, dt, ctx))) return finish(f, dt, ctx, ...r);\n  if (f.c) r = run(f, dt, ctx); else if (!f.aggro) r = calm(f, dt, ctx);")
R("export function clear() {","export function clear() { HIGH.reset();")
R("export function update(dt, ctx) {","export function update(dt, ctx) {\n  HIGH.stepRoutes(ctx);")
open(p,'w').write(s)

p='game/js/jobs.js'; s=open(p).read()
R("//  calm  1＝〔静〕。手を止めて見るだけで襲わない。斬るか、（hammer は）戸に触れると戦う\n","//  誰も馴れ合わない。気づけば全員が、その仕事の道具で襲う（オーナー決定 2026-12-23）\n")
# notice
R("d < 26 && Math.abs(P.pos.y - f.pos.y) < 5) {","d < 26 && Math.abs(P.pos.y - f.pos.y) < (P.cl ? 14 : 5)) {")
R("if (d < 1.0) g += 1.4; }","if (d < 1.0 && Math.abs(P.pos.y - f.pos.y) < 2.5) g += 1.4; if (!deaf && P.cl) g += 1.5 * (ctx.hearHigh?.(f) ?? 0); }")
R("f.seen = { x: P.pos.x, z: P.pos.z }; f.seenT = T; } f.sus","f.seen = { x: P.pos.x, y: P.pos.y, z: P.pos.z }; f.seenT = T; } f.sus")
R("if (f.J) f.J.calm = 0; f.sus = 1.2;","f.sus = 1.2;")
a=s.index("if (J?.calm && J.nail && !P.dead"); b=s.index("// 戸に触れると、初めて振り返る"); s=s[:a].rstrip()+s[b+len("// 戸に触れると、初めて振り返る"):]
R("d = near(f, P);\n      if (f.aggro) {","d = near(f, P);\n      if (f.aggro) {") 
R("const see = d < 5 || d < 20","const see = d < 5 && Math.abs(P.pos.y - f.pos.y) < 3 || (ctx.hearHigh?.(f) ?? 0) > .15 || d < 20")
R("      else if (J?.calm && T < (f.numb ?? 0)) { f.sus = Math.min(f.sus, .29); r = work(f, dt, ctx); }\n","")
R("      else if (J?.calm && up && f.t > 3.4) { f.numb = T + rnd(9, 16); f.sus = 0; f.c = null; f.gaze = null; f.home_ = 1; f.bl = .2; } // 〔静〕ただ見て、仕事へ戻る\n","")
R("f.seen && !J?.calm && (up","f.seen && (up")
s=s.replace("f.hush","f.halt")
# gaze pitch
R("tp = .02; k = 1; }","tp = t.y === undefined ? .02 : cl(-Math.atan2(t.y + 1.2 - f.pos.y - 1.55, Math.max(.6, Math.hypot(t.x - f.pos.x, t.z - f.pos.z))), -1.0, .5); k = 1; }")
R("p[I.hh] += st.y;","p[I.hh] += st.y; st.p += ((k && tp < -.2 ? tp * .8 : 0) - st.p) * (1 - Math.exp(-(f.hdt ?? .016) * 7)); p[I.hp] += st.p;")
R("function stepHang(f, dt, ctx) {\n","function stepHang(f, dt, ctx) {\n    if (f.sling) return f.sling.step(dt, ctx); ")
R("import { install as doors } from './doors.js';","import { install as haha } from './haha.js';\nimport { install as doors } from './doors.js';")
R("CH = chichi(Object.assign(pick_(E), { DOORS, JOB, act, wait, mesh, drop, loose, CALM: DOOR }));","KIT = Object.assign(pick_(E), { JOB, act, wait, mesh, drop, loose, puddle, equip }), CH = chichi(KIT), HA = haha(KIT);")
R("doors(), KIT","doors(E.FOES), KIT")
R("get chichi() { return CH; },","get chichi() { return CH; }, get haha() { return HA; },")
R("CH.update(dt, ctx);","CH.update(dt, ctx); HA.update(dt, ctx);"); R("CH.clear();","CH.clear(); HA.clear();")
open(p,'w').write(s)
