#!/bin/bash
# 三人ずつ寄って撮り、二列に並べる：yose.sh 出力.jpg '組 組 …' [撮り方]
H=$(dirname $(readlink -f "$0")); T=$(mktemp -d); n=0; for i in $2; do timeout 70 node $H/hei.cjs $i $T/$n.jpg "${3:-{\"D\":2.5,\"ma\":1.32,\"cy\":1.02,\"up\":0.15\}}"; n=$((n+1)); done
python3 - $T $n $1 <<'P'
import sys,os; from PIL import Image
T,n,o=sys.argv[1],int(sys.argv[2]),sys.argv[3]; I=[Image.open(f'{T}/{i}.jpg') for i in range(n) if os.path.exists(f'{T}/{i}.jpg')]; w,h=I[0].size; c=1 if n==1 else 2; O=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for i,m in enumerate(I): O.paste(m,(i%c*w,i//c*h))
O.save(o,quality=92)
P
