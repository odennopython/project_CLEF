#!/bin/bash
# 直して見る：saru.sh 名,名… 出力.jpg '{撮り方}' [列]　（PS 写し、KU 組み立て を環境に置く）
H=$(dirname $(readlink -f "$0")); L=${1//,/ }; hei=; [[ $1 == h_* ]] && hei=--hei; for k in $L; do python3 $H/kata.py $PS $hei $k 2>&1 | tail -4 & [ $(jobs -r | wc -l) -ge 4 ] && wait -n; done; wait; bash $H/naosu.sh $PS $KU -k; T=$(mktemp -d)/; node $H/studio.cjs $1 $T "$3"; python3 $H/narabe.py $2 ${4:-4} $T $1
