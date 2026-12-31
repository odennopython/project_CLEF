#!/usr/bin/env python3
"""画に出る文を集めて window.TX9 にする。使い方：node ../nuku.mjs <choso/dev> <world/index.json> zen.json のあと python3 bun.py <choso/dev> zen.json > tx.js"""
import json, re, collections, sys
D = sys.argv[1].rstrip('/'); Z = json.load(open(sys.argv[2])); T = collections.defaultdict(list)
def a(k, v):
    v = v.strip()
    if v and v not in T[k] and len(v) < 120: T[k].append(v)
for z in Z:
    f, v, c = z['f'], z['v'], z['ctx']; c0 = c.split('<')[0].split('@')[0]
    if '<tip' in c or '<say' in c or c.startswith('say') or f in ('js/shiraberu.js', 'js/kakioki.js', 'js/yomeru.js') or f == 'js/tenkuu/teki.js' and len(v) > 9: a('tip', v)
    if f.startswith('(公開版)'):
        if re.search(r'/sites/\d+/name$|/bells/\d+/name$|/region', c) or re.fullmatch(r'/\w+/\d+/name', c): a('tochi', v)
        if re.search(r'/foes/\d+/(name|who/name)|/boss/name', c): a('nushi', v)
    elif c0 == 'name' and re.search(r'js/(stand|lords|kyouteki|itsutsu|yotsume|renshu|sao|saigo|creatures|creatures_beasts|foes|tenkuu/kami_n\w+|tenkuu/no_na)\.js', f): a('nushi', v)
    if (f.startswith('js/movie/') or f == 'js/owari.js') and len(v) > 5: a('eiga', v)
    if c0 == 's' and not f.startswith('(') and len(v) < 24: a('use', v)
tr = {}
def w(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, dict) and 'answers' in v: tr[k] = '　'.join(q['text'].replace('！', '').replace('|', ' ') for q in v['answers'] if q.get('by') in ('癖', '種') and q.get('text')).replace('\n', '　')
            w(v)
    elif isinstance(o, list):
        for v in o: w(v)
w(json.load(open(D + '/shisan/assets/arsenal/pick.json'))); T['trait'] = tr
T['eigaCss'] = re.search(r'const CSS = `(.*?)`', open(D + '/js/movie/eiga.js').read(), re.S).group(1)
print('window.TX9=' + json.dumps(T, ensure_ascii=False) + ';')
