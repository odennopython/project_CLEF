"""置かれた敵を種類ごとに数え、コードに無い物を多い順に出す。 python3 tools/beasts/zukan/placed.py [--n 60] [--log 一言]（--log で placed.log に減り方を残す）"""
import json, glob, os, re, sys, collections, time
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../'); ch = R + 'game/assets/chars/'
have = set('axe spear elite boss_oldrek hound'.split()); s = open(R + 'game/js/foes.js').read(); have |= set(re.findall(r'^  (\w+): \{\s*$', s[s.find('export const FOES'):], re.M)); s = ''.join(open(p).read() for p in sorted(glob.glob(R + 'game/js/creatures*.js')))
for m in re.finditer(r"^\s*def\('(\w+)', \{(?:\s*asset: '?(\w+)'?)?", s, re.M):
    if m.group(2) == 'null' or all(os.path.exists(f'{ch}{m.group(2) or "c_" + m.group(1)}{e}') and os.path.getsize(f'{ch}{m.group(2) or "c_" + m.group(1)}{e}') for e in ('.bin', '.json', '_color.webp', '_normal.webp', '_orm.webp')): have.add(m.group(1))
C = collections.Counter(); W = collections.defaultdict(collections.Counter)
for f in sorted(glob.glob(R + 'design/regions/*.json')):
    d = json.load(open(f))
    for q in d['sites']:
        for x in q.get('foes', []): C[x['k']] += 1; W[x['k']][d['id']] += 1
Z = {f['id']: f for f in json.load(open(R + 'design/bestiary.json'))['foes']}; miss = {k: n for k, n in C.items() if k not in have}; mf = {k: n for k, n in miss.items() if not k.startswith('boss')}
line = f"置かれた敵 {sum(C.values())} 体 {len(C)} 種　出ない敵 {sum(miss.values())} 体 {len(miss)} 種（雑兵 {sum(mf.values())} 体 {len(mf)} 種、主 {sum(miss.values()) - sum(mf.values())} 体）　図鑑に無い種類 {sum(k not in Z for k in mf)}"; print(line)
if '--log' in sys.argv: open(R + 'tools/beasts/zukan/placed.log', 'a').write(time.strftime('%F %H:%M ') + sys.argv[sys.argv.index('--log') + 1] + '：' + line + '\n')
N = int(sys.argv[sys.argv.index('--n') + 1]) if '--n' in sys.argv else 60
for k, n in sorted(mf.items(), key=lambda x: -x[1])[:N]: z = Z.get(k); print(f"{n:4} {k:<16}{(z or {}).get('name', '（図鑑に無い）')} {(z or {}).get('body', '')} {(z or {}).get('size', '')} {dict(W[k])}")
