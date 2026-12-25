import sys, re, os
# 剣の三段：python kasane.py <choso> <H1> <H2> <H3>　（束は yaki.py が別に差し込む）
C = sys.argv[1]; a, b, c = map(float, sys.argv[2:5]); T = {}
def sub(f, x, y, n=1):
    p = os.path.join(C, f); t = T.get(p) or open(p, encoding='utf-8').read(); k = t.count(x)
    if k != n: sys.exit(f'止まりました：{f} に {k} 箇所（{n} のはず）: {x[:100]}')
    T[p] = t.replace(x, y)
f3 = lambda x: ('%.3f' % x).rstrip('0').rstrip('.').replace('0.', '.', 1) if x < 1 else ('%.3f' % x).rstrip('0').rstrip('.')
def one(k, ln, hit, mv, free, esc, track, dm, ps): return f"  M.{k} = {{ ...M.{k}, mae: M.{k}, tab: '{k.replace('l', 'k')}', len: {f3(ln)}, hit: [{f3(hit[0])}, {f3(hit[1])}, {dm}, {ps}], mv: [{f3(mv[0])}, {f3(mv[1])}, M.{k}.mv[2]], free: {f3(free)}, esc: {f3(esc)}, track: {f3(track)} }};"
MV = 'game/js/moves.js'; p = os.path.join(C, MV); t = open(p, encoding='utf-8').read(); assert 'mae: M.l1' not in t, 'もう当たっている'
T[p] = t.rstrip('\n') + '\n' + """// ---- 剣の三段（docs/40-omosa.md）：引いて、溜めて（刃がほぼ止まる）、一気に走る。見える動きは束の k1〜k3。
// mae：前の時刻と動き。ほかの武器（arms.js の TEMPO）は、まだこちらを伸び縮みさせて使う。esc：回避だけが抜けられる時刻
{
""" + '\n'.join([one('l1', .98, (a, a + .13), (.05, a + .06), .58, .44, a - .02, 26, 17), one('l2', 1.0, (b, b + .13), (.05, b + .07), .56, .44, b - .03, 26, 17), one('l3', 1.30, (c, c + .14), (.10, c + .06), .84, .62, c - .03, 40, 32)]) + '\n}\n'
sub('game/js/arms.js', "const m = src === 'th' ? THRUST : M0[src], c0", "const m = src === 'th' ? THRUST : M0[src].mae ?? M0[src], c0")
sub('game/js/anim/motion.js', "return [c.bank ?? cn, !!c.mir]; };", "return [c.tab ?? c.bank ?? cn, !!c.mir]; };")
sub('game/js/game.js', "[.067, .117, .03, .045, 54]", "[.080, .135, .036, .055, 60]")
if '--tameshi' in sys.argv: print('全部の文が合う', len(T), 'ファイル'); sys.exit(0)
for p, t in T.items():
    q = p + '.tmp8'; open(q, 'w', encoding='utf-8').write(t); os.replace(q, p)
print('書いた', *[os.path.relpath(p, C) for p in T])
