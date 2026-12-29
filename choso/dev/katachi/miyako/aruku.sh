#!/bin/bash
# 建てる前と後で、着ける物を比べる：aruku.sh <前の頁の口> <後の頁の口> <名> <x0,z0,x1,z1> <始まり x,y,z>　（前の版の結果は $TMPD/mae_<名>.json に残して使い回す。KAE=1 なら $TMPD/atari.json の当たりで検べる）
D=$(dirname $(readlink -f "$0")); python3 - "$D" "$@" <<'P'
import json,os,subprocess,sys
D,m,a,n,h,s=sys.argv[1:];T=os.environ['TMPD'];L=[q for q in json.load(open(T+'/yugi.json')) if q[0] in '拠敵品鐘仕'];src=open(D+'/aruku.js').read().replace('//@ ../kimari.js',open(D+'/../kimari.js').read());R={}
for k,p in(('mae',m),('ato',a)):
    c=f'{T}/mae_{n}.json'
    if k=='mae' and os.path.exists(c): R[k]=json.load(open(c)); continue
    A={'L':L,'h':[float(v) for v in h.split(',')],'s':[float(v) for v in s.split(',')],'tide':-.55,'st':1.3,'max':200,'out':f'ar_{k}_{n}.json'}
    if k=='ato' and os.environ.get('KAE'): A['kae']=open(T+'/atari.json').read()
    f=f'{T}/aruku_{k}_{n}.js';open(f,'w').write('A='+json.dumps(A)+';\n//return\n'+src);o=subprocess.run(['node',D+'/yaru.cjs',f,p],capture_output=True,text=True,timeout=700).stdout
    if '"残り": 0' not in o: print(n,k,'終わっていない',o[-400:]);sys.exit()
    R[k]=json.load(open(f'{T}/ar_{k}_{n}.json'))
    if k=='mae': json.dump(R[k],open(c,'w'))
A=set(R['mae']['R']);B=[q for q in R['ato']['R'] if q not in A];json.dump({'ng':B+R['ato']['B'],'n':n},open(f'{T}/ng_{n}.json','w'));print(n,'着けない',len(B),'新しく',len(A-set(R['ato']['R'])),'埋まる',len(R['ato']['B']),*['\n  '+q for q in B[:9]+['埋 '+q for q in R['ato']['B'][:6]]])
P
