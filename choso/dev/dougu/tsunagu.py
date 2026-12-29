#!/usr/bin/env python3
"""当て布の差分だけを本体へ：tsunagu.py <katachi の中の名> <前に当てた時の commit>。前の版の「後」を、新しい版の「後」に替える。新しく増えた物は「前」から当てる"""
import subprocess, sys, re, pathlib, ast
R = pathlib.Path('/home/user/project_CLEF'); k, c = sys.argv[1:3]; f = f'choso/dev/katachi/{k}/ateru.py'; D = R / 'choso/dev'
def yomu(src):
    L = []; T = ast.parse(src); env = {}
    for n in T.body:
        if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name):
            try: env[n.targets[0].id] = ast.literal_eval(n.value)
            except Exception: pass
        if isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and getattr(n.value.func, 'id', '') in ('nao', 'kae'):
            a = [eval(compile(ast.Expression(x), '', 'eval'), {}, env) for x in n.value.args]; L.append((a[0] if a[0].startswith('js/') else 'js/' + a[0], a[1], a[2]))
    for x in env.get('KAE', []): L.append(('js/' + x[0], x[1], x[2]))
    return L
old = yomu(subprocess.run(['git', '-C', str(R), 'show', f'{c}:{f}'], capture_output=True, text=True, check=True).stdout); new = yomu((R / f).read_text()); O = {(q, a): b for q, a, b in old}; F = {}; n = [0, 0, 0]
for q, a, b in new:
    s = F.get(q) or (D / q).read_text(); o = O.get((q, a))
    if o == b or b in s and a not in b: n[0] += 1; continue
    if o is not None and s.count(o) == 1: s = s.replace(o, b); n[1] += 1
    elif o is None and s.count(a) == 1: s = s.replace(a, b); n[2] += 1
    else: sys.exit(f'当たらない {q}：{a[:80]!r} 前の後={s.count(o) if o else None} 前={s.count(a)}')
    F[q] = s
for q, a, b in old:
    if (q, a) not in {(x, y) for x, y, _ in new}: print('消えた当て布', q, a[:60])
for q, s in F.items(): (D / q).write_text(s)
print(k, '同じ', n[0], '替えた', n[1], '足した', n[2])
