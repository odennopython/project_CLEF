# 空の雫と大引き（docs/65）
import sys,shutil
D=sys.argv[1]; K='/tmp/claude-0/s/678062605581/scratchpad/omoi/nana/'
def R(f,L):
    p=D+'/'+f; s=open(p,encoding='utf8').read()
    for q in L:
        a,b=q[0],q[1]; n=q[2] if len(q)>2 else 1
        assert s.count(a)==n,(f,a[:90],s.count(a)); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
for f in ('shizuku.js','obiki.js','nagi.js'): shutil.copy(K+f,D+'/'+f)
R('world.js',[("Math.min(Math.abs(this.tideTo - this.tide), dt * .62)","Math.min(Math.abs(this.tideTo - this.tide), dt * .62 * (this.hayasa ?? 1))")])
R('game.js',[("import { Kyouteki, narabe3, megumi } from './kyouteki.js';","import { Kyouteki, narabe3, megumi } from './kyouteki.js';\nimport { narabe4 } from './obiki.js';\nimport { GOALS as GOALS8 } from './guide.js';"),
("narabe2(W); narabe3(W); }","narabe2(W); narabe3(W); narabe4(W); }"),
("KT = new Kyouteki({ ctx,","KT = new Kyouteki({ yobi: () => { CK.n = -1; }, goals: GOALS8.map(g => g[1]), ctx,"),
# 海の上を歩く：水面を、足もとの床として扱う。水へ落ちて来た時と、潜って泳いでいた時は、水面へ浮いて立つ
("function swimTick(dt, vx, vz, dep) {\n","function swimTick(dt, vx, vz, dep) {\n  if (S.umi && !W.call && !P.dead && !P.hop && !mount?.riding) { const l = W.waterLevel(P.pos.x, P.pos.z), g = W.ground(P.pos.x, P.pos.z, P.pos.y - .3); if (l - g > .55 && P.pos.y < l + .12 && P.pos.y > l - 3 && !(P.inAir && P.yv > 0)) { P.swim = 0; P.inAir = 0; P.slv = 0; P.yv = 0; P.fy = undefined; P.go(dt, vx, vz); P.pos.y = Math.min(l + .02, P.pos.y + (l + .02 - P.pos.y) * damp(9, dt) + dt * .6); P.fy = undefined; if ((P.swT = (P.swT ?? 0) - dt * Math.max(.25, P.sp * .55)) <= 0) { P.swT = 1; ring({ x: P.pos.x, y: l + .03, z: P.pos.z }, .9, 1.6, 0); splash({ x: P.pos.x, y: l, z: P.pos.z }, 3, .35); } return 1; } }\n")])
R('map.js',[("i = k === 'ryuu' ? 17 : 18;","i = k === 'ryuu' ? 17 : k === 'nagi' ? 19 : 18;")])
