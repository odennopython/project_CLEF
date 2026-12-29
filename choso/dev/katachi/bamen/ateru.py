#!/usr/bin/env python3
"""手元で試すための当て布（docs/81）。使い方：ateru.py <choso/dev の写し>。決まった文字列を一度だけ置き換え、見つからなければ止まる。中身の説明は tsunagi.md"""
import sys,pathlib
D=pathlib.Path(sys.argv[1]); F={}
def nao(f,a,b,n=1):
    s=F.get(f) or (D/f).read_text()
    if s.count(a)!=n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f]=s.replace(a,b)
# 1 組み立て：場面の部品を一覧へ混ぜる
if 'bamen/awase.mjs' not in (D/'kumi.sh').read_text(): nao('kumi.sh','node $D/../tools/pack_start.mjs "$O"','node $D/katachi/bamen/awase.mjs "$O"; node $D/../tools/pack_start.mjs "$O"')
for f,s in F.items(): (D/f).write_text(s)
print('当てた',len(F))
