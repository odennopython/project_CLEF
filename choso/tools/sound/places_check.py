"""耳の地図の点検：道を5mごとに歩き、30m以内に「今の潮で鳴り得る音の物」があるかを数える。物の実在（設計の部品か敵が6m以内）と、隣どうしの素材の重なりも見る"""
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)) + '/../..'; J = lambda p: json.load(open(f'{H}/{p}'))
S = J('game/assets/audio/places.json')['spots']; C = J('game/assets/audio/index.json')['clips']; O = []
for r in ('shima', 'shio'):
    for x in J(f'design/regions/{r}.json')['sites']: O += [(x['x'], x['z'])] + [(x['x'] + v['x'], x['z'] + v['z']) for v in x.get('vignettes', [])] + [(x['x'] + b['x'], x['z'] + b['z']) for b in x.get('build', []) + x.get('foes', [])]
def walk(P, st=5):
    o = []
    for a, b in zip(P, P[1:]): n = max(1, round(math.dist(a, b) / st)); o += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    return o + [tuple(P[-1])]
R = {e['id']: e['p'] for e in J('design/world.json')['roads']}; P_ = {p['id']: p['p'] for p in J('design/regions/shima.json')['paths']}; W = {'島の道': P_['shima_p_main'], '島の西道': P_['shima_p_west'], '潮の道 r0': R['r0'], '白潟の入口 r1': [[-980, 1560], [-760, 1480], [-600, 1444]]}
assert len(S) >= 20 and O and C, ('音の物が読めていない', len(S), len(O), len(C))
for s in S:
    for n, _ in s['play']: assert n in C, ('無い素材', s['id'], n)
    d = min(math.dist((s['x'], s['z']), o) for o in O); assert d < 6, ('物が無い所で鳴る', s['id'], round(d, 1))
for n, P in W.items():
    for t in ('low', 'high'):
        if n.startswith('潮') and t == 'high': continue
        L = [s for s in S if not s.get('after') and not (s['when'] == 'high' and t == 'low' or s['when'] == 'low' and t == 'high')]; Q = walk(P); g = [min([math.dist(q, (s['x'], s['z'])) for s in L] or [999]) for q in Q]; bad = [i for i, v in enumerate(g) if v > 30]
        print(n, t, f'地点{len(Q)} 30m以内に音の物が無い {len(bad)}（{len(bad) / len(Q):.0%}）', '始まり', [tuple(map(round, Q[i])) for i in bad[:1]])
b = [(a['id'], c['id']) for i, a in enumerate(S) for c in S[i + 1:] if math.dist((a['x'], a['z']), (c['x'], c['z'])) < 35 and {n for n, _ in a['play']} & {n for n, _ in c['play']} and not ({a['when'], c['when']} >= {'low', 'high'})]
print('音の物', len(S), '35m以内で同じ素材を使う組', b)
