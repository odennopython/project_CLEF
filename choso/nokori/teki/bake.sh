#!/bin/bash
# bake.sh name T : 1分以内の処理を、終わるまで繰り返す
cd $(dirname $0); for i in $(seq 1 14); do ./py.sh $1 bake:$2; grep "済\|rror\|normal\|秒" $1.log | tr '\n' ' '; grep -q "^bake" $1.log && break; grep -q "rror" $1.log && { tail -5 $1.log; break; }; done
