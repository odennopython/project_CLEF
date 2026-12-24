# 主 オルドレクの波（oldrek.js）を、面の盛り上がり・頂の泡・走る飛沫へ。当たりの式と時刻は触らない。python3 mk_o.py <出す所> <当て先js>
import sys
o,K=sys.argv[1:3]; s=open(K+'/oldrek.js').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
r("let MAT = null; const mat =","let FX8 = null; let MAT = null; const mat =")
r("ph: rnd(0, 6.28), ...o }); const n =","ph: rnd(0, 6.28), ...o }); if (FX8?.ok && FX8.nami) { const m = this.o9 = FX8.nami(this.h, this.dm > 0); m.position.copy(c); m.renderOrder = 7; scene.add(m); this.draw(0); return; } /* 水の面の盛り上がりと泡（kemuri.js） */ const n =")
r("  draw(T) { const G = this.gy,","  draw(T) { if (this.o9) { const u = this.o9.material.uniforms, R = Math.max(.05, this.r); this.o9.scale.set(R, 1, R); u.k.value = this.k; u.dr.value = this.dir; u.H.value = this.h; if (this.gy) u.gy.value = this.gy; return; } const G = this.gy,")
r("dispose() { this.s.remove(this.m); this.g.dispose(); }","dispose() { if (this.o9) { this.s.remove(this.o9); this.o9.geometry.dispose(); this.o9.material.dispose(); return; } this.s.remove(this.m); this.g.dispose(); }")
r("if (T - (w.sT ?? 0) > .03 && w.k > .2) {","if (w.o9) { if (w.k > .2) ctx.FX.wa(w.c, w.r, w.sp * w.dir, dt * (w.h > .2 ? 1 : .4), w.dm, 1); } else if (T - (w.sT ?? 0) > .03 && w.k > .2) {")
r("  function update(dt, ctx) {\n","  function update(dt, ctx) {\n    FX8 = ctx.FX;\n")
open(o+'/oldrek.js','w').write(s)
