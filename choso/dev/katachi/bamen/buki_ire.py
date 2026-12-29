#!/usr/bin/env python3
"""作った盾と武器（buki3.mjs の出力）を shisan/assets/arsenal/ へ入れ、pick.json の点と三角の数を直す。長さ（len＝間合い）は変えない。buki_ire.py <出力の w> [名…]"""
import sys,json,os,shutil,re
W=sys.argv[1]; A=os.path.dirname(os.path.abspath(__file__))+'/../../shisan/assets/arsenal'; s=open(A+'/pick.json').read(); J=json.loads(s)
for f in sorted(os.listdir(W)):
    k=f[:-5]
    if not f.endswith('.json') or sys.argv[2:] and k not in sys.argv[2:]: continue
    m=json.load(open(f'{W}/{f}')); o=J['weapon'][k]['m']; print(k,'点',o['v'],'→',m['v'],'三角',o['i']//3,'→',m['i']//3,'長さ',o['len'],'（形',m['len'],'）'); m['len']=o['len']; J['weapon'][k]['m']=m; shutil.copy(f'{W}/{k}.bin',A+'/w/'+k+'.bin')
open(A+'/pick.json','w').write(json.dumps(J,ensure_ascii=False,separators=(',',':') if '": ' not in s[:200] else None))
