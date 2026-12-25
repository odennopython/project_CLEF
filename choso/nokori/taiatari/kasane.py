# 住人の体当たり：当たりを左の前腕から、胸の正面へ（docs/40 §8-3）：python3 kasane.py <choso> [--tameshi]
import sys
p = f'{sys.argv[1]}/game/js/moves_life.js'; t = open(p).read(); a = "{ hit: [.83, 1.01, 18, 46], seg: 'L', rad: .26, mv: [.70, .98, 2.6], track: .60, chain: 1.24, dir: 'b', act: 's_chop', voice: .3 }"
if t.count(a) != 1: print('× 文が', t.count(a), '個。何も書いていない'); sys.exit(1)
if '--tameshi' not in sys.argv: open(p, 'w').write(t.replace(a, a.replace("seg: 'L', rad: .26", "seg: 'B', rad: .20")))
print('文は合う' if '--tameshi' in sys.argv else '書いた')
