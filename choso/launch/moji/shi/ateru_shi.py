#!/usr/bin/env python3
"""詩を本体へ当てる。使い方：python3 ateru_shi.py <choso/dev> [--miru]
shi/NN_*.py の YURAI（番号: 詩。行は ／ で折る。None は消す）と、OKIKAE（ファイル, [(前, 後)…]）を当てる。二度流しても壊れない。
由来が yurai.js に無い番号は足す。天空の品のように、文が品の表の中に在る物は OKIKAE で替える。"""
import sys, re, json, pathlib, runpy
D = pathlib.Path(sys.argv[1]); miru = '--miru' in sys.argv; H = pathlib.Path(__file__).parent; Y = D / 'js/yurai.js'; s = Y.read_text(); bad = []; n = 0; out = {}
lit = lambda t: json.dumps(t.replace('／', '\n'), ensure_ascii=False)
for p in sorted(H.glob('[0-9]*.py')):
    M = runpy.run_path(str(p))
    for k, t in M.get('YURAI', {}).items():
        L = t.split('／') if t else []
        if t and (len(L) > 3 or max(map(len, L)) > 20 or sum(map(len, L)) > 52): bad.append((p.name, k, '長い', t))
        r = re.compile(r'(?:"' + k + r'"|(?<![\w$])' + k + r') ?: ?(?:"(?:[^"\\]|\\.)*"|\'(?:[^\'\\]|\\.)*\'),? ?'); m = r.findall(s)
        if len(m) > 1: bad.append((p.name, k, '二つ在る', '')); continue
        new = f'"{k}": {lit(t)}, ' if t else ''
        if m:
            if m[0].strip() != new.strip(): s = r.sub(lambda _: new, s); n += 1
        elif t: s = s.replace('\n};', '\n  ' + new.rstrip() + '\n};'); n += 1
    for f, L in M.get('OKIKAE', []):
        q = out.get(f) or (D / f).read_text()
        for a, b in L:
            hit = [c + a.replace('／', '\\n') + c for c in "'\"" if c + a.replace('／', '\\n') + c in q]; new = lit(b) if b or 'tenkuu' in f else ''
            if hit and new: q = q.replace(hit[0], new, 1); n += 1
            elif hit: q = re.sub(re.escape(hit[0]) + r', ?|, ?' + re.escape(hit[0]), '', q, count=1); n += 1
            elif new and new not in q: bad.append((p.name, f, '無い', a))
        out[f] = q
    if 'SB' in M:  # 調べる：並びごと入れ替える（種類の数は変えない）
        f = 'js/shiraberu.js'; q = out.get(f) or (D / f).read_text(); a = q.index('export const SB = ['); z = q.index('];', a) + 2; m0 = len(re.findall(r'^\[', q[a:z], re.M))
        b = 'export const SB = [\n' + ''.join('[' + ', '.join("'" + t + "'" for t in L) + '],\n' for L in M['SB']) + '];'
        if m0 != len(M['SB']): bad.append((p.name, f, f'種類の数が違う {m0}', ''))
        elif q[a:z] != b: q = q[:a] + b + q[z:]; n += 1
        out[f] = q
for q in bad: print('×', *q)
if bad: sys.exit('何も書いていない')
if not miru:
    Y.write_text(s); [(D / f).write_text(q) for f, q in out.items()]
print('替えた', n)
