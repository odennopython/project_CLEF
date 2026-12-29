# 段の計算：python3 dan.py <dan_t の書き出し>
import json, sys
t = open(sys.argv[1]).read(); i = t.find('{"out"')
if i < 0: sys.exit(t[:1500])
j = json.loads(t[i:t.rfind('}') + 1]); print('\n'.join(j['out'])); E = j['E']; print('名残を読めない種', [k for k, v in j['M'].items() if v is None])
ROKU = ['boss_salt', 'boss_ashi_orusu', 'boss_oto_mizukagami', 'boss_kuro_kagura', 'boss_sake_uro', 'boss_shimo_shigure']; nu = {e['k']: e['e'] for e in E if e['k'] in ROKU}; ro = sum(nu.values()); shi = 2400; ou = 60000
so = [e for e in E if e['r'] == 'sora']; E = [e for e in E if e['r'] != 'sora']; z = [e for e in E if not e['k'].startswith('boss') and e['d'] < 30]; by = {}
for e in z: a = by.setdefault(e['r'] or '島', [0, 0]); a[0] += 1; a[1] += e['e'] or 0
print('六人の主', {k: round(v) for k, v in nu.items()}, '計', round(ro)); print('道沿いの敵', {k: (n, round(v)) for k, (n, v) in by.items()}, '数', len(z), '計', round(sum(e['e'] or 0 for e in z)), '半分', round(sum(e['e'] or 0 for e in z) / 2))
def dan(m):
    n = c = 0
    while c + round(120 * 1.32 ** n) <= m: c += round(120 * 1.32 ** n); n += 1
    return n, c
h = sum(e['e'] or 0 for e in z) / 2
for nm, m in (('司教と六人', shi + ro), ('＋敵の半分', shi + ro + h), ('＋王', shi + ro + h + ou)): print(nm, round(m), '→', dan(m)[0], '段')
b = {}
for e in so:
    if e['k'].startswith('boss'): b[e['k']] = round(e['e'] or 0)
w = {}
for e in so:
    if not e['k'].startswith('boss'): a = w.setdefault(e['s'].rsplit('_', 1)[0][:9], [0, 0]); a[0] += 1; a[1] += e['e'] or 0
print('空の主', b); print('空の敵', sum(1 for e in so if not e['k'].startswith('boss')), round(sum(e['e'] or 0 for e in so if not e['k'].startswith('boss')))); print({k: (n, round(v)) for k, (n, v) in sorted(w.items(), key=lambda q: -q[1][1])[:24]})
