"""獣を彫って焼く入口。 python tools/bake_creatures.py 名前… [--draft]
 彫り方は tools/beasts/*.py。出力は game/assets/chars/c_<名前>.{bin,json} と _color/_orm/_normal.webp（--draft は $CHOSO_BEASTS/draft へ）"""
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/beasts'); os.environ.setdefault('NUMBA_CACHE_DIR', os.environ.get('CHOSO_BEASTS', '/tmp/claude-0/s/678062605581/scratchpad/beasts') + '/cache/nb')
import core, importlib
MOD = {}
for m in ('arthro', 'human', 'chain', 'wing', 'soft', 'tree', 'people1', 'people2', 'people3', 'people4', 'quads', 'birds', 'small', 'molluscs', 'softs', 'more'):
    if os.path.exists(f'{H}/beasts/{m}.py'): MOD[m] = importlib.import_module(m)
if __name__ == '__main__':
    dr = '--draft' in sys.argv; out = core.WORK + '/draft' if dr else os.path.abspath(H + '/../game/assets/chars'); os.makedirs(out, exist_ok=True); ns = [a for a in sys.argv[1:] if a[0] != '-']; bad = 0
    for n in ns:
        f = next((getattr(m, n) for m in MOD.values() if hasattr(m, n)), None)
        if f is None: print('知らない名前', n); continue
        try: core.bake('c_' + n, f(), out, dr)
        except Exception: import traceback; traceback.print_exc(limit=-3); bad = 1  # 一種の失敗で残りを止めない
    sys.exit(bad)
