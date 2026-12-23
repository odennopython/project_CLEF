"""game.js への二つ目の差分：python patch2.py → build/motion/game2.patch（刃が壁で跳ねた後、esc の時刻から回避だけで抜けられる）"""
import os, difflib; R = os.path.dirname(os.path.abspath(__file__)) + '/../..'; src = open(R + '/game/js/game.js').read(); a = "(P.cn === 'hc') || (P.c?.hit"
assert src.count(a) == 1, 'game.js の回避の条件が変わっている'; s = src.replace(a, "(P.cn === 'hc') || P.t >= (P.c?.esc ?? 99) || (P.c?.hit")
open(R + '/build/motion/game2.js', 'w').write(s); open(R + '/build/motion/game2.patch', 'w').write(''.join(difflib.unified_diff(src.splitlines(1), s.splitlines(1), 'a/choso/game/js/game.js', 'b/choso/game/js/game.js')))
