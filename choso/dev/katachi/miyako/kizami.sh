#!/bin/bash
# 狭い範囲だけ、細かい刻みで確かめる：kizami.sh <口> <x0,z0,x1,z1> <始まり> <刻み>　（前の版と後の版の両方で動かして比べる）
D=$(dirname $(readlink -f "$0")); python3 - "$D" "$@" <<'P'
import json,os,subprocess,sys
D,p,h,s,st=sys.argv[1:];T=os.environ['TMPD'];L=[q for q in json.load(open(T+'/yugi.json')) if q[0] in '拠敵品鐘仕'];A={'L':L,'h':[float(v) for v in h.split(',')],'s':[float(v) for v in s.split(',')],'max':60,'st':float(st),'out':f'kz_{p}.json'};f=f'{T}/kz_{p}.js';open(f,'w').write('A='+json.dumps(A)+';\n//return\n'+open(D+'/aruku.js').read());o=subprocess.run(['node',D+'/yaru.cjs',f,p],capture_output=True,text=True).stdout;R=json.load(open(f'{T}/kz_{p}.json'));print(p,'升',R['n'],'着けない',len(R['R']),*['\n  '+q for q in R['R'][:12]])
P
