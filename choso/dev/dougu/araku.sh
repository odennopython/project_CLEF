#!/bin/bash
# 骨のある体の粗い形を焼き直す（十分ほど、頁を二つ開く）：bash dougu/araku.sh <組み立てた形>。終わったら kumi.sh で組み立て直す
set -e; cd "$(dirname "$(readlink -f "$0")")/.."; O=$(readlink -f "$1"); T=$(mktemp -d); I=$(ls "$O"/assets/yoroi/*.bin | xargs -n1 basename | sed 's/\.bin$//' | paste -sd,)
for n in 0 1; do HEN='HOSO9=1;YAKU9=(...a)=>(window.YK9??=[]).push(structuredClone(a))' node dougu/te.cjs "$O" araku_yaku "$T/$n" "$I" 2 $n > "$T/$n.txt" 2>&1 & P[$n]=$!; done
for n in 0 1; do wait ${P[$n]} || { cat "$T/$n.txt"; echo 焼けなかった; exit 1; }; done; cat "$T"/?.txt; python3 dougu/araku_yaku.py "$O" "$T/0/araku.jsonl" "$T/1/araku.jsonl"; rm -rf "$T"
