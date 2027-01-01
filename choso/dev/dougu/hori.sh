#!/bin/bash
# 葬り直しの検査を、四体ずつ二組並べて：hori.sh <形> [主,主…]（te/hori.js）
D=$(dirname "$(readlink -f "$0")"); cd "$D"; T=$(mktemp -d); t0=$SECONDS
KS=(${2:+${2//,/ }}); [ ${#KS[@]} = 0 ] && KS=($(grep -o "^  boss_[a-z_]*\|boss_[a-z_]*: \[" ../js/horinaoshi.js | grep -o "boss_[a-z_]*" | sort -u))
for ((i = 0; i < ${#KS[@]}; i += 4)); do for k in "${KS[@]:i:4}"; do TOI='&dan=3' timeout 400 node te.cjs "$1" hori $k > $T/$k.txt 2>&1 & done; wait; done
cat $T/*.txt | grep -v "^合格\|^誤り 0\|^不合格"; n=$(cat $T/*.txt | grep -c "^○"); echo "○ $n／${#KS[@]}　$((SECONDS - t0))秒"; rm -rf $T; [ $n = ${#KS[@]} ] && echo 合格 || { echo 不合格; exit 1; }
