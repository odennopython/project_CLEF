# r42j：登る姿（ガニ股）・外套が翼になる滑空・釦を三つに・途切れない敵。 python3 ateru17.py <js>
import sys,re
d=sys.argv[1]
def r(fn,L):
    p=d+'/'+fn; s=open(p,encoding='utf8').read()
    for a,b in L:
        if s.count(a)!=1: print('×',fn,s.count(a),a[:90]); continue
        s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)
# ---- 1 登る姿 ----
r('anim/climb.js',[
 ("x: .17, y: .27 }, { k: 'LH'","x: .125, y: .21 }, { k: 'LH'"),
 ("hand: 0, w: .5, x: .17, y: .27 }]","hand: 0, w: .5, x: .125, y: .21 }]"),
 ("yw = h.g * (.38 + push * .1)","yw = h.g * (.13 + push * .06)"),
 ("two(h, an, v(h.g * .95, .32, .26 - .55 * ss(.32, .62, p.y)))","two(h, an, v(h.g * .36, .30, .80 - .25 * ss(.36, .66, p.y))) /* 膝は壁の方へ（前は真横へ .95 で、ガニ股に見えた。オーナー、2026-12-27） */"),
 ("y + uy * a * (h.hand ? 1 : .92), vx * T","y + uy * a * (h.hand ? 1 : .80), vx * T"),("gy: y + uy * a * (h.hand ? 1 : .92) }","gy: y + uy * a * (h.hand ? 1 : .80) }"),
 ("(dh ?? plane(.93)) - .355","(dh ?? plane(.93)) - .405"),
 ("to('RF', .02, .16, .15, .34); to('LF', .07, .17, .17, .10)","to('RF', .02, .16, .12, .30); to('LF', .07, .17, .125, .10)"),
 ("to('LF', .12, .22, .16, .34); to('RF', .30, .20, .15, .10)","to('LF', .12, .22, .125, .30); to('RF', .30, .20, .12, .10)"),
])
