#!/usr/bin/env python3
"""手元で試すための当て布（docs/81）。使い方：ateru.py <choso/dev の写し>。決まった文字列を一度だけ置き換え、見つからなければ止まる。中身の説明は tsunagi.md"""
import sys,pathlib
D=pathlib.Path(sys.argv[1]); F={}
def nao(f,a,b,n=1):
    s=F.get(f) or (D/f).read_text()
    if b in s: return   # もう本体に入っている
    if s.count(a)!=n: raise SystemExit(f'{f}：{s.count(a)} か所（決まりは {n}）：{a[:90]}')
    F[f]=s.replace(a,b)
# 1 組み立て：場面の部品を一覧へ混ぜる
if 'bamen/awase.mjs' not in (D/'kumi.sh').read_text(): nao('kumi.sh','node $D/../tools/pack_start.mjs "$O"','node $D/katachi/bamen/awase.mjs "$O"; node $D/../tools/pack_start.mjs "$O"')
# 2 場面の中に、草・枯れ枝・羊歯を生やさない（主役の足もとを空ける）
nao('js/flora.js',"import { uYk } from './yaki.js';","import { uYk } from './yaki.js';\nimport { fumu } from './kurashi.js';")
nao('js/flora.js',"  _ok(x, z, e, sl, c) { const W = this.W, y =","  _ok(x, z, e, sl, c) { if (fumu(x, z)) return null; const W = this.W, y =")
nao('js/flora.js',"const put = (n, x, y, z, h, w, a, lx, lz, yaw, hug = 1) => this._both(","const put = (n, x, y, z, h, w, a, lx, lz, yaw, hug = 1) => n !== 'moss' && fumu(x, z) ? 0 : this._both(")   # 物の根もとの草も、場面の中は苔だけ
nao('js/flora.js',"if (/^(branch|bones)/.test(nm)) continue;","if (/^(branch|bones|tent)/.test(nm)) continue;")   # 天幕の布からは生えない
for f,s in F.items(): (D/f).write_text(s)
print('当てた',len(F))
