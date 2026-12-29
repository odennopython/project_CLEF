#!/bin/bash
# 建てる前と後で、着ける物を比べる：aruku.sh <前の頁の口> <後の頁の口> <x0,z0,x1,z1> <始まり x,y,z> [潮]
D=$(dirname $(readlink -f "$0")); for q in "$1 mae" "$2 ato"; do set -- "$@"; p=${q% *}; n=${q#* }; python3 - $n "$3" "$4" "${5:--.55}" <<'P'
import json,os,sys
n,h,s,t=sys.argv[1:];T=os.environ['TMPD'];L=[q for q in json.load(open(T+'/yugi.json')) if q[0] in '拠敵品鐘仕']
json.dump({'L':L,'h':[float(v) for v in h.split(',')],'s':[float(v) for v in s.split(',')],'tide':float(t),'max':75,'out':f'ar_{n}.json',**({'kae':open(T+'/atari.json').read()} if n=='ato' and os.environ.get('KAE') else {})},open(f'{T}/arq_{n}.json','w'))
P
( python3 - $D $p $n <<'P'
import subprocess,sys,os
D,p,n=sys.argv[1:];T=os.environ['TMPD'];src=open(D+'/aruku.js').read().replace('// 歩き尽くす','const A9=0; // 歩き尽くす',1);f=f'{T}/aruku_{n}.js';open(f,'w').write('A='+open(f'{T}/arq_{n}.json').read()+';\n'+src);print(n,subprocess.run(['node',D+'/yaru.cjs',f,p],capture_output=True,text=True,timeout=115).stdout[-900:])
P
) & done; wait; python3 - <<'P'
import json,os
T=os.environ['TMPD'];a=json.load(open(T+'/ar_mae.json'));b=json.load(open(T+'/ar_ato.json'));A=set(a['R']);D=[q for q in b['R'] if q not in A];print('前に着けて、今は着けない',len(D),'　新しく着ける',len(A-set(b['R'])),'　埋まる',len(b['B']));print('\n'.join(D[:40]))
P
