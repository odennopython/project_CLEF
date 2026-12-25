import os, sys
C = sys.argv[1]; T = {}
def sub(f, a, b, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); c = t.count(a)
    if c != n: sys.exit(f'止まりました：{f} に {c} 箇所（{n} のはず）: {a[:110]}')
    T[p] = t.replace(a, b)
# ---- 目から 1.5m までの物（竿・柱・板・像）と草は、網目でなく丸ごと抜く
sub('game/js/engine.js', "float a=max(smoothstep(1.3,.55,n)*smoothstep(.70,.84,t/n), uHero.w*smoothstep(1.9,1.45,n))", "float a=max(smoothstep(1.58,1.48,n)*smoothstep(.58,.62,t/n), uHero.w*smoothstep(1.75,1.60,n))")
sub('game/js/flora.js', "if(smoothstep(1.05,2.1,distance(vFogW,cameraPosition))<=fract(", "if(smoothstep(1.45,1.6,distance(vFogW,cameraPosition))<=fract(")
# ---- 体が触れ合うと、近い技まで選べず、壁ぎわでずっと手を出さなかった（主 5・棺屋・匙の坑夫）。いちばん近い技より近くに居る時は、その技の間合いに居ると見なす
NR = "L0.reduce((m, q) => (!q.p || f.phase === q.p) && (!(q.ok ?? q.if) || (q.ok ?? q.if)(f, ctx)) ? Math.min(m, q.near) : m, 9)"
for f in ('game/js/foes.js', 'game/js/creatures.js'): sub(f, "g = Math.max(0, near(f, P) - f.r - P.r) / REL(f), bh", "g0 = (near(f, P) - f.r - P.r) / REL(f), n0 = " + NR.replace('L0', 'L') + ", g = n0 < 9 ? Math.max(n0, g0) : g0, bh")
sub('game/js/lords.js', "const g = d - f.r - P.r, L = COMBOS[k]", "const g0 = d - f.r - P.r, n0 = " + NR.replace('L0', 'COMBOS[k]') + ", g = n0 < 9 ? Math.max(n0, g0) : g0, L = COMBOS[k]")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
