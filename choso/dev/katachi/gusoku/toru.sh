#!/bin/bash
# 形は作り直さずに撮って並べる：toru.sh 名,名… 出力.jpg '{撮り方}' [列]
H=$(dirname $(readlink -f "$0")); T=$(mktemp -d)/; node $H/studio.cjs $1 $T "$3"; python3 $H/narabe.py $2 ${4:-4} $T $1
