"""耳の地図を作る：design/sound.json の places.spots（どの場面の、どの部品が鳴るか）→ 今の設計から座標を引き、game/assets/audio/places.json へ。
場面や部品が動いても座標は手で直さない。物が消えていたら、鳴らさずに一覧へ出す（音だけ残るのは嘘になる）。python3 tools/sound/places_build.py"""
import json, math, os
H = os.path.dirname(os.path.abspath(__file__)) + '/../..'; J = lambda p: json.load(open(f'{H}/{p}')); D = J('design/sound.json'); V = {}
for r in ('shima', 'shio'):
    for x in J(f'design/regions/{r}.json')['sites']:
        B = [(b['m'], x['x'] + b['x'], x['z'] + b['z'], b.get('v')) for b in x.get('build', [])]; b = x.get('bell') or {}
        V[x['id']] = dict(p=(x['x'] + b.get('x', 0), x['z'] + b.get('z', 0)), B=B, F=[(f.get('role', ''), x['x'] + f['x'], x['z'] + f['z']) for f in x.get('foes', [])])
        for v in x.get('vignettes', []): V[v['id']] = dict(p=(x['x'] + v['x'], x['z'] + v['z']), B=[q for q in B if q[3] == v['id']] or [q for q in B if math.dist(q[1:3], (x['x'] + v['x'], x['z'] + v['z'])) < v['r']], F=V[x['id']]['F'])
out, lost = [], []
for s in D['places']['spots']:
    s = dict(s)
    if s.get('wait'):  # まだ立っていない場所。物が本番に入ったら places.on に名を足す
        if s['wait'] in D['places'].get('on', []): s.pop('wait'); out.append(s)
        continue
    at, m, role = s.pop('at'), s.pop('m', None), s.pop('role', None); v = V.get(at); q = None
    if v: q = v['p'] if not m and not role else next(((x, z) for r, x, z in v['F'] if role in r), None) if role else next(((x, z) for k in m.split('|') for n, x, z, _ in v['B'] if n.startswith(k)), None)
    if not q: lost.append(f'{s["id"]}（{at} / {m or role}）'); continue
    out.append({**s, 'x': round(q[0], 1), 'z': round(q[1], 1)})
json.dump({'note': '作り物。直すのは design/sound.json の places.spots。作り直し：tools/sound/places_build.py', 'state': 'candidate', 'ready': False, 'spots': out}, open(H + '/game/assets/audio/places.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('鳴る物', len(out), '見つからず外した物', lost)
