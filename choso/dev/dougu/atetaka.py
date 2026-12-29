#!/usr/bin/env python3
"""合流の抜けを探す：各部屋の当て布（katachi/*/ateru.py）の一つ一つが、本体にもう入っているか。
まだ当たる所（元の文字列が在り、直した後の文字列が無い）だけを出す。何も書き換えない。使い方：atetaka.py [choso/dev]"""
import ast, pathlib, sys
D = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'choso/dev'); J = '\n'.join(p.read_text(errors='ignore') for p in D.glob('js/**/*.js')); n = 0
for f in sorted(D.glob('katachi/*/ateru.py')):
    try: T = ast.parse(f.read_text())
    except SyntaxError as e: print('読めない', f, e); continue
    for c in ast.walk(T):
        if not isinstance(c, ast.Call) or len(c.args) < 2: continue
        v = [a.value for a in c.args if isinstance(a, ast.Constant) and isinstance(a.value, str)]
        if len(v) < 2: continue
        a, b = v[-2], v[-1]
        if len(a) > 12 and len(b) > 12 and a in J and b not in J: n += 1; print('まだ', f.parent.name, '｜', a[:90].replace('\n', '⏎'), '→', b[:150].replace('\n', '⏎'))
print('残り', n)
