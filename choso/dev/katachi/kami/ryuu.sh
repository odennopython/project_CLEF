#!/bin/bash
# 四頭と倒し切るまで戦う：ryuu.sh <組み立てた形> <回> <書き出す所の頭>。武器はその土地の片手剣・大剣の真ん中、鍛えはその土地の石で届く所まで
cd $(dirname $0); i=0; BUKI=${BUKI:-"yakigane:5 hoshimi:8 nagori:5 maguro:3"}; for q in 0 1 2 3; do echo まだ > $3$q.txt; done; for w in $BUKI; do id=${w%:*}; k=${w#*:}; (HEN="localStorage.setItem('choso.arms.v1',JSON.stringify({hand:'$id',own:['$id'],spells:[],spellOwn:[],charms:[],charmOwn:[],spirit:'tomo',spiritOwn:['tomo'],si:0,skill:{},wear:null,forge:{'$id':$k},stone:0}))" timeout 900 node ../../dougu/te.cjs $1 ../../katachi/kami/ryuu_n $i tatakau_$2 > $3$i.txt 2>&1 &); i=$((i+1)); done
