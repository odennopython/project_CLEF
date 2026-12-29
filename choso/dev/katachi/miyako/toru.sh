#!/bin/bash
# 何枚かを、開いてある頁（口 9433・9434…）へ割り振って並行に撮り、一枚に並べる：toru.sh <出力.jpg> <一枚の指図 json>…　（口の一覧は KUCHI）
D=$(dirname $(readlink -f "$0")); O=$1; shift; P=(${KUCHI:-9433 9434}); n=${#P[@]}; for ((j=0;j<n;j++)); do ( i=0; for a in "$@"; do ((i%n==j)) && timeout ${MATSU:-110} node $D/yaru.cjs $D/toru.js ${P[j]} "[$a]" | grep '描く\|誤り'; ((i++)); done ) & done; wait
python3 - "$O" "$@" <<'P'
import sys,json,os
from PIL import Image
T=os.environ.get('TMPD','/tmp');I=[Image.open(f"{T}/e/{json.loads(a)['n']}.jpg") for a in sys.argv[2:]];w,h=I[0].size;c=1 if len(I)==1 else 2;o=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,q in enumerate(I):o.paste(q.resize((w,h)),((i%c)*w,(i//c)*h))
o.save(sys.argv[1],quality=88)
P
